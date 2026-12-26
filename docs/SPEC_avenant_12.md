# Avenant n° 12 : transparence méthodologique, incertitude assumée et provenance des données

À lire avec les autres documents de `docs/`. Toutes les règles du projet restent valables : chaque calcul vérifié contre R, un commit par lot avec l'accord de l'auteur, Worker de test seulement, références et normes vérifiées sur une source primaire, aucune donnée envoyée à un serveur, aucun contenu repris d'un support commercial ou d'un autre outil.

## 0. Origine et périmètre

Cet avenant est né de la relecture du tableau de bord « Sénégal et Guinée : paludisme, climat et alerte précoce » de Dr Ibrahima Diouf (Université de Labé et UCAD), que l'auteur a examiné en décembre 2026.

**Ce que l'avenant reprend : des pratiques de rapportage, génériques et publiques.** Il ne reprend ni son indice climatique, ni ses formules, ni son code, ni ses données, ni sa présentation graphique. Les pratiques décrites ci-dessous relèvent de la bonne conduite scientifique et se retrouvent dans la littérature sur la reproductibilité ; le tableau de bord examiné a servi de révélateur, non de source.

Si cet avenant est réalisé, la page « À propos » de PaluAlerte mentionnera cette inspiration réciproque, comme le tableau de bord mentionne PaluAlerte.

**Répartition proposée :** lots 1, 2 et 6 en version 4.5 (peu coûteux, très visibles) ; lots 3, 4 et 5 en version 5.x.

---

## 1. Lot 1 (4.5) : page « Méthode et données » destinée à l'utilisateur

PaluAlerte documente abondamment ses méthodes dans `docs/`, mais ces documents s'adressent au développeur. L'utilisateur, lui, n'a pas de page unique où lire ce que l'outil calcule et ce qu'il ne sait pas.

### 1.1 Contenu

Une page accessible depuis le menu principal, en français et en anglais, comportant :

| Section | Contenu |
|---|---|
| Ce que l'outil calcule | les familles d'analyses disponibles, en une phrase chacune |
| Ce que l'outil ne sait pas | les exclusions assumées du cahier des charges, énoncées en langage clair |
| Formules affichées | les formules des indicateurs non triviaux, avec la référence de chacune |
| Sources des données livrées | tableau : donnée, source, période couverte, date d'arrêt |
| Logiciels de référence | R, SPSS, Stata, avec leurs versions |
| Bilan de validation | le tableau des contrôles et des valeurs comparées, mis à jour automatiquement à chaque version |
| Limites à connaître | liste numérotée, écrite pour un lecteur non technique |
| Comment citer | la formule de citation et le DOI |

### 1.2 Règles

- La page est **générée à partir des fichiers du dépôt**, non saisie à la main : le tableau de validation vient du registre des contrôles, les versions des logiciels de `docs/VALIDATION.md`. Une page de méthode qui se désynchronise du code est pire que pas de page du tout.
- Un test vérifie que les chiffres affichés correspondent à ceux du dernier passage de la chaîne.
- La page est imprimable et exportable en PDF, de manière à pouvoir être jointe à un mémoire en annexe.

---

## 2. Lot 2 (4.5) : verdict indécis quand l'incertitude ne permet pas de trancher

### 2.1 Principe

Lorsque PaluAlerte énonce une comparaison en langage courant (« la prévalence est plus élevée chez les hommes », « la situation s'est améliorée par rapport à l'an dernier »), ce verdict doit tenir compte de l'incertitude de la mesure. S'il ne tient pas, l'outil affiche **« indécis »** plutôt qu'un verdict fragile.

### 2.2 Mise en œuvre

Trois sources d'incertitude sont traitées :

1. **Incertitude d'échantillonnage.** Un verdict n'est affiché que si l'intervalle de confiance de la différence exclut la valeur nulle *et* que la différence dépasse un seuil minimal d'intérêt, déclaré par l'utilisateur ou fixé par défaut par famille d'indicateurs. Deux conditions, non une seule : une différence statistiquement significative mais négligeable ne justifie pas un verdict.
2. **Incertitude de mesure déclarée.** Lorsque l'utilisateur déclare une précision d'instrument ou une erreur de mesure, le verdict doit tenir à cette précision près.
3. **Incertitude de source.** Lorsque deux sources de la même grandeur sont fournies, l'écart-type de leurs différences sert de seuil de décision.

