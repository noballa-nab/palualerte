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
// IC 95 % de l'alpha de Cronbach (Feldt, Woodruff et Salih, 1987) : (1 − α) / (1 − a) suit une loi F(n − 1, (n − 1)(k − 1))
// Montants (valeurs entières, au moins 1 000 en valeur absolue : francs, grammes…) : sans décimales dans les tableaux ; sinon d décimales
function amtDec(x, d) { const v = (x || []).filter(Number.isFinite); if (!v.length || !v.every(Number.isInteger)) return d; let m = 0; for (const a of v) m = Math.max(m, Math.abs(a)); return m >= 1000 ? 0 : d; }
function alphaFeldt(a, n, k, conf = 0.95) { const d1 = n - 1, d2 = (n - 1) * (k - 1), q = (1 - conf) / 2; if (!(d1 > 0 && d2 > 0) || !Number.isFinite(a)) return [NaN, NaN];
  return [1 - (1 - a) * fQuant(1 - q, d1, d2), 1 - (1 - a) * fQuant(q, d1, d2)]; }
function tInv975(df) { let lo = 0, hi = 50; for (let i = 0; i < 100; i++) { const m = (lo + hi) / 2; if (tSf2(m, df) > 0.05) lo = m; else hi = m; } return (lo + hi) / 2; }

// Descriptifs
function describe(a) { const v = a.filter(Number.isFinite); const n = v.length; if (!n) return { n: 0 };
  const m = mean(v), s = sd(v), sk = n > 2 ? v.reduce((q, x) => q + ((x - m) / s) ** 3, 0) / n : 0;
  return { n, mean: m, sd: s, median: quantile(v, .5), q1: quantile(v, .25), q3: quantile(v, .75), min: Math.min(...v), max: Math.max(...v), skew: sk }; }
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

