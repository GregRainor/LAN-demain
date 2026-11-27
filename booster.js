/* Une ouverture est une présentation d'un résultat déjà enregistré.
   Ce contrôleur ne tire aucune carte et ne connaît ni Firebase ni les achats. */
const LanBooster = (() => {
    function create({ root, prefix, buildCard, inspectCard, onClose, blocked = () => false }) {
        const mobile = prefix === 'm-reveal-';
        const base = mobile ? 'm-reveal' : 'reveal-overlay';
        const cls = name => mobile ? 'm-reveal__' + name : 'reveal-' + name;
        const node = name => document.getElementById(prefix + name);
        const pack = node('pack'), wrap = node('wrap'), flip = node('flip'), spread = node('spread');
        root.setAttribute('aria-label','Ouverture du booster'); node('seal').setAttribute('role','status');
        let phase = 'closed', queue = [], done = [], owned = new Set(), newCards = new Set(), token = 0;
        let releaseDialog = null, cutStart = null, cutSpan = 1, cut = 0, heard = 0, suppressClick = false;
        const timers = new Set();
        function clear() { token++; timers.forEach(clearTimeout); timers.clear(); Sfx.stop?.(); }
        function later(fn, ms) {
            const generation = token;
            const timer = setTimeout(() => { timers.delete(timer); if (generation === token && phase !== 'closed') fn(); }, LanUI.duration(ms));
            timers.add(timer); return timer;
        }
        function showPhase(value) {
            phase = value; root.dataset.revealPhase = value;
            root.className = base + ' lan-booster is-open is-' + (value === 'tearing' ? 'pack' : value === 'gathering' ? 'spread' : value);
        }
        function resetEffects() {
            node('sparks').replaceChildren(); node('burst').className = cls('burst'); node('rays').className = cls('rays');
            root.classList.remove('is-shake', 'is-flash', 'is-flash-epic', 'is-flash-showcase', 'is-flash-signature');
        }
        function foot() {
            const dots = node('dots'); dots.replaceChildren();
            if (phase === 'cards') done.concat(queue).forEach((card, index) => {
                const dot = document.createElement('span'); dot.className = cls('dot') + (index < done.length ? ' is-done is-' + card.rarity : ''); dots.appendChild(dot);
            });
            node('next').textContent = phase === 'pack' ? 'Ouvrir' : phase === 'tearing' ? 'Passer l’animation' : phase === 'cards' ? (queue.length ? 'Carte suivante' : 'Voir le paquet') : 'Ranger dans ma collection';
            node('all').style.display = ['pack', 'tearing', 'cards'].includes(phase) && queue.length ? 'inline-flex' : 'none';
            node('next').disabled = false;
            node('next').setAttribute('aria-label', phase === 'cards' ? node('next').textContent + ' · ' + done.length + ' sur ' + (done.length + queue.length) : node('next').textContent);
        }
        function start(packData, cards, ownedBefore, { art, label } = {}) {
            close(false); clear(); queue = cards.slice().sort((a, b) => rarityIndex(b.rarity) - rarityIndex(a.rarity) || Number(!!a.foil) - Number(!!b.foil));
            done = []; owned = new Set(ownedBefore || []); newCards = new Set();
            node('seal').textContent = 'Sceau ' + new Date(packData.sealedAt).toLocaleTimeString('fr-FR');
            node('packname').textContent = label || 'Booster'; wrap.classList.toggle('has-art', !!art);
            if (art) node('packart').src = art; else node('packart').removeAttribute('src');
            node('mute').textContent = Sfx.isEnabled() ? '🔊' : '🔇'; node('mute').setAttribute('aria-label', Sfx.isEnabled() ? 'Couper le son' : 'Remettre le son');
            flip.replaceChildren(); flip.className = cls('flip'); spread.replaceChildren(); spread.className = cls('spread');
            pack.className = cls('pack'); wrap.querySelectorAll('.lan-paper-fragment').forEach(fragment => fragment.remove());
            setCut(0); cutStart = null; suppressClick = false; node('hint').textContent = 'Glisse en travers · ou touche pour ouvrir'; resetEffects();
            showPhase('pack'); root.style.display = 'flex'; foot();
            releaseDialog = LanUI.dialog(root, { close, initialFocus: node('next') });
        }
        function setCut(value) { cut = value; wrap.style.setProperty('--cut', value.toFixed(3)); }
        function tear() {
            if (phase !== 'pack') return;
            clear(); showPhase('tearing'); cutStart = null; pack.classList.remove('is-tearing'); setCut(1);
            pack.classList.add('is-torn'); Sfx.packOpen();
            if (!LanUI.reduced()) for (let i = 0; i < 7; i++) {
                const fragment = document.createElement('i'); fragment.className = 'lan-paper-fragment'; fragment.setAttribute('aria-hidden', 'true');
                fragment.style.setProperty('--fragment-x', ((i - 3) * 31) + 'px'); fragment.style.setProperty('--fragment-y', (-32 - (i % 3) * 24) + 'px'); fragment.style.setProperty('--fragment-turn', (i * 71) + 'deg'); wrap.appendChild(fragment);
            }
            foot(); later(() => { showPhase('cards'); nextCard(); }, 400);
        }
        function remember(card) {
            if (!owned.has(card.gameKey)) newCards.add(card);
            owned.add(card.gameKey); done.push(card);
        }
        function paintCard(card, { silent = false } = {}) {
            if (phase !== 'cards') return;
            const element = buildCard(card, { badge: newCards.has(card) ? 'NOUVELLE' : 'double' });
            element.classList.add(mobile ? 'm-tcard--reveal' : 'tcard--reveal');
            flip.replaceChildren(element); flip.className = cls('flip') + ' is-in is-' + card.rarity;
            const rare = rarityIndex(card.rarity) <= rarityIndex('rare');
            /* Thèmes hiver : l'unboxing devient un effet de Noël gradué par
               rareté (flocons blancs, anneau de givre, tempête de neige pour
               la Signature) — le rendu précis est en CSS, scoped sur le body. */
            const winter = document.body.matches(':is([data-theme="zima"], [data-theme="noel"])');
            if (rare && !silent && !LanUI.reduced()) {
                node('burst').className = cls('burst') + ' is-firing is-' + card.rarity;
                if (rarityIndex(card.rarity) <= rarityIndex(winter ? 'rare' : 'epic')) node('rays').className = cls('rays') + ' is-firing is-' + card.rarity;
                /* Flash d'écran dès la rare ; la variante par rareté est en CSS. */
                root.classList.add('is-flash' + (card.rarity === 'signature' ? '-signature' : card.rarity === 'showcase' ? '-showcase' : card.rarity === 'epic' ? '-epic' : ''));
                const amount = winter
                    ? (card.rarity === 'signature' ? 26 : card.rarity === 'showcase' ? 18 : card.rarity === 'rare' ? 12 : 8)
                    : (card.rarity === 'signature' ? 14 : card.rarity === 'showcase' ? 10 : 6);
                const palette = winter
                    ? { rare: '#cfe4ff', epic: '#b79dff', showcase: '#ffe9a8', signature: '#ffffff' }
                    : { rare: '#b79dff', epic: '#e6a2ff', showcase: '#ffd76a', signature: '#ffb066' };
                for (let i = 0; i < amount; i++) {
                    const angle = i / amount * Math.PI * 2, distance = winter ? (mobile ? 150 : 260) : (mobile ? 125 : 200);
                    const spark = document.createElement('span'); spark.className = cls('spark');
                    spark.style.setProperty('--sx', Math.cos(angle) * distance + 'px'); spark.style.setProperty('--sy', Math.sin(angle) * distance + 'px');
                    spark.style.setProperty('--spark', palette[card.rarity] || (winter ? '#eaf4ff' : '#d4af37')); node('sparks').appendChild(spark);
                }
            }
            if (!silent) { Sfx.reveal(card.rarity); LanCardEffects.sweep(element, { duration: 350 }); }
            node('seal').textContent = done.length + ' / ' + (done.length + queue.length) + ' · ' + card.name + ' · ' + rarityMeta(card.rarity).label + (card.foil ? ' foil' : '');
        }
        function nextCard() {
            if (!queue.length) { showSpread(); return; }
            // Chaque entrée compte une fois. Une nouvelle entrée coupe le retour
            // précédent, sans empiler de timer ni rejouer une carte supprimée.
            clear(); resetEffects(); LanCardEffects.stop(); showPhase('cards');
            const card = queue.shift(); remember(card); foot(); Sfx.flip();
            flip.className = cls('flip') + ' is-out';
            later(() => paintCard(card), rarityIndex(card.rarity) <= rarityIndex('rare') ? 60 : 40);
        }
        function showSpread() {
            clear(); LanCardEffects.stop(); resetEffects();
            while (queue.length) remember(queue.shift());
            showPhase('spread'); spread.className = cls('spread'); spread.replaceChildren();
            done.forEach((card, index) => {
                const element = buildCard(card, { small: mobile, badge: newCards.has(card) ? 'NOUVELLE' : 'double', onClick: () => inspectCard(card) });
                element.style.animationDelay = LanUI.duration(index * 15) + 'ms'; element.style.setProperty('--deal-tilt', ((index % 2 ? 1 : -1) * 3) + 'deg');
                element.classList.add(mobile ? 'm-tcard--dealt' : 'tcard--dealt'); spread.appendChild(element);
            });
            node('seal').textContent = done.length + ' cartes · ' + newCards.size + ' nouvelle' + (newCards.size > 1 ? 's' : '') + ' · déjà dans ta collection';
            foot();
        }
        function gather() {
            clear(); if (LanUI.reduced()) { close(); return; }
            showPhase('gathering');
            const elements = [...spread.children], target = { x: innerWidth / 2, y: innerHeight - 40 };
            elements.forEach((element, i) => { const box = element.getBoundingClientRect(); element.style.setProperty('--gx', (target.x - box.left - box.width / 2) + 'px'); element.style.setProperty('--gy', (target.y - box.top - box.height / 2) + 'px'); element.style.setProperty('--gr', ((i % 2 ? 1 : -1) * 12) + 'deg'); element.style.animationDelay = (elements.length - i) * 8 + 'ms'; });
            spread.classList.add('is-gathering'); Sfx.gather(); later(close, 300 + elements.length * 8);
        }
        function advance() {
            if (phase === 'closed' || blocked()) return;
            if (phase === 'pack') tear();
            else if (phase === 'tearing') { clear(); showPhase('cards'); nextCard(); }
            else if (phase === 'cards') nextCard();
            else if (phase === 'spread') gather();
            else close();
        }
        function close(refresh = true) {
            const wasOpen = phase !== 'closed'; clear(); LanCardEffects.stop();
            phase = 'closed'; root.dataset.revealPhase = phase; root.className = base; root.style.display = 'none';
            flip.replaceChildren(); spread.replaceChildren(); node('sparks').replaceChildren();
            wrap.querySelectorAll('.lan-paper-fragment').forEach(fragment => fragment.remove());
            queue = []; done = []; cutStart = null;
            if (releaseDialog) { releaseDialog({ restore: refresh !== false }); releaseDialog = null; }
            if (wasOpen && refresh !== false) onClose?.();
        }
        node('next').addEventListener('click', advance);
        node('stage').addEventListener('click', advance);
        node('all').addEventListener('click', () => { if (phase !== 'closed') showSpread(); });
        node('close').addEventListener('click', () => close());
        node('mute').addEventListener('click', () => { const enabled = Sfx.toggle(); node('mute').textContent = enabled ? '🔊' : '🔇'; node('mute').setAttribute('aria-label', enabled ? 'Couper le son' : 'Remettre le son'); });
        pack.addEventListener('pointerdown', event => {
            if (phase !== 'pack' || (event.button !== undefined && event.button !== 0)) return;
            cutStart = event.clientX; cutSpan = Math.max(60, wrap.getBoundingClientRect().width * .8); heard = 0; suppressClick = false;
            pack.setPointerCapture?.(event.pointerId); pack.classList.add('is-tearing'); Sfx.wake();
        });
        pack.addEventListener('pointermove', event => {
            if (cutStart === null || phase !== 'pack') return;
            const progress = Math.min(1, Math.abs(event.clientX - cutStart) / cutSpan); setCut(progress);
            if (progress > .12) suppressClick = true;
            if (progress - heard >= .07) { heard = progress; Sfx.cut(progress); }
            node('hint').textContent = progress > .25 ? 'Encore…' : 'Glisse en travers · ou touche pour ouvrir';
            if (progress >= .75) { suppressClick = true; tear(); }
        }, { passive: true });
        pack.addEventListener('pointerup', () => {
            if (cutStart === null) return; cutStart = null;
            if (cut < .12) { suppressClick = true; tear(); }
            else { pack.classList.remove('is-tearing'); setCut(0); node('hint').textContent = 'Glisse en travers · ou touche pour ouvrir'; }
        });
        pack.addEventListener('pointercancel', () => { cutStart = null; suppressClick = true; pack.classList.remove('is-tearing'); setCut(0); });
        pack.addEventListener('click', () => { if (suppressClick) { suppressClick = false; return; } advance(); });
        document.addEventListener('keydown', event => {
            if (phase === 'closed' || blocked() || event.defaultPrevented || ![' ', 'Spacebar', 'Enter'].includes(event.key)) return;
            if (LanUI.topDialog() && LanUI.topDialog() !== root) return;
            const target = event.target;
            if (target?.closest?.('input,textarea,select,button,a,[contenteditable="true"],[role="button"]')) return;
            event.preventDefault(); advance();
        });
        function settleQuietly() {
            if (phase === 'closed') return;
            // Annuler les sons/animations futurs sans fermer ni changer le résultat.
            const previous = phase; clear(); LanCardEffects.stop();
            if (previous === 'tearing') { showPhase('cards'); if (queue.length) { remember(queue.shift()); paintCard(done[done.length - 1], { silent: true }); } foot(); }
            else if (previous === 'cards' && done.length) paintCard(done[done.length - 1], { silent: true });
            else if (previous === 'gathering') close();
            Sfx.stop?.();
        }
        document.addEventListener('visibilitychange', () => { if(document.hidden)settleQuietly(); });
        document.addEventListener('lan-motion-change', settleQuietly);
        return { start, close, advance, get phase() { return phase; } };
    }
    return { create };
})();
