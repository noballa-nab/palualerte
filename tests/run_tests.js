// PaluAlerte — tests de validation des calculs contre R
// Usage : node run_tests.js  (produit resultats_js.json et des fichiers de données), puis Rscript verifier_contre_R.R
const fs = require('fs'), vm = require('vm'), path = require('path');
const SRC = path.join(__dirname, '..', 'src');
const code = ['p2_i18n.js', 'p3_stats.js', 'p3b_stats2.js'].map(f => fs.readFileSync(path.join(SRC, f), 'utf8')).join('\n').replace(/^const \$ = .*$/m, '');
const c15 = fs.readFileSync(path.join(SRC, 'p15_v41.js'), 'utf8'), c13 = fs.readFileSync(path.join(SRC, 'p13_country.js'), 'utf8'), c20 = fs.readFileSync(path.join(SRC, 'p20_projet.js'), 'utf8');
const cut = (src, a, b) => { const i = src.indexOf(a), j = b ? src.indexOf(b, i + 1) : src.length; return src.slice(i, j); };
const extra = cut(c15, 'function projPI', '/* ---------- 3.') + cut(c15, 'function lmmRI', '/* ---------- 4.') + cut(c15, '/* ---------- Modèle logistique mixte', '/* ---------- Parcours') + cut(c13, 'function spearman', 'async function renderSante');
const ctx = { console, Math, Number, Array, Object, JSON, String, Set, navigator: { language: 'fr' }, document: {}, window: {} }; vm.createContext(ctx);
vm.runInContext(code + extra + cut(c20, 'function digamma', '// Unité d') + ';this.A={nbML,chi2Test,fisher2x2,welchT,anova1,mannWhitney,kruskal,glm,svyProp,svyDomain,waldTest,lmmRI,glmmLogit,projPI,spearman,ineq,wilson}', ctx);
const A = ctx.A, D = p => path.join(__dirname, p), R = {};
let s = 20261213; const rnd = () => { s = (s * 1103515245 + 12345) % 2147483648; return s / 2147483648; }, nrm = () => Math.sqrt(-2 * Math.log(rnd() + 1e-12)) * Math.cos(2 * Math.PI * rnd());
// 1. Tests classiques
const tab = [[23, 41], [12, 55]], tab3 = [[20, 30, 25], [35, 15, 40]];
const g1 = Array.from({ length: 40 }, () => 10 + 2 * nrm()), g2 = Array.from({ length: 35 }, () => 11 + 3 * nrm()), g3 = Array.from({ length: 30 }, () => 12 + 2.5 * nrm());
R.chi2 = A.chi2Test(tab3).p; R.fisher = A.fisher2x2(...tab[0], ...tab[1]); R.welch = A.welchT(g1, g2).p; R.anova = A.anova1([g1, g2, g3]).p; R.mw = A.mannWhitney(g1, g2).p; R.kw = A.kruskal([g1, g2, g3]).p;
fs.writeFileSync(D('donnees_groupes.csv'), 'g,v\n' + [g1, g2, g3].flatMap((g, k) => g.map(v => `${k},${v}`)).join('\n'));
// 2. Enquête pondérée : grappes et strates
const n = 900, Sv = []; for (let i = 0; i < n; i++) { const cl = Math.floor(i / 15), u = ((cl % 7) - 3) / 6, x = +(rnd() * 10).toFixed(3), g = Math.floor(rnd() * 3), w = 0.5 + rnd() * 2, e = -1.4 + 0.12 * x + (g === 2 ? 0.5 : 0) + u; Sv.push({ y: rnd() < 1 / (1 + Math.exp(-e)) ? 1 : 0, x, g, w, cl, st: Math.floor(cl / 5) }); }
fs.writeFileSync(D('donnees_enquete.csv'), 'y,x,g,w,cl,st\n' + Sv.map(r => [r.y, r.x, r.g, r.w, r.cl, r.st].join(',')).join('\n'));
const X = Sv.map(r => [1, r.x, r.g === 1 ? 1 : 0, r.g === 2 ? 1 : 0]), y = Sv.map(r => r.y), w = Sv.map(r => r.w), cl = Sv.map(r => r.cl), st = Sv.map(r => r.st);
// Étape B4c : effet de plan (svymean, deff = TRUE) : plan à grappes, plan pondéré sans grappes (poids rapportés à la population), poids normalisés (avec remise)
{ let sd = 777; const rr = () => (sd = (sd * 1103515245 + 12345) % 2147483648) / 2147483648, nrmT = () => Math.sqrt(-2 * Math.log(rr() + 1e-12)) * Math.cos(2 * Math.PI * rr()); const nD = 600, Dd = []; for (let i = 0; i < nD; i++) { const g = Math.floor(i / 20), u = ((g * 37) % 11 - 5) / 4, z = u + 1.2 * nrmT(), wp = Math.round(60 + 240 * rr());
    Dd.push({ v: z < -0.6 ? 'a' : z < 0.7 ? 'b' : 'c', g, wp, wn: 0 }); }
  const mw = Dd.reduce((s, r) => s + r.wp, 0) / nD; Dd.forEach(r => r.wn = r.wp / mw);
  fs.writeFileSync(D('donnees_deff.csv'), 'v,g,wp,wn\n' + Dd.map(r => [r.v, r.g, r.wp, r.wn].join(',')).join('\n'));
  const lv = ['a', 'b', 'c'], wp = Dd.map(r => r.wp), wn = Dd.map(r => r.wn), gc = Dd.map(r => r.g), dOf = (w, c, N) => lv.map(l => { const q = ctx.svyDeff(Dd.map(r => r.v === l ? 1 : 0), w, c, null, N); return [q.deff, q.neff, q.wor ? 1 : 0]; });
  R.deff = { grappes: dOf(wp, gc), sansGrappes: dOf(wp, null), declaree: dOf(wp, gc, 30000), declareeTropPetite: dOf(wp, gc, 500), kish: [ctx.kishDeff(wp), ctx.kishDeff(wn)] }; }
