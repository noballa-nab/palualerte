/* ---------- PaluAlerte 4.4 : rapport académique, étape B1 : analyse bivariée (cahier des charges § 5.6) ----------
   - Ordre des modalités : ordre de l'échelle (Likert, niveau…), « Non »/0 en premier pour une variable binaire, sinon effectif décroissant ;
     la première modalité sert de référence (rapports de cotes bruts, modèle multivarié).
   - Question à choix multiple utilisée comme facteur : une variable Oui/Non par option.
   - Tableau de synthèse « style article » (une ligne par modalité : n, événement oui, événement non, p, OR brut) puis un point par variable
     (phrase de résultats au style article avec les libellés, tableau détaillé, figure) ; tests et tailles d'effet vérifiés contre R.
   Les calculs sont faits une seule fois (acadBivStats) ; le texte, qui dépend des libellés modifiables, est recomposé à chaque affichage. */

Object.assign(REFKEY, { palualerte: 'Maomou M. PaluAlerte', consort25: 'Hopewell S, Chan AW', trend: 'Des Jarlais DC', simel: 'Simel DL', laupacis: 'Laupacis A', altmannnt: 'Altman DG. Confidence intervals for the number', orenstein: 'Orenstein WA', ljung: 'Ljung GM', tukey77: 'Tukey JW. Exploratory', oecd08: 'Nardo M', filmer: 'Filmer D', kish65: 'Kish L. Survey sampling', akaike: 'Akaike H', schwarz: 'Schwarz G', wilks: 'Wilks SS', breusch: 'Breusch TS', mackinnon: 'MacKinnon JG', longervin: 'Long JS', games: 'Games PA', dunn: 'Dunn OJ', holm: 'Holm S', ffh: 'Freeman GH', welch51: 'Welch BL. On the comparison', smithson: 'Smithson M', tomczak: 'Tomczak M', cochran54: 'Cochran WG', armitage: 'Armitage P', hedges: 'Hedges LV', joanes: 'Joanes DN', kendall38: 'Kendall MG. A new measure', kendall45: 'Kendall MG. The treatment', newcombe: 'Newcombe RG. Interval estimation for the difference' });

/* ===== Ordre des modalités et modalité de référence ===== */
const B_NEG = /^(0|non|no|false|faux|absent|absente|negatif|negative|négatif|négative|non cité|not cited)$/i;
function acadLevels(c) { const cnt = {}; c.raw.forEach(v => { if (aFilled(v)) { const k = String(v).trim(); cnt[k] = (cnt[k] || 0) + 1; } }); const ks = Object.keys(cnt);
  if (ks.length === 2 && ks.some(k => B_NEG.test(k)) && !(ACAD.ord[norm(c.key)] && ACAD.ord[norm(c.key)].on)) return ks.sort((a, b) => B_NEG.test(b) - B_NEG.test(a));
  const oi = !['num', 'count', 'pop', 'year'].includes(c.type) ? acadOrd(c) : null; if (oi) return oi.levels.filter(l => ks.includes(l));
  if (ks.every(k => Number.isFinite(numv(k)))) return ks.sort((a, b) => numv(a) - numv(b));
  return ks.sort((a, b) => (aIsOther(a) - aIsOther(b)) || cnt[b] - cnt[a] || a.localeCompare(b)); }

/* ===== Choix multiple comme facteur : une variable Oui/Non par option ===== */
// libellé par défaut « Question : option », recalculé à chaque lecture (langue et libellés modifiables)
const bLabGet = c => Object.defineProperty(c, '_defLab', { get: () => acadMQ(c._mc) + L(' : ', ': ') + acadMOpt(c._mc, c._opt), enumerable: true });
function acadExpandMulti(Xs, allCols) { const MG = acadMultiGroups(allCols), out = [], yes = () => L('Oui', 'Yes'), no = () => L('Non', 'No');
  Xs.forEach(c => { const g = MG.byKey[c.key];
    if (!g) return out.push(c);
    if (g.kind === 'b') { if (!Object.values(g.optCol).includes(c)) return; const opt = Object.keys(g.optCol).find(k => g.optCol[k] === c);
      return out.push(bLabGet({ key: c.key + '__on', name: c.name, type: 'bin', _mc: g, _opt: opt, raw: c.raw.map(v => !aFilled(v) ? '' : MC_TRUE.test(String(v).trim()) ? yes() : no()) })); }
    g.opts.forEach(opt => out.push(bLabGet({ key: c.key + '__' + norm(opt), name: c.name + ' : ' + opt, type: 'bin', _mc: g, _opt: opt, raw: g.sets.map(s => !s ? '' : s.has(opt) ? yes() : no()) }))); });
  return out; }

// Libellé d'une modalité : Oui/Non (selon la langue) pour les options d'une question à choix multiple
const bVal = (c, l) => c._mc && (l === '1' || l === '0') && !(ACAD.vlab[norm(c.key)] || {})[l] ? (l === '1' ? L('Oui', 'Yes') : L('Non', 'No')) : acadVal(c, l);

/* ===== Calculs (une seule fois) ===== */
const B_NUM = c => ['num', 'count', 'pop', 'year'].includes(c.type);
const bDec = x => amtDec(x, Math.min(2, aDec(x) + 1));
// Option (avenant n° 1, § 2.3) : IC 95 % par bootstrap BCa de la différence de médianes entre deux groupes ; 2 000 rééchantillonnages
// faits séparément dans chaque groupe, graine fixée et affichée (2026 par défaut) ; résultats gardés en mémoire (calcul coûteux)
const ACAD_BOOT_MEMO = new Map(), bBootSeed = () => { const s = parseInt(ACAD.bootSeed, 10); return Number.isFinite(s) && s > 0 ? s : 2026; };
Object.assign(REFKEY, { efron: 'Efron B', campbell: 'Campbell MJ' });
// Seulement pour les comparaisons décrites par la médiane (test de Mann-Whitney)
function acadBootOn(P) { return !!ACAD.boot && P.has('mw'); }
function bBootDiff(key, a, b) { const seed = bBootSeed(), k = [key, seed, a.length, b.length, a[0], b[0]].join('|');
  if (!ACAD_BOOT_MEMO.has(k)) ACAD_BOOT_MEMO.set(k, bootBCa([a, b], g => quantile(g[0], 0.5) - quantile(g[1], 0.5), 2000, seed)); return ACAD_BOOT_MEMO.get(k); }
const bBootTxt = (bt, la, lb, dk) => { const ci = Number.isFinite(bt.lo) && Number.isFinite(bt.hi) ? L(`IC 95 % par bootstrap BCa : ${bF(bt.lo, dk)} à ${bF(bt.hi, dk)}`, `BCa bootstrap 95% CI: ${bF(bt.lo, dk)} to ${bF(bt.hi, dk)}`)
    : L('IC par bootstrap BCa non calculable : presque toutes les répliques donnent la même différence (valeurs très groupées)', 'BCa bootstrap CI not computable: nearly all replicates give the same difference (heavily tied values)');
  return L(`Différence de médianes (${bQ(la)} moins ${bQ(lb)}) : ${bF(bt.est, dk)} (${ci} ; ${fmt(bt.B, 0)} rééchantillonnages, graine ${bt.seed}).`, `Difference in medians (${bQ(la)} minus ${bQ(lb)}): ${bF(bt.est, dk)} (${ci}; ${fmt(bt.B, 0)} resamples, seed ${bt.seed}).`); };
