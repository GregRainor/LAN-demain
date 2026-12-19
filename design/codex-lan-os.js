const phaseData = {
    idle: {
        eyebrow: 'ENTRE DEUX LAN',
        title: 'Le calme avant le bruit.',
        stamp: 'QG EN VEILLE',
        kicker: 'PROCHAIN CHAPITRE',
        heroTitle: 'La prochaine LAN n’existe pas encore.',
        heroCopy: 'Le groupe garde ses cartes, ses niveaux et ses hauts faits. Quand l’admin ouvre une nouvelle LAN, le QG se réveille ici.',
        primary: 'Préparer la LAN',
        secondary: 'Revoir la dernière',
        ticketNumber: '#09',
        ticketLabel: 'PROCHAINE<br>SESSION',
        ticketMeta: 'DATE À DÉFINIR',
        focusLabel: 'Dernière LAN',
        focusStatus: 'ARCHIVÉE',
        focus: 'results',
        pulseLabel: 'Le groupe',
        pulseAction: 'Tout voir ↗',
        pulseCopy: '7 joueurs ont conservé leur progression. La collection vit même quand la salle dort.',
        activity: '<strong>Bob</strong> vient de terminer sa collection de la LAN #08.',
        activityTime: '2 j',
        quickLabel: 'En attendant',
        quick: [
            ['▱', 'Ma collection', '27 cartes · 4 brillantes'],
            ['✦', 'Mes hauts faits', '11 débloqués'],
            ['↻', 'Historique', '8 LAN archivées'],
            ['+', 'Boîte à idées', 'Proposer quelque chose']
        ],
        momentLabel: 'Souvenir épinglé',
        momentDate: 'LAN #08',
        momentTitle: 'RIFTBOUND',
        momentMeta: 'Jeu de la soirée · 41 pts',
        nav: { games: '12', club: '3', vault: '42', night: '—' }
    },
    voting: {
        eyebrow: 'VOTES OUVERTS · J-12',
        title: 'Composez la prochaine LAN.',
        stamp: 'VOTE OUVERT',
        kicker: 'TA MISSION · 4 MIN',
        heroTitle: 'Ton vote attend encore deux choix.',
        heroCopy: 'Classe tes envies. Le score bouge en direct, mais personne ne voit ton bulletin avant la clôture.',
        primary: 'Continuer mon vote',
        secondary: 'Explorer les jeux',
        ticketNumber: '4/6',
        ticketLabel: 'JOUEURS<br>ONT VOTÉ',
        ticketMeta: 'CLÔTURE DIM. 20:00',
        focusLabel: 'Tendance actuelle',
        focusStatus: 'EN DIRECT',
        focus: 'results',
        pulseLabel: 'Participation',
        pulseAction: 'Relancer ↗',
        pulseCopy: 'Greg, Bob, Marie et Paul ont voté. Il manque encore Anna et Jules.',
        activity: '<strong>Marie</strong> a ajouté Deep Rock Galactic en P1.',
        activityTime: '3 min',
        quickLabel: 'Actions de vote',
        quick: [
            ['✓', 'Mon bulletin', '7 jeux classés'],
            ['+', 'Proposer un jeu', 'Steam ou texte libre'],
            ['⌁', 'Jeux en commun', '63 compatibles'],
            ['?', 'Créer un sondage', 'Pour départager le groupe']
        ],
        momentLabel: 'Candidat surprise',
        momentDate: '+9 AUJOURD’HUI',
        momentTitle: 'BALATRO',
        momentMeta: '4 votants · remonte au classement',
        nav: { games: '38', club: '3', vault: '42', night: '12j' }
    },
    locked: {
        eyebrow: 'VOTES CLOS · LA LAN APPROCHE',
        title: 'Les jeux sont faits.',
        stamp: 'PRÉ-LAN',
        kicker: 'SAMEDI · 18:00 · CHEZ GREG',
        heroTitle: 'Branchements dans 2 jours.',
        heroCopy: 'Le podium est verrouillé. On vérifie les installations, les présences et le programme avant le coup d’envoi.',
        primary: 'Voir la liste à installer',
        secondary: 'Ajouter au calendrier',
        ticketNumber: 'J-02',
        ticketLabel: 'SAMEDI<br>18:00',
        ticketMeta: 'CHEZ GREG · LYON',
        focusLabel: 'Compte à rebours',
        focusStatus: 'RENDEZ-VOUS',
        focus: 'countdown',
        pulseLabel: 'Présences',
        pulseAction: 'Gérer ↗',
        pulseCopy: '6 confirmés. Jules arrive après 21 h et Anna apporte le switch réseau.',
        activity: '<strong>Paul</strong> a marqué les 8 jeux comme installés.',
        activityTime: '1 h',
        quickLabel: 'À préparer',
        quick: [
            ['↓', 'Installer les jeux', '6 sur 8 sont prêts'],
            ['◷', 'Voir le programme', '5 événements prévus'],
            ['⌂', 'Lieu & accès', 'Itinéraire et code'],
            ['✦', 'Défis à venir', '14 au tableau']
        ],
        momentLabel: 'Vainqueur des votes',
        momentDate: '46 POINTS',
        momentTitle: 'RIFTBOUND',
        momentMeta: '6 votants · possédé par tout le monde',
        nav: { games: '8', club: '14', vault: '42', night: '5' }
    },
    live: {
        eyebrow: 'LAN ACTIVE · 7 JOUEURS EN LIGNE',
        title: 'La nuit est lancée.',
        stamp: 'EN DIRECT',
        kicker: 'EN CE MOMENT · TABLE 01',
        heroTitle: 'Riftbound — ronde 2.',
        heroCopy: 'Greg affronte Bob. La commande ferme dans 12 minutes et le tournoi LoL démarre ensuite.',
        primary: 'Voir le match',
        secondary: 'Que fait-on ensuite ?',
        ticketNumber: 'LIVE',
        ticketLabel: 'RONDE<br>02 / 04',
        ticketMeta: 'DEPUIS 22 MIN',
        focusLabel: 'Ce qui arrive',
        focusStatus: 'DANS 38 MIN',
        focus: 'now',
        pulseLabel: 'Dans la salle',
        pulseAction: '7 en ligne ↗',
        pulseCopy: 'Tout le monde est là. Marie relève “Une manche à une main”.',
        activity: '<strong>Marie</strong> réclame 90 zł + 55 XP pour son défi.',
        activityTime: 'maintenant',
        quickLabel: 'Actions rapides',
        quick: [
            ['?', 'Lancer un sondage', 'Décider en 2 minutes'],
            ['✦', 'Relever un défi', '3 adaptés maintenant'],
            ['▱', 'Ouvrir un booster', '2 paquets scellés'],
            ['+', 'Ajouter ma commande', 'Ferme dans 12 min']
        ],
        momentLabel: 'Défi du moment',
        momentDate: '+90 ZŁ · +55 XP',
        momentTitle: 'UNE MAIN',
        momentMeta: '1 manche complète · validation du MJ',
        nav: { games: '8', club: '3', vault: '2', night: '4' }
    }
};

