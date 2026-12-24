# Avenant n° 7 : analyse guidée par la description du chercheur (version 5.0)

À lire avec les autres documents de `docs/`. Toutes les règles du projet restent valables : chaque calcul vérifié contre R, un commit par lot avec l'accord de l'auteur, Worker de test seulement, références et normes vérifiées sur une source primaire, aucune donnée envoyée à un serveur.
Le nom **PaluAlerte** est conservé. La version 5.0 commence **après la publication de la 4.4 et la réalisation de la 4.5**.

## 1. Principe

Aujourd'hui, le chercheur choisit lui-même ses variables et ses analyses. En version 5.0, il **décrit son projet** et PaluAlerte **propose le plan d'analyse complet**, qu'il valide avant de voir les résultats. Le rapport sort ensuite au format voulu : mémoire, thèse, article ou livre.

Ce que le chercheur saisit :
1. son **sujet** ;
2. ses **questions de recherche**, générale et spécifiques ;
3. ses **objectifs**, général et spécifiques ;
4. ses **hypothèses**, générale et spécifiques ;
5. une **description libre** de ce qu'il veut obtenir (« comparer les deux hôpitaux », « voir si la pauvreté explique le recours tardif », « cartographier par district et par an ») ;
6. son **fichier de données**.

Ce que PaluAlerte produit :
- la correspondance entre chaque objectif ou hypothèse et les **variables du fichier** ;
- le **plan d'analyse** : méthode, tableaux, figures, mises en garde ;
- après validation, le **rapport complet** au format choisi, avec sa grille de rédaction.

## 2. Lot 1 : moteur d'analyse guidée par la description

### 2.1 Lecture de la description (dans le navigateur, sans serveur)

PaluAlerte ne contient pas de modèle de langue et n'envoie rien en ligne. La lecture du texte repose sur un **lexique d'intentions** bilingue, livré avec l'application :

- **verbes d'intention** → type d'analyse : décrire, répartir, dénombrer (descriptif) ; comparer, différer, opposer (comparaison) ; associer, lier, expliquer, déterminer, influencer (association) ; prédire, prévoir (prévision) ; évaluer, mesurer l'effet, apprécier l'impact (évaluation) ; cartographier, localiser, répartir dans l'espace (spatial) ; suivre, évoluer, tendance (série temporelle) ; valider, fiabilité, cohérence (validation d'échelle) ;
- **termes de population et de groupe** → variable de regroupement ;
- **noms de variables** : appariement avec les colonnes du fichier et leurs libellés (y compris les libellés d'un XLSForm Kobo), par comparaison insensible aux accents et à la casse, avec distance de Levenshtein pour les fautes de frappe ;
- **unités de temps et de lieu** → séries et cartes.

Chaque élément reconnu est affiché avec ce qu'il a déclenché. **Rien n'est deviné en silence** : ce qui n'est pas compris est signalé (« je n'ai pas trouvé de variable correspondant à "niveau de vie" ; choisissez-la dans la liste »).

### 2.2 Fiche structurée, remplie puis corrigée

La lecture du texte **pré-remplit** une fiche que le chercheur corrige. Pour chaque objectif ou hypothèse spécifique :

| Champ | Contenu |
|---|---|
| Type | décrire, comparer, associer, prédire, évaluer, cartographier, suivre, valider |
| Variable(s) principale(s) | choisies dans le fichier |
| Variable de groupe | si comparaison |
| Variable dépendante | si association ou prédiction |
| Variables d'ajustement | si modèle |
| Unité de temps ou de lieu | si série ou carte |
| Sous-groupes | facultatif |

La fiche est le **document de référence** : c'est elle qui commande l'analyse, pas le texte libre. Le texte reste dans le carnet de décisions, pour mémoire.

### 2.3 Choix automatique de la méthode

À partir du type, de la nature des variables (déjà détectée) et du plan d'étude (avenant 6), PaluAlerte choisit la méthode selon les règles « Pourquoi ce test ? » déjà en place, et les étend :

- comparaison de deux groupes, de plus de deux groupes, de groupes appariés ;
- association : régression logistique, de Poisson robuste, linéaire, ordinale, multinomiale, de Cox ;
- prédiction : série temporelle, courbe ROC ;
- évaluation : avant-après, série interrompue, différence de différences ;
- spatial : Moran, LISA, Gi\*, Kulldorff ;
- validation : alpha, KMO, analyse factorielle.

Chaque choix est écrit en clair, avec sa raison, et le chercheur peut en changer.

### 2.4 Validation avant résultats

Le plan est présenté **avant tout calcul**, exporté en Word et daté. Tant qu'il n'est pas validé, aucun résultat n'est affiché. Ce verrou évite la recherche de résultats significatifs après coup, que les jurys sanctionnent. Toute modification postérieure est inscrite au carnet de décisions avec sa date.

### 2.5 Conclusion de chaque hypothèse

