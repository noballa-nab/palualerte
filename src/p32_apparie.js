/* ---------- PaluAlerte 4.4 : rapport académique, étape B3a : données appariées et concordance ----------
   Cahier des charges § 5.8 (avant-après) et § 5.9 (concordance de deux sources) ; avenant n° 1, § 2.4 (ICC et Bland-Altman).
   - Paires en format large : deux colonnes ; appariement proposé d'après les noms (« _avant/_apres », « pre/post », « _1/_2 »),
     confirmé par l'utilisateur ; paires ajoutées à la main. Format long : identifiant + colonne du temps (deux valeurs) + mesure.
   - Avant-après : McNemar (exact si moins de 25 paires discordantes) ou Stuart-Maxwell (plus de deux modalités) ; t apparié ou
     rangs signés de Wilcoxon (même règle que l'analyse bivariée, appliquée aux différences) ; barres empilées à 100 %.
   - Concordance : Kappa de Cohen (pondéré quadratique pour une échelle ordonnée), % d'accord, PABAK, Landis et Koch, paradoxe du Kappa ;
     ICC(A,1) (et ICC(C,1) en option), Koo et Li ; Bland-Altman (biais, limites d'agrément, leurs IC, biais proportionnel) et sa figure.
   Calculs : mcnemarTest, stuartMaxwell, pairedT, wilcoxonSigned, cohenKappa, iccTwoWay, blandAltman (p3b_stats2.js), vérifiés contre R. */

Object.assign(REFKEY, { mcnemar: 'McNemar Q', stuart: 'Stuart A', maxwell: 'Maxwell AE', wilcoxon: 'Wilcoxon F', kappa: 'Cohen J. A coefficient', wkappa: 'Cohen J. Weighted',
  fleiss69: 'Fleiss JL, Cohen J, Everitt', landis: 'Landis JR', byrt: 'Byrt T', feinstein: 'Feinstein AR, Cicchetti', mcgraw: 'McGraw KO', koo: 'Koo TK',
  bland86: 'Bland JM, Altman DG. Statistical methods', bland99: 'Bland JM, Altman DG. Measuring' });
const aPr = () => { const P = ACAD.pairs = ACAD.pairs || {}; P.on = P.on || {}; P.man = P.man || []; P.lg = P.lg || {}; P.lg.m = P.lg.m || {}; return P; };
const prRaw = s => String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim();
const prFirst = lv => lv.find(l => /^(avant|pre|before|baseline|debut|initial|t?0|t?1|v1|j0|m0)\b/.test(prRaw(l))) || lv[0];
const PR_FAM = [{ a: 'avant', b: 'apres', t: 'evol', ta: () => L('avant', 'before'), tb: () => L('après', 'after') }, { a: 'pre', b: 'post', t: 'evol', ta: () => L('pré', 'pre'), tb: () => L('post', 'post') }, { a: '1', b: '2', t: 'conc' }];
const prTypes = () => [['evol', L('avant-après (évolution)', 'before-after (change)')], ['conc', L('concordance (accord entre deux sources)', 'agreement between two sources')]];

/* ===== Paires proposées d'après les noms des colonnes (format large) ===== */
function acadPairDetect(cols) { const out = [], byName = new Map(cols.map(c => [prRaw(c.name), c])), seen = new Set();
  const add = (cA, cB, stem, f) => { const k = norm(cA.key) + '__' + norm(cB.key); if (cB && cB !== cA && !seen.has(k) && B_NUM(cA) === B_NUM(cB)) { seen.add(k); out.push({ key: k, cA, cB, stem, fam: f, t: f.t }); } };
  cols.forEach(cA => { const n = prRaw(cA.name);
    PR_FAM.forEach(f => { let m = n.match(new RegExp(`^(.+?)([_\\-. ])${f.a}$`)); if (m) { const cB = byName.get(m[1] + m[2] + f.b); if (cB) add(cA, cB, cA.name.slice(0, m[1].length), f); }
      if (f.t === 'evol') { m = n.match(new RegExp(`^${f.a}([_\\-. ])(.+)$`)); if (m) { const cB = byName.get(f.b + m[1] + m[2]); if (cB) add(cA, cB, cA.name.slice(f.a.length + 1), f); } } }); });
  return out; }
// Format long proposé : un identifiant présent deux fois pour la plupart des valeurs, et une colonne du temps à deux valeurs
const prCnt = c => { const m = new Map(); c.raw.forEach(v => { if (aFilled(v)) { const k = String(v).trim(); m.set(k, (m.get(k) || 0) + 1); } }); return m; };
function acadLongGuess(cols) { const rep = c => { const m = prCnt(c); return m.size >= 5 && [...m.values()].filter(v => v === 2).length >= 0.8 * m.size; };
  const idC = cols.find(c => rep(c) && /^(id|ident|code|num|n )/.test(prRaw(c.name))) || cols.find(rep); if (!idC) return null;
  const tC = cols.find(c => c !== idC && prCnt(c).size === 2 && /(temps|time|periode|moment|visite|phase|vague|passage|round|wave)/.test(prRaw(c.name))) || cols.find(c => c !== idC && prCnt(c).size === 2 && !B_NUM(c));
  return tC ? { id: idC, t: tC } : null; }

