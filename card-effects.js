/* Une seule carte réagit à la fois. Aucune animation permanente de collection. */
const LanCardEffects = (() => {
    const selector = '.tcard.is-foil,.m-tcard.is-foil,.tcard--reveal,.m-tcard--reveal,.card-solo .tcard,.m-tcard-solo .m-tcard';
    let active = null, frame = 0, pointerFrame = 0, lastPointer = null, tilt = false, tiltListening = false;
    const clamp = value => Math.min(1, Math.max(0, value));
    function light(card, x, y, rotate = true) {
        if (!card?.isConnected) return;
        card.style.setProperty('--px', (x * 100).toFixed(2) + '%'); card.style.setProperty('--py', (y * 100).toFixed(2) + '%');
        card.style.setProperty('--pxn', (x - .5).toFixed(3)); card.style.setProperty('--pyn', (y - .5).toFixed(3));
        card.style.setProperty('--pfc', Math.min(1, Math.hypot(x - .5, y - .5) * 2).toFixed(3));
        card.style.setProperty('--rx', (rotate && !LanUI.reduced() ? (.5 - y) * 8 : 0) + 'deg');
        card.style.setProperty('--ry', (rotate && !LanUI.reduced() ? (x - .5) * 8 : 0) + 'deg');
    }
    function release() {
        if (!active) return;
        active.classList.remove('is-live'); light(active, .4, .4, false); active = null;
    }
    function stop() { cancelAnimationFrame(frame); cancelAnimationFrame(pointerFrame); frame = pointerFrame = 0; lastPointer = null; release(); }
    function sweep(card, { duration = 700 } = {}) {
        stop(); if (!card || !card.classList.contains('is-foil')) return;
        if (LanUI.reduced()) { light(card, .65, .35, false); return; }
        active = card; card.classList.add('is-live'); const start = performance.now();
        function tick(now) {
            if (!card.isConnected || document.hidden) { stop(); return; }
            const progress = Math.min(1, (now - start) / LanUI.duration(duration)); light(card, .1 + .8 * progress, .5 - Math.sin(progress * Math.PI) * .25, false);
            if (progress < 1) frame = requestAnimationFrame(tick); else { frame = 0; card.classList.remove('is-live'); light(card, .65, .35, false); active = null; }
        }
        frame = requestAnimationFrame(tick);
    }
    function follow(event) {
        if (LanUI.reduced()) return;
        const card = event.target.closest?.(selector);
        if (event.pointerType === 'touch' && event.type === 'pointermove' && !card?.closest('.card-solo,.m-tcard-solo')) return;
        if (!card) { if (active && !frame) release(); return; }
        if (active !== card) { stop(); active = card; card.classList.add('is-live'); }
        cancelAnimationFrame(frame); frame = 0; lastPointer = { x: event.clientX, y: event.clientY };
        if (pointerFrame) return;
        pointerFrame = requestAnimationFrame(() => { pointerFrame = 0; if (!active || !lastPointer) return; const rect = active.getBoundingClientRect(); if (rect.width && rect.height) light(active, clamp((lastPointer.x - rect.left) / rect.width), clamp((lastPointer.y - rect.top) / rect.height)); });
    }
    function inspected() {
        return [...document.querySelectorAll('.card-solo .tcard,.m-tcard-solo .m-tcard,.tcard--reveal,.m-tcard--reveal')].reverse().find(card => card.getClientRects().length && card.classList.contains('is-foil'));
    }
    async function toggleTilt(button) {
        if (tilt) { tilt = false; stop(); button.textContent = 'Activer l’inclinaison'; button.setAttribute('aria-pressed', 'false'); return; }
        const api = window.DeviceOrientationEvent; if (!api || LanUI.reduced()) return;
        try {
            if (typeof api.requestPermission === 'function' && await api.requestPermission() !== 'granted') { button.textContent = 'Inclinaison refusée · réessayer'; return; }
            tilt = true; button.textContent = 'Désactiver l’inclinaison'; button.setAttribute('aria-pressed', 'true');
            if (!tiltListening) {
                tiltListening = true;
                window.addEventListener('deviceorientation', event => {
                    if (!tilt || document.hidden || LanUI.reduced() || event.beta === null || event.gamma === null) return;
                    const card = inspected(); if (!card) return;
                    if (active !== card) { stop(); active = card; card.classList.add('is-live'); }
                    light(card, clamp(.5 + Number(event.gamma) / 90), clamp(.5 + (Number(event.beta) - 45) / 90));
                }, { passive: true });
            }
        } catch (_) { button.textContent = 'Inclinaison indisponible'; }
    }
    function controls(stage) {
        const card = stage?.querySelector('.is-foil'); if (!card) return;
        stage.parentElement.querySelector('.lan-foil-controls')?.remove();
        const group = document.createElement('div'); group.className = 'lan-foil-controls';
        const sweepButton = document.createElement('button'); sweepButton.type = 'button'; sweepButton.className = 'lan-quiet-button'; sweepButton.textContent = 'Balayer la lumière'; sweepButton.addEventListener('click', () => sweep(card)); group.appendChild(sweepButton);
        if ('DeviceOrientationEvent' in window && matchMedia('(pointer:coarse)').matches) {
            const button = document.createElement('button'); button.type = 'button'; button.className = 'lan-quiet-button'; button.textContent = tilt ? 'Désactiver l’inclinaison' : 'Activer l’inclinaison'; button.setAttribute('aria-pressed', String(tilt)); button.addEventListener('click', () => toggleTilt(button)); group.appendChild(button);
        }
        stage.after(group); sweep(card);
    }
    document.addEventListener('pointermove', follow, { passive: true }); document.addEventListener('pointerdown', follow, { passive: true });
    document.addEventListener('pointerup', () => { if (!frame) stop(); }, { passive: true }); document.addEventListener('pointercancel', stop, { passive: true });
    document.addEventListener('visibilitychange', () => { if (document.hidden) stop(); }); window.addEventListener('blur', stop);
    document.addEventListener('lan-motion-change', stop);
    return { sweep, stop, controls };
})();
