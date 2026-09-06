# LAN Demain

[English](README.md) · [Installation](docs/installation.fr.md) · [Données personnelles](docs/privacy.fr.md)

Organiser une LAN privée : voter pour les jeux, préparer les installations, suivre la soirée, relever des défis et collectionner des cartes. PC et mobile partagent règles et données. Boire et manger reste gratuit ; les points sont fictifs, sans valeur monétaire. Chaque groupe possède son projet Firebase.

G2 est en validation locale. Déploiement, revue sécurité indépendante et installation par un tiers restent des contrôles de lancement distincts. Une instance existante nécessite une migration des membres examinée avant publication des nouvelles règles.

## Essai fictif

Node 24.x (validé avec 24.19.0), pnpm 11.19.0 et Java 21+. Aucun identifiant de production.

```sh
pnpm install --frozen-lockfile
pnpm test:setup-browser
pnpm test
pnpm test:build
node scripts/run-emulators.js g2preview
```

La commande affiche une URL locale et connecte un compte fictif. Les tests peuvent remplacer ces données d’émulateur. Ctrl+C arrête la démonstration. Les intégrations de production restent désactivées.

[Architecture](docs/architecture.md), [contribution](CONTRIBUTING.md), [changements](CHANGELOG.md), [sécurité](SECURITY.md), [droits](THIRD_PARTY_NOTICES.md), [sauvegarde et mise à jour](docs/operations.md).
