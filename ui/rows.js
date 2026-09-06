/* Shared ui/rows.js contract used by desktop and mobile. */
const LanRows=(()=>{
function keyedChildren(mount, rows) {
        const old = mount.__lanRows || new Map(), next = new Map();
        let position = mount.firstChild;
        for (const row of rows) {
            const signature = JSON.stringify(row.value), previous = old.get(row.key);
            const node = previous && previous.signature === signature ? previous.node : row.build();
            if (node !== position) mount.insertBefore(node, position);
            position = node.nextSibling;
            next.set(row.key, { signature, node });
        }
        while (position) { const following = position.nextSibling; position.remove(); position = following; }
        mount.__lanRows = next;
    }
return {keyedChildren};
})();
if(typeof module!=='undefined'&&module.exports)module.exports=LanRows;
