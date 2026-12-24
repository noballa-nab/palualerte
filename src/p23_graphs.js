/* ---------- PaluAlerte 4.4 : toutes les formes de graphiques, la forme recommandée par défaut ----------
   Chaque figure du projet d'analyse propose les formes adaptées à ses données. La forme par défaut est celle que
   recommandent les guides de présentation des données (distribution visible pour une variable quantitative :
   Weissgerber et al., 2015 ; barres plutôt qu'angles pour comparer des parts : Cleveland et McGill, 1984 ; boîte à
   moustaches : Tukey, 1977 ; diagramme en forêt pour des effets avec IC : Lewis et Clarke, 2001). Le choix de
   l'utilisateur est repris dans la légende, le rapport Word, les diapositives et le poster. */
const FIGCHOICE = {};
function multiFig(id, kinds, def) {
  const f = { id, alts: kinds, def, _base: '',
    cur() { const k = FIGCHOICE[id]; return kinds[k] ? k : def; },
    make() { kinds[this.cur()].draw(); },
    get caption() { const k = kinds[this.cur()]; return this._base + (k && k.cap ? ' — ' + k.cap : ''); },
    set caption(v) { this._base = v; } };
  return f; }
const optsNoAxes = extra => Object.assign({ responsive: true, maintainAspectRatio: false, animation: false, plugins: { legend: { position: 'right', labels: { boxWidth: 14, font: { size: 11 } } } } }, extra || {});
const yFree = o => { o.scales = o.scales || {}; o.scales.y = Object.assign(o.scales.y || {}, { beginAtZero: false, grace: '5%' }); o.interaction = { mode: 'nearest', intersect: true }; return o; };
// Étiquettes de valeur sur les parts (secteurs) ou au-dessus des barres
const valLabels = fmtFn => ({ id: 'valLabels', afterDatasetsDraw(ch) { const x = ch.ctx; x.save(); x.font = '600 11px sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
  ch.data.datasets.forEach((ds, di) => { const m = ch.getDatasetMeta(di); if (m.hidden) return; m.data.forEach((el, i) => { const v = ds.data[i]; if (!Number.isFinite(v) || v === 0) return; const t = fmtFn(v, i, di);
    if (m.type === 'pie' || m.type === 'doughnut') { if (v < 4) return; const p = el.tooltipPosition(); x.fillStyle = '#fff'; x.fillText(t, p.x, p.y); }
    else { const hz = ch.options.indexAxis === 'y'; x.fillStyle = '#222'; if (hz) { x.textAlign = 'left'; x.fillText(t, el.x + 4, el.y); x.textAlign = 'center'; } else x.fillText(t, el.x, el.y - 8); } }); }); x.restore(); } });
const refLine = (axis, val) => ({ id: 'refLine', afterDatasetsDraw(ch) { const s = ch.scales[axis], x = ch.ctx, a = ch.chartArea; if (!s) return; const p = s.getPixelForValue(val); x.save(); x.setLineDash([5, 4]); x.strokeStyle = '#555'; x.lineWidth = 1; x.beginPath();
  if (axis === 'x') { x.moveTo(p, a.top); x.lineTo(p, a.bottom); } else { x.moveTo(a.left, p); x.lineTo(a.right, p); } x.stroke(); x.restore(); } });
const hideLeg = { filter: (it, d) => !d.datasets[it.datasetIndex].hideLeg };

