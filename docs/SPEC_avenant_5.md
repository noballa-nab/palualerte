# Avenant n° 5 : séries de routine, alerte et inégalités (version 4.5)

À lire avec les autres documents de `docs/`, dont toutes les règles restent valables : tests contre R, un commit par lot avec l'accord de l'auteur, Worker de test seulement, références vérifiées sur une source primaire.
**Cet avenant concerne la version 4.5**, sauf le lot 1, qui peut être fait pendant l'étape C3 de la 4.4 si l'auteur le demande.

## 0. Origine

Lecture de quatorze articles récents sur le paludisme en Afrique subsaharienne (climat et saisonnalité, prévision, mortalité, charge de morbidité, inégalités). Les articles servent seulement de **liste de méthodes** ; rien n'en est repris. Chaque méthode cite sa publication d'origine, vérifiée sur une source primaire.

Méthodes déjà présentes dans PaluAlerte et confirmées par ces articles : décalage climat-paludisme estimé par corrélation croisée, régressions de Poisson et binomiale négative, seuils d'alerte (moyenne + 2 écarts-types, 3e quartile), facteur d'inflation de la variance, autocorrélation des résidus en figure.

## 1. Lot 1 : adéquation des modèles de série

- Test de **Ljung-Box** sur les résidus des modèles de série temporelle (Ljung et Box, 1978, à vérifier), avec le nombre de retards annoncé ; à côté des fonctions d'autocorrélation (ACF) et d'autocorrélation partielle (PACF) des résidus.
- Phrase : « les résidus ne montraient pas d'autocorrélation résiduelle (Ljung-Box : Q = … ; p = …) » ou mise en garde dans le cas contraire.
- Contrôle R : `Box.test(type = "Ljung-Box", lag = …, fitdf = …)`, `acf()`, `pacf()`.

## 2. Lot 2 : tendance par segments (régression joinpoint)

- Pour une série **annuelle** de taux (incidence, mortalité) : régression log-linéaire par segments, avec 0 à 3 points de rupture choisis par une règle annoncée ; **variation annuelle en pourcentage** (APC) par segment et **variation annuelle moyenne** (AAPC) sur toute la période, avec IC 95 % (Kim et al., 2000 ; Clegg et al., 2009, à vérifier).
- Mise en garde : peu d'années, donc peu de points de rupture ; points de rupture à confronter aux changements d'intervention ou de recueil des données.
- Contrôle R : `segmented::segmented()` sur un modèle log-linéaire, et calcul de l'AAPC recodé.

## 3. Lot 3 : probabilité de dépassement du seuil et courbe ROC de l'alerte

- À partir de la prévision (lot 1 de l'avenant 4), **probabilité que le seuil soit dépassé** le mois ou la semaine suivante.
- Évaluation rétrospective : courbe ROC de cette probabilité par rapport aux dépassements réellement observés, **aire sous la courbe** avec IC 95 %, seuil de probabilité proposé (indice de Youden) avec sensibilité et spécificité.
- Contrôle R : `pROC::roc()`, `pROC::ci.auc()`, `pROC::coords(best.method = "youden")`.

## 4. Lot 4 : importance relative des facteurs climatiques

- Pour une régression linéaire à plusieurs facteurs (par exemple pluie, température, humidité) : part du R² attribuable à chaque facteur par la méthode LMG, qui moyenne sur tous les ordres d'entrée (Grömping, 2006, à vérifier). Limité à 6 facteurs.
- Mise en garde : importance statistique dans ces données, pas effet causal.
- Contrôle R : `relaimpo::calc.relimp(type = "lmg")`.

## 5. Lot 5 : inégalités selon le niveau socio-économique

- Avec les quintiles d'un indice (étape B4d) ou une variable ordonnée de niveau de vie : **indice de concentration** (Wagstaff et al., 1991, à vérifier), **indice de pente des inégalités** (SII) et **indice relatif** (RII), avec IC 95 %.
- Courbe de concentration en figure.
- À ajouter à la liste « inégalités » de la version 4.5 (avenant 2 : Gini, Lorenz, Foster-Greer-Thorbecke).
- Contrôle R : calcul recodé, comparé à `rineq` (ou formule par régression pondérée selon le rang).

## 6. À étudier plus tard (ne pas commencer)

- Modèles à décalages distribués non linéaires (DLNM, paquet R `dlnm`) : utiles pour les effets non linéaires et décalés du climat ; à étudier après la 4.5.
- Synchronie des séries entre districts (corrélation croisée entre zones).

## 7. Exclusions

Modèles bayésiens spatio-temporels (INLA, BYM2, modèles autorégressifs conditionnels), apprentissage automatique (forêts aléatoires), modélisation de la charge mondiale (GBD) et projections âge-période-cohorte bayésiennes, économétrie spatiale de panel, ondelettes : hors du champ de PaluAlerte, conformément aux exclusions déjà fixées (méthodes bayésiennes, apprentissage automatique). Ces articles restent utiles pour la revue de littérature de l'auteur.

## 8. Tests et compte rendu

Chaque calcul nouveau est vérifié contre R. Compte rendu : bilan des tests en première ligne, fichiers modifiés, captures, limites, puis demande d'accord pour le commit.
