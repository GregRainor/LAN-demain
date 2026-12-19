# LAN Demain — plan engineering

6 septembre 2026 · Document interne · **Statut : G0 clôturé ; ENG-02 à ENG-06 implémentés et validés localement ; staging G1 à vérifier.**

**Mise à jour du 6 septembre 2026 :** G0/G1 publiés sur main et Vercel Production (code cbd62d4, compte rendu df1fd22), règles Firebase déclarées publiées par Grégory. Tous les lots de développement G2 sont maintenant implémentés et vérifiés localement sur `codex/g2-implementation` : [bilan G2 et preuves](../../engineering/G2-2026-09-06.md). Ils ne sont pas publiés. La réception G2 reste conditionnée aux vérifications extérieures nommées dans ce bilan.

Voir le [compte rendu G0 et la procédure de clôture](../../engineering/G0-2026-09-06.md). Les constats ci-dessous décrivent l’état au cadrage ; le build destructif a depuis été remplacé et le socle local testé.

Ce plan transforme l’audit en lots livrables, sans réécriture globale. Il prépare une meilleure expérience entre amis, puis une distribution open source et des pilotes externes. Il n’autorise ni publication, ni migration de production, ni suppression de données. La coordination et les décisions de lancement figurent dans [le plan global](00-global.md) ; les conditions de sécurité dans [le plan sécurité](02-securite.md).

## Point de départ et limites des preuves

Le code inspecté est à la révision `19da535`. Le 6 septembre, la lecture des sources confirme : `watch()` mobile appelle `renderAll()` (`mobile.js:592–596`), la bibliothèque vide rappelle son rendu après `loadGamepass()` (`2665–2668`), les deux `resolveClaim()` créent un crédit avec `push()` (`mobile.js:7461`, `newScript.js:8705`), et le build supprime des fichiers du dépôt (`build-config.js:37–59`, sortie Vercel `.`).

L’audit antérieur rapporte trois rendus globaux et 354 mutations DOM dans une simulation locale avec données fictives. C’est une référence à reproduire, pas une mesure de production. Ses six suites passantes ne prouvent ni la concurrence réelle ni les règles publiées. Aucun nouveau test fonctionnel ou déploiement n’a été exécuté pour écrire ce plan.

Invariants : maximum de 236 cartes, Signature et Showcase/base coexistantes ; conservation des souvenirs et de la provenance ; classement complet avec ex æquo, dépenses attribuées à `purchase.uid`, défis à `claim.uid` ; bibliothèques durables ; nourriture et boissons gratuites, points réservés aux extras ; préparation admin distincte de la phase réelle ; accès Historique et admin toujours atteignable. Aucun reset général pour faciliter une migration.

## Lots et dépendances

Les efforts sont des **jours-personne de travail concentré**, développement et vérification du lot compris. Ils ne sont ni un calendrier ni un engagement. ENG-01 est **réalisé et testé localement**, avec **G0 clôturé** après restauration réelle et nettoyage ciblé des artifacts temporaires. Les règles fournies comme publiées par Grégory ont été comparées au dépôt, sans différence structurelle. ENG-02 à ENG-06 sont **implémentés et validés localement** ([preuves, limites et mise en service](../../engineering/G1-2026-09-06.md)). La validation G1 sur staging reste à faire. ENG-07 à ENG-11 et ENG-13 à ENG-15 sont **implémentés et testés localement** ; leur réception extérieure reste ouverte. ENG-12 concerne la préparation opérationnelle G3. P0 bloque la fiabilisation ; P1 prépare le pilote ; P2 est conditionnel.

