// PaluAlerte : production automatique des fichiers Word (.docx) à contrôler, dans Chrome sans fenêtre.
// Rapports produits (données FICTIVES) : rapport académique « césarienne » en français et en anglais, rapport « audit » (contrôle de la qualité des données, diagramme de flux),
// calculateur « tableau 2 × 2 » au format académique.
// Pour chaque fichier, on note ce que montre le rapport affiché (tableaux, figures, numéros, références, notes) et les requêtes réseau pendant l'export.
// Usage (dans tests/) : node essai_docx.js [chemin de chrome.exe]   → sortie_docx/*.docx et sortie_docx/*.json ; puis : python verifier_docx.py
const { spawn } = require('child_process'), fs = require('fs'), path = require('path'), os = require('os');
const CHROME = process.argv[2] || ['C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe', '/usr/bin/google-chrome', '/usr/bin/chromium'].find(p => fs.existsSync(p));
const HTML = path.resolve(__dirname, '../dist/index.html'), OUT = path.join(__dirname, 'sortie_docx'), PORT = 9431, sleep = ms => new Promise(r => setTimeout(r, ms));
const CSV = fs.readFileSync(path.join(__dirname, 'donnees_cesarienne_fictives.csv'), 'utf8'), AUDCSV = fs.readFileSync(path.join(__dirname, 'donnees_audit_fictives.csv'), 'utf8'), PECSV = fs.readFileSync(path.join(__dirname, 'donnees_petits_effectifs_fictives.csv'), 'utf8');
if (!CHROME) { console.log('Chrome introuvable : indiquez son chemin, par exemple node essai_docx.js "C:/Program Files/Google/Chrome/Application/chrome.exe"'); process.exit(1); }
fs.mkdirSync(OUT, { recursive: true }); const prof = fs.mkdtempSync(path.join(os.tmpdir(), 'palu_docx_'));
const proc = spawn(CHROME, ['--headless=new', '--disable-gpu', '--no-first-run', '--window-size=1200,1600', `--remote-debugging-port=${PORT}`, `--user-data-dir=${prof}`, 'about:blank'], { stdio: 'ignore' });

// Dans la page : ce que montre le rapport affiché (conteneur box)
const SEEN = box => { const R = box.querySelector('.report'), num = s => [...R.querySelectorAll(s + ' b')].map(b => b.innerText.replace(/^\s*(Tableau|Table|Figure)\s+/, '').replace(/\s*[:.]\s*$/, '').trim()).join(',');
  const h2 = [...R.querySelectorAll('h2')].find(h => /Références|References/.test(h.innerText)); let refs = 0; if (h2) { let e = h2.nextElementSibling; while (e && e.tagName !== 'H2') { refs += e.tagName === 'UL' ? e.querySelectorAll('li').length : 0; e = e.nextElementSibling; } }
  const notes = [...R.querySelectorAll('p.tcap')].filter(p => { const tw = p.nextElementSibling, n = tw && tw.nextElementSibling; return n && n.matches('p.cap'); }).length;
  const h2s = [...R.querySelectorAll('h2')].map(h => h.innerText.trim()), figCaps = [...R.querySelectorAll('p.fcap')].map(p => p.innerText);
  // Étape D0 : « < 0,001 » visibles dans le rapport imprimable (commandes d'écran retirées), et lecture des balises sur un texte piège
  const pr = R.cloneNode(true); pr.querySelectorAll('.noprint,select,input,label,details,button,script,style').forEach(e => e.remove()); const lt = (pr.textContent.match(/<\s0[,.]001/g) || []).length;
  const piege = '<b>p</b> < 0,001 ; OR > 2 <i>x</i>', runs = docxRuns(window.docx || { TextRun: function (o) { this.o = o; } }, piege).map(r => (r.o || r.options || {}).text || '').join('');
  return { lt, strip: stripTags(piege), h2: h2s, figCaps, tabCols: [...R.querySelectorAll('table')].map(t => t.querySelectorAll('thead th').length), tabAff: R.querySelectorAll('p.tcap').length, figAff: R.querySelectorAll('p.fcap').length, tabNums: num('p.tcap'), figNums: num('p.fcap'), refsAff: refs, notesAff: notes }; };
