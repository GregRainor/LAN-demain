/* Ressources d'une session et catalogue public partagés par les deux interfaces.
   Les données métier restent dans core.js ; aucun rendu n'est déclenché ici. */
const LanRuntime = (() => {
    function createSessionScope() {
        let active = false, generation = 0;
        const cleanups = new Set();
        function stop() {
            active = false;
            generation++;
            const pending = [...cleanups].reverse();
            cleanups.clear();
            pending.forEach(cleanup => {
                try { cleanup(); } catch (error) { console.debug('Nettoyage de session :', error); }
            });
        }
        function guard(callback) {
            const current = generation;
            return (...args) => {
                if (active && current === generation) return callback(...args);
            };
        }
        function defer(cleanup) {
            if (!active) { cleanup(); return () => {}; }
            cleanups.add(cleanup);
            return () => { if (cleanups.delete(cleanup)) cleanup(); };
        }
        return {
            get active() { return active; },
            start() { stop(); active = true; },
            stop, guard, defer,
            listen(ref, handler, onError) {
                const value = guard(handler), error = onError && guard(onError);
                const off = defer(() => ref.off('value', value));
                if (active) ref.on('value', value, error);
                return off;
            },
            interval(callback, delay) {
                if (!active) return null;
                const id = setInterval(guard(callback), delay);
                defer(() => clearInterval(id));
                return id;
            },
            timeout(callback, delay) {
                if (!active) return null;
                let cleanup;
                const id = setTimeout(guard(() => { cleanups.delete(cleanup); callback(); }), delay);
                cleanup = () => clearTimeout(id);
                defer(cleanup);
                return id;
            },
            on(target, event, callback, options) {
                const handler = guard(callback);
                if (active) target.addEventListener(event, handler, options);
                return defer(() => target.removeEventListener(event, handler, options));
            }
        };
    }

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
        stamp, fetcher = (...args) => fetch(...args), now = () => Date.now(), ttl = 86400000, retryMs = 900000 } = {}) {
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

    function createGamepassCatalog({ fetcher = (...args) => fetch(...args), storage = null,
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
    // Les snapshots mettent à jour l'état immédiatement ; seules les vues sont
    // regroupées. Une vue masquée garde son invalidation jusqu'à son ouverture.
    function createRenderer({ frame = requestAnimationFrame, cancel = cancelAnimationFrame } = {}) {
        const tasks = new Map(), dirty = new Set();
        let pending = null;
        function flush() {
            if (pending !== null) cancel(pending);
            pending = null;
            for (const key of [...dirty]) {
                const task = tasks.get(key);
                if (!task || !task.visible()) continue;
                dirty.delete(key);
                task.render();
            }
        }
        function schedule() { if (pending === null) pending = frame(flush); }
        return {
            add(key, domains, render, visible = () => true) { tasks.set(key, { domains: new Set(domains), render, visible }); },
            invalidate(domain) {
                for (const [key, task] of tasks) if (domain === '*' || task.domains.has(domain)) dirty.add(key);
                schedule();
            },
            reveal: flush,
            stop() { if (pending !== null) cancel(pending); pending = null; dirty.clear(); },
            pendingKeys: () => [...dirty]
        };
    }

    // Chaque ligne garde son nœud et ses handlers tant que ses données restent
    // identiques. L'ordre peut changer sans vider la liste ou recréer les voisins.
    function keyedChildren(mount, rows) {
        const old = mount.__lanRows || new Map(), next = new Map();
        let position = mount.firstChild;
        for (const row of rows) {
            const signature = JSON.stringify(row.value), previous = old.get(row.key);
            const node = previous && previous.signature === signature ? previous.node : row.build();
            if (node !== position) mount.insertBefore(node, position);
            position = node.nextSibling;
            next.set(row.key, { signature, node });
        }
        while (position) { const following = position.nextSibling; position.remove(); position = following; }
        mount.__lanRows = next;
    }
    function claimQuote(challenge) {
        return { schemaVersion: 2, rewardVersion: Number(challenge.updatedAt || challenge.approvedAt) || 0 };
    }
    function claimResolutionUpdate(claimId, claim, status, actor, stamp) {
        if (!/^[A-Za-z0-9_-]{1,128}$/.test(claimId) || !['granted', 'refused'].includes(status)) throw new Error('Résolution invalide.');
        if (!claim || !actor?.uid || !claim.uid || !['pending', 'granted', 'refused'].includes(claim.status)) throw new Error('Réclamation introuvable.');
        const zl = Number(claim.zl), xp = Number(claim.xp);
        if (![zl, xp].every(value => Number.isInteger(value) && value >= 0 && value <= 100000)) throw new Error('Récompense invalide.');
        const update = {}, base = 'lan/claims/' + claimId;
        update[base + '/status'] = status;
        update[base + '/resolvedBy'] = actor.uid;
        update[base + '/resolvedByName'] = actor.displayName || actor.name || 'Admin';
        update[base + '/resolvedAt'] = stamp;
        const reward = delta => ({ uid: claim.uid, delta, type: 'challenge', reason: claim.title || 'Défi relevé', refId: claimId, by: actor.uid, ts: stamp });
        if (status === 'granted') {
            if (zl > 0) update['lan/economy/ledger/claim__' + claimId] = reward(zl);
            if (xp > 0) update['lan/xp/awards/' + claim.uid + '__claim__' + claimId] = reward(xp);
        }
        return update;
    }
    async function resolveClaim(db, claimId, status, actor, stamp) {
        const ref = db.ref('lan/claims/' + claimId);
        const claim = (await ref.once('value')).val();
        const update = claimResolutionUpdate(claimId, claim, status, actor, stamp);
        if (claim.status !== 'pending') {
            if (claim.status !== status) throw new Error('Cette réclamation a déjà été tranchée autrement.');
            return { replayed: true, claim };
        }
        try { await db.ref().update(update); }
        catch (error) {
            // Une réponse perdue ou un autre admin peut avoir déjà terminé.
            const current = (await ref.once('value')).val();
            if (current?.status === status) return { replayed: true, claim: current };
            throw error;
        }
        return { replayed: false, claim };
    }

    const commandRequests = new Map();
    function sendCommand(user, settings, kind, payload) {
        if (!user) return Promise.reject(new Error('Connexion requise.'));
        const lanId = String(settings.lanId || settings.voteRoundId || 'legacy-current');
        const key = 'lan-command:' + user.uid + ':' + lanId + ':' + kind + ':' + JSON.stringify(payload);
        if (commandRequests.has(key)) return commandRequests.get(key);
        let operationId;
        try { operationId = sessionStorage.getItem(key); } catch {}
        operationId ||= crypto.randomUUID();
        try { sessionStorage.setItem(key, operationId); } catch {}
        const command = { operationId, lanId, kind, payload };
        const promise = Promise.resolve().then(async () => {
            const token = await user.getIdToken();
            // Une relance réseau conserve exactement le même identifiant.
            for (let attempt = 0; attempt < 2; attempt++) {
                try {
                    const response = await fetch('/api/commands', {
                        method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token },
                        body: JSON.stringify(command), signal: AbortSignal.timeout(15000)
                    });
                    const result = await response.json();
                    if (!response.ok) {
                        if (response.status < 500 && result.code !== 'CONFLICT') try { sessionStorage.removeItem(key); } catch {}
                        throw Object.assign(new Error(result.error || 'Commande refusée.'), { responseReceived: true });
                    }
                    try { sessionStorage.removeItem(key); } catch {}
                    return result;
                } catch (error) {
                    if (attempt || error.responseReceived) throw error;
                }
            }
        }).finally(() => commandRequests.delete(key));
        commandRequests.set(key, promise);
        return promise;
    }

    const shownCommands = new Set();
    function takeCommandFeedback(result) {
        if (result.replayed || shownCommands.has(result.operationId)) return false;
        shownCommands.add(result.operationId);
        if (shownCommands.size > 1000) shownCommands.delete(shownCommands.values().next().value);
        return true;
    }


    function archiveDetails(entry) {
        const node = (tag, text) => { const e = document.createElement(tag); if (text !== undefined) e.textContent = text; return e; };
        const details = node('details'); details.className = 'lan-archive-details';
        details.appendChild(node('summary', 'Relire le bilan complet'));
        details.addEventListener('toggle', () => {
            if (!details.open || details.dataset.loaded) return;
            details.dataset.loaded = 'true';
            const s = entry?.snapshot;
            if (s?.schemaVersion !== 2) { details.appendChild(node('p', 'Archive ancienne : participants, gains, XP et provenance détaillée — Non enregistré.')); return; }
            const names = uid => s.participants?.[uid]?.name || 'Joueur non enregistré';
            const table = (title, columns, rows) => {
                const section = node('section'); section.appendChild(node('h3', title));
                if (!rows.length) { section.appendChild(node('p', 'Aucune entrée.')); details.appendChild(section); return; }
                const wrapper = node('div'); wrapper.className = 'lan-table-scroll';
                const table = node('table'), head = node('thead'), heading = node('tr'), body = node('tbody');
                columns.forEach(label => { const th = node('th', label); th.scope = 'col'; heading.appendChild(th); }); head.appendChild(heading);
                rows.forEach(values => { const tr = node('tr'); values.forEach(value => tr.appendChild(node('td', value ?? 'Non enregistré'))); body.appendChild(tr); });
                table.append(head, body); wrapper.appendChild(table); section.appendChild(wrapper); details.appendChild(section);
            };
            details.appendChild(node('p', 'Soirée du ' + (s.settings.lanDate || 'Non enregistré') + ' au ' + (s.settings.lanEndDate || s.settings.lanDate || 'Non enregistré') + ' · Fuseau : ' + (s.timeZone || 'Non enregistré')));
            table('Les jeux', ['Jeu', 'Points'], (s.gameRanking || []).map(row => [row.name, row.score]));
            table('Les joueurs', ['Joueur', 'Identifiant', 'XP au bilan'], Object.entries(s.participants || {}).map(([uid, p]) => [p.name, uid, s.xp?.totals?.[uid] ?? 'Non enregistré']));
            for (const [key, label] of [['earned', 'Gains de złotych'], ['spent', 'Dépenses'], ['challenges', 'Défis validés'], ['collection', 'Collection']]) table(label, ['Rang', 'Joueur', 'Résultat'], (s.highlights?.rankings?.[key] || []).map(row => [row.rank, names(row.uid), row.value ?? row.owned]));
            table('Journal des points', ['Joueur', 'Motif', 'Złotych'], Object.values(s.economy?.ledger || {}).map(row => [names(row.uid), row.reason || row.type, row.delta]));
            table('Journal XP au bilan', ['Joueur', 'Motif', 'XP'], Object.values(s.xp?.awards || {}).filter(row => row.ts <= s.closedAt).map(row => [names(row.uid), row.reason || row.type, row.delta]));
            table('Défis', ['Joueur', 'Défi', 'État'], Object.values(s.quests?.claims || {}).map(row => [names(row.uid), row.title || row.challengeId, row.status]));
            table('Moments de la soirée', ['Événement', 'Jour', 'Heure', 'Organisateur'], Object.values(s.events || {}).map(row => [row.title || row.name, row.date || row.dayKey, row.time, row.creatorName || names(row.creatorId)]));
            table('Créations kocktails', ['Création', 'Auteur'], Object.values(s.cocktails?.oneshot || {}).map(row => [row.name || row.title, row.createdByName || row.creatorName || names(row.createdBy || row.creatorId)]));
            table('Sondages', ['Question', 'Réponses'], Object.values(s.polls || {}).map(row => [row.question, Object.keys(row.votes || {}).length]));
            table('Cartes et provenance', ['Carte', 'Propriétaire', 'Premier propriétaire', 'Obtenue le'], (s.cards || []).map(row => [row.name || row.gameKey, names(row.owner), row.mintedBy ? names(row.mintedBy) : 'Non enregistré', row.mintedAt ? new Date(row.mintedAt).toLocaleString('fr-FR') : 'Non enregistré']));
        });
        return details;
    }

    function browserStorage() {
        try { return localStorage; } catch { return null; }
    }
    return { createSessionScope, createSteamLibraryRefresh, steamLibraryRecord, createGamepassCatalog, browserStorage, createRenderer, keyedChildren, claimQuote, claimResolutionUpdate, resolveClaim, sendCommand, takeCommandFeedback, archiveDetails };
})();
if (typeof module !== 'undefined' && module.exports) module.exports = LanRuntime;
