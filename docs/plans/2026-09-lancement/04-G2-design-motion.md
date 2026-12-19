# G2 — finition visuelle et fluidité ciblée

> Mise à jour : direction validée puis implémentée localement sur `codex/g2-implementation`. Voir le [compte rendu et les vérifications G2](06-G2-implementation.md). Le texte ci-dessous conserve le cadrage et les décisions de conception.

6 septembre 2026 · **PLAN ET PROPOSITIONS UNIQUEMENT — aucun changement de l'application G2 implémenté.**

G0/G1 sont en production : commit applicatif cbd62d4, compte rendu df1fd22, règles publiées par Grégory. Le domaine public sert les ressources attendues ; les scénarios métier complets ont été testés sur Firebase local. Ce document cadre le lot design ENG-08 et les seules primitives ENG-07 nécessaires à sa réalisation. Les autres engagements du G2 global (sécurité, distribution, langues) gardent leur périmètre et leurs critères propres.

## Direction validée par Grégory

**Conserver LAN Demain, rendre chaque interaction plus nette.** Même noir et or, Playfair Display pour les titres, Outfit pour les interfaces, mêmes cartes et identité de collection. Reprendre les composants et quelques blocs à forte fréquentation. L'ancien concept « LAN OS » reste une exploration ; ce lot ne reprend pas son changement de vocabulaire ou ses cinq nouveaux espaces.

**Validé par Grégory :** **Signature affinée** pour la présentation + **Vivant** pour les interactions ordinaires. Réserver **Temps fort** à un booster, un haut fait ou un duel explicitement déclenché. La planche interactive permet de comparer ces trois intensités et cinq surfaces avec données fictives.

Maquette locale : [propositions interactives G2](../../../design/G2-propositions-2026-09-06.html). Les états, délais et récompenses affichés sont simulés ; aucun appel à Firebase, Steam ou à une commande réelle. Les valeurs numériques sont illustratives.

## Ce que les observations justifient

Les captures de référence viennent des parcours G1 avec données fictives. Leurs images et polices distantes sont neutralisées : elles servent à évaluer la structure, pas la qualité des illustrations. Deux constats supplémentaires ont été vérifiés directement sur les pages publiques de production le 6 septembre.

| Observation | Preuve actuelle | Proposition |
|---|---|---|
| Les fontes prévues ne se chargent pas sur PC | À 1024 px, document.fonts vide et aucune requête de police ; @import après :root dans style.css. Mobile charge Outfit et Playfair | Corriger le chargement des fontes existantes, vérifier les poids et conserver une pile de secours propre. Ne pas inventer une nouvelle identité typographique |
| Débordement bureau à 1024 px | Largeur du document 1100 px pour une fenêtre 1024 px ; min-width:1100px dans desktop-v2.css | Sidebar adaptée et colonnes qui se replient ; accès volontaire à l'autre interface, avec choix mémorisé et retour sûr |
| Les articles arrivent tard en boutique mobile | Niveau, solde, hauts faits puis duels avant le premier article dans la capture G1 | Solde compact + catalogue en premier ; XP/hauts faits restent au profil, duels et inventaire dans des sections identifiées |
| Les exercices précèdent les défis ordinaires | Écran Défis et audit initial | À relever / Mes demandes / À valider pour les admins ; exercices comme filtre ou famille facultative |
| Les confirmations se superposent | Capture Steam après plusieurs actions : quatre toasts couvrent une partie du téléphone | Succès à l'endroit de l'action, un toast de synthèse au besoin ; les erreurs utiles persistent près du contrôle |
| Les comptes Steam sont gérés dans la zone d'ajout sur PC | Contrôles Actualiser/Game Pass/Retirer sous « Ajouter une bibliothèque » | Résumé de synchronisation à proximité de la recherche ; « Gérer les comptes » explicite, distinct du formulaire d'ajout |
| La préparation fonctionne, mais les lignes sont hautes et hétérogènes | Dialogue G1, deux colonnes, bouton Modifier sur chaque ligne et grands selects | Ligne compacte mais tactile, édition à la demande, responsable aligné ; titre et fermeture toujours accessibles |
| Le bilan et la collection ont déjà une identité forte | Captures du bilan, sources des cérémonies/Signatures/échanges | Finition des espacements et commandes ; préserver leurs compositions, illustrations et moments de découverte |

