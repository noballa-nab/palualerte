// PaluAlerte : contrôle du code R produit pour le rapport académique (étape D1), dans Chrome sans fenêtre.
// Pour chaque cas (données FICTIVES), on enregistre dans sortie_code_R/<cas>/ : le fichier de données, le code R du rapport (analyse.R)
// et les tableaux affichés par le rapport (attendu.json : cellules sans balises). Puis : Rscript verifier_code_R.R
// exécute chaque analyse.R et compare, cellule par cellule, les tableaux de R (liste TAB) à ceux du rapport.
// Usage (dans tests/) : node essai_code_R.js [chemin de chrome.exe]
const { spawn } = require('child_process'), fs = require('fs'), path = require('path'), os = require('os');
const CHROME = process.argv[2] || ['C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe', '/usr/bin/google-chrome', '/usr/bin/chromium'].find(p => fs.existsSync(p));
const HTML = path.resolve(__dirname, '../dist/index.html'), OUT = path.join(__dirname, 'sortie_code_R'), PORT = 9461, sleep = ms => new Promise(r => setTimeout(r, ms));
if (!CHROME) { console.log('Chrome introuvable'); process.exit(1); }
const F = n => fs.readFileSync(path.join(__dirname, n), 'utf8');
fs.rmSync(OUT, { recursive: true, force: true }); fs.mkdirSync(OUT, { recursive: true }); const prof = fs.mkdtempSync(path.join(os.tmpdir(), 'palu_rcode_'));
const proc = spawn(CHROME, ['--headless=new', '--disable-gpu', '--no-first-run', '--window-size=1200,1600', `--remote-debugging-port=${PORT}`, `--user-data-dir=${prof}`, 'about:blank'], { stdio: 'ignore' });

// Enquête (onglet Analyse et rapport) : fichier, variable dépendante, variables explicatives (toutes), réglages
const SURVEY = (file, csv, y, ylev, opt = {}) => `(async () => { const wait = ms => new Promise(r => setTimeout(r, ms)); localStorage.removeItem('palu_acad'); localStorage.setItem('palu_frame', JSON.stringify({ type: '${opt.nat || 'these'}' }));
  ACAD.rcode = '1'; applyLang('${opt.lang || 'fr'}'); await wait(300); goTab('vAnalyse'); loadDataset(${JSON.stringify(csv)}, '${file}', 'file'); await wait(300);
  const kOf = n => (DS.cols.find(c => c.name === n) || {}).key; $('xDesign').value = 'enquete'; $('xDesign').onchange(); $('xY').value = kOf('${y}'); $('xY').onchange(); ${ylev ? `$('xYlev').value = '${ylev}';` : ''}
  document.querySelectorAll('.xX').forEach(b => { if (!b.disabled) b.checked = ${opt.xs ? JSON.stringify(opt.xs) + '.map(kOf).includes(b.value)' : 'true'}; });
  ${opt.w ? `$('xW').value = kOf('${opt.w}'); $('xCl').value = kOf('${opt.cl}'); $('xSt').value = kOf('${opt.st}');` : ''}
  AREP = anaSurvey(); showReport(AREP); await wait(2500); window.__REP = AREP; })()`;
const CASES = [
  { nom: 'cesarienne_these_fr', file: 'donnees_cesarienne_fictives.csv', js: SURVEY('donnees_cesarienne_fictives.csv', F('donnees_cesarienne_fictives.csv'), 'indication_documentee', 'Oui') },
  { nom: 'cesarienne_rapport_en', file: 'donnees_cesarienne_fictives.csv', js: SURVEY('donnees_cesarienne_fictives.csv', F('donnees_cesarienne_fictives.csv'), 'indication_documentee', 'Oui', { nat: 'rapport', lang: 'en' }) },
  { nom: 'likert_memoire_fr', file: 'donnees_likert_fictives.csv', js: SURVEY('donnees_likert_fictives.csv', F('donnees_likert_fictives.csv'), 'satisfaction', '', { nat: 'memoire', xs: ['age', 'zone', 'frequence_moustiquaire', 'raisons_absence', 'niveau_connaissance_avant', 'attente_min_avant'] }) },
  { nom: 'enquete_ponderee_fr', file: 'donnees_enquete.csv', js: SURVEY('donnees_enquete.csv', F('donnees_enquete.csv'), 'y', '1', { xs: ['g', 'x'], w: 'w', cl: 'cl', st: 'st' }) },
  // Projet guidé : exemple « éducation » (échelle de plusieurs items, alpha de Cronbach)
  { nom: 'projet_education_fr', file: null, js: `(async () => { const wait = ms => new Promise(r => setTimeout(r, ms)); localStorage.removeItem('palu_acad'); ACAD.rcode = '1'; applyLang('fr'); await wait(300); goTab('vProjet'); await wait(500);
      $('pjEx2').click(); await wait(800); $('pjRun').click(); await wait(4000); window.__REP = PRJ.rep; window.__DATA = { name: PRJ.data.name, text: PRJ.data.text }; })()` }];

