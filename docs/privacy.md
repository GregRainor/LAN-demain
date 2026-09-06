# Privacy and data controls

Each instance is operated by its own organiser. This notice describes implemented behavior; the operator must provide a contact and decide any additional retention policy before inviting members.

Members share display names/avatars, votes, presence, game libraries and evening activity with their group. Their notification inbox is private. Optional integrations send the requested game/query or Steam identifier to the relevant provider; they are disabled initially. Firebase Authentication and the hosting provider process connection/service data under their own terms. This application does not add an advertising tracker.

## Export, leave and erase

- Export my data downloads the account's related records locally. Admin group exports exclude private notification inboxes, access secrets and service journals. The application does not retain a generated export file; the downloaded copy belongs to its holder and needs private storage and disposal.
- Leave removes membership immediately. It keeps shared memories and the Firebase sign-in account; rejoining needs another invitation.
- Anonymise removes recorded names, avatars, contact fields, linked libraries, artwork uploaded by the account and authored free text while preserving shared numerical results. Membership and sign-in remain. Technical UIDs and card/operation IDs are retained because changing deterministic seed inputs would reroll cards. These are pseudonymous records, not guaranteed irreversible anonymity. Mentions written by other members may need manual correction by an organiser.
- Delete account adds membership revocation and deletion of this instance's Firebase Authentication account after data processing. It does not delete your Google account. The last admin must appoint another admin first.

Erasure is resumable. During processing, writes pause to prevent new data escaping the operation. If interrupted, use Resume the same request; an operator should diagnose a persistently failed job before reopening writes.

## Retention

Shared history and technical identifiers have no automatic expiration in this release: they remain until the operator removes the instance or applies a separately reviewed retention action. Private erasure tombstones remain for the life of potentially restorable backups; never discard them before those backups expire. They are not exposed in member exports.

Unused invitation tokens expire after seven days; old invitation records are pruned on subsequent invitation operations after 30 days. The access audit is bounded to 200 entries. API caches expire after five minutes and clear on sign-out in the browser; the server's quota record replaces the previous hourly bucket. No scheduled purge of an idle database is claimed.

This release does not provision automated backup expiration or provider-log deletion. The operator documents their backup/log retention and applies erasures to restored data before reopening access. Browser preferences remain locally until cleared. See the recovery procedure in operations.md.
