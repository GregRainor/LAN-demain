/* Shared services/catalogs.js contract used by desktop and mobile. */
const LanCatalogs=(()=>{
function steamLibraryRecord(data, previous, user, stamp) {
        if (!/^\d{17}$/.test(data?.steamId) || !Array.isArray(data.games)) throw new Error('Réponse Steam invalide.');
        return { ...(previous || {}), steamId: data.steamId,
            personaName: data.personaName || previous?.personaName || 'Steam ' + data.steamId,
            avatar: data.avatar || previous?.avatar || null,
            profileUrl: data.profileUrl || previous?.profileUrl || null,
            games: data.games.slice(0, 500),
            addedBy: previous?.addedBy || user.uid,
            addedByName: previous ? (previous.addedByName || null) : (user.displayName || null), updatedAt: stamp };
    }

function createSteamLibraryRefresh({ db, session, getUser, getLibraries, isAdmin = () => false,
        stamp, fetcher = (...args) => typeof LanApi !== 'undefined' ? LanApi.fetch(...args) : fetch(...args), now = () => Date.now(), ttl = 86400000, retryMs = 900000 } = {}) {
        const pending = new Map(), failedAt = new Map();
        function refresh(id, { force = false } = {}) {
            if (pending.has(id)) return pending.get(id);
            const user = getUser(), original = getLibraries()[id];
            if (!session.active || !user || !original || (original.addedBy !== user.uid && !(force && isAdmin()))) return Promise.resolve(false);
            if (!force && ((original.updatedAt > 0 && now() - original.updatedAt < ttl) || (failedAt.has(id) && now() - failedAt.get(id) < retryMs))) return Promise.resolve(false);
            const originalUpdatedAt = original.updatedAt;
            const current = session.guard(() => getUser()?.uid === user.uid);
            const controller = new AbortController();
            const cancel = session.defer(() => controller.abort());
            const timer = setTimeout(() => controller.abort(), 15000);
            const task = Promise.resolve().then(async () => {
                const res = await fetcher('/api/steam-library?profile=' + encodeURIComponent(id) + '&refresh=1', { signal: controller.signal, cache: 'no-store' });
                const data = await res.json();
                if (!current()) return false;
                if (!res.ok || data.missingKey) throw new Error('Steam indisponible. Réessaie dans quelques minutes.');
                if (data.privateProfile) throw new Error('Détails du jeu privés sur Steam. Passe-les en Public puis réessaie.');
                if (data.steamId !== id) throw new Error('Réponse Steam invalide.');
                steamLibraryRecord(data, original, user, stamp);
                const result = await db.ref('lan/steamLibraries/' + id).transaction(existing => {
                    if (!current() || !existing || existing.updatedAt !== originalUpdatedAt) return;
                    return steamLibraryRecord(data, existing, user, stamp);
                }, undefined, false);
                if (current()) failedAt.delete(id);
                return result.committed;
            }).catch(error => {
                if (!current()) return false;
                failedAt.set(id, now());
                throw error;
            }).finally(() => {
                clearTimeout(timer); cancel();
                if (pending.get(id) === task) pending.delete(id);
            });
            pending.set(id, task);
            return task;
        }
        return { refresh,
            ensure() { return Promise.allSettled(Object.keys(getLibraries()).map(id => refresh(id))); },
            reset() { pending.clear(); failedAt.clear(); }
        };
    }

function createGamepassCatalog({ fetcher = (...args) => typeof LanApi !== 'undefined' ? LanApi.fetch(...args) : fetch(...args), storage = null,
        now = () => Date.now(), ttl = 86400000, timeoutMs = 10000 } = {}) {
        const key = 'lan-demain:gamepass:v1', subscribers = new Set();
        let games = [], updatedAt = 0, status = 'idle', promise = null;
        const normalize = value => {
            if (!Array.isArray(value)) throw new Error('Invalid Game Pass catalog.');
            return value.map(game => typeof game === 'string' ? { name: game } : game)
                .filter(game => game && typeof game.name === 'string' && game.name.trim())
                .map(game => ({ name: game.name.trim(), ...(typeof game.id === 'string' ? { id: game.id } : {}) }));
        };
        try {
            const cached = JSON.parse(storage?.getItem(key) || 'null');
            if (cached && Number.isFinite(cached.ts) && cached.ts > 0 && cached.ts <= now()
                && now() - cached.ts < ttl) {
                games = normalize(cached.games);
                updatedAt = cached.ts;
                status = games.length ? 'ready' : 'empty';
            }
        } catch { /* Un cache illisible est un cache absent. */ }
        const state = () => ({ status, games, updatedAt });
        const notify = () => subscribers.forEach(callback => callback(state()));
        function ensure({ force = false } = {}) {
            if (promise) return promise;
            if (!force && (status === 'error' || ((status === 'ready' || status === 'empty') && now() - updatedAt < ttl))) {
                return Promise.resolve(games);
            }
            const controller = new AbortController();
            const timer = setTimeout(() => controller.abort(), timeoutMs);
            status = 'loading';
            // La promesse est publiée avant de notifier les vues : un abonné ne
            // peut pas déclencher un deuxième téléchargement pendant ce rendu.
            promise = Promise.resolve()
                .then(() => fetcher('/api/gamepass-catalog', { signal: controller.signal }))
                .then(response => {
                    if (!response.ok) throw new Error('Game Pass unavailable.');
                    return response.json();
                })
                .then(data => normalize(data && data.games))
                .then(value => {
                    games = value;
                    updatedAt = now();
                    status = games.length ? 'ready' : 'empty';
                    try { storage?.setItem(key, JSON.stringify({ ts: updatedAt, games })); }
                    catch { /* Le catalogue reste utilisable sans localStorage. */ }
                    notify();
                    return games;
                }, () => {
                    // Garder le dernier résultat connu sans transformer une
                    // panne en catalogue vide valide pour 24 heures.
                    status = 'error';
                    notify();
                    return games;
                })
                .finally(() => { clearTimeout(timer); promise = null; });
            notify();
            return promise;
        }
        return {
            state, ensure,
            subscribe(callback) { subscribers.add(callback); return () => subscribers.delete(callback); }
        };
    }
return {steamLibraryRecord,createSteamLibraryRefresh,createGamepassCatalog};
})();
if(typeof module!=='undefined'&&module.exports)module.exports=LanCatalogs;