/* --- Boîte à moustaches (Tukey) : quartiles, moustaches à 1,5 × EIQ, valeurs extrêmes en points --- */
function boxStats(g) { const d = describe(g), iqr = d.q3 - d.q1, lo = Math.min(...g.filter(v => v >= d.q1 - 1.5 * iqr)), hi = Math.max(...g.filter(v => v <= d.q3 + 1.5 * iqr)); return { d, lo, hi, out: g.filter(v => v < lo || v > hi) }; }
function boxCfg(labels, groups, ylab, xlab) { const fr = LANG === 'fr', B = groups.map(boxStats);
  return { type: 'bar', data: { labels, datasets: [
    { type: 'bar', label: fr ? 'Quartiles (Q1–Q3)' : 'Quartiles (Q1–Q3)', data: B.map(b => [b.d.q1, b.d.q3]), backgroundColor: COL.light, borderColor: COL.main, borderWidth: 1.5, borderSkipped: false, barPercentage: 0.5, grouped: false, order: 2 },
    { type: 'bar', label: 'w', hideLeg: true, data: B.map(b => [b.lo, b.hi]), backgroundColor: COL.main, barThickness: 2, grouped: false, order: 3 },
    { type: 'line', label: 'cl', hideLeg: true, data: B.map(b => b.lo), showLine: false, pointStyle: 'line', pointRadius: 9, borderWidth: 2, borderColor: COL.main, order: 1 },
    { type: 'line', label: 'ch', hideLeg: true, data: B.map(b => b.hi), showLine: false, pointStyle: 'line', pointRadius: 9, borderWidth: 2, borderColor: COL.main, order: 1 },
    { type: 'line', label: fr ? 'Médiane' : 'Median', data: B.map(b => b.d.median), showLine: false, pointStyle: 'line', pointRadius: 20, pointBorderWidth: 3, borderColor: COL.main, backgroundColor: COL.main, order: 0 },
    { type: 'line', label: fr ? 'Valeurs extrêmes' : 'Outliers', data: B.flatMap((b, i) => b.out.map(v => ({ x: labels[i], y: v }))), showLine: false, pointRadius: 3, pointStyle: 'circle', borderColor: COL.sec, backgroundColor: 'rgba(122,62,15,.35)', order: 0 }] },
    options: yFree(Object.assign(baseOpts(ylab, xlab), { plugins: { legend: { labels: Object.assign({ boxWidth: 14, font: { size: 11 } }, hideLeg) } } })) }; }
function meanCICfg(labels, groups, ylab, xlab) { const fr = LANG === 'fr', S = groups.map(g => { const d = describe(g), t = d.n > 1 ? tInv975(d.n - 1) : NaN, se = d.sd / Math.sqrt(d.n); return { m: d.mean, lo: d.mean - t * se, hi: d.mean + t * se }; });
  return { type: 'bar', data: { labels, datasets: [
    { type: 'bar', label: fr ? 'Moyenne' : 'Mean', data: S.map(s => s.m), backgroundColor: COL.light, borderColor: COL.main, borderWidth: 1, barPercentage: 0.55, grouped: false, order: 2 },
    { type: 'bar', label: fr ? 'IC 95 % de la moyenne' : '95% CI of the mean', data: S.map(s => [s.lo, s.hi]), backgroundColor: COL.sec, barThickness: 2, grouped: false, order: 1 },
    { type: 'line', label: 'cl', hideLeg: true, data: S.map(s => s.lo), showLine: false, pointStyle: 'line', pointRadius: 8, borderWidth: 2, borderColor: COL.sec, order: 0 },
    { type: 'line', label: 'ch', hideLeg: true, data: S.map(s => s.hi), showLine: false, pointStyle: 'line', pointRadius: 8, borderWidth: 2, borderColor: COL.sec, order: 0 }] },
    options: Object.assign(baseOpts(ylab, xlab), { interaction: { mode: 'nearest', intersect: true }, plugins: { legend: { labels: Object.assign({ boxWidth: 14, font: { size: 11 } }, hideLeg) } } }) }; }