| ID | Priorité et résultat | Dépendances | Effort | Jalon |
|---|---|---|---:|---|
| ENG-01 | P0 — Build sûr et socle de preuves | Inventaire initial et copie protégée cadrés avec SEC-08 | 3–4 JP | G0 |
| ENG-02 | P0 — Bibliothèque et sessions stables — validé localement | ENG-01 | 1–2 JP | G1 |
| ENG-03 | P0 — Rendu ciblé | ENG-01, ENG-02 | 3–5 JP | G1 |
| ENG-04 | P0 — Commandes fiables entre utilisateurs | Contrats sécurité, ENG-01 | 3–5 JP | G1 |
| ENG-05 | P0 — Cycle partagé et bilan durable | ENG-04, contrat de migration | 3–5 JP | G1 |
| ENG-06 | P1 — Checklist avant LAN | ENG-03, ENG-05, droits sécurité | 1–3 JP | G1 |
| ENG-07 | P1 — Modules métier et services communs | ENG-03 à ENG-05 | 2–4 JP | G2 |
| ENG-08 | P1 — UX et motion cohérents | ENG-03, primitives ENG-07 | 3–5 JP | G2 |
| ENG-09 | P1 — Français, anglais et fuseaux | ENG-05, ENG-07 | 2–4 JP | G2 |
| ENG-10 | P1 — Chargement, API et protection du budget | ENG-01, ENG-07, ENG-13 pour routes privées, SEC-04 | 3–6 JP | G2 |
| ENG-11 | P1 — Distribution et installation autonome | ENG-07, ENG-09, ENG-13 à ENG-15, revue de publication sécurité | 3–5 JP | G2 |
| ENG-12 | P1 — Sauvegardes, migration répétable et pilote | ENG-01 à ENG-11, ENG-13 à ENG-15, validations sécurité | 3–5 JP | G3 |
| ENG-13 | P1 — Membres, invitations et rôles | ENG-01, contrats SEC-01/02 | 3–5 JP | G2 |
| ENG-14 | P1 — Export, départ et effacement | ENG-05, ENG-13, décisions SEC-09 | 2–4 JP | G2 |
| ENG-15 | P1 — Contenus, URLs et sécurité du navigateur | ENG-01, inventaire SEC-05, itérations avec ENG-07/10 | 2–4 JP | G2 |

Les identifiants sont stables ; les dépendances fixent l’ordre, notamment ENG-13 avant la distribution. Le plan global arbitrera le budget cumulé, les chevauchements et la réserve de risque. Le périmètre est plus large que l’audit initial : localisation, distribution et installation vérifiée s’y ajoutent. Les tests métier/règles et la documentation de déploiement sont communs au plan sécurité : ne pas les compter deux fois. Une revue indépendante de sécurité, la vidéo et l’acquisition ne sont pas comprises.

## ENG-01 — Construire sans abîmer le dépôt

**Livrables.** Une sortie `dist/` produite depuis une liste autorisée de ressources ; configuration générée dans cette sortie avec sérialisation sûre ; validation des paramètres obligatoires ; versionnement automatique des assets. Conserver le traitement approprié des fonctions Vercel sans recopier tout le dépôt. Épingler l’environnement de développement et les dépendances.

Installer le socle navigateur et Firebase Emulator, avec jeux de données fictifs reproductibles. Conserver les six suites actuelles ; remplacer leurs assertions de forme seulement au moment de reprendre le comportement concerné.

**Acceptation et tests.** Deux builds successifs réussissent dans une copie temporaire ; empreintes de tous les fichiers sources et statut Git identiques avant/après, hors sortie attendue. Aucun document interne, export, secret ou fichier de configuration privé dans le manifeste distribué. Test HTTP des assets et API ; échec explicite quand une configuration requise manque. Baseline des rendus, téléchargements et listeners enregistrée. Avec SEC-08, restaurer la copie initiale dans une instance isolée et comparer les données attendues : cette première preuve clôt G0 ; les répétitions après transformation relèvent ensuite de ENG-05/12.

## ENG-02 — Corriger les blocages immédiats

**Livrables.** États explicites `loading/ready/empty/error` pour Game Pass et la bibliothèque. Le chargement n’est déclenché qu’à l’initialisation, à une expiration ou à une relance volontaire. Registre de nettoyage des abonnements, `.info/connected`, timers et événements par session.

**Acceptation et tests.** Bibliothèque vide, recherche sans résultat, cache vide et API indisponible restent navigables sans boucle de microtâches. Une réponse catalogue provoque au maximum un changement de vue utile. Après dix déconnexions/reconnexions dans la même page, les compteurs de ressources reviennent au niveau de référence ; aucun intervalle de session précédente ne tourne. Vérifier PC et mobile, expiration de session et fermeture d’onglet.

## ENG-03 — Recevoir les événements sans reconstruire la page

**Livrables.** État normalisé par domaine, index dérivés et ordonnanceur regroupant les invalidations avant une frame. Mise à jour des listes par identifiant, compteurs persistants, écrans cachés marqués à rafraîchir. Les timers ne changent que les libellés temporels. La mémoire de formulaire, le focus, les dialogues et le scroll restent indépendants des snapshots.

**Acceptation et tests.** Rejouer la validation de référence : aucune section sans dépendance modifiée n’est reconstruite, aucun calcul TCG pour un changement sans rapport, réduction d’au moins 80 % des mutations inutiles sur la même fixture. Ne pas promettre une frame unique pour des événements réellement espacés. Un second compte valide pendant qu’un joueur saisit, ouvre un booster ou consulte une archive : aucune perte de saisie, de position ou de séquence. Un seul retour animé par identifiant d’opération.

