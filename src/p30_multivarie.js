/* ---------- PaluAlerte 4.4 : rapport académique, étape B2a : analyse multivariée (cahier des charges § 5.7) ----------
   - Régression logistique (modèle principal) : OR bruts et ajustés, événements par paramètre (issue la plus rare), VIF,
     aire sous la courbe ROC (IC de DeLong), Hosmer-Lemeshow ; Poisson (ou binomiale négative) et linéaire pour les autres variables.
   - Événement fréquent (> 10 %) : rapports de prévalence par régression de Poisson à variance robuste (Zou, 2004), en complément
     sous le tableau, ou comme modèle principal (option).
   - Moins de 10 événements par paramètre : le modèle réduit (p < 0,20 en bivarié + variables gardées au titre des hypothèses)
     remplace le modèle complet ; une case permet de revenir au modèle complet ; les variables écartées sont listées.
   - Variable continue : effet exprimé pour une unité lisible (puissance de 10 la plus proche de 2 écarts-types), modifiable.
   - Séparation : « non estimable » et explication ; deux codages de la même variable : alerte.
   - Forest plot avec les libellés complets, renvoyés à la ligne. */

Object.assign(REFKEY, { zou: 'Zou G' });
const aMdl = () => (ACAD.mdl = ACAD.mdl || {}), aForce = () => (ACAD.force = ACAD.force || {}), aUnits = () => (ACAD.unit = ACAD.unit || {});

/* ===== Unité lisible d'une variable continue ===== */
function acadUnitAuto(x) { const sd = describe(x.filter(Number.isFinite)).sd; return sd > 0 ? Math.pow(10, Math.floor(Math.log10(2 * sd))) : 1; }
function acadUnit(c, x) { const v = numv(String(aUnits()[norm(c.key)] || '').replace(/\s/g, '').replace(',', '.')); return v > 0 ? v : acadUnitAuto(x); }
const acadUnitDec = u => Math.max(0, -Math.floor(Math.log10(u) + 1e-9));
const acadUnitTxt = u => u === 1 ? L('par unité', 'per unit') : L(`par tranche de ${fmt(u, acadUnitDec(u))}`, `per ${fmt(u, acadUnitDec(u))} increase`);

/* ===== Calcul d'un modèle (une liste de variables) ===== */
function acadModelFit(o, vars, only) { // o : { yv, fam, S } ; only : ensemble d'indices imposé (même échantillon qu'un autre modèle)
  const design = vars.map(c => { if (B_NUM(c)) return { c, cat: false };
    const lv = acadLevels(c).slice(0, 12); return lv.length < 2 ? null : { c, cat: true, ref: lv[0], lv: lv.slice(1) }; }).filter(Boolean);
  const at = (c, i) => String(c.raw[i]).trim(), S = o.S;
  const ok = i => (!only || only.has(i)) && Number.isFinite(o.yv[i]) && (!S || ((!S.w || Number.isFinite(S.w[i])) && (!S.cl || S.cl[i]))) && design.every(d => d.cat ? aFilled(d.c.raw[i]) && (at(d.c, i) === d.ref || d.lv.includes(at(d.c, i))) : Number.isFinite(numv(d.c.raw[i])));
  const idx = o.yv.map((_, i) => i).filter(ok), mkX = (ds, i) => [1].concat(...ds.map(d => d.cat ? d.lv.map(l => at(d.c, i) === l ? 1 : 0) : [numv(d.c.raw[i])]));
  const terms = [].concat(...design.map(d => d.cat ? d.lv.map(l => ({ d, l })) : [{ d, l: null }])), y = idx.map(i => o.yv[i]);
  if (!design.length || idx.length <= terms.length + 2) return { design, idx, terms, y, empty: true };
  const sub = a => a ? idx.map(i => a[i]) : null, w = S ? (S.w ? sub(S.w) : idx.map(() => 1)) : null, cl = S ? sub(S.cl) : null, st = S ? sub(S.st) : null;
  const pad = S ? svyPadOf(S, idx) : null, fitF = (X, fam, robust) => S ? glm(X, y, fam, null, w, cl, st, pad) : robust === 'hc3' ? glmHC3(X, y) : robust ? glmHC0(X, y, fam) : glm(X, y, fam);
  const X = idx.map(i => mkX(design, i)), qOf = f => f.design && f.dfD ? tInv975(f.dfD) : o.fam === 'gaussian' ? tInv975(f.n - f.p) : 1.959963984540054;
  const est = (fam, robust) => { let f = fitF(X, fam, robust), nb = null;
      // Étape D2 : theta par maximum de vraisemblance (nbML, comme MASS::glm.nb) ; avant : méthode des moments (nbFit), erreurs types différentes de R
      if (!S && fam === 'poisson' && !robust && f.dispersion > 1.5 && (typeof nbML === 'function' || typeof nbFit === 'function')) { const z0 = new Array(y.length).fill(0), g = typeof nbML === 'function' ? nbML(X, y, z0) : nbFit(X, y, z0); nb = g.theta; f = Object.assign({}, f, { beta: g.beta, se: g.se || g.V.map((r, i) => Math.sqrt(r[i])) }); f.pval = f.beta.map((b, i) => 2 * (1 - normCdf(Math.abs(b / f.se[i])))); }
      const crude = terms.map(tm => { const f1 = fitF(idx.map(i => mkX([tm.d], i)), fam, robust), k = design.find(d => d === tm.d).cat ? tm.d.lv.indexOf(tm.l) + 1 : 1; return { b: f1.beta[k], se: f1.se[k], p: f1.pval[k], q: qOf(f1) }; });
      return { fit: f, crude, q: qOf(f), nb, fam, robust: robust === true, hc3: robust === 'hc3' }; };
  const fam = o.fam, main = est(fam, false);
  // Séparation : modalité sans événement ou sans non-événement (régression logistique), variable continue qui sépare les deux groupes
  const sep = new Map(); if (fam === 'binomial') terms.forEach((tm, k) => { const d = tm.d;
    if (d.cat) { const cnt = l => { const ii = idx.filter(i => at(d.c, i) === l); return [ii.filter(i => o.yv[i] === 1).length, ii.filter(i => o.yv[i] === 0).length]; }, a = cnt(tm.l), r = cnt(d.ref);
      if (!a[0] || !a[1] || !r[0] || !r[1]) sep.set(k, { lev: !a[0] || !a[1] ? tm.l : d.ref, none: (!a[0] || !r[0]) ? 'ev' : 'non' }); }
    else { const x1 = idx.filter(i => o.yv[i] === 1).map(i => numv(d.c.raw[i])), x0 = idx.filter(i => o.yv[i] === 0).map(i => numv(d.c.raw[i]));
      if (x1.length && x0.length && (Math.max(...x0) < Math.min(...x1) || Math.max(...x1) < Math.min(...x0))) sep.set(k, { cont: true }); }
    if (!sep.has(k) && !(main.fit.se[k + 1] < 8)) sep.set(k, { quasi: true }); });
  // VIF par variable (le plus grand de ses indicatrices)
  let vif = null; try { const Z = X.map(r => r.slice(1)); if (Z[0].length > 1) { const v = vifs(Z); vif = design.map(d => Math.max(...terms.map((tm, k) => tm.d === d ? v[k] : 0))); } } catch (e) { }
  const ev = fam === 'binomial' ? y.filter(v => v === 1).length : NaN, rare = fam === 'binomial' ? Math.min(ev, y.length - ev) : NaN;
  const res = { design, idx, terms, y, X, main, sep, vif, ev, rare, epv: rare / terms.length, n: idx.length, prev: fam === 'binomial' ? ev / y.length : NaN };
  if (fam === 'binomial') { res.roc = typeof rocAnalysis === 'function' ? rocAnalysis(main.fit.mu, y) : null; if (!S) res.hl = hosmerLemeshow(y, main.fit.mu);
    if (res.prev > 0.10) res.pr = est('poisson', true); }
  if (fam === 'gaussian') { const my = mean(y), sst = y.reduce((s, v) => s + (v - my) ** 2, 0), p = terms.length; res.r2 = 1 - main.fit.dev / sst; res.r2a = 1 - (1 - res.r2) * (y.length - 1) / (y.length - p - 1);
    // Breusch-Pagan (version studentisée, comme lmtest::bptest) ; si p < 0,05 : erreurs types robustes HC3
    if (!S && typeof bpTest === 'function') { res.bp = bpTest(X, y.map((v, i) => v - main.fit.mu[i])); if (res.bp.p < 0.05) res.hc3 = est('gaussian', 'hc3'); } }
  // AIC et BIC : régression logistique et régression linéaire, sans plan de sondage (pas pour la Poisson à variance robuste)
  if ((fam === 'binomial' || fam === 'gaussian') && !S) res.ic = { aic: main.fit.aic, bic: main.fit.bic };
  return res; }

