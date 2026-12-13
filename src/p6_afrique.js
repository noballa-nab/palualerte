/* ===================== NIVEAU 3 : AFRIQUE ===================== */
// code ISO2 de la carte -> [ISO3, nom français, nom anglais]
const AFR = { DZ: ['DZA', 'Algérie', 'Algeria'], AO: ['AGO', 'Angola', 'Angola'], BJ: ['BEN', 'Bénin', 'Benin'], BW: ['BWA', 'Botswana', 'Botswana'], BF: ['BFA', 'Burkina Faso', 'Burkina Faso'],
  BI: ['BDI', 'Burundi', 'Burundi'], CM: ['CMR', 'Cameroun', 'Cameroon'], CF: ['CAF', 'République centrafricaine', 'Central African Republic'], TD: ['TCD', 'Tchad', 'Chad'], CG: ['COG', 'Congo', 'Congo'],
  CD: ['COD', 'République démocratique du Congo', 'Democratic Republic of the Congo'], CI: ['CIV', "Côte d'Ivoire", "Côte d'Ivoire"], DJ: ['DJI', 'Djibouti', 'Djibouti'], EG: ['EGY', 'Égypte', 'Egypt'],
  GQ: ['GNQ', 'Guinée équatoriale', 'Equatorial Guinea'], ER: ['ERI', 'Érythrée', 'Eritrea'], SZ: ['SWZ', 'Eswatini', 'Eswatini'], ET: ['ETH', 'Éthiopie', 'Ethiopia'], GA: ['GAB', 'Gabon', 'Gabon'],
  GM: ['GMB', 'Gambie', 'Gambia'], GH: ['GHA', 'Ghana', 'Ghana'], GN: ['GIN', 'Guinée', 'Guinea'], GW: ['GNB', 'Guinée-Bissau', 'Guinea-Bissau'], KE: ['KEN', 'Kenya', 'Kenya'], LS: ['LSO', 'Lesotho', 'Lesotho'],
  LR: ['LBR', 'Libéria', 'Liberia'], LY: ['LBY', 'Libye', 'Libya'], MG: ['MDG', 'Madagascar', 'Madagascar'], MW: ['MWI', 'Malawi', 'Malawi'], ML: ['MLI', 'Mali', 'Mali'], MR: ['MRT', 'Mauritanie', 'Mauritania'],
  MA: ['MAR', 'Maroc', 'Morocco'], MZ: ['MOZ', 'Mozambique', 'Mozambique'], NA: ['NAM', 'Namibie', 'Namibia'], NE: ['NER', 'Niger', 'Niger'], NG: ['NGA', 'Nigéria', 'Nigeria'], RW: ['RWA', 'Rwanda', 'Rwanda'],
  SN: ['SEN', 'Sénégal', 'Senegal'], SL: ['SLE', 'Sierra Leone', 'Sierra Leone'], SO: ['SOM', 'Somalie', 'Somalia'], ZA: ['ZAF', 'Afrique du Sud', 'South Africa'], SS: ['SSD', 'Soudan du Sud', 'South Sudan'],
  SD: ['SDN', 'Soudan', 'Sudan'], TZ: ['TZA', 'Tanzanie', 'Tanzania'], TG: ['TGO', 'Togo', 'Togo'], TN: ['TUN', 'Tunisie', 'Tunisia'], UG: ['UGA', 'Ouganda', 'Uganda'], ZM: ['ZMB', 'Zambie', 'Zambia'],
  ZW: ['ZWE', 'Zimbabwe', 'Zimbabwe'], EH: ['ESH', 'Sahara occidental', 'Western Sahara'] };
