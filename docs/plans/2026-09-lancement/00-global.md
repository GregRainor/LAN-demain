# LAN Demain — plan global de préparation et de lancement

**Mise à jour du 6 septembre 2026 :** G0/G1 publiés sur main et Vercel Production (code cbd62d4, compte rendu df1fd22), règles Firebase déclarées publiées par Grégory. Tous les lots de développement G2 sont maintenant implémentés et vérifiés localement sur `codex/g2-implementation` : [bilan G2 et preuves](../../engineering/G2-2026-09-06.md). Ils ne sont pas publiés. La réception G2 reste conditionnée aux vérifications extérieures nommées dans ce bilan.

**Décision du 6 septembre 2026 :** le redesign PC/mobile et les animations du lot ENG-08 sont obligatoires en G2, avant toute ouverture à des groupes extérieurs. G1 stabilise le fonctionnement ; il ne livre pas encore cette refonte visuelle. La démonstration et les captures de lancement utiliseront le produit final après validation visuelle, tactile, clavier et mouvement réduit.

6 septembre 2026 · Version de travail 1 · Référence technique examinée : `19da535`.

**Statut : G0 clôturé ; socle testé, vrai export restauré et règles fournies comparées.** Le [compte rendu G0](../../engineering/G0-2026-09-06.md) précise les résultats, limites et étapes de reprise. Le nettoyage ciblé des artifacts temporaires est effectué ; Les lots ENG-02 à ENG-06 de G1 sont implémentés et vérifiés localement ([preuves et procédure](../../engineering/G1-2026-09-06.md)) ; staging et mise en service restent ouverts. Les autres corrections, contrôles, campagnes et contenus décrits ici restent des actions prévues. Ce dossier ne constitue ni une attestation de sécurité ni une autorisation de publication. Les documents sont destinés au pilotage interne ; leur inclusion dans un futur dépôt public sera relue.

## 1. Ambition et cadre

Construire le QG des groupes d’amis qui organisent des LAN récurrentes : préparer, animer les temps creux, puis conserver leurs souvenirs et leurs traditions. Le premier objectif reste que la prochaine LAN se passe mieux. L’objectif économique est de financer durablement les outils IA du créateur, puis éventuellement un complément de revenu, avec un service gratuit financé par dons.

La première preuve de valeur sera qu’un groupe extérieur utilise le produit et revient organiser une deuxième soirée. Le lancement sera progressif : démonstration fictive, pilotes limités, puis ouverture choisie. Une réponse tiède constitue une information sur le produit ou sa présentation, pas un jugement sur son créateur.

Décisions acquises :

- Fonctionnalités gratuites et dons volontaires au lancement ; pas de prix obligatoire par LAN, de publicité ni d’achat de monnaie ou de boosters avec de l’argent réel.
- Souvenirs et données des groupes privés ; consultation et export sans rançon. Une archive durable ne signifie pas une promesse de stockage infini gratuit, notamment pour la vidéo.
- Dépôt open source soigné, licence Apache-2.0 actuellement présente, installation documentée et configuration indépendante de l’instance personnelle.
- Priorité de diffusion anglophone avec tests auprès de groupes aux États-Unis ; français conservé. La contribution financière des utilisateurs américains reste une hypothèse, pas un acquis.
- Découverte par moteurs et agents grâce à des pages utiles, une démonstration et une documentation lisibles. Aucun contenu caché visant à détourner les instructions d’un agent.
- Préservation de l’identité noir et or, des deux interfaces et de leurs possibilités fonctionnelles ; amélioration de la hiérarchie et du motion design.

## 2. Les quatre plans et leurs responsabilités

| Document | Question traitée | Livrable de réalisation attendu |
|---|---|---|
| [Plan global](00-global.md) | Dans quel ordre avancer et à quelles conditions ouvrir ? | Jalons, périmètre et arbitrages communs |
| [Engineering](01-engineering.md) | Comment fiabiliser, simplifier et finaliser le produit ? | Modifications testées, migrations, installation et versions |
| [Sécurité](02-securite.md) | Quels risques fermer et quelles preuves conserver ? | Contrôles vérifiés, registre de risques et dossier de lancement |
| [Business et communauté](03-business-communaute.md) | Comment trouver des groupes, présenter le produit et financer sa continuité ? | Pilotes, vidéo, pages publiques, dons et suivi de réutilisation |

