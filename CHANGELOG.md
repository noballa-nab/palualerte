# Journal des versions

## 4.4 (en préparation, publiée après la clôture de l'évaluation)

### Export Word et rapport académique (étape C, décembre 2026)
- **Export Word intégré (C1)** : bibliothèque docx 8.5.0 incluse dans la page (aucune requête réseau pendant l'export) ; styles Titre et Légende, légendes « Tableau n » et « Figure n » en champs SEQ, table des matières et listes des tableaux et des figures, tableaux modifiables en trois filets, figures PNG 300 dpi ; présélections de police et d'interligne ; contrôle automatique de chaque fichier Word (`tests/essai_docx.js`, `tests/verifier_docx.py`).
- **Contrôle de la qualité des données (C2a)** : doublons, codes de non-réponse, bornes de l'auteur ou contraintes Kobo, règles entre variables, valeurs extrêmes de Tukey, dates hors période ; point 0 du rapport avec diagramme de flux (STROBE, point 13) ; recodage et exclusion seulement avec l'accord de l'auteur.
- **Carnet de décisions analytiques (C2b à C2d)** : journal horodaté des choix (fichier et empreinte, types, contrôle, tests retenus et pourquoi, modèle), sans identifiant ; annexe du rapport et fichier texte.
- **Formats mémoire, thèse et article (C3a, C3b)** : en thèse, numérotation par chapitre et par annexe (Tableau 3.2, Tableau A.1), annexes A à C après les Références ; liste des sigles en thèse et en mémoire ; ligne « Réalisation » sous les figures ; grands tableaux en paysage ; un seul tableau descriptif des variables quantitatives ; colonne « p ajusté » (Holm en article et en thèse, Benjamini-Hochberg au choix), avec la conclusion après ajustement.
- **Nouvelles analyses (C3c)** : IC de Wald de l'indice de Youden, IC exacts de Clopper-Pearson, rapports de vraisemblance ; plan d'étude du tableau 2 × 2, (1 − RR) × 100 ou (1 − OR) × 100 appelé « efficacité » seulement pour un essai ou une cohorte, NNT ou NNTH avec l'IC d'Altman ; score CAP à seuils déclarés par l'auteur ; test de Ljung-Box sur les résidus des modèles de série.
- **Type d'étude et grille de rédaction (C3d)** : 11 types dans le cadre du document ; grilles STROBE, STARD 2015, CONSORT 2025 (numéros de la grille 2025), TREND et RECORD ; « présent » seulement si l'élément figure dans le rapport ; analyses attendues cochées d'après le texte, manques rappelés dans la discussion ; phrase « Type d'étude déclaré : … ; grille appliquée : … » et correction d'un clic ; type saisi en texte libre reconnu par mots-clés (le mot « questionnaire » seul ne désigne plus une validation de questionnaire).
- **Avant le dépôt (C3e)** : plan d'analyse daté exporté en Word depuis le projet guidé ; paragraphe « Résultats pour le résumé » (120 mots au plus) ; renvois « (Tableau n et Figure n) » ; relecture automatique (renvois, numérotation, chiffres, références, champs à compléter, analyses attendues) avec rapport de contrôle exportable ; PaluAlerte dans la liste des références.
- **Références ajoutées, vérifiées sur Crossref, PubMed ou JSTOR** : Simel 1991, Laupacis 1988, Altman 1998, Orenstein 1988, Ljung et Box 1978, Hopewell 2025 (CONSORT 2025), Des Jarlais 2004 (TREND) ; logiciel PaluAlerte (titre et DOI de `CITATION.cff`). Déjà présentes et désormais citées : Tukey 1977, Holm 1979, Benjamini et Hochberg 1995 (doublon de Tukey retiré de la liste).
- **Tests** : 192 contrôles contre R (29 de plus depuis le début de l'étape C : p.adjust, epiR::epi.tests et epi.2by2, Box.test, score CAP) ; 375 contrôles des fichiers Word sur 10 documents (rapport en français et en anglais, contrôle des données, calculateur, mémoire, thèse, article, article corrigé, relecture, plan d'analyse).
- **Documentation et essai complet (C3f)** : guide « Analyse et rapport », page Méthodes et journal des versions en français et en anglais ; essai de bout en bout dans les deux langues (`docs/VALIDATION.md`).
- Spécifications de la version 5.0 ajoutées sans traitement : `docs/SPEC_avenant_7.md` à `docs/SPEC_avenant_11.md`.

### Code R, SPSS et Stata du rapport (étape D, décembre 2026)
- **Corrections après l'essai en ligne de l'auteur (D0)** :
  - colonne « p ajusté » (Holm) automatique dès que plus de 10 tests portent sur la même variable dépendante, quel que soit le format (avant : article et thèse seulement) ;
  - « Analyse statistique » découpée en sous-parties numérotées (contrôle des données, description des variables, analyse bivariée, modèle multivarié, données manquantes, présentation des résultats) ;
  - projet guidé : « Résultats pour le résumé » donne l'effectif puis le résultat de chaque hypothèse (effet, IC 95 %, p, conclusion) ;
  - forme tableau / figure : règle commune affichée dans la barre ; les points dont la forme a été choisie à la main (choix mémorisé dans le navigateur) sont listés, avec un bouton pour revenir à la règle commune ;
  - format article : figure bivariée seulement pour les associations significatives (les autres en texte, figure au choix ; option « texte seul » dans le menu du point) ;
  - Word : une cellule commençant par « < » (« < 0,001 ») n'est plus effacée (colonne p vide pour H1, H3 et H4 dans l'exemple Éducation) ;
  - projet guidé : références types gardées seulement si leur auteur est cité ; phrase et référence de Moran retirées sans colonne de zones géographiques ; annexe « Contrôle des données » placée juste après les Références ;
  - tests : 3 cas Word de plus (exemples Éducation et Guinée, formes choisies à la main), 17 contrôles nouveaux.