/* ===== Paires retenues : valeurs des deux mesures sur les observations complètes ===== */
function acadPairList(cols) { const P = aPr(), out = [], byK = k => cols.find(c => norm(c.key) === k), det = acadPairDetect(cols);
  const ok = (c, v) => B_NUM(c) ? Number.isFinite(numv(v)) : aFilled(v), val = (c, v) => B_NUM(c) ? numv(v) : String(v).trim();
  const wide = (cA, cB, t, stem, f, key) => { const ii = cA.raw.map((_, i) => i).filter(i => ok(cA, cA.raw[i]) && ok(cB, cB.raw[i]));
    out.push({ key, type: t, num: B_NUM(cA), cA, cB, la: acadLab(cA), lb: acadLab(cB), stem, ta: f && f.ta ? f.ta() : acadLab(cA), tb: f && f.tb ? f.tb() : acadLab(cB), a: ii.map(i => val(cA, cA.raw[i])), b: ii.map(i => val(cB, cB.raw[i])), nMiss: cA.raw.length - ii.length, src: 'large' }); };
  det.forEach(d => { if (P.on[d.key]) wide(d.cA, d.cB, P.on[d.key], d.stem, d.fam, d.key); });
  P.man.forEach(([ka, kb, t]) => { const a = byK(ka), b = byK(kb); if (a && b && a !== b && B_NUM(a) === B_NUM(b) && !out.some(p => p.cA === a && p.cB === b)) wide(a, b, t, null, null, 'm__' + ka + '__' + kb); });
  const g = P.lg, idC = g.id && byK(g.id), tC = g.t && byK(g.t);
  if (idC && tC && idC !== tC) { const lv = acadLevels(tC), t0 = g.first && lv.includes(g.first) ? g.first : prFirst(lv), t1 = lv.find(l => l !== t0);
    if (t1 !== undefined) Object.entries(g.m).forEach(([mk, t]) => { const mC = byK(mk); if (!mC || !t || mC === idC || mC === tC) return; const M = new Map(); let dup = 0;
      mC.raw.forEach((v, i) => { const id = String(idC.raw[i]).trim(), tt = String(tC.raw[i]).trim(); if (!aFilled(idC.raw[i]) || (tt !== t0 && tt !== t1)) return; const e = M.get(id) || {}, s = tt === t0 ? 'a' : 'b';
        if (s in e) { dup++; return; } e[s] = v; M.set(id, e); });
      const E = [...M.values()].filter(e => ok(mC, e.a) && ok(mC, e.b)), ta = acadVal(tC, t0), tb = acadVal(tC, t1);
      out.push({ key: 'l__' + mk, type: t, num: B_NUM(mC), cA: mC, cB: mC, la: `${acadLab(mC)} (${ta})`, lb: `${acadLab(mC)} (${tb})`, stem: acadLab(mC), ta, tb, t0, t1, a: E.map(e => val(mC, e.a)), b: E.map(e => val(mC, e.b)), nMiss: M.size - E.length, dup, idName: idC.name, tName: tC.name, src: 'long' }); }); }
  return out; }

/* ===== Phrases et points ===== */
const prQ = s => aQ(esc(s)), prSig = p => p < 0.05;
const prLK = k => k < 0 ? L('inférieur à celui attendu par le hasard', 'worse than chance') : k <= 0.20 ? L('très faible', 'slight') : k <= 0.40 ? L('faible', 'fair') : k <= 0.60 ? L('modéré', 'moderate') : k <= 0.80 ? L('important', 'substantial') : L('presque parfait', 'almost perfect');
const prKL = (r, fem) => r < 0.50 ? L(fem ? 'faible' : 'faible', 'poor') : r < 0.75 ? L(fem ? 'modérée' : 'modéré', 'moderate') : r < 0.90 ? L(fem ? 'bonne' : 'bon', 'good') : L(fem ? 'excellente' : 'excellent', 'excellent');
const prTitle = p => p.type === 'conc' ? L(`Concordance entre ${prQ(p.la)} et ${prQ(p.lb)}`, `Agreement between ${prQ(p.la)} and ${prQ(p.lb)}`)
  : p.stem ? L(`${prQ(p.stem)} : ${esc(p.ta)} et ${esc(p.tb)} (mesures appariées)`, `${prQ(p.stem)}: ${esc(p.ta)} and ${esc(p.tb)} (paired measurements)`) : L(`${prQ(p.la)} et ${prQ(p.lb)} (mesures appariées)`, `${prQ(p.la)} and ${prQ(p.lb)} (paired measurements)`);
const prLevels = p => acadLevels({ key: 'pair_' + p.key, name: p.stem || p.la, type: p.cA.type, raw: p.a.concat(p.b) });
const prXtab = (p, lv) => lv.map(x => lv.map(y => p.a.filter((v, i) => v === x && p.b[i] === y).length));
const PR_PAL = ['#1f4e79', '#6b9bc3', '#c9d9e8', '#d9a273', '#7a3e0f', '#8a9497', '#2e6b3f', '#a32b2b'];
function prStackFig(id, p, lv, pa, pb, ordinal) { const pal = ordinal ? lv.map((_, k) => `rgba(31,78,121,${(0.2 + 0.8 * k / Math.max(1, lv.length - 1)).toFixed(2)})`) : PR_PAL;
  mkChart(id, { type: 'bar', data: { labels: [p.ta, p.tb], datasets: lv.map((l, k) => ({ label: acadVal(p.cA, l), data: [100 * pa[k], 100 * pb[k]], backgroundColor: pal[k % pal.length], borderColor: '#fff', borderWidth: 1 })) },
    options: Object.assign(baseOpts('%', ''), { indexAxis: 'y', plugins: { legend: { position: 'bottom', labels: { boxWidth: 12, font: { size: 11 } } }, tooltip: { callbacks: { label: c => `${c.dataset.label} : ${bF(c.raw, 1)} %` } } },
      scales: { x: { stacked: true, min: 0, max: 100, title: { display: true, text: '%' } }, y: { stacked: true } } }) }, { caption: p.stem || p.la }); }
function prBAFig(id, p, ba, dk) { const xs = ba.m, x0 = Math.min(...xs), x1 = Math.max(...xs), hl = (y, lab, dash, col) => ({ type: 'line', label: lab, data: [{ x: x0, y }, { x: x1, y }], borderColor: col, borderDash: dash, borderWidth: 1.5, pointRadius: 0, fill: false });
  mkChart(id, { type: 'scatter', data: { datasets: [{ label: L('Paires', 'Pairs'), data: xs.map((x, i) => ({ x, y: ba.d[i] })), pointRadius: 2.5, backgroundColor: 'rgba(31,78,121,.45)' },
    hl(ba.bias, L('Biais moyen', 'Mean bias'), [], COL.sec), hl(ba.lo, L('Limites d\'agrément', 'Limits of agreement'), [6, 4], COL.bad), hl(ba.hi, L('Limites d\'agrément', 'Limits of agreement'), [6, 4], COL.bad), hl(0, '0', [2, 3], COL.grey)] },
    options: Object.assign(baseOpts(L(`Différence (${p.la} − ${p.lb})`, `Difference (${p.la} − ${p.lb})`), L('Moyenne des deux mesures', 'Mean of the two measurements')), { plugins: { legend: { position: 'bottom', labels: { filter: (it, d) => it.datasetIndex !== 3 && it.text !== '0' } } },
      scales: { x: { type: 'linear', title: { display: true, text: L('Moyenne des deux mesures', 'Mean of the two measurements') }, ticks: { callback: acadTick } }, y: { title: { display: true, text: L(`Différence (${p.la} − ${p.lb})`, `Difference (${p.la} − ${p.lb})`) }, ticks: { callback: acadTick } } } }) }, { caption: 'Bland-Altman' }); }

