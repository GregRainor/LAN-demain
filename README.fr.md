# LAN Demain

[🇬🇧 English](README.md) · [Installer votre instance](docs/installation.fr.md) · [Données personnelles](docs/privacy.fr.md) · [Sécurité](SECURITY.md) · [Architecture](docs/architecture.md)

Organiser une LAN privée entre amis : voter pour les jeux, préparer les installations, suivre la soirée, relever des défis, dépenser des points fictifs et collectionner des cartes. PC et mobile partagent les mêmes règles et données. Boire et manger reste gratuit ; les points sont fictifs, **sans valeur monétaire**. Chaque groupe possède **son propre projet Firebase** — ce n'est pas un service hébergé multi-groupes.

> G2 est en validation locale. Déploiement en production, revue de sécurité indépendante et installation par un tiers restent des contrôles de lancement distincts. N'appliquez **pas** les nouvelles règles à une base existante sans avoir examiné la migration des membres (voir [docs/operations.md](docs/operations.md)).

## Fonctionnalités

- **Vote des jeux** — un vote par manche pour choisir les jeux de la soirée ; résultats en direct sur tous les appareils.
- **Tableau de la soirée** — programme, actions rapides (sondages, commandes, événements, défis, dépenser ses points), présence (« à la table ») et notifications.
- **Boutique en złotys fictifs ( zł )** — gagnez des points via les défis, la présence et les boosters ; dépensez-les en privilèges et articles. Achats à reçus, validés côté serveur ; panneau du maître du jeu pour superviser l'économie.
- **Paris en złotys** — création d'un pari (2–4 options), validation par le MJ, mises réservées, puis verdict qui redistribue tout le pot au prorata.
- **Défis & XP** — claims de récompenses validés par le MJ/admin, avec un grand livre idempotent (pas de double crédit).
- **Collection de cartes (TCG)** — ouverture de boosters avec effets de révélation gradués par rareté, collection, échanges/duels ; thèmes saisonniers (hiver, Noël) activables par l'admin pour tout le site.
- **Steam & infos jeux (optionnel)** — bibliothèques Steam partagées entre membres, bons plans, prix, résumés Wikipédia et catalogue Game Pass. La saisie manuelle fonctionne toujours.
- **Cocktails** — section « Les Fins Gourmets » avec des recettes.
- **Rôles & invitations** — membre, mixologue, maître du jeu, admin ; invitations à usage unique ; un compte non invité ne peut pas lire les données du groupe.
- **Historique** — les LAN passés sont archivés et consultables.
- **Desktop + mobile, FR/EN** — deux interfaces partageant un même cœur, UI sombre, animations désactivées si `prefers-reduced-motion`.
- **Vie privée** — export des données, effacement du compte (avec tombstones pour restauration) et mode maintenance ; voir [docs/privacy.fr.md](docs/privacy.fr.md).

## Captures d'écran

Captures de l'instance de démo fictive (aucune donnée réelle) :

| PC | Mobile |
|---|---|
| ![Tableau de la soirée](docs/screenshots/desktop-soiree.png) | ![Tableau de la soirée](docs/screenshots/mobile-soiree.png) |
| ![Boutique et paris en złotys](docs/screenshots/desktop-boutique.png) | ![Boutique](docs/screenshots/mobile-boutique.png) |
| ![Défis](docs/screenshots/desktop-defis.png) | ![Ouverture de booster](docs/screenshots/mobile-booster-planche.png) |
| ![Ouverture de booster](docs/screenshots/desktop-booster-planche.png) | |
| ![Bibliothèques Steam](docs/screenshots/desktop-bibliotheques.png) | |

## Démarrage rapide — démo fictive (aucun identifiant de production)

Prérequis : Node 24.x (validé avec 24.19.0), pnpm 11.19.0 et Java 21+ pour l'émulateur Firebase.

```sh
pnpm install --frozen-lockfile
pnpm test:setup-browser
pnpm test
pnpm test:build
node scripts/run-emulators.js g2preview
```

La commande affiche une URL locale et connecte un compte fictif. Les tests peuvent remplacer ces données d'émulateur ; Ctrl+C arrête la démo. Les intégrations de production restent désactivées.

## Installer votre propre instance

Guide complet : [docs/installation.fr.md](docs/installation.fr.md). En résumé :

