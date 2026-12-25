# Composants de tiers

## Intégrés à l'application

Aucune bibliothèque n'est chargée depuis un serveur externe (CDN) : toutes sont des copies intactes des paquets npm officiels. L'assemblage produit deux formes de l'application :
- **fichier unique** `dist/index.html` (clé USB, usage sans connexion ; joint à chaque version sur GitHub et Zenodo) : Chart.js est exécuté au chargement ; les quatre autres sont gardées en texte dans la page (blocs `<script type="text/plain" id="lib-…">`) et exécutées au premier usage seulement ;
- **version servie par le Worker** (`dist/web.html`, contenue dans `dist/worker.js`) : la page contient Chart.js seulement ; docx, JSZip, SheetJS et PptxGenJS sont servies par le même Worker sur `/lib/docx-8.5.0.js`, `/lib/jszip-3.10.1.js`, `/lib/xlsx-0.18.5.js` et `/lib/pptxgenjs-3.12.0.js` (texte identique octet pour octet aux fichiers ci-dessous), téléchargées en arrière-plan par le service hors ligne après l'affichage, et exécutées au premier usage après vérification de leur empreinte SHA-256 (fichier refusé sinon).

| Composant | Version | Licence | Usage | Emplacement |
|---|---|---|---|---|
| docx (Dolan Miu) | 8.5.0 | MIT (© 2016 Dolan Miu) | Export Word (.docx), produit dans le navigateur | `src/lib/docx.umd.js` (licence : `src/lib/LICENSE-docx.txt`) |
| JSZip (Stuart Knightley et contributeurs) | 3.10.1 | MIT ou GPLv3, au choix (PaluAlerte l'emploie sous MIT) | Archives ZIP (figures et tableaux, paquet « Analyse complète R », paquet de reproductibilité) | `src/lib/jszip.min.js` (licence : `src/lib/LICENSE-jszip.txt`) |
| SheetJS Community Edition (xlsx) | 0.18.5 | Apache 2.0 (© SheetJS LLC) | Lecture des fichiers Excel et OpenDocument, import XLSForm | `src/lib/xlsx.full.min.js` (licence : `src/lib/LICENSE-xlsx.txt`) |
| PptxGenJS (Brent Ely) | 3.12.0 | MIT (© 2015-2022 Brent Ely) | Export PowerPoint (communication, poster) | `src/lib/pptxgen.bundle.js` (licence : `src/lib/LICENSE-pptxgenjs.txt`) |
| Chart.js (Chart.js Contributors) | 4.4.1 | MIT (© 2014-2022 Chart.js Contributors) | Graphiques de l'application | `src/lib/chart.umd.js` (licence : `src/lib/LICENSE-chartjs.txt`) |

Provenance et empreintes (archives téléchargées le 25 décembre 2026 sur le registre npm ; empreintes SHA-1 et SHA-512 de chaque archive identiques à celles publiées par le registre, `npm view <paquet>@<version> dist.shasum dist.integrity`) :

| Paquet npm | Archive (SHA-1) | Fichier copié sans modification | SHA-256 du fichier |
|---|---|---|---|
| `docx@8.5.0` | `656d7ee945cd44146b05878b5af8947c2a229595` | `build/index.umd.js` | `02d568d203c0180af37609bcf5ff6c0919d220f933a88ca896eba0556a08faad` |
| `jszip@3.10.1` | `34aee70eb18ea1faec2f589208a157d1feb091c2` | `dist/jszip.min.js` | `acc7e41455a80765b5fd9c7ee1b8078a6d160bbbca455aeae854de65c947d59e` |
| `xlsx@0.18.5` | `16711b9113c848076b8a177022799ad356eba7d0` | `dist/xlsx.full.min.js` | `c9506197caf809a075b6dee1da0d36fb19da7158ffe8a88e7b0c96c5d8623c99` |
| `pptxgenjs@3.12.0` | `dc31baa53bb97aa69bc8ef8a906220fedc31489a` | `dist/pptxgen.bundle.js` | `cd078ca9e91c6f9e061ee0a3c310d6ff157c3a71b1dea7f40fd53818017266ff` |
| `chart.js@4.4.1` | `ac5dc0e69a7758909158a96fe80ce43b3bb96a9f` | `dist/chart.umd.js` | `74401d738dd3e03ee5dfb3b6841210fe2c4ead8a960c4011ca4ba0b78a9fd8f3` |

Composants inclus dans ces fichiers par leurs auteurs : `pptxgen.bundle.js` contient sa propre copie de JSZip 3.5.0 (MIT) ; à son exécution, PaluAlerte rétablit dans la page JSZip 3.10.1 (PptxGenJS garde sa copie interne). `chart.umd.js` contient @kurkle/color 0.3.2 (MIT).

À l'assemblage (`build.sh`, `build.js`), les séquences « <!-- », « <script » et « </script » sont écrites « <\!-- », « <\script », « <\/script » (même sens en JavaScript : dans SheetJS, elles se trouvent dans des expressions régulières, dans PptxGenJS dans une chaîne de caractères) pour que chaque bloc se ferme correctement dans la page ; JSZip et Chart.js n'en contiennent pas. Contrôle : `tests/essai_hors_ligne.js` (aucune requête hors de la page, exports et mode hors ligne).