// Avant-après, variable qualitative : McNemar (deux modalités) ou Stuart-Maxwell
function prQualEvol(p, i) { const lv = prLevels(p), k = lv.length, n = p.a.length, sc = aSemi(), tab = prXtab(p, lv), pa = tab.map(r => r.reduce((s, v) => s + v, 0) / n), pb = lv.map((_, j) => tab.reduce((s, r) => s + r[j], 0) / n), V = l => prQ(acadVal(p.cA, l)), nm = prQ(p.stem || p.la);
  const res = [], prud = [], procs = [], refs = []; let why, pv;
  if (k === 2) { const m = mcnemarTest(tab), st = m.exact ? `${L('test exact de McNemar', 'exact McNemar test')}${sc}${aP(m.p)}` : `${L('test de McNemar', 'McNemar test')} : χ²(1) = ${bF(m.stat, 2)}${sc}${aP(m.p)}`.replace(' : ', aFr() ? ' : ' : ': ');
    res.push(L(`La proportion de ${V(lv[1])} pour ${nm} ${prSig(m.p) ? `est passée de ${aPc(pa[1])} (${esc(p.ta)}) à ${aPc(pb[1])} (${esc(p.tb)})` : `n'a pas changé de façon significative entre ${esc(p.ta)} (${aPc(pa[1])}) et ${esc(p.tb)} (${aPc(pb[1])})`}, sur ${fmt(n, 0)} paires (${st}).`,
      `The proportion of ${V(lv[1])} for ${nm} ${prSig(m.p) ? `changed from ${aPc(pa[1])} (${esc(p.ta)}) to ${aPc(pb[1])} (${esc(p.tb)})` : `did not change significantly between ${esc(p.ta)} (${aPc(pa[1])}) and ${esc(p.tb)} (${aPc(pb[1])})`}, over ${fmt(n, 0)} pairs (${st}).`));
    res.push(L(`${fmt(m.b, 0)} paire${m.b > 1 ? 's sont passées' : ' est passée'} de ${V(lv[0])} à ${V(lv[1])} et ${fmt(m.c, 0)} de ${V(lv[1])} à ${V(lv[0])}.`, `${fmt(m.b, 0)} pair${m.b > 1 ? 's' : ''} changed from ${V(lv[0])} to ${V(lv[1])} and ${fmt(m.c, 0)} from ${V(lv[1])} to ${V(lv[0])}.`));
    why = L(`Test de McNemar, car les deux mesures portent sur les mêmes personnes (données appariées) : seules les ${fmt(m.m, 0)} paires discordantes comptent${m.exact ? ' ; test exact (loi binomiale), car moins de 25 paires étaient discordantes' : ''}.`, `McNemar test, because both measurements concern the same people (paired data): only the ${fmt(m.m, 0)} discordant pairs count${m.exact ? '; exact test (binomial distribution), because fewer than 25 pairs were discordant' : ''}.`);
    procs.push('mcnemar'); refs.push('mcnemar'); pv = m.p; }
  else { const s = stuartMaxwell(tab), j = pa.reduce((b, _, q) => Math.abs(pb[q] - pa[q]) > Math.abs(pb[b] - pa[b]) ? q : b, 0), st = `${L('test de Stuart-Maxwell', 'Stuart-Maxwell test')} : χ²(${s.df}) = ${bF(s.stat, 2)}${sc}${aP(s.p)}`.replace(' : ', aFr() ? ' : ' : ': ');
    res.push(L(`La répartition de ${nm} ${prSig(s.p) ? 'différait' : 'ne différait pas de façon significative'} entre ${esc(p.ta)} et ${esc(p.tb)}, sur ${fmt(n, 0)} paires (${st}) ; le plus grand changement concernait ${V(lv[j])} (de ${aPc(pa[j])} à ${aPc(pb[j])}).`,
      `The distribution of ${nm} ${prSig(s.p) ? 'differed' : 'did not differ significantly'} between ${esc(p.ta)} and ${esc(p.tb)}, over ${fmt(n, 0)} pairs (${st}); the largest change concerned ${V(lv[j])} (from ${aPc(pa[j])} to ${aPc(pb[j])}).`));
    why = L(`Test de Stuart-Maxwell, car les mesures sont appariées et la variable compte ${k} modalités (le test de McNemar ne s'applique qu'à deux).`, `Stuart-Maxwell test, because the measurements are paired and the variable has ${k} categories (the McNemar test applies only to two).`);
    procs.push('sm'); refs.push('stuart', 'maxwell'); pv = s.p; }
  const rows = lv.map((l, q) => [esc(acadVal(p.cA, l)), `${fmt(Math.round(pa[q] * n), 0)} (${bF(aP100(pa[q]), 1)})`, `${fmt(Math.round(pb[q] * n), 0)} (${bF(aP100(pb[q]), 1)})`]).concat([[`<b>${L('Total', 'Total')}</b>`, `<b>${fmt(n, 0)}</b>`, `<b>${fmt(n, 0)}</b>`]]);
  const nd = tab.reduce((s, r, q) => s + r[q], 0), id = 'acPrF' + i, ord = !!acadOrd({ key: 'pair_' + p.key, type: p.cA.type, raw: p.a.concat(p.b) });
  return { res, why, prud, procs, refs, pv, def: 'table', table: { caption: `${prTitle(p)} (n = ${fmt(n, 0)} ${L('paires', 'pairs')})`, head: [esc(p.stem || p.la), `${esc(p.ta)} n (%)`, `${esc(p.tb)} n (%)`], rows,
    note: L(`Paires complètes seulement. ${fmt(nd, 0)} paires (${aPc(nd / n)}) avaient la même réponse aux deux temps.`, `Complete pairs only. ${fmt(nd, 0)} pairs (${aPc(nd / n)}) had the same answer at both times.`) },
    fig: { id, caption: L(`Répartition de ${nm} : ${esc(p.ta)} et ${esc(p.tb)} (n = ${fmt(n, 0)} paires)`, `Distribution of ${nm}: ${esc(p.ta)} and ${esc(p.tb)} (n = ${fmt(n, 0)} pairs)`), html: acadFigBox(id, 170), make: () => prStackFig(id, p, lv, pa, pb, ord) } }; }

