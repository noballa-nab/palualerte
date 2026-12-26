# PaluAlerte : instructions pour Claude Code

## Le projet
PaluAlerte est un outil web ouvert, bilingue (français, anglais), d'analyse et d'alerte précoce du paludisme (district, pays, Afrique), conçu par Moriba Maomou (Université de Labé, Guinée) dans le cadre d'un Master en santé publique (biostatistique et épidémiologie). Code sous licence MIT ; DOI de concept Zenodo 10.5281/zenodo.25162850 ; dépôt GitHub `noballa-nab/palualerte`.

L'auteur n'est pas développeur de métier : expliquez chaque étape simplement, en français, et demandez son accord avant toute action qui publie, déploie ou supprime quelque chose.

## Règles à respecter absolument
1. **Application officielle gelée** : ne jamais déployer sur le Worker `palualerte` (production) avant la clôture de l'évaluation par les experts (au moins 5 experts et 10 utilisateurs, ou le 28 décembre 2026 au plus tard), sauf demande explicite de l'auteur. Les essais se font sur le Worker **`palualerte-test`** (fichier `wrangler.toml`).
2. Sur `palualerte-test`, ne pas envoyer le questionnaire d'évaluation et ne pas publier ni retirer de séries : il partage la base KV `DATA` de la production.
3. **Clé d'administration** : secret Cloudflare `ADMIN_KEY`. Ne jamais l'écrire dans le code, un fichier, un commit ou la conversation.
4. **Données** : jamais de microdonnées individuelles de l'EDS ; le Worker refuse leurs en-têtes. Données DHIS2 seulement avec l'autorisation du PNLP. Ne pas imiter la charte graphique de l'EDS, du PNLP ou de l'OMS ; aucune mention « officiel ».
5. **Pas de plagiat** : définitions rédigées avec nos propres mots et sources citées ; références vérifiées (auteurs, revue, année, volume, pages) avant de les ajouter à `REFS` dans `src/p7_pages.js`.
6. **Chaque nouveau calcul statistique est vérifié contre R** : ajouter le cas dans `tests/run_tests.js` et `tests/verifier_contre_R.R`, puis faire passer tous les tests.
7. Tout texte visible existe en français **et** en anglais (`L('fr', 'en')`, `t('clé')`). En français : espace avant « % », « ; », « : », guillemets « ».

