/* ---------- PaluAlerte 4.4 : rapport académique, étape B2b : analyse stratifiée de Mantel-Haenszel (avenant n° 1, § 2.2) ----------
   - Exposition binaire × événement binaire, stratifiés sur un facteur choisi par l'auteur (classe d'âge, district, type…).
   - OR de chaque strate (IC de Woolf), OR brut, OR commun de Mantel et Haenszel (1959) avec l'IC de Robins, Breslow et Greenland (1986),
     test de Mantel-Haenszel, test d'homogénéité de Breslow-Day avec la correction de Tarone (1985). Calculs : mantelHaenszel (p3b_stats2.js),
     vérifiés contre mantelhaen.test de R.
   - Lecture automatique : homogénéité rejetée (p < 0,05) → OR par strate et modification de l'effet, sans OR commun comme résumé ;
     sinon, comparaison de l'OR brut et de l'OR de Mantel-Haenszel (écart de plus de 10 % : confusion probable). */

Object.assign(REFKEY, { mantel: 'Mantel N', robins: 'Robins J', tarone: 'Tarone RE', breslowday: 'Breslow NE, Day NE. Statistical methods in cancer research. Volume I:' });
const aMH = () => (ACAD.mh = ACAD.mh || {});

function acadMH(o) { // o : { yv (0/1), Xs, yLab, evLab, nonLab, S }
  const cats = o.Xs.filter(c => !B_NUM(c)), lvOf = c => acadLevels(c), QQ = s => aQ(esc(s));
  const exC = cats.filter(c => lvOf(c).length === 2), stC = cats.filter(c => { const n = lvOf(c).length; return n >= 2 && n <= 10; });
  const find = (arr, k) => arr.find(c => norm(c.key) === k) || null;
  const pick = () => { const ex = find(exC, aMH().ex), st = find(stC, aMH().st); return ex && st && ex !== st ? { ex, st } : null; };
  let cacheK = null, cache = null;
  const calc = () => { const P = pick(); if (!P) return null; const k = JSON.stringify([aMH(), ACAD.vlab, ACAD.ord]); if (k === cacheK) return cache; cacheK = k;
    const { ex, st } = P, lvE = lvOf(ex), lvS = lvOf(st), at = (c, i) => String(c.raw[i]).trim();
    const ids = o.yv.map((_, i) => i).filter(i => (o.yv[i] === 0 || o.yv[i] === 1) && aFilled(ex.raw[i]) && aFilled(st.raw[i]) && lvE.includes(at(ex, i)) && lvS.includes(at(st, i)));
    const cnt = (ii, e, y) => ii.filter(i => at(ex, i) === e && o.yv[i] === y).length, E1 = lvE[1], E0 = lvE[0];
    const strata = lvS.map(s => { const ii = ids.filter(i => at(st, i) === s); return { s, n: ii.length, tab: [[cnt(ii, E1, 1), cnt(ii, E1, 0)], [cnt(ii, E0, 1), cnt(ii, E0, 0)]] }; }).filter(q => q.n > 1);
    if (strata.length < 2) return (cache = { P, few: true, n: ids.length });
    const r = mantelHaenszel(strata.map(q => q.tab)); return (cache = { P, E1, E0, strata, r, n: ids.length }); };

  const ev = () => `${o.yLab()} = ${o.evLab()}`;
  const point = () => { const C = calc(); if (!C) return [];
    const { ex, st } = C.P, xl = acadLab(ex), sl = acadLab(st), sc = aSemi(), fr = aFr(), titre = L(`Association entre ${QQ(xl)} et ${QQ(ev())}, stratifiée sur ${QQ(sl)}`, `Association between ${QQ(xl)} and ${QQ(ev())}, stratified by ${QQ(sl)}`);
    if (C.few) return [acadPoint({ id: 'emh:mh', titre, level: 3, resultats: [L(`Analyse stratifiée impossible : moins de deux strates de ${QQ(sl)} comptent des observations complètes.`, `Stratified analysis not possible: fewer than two strata of ${QQ(sl)} have complete observations.`)], def: 'table' })];
    const { r, strata } = C, e1 = bVal(ex, C.E1), e0 = bVal(ex, C.E0), or = (a, lo, hi) => Number.isFinite(a) ? `${bF(a, 2)} (${bCI(lo, hi)})` : L('non estimable', 'not estimable');
    const pct = (a, n) => n ? `${fmt(a, 0)}/${fmt(n, 0)} (${bF(aP100(a / n), 1)})` : '–', bd = r.bd, het = bd.p < 0.05;
    const rows = strata.map((q, k) => { const [[a, b], [c, d]] = q.tab, w = r.woolf[k]; return [esc(bVal(st, q.s)), fmt(q.n, 0), pct(a, a + b), pct(c, c + d), or(w.or, w.lo, w.hi)]; });
    const ct = strata.reduce((s, q) => [s[0] + q.tab[0][0], s[1] + q.tab[0][1], s[2] + q.tab[1][0], s[3] + q.tab[1][1]], [0, 0, 0, 0]);
    rows.push([`<b>${L('Ensemble (OR brut)', 'Overall (crude OR)')}</b>`, fmt(C.n, 0), pct(ct[0], ct[0] + ct[1]), pct(ct[2], ct[2] + ct[3]), or(r.crude.or, r.crude.lo, r.crude.hi)]);
    rows.push([`<b>${L('OR de Mantel-Haenszel', 'Mantel-Haenszel OR')}</b>`, '', '', '', het ? `<i>${L('non présenté (hétérogénéité)', 'not shown (heterogeneity)')}</i>` : or(r.or, r.lo, r.hi)]);
    const bdTxt = `${L('Breslow-Day avec correction de Tarone', 'Breslow-Day with Tarone\'s correction')} : χ²(${bd.df}) = ${bF(bd.tarone, 2)}${sc}${aP(bd.p)}`.replace(' : ', fr ? ' : ' : ': ');
    const mhTxt = `${L('test de Mantel-Haenszel', 'Mantel-Haenszel test')} : χ²(1) = ${bF(r.chi, 2)}${sc}${aP(r.p)}`.replace(' : ', fr ? ' : ' : ': ');
    const okS = strata.map((q, k) => ({ l: bVal(st, q.s), w: r.woolf[k] })).filter(x => Number.isFinite(x.w.or)), lo = okS.reduce((a, x) => !a || x.w.or < a.w.or ? x : a, null), hi = okS.reduce((a, x) => !a || x.w.or > a.w.or ? x : a, null);
    const res = [];
    if (het) res.push(L(`L'association entre ${QQ(xl)} et ${QQ(ev())} variait selon ${QQ(sl)} (${bdTxt}) : il s'agit d'une modification de l'effet (interaction), et l'OR commun n'est donc pas présenté comme résumé.`, `The association between ${QQ(xl)} and ${QQ(ev())} varied by ${QQ(sl)} (${bdTxt}): this indicates effect modification (interaction), so the common OR is not presented as a summary.`)
      + (lo && hi && lo !== hi ? ' ' + L(`L'OR de ${QQ(e1)} par rapport à ${QQ(e0)} allait de ${bF(lo.w.or, 2)} (IC 95 % : ${bCI(lo.w.lo, lo.w.hi)}) pour ${QQ(lo.l)} à ${bF(hi.w.or, 2)} (IC 95 % : ${bCI(hi.w.lo, hi.w.hi)}) pour ${QQ(hi.l)} ; les résultats doivent être présentés strate par strate.`, `The OR for ${QQ(e1)} versus ${QQ(e0)} ranged from ${bF(lo.w.or, 2)} (95% CI: ${bCI(lo.w.lo, lo.w.hi)}) for ${QQ(lo.l)} to ${bF(hi.w.or, 2)} (95% CI: ${bCI(hi.w.lo, hi.w.hi)}) for ${QQ(hi.l)}; results should be reported stratum by stratum.`) : ''));
    else { const dlt = Math.abs(r.crude.or - r.or) / r.or, conf = dlt > 0.10;
      res.push(L(`Après stratification sur ${QQ(sl)}, l'OR de ${QQ(ev())} pour ${QQ(e1)} par rapport à ${QQ(e0)} (${QQ(xl)}) était de ${bF(r.or, 2)} (IC 95 % : ${bCI(r.lo, r.hi)}${sc}${mhTxt}), contre un OR brut de ${bF(r.crude.or, 2)} (IC 95 % : ${bCI(r.crude.lo, r.crude.hi)}).`, `After stratification by ${QQ(sl)}, the OR of ${QQ(ev())} for ${QQ(e1)} versus ${QQ(e0)} (${QQ(xl)}) was ${bF(r.or, 2)} (95% CI: ${bCI(r.lo, r.hi)}; ${mhTxt}), compared with a crude OR of ${bF(r.crude.or, 2)} (95% CI: ${bCI(r.crude.lo, r.crude.hi)}).`));
      res.push(L(`Les OR des strates étaient homogènes (${bdTxt}). L'OR brut s'écartait de ${bF(100 * dlt, 1)} % de l'OR de Mantel-Haenszel : ${conf ? `cet écart de plus de 10 % suggère une confusion par ${QQ(sl)}, et l'OR de Mantel-Haenszel est l'estimation à retenir` : `${QQ(sl)} ne semblait pas confondre l'association (écart inférieur à 10 %)`}.`,
        `Stratum ORs were homogeneous (${bdTxt}). The crude OR differed by ${bF(100 * dlt, 1)}% from the Mantel-Haenszel OR: ${conf ? `this difference of more than 10% suggests confounding by ${QQ(sl)}, and the Mantel-Haenszel OR is the estimate to retain` : `${QQ(sl)} did not appear to confound the association (difference below 10%)`}.`)); }
    const nz = strata.filter((q, k) => r.woolf[k].ne).map(q => QQ(bVal(st, q.s))); if (nz.length) res.push(L(`OR non estimable dans ${nz.length > 1 ? 'les strates' : 'la strate'} ${nz.join(', ')} (une case vide) ; ${nz.length > 1 ? 'ces strates contribuent' : 'cette strate contribue'} quand même à l'OR de Mantel-Haenszel.`, `OR not estimable in stratum ${nz.join(', ')} (an empty cell); it still contributes to the Mantel-Haenszel OR.`));
    res.push(L(`Méthode de Mantel-Haenszel, car l'exposition (${QQ(xl)}) et l'événement sont binaires et l'association devait être examinée dans chacune des ${strata.length} strates de ${QQ(sl)}, pour séparer une confusion d'une modification de l'effet.`, `Mantel-Haenszel method, because the exposure (${QQ(xl)}) and the outcome are binary and the association had to be examined within each of the ${strata.length} strata of ${QQ(sl)}, to distinguish confounding from effect modification.`));
    const table = { caption: titre + ` (n = ${fmt(C.n, 0)})`, head: [esc(sl), 'n', `${esc(e1)} : ${L('événements', 'events')}/n (%)`, `${esc(e0)} : ${L('événements', 'events')}/n (%)`, `OR (${L('IC 95 %', '95% CI')})`], rows,
      note: [L(`OR : rapport de cotes de ${QQ(ev())} pour ${QQ(e1)} par rapport à ${QQ(e0)}. IC des strates et de l'OR brut : méthode de Woolf ; IC de l'OR de Mantel-Haenszel : variance de Robins, Breslow et Greenland.`, `OR: odds ratio of ${QQ(ev())} for ${QQ(e1)} versus ${QQ(e0)}. CI of strata and crude OR: Woolf's method; CI of the Mantel-Haenszel OR: Robins, Breslow and Greenland variance.`),
        bdTxt.replace(/^./, m => m.toUpperCase()) + '.', het ? '' : mhTxt.replace(/^./, m => m.toUpperCase()) + '.'].filter(Boolean).join(' ') };
    // Prudence (§ 6) : strates peu nombreuses, IC très larges dans les strates (borne supérieure plus de 10 fois la borne inférieure)
    const prud = [], few = strata.filter(q => q.n < 30).map(q => QQ(bVal(st, q.s))), wd = strata.filter((q, k) => !r.woolf[k].ne && r.woolf[k].hi / r.woolf[k].lo > 10).map(q => QQ(bVal(st, q.s)));
    if (few.length) prud.push(L(`Moins de 30 observations dans ${few.length > 1 ? 'les strates' : 'la strate'} ${few.join(', ')} : estimation imprécise.`, `Fewer than 30 observations in stratum ${few.join(', ')}: imprecise estimate.`));
    if (wd.length) prud.push(L(`IC très large dans ${wd.length > 1 ? 'les strates' : 'la strate'} ${wd.join(', ')} (borne supérieure de l'OR plus de 10 fois la borne inférieure) : l'OR de ${wd.length > 1 ? 'ces strates' : 'cette strate'} est peu précis et ne doit pas être interprété seul${het ? ' ; la modification de l\'effet doit être confirmée sur des effectifs plus grands' : ''}.`, `Very wide CI in stratum ${wd.join(', ')} (OR upper bound more than 10 times the lower bound): this OR is imprecise and should not be interpreted on its own${het ? '; the effect modification should be confirmed with larger numbers' : ''}.`));
    return [acadPoint({ id: 'emh:mh', titre, level: 3, resultats: res, prudence: prud, def: 'table', table, r: { k: 'mh', C, o, head: table.head } })]; };

  // Choix de l'exposition et du facteur de stratification
  const controls = () => { if (exC.length < 1 || stC.length < 2) return []; const exOk = find(exC, aMH().ex), stOk = find(stC, aMH().st);
    const opt = (arr, cur) => `<option value="">${L('— aucune —', '— none —')}</option>` + arr.map(c => `<option value="${esc(norm(c.key))}"${norm(c.key) === cur ? ' selected' : ''}>${esc(acadLab(c))}</option>`).join('');
    const body = `<p class="small">${L('Choisissez une exposition binaire et le facteur sur lequel stratifier (par exemple une classe d\'âge) : la variable de stratification doit être choisie à partir des hypothèses de l\'étude (facteur de confusion possible ou modificateur de l\'effet).', 'Choose a binary exposure and the factor to stratify on (for example an age group): the stratification variable should come from the study hypotheses (possible confounder or effect modifier).')}</p>`
      + `<div class="acValGrid"><label><span>${L('Exposition (binaire)', 'Exposure (binary)')}</span><select class="acMH" data-k="ex">${opt(exC, aMH().ex)}</select></label>`
      + `<label><span>${L('Stratifier sur', 'Stratify by')}</span><select class="acMH" data-k="st">${opt(stC, aMH().st)}</select></label></div>`
      // Un seul des deux choix, ou deux fois la même variable : le point n'est pas calculé ; on dit pourquoi
      + (!!exOk !== !!stOk ? `<p class="small" style="color:#a35a00">${L('Choisissez aussi ' + (exOk ? 'la variable de stratification' : 'l\'exposition') + ' : le point « Association … stratifiée sur … » s\'affichera alors dans le rapport (et à l\'impression), à la fin de l\'analyse multivariée.', 'Also choose ' + (exOk ? 'the stratification variable' : 'the exposure') + ': the "Association … stratified by …" point will then appear in the report (and when printed), at the end of the multivariable analysis.')}</p>`
        : exOk && exOk === stOk ? `<p class="small" style="color:#a35a00">${L('L\'exposition et la variable de stratification doivent être différentes.', 'The exposure and the stratification variable must be different.')}</p>`
        : pick() ? `<p class="small">${L('Résultat : point « Association … stratifiée sur … » ci-dessous ; il figure aussi dans l\'export Word et à l\'impression.', 'Result: "Association … stratified by …" point below; it is also in the Word export and the printout.')}</p>` : '');
    return [{ html: `<div class="noprint acBar">${acadDet('mh:pick', L('Analyse stratifiée (Mantel-Haenszel)', 'Stratified analysis (Mantel-Haenszel)'), body)}</div>` }]; };
  const methods = () => { const C = calc(); if (!C || C.few) return [];
    return [L(`L'association entre ${QQ(acadLab(C.P.ex))} et ${QQ(ev())} a été stratifiée sur ${QQ(acadLab(C.P.st))} : rapport de cotes de chaque strate (IC de Woolf), rapport de cotes commun de Mantel et Haenszel (1959) avec son IC à 95 % calculé par la variance de Robins, Breslow et Greenland (1986), et test d'homogénéité de Breslow et Day (1980) avec la correction de Tarone (1985). En cas d'hétérogénéité (p < 0,05), les rapports de cotes ont été présentés par strate (modification de l'effet) ; sinon, un écart de plus de 10 % entre le rapport de cotes brut et celui de Mantel-Haenszel a été interprété comme une confusion.`,
      `The association between ${QQ(acadLab(C.P.ex))} and ${QQ(ev())} was stratified by ${QQ(acadLab(C.P.st))}: stratum-specific odds ratios (Woolf CI), Mantel-Haenszel common odds ratio (Mantel and Haenszel, 1959) with its 95% CI from the Robins, Breslow and Greenland variance (1986), and the Breslow-Day test of homogeneity (Breslow and Day, 1980) with Tarone's correction (1985). With heterogeneity (p < 0.05), odds ratios were presented by stratum (effect modification); otherwise a difference of more than 10% between the crude and Mantel-Haenszel odds ratios was interpreted as confounding.`)]; };
  const refs = () => { const C = calc(); return C && !C.few ? ['mantel', 'robins', 'breslowday', 'tarone'] : []; };
  return { src: [{ bf: controls }, { lazy: acadLazy(point) }], methods, refs, calc }; }

if (typeof document !== 'undefined' && document.addEventListener) document.addEventListener('change', e => { const t = e.target; if (!t || !t.classList || !t.classList.contains('acMH')) return;
  if (t.value) aMH()[t.dataset.k] = t.value; else delete aMH()[t.dataset.k]; ACAD_OPEN.add('mh:pick'); acadSave(); acadRerender(t); });