function stripCfg(labels, groups, ylab, xlab) { const fr = LANG === 'fr', rnd = (i, k) => ((Math.sin(i * 12.9898 + k * 78.233) * 43758.5453) % 1 + 1) % 1 - 0.5;
  return { type: 'scatter', data: { datasets: [
    { label: fr ? 'Valeurs individuelles' : 'Individual values', data: groups.flatMap((g, k) => g.map((v, i) => ({ x: k + rnd(i, k + 1) * 0.4, y: v }))), backgroundColor: 'rgba(31,78,121,.45)', pointRadius: 2.8 },
    { label: fr ? 'Médiane' : 'Median', data: groups.map((g, k) => ({ x: k, y: quantile(g, 0.5) })), pointStyle: 'line', pointRadius: 22, pointBorderWidth: 3, borderColor: COL.sec, backgroundColor: COL.sec }] },
    options: yFree(Object.assign(baseOpts(ylab, xlab), { scales: { x: { type: 'linear', min: -0.5, max: labels.length - 0.5, afterBuildTicks: ax => { ax.ticks = labels.map((_, i) => ({ value: i })); }, ticks: { autoSkip: false, callback: v => String(labels[Math.round(v)] ?? '') }, grid: { display: false }, title: { display: !!xlab, text: xlab } }, y: { title: { display: true, text: ylab } } } })) }; }

/* --- Variable quantitative selon des groupes --- */
const figIQR0 = figIQR;
figIQR = function (id, labels, groups, ylab, xlab) { const fr = LANG === 'fr', n = groups.reduce((s, g) => s + g.length, 0), D = c => () => mkChart(id, c());
  const K = { box: { lab: L('Boîtes à moustaches', 'Box plots'), cap: L('boîtes à moustaches : médiane, quartiles, moustaches à 1,5 × l\'écart interquartile, points = valeurs extrêmes', 'box plots: median, quartiles, whiskers at 1.5 × IQR, dots = outliers'), draw: D(() => boxCfg(labels, groups, ylab, xlab)) },
    strip: { lab: L('Valeurs individuelles et médiane', 'Individual values and median'), cap: L('valeurs individuelles (légèrement dispersées) et médiane', 'individual values (jittered) and median'), draw: D(() => stripCfg(labels, groups, ylab, xlab)), warn: n > 1500 ? L('Beaucoup de points : les boîtes à moustaches sont plus lisibles.', 'Many points: box plots are easier to read.') : '' },
    iqr: { lab: L('Médiane, écart interquartile et moyenne', 'Median, IQR and mean'), cap: L('médiane, écart interquartile et moyenne', 'median, IQR and mean'), draw: () => figIQR0(id, labels, groups, ylab, xlab).make() },
    meanci: { lab: L('Barres des moyennes et IC 95 %', 'Mean bars and 95% CI'), cap: L('moyennes et intervalles de confiance à 95 %', 'means and 95% confidence intervals'), draw: D(() => meanCICfg(labels, groups, ylab, xlab)), warn: L('Les barres de moyennes cachent la distribution des données et les valeurs extrêmes ; à réserver aux variables de distribution proche de la normale (Weissgerber et al., 2015).', 'Mean bars hide the data distribution and outliers; reserve them for roughly normal variables (Weissgerber et al., 2015).') } };
  return multiFig(id, K, n <= 60 ? 'strip' : 'box'); };

/* --- Une variable quantitative --- */
const figHist0 = figHist;
figHist = function (id, v, lab) { const x = v.filter(Number.isFinite); if (x.length < 5) return null; const D = c => () => mkChart(id, c());
  const ecdf = () => { const s = x.slice().sort((a, b) => a - b), n = s.length; return { type: 'line', data: { datasets: [{ label: L('Proportion cumulée', 'Cumulative proportion'), data: s.map((v, i) => ({ x: v, y: (i + 1) / n })), stepped: true, pointRadius: 0, borderColor: COL.main, borderWidth: 2 }] }, options: Object.assign(baseOpts(L('Proportion cumulée', 'Cumulative proportion'), lab), { scales: { x: { type: 'linear', title: { display: true, text: lab } }, y: { min: 0, max: 1, title: { display: true, text: L('Proportion cumulée', 'Cumulative proportion') } } } }) }; };
  const K = { hist: { lab: L('Histogramme', 'Histogram'), cap: L('histogramme', 'histogram'), draw: () => figHist0(id, v, lab).make() },
    box: { lab: L('Boîte à moustaches', 'Box plot'), cap: L('boîte à moustaches', 'box plot'), draw: D(() => boxCfg([lab], [x], lab, '')) },
    strip: { lab: L('Valeurs individuelles', 'Individual values'), cap: L('valeurs individuelles et médiane', 'individual values and median'), draw: D(() => stripCfg([lab], [x], lab, '')) },
    ecdf: { lab: L('Fonction de répartition empirique', 'Empirical cumulative distribution'), cap: L('fonction de répartition empirique', 'empirical cumulative distribution'), draw: D(ecdf) } };
  return multiFig(id, K, 'hist'); };

