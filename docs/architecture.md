# Architecture

One Firebase project is one private group. Firebase Auth establishes identity; access/members establishes membership. Admin bootstrap is an explicit operator action against an empty database.

Desktop and mobile retain their layouts while sharing pure core/domain calculations and services for sessions, commands, history, presence and catalogues. state/render coalesces invalidations and leaves hidden views dirty until shown. ui holds reusable rows and archive presentation. presentation.css and presentation.js define shared visuals and motion. core remains a compatibility entry for pure calculations. Modular Firebase SDK migration is separate.

The build parses deferred functions with Acorn and eslint-scope, creates explicit live-binding adapters and emits hashed chunks. No runtime source evaluation is used. Initial scripts form one controller entry per interface/language. Admin, collection and detail functions load on demand; catalogues precede workspace controllers. Session generations invalidate late work.

The server performs privileged command transactions through a project-scoped store adapter. APIs verify identity and membership. Integration quotas transact on a small shared hourly record across serverless workers. Upstream HTTPS hosts, sizes, timeouts and caches are bounded. This adapter is a boundary for future backends; a Firebase-free runtime is not shipped.

Privacy jobs temporarily gate writes, scrub domains idempotently, preserve numeric history and deterministic card seed identifiers, and retain private tombstones for restoration. Failed jobs remain resumable. Read the privacy notices before enabling an instance.