Les identifiants ENG, SEC et BIZ des plans spécialisés constituent le backlog initial. Ils évitent de transformer le même contrôle ou la même migration en plusieurs travaux facturés séparément. Une action n’est terminée que lorsque son critère d’acceptation est satisfait et sa preuve liée à une version.

Grégory décide du périmètre, des dépenses, du risque accepté et des publications. Codex prépare les modifications, tests, documents, démonstrations et campagnes pour revue. Les pilotes donnent un retour d’usage. Une revue sécurité indépendante, lorsqu’elle est mobilisée, challenge les preuves ; les revues de plusieurs agents du même outil ne remplacent pas une assurance indépendante.

## 3. Trajectoire et conditions de passage

```mermaid
flowchart LR
    G0["G0 · État initial et préservation"] --> G1["G1 · LAN privée fiabilisée"]
    G1 --> G2["G2 · Version distribuable"]
    G2 --> G3["G3 · Pilotes extérieurs isolés"]
    G3 --> G4["G4 · Ouverture progressive"]
```

| Jalon | Contenu indispensable | Preuve attendue avant passage |
|---|---|---|
| **G0 — État initial** | Inventaire des données et versions, sauvegarde restaurable, risques initiaux, mesures de rendu, environnement de test sans données des amis | Résultats de référence et restauration de test ; aucune confusion entre règles locales et publiées |
| **G1 — Utilisation privée fiable** | Bibliothèque vide corrigée ; build non destructif ; validation unique ; rendu ciblé ; sessions nettoyées ; bilan durable et checklist minimale | Parcours PC/téléphone ; deux validations simultanées ; saisie/scroll conservés ; bilan intact après nouvelle LAN |
| **G2 — Version distribuable** | Configuration indépendante, README EN/FR, installation vierge avec son propre Firebase et accès contrôlés, CI, versions/migrations, démonstration fictive, contrôle du contenu du dépôt | Un tiers installe et restaure sans accès à la base du créateur ; revue secrets/historique/visuels ; contrôles sécurité du périmètre publié satisfaits |
| **G3 — Pilotes extérieurs** | 5 groupes initiaux, extension possible à 10 ; instances séparées ; accès sur invitation ; retour d’usage ; soutien volontaire facultatif | Non-membre refusé même connecté avec Google ; support praticable ; premiers vrais parcours observés ; risques suivis |
| **G4 — Ouverture progressive** | Code et service présentés publiquement selon leur périmètre ; vidéo ; pages utiles ; dons ; capacité de support et suivi des coûts | Aucun risque critique/élevé connu non traité sur le périmètre exposé ; restauration et réponse incident exercées ; décision explicite du créateur |

**G2 ne publie rien automatiquement.** La publication du dépôt peut intervenir après G2 sans ouvrir les données ou l’inscription au service personnel. La diffusion d’une vidéo publique peut attendre G3 pour montrer une expérience réellement validée.

**Instances séparées ne signifie pas accès libre à tout compte Google.** L’appartenance, les invitations et les rôles restent obligatoires dès G3. Si plusieurs groupes partagent une même base, le passage exige en plus des tests explicites d’isolation de toutes les lectures, écritures, exports, notifications et commandes API. Tant que cette preuve manque, le pilote conserve des instances séparées.

Les petits groupes pilotes peuvent être contactés après validation des messages par Grégory. Aucun message extérieur, achat, push, changement de visibilité du dépôt ou déploiement n’est effectué par la rédaction de ces plans.

## 4. Périmètre complet et phasage

