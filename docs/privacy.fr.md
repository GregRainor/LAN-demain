# Données personnelles et contrôles

Chaque instance appartient à son organisateur, qui doit fournir un contact et préciser ses durées de sauvegarde/journaux avant invitation. Cette notice décrit le fonctionnement livré.

Les membres partagent pseudos, avatars, votes, présence, bibliothèques et activité de soirée. Les notifications restent privées. Les intégrations facultatives transmettent la recherche ou l’identifiant Steam au fournisseur concerné ; elles sont initialement désactivées. Firebase Authentication et l’hébergeur traitent les données de connexion selon leurs conditions. L’application n’ajoute pas de traceur publicitaire.

- Exporter mes données télécharge les enregistrements liés au compte. L’export admin exclut les notifications privées et les journaux d’accès/service. Aucun fichier d’export n’est conservé par l’application ; protéger puis supprimer sa copie téléchargée relève de son détenteur.
- Quitter retire l’accès, en conservant souvenirs partagés et compte de connexion. Une nouvelle invitation est nécessaire pour revenir.
- Anonymiser retire noms, avatars, coordonnées, bibliothèques liées, illustrations importées par le compte et textes rédigés par le compte, en préservant résultats numériques et appartenance. Les UID et identifiants de cartes/opérations nécessaires aux tirages restent conservés : leur modification changerait les cartes. Il s’agit de pseudonymisation, sans garantie d’anonymat irréversible. Les mentions écrites par d’autres membres peuvent nécessiter une correction manuelle.
- Supprimer le compte ajoute le retrait d’accès et la suppression du compte Firebase de cette instance après traitement. Le compte Google reste intact. Le dernier admin doit d’abord en nommer un autre.

Une opération interrompue se reprend avec la même demande. Les écritures sont suspendues pendant le traitement pour empêcher l’arrivée de données échappant à l’effacement. Un échec durable nécessite un diagnostic avant réouverture.

## Conservation

Souvenirs et identifiants techniques n’expirent pas automatiquement dans cette version. L’organisateur les conserve jusqu’à suppression de l’instance ou action de conservation examinée séparément. Le registre privé d’effacement reste nécessaire tant qu’une sauvegarde antérieure peut être restaurée ; le réappliquer avant réouverture.

Les invitations expirent après sept jours ; leurs anciens enregistrements sont purgés lors d’opérations d’invitation ultérieures après 30 jours. L’audit d’accès est limité à 200 entrées. Les caches API expirent après cinq minutes et se vident à la déconnexion côté navigateur. Le quota serveur remplace le créneau horaire précédent. Aucune purge planifiée d’une base inactive n’est promise.

La version ne configure pas l’expiration automatique des sauvegardes ni des journaux fournisseurs. L’organisateur doit fixer ces durées. Les préférences navigateur restent locales jusqu’à effacement. Voir operations.md pour la restauration.
