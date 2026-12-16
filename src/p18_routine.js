/* ---------- PaluAlerte 4.4 : surveillance de routine 2024 de la Guinée (Annuaire des statistiques sanitaires 2024, MSHP) ----------
   Tableau 26 (indicateurs du paludisme par district sanitaire, source DHIS2 2024) et tableau 5 (population 2024).
   Données publiques et agrégées. Les cas et les tests sont reconstitués à partir des taux et de la population :
   cas confirmés = incidence × population / 1000 ; personnes testées = cas confirmés / positivité. */
// [district, % suspects testés, positivité %, % confirmés traités, incidence ‰, létalité %, mortalité proportionnelle %, population 2024]
const R24 = [
 ['DCS Dixinn', 100, 30.8, 99.5, 105.0, 0.35, 3.2, 180826], ['DCS Kaloum', 99.9, 45.4, 99.3, 364.2, 0.27, 9.8, 83190], ['DCS Matam', 100, 27.0, 99.8, 44.5, 0.02, 2.4, 190810],
 ['DCS Matoto', 100, 26.6, 101.1, 59.3, 0.00, 0.0, 886965], ['DCS Ratoma', 99.6, 32.8, 97.8, 73.7, 0.01, 3.5, 868982], ['DSV Conakry', 99.9, 31.6, 99.3, 78.9, 0.09, 4.7, 2210773],
 ['DPS Boffa', 100, 65.6, 99.9, 345.8, 0.03, 5.2, 282980], ['DPS Boké', 98.6, 55.3, 99.9, 289.4, 0.06, 11.7, 599054], ['DPS Fria', 99.9, 50.1, 98.1, 354.1, 0.04, 8.9, 128757],
 ['DPS Gaoual', 99.6, 53.4, 98.8, 167.5, 0.01, 3.7, 257842], ['DPS Koundara', 99.8, 57.9, 98.9, 340, 0.04, 7.0, 172986], ['IRS Boké', 99.3, 56.9, 99.5, 290.5, 0.04, 8.4, 1441619],
 ['DPS Dabola', 100, 55.3, 101.9, 287.9, 0.05, 9.2, 241257], ['DPS Dinguiraye', 99.4, 60.4, 101.1, 209.3, 0.14, 24.9, 261591], ['DPS Faranah', 99.9, 54.5, 102.5, 180.4, 0.04, 10.4, 373141],
 ['DPS Kissidougou', 99.7, 65.2, 99.1, 236.7, 0.02, 4.6, 377288], ['IRS Faranah', 99.8, 58.9, 101, 224.1, 0.06, 11.3, 1253277],
 ['DPS Kankan', 98.1, 63.3, 97.4, 126.3, 0.13, 8.2, 628094], ['DPS Kouroussa', 98.2, 68.8, 93.4, 249.6, 0.02, 12.5, 357499], ['DPS Kérouané', 99.5, 59.4, 99.9, 233.7, 0.07, 29.4, 276433],
 ['DPS Mandiana', 100, 70.6, 97.4, 254.9, 0.05, 21.5, 447463], ['DPS Siguiri', 99.8, 37.9, 77.1, 130.1, 0.03, 10.9, 902467], ['IRS Kankan', 99.3, 55.6, 91.8, 177.9, 0.05, 12.2, 2611956],
 ['DPS Coyah', 99.7, 49.4, 98.5, 159.4, 0.1, 15.7, 350905], ['DPS Dubréka', 100, 51.3, 98.6, 236.6, 0.05, 23.1, 439456], ['DPS Forécariah', 99.8, 57.9, 99.3, 187.1, 0.02, 6.3, 323276],
 ['DPS Kindia', 96.9, 72.1, 99, 186.5, 0.06, 12.3, 584655], ['DPS Télimélé', 97.7, 66.9, 95, 228.9, 0.03, 7.7, 378681], ['IRS Kindia', 98.8, 59.3, 98, 200.3, 0.05, 12.9, 2076973],
 ['DPS Koubia', 100, 55.3, 99.3, 149.3, 0.07, 19.4, 132883], ['DPS Labé', 100, 37.2, 99.3, 138.6, 0.06, 6.5, 423245], ['DPS Lélouma', 98.9, 56.2, 99.5, 190.2, 0.03, 8.7, 216953],
 ['DPS Mali', 100, 42.2, 100, 127.4, 0.02, 8.1, 383030], ['DPS Tougué', 100, 44.4, 99.7, 239, 0.06, 17.9, 165536], ['IRS Labé', 99.9, 44.1, 99.6, 157.5, 0.04, 9.4, 1321647],
 ['DPS Dalaba', 100, 68.5, 101.4, 239.2, 0.06, 21.5, 177946], ['DPS Mamou', 99, 72.8, 98.5, 305.7, 0.03, 10, 424632], ['DPS Pita', 99, 59.7, 99.1, 138.2, 0.02, 5.2, 370207],
 ['IRS Mamou', 99.2, 68.6, 99.2, 229.8, 0.04, 10.5, 972785],
 ['DPS Beyla', 100, 69.4, 93.3, 274.7, 0.05, 21.8, 434333], ['DPS Guéckédou', 100, 70.5, 98.7, 283.7, 0.07, 21.6, 386829], ['DPS Lola', 99.3, 65.8, 97.4, 185.8, 0.07, 16.4, 228513],
 ['DPS Macenta', 100, 65.7, 99.5, 326.1, 0.04, 15.1, 370859], ['DPS N\'zérékoré', 99.9, 65, 100, 217.1, 0.07, 5.1, 527995], ['DPS Yomou', 100, 69.6, 97.3, 393.8, 0.04, 4.7, 152236],
 ['IRS N\'zérékoré', 100, 67.6, 97.7, 269.9, 0.05, 9.9, 2100765], ['Guinée', 99.5, 55.8, 97.7, 196.8, 0.05, 9.3, 13989796]];