// Avant-après, variable quantitative : t apparié ou rangs signés de Wilcoxon (règle appliquée aux différences)
function prNumEvol(p) { const n = p.a.length, d = p.a.map((x, q) => p.b[q] - x), dd = describe(d), da = describe(p.a), db = describe(p.b), dk = bDec(p.a.concat(p.b)), sc = aSemi(), nm = prQ(p.stem || p.la), sk = dd.skew;
  let np = Math.abs(sk) > 1, sw = null; if (!np && n < 15) { sw = shapiroWilk(d); np = !!(sw && sw.p < 0.05); }
  const res = [], procs = [], refs = ['shapiro'], sgn = x => (x > 0 ? '+' : '') + bF(x, dk); let why, pv;
  if (!np) { const t = pairedT(p.a, p.b), st = `t(${fmt(t.df, 0)}) = ${bF(t.t, 2)}${sc}${aP(t.p)}${sc}dz = ${bF(t.dz, 2)}`;
    res.push(L(`En moyenne, ${nm} ${prSig(t.p) ? 'est passé' : 'n\'a pas changé de façon significative, passant'} de ${bF(da.mean, dk)} (${esc(p.ta)}) à ${bF(db.mean, dk)} (${esc(p.tb)}), soit une différence moyenne de ${sgn(t.md)} (IC 95 % : ${bCI(t.lo, t.hi, dk)}${sc}${st}), sur ${fmt(n, 0)} paires.`,
      `On average, ${nm} ${prSig(t.p) ? 'changed' : 'did not change significantly, going'} from ${bF(da.mean, dk)} (${esc(p.ta)}) to ${bF(db.mean, dk)} (${esc(p.tb)}), a mean difference of ${sgn(t.md)} (95% CI: ${bCI(t.lo, t.hi, dk)}; ${st}), over ${fmt(n, 0)} pairs.`));
    why = L(`Test t apparié, car les différences (${esc(p.tb)} − ${esc(p.ta)}) suivaient à peu près une loi normale (coefficient d'asymétrie : ${bF(sk, 2)}${sw ? `${sc}Shapiro-Wilk : ${aP(sw.p)}` : ''}).`, `Paired t test, because the differences (${esc(p.tb)} − ${esc(p.ta)}) were roughly normal (skewness: ${bF(sk, 2)}${sw ? `; Shapiro-Wilk: ${aP(sw.p)}` : ''}).`); procs.push('pt'); pv = t.p; }
  else { const w = wilcoxonSigned(p.a, p.b), st = `V = ${bF(w.V, 1).replace(/[,.]0$/, '')}${sc}${aP(w.p)}${sc}r = ${bF(w.r, 2)}`;
    res.push(L(`La médiane de ${nm} ${prSig(w.p) ? 'est passée' : 'n\'a pas changé de façon significative, passant'} de ${bF(da.median, dk)} (${esc(p.ta)}) à ${bF(db.median, dk)} (${esc(p.tb)}) ; la médiane des différences était de ${sgn(dd.median)} (test des rangs signés de Wilcoxon : ${st}), sur ${fmt(n, 0)} paires${w.nz ? ` (dont ${fmt(w.nz, 0)} sans changement, exclues du test)` : ''}.`,
      `The median of ${nm} ${prSig(w.p) ? 'changed' : 'did not change significantly, going'} from ${bF(da.median, dk)} (${esc(p.ta)}) to ${bF(db.median, dk)} (${esc(p.tb)}); the median difference was ${sgn(dd.median)} (Wilcoxon signed-rank test: ${st}), over ${fmt(n, 0)} pairs${w.nz ? ` (${fmt(w.nz, 0)} without change, excluded from the test)` : ''}.`));
    why = Math.abs(sk) > 1 ? L(`Test des rangs signés de Wilcoxon plutôt que t apparié, car les différences (${esc(p.tb)} − ${esc(p.ta)}) étaient asymétriques (coefficient d'asymétrie : ${bF(sk, 2)}).`, `Wilcoxon signed-rank test rather than paired t test, because the differences (${esc(p.tb)} − ${esc(p.ta)}) were skewed (skewness: ${bF(sk, 2)}).`)
      : L(`Test des rangs signés de Wilcoxon plutôt que t apparié, car il y avait moins de 15 paires et les différences s'écartaient de la loi normale (Shapiro-Wilk : ${aP(sw.p)}).`, `Wilcoxon signed-rank test rather than paired t test, because there were fewer than 15 pairs and the differences departed from normality (Shapiro-Wilk: ${aP(sw.p)}).`); procs.push('ws'); refs.push('wilcoxon'); pv = w.p; }
  const row = (lab, s) => [lab, fmt(s.n, 0), `${bF(s.mean, dk)} ± ${bF(s.sd, dk)}`, `${bF(s.median, dk)} [${bF(s.q1, dk)}–${bF(s.q3, dk)}]`];
  return { res, why, prud: [], procs, refs, pv, def: 'table', fig: null, table: { caption: `${prTitle(p)} (n = ${fmt(n, 0)} ${L('paires', 'pairs')})`, head: ['', 'n', L('Moyenne ± ET', 'Mean ± SD'), L('Médiane [EIQ]', 'Median [IQR]')],
    rows: [row(esc(p.ta), da), row(esc(p.tb), db), row(L(`Différence (${esc(p.tb)} − ${esc(p.ta)})`, `Difference (${esc(p.tb)} − ${esc(p.ta)})`), dd)], note: L('Paires complètes seulement.', 'Complete pairs only.') } }; }