Pour chaque hypothèse, une phrase prudente, jamais « prouvée » :
- « les données sont compatibles avec l'hypothèse » ;
- « les données ne soutiennent pas l'hypothèse » ;
- « les données ne permettent pas de conclure (effectif insuffisant, puissance faible) ».

Avec, à chaque fois, la mesure d'effet, son intervalle de confiance et la valeur p, ainsi que les limites.

### 2.6 Format « livre »

Quatrième format, à côté de mémoire, thèse et article : chapitres numérotés, introduction et conclusion par chapitre, bibliographie finale, index des tableaux et des figures, pas de grille de rédaction obligatoire.

## 3. Lot 2 : exportation vers les autres logiciels

R reste le **vérificateur** de tous les calculs. Les autres logiciels sont des **destinations** : PaluAlerte exporte les données et la syntaxe prête à exécuter, sans jamais prétendre exécuter ces logiciels.

| Logiciel | Fichier produit |
|---|---|
| SPSS | `.sps` : lecture du CSV, libellés des variables et des modalités, valeurs manquantes, syntaxe des analyses |
| Stata | `.do` ; et `.dta` natif (format documenté) |
| Python | `.py` (pandas, statsmodels, scipy) |
| R | `.R` (déjà présent) et `.qmd` (Quarto, rapport reproductible) |
| Jamovi, JASP | CSV et métadonnées |
| Epi Info, EpiData | CSV et dictionnaire des variables |
| LaTeX, Overleaf | tableaux `.tex` |
| Zotero, Mendeley | références `.ris` et `.bib` |
| QGIS | GeoJSON et `.qml` (avenant 3) |
| GeoDa, SaTScan | fichiers d'entrée des analyses spatiales |
| Excel, Word, PowerPoint | déjà présents |

Contrôle : chaque syntaxe produite est exécutée dans les tests quand le logiciel libre existe (R, Python), et vérifiée par analyse de forme pour les autres.

## 4. Lots suivants : familles d'analyses

Chaque famille est une sous-version. L'ordre tient compte de l'utilité pour les mémoires et les thèses d'Afrique de l'Ouest.

### 5.3 Revue systématique et méta-analyse
Diagramme de flux PRISMA ; méta-analyse à effets fixes et aléatoires (DerSimonian-Laird, Hartung-Knapp) ; hétérogénéité (Q, I², tau²) ; graphique en forêt ; entonnoir et test d'Egger ; analyses en sous-groupes ; méta-régression ; grille AMSTAR. Contrôle R : `meta`, `metafor`.

### 5.4 Santé environnementale et risque sanitaire
Conformité aux normes (OMS, nationales) avec taux de dépassement et IC ; rendement épuratoire sur mesures appariées entrée-sortie ; indices de contamination des sols (facteur de contamination, Igeo, PLI, risque écologique de Håkanson) ; indice de qualité de l'eau ; qualité de l'air (PM2,5, PM10) ; bruit (Leq, Lden) ; résidus de pesticides et limites maximales ; **évaluation quantitative du risque sanitaire** (dose journalière d'exposition, quotient de danger, indice de risque, excès de risque de cancer, simulation de Monte-Carlo) ; relation dose-réponse ; échelles WASH du JMP ; air intérieur et combustibles de cuisson ; hydrogéologie (Piper, Stiff) ; radon et doses de rayonnement ; déchets médicaux.

### 5.5 Laboratoire, biologie et vecteurs
Intervalles de référence et part d'anormaux ; valeurs sous la limite de détection ; transformation logarithmique et moyennes géométriques ; courbes d'étalonnage (limites de détection et de quantification) ; cartes de Levey-Jennings et règles de Westgard ; essais interlaboratoires (z-scores) ; incertitude de mesure ; anémie selon les seuils OMS ; densité parasitaire et classes d'intensité OMS ; efficacité thérapeutique (taux de guérison, réduction des œufs) ; antibiorésistance (taux par germe et par antibiotique, classification AWaRe, multirésistance) ; entomologie (densités, taux d'inoculation entomologique, indice sporozoïtique, indices larvaires de Breteau, maison et récipient, résistance aux insecticides avec correction d'Abbott) ; Hardy-Weinberg ; titres moyens géométriques et séroconversion.

### 5.6 Nutrition, santé maternelle et populations
Z-scores anthropométriques OMS ; diversité alimentaire ; score de consommation alimentaire, FIES, HFIAS, rCSI ; enquêtes SMART et mortalité rétrospective ; indicateurs SONU et classification de Robson ; mortalité maternelle, néonatale et infanto-juvénile ; prévalence contraceptive et besoins non satisfaits ; table de mortalité et espérance de vie ; pyramide des âges et indice synthétique de fécondité ; couverture vaccinale en grappes et taux d'abandon ; standardisation directe et indirecte des taux.

### 5.7 Sociologie de la santé, éducation et inégalités
Analyse des correspondances multiples et profils ; modèles multiniveaux ; indice de concentration, indice de pente et indice relatif des inégalités, courbe de concentration ; régression multinomiale ; évaluation avant-après d'une intervention éducative (tests appariés, taille d'effet, gain normalisé) ; scores d'échelles validées et libres de droits ; tableau d'intégration des méthodes mixtes (les thèmes qualitatifs sont fournis par l'auteur ; l'analyse qualitative reste hors champ).

