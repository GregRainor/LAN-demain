# G2 complet — réalisation locale et migration à examiner

6 septembre 2026. Périmètre autorisé : réaliser tous les lots G2 du plan engineering (ENG-07 à ENG-11, ENG-13 à ENG-15) et leurs contrôles SEC applicables. Aucun push, publication de règles, changement de visibilité ni déploiement n'est inclus.

## Accès implémentés

Une transaction sur le petit domaine `lan/access` maintient les membres, rôles et invitations. Les rôles sont `member`, `mixologist`, `gamemaster`, `admin` ; `revoked` ne donne aucun accès. Une invitation aléatoire de 256 bits expire après sept jours, n'est utilisable qu'une fois et reste révocable. Seul son hash est conservé. Les changements de rôle et retraits préservent toujours au moins un admin, même en concurrence. Aucun premier connecté n'est promu automatiquement.

Toutes les règles de lecture et écriture existantes appliquent une condition d'appartenance supplémentaire ; leurs conditions métier restent conservées. Le UID personnel cesse de donner un privilège implicite. Le navigateur attend le résultat de l'adhésion avant d'abonner les vues privées et ferme la session applicative après révocation. Les commandes serveur vérifient elles aussi l'appartenance. Les anciens clients nécessitent une mise à jour après activation des règles.

## Protection de l'instance existante

Le script `scripts/plan-access-migration.js` prépare exclusivement un plan, depuis un export et une liste d'UID explicitement approuvés. Il ne contacte aucun serveur et n'applique rien. Il préserve tous les jeux, votes, utilisateurs, archives, points, cartes, bibliothèques et anciens rôles. Un nouvel appel est idempotent ; un utilisateur révoqué n'est pas réadmis. Aucun utilisateur découvert dans l'export n'est admis implicitement.

L'ordre de mise en service à valider sera : sauvegarde protégée et restauration témoin → revue de la liste → ajout du domaine d'accès avec contrôle du hash précédent → contrôle du compte admin → code compatible → règles d'appartenance → tests admin/membre/non-membre. Un échec avant la dernière étape laisse les anciennes règles en place. Le retour arrière conserve le domaine additif et restaure séparément code et règles antérieurs.

La réalisation locale reste séparée de cette mise en service. Les règles de production et la base réelle ne seront jamais modifiées par les tests.

## Preuves préparées

`node --test scripts/verify-access-migration.js` vérifie conservation, sélection explicite, rejeu, non-résurrection d'un accès retiré et refus d'un plan sans admin. La matrice SDK/REST, les invitations concurrentes, les parcours de compte PC/mobile et la conservation des souvenirs ont passé Firebase Emulator. Le [bilan complet](../../engineering/G2-2026-09-06.md) recense les autres lots G2, les preuves et les conditions de réception extérieure.

## Contrôles nécessitant un intervenant extérieur

L'installation par un tiers, la relecture éditoriale anglophone, l'essai sur téléphone physique, la revue sécurité indépendante et l'essai réel du canal privé de signalement ne peuvent pas être présentés comme réalisés par des tests locaux. Ils restent des critères de lancement, accompagnés de procédures et de preuves techniques préparées.