// Échelle ordinale codée en chiffres (score, Likert 1–5…) : valeurs entières, 3 à 7 valeurs distinctes
const bOrdinal = v => { const u = new Set(v.filter(Number.isFinite)); return u.size >= 3 && u.size <= 7 && [...u].every(Number.isInteger); };
// « Pourquoi ce test ? » (avenant n° 1, § 2.1) : une phrase qui justifie le choix à partir des faits observés
function bWhy(r) { const w = r.why || {}, t = r.test, sk = x => bF(x, 2), fr = aFr();
  if (!t || t.name === 'none') return '';
  if (t.name === 'wald') return L('Test de Wald issu d\'une régression pondérée, car les données proviennent d\'une enquête avec plan de sondage (poids, grappes ou strates).', 'Wald test from a weighted regression, because the data come from a survey with a sampling design (weights, clusters or strata).');
  const cells = `${w.lt5} ${fr ? 'case' + (w.lt5 > 1 ? 's' : '') + ' sur' : 'of'} ${w.cells}`;
  switch (t.name) {
    case 'fisher': return L(`Test exact de Fisher, car un effectif attendu était inférieur à 5 (minimum : ${bF(w.min, 1)}).`, `Fisher's exact test, because an expected count was below 5 (minimum: ${bF(w.min, 1)}).`);
    case 'ffh': return L(`Test exact de Fisher-Freeman-Halton (20 000 simulations), car plus de 20 % des effectifs attendus étaient inférieurs à 5 (${cells} ; minimum : ${bF(w.min, 1)}).`, `Fisher-Freeman-Halton exact test (20,000 simulations), because more than 20% of expected counts were below 5 (${cells}; minimum: ${bF(w.min, 1)}).`);
    case 'chi2': return w.k === '2x2' ? L(`Test du khi-deux de Pearson, car tous les effectifs attendus étaient d'au moins 5 (minimum : ${bF(w.min, 1)}).`, `Pearson's chi-square test, because all expected counts were at least 5 (minimum: ${bF(w.min, 1)}).`)
      : L(`Test du khi-deux de Pearson, car 20 % au plus des effectifs attendus étaient inférieurs à 5 (${cells} ; minimum : ${bF(w.min, 1)}).`, `Pearson's chi-square test, because at most 20% of expected counts were below 5 (${cells}; minimum: ${bF(w.min, 1)}).`);
    case 't': case 'welchA': { const nm = t.name === 't' ? L('Test t de Welch', 'Welch\'s t test') : L('ANOVA de Welch', 'Welch\'s ANOVA');
      return L(`${nm}, car la distribution était peu asymétrique (coefficient d'asymétrie : ${sk(w.sk)}) et aucun petit groupe (moins de 15 observations) ne s'écartait de la loi normale ; la méthode de Welch ne suppose pas l'égalité des variances.`,
        `${nm}, because the distribution was not markedly skewed (skewness: ${sk(w.sk)}) and no small group (fewer than 15 observations) departed from normality; Welch's method does not assume equal variances.`); }
    case 'mw': case 'kw': { const nm = t.name === 'mw' ? L('Test de Mann-Whitney plutôt que t de Welch', 'Mann-Whitney test rather than Welch\'s t test') : L('Test de Kruskal-Wallis plutôt qu\'ANOVA de Welch', 'Kruskal-Wallis test rather than Welch\'s ANOVA');
      return w.why === 'small' ? L(`${nm}, car le groupe ${bQ(bVal(r.c, w.l) || w.l)} comptait moins de 15 observations (n = ${w.n}) et s'écartait de la loi normale (Shapiro-Wilk : ${aP(w.sw)}).`, `${nm}, because the ${bQ(bVal(r.c, w.l) || w.l)} group had fewer than 15 observations (n = ${w.n}) and departed from normality (Shapiro-Wilk: ${aP(w.sw)}).`)
        : L(`${nm}, car la distribution était asymétrique (coefficient d'asymétrie : ${sk(w.sk)}).`, `${nm}, because the distribution was skewed (skewness: ${sk(w.sk)}).`); }
    case 'pearson': return L(`Corrélation de Pearson, car les deux distributions étaient peu asymétriques (coefficients d'asymétrie : ${sk(w.xSk)} et ${sk(w.ySk)}).`, `Pearson correlation, because both distributions were not markedly skewed (skewness: ${sk(w.xSk)} and ${sk(w.ySk)}).`);
    case 'spearman': { const why = [Math.abs(w.xSk) > 1 || Math.abs(w.ySk) > 1 ? L(`une distribution était asymétrique (coefficients d'asymétrie : ${sk(w.xSk)} et ${sk(w.ySk)})`, `a distribution was skewed (skewness: ${sk(w.xSk)} and ${sk(w.ySk)})`) : '',
        w.xOrd || w.yOrd ? L('une variable est une échelle ordinale (3 à 7 valeurs entières)', 'a variable is an ordinal scale (3 to 7 integer values)') : ''].filter(Boolean).join(L(' et ', ' and '));
      return L(`Corrélation de Spearman plutôt que de Pearson, car ${why}.`, `Spearman correlation rather than Pearson, because ${why}.`); }
    default: return ''; } }
function acadBivStats(o) { // o : { Y, yv, yType ('bin' | 'num'), ev, Xs, S: { w, cl, st } | null }
  const { yv, S } = o, bin = o.yType === 'bin', idx = yv.map((_, i) => i).filter(i => Number.isFinite(yv[i]) && (!S || ((!S.w || Number.isFinite(S.w[i])) && (!S.cl || S.cl[i]))));
  const W = i => S && S.w ? S.w[i] : 1, sub = (a, ids) => ids.map(i => a[i]), design = ids => S ? [S.w ? sub(S.w, ids) : ids.map(() => 1), S.cl ? sub(S.cl, ids) : null, S.st ? sub(S.st, ids) : null] : [null, null, null];
  const fit = (X, y, ids, fam) => { const [w, cl, st] = design(ids); return S ? glm(X, y, fam, null, w, cl, st) : glm(X, y, fam); };
  const qOf = f => f.design && f.dfD ? tInv975(f.dfD) : 1.959963984540054, procs = new Set(), refs = new Set(), res = [];
  const yAll = sub(yv, idx), ySk = bin ? NaN : describe(yAll).skew, ySkew = !bin && Math.abs(ySk) > 1, yOrd = !bin && bOrdinal(yAll);
  // Avenant n° 1, § 2.1 : test non paramétrique si |asymétrie| > 1, ou si un groupe compte moins de 15 observations et s'écarte de la loi normale (Shapiro-Wilk p < 0,05)
  const npDec = (gs, labs, sk) => { refs.add('shapiro'); if (Math.abs(sk) > 1) return { np: true, why: 'skew', sk };
    for (let k = 0; k < gs.length; k++) if (gs[k].length < 15) { const sw = shapiroWilk(gs[k]); if (sw && sw.p < 0.05) return { np: true, why: 'small', sk, l: labs[k], n: gs[k].length, sw: sw.p }; }
    return { np: false, why: 'ok', sk, nMin: Math.min(...gs.map(g => g.length)) }; };
  o.Xs.forEach(c => { try {
    if (c._mc) procs.add('multi');
    if (!B_NUM(c)) { const ids = idx.filter(i => aFilled(c.raw[i])), lv0 = acadLevels(c).filter(l => ids.some(i => String(c.raw[i]).trim() === l)); if (lv0.length < 2) return;
      if (lv0.length > 12) return res.push({ c, skip: true, nLev: lv0.length });
      const lv = lv0, at = i => String(c.raw[i]).trim(), ids2 = ids.filter(i => lv.includes(at(i))), r = { c, kind: 'cat', lv, n: ids2.length };
      if (bin) { r.rows = lv.map(l => { const il = ids2.filter(i => at(i) === l), ev = il.filter(i => yv[i] === 1).length, n = il.length;
          let p = ev / n, lo, hi; if (S) { const sp = svyProp(il.map(i => yv[i]), il.map(W), S.cl ? il.map(i => S.cl[i]) : null, S.st ? il.map(i => S.st[i]) : null); p = sp.p; lo = sp.lo; hi = sp.hi; } else [lo, hi] = wilson(ev, n);
          return { l, n, ev, non: n - ev, p, lo, hi }; });
        // Variable ordonnée de plus de deux modalités (échelle, quintiles…) : test de tendance de Cochran-Armitage, scores 1, 2, 3…
        if (!S && lv.length >= 3 && acadOrd(c)) { r.trend = cochranArmitage(r.rows.map(q => q.ev), r.rows.map(q => q.n)); procs.add('trend'); refs.add('cochran54'); refs.add('armitage'); }
        const tab = r.rows.map(q => [q.ev, q.non]), f = fit(ids2.map(i => [1].concat(lv.slice(1).map(l => at(i) === l ? 1 : 0))), ids2.map(i => yv[i]), ids2, 'binomial'), q = qOf(f);
        r.rows.forEach((q0, k) => { if (!k) { q0.ref = true; return; } const ref = r.rows[0], sep = !q0.ev || !q0.non || !ref.ev || !ref.non;
          q0.or = sep ? NaN : Math.exp(f.beta[k]); q0.orLo = sep ? NaN : Math.exp(f.beta[k] - q * f.se[k]); q0.orHi = sep ? NaN : Math.exp(f.beta[k] + q * f.se[k]); q0.sep = sep; });
        procs.add('or');
        // Deux modalités : différence de proportions (modalité exposée moins référence) et IC 95 % de Newcombe
        if (!S && lv.length === 2) { r.diff = newcombeDiff(r.rows[1].ev, r.rows[1].n, r.rows[0].ev, r.rows[0].n); procs.add('diffP'); refs.add('newcombe'); }
        if (S) { const w = waldTest(f, lv.slice(1).map((_, k) => k + 1)); r.test = { name: 'wald', stat: w.stat, df: w.df1 || w.df, df2: w.df2, p: w.p }; procs.add('svy'); refs.add('lumley'); }
        else { const ct = chi2Test(tab), cv = cramerV(tab), ei = expectedInfo(tab); r.eff = { name: 'V', v: cv.V, lo: cv.lo, hi: cv.hi }; procs.add('V'); refs.add('cramer'); refs.add('smithson');
          r.why = { k: lv.length === 2 ? '2x2' : 'rxc', min: ei.min, lt5: ei.lt5, cells: ei.cells };
          // 2 × 2 : Fisher si un effectif attendu < 5 ; tableau plus grand : Fisher-Freeman-Halton si plus de 20 % des effectifs attendus < 5
          if (ei.min < 5 && lv.length === 2) { r.test = { name: 'fisher', p: fisher2x2(tab[0][0], tab[0][1], tab[1][0], tab[1][1]) }; procs.add('fisher'); }
          else if (lv.length > 2 && ei.share > 0.2) { r.test = { name: 'ffh', p: fisherMC(tab).p }; procs.add('ffh'); refs.add('ffh'); }
          else { r.test = { name: 'chi2', stat: ct.stat, df: ct.df, p: ct.p }; procs.add('chi2'); } } }
      else { const gs = lv.map(l => ids2.filter(i => at(i) === l).map(i => yv[i])); r.groups = lv.map((l, k) => ({ l, v: gs[k], d: describe(gs[k]) }));
        if (gs.some(g => g.length < 2)) return res.push(Object.assign(r, { np: ySkew, test: { name: 'none', p: NaN } }));
        const dn = npDec(gs, lv, ySk); r.np = dn.np; r.why = Object.assign({ k: lv.length === 2 ? 'g2' : 'g3' }, dn);
        if (S) { const f = fit(ids2.map(i => [1].concat(lv.slice(1).map(l => at(i) === l ? 1 : 0))), ids2.map(i => yv[i]), ids2, 'gaussian'), w = waldTest(f, lv.slice(1).map((_, k) => k + 1)); r.test = { name: 'wald', stat: w.stat, df: w.df1 || w.df, df2: w.df2, p: w.p }; procs.add('svy'); refs.add('lumley'); }
        else if (lv.length === 2 && !r.np) { const t = welchT(gs[1], gs[0]), d = cohenD(gs[1], gs[0]); r.test = { name: 't', stat: t.stat, df: t.df, p: t.p }; r.eff = { name: 'd', v: d.d, lo: d.lo, hi: d.hi }; procs.add('t'); refs.add('welch'); refs.add('cohen'); refs.add('hedges'); }
        else if (lv.length === 2) { const m = mwR(gs[1], gs[0]); r.test = { name: 'mw', stat: m.stat, p: m.p }; r.eff = { name: 'r', v: m.r }; procs.add('mw'); refs.add('mw'); refs.add('tomczak'); }
        else if (!r.np) { const a = welchAnova(gs); // ANOVA de Welch par défaut (ne suppose pas l'égalité des variances)
          r.test = { name: 'welchA', stat: a.stat, df: a.df1, df2: a.df2, p: a.p }; r.eff = { name: 'eta2', v: eta2(gs) }; procs.add('welchA'); refs.add('welch51');
          if (a.p < 0.05) { r.post = gamesHowell(gs, lv).map(x => ({ a: x.a, b: x.b, p: x.p })); procs.add('gh'); refs.add('games'); } }
        else { const kw = kruskal(gs); r.test = { name: 'kw', stat: kw.stat, df: kw.df, p: kw.p }; r.eff = { name: 'eps2', v: eps2KW(gs) }; procs.add('kw'); refs.add('kw'); refs.add('tomczak');
          if (kw.p < 0.05) { r.post = dunnHolm(gs, lv).map(x => ({ a: x.a, b: x.b, p: x.pAdj })); procs.add('dunn'); refs.add('dunn'); refs.add('holm'); } } }
      res.push(r); }
    else { const ids = idx.filter(i => Number.isFinite(numv(c.raw[i]))), x = ids.map(i => numv(c.raw[i])); if (ids.length < 5) return; const xSk = describe(x).skew, xSkew = Math.abs(xSk) > 1, r = { c, kind: 'num', n: ids.length, np: xSkew, x, dk: bDec(x) };
      if (bin) { const g1 = ids.filter(i => yv[i] === 1).map(i => numv(c.raw[i])), g0 = ids.filter(i => yv[i] === 0).map(i => numv(c.raw[i])); r.g1 = describe(g1); r.g0 = describe(g0); r.all = describe(x); r.v1 = g1; r.v0 = g0;
        const f = fit(ids.map(i => [1, numv(c.raw[i])]), ids.map(i => yv[i]), ids, 'binomial'), q = qOf(f); r.b = f.beta[1]; r.sb = f.se[1]; r.q = q; procs.add('or');
        if (S) { r.test = { name: 'wald', p: f.pval[1] }; procs.add('svy'); refs.add('lumley'); }
        else if (g1.length < 2 || g0.length < 2) r.test = { name: 'none', p: NaN };
        else { const dn = npDec([g1, g0], [o.evLab(), o.nonLab()], xSk); r.np = dn.np; r.why = Object.assign({ k: 'g2', grp: true }, dn);
          if (!dn.np) { const t = welchT(g1, g0), d = cohenD(g1, g0); r.test = { name: 't', stat: t.stat, df: t.df, p: t.p }; r.eff = { name: 'd', v: d.d, lo: d.lo, hi: d.hi }; procs.add('t'); refs.add('welch'); refs.add('cohen'); refs.add('hedges'); }
          else { const m = mwR(g1, g0); r.test = { name: 'mw', stat: m.stat, p: m.p }; r.eff = { name: 'r', v: m.r }; procs.add('mw'); refs.add('mw'); refs.add('tomczak'); } } }
      else { const y = ids.map(i => yv[i]), xOrd = bOrdinal(x); r.y = y; r.why = { k: 'cor', xSk, ySk, xOrd, yOrd };
        if (S) { const f = fit(ids.map(i => [1, numv(c.raw[i])]), y, ids, 'gaussian'); r.test = { name: 'wald', p: f.pval[1] }; procs.add('svy'); refs.add('lumley'); }
        // Pearson ; Spearman si une distribution est asymétrique ou si l'une des variables est une échelle ordinale (avenant n° 1, § 2.1)
        else if (!xSkew && !ySkew && !xOrd && !yOrd) { const pc = pearsonCI(x, y); r.test = { name: 'pearson', stat: pc.t, df: pc.df, p: pc.p }; r.eff = { name: 'rP', v: pc.r, lo: pc.lo, hi: pc.hi }; procs.add('pearson'); }
        else { const s = spearmanRho(x, y); r.test = { name: 'spearman', p: s.p }; r.eff = { name: 'rho', v: s.rho }; procs.add('spearman'); refs.add('spearman'); }
        // Tau-b de Kendall en plus : deux échelles ordinales, ou une variable à 10 valeurs distinctes ou moins (nombreux ex aequo)
        if (!S) { const kw = kendallWhy(x, y, xOrd, yOrd); if (kw) { r.kendall = Object.assign(kendallTauB(x, y), kw); procs.add('kendall'); refs.add('kendall38'); refs.add('kendall45'); } } }
      res.push(r); } } catch (e) { console.warn('bivariée', c.name, e); } });
  return { res, procs, refs, bin, ySkew, n: idx.length }; }