## Trois traitements à comparer

| Traitement | Sensation et usage | Ce qui varie |
|---|---|---|
| **Sobre** | Très calme, lecture prioritaire | Accent doré contenu, survol léger, confirmation textuelle ; transitions 100–160 ms |
| **Vivant — recommandé** | Réactif et soigné, adapté à une LAN | Relief de 1–2 px sur une carte actionnable, bouton qui confirme sur place, transition de vue 180–240 ms, liste qui se réorganise en 220–300 ms |
| **Temps fort — ponctuel** | Plus ludique sur une action importante | Lueur unique et médaille/jeton bref, 450–650 ms ; aucune boucle décorative ajoutée au catalogue ou à la navigation |

Ce sont des propositions d'intensité pour la validation, pas trois thèmes à développer. Les préférences finales proposées sont Normal / Discret / Sans animation. La préférence système de mouvement réduit est prioritaire ; le son reste indépendant.

## Périmètre écran par écran

### 1. La soirée : rendre l'action du moment évidente

- Garder la page et la navigation existantes. Un premier bloc rassemble phase, information actuelle et action principale.
- Avant LAN : date et progression de préparation ; pendant les votes : reprendre son vote ; votes clos : préparer ma LAN ; pendant LAN : créneau courant et raccourci Relever un défi ; après LAN : revoir le bilan.
- Sous ce bloc : prochain rendez-vous et présence, puis le reste du contenu existant. Une information de programme n'est pas la preuve qu'un jeu a réellement été joué.
- Indicateur de statut lisible sans couleur seule, chiffres à largeur stable, aucune animation permanente pour un simple statut En cours.
- **Validation :** en cinq secondes, un joueur identifie la phase et l'action proposée ; cette action reste visible sans traverser plusieurs modules décoratifs.

### 2. Défis : trois intentions distinctes

- Onglets locaux À relever / Mes demandes ; À valider apparaît uniquement pour les rôles autorisés. Un compteur exprime le travail restant, pas une alerte générique.
- Une carte montre titre, contexte, récompense et action. Description complète et preuve dans la feuille existante. Pas d'invention de durée ou de difficulté si la donnée n'existe pas.
- L'envoi affiche Envoi… puis Demande envoyée après confirmation ; la demande reste retrouvable. Un refus propose une explication lisible et la voie de correction existante.
- Validation admin : la ligne confirme, puis sort de la file et les voisines se déplacent doucement. Aucun rechargement ni toast chez les utilisateurs sans rapport avec l'action.
- **Validation :** brouillon, focus et scroll survivent à une validation distante ; une opération n'anime qu'une fois ; l'accès admin reste protégé côté données.

### 3. Boutique : voir ce qu'on peut prendre

- En-tête compact avec solde et accès au registre ; les articles arrivent immédiatement, notamment au téléphone.
- Une carte utilise un prix bien lisible, une description courte, un stock si pertinent et un bouton constant en taille. Pas d'effets au survol sur un élément non cliquable.
- Achat : coût/quantité clairement visibles, état en cours puis confirmation locale et nouveau solde. Un échec conserve le solde et permet de relancer la même opération selon G1.
- Duels : onglet/section identifiable, panneau compact lorsqu'il est vide. Les outils MJ sont distincts du catalogue joueur.
- **Validation :** premier article accessible dans le premier écran utile à 390×844 ; l'achat reste utilisable au clavier et ne bouge pas sous le doigt ; nourriture/boissons restent gratuites.

### 4. Bibliothèques : gestion plus claire

