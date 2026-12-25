/* ===================== Bibliothèque statistique (suite) ===================== */
// Lois de probabilité
function normCdf(z) { const q = 0.5 * gammaQ(0.5, z * z / 2); return z >= 0 ? 1 - q : q; }
function normInv(p) { // Acklam (2003), erreur relative < 1,15e-9
  const a = [-3.969683028665376e+01, 2.209460984245205e+02, -2.759285104469687e+02, 1.383577518672690e+02, -3.066479806614716e+01, 2.506628277459239e+00],
    b = [-5.447609879822406e+01, 1.615858368580409e+02, -1.556989798598866e+02, 6.680131188771972e+01, -1.328068155288572e+01],
    c = [-7.784894002430293e-03, -3.223964580411365e-01, -2.400758277161838e+00, -2.549732539343734e+00, 4.374664141464968e+00, 2.938163982698783e+00],
    d = [7.784695709041462e-03, 3.224671290700398e-01, 2.445134137142996e+00, 3.754408661907416e+00];
  if (p <= 0) return -Infinity; if (p >= 1) return Infinity;
  const pl = 0.02425; let q, r;
  if (p < pl) { q = Math.sqrt(-2 * Math.log(p)); return (((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) / ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1); }
  if (p > 1 - pl) { q = Math.sqrt(-2 * Math.log(1 - p)); return -(((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) / ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1); }
  q = p - 0.5; r = q * q; return (((((a[0] * r + a[1]) * r + a[2]) * r + a[3]) * r + a[4]) * r + a[5]) * q / (((((b[0] * r + b[1]) * r + b[2]) * r + b[3]) * r + b[4]) * r + 1);
}
function gammaP(a, x) { if (x <= 0) return 0; if (x < a + 1) { let s = 1 / a, t = s, n = a; for (let i = 0; i < 500; i++) { n++; t *= x / n; s += t; if (Math.abs(t) < Math.abs(s) * 1e-15) break; } return s * Math.exp(-x + a * Math.log(x) - lgamma(a)); } return 1 - gammaQcf(a, x); }
function gammaQcf(a, x) { let b = x + 1 - a, c = 1 / 1e-300, d = 1 / b, h = d; for (let i = 1; i < 500; i++) { const an = -i * (i - a); b += 2; d = an * d + b; if (Math.abs(d) < 1e-300) d = 1e-300; c = b + an / c; if (Math.abs(c) < 1e-300) c = 1e-300; d = 1 / d; const del = d * c; h *= del; if (Math.abs(del - 1) < 1e-15) break; } return Math.exp(-x + a * Math.log(x) - lgamma(a)) * h; }
function gammaQ(a, x) { if (x <= 0) return 1; return x < a + 1 ? 1 - gammaP(a, x) : gammaQcf(a, x); }
const chi2Sf = (x, df) => x <= 0 ? 1 : gammaQ(df / 2, x / 2);
function betacf(a, b, x) { let qab = a + b, qap = a + 1, qam = a - 1, c = 1, d = 1 - qab * x / qap; if (Math.abs(d) < 1e-300) d = 1e-300; d = 1 / d; let h = d;
  for (let m = 1; m <= 300; m++) { const m2 = 2 * m; let aa = m * (b - m) * x / ((qam + m2) * (a + m2)); d = 1 + aa * d; if (Math.abs(d) < 1e-300) d = 1e-300; c = 1 + aa / c; if (Math.abs(c) < 1e-300) c = 1e-300; d = 1 / d; h *= d * c;
    aa = -(a + m) * (qab + m) * x / ((a + m2) * (qap + m2)); d = 1 + aa * d; if (Math.abs(d) < 1e-300) d = 1e-300; c = 1 + aa / c; if (Math.abs(c) < 1e-300) c = 1e-300; d = 1 / d; const del = d * c; h *= del; if (Math.abs(del - 1) < 1e-15) break; } return h; }
function ibeta(x, a, b) { if (x <= 0) return 0; if (x >= 1) return 1; const bt = Math.exp(lgamma(a + b) - lgamma(a) - lgamma(b) + a * Math.log(x) + b * Math.log(1 - x));
  return x < (a + 1) / (a + b + 2) ? bt * betacf(a, b, x) / a : 1 - bt * betacf(b, a, 1 - x) / b; }
const tSf2 = (t, df) => ibeta(df / (df + t * t), df / 2, 0.5); // P(|T| > |t|)
const fSf = (f, d1, d2) => f <= 0 ? 1 : ibeta(d2 / (d2 + d1 * f), d2 / 2, d1 / 2);
// Quantile de la loi F (comme qf dans R), par dichotomie sur la fonction de survie
function fQuant(p, d1, d2) { if (!(p > 0 && p < 1)) return NaN; let lo = 0, hi = 1; while (1 - fSf(hi, d1, d2) < p && hi < 1e8) { lo = hi; hi *= 2; }
  for (let i = 0; i < 200; i++) { const m = (lo + hi) / 2; if (1 - fSf(m, d1, d2) < p) lo = m; else hi = m; if (hi - lo < 1e-13 * Math.max(1, hi)) break; } return (lo + hi) / 2; }
// Montants (valeurs entières, au moins 1 000 en valeur absolue : francs, grammes…) : sans décimales dans les tableaux ; sinon d décimales
function amtDec(x, d) { const v = (x || []).filter(Number.isFinite); if (!v.length || !v.every(Number.isInteger)) return d; let m = 0; for (const a of v) m = Math.max(m, Math.abs(a)); return m >= 1000 ? 0 : d; }
// IC 95 % de l'alpha de Cronbach (Feldt, Woodruff et Salih, 1987) : (1 − α) / (1 − a) suit une loi F(n − 1, (n − 1)(k − 1))
function alphaFeldt(a, n, k, conf = 0.95) { const d1 = n - 1, d2 = (n - 1) * (k - 1), q = (1 - conf) / 2; if (!(d1 > 0 && d2 > 0) || !Number.isFinite(a)) return [NaN, NaN];
  return [1 - (1 - a) * fQuant(1 - q, d1, d2), 1 - (1 - a) * fQuant(q, d1, d2)]; }
function tInv975(df) { let lo = 0, hi = 50; for (let i = 0; i < 100; i++) { const m = (lo + hi) / 2; if (tSf2(m, df) > 0.05) lo = m; else hi = m; } return (lo + hi) / 2; }

// Descriptifs
function describe(a) { const v = a.filter(Number.isFinite); const n = v.length; if (!n) return { n: 0 };
  // Asymétrie G1 et aplatissement en excès G2, corrigés pour l'échantillon (Joanes et Gill, 1998 ; type 2 de e1071, comme SPSS et Excel)
  const m = mean(v), s = sd(v), mo = k => v.reduce((q, x) => q + (x - m) ** k, 0) / n, m2 = mo(2);
  const sk = n > 2 ? mo(3) / m2 ** 1.5 * Math.sqrt(n * (n - 1)) / (n - 2) : 0, ku = n > 3 ? ((n + 1) * (mo(4) / (m2 * m2) - 3) + 6) * (n - 1) / ((n - 2) * (n - 3)) : NaN;
  return { n, mean: m, sd: s, median: quantile(v, .5), q1: quantile(v, .25), q3: quantile(v, .75), min: Math.min(...v), max: Math.max(...v), skew: sk, kurt: ku }; }
// Test de Shapiro-Wilk : algorithme AS R94 (Royston, 1995), celui de shapiro.test dans R ; 3 ≤ n ≤ 5000
function shapiroWilk(a) { const x = a.filter(Number.isFinite).sort((p, q) => p - q), n = x.length; if (n < 3 || n > 5000 || x[n - 1] - x[0] < 1e-10) return null;
  const poly = (c, z) => { let r = c[0]; if (c.length > 1) { let p = z * c[c.length - 1]; for (let j = c.length - 2; j > 0; j--) p = (p + c[j]) * z; r += p; } return r; };
  const nn2 = Math.floor(n / 2), aa = new Array(nn2 + 1).fill(0);
  if (n === 3) aa[1] = Math.SQRT1_2;
  else { const m = [0], an25 = n + 0.25; let summ2 = 0; for (let i = 1; i <= nn2; i++) { m[i] = normInv((i - 0.375) / an25); summ2 += m[i] * m[i]; }
    summ2 *= 2; const ssumm2 = Math.sqrt(summ2), rsn = 1 / Math.sqrt(n), a1 = poly([0, 0.221157, -0.147981, -2.07119, 4.434685, -2.706056], rsn) - m[1] / ssumm2; let i1, fac;
    if (n > 5) { i1 = 3; const a2 = -m[2] / ssumm2 + poly([0, 0.042981, -0.293762, -1.752461, 5.682633, -3.582633], rsn); fac = Math.sqrt((summ2 - 2 * m[1] * m[1] - 2 * m[2] * m[2]) / (1 - 2 * a1 * a1 - 2 * a2 * a2)); aa[2] = a2; }
    else { i1 = 2; fac = Math.sqrt((summ2 - 2 * m[1] * m[1]) / (1 - 2 * a1 * a1)); }
    aa[1] = a1; for (let i = i1; i <= nn2; i++) aa[i] = -m[i] / fac; }
  // W = carré de la corrélation entre les coefficients et les valeurs ordonnées (calcul de 1 − W pour la précision)
  const rg = x[n - 1] - x[0], xs = x.map(v => v / rg), co = x.map((_, i) => i < nn2 ? -aa[i + 1] : i >= n - nn2 ? aa[n - i] : 0), sa = mean(co), sx = mean(xs);
  let ssa = 0, ssx = 0, sax = 0; for (let i = 0; i < n; i++) { const u = co[i] - sa, v = xs[i] - sx; ssa += u * u; ssx += v * v; sax += u * v; }
  const r = Math.sqrt(ssa * ssx), w1 = (r - sax) * (r + sax) / (ssa * ssx), W = 1 - w1; let p;
  if (n === 3) p = Math.max(0, 6 / Math.PI * (Math.asin(Math.sqrt(W)) - Math.PI / 3));
  else { let y = Math.log(w1), mu, s; const ln = Math.log(n);
    if (n <= 11) { const g = poly([-2.273, 0.459], n); if (y >= g) return { W, p: 1e-99, n }; y = -Math.log(g - y); mu = poly([0.544, -0.39978, 0.025054, -6.714e-4], n); s = Math.exp(poly([1.3822, -0.77857, 0.062767, -0.0020322], n)); }
    else { mu = poly([-1.5861, -0.31082, -0.083751, 0.0038915], ln); s = Math.exp(poly([-0.4803, -0.082676, 0.0030302], ln)); }
    p = normCdf(-(y - mu) / s); }
  return { W, p, n }; }
// Nombre de classes d'un histogramme selon la règle de Freedman et Diaconis (1981), comme nclass.FD dans R
function nclassFD(a) { const x = a.filter(Number.isFinite).map(v => +v.toPrecision(5)), n = x.length; if (!n) return 1; let h = 2 * (quantile(x, .75) - quantile(x, .25));
  if (h === 0) { let al = 1 / 4; while (h === 0 && (al /= 2) >= 1 / 512) h = (quantile(x, 1 - al) - quantile(x, al)) / (1 - 2 * al); }
  return h > 0 ? Math.max(1, Math.ceil((Math.max(...x) - Math.min(...x)) / (h * Math.pow(n, -1 / 3)))) : 1; }
function wilson(x, n, z = 1.959963984540054) { /* z = qnorm(0,975) exact, comme prop.test de R */ if (!n) return [NaN, NaN]; const p = x / n, d = 1 + z * z / n, c = p + z * z / (2 * n), w = z * Math.sqrt(p * (1 - p) / n + z * z / (4 * n * n)); return [(c - w) / d, (c + w) / d]; }

// Tests
function chi2Test(tab) { // tab : tableau de lignes de comptages
  const R = tab.length, C = tab[0].length, rs = tab.map(r => r.reduce((s, v) => s + v, 0)), cs = tab[0].map((_, j) => tab.reduce((s, r) => s + r[j], 0)), N = rs.reduce((s, v) => s + v, 0);
  let x2 = 0, minE = Infinity; for (let i = 0; i < R; i++) for (let j = 0; j < C; j++) { const e = rs[i] * cs[j] / N; minE = Math.min(minE, e); if (e > 0) x2 += (tab[i][j] - e) ** 2 / e; }
  const df = (R - 1) * (C - 1); return { stat: x2, df, p: chi2Sf(x2, df), minE }; }
function fisher2x2(a, b, c, d) { const n = a + b + c + d, r1 = a + b, c1 = a + c, lf = k => lgamma(k + 1);
  const pr = x => Math.exp(lf(r1) + lf(n - r1) + lf(c1) + lf(n - c1) - lf(n) - lf(x) - lf(r1 - x) - lf(c1 - x) - lf(n - r1 - c1 + x));
  const p0 = pr(a); let p = 0; for (let x = Math.max(0, r1 + c1 - n); x <= Math.min(r1, c1); x++) { const q = pr(x); if (q <= p0 * (1 + 1e-7)) p += q; } return Math.min(1, p); }
function welchT(x, y) { const a = describe(x), b = describe(y); const se = Math.sqrt(a.sd ** 2 / a.n + b.sd ** 2 / b.n), t = (a.mean - b.mean) / se;
  const df = (a.sd ** 2 / a.n + b.sd ** 2 / b.n) ** 2 / ((a.sd ** 2 / a.n) ** 2 / (a.n - 1) + (b.sd ** 2 / b.n) ** 2 / (b.n - 1)); return { stat: t, df, p: tSf2(t, df), diff: a.mean - b.mean, lo: a.mean - b.mean - tInv975(df) * se, hi: a.mean - b.mean + tInv975(df) * se }; }
function anova1(groups) { const all = groups.flat(), gm = mean(all), k = groups.length, N = all.length;
  const ssb = groups.reduce((s, g) => s + g.length * (mean(g) - gm) ** 2, 0), ssw = groups.reduce((s, g) => { const m = mean(g); return s + g.reduce((q, v) => q + (v - m) ** 2, 0); }, 0);
  const F = (ssb / (k - 1)) / (ssw / (N - k)); return { stat: F, df1: k - 1, df2: N - k, p: fSf(F, k - 1, N - k) }; }
function ranks(v) { const idx = v.map((x, i) => i).sort((a, b) => v[a] - v[b]), r = new Array(v.length); let ties = 0; let i = 0;
  while (i < idx.length) { let j = i; while (j + 1 < idx.length && v[idx[j + 1]] === v[idx[i]]) j++; const t = j - i + 1; for (let k = i; k <= j; k++) r[idx[k]] = (i + j) / 2 + 1; if (t > 1) ties += t * t * t - t; i = j + 1; } return { r, ties }; }
function mannWhitney(x, y) { const n1 = x.length, n2 = y.length, { r, ties } = ranks(x.concat(y)), R1 = r.slice(0, n1).reduce((s, v) => s + v, 0), U = R1 - n1 * (n1 + 1) / 2, N = n1 + n2;
  const mu = n1 * n2 / 2, s2 = n1 * n2 / 12 * ((N + 1) - ties / (N * (N - 1))), z = (U - mu - 0.5 * Math.sign(U - mu)) / Math.sqrt(s2); return { stat: U, z, p: 2 * (1 - normCdf(Math.abs(z))) }; }
function kruskal(groups) { const all = groups.flat(), N = all.length, { r, ties } = ranks(all); let k = 0, H = 0; groups.forEach(g => { const rs = r.slice(k, k + g.length).reduce((s, v) => s + v, 0); H += rs * rs / g.length; k += g.length; });
  H = 12 / (N * (N + 1)) * H - 3 * (N + 1); H /= 1 - ties / (N ** 3 - N); return { stat: H, df: groups.length - 1, p: chi2Sf(H, groups.length - 1) }; }

/* ===== Étape B1 : tests bivariés et tailles d'effet du rapport académique (vérifiés contre R : tests/verifier_contre_R.R) ===== */
// Loi du khi-deux non centrale : P(X ≤ x), somme de lois du khi-deux centrales pondérées par une loi de Poisson (comme pchisq(x, df, ncp))
function pchisqNC(x, df, ncp) { if (x <= 0) return 0; if (!(ncp > 0)) return 1 - chi2Sf(x, df); const l = ncp / 2, j0 = Math.floor(l); let s = 0;
  const term = j => Math.exp(-l + j * Math.log(l) - lgamma(j + 1)) * (1 - chi2Sf(x, df + 2 * j));
  for (let j = j0; j < j0 + 2000; j++) { const t = term(j); s += t; if (t < 1e-16 && j > j0 + 5) break; }
  for (let j = j0 - 1; j >= 0; j--) { const t = term(j); s += t; if (t < 1e-16) break; } return Math.min(1, s); }
// V de Cramér et IC 95 % par la loi du khi-deux non centrale (Smithson, 2003) : V = √((λ + df) / (N (k − 1))), k = plus petite dimension
function cramerV(tab, conf = 0.95) { const ct = chi2Test(tab), N = tab.flat().reduce((s, v) => s + v, 0), k = Math.min(tab.length, tab[0].length), df = ct.df, q = (1 - conf) / 2, den = N * (k - 1);
  const V = Math.sqrt(ct.stat / den), root = target => { if (pchisqNC(ct.stat, df, 0) < target) return 0; let lo = 0, hi = Math.max(10, ct.stat * 2); while (pchisqNC(ct.stat, df, hi) > target && hi < 1e7) hi *= 2;
    for (let i = 0; i < 200; i++) { const m = (lo + hi) / 2; if (pchisqNC(ct.stat, df, m) > target) lo = m; else hi = m; if (hi - lo < 1e-10 * Math.max(1, hi)) break; } return (lo + hi) / 2; };
  const lL = root(1 - q), lU = root(q);
  return { V, lo: lL > 0 ? Math.min(1, Math.sqrt((lL + df) / den)) : 0, hi: Math.min(1, Math.sqrt((lU + df) / den)), lamLo: lL, lamHi: lU, chi2: ct.stat, df, p: ct.p, minE: ct.minE, N }; }
// Générateur pseudo-aléatoire à graine fixe (mulberry32) : les simulations donnent toujours le même résultat
function rngSeed(seed) { let s = seed >>> 0; return () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
// Test exact de Fisher-Freeman-Halton (tableau r × c) estimé par simulation à marges fixes (Freeman et Halton, 1951),
// comme fisher.test(simulate.p.value = TRUE) : p = (1 + nombre de tableaux au moins aussi improbables) / (B + 1)
// Texte affiché à la place d'une valeur p (et d'un IC) quand un modèle pondéré n'a plus de degré de liberté
const DFLOW_TXT = () => L('non calculable (trop peu de grappes pour le nombre de paramètres)', 'not computable (too few clusters for the number of parameters)');
const DFLOW_CI = () => L('IC non calculable', 'CI not computable');
// Nombre de répétitions et graine des simulations du test de Fisher-Freeman-Halton : écrits dans le rapport et dans la traçabilité
const FFH_B = 20000, FFH_SEED = 2026;
function fisherMC(tab, B = FFH_B, seed = FFH_SEED) { const R = tab.length, C = tab[0].length, rows = [], cols = [];
  tab.forEach((r, i) => r.forEach((v, j) => { for (let k = 0; k < v; k++) { rows.push(i); cols.push(j); } }));
  const N = rows.length, lf = new Float64Array(N + 1); for (let i = 1; i <= N; i++) lf[i] = lf[i - 1] + Math.log(i);
  const stat = t => { let s = 0; for (const v of t) s -= lf[v]; return s; }, obs = stat(tab.flat()), rnd = rngSeed(seed), c2 = cols.slice(), cnt = new Int32Array(R * C); let ge = 0;
  for (let b = 0; b < B; b++) { for (let i = N - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)), t = c2[i]; c2[i] = c2[j]; c2[j] = t; }
    cnt.fill(0); for (let i = 0; i < N; i++) cnt[rows[i] * C + c2[i]]++; if (stat(cnt) <= obs * (1 - 1e-7) + 1e-7 * Math.sign(obs) + 1e-9) ge++; }
  return { p: (1 + ge) / (B + 1), B }; }
// d de Cohen (écart-type commun) et IC 95 % approché par la loi normale : ET(d) = √((n1 + n2)/(n1 n2) + d² / (2 (n1 + n2)))
function cohenD(x, y) { const a = describe(x), b = describe(y), sp = Math.sqrt(((a.n - 1) * a.sd ** 2 + (b.n - 1) * b.sd ** 2) / (a.n + b.n - 2)), d = (a.mean - b.mean) / sp,
    se = Math.sqrt((a.n + b.n) / (a.n * b.n) + d * d / (2 * (a.n + b.n))), z = 1.959963984540054; return { d, lo: d - z * se, hi: d + z * se, se }; }
// Tau-b de Kendall (Kendall, 1938 ; ex aequo : Kendall, 1945) et test par l'approximation normale, comme cor.test(method = "kendall", exact = FALSE) de R
function kendallTauB(x, y) { const n = x.length; let S = 0; for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) S += Math.sign(x[i] - x[j]) * Math.sign(y[i] - y[j]);
  const tl = a => { const c = new Map(); a.forEach(v => c.set(v, (c.get(v) || 0) + 1)); return [...c.values()].filter(k => k > 1); }, tx = tl(x), ty = tl(y), sm = (a, g) => a.reduce((s, k) => s + g(k), 0);
  const T0 = n * (n - 1) / 2, T1 = sm(tx, k => k * (k - 1) / 2), T2 = sm(ty, k => k * (k - 1) / 2), tau = S / Math.sqrt((T0 - T1) * (T0 - T2));
  const V = (n * (n - 1) * (2 * n + 5) - sm(tx, k => k * (k - 1) * (2 * k + 5)) - sm(ty, k => k * (k - 1) * (2 * k + 5))) / 18 + sm(tx, k => k * (k - 1)) * sm(ty, k => k * (k - 1)) / (2 * n * (n - 1))
    + sm(tx, k => k * (k - 1) * (k - 2)) * sm(ty, k => k * (k - 1) * (k - 2)) / (9 * n * (n - 1) * (n - 2)), z = S / Math.sqrt(V);
  return { tau, z, p: 2 * (1 - normCdf(Math.abs(z))), n }; }