- **Code R des points descriptifs (D1)** : chaque point qualitatif, ordonné, à choix multiple, quantitatif et chaque échelle porte son code R (lecture du fichier d'origine en texte, recodages de l'audit, ordre des modalités, IC de Wilson par `prop.test`, plan de sondage avec survey, alpha de Cronbach et IC de Feldt, figure ggplot2 `theme_classic`) ; tableaux rangés dans `TAB` sous le numéro du rapport ; annexe « Code R » (annexe D en thèse ; par défaut en thèse et en mémoire, au choix ailleurs) et bouton « Code R (.R) ».
- **Correction d'arrondi (D1)** : pourcentages et % cumulés arrondis à partir de leur valeur exacte (69/240 = 28,75 % donne désormais 28,8 et non 28,7 ; % cumulé calculé sur les effectifs et non par somme de pourcentages).
- **Tests (D1)** : `tests/essai_code_R.js` puis `tests/verifier_code_R.R` exécutent le code R de cinq rapports fictifs (césarienne en thèse et en anglais, Likert en mémoire, enquête pondérée à grappes et strates, projet Éducation avec échelle) et comparent 35 tableaux cellule par cellule : 61 contrôles réussis ; contrôles Word de l'annexe (annexe D en thèse, annexe en mémoire, absente en article) ; 506 contrôles Word au total après D0.