### 5.8 Services de santé, clinique et spécialités
Performance hospitalière (durée de séjour, taux d'occupation, mortalité ajustée) ; disponibilité des intrants et jours de rupture ; coût de la maladie, dépenses catastrophiques et appauvrissantes, ratio coût-efficacité ; essais cliniques (intention de traiter, per protocole, non-infériorité, CONSORT) ; survie et modèles pronostiques (calibration, discrimination) ; pharmacovigilance (ROR, PRR) ; observance (proportion de jours couverts) ; dépistage ; indices d'odontologie (CAO/DMFT, CPITN) ; acuité visuelle en logMAR et catégories OMS ; audiométrie ; échelles de gériatrie et de handicap (Washington Group) ; activité physique (IPAQ, METs) ; détection automatique d'épidémies (EARS, Farrington) et nombre de reproduction effectif ; traumatismes et sécurité routière ; écologie et biodiversité (Shannon, Simpson, Pielou, raréfaction) ; ethnobotanique (fréquence de citation, valeur d'usage, consensus des informateurs, niveau de fidélité) ; santé au travail (taux de fréquence et de gravité, SMR, SIR, matrices de risques, questionnaire nordique) ; profils de dissolution ; taux de fonctionnalité des équipements.

### 5.9 Sciences de l'environnement, territoires et développement durable
Sols et agronomie : granulométrie, pH, matière organique, capacité d'échange cationique, indices de fertilité, érosion (équation universelle révisée des pertes en terre), rendements et facteurs associés. Ressources en eau : bilan hydrique simple, régimes de débits, **indices de sécheresse SPI et SPEI**, suivi piézométrique. Biodiversité et écologie : richesse, **Shannon, Simpson, Pielou**, courbes de raréfaction et d'accumulation, similarité entre sites (Jaccard, Bray-Curtis), ordination (ACP, et positionnement multidimensionnel non métrique). Forêts et occupation des sols : **taux annuel de déforestation**, matrices de changement entre deux dates, fragmentation (indices simples) à partir de surfaces importées. Déchets et économie circulaire : production par habitant et par jour, composition, **taux de valorisation et de collecte**. Énergie : accès, consommation, part des énergies renouvelables, cuisson propre. **Industries extractives et mines** : suivi des rejets et des normes, indicateurs d'une étude d'impact environnemental et social, réhabilitation des sites, plaintes et doléances des riverains, exposition perçue et symptômes déclarés. Climat : **indices climatiques standardisés** (jours de forte chaleur, précipitations extrêmes, longueur de la saison des pluies), tendances (déjà présentes). Développement durable et éducation : **indicateurs des ODD** choisis par l'auteur, échelles de comportement et d'attitude pro-environnementale, évaluation avant-après d'une action d'éducation au développement durable, empreinte simple (eau, déchets, énergie) à partir de facteurs déclarés et sourcés.

## 5. Calendrier proposé

| Version | Contenu | Période indicative |
|---|---|---|
| 4.4 | étapes C3, D, E, puis publication | fin décembre 2026 et janvier 2027 |
| 4.5 | avenants 3 et 4 (cartographie, DHIS2) | janvier à mars 2027 |
| 5.1 | moteur d'analyse guidée, format livre | avril et mai 2027 |
| 5.2 | exports vers les autres logiciels | juin 2027 |
| 5.3 | revue systématique et méta-analyse | juillet 2027 |
| 5.4 | santé environnementale et risque sanitaire | août et septembre 2027 |
| 5.5 | laboratoire, biologie et vecteurs | octobre et novembre 2027 |
| 5.6 | nutrition, santé maternelle et populations | décembre 2027 et janvier 2028 |
| 5.7 | sociologie, éducation et inégalités | février 2028 |
| 5.8 | services de santé, clinique et spécialités | mars et avril 2028 |
| 5.9 | sciences de l'environnement et développement durable | à partir de mai 2028 |

Ce calendrier est indicatif. Chaque sous-version est publiée seulement quand ses tests contre R passent et que l'auteur a validé son essai en ligne.

## 6. Exclusions (inchangées)

Méthodes bayésiennes ; apprentissage automatique ; analyse de textes et analyse qualitative ; traitement d'images (satellitaires, médicales) ; séquençage génétique ; variables instrumentales ; économétrie spatiale de panel ; modèles à décalages distribués non linéaires (à réexaminer après la 5.0) ; exécution d'un logiciel commercial ; envoi des données ou du sujet à un service en ligne ; contenu repris d'un support commercial.

## 7. Tests et compte rendu

Chaque calcul nouveau est vérifié contre R. Chaque norme ou seuil (OMS, US EPA, JMP, PAM) est vérifié sur le document officiel et cité avec son année. Compte rendu : bilan des tests en première ligne, fichiers modifiés, captures, limites, puis demande d'accord pour le commit.
