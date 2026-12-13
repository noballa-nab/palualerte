/* ===================== Cartographie SVG commune aux niveaux 2 et 3 ===================== */
const PAL = ['#eff3ff', '#bdd7e7', '#6baed6', '#3182bd', '#08519c']; // ColorBrewer Blues, adaptée aux daltoniens
function svgMap(features, valueOf, labelOf, opts = {}) {
  let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
  features.forEach(f => f.p.forEach(r => r.forEach(([x, y]) => { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); })));
  const k = Math.cos((y0 + y1) / 2 * Math.PI / 180), W = 640, sc = W / ((x1 - x0) * k), H = Math.round((y1 - y0) * sc) + 4;
  const P = ([x, y]) => ((x - x0) * k * sc).toFixed(1) + ',' + ((y1 - y) * sc + 2).toFixed(1);
  const vals = features.map(valueOf).filter(Number.isFinite);
  const br = opts.breaks || (vals.length >= 5 ? [0.2, 0.4, 0.6, 0.8].map(q => quantile(vals, q)) : [quantile(vals, .5)]);
  const cls = v => { if (!Number.isFinite(v)) return null; let i = 0; while (i < br.length && v > br[i]) i++; return i; };
  const pal = br.length === 4 ? PAL : [PAL[1], PAL[3]];
  let s = `<svg class="map" viewBox="0 0 ${W} ${H}" role="img" aria-label="${opts.title || ''}">`;
  features.forEach(f => { const v = valueOf(f), c = cls(v), d = f.p.map(r => 'M' + r.map(P).join('L') + 'Z').join('');
    s += `<path d="${d}" fill="${c === null ? '#e3e3e3' : pal[c]}" stroke="#fff" stroke-width=".7"><title>${labelOf(f)} : ${Number.isFinite(v) ? fmt(v, opts.dec ?? 1) : t('missing')}</title></path>`; });
  s += '</svg>';
  const edges = [vals.length ? Math.min(...vals) : NaN, ...br, vals.length ? Math.max(...vals) : NaN];
  let lg = '<div class="legend">';
  pal.forEach((c, i) => { lg += `<div><i style="background:${c}"></i>${fmt(edges[i], opts.dec ?? 1)} – ${fmt(edges[i + 1], opts.dec ?? 1)}</div>`; });
  lg += `<div><i style="background:#e3e3e3"></i>${t('missing')}</div>${opts.source ? '<p class="cap">' + opts.source + '</p>' : ''}</div>`;
  return `<div class="mapwrap">${s}${lg}</div>`;
}
const centroid = f => { let sx = 0, sy = 0, n = 0; f.p.forEach(r => r.forEach(([x, y]) => { sx += x; sy += y; n++; })); return [sx / n, sy / n]; };
/* Indice de Moran avec k plus proches voisins et test par permutation */
function moran(pts, vals, kNN = 4, nperm = 999, r = rngSeed(7)) {
  const n = vals.length; if (n < 8) return null; const W = pts.map((p, i) => pts.map((q, j) => [j, i === j ? Infinity : Math.hypot(p[0] - q[0], p[1] - q[1])]).sort((a, b) => a[1] - b[1]).slice(0, kNN).map(a => a[0]));
  const I = v => { const m = mean(v), z = v.map(x => x - m), s2 = z.reduce((s, x) => s + x * x, 0); let num = 0; for (let i = 0; i < n; i++) for (const j of W[i]) num += z[i] * z[j] / kNN; return num / s2; };
  const I0 = I(vals); let ge = 0; const v = [...vals];
  for (let p = 0; p < nperm; p++) { for (let i = n - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [v[i], v[j]] = [v[j], v[i]]; } if (I(v) >= I0) ge++; }
  return { I: I0, E: -1 / (n - 1), p: (ge + 1) / (nperm + 1) };
}
// Quantile de Poisson approché (Wilson et Hilferty), utilisé pour les limites de l'entonnoir
const poisQ = (E, z) => Math.max(0, E * Math.pow(1 - 1 / (9 * E) + z / (3 * Math.sqrt(E)), 3));

