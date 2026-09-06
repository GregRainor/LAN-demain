# LAN Demain

[Français](README.fr.md) · [Installation](docs/installation.md) · [Privacy](docs/privacy.md) · [Security](SECURITY.md)

Organise a private LAN party with friends: rank games, prepare installations, follow the evening, complete challenges, spend fictional points and collect cards. Desktop and mobile share rules and records. Food and drinks are free; points have no cash value. Each group uses its own Firebase project. This is not a hosted multi-group service.

G2 is under local validation. Production rollout, independent security review and installation by a third party are separate launch checks. Do not apply these rules to an existing database before reviewing its membership migration.

## Try a fictional instance

Use Node 24.x (validated with 24.19.0), pnpm 11.19.0 and Java 21+ for Firebase Emulator. No production credential is needed.

```sh
pnpm install --frozen-lockfile
pnpm test:setup-browser
pnpm test
pnpm test:build
node scripts/run-emulators.js g2preview
```

The preview prints a loopback URL and signs into a fictional account. Tests may replace its data. Ctrl+C stops it. Production integrations stay disabled. For a persistent instance, follow the [installation guide](docs/installation.md).

## Development

```sh
pnpm test:g1
pnpm test:g2
```

Browser tests use Chromium, the real Firebase SDK and local Auth/Database emulators. They do not establish physical-phone performance or production Google OAuth compatibility. Reports and screenshots stay in ignored `.local/`.

[Architecture](docs/architecture.md), [contribution](CONTRIBUTING.md), [release notes](CHANGELOG.md), [asset rights](THIRD_PARTY_NOTICES.md), [upgrade and recovery](docs/operations.md).

Source code: Apache-2.0, see [LICENSE](LICENSE). Game art, trademarks and imported images retain their own rights. The source package excludes private exports, local agent files and generated card art. Set `LAN_SUPPORT_URL` to your own optional support page; it is independent of fictional points.
