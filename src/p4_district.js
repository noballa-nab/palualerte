/* ===================== NIVEAU 1 : DISTRICT ===================== */
let D = null; // état du module district
const SYN_D = { date: ['mois','date','month','periode'], cases: ['cas','casconfirmes','cases','confirmes','confirmed'], tests: ['tests','testsrealises','tested','testes'],
  compl: ['completude','completeness','compl','tauxcompletude'], pop: ['population','pop'], rain: ['pluie','pluviometrie','rain','rainfall','precipitation','pluiemm','prectotcorr'],
  temp: ['temp','temperature','tmoy','t2m','tempmoy'], milda: ['milda','itn','llin','campagne','moustiquaires'] };

// Reconnaissance souple des colonnes, y compris les exports de DHIS2 (noms d'éléments de données)
const FUZZY_D = { date: /^(periode|period|mois|month|date)/, cases: /(palu|malaria).*(confirm)|confirm.*(palu|malaria)|^cas.*confirm|^confirmed/, tests: /(tdr|rdt|test|goutte|gem|microscop|examen).*(realis|effectu|done|perform)|^tests?|^tdr/,
  compl: /complet|reportingrate|tauxderapport|rapportsrecus/, pop: /^pop|population/, rain: /pluie|pluvio|rain|precip/, temp: /temp|t2m/, milda: /milda|itn|llin|moustiq/, unit: /organisation|orgunit|unite|structure|formationsanitaire|centre|^fs$|^cs$|etablissement/ };
function parseDistrict(text) {
  const { head, rows } = readTable(text), c = {};
  for (const k in SYN_D) c[k] = findCol(head, SYN_D[k]);
  for (const k in FUZZY_D) if (c[k] === undefined || c[k] < 0) c[k] = head.findIndex((h, j) => FUZZY_D[k].test(h) && !Object.values(c).includes(j));
  if (c.date < 0) throw new Error(t('errCols') + 'mois'); if (c.cases < 0) throw new Error(t('errCols') + 'cas');
  const per = {}, units = new Set();
  rows.forEach((r, i) => { const d = r[c.date] || '', pp = parsePeriod(d); if (!pp) throw new Error(t('errNum') + (i + 2) + ' : « ' + d + ' »');
    const g = k => c[k] >= 0 ? numv(r[c[k]]) : NaN, key = pp.y * 12 + pp.m; if (c.unit >= 0) units.add(r[c.unit]);
    let compl = g('compl'); if (compl > 1.0001) compl = compl / 100;
    const o = per[key] || (per[key] = { y: pp.y, m: pp.m, cases: 0, tests: 0, pop: 0, nc: 0, nt: 0, np: 0, compl: [], rain: [], temp: [], milda: 0 });
    const add = (k, nk) => { const v = g(k); if (Number.isFinite(v)) { o[k] += v; o[nk]++; } }; add('cases', 'nc'); add('tests', 'nt'); add('pop', 'np');
    if (Number.isFinite(compl)) o.compl.push(compl); ['rain', 'temp'].forEach(k => { const v = g(k); if (Number.isFinite(v)) o[k].push(v); }); if (g('milda') === 1) o.milda = 1; });
  // plusieurs unités d'organisation : les cas, tests et populations sont additionnés par mois ; complétude, pluie et température moyennées
  const out = Object.values(per).map(o => ({ y: o.y, m: o.m, cases: o.nc ? o.cases : NaN, tests: o.nt ? o.tests : NaN, pop: o.np ? o.pop : NaN, compl: o.compl.length ? mean(o.compl) : NaN, rain: o.rain.length ? mean(o.rain) : NaN, temp: o.temp.length ? mean(o.temp) : NaN, milda: o.milda }));
  out.units = units.size;
  out.sort((a, b) => (a.y * 12 + a.m) - (b.y * 12 + b.m));
  for (let i = 1; i < out.length; i++) if (out[i].y * 12 + out[i].m - (out[i - 1].y * 12 + out[i - 1].m) !== 1) throw new Error(t('errMonths') + lab(out[i - 1].y, out[i - 1].m));
  const bad = out.find(r => !Number.isFinite(r.cases) || r.cases < 0); if (bad) throw new Error(t('errNum') + lab(bad.y, bad.m));
  if (out.length < 36) throw new Error(t('errMin') + out.length);
  if (CLIMATE_FOR_D) { const cm = {}; CLIMATE_FOR_D.M.forEach(r => cm[r.mois] = r); out.forEach(r => { const c = cm[lab(r.y, r.m)]; if (c) { if (!Number.isFinite(r.rain)) r.rain = c.pluie; if (!Number.isFinite(r.temp)) r.temp = c.temp; } }); }
  const has = k => out.every(r => Number.isFinite(r[k]));
  const H = { tests: has('tests'), compl: has('compl'), pop: has('pop'), rain: has('rain'), temp: has('temp'), milda: c.milda >= 0 };
  out.forEach(r => { r.adj = H.compl && r.compl > 0 ? Math.round(r.cases / r.compl) : r.cases; r.inc = H.pop ? 1000 * r.adj / r.pop : NaN; r.pos = H.tests && r.tests > 0 ? r.cases / r.tests : NaN; if (!H.milda) r.milda = 0; });
  return { rows: out, H, units: out.units };
}

