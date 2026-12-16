/* ---------- PaluAlerte 4.4 : rapport d'analyse au format académique (étape A1) ----------
   Cahier des charges : docs/SPEC_rapport_academique.md.
   1. Gabarit d'un « point » de résultats : titre modifiable, phrases de résultats, tableau numéroté, figure numérotée,
      phrase de prudence. Règle de non-doublon : mode article (par défaut) ou mode mémoire, modifiable point par point.
   2. Numérotation hiérarchique (option « numéro du chapitre »), premier numéro de tableau et de figure au choix.
   3. Section Méthodes rédigée à partir des procédures réellement utilisées (type d'étude, population, dictionnaire
      des variables, analyse statistique, logiciels, éthique à compléter par l'auteur).
   4. Points descriptifs : variable qualitative nominale (§ 5.1) et variable quantitative (§ 5.4).
   Le rapport garde le format habituel { title, sections: [{ title, blocks }] } : une section « académique » garde ses
   blocs d'origine dans _src (dont les blocs { point }) ; acadRefresh les déplie en blocs ordinaires et les numérote. */

Object.assign(REFKEY, { shapiro: 'Shapiro SS', royston: 'Royston P', freedman: 'Freedman D' });

/* ===== Réglages (mémorisés dans le navigateur) ===== */
const ACAD_KEY = 'palu_acad';
const ACAD = (() => { let s = {}; try { s = JSON.parse(localStorage.getItem(ACAD_KEY) || '{}'); } catch (e) { } return Object.assign({ mode: 'article', chap: '', t0: 1, f0: 1, src: '', pt: {} }, s); })();
const acadSave = () => { try { localStorage.setItem(ACAD_KEY, JSON.stringify(ACAD)); } catch (e) { } };

/* ===== Règles de rédaction (§ 7) ===== */
const aFr = () => LANG === 'fr';
const aQ = s => aFr() ? `« ${s} »` : `"${s}"`;
const aPc = (x, d = 1) => Number.isFinite(x) ? fmt(100 * x, d) + (aFr() ? ' %' : '%') : '–';
const aCI = (lo, hi, d = 1, sep = '–') => Number.isFinite(lo) && Number.isFinite(hi) ? `${fmt(100 * lo, d)}${sep}${fmt(100 * hi, d)}` : '–';
// p : deux chiffres significatifs, trois décimales au plus ; jamais « p = 0,000 »
const aP = p => { if (!Number.isFinite(p)) return 'p = –'; if (p < 0.001) return aFr() ? 'p < 0,001' : 'p < 0.001'; const d = Math.min(3, Math.max(2, 1 - Math.floor(Math.log10(p)))), r = +p.toFixed(d); return r >= 1 ? (aFr() ? 'p > 0,99' : 'p > 0.99') : 'p = ' + fmt(r, d); };
const aSemi = () => aFr() ? ' ; ' : '; ';
const aDec = x => { let d = 0; for (const v of x.slice(0, 3000)) { const s = String(v), k = s.includes('.') && !/e/i.test(s) ? s.split('.')[1].length : 0; if (k > d) d = k; } return Math.min(d, 3); };
const aRawNorm = s => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z ]/g, ' ').replace(/\s+/g, ' ').trim();
// « Autre » et « Non précisé » sont placés en fin de tableau
const aIsOther = s => /^(autres?|other|others|divers|non precise(e|s|es)?|non renseigne(e|s|es)?|nsp|ne sait pas|ne sais pas|inconnue?|unknown|not specified|dont know|no answer|sans reponse)$/.test(aRawNorm(s));

/* ===== Graphiques des points ===== */
const acadFigBox = (id, h) => `<div class="chart" style="height:${h}px"><canvas id="${id}"></canvas></div>`;
// Barres horizontales triées, une seule couleur, étiquettes « n (x,x %) »
function acadBarH(id, st, name) { const lab = st.map(q => `${fmt(q.n, 0)} (${aPc(q.p)})`), mx = Math.max(...st.map(q => q.n));
  mkChart(id, { type: 'bar', data: { labels: st.map(q => q.m), datasets: [{ label: L('Effectif', 'Count'), data: st.map(q => q.n), backgroundColor: COL.main, barPercentage: 0.7, categoryPercentage: 0.85 }] },
    options: Object.assign(baseOpts('', L('Effectif', 'Count')), { indexAxis: 'y', interaction: { mode: 'nearest', intersect: true }, plugins: { legend: { display: false }, tooltip: { callbacks: { label: c => lab[c.dataIndex] } } },
      scales: { x: { beginAtZero: true, suggestedMax: mx * 1.3, title: { display: true, text: L('Effectif', 'Count') } }, y: { grid: { display: false } } } }),
    plugins: [{ id: 'acLab', afterDatasetsDraw(ch) { const x = ch.ctx; x.save(); x.font = '11px sans-serif'; x.fillStyle = '#222'; x.textBaseline = 'middle'; ch.getDatasetMeta(0).data.forEach((el, i) => x.fillText(lab[i], el.x + 5, el.y)); x.restore(); } }] }, { caption: name }); }
// Histogramme : classes de même largeur, nombre de classes de Freedman-Diaconis
function acadHist(id, x, name, k) { const d = describe(x), w = (d.max - d.min) / k || 1, cnt = new Array(k).fill(0); x.forEach(a => cnt[Math.min(k - 1, Math.floor((a - d.min) / w))]++);
  const dg = w < 1 ? 2 : w < 10 ? 1 : 0;
  mkChart(id, { type: 'bar', data: { labels: cnt.map((_, i) => fmt(d.min + i * w, dg) + '–' + fmt(d.min + (i + 1) * w, dg)), datasets: [{ label: L('Effectif', 'Count'), data: cnt, backgroundColor: COL.main, borderColor: '#fff', borderWidth: 1, barPercentage: 1, categoryPercentage: 1 }] },
    options: Object.assign(baseOpts(L('Effectif', 'Count'), name), { plugins: { legend: { display: false } } }) }, { caption: name }); }