## ENG-04 — Garantir les validations et achats

**Livrables.** Commande commune de résolution : clé stable issue du `claimId`, crédit et XP déterministes, transition terminale protégée, montants liés à la version autorisée du défi, corrections admin explicites et journalisées. Arbitrer avec le plan sécurité entre contrat démontrable dans les règles et petite fonction authentifiée. Une écriture atomique seule, un commentaire ou un bouton désactivé ne suffisent pas. Éviter les transactions sur toute la racine LAN.

**Acceptation et tests.** Deux admins et deux clients rejouent vingt fois la même validation : un seul crédit, un seul award, statut cohérent. Refuser montants altérés et transitions interdites. Couper le réseau après envoi avant confirmation puis recommencer sans doublon. Vérifier achats simultanés du même compte, stock limité, échanges et mises. Le solde ne franchit pas une limite interdite ; aucun débit orphelin. Les essais doivent traverser les vraies règles de l’émulateur, puis une instance de staging isolée.

## ENG-05 — Préserver le bilan et expliciter le cycle

**Livrables.** Machine à états partagée : préparation → votes → prêts → en cours → bilan → archivée. Les aperçus admin constituent un contexte de vue séparé. Identifiant stable par LAN ; snapshot versionné contenant participants par UID, noms d’époque, dates et fuseau, classements complets, gains/dépenses, défis, cartes/provenance et moments disponibles.

Préserver les archives historiques avec lecteur compatible. Afficher « non enregistré » pour leurs données absentes. Reprendre des modèles sélectionnés sans recopier les transactions d’une ancienne soirée.

**Acceptation et tests.** Comparer le bilan avant et après création de la LAN suivante : égalité de tous les champs historiques attendus. Interrompre chaque étape de clôture, reprendre sans archive doublonnée ni perte. Conserver un export restaurable avant migration. Vérifier phases et droits PC/mobile, jour final du calendrier, bibliothèque durable, TCG236 et Signature/Showcase.

## ENG-06 — La checklist entre votes clos et LAN active

**Livrables.** Checklist préremplie depuis les jeux retenus : installations, mises à jour, comptes, matériel et arrivée. Liste collective : réseau, multiprises, places, nourriture/boissons, responsable assigné. Modèles réutilisables et lignes libres ; vue organisateur des préparatifs manquants.

La phase « prêts » expose la checklist ; l’admin décide du démarrage sans blocage automatique lié aux cases. État personnel par LAN et joueur, attribution collective contrôlée, présence d’un état désactivé/erreur utile si sauvegarde refusée.

**Acceptation et tests.** Cocher sur téléphone apparaît sur PC sans rendu global ; un joueur ne coche pas la liste privée d’un autre sans droit prévu. Deux changements simultanés sur des tâches différentes survivent. Une nouvelle LAN réutilise le modèle, jamais les anciens accomplissements. Les labels des jeux restent modifiables après un changement du programme.

## ENG-07 — Extraire progressivement le JavaScript

**Livrables.** `domain/` pour calculs purs ; `services/` pour commandes, abonnements et API ; `state/` pour index/invalidation ; `features/` pour contrôleurs ; `ui/` et `styles/` pour primitives/tokens. Extraire d’abord défis, cycle, achats, présence et notifications. PC et mobile partagent leurs contrats mais gardent les dispositions utiles à chaque écran.

**Acceptation et tests.** Chaque extraction conserve les fixtures et les parcours navigateur associés. Aucun accès Firebase dans les calculs purs ; aucune seconde implémentation PC/mobile d’une commande déjà migrée. Retirer le chemin historique après validation du nouveau, puis corriger documentation et commentaires obsolètes. Ne pas mesurer la réussite au seul nombre de lignes déplacées. La migration du SDK Firebase modulaire reste séparée pour faciliter le diagnostic et le retour arrière.

## ENG-08 — Recomposer les écrans et leur mouvement

**Décision du 6 septembre 2026 :** redesign et animations PC/mobile obligatoires en G2 avant ouverture à des groupes extérieurs. G1 ne livre pas encore cette refonte visuelle.

**Livrables.** Accueil orienté « maintenant », Défis séparant catalogue/demandes/validation, Boutique montrant rapidement les articles, primitives de dialogue et icônes communes. Adapter le PC à 1024 px et aux pliables ; garder navigation et boutons stables. Mettre à jour consciemment `docs/mobile-shell-contract.md` : la vue explicite non piégeante et le test du dock Défis approuvés remplacent ses anciennes restrictions ; conserver retour/historique et sortie accessible. Tokens motion : actions 100–250 ms, évolutions 250–500 ms, cérémonies passables.

