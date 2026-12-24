# Avenant n° 8 : importation, reconnaissance et préparation des données (version 5.0)

À lire avec l'avenant 7, dont il est le socle : le moteur d'analyse guidée ne peut proposer un plan juste que si les données sont correctement lues, reconnues, ordonnées et préparées. Toutes les règles du projet restent valables : calculs vérifiés contre R, rien n'est envoyé à un serveur, rien n'est modifié sans l'accord de l'auteur, chaque transformation est inscrite au carnet de décisions.

**Principe directeur** : PaluAlerte **propose**, l'auteur **valide**. Aucune donnée d'origine n'est écrasée : les transformations créent de nouvelles variables ou une copie de travail, et chacune est annulable.

## 1. Lot 1 : importation, tous formats

| Format | Lecture |
|---|---|
| CSV, TSV, texte délimité | séparateur deviné (virgule, point-virgule, tabulation, barre verticale), encodage deviné (UTF-8, UTF-8 avec BOM, Windows-1252, ISO-8859-1), guillemets et sauts de ligne dans les cellules |
| Excel `.xlsx`, `.xls`, OpenDocument `.ods` | choix de la feuille, ligne d'en-tête détectée même si des lignes de titre la précèdent, cellules fusionnées signalées, formules lues en valeur |
| **Kobo et ODK** | export `.xlsx` ou `.csv` avec son **XLSForm** : libellés, listes de choix, contraintes, colonnes `question/option` des choix multiples, groupes et répétitions |
| **SPSS `.sav`** | variables, libellés des variables et des modalités, valeurs manquantes déclarées |
| **Stata `.dta`** | mêmes éléments (format documenté) |
| JSON, JSON par lignes | tableau d'objets, aplatissement des objets imbriqués |
| Texte à colonnes fixes | largeurs saisies ou devinées |
| DHIS2 | export CSV ou JSON (avenant 4) |
| Archive `.zip` | plusieurs fichiers, choix de celui à ouvrir |
| GeoJSON, `.geojson` | limites et points (avenant 3) |
| Presse-papiers | collage direct d'un tableau depuis Excel ou Word |

Pour chaque fichier : nombre de lignes et de colonnes, empreinte SHA-256, aperçu des 20 premières lignes, et signalement des anomalies de lecture (lignes de longueur inégale, colonnes sans nom, doublons de noms).

**Gros fichiers** : lecture par morceaux, avertissement au-delà d'un seuil (à fixer d'après les essais, de l'ordre de 100 000 lignes), et possibilité de travailler sur un échantillon aléatoire déclaré, mentionné dans le rapport.

## 2. Lot 2 : reconnaissance de la nature des variables

Pour chaque colonne, PaluAlerte propose un type, avec son degré de certitude et la raison :

| Type reconnu | Indices utilisés |
|---|---|
| Identifiant | valeurs uniques, nom de colonne (`id`, `code`, `numero`) |
| Binaire | deux modalités, dont les couples oui/non, 0/1, présent/absent, M/F |
| Nominale | peu de modalités, sans ordre reconnaissable |
| **Ordinale** | modalités reconnues dans un **lexique d'échelles** : jamais/rarement/parfois/souvent/toujours ; pas du tout/peu/moyennement/très ; faible/moyen/élevé ; primaire/secondaire/supérieur ; Q1 à Q5 ; T1 à T3 ; léger/modéré/sévère ; jamais scolarisé/… ; équivalents anglais |
| Quantitative continue, discrète | valeurs numériques, nombre de valeurs distinctes |
| Date, heure, date-heure | formats jj/mm/aaaa, aaaa-mm-jj, mm/jj/aaaa, textes de mois, numéros de série Excel |
| Choix multiple | colonnes `question/option` de Kobo, ou colonnes 0/1 au préfixe commun, ou cellule contenant plusieurs valeurs séparées |
| Texte libre | longueur et diversité élevées ; exclu des analyses, seulement listé |
| Coordonnées | `latitude`, `longitude`, `geopoint`, format de Kobo |
| Poids, strate, grappe | noms reconnus, confirmés par l'auteur |

