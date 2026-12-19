# Plan sécurité — LAN Demain

6 septembre 2026 · Proposition interne · Référence source : `19da535`.

Ce plan accompagne [le plan global](00-global.md), [l’engineering](01-engineering.md) et [le lancement communautaire](03-business-communaute.md). Il prépare une ouverture progressive, sans attester aujourd’hui la sécurité de la production. Il est distinct de la future politique publique `SECURITY.md` : les résultats sensibles, contacts privés et détails d’incident resteront dans un espace à accès restreint.

## 1. Objectif, périmètre et preuve

Protéger les souvenirs privés, les comptes, l’intégrité des soirées et le budget de l’opérateur. La crédibilité professionnelle viendra de décisions documentées, de contrôles testés et de limites annoncées. Le titre d’ISO 27001 Lead Implementer du créateur ne certifie ni LAN Demain ni son hébergement. ISO/IEC 27001 porte sur un système de management ; ce projet peut en appliquer une démarche proportionnée de gestion des risques sans revendiquer une certification. [Présentation ISO](https://www.iso.org/standard/27001).

Base examinée : audit du 6 septembre, `database.rules.json`, `api/_guard.js`, six API, build, configuration Vercel, scripts de validation et documentation de sécurité. Lecture locale seulement pour ce plan : aucun test offensif, aucune écriture Firebase, aucun contrôle des droits cloud actuels. Les vérifications historiques ne valent pas preuve du déploiement courant.

État significatif : lectures largement ouvertes à `auth != null`, UID administrateur propre à l’instance dans les règles, permissions parent étendues, crédits de défis non idempotents, limites d’API en mémoire et build supprimant des fichiers sources. La documentation contient des garanties plus fortes que les contrôles observés ; elle doit être corrigée.

Référentiel pratique : sélectionner les exigences applicables d’[OWASP ASVS 5.0.0](https://owasp.org/www-project-application-security-verification-standard/) sur authentification, autorisation, validation, API et protection des données ; consigner exigence, implémentation, test et écart. Utiliser le [NIST SSDF 1.1](https://csrc.nist.gov/pubs/sp/800/218/final) pour structurer développement, protection du code et traitement des vulnérabilités. Aucune revendication de conformité complète à ces référentiels.

## 2. Frontières de confiance et responsabilités

| Acteur | Menaces à traiter |
|---|---|
| Visiteur ou agent automatisé extérieur | Lecture privée, invitations devinées, création massive, consommation d’API |
| Membre connecté | Accès à un autre groupe, modification d’autrui, récompenses falsifiées, spam |
| Maître du jeu | Dépassement du rôle, ajustements non traçables, validation concurrente |
| Administrateur de groupe | Erreur de reset, compte compromis, export excessif, accès hors groupe |
| Opérateur cloud / mainteneur | Accès privilégié aux données, fuite de secret, erreur de déploiement |
| Dépendance, contribution ou intégration compromise | Injection, exfiltration, code exécuté en CI ou dans le navigateur |

Le navigateur et ses paramètres sont non fiables. Firebase et les éventuelles commandes serveur appliquent les droits ; l’affichage des boutons n’en est pas la frontière. Les dons restent chez le prestataire de paiement, sans valeur échangeable avec les points du jeu.

**Décision proposée : premiers pilotes sur des projets Firebase indépendants**, avec identités, configuration et secrets distincts par instance. Une séparation par préfixe dans la même base n’est pas équivalente. Même isolée, chaque instance exige une liste de membres autorisés ; un compte Google quelconque ne doit pas pouvoir lire ses souvenirs.

Une offre partagée attendra un ADR comparant isolation logique et instances séparées, coût d’exploitation compris. Si retenu, `groupId` devra encadrer données, fichiers, caches, requêtes, invitations et tâches de fond ; aucun choix de groupe envoyé par le client ne suffira à autoriser un accès.

Grégory porte les risques et les décisions de lancement. Le mainteneur implémente et rassemble les preuves ; le responsable produit décide conservation et usages ; un pair indépendant relit les points critiques. Au début ces rôles peuvent se cumuler, mais une revue par un autre agent IA ne remplace pas une revue humaine indépendante.

## 3. Registre initial et traitements

Les niveaux sont une priorisation qualitative selon impact et exposition prévue, pas des scores CVSS. **Constat** signifie code/documentation observé ; **hypothèse** signifie scénario à vérifier. Les niveaux résiduels sont des cibles à réévaluer après tests. Chaque fiche suivra propriétaire, échéance, preuve, décision et date de réexamen.

### SEC-01 — Appartenance et isolation — critique avant ouverture

**Constat :** plusieurs collections autorisent la lecture à tout compte authentifié, sans appartenance au groupe. L’exposition effective actuelle n’a pas été testée ici. **Traitement :** refus par défaut ; adhésion explicite ; vérifier chaque lecture, écriture, export, notification et futur fichier. **Responsable :** mainteneur ; acceptation Grégory. **Preuve de sortie G3 :** un compte non invité est refusé ; un membre de A ne lit ni ne modifie B par SDK et REST ; ses caches ne conservent pas de contenu de B après changement de session. **Résiduel cible :** faible pour l’accès intergroupe ; les membres autorisés peuvent toujours copier ce qu’ils voient.

### SEC-02 — Invitations, sessions et rôles — élevé

**Hypothèse :** fuite d’invitation ou révocation incomplète. **Traitement :** jetons aléatoires non énumérables, durée proposée de sept jours, utilisation limitée, révocation, quota et journal ; aucune invitation dans les logs. Adhésion créée par une opération de confiance. Séparer administrateur, maître du jeu et membre ; retirer l’UID personnel du modèle distribuable. MFA sur GitHub, Vercel et Google Cloud ; récupération documentée. **Responsable :** mainteneur/opérateur. **G3 :** tests invitation expirée, réutilisée et révoquée, autopromotion, rôle retiré pendant une session PC/mobile. Viser refus au prochain accès serveur ; mesurer le délai réel, sans promettre l’effacement d’une copie déjà téléchargée. **Résiduel :** moyen, hameçonnage du compte. [Sessions Firebase](https://firebase.google.com/docs/auth/admin/manage-sessions).

### SEC-03 — Règles et intégrité des commandes — élevé

**Constats :** crédits de défis créés par `push()`, montants de claim insuffisamment liés au défi, écritures administrateur héritées au parent. **Traitement :** identifiant stable par opération, bénéficiaire et version de défi vérifiés, statut terminal protégé, crédits/XP cohérents ; corrections par ajustement explicite. Les achats doivent lier reçu et débit et protéger solde/stock en concurrence. Étendre aux échanges, mises, présence et récompenses, ainsi qu’aux transitions votes clôturés → checklist → LAN active : un membre ne change ni la phase ni les validations collectives sans permission.

**Responsable :** mainteneur, revue indépendante. **G1 :** deux admins, double clic, requête rejouée et reconnexion produisent un seul effet ; deux achats simultanés respectent solde et stock. Tester aussi accès direct et suppression parent. Décider par ADR si règles renforcées suffisent ou si une commande authentifiée serveur est nécessaire ; avec Admin SDK, réimplémenter les contrôles car les règles client ne protègent pas ces écritures privilégiées. **Résiduel :** moyen pour l’opérateur cloud de confiance. Les `.write` parent sont héritées ; `.validate` ne constitue pas une protection générale contre les suppressions. [Syntaxe Firebase](https://firebase.google.com/docs/database/security/core-syntax).

### SEC-04 — API, abus et budget — élevé

**Constat :** origine contrôlée mais falsifiable hors navigateur ; limite en mémoire par instance ; certaines API sans quota. **Traitement :** authentification et appartenance sur routes réservées, validation stricte, taille/durée maximales, cache borné, quotas partagés par utilisateur/groupe et plafond global. Tenir compte du NAT commun pendant une LAN. Les routes publiques de démonstration restent petites et indépendantes des intégrations coûteuses. App Check peut compléter, jamais remplacer les droits. **Responsable :** opérateur/mainteneur. **G3 :** simulation d’abus sur environnement dédié, coupure d’intégration vérifiée, absence de clé dans erreurs/logs. **Résiduel :** moyen, disponibilité et coûts résiduels ; alertes seules insuffisantes.

### SEC-05 — XSS, URLs et contenus — élevé

**Hypothèse :** contenu utilisateur ou tiers atteignant un contexte HTML/URL dangereux ; le nombre d’`innerHTML` n’est pas une preuve de faille. **Traitement :** cartographier entrées/sorties, texte par défaut, encodage contextuel, schémas URL autorisés ; resserrer CSP à partir des connexions nécessaires. Préférer des identifiants de jeu à une URL arbitraire côté serveur ; vérifier destinations, redirections et limites de réponse des proxies. **Responsable :** mainteneur. **G3 :** cas malveillants synthétiques sur notes, pseudos, défis, notifications, imports et résultats d’API, PC/mobile ; zéro exécution. **Résiduel :** moyen, dépendances et contenus futurs. [Prévention SSRF OWASP](https://cheatsheetseries.owasp.org/cheatsheets/Server_Side_Request_Forgery_Prevention_Cheat_Sheet.html).

### SEC-06 — Secrets, historique et paquet public — critique si secret actif

**Hypothèse :** données privées ou secret dans anciennes révisions, médias, captures ou artefacts. **Constat :** build destructif, configuration personnelle et documentation spécifique à l’instance. **Traitement :** scan de l’arbre et de toutes les références destinées à publication, puis revue manuelle ; clés Steam/ITAD, jetons, comptes de service, exports et logs inclus. Révoquer/renouveler tout secret exposé avant nettoyage. Produire `dist/` par liste autorisée, installation avec configuration factice. **Responsable :** opérateur/mainteneur. **G2 :** rapport expurgé et paquet reproductible sans données personnelles ; sources inchangées par build. **Résiduel :** faible après traitement, copies anciennes potentiellement persistantes. [Nettoyage GitHub](https://docs.github.com/en/authentication/keeping-your-account-and-data-secure/removing-sensitive-data-from-a-repository).

La configuration Firebase Web n’est pas un secret d’autorisation ; elle identifie le projet. Les secrets serveur le sont. Publier les règles est normal pour un projet ouvert : leur efficacité doit survivre à leur lecture. [Clés Firebase](https://firebase.google.com/docs/projects/api-keys).

### SEC-07 — Chaîne logicielle et contributions — élevé

**Constat :** pas de répertoire `.github` dans la copie examinée ; état des protections GitHub non vérifié. **Traitement :** dépendances/version Node verrouillées, inventaire incluant CDN, analyse de dépendances et secrets, tests en CI, permissions minimales, actions épinglées et revues de changements sensibles. Aucun secret de production dans l’exécution d’une PR extérieure ; previews sans données réelles. Contributions et code IA restent soumis aux mêmes exigences. **Responsable :** mainteneur/opérateur. **G2 :** PR de démonstration depuis un fork testée, build propre reproductible, version identifiable ; protection de branche vérifiée. **Résiduel :** moyen, fournisseur compromis. [Sécurité GitHub Actions](https://docs.github.com/en/actions/reference/security/secure-use).

### SEC-08 — Sauvegarde, migration et souvenirs — élevé

**Constat :** l’audit relève un bilan moins complet que les données supprimées au reset ; restauration non démontrée. **Traitement :** archive versionnée avant transition, copie protégée avant migration, reprise après interruption, validation des comptes et totaux. Sauvegarde séparée de l’instance, accès limité et rotation ; chiffrement selon la sensibilité et le support. Pour G0 local, un JSON privé hors Git convient : le chiffrement est facultatif. **Responsable :** opérateur/mainteneur. **G0 :** snapshot initial protégé puis restauré dans une instance isolée avec comparaison des données ; **G1 :** restauration après transformation chronométrée et bilan inchangé après nouvelle LAN ; **G3 :** répétition migration/retour arrière et sauvegardes automatisées vérifiées. **Résiduel :** moyen jusqu’à exercices récurrents ; restaurer n’annule pas une divulgation.

### SEC-09 — Vie privée, effacement et exports — élevé

**Hypothèse :** souvenirs rendus publics par défaut, conservation indéfinie sans choix, suppression partielle. **Traitement :** inventaire des données/finalités/destinataires, notices FR/EN, visibilité privée, export vérifié par propriétaire et groupe. Concevoir suppression du compte, départ du groupe et anonymisation des souvenirs partagés comme trois opérations distinctes. Les sauvegardes ont une expiration ; une restauration réapplique les demandes d’effacement enregistrées. **Responsable :** Grégory produit/opérateur. **G3 :** parcours export/suppression validé et durées affichées. **Résiduel :** moyen, copies des membres et prestataires. Les durées proposées ci-dessous nécessitent un examen du contexte juridique réel. [Guide CNIL](https://www.cnil.fr/fr/passer-laction/les-durees-de-conservation-des-donnees).

### SEC-10 — Médias, démonstration et agents — élevé si activés

**Hypothèse future :** image piégée, métadonnées révélatrices ou agent surautorisé. **Traitement :** première version souvenirs texte ; avant uploads, quotas, type vérifié, décodage/réencodage d’images, retrait des métadonnées, stockage privé et suppression. Vidéo motion uniquement avec données fictives et visuels autorisés. Pages agents/docs publiques séparées du produit privé ; `robots.txt` n’est pas une permission. Future API agent à scopes étroits, actions sensibles confirmables et révocables ; aucun accès aux souvenirs par simple découverte. **Responsable :** produit/mainteneur. **G2/G3 :** captures/démo expurgées ; uploads et API agent désactivés tant que leurs contrôles ne sont pas validés. **Résiduel :** faible sur périmètre désactivé, à réévaluer avant ajout.

### SEC-11 — Déploiement et dérive — élevé

**Hypothèse :** code récent avec règles anciennes, mauvais projet ou preview connectée à la production. **Traitement :** configurations dev/pilote/prod séparées, migrations compatibles, empreintes code/règles/config non secrète, procédure de retour arrière. **Responsable :** opérateur. **G1 puis chaque livraison :** publier et vérifier séparément les règles Firebase ; un déploiement Vercel ne suffit pas. Sondes authentifiées limitées sur comptes de test, comparaison des droits attendus et traces datées. **Résiduel :** faible après preuve ; un retour arrière du code peut être incompatible avec les données migrées.

### SEC-12 — Détection, signalement et réponse — élevé

**Hypothèse :** faille signalée ou anomalie ignorée faute de canal/processus. **Traitement :** politique publique courte, versions maintenues, signalement privé, runbook et journal de décisions. Supprimer les affirmations « triche impossible ». **Responsable :** Grégory, avec suppléant désigné si possible. **G2 :** canal réellement testé ; **G3 :** exercice fuite de clé + restauration + révocation. **Résiduel :** moyen, disponibilité bénévole limitée ; aucun engagement 24/7 implicite. [Signalement privé GitHub](https://docs.github.com/en/code-security/how-tos/report-and-fix-vulnerabilities/configure-vulnerability-reporting/configure-for-a-repository).

## 4. Recette, conservation et exploitation

La suite de référence utilisera l’émulateur RTDB avec données synthétiques et assertions **autorisé/refusé**, puis essais intégrés PC/mobile. Chaque chemin sensible couvre anonyme, non-membre connecté, membre A, membre B, GM et admin ; créations, modifications, suppressions, écritures multi-chemins et parent. Les six suites actuelles ne prouvent pas cette matrice. [Tests de règles Firebase](https://firebase.google.com/docs/rules/unit-tests).

Propositions opérationnelles à valider :

| Élément | Objectif initial | Preuve |
|---|---|---|
| Sauvegarde ordinaire | RPO 24 h ; RTO 4 h à partir de la prise en charge | Restauration datée ; intervalle réel mesuré |
| LAN active | RPO 1 h ; snapshot immédiat avant clôture/reset | Sauvegarde horaire vérifiée avant de promettre ce niveau |
| Copies | 7 quotidiennes et 4 hebdomadaires | Purge et contrôle d’accès vérifiés |
| Logs sécurité | 30 jours proposés, données minimales | Purge ; aucun jeton, invitation ou texte privé |
| Notifications techniques | Purge proposée après 30 jours | Vérification automatique |
| Souvenirs | Jusqu’au choix du groupe, revue après 24 mois d’inactivité | Avertissement/export avant toute suppression |

Ces cibles ne sont pas garanties aujourd’hui. L’hébergement gratuit peut limiter l’automatisation : documenter l’écart ou mettre en place un mécanisme compatible, sans prétendre qu’un export manuel satisfait un RPO horaire. Tester une restauration avant pilote, après changement majeur et trimestriellement.

Surveiller erreurs de commandes, refus anormaux, saturation, échecs de sauvegarde et consommation des fournisseurs. Fixer un budget mensuel accepté par Grégory, alertes à 50/80/100 % et coupe-circuit sur intégrations non essentielles. Les budgets Google Cloud alertent sans plafonner automatiquement les dépenses. Vérifier les plafonds réellement disponibles chez chaque fournisseur. [Budgets Google Cloud](https://docs.cloud.google.com/billing/docs/how-to/budgets).

Pour les dons, utiliser un lien vers le prestataire, sans stocker de carte ni importer par défaut l’identité des donateurs. Avant lancement international, faire déterminer les obligations réellement applicables à l’opérateur : vie privée, transferts, sous-traitants, mineurs et traitement des contributions. Le ciblage USA ou Royaume-Uni ne permet pas à lui seul de conclure à un régime précis. Le plan business porte cette vérification, sans qualifier les dons de défiscalisés ou sans obligations.

Incident : enregistrer les faits/versions, qualifier impact, contenir par route/rôle/clé, préserver les preuves minimales, corriger, restaurer si nécessaire, vérifier, informer les personnes concernées selon les obligations applicables, puis retour d’expérience. Proposer accusé de réception sous trois jours ouvrés ; pour exposition critique confirmée, priorité à la contention dès prise en connaissance et suspension de l’accueil. Prévenir les utilisateurs des versions affectées, sans publier les données exploitées ni promettre une prime.

## 5. Conditions de passage et charge

| Jalon global | Preuves sécurité exigées |
|---|---|
| G0 — Baseline | Inventaire, registre, snapshot protégé et restauration initiale, environnement de test isolé |
| G1 — Privé fiabilisé | SEC-03/08/11 validés ; concurrence, archive et restauration ; aucune nouvelle perte |
| G2 — Code publiable | SEC-06/07/10/12 ; contrôles SEC-01/02/04/05/09 applicables à la distribution testés ; secrets/historique/visuels examinés ; installation vierge ; limites publiées |
| G3 — Pilotes externes | SEC-01/02/04/05/09 ; invitations et membership ; instances indépendantes ; recette rôles et revue indépendante |
| G4 — Ouverture progressive | Retour des pilotes, budgets et support soutenables ; hébergement partagé seulement après isolation prouvée |

À chaque passage : aucun risque critique ouvert dans le périmètre activé ; un risque élevé bloque sauf suppression de la fonctionnalité exposante ou réduction démontrée. Toute acceptation résiduelle est datée, motivée, limitée dans le temps et portée par Grégory. Un pilote fermé n’excuse pas une lecture des souvenirs par un non-membre.

Prévoir **3 à 6 jours de travail additionnel de cadrage, preuves, procédures et revue**, hors corrections techniques déjà comptées dans l’engineering. Cette enveloppe n’est pas à additionner aux tickets tests/build/commandes/isolation : ils sont communs. La disponibilité du pair indépendant et une éventuelle prestation externe sont à confirmer. L’hébergement partagé et les uploads restent des lots séparés à réestimer.

Correspondance de réalisation : SEC-01/02 → ENG-13 ; SEC-03 → ENG-04/05 ; SEC-04 → ENG-10 ; SEC-05 → ENG-15 ; SEC-06/07 → ENG-01/11 ; SEC-08/11 → ENG-01/05/12 ; SEC-09 → ENG-14/12. SEC-10 et SEC-12 combinent revue, contenu et exploitation avec BIZ-02/07. Les contrôles du périmètre distribué doivent être satisfaits à G2, puis revalidés dans la configuration effective de chaque pilote à G3.

Livrables : registre des risques maintenu, ADR de confiance, matrice rôles/tests, rapports CI expurgés, preuve de restauration, manifeste de livraison, politique publique de signalement et runbook privé. Le dossier de lancement ne devient une preuve qu’à mesure que ses critères sont effectivement remplis.

