/* ===================== Climat par préfecture : mailles pondérées, contrôle qualité, SPI ===================== */
// Années où la Tmax de NASA POWER (MERRA-2) s'écarte de la série homogénéisée de Berkeley Earth pour l'ensemble de la Guinée :
// elles sont exclues des calculs de température (moyenne et maximale), la minimale n'étant pas affectée.
const TQC_YEARS = [2001, 2002, 2003, 2004, 2006, 2007];
const NORMALS = [1991, 2020]; // normales climatologiques de référence (OMM)
const CELL = {}; // cache des mailles
const daysIn = (y, m) => new Date(y, m + 1, 0).getDate();
async function cellData(lat, lon) {
  const key = lat + ',' + lon; if (CELL[key]) return CELL[key];
  return CELL[key] = (async () => {
    const Y = new Date().getFullYear(), P = { lat: lat.toFixed(2), lon: lon.toFixed(4) };
    let mj; try { mj = await getLive('powerm', { ...P, start: '1981', end: String(Y - 1) }); } catch (e) { mj = await getLive('powerm', { ...P, start: '1981', end: String(Y - 2) }); }
    const end = new Date(Date.now() - 4 * 864e5); let dj;
    try { dj = await getLive('power', { ...P, start: (Y - 1) + '0101', end: ymd(end) }); } catch (e) { dj = await getLive('power', { ...P, start: (Y - 1) + '0101', end: ymd(new Date(end.getFullYear(), end.getMonth(), 0)) }); }
    const bad = v => v === undefined || v === null || v <= -990;
    const MP = mj.properties.parameter, mon = {};
    Object.keys(MP.T2M || MP.PRECTOTCORR).forEach(k => { const mm = +k.slice(4); if (mm < 1 || mm > 12) return; const g = p => MP[p] && !bad(MP[p][k]) ? MP[p][k] : NaN;
      mon[k.slice(0, 4) + '-' + k.slice(4)] = { raw: g('PRECTOTCORR'), t: g('T2M'), tx: g('T2M_MAX'), tn: g('T2M_MIN'), h: g('RH2M') }; });
    const DP = dj.properties.parameter, acc = {};
    Object.keys(DP.T2M).forEach(d => { const k = d.slice(0, 4) + '-' + d.slice(4, 6), a = acc[k] || (acc[k] = { r: 0, nr: 0, t: [], tx: [], tn: [], h: [] }); const g = p => DP[p] && !bad(DP[p][d]) ? DP[p][d] : NaN;
      const r = g('PRECTOTCORR'); if (Number.isFinite(r)) { a.r += r; a.nr++; } [['T2M', 't'], ['T2M_MAX', 'tx'], ['T2M_MIN', 'tn'], ['RH2M', 'h']].forEach(([p, q]) => { const v = g(p); if (Number.isFinite(v)) a[q].push(v); }); });
    // Unité de la pluie mensuelle : calée sur l'année où l'on dispose à la fois du mensuel et du journalier
    const ratios = Object.keys(acc).filter(k => mon[k] && mon[k].raw > 0.2 && acc[k].nr >= daysIn(+k.slice(0, 4), +k.slice(5) - 1) - 1).map(k => acc[k].r / mon[k].raw);
    const asRate = ratios.length ? quantile(ratios, .5) > 5 : true;
    const out = {};
    Object.keys(mon).forEach(k => { const y = +k.slice(0, 4), m = +k.slice(5) - 1, o = mon[k]; out[k] = { pluie: asRate ? o.raw * daysIn(y, m) : o.raw, temp: o.t, tmax: o.tx, tmin: o.tn, hum: o.h }; });
    Object.keys(acc).forEach(k => { const y = +k.slice(0, 4), m = +k.slice(5) - 1, a = acc[k]; if (out[k] && Number.isFinite(out[k].pluie)) return; const full = a.nr >= daysIn(y, m) - 1;
      if (!full && a.t.length < daysIn(y, m) - 1) return; out[k] = { nrt: true, pluie: full ? a.r : NaN, temp: a.t.length ? mean(a.t) : NaN, tmax: a.tx.length ? mean(a.tx) : NaN, tmin: a.tn.length ? mean(a.tn) : NaN, hum: a.h.length ? mean(a.h) : NaN }; });
    return out; })();
}
async function prefClimate(pref, onProgress) { const M = await prefClimate0(pref, onProgress); if (!M.chirpsDone) { M.chirpsDone = true; try { await loadChirps(); M.chirps = applyChirps(pref, M); if (M.chirps) addSPI(M); } catch (e) { } } return M; }
async function prefClimate0(pref, onProgress) {
  if (REAL.climate[pref]) return REAL.climate[pref];
  try { const M = await prefClimateLive(pref, onProgress); try { const keep = M.map(r => [r.mois, r.pluie, r.temp, r.tmax, r.tmin, r.hum, r.qc ? 1 : 0, r.nrt ? 1 : 0].map(v => typeof v === 'number' && Number.isFinite(v) ? +v.toFixed(2) : v)); saveLS('clim_' + pref, { rows: keep, nCells: M.nCells, nOut: M.nOut, brk: M.brk, known: M.known }); } catch (e) { } return M; }
  catch (e) { const c = loadLS('clim_' + pref); if (!c) throw e; markStale('power', c.t);
    const M = c.d.rows.map(a => ({ mois: a[0], y: +a[0].slice(0, 4), m: +a[0].slice(5) - 1, pluie: a[1] ?? NaN, temp: a[2] ?? NaN, tmax: a[3] ?? NaN, tmin: a[4] ?? NaN, hum: a[5] ?? NaN, qc: !!a[6], nrt: !!a[7], complet: Number.isFinite(a[1]) }));
    M.nCells = c.d.nCells; M.nOut = c.d.nOut; M.brk = c.d.brk || []; M.known = c.d.known || []; addSPI(M); return REAL.climate[pref] = M; } }