const people = [
    ['GR', '#5d4a68'], ['BO', '#395e5f'], ['MA', '#66543b'], ['PA', '#445f3c'],
    ['AN', '#59454e'], ['JU', '#3f4e69'], ['+1', '#29292f']
];

const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];

function renderPeople(phase) {
    const mount = $('#people-stack');
    mount.innerHTML = people.map((person, index) =>
        `<span class="person ${(phase === 'live' || index < 4) && index < 6 ? 'is-online' : ''}" style="--person:${person[1]}">${person[0]}</span>`
    ).join('');
}

function renderFocus(type) {
    const mount = $('#focus-content');
    if (type === 'countdown') {
        mount.innerHTML = `<div class="countdown"><div><strong>02</strong><span>jours</span></div><div><strong>18</strong><span>heures</span></div><div><strong>43</strong><span>min</span></div></div>`;
        return;
    }
    if (type === 'now') {
        mount.innerHTML = `<div class="now-playing"><span class="now-playing__tag">23:30 · TOURNOI</span><h3>League of Legends</h3><p>2 équipes · choix aléatoire des rôles</p><div class="now-playing__bar"><span></span></div></div>`;
        return;
    }
    mount.innerHTML = `<div class="result-list">
        <div class="result-row"><span class="result-row__rank">01</span><span class="result-row__name">Riftbound</span><span class="result-row__score">46 pts</span><span class="result-bar"><span style="width:100%"></span></span></div>
        <div class="result-row"><span class="result-row__rank">02</span><span class="result-row__name">League of Legends</span><span class="result-row__score">38 pts</span><span class="result-bar"><span style="width:82%"></span></span></div>
        <div class="result-row"><span class="result-row__rank">03</span><span class="result-row__name">Deep Rock Galactic</span><span class="result-row__score">31 pts</span><span class="result-bar"><span style="width:67%"></span></span></div>
    </div>`;
}

