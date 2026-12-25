# Avenant n° 9 : exemples intégrés, couverture des types d'études et contenu obligatoire du rapport (version 5.0)

À lire avec les avenants 7 (moteur d'analyse guidée) et 8 (importation et préparation des données), qu'il complète. Toutes les règles du projet restent valables : calculs vérifiés contre R, rien n'est envoyé à un serveur, rien n'est modifié sans l'accord de l'auteur, références et normes vérifiées sur une source primaire, aucun contenu repris d'un support commercial.

## 1. Lot 1 : bibliothèque de jeux de données d'exemple

Comme les fichiers d'exemple livrés avec les logiciels de statistique, PaluAlerte propose une **bibliothèque d'exemples complets**. Un clic charge non seulement les données, mais **tout le cadre de recherche** qui va avec.

### 1.1 Contenu d'un exemple

Chaque exemple porte une fiche complète, modifiable, qui remplit d'un coup le cadre du document, la fiche du projet guidé et le plan d'analyse :

| Élément | Contenu |
|---|---|
| Domaine | santé publique, santé environnementale, laboratoire, nutrition, sociologie de la santé, environnement, mines, éducation… |
| Nature de l'étude | transversale, cas-témoins, cohorte, essai, écologique, série de cas, évaluation de test, revue systématique… |
| Type de document visé | article, mémoire, thèse, livre, rapport technique, rapport de stage |
| Sujet et titre | formulation complète |
| Problématique centrale | un paragraphe |
| Questions de recherche | générale et spécifiques |
| Objectifs | général et spécifiques |
| Hypothèses | générale et spécifiques |
| Description attendue | le texte libre que lirait le moteur de l'avenant 7 |
| Variables et paramètres | liste, nature, unité, rôle (dépendante, explicative, ajustement, poids, strate) |
| Questionnaire ou fiche de recueil | items, modalités, sauts, contraintes ; au format XLSForm quand il s'agit d'une enquête |
| Matériel et méthodes | instruments, appareils, réactifs, normes et logiciels employés (lot 4) |
| Plan d'analyse attendu | les analyses que l'exemple est censé produire |
| Données | fichier **fictif**, produit par un générateur livré avec l'exemple, avec sa graine |

### 1.2 Règles

- **Toutes les données d'exemple sont fictives.** Chaque écran et chaque rapport produit à partir d'un exemple porte la mention « données fictives, à usage de démonstration ». Aucune donnée réelle de personnes, d'établissement ou de programme n'entre dans la bibliothèque.
- Les exemples sont **modifiables** : l'auteur peut partir d'un exemple, changer le sujet et les objectifs, puis charger ses propres données.
- Chaque exemple existe en **français et en anglais**.
- Un exemple sert aussi de **test automatique** : son plan d'analyse attendu est vérifié à chaque passage des tests, ce qui garantit que l'outil continue de produire ce qu'il promet.

### 1.3 Premiers exemples à fournir

Un par grande famille, pour couvrir les types d'études et les natures de données :

1. **Enquête transversale analytique** : facteurs associés à une issue binaire (césarienne sans indication documentée).
2. **Enquête CAP** : connaissances, attitudes et pratiques sur le paludisme, avec score et niveaux.
3. **Cas-témoins** : exposition passée et maladie, apparié et non apparié.
4. **Cohorte avec suivi** : incidence, personnes-temps, survie.
5. **Essai contrôlé randomisé** : deux bras, intention de traiter, CONSORT.
6. **Évaluation d'un test diagnostique** : TDR comparé à la goutte épaisse, STARD.
7. **Série de surveillance** : cas mensuels par district, saisonnalité, alerte, prévision.
8. **Étude écologique et spatiale** : taux par district, Moran, LISA, cartes.
9. **Qualité de l'eau et des effluents** : mesures appariées entrée-sortie, rendement, conformité aux normes.
10. **Évaluation du risque sanitaire** : concentrations, doses, quotient de danger, Monte-Carlo.
11. **Laboratoire** : paramètres biochimiques, intervalles de référence, contrôle qualité.
12. **Nutrition** : anthropométrie d'enfants, z-scores, diversité alimentaire.
13. **Sociologie de la santé** : recours aux soins, inégalités, échelles d'attitude.
14. **Environnement et mines** : exposition perçue et symptômes déclarés chez des riverains.
15. **Éducation et développement durable** : évaluation avant-après d'une action éducative.
16. **Revue systématique et méta-analyse** : tableau d'études extraites, effets et intervalles.
17. **Série de cas clinique** : description d'une série de patients.
18. **Validation d'un questionnaire** : items, dimensions, cohérence interne.

D'autres exemples s'ajouteront avec chaque famille d'analyses des avenants 7 et 8.

## 2. Lot 2 : couverture complète des types d'études

Au menu des types d'études (étape C3d de la version 4.4), s'ajoutent les types manquants, chacun avec ses analyses attendues, sa grille de rédaction et ses mises en garde :

| Type d'étude | Analyses attendues | Grille |
|---|---|---|
| Cas clinique, série de cas | description, tableau des cas, suites | CARE |
| Transversale descriptive ou analytique | déjà couvert | STROBE |
| Écologique | taux, corrélations entre zones, analyse spatiale, mise en garde sur la corrélation écologique | STROBE, RECORD |
| Cas-témoins, apparié ou non | OR, régression conditionnelle, fraction attribuable | STROBE |
| Cohorte, rétrospective ou prospective | incidence, personnes-temps, survie, Cox | STROBE |
| Essai randomisé | intention de traiter, per protocole, diagramme de flux | CONSORT |
| Essai non randomisé, avant-après | série interrompue, différence de différences | TREND |
| Expérience de laboratoire, in vitro ou in vivo | plans factoriels, ANOVA et post-hoc, dose-réponse, répétitions et réplicats | ARRIVE pour l'animal |
| Évaluation d'un test diagnostique | déjà couvert | STARD |
| Modèle pronostique ou prédictif | discrimination, calibration, validation | TRIPOD |
| Revue systématique et méta-analyse | diagramme de flux, effets agrégés, hétérogénéité, biais de publication | PRISMA, AMSTAR |
| Étude d'impact environnemental et social | état initial, matrices d'impacts, importance et probabilité, mesures d'atténuation, suivi | normes nationales et de la SFI |
| Évaluation quantitative du risque sanitaire | doses, quotient de danger, indice de risque, excès de risque, incertitude | démarche en quatre étapes |
| Enquête par sondage complexe | poids, strates, grappes, effet de plan | déjà couvert |
| Étude méthodes mixtes | résultats chiffrés et thèmes fournis par l'auteur, tableau d'intégration | GRAMMS |
| Validation d'instrument | cohérence interne, structure factorielle, fidélité test-retest | COSMIN |
| Étude économique | coûts, ratio coût-efficacité, analyse de sensibilité | CHEERS |
| Rapport de surveillance ou de routine | indicateurs, qualité des données, tendances, alerte | RECORD |

Chaque grille est reformulée et résumée, comme la grille STROBE actuelle, et un élément n'est marqué « présent » que s'il figure réellement dans le rapport. Chaque grille est citée avec sa publication d'origine, vérifiée sur une source primaire.

## 3. Lot 3 : contenu obligatoire du rapport

Pour chaque point d'analyse, le rapport comporte, **selon ce que les données et le type d'étude permettent** :

- un **tableau** numéroté, avec note et source ;
- une **figure** adaptée à la nature des données : histogramme, barres, boîtes à moustaches, nuage de points avec droite, graphique en forêt, courbe de survie, courbe ROC, pyramide des âges, carte de chaleur, graphique en entonnoir, diagramme de Bland-Altman, carte de contrôle, courbe de concentration ;
- une **carte** quand il existe une variable de lieu : choroplèthe pour les taux, cercles proportionnels pour les effectifs, carte LISA, carte des agrégats ;
- un **schéma** quand il éclaire la méthode : diagramme de flux des participants, schéma du plan d'étude et de sa chronologie, schéma de la chaîne causale ou du cadre conceptuel saisi par l'auteur, arbre des causes, schéma du dispositif de mesure ;
- une **interprétation scientifique** : phrase de résultat conforme aux usages des articles, suivie d'une phrase d'interprétation et, s'il y a lieu, d'une mise en garde ;
- la **sortie R** correspondante, reproduisant le calcul ;
- les **annexes** : questionnaire ou fiche de recueil, dictionnaire des variables, traçabilité, grille de rédaction, carnet de décisions, tableaux détaillés renvoyés en annexe, scripts.

**Images photographiques** : PaluAlerte ne produit ni ne télécharge de photographies. L'auteur peut **insérer ses propres images** (site d'étude, appareil, prélèvement) dans un emplacement prévu ; chaque image reçoit sa légende numérotée, sa source et la mention « cliché de l'auteur » ou le crédit déclaré. L'auteur garantit qu'il détient les droits sur l'image.

