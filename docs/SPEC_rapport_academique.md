# Cahier des charges – Rapport d'analyse au format académique (PaluAlerte 4.4)

Auteur de la demande : Moriba Maomou. Destinataire : Claude Code, dans le dépôt `palualerte` (branche `v4.4`).
Les règles de `CLAUDE.md` s'appliquent toutes. Rappel : version officielle gelée ; travail sur le Worker de test seulement ; aucun commit, push ou déploiement sans accord ; chaque calcul nouveau est vérifié contre R.

## 1. Objectif

Les deux moteurs de rapport de PaluAlerte (« Analyse statistique et rapport », `p10_analyse.js`, et « Projet d'analyse guidé », `p20_projet.js`) doivent produire un rapport **directement utilisable dans un mémoire, une thèse ou un article scientifique** :

- une section **Méthodes** complète, rédigée à partir de ce qui a réellement été calculé ;
- une section **Résultats** découpée en **points numérotés** (un point = une variable, un objectif ou une hypothèse), chacun avec : titre, texte de résultats au style scientifique, tableau numéroté, figure numérotée si elle apporte quelque chose, phrase de prudence si nécessaire ;
- une **annexe R** : le code R de chaque point et un script qui reproduit **toutes** les sorties (tableaux, tests, figures ggplot2) ;
- un export **Word** propre (styles de titres, vraies légendes Word, liste automatique des tableaux et des figures).

PaluAlerte rédige les **résultats** et les **méthodes**, jamais la **discussion** : il fournit seulement une liste « Éléments pour la discussion » (limites détectées), clairement présentée comme une aide.

## 2. Architecture conseillée

- Nouveau module `src/p28_academique.js`, placé dans `build.sh` après `p27_methods.js` et avant `p7_pages.js`.
- Il fournit des **constructeurs de points** réutilisables (`ptDescQual`, `ptDescOrd`, `ptMulti`, `ptDescQuant`, `ptScale`, `ptBiv`, `ptModel`, `ptPaired`, `ptAgree`…). Chacun renvoie `{ id, titre, resultats: [phrases], table, fig, prudence: [phrases], rcode, rcheck }`.
- `p10_analyse.js` (`anaSurvey`, `anaSeries`, `anaZone`) et `p20_projet.js` (`prjReport`) appellent ces constructeurs au lieu de bâtir leurs blocs à la main. Les séries temporelles, l'ITS, la DiD, le LISA et la typologie existants sont **enveloppés** dans le même gabarit, sans changer leurs calculs.
- Le format interne du rapport (`{ title, sections: [{ title, blocks }] }`) est étendu : sous-sections (`level: 2 | 3`), numérotation hiérarchique, bloc `{ point }`.
- Ne pas casser les tests existants (56) ni les suites de navigateur.

## 3. Structure du rapport

Selon la « nature du document » choisie (mémoire, thèse, article, rapport, note), mêmes contenus, ordre et intitulés adaptés :

1. **Méthodes**
   - Type d'étude et devis (déduits du plan : transversal, série temporelle, données agrégées par zone, avant-après).
   - Population et échantillon : n analysé, n exclus et pourquoi (manquants, critères), poids/grappes/strates s'il y en a.
   - Variables : tableau-dictionnaire (nom, libellé, type, modalités ou unité, % manquants).
   - **Analyse statistique** : un paragraphe construit **uniquement** à partir des procédures réellement utilisées (description, tests, tailles d'effet, modèles, vérifications des conditions, gestion des manquants, seuil α, correction pour tests multiples si appliquée), avec les références méthodologiques (déjà présentes dans `REFS` ; vérifier chacune).
   - Logiciels : « Calculs réalisés avec PaluAlerte 4.4 (citation, DOI Zenodo) ; reproduction dans R (version, paquets) fournie en annexe. »
   - Éthique : phrase à compléter par l'auteur (champ vide signalé, jamais inventé).
2. **Résultats** : points numérotés (§ 4), dans l'ordre : description de l'échantillon, puis un point par objectif ou hypothèse du cadre (projet guidé) ou par variable (analyse libre).
3. **Éléments pour la discussion** (aide, non rédigée) : limites détectées automatiquement (§ 6), résultats non significatifs à ne pas surinterpréter, comparaisons à faire avec la littérature.
4. **Annexe R** : code par point (§ 8).

Option « numéro du chapitre » : si l'utilisateur indique « 4 », les points sont numérotés 4.1, 4.2, 4.2.1…, et les tableaux et figures continuent la numérotation qu'il indique (ex. « premier tableau = 6 »).

## 4. Gabarit d'un point

```
4.2.2 <Titre modifiable>
<Résultats : 1 à 4 phrases, style article (§ 5)>
Tableau n : <titre> (n = …)
<tableau>
Note : <test, IC, arrondis> · Source : <source saisie par l'utilisateur>
Figure n : <titre> (n = …)      ← seulement si utile (règle de non-doublon)
<figure>
Source : …
<Prudence : seulement si une règle du § 6 se déclenche>
[Code R : annexe A.n]
```

**Règle de non-doublon** : option globale « Mode mémoire » (tableau **et** figure, l'usage dans beaucoup de mémoires) ou « Mode article » (par défaut : tableau seul pour une variable de ≤ 6 modalités ; figure seule pour les séries temporelles, les distributions et les forest plots ; jamais les mêmes chiffres deux fois). L'utilisateur peut changer chaque point.

## 5. Catalogue des analyses : contenu de chaque point

Pour chaque cas : tableau, figure par défaut, phrase de résultats (FR et EN), taille d'effet, conditions vérifiées, code R. Les phrases ci-dessous sont des **modèles** : nombres, noms de variables et modalités remplis automatiquement.

### 5.1 Variable qualitative nominale
- Tableau : modalités triées par effectif décroissant (« Autre » et « Non précisé » à la fin), n, %, IC 95 % de Wilson, ligne Total. Note : « Les pourcentages peuvent ne pas totaliser 100 en raison des arrondis. »
- Figure : barres horizontales triées, **une seule couleur**, étiquettes « n (x,x %) ». Camembert seulement sur demande et pour 2 à 5 parts.
- Phrase : « La modalité la plus fréquente était « {m1} » ({p1} % ; IC 95 % : {lo}–{hi}), suivie de « {m2} » ({p2} %). »

### 5.2 Variable qualitative ordonnée (Likert, fréquence, niveau)
- **Reconnaissance de l'ordre** : étendre `LIKERT_SETS` (`p22_disciplines.js`) au minimum avec :
  `rarement/parfois/souvent/très souvent`, `jamais/rarement/parfois/souvent/très souvent`,
  `pas du tout satisfait(e)/peu satisfait(e)/moyennement satisfait(e)/satisfait(e)/très satisfait(e)` (formes féminines et plurielles : normaliser `-e`, `-es`, `-s`),
  `très mauvais/mauvais/moyen/bon/très bon`, `pas important/peu important/important/très important`, `niveau 0/1/2/3`, `aucun/primaire/secondaire/supérieur`, et leurs équivalents anglais.
- **Ordre manuel** : contrôle « Ordre des modalités » (glisser ou flèches haut/bas) dans le panneau des variables, mémorisé par colonne. Toute figure et tout tableau suivent cet ordre.
- Tableau : ordre de l'échelle, n, %, IC 95 %, **% cumulé**, Total.
- Figure : barres horizontales dans l'ordre de l'échelle, **palette séquentielle** du clair au foncé ; camembert désactivé, avec un message expliquant pourquoi.
- Phrase : « Au total, {p_haut} % des répondants ont déclaré « {m_k-1} » ou « {m_k} » ; la modalité la plus fréquente était « {mode} » ({p} % ; IC 95 % : {lo}–{hi}). La médiane se situait à « {mediane} ». »

### 5.3 Question à choix multiple (Kobo `select_multiple`)
- Détection : (a) une colonne aux valeurs « 1 2 5 » ou « medicaments kit » (séparateur espace) dont les codes appartiennent à une liste ; (b) des colonnes `var/1`, `var/2`… (export Kobo « colonnes séparées ») ; (c) déclaration manuelle.
- Tableau : une ligne par option, n **de répondants** ayant cité l'option, % **des répondants** (dénominateur = répondants à la question), nombre total de citations. Note obligatoire : « Plusieurs réponses possibles ; le total dépasse 100 %. »
- Figure : barres horizontales triées.
- Phrase : « Les {N} répondants ont donné {C} réponses ; l'option la plus citée était « {m1} » ({p1} % des répondants). »

### 5.4 Variable quantitative
- Choix automatique : moyenne ± écart-type si |asymétrie| ≤ 1, sinon médiane [EIQ] ; toujours min–max et n. Normalité : Shapiro-Wilk si n ≤ 5000, sinon jugement graphique.
- Figure : histogramme (règle de Freedman-Diaconis) ou boîte à moustaches.
- Phrase : « L'âge moyen était de {m} ans (écart-type : {s} ; étendue : {min}–{max}). » ou « Le montant médian payé était de {med} GNF (EIQ : {q1}–{q3}). »

### 5.5 Échelle de plusieurs items (score)
- Alpha de Cronbach avec IC 95 % (Feldt), corrélation item-total corrigée, alpha si l'item est supprimé, score moyen (ou somme) ± ET.
- Phrase : « La cohérence interne de l'échelle de satisfaction (8 items) était {jugement} (α = {a} ; IC 95 % : {lo}–{hi}). » Jugement : < 0,60 insuffisante ; 0,60–0,69 discutable ; 0,70–0,79 acceptable ; 0,80–0,89 bonne ; ≥ 0,90 très élevée (redondance possible).
- Figure : barres empilées à 100 % divergentes, un item par ligne, dans l'ordre de l'échelle.

### 5.6 Analyse bivariée
| Croisement | Test | Taille d'effet | Tableau |
|---|---|---|---|
| Qualitative × qualitative | Khi-deux de Pearson ; Fisher exact si un effectif attendu < 5 (2 × 2) ou Fisher-Freeman-Halton / simulation (> 2 × 2) | V de Cramér (IC) ; OR et IC si 2 × 2 | n (% **dans chaque groupe d'exposition**) ; préciser en note le sens des % |
| Qualitative (2 groupes) × quantitative | t de Welch, ou Mann-Whitney si non normal | d de Cohen (IC) ou r = Z/√N | moyenne ± ET ou médiane [EIQ] par groupe |
| Qualitative (≥ 3) × quantitative | ANOVA (Welch si variances inégales) + Games-Howell ; ou Kruskal-Wallis + Dunn (correction de Holm) | η² ou ε² | idem |
| Quantitative × quantitative | Pearson (IC de Fisher) ou Spearman | r ou ρ | — (figure : nuage de points) |

- Phrase type : « La proportion de césariennes sans indication documentée était plus élevée en cas d'utérus cicatriciel (41,2 % contre 21,7 % ; χ²(1) = 15,8 ; p < 0,001 ; V = 0,18). »
- Rédaction de p (§ 7).
- **Tableau de synthèse** des facteurs (style « Tableau 2 » des articles) : une ligne par modalité, colonnes Total / Événement oui / Événement non / p / OR brut (IC).

### 5.7 Analyse multivariée
- Régression logistique : OR brut et ajusté (IC 95 %), p ; nombre d'observations complètes et d'exclues ; **événements par paramètre** (alerte si < 10) ; VIF (alerte si > 5) ; Hosmer-Lemeshow ; aire sous la courbe ROC (IC de DeLong).
- **Si l'événement dépasse 10 %** : proposer en plus une régression de Poisson à variance robuste (HC0) donnant des **rapports de prévalence** ajustés ; phrase expliquant pourquoi.
- Régression linéaire : β (IC), R² ajusté, résidus (Breusch-Pagan, distance de Cook) ; Poisson / binomiale négative pour les comptages (rapport de taux, surdispersion).
- Figure : forest plot des OR ou RP ajustés, échelle logarithmique.
- Phrase : « Après ajustement, l'utérus cicatriciel restait associé à l'absence d'indication documentée (ORa = 2,59 ; IC 95 % : 1,48–4,51 ; p < 0,001). Le moment de l'intervention (nuit) n'était pas associé de façon significative (ORa = 1,61 ; IC 95 % : 0,91–2,84 ; p = 0,10). »
- Interdits : variables explicatives qui servent à **définir** la variable dépendante (détecter une séparation parfaite et l'expliquer) ; deux codages de la même variable (âge et classe d'âge) : alerte.

### 5.8 Données appariées (avant-après, deux mesures sur les mêmes personnes)
- Qualitative : McNemar (ou Stuart-Maxwell pour > 2 modalités) ; quantitative : t apparié ou Wilcoxon signé. Taille d'effet (dz, r).
- Figure : barres empilées à 100 % « avant » et « après » côte à côte, **jamais deux camemberts**.

### 5.9 Concordance entre deux sources
- Kappa de Cohen avec IC 95 % ; Kappa pondéré (quadratique) pour une échelle ordonnée ; % d'accord observé ; PABAK. Interprétation de Landis et Koch, en signalant le « paradoxe du Kappa » quand une modalité domine.
- Tableau croisé source A × source B, avec la diagonale en gras.
- Exemple d'usage : motif déclaré par la femme × indication écrite dans le dossier (étude césarienne).

### 5.10 Analyses déjà présentes
Séries temporelles, alerte, ITS, différence de différences, LISA/Gi*, typologie, taille d'échantillon, méta-analyse, tableau 2 × 2, test diagnostique : les mettre dans le gabarit du § 4 (titre, phrase de résultats, tableau, figure, prudence, code R), sans changer leurs calculs.

## 6. Prudence automatique (une phrase, seulement si la règle se déclenche)

- n < 30 dans un groupe, ou effectif attendu < 5 : « Effectifs faibles : estimation imprécise. »
- IC très large (amplitude > 30 points de % ou rapport sup/inf d'un OR > 10).
- Non significatif : « L'absence de différence significative ne prouve pas l'absence d'association (puissance limitée). »
- Plus de 5 tests sur la même question : proposer la correction de Holm ou de Benjamini-Hochberg.
- Échantillonnage non probabiliste (déclaré dans le cadre) : limite de généralisation.
- Devis transversal : vocabulaire d'**association**, jamais de causalité.
- Plus de 5 % de données manquantes sur une variable du modèle : le signaler et rappeler l'analyse en cas complets.

Ces mêmes règles alimentent « Éléments pour la discussion ».

## 7. Règles de rédaction (françaises et internationales)

- Virgule décimale ; espace insécable avant % (« 48,5 % ») ; séparateur de milliers « 1 707 » ; en anglais, point décimal et « 48.5% ».
- p : deux chiffres significatifs, trois décimales au plus ; « p = 0,032 », « p < 0,001 », jamais « p = 0,000 » ; on donne toujours l'estimation et son IC avec p.
- Pourcentages à une décimale ; OR et RP à deux décimales ; moyennes à une décimale de plus que la donnée brute.
- Statistique du test avec ses degrés de liberté : χ²(2) = 7,41 ; t(161,3) = 2,08 ; F(2 ; 164) = 3,9.
- Résultats au passé composé ou à l'imparfait ; méthodes au passé ; pas de « prouve », pas de « hautement significatif ».
- Termes conformes aux recommandations **STROBE** (études observationnelles) ; renvoi à **CONSORT** si l'utilisateur déclare un essai.
- Toutes les phrases existent en français et en anglais (bouton FR/EN).

## 8. Tableaux, figures, Word et R

**Tableaux** : style « trois filets » (filet supérieur, filet sous l'en-tête, filet inférieur ; pas de quadrillage), titre **au-dessus** (« Tableau n : … »), note et source **en dessous**, unités dans les en-têtes, Total en gras.

**Figures** :
- thème proche de `ggplot2::theme_classic` : fond blanc, pas de cadre, police serif en option (alignée sur la police Word) ;
- titre « Figure n : … (n = …) » sous la figure (option « au-dessus » selon l'établissement), source en dessous ;
- palette séquentielle pour une échelle ordonnée, une couleur pour une variable nominale ; jamais deux unités sur le même axe ; option niveaux de gris pour l'impression ;
- export PNG 300 dpi (existant).

**Word (`exportDocx`, `p8_fig.js`)** :
- styles Titre 1/2/3 (table des matières automatique) ;
- légendes avec champs **SEQ Tableau** et **SEQ Figure**, pour que « Références › Insérer une table des illustrations » fonctionne ;
- option « Liste des tableaux » et « Liste des figures » en tête ;
- tableaux en style trois filets ; police et taille réglables (Times New Roman 12 par défaut).

**R** :
- chaque point porte son code R (`rcode`) : lecture des données, recodage dans l'ordre des modalités, calcul, figure ggplot2 avec le même thème ;
- `reproPackage` / `projetRScript` (`p25_more.js`) produisent `analyse_complete.R`, qui écrit dans `sortie_R/` : `sortie_console.txt` (via `sink`, mêmes tableaux dans le même ordre, numérotés comme le rapport), `tableaux/*.csv`, `figures/*.png` (300 dpi) ;
- paquets : base R et `ggplot2` ; `survey` seulement si des poids sont utilisés ; `sandwich` pour la variance robuste (sinon calcul manuel HC0) ; pas de dépendance exotique ; installation automatique dans le script (sans BOM ; guillemets corrects) ;
- annexe du rapport : « Annexe A. Code R » avec un sous-titre par point.

Exemple de référence (fréquence d'usage de l'IAG, n = 167 ; à reproduire à l'identique) :

| Fréquence | n | % | IC 95 % | % cumulé |
|---|---|---|---|---|
| Rarement | 7 | 4,2 | 2,0 – 8,4 | 4,2 |
| Parfois | 65 | 38,9 | 31,9 – 46,5 | 43,1 |
| Souvent | 81 | 48,5 | 41,0 – 56,0 | 91,6 |
| Très souvent | 14 | 8,4 | 5,1 – 13,6 | 100,0 |
| Total | 167 | 100,0 | | |

```r
library(ggplot2)
freq <- factor(donnees$frequence, levels = c("Rarement", "Parfois", "Souvent", "Très souvent"))
tab <- table(freq); n <- sum(tab)
ic <- t(sapply(tab, function(k) prop.test(k, n, correct = FALSE)$conf.int * 100))
fr <- function(x) sub(".", ",", sprintf("%.1f", x), fixed = TRUE)
d <- data.frame(m = factor(names(tab), levels = names(tab)), n = as.vector(tab))
d$lab <- paste0(d$n, " (", fr(100 * d$n / n), " %)")
ggplot(d, aes(n, m, fill = m)) + geom_col(width = .65) +
  geom_text(aes(label = lab), hjust = -0.08, family = "serif") +
  scale_fill_manual(values = c("#c6dbef", "#6baed6", "#2171b5", "#08306b"), guide = "none") +
  scale_x_continuous(expand = expansion(mult = c(0, .25))) +
  labs(x = "Effectif", y = NULL, caption = "Source : …") +
  theme_classic(base_size = 12, base_family = "serif")
```

## 9. Tests et vérification

- Ajouter à `tests/run_tests.js` et `tests/verifier_contre_R.R` : IC de Wilson par modalité, V de Cramér et son IC, d de Cohen, r de Mann-Whitney, η² et ε², Games-Howell, Dunn-Holm, Fisher-Freeman-Halton, McNemar et Stuart-Maxwell, t apparié et Wilcoxon signé, Kappa simple et pondéré avec IC, PABAK, alpha de Cronbach avec IC de Feldt, Poisson à variance robuste (comparer à `sandwich::vcovHC(type = "HC0")`), Shapiro-Wilk.
- Fichiers de test fictifs : `donnees_cesarienne_fictives.csv` (484 lignes) et `donnees_likert_fictives.csv` (choix multiples, Likert à 4 et 5 niveaux au féminin, mesures avant-après).
- Résultat attendu : tous les anciens tests plus les nouveaux réussis ; suites de navigateur FR et EN sans erreur ; `.docx` ouvert dans Word, liste des figures générée ; script R exécuté sans erreur sur le PC (R 4.6.2), figures identiques au rapport.

## 10. Étapes de livraison (un commit par étape, avec accord)

- **A** : `p28_academique.js`, gabarit de point, § 5.1 à 5.5 (y compris l'ordre des modalités et le choix multiple), section Méthodes.
- **B** : § 5.6 à 5.9, prudence automatique (§ 6).
- **C** : Word (styles, SEQ, listes), tableaux trois filets, thème des figures.
- **D** : annexe R et `analyse_complete.R` avec `sortie_R/`.
- **E** : tests contre R, CHANGELOG, journal des versions (FR et EN), page Méthodes (FR et EN), puis déploiement sur `palualerte-test` seulement.

À la fin de chaque étape : reconstruire (`node build.js`), lancer les tests, montrer un résumé et une capture du rapport produit avec `donnees_cesarienne_fictives.csv`, puis attendre l'accord.
