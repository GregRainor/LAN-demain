import quota from '../server/quota.cjs';
import access from '../server/access.cjs';
import locale from '../server/locale.cjs';
import backend from '../server/commands.cjs';
import firebaseRest from '../server/firebase-rest.cjs';
import { guard } from './_guard.js';

export function createCommandHandler({ configFactory = firebaseRest.productionConfig, originGuard = guard } = {}) {
return async function handler(req, res) {
    locale.localizeResponse(req,res);
        res.setHeader('Cache-Control','no-store');
    if (req.method !== 'POST') return res.status(405).json({ error: 'Utilisez POST.' });
    if (originGuard(req, res, { strict: true })) return;
    if (Number(req.headers['content-length']) > 8192) return res.status(413).json({ error: 'Commande trop volumineuse.' });
    try {
        const raw = typeof req.body === 'string' ? req.body : JSON.stringify(req.body || {});
        if (Buffer.byteLength(raw, 'utf8') > 8192) return res.status(413).json({ error: 'Commande trop volumineuse.' });
        let command;
        try { command = JSON.parse(raw); } catch { return res.status(400).json({ error: 'Commande invalide.' }); }
        backend.checkShape(command);
        const config = configFactory();
        const match = /^Bearer (.+)$/.exec(req.headers.authorization || '');
        const actor = await firebaseRest.verifyIdentity(config, match?.[1]);
        const store=firebaseRest.createStore(config);
        await access.requireMember(store,actor);
        await quota.consumeQuota(store,actor.uid,1,{bucket:'commands',userLimit:600,globalLimit:6000});
        const result = await backend.executeCommand(store, actor, command, { adminUid: process.env.ADMIN_UID || '' });
        return res.status(200).json(result);
    } catch (error) {
        const known = error instanceof backend.CommandError;
        return res.status(known ? error.status : 503).json({ code: known ? error.code : 'UNAVAILABLE', error: known ? error.message : 'Commande indisponible. Réessayez avec la même opération.' });
    }
}

}
export default createCommandHandler();
