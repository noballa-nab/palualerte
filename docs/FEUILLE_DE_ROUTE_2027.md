# Feuille de route 2027 de PaluAlerte

Ce document rassemble, version par version, ce que les avenants au cahier des charges (`docs/SPEC_*.md`) prévoient. **Les avenants font foi** : en cas d'écart, c'est l'avenant qui s'applique. Le calendrier est indicatif. Une version n'est publiée que lorsque ses tests contre R passent et que l'auteur a validé son essai en ligne. Les règles du projet (`CLAUDE.md`) valent pour toutes les versions.

État au 26 décembre 2026.

## Calendrier des évaluations

| Évaluation | Version évaluée | Période | Nature | Objectif |
|---|---|---|---|---|
| n° 1 | 4.3.5 (application en ligne actuelle) | clôture le 28 décembre 2026 | formative : repérer ce qu'il faut corriger | au moins 5 experts et 10 utilisateurs, ou clôture au 28 décembre 2026 |
| n° 2 | 4.4 publiée | mi-janvier à fin février 2027 | sommative : juger l'outil publié | 8 experts et 15 utilisateurs |

La 4.4 doit donc être publiée (GitHub et Zenodo) avant la mi-janvier 2027. Pendant l'évaluation n° 2, la version évaluée ne change pas ; la 4.5 se prépare sur sa branche et le Worker de test, sans toucher à la version en ligne.

## Version 4.4 : rapport d'analyse au format académique (en cours de clôture)

- Cahier des charges `SPEC_rapport_academique.md` et avenants 1, 2 et 6 (lots 1 et 2) : étapes A à D terminées ; étape E (bibliothèques intégrées, thème des figures, bilan des tests du § 9) terminée ; reste E4 (documentation finale, déploiement de test et essai en ligne).
- Publication (GitHub, puis Zenodo, en suivant `docs/PUBLIER.md`) **après la clôture de l'évaluation n° 1** (le 28 décembre 2026 au plus tard) et avant l'évaluation n° 2 (mi-janvier 2027) ; d'ici là, rien sur le Worker de production.

## Version 4.5 : janvier à mars 2027

| Avenant | Contenu programmé en 4.5 |
|---|---|
| 1 (§ 1) | survie (Kaplan-Meier, Cox), modèles mixtes étendus, régression multinomiale, ANOVA factorielle et ANCOVA, tests de permutation, coût-efficacité |
| 2 (§ 2) | AFC et ACM avec typologie, CAH de Ward suivie de k-means, score de propension, imputation multiple (sensibilité), interactions et effets non linéaires, données de panel, ARIMA et corrélogramme, inégalités (Gini, Lorenz, Foster-Greer-Thorbecke) |
| 3 | cartographie et analyse spatiale (lots 1 à 9) |
| 4 | intégration avec DHIS2 (lots 1 à 4), **seulement avec l'autorisation du PNLP** pour les données |
| 5 | séries de routine, alerte et inégalités (lots 1 à 5) ; DLNM et synchronie des séries à étudier après la 4.5 |
| 6 | lots marqués 4.5 : standardisation des taux et SMR, logistique conditionnelle, fraction attribuable, personne-temps et survie, différence de différences, revue de la qualité des données de routine, validation d'un questionnaire |
| 11 | lot 1 : mention « PaluAlerte ne contient aucune intelligence artificielle » ; lot 4 : styles bibliographiques ; lot 5 : pages liminaires et page de garde |
| **12** | **lot 1** : page « Méthode et données » pour l'utilisateur, générée à partir du dépôt ; **lot 2** : verdict « indécis » quand l'incertitude ne permet pas de trancher ; **lot 6** : mentions obligatoires sur les cartes et les figures (frontières, source et date d'arrêt, « données fictives ») |

Peuvent être avancés en 4.5 **seulement si l'auteur le demande** : avenant 8, lots 2 (ordre des modalités) et 4 (variables dérivées de dates).

## Versions 5.x : à partir d'avril 2027

La version 5.0 commence après la publication de la 4.4 et la réalisation de la 4.5 (avenant 7). Le nom PaluAlerte est conservé.

| Version | Contenu | Avenants ajoutés par l'auteur | Période indicative |
|---|---|---|---|
| 5.1 | importation, reconnaissance et préparation des données (avenant 8) | — | avril 2027 |
| 5.2 | moteur d'analyse guidée, format livre (avenant 7, lot 1) | — | mai 2027 |
| 5.3 | exports vers les autres logiciels (avenant 7, lot 2) | — | juin 2027 |
| 5.4 | revue systématique et méta-analyse | avenant 9 (exemples intégrés, types d'études, contenu obligatoire du rapport) | juillet 2027 |
| 5.5 | santé environnementale et risque sanitaire | avenant 10 (plans expérimentaux et analyses comparatives) | août et septembre 2027 |
| 5.6 | laboratoire, biologie et vecteurs | avenant 11, lots 2 (solidité des résultats) et 3 (analyses complémentaires) | octobre et novembre 2027 |
| 5.7 | nutrition, santé maternelle et populations | avenant 11, lots 6 (mots-clés et enregistrement de l'étude) et 7 (éthique et gestion des données) | décembre 2027 et janvier 2028 |
| 5.8 | sociologie, éducation et inégalités | — | février 2028 |
| 5.9 | services de santé, clinique et spécialités | — | mars et avril 2028 |
| 5.10 | sciences de l'environnement et développement durable | — | à partir de mai 2028 |

Ce tableau reprend le calendrier de l'avenant 7, décalé d'une sous-version par l'avenant 8 (§ 8). Place des avenants 9, 10 et 11 fixée par l'auteur le 26 décembre 2026 : avenant 9 en 5.4, avenant 10 en 5.5, avenant 11, lots 2 et 3 en 5.6, lots 6 et 7 en 5.7. Les lots 1, 4 et 5 de l'avenant 11 sont programmés en 4.5 (voir plus haut) ; le lot 8 reste en réserve. Ces sous-versions portent ainsi deux blocs chacune ; si la charge l'exige, les périodes indicatives seront décalées plutôt que les tests allégés.

## En réserve (non programmé)

- **Avenant 12, lots 3, 4 et 5** : jamais de chiffre de performance sans sa métrique ; provenance et complétude des données de routine, ruptures de série ; fiche de territoire. L'avenant les situe en 5.x ; ils restent en réserve tant que l'auteur ne les a pas programmés.
- Avenant 11, lot 8 : mode avancé, à étudier (ne pas commencer).
- Avenant 10, § 10 : sujets à étudier plus tard.

## Exclusions permanentes

Voir les sections « Exclusions » des avenants 2, 3, 4, 5, 6, 7, 9, 10 et 11 et la section 7 de l'avenant 12 : notamment aucune intelligence artificielle, aucun indice climatique ni modèle de transmission vectorielle, aucune donnée réelle de personnes ou d'établissements dans les exemples livrés.