**Ordre des modalités** : il est proposé automatiquement (ordre de l'échelle reconnue, ordre numérique, ordre naturel des quintiles), et reste modifiable par glisser-déposer. L'ordre choisi vaut pour tous les tableaux, toutes les figures et tous les modèles.

**Ambiguïtés signalées** : une variable numérique à peu de valeurs distinctes (un score de 1 à 5) est proposée comme ordinale **ou** quantitative, et l'auteur tranche ; le choix est inscrit au carnet.

## 3. Lot 3 : nettoyage proposé

Chaque anomalie est affichée avec son nombre de lignes, un exemple, et un bouton pour corriger ou ignorer :

- espaces en trop, espaces insécables, majuscules et accents inégaux (« Oui », « oui », « OUI ») ;
- **virgule décimale** et séparateur de milliers (« 1 250,5 ») ;
- unité collée au nombre (« 12 kg », « 37,5 °C », « 15 000 GNF ») ;
- nombres écrits en texte, pourcentages avec le signe ;
- **formats de date mélangés** dans une même colonne ;
- modalités très proches, probablement la même (« Labé », « labe », « Labè ») : regroupement proposé, jamais imposé ;
- colonnes entièrement vides, colonnes constantes, colonnes en double ;
- lignes entièrement vides, lignes d'en-tête répétées au milieu du fichier ;
- **doublons** sur l'identifiant ou sur l'ensemble des colonnes (déjà en 4.4) ;
- codes de non-réponse isolés (déjà en 4.4) ;
- valeurs impossibles selon les bornes ou les contraintes Kobo (déjà en 4.4).

## 4. Lot 4 : variables dérivées

Création assistée, avec contrôle contre R :

- **âge** à partir d'une date de naissance et d'une date de référence (en années révolues, en mois pour les enfants) ;
- **durée** entre deux dates ou deux heures ; durée de séjour ; délai avant consultation ;
- **parties d'une date** : année, mois, trimestre, semaine ISO, jour de la semaine, saison (saisons déclarées par l'auteur, par exemple saison des pluies) ;
- **taux et ratios** : cas pour 1 000 ou 100 000 habitants, part d'un total, rendement (entrée et sortie) ;
- **indice de masse corporelle** et autres rapports courants ;
- **classes** : seuils déclarés, quantiles (quartiles, quintiles, déciles), classes d'âge, intervalles égaux ;
- **inversion** d'une échelle ; **recodage** d'une modalité ou d'un groupe de modalités ;
- **score** : somme ou moyenne d'items, avec items inversés et alpha (déjà en 4.4) ; indice composite par ACP (déjà en 4.4) ;
- **distance** entre deux points géographiques (formule de haversine), distance à un équipement ;
- variable calculée par une **formule simple** saisie par l'auteur, limitée aux opérations arithmétiques et aux conditions, sans exécution de code arbitraire.

Chaque variable dérivée porte sa définition dans le dictionnaire et dans le carnet.

## 5. Lot 5 : restructuration

- **Agrégation** : d'un fichier individuel vers un tableau zone × période (cas par district et par mois), avec le choix de la fonction (effectif, somme, moyenne, médiane) ;
- **passage long ↔ large** : une ligne par individu et par visite, ou une ligne par individu avec une colonne par visite ; indispensable pour les mesures répétées et les séries ;
- **fusion de deux fichiers** par une clé commune (par exemple questionnaire ménage et questionnaire individuel), avec un **rapport de fusion** : lignes appariées, non appariées de chaque côté, doublons de clé ;
- **empilement** de fichiers de même structure (plusieurs mois, plusieurs districts), avec une variable d'origine ;
- **éclatement d'un choix multiple** en variables binaires (déjà en 4.4) ;
- **sous-échantillon** : filtre déclaré (par exemple femmes de 15 à 49 ans), inscrit dans le flux des participants et dans le rapport.

## 6. Lot 6 : données manquantes

- Tableau et **figure du profil des manquants** (par variable, par observation, combinaisons les plus fréquentes) ;
- **test de Little** pour le caractère complètement aléatoire des manquants (contrôle R : `naniar::mcar_test`) ;
- comparaison des répondants et des non-répondants sur les variables disponibles ;
- **imputation multiple par équations chaînées** : nombre d'imputations déclaré, variables du modèle d'imputation, règles de Rubin pour combiner les résultats, graine fixée et inscrite dans la traçabilité (contrôle R : `mice`) ;
- règle de prudence : l'analyse sur cas complets reste **l'analyse principale** ; l'imputation est présentée comme **analyse de sensibilité**, avec une phrase expliquant ce qui change.

## 7. Lot 7 : dictionnaire et contrôle de cohérence

- **Dictionnaire des variables** complet : nom, libellé, type, unité, modalités et leurs libellés, taux de manquants, source, définition si dérivée ; exportable en Word, Excel et CSV ;
- **règles de cohérence** déclarées par l'auteur, au-delà des règles simples déjà présentes : conditions entre variables (« si enceinte = non, alors nombre de consultations prénatales vide »), bornes conditionnelles, cohérence de dates (admission avant sortie), total d'un groupe de colonnes ;
- vérification des **sauts de questions** d'un XLSForm : une réponse présente là où le formulaire ne la demandait pas est signalée ;
- **rapport de contrôle** exportable, avec la liste des lignes concernées (fichier séparé, portant l'avertissement « données personnelles, à garder sur votre ordinateur »).

## 8. Place dans le calendrier

Cet avenant devient la **version 5.1**, avant le moteur d'analyse guidée, qui en dépend. Le calendrier de l'avenant 7 est décalé d'autant : moteur guidé en 5.2, exports en 5.3, méta-analyse en 5.4, et ainsi de suite.

Deux lots peuvent toutefois être avancés en **4.5** s'ils s'avèrent peu coûteux et que l'auteur le demande : la reconnaissance de l'ordre des modalités (lot 2) et les variables dérivées de dates (lot 4), très utiles dès maintenant.

## 9. Exclusions

Lecture de tableaux dans un PDF ou une image (reconnaissance optique) ; connexion directe à une base de données serveur (SQL) ; exécution de code saisi par l'auteur ; correction automatique sans validation ; appariement approximatif d'identifiants de personnes entre deux fichiers (risque d'erreur et question éthique) ; analyse de texte libre. Les exclusions générales du projet restent valables.

## 10. Tests et compte rendu

Chaque lecture de format est testée sur un fichier d'essai dédié. Chaque transformation est vérifiée contre R (`as.Date`, `difftime`, `cut`, `quantile`, `merge`, `reshape`, `mice`, `naniar`). Compte rendu : bilan des tests en première ligne, fichiers modifiés, captures, limites, puis demande d'accord pour le commit.