- **Après D1 : deux corrections demandées par l'auteur** :
  - export Word : le défaut des cellules commençant par « < » est corrigé partout (la reconnaissance des balises exige « < » suivi d'une lettre ou de « / ») ; nouveau contrôle : autant de « < 0,001 » dans chaque Word d'essai que dans le rapport affiché (14 documents, dont un calculateur 2 × 2 avec p < 0,001) ;
  - contrôle des données : une valeur négative n'est plus une erreur en soi (indice SPI, anomalies, soldes) ; seuls les effectifs négatifs (cas, décès, tests, population) donnent un avertissement à vérifier ; les bornes de l'auteur et les contraintes Kobo restent la règle (audit).
- **Code R des analyses (D2)** : tableau de synthèse bivarié et un point par variable (khi-deux, Fisher, Fisher-Freeman-Halton, t de Welch, Mann-Whitney, ANOVA de Welch avec Games-Howell, Kruskal-Wallis avec Dunn, Pearson, Spearman, Kendall, tendance de Cochran-Armitage, OR bruts, version pondérée avec survey, colonne « p ajusté ») ; modèle multivarié (logistique, Poisson à variance robuste, Poisson ou binomiale négative, linéaire avec HC3, pondéré, modèle réduit) ; régression ordinale (`MASS::polr`, test de Brant) ; Mantel-Haenszel (Woolf, Robins-Breslow-Greenland, Breslow-Day et Tarone) ; données appariées (McNemar, Stuart-Maxwell, t apparié, Wilcoxon, Kappa simple ou pondéré, ICC, Bland-Altman). Le test est choisi dans R par les mêmes règles que dans le rapport.
- **Défauts trouvés par la comparaison avec R (D2)** :
  - tableau de synthèse bivarié d'une variable dépendante quantitative : la valeur p d'une variable qualitative était placée sous « Taille d'effet » et la taille d'effet était perdue ;
  - modèle binomial négatif du rapport multivarié : paramètre de dispersion estimé par maximum de vraisemblance (`nbML`, comme `MASS::glm.nb`) au lieu de la méthode des moments, dont les erreurs types différaient de R ;
  - test de Brant : déclaré non calculable quand une régression binaire successive est en séparation (erreur type ≥ 8) ; son résultat dépendait de l'arrêt des itérations (et le tableau montrait des OR « 0,00 ») ;
  - pourcentages des tableaux bivariés, stratifiés et appariés arrondis à partir de leur valeur exacte, comme en D1.
- **Tests (D2)** : 17 rapports fictifs dans `essai_code_R.js` (dont variable dépendante quantitative, petits effectifs, Poisson robuste, comptages Poisson et binomiale négative, HC3, ordinale, Mantel-Haenszel, données appariées en format long) ; nouveaux fichiers `donnees_petits_effectifs_fictives.csv` et `donnees_comptages_fictives.csv` ; 224 contrôles du code R réussis (tableaux identiques cellule par cellule, figures ggplot2 construites).

- **Après D2 : trois points demandés par l'auteur (D2 bis)** :
  - estimation sur domaine dans toute l'application : avec un plan de sondage, un calcul sur une partie des observations (pourcentage d'un sous-groupe, réponses renseignées d'une variable, observations complètes d'un test ou d'un modèle) garde le plan complet ; les grappes sans le sous-groupe comptent pour zéro et les degrés de liberté sont ceux du sous-groupe, comme `subset()` du paquet survey (avant : plan reconstruit sur le sous-groupe seul, d'où des intervalles faux, trop étroits ou trop larges selon les cas) ; corrigé dans le rapport académique, la page Analyse et le modèle climat EDS ; le code R de l'annexe utilise `subset()` ;
  - nouveaux jeux fictifs : enquête à 4 strates et 24 grappes où le milieu urbain manque dans des grappes entières et dans une strate (`donnees_enquete_domaines_fictives.csv`) ; délais très asymétriques dans trois centres, qui exercent le test de Kruskal-Wallis et les comparaisons de Dunn (`donnees_kruskal_fictives.csv`) ;
  - test exact de Fisher-Freeman-Halton : la valeur p est dite estimée par simulation, avec le nombre de répétitions (20 000) et la graine (2026), dans la raison du test, la note du tableau et les Méthodes ; ligne ajoutée à la traçabilité quand le test est utilisé.

