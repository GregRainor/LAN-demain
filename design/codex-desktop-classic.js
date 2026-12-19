const phaseConfig = {
    idle: {
        meta: 'AUCUNE DATE ANNONCÉE', wallet: '',
        available: ['events', 'games'],
        active: 'events'
    },
    voting: {
        meta: 'VOTE OUVERT · CLÔTURE DIMANCHE 20 H', wallet: '',
        available: ['events', 'games'],
        active: 'games'
    },
    locked: {
        meta: 'NUIT DU 14 MARS · CHEZ KEVIN', wallet: '',
        available: ['events', 'games'],
        active: 'events'
    },
    live: {
        meta: 'NUIT DU 14 MARS · CHEZ KEVIN', wallet: '1 240 <small>zł</small>',
        available: ['events', 'games', 'shop', 'challenges', 'collection', 'food'],
        active: 'events'
    }
};

const templates = {
    idle: () => `
        <section class="phase-page idle-page">
            <div class="idle-intro">
                <h1 class="phase-title">Aucune LAN de prévue</h1>
                <p class="phase-subtitle">La dernière s'est close le 15 mars à 6 h 12, après onze heures. Tout ce qui suit en a été archivé.</p>
            </div>

            <div class="summary-grid">
                <article class="panel">
                    <span class="panel-label">Le podium</span>
                    <div class="podium-row"><i>1</i><strong>Counter-Strike 2</strong><em>34 pts</em></div>
                    <div class="podium-row"><i>2</i><strong>Baldur's Gate 3</strong><em>27 pts</em></div>
                    <div class="podium-row"><i>3</i><strong>Rocket League</strong><em>21 pts</em></div>
                </article>
                <article class="panel set-card">
                    <span class="panel-label">Le set</span>
                    <h3>« Première Nuit »</h3>
                    <p>43 cartes, archivées. Tu en avais 28, dont deux Signatures.</p>
                    <button type="button" data-demo>Revoir la collection</button>
                </article>
                <article class="panel title-card">
                    <span class="panel-label">Ton titre</span>
                    <h3>Le Pilier</h3>
                    <p>Le plus gros acheteur de la soirée. Vingt achats, 1 340 zł dépensés.</p>
                </article>
            </div>

            <div class="xp-strip">
                <span>NIVEAU</span><strong>6</strong><i></i>
                <span>HAUTS FAITS</span><strong>13 <small>/ 21</small></strong>
                <p>Le solde est reparti à zéro avec la soirée. Le niveau, non : il compte les soirées, pas les points.</p>
            </div>

            <article class="panel announce">
                <div class="announce-head"><h3>Annoncer la prochaine</h3><small>Visible de l'admin seul — les joueurs voient cette page sans cette carte.</small></div>
                <div class="announce-form">
                    <input class="input" type="text" placeholder="Date">
                    <input class="input" type="text" placeholder="Heure">
                    <input class="input" type="text" placeholder="Lieu">
                    <button class="gold-button" type="button" data-demo>Annoncer & ouvrir le vote</button>
                </div>
                <p class="announce-note">Annoncer la date ouvre le vote dans la foulée : c'est le même geste.</p>
            </article>
        </section>`,

    voting: () => `
        <section class="phase-page">
            <header class="phase-head">
                <div class="phase-head__copy"><h1 class="phase-title">Le vote est ouvert</h1><p class="phase-subtitle">Quatre joueurs ont voté. Ton bulletin reste modifiable jusqu'à dimanche, 20 h.</p></div>
                <button class="phase-action" type="button" data-demo>+ Proposer un jeu</button>
            </header>

            <div class="vote-layout">
                <article class="panel ballot">
                    <div class="ballot-head"><h2>Mon bulletin</h2><span>7 jeux classés · sauvegardé à 22:14</span></div>
                    <div class="priority-row"><span class="priority-row__key">P1</span><div><strong>Riftbound</strong><small>Mon jeu de la soirée · 5 points</small></div><button class="remove" type="button">×</button></div>
                    <div class="priority-row"><span class="priority-row__key">P2</span><div><strong>Deep Rock Galactic · Balatro</strong><small>Très envie · 3 points chacun</small></div><button class="remove" type="button">×</button></div>
                    <div class="priority-row"><span class="priority-row__key">P3</span><div><strong>League of Legends · Trackmania</strong><small>Pourquoi pas · 2 points chacun</small></div><button class="remove" type="button">×</button></div>
                    <div class="priority-row"><span class="priority-row__key">+</span><div><strong>Helldivers 2 · Terraria</strong><small>Les autres · 1 point chacun</small></div><button class="remove" type="button">×</button></div>
                    <div class="ballot-footer"><span>Glisse les jeux pour changer leur priorité.</span><button class="gold-button" type="button" data-demo>Enregistrer mon vote</button></div>
                </article>

                <aside class="right-stack">
                    <article class="panel panel-pad participation">
                        <div class="participation-ring"><strong>4/6</strong></div>
                        <div><span class="panel-label">Participation</span><h3>Deux voix manquent</h3><p>Anna et Jules n'ont pas encore voté.</p></div>
                    </article>
                    <article class="panel panel-pad">
                        <span class="panel-label">Tendance — sans révéler les bulletins</span>
                        <div class="trend-list">
                            <div class="trend-row"><i>1</i><strong>Riftbound</strong><small>31 pts</small><div class="trend-bar"><span style="width:100%"></span></div></div>
                            <div class="trend-row"><i>2</i><strong>League of Legends</strong><small>27 pts</small><div class="trend-bar"><span style="width:87%"></span></div></div>
                            <div class="trend-row"><i>3</i><strong>Deep Rock Galactic</strong><small>22 pts</small><div class="trend-bar"><span style="width:71%"></span></div></div>
                            <div class="trend-row"><i>4</i><strong>Balatro</strong><small>18 pts</small><div class="trend-bar"><span style="width:58%"></span></div></div>
                        </div>
                    </article>
                    <article class="panel panel-pad">
                        <span class="panel-label">Ce qu'on possède tous</span>
                        <p class="muted">63 jeux compatibles avec les six bibliothèques liées.</p>
                        <button class="phase-action" type="button" data-demo>Explorer les bibliothèques</button>
                    </article>
                </aside>
            </div>
        </section>`,

    locked: () => `
        <section class="phase-page">
            <header class="phase-head">
                <div class="phase-head__copy"><h1 class="phase-title">Les jeux sont faits</h1><p class="phase-subtitle">Le vote est clos. Huit jeux sont retenus pour la Nuit du 14 mars.</p></div>
                <button class="phase-action" type="button" data-demo>Ajouter au calendrier</button>
            </header>

            <div class="closed-grid">
                <article class="panel countdown-panel">
                    <div class="countdown-copy"><span class="panel-label">Prochain rendez-vous</span><h2>Samedi, chez Kevin</h2><p>Ouverture des portes à 18 h · début du programme à 20 h.</p></div>
                    <div class="countdown"><div><strong>02</strong><span>jours</span></div><i>:</i><div><strong>18</strong><span>heures</span></div><i>:</i><div><strong>43</strong><span>minutes</span></div></div>
                </article>
                <article class="panel panel-pad winner"><span class="panel-label">Vainqueur des votes</span><div class="winner-rank">01</div><h2>Riftbound</h2><p>46 points · 6 votants · possédé par tout le monde.</p></article>
                <article class="panel panel-pad"><span class="panel-label">À installer</span><div class="check-list">
                    <div class="check-row"><i>✓</i><strong>Riftbound</strong><small>prêt</small></div>
                    <div class="check-row"><i>✓</i><strong>League of Legends</strong><small>prêt</small></div>
                    <div class="check-row"><i>✓</i><strong>Deep Rock Galactic</strong><small>prêt</small></div>
                    <div class="check-row is-pending"><i>✓</i><strong>Helldivers 2</strong><small>2 joueurs</small></div>
                    <div class="check-row is-pending"><i>✓</i><strong>Trackmania</strong><small>1 joueur</small></div>
                </div></article>
                <article class="panel panel-pad"><span class="panel-label">Programme annoncé</span><div class="schedule-mini">
                    <div><time>18:00</time><strong>Arrivée & installation</strong></div>
                    <div><time>20:00</time><strong>Riftbound · ronde 1</strong></div>
                    <div><time>23:30</time><strong>Tournoi League of Legends</strong></div>
                    <div><time>02:00</time><strong>Jeu mystère</strong></div>
                </div></article>
            </div>
        </section>`,

    live: () => `
        <section class="phase-page">
            <header class="phase-head">
                <div class="phase-head__copy"><h1 class="phase-title">La soirée est lancée</h1><p class="phase-subtitle">Sept joueurs en ligne · samedi 14 mars, 22 h 52.</p></div>
                <button class="phase-action" type="button" data-demo>+ Créer un événement</button>
            </header>

            <div class="live-grid">
                <article class="panel now-card">
                    <span class="live-dot"><i></i> EN CE MOMENT · TABLE 01</span>
                    <h2>Riftbound<br>Ronde 2</h2>
                    <p>Greg affronte Bob. La ronde a commencé il y a vingt-deux minutes.</p>
                    <div class="matchup"><span>GR</span><i>contre</i><span>BO</span></div>
                </article>
                <article class="panel panel-pad next-card"><span class="panel-label">Ensuite</span><span class="time-chip">23:30 · DANS 38 MIN</span><h3>League of Legends</h3><p>Deux équipes · rôles tirés au sort.</p></article>
                <article class="panel panel-pad live-side"><span class="panel-label">Commande ouverte</span><h3>Pizza Roma</h3><p>Ferme dans 12 minutes · 6 articles.</p><button class="gold-button" type="button" data-demo>Ajouter ma commande</button></article>
                <article class="panel panel-pad"><span class="panel-label">Actions rapides</span><div class="live-actions">
                    <button type="button" data-demo><strong>Sondage</strong><small>Décider maintenant</small></button>
                    <button type="button" data-demo><strong>Défi</strong><small>3 adaptés</small></button>
                    <button type="button" data-demo><strong>Booster</strong><small>2 scellés</small></button>
                    <button type="button" data-demo><strong>Programme</strong><small>5 événements</small></button>
                </div></article>
                <article class="panel panel-pad"><span class="panel-label">À valider</span><div class="claim-line"><strong>Marie · Une manche à une main</strong><small>+90 zł · +55 XP</small></div><div class="claim-line"><strong>Thomas · Le générique, debout</strong><small>+60 zł · +30 XP</small></div></article>
            </div>
        </section>`
};