const R24_SRC = () => L('Ministère de la Santé et de l\'Hygiène Publique (MSHP), Annuaire des statistiques sanitaires 2024 (avril 2025), tableau 26 (indicateurs du paludisme par district sanitaire, source DHIS2) et tableau 5 (population 2024).',
  'Ministry of Health and Public Hygiene (MSHP), Health Statistics Yearbook 2024 (April 2025), table 26 (malaria indicators by health district, DHIS2) and table 5 (2024 population).');
// Indicateurs : clé, colonne, libellés, décimales, borne supérieure logique
const R24_IND = () => [
  { k: 'inc', i: 4, fr: 'Incidence des cas confirmés (pour 1 000 habitants)', en: 'Confirmed case incidence (per 1,000 population)', d: 1, max: 1000 },
  { k: 'pos', i: 2, fr: 'Taux de positivité des tests (%)', en: 'Test positivity rate (%)', d: 1, max: 100 },
  { k: 'tst', i: 1, fr: 'Cas suspects testés (%)', en: 'Suspected cases tested (%)', d: 1, max: 100 },
  { k: 'trt', i: 3, fr: 'Cas confirmés traités (%)', en: 'Confirmed cases treated (%)', d: 1, max: 100 },
  { k: 'let', i: 5, fr: 'Létalité des cas confirmés (%)', en: 'Case fatality among confirmed cases (%)', d: 2, max: 100 },
  { k: 'mp', i: 6, fr: 'Mortalité proportionnelle due au paludisme (%)', en: 'Proportional malaria mortality (%)', d: 1, max: 100 }];