- **Aucun degré de liberté (après D2 bis)** : quand les observations d'un modèle pondéré comptent trop peu de grappes pour le nombre de paramètres (grappes − strates + 1 − paramètres < 1), PaluAlerte n'invente plus un degré de liberté : valeur p « non calculable (trop peu de grappes pour le nombre de paramètres) », OR avec « IC non calculable », comme R (`df.residual = 0`) ; la raison figure dans la prudence du point bivarié, dans les phrases et dans la note du modèle (rapport académique et page Analyse) ; nouveau jeu fictif `donnees_enquete_peu_grappes_fictives.csv` (3 strates de 2 grappes), test contre R et rapport d'essai du code R.
- **Analyse complète R (D3)** : `analyse_complete.R` refait tout le rapport et écrit `sortie_R/` (`sortie_console.txt` par `sink`, tableaux dans l'ordre et sous les numéros du rapport ; `tableaux/*.csv` ; `figures/*.png` à 300 dpi ; pas de `Rplots.pdf`) ; bouton « Analyse complète R (ZIP) » dans la barre du format académique (script, fichier de données lu par PaluAlerte, carnet de décisions, LISEZMOI, empreintes SHA-256) ; le paquet de reproductibilité du projet guidé contient désormais `analyse_complete.R` à la place de l'ancien `analyse.R`, qui ne reprenait pas les tableaux du rapport ; nouveau contrôle `tests/verifier_sortie_R.R` : lance le script par Rscript pour huit rapports (dont le projet guidé et un rapport en anglais) et compare chaque CSV au tableau du rapport, l'ordre de la console et la résolution des figures.

- **Après l'essai en ligne de D3** : forest plots du code R tracés avec `geom_errorbar(orientation = "y")` au lieu de `geom_errorbarh`, dépréciée dans ggplot2 4.0 (message d'avis sous R 4.6.2) ; nouveaux contrôles : aucun avis de dépréciation pendant l'exécution des scripts d'essai, ni dans R (`verifier_code_R.R`) ni par Rscript (`verifier_sortie_R.R`, toutes les dépréciations rendues visibles par `lifecycle_verbosity = "warning"`).

- **Paquet « Analyse complète R » complet** : le ZIP contient aussi le rapport au format Word (`rapport.docx`) et, pour le projet guidé, le plan d'analyse (`plan_analyse.docx`) s'il a été exporté : PaluAlerte garde dans le projet une copie du plan au moment de son export et le refait avec sa date d'origine ; LISEZMOI réécrit (à quoi sert chaque fichier, puis mode d'emploi en quatre étapes) ; empreintes SHA-256 de tous les fichiers, LISEZMOI et documents Word compris ; le contrôle `verifier_sortie_R.R` décompresse le ZIP produit par le bouton lui-même, vérifie les fichiers, les empreintes, le LISEZMOI et les documents Word, puis lance le script depuis le paquet décompressé.

- **SPSS et Stata, étape D4a** : nouveau module `src/p40_spss_stata.js` ; `analyse.sps` et `analyse.do` dans les deux paquets ZIP ; lecture du même fichier en texte, mêmes valeurs manquantes et mêmes décisions d'audit, libellés des variables et des modalités ; variables qualitatives et à choix multiple (effectifs, %, IC de Wilson par formule dans SPSS, `ci proportions, wilson` dans Stata), variables quantitatives (G1 et G2 corrigés, quartiles n° 7, IC exact de la médiane, Shapiro-Wilk), tests bivariés non pondérés (khi-deux, Fisher, Fisher-Freeman-Halton exact, t de Welch, Mann-Whitney avec correction de continuité dans Stata, ANOVA de Welch, Kruskal-Wallis, Pearson, Spearman) ; SPSS encadré par `PRESERVE` et `RESTORE` (point décimal imposé pendant la syntaxe seulement) ; les autres points renvoient au script R (D4b et D4c) ; nouveau contrôle `tests/verifier_spss_stata.py` : lance Stata 16 et SPSS 26 en mode commande sur les rapports d'essai et compare chaque valeur à celle du rapport (Stata : lignes « » … = valeur » ; SPSS : nombres des tableaux, sortie OMS demandée par le contrôle seulement) ; écart connu du `swilk` de Stata comparé avec une tolérance adaptée.

