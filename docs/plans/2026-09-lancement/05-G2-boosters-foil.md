# G2 — ouvertures de boosters et matières foil

> Mise à jour : direction validée puis implémentée localement sur `codex/g2-implementation`. Voir le [compte rendu et les vérifications G2](06-G2-implementation.md). Le texte ci-dessous conserve le cadrage et les décisions de conception.

6 septembre 2026 · **Propositions à essayer, aucune implémentation dans l’application.** Complément du [plan design G2](04-G2-design-motion.md).

Direction validée : Signature affinée + Vivant ; Temps fort réservé aux moments de jeu. La maquette précédente donne maintenant aux Défis une entrée directe dans le dock mobile, avec Boutique depuis le solde et Plus.

## Démonstration interactive

Ouvrir [le comparateur boosters et foil](../../../design/G2-boosters-foil-2026-09-06.html). Son désactivé au départ ; trois familles sonores disponibles. Les contrôles Ouverture / Foil / Choix restent en bas sur mobile. Le lien G2 du serveur local ouvre la maquette générale corrigée.

La démo illustre les choix visuels et leur rythme : l’emballage, les sons synthétiques et les masques géométriques sont provisoires. Les cartes de démonstration ne représentent pas la distribution réelle des raretés.

## Intention

Rendre le booster plus satisfaisant en travaillant **le geste, la résistance, le rythme, le son et la lumière**. Conserver les illustrations personnelles du paquet, les cartes existantes et le résultat déterminé par G1. La démonstration utilise des jeux et un contenu fixe fictif pour comparer les propositions : ce n'est pas un tirage ni une illustration des probabilités.

## Ce qui existe déjà

Le booster contient 14 cartes. Le code déchire le haut de l'emballage, attend 560 ms, révèle les cartes une à une, puis les étale et les range. Le demi-tour échange l'image après 170 ms ; le retour visuel peut durer jusqu'à 850 ms. Un toucher rapide peut interrompre le retour, ce qui privilégie la cadence mais réduit le sentiment de poids. Les raretés supérieures ajoutent sons, rayons, flash, secousse et toast. Les sons actuels sont entièrement synthétisés dans sound.js.

Le foil est actuellement un large dégradé rose/cyan/vert/or en color-dodge sur l'illustration, animé sur 4,5 s en boucle. Le pointeur ou l'inclinaison pilotent ensuite le reflet et la carte. La base technique est déjà interactive ; augmenter seulement la saturation ou les particules ne répondrait pas au besoin de matière.

Ces constats viennent du code PC/mobile actuel. La sensation « pas assez satisfaisante » est le retour de Grégory ; les explications perceptives ci-dessous sont des hypothèses à comparer avec les maquettes.

## Trois propositions d'ouverture

| Proposition | Expérience | Intérêt / compromis |
|---|---|---|
| **A — Déchirure tactile** | L'emballage se comprime sous le doigt, la couture progresse par crans, la bande cède avec un claquement ; la pile se libère et la première carte se pose | Meilleur lien entre geste et résultat. Glissement facultatif : bouton Ouvrir et clavier toujours disponibles |
| **B — Éventail sur la table** | La pile se distribue en cartes dos visible. On touche une carte pour la retourner, les révélées restent visibles et consultables | Plaisir de manipuler et de choisir l'ordre, bon aperçu du paquet. Plus d'éléments visibles sur petit écran ; la disposition doit rester tactile |
| **C — Montée en tension** | Les cartes ordinaires se posent vite ; avant une vraie rareté élevée, une très courte suspension, un son plus grave puis la carte vient au premier plan | Renforce le contraste entre trouvailles. La tension doit rester brève et passable, sans transformer chaque commune foil en fausse rareté |

**Recommandation : A pour l'ouverture physique + les accents de C pour les véritables moments rares.** B est une variante de consultation finale intéressante, pas nécessairement le mode par défaut. L'utilisateur pilote la cadence ; Tout révéler reste accessible, y compris sur téléphone.

### Une séquence recommandée

1. **Prise — environ 100 ms.** L'emballage se resserre légèrement, ombre et plis réagissent. Son de matière au premier geste si le son est actif.
2. **Déchirure — pilotée par le doigt.** Craquements espacés selon la distance parcourue ; seuil de libération clair. Relâcher avant le seuil revient sans consommer un autre paquet.
3. **Libération — 350–500 ms.** La bande se détache, la pile sort puis se pose. Claquement court et souffle, plutôt qu'une explosion uniforme.
4. **Cartes ordinaires — 180–250 ms.** Un frottement sec, une petite inertie et une pose. Les touches rapides sont prises en compte sans empiler des sons ou timers obsolètes.
5. **Rare / épique / Showcase / Signature — accent adapté.** Anticipation de 120–220 ms quand elle sert réellement la carte, accent de 450–700 ms au total. Une Signature peut garder un moment plus ample, toujours passable. Pas de toast au-dessus de l'illustration.
6. **Inspection.** Le reflet se révèle par un balayage unique ; le joueur peut incliner la carte, puis poursuivre. Une légère commune foil doit déjà donner plaisir sans prendre l'allure d'une Signature.
7. **Bilan.** Les 14 cartes restent inspectables, les nouvelles possessions et les doublons sont distingués correctement. Le rangement est bref ; son libellé ne doit pas faire croire que fermer avant ce geste détruirait les cartes.

## Trois propositions de matière foil

