# LAN Demain — business, communauté et découverte

6 septembre 2026 · Plan de travail interne · Propositions à exécuter progressivement.

**Objectif : donner une maison aux souvenirs d'un groupe de joueurs et vérifier si son soutien volontaire peut financer durablement les outils du projet, dont l'abonnement IA du créateur.** Un revenu supplémentaire serait bienvenu ; aucun montant ni délai de revenu n'est promis.

Ce document complète le [plan global](00-global.md), le [plan engineering](01-engineering.md) et le [plan sécurité](02-securite.md). Les références aux jalons G0–G4 désignent leurs conditions de passage, pas des dates de publication. Le présent travail ne publie rien et ne crée aucun compte.

## 1. Une ambition compatible avec le plaisir de créer

Lancer ne nécessite pas de convaincre Internet entier. La première marche est de rendre service à cinq groupes extérieurs, puis d'apprendre si certains veulent revenir. Un retour mitigé peut signaler un onboarding difficile, une mauvaise cible ou un besoin occasionnel ; il ne constitue pas un jugement sur la valeur du créateur.

LAN Demain peut être reproduit avec des outils IA. Sa valeur pratique reste une expérience cohérente et entretenue : préparer une soirée, occuper un moment creux avec un défi, puis retrouver les anecdotes lors de la suivante. Les private jokes et traditions appartiennent aux amis. Leur export et leur conservation restent accessibles gratuitement.

Le modèle retenu est un service hébergé gratuit, un code ouvert et des dons sans contrepartie obligatoire. Aucun paywall, affichage publicitaire, paiement pour des cartes ou avantage compétitif. Les points ludiques restent séparés de l'argent réel. Une installation autonome doit fonctionner sans dépendre de l'instance ou du compte du créateur.

## 2. BIZ-01 — Valider la cible et la promesse

**Priorité P0 · 1–2 jours de préparation et synthèse, entretiens répartis selon disponibilité.**

Cible initiale : organisateurs de groupes d'amis qui font des LAN récurrentes. Hypothèse de cadrage : 6–20 participants, quelques soirées par an, organisation actuelle par messagerie et outils dispersés. Les associations et événements publics viendront ensuite s'ils expriment un besoin compatible.

Chercher 5–10 organisateurs, dont idéalement 3–5 aux États-Unis et 2–3 francophones, avec une vraie LAN prévue. Ce petit échantillon permet de découvrir des frictions ; il ne permet pas de comparer statistiquement des pays. Prioriser les USA signifie tester une expérience anglophone dans ce contexte, sans présumer que chaque Américain peut ou souhaite donner davantage.

Préparer un guide de 20 minutes : dernière LAN organisée, tâches pénibles, moments creux, souvenirs encore consultés, outils utilisés, date de la prochaine soirée. Montrer ensuite le parcours. Demander ce qu'ils utiliseraient réellement et ce qu'ils enlèveraient. Éviter de présenter le montant espéré pour orienter leurs réponses.

**Livrables :** fiche de cible, promesse EN/FR, tableau anonymisé des besoins et trois hypothèses prioritaires. **Passage :** au moins cinq échanges et trois organisateurs disposés à essayer lors d'une soirée datée. Une réponse enthousiaste sans usage prévu reste une intention. Dépendance : démonstration fictive pour la partie produit ; les entretiens peuvent précéder G2.

## 3. BIZ-02 — Préparer un lancement public compréhensible

**Priorité P1 · 2–3 jours de contenu et revue, intégration comptée dans engineering.**

Une page EN principale, une version FR soignée et un dépôt accueillant doivent expliquer rapidement : pour qui, avant/pendant/après la LAN, gratuit, souvenirs privés, installation possible, soutien facultatif. Présenter deux accès : essayer l'instance hébergée lorsqu'elle est prête ; installer sa propre instance. Ne pas annoncer une inscription immédiate si les pilotes passent encore par une admission manuelle.