/* ===== Texte (recomposé à chaque affichage : libellés modifiables) ===== */
// OR brut d'une variable continue, exprimé pour l'unité lisible choisie (p30_multivarie.js)
const bORu = r => { const u = typeof acadUnit === 'function' ? acadUnit(r.c, r.x) : 1, sep = !(r.sb < 8); return { u, txt: sep ? L('non estimable', 'not estimable') : bOR(Math.exp(u * r.b), Math.exp(u * (r.b - r.q * r.sb)), Math.exp(u * (r.b + r.q * r.sb))) + ' ' + (typeof acadUnitTxt === 'function' ? acadUnitTxt(u) : L('par unité', 'per unit')) }; };
// Nombres : signe moins typographique ; intervalle à borne négative écrit « a à b » (le tiret serait ambigu)
const bQ = s => aQ(esc(s)), bF = (x, d) => Number.isFinite(x) ? fmt(x, d).replace(/^-(?=\d)/, '−') : '–', bCI = (lo, hi, d = 2) => lo < 0 || hi < 0 ? `${bF(lo, d)} ${L('à', 'to')} ${bF(hi, d)}` : `${bF(lo, d)}–${bF(hi, d)}`;
function bStatTxt(t) { const fr = aFr(), sc = aSemi();
  switch (t.name) {
    case 'chi2': return `χ²(${t.df}) = ${bF(t.stat, 1)}${sc}${aP(t.p)}`;
    case 'fisher': return `${L('test exact de Fisher', 'Fisher\'s exact test')}${sc}${aP(t.p)}`;
    case 'ffh': return `${L('test exact de Fisher-Freeman-Halton', 'Fisher-Freeman-Halton exact test')}${sc}${aP(t.p)}`;
    case 'wald': return `${L('test de Wald (plan de sondage)', 'Wald test (survey design)')}${sc}${aP(t.p)}`;
    case 't': return `t(${bF(t.df, 1)}) = ${bF(t.stat, 2)}${sc}${aP(t.p)}`;
    case 'mw': return `U = ${bF(t.stat, 0)}${sc}${aP(t.p)}`;
    case 'anova': case 'welchA': return `${t.name === 'welchA' ? L('F de Welch', 'Welch\'s F') : 'F'}(${t.df}${fr ? ' ; ' : ', '}${bF(t.df2, t.name === 'welchA' ? 1 : 0)}) = ${bF(t.stat, 2)}${sc}${aP(t.p)}`;
    case 'kw': return `H(${t.df}) = ${bF(t.stat, 2)}${sc}${aP(t.p)}`;
    case 'pearson': return aP(t.p); case 'spearman': return aP(t.p);
    default: return aP(t.p); } }
// d de Cohen : valeur absolue (IC retourné de même), le sens étant donné en clair (sense : « valeurs plus élevées … »)
function bEffTxt(e, withCI, sense) { if (!e) return ''; const neg = e.name === 'd' && e.v < 0, v = neg ? -e.v : e.v, lo = neg ? -e.hi : e.lo, hi = neg ? -e.lo : e.hi;
  const ci = withCI && Number.isFinite(lo) ? `${aSemi()}${L('IC 95 % : ', '95% CI: ')}${bCI(lo, hi)}` : '';
  return { V: `V = ${bF(v, 2)}`, d: `d = ${bF(v, 2)}`, r: `r = ${bF(v, 2)}`, eta2: `η² = ${bF(v, 3)}`, eps2: `ε² = ${bF(v, 3)}`, rP: `r = ${bF(v, 2)}`, rho: `ρ = ${bF(v, 2)}` }[e.name] + ci + (sense ? aSemi() + sense : ''); }
// Sens d'un d de Cohen : groupe aux valeurs les plus élevées (o : libellés de la variable dépendante)
const bDir = (r, o) => { const e = r.eff; if (!e || e.name !== 'd' || !Number.isFinite(e.v) || !o) return '';
  // Moyennes affichées égales (même arrondi) : on n'indique pas de groupe aux valeurs les plus élevées
  const dk = r.kind === 'cat' ? (Number.isFinite(o.yDk) ? o.yDk : 1) : r.dk, A = r.kind === 'cat' ? r.groups[1] && r.groups[1].d.mean : r.g1 && r.g1.mean, B = r.kind === 'cat' ? r.groups[0] && r.groups[0].d.mean : r.g0 && r.g0.mean;
  if (Number.isFinite(A) && Number.isFinite(B) && bF(A, dk) === bF(B, dk)) return '';
  if (r.kind === 'cat') { const g = e.v >= 0 ? r.groups[1] : r.groups[0], x = `${bQ(acadLab(r.c))} = ${bQ(bVal(r.c, g.l))}`; return L(`valeurs plus élevées en cas de ${x}`, `higher values when ${x}`); }
  const g = bQ(`${o.yLab()} = ${e.v >= 0 ? o.evLab() : o.nonLab()}`); return L(`valeurs plus élevées dans le groupe ${g}`, `higher values in the ${g} group`); };
