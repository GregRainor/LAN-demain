'use strict';

// Fictional, deliberately stable fixture. It never imports production exports.
function makeLan({ admin = 'g0-admin', player = 'g0-player', other = 'g0-other' } = {}) {
    const stamp = Date.UTC(2026, 8, 1, 18);
    const fixture = {
        lan: {
            settings: {
                lanName: 'LAN de test G0', isLanActive: true, isVotingOpen: false,
                lanFinished: false, topGamesCount: 5, voteRoundId: 'g0-round',
                lanDate: '2026-09-05', lanEndDate: '2026-09-06', lanLocation: 'Lieu fictif'
            },
            access: { members: { [admin]: 'admin', [player]: 'member', [other]: 'member' } },
            users: { [admin]: { name: 'Camille Test' }, [player]: { name: 'Alex Test' }, [other]: { name: 'Sam Test' } },
            votes: {
                [admin]: { name: 'Camille Test', roundId: 'g0-round', revision: 1, updatedAt: stamp, updatedByDevice: 'desktop', votes: { p1: ['Deep Rock Galactic'], p2: ['Rocket League'], p3: ['Valheim'] } },
                [player]: { name: 'Alex Test', roundId: 'g0-round', revision: 1, updatedAt: stamp, updatedByDevice: 'desktop', votes: { p1: ['Rocket League'], p2: ['Deep Rock Galactic'], p3: ['Valheim'] } }
            },
            economy: {
                ledger: { starter: { uid: admin, delta: 400, type: 'challenge', ts: stamp } },
                catalog: {
                    booster: { name: 'Booster standard', price: 100, category: 'booster', active: true },
                    choice: { name: 'Choisir le prochain jeu', description: 'Un privilège fictif.', price: 150, category: 'privilege', active: true }
                }
            },
            challenges: {
                team: { title: 'Victoire en équipe', description: 'Remportez une partie ensemble.', status: 'open', category: 'jeu', zl: 100, xp: 80, createdBy: admin },
                survivor: { title: 'Le dernier survivant', description: 'Terminez la manche sans mourir.', status: 'open', category: 'jeu', zl: 80, xp: 60, createdBy: admin }
            },
            claims: {
                pending: { uid: player, userName: 'Alex Test', challengeId: 'team', title: 'Victoire en équipe', status: 'pending', zl: 100, xp: 80, ts: stamp + 1000 }
            },
            history: {
                previous: {
                    name: 'LAN fictive précédente', ts: stamp - 86400000,
                    standings: [{ uid: admin, name: 'Camille Test', score: 100 }, { uid: player, name: 'Alex Test', score: 100 }]
                }
            },
            tcg: {
                resetAt: stamp - 2000,
                archivedSets: { old: { id: 'old', name: 'Set fictif archivé', archivedAt: stamp - 1000 } }
            },
            steamLibraries: {
                '76561198000000000': {
                    personaName: 'Camille Test', addedBy: admin, addedByName: 'Camille Test', steamId: '76561198000000000', updatedAt: stamp,
                    games: [{ appid: 548430, name: 'Deep Rock Galactic', playtime_forever: 120 }]
                }
            }
        },
        status: {
            [admin]: { fixture: { state: 'online', name: 'Camille Test' } },
            [player]: { fixture: { state: 'online', name: 'Alex Test' } }
        }
    };
    fixture.lan.historyIndex=require('../../domain/history.js').index(fixture.lan.history);
    return fixture;
}
module.exports = { makeLan };