- Recherche et filtres communs en premier. Résumé X comptes / dernière synchronisation, et accès Gérer les comptes distinct d'Ajouter.
- Ligne de compte : identité, nombre de jeux, date, Actualiser et Game Pass. Retirer est secondaire et conserve sa confirmation.
- Réutiliser le rafraîchissement G1 ; feedback local pendant l'attente, succès horodaté et erreur explicite avec données connues conservées.
- Réserver un emplacement stable aux visuels et aux résultats pour éviter que le chargement pousse le contenu.
- **Validation :** une requête API ne vide pas la vue et ne perd pas la recherche ; le joueur comprend si les données sont à jour, anciennes ou indisponibles.

### 5. Préparation, fenêtres et confirmations : la finition commune

- Même hiérarchie titre / contexte / contenu / action finale sur PC et mobile. Feuille mobile et dialogue PC gardent leur forme adaptée.
- Fermeture visible, Escape, retour du focus, zone sûre et clavier mobile pris en compte ; pas de geste obligatoire pour fermer.
- Checklist : coche et progression discrètes ; aucune ligne qui disparaît sous le doigt ; responsable et édition à la demande.
- Succès local prioritaire ; un toast global court si le résultat concerne plusieurs zones. Regrouper une rafale de succès sans masquer une erreur ou une action à réaliser. Messages accessibles et pas d'annonce à chaque frame.
- **Validation :** cinq actions rapides ne couvrent pas le dock ; la fermeture et l'action principale restent accessibles avec clavier ouvert et zoom.

### 6. Finitions transversales et surfaces à conserver

- Corriger fontes, contrastes réels, alignements, densité et rayons de chaque composant repris. Un seul bouton doré dominant par groupe ; actions secondaires plus calmes.
- Garder les illustrations de cartes, les Signatures, le plafond 236, l'atelier d'échange récent et la composition du bilan. Ajuster leurs contrôles et petits espaces seulement si un défaut observé le justifie.
- Vote, agenda, repas et sondages reçoivent les mêmes retours d'action et dialogues lorsque cela simplifie leur usage ; ils ne sont pas recomposés entièrement.
- Défis directement dans le dock mobile, Boutique accessible depuis le solde et Plus : la maquette intègre cette proposition après le retour de Grégory sur la difficulté d’accès sans les onglets du haut. Historique, admin, Miam et Sondages doivent rester faciles à retrouver.

## Grammaire d'animation proposée

| Déclencheur | Animation | Durée cible | Garde-fou |
|---|---|---:|---|
| Survol / pression | Contraste, translation 1–2 px / légère compression | 100–140 ms | Pas de modification de taille réelle, action immédiate |
| Changement volontaire de vue | Fondu + translation 6–8 px du contenu concerné | 180–240 ms | Navigation et focus indépendants de la fin de l'animation |
| Dialogue / feuille | Fond progressif + translation courte | 180–260 ms | Fermeture disponible immédiatement, annulation propre |
| Soumission / achat confirmé | Libellé stable, coche, reflet ponctuel selon intensité | 160–250 ms | Succès seulement après acquittement ; erreur sans débit fictif |
| Validation / liste modifiée | Mise en évidence locale puis mouvement des lignes concernées | 220–300 ms | Ne pas rejouer les entrées des cartes conservées |
| Progression / solde | Chiffres tabulaires, progression courte | 250–450 ms | Valeur finale immédiatement accessible ; pas de faux comptage initial |
| Booster / haut fait / duel important | Séquence existante affinée, effet d'accent unique | 450–650 ms pour le nouvel accent | Conserver l'expérience d'ouverture ; pouvoir passer/revoir, aucun rejeu automatique |
| Chargement | Indicateur stable si attente visible | Après environ 150 ms | Éviter le flash sur une réponse rapide, arrêter au résultat |

Privilégier transform/opacity. Remplacer les transition:all des composants repris par leurs propriétés utiles. Les animations décoratives hors écran s'arrêtent ; aucun nouvel effet infini. En mode réduit : résultat textuel immédiat, sans translation, rebond, rotation ou flash. Le mode Temps fort de la maquette ne s'applique pas automatiquement à toutes les actions du produit.

