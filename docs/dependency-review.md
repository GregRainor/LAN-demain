# Dependency review — 6 September 2026

The lockfile pins Firebase CLI 15.29.0, the latest registry version checked during this review. `pnpm audit --prod` reports no known vulnerabilities. The full development audit reports three moderate advisories inherited from Firebase CLI; no high or critical advisory was reported.

| Advisory | Installed dependency | Scope and decision |
|---|---|---|
| [uuid buffer bounds](https://github.com/uuidjs/uuid/security/advisories/GHSA-w5hq-g745-h8pq) | uuid 9.0.1 via gaxios | The advisory concerns v3/v5/v6 with caller-provided buffers. Not an application runtime dependency. Retain the compatible CLI dependency until upstream update; do not assert universal non-exploitability. |
| [OpenTelemetry baggage](https://github.com/open-telemetry/opentelemetry-js/security/advisories/GHSA-8988-4f7v-96qf) | core 1.30.1 via Pub/Sub | Tooling dependency, not used by the application server. A major override of the telemetry graph has not been compatibility-tested. |
| [stream-json depth cost](https://github.com/uhop/stream-json/security/advisories/GHSA-528h-pc64-c93x) | stream-json 1.9.1 | Firebase CLI imports use filters. Treat externally supplied import files as untrusted; do not process them in a privileged production CLI without review. The patched major is not a drop-in dependency override. |

CI reports the full audit and fails at high severity, alongside the production-only audit. These are recorded residual tooling findings, not a clean full audit. Recheck upstream before release or handling new untrusted imports. No broad transitive major-version override is shipped solely to silence the report.
