# Architecture de PaluAlerte (guide pour les développeurs)

## Principe
Une seule page HTML, sans serveur d'application : tout le calcul se fait dans le navigateur. Un Worker Cloudflare sert la page et relaie, avec une liste blanche et un cache de 24 heures, les sources publiques. Les fichiers de l'utilisateur ne quittent jamais son ordinateur.

## Assemblage
`node build.js` (ou `sh build.sh`) concatène, dans l'ordre de la ligne `cat p2_i18n.js …` de `build.sh`, l'en-tête HTML et les modules JavaScript de `src/`. L'ordre compte : un module n'utilise que des fonctions définies avant lui, sauf au moment de l'exécution (après chargement de la page). Un module ajouté se place en général juste avant `p7_pages.js`. Deux formes sont produites :

- `dist/index.html`, **fichier unique** avec toutes les bibliothèques de `src/lib/` (Chart.js, docx, JSZip, SheetJS, PptxGenJS) : clé USB, versions GitHub et Zenodo ; c'est lui qu'ouvrent les essais ;
- `dist/web.html`, **version découpée** (`build_web.js`) : Chart.js dans la page, les quatre autres bibliothèques servies par le Worker sur `/lib/` et chargées en arrière-plan par `loadLib` (`p8_fig.js`), qui vérifie leur empreinte SHA-256 avant de les exécuter. `dist/worker.js` contient cette page à la place de `__HTML__` et les bibliothèques à la place de `__LIBS__`.

`src/p20_projet.js` est généré par `python outils/gen_p20.py` à partir de `outils/p20_projet.src.js` et de `outils/exemples/`.

