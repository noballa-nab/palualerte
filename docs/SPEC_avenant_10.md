# Avenant n° 10 : plans expérimentaux et analyses comparatives (version 5.0)

À lire avec les avenants 6, 7, 8 et 9. Toutes les règles du projet restent valables : chaque calcul vérifié contre R, un commit par lot avec l'accord de l'auteur, références vérifiées sur une source primaire, rien n'est envoyé à un serveur.

Cet avenant comble le dernier grand manque de PaluAlerte : les **expériences** et les **comparaisons**. Jusqu'ici l'outil est surtout fait pour les enquêtes et la surveillance. Les mémoires et thèses de laboratoire, de toxicologie, d'agronomie, d'ingénierie et d'évaluation d'interventions ont besoin des plans expérimentaux.

## 1. Lot 1 : comparaisons de groupes, au complet

Déjà présents : test t de Welch, Mann-Whitney, khi-deux, Fisher, tests appariés, kappa, ICC, Bland-Altman.

À ajouter :

- **ANOVA à un facteur**, avec vérification des conditions (normalité des résidus, homogénéité des variances par Levene et Brown-Forsythe), **ANOVA de Welch** quand les variances diffèrent ; éta-carré et oméga-carré comme tailles d'effet ;
- **tests post-hoc** : Tukey (toutes les paires), **Dunnett** (chaque groupe contre le témoin), Games-Howell (variances inégales), Bonferroni et Holm ;
- **Kruskal-Wallis** avec post-hoc de **Dunn** et correction du choix de l'auteur ; epsilon-carré ;
- **ANOVA à mesures répétées**, avec test de sphéricité de **Mauchly** et corrections de **Greenhouse-Geisser** et de Huynh-Feldt ;
- **Friedman** avec post-hoc de Conover ou de Nemenyi ;
- **McNemar** et **Q de Cochran** pour des proportions appariées à deux temps ou plus ;
- **tests d'équivalence et de non-infériorité** (procédure des deux tests unilatéraux), avec la marge déclarée par l'auteur et justifiée dans les Méthodes.

Contrôle R : `aov`, `oneway.test`, `car::leveneTest`, `TukeyHSD`, `DescTools::DunnettTest`, `PMCMRplus`, `rstatix`, `ez`, `TOSTER`.

## 2. Lot 2 : plans expérimentaux classiques

Le plan est **déclaré par l'auteur** avant l'analyse ; il détermine le modèle, le tableau d'analyse de la variance et les mises en garde.

| Plan | Modèle et sorties |
|---|---|
| Complètement randomisé | ANOVA à un facteur |
| **Blocs randomisés** | ANOVA à deux facteurs sans interaction, efficacité relative du blocage |
| **Factoriel** à deux ou trois facteurs | effets principaux, **interactions**, graphique d'interaction, décomposition des effets simples |
| **Carré latin** | ANOVA à trois sources |
| **Parcelles divisées (split-plot)** | deux niveaux d'erreur, termes d'erreur corrects pour chaque facteur |
| **Croisé (cross-over) 2 × 2** | effets de traitement, de période et rémanent (carry-over), avec mise en garde |
| Groupes parallèles | comparaison simple |
| Avant-après avec témoin | différence de différences, vérification des tendances parallèles |
| Quasi expérimental | mise en garde explicite sur l'absence de tirage au sort |

S'y ajoutent **ANCOVA** (comparaison à covariable égale, avec vérification du parallélisme des pentes) et **MANOVA** quand plusieurs résultats sont mesurés ensemble (statistique de Pillai, puis ANOVA par résultat).

**Contrastes** : comparaisons planifiées déclarées à l'avance (témoin contre moyenne des traitements, tendance linéaire entre doses), préférables aux post-hoc quand les questions sont posées d'avance.

Contrôle R : `aov`, `lm`, `car::Anova` (type II et III annoncé), `emmeans`, `manova`.

## 3. Lot 3 : essais et interventions en santé

- **Génération de la liste de randomisation** : simple, par blocs de taille variable, stratifiée ; graine enregistrée et inscrite dans la traçabilité ; rappel que la liste doit rester inconnue de ceux qui recrutent ;
- **essai randomisé par grappes** : corrélation intra-grappe, effet de plan, taille d'échantillon corrigée, analyse tenant compte des grappes ;
- **stepped wedge** : modèle avec effets de temps et de grappe ;
- **N-of-1** : séries alternées chez un même sujet ;
- **essai séquentiel ou adaptatif** : PaluAlerte n'en pilote pas la conduite ; il produit la présentation des résultats et rappelle que les règles d'arrêt doivent être fixées d'avance ;
- **analyses en intention de traiter et per protocole**, diagramme de flux CONSORT (avenant 9).

Contrôle R : `blockrand`, `lme4`, `clusterPower` pour la taille d'échantillon.

## 4. Lot 4 : dose-réponse et toxicologie

- **Courbes dose-réponse** : modèle logistique à quatre paramètres (Hill), modèle probit de Finney ;
- **CE50, CI50, DL50, CL50** avec intervalle de confiance (méthode delta et bootstrap) ;
- **dose de référence (benchmark dose)** avec sa limite inférieure ;
- correction d'Abbott pour la mortalité témoin (déjà prévue en entomologie) ;
- test de parallélisme entre deux courbes et **puissance relative** d'un produit par rapport à un autre.