/* ===== Deux codages de la même variable : une variable qualitative dont les modalités sont des intervalles disjoints d'une variable continue ===== */
function acadTwoCodings(vars) { const out = [], num = vars.filter(B_NUM), cat = vars.filter(c => !B_NUM(c));
  num.forEach(a => cat.forEach(b => { const g = {}; a.raw.forEach((v, i) => { const x = numv(v); if (Number.isFinite(x) && aFilled(b.raw[i])) { const k = String(b.raw[i]).trim(); (g[k] = g[k] || []).push(x); } });
    const r = Object.values(g).filter(x => x.length).map(x => [Math.min(...x), Math.max(...x)]).sort((p, q) => p[0] - q[0]); if (r.length >= 2 && r.every((p, k) => !k || r[k - 1][1] < p[0])) out.push([a, b]); }));
  num.forEach((a, i) => num.slice(i + 1).forEach(b => { const pr = a.raw.map((v, k) => [numv(v), numv(b.raw[k])]).filter(([p, q]) => Number.isFinite(p) && Number.isFinite(q)); if (pr.length > 5 && Math.abs(corr(pr.map(p => p[0]), pr.map(p => p[1]))) > 0.95) out.push([a, b]); }));
  return out; }

/* ===== Forest plot : libellés complets renvoyés à la ligne, une ligne de titre par variable ===== */
function acadWrap(s, n) { const w = String(s).split(/\s+/), out = []; let cur = ''; w.forEach(x => { if ((cur + ' ' + x).trim().length > n && cur) { out.push(cur); cur = x; } else cur = (cur + ' ' + x).trim(); }); if (cur) out.push(cur); return out.length ? out : ['']; }
function acadForestSVG(rows, xlab, id) { // rows : { head, label, est, lo, hi, ref, ne }
  const W = 760, Lw = 330, R = 150, T = 26, lh = 13, wrapN = 50, lines = rows.map(r => acadWrap(r.label, r.head ? wrapN : wrapN - 3)), hs = lines.map(l => Math.max(20, l.length * lh + 7));
  const H = T + hs.reduce((s, v) => s + v, 0) + 34, v = rows.filter(r => !r.ref && !r.head && !r.ne).flatMap(r => [r.lo, r.hi]).filter(x => Number.isFinite(x) && x > 0);
  const xmin = Math.max(1e-3, Math.min(0.5, ...v) * 0.9), xmax = Math.min(1e3, Math.max(4, ...v) * 1.1), sx = x => Lw + (W - Lw - R) * Math.log(Math.min(Math.max(x, xmin), xmax) / xmin) / Math.log(xmax / xmin);
  let s = `<svg id="${id}" viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg" style="width:100%;max-width:${W}px;font-family:Segoe UI,Arial,sans-serif;font-size:11px"><rect width="${W}" height="${H}" fill="#fff"/>`;
  [0.01, 0.02, 0.05, 0.1, 0.25, 0.5, 1, 2, 4, 8, 16, 32, 64].filter(t => t >= xmin && t <= xmax).forEach(t => s += `<line x1="${Math.round(sx(t)) + 0.5}" x2="${Math.round(sx(t)) + 0.5}" y1="${T - 6}" y2="${H - 28}" stroke-width="1" shape-rendering="crispEdges" stroke="${t === 1 ? '#555' : '#e2e2e2'}" ${t === 1 ? '' : 'stroke-dasharray="3 3"'}/><text x="${sx(t)}" y="${H - 14}" text-anchor="middle" fill="#444">${fmt(t, t < 0.1 ? 2 : t < 1 ? 2 : 0)}</text>`);
  s += `<text x="${(Lw + W - R) / 2}" y="${H - 2}" text-anchor="middle" fill="#444">${esc(xlab)}</text><text x="${W - R + 8}" y="14" fill="#444" font-weight="bold">${L('Estimation (IC 95 %)', 'Estimate (95% CI)')}</text>`;
  let y0 = T; rows.forEach((r, i) => { const h = hs[i], yc = y0 + h / 2, ls = lines[i], x = r.head ? 6 : 18;
    s += `<text x="${x}" y="${yc - (ls.length - 1) * lh / 2 + 4}" fill="#222"${r.head ? ' font-weight="bold"' : ''}>${ls.map((l, k) => `<tspan x="${x}" dy="${k ? lh : 0}">${esc(l)}</tspan>`).join('')}</text>`;
    if (r.ref) s += `<text x="${W - R + 8}" y="${yc + 4}" fill="#777">${L('référence', 'reference')}</text>`;
    else if (r.ne) s += `<text x="${W - R + 8}" y="${yc + 4}" fill="#a32b2b">${L('non estimable', 'not estimable')}</text>`;
    else if (!r.head && [r.est, r.lo, r.hi].every(Number.isFinite)) { const c = r.lo > 1 ? '#a32b2b' : r.hi < 1 ? '#2e6b3f' : '#1f4e79';
      s += `<line x1="${sx(r.lo)}" x2="${sx(r.hi)}" y1="${Math.round(yc)}" y2="${Math.round(yc)}" stroke="${c}" stroke-width="2" shape-rendering="crispEdges"/><rect x="${sx(r.est) - 4}" y="${Math.round(yc) - 4}" width="8" height="8" fill="${c}"/><text x="${W - R + 8}" y="${yc + 4}" fill="#222">${fmt(r.est, 2)} (${fmt(r.lo, 2)}–${fmt(r.hi, 2)})</text>`; }
    y0 += h; });
  return s + '</svg>'; }

