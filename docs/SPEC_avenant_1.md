# Avenant n° 1 au cahier des charges « Rapport d'analyse au format académique »

À lire **avec** `docs/SPEC_rapport_academique.md`, dont toutes les règles restent valables : tests contre R pour chaque nouveau calcul, un commit par étape avec l'accord de l'auteur, Worker de test seulement, aucun déploiement en production.
Cet avenant **n'interrompt pas** l'étape en cours. Il s'applique à partir de l'étape B2.

## 0. Origine et règle de non-plagiat

Ces ajouts viennent d'une comparaison entre PaluAlerte et le sommaire d'un guide commercial sur les tests statistiques. Ce sommaire sert **seulement de liste de sujets**. Aucun texte, script, modèle ou exemple de ce guide ne doit être repris. Chaque méthode s'appuie sur la publication d'origine citée ci-dessous ; vérifier chaque référence (auteurs, année, revue, pages) avant de l'ajouter à `REFS`.

## 1. Répartition dans les étapes

| Étape | Ajouts |
|---|---|
| B2 | § 2.1 « Pourquoi ce test ? » ; § 2.2 OR stratifiés de Mantel-Haenszel ; § 2.3 IC de la médiane et bootstrap |
| B3 | § 2.4 ICC et Bland-Altman (avec le § 5.9 du cahier des charges) ; § 2.5 régression ordinale (si le temps manque : reporter en 4.5 et le dire) |
| C | § 3.1 audit des données ; § 3.2 carnet de décisions ; § 3.3 plan d'analyse statistique ; § 3.4 résultats pour le résumé ; § 3.5 relecture avant dépôt |
| D | § 4 syntaxe SPSS et do-file Stata, en plus de R |
| 4.5 (pas maintenant) | Survie (Kaplan-Meier, Cox), modèles mixtes étendus, régression multinomiale, ANOVA factorielle et ANCOVA, tests de permutation, coût-efficacité |
| Exclu | Méthodes bayésiennes ; puissance calculée après les résultats (§ 5) |

## 2. Statistiques (étapes B2 et B3)

