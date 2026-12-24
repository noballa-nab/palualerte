/* ---------- PaluAlerte 4.4 : projet d'analyse pour toutes les disciplines (phase D) ----------
   Domaine du projet (santé, éducation, environnement, sciences sociales, économie, agriculture…), réponses de type Likert,
   échelles et alpha de Cronbach, hypothèses à variables catégorielles (khi-deux, Fisher, V de Cramér, régression logistique
   avec modalité de référence, Kruskal-Wallis et ANOVA), et représentations graphiques adaptées à chaque cas. */
const pEq = p => { const t = fmtP(p); return t[0] === '<' ? t : '= ' + t; };
const DOMAINES = () => ({ sante: L('Santé publique, épidémiologie', 'Public health, epidemiology'), education: L('Éducation, sciences de l\'éducation', 'Education'), social: L('Sciences sociales, sociologie, psychologie', 'Social sciences, sociology, psychology'), environnement: L('Environnement, développement durable', 'Environment, sustainable development'), economie: L('Économie, gestion, administration', 'Economics, management, administration'), agriculture: L('Agriculture, élevage', 'Agriculture, livestock'), autre: L('Autre domaine', 'Other field') });

/* ===== Réponses ordonnées (Likert) ===== */
const LIKERT_SETS = [
  ['pas du tout d accord', 'pas d accord', 'ni d accord ni pas d accord', 'd accord', 'tout a fait d accord'],
  ['jamais', 'rarement', 'parfois', 'souvent', 'toujours'],
  ['tres insatisfait', 'insatisfait', 'neutre', 'satisfait', 'tres satisfait'],
  ['strongly disagree', 'disagree', 'neither agree nor disagree', 'agree', 'strongly agree'],
  ['never', 'rarely', 'sometimes', 'often', 'always'],
  ['tres faible', 'faible', 'moyen', 'eleve', 'tres eleve'],
  ['pas du tout', 'un peu', 'moyennement', 'beaucoup', 'enormement'],
  // 4.4 (rapport académique, § 5.2) : fréquences, satisfaction, qualité, importance, niveaux, instruction
  ['rarement', 'parfois', 'souvent', 'tres souvent'],
  ['jamais', 'rarement', 'parfois', 'souvent', 'tres souvent'],
  ['pas du tout satisfait', 'peu satisfait', 'moyennement satisfait', 'satisfait', 'tres satisfait'],
  ['tres mauvais', 'mauvais', 'moyen', 'bon', 'tres bon'],
  ['pas important', 'peu important', 'important', 'tres important'],
  ['niveau 0', 'niveau 1', 'niveau 2', 'niveau 3'],
  ['aucun', 'primaire', 'secondaire', 'superieur'],
  ['rarely', 'sometimes', 'often', 'very often'],
  ['never', 'rarely', 'sometimes', 'often', 'very often'],
  ['not at all satisfied', 'slightly satisfied', 'moderately satisfied', 'satisfied', 'very satisfied'],
  ['very dissatisfied', 'dissatisfied', 'neutral', 'satisfied', 'very satisfied'],
  ['very poor', 'poor', 'fair', 'good', 'very good'],
  ['very bad', 'bad', 'average', 'good', 'very good'],
  ['not important', 'slightly important', 'important', 'very important'],
  ['level 0', 'level 1', 'level 2', 'level 3'],
  ['none', 'primary', 'secondary', 'higher']];
const LIK_ALIAS = { 'neutre': 'ni d accord ni pas d accord', 'sans avis': 'ni d accord ni pas d accord', 'indifferent': 'ni d accord ni pas d accord', 'plutot pas d accord': 'pas d accord', 'plutot d accord': 'd accord', 'totalement d accord': 'tout a fait d accord', 'neutral': 'neither agree nor disagree',
  'non scolarise': 'aucun', 'sans instruction': 'aucun', 'aucune instruction': 'aucun', 'universitaire': 'superieur', 'no education': 'none', 'tertiary': 'higher', 'assez souvent': 'souvent', 'quelquefois': 'parfois' };