// Lignes enrichies : type (district, région, national), préfecture de la carte, cas et tests reconstitués, intervalles de confiance
function r24Rows() { const pref = new Map(GEO_GIN.map(g => [norm(g.n), g.n]));
  return R24.map(a => { const name = a[0], kind = /^IRS|^DSV/.test(name) ? 'reg' : name === 'Guinée' ? 'nat' : 'dist', short = name.replace(/^(DPS|DCS|IRS|DSV) /, '');
    const p = kind === 'dist' && name.startsWith('DPS') ? pref.get(norm(short)) : name === 'DSV Conakry' ? 'Conakry' : null;
    const pop = a[7], cases = a[4] * pop / 1000, tests = cases / (a[2] / 100);
    // IC 95 % de l'incidence : approximation de Byar pour un comptage de Poisson ; positivité : intervalle de Wilson
    const lo = cases * Math.pow(1 - 1 / (9 * cases) - 1.96 / (3 * Math.sqrt(cases)), 3) * 1000 / pop, c1 = cases + 1, hi = c1 * Math.pow(1 - 1 / (9 * c1) + 1.96 / (3 * Math.sqrt(c1)), 3) * 1000 / pop;
    const w = wilson(Math.round(cases), Math.round(tests));
    return { name, short, kind, pref: p, reg: null, v: a.slice(1, 7), pop, cases, tests, incCI: [lo, hi], posCI: [100 * w[0], 100 * w[1]] }; }); }
// Rattachement de chaque district à sa région sanitaire : ordre du tableau (les districts précèdent leur IRS)
function r24Link(R) { let buf = []; R.forEach(r => { if (r.kind === 'dist') buf.push(r); else if (r.kind === 'reg') { if (r.name === 'DSV Conakry') buf.forEach(d => { if (d.name.startsWith('DCS')) d.reg = r.name; }); else buf.forEach(d => { if (!d.reg) d.reg = r.name; }); buf = []; } }); return R; }
// Contrôle qualité : valeurs impossibles et cohérence entre districts, régions et pays
function r24Quality(R) { const fr = LANG === 'fr', out = [], I = R24_IND();
  R.forEach(r => I.forEach(ind => { const v = r.v[ind.i - 1]; if (Number.isFinite(v) && (v > ind.max || v < 0)) out.push({ z: r.name, ind: fr ? ind.fr : ind.en, v, type: 'imp' }); }));
  // Incidence de la région recalculée à partir de ses districts (somme des cas / somme des populations)
  R.filter(r => r.kind === 'reg').forEach(g => { const D = R.filter(d => d.reg === g.name); if (!D.length) return;
    const popD = D.reduce((s, d) => s + d.pop, 0), inc = 1000 * D.reduce((s, d) => s + d.cases, 0) / popD, dev = 100 * (inc / g.v[3] - 1), dpop = 100 * (popD / g.pop - 1);
    if (Math.abs(dpop) > 0.5) out.push({ z: g.name, ind: fr ? 'Population' : 'Population', v: g.pop, ref: popD, dev: dpop, type: 'pop' });
    if (Math.abs(dev) > 2) out.push({ z: g.name, ind: fr ? 'Incidence' : 'Incidence', v: g.v[3], ref: inc, dev, type: 'inc' }); });
  const N = R.find(r => r.kind === 'nat'), G = R.filter(r => r.kind === 'reg'); if (N && G.length) { const popG = G.reduce((s, g) => s + g.pop, 0), inc = 1000 * G.reduce((s, g) => s + g.cases, 0) / popG, dev = 100 * (inc / N.v[3] - 1);
    if (Math.abs(dev) > 2) out.push({ z: N.name, ind: 'Incidence', v: N.v[3], ref: inc, dev, type: 'inc' }); }
  return out; }
// Fichier au format « surveillance annuelle », pour la confrontation des sources (Conakry : direction de la ville, pour correspondre aux 34 préfectures)
function r24Annual() { return 'annee;zone;cas_confirmes;tests;population\n' + r24Rows().filter(r => (r.kind === 'dist' && !r.name.startsWith('DCS')) || r.kind === 'nat' || r.name === 'DSV Conakry').map(r => [2024, r.kind === 'nat' ? 'national' : r.short, Math.round(r.cases), Math.round(r.tests), r.pop].join(';')).join('\n'); }