/* ===== Constructeurs de points =====
   Chacun renvoie { id, titre, level, resultats: [phrases], table, fig, prudence: [phrases], def, procs, refs }.
   def : forme montrée par défaut en mode article ('table' ou 'fig'). */
const acadPoint = o => Object.assign({ level: 3, resultats: [], prudence: [], table: null, fig: null, def: 'table', procs: [], refs: [] }, o);

// § 5.1 Variable qualitative nominale. o.svy = { w, cl, st } (tableaux par observation) pour des pourcentages pondérés.
function ptDescQual(c, o = {}) { const fr = aFr(), S = o.svy || null, raw = c.raw;
  const ids = raw.map((_, i) => i).filter(i => !isMiss(raw[i]) && String(raw[i]).trim() !== '' && (!S || ((!S.w || Number.isFinite(S.w[i])) && (!S.cl || S.cl[i]))));
  const N = ids.length, nMiss = raw.length - raw.filter(v => !isMiss(v) && String(v).trim() !== '').length; if (!N) return null;
  const cnt = {}; ids.forEach(i => { const k = String(raw[i]).trim(); cnt[k] = (cnt[k] || 0) + 1; });
  let mods = Object.keys(cnt).sort((a, b) => (aIsOther(a) - aIsOther(b)) || (cnt[b] - cnt[a]) || a.localeCompare(b, LANG)); const OTH = L('Autres modalités', 'Other categories'); let keep = null;
  if (mods.length > 16) { keep = new Set(mods.filter(m => !aIsOther(m)).slice(0, 15)); mods = [...keep, OTH]; }
  const inM = (i, m) => { const k = String(raw[i]).trim(); return m === OTH ? !keep.has(k) : k === m; };
  const st = mods.map(m => { const n = ids.filter(i => inM(i, m)).length;
    if (S) { const sp = svyProp(ids.map(i => inM(i, m) ? 1 : 0), ids.map(i => S.w ? S.w[i] : 1), S.cl ? ids.map(i => S.cl[i]) : null, S.st ? ids.map(i => S.st[i]) : null); return { m, n, p: sp.p, lo: sp.lo, hi: sp.hi }; }
    const [lo, hi] = wilson(n, N); return { m, n, p: n / N, lo, hi }; });
  const name = esc(o.lab ? o.lab(c) : c.name), rows = st.map(q => [esc(q.m), fmt(q.n, 0), fmt(100 * q.p, 1), aCI(q.lo, q.hi, 1, ' – ')]).concat([[`<b>${L('Total', 'Total')}</b>`, `<b>${fmt(N, 0)}</b>`, `<b>${fmt(100, 1)}</b>`, '']]);
  const note = [S ? L('Effectifs non pondérés ; pourcentages et IC 95 % pondérés, tenant compte du plan de sondage.', 'Unweighted counts; weighted percentages and 95% CI accounting for the survey design.') : L('IC 95 % : intervalle de confiance à 95 % de Wilson.', '95% CI: Wilson 95% confidence interval.'),
    L('Les pourcentages peuvent ne pas totaliser 100 en raison des arrondis.', 'Percentages may not total 100 because of rounding.'), nMiss ? L(`Données manquantes : ${nMiss} (exclues).`, `Missing data: ${nMiss} (excluded).`) : '', keep ? L(`${Object.keys(cnt).length - keep.size} modalités peu fréquentes regroupées.`, `${Object.keys(cnt).length - keep.size} infrequent categories grouped.`) : ''].filter(Boolean).join(' ');
  const top = st.filter(q => q.m !== OTH && !aIsOther(q.m)).sort((a, b) => b.p - a.p), t1 = top[0], t2 = top[1]; let r1;
  if (!t1) r1 = L(`Aucune modalité informative n'a été relevée pour ${aQ(name)}.`, `No informative category was recorded for ${aQ(name)}.`);
  else if (st.length === 1) r1 = L(`Toutes les observations renseignées (n = ${fmt(N, 0)}) présentaient la modalité ${aQ(esc(t1.m))} pour ${aQ(name)}.`, `All observations with data (n = ${fmt(N, 0)}) had the category ${aQ(esc(t1.m))} for ${aQ(name)}.`);
  else if (t2 && Math.abs(t1.p - t2.p) < 1e-12) r1 = L(`Pour ${aQ(name)}, les modalités ${aQ(esc(t1.m))} et ${aQ(esc(t2.m))} étaient les plus fréquentes (${aPc(t1.p)} chacune).`, `For ${aQ(name)}, the categories ${aQ(esc(t1.m))} and ${aQ(esc(t2.m))} were the most frequent (${aPc(t1.p)} each).`);
  else r1 = fr ? `Pour ${aQ(name)}, la modalité la plus fréquente était ${aQ(esc(t1.m))} (${aPc(t1.p)} ; IC 95 % : ${aCI(t1.lo, t1.hi)})${t2 ? `, suivie de ${aQ(esc(t2.m))} (${aPc(t2.p)})` : ''}.` : `For ${aQ(name)}, the most frequent category was ${aQ(esc(t1.m))} (${aPc(t1.p)}; 95% CI: ${aCI(t1.lo, t1.hi)})${t2 ? `, followed by ${aQ(esc(t2.m))} (${aPc(t2.p)})` : ''}.`;
  const id = (o.pre || 'ac') + '_q_' + norm(c.key), cap = `${L('Répartition selon', 'Distribution by')} ${aQ(name)} (n = ${fmt(N, 0)})`;
  return acadPoint({ id: (o.pre || 'ac') + ':' + c.key, titre: o.titre || name, level: o.level || 3, resultats: [r1], def: mods.length <= 6 ? 'table' : 'fig',
    table: { caption: cap, head: [name, 'n', '%', L('IC 95 %', '95% CI')], rows, note },
    fig: { id, caption: cap, html: acadFigBox(id, Math.max(150, 30 * st.length + 70)), make: () => acadBarH(id, st, o.lab ? o.lab(c) : c.name) },
    procs: [S ? 'freqSvy' : 'freq'], refs: [S ? 'lumley' : 'wilson'] }); }