async function prefClimateLive(pref, onProgress) {
  const cells = cellsFor(pref); if (!cells || !cells.length) throw new Error(L('aucune maille pour cette zone', 'no cell for this area')); let k = 0, done = 0; const got = new Array(cells.length);
  const work = async () => { while (k < cells.length) { const i = k++; try { got[i] = await cellData(cells[i][0], cells[i][1]); } catch (e) { got[i] = null; } done++; if (onProgress) onProgress(done, cells.length); } };
  await Promise.all([work(), work(), work(), work()]);
  if (got.every(g => !g)) throw new Error(LANG === 'fr' ? 'aucune maille disponible' : 'no grid cell available');
  const keys = [...new Set(got.filter(Boolean).flatMap(g => Object.keys(g)))].sort(), vars = ['pluie', 'temp', 'tmax', 'tmin', 'hum'];
  // moyenne pondérée par la surface, renormalisée sur les mailles disponibles
  let M = keys.map(kk => { const r = { mois: kk, y: +kk.slice(0, 4), m: +kk.slice(5) - 1 };
    vars.forEach(v => { let s = 0, w = 0; got.forEach((g, i) => { if (g && g[kk] && Number.isFinite(g[kk][v])) { s += cells[i][2] * g[kk][v]; w += cells[i][2]; } }); r[v] = w > 0.5 ? s / w : NaN; });
    r.nrt = got.some(g => g && g[kk] && g[kk].nrt); r.complet = Number.isFinite(r.pluie); return r; });
  // Contrôle qualité de la température
  // (2) ruptures propres à la Tmax : amplitude thermique annuelle anormale
  const knownY = (pref.startsWith('C:') || pref.startsWith('R:')) && !pref.startsWith('C:GIN') ? [] : TQC_YEARS, ys = [...new Set(M.map(r => r.y))], dtr = ys.map(y => { const a = M.filter(r => r.y === y && Number.isFinite(r.tmax) && Number.isFinite(r.tmin)); return a.length >= 11 && !knownY.includes(y) ? mean(a.map(r => r.tmax - r.tmin)) : NaN; });
  const dv = dtr.filter(Number.isFinite), dmed = quantile(dv, .5), dmad = 1.4826 * quantile(dv.map(v => Math.abs(v - dmed)), .5), brk = ys.filter((y, i) => Number.isFinite(dtr[i]) && Math.abs(dtr[i] - dmed) > Math.max(4 * dmad, 0.8));
  // (1) artefact connu de la Tmax 2001-2007 : appliqué d'office en Guinée (vérifié contre Berkeley Earth) ;
  // ailleurs, recherché statistiquement : amplitude thermique de ces années comparée aux autres années 1991-2020 (Mann-Whitney)
  let known = (pref.startsWith('C:') || pref.startsWith('R:')) && !pref.startsWith('C:GIN') ? [] : TQC_YEARS, knownWhy = known.length ? 'guinee' : '';
  if (!known.length) { const yd = ys.map((y, i) => [y, dtr[i]]).filter(([y, v]) => Number.isFinite(v) && y >= 1991 && y <= 2020), A = yd.filter(([y]) => TQC_YEARS.includes(y)).map(q => q[1]), Bv = yd.filter(([y]) => !TQC_YEARS.includes(y)).map(q => q[1]);
    if (A.length >= 4 && Bv.length >= 10) { const t = mannWhitney(A, Bv); M.knownTest = { p: t.p, diff: mean(A) - mean(Bv) }; if (t.p < 0.05 && Math.abs(mean(A) - mean(Bv)) > 0.3) { known = TQC_YEARS; knownWhy = 'test'; } } }
  let nOut = 0; M.forEach(r => { if (known.includes(r.y) || brk.includes(r.y)) { r.temp = NaN; r.tmax = NaN; r.qc = true; } });
  ['temp', 'tmax', 'tmin'].forEach(v => { for (let m = 0; m < 12; m++) { const a = M.filter(r => r.m === m && Number.isFinite(r[v])), med = quantile(a.map(r => r[v]), .5), mad = 1.4826 * quantile(a.map(r => Math.abs(r[v] - med)), .5);
    if (mad > 0) a.forEach(r => { if (Math.abs(r[v] - med) > 4 * mad) { r[v] = NaN; r.outT = true; nOut++; } }); } });
  M.nCells = cells.length; M.nOut = nOut; M.brk = brk; M.known = known; M.knownWhy = knownWhy; M.lastYear = Math.max(...M.filter(r => r.complet).map(r => r.y));
  addSPI(M); REAL.climate[pref] = M; return M;
}
// Indice de précipitation normalisé sur 12 mois (McKee et al., 1993) : loi gamma ajustée par mois calendaire sur 1991-2020 (estimateur de Thom, 1958)
function addSPI(M, scale = 12) {
  const acc = M.map((r, i) => { if (i < scale - 1) return NaN; let s = 0; for (let k = i - scale + 1; k <= i; k++) { if (!Number.isFinite(M[k].pluie) || M[k].nrt) return NaN; s += M[k].pluie; } return s; });
  const par = Array.from({ length: 12 }, (_, m) => { const v = acc.filter((a, i) => Number.isFinite(a) && M[i].m === m && M[i].y >= NORMALS[0] && M[i].y <= NORMALS[1]); if (v.length < 20) return null;
    const pos = v.filter(x => x > 0), q = 1 - pos.length / v.length, mu = mean(pos), A = Math.log(mu) - mean(pos.map(Math.log)), al = (1 + Math.sqrt(1 + 4 * A / 3)) / (4 * A); return { q, al, be: mu / al }; });
  M.forEach((r, i) => { const p = par[r.m]; if (!p || !Number.isFinite(acc[i])) { r.spi12 = NaN; return; } const H = Math.min(1 - 1e-6, Math.max(1e-6, p.q + (1 - p.q) * gammaP(p.al, acc[i] / p.be))); r.spi12 = normInv(H); });
}
const spiCat = s => !Number.isFinite(s) ? '–' : s >= 2 ? L('extrêmement humide', 'extremely wet') : s >= 1.5 ? L('très humide', 'very wet') : s >= 1 ? L('modérément humide', 'moderately wet') : s > -1 ? L('proche de la normale', 'near normal') : s > -1.5 ? L('modérément sec', 'moderately dry') : s > -2 ? L('très sec', 'very dry') : L('extrêmement sec', 'extremely dry');