const AFR_EXTRA = { CPV: ['Cabo Verde', 'Cabo Verde'], COM: ['Comores', 'Comoros'], MUS: ['Maurice', 'Mauritius'], STP: ['Sao Tomé-et-Principe', 'Sao Tome and Principe'], SYC: ['Seychelles', 'Seychelles'] };
const iso3Name = iso3 => { const e = Object.values(AFR).find(v => v[0] === iso3); if (e) return LANG === 'fr' ? e[1] : e[2]; const x = AFR_EXTRA[iso3]; return x ? (LANG === 'fr' ? x[0] : x[1]) : iso3; };
const featIso3 = f => f.iso && AFR[f.iso] ? AFR[f.iso][0] : (f.n === 'Somaliland' ? 'SOM' : null); // le Somaliland est rattaché à la Somalie, comme dans les données de l'OMS
let AF = null;
const IND_A = [['cas_estimes', 'iCas', 0], ['deces_estimes', 'iDec', 0], ['incidence_1000', 'iInc', 1], ['mortalite_100000', 'iMort', 1]];
function analyseAfrique() {
  const st = $('aStatus'); st.className = 'status';
  try {
    const { head, rows } = readTable($('aCsv').value), ci = findCol(head, ['iso3', 'iso', 'code', 'pays', 'country']), cy = findCol(head, ['annee', 'year', 'an', 'timedim']);
    if (ci < 0) throw new Error(t('errCols') + 'iso3'); if (cy < 0) throw new Error(t('errCols') + 'annee');
    const syn = { cas_estimes: /^(casestimes|cases|estimatedcases|malariacases)/, deces_estimes: /^(decesestimes|deaths|estimateddeaths|malariadeaths)/, incidence_1000: /incidence/, mortalite_100000: /mortalit|deathrate/ };
    const cols = IND_A.map(([k]) => { const e = findCol(head, [k, k.replace('_', '')]); return e >= 0 ? e : head.findIndex((h, j) => j !== ci && j !== cy && syn[k].test(h)); }); if (cols.every(c => c < 0)) throw new Error(t('errCols') + IND_A.map(i => i[0]).join(' / '));
    const recs = rows.map(r => { const o = { iso3: (r[ci] || '').toUpperCase(), y: parseInt(r[cy]) }; IND_A.forEach(([k], j) => o[k] = cols[j] >= 0 ? numv(r[cols[j]]) : NaN); return o; }).filter(o => o.iso3 && Number.isFinite(o.y) && (Object.values(AFR).some(v => v[0] === o.iso3) || AFR_EXTRA[o.iso3]));
    const years = [...new Set(recs.map(o => o.y))].sort(), avail = IND_A.filter(([k]) => recs.some(o => Number.isFinite(o[k])));
    AF = { recs, years, avail };
    st.textContent = (LANG === 'fr' ? `${new Set(recs.map(o => o.iso3)).size} pays, années ${years[0]} à ${years[years.length - 1]}.` : `${new Set(recs.map(o => o.iso3)).size} countries, years ${years[0]} to ${years[years.length - 1]}.`);
    renderAfrique();
  } catch (e) { st.className = 'status err'; st.textContent = e.message; $('aOut').innerHTML = ''; }
}
function renderAfrique() {
  if (!AF) return; const yr = +($('aYearSel') ? $('aYearSel').value : 0) || AF.years[AF.years.length - 1];
  const ind = ($('aIndSel') && $('aIndSel').value) || (AF.avail.find(a => a[0] === 'incidence_1000') || AF.avail[0])[0], meta = IND_A.find(a => a[0] === ind);
  const R = AF.recs.filter(o => o.y === yr), by = {}; R.forEach(o => by[o.iso3] = o);
  const countries = [...new Set(AF.recs.map(o => o.iso3))].sort((a, b) => iso3Name(a).localeCompare(iso3Name(b)));
  const outMap = [...new Set(R.map(o => o.iso3))].filter(i => !GEO_AFR.some(f => featIso3(f) === i));
  let h = `<section><h2>${t('aMap')} ${yr} : ${t(meta[1])}</h2><div class="row noprint">
    <label>${t('aYear')} <select id="aYearSel">${AF.years.map(y => `<option${y === yr ? ' selected' : ''}>${y}</option>`).join('')}</select></label>
    <label>${t('aInd')} <select id="aIndSel">${AF.avail.map(([k, l]) => `<option value="${k}"${k === ind ? ' selected' : ''}>${t(l)}</option>`).join('')}</select></label></div>
    ${svgMap(GEO_AFR, f => { const i = featIso3(f); return i && by[i] ? by[i][ind] : NaN; }, f => { const i = featIso3(f); return i ? iso3Name(i) : f.n; }, { dec: meta[2], title: t('aMap'),
      source: (LANG === 'fr' ? 'Fond de carte : Natural Earth (domaine public), via le paquet R spData. Classes : quintiles. Les frontières figurées n\'impliquent aucune prise de position.' : 'Base map: Natural Earth (public domain), via the R package spData. Classes: quintiles. Boundaries shown imply no position.') })}
    ${outMap.length ? `<p class="cap">${LANG === 'fr' ? 'Pays présents dans les données mais trop petits pour la carte' : 'Countries in the data but too small for the map'} : ${outMap.map(iso3Name).join(', ')}.</p>` : ''}</section>`;
  h += `<section><h2>${t('aRank')} (${yr})</h2><div class="chart tall"><canvas id="cARank"></canvas></div></section>`;
  const hasIM = AF.avail.some(a => a[0] === 'incidence_1000') && AF.avail.some(a => a[0] === 'mortalite_100000');
  h += `<div class="two">${hasIM ? `<section><h2>${t('aScatter')} (${yr})</h2><div class="chart sm"><canvas id="cAScat"></canvas></div><p class="cap">${LANG === 'fr' ? 'Un rapport mortalité/incidence élevé peut traduire un accès tardif aux soins ou une faible qualité de la prise en charge, mais aussi des différences de méthode d\'estimation.' : 'A high mortality-to-incidence ratio may reflect late access to care or poor case management, but also differences in estimation methods.'}</p></section>` : ''}
    <section><h2>${t('aTrend')}</h2><div class="row noprint"><label>${t('aCountry')} <select id="aCtySel">${countries.map(c => `<option value="${c}"${c === 'GIN' ? ' selected' : ''}>${iso3Name(c)}</option>`).join('')}</select></label></div><div class="chart sm"><canvas id="cATrend"></canvas></div></section></div>`;
  $('aOut').innerHTML = h; $('aYearSel').onchange = renderAfrique; $('aIndSel').onchange = renderAfrique;
  const top = R.filter(o => Number.isFinite(o[ind])).sort((a, b) => b[ind] - a[ind]).slice(0, 15);
  mkChart('cARank', { type: 'bar', data: { labels: top.map(o => iso3Name(o.iso3)), datasets: [{ label: t(meta[1]), data: top.map(o => o[ind]), backgroundColor: top.map(o => o.iso3 === 'GIN' ? COL.sec : COL.main) }] },
    options: Object.assign(baseOpts(), { indexAxis: 'y', plugins: { legend: { display: false } }, scales: { x: { beginAtZero: true, title: { display: true, text: t(meta[1]) } }, y: { ticks: { autoSkip: false, font: { size: 11 } } } } }) });
  if (hasIM) mkChart('cAScat', { type: 'scatter', data: { datasets: [{ label: t('aCountry'), data: R.filter(o => Number.isFinite(o.incidence_1000) && Number.isFinite(o.mortalite_100000)).map(o => ({ x: o.incidence_1000, y: o.mortalite_100000, c: iso3Name(o.iso3) })), backgroundColor: COL.main, pointRadius: 4 }] },
    options: { responsive: true, maintainAspectRatio: false, animation: false, plugins: { legend: { display: false }, tooltip: { callbacks: { label: c => `${c.raw.c} : ${fmt(c.raw.x, 1)} ; ${fmt(c.raw.y, 1)}` } } },
      scales: { x: { beginAtZero: true, title: { display: true, text: t('iInc') } }, y: { beginAtZero: true, title: { display: true, text: t('iMort') } } } } });
  const tr = () => { const c = $('aCtySel').value, S = AF.recs.filter(o => o.iso3 === c).sort((a, b) => a.y - b.y);
    mkChart('cATrend', { type: 'line', data: { labels: S.map(o => o.y), datasets: [{ label: iso3Name(c) + ' : ' + t(meta[1]), data: S.map(o => o[ind]), borderColor: COL.main, borderWidth: 2 }] }, options: baseOpts(t(meta[1])) }); };
  $('aCtySel').onchange = tr; tr();
}
function demoAfrique() { // valeurs fictives : ordre de grandeur plausible mais aucun lien avec les estimations publiées
  const r = rngSeed(5), out = ['iso3;annee;cas_estimes;deces_estimes;incidence_1000;mortalite_100000'], low = ['DZA', 'EGY', 'LBY', 'TUN', 'MAR', 'ESH', 'LSO', 'ZAF', 'SWZ', 'BWA', 'NAM', 'DJI', 'ERI'];
  Object.values(AFR).forEach(([iso]) => { const base = low.includes(iso) ? 3 * r() : 80 + 300 * r(), pop = Math.round((2 + 60 * r()) * 1e6);
    for (let y = 2015; y <= 2023; y++) { const inc = base * Math.exp(0.07 * randn(r)), cas = Math.round(pop * inc / 1000), mort = inc * (0.15 + 0.2 * r()); out.push([iso, y, cas, Math.round(pop * mort / 1e5), inc.toFixed(1), mort.toFixed(1)].join(';')); } });
  return out.join('\n');
}
const tplAfrique = () => 'iso3;annee;cas_estimes;deces_estimes;incidence_1000;mortalite_100000\nGIN;2023;;;;\nSEN;2023;;;;';

