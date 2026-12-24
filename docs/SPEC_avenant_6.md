# Avenant n° 6 : analyses attendues selon le type d'étude et le format du document

À lire avec les autres documents de `docs/`, dont toutes les règles restent valables : tests contre R, un commit par lot avec l'accord de l'auteur, Worker de test seulement, références vérifiées sur une source primaire, exclusions déjà fixées (méthodes bayésiennes, apprentissage automatique, analyse de textes).
Les lots marqués **4.4** sont peu coûteux et peuvent entrer dans l'étape C3 ; les autres concernent la **version 4.5**.

## 0. Principe

Un jury n'attend pas les mêmes analyses pour une enquête transversale, une étude cas-témoins, une évaluation de test diagnostique ou une série de surveillance, ni la même profondeur pour un mémoire, une thèse ou un article. PaluAlerte propose donc, **selon le type d'étude choisi et le format du document**, la liste des analyses attendues, signale celles qui manquent dans le rapport, et choisit la grille de rédaction adaptée.
Avant de coder un lot, vérifier dans le code ce qui existe déjà (calculateurs, laboratoire, analyse libre) et ne compléter que ce qui manque.

## 1. Lot 1 (4.4) : plan d'analyse et grille de rédaction selon le type d'étude

- Choix du type d'étude dans le cadre du document : transversale (descriptive ou analytique), cas-témoins (apparié ou non), cohorte ou suivi, évaluation d'un test diagnostique, évaluation d'une intervention (avant-après, série interrompue, groupes comparés), série de surveillance, étude écologique ou spatiale, validation d'un questionnaire.
- Pour chaque type : liste des analyses attendues (sections 2 à 7), cochée automatiquement selon ce que le rapport contient ; les manques sont signalés dans les « Éléments pour la discussion ».
- Grille de rédaction choisie selon le type : STROBE (observationnelle, déjà présente), STARD 2015 (test diagnostique), TREND ou CONSORT selon le plan (intervention), RECORD (données de routine), avec le même principe que la grille STROBE actuelle (éléments reformulés et résumés ; « fourni » seulement si l'information est dans le rapport). Références à vérifier sur le site du réseau EQUATOR et les publications d'origine.

## 2. Lot 2 (4.4) : correction pour comparaisons multiples appliquée

- Aujourd'hui, le rapport conseille seulement une correction de Holm ou de Benjamini-Hochberg. Ajouter une option qui **calcule** les valeurs p ajustées (Holm, 1979 ; Benjamini et Hochberg, 1995) dans une colonne du tableau bivarié, avec une phrase de Méthodes. Par défaut : désactivée en mémoire (exploration), proposée en article et en thèse.
- Contrôle R : `p.adjust(method = "holm" | "BH")`.

## 3. Enquête transversale et enquête CAP

- (4.4) **Score de connaissances, attitudes et pratiques (CAP)** : construction d'un score à partir des items notés (bonne réponse = 1), pourcentage du score maximal, classement en niveaux selon des seuils **déclarés par l'auteur** (par défaut 60 % et 80 %, seuils dits « de Bloom » très utilisés dans les mémoires francophones), avec avertissement que ces seuils sont conventionnels ; cohérence interne (alpha de Cronbach) ; facteurs associés au niveau du score (régression logistique ou ordinale, déjà présentes).
- (4.5) **Standardisation des taux** sur l'âge (méthode directe, population de référence déclarée) et **rapport standardisé** (méthode indirecte, SMR), avec IC 95 % (méthode de Fay et Feuer pour la directe, IC exact de Poisson pour le SMR, à vérifier). Contrôle R : `epitools::ageadjust.direct()`, `ageadjust.indirect()`.

## 4. Étude cas-témoins

- (4.5) **Régression logistique conditionnelle** pour les cas-témoins appariés (identifiant de la paire ou du groupe). Contrôle R : `survival::clogit()`.
- (4.5) **Fraction attribuable** dans la population, brute (Levin) et ajustée à partir du modèle (méthode de Miettinen ou de Bruzzi, à vérifier), avec IC par bootstrap ; mise en garde : interprétation causale seulement si les conditions sont réunies.
- Rappel : le rapport de cotes est la seule mesure directement estimable ; pas de rapport de prévalence en cas-témoins.

## 5. Évaluation d'un test diagnostique (par exemple TDR comparé à la microscopie)

- (4.4 si absent du calculateur 2 × 2) Sensibilité, spécificité, valeurs prédictives positive et négative, rapports de vraisemblance positif et négatif, indice de Youden, exactitude, avec IC 95 % (Wilson pour les proportions ; méthode de Simel et al., 1991, pour les rapports de vraisemblance, à vérifier) ; prévalence dans l'échantillon et rappel que les valeurs prédictives en dépendent ; kappa et PABAK (déjà présents) pour la concordance.
- Grille STARD (lot 1).
- Contrôle R : calcul recodé ; comparaison à `epiR::epi.tests()`.

## 6. Cohorte, suivi et évaluation d'intervention

- (4.5, avec la survie déjà prévue par l'avenant 1) **Taux d'incidence par personne-temps**, rapport des taux avec IC exact, Kaplan-Meier, test du log-rank, modèle de Cox avec vérification des risques proportionnels (résidus de Schoenfeld). Contrôle R : `survival`.
- (4.5) **Différence de différences** pour deux groupes et deux périodes (régression avec terme d'interaction groupe × période), avec la vérification graphique des tendances parallèles avant l'intervention ; à côté de la série temporelle interrompue déjà présente.
- (4.4) **Efficacité exprimée** à partir d'un rapport de mesures : (1 − RR) × 100 ou (1 − OR) × 100, avec IC, toujours accompagnée de la mesure d'origine ; nombre de sujets à traiter (NNT) avec IC quand une différence de risques est disponible.

## 7. Qualité des données de routine et validation de questionnaire

- (4.5, avec l'avenant 4) **Revue de la qualité des données de routine** : complétude et promptitude des rapports, valeurs aberrantes, cohérence interne entre indicateurs liés (cas confirmés ≤ cas testés, cas traités par rapport aux cas confirmés, tendance d'une année à l'autre), selon la démarche de l'OMS pour la revue de la qualité des données (2017, à vérifier).
- (4.5) **Validation d'un questionnaire** : indice KMO et test de Bartlett avant l'analyse factorielle, analyse factorielle exploratoire avec rotation (varimax ou oblimin), saturations, part de variance ; alpha par dimension. Contrôle R : `psych::KMO()`, `psych::cortest.bartlett()`, `psych::fa()`.

## 8. Profondeur selon le format du document

| Élément | Mémoire | Article | Thèse |
|---|---|---|---|
| « Pourquoi ce test ? » sous chaque analyse | oui | non (Méthodes seulement) | oui |
| Tableau et figure pour chaque variable | oui | non (tableau ; figures principales) | oui, grands tableaux en annexe |
| Valeurs p ajustées (lot 2) | proposé | par défaut | par défaut |
| **Analyses de sensibilité** : cas complets comparés à une autre méthode (imputation quand elle existera), modèle logistique comparé au modèle de Poisson robuste, résultat sans les valeurs extrêmes signalées par l'audit | facultatif | une phrase | section dédiée |
| Résumé structuré et grille de rédaction | facultatif | obligatoire | par chapitre ou par article |
| Numérotation | continue | continue | par chapitre (Tableau 3.2) |

Les analyses de sensibilité ne changent pas le résultat principal : elles sont présentées à part, avec une phrase qui dit si la conclusion tient.

## 9. Exclusions

Inchangées : méthodes bayésiennes, apprentissage automatique, analyse de textes et analyse qualitative, variables instrumentales. Les méthodes de cet avenant restent fréquentistes et vérifiables contre R.

## 10. Tests et compte rendu

Chaque calcul nouveau est vérifié contre R. Compte rendu : bilan des tests en première ligne, fichiers modifiés, captures, limites, puis demande d'accord pour le commit.