/* --- Une variable en catégories --- */
const figBarPct0 = figBarPct;
figBarPct = function (id, labels, counts, lab) { const n = counts.reduce((s, v) => s + v, 0), pct = counts.map(c => 100 * c / n), many = labels.length > 5, D = c => () => mkChart(id, c());
  const pctTxt = v => fmt(v, 1) + ' %', cols = labels.map((_, i) => PJPAL[i % PJPAL.length]);
  const bar = (vals, y, fmtF, hz) => ({ type: 'bar', data: { labels, datasets: [{ label: y, data: vals, backgroundColor: COL.main }] }, options: Object.assign(baseOpts(y, lab), { indexAxis: hz ? 'y' : 'x', plugins: { legend: { display: false } }, layout: { padding: { top: 16, right: 30 } } }), plugins: [valLabels(fmtF)] });
  const pie = cut => ({ type: cut ? 'doughnut' : 'pie', data: { labels, datasets: [{ data: pct, backgroundColor: cols, borderColor: '#fff', borderWidth: 2 }] }, options: optsNoAxes(cut ? { cutout: '55%' } : {}), plugins: [valLabels(pctTxt)] });
  const warnPie = many ? L(`${labels.length} catégories : un secteur devient difficile à lire au-delà de 5 parts ; les barres sont recommandées (Cleveland et McGill, 1984).`, `${labels.length} categories: pie charts become hard to read beyond 5 slices; bars are recommended (Cleveland and McGill, 1984).`) : L('Acceptable pour 2 à 5 parts d\'un tout ; les barres permettent une comparaison plus précise (Cleveland et McGill, 1984).', 'Acceptable for 2 to 5 parts of a whole; bars allow more precise comparison (Cleveland and McGill, 1984).');
  const K = { bar: { lab: L('Barres (%)', 'Bars (%)'), cap: L('barres, pourcentages', 'bars, percentages'), draw: D(() => bar(pct, '%', pctTxt, labels.length > 6)) },
    barh: { lab: L('Barres horizontales (%)', 'Horizontal bars (%)'), cap: L('barres horizontales, pourcentages', 'horizontal bars, percentages'), draw: D(() => bar(pct, '%', pctTxt, true)) },
    count: { lab: L('Barres (effectifs)', 'Bars (counts)'), cap: L('barres, effectifs', 'bars, counts'), draw: D(() => bar(counts, L('Effectif', 'Count'), v => String(v), labels.length > 6)) },
    donut: { lab: L('Anneau (%)', 'Donut (%)'), cap: L('anneau, pourcentages', 'donut, percentages'), draw: D(() => pie(true)), warn: warnPie },
    pie: { lab: L('Secteurs (%)', 'Pie (%)'), cap: L('secteurs, pourcentages', 'pie chart, percentages'), draw: D(() => pie(false)), warn: warnPie } };
  return multiFig(id, K, 'bar'); };

