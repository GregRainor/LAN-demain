/* Shared services/commands.js contract used by desktop and mobile. */
const LanCommands=(()=>{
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
                        method: 'POST', headers: { 'Content-Type': 'application/json', 'Accept-Language':typeof LanLocale!=='undefined'?LanLocale.language:'fr', Authorization: 'Bearer ' + token },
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

function takeCommandFeedback(result) {
        if (result.replayed || shownCommands.has(result.operationId)) return false;
        shownCommands.add(result.operationId);
        if (shownCommands.size > 1000) shownCommands.delete(shownCommands.values().next().value);
        return true;
    }
return {claimQuote,claimResolutionUpdate,resolveClaim,sendCommand,takeCommandFeedback};
})();
if(typeof module!=='undefined'&&module.exports)module.exports=LanCommands;
