# Composants de tiers

## Intégrés à l'application

| Composant | Version | Licence | Usage | Emplacement |
|---|---|---|---|---|
| docx (Dolan Miu) | 8.5.0 | MIT (© 2016 Dolan Miu) | Export Word (.docx), produit dans le navigateur | `src/lib/docx.umd.js` (licence : `src/lib/LICENSE-docx.txt`) |

- Source : paquet npm officiel `docx@8.5.0` (`https://registry.npmjs.org/docx/-/docx-8.5.0.tgz`, empreinte SHA-1 de l'archive `656d7ee945cd44146b05878b5af8947c2a229595`, identique au registre npm).
- Fichier `build/index.umd.js`, copié sans modification : SHA-256 `02d568d203c0180af37609bcf5ff6c0919d220f933a88ca896eba0556a08faad`.
- À l'assemblage (`build.sh`, `build.js`), les séquences « <!-- », « <script » et « </script » sont écrites « <\!-- », « <\script », « <\/script » (même sens en JavaScript) pour que le bloc se ferme correctement dans la page. Le code est exécuté seulement au premier export Word.

## Encore chargés depuis un CDN (à intégrer à l'étape E)

| Composant | Version | Licence | Usage |
|---|---|---|---|
| JSZip | 3.10.1 | MIT ou GPLv3 (au choix) | Archive ZIP des figures et tableaux |
| SheetJS (xlsx) | 0.18.5 | Apache 2.0 | Lecture des fichiers Excel et XLSForm |
| PptxGenJS | 3.12.0 | MIT | Export PowerPoint |
| Chart.js | 4.4.1 | MIT | Graphiques de l'application (chargé au démarrage de la page) |