// Différence de deux proportions et IC 95 % de Newcombe (1998), méthode 10 : combinaison des intervalles de Wilson de chaque groupe
function newcombeDiff(x1, n1, x2, n2) { const p1 = x1 / n1, p2 = x2 / n2, [l1, u1] = wilson(x1, n1), [l2, u2] = wilson(x2, n2), d = p1 - p2;
  return { d, lo: d - Math.sqrt((p1 - l1) ** 2 + (u2 - p2) ** 2), hi: d + Math.sqrt((u1 - p1) ** 2 + (p2 - l2) ** 2) }; }
// Règle du tau-b de Kendall : deux échelles ordinales (3 à 7 valeurs entières), ou une variable à 10 valeurs distinctes ou moins
function kendallWhy(x, y, ordX, ordY) { const u = a => new Set(a), ord = a => { const s = u(a); return s.size >= 3 && s.size <= 7 && [...s].every(Number.isInteger); };
  const ox = ordX === undefined ? ord(x) : ordX, oy = ordY === undefined ? ord(y) : ordY; if (ox && oy) return { why: 'ord' };
  const kx = u(x).size, ky = u(y).size, k = Math.min(kx, ky); return k <= 10 ? { why: 'few', k, side: kx <= ky ? 'x' : 'y' } : null; }
