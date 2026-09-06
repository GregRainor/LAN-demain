# ADR G1 — commandes concurrentes et clôture reprenable

6 septembre 2026 · Décision implémentée localement ; déploiement non effectué.

## Problème

Une écriture multi-chemins est atomique, mais deux admins peuvent chacun créer un crédit sous une clé aléatoire. Un contrôle du stock ou du solde dans le navigateur peut aussi devenir faux avant la validation. La clôture ne doit pas effacer les journaux avant le snapshot ni perdre une récompense sous un `Promise.allSettled()` ignoré.

## Décision

Les défis gardent un contrat RTDB démontrable : devis de récompense à la demande, statut terminal, identifiants déterministes et validation croisée du statut, crédit et XP dans la même écriture. Les montants viennent de la version approuvée du défi ou de la banque officielle d’exercices. Un changement du devis après dépôt est refusé ; une correction financière passe par un ajustement autorisé avec motif et auteur.

Les achats, duels et échanges utilisent une fonction authentifiée. Les totaux et autorisations sont recalculés côté serveur ; chaque commande porte un identifiant d’opération et un fingerprint. Les écritures directes permettant de contourner ces contrats sont retirées des règles. Le journal et les effets d’une opération sont validés ensemble par transaction conditionnelle sur son domaine. Les préconditions utilisent les lectures et écritures REST avec ETags, conformément à la [documentation Firebase des requêtes conditionnelles](https://firebase.google.com/docs/database/rest/save-data#section-conditional-requests).

Le serveur vérifie le jeton ID avec le service Auth du projet, puis applique le rôle. Le compte de service signe l’accès REST ; il est exclusivement côté serveur. Références : [authentification REST](https://firebase.google.com/docs/database/rest/auth), [validation des données par les règles](https://firebase.google.com/docs/database/security/core-syntax#data_validation).

La clôture réserve la phase dans `settings`, fige les domaines concurrents, applique les récompenses avec clés stables, écrit le snapshot versionné puis annonce le bilan. Une relance reprend les étapes manquantes. L’initialisation suivante réserve un seul identifiant de LAN. Sa dernière écriture multi-chemins utilise délibérément le jeton du demandeur : les règles vérifient l’ancien round et la réservation, même si deux instances de fonction terminent en concurrence. Une écriture tardive ne peut pas effacer les votes du nouveau round. La réouverture suit également une réservation contrôlée et augmente la révision.

## Alternatives

- Tout laisser dans les clients : insuffisant pour garantir ensemble solde, stock et règlement de duel.
- Tout déplacer immédiatement en serveur : migration plus vaste que G1 ; les défis restent sur leur contrat atomique démontré dans les règles.
- Transaction sur la racine LAN : rejetée pour éviter que présence, votes et autres données sans rapport se retrouvent dans une même zone de contention.
- Verrou en mémoire du processus : insuffisant entre deux instances serverless ; les réservations sont persistées dans RTDB.

## Conséquences

Une variable serveur et une publication coordonnée des règles deviennent nécessaires. Sans credential, les commandes échouent explicitement. Les fonctions échouent aussi sur configuration d’émulateur hors du contexte de test strict ; le handler de production ne sélectionne jamais cet adaptateur.

Le coût de lecture des domaines entiers et le stockage des journaux restent un travail ENG-10. Cette décision ne remplace ni les invitations/appartenances ENG-13 ni les quotas SEC-04. Les snapshots restent protégés contre l’édition cliente ; l’opérateur privilégié et la suppression admin explicite d’une archive restent des frontières de confiance.

Les tests traversent les vraies règles Auth/RTDB de l’émulateur, et les boutons de l’interface traversent la fonction HTTP locale. La seconde preuve demandée sur staging reste ouverte. [Résultats et procédure](G1-2026-09-06.md).