- **SPSS et Stata, étape D4c : enquêtes pondérées** : `analyse.sps` et `analyse.do` traduisent les points pondérés (répartition d'une variable qualitative avec IC logit, effet de plan et n effectif ; croisements avec proportions par modalité, OR bruts et test de Wald ; modèles logistique, Poisson et linéaire avec effets bruts). Plan de sondage déclaré une fois (`CSPLAN ANALYSIS`, `svyset … singleunit(certainty)`) ; estimation sur domaine par `subpop()` (Stata) et `SUBPOP` ou `DOMAIN` (SPSS), comme la correction de l'étape D2 bis ; degrés de liberté du sous-groupe donnés à Stata par `dof()` (programme `ddl_dom`) ; effet de plan par rapport à un tirage simple avec remise dans le sous-groupe (`estat effects, srssubpop`, `SRSESTIMATOR TYPE=WR`) ; test de Wald non ajusté (`test …, nosvyadjust`, `TYPE=CHISQUARE` dans SPSS, W = q × F). Les rapports `enquete_domaines_fr`, `enquete_peu_grappes_fr` et `enquete_ponderee_fr` sont désormais entièrement traduits. Le vérificateur ignore la note générale de Complex Samples sur le fichier de plan, et l'avertissement « matrice de covariance singulière » dans les seuls points annoncés « non calculables » (moins d'un degré de liberté).

- **SPSS et Stata, étape D4b (suite)** : `analyse.sps` et `analyse.do` traduisent maintenant les modèles (logistique, Poisson à variance robuste, Poisson, binomiale négative, linéaire avec ou sans HC3 ; effets bruts sur les mêmes observations), la régression ordinale (`ologit`, `PLUM`) et ses régressions binaires successives, Mantel-Haenszel (`cc`, `CROSSTABS … CMH`), les données appariées aux formats large et long (McNemar, Stuart-Maxwell, t apparié, rangs signés de Wilcoxon, Kappa simple et pondéré, ICC(A,1) et ICC(C,1), Bland-Altman), l'alpha de Cronbach (échelles et score CAP, avec IC de Feldt), les points du score CAP, les options des questions à choix multiple, le test de tendance de Cochran-Armitage et les comparaisons de Games-Howell et de Dunn (Holm). Sans commande native, la statistique est calculée par sa formule (Cochran-Armitage, Games-Howell avec `tukeyprob` et Dunn dans Stata ; Stuart-Maxwell et Dunn par `MATRIX` dans SPSS). Écarts connus, commentés dans les fichiers et décrits dans `docs/VALIDATION.md` : HC0 de Stata ramené de N / (N − 1) ; erreurs types de la binomiale négative (`GENLIN`) et de l'ordinale (`PLUM`) non comparées dans SPSS ; Kappa pondéré absent de SPSS 26 ; pas de correction de continuité dans le Wilcoxon de SPSS. `SET MXLOOP` relevé le temps de la syntaxe (rétabli par `RESTORE`). Nouveaux jeux fictifs `tests/donnees_anova_fictives.csv` (ANOVA de Welch, Games-Howell) et `tests/donnees_appariees_large_fictives.csv` (paires au format large). Test des rangs signés de Wilcoxon : différences arrondies à 9 décimales avant le classement, pour que les vrais ex aequo de mesures décimales (1,2 et 1,2000000000000002) soient reconnus comme tels, comme dans SPSS ; même arrondi dans le code R et dans Stata ; nouveau contrôle contre R sur des données à une décimale. Code R : moitiés négatives arrondies en s'éloignant de zéro, comme le rapport (−0,175 → −0,18).