async function dashClimate(pref) { const st = $('hClimSt'), out = $('hClimOut'), fr = LANG === 'fr';
  st.className = 'status'; st.textContent = fr ? 'Chargement des données NASA POWER…' : 'Loading NASA POWER data…'; out.innerHTML = '';
  try { const M = await prefClimate(pref, (d, n) => { st.textContent = (fr ? 'Chargement NASA POWER : maille ' : 'Loading NASA POWER: cell ') + d + ' / ' + n + '…'; });
    const comp = M.filter(r => r.complet), years = [...new Set(comp.map(r => r.y))].sort(), inN = r => r.y >= NORMALS[0] && r.y <= NORMALS[1];
    const norm12 = Array.from({ length: 12 }, (_, m) => ({ r: mean(comp.filter(r => r.m === m && inN(r)).map(r => r.pluie)), t: mean(comp.filter(r => r.m === m && inN(r) && Number.isFinite(r.temp)).map(r => r.temp)) }));
    const fullY = years.filter(y => comp.filter(r => r.y === y).length === 12), annR = fullY.map(y => comp.filter(r => r.y === y).reduce((s, r) => s + r.pluie, 0));
    const annT = fullY.map(y => { const a = comp.filter(r => r.y === y && Number.isFinite(r.temp)); return a.length >= 11 ? mean(a.map(r => r.temp)) : NaN; });
    const baseR = mean(annR.filter((_, i) => fullY[i] >= NORMALS[0] && fullY[i] <= NORMALS[1])), baseT = mean(annT.filter((v, i) => Number.isFinite(v) && fullY[i] >= NORMALS[0] && fullY[i] <= NORMALS[1]));
    const favS = fullY.map(y => comp.filter(r => r.y === y && r.pluie >= 80 && r.temp >= 22 && r.temp <= 32).length), favL = fullY.map(y => comp.filter(r => r.y === y && r.pluie >= 80 && r.temp >= 18 && r.temp <= 32).length);
    const tOK = fullY.map((y, i) => Number.isFinite(annT[i])), MKr = mannKendall(annR), MKt = mannKendall(annT.filter((_, i) => tOK[i])), yT = fullY.filter((_, i) => tOK[i]);
    const MKf = mannKendall(favL.filter((_, i) => tOK[i])), compH = comp.filter(r => !r.nrt), prov = comp.filter(r => r.nrt), last12 = compH.slice(-12), l12 = last12.reduce((s, r) => s + r.pluie, 0), l12n = last12.reduce((s, r) => s + norm12[r.m].r, 0), lastSpi = [...M].reverse().find(r => Number.isFinite(r.spi12));
    const dry = M.filter(r => r.y >= fullY[fullY.length - 1] - 9 && r.spi12 <= -1).length;
    REAL.climPref = placeName(pref);
    const CH = M.chirps;
    st.textContent = (fr ? `Source : NASA POWER (réanalyse MERRA-2), ${cellTxt(pref, M.nCells)} ; ${comp[0].mois} à ${comp[comp.length - 1].mois}. Normales : ${NORMALS.join('–')}.`
      : `Source: NASA POWER (MERRA-2 reanalysis), ${cellTxt(pref, M.nCells)}; ${comp[0].mois} to ${comp[comp.length - 1].mois}. Normals: ${NORMALS.join('–')}.`) + (CH ? (fr ? ` Pluie : CHIRPS du Climate Hazards Center (Funk et al., 2015), déposée par l'auteur, pour ${CH.nCh} mois${CH.nCorr ? ` ; pour les ${CH.nCorr} autres mois, NASA POWER corrigé mois par mois sur CHIRPS (mise à l'échelle linéaire)` : ''}.` : ` Rainfall: CHIRPS for ${CH.nCh} months${CH.nCorr ? `; NASA POWER bias-corrected to CHIRPS by monthly linear scaling for the other ${CH.nCorr} months` : ''}.`) : '');
    const pv = prov.reduce((s, r) => s + r.pluie, 0), pvn = prov.reduce((s, r) => s + norm12[r.m].r, 0);
    const provTxt = prov.length ? (fr ? `${prov.length > 1 ? `Mois récents (${prov[0].mois} à ${prov[prov.length - 1].mois})` : `Mois récent (${prov[0].mois})`}, estimation provisoire : ${fmt(pv)} mm, soit ${pv >= pvn ? '+' : ''}${fmt(100 * (pv / pvn - 1), 0)} % par rapport à la normale des mêmes mois. Ces mois proviennent des données quasi temps réel de NASA POWER, produites par un autre modèle que la série historique${(M.brk || []).includes(prov[0].y) ? ' (une rupture a d\'ailleurs été détectée cette année-là)' : ''} : ils sont à interpréter avec prudence et ne sont pas utilisés pour le SPI.` : `Recent months (${prov[0].mois} to ${prov[prov.length - 1].mois}), provisional estimate: ${fmt(pv)} mm, ${fmt(100 * (pv / pvn - 1), 0)}% versus normal. Near-real-time NASA POWER data from a different model: interpret with caution; not used for SPI.`) : '';
    const txt = fr ? [`Pluie des 12 derniers mois aux données homogènes (${last12[0].mois} à ${last12[11].mois}) : ${fmt(l12)} mm, soit ${l12 >= l12n ? '+' : ''}${fmt(100 * (l12 / l12n - 1), 0)} % par rapport à la normale ${NORMALS.join('–')} (${fmt(l12n)} mm).`, provTxt,
      lastSpi ? `Indice de précipitation normalisé sur 12 mois (SPI-12) en ${lastSpi.mois} : ${fmt(lastSpi.spi12, 2)}, soit la classe « ${spiCat(lastSpi.spi12)} » ; ${dry} mois de sécheresse au moins modérée (SPI-12 ≤ −1) au cours des dix dernières années.` : '',
      `Tendance de la pluie annuelle (${fullY[0]}–${fullY[fullY.length - 1]}) : pente de Sen ${fmt(MKr.sen, 1)} mm/an, Mann-Kendall ${pTxt(MKr.p)} (${sigTxt(MKr.p)}).`,
      `Tendance de la température moyenne annuelle (${yT.length} années retenues, ${yT[0]}–${yT[yT.length - 1]}) : ${MKt.sen >= 0 ? '+' : ''}${fmt(10 * MKt.sen, 2)} °C par décennie, ${pTxt(MKt.p)} (${sigTxt(MKt.p)}). ${qcTxt(M)}`,
      `Mois climatiquement favorables à la transmission (pluie ≥ 80 mm) : ${fmt(mean(favS), 1)} par an avec une température moyenne de 22 à 32 °C (pleine aptitude) et ${fmt(mean(favL), 1)} avec 18 à 32 °C (aptitude au moins partielle), d'après Craig et al. (1999).`].filter(Boolean)
      : [`Rainfall over the last 12 months of homogeneous data (${last12[0].mois} to ${last12[11].mois}): ${fmt(l12)} mm, ${fmt(100 * (l12 / l12n - 1), 0)}% versus the ${NORMALS.join('–')} normal (${fmt(l12n)} mm).`, provTxt,
      lastSpi ? `12-month standardised precipitation index (SPI-12) in ${lastSpi.mois}: ${fmt(lastSpi.spi12, 2)} (${spiCat(lastSpi.spi12)}); ${dry} months of at least moderate drought over the last ten years.` : '',
      `Annual rainfall trend: Sen slope ${fmt(MKr.sen, 1)} mm/yr, Mann-Kendall ${pTxt(MKr.p)}.`,
      `Mean annual temperature trend (${yT.length} years kept): ${fmt(10 * MKt.sen, 2)} °C per decade, ${pTxt(MKt.p)}. ${qcTxt(M)}`,
      `Climatically suitable months (rainfall ≥ 80 mm): ${fmt(mean(favS), 1)} per year at 22–32 °C (full suitability) and ${fmt(mean(favL), 1)} at 18–32 °C, after Craig et al. (1999).`].filter(Boolean);
    if (CH) txt.push(fr ? `Comparaison des deux sources de pluie sur ${CH.n} mois communs : corrélation ${fmt(CH.r, 2)}, écart moyen de NASA POWER par rapport à CHIRPS ${CH.bias >= 0 ? '+' : ''}${fmt(CH.bias, 0)} %, erreur quadratique moyenne ${fmt(CH.rmse)} mm. CHIRPS, qui intègre des pluviomètres, est utilisé en priorité${CH.nCorr ? ` ; les ${CH.nCorr} mois hors de la période couverte par CHIRPS (${CH.cmin} à ${CH.cmax}) utilisent NASA POWER multiplié, pour chaque mois de l'année, par le rapport moyen CHIRPS / NASA POWER de la période commune (de ${fmt(Math.min(...CH.k), 2)} à ${fmt(Math.max(...CH.k), 2)})` : ''}.` : `Comparison of the two rainfall sources over ${CH.n} common months: correlation ${fmt(CH.r, 2)}, mean difference of NASA POWER relative to CHIRPS ${CH.bias >= 0 ? '+' : ''}${fmt(CH.bias, 0)}%, root mean square error ${fmt(CH.rmse)} mm. CHIRPS, which includes rain gauges, is used preferentially.`);
    REAL.climTxt = txt; { const had = REAL.climNorm && REAL.climNorm.iso === CUR && REAL.climNorm.pref === placeName(pref); REAL.climNorm = { iso: CUR, pref: placeName(pref), r: norm12.map(n => n.r) }; if (!had && $('hDhsInd') && $('hDhsInd').onchange) $('hDhsInd').onchange(); } { const l3 = comp.filter(r => Number.isFinite(r.temp)).slice(-3); REAL.cardClim = { pref: placeName(pref), rain: l12, anom: 100 * (l12 / l12n - 1), spi: lastSpi ? lastSpi.spi12 : NaN, spiMois: lastSpi ? lastSpi.mois : '', t3: mean(l3.map(r => r.temp)), tAnom: mean(l3.map(r => r.temp - norm12[r.m].t)) }; updateCards(); }
    out.innerHTML = `<ul>${txt.map(x => '<li>' + x + '</li>').join('')}</ul>${qcTable(M)}
      <div class="two"><div><div class="chart sm"><canvas id="hRain"></canvas></div><p class="cap">${fr ? 'Pluie mensuelle des 36 derniers mois et normale 1991–2020 du mois.' : 'Monthly rainfall over the last 36 months and 1991–2020 monthly normal.'}</p></div>
      <div><div class="chart sm"><canvas id="hTemp"></canvas></div><p class="cap">${fr ? 'Températures mensuelles ; bande de 22 à 32 °C (pleine aptitude) et optimum de 25 °C (Mordecai et al., 2013).' : 'Monthly temperatures; 22–32 °C band (full suitability) and 25 °C optimum (Mordecai et al., 2013).'}</p></div></div>
      <div class="two"><div><div class="chart sm"><canvas id="hAnom"></canvas></div><p class="cap">${fr ? `Anomalies annuelles par rapport à ${NORMALS.join('–')} : pluie (barres, %) et température moyenne (ligne, °C) ; les années écartées par le contrôle qualité sont absentes de la courbe de température.` : 'Annual anomalies: rainfall (bars, %) and mean temperature (line, °C); quality-flagged years are left out of the temperature line.'}</p></div>
      <div><div class="chart sm"><canvas id="hSpi"></canvas></div><p class="cap">${fr ? 'SPI-12 mensuel : valeurs positives plus humides, négatives plus sèches que la normale ; ±1, ±1,5 et ±2 délimitent les classes de McKee et al. (1993).' : 'Monthly SPI-12: positive wetter, negative drier than normal; ±1, ±1.5, ±2 mark McKee et al. (1993) classes.'}</p></div></div>
      <div class="two"><div><div class="chart sm"><canvas id="hFav"></canvas></div><p class="cap">${fr ? 'Mois climatiquement favorables à la transmission par année, selon les deux seuils de température de Craig et al. (1999).' : 'Climatically suitable months per year under both temperature thresholds of Craig et al. (1999).'}</p></div><div></div></div>
      <h3>${fr ? 'Pluie mensuelle (mm), année par mois' : 'Monthly rainfall (mm), year by month'}</h3><canvas id="hHeat"></canvas>
      <div class="row noprint" style="margin-top:8px"><button class="b" id="hClimCsv">${fr ? 'Télécharger les données (CSV)' : 'Download the data (CSV)'}</button><button class="b" id="hClimUse">${fr ? 'Utiliser ce climat dans le module District' : 'Use this climate in the District module'}</button></div>`;
    const L36 = comp.slice(-36), P = placeName(pref);
    mkChart('hRain', { type: 'bar', data: { labels: L36.map(r => r.mois), datasets: [{ label: fr ? 'Pluie (mm)' : 'Rainfall (mm)', data: L36.map(r => r.pluie), backgroundColor: COL.main }, { type: 'line', label: fr ? 'Normale 1991–2020' : '1991–2020 normal', data: L36.map(r => norm12[r.m].r), borderColor: COL.sec, borderDash: [5, 3], pointRadius: 0 }] }, options: baseOpts('mm') }, { caption: (fr ? 'Pluie mensuelle et normale, ' : 'Monthly rainfall and normal, ') + P });
    mkChart('hTemp', { type: 'line', data: { labels: L36.map(r => r.mois), datasets: [{ label: '32 °C', data: L36.map(() => 32), borderColor: 'rgba(46,107,63,.5)', borderWidth: 1, pointRadius: 0, fill: '+1', backgroundColor: 'rgba(46,107,63,.08)' }, { label: '22 °C', data: L36.map(() => 22), borderColor: 'rgba(46,107,63,.5)', borderWidth: 1, pointRadius: 0 },
      { label: 'Optimum 25 °C', data: L36.map(() => 25), borderColor: COL.ok, borderDash: [4, 4], borderWidth: 1, pointRadius: 0 }, { label: fr ? 'Moyenne' : 'Mean', data: L36.map(r => r.temp), borderColor: COL.bad, borderWidth: 2, pointRadius: 0 }, { label: fr ? 'Minimale' : 'Minimum', data: L36.map(r => r.tmin), borderColor: COL.grey, borderWidth: 1, pointRadius: 0 }, { label: fr ? 'Maximale' : 'Maximum', data: L36.map(r => r.tmax), borderColor: COL.grey, borderWidth: 1, borderDash: [2, 2], pointRadius: 0 }] },
      options: Object.assign(baseOpts('°C'), { scales: { y: { beginAtZero: false } } }) }, { caption: (fr ? 'Températures mensuelles et zone favorable, ' : 'Monthly temperatures and suitable band, ') + P });
    mkChart('hAnom', { type: 'bar', data: { labels: fullY, datasets: [{ label: fr ? 'Pluie (% de la normale)' : 'Rainfall (% of normal)', data: annR.map(v => 100 * (v / baseR - 1)), backgroundColor: annR.map(v => v >= baseR ? COL.main : COL.sec), yAxisID: 'y' }, { type: 'line', label: fr ? 'Température (°C)' : 'Temperature (°C)', data: annT.map((v, i) => tOK[i] ? v - baseT : null), borderColor: COL.bad, borderWidth: 2, spanGaps: false, yAxisID: 'y1' }] },
      options: Object.assign(baseOpts(), { scales: { y: { title: { display: true, text: '%' } }, y1: { position: 'right', grid: { drawOnChartArea: false }, title: { display: true, text: '°C' } } } }) }, { caption: (fr ? 'Anomalies climatiques annuelles, ' : 'Annual climate anomalies, ') + P });
    const S = M.filter(r => Number.isFinite(r.spi12) && r.y >= fullY[fullY.length - 1] - 19);
    mkChart('hSpi', { type: 'bar', data: { labels: S.map(r => r.mois), datasets: [{ label: 'SPI-12', data: S.map(r => r.spi12), backgroundColor: S.map(r => r.spi12 >= 0 ? COL.main : COL.sec), barPercentage: 1, categoryPercentage: 1 }].concat([-2, -1.5, -1, 1, 1.5, 2].map(v => ({ type: 'line', label: '', data: S.map(() => v), borderColor: 'rgba(0,0,0,.25)', borderWidth: 1, borderDash: [3, 3], pointRadius: 0 }))) },
      options: Object.assign(baseOpts('SPI-12'), { plugins: { legend: { labels: { filter: it => it.text !== '', boxWidth: 14 } } }, scales: { y: { min: -3, max: 3 }, x: { ticks: { maxTicksLimit: 10 } } } }) }, { caption: 'SPI-12, ' + P });
    mkChart('hFav', { type: 'bar', data: { labels: fullY, datasets: [{ label: '18–32 °C', data: favL, backgroundColor: 'rgba(46,107,63,.35)' }, { label: '22–32 °C', data: favS, backgroundColor: COL.ok }] }, options: Object.assign(baseOpts(fr ? 'Mois' : 'Months'), { scales: { y: { min: 0, max: 12 } } }) }, { caption: (fr ? 'Mois climatiquement favorables, ' : 'Suitable months, ') + P });
    const hv = years.map(y => Array.from({ length: 12 }, (_, m) => { const r = comp.find(q => q.y === y && q.m === m); return r ? r.pluie : NaN; }));
    mkCanvasFig('hHeat', heatDraw(years, hv, { unit: 'mm', dec: 0 }), 760, 40 + years.length * 16, { caption: (fr ? 'Pluie mensuelle par année et par mois, ' : 'Monthly rainfall by year and month, ') + P });
    const f = (v, d) => Number.isFinite(v) ? v.toFixed(d).replace('.', ',') : '';
    $('hClimCsv').onclick = () => download('climat_' + norm(pref) + '_nasa_power.csv', 'mois;pluie;temp;tmin;tmax;humidite;spi12;temp_exclue_qc\n' + comp.map(r => [r.mois, f(r.pluie, 1), f(r.temp, 2), f(r.tmin, 2), f(r.tmax, 2), f(r.hum, 1), f(r.spi12, 2), r.qc ? 1 : 0].join(';')).join('\n'));
    $('hClimUse').onclick = () => { CLIMATE_FOR_D = { pref, M: comp }; document.querySelector('#tabs button[data-v=vDistrict]').click(); $('dName').value = P; $('dStatus').className = 'status'; $('dStatus').textContent = fr ? `Climat réel de ${P} chargé : il remplira les colonnes pluie et temp manquantes de vos données.` : `Real climate for ${P} loaded: it will fill the missing rainfall and temperature columns of your data.`; };
  } catch (e) { st.className = 'status err'; st.textContent = (fr ? 'Climat indisponible : ' : 'Climate unavailable: ') + e.message; }
}
async function paysClimate() { const st = $('pClimSt'), fr = LANG === 'fr', P = PREF_C(), res = []; st.className = 'status';
  for (const p of P) { st.textContent = (fr ? 'Climat réel : préfecture ' : 'Real climate: prefecture ') + (res.length + 1) + ' / ' + P.length + ' (' + PNAME(p.n) + ')…';
    try { const M = (await prefClimate(p.n)).filter(r => r.complet), l12 = M.filter(r => !r.nrt).slice(-12), nr = Array.from({ length: 12 }, (_, m) => mean(M.filter(r => r.m === m && r.y >= NORMALS[0] && r.y <= NORMALS[1]).map(r => r.pluie)));
      const rain = l12.reduce((s, r) => s + r.pluie, 0), rn = l12.reduce((s, r) => s + nr[r.m], 0), lt = l12.filter(r => Number.isFinite(r.temp)), sp = [...M].reverse().find(r => Number.isFinite(r.spi12));
      res.push({ n: p.n, rain, anom: 100 * (rain / rn - 1), temp: lt.length ? mean(lt.map(r => r.temp)) : NaN, spi: sp ? sp.spi12 : NaN, from: l12[0].mois, to: l12[11].mois }); } catch (e) { res.push({ n: p.n, rain: NaN, anom: NaN, temp: NaN, spi: NaN }); } }
  const ok = res.filter(r => Number.isFinite(r.rain)); if (!ok.length) { st.className = 'status err'; st.textContent = fr ? 'Climat indisponible.' : 'Climate unavailable.'; return; }
  const by = {}; res.forEach(r => by[r.n] = r);
  st.textContent = (fr ? `NASA POWER, mailles pondérées par la surface : 12 derniers mois aux données homogènes (${ok[0].from} – ${ok[0].to}), ${ok.length} préfectures ; les mois récents en données quasi temps réel sont exclus.` : `NASA POWER, area-weighted cells: last 12 complete months (${ok[0].from} – ${ok[0].to}), ${ok.length} prefectures.`);
  $('pClimOut').innerHTML = `<div class="two"><div><h3>${fr ? 'Pluie cumulée (mm)' : 'Total rainfall (mm)'}</h3><div id="pRainMap">${svgMap(GEO_GIN, f => (by[f.n] || {}).rain, f => PNAME(f.n), { dec: 0 })}</div></div><div><h3>${fr ? 'Écart à la normale 1991–2020 (%)' : 'Departure from 1991–2020 normal (%)'}</h3><div id="pAnomMap">${svgMap(GEO_GIN, f => (by[f.n] || {}).anom, f => PNAME(f.n), { dec: 0 })}</div></div></div>
    <div class="two"><div><h3>${fr ? 'Température moyenne (°C)' : 'Mean temperature (°C)'}</h3><div id="pTempMap">${svgMap(GEO_GIN, f => (by[f.n] || {}).temp, f => PNAME(f.n), { dec: 1 })}</div></div><div><h3>SPI-12</h3><div id="pSpiMap">${svgMap(GEO_GIN, f => (by[f.n] || {}).spi, f => PNAME(f.n), { dec: 2 })}</div></div></div>
    <div class="row noprint"><button class="b" id="pClimCsv">${fr ? 'Télécharger (CSV)' : 'Download (CSV)'}</button></div>`;
  ['pRainMap', 'pAnomMap', 'pTempMap', 'pSpiMap'].forEach(i => { const s = $(i).querySelector('svg'); s.id = i + 'Svg'; regSvgFig(i + 'Svg', () => $(i + 'Svg'), { caption: i }); });
  $('pClimCsv').onclick = () => download('climat_prefectures_nasa_power.csv', 'prefecture;debut;fin;pluie_12mois_mm;ecart_normale_pct;temperature_moyenne;spi12\n' + res.map(r => [PNAME(r.n), r.from || '', r.to || '', Number.isFinite(r.rain) ? r.rain.toFixed(0) : '', Number.isFinite(r.anom) ? r.anom.toFixed(1).replace('.', ',') : '', Number.isFinite(r.temp) ? r.temp.toFixed(2).replace('.', ',') : '', Number.isFinite(r.spi) ? r.spi.toFixed(2).replace('.', ',') : ''].join(';')).join('\n')); }


function qcTxt(M) { const fr = LANG === 'fr', parts = [];
  if (M.known && M.known.length) parts.push(M.knownWhy === 'test' ? (fr ? `les années ${M.known.join(', ')} sont exclues : leur amplitude thermique diffère significativement de celle des autres années (écart ${fmt(M.knownTest.diff, 2)} °C, Mann-Whitney ${pTxt(M.knownTest.p)}), signe de l'artefact de la température maximale de NASA POWER sur cette période` : `years ${M.known.join(', ')} are excluded: their diurnal temperature range differs significantly from the other years (difference ${fmt(M.knownTest.diff, 2)} °C, Mann-Whitney ${pTxt(M.knownTest.p)}), a sign of the NASA POWER maximum-temperature artefact over this period`)
      : (fr ? `les années ${M.known.join(', ')} sont exclues : la température maximale de NASA POWER y présente un artefact à l'échelle de la Guinée (écart avec la série homogénéisée de Berkeley Earth, rapporté par Diouf, 2026)` : `years ${M.known.join(', ')} are excluded: NASA POWER maximum temperature shows a country-wide artefact for Guinea in these years (departure from the homogenised Berkeley Earth series, reported by Diouf, 2026)`));
  else if (M.knownTest) parts.push(fr ? `l'artefact de 2001–2007 a été recherché et n'est pas détecté pour cette zone (Mann-Whitney ${pTxt(M.knownTest.p)})` : `the 2001–2007 artefact was tested and not detected (Mann-Whitney ${pTxt(M.knownTest.p)})`);
  if (M.brk && M.brk.length) parts.push(fr ? `l'outil a détecté une rupture de l'amplitude thermique en ${M.brk.join(', ')}, ${M.brk.length > 1 ? 'années également exclues' : 'année également exclue'}` : `the tool detected a break in the diurnal temperature range in ${M.brk.join(', ')}, ${M.brk.length > 1 ? 'years' : 'year'} also excluded`);
  if (M.nOut) parts.push(fr ? `${M.nOut} valeurs mensuelles aberrantes ont été retirées` : `${M.nOut} outlying monthly values were removed`);
  return parts.length ? (fr ? 'Contrôle qualité : ' : 'Quality control: ') + parts.join(' ; ') + '.' : (fr ? 'Aucune valeur écartée par le contrôle qualité.' : 'No value removed by quality control.'); }
