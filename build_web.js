// PaluAlerte : version découpée servie par le Worker (étape E1b), appelée par build.js et build.sh après dist/index.html.
// - dist/index.html : fichier unique (toutes les bibliothèques dans la page), pour la clé USB et l'usage sans connexion ; il n'est pas modifié ici.
// - dist/web.html : même page sans les blocs de docx, JSZip, SheetJS et PptxGenJS ; à leur place, la liste LIB_NET (adresse /lib/…, empreinte
//   SHA-256, taille). Chart.js reste dans la page (graphiques dès l'affichage).
// - dist/worker.js : le Worker, avec dist/web.html et le texte exact des quatre bibliothèques (copies intactes des paquets npm : leur empreinte
//   SHA-256 est celle de THIRD_PARTY.md), servies sur /lib/<nom>-<version>.js et téléchargées en arrière-plan par le service hors ligne.
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const R = p => path.join(__dirname, p), S = p => fs.readFileSync(R('src/' + p), 'utf8');
const LIBS = [['docx', 'docx.umd.js', 'docx-8.5.0.js'], ['jszip', 'jszip.min.js', 'jszip-3.10.1.js'], ['xlsx', 'xlsx.full.min.js', 'xlsx-0.18.5.js'], ['pptx', 'pptxgen.bundle.js', 'pptxgenjs-3.12.0.js']];
let html = fs.readFileSync(R('dist/index.html'), 'utf8');
const net = {}, files = {};
for (const [k, src, name] of LIBS) {
  const re = new RegExp('<script type="text/plain" id="lib-' + k + '">[\\s\\S]*?</script>\\n'), m = html.match(re);
  if (!m) throw new Error('bloc lib-' + k + ' absent de dist/index.html');
  html = html.replace(re, '');
  const buf = fs.readFileSync(R('src/lib/' + src)), p = '/lib/' + name;
  net[k] = { p, sha: crypto.createHash('sha256').update(buf).digest('hex'), ko: Math.round(buf.length / 1024) };
  files[p] = buf.toString('utf8'); if (!Buffer.from(files[p], 'utf8').equals(buf)) throw new Error(src + ' : pas en UTF-8 exact');
}
// Liste des bibliothèques différées, lue par loadLib (p8_fig.js) ; placée juste avant le code de l'application
const at = html.indexOf('<script>\n'); if (at < 0) throw new Error('début du code de l\'application introuvable');
html = html.slice(0, at) + '<script>window.LIB_NET = ' + JSON.stringify(net) + ';</script>\n' + html.slice(at);
fs.writeFileSync(R('dist/web.html'), html);
const w = S('worker_src.js').replace('__HTML__', () => JSON.stringify(html)).replace('__LIBS__', () => JSON.stringify(files));
fs.writeFileSync(R('dist/worker.js'), w);
module.exports = { net };
if (require.main === module) console.log('Version découpée : dist/web.html et dist/worker.js (' + Object.keys(files).length + ' bibliothèques sur /lib/)');