// Concordance, variable qualitative : Kappa de Cohen (pondéré pour une échelle ordonnée), accord observé, PABAK
function prQualConc(p) { const lv = prLevels(p), k = lv.length, n = p.a.length, sc = aSemi(), tab = prXtab(p, lv), ord = k >= 3 && !!acadOrd({ key: 'pair_' + p.key, type: p.cA.type, raw: p.a.concat(p.b) });
  const ks = cohenKappa(tab), kw = ord ? cohenKappa(tab, 'quad') : null, K = kw || ks, V = l => prQ(acadVal(p.cA, l)), kt = x => `κ = ${bF(x.kappa, 2)} (${L('IC 95 %', '95% CI')} : ${bCI(x.lo, x.hi)}${sc}${aP(x.p)})`.replace(' : ', aFr() ? ' : ' : ': ');
  const res = [L(`${prQ(p.la)} et ${prQ(p.lb)} concordaient pour ${aPc(ks.agree)} des ${fmt(n, 0)} observations ; ${kw ? 'le Kappa pondéré (poids quadratiques)' : 'le Kappa de Cohen'} indiquait un accord ${prLK(K.kappa)} selon Landis et Koch (${kt(K)})${kw ? ` ; Kappa simple : ${bF(ks.kappa, 2)}` : ''}.`,
    `${prQ(p.la)} and ${prQ(p.lb)} agreed for ${aPc(ks.agree)} of the ${fmt(n, 0)} observations; ${kw ? 'the weighted Kappa (quadratic weights)' : 'Cohen\'s Kappa'} indicated ${prLK(K.kappa)} agreement according to Landis and Koch (${kt(K)})${kw ? `; unweighted Kappa: ${bF(ks.kappa, 2)}` : ''}.`)];
  const prud = [], refs = ['kappa', 'fleiss69', 'landis'], procs = [kw ? 'wkappa' : 'kappa'];
  if (kw) refs.push('wkappa');
  const dm = lv.map((l, q) => (ks.pr[q] + ks.pc[q]) / 2), jd = dm.indexOf(Math.max(...dm));
  if (dm[jd] > 0.80) { prud.push(L(`Une modalité dominait (${V(lv[jd])} : ${aPc(dm[jd])} des réponses) : le Kappa est alors abaissé même quand l'accord observé est élevé (paradoxe du Kappa ; Feinstein et Cicchetti, 1990). Le PABAK, qui corrige l'effet de la prévalence, valait ${bF(ks.pabak, 2)} (Byrt et al., 1993).`,
    `One category dominated (${V(lv[jd])}: ${aPc(dm[jd])} of answers): Kappa is then lowered even when observed agreement is high (Kappa paradox; Feinstein and Cicchetti, 1990). PABAK, which corrects for prevalence, was ${bF(ks.pabak, 2)} (Byrt et al., 1993).`)); refs.push('feinstein', 'byrt'); procs.push('pabak'); }
  const why = L(`Kappa de Cohen plutôt qu'un test du khi-deux, car il s'agit de mesurer l'accord entre deux sources sur les mêmes observations, au-delà de l'accord attendu par le hasard${kw ? ' ; Kappa pondéré, car l\'échelle est ordonnée : un écart de deux modalités compte plus qu\'un écart d\'une' : ''}.`, `Cohen's Kappa rather than a chi-square test, because the aim is to measure agreement between two sources on the same observations, beyond chance agreement${kw ? '; weighted Kappa, because the scale is ordered: a two-category disagreement counts more than a one-category one' : ''}.`);
  const tot = lv.map((_, j) => tab.reduce((s, r) => s + r[j], 0)), rows = lv.map((l, q) => [esc(acadVal(p.cA, l))].concat(tab[q].map((v, j) => j === q ? `<b>${fmt(v, 0)}</b>` : fmt(v, 0)), [fmt(tab[q].reduce((s, v) => s + v, 0), 0)]))
    .concat([[`<b>${L('Total', 'Total')}</b>`].concat(tot.map(v => `<b>${fmt(v, 0)}</b>`), [`<b>${fmt(n, 0)}</b>`])]);
  return { res, why, prud, procs, refs, def: 'table', fig: null, table: { caption: `${prTitle(p)} (n = ${fmt(n, 0)})`, head: [`${esc(p.la)} \\ ${esc(p.lb)}`].concat(lv.map(l => esc(acadVal(p.cA, l))), [L('Total', 'Total')]), rows,
    note: L(`Lignes : ${esc(p.la)} ; colonnes : ${esc(p.lb)}. En gras : réponses concordantes (diagonale). Accord observé : ${aPc(ks.agree)} ; PABAK : ${bF(ks.pabak, 2)}.`, `Rows: ${esc(p.la)}; columns: ${esc(p.lb)}. In bold: agreeing answers (diagonal). Observed agreement: ${aPc(ks.agree)}; PABAK: ${bF(ks.pabak, 2)}.`) } }; }

