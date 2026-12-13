// PaluAlerte — tests de validation des calculs contre R
// Usage : node run_tests.js  (produit resultats_js.json et des fichiers de données), puis Rscript verifier_contre_R.R
const fs = require('fs'), vm = require('vm'), path = require('path');
const SRC = path.join(__dirname, '..', 'src');
const code = ['p2_i18n.js', 'p3_stats.js', 'p3b_stats2.js'].map(f => fs.readFileSync(path.join(SRC, f), 'utf8')).join('\n').replace(/^const \$ = .*$/m, '');
const c15 = fs.readFileSync(path.join(SRC, 'p15_v41.js'), 'utf8'), c13 = fs.readFileSync(path.join(SRC, 'p13_country.js'), 'utf8');
const cut = (src, a, b) => { const i = src.indexOf(a), j = b ? src.indexOf(b, i + 1) : src.length; return src.slice(i, j); };
const extra = cut(c15, 'function projPI', '/* ---------- 3.') + cut(c15, 'function lmmRI', '/* ---------- 4.') + cut(c15, '/* ---------- Modèle logistique mixte', '/* ---------- Parcours') + cut(c13, 'function spearman', 'async function renderSante');
const ctx = { console, Math, Number, Array, Object, JSON, String, Set, navigator: { language: 'fr' }, document: {}, window: {} }; vm.createContext(ctx);
vm.runInContext(code + extra + ';this.A={chi2Test,fisher2x2,welchT,anova1,mannWhitney,kruskal,glm,svyProp,svyDomain,waldTest,lmmRI,glmmLogit,projPI,spearman,ineq,wilson}', ctx);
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
const f = A.glm(X, y, 'binomial', null, w, cl, st); R.svy = { beta: f.beta, se: f.se, p: f.pval, df: f.dfD, wald: A.waldTest(f, [2, 3]).p, prop: A.svyProp(y, w, cl, st), dom: [0, 1, 2].map(k => A.svyDomain(y, w, cl, st, Sv.map(r => r.g === k))) };
// 3. Modèles mixtes
const G = [], Xm = [], ym = [], yb = [], nb = []; for (let j = 0; j < 25; j++) { const u = nrm() * 0.6; for (let i = 0; i < 4 + Math.floor(rnd() * 10); i++) { const a = rnd() * 15, b = rnd() * 8, N = 60 + Math.floor(rnd() * 250), p = 1 / (1 + Math.exp(-(-1.2 + 0.06 * a - 0.12 * b + u))); let k = 0; for (let t = 0; t < N; t++) if (rnd() < p) k++; G.push('c' + j); Xm.push([1, a, b]); ym.push(-1 + 0.08 * a - 0.1 * b + u + nrm()); yb.push(k); nb.push(N); } }
fs.writeFileSync(D('donnees_mixtes.csv'), 'g,a,b,ylin,y,n\n' + G.map((g, i) => [g, Xm[i][1], Xm[i][2], ym[i], yb[i], nb[i]].join(',')).join('\n'));
const L1 = A.lmmRI(Xm, ym, G), M1 = A.glmmLogit(Xm, yb, nb, G); R.lmm = { beta: L1.beta, se: L1.se, tau2: L1.tau2, s2: L1.sigma2 }; R.glmm = { beta: M1.beta, se: M1.se, sigma: M1.sigma, dev: M1.dev };
// 4. Projection, Spearman, inégalités
const yr = [2015, 2016, 2017, 2018, 2019, 2020, 2021, 2022, 2023, 2024], vv = [120, 115, 118, 104, 101, 99, 95, 93, 88, 86]; R.pi = A.projPI(yr, vv)(2030);
const xs = [3, 1, 4, 1, 5, 9, 2, 6, 5, 3], ys = [2, 7, 1, 8, 2, 8, 1, 8, 2, 8]; R.spearman = A.spearman(xs, ys);
const I = A.ineq([40, 33, 27, 20, 12].map((v, k) => ({ Value: v, CharacteristicOrder: k, DenominatorWeighted: 500 + 50 * k }))); R.sii = I.sii; R.rii = I.rii;
fs.writeFileSync(D('resultats_js.json'), JSON.stringify(R, null, 1)); console.log('Calculs JavaScript terminés : resultats_js.json. Lancez maintenant : Rscript verifier_contre_R.R');