// Test du rapport de vraisemblance entre un modèle emboîté f0 et un modèle f1 estimés sur les mêmes observations (Wilks, 1938)
function lrTest(f0, f1) { const stat = Math.max(0, 2 * (f1.ll - f0.ll)), df = f1.p - f0.p; return { stat, df, p: chi2Sf(stat, df) }; }
// Régression linéaire avec erreurs types robustes HC3 (MacKinnon et White, 1985), comme sandwich::vcovHC(type = "HC3") ; tests t à n − p degrés de liberté
function glmHC3(X, y) { const f = glm(X, y, 'gaussian'), n = y.length, p = X[0].length, B = invert(X[0].map((_, a) => X[0].map((_, c) => X.reduce((s, x) => s + x[a] * x[c], 0))));
  const M = Array.from({ length: p }, () => new Array(p).fill(0));
  X.forEach((x, i) => { const h = x.reduce((s, v, a) => s + v * x.reduce((q, w, c) => q + B[a][c] * w, 0), 0), r2 = (y[i] - f.mu[i]) ** 2 / (1 - h) ** 2; for (let a = 0; a < p; a++) for (let c = 0; c < p; c++) M[a][c] += x[a] * x[c] * r2; });
  const V = sandwich(B, M), se = V.map((r, i) => Math.sqrt(r[i]));
  return Object.assign({}, f, { V, se, hc3: true, seClassic: f.se, z: f.beta.map((b, i) => b / se[i]), pval: f.beta.map((b, i) => tSf2(b / se[i], n - p)) }); }
// Test de tendance de Cochran-Armitage (Cochran, 1954 ; Armitage, 1955) : proportions x/n ordonnées, scores 1, 2, 3… par défaut ; même calcul que prop.trend.test de R
function cochranArmitage(x, n, score) { const s = score || x.map((_, i) => i + 1), N = n.reduce((a, b) => a + b, 0), p = x.reduce((a, b) => a + b, 0) / N, sb = s.reduce((a, v, i) => a + n[i] * v, 0) / N;
  const T = x.reduce((a, v, i) => a + v * (s[i] - sb), 0), V = p * (1 - p) * n.reduce((a, v, i) => a + v * (s[i] - sb) ** 2, 0), stat = V > 0 ? T * T / V : NaN;
  return { stat, df: 1, p: Number.isFinite(stat) ? chi2Sf(stat, 1) : NaN, dir: Math.sign(T) }; }
// r du test de Mann-Whitney : r = |Z| / √N (Tomczak et Tomczak, 2014), Z avec correction de continuité comme wilcox.test
function mwR(x, y) { const m = mannWhitney(x, y); return Object.assign(m, { r: Math.abs(m.z) / Math.sqrt(x.length + y.length) }); }
// η² (ANOVA) = SCE inter / SCE totale ; ε² (Kruskal-Wallis) = H / (N − 1) (Tomczak et Tomczak, 2014)
function eta2(groups) { const all = groups.flat(), gm = mean(all); const sst = all.reduce((s, v) => s + (v - gm) ** 2, 0), ssb = groups.reduce((s, g) => s + g.length * (mean(g) - gm) ** 2, 0); return ssb / sst; }
function eps2KW(groups) { const N = groups.flat().length; return kruskal(groups).stat / (N - 1); }
// ANOVA de Welch pour variances inégales (Welch, 1951), comme oneway.test(var.equal = FALSE)
function welchAnova(groups) { const k = groups.length, d = groups.map(describe), w = d.map(g => g.n / g.sd ** 2), sw = w.reduce((s, v) => s + v, 0), mw = d.reduce((s, g, i) => s + w[i] * g.mean, 0) / sw;
  const A = d.reduce((s, g, i) => s + w[i] * (g.mean - mw) ** 2, 0) / (k - 1), tmp = d.reduce((s, g, i) => s + (1 - w[i] / sw) ** 2 / (g.n - 1), 0) / (k * k - 1);
  const F = A / (1 + 2 * (k - 2) * tmp), df2 = 1 / (3 * tmp); return { stat: F, df1: k - 1, df2, p: fSf(F, k - 1, df2) }; }
// Loi de l'étendue studentisée P(Q ≤ q) : traduction de ptukey de R (Copenhaver et Holland, 1988)
function ptukey(q, nm, df) { if (!(q > 0)) return 0;
  const wprob = (w, rr, cc) => { const xl = [0.981560634246719250690549090149, 0.904117256370474856678465866119, 0.769902674194304687036893833213, 0.587317954286617447296702418941, 0.367831498998180193752691536644, 0.125233408511468915472441369464],
      al = [0.047175336386511827194615961485, 0.106939325995318430960254718194, 0.160078328543346226334652529543, 0.203167426723065921749064455810, 0.233492536538354808760849898925, 0.249147045813402785000562436043];
    const qsqz = w * 0.5; if (qsqz >= 8) return 1; let pr = 2 * normCdf(qsqz) - 1; pr = pr >= Math.exp(-50 / cc) ? Math.pow(pr, cc) : 0;
    const wincr = w > 3 ? 2 : 3; let blb = qsqz; const binc = (8 - qsqz) / wincr; let bub = blb + binc, einsum = 0; const cc1 = cc - 1;
    for (let wi = 1; wi <= wincr; wi++) { let elsum = 0; const a = 0.5 * (bub + blb), b = 0.5 * (bub - blb);
      for (let jj = 1; jj <= 12; jj++) { let j, xx; if (6 < jj) { j = 12 - jj + 1; xx = xl[j - 1]; } else { j = jj; xx = -xl[j - 1]; }
        const ac = a + b * xx, qexpo = ac * ac; if (qexpo > 60) break; const pplus = 2 * normCdf(ac), pminus = 2 * normCdf(ac - w); let rinsum = pplus * 0.5 - pminus * 0.5;
        if (rinsum >= Math.exp(-30 / cc1)) { rinsum = al[j - 1] * Math.exp(-(0.5 * qexpo)) * Math.pow(rinsum, cc1); elsum += rinsum; } }
      elsum *= 2 * b * cc / Math.sqrt(2 * Math.PI); einsum += elsum; blb = bub; bub += binc; }
    pr += einsum; if (pr <= Math.exp(-30 / rr)) return 0; pr = Math.pow(pr, rr); return pr >= 1 ? 1 : pr; };
  if (df > 25000) return wprob(q, 1, nm);
  const xq = [0.989400934991649932596154173450, 0.944575023073232576077988415535, 0.865631202387831743880467897712, 0.755404408355003033895101194847, 0.617876244402643748446671764049, 0.458016777657227386342419442984, 0.281603550779258913230460501460, 0.950125098376374401853193354250e-1],
    aq = [0.271524594117540948517805724560e-1, 0.622535239386478928628438369944e-1, 0.951585116824927848099251076022e-1, 0.124628971255533872052476282192, 0.149595988816576732081501730547, 0.169156519395002538189312079030, 0.182603415044923588866763667969, 0.189450610455068496285396723208];
  const f2 = df * 0.5; let f2lf = f2 * Math.log(df) - df * Math.LN2 - lgamma(f2); const f21 = f2 - 1, ff4 = df * 0.25, ulen = df <= 100 ? 1 : df <= 800 ? 0.5 : df <= 5000 ? 0.25 : 0.125; f2lf += Math.log(ulen);
  let ans = 0, otsum = 0;
  for (let i = 1; i <= 50; i++) { otsum = 0; const twa1 = (2 * i - 1) * ulen;
    for (let jj = 1; jj <= 16; jj++) { let j, t1; if (8 < jj) { j = jj - 8 - 1; t1 = f2lf + f21 * Math.log(twa1 + xq[j] * ulen) - (xq[j] * ulen + twa1) * ff4; } else { j = jj - 1; t1 = f2lf + f21 * Math.log(twa1 - xq[j] * ulen) + (xq[j] * ulen - twa1) * ff4; }
      if (t1 >= -30) { const qs = 8 < jj ? q * Math.sqrt((xq[j] * ulen + twa1) * 0.5) : q * Math.sqrt((-(xq[j] * ulen) + twa1) * 0.5); otsum += wprob(qs, 1, nm) * aq[j] * Math.exp(t1); } }
    if (i * ulen >= 1 && otsum <= 1e-14) break; ans += otsum; }
  return Math.min(1, ans); }