async function dashRoutine() { const box = $('hRoutOut'); if (!box) return; const fr = LANG === 'fr', R = r24Link(r24Rows()), I = R24_IND(), Q = r24Quality(R);
  const D = R.filter(r => r.kind === 'dist'), N = R.find(r => r.kind === 'nat'), lab = R.find(r => r.name === 'DPS Labé'), byPref = {};
  R.filter(r => r.pref).forEach(r => byPref[r.pref] = r);
  const opts = I.map(ind => `<option value="${ind.k}">${fr ? ind.fr : ind.en}</option>`).join('');
  box.innerHTML = `<p class="cap">${fr ? 'Source : ' : 'Source: '}${R24_SRC()} ${fr ? 'Données publiques et agrégées par district. Cas confirmés et personnes testées reconstitués à partir des taux et de la population ; les intervalles de confiance ne reflètent que la variation aléatoire, pas les biais de notification.' : 'Public data aggregated by district. Confirmed cases and people tested are reconstructed from rates and population; confidence intervals reflect random variation only, not reporting bias.'}</p>
    <div class="row noprint"><label>${fr ? 'Indicateur' : 'Indicator'} <select id="rIndSel" style="max-width:480px">${opts}</select></label>
    <button class="b" data-fiche-from="rIndSel" data-fiche-map="r24" data-ctx="${fr ? 'Guinée, districts sanitaires, 2024' : 'Guinea, health districts, 2024'}">ⓘ ${fr ? 'Fiche' : 'Factsheet'}</button><button class="b" id="rCsv">${fr ? 'Télécharger les données (CSV)' : 'Download data (CSV)'}</button><button class="b" id="rTri">${fr ? 'Utiliser dans la confrontation des sources' : 'Use in source triangulation'}</button></div>
    <div class="two"><div id="rMap"></div><div><ul id="rTxt"></ul></div></div><div id="rQual"></div><div id="rTab"></div>`;
  const draw = () => { const ind = I.find(x => x.k === $('rIndSel').value), j = ind.i - 1, val = r => r ? r.v[j] : NaN, lab1 = fr ? ind.fr : ind.en;
    $('rMap').innerHTML = svgMap(GEO_GIN, f => val(byPref[f.n]), f => PNAME(f.n), { dec: ind.d, title: lab1 }) + `<p class="cap">${lab1}, 2024. ${fr ? 'Conakry : valeur de la direction sanitaire de la ville (5 communes).' : 'Conakry: value of the city health directorate (5 communes).'}</p>`;
    const S = D.filter(d => d.pref || d.name.startsWith('DCS')).filter(d => Number.isFinite(val(d))).sort((a, b) => val(b) - val(a)), rk = S.findIndex(d => d === lab) + 1, hi = S[0], lo = S[S.length - 1];
    const pts = GEO_GIN.filter(g => byPref[g.n]).map(g => ({ c: centroid(g), v: val(byPref[g.n]) })), mo = moran(pts.map(p => p.c), pts.map(p => p.v));
    const li = [];
    li.push(fr ? `Guinée : ${fmt(val(N), ind.d)}${ind.k === 'inc' ? ' pour 1 000 habitants, soit environ ' + fmt(N.cases / 1e6, 2) + ' millions de cas confirmés notifiés' : ''}.` : `Guinea: ${fmt(val(N), ind.d)}${ind.k === 'inc' ? ' per 1,000 population, about ' + fmt(N.cases / 1e6, 2) + ' million notified confirmed cases' : ''}.`);
    if (lab) li.push(fr ? `<b>Labé</b> : ${fmt(val(lab), ind.d)}${ind.k === 'inc' ? ` (IC 95 % ${fmt(lab.incCI[0], 1)}–${fmt(lab.incCI[1], 1)})` : ind.k === 'pos' ? ` (IC 95 % ${fmt(lab.posCI[0], 1)}–${fmt(lab.posCI[1], 1)})` : ''}, rang ${rk} sur ${S.length} districts (1 = valeur la plus élevée).` : `<b>Labé</b>: ${fmt(val(lab), ind.d)}${ind.k === 'inc' ? ` (95% CI ${fmt(lab.incCI[0], 1)}–${fmt(lab.incCI[1], 1)})` : ind.k === 'pos' ? ` (95% CI ${fmt(lab.posCI[0], 1)}–${fmt(lab.posCI[1], 1)})` : ''}, rank ${rk} of ${S.length} districts (1 = highest).`);
    li.push(fr ? `Écart entre districts : de ${fmt(val(lo), ind.d)} (${lo.short}) à ${fmt(val(hi), ind.d)} (${hi.short}).` : `Range across districts: ${fmt(val(lo), ind.d)} (${lo.short}) to ${fmt(val(hi), ind.d)} (${hi.short}).`);
    if (mo) li.push(fr ? `Autocorrélation spatiale entre préfectures (indice de Moran, 4 plus proches voisins) : I = ${fmt(mo.I, 2)}, p = ${fmt(mo.p, 3)}${mo.p < 0.05 ? ' : les valeurs proches se regroupent géographiquement.' : ' : pas de regroupement géographique significatif.'}` : `Spatial autocorrelation between prefectures (Moran's I, 4 nearest neighbours): I = ${fmt(mo.I, 2)}, p = ${fmt(mo.p, 3)}${mo.p < 0.05 ? ': similar values cluster geographically.' : ': no significant geographic clustering.'}`);
    if (ind.k === 'pos') li.push(fr ? 'La positivité dépend aussi de la pratique de dépistage : une baisse peut traduire un dépistage plus large plutôt qu\'une baisse de la transmission.' : 'Positivity also depends on testing practice: a fall may reflect wider testing rather than lower transmission.');
    if (ind.k === 'inc') li.push(fr ? 'Incidence des cas confirmés notifiés dans les formations sanitaires : elle sous-estime l\'incidence réelle (recours aux soins, secteur privé, cas non testés). L\'OMS estime l\'incidence en Guinée à 285,8 pour 1 000 habitants à risque en 2025 (Rapport mondial sur le paludisme 2026).' : 'Incidence of confirmed cases notified by health facilities: it underestimates true incidence (care seeking, private sector, untested cases). WHO estimates Guinea\'s incidence at 285.8 per 1,000 population at risk in 2025 (World malaria report 2026).');
    $('rTxt').innerHTML = li.map(x => `<li>${x}</li>`).join('');
    const reg = { 'DSV Conakry': 'Conakry', 'IRS Boké': 'Boké', 'IRS Faranah': 'Faranah', 'IRS Kankan': 'Kankan', 'IRS Kindia': 'Kindia', 'IRS Labé': 'Labé', 'IRS Mamou': 'Mamou', "IRS N'zérékoré": "N'Zérékoré" };
    $('rTab').innerHTML = `<details style="margin-top:10px"><summary>${fr ? 'Tableau complet des 38 districts, 8 régions et du pays' : 'Full table: 38 districts, 8 regions and the country'}</summary><div class="tw"><table><thead><tr><th>${fr ? 'Zone' : 'Area'}</th><th>${fr ? 'Population' : 'Population'}</th>${I.map(x => `<th>${(fr ? x.fr : x.en).replace(/ \(.*\)/, '')}</th>`).join('')}<th>${fr ? 'IC 95 % incidence' : '95% CI incidence'}</th></tr></thead><tbody>${R.map(r => {
      const bad = I.map(x => { const v = r.v[x.i - 1]; return v > x.max || v < 0; }), b = r.kind !== 'dist' || r === lab;
      return `<tr${r === lab ? ' style="background:#fff4d6"' : ''}><td>${b ? '<b>' : ''}${r.kind === 'reg' ? (fr ? 'Région ' : 'Region ') + reg[r.name] : r.name}${b ? '</b>' : ''}</td><td>${fmt(r.pop, 0)}</td>${r.v.map((v, k) => `<td${bad[k] ? ' style="color:#a32b2b;font-weight:600" title="' + (fr ? 'valeur impossible' : 'impossible value') + '"' : ''}>${fmt(v, I[k].d)}${bad[k] ? ' ⚠' : ''}</td>`).join('')}<td>${fmt(r.incCI[0], 1)}–${fmt(r.incCI[1], 1)}</td></tr>`; }).join('')}</tbody></table></div><p class="cap">${fr ? 'Colonnes dans l\'ordre de : ' : 'Columns in the order of: '}${I.map(x => fr ? x.fr : x.en).join(' ; ')}.</p></details>`; };
  // Contrôle qualité affiché une seule fois (il ne dépend pas de l'indicateur choisi)
  const imp = Q.filter(q => q.type === 'imp'), inc = Q.filter(q => q.type !== 'imp');
  $('rQual').innerHTML = `<h3>${fr ? 'Contrôle qualité des données' : 'Data quality check'}</h3><ul>${imp.length ? `<li>${fr ? `<b>${imp.length} valeur(s) impossible(s)</b> (pourcentage supérieur à 100 %) : ` : `<b>${imp.length} impossible value(s)</b> (percentage above 100%): `}${imp.map(q => `${q.z} (${q.ind.replace(/ \(.*\)/, '').toLowerCase()}${fr ? ' : ' : ': '}${fmt(q.v, 1)}${fr ? ' %' : '%'})`).join(fr ? ' ; ' : '; ')}. ${fr ? 'Elles signalent en général un numérateur et un dénominateur issus de rapports différents (cas traités comptés dans un district et confirmés dans un autre, ou rapports tardifs) : à vérifier dans DHIS2 avant toute interprétation.' : 'They usually mean numerator and denominator come from different reports (cases treated in one district but confirmed in another, or late reports): check in DHIS2 before interpreting.'}</li>` : ''}
    ${inc.length ? inc.map(q => `<li>${q.z} : ${q.type === 'pop' ? (fr ? `population de la région (${fmt(q.v, 0)}) différente de la somme de ses districts (${fmt(q.ref, 0)}), écart ${fmt(q.dev, 1)} %.` : `regional population (${fmt(q.v, 0)}) differs from the sum of its districts (${fmt(q.ref, 0)}), ${fmt(q.dev, 1)}%.`) : (fr ? `incidence publiée ${fmt(q.v, 1)} ‰, contre ${fmt(q.ref, 1)} ‰ recalculée à partir des zones qui la composent (écart ${fmt(q.dev, 1)} %).` : `published incidence ${fmt(q.v, 1)}‰ vs ${fmt(q.ref, 1)}‰ recomputed from its component areas (${fmt(q.dev, 1)}%).`)}</li>`).join('') : `<li>${fr ? 'Les incidences des régions et du pays sont cohérentes avec celles des districts qui les composent (écart inférieur à 2 %).' : 'Regional and national incidences are consistent with their component districts (difference below 2%).'}</li>`}
    <li>${fr ? `Le dépistage est quasi complet partout (cas suspects testés : ${fmt(Math.min(...D.map(d => d.v[0])), 1)} à 100 %), ce qui rend les taux de positivité comparables entre districts.` : `Testing is almost complete everywhere (suspected cases tested: ${fmt(Math.min(...D.map(d => d.v[0])), 1)} to 100%), so positivity rates are comparable across districts.`}</li></ul>`;
  $('rIndSel').onchange = draw; draw();
  $('rCsv').onclick = () => download('guinee_paludisme_districts_2024.csv', 'zone;type;population;' + I.map(x => x.k).join(';') + ';cas_confirmes_reconstitues;personnes_testees_reconstituees;inc_ic_bas;inc_ic_haut\n' + R.map(r => [r.name, r.kind, r.pop, ...r.v, Math.round(r.cases), Math.round(r.tests), r.incCI[0].toFixed(1), r.incCI[1].toFixed(1)].join(';')).join('\n') + '\n# ' + R24_SRC());
  $('rTri').onclick = () => { loadAnnualText(r24Annual(), fr ? 'Annuaire des statistiques sanitaires 2024 (MSHP)' : 'Health Statistics Yearbook 2024 (MSHP)'); document.querySelector('#tabs button[data-v="vConfront"]').click(); };
}
