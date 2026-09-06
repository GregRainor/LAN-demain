/* Shared state/render.js contract used by desktop and mobile. */
const LanRender=(()=>{
function createRenderer({ frame = requestAnimationFrame, cancel = cancelAnimationFrame } = {}) {
        const tasks = new Map(), dirty = new Set();
        let pending = null;
        function flush() {
            if (pending !== null) cancel(pending);
            pending = null;
            for (const key of [...dirty]) {
                const task = tasks.get(key);
                if (!task || !task.visible()) continue;
                dirty.delete(key);
                task.render();
            }
        }
        function schedule() { if (pending === null) pending = frame(flush); }
        return {
            add(key, domains, render, visible = () => true) { tasks.set(key, { domains: new Set(domains), render, visible }); },
            invalidate(domain) {
                for (const [key, task] of tasks) if (domain === '*' || task.domains.has(domain)) dirty.add(key);
                schedule();
            },
            reveal: flush,
            stop() { if (pending !== null) cancel(pending); pending = null; dirty.clear(); },
            pendingKeys: () => [...dirty]
        };
    }
return {createRenderer};
})();
if(typeof module!=='undefined'&&module.exports)module.exports=LanRender;