// § 5.4 Variable quantitative : moyenne ± ET si |asymétrie| ≤ 1, sinon médiane [EIQ] ; Shapiro-Wilk si n ≤ 5 000 ; histogramme de Freedman-Diaconis
function ptDescQuant(c, o = {}) { const fr = aFr(), x = c.raw.map(numv).filter(Number.isFinite), N = x.length, nMiss = c.raw.length - N; if (N < 3) return null;
  const d = describe(x), dd = aDec(x), sym = Math.abs(d.skew) <= 1, sw = N <= 5000 ? shapiroWilk(x) : null, k = Math.min(60, nclassFD(x)), rawName = o.lab ? o.lab(c) : c.name, name = esc(rawName);
  const fq = v => fmt(v, Math.abs(v * Math.pow(10, dd) - Math.round(v * Math.pow(10, dd))) < 1e-9 ? dd : dd + 1), fm = v => fmt(v, dd + 1), sk = fmt(d.skew, 2);
  const swTxt = sw ? (fr ? `test de Shapiro-Wilk : W = ${fmt(sw.W, 3)} ; ${aP(sw.p)}` : `Shapiro-Wilk test: W = ${fmt(sw.W, 3)}; ${aP(sw.p)}`) : '';
  const r1 = sym ? (fr ? `Pour ${aQ(name)}, la moyenne était de ${fm(d.mean)} (écart-type : ${fm(d.sd)} ; étendue : ${fq(d.min)}–${fq(d.max)} ; n = ${fmt(N, 0)}).` : `For ${aQ(name)}, the mean was ${fm(d.mean)} (standard deviation: ${fm(d.sd)}; range: ${fq(d.min)}–${fq(d.max)}; n = ${fmt(N, 0)}).`)
    : (fr ? `Pour ${aQ(name)}, la médiane était de ${fq(d.median)} (EIQ : ${fq(d.q1)}–${fq(d.q3)} ; étendue : ${fq(d.min)}–${fq(d.max)} ; n = ${fmt(N, 0)}).` : `For ${aQ(name)}, the median was ${fq(d.median)} (IQR: ${fq(d.q1)}–${fq(d.q3)}; range: ${fq(d.min)}–${fq(d.max)}; n = ${fmt(N, 0)}).`);
  let r2; if (!sw) r2 = L(`La distribution était ${sym ? 'à peu près symétrique' : 'asymétrique'} (coefficient d'asymétrie : ${sk}) ; ${N > 5000 ? 'au-delà de 5 000 observations, la normalité a été appréciée sur l\'histogramme' : 'le test de normalité n\'a pas pu être calculé'}.`, `The distribution was ${sym ? 'roughly symmetric' : 'skewed'} (skewness: ${sk}); ${N > 5000 ? 'above 5,000 observations, normality was judged from the histogram' : 'the normality test could not be computed'}.`);
  else if (sym) r2 = sw.p >= 0.05 ? L(`La distribution était à peu près symétrique (coefficient d'asymétrie : ${sk}) et compatible avec une loi normale (${swTxt}).`, `The distribution was roughly symmetric (skewness: ${sk}) and compatible with a normal distribution (${swTxt}).`) : L(`La distribution était à peu près symétrique (coefficient d'asymétrie : ${sk}), mais s'écartait de la loi normale (${swTxt}).`, `The distribution was roughly symmetric (skewness: ${sk}) but departed from normality (${swTxt}).`);
  else r2 = sw.p < 0.05 ? L(`La distribution était asymétrique (coefficient d'asymétrie : ${sk}) et s'écartait de la loi normale (${swTxt}).`, `The distribution was skewed (skewness: ${sk}) and departed from normality (${swTxt}).`) : L(`La distribution était asymétrique (coefficient d'asymétrie : ${sk}) ; le test de Shapiro-Wilk, peu puissant sur de petits effectifs, ne mettait pas en évidence d'écart à la loi normale (${swTxt}).`, `The distribution was skewed (skewness: ${sk}); the Shapiro-Wilk test, which has little power in small samples, did not detect a departure from normality (${swTxt}).`);
  const id = (o.pre || 'ac') + '_n_' + norm(c.key), cap = `${L('Description de', 'Description of')} ${aQ(name)} (n = ${fmt(N, 0)})`, fcap = `${L('Distribution de', 'Distribution of')} ${aQ(name)} (n = ${fmt(N, 0)})`;
  const note = [L('ET : écart-type ; EIQ : écart interquartile.', 'SD: standard deviation; IQR: interquartile range.'), sw ? L('Normalité : test de Shapiro-Wilk (W et valeur p).', 'Normality: Shapiro-Wilk test (W and p value).') : '', nMiss ? L(`Données manquantes : ${nMiss} (exclues).`, `Missing data: ${nMiss} (excluded).`) : '', o.svy ? L('Description non pondérée.', 'Unweighted description.') : ''].filter(Boolean).join(' ');
  return acadPoint({ id: (o.pre || 'ac') + ':' + c.key, titre: o.titre || name, level: o.level || 3, resultats: [r1, r2], def: 'fig',
    table: { caption: cap, head: [L('Variable', 'Variable'), 'n', L('Moyenne (ET)', 'Mean (SD)'), L('Médiane [EIQ]', 'Median [IQR]'), L('Min–max', 'Min–max'), L('Asymétrie', 'Skewness'), 'Shapiro-Wilk'],
      rows: [[name, fmt(N, 0), `${fm(d.mean)} (${fm(d.sd)})`, `${fq(d.median)} [${fq(d.q1)}–${fq(d.q3)}]`, `${fq(d.min)}–${fq(d.max)}`, sk, sw ? `W = ${fmt(sw.W, 3)}${aSemi()}${aP(sw.p)}` : '–']], note },
    fig: { id, caption: fcap + L(' ; classes de Freedman-Diaconis', '; Freedman-Diaconis bins'), html: acadFigBox(id, 260), make: () => acadHist(id, x, rawName, k) },
    procs: [sym ? 'meanSD' : 'medIQR', sw ? 'shapiro' : 'normGraph', 'fd'], refs: ['shapiro', 'royston', 'freedman'] }); }

