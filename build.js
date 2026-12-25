// PaluAlerte : assemblage de l'application (équivalent de build.sh, utilisable sous Windows sans Git Bash)
// Usage : node build.js   → produit dist/index.html et dist/worker.js
const fs = require('fs'), path = require('path'), S = p => fs.readFileSync(path.join(__dirname, 'src', p), 'utf8');
// La liste et l'ordre des fichiers sont lus dans build.sh, pour qu'il n'y ait qu'une seule référence
const sh = fs.readFileSync(path.join(__dirname, 'build.sh'), 'utf8'), line = sh.split('\n').find(l => /^\s*cat p2_i18n\.js/.test(l));
const parts = line.trim().replace(/^cat\s+/, '').split(/\s+/);
// Bibliothèques de tiers intégrées, copies intactes des paquets npm (voir THIRD_PARTY.md) ; séquences HTML neutralisées (même sens en JavaScript).
// Chart.js est exécuté au chargement (graphiques de l'application) ; docx, JSZip, SheetJS et PptxGenJS sont gardés en texte et exécutés au premier usage.
const libEsc = s => s.replace(/<!--/g, '<\\!--').replace(/<\/script/gi, '<\\/script').replace(/<script/gi, '<\\script');
const LIBS = [['docx', 'docx.umd.js'], ['jszip', 'jszip.min.js'], ['xlsx', 'xlsx.full.min.js'], ['pptx', 'pptxgen.bundle.js']];
let html = S('p1_head.html') + '<script id="lib-chart">' + libEsc(S('lib/chart.umd.js')) + '</script>\n'
  + LIBS.map(([k, f]) => '<script type="text/plain" id="lib-' + k + '">' + libEsc(S('lib/' + f)) + '</script>\n').join('') + '<script>\n';
for (const g of ['geo_gin.js', 'geo_afr.js', 'grid_gin.js', 'ctry_cells.js']) html += S(g) + '\n';
for (const p of parts) html += S(p);
html += '</script>\n</body>\n</html>\n';
fs.mkdirSync(path.join(__dirname, 'dist'), { recursive: true });
fs.writeFileSync(path.join(__dirname, 'dist', 'index.html'), html);
// Version découpée (page principale, puis /lib/…) et Worker : build_web.js, commun avec build.sh
require('./build_web.js');
console.log('Construit : dist/index.html (fichier unique), dist/web.html et dist/worker.js (' + parts.length + ' modules)');