/* Indicatrice « 12 mois suivant le début d'une campagne MILDA » */
function mildaWindow(rows, nFuture) { const n = rows.length, starts = []; rows.forEach((r, i) => { if (r.milda === 1) starts.push(i); });
  return Array.from({ length: n + nFuture }, (_, i) => starts.some(s => i >= s && i < s + 12) ? 1 : 0); }

/* Seuil OMS : moyenne + 2 écarts-types du même mois des années antérieures (5 au plus, 3 au moins) */
function whoThreshold(rows, i, monthIdx) { const m = monthIdx; const past = []; for (let j = i - 12; j >= 0 && past.length < 5; j -= 12) if (rows[j] && rows[j].m === m) past.push(rows[j].adj);
  return past.length >= 3 ? mean(past) + 2 * sd(past) : NaN; }
function cullenThreshold(rows, i) { const past = []; for (let j = i - 12; j >= 0 && past.length < 5; j -= 12) past.push(rows[j].adj); return past.length >= 3 ? quantile(past, 0.75) : NaN; }

/* Matrices de covariables pour un horizon h (modèles directs : aucune information postérieure à l'origine) */
function designD(rows, H, mw, popF, t, h, model) {
  const m = ((rows[0].m + t) % 12 + 12) % 12, x = [1]; for (let k = 1; k <= 3; k++) x.push(Math.sin(2 * Math.PI * k * m / 12), Math.cos(2 * Math.PI * k * m / 12)); x.push(t / 12);
  if (model === 'clim' && H.rain) { x.push(rows[t - h].rain / 50, rows[t - h - 1].rain / 50); }
  if (model === 'ar') { x.push(Math.log(rows[t - h].adj + 1), Math.log(rows[t - 12].adj + 1)); }
  if (H.milda) x.push(mw[t]);
  const off = H.pop ? Math.log((t < rows.length ? rows[t].pop : popF(t)) / 1000) : 0;
  return { x, off };
}
function fitD(rows, H, mw, popF, last, h, model) {
  const X = [], y = [], off = [], start = 13;
  for (let t = start; t <= last; t++) { const d = designD(rows, H, mw, popF, t, h, model); X.push(d.x); y.push(rows[t].adj); off.push(d.off); }
  return nbFit(X, y, off);
}
function analyseDistrict() {
  const st = $('dStatus'); st.className = 'status';
  let P; try { P = parseDistrict($('dCsv').value); } catch (e) { st.className = 'status err'; st.textContent = e.message; $('dOut').innerHTML = ''; return; }
  const { rows, H } = P, n = rows.length, NS = 1000, r = rngSeed(2026);
  st.textContent = t('read', { n, a: lab(rows[0].y, rows[0].m), b: lab(rows[n - 1].y, rows[n - 1].m) });
  if (P.units > 1) st.textContent += LANG === 'fr' ? ` ; ${P.units} unités d'organisation additionnées par mois` : `; ${P.units} organisation units summed by month`;
  if (CLIMATE_FOR_D && P.H.rain) st.textContent += LANG === 'fr' ? ` ; climat NASA POWER de ${placeName(CLIMATE_FOR_D.pref)} utilisé` : `; NASA POWER climate of ${placeName(CLIMATE_FOR_D.pref)} used`;
  // projection de population : croissance géométrique des 24 derniers mois
  const g = H.pop ? Math.pow(rows[n - 1].pop / rows[Math.max(0, n - 25)].pop, 1 / Math.min(24, n - 1)) : 1;
  const popF = t => H.pop ? rows[n - 1].pop * Math.pow(g, t - (n - 1)) : 1;
  const mw = mildaWindow(rows, 3);
  const thrW = rows.map((rw, i) => whoThreshold(rows, i, rw.m));
  // ---- validation glissante
  const V = Math.min(36, n - 37), scale = mean(rows.slice(12, n - V).map((rw, i) => Math.abs(rw.adj - rows[i].adj)));
  const res = { naive: {}, clim: {}, ar: {}, ens: {} }; [1, 2, 3].forEach(h => { for (const k in res) res[k][h] = []; });
  const oneStep = [], stepH = { 1: [], 2: [], 3: [] }; // prévisions à 1, 2 et 3 mois pour alertes, ROC et évaluation
  for (let h = 1; h <= 3; h++) for (let tt = n - V; tt < n; tt++) {
    const o = tt - h; const yo = rows[tt].adj;
    const fc = fitD(rows, H, mw, popF, o, h, 'clim'), fa = fitD(rows, H, mw, popF, o, h, 'ar');
    const dc = designD(rows, H, mw, popF, tt, h, 'clim'), da = designD(rows, H, mw, popF, tt, h, 'ar');
    const sc = nbSamples(fc, dc.x, dc.off, NS / 2, r), sa = nbSamples(fa, da.x, da.off, NS / 2, r), se = sc.concat(sa);
    const rec = (k, s) => res[k][h].push({ t: tt, y: yo, med: quantile(s, .5), lo: quantile(s, .025), hi: quantile(s, .975), crps: crps(s, yo) });
    rec('clim', sc); rec('ar', sa); rec('ens', se);
    res.naive[h].push({ t: tt, y: yo, med: rows[tt - 12].adj, lo: NaN, hi: NaN, crps: NaN });
    stepH[h].push({ t: tt, y: yo, p: Number.isFinite(thrW[tt]) ? se.filter(v => v > thrW[tt]).length / se.length : NaN, thr: thrW[tt] });
    if (h === 1) oneStep.push({ t: tt, y: yo, med: quantile(se, .5), q975: quantile(se, .975), mu: mean(se), sd: sd(se), p: Number.isFinite(thrW[tt]) ? se.filter(v => v > thrW[tt]).length / se.length : NaN, thr: thrW[tt] });
  }
  const summ = (arr) => ({ mase: mean(arr.map(o => Math.abs(o.y - o.med))) / scale, cov: arr[0] && Number.isFinite(arr[0].lo) ? 100 * arr.filter(o => o.y >= o.lo && o.y <= o.hi).length / arr.length : NaN, crps: Number.isFinite(arr[0] && arr[0].crps) ? mean(arr.map(o => o.crps)) : NaN, n: arr.length });
  // ---- prévision des trois prochains mois
  const fcast = [];
  for (let h = 1; h <= 3; h++) { const tt = n - 1 + h, o = n - 1;
    const ext = rows.concat(Array.from({ length: 3 }, (_, k) => ({ m: (rows[n - 1].m + k + 1) % 12, y: rows[n - 1].y + Math.floor((rows[n - 1].m + k + 1) / 12), adj: NaN, rain: NaN, pop: popF(n + k) })));
    const fc = fitD(rows, H, mw, popF, o, h, 'clim'), fa = fitD(rows, H, mw, popF, o, h, 'ar');
    const dc = designD(ext, H, mw, popF, tt, h, 'clim'), da = designD(ext, H, mw, popF, tt, h, 'ar');
    const se = nbSamples(fc, dc.x, dc.off, NS, r).concat(nbSamples(fa, da.x, da.off, NS, r));
    const thr = whoThreshold(ext, tt, ext[tt].m);
    fcast.push({ lab: lab(ext[tt].y, ext[tt].m), m: ext[tt].m, y: ext[tt].y, med: quantile(se, .5), l80: quantile(se, .1), u80: quantile(se, .9), l95: quantile(se, .025), u95: quantile(se, .975), thr, p: Number.isFinite(thr) ? se.filter(v => v > thr).length / se.length : NaN, inc: H.pop ? 1000 * quantile(se, .5) / popF(tt) : NaN });
  }
  // ---- méthodes d'alerte sur la fenêtre de validation
  const W = oneStep.map(o => o.t);
  const alWHO = W.map(tt => Number.isFinite(thrW[tt]) && rows[tt].adj > thrW[tt]);
  const alCul = W.map(tt => { const c = cullenThreshold(rows, tt); return Number.isFinite(c) && rows[tt].adj > c; });
  const alPrev = oneStep.map(o => o.y > o.q975);
  let S = 0; const alCus = oneStep.map(o => { const z = (o.y - o.mu) / (o.sd || 1); S = Math.max(0, S + z - 0.5); const a = S > 2; if (a) S = 0; return a; });
  // ---- seuils de décision
  let cutV = +$('cutV').value, cutA = +$('cutA').value, calib = false, rocPts = null, aucv = NaN;
  const ro = oneStep.filter(o => Number.isFinite(o.p)), ev = ro.map(o => o.y > o.thr);
  if ($('autoCut').value === '1' && ev.filter(v => v).length >= 5 && ev.filter(v => !v).length >= 10) {
    const cuts = []; for (let c = 0.01; c <= 0.95; c += 0.01) cuts.push(+c.toFixed(2));
    rocPts = cuts.map(c => { const tp = ro.filter((o, i) => ev[i] && o.p >= c).length, fn = ro.filter((o, i) => ev[i] && o.p < c).length, tn = ro.filter((o, i) => !ev[i] && o.p < c).length, fp = ro.filter((o, i) => !ev[i] && o.p >= c).length;
      return { c, se: tp / (tp + fn), sp: tn / (tn + fp) }; });
    const okV = rocPts.filter(q => q.se >= 0.9); if (okV.length) cutV = okV[okV.length - 1].c;
    cutA = rocPts.reduce((b, q) => (q.se + q.sp - 1 > b.se + b.sp - 1 ? q : b)).c; if (cutA < cutV) cutA = cutV;
    aucv = auc(ro.map(o => o.p), ev); calib = true;
  }
  // ---- niveau d'alerte proposé pour le mois suivant
  const lastTwo = [n - 2, n - 1].every(i => Number.isFinite(thrW[i]) && rows[i].adj > thrW[i]);
  const p1 = fcast[0].p; let level = 'Normal';
  if (lastTwo) level = 'Epidemie'; else if (Number.isFinite(p1) && p1 >= cutA) level = 'Alerte'; else if ((Number.isFinite(p1) && p1 >= cutV) || (Number.isFinite(thrW[n - 1]) && rows[n - 1].adj > thrW[n - 1])) level = 'Vigilance';
  D = { rows, H, thrW, res, summ, fcast, oneStep, stepH, W, alWHO, alCul, alPrev, alCus, cutV, cutA, calib, rocPts, aucv, level, V, n, name: $('dName').value || 'District' };
  D.ev = evalAlert(D);
  renderDistrict(); if (typeof updateCards === 'function') updateCards();
}