Le choix entre tableau, figure, carte et schéma suit la règle de présentation par format (article, mémoire, thèse, livre, rapport) fixée à l'étape B4e et complétée à l'étape C3a.

## 4. Lot 4 : section « Matériel et méthodes »

Beaucoup de mémoires de laboratoire et d'environnement exigent une section « Matériel » que PaluAlerte ne traite pas encore. Elle est produite à partir d'une fiche remplie par l'auteur, avec des listes proposées selon le type d'étude :

- **matériel de terrain** : fiches, tablettes, GPS, flaconnage, glacière, pièges ;
- **appareils de mesure** : nom, marque, modèle, grandeur mesurée, étendue, précision, date du dernier étalonnage ;
- **réactifs et consommables** : nom, fournisseur, lot, pureté ;
- **méthodes normalisées** employées : référence de la norme et de sa version ;
- **logiciels** : nom, version, usage ;
- **population et échantillonnage** : base de sondage, méthode de tirage, taille calculée et obtenue ;
- **procédure de recueil** : qui, quand, comment, formation des enquêteurs, contrôle qualité ;
- **considérations éthiques** : autorisation, numéro d'avis, consentement, anonymisation.

Cette fiche alimente la section du rapport, la traçabilité et les grilles de rédaction. Les éléments non renseignés apparaissent comme « à compléter par l'auteur », jamais inventés.