/* --- Deux variables en catégories --- */
const figStack1000 = figStack100;
figStack100 = function (id, xLev, yLev, tab, xlab) { const D = c => () => mkChart(id, c()), rowPct = tab.map(r => { const s = r.reduce((a, b) => a + b, 0); return r.map(v => s ? 100 * v / s : 0); });
  const grp = (vals, ylab) => ({ type: 'bar', data: { labels: xLev, datasets: yLev.map((y, j) => ({ label: String(y), data: vals.map(r => r[j]), backgroundColor: PJPAL[j % PJPAL.length] })) }, options: Object.assign(baseOpts(ylab, xlab), { interaction: { mode: 'index', intersect: false } }) });
  const K = { stack: { lab: L('Barres empilées à 100 %', '100% stacked bars'), cap: L('barres empilées à 100 % (pourcentages par groupe)', '100% stacked bars (percentages within group)'), draw: () => figStack1000(id, xLev, yLev, tab, xlab).make() },
    grouped: { lab: L('Barres groupées (%)', 'Grouped bars (%)'), cap: L('barres groupées, pourcentages par groupe', 'grouped bars, percentages within group'), draw: D(() => grp(rowPct, '%')) },
    counts: { lab: L('Barres groupées (effectifs)', 'Grouped bars (counts)'), cap: L('barres groupées, effectifs', 'grouped bars, counts'), draw: D(() => grp(tab, L('Effectif', 'Count'))), warn: L('Les effectifs dépendent de la taille des groupes : comparez plutôt les pourcentages.', 'Counts depend on group size: compare percentages instead.') } };
  return multiFig(id, K, 'stack'); };

/* --- Deux variables quantitatives --- */
const figScatterTrend0 = figScatterTrend;
figScatterTrend = function (id, x, y, xlab, ylab, lbl) { const base = figScatterTrend0(id, x, y, xlab, ylab, lbl); if (!base) return null; const D = c => () => mkChart(id, c());
  const P = x.map((v, i) => [v, y[i]]).filter(([a, b]) => Number.isFinite(a) && Number.isFinite(b)), ux = [...new Set(P.map(p => p[0]))].sort((a, b) => a - b);
  const binned = () => { let G; if (ux.length <= 7) G = ux.map(u => ({ lab: fmt(u, 1), v: P.filter(p => p[0] === u).map(p => p[1]) })); else { const q = [0.2, 0.4, 0.6, 0.8].map(t => quantile(P.map(p => p[0]), t)); G = [0, 1, 2, 3, 4].map(k => { const lo = k ? q[k - 1] : -Infinity, hi = k < 4 ? q[k] : Infinity; const v = P.filter(p => p[0] > lo && p[0] <= hi).map(p => p[1]); return { lab: L(`Q${k + 1}`, `Q${k + 1}`), v }; }).filter(g => g.v.length > 1); }
    return meanCICfg(G.map(g => g.lab), G.map(g => g.v), ylab, ux.length <= 7 ? xlab : xlab + L(' (quintiles)', ' (quintiles)')); };
  const K = { trend: { lab: L('Nuage de points et tendance', 'Scatter plot and trend'), cap: L('nuage de points avec droite de tendance', 'scatter plot with trend line'), draw: () => base.make() },
    scatter: { lab: L('Nuage de points seul', 'Scatter plot only'), cap: L('nuage de points', 'scatter plot'), draw: () => { base.make(); const ch = charts[id]; if (ch) { ch.data.datasets.splice(1, 1); ch.update(); FIG[id].cfg.data.datasets.splice(1, 1); } } },
    binned: { lab: L('Moyennes par classe et IC 95 %', 'Means by class and 95% CI'), cap: L('moyenne de la variable par classe du facteur, avec IC 95 %', 'mean by class of the factor, with 95% CI'), draw: D(binned) } };
  return multiFig(id, K, 'trend'); };