function renderDistrict() {
  if (!D) return; const { rows, H, thrW, res, summ, fcast, n, V } = D, M = MOIS[LANG], L = rows.map(rw => lab(rw.y, rw.m));
  const last12 = rows.slice(-12), inc12 = H.pop ? 1000 * last12.reduce((s, rw) => s + rw.adj, 0) / mean(last12.map(rw => rw.pop)) : NaN;
  const lvTxt = { Normal: t('lvNormal'), Vigilance: t('lvVigilance'), Alerte: t('lvAlerte'), Epidemie: t('lvEpidemie') };
  const act = { Normal: t('actNormal'), Vigilance: t('actVigilance'), Alerte: t('actAlerte'), Epidemie: t('actEpidemie') };
  const f1 = fcast[0];
  const msgs = keyMessages();
  let h = '';
  h += `<section><h2>${t('rAlert')} : ${D.name}, ${M[f1.m]} ${f1.y}</h2><div class="cards">
   <div class="card"><div class="k">${t('kLevel')}</div><div class="v"><span class="lvl ${D.level}">${lvTxt[D.level]}</span></div><div class="s">${act[D.level]}</div></div>
   <div class="card"><div class="k">${t('kNext')} (${M[f1.m]} ${f1.y})</div><div class="v">${fmt(f1.med)} <span style="font-size:.9rem">${t('cases')}</span></div><div class="s">${LANG === 'fr' ? 'IC 95 %' : '95% PI'} : ${fmt(f1.l95)} – ${fmt(f1.u95)}</div></div>
   <div class="card"><div class="k">${t('kProb')}</div><div class="v">${Number.isFinite(f1.p) ? fmt(100 * f1.p, 0) + ' %' : '–'}</div><div class="s">${t('thThr')} : ${fmt(f1.thr)} · ${t('cutV')} ${fmt(D.cutV, 2)} ; ${t('cutA')} ${fmt(D.cutA, 2)}</div></div>
   <div class="card"><div class="k">${t('kInc')}</div><div class="v">${fmt(inc12, 1)}</div><div class="s">${t('perK')}</div></div></div>
   <h3>${t('keyMsgs')}</h3><ul>${msgs.map(m => '<li>' + m + '</li>').join('')}</ul>
   <div class="note">${D.calib ? t('cutFromData') + (Number.isFinite(D.aucv) ? ' (AUC = ' + fmt(D.aucv, 2) + ').' : '.') : t('cutDefault')}</div>
   ${!H.rain ? '<p class="cap">' + t('noClimate') + '</p>' : ''}${!H.pop ? '<p class="cap">' + t('noPop') + '</p>' : ''}
   <div class="row noprint" style="margin-top:8px"><button class="b primary" id="btnBul">${t('bulletin')}</button><button class="b" id="btnDl">${t('dlFc')}</button></div><div style="margin-top:10px">${exportBar('d', distReport, 'bulletin_' + norm(D.name), 'dOut')}</div></section>`;
  h += evidenceHTML();
  h += `<section><h2>${t('rDesc')}</h2><div class="chart"><canvas id="cSeries"></canvas></div><p class="cap">${t('seriesCap')}</p>
   <div class="two" style="margin-top:14px"><div><div class="chart sm"><canvas id="cSeason"></canvas></div><p class="cap">${t('seasonCap')}</p></div>
   ${H.rain ? '<div><div class="chart sm"><canvas id="cCcf"></canvas></div><p class="cap">' + t('ccfCap') + '</p></div>' : ''}</div></section>`;
  if (H.compl || H.tests) h += `<section><h2>${t('rQual')}</h2><div class="two">${H.compl ? '<div><div class="chart sm"><canvas id="cCompl"></canvas></div><p class="cap">' + t('complCap') + '</p></div>' : ''}${H.tests ? '<div><div class="chart sm"><canvas id="cPos"></canvas></div><p class="cap">' + t('posCap') + '</p></div>' : ''}</div></section>`;
  h += `<section><h2>${t('rFc')}</h2><div class="chart"><canvas id="cFc"></canvas></div><p class="cap">${t('fcCap')}</p>
   <div class="tw"><table><thead><tr><th>${t('thMonth')}</th><th>${t('thMed')}</th><th>${t('thL80')}</th><th>${t('thU80')}</th><th>${t('thL95')}</th><th>${t('thU95')}</th><th>${t('thThr')}</th><th>${t('thP')}</th></tr></thead><tbody>
   ${fcast.map(f => `<tr><td>${M[f.m]} ${f.y}</td><td>${fmt(f.med)}</td><td>${fmt(f.l80)}</td><td>${fmt(f.u80)}</td><td>${fmt(f.l95)}</td><td>${fmt(f.u95)}</td><td>${fmt(f.thr)}</td><td>${Number.isFinite(f.p) ? fmt(100 * f.p, 0) + ' %' : '–'}</td></tr>`).join('')}</tbody></table></div></section>`;
  const mods = [['naive', t('mNaive')], ['clim', H.rain ? t('mNbc') : t('mNbc').replace(LANG === 'fr' ? 'climat' : 'climate', LANG === 'fr' ? 'saisonnière' : 'seasonal')], ['ar', t('mNbar')], ['ens', t('mEns')]];
  h += `<section><h2>${t('rVal')}</h2><div class="chart"><canvas id="cVal"></canvas></div><p class="cap">${t('valCap')}</p>
   <div class="tw"><table><thead><tr><th>${t('thMod')}</th><th>${t('thH')}</th><th>${t('thMASE')}</th><th>${t('thCov')}</th><th>${t('thCRPS')}</th><th>${t('thN')}</th></tr></thead><tbody>
   ${[1, 2, 3].map(hh => mods.map(([k, nm]) => { const s = summ(res[k][hh]); return `<tr><td>${nm}</td><td>${hh} ${LANG === 'fr' ? 'mois' : (hh > 1 ? 'months' : 'month')}</td><td>${fmt(s.mase, 2)}</td><td>${Number.isFinite(s.cov) ? fmt(s.cov, 0) + ' %' : '–'}</td><td>${fmt(s.crps, 0)}</td><td>${s.n}</td></tr>`; }).join('')).join('')}
   </tbody></table></div><p class="cap">MASE &lt; 1 : ${LANG === 'fr' ? 'meilleur que la prévision naïve saisonnière' : 'better than the seasonal naive forecast'} ; ${LANG === 'fr' ? 'couverture attendue : 95 %' : 'expected coverage: 95%'} ; CRPS ${LANG === 'fr' ? 'en nombre de cas (plus bas = meilleur)' : 'in number of cases (lower is better)'}. ${LANG === 'fr' ? 'Fenêtre de validation' : 'Validation window'} : ${V} ${t('months')}.</p></section>`;
  const lastAl = arr => { const k = arr.lastIndexOf(true); return k < 0 ? '–' : L[D.W[k]]; };
  h += `<section><h2>${t('rMeth')}</h2><div class="tw"><table><thead><tr><th>${t('thMethod')}</th><th>${t('thAlerts')}</th><th>${t('thLast')}</th></tr></thead><tbody>
   ${[[t('meOMS'), D.alWHO], [t('meCullen'), D.alCul], [t('meCusum'), D.alCus], [t('mePrev'), D.alPrev]].map(([nm, a]) => `<tr><td>${nm}</td><td>${a.filter(v => v).length} / ${a.length}</td><td>${lastAl(a)}</td></tr>`).join('')}
   </tbody></table></div><p class="cap">${LANG === 'fr' ? 'Les performances comparées de ces méthodes (sensibilité, spécificité, délai) ont été établies par une étude de simulation sur 300 séries (onglet Résultats R). Le seuil OMS est sensible, les méthodes fondées sur le modèle sont plus spécifiques : l\'outil les combine.' : 'The comparative performance of these methods (sensitivity, specificity, timeliness) was established by a simulation study on 300 series (R results tab). The WHO threshold is sensitive, model-based methods are more specific: the tool combines them.'}</p></section>`;
  if (D.ev) h += evalHTML(D.ev);
  if (D.rocPts) h += `<section><h2>${t('rRoc')}</h2><div class="two"><div><div class="chart sm"><canvas id="cRoc"></canvas></div><p class="cap">${t('rocCap')}</p></div></div></section>`;
  $('dOut').innerHTML = h;
  // ---- graphiques
  const above = rows.map((rw, i) => Number.isFinite(thrW[i]) && rw.adj > thrW[i] ? rw.adj : null);
  mkChart('cSeries', { type: 'line', data: { labels: L, datasets: [
    { label: LANG === 'fr' ? 'Cas ajustés' : 'Adjusted cases', data: rows.map(rw => rw.adj), borderColor: COL.main, borderWidth: 1.8, pointRadius: 0, tension: .15 },
    { label: LANG === 'fr' ? 'Seuil OMS' : 'WHO threshold', data: thrW.map(v => Number.isFinite(v) ? v : null), borderColor: COL.bad, borderDash: [5, 4], borderWidth: 1.3, pointRadius: 0, stepped: 'middle' },
    { label: LANG === 'fr' ? 'Au-dessus du seuil' : 'Above threshold', data: above, borderColor: COL.bad, backgroundColor: COL.bad, showLine: false, pointRadius: 3.5 }] },
    options: baseOpts(LANG === 'fr' ? 'Cas par mois' : 'Cases per month') });
  const byM = Array.from({ length: 12 }, (_, m) => rows.filter(rw => rw.m === m).map(rw => rw.adj));
  mkChart('cSeason', { type: 'bar', data: { labels: M, datasets: [
    { type: 'scatter', label: LANG === 'fr' ? 'Médiane' : 'Median', data: byM.map((a, i) => ({ x: M[i], y: quantile(a, .5) })), backgroundColor: COL.main, pointRadius: 4 },
    { label: LANG === 'fr' ? 'Intervalle interquartile' : 'Interquartile range', data: byM.map(a => [quantile(a, .25), quantile(a, .75)]), backgroundColor: COL.light, borderColor: COL.main, borderWidth: 1, barPercentage: .55 },
    { label: LANG === 'fr' ? 'Étendue' : 'Range', data: byM.map(a => [Math.min(...a), Math.max(...a)]), backgroundColor: 'rgba(0,0,0,.35)', barPercentage: .06, grouped: false }] },
    options: Object.assign(baseOpts(LANG === 'fr' ? 'Cas ajustés' : 'Adjusted cases'), { interaction: { mode: 'nearest', intersect: true }, scales: { x: { stacked: false }, y: { beginAtZero: true } } }) });
  if (H.rain) { const resid = rows.map((rw, i) => rw.adj - mean(byM[rw.m])), rr = rows.map(rw => rw.rain), rbm = Array.from({ length: 12 }, (_, m) => mean(rows.filter(q => q.m === m).map(q => q.rain))), rres = rows.map((rw, i) => rr[i] - rbm[rw.m]);
    const cc = [0, 1, 2, 3, 4].map(k => corr(rres.slice(0, n - k), resid.slice(k)));
    mkChart('cCcf', { type: 'bar', data: { labels: ['0', '1', '2', '3', '4'], datasets: [{ label: LANG === 'fr' ? 'Corrélation' : 'Correlation', data: cc, backgroundColor: COL.sec }] },
      options: Object.assign(baseOpts(LANG === 'fr' ? 'Coefficient de corrélation' : 'Correlation coefficient', LANG === 'fr' ? 'Retard de la pluie (mois)' : 'Rainfall lag (months)'), { scales: { y: { min: -1, max: 1 } } }) }); }
  if (H.compl) mkChart('cCompl', { type: 'bar', data: { labels: L, datasets: [{ label: LANG === 'fr' ? 'Complétude (%)' : 'Completeness (%)', data: rows.map(rw => 100 * rw.compl), backgroundColor: rows.map(rw => rw.compl < .8 ? COL.bad : COL.grey) },
    { type: 'line', label: '80 %', data: rows.map(() => 80), borderColor: COL.bad, borderDash: [4, 3], pointRadius: 0, borderWidth: 1 }] }, options: Object.assign(baseOpts('%'), { scales: { y: { min: 0, max: 100 } } }) });
  if (H.tests) mkChart('cPos', { type: 'line', data: { labels: L, datasets: [{ label: LANG === 'fr' ? 'Taux de positivité (%)' : 'Test positivity (%)', data: rows.map(rw => 100 * rw.pos), borderColor: COL.sec, pointRadius: 0, borderWidth: 1.6 }] }, options: Object.assign(baseOpts('%'), { scales: { y: { min: 0, max: 100 } } }) });
  const k0 = Math.max(0, n - 36), FL = L.slice(k0).concat(fcast.map(f => f.lab)), pad = Array(n - k0 - 1).fill(null), lastObs = rows[n - 1].adj;
  mkChart('cFc', { type: 'line', data: { labels: FL, datasets: [
    { label: 'IC 95 %', data: pad.concat([lastObs], fcast.map(f => f.u95)), borderColor: 'transparent', backgroundColor: COL.lighter, fill: '+1', pointRadius: 0 },
    { label: '', data: pad.concat([lastObs], fcast.map(f => f.l95)), borderColor: 'transparent', pointRadius: 0, fill: false },
    { label: 'IC 80 %', data: pad.concat([lastObs], fcast.map(f => f.u80)), borderColor: 'transparent', backgroundColor: COL.light, fill: '+1', pointRadius: 0 },
    { label: '', data: pad.concat([lastObs], fcast.map(f => f.l80)), borderColor: 'transparent', pointRadius: 0, fill: false },
    { label: LANG === 'fr' ? 'Observé' : 'Observed', data: rows.slice(k0).map(rw => rw.adj).concat([null, null, null]), borderColor: '#222', borderWidth: 1.6, pointRadius: 0 },
    { label: LANG === 'fr' ? 'Prévision médiane' : 'Median forecast', data: pad.concat([lastObs], fcast.map(f => f.med)), borderColor: COL.main, borderWidth: 2, borderDash: [6, 3], pointRadius: 3 },
    { label: LANG === 'fr' ? 'Seuil OMS' : 'WHO threshold', data: thrW.slice(k0).map(v => Number.isFinite(v) ? v : null).concat(fcast.map(f => Number.isFinite(f.thr) ? f.thr : null)), borderColor: COL.bad, borderDash: [3, 3], borderWidth: 1.2, pointRadius: 0 }] },
    options: Object.assign(baseOpts(LANG === 'fr' ? 'Cas par mois' : 'Cases per month'), { plugins: { legend: { labels: { filter: it => it.text !== '', boxWidth: 14 } } } }) });
  const e1 = res.ens[1];
  mkChart('cVal', { type: 'line', data: { labels: e1.map(o => L[o.t]), datasets: [
    { label: 'IC 95 %', data: e1.map(o => o.hi), borderColor: 'transparent', backgroundColor: COL.light, fill: '+1', pointRadius: 0 },
    { label: '', data: e1.map(o => o.lo), borderColor: 'transparent', pointRadius: 0, fill: false },
    { label: LANG === 'fr' ? 'Observé' : 'Observed', data: e1.map(o => o.y), borderColor: '#222', backgroundColor: '#222', showLine: false, pointRadius: 3 },
    { label: LANG === 'fr' ? 'Prévision à 1 mois (ensemble)' : '1-month forecast (ensemble)', data: e1.map(o => o.med), borderColor: COL.main, borderWidth: 2, pointRadius: 0 },
    { label: t('mNaive'), data: res.naive[1].map(o => o.med), borderColor: COL.grey, borderDash: [3, 3], borderWidth: 1.2, pointRadius: 0 }] },
    options: Object.assign(baseOpts(LANG === 'fr' ? 'Cas par mois' : 'Cases per month'), { plugins: { legend: { labels: { filter: it => it.text !== '', boxWidth: 14 } } } }) });
  if (D.rocPts) mkChart('cRoc', { type: 'scatter', data: { datasets: [
    { label: 'ROC', data: D.rocPts.map(q => ({ x: 1 - q.sp, y: q.se })).sort((a, b) => a.x - b.x), showLine: true, borderColor: COL.main, pointRadius: 0 },
    { label: LANG === 'fr' ? 'Hasard' : 'Chance', data: [{ x: 0, y: 0 }, { x: 1, y: 1 }], showLine: true, borderColor: COL.grey, borderDash: [4, 4], pointRadius: 0 },
    { label: t('lvVigilance') + ' (' + fmt(D.cutV, 2) + ')', data: D.rocPts.filter(q => q.c === D.cutV).map(q => ({ x: 1 - q.sp, y: q.se })), backgroundColor: '#c08a00', pointRadius: 6 },
    { label: t('lvAlerte') + ' (' + fmt(D.cutA, 2) + ')', data: D.rocPts.filter(q => q.c === D.cutA).map(q => ({ x: 1 - q.sp, y: q.se })), backgroundColor: COL.bad, pointRadius: 6 }] },
    options: { responsive: true, maintainAspectRatio: false, animation: false, scales: { x: { min: 0, max: 1, title: { display: true, text: LANG === 'fr' ? '1 − spécificité' : '1 − specificity' } }, y: { min: 0, max: 1, title: { display: true, text: LANG === 'fr' ? 'Sensibilité' : 'Sensitivity' } } } } });
  $('btnBul').onclick = bulletin; $('btnDl').onclick = () => {
    const head = ['mois', 'mediane', 'ic80_inf', 'ic80_sup', 'ic95_inf', 'ic95_sup', 'seuil_oms', 'prob_depassement'].join(';');
    download('paluAlerte_previsions_' + norm(D.name) + '.csv', head + '\n' + fcast.map(f => [f.lab, Math.round(f.med), Math.round(f.l80), Math.round(f.u80), Math.round(f.l95), Math.round(f.u95), Number.isFinite(f.thr) ? Math.round(f.thr) : '', Number.isFinite(f.p) ? f.p.toFixed(3).replace('.', ',') : ''].join(';')).join('\n')); };
}

