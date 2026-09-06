# Third-party notices and release rights inventory

| Resource | Origin/license | Distribution decision |
|---|---|---|
| Application source | Repository LICENSE, Apache-2.0 | Included under that license |
| Firebase browser SDK 8.10.1 | Google Firebase, Apache-2.0; pinned CDN scripts with SRI | Downloaded by the browser; tests verify hashes |
| hls.js 1.5.17 | video-dev/hls.js, Apache-2.0 | Loaded on demand with pinned URL and SRI |
| Outfit and Playfair Display | Google Fonts, SIL Open Font License 1.1 | Remote font stylesheets; no local font binary in source package |
| Node development packages | See exact versions in package.json/pnpm-lock.yaml and package licenses | Development dependencies, not bundled wholesale into the website |
| Steam/game publisher media and trademarks | Respective publishers; service responses are not a rights grant | Not embedded as a redistribution library; review usage for a public demo |
| Wikipedia media | Per-image Wikimedia license and attribution requirements vary | Remote lookup only; verify each image's license before republishing promotional material |
| Imported/generated Signature artwork and booster wrappers | Instance-owned imports; provenance and derivative-rights review required | Database artwork, local design exports and reference attachments excluded from source package |
| favicon.png | Existing repository asset; original provenance not independently established | Included for build compatibility in local review package; release requires maintainer rights confirmation or replacement |

Primary license references: [Outfit OFL](https://github.com/google/fonts/blob/main/ofl/outfit/OFL.txt), [Playfair Display OFL](https://github.com/google/fonts/blob/main/ofl/playfairdisplay/OFL.txt), [Firebase JS SDK](https://github.com/firebase/firebase-js-sdk/blob/main/LICENSE), [hls.js](https://github.com/video-dev/hls.js/blob/master/LICENSE).

Do not treat source licensing as permission to sell or redistribute publisher images. The local source package is a review artifact; publication remains conditional on these rights decisions. The fictional emulator fixture references game names and remote placeholders without exporting player photos or production card art.