// Modèles linéaires généralisés (IRLS) : binomial (logit), Poisson (log), gaussien (identité)
function glm(X, y, family = 'binomial', off = null, pw = null, cl = null, st = null) {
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
  let V = invert(A), ll, dev, sigma2 = 1, design = false, dfD = NaN;
  if (pw || cl || st) { // variance « sandwich » (linéarisation) pour un plan de sondage : poids, grappes, strates
    design = true; const B = V, u = []; for (let i = 0; i < n; i++) { const r = (pw ? pw[i] : 1) * (y[i] - mu[i]); u.push(X[i].map(x => x * r)); }
    const Mt = svyMeat(u, cl, st, p); V = sandwich(B, Mt.M); dfD = Math.max(Mt.C - Mt.H + 1 - p, 1); }
  if (family === 'binomial') { ll = y.reduce((s, v, i) => s + (v ? Math.log(Math.max(mu[i], 1e-300)) : Math.log(Math.max(1 - mu[i], 1e-300))), 0); dev = -2 * ll; }
  else if (family === 'poisson') { ll = y.reduce((s, v, i) => s + v * Math.log(Math.max(mu[i], 1e-300)) - mu[i] - lgamma(v + 1), 0); dev = 2 * y.reduce((s, v, i) => s + (v > 0 ? v * Math.log(v / mu[i]) : 0) - (v - mu[i]), 0); }
  else { const rss = y.reduce((s, v, i) => s + (v - mu[i]) ** 2, 0); sigma2 = rss / (n - p); if (!design) V = V.map(r => r.map(v => v * sigma2)); ll = -n / 2 * (Math.log(2 * Math.PI * rss / n) + 1); dev = rss; }
  const se = V.map((r, i) => Math.sqrt(r[i]));
  const pearson = family === 'poisson' ? y.reduce((s, v, i) => s + (v - mu[i]) ** 2 / mu[i], 0) / (n - p) : NaN;
  return { beta, se, V, mu, ll, dev, aic: -2 * ll + 2 * (p + (family === 'gaussian' ? 1 : 0)), n, p, conv, sigma2, dispersion: pearson,
    design, dfD, z: beta.map((b, i) => b / se[i]), pval: beta.map((b, i) => design ? tSf2(b / se[i], dfD) : family === 'gaussian' ? tSf2(b / se[i], n - p) : 2 * (1 - normCdf(Math.abs(b / se[i])))) };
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
function ma2x12(x) { return x.map((_, i) => { if (i < 6 || i + 6 >= x.length) return NaN; let s = 0.5 * x[i - 6] + 0.5 * x[i + 6]; for (let k = -5; k <= 5; k++) s += x[i + k]; return s / 12; }); }
const fmtP = p => !Number.isFinite(p) ? '–' : p < 0.001 ? (LANG === 'fr' ? '< 0,001' : '< 0.001') : fmt(p, 3);
const sigTxt = p => p < 0.05 ? (LANG === 'fr' ? 'statistiquement significatif' : 'statistically significant') : (LANG === 'fr' ? 'non significatif' : 'not significant');

// Proportion pondérée et intervalle (linéarisation par grappes, transformation logit)
function svyProp(y, pw, cl, st = null) { let W = 0, S = 0; y.forEach((v, i) => { W += pw[i]; S += pw[i] * v; }); const p = S / W;
  const Mt = svyMeat(y.map((v, i) => [pw[i] * (v - p) / W]), cl, st, 1), se = Math.sqrt(Mt.M[0][0]), df = Math.max(Mt.C - Mt.H, 1);
  if (p <= 0 || p >= 1) return { p, se, lo: p, hi: p, df }; const l = Math.log(p / (1 - p)), sl = se / (p * (1 - p)), tq = tInv975(df); return { p, se, lo: 1 / (1 + Math.exp(-(l - tq * sl))), hi: 1 / (1 + Math.exp(-(l + tq * sl))) }; }
// Test de Wald multivarié (plusieurs coefficients nuls)
function waldTest(fit, idx) { const b = idx.map(i => fit.beta[i]), V = idx.map(i => idx.map(j => fit.V[i][j])), Vi = invert(V), q = idx.length; const x2 = b.reduce((s, bi, a) => s + bi * Vi[a].reduce((t, v, c) => t + v * b[c], 0), 0);
  if (fit.design) { const d = fit.dfD, F = x2 / q; return { stat: F, df1: q, df2: d, p: fSf(F, q, d) }; } return { stat: x2, df: q, p: chi2Sf(x2, q) }; }

// « Viande » du sandwich : somme, par strate, des écarts des totaux de grappe à leur moyenne (comme le package survey ;
// une strate à une seule grappe ne contribue pas : option « certainty »)
function svyMeat(u, cl, st, p) { const S = {}; u.forEach((ui, i) => { const h = st ? st[i] : '_', k = cl ? cl[i] : i, sh = S[h] || (S[h] = {}), t = sh[k] || (sh[k] = new Array(p).fill(0)); for (let a = 0; a < p; a++) t[a] += ui[a]; });
  const M = Array.from({ length: p }, () => new Array(p).fill(0)); let C = 0, H = 0;
  Object.values(S).forEach(sh => { const T = Object.values(sh), nh = T.length; C += nh; H++; if (nh < 2) return; const tb = new Array(p).fill(0); T.forEach(t => t.forEach((v, a) => tb[a] += v / nh));
    T.forEach(t => { const d = t.map((v, a) => v - tb[a]); for (let a = 0; a < p; a++) for (let c = 0; c < p; c++) M[a][c] += nh / (nh - 1) * d[a] * d[c]; }); });
  return { M, C, H }; }
function sandwich(B, M) { const BM = B.map(r => M[0].map((_, c) => r.reduce((s2, v, k) => s2 + v * M[k][c], 0))); return BM.map(r => B[0].map((_, c) => r.reduce((s2, v, k) => s2 + v * B[k][c], 0))); }

// Proportion dans un sous-groupe (domaine), avec tout le plan de sondage, comme svyby du package survey
function svyDomain(y, pw, cl, st, inD) { let W = 0, S = 0; y.forEach((v, i) => { if (inD[i]) { W += pw[i]; S += pw[i] * v; } }); const p = S / W;
  const Mt = svyMeat(y.map((v, i) => [inD[i] ? pw[i] * (v - p) / W : 0]), cl, st, 1), se = Math.sqrt(Mt.M[0][0]), ix = y.map((_, i) => i).filter(i => inD[i]), df = Math.max(new Set(ix.map(i => (st ? st[i] : '') + '|' + (cl ? cl[i] : i))).size - new Set(ix.map(i => st ? st[i] : '')).size, 1);
  if (p <= 0 || p >= 1) return { p, se, lo: p, hi: p, df }; const l = Math.log(p / (1 - p)), sl = se / (p * (1 - p)), tq = tInv975(df); return { p, se, df, lo: 1 / (1 + Math.exp(-(l - tq * sl))), hi: 1 / (1 + Math.exp(-(l + tq * sl))) }; }