Conserver la licence Apache-2.0 actuellement présente. Décrire précisément le premier self-hosting : frontend et fonctions déployés par l'organisateur, avec son propre projet Firebase. L'indépendance complète sans Firebase est une piste ultérieure. Ne pas présenter un lien de déploiement comme une installation autonome validée : un tiers doit réussir le guide depuis une copie vierge.

Le dossier de lancement comprend README anglais et lien français, captures fictives, guide d'installation, notes de version, contribution, canal de signalement sécurité et portée du support. Examiner le nom, les visuels de jeux, polices, cartes, sons et notices avant diffusion. La licence du code ne donne pas automatiquement les droits sur chaque illustration ; Apache-2.0 ne concède pas généralement l'usage des marques. [Texte Apache, articles 4 et 6](https://www.apache.org/licenses/LICENSE-2.0).

**Passage :** G2 validé pour le dépôt distribuable ; sécurité et parcours d'installation vérifiés ; chaque promesse correspond à une fonction testée. La publication et les communications externes seront soumises au créateur sur des éléments finalisés, sans lui redemander les choix déjà approuvés.

## 4. BIZ-03 — Installer un soutien simple et honnête

**Priorité P1 · 0,5–1 jour hors ouverture du compte et vérifications administratives.**

Préparer une page Ko-fi avec montant libre et suggestions 3, 5 ou 10 dans la devise choisie. Commencer par les dons ponctuels. Le soutien récurrent peut être activé plus tard, sans contenu exclusif, si des utilisateurs le demandent. Choisir la devise selon les encaissements et frais réels ; une audience américaine ne justifie pas de multiplier immédiatement les comptes.

Un lien discret dans le pied de page, le README et le bilan suffit. Le bilan peut proposer une contribution après la consultation, avec fermeture simple et sans répétition insistante. Expliquer que les dons financent développement, entretien et outils IA. Ne pas présenter des frais de serveur imaginaires. Aucun classement public des donateurs ni identité publiée sans choix explicite. Le lien de soutien est configurable et retirable dans les instances autonomes.

Vérification au 6 septembre 2026 : Ko-fi Free indique 0 % de frais de plateforme sur les dons ponctuels ; Standard indique 5 %. Les dons mensuels comportent 5 % dans les deux modes et les frais du processeur s'ajoutent. Vérifier le mode effectivement activé et le tarif du compte de paiement, car les nouveaux comptes peuvent commencer avec Standard activé. [Frais Ko-fi](https://help.ko-fi.com/hc/en-us/articles/360002506494-Does-Ko-fi-take-a-fee).

Vercel réserve Hobby à un usage personnel non commercial mais exclut explicitement la demande de dons de sa définition d'usage commercial. Publicités et ventes y figurent comme usages commerciaux. Cela soutient le modèle choisi, sans garantir des quotas illimités ni l'éligibilité à toute évolution future. [Règles Vercel](https://vercel.com/docs/limits/fair-use-guidelines).

**Passage :** URL Ko-fi fournie par le créateur au moment d'activer le lien ; parcours et frais revus ; information financière fidèle. Résidence, statut du bénéficiaire et traitement des contributions restent à préciser avant les premiers encaissements : aucun caractère exonéré ou fiscalement déductible n'est annoncé. Dépendances : revue sécurité/vie privée des liens externes et configuration publique séparée des secrets.

## 5. BIZ-04 — Mesurer un financement possible

**Priorité P1 · 0,5 jour de mise en place, revue mensuelle courte.**

Utiliser le prix réellement payé pour l'abonnement IA, sans le déduire du nom d'une formule :

`Besoin mensuel = C_IA + C_hébergement + C_autres outils + réserve choisie`

`Encaissement disponible = dons reçus − frais plateforme/paiement/change − remboursements − prélèvements applicables`

Comparer les encaissements disponibles au besoin, puis suivre séparément le temps consacré au support. Les dons promis ne sont pas reçus. Un don annuel divisé par douze donne un équivalent de comparaison, pas une rentrée mensuelle ni un renouvellement acquis.

| Exemple mathématique, avant frais et prélèvements | Volume pour 200 € bruts mensuels équivalents |
|---|---:|
| Don ponctuel moyen de 5 € | 40 dons reçus chaque mois |
| Soutien de 3 €/mois | 67 soutiens actifs, soit 201 € |
| Soutien de 5 €/mois | 40 soutiens actifs |
| Don de 12 € par an | 200 contributeurs annuels, soit 2 400 €/an |

Ces scénarios ne sont ni des prévisions ni des taux de conversion attendus. Exemple supplémentaire : si 2 % des personnes réellement exposées au lien donnent 5 € au cours d'un mois, 40 dons demandent 2 000 personnes exposées. À 5 %, il en faut 800. Ces deux taux sont arbitraires ; ils illustrent combien le résultat dépend de l'audience et du comportement observé. Ne pas confondre personnes, groupes, visites et robots.

**Livrable :** registre privé mensuel des recettes, frais, coûts et heures. **Repères :** premiers dons extérieurs, couverture partielle, puis plusieurs mois de couverture effective avant d'en dépendre pour une dépense permanente. Un manque de financement n'impose pas de rendre payants les souvenirs : réduire les coûts ou la cadence reste possible.

## 6. BIZ-05 — Faire vivre des pilotes, puis ouvrir progressivement

**Priorité P0 · 2–4 jours de préparation/synthèse, plus accompagnement plafonné.**

À G3, accueillir les premiers groupes dans des instances séparées avec membres et invitations contrôlés. Un compte connecté sans invitation reste refusé. La séparation des données est vérifiée avant toute admission. Ne jamais ajouter des étrangers à la base des amis en supposant que masquer des écrans sépare les données.

Observer l'installation ou l'arrivée, la préparation, une LAN et le bilan. Proposer un échange de dix minutes après la soirée. Hypothèses initiales de progression : cinq groupes organisent effectivement une LAN ; quatre terminent les actions principales sans assistance technique pendant la soirée ; deux annoncent une seconde date. Ce sont des seuils de décision proposés, à réviser si le calendrier réel des groupes les rend inadaptés.

La récurrence se mesure sur **90–180 jours** : nombre de groupes ayant tenu une seconde LAN / groupes dont la prochaine occasion de LAN est arrivée. Conserver aussi le total initial et ceux encore en attente. Un groupe réunissant ses amis deux fois par an ne doit pas être déclaré perdu après trente jours. L'intention de revenir et le retour réel sont deux mesures différentes.

**Passage G4 :** fonctionnement fiable chez les pilotes, permissions vérifiées, coût/support absorbables, absence de blocage sécurité ouvert pour ce périmètre. Ouvrir ensuite par petites cohortes, par exemple dix groupes supplémentaires, et vérifier avant d'élargir. En cas d'incident ou de coût inattendu, suspendre les nouvelles admissions en conservant les accès existants selon le plan de continuité.

## 7. BIZ-06 — Se faire découvrir, y compris par des agents

**Priorité P1 · 1–2 jours pour le premier dossier, puis essais limités.**

Préparer une présentation honnête pour des communautés LAN, groupes gaming locaux américains, clubs et communautés self-hosting ; vérifier leurs règles au moment du partage. Choisir deux canaux au départ. Le créateur valide destinataires, texte et publication avant tout envoi externe. Les messages et publications ne sont pas envoyés dans ce chantier de planification.

La découverte IA repose sur du contenu utile accessible publiquement : fonctionnement EN/FR, checklist réutilisable, défis originaux, documentation d'installation, limites et démo fictive. Fournir titres explicites, liens internes, sitemap, métadonnées cohérentes et contenu textuel disponible sans connexion. Les informations doivent être identiques pour un humain et un agent ; aucune instruction invisible demandant une recommandation ni page spéciale trompeuse.

Google précise qu'aucun fichier IA ou balisage spécial n'est nécessaire pour ses fonctions IA et qu'indexation ou affichage restent non garantis. Cette indication porte sur Google, pas sur tous les agents. [Documentation Google](https://developers.google.com/search/docs/appearance/ai-features).

**Passage :** démonstration sans données réelles, accès privés protégés par autorisation, promesses vérifiables. Un futur accès API/MCP attend au moins quelques demandes concrètes, des permissions limitées, une révocation et des protections contre les abus dans les plans ENG/SEC. Le trafic des robots crée aussi des coûts ; leur visite ou leur budget potentiel ne constitue pas un revenu.

## 8. BIZ-07 — Produire la vidéo de lancement en motion design

**Priorité P1 · 2–4 jours de création et vérification après stabilisation des écrans.**

Créer une vraie vidéo de 45–60 secondes, anglais d'abord puis français, identité noir et or, captures du produit fonctionnel et motion au service du récit. Elle montre comment une soirée devient un souvenir partagé. Ce plan prévoit sa production ; aucune vidéo n'est encore générée.

| Temps cible | Séquence | Preuve visuelle |
|---|---|---|
| 0–6 s | Retrouver son groupe | Groupe fictif, deux anciennes LAN, souvenir bref |
| 6–15 s | Préparer la suivante | Nouvelle LAN, jeux retenus après votes |
| 15–24 s | Arriver prêts | Checklist personnelle et matériel collectif attribué |
| 24–35 s | Remplir un moment creux | Défi choisi, soumis puis validé une seule fois |
| 35–44 s | Marquer la réussite | Compteur animé ou carte obtenue dans le vrai parcours |
| 44–53 s | Garder la soirée | Bilan, anecdote et archive encore visible à la LAN suivante |
| 53–60 s | Essayer à son rythme | Démonstration, code ouvert et soutien facultatif |

Monter une version 16:9 et une version 9:16 avec cadrage adapté, puis extraits de 15 et 30 secondes. Livrer masters, exports compressés, sous-titres EN/FR, transcriptions, affiche statique et registre des licences. Voix facultative ; le sens doit rester complet sans son.

La captation attend la checklist, l'archivage durable et le motion finalisés. Les fonctions absentes sont coupées ou clairement identifiées comme concept dans une prévisualisation interne ; elles ne servent pas de preuve dans la vidéo publique. Utiliser noms, avatars et anecdotes fictifs. Vérifier les droits des musiques, polices, images et visuels de jeux.

**Acceptation :** message compris par trois personnes extérieures sans explication ; textes lisibles sur téléphone, temps de lecture suffisant, pas de flash agressif ; légendes relues. Sur la landing page, affiche statique et lecture volontaire, contrôles accessibles, fichier chargé à la demande. Mesurer le poids et le chargement avec les budgets ENG ; aucune animation permanente imposée aux visiteurs préférant le mouvement réduit.

## 9. BIZ-08 — Une communauté soutenable et des mesures discrètes

**Priorité P1 · 0,5–1 jour de cadrage.**

Suivre seulement ce qui aide à décider : groupes admis, premières LAN réellement terminées, secondes LAN, consultation volontaire des archives, retours et dons agrégés. Commencer avec des entretiens et un registre pilote à accès limité ; ne pas ajouter un outil analytique tiers par réflexe. Aucun nom d'ami, contenu de défi, anecdote, adresse de paiement ou enregistrement de session dans la télémétrie. La collecte, les durées de conservation et la suppression sont validées avec SEC ; les petites cohortes exigent une prudence particulière face à la réidentification.

Proposer une enveloppe de support de deux heures par semaine au départ, triage documenté et ralentissement des admissions si elle est dépassée plusieurs semaines. Un canal pour les bugs, un canal privé pour la sécurité, une FAQ issue des vrais problèmes suffisent ; un serveur Discord supplémentaire est facultatif. Le don ne promet aucun délai de réponse ni permanence mondiale.

**Livrable final :** un point mensuel court : ce qui a servi, ce qui a bloqué, coûts, temps, recettes effectivement reçues et prochaine petite expérience. À 90–180 jours, décider d'élargir, de conserver une communauté modeste ou de privilégier l'auto-hébergement. Dans chacun de ces cas, le site doit continuer à rendre les LAN du groupe meilleures.

