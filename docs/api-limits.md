# Shared API request limits

Integration routes require GET, an exact allowed browser origin, Firebase identity, active membership, the environment enable flag and an explicit database enable switch. Their shared weighted hourly user/global defaults are 1200/12000; bounded environment overrides have hard ceilings of 5000/50000.

Core routes have independent hourly buckets so expensive integrations cannot consume the allowance for essential operations:

| Route | Per account | Per instance | Weight |
|---|---:|---:|---:|
| Commands | 600 | 6000 | 1 |
| Invitations/access | 120 | 1200 | 1 |
| Privacy | 120 | 1200 | Export 20, erasure/resume 10 |

Thus an otherwise idle privacy bucket permits six exports per account per hour. Invalid credentials are rejected before quota writes. These database transactions work across function instances and do not share a NAT/IP identity. A fixed hourly bucket is replaced on later activity; the record contains at most 1000 account counters. Exhaustion returns 429. Privileged operational recovery remains an operator action.

JSON request limits are 8192 bytes for commands, 2048 for access and 1024 for privacy. Integration queries have at most eight bounded fields and a 2048-character request URL. Upstream HTTPS responses are limited to 4 MiB with an eight-second deadline per request, redirects rejected, and bounded caches/deduplication. The Game Pass aggregate can return partial results; it is not an unlimited catalogue crawl.