**Acceptation et tests.** À 320, 390, 768, 1024 et 1440 px, pas de débordement structurel ; zoom 200 %, clavier, focus restauré et cibles tactiles utilisables. Contraster les vrais textes avec leurs fontes chargées. Animations essentiellement `transform/opacity`, arrêt hors écran ; préférence de mouvement réduit et son indépendant. Tester les mêmes possibilités PC/mobile. Les cérémonies acquittées entre appareils ne se rejouent pas automatiquement ; historique et relecture volontaire restent disponibles.

## ENG-09 — Être utilisable en français et en anglais

**Livrables.** Catalogues FR/EN, pluriels et interpolation ; langue du joueur indépendante du fuseau de la LAN. Stocker les instants et le fuseau IANA, formater à l’affichage. Distinguer points fictifs et soutien en argent. Préserver noms, private jokes et défis personnalisés sans traduction automatique imposée.

**Acceptation et tests.** Parcours création/vote/checklist/défi/bilan complets dans les deux langues, aucune clé brute affichée. Tests France, côte Est et côte Ouest des États-Unis, changement d’heure et LAN traversant minuit. Export calendrier identique dans son intention et exact sur plusieurs jours. Vérification éditoriale humaine anglophone et pseudo-localisation pour détecter les textes tronqués.

## ENG-10 — Mesurer et réduire le coût d’usage — capital, car directement lié à la rentabilité future !

**Livrables.** Chargement différé Collection/admin/détails, images dimensionnées et chargées selon visibilité, caches TCG par dépendance réelle. API avec délai maximal, annulation, déduplication des appels en cours et erreurs partielles. Limiter les lectures historiques à la requête, pas seulement avec `slice()` après téléchargement. Appliquer SEC-04 : identité et appartenance sur routes réservées, limites de taille, quotas partagés bornés par utilisateur/groupe et plafond global, cache borné et coupure des intégrations non essentielles. Choisir le stockage du quota selon le coût accepté, sans dépendre du seul processus serverless.

**Budgets d’acceptation.** Sur configuration de test documentée, réduire d’au moins 30 % le JS compressé nécessaire à l’accueil par rapport à ENG-01 ; tolérance maximale de +10 % ensuite, à justifier en revue. Objectifs de laboratoire : LCP ≤ 2,5 s, CLS ≤ 0,1, aucune tâche imputable à une validation simple dépassant 50 ms. INP réel au 75e percentile ≤ 200 ms seulement si l’échantillon suffit. Mesurer sur téléphone modeste ; ne pas assimiler le headless PC au terrain. Tester au moins 20 joueurs, puis une fixture de stress de 50, sans en faire une capacité commerciale promise. En staging dédié, vérifier compte non-membre refusé, requête surdimensionnée rejetée, concurrence entre deux instances de fonction, quota atteint et coupe-circuit ; plusieurs joueurs derrière le même accès Internet restent utilisables. Contrôler que la démonstration publique ne déclenche pas une intégration coûteuse.

## ENG-11 — Livrer une instance que quelqu’un peut installer

**Livrables.** Installation avec **son propre projet Firebase**, configuration d’exemple sans UID/domaine personnel imposé, mécanisme de bootstrap administrateur conforme au plan sécurité, règles et intégrations facultatives configurables. README anglais lié au français, commandes reproductibles, contribution, versions, sauvegarde, mises à jour, licences des assets et lien de soutien configurable.

**Acceptation et tests.** Un tiers part d’une copie vierge, configure, déploie et organise une LAN fictive sans accès à la base du créateur ni intervention dans le code. CI vérifie build, tests, inventaire des fichiers distribués et absence de secrets. Une intégration absente reste désactivée proprement. La revue sécurité et des droits sur les visuels conditionne la publication.

Ce niveau reste dépendant de Firebase. Un backend entièrement autonome sans Firebase, éventuellement conteneurisé, est une évolution distincte : préparer des interfaces de stockage, sans promettre aujourd’hui son coût ni son délai.

## ENG-12 — Sauvegarder et répéter la mise en service

**Livrables.** Mécanisme de sauvegarde protégée, rotation/expiration, alertes d’échec et procédure de restauration selon les objectifs SEC-08 ; vérifier sa disponibilité et son coût sur les offres effectivement choisies. Migration additive, numéro de schéma, simulation préalable, journal des étapes, reprise idempotente et lecteur compatible avec l’ancien format. Prévoir le chevauchement de clients PC/mobile anciens et nouveaux. Procédure de retour arrière distinguant code, règles et données ; test de restauration sur environnement vide.