/* ===== Section Méthodes (§ 3.1) ===== */
// Phrases sur la description, construites seulement à partir des procédures utilisées par les points
function acadDescMethods(P, svy) { const fr = aFr(), out = [];
  if (P.has('freq') || P.has('freqSvy')) out.push(P.has('freqSvy') || svy ? L('Les variables qualitatives ont été décrites par leurs effectifs (non pondérés) et leurs pourcentages pondérés, avec un intervalle de confiance à 95 % tenant compte du plan de sondage (transformation logit ; Lumley, 2004) ; les modalités sont présentées par effectif décroissant.', 'Categorical variables were described by their (unweighted) counts and weighted percentages, with a 95% confidence interval accounting for the survey design (logit transformation; Lumley, 2004); categories are shown by decreasing count.')
    : L('Les variables qualitatives ont été décrites par leurs effectifs et pourcentages, avec l\'intervalle de confiance à 95 % de Wilson (Wilson, 1927) ; les modalités sont présentées par effectif décroissant, les modalités « Autre » et « Non précisé » en dernier.', 'Categorical variables were described by counts and percentages with the Wilson 95% confidence interval (Wilson, 1927); categories are shown by decreasing count, with "Other" and "Not specified" last.'));
  const ms = P.has('meanSD'), mi = P.has('medIQR');
  if (ms || mi) out.push(ms && mi ? L('Les variables quantitatives ont été décrites par la moyenne et l\'écart-type lorsque leur distribution était à peu près symétrique (coefficient d\'asymétrie compris entre −1 et 1), sinon par la médiane et l\'écart interquartile (EIQ) ; l\'étendue a toujours été indiquée.', 'Quantitative variables were described by mean and standard deviation when roughly symmetric (skewness between −1 and 1), otherwise by median and interquartile range (IQR); the range was always reported.')
    : ms ? L('Les variables quantitatives, de distribution à peu près symétrique (coefficient d\'asymétrie compris entre −1 et 1), ont été décrites par la moyenne, l\'écart-type et l\'étendue.', 'Quantitative variables, roughly symmetric (skewness between −1 and 1), were described by mean, standard deviation and range.')
    : L('Les variables quantitatives, de distribution asymétrique (coefficient d\'asymétrie supérieur à 1 en valeur absolue), ont été décrites par la médiane, l\'écart interquartile (EIQ) et l\'étendue.', 'Quantitative variables, skewed (absolute skewness above 1), were described by median, interquartile range (IQR) and range.'));
  if (P.has('shapiro') || P.has('normGraph')) out.push((P.has('shapiro') ? L('L\'écart à la loi normale a été apprécié par le test de Shapiro-Wilk (Shapiro et Wilk, 1965 ; Royston, 1995)', 'Departure from normality was assessed with the Shapiro-Wilk test (Shapiro and Wilk, 1965; Royston, 1995)') : L('La normalité a été appréciée graphiquement', 'Normality was assessed graphically'))
    + (P.has('fd') ? L(' et sur un histogramme dont le nombre de classes suit la règle de Freedman et Diaconis (1981).', ' and on a histogram whose number of bins follows the Freedman-Diaconis rule (1981).') : '.'));
  return out; }
const acadTodo = t => `<span class="acTodo">[${t}]</span>`;
function acadMethodsSection(o) { // o : { nat, design, pop: [phrases], dict: { head, rows }, analysis: [phrases] }
  const fr = aFr(), yr = String(CONFIG.date || '').slice(0, 4);
  const soft = fr ? `Les calculs ont été réalisés avec PaluAlerte ${CONFIG.version} (Maomou, ${yr} ; doi : ${CONFIG.doi}), outil libre dont les procédures statistiques sont vérifiées contre le logiciel R.` : `Computations were performed with PaluAlerte ${CONFIG.version} (Maomou, ${yr}; doi: ${CONFIG.doi}), an open tool whose statistical procedures are checked against R.`;
  const eth = acadTodo(L('À compléter par l\'auteur : avis du comité d\'éthique (nom, numéro, date), autorisations obtenues, consentement des participants, anonymisation des données.', 'To be completed by the author: ethics committee approval (name, number, date), permissions, participant consent, data anonymisation.'));
  return { title: ['memoire', 'these'].includes(o.nat) ? L('Méthodologie', 'Methodology') : L('Méthodes', 'Methods'), role: 'methods', blocks: [], _src: [
    { h: L('Type d\'étude', 'Study design') }, { p: o.design }, { h: L('Population et échantillon', 'Population and sample') }, { p: o.pop.filter(Boolean).join(' ') },
    { h: L('Variables', 'Variables') }, { table: Object.assign({ caption: L('Dictionnaire des variables analysées', 'Dictionary of the variables analysed') }, o.dict) },
    { h: L('Analyse statistique', 'Statistical analysis') }, { p: o.analysis.filter(Boolean).join(' ') }, { h: L('Logiciels', 'Software') }, { p: soft }, { h: L('Considérations éthiques', 'Ethical considerations') }, { p: eth }] }; }