// Concordance, variable quantitative : ICC(A,1) (et ICC(C,1) en option) et Bland-Altman
function prNumConc(p, i) { const n = p.a.length, ic = iccTwoWay(p.a, p.b), ba = blandAltman(p.a, p.b), dk = bDec(p.a.concat(p.b)), sc = aSemi(), C = !!aPr().iccC, A = ic.A;
  const ci = (x, lo, hi, d = 2) => `${bF(x, d)} (${L('IC 95 %', '95% CI')} : ${bCI(lo, hi, d)})`.replace(' : ', aFr() ? ' : ' : ': '), sys = !(ba.biasCI[0] <= 0 && ba.biasCI[1] >= 0);
  const res = [L(`L'accord absolu entre ${prQ(p.la)} et ${prQ(p.lb)} était ${prKL(A.icc)} selon Koo et Li (ICC(A,1) = ${ci(A.icc, A.lo, A.hi)}${sc}n = ${fmt(n, 0)})${C ? ` ; la cohérence, qui ignore un écart constant entre les deux mesures, était ${prKL(ic.C.icc, 1)} (ICC(C,1) = ${ci(ic.C.icc, ic.C.lo, ic.C.hi)})` : ''}.`,
    `Absolute agreement between ${prQ(p.la)} and ${prQ(p.lb)} was ${prKL(A.icc)} according to Koo and Li (ICC(A,1) = ${ci(A.icc, A.lo, A.hi)}; n = ${fmt(n, 0)})${C ? `; consistency, which ignores a constant gap between the two measurements, was ${prKL(ic.C.icc)} (ICC(C,1) = ${ci(ic.C.icc, ic.C.lo, ic.C.hi)})` : ''}.`),
    L(`${sys ? `En moyenne, ${prQ(p.la)} était ${ba.bias > 0 ? 'supérieur' : 'inférieur'} à ${prQ(p.lb)} de ${bF(Math.abs(ba.bias), dk + 1)}` : `Le biais moyen ne différait pas de 0`} (biais ${esc(p.la)} − ${esc(p.lb)} : ${ci(ba.bias, ba.biasCI[0], ba.biasCI[1], dk + 1)}) ; 95 % des différences devraient se situer entre ${ci(ba.lo, ba.loCI[0], ba.loCI[1], dk + 1)} et ${ci(ba.hi, ba.hiCI[0], ba.hiCI[1], dk + 1)} (limites d'agrément de Bland et Altman).`,
      `${sys ? `On average, ${prQ(p.la)} was ${ba.bias > 0 ? 'higher' : 'lower'} than ${prQ(p.lb)} by ${bF(Math.abs(ba.bias), dk + 1)}` : 'The mean bias did not differ from 0'} (bias ${esc(p.la)} − ${esc(p.lb)}: ${ci(ba.bias, ba.biasCI[0], ba.biasCI[1], dk + 1)}); 95% of differences are expected to lie between ${ci(ba.lo, ba.loCI[0], ba.loCI[1], dk + 1)} and ${ci(ba.hi, ba.hiCI[0], ba.hiCI[1], dk + 1)} (Bland-Altman limits of agreement).`)];
  const prud = []; if (ba.pSlope < 0.05) prud.push(L(`La différence variait avec le niveau mesuré (pente de la régression des différences sur les moyennes : ${bF(ba.slope, 3)}${sc}${aP(ba.pSlope)}) : les limites d'agrément ne valent pas de la même façon sur tout l'intervalle de mesure.`, `The difference varied with the measured level (slope of differences on means: ${bF(ba.slope, 3)}; ${aP(ba.pSlope)}): the limits of agreement do not hold equally over the whole measurement range.`));
  const why = L('ICC et méthode de Bland-Altman plutôt qu\'une corrélation, car une corrélation élevée ne garantit pas que les deux mesures concordent (elles peuvent différer d\'une valeur constante) ; les limites d\'agrément sont à comparer à l\'écart jugé acceptable en pratique.', 'ICC and the Bland-Altman method rather than a correlation, because a high correlation does not guarantee that the two measurements agree (they may differ by a constant); the limits of agreement should be compared with the difference judged acceptable in practice.');
  const r = (lab, x, lo, hi, d) => [lab, bF(x, d), bCI(lo, hi, d)], id = 'acPrF' + i;
  const rows = [r('ICC(A,1)', A.icc, A.lo, A.hi, 2)].concat(C ? [r('ICC(C,1)', ic.C.icc, ic.C.lo, ic.C.hi, 2)] : [], [r(L(`Biais moyen (${esc(p.la)} − ${esc(p.lb)})`, `Mean bias (${esc(p.la)} − ${esc(p.lb)})`), ba.bias, ba.biasCI[0], ba.biasCI[1], dk + 1),
    r(L('Limite d\'agrément inférieure', 'Lower limit of agreement'), ba.lo, ba.loCI[0], ba.loCI[1], dk + 1), r(L('Limite d\'agrément supérieure', 'Upper limit of agreement'), ba.hi, ba.hiCI[0], ba.hiCI[1], dk + 1)]);
  return { res, why, prud, procs: ['icc', 'ba'].concat(C ? ['iccC'] : []), refs: ['mcgraw', 'koo', 'bland86', 'bland99'], def: 'both',
    table: { caption: `${prTitle(p)} (n = ${fmt(n, 0)})`, head: ['', L('Estimation', 'Estimate'), L('IC 95 %', '95% CI')], rows,
      note: L(`ICC(A,1) : accord absolu, modèle à deux facteurs aléatoires, mesure unique${C ? ' ; ICC(C,1) : cohérence' : ''} (IC par la loi F). Limites d'agrément : biais ± 1,96 écart-type des différences ; leurs IC suivent Bland et Altman (1999).`, `ICC(A,1): absolute agreement, two-way random effects, single measurement${C ? '; ICC(C,1): consistency' : ''} (F-based CI). Limits of agreement: bias ± 1.96 SD of differences; their CIs follow Bland and Altman (1999).`) },
    fig: { id, caption: L(`Graphique de Bland-Altman : ${esc(p.la)} et ${esc(p.lb)} (n = ${fmt(n, 0)})`, `Bland-Altman plot: ${esc(p.la)} and ${esc(p.lb)} (n = ${fmt(n, 0)})`), html: acadFigBox(id, 300), make: () => prBAFig(id, p, ba, dk) } }; }

function acadPairPoints(list) { return list.map((p, i) => { const n = p.a.length, base = { id: 'ep:' + p.key, titre: prTitle(p), level: 3 };
  if (n < 10) return acadPoint(Object.assign(base, { resultats: [L(`Seulement ${fmt(n, 0)} paires complètes : analyse non faite (au moins 10 paires).`, `Only ${fmt(n, 0)} complete pairs: analysis not done (at least 10 pairs needed).`)] }));
  const lvN = p.num ? 0 : prLevels(p).length; if (!p.num && lvN < 2) return acadPoint(Object.assign(base, { resultats: [L('Une seule modalité observée : analyse non faite.', 'Only one category observed: analysis not done.')] }));
  const r = p.type === 'conc' ? (p.num ? prNumConc(p, i) : prQualConc(p)) : (p.num ? prNumEvol(p) : prQualEvol(p, i));
  const prud = r.prud.slice(); if (p.type === 'evol' && !(r.pv < 0.05)) prud.push(L('L\'absence de changement significatif ne prouve pas l\'absence de changement (puissance limitée).', 'The absence of a significant change does not prove the absence of change (limited power).'));
  if (n < 30) prud.push(L(`Moins de 30 paires (n = ${fmt(n, 0)}) : estimation imprécise.`, `Fewer than 30 pairs (n = ${fmt(n, 0)}): imprecise estimate.`));
  if (p.dup) prud.push(L(`${fmt(p.dup, 0)} ligne(s) répétaient un identifiant au même temps : seule la première a été gardée.`, `${fmt(p.dup, 0)} row(s) repeated an identifier at the same time: only the first was kept.`));
  const rr = { k: 'pair', p, lv: p.num ? null : prLevels(p), dk: bDec(p.num ? p.a.concat(p.b) : []), C: !!aPr().iccC, head: r.table && r.table.head, ord: !p.num && lvN >= 3 && !!acadOrd({ key: 'pair_' + p.key, type: p.cA.type, raw: p.a.concat(p.b) }) };
  return acadPoint(Object.assign(base, { r: rr, resultats: r.res.concat([r.why]), prudence: prud, def: r.def, table: r.table, fig: r.fig, procs: r.procs.concat(p.src === 'long' ? ['long'] : []), refs: r.refs, _pair: { titre: prTitle(p), type: p.type, p: r.pv } })); }); }