function keyMessages() {
  const { rows, H, thrW, fcast, n } = D, M = MOIS[LANG], f1 = fcast[0], last = rows[n - 1], prevY = rows[n - 13];
  const out = [], chg = prevY ? 100 * (last.adj - prevY.adj) / prevY.adj : NaN;
  if (LANG === 'fr') {
    out.push(`En ${M[last.m]} ${last.y}, ${fmt(last.adj)} cas ajustés ont été enregistrés${Number.isFinite(chg) ? `, soit ${chg >= 0 ? '+' : ''}${fmt(chg, 0)} % par rapport au même mois de l'année précédente` : ''}${Number.isFinite(thrW[n - 1]) ? (last.adj > thrW[n - 1] ? ', au-dessus du seuil épidémique.' : ', sous le seuil épidémique.') : '.'}`);
    out.push(`Pour ${M[f1.m]} ${f1.y}, la prévision médiane est de ${fmt(f1.med)} cas (intervalle de prédiction à 95 % : ${fmt(f1.l95)} à ${fmt(f1.u95)})${Number.isFinite(f1.p) ? ` ; la probabilité de dépasser le seuil épidémique est estimée à ${fmt(100 * f1.p, 0)} %.` : '.'}`);
    if (H.compl) { const low = rows.slice(-3).filter(rw => rw.compl < .8).length; out.push(low ? `La complétude des rapports a été inférieure à 80 % pendant ${low} des 3 derniers mois : les chiffres récents sont à interpréter avec prudence.` : `La complétude des rapports a atteint au moins 80 % au cours des 3 derniers mois.`); }
    if (H.tests && n > 13) { const dp = 100 * (last.pos - prevY.pos); out.push(`Le taux de positivité est de ${fmt(100 * last.pos, 0)} % (${dp >= 0 ? '+' : ''}${fmt(dp, 0)} point(s) sur un an).`); }
  } else {
    out.push(`In ${M[last.m]} ${last.y}, ${fmt(last.adj)} adjusted cases were recorded${Number.isFinite(chg) ? `, ${chg >= 0 ? '+' : ''}${fmt(chg, 0)}% compared with the same month of the previous year` : ''}${Number.isFinite(thrW[n - 1]) ? (last.adj > thrW[n - 1] ? ', above the epidemic threshold.' : ', below the epidemic threshold.') : '.'}`);
    out.push(`For ${M[f1.m]} ${f1.y}, the median forecast is ${fmt(f1.med)} cases (95% prediction interval: ${fmt(f1.l95)} to ${fmt(f1.u95)})${Number.isFinite(f1.p) ? `; the probability of exceeding the epidemic threshold is estimated at ${fmt(100 * f1.p, 0)}%.` : '.'}`);
    if (H.compl) { const low = rows.slice(-3).filter(rw => rw.compl < .8).length; out.push(low ? `Reporting completeness was below 80% in ${low} of the last 3 months: recent figures should be interpreted with caution.` : `Reporting completeness reached at least 80% over the last 3 months.`); }
    if (H.tests && n > 13) { const dp = 100 * (last.pos - prevY.pos); out.push(`Test positivity is ${fmt(100 * last.pos, 0)}% (${dp >= 0 ? '+' : ''}${fmt(dp, 0)} point(s) over one year).`); }
  }
  return out;
}

/* Bulletin mensuel imprimable */
function bulletin() {
  const { fcast, level } = D, M = MOIS[LANG], f1 = fcast[0];
  const img = id => charts[id] ? `<img src="${charts[id].toBase64Image()}" style="width:100%;max-width:720px">` : '';
  const lv = { Normal: t('lvNormal'), Vigilance: t('lvVigilance'), Alerte: t('lvAlerte'), Epidemie: t('lvEpidemie') }[level];
  const act = { Normal: t('actNormal'), Vigilance: t('actVigilance'), Alerte: t('actAlerte'), Epidemie: t('actEpidemie') }[level];
  const w = window.open('', '_blank'); if (!w) return;
  w.document.write(`<!doctype html><html lang="${LANG}"><head><meta charset="utf-8"><title>Bulletin ${D.name}</title><style>body{font-family:Georgia,serif;max-width:760px;margin:24px auto;color:#1d2a2e;line-height:1.5}h1{font-weight:normal;color:#1f4e79;margin-bottom:0}h2{font-size:1.1rem;color:#1f4e79;border-bottom:1px solid #ccc}table{border-collapse:collapse;width:100%;font-size:.85rem}td,th{border:1px solid #ccc;padding:4px 6px;text-align:right}td:first-child,th:first-child{text-align:left}.lv{font-weight:bold}.small{font-size:.8rem;color:#555}</style></head><body>
   <h1>${LANG === 'fr' ? 'Bulletin de surveillance du paludisme' : 'Malaria surveillance bulletin'}</h1>
   <p>${D.name} · ${LANG === 'fr' ? 'situation au' : 'situation as of'} ${M[D.rows[D.n - 1].m]} ${D.rows[D.n - 1].y} · ${LANG === 'fr' ? 'édité le' : 'issued on'} ${new Date().toLocaleDateString(LANG === 'fr' ? 'fr-FR' : 'en-GB')}</p>
   <h2>${t('keyMsgs')}</h2><ul>${keyMessages().map(m => '<li>' + m + '</li>').join('')}</ul>
   <h2>${t('rAlert')}</h2><p class="lv">${lv}</p><p>${act}</p>
   <h2>${t('rFc')}</h2><table><tr><th>${t('thMonth')}</th><th>${t('thMed')}</th><th>${t('thL95')}</th><th>${t('thU95')}</th><th>${t('thThr')}</th><th>${t('thP')}</th></tr>
   ${fcast.map(f => `<tr><td>${M[f.m]} ${f.y}</td><td>${fmt(f.med)}</td><td>${fmt(f.l95)}</td><td>${fmt(f.u95)}</td><td>${fmt(f.thr)}</td><td>${Number.isFinite(f.p) ? fmt(100 * f.p, 0) + ' %' : '–'}</td></tr>`).join('')}</table>
   ${img('cFc')}<h2>${t('rDesc')}</h2>${img('cSeries')}${img('cCompl')}
   <p class="small">${LANG === 'fr' ? 'Produit avec' : 'Produced with'} PaluAlerte ${CONFIG.version} (${CONFIG.auteur}, ${CONFIG.institution}). ${LANG === 'fr' ? 'Les prévisions sont probabilistes : elles doivent être confrontées aux informations de terrain avant toute décision.' : 'Forecasts are probabilistic: they must be checked against field information before any decision.'}</p>
   <script>window.onload=()=>window.print()<\/script></body></html>`);
  w.document.close();
}

/* Démonstration : série fictive de 96 mois, générée par le même type de modèle que le protocole */
function demoDistrict(seed = 16) {
  const r = rngSeed(seed), out = ['mois;cas;tests;completude;population;pluie;temp;milda'], base = [1, 2, 8, 30, 110, 190, 260, 300, 230, 120, 25, 3], tb = [24, 26, 27, 27, 26, 24, 22.5, 22, 22.5, 23.5, 24, 23.5];
  const rain = [], n = 90; for (let i = 0; i < n; i++) rain.push(base[i % 12] * Math.exp(0.15 * randn(r)));
  for (let i = 0; i < n; i++) { const y = 2018 + Math.floor(i / 12), m = i % 12, pop = Math.round(1.05e6 * Math.pow(1.025, i / 12)), temp = tb[m] + 0.6 * randn(r);
    const p1 = rain[(i - 1 + n) % n], p2 = rain[(i - 2 + n) % n], milda = ((y === 2019 || y === 2022) && m === 6) ? 1 : 0;
    const inMilda = [[2019, 6], [2022, 6]].some(([yy, mm]) => { const s = (yy - 2018) * 12 + mm; return i >= s && i < s + 12; });
    let mu = pop / 1000 * Math.exp(Math.log(1.5) + 0.004 * p1 + 0.002 * p2 - 0.04 * (temp - 25) ** 2 - 0.25 * (inMilda ? 1 : 0));
    if ((y === 2021 && (m === 8 || m === 9)) || (y === 2024 && m === 7)) mu *= 1.7;
    const trueC = rnbinom(mu, 20, r), compl = Math.min(1, 0.82 + 0.18 * r()) - (r() < 0.04 ? 0.25 : 0), pos = Math.min(0.85, 0.25 + 0.35 * mu / (pop / 1000 * 5)), cas = Math.round(trueC * compl), tests = Math.round(cas / pos);
    out.push([lab(y, m), cas, tests, compl.toFixed(2), pop, rain[i].toFixed(1), temp.toFixed(1), milda].join(';')); }
  return out.join('\n');
}
function tplDistrict() { const o = ['mois;cas;tests;completude;population;pluie;temp;milda']; for (let y = 2021; y <= 2025; y++) for (let m = 0; m < 12; m++) o.push(lab(y, m) + ';;;;;;;'); return o.join('\n'); }