| Fichier | Rôle |
|---|---|
| `p1_head.html` | Styles, structure des onglets (vues `vAccueil`, `vDistrict`, `vPays`, `vAfrique`, `vSante`, `vConfront`, `vAnalyse`, `vDonnees`, `vAide`, `vMethodes`, `vApropos`) |
| `geo_gin.js`, `geo_afr.js` | Contours simplifiés (préfectures de Guinée, pays d'Afrique) |
| `grid_gin.js`, `ctry_cells.js` | Mailles MERRA-2 et poids par préfecture et par pays (produits par `scripts/grid_weights.R` et `scripts/country_cells.R`) ; voisins des pays |
| `p2_i18n.js` | `CONFIG` (version, auteur, ORCID) et textes français/anglais (`T`, fonction `t`) |
| `p3_stats.js`, `p3b_stats2.js` | Statistiques : lois, tests, `glm` (IRLS, poids et plan de sondage), binomiale négative, `svyProp`, `svyDomain`, `svyMeat`, Wald |
| `p4_district.js` | Module District : lecture DHIS2, modèles de prévision, seuils, alerte |
| `p5_pays.js`, `p6_afrique.js` | Niveaux Pays et Afrique (RSI, entonnoir, Moran) ; lecteur des résultats R |
| `p8_fig.js` | Figures, exports Word (docx), PNG 300 dpi, ZIP, impression PDF |
| `p9_live.js` | Accès aux sources (`getLive`), état des sources, contrôle de format (`schemaCheck`), OMS via Our World in Data |
| `p9b_clim.js` | Climat par zone : agrégation des mailles, contrôle qualité, SPI-12, tableau de bord climatique |
| `p10_analyse.js` | Module « Analyse et rapport » (enquête, série, zones) |
| `p11_extra.js` | Rapport du district |
| `p12_v32.js` | Copies de secours locales, Diagnostic, synthèse de l'accueil, méthodes et références des rapports (`withMethods`), traçabilité, aide |
| `p13_country.js` | Pays et régions (geoBoundaries), EDS par pays, onglet Santé publique |
| `p14_v4.js` | Espace de l'auteur, tuiles, sélecteurs de pays |
| `p15_v41.js` | Évaluation de l'alerte, intervalle de prédiction, modèles mixtes (`lmmRI`, `glmmLogit`), analyse multiniveau, CHIRPS, contrôle qualité, parcours guidé |
| `p16_v42.js` | Confrontation des sources (trois niveaux), module EDS individuel et climat des grappes |
| `p17_v43.js` | Questionnaire d'évaluation (SUS, experts) |
| `p18_routine.js` | Surveillance de routine 2024 des districts de Guinée |
| `p19_v44.js` | Fiches des indicateurs, éthique, contrôle à l'import, cadre académique et grilles de rédaction |
| `p20_projet.js` à `p27_methods.js` | Projet d'analyse guidé (`nbML`), Stata, SPSS, fusion et PowerPoint, disciplines, formes de graphiques, calculateurs, foyers locaux, série interrompue, DHIS2, bulletin, typologie, différence de différences |
| `p28_academique.js` à `p34_outils_acad.js` | Rapport académique : barre « Format académique » (`ACAD`), points descriptifs, bivariés, multivariés, stratifiés, appariés, ordinaux, calculateurs au format académique |
| `p35_audit.js`, `p36_carnet.js` | Contrôle de la qualité des données (point 0, diagramme de flux), carnet de décisions analytiques |
| `p37_etude.js`, `p38_depot.js` | Type d'étude et grilles, plan d'analyse, résultats pour le résumé, relecture avant dépôt |
| `p39_rcode.js`, `p40_spss_stata.js` | Code R du rapport et paquet « Analyse complète R » ; syntaxe SPSS et do-file Stata |
| `p7_pages.js` | Références bibliographiques, pages Méthodes et À propos, démarrage |

## Relais Cloudflare (`worker_src.js`)
| Route | Source |
|---|---|
| `/api/power`, `/api/powerm`, `/api/powerc` | NASA POWER : journalier, mensuel, climatologie |
| `/api/owid?slug=` | Estimations de l'OMS via Our World in Data |
| `/api/dhs?ep=data|indicators|surveys|countries` | API The DHS Program |
| `/api/gb?iso=&adm=` | Contours geoBoundaries (métadonnées puis GeoJSON simplifié) |
| `/api/data/list|get|put|del` | Espace de l'auteur (KV `DATA`, secret `ADMIN_KEY` pour écrire) |
| `/api/data/eval`, `/api/data/evals` | Questionnaires d'évaluation (dépôt anonyme, lecture par l'auteur) |
| `/lib/…` | Bibliothèques de la version découpée (mises en cache, immuables) |
| `/sw.js` | Service hors ligne : copie de la page, des bibliothèques et des données déjà consultées ; hors ligne, une donnée jamais vue reçoit une réponse 503 avec l'en-tête `x-hors-ligne` |
Chaque réponse valide des sources est aussi copiée dans KV ; si une source tombe, la copie est servie avec l'en-tête `x-copie-serveur`.

## Ajouter un indicateur ou une source
1. Ajouter la route dans `target()` de `worker_src.js` (liste blanche stricte).
2. Ajouter le contrôle de format dans `schemaCheck` (`p9_live.js`) et un test dans `runDiagnostic` (`p12_v32.js`).
3. Écrire le calcul, puis un test dans `tests/run_tests.js` et sa vérification dans `tests/verifier_contre_R.R`.
4. Ajouter la référence dans `REFS` (`p7_pages.js`) et sa clé dans `REFKEY` (`p12_v32.js`).

## Tests
Les commandes et les résultats attendus sont dans `CLAUDE.md` et `README.md` ; le détail dans `docs/VALIDATION.md`.
- Calculs : `run_tests.js` et `verifier_contre_R.R` (chaque calcul contre sa fonction de référence dans R).
- Rapports : `essai_code_R.js` produit des rapports fictifs dans Chrome sans fenêtre ; `verifier_code_R.R`, `verifier_sortie_R.R` et `verifier_spss_stata.py` exécutent leur code R, SPSS et Stata et comparent chaque valeur.
- Word : `essai_docx.js` et `verifier_docx.py` (structure du document) ; `essai_complet.js` et `verifier_word.ps1` (ouverture dans Microsoft Word, mise à jour des champs et des listes, en français et en anglais ; `--url=` pour l'essai en ligne).
- Interface : `essai_hors_ligne.js` (bibliothèques, service hors ligne, données à la demande) et `essai_figures.js` (thème des figures, code R compris).