/* --- Items Likert --- */
const figLikert0 = figLikert;
figLikert = function (id, sc) { const C = sc.cols, D = c => () => mkChart(id, c()), lev = C[0].levels || [], k = Math.max(lev.length, ...C.map(c => Math.max(...c.v.filter(Number.isFinite)))), names = C.map(c => c.name + (sc.rev.includes(c.name) ? L(' (inversé)', ' (reversed)') : ''));
  const pct = C.map(c => { const v = c.v.filter(Number.isFinite); return Array.from({ length: k }, (_, i) => 100 * v.filter(x => x === i + 1).length / v.length); }), cols = ['#a32b2b', '#d98c7a', '#c9c9c9', '#7fa7c9', '#1f4e79'];
  const stack = () => ({ type: 'bar', data: { labels: names, datasets: Array.from({ length: k }, (_, i) => ({ label: lev[i] || String(i + 1), data: pct.map(p => p[i]), backgroundColor: k === 5 ? cols[i] : PJPAL[i % PJPAL.length] })) }, options: Object.assign(baseOpts('', '%'), { indexAxis: 'y', scales: { x: { stacked: true, max: 100 }, y: { stacked: true } } }) });
  const means = () => { const c = meanCICfg(names, C.map(c => c.v.filter(Number.isFinite)), L('Score moyen (1 à ', 'Mean score (1 to ') + k + ')', ''); c.options.indexAxis = 'y'; c.data.datasets = c.data.datasets.filter(d => !d.hideLeg); c.options.scales = { x: { min: 1, max: k, title: { display: true, text: L('Score moyen', 'Mean score') } } }; return c; };
  const K = { div: { lab: L('Barres divergentes', 'Diverging bars'), cap: L('répartition des réponses par item (désaccord à gauche, accord à droite)', 'responses by item (disagreement left, agreement right)'), draw: () => figLikert0(id, sc).make() },
    stack: { lab: L('Barres empilées à 100 %', '100% stacked bars'), cap: L('répartition des réponses par item, barres empilées à 100 %', 'responses by item, 100% stacked bars'), draw: D(stack) },
    means: { lab: L('Scores moyens et IC 95 %', 'Mean scores and 95% CI'), cap: L('score moyen par item et IC 95 %', 'mean score by item and 95% CI'), draw: D(means), warn: L('Une réponse Likert est ordinale : la moyenne suppose des écarts égaux entre les modalités ; présentez aussi la répartition des réponses.', 'A Likert answer is ordinal: the mean assumes equal spacing between categories; also show the distribution of answers.') } };
  return multiFig(id, K, 'div'); };

/* --- Diagramme en forêt : effets (OR, RR) et IC 95 %, échelle logarithmique, ligne de référence à 1 --- */
function figForest(id, rows, xlab, o = {}) { const lg = o.log !== false, R = rows.filter(r => Number.isFinite(r.est)), fr = LANG === 'fr', ex = R.flatMap(r => [r.est, r.lo, r.hi]).filter(v => Number.isFinite(v) && (!lg || v > 0)), ref = lg ? 1 : 0, span = Math.max(...ex, ref) - Math.min(...ex, ref) || 1, xmin = lg ? Math.min(1, ...ex) / 1.4 : Math.min(ref, ...ex) - 0.1 * span, xmax = lg ? Math.max(1, ...ex) * 1.4 : Math.max(ref, ...ex) + 0.1 * span, mk = r => lg ? [r.est / 1.025, r.est * 1.025] : [r.est - span / 160, r.est + span / 160];
  const cfg = () => ({ type: 'bar', data: { labels: R.map(r => r.lab), datasets: [
    { label: fr ? 'IC 95 %' : '95% CI', data: R.map(r => Number.isFinite(r.lo) ? [r.lo, r.hi] : null), backgroundColor: COL.main, barThickness: 2, grouped: false, order: 1 },
    { label: fr ? 'Estimation' : 'Estimate', data: R.map(mk), backgroundColor: r => (R[r.dataIndex] && R[r.dataIndex].ref) ? '#ffffff' : (R[r.dataIndex] && R[r.dataIndex].pool) ? COL.main : COL.sec, borderColor: COL.sec, borderWidth: 1.5, borderSkipped: false, barThickness: 12, grouped: false, order: 0 }] },
    options: Object.assign(baseOpts('', xlab), { indexAxis: 'y', interaction: { mode: 'nearest', intersect: true }, plugins: { legend: { labels: { boxWidth: 14, font: { size: 11 } } }, tooltip: { callbacks: { label: c => { const r = R[c.dataIndex]; return r.ref ? L('référence', 'reference') : `${fmt(r.est, 2)} (${fmt(r.lo, 2)}–${fmt(r.hi, 2)})`; } } } },
      scales: { x: lg ? { type: 'logarithmic', min: xmin, max: xmax, title: { display: true, text: xlab }, ticks: { callback: v => [0.05, 0.1, 0.2, 0.5, 1, 2, 5, 10, 20].includes(+v.toPrecision(2)) ? fmt(v, v < 1 ? (v < 0.1 ? 2 : 1) : 0) : '' } } : { type: 'linear', min: xmin, max: xmax, title: { display: true, text: xlab } }, y: { grid: { display: false }, ticks: { font: c => ({ weight: R[c.index] && R[c.index].pool ? 'bold' : 'normal', size: 11 }) } } } }), plugins: [refLine('x', ref)] });
  return multiFig(id, { forest: { lab: L('Diagramme en forêt', 'Forest plot'), cap: L('diagramme en forêt (estimation et IC 95 %, échelle logarithmique)', 'forest plot (estimate and 95% CI, log scale)'), draw: () => mkChart(id, cfg()) } }, 'forest'); }

