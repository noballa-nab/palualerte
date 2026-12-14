# Journal des versions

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
