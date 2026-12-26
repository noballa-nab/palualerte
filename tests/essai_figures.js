// PaluAlerte : thème des figures des rapports académiques (étape E2), dans Chrome sans fenêtre, sur le fichier unique dist/index.html.
// Rapport d'essai (données FICTIVES de l'échelle de Likert, mode mémoire : tableaux et figures), produit deux fois :
//  1. réglages par défaut : police du texte Word (Times New Roman), couleur, légende en bas ;
//  2. niveaux de gris, légende à droite : chaque couleur devient un gris, hachures au-delà de quatre aplats, pointillés et formes de points.
// Contrôles : configuration des figures affichées, pixels des PNG exportés (gris), cas synthétiques (6 séries de barres, 3 courbes, 2 nuages),
// puis le code R du rapport, exécuté par Rscript : police, légende, gris et hachures (paquet ggpattern) dans les figures ggplot.
// Usage (dans tests/) : node essai_figures.js [chemin de chrome.exe]  →  « Figures : N contrôles réussis, 0 échec »
const { spawn, execFileSync } = require('child_process'), fs = require('fs'), path = require('path'), os = require('os');
const CHROME = process.argv[2] || ['C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe', '/usr/bin/google-chrome', '/usr/bin/chromium'].find(p => fs.existsSync(p));
if (!CHROME) { console.log('Chrome introuvable'); process.exit(1); }
const HTML = 'file:///' + path.resolve(__dirname, '../dist/index.html').replace(/\\/g, '/'), PORT = 9468, sleep = ms => new Promise(r => setTimeout(r, ms));
const OUT = path.join(__dirname, 'sortie_figures'), DATA = 'donnees_likert_fictives.csv', CSV = fs.readFileSync(path.join(__dirname, DATA), 'utf8');
fs.rmSync(OUT, { recursive: true, force: true }); fs.mkdirSync(OUT, { recursive: true });
const prof = fs.mkdtempSync(path.join(os.tmpdir(), 'palu_fig_'));
let ok = 0, ko = 0; const note = (c, m) => { if (c) ok++; else ko++; console.log((c ? 'RÉUSSI : ' : 'ÉCHEC  : ') + m); };

// Même construction que essai_code_R.js (cas likert_memoire_fr), avec les réglages du thème des figures
const REPORT = theme => `(async () => { const wait = ms => new Promise(r => setTimeout(r, ms)); localStorage.removeItem('palu_acad'); localStorage.setItem('palu_frame', JSON.stringify({ type: 'memoire' }));
  ACAD.rcode = '1'; Object.assign(ACAD, ${JSON.stringify(theme)}); applyLang('fr'); await wait(300); goTab('vAnalyse'); loadDataset(${JSON.stringify(CSV)}, ${JSON.stringify(DATA)}, 'user'); await wait(400);
  const kOf = n => (DS.cols.find(c => c.name === n) || {}).key; $('xDesign').value = 'enquete'; $('xDesign').onchange(); $('xY').value = kOf('satisfaction'); $('xY').onchange();
  document.querySelectorAll('.xX').forEach(b => { if (!b.disabled) b.checked = true; });
  AREP = anaSurvey(); showReport(AREP); await wait(2500);
  Object.keys(AREP._rPts || {}).filter(k => !/synthese/.test(k)).forEach(k => { ACAD.pt[k] = { show: 'both' }; }); showReport(AREP); await wait(3000); })()`;
// État des figures Chart.js du rapport affiché
const STATE = `(() => { const isG = c => { const r = typeof c === 'string' ? figRGBA(c) : null; return !r || (Math.abs(r[0] - r[1]) <= 1 && Math.abs(r[1] - r[2]) <= 1); };
  const ids = [...FIG_ACAD].filter(id => charts[id] && document.getElementById(id)), out = [];
  ids.forEach(id => { const ch = charts[id], lg = ch.options.plugins.legend, cols = [], pats = [];
    ch.data.datasets.forEach(d => FIG_CK.forEach(k => [].concat(d[k] === undefined ? [] : d[k]).forEach(c => { if (c instanceof CanvasPattern) pats.push(c._fig); else if (typeof c === 'string') cols.push(c); })));
    out.push({ id, type: ch.config.type, leg: lg && lg.display !== false ? lg.position : 'masquée', fam: ch.ctx._figFam || '', gray: cols.every(isG), nCol: cols.length, pats, nFill: (ch.config._config._figGray || {}).fills || 0 }); });
  return { n: ids.length, figs: out, cls: (document.querySelector('.report[data-acad]') || {}).className || '' }; })()`;