/* --- Évolution dans le temps --- */
function figTime(id, periods, vals, ylab, xlab) { const D = c => () => mkChart(id, c()), S = periods.map((p, i) => { const g = vals[i], d = describe(g), t = d.n > 1 ? tInv975(d.n - 1) : NaN, se = d.sd / Math.sqrt(d.n); return { p, m: d.mean, lo: d.mean - t * se, hi: d.mean + t * se, n: d.n }; }), one = S.every(s => s.n === 1);
  const line = ci => ({ type: 'line', data: { labels: S.map(s => String(s.p)), datasets: [{ label: one ? ylab : L('Moyenne', 'Mean'), data: S.map(s => s.m), borderColor: COL.main, backgroundColor: COL.main, pointRadius: 3, tension: 0 }].concat(ci && !one ? [{ label: L('IC 95 %', '95% CI'), data: S.map(s => s.hi), borderColor: 'transparent', backgroundColor: COL.lighter, pointRadius: 0, fill: '+1' }, { label: 'lo', hideLeg: true, data: S.map(s => s.lo), borderColor: 'transparent', pointRadius: 0, fill: false }] : []) }, options: Object.assign(yFree(baseOpts(ylab, xlab)), { interaction: { mode: 'index', intersect: false }, plugins: { legend: { labels: Object.assign({ boxWidth: 14 }, hideLeg) } } }) });
  const K = { line: { lab: L('Courbe', 'Line'), cap: L('courbe', 'line chart'), draw: D(() => line(false)) },
    lineci: { lab: L('Courbe et IC 95 %', 'Line and 95% CI'), cap: L('moyenne par période et IC 95 %', 'mean by period and 95% CI'), draw: D(() => line(true)) },
    bar: { lab: L('Barres', 'Bars'), cap: L('barres par période', 'bars by period'), draw: D(() => ({ type: 'bar', data: { labels: S.map(s => String(s.p)), datasets: [{ label: ylab, data: S.map(s => s.m), backgroundColor: COL.main }] }, options: baseOpts(ylab, xlab) })) } };
  return multiFig(id, K, one ? 'line' : 'lineci'); }