// Ligne du dictionnaire : nom, libellé, type, modalités ou étendue, % manquants
function acadDictRow(c, typeLab, def, n, withLab) { const isQ = !['num', 'count', 'pop', 'year'].includes(c.type), raw = c.raw.filter(v => !isMiss(v) && String(v).trim() !== '');
  let mod; if (isQ) { const u = [...new Set(raw.map(v => String(v).trim()))]; mod = u.length > 6 ? u.slice(0, 6).map(esc).join(', ') + L(`… (${u.length} modalités)`, `… (${u.length} categories)`) : u.map(esc).join(', '); }
  else { const x = raw.map(numv).filter(Number.isFinite); mod = x.length ? `${fmt(Math.min(...x), aDec(x))} – ${fmt(Math.max(...x), aDec(x))}` : '–'; }
  return [esc(c.name)].concat(withLab ? [esc(def || '–')] : [], [typeLab || c.type, mod, aPc((c.raw.length - raw.length) / (n || c.raw.length || 1))]); }
const acadDictHead = withLab => [L('Variable', 'Variable')].concat(withLab ? [L('Définition', 'Definition')] : [], [L('Type', 'Type'), L('Modalités ou étendue', 'Categories or range'), L('Manquants', 'Missing')]);
// Points descriptifs d'une liste de colonnes (qualitative ou quantitative selon le type)
function acadDescPoints(cols, o) { const pts = []; cols.forEach(c => { const isQ = ['bin', 'cat', 'zone', 'text'].includes(c.type), p = isQ ? ptDescQual(c, o) : ptDescQuant(c, o); if (p) pts.push(p); }); return pts; }
const acadProcs = pts => new Set(pts.flatMap(p => p.procs)), acadRefs = pts => [...new Set(pts.flatMap(p => p.refs))];

/* ===== Dépliage, numérotation et règle de non-doublon ===== */
function acadShow(pt) { const c = (ACAD.pt[pt.id] || {}).show, want = c && c !== 'auto' ? c : ACAD.mode === 'memoire' ? 'both' : pt.def;
  return { tab: !!pt.table && (want === 'table' || want === 'both' || !pt.fig), fig: !!pt.fig && (want === 'fig' || want === 'both' || !pt.table) }; }
function acadRefresh(rep) { if (!rep || !rep.academic) return rep; const S = rep.sections, ri = S.findIndex(s => s.role === 'results'), ch = parseInt(ACAD.chap, 10);
  rep._t0 = Math.max(1, parseInt(ACAD.t0, 10) || 1); rep._f0 = Math.max(1, parseInt(ACAD.f0, 10) || 1);
  const src = String(ACAD.src || '').trim(), srcTxt = src ? ' ' + L('Source : ', 'Source: ') + esc(src) + '.' : '';
  S.forEach((s, i) => { s._num = ch > 0 ? (i === ri ? String(ch) : (s.role === 'methods' && i === ri - 1 && ch > 1 ? String(ch - 1) : '')) : String(i + 1);
    if (!s._src) return; let k2 = 0, k3 = 0; const num = (a, b) => [s._num, a, b].filter(v => v !== '' && v !== 0 && v !== undefined).join('.'), out = [];
    s._src.forEach(b => {
      if (b.h !== undefined && !b.point) { if (b.level === 3) k3++; else { k2++; k3 = 0; } out.push({ h: b.h, level: b.level || 2, num: b.level === 3 ? num(k2, k3) : num(k2) }); return; }
      if (!b.point) { out.push(b); return; } const pt = b.point; if (pt.level === 2) { k2++; k3 = 0; } else k3++;
      const own = (ACAD.pt[pt.id] || {}).title, sh = acadShow(pt);
      out.push({ h: own ? esc(own) : pt.titre, level: pt.level, num: pt.level === 2 ? num(k2) : num(k2, k3), pid: pt.id });
      if (pt.resultats.length) out.push({ p: pt.resultats.join(' ') });
      if (sh.tab) out.push({ table: Object.assign({}, pt.table, { note: (pt.table.note || '') + srcTxt }) });
      if (sh.fig) out.push({ fig: Object.assign({}, pt.fig, { caption: pt.fig.caption + (src ? '. ' + L('Source : ', 'Source: ') + esc(src) : '') }) });
      if (pt.prudence.length) out.push({ p: `<i>${pt.prudence.join(' ')}</i>` }); });
    s.blocks = out; });
  if (rep._masked && typeof maskSmall === 'function') maskSmall(rep);
  return rep; }

