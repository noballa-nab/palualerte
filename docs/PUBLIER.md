# Publier le code sur GitHub et obtenir un DOI sur Zenodo

## 1. GitHub (15 minutes)
1. Créer un compte sur https://github.com (gratuit).
2. Bouton « + » puis « New repository » ; nom : `palualerte` ; visibilité : **Public** ; ne cocher aucune option ; « Create repository ».
3. Sur la page du dépôt vide : « uploading an existing file ».
4. Glisser tout le contenu du dossier `palualerte-depot` (fichiers et dossiers), puis « Commit changes ».

## 2. Zenodo (10 minutes)
1. Aller sur https://zenodo.org et se connecter avec le compte GitHub (« Log in with GitHub »).
2. Menu du compte, « GitHub » ; activer l'interrupteur à côté de `palualerte`.
3. Revenir sur GitHub, dans le dépôt : « Releases », « Create a new release » ; étiquette de la version (par exemple `v4.4`). Joindre le **fichier unique** `dist/index.html` renommé `palualerte-<version>.html` (toutes les bibliothèques dans la page : il s'ouvre sans connexion, par exemple depuis une clé USB) ; « Publish release ». Zenodo archive le code de la release, qui contient aussi `dist/index.html`.
4. Quelques minutes plus tard, Zenodo crée l'archive et attribue un **DOI** (visible sur zenodo.org, « Upload »).
5. Relier le DOI à l'ORCID : sur orcid.org, « Works », « Add », « Search & link », Zenodo (ou ajout manuel par DOI).

## 3. Afficher le dépôt et le DOI dans l'application
Dans `src/p2_i18n.js`, renseigner `depot: "https://github.com/<votre-compte>/palualerte"`, puis reconstruire (`sh build.sh`) et republier `dist/worker.js`. L'onglet « À propos » affichera le lien.