const bOR = (or, lo, hi) => Number.isFinite(or) ? `${bF(or, 2)} (${bCI(lo, hi)})` : L('non estimable', 'not estimable');
const bCen = (d, np, dk) => np ? `${bF(d.median, dk)} [${bF(d.q1, dk)}–${bF(d.q3, dk)}]` : `${bF(d.mean, dk)} ± ${bF(d.sd, dk)}`;
const bCenWord = (np, a, b, dk, da, db) => np ? L(`médiane ${bF(da.median, dk)} contre ${bF(db.median, dk)}`, `median ${bF(da.median, dk)} vs ${bF(db.median, dk)}`) : L(`moyenne ${bF(da.mean, dk)} contre ${bF(db.mean, dk)}`, `mean ${bF(da.mean, dk)} vs ${bF(db.mean, dk)}`);
// Figure : proportion de l'événement par modalité, avec son IC 95 %
function acadPropFig(id, rows, ylab) { mkChart(id, { type: 'bar', data: { labels: rows.map(q => q.lab), datasets: [{ label: L('IC 95 %', '95% CI'), data: rows.map(q => [100 * q.lo, 100 * q.hi]), backgroundColor: COL.light, borderColor: COL.main, borderWidth: 1, barPercentage: 0.18 },
  { type: 'line', label: '%', data: rows.map(q => 100 * q.p), showLine: false, pointRadius: 5, backgroundColor: COL.main }] }, options: Object.assign(baseOpts('%', ''), { plugins: { legend: { display: false }, tooltip: { callbacks: { label: c => `${bF(100 * rows[c.dataIndex].p, 1)} % (${bF(100 * rows[c.dataIndex].lo, 1)}–${bF(100 * rows[c.dataIndex].hi, 1)})` } } }, scales: { y: { min: 0, title: { display: true, text: ylab } } } }) }, { caption: ylab }); }
function acadScatter(id, x, y, xl, yl) { mkChart(id, { type: 'scatter', data: { datasets: [{ data: x.map((v, i) => ({ x: v, y: y[i] })), pointRadius: 2.5, backgroundColor: 'rgba(31,78,121,.45)' }] },
  options: Object.assign(baseOpts(yl, xl), { plugins: { legend: { display: false } }, scales: { x: { type: 'linear', title: { display: true, text: xl }, ticks: { callback: acadTick } }, y: { title: { display: true, text: yl }, ticks: { callback: acadTick } } } }) }, { caption: yl + ' / ' + xl }); }

// Prudence automatique (cahier des charges § 6) pour un croisement : mêmes règles que la section « Éléments pour la discussion »
function bPrud(r, B) { const out = [], t = r.test;
  if (['fisher', 'ffh'].includes(t.name) || (r.rows || []).some(q => q.n < 30) || (r.groups || []).some(g => g.d.n < 30) || (r.kind === 'num' && B.bin && Math.min(r.g1.n, r.g0.n) < 30))
    out.push(L('Effectifs faibles (moins de 30 observations dans un groupe, ou effectif attendu inférieur à 5) : estimation imprécise.', 'Small numbers (fewer than 30 observations in a group, or an expected count below 5): imprecise estimate.'));
  if ((r.rows || []).some(q => q.hi - q.lo > 0.30 || (!q.ref && q.orHi / q.orLo > 10))) out.push(L('Intervalle de confiance très large (amplitude de plus de 30 points de pourcentage, ou borne supérieure de l\'OR plus de 10 fois la borne inférieure) : estimation peu précise.', 'Very wide confidence interval (more than 30 percentage points, or an OR upper bound more than 10 times the lower bound): imprecise estimate.'));
  if (!(t.p < 0.05)) out.push(L('L\'absence de différence significative ne prouve pas l\'absence d\'association (puissance limitée).', 'The absence of a significant difference does not prove the absence of an association (limited power).'));
  return out; }