## Architecture
- Application **en un seul fichier HTML** emballé dans un Worker Cloudflare. Les sources sont dans `src/` ; l'ordre d'assemblage est la ligne `cat p2_i18n.js …` de `build.sh` (lue aussi par `build.js`). Un module ajouté doit y être inséré, en général juste avant `p7_pages.js`.
- `src/worker_src.js` : relais Cloudflare (routes `/api/…`, `/lib/…`, `/sw.js` pour le mode hors ligne) ; `__HTML__` est remplacé par la page découpée et `__LIBS__` par les bibliothèques différées (`build_web.js`).
- Deux formes produites par l'assemblage : `dist/index.html`, **fichier unique** avec toutes les bibliothèques (clé USB, joint aux versions GitHub et Zenodo ; c'est lui qu'ouvrent les tests) ; `dist/web.html`, **version découpée** servie par le Worker (Chart.js dans la page ; docx, JSZip, SheetJS, PptxGenJS sur `/lib/`, téléchargées en arrière-plan, empreinte SHA-256 vérifiée par `loadLib` dans `src/p8_fig.js`).
- Liaison KV `DATA` (séries publiées, versions archivées `dsh:nom:date`, évaluations).
- Modules principaux : `p3_stats.js`, `p3b_stats2.js` (statistiques de base : `glm`, tests, `describe`, `normCdf`, `tSf2`…), `p4_district.js` (district, `parseDistrict`), `p18_routine.js` (surveillance 2024), `p19_v44.js` (fiches, contrôle qualité, cadre et grilles de rédaction), `p20_projet.js` (projet d'analyse guidé, `nbML`), `p21_bc.js` (Stata, SPSS, fusion, PowerPoint), `p22`–`p27` (disciplines, graphiques, calculateurs, foyers locaux, série interrompue, DHIS2, bulletin, typologie, différence de différences), `p7_pages.js` (méthodes, références, journal des versions, initialisation).
- `src/p20_projet.js` est **généré** à partir de `outils/p20_projet.src.js` et des exemples de `outils/exemples/` : modifier le fichier `.src.js`, puis lancer `python outils/gen_p20.py`.
- Les rapports suivent l'objet `{ title, subtitle, sections: [{ title, blocks: [{p}|{ul}|{table}|{fig}|{html}] }] }`, affiché par `renderReportHTML` et exporté par `exportBar` (Word, PDF, figures).

## Commandes
- Construire : `node build.js` (ou `sh build.sh` avec Git Bash) → `dist/index.html` (fichier unique), `dist/web.html` et `dist/worker.js`.
- Vérifier la syntaxe : `node --check dist/worker.js`.
- Tests contre R : `cd tests`, puis `node run_tests.js`, puis `Rscript verifier_contre_R.R` (paquets R : MASS, survey, lme4, epiR, pROC, metafor, spdep, car, lmtest, jsonlite ; ggpattern pour l'essai des figures). Résultat attendu : tous « RÉUSSI ».
- Contrôle de l'export Word : `cd tests`, puis `node essai_docx.js`, puis `python verifier_docx.py` (LibreOffice utilisé s'il est installé). Résultat attendu : « Word : N contrôles réussis, 0 échec ».
- Contrôle du code R du rapport : `cd tests`, puis `node essai_code_R.js`, puis `Rscript verifier_code_R.R`. Résultat attendu : « Code R : N contrôles réussis, 0 échec ».
- Contrôle du paquet « Analyse complète R » (après `node essai_code_R.js`) : `Rscript verifier_sortie_R.R`. Résultat attendu : « Sortie R : N contrôles réussis, 0 échec ».
- Contrôle des fichiers SPSS et Stata (après `node essai_code_R.js`, Stata et SPSS installés) : `python verifier_spss_stata.py`. Résultat attendu : « SPSS et Stata : N contrôles réussis, 0 échec ».
- Contrôle des bibliothèques intégrées et du mode hors ligne : `cd tests`, puis `node essai_hors_ligne.js`. Résultat attendu : « Hors ligne : N contrôles réussis, 0 échec ».
- Contrôle du thème des figures (police, légende, niveaux de gris et hachures, code R compris) : `cd tests`, puis `node essai_figures.js`. Résultat attendu : « Figures : N contrôles réussis, 0 échec ».
- Essai complet du rapport académique en français et en anglais (Microsoft Word et R installés) : `cd tests`, puis `node essai_complet.js`. Résultat attendu : « Essai complet : N contrôles réussis, 0 échec ».
- Essai local : ouvrir `dist/index.html` dans le navigateur (les fonctions qui appellent `/api/` ne marchent qu'une fois déployé).
- Déployer sur le Worker de test, **après accord de l'auteur** : `npx wrangler deploy`.

## Façon de travailler
1. Expliquer le plan en quelques lignes et attendre l'accord pour les gros changements.
2. Modifier les sources dans `src/`, construire, vérifier la syntaxe, lancer les tests.
3. Mettre à jour `src/p7_pages.js` (méthodes, références, journal des versions) et `CHANGELOG.md`.
4. Faire un commit Git clair en français ; travailler sur une branche (par exemple `v4.4`) tant que l'évaluation n'est pas close.
5. Publication d'une version (après la clôture) : suivre `docs/PUBLIER.md` (GitHub, puis Zenodo par une release ; mettre à jour `CITATION.cff`).

## Contact public
noballa2025@gmail.com · ORCID 0009-0009-9438-5127