/* ===== Méthodes : seulement les procédures utilisées ===== */
function acadPairMethods(pts, list) { const P = new Set(pts.flatMap(p => p.procs)), out = [], lg = list.find(p => p.src === 'long');
  if (lg) out.push(L(`Les données en format long (une ligne par personne et par temps) ont été appariées par l'identifiant ${prQ(lg.idName)} et la colonne du temps ${prQ(lg.tName)}.`, `Long-format data (one row per person and time) were paired by the identifier ${prQ(lg.idName)} and the time column ${prQ(lg.tName)}.`));
  const q = [P.has('mcnemar') ? L('le test de McNemar (McNemar, 1947), exact (loi binomiale) lorsque moins de 25 paires étaient discordantes', 'the McNemar test (McNemar, 1947), exact (binomial) when fewer than 25 pairs were discordant') : '', P.has('sm') ? L('le test de Stuart-Maxwell pour plus de deux modalités (Stuart, 1955 ; Maxwell, 1970)', 'the Stuart-Maxwell test for more than two categories (Stuart, 1955; Maxwell, 1970)') : ''].filter(Boolean);
  if (q.length) out.push(L(`Les variables qualitatives mesurées deux fois sur les mêmes personnes ont été comparées par ${q.join(', ou par ')}.`, `Categorical variables measured twice on the same people were compared with ${q.join(', or with ')}.`));
  const nq = [P.has('pt') ? L('le test t apparié, avec dz (différence moyenne divisée par l\'écart-type des différences)', 'the paired t test, with dz (mean difference divided by the SD of differences)') : '', P.has('ws') ? L('le test des rangs signés de Wilcoxon (Wilcoxon, 1945), avec r = |Z|/√n, lorsque les différences étaient asymétriques ou, pour moins de 15 paires, s\'écartaient de la loi normale', 'the Wilcoxon signed-rank test (Wilcoxon, 1945), with r = |Z|/√n, when differences were skewed or, for fewer than 15 pairs, departed from normality') : ''].filter(Boolean);
  if (nq.length) out.push(L(`Les variables quantitatives appariées ont été comparées par ${nq.join(', ou par ')}.`, `Paired quantitative variables were compared with ${nq.join(', or with ')}.`));
  if (P.has('kappa') || P.has('wkappa')) out.push(L(`La concordance entre deux sources qualitatives a été mesurée par le pourcentage d'accord et le Kappa de Cohen (1960)${P.has('wkappa') ? ', pondéré par des poids quadratiques pour une échelle ordonnée (Cohen, 1968)' : ''}, avec un IC à 95 % fondé sur l'erreur type de Fleiss, Cohen et Everitt (1969), et interprétée selon Landis et Koch (1977)${P.has('pabak') ? ' ; quand une modalité dominait, le PABAK (Byrt et al., 1993) a été ajouté (paradoxe du Kappa ; Feinstein et Cicchetti, 1990)' : ''}.`,
    `Agreement between two categorical sources was measured by percentage agreement and Cohen's Kappa (1960)${P.has('wkappa') ? ', with quadratic weights for an ordered scale (Cohen, 1968)' : ''}, with a 95% CI based on the Fleiss, Cohen and Everitt (1969) standard error, and interpreted according to Landis and Koch (1977)${P.has('pabak') ? '; when one category dominated, PABAK (Byrt et al., 1993) was added (Kappa paradox; Feinstein and Cicchetti, 1990)' : ''}.`));
  if (P.has('icc')) out.push(L(`L'accord entre deux mesures quantitatives a été mesuré par le coefficient de corrélation intraclasse à deux facteurs aléatoires, accord absolu, mesure unique (ICC(A,1) ; McGraw et Wong, 1996)${P.has('iccC') ? ', complété par l\'ICC de cohérence (ICC(C,1))' : ''}, avec son IC à 95 % fondé sur la loi F et interprété selon Koo et Li (2016), et par la méthode de Bland et Altman (1986 ; 1999) : biais moyen et limites d'agrément (± 1,96 écart-type), avec leurs IC à 95 %.`,
    `Agreement between two quantitative measurements was measured by the two-way random-effects, absolute-agreement, single-measurement intraclass correlation coefficient (ICC(A,1); McGraw and Wong, 1996)${P.has('iccC') ? ', with the consistency ICC (ICC(C,1))' : ''}, with its F-based 95% CI interpreted according to Koo and Li (2016), and by the Bland-Altman method (1986; 1999): mean bias and limits of agreement (± 1.96 SD), with their 95% CIs.`));
  return out; }