function renderPhase(phase) {
    const data = phaseData[phase];
    if (!data) return;
    document.body.dataset.phase = phase;
    $$('.phase-button').forEach(button => button.classList.toggle('is-active', button.dataset.phaseButton === phase));
    $('#phase-eyebrow').textContent = data.eyebrow;
    $('#page-title').textContent = data.title;
    $('#phase-stamp-label').textContent = data.stamp;
    $('#hero-kicker').textContent = data.kicker;
    $('#hero-title').textContent = data.heroTitle;
    $('#hero-copy').textContent = data.heroCopy;
    $('#hero-primary').textContent = data.primary;
    $('#hero-secondary').textContent = data.secondary;
    $('.ticket__number').textContent = data.ticketNumber;
    $('.ticket__label').innerHTML = data.ticketLabel;
    $('.ticket__meta').textContent = data.ticketMeta;
    $('#focus-label').textContent = data.focusLabel;
    $('#focus-status').textContent = data.focusStatus;
    $('#pulse-label').textContent = data.pulseLabel;
    $('#pulse-action').textContent = data.pulseAction;
    $('#pulse-copy').textContent = data.pulseCopy;
    $('#activity-line').innerHTML = `<span class="activity-line__icon">✦</span><span>${data.activity}</span><time>${data.activityTime}</time>`;
    $('#quick-label').textContent = data.quickLabel;
    $('#quick-grid').innerHTML = data.quick.map(item => `<button class="quick-action" type="button"><span class="quick-action__icon">${item[0]}</span><span><strong>${item[1]}</strong><small>${item[2]}</small></span></button>`).join('');
    $('#moment-label').textContent = data.momentLabel;
    $('#moment-date').textContent = data.momentDate;
    $('#moment-title').textContent = data.momentTitle;
    $('#moment-meta').textContent = data.momentMeta;
    $('#games-badge').textContent = data.nav.games;
    $('#club-badge').textContent = data.nav.club;
    $('#vault-badge').textContent = data.nav.vault;
    $('#night-badge').textContent = data.nav.night;
    renderPeople(phase);
    renderFocus(data.focus);
}

function showToast(message) {
    const toast = $('#toast');
    toast.textContent = message;
    toast.classList.add('is-shown');
    clearTimeout(showToast.timer);
    showToast.timer = setTimeout(() => toast.classList.remove('is-shown'), 2300);
}

function selectView(view) {
    if (view !== 'qg') {
        const names = { games: 'Jeux', club: 'Le Club', vault: 'Le Coffre', night: 'La Soirée' };
        showToast(`${names[view]} est un espace stable dans l’architecture proposée. Ce prototype détaille le QG.`);
        return;
    }
    $$('.nav-item, .mobile-nav__item').forEach(button => button.classList.toggle('is-active', button.dataset.view === 'qg'));
}

$$('[data-phase-button]').forEach(button => button.addEventListener('click', () => renderPhase(button.dataset.phaseButton)));
$$('[data-view]').forEach(button => button.addEventListener('click', () => selectView(button.dataset.view)));
$('#quick-grid').addEventListener('click', event => {
    if (event.target.closest('.quick-action')) {
        showToast('Action simulée — le prototype montre ici la hiérarchie, pas la logique Firebase.');
    }
});

const sheet = $('#concept-sheet');
const backdrop = $('#sheet-backdrop');

function toggleConcept(open) {
    sheet.classList.toggle('is-open', open);
    sheet.setAttribute('aria-hidden', String(!open));
    backdrop.hidden = !open;
    if (open) $('#concept-close').focus();
}

$('#concept-open').addEventListener('click', () => toggleConcept(true));
$('#concept-close').addEventListener('click', () => toggleConcept(false));
backdrop.addEventListener('click', () => toggleConcept(false));
document.addEventListener('keydown', event => { if (event.key === 'Escape') toggleConcept(false); });

$('#hero-primary').addEventListener('click', () => showToast('Action principale contextuelle : elle change avec la phase.'));
$('#hero-secondary').addEventListener('click', () => showToast('Action secondaire — accès sans quitter le QG.'));
$('.wallet').addEventListener('click', () => showToast('Le profil, l’XP à vie et les złotych restent accessibles partout.'));

renderPhase('idle');
