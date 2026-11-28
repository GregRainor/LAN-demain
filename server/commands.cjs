'use strict';
const crypto = require('node:crypto');
const { economyBalance, availablePoints, betSettlement, itemStockLeft, isInventoryCatalogItem, tcgReplay, tradeStillValid, tcgTrades } = require('../core.js');
const { CommandError } = require('./errors.cjs');
const fail = (code, message, status) => { throw new CommandError(code, message, status); };
const id = value => typeof value === 'string' && /^[A-Za-z0-9_-]{1,128}$/.test(value);
const integer = (value, min, max) => Number.isInteger(value) && value >= min && value <= max;
const copy = value => structuredClone(value || {});
const nameOf = (users, uid) => String(users[uid]?.name || 'Un joueur').slice(0, 100);
const digest = value => crypto.createHash('sha256').update(JSON.stringify(value)).digest('hex');
function checkShape(command) {
    if (!command || !id(command.operationId) || !id(command.lanId) || typeof command.payload !== 'object' || !command.payload || Array.isArray(command.payload)) fail('INVALID', 'Commande invalide.', 400);
    const fields = {
        buy: ['itemId', 'quantity', 'expectedPrice', 'targetUid'],
        close: [], reopen: [], 'new-lan': ['name', 'timeZone'], 'set-phase': ['phase', 'topGamesCount'],
        'duel-create': ['opponentUid', 'game', 'wager'],
        'duel-answer': ['duelId', 'accepted'],
        'duel-finish': ['duelId', 'winnerUid'],
        'duel-cancel': ['duelId'],
        'bet-create': ['title', 'options'],
        'bet-validate': ['betId', 'accepted'],
        'bet-place': ['betId', 'option', 'amount'],
        'bet-resolve': ['betId', 'option'],
        'bet-cancel': ['betId'],
        adjust: ['uid', 'delta', 'reason'],
        'purchase-resolve': ['purchaseId', 'status'],
        'purchase-cancel': ['purchaseId'],
        'trade-resolve': ['tradeId', 'status']
    }[command.kind];
    if (!fields || Object.keys(command).some(key => !['operationId','lanId','kind','payload'].includes(key)) || Object.keys(command.payload).some(key => !fields.includes(key))) fail('INVALID', 'Commande inconnue.', 400);
}
async function executeCommand(store, actor, command, { now = () => Date.now(), adminUid = '' } = {}) {
    checkShape(command);
    if (!id(actor?.uid)) fail('AUTH', 'Connexion requise.', 401);
    await require('./access.cjs').requireMember(store, actor);
    if (['close','reopen','new-lan','set-phase'].includes(command.kind)) return require('./lifecycle.cjs').executeLifecycle(store, actor, command, {now,adminUid});
    const p = command.payload, op = actor.uid + '__' + command.operationId;
    const fingerprint = digest({ kind: command.kind, lanId: command.lanId, payload: p });
    const domain = command.kind.startsWith('trade-') ? 'tcg' : 'economy';
    const [settings, roles, users] = await Promise.all(['settings','roles','users'].map(path => store.get(path === 'roles' ? 'lan/access/members' : 'lan/' + path)));
    const gm = ['admin','gamemaster'].includes(roles?.[actor.uid]);
    if (String(settings?.lanId || settings?.voteRoundId || 'legacy-current') !== command.lanId) fail('ROUND_CHANGED', 'Cette commande appartient à une autre LAN.');
    if ((domain !== 'tcg' && (!settings?.isLanActive || settings.lanFinished)) || settings.lanClosing || settings.newLanOperation || settings.reopenOperation) fail('CLOSED', 'La LAN ne prend plus de nouvelles commandes.');
    const purchaseSet = command.kind === 'buy' ? await store.get('lan/tcg/currentSet') : null;
    const playerName = nameOf(users || {}, actor.uid), at = now();
    return store.transaction('lan/' + domain, data => {
        const current = copy(data);
        const existing = current.commands?.[op];
        if (existing) {
            if (existing.fingerprint !== fingerprint) fail('OPERATION_REUSED', 'Cette opération a déjà un autre contenu.');
            return { result: { ...existing.result, replayed: true } };
        }
        if (current.lanId && current.lanId !== command.lanId) fail('ROUND_CHANGED', 'Une autre LAN a commencé.');
        if (current.frozenAt && !(domain === 'tcg' && settings.lanFinished)) fail('CLOSED', 'Le bilan est en cours de préparation.');
        let result;
        if (command.kind === 'buy') {
            if (!id(p.itemId) || !integer(p.quantity, 1, 50) || !integer(p.expectedPrice, 0, 100000)) fail('INVALID', 'Achat invalide.', 400);
            const item = current.catalog?.[p.itemId];
            if (!item || item.active === false) fail('UNAVAILABLE', 'Cet article a été retiré.');
            if (item.price !== p.expectedPrice) fail('PRICE_CHANGED', 'Le prix a changé. Vérifiez la boutique.');
            if (p.targetUid && (!id(p.targetUid) || p.targetUid === actor.uid || !users?.[p.targetUid])) fail('INVALID_TARGET', 'Cible introuvable.', 400);
            if (item.needsTarget && !isInventoryCatalogItem(item) && !p.targetUid) fail('INVALID_TARGET', 'Choisissez une cible.', 400);
            if (item.kind === 'pack' && !purchaseSet) fail('NO_SET', 'Aucun set de cartes disponible.');
            const total = item.price * p.quantity, left = itemStockLeft(current, p.itemId, item);
            if (availablePoints(current, actor.uid) < total) fail('FUNDS', 'Le solde disponible est insuffisant.');
            if (left !== null && left < p.quantity) fail('STOCK', 'Il ne reste pas assez de stock.');
            current.purchases ||= {}; current.ledger ||= {};
            const purchaseIds = [];
            for (let index = 0; index < p.quantity; index++) {
                const receiptId = op + '__' + index; purchaseIds.push(receiptId);
                current.purchases[receiptId] = {
                    itemId: p.itemId, itemName: item.name || 'Article', itemDescription: item.description || '',
                    itemCategory: item.category || 'fun', price: item.price, uid: actor.uid, userName: playerName,
                    status: 'granted', ts: at, operationId: op
                };
                if (item.kind === 'pack') Object.assign(current.purchases[receiptId], { itemKind: 'pack', setId: purchaseSet });
                if (p.targetUid) Object.assign(current.purchases[receiptId], { targetUid: p.targetUid, targetName: nameOf(users, p.targetUid) });
                if (isInventoryCatalogItem(item)) Object.assign(current.purchases[receiptId], { storable: true, inventoryStatus: 'ready', inventoryOwnerUid: actor.uid });
                current.ledger['purchase__' + receiptId] = { uid: actor.uid, delta: -item.price, type: 'purchase', itemId: p.itemId, reason: item.name || 'Achat', refId: receiptId, ts: at };
            }
            result = { purchaseIds, total };
        } else if (command.kind === 'adjust') {
            if (!gm) fail('FORBIDDEN', 'Le maître du jeu ajuste les points.', 403);
            if (!id(p.uid) || !users?.[p.uid] || !integer(p.delta,-100000,100000) || !p.delta || typeof p.reason !== 'string' || !p.reason.trim() || p.reason.length>300) fail('INVALID','Ajustement invalide.',400);
            if (availablePoints(current,p.uid)+p.delta<0) fail('FUNDS','Cet ajustement rendrait le solde disponible négatif.');
            current.ledger ||= {};
            current.ledger['adjust__'+op]={uid:p.uid,delta:p.delta,type:'adjustment',reason:p.reason.trim(),by:actor.uid,byName:playerName,ts:at};
            result={adjustmentId:op};
        } else if (command.kind === 'purchase-cancel') {
            const receipt=current.purchases?.[p.purchaseId];
            if (!receipt || receipt.uid!==actor.uid || receipt.status!=='pending') fail('FORBIDDEN','Cet achat ne peut plus être annulé.',403);
            Object.assign(receipt,{status:'refused',cancelledBy:actor.uid,resolvedAt:at});
            result={purchaseId:p.purchaseId,status:'refused'};
        } else if (command.kind === 'purchase-resolve') {
            if (!gm) fail('FORBIDDEN','Le maître du jeu valide les achats.',403);
            const receipt=current.purchases?.[p.purchaseId];
            if(!receipt || receipt.status!=='pending' || !['granted','refused'].includes(p.status)) fail('TERMINAL','Cet achat a déjà été traité.');
            if(p.status==='granted' && availablePoints(current,receipt.uid)+Number(receipt.price)<Number(receipt.price)) fail('FUNDS','Le solde disponible est insuffisant.');
            Object.assign(receipt,{status:p.status,resolvedBy:actor.uid,resolvedAt:at});
            if(p.status==='granted') {
                current.ledger ||= {};
                current.ledger['purchase__'+p.purchaseId]={uid:receipt.uid,delta:-receipt.price,type:'purchase',itemId:receipt.itemId,refId:p.purchaseId,reason:receipt.itemName||'Achat',ts:at};
            }
            result={purchaseId:p.purchaseId,status:p.status};
        } else if (command.kind === 'duel-create') {
            if (!id(p.opponentUid) || p.opponentUid === actor.uid || !users?.[p.opponentUid] || !integer(p.wager,1,5000) || typeof p.game !== 'string' || !p.game.trim() || p.game.length > 80) fail('INVALID', 'Duel invalide.', 400);
            if (availablePoints(current, actor.uid) < p.wager) fail('FUNDS', 'La mise dépasse le solde disponible.');
            current.duels ||= {};
            current.duels[op] = { challengerUid: actor.uid, challengerName: playerName, opponentUid: p.opponentUid, opponentName: nameOf(users,p.opponentUid), game: p.game.trim(), wager: p.wager, status: 'pending', createdAt: at };
            result = { duelId: op };
        } else if (command.kind === 'duel-answer' || command.kind === 'duel-finish' || command.kind === 'duel-cancel') {
            if (!id(p.duelId)) fail('INVALID', 'Duel invalide.', 400);
            const duel = current.duels?.[p.duelId];
            if (!duel) fail('MISSING', 'Duel introuvable.');
            if (command.kind === 'duel-cancel') {
                if(duel.challengerUid!==actor.uid || duel.status!=='pending') fail('FORBIDDEN','Ce duel ne peut plus être annulé.',403);
                Object.assign(duel,{status:'refused',cancelledBy:actor.uid,answeredAt:at});
                result={duelId:p.duelId,status:'refused'};
            } else if (command.kind === 'duel-answer') {
                if (duel.opponentUid !== actor.uid || typeof p.accepted !== 'boolean') fail('FORBIDDEN', 'Seul l’adversaire peut répondre.', 403);
                const status = p.accepted ? 'accepted' : 'refused';
                if (duel.status !== 'pending') fail('TERMINAL', 'Ce duel a déjà reçu une réponse.');
                if (p.accepted && availablePoints(current, actor.uid) < duel.wager) fail('FUNDS', 'Le solde disponible ne couvre pas la mise.');
                Object.assign(duel, { status, answeredAt: at });
                result = { duelId: p.duelId, status };
            } else {
                if (!gm) fail('FORBIDDEN', 'Le maître du jeu valide le résultat.', 403);
                if (duel.status !== 'accepted') fail('TERMINAL', 'Ce duel ne peut plus être réglé.');
                if (![duel.challengerUid,duel.opponentUid].includes(p.winnerUid)) fail('INVALID', 'Vainqueur invalide.', 400);
                if ([duel.challengerUid,duel.opponentUid].some(uid => economyBalance(current,uid) < duel.wager)) fail('FUNDS','Une mise ne peut plus être couverte.');
                current.ledger ||= {};
                for (const [suffix, uid, delta] of [['a',duel.challengerUid,-duel.wager],['b',duel.opponentUid,-duel.wager],['prize',p.winnerUid,duel.wager*2]]) {
                    current.ledger['duel__' + p.duelId + '__' + suffix] = { uid, delta, type: suffix === 'prize' ? 'duel-prize' : 'duel-stake', refId: p.duelId, reason: duel.game, by: actor.uid, ts: at };
                }
                Object.assign(duel, { status: 'completed', winnerUid: p.winnerUid, winnerName: nameOf(users,p.winnerUid), resolvedBy: actor.uid, resolvedAt: at });
                result = { duelId: p.duelId, status: 'completed' };
            }
        } else if (command.kind === 'bet-create') {
            if (typeof p.title !== 'string' || p.title.trim().length < 3 || p.title.trim().length > 120) fail('INVALID', 'Titre invalide (3 à 120 caractères).', 400);
            if (!Array.isArray(p.options) || p.options.length < 2 || p.options.length > 4
                || p.options.some(o => typeof o !== 'string' || !o.trim() || o.trim().length > 40)) fail('INVALID', 'Il faut 2 à 4 options (1 à 40 caractères).', 400);
            current.bets ||= {};
            const options = {};
            p.options.forEach((label, index) => { options['o' + (index + 1)] = label.trim().slice(0, 40); });
            current.bets[op] = { title: p.title.trim().slice(0, 120), options: options, proposerUid: actor.uid, proposerName: playerName, status: 'pending', createdAt: at, bets: {} };
            result = { betId: op };
        } else if (command.kind === 'bet-validate' || command.kind === 'bet-place' || command.kind === 'bet-resolve' || command.kind === 'bet-cancel') {
            if (!id(p.betId)) fail('INVALID', 'Pari invalide.', 400);
            const bet = current.bets?.[p.betId];
            if (!bet) fail('MISSING', 'Pari introuvable.');
            if (command.kind === 'bet-validate') {
                if (!gm) fail('FORBIDDEN', 'Le maître du jeu valide les paris.', 403);
                if (bet.status !== 'pending' || typeof p.accepted !== 'boolean') fail('TERMINAL', 'Ce pari a déjà été tranché.');
                Object.assign(bet, { status: p.accepted ? 'open' : 'rejected', validatedBy: actor.uid, validatedAt: at });
                result = { betId: p.betId, status: bet.status };
            } else if (command.kind === 'bet-cancel') {
                if (!(gm || (bet.proposerUid === actor.uid && bet.status === 'pending'))) fail('FORBIDDEN', 'Ce pari ne peut plus être annulé.', 403);
                if (!['pending', 'open'].includes(bet.status)) fail('TERMINAL', 'Ce pari est déjà terminé.');
                Object.assign(bet, { status: 'cancelled', cancelledBy: actor.uid, cancelledAt: at });
                result = { betId: p.betId, status: 'cancelled' };
            } else if (command.kind === 'bet-place') {
                if (bet.status !== 'open') fail('TERMINAL', 'Les mises sont fermées sur ce pari.');
                if (typeof p.option !== 'string' || !bet.options?.[p.option]) fail('INVALID', 'Option inconnue.', 400);
                if (!integer(p.amount, 1, 5000)) fail('INVALID', 'Mise invalide (1 à 5000 zł).', 400);
                const mine = Number(bet.bets?.[actor.uid]?.amount) || 0;
                if (availablePoints(current, actor.uid) + mine < p.amount) fail('FUNDS', 'Le solde disponible ne couvre pas cette mise.');
                bet.bets ||= {};
                bet.bets[actor.uid] = { option: p.option, amount: p.amount, name: playerName, ts: at };
                result = { betId: p.betId, option: p.option, amount: p.amount };
            } else {
                if (!gm) fail('FORBIDDEN', 'Le maître du jeu tranche les paris.', 403);
                if (bet.status !== 'open') fail('TERMINAL', 'Ce pari ne peut plus être tranché.');
                if (typeof p.option !== 'string' || !bet.options?.[p.option]) fail('INVALID', 'Option inconnue.', 400);
                Object.assign(bet, { status: 'resolved', resolvedOption: p.option, resolvedOptionLabel: bet.options[p.option], resolvedBy: actor.uid, resolvedAt: at });
                const settlement = betSettlement(bet);
                current.ledger ||= {};
                for (const stake of settlement.stakes) {
                    if (stake.option === p.option) {
                        const payout = settlement.payouts.find(x => x.uid === stake.uid);
                        current.ledger['bet__' + p.betId + '__win__' + stake.uid] = { uid: stake.uid, delta: payout.prize, type: 'bet-prize', refId: p.betId, reason: bet.title, by: actor.uid, ts: at };
                    } else {
                        current.ledger['bet__' + p.betId + '__lose__' + stake.uid] = { uid: stake.uid, delta: -stake.amount, type: 'bet-stake', refId: p.betId, reason: bet.title, by: actor.uid, ts: at };
                    }
                }
                result = { betId: p.betId, status: 'resolved', option: p.option, pot: settlement.pot };
            }
        } else {
            if (!id(p.tradeId) || !['accepted','declined','cancelled'].includes(p.status)) fail('INVALID','Échange invalide.',400);
            const trade = tcgTrades(current).find(row => row.id === p.tradeId);
            if (!trade || trade.status !== 'pending') fail('TERMINAL','Cet échange ne peut plus être modifié.');
            const expectedUid = p.status === 'cancelled' ? trade.fromUid : trade.toUid;
            if (actor.uid !== expectedUid) fail('FORBIDDEN','Vous ne pouvez pas répondre à cet échange.',403);
            if (new Set([...trade.offer,...trade.request]).size !== trade.offer.length+trade.request.length || trade.offer.length+trade.request.length>100) fail('INVALID','Cartes dupliquées ou échange trop grand.',400);
            if (p.status === 'accepted' && !tradeStillValid(tcgReplay(current).cards, trade)) fail('OWNERSHIP','Une carte de cet échange a déjà changé de propriétaire.');
            const previousTime = Math.max(0, ...tcgTrades(current).filter(row => row.status === 'accepted').map(row => Number(row.resolvedAt) || 0));
            Object.assign(current.trades[p.tradeId], { status: p.status, resolvedAt: Math.max(at, previousTime + 1), resolvedBy: actor.uid });
            if (p.status === 'accepted' && !tcgReplay(current).applied.has(p.tradeId)) fail('OWNERSHIP','Cet échange ne peut pas être appliqué.');
            result = { tradeId: p.tradeId, status: p.status };
        }
        result.operationId = op;
        current.commands ||= {};
        current.commands[op] = { uid: actor.uid, fingerprint, kind: command.kind, at, result };
        return { value: current, result: { ...result, replayed: false } };
    });
}
module.exports = { executeCommand, CommandError, checkShape };