/* ===================== RÉSULTATS DES ANALYSES R ===================== */
const isNum = c => /^\s*-?\d+([.,]\d+)?([eE]-?\d+)?\s*$/.test(String(c));
const lead = c => numv(String(c).split(/\s|\(/)[0]); // premier nombre d'une cellule « 59.9 (57.8-61.9) »
function showR(files) {
  const out = $('rOut'); out.innerHTML = ''; let k = 0;
  [...files].forEach(file => { const rd = new FileReader(); rd.onload = () => {
    try { const { head, rows } = readTable(rd.result), raw = rd.result.replace(/\r/g, '').split('\n')[0].split(/[;\t]|,(?=")/).map(s => s.replace(/^"|"$/g, ''));
      const id = 'rc' + (k++);
      let h = `<section><h2>${file.name} <span class="level-tag">${LANG === 'fr' ? 'calcul R' : 'R computation'}</span></h2><div class="tw"><table><thead><tr>${raw.map(c => '<th>' + c + '</th>').join('')}</tr></thead><tbody>
        ${rows.slice(0, 60).map(r => '<tr>' + r.map(c => '<td>' + (isNum(c) ? (Number.isInteger(numv(c)) ? fmt(numv(c), 0) : fmt(numv(c), Math.abs(numv(c)) < 10 ? 3 : 1)) : c) + '</td>').join('') + '</tr>').join('')}</tbody></table></div>
        ${rows.length > 60 ? `<p class="cap">${rows.length} ${LANG === 'fr' ? 'lignes ; 60 premières affichées' : 'rows; first 60 shown'}.</p>` : ''}`;
      // graphiques reconnus d'après les noms de colonnes ; sinon tableau seul
      const col = re => head.findIndex(x => re.test(x)), cRR = col(/^(rr|irr|ratio)$/), cLo = col(/^25$|^25.*|^ic.*inf|^inf$|^lo/), cHi = col(/^975$|^975.*|^ic.*sup|^sup$|^hi/),
        cSe = col(/^se$/), cSp = col(/^sp$/), cV = col(/^vpp$|^ppv$/), cM = col(/^mase$/), cMod = col(/^modele$|^model$/), cH = col(/^h$|^horizon$/);
      let cfg = null;
      if (cRR >= 0 && cLo >= 0 && cHi >= 0) {
        const lb = rows.map(r => r[0]);
        cfg = { type: 'bar', data: { labels: lb, datasets: [{ label: 'IC 95 %', data: rows.map(r => [numv(r[cLo]), numv(r[cHi])]), backgroundColor: COL.light, borderColor: COL.main, borderWidth: 1, barPercentage: .35 },
          { type: 'line', label: 'RR', data: rows.map(r => numv(r[cRR])), showLine: false, pointRadius: 5, backgroundColor: COL.main, borderColor: COL.main }] },
          options: Object.assign(baseOpts(), { indexAxis: 'y', scales: { x: { type: 'logarithmic', title: { display: true, text: LANG === 'fr' ? 'Rapport de taux (échelle log)' : 'Rate ratio (log scale)' } } } }) };
      } else if (cSe >= 0 && cSp >= 0) {
        const cs = [cSe, cSp, cV].filter(c => c >= 0), cl = [COL.main, COL.sec, COL.grey];
        cfg = { type: 'bar', data: { labels: rows.map(r => r[0]), datasets: cs.map((c, q) => ({ label: raw[c], data: rows.map(r => lead(r[c])), backgroundColor: cl[q] })) },
          options: Object.assign(baseOpts('%'), { scales: { y: { min: 0, max: 100 } } }) };
      } else if (cM >= 0 && cMod >= 0 && cH >= 0) {
        const mods = [...new Set(rows.map(r => r[cMod]))], hs = [...new Set(rows.map(r => r[cH]))], cl = [COL.main, COL.sec, COL.grey];
        cfg = { type: 'bar', data: { labels: mods, datasets: hs.map((hh, q) => ({ label: 'h = ' + hh, data: mods.map(m => { const r = rows.find(x => x[cMod] === m && x[cH] === hh); return r ? numv(r[cM]) : null; }), backgroundColor: cl[q % 3] })) },
          options: baseOpts('MASE') };
      }
      if (cfg) h += `<div class="chart sm"><canvas id="${id}"></canvas></div>`;
      out.insertAdjacentHTML('beforeend', h + '</section>'); if (cfg) mkChart(id, cfg);
    } catch (e) { out.insertAdjacentHTML('beforeend', `<section><h2>${file.name}</h2><p class="status err">${e.message}</p></section>`); }
    $('rStatus').textContent = k + ' ' + t('rShown'); }; rd.readAsText(file, 'utf-8'); });
}