/* --- Pyramide des âges --- */
function figPyramid(id, age, sex, sexLev) { const A = age.map((a, i) => [a, sex[i]]).filter(([a, s]) => Number.isFinite(a) && s !== null), lo = Math.floor(Math.min(...A.map(a => a[0])) / 5) * 5, hi = Math.max(...A.map(a => a[0])), w = hi - lo > 50 ? 10 : 5, nb = Math.floor((hi - lo) / w) + 1;
  const labs = Array.from({ length: nb }, (_, k) => `${lo + k * w}–${lo + (k + 1) * w - 1}`), cnt = s => labs.map((_, k) => A.filter(a => a[1] === s && a[0] >= lo + k * w && a[0] < lo + (k + 1) * w).length), N = A.length, c0 = cnt(sexLev[0]), c1 = cnt(sexLev[1]), D = c => () => mkChart(id, c());
  const pyr = () => ({ type: 'bar', data: { labels: labs, datasets: [{ label: sexLev[0], data: c0.map(v => -100 * v / N), backgroundColor: COL.sec }, { label: sexLev[1], data: c1.map(v => 100 * v / N), backgroundColor: COL.main }] }, options: Object.assign(baseOpts(L('Âge (ans)', 'Age (years)'), '%'), { indexAxis: 'y', scales: { x: { stacked: true, ticks: { callback: v => Math.abs(v) + ' %' } }, y: { stacked: true, reverse: true, title: { display: true, text: L('Âge (ans)', 'Age (years)') } } }, plugins: { tooltip: { callbacks: { label: c => `${c.dataset.label} : ${fmt(Math.abs(c.raw), 1)} %` } } } }) });
  const grp = () => ({ type: 'bar', data: { labels: labs, datasets: [{ label: sexLev[0], data: c0, backgroundColor: COL.sec }, { label: sexLev[1], data: c1, backgroundColor: COL.main }] }, options: baseOpts(L('Effectif', 'Count'), L('Âge (ans)', 'Age (years)')) });
  return multiFig(id, { pyr: { lab: L('Pyramide des âges', 'Age pyramid'), cap: L('pyramide des âges (% de l\'effectif total)', 'age pyramid (% of total)'), draw: D(pyr) }, grp: { lab: L('Barres groupées par âge', 'Grouped bars by age'), cap: L('effectifs par classe d\'âge et sexe', 'counts by age group and sex'), draw: D(grp) } }, 'pyr'); }

/* --- Sélecteur placé sous chaque figure du rapport --- */
function addSwitchers(rep) { let n = 0; const CN = typeof capNums === 'function' ? capNums(rep) : null; rep.sections.forEach(s => s.blocks.forEach(b => { const F = b.fig; if (!F) return; n++; const num = n; if (!F.alts || Object.keys(F.alts).length < 2) return; const el = $(F.id), box = el && el.closest('.chart'); if (!box || box.nextElementSibling && box.nextElementSibling.classList.contains('figsw')) return;
  const w = document.createElement('div'); w.className = 'row noprint figsw'; w.style.cssText = 'gap:8px;margin:4px 0 0;font-size:.82rem';
  w.innerHTML = `<label>${L('Forme du graphique', 'Chart type')} <select>${Object.entries(F.alts).map(([k, v]) => `<option value="${k}"${k === F.cur() ? ' selected' : ''}>${v.lab}${k === F.def ? L(' (recommandée)', ' (recommended)') : ''}</option>`).join('')}</select></label><span class="cap" style="margin:0"></span>`;
  box.after(w); const sel = w.querySelector('select'), note = w.querySelector('span'), cap = w.nextElementSibling;
  const upd = () => { const k = F.alts[F.cur()]; note.textContent = k.warn || ''; note.style.color = k.warn ? 'var(--warn)' : ''; if (cap && cap.classList.contains('fcap')) cap.innerHTML = `<b>Figure ${CN && CN.F[num - 1] ? CN.F[num - 1].lab : (rep._f0 || 1) - 1 + num}${typeof capSep === 'function' ? capSep(rep) : '.'}</b> ${F.caption}`; };
  sel.onchange = () => { FIGCHOICE[F.id] = sel.value; F.make(); upd(); }; upd(); })); }
