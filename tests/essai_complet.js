// PaluAlerte : essai complet du rapport académique en français et en anglais (étape E3, § 9 du cahier des charges), sur le fichier unique dist/index.html.
// Quatre rapports (données FICTIVES) : césarienne (format thèse) et échelle de Likert (format mémoire), en français et en anglais, chaque point en
// tableau et figure. Pour chacun :
//  - navigateur : aucune erreur JavaScript, aucune valeur manquante affichée (NaN, undefined, Infinity, [object…]), aucun mot de l'interface
//    dans l'autre langue (titres, légendes, paragraphes ; les modalités des données restent celles du fichier) ; capture d'écran du début ;
//  - Microsoft Word (verifier_word.ps1) : le .docx s'ouvre, tous les champs se mettent à jour sans erreur, les listes des tableaux et des
//    figures ont autant d'entrées que le rapport, autant d'images et de tableaux que le rapport ;
//  - Rscript : le code R du rapport s'exécute sans erreur ; chaque figure R porte le numéro d'une figure du rapport, et ses valeurs
//    (barres, points, effectifs) sont celles de la figure du rapport.
// Usage (dans tests/) : node essai_complet.js [chemin de chrome.exe] [--url=https://palualerte-test…/]  →  « Essai complet : N contrôles réussis, 0 échec »
const { spawn, execFileSync } = require('child_process'), fs = require('fs'), path = require('path'), os = require('os');
const ARGS = process.argv.slice(2), URLA = (ARGS.find(a => a.startsWith('--url=')) || '').slice(6), CHR = ARGS.find(a => !a.startsWith('--'));
const CHROME = CHR || ['C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe', '/usr/bin/google-chrome', '/usr/bin/chromium'].find(p => fs.existsSync(p));
if (!CHROME) { console.log('Chrome introuvable'); process.exit(1); }
// --url=https://… : même essai sur la version découpée servie par le Worker (essai en ligne) ; sinon le fichier unique dist/index.html
const HTML = URLA || 'file:///' + path.resolve(__dirname, '../dist/index.html').replace(/\\/g, '/'), PORT = 9469, sleep = ms => new Promise(r => setTimeout(r, ms));
const OUT = path.join(__dirname, 'sortie_complet'); fs.rmSync(OUT, { recursive: true, force: true }); fs.mkdirSync(OUT, { recursive: true });
const prof = fs.mkdtempSync(path.join(os.tmpdir(), 'palu_complet_'));
let ok = 0, ko = 0; const note = (c, m) => { if (c) ok++; else ko++; console.log((c ? 'RÉUSSI : ' : 'ÉCHEC  : ') + m); };
const CASES = [
  { nom: 'cesarienne_these_fr', lang: 'fr', nat: 'these', file: 'donnees_cesarienne_fictives.csv', y: 'indication_documentee', ylev: 'Oui' },
  { nom: 'cesarienne_these_en', lang: 'en', nat: 'these', file: 'donnees_cesarienne_fictives.csv', y: 'indication_documentee', ylev: 'Oui' },
  { nom: 'likert_memoire_fr', lang: 'fr', nat: 'memoire', file: 'donnees_likert_fictives.csv', y: 'satisfaction', ylev: '' },
  { nom: 'likert_memoire_en', lang: 'en', nat: 'memoire', file: 'donnees_likert_fictives.csv', y: 'satisfaction', ylev: '' }];
