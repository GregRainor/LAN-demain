# Installer son instance

Chaque groupe utilise son projet Firebase et son hébergement. Prérequis : Node 24.x, pnpm 11.19.0 et Java 21+ pour les tests. Exécuter `pnpm install --frozen-lockfile` puis les vérifications du README.

1. Créer son projet Firebase, son application Web et une Realtime Database restrictive. Activer Google et autoriser le domaine final dans Authentication.
2. Copier `.env.example` vers `.env` privé. Renseigner les identifiants Web de SON projet, l’URL exacte de la base, APP_ORIGINS, langue et fuseau IANA. Garder les intégrations désactivées.
3. Créer son compte admin dans Authentication et relever son UID. Mettre le JSON compact du compte de service de SON projet dans FIREBASE_SERVICE_ACCOUNT_JSON, uniquement dans les variables privées locales et serveur.
4. Examiner le plan sur une base VIDE, puis ajouter --apply :

```sh
node --env-file=.env scripts/bootstrap-instance.js --project your-project --admin-uid YOUR_UID --name "Ma LAN"
node --env-file=.env scripts/bootstrap-instance.js --project your-project --admin-uid YOUR_UID --name "Ma LAN" --apply
node --env-file=.env build-config.js
```

Le bootstrap refuse de remplacer une LAN existante. Aucun premier visiteur ne devient admin. Suivre la [migration](operations.md) pour une instance existante.

5. Déployer le projet source avec Vercel et vercel.json après configuration des mêmes variables privées. Seul dist est public ; les commandes nécessitent les fonctions serveur.
6. Publier explicitement les règles : `pnpm exec firebase deploy --only database --project your-project`.
7. Tester admin, invitation unique, second membre et refus d’un compte non invité. Préparer une soirée fictive complète avant ouverture.

Steam, prix et Game Pass sont facultatifs : LAN_INTEGRATIONS_ENABLED=true et servicePolicy.integrationsEnabled en base sont nécessaires. Quotas horaires pondérés : 1200 par joueur, 12000 pour l’instance. LAN_SUPPORT_URL est un lien HTTPS facultatif, indépendant des points.

Le [guide anglais](installation.md) détaille les limites. Installation par un tiers, OAuth en production et téléphone physique restent à vérifier séparément.
