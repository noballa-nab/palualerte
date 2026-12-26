# PaluAlerte

**Outil ouvert d'alerte précoce et d'analyse du paludisme : district, pays, Afrique.**
*Open tool for malaria early warning and analysis: district, country, Africa.*

Application en ligne : https://palualerte.mmcompteai2026.workers.dev

## Ce que fait l'application
- **Situation par pays et par région** (54 pays d'Afrique, 34 préfectures de Guinée) : estimations de l'OMS, climat par satellite (NASA POWER, CHIRPS), enquêtes démographiques et de santé (API The DHS Program), mises à jour automatiquement.
- **Alerte précoce du district** à partir des cas mensuels DHIS2 : prévisions à 1–3 mois, seuils OMS, évaluation rétrospective (sensibilité, spécificité, score de Brier).
- **Analyses de santé publique** : cibles de la Stratégie technique mondiale, inégalités (SII, RII), analyse multiniveau de toutes les régions d'Afrique (régression logistique mixte).
- **Confrontation des sources en trois niveaux** : données publiées, surveillance annuelle, fichier EDS individuel jumelé au climat des grappes.
- **Analyse de vos données** (enquête pondérée avec grappes et strates, série chronologique, zones) avec rapport Word, PDF et figures 300 dpi.
- **Rapport d'analyse au format académique** (mémoire, thèse, article) : contrôle des données, analyses descriptives, bivariées, multivariées, stratifiées, appariées et ordinales, carnet de décisions, grilles de rédaction, export Word (styles, légendes numérotées, listes des tableaux et des figures), avec le code R, la syntaxe SPSS et le do-file Stata qui refont le rapport.
- **Hors ligne** : la page garde ses bibliothèques et les données consultées ; un fichier unique (`dist/index.html`), joint à chaque version, s'ouvre sans connexion depuis une clé USB.

## Validation des calculs
Chaque calcul statistique est comparé à R ; le code R, la syntaxe SPSS et le do-file Stata des rapports sont exécutés et leurs valeurs comparées au rapport. Les commandes (dans `tests/`) :

| Contrôle | Commandes | Résultat au 26 décembre 2026 |
|---|---|---|
| Calculs contre R | `node run_tests.js`, puis `Rscript verifier_contre_R.R` | 201 réussis, 0 échec |
| Export Word | `node essai_docx.js`, puis `python verifier_docx.py` | 610 réussis, 0 échec |
| Code R du rapport | `node essai_code_R.js`, puis `Rscript verifier_code_R.R` | 328 réussis, 0 échec |
| Paquet « Analyse complète R » | `Rscript verifier_sortie_R.R` | 213 réussis, 0 échec |
| SPSS 26 et Stata 16 | `python verifier_spss_stata.py` | 139 réussis, 0 échec |
| Bibliothèques et mode hors ligne | `node essai_hors_ligne.js` | 52 réussis, 0 échec |
| Thème des figures | `node essai_figures.js` | 27 réussis, 0 échec |
| Essai complet FR et EN (Word et R) | `node essai_complet.js` | 44 réussis, 0 échec |

Détail, tolérances et écarts connus : `docs/VALIDATION.md`, qui décrit aussi la validation de terrain et l'évaluation par les utilisateurs.

## Construire et publier
```
node build.js      # ou sh build.sh ; produit dist/index.html, dist/web.html et dist/worker.js
npx wrangler deploy
```
`dist/index.html` est le fichier unique (toutes les bibliothèques incluses, pour la clé USB et les versions GitHub et Zenodo) ; `dist/worker.js` sert la version découpée (`dist/web.html`), dont les bibliothèques lourdes sont téléchargées en arrière-plan. Pour l'espace de l'auteur : espace KV lié sous le nom `DATA` et secret `ADMIN_KEY`. Détails : `docs/ARCHITECTURE.md` ; publication d'une version : `docs/PUBLIER.md`.

## Organisation du dépôt
| Dossier | Contenu |
|---|---|
| `src/` | Code source (un fichier par module) et relais Cloudflare (`worker_src.js`) |
| `dist/` | Application assemblée, prête à publier |
| `tests/` | Validation des calculs contre R et essais des exports (Word, R, SPSS, Stata, hors ligne, figures) |
| `scripts/` | Scripts R : extraction CHIRPS, préparation des fichiers EDS, grilles climatiques, modèles de fichiers |
| `docs/` | Architecture, protocole de validation, guide de publication, cahier des charges et avenants, feuille de route 2027 |

## Données et éthique
Les fichiers importés par l'utilisateur ne quittent pas son ordinateur. Les fichiers individuels des EDS ne doivent jamais être publiés (conditions de The DHS Program) : le serveur les refuse. Les données DHIS2 ne sont publiées qu'avec l'autorisation du programme national de lutte contre le paludisme.

## Auteur et citation
**Moriba Maomou**, Université de Labé (Guinée) — ORCID [0009-0009-9438-5127](https://orcid.org/0009-0009-9438-5127) — noballa2025@gmail.com.
Conception, direction scientifique et validation : Moriba Maomou. Programmation réalisée avec l'assistance de Claude (Anthropic), sous la direction de l'auteur. Voir `CITATION.cff` pour citer.

## Licences
Code : MIT (`LICENSE`). Documentation et rapports : CC BY 4.0. Les données restent soumises aux conditions de leurs producteurs (OMS, NASA, The DHS Program, geoBoundaries, Climate Hazards Center).
