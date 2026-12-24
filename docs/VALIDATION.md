# Protocole de validation de PaluAlerte

La validation porte sur trois dimensions : l'exactitude des calculs, la validité des résultats sur des données réelles et l'utilisabilité.

## 1. Exactitude des calculs (fait)
Chaque calcul statistique est comparé à sa référence dans R (`tests/`). Critère : écart inférieur à 10⁻⁶ (10⁻³ pour les modèles mixtes logistiques, limité par l'optimiseur de `glmer`). Résultat de la version 4.3 : 24 tests sur 24 réussis.

**Export Word (étape C1c, décembre 2026).** `tests/essai_docx.js` produit dans Chrome sans fenêtre trois fichiers .docx (rapport académique fictif « césarienne » en français et en anglais, calculateur « tableau 2 × 2 » au format académique) ; `tests/verifier_docx.py` (Python standard) contrôle pour chacun : archive et parties XML valides ; nombre de tableaux Word et d'images égal à celui du rapport affiché ; images à 300 dpi ; numéros des légendes (champs SEQ) identiques au rapport ; styles Légende et Titre ; table des matières et listes ; mise à jour des champs à l'ouverture ; notes et références conservées ; langue ; aucune requête réseau pendant l'export ; taille au plus 15 Mo ; ouverture et conversion en PDF par LibreOffice. Résultat attendu : « Word : N contrôles réussis, 0 échec ».

**Format thèse et pages en paysage (étape C3a, décembre 2026).** `essai_docx.js` produit deux fichiers de plus : le rapport « césarienne » au format thèse (chapitre 3, ligne « Réalisation », un sigle ajouté par l'auteur) et au format mémoire (liste des sigles, sans annexes lettrées ni numérotation par chapitre) ; il vérifie aussi l'absence de liste des sigles dans les autres formats et les guillemets anglais de la référence de Welch dans le rapport en anglais. `verifier_docx.py` contrôle en plus, pour chaque fichier : numéros complets des légendes identiques au rapport affiché (« 3.2 », « A.1 ») et cohérents avec les champs SEQ ; chaque tableau de 8 colonnes ou plus dans une section en paysage au format A4 couché, figures en portrait ; et, pour la thèse : liste des sigles en tête, annexes A, B et C dans cet ordre juste après les Références, numérotation qui repart à 1 dans chaque chapitre, ligne « Réalisation » sous chaque figure, sigles relevés et ajoutés, saut de page avant chaque annexe. Pour chaque fichier, chaque section en paysage contient un tableau et aucune figure, et le PDF de LibreOffice compte au plus deux pages en paysage par section en paysage ; en thèse, en mémoire et en article, un seul tableau descriptif des variables quantitatives et aucune section en paysage limitée à des tableaux d'une ligne (rapport césarienne en thèse : 2 sections et 4 pages en paysage, contre 7 sections et 9 pages auparavant).

**Valeurs p ajustées (étape C3b, décembre 2026).** `holmAdjust` et `bhAdjustP` sont comparées à `p.adjust(method = "holm")` et `p.adjust(method = "BH")` sur 12 valeurs p comprenant des ex aequo et des valeurs plafonnées à 1, et sur un test unique (p inchangé). L'essai dans le navigateur (fichier césarienne, 21 tests) vérifie la colonne « p ajusté » en article (Holm par défaut), avec Benjamini-Hochberg choisi, et son absence en mémoire, en français et en anglais.

**Test diagnostique, efficacité, NNT, score CAP et Ljung-Box (étape C3c, décembre 2026).** Sensibilité, spécificité, valeurs prédictives, exactitude, rapports de vraisemblance, leurs IC et l'indice de Youden sont comparés à `epiR::epi.tests` (méthode exacte) ; l'IC de Wald de l'indice de Youden est comparé à sa formule écrite dans R (y compris le bornage entre −1 et 1), et l'IC d'epiR, construit par somme des bornes, est affiché à côté. L'efficacité (1 − RR) × 100 et le NNT avec l'IC d'Altman sont comparés à `epiR::epi.2by2` ; (1 − OR) × 100, le NNTH et le cas non significatif (NNTB et NNTH) à leurs formules. Le test de Ljung-Box est comparé à `Box.test(type = "Ljung-Box")` sur les résidus de Pearson de la série interrompue (`glm.nb`) et sur une série fixe avec `fitdf`. Le score CAP (8 items fictifs, 200 répondants) est comparé à `rowSums`, `cut` et à la formule de l'alpha de Cronbach. Essai dans le navigateur, en français et en anglais : tableau 2 × 2 (exposition protectrice, nuisible, non significative, cas-témoins ; mot « efficacité » seulement pour un essai ou une cohorte, « risque inférieur » ou « cotes inférieures » sinon), test diagnostique, score CAP, série interrompue et série avec covariable.

**Contrôle de la qualité des données (étape C2, décembre 2026).** Sur un fichier fictif avec défauts volontaires (`tests/donnees_audit_fictives.csv`), les doublons (`duplicated`), les barrières extérieures de Tukey (`quantile(type = 7)`, Q1 − 3 EIQ et Q3 + 3 EIQ) et les incohérences entre variables sont comparés à R ; le repérage des codes de non-réponse, la lecture des contraintes Kobo, la période proposée d'après le cadre et les noms de fichier sont vérifiés sur 18 cas. Le carnet de décisions est vérifié dans le navigateur : empreinte SHA-256 identique à celle calculée hors du navigateur, aucune entrée contenant un identifiant, annexe reprise dans le .docx.

## 2. Validité sur données réelles (à faire)
| Étape | Données | Critère de réussite |
|---|---|---|
| 2.1 Prévalence EDS recalculée | Fichier individuel de l'EDS 2024 ou de l'enquête paludisme 2021 de Guinée | La valeur publiée par The DHS Program est dans l'IC 95 % recalculé, au niveau national et pour au moins 7 régions sur 8 |
| 2.2 Alerte du district | Au moins 5 ans de cas mensuels DHIS2 de Labé (avec autorisation du PNLP) | Sensibilité de la vigilance à 1 mois ≥ 80 % ; score de Brier meilleur que la fréquence observée (BSS > 0) ; MASE < 1 |
| 2.3 Climat ✅ | Série CHIRPS 1991–2025 des 34 préfectures | Corrélation mensuelle NASA POWER / CHIRPS ≥ 0,8 ; écart moyen rapporté dans le mémoire |
| 2.4 Confrontation | Cas annuels de l'annuaire statistique 2016–2024 | Rapport cas notifiés / cas estimés calculé et discuté pour chaque année |

**Résultat 2.3 (14 décembre 2026, Labé) : critère atteint.** Corrélation mensuelle NASA POWER / CHIRPS v2.0 = 0,85 sur 420 mois (1991–2025) ; NASA POWER surestime la pluie de 14 % (erreur quadratique moyenne 118 mm). Pluie annuelle CHIRPS moyenne 1991–2020 : 1 643 mm. Les données quasi temps réel de NASA POWER donnaient −31 % pour janvier–octobre 2026, contre −11 % pour CHIRPS : elles sont donc exclues du SPI.

**Validation externe du climat (15 décembre 2026).** La pluie CHIRPS extraite par PaluAlerte pour Labé (limites geoBoundaries) concorde à moins de 1 % avec une extraction indépendante sur les limites GADM (Diouf, 2026) : normale 1991–2020 1 643 contre 1 650 mm ; 2000 1 694 contre 1 697 mm ; 2010 1 759 contre 1 769 mm ; 2024 1 520 contre 1 529 mm ; 2025 1 576 contre 1 587 mm.

**Validation des enquêtes (14 décembre 2026).** Prévalence nationale du paludisme par microscopie chez les 6–59 mois lue dans l'API du DHS Program : 15,2 %, identique au rapport de l'EDS 2024-2025 ; Labé 9,9 % (IC 95 % 4,8–15,0), identique au rapport.

**Surveillance de routine 2024.** Les valeurs intégrées sont celles du tableau 26 de l'Annuaire des statistiques sanitaires 2024 (MSHP), vérifiées contre l'original pour Labé, Faranah, Dabola, Matoto et la Guinée. Les incidences régionales et nationales recalculées à partir des districts concordent à moins de 2 % avec les valeurs publiées.

Chaque étape produit un rapport Word avec sa section « Traçabilité », à joindre en annexe du mémoire.

## 3. Validité de contenu par des experts (à faire)
- **Experts** : au moins 5 (statisticien, épidémiologiste, responsable du PNLP ou de la direction préfectorale de la santé, climatologue, enseignant-chercheur en santé publique).
- **Outil** : onglet « À propos », profil « Expert » ; 6 items notés de 1 à 5.
- **Indicateurs** (Polit et Beck, 2006) : I-CVI ≥ 0,78 pour chaque item ; S-CVI/Ave ≥ 0,90.
- Les items sous le seuil sont corrigés, puis soumis à un second tour.

## 4. Utilisabilité (à faire)
- **Participants** : au moins 10 utilisateurs (agents de santé, étudiants, chercheurs), après une tâche guidée de 20 minutes (par exemple : choisir la Guinée, ouvrir Labé, exporter le rapport ; charger un fichier DHIS2 et lire l'alerte).
- **Outil** : questionnaire SUS intégré (onglet « À propos »).
- **Critère** : score SUS moyen ≥ 68 (moyenne de référence), objectif ≥ 80 (« excellent », Bangor et al., 2009) ; IC 95 % rapporté.
- Les commentaires sont classés par thème et donnent lieu à des corrections.

## 5. Présentation dans le mémoire
Rapporter, dans une section « Validation de l'outil » : les 24 tests contre R, les résultats des étapes 2 à 4 avec leurs critères, et les corrections apportées.
