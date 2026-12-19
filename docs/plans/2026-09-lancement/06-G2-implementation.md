# G2 — implémentation locale

6 septembre 2026 · branche `codex/g2-implementation` · pas de publication.

La direction validée **Signature affinée + Vivant**, la déchirure A+C accélérée, le **Prisme irisé** et la **gravure sélective des Signature foil** sont intégrés aux interfaces réelles.

## Changements

- Présentation commune : polices Playfair Display / Outfit chargées correctement, fenêtres étroites et pliables, préférences Normal / Discret / Désactivé persistantes avec priorité système ; son indépendant. Changement volontaire d’interface, mémorisé, avec retour automatique.
- Défis : accès direct dans le dock mobile ; À relever / Mes demandes / À valider selon le rôle. Exercices et idées repliables, statuts des anciennes demandes visibles. Envoi avec attente, erreur locale et brouillon conservé ; file admin conservant ses lignes et déplacement local après acquittement.
- Boutique : solde compact, catalogue en premier, inventaire et duels distincts ; niveau et hauts faits déplacés vers Plus sur mobile. Bouton d’achat stable pendant la commande et retour local du résultat, sans solde fictif.
- Soirée : action principale dans le premier bloc, adaptée à la phase. Préparation accessible pendant la LAN, vote reprenable, créneau présenté comme prévu au programme, raccourci Défis immédiat.
- Steam : recherche avant gestion, résumé de synchronisation, Gérer les comptes distinct d’Ajouter. Retour local pour l’actualisation ; confirmation avant retrait mobile ; protection des jeux connus et de Game Pass conservée.
- Préparation et fenêtres : progression, responsables à la demande, champs nommés, Escape et retour du focus. Une rafale conserve au maximum un succès et une erreur, sans effacer l’erreur.
- TCG : moteur d’ouverture commun, déchirure pilotée, sept fragments et libération sur 400 ms ; cartes ordinaires 180 ms, accent rare 60 + 320 ms. Clavier Entrée/Espace, clic/tap sur la scène, bouton suivant, Tout révéler, inspection et fermeture immédiate. Sons carton pour les communes, accents courts pour les raretés, annulation des sons et timers obsolètes.
- Foil : Prisme irisé piloté par la lumière, cadre gravé et sceau des Signature foil, balayage unique et contrôle explicite en inspection. Défilement tactile prioritaire ; gyroscope volontaire, jamais demandé à l’ouverture.

Les graines, probabilités, pity, plafond 236, acquisition, propriété, provenance, coexistence Signature/base, commandes G1 et règles Firebase ne changent pas. Le contrôleur de cérémonie n’accède pas à Firebase : il présente le résultat déjà enregistré.

## Vérification

- Vérifications statiques PC, mobile, vote, hauts faits/archives, calendrier et prix : passent.
- Build : 9 tests passent, dont manifeste, ressources publiques explicites, préservation des sources et absence de données privées dans la distribution.
- Runtime : 10 tests passent.
- Les 7 programmes G1 ont passé : doubles validations, 20 répétitions de commandes, achats concurrents/stock/solde, duels, propriété exclusive, reprise de clôture, imports et actualisations Steam, sessions, brouillons et checklist partagée. Le dernier parcours checklist a été relancé après adaptation à l’action visible selon la phase.
- G2 navigateur : 30 combinaisons écran/largeur pour Défis, Boutique et Bibliothèques ; PC à 320/390/720/768/1024/1440, mobile à 320/390/768 et 844×390. Pas de débordement du document ou de la zone principale. 720 px couvre le repli correspondant à une fenêtre de 1440 px à 200 %, sans prétendre mesurer le zoom de l’interface du navigateur.
- Contrôles du booster, déchirure partielle, rafales, 14 cartes finales, inspection au clavier, Escape, mouvement réduit, préférences persistantes, indépendance du son, erreur d’achat sans débit, rafale de notifications : passent dans Chromium.
- Un vrai paquet de fixture a également été ouvert via le bouton Collection, enregistré sur Firebase local, révélé en 14 cartes puis fermé : le contenu enregistré reste identique, aucune erreur JavaScript.
- Contrastes des nouvelles surfaces pleines : texte 16,17:1 ; secondaire 8,36:1 ; onglet actif 9,42:1 ; erreur 11,16:1 ; succès 12,53:1. Ce relevé ne constitue pas un audit WCAG complet de toutes les surfaces historiques.

Captures et résultats locaux : `.local/g2/application/` ; détails G1 : `.local/g1/`.

La cadence sur un Samsung Fold physique et le comportement réel du gyroscope restent à observer sur cet appareil. Les tests Chromium et captures ne prouvent pas 60 fps sur téléphone.

## Essayer

`node scripts/run-emulators.js g2preview` démarre une version interactive sur localhost, avec connexion automatique à un compte fictif et cinq boosters de démonstration. L’adresse s’affiche dans le terminal et dans `.local/g2/preview.json`. Aucun accès aux données de production. La fermeture du processus arrête l’aperçu ; le relancer réinitialise seulement les fixtures des émulateurs locaux.

`node scripts/run-emulators.js g2` relance la vérification dédiée. Ne pas l’exécuter en même temps que l’aperçu : les deux utilisent les mêmes ports d’émulateurs.
