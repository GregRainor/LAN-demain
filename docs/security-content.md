# Browser content inventory

| Input | Actual rendering boundary | Validation |
|---|---|---|
| Names, profiles, game votes | textContent; escapeHtml in desktop templates; avatar helper | Synthetic markup and SVG/avatar URL cases in real desktop/mobile views |
| Challenges, claims, notes | Text nodes or escaped HTML fragments; numerical normalization | Catalogue and validation queue payloads |
| Events, food, cocktails, notifications | Text nodes/escaped fragments, fixed status labels | Event names and notification payloads; remaining paths included in source inventory |
| Steam/wiki/game deals responses | Text descriptions, safeHttpUrl links, safeMediaUrl images/video | Real details dialog with malformed API URLs and markup |
| Generated/imported card art | Raster data URL or approved HTTPS image host; imported files limited to raster MIME types and 12 MB | Malicious database SVG wrapper; unsupported file rejection |
| Historical names/scores | Escaped text; preserved numeric values | Existing archive regression suite and synthetic content coverage |
| Calendar/download links | URLs generated from encoded data; application-owned Blob downloads | Time-zone/calendar suite |

Application URL helpers reject credential-bearing URLs, executable protocols and unapproved media providers. Raster inline avatars are bounded at 512000 characters; card media retain the existing 4000000-character database limit. Imports reject images above 40 million decoded pixels and are re-encoded to JPEG within 1024 by 1536 pixels. Shared templates use fixed markup with contextual escaping; CSP is an additional boundary. Tests run once with the served policy and once with browser CSP bypass to reveal encoding failures that CSP could otherwise mask.

The current policy permits Firebase Auth/Database, Google font/auth services, pinned Firebase/hls scripts and Steam media connections. Production Google OAuth, provider media, redirects and CSP compatibility require a staging check. No successful production login is claimed by local emulator tests. Server HTTP tests enforce HTTPS destination allowlists, redirect rejection, response size and timeout limits.

The inventory is not an independent security audit. Imported art provenance, physical browsers and the private disclosure channel remain explicit launch checks.