/* ===================== NIVEAU 2 : PAYS ===================== */
let PY = null;
const ALIAS_GIN = { kaloum: 'Conakry', dixinn: 'Conakry', matam: 'Conakry', ratoma: 'Conakry', matoto: 'Conakry', conakry: 'Conakry', nzerekore: 'Nzerekore', zerekore: 'Nzerekore' };
function matchGin(name) { const k = norm(name); if (ALIAS_GIN[k]) return ALIAS_GIN[k]; const g = GEO_GIN.find(f => norm(f.n) === k); return g ? g.n : null; }

function analysePays() {
  const st = $('pStatus'); st.className = 'status';
  try {
    const { head, rows } = readTable($('pCsv').value);
    const c = { d: findCol(head, ['district', 'prefecture', 'districtsanitaire', 'ds', 'zone', 'nom']), y: findCol(head, ['annee', 'year', 'an']), m: findCol(head, ['mois', 'month', 'date', 'periode']),
      cas: findCol(head, ['cas', 'cases', 'casconfirmes', 'confirmes']), pop: findCol(head, ['population', 'pop']), tests: findCol(head, ['tests', 'testsrealises']) };
    if (c.d < 0) throw new Error(t('errCols') + 'district'); if (c.cas < 0) throw new Error(t('errCols') + 'cas'); if (c.pop < 0) throw new Error(t('errCols') + 'population');
    if (c.y < 0 && c.m < 0) throw new Error(t('errCols') + 'annee');
    const agg = {}, unmatched = new Set(), popAcc = {};
    rows.forEach((r, i) => { const nm = r[c.d]; if (!nm) return; const y = c.y >= 0 ? parseInt(r[c.y]) : parseInt((r[c.m].match(/\d{4}/) || [])[0]);
      const cas = numv(r[c.cas]), pop = numv(r[c.pop]); if (!Number.isFinite(y) || !Number.isFinite(cas) || !Number.isFinite(pop)) throw new Error(t('errNum') + (i + 2));
      const g = matchGin(nm); if (!g) unmatched.add(nm); const key = (g || nm) + '|' + y;
      if (!agg[key]) agg[key] = { d: g || nm, onMap: !!g, y, cas: 0, tests: 0, popSet: {} };
      agg[key].cas += cas; if (c.tests >= 0) agg[key].tests += numv(r[c.tests]) || 0;
      agg[key].popSet[nm] = Math.max(agg[key].popSet[nm] || 0, pop); // en données mensuelles, la population d'une unité n'est comptée qu'une fois
    });
    const recs = Object.values(agg).map(a => ({ ...a, pop: Object.values(a.popSet).reduce((s, v) => s + v, 0) }));
    const years = [...new Set(recs.map(a => a.y))].sort();
    PY = { recs, years, unmatched: [...unmatched], hasTests: c.tests >= 0 };
    st.textContent = (LANG === 'fr' ? `${new Set(recs.map(a => a.d)).size} districts, années ${years[0]} à ${years[years.length - 1]}.` : `${new Set(recs.map(a => a.d)).size} districts, years ${years[0]} to ${years[years.length - 1]}.`);
    renderPays();
  } catch (e) { st.className = 'status err'; st.textContent = e.message; $('pOut').innerHTML = ''; }
}
function sirTable(year) {
  const R = PY.recs.filter(a => a.y === year), O = R.reduce((s, a) => s + a.cas, 0), N = R.reduce((s, a) => s + a.pop, 0), m = O / N;
  const rates = R.map(a => a.cas / a.pop), pbar = N / R.length;
  let s2 = R.reduce((s, a, i) => s + a.pop * (rates[i] - m) ** 2, 0) / N - m / pbar; if (s2 < 0) s2 = 0; // estimateur des moments de Marshall (1991)
  return R.map((a, i) => { const E = a.pop * m, w = s2 / (s2 + m / a.pop), [lo, hi] = byar(a.cas);
    return { ...a, inc: 1000 * rates[i], E, sir: a.cas / E, lo: lo / E, hi: hi / E, sirS: (w * rates[i] + (1 - w) * m) / m }; }).sort((a, b) => b.sir - a.sir);
}
function renderPays() {
  if (!PY) return; const yr = +($('pYearSel') ? $('pYearSel').value : PY.years[PY.years.length - 1]) || PY.years[PY.years.length - 1];
  const ind = $('pIndSel') ? $('pIndSel').value : 'sirS', S = sirTable(yr), byD = {}; S.forEach(a => byD[a.d] = a);
  const val = f => { const a = byD[f.n]; return a ? a[ind] : NaN; };
  const onMap = S.filter(a => a.onMap), feats = onMap.map(a => GEO_GIN.find(g => g.n === a.d)), mor = moran(feats.map(centroid), onMap.map(a => a.sirS));
  const dists = [...new Set(PY.recs.map(a => a.d))].sort();
  let h = `<section><h2>${t('pMapTitle')} ${yr}</h2><div class="row noprint">
    <label>${t('pYear')} <select id="pYearSel">${PY.years.map(y => `<option${y === yr ? ' selected' : ''}>${y}</option>`).join('')}</select></label>
    <label>${t('pInd')} <select id="pIndSel">${[['inc', t('indInc')], ['sir', t('indRSI')], ['sirS', t('indRSIL')]].map(([k, l]) => `<option value="${k}"${k === ind ? ' selected' : ''}>${l}</option>`).join('')}</select></label></div>
    ${svgMap(GEO_GIN, val, f => f.n, { dec: ind === 'inc' ? 1 : 2, title: t('pMapTitle'), source: (LANG === 'fr' ? 'Limites administratives : geoBoundaries, GIN ADM2 (WFP/OCHA, 2017), CC BY 3.0 IGO. Classes : quintiles.' : 'Administrative boundaries: geoBoundaries, GIN ADM2 (WFP/OCHA, 2017), CC BY 3.0 IGO. Classes: quintiles.') })}
    <h3>${t('pMoran')}</h3><p>${mor ? t('moranTxt', { I: fmt(mor.I, 3), E: fmt(mor.E, 3), p: fmt(mor.p, 3) }) : '–'}</p>
    <p class="cap">${LANG === 'fr' ? 'Calculé sur le RSI lissé. Un I positif et significatif indique que les districts voisins ont des niveaux de risque proches (agrégats spatiaux) ; il oriente les interventions vers des zones plutôt que des districts isolés.' : 'Computed on the smoothed SIR. A positive significant I means that neighbouring districts have similar risk levels (spatial clusters); it points interventions towards areas rather than isolated districts.'}</p>
    ${PY.unmatched.length ? `<div class="note"><b>${t('unmatched')}</b> : ${PY.unmatched.join(', ')}</div>` : ''}</section>`;
  h += `<section><h2>${t('pFunnel')} (${yr})</h2><div class="chart"><canvas id="cFunnel"></canvas></div><p class="cap">${t('pFunnelCap')} <span id="phiTxt"></span></p></section>`;
  h += `<section><h2>${t('pRank')} (${yr})</h2>${forest(S)}<p class="cap">${LANG === 'fr' ? 'RSI = cas observés / cas attendus si chaque district avait l\'incidence nationale de l\'année. Intervalles exacts approchés par la méthode de Byar. Le RSI lissé (losange) rapproche de 1 les districts peu peuplés, dont le RSI brut est instable. Ces intervalles supposent une variation poissonnienne : avec de grands effectifs ils sont très étroits, et c\'est le graphique en entonnoir ajusté qui indique les écarts réellement inhabituels.' : 'SIR = observed cases / cases expected if each district had the national incidence of the year. Intervals by Byar\'s approximation. The smoothed SIR (diamond) pulls sparsely populated districts towards 1, where the crude SIR is unstable. These intervals assume Poisson variation: with large counts they are very narrow, and the adjusted funnel plot shows which departures are truly unusual.'}</p></section>`;
  h += `<section><h2>${LANG === 'fr' ? 'Évolution de l\'incidence' : 'Incidence trend'}</h2><div class="row noprint"><label>${t('thDist')} <select id="pDistSel">${dists.map(d => `<option>${d}</option>`).join('')}</select></label></div><div class="chart sm"><canvas id="cPTrend"></canvas></div></section>`;
  h += `<section><h2>${t('pTable')} (${yr})</h2><div class="tw"><table><thead><tr><th>${t('thDist')}</th><th>${t('thCas')}</th><th>${t('thPop')}</th><th>${t('thInc')}</th><th>${t('thE')}</th><th>${t('thRSI')}</th><th>${t('thIC')}</th><th>${t('thRSIL')}</th></tr></thead><tbody>
    ${S.map(a => `<tr><td>${a.d}</td><td>${fmt(a.cas)}</td><td>${fmt(a.pop)}</td><td>${fmt(a.inc, 1)}</td><td>${fmt(a.E)}</td><td>${fmt(a.sir, 2)}</td><td>${fmt(a.lo, 2)} – ${fmt(a.hi, 2)}</td><td>${fmt(a.sirS, 2)}</td></tr>`).join('')}</tbody></table></div>
    <div class="row noprint" style="margin-top:8px"><button class="b" id="pDl">${LANG === 'fr' ? 'Télécharger le tableau (CSV)' : 'Download the table (CSV)'}</button></div></section>`;
  $('pOut').innerHTML = h;
  $('pYearSel').onchange = renderPays; $('pIndSel').onchange = renderPays;
  const Emax = Math.max(...S.map(a => a.E)) * 1.05, Emin = Math.max(1, Math.min(...S.map(a => a.E)) * 0.9), xs = Array.from({ length: 80 }, (_, i) => Emin * Math.pow(Emax / Emin, i / 79));
  // surdispersion multiplicative estimée sur les scores z winsorisés à 10 % (Spiegelhalter, 2005)
  const zs = S.map(a => (a.sir - 1) * Math.sqrt(a.E)).sort((u, v) => u - v), q1 = quantile(zs, .1), q9 = quantile(zs, .9), phi = Math.max(1, mean(zs.map(z => Math.min(Math.max(z, q1), q9) ** 2)));
  const lim = z => xs.map(E => ({ x: E, y: phi > 1 ? Math.max(0, 1 + z * Math.sqrt(phi / E)) : poisQ(E, z) / E }));
  $('phiTxt').textContent = phi > 1 ? (LANG === 'fr' ? `Les données sont surdispersées (φ = ${fmt(phi, 1)}) : les limites sont élargies d'un facteur √φ, comme le recommande Spiegelhalter (2005). Sans cet ajustement, presque tous les districts sortiraient des limites dès que les effectifs sont grands.` : `The data are overdispersed (φ = ${fmt(phi, 1)}): limits are widened by a factor √φ, as recommended by Spiegelhalter (2005). Without this adjustment, almost every district would fall outside the limits whenever counts are large.`) : '';
  mkChart('cFunnel', { type: 'scatter', data: { datasets: [
    { label: t('thDist'), data: S.map(a => ({ x: a.E, y: a.sir, d: a.d })), backgroundColor: COL.main, pointRadius: 4 },
    { label: '95 %', data: lim(1.96), showLine: true, borderColor: COL.sec, borderDash: [5, 4], pointRadius: 0, borderWidth: 1.2 }, { label: '', data: lim(-1.96), showLine: true, borderColor: COL.sec, borderDash: [5, 4], pointRadius: 0, borderWidth: 1.2 },
    { label: '99,8 %', data: lim(3.09), showLine: true, borderColor: COL.bad, pointRadius: 0, borderWidth: 1.2 }, { label: '', data: lim(-3.09), showLine: true, borderColor: COL.bad, pointRadius: 0, borderWidth: 1.2 },
    { label: '', data: [{ x: Emin, y: 1 }, { x: Emax, y: 1 }], showLine: true, borderColor: COL.grey, pointRadius: 0, borderWidth: 1 }] },
    options: { responsive: true, maintainAspectRatio: false, animation: false, plugins: { legend: { labels: { filter: it => it.text !== '', boxWidth: 14 } }, tooltip: { callbacks: { label: c => c.raw.d ? `${c.raw.d} : RSI ${fmt(c.raw.y, 2)}` : '' } } },
      scales: { x: { type: 'logarithmic', title: { display: true, text: LANG === 'fr' ? 'Cas attendus (échelle logarithmique)' : 'Expected cases (log scale)' } }, y: { title: { display: true, text: 'RSI / SIR' } } } } });
  const trend = () => { const d = $('pDistSel').value, ys = PY.years;
    const nat = ys.map(y => { const R = PY.recs.filter(a => a.y === y); return 1000 * R.reduce((s, a) => s + a.cas, 0) / R.reduce((s, a) => s + a.pop, 0); });
    const dv = ys.map(y => { const a = PY.recs.find(q => q.y === y && q.d === d); return a ? 1000 * a.cas / a.pop : null; });
    mkChart('cPTrend', { type: 'line', data: { labels: ys, datasets: [{ label: d, data: dv, borderColor: COL.main, borderWidth: 2 }, { label: LANG === 'fr' ? 'Ensemble du pays' : 'Whole country', data: nat, borderColor: COL.grey, borderDash: [5, 4] }] }, options: baseOpts(t('indInc')) }); };
  $('pDistSel').onchange = trend; trend();
  $('pDl').onclick = () => download('paluAlerte_RSI_' + yr + '.csv', 'district;annee;cas;population;incidence_1000;attendus;rsi;ic95_inf;ic95_sup;rsi_lisse\n' + S.map(a => [a.d, yr, a.cas, a.pop, a.inc.toFixed(2), a.E.toFixed(1), a.sir.toFixed(3), a.lo.toFixed(3), a.hi.toFixed(3), a.sirS.toFixed(3)].join(';').replace(/\./g, ',')).join('\n'));
}
function forest(S) { // graphique en forêt des RSI
  const W = 640, rowH = 16, top = 22, H = top + S.length * rowH + 26, L = 130, R = 20, xmax = Math.min(6, Math.max(2, ...S.map(a => a.hi))), sx = v => L + (W - L - R) * Math.log(Math.max(v, 0.05) / 0.1) / Math.log(xmax / 0.1);
  let s = `<svg viewBox="0 0 ${W} ${H}" style="width:100%;max-width:${W}px;font:11px sans-serif">`;
  [0.25, 0.5, 1, 2, 4].filter(v => v <= xmax).forEach(v => s += `<line x1="${sx(v)}" x2="${sx(v)}" y1="${top - 6}" y2="${H - 20}" stroke="${v === 1 ? '#555' : '#ddd'}" ${v === 1 ? '' : 'stroke-dasharray="3 3"'}/><text x="${sx(v)}" y="${H - 6}" text-anchor="middle" fill="#555">${fmt(v, v < 1 ? 2 : 0)}</text>`);
  S.forEach((a, i) => { const y = top + i * rowH + rowH / 2, out = a.lo > 1 ? COL.bad : a.hi < 1 ? COL.ok : COL.main;
    s += `<text x="${L - 6}" y="${y + 4}" text-anchor="end" fill="#222">${a.d}</text><line x1="${sx(a.lo)}" x2="${sx(Math.min(a.hi, xmax))}" y1="${y}" y2="${y}" stroke="${out}" stroke-width="1.5"/><circle cx="${sx(a.sir)}" cy="${y}" r="3.5" fill="${out}"><title>${a.d} : ${fmt(a.sir, 2)} (${fmt(a.lo, 2)}–${fmt(a.hi, 2)})</title></circle><path d="M${sx(a.sirS)},${y - 4}l4,4l-4,4l-4,-4z" fill="none" stroke="#444"/>`; });
  return s + `<text x="${L}" y="12" fill="#555">${LANG === 'fr' ? 'Rouge : RSI significativement > 1 ; vert : < 1 ; échelle logarithmique' : 'Red: SIR significantly > 1; green: < 1; log scale'}</text></svg>`;
}
function demoPays() { // valeurs fictives, structure spatiale imposée pour l'illustration
  const r = rngSeed(11), out = ['district;annee;cas;population;tests'], hi = ['Nzerekore', 'Macenta', 'Gueckedou', 'Lola', 'Yomou', 'Beyla', 'Kissidougou', 'Kerouane', 'Kankan', 'Siguiri', 'Mandiana'], lo = ['Conakry', 'Labe', 'Pita', 'Dalaba', 'Mamou', 'Lelouma', 'Mali', 'Koubia', 'Tougue'];
  GEO_GIN.forEach(g => { const pop0 = g.n === 'Conakry' ? 2.0e6 : 1.6e5 + 4e5 * r(), base = hi.includes(g.n) ? 260 : lo.includes(g.n) ? 70 : 150, u = Math.exp(0.25 * randn(r));
    for (let y = 2019; y <= 2024; y++) { const pop = Math.round(pop0 * Math.pow(1.025, y - 2019)), inc = base * u * Math.exp(0.08 * randn(r)), cas = rpois(pop * inc / 1000, r); out.push([g.n, y, cas, pop, Math.round(cas / (0.45 + 0.1 * r()))].join(';')); } });
  return out.join('\n');
}
const tplPays = () => 'district;annee;cas;population;tests\n' + GEO_GIN.map(g => g.n + ';2024;;;').join('\n');
