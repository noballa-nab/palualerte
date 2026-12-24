# Avenant n° 3 : cartographie et analyse spatiale (version 4.5)

À lire avec `docs/SPEC_rapport_academique.md`, `docs/SPEC_avenant_1.md` et `docs/SPEC_avenant_2.md`, dont toutes les règles restent valables : tests contre R, un commit par lot avec l'accord de l'auteur, Worker de test seulement, références vérifiées sur une source primaire.
**Cet avenant concerne la version 4.5.** Il ne doit pas être commencé avant la publication de la 4.4, sauf les lots 1 et 2, si l'auteur le demande explicitement pendant l'étape C1.

## 0. Origine et principe

Comparaison de PaluAlerte avec le programme d'un pack de formation SIG (cartographie, SIG, télédétection, analyse spatiale). Le programme sert seulement de **liste de sujets** ; rien n'en est repris.
Principe : PaluAlerte n'est pas un logiciel SIG. Il ajoute ce qui sert l'**épidémiologie spatiale** et la **qualité des cartes d'un mémoire**, et il **exporte vers QGIS** (logiciel libre) pour tout le reste.

## 1. Lot 1 : mise en page des cartes

Chaque carte affichée ou exportée (PNG 300 dpi et SVG) porte :
- un titre « Carte n : … (année, indicateur) » et une numérotation propre (« Carte » distincte de « Figure », ou intégrée aux figures selon un réglage) ;
- une **légende titrée** avec l'unité (« Incidence pour 1 000 habitants ») ;
- une **flèche du nord** et une **barre d'échelle** en kilomètres, calculée à partir de l'emprise et de la latitude ;
- une ligne **Source** (données et limites administratives), une ligne **Réalisation** (nom de l'auteur et année, facultative, comme dans les mémoires et thèses francophones) et la **projection** utilisée ;
- un mode **niveaux de gris** pour l'impression.

Contrôle : la barre d'échelle est vérifiée sur une distance connue entre deux chefs-lieux (formule de la distance orthodromique, comparée à `sf::st_distance` ou `geosphere::distHaversine` dans R).

## 2. Lot 2 : méthode de classes

- Choix de la **méthode de discrétisation** : quantiles (par défaut), seuils naturels de Jenks (Jenks, 1967), intervalles égaux, écart-type, **progression géométrique par doublement** (chaque classe double la précédente, utile pour des taux très étalés), seuils saisis à la main ; choix du nombre de classes (3 à 7).
- La méthode et les seuils sont écrits sous la carte et dans le paragraphe Méthodes.
- Avertissement quand une classe est vide ou ne contient qu'une unité.
- Contrôle R : `classInt::classIntervals(style = "quantile" | "jenks" | "equal" | "sd")`.

## 3. Lot 3 : limites plus fines (GeoJSON)

- Import d'un fichier **GeoJSON** de limites (sous-préfectures, communes, aires de santé), en WGS 84 (EPSG:4326). Si les coordonnées ne sont pas en degrés, refuser le fichier avec un message clair qui indique de le reprojeter dans QGIS.
- Correspondance des noms entre le fichier de données et le GeoJSON : normalisation (accents, casse, tirets), puis tableau des noms non appariés à corriger à la main.
- Toutes les analyses spatiales existantes (choroplèthe, Moran, LISA, Gi*, typologie) fonctionnent sur ces limites.
- Les limites importées restent dans le navigateur : rien n'est envoyé au serveur.

## 4. Lot 4 : points GPS (Kobo geopoint)

- Lecture d'une colonne Kobo `geopoint` (« latitude longitude altitude précision ») ou de deux colonnes latitude/longitude.
- Carte des points sur les limites ; couleur selon une variable choisie.
- **Regroupement des points par zone** (point dans le polygone) pour produire un tableau par zone utilisable dans les autres analyses.
- Points hors de toutes les zones ou avec une précision GPS mauvaise (au-delà d'un seuil réglable, 50 m par défaut) : signalés dans l'audit des données.
- Confidentialité : avertissement que des points GPS de domiciles sont des **données personnelles** ; option de flouter les points (décalage aléatoire dans un rayon donné) avant toute carte exportée.

## 5. Lot 5 : lissage des taux

- **Lissage bayésien empirique** des taux d'incidence (Marshall, 1991), global et local (voisinage des k plus proches voisins ou contiguïté), pour les zones à faible population.
- Carte des taux bruts et carte des taux lissés côte à côte, avec la même méthode de classes.
- Contrôle R : `spdep::EBest()` (global) et `spdep::EBlocal()` (local).

## 6. Lot 6 : export vers QGIS

- Export **GeoJSON** des limites, avec les résultats en attributs : valeurs de l'indicateur, taux lissés, catégories LISA, valeurs Gi*, groupes de la typologie.
- Export d'un fichier de **style QGIS** (`.qml`) reproduisant les classes et les couleurs de la carte PaluAlerte.
- Export **KML** des mêmes limites et des points (lot 4, floutés si l'option est active), pour ouverture dans Google Earth Pro.
- Court guide intégré : « Ouvrir dans QGIS, appliquer le style, faire la mise en page ».

## 7. Lot 7 : cartes spatio-temporelles

- **Petites cartes multiples** (une par mois ou par année), avec la même échelle de couleurs pour toutes, et option d'animation dans le navigateur.
- Export en planche PNG 300 dpi pour le mémoire.
- Le balayage de Kulldorff est traité au lot 9.

## 8. Lot 8 : cartes de nombres en symboles proportionnels

- Pour un **effectif** (nombre de cas, de décès, d'interventions), proposer une carte en **cercles proportionnels** (surface du cercle proportionnelle à la valeur) placés au centre de chaque zone, avec une légende de 3 ou 4 cercles de référence.
- La carte choroplèthe (aplats de couleur) reste réservée aux **taux et proportions**. Avertissement si l'utilisateur colore les zones selon un effectif brut : les grandes zones ou les zones peuplées paraissent alors à tort plus touchées.
- Option : cercles proportionnels à l'effectif superposés à une choroplèthe du taux.
- Contrôle : rayons vérifiés par calcul (rayon proportionnel à la racine carrée de la valeur) dans le script de tests.

## 9. Lot 9 : balayage spatial de Kulldorff et nuage de Moran

- **Nuage de points de Moran** (valeur standardisée de chaque zone en abscisse, moyenne de ses voisins en ordonnée, pente égale au I de Moran global), affiché avec la carte LISA, ses quatre quadrants nommés comme sur la carte (Anselin, 1996, à vérifier).
- **Statistique de balayage spatial de Kulldorff**, modèle de Poisson, purement spatiale (Kulldorff, 1997, à vérifier) : cas et population par zone, centroïdes ; fenêtres circulaires jusqu'à 50 % de la population ; valeur p par simulation de Monte-Carlo (999 répétitions, graine fixée et écrite dans la traçabilité) ; pour chaque agrégat : zones, cas observés et attendus, **risque relatif**, rapport de vraisemblance, p.
- **Tableau du I de Moran global par année** quand plusieurs années sont disponibles (année, taux moyen, I, valeur attendue, z, p), avec la même matrice de voisinage, et petites cartes LISA multiples (une par année, même légende).
- Carte des agrégats et tableau ; phrase prudente (agrégat statistique, à confronter aux données de terrain et à la qualité des données).
- Version spatio-temporelle (fenêtres cylindriques) : seulement après validation de la version spatiale, et sur avis de l'auteur.
- Contrôle R : `SpatialEpi::kulldorff()` sur les mêmes données (agrégat le plus probable, risque relatif, rapport de vraisemblance ; valeur p comparée avec une tolérance adaptée à la simulation).
- Origine : méthodes utilisées dans des thèses récentes sur le paludisme en Afrique de l'Ouest (GeoDa et SaTScan) ; PaluAlerte les rend disponibles dans le navigateur, vérifiées contre R.

## 10. Exclusions

Géoréférencement d'images, digitalisation, changement de système de coordonnées, géotraitement général, traitement d'images satellitaires (type ENVI) : laissés à QGIS ou SAGA GIS. L'indice de végétation (NDVI) et les autres covariables environnementales ne sont pas calculés dans PaluAlerte : ils sont importés déjà agrégés par zone (avenant 4, lot 4).
Aucun logiciel commercial (ArcGIS, ArcGIS Pro, ENVI, Global Mapper) n'est requis ni recommandé ; QGIS, SAGA GIS et Google Earth Pro sont gratuits.

## 11. Tests et compte rendu

Chaque calcul nouveau est vérifié contre R (classInt, spdep, sf ou geosphere). Compte rendu : bilan des tests en première ligne, fichiers modifiés, captures de cartes exportées, limites, puis demande d'accord pour le commit.