// Dans la page : export Word sans téléchargement réel (le fichier est récupéré en base 64)
const EXPORT = async rep => { let blob = null; const keep = saveBlob; saveBlob = (n, b) => { blob = b; }; try { await exportDocx(rep, 'rapport', null); } finally { saveBlob = keep; }
  const u = new Uint8Array(await blob.arrayBuffer()); let s = ''; for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000)); return btoa(s); };
const CASES = [
  { nom: 'cesarienne_fr', lang: 'fr', js: `(async () => { const wait = ms => new Promise(r => setTimeout(r, ms)); localStorage.removeItem('palu_acad'); applyLang('fr'); await wait(300); goTab('vAnalyse'); loadDataset(CSV, 'donnees_cesarienne_fictives.csv', 'file'); await wait(300);
      const kOf = n => (DS.cols.find(c => c.name === n) || {}).key; $('xDesign').value = 'enquete'; $('xDesign').onchange(); $('xY').value = kOf('indication_documentee'); $('xY').onchange(); $('xYlev').value = 'Oui';
      AREP = anaSurvey(); showReport(AREP); await wait(3000); window.__REP = AREP; window.__BOX = $('xOut'); })()` },
  { nom: 'cesarienne_en', lang: 'en', js: null },
  { nom: 'audit_fr', lang: 'fr', js: `(async () => { const wait = ms => new Promise(r => setTimeout(r, ms)); localStorage.removeItem('palu_acad'); ACAD.audit = { 'donnees_audit_fictives.csv': { id: 'id', codes: { age: '99' }, bounds: { age: ['15', '49'] }, kobo: {}, rules: 'parite <= gestite', d0: '2025-03-01', d1: '2025-06-30', recode: { age: [99], satisfaction: [9] }, dropDup: true } };
      applyLang('fr'); await wait(300); goTab('vAnalyse'); loadDataset(AUDCSV, 'donnees_audit_fictives.csv', 'file'); await wait(300); const kOf = n => (DS.cols.find(c => c.name === n) || {}).key; $('xDesign').value = 'enquete'; $('xDesign').onchange(); $('xY').value = kOf('apgar'); $('xY').onchange();
      document.querySelectorAll('.xX').forEach(b => { if (!b.disabled) b.checked = ['age', 'parite', 'cout'].map(kOf).includes(b.value); }); AREP = anaSurvey(); showReport(AREP); await wait(3000); window.__REP = AREP; window.__BOX = $('xOut'); })()` },
  // Format thèse : cadre du document « Thèse », chapitre 3, ligne « Réalisation » ; sigles, annexes A à C, numérotation 3.k et A.k, paysage
  { nom: 'these_fr', lang: 'fr', js: null },
  // Format mémoire : liste des sigles, sans annexes lettrées ni numérotation par chapitre
  { nom: 'memoire_fr', lang: 'fr', js: null },
  { nom: 'calculateur_2x2_fr', lang: 'fr', js: `(async () => { const wait = ms => new Promise(r => setTimeout(r, ms)); localStorage.removeItem('palu_acad'); localStorage.removeItem('palu_frame'); applyLang('fr'); await wait(300); goTab('vSante'); await wait(300); if (!$('l2Go')) renderLab(); await wait(300);
      ACAD.tool = { l2: true }; const keep = labShow; labShow = (id, rep, p) => { window.__REP = rep; keep(id, rep, p); }; lab2x2(); labShow = keep; await wait(1500); window.__BOX = $('l2Res'); })()` }];
