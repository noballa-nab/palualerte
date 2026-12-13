# Architecture de PaluAlerte (guide pour les développeurs)

## Principe
Une seule page HTML, sans serveur d'application : tout le calcul se fait dans le navigateur. Un Worker Cloudflare sert la page et relaie, avec une liste blanche et un cache de 24 heures, les sources publiques. Les fichiers de l'utilisateur ne quittent jamais son ordinateur.

## Assemblage
`build.sh` concatène, dans cet ordre, l'en-tête HTML et les modules JavaScript de `src/`, puis insère la page dans `worker_src.js` à la place de `__HTML__`. L'ordre compte : un module n'utilise que des fonctions définies avant lui, sauf au moment de l'exécution (après chargement de la page).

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
Chaque réponse valide des sources est aussi copiée dans KV ; si une source tombe, la copie est servie avec l'en-tête `x-copie-serveur`.

## Ajouter un indicateur ou une source
1. Ajouter la route dans `target()` de `worker_src.js` (liste blanche stricte).
2. Ajouter le contrôle de format dans `schemaCheck` (`p9_live.js`) et un test dans `runDiagnostic` (`p12_v32.js`).
3. Écrire le calcul, puis un test dans `tests/run_tests.js` et sa vérification dans `tests/verifier_contre_R.R`.
4. Ajouter la référence dans `REFS` (`p7_pages.js`) et sa clé dans `REFKEY` (`p12_v32.js`).

## Tests
- Calculs : `tests/` (24 comparaisons avec R).
- Interface : les tests de bout en bout ont été faits avec Playwright et des sources simulées ; ils ne sont pas inclus car ils dépendent de l'environnement de développement.