1. Créez votre propre projet Firebase (Web App, Realtime Database, connexion Google) — un projet par groupe.
2. Copiez `.env.example` vers un `.env` privé et renseignez **votre** configuration web publique, les `APP_ORIGINS` exacts, etc. Ne le committez jamais.
3. Initialisez une base **vide** avec votre UID admin : `node --env-file=.env scripts/bootstrap-instance.js --project votre-projet --admin-uid VOTRE_UID --name "Ma LAN" --apply`
4. Buildez (`node --env-file=.env build-config.js`), déployez sur Vercel avec `vercel.json`, définissez les mêmes variables d'environnement (compte de service et clés provider en **Sensitive**, serveur uniquement).
5. Publiez les règles sur votre projet : `pnpm exec firebase deploy --only database --project votre-projet`.
6. Connectez-vous en admin, créez une invitation à usage unique et testez avec un second compte avant d'inviter votre groupe.

## Mesures de sécurité

- **Identité + adhésion explicite** : la connexion Google (Firebase Auth) n'établit que l'identité ; l'accès exige une entrée dans `lan/access/members` (rôles : member / mixologist / gamemaster / admin). Un projet Firebase par groupe privé.
- **Règles Realtime Database** : `.read`/`.write` **et** `.validate` (types, longueurs, invariants inter-champs) par nœud, publiés depuis `database.rules.json`.
- **Opérations privilégiées côté serveur** : achats, paris et commandes de cycle de vie exécutés en transactions via un compte de service présent **uniquement** dans les variables d'environnement serveur (Vercel *Sensitive*), jamais dans le client ni le dépôt.
- **Routes API (`/api/*`)** : vérification de l'identité, de l'adhésion et de l'`Origin` selon `APP_ORIGINS`, quotas horaires par utilisateur et globaux, appels sortants limités à des hôtes autorisés avec taille/délai bornés (anti-SSRF).
- **Anti-XSS** : textes utilisateur et tiers échappés (`escapeHtml`) ou assignés via `textContent` ; helpers d'URL restreignant les protocoles (pas de `javascript:`) ; scripts de fonctionnalités différés limités au même origin.
- **En-têtes & CSP** : `Content-Security-Policy` stricte, SRI sur les scripts CDN, `X-Frame-Options: DENY`, `nosniff`, HSTS, `Permissions-Policy`, COOP — tout est dans `vercel.json` (à recopier si vous hébergez ailleurs, voir [docs/operations.md](docs/operations.md)).
- **Hygiène des secrets** : `.env`, comptes de service et fichiers de clés ignorés par git ; `pnpm audit:publication` scanne la source **et tout l'historique git** à la recherche de clés divulguées ; alertes secret scanning et Dependabot GitHub activées, plus un workflow `pnpm audit` hebdomadaire (`.github/workflows/dependency-audit.yml`).
- **Divulgation responsable** : signalez les vulnérabilités en privé via le Private Vulnerability Reporting GitHub (onglet Security) — voir [SECURITY.md](SECURITY.md). Ne publiez jamais de secrets ni de détails d'exploit dans les issues publiques.

## Développement

```sh
pnpm test              # vérifications unité/intégration (desktop, mobile, votes, succès, calendrier, deals)
pnpm test:build        # vérification du build
pnpm test:http         # vérifications HTTP/API contre les émulateurs locaux
pnpm test:g1           # suite runtime G1 + émulateurs
pnpm test:g2           # suite G2 (features, migration d'accès) + émulateurs
pnpm test:distribution # audit du paquet source
pnpm audit:publication # scan de secrets sur la source + l'historique git
```

Les tests navigateur utilisent Chromium, le vrai SDK Firebase et les émulateurs locaux Auth/Database ; ils ne prouvent ni les performances sur téléphone physique ni la compatibilité OAuth Google de production. Rapports et captures restent dans `.local/` (ignoré).

## Liens

[Installation](docs/installation.fr.md) · [Architecture](docs/architecture.md) · [Opérations et reprise](docs/operations.md) · [Vie privée](docs/privacy.fr.md) · [Sécurité](SECURITY.md) · [Contribution](CONTRIBUTING.md) · [Changements](CHANGELOG.md) · [Droits des assets](THIRD_PARTY_NOTICES.md)

Code source : Apache-2.0, voir [LICENSE](LICENSE). Les visuels de jeux, marques et images importées conservent leurs propres droits. Le paquet source exclut les exports privés, les fichiers d'agents locaux et les artworks de cartes générés. Définissez `LAN_SUPPORT_URL` vers votre page de support optionnelle ; elle est indépendante des points fictifs.