const f = A.glm(X, y, 'binomial', null, w, cl, st); R.svy = { beta: f.beta, se: f.se, p: f.pval, df: f.dfD, wald: A.waldTest(f, [2, 3]).p, prop: A.svyProp(y, w, cl, st), dom: [0, 1, 2].map(k => A.svyDomain(y, w, cl, st, Sv.map(r => r.g === k))) };
// 3. Modèles mixtes
const G = [], Xm = [], ym = [], yb = [], nb = []; for (let j = 0; j < 25; j++) { const u = nrm() * 0.6; for (let i = 0; i < 4 + Math.floor(rnd() * 10); i++) { const a = rnd() * 15, b = rnd() * 8, N = 60 + Math.floor(rnd() * 250), p = 1 / (1 + Math.exp(-(-1.2 + 0.06 * a - 0.12 * b + u))); let k = 0; for (let t = 0; t < N; t++) if (rnd() < p) k++; G.push('c' + j); Xm.push([1, a, b]); ym.push(-1 + 0.08 * a - 0.1 * b + u + nrm()); yb.push(k); nb.push(N); } }
fs.writeFileSync(D('donnees_mixtes.csv'), 'g,a,b,ylin,y,n\n' + G.map((g, i) => [g, Xm[i][1], Xm[i][2], ym[i], yb[i], nb[i]].join(',')).join('\n'));
const L1 = A.lmmRI(Xm, ym, G), M1 = A.glmmLogit(Xm, yb, nb, G); R.lmm = { beta: L1.beta, se: L1.se, tau2: L1.tau2, s2: L1.sigma2 }; R.glmm = { beta: M1.beta, se: M1.se, sigma: M1.sigma, dev: M1.dev };
// 4. Projection, Spearman, inégalités
const yr = [2015, 2016, 2017, 2018, 2019, 2020, 2021, 2022, 2023, 2024], vv = [120, 115, 118, 104, 101, 99, 95, 93, 88, 86]; R.pi = A.projPI(yr, vv)(2030);
const xs = [3, 1, 4, 1, 5, 9, 2, 6, 5, 3], ys = [2, 7, 1, 8, 2, 8, 1, 8, 2, 8]; R.spearman = A.spearman(xs, ys);
const I = A.ineq([40, 33, 27, 20, 12].map((v, k) => ({ Value: v, CharacteristicOrder: k, DenominatorWeighted: 500 + 50 * k }))); R.sii = I.sii; R.rii = I.rii;
// 5. Régression binomiale négative par maximum de vraisemblance (données publiques des 34 préfectures, 2024)
{ const t = fs.readFileSync(D('donnees_prefectures_2024.csv'), 'utf8').trim().split('\n'), h = t[0].split(';'), rows = t.slice(1).map(l => l.split(';').map(v => +v.replace(',', '.'))), c = k => h.indexOf(k);
  const Xn = rows.map(r => [1, r[c('zone_montagne')], r[c('pluie_normale_mm')] / 100, r[c('temp_moy_normale_c')], r[c('mois_favorables_normale')]]), yn = rows.map(r => r[c('cas_confirmes_2024')]), on = rows.map(r => Math.log(r[c('population_2024')]));
  const F = A.nbML(Xn, yn, on); R.nb = { beta: F.beta, se: F.se, theta: F.theta, ll: F.ll }; }
// 6. Questionnaire (données fictives) : alpha de Cronbach, khi-deux, V de Cramér, régression logistique avec modalité de référence
{ vm.runInContext(cut(fs.readFileSync(path.join(SRC, 'p22_disciplines.js'), 'utf8'), 'function cronbach', 'function applyScales') + ';this.B={cronbach,capScore}', ctx);
  const t = fs.readFileSync(D('donnees_education_fictives.csv'), 'utf8').trim().split(/\r?\n/), h = t[0].split(';'), rows = t.slice(1).map(l => l.split(';')), c = k => h.indexOf(k);
  const LK = ['Pas du tout d\'accord', 'Pas d\'accord', 'Ni d\'accord ni pas d\'accord', 'D\'accord', 'Tout à fait d\'accord'], it = ['meta1', 'meta2', 'meta3', 'meta4', 'meta5', 'meta6'];
  const M = rows.map(r => it.map(k => { const v = LK.indexOf(r[c(k)]) + 1; return k === 'meta4' ? 6 - v : v; })), cr = ctx.B.cronbach(M); R.alpha = { alpha: cr.alpha, rdrop: cr.items.map(x => x.r), adrop: cr.items.map(x => x.alphaDel), feldt: ctx.alphaFeldt(cr.alpha, cr.n, cr.k), n: cr.n, k: cr.k };
  const fl = ['Droit', 'Lettres', 'Médecine', 'Sciences'], tb = fl.map(f => ['Non', 'Oui'].map(o => rows.filter(r => r[c('filiere')] === f && r[c('reussite')] === o).length)), ch = A.chi2Test(tb);
  const X2 = rows.map(r => [1, ...fl.slice(1).map(f => r[c('filiere')] === f ? 1 : 0)]), y2 = rows.map(r => r[c('reussite')] === 'Oui' ? 1 : 0), g2 = A.glm(X2, y2, 'binomial');
  R.edu = { chi2: ch.stat, p: ch.p, V: Math.sqrt(ch.stat / (rows.length * 1)), or: g2.beta.map(Math.exp), se: g2.se, kw: A.kruskal(['L1', 'L2', 'L3', 'M1', 'M2'].map(n => rows.filter(r => r[c('niveau')] === n).map(r => +r[c('heures_etude')].replace(',', '.')))).stat }; }
