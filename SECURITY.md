# Security

G2 requires explicit membership in addition to authentication. Canonical roles live in lan/access/members. Rules protect invitations, quota state and privacy journals; the admin can inspect invitations. Server operations recheck identity and membership. Privileged accounting/lifecycle commands use transactions. No claim of being cheat-proof is made.

## Report privately

Use GitHub Private vulnerability reporting from this repository's Security tab if enabled. Do not post secrets, database exports or exploit details in public issues. The maintainer must enable and test the private channel before G3; delivery and response time have not been independently verified. For a self-hosted instance, contact its operator through their private channel.

## Operational boundaries

Never publish a service account, provider secret, private export or .env. Firebase Web identifiers are public configuration, not authorisation. Restrictive rules and backend checks are mandatory. Service accounts bypass rules and must remain server-only.

Existing instances need a reviewed member allowlist and additive migration before rule publication. Local emulator tests do not prove deployed rules or Google OAuth. See docs/operations.md. This local work has not published new rules.

Content is treated as untrusted text. URL helpers restrict protocols/providers; CSP, Firebase script SRI and bounded HTTP protect separate boundaries. See docs/security-content.md for the sink inventory and external checks. Headers alone are not an XSS proof.

Before release, inspect the source package and Git history for secrets; review media rights, dependencies, protected-branch settings and private reporting. Independent security review, clean third-party installation and physical-device checks remain launch criteria.