// Mots de l'interface, propres à une langue (jamais des modalités des fichiers d'essai)
const LEAK = { en: /\b(Tableau|Effectif|Pourcentage|Médiane|Moyenne|écart-type|Intervalle de confiance|Résultats|Méthodes|Discussion des|modalités?|selon|significati(f|ve)s?|enquêtées?|répondantes?|n'est pas|Aucune?)\b/i,
  fr: /\b(Table \d|Count|Percentage|Median|Mean|standard deviation|confidence interval|Results|Methods|categor(y|ies)|according to|significant|respondents?|is not|None)\b/i };
const REPORT = c => `(async () => { const wait = ms => new Promise(r => setTimeout(r, ms)); localStorage.removeItem('palu_acad'); localStorage.setItem('palu_frame', JSON.stringify({ type: '${c.nat}' }));
  ACAD.rcode = '1'; applyLang('${c.lang}'); await wait(300); goTab('vAnalyse'); loadDataset(${JSON.stringify(fs.readFileSync(path.join(__dirname, c.file), 'utf8'))}, ${JSON.stringify(c.file)}, 'user'); await wait(400);
  const kOf = n => (DS.cols.find(x => x.name === n) || {}).key; $('xDesign').value = 'enquete'; $('xDesign').onchange(); $('xY').value = kOf('${c.y}'); $('xY').onchange(); ${c.ylev ? `$('xYlev').value = '${c.ylev}';` : ''}
  document.querySelectorAll('.xX').forEach(b => { if (!b.disabled) b.checked = true; });
  AREP = anaSurvey(); showReport(AREP); await wait(2500);
  Object.keys(AREP._rPts || {}).filter(k => !/synthese/.test(k)).forEach(k => { ACAD.pt[k] = { show: 'both' }; }); showReport(AREP); await wait(3500); window.scrollTo(0, 0); })()`;
// Contenu du rapport affiché : légendes, textes, valeurs des figures (par numéro)
const SCAN = `(() => { const box = document.querySelector('.report[data-acad]'); if (!box) return null; const txt = [];
  box.querySelectorAll('h1, h2, h3, h4, p, li, th, .tcap, .fcap').forEach(e => { if (!e.closest('.noprint') && !e.closest('pre')) txt.push(e.innerText); });
  const figs = [...box.querySelectorAll('p.fcap')].map(p => { const lab = (p.querySelector('b') || p).innerText.replace(/\\s*[:.]\\s*$/, '').trim(); let el = p.previousElementSibling, cv = el && el.querySelector ? el.querySelector('canvas') : null;
    const vals = []; const walk = v => { if (typeof v === 'number') { if (Number.isFinite(v)) vals.push(v); } else if (Array.isArray(v)) v.forEach(walk); else if (v && typeof v === 'object') ['x', 'y'].forEach(k => walk(v[k])); };
    const F = cv && FIG[cv.id]; if (F && F.cfg) F.cfg.data.datasets.forEach(d => walk(d.data)); return { lab, id: cv ? cv.id : null, kind: F ? F.kind : (el && el.querySelector && el.querySelector('svg') ? 'svg' : '?'), vals }; });
  return { txt: txt.join('\\n'), nT: box.querySelectorAll('p.tcap').length, nF: figs.length, figs, title: (box.querySelector('h1') || {}).innerText || '' }; })()`;
const EXPORT = name => `(async () => { let blob = null; const keep = saveBlob; saveBlob = (n, b) => { blob = b; }; try { await exportDocx(AREP, ${JSON.stringify(name)}, null); } finally { saveBlob = keep; }
  const u = new Uint8Array(await blob.arrayBuffer()); let s = ''; for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000)); return btoa(s); })()`;

(async () => {
  const res = {};
  const proc = spawn(CHROME, ['--headless=new', '--disable-gpu', '--no-first-run', '--window-size=1200,1600', `--remote-debugging-port=${PORT}`, `--user-data-dir=${prof}`, 'about:blank'], { stdio: 'ignore' });
  let ws; try {
    let tgt; for (let k = 0; k < 50 && !tgt; k++) { await sleep(200); try { tgt = (await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json()).find(t => t.type === 'page'); } catch (e) { } }
    ws = new WebSocket(tgt.webSocketDebuggerUrl); await new Promise((r, j) => { ws.onopen = r; ws.onerror = j; });
    let id = 0; const W = {}; let errs = [];
    ws.onmessage = m => { const d = JSON.parse(m.data); if (d.id && W[d.id]) { W[d.id](d); delete W[d.id]; }
      if (d.method === 'Runtime.exceptionThrown') errs.push(d.params.exceptionDetails.exception ? d.params.exceptionDetails.exception.description.split('\n')[0] : d.params.exceptionDetails.text);
      if (d.method === 'Runtime.consoleAPICalled' && d.params.type === 'error') errs.push('console : ' + d.params.args.map(a => a.value || a.description || '').join(' ').slice(0, 200)); };
    const send = (method, params) => new Promise(r => { const i = ++id; W[i] = r; ws.send(JSON.stringify({ id: i, method, params })); });
    const ev = async expr => { const r = await send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true, timeout: 300000 }); if (r.result.exceptionDetails) throw new Error(r.result.exceptionDetails.exception ? r.result.exceptionDetails.exception.description.split('\n')[0] : r.result.exceptionDetails.text); return r.result.result.value; };
    await send('Runtime.enable', {}); await send('Page.enable', {});
    for (const c of CASES) {
      await send('Page.navigate', { url: HTML }); for (let k = 0; k < 160; k++) { await sleep(250); try { if (await ev("document.readyState === 'complete' && typeof ACAD === 'object' && typeof exportDocx === 'function'")) break; } catch (e) { } }
      errs = []; const tag = c.nom;
      try { await ev(REPORT(c)); } catch (e) { errs.push('production : ' + e.message); }
      const S = await ev(SCAN); if (!S) { note(false, `${tag} : rapport non affiché`); continue; }
      note(S.nT > 0 && S.nF > 0, `${tag} : rapport produit (« ${S.title.slice(0, 60)} ») : ${S.nT} tableaux, ${S.nF} figures`);
      const bad = (S.txt.match(/\b(NaN|undefined|Infinity|null)\b|\[object [A-Za-z]+\]/g) || []);
      note(!bad.length, `${tag} : aucune valeur manquante affichée${bad.length ? ' : ' + [...new Set(bad)].join(', ') : ''}`);
      // Hors références bibliographiques (titres dans leur langue d'origine) et hors textes entre guillemets (noms et modalités des données)
      const isRef = l => /\b(1[89]|20)\d{2}\b/.test(l) && /;\s*\d+|\d+\s*[-–]\s*\d+|Press|Wiley|Springer|doi/i.test(l), unq = l => l.replace(/«[^»]*»|“[^”]*”|"[^"]*"|‘[^’]*’/g, ' ');
      const lines = S.txt.split('\n').filter(l => !isRef(l)).map(unq).filter(l => LEAK[c.lang].test(l)), hits = [...new Set(lines.map(l => (l.match(LEAK[c.lang]) || [''])[0]))];
      note(!lines.length, `${tag} : aucun mot de l'interface dans l'autre langue${lines.length ? ' : « ' + hits.join(' », « ') + ' » (ex. : ' + lines.slice(0, 3).map(l => '« ' + l.slice(0, 110) + ' »').join(' ; ') + ')' : ''}`);
      // Capture d'écran du début du rapport
      try { const top = await ev("(() => { const b = document.querySelector('.report[data-acad]'); return b.getBoundingClientRect().top + window.scrollY; })()"); await sleep(300);
        const shot = await send('Page.captureScreenshot', { format: 'png', clip: { x: 0, y: top, width: 1200, height: 1500, scale: 0.8 }, captureBeyondViewport: true }); fs.writeFileSync(path.join(OUT, `capture_${tag}.png`), Buffer.from(shot.result.data, 'base64')); } catch (e) { }
      // Word et code R
      let b64 = null; try { b64 = await ev(EXPORT(tag)); } catch (e) { errs.push('export Word : ' + e.message); }
      if (b64) fs.writeFileSync(path.join(OUT, tag + '.docx'), Buffer.from(b64, 'base64'));
      const dir = path.join(OUT, tag); fs.mkdirSync(dir); fs.writeFileSync(path.join(dir, 'analyse.R'), await ev('rcScript(AREP)')); fs.copyFileSync(path.join(__dirname, c.file), path.join(dir, c.file));
      if (errs.length) console.log('   Erreurs : ' + [...new Set(errs)].slice(0, 5).join(' | ')); note(!errs.length, `${tag} : aucune erreur JavaScript`);
      res[tag] = S;
    }
  } catch (e) { note(false, 'ERREUR ' + e.message); }
  finally { try { ws && ws.close(); } catch (e) { } proc.kill(); setTimeout(() => { try { fs.rmSync(prof, { recursive: true, force: true }); } catch (e) { } }, 1500); }

  // Microsoft Word : ouverture, mise à jour des champs, listes des tableaux et des figures
  let W = []; try { W = execFileSync('powershell', ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', path.join(__dirname, 'verifier_word.ps1'), OUT], { encoding: 'utf8', timeout: 900000 }).split(/\r?\n/).filter(l => l.trim().startsWith('{')).map(l => JSON.parse(l)); }
  catch (e) { note(false, 'Word : ' + String(e.message).split('\n')[0]); }
  for (const c of CASES) { const S = res[c.nom], w = W.find(x => x.fichier === c.nom + '.docx'); if (!S) continue;
    if (!w || !w.ouvert) { note(false, `${c.nom} : Word n'ouvre pas le document${w && w.erreur ? ' (' + w.erreur + ')' : ''}`); continue; }
    const seqF = (w.seq || {}).Figure || 0, seqT = (w.seq || {}).Tableau || (w.seq || {}).Table || 0, L = w.listes || [];
    note(!w.erreur && !w.erreurs_champs, `${c.nom} : ouvert dans Word ${w.pages} pages, champs mis à jour sans erreur`);
    note(seqF === S.nF && seqT === S.nT, `${c.nom} : légendes numérotées dans Word : ${seqT} tableaux et ${seqF} figures (rapport : ${S.nT} et ${S.nF})`);
    const lf = L.map(x => x.entrees); note(L.length >= 2 && lf.includes(S.nF) && lf.includes(S.nT) && !L.some(x => x.erreur), `${c.nom} : listes des tableaux et des figures générées par Word : ${lf.join(' et ')} entrées (première : « ${(L.find(x => x.entrees === S.nF) || {}).premiere || ''} »)`);
    note(w.images >= S.nF && w.tableaux >= S.nT, `${c.nom} : ${w.images} images et ${w.tableaux} tableaux dans le document (au moins ${S.nF} et ${S.nT})`);
  }

  // Rscript : exécution du code R et comparaison des figures avec celles du rapport (numéro et valeurs)
  for (const c of CASES) { const S = res[c.nom]; if (!S) continue; const dir = path.join(OUT, c.nom).replace(/\\/g, '/'), chk = path.join(OUT, c.nom, 'controle.R');
    fs.writeFileSync(chk, `setwd(${JSON.stringify(dir)}); pdf(NULL)
ok <- tryCatch({ source("analyse.R", echo = FALSE, encoding = "UTF-8"); TRUE }, error = function(e) { cat("ERREUR", conditionMessage(e), "\\n"); FALSE })
cat("EXECUTION", ok, "\\n")
if (ok) { V <- lapply(FIG, function(f) { b <- ggplot2::ggplot_build(f); v <- unlist(lapply(b$data, function(d) unlist(d[intersect(names(d), c("x", "y", "xmin", "xmax", "ymin", "ymax", "lower", "middle", "upper", "outliers"))]))); v <- suppressWarnings(as.numeric(v)); v[is.finite(v)] })
  jsonlite::write_json(list(noms = names(FIG), valeurs = unname(V), tab = names(TAB)), "figures_R.json", digits = NA, auto_unbox = FALSE) }
`);
    let o = ''; try { o = execFileSync('Rscript', [chk], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], timeout: 900000 }); } catch (e) { o = (e.stdout || '') + (e.stderr || ''); }
    const okR = /EXECUTION TRUE/.test(o); note(okR, `${c.nom} : code R exécuté sans erreur par Rscript${okR ? '' : ' : ' + o.split('\n').filter(l => /ERREUR|Error/.test(l)).slice(0, 2).join(' | ')}`);
    if (!okR) continue; const J = JSON.parse(fs.readFileSync(path.join(OUT, c.nom, 'figures_R.json'), 'utf8')), byLab = new Map(S.figs.map(f => [f.lab, f]));
    const miss = J.noms.filter(n => !byLab.has(n)); note(J.noms.length > 0 && !miss.length, `${c.nom} : ${J.noms.length} figures R, toutes sous le numéro d'une figure du rapport${miss.length ? ' ; absentes du rapport : ' + miss.join(', ') : ''}`);
    const r6 = v => Math.round(v * 1e6) / 1e6, diff = [];
    J.noms.forEach((n, i) => { const f = byLab.get(n); if (!f || !f.vals.length) return; const R = new Set((J.valeurs[i] || []).map(r6)), lost = f.vals.filter(v => !R.has(r6(v)));
      if (lost.length) diff.push(`${n} (${lost.length} valeur(s) sur ${f.vals.length}, ex. ${lost.slice(0, 3).map(v => +v.toFixed(4)).join(', ')})`); });
    const cmp = J.noms.filter(n => byLab.has(n) && byLab.get(n).vals.length).length;
    note(!diff.length, `${c.nom} : valeurs des figures identiques dans R et dans le rapport : ${cmp - diff.length} figure(s) sur ${cmp}${diff.length ? ' ; écarts : ' + diff.slice(0, 4).join(' ; ') : ''}`);
  }
  if (URLA) console.log('Page essayée : ' + URLA);
  console.log(`\nEssai complet : ${ok} contrôle(s) réussi(s), ${ko} échec(s).`); setTimeout(() => process.exit(ko ? 1 : 0), 1500);
})();