function acadBivPoints(B, o) { const fr = aFr(), bin = B.bin, Y = o.Y, yLab = o.yLab(), evLab = o.evLab(), nonLab = o.nonLab(), pts = [], ev = `${yLab} = ${evLab}`, sc = aSemi();
  const done = B.res.filter(r => !r.skip && r.test), sig = done.filter(r => r.test.p < 0.05);
  const pm = bPadj(done), pmN = bPadjName(pm), nAdj = done.filter(r => r.pAdj !== undefined).length, sigA = sig.filter(r => r.pAdj < 0.05), lost = sig.filter(r => !(r.pAdj < 0.05));
  // 1. Tableau de synthèse ; colonne « p ajusté » juste après la colonne p, remplie sur la ligne du test
  const rows = [], pc = bin ? 4 : 3, pCell = x => aP(x).replace(/^p [=<>] ?/, m => m.includes('<') ? '< ' : m.includes('>') ? '> ' : '');
  const put = (row, r) => rows.push(pm ? row.slice(0, pc + 1).concat([r && r.pAdj !== undefined ? pCell(r.pAdj) : ''], row.slice(pc + 1)) : row);
  done.forEach(r => { const xl = esc(acadLab(r.c)), sup = r.test.name ? ` <sup>${{ chi2: 'a', fisher: 'b', ffh: 'c', wald: 'd', t: 'e', mw: 'f', anova: 'g', welchA: 'h', kw: 'i', pearson: 'j', spearman: 'k' }[r.test.name] || ''}</sup>` : '';
    if (r.kind === 'cat') { put([`<b>${xl}</b>`, '', '', '', pCell(r.test.p) + sup, bin ? '' : (r.eff ? bEffTxt(r.eff, false, bDir(r, o)) : '')].slice(0, bin ? 6 : 5), r);
      if (bin) r.rows.forEach(q => put(['&nbsp;&nbsp;' + esc(bVal(r.c, q.l)), fmt(q.n, 0), `${fmt(q.ev, 0)} (${bF(100 * q.p, 1)})`, `${fmt(q.non, 0)} (${bF(100 * (1 - q.p), 1)})`, '', q.ref ? L('1 (réf.)', '1 (ref.)') : bOR(q.or, q.orLo, q.orHi)]));
      else r.groups.forEach(g => put(['&nbsp;&nbsp;' + esc(bVal(r.c, g.l)), fmt(g.d.n, 0), bCen(g.d, B.ySkew, o.yDk), '', ''])); }
    else if (bin) put([`<b>${xl}</b>, ${r.np ? L('médiane [EIQ]', 'median [IQR]') : L('moyenne ± ET', 'mean ± SD')}`, fmt(r.n, 0), bCen(r.g1, r.np, r.dk), bCen(r.g0, r.np, r.dk), pCell(r.test.p) + sup, bORu(r).txt], r);
    else put([`<b>${xl}</b>`, fmt(r.n, 0), (r.eff ? bEffTxt(r.eff, r.eff.name === 'rP') : '–') + (r.kendall ? `${sc}τ<sub>b</sub> = ${bF(r.kendall.tau, 2)}` : ''), pCell(r.test.p) + sup, ''].slice(0, 5), r); });
  const used = [...new Set(done.map(r => r.test.name))], TN = { chi2: L('a khi-deux de Pearson', 'a Pearson\'s chi-square'), fisher: L('b test exact de Fisher', 'b Fisher\'s exact test'), ffh: L('c test exact de Fisher-Freeman-Halton (20 000 simulations)', 'c Fisher-Freeman-Halton exact test (20,000 simulations)'), wald: L('d test de Wald (plan de sondage)', 'd Wald test (survey design)'), t: L('e test t de Welch', 'e Welch\'s t test'), mw: L('f test de Mann-Whitney', 'f Mann-Whitney test'), anova: L('g ANOVA à un facteur', 'g one-way ANOVA'), welchA: L('h ANOVA de Welch', 'h Welch\'s ANOVA'), kw: L('i test de Kruskal-Wallis', 'i Kruskal-Wallis test'), pearson: L('j corrélation de Pearson', 'j Pearson correlation'), spearman: L('k corrélation de Spearman', 'k Spearman correlation') };
  const tests = used.filter(k => TN[k]).map(k => `<sup>${TN[k][0]}</sup> ${TN[k].slice(2)}`).join(sc);
  const head0 = bin ? [L('Caractéristique', 'Characteristic'), 'n', `${esc(ev)}<br>n (%)`, `${esc(yLab)} = ${esc(nonLab)}<br>n (%)`, 'p', L('OR brut (IC 95 %)', 'Crude OR (95% CI)')]
    : [L('Caractéristique', 'Characteristic'), 'n', `${esc(yLab)} : ${o.ySkew ? L('médiane [EIQ]', 'median [IQR]') : L('moyenne ± ET', 'mean ± SD')}`, 'p', L('Taille d\'effet', 'Effect size')];
  const head = pm ? head0.slice(0, pc + 1).concat([L('p ajusté', 'Adjusted p')], head0.slice(pc + 1)) : head0;
  const note = [bin ? L('Pourcentages en ligne : part de chaque issue dans la modalité.', 'Row percentages: share of each outcome within the category.') : '', B.res.some(r => r.kind === 'num') && bin ? L('Variables quantitatives : valeur dans chaque groupe de la variable dépendante.', 'Quantitative variables: value in each outcome group.') : '',
    bin ? L('OR brut : rapport de cotes de régression logistique à une variable, modalité de référence en premier ; « non estimable » : une modalité sans événement ou sans non-événement.', 'Crude OR: odds ratio from single-variable logistic regression, reference category first; "not estimable": a category without event or without non-event.') : '',
    o.S ? L('Effectifs non pondérés ; pourcentages et tests pondérés selon le plan de sondage.', 'Unweighted counts; weighted percentages and tests accounting for the survey design.') : '', tests ? L('Tests : ', 'Tests: ') + tests + '.' : '',
    pm ? (pm === 'bh' ? L(`p ajusté : correction de Benjamini et Hochberg (1995) sur les ${nAdj} tests du tableau (taux de fausses découvertes).`, `Adjusted p: Benjamini-Hochberg correction (1995) over the ${nAdj} tests of the table (false discovery rate).`) : L(`p ajusté : correction de Holm (1979) sur les ${nAdj} tests du tableau.`, `Adjusted p: Holm correction (1979) over the ${nAdj} tests of the table.`)) : '',
    B.res.filter(r => r.skip).map(r => L(`${esc(acadLab(r.c))} : ${r.nLev} modalités, non analysée (regroupez les modalités).`, `${esc(acadLab(r.c))}: ${r.nLev} categories, not analysed (group the categories).`)).join(' ')].filter(Boolean).join(' ');
  const sigL = sig.map(r => bQ(acadLab(r.c))), andL = a => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + L(' et ', ' and ') + a[a.length - 1];
  const r0 = sig.length ? (fr ? `En analyse bivariée, ${sig.length} des ${done.length} variables étudiées ${sig.length > 1 ? 'étaient associées' : 'était associée'} à ${bQ(bin ? ev : yLab)} au seuil de 5 % : ${andL(sigL)}.` : `In bivariate analysis, ${sig.length} of the ${done.length} variables studied ${sig.length > 1 ? 'were' : 'was'} associated with ${bQ(bin ? ev : yLab)} at the 5% level: ${andL(sigL)}.`)
    : L(`En analyse bivariée, aucune des ${done.length} variables étudiées n'était associée à ${bQ(bin ? ev : yLab)} au seuil de 5 %.`, `In bivariate analysis, none of the ${done.length} variables studied was associated with ${bQ(bin ? ev : yLab)} at the 5% level.`);
  const lostL = lost.map(r => bQ(acadLab(r.c)));
  const rA = pm && sig.length ? (sigA.length === sig.length ? L(`Après ajustement des valeurs p par la méthode de ${pmN} sur les ${nAdj} tests, ${sig.length > 1 ? 'toutes ces associations restaient significatives' : 'cette association restait significative'}.`, `After adjusting p values with the ${pmN} method over the ${nAdj} tests, ${sig.length > 1 ? 'all these associations remained significant' : 'this association remained significant'}.`)
    : !sigA.length ? L(`Après ajustement des valeurs p par la méthode de ${pmN} sur les ${nAdj} tests, ${sig.length > 1 ? 'aucune de ces associations ne restait significative' : 'cette association ne restait pas significative'}.`, `After adjusting p values with the ${pmN} method over the ${nAdj} tests, ${sig.length > 1 ? 'none of these associations remained significant' : 'this association no longer remained significant'}.`)
    : L(`Après ajustement des valeurs p par la méthode de ${pmN} sur les ${nAdj} tests, ${sigA.length > 1 ? sigA.length : 'une'} de ces associations ${sigA.length > 1 ? 'restaient significatives' : 'restait significative'} : ${andL(sigA.map(r => bQ(acadLab(r.c))))}.`, `After adjusting p values with the ${pmN} method over the ${nAdj} tests, ${sigA.length > 1 ? sigA.length : 'one'} of these associations remained significant: ${andL(sigA.map(r => bQ(acadLab(r.c))))}.`)) : '';
  const multi = pm ? (lost.length ? [L(`${lost.length > 1 ? 'Les associations avec' : 'L\'association avec'} ${andL(lostL)} ${lost.length > 1 ? 'n\'étaient significatives' : 'n\'était significative'} qu'avant ajustement pour comparaisons multiples : ${lost.length > 1 ? 'elles sont à considérer' : 'elle est à considérer'} comme exploratoire${lost.length > 1 ? 's' : ''}.`, `The association${lost.length > 1 ? 's' : ''} with ${andL(lostL)} ${lost.length > 1 ? 'were' : 'was'} significant only before adjustment for multiple comparisons: ${lost.length > 1 ? 'they' : 'it'} should be regarded as exploratory.`)] : [])
    : done.length > 5 ? [L(`${done.length} tests ont porté sur la même variable dépendante : le risque de faux positifs augmente ; une correction de Holm ou de Benjamini-Hochberg peut être appliquée, et les hypothèses définies avant l'analyse doivent être privilégiées.`, `${done.length} tests addressed the same outcome: the risk of false positives increases; a Holm or Benjamini-Hochberg correction can be applied, and hypotheses set before the analysis should be favoured.`)] : [];
  pts.push(acadPoint({ id: 'eb:synthese', titre: L(`Facteurs associés à ${bQ(bin ? ev : yLab)} en analyse bivariée`, `Factors associated with ${bQ(bin ? ev : yLab)} in bivariate analysis`), level: 3, resultats: [r0 + (rA ? ' ' + rA : '')], prudence: multi, def: 'table',
    table: { caption: L(`Caractéristiques de l'échantillon selon ${bQ(bin ? yLab : yLab)} et rapports de cotes bruts`, `Sample characteristics by ${bQ(yLab)} and crude odds ratios`).replace(bin ? '' : L(' et rapports de cotes bruts', ' and crude odds ratios'), '') + ` (n = ${fmt(B.n, 0)})`, head, rows, note } }));
  // 2. Un point par variable
  done.forEach(r => { const c = r.c, xl = acadLab(c), id = 'ebf_' + norm(c.key).slice(0, 40), t = r.test, s = t.p < 0.05, st = bStatTxt(t), ef = r.eff ? sc + bEffTxt(r.eff, ['V', 'd'].includes(r.eff.name), s ? '' : bDir(r, o)) : '', vl = l => bVal(c, l); let txt = '', table = null, fig = null;
    if (r.kind === 'cat' && bin) { const R = r.rows, hi = R.reduce((a, q) => q.p > a.p ? q : a, R[0]), lo = R.reduce((a, q) => q.p < a.p ? q : a, R[0]);
      // Deux modalités : la modalité exposée (la seconde) est décrite par rapport à la référence (la première), comme l'OR
      const ex = R[1], rf = R[0], exL = `${bQ(xl)} = ${bQ(vl(ex.l))}`;
      if (R.length === 2 && s) txt = fr ? `La proportion de ${bQ(ev)} était plus ${ex.p >= rf.p ? 'élevée' : 'faible'} en cas de ${exL} (${aPc(ex.p)} contre ${aPc(rf.p)} pour ${bQ(vl(rf.l))}, la référence${sc}${st}${ef}).` : `The proportion of ${bQ(ev)} was ${ex.p >= rf.p ? 'higher' : 'lower'} when ${exL} (${aPc(ex.p)} vs ${aPc(rf.p)} for ${bQ(vl(rf.l))}, the reference${sc}${st}${ef}).`;
      else if (R.length === 2) txt = fr ? `La proportion de ${bQ(ev)} ne différait pas de façon significative selon ${bQ(xl)} (${aPc(ex.p)} en cas de ${exL} contre ${aPc(rf.p)} pour ${bQ(vl(rf.l))}, la référence${sc}${st}${ef}).` : `The proportion of ${bQ(ev)} did not differ significantly by ${bQ(xl)} (${aPc(ex.p)} when ${exL} vs ${aPc(rf.p)} for ${bQ(vl(rf.l))}, the reference${sc}${st}${ef}).`;
      else if (s) txt = fr ? `La proportion de ${bQ(ev)} variait selon ${bQ(xl)} (${st}${ef}), de ${aPc(lo.p)} pour ${bQ(vl(lo.l))} à ${aPc(hi.p)} pour ${bQ(vl(hi.l))}.` : `The proportion of ${bQ(ev)} varied by ${bQ(xl)} (${st}${ef}), from ${aPc(lo.p)} for ${bQ(vl(lo.l))} to ${aPc(hi.p)} for ${bQ(vl(hi.l))}.`;
      else txt = fr ? `La proportion de ${bQ(ev)} ne différait pas de façon significative selon ${bQ(xl)} (de ${aPc(lo.p)} à ${aPc(hi.p)}${sc}${st}${ef}).` : `The proportion of ${bQ(ev)} did not differ significantly by ${bQ(xl)} (from ${aPc(lo.p)} to ${aPc(hi.p)}${sc}${st}${ef}).`;
      if (r.diff) { const D = r.diff; txt = txt.replace(/\.$/, L(`, soit une différence de ${bF(100 * D.d, 1)} ${aPts(100 * D.d)} (IC 95 % : ${bCI(100 * D.lo, 100 * D.hi, 1)}).`, `, a difference of ${bF(100 * D.d, 1)} ${aPts(100 * D.d)} (95% CI: ${bCI(100 * D.lo, 100 * D.hi, 1)}).`)); }
      const orS = R.filter(q => !q.ref && q.sep).map(q => bQ(vl(q.l))); if (orS.length) txt += ' ' + L(`Rapport de cotes non estimable pour ${orS.join(', ')} (aucun événement ou aucun non-événement dans la modalité ou dans la référence).`, `Odds ratio not estimable for ${orS.join(', ')} (no event or no non-event in the category or the reference).`);
      if (r.trend && Number.isFinite(r.trend.p)) { const tq = `χ²(1) = ${bF(r.trend.stat, 2)}${sc}${aP(r.trend.p)}`, up = r.trend.dir > 0, a0 = bQ(vl(R[0].l)), a1 = bQ(vl(R[R.length - 1].l));
        txt += ' ' + (r.trend.p < 0.05 ? L(`Le test de tendance de Cochran-Armitage montrait une ${up ? 'augmentation' : 'diminution'} régulière de cette proportion de ${a0} à ${a1} (${tq}).`, `The Cochran-Armitage trend test showed a steady ${up ? 'increase' : 'decrease'} in this proportion from ${a0} to ${a1} (${tq}).`)
          : L(`Le test de tendance de Cochran-Armitage ne mettait pas en évidence d'évolution régulière de cette proportion de ${a0} à ${a1} (${tq}).`, `The Cochran-Armitage trend test showed no steady change in this proportion from ${a0} to ${a1} (${tq}).`)); }
      table = { caption: L(`Proportion de ${bQ(ev)} selon ${bQ(xl)}`, `Proportion of ${bQ(ev)} by ${bQ(xl)}`), head: [esc(xl), 'n', L('Événements', 'Events'), `% (${L('IC 95 %', '95% CI')})`, L('OR brut (IC 95 %)', 'Crude OR (95% CI)')],
        rows: R.map(q => [esc(vl(q.l)), fmt(q.n, 0), fmt(q.ev, 0), `${bF(100 * q.p, 1)} (${aCI(q.lo, q.hi)})`, q.ref ? L('1 (réf.)', '1 (ref.)') : bOR(q.or, q.orLo, q.orHi)]),
        note: [st.replace(/^./, m => m.toUpperCase()) + (r.eff ? `${sc}${bEffTxt(r.eff, true, bDir(r, o))}` : '') + '.', r.diff ? L(`Différence de proportions (${bQ(vl(R[1].l))} moins ${bQ(vl(R[0].l))}) : ${bF(100 * r.diff.d, 1)} ${aPts(100 * r.diff.d)} (IC 95 % de Newcombe : ${bCI(100 * r.diff.lo, 100 * r.diff.hi, 1)}).`, `Difference in proportions (${bQ(vl(R[1].l))} minus ${bQ(vl(R[0].l))}): ${bF(100 * r.diff.d, 1)} ${aPts(100 * r.diff.d)} (Newcombe 95% CI: ${bCI(100 * r.diff.lo, 100 * r.diff.hi, 1)}).`) : '', r.trend && Number.isFinite(r.trend.p) ? L(`Tendance de Cochran-Armitage (scores 1 à ${R.length}, dans l'ordre des modalités) : χ²(1) = ${bF(r.trend.stat, 2)}${sc}${aP(r.trend.p)}.`, `Cochran-Armitage trend (scores 1 to ${R.length}, in category order): χ²(1) = ${bF(r.trend.stat, 2)}${sc}${aP(r.trend.p)}.`) : '', o.S ? L('% et IC pondérés.', 'Weighted % and CI.') : L('IC 95 % de Wilson.', 'Wilson 95% CI.')].filter(Boolean).join(' ') };
      const fr2 = R.map(q => ({ lab: `${vl(q.l)} (n = ${fmt(q.n, 0)})`, p: q.p, lo: q.lo, hi: q.hi }));
      fig = { id, caption: L(`Proportion de ${bQ(ev)} selon ${bQ(xl)} et IC 95 %`, `Proportion of ${bQ(ev)} by ${bQ(xl)} with 95% CI`), html: acadFigBox(id, 260), make: () => acadPropFig(id, fr2, `% ${ev}`) }; }
    else if (r.kind === 'cat') { const G = r.groups, dk = o.yDk, hi = G.reduce((a, g) => (r.np ? g.d.median > a.d.median : g.d.mean > a.d.mean) ? g : a, G[0]), lo = G.reduce((a, g) => (r.np ? g.d.median < a.d.median : g.d.mean < a.d.mean) ? g : a, G[0]);
      const cw = G.length === 2 ? bCenWord(r.np, null, null, dk, G[1].d, G[0].d) : bCenWord(r.np, null, null, dk, hi.d, lo.d);
      // Deux modalités : la modalité exposée (la seconde) par rapport à la référence (la première)
      const gE = G.length === 2 ? G[1] : null, gR = G[0], upE = gE && (r.np ? gE.d.median >= gR.d.median : gE.d.mean >= gR.d.mean);
      if (G.length === 2) txt = s ? (fr ? `Les valeurs de ${bQ(yLab)} étaient plus ${upE ? 'élevées' : 'faibles'} en cas de ${bQ(xl)} = ${bQ(vl(gE.l))} que pour ${bQ(vl(gR.l))}, la référence (${bCenWord(r.np, null, null, dk, gE.d, gR.d)}${sc}${st}${ef}).` : `Values of ${bQ(yLab)} were ${upE ? 'higher' : 'lower'} when ${bQ(xl)} = ${bQ(vl(gE.l))} than for ${bQ(vl(gR.l))}, the reference (${bCenWord(r.np, null, null, dk, gE.d, gR.d)}${sc}${st}${ef}).`)
        : (fr ? `Les valeurs de ${bQ(yLab)} ne différaient pas de façon significative selon ${bQ(xl)} (${cw}${sc}${st}${ef}).` : `Values of ${bQ(yLab)} did not differ significantly by ${bQ(xl)} (${cw}${sc}${st}${ef}).`);
      else { txt = s ? (fr ? `Les valeurs de ${bQ(yLab)} différaient selon ${bQ(xl)} (${st}${ef}), de ${bQ(vl(lo.l))} à ${bQ(vl(hi.l))} (${bCenWord(r.np, null, null, dk, lo.d, hi.d)}).` : `Values of ${bQ(yLab)} differed by ${bQ(xl)} (${st}${ef}), from ${bQ(vl(lo.l))} to ${bQ(vl(hi.l))} (${bCenWord(r.np, null, null, dk, lo.d, hi.d)}).`)
          : (fr ? `Les valeurs de ${bQ(yLab)} ne différaient pas de façon significative selon ${bQ(xl)} (${st}${ef}).` : `Values of ${bQ(yLab)} did not differ significantly by ${bQ(xl)} (${st}${ef}).`);
        if (r.post) { const ps = r.post.filter(x => x.p < 0.05), meth = t.name === 'kw' ? L('Dunn, correction de Holm', 'Dunn, Holm correction') : 'Games-Howell';
          txt += ' ' + (ps.length ? (fr ? `Les comparaisons deux à deux (${meth}) montraient une différence entre ${ps.map(x => `${bQ(vl(x.a))} et ${bQ(vl(x.b))} (${aP(x.p)})`).join(aSemi())}.` : `Pairwise comparisons (${meth}) showed a difference between ${ps.map(x => `${bQ(vl(x.a))} and ${bQ(vl(x.b))} (${aP(x.p)})`).join(aSemi())}.`)
            : L(`Aucune comparaison deux à deux (${meth}) n'était significative.`, `No pairwise comparison (${meth}) was significant.`)); } }
      if (G.length === 2 && ACAD.boot && !o.S && t.name === 'mw') txt += ' ' + bBootTxt(bBootDiff(c.key, G[1].v, G[0].v), vl(G[1].l), vl(G[0].l), dk);
      table = { caption: L(`${bQ(yLab)} selon ${bQ(xl)}`, `${bQ(yLab)} by ${bQ(xl)}`), head: [esc(xl), 'n', L('Moyenne ± ET', 'Mean ± SD'), L('Médiane [EIQ]', 'Median [IQR]')], rows: G.map(g => [esc(vl(g.l)), fmt(g.d.n, 0), bCen(g.d, false, dk), bCen(g.d, true, dk)]),
        note: st.replace(/^./, m => m.toUpperCase()) + (r.eff ? `${sc}${bEffTxt(r.eff, true, bDir(r, o))}` : '') + '.' };
      const gg = G.map(g => ({ l: vl(g.l), v: g.v })); fig = { id, caption: L(`${bQ(yLab)} selon ${bQ(xl)} (boîtes à moustaches)`, `${bQ(yLab)} by ${bQ(xl)} (box plots)`), html: acadFigBox(id, 280), make: () => boxChart(id, gg, yLab) }; }
    else if (bin) { const hiG = (r.np ? r.g1.median >= r.g0.median : r.g1.mean >= r.g0.mean), a = hiG ? r.g1 : r.g0, b = hiG ? r.g0 : r.g1, ga = hiG ? ev : `${yLab} = ${nonLab}`, gb = hiG ? `${yLab} = ${nonLab}` : ev, cw = bCenWord(r.np, null, null, r.dk, a, b);
      const same = bF(r.np ? a.median : a.mean, r.dk) === bF(r.np ? b.median : b.mean, r.dk);
      txt = s && same ? (fr ? `Les valeurs de ${bQ(xl)} différaient entre les groupes ${bQ(ev)} et ${bQ(`${yLab} = ${nonLab}`)} (${bCenWord(r.np, null, null, r.dk, r.g1, r.g0)}${sc}${st}${ef}), sans écart de ${r.np ? 'médiane' : 'moyenne'} visible à l'arrondi près.` : `Values of ${bQ(xl)} differed between the ${bQ(ev)} and ${bQ(`${yLab} = ${nonLab}`)} groups (${bCenWord(r.np, null, null, r.dk, r.g1, r.g0)}${sc}${st}${ef}), with no ${r.np ? 'median' : 'mean'} difference visible after rounding.`)
        : s ? (fr ? `Les valeurs de ${bQ(xl)} étaient plus élevées dans le groupe ${bQ(ga)} que dans le groupe ${bQ(gb)} (${cw}${sc}${st}${ef}).` : `Values of ${bQ(xl)} were higher in the ${bQ(ga)} group than in the ${bQ(gb)} group (${cw}${sc}${st}${ef}).`)
        : (fr ? `Les valeurs de ${bQ(xl)} ne différaient pas de façon significative entre les groupes ${bQ(ev)} et ${bQ(`${yLab} = ${nonLab}`)} (${bCenWord(r.np, null, null, r.dk, r.g1, r.g0)}${sc}${st}${ef}).` : `Values of ${bQ(xl)} did not differ significantly between the ${bQ(ev)} and ${bQ(`${yLab} = ${nonLab}`)} groups (${bCenWord(r.np, null, null, r.dk, r.g1, r.g0)}${sc}${st}${ef}).`);
      if (ACAD.boot && !o.S && t.name === 'mw') txt += ' ' + bBootTxt(bBootDiff(c.key, r.v1, r.v0), ev, `${yLab} = ${nonLab}`, r.dk);
      table = { caption: L(`${bQ(xl)} selon ${bQ(yLab)}`, `${bQ(xl)} by ${bQ(yLab)}`), head: [L('Groupe', 'Group'), 'n', L('Moyenne ± ET', 'Mean ± SD'), L('Médiane [EIQ]', 'Median [IQR]')], rows: [[esc(ev), fmt(r.g1.n, 0), bCen(r.g1, false, r.dk), bCen(r.g1, true, r.dk)], [esc(`${yLab} = ${nonLab}`), fmt(r.g0.n, 0), bCen(r.g0, false, r.dk), bCen(r.g0, true, r.dk)]],
        note: st.replace(/^./, m => m.toUpperCase()) + (r.eff ? `${sc}${bEffTxt(r.eff, true, bDir(r, o))}` : '') + `. ${L('OR brut', 'Crude OR')} : ${bORu(r).txt}.` };
      const gg = [{ l: evLab, v: r.v1 }, { l: nonLab, v: r.v0 }]; fig = { id, caption: L(`${bQ(xl)} selon ${bQ(yLab)} (boîtes à moustaches)`, `${bQ(xl)} by ${bQ(yLab)} (box plots)`), html: acadFigBox(id, 280), make: () => boxChart(id, gg, xl) }; }
    else { const e = r.eff, pos = e && e.v > 0, kd = r.kendall ? `${sc}${L('tau-b de Kendall', 'Kendall\'s tau-b')} = ${bF(r.kendall.tau, 2)}${sc}${aP(r.kendall.p)}` : '', w = e ? bEffTxt(e, e.name === 'rP') : '';
      txt = s ? (fr ? `${bQ(xl)} et ${bQ(yLab)} étaient corrélés ${pos ? 'positivement' : 'négativement'} (${w}${sc}${st}${kd}).` : `${bQ(xl)} and ${bQ(yLab)} were ${pos ? 'positively' : 'negatively'} correlated (${w}${sc}${st}${kd}).`)
        : (fr ? `${bQ(xl)} et ${bQ(yLab)} n'étaient pas corrélés de façon significative (${w ? w + sc : ''}${st}${kd}).` : `${bQ(xl)} and ${bQ(yLab)} were not significantly correlated (${w ? w + sc : ''}${st}${kd}).`);
      if (r.kendall) txt += ' ' + (r.kendall.why === 'ord' ? L('Le tau-b de Kendall est donné aussi, car les deux variables sont des échelles ordinales.', 'Kendall\'s tau-b is also given, because both variables are ordinal scales.') : L(`Le tau-b de Kendall est donné aussi, car ${bQ(r.kendall.side === 'x' ? xl : yLab)} ne compte que ${r.kendall.k} valeurs distinctes (nombreux ex aequo).`, `Kendall's tau-b is also given, because ${bQ(r.kendall.side === 'x' ? xl : yLab)} has only ${r.kendall.k} distinct values (many ties).`));
      const X0 = r.x, Y0 = r.y; fig = { id, caption: L(`${bQ(yLab)} en fonction de ${bQ(xl)} (n = ${fmt(r.n, 0)})`, `${bQ(yLab)} against ${bQ(xl)} (n = ${fmt(r.n, 0)})`), html: acadFigBox(id, 300), make: () => acadScatter(id, X0, Y0, xl, yLab) }; }
    if (s && r.pAdj !== undefined) txt += ' ' + (r.pAdj < 0.05 ? L(`Cette association restait significative après ajustement de ${pmN} pour comparaisons multiples (${bPadjTxt(r.pAdj)}).`, `This association remained significant after ${pmN} adjustment for multiple comparisons (${bPadjTxt(r.pAdj)}).`)
      : L(`Elle ne restait pas significative après ajustement de ${pmN} pour comparaisons multiples (${bPadjTxt(r.pAdj)}).`, `It was no longer significant after ${pmN} adjustment for multiple comparisons (${bPadjTxt(r.pAdj)}).`));
    pts.push(acadPoint({ id: 'eb:' + c.key, titre: esc(xl), level: 3, resultats: [txt, bWhy(r)].filter(Boolean), prudence: bPrud(r, B), def: fig ? 'fig' : 'table', table, fig, procs: [], refs: [] })); });
  return pts; }