Les trois finitions sont montrées sur la même illustration, avec le même angle de lumière. Le comparateur ajoute une référence proche du traitement actuel. La palette de rareté et les chances de tirage ne changent pas.

| Matière | Traitement | Usage proposé |
|---|---|---|
| **F1 — Métal satiné** | Reflet blanc étroit, grain très fin et teinte métallique contenue ; l'image reste dominante | Alternative calme ou mode discret. Aspect moins arc-en-ciel, plus objet imprimé |
| **F2 — Prisme fin** | Diffraction colorée en bandes fines, dirigée par l'angle ; point spéculaire et zones mates préservent l'illustration | **Recommandé pour les cartes foil ordinaires.** Plus tangible qu'un grand voile coloré uniforme |
| **F3 — Gravure sélective** | Lumière concentrée sur le cadre, un sceau et quelques motifs en relief ; certaines zones de l'image restent mates | Accent haut de gamme pour les Signatures. Les vrais masques de personnages/motifs nécessiteront un travail sur les illustrations concernées |

**Recommandation : F2 comme finition foil principale, avec une retenue proche de F1 au repos ; F3 pour distinguer les Signatures sans recolorer toute l'image.** Ces noms décrivent des rendus visuels, pas de nouvelles variantes à collectionner ou une nouvelle économie.

### Le comportement compte autant que la texture

- **Au repos :** image lisible et signe matériel discret, sans boucle arc-en-ciel permanente sur toute la collection.
- **Au premier dévoilement :** un reflet parcourt une fois la surface, assez lentement pour comprendre qu'elle est foil.
- **Sous la souris :** le point lumineux et les bandes changent de position à des vitesses différentes ; inclinaison faible, retour amorti.
- **Sur téléphone :** glissement dans la fiche d'inspection ; le défilement de la grille reste prioritaire. Un bouton Balayer la lumière permet de voir l'effet sans geste caché. Le gyroscope reste facultatif, activé explicitement, avec repli tactile.
- **Lecture :** noms, raretés et badges restent hors du reflet intense ; aucune commune non foil ne reçoit par erreur le traitement des cartes brillantes.
- **Mouvement réduit :** vue statique à un angle flatteur, textes et boutons complets, aucune secousse, rotation ou flash.

## Sons proposés

Trois familles à comparer dans la maquette, activables volontairement : **Matière** (craquement, carton, claquement sec), **Arcade douce** (attaques courtes et notes liées aux révélations), **Cinématique courte** (grave contenu puis accent harmonique pour les vraies raretés). Recommandation : matière sur le paquet et les communes, accent musical seulement sur la découverte rare. La synthèse de la maquette donne le rythme ; un éventuel travail de samples de papier serait une étape distincte, avec droits d'utilisation vérifiés.

Son et mouvement restent indépendants. Le mute est disponible avant le premier son. Le changement de mode, Tout révéler, fermeture et passage en arrière-plan annulent les sons à venir. Pas d'empilement sonore sur les 14 cartes et pas de demande d'accès au gyroscope dès l'ouverture.

## Invariants de la future réalisation

- 14 cartes, mêmes résultats, raretés, règles de foil, pity et graines ; aucun nouveau tirage en changeant de mode, fermant ou rejouant la présentation.
- Vérifier l'enregistrement avant toute révélation présentée comme acquise. Reprendre le même paquet après un incident ; ne pas confondre animation et achat.
- Signature et Showcase/base coexistent ; conserver illustrations, propriété, provenance et limite 236 du set.
- Tout révéler, quitter, clavier et gestes ont un comportement cohérent. La sortie est toujours accessible ; annuler les effets ne supprime ni n'ajoute aucune carte.
- Aucun résultat exceptionnel suggéré avant d'avoir lu le vrai résultat. Ne pas afficher une information sensible de rareté sur un dos de carte censé la cacher.
- Effets actifs seulement sur la carte inspectée, surfaces voisines statiques. Tester les modes de fusion/transformations sur le vrai téléphone avant de promettre leur fluidité.

## Retour validé et révision 2

Grégory valide la déchirure contrôlée, avec davantage d’animations. Le suspense est accepté mais jugé trop lent. F3 est validé pour les Signatures et F2 pour les foils ; la matière doit encore être affinée à partir du rendu apprécié dans le comparateur et de la référence actuelle.

La maquette révisée combine A + C : plis sous le geste, bande détachée, sept fragments et sortie de trois dos en éventail sur 400 ms. Le suspense passe de 180 ms + 650 ms à 60 ms + 320 ms ; Carte suivante se réactive 120 ms après apparition, soit 180 ms au total. Un bouton permet de tester directement une épique fictive. Les effets décoratifs sont supprimés en mouvement réduit.

Le nouveau Prisme irisé reprend une diffraction colorée plus large proche de la référence, complétée par le reflet fin de F2. Le Prisme initial reste sélectionnable et la référence reste affichée pour comparaison. L’interprétation du rendu préféré est encore à confirmer ; cette variante est une proposition, pas une décision de matière finale.

## Décision avant implémentation

La direction A+C, F2 et F3 est validée. Affiner maintenant la matière exacte de F2, le niveau d’animation et le caractère sonore. Ensuite seulement : prototype intégré isolé, comparaison PC/mobile, vérification des reprises et résultats G1, puis validation de livraison. Cette tâche reste une proposition ; aucun code de production, règle Firebase ou tirage n'est modifié.