## Ordre de réalisation après choix

1. **Fondations visibles** : chargement des fontes, largeur 1024/pliable, tokens de rythme/motion, retours d'action et dialogues communs. Références PC/mobile avant/après, avec polices réelles.
2. **Écrans prioritaires** : Défis et Boutique, puis le premier bloc de La soirée. Valider une paire PC/mobile avant de généraliser les composants.
3. **Finitions des parcours** : bibliothèques, préparation, votes/agenda/repas/sondages via primitives réutilisées ; corrections ciblées de collection/bilan si nécessaires.
4. **Validation finale** : tailles, rôles, phases, chargement, erreurs, double action, connexions concurrentes ; revue visuelle et choix final d'intensité avant toute publication G2.

La réalisation reste dans une branche G2 distincte. Chaque lot doit pouvoir être relu et retiré sans toucher aux données, commandes ou snapshots G1. Aucune nouvelle librairie d'animation n'est nécessaire pour le périmètre proposé. Le découpage complet des fichiers métiers et la migration Firebase modulaire restent des lots d'engineering, pas un prétexte pour étendre le redesign.

## Conditions d'acceptation

- 320, 390, 768, 1024 et 1440 px ; portrait/paysage, zoom 200 %, clavier et préférence de mouvement réduit. Pas de débordement structurel ni de commande inaccessible.
- Polices prévues réellement chargées, contrastes mesurés sur les surfaces finales, corps de texte utiles de 14–16 px et cibles tactiles de 44 px.
- Pas de décalage du bouton pressé ; pas de perte de brouillon, scroll, focus ou panneau lors d'un événement Firebase ; aucune animation globale pour une action locale.
- Tester états loading/empty/error/success, profil Steam privé, absence d'illustration, faible réseau et seconde action rapide. Une erreur doit expliquer la prochaine action possible.
- Vérifier les phases préparation/votes/prêts/active/bilan, joueur/admin et preview admin. Les menus ne doivent pas devenir des impasses.
- Inspecter les frames sur au moins un vrai téléphone disponible avant de qualifier la fluidité mobile ; une capture headless ne prouve pas 60 fps sur Samsung Fold.
- Vérifier encore les scénarios G1 concernés : doubles validations, achats, échanges, sauvegarde du bilan et checklist. Les animations ne modifient pas les règles métier.

## État des choix après retour de Grégory

1. **Validé : Signature affinée + Vivant**, avec Temps fort réservé aux moments de jeu.
2. Valider l'ordre **Défis et Boutique → La soirée → finitions communes**.
3. **Maquette corrigée :** accès direct aux Défis dans le dock mobile. Vérifier le parcours sans les onglets de démonstration du haut.

Ces choix ne lancent pas de développement dans cette tâche. Le livrable est le présent plan et une maquette de discussion.


## Vérification de la maquette de discussion

25 combinaisons (cinq écrans à 320, 390, 768, 1024 et 1440 px) contrôlées dans Chromium sans débordement du document. Interactions de démonstration essayées : achat réussi/échoué sans faux débit, envoi/suivi/validation d’un défi, recherche et actualisation Steam, checklist, Escape/retour du focus et mouvement réduit. Captures PC/mobile examinées. Ces contrôles valident la maquette, pas une implémentation G2 dans l’application.


## Décisions après revue des maquettes

Grégory valide Signature affinée + Vivant, avec Temps fort pour les moments de jeu. Il signale une perte de repères pour accéder aux Défis au téléphone sans les onglets de démonstration du haut : le produit doit fonctionner sans ces onglets. La proposition mobile montre maintenant Défis directement dans le dock ; le solde ouvre Boutique et Plus garde un accès explicite. Avant toute implémentation, ajouter la revue de l’ouverture des boosters et des matières foil, dans [le complément TCG](05-G2-boosters-foil.md).
