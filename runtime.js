/* Ressources d'une session et catalogue public partagés par les deux interfaces.
   Les données métier restent dans core.js ; aucun rendu n'est déclenché ici. */
const LanRuntime = (() => {
    const {createSessionScope}=typeof module!=='undefined'&&module.exports?require('./services/session.js'):LanSession;


    const {steamLibraryRecord,createSteamLibraryRefresh,createGamepassCatalog}=typeof module!=='undefined'&&module.exports?require('./services/catalogs.js'):LanCatalogs;





    // Les snapshots mettent à jour l'état immédiatement ; seules les vues sont
    // regroupées. Une vue masquée garde son invalidation jusqu'à son ouverture.
    const {createRenderer}=typeof module!=='undefined'&&module.exports?require('./state/render.js'):LanRender;


    // Chaque ligne garde son nœud et ses handlers tant que ses données restent
    // identiques. L'ordre peut changer sans vider la liste ou recréer les voisins.
    const {keyedChildren}=typeof module!=='undefined'&&module.exports?require('./ui/rows.js'):LanRows;

    const {claimQuote,claimResolutionUpdate,resolveClaim,sendCommand,takeCommandFeedback}=typeof module!=='undefined'&&module.exports?require('./services/commands.js'):LanCommands;







    const shownCommands = new Set();



    const {archiveDetails}=typeof module!=='undefined'&&module.exports?require('./ui/archive.js'):LanArchive;


    function browserStorage() {
        try { return localStorage; } catch { return null; }
    }
    return { createSessionScope, createSteamLibraryRefresh, steamLibraryRecord, createGamepassCatalog, browserStorage, createRenderer, keyedChildren, claimQuote, claimResolutionUpdate, resolveClaim, sendCommand, takeCommandFeedback, archiveDetails };
})();
if (typeof module !== 'undefined' && module.exports) module.exports = LanRuntime;