/* ===== Point d'entrée ===== */
function acadModel(o) { // o : { Y, yv, fam, ev, Xs, S, biv (statistiques bivariées), yLab, evLab, nonLab, nTot }
  const bivP = {}, bivN = {}; if (o.biv) o.biv.res.forEach(r => { if (r.test) bivP[r.c.key] = r.test.p; if (Number.isFinite(r.n)) bivN[r.c.key] = r.n; });
  // Note : les effets bruts du tableau du modèle sont recalculés sur l'échantillon du modèle ; on le signale si cet effectif diffère de celui de l'analyse bivariée
  const crudeNote = (M, en) => { const ns = M.design.map(d => bivN[d.c.key]).filter(Number.isFinite); if (!ns.length || ns.every(n => n === M.n)) return '';
    const lo = Math.min(...ns), hi = Math.max(...ns), rng = lo === hi ? fmt(lo, 0) : L(`${fmt(lo, 0)} à ${fmt(hi, 0)}`, `${fmt(lo, 0)} to ${fmt(hi, 0)}`);
    return L(`${en} bruts recalculés sur les ${fmt(M.n, 0)} observations du modèle (cas complets), pour être comparables aux ${en} ajustés : ils peuvent différer de ceux de l'analyse bivariée, calculés sur toutes les observations renseignées pour chaque variable (n = ${rng}).`,
      `Crude ${en} values recomputed on the ${fmt(M.n, 0)} observations of the model (complete cases), to be comparable with the adjusted ${en} values: they may differ from those of the bivariate analysis, computed on all observations available for each variable (n = ${rng}).`); };
  let cacheK = null, cache = null;
  const state = () => { const k = JSON.stringify([aMdl(), aForce(), LANG]); if (k === cacheK) return cache; cacheK = k;
    const full = acadModelFit(o, o.Xs), out = { full, cur: full, reduced: null, dropped: [], need: false };
    if (o.fam === 'binomial' && !full.empty && full.epv < 10) { out.need = true; const keep = o.Xs.filter(c => bivP[c.key] < 0.20 || aForce()[norm(c.key)]);
      out.kept = keep; out.dropped = o.Xs.filter(c => !keep.includes(c));
      if (keep.length && keep.length < o.Xs.length) { out.reduced = acadModelFit(o, keep); if (out.reduced.empty) out.reduced = null; }
      if (out.reduced && !aMdl().full) out.cur = out.reduced;
      if (out.cur === out.reduced && !o.S) { const r0 = acadModelFit(o, out.kept, new Set(full.idx)); if (!r0.empty && r0.n === full.n) out.lr = Object.assign(lrTest(r0.main.fit, full.main.fit), { n: full.n, aic0: r0.main.fit.aic, aic1: full.main.fit.aic }); } }
    out.prMain = !!(aMdl().pr && out.cur.pr); return (cache = out); };
  const effLab = (m, a) => m.robust ? (a ? L('RPa', 'aPR') : 'RP') : m.fam === 'binomial' ? (a ? L('ORa', 'aOR') : 'OR') : m.fam === 'poisson' ? (a ? L('RTa', 'aRR') : L('RT', 'RR')) : 'β';
  const effName = m => m.robust ? L('RP', 'PR') : m.fam === 'binomial' ? 'OR' : m.fam === 'poisson' ? L('RT', 'RR') : 'β';
  const unitOf = (M, d) => d.cat ? 1 : acadUnit(d.c, M.idx.map(i => numv(d.c.raw[i])));
  const tr = (m, b, se, q, u) => m.fam === 'gaussian' && !m.robust ? [u * b, u * (b - q * se), u * (b + q * se)] : [Math.exp(u * b), Math.exp(u * (b - q * se)), Math.exp(u * (b + q * se))];
  const cell = (e, ne) => ne || !e.every(Number.isFinite) ? L('non estimable', 'not estimable') : `${bF(e[0], 2)} (${bCI(e[1], e[2])})`;
  const QQ = s => aQ(esc(s)), lvLab = (c, l) => bVal(c, l);
  const termLab = (M, tm) => tm.l === null ? acadUnitTxt(unitOf(M, tm.d)) : lvLab(tm.d.c, tm.l);
  // Tableau d'un estimateur (OR, RP, RT ou β) et lignes du forest plot
  const tableOf = (M, m) => { const rows = [], forest = [];
    M.design.forEach(d => { rows.push([`<b>${esc(acadLab(d.c))}</b>`, '', '', '', '']); forest.push({ head: true, label: acadLab(d.c) });
      if (d.cat) { const rv = (m.fam === 'gaussian' && !m.robust ? '0' : '1') + L(' (réf.)', ' (ref.)'); rows.push(['&nbsp;&nbsp;' + esc(lvLab(d.c, d.ref)), rv, '', rv, '']); forest.push({ label: lvLab(d.c, d.ref), ref: true }); }
      M.terms.forEach((tm, k) => { if (tm.d !== d) return; const u = unitOf(M, d), ne = !m.robust && M.sep.has(k), cr = m.crude[k], a = tr(m, m.fit.beta[k + 1], m.fit.se[k + 1], m.q, u), c0 = tr(m, cr.b, cr.se, cr.q, u);
        rows.push(['&nbsp;&nbsp;' + esc(termLab(M, tm)), cell(c0, ne), ne ? '–' : fmtP(cr.p), cell(a, ne), ne ? '–' : fmtP(m.fit.pval[k + 1])]);
        forest.push({ label: termLab(M, tm), est: a[0], lo: a[1], hi: a[2], ne, p: m.fit.pval[k + 1], tm, k }); }); });
    return { rows, forest }; };
  const modelName = m => m.robust ? L('régression de Poisson à variance robuste', 'Poisson regression with robust variance') : m.fam === 'binomial' ? L('régression logistique', 'logistic regression') : m.fam === 'poisson' ? (m.nb ? L('régression binomiale négative', 'negative binomial regression') : L('régression de Poisson', 'Poisson regression')) : L('régression linéaire', 'linear regression');
  const nParF = k => `${k} paramètre${k > 1 ? 's' : ''}`, nParE = k => `${k} parameter${k > 1 ? 's' : ''}`;
  const evQ = () => QQ(`${o.yLab()} = ${o.evLab()}`);
  // Phrases au style article
  const sentences = (M, m, forest) => { const fr = aFr(), sc = aSemi(), out = [], lab = effLab(m, true), sig = forest.filter(f => !f.head && !f.ref && !f.ne && f.p < 0.05), ns = forest.filter(f => !f.head && !f.ref && !f.ne && !(f.p < 0.05));
    const who = f => f.tm.l === null ? L(`chaque augmentation ${unitOf(M, f.tm.d) === 1 ? 'd\'une unité' : `de ${fmt(unitOf(M, f.tm.d), acadUnitDec(unitOf(M, f.tm.d)))}`} de ${QQ(acadLab(f.tm.d.c))}`, `each ${unitOf(M, f.tm.d) === 1 ? 'one-unit' : fmt(unitOf(M, f.tm.d), acadUnitDec(unitOf(M, f.tm.d)))} increase in ${QQ(acadLab(f.tm.d.c))}`)
      : L(`la modalité ${QQ(lvLab(f.tm.d.c, f.tm.l))} de ${QQ(acadLab(f.tm.d.c))}`, `the ${QQ(lvLab(f.tm.d.c, f.tm.l))} category of ${QQ(acadLab(f.tm.d.c))}`);
    const vs = f => f.tm.l === null ? '' : L(` (par rapport à ${QQ(lvLab(f.tm.d.c, f.tm.d.ref))})`, ` (compared with ${QQ(lvLab(f.tm.d.c, f.tm.d.ref))})`), num = f => `${lab} = ${bF(f.est, 2)}${sc}${L('IC 95 % : ', '95% CI: ')}${bCI(f.lo, f.hi)}${sc}${aP(f.p)}`;
    const what = (f, up) => m.fam === 'binomial' && !m.robust ? L(`une cote de ${evQ()} plus ${up ? 'élevée' : 'faible'}`, `${up ? 'higher' : 'lower'} odds of ${evQ()}`) : m.robust ? L(`une prévalence de ${evQ()} plus ${up ? 'élevée' : 'faible'}`, `a ${up ? 'higher' : 'lower'} prevalence of ${evQ()}`)
      : m.fam === 'poisson' ? L(`un taux de ${QQ(o.yLab())} plus ${up ? 'élevé' : 'faible'}`, `a ${up ? 'higher' : 'lower'} rate of ${QQ(o.yLab())}`) : L(`une valeur de ${QQ(o.yLab())} plus ${up ? 'élevée' : 'faible'} de ${bF(Math.abs(f.est), 2)}`, `a ${up ? 'higher' : 'lower'} value of ${QQ(o.yLab())} by ${bF(Math.abs(f.est), 2)}`);
    const up = f => m.fam === 'gaussian' && !m.robust ? f.est > 0 : f.est > 1;
    // « De même » seulement si l'effet va dans le même sens que le précédent, sinon « Par ailleurs »
    sig.forEach((f, i) => out.push((!i ? L('Après ajustement, ', 'After adjustment, ') : up(f) === up(sig[i - 1]) ? L('De même, ', 'Likewise, ') : L('Par ailleurs, ', 'In addition, ')) + L(`${who(f)}${vs(f)} restait associée à ${what(f, up(f))} (${num(f)}).`, `${who(f)}${vs(f)} remained associated with ${what(f, up(f))} (${num(f)}).`)));
    if (!sig.length) out.push(L(`Après ajustement, aucune variable n'était associée de façon significative à ${m.fam === 'binomial' || m.robust ? evQ() : QQ(o.yLab())} au seuil de 5 %.`, `After adjustment, no variable was significantly associated with ${m.fam === 'binomial' || m.robust ? evQ() : QQ(o.yLab())} at the 5% level.`));
    const nsV = [...new Set(ns.map(f => f.tm.d))].filter(d => !sig.some(f => f.tm.d === d));
    if (sig.length && nsV.length) { const one = nsV.length === 1 && ns.filter(f => f.tm.d === nsV[0]).length === 1 ? ns.find(f => f.tm.d === nsV[0]) : null;
      out.push(one ? L(`${QQ(acadLab(one.tm.d.c))}${one.tm.l !== null ? ` (${QQ(lvLab(one.tm.d.c, one.tm.l))})` : ''} n'était pas associée de façon significative (${num(one)}).`, `${QQ(acadLab(one.tm.d.c))}${one.tm.l !== null ? ` (${QQ(lvLab(one.tm.d.c, one.tm.l))})` : ''} was not significantly associated (${num(one)}).`)
        : L(`Les autres variables (${nsV.map(d => QQ(acadLab(d.c))).join(', ')}) n'étaient pas associées de façon significative après ajustement.`, `The other variables (${nsV.map(d => QQ(acadLab(d.c))).join(', ')}) were not significantly associated after adjustment.`)); }
    return out; };
  // Alertes : séparation, deux codages, VIF, nombre d'événements par paramètre
  const alerts = M => { const out = [];
    M.sep.forEach((s, k) => { const tm = M.terms[k], c = tm.d.c, v = QQ(acadLab(c));
      out.push(s.cont ? L(`${v} sépare parfaitement les deux groupes de ${QQ(o.yLab())} : le rapport de cotes n'est pas estimable. Cette variable sert peut-être à définir la variable dépendante ; il faut alors la retirer du modèle.`, `${v} perfectly separates the two groups of ${QQ(o.yLab())}: the odds ratio is not estimable. This variable may define the outcome; it should then be removed from the model.`)
        : s.quasi ? L(`${v} (${QQ(termLab(M, tm))}) : estimation instable (erreur type très grande, séparation probable) ; regrouper des modalités ou retirer la variable.`, `${v} (${QQ(termLab(M, tm))}): unstable estimate (very large standard error, probable separation); merge categories or remove the variable.`)
        : L(`${v} : rapport de cotes non estimable, car la modalité ${QQ(lvLab(c, s.lev))} ne comptait ${s.none === 'ev' ? 'aucun événement' : 'aucun non-événement'} (séparation). Si cette variable sert à définir ${QQ(o.yLab())}, la retirer du modèle ; sinon, regrouper la modalité avec une modalité voisine.`, `${v}: odds ratio not estimable, because the ${QQ(lvLab(c, s.lev))} category had ${s.none === 'ev' ? 'no event' : 'no non-event'} (separation). If this variable defines ${QQ(o.yLab())}, remove it from the model; otherwise merge the category with a neighbouring one.`)); });
    acadTwoCodings(M.design.map(d => d.c)).forEach(([a, b]) => out.push(L(`${QQ(acadLab(a))} et ${QQ(acadLab(b))} semblent être deux codages de la même information : n'en garder qu'une dans le modèle.`, `${QQ(acadLab(a))} and ${QQ(acadLab(b))} appear to code the same information: keep only one in the model.`)));
    if (M.vif) M.design.forEach((d, i) => { if (M.vif[i] > 5) out.push(L(`Colinéarité : le facteur d'inflation de la variance de ${QQ(acadLab(d.c))} valait ${bF(M.vif[i], 1)} (seuil : 5).`, `Collinearity: the variance inflation factor of ${QQ(acadLab(d.c))} was ${bF(M.vif[i], 1)} (threshold: 5).`)); });
    if (M.main.fam === 'binomial' || M.main.fam === 'poisson') { const wd = [...new Set(M.terms.filter((tm, k) => !M.sep.has(k) && Number.isFinite(M.main.fit.se[k + 1]) && Math.exp(2 * M.main.q * M.main.fit.se[k + 1]) > 10).map(tm => tm.d))];
      if (wd.length) out.push(L(`IC très large pour ${wd.map(d => QQ(acadLab(d.c))).join(', ')} (borne supérieure plus de 10 fois la borne inférieure) : estimation peu précise.`, `Very wide CI for ${wd.map(d => QQ(acadLab(d.c))).join(', ')} (upper bound more than 10 times the lower bound): imprecise estimate.`)); }
    if (o.fam === 'binomial' && M.epv < 10) { const rq = QQ(`${o.yLab()} = ${M.rare === M.ev ? o.evLab() : o.nonLab()}`);
      out.push(L(`Le modèle comptait ${bF(M.epv, 1)} événements par paramètre (${fmt(M.rare, 0)} ${rq} pour ${nParF(M.terms.length)}, moins de 10) : les estimations peuvent être instables.`, `The model had ${bF(M.epv, 1)} events per parameter (${fmt(M.rare, 0)} ${rq} for ${nParE(M.terms.length)}, fewer than 10): estimates may be unstable.`)); }
    return out; };

  const point = () => { const st = state(), M = st.cur; if (M.empty) return [acadPoint({ id: 'em:model', titre: L('Modèle multivarié', 'Multivariable model'), level: 3, resultats: [L('Pas assez d\'observations complètes pour un modèle multivarié.', 'Not enough complete observations for a multivariable model.')], def: 'table' })];
    const m = st.prMain ? M.pr : M.hc3 && aMdl().hc3 !== false ? M.hc3 : M.main, { rows, forest } = tableOf(M, m), fr = aFr(), en = effName(m), nm = modelName(m), sc = aSemi();
    // Variance des résidus non constante (Breusch-Pagan) : phrase, et erreurs types classiques rappelées en note
    const bpS = M.bp ? `χ²(${M.bp.df}) = ${bF(M.bp.stat, 2)}${sc}${aP(M.bp.p)}` : '', hetero = M.hc3 ? (m.hc3 ? L(`La variance des résidus n'était pas constante (test de Breusch-Pagan : ${bpS}) ; les intervalles de confiance et les valeurs p reposent donc sur des erreurs types robustes HC3.`, `The residual variance was not constant (Breusch-Pagan test: ${bpS}); confidence intervals and p values therefore use HC3 robust standard errors.`)
      : L(`La variance des résidus n'était pas constante (test de Breusch-Pagan : ${bpS}) ; les erreurs types classiques ont toutefois été conservées à la demande de l'auteur.`, `The residual variance was not constant (Breusch-Pagan test: ${bpS}); classical standard errors were nevertheless kept at the author's request.`)) : '';
    const seCl = m.hc3 ? M.terms.map((tm, k) => `${QQ(acadLab(tm.d.c))}${tm.l !== null ? ` (${QQ(lvLab(tm.d.c, tm.l))})` : ''}${L(' : ', ': ')}${bF(unitOf(M, tm.d) * M.main.fit.se[k + 1], 2)}`).join(sc) : '';
    // Événements par paramètre : effectif de l'issue la plus rare (événement ou non-événement), comme dans le calcul
    const rareQ = QQ(`${o.yLab()} = ${M.rare === M.ev ? o.evLab() : o.nonLab()}`);
    const intro = fr ? `Le modèle (${nm}) a porté sur les ${fmt(M.n, 0)} observations complètes (${fmt(o.nTot - M.n, 0)} exclues pour données manquantes)${o.fam === 'binomial' ? ` ; l'issue la plus rare, ${rareQ}, comptait ${fmt(M.rare, 0)} observations pour ${nParF(M.terms.length)}, soit ${bF(M.epv, 1)} événements par paramètre` : ''}.`
      : `The model (${nm}) used the ${fmt(M.n, 0)} complete observations (${fmt(o.nTot - M.n, 0)} excluded for missing data)${o.fam === 'binomial' ? `; the rarer outcome, ${rareQ}, had ${fmt(M.rare, 0)} observations for ${nParE(M.terms.length)}, i.e. ${bF(M.epv, 1)} events per parameter` : ''}.`;
    const red = st.need ? (st.cur === st.reduced ? L(`Le modèle complet (${nParF(st.full.terms.length)}, n = ${fmt(st.full.n, 0)} observations complètes) comptant ${bF(st.full.epv, 1)} événements par paramètre (moins de 10), le modèle présenté a été réduit aux variables associées à p < 0,20 en analyse bivariée${Object.values(aForce()).some(Boolean) ? ' et aux variables gardées au titre des hypothèses' : ''} (${nParF(st.reduced.terms.length)}, n = ${fmt(st.reduced.n, 0)} observations complètes${st.reduced.n !== st.full.n ? ` ; l'écart vient des données manquantes des variables écartées` : ''}).`, `As the full model (${nParE(st.full.terms.length)}, n = ${fmt(st.full.n, 0)} complete observations) had ${bF(st.full.epv, 1)} events per parameter (fewer than 10), the model shown was reduced to the variables associated at p < 0.20 in bivariate analysis${Object.values(aForce()).some(Boolean) ? ' and the variables kept for the hypotheses' : ''} (${nParE(st.reduced.terms.length)}, n = ${fmt(st.reduced.n, 0)} complete observations${st.reduced.n !== st.full.n ? '; the difference comes from missing data in the removed variables' : ''}).`)
      : L(`Le modèle complet a été conservé${aMdl().full ? ' à la demande de l\'auteur' : ' (aucune réduction possible)'}, bien qu'il compte moins de 10 événements par paramètre${st.reduced ? ` (le modèle réduit aurait compté ${nParF(st.reduced.terms.length)} et n = ${fmt(st.reduced.n, 0)} observations complètes)` : ''}.`, `The full model was kept${aMdl().full ? ' at the author\'s request' : ' (no reduction possible)'}, although it has fewer than 10 events per parameter${st.reduced ? ` (the reduced model would have had ${nParE(st.reduced.terms.length)} and n = ${fmt(st.reduced.n, 0)} complete observations)` : ''}.`)) : '';
    const units = M.design.filter(d => !d.cat).map(d => `${QQ(acadLab(d.c))}${L(' : ', ': ')}${acadUnitTxt(unitOf(M, d))}`);
    const note = [m.robust ? L('RP : rapport de prévalence, régression de Poisson à variance robuste (sandwich HC0).', 'PR: prevalence ratio, Poisson regression with robust (HC0 sandwich) variance.') : m.fam === 'binomial' ? L('OR : rapport de cotes.', 'OR: odds ratio.') : m.fam === 'poisson' ? L('RT : rapport de taux.', 'RR: rate ratio.') : L('β : différence de la variable dépendante.', 'β: difference in the outcome.'),
      L('Réf. : modalité de référence (première modalité de l\'échelle, « Non » pour une variable binaire, sinon la plus fréquente).', 'Ref.: reference category (first category of the scale, "No" for a binary variable, otherwise the most frequent).'),
      m.hc3 ? L(`Erreurs types robustes HC3 (test de Breusch-Pagan : ${bpS}). Erreurs types classiques des coefficients ajustés : ${seCl}.`, `HC3 robust standard errors (Breusch-Pagan test: ${bpS}). Classical standard errors of the adjusted coefficients: ${seCl}.`) : '',
      M.ic && !m.robust ? L(`AIC : ${bF(M.ic.aic, 1)}${sc}BIC : ${bF(M.ic.bic, 1)}.`, `AIC: ${bF(M.ic.aic, 1)}; BIC: ${bF(M.ic.bic, 1)}.`) : '',
      crudeNote(M, en), units.length ? L('Variables continues, effet exprimé ', 'Continuous variables, effect expressed ') + units.join(sc) + '.' : '',
      M.sep.size ? L('« Non estimable » : séparation (voir ci-dessous).', '"Not estimable": separation (see below).') : '',
      o.S ? L(`Modèle pondéré, erreurs types par linéarisation, tests t à ${fmt(m.fit.dfD, 0)} degrés de liberté.`, `Weighted model, linearisation standard errors, t tests with ${fmt(m.fit.dfD, 0)} degrees of freedom.`) : '',
      st.need && st.cur === st.reduced ? L(`Variables écartées par la sélection (p bivarié ≥ 0,20) : ${st.dropped.map(c => `${QQ(acadLab(c))} (${aP(bivP[c.key])})`).join(', ')}.`, `Variables removed by the selection (bivariate p ≥ 0.20): ${st.dropped.map(c => `${QQ(acadLab(c))} (${aP(bivP[c.key])})`).join(', ')}.`) : ''].filter(Boolean).join(' ');
    const yL = o.fam === 'binomial' ? evQ() : QQ(o.yLab()), cap = (o.fam === 'binomial' ? L(`Facteurs associés à ${yL}`, `Factors associated with ${yL}`) : L(`Déterminants de ${yL}`, `Determinants of ${yL}`)) + ` : ${nm} (n = ${fmt(M.n, 0)})`;
    const fid = 'acForest', xl = m.robust ? L('Rapport de prévalence ajusté (échelle log)', 'Adjusted prevalence ratio (log scale)') : m.fam === 'binomial' ? L('Rapport de cotes ajusté (échelle log)', 'Adjusted odds ratio (log scale)') : L('Rapport de taux ajusté (échelle log)', 'Adjusted rate ratio (log scale)');
    const fig = m.fam === 'gaussian' && !m.robust ? null : { id: fid, caption: (m.robust ? L('Rapports de prévalence ajustés', 'Adjusted prevalence ratios') : m.fam === 'binomial' ? L('Rapports de cotes ajustés', 'Adjusted odds ratios') : L('Rapports de taux ajustés', 'Adjusted rate ratios')) + L(' et IC 95 % ', ' with 95% CI ') + `(${yL} ; n = ${fmt(M.n, 0)})`, html: acadForestSVG(forest, xl, fid), make: () => { } };
    // « Pourquoi ce modèle ? » (avenant n° 1, § 2.1)
    const whyM = m.robust ? L(`Régression de Poisson à variance robuste plutôt que logistique, car l'événement était fréquent (${aPc(M.ev / M.n)}, plus de 10 %) : le rapport de cotes aurait surestimé le rapport de prévalence.`, `Poisson regression with robust variance rather than logistic regression, because the event was common (${aPc(M.ev / M.n)}, above 10%): the odds ratio would have overstated the prevalence ratio.`)
      : m.fam === 'binomial' ? L('Régression logistique, car la variable dépendante est binaire.', 'Logistic regression, because the dependent variable is binary.')
      : m.fam === 'poisson' ? (m.nb ? L('Régression binomiale négative, car la variable dépendante est un comptage dont la variance dépassait la moyenne (surdispersion).', 'Negative binomial regression, because the dependent variable is a count whose variance exceeded its mean (overdispersion).') : L('Régression de Poisson, car la variable dépendante est un comptage.', 'Poisson regression, because the dependent variable is a count.'))
      : L('Régression linéaire, car la variable dépendante est quantitative.', 'Linear regression, because the dependent variable is quantitative.');
    const sum = forest.filter(f => !f.head && !f.ref && !f.ne && [f.est, f.lo, f.hi].every(Number.isFinite)).map(f => ({ lab: acadLab(f.tm.d.c), lev: f.tm.l !== null ? lvLab(f.tm.d.c, f.tm.l) : null, eff: effLab(m, true), est: f.est, lo: f.lo, hi: f.hi, p: f.p, lin: m.fam === 'gaussian' && !m.robust }));
    return [acadPoint({ id: 'em:model', titre: cap.split(' : ')[0], level: 3, resultats: [intro, red].concat(sentences(M, m, forest), [hetero, whyM]).filter(Boolean), prudence: alerts(M), def: 'both', _sum: sum, r: { k: 'model', M, m, o, st, xl, head: [L('Variable', 'Variable'), `${en} ${L('brut', 'crude')} (${L('IC 95 %', '95% CI')})`, 'p', `${en} ${L('ajusté', 'adjusted')} (${L('IC 95 %', '95% CI')})`, 'p'] },
      table: { caption: cap, head: [L('Variable', 'Variable'), `${en} ${L('brut', 'crude')} (${L('IC 95 %', '95% CI')})`, 'p', `${en} ${L('ajusté', 'adjusted')} (${L('IC 95 %', '95% CI')})`, 'p'], rows, note }, fig })]; };

  // Complément : rapports de prévalence (ou OR si le RP est le modèle principal), qualité du modèle
  const complement = () => { const st = state(), M = st.cur; if (M.empty || !M.pr) return [];
    const m = st.prMain ? M.main : M.pr, { rows } = tableOf(M, m), why = st.prMain ? L(`Rapports de cotes de la régression logistique, pour comparaison.`, `Odds ratios from the logistic regression, for comparison.`)
      : L(`L'événement étant fréquent (${aPc(M.prev)}), le rapport de cotes s'écarte du rapport de prévalence et l'exagère ; les rapports de prévalence ajustés, estimés par une régression de Poisson à variance robuste (Zou, 2004), sont présentés ci-dessous.`, `As the event is frequent (${aPc(M.prev)}), the odds ratio departs from (and exaggerates) the prevalence ratio; adjusted prevalence ratios, estimated by Poisson regression with robust variance (Zou, 2004), are shown below.`);
    return [{ p: why, _pid: 'em:complement' }, { _pid: 'em:complement', table: { caption: (st.prMain ? L('Rapports de cotes (régression logistique)', 'Odds ratios (logistic regression)') : L('Rapports de prévalence (régression de Poisson à variance robuste)', 'Prevalence ratios (Poisson regression with robust variance)')) + ` (n = ${fmt(M.n, 0)})`,
      head: [L('Variable', 'Variable'), `${effName(m)} ${L('brut', 'crude')} (${L('IC 95 %', '95% CI')})`, 'p', `${effName(m)} ${L('ajusté', 'adjusted')} (${L('IC 95 %', '95% CI')})`, 'p'], rows,
      note: [st.prMain ? L('OR : rapport de cotes.', 'OR: odds ratio.') : L('RP : rapport de prévalence ; variance robuste (sandwich HC0).', 'PR: prevalence ratio; robust (HC0 sandwich) variance.'), crudeNote(M, effName(m))].filter(Boolean).join(' ') } }]; };
  const quality = () => { const st = state(), M = st.cur; if (M.empty) return []; const sc = aSemi(), out = [];
    if (o.fam === 'binomial' && M.roc) { const A = M.roc.auc; out.push(L(`La discrimination du modèle était ${A >= 0.8 ? 'bonne' : A >= 0.7 ? 'acceptable' : 'faible'} (aire sous la courbe ROC : ${bF(A, 2)}${sc}IC 95 % : ${bCI(M.roc.ci[0], M.roc.ci[1])})`, `Model discrimination was ${A >= 0.8 ? 'good' : A >= 0.7 ? 'acceptable' : 'poor'} (area under the ROC curve: ${bF(A, 2)}; 95% CI: ${bCI(M.roc.ci[0], M.roc.ci[1])})`)
      + (M.hl ? L(` et le test de Hosmer-Lemeshow ${M.hl.p >= 0.05 ? 'ne mettait pas en évidence de défaut de calibration' : 'suggérait un défaut de calibration'} (χ²(${M.hl.df}) = ${bF(M.hl.stat, 2)}${sc}${aP(M.hl.p)}).`, ` and the Hosmer-Lemeshow test ${M.hl.p >= 0.05 ? 'showed no lack of calibration' : 'suggested a lack of calibration'} (χ²(${M.hl.df}) = ${bF(M.hl.stat, 2)}; ${aP(M.hl.p)}).`) : '.')); }
    if (st.lr) { const T = st.lr, s = `χ²(${T.df}) = ${bF(T.stat, 2)}${sc}${aP(T.p)}${sc}${L('AIC : ', 'AIC: ')}${bF(T.aic0, 1)} ${L('contre', 'vs')} ${bF(T.aic1, 1)}`;
      out.push((T.p < 0.05 ? L(`Sur les mêmes ${fmt(T.n, 0)} observations complètes, le modèle complet s'ajustait mieux que le modèle réduit (test du rapport de vraisemblance : ${s}) : les variables écartées apportaient une information.`, `On the same ${fmt(T.n, 0)} complete observations, the full model fitted better than the reduced model (likelihood ratio test: ${s}): the removed variables carried information.`)
        : L(`Sur les mêmes ${fmt(T.n, 0)} observations complètes, le modèle réduit ne s'ajustait pas moins bien que le modèle complet (test du rapport de vraisemblance : ${s}).`, `On the same ${fmt(T.n, 0)} complete observations, the reduced model did not fit worse than the full model (likelihood ratio test: ${s}).`))
        + ' ' + L('Ce test, fait après une sélection des variables guidée par les données, n\'a qu\'une valeur indicative.', 'As it follows a data-driven selection of variables, this test is only indicative.')); }
    if (M.bp && !M.hc3) out.push(L(`Le test de Breusch-Pagan ne mettait pas en évidence de variance non constante des résidus (χ²(${M.bp.df}) = ${bF(M.bp.stat, 2)}${sc}${aP(M.bp.p)}).`, `The Breusch-Pagan test showed no evidence of non-constant residual variance (χ²(${M.bp.df}) = ${bF(M.bp.stat, 2)}; ${aP(M.bp.p)}).`));
    if (o.fam === 'gaussian') out.push(L(`Le modèle expliquait ${aPc(M.r2a)} de la variance de ${QQ(o.yLab())} (R² ajusté).`, `The model explained ${aPc(M.r2a)} of the variance of ${QQ(o.yLab())} (adjusted R²).`));
    if (M.vif) { const mx = Math.max(...M.vif); if (mx <= 5) out.push(L(`Aucun facteur d'inflation de la variance ne dépassait 5 (maximum : ${bF(mx, 2)}).`, `No variance inflation factor exceeded 5 (maximum: ${bF(mx, 2)}).`)); }
    return out.length ? [{ p: out.join(' ') }] : []; };
  // Réglages : modèle complet ou réduit, RP comme modèle principal, variables gardées, unités des variables continues
  const controls = () => { const st = state(), M = st.cur, fu = st.full, parts = [];
    if (st.need && st.reduced) parts.push(`<label><input type="checkbox" class="acMdl" data-k="full"${aMdl().full ? ' checked' : ''}> ${L('Utiliser le modèle complet (toutes les variables), malgré moins de 10 événements par paramètre', 'Use the full model (all variables), despite fewer than 10 events per parameter')}</label>`);
    if (!M.empty && M.hc3) parts.push(`<label><input type="checkbox" class="acMdl" data-k="hc3"${aMdl().hc3 !== false ? ' checked' : ''}> ${L('Erreurs types robustes HC3 (variance des résidus non constante, test de Breusch-Pagan significatif)', 'HC3 robust standard errors (non-constant residual variance, significant Breusch-Pagan test)')}</label>`);
    if (!M.empty && M.pr) parts.push(`<label><input type="checkbox" class="acMdl" data-k="pr"${aMdl().pr ? ' checked' : ''}> ${L('Rapport de prévalence (Poisson à variance robuste) comme modèle principal', 'Prevalence ratio (Poisson with robust variance) as the main model')}</label>`);
    if (st.need) parts.push(acadDet('mdl:force', L('Variables gardées dans le modèle au titre des hypothèses', 'Variables kept in the model for the hypotheses'), `<div class="acValGrid">${o.Xs.map(c => `<label><input type="checkbox" class="acForce" data-k="${esc(norm(c.key))}"${aForce()[norm(c.key)] ? ' checked' : ''}> ${esc(acadLab(c))} <span>${Number.isFinite(bivP[c.key]) ? aP(bivP[c.key]) : ''}</span></label>`).join('')}</div>`));
    if (ordn) parts.push(ordn.controls().replace(/^<div>|<\/div>$/g, ''));
    const nums = fu.empty ? [] : fu.design.filter(d => !d.cat); if (nums.length) parts.push(acadDet('mdl:unit', L('Unité des variables continues (effet exprimé pour cette augmentation)', 'Unit of continuous variables (effect expressed per this increase)'),
      `<div class="acValGrid">${nums.map(d => { const x = fu.idx.map(i => numv(d.c.raw[i])), a = acadUnitAuto(x); return `<label><span>${esc(acadLab(d.c))}</span><input class="acUnit" data-k="${esc(norm(d.c.key))}" type="text" value="${esc(aUnits()[norm(d.c.key)] || '')}" placeholder="${fmt(a, acadUnitDec(a))} (${L('auto', 'auto')})"></label>`; }).join('')}</div>`));
    return parts.length ? [{ html: `<div class="noprint acBar acMdlBar">${parts.map(p => `<div>${p}</div>`).join('')}</div>` }] : []; };
  // Méthodes : seulement ce qui a été fait
  const methods = () => { const st = state(), M = st.cur; if (M.empty) return []; const m = M.main, out = [], mn = modelName(m);
    out.push(L(`Les facteurs associés à ${o.fam === 'binomial' ? evQ() : QQ(o.yLab())} ont été estimés par ${mn} (${o.fam === 'binomial' ? 'rapports de cotes bruts et ajustés' : o.fam === 'poisson' ? 'rapports de taux bruts et ajustés' : 'coefficients bruts et ajustés'}, avec leur IC à 95 %), sur les observations complètes.`, `Factors associated with ${o.fam === 'binomial' ? evQ() : QQ(o.yLab())} were estimated by ${mn} (crude and adjusted ${o.fam === 'binomial' ? 'odds ratios' : o.fam === 'poisson' ? 'rate ratios' : 'coefficients'}, with 95% CI), on complete observations.`));
    if (M.design.some(d => !d.cat)) out.push(L('Pour chaque variable continue, l\'effet a été exprimé pour une augmentation lisible (puissance de 10 la plus proche de deux écarts-types), précisée sous le tableau.', 'For each continuous variable, the effect was expressed per a readable increase (the power of 10 closest to two standard deviations), given below the table.'));
    if (o.fam === 'binomial') out.push(L('Le nombre d\'événements par paramètre (issue la plus rare) a été calculé (Peduzzi et al., 1996)', 'The number of events per parameter (rarer outcome) was computed (Peduzzi et al., 1996)')
      + (st.need ? (st.cur === st.reduced ? L(` ; comme il était inférieur à 10, le modèle a été restreint aux variables associées à p < 0,20 en analyse bivariée${Object.values(aForce()).some(Boolean) ? ', et aux variables gardées au titre des hypothèses de l\'étude' : ''}.`, `; as it was below 10, the model was restricted to the variables associated at p < 0.20 in bivariate analysis${Object.values(aForce()).some(Boolean) ? ', and to the variables kept for the study hypotheses' : ''}.`)
        : L(' ; bien qu\'il soit inférieur à 10, le modèle complet a été conservé.', '; although it was below 10, the full model was kept.')) : '.'));
    out.push(L('La colinéarité a été appréciée par le facteur d\'inflation de la variance (seuil : 5).', 'Collinearity was assessed with the variance inflation factor (threshold: 5).'));
    if (M.ic) out.push(L('L\'ajustement du modèle a été résumé par les critères d\'information d\'Akaike (AIC ; Akaike, 1974) et bayésien (BIC ; Schwarz, 1978), plus petits pour un meilleur compromis entre ajustement et nombre de paramètres.', 'Model fit was summarised by the Akaike (AIC; Akaike, 1974) and Bayesian (BIC; Schwarz, 1978) information criteria, smaller values indicating a better balance between fit and number of parameters.'));
    if (st.lr) out.push(L('Le modèle réduit et le modèle complet ont été réestimés sur les mêmes observations (cas complets du modèle complet) et comparés par le test du rapport de vraisemblance (Wilks, 1938).', 'The reduced and full models were re-estimated on the same observations (complete cases of the full model) and compared with the likelihood ratio test (Wilks, 1938).'));
    if (M.bp) out.push(L('L\'homogénéité de la variance des résidus a été vérifiée par le test de Breusch-Pagan, dans sa version studentisée (Breusch et Pagan, 1979)', 'Homogeneity of the residual variance was checked with the Breusch-Pagan test, in its studentised form (Breusch and Pagan, 1979)')
      + (!M.hc3 ? '.' : aMdl().hc3 !== false ? L(' ; ce test étant significatif, les erreurs types ont été remplacées par des erreurs types robustes HC3 (MacKinnon et White, 1985 ; Long et Ervin, 2000), les erreurs types classiques étant rappelées sous le tableau.', '; as this test was significant, standard errors were replaced by HC3 robust standard errors (MacKinnon and White, 1985; Long and Ervin, 2000), classical standard errors being given below the table.')
        : L(' ; bien que ce test soit significatif, les erreurs types classiques ont été conservées.', '; although this test was significant, classical standard errors were kept.')));
    if (o.fam === 'binomial') out.push(L(`La discrimination a été mesurée par l'aire sous la courbe ROC, avec son IC à 95 % (DeLong et al., 1988)${M.hl ? ', et la calibration par le test de Hosmer-Lemeshow (Hosmer et al., 2013)' : ''}.`, `Discrimination was measured by the area under the ROC curve, with its 95% CI (DeLong et al., 1988)${M.hl ? ', and calibration by the Hosmer-Lemeshow test (Hosmer et al., 2013)' : ''}.`));
    if (M.pr) out.push(st.prMain ? L('L\'événement dépassant 10 %, le modèle principal est une régression de Poisson à variance robuste, qui estime directement des rapports de prévalence (Zou, 2004) ; les rapports de cotes de la régression logistique sont donnés pour comparaison.', 'As the event exceeded 10%, the main model is a Poisson regression with robust variance, which directly estimates prevalence ratios (Zou, 2004); logistic regression odds ratios are given for comparison.')
      : L('L\'événement dépassant 10 %, des rapports de prévalence ajustés ont aussi été estimés par une régression de Poisson à variance robuste (Zou, 2004).', 'As the event exceeded 10%, adjusted prevalence ratios were also estimated by Poisson regression with robust variance (Zou, 2004).'));
    if (m.nb) out.push(L('En cas de surdispersion (rapport de dispersion > 1,5), une régression binomiale négative a remplacé la régression de Poisson.', 'With overdispersion (dispersion ratio > 1.5), negative binomial regression replaced Poisson regression.'));
    if (o.S) out.push(L('Les estimations du modèle ont été pondérées et leurs variances calculées par linéarisation de Taylor (Lumley, 2004).', 'Model estimates were weighted and their variances computed by Taylor linearisation (Lumley, 2004).'));
    return out; };
  const refs0 = () => { const st = state(), M = st.cur, r = []; if (M.empty) return r; if (o.fam === 'binomial') r.push('peduzzi', 'delong'); if (M.hl) r.push('hosmer'); if (M.pr) r.push('zou'); if (o.S) r.push('lumley'); if (M.main.nb) r.push('venables');
  if (M.ic) r.push('akaike', 'schwarz'); if (st.lr) r.push('wilks'); if (M.bp) r.push('breusch'); if (M.hc3 && aMdl().hc3 !== false) r.push('mackinnon', 'longervin'); return r; };
  // Analyse stratifiée de Mantel-Haenszel (p31_stratifie.js) : événement binaire, sans plan de sondage
  const mh = o.fam === 'binomial' && !o.S && typeof acadMH === 'function' ? acadMH(o) : null;
  // Régression ordinale (p33_ordinal.js) : variable dépendante ordonnée à 3–7 niveaux, sans plan de sondage
  const ordn = typeof acadOrdinal === 'function' ? acadOrdinal(o) : null, pts = acadLazy(point);
  return { src: [{ h: L('Analyse multivariée', 'Multivariable analysis') }, { bf: controls }, { lazy: pts }, { bf: complement }, { bf: quality }].concat(ordn ? ordn.src : [], mh ? mh.src : []),
    methods: () => methods().concat(ordn ? ordn.methods() : [], mh ? mh.methods() : []), refs: () => refs0().concat(ordn ? ordn.refs() : [], mh ? mh.refs() : []), state, points: pts, ord: ordn, mh }; }

/* ===== Réglages du modèle : on recalcule l'affichage ===== */
if (typeof document !== 'undefined' && document.addEventListener) document.addEventListener('change', e => { const t = e.target; if (!t || !t.classList) return; const k = t.dataset && t.dataset.k;
  if (t.classList.contains('acMdl')) { aMdl()[k] = t.checked; { const rp = acadRepOf(t), on = t.checked; if (typeof carnetAdd === 'function') carnetAdd(rp && rp.srcFile, 'model', () => L(k === 'full' ? (on ? 'Modèle complet demandé malgré moins de 10 événements par paramètre' : 'Retour au modèle réduit') : k === 'pr' ? (on ? 'Rapports de prévalence (Poisson à variance robuste) comme modèle principal' : 'Rapports de cotes comme modèle principal') : k === 'hc3' ? (on ? 'Erreurs types robustes HC3' : 'Erreurs types classiques gardées malgré le test de Breusch-Pagan') : `Réglage du modèle ${k} : ${on ? 'oui' : 'non'}`, k === 'full' ? (on ? 'Full model requested despite fewer than 10 events per parameter' : 'Back to the reduced model') : k === 'pr' ? (on ? 'Prevalence ratios (robust Poisson) as the main model' : 'Odds ratios as the main model') : k === 'hc3' ? (on ? 'HC3 robust standard errors' : 'Classical standard errors kept despite the Breusch-Pagan test') : `Model setting ${k}: ${on ? 'yes' : 'no'}`)); } acadSave(); acadRerender(t); }
  else if (t.classList.contains('acForce')) { aForce()[k] = t.checked; { const rp = acadRepOf(t), on = t.checked; if (typeof carnetAdd === 'function') carnetAdd(rp && rp.srcFile, 'model', () => L(`Variable « ${carnetVarOf(rp, k)} » ${on ? 'gardée' : 'n\'est plus gardée'} dans le modèle au titre des hypothèses`, `Variable "${carnetVarOf(rp, k)}" ${on ? 'kept' : 'no longer kept'} in the model for the hypotheses`)); } ACAD_OPEN.add('mdl:force'); acadSave(); acadRerender(t); }
  else if (t.classList.contains('acUnit')) { const v = t.value.trim(); if (v) aUnits()[k] = v; else delete aUnits()[k]; { const rp = acadRepOf(t); if (typeof carnetAdd === 'function') carnetAdd(rp && rp.srcFile, 'model', () => L(`Unité de « ${carnetVarOf(rp, k)} » : ${v || 'automatique'}`, `Unit of "${carnetVarOf(rp, k)}": ${v || 'automatic'}`)); } ACAD_OPEN.add('mdl:unit'); acadSave(); acadRerender(t); } });