- **SPSS et Stata, étape D4b : test de Shapiro-Wilk** : le do-file lance `swilk, noties`. PaluAlerte suit l'implémentation de R (algorithme AS R94 de Royston, 1995), comme SPSS ; `swilk` emploie les mêmes coefficients mais donne par défaut aux ex aequo leur rang moyen, d'où les écarts relevés en D4a (jusqu'à 0,08 sur W). Avec `noties`, W et p sont identiques à R : la tolérance particulière est supprimée. Explication ajoutée dans les Méthodes et dans `docs/VALIDATION.md`.

- **SPSS et Stata, étape D4b (variables calculées)** : les variables calculées par PaluAlerte sont recalculées dans `analyse.sps`, `analyse.do` et le code R (§ 3 de chaque fichier), à partir des colonnes du fichier et avec leur définition en commentaire : score d'échelle (moyenne des items, items inversés min + max − x, au moins la moitié des items renseignés), score CAP (100 × bonnes réponses / k) et ses trois niveaux, indice composite (moyenne des z, ou premier vecteur propre de la matrice de corrélation par MATRIX dans SPSS et `pca` dans Stata, même règle de signe), arrondi à 6 décimales, et ses quintiles (quantiles de type 7). Ces variables entrent donc dans les tableaux descriptifs et bivariés des trois logiciels au lieu d'être sautées. Contrôle : n, moyenne, écart-type, minimum, maximum, somme ligne × valeur et effectifs par modalité, comparés au rapport (118 valeurs) ; deux nouveaux rapports d'essai (indice ACP avec quintiles et indice z sur les césariennes fictives ; projet guidé avec score d'échelle, score CAP et indice ACP, fichier `tests/donnees_education_cap_fictives.csv`) ; le contrôle échoue si une variable calculée n'est pas recalculée. `set varabbrev off` dans le do-file (puis réglage d'origine rétabli) ; tolérance stricte du `swilk` de Stata réservée aux variables sans ex aequo.

### Méthodes complémentaires
- Taille d'échantillon et puissance : proportion, moyenne, deux proportions, deux moyennes (Student non centrale), effet de plan, population finie, non-réponse.
- Adéquation des modèles dans le rapport du projet : surdispersion, résidus de Pearson, Hosmer-Lemeshow, AUC, événements par variable, Breusch-Pagan, distance de Cook, VIF.
- Typologie : ACP et classification de Ward, carte des groupes pour les préfectures.
- Typologie, corrections : axes du plan factoriel élargis (marge de 10 %) pour ne couper ni point ni nom ; couleurs de la légende des cartes imprimées (print-color-adjust) ; corrélations de tous les axes de valeur propre ≥ 1 (critère de Kaiser) ; groupe d'une seule unité signalé comme valeur atypique à vérifier.
- Différence de différences sur les unités d'un export DHIS2 (binomiale négative à effets fixes, test des tendances avant, script R avec erreurs types par grappes).
- 18 contrôles supplémentaires contre R (power.prop.test, power.t.test, lmtest, car, prcomp, hclust, glm.nb).