/* ===== Valeurs p ajustées pour comparaisons multiples (avenant n° 6, lot 2) =====
   Réglage ACAD.padj : « auto » (défaut : Holm en article et en thèse, aucune en mémoire et ailleurs), « none », « holm » ou « bh ». */
function acadPadjMethod() { const v = ACAD.padj || 'auto'; if (v === 'holm' || v === 'bh') return v; if (v === 'none') return ''; return ['article', 'these'].includes(typeof acadNat === 'function' ? acadNat(null) : '') ? 'holm' : ''; }
const bPadjName = m => m === 'bh' ? L('Benjamini-Hochberg', 'Benjamini-Hochberg') : L('Holm', 'Holm');
// Ajuste les p des tests du tableau bivarié (seulement s'il y en a au moins deux) ; r.pAdj, ou undefined si aucun ajustement
function bPadj(done) { const pm = acadPadjMethod(), ok = done.filter(r => Number.isFinite(r.test.p)); done.forEach(r => { r.pAdj = undefined; });
  if (!pm || ok.length < 2) return ''; const a = (pm === 'bh' ? bhAdjustP : holmAdjust)(ok.map(r => r.test.p)); ok.forEach((r, i) => { r.pAdj = a[i]; }); return pm; }
const bPadjTxt = p => aP(p).replace(/^p/, L('p ajusté', 'adjusted p'));