const content = document.getElementById('phase-content');
const toast = document.getElementById('toast');

function showToast(message) {
    toast.textContent = message;
    toast.classList.add('is-shown');
    clearTimeout(showToast.timer);
    showToast.timer = setTimeout(() => toast.classList.remove('is-shown'), 2200);
}

function renderPhase(phase) {
    const config = phaseConfig[phase];
    document.body.dataset.phase = phase;
    document.getElementById('lan-meta').textContent = config.meta;
    const wallet = document.getElementById('account-wallet');
    wallet.innerHTML = config.wallet;
    wallet.style.display = config.wallet ? '' : 'none';
    document.querySelectorAll('.phase-preview button').forEach(button => button.classList.toggle('is-active', button.dataset.phase === phase));
    document.querySelectorAll('.side-link').forEach(button => {
        const available = config.available.includes(button.dataset.section);
        button.classList.toggle('is-locked', !available);
        button.classList.toggle('is-active', button.dataset.section === config.active);
    });
    content.innerHTML = templates[phase]();
}

document.querySelectorAll('.phase-preview button').forEach(button => button.addEventListener('click', () => renderPhase(button.dataset.phase)));
document.querySelector('.side-nav').addEventListener('click', event => {
    const button = event.target.closest('.side-link');
    if (!button) return;
    if (button.classList.contains('is-locked')) {
        showToast('Cet espace s’ouvre lorsque la LAN devient active.');
        return;
    }
    showToast('Le prototype détaille ici la page de phase. Les autres écrans reprennent le même système visuel.');
});
content.addEventListener('click', event => {
    if (event.target.closest('[data-demo]')) showToast('Action simulée — aucune donnée LAN n’est modifiée.');
});
document.querySelector('.admin-link').addEventListener('click', () => showToast('Le panneau admin reste une destination dédiée.'));
document.getElementById('account-button').addEventListener('click', () => showToast('Le profil conserve le niveau et les hauts faits entre les LAN.'));

renderPhase('idle');