CASES[1].js = CASES[0].js.replace("applyLang('fr')", "applyLang('en')");
// Format article : un seul tableau descriptif des variables quantitatives (« Tableau 1 »), sans sigles ni annexes lettrées
CASES.push({ nom: 'article_fr', lang: 'fr', js: CASES[0].js.replace("localStorage.removeItem('palu_acad');", "localStorage.removeItem('palu_acad'); localStorage.setItem('palu_frame', JSON.stringify({ type: 'article', etude: 'trans_ana' }));") });
// Étape C3d : type d'étude corrigé d'un clic dans la barre du rapport (transversale analytique → essai randomisé)
CASES.push({ nom: 'article_corrige_fr', lang: 'fr', js: CASES[CASES.length - 1].js.replace("window.__REP = AREP;", "const s = document.querySelector('#xOut .acEtude'); s.value = 'essai'; s.dispatchEvent(new Event('change', { bubbles: true })); await wait(2500); window.__REP = AREP;") });
// Étape C3e : relecture avant dépôt de l'article (rapport de contrôle exporté) et plan d'analyse du projet guidé (exemple Guinée, sans données chargées)
CASES.push({ nom: 'relecture_fr', lang: 'fr', js: CASES[CASES.length - 2].js.replace("window.__REP = AREP; window.__BOX = $('xOut');", "document.querySelector('#xOut .acReview').click(); await wait(1000); window.__REP = window.__DPREV; window.__BOX = document.querySelector('#xOut .dpReview');") });
CASES.push({ nom: 'plan_fr', lang: 'fr', js: `(async () => { const wait = ms => new Promise(r => setTimeout(r, ms)); localStorage.removeItem('palu_acad'); localStorage.removeItem('palu_frame'); applyLang('fr'); await wait(300);
      const R = depotPlanRep(JSON.parse(JSON.stringify(EX_META)), null), box = document.createElement('div'); box.innerHTML = renderReportHTML(R); document.body.appendChild(box); window.__REP = R; window.__BOX = box; })()` });
// Étape D0 : calculateur 2 × 2 avec une association forte (p < 0,001 dans le tableau, la phrase et les tests)
CASES.push({ nom: 'calculateur_2x2_fort_fr', lang: 'fr', js: CASES[5].js.replace('lab2x2();', "$('l2a').value = 80; $('l2b').value = 20; $('l2c').value = 20; $('l2d').value = 80; lab2x2();") });
// Étape D0 : exemples du projet guidé (résumé avec les hypothèses, colonne p, références, annexe du contrôle après les Références)
const PROJ = ex => `(async () => { const wait = ms => new Promise(r => setTimeout(r, ms)); localStorage.removeItem('palu_acad'); localStorage.removeItem('palu_frame'); applyLang('fr'); await wait(300); goTab('vProjet'); await wait(500);
      $('${ex}').click(); await wait(800); $('pjRun').click(); await wait(4000); window.__REP = PRJ.rep; window.__BOX = $('projOut'); })()`;
CASES.push({ nom: 'projet_education_fr', lang: 'fr', js: PROJ('pjEx2') }, { nom: 'projet_guinee_fr', lang: 'fr', js: PROJ('pjEx') });
// Étape D0 : forme choisie à la main pour deux variables qualitatives, signalée dans la barre puis ramenée à la règle commune par le bouton
// Étape D2 bis : petits effectifs, test exact de Fisher-Freeman-Halton (graine et répétitions dans le rapport et la traçabilité)
CASES.push({ nom: 'petits_effectifs_fr', lang: 'fr', js: CASES[0].js.replace("loadDataset(CSV, 'donnees_cesarienne_fictives.csv', 'file')", "loadDataset(PECSV, 'donnees_petits_effectifs_fictives.csv', 'file')").replace("kOf('indication_documentee')", "kOf('guerison')") });
CASES.push({ nom: 'regle_figures_fr', lang: 'fr', js: CASES[0].js.replace("localStorage.removeItem('palu_acad');", "localStorage.removeItem('palu_acad'); ACAD.pt = { 'es:momentintervention': { show: 'fig' }, 'es:satisfaction': { show: 'both' } };")
  .replace("window.__REP = AREP;", "window.__X = { btn: !!document.querySelector('#xOut .acShowReset'), own: acadOwnShow(AREP).length }; document.querySelector('#xOut .acShowReset').click(); await wait(2500); window.__X.after = acadOwnShow(AREP).length; window.__REP = AREP;") });