// 7. Calculateurs, foyers locaux et série interrompue (version 4.4, priorité 2)
{ const c24 = fs.readFileSync(path.join(SRC, 'p24_lab.js'), 'utf8'), c25 = fs.readFileSync(path.join(SRC, 'p25_more.js'), 'utf8'), geo = fs.readFileSync(path.join(SRC, 'geo_gin.js'), 'utf8').replace('const GEO_GIN', 'var GEO_GIN');
  vm.runInContext(geo + ';' + cut(c24, 'const qbeta', '/* ===== Interface') + cut(c25, 'function knnList', 'function catMap') + cut(c25, 'function itsFit', 'function itsSection') + ';const centroid = f => { let sx = 0, sy = 0, n = 0; f.p.forEach(r => r.forEach(([x, y]) => { sx += x; sy += y; n++; })); return [sx / n, sy / n]; };this.C={twoByTwo,diagTest,rocAnalysis,metaAnalysis,localMoran,localGstar,moranGlobal,itsFit,centroid,GEO_GIN}', ctx);
  const C = ctx.C; R.t22 = C.twoByTwo(30, 70, 15, 85); R.diag = C.diagTest(90, 12, 10, 188, 0.05);
  const rc = fs.readFileSync(D('donnees_roc_fictives.csv'), 'utf8').trim().split(/\r?\n/).slice(1).map(l => l.split(';').map(Number)); const ro = C.rocAnalysis(rc.map(r => r[0]), rc.map(r => r[1])); R.roc = { auc: ro.auc, ci: ro.ci, t: ro.best.t, se: ro.best.se, sp: ro.best.sp };
  const e = [0.55, 0.70, 0.48, 0.81, 0.62], lo = [0.40, 0.52, 0.30, 0.63, 0.45], hi = [0.76, 0.94, 0.77, 1.04, 0.85]; R.meta = C.metaAnalysis(e.map(Math.log), lo.map((l, i) => ((Math.log(hi[i]) - Math.log(l)) / (2 * 1.959964)) ** 2));
  const pts = C.GEO_GIN.map(C.centroid), xs = pts.map(p => 100 + 40 * p[1] + 15 * Math.sin(3 * p[0])); fs.writeFileSync(D('donnees_spatiales.csv'), 'x;y;v\n' + pts.map((p, i) => [p[0], p[1], xs[i]].join(';')).join('\n'));
  R.lisa = C.localMoran(pts, xs); R.gstar = C.localGstar(pts, xs); { const g = C.moranGlobal(pts, xs); R.moranG = { I: g.I, E: g.E, V: g.V, Z: g.Z, p: g.p }; }
  const rows = []; for (let t = 0; t < 84; t++) { const m = t % 12, mu = Math.exp(7 + 0.004 * t - (t >= 48 ? 0.25 + 0.01 * (t - 48) : 0) + 0.6 * Math.sin(2 * Math.PI * m / 12)); rows.push({ y: 2018 + Math.floor(t / 12), m, adj: Math.round(mu * (1 + 0.15 * nrm())), pop: 500000 * Math.pow(1.002, t) }); }
  fs.writeFileSync(D('donnees_serie_interrompue.csv'), 'm;adj;pop\n' + rows.map(r => [r.m, r.adj, r.pop].join(';')).join('\n')); const S = C.itsFit(rows, 48, true);
  // Étape C3c : IC de Youden (Wald), efficacité et NNT, Ljung-Box sur les résidus de la série interrompue
  { const g = C.diagTest(90, 12, 10, 188); R.c3c = { diag: [g.se, g.sp, g.ppv, g.npv, g.acc, g.lrp, g.lrn, g.youden], diagLo: [g.seCI[0], g.spCI[0], g.ppvCI[0], g.npvCI[0], g.accCI[0], g.lrpCI[0], g.lrnCI[0]], diagHi: [g.seCI[1], g.spCI[1], g.ppvCI[1], g.npvCI[1], g.accCI[1], g.lrpCI[1], g.lrnCI[1]], youdenCI: g.youdenCI, youdenCI0: C.diagTest(3, 1, 1, 3).youdenCI };
    const p = C.twoByTwo(15, 85, 30, 70), h = C.twoByTwo(30, 70, 15, 85), x = C.twoByTwo(12, 88, 15, 85);
    Object.assign(R.c3c, { eff: [p.eff, ...p.effCI], effOR: [p.effOR, ...p.effORCI], nntB: [p.nnt.v, p.nnt.lo, p.nnt.hi], nntH: [h.nnt.v, h.nnt.lo, h.nnt.hi], nntX: [x.nnt.v, x.nnt.nntb, x.nnt.nnth], kinds: [p.nnt.kind, h.nnt.kind, x.nnt.kind, String(x.nnt.cross)].join(' '),
      lbIts: [S.lb.Q, S.lb.p, S.lb.lag], lbVec: (v => [v.Q, v.p, v.df])(ctx.ljungBox(Array.from({ length: 60 }, (_, t) => Math.sin(t + 1) + 0.3 * Math.cos(3 * (t + 1))), 10, 2)), lbLag: vm.runInContext("[lbLag(84), lbLag(300), lbLag(30)]", ctx) }); }
  // Score CAP : 200 répondants fictifs, 8 items notés 0/1 (générateur déterministe), seuils 60 et 80 %
  { let sd = 7; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647, k = 8, M = Array.from({ length: 200 }, () => { const ab = rnd() * 2 - 0.6; return Array.from({ length: k }, (_, j) => rnd() < 1 / (1 + Math.exp(-(ab + 0.8 - 0.25 * j))) ? 1 : 0); });
    M[5][2] = NaN; M[17][7] = NaN; fs.writeFileSync(D('donnees_cap_fictives.csv'), Array.from({ length: k }, (_, j) => 'q' + (j + 1)).join(';') + '\n' + M.map(r => r.map(v => Number.isFinite(v) ? v : '').join(';')).join('\n'));
    const cs = ctx.B.capScore(M, [60, 80]), cr = ctx.B.cronbach(M); R.cap = { pct: cs.pct.map(v => Number.isFinite(v) ? v : -1), n: [1, 2, 3].map(l => cs.lvl.filter(v => v === l).length), alpha: cr.alpha }; }
  R.its = { beta: S.f.beta, se: S.f.se, theta: S.f.theta }; }
// 8. Taille d'échantillon, adéquation des modèles, typologie, différence de différences
{ const c27 = fs.readFileSync(path.join(SRC, 'p27_methods.js'), 'utf8'), c24 = fs.readFileSync(path.join(SRC, 'p24_lab.js'), 'utf8');
  vm.runInContext(cut(c27, 'const zq', 'function labSize') + cut(c27, 'function olsFit', 'function modelChecks') + cut(c27, 'function jacobiEig', 'function typologyRun') + cut(c27, 'function didFit', 'function didSection') + ';this.E={sampleSize,olsFit,bpTest,cooks,vifs,pcaAnalysis,wardHC,didFit,compositeIndex,quintileCut}', ctx);
  const E = ctx.E, rd = f => fs.readFileSync(D(f), 'utf8').trim().split(/\r?\n/).slice(1).map(l => l.split(';'));
  R.ss = { prop: E.sampleSize({ kind: 'prop', p: .3, d: .04, alpha: .05, deff: 2, N: 10000, nr: .1 }), p2: E.sampleSize({ kind: 'p2', p1: .3, p2: .2, alpha: .05, power: .8 }), t2: E.sampleSize({ kind: 't2', delta: 5, sd: 10, alpha: .05, power: .8 }), t2n: E.sampleSize({ kind: 't2', delta: 5, sd: 10, alpha: .05, n: 40 }) };
  const rg = rd('donnees_regression_fictives.csv').map(r => r.map(Number)), X = rg.map(r => [1, r[0], r[1], r[2]]), y = rg.map(r => r[3]), { e } = E.olsFit(X, y); R.mdiag = { bp: E.bpTest(X, e), cook: E.cooks(X, e), vif: E.vifs(rg.map(r => r.slice(0, 3))) };
  const M = rd('donnees_typologie_2024.csv').map(r => r.map(Number)), P = E.pcaAnalysis(M), W = E.wardHC(P.Z); R.typo = { eig: P.eig, h: W.heights, g3: W.cut(3) };
  // Étape B4d : indice composite (5 composantes, dont une codée en sens inverse et une ordinale 1 à 5 ; quelques valeurs manquantes)
  { let sd = 4321; const rr = () => (sd = (sd * 1103515245 + 12345) % 2147483648) / 2147483648, nz = () => Math.sqrt(-2 * Math.log(rr() + 1e-12)) * Math.cos(2 * Math.PI * rr()), rows = [];
    for (let i = 0; i < 250; i++) { const fct = nz(), r5 = [10 + 3 * fct + 2 * nz(), 50 + 8 * fct + 6 * nz() + (rr() < 0.1 ? 25 : 0), 2 + fct + nz(), 5 - 1.5 * fct + nz(), Math.max(1, Math.min(5, Math.round(3 + fct + 0.8 * nz())))].map(v => +v.toFixed(3));
      if (rr() < 0.06) r5[Math.floor(rr() * 5)] = NaN; rows.push(r5); }
    fs.writeFileSync(D('donnees_indice.csv'), 'v1,v2,v3,v4,v5\n' + rows.map(r => r.map(v => Number.isFinite(v) ? v : '').join(',')).join('\n'));
    const M = rows.filter(r => r.every(Number.isFinite)), cas = (rev, m) => { const q = E.compositeIndex(M, rev, m); return { score: q.score, load: q.load, eig: q.eig, pct: q.pct, alpha: q.alpha, neg: q.neg.map(b => b ? 1 : 0), quint: E.quintileCut(q.score) }; };
    R.indice = { n: M.length, A: cas([0, 0, 0, 1, 0], 'z'), B: cas([0, 0, 0, 1, 0], 'acp'), C: cas([0, 0, 0, 0, 0], 'acp'), D: cas([0, 0, 0, 0, 0], 'z') }; }
  const dd = rd('donnees_did_fictives.csv'), units = [...new Set(dd.map(r => r[0]))], U = units.map(u => ({ u, rows: dd.filter(r => r[0] === u).map(r => ({ y: +r[1], m: +r[2], adj: +r[3] })) })), S = E.didFit(U, new Set(['CS Daka']), 2025 * 12 + 6, false); R.did = { beta: S.f.beta[S.j], se: S.f.se[S.j] }; }
