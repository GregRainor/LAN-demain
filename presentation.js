/* Présentation partagée PC / mobile. Aucune lecture ni écriture métier. */
const LanUI = (() => {
    const motionKey = 'lan-demain:motion:v1';
    const media = window.matchMedia('(prefers-reduced-motion: reduce)');
    let preference = 'normal';
    try { const saved = localStorage.getItem(motionKey); if (['normal', 'discreet', 'off'].includes(saved)) preference = saved; } catch (_) {}
    const animations = new Set(), dialogs = [], notifications = new Map(), tabs = new Set();
    const reduced = () => media.matches || preference === 'off';
    const duration = ms => reduced() ? 0 : preference === 'discreet' ? Math.min(ms, 140) : ms;
    function syncMotion() {
        document.documentElement.dataset.lanMotion = reduced() ? 'off' : preference;
        document.querySelectorAll('[data-lan-motion]').forEach(select => { select.value = preference; });
        if (reduced()) { animations.forEach(animation => animation.cancel()); animations.clear(); }
        document.dispatchEvent(new CustomEvent('lan-motion-change'));
    }
    function setMotion(value) {
        if (!['normal', 'discreet', 'off'].includes(value)) return;
        preference = value;
        try { localStorage.setItem(motionKey, value); } catch (_) {}
        syncMotion();
    }
    function animate(node, frames, ms = 220, options = {}) {
        if (!node?.isConnected || reduced() || !node.animate) return null;
        const animation = node.animate(frames, { duration: duration(ms), easing: 'cubic-bezier(.22,.8,.24,1)', ...options });
        animations.add(animation);
        animation.finished.catch(() => {}).finally(() => animations.delete(animation));
        return animation;
    }
    function enter(node) {
        return animate(node, preference === 'discreet'
            ? [{ opacity: .65 }, { opacity: 1 }]
            : [{ opacity: .65, transform: 'translateY(6px)' }, { opacity: 1, transform: 'none' }]);
    }
    function feedback(mount, message, type = 'success') {
        if (!mount) return;
        mount.classList.add('lan-feedback');
        mount.dataset.state = type;
        mount.setAttribute('role', type === 'error' ? 'alert' : 'status');
        if (mount.textContent !== message) mount.textContent = message;
        mount.hidden = !message;
        if (type === 'success' && message) animate(mount, [{ opacity: .5 }, { opacity: 1 }], 180);
    }
    function pending(button, label = 'Envoi…') {
        if (!button) return () => {};
        const original = button.textContent, disabled = button.disabled, width = button.style.minWidth;
        const rect = button.getBoundingClientRect();
        if (rect.width) button.style.minWidth = rect.width + 'px';
        button.disabled = true; button.setAttribute('aria-busy', 'true'); button.textContent = label;
        return () => { if (!button.isConnected) return; button.disabled = disabled; button.removeAttribute('aria-busy'); button.textContent = original; button.style.minWidth = width; };
    }
    function toast(container, message, type = 'success', mobile = false) {
        if (!container) return;
        let slots = notifications.get(container);
        if (!slots) { slots = new Map(); notifications.set(container, slots); }
        const kind = type === 'error' ? 'error' : 'notice';
        const previous = slots.get(kind);
        if (previous?.message === message) return;
        if (previous) { clearTimeout(previous.timer); previous.node.remove(); }
        const node = document.createElement('div');
        node.className = (mobile ? 'm-toast is-shown ' : 'toast show ') + type + ' lan-toast';
        node.setAttribute('role', kind === 'error' ? 'alert' : 'status');
        const copy = document.createElement('span'); copy.textContent = message;
        const dismiss = document.createElement('button'); dismiss.type = 'button'; dismiss.textContent = '×'; dismiss.setAttribute('aria-label', 'Fermer la notification');
        const record = { node, message, timer: null };
        const remove = () => { clearTimeout(record.timer); node.remove(); if (slots.get(kind) === record) slots.delete(kind); };
        dismiss.addEventListener('click', remove); node.append(copy, dismiss); container.appendChild(node); slots.set(kind, record);
        // Une erreur reste lisible jusqu'à sa fermeture ; une rafale de succès
        // occupe toujours une seule place et ne la chasse jamais.
        if (kind !== 'error') record.timer = setTimeout(remove, 4200);
        enter(node);
    }
    function clearNotifications() {
        for (const slots of notifications.values()) for (const entry of slots.values()) { clearTimeout(entry.timer); entry.node.remove(); }
        notifications.clear();
    }
    function visible(node) { return !!node?.isConnected && !node.hidden && node.getClientRects().length > 0; }
    const focusable = root => [...root.querySelectorAll('button:not(:disabled),a[href],input:not(:disabled),select:not(:disabled),textarea:not(:disabled),[tabindex]:not([tabindex="-1"])')].filter(visible);
    function dialog(root, { close, initialFocus, returnFocus } = {}) {
        const old = dialogs.find(entry => entry.root === root); if (old) return old.release;
        const previous = returnFocus || document.activeElement;
        root.setAttribute('role', 'dialog'); root.setAttribute('aria-modal', 'true'); root.tabIndex = -1;
        const record = { root, close, previous, release: null };
        record.release = ({ restore = true } = {}) => {
            const index = dialogs.indexOf(record); if (index >= 0) dialogs.splice(index, 1);
            if (restore && visible(previous)) previous.focus({ preventScroll: true });
        };
        dialogs.push(record);
        const target = initialFocus || focusable(root)[0] || root;
        target.focus({ preventScroll: true }); enter(root.querySelector('.m-sheet__panel,.modal-content') || root);
        return record.release;
    }
    function topDialog() { return [...dialogs].reverse().find(entry => visible(entry.root))?.root || null; }
    function createTabs({ mount, id, groups, initial = groups[0].key }) {
        const bar = document.createElement('div'); bar.className = 'lan-tabs'; bar.setAttribute('role', 'tablist'); bar.setAttribute('aria-label', 'Sections'); bar.dataset.lanTabs = id;
        const entries = new Map(); let selected = null;
        const choose = (key, { motion = true, focus = false } = {}) => {
            const target = entries.get(key); if (!target || target.button.hidden) return;
            if (selected === key) { if (focus) target.button.focus(); return; }
            selected = key;
            for (const [name, entry] of entries) {
                const active = name === key; entry.panel.hidden = !active; entry.button.setAttribute('aria-selected', String(active)); entry.button.tabIndex = active ? 0 : -1;
            }
            if (motion) enter(target.panel); if (focus) target.button.focus();
        };
        for (const group of groups) {
            const button = document.createElement('button'); button.type = 'button'; button.setAttribute('role', 'tab'); button.id = id + '-tab-' + group.key; button.dataset.lanTab = group.key;
            const label = document.createElement('span'); label.textContent = group.label;
            const count = document.createElement('span'); count.className = 'lan-tab-count'; button.append(label, count);
            const panel = document.createElement('section'); panel.id = id + '-panel-' + group.key; panel.className = 'lan-tabpanel'; panel.setAttribute('role', 'tabpanel'); panel.setAttribute('aria-labelledby', button.id); panel.tabIndex = 0;
            button.setAttribute('aria-controls', panel.id); group.nodes.filter(Boolean).forEach(node => panel.appendChild(node));
            button.addEventListener('click', () => choose(group.key)); bar.appendChild(button); entries.set(group.key, { button, panel, count });
        }
        mount.appendChild(bar); entries.forEach(({ panel }) => mount.appendChild(panel));
        bar.addEventListener('keydown', event => {
            if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
            const available = [...entries].filter(([, entry]) => !entry.button.hidden).map(([key]) => key); let index = available.indexOf(selected);
            index = event.key === 'Home' ? 0 : event.key === 'End' ? available.length - 1 : (index + (event.key === 'ArrowRight' ? 1 : -1) + available.length) % available.length;
            event.preventDefault(); choose(available[index], { focus: true });
        });
        choose(initial, { motion: false });
        const control = {
            select: choose, get selected() { return selected; },
            available(key, value) { const entry = entries.get(key); if (!entry) return; entry.button.hidden = !value; if (!value && selected === key) choose(initial, { motion: false }); },
            count(key, value) { const text = value ? String(value) : '', entry = entries.get(key); if (entry && entry.count.textContent !== text) entry.count.textContent = text; },
            reset() { choose(initial, { motion: false }); }
        };
        tabs.add(control); return control;
    }

    const layouts = new Map();
    function disclosure(label, nodes, className = 'lan-disclosure') {
        const detail = document.createElement('details'); detail.className = className;
        const summary = document.createElement('summary'); summary.textContent = label; detail.appendChild(summary);
        nodes.filter(Boolean).forEach(node => detail.appendChild(node)); return detail;
    }
    function emptyCopy(text) { const node = document.createElement('p'); node.className = 'lan-empty'; node.textContent = text; return node; }
    function challenges({ mobile = false, isGm, waiting = 0, mine = 0 }) {
        const id = mobile ? 'm-challenges' : 'challenges'; let layout = layouts.get(id);
        const get = name => document.getElementById(name);
        if (!layout) {
            const root = mobile ? document.querySelector('[data-screen="defis"]') : get('lan-defis'); if (!root) return;
            const section = node => node?.closest(mobile ? '.m-section' : '.luxury-panel');
            const catalog = section(get(mobile ? 'm-challenge-list' : 'challenge-list'));
            const exercise = get(mobile ? 'm-exercise-section' : 'exercise-panel');
            const ideas = section(get(mobile ? 'm-suggestions' : 'suggestions-list'));
            const review = [get(mobile ? 'm-claims-section' : 'claims-panel'), get(mobile ? 'm-proposals-section' : 'proposals-panel')];
            const history = get(mobile ? 'm-myclaims-section' : 'myclaims-panel');
            const reviewEmpty = emptyCopy('Tout est à jour. Aucune demande à valider.');
            const mineEmpty = emptyCopy('Tes demandes et leurs réponses apparaîtront ici.');
            const control = createTabs({ mount: root, id, groups: [
                {key:'browse',label:'À relever',nodes:[catalog,disclosure('Exercices · facultatif',[exercise]),disclosure('Boîte à idées',[ideas])]},
                {key:'mine',label:'Mes demandes',nodes:[history,mineEmpty]},
                {key:'review',label:'À valider',nodes:[...review,reviewEmpty]}
            ]});
            layout = {control, reviewEmpty, mineEmpty}; layouts.set(id,layout);
        }
        layout.control.available('review',!!isGm); layout.control.count('review',waiting); layout.control.count('mine',mine);
        layout.reviewEmpty.hidden = waiting > 0; layout.mineEmpty.hidden = mine > 0;
        return layout.control;
    }
    function shop({ mobile = false, isGm = false } = {}) {
        const id = mobile ? 'm-shop' : 'shop'; let layout = layouts.get(id);
        if (!layout) {
            const get = name => document.getElementById(name), section = name => get(name)?.closest(mobile ? '.m-section' : '.luxury-panel');
            const root = mobile ? document.querySelector('[data-screen="boutique"]') : document.querySelector('#lan-boutique > .pane[data-pane="carte"]'); if (!root) return;
            if (mobile) {
                const xp = get('m-xp-level')?.closest('.m-xp'), achievements = get('m-ach-summary');
                document.querySelector('[data-screen="plus"]')?.appendChild(disclosure('Mon niveau et mes hauts faits',[xp,achievements]));
            }
            const currency=document.createElement('p');currency.className='panel-section__hint';currency.textContent='Points de jeu, sans valeur monétaire.';root.prepend(currency);
            const groups = [
                {key:'catalog',label:'Catalogue',nodes:[section(mobile?'m-shop-list':'shop-catalog'),get(mobile?'m-booster-section':'booster-panel')]},
                {key:'inventory',label:'Mes objets',nodes:[get(mobile?'m-inventory-section':'shop-inventory-panel'),...(mobile?[get('m-my-purchases-section')]:[])]},
                {key:'duels',label:'Duels',nodes:[get(mobile?'m-duels-section':'shop-duels-panel')]}
            ];
            if (mobile) groups.push({key:'ledger',label:'Registre',nodes:[section('m-shop-feed'),section('m-shop-leaderboard')]}, {key:'review',label:'MJ',nodes:[get('m-gm-section')]});
            layout = createTabs({mount:root,id,groups}); layouts.set(id,layout);
        }
        if (mobile) layout.available('review',!!isGm); return layout;
    }
    function localStatus(root, id) {
        if (!root) return null;
        let mount = root.querySelector('[data-feedback="'+CSS.escape(id)+'"]');
        if (!mount) { mount=document.createElement('p'); mount.dataset.feedback=id; mount.hidden=true; root.appendChild(mount); }
        return mount;
    }

    function libraries(root, mobile = false) {
        if (!root || root.dataset.lanLibraries) return;
        root.dataset.lanLibraries='true';
        if (mobile) {
            const linked=root.querySelector('#m-steam-libs'), add=root.querySelector('#m-steam-input')?.closest('.m-section');
            const list=root.querySelector('#m-biblio-list'), common=list?.closest('.m-section');
            if (!linked || !add || !common) return;
            const manager=disclosure('Gérer les comptes',[linked,disclosure('Ajouter un compte',[add])],'lan-disclosure lan-library-manager');
            common.insertBefore(manager,list); root.prepend(common);
        } else {
            const linked=root.querySelector('.js-linked-libraries'), add=root.querySelector('.link-steam'), list=root.querySelector('.js-library-list');
            if (!linked || !add || !list) return;
            const manager=disclosure('Gérer les comptes',[linked,add],'lan-disclosure lan-library-manager'); root.insertBefore(manager,list);
            const input=root.querySelector('.js-library-search'); input?.setAttribute('aria-label','Rechercher dans les bibliothèques');
        }
    }

    const rowStates = new WeakMap();
    function rows(mount, items, build) {
        const previous=rowStates.get(mount) || new Map(), next=new Map();
        let cursor=mount.firstChild;
        for (const item of items) {
            const key=String(item.id), signature=JSON.stringify(item), old=previous.get(key);
            const node=old?.signature===signature && old.node.parentNode===mount ? old.node : build(item);
            node.dataset.lanRow=key;
            if (node!==cursor) mount.insertBefore(node,cursor); else cursor=cursor.nextSibling;
            next.set(key,{signature,node});
        }
        [...mount.children].forEach(node=>{if(![...next.values()].some(entry=>entry.node===node))node.remove();});
        rowStates.set(mount,next);
    }
    function localAction(mount, button) {
        const before=new Map([...mount?.querySelectorAll('[data-lan-row]')||[]].map(node=>[node.dataset.lanRow,node.getBoundingClientRect()]));
        const finish=pending(button);
        return success=>{
            finish(); if(!success || reduced())return;
            requestAnimationFrame(()=>{
                for(const node of mount?.querySelectorAll('[data-lan-row]')||[]) {
                    const old=before.get(node.dataset.lanRow), box=node.getBoundingClientRect();
                    if(old && Math.abs(old.top-box.top)>1 && visible(node)) animate(node,[{transform:'translateY('+(old.top-box.top)+'px)'},{transform:'none'}],250);
                }
            });
        };
    }

    function observeDialogs() {
        let trigger=null;
        document.addEventListener('click',event=>{if(!event.target.closest('.modal-overlay,.m-sheet,.lan-booster'))trigger=event.target.closest('button,a,[role="button"]') || document.activeElement;},true);
        for(const root of document.querySelectorAll('.modal-overlay')) {
            let release=null;
            const observer=new MutationObserver(()=>{
                if(!visible(root)){release?.();release=null;return;}
                if(dialogs.some(entry=>entry.root===root))return;
                const closeButton=root.querySelector('button[id*="close"],button[id*="cancel"],button[id*="dismiss"],.close-modal,.modal-close');
                if(!closeButton)return;
                release=dialog(root,{close:()=>closeButton.click(),returnFocus:trigger});
                const title=root.querySelector('h2,h3');if(title&&!root.hasAttribute('aria-label')&&!root.hasAttribute('aria-labelledby'))root.setAttribute('aria-label',title.textContent);
            });
            observer.observe(root,{attributes:true,attributeFilter:['style','class']});
        }
    }
    function setupPreferences() {
        const mobile = !!document.getElementById('m-app');
        const mount = mobile ? document.querySelector('[data-screen="plus"]') : document.querySelector('.desktop-sidebar');
        if (!mount || mount.querySelector('.lan-preferences')) return;
        const box = disclosure('Affichage et animations',[], 'lan-preferences');
        const label = document.createElement('label'); label.textContent = 'Animations';
        const select = document.createElement('select'); select.dataset.lanMotion='';
        for (const [value,text] of [['normal','Normales'],['discreet','Discrètes'],['off','Désactivées']]) { const option=document.createElement('option'); option.value=value; option.textContent=text; select.appendChild(option); }
        label.appendChild(select); box.appendChild(label);
        const hint = document.createElement('p'); hint.textContent='Le réglage de mouvement réduit de ton appareil reste prioritaire. Le son se règle séparément.'; box.appendChild(hint);
        const link=document.createElement('a'); link.href=(mobile?'/desktop':'/m')+(LanLocale.language==='en'?'.en':'')+'.html'; link.textContent=mobile?'Passer à l’interface bureau':'Passer à l’interface mobile';
        link.addEventListener('click',()=>{try {localStorage.setItem('lan-demain:interface:v1',mobile?'desktop':'mobile');}catch(_){}}); box.appendChild(link);
        const auto=document.createElement('button'); auto.type='button'; auto.textContent='Interface automatique'; auto.addEventListener('click',()=>{try{localStorage.removeItem('lan-demain:interface:v1');}catch(_){} location.assign('/');}); box.appendChild(auto);
        if(typeof instanceConfig!=='undefined'&&instanceConfig.supportUrl){const support=document.createElement('a');support.href=instanceConfig.supportUrl;support.target='_blank';support.rel='noopener noreferrer';support.textContent='Soutenir le projet (argent réel)';box.appendChild(support);}
        mount.appendChild(box); LanLocale.mountSelector(box); syncMotion();
        const saved=(()=>{try{return localStorage.getItem('lan-demain:interface:v1');}catch(_){return null;}})();
        if (location.pathname==='/' && ((saved==='desktop'&&mobile)||(saved==='mobile'&&!mobile))) location.replace(saved==='desktop'?'/desktop.html':'/m.html');
    }

    function reset() { clearNotifications(); tabs.forEach(tab => tab.reset()); }
    document.addEventListener('keydown', event => {
        const entry = [...dialogs].reverse().find(record => visible(record.root)); if (!entry || event.defaultPrevented) return;
        // Un dialogue natif ouvert au-dessus garde sa propre gestion du focus.
        if (document.querySelector('dialog[open]') && !entry.root.matches('dialog[open]')) return;
        if (event.key === 'Escape' && entry.close) { event.preventDefault(); event.stopImmediatePropagation(); entry.close(); return; }
        if (event.key !== 'Tab') return;
        const nodes = focusable(entry.root), first = nodes[0], last = nodes[nodes.length - 1];
        if (!first) { event.preventDefault(); entry.root.focus(); }
        else if (event.shiftKey && (document.activeElement === first || !entry.root.contains(document.activeElement))) { event.preventDefault(); last.focus(); }
        else if (!event.shiftKey && (document.activeElement === last || !entry.root.contains(document.activeElement))) { event.preventDefault(); first.focus(); }
    }, true);
    document.addEventListener('change', event => { if (event.target.matches('[data-lan-motion]')) setMotion(event.target.value); });
    media.addEventListener('change', syncMotion); syncMotion();
    document.addEventListener('DOMContentLoaded', () => { setupPreferences(); observeDialogs(); });
    return { reduced, duration, animate, enter, feedback, pending, toast, clearNotifications, dialog, topDialog, createTabs, reset, setMotion, challenges, shop, disclosure, localStatus, libraries, rows, localAction };
})();
