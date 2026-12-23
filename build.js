// PaluAlerte : assemblage de l'application (équivalent de build.sh, utilisable sous Windows sans Git Bash)
// Usage : node build.js   → produit dist/index.html et dist/worker.js
const fs = require('fs'), path = require('path'), S = p => fs.readFileSync(path.join(__dirname, 'src', p), 'utf8');
// La liste et l'ordre des fichiers sont lus dans build.sh, pour qu'il n'y ait qu'une seule référence
const sh = fs.readFileSync(path.join(__dirname, 'build.sh'), 'utf8'), line = sh.split('\n').find(l => /^\s*cat p2_i18n\.js/.test(l));
const parts = line.trim().replace(/^cat\s+/, '').split(/\s+/);
// Bibliothèque docx 8.5.0 (MIT) intégrée, exécutée au premier export Word (voir THIRD_PARTY.md) ; séquences HTML neutralisées
const libEsc = s => s.replace(/<!--/g, '<\\!--').replace(/<\/script/gi, '<\\/script').replace(/<script/gi, '<\\script');
let html = S('p1_head.html') + '<script type="text/plain" id="lib-docx">' + libEsc(S('lib/docx.umd.js')) + '</script>\n<script>\n';
for (const g of ['geo_gin.js', 'geo_afr.js', 'grid_gin.js', 'ctry_cells.js']) html += S(g) + '\n';
for (const p of parts) html += S(p);
html += '</script>\n</body>\n</html>\n';
fs.mkdirSync(path.join(__dirname, 'dist'), { recursive: true });
fs.writeFileSync(path.join(__dirname, 'dist', 'index.html'), html);
fs.writeFileSync(path.join(__dirname, 'dist', 'worker.js'), S('worker_src.js').replace('__HTML__', () => JSON.stringify(html)));
console.log('Construit : dist/index.html et dist/worker.js (' + parts.length + ' modules)');
