/* Shared services/session.js contract used by desktop and mobile. */
const LanSession=(()=>{
function createSessionScope() {
        let active = false, generation = 0;
        const cleanups = new Set();
        function stop() {
            active = false;
            generation++;
            const pending = [...cleanups].reverse();
            cleanups.clear();
            pending.forEach(cleanup => {
                try { cleanup(); } catch (error) { console.debug('Nettoyage de session :', error); }
            });
        }
        function guard(callback) {
            const current = generation;
            return (...args) => {
                if (active && current === generation) return callback(...args);
            };
        }
        function defer(cleanup) {
            if (!active) { cleanup(); return () => {}; }
            cleanups.add(cleanup);
            return () => { if (cleanups.delete(cleanup)) cleanup(); };
        }
        return {
            get active() { return active; },
            start() { stop(); active = true; },
            stop, guard, defer,
            listen(ref, handler, onError) {
                const value = guard(handler), error = onError && guard(onError);
                const off = defer(() => ref.off('value', value));
                if (active) ref.on('value', value, error);
                return off;
            },
            interval(callback, delay) {
                if (!active) return null;
                const id = setInterval(guard(callback), delay);
                defer(() => clearInterval(id));
                return id;
            },
            timeout(callback, delay) {
                if (!active) return null;
                let cleanup;
                const id = setTimeout(guard(() => { cleanups.delete(cleanup); callback(); }), delay);
                cleanup = () => clearTimeout(id);
                defer(cleanup);
                return id;
            },
            on(target, event, callback, options) {
                const handler = guard(callback);
                if (active) target.addEventListener(event, handler, options);
                return defer(() => target.removeEventListener(event, handler, options));
            }
        };
    }
return {createSessionScope};
})();
if(typeof module!=='undefined'&&module.exports)module.exports=LanSession;
