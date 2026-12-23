# Avenant n° 2 au cahier des charges « Rapport d'analyse au format académique »

À lire avec `docs/SPEC_rapport_academique.md` et `docs/SPEC_avenant_1.md`, dont toutes les règles restent valables (tests contre R, un commit par étape avec l'accord de l'auteur, Worker de test seulement, références vérifiées sur source primaire).
Cet avenant s'applique **après l'étape B3**, sous le nom d'**étape B4**, avant l'étape C1.

## 0. Origine

Comparaison de PaluAlerte avec le sommaire d'un ouvrage d'analyse de données (statistique, économétrie, analyse multidimensionnelle). Le sommaire sert seulement de **liste de sujets** : aucun texte, exemple ou script n'en est repris. Chaque méthode cite sa publication d'origine, vérifiée sur une source primaire (DOI de l'éditeur, JSTOR, PubMed).

## 1. Étape B4 : compléments à faible coût

### 1.1 Forme de la distribution
- Ajouter le **coefficient d'aplatissement** (kurtosis en excès) à côté du coefficient d'asymétrie dans le tableau des variables quantitatives, avec la même définition que `e1071::kurtosis(type = 2)` ou la formule de Joanes et Gill (1998). Une phrase seulement si |aplatissement| > 2 (« queues épaisses : valeurs extrêmes plus fréquentes que dans une loi normale »).
- Contrôle R : formule recodée dans le script de vérification.

### 1.2 Tau de Kendall
- Proposé avec Spearman pour deux variables ordinales ou en présence de nombreux ex aequo : tau-b de Kendall, avec la valeur p.
- Contrôle R : `cor.test(method = "kendall", exact = FALSE)`.

### 1.3 Différence de deux proportions
- Dans chaque croisement binaire × binaire : différence de proportions (en points de %) avec son IC 95 % de Newcombe (méthode 10, fondée sur les intervalles de Wilson ; Newcombe, 1998), à côté de l'OR.
- Phrase : « … soit une différence de 25,6 points (IC 95 % : 15,8–34,8). »
- Contrôle R : formule de Newcombe recodée à partir de `prop.test(correct = FALSE)$conf.int`.

### 1.4 Comparaison du modèle réduit et du modèle complet
- Sous le tableau du modèle : AIC et BIC du modèle présenté ; si le modèle réduit a été retenu, test du rapport de vraisemblance entre modèle réduit et modèle complet **sur le même échantillon** (les observations complètes du modèle complet), avec une phrase prudente.
- Contrôle R : `AIC()`, `BIC()`, `anova(m0, m1, test = "LRT")`.

### 1.5 Régression linéaire : erreurs types robustes
- Pour la régression linéaire, quand le test de Breusch-Pagan est significatif : erreurs types robustes HC3 (MacKinnon et White, 1985 ; Long et Ervin, 2000) proposées automatiquement, avec une phrase.
- Contrôle R : `sandwich::vcovHC(type = "HC3")`, ou calcul manuel si le paquet manque.

### 1.6 Effet de plan (enquêtes pondérées)
- Quand un poids ou des grappes sont déclarés : afficher l'**effet de plan** (deff) des principales proportions et la taille d'échantillon effective (n / deff) (Kish, 1965).
- Contrôle R : `survey::svymean(..., deff = TRUE)`.

### 1.7 Indice composite
- Dans le projet guidé et l'analyse libre : bouton « Construire un indice » à partir de plusieurs variables quantitatives ou ordinales, au choix : (a) moyenne des scores centrés réduits ; (b) score sur le premier axe d'une ACP (module existant), avec la part de variance expliquée et les corrélations des variables à l'axe. Toujours : alpha de Cronbach des composantes, tableau de construction (variables, sens, poids), avertissement si une composante est corrélée négativement aux autres.
- L'indice devient une nouvelle variable utilisable dans les analyses, et sa construction est inscrite au carnet de décisions (avenant 1, § 3.2).
- Contrôle R : `scale()`, `prcomp()`.

## 2. Liste de la version 4.5 (à ne pas commencer maintenant)

À ajouter à la liste déjà prévue par l'avenant 1 (survie, modèles mixtes étendus, multinomiale, ANOVA factorielle et ANCOVA, permutation, coût-efficacité) :
- **analyse factorielle des correspondances (AFC)** et **analyse des correspondances multiples (ACM)**, très utilisées dans les mémoires francophones de sciences sociales, avec la typologie qui en découle ;
- **consolidation de la classification** : CAH de Ward suivie de k-means ;
- **score de propension** (appariement, pondération) pour l'évaluation d'impact ;
- **imputation multiple** des données manquantes, en analyse de sensibilité ;
- **effets d'interaction** déclarés dans le modèle (avec test du rapport de vraisemblance) et **effets non linéaires** (terme quadratique, splines) ;
- **données de panel** : effets fixes et effets aléatoires ;
- **ARIMA** et corrélogramme pour les séries temporelles, en complément des modèles actuels ;
- **inégalités** : indice de Gini, courbe de Lorenz, indices de pauvreté de Foster-Greer-Thorbecke.

## 3. Exclusions

Variables instrumentales et endogénéité, modèles VAR et causalité de Granger, apprentissage automatique (arbres, forêts, boosting), analyse de textes, méthodes bayésiennes : hors du champ de PaluAlerte. Le modèle probit n'est pas ajouté : il fait double emploi avec le logit pour l'usage visé.

## 4. Tests et compte rendu

Chaque calcul nouveau est vérifié contre R. Compte rendu : bilan des tests en première ligne, fichiers modifiés, captures, limites, puis demande d'accord pour le commit.