| Besoin accepté | Première livraison | Extension prévue |
|---|---|---|
| Rafraîchissement des défis | Domaines de données, invalidation groupée, DOM conservé par ID | Abonnements plus fins, agrégats mémorisés, historiques paginés |
| Intégrité métier | Validation unique, montant de récompense vérifié, reçus cohérents | Concurrence achats/stock/duels/échanges et commandes sensibles consolidées |
| Simplification du code | Extraire commandes, données et vues progressivement en JavaScript | Chargement différé et SDK modulaire, selon mesures |
| Cycle de LAN | État partagé, transitions explicites et archive versionnée | Modèles réutilisables et données organisées par LAN |
| Checklist pré-LAN | Après clôture des votes : jeux prêts, matériel personnel, besoins collectifs attribuables | Modèles et préparatifs réutilisables ; l’admin peut lancer malgré des cases incomplètes |
| Souvenirs | Bilan complet, participants par UID, classements et ex æquo, cartes | Anecdotes puis médias avec quotas, provenance et droits clarifiés |
| Ergonomie | Accueil utile selon phase, Défis accessibles, Boutique compacte, outils admin regroupés | Tests de navigation avec les groupes, formats intermédiaires et pliables |
| Motion | Primitives communes, retour local sur action, compteurs/listes stables | Cérémonies plus travaillées ; effets réservés aux moments significatifs |
| Défis | Catalogue lisible, mes demandes, file admin, créations libres conservées | Défis liés au jeu en cours et un premier objectif collectif |
| Préparation suivante | Reprise de modèles choisis et bibliothèques avec date de synchronisation | Copie guidée d’une LAN passée sans effacer les données durables |
| Affichage commun | À préparer après stabilisation du tableau de bord | Mode TV lisible, autorisé, sans commandes admin ni données privées superflues |
| Internationalisation | EN/FR, dates/fuseaux, textes du système séparés du contenu des joueurs | Autres langues selon contributions réelles |
| Open source | Licence et visuels inventoriés, config propre, docs et CI | Contributions guidées, versions maintenues et guide de migration |
| Installation autonome | Instance et projet Firebase propres à l’organisateur | Backend entièrement autonome : étude séparée, pas prérequis au pilote |
| Dons | Lien facultatif, montants libres, coûts expliqués honnêtement | Récurrence facultative si demandée ; aucune promesse de revenu |
| Découverte IA | Pages indexables, cas d’usage et démonstration | API pour préparer des brouillons à la demande ; aucune promesse de recommandations |
| Vidéo motion design | Scénario 45–60 s, EN puis FR, données fictives et produit stabilisé | Déclinaisons verticale et courte ; sous-titres/transcription |

Les contrôles de sécurité accompagnent chaque ligne. Ils ne sont pas reportés dans une dernière semaine d’audit.

## 5. Invariants qui protègent le produit

- Aucune donnée de la LAN actuelle supprimée au nom du refactoring. Migration testée, sauvegarde et stratégie de reprise avant toute transformation sensible.
- Les gains et défis appartiennent au bénéficiaire ; le validateur est un acteur d’audit. Les classements incluent tous les joueurs concernés et préservent les égalités.
- Le plafond TCG de 236 cartes reste applicable. Une Signature coexiste avec sa version normale/Showcase. Provenance et archives restent compatibles.
- La nourriture et les boissons restent gratuites. Les points représentent l’économie ludique, indépendante des dons réels.
- L’admin peut préparer les écrans sans falsifier la phase de la LAN ni déverrouiller les joueurs.
- Focus, brouillons, scroll, retour navigateur et commandes de fermeture survivent aux mises à jour distantes. Les animations se réduisent selon préférence ; son et mouvement sont indépendants.
- Le contrat de navigation existant sera révisé explicitement lors des choix nouveaux. Un éventuel choix de vue ne doit jamais enfermer un téléphone dans une interface inutilisable.

## 6. Capacité, budget et soutenabilité

Les fourchettes spécialisées sont en jours-personne concentrés de réalisation et de vérification. Elles ne se transforment pas directement en délai calendaire : la capacité hebdomadaire du créateur n’est pas encore fixée. Le chiffrage d’audit de 18–32 jours couvrait surtout l’évolution de l’application ; l’ouverture, l’installation autonome, les preuves sécurité, l’internationalisation et la vidéo élargissent le périmètre.

Enveloppes indicatives de la réalisation complète, à recalibrer après le premier lot :

| Travail | Effort proposé | Lecture |
|---|---:|---|
| Engineering G0–G1, ENG-01 à ENG-06 | 14–24 JP | Fiabilisation et cycle privé, checklist comprise |
| Engineering additionnel G2–G3 | 23–42 JP | Finalisation, distribution, contrôles techniques et pilotes |
| Sécurité additionnelle | 3–6 JP | Cadrage, procédures, preuves et revue hors réalisation ENG |
| Business initial, BIZ-01 à BIZ-08 | 9,5–17,5 JP | Contenus, préparation des pilotes et vidéo ; support récurrent exclu |

L’ensemble représente environ **50–90 JP avant réserve**, si tout ce périmètre est réalisé. C’est un ordre de grandeur incertain, pas un délai annoncé : le rythme avec assistance IA et les reprises de tests seront mesurés sur les premiers lots. Le calendrier des entretiens, de la revue indépendante et des LAN pilotes ajoute des attentes. Le service partagé, les uploads et le backend sans Firebase restent hors de cette enveloppe. La première tranche est ENG-01/02 ; les interviews de découverte peuvent se préparer en parallèle.

