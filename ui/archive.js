/* Shared ui/archive.js contract used by desktop and mobile. */
const LanArchive=(()=>{
function archiveDetails(entry,load) {
        const node = (tag, text) => { const e = document.createElement(tag); if (text !== undefined) e.textContent = text; return e; };
        const details = node('details'); details.className = 'lan-archive-details';
        details.appendChild(node('summary', 'Relire le bilan complet'));
        details.addEventListener('toggle', async () => {
            if (!details.open || details.dataset.loaded) return;
            details.dataset.loaded = 'true';
            if(entry?._summary&&load){try{entry=await load();}catch{delete details.dataset.loaded;const error=node('p','Archive indisponible. Ferme puis rouvre ce bilan pour réessayer.');details.appendChild(error);return;}if(!details.isConnected)return;}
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
return {archiveDetails};
})();
if(typeof module!=='undefined'&&module.exports)module.exports=LanArchive;