/* ===== Affichage : réglages, titres modifiables, choix tableau ou figure ===== */
const ACAD_REPS = {}; let ACAD_RID = 0;
const acadReg = rep => { const id = ++ACAD_RID; ACAD_REPS[id] = rep; return id; };
function acadBarHTML() { const sel = (k, opts) => `<select class="acSet" data-k="${k}">${opts.map(([v, t]) => `<option value="${v}"${String(ACAD[k]) === v ? ' selected' : ''}>${t}</option>`).join('')}</select>`;
  return `<div class="row noprint acBar"><b>${L('Format académique', 'Academic format')}</b>
   <label>${L('Tableaux et figures', 'Tables and figures')} ${sel('mode', [['article', L('mode article : jamais les mêmes chiffres deux fois', 'article mode: never the same figures twice')], ['memoire', L('mode mémoire : tableau et figure', 'thesis mode: table and figure')]])}</label>
   <label>${L('Numéro du chapitre', 'Chapter number')} <input class="acSet" data-k="chap" type="number" min="1" max="30" style="width:64px" value="${esc(ACAD.chap || '')}" placeholder="–"></label>
   <label>${L('Premier tableau', 'First table')} <input class="acSet" data-k="t0" type="number" min="1" style="width:64px" value="${esc(ACAD.t0 || 1)}"></label>
   <label>${L('Première figure', 'First figure')} <input class="acSet" data-k="f0" type="number" min="1" style="width:64px" value="${esc(ACAD.f0 || 1)}"></label>
   <label>${L('Source des données', 'Data source')} <input class="acSet" data-k="src" type="text" style="width:220px" value="${esc(ACAD.src || '')}" placeholder="${L('ex. : registre de la maternité, 2025', 'e.g. maternity register, 2025')}"></label>
   <span class="cap" style="margin:0">${L('Titres des points modifiables (cliquez dessus) ; tableau ou figure au choix pour chaque point.', 'Point titles are editable (click them); choose table or figure for each point.')}</span></div>`; }
function acadHeadHTML(b) { const tag = b.level === 3 ? 'h4' : 'h3', num = b.num ? `<span class="acNum">${b.num}</span> ` : '';
  if (!b.pid) return `<${tag} class="acH">${num}${b.h}</${tag}>`;
  const c = (ACAD.pt[b.pid] || {}).show || 'auto', opts = [['auto', L('forme automatique', 'automatic form')], ['table', L('tableau', 'table')], ['fig', L('figure', 'figure')], ['both', L('tableau et figure', 'table and figure')]];
  return `<${tag} class="acH">${num}<span class="acTitle" contenteditable="true" spellcheck="false" data-pid="${esc(b.pid)}" title="${L('Titre modifiable', 'Editable title')}">${b.h}</span> <select class="acShow noprint" data-pid="${esc(b.pid)}">${opts.map(([k, v]) => `<option value="${k}"${k === c ? ' selected' : ''}>${v}</option>`).join('')}</select></${tag}>`; }
function acadRerender(el) { const box = el.closest('.report[data-acad]'), rep = box && ACAD_REPS[box.dataset.acad]; if (!rep) return;
  const tmp = document.createElement('div'); tmp.innerHTML = renderReportHTML(rep); box.replaceWith(tmp.firstElementChild);
  rep.sections.forEach(s => s.blocks.forEach(b => { if (b.fig && b.fig.make) try { b.fig.make(); } catch (e) { console.warn(e); } })); if (typeof addSwitchers === 'function') addSwitchers(rep); }
if (typeof document !== 'undefined' && document.addEventListener) {
  document.addEventListener('change', e => { const t = e.target; if (!t || !t.classList) return;
    if (t.classList.contains('acSet')) { ACAD[t.dataset.k] = t.value; acadSave(); acadRerender(t); }
    else if (t.classList.contains('acShow')) { (ACAD.pt[t.dataset.pid] = ACAD.pt[t.dataset.pid] || {}).show = t.value; acadSave(); acadRerender(t); } });
  document.addEventListener('input', e => { const t = e.target; if (t && t.classList && t.classList.contains('acTitle')) { (ACAD.pt[t.dataset.pid] = ACAD.pt[t.dataset.pid] || {}).title = t.innerText.replace(/\s+/g, ' ').trim(); acadSave(); } });
  document.addEventListener('keydown', e => { const t = e.target; if (t && t.classList && t.classList.contains('acTitle') && e.key === 'Enter') { e.preventDefault(); t.blur(); } });
  if (document.head) document.head.insertAdjacentHTML('beforeend', '<style>.acBar{background:#f7f9fb;border:1px solid var(--line);border-radius:4px;padding:6px 10px;margin:8px 0;gap:10px;flex-wrap:wrap;font-size:.85rem}.report h3.acH{font-size:1.05rem;margin:18px 0 6px}.report h4.acH{font-size:.98rem;margin:14px 0 4px}.acNum{color:var(--accent)}.acTitle{border-bottom:1px dashed transparent;outline:none}.acTitle:hover,.acTitle:focus{border-bottom-color:#9ab}.acShow{font-size:.75rem;margin-left:8px;vertical-align:middle}.acTodo{background:#fff4d6;padding:0 3px}@media print{.acTodo{background:none}}</style>'); }

/* ===== Références et méthodes d'un rapport académique ===== */
// Le rapport académique porte sa propre section Méthodes : on n'ajoute que les références réellement citées et la traçabilité
const withMethods0_std = withMethods0;
const acadStdMethodsTxt = kind => { const t = withMethods0_std({ sections: [] }, kind); return (t.sections[0] && t.sections[0].blocks[0].p) || ''; };
withMethods0 = function (rep, kind, extra) { if (!rep || !rep.academic) return withMethods0_std(rep, kind, extra);
  const tmp = withMethods0_std({ sections: [] }, kind, extra), stdRefs = (tmp.sections[1] && tmp.sections[1].blocks[0].ul) || [], trace = tmp.sections[2];
  const mine = (rep.refKeys || []).map(k => REFKEY[k] && REFS.find(r => r.startsWith(REFKEY[k]))).filter(Boolean);
  rep.sections.push({ title: L('Références', 'References'), blocks: [{ ul: [...new Set(mine.concat(rep.refMerge ? stdRefs : []))].sort((a, b) => a.localeCompare(b)) }] });
  if (trace) rep.sections.push(trace); acadRefresh(rep); return rep; };