### Adoption par les institutions
- Import direct des exports bruts de DHIS2 (format long ou tableau croisé), avec affichage de la correspondance entre éléments de données et variables.
- Bulletin épidémiologique mensuel automatique (2 pages) : chiffres clés, seuil d'alerte OMS, courbe de 24 mois, situation par unité d'organisation, qualité des données, actions à valider ; export Word, PDF et WhatsApp.
- Mention vérifiée de la souveraineté des données sur l'accueil, le module district et l'analyse.
- Corrections après essai sur l'export DHIS2 fictif : étiquette du seuil OMS du bulletin (moyenne + 2 écarts-types, et non 3e quartile) ; titre « Méthodes d'alerte sur la période de validation » et page Méthodes (validation sur 36 mois au plus) ; prévision du mois suivant (médiane, IC 95 %, probabilité de dépasser le seuil, niveau proposé et seuils de décision de Vigilance et d'Alerte) et actions associées dans le bulletin ; série interrompue : mois proposé au milieu de la série quand aucun mois MILDA n'est indiqué.

### Priorité 2 des propositions d'amélioration
- Calculateurs épidémiologiques : tableau 2 × 2 (RR, OR, différence de risques, fractions attribuables, khi-deux, Fisher), test diagnostique (sensibilité, spécificité, valeurs prédictives, rapports de vraisemblance, IC exacts) et courbe ROC (AUC, IC de DeLong, seuil de Youden), méta-analyse (effet fixe, DerSimonian-Laird, I², intervalle de prédiction, test d'Egger, forêt).
- Foyers locaux : Moran local (LISA) et Getis-Ord Gi*, correction de Benjamini-Hochberg, sur la carte de la surveillance de routine.
- Séries temporelles interrompues dans le module district (binomiale négative segmentée, Fourier, contrefactuel) et script R (Newey-West, DLNM).
- Paquet de reproductibilité du projet d'analyse : données, dictionnaire, projet, script R, empreintes SHA-256.
- Mode hors ligne (`/sw.js`) et partage WhatsApp déclenché par l'utilisateur.
- Sources de contexte : Malaria Atlas Project, WorldPop, OMS Malaria Threats Map.
- Score de qualité des données par territoire (complétude, cohérence, valeurs aberrantes, fraîcheur, doublons).
- Fin de la priorité 1 : avertissement sous 30 observations, source et version des limites sous chaque carte.
- 33 nouveaux contrôles contre R (epiR, pROC, metafor, spdep, MASS).

### Projet d'analyse : toutes les disciplines (phase D)
- Choix du domaine (santé publique, éducation, sciences sociales, environnement, économie, agriculture, autre) : points à discuter et grille de rédaction adaptés (APA JARS hors santé).
- Réponses Likert reconnues et codées de 1 à k ; scores d'échelle (moyenne, items inversés) avec alpha de Cronbach, corrélation item-reste et alpha si l'item est retiré.
- Hypothèses à variables qualitatives : khi-deux ou Fisher, V de Cramér, régression logistique avec modalité de référence (OR par modalité), Kruskal-Wallis complété par l'ANOVA et ε².
- Graphiques : histogrammes, barres de pourcentages, médiane et écart interquartile par groupe, barres empilées à 100 %, nuages de points avec tendance, barres divergentes des items Likert ; repris dans les diapositives et le poster.
- Toutes les formes de graphiques, avec un sélecteur sous chaque figure : barres, anneau, secteurs, histogramme, boîte à moustaches, valeurs individuelles, fonction de répartition, moyennes et IC 95 %, barres groupées ou empilées, nuage de points, moyennes par classe, courbe avec IC 95 %, pyramide des âges, diagramme en forêt (OR et RR ajustés). La forme recommandée est proposée par défaut ; une forme moins adaptée affiche une mise en garde. Le choix est repris dans la légende, le rapport Word, les diapositives et le poster.
- Second exemple « Éducation » (240 étudiants, données fictives) ; 7 nouveaux tests contre R (35 au total).
- Surveillance de routine 2024 des 38 districts sanitaires de Guinée (Annuaire des statistiques sanitaires 2024 du MSHP, tableaux 5 et 26) : carte, intervalles de confiance (Byar, Wilson), contrôle qualité, indice de Moran, export CSV, lien vers la confrontation des sources.
- Fiches des indicateurs (bouton ⓘ) : définition, numérateur, dénominateur, nature de l'information, source, référence, limites et citation du résultat. Définitions rédigées par l'auteur à partir du manuel de l'OMS (2025) et du Guide to DHS Statistics (2023) ; définitions du DHS Program citées entre guillemets.
- Contrôle qualité de tout fichier déposé (doublons, valeurs négatives ou impossibles, cas supérieurs aux tests, dates futures, mois manquants) ; le serveur archive la version précédente au lieu de l'écraser.
- Dossier de preuve du signal dans le module District (cas, tests, positivité, complétude ; explication et vérifications proposées ; fiche de suivi).
- Cadre académique des rapports (type de document, titre, question, objectifs, hypothèses) et grilles STROBE, RECORD, GATHER, TRIPOD+AI / EPIFORGE reformulées ; masquage optionnel des effectifs de 1 à 4.
- Projet d'analyse guidé : nature du document, titre, problématique, objectifs et hypothèses ; organisation automatique des données (CSV, Excel, LibreOffice, JSON, dictionnaire facultatif) ; chaque objectif analysé et chaque hypothèse testée (binomiale négative par maximum de vraisemblance, logistique, linéaire, tests non paramétriques, modèle ajusté) ; rapport d'analyse selon la nature du document. Exemple intégré : 34 préfectures, 2024.
- Diaporama de communication (16:9) et poster A0 au format PowerPoint modifiable, notes de l'orateur comprises.
- Lecture des fichiers Stata (.dta, formats 113 à 119) et SPSS (.sav), vérifiée cellule par cellule contre R (haven) ; fusion de deux fichiers par une colonne commune.
- Régression binomiale négative vérifiée contre glm.nb (R, MASS) : 28 tests de validation.
- Note décisionnelle d'une page ; accueil « En un clic » ; section Éthique et protection des données ; bouton « Signaler une anomalie ».
- Validation externe du climat (écart inférieur à 1 % avec une extraction CHIRPS indépendante).

## 4.3.5 (14 décembre 2026)
- Période de collecte de chaque enquête (API DHS) et avertissement de saison, avec la pluie normale des mois de collecte.
- Liens directs vers le questionnaire d'évaluation (#evaluer, #expert).

## 4.3.4 (14 décembre 2026)
- Les mois récents couverts par une série CHIRPS déposée deviennent homogènes et entrent dans le SPI-12 ; ils sont exclus de la comparaison NASA POWER / CHIRPS.
- Script `scripts/chirps_2026.R` : extraction des mois CHIRPS déjà publiés de l'année en cours.

## 4.3.3 (14 décembre 2026)
- Pluie NASA POWER corrigée sur CHIRPS (mise à l'échelle linéaire mensuelle, Teutschbein et Seibert, 2012) hors de la période CHIRPS.
- Mois récents issus des données quotidiennes quasi temps réel de NASA POWER signalés comme provisoires et exclus du SPI-12 et de l'écart à la normale.
- Script `scripts/extraire_chirps_iri.R` : extraction CHIRPS v2.0 par l'IRI Data Library, robuste aux connexions lentes.

## 4.3.2 (13 décembre 2026)
- DOI Zenodo et lien vers le dépôt GitHub dans la page « À propos ».

## 4.3 (décembre 2026)
- Régression logistique mixte (approximation de Laplace, validée contre `glmer`) pour l'analyse multiniveau des régions d'Afrique.
- Sensibilité au délai climatique (1 à 4 mois, 3 mois fixé à l'avance) dans le module EDS individuel.
- Diagnostic complet de toutes les sources et contrôle automatique de leur format.
- Recherche statistique de l'artefact de température 2001–2007 pour tous les pays ; section « Traçabilité » dans chaque rapport.
- Version anglaise complète (aide, méthodes, rapports).
- Parcours guidé selon le profil ; questionnaire d'évaluation intégré (SUS, validité de contenu par des experts).
- Dépôt ouvert : tests de validation contre R, documentation, citation.

## 4.2
Confrontation des sources en trois niveaux ; module EDS individuel avec climat des grappes ; estimation par domaine.

## 4.1
Strates des enquêtes ; CHIRPS ; intervalle de prédiction 2030 ; analyse multiniveau ; évaluation rétrospective de l'alerte ; copies de secours ; tableau du contrôle qualité.

## 4.0
Tous les pays d'Afrique et leurs régions ; onglet Santé publique ; enquêtes pondérées ; espace de l'auteur ; nouvelle présentation.

## 3.x
Relais Cloudflare vers les données réelles ; climat par préfecture pondéré par la surface ; contrôle qualité de la température ; SPI-12 ; module Analyse et rapport.