// Comparaisons deux à deux de Games et Howell (1976) après une ANOVA (variances et effectifs inégaux)
function gamesHowell(groups, labels) { const k = groups.length, d = groups.map(describe), out = [];
  for (let i = 0; i < k; i++) for (let j = i + 1; j < k; j++) { const vi = d[i].sd ** 2 / d[i].n, vj = d[j].sd ** 2 / d[j].n, se = Math.sqrt((vi + vj) / 2), diff = d[i].mean - d[j].mean, df = (vi + vj) ** 2 / (vi * vi / (d[i].n - 1) + vj * vj / (d[j].n - 1));
    out.push({ a: labels ? labels[i] : i, b: labels ? labels[j] : j, diff, q: Math.abs(diff) / se, df, p: Math.max(0, 1 - ptukey(Math.abs(diff) / se, k, df)) }); } return out; }
// Correction de Holm (1979), comme p.adjust(method = "holm")
function holmAdjust(p) { const o = p.map((v, i) => i).sort((a, b) => p[a] - p[b]), m = p.length, r = new Array(m); let mx = 0;
  o.forEach((i, k) => { mx = Math.max(mx, Math.min(1, (m - k) * p[i])); r[i] = mx; }); return r; }
// Correction de Benjamini et Hochberg (1995), taux de fausses découvertes, comme p.adjust(method = "BH")
function bhAdjustP(p) { const m = p.length, o = p.map((v, i) => i).sort((a, b) => p[b] - p[a]), r = new Array(m); let mn = 1;
  o.forEach((i, k) => { mn = Math.min(mn, p[i] * m / (m - k)); r[i] = Math.min(1, mn); }); return r; }
// Comparaisons deux à deux de Dunn (1964) après un test de Kruskal-Wallis, rangs moyens avec correction des ex aequo, p ajustées par Holm
function dunnHolm(groups, labels) { const all = groups.flat(), N = all.length, { r, ties } = ranks(all), mr = []; let k0 = 0;
  groups.forEach(g => { mr.push(r.slice(k0, k0 + g.length).reduce((s, v) => s + v, 0) / g.length); k0 += g.length; });
  const s2 = N * (N + 1) / 12 - ties / (12 * (N - 1)), out = [];
  for (let i = 0; i < groups.length; i++) for (let j = i + 1; j < groups.length; j++) { const z = (mr[i] - mr[j]) / Math.sqrt(s2 * (1 / groups[i].length + 1 / groups[j].length)); out.push({ a: labels ? labels[i] : i, b: labels ? labels[j] : j, z, p: 2 * (1 - normCdf(Math.abs(z))) }); }
  const adj = holmAdjust(out.map(o => o.p)); out.forEach((o, i) => { o.pAdj = adj[i]; }); return out; }
// Corrélation de Pearson, IC 95 % par la transformation z de Fisher, test t à n − 2 ddl (comme cor.test)
function pearsonCI(x, y) { const n = x.length, r = corr(x, y), t = r * Math.sqrt((n - 2) / (1 - r * r)), z = Math.atanh(r), se = 1 / Math.sqrt(n - 3), q = 1.959963984540054;
  return { r, lo: Math.tanh(z - q * se), hi: Math.tanh(z + q * se), t, df: n - 2, p: tSf2(t, n - 2), n }; }
// Corrélation de Spearman : Pearson sur les rangs ; p par l'approximation t (comme cor.test(method = "spearman", exact = FALSE))
function spearmanRho(x, y) { const rx = ranks(x).r, ry = ranks(y).r, n = x.length, rho = corr(rx, ry), t = rho * Math.sqrt((n - 2) / (1 - rho * rho)); return { rho, p: tSf2(t, n - 2), n }; }

/* ===== Étape B2b : choix du test, Mantel-Haenszel, IC de la médiane, bootstrap BCa (vérifiés contre R) ===== */
// Effectifs attendus d'un tableau de contingence : minimum, nombre et part des cases < 5
function expectedInfo(tab) { const R = tab.map(r => r.reduce((s, v) => s + v, 0)), C = tab[0].map((_, j) => tab.reduce((s, r) => s + r[j], 0)), N = R.reduce((s, v) => s + v, 0), E = [];
  tab.forEach((r, i) => r.forEach((_, j) => E.push(R[i] * C[j] / N))); const lt5 = E.filter(e => e < 5).length; return { min: Math.min(...E), lt5, cells: E.length, share: lt5 / E.length }; }
// Loi binomiale : P(X ≤ k) et quantile (comme pbinom et qbinom)
function pbinom(k, n, p) { if (k < 0) return 0; if (k >= n) return 1; let s = 0; for (let j = 0; j <= k; j++) s += Math.exp(lgamma(n + 1) - lgamma(j + 1) - lgamma(n - j + 1) + j * Math.log(p) + (n - j) * Math.log(1 - p)); return Math.min(1, s); }
function qbinom(q, n, p) { let s = 0; for (let k = 0; k <= n; k++) { s += Math.exp(lgamma(n + 1) - lgamma(k + 1) - lgamma(n - k + 1) + k * Math.log(p) + (n - k) * Math.log(1 - p)); if (s >= q * (1 - 64 * Number.EPSILON)) return k; } return n; }
// IC 95 % exact de la médiane, sans hypothèse de distribution : statistiques d'ordre x(k) et x(n − k + 1), k = qbinom(0,025 ; n ; 0,5)
function medianCI(x, conf = 0.95) { const s = x.filter(Number.isFinite).sort((a, b) => a - b), n = s.length; if (n < 6) return null; const k = Math.max(1, qbinom((1 - conf) / 2, n, 0.5));
  return { med: quantile(s, 0.5), lo: s[k - 1], hi: s[n - k], k, n, cover: 1 - 2 * pbinom(k - 1, n, 0.5) }; }
// IC 95 % de la moyenne par la loi de Student (comme t.test)
function meanCI(x) { const d = describe(x), q = tInv975(d.n - 1), h = q * d.sd / Math.sqrt(d.n); return { mean: d.mean, lo: d.mean - h, hi: d.mean + h, n: d.n }; }
// OR de Mantel et Haenszel (1959), IC par la variance de Robins, Breslow et Greenland (1986), test de Mantel-Haenszel (correction de continuité,
// comme mantelhaen.test), OR de Woolf par strate, test d'homogénéité de Breslow et Day avec la correction de Tarone (1985).
// tabs : [[a, b], [c, d]] par strate (a : exposés avec événement, b : exposés sans, c : non exposés avec, d : non exposés sans)
function mantelHaenszel(tabs) { const T = tabs.map(([[a, b], [c, d]]) => ({ a, b, c, d, n: a + b + c + d })).filter(t => t.n > 1); let sR = 0, sS = 0, sPR = 0, sPSQR = 0, sQS = 0, sA = 0, sE0 = 0, sV0 = 0;
  T.forEach(t => { const R = t.a * t.d / t.n, S = t.b * t.c / t.n, P = (t.a + t.d) / t.n, Q = (t.b + t.c) / t.n, n1 = t.a + t.b, n0 = t.c + t.d, m1 = t.a + t.c, m0 = t.b + t.d;
    sR += R; sS += S; sPR += P * R; sPSQR += P * S + Q * R; sQS += Q * S; sA += t.a; sE0 += n1 * m1 / t.n; sV0 += n1 * n0 * m1 * m0 / (t.n * t.n * (t.n - 1)); });
  const or = sR / sS, v = sPR / (2 * sR * sR) + sPSQR / (2 * sR * sS) + sQS / (2 * sS * sS), z = 1.959963984540054, dA = Math.abs(sA - sE0), chi = (dA >= 0.5 ? dA - 0.5 : dA) ** 2 / sV0;
  const woolf = T.map(t => { const ne = !t.a || !t.b || !t.c || !t.d, l = Math.log(t.a * t.d / (t.b * t.c)), s = Math.sqrt(1 / t.a + 1 / t.b + 1 / t.c + 1 / t.d); return { n: t.n, or: ne ? NaN : Math.exp(l), lo: ne ? NaN : Math.exp(l - z * s), hi: ne ? NaN : Math.exp(l + z * s), ne }; });
  // Breslow-Day : effectif attendu de a sous l'OR commun (racine de l'équation du second degré comprise entre les bornes permises par les marges)
  let bd = 0, sEa = 0, sVa = 0; T.forEach(t => { const n1 = t.a + t.b, n0 = t.c + t.d, m1 = t.a + t.c, lo = Math.max(0, m1 - n0), hi = Math.min(n1, m1), A = 1 - or, Bq = n0 - m1 + or * (n1 + m1), C = -or * n1 * m1;
    let e; if (Math.abs(A) < 1e-12) e = -C / Bq; else { const dl = Math.sqrt(Bq * Bq - 4 * A * C), r1 = (-Bq + dl) / (2 * A), r2 = (-Bq - dl) / (2 * A); e = r1 >= lo - 1e-9 && r1 <= hi + 1e-9 ? r1 : r2; }
    const va = 1 / (1 / e + 1 / (n1 - e) + 1 / (m1 - e) + 1 / (n0 - m1 + e)); bd += (t.a - e) ** 2 / va; sEa += e; sVa += va; });
  const tarone = bd - (sA - sEa) ** 2 / sVa, df = T.length - 1;
  const ct = tabs.reduce((s, [[a, b], [c, d]]) => [s[0] + a, s[1] + b, s[2] + c, s[3] + d], [0, 0, 0, 0]), lc = Math.log(ct[0] * ct[3] / (ct[1] * ct[2])), sc = Math.sqrt(ct.reduce((s, v) => s + 1 / v, 0));
  return { or, lo: Math.exp(Math.log(or) - z * Math.sqrt(v)), hi: Math.exp(Math.log(or) + z * Math.sqrt(v)), chi, p: chi2Sf(chi, 1), woolf, k: T.length,
    crude: { or: Math.exp(lc), lo: Math.exp(lc - z * sc), hi: Math.exp(lc + z * sc) }, bd: { stat: bd, tarone, df, p: df > 0 ? chi2Sf(tarone, df) : NaN } }; }