/* ===== Analyse libre (« Analyse statistique et rapport », enquête) : Méthodes et description de l'échantillon ===== */
function acadSurvey(o) { // o : { DS, Y, yType, ev, Xs, Wc, Kc, Sc, pw, clu, stv, tests, fam, nModel, nat }
  const fr = aFr(), { DS, Y, Xs } = o, SVY = !!(o.Wc || o.Kc || o.Sc), svy = SVY ? { w: o.pw, cl: o.clu, st: o.stv } : null, all = [Y, ...Xs];
  const pts = acadDescPoints(all, { pre: 'es', svy }); pts.forEach(p => { if (p.id === 'es:' + Y.key) p.titre += L(' (variable dépendante)', ' (outcome)'); });
  const nY = Y.raw.filter(v => !isMiss(v) && String(v).trim() !== '').length;
  const design = (fr ? `Il s'agissait d'une étude transversale à visée analytique, fondée sur des données individuelles (une ligne par personne ou par unité observée) issues du fichier ${aQ(esc(DS.name))}. ` : `This was an analytical cross-sectional study based on individual data (one row per person or observed unit) from the file ${aQ(esc(DS.name))}. `)
    + acadTodo(L('Type d\'étude déduit du plan d\'analyse choisi : à confirmer, et à compléter par le lieu, la période et le mode de recrutement.', 'Design inferred from the chosen analysis plan: to be confirmed and completed with setting, period and recruitment.'));
  const pop = [fr ? `Le fichier comptait ${fmt(DS.n, 0)} observations. La variable dépendante ${aQ(esc(Y.name))} était renseignée pour ${fmt(nY, 0)} d'entre elles${DS.n - nY ? ` ; ${fmt(DS.n - nY, 0)} observation(s) sans valeur pour cette variable ont été exclues des analyses qui la concernent` : ''}.` : `The file contained ${fmt(DS.n, 0)} observations. The outcome ${aQ(esc(Y.name))} was available for ${fmt(nY, 0)}${DS.n - nY ? `; ${fmt(DS.n - nY, 0)} observation(s) without a value were excluded from the analyses involving it` : ''}.`,
    o.fam && o.nModel ? L(`Le modèle multivarié a porté sur les ${fmt(o.nModel, 0)} observations complètes pour l'ensemble des variables retenues (${fmt(DS.n - o.nModel, 0)} exclues).`, `The multivariable model used the ${fmt(o.nModel, 0)} observations complete for all selected variables (${fmt(DS.n - o.nModel, 0)} excluded).`) : '',
    SVY ? (fr ? `Le plan de sondage a été pris en compte${o.Wc ? ` : poids ${aQ(esc(o.Wc.name))}` : ''}${o.Kc ? `${o.Wc ? ',' : ' :'} grappes ${aQ(esc(o.Kc.name))}` : ''}${o.Sc ? `, strates ${aQ(esc(o.Sc.name))}` : ''}.` : `The survey design was accounted for${o.Wc ? `: weights ${aQ(esc(o.Wc.name))}` : ''}${o.Kc ? `, clusters ${aQ(esc(o.Kc.name))}` : ''}${o.Sc ? `, strata ${aQ(esc(o.Sc.name))}` : ''}.`) : ''];
  const TL = TYPE_LAB(), dictCols = [...all, o.Wc, o.Kc, o.Sc].filter(Boolean);
  const dict = { head: acadDictHead(false), rows: dictCols.map(c => acadDictRow(c, TL[c.type] || c.type, '', DS.n, false)), note: L('Manquants : part des observations sans valeur pour la variable.', 'Missing: share of observations without a value.') };
  // Analyse statistique : seulement les procédures utilisées
  const T = (o.tests || []).join(' '), tl = [], refs = new Set(acadRefs(pts));
  if (/khi|chi/i.test(T)) tl.push(L('le test du khi-deux de Pearson', 'Pearson\'s chi-square test')); if (/Fisher/.test(T)) tl.push(L('le test exact de Fisher (tableau 2 × 2 dont un effectif attendu était inférieur à 5)', 'Fisher\'s exact test (2 × 2 table with an expected count below 5)'));
  if (/Welch/.test(T)) { tl.push(L('le test t de Welch', 'Welch\'s t test')); refs.add('welch'); } if (/Mann/.test(T)) { tl.push(L('le test de Mann-Whitney', 'the Mann-Whitney test')); refs.add('mw'); }
  if (/ANOVA/.test(T)) tl.push(L('l\'analyse de variance à un facteur', 'one-way analysis of variance')); if (/Kruskal/.test(T)) { tl.push(L('le test de Kruskal-Wallis', 'the Kruskal-Wallis test')); refs.add('kw'); }
  if (/Pearson/.test(T)) tl.push(L('le coefficient de corrélation de Pearson', 'Pearson\'s correlation coefficient')); if (/Wald/.test(T)) { tl.push(L('un test de Wald tenant compte du plan de sondage', 'a design-based Wald test')); refs.add('lumley'); }
  const an = acadDescMethods(acadProcs(pts), SVY);
  const andList = a => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + L(' et ', ' and ') + a[a.length - 1];
  if (tl.length) an.push((fr ? `Les associations avec ${aQ(esc(Y.name))} ont été testées par ${andList(tl)}` : `Associations with ${aQ(esc(Y.name))} were tested with ${andList(tl)}`) + (/Welch|Mann|ANOVA|Kruskal/.test(T) ? L(' ; le test non paramétrique a été retenu lorsque la distribution était asymétrique (coefficient d\'asymétrie supérieur à 1 en valeur absolue).', '; the non-parametric test was used when the distribution was skewed (absolute skewness above 1).') : '.'));
  if (o.fam) { const mn = { binomial: L('régression logistique (rapports de cotes bruts et ajustés)', 'logistic regression (crude and adjusted odds ratios)'), poisson: L('régression de Poisson, ou binomiale négative en cas de surdispersion (rapports de taux bruts et ajustés)', 'Poisson regression, or negative binomial if overdispersed (crude and adjusted rate ratios)'), gaussian: L('régression linéaire (différences de moyennes brutes et ajustées)', 'linear regression (crude and adjusted mean differences)') }[o.fam];
    an.push(L(`Les facteurs associés ont été estimés par ${mn}, avec leur intervalle de confiance à 95 %, sur les observations complètes.`, `Associated factors were estimated by ${mn}, with 95% confidence intervals, on complete observations.`));
    if (o.fam === 'binomial' && !SVY) { an.push(L('La discrimination du modèle a été mesurée par l\'aire sous la courbe ROC et sa calibration par le test de Hosmer-Lemeshow (Hosmer et al., 2013).', 'Model discrimination was measured by the area under the ROC curve and calibration by the Hosmer-Lemeshow test (Hosmer et al., 2013).')); refs.add('hosmer'); }
    if (SVY) { an.push(L('Les estimations ont été pondérées et leurs variances calculées par linéarisation de Taylor, comme dans le paquet R survey (Lumley, 2004).', 'Estimates were weighted and variances computed by Taylor linearisation, as in the R survey package (Lumley, 2004).')); refs.add('lumley'); } }
  an.push(L('Les données manquantes n\'ont pas été imputées : chaque description porte sur les observations renseignées pour la variable' + (o.fam ? ', et le modèle sur les cas complets.' : '.'), 'Missing data were not imputed: each description uses the observations available for the variable' + (o.fam ? ', and the model uses complete cases.' : '.')));
  if (tl.length || o.fam) an.push(L('Le seuil de signification a été fixé à 5 % (tests bilatéraux).', 'The significance level was set at 5% (two-sided tests).'));
  an.push(L('La présentation suit les recommandations STROBE pour les études observationnelles (von Elm et al., 2007).', 'Reporting follows the STROBE recommendations for observational studies (von Elm et al., 2007).')); refs.add('strobe');
  const methods = acadMethodsSection({ nat: o.nat, design, pop, dict, analysis: an });
  const intro = fr ? `L'échantillon comptait ${fmt(DS.n, 0)} observations. Pour chaque variable, la description porte sur les observations renseignées.` : `The sample included ${fmt(DS.n, 0)} observations. Each variable is described on the observations with data.`;
  const results = { title: L('Résultats', 'Results'), role: 'results', blocks: [], _src: [{ h: L('Description de l\'échantillon', 'Description of the sample') }, { p: intro }, ...pts.map(p => ({ point: p }))] };
  return { methods, results, refKeys: [...refs] }; }