**Acceptation et tests.** Une répétition complète restauration → migration → utilisation → rollback réussit sur des données fictives représentatives. Simuler une sauvegarde échouée, constater son alerte, vérifier la purge et réappliquer les effacements ENG-14 avant réouverture. Mesurer les objectifs de perte maximale et de reprise avec SEC-08 ; ne publier aucun objectif non démontré. Déployer les règles Firebase séparément du site Vercel, dans un ordre vérifié pour la compatibilité. Contrôler versions servies et parcours autorisés après déploiement. Un échec d’intégrité, d’accès ou de conservation bloque l’ouverture du lot.

G3 commence avec quelques groupes sur instances isolées, chacune dotée de membres et invitations contrôlés : `auth != null` seul laisserait entrer tout compte Google. G4 est une ouverture progressive. Si un service partagé entre groupes est retenu, il attend la démonstration des frontières de groupe, authentification, invitations, quotas et restauration prévue par le plan sécurité ; cette évolution est un lot distinct à estimer. Une simple colonne `groupId` ne constitue pas cette preuve.

## ENG-13 — Autoriser les membres et administrer les invitations

**Livrables.** Appartenance explicite pour chaque instance, bootstrap du premier admin par un opérateur de confiance, rôles membre/maître du jeu/admin, invitations créées et consommées par une opération autorisée, expiration, utilisation limitée et révocation. Aucun « premier connecté devient admin » ouvert. Les règles et commandes serveur appliquent les mêmes contrats ; retrait des listeners, caches et données de session à la sortie. Ce lot sécurise les instances indépendantes ; il ne livre pas encore un service partagé.

**Acceptation et tests.** Matrice SEC-01/02 sur SDK et REST : anonyme, connecté non invité, membre et admin ; refus des invitations expirées/réutilisées, de l’autopromotion et des accès après retrait de rôle. Vérifier PC/mobile, changement de compte et absence de contenu du compte précédent. Le guide d’installation ne comporte aucun UID personnel obligatoire. La revue indépendante avant G3 vérifie les preuves, pas seulement les écrans.

## ENG-14 — Exporter et quitter sans perdre le contrôle des souvenirs

**Livrables.** Export autorisé par propriétaire/groupe ; parcours distincts de départ, suppression du compte et anonymisation des souvenirs partagés, selon les choix SEC-09. Avertissement compréhensible avant l’opération destructive et export préalable possible. Index des données à traiter, demandes idempotentes, expiration des copies et registre minimal d’effacement pour les restaurations. Les durées décidées sont visibles dans les notices EN/FR.

**Acceptation et tests.** Un membre ne récupère pas l’export privé d’autrui ni d’une autre instance ; quitter ne détruit pas la LAN des autres. Une suppression interrompue reprend sans incohérence ; les champs identifiants attendus disparaissent ou sont anonymisés sans fausser silencieusement les totaux. Une restauration réapplique les effacements avant réouverture, testée avec ENG-12. Les données réelles actuelles ne sont pas effacées pour réaliser ces tests.

## ENG-15 — Traiter les contenus comme non fiables

**Livrables.** Inventaire des entrées utilisateur et tierces, rendu texte par défaut, encodage adapté à chaque contexte, protocoles et destinations URL autorisés ; corrections ciblées des chemins identifiés. Resserrer CSP selon les connexions utiles, conserver les protections d’intégrité des scripts compatibles avec le build. Vérifier les proxies côté serveur, les redirections et limites de réponse avec ENG-10.

**Acceptation et tests.** Les cas synthétiques SEC-05 traversent les vraies vues PC/mobile : pseudos, défis, notes, notifications, imports et résultats d’API. Aucune exécution de code ; une URL refusée reste un état d’erreur utilisable. Vérifier aussi connexion Google, Firebase et médias autorisés avec les en-têtes effectivement servis. Réestimer si l’inventaire révèle une refonte plus large ; les fonctions exposantes restent désactivées jusqu’au traitement.

## Définition de terminé et suite

Chaque lot livre une petite modification révisable, preuves proportionnées, captures si l’interface change, procédure de déploiement et limitation restante. Garder le déploiement de chaque lot réversible ; les migrations destructives sont exclues de la première trajectoire. Les erreurs et métriques collectées doivent rester minimales, sans contenu privé dans les journaux.

Après G3 seulement, sélectionner selon les usages : écran commun, défis collectifs, souvenirs texte enrichis, application installable ou API pour agents autorisés. Les médias téléversés, actions hors ligne et intégrations d’agents ajoutent des contraintes spécifiques et nécessitent un nouveau découpage. La démonstration et la vidéo motion du plan business utiliseront des données fictives, une fois les parcours stabilisés.