CASES[4].js = CASES[0].js.replace("localStorage.removeItem('palu_acad');", "localStorage.removeItem('palu_acad'); localStorage.setItem('palu_frame', JSON.stringify({ type: 'memoire' }));");
CASES[3].js = CASES[0].js.replace("localStorage.removeItem('palu_acad');", "localStorage.removeItem('palu_acad'); localStorage.setItem('palu_frame', JSON.stringify({ type: 'these' })); ACAD.chap = '3'; ACAD.real = 'M. Maomou, 2026'; ACAD.sig = 'CSU = centre de santé urbain';");

(async () => { let ws, ok = true; try {
  let tgt; for (let k = 0; k < 50 && !tgt; k++) { await sleep(200); try { tgt = (await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json()).find(t => t.type === 'page'); } catch (e) { } }
  ws = new WebSocket(tgt.webSocketDebuggerUrl); await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
  let id = 0, watch = false; const W = {}, errs = [], reqs = []; ws.onmessage = m => { const d = JSON.parse(m.data); if (d.id && W[d.id]) { W[d.id](d); delete W[d.id]; }
    if (d.method === 'Network.requestWillBeSent' && watch && !/^(data|blob):/.test(d.params.request.url)) reqs.push(d.params.request.url.slice(0, 100));
    if (d.method === 'Runtime.exceptionThrown') errs.push(d.params.exceptionDetails.exception ? d.params.exceptionDetails.exception.description.split('\n')[0] : d.params.exceptionDetails.text); };
  const send = (method, params) => new Promise(r => { const i = ++id; W[i] = r; ws.send(JSON.stringify({ id: i, method, params })); });
  const ev = async (expr, aw = true) => { const r = await send('Runtime.evaluate', { expression: expr, awaitPromise: aw, returnByValue: true, timeout: 300000 }); if (r.result.exceptionDetails) throw new Error(r.result.exceptionDetails.exception ? r.result.exceptionDetails.exception.description.split('\n')[0] : 'erreur'); return r.result.result.value; };
  await send('Runtime.enable', {}); await send('Network.enable', {});
  for (const C of CASES) {
    await send('Page.navigate', { url: 'file:///' + HTML.replace(/\\/g, '/') }); let ready = false; for (let k = 0; k < 400 && !ready; k++) { await sleep(250); ready = await ev("document.readyState==='complete'&&typeof ACAD==='object'&&typeof exportDocx==='function'", false); }
    await ev(`window.CSV = ${JSON.stringify(CSV)}; window.AUDCSV = ${JSON.stringify(AUDCSV)}; window.PECSV = ${JSON.stringify(PECSV)}; ${C.js}`); const seen = await ev(`(${SEEN})(window.__BOX)`, false);
    reqs.length = 0; watch = true; const t0 = Date.now(), b64 = await ev(`(${EXPORT})(window.__REP)`); watch = false;
    const buf = Buffer.from(b64, 'base64'); fs.writeFileSync(path.join(OUT, C.nom + '.docx'), buf);
    fs.writeFileSync(path.join(OUT, C.nom + '.json'), JSON.stringify(Object.assign({ nom: C.nom, lang: C.lang, octets: buf.length, ms: Date.now() - t0, requetes: reqs.slice(), docxCharge: await ev('typeof window.docx', false), extra: await ev('window.__X || null', false) }, seen), null, 1));
    console.log(`${C.nom} : ${seen.tabAff} tableaux, ${seen.figAff} figures, ${seen.refsAff} références affichés ; .docx de ${(buf.length / 1048576).toFixed(2)} Mo ; ${reqs.length} requête(s) réseau pendant l'export`); }
  if (errs.length) { ok = false; console.log('Erreurs JavaScript :', errs); }
} catch (e) { ok = false; console.log('ÉCHEC :', e.message); } finally { if (ws) ws.close(); proc.kill(); setTimeout(() => { try { fs.rmSync(prof, { recursive: true, force: true }); } catch (e) { } process.exit(ok ? 0 : 1); }, 800); } })();
