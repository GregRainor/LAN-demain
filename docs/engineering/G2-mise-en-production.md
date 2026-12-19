# Mise en production G2 — instance existante

Décision du 6 septembre 2026 : conserver uniquement le compte admin de Grégory ; les autres joueurs seront réinvités. Conserver tous les profils, bibliothèques, votes, points, cartes et historiques. Revenir avec le même compte Google après invitation conserve le même UID.

## État prêt

Branche locale : codex/g2-implementation. Tests G1, G2 et copie distribuable passés. Dernier code de production connu : cbd62d4, suivi du compte rendu df1fd22. Le commit G2 1228717 a ensuite été poussé sur main avec autorisation explicite ; Vercel a terminé son déploiement. Imports de migration et variable intégrations déclarés faits par Grégory ; publication des règles encore à confirmer. Le contrôle HTTP a révélé APP_ORIGINS absent ou incorrect, à définir explicitement sur le domaine de production puis redéployer. La CI distante fait encore l’objet de vérifications.

## Action immédiate : export récent

Dans Firebase Console, sélectionner le projet lan-party-planner-qqggx, puis Realtime Database → Données, sélectionner la racine et Exporter JSON. Conserver ce fichier dans un emplacement privé hors dépôt, par exemple D:/LAN-private/avant-G2.json. Ne pas publier l'export dans Git. Fournir son chemin local permet de préparer les fichiers sans transmettre les données dans un message.

La copie G0 disponible localement est une sauvegarde antérieure ; elle ne sera pas réimportée sur la base actuelle.

## Préparation depuis cet export

Vérifier le compte admin contre les anciens rôles et la configuration actuelle. Sélection explicite : adminUid = UID confirmé de Grégory ; memberUids = liste vide. Préparer uniquement :

- lan/access/members : le compte admin confirmé. Si un domaine access existe déjà, examiner son contenu avant toute modification ; le script additif ne retire pas les membres existants.
- lan/historyIndex : index léger dérivé de l'historique actuel, sans modifier les archives.
- lan/settings/schemaVersion : 3.
- lan/servicePolicy/integrationsEnabled : true pour maintenir les intégrations déjà utilisées, après vérification du réglage serveur.

Examiner les ajouts, counts et hashes avec scripts/prepare-g2-migration.js. Fournir des fragments à importer au chemin exact ; ne pas importer le snapshot complet à la racine d'une base vivante. Vérifier que les résultats/cartes/votes hors chemins de migration sont identiques.

## Variables Vercel Production

Conserver les paramètres Firebase existants et FIREBASE_SERVICE_ACCOUNT_JSON dans les variables serveur sensibles. Ne pas copier le secret dans le navigateur ou le dépôt. Vérifier APP_ORIGINS pour le domaine réel.

LAN_LANGUAGE=fr et LAN_TIME_ZONE=Europe/Paris sont déjà les valeurs de repli. Ajouter LAN_INTEGRATIONS_ENABLED=true pour maintenir Steam, Game Pass et les prix ; il faut aussi le booléen de base décrit ci-dessus. Conserver STEAM_API_KEY et ITAD_API_KEY lorsqu'elles sont utilisées. Les quotas par défaut sont fournis par le serveur ; aucune nouvelle clé n'est nécessaire pour la migration.

## Ordre de bascule

1. Suspendre l'utilisation de la LAN pendant la courte bascule ; exporter de nouveau si les domaines concernés ont changé depuis la préparation.
2. Sauvegarder les règles actuelles. Appliquer les seuls chemins de migration examinés. Vérifier l'UID admin et l'index historique.
3. Publier le code G2 sur main et attendre Vercel. Les variables Production doivent déjà être en place au moment du déploiement.
4. Publier séparément database.rules.json dans Firebase. Le push Vercel ne publie pas ces règles.
5. Recharger complètement PC et mobile. Vérifier compte admin, liste des membres, archives, collection et intégrations ; créer une invitation et confirmer le parcours d'un ancien joueur avec son compte Google habituel.

Ne pas annoncer la fin de la bascule avant confirmation des règles et du compte admin. Les comptes non admis doivent voir le formulaire d'invitation. Une simple reconnexion ne les admet pas.

## Si un contrôle échoue

Suspendre l'utilisation. Rétablir l'ancien code et les anciennes règles comme une paire cohérente ; conserver les ajouts de migration. Ne pas restaurer un ancien export sur de nouvelles écritures. Les contrôles externes de distribution générale G2 restent listés dans G2-2026-09-06.md ; cette mise en production concerne l'instance existante.

## Vérification de production du 6 septembre, 21:09 UTC

Commit applicatif 1228717, suivi de d280ca7 (synchronisation du test de reprise mobile uniquement), tous deux poussés sur main avec autorisation explicite. Vercel Production confirme le déploiement. Les 62 fichiers publics correspondent octet pour octet au build local 3f409acaac24d8c66dc3 réalisé depuis la configuration publique de cette instance. ADMIN_UID servi est vide ; le rôle vient de la base.

Après définition de APP_ORIGINS et redéploiement par Grégory, les quatre sondes non authentifiées commands/access/privacy/gamepass retournent 401 AUTH, sans exécuter une commande métier. Les chemins export privé, .env, .git/config, server/privacy.cjs, database.rules.json et source-manifest.json renvoient 404. CSP et routage PC/mobile sont servis. Ces contrôles ne prouvent pas une connexion Google réelle ni une commande authentifiée.

La CI distante complète a terminé avec succès à 21:10 UTC : build, G1, G2, distribution, audit historique et dépendances (workflow 34059907369, commit d280ca7). Publication des règles et accès admin demandés à Grégory. Rapport technique : .local/g2/production-deployment-report.json.
