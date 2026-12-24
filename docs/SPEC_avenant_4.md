# Avenant n° 4 : intégration avec DHIS2 (version 4.5)

À lire avec les autres documents de `docs/`, dont toutes les règles restent valables : tests contre R, un commit par lot avec l'accord de l'auteur, Worker de test seulement.
**Cet avenant concerne la version 4.5.** Ne pas le commencer avant la publication de la 4.4.

## 0. Contexte et conditions

Les formations sanitaires de Guinée saisissent leurs données dans DHIS2. PaluAlerte 4.4 importe déjà les **exports** DHIS2 (formats long et tableau croisé), produit le bulletin mensuel et affiche une note sur la souveraineté des données.
Règles intangibles :
- les données DHIS2 ne sont utilisées qu'avec l'**autorisation du PNLP** (convention en cours) ;
- PaluAlerte **ne demande ni ne stocke jamais** d'identifiant ou de mot de passe DHIS2 ;
- aucune donnée DHIS2 n'est envoyée au serveur de PaluAlerte : tout reste dans le navigateur de l'utilisateur ;
- aucun logo, nom ou mention « officiel » du PNLP ou du ministère sans accord écrit.

## 1. Lot 1 : données hebdomadaires (surveillance SIMR / IDSR)

- Accepter les périodes **hebdomadaires** des exports DHIS2 (format ISO « 2026W51 », et libellés du type « Semaine 51 2026 »), en plus des périodes mensuelles.
- Adapter l'alerte : seuils par semaine épidémiologique (moyenne + 2 écarts-types, 3e quartile, CUSUM) sur les mêmes semaines des années précédentes, avec lissage sur 3 semaines en option.
- Prévision à **1 à 4 semaines** seulement ; le décalage pluie-paludisme est exprimé en semaines (typiquement 4 à 8), estimé à partir des données, jamais fixé à l'avance.
- Gestion des semaines 53 et des semaines incomplètes de début et de fin d'année.
- Condition : un export hebdomadaire réel (ou son format exact) doit être fourni par l'auteur avant de commencer ; sinon, travailler sur un fichier fictif au format ISO et le signaler.
- Contrôle R : seuils et CUSUM recalculés dans R ; semaines ISO vérifiées avec `ISOweek` ou `lubridate::isoweek`.

## 2. Lot 2 : correspondance des indicateurs du paludisme

- Table de correspondance entre les **éléments de données DHIS2** du programme paludisme (cas suspects, cas testés par TDR et microscopie, cas confirmés, cas traités par CTA, cas graves, décès) et les variables de PaluAlerte.
- La table est **fournie par l'auteur** à partir de la liste officielle du PNLP (noms et identifiants UID). Ne pas inventer de noms ou d'identifiants : tant que la liste officielle manque, garder la correspondance manuelle actuelle et proposer seulement une reconnaissance par mots-clés, que l'utilisateur confirme.
- La table est un fichier JSON modifiable sans toucher au code, versionné, et citée dans le rapport.
- Indicateurs dérivés : taux de positivité, taux de dépistage, part des cas confirmés traités, complétude et promptitude des rapports, avec leurs définitions dans le rapport.
- **Incidence ajustée** en option, à côté de l'incidence brute : correction pour la complétude des rapports, pour les cas suspects non testés (selon le taux de positivité) et, si l'auteur fournit le taux de recours aux soins, pour les malades non vus dans les formations sanitaires (démarche de l'OMS ; Cibulskis et al., 2011, à vérifier). Chaque correction est affichée séparément, avec ses hypothèses ; l'incidence brute reste toujours présentée.

## 3. Lot 3 : PaluAlerte comme application DHIS2

- Produire un **paquet d'application DHIS2** (fichier ZIP avec son manifeste) qu'un administrateur DHIS2 peut installer par « Gestion des applications ».
- Dans DHIS2, l'application lit les données par l'**API Web de DHIS2** (point d'accès « analytics ») avec la **session de l'utilisateur déjà connecté** : aucun mot de passe n'est géré par PaluAlerte. Les droits d'accès de DHIS2 s'appliquent tels quels.
- Les calculs et les rapports restent ceux de PaluAlerte ; l'application n'écrit **rien** dans DHIS2 (lecture seule).
- Documentation pour l'administrateur : installation, droits nécessaires, désinstallation, confidentialité.
- Essais uniquement sur une **instance de démonstration publique de DHIS2** (vérifier d'abord laquelle est disponible et ses conditions d'utilisation), jamais sur l'instance nationale sans autorisation écrite.
- Vérifier la documentation officielle de DHIS2 (format du manifeste, version de l'API) avant d'écrire le code.

## 4. Lot 4 : covariables environnementales par zone

- Importer un tableau **zone × période** (mois ou semaine ISO) de covariables environnementales préparées hors de PaluAlerte : indice de végétation (NDVI), pluviométrie, température, part de la surface en eau ou inondée.
- PaluAlerte **ne traite aucune image satellitaire** : les valeurs sont calculées en amont (par exemple dans QGIS, SNAP ou Google Earth Engine), puis importées en CSV. Fournir un **modèle de fichier** (zone, période, variable, valeur, unité, source, date d'extraction) et un court guide.
- Chaque covariable doit indiquer sa **source** (produit, résolution, version) et sa date d'extraction ; le rapport les cite. Refuser une colonne sans source.
- Utilisation : covariables des modèles de série temporelle et de prévision (décalage en semaines ou en mois estimé à partir des données, comme pour la pluie), cartes par zone, corrélations avec l'incidence.
- Mise en garde automatique dans le rapport : corrélation écologique (une association entre zones ne vaut pas pour les individus) et décalages choisis après coup.
- Contrôle R : décalages et rapports de taux recalculés avec `glm` (famille quasi-Poisson ou binomiale négative selon le module existant).

## 5. Exclusions

- Connexion directe à DHIS2 depuis PaluAlerte avec des identifiants saisis par l'utilisateur (risque de sécurité).
- Écriture ou modification de données dans DHIS2.
- Prévision « à 10 jours » à partir de données mensuelles : impossible ; avec des données hebdomadaires, l'horizon reste de 1 à 4 semaines.
- Traitement d'images satellitaires dans PaluAlerte (Sentinel, Landsat, SNAP), classification de l'occupation du sol, bases de données PostgreSQL/PostGIS, tableaux de bord Power BI, scripts Python : hors du champ d'une application web en un seul fichier ; ils restent dans les logiciels dédiés, et PaluAlerte importe seulement leurs résultats agrégés (lot 4).

## 6. Tests et compte rendu

Chaque calcul nouveau est vérifié contre R. Compte rendu : bilan des tests en première ligne, fichiers modifiés, captures, limites, puis demande d'accord pour le commit.