// Pixels d'un PNG exporté (300 dpi) : part des pixels non gris
const PIX = id => `(async () => { const im = await figPNG(${JSON.stringify(id)}, 150, 16), img = new Image(); await new Promise(r => { img.onload = r; img.src = im.url; });
  const c = document.createElement('canvas'); c.width = img.width; c.height = img.height; const x = c.getContext('2d'); x.drawImage(img, 0, 0); const d = x.getImageData(0, 0, c.width, c.height).data; let n = 0, col = 0;
  for (let i = 0; i < d.length; i += 4) { n++; if (Math.abs(d[i] - d[i + 1]) > 3 || Math.abs(d[i + 1] - d[i + 2]) > 3) col++; } return { w: c.width, h: c.height, col: col / n }; })()`;

(async () => {
  const proc = spawn(CHROME, ['--headless=new', '--disable-gpu', '--no-first-run', '--window-size=1200,1600', `--remote-debugging-port=${PORT}`, `--user-data-dir=${prof}`, 'about:blank'], { stdio: 'ignore' });
  let ws; try {
    let tgt; for (let k = 0; k < 50 && !tgt; k++) { await sleep(200); try { tgt = (await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json()).find(t => t.type === 'page'); } catch (e) { } }
    ws = new WebSocket(tgt.webSocketDebuggerUrl); await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
    let id = 0; const W = {}, errs = []; ws.onmessage = m => { const d = JSON.parse(m.data); if (d.id && W[d.id]) { W[d.id](d); delete W[d.id]; }
      if (d.method === 'Runtime.exceptionThrown') errs.push(d.params.exceptionDetails.exception ? d.params.exceptionDetails.exception.description.split('\n')[0] : d.params.exceptionDetails.text); };
    const send = (method, params) => new Promise(r => { const i = ++id; W[i] = r; ws.send(JSON.stringify({ id: i, method, params })); });
    const ev = async expr => { const r = await send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true, timeout: 300000 }); if (r.result.exceptionDetails) throw new Error(r.result.exceptionDetails.exception ? r.result.exceptionDetails.exception.description.split('\n')[0] : r.result.exceptionDetails.text); return r.result.result.value; };
    await send('Runtime.enable', {}); await send('Page.enable', {}); await send('Page.navigate', { url: HTML });
    for (let k = 0; k < 120; k++) { await sleep(250); try { if (await ev("document.readyState === 'complete' && typeof ACAD === 'object' && typeof figTheme === 'function'")) break; } catch (e) { } }

    // 1. Réglages par défaut
    await ev(REPORT({}));
    const A = await ev(STATE); const tf = await ev('figTheme()');
    note(tf.font === 'Times New Roman' && tf.legend === 'bottom' && !tf.gray, `réglages par défaut : police ${tf.font} (celle du texte Word), légende ${tf.legend}, couleur`);
    note(A.n >= 5, `rapport d'essai : ${A.n} figure(s) Chart.js affichée(s) dans le rapport académique`);
    note(A.figs.every(f => /Times New Roman/.test(f.fam)), `police des figures à l'écran : Times New Roman pour ${A.figs.filter(f => /Times New Roman/.test(f.fam)).length} figure(s) sur ${A.n}`);
    const legA = A.figs.filter(f => f.leg !== 'masquée'); note(legA.length > 0 && legA.every(f => f.leg === 'bottom'), `légende en bas : ${legA.length} figure(s) à légende`);
    note(A.figs.some(f => !f.gray) && A.figs.every(f => !f.pats.length), 'mode couleur : couleurs gardées, aucune hachure');
    const big = A.figs.reduce((a, f) => (f.nFill || f.nCol) > (a ? a.nCol : 0) ? f : a, null);
    const pA = await ev(PIX(A.figs.find(f => !f.gray).id)); note(pA.col > 0.005, `PNG exporté en couleur : ${(100 * pA.col).toFixed(1)} % de pixels colorés`);
    const rA = await ev('rcScript(AREP)');
    note(/fig_police <- "serif"/.test(rA) && /legend\.position = "bottom"/.test(rA) && /scale_fill_manual\(values = setNames\(c\("#/.test(rA) && !/barres_gris|ggpattern/.test(rA), 'code R par défaut : police serif, légende en bas, palette de couleur des modalités ordonnées, sans ggpattern');

    // 2. Niveaux de gris, légende à droite
    await ev(REPORT({ figCol: 'gris', figLeg: 'right' }));
    const B = await ev(STATE);
    note(/acGray/.test(B.cls) && /acTheme/.test(B.cls), `rapport en niveaux de gris : classes du thème sur le rapport (${B.cls})`);
    note(B.n === A.n && B.figs.every(f => f.gray), `niveaux de gris : toutes les couleurs des ${B.n} figures sont des gris`);
    const legB = B.figs.filter(f => f.leg !== 'masquée'); note(legB.length > 0 && legB.every(f => f.leg === 'right'), `légende à droite : ${legB.length} figure(s) à légende`);
    const hat = B.figs.filter(f => f.pats.length), few = B.figs.filter(f => !f.pats.length && f.nFill > 0);
    note(hat.length > 0 && hat.every(f => f.nFill > 4), `hachures au-delà de 4 aplats : ${hat.length} figure(s) hachurée(s) (${hat.map(f => f.nFill + ' aplats, ' + [...new Set(f.pats)].join('/')).join(' ; ')})`);
    note(few.every(f => f.nFill <= 4), `4 aplats ou moins : gris seuls, sans hachures (${few.length} figure(s))`);
    const pB = await ev(PIX((hat[0] || B.figs[0]).id));
    if (hat[0]) { const u = await ev(`figPNG(${JSON.stringify(hat[0].id)}, 300, 16).then(r => r.url)`); fs.writeFileSync(path.join(OUT, 'figure_gris_paluAlerte.png'), Buffer.from(u.split(',')[1], 'base64')); } note(pB.col < 0.0005, `PNG exporté d'une figure hachurée : ${(100 * pB.col).toFixed(2)} % de pixels colorés (${pB.w} × ${pB.h} px)`);
    const pB2 = await ev(PIX(B.figs[B.figs.length - 1].id)); note(pB2.col < 0.0005, `PNG exporté d'une autre figure : ${(100 * pB2.col).toFixed(2)} % de pixels colorés`);
    // Cas synthétiques : 6 séries de barres, 3 courbes, 2 nuages de points
    const S = await ev(`(() => { const pal = ['#1f4e79', '#7a3e0f', '#2e6b3f', '#a32b2b', '#6b4c9a', '#c8631a'], T = Object.assign(figTheme(), { gray: true, legend: 'top' });
      const bar = figThemeCfg({ type: 'bar', data: { labels: ['a'], datasets: pal.map((c, i) => ({ label: 's' + i, data: [i + 1], backgroundColor: c })) }, options: {} }, T, 2);
      const lin = figThemeCfg({ type: 'line', data: { labels: [1, 2], datasets: pal.slice(0, 3).map((c, i) => ({ label: 'l' + i, data: [i, i + 1], borderColor: c })) }, options: {} }, T, 2);
      const sc = figThemeCfg({ type: 'scatter', data: { datasets: pal.slice(0, 2).map((c, i) => ({ label: 'p' + i, data: [{ x: i, y: i }], backgroundColor: c })) }, options: {} }, T, 2);
      const g4 = figThemeCfg({ type: 'bar', data: { labels: ['a'], datasets: pal.slice(0, 4).map((c, i) => ({ label: 's' + i, data: [i + 1], backgroundColor: c })) }, options: {} }, T, 2);
      const kinds = bar.data.datasets.map(d => d.backgroundColor instanceof CanvasPattern ? d.backgroundColor._fig : 'plein');
      const grays = g4.data.datasets.map(d => figRGBA(d.backgroundColor)[0]);
      return { kinds, distinct: new Set(bar.data.datasets.map(d => d.backgroundColor instanceof CanvasPattern ? d.backgroundColor._fig + d.backgroundColor._gray : d.backgroundColor)).size,
        dash: lin.data.datasets.map(d => JSON.stringify(d.borderDash || [])), ps: sc.data.datasets.map(d => d.pointStyle), grays, leg: bar.options.plugins.legend.position }; })()`);
    note(S.kinds[0] === 'plein' && S.kinds.slice(1).every(k => k !== 'plein') && new Set(S.kinds).size === 6 && S.distinct === 6, `6 séries de barres : 1 aplat gris plein et 5 hachures différentes (${S.kinds.join(', ')})`);
    note(new Set(S.grays).size === 4 && S.grays.every(g => g >= 40 && g <= 210), `4 séries de barres : 4 gris distincts, sans hachures (${S.grays.join(', ')})`);
    note(new Set(S.dash).size === 3, `3 courbes : 3 tracés différents (${S.dash.join(' ; ')})`);
    note(new Set(S.ps).size === 2, `2 nuages de points : formes différentes (${S.ps.join(', ')})`);
    note(S.leg === 'top', 'légende en haut sur demande');
    const rB = await ev('rcScript(AREP)');
    note(/legend\.position = "right"/.test(rB) && /barres_gris <- function/.test(rB) && /barres_gris\([5-9], 0\.6, aes\(pattern = m, pattern_angle = m\), show\.legend = FALSE, inverse = TRUE\)/.test(rB) && !/scale_fill_brewer|setNames\(c\("#/.test(rB) && /"ggpattern"/.test(rB), 'code R en niveaux de gris : légende à droite, fonction barres_gris (hachures au-delà de 4 modalités, motifs dans l\'ordre de PaluAlerte), plus de palette de couleur, paquet ggpattern demandé');
    const hexes = (rB.match(/"#[0-9a-fA-F]{6}"/g) || []).map(h => h.slice(2, 8).toLowerCase()), colHex = hexes.filter(h => !(h.slice(0, 2) === h.slice(2, 4) && h.slice(2, 4) === h.slice(4, 6)));
    note(!colHex.length, `code R en niveaux de gris : ${hexes.length} couleur(s) fixe(s), toutes grises${colHex.length ? ' ; restent : ' + colHex.join(', ') : ''}`);
    await ev(REPORT({ figFont: 'sans' })); const C = await ev(STATE), rC = await ev('rcScript(AREP)');
    note(C.figs.every(f => /^Arial/.test(f.fam)) && /fig_police <- "sans"/.test(rC), 'police « sans empattement » : Arial dans les figures, « sans » dans le code R');
    if (errs.length) console.log('   Erreurs JavaScript : ' + errs.slice(0, 5).join(' | ')); note(!errs.length, 'aucune erreur JavaScript');
    fs.writeFileSync(path.join(OUT, 'analyse_gris.R'), rB); fs.copyFileSync(path.join(__dirname, DATA), path.join(OUT, DATA));
  } catch (e) { note(false, 'ERREUR ' + e.message); }
  finally { try { ws && ws.close(); } catch (e) { } proc.kill(); setTimeout(() => { try { fs.rmSync(prof, { recursive: true, force: true }); } catch (e) { } }, 1500); }

  // 3. Code R en niveaux de gris exécuté par Rscript : figures ggplot avec gris, hachures (ggpattern), police et légende
  if (fs.existsSync(path.join(OUT, 'analyse_gris.R'))) {
    const chk = path.join(OUT, 'controle.R');
    fs.writeFileSync(chk, `setwd(${JSON.stringify(OUT.replace(/\\/g, '/'))})
pdf(NULL); ok <- tryCatch({ source("analyse_gris.R", echo = FALSE, encoding = "UTF-8"); TRUE }, error = function(e) { cat("ERREUR", conditionMessage(e), "\\n"); FALSE })
cat("EXECUTION", ok, "\\n")
if (ok) { geoms <- unlist(lapply(FIG, function(f) vapply(f$layers, function(l) class(l$geom)[1], ""))); cat("NFIG", length(FIG), "\\n"); cat("PATTERN", sum(geoms == "GeomColPattern"), "\\n")
  fams <- unique(vapply(FIG, function(f) as.character(f$theme$text$family %||% ""), "")); cat("POLICE", paste(fams, collapse = ","), "\\n")
  legs <- unique(vapply(FIG, function(f) as.character(f$theme$legend.position %||% ""), "")); cat("LEGENDE", paste(legs, collapse = ","), "\\n")
  cols <- unique(unlist(lapply(FIG, function(f) { b <- ggplot2::ggplot_build(f); unlist(lapply(b$data, function(d) c(d$fill, d$colour))) })))
  i <- which(vapply(FIG, function(f) any(vapply(f$layers, function(l) inherits(l$geom, "GeomColPattern"), TRUE)), TRUE))[1]
  if (!is.na(i)) ggplot2::ggsave("figure_gris_R.png", FIG[[i]], width = 16, height = 6, units = "cm", dpi = 200)
  cols <- cols[!is.na(cols)]; rgbm <- grDevices::col2rgb(cols); cat("COULEURS", length(cols), "NONGRIS", sum(apply(rgbm, 2, function(v) max(v) - min(v) > 3)), "\\n") }
`);
    let outR = ''; try { outR = execFileSync('Rscript', [chk], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], timeout: 600000 }); } catch (e) { outR = (e.stdout || '') + (e.stderr || ''); }
    const g = k => { const m = outR.match(new RegExp('^' + k + ' (.*)$', 'm')); return m ? m[1].trim() : ''; };
    note(g('EXECUTION') === 'TRUE', `code R en niveaux de gris exécuté sans erreur par Rscript${g('EXECUTION') === 'TRUE' ? '' : ' : ' + outR.split('\n').filter(l => /ERREUR|Error/.test(l)).slice(0, 2).join(' | ')}`);
    note(+g('PATTERN') >= 1, `figures R hachurées (ggpattern, geom_col_pattern) : ${g('PATTERN') || 0} sur ${g('NFIG') || '?'} figure(s)`);
    note(g('POLICE') === 'serif' && g('LEGENDE') === 'right', `figures R : police ${g('POLICE')}, légende ${g('LEGENDE')}`);
    const cm = g('COULEURS').match(/^(\d+) NONGRIS (\d+)$/); note(cm && +cm[1] > 0 && +cm[2] === 0, `figures R : ${cm ? cm[1] : '?'} couleur(s) de remplissage et de trait, ${cm ? cm[2] : '?'} non grise(s)`);
  }
  console.log(`\nFigures : ${ok} contrôle(s) réussi(s), ${ko} échec(s).`); setTimeout(() => process.exit(ko ? 1 : 0), 1500);
})();