// 9. Rapport académique (étape A1) : IC de Wilson, test de Shapiro-Wilk, classes de Freedman-Diaconis, coefficient d'asymétrie
{ const ces = fs.readFileSync(D('donnees_cesarienne_fictives.csv'), 'utf8').trim().split(/\r?\n/).map(l => l.split(';')), hd = ces[0], colC = k => ces.slice(1).map(r => r[hd.indexOf(k)]).filter(v => v !== '' && v !== undefined).map(Number).filter(Number.isFinite);
  const sets = { n3: [2.1, 3.7, 3.2], n5: [1, 2, 4, 7, 11], n8: Array.from({ length: 8 }, nrm), n11: Array.from({ length: 11 }, nrm), n12: Array.from({ length: 12 }, nrm), n30: Array.from({ length: 30 }, () => 50 + 10 * nrm()), n200: Array.from({ length: 200 }, nrm),
    exp484: Array.from({ length: 484 }, () => -Math.log(1 - rnd())), age: colC('age'), cout: colC('cout_gnf'), poids: colC('poids_naissance_g'), parite: colC('parite'), apgar: colC('apgar_5') };
  fs.writeFileSync(D('donnees_normalite.csv'), 'serie;v\n' + Object.entries(sets).flatMap(([k, v]) => v.map(x => `${k};${x}`)).join('\n'));
  const iag = [7, 65, 81, 14], nI = iag.reduce((s, v) => s + v, 0);
  R.acad = { names: Object.keys(sets), sw: Object.values(sets).map(v => { const s = ctx.shapiroWilk(v); return s ? [s.W, s.p] : [NaN, NaN]; }), fd: Object.values(sets).map(v => ctx.nclassFD(v)), skew: Object.values(sets).map(v => ctx.describe(v).skew), kurt: Object.values(sets).map(v => ctx.describe(v).kurt),
    wilson: iag.map(x => A.wilson(x, nI)), wilsonRound: iag.flatMap(x => A.wilson(x, nI).map(v => +(100 * v).toFixed(1))) };
  // Étape A2 : quantiles de la loi F (IC de Feldt de l'alpha de Cronbach)
  R.acad.fq = [[0.975, 4, 20], [0.025, 4, 20], [0.95, 1, 10], [0.5, 3, 7], [0.99, 10, 1000], [0.025, 483, 2415], [0.975, 149, 1043]].map(([p, a, b]) => ctx.fQuant(p, a, b));
  // Étape B1 : tests bivariés et tailles d'effet (données césarienne fictives)
  const raw = k => ces.slice(1).map(r => r[hd.indexOf(k)]), num = v => v === '' || v === undefined ? NaN : +v, LV = ['Aucun', 'Primaire', 'Secondaire', 'Supérieur'];
  const xtab = (a, b, la, lb) => la.map(x => lb.map(y => a.filter((v, i) => v === x && b[i] === y).length)), ind = raw('indication_documentee'), niv = raw('niveau_instruction');
  const grp = (v, g, lv) => lv.map(l => v.filter((x, i) => g[i] === l && Number.isFinite(x))), age = raw('age').map(num), cout = raw('cout_gnf').map(num), poids = raw('poids_naissance_g').map(num);
  const pair = (a, b) => a.map((v, i) => [v, b[i]]).filter(([x, y]) => Number.isFinite(x) && Number.isFinite(y));
  const SAT = ['Pas du tout satisfaite', 'Peu satisfaite', 'Moyennement satisfaite', 'Satisfaite', 'Très satisfaite'], mot = raw('motif_declare').slice(0, 60), ind60 = ind.slice(0, 60), MOT = [...new Set(mot)].sort();
  const cv = t => { const c = ctx.cramerV(t); return [c.chi2, c.V, c.lo, c.hi]; }, pa = pair(age, poids), ps = pair(age, cout), pc = ctx.pearsonCI(pa.map(q => q[0]), pa.map(q => q[1])), sr = ctx.spearmanRho(ps.map(q => q[0]), ps.map(q => q[1]));
  const gA = grp(age, niv, LV), gC = grp(cout, niv, LV), wa = ctx.welchAnova(gA), dA = grp(age, ind, ['Non', 'Oui']), dC = grp(cout, ind, ['Non', 'Oui']), cd = ctx.cohenD(dA[0], dA[1]), mr = ctx.mwR(dC[0], dC[1]);
  R.b1 = { pnc: [[5, 2, 3], [15.8, 1, 10], [3, 4, 0.5], [40, 3, 25], [0.2, 5, 1]].map(([x, d, l]) => ctx.pchisqNC(x, d, l)), ptk: [[3.5, 3, 20], [2, 4, 10], [4.2, 5, 100], [3.1, 3, 1000], [2.8, 2, 5], [5, 6, 30000]].map(([q, k, d]) => ctx.ptukey(q, k, d)),
    cvNiv: cv(xtab(niv, ind, LV, ['Non', 'Oui'])), cvSat: cv(xtab(raw('satisfaction'), raw('provenance'), SAT, ['Rural', 'Urbain'])),
    ffh: ctx.fisherMC(xtab(mot, ind60, MOT, ['Non', 'Oui'])).p, mot: MOT, cohen: [cd.d, cd.lo, cd.hi], mwr: [mr.z, mr.r, mr.p], eta2: ctx.eta2(gA), eps2: ctx.eps2KW(gC), welch: [wa.stat, wa.df2, wa.p],
    gh: ctx.gamesHowell(gA).map(o => o.p), dunn: ctx.dunnHolm(gC).map(o => o.pAdj), pearson: [pc.r, pc.lo, pc.hi, pc.p], spearman: [sr.rho, sr.p], holm: ctx.holmAdjust([0.01, 0.04, 0.03, 0.2, 0.001]),
    // Étape C3b : valeurs p ajustées du tableau bivarié (ex aequo, valeurs plafonnées à 1)
    holm12: ctx.holmAdjust([0.01, 0.04, 0.03, 0.2, 0.001, 0.04, 0.5, 0.9, 0.0004, 0.03, 0.07, 1]), bh12: ctx.bhAdjustP([0.01, 0.04, 0.03, 0.2, 0.001, 0.04, 0.5, 0.9, 0.0004, 0.03, 0.07, 1]), bh1: ctx.bhAdjustP([0.03]) };
  // Étape B3d : test de tendance de Cochran-Armitage (niveau d'instruction ordonné × indication documentée ; deux séries fixes, dont des scores non équidistants)
  const ctN = LV.map(l => ind.filter((v, i) => niv[i] === l && (v === 'Oui' || v === 'Non')).length), ctX = LV.map(l => ind.filter((v, i) => niv[i] === l && v === 'Oui').length);
  const ca1 = ctx.cochranArmitage(ctX, ctN), ca2 = ctx.cochranArmitage([15, 10, 8, 4, 2], [40, 42, 39, 41, 38]), ca3 = ctx.cochranArmitage([3, 5, 9], [30, 31, 29], [0, 1, 3]);
  R.b3d = { trend: [ca1.stat, ca1.p, ca2.stat, ca2.p, ca3.stat, ca3.p] };
  // Étape B4a : tau-b de Kendall (âge × parité ; niveau d'instruction × satisfaction, deux échelles ordinales ; une série sans ex aequo) et différence de proportions de Newcombe
  const par = raw('parite').map(num), kA = pair(age, par), sat = raw('satisfaction'), kO = niv.map((v, i) => [LV.indexOf(v) + 1, SAT.indexOf(sat[i]) + 1]).filter(([a, b]) => a > 0 && b > 0);
  const kt = (a, b) => { const k = ctx.kendallTauB(a, b); return [k.tau, k.z, k.p]; }, nc = (a, b, c, d) => { const q = ctx.newcombeDiff(a, b, c, d); return [q.d, q.lo, q.hi]; };
  R.b4a = { kendall: [kt(kA.map(q => q[0]), kA.map(q => q[1])), kt(kO.map(q => q[0]), kO.map(q => q[1])), kt([1.2, 3.4, 2.2, 5.1, 4.4, 0.3, 6.6, 7.1, 2.9, 8.4], [2, 1, 4, 3, 6, 5, 8, 7, 10, 9])],
    newcombe: [nc(56, 70, 48, 80), nc(5, 40, 0, 35), nc(12, 30, 20, 25), nc(9, 10, 10, 10)] };
  // Étape B2a : Poisson à variance robuste (HC0), unité lisible des variables continues
  vm.runInContext(cut(fs.readFileSync(path.join(SRC, 'p30_multivarie.js'), 'utf8'), 'function acadUnitAuto', 'function acadUnit(') + ';this.U={acadUnitAuto}', ctx);
  // Étape C2a : contrôle de la qualité des données (fichier fictif avec défauts volontaires)
  { const c35 = fs.readFileSync(path.join(SRC, 'p35_audit.js'), 'utf8'); vm.runInContext(cut(c35, '// début des fonctions testées', '// fin des fonctions testées') + ';this.AU={auditCodes,auditFences,auditDups,auditRule,auditParseRule,auditKoboBounds,auditFramePeriod,fileSlug,auditDate}', ctx); const A = ctx.AU;
    let sd = 2468; const rr = () => (sd = (sd * 1103515245 + 12345) % 2147483648) / 2147483648, nz = () => Math.sqrt(-2 * Math.log(rr() + 1e-12)) * Math.cos(2 * Math.PI * rr()), rows = [];
    for (let i = 0; i < 200; i++) { const ge = 1 + Math.floor(rr() * 7), pa = Math.max(0, ge - Math.floor(rr() * 3)), age = Math.round(18 + 22 * rr()), d = new Date(Date.UTC(2025, 2, 1) + Math.floor(rr() * 120) * 864e5);
      rows.push({ id: 'P' + String(i + 1).padStart(3, '0'), age, gestite: ge, parite: pa, apgar: Math.min(10, Math.max(0, Math.round(8 + 1.5 * nz()))), satisfaction: 1 + Math.floor(rr() * 5), cout: Math.round(Math.exp(11 + 0.5 * nz()) / 100) * 100, date_admission: d.toISOString().slice(0, 10) }); }
    rows[5].id = rows[4].id; rows[60].id = rows[12].id; rows[61].id = rows[12].id; rows[20].age = 99; rows[33].age = 99; rows[47].age = 150; rows[7].satisfaction = 9; rows[88].satisfaction = 9; rows[15].parite = rows[15].gestite + 2; rows[16].parite = rows[16].gestite + 1;
    rows[70].cout = 5000000; rows[71].cout = 4200000; rows[90].date_admission = '2024-11-02'; rows[91].date_admission = '2026-01-15'; rows[100].age = ''; rows[101].cout = '';
    const K = ['id', 'age', 'gestite', 'parite', 'apgar', 'satisfaction', 'cout', 'date_admission']; fs.writeFileSync(D('donnees_audit_fictives.csv'), K.join(';') + '\n' + rows.map(r => K.map(k => r[k]).join(';')).join('\n'));
    const col = k => rows.map(r => r[k] === '' ? NaN : +r[k]), du = A.auditDups(rows.map(r => r.id)), fc = A.auditFences(col('cout')), fa = A.auditFences(col('age')), ru = A.auditRule(col('parite'), '<=', col('gestite'));
    const ok = (a, b) => JSON.stringify(a) === JSON.stringify(b) ? 1 : 0;
    const chk = [ok(A.auditCodes(col('age')).codes, []), ok(A.auditCodes(col('age').filter(v => v !== 150)).codes, [99]), ok(A.auditCodes(col('satisfaction')).codes, [9]), ok(A.auditCodes(col('apgar')).codes, []), ok(A.auditCodes(col('parite')).codes, []), ok(A.auditCodes([1, 2, 3, 8, 2], []).codes, [8]), ok(A.auditCodes([0, 1, 2, 3, 4, 5, 6, 7, 8], []).codes, []), ok(A.auditCodes([10, 12, 15, 9], [9]).codes, [9]),
      ok(A.auditKoboBounds('. >= 15 and . <= 49'), [15, 49]), ok(A.auditKoboBounds('.<100'), [NaN, 100].map(v => v)), ok(A.auditKoboBounds('selected(., "a")'), null), ok(A.auditParseRule('parite <= gestite'), { a: 'parite', op: '<=', b: 'gestite' }),
      ok(A.auditFramePeriod('du 01/03/2025 au 30/06/2025'), ['2025-03-01', '2025-06-30']), ok(A.auditFramePeriod('mars à juin 2025'), ['2025-03-01', '2025-06-30']), ok(A.auditFramePeriod('2025'), ['2025-01-01', '2025-12-31']),
      ok(A.fileSlug('donnees_cesarienne_fictives.csv'), 'donnees_cesarienne_fictives'), ok(A.fileSlug('Enquête paludisme Labé 2025.xlsx'), 'Enquete_paludisme_Labe_2025'), ok(A.fileSlug(''), 'fichier')];
    R.c2a = { dupExtra: du.extra.map(i => i + 1), fences: [fc.lo, fc.hi, fc.idx.length, fa.lo, fa.hi, fa.idx.length], rule: ru.map(i => i + 1), chk }; }
  // Étape C2d : carnet de décisions (réouverture, analyse relancée, une ligne par test, raison du modèle réduit, noms uniformes, contrôle consulté, heure UTC)
  { const c36 = fs.readFileSync(path.join(SRC, 'p36_carnet.js'), 'utf8'); vm.runInContext('var L = (fr, en) => LANG === "fr" ? fr : en, ACAD = {}, acadSave = () => {}, bF = (x, d) => Number.isFinite(x) ? fmt(x, d).replace(/^-(?=\\d)/, "−") : "–";' + cut(c36, '// début des fonctions testées du carnet', '// fin des fonctions testées du carnet') + ';this.CN={carnetOf,carnetBoth,carnetName,carnetOpenSha,carnetAnalysis,carnetModelText,carnetAuditText,carnetStamp,carnetText}', ctx); const N = ctx.CN, F = 'essai.csv';
    N.carnetOpenSha(F, 10, 3, 'abc'); N.carnetOpenSha(F, 10, 3, 'abc'); N.carnetOpenSha(F, 12, 3, 'def'); const E = () => N.carnetOf(F).entries;
    const p1a = [/^Fichier ouvert : essai\.csv \(10 lignes, 3 colonnes ; SHA-256 abc\)$/.test(E()[0].fr), E()[1].fr === 'Fichier rouvert (même empreinte) : essai.csv', E()[1].en === 'File reopened (same fingerprint): essai.csv', /^Fichier ouvert : essai\.csv \(12 lignes/.test(E()[2].fr)];
    const L1 = [{ k: 'plan', fn: () => 'A' }, { k: 'test', fn: () => 'age : t' }, { k: 'test', fn: () => 'parite : MW' }, { k: 'test', fn: () => 'cout : MW' }]; N.carnetAnalysis(F, L1); const n1 = E().length; N.carnetAnalysis(F, L1); const n2 = E().length;
    const p1b = [n1 === 7, n2 === 8, E()[7].fr === 'Analyse relancée, réglages inchangés', E()[7].en === 'Analysis run again, settings unchanged'];
    const txt = N.carnetText(F).split('\r\n'), p2 = [E().filter(e => e.k === 'test').length === 3, txt.filter(l => /\t(Test retenu|Test chosen)\t/.test(l)).length === 3];
    const red = { n: 450, terms: 9, epv: 15.4 }, mt = N.carnetBoth(() => N.carnetModelText({ cur: red, full: { n: 342, terms: 20, epv: 2.9 }, reduced: red, need: true, dropped: ['age', 'difficultes/cout'] }));
    const p3 = [mt.fr.includes('modèle complet : 2,9 événements par paramètre (< 10) ; modèle réduit aux variables associées à p < 0,20 : 9 paramètres, 15,4 événements par paramètre'), mt.en.includes('full model: 2.9 events per parameter (< 10); model reduced to variables associated at p < 0.20: 9 parameters, 15.4 events per parameter'), mt.fr.includes('variables écartées : age, difficultes : cout')];
    const nm = s => N.carnetBoth(() => N.carnetName(s)), p4 = [nm('difficultes/transport').fr === 'difficultes : transport', nm('difficultes/transport').en === 'difficultes: transport', nm('moyens_paiement : especes').fr === 'moyens_paiement : especes', nm('moyens_paiement : especes').en === 'moyens_paiement: especes', nm('age').fr === 'age'];
    const au = N.carnetBoth(() => N.carnetAuditText({ recoded: {}, dropped: 0, nIssues: 0 })), au2 = N.carnetBoth(() => N.carnetAuditText({ recoded: { age: { name: 'age', codes: [99], n: 2 } }, dropped: 3, nIssues: 5 }));
    const p5 = [au.fr === 'Contrôle consulté : aucun recodage ni exclusion', au.en === 'Check consulted: no recoding or exclusion', au2.fr === 'Contrôle appliqué : codes recodés en manquants : age (99 : 2 valeurs) ; doublons exclus : 3 lignes', au2.en === 'Check applied: codes recoded as missing: age (99: 2 values); duplicates excluded: 3 rows',
      N.carnetStamp(new Date(Date.UTC(2026, 11, 24, 8, 5, 9))) === '2026-12-24 08:05:09', txt[2] === 'Heures en temps universel coordonné (UTC).' || txt[2] === 'Times in Coordinated Universal Time (UTC).', E().every(e => e.utc)];
    R.c2d = { p1: p1a.concat(p1b).map(Number), p2: p2.map(Number), p3: p3.map(Number), p4: p4.map(Number), p5: p5.map(Number) }; }
  // Étape B4e : source sous les tableaux (saisie de l'auteur, sinon nom du fichier analysé) et singulier de « point »
  { const c28 = fs.readFileSync(path.join(SRC, 'p28_academique.js'), 'utf8'); vm.runInContext('var L = (fr, en) => LANG === "fr" ? fr : en, aFr = () => LANG === "fr";' + cut(c28, 'function acadSrcText', '// fin acadSrcText') + cut(c28, 'const aPts', 'const aPc') + ';this.SRC={acadSrcText,aPts}', ctx);
    const S = ctx.SRC, exp = ['fichier « donnees_cesarienne.csv »', 'Registre de la maternité, 2025', '', 'fichier « menages.xlsx »'], got = [S.acadSrcText('donnees_cesarienne.csv', ''), S.acadSrcText('donnees_cesarienne.csv', '  Registre de la maternité, 2025 '), S.acadSrcText('', ''), S.acadSrcText('menages.xlsx', undefined)];
    const pts = [[0.6, 'point'], [-1.94, 'point'], [1.96, 'points'], [-2, 'points'], [25.6, 'points']].map(([v, w]) => S.aPts(v) === w ? 1 : 0);
    R.b4e = { srcOk: got.every((g, i) => g === exp[i]) ? 1 : 0, srcBad: got.some(g => /^\s*[-+]?\d+([.,]\d+)?\s*$/.test(g)) ? 1 : 0, pts }; }
  const ok = ces.slice(1).map((_, i) => i).filter(i => ind[i] && Number.isFinite(age[i]) && niv[i] && raw('uterus_cicatriciel')[i]), ucic = raw('uterus_cicatriciel');
  const Xr = ok.map(i => [1, ucic[i] === 'Oui' ? 1 : 0, age[i], ...LV.slice(1).map(l => niv[i] === l ? 1 : 0)]), yr = ok.map(i => ind[i] === 'Non' ? 1 : 0), hc = ctx.glmHC0(Xr, yr, 'poisson');
  // Étape B4b : AIC, BIC et rapport de vraisemblance (logistique, même échantillon), régression linéaire et erreurs types HC3, règle du tau-b
  const gl1 = ctx.glm(Xr, yr, 'binomial'), gl0 = ctx.glm(Xr.map(r => r.slice(0, 3)), yr, 'binomial'), lr = ctx.lrTest(gl0, gl1);
  const okL = ces.slice(1).map((_, i) => i).filter(i => Number.isFinite(cout[i]) && Number.isFinite(age[i]) && LV.includes(niv[i])), XL = okL.map(i => [1, age[i], ...LV.slice(1).map(l => niv[i] === l ? 1 : 0)]), yL = okL.map(i => cout[i]);
  const lm1 = ctx.glm(XL, yL, 'gaussian'), h3 = ctx.glmHC3(XL, yL), eL = yL.map((v, i) => v - lm1.mu[i]);
  const kwC = (a, b) => { const q = ctx.kendallWhy(a, b); return !q ? [0, 0] : q.why === 'ord' ? [2, 0] : [1, q.k]; }, seq = n => Array.from({ length: 40 }, (_, i) => i % n);
  const parA = pair(age, raw('parite').map(num)), nivN = niv.map(v => LV.indexOf(v) + 1).filter(v => v > 0);
  R.b4b = { logit: [gl1.aic, gl1.bic, gl0.aic, gl0.bic], lr: [lr.stat, lr.df, lr.p], n: okL.length, lin: [lm1.aic, lm1.bic], hc3Se: h3.se, hc3P: h3.pval, hc3Classic: h3.seClassic,
    kw: [kwC(nivN, nivN.map((v, i) => (v * 7 + i) % 5 + 1)), kwC(parA.map(q => q[0]), parA.map(q => q[1])), kwC(seq(10), seq(40).map(v => v * 1.5)), kwC(seq(11), seq(40).map(v => v * 1.5)), kwC(seq(40).map(v => v / 3), seq(40).map(v => v * v))] };
  R.b2a = { prBeta: hc.beta, prSe: hc.se, prP: hc.pval, n: ok.length, units: [age, cout, poids, raw('parite').map(num)].map(v => ctx.U.acadUnitAuto(v.filter(Number.isFinite))) };
  // Étape B2b : effectifs attendus, Mantel-Haenszel (deux jeux de strates), IC exact de la médiane, IC de la moyenne, bootstrap BCa
  const mom = raw('moment_intervention'), prov = raw('provenance'), mhOf = (ex, ev, st, lv) => lv.map(l => { const ii = ex.map((_, i) => i).filter(i => st[i] === l && ex[i] && ev[i]);
    return [[ii.filter(i => ex[i] === 'Oui' && ev[i] === 'Oui').length, ii.filter(i => ex[i] === 'Oui' && ev[i] === 'Non').length], [ii.filter(i => ex[i] === 'Non' && ev[i] === 'Oui').length, ii.filter(i => ex[i] === 'Non' && ev[i] === 'Non').length]]; });
  const mhv = o => [o.or, o.lo, o.hi, o.chi, o.p, o.crude.or, o.crude.lo, o.crude.hi, o.bd.stat, o.bd.tarone, o.bd.p], wv = o => o.woolf.flatMap(w => [w.or, w.lo, w.hi]);
  const evN = ind.map(v => v === 'Non' ? 'Oui' : v === 'Oui' ? 'Non' : ''), t1 = mhOf(ucic, evN, mom, ['Jour', 'Nuit']), m1 = ctx.mantelHaenszel(t1);
  const mf = fs.readFileSync(D('donnees_mh_fictives.csv'), 'utf8').trim().split(/\r?\n/).slice(1).map(l => l.split(';')), SL = ['< 20 ans', '20–34 ans', '≥ 35 ans'];
  const t2 = mhOf(mf.map(r => r[1]), mf.map(r => r[2]), mf.map(r => r[0]), SL), m2 = ctx.mantelHaenszel(t2), ei = ctx.expectedInfo(xtab(mot, ind60, MOT, ['Non', 'Oui']));
  const cf = cout.filter(Number.isFinite), cR = cout.filter((v, i) => Number.isFinite(v) && prov[i] === 'Rural'), cU = cout.filter((v, i) => Number.isFinite(v) && prov[i] === 'Urbain'), a12 = age.filter(Number.isFinite).slice(0, 12);
  const mci = v => { const m = ctx.medianCI(v); return [m.med, m.lo, m.hi, m.k, m.cover]; }, mc = ctx.meanCI(cf), med = v => ctx.quantile(v, 0.5), mean = v => v.reduce((s, x) => s + x, 0) / v.length;
  const bd = ctx.bootBCa([cU, cR], g => med(g[0]) - med(g[1])), bm = ctx.bootBCa([cf], g => mean(g[0]));
  R.b2b = { exp: [ei.min, ei.lt5, ei.share], t1: t1.flat(2), mh1: mhv(m1), w1: wv(m1), t2: t2.flat(2), mh2: mhv(m2), w2: wv(m2), sl: SL,
    medAll: mci(cf), medRural: mci(cR), med12: mci(a12), a12, mean: [mc.mean, mc.lo, mc.hi], bootMed: [bd.est, bd.lo, bd.hi], bootMean: [bm.est, bm.lo, bm.hi],
    bootMedZA: [bd.z0, bd.a], bootMeanZA: [bm.z0, bm.a], bootMedT: bd.t, bootMeanT: bm.t };
  // Étape B3a : données appariées (McNemar, Stuart-Maxwell, t apparié, Wilcoxon signé) et concordance (Kappa simple et pondéré, PABAK, ICC, Bland-Altman)
  const lkL = fs.readFileSync(D('donnees_likert_fictives.csv'), 'utf8').trim().split(/\r?\n/), lkH = lkL[0].split(';'), lkR = lkL.slice(1).map(l => l.split(';')), col = n => lkR.map(r => r[lkH.indexOf(n)]);
  const pairQ = (a, b, lv) => { const A = col(a), B = col(b), ii = A.map((_, i) => i).filter(i => lv.includes(A[i]) && lv.includes(B[i])); return lv.map(x => lv.map(y => ii.filter(i => A[i] === x && B[i] === y).length)); };
  const pairN = (a, b) => { const A = col(a).map(num), B = col(b).map(num), ii = A.map((_, i) => i).filter(i => Number.isFinite(A[i]) && Number.isFinite(B[i])); return [ii.map(i => A[i]), ii.map(i => B[i])]; };
  const tC = pairQ('connait_signes_avant', 'connait_signes_apres', ['Non', 'Oui']), mc1 = ctx.mcnemarTest(tC), sm2 = ctx.stuartMaxwell(tC), NIV = ['Faible', 'Moyen', 'Élevé'], tN = pairQ('niveau_connaissance_avant', 'niveau_connaissance_apres', NIV), sm3 = ctx.stuartMaxwell(tN);
  const c40 = (() => { const A = col('connait_signes_avant').slice(0, 40), B = col('connait_signes_apres').slice(0, 40), ii = A.map((_, i) => i).filter(i => A[i] && B[i]); return [['Non', 'Oui'].map(x => ['Non', 'Oui'].map(y => ii.filter(i => A[i] === x && B[i] === y).length))].map(t => [t, ctx.mcnemarTest(t)])[0]; })();
  const [sa, sb] = pairN('score_avant', 'score_apres'), pt = ctx.pairedT(sa, sb), ws = ctx.wilcoxonSigned(sa, sb), [atA, atB] = pairN('attente_min_avant', 'attente_min_apres'), wAt = ctx.wilcoxonSigned(atA, atB);
  const tT = pairQ('tdr_lecteur_1', 'tdr_lecteur_2', ['Négatif', 'Positif']), kT = ctx.cohenKappa(tT), tK = pairQ('risque_enqueteur_1', 'risque_enqueteur_2', NIV), kS = ctx.cohenKappa(tK), kW = ctx.cohenKappa(tK, 'quad');
  const [p1, p2] = pairN('pas_mmhg_1', 'pas_mmhg_2'), ic = ctx.iccTwoWay(p1, p2), ba = ctx.blandAltman(p1, p2), kv = k => [k.kappa, k.se, k.lo, k.hi, k.se0, k.z, k.p, k.agree, k.pabak];
  R.b3a = { tC: tC.flat(), mc: [mc1.stat, mc1.pChi, mc1.pEx], sm2: [sm2.stat, sm2.p], tN: tN.flat(), sm3: [sm3.stat, sm3.df, sm3.p], t40: c40[0].flat(), mc40: [c40[1].m, c40[1].pEx, c40[1].pChi],
    pt: [pt.n, pt.md, pt.sd, pt.t, pt.df, pt.p, pt.lo, pt.hi, pt.dz], ws: [ws.V, ws.n, ws.z, ws.p, ws.r], wa: [wAt.V, wAt.n, wAt.z, wAt.p, wAt.r], wd: (() => { const L2 = fs.readFileSync(D('donnees_appariees_large_fictives.csv'), 'utf8').trim().split(/\r?\n/), H = L2[0].split(';'), Rw = L2.slice(1).map(l => l.split(';')), g = n => Rw.map(r => num(r[H.indexOf(n)])), A = g('douleur_avant'), B = g('douleur_apres'), ii = A.map((_, i) => i).filter(i => Number.isFinite(A[i]) && Number.isFinite(B[i])), w = ctx.wilcoxonSigned(ii.map(i => A[i]), ii.map(i => B[i])); return [w.V, w.n, w.z, w.p, w.r]; })(),
    tT: tT.flat(), kT: kv(kT), tK: tK.flat(), kS: kv(kS), kW: kv(kW), icc: [ic.n, ic.MSR, ic.MSC, ic.MSE, ic.A.icc, ic.A.lo, ic.A.hi, ic.C.icc, ic.C.lo, ic.C.hi],
    ba: [ba.n, ba.bias, ba.sd, ...ba.biasCI, ba.lo, ba.hi, ...ba.loCI, ...ba.hiCI, ba.slope, ba.pSlope] };
  // Étape B3b : régression ordinale à cotes proportionnelles (polrFit) et test de Brant (brantTest), satisfaction à 5 niveaux
  const odL = fs.readFileSync(D('donnees_ordinales_fictives.csv'), 'utf8').trim().split(/\r?\n/).slice(1).map(l => l.split(';')), SATo = ['Pas du tout satisfaite', 'Peu satisfaite', 'Moyennement satisfaite', 'Satisfaite', 'Très satisfaite'];
  const odC = odL.filter(r => r[1] !== '' && SATo.includes(r[4])), Xo = odC.map(r => [r[2] === 'Urbain' ? 1 : 0, +r[1], r[3] === 'Bon' ? 1 : 0]), yo = odC.map(r => SATo.indexOf(r[4]));
  const po = ctx.polrFit(Xo, yo, 5), br = ctx.brantTest(Xo, yo, 5, [[0], [1], [2]]);
  R.b3b = { n: po.n, orCI: po.beta.map((b, m) => [Math.exp(b), Math.exp(po.lo[m]), Math.exp(po.hi[m])]).flat(), beta: po.beta, se: po.se, theta: po.theta, seTheta: po.seTheta, ll: po.ll, conv: po.conv, brOmni: [br.omni.stat, br.omni.df, br.omni.p], brVars: br.vars.map(v => [v.stat, v.df, v.p]).flat(), cut: br.cut.map(c => c.beta).flat() }; }
// Étape D2 bis : estimation sur domaine (sous-groupe d'une enquête) ; le plan complet est gardé, comme subset() du package survey
{ const L0 = fs.readFileSync(D('donnees_enquete_domaines_fictives.csv'), 'utf8').trim().split(/\r?\n/).slice(1).map(l => l.split(';'));
  const S = { w: L0.map(r => +r[3]), cl: L0.map(r => r[2]), st: L0.map(r => r[1]) }, y = L0.map(r => r[7] === '' ? NaN : r[7] === 'Oui' ? 1 : 0), all = L0.map((_, i) => i);
  const sel = f => all.filter(f), on = (ids, a) => ids.map(i => a[i]);
  const prop = ids => { const q = ctx.svyProp(on(ids, y), on(ids, S.w), on(ids, S.cl), on(ids, S.st), ctx.svyPadOf(S, ids)); return [q.p, q.se, q.lo, q.hi]; };
  const fitD = (ids, X) => { const f = ctx.glm(ids.map(X), on(ids, y), 'binomial', null, on(ids, S.w), on(ids, S.cl), on(ids, S.st), ctx.svyPadOf(S, ids)); return { beta: f.beta, se: f.se, p: f.pval, df: f.dfD }; };
  const fem = sel(i => L0[i][5] !== ''), dq = ctx.svyDeff(fem.map(i => L0[i][5] === 'Femme' ? 1 : 0), on(fem, S.w), on(fem, S.cl), on(fem, S.st), NaN, ctx.svyPadOf(S, fem));
  const ys = sel(i => Number.isFinite(y[i]) && L0[i][5] !== ''), yu = ys.filter(i => L0[i][4] === 'Urbain'), AG = ['25-49 ans', '50 ans et plus'];
  R.domaine = { urbain: prop(sel(i => Number.isFinite(y[i]) && L0[i][4] === 'Urbain')), rural: prop(sel(i => Number.isFinite(y[i]) && L0[i][4] === 'Rural')),
    femme: [dq.p, dq.se, dq.lo, dq.hi, dq.deff], glmSexe: fitD(ys, i => [1, L0[i][5] === 'Homme' ? 1 : 0]),
    glmUrbain: fitD(yu, i => [1, L0[i][6] === AG[1] ? 1 : 0]) }; }
// Étape D3 : modèle pondéré sans degré de liberté (3 strates de 2 grappes, 4 paramètres) : coefficients et erreurs types, mais ni valeur p ni IC, comme R
{ const L1 = fs.readFileSync(D('donnees_enquete_peu_grappes_fictives.csv'), 'utf8').trim().split(/\r?\n/).slice(1).map(l => l.split(';')), EAU = ['Puits', 'Rivière', 'Robinet'];
  const f = ctx.glm(L1.map(r => [1].concat(EAU.map(e => r[6] === e ? 1 : 0))), L1.map(r => r[7] === 'Oui' ? 1 : 0), 'binomial', null, L1.map(r => +r[3]), L1.map(r => r[2]), L1.map(r => r[1]));
  const g = ctx.glm(L1.map(r => [1, r[4] === 'Homme' ? 1 : 0]), L1.map(r => r[7] === 'Oui' ? 1 : 0), 'binomial', null, L1.map(r => +r[3]), L1.map(r => r[2]), L1.map(r => r[1]));
  R.ddlNul = { beta: f.beta, se: f.se, dfLow: f.dfLow ? 1 : 0, pNaN: f.pval.every(p => Number.isNaN(p)) ? 1 : 0, sexe: { beta: g.beta, se: g.se, p: g.pval, df: g.dfD, dfLow: g.dfLow ? 1 : 0 } }; }
fs.writeFileSync(D('resultats_js.json'), JSON.stringify(R, null, 1)); console.log('Calculs JavaScript terminés : resultats_js.json. Lancez maintenant : Rscript verifier_contre_R.R');
