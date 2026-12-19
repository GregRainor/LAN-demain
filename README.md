# LAN Demain

[🇫🇷 Français](README.fr.md) · [Install your own instance](docs/installation.md) · [Privacy](docs/privacy.md) · [Security](SECURITY.md) · [Architecture](docs/architecture.md)

Organize a private LAN party with friends: vote for the games, prepare installations, run the evening, complete challenges, spend fictional points and collect cards. Desktop and mobile share the same rules and data. Food and drinks are free; points are fictional and have **no cash value**. Each group uses **its own Firebase project** — this is not a hosted multi-group service.

> G2 is under local validation. Production rollout, independent security review and third-party installation are separate launch checks. Do **not** apply the new rules to an existing database before reviewing the membership migration (see [docs/operations.md](docs/operations.md)).

## Features

- **Game voting** — vote per round to pick the evening's games; results update live on every device.
- **Evening dashboard** — schedule, quick actions (polls, food orders, events, challenges, spend points), presence ("at the table") and notifications/broadcasts.
- **Shop with fictional złotys ( zł )** — earn points through challenges, presence and boosters; spend them on privileges and articles. Purchases are receipt-based and validated server-side; a game-master panel oversees the economy.
- **Bets in złotys** — create a bet (2–4 options), the game master validates it, players place reserved stakes, and the verdict redistributes the whole pot pro rata.
- **Challenges & XP** — claim rewards, validated by the game master/admin, with an idempotent ledger (no double-crediting).
- **Card collection (TCG)** — open booster packs with rarity-graded reveal effects, browse your collection, trade/duel; seasonal themes (winter, Christmas) can be switched site-wide by the admin.
- **Steam & game info (optional)** — share Steam libraries between members, see game deals, prices, Wikipedia summaries and the Game Pass catalog. Manual entry always works.
- **Cocktails** — a "Les Fins Gourmets" section with recipes.
- **Roles & invitations** — member, mixologist, game master, admin; one-use invitations; uninvited accounts cannot read the group's data.
- **History** — past LANs are archived and browsable.
- **Desktop + mobile, FR/EN** — two interfaces sharing one core, dark themed UI, animations disabled under `prefers-reduced-motion`.
- **Privacy tools** — data export, account erasure (with tombstones for restoration) and a maintenance mode; see [docs/privacy.md](docs/privacy.md).

## Screenshots

Screenshots from the fictional demo instance (no real data):

| Desktop | Mobile |
|---|---|
| ![Evening dashboard](docs/screenshots/desktop-soiree.png) | ![Evening dashboard](docs/screenshots/mobile-soiree.png) |
| ![Shop and złoty bets](docs/screenshots/desktop-boutique.png) | ![Shop](docs/screenshots/mobile-boutique.png) |
| ![Challenges](docs/screenshots/desktop-defis.png) | ![Booster opening](docs/screenshots/mobile-booster-planche.png) |
| ![Booster opening](docs/screenshots/desktop-booster-planche.png) | |
| ![Steam libraries](docs/screenshots/desktop-bibliotheques.png) | |

## Quick start — fictional demo (no production credential)

Requires Node 24.x (validated with 24.19.0), pnpm 11.19.0 and Java 21+ for the Firebase Emulator.

```sh
pnpm install --frozen-lockfile
pnpm test:setup-browser
pnpm test
pnpm test:build
node scripts/run-emulators.js g2preview
```

The preview prints a loopback URL and signs into a fictional account. Tests may replace its data; Ctrl+C stops it. Production integrations stay disabled.

## Run your own instance

Full guide: [docs/installation.md](docs/installation.md). In short:

1. Create your own Firebase project (Web App, Realtime Database, Google sign-in) — one project per group.
2. Copy `.env.example` to a private `.env` and fill in **your** public web config, exact `APP_ORIGINS`, etc. Never commit it.
3. Bootstrap an **empty** database with your admin UID: `node --env-file=.env scripts/bootstrap-instance.js --project your-project --admin-uid YOUR_UID --name "My LAN" --apply`
4. Build (`node --env-file=.env build-config.js`), deploy to Vercel with `vercel.json`, set the same environment variables (service account and provider keys as **Sensitive**, server-only).
5. Publish the rules to your project: `pnpm exec firebase deploy --only database --project your-project`.
6. Sign in as admin, create a one-use invitation, and test with a second account before inviting your group.

## Security measures

- **Identity + explicit membership**: Google sign-in (Firebase Auth) only establishes identity; access requires an entry in `lan/access/members` (roles: member / mixologist / gamemaster / admin). One Firebase project per private group.
- **Realtime Database rules**: per-node `.read`/`.write` **and** `.validate` (types, lengths, cross-field invariants), published from `database.rules.json`.
- **Privileged operations server-side**: purchases, bets, lifecycle commands run as transactions through a service account that lives **only** in server environment variables (Vercel *Sensitive*), never in the client or the repo.
- **API routes (`/api/*`)** verify identity, membership and `Origin` against `APP_ORIGINS`, enforce per-user and global hourly quotas, and only call allowlisted upstream hosts with bounded size/timeout (SSRF-safe).
- **XSS hardening**: user and third-party text is escaped (`escapeHtml`) or assigned via `textContent`; URL helpers restrict protocols (no `javascript:`); deferred feature scripts are same-origin only.
- **Headers & CSP**: strict `Content-Security-Policy`, SRI on CDN scripts, `X-Frame-Options: DENY`, `nosniff`, HSTS, `Permissions-Policy`, COOP — all in `vercel.json` (copy them if you host elsewhere, see [docs/operations.md](docs/operations.md)).
- **Secrets hygiene**: `.env`, service accounts and key files are gitignored; `pnpm audit:publication` scans the source **and the full git history** for leaked keys; GitHub secret scanning and Dependabot alerts are enabled, plus a weekly `pnpm audit` workflow (`.github/workflows/dependency-audit.yml`).
- **Responsible disclosure**: report vulnerabilities privately via GitHub Private Vulnerability Reporting (Security tab) — see [SECURITY.md](SECURITY.md). Never post secrets or exploit details in public issues.

## Development

```sh
pnpm test              # unit/integration checks (desktop, mobile, voting, achievements, calendar, deals)
pnpm test:build        # build verification
pnpm test:http         # HTTP/API checks against local emulators
pnpm test:g1           # G1 runtime + emulator suite
pnpm test:g2           # G2 feature/access-migration suite + emulator
pnpm test:distribution # source package audit
pnpm audit:publication # secret scan of source + git history
```

Browser tests use Chromium, the real Firebase SDK and local Auth/Database emulators; they do not prove physical-phone performance or production Google OAuth. Reports and screenshots stay in the ignored `.local/`.

## Links

[Install](docs/installation.md) · [Architecture](docs/architecture.md) · [Operations & recovery](docs/operations.md) · [Privacy](docs/privacy.md) · [Security](SECURITY.md) · [Contribution](CONTRIBUTING.md) · [Changelog](CHANGELOG.md) · [Asset rights](THIRD_PARTY_NOTICES.md)

Source code: Apache-2.0, see [LICENSE](LICENSE). Game art, trademarks and imported images retain their own rights. The source package excludes private exports, local agent files and generated card art. Set `LAN_SUPPORT_URL` to your own optional support page; it is independent of fictional points.