Le modèle probit, exclu ailleurs comme simple variante de la régression logistique, est **admis ici**, car il est la méthode de référence en toxicologie depuis Finney. Contrôle R : `drc`, `MASS::dose.p`.

## 5. Lot 5 : validation d'une méthode de laboratoire

- **Exactitude** : biais par rapport à une valeur de référence, taux de récupération ;
- **répétabilité et reproductibilité** : décomposition de la variance (modèle à effets aléatoires), écarts types de répétabilité et de reproductibilité, selon la démarche de la norme ISO 5725, citée sans être reproduite ;
- **linéarité** : droite d'étalonnage, résidus, test de manque d'ajustement ;
- **limites de détection et de quantification** : à partir de l'écart type du blanc et de la pente ;
- **spécificité** : interférences déclarées ;
- **essais interlaboratoires** : z-scores, statistiques h et k de Mandel, tests de valeurs aberrantes de Cochran et de Grubbs ;
- **incertitude élargie** avec son facteur d'élargissement.

Contrôle R : `VCA`, `metRology`, calculs recodés comparés à des exemples publiés.

## 6. Lot 6 : comparaison de deux méthodes de mesure

- **Régression de Passing-Bablok** et **régression de Deming** : pente et ordonnée à l'origine avec intervalles, pour comparer deux appareils ou deux techniques ;
- Bland-Altman déjà présent, complété par les limites d'agrément avec leurs intervalles de confiance et la détection d'un biais proportionnel ;
- **kappa pondéré** (pondérations linéaire et quadratique) pour des catégories ordonnées.

Contrôle R : `mcr`, `irr`, `psych`.

## 7. Lot 7 : comparaisons sans tirage au sort

- **Régression sur discontinuité** : effet au seuil, bande passante déclarée, graphique ;
- **score de propension** : appariement, pondération par l'inverse de la probabilité de traitement, stratification ; **équilibre des covariables** vérifié par différences standardisées avant et après, présenté en figure ;
- **expérience naturelle** : cadre de présentation et mises en garde ;
- série temporelle interrompue et différence de différences : déjà présentes ;
- **graphe causal orienté (DAG)** : outil de dessin pour justifier le choix des variables d'ajustement, avec repérage des variables de confusion, des variables intermédiaires à ne pas ajuster et des colliders. C'est un schéma, non un calcul, et il entre dans la section Méthodes.

Contrôle R : `rdrobust`, `MatchIt`, `WeightIt`, `cobalt`.

## 8. Lot 8 : modèles avancés

- **Modèle linéaire généralisé** complet : binomial, Poisson, **binomial négatif**, gamma, inverse gaussien, modèles **à inflation de zéros** et tronqués, avec choix guidé par la surdispersion ;
- **modèles mixtes** (déjà prévus par l'avenant 1) : effets aléatoires sur l'individu, la grappe, l'établissement ; coefficient de corrélation intra-classe ; convergence et singularité signalées ;
- **équations d'estimation généralisées (GEE)** : alternative aux modèles mixtes pour des données groupées, avec matrice de travail déclarée ;
- **PERMANOVA** et matrices de similarité (Bray-Curtis, Jaccard), avec test d'homogénéité des dispersions, pour les communautés d'espèces ;
- **analyse factorielle confirmatoire** : indices d'ajustement, en complément de l'analyse exploratoire de l'avenant 6.

Contrôle R : `MASS::glm.nb`, `pscl`, `lme4`, `geepack`, `vegan::adonis2`, `lavaan`.

## 9. Lot 9 : taille d'échantillon pour ces plans

Le calculateur actuel est étendu : ANOVA à un et deux facteurs, mesures répétées, essais par grappes (avec corrélation intra-grappe), plans croisés, non-infériorité et équivalence, comparaison de deux courbes dose-réponse, études de concordance. Chaque calcul affiche ses hypothèses et sa référence, et la **puissance a posteriori reste exclue**.

Contrôle R : `pwr`, `clusterPower`, `TrialSize`.

## 10. À étudier plus tard

Méta-analyse en réseau ; modèles d'équations structurelles complets ; plans d'optimisation industrielle (factoriels fractionnaires, Plackett-Burman, surfaces de réponse, Taguchi, plans de mélanges), utiles en génie des procédés mais éloignés du cœur santé et environnement ; inférence causale au-delà du score de propension, de la discontinuité et des DAG.

## 11. Exclusions (inchangées)

Méthodes bayésiennes ; apprentissage automatique, forêts aléatoires comprises ; analyse qualitative et analyse de textes ; traitement d'images et de spectres bruts ; puissance a posteriori. Le modèle probit reste exclu en épidémiologie et n'est admis qu'en dose-réponse (lot 4).

## 12. Tests et compte rendu

Chaque calcul est vérifié contre R, sur un jeu fictif dédié, et chaque plan expérimental reçoit un exemple complet dans la bibliothèque de l'avenant 9. Les références des méthodes (Tukey, Dunnett, Dunn, Mauchly, Greenhouse-Geisser, Finney, Passing-Bablok, Deming, Mandel, Bray-Curtis, Anderson) sont vérifiées sur une source primaire avant d'entrer dans la liste. Compte rendu : bilan des tests en première ligne, fichiers modifiés, captures, limites, puis demande d'accord pour le commit.