### 2.1 « Pourquoi ce test ? » (B2)
Chaque point d'analyse affiche, à l'écran et dans le rapport, **une phrase** qui justifie le choix du test à partir des faits observés, par exemple :
« Test exact de Fisher, car un effectif attendu était inférieur à 5 (minimum : 2,3). »
« Test de Mann-Whitney plutôt que t de Welch, car la distribution était asymétrique (coefficient d'asymétrie : 3,04). »
« Régression logistique, car la variable dépendante est binaire. »

Règles appliquées (les mêmes que celles qui choisissent le test) :

| Situation | Test retenu | Fait cité dans la phrase |
|---|---|---|
| 2 qualitatives, tableau 2 × 2 | khi-deux ; Fisher si un effectif attendu < 5 | plus petit effectif attendu |
| 2 qualitatives, tableau > 2 × 2 | khi-deux ; Fisher-Freeman-Halton ou simulation de Monte-Carlo si plus de 20 % des effectifs attendus < 5 | part des cellules < 5 |
| 2 groupes, quantitative | t de Welch ; Mann-Whitney si \|asymétrie\| > 1 ou n < 15 par groupe et distribution non normale | asymétrie, n, Shapiro-Wilk |
| ≥ 3 groupes, quantitative | ANOVA de Welch ; Kruskal-Wallis sinon | idem |
| 2 quantitatives | Pearson ; Spearman si relation non linéaire, valeurs extrêmes ou échelle ordinale | asymétrie, type de variable |
| Mesures appariées | t apparié ou Wilcoxon signé ; McNemar pour 2 × 2 | distribution des différences |

La section Méthodes résume ces règles en une phrase ; les phrases des points donnent les faits propres à chaque cas.

### 2.2 OR stratifiés de Mantel-Haenszel (B2)
- Usage : association entre une exposition binaire et un événement binaire, **stratifiée** sur un facteur (âge en classes, district, type de césarienne…).
- Calculs : OR de chaque strate (IC de Woolf) ; OR commun de Mantel-Haenszel (Mantel et Haenszel, 1959) ; IC 95 % par la variance de Robins, Breslow et Greenland (1986) ; test d'homogénéité de Breslow-Day avec correction de Tarone (1985).
- Interprétation automatique : si l'homogénéité est rejetée (p < 0,05), **ne pas** présenter l'OR commun comme résumé, mais les OR par strate, et parler de modification de l'effet (interaction) ; sinon, comparer OR brut et OR de Mantel-Haenszel. Un écart de plus de 10 % suggère une confusion par le facteur de stratification.
- Tableau : une ligne par strate (n, OR, IC), puis OR brut, OR de Mantel-Haenszel, p de Breslow-Day.
- Contrôle R : `mantelhaen.test()` pour l'OR commun et son IC ; Breslow-Day et Tarone recodés dans le script R de vérification à partir de leurs formules.

### 2.3 IC de la médiane et bootstrap (B2)
- **Par défaut**, IC 95 % de la médiane **sans hypothèse de distribution**, par les statistiques d'ordre et la loi binomiale (méthode exacte, résultat identique d'un calcul à l'autre). Utilisé pour les montants (frais payés, coûts) et toute variable décrite par sa médiane.
- **En option**, IC par bootstrap BCa (Efron, 1987) pour une différence de médianes ou une moyenne de montants très asymétriques : 2 000 rééchantillonnages, graine fixée et affichée (2026 par défaut).
- Phrase : « Le montant médian payé était de 150 000 GNF (IC 95 % : 120 000–200 000 ; n = 32). »
- Contrôle R : IC exact recalculé avec `qbinom` et les statistiques d'ordre ; bootstrap comparé à `boot::boot.ci(type = "bca")`, avec une **tolérance** (les tirages aléatoires diffèrent entre JavaScript et R : écart relatif des bornes < 3 %).

### 2.4 ICC et Bland-Altman (B3, avec le § 5.9)
- Usage : accord entre deux mesures **continues** (deux enquêteurs, deux appareils, déclaration et dossier).
- ICC selon McGraw et Wong (1996) : ICC(A,1) accord absolu, modèle à deux facteurs aléatoires (par défaut), et ICC(C,1) cohérence (en option), avec leurs IC à 95 % par la loi F. Interprétation de Koo et Li (2016) : < 0,50 faible ; 0,50–0,75 modéré ; 0,75–0,90 bon ; > 0,90 excellent.
- Bland-Altman (Bland et Altman, 1986 et 1999) : biais moyen et son IC, limites d'agrément à ± 1,96 écart-type avec leurs IC. Figure : différence en fonction de la moyenne, avec les lignes du biais et des limites.
- Contrôle R : ICC recalculé dans le script R à partir des carrés moyens de `aov()` ; Bland-Altman avec `mean()`, `sd()` et `qt()`.

### 2.5 Régression ordinale (B3, ou 4.5)
- Usage : variable dépendante ordonnée (satisfaction de 1 à 5, niveau 0-1-2).
- Modèle à cotes proportionnelles (McCullagh, 1980) : OR cumulés et leurs IC. Vérification de l'hypothèse des cotes proportionnelles par comparaison des logits binaires successifs ; avertissement si elle ne tient pas.
- Contrôle R : `MASS::polr()` (MASS est livré avec R).

## 3. Rapport et traçabilité (étape C)

### 3.1 Audit des données : point 0 du rapport
Avant toute analyse, un tableau « Contrôle de la qualité des données » :
- **doublons** sur la colonne identifiant (détectée, ou choisie par l'utilisateur) ;
- **codes de non-réponse** (8, 9, 98, 99, 999, « NSP », « Ne sait pas ») présents dans des variables numériques : proposer de les recoder en manquants, d'un clic, avec trace ;
- **valeurs impossibles** : bornes saisies par l'utilisateur ou lues dans la colonne `constraint` d'un XLSForm Kobo fourni ; incohérences simples déclarées (par exemple parité > gestité) ;
- **valeurs extrêmes** (au-delà de 3 EIQ) : signalées, jamais supprimées automatiquement ;
- **dates** hors de la période d'étude déclarée ;
- taux de manquants par variable.
Sortie : le tableau de synthèse et la liste des identifiants concernés, exportable en CSV pour corriger la base.

### 3.2 Carnet de décisions analytiques
Journal tenu **automatiquement** pendant la session : fichier ouvert (nom, nombre de lignes, empreinte SHA-256), exclusions, recodages, changements de type, d'ordre ou de libellé, choix de la variable dépendante, tests retenus et pourquoi (§ 2.1), sélection des variables du modèle. Chaque entrée est horodatée.
Sorties : annexe du rapport ; fichier `carnet_decisions.txt` dans le ZIP de reproductibilité.

### 3.3 Plan d'analyse statistique, avant les données
Dans le projet guidé, bouton « Exporter le plan d'analyse (Word) », utilisable **avant** le dépôt des données : objectifs, hypothèses, variables et leur codage, test prévu pour chaque hypothèse (règles du § 2.1), seuil α, gestion des manquants, correction pour tests multiples, analyses de sensibilité prévues, date. Contenu aligné sur les recommandations de Gamble et al. (2017, JAMA) pour les plans d'analyse statistique. Mention : « Plan établi le … avant l'analyse des données. »

### 3.4 Résultats pour le résumé
Un paragraphe de 120 mots au plus, rédigé à partir des points principaux (n, estimation principale avec IC, facteurs associés ajustés). Les parties Contexte, Méthodes et Conclusion du résumé restent à l'auteur : des champs vides sont signalés, rien n'est inventé.

### 3.5 Relecture avant dépôt
Prolonger la grille STROBE existante par des contrôles automatiques : chaque tableau et chaque figure est cité dans le texte ; la numérotation se suit ; les chiffres cités dans les phrases sont identiques à ceux des tableaux ; chaque référence citée figure dans la liste ; les champs « à compléter par l'auteur » sont listés.

## 4. Syntaxe SPSS et do-file Stata (étape D)

En plus du script R, le ZIP de reproductibilité contient `analyse.sps` (SPSS) et `analyse.do` (Stata), qui refont les mêmes points dans le même ordre, avec les mêmes numéros de tableaux en commentaire.

| Analyse | SPSS | Stata |
|---|---|---|
| Fréquences, % | `FREQUENCIES` | `tabulate` |
| IC de Wilson | calcul par `COMPUTE` (pas natif ; formule en commentaire) | `ci proportions, wilson` |
| Moyenne, médiane, EIQ | `DESCRIPTIVES`, `EXAMINE` | `summarize, detail` ; `centile` |
| Khi-deux, Fisher, V de Cramér | `CROSSTABS /STATISTICS=CHISQ PHI /EXACT` | `tabulate, chi2 exact V` |
| t de Welch, Mann-Whitney | `T-TEST` (ligne « variances inégales ») ; `NPAR TESTS /M-W` | `ttest, unequal` ; `ranksum` |
| ANOVA, Kruskal-Wallis | `ONEWAY /STATISTICS WELCH` ; `NPAR TESTS /K-W` | `oneway` ; `kwallis` |
| Logistique | `LOGISTIC REGRESSION` | `logistic` |
| Poisson à variance robuste | `GENLIN … /DISTRIBUTION=POISSON /COVB=ROBUST` | `poisson, irr vce(robust)` |
| Alpha de Cronbach | `RELIABILITY /MODEL=ALPHA` | `alpha, item` |
| Kappa | `CROSSTABS /STATISTICS=KAPPA` | `kap` |
| ICC | `RELIABILITY /ICC=MODEL(RANDOM) TYPE(ABSOLUTE)` | `icc` |
| Mantel-Haenszel | `CROSSTABS /STATISTICS=CMH(1)` | `mhodds` ou `cc …, by()` |

Ces fichiers ne peuvent pas être exécutés par PaluAlerte : l'écrire en tête de chaque fichier et inviter l'auteur à les lancer. Vérifier chaque commande dans la documentation officielle de SPSS et de Stata. Les variables reçoivent leurs libellés (`VARIABLE LABELS`, `VALUE LABELS` ; `label variable`, `label define`).

## 5. Ce qu'il ne faut pas ajouter

- **Puissance calculée après les résultats** (« puissance observée ») : pratique déconseillée, car elle découle directement de la valeur p (Hoenig et Heisey, 2001). PaluAlerte rappelle plutôt de calculer la taille d'échantillon **avant** la collecte (module existant) et, pour un résultat non significatif, donne l'IC, qui montre les effets compatibles avec les données.
- **Méthodes bayésiennes** : hors du champ de la 4.4.

## 6. Tests à ajouter contre R

OR de Mantel-Haenszel et son IC (`mantelhaen.test`) ; Breslow-Day avec correction de Tarone ; IC exact de la médiane ; bootstrap BCa (avec tolérance) ; ICC(A,1) et ICC(C,1) et leurs IC ; biais et limites de Bland-Altman avec leurs IC ; régression ordinale (`MASS::polr`), si elle est faite. Données de test fictives, générées par le script de `outils/` avec une graine fixée.

## 7. Compte rendu attendu à chaque étape

Première ligne : le bilan des tests (« Bilan : N réussis, 0 échec »). Ensuite : fichiers modifiés, capture du rapport produit avec `donnees_cesarienne_fictives.csv` (et le fichier Likert si l'étape le concerne), limites, puis demande d'accord pour le commit.
