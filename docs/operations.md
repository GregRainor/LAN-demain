# Upgrades, migration and recovery

## New empty instance

Use installation.md. Bootstrap is dry-run by default and refuses replacement. Select the project explicitly for every operator command. Record the source/build hash and rules version used.

## Existing instance — French operator procedure

Ne pas publier les nouvelles règles en premier. Préparer une sauvegarde protégée, vérifier sa restauration dans un projet isolé et examiner les membres autorisés. Les scripts suivants travaillent sur des fichiers locaux et ne contactent aucun serveur.

1. Exporter la base dans un emplacement privé hors dépôt. Préparer une liste explicite des UID et rôles approuvés ; aucun utilisateur découvert n’est admis automatiquement.
2. Préparer les fichiers avec les commandes ci-dessous. Examiner les hashes source, les ajouts access/historyIndex/schema et l’absence de changement des votes, points, cartes, noms et archives.
3. Geler les écritures pendant la mise en service. Vérifier le hash du snapshot courant avant d’appliquer seulement les chemins additifs examinés. Le snapshot complet produit sert à une restauration contrôlée ; ne pas l’importer sur une base vivante qui a reçu de nouvelles écritures.
4. Vérifier l’UID admin dans access/members, déployer le code compatible puis les règles. Mettre à jour les anciens clients. Vérifier admin/membre/non-membre, invitations et commandes dans une instance de staging dédiée.
5. Réouvrir uniquement après contrôle des données et des versions servies. La réalisation locale n’autorise ni n’effectue cette publication.

### Commandes de préparation locale (PowerShell)

Exemple de `approved-members.json` dans un dossier privé existant hors dépôt. Remplacer les UID par ceux explicitement approuvés ; vérifier aussi les anciens rôles repris dans le plan :

```json
{"adminUid":"UID_ADMIN_APPROUVE","memberUids":["UID_MEMBRE_APPROUVE"]}
```

Depuis le dépôt, avec un export Firebase contenant la racine `lan` :

```powershell
node scripts/plan-access-migration.js 'D:\LAN-private\protected-export.json' 'D:\LAN-private\approved-members.json' | Out-File -LiteralPath 'D:\LAN-private\access-plan.json' -Encoding utf8
node scripts/prepare-g2-migration.js 'D:\LAN-private\protected-export.json' 'D:\LAN-private\approved-members.json' 'D:\LAN-private\g2-prepared.json'
```

Le second outil refuse un fichier de sortie existant et écrit aussi `g2-prepared.json.plan.json`. Comparer les ajouts et hashes ; le plan contient des UID et reste privé. Ces commandes ne déploient rien. Les rôles existants des seuls UID approuvés sont repris ; vérifier que chaque rôle admin est voulu. L'application distante des chemins examinés exige le gel des écritures, un snapshot à jour et le contrôle de l'admin décrits ci-dessus.

## Rollback

Stop writes. Restore the previous code and rules as a matched pair after reviewing the original exposure. Keep additive access/historyIndex data unless a separately reviewed operation requires removing it. A database restore is distinct from a code rollback: restore to an empty isolated target first, verify counts/hashes and replay the latest private erasure registry with scripts/reapply-erasures.js before access reopens. Do not reimport an old snapshot over newer purchases or votes.

Keep protected backups outside the repository and source package. This release supplies preparation/replay tools but does not provision backup rotation, scheduled expiration or an alert service. Decide and test those operational controls for your hosting plan before G3. Do not publish an RPO/RTO unsupported by a restoration rehearsal.

## Security headers on non-Vercel hosting

`vercel.json` carries the CSP and the security headers, but only Vercel applies it. A deployment of the same `dist/` on Firebase Hosting — or any other static host — serves **no** Content-Security-Policy, no `X-Frame-Options`, no `nosniff`. The CSP is the second line of defence behind the HTML escaping, so its absence is a real regression, not a cosmetic one. If you deploy through Firebase Hosting, reproduce the headers, for example:

```json
{
  "database": { "rules": "database.rules.json" },
  "hosting": {
    "public": "dist",
    "ignore": ["firebase.json", "**/.*", "**/node_modules/**"],
    "headers": [
      { "source": "/(.*)", "headers": [
        { "key": "Content-Security-Policy", "value": "<same value as vercel.json>" },
        { "key": "X-Frame-Options", "value": "DENY" },
        { "key": "X-Content-Type-Options", "value": "nosniff" },
        { "key": "Referrer-Policy", "value": "strict-origin-when-cross-origin" },
        { "key": "Permissions-Policy", "value": "camera=(), microphone=(), geolocation=(), payment=(), usb=()" },
        { "key": "Cross-Origin-Opener-Policy", "value": "same-origin" },
        { "key": "Strict-Transport-Security", "value": "max-age=63072000; includeSubDomains" }
      ]}
    ]
  }
}
```

Keep that CSP and the one in `vercel.json` in sync: same policy, same build. After any deployment, check the served headers with `curl -I` on the public URL before announcing the instance.

## External launch evidence still required

- An independent person starts from the packaged source, uses their own Firebase/hosting project, configures without code edits and completes a fictional evening.
- Production Google OAuth and Firebase transport work with the served CSP and exact authorised domain.
- Physical modest phone and foldable, FR/EN, keyboard/zoom and cold-loading checks; laboratory Chromium figures are not field INP.
- Native English editorial review, independent security review, media rights decision, tested private reporting and branch protection.

Record operator, date, exact version, outcome and any corrective action. These are explicit external checks, not assertions that local automation completed them.