// Bootstrap BCa (Efron, 1987) : groups = un ou plusieurs échantillons rééchantillonnés séparément ; stat(groups) ; accélération par le jackknife
function bootBCa(groups, stat, B = 2000, seed = 2026, conf = 0.95) { const rnd = rngSeed(seed), t0 = stat(groups), t = new Float64Array(B);
  for (let b = 0; b < B; b++) t[b] = stat(groups.map(g => { const n = g.length, r = new Array(n); for (let i = 0; i < n; i++) r[i] = g[Math.floor(rnd() * n)]; return r; }));
  const ok = [...t].filter(Number.isFinite).sort((a, b) => a - b), z0 = normInv(ok.filter(v => v < t0).length / ok.length), Lj = [];
  // Jackknife stratifié : dans chaque groupe, L_i = (n_g − 1)(moyenne des t(−i) du groupe − t(−i)) (comme boot::empinf(type = "jack"))
  groups.forEach((g, gi) => { const J = g.map((_, i) => stat(groups.map((h, hj) => hj === gi ? h.filter((_, k) => k !== i) : h))), jm = J.reduce((s, v) => s + v, 0) / J.length; J.forEach(v => Lj.push((g.length - 1) * (jm - v))); });
  const sL2 = Lj.reduce((s, v) => s + v * v, 0), a = sL2 > 0 ? Lj.reduce((s, v) => s + v ** 3, 0) / (6 * Math.pow(sL2, 1.5)) : 0;
  // Distribution bootstrap dégénérée (toutes les répliques du même côté de t0) : BCa non calculable
  if (!Number.isFinite(z0)) return { est: t0, lo: NaN, hi: NaN, z0, a, B: ok.length, seed, t: [...t], degenerate: true };
  const adj = al => { const z = normInv(al); return normCdf(z0 + (z0 + z) / (1 - a * (z0 + z))); }, q = (1 - conf) / 2;
  // Borne : statistique d'ordre de rang (B + 1)α, interpolée sur l'échelle normale entre deux rangs (comme norm.inter de boot.ci)
  const R = ok.length, inter = al => { const rk = (R + 1) * al, k = Math.trunc(rk); if (k === rk && k >= 1 && k <= R) return ok[k - 1]; if (k <= 0) return ok[0]; if (k >= R) return ok[R - 1];
    const z1 = normInv(al), z2 = normInv(k / (R + 1)), z3 = normInv((k + 1) / (R + 1)); return ok[k - 1] + (z1 - z2) / (z3 - z2) * (ok[k] - ok[k - 1]); };
  return { est: t0, lo: inter(adj(q)), hi: inter(adj(1 - q)), z0, a, B: R, seed, t: [...t] }; }

// Modèles linéaires généralisés (IRLS) : binomial (logit), Poisson (log), gaussien (identité)
function glm(X, y, family = 'binomial', off = null, pw = null, cl = null, st = null, pad = null) {
  const n = y.length, p = X[0].length; off = off || new Array(n).fill(0); pw = pw || null; let beta = new Array(p).fill(0);
  if (family === 'poisson') beta[0] = Math.log(Math.max(mean(y), 1e-3)) - mean(off);
  if (family === 'binomial') { const m = Math.min(Math.max(mean(y), 0.01), 0.99); beta[0] = Math.log(m / (1 - m)); }
  let mu = [], conv = false, it = 0;
  for (it = 0; it < 50; it++) {
    const eta = X.map((x, i) => x.reduce((s, v, j) => s + v * beta[j], 0) + off[i]);
    let w, z;
    if (family === 'binomial') { mu = eta.map(e => 1 / (1 + Math.exp(-e))); w = mu.map(m => Math.max(m * (1 - m), 1e-10)); z = eta.map((e, i) => e - off[i] + (y[i] - mu[i]) / w[i]); }
    else if (family === 'poisson') { mu = eta.map(e => Math.exp(Math.min(e, 30))); w = mu; z = eta.map((e, i) => e - off[i] + (y[i] - mu[i]) / mu[i]); }
    else { mu = eta; w = new Array(n).fill(1); z = y.map((v, i) => v - off[i]); }
    const A = Array.from({ length: p }, () => new Array(p).fill(0)), b = new Array(p).fill(0);
    if (pw) w = w.map((v, i) => v * pw[i]);
    for (let i = 0; i < n; i++) for (let a = 0; a < p; a++) { b[a] += X[i][a] * w[i] * z[i]; for (let c = a; c < p; c++) A[a][c] += X[i][a] * w[i] * X[i][c]; }
    for (let a = 0; a < p; a++) for (let c = 0; c < a; c++) A[a][c] = A[c][a];
    const nb = solveSys(A, b), ch = Math.max(...nb.map((v, j) => Math.abs(v - beta[j]))); beta = nb; if (family === 'gaussian' || ch < 1e-9) { conv = true; break; }
  }
  const eta = X.map((x, i) => x.reduce((s, v, j) => s + v * beta[j], 0) + off[i]);
  mu = family === 'binomial' ? eta.map(e => 1 / (1 + Math.exp(-e))) : family === 'poisson' ? eta.map(e => Math.exp(Math.min(e, 30))) : eta;
  let w = family === 'binomial' ? mu.map(m => m * (1 - m)) : family === 'poisson' ? mu : new Array(n).fill(1); if (pw) w = w.map((v, i) => v * pw[i]);
  const A = Array.from({ length: p }, () => new Array(p).fill(0)); for (let i = 0; i < n; i++) for (let a = 0; a < p; a++) for (let c = 0; c < p; c++) A[a][c] += X[i][a] * w[i] * X[i][c];
  let V = invert(A), ll, dev, sigma2 = 1, design = false, dfD = NaN, dfLow = false;
  if (pw || cl || st) { // variance « sandwich » (linéarisation) pour un plan de sondage : poids, grappes, strates
    design = true; const B = V, u = []; for (let i = 0; i < n; i++) { const r = (pw ? pw[i] : 1) * (y[i] - mu[i]); u.push(X[i].map(x => x * r)); }
    const Mt = svyMeat(u, cl, st, p, pad); V = sandwich(B, Mt.M);
    // Degrés de liberté du plan (grappes − strates + 1 − paramètres), comme svyglm ; s'il n'en reste aucun (trop peu de grappes pour le nombre
    // de paramètres), valeurs p et IC non calculables, comme dans R (df.residual = 0 : valeur p NaN)
    const dr = Mt.C - Mt.H + 1 - p; dfLow = dr < 1; dfD = dfLow ? NaN : dr; }
  if (family === 'binomial') { ll = y.reduce((s, v, i) => s + (v ? Math.log(Math.max(mu[i], 1e-300)) : Math.log(Math.max(1 - mu[i], 1e-300))), 0); dev = -2 * ll; }
  else if (family === 'poisson') { ll = y.reduce((s, v, i) => s + v * Math.log(Math.max(mu[i], 1e-300)) - mu[i] - lgamma(v + 1), 0); dev = 2 * y.reduce((s, v, i) => s + (v > 0 ? v * Math.log(v / mu[i]) : 0) - (v - mu[i]), 0); }
  else { const rss = y.reduce((s, v, i) => s + (v - mu[i]) ** 2, 0); sigma2 = rss / (n - p); if (!design) V = V.map(r => r.map(v => v * sigma2)); ll = -n / 2 * (Math.log(2 * Math.PI * rss / n) + 1); dev = rss; }
  const se = V.map((r, i) => Math.sqrt(r[i]));
  const pearson = family === 'poisson' ? y.reduce((s, v, i) => s + (v - mu[i]) ** 2 / mu[i], 0) / (n - p) : NaN;
  return { beta, se, V, mu, ll, dev, aic: -2 * ll + 2 * (p + (family === 'gaussian' ? 1 : 0)), bic: -2 * ll + Math.log(n) * (p + (family === 'gaussian' ? 1 : 0)), n, p, conv, sigma2, dispersion: pearson,
    design, dfD, dfLow, z: beta.map((b, i) => b / se[i]), pval: beta.map((b, i) => design ? (dfLow ? NaN : tSf2(b / se[i], dfD)) : family === 'gaussian' ? tSf2(b / se[i], n - p) : 2 * (1 - normCdf(Math.abs(b / se[i])))) };
}
function hosmerLemeshow(y, p, g = 10) { const idx = p.map((v, i) => i).sort((a, b) => p[a] - p[b]), n = y.length; let x2 = 0, used = 0;
  for (let k = 0; k < g; k++) { const s = idx.slice(Math.floor(k * n / g), Math.floor((k + 1) * n / g)); if (!s.length) continue; used++; const o = s.reduce((q, i) => q + y[i], 0), e = s.reduce((q, i) => q + p[i], 0), nk = s.length; x2 += (o - e) ** 2 / (e * (1 - e / nk) || 1e-9); }
  return { stat: x2, df: used - 2, p: chi2Sf(x2, used - 2) }; }

