const assert = require('assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const root = path.resolve(__dirname, '..');
const read = file => fs.readFileSync(path.join(root, file), 'utf8');
const source = read('core.js') + '\nthis.__ach={TCG,buildCardSet,cardImage,cardArtKey,calculateScores,tcgSetDeletionPlan,latestLanArchiveTimestamp,lanRecapHighlights,cardStacks,filterCardStacks,filterTradeStacks,preferredTradeCard,achievementAwardId,achievementById,achievementRevealTheme,achievementState,pendingAchievements,xpTotal,hasXpAward,isXpAwardRevoked,achievementGrantRecord,achievementGrantIfMissing,achievementResetRecord,achievementResetUpdates,unseenAchievementAwards,tcgArchiveSnapshot,tcgArchiveView,tcgArchivedSets,unsealedPurchases};';
const context = vm.createContext({ console, URL, Date, Math, Promise, Set, Map });
vm.runInContext(source, context, { filename: 'core.js' });
const ach = context.__ach;
const plain = value => JSON.parse(JSON.stringify(value));

const libraryGames = Array.from({ length: 858 }, (_, i) => ({
    name: 'Jeu ' + i,
    owners: 1,
    appId: i + 1
}));
libraryGames[857].name = 'Jeu prioritaire';
libraryGames[857].owners = 4;
const cappedSet = ach.buildCardSet([], { games: libraryGames, libraries: 5 });
assert.strictEqual(ach.TCG.SET_SIZE, 236);
assert.strictEqual(Object.keys(cappedSet).length, ach.TCG.SET_SIZE,
    'A large Steam library pool must be capped to a classic card-set size');
assert(Object.values(cappedSet).some(card => card.name === 'Jeu prioritaire'),
    'Shared games must keep their ranking priority when the set is capped');
const crowdedPool = Array.from({ length: 300 }, (_, index) => ({
    name: 'Partage ' + index,
    owners: 5,
    appId: 9000 + index
}));
crowdedPool.push({ name: 'Vote recent', owners: 0, appId: 9999 });
assert(Object.values(ach.buildCardSet([
    { name: 'Vote recent', score: 1 }
], { games: crowdedPool, libraries: 5 })).some(card => card.name === 'Vote recent'),
    'A voted game must not be evicted from a capped set by highly-owned library games');
assert.strictEqual(Object.keys(ach.buildCardSet([], {
    games: libraryGames.slice(0, 20),
    libraries: 5
})).length, 20, 'A small pool must not be padded to the cap');

const rarityPool = [];
for (let index = 0; index < 12; index += 1) {
    rarityPool.push({ name: 'Shared ' + index, owners: 5, appId: 1000 + index });
}
for (let index = 0; index < 83; index += 1) {
    rarityPool.push({ name: 'Library ' + index, owners: 1, appId: 2000 + index });
}
const votedNames = Array.from({ length: 12 }, (_, index) => 'Voted ' + (index + 1));
votedNames.forEach((name, index) => {
    rarityPool.push({ name, owners: 0, appId: 3000 + index });
});
const voteLedSet = ach.buildCardSet(votedNames.map((name, index) => ({
    name,
    score: 20 - Math.floor(index / 2)
})), { games: rarityPool, libraries: 5 });
const signatures = Object.values(voteLedSet).filter(card => card.rarity === 'signature');
const showcases = Object.values(voteLedSet).filter(card => card.rarity === 'showcase');
const firebaseCardFields = new Set(['name', 'rarity', 'score', 'owners', 'appId']);
Object.values(voteLedSet).forEach(card => {
    assert(Object.keys(card).every(field => firebaseCardFields.has(field)),
        'Generated cards must only use fields accepted by Firebase rules');
});
assert.deepStrictEqual(signatures.map(card => card.name), votedNames.slice(0, 8).map(name => name + ' — Signature'),
    'The first eight voted games must become explicitly named Signature variants');
assert(showcases.length > 0, 'A full-size rarity fixture must expose Showcase slots');
assert.deepStrictEqual(showcases.map(card => card.name), votedNames.slice(0, 8),
    'Every Signature game must also exist as a base-art Showcase card');
signatures.forEach((signature, index) => {
    const signatureKey = Object.entries(voteLedSet).find(([, card]) => card === signature)[0];
    assert.strictEqual(ach.cardArtKey({ gameKey: signatureKey }), 'voted ' + (index + 1),
        'Signature artwork must resolve to the base game key');
    assert(Object.values(voteLedSet).some(card => card.rarity === 'showcase'
        && card.name === votedNames[index] && card.appId === signature.appId));
});
assert.strictEqual(
    ach.cardImage({ gameKey: 'voted 1', rarity: 'showcase', appId: 3000 }, { 'voted 1': 'data:image/png;base64,custom' }),
    'https://cdn.cloudflare.steamstatic.com/steam/apps/3000/header.jpg',
    'Only Signature cards may reuse custom artwork'
);
assert.strictEqual(
    ach.cardImage({ gameKey: '__signature--voted 1', rarity: 'signature', appId: 3000 }, { 'voted 1': 'data:image/png;base64,custom' }),
    'data:image/png;base64,custom'
);

const stackFixture = [
    { id: 'alpha-1', owner: 'alice', gameKey: 'alpha', name: 'Alpha', rarity: 'common', foil: false, mintedAt: 1 },
    { id: 'alpha-2', owner: 'alice', gameKey: 'alpha', name: 'Alpha', rarity: 'common', foil: false, mintedAt: 2 },
    { id: 'alpha-foil', owner: 'alice', gameKey: 'alpha', name: 'Alpha', rarity: 'common', foil: true, mintedAt: 3 },
    { id: 'beta-1', owner: 'alice', gameKey: 'beta', name: 'Bêta', rarity: 'rare', foil: false, mintedAt: 4 },
    { id: 'alpha-bob', owner: 'bob', gameKey: 'alpha', name: 'Alpha', rarity: 'common', foil: false, mintedAt: 5 },
    { id: 'gamma-bob', owner: 'bob', gameKey: 'gamma', name: 'Gamma', rarity: 'uncommon', foil: false, mintedAt: 6 }
];
const aliceStacks = plain(ach.cardStacks(stackFixture, 'alice'));
assert.strictEqual(aliceStacks.length, 2, 'A collection must group physical copies by game');
const alphaStack = aliceStacks.find(stack => stack.gameKey === 'alpha');
assert.deepStrictEqual(
    { count: alphaStack.count, foils: alphaStack.foils, spares: alphaStack.spares },
    { count: 3, foils: 1, spares: 2 },
    'A stack must expose its ×N count, foil count and tradeable surplus'
);
assert.deepStrictEqual(plain(ach.filterCardStacks(aliceStacks, 'ALPH')).map(row => row.gameKey), ['alpha']);
assert.deepStrictEqual(plain(ach.filterTradeStacks(aliceStacks, 'spares')).map(row => row.gameKey), ['alpha'],
    'The offer-side default must only show stacks with a spare copy');
const bobStacks = plain(ach.cardStacks(stackFixture, 'bob'));
assert.deepStrictEqual(
    plain(ach.filterTradeStacks(bobStacks, 'missing', new Set(aliceStacks.map(row => row.gameKey))))
        .map(row => row.gameKey),
    ['gamma'],
    'The request-side default must only show cards missing from my collection'
);
assert.strictEqual(ach.preferredTradeCard(stackFixture, 'alice', 'alpha').id, 'alpha-1',
    'Quick trade selection must prefer a normal spare over the foil keepsake');

const recapEconomy = {
    ticks: { alice: { count: 2 } },
    ledger: {
        aliceAward: { uid: 'alice', delta: 100, type: 'challenge', by: 'greg-admin', ts: 200 },
        bobAward: { uid: 'bob', delta: 120, type: 'challenge', by: 'greg-admin', ts: 220 },
        oldAward: { uid: 'alice', delta: 999, type: 'challenge', ts: 50 },
        ignoredDebit: { uid: 'alice', delta: -40, type: 'purchase', ts: 230 }
    },
    purchases: {
        aliceBuy: { uid: 'alice', price: 40, status: 'granted', resolvedBy: 'greg-admin', ts: 230 },
        bobBuy: { uid: 'bob', price: 40, status: 'granted', resolvedBy: 'greg-admin', ts: 240 },
        oldAliceBuy: { uid: 'alice', price: 500, status: 'granted', ts: 50 }
    }
};
const recapQuests = {
    challenges: { c1: { category: 'fun' }, c2: { category: 'social' } },
    claims: {
        aliceOne: { uid: 'alice', challengeId: 'c1', status: 'granted', resolvedBy: 'greg-admin', ts: 200 },
        aliceTwo: { uid: 'alice', challengeId: 'c2', status: 'granted', resolvedBy: 'greg-admin', ts: 210 },
        bobOne: { uid: 'bob', challengeId: 'c1', status: 'granted', resolvedBy: 'greg-admin', ts: 220 },
        oldBob: { uid: 'bob', challengeId: 'c2', status: 'granted', ts: 50 }
    }
};
assert.strictEqual(ach.latestLanArchiveTimestamp({ old: { timestamp: 50 }, latest: { timestamp: 100 } }), 100);
const recap = plain(ach.lanRecapHighlights(
    recapEconomy, {}, ['alice', 'bob', 'greg-admin', 'zero'], recapQuests, 100
));
assert.strictEqual(recap.totalEarned, 240, 'Recap earnings must include attendance and positive ledger awards');
assert.strictEqual(recap.totalSpent, 80, 'Recap spending must ignore purchase receipts from earlier LANs');
assert.deepStrictEqual(recap.earner.uids, ['alice', 'bob'], 'Recap must preserve ties for the top earner badge');
assert.deepStrictEqual(recap.spender.uids, ['alice', 'bob'], 'Recap must preserve ties for the spender badge');
assert.strictEqual(recap.totalChallenges, 3, 'Recap challenges must ignore claims from earlier LANs');
assert.deepStrictEqual(recap.challenger, { uids: ['alice'], value: 2 });
assert.deepStrictEqual(recap.rankings.earned, [
    { uid: 'alice', value: 120, rank: 1 },
    { uid: 'bob', value: 120, rank: 1 },
    { uid: 'greg-admin', value: 0, rank: 3 }, { uid: 'zero', value: 0, rank: 3 }
], 'Credits validated by an admin must remain attributed to their requesting players');
assert.deepStrictEqual(recap.rankings.spent, [
    { uid: 'alice', value: 40, rank: 1 },
    { uid: 'bob', value: 40, rank: 1 },
    { uid: 'greg-admin', value: 0, rank: 3 }, { uid: 'zero', value: 0, rank: 3 }
], 'Purchases validated by an admin must remain attributed to their requesting players');
assert.deepStrictEqual(recap.rankings.challenges, [
    { uid: 'alice', value: 2, rank: 1 },
    { uid: 'bob', value: 1, rank: 2 },
    { uid: 'greg-admin', value: 0, rank: 3 }, { uid: 'zero', value: 0, rank: 3 }
], 'Challenges must rank claim.uid, never resolvedBy');
assert.equal(recap.rankings.earned.find(row => row.uid === 'greg-admin').value, 0, 'Validation does not credit the admin; zero-score players remain visible');
assert.equal(recap.rankings.spent.find(row => row.uid === 'greg-admin').value, 0, 'Validation does not credit the admin; zero-score players remain visible');
assert.equal(recap.rankings.challenges.find(row => row.uid === 'greg-admin').value, 0, 'Validation does not credit the admin; zero-score players remain visible');
assert.strictEqual(recap.collector, null, 'An absent set must not create an irrelevant collection badge');
const emptyRecap = plain(ach.lanRecapHighlights({}, {}, ['zero']));
assert.strictEqual(emptyRecap.earner, null);
assert.strictEqual(emptyRecap.spender, null);
assert.strictEqual(emptyRecap.challenger, null);
assert.strictEqual(emptyRecap.totalEarned, 0);
const recapSet = ach.buildCardSet([], {
    games: Array.from({ length: 8 }, (_, index) => ({
        name: 'Recap ' + index,
        owners: 1,
        appId: 7000 + index
    })),
    libraries: 2
});
const collectionRecap = plain(ach.lanRecapHighlights({}, {
    currentSet: 'recap-set',
    sets: { 'recap-set': { name: 'Recap', cards: recapSet } },
    packs: {
        ghostPack: {
            uid: 'ghost-collector',
            setId: 'recap-set',
            status: 'opened',
            origin: 'gift',
            sealedAt: 100,
            openedAt: 200
        }
    }
}, []));
assert.deepStrictEqual(collectionRecap.collector.uids, ['ghost-collector'],
    'A card owner must remain eligible for best collection after leaving presence lists');
assert.strictEqual(collectionRecap.packs, 1);
assert(collectionRecap.cards > 0);
assert.deepStrictEqual(collectionRecap.rankings.collection.map(row => row.uid), ['ghost-collector']);
assert.strictEqual(collectionRecap.totalSpent, 0,
    'A booster gifted by an admin must not count as a player purchase');
assert.strictEqual(collectionRecap.spender, null,
    'A gifted booster must not create a top spender badge');

assert.deepStrictEqual(plain(ach.calculateScores({
    old: { roundId: 'round-old', votes: { p1: ['Ancien jeu'] } },
    fresh: { roundId: 'round-new', votes: { p1: ['Nouveau jeu'] } }
}, { voteRoundId: 'round-new' })), [{ name: 'Nouveau jeu', score: 5 }],
    'Set scores must ignore ballots from an older LAN round');

const deletionFixture = {
    currentSet: 'set-live',
    sets: {
        'set-live': { cards: { a: {}, b: {} } },
        'set-test': { cards: { c: {} } }
    },
    packs: {
        livePack: { setId: 'set-live' },
        testPack: { setId: 'set-test' }
    },
    trades: { trade1: { status: 'pending' } }
};
const testPlan = plain(ach.tcgSetDeletionPlan(deletionFixture, 'set-test', 999));
assert.strictEqual(testPlan.updates['sets/set-test'], null);
assert.strictEqual(testPlan.updates['packs/testPack'], null);
assert.strictEqual(testPlan.updates.trades, null);
assert.strictEqual(testPlan.updates.currentSet, undefined);
const livePlan = plain(ach.tcgSetDeletionPlan(deletionFixture, 'set-live', 999));
assert.strictEqual(livePlan.current, true);
assert.strictEqual(livePlan.updates.currentSet, null);
assert.strictEqual(livePlan.updates.packs, null);
assert.strictEqual(livePlan.updates.resetAt, 999);

const uid = 'player-beta';
const admin = { uid: 'admin-1', name: 'Greg' };
const beta = ach.achievementById('beta');
const themedIds = ['first-buy', 'pack-1', 'lan-3', 'challenge-all', 'vote-kingmaker', 'beta'];
const revealThemes = themedIds.map(id => ach.achievementRevealTheme(ach.achievementById(id)));
assert.deepStrictEqual(plain([...new Set(revealThemes.map(theme => theme.family))].sort()),
    ['challenge', 'collection', 'commerce', 'legacy', 'prototype', 'vote']);
assert(revealThemes.every(theme => theme.accent && theme.accent2 && theme.rarity && theme.mark));
const awardId = ach.achievementAwardId(uid, beta.id);
const data = {
    economy: {}, tcg: {}, cards: [], history: {}, quests: {}, profiles: {}, roles: {},
    votes: { [uid]: { name: 'Beta', votes: { p1: ['LORT'] } } },
    settings: { beta: true }, xp: { awards: {} }
};

const initial = ach.achievementState(data, uid).find(row => row.ach.id === 'beta');
assert.strictEqual(initial.reached, true, 'Beta Tester fixture should be eligible');
assert.strictEqual(initial.pending, true, 'Eligible unawarded achievement should be pending');

const grant = ach.achievementGrantRecord(uid, beta, admin, 100);
assert.deepStrictEqual(plain(ach.achievementGrantIfMissing(null, uid, beta, admin, 100)), plain(grant),
    'Automatic grants may create a genuinely missing award');
assert.strictEqual(ach.achievementGrantIfMissing(grant, uid, beta, admin, 200), undefined,
    'Opening another tab must not refresh an existing award timestamp');
assert.strictEqual(ach.achievementGrantIfMissing(
    ach.achievementResetRecord(uid, beta, admin, 200), uid, beta, admin, 300
), undefined, 'Automatic grants must preserve an admin reset tombstone');
data.xp.awards[awardId] = grant;
assert.strictEqual(ach.hasXpAward(data.xp, awardId), true);
assert.strictEqual(ach.xpTotal(data.xp, uid), beta.xp);
assert.strictEqual(ach.achievementState(data, uid).find(row => row.ach.id === 'beta').owned, true);

const reset = ach.achievementResetRecord(uid, beta, admin, 200);
data.xp.awards[awardId] = reset;
const resetState = ach.achievementState(data, uid).find(row => row.ach.id === 'beta');
assert.strictEqual(ach.hasXpAward(data.xp, awardId), false);
assert.strictEqual(ach.isXpAwardRevoked(data.xp, awardId), true);
assert.strictEqual(resetState.owned, false);
assert.strictEqual(resetState.revoked, true);
assert.strictEqual(resetState.pending, false, 'Admin reset must suppress automatic reacquisition');
assert.strictEqual(ach.xpTotal(data.xp, uid), 0, 'Reset must remove achievement XP');
assert(!ach.pendingAchievements(data, [uid]).some(row => row.ach.id === 'beta'));

const updates = plain(ach.achievementResetUpdates(uid, beta, {
    equippedTitleId: 'beta',
    featuredAchievement1: 'first-buy',
    featuredAchievement2: 'beta',
    featuredAchievement3: 'beta'
}, admin, 300));
assert.strictEqual(updates[`lan/xp/awards/${awardId}`].revoked, true);
assert.strictEqual(updates[`lan/users/${uid}/equippedTitleId`], null);
assert(!Object.prototype.hasOwnProperty.call(updates, `lan/users/${uid}/featuredAchievement1`));
assert.strictEqual(updates[`lan/users/${uid}/featuredAchievement2`], null);
assert.strictEqual(updates[`lan/users/${uid}/featuredAchievement3`], null);

const reassigned = ach.achievementGrantRecord(uid, beta, admin, 400);
assert.strictEqual(Object.prototype.hasOwnProperty.call(reassigned, 'revoked'), false);
data.xp.awards[awardId] = reassigned;
assert.strictEqual(ach.achievementState(data, uid).find(row => row.ach.id === 'beta').owned, true);
assert.strictEqual(ach.xpTotal(data.xp, uid), beta.xp);

let unseen = ach.unseenAchievementAwards(data.xp, uid, {}, 350);
assert.deepStrictEqual(plain(unseen.map(row => row.refId)), ['beta']);
assert.strictEqual(ach.unseenAchievementAwards(data.xp, uid, { beta: 400 }, 350).length, 0,
    'An acknowledged grant must not replay on another device');
data.xp.awards[awardId] = ach.achievementGrantRecord(uid, beta, admin, 500);
unseen = ach.unseenAchievementAwards(data.xp, uid, { beta: 400 }, 350);
assert.strictEqual(unseen.length, 1, 'A newer regrant must replay the ceremony');
data.xp.awards[awardId] = ach.achievementResetRecord(uid, beta, admin, 600);
assert.strictEqual(ach.unseenAchievementAwards(data.xp, uid, { beta: 400 }, 350).length, 0,
    'Reset tombstones are not unlock ceremonies');

const setCards = {
    game1: { name: 'Jeu archive', rarity: 'rare', score: 12, appId: 42 }
};
const archiveSnapshot = ach.tcgArchiveSnapshot({
    currentSet: 'set-1',
    sets: { 'set-1': { name: 'Set Alpha', ts: 123, cards: setCards } },
    packs: {},
    trades: {}
});
assert.strictEqual(archiveSnapshot.setName, 'Set Alpha');
assert.strictEqual(archiveSnapshot.setCreatedAt, 123);
assert.deepStrictEqual(plain(archiveSnapshot.setCards), setCards);
const historyEntry = {
    name: 'LAN précédente',
    date: '27/08/2026',
    timestamp: 456,
    tcgArchive: Object.assign({}, archiveSnapshot, {
        cards: [{ id: 'card-1', gameKey: 'game1', name: 'Jeu archive', rarity: 'rare', appId: 42, foil: true, owner: uid }]
    })
};
const archiveView = ach.tcgArchiveView(historyEntry, uid);
assert.strictEqual(archiveView.archived, true);
assert.strictEqual(archiveView.cards[0].owner, uid);
assert.deepStrictEqual(plain(ach.tcgArchivedSets({ round1: historyEntry }).map(row => row.id)), ['round1']);

const packEconomy = {
    catalog: { booster: { kind: 'pack' } },
    purchases: {
        old: { uid, itemId: 'booster', status: 'granted', ts: 100 },
        fresh: { uid, itemId: 'booster', status: 'granted', ts: 300 }
    }
};
assert.deepStrictEqual(
    plain(ach.unsealedPurchases(packEconomy, { resetAt: 200, packs: {} }, uid).map(row => row.id)),
    ['fresh'],
    'A collection reset must not recreate boosters from older granted purchases'
);

const desktop = read('newScript.js');
const mobile = read('mobile.js');
const desktopHtml = read('desktop.html');
const mobileHtml = read('m.html');
const desktopCss = read('desktop-v2.css');
const mobileCss = read('mobile.css');
const rules = JSON.parse(read('database.rules.json'));
assert(desktopHtml.includes('id="ach-admin-list"') && desktop.includes('achievementResetUpdates('));
assert(desktopHtml.includes('id="ach-admin-list-dashboard"'), 'Editor must exist outside the active LAN view');
assert(desktopHtml.includes('id="btn-preview-achievement-dashboard"'));
assert(desktopHtml.includes('id="achievement-preview-select-dashboard"') && desktopHtml.includes('id="btn-preview-all-achievements-dashboard"'));
assert(desktopHtml.includes('id="achievement-preview-select-lan"') && desktopHtml.includes('id="btn-preview-all-achievements-lan"'));
assert(desktop.includes('previewAllAchievementReveals') && desktop.includes('achievementRevealTheme(ach)'));
assert(desktopHtml.includes('id="achievement-unlock-overlay"') && desktop.includes('unseenAchievementAwards('));
assert(mobileHtml.includes('id="m-ach-admin-list"') && mobile.includes('achievementResetUpdates('));
assert(mobileHtml.includes('id="m-ach-preview"') && mobileHtml.includes('id="m-ach-unlock"'));
assert(mobileHtml.includes('id="m-ach-preview-select"') && mobileHtml.includes('id="m-ach-preview-all"'));
assert(mobile.includes('previewAllMobileAchievementReveals') && mobile.includes('achievementRevealTheme(ach)'));
assert(mobile.includes('queuePendingMobileAchievementReveals') && mobile.includes('navigator.vibrate'));
for (const client of [desktop, mobile]) {
    assert(client.includes('.transaction(current => (Number(current) || 0) >= ts ? undefined : ts)'),
        'Achievement ceremonies must be claimed atomically before display');
    assert(client.includes('.transaction(current => achievementGrantIfMissing('),
        'Automatic grants must be create-only transactions');
    assert(client.includes('!achievementXpReady'),
        'Automatic grants must wait for the XP journal before calculating pending awards');
    assert(!client.includes('.set(Number(entry.award.ts)'),
        'Closing a ceremony must not be the first acknowledgement write');
    assert(client.includes("'new-lan'") && fs.readFileSync(path.join(root, 'server/lifecycle.cjs'), 'utf8').includes('tcgArchive:core.tcgArchiveSnapshot(snapshot.tcg)'), 'New LAN history must include the complete TCG archive');
}
assert(desktopHtml.includes('id="tcg-set-view"') && desktopHtml.includes('id="btn-reset-player-cards"'));
assert(mobileHtml.includes('id="m-set-view"') && mobileHtml.includes('id="m-reset-player-cards"'));
assert(desktopHtml.includes('id="tcg-set-admin-list"') && desktop.includes('function deleteTcgSet('));
assert(mobileHtml.includes('id="m-set-admin-list"') && mobile.includes('function deleteMobileTcgSet('));
for (const client of [desktop, mobile]) {
    assert(/function freshSetInputs\(\)[\s\S]{0,500}lan\/votes[\s\S]{0,500}lan\/steamLibraries/.test(client),
        'Set recreation must reread votes and libraries from Firebase');
    assert(client.includes('tcgSetDeletionPlan('), 'Admin set deletion must use the shared cascade plan');
}
assert((desktop.match(/freshSetInputs\(\)/g) || []).length >= 3,
    'Desktop must refresh once for the preview and again immediately before minting');
for (const family of ['commerce', 'collection', 'legacy', 'challenge', 'vote', 'prototype']) {
    assert(desktopCss.includes(`data-ach-family="${family}"`), `Desktop reveal theme missing: ${family}`);
    assert(mobileCss.includes(`data-ach-family="${family}"`), `Mobile reveal theme missing: ${family}`);
}
assert(fs.readFileSync(path.join(root, 'server/lifecycle.cjs'), 'utf8').includes('core.isXpAwardRevoked(lan.xp,key)'), 'Server closure must preserve explicit achievement revocations');
const userRules = rules.rules.lan.users['$uid'];
for (const field of ['equippedTitleId', 'featuredAchievement1', 'featuredAchievement2', 'featuredAchievement3']) {
    assert(userRules[field]['.write'].includes("val() === 'admin'"), `${field} must allow admin cleanup`);
}
assert.strictEqual(rules.rules.lan.xp.awards['$award_id'].revoked['.validate'], '!newData.exists() || newData.isBoolean()');
assert(userRules.seenAchievements['$achievement_id']['.write'].includes('auth.uid === $uid'));
assert(rules.rules.lan.tcg.packs['.write'].includes('!newData.exists()')
    && rules.rules.lan.tcg.trades['.write'].includes('!newData.exists()'),
    'Gamemasters need collection-level delete permission for player-card reset');
assert(!rules.rules.lan.tcg.trades['$trade_id']['.write'].includes('lanFinished'),
    'Players must still be able to create and resolve trades after LAN closure');
assert(rules.rules.lan.tcg.resetAt['.write'].includes("val() !== true")
    && rules.rules.lan.tcg.resetAt['.validate'].includes('newData.val() === now'),
    'The durable reset marker must be gamemaster-writable only during an open LAN');
assert(/20260901-trade-workspace/.test(desktopHtml) && /20260901-trade-workspace/.test(mobileHtml));

console.log('Achievement and TCG archive checks passed (atomic ceremony claim, reset, archived sets).');
