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
  ACAD.rcode = '1'; ${opt.pr ? 'ACAD.mdl = { pr: true };' : ''} ${opt.mh ? `ACAD.mh = ${JSON.stringify(opt.mh)};` : ''} ${opt.pairs ? `ACAD.pairs = ${JSON.stringify(opt.pairs)};` : ''} applyLang('${opt.lang || 'fr'}'); await wait(300); goTab('vAnalyse'); loadDataset(${JSON.stringify(csv)}, '${file}', 'file'); await wait(300); ${opt.idx ? `ACAD.idx = ${JSON.stringify(opt.idx)}; idxApplyAll(); await wait(200);` : ''}
  const kOf = n => (DS.cols.find(c => c.name === n) || {}).key; $('xDesign').value = 'enquete'; $('xDesign').onchange(); $('xY').value = kOf('${y}'); $('xY').onchange(); ${ylev ? `$('xYlev').value = '${ylev}';` : ''}
  document.querySelectorAll('.xX').forEach(b => { if (!b.disabled) b.checked = ${opt.xs ? JSON.stringify(opt.xs) + '.map(kOf).includes(b.value)' : 'true'}; });
  ${opt.w ? `$('xW').value = kOf('${opt.w}'); $('xCl').value = kOf('${opt.cl}'); $('xSt').value = kOf('${opt.st}');` : ''}
  AREP = anaSurvey(); showReport(AREP); await wait(2500);
  ${opt.both ? `Object.keys(AREP._rPts || {}).filter(k => /^eb:/.test(k) && k !== 'eb:synthese').forEach(k => { ACAD.pt[k] = { show: 'both' }; }); showReport(AREP); await wait(2500);` : ''} window.__REP = AREP; })()`;
const CASES = [
  { complet: true, nom: 'cesarienne_these_fr', file: 'donnees_cesarienne_fictives.csv', js: SURVEY('donnees_cesarienne_fictives.csv', F('donnees_cesarienne_fictives.csv'), 'indication_documentee', 'Oui', { both: true }) },
  { complet: true, nom: 'cesarienne_rapport_en', file: 'donnees_cesarienne_fictives.csv', js: SURVEY('donnees_cesarienne_fictives.csv', F('donnees_cesarienne_fictives.csv'), 'indication_documentee', 'Oui', { nat: 'rapport', lang: 'en' }) },
  { complet: true, nom: 'likert_memoire_fr', file: 'donnees_likert_fictives.csv', js: SURVEY('donnees_likert_fictives.csv', F('donnees_likert_fictives.csv'), 'satisfaction', '', { nat: 'memoire', both: true, xs: ['age', 'zone', 'frequence_moustiquaire', 'raisons_absence', 'niveau_connaissance_avant', 'attente_min_avant'] }) },
  // Étape D2 : variable dépendante quantitative (t de Welch, Mann-Whitney, ANOVA de Welch, Kruskal-Wallis, Pearson, Spearman, Kendall, modèle linéaire)
  { nom: 'cesarienne_quanti_fr', file: 'donnees_cesarienne_fictives.csv', js: SURVEY('donnees_cesarienne_fictives.csv', F('donnees_cesarienne_fictives.csv'), 'poids_naissance_g', '', { nat: 'memoire', both: true }) },
  // Étape D2 : modèle de Poisson à variance robuste (rapports de prévalence), comptage (Poisson ou binomiale négative), coût (erreurs types HC3 si Breusch-Pagan)
  { nom: 'cesarienne_rp_fr', file: 'donnees_cesarienne_fictives.csv', js: SURVEY('donnees_cesarienne_fictives.csv', F('donnees_cesarienne_fictives.csv'), 'indication_documentee', 'Oui', { nat: 'rapport', pr: true, xs: ['age', 'uterus_cicatriciel', 'provenance', 'niveau_instruction'] }) },
  { nom: 'cesarienne_comptage_fr', file: 'donnees_cesarienne_fictives.csv', js: SURVEY('donnees_cesarienne_fictives.csv', F('donnees_cesarienne_fictives.csv'), 'duree_sejour_j', '', { nat: 'rapport', xs: ['age', 'uterus_cicatriciel', 'type_cesarienne', 'provenance'] }) },
  { nom: 'cesarienne_cout_fr', file: 'donnees_cesarienne_fictives.csv', js: SURVEY('donnees_cesarienne_fictives.csv', F('donnees_cesarienne_fictives.csv'), 'cout_gnf', '', { nat: 'rapport', xs: ['age', 'parite', 'type_cesarienne', 'duree_sejour_j', 'niveau_instruction'] }) },
  { nom: 'comptage_nb_fr', file: 'donnees_comptages_fictives.csv', js: SURVEY('donnees_comptages_fictives.csv', F('donnees_comptages_fictives.csv'), 'nb_cas', '', { nat: 'rapport', xs: ['age', 'zone', 'moustiquaire'] }) },
  { nom: 'comptage_poisson_fr', file: 'donnees_comptages_fictives.csv', js: SURVEY('donnees_comptages_fictives.csv', F('donnees_comptages_fictives.csv'), 'nb_visites', '', { nat: 'rapport', xs: ['age', 'zone', 'moustiquaire'] }) },
  { nom: 'cout_hc3_fr', file: 'donnees_comptages_fictives.csv', js: SURVEY('donnees_comptages_fictives.csv', F('donnees_comptages_fictives.csv'), 'cout', '', { nat: 'rapport', xs: ['age', 'zone', 'moustiquaire'] }) },
  // Étape D2 : régression ordinale avec test de Brant calculable ; analyse stratifiée de Mantel-Haenszel
  { complet: true, nom: 'ordinale_fr', file: 'donnees_ordinales_fictives.csv', js: SURVEY('donnees_ordinales_fictives.csv', F('donnees_ordinales_fictives.csv'), 'satisfaction', '', { nat: 'rapport', xs: ['age', 'zone', 'accueil'] }) },
  { complet: true, nom: 'mantel_haenszel_fr', file: 'donnees_mh_fictives.csv', js: SURVEY('donnees_mh_fictives.csv', F('donnees_mh_fictives.csv'), 'evenement', 'Oui', { nat: 'rapport', xs: ['exposition', 'classe_age'], mh: { ex: 'exposition', st: 'classeage' } }) },
  // Étape D2 : données appariées en format long (McNemar, Kappa pondéré, t apparié ou Wilcoxon, ICC et Bland-Altman)
  { complet: true, nom: 'apparie_long_fr', file: 'donnees_appariees_long_fictives.csv', js: SURVEY('donnees_appariees_long_fictives.csv', F('donnees_appariees_long_fictives.csv'), 'score', '', { nat: 'rapport', xs: ['temps'],
    pairs: { on: {}, man: [], iccC: true, lg: { id: 'id', t: 'temps', first: 'Avant', m: { connaitsignes: 'evol', niveauconnaissance: 'conc', score: 'evol', attentemin: 'conc' } } } }) },
  // Étape D4b : paires au format large (Stuart-Maxwell, rangs signés de Wilcoxon, Kappa simple à trois modalités)
  { nom: 'apparie_large_fr', file: 'donnees_appariees_large_fictives.csv', js: SURVEY('donnees_appariees_large_fictives.csv', F('donnees_appariees_large_fictives.csv'), 'sexe', 'Femme', { nat: 'rapport', xs: ['niveau_avant'],
    pairs: { on: {}, man: [['niveauavant', 'niveauapres', 'evol'], ['douleuravant', 'douleurapres', 'evol'], ['diaglecteur1', 'diaglecteur2', 'conc']], lg: {} } }) },
  // Étape D2 : petits effectifs (test exact de Fisher, Fisher-Freeman-Halton)
  // Kruskal-Wallis (délai très asymétrique, trois centres) et comparaisons de Dunn ajustées par Holm
  // Étape D4b : ANOVA de Welch significative, puis comparaisons de Games-Howell
  { nom: 'anova_welch_fr', file: 'donnees_anova_fictives.csv', js: SURVEY('donnees_anova_fictives.csv', F('donnees_anova_fictives.csv'), 'pas_mmhg', '', { nat: 'memoire', both: true }) },
  { nom: 'kruskal_fr', file: 'donnees_kruskal_fictives.csv', js: SURVEY('donnees_kruskal_fictives.csv', F('donnees_kruskal_fictives.csv'), 'delai_consultation_j', '', { nat: 'memoire', both: true }) },
  // Estimation sur domaine : le milieu urbain manque dans des grappes entières et dans la strate Sud
  { complet: true, nom: 'enquete_domaines_fr', file: 'donnees_enquete_domaines_fictives.csv', js: SURVEY('donnees_enquete_domaines_fictives.csv', F('donnees_enquete_domaines_fictives.csv'), 'moustiquaire', 'Oui', { nat: 'these', xs: ['milieu', 'sexe', 'age_groupe'], w: 'poids', cl: 'grappe', st: 'strate', both: true }) },
  // Aucun degré de liberté : 3 strates de 2 grappes ; croisement avec la source d'eau (4 paramètres) et modèle multivarié « non calculables »
  { nom: 'enquete_peu_grappes_fr', file: 'donnees_enquete_peu_grappes_fictives.csv', js: SURVEY('donnees_enquete_peu_grappes_fictives.csv', F('donnees_enquete_peu_grappes_fictives.csv'), 'moustiquaire', 'Oui', { nat: 'memoire', xs: ['sexe', 'age_groupe', 'source_eau'], w: 'poids', cl: 'grappe', st: 'strate', both: true }),
    expect: ['non calculable (trop peu de grappes pour le nombre de paramètres)', 'Test de Wald non calculable', 'ne sont pas calculables', 'IC non calculable'] },
  { nom: 'petits_effectifs_fr', file: 'donnees_petits_effectifs_fictives.csv', js: SURVEY('donnees_petits_effectifs_fictives.csv', F('donnees_petits_effectifs_fictives.csv'), 'guerison', 'Oui', { nat: 'article', both: true }) },
  { nom: 'enquete_ponderee_fr', file: 'donnees_enquete.csv', js: SURVEY('donnees_enquete.csv', F('donnees_enquete.csv'), 'y', '1', { xs: ['g', 'x'], w: 'w', cl: 'cl', st: 'st', both: true }) },
  // Projet guidé : exemple « éducation » (échelle de plusieurs items, alpha de Cronbach)
  // Étape D4b : variables calculées par PaluAlerte, recalculées dans SPSS et Stata (indice composite ACP avec quintiles, indice z)
  { nom: 'indice_composite_fr', file: 'donnees_cesarienne_fictives.csv', js: SURVEY('donnees_cesarienne_fictives.csv', F('donnees_cesarienne_fictives.csv'), 'indication_documentee', 'Oui', { nat: 'memoire', xs: ['indice_obstetrical', 'indice_obstetrical_quintile', 'indice_z', 'age'],
    // clés des variables : noms sans accents ni séparateurs (norm), comme dans PaluAlerte
    idx: [{ nom: 'indice_obstetrical', vars: ['age', 'parite', 'dureesejourj', 'poidsnaissanceg'], rev: ['parite'], method: 'acp', quint: true }, { nom: 'indice_z', vars: ['age', 'parite', 'dureesejourj'], rev: ['dureesejourj'], method: 'z', quint: false }] }) },
  // Projet guidé : score d'échelle (item inversé), score CAP et niveaux, indice composite ACP avec quintiles
  { nom: 'projet_cap_fr', file: 'donnees_education_cap_fictives.csv', js: `(async () => { const wait = ms => new Promise(r => setTimeout(r, ms)); localStorage.removeItem('palu_acad'); ACAD.rcode = '1'; applyLang('fr'); await wait(300); goTab('vProjet'); await wait(500);
      $('pjEx2').click(); await wait(800); PRJ.meta.echelles = [{ nom: 'score_metacompetences', items: ['meta1', 'meta2', 'meta3', 'meta4', 'meta5', 'meta6'], inverses: ['meta4'] }, { nom: 'score_cap', items: ['cap1', 'cap2', 'cap3', 'cap4', 'cap5'], methode: 'cap' },
        { nom: 'indice_meta', items: ['meta1', 'meta2', 'meta3', 'meta4', 'meta5', 'meta6'], inverses: ['meta4'], methode: 'acp', quintiles: true }];
      PRJ.data = applyScales(prjParseData(${JSON.stringify(F('donnees_education_cap_fictives.csv'))}, 'donnees_education_cap_fictives.csv'), PRJ.meta.echelles);
      $('pjRun').click(); await wait(4000); window.__REP = PRJ.rep; })()` },
  { complet: true, nom: 'projet_education_fr', file: null, js: `(async () => { const wait = ms => new Promise(r => setTimeout(r, ms)); localStorage.removeItem('palu_acad'); ACAD.rcode = '1'; applyLang('fr'); await wait(300); goTab('vProjet'); await wait(500);
      $('pjEx2').click(); await wait(800);
      // Plan d'analyse exporté (téléchargement neutralisé) : le paquet ZIP doit le refaire avec sa date d'origine
      { const sb = window.saveBlob; window.saveBlob = () => { }; $('pjPlan').click(); for (let k = 0; k < 60 && !(PRJ.meta && PRJ.meta.plan); k++) await wait(250); await wait(3000); window.saveBlob = sb; }
      $('pjRun').click(); await wait(4000); window.__PRJCASE = true; window.__REP = PRJ.rep; window.__DATA = { name: PRJ.data.name, text: PRJ.data.text }; })()` }];

// Dans la page : tableaux des points qui ont un code R (numéro, cellules sans balises), code R complet
const GRAB = () => { const approx = [], rep = window.__REP, CN = capNums(rep), clean = s => stripTags(String(s === undefined || s === null ? '' : s)).replace(/&quot;/g, '"').replace(/&#39;/g, "'").trim(); let t = 0; const tabs = {};
  rep.sections.forEach(s => s.blocks.forEach(b => { if (!b.table) return; const lab = (LANG === 'fr' ? 'Tableau ' : 'Table ') + CN.T[t++].lab, pt = b._pid && rep._rPts && rep._rPts[b._pid];
    if (pt && pt.r && rcPoint(pt, null, null)) { tabs[lab] = b.table.rows.map(r => r.map(clean)); if (pt.r.k === 'bivSynth') tabs[lab].forEach((r, i) => { if (r.some(x => /\^c$/.test(x))) approx.push([lab, i + 1]); }); } }));
  const pk = rcPackData(rep);  // étape D3 : script complet et fichier de données du paquet
  const ss = typeof ssBuild === 'function' ? ssBuild(rep) : null;  // étape D4 : syntaxe SPSS, do-file Stata et valeurs attendues
  return { approx, tabs, ss, complet: rcComplete(rep), pack: pk && { name: pk.name, text: pk.text }, code: rcScript(rep), annexe: !!rep.sections.find(s => s._k === 'rcode' && s.blocks.length > 2), titre: (rep.sections.find(s => s._k === 'rcode') || {}).title || '', data: window.__DATA || null }; };

(async () => { let ws, ok = true; try {
  let tgt; for (let k = 0; k < 50 && !tgt; k++) { await sleep(200); try { tgt = (await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json()).find(t => t.type === 'page'); } catch (e) { } }
  ws = new WebSocket(tgt.webSocketDebuggerUrl); await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
  let id = 0; const W = {}, errs = []; ws.onmessage = m => { const d = JSON.parse(m.data); if (d.id && W[d.id]) { W[d.id](d); delete W[d.id]; }
    if (d.method === 'Runtime.exceptionThrown') errs.push(d.params.exceptionDetails.exception ? d.params.exceptionDetails.exception.description.split('\n')[0] : d.params.exceptionDetails.text); };
  const send = (method, params) => new Promise(r => { const i = ++id; W[i] = r; ws.send(JSON.stringify({ id: i, method, params })); });
  const ev = async (expr, aw = true) => { const r = await send('Runtime.evaluate', { expression: expr, awaitPromise: aw, returnByValue: true, timeout: 300000 }); if (r.result.exceptionDetails) throw new Error(r.result.exceptionDetails.exception ? r.result.exceptionDetails.exception.description.split('\n')[0] : 'erreur'); return r.result.result.value; };
  await send('Runtime.enable', {});
  // Chrome sans fenêtre se bloque parfois (rarement) pendant un cas : au bout de 3 minutes, la page est rechargée et le cas refait une fois
  const limit = (pr, ms) => Promise.race([pr, new Promise((_, rej) => setTimeout(() => rej(new Error('délai dépassé')), ms))]);
  const runCase = async C => { await send('Page.navigate', { url: 'file:///' + HTML.replace(/\\/g, '/') }); let ready = false; for (let k = 0; k < 400 && !ready; k++) { await sleep(250); ready = await ev("document.readyState==='complete'&&typeof ACAD==='object'&&typeof rcScript==='function'", false); }
    await ev(C.js); };
  for (const C of CASES) {
    try { await limit(runCase(C), 180000); } catch (e) { console.log(`${C.nom} : ${e.message}, nouvel essai`); await limit(runCase(C), 180000); }
    const G = await ev(`(${GRAB})()`, false), dir = path.join(OUT, C.nom); fs.mkdirSync(dir, { recursive: true });
    // Phrases qui doivent figurer dans le texte du rapport (contrôlées par verifier_code_R.R)
    const TXT = C.expect ? await ev("(document.querySelector('#xOut') || document.body).innerText.replace(/\\s+/g, ' ')", false) : '', textes = (C.expect || []).map(s => ({ s, ok: TXT.includes(s) }));
    if (C.file) fs.copyFileSync(path.join(__dirname, C.file), path.join(dir, C.file)); else if (G.data) fs.writeFileSync(path.join(dir, G.data.name), G.data.text);
    fs.writeFileSync(path.join(dir, 'analyse.R'), G.code);
    for (const f of ['analyse.sps', 'analyse.do', 'attendu_ss.json']) fs.rmSync(path.join(dir, f), { force: true });
    if (G.ss) { fs.writeFileSync(path.join(dir, 'analyse.sps'), G.ss.sps); fs.writeFileSync(path.join(dir, 'analyse.do'), G.ss.do); fs.writeFileSync(path.join(dir, 'attendu_ss.json'), JSON.stringify(G.ss.exp, null, 1)); }
    // Étape D3 : paquet « Analyse complète R » (script et fichier de données), exécuté par Rscript dans verifier_sortie_R.R
    const dc = path.join(dir, 'complet'); fs.rmSync(dc, { recursive: true, force: true }); fs.rmSync(path.join(dir, 'paquet.zip'), { force: true });
    // Paquet ZIP produit par le bouton lui-même (analyse libre : « Analyse complète R (ZIP) » ; projet : « Reproduire dans R »), téléchargement intercepté
    if (C.complet) { const Z = await ev(`(async () => { let B = null; const sb = window.saveBlob; window.saveBlob = (n, b) => { B = { n, b }; };
        try { if (window.__PRJCASE) await reproPackage(); else await rcPackage(window.__REP); } catch (e) { return { err: e.message }; } finally { window.saveBlob = sb; }
        if (!B) return { err: (document.getElementById('pjReproSt') || {}).textContent || 'aucun fichier' }; const u = new Uint8Array(await B.b.arrayBuffer()); let s = '';
        for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode.apply(null, u.subarray(i, i + 32768)); return { n: B.n, b64: btoa(s) }; })()`);
      if (!Z || Z.err) { ok = false; console.log(`${C.nom} : paquet ZIP ABSENT (${Z && Z.err})`); } else { fs.writeFileSync(path.join(dir, 'paquet.zip'), Buffer.from(Z.b64, 'base64')); console.log(`${C.nom} : paquet ZIP ${Z.n} (${Math.round(Z.b64.length * 0.75 / 1024)} ko)`); } }
    if (C.complet) { if (!G.pack) { ok = false; console.log(`${C.nom} : fichier de données du paquet ABSENT`); } else { fs.mkdirSync(dc, { recursive: true }); fs.writeFileSync(path.join(dc, 'analyse_complete.R'), G.complet); fs.writeFileSync(path.join(dc, G.pack.name), G.pack.text); } } fs.writeFileSync(path.join(dir, 'attendu.json'), JSON.stringify({ tabs: G.tabs, approx: G.approx, annexe: G.annexe, titre: G.titre, textes }, null, 1));
    console.log(`${C.nom} : ${Object.keys(G.tabs).length} tableau(x) à comparer ; annexe « ${G.titre} » ${G.annexe ? 'remplie' : 'ABSENTE'}`); if (!G.annexe || !Object.keys(G.tabs).length) ok = false; }
  if (errs.length) { ok = false; console.log('Erreurs JavaScript :', errs.slice(0, 5)); } else console.log('Aucune erreur JavaScript.');
} catch (e) { ok = false; console.log('ERREUR', e.message); } finally { try { ws && ws.close(); } catch (e) { } proc.kill(); setTimeout(() => { try { fs.rmSync(prof, { recursive: true, force: true }); } catch (e) { } process.exit(ok ? 0 : 1); }, 800); } })();
