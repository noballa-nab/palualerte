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

## Validation des calculs
Tous les calculs statistiques sont comparés à R (packages `stats`, `survey`, `lme4`) :
```
cd tests
node run_tests.js
Rscript verifier_contre_R.R
```
Résultat attendu : 24 tests réussis, écarts inférieurs à 10⁻⁶ (10⁻³ pour `glmer`, limité par la tolérance de son optimiseur). Voir `docs/VALIDATION.md` pour la validation de terrain.

## Construire et publier
```
sh build.sh        # produit dist/index.html et dist/worker.js
```
Publier `dist/worker.js` dans un Worker Cloudflare (« Edit code », coller, « Deploy »). Pour l'espace de l'auteur : espace KV lié sous le nom `DATA` et secret `ADMIN_KEY`. Détails : `docs/ARCHITECTURE.md`.

## Organisation du dépôt
| Dossier | Contenu |
|---|---|
| `src/` | Code source (un fichier par module) et relais Cloudflare (`worker_src.js`) |
| `dist/` | Application assemblée, prête à publier |
| `tests/` | Validation des calculs contre R |
| `scripts/` | Scripts R : extraction CHIRPS, préparation des fichiers EDS, grilles climatiques, modèles de fichiers |
| `docs/` | Architecture, protocole de validation, guide de publication |

## Données et éthique
Les fichiers importés par l'utilisateur ne quittent pas son ordinateur. Les fichiers individuels des EDS ne doivent jamais être publiés (conditions de The DHS Program) : le serveur les refuse. Les données DHIS2 ne sont publiées qu'avec l'autorisation du programme national de lutte contre le paludisme.

## Auteur et citation
**Moriba Maomou**, Université de Labé (Guinée) — ORCID [0009-0009-9438-5127](https://orcid.org/0009-0009-9438-5127) — noballa2025@gmail.com.
Conception, direction scientifique et validation : Moriba Maomou. Programmation réalisée avec l'assistance de Claude (Anthropic), sous la direction de l'auteur. Voir `CITATION.cff` pour citer.

## Licences
Code : MIT (`LICENSE`). Documentation et rapports : CC BY 4.0. Les données restent soumises aux conditions de leurs producteurs (OMS, NASA, The DHS Program, geoBoundaries, Climate Hazards Center).