/* ===== Projet d'analyse guidé : Méthodes et description de l'échantillon ===== */
function acadProjetParts(o) { // o : { M, D, nat, dictDefs, lab }
  const fr = aFr(), { M, D } = o, cols = D.cols.filter(c => ['num', 'count', 'bin', 'cat'].includes(c.type) && !/^(id|ident|identifiant|code|numero|num|no|n)$/.test(norm(c.key)) && !(c.type === 'cat' && new Set(c.raw.filter(v => !isMiss(v))).size > Math.max(20, D.n / 2))).slice(0, 30);
  const pts = acadDescPoints(cols, { pre: 'pj', lab: o.lab }), refs = new Set(acadRefs(pts)), TL = TYPE_LAB2();
  const design = (M.type_etude ? (fr ? `Type d'étude : ${esc(M.type_etude)}.` : `Study design: ${esc(M.type_etude)}.`) : acadTodo(L('Type d\'étude à préciser par l\'auteur (transversale, série temporelle, données agrégées par zone, avant-après…).', 'Study design to be specified by the author (cross-sectional, time series, area-level data, before-after…).')))
    + (M.unite ? ' ' + (fr ? `Unité d'observation : ${esc(M.unite)}.` : `Unit of observation: ${esc(M.unite)}.`) : '');
  const pop = [fr ? `Les données comprenaient ${fmt(D.n, 0)} unités et ${D.cols.length} variables (fichier ${aQ(esc(D.name))})${M.lieu ? `, ${esc(M.lieu)}` : ''}${M.periode ? `, ${esc(M.periode)}` : ''}.` : `The data included ${fmt(D.n, 0)} units and ${D.cols.length} variables (file ${aQ(esc(D.name))})${M.lieu ? `, ${esc(M.lieu)}` : ''}${M.periode ? `, ${esc(M.periode)}` : ''}.`];
  const defOf = c => ((o.dictDefs || {})[norm(c.key)] || {}).def, withLab = D.cols.some(c => defOf(c));
  const dict = { head: acadDictHead(withLab), rows: D.cols.map(c => acadDictRow(c, TL[c.type] || c.type, defOf(c), D.n, withLab)) };
  const std = acadStdMethodsTxt('projet'), rest = std.replace(/^[^.]*\.\s*/, ''); // la première phrase (description) est remplacée par celle des points
  const an = acadDescMethods(acadProcs(pts), false).concat([rest, L('Les données manquantes n\'ont pas été imputées.', 'Missing data were not imputed.')]);
  return { methods: acadMethodsSection({ nat: o.nat, design, pop, dict, analysis: an }), points: pts, refKeys: [...refs] }; }