// Tendance : Mann-Kendall (avec correction pour les ex aequo) et pente de Sen
function mannKendall(x) { const v = x.filter(Number.isFinite), n = v.length; let S = 0; for (let i = 0; i < n - 1; i++) for (let j = i + 1; j < n; j++) S += Math.sign(v[j] - v[i]);
  const cnt = {}; v.forEach(a => cnt[a] = (cnt[a] || 0) + 1); const tie = Object.values(cnt).reduce((s, t) => s + t * (t - 1) * (2 * t + 5), 0);
  const varS = (n * (n - 1) * (2 * n + 5) - tie) / 18, z = S > 0 ? (S - 1) / Math.sqrt(varS) : S < 0 ? (S + 1) / Math.sqrt(varS) : 0;
  const sl = []; for (let i = 0; i < n - 1; i++) for (let j = i + 1; j < n; j++) sl.push((v[j] - v[i]) / (j - i));
  return { S, z, p: 2 * (1 - normCdf(Math.abs(z))), tau: S / (n * (n - 1) / 2), sen: quantile(sl, .5), n }; }
// Variation annuelle en pourcentage (APC) : régression log-linéaire, IC par la loi de Student (méthode du NCI, Joinpoint à un segment)
function apc(years, vals) { const pts = years.map((y, i) => [y, vals[i]]).filter(([y, v]) => Number.isFinite(v) && v > 0); if (pts.length < 3) return null;
  const X = pts.map(([y]) => [1, y - pts[0][0]]), f = glm(X, pts.map(([, v]) => Math.log(v)), 'gaussian'), b = f.beta[1], se = f.se[1], tq = tInv975(pts.length - 2);
  return { apc: 100 * (Math.exp(b) - 1), lo: 100 * (Math.exp(b - tq * se) - 1), hi: 100 * (Math.exp(b + tq * se) - 1), p: f.pval[1], y0: pts[0][0], y1: pts[pts.length - 1][0], n: pts.length }; }
function acf(x, L) { const v = x.filter(Number.isFinite), m = mean(v), d = v.reduce((s, a) => s + (a - m) ** 2, 0); return Array.from({ length: L }, (_, k) => { let s = 0; for (let i = 0; i + k + 1 < v.length; i++) s += (v[i] - m) * (v[i + k + 1] - m); return s / d; }); }
// Test de Ljung et Box (1978) sur des résidus, comme Box.test(type = "Ljung-Box", lag, fitdf) de R
function ljungBox(x, lag, fitdf = 0) { const v = x.filter(Number.isFinite), n = v.length, df = lag - fitdf; if (!(lag >= 1) || df < 1 || n < lag + 3) return null; const r = acf(v, lag);
  const Q = n * (n + 2) * r.reduce((s, rk, k) => s + rk * rk / (n - k - 1), 0); return { Q, df, lag, fitdf, n, p: chi2Sf(Q, df) }; }
// Nombre de retards : 2 cycles saisonniers (2 × 12 mois), au plus n / 5 (Hyndman et Athanasopoulos, 2021, § 5.4)
const lbLag = (n, m = 12) => Math.max(1, Math.min(2 * m, Math.floor(n / 5)));
function ma2x12(x) { return x.map((_, i) => { if (i < 6 || i + 6 >= x.length) return NaN; let s = 0.5 * x[i - 6] + 0.5 * x[i + 6]; for (let k = -5; k <= 5; k++) s += x[i + k]; return s / 12; }); }
const fmtP = p => !Number.isFinite(p) ? '–' : p < 0.001 ? (LANG === 'fr' ? '< 0,001' : '< 0.001') : fmt(p, 3);
const sigTxt = p => p < 0.05 ? (LANG === 'fr' ? 'statistiquement significatif' : 'statistically significant') : (LANG === 'fr' ? 'non significatif' : 'not significant');

// Proportion pondérée et intervalle (linéarisation par grappes, transformation logit)
function svyProp(y, pw, cl, st = null, pad = null) { let W = 0, S = 0; y.forEach((v, i) => { W += pw[i]; S += pw[i] * v; }); const p = S / W;
  const Mt = svyMeat(y.map((v, i) => [pw[i] * (v - p) / W]), cl, st, 1, pad), se = Math.sqrt(Mt.M[0][0]), df = Math.max(Mt.C - Mt.H, 1);
  if (p <= 0 || p >= 1) return { p, se, lo: p, hi: p, df }; const l = Math.log(p / (1 - p)), sl = se / (p * (1 - p)), tq = tInv975(df); return { p, se, lo: 1 / (1 + Math.exp(-(l - tq * sl))), hi: 1 / (1 + Math.exp(-(l + tq * sl))) }; }
// Test de Wald multivarié (plusieurs coefficients nuls)
// Modèle linéaire généralisé avec variance robuste « sandwich » HC0 (comme sandwich::vcovHC(type = "HC0")) ;
// avec la loi de Poisson et une variable binaire : rapports de prévalence (régression de Poisson modifiée, Zou, 2004)
function glmHC0(X, y, family = 'poisson') { const f = glm(X, y, family), p = X[0].length, B = family === 'gaussian' ? invert(X[0].map((_, a) => X[0].map((_, c) => X.reduce((s, x) => s + x[a] * x[c], 0)))) : f.V;
  const M = Array.from({ length: p }, () => new Array(p).fill(0)); X.forEach((x, i) => { const r2 = (y[i] - f.mu[i]) ** 2; for (let a = 0; a < p; a++) for (let c = 0; c < p; c++) M[a][c] += x[a] * x[c] * r2; });
  const V = sandwich(B, M), se = V.map((r, i) => Math.sqrt(r[i])); return Object.assign({}, f, { V, se, robust: true, z: f.beta.map((b, i) => b / se[i]), pval: f.beta.map((b, i) => 2 * (1 - normCdf(Math.abs(b / se[i])))) }); }
function waldTest(fit, idx) { const b = idx.map(i => fit.beta[i]), V = idx.map(i => idx.map(j => fit.V[i][j])), Vi = invert(V), q = idx.length; const x2 = b.reduce((s, bi, a) => s + bi * Vi[a].reduce((t, v, c) => t + v * b[c], 0), 0);
  if (fit.design) { const d = fit.dfD, F = x2 / q; return { stat: F, df1: q, df2: d, p: fSf(F, q, d) }; } return { stat: x2, df: q, p: chi2Sf(x2, q) }; }

// « Viande » du sandwich : somme, par strate, des écarts des totaux de grappe à leur moyenne (comme le package survey ;
// une strate à une seule grappe ne contribue pas : option « certainty »)
// Estimation sur domaine (sous-groupe) : pad = { cl, st, n }, grappes et strates des observations du plan restées hors du sous-groupe ;
// elles contribuent pour zéro, mais comptent dans le nombre de grappes de leur strate (comme subset() du package survey).
// C et H (grappes et strates du sous-groupe) donnent les degrés de liberté, comme degf() sur le plan restreint.
function svyMeat(u, cl, st, p, pad = null) { const S = {}; u.forEach((ui, i) => { const h = st ? st[i] : '_', k = cl ? cl[i] : i, sh = S[h] || (S[h] = {}), t = sh[k] || (sh[k] = new Array(p).fill(0)); for (let a = 0; a < p; a++) t[a] += ui[a]; });
  const M = Array.from({ length: p }, () => new Array(p).fill(0)); let C = 0, H = 0; Object.values(S).forEach(sh => { C += Object.keys(sh).length; H++; });
  if (pad) for (let j = 0; j < pad.n; j++) { const h = pad.st ? pad.st[j] : '_', k = pad.cl ? pad.cl[j] : 'hors' + j, sh = S[h] || (S[h] = {}); if (!sh[k]) sh[k] = new Array(p).fill(0); }
  Object.values(S).forEach(sh => { const T = Object.values(sh), nh = T.length; if (nh < 2) return; const tb = new Array(p).fill(0); T.forEach(t => t.forEach((v, a) => tb[a] += v / nh));
    T.forEach(t => { const d = t.map((v, a) => v - tb[a]); for (let a = 0; a < p; a++) for (let c = 0; c < p; c++) M[a][c] += nh / (nh - 1) * d[a] * d[c]; }); });
  return { M, C, H }; }
function sandwich(B, M) { const BM = B.map(r => M[0].map((_, c) => r.reduce((s2, v, k) => s2 + v * M[k][c], 0))); return BM.map(r => B[0].map((_, c) => r.reduce((s2, v, k) => s2 + v * B[k][c], 0))); }

// Effet de plan d'une proportion pondérée (Kish, 1965) : variance du plan (linéarisation, grappes et strates) / variance d'un tirage aléatoire simple de même taille.
// Par défaut, tirage simple AVEC remise : Vsrs = s²w / n, avec s²w = Σw(y − p)² / Σw × n / (n − 1) (survey::svymean, deff = "replace").
// Si l'auteur a déclaré la taille N de la population (N > n) : tirage simple SANS remise, Vsrs = s²w (N − n) / (N n)
// (survey::svymean, deff = TRUE, avec des poids dont la somme vaut N) ; la variance du plan, elle, reste sans correction pour population finie.
// Lignes du plan complet (poids valide, grappe renseignée) restées hors du sous-groupe ids : argument pad de svyMeat, glm, svyProp et svyDeff
function svyPadOf(S, ids) { if (!S) return null; const A = S.w || S.cl || S.st; if (!A) return null;
  const inn = new Set(ids), out = []; for (let i = 0; i < A.length; i++) if (!inn.has(i) && (!S.w || (Number.isFinite(S.w[i]) && S.w[i] > 0)) && (!S.cl || S.cl[i])) out.push(i);
  return out.length ? { cl: S.cl ? out.map(i => S.cl[i]) : null, st: S.st ? out.map(i => S.st[i]) : null, n: out.length } : null; }