/* ===== Phrases des Méthodes (seulement les procédures utilisées) ===== */
function acadBivMethods(P) { const out = [], fr = aFr();
  if (P.has('multi')) out.push(L('Pour l\'analyse des associations, chaque option d\'une question à choix multiple a été traitée comme une variable binaire (option citée ou non).', 'For association analyses, each option of a multiple-choice question was treated as a binary variable (option cited or not).'));
  // Synthèse des règles de choix des tests (avenant n° 1, § 2.1) ; chaque point d'analyse donne ensuite les faits propres à son cas
  if (['chi2', 'fisher', 'ffh', 't', 'mw', 'welchA', 'kw', 'pearson', 'spearman'].some(k => P.has(k))) out.push(L('Le test de chaque association a été choisi selon des règles fixées à l\'avance, rappelées dans chaque point d\'analyse avec les faits observés : test exact lorsque les effectifs attendus étaient faibles, test non paramétrique lorsque la distribution était asymétrique (coefficient d\'asymétrie supérieur à 1 en valeur absolue) ou qu\'un groupe de moins de 15 observations s\'écartait de la loi normale (test de Shapiro-Wilk, p < 0,05), méthodes de Welch qui ne supposent pas l\'égalité des variances dans les autres cas.',
    'The test for each association was chosen by rules set in advance, recalled in each analysis point with the observed facts: an exact test when expected counts were small, a nonparametric test when the distribution was skewed (absolute skewness above 1) or a group of fewer than 15 observations departed from normality (Shapiro-Wilk test, p < 0.05), and Welch\'s methods, which do not assume equal variances, otherwise.'));
  if (P.has('chi2') || P.has('fisher') || P.has('ffh')) { const ex = [P.has('fisher') ? L('test exact de Fisher pour un tableau 2 × 2 dont un effectif attendu était inférieur à 5', 'Fisher\'s exact test for a 2 × 2 table with an expected count below 5') : '', P.has('ffh') ? L('test exact de Fisher-Freeman-Halton, estimé par 20 000 simulations, pour un tableau plus grand dont plus de 20 % des effectifs attendus étaient inférieurs à 5 (Freeman et Halton, 1951)', 'Fisher-Freeman-Halton exact test, estimated by 20,000 simulations, for a larger table with more than 20% of expected counts below 5 (Freeman and Halton, 1951)') : ''].filter(Boolean).join(aFr() ? ' ; ' : '; ');
    out.push(L(`Les associations entre variables qualitatives ont été testées par le test du khi-deux de Pearson${ex ? `, ou par un test exact (${ex})` : ''}.`, `Associations between categorical variables were tested with Pearson's chi-square test${ex ? `, or an exact test (${ex})` : ''}.`)); }
  if (P.has('V')) out.push(L('Leur intensité a été mesurée par le V de Cramér (Cramér, 1946), avec un intervalle de confiance à 95 % fondé sur la loi du khi-deux non centrale (Smithson, 2003).', 'Their strength was measured by Cramér\'s V (Cramér, 1946), with a 95% confidence interval based on the noncentral chi-square distribution (Smithson, 2003).'));
  if (P.has('trend')) out.push(L('Pour une variable ordonnée de plus de deux modalités (échelle, ou classes de rang comme les quintiles), une évolution régulière de la proportion de l\'événement selon le rang des modalités (scores 1, 2, 3…) a été recherchée par le test de tendance de Cochran-Armitage (Cochran, 1954 ; Armitage, 1955).', 'For an ordered variable with more than two categories (a scale, or rank classes such as quintiles), a steady change in the proportion of the event across category ranks (scores 1, 2, 3…) was tested with the Cochran-Armitage trend test (Cochran, 1954; Armitage, 1955).'));
  if (P.has('diffP')) out.push(L('Pour deux variables binaires, la différence de proportions (en points de pourcentage) a été donnée avec son intervalle de confiance à 95 % de Newcombe, qui combine les intervalles de Wilson des deux groupes (méthode 10 ; Newcombe, 1998).', 'For two binary variables, the difference in proportions (in percentage points) was given with its Newcombe 95% confidence interval, which combines the Wilson intervals of both groups (method 10; Newcombe, 1998).'));
  if (P.has('or')) out.push(L('Les rapports de cotes bruts et leur IC à 95 % ont été estimés par régression logistique à une variable ; la modalité de référence était la première modalité de l\'échelle pour une variable ordonnée, « Non » pour une variable binaire et, sinon, la modalité la plus fréquente.', 'Crude odds ratios and their 95% CI were estimated by single-variable logistic regression; the reference category was the first category of the scale for an ordered variable, "No" for a binary variable and otherwise the most frequent category.'));
  const two = [P.has('t') ? L('le test t de Welch (Welch, 1947), avec le d de Cohen (Cohen, 1988), présenté en valeur absolue avec le groupe aux valeurs les plus élevées, et son IC à 95 % (Hedges et Olkin, 1985)', 'Welch\'s t test (Welch, 1947), with Cohen\'s d (Cohen, 1988), shown as an absolute value with the group having the higher values, and its 95% CI (Hedges and Olkin, 1985)') : '', P.has('mw') ? L('le test de Mann-Whitney (Mann et Whitney, 1947) dans les cas prévus par ces règles, avec r = |Z|/√N (Tomczak et Tomczak, 2014)', 'the Mann-Whitney test (Mann and Whitney, 1947) in the cases set by these rules, with r = |Z|/√N (Tomczak and Tomczak, 2014)') : ''].filter(Boolean);
  if (two.length) out.push(L(`Deux groupes ont été comparés par ${two.join(', ou par ')}.`, `Two groups were compared with ${two.join(', or with ')}.`));
  const more = [P.has('welchA') ? L(`l'ANOVA de Welch (Welch, 1951), avec η²${P.has('gh') ? ', suivie des comparaisons deux à deux de Games et Howell (1976)' : ''}`, `Welch's ANOVA (Welch, 1951), with η²${P.has('gh') ? ', followed by Games-Howell pairwise comparisons (1976)' : ''}`) : '',
    P.has('kw') ? L(`le test de Kruskal-Wallis (Kruskal et Wallis, 1952), avec ε² (Tomczak et Tomczak, 2014)${P.has('dunn') ? ', suivi des comparaisons de Dunn (1964) avec correction de Holm (1979)' : ''}`, `the Kruskal-Wallis test (Kruskal and Wallis, 1952), with ε² (Tomczak and Tomczak, 2014)${P.has('dunn') ? ', followed by Dunn\'s comparisons (1964) with Holm\'s correction (1979)' : ''}`) : ''].filter(Boolean);
  if (more.length) out.push(L(`Plus de deux groupes ont été comparés par ${more.join(', ou par ')}.`, `More than two groups were compared with ${more.join(', or with ')}.`));
  if (P.has('pearson') || P.has('spearman')) out.push(L(`La liaison entre deux variables quantitatives a été mesurée par ${[P.has('pearson') ? 'le coefficient de corrélation de Pearson, avec son IC à 95 % (transformation z de Fisher)' : '', P.has('spearman') ? 'le coefficient de Spearman lorsque l\'une des distributions était asymétrique ou que l\'une des variables était une échelle ordinale (3 à 7 valeurs entières)' : ''].filter(Boolean).join(', ou par ')}.`,
    `The relation between two quantitative variables was measured by ${[P.has('pearson') ? 'Pearson\'s correlation coefficient, with its 95% CI (Fisher\'s z transformation)' : '', P.has('spearman') ? 'Spearman\'s coefficient when either distribution was skewed or either variable was an ordinal scale (3 to 7 integer values)' : ''].filter(Boolean).join(', or by ')}.`));
  if (P.has('kendall')) out.push(L('Le tau-b de Kendall, qui tient compte des ex aequo (Kendall, 1938, 1945), a été ajouté au coefficient de corrélation lorsque les deux variables étaient des échelles ordinales ou que l\'une d\'elles comptait 10 valeurs distinctes ou moins ; sa valeur p repose sur l\'approximation normale.', 'Kendall\'s tau-b, which accounts for ties (Kendall, 1938, 1945), was added to the correlation coefficient when both variables were ordinal scales or either had 10 distinct values or fewer; its p value uses the normal approximation.'));
  if (acadBootOn(P) && !P.has('svy')) out.push(L(`La différence de médianes entre deux groupes a été accompagnée d'un intervalle de confiance à 95 % par bootstrap corrigé et accéléré (BCa ; Efron, 1987), avec 2 000 rééchantillonnages faits séparément dans chaque groupe et une graine fixée (${bBootSeed()}) pour que le calcul soit reproductible.`,
    `The difference in medians between two groups was given a bias-corrected and accelerated (BCa) bootstrap 95% confidence interval (Efron, 1987), with 2,000 resamples drawn separately within each group and a fixed seed (${bBootSeed()}) so that the computation is reproducible.`));
  { const pm = acadPadjMethod(); if (pm && P._nt >= 2) out.push(pm === 'bh' ? L(`Pour tenir compte des ${P._nt} tests faits sur la même variable dépendante, les valeurs p ont aussi été ajustées par la méthode de Benjamini et Hochberg (1995), qui contrôle le taux de fausses découvertes ; les résultats indiquent si chaque association reste significative après cet ajustement.`, `To account for the ${P._nt} tests performed on the same outcome, p values were also adjusted with the Benjamini-Hochberg method (1995), which controls the false discovery rate; the results state whether each association remains significant after this adjustment.`)
    : L(`Pour tenir compte des ${P._nt} tests faits sur la même variable dépendante, les valeurs p ont aussi été ajustées par la méthode séquentielle de Holm (1979), qui contrôle le risque d'au moins un faux positif ; les résultats indiquent si chaque association reste significative après cet ajustement.`, `To account for the ${P._nt} tests performed on the same outcome, p values were also adjusted with Holm's sequential method (1979), which controls the risk of at least one false positive; the results state whether each association remains significant after this adjustment.`)); }
  if (P.has('svy')) out.push(L('Avec un plan de sondage, chaque association a été testée par un test de Wald issu d\'une régression pondérée (Lumley, 2004) ; les tailles d\'effet non pondérées ne sont pas présentées.', 'With a survey design, each association was tested by a Wald test from a weighted regression (Lumley, 2004); unweighted effect sizes are not shown.'));
  return out; }