## 5. Lot 5 : logiciels et applications

La liste de l'avenant 7 (lot 2) est complétée. R reste le **vérificateur** de tous les calculs ; les autres logiciels sont des **destinations** auxquelles PaluAlerte fournit données et syntaxe :

SPSS, Stata, SAS, Python, R et Quarto, Jamovi, JASP, Epi Info, EpiData, Excel et LibreOffice, Word, PowerPoint, LaTeX et Overleaf, Zotero et Mendeley, QGIS, GeoDa, SaTScan, Kobo et ODK, DHIS2, Google Sheets, Markdown.

PaluAlerte **n'exécute aucun de ces logiciels** et n'en reproduit aucun contenu sous licence. Pour chacun, un court mode d'emploi explique où placer le fichier et comment lancer la syntaxe.

## 6. Lot 6 : familles d'analyses complémentaires

Ajoutées au catalogue des avenants 7 et 8, par ordre d'utilité :

- **Sciences de la Terre** : géochimie (teneurs, fonds géochimiques, normalisation), sédimentologie (granulométrie, indices de tri), datation (décroissance radioactive), hydrochimie ;
- **Alimentation** : composition nutritionnelle, apports par rapport aux besoins, **analyse sensorielle** (épreuves triangulaires, profils, panels, accord entre juges) ;
- **Fiabilité et sécurité industrielle** : taux de défaillance, temps moyen entre défaillances, courbe de survie des équipements, **analyse des modes de défaillance (AMDEC)** sous forme de matrice de criticité, arbre des causes ;
- **Psychométrie** : scores, fidélité, validité, **théorie de réponse à l'item** si la taille le permet ;
- **Sondages et politiques publiques** : redressement et calage sur marges, marges d'erreur, analyse de questions ouvertes **codées par l'auteur** ;
- **Économie et gestion** : analyse coût-bénéfice, valeur actualisée nette, seuils de rentabilité, analyse de sensibilité ;
- **Bibliométrie** : comptages par année, revue, pays et auteur, co-occurrences de mots-clés fournis, à partir d'un export Scopus, Web of Science ou Dimensions ;
- **Analyse de réseaux** : degré, intermédiarité, densité, composantes, pour des réseaux de petite taille (contacts, partenaires, co-auteurs) ;
- **Outils structurés d'aide à la décision** : SWOT, PESTEL, analyse des parties prenantes, arbre à problèmes et cadre logique. Ce sont des **grilles de rédaction**, non des calculs : PaluAlerte fournit la trame, les tableaux et, pour les parties prenantes, une matrice pouvoir-intérêt ; le contenu vient de l'auteur.

## 7. Exclusions (complétées)

Restent hors du champ, en plus des exclusions déjà fixées : l'analyse qualitative elle-même (contenu, thématique, discours, narrative, théorisation ancrée, ethnographie) ; l'analyse linguistique, littéraire, philosophique, juridique, iconographique et musicale ; l'apprentissage automatique et les méthodes bayésiennes ; la bio-informatique et le séquençage ; le traitement d'images et de spectres bruts (chromatogrammes, spectres de masse, diffractogrammes), dont seules les valeurs intégrées sont importées ; l'analyse du cycle de vie complète, qui exige des bases de facteurs sous licence ; les mathématiques pures ; la production ou le téléchargement de photographies.

PaluAlerte ne prétend donc pas couvrir « toutes » les analyses existantes : il couvre, de façon vérifiée contre R, celles qui reposent sur des données structurées en santé, en environnement et dans les domaines connectés.

## 8. Tests et compte rendu

Chaque exemple de la bibliothèque est rejoué à chaque passage des tests : les données fictives sont régénérées à partir de leur graine, le rapport est produit en français et en anglais, et le plan d'analyse attendu est comparé au contenu obtenu. Chaque calcul nouveau est vérifié contre R. Compte rendu : bilan des tests en première ligne, fichiers modifiés, captures, limites, puis demande d'accord pour le commit.