Pour sélectionner le prochain jalon et éviter les doubles comptes :

1. Retenir les éléments ENG nécessaires au prochain jalon.
2. Ajouter uniquement le contrôle ou la revue SEC non déjà compris dans leur réalisation.
3. Ajouter les livrables BIZ réellement requis à ce jalon, dont la vidéo lorsqu’elle sera produite.
4. Prévoir une réserve proposée de 25 % pour retours, bugs et inconnues ; recalibrer après G0/G1.
5. Estimer la date seulement lorsque la capacité disponible est connue.

La version publiable minimale doit être séparée du backlog d’enrichissements. Backend sans Firebase, intégration agent avancée, grand catalogue de défis collectifs et stockage vidéo ne doivent pas retarder une version simple et sûre.

Le budget financier de départ est le coût constaté par le créateur, actuellement nul pour l’hébergement, auquel s’ajoutent les outils qu’il paie réellement. Un passage à davantage d’utilisateurs peut modifier ce coût. Seuils d’alerte et quotas précèdent cette ouverture. Aucun abonnement payant ni infrastructure supplémentaire n’est engagé par ce plan.

## 7. Pilotage simple

Une courte revue à chaque lot suffit : ce qui est livré, la preuve qui le démontre, le risque restant, l’effort consommé et la prochaine décision. Une file active courte évite d’ouvrir simultanément économie, archives, traduction et design.

| Signal | Mesure proposée | Interprétation |
|---|---|---|
| Fiabilité | Parcours métier réussis et erreurs reproductibles | Une régression bloque la feature concernée, pas toutes les améliorations indépendantes |
| Fluidité | Mutations inutiles, temps de rendu, longues tâches et essais sur vrai téléphone | Les mesures synthétiques servent à comparer des versions, pas à attester la production |
| Sécurité | Risques ouverts, tests négatifs, version des règles, restauration et exercices | Une absence de rapport de bug n’est pas une preuve de sécurité |
| Usage | Groupes ayant préparé puis terminé une vraie LAN | Plus significatif que visites ou inscriptions |
| Retour | Deuxième LAN lorsque l’occasion se présente, fenêtres adaptées aux soirées rares | Pas de conclusion de churn après une semaine sans LAN |
| Soutien | Dons encaissés nets de frais, contributeurs récurrents, coûts et temps de support | Les vues IA, étoiles GitHub et promesses de dons ne sont pas du revenu |

Les objectifs chiffrés du plan business sont des hypothèses de test. Le niveau de revenu recherché doit se baser sur la facture IA réelle du créateur, pas sur une somme arbitraire à faire promettre au produit.

## 8. Sécurité et crédibilité professionnelle

Le dossier de réalisation doit pouvoir expliquer : quelles données sont protégées, contre quels acteurs, par quels contrôles, à quelle version et avec quelles limites. Il comprend un registre de risques, les décisions de traitement, les preuves de test, les procédures de restauration et les actions en cas d’incident.

Le titre personnel ISO 27001 Lead Implementer / Information Security Officer ne constitue pas une certification du service. Les formulations publiques doivent décrire les pratiques et le périmètre vérifié. Les secrets, coordonnées des amis, détails d’incidents actifs et constats exploitables non corrigés restent dans des supports privés adaptés ; une politique publique de signalement est prévue séparément.

## 9. Première tranche prête à être lancée

1. Identifier la version applicative, les règles réellement publiées et les données à préserver ; préparer sauvegarde/restauration dans un espace de test.
2. Installer les fixtures fictives et relever les métriques du cas validation de défi.
3. Corriger la boucle bibliothèque et rendre le build non destructif.
4. Définir le contrat idempotent de validation et les tests d’autorisation/concurrence avant sa modification.
5. Livrer le rendu ciblé des défis et compteurs sur PC/mobile, avec preuve de conservation du focus et du scroll.
6. Finaliser archive complète et checklist, puis faire une répétition privée du cycle complet.

La présentation publique, les dons et la vidéo se préparent en parallèle sur la base de fonctionnalités réellement disponibles. Aucune démonstration ne doit laisser croire qu’une sécurité, une fonctionnalité ou un niveau d’autonomie restant au plan est déjà livré.