function svyDeff(y, pw, cl, st, Npop, pad = null) { const n = y.length, W = pw.reduce((s, v) => s + v, 0), sp = svyProp(y, pw, cl, st, pad), p = sp.p;
  const s2 = y.reduce((s, v, i) => s + pw[i] * (v - p) ** 2, 0) / W * n / (n - 1), wor = Number.isFinite(Npop) && Npop > n, vsrs = wor ? s2 * (Npop - n) / (Npop * n) : s2 / n, deff = vsrs > 0 ? sp.se ** 2 / vsrs : NaN;
  return Object.assign({}, sp, { deff, neff: n / deff, wor, N: wor ? Npop : NaN }); }
// Effet de plan dû aux seuls poids, approximation de Kish : 1 + CV² des poids = n Σw² / (Σw)²
function kishDeff(w) { const n = w.length, s = w.reduce((a, v) => a + v, 0); return n * w.reduce((a, v) => a + v * v, 0) / (s * s); }
// Proportion dans un sous-groupe (domaine), avec tout le plan de sondage, comme svyby du package survey
function svyDomain(y, pw, cl, st, inD) { let W = 0, S = 0; y.forEach((v, i) => { if (inD[i]) { W += pw[i]; S += pw[i] * v; } }); const p = S / W;
  const Mt = svyMeat(y.map((v, i) => [inD[i] ? pw[i] * (v - p) / W : 0]), cl, st, 1), se = Math.sqrt(Mt.M[0][0]), ix = y.map((_, i) => i).filter(i => inD[i]), df = Math.max(new Set(ix.map(i => (st ? st[i] : '') + '|' + (cl ? cl[i] : i))).size - new Set(ix.map(i => st ? st[i] : '')).size, 1);
  if (p <= 0 || p >= 1) return { p, se, lo: p, hi: p, df }; const l = Math.log(p / (1 - p)), sl = se / (p * (1 - p)), tq = tInv975(df); return { p, se, df, lo: 1 / (1 + Math.exp(-(l - tq * sl))), hi: 1 / (1 + Math.exp(-(l + tq * sl))) }; }

/* ===== 4.4, étape B3a : données appariées et concordance (cahier des charges § 5.8 et 5.9 ; avenant n° 1, § 2.4) ===== */
// McNemar, tableau 2 × 2 [[a, b], [c, d]] (lignes : première mesure ; colonnes : seconde) : khi-deux avec correction de continuité,
// comme mcnemar.test de R ; test exact (loi binomiale sur les b + c paires discordantes) quand b + c < 25
function mcnemarTest(tab) { const b = tab[0][1], c = tab[1][0], m = b + c; if (!m) return { b, c, m, stat: NaN, df: 1, pChi: 1, pEx: 1, exact: true, p: 1 };
  const stat = (Math.abs(b - c) - 1) ** 2 / m, pChi = chi2Sf(stat, 1), pEx = Math.min(1, 2 * pbinom(Math.min(b, c), m, 0.5));
  return { b, c, m, stat, df: 1, pChi, pEx, exact: m < 25, p: m < 25 ? pEx : pChi }; }
// Stuart-Maxwell (tableau carré k × k) : homogénéité des marges ; les modalités absentes des deux marges sont retirées
function stuartMaxwell(tab0) { const keep = tab0.map((r, i) => r.reduce((s, v) => s + v, 0) + tab0.reduce((s, q) => s + q[i], 0) > 0), ix = keep.map((v, i) => v ? i : -1).filter(i => i >= 0), tab = ix.map(i => ix.map(j => tab0[i][j])), k = tab.length;
  if (k < 2) return { stat: NaN, df: 0, p: NaN, k };
  const n = tab.map(r => r.reduce((s, v) => s + v, 0)), m = tab[0].map((_, j) => tab.reduce((s, r) => s + r[j], 0)), d = [], V = [];
  for (let i = 0; i < k - 1; i++) { d.push(n[i] - m[i]); V.push([]); for (let j = 0; j < k - 1; j++) V[i].push(i === j ? n[i] + m[i] - 2 * tab[i][i] : -(tab[i][j] + tab[j][i])); }
  let stat = NaN; try { const Vi = invert(V); stat = d.reduce((s, di, i) => s + di * d.reduce((t, dj, j) => t + Vi[i][j] * dj, 0), 0); } catch (e) { }
  return { stat, df: k - 1, p: Number.isFinite(stat) ? chi2Sf(stat, k - 1) : NaN, k }; }
// t apparié : différences b − a (seconde mesure moins la première), IC 95 % de la différence moyenne, dz = moyenne / écart-type des différences
function pairedT(a, b) { const d = a.map((x, i) => b[i] - x), n = d.length, md = mean(d), s = sd(d), se = s / Math.sqrt(n), df = n - 1, t = md / se, q = tInv975(df);
  return { n, md, sd: s, t, df, p: tSf2(t, df), lo: md - q * se, hi: md + q * se, dz: md / s }; }
// Wilcoxon signé (différences b − a ; différences nulles retirées) : approximation normale avec correction de continuité et correction
// pour les ex aequo, comme wilcox.test(round(b - a, 9), exact = FALSE) ; r = |Z| / √n. Différences arrondies à 9 décimales avant le classement :
// sur des mesures décimales, 1,2 et 1,2000000000000002 (soustraction en virgule flottante) sont de vrais ex aequo (comme SPSS)
const rnd9 = v => Math.round(v * 1e9) / 1e9;
function wilcoxonSigned(a, b) { const d0 = a.map((x, i) => rnd9(b[i] - x)), d = d0.filter(v => v !== 0), n = d.length, nz = d0.length - n;
  if (!n) return { V: 0, n, nz, z: 0, p: 1, r: 0 };
  const { r, ties } = ranks(d.map(Math.abs)), V = d.reduce((s, v, i) => s + (v > 0 ? r[i] : 0), 0), mu = n * (n + 1) / 4, s2 = n * (n + 1) * (2 * n + 1) / 24 - ties / 48;
  const z = (V - mu - 0.5 * Math.sign(V - mu)) / Math.sqrt(s2); return { V, n, nz, z, p: Math.min(1, 2 * (1 - normCdf(Math.abs(z)))), r: Math.abs(z) / Math.sqrt(n) }; }
// Kappa de Cohen (1960), simple ou pondéré quadratique (Cohen, 1968), sur un tableau k × k (lignes : source A ; colonnes : source B) ;
// erreur type de Fleiss, Cohen et Everitt (1969) ; test de κ = 0 par l'erreur type sous l'hypothèse nulle ;
// PABAK (Byrt et al., 1993) = (k × accord observé − 1) / (k − 1)
function cohenKappa(tab, weights) { const k = tab.length, N = tab.flat().reduce((s, v) => s + v, 0), p = tab.map(r => r.map(v => v / N)), z95 = 1.959963984540054;
  const pr = p.map(r => r.reduce((s, v) => s + v, 0)), pc = p[0].map((_, j) => p.reduce((s, r) => s + r[j], 0));
  const w = tab.map((_, i) => tab.map((_, j) => weights === 'quad' ? 1 - ((i - j) / (k - 1)) ** 2 : (i === j ? 1 : 0)));
  let po = 0, pe = 0, agree = 0; for (let i = 0; i < k; i++) { agree += p[i][i]; for (let j = 0; j < k; j++) { po += w[i][j] * p[i][j]; pe += w[i][j] * pr[i] * pc[j]; } }
  const kap = (po - pe) / (1 - pe), wi = pr.map((_, i) => pc.reduce((s, c, j) => s + c * w[i][j], 0)), wj = pc.map((_, j) => pr.reduce((s, r, i) => s + r * w[i][j], 0));
  let A = 0, B = 0; for (let i = 0; i < k; i++) for (let j = 0; j < k; j++) { A += p[i][j] * (w[i][j] - (wi[i] + wj[j]) * (1 - kap)) ** 2; B += pr[i] * pc[j] * (w[i][j] - (wi[i] + wj[j])) ** 2; }
  const se = Math.sqrt(Math.max(0, (A - (kap - pe * (1 - kap)) ** 2) / (N * (1 - pe) ** 2))), se0 = Math.sqrt(Math.max(0, (B - pe * pe) / (N * (1 - pe) ** 2))), zz = kap / se0;
  return { k, N, po, pe, kappa: kap, se, lo: kap - z95 * se, hi: kap + z95 * se, se0, z: zz, p: 2 * (1 - normCdf(Math.abs(zz))), agree, pabak: (k * agree - 1) / (k - 1), pr, pc, weights: weights || null }; }
// ICC à deux facteurs pour n sujets mesurés par k = 2 sources (McGraw et Wong, 1996) : ICC(A,1) accord absolu et ICC(C,1) cohérence,
// IC par la loi F (approximation de Satterthwaite pour ICC(A,1)), à partir des carrés moyens sujets (MSR), sources (MSC) et résiduel (MSE)
function iccTwoWay(a, b, conf = 0.95) { const n = a.length, k = 2, X = a.map((x, i) => [x, b[i]]), all = X.flat(), gm = mean(all), al = (1 - conf) / 2;
  const SSR = k * X.reduce((s, r) => s + (mean(r) - gm) ** 2, 0), SSC = n * [0, 1].reduce((s, j) => s + (mean(X.map(r => r[j])) - gm) ** 2, 0), SST = all.reduce((s, v) => s + (v - gm) ** 2, 0);
  const MSR = SSR / (n - 1), MSC = SSC / (k - 1), MSE = (SST - SSR - SSC) / ((n - 1) * (k - 1)), d1 = n - 1, d2 = (n - 1) * (k - 1), F0 = MSR / MSE;
  const iC = (MSR - MSE) / (MSR + (k - 1) * MSE), FL = F0 / fQuant(1 - al, d1, d2), FU = F0 * fQuant(1 - al, d2, d1);
  const iA = (MSR - MSE) / (MSR + (k - 1) * MSE + k * (MSC - MSE) / n), aa = k * iA / (n * (1 - iA)), bb = 1 + k * iA * (n - 1) / (n * (1 - iA));
  const v = (aa * MSC + bb * MSE) ** 2 / ((aa * MSC) ** 2 / (k - 1) + (bb * MSE) ** 2 / ((n - 1) * (k - 1))), FL2 = fQuant(1 - al, n - 1, v), FU2 = fQuant(1 - al, v, n - 1);
  return { n, MSR, MSC, MSE, F: F0, df1: d1, df2: d2, p: fSf(F0, d1, d2),
    C: { icc: iC, lo: (FL - 1) / (FL + k - 1), hi: (FU - 1) / (FU + k - 1) },
    A: { icc: iA, lo: n * (MSR - FL2 * MSE) / (FL2 * (k * MSC + (k * n - k - n) * MSE) + n * MSR), hi: n * (FU2 * MSR - MSE) / (k * MSC + (k * n - k - n) * MSE + n * FU2 * MSR), v } }; }