/* ===== Réglages : paires proposées, paires ajoutées, format long ===== */
function acadPairControls(cols) { const P = aPr(), det = acadPairDetect(cols), typeSel = (cls, k, cur) => `<select class="${cls}" data-k="${esc(k)}">${prTypes().map(([v, t]) => `<option value="${v}"${v === cur ? ' selected' : ''}>${t}</option>`).join('')}</select>`;
  const colOpt = (cur, f) => `<option value="">${L('— choisir —', '— choose —')}</option>` + cols.filter(f || (() => true)).map(c => `<option value="${esc(norm(c.key))}"${norm(c.key) === cur ? ' selected' : ''}>${esc(c.name)}</option>`).join('');
  const parts = [];
  parts.push(`<p class="small"><b>${L('Format large (deux colonnes)', 'Wide format (two columns)')}</b> — ${det.length ? L('paires proposées d\'après les noms des colonnes ; cochez celles à analyser et vérifiez le type :', 'pairs suggested from column names; tick those to analyse and check the type:') : L('aucune paire reconnue d\'après les noms (« _avant/_apres », « pre/post », « _1/_2 ») ; ajoutez-en une ci-dessous.', 'no pair recognised from names ("_avant/_apres", "pre/post", "_1/_2"); add one below.')}</p>`
    + det.map(d => `<div><label><input type="checkbox" class="acPrOn" data-k="${esc(d.key)}" data-t="${d.t}"${P.on[d.key] ? ' checked' : ''}> ${esc(d.cA.name)} ↔ ${esc(d.cB.name)}</label> ${typeSel('acPrT', d.key, P.on[d.key] || d.t)}</div>`).join(''));
  parts.push(`<p class="small" style="margin-top:8px"><b>${L('Ajouter une paire', 'Add a pair')}</b></p><div class="row" style="gap:6px"><select class="acPrNA">${colOpt('')}</select> ↔ <select class="acPrNB">${colOpt('')}</select> ${typeSel('acPrNT', '', 'evol')} <button class="b acPrAdd">${L('Ajouter', 'Add')}</button></div>`
    + P.man.map(([a, b, t], q) => { const ca = cols.find(c => norm(c.key) === a), cb = cols.find(c => norm(c.key) === b); return ca && cb ? `<div>${esc(ca.name)} ↔ ${esc(cb.name)} — ${prTypes().find(x => x[0] === t)[1]} <button class="b acPrDel" data-i="${q}">${L('Retirer', 'Remove')}</button>${B_NUM(ca) !== B_NUM(cb) ? ` <span class="status err">${L('les deux colonnes doivent être de même nature (quantitatives ou qualitatives)', 'both columns must be of the same kind (quantitative or categorical)')}</span>` : ''}</div>` : ''; }).join(''));
  const g = P.lg, guess = acadLongGuess(cols), idK = g.id || (guess ? norm(guess.id.key) : ''), tK = g.t || (guess ? norm(guess.t.key) : ''), tC = cols.find(c => norm(c.key) === tK), lvT = tC ? acadLevels(tC) : [];
  let lgH = `<p class="small" style="margin-top:8px"><b>${L('Format long (une ligne par personne et par temps)', 'Long format (one row per person and time)')}</b>${guess && !g.id ? ` — ${L('colonnes proposées d\'après les données ; cochez les mesures pour confirmer', 'columns suggested from the data; tick measures to confirm')}` : ''}</p>`
    + `<div class="acValGrid"><label><span>${L('Identifiant', 'Identifier')}</span><select class="acPrLg" data-k="id">${colOpt(idK)}</select></label><label><span>${L('Temps (2 valeurs)', 'Time (2 values)')}</span><select class="acPrLg" data-k="t">${colOpt(tK, c => prCnt(c).size === 2)}</select></label>`
    + (lvT.length === 2 ? `<label><span>${L('Premier temps', 'First time')}</span><select class="acPrLg" data-k="first">${lvT.map(l => `<option value="${esc(l)}"${l === (g.first || prFirst(lvT)) ? ' selected' : ''}>${esc(acadVal(tC, l))}</option>`).join('')}</select></label>` : '') + '</div>';
  if (idK && tK && lvT.length === 2) lgH += `<div class="acValGrid">${cols.filter(c => ![idK, tK].includes(norm(c.key))).map(c => { const k = norm(c.key); return `<label><input type="checkbox" class="acPrLm" data-k="${esc(k)}"${g.m[k] ? ' checked' : ''}> ${esc(c.name)} ${typeSel('acPrLmT', k, g.m[k] || 'evol')}</label>`; }).join('')}</div>`;
  parts.push(lgH);
  parts.push(`<label style="display:block;margin-top:8px"><input type="checkbox" class="acPrC"${P.iccC ? ' checked' : ''}> ${L('Ajouter l\'ICC de cohérence, ICC(C,1), aux mesures quantitatives (l\'ICC d\'accord absolu, ICC(A,1), est toujours donné)', 'Add the consistency ICC, ICC(C,1), for quantitative measurements (the absolute-agreement ICC(A,1) is always given)')}</label>`);
  const body = `<p class="small">${L('Mesures répétées sur les mêmes personnes (avant-après) ou mêmes personnes évaluées par deux sources (deux lecteurs, déclaration et dossier) : choisissez les paires et leur type. Avant-après : McNemar, Stuart-Maxwell, t apparié ou Wilcoxon. Concordance : Kappa, ICC et Bland-Altman.', 'Measurements repeated on the same people (before-after) or the same people rated by two sources (two readers, report and record): choose the pairs and their type. Before-after: McNemar, Stuart-Maxwell, paired t or Wilcoxon. Agreement: Kappa, ICC and Bland-Altman.')}</p>` + parts.join('');
  return [{ html: `<div class="noprint acBar">${acadDet('pr:pick', `${L('Données appariées et concordance', 'Paired data and agreement')}${det.length ? ` (${det.length} ${L('paire(s) proposée(s)', 'suggested pair(s)')})` : ''}`, body)}</div>` }]; }

/* ===== Point d'entrée (rapport d'enquête) ===== */
function acadPairs(o) { const cols = o.DS.cols.filter(c => c && c.raw), list = () => acadPairList(cols);
  const pts = acadLazy(() => acadPairPoints(list()));
  return { src: [{ hf: () => pts().length ? L('Données appariées et concordance', 'Paired data and agreement') : null }, { bf: () => acadPairControls(cols) }, { lazy: pts }],
    methods: () => acadPairMethods(pts(), list()), refs: () => [...new Set(pts().flatMap(p => p.refs))], points: pts }; }

if (typeof document !== 'undefined' && document.addEventListener) {
  const done = t => { ACAD_OPEN.add('pr:pick'); acadSave(); acadRerender(t); };
  document.addEventListener('change', e => { const t = e.target; if (!t || !t.classList) return; const P = () => aPr(), k = t.dataset && t.dataset.k;
    if (t.classList.contains('acPrOn')) { if (t.checked) P().on[k] = t.closest('div').querySelector('.acPrT').value || t.dataset.t; else delete P().on[k]; done(t); }
    else if (t.classList.contains('acPrT')) { if (P().on[k]) { P().on[k] = t.value; done(t); } }
    else if (t.classList.contains('acPrLg')) { const box = t.closest('.acValGrid'); box.querySelectorAll('.acPrLg').forEach(s => { if (s.value) P().lg[s.dataset.k] = s.value; else delete P().lg[s.dataset.k]; }); if (k !== 'first') { delete P().lg.first; P().lg.m = {}; } done(t); }
    else if (t.classList.contains('acPrLm')) { const bar = t.closest('.acBar'); bar.querySelectorAll('.acPrLg').forEach(s => { if (s.value) P().lg[s.dataset.k] = s.value; });
      if (t.checked) P().lg.m[k] = t.parentElement.querySelector('.acPrLmT').value; else delete P().lg.m[k]; done(t); }
    else if (t.classList.contains('acPrLmT')) { if (P().lg.m[k]) { P().lg.m[k] = t.value; done(t); } }
    else if (t.classList.contains('acPrC')) { P().iccC = t.checked; done(t); } });
  document.addEventListener('click', e => { const t = e.target; if (!t || !t.classList) return;
    if (t.classList.contains('acPrAdd')) { e.preventDefault(); const row = t.closest('.row'), a = row.querySelector('.acPrNA').value, b = row.querySelector('.acPrNB').value; if (!a || !b || a === b) return;
      aPr().man.push([a, b, row.querySelector('.acPrNT').value]); done(t); }
    else if (t.classList.contains('acPrDel')) { e.preventDefault(); aPr().man.splice(+t.dataset.i, 1); done(t); } }); }
