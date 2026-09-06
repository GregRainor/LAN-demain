# Install your own instance

Use your own Firebase project and hosting account. Tests use only demo-lan-demain; never put production identifiers into fixtures. Hosting costs depend on your providers.

1. Install Node 24.x, pnpm 11.19.0 and Java 21+ for tests. Run `pnpm install --frozen-lockfile` and the README checks.
2. Create a Firebase project, Web App and Realtime Database with restrictive rules. Enable Google sign-in. Add your final hosting domain to Authentication authorised domains.
3. Copy `.env.example` to private `.env`. Set public Web App identifiers, exact database URL, language, IANA time zone and exact APP_ORIGINS. Leave integrations disabled.
4. Create the administrator Authentication account in YOUR project and copy its UID. Store YOUR service account's compact JSON in FIREBASE_SERVICE_ACCOUNT_JSON in private local/server environment configuration. Never publish it. Restrict operator access and rotate after exposure.
5. Review the bootstrap plan, then apply it to an EMPTY database. The command and environment must identify the same project:

```sh
node --env-file=.env scripts/bootstrap-instance.js --project your-project --admin-uid YOUR_UID --name "My LAN"
node --env-file=.env scripts/bootstrap-instance.js --project your-project --admin-uid YOUR_UID --name "My LAN" --apply
node --env-file=.env build-config.js
```

Bootstrap refuses to replace existing LAN data and never promotes the first visitor. A repeat with the same initial admin/project reports already-initialized. Existing instances use the [migration procedure](operations.md).

6. Deploy the source project with Vercel and the supplied vercel.json. Configure the same environment, including server-only credentials. Only dist is public; api and server modules are function code. A static-only host cannot execute commands.
7. Publish rules to the explicitly selected project: `pnpm exec firebase deploy --only database --project your-project`. This is an operator step; tests do not publish rules.
8. Sign in as admin. Open Members and invitations, create a one-use invitation and test a second account. Verify an uninvited account cannot read the LAN. Set the schedule, invite friends, vote, close voting and start a fictional evening before opening your real group.

Optional Steam, prices, media and Game Pass routes require LAN_INTEGRATIONS_ENABLED=true and the database servicePolicy.integrationsEnabled switch. Add only necessary provider keys. Routes check identity and membership and consume a shared hourly quota; default user/global weighted budgets are 1200/12000. Manual entry remains available. LAN_SUPPORT_URL is optional HTTPS.

Complete the external installation checklist in [operations](operations.md). Third-party installation and production OAuth have not been verified by local tests.
