# LAN OS — proposition Codex

## Ce que le code raconte aujourd’hui

LAN Demain n’est plus seulement un outil de vote. C’est désormais un système de soirée complet : vote, catalogue de jeux, agenda, présence, sondages, commandes groupées, kocktails, économie en złotych, boutique, défis, XP persistant, hauts faits, profils, TCG, échanges, Steam et historique.

La logique métier est déjà plutôt bien séparée : `core.js` concentre les calculs partagés, Firebase contient l’état temps réel, et les deux interfaces consomment les mêmes données. En revanche, la présentation est dupliquée : `desktop.html` + `newScript.js` + `style.css` d’un côté, `m.html` + `mobile.js` + `mobile.css` de l’autre.

Conséquence visible : chaque nouvelle fonction devient une destination de plus. Le téléphone possède 15 écrans et 6 onglets racine ; la vue LAN du bureau possède 10 sous-vues. La boutique mélange maintenant solde, booster, catalogue, validation MJ, création d’articles, hauts faits, titres, classement, registre et achats. Chaque élément est juste isolément, mais l’ensemble ne raconte plus une histoire claire.

## Proposition : un QG permanent

La navigation ne devrait plus être une photographie de la base de données. Elle doit correspondre aux intentions des joueurs :

| Espace | Question à laquelle il répond | Contenu regroupé |
|---|---|---|
| **Le QG** | Qu’est-ce qui compte maintenant ? | résumé contextuel, action principale, présence, alertes |
| **Jeux** | À quoi veut-on / peut-on jouer ? | vote, classement, fiches, bibliothèques communes |
| **Le Club** | Qu’ai-je accompli ? | défis, hauts faits, XP, titres, profils, classement |
| **Le Coffre** | Qu’est-ce que je possède ou dépense ? | boutique, boosters, collection, échanges, registre |
| **La Soirée** | Comment s’organise la LAN ? | programme, sondages, commandes, kocktails, notifications |

Les cinq espaces restent au même endroit dans toutes les phases. Seul **Le QG** change de priorité.

## Les quatre modes du même QG

| Phase réelle | Mission du QG | Action dominante | Ce qui passe au second plan |
|---|---|---|---|
| Aucune LAN | garder le lien entre les soirées | préparer une LAN / revoir la dernière | fonctions propres à une soirée |
| Votes ouverts | faire participer tout le monde | continuer son vote | activité sociale résumée |
| Votes clos | préparer sans ambiguïté | installer / confirmer / calendrier | résultats détaillés dans Jeux |
| LAN active | répondre à « maintenant, puis quoi ? » | action liée au moment présent | archives et administration |

La fin de LAN peut reprendre exactement ce shell avec un cinquième contenu de QG, « Le lendemain », sans ajouter une nouvelle architecture.

## Direction visuelle

Le noir reste la scène et le złoty reste l’accent économique. Le langage « palace noir et or » devient cependant plus vivant : grandes formes éditoriales, cartes souples, tickets physiques, grille tactique et une couleur d’état par phase.

- Hors LAN : lavande grisée — sommeil, mémoire.
- Votes : cyan électrique — choix, signal.
- Pré-LAN : orange — compte à rebours, préparation.
- En direct : vert acide — présence, activité.
- Złotych : jaune doré — monnaie uniquement, pour ne pas confondre phase et économie.

Les nombres, timers et statuts utilisent une monospace. Les titres utilisent une grotesque expressive. Cela conserve le côté premium, tout en assumant que LAN Demain est un jeu social.

## Règle anti-scroll

Chaque bloc du QG répond à une seule question et montre au maximum trois éléments. Les listes longues ne vivent pas sur l’accueil : elles s’ouvrent dans leur espace dédié. Sur ordinateur, le QG tient dans une grille de deux rangées à hauteur d’écran normale. Sur téléphone, l’action principale, la progression et le bloc de phase arrivent avant les contenus secondaires.

## Passage du prototype au produit

1. Créer une fonction de phase partagée dans `core.js` et supprimer les interprétations légèrement différentes entre mobile et desktop.
2. Introduire un modèle de navigation commun (`qg`, `games`, `club`, `vault`, `night`) consommé par les deux interfaces.
3. Construire d’abord le QG pour les quatre phases, en réutilisant les fonctions de rendu actuelles comme sources de données.
4. Migrer ensuite les écrans existants dans les cinq espaces, sans modifier le schéma Firebase.
5. Unifier enfin les tokens et composants visuels ; la fusion complète des deux couches JavaScript peut rester un chantier séparé.

Le prototype interactif est `codex-lan-os.html`. Les boutons de phase en haut permettent de comparer les quatre états avec exactement le même shell.