if (typeof document !== 'undefined' && document.addEventListener) document.addEventListener('change', e => { const t = e.target; if (!t || !t.classList) return;
  if (t.classList.contains('acBoot')) { ACAD.boot = t.checked; { const rp = acadRepOf(t), on = t.checked; if (typeof carnetAdd === 'function') carnetAdd(rp && rp.srcFile, 'report', () => L(on ? 'IC 95 % par bootstrap BCa ajoutés (différences de médianes)' : 'IC par bootstrap retirés', on ? 'BCa bootstrap 95% CIs added (differences in medians)' : 'Bootstrap CIs removed')); } acadSave(); acadRerender(t); }
  else if (t.classList.contains('acPadj')) { ACAD.padj = t.value; { const rp = acadRepOf(t), v = t.value; if (typeof carnetAdd === 'function') carnetAdd(rp && rp.srcFile, 'report', () => L(`Valeurs p ajustées : ${{ auto: 'automatique selon le format', none: 'aucune', holm: 'Holm', bh: 'Benjamini-Hochberg' }[v]}`, `Adjusted p values: ${{ auto: 'automatic by format', none: 'none', holm: 'Holm', bh: 'Benjamini-Hochberg' }[v]}`)); } acadSave(); acadRerender(t); }
  else if (t.classList.contains('acBootSeed')) { const v = parseInt(t.value, 10); if (v > 0) ACAD.bootSeed = v; else delete ACAD.bootSeed; acadSave(); acadRerender(t); } });

/* ===== Point d'entrée : analyse bivariée du rapport d'enquête ===== */
function acadBivar(o) { const B = acadBivStats(o), pts = acadLazy(() => acadBivPoints(B, o)); B.procs._nt = B.res.filter(r => !r.skip && r.test && Number.isFinite(r.test.p)).length;
  // Réglage : valeurs p ajustées (au moins deux tests)
  const padjCtl = () => B.procs._nt >= 2 ? [{ html: `<div class="noprint acBar"><label>${L('Valeurs p ajustées pour comparaisons multiples', 'p values adjusted for multiple comparisons')} <select class="acPadj">${[['auto', L(`automatique selon le format (${acadPadjMethod() ? bPadjName(acadPadjMethod()) : 'aucune'})`, `automatic by format (${acadPadjMethod() ? bPadjName(acadPadjMethod()) : 'none'})`)], ['none', L('aucune', 'none')], ['holm', 'Holm (1979)'], ['bh', 'Benjamini-Hochberg (1995)']].map(([k, v]) => `<option value="${k}"${(ACAD.padj || 'auto') === k ? ' selected' : ''}>${v}</option>`).join('')}</select></label>`
    + ` <span class="cap" style="margin:0">${L('Par défaut : Holm en article et en thèse, aucune en mémoire (analyse exploratoire).', 'Default: Holm in articles and doctoral theses, none in master\'s theses (exploratory analysis).')}</span></div>` }] : [];
  // Réglage : IC bootstrap BCa des différences de médianes (seulement s'il existe une comparaison de deux groupes, sans plan de sondage)
  const bootCtl = () => !o.S && B.procs.has('mw') ? [{ html: `<div class="noprint acBar"><label><input type="checkbox" class="acBoot"${ACAD.boot ? ' checked' : ''}> ${L('Ajouter l\'IC 95 % par bootstrap BCa des différences de médianes (2 000 rééchantillonnages)', 'Add the BCa bootstrap 95% CI of differences in medians (2,000 resamples)')}</label>`
    + ` <label>${L('graine', 'seed')} <input type="number" min="1" step="1" class="acBootSeed" value="${bBootSeed()}" style="width:6em"></label></div>` }] : [];
  return { src: [{ h: L('Analyse bivariée', 'Bivariate analysis') }, { bf: padjCtl }, { bf: bootCtl }, { lazy: pts }], procs: B.procs, refs: [...B.refs], stats: B, yLab: o.yLab, evLab: o.evLab, nonLab: o.nonLab, yDk: o.yDk }; }