### 2.3 Affichage

- Trois états : **verdict**, **indécis**, **non calculable**, chacun avec sa raison en une phrase.
- L'état « indécis » n'est pas un échec : il est présenté comme un résultat, avec ce qu'il faudrait pour trancher (effectif plus grand, mesure plus précise, période plus longue).
- Le rapport reprend l'état et sa raison, de manière à ce qu'un jury ou un relecteur voie que la question a été posée.

---

## 3. Lot 3 (5.x) : jamais de chiffre de performance sans sa métrique

### 3.1 Principe

Tout nombre présenté comme une performance s'accompagne, dans le même affichage et dans le rapport, de quatre éléments :

| Élément | Exemple |
|---|---|
| La métrique | erreur absolue moyenne |
| La référence de comparaison | modèle saisonnier simple |
| L'échantillon d'évaluation | 24 derniers mois, non utilisés pour l'ajustement |
| L'incertitude | intervalle obtenu par rééchantillonnage |

### 3.2 Portée

Cette règle s'applique à tout indicateur de qualité produit par PaluAlerte : qualité d'ajustement d'un modèle, exactitude diagnostique, performance d'une règle de détection, qualité d'un score.

Un test vérifie qu'aucun nombre marqué comme performance n'est affiché sans ces quatre éléments.

---

## 4. Lot 4 (5.x) : provenance et complétude des données de routine

### 4.1 Tableau de provenance

Tout rapport produit à partir de données de routine comporte un tableau de provenance : source, période couverte, date d'extraction, unité géographique, niveau d'agrégation.

### 4.2 Complétude

Lorsque l'utilisateur fournit un indicateur de complétude du rapportage :

- PaluAlerte propose l'ajustement des effectifs par la complétude ;
- il énonce l'hypothèse que cet ajustement suppose, à savoir que les unités non rapportantes ont le même profil que les unités rapportantes ;
- il signale les périodes où la complétude est basse, car l'ajustement y amplifie le bruit ;
- il produit les résultats avec et sans ajustement, pour que le lecteur voie l'effet de l'hypothèse.

### 4.3 Ruptures de série

PaluAlerte signale les ruptures de niveau détectées dans une série importée, et **refuse d'estimer une tendance** sur une série où une rupture non expliquée est détectée, tant que l'utilisateur ne l'a pas déclarée ou corrigée. Une tendance calculée sur une série hétérogène mélange le signal et l'artefact.

---

## 5. Lot 5 (5.x) : fiche de territoire

Une page d'une seule unité géographique — district, commune, établissement — rassemblant ses indicateurs, ses séries, sa position relative aux autres unités, et ses limites propres (effectif faible, complétude basse, données manquantes).

Cette fiche est exportable individuellement, de manière à pouvoir être remise au responsable de l'unité concernée.

---

## 6. Lot 6 (4.5) : mentions obligatoires sur les cartes et les figures

- Toute carte porte la mention : « Les frontières et limites figurées n'impliquent aucune prise de position quant au statut juridique des territoires. »
- Toute carte et toute figure portent la source des données et la date d'arrêt.
- Toute figure produite à partir de données d'exemple porte la mention « données fictives, à usage de démonstration ».

---

## 7. Ce que cet avenant n'introduit pas

- Aucun indice climatique, aucune modélisation de transmission vectorielle : ces questions relèvent du domaine de compétence du collègue dont le travail a inspiré cet avenant, et PaluAlerte n'a pas vocation à le concurrencer.
- Aucune intelligence artificielle, conformément à la règle permanente du projet.
- Aucune donnée réelle de personnes ou d'établissements dans les exemples livrés.

---

## 8. Tests à prévoir

| Lot | Contrôle |
|---|---|
| 1 | les chiffres de la page Méthode correspondent au dernier passage de la chaîne |
| 1 | la page existe et est complète dans les deux langues |
| 2 | un verdict fragile produit bien « indécis », avec sa raison |
| 2 | une différence significative mais sous le seuil d'intérêt ne produit pas de verdict |
| 3 | aucun nombre de performance n'est affiché sans ses quatre éléments |
| 4 | une série avec rupture artificielle ne reçoit pas d'estimation de tendance |
| 4 | les résultats avec et sans ajustement par la complétude sont tous deux produits |
| 6 | la mention sur les frontières est présente sur toute carte exportée |