const likRaw = s => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[’'`]/g, ' ').replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim();
let LIK_CUR = null; // ensemble retenu pour la colonne en cours : un libellé n'est remplacé par son synonyme que s'il n'y figure pas déjà
// Forme réduite de chaque mot : les formes féminines et plurielles (satisfaite, satisfaits, bonne, moyenne, élevée…) se confondent avec le masculin singulier
const likStem = s => String(s).split(' ').map(w => w.replace(/es$/, '').replace(/e$/, '').replace(/e$/, '').replace(/s$/, '').replace(/nn$/, 'n')).join(' ');
// Rang (0 à k − 1) d'une réponse dans l'échelle S, ou −1
function likIndex(S, v) { const t = likRaw(v), St = S.map(likStem); let i = St.indexOf(likStem(t)); if (i < 0 && LIK_ALIAS[t]) i = St.indexOf(likStem(LIK_ALIAS[t])); return i; }
const likNorm = s => { const t = likRaw(s); if (LIK_CUR) { const i = likIndex(LIK_CUR, s); if (i >= 0) return LIK_CUR[i]; } return LIK_ALIAS[t] || t; };
// Échelle reconnue : la plus courte de celles qui contiennent toutes les réponses observées
function likertOf(raw) { const u = [...new Set(raw.filter(v => !isMiss(v) && String(v).trim() !== '').map(likRaw))]; LIK_CUR = null; if (u.length < 2) return null; let best = null;
  for (const S of LIKERT_SETS) if (u.every(v => likIndex(S, v) >= 0) && (!best || S.length < best.length)) best = S; LIK_CUR = best; return best; }
// Après lecture : réponses Likert codées de 1 à k (étiquettes conservées) ; échelles déclarées dans la fiche
const prjParseData0 = prjParseData;
prjParseData = function (text, name) { const D = prjParseData0(text, name); Object.keys(FIGCHOICE).forEach(k => delete FIGCHOICE[k]);
  D.cols.forEach(c => { const S = likertOf(c.raw); if (S) { const orig = {}; c.raw.forEach(v => { if (!isMiss(v)) orig[likIndex(S, v)] = String(v).trim(); }); c.v = c.raw.map(v => isMiss(v) ? NaN : likIndex(S, v) + 1); c.type = 'ord'; c.likert = true; c.levels = S.map((s, i) => orig[i] || s); }
    else if (c.type === 'num' && /^(q|item|it|likert)\d|_q\d|^[a-z]+\d+$/.test(c.key) && c.v.every(v => !Number.isFinite(v) || (Number.isInteger(v) && v >= 0 && v <= 10)) && new Set(c.v.filter(Number.isFinite)).size >= 3) c.type = 'ord'; });
  return D; };
// Score d'échelle : moyenne des items (items inversés : min + max − x), au moins la moitié des items renseignés
function cronbach(M) { const k = M[0].length, rows = M.filter(r => r.every(Number.isFinite)), n = rows.length; if (n < 3 || k < 2) return null; const vr = a => { const m = a.reduce((s, v) => s + v, 0) / a.length; return a.reduce((s, v) => s + (v - m) ** 2, 0) / (a.length - 1); };
  const col = j => rows.map(r => r[j]), tot = rows.map(r => r.reduce((s, v) => s + v, 0)), a = k / (k - 1) * (1 - Array.from({ length: k }, (_, j) => vr(col(j))).reduce((s, v) => s + v, 0) / vr(tot));
  const items = Array.from({ length: k }, (_, j) => { const rest = rows.map(r => r.reduce((s, v, i) => i === j ? s : s + v, 0)), rj = pearson(col(j), rest), sub = rows.map(r => r.filter((_, i) => i !== j)), kk = k - 1, ad = kk > 1 ? kk / (kk - 1) * (1 - Array.from({ length: kk }, (_, q) => vr(sub.map(r => r[q]))).reduce((s, v) => s + v, 0) / vr(sub.map(r => r.reduce((s, v) => s + v, 0)))) : NaN; return { r: rj, alphaDel: ad }; });
  return { alpha: a, n, k, items }; }
function pearson(x, y) { const n = x.length, mx = x.reduce((s, v) => s + v, 0) / n, my = y.reduce((s, v) => s + v, 0) / n; let a = 0, b = 0, c = 0; for (let i = 0; i < n; i++) { a += (x[i] - mx) * (y[i] - my); b += (x[i] - mx) ** 2; c += (y[i] - my) ** 2; } return a / Math.sqrt(b * c); }
// Étape C3c (avenant 6, § 3) : score CAP. Item noté : 1 = bonne réponse, 0 = mauvaise (0/1, ou Oui/Non, Vrai/Faux, Correct/Incorrect) ; null si non reconnu
function capItem(c) { const s = c.raw.map(v => isMiss(v) ? null : String(v).trim().toLowerCase()), map = { '1': 1, '0': 0, oui: 1, non: 0, yes: 1, no: 0, vrai: 1, faux: 0, true: 1, false: 0, correct: 1, incorrect: 0, bonne: 1, mauvaise: 0, juste: 1, fausse: 0 };
  const v = s.map(x => x === null ? NaN : x in map ? map[x] : Number.isFinite(numv(x)) && [0, 1].includes(numv(x)) ? numv(x) : undefined); return v.some(x => x === undefined) ? null : v; }
// Score = somme des items (tous renseignés), en % du score maximal ; niveaux selon deux seuils déclarés (par défaut 60 % et 80 %)
function capScore(M, thr = [60, 80]) { const k = M[0] ? M[0].length : 0, pct = M.map(r => r.every(Number.isFinite) ? 100 * r.reduce((s, x) => s + x, 0) / k : NaN);
  return { k, thr, pct, lvl: pct.map(p => !Number.isFinite(p) ? NaN : p < thr[0] - 1e-9 ? 1 : p < thr[1] - 1e-9 ? 2 : 3) }; }
const capLevels = thr => [L(`Faible (< ${thr[0]} %)`, `Low (< ${thr[0]}%)`), L(`Moyen (${thr[0]} à < ${thr[1]} %)`, `Medium (${thr[0]} to < ${thr[1]}%)`), L(`Bon (≥ ${thr[1]} %)`, `Good (≥ ${thr[1]}%)`)];
function applyScales(D, scales) { if (typeof auditApply === 'function') auditApply(D); D.scales = []; D.scaleErr = []; D.cols = D.cols.filter(c => !c.isIndex); (scales || []).forEach(sc => { const C = sc.items.map(k => D.cols.find(c => c.key === k || c.key === norm(k))).filter(Boolean); if (C.length < 2) return; const rev = (sc.inverses || []).map(norm);
    // Étape B4d : indice composite (scores centrés réduits ou premier axe d'ACP) au lieu de la moyenne des items
    if ((sc.methode === 'z' || sc.methode === 'acp') && typeof idxBuild === 'function') { const I = idxBuild(D, { nom: sc.nom, vars: C.map(c => c.key), rev: C.filter(c => rev.includes(c.key)).map(c => c.key), method: sc.methode, quint: !!sc.quintiles }, true);
      if (I) D.scales.push({ nom: sc.nom, key: I.key, items: C.map(c => c.key), names: C.map(c => c.name), rev: C.filter(c => rev.includes(c.key)).map(c => c.name), cr: cronbach(I.res.X), cols: C, idx: I }); return; }
    if (sc.methode === 'cap') { const V = C.map(capItem); if (V.some(v => !v)) { D.scaleErr = (D.scaleErr || []).concat([sc.nom]); return; }
      const thr = Array.isArray(sc.seuils) && sc.seuils.length === 2 && sc.seuils[0] < sc.seuils[1] ? sc.seuils : [60, 80], M = D.cols[0].raw.map((_, i) => C.map((c, j) => { const v = V[j][i]; return !Number.isFinite(v) ? NaN : rev.includes(c.key) ? 1 - v : v; })), S = capScore(M, thr);
      const key = norm(sc.nom), lk = key + '_niveau', labs = capLevels(thr), put = col => { const o = D.cols.findIndex(c => c.key === col.key); if (o >= 0) D.cols[o] = col; else D.cols.push(col); };
      put({ key, name: sc.nom, raw: S.pct.map(v => Number.isFinite(v) ? String(v) : ''), v: S.pct, type: 'num', miss: S.pct.filter(v => !Number.isFinite(v)).length, isScore: true });
      put({ key: lk, name: sc.nom + L(' (niveau)', ' (level)'), raw: S.lvl.map(v => Number.isFinite(v) ? labs[v - 1] : ''), v: S.lvl, levels: labs, type: 'ord', miss: S.lvl.filter(v => !Number.isFinite(v)).length, isScore: true });
      D.scales.push({ nom: sc.nom, key, lk, items: C.map(c => c.key), names: C.map(c => c.name), rev: C.filter(c => rev.includes(c.key)).map(c => c.name), cr: cronbach(M), cols: C, cap: { thr, M, pct: S.pct, lvl: S.lvl, labs, k: C.length } }); return; }
    const lim = C.map(c => { const v = c.v.filter(Number.isFinite); return [Math.min(...v), Math.max(...v)]; }), M = D.cols[0].raw.map((_, i) => C.map((c, j) => { const v = c.v[i]; return !Number.isFinite(v) ? NaN : rev.includes(c.key) ? lim[j][0] + lim[j][1] - v : v; }));
    const score = M.map(r => { const v = r.filter(Number.isFinite); return v.length >= C.length / 2 ? v.reduce((s, x) => s + x, 0) / v.length : NaN; }), key = norm(sc.nom), old = D.cols.findIndex(c => c.key === key);
    const col = { key, name: sc.nom, raw: score.map(v => Number.isFinite(v) ? String(v) : ''), v: score, type: 'num', miss: score.filter(v => !Number.isFinite(v)).length, isScore: true }; if (old >= 0) D.cols[old] = col; else D.cols.push(col);
    D.scales.push({ nom: sc.nom, key, items: C.map(c => c.key), names: C.map(c => c.name), rev: C.filter(c => rev.includes(c.key)).map(c => c.name), cr: cronbach(M), cols: C }); }); return D; }
const alphaTxt = a => a >= 0.9 ? L('excellente', 'excellent') : a >= 0.8 ? L('bonne', 'good') : a >= 0.7 ? L('acceptable', 'acceptable') : a >= 0.6 ? L('discutable', 'questionable') : L('insuffisante', 'poor');
// Proposition automatique : items Likert partageant le même préfixe (meta1…meta6)
function suggestScales(D) { const G = {}; D.cols.filter(c => c.type === 'ord').forEach(c => { const m = c.key.match(/^([a-z]+?)_?\d+$/); if (m) (G[m[1]] ||= []).push(c.key); }); return Object.entries(G).filter(([, v]) => v.length >= 3).map(([p, v]) => ({ nom: 'score_' + p, items: v, inverses: [] })); }

/* ===== Graphiques ===== */
const PJPAL = ['#1f4e79', '#7a3e0f', '#2e6b3f', '#8a5a9e', '#a32b2b', '#5f7d8c', '#c08a2b', '#3d7ea6'];
function figIQR(id, labels, groups, ylab, xlab) { const fr = LANG === 'fr', st = groups.map(g => describe(g));
  return { id, make: () => mkChart(id, { type: 'bar', data: { labels, datasets: [{ type: 'bar', label: fr ? 'Écart interquartile (25e–75e centile)' : 'Interquartile range', data: st.map(s => [s.q1, s.q3]), backgroundColor: COL.light, borderColor: COL.main, borderWidth: 1, barPercentage: 0.55 },
    { type: 'line', label: fr ? 'Médiane' : 'Median', data: st.map(s => s.median), showLine: false, pointStyle: 'line', pointRadius: 22, pointBorderWidth: 3, borderColor: COL.main, backgroundColor: COL.main },
    { type: 'line', label: fr ? 'Moyenne' : 'Mean', data: st.map(s => s.mean), showLine: false, pointStyle: 'crossRot', pointRadius: 7, borderColor: COL.sec, backgroundColor: COL.sec }] }, options: (o => { o.scales = o.scales || {}; o.scales.y = Object.assign(o.scales.y || {}, { beginAtZero: false, grace: '5%' }); return o; })(baseOpts(ylab, xlab)) }) }; }
function figHist(id, v, lab) { const x = v.filter(Number.isFinite); if (x.length < 5) return null; const k = Math.max(5, Math.min(15, Math.ceil(Math.log2(x.length) + 1))), lo = Math.min(...x), hi = Math.max(...x), w = (hi - lo) / k || 1, cnt = new Array(k).fill(0); x.forEach(t => cnt[Math.min(k - 1, Math.floor((t - lo) / w))]++);
  return { id, make: () => mkChart(id, { type: 'bar', data: { labels: cnt.map((_, i) => fmt(lo + i * w, 1) + '–' + fmt(lo + (i + 1) * w, 1)), datasets: [{ label: L('Effectif', 'Count'), data: cnt, backgroundColor: COL.main, barPercentage: 1, categoryPercentage: 0.98 }] }, options: baseOpts(L('Effectif', 'Count'), lab) }) }; }
function figBarPct(id, labels, counts, lab) { const n = counts.reduce((s, v) => s + v, 0); return { id, make: () => mkChart(id, { type: 'bar', data: { labels, datasets: [{ label: '%', data: counts.map(c => 100 * c / n), backgroundColor: COL.main }] }, options: Object.assign(baseOpts('%', lab), { indexAxis: labels.length > 6 ? 'y' : 'x' }) }) }; }
function figStack100(id, xLev, yLev, tab, xlab) { return { id, make: () => mkChart(id, { type: 'bar', data: { labels: xLev, datasets: yLev.map((y, j) => ({ label: String(y), data: tab.map(r => { const s = r.reduce((a, b) => a + b, 0); return s ? 100 * r[j] / s : 0; }), backgroundColor: PJPAL[j % PJPAL.length] })) }, options: Object.assign(baseOpts('%', xlab), { scales: { x: { stacked: true, title: { display: true, text: xlab } }, y: { stacked: true, max: 100, title: { display: true, text: '%' } } } }) }) }; }
function figScatterTrend(id, x, y, xlab, ylab, lbl) { const P = x.map((v, i) => [v, y[i]]).filter(([a, b]) => Number.isFinite(a) && Number.isFinite(b)); if (P.length < 5) return null; const n = P.length, mx = P.reduce((s, p) => s + p[0], 0) / n, my = P.reduce((s, p) => s + p[1], 0) / n, b = P.reduce((s, p) => s + (p[0] - mx) * (p[1] - my), 0) / P.reduce((s, p) => s + (p[0] - mx) ** 2, 0), a = my - b * mx, x0 = Math.min(...P.map(p => p[0])), x1 = Math.max(...P.map(p => p[0]));
  const jx = new Set(P.map(p => p[0])).size <= 7, jy = new Set(P.map(p => p[1])).size <= 7, rnd = (i, k) => ((Math.sin(i * 12.9898 + k * 78.233) * 43758.5453) % 1 + 1) % 1 - 0.5; return { id, make: () => mkChart(id, { type: 'scatter', data: { datasets: [{ label: L('Observations', 'Observations') + (jx || jy ? L(' (légèrement dispersées)', ' (jittered)') : ''), data: P.map((p, i) => ({ x: p[0] + (jx ? rnd(i, 1) * 0.3 : 0), y: p[1] + (jy ? rnd(i, 2) * 0.3 : 0) })), backgroundColor: 'rgba(31,78,121,.55)', pointRadius: 3.5 }, { type: 'line', label: L('Tendance linéaire', 'Linear trend'), data: [{ x: x0, y: a + b * x0 }, { x: x1, y: a + b * x1 }], borderColor: COL.sec, borderWidth: 2, pointRadius: 0 }] }, options: Object.assign(baseOpts(ylab, xlab), { interaction: { mode: 'nearest', intersect: true }, scales: { x: { type: 'linear', title: { display: true, text: xlab } }, y: { title: { display: true, text: ylab } } } }) }) }; }
// Barres divergentes des items d'une échelle : désaccord à gauche, accord à droite, neutre centré
function figLikert(id, sc) { const C = sc.cols, k = Math.max(...C.map(c => (c.levels || []).length || Math.max(...c.v.filter(Number.isFinite)))), lev = (C[0].levels || Array.from({ length: k }, (_, i) => String(i + 1))), mid = (k + 1) / 2;
  const pct = C.map(c => { const v = c.v.filter(Number.isFinite), n = v.length; return Array.from({ length: k }, (_, i) => 100 * v.filter(x => x === i + 1).length / n); }), cols = ['#a32b2b', '#d98c7a', '#c9c9c9', '#7fa7c9', '#1f4e79', '#123457', '#0b223a'];
  const colr = i => k === 5 ? cols[i] : PJPAL[i % PJPAL.length], neg = [], pos = [], m = Math.floor(mid), hasMid = Number.isInteger(mid);
  if (hasMid) { neg.push({ label: lev[mid - 1], rank: mid - 1, data: pct.map(p => -p[mid - 1] / 2), backgroundColor: '#c9c9c9', half: true }); pos.push({ label: lev[mid - 1] + ' ', rank: 99, data: pct.map(p => p[mid - 1] / 2), backgroundColor: '#c9c9c9', half: true, hide: true }); }
  for (let i = (hasMid ? mid - 2 : m - 1); i >= 0; i--) neg.push({ label: lev[i], rank: i, data: pct.map(p => -p[i]), backgroundColor: colr(i) });
  for (let i = (hasMid ? mid : m); i < k; i++) pos.push({ label: lev[i], rank: i, data: pct.map(p => p[i]), backgroundColor: colr(i) });
  const ds = neg.concat(pos);
  return { id, make: () => mkChart(id, { type: 'bar', data: { labels: C.map(c => c.name + (sc.rev.includes(c.name) ? L(' (inversé)', ' (reversed)') : '')), datasets: ds }, options: Object.assign(baseOpts('', '%'), { interaction: { mode: 'nearest', intersect: true }, indexAxis: 'y', plugins: { legend: { labels: { filter: (it, d) => !d.datasets[it.datasetIndex].hide, sort: (a, b, d) => d.datasets[a.datasetIndex].rank - d.datasets[b.datasetIndex].rank } }, tooltip: { callbacks: { label: c => `${c.dataset.label.trim()} : ${fmt(Math.abs(c.raw) * (c.dataset.half ? 2 : 1), 1)} %` } } }, scales: { x: { stacked: true, min: -100, max: 100, ticks: { callback: v => Math.abs(v) + ' %' } }, y: { stacked: true } } }) }) }; }

/* ===== Hypothèses avec variables catégorielles ou ordinales ===== */
const catLev = c => c.levels && c.type === 'ord' ? c.levels.map(String) : [...new Set(c.raw.filter(v => !isMiss(v)).map(v => String(v).trim()))].sort((a, b) => a.localeCompare(b, 'fr'));
const catOf = (c, i) => c.type === 'ord' && c.levels ? (Number.isFinite(c.v[i]) ? c.levels[c.v[i] - 1] : null) : (isMiss(c.raw[i]) ? null : String(c.raw[i]).trim());
const isCatT = c => ['cat', 'text', 'zone'].includes(c.type) || (c.type === 'bin' && !c.raw.every(v => isMiss(v) || /^[01]$/.test(String(v).trim())));
function hypGeneric(h, cy, cx, idk) { const fr = LANG === 'fr', n0 = cy.raw.length, yCat = isCatT(cy), xCat = isCatT(cx) && catLev(cx).length >= 2, yBin01 = cy.type === 'bin' && !yCat;
  if (!yCat && !xCat) return null; // cas numérique ou binaire 0/1 : traité par le moteur de base
  const r = { h, generic: true, ylab: cy.name, xlab: cx.name, figId: 'pjH' + idk };
  if ((yCat || yBin01) && xCat) { // deux variables qualitatives : tableau croisé
    const xl = catLev(cx), yl = yBin01 ? ['0', '1'] : catLev(cy), idx = Array.from({ length: n0 }, (_, i) => i).filter(i => catOf(cx, i) !== null && (yBin01 ? Number.isFinite(cy.v[i]) : catOf(cy, i) !== null)), yv = i => yBin01 ? String(cy.v[i]) : catOf(cy, i);
    const tab = xl.map(a => yl.map(b => idx.filter(i => catOf(cx, i) === a && yv(i) === b).length)).filter(r0 => r0.some(v => v > 0)), xs = xl.filter((a, k) => yl.some(b => idx.some(i => catOf(cx, i) === a && yv(i) === b)));
    const t = chi2Test(tab), N = idx.length, V = Math.sqrt(t.stat / (N * (Math.min(tab.length, yl.length) - 1))), small = t.minE < 5; let p = t.p, test = fr ? `khi-deux de Pearson (χ² = ${fmt(t.stat, 2)}, ddl = ${t.df})` : `Pearson chi-square (χ² = ${fmt(t.stat, 2)}, df = ${t.df})`;
    if (small && tab.length === 2 && yl.length === 2) { p = fisher2x2(tab[0][0], tab[0][1], tab[1][0], tab[1][1]); test = fr ? 'test exact de Fisher' : 'Fisher exact test'; }
    Object.assign(r, { n: N, model: test, eff: fr ? 'V de Cramér' : 'Cramér V', est: V, lo: NaN, hi: NaN, p, note: small && test.includes('χ²') ? (fr ? 'Effectifs attendus inférieurs à 5 dans certaines cases : interpréter le khi-deux avec prudence.' : 'Some expected counts below 5: interpret chi-square with caution.') : '' });
    r.table = { caption: `${esc(cy.name)} ${fr ? 'selon' : 'by'} ${esc(cx.name)} (${h.id})`, head: [esc(cx.name), ...yl.map(b => esc(b)), 'n'], rows: tab.map((row, k) => { const s = row.reduce((a, b) => a + b, 0); return [esc(xs[k]), ...row.map(v => `${v} (${fmt(100 * v / s, 1)} %)`), s]; }), note: `${test} : p ${pEq(p)} ; V = ${fmt(V, 2)}` };
    // binaire : rapports de cotes par modalité, référence = première modalité (ordre alphabétique ou ordinal)
    if (yl.length === 2) { const pos = yBin01 ? '1' : (yl.find(b => /^(oui|yes|1|vrai|true|positif)/i.test(norm(b))) || yl[1]), ref = xs[0], others = xs.slice(1), X = idx.map(i => [1, ...others.map(o => catOf(cx, i) === o ? 1 : 0)]), y = idx.map(i => yv(i) === pos ? 1 : 0);
      try { const f = glm(X, y, 'binomial'); r.ors = others.map((o, j) => ({ lev: o, or: Math.exp(f.beta[j + 1]), lo: Math.exp(f.beta[j + 1] - 1.96 * f.se[j + 1]), hi: Math.exp(f.beta[j + 1] + 1.96 * f.se[j + 1]), p: f.pval[j + 1] })); r.ref = ref; r.pos = pos; } catch (e) { } }
    if (r.ors) r.fig2 = Object.assign(figForest(r.figId + 'f', [{ lab: r.ref + L(' (référence)', ' (reference)'), est: 1, lo: NaN, hi: NaN, ref: true }].concat(r.ors.map(o => ({ lab: o.lev, est: o.or, lo: o.lo, hi: o.hi }))), L('Rapport de cotes (OR)', 'Odds ratio (OR)')), { caption: `${L('Rapports de cotes de', 'Odds ratios of')} « ${esc(r.pos)} » ${L('selon', 'by')} ${esc(cx.name)} (${h.id})` });
    r.fig = Object.assign(figStack100(r.figId, xs, yl, tab, cx.name), { caption: `${esc(cy.name)} ${fr ? 'selon' : 'by'} ${esc(cx.name)} (${h.id})` }); }
  else if (!yCat && xCat) { // résultat quantitatif ou ordinal, groupes
    const xl = catLev(cx), G = xl.map(a => Array.from({ length: n0 }, (_, i) => i).filter(i => catOf(cx, i) === a && Number.isFinite(cy.v[i])).map(i => cy.v[i])).map((g, k) => [xl[k], g]).filter(([, g]) => g.length), labs = G.map(g => g[0]), grp = G.map(g => g[1]), N = grp.reduce((s, g) => s + g.length, 0); r.levs = labs;
    if (grp.length < 2) return Object.assign(r, { err: L('moins de deux groupes', 'fewer than two groups') });
    const kw = grp.length === 2 ? Object.assign(mannWhitney(grp[1], grp[0]), { stat: NaN }) : kruskal(grp), an = anova1(grp), eps = grp.length > 2 ? kw.stat / (N - 1) : NaN;
    Object.assign(r, { n: N, model: grp.length === 2 ? (fr ? 'test de Mann-Whitney' : 'Mann-Whitney test') : (fr ? `Kruskal-Wallis (H = ${fmt(kw.stat, 2)}, ddl = ${kw.df}) ; ANOVA (F = ${fmt(an.stat, 2)}, p ${pEq(an.p)})` : `Kruskal-Wallis (H = ${fmt(kw.stat, 2)}, df = ${kw.df}); ANOVA (F = ${fmt(an.stat, 2)}, p ${pEq(an.p)})`), eff: grp.length > 2 ? 'ε²' : 'Δ', est: grp.length > 2 ? eps : quantile(grp[1], .5) - quantile(grp[0], .5), lo: NaN, hi: NaN, p: kw.p });
    r.table = { caption: `${esc(cy.name)} ${fr ? 'selon' : 'by'} ${esc(cx.name)} (${h.id})`, head: [esc(cx.name), 'n', L('Médiane [EIQ]', 'Median [IQR]'), L('Moyenne (écart-type)', 'Mean (SD)')], rows: G.map(([l, g]) => { const d = describe(g), dk = amtDec(g, 2); return [esc(l), d.n, `${fmt(d.median, dk)} [${fmt(d.q1, dk)}–${fmt(d.q3, dk)}]`, `${fmt(d.mean, dk)} (${fmt(d.sd, dk)})`]; }), note: `p ${pEq(kw.p)}` };
    r.fig = Object.assign(figIQR(r.figId, labs, grp, cy.name, cx.name), { caption: `${esc(cy.name)} ${fr ? 'selon' : 'by'} ${esc(cx.name)} (${h.id})` }); }
  else { // résultat qualitatif, facteur quantitatif : on compare le facteur entre les modalités du résultat
    const yl = catLev(cy), G = yl.map(a => Array.from({ length: n0 }, (_, i) => i).filter(i => catOf(cy, i) === a && Number.isFinite(cx.v[i])).map(i => cx.v[i])).map((g, k) => [yl[k], g]).filter(([, g]) => g.length), grp = G.map(g => g[1]), N = grp.reduce((s, g) => s + g.length, 0);
    if (grp.length < 2) return Object.assign(r, { err: L('moins de deux modalités', 'fewer than two categories') });
    const kw = grp.length === 2 ? mannWhitney(grp[1], grp[0]) : kruskal(grp); Object.assign(r, { n: N, model: grp.length === 2 ? (fr ? 'test de Mann-Whitney' : 'Mann-Whitney test') : 'Kruskal-Wallis', eff: 'Δ', est: grp.length === 2 ? quantile(grp[1], .5) - quantile(grp[0], .5) : NaN, lo: NaN, hi: NaN, p: kw.p });
    r.table = { caption: `${esc(cx.name)} ${fr ? 'selon' : 'by'} ${esc(cy.name)} (${h.id})`, head: [esc(cy.name), 'n', L('Médiane [EIQ]', 'Median [IQR]')], rows: G.map(([l, g]) => { const d = describe(g), dk = amtDec(g, 2); return [esc(l), d.n, `${fmt(d.median, dk)} [${fmt(d.q1, dk)}–${fmt(d.q3, dk)}]`]; }), note: `p ${pEq(kw.p)}` };
    r.fig = Object.assign(figIQR(r.figId, G.map(g => g[0]), grp, cx.name, cy.name), { caption: `${esc(cx.name)} ${fr ? 'selon' : 'by'} ${esc(cy.name)} (${h.id})` }); }
  // verdict : pour un facteur nominal à plusieurs modalités, seul l'existence d'une différence se teste
  const sig = r.p < 0.05; r.verdict = !sig ? 'ns' : 'ok'; if (sig && h.sens !== 'difference' && r.ors && r.ors.length === 1) r.verdict = ((h.sens === 'positif') === (r.ors[0].or > 1)) ? 'ok' : 'contra';
  const yesLev = l => /^(oui|yes|1|vrai|true|present|presence)/.test(norm(String(l)));
  if (sig && h.sens !== 'difference' && !r.ors && r.levs && r.levs.length === 2 && yesLev(r.levs[1]) && !yesLev(r.levs[0]) && Number.isFinite(r.est) && r.est !== 0) { r.verdict = ((h.sens === 'positif') === (r.est > 0)) ? 'ok' : 'contra'; r.dirChecked = true; }
  r.dirNote = !r.dirChecked && sig && h.sens !== 'difference' && !(r.ors && r.ors.length === 1) ? (fr ? ' Le sens de la différence se lit dans le tableau et la figure.' : ' The direction of the difference is read from the table and figure.') : '';
  r.sentence = (fr ? `${h.id} (${h.texte}) : ${r.model} sur ${r.n} observations, p ${pEq(r.p)}` : `${h.id} (${h.texte}): ${r.model}, n = ${r.n}, p ${pEq(r.p)}`) + (Number.isFinite(r.est) ? `${fr ? ' ;' : ';'} ${r.eff} = ${fmt(r.est, 2)}` : '') + '. ' + (fr ? 'Hypothèse ' : 'Hypothesis ') + verdictTxt(r) + '.' + (r.dirNote || '') + (r.note ? ' ' + r.note : '')
    + (r.ors ? (fr ? ` Probabilité de « ${esc(r.pos)} » par rapport à « ${esc(r.ref)} » : ` : ` Odds of "${esc(r.pos)}" relative to "${esc(r.ref)}": `) + r.ors.map(o => `${esc(o.lev)} OR = ${fmt(o.or, 2)} (${fmt(o.lo, 2)}–${fmt(o.hi, 2)}, p ${pEq(o.p)})`).join(fr ? ' ; ' : '; ') + '.' : '');
  if (r.ors) r.table.rows = r.table.rows; return r; }
// Pour un facteur ou un résultat ordinal (Likert) sans modèle de taux : corrélation de Spearman en plus du modèle linéaire
function effLabel(r) { return r.generic ? (Number.isFinite(r.est) ? `${r.eff} ${fmt(r.est, 2)}` : '–') : `${r.eff} ${fmt(r.est, 2)} (${fmt(r.lo, 2)}–${fmt(r.hi, 2)})${unitTxt(r)}`; }

/* ===== Grille de rédaction hors santé (APA JARS-Quant) et points à discuter selon le domaine ===== */
function jarsChecklist() { return { ref: 'Appelbaum et al., 2018', items: [[L('Titre et résumé : variables, population, plan d\'étude', 'Title and abstract: variables, population, design'), 0], [L('Problème, objectifs et hypothèses', 'Problem, objectives and hypotheses'), 'f'], [L('Participants : critères, recrutement, échantillonnage', 'Participants: criteria, recruitment, sampling'), 0], [L('Mesures : définition des variables, fiabilité des échelles', 'Measures: variable definitions, scale reliability'), 'a'], [L('Procédure de collecte et considérations éthiques (consentement)', 'Data collection and ethics (consent)'), 0], [L('Données manquantes et contrôle des données', 'Missing data and data checks'), 'a'], [L('Méthodes statistiques', 'Statistical methods'), 'a'], [L('Résultats avec tailles d\'effet et intervalles de confiance', 'Results with effect sizes and confidence intervals'), 'a'], [L('Limites, généralisation et implications', 'Limitations, generalisation and implications'), 0], [L('Disponibilité des données et du code', 'Data and code availability'), 'a']] }; }
function domainPoint(dom) { return { sante: L('Implications pour la santé publique et pistes de recherche (à rédiger par l\'auteur).', 'Public health implications and research directions (for the author).'), education: L('Implications pédagogiques et institutionnelles, pistes de recherche (à rédiger par l\'auteur).', 'Educational and institutional implications, research directions (for the author).'), social: L('Implications sociales et pistes de recherche (à rédiger par l\'auteur).', 'Social implications and research directions (for the author).'), environnement: L('Implications pour la gestion de l\'environnement et le développement durable (à rédiger par l\'auteur).', 'Implications for environmental management and sustainability (for the author).'), economie: L('Implications économiques, managériales ou pour les politiques publiques (à rédiger par l\'auteur).', 'Economic, managerial or policy implications (for the author).'), agriculture: L('Implications pour les pratiques agricoles et l\'accompagnement des producteurs (à rédiger par l\'auteur).', 'Implications for farming practices and extension (for the author).') }[dom] || L('Implications pratiques et pistes de recherche (à rédiger par l\'auteur).', 'Practical implications and research directions (for the author).'); }

/* ===== Rapprochement hypothèse et variables hors santé : le premier terme cité est le résultat, le suivant le facteur ===== */
const suggestHyp0 = suggestHyp;
suggestHyp = function (h) { const r = suggestHyp0(h); if (r.y && r.x) return r; const T = toks(h.texte), C = PRJ.data.cols.filter(c => !['text', 'zone', 'pop'].includes(c.type));
  const pos = c => { const V = toks(c.key + ' ' + c.name).filter(v => v.length > 3); let best = Infinity; T.forEach((w, i) => { if (V.some(v => v === w || (w.length > 4 && v.startsWith(w.slice(0, 5))) || (v.length > 4 && w.startsWith(v.slice(0, 5))))) best = Math.min(best, i); }); return best; };
  const P = C.map(c => [c, pos(c)]).filter(([, p]) => Number.isFinite(p)).sort((a, b) => a[1] - b[1]).map(([c]) => c.key);
  if (!r.y && P.length >= 2) { r.y = P[0]; r.x = P.find(k => k !== r.y); } else if (!r.y) r.y = P.find(k => k !== r.x) || ''; if (!r.x) r.x = P.find(k => k !== r.y) || ''; return r; };
