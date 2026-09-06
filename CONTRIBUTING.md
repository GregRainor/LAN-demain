# Contributing

Work on a focused branch. Never include .env, config.js, service accounts, database exports, private screenshots or personal card imports. Use fictional fixtures.

Run pnpm test, pnpm test:build, pnpm test:g1 and pnpm test:g2 for changes spanning shared behavior. Keep desktop/mobile contracts and FR/EN strings aligned. Add regression checks for demonstrated failures.

Use domain for pure calculations, services for storage/API/session work, state for invalidation and ui for shared presentation. Feature extraction happens at build time; preserve live bindings and synchronous behavior after module load. Document schema changes and recovery. Rules deploy separately from code and require a reviewed member migration on existing instances.

Report vulnerabilities privately using SECURITY.md. Release review includes asset rights, dependencies and external launch checks.