// Dans la page : tableaux des points qui ont un code R (numéro, cellules sans balises), code R complet
const GRAB = () => { const rep = window.__REP, CN = capNums(rep), clean = s => stripTags(String(s === undefined || s === null ? '' : s)).replace(/&quot;/g, '"').replace(/&#39;/g, "'").trim(); let t = 0; const tabs = {};
  rep.sections.forEach(s => s.blocks.forEach(b => { if (!b.table) return; const lab = (LANG === 'fr' ? 'Tableau ' : 'Table ') + CN.T[t++].lab, pt = b._pid && rep._rPts && rep._rPts[b._pid];
    if (pt && pt.r && rcPoint(pt, null, null)) tabs[lab] = b.table.rows.map(r => r.map(clean)); }));
  return { tabs, code: rcScript(rep), annexe: !!rep.sections.find(s => s._k === 'rcode' && s.blocks.length > 2), titre: (rep.sections.find(s => s._k === 'rcode') || {}).title || '', data: window.__DATA || null }; };

(async () => { let ws, ok = true; try {
  let tgt; for (let k = 0; k < 50 && !tgt; k++) { await sleep(200); try { tgt = (await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json()).find(t => t.type === 'page'); } catch (e) { } }
  ws = new WebSocket(tgt.webSocketDebuggerUrl); await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
  let id = 0; const W = {}, errs = []; ws.onmessage = m => { const d = JSON.parse(m.data); if (d.id && W[d.id]) { W[d.id](d); delete W[d.id]; }
    if (d.method === 'Runtime.exceptionThrown') errs.push(d.params.exceptionDetails.exception ? d.params.exceptionDetails.exception.description.split('\n')[0] : d.params.exceptionDetails.text); };
  const send = (method, params) => new Promise(r => { const i = ++id; W[i] = r; ws.send(JSON.stringify({ id: i, method, params })); });
  const ev = async (expr, aw = true) => { const r = await send('Runtime.evaluate', { expression: expr, awaitPromise: aw, returnByValue: true, timeout: 300000 }); if (r.result.exceptionDetails) throw new Error(r.result.exceptionDetails.exception ? r.result.exceptionDetails.exception.description.split('\n')[0] : 'erreur'); return r.result.result.value; };
  await send('Runtime.enable', {});
  for (const C of CASES) {
    await send('Page.navigate', { url: 'file:///' + HTML.replace(/\\/g, '/') }); let ready = false; for (let k = 0; k < 400 && !ready; k++) { await sleep(250); ready = await ev("document.readyState==='complete'&&typeof ACAD==='object'&&typeof rcScript==='function'", false); }
    await ev(C.js); const G = await ev(`(${GRAB})()`, false), dir = path.join(OUT, C.nom); fs.mkdirSync(dir, { recursive: true });
    if (C.file) fs.copyFileSync(path.join(__dirname, C.file), path.join(dir, C.file)); else if (G.data) fs.writeFileSync(path.join(dir, G.data.name), G.data.text);
    fs.writeFileSync(path.join(dir, 'analyse.R'), G.code); fs.writeFileSync(path.join(dir, 'attendu.json'), JSON.stringify({ tabs: G.tabs, annexe: G.annexe, titre: G.titre }, null, 1));
    console.log(`${C.nom} : ${Object.keys(G.tabs).length} tableau(x) à comparer ; annexe « ${G.titre} » ${G.annexe ? 'remplie' : 'ABSENTE'}`); if (!G.annexe || !Object.keys(G.tabs).length) ok = false; }
  if (errs.length) { ok = false; console.log('Erreurs JavaScript :', errs.slice(0, 5)); } else console.log('Aucune erreur JavaScript.');
} catch (e) { ok = false; console.log('ERREUR', e.message); } finally { try { ws && ws.close(); } catch (e) { } proc.kill(); setTimeout(() => { try { fs.rmSync(prof, { recursive: true, force: true }); } catch (e) { } process.exit(ok ? 0 : 1); }, 800); } })();