// Bland-Altman (1986 ; 1999) : différences a − b, biais moyen et son IC (loi de Student), limites d'agrément ± 1,96 écart-type et leurs IC
// (erreur type approchée √(3s²/n)) ; biais proportionnel : pente de la régression des différences sur les moyennes
function blandAltman(a, b) { const d = a.map((x, i) => x - b[i]), m = a.map((x, i) => (x + b[i]) / 2), n = d.length, bias = mean(d), s = sd(d), q = tInv975(n - 1), z95 = 1.959963984540054;
  const seB = s / Math.sqrt(n), seL = s * Math.sqrt(3 / n), lo = bias - z95 * s, hi = bias + z95 * s, mm = mean(m);
  const sxx = m.reduce((t, v) => t + (v - mm) ** 2, 0), slope = m.reduce((t, v, i) => t + (v - mm) * (d[i] - bias), 0) / sxx, rss = d.reduce((t, v, i) => t + (v - bias - slope * (m[i] - mm)) ** 2, 0), seS = Math.sqrt(rss / (n - 2) / sxx);
  return { n, bias, sd: s, biasCI: [bias - q * seB, bias + q * seB], lo, hi, loCI: [lo - q * seL, lo + q * seL], hiCI: [hi - q * seL, hi + q * seL], slope, pSlope: tSf2(slope / seS, n - 2), d, m }; }

/* ---------- 4.4, étape B3b : régression logistique ordinale à cotes proportionnelles (McCullagh, 1980) et test de Brant (1990) ----------
   Paramétrage de MASS::polr : logit P(Y ≤ j) = θ_j − x'β (j = 1…K−1) ; exp(β) = rapport de cotes d'être dans un niveau plus élevé.
   Maximum de vraisemblance par Newton-Raphson, gradient et hessienne analytiques ; variance = inverse de l'information observée. */
function polrFit(X, y, K) { // X : n × p (sans constante) ; y : codes 0…K−1
  const n = y.length, p = X.length ? X[0].length : 0, J = K - 1, q = J + p, F = z => 1 / (1 + Math.exp(-z)), cnt = new Array(K).fill(0); y.forEach(v => cnt[v]++);
  let par = [], c = 0; for (let j = 0; j < J; j++) { c += cnt[j]; const pc = Math.min(Math.max(c / n, 1e-4), 1 - 1e-4); par.push(Math.log(pc / (1 - pc))); } for (let m = 0; m < p; m++) par.push(0);
  const ev = (th, D) => { let ll = 0; const g = D ? new Array(q).fill(0) : null, H = D ? Array.from({ length: q }, () => new Array(q).fill(0)) : null;
    for (let j = 1; j < J; j++) if (!(th[j] > th[j - 1])) return { ll: -Infinity };
    for (let i = 0; i < n; i++) { const x = X[i], k = y[i]; let eta = 0; for (let m = 0; m < p; m++) eta += th[J + m] * x[m];
      const Fa = k < J ? F(th[k] - eta) : 1, Fb = k > 0 ? F(th[k - 1] - eta) : 0, fa = Fa * (1 - Fa), fb = Fb * (1 - Fb), pr = Fa - Fb; if (!(pr > 0)) return { ll: -Infinity };
      ll += Math.log(pr); if (!D) continue;
      const da = fa * (1 - 2 * Fa), db = fb * (1 - 2 * Fb), gp = new Array(q).fill(0), d2 = Array.from({ length: q }, () => null);
      if (k < J) gp[k] = fa; if (k > 0) gp[k - 1] = -fb; for (let m = 0; m < p; m++) gp[J + m] = -x[m] * (fa - fb);
      for (let a = 0; a < q; a++) { if (!gp[a]) continue; g[a] += gp[a] / pr; }
      // dérivées secondes de la probabilité de la catégorie observée
      const add = (a, b, v) => { H[a][b] += v / pr; if (a !== b) H[b][a] += v / pr; };
      if (k < J) { add(k, k, da); for (let m = 0; m < p; m++) add(k, J + m, -x[m] * da); }
      if (k > 0) { add(k - 1, k - 1, -db); for (let m = 0; m < p; m++) add(k - 1, J + m, x[m] * db); }
      for (let m = 0; m < p; m++) for (let l = m; l < p; l++) add(J + m, J + l, x[m] * x[l] * (da - db));
      for (let a = 0; a < q; a++) { if (!gp[a]) continue; for (let b = 0; b < q; b++) if (gp[b]) H[a][b] -= gp[a] * gp[b] / (pr * pr); } }
    return { ll, g, H }; };
  let cur = ev(par, true), it = 0, conv = false;
  for (; it < 100; it++) { let step; try { const Hi = invert(cur.H); step = Hi.map(r => -r.reduce((s, v, b) => s + v * cur.g[b], 0)); } catch (e) { break; }
    let t = 1, nx = null, nl = null; for (let h = 0; h < 30; h++) { nx = par.map((v, a) => v + t * step[a]); nl = ev(nx, false); if (nl.ll >= cur.ll - 1e-12) break; t /= 2; }
    if (!(nl && nl.ll > -Infinity)) break; const mx = Math.max(...step.map(Math.abs)) * t; par = nx; const old = cur.ll; cur = ev(par, true);
    if (mx < 1e-10 || Math.abs(cur.ll - old) < 1e-13) { conv = true; break; } }
  let V = null; try { V = invert(cur.H.map(r => r.map(v => -v))); } catch (e) { }
  const se = V ? V.map((r, a) => Math.sqrt(r[a])) : new Array(q).fill(NaN), beta = par.slice(J), sb = se.slice(J);
  return { theta: par.slice(0, J), beta, se: sb, seTheta: se.slice(0, J), V, ll: cur.ll, n, K, iter: it, conv,
    // IC de Wald à 95 % de β (échelle logarithmique), comme confint.default() de R
    lo: beta.map((b, m) => b - 1.959963984540054 * sb[m]), hi: beta.map((b, m) => b + 1.959963984540054 * sb[m]),
    z: beta.map((b, m) => b / sb[m]), pval: beta.map((b, m) => 2 * (1 - normCdf(Math.abs(b / sb[m])))) }; }

/* Test de Brant (1990) : régressions logistiques binaires successives (Y > j), covariance jointe de leurs coefficients,
   test de Wald de l'égalité des pentes d'un seuil à l'autre (global, puis par variable : groups = indices des colonnes de chaque variable). */
function brantTest(X, y, K, groups) { const n = y.length, p = X[0].length, J = K - 1, X1 = X.map(r => [1].concat(r)), P1 = p + 1;
  const fits = []; for (let j = 0; j < J; j++) fits.push(glm(X1, y.map(v => v > j ? 1 : 0), 'binomial'));
  // Étape D2 : séparation dans une régression binaire successive (erreur type d'une pente ≥ 8) : test non calculable (résultat instable, dépendant de l'arrêt des itérations)
  if (fits.some(f => f.se.slice(1).some(s => !(s < 8)))) { const na = { stat: NaN, df: 0, p: NaN }; return { omni: na, vars: groups.map(() => na), cut: [], sep: true }; }
  const xtwx = w => { const M = Array.from({ length: P1 }, () => new Array(P1).fill(0)); for (let i = 0; i < n; i++) { const r = X1[i], wi = w(i); if (!wi) continue; for (let a = 0; a < P1; a++) for (let b = 0; b < P1; b++) M[a][b] += wi * r[a] * r[b]; } return M; };
  const mm = (A, B) => A.map(r => B[0].map((_, b) => r.reduce((s, v, k) => s + v * B[k][b], 0)));
  const Ai = fits.map(f => invert(xtwx(i => f.mu[i] * (1 - f.mu[i]))));
  // Covariance jointe des pentes (sans les constantes) : bloc (j, l) = A_j⁻¹ X'W_jl X A_l⁻¹, W_jl = π_l − π_j π_l pour j < l
  const VV = Array.from({ length: p * J }, () => new Array(p * J).fill(0));
  for (let j = 0; j < J; j++) for (let l = j; l < J; l++) { const B = j === l ? Ai[j] : mm(mm(Ai[j], xtwx(i => fits[l].mu[i] - fits[j].mu[i] * fits[l].mu[i])), Ai[l]);
    for (let a = 0; a < p; a++) for (let b = 0; b < p; b++) { VV[j * p + a][l * p + b] = B[a + 1][b + 1]; VV[l * p + b][j * p + a] = B[a + 1][b + 1]; } }
  const bs = [].concat(...fits.map(f => f.beta.slice(1)));
  const wald = cols => { const D = []; for (let j = 1; j < J; j++) cols.forEach(m => { const r = new Array(p * J).fill(0); r[m] = 1; r[j * p + m] = -1; D.push(r); });
    if (!D.length) return { stat: NaN, df: 0, p: NaN }; const d = D.map(r => r.reduce((s, v, k) => s + v * bs[k], 0)), DV = mm(D, VV), S = DV.map(r => D.map(r2 => r.reduce((s, v, k) => s + v * r2[k], 0)));
    let Si; try { Si = invert(S); } catch (e) { return { stat: NaN, df: D.length, p: NaN }; }
    const stat = d.reduce((s, v, a) => s + v * Si[a].reduce((t, w, b) => t + w * d[b], 0), 0); return { stat, df: D.length, p: chi2Sf(stat, D.length) }; };
  return { omni: wald([...Array(p).keys()]), vars: (groups || [...Array(p).keys()].map(m => [m])).map(wald), cut: fits.map(f => ({ beta: f.beta.slice(1), se: f.se.slice(1) })) }; }
