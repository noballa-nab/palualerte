/* ===================== Outils numériques et statistiques ===================== */
const $ = id => document.getElementById(id);
const MOIS = { fr: ['janv.','févr.','mars','avr.','mai','juin','juil.','août','sept.','oct.','nov.','déc.'], en: ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'] };
const fmt = (x, n = 0) => Number.isFinite(x) ? x.toLocaleString(LANG === 'fr' ? 'fr-FR' : 'en-GB', { minimumFractionDigits: n, maximumFractionDigits: n }) : '–';
const lab = (y, m) => y + '-' + String(m + 1).padStart(2, '0');
const mean = a => a.reduce((s, v) => s + v, 0) / a.length;
const sd = a => { if (a.length < 2) return NaN; const m = mean(a); return Math.sqrt(a.reduce((s, v) => s + (v - m) ** 2, 0) / (a.length - 1)); };
function quantile(a, q) { const s = [...a].sort((x, y) => x - y); if (!s.length) return NaN; const p = (s.length - 1) * q, lo = Math.floor(p), hi = Math.ceil(p); return s[lo] + (s[hi] - s[lo]) * (p - lo); }
function corr(a, b) { const ma = mean(a), mb = mean(b); let sab = 0, saa = 0, sbb = 0; for (let i = 0; i < a.length; i++) { sab += (a[i] - ma) * (b[i] - mb); saa += (a[i] - ma) ** 2; sbb += (b[i] - mb) ** 2; } return sab / Math.sqrt(saa * sbb); }

// Générateur pseudo-aléatoire à graine (mulberry32) : résultats reproductibles
function rngSeed(seed) { let a = seed >>> 0; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function randn(r) { let u = 0, v = 0; while (u === 0) u = r(); v = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); }
function rgamma(shape, r) { // Marsaglia et Tsang (2000)
  if (shape < 1) return rgamma(shape + 1, r) * Math.pow(r(), 1 / shape);
  const d = shape - 1 / 3, c = 1 / Math.sqrt(9 * d);
  for (;;) { let x, v; do { x = randn(r); v = 1 + c * x; } while (v <= 0); v = v * v * v; const u = r();
    if (u < 1 - 0.0331 * x ** 4 || Math.log(u) < 0.5 * x * x + d * (1 - v + Math.log(v))) return d * v; } }
function lgamma(x) { const g = 7, c = [0.99999999999980993, 676.5203681218851, -1259.1392167224028, 771.32342877765313, -176.61502916214059, 12.507343278686905, -0.13857109526572012, 9.9843695780195716e-6, 1.5056327351493116e-7];
  if (x < 0.5) return Math.log(Math.PI / Math.sin(Math.PI * x)) - lgamma(1 - x); x -= 1; let a = c[0]; const t = x + g + 0.5; for (let i = 1; i < 9; i++) a += c[i] / (x + i); return 0.5 * Math.log(2 * Math.PI) + (x + 0.5) * Math.log(t) - t + Math.log(a); }
function rpois(lam, r) { // Knuth pour lambda < 30 ; PTRS de Hörmann (1993) au-delà
  if (lam <= 0) return 0;
  if (lam < 30) { const L = Math.exp(-lam); let k = 0, p = 1; do { k++; p *= r(); } while (p > L); return k - 1; }
  const slam = Math.sqrt(lam), loglam = Math.log(lam), b = 0.931 + 2.53 * slam, a = -0.059 + 0.02483 * b, invalpha = 1.1239 + 1.1328 / (b - 3.4), vr = 0.9277 - 3.6224 / (b - 2);
  for (;;) { const U = r() - 0.5, V = r(), us = 0.5 - Math.abs(U), k = Math.floor((2 * a / us + b) * U + lam + 0.43);
    if (us >= 0.07 && V <= vr) return k; if (k < 0 || (us < 0.013 && V > us)) continue;
    if (Math.log(V) + Math.log(invalpha) - Math.log(a / (us * us) + b) <= -lam + k * loglam - lgamma(k + 1)) return k; } }
const rnbinom = (mu, theta, r) => rpois(rgamma(theta, r) * mu / theta, r);

// Algèbre linéaire
function solveSys(A, b) { const n = b.length, M = A.map((row, i) => [...row, b[i]]);
  for (let i = 0; i < n; i++) { let p = i; for (let k = i + 1; k < n; k++) if (Math.abs(M[k][i]) > Math.abs(M[p][i])) p = k; [M[i], M[p]] = [M[p], M[i]];
    if (Math.abs(M[i][i]) < 1e-12) M[i][i] = 1e-12; for (let k = i + 1; k < n; k++) { const f = M[k][i] / M[i][i]; for (let c = i; c <= n; c++) M[k][c] -= f * M[i][c]; } }
  const x = new Array(n).fill(0); for (let i = n - 1; i >= 0; i--) { let s = M[i][n]; for (let c = i + 1; c < n; c++) s -= M[i][c] * x[c]; x[i] = s / M[i][i]; } return x; }
function invert(A) { const n = A.length, cols = []; for (let j = 0; j < n; j++) cols.push(solveSys(A, A.map((_, i) => i === j ? 1 : 0))); return A.map((_, i) => cols.map(c => c[i])); }
function cholesky(A) { const n = A.length, L = A.map(() => new Array(n).fill(0));
  for (let i = 0; i < n; i++) for (let j = 0; j <= i; j++) { let s = A[i][j]; for (let k = 0; k < j; k++) s -= L[i][k] * L[j][k]; L[i][j] = i === j ? Math.sqrt(Math.max(s, 1e-12)) : s / L[j][j]; } return L; }

/* Régression binomiale négative avec décalage (IRLS).
   Le paramètre de dispersion theta est estimé par la méthode des moments :
   khi-deux de Pearson égal aux degrés de liberté résiduels. */
function nbFit(X, y, off) {
  const n = y.length, p = X[0].length;
  let beta = new Array(p).fill(0); beta[0] = Math.log(Math.max(mean(y), 0.5)) - mean(off);
  let theta = 10, mu = [];
  for (let outer = 0; outer < 25; outer++) {
    for (let it = 0; it < 30; it++) {
      const eta = X.map((x, i) => x.reduce((s, v, j) => s + v * beta[j], 0) + off[i]);
      mu = eta.map(e => Math.exp(Math.min(e, 30)));
      const w = mu.map(m => m / (1 + m / theta)), z = eta.map((e, i) => e - off[i] + (y[i] - mu[i]) / mu[i]);
      const A = Array.from({ length: p }, () => new Array(p).fill(0)), b = new Array(p).fill(0);
      for (let i = 0; i < n; i++) for (let a = 0; a < p; a++) { b[a] += X[i][a] * w[i] * z[i]; for (let c = 0; c < p; c++) A[a][c] += X[i][a] * w[i] * X[i][c]; }
      for (let a = 0; a < p; a++) A[a][a] += 1e-8;
      const nb = solveSys(A, b), ch = Math.max(...nb.map((v, j) => Math.abs(v - beta[j]))); beta = nb; if (ch < 1e-7) break;
    }
    const eta = X.map((x, i) => x.reduce((s, v, j) => s + v * beta[j], 0) + off[i]); mu = eta.map(e => Math.exp(Math.min(e, 30)));
    const df = Math.max(1, n - p), f = th => mu.reduce((s, m, i) => s + (y[i] - m) ** 2 / (m + m * m / th), 0) - df;
    let nt;
    if (f(1e6) <= 0) nt = 1e6;          // pas de surdispersion : quasi-Poisson
    else if (f(0.01) >= 0) nt = 0.01;   // surdispersion extrême
    else { let lo = 0.01, hi = 1e6; for (let k = 0; k < 80; k++) { const mid = Math.sqrt(lo * hi); if (f(mid) > 0) hi = mid; else lo = mid; } nt = Math.sqrt(lo * hi); }
    if (Math.abs(Math.log(nt / theta)) < 1e-4) { theta = nt; break; } theta = nt;
  }
  const w = mu.map(m => m / (1 + m / theta)), A = Array.from({ length: p }, () => new Array(p).fill(0));
  for (let i = 0; i < n; i++) for (let a = 0; a < p; a++) for (let c = 0; c < p; c++) A[a][c] += X[i][a] * w[i] * X[i][c];
  for (let a = 0; a < p; a++) A[a][a] += 1e-8;
  const V = invert(A);
  return { beta, theta, V, mu };
}
// Échantillons de la distribution prédictive (incertitude des paramètres + variabilité binomiale négative)
function nbSamples(fit, x, off, ns, r) {
  const L = cholesky(fit.V), p = fit.beta.length, out = new Array(ns);
  for (let s = 0; s < ns; s++) { const z = Array.from({ length: p }, () => randn(r)); let eta = off;
    for (let i = 0; i < p; i++) { let bi = fit.beta[i]; for (let k = 0; k <= i; k++) bi += L[i][k] * z[k]; eta += bi * x[i]; }
    out[s] = rnbinom(Math.exp(Math.min(eta, 30)), fit.theta, r); }
  return out;
}
function crps(samp, y) { const n = samp.length; let a = 0; for (const v of samp) a += Math.abs(v - y); a /= n;
  const s = [...samp].sort((u, v) => u - v); let b = 0; for (let i = 0; i < n; i++) b += (2 * (i + 1) - n - 1) * s[i]; b = 2 * b / (n * n); return a - 0.5 * b; }
// Intervalle de confiance d'un nombre poissonnien : approximation de Byar (Breslow et Day, 1987)
function byar(O, z = 1.96) { const lo = O === 0 ? 0 : O * Math.pow(1 - 1 / (9 * O) - z / (3 * Math.sqrt(O)), 3);
  const O1 = O + 1, hi = O1 * Math.pow(1 - 1 / (9 * O1) + z / (3 * Math.sqrt(O1)), 3); return [lo, hi]; }
function auc(p, y) { const idx = p.map((v, i) => i).sort((a, b) => p[a] - p[b]); const r = new Array(p.length); let i = 0;
  while (i < idx.length) { let j = i; while (j + 1 < idx.length && p[idx[j + 1]] === p[idx[i]]) j++; for (let k = i; k <= j; k++) r[idx[k]] = (i + j) / 2 + 1; i = j + 1; }
  const n1 = y.filter(v => v).length, n0 = y.length - n1; let s = 0; y.forEach((v, k) => { if (v) s += r[k]; }); return (s - n1 * (n1 + 1) / 2) / (n1 * n0); }

/* Lecture CSV générique */
const norm = s => String(s).trim().toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]/g, '');
function readTable(text) {
  const lines = text.replace(/\r/g, '').split('\n').filter(l => l.trim() && !l.trim().startsWith('#'));
  if (lines.length < 2) throw new Error(t('errEmpty'));
  const cand = [';', '\t', ','].map(d => [d, lines[0].replace(/"[^"]*"/g, '').split(d).length]).sort((a, b) => b[1] - a[1]); const delim = cand[0][0];
  const split = l => { const out = []; let cur = '', q = false; for (const ch of l) { if (ch === '"') q = !q; else if (ch === delim && !q) { out.push(cur); cur = ''; } else cur += ch; } out.push(cur); return out.map(c => c.trim()); };
  const head = split(lines[0]).map(norm);
  const rows = lines.slice(1).map(split);
  return { head, rows, delim };
}
const numv = v => { if (v === undefined || v === null) return NaN; const s = String(v).trim(); if (s === '' || s.toUpperCase() === 'NA') return NaN; return parseFloat(s.replace(/\s/g, '').replace(',', '.')); };
function findCol(head, syn) { return head.findIndex(h => syn.includes(h)); }
function download(name, text) { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(['﻿' + text], { type: 'text/csv;charset=utf-8' })); a.download = name; document.body.appendChild(a); a.click(); a.remove(); }
function copyText(text, el) { const ok = () => { el.className = 'status'; el.textContent = LANG === 'fr' ? 'Modèle copié dans le presse-papiers.' : 'Template copied to the clipboard.'; };
  if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(ok, () => {}); }
const charts = {};
const FIG = {}; // registre des figures exportables (PNG 300 dpi, Word)
function deepClone(o) { if (Array.isArray(o)) return o.map(deepClone); if (o && typeof o === 'object' && !(o instanceof Date) && !(o instanceof HTMLElement)) { const r = {}; for (const k in o) r[k] = deepClone(o[k]); return r; } return o; }
function mkChart(id, cfg, meta) { if (charts[id]) charts[id].destroy(); FIG[id] = Object.assign({ kind: 'chart', cfg: deepClone(cfg) }, meta || {}); const el = $(id); if (!el || !window.Chart) return;
  if (typeof FIG_ACAD === 'object' && FIG_ACAD.has(id)) cfg = figThemeCfg(cfg, figTheme()); // thème des figures académiques (étape E2)
  charts[id] = new Chart(el, cfg); }
const baseOpts = (ytitle, xtitle) => ({ responsive: true, maintainAspectRatio: false, animation: false, interaction: { mode: 'index', intersect: false },
  plugins: { legend: { labels: { boxWidth: 14, font: { size: 11 } } } },
  scales: { x: { ticks: { maxTicksLimit: 12, maxRotation: 0, font: { size: 10 } }, title: { display: !!xtitle, text: xtitle } }, y: { beginAtZero: true, title: { display: !!ytitle, text: ytitle }, ticks: { font: { size: 10 } } } } });
const COL = { main: '#1f4e79', sec: '#7a3e0f', grey: '#8a9497', bad: '#a32b2b', light: 'rgba(31,78,121,.18)', lighter: 'rgba(31,78,121,.09)', ok: '#2e6b3f' };
