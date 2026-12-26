/* ---------- PaluAlerte 4.4 : rapport d'analyse au format académique (étapes A1 et A2) ----------
   Cahier des charges : docs/SPEC_rapport_academique.md.
   1. Gabarit d'un « point » de résultats : titre modifiable, phrases de résultats, tableau numéroté, figure numérotée,
      phrase de prudence. Règle de non-doublon : mode article (par défaut) ou mode mémoire, modifiable point par point.
   2. Numérotation hiérarchique (option « numéro du chapitre »), premier numéro de tableau et de figure au choix ;
      titre du rapport et libellé de chaque variable modifiables.
   3. Section Méthodes rédigée à partir des procédures réellement utilisées (type d'étude, population, dictionnaire
      des variables, analyse statistique, logiciels, éthique à compléter par l'auteur).
   4. Points descriptifs : qualitative nominale (§ 5.1), ordonnée (§ 5.2), choix multiple (§ 5.3), quantitative (§ 5.4),
      échelle de plusieurs items (§ 5.5).
   Le rapport garde le format habituel { title, sections: [{ title, blocks }] } : une section « académique » garde ses
   blocs d'origine dans _src ; acadRefresh les déplie à chaque affichage en blocs ordinaires et les numérote.
   Blocs de _src : { h, level } titre ; { lazy: () => [points] } points recalculés (libellés, ordre, choix multiples) ;
   { pf: () => texte } paragraphe recalculé ; { tf: () => tableau } tableau recalculé ; tout autre bloc est repris tel quel. */

Object.assign(REFKEY, { shapiro: 'Shapiro SS', royston: 'Royston P', freedman: 'Freedman D', feldt: 'Feldt LS' });

/* ===== Réglages (mémorisés dans le navigateur) ===== */
const ACAD_KEY = 'palu_acad';
const ACAD = (() => { let s = {}; try { s = JSON.parse(localStorage.getItem(ACAD_KEY) || '{}'); } catch (e) { } const A = Object.assign({ mode: 'article', chap: '', t0: 1, f0: 1, font: 'tnr12', figFont: 'word', figCol: 'couleur', figLeg: 'bottom', toc: '1', real: '', sig: '', rcode: 'auto' }, s); delete A.src; if (!A.srcBy || typeof A.srcBy !== 'object') A.srcBy = {};
  ['pt', 'lab', 'ord', 'multi', 'titles', 'vlab', 'xls'].forEach(k => { if (!A[k] || typeof A[k] !== 'object') A[k] = {}; }); return A; })();
const acadSave = () => { try { localStorage.setItem(ACAD_KEY, JSON.stringify(ACAD)); } catch (e) { } };
let ACAD_GEN = 0; const ACAD_OPEN = new Set();

/* ===== Règles de rédaction (§ 7) ===== */
const aFr = () => LANG === 'fr';
const aQ = s => aFr() ? `« ${s} »` : `"${s}"`;
// Points de pourcentage : singulier quand la valeur affichée est inférieure à 2 en valeur absolue
const aPts = (v, d = 1, long) => Math.abs(+(+v).toFixed(d)) < 2 ? (long ? L('point de pourcentage', 'percentage point') : L('point', 'percentage point')) : (long ? L('points de pourcentage', 'percentage points') : L('points', 'percentage points'));
// Pourcentage débarrassé du bruit de calcul (100 × 69/240 = 28,749999… → 28,75), pour que l'arrondi de la valeur vraie soit juste (28,8) et identique à R
const aP100 = x => +(100 * x).toPrecision(12);
const aPc = (x, d = 1) => Number.isFinite(x) ? fmt(aP100(x), d) + (aFr() ? ' %' : '%') : '–';
const aCI = (lo, hi, d = 1, sep = '–') => Number.isFinite(lo) && Number.isFinite(hi) ? `${fmt(100 * lo, d)}${sep}${fmt(100 * hi, d)}` : '–';
// p : deux chiffres significatifs, trois décimales au plus ; jamais « p = 0,000 »
const aP = p => { if (!Number.isFinite(p)) return 'p = –'; if (p < 0.001) return aFr() ? 'p < 0,001' : 'p < 0.001'; const d = Math.min(3, Math.max(2, 1 - Math.floor(Math.log10(p)))), r = +p.toFixed(d); return r >= 1 ? (aFr() ? 'p > 0,99' : 'p > 0.99') : 'p = ' + fmt(r, d); };
const aSemi = () => aFr() ? ' ; ' : '; ';
const aDec = x => { let d = 0; for (const v of x.slice(0, 3000)) { const s = String(v), k = s.includes('.') && !/e/i.test(s) ? s.split('.')[1].length : 0; if (k > d) d = k; } return Math.min(d, 3); };
const aRawNorm = s => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z ]/g, ' ').replace(/\s+/g, ' ').trim();
const aOr = (a, b) => `${aQ(a)}${L(' ou ', ' or ')}${aQ(b)}`;
// « Autre » et « Non précisé » sont placés en fin de tableau
const aIsOther = s => /^(autres?|other|others|divers|non precise(e|s|es)?|non renseigne(e|s|es)?|nsp|ne sait pas|ne sais pas|inconnue?|unknown|not specified|dont know|no answer|sans reponse)$/.test(aRawNorm(s));
const aFilled = v => !isMiss(v) && String(v).trim() !== '';

/* ===== Libellés des variables (modifiables ; repris du dictionnaire s'il existe) ===== */
const acadLab = c => (ACAD.lab[norm(c.key)] || '').trim() || c._defLab || c.name;
// Libellés des modalités (modifiables ; repris de la feuille « choices » d'un formulaire XLSForm Kobo s'il est importé)
const acadVal = (c, v) => { const m = c && ACAD.vlab[norm(c.key)], s = String(v); return (m && String(m[s] || '').trim()) || s; };
// Choix multiple : libellé de la question et de chacune de ses options
const acadMQ = g => g.col ? acadLab(g.col) : (ACAD.lab[norm(g.key)] || '').trim() || g.name;
const acadMOpt = (g, opt) => g.kind === 'b' ? ((g.optCol && g.optCol[opt] && (ACAD.lab[norm(g.optCol[opt].key)] || '').trim()) || acadVal({ key: g.key }, opt)) : acadVal(g.col, opt);

/* ===== Graphiques des points ===== */
const acadFigBox = (id, h) => `<div class="chart" style="height:${h}px"><canvas id="${id}"></canvas></div>`;
// Palette séquentielle (du clair au foncé) pour une échelle ordonnée
const acadSeq = k => Array.from({ length: k }, (_, i) => { const t = k < 2 ? 1 : i / (k - 1), a = [188, 212, 235], b = [8, 48, 107]; return `rgb(${a.map((v, j) => Math.round(v + t * (b[j] - v))).join(',')})`; });
// Barres horizontales (triées ou dans l'ordre de l'échelle), étiquettes « n (x,x %) »
// pct : enquête pondérée, barres en pourcentages pondérés (effectif non pondéré entre parenthèses)
function acadBarH(id, st, name, colors, pct) { const lab = st.map(q => pct ? `${aPc(q.p)} (n = ${fmt(q.n, 0)})` : `${fmt(q.n, 0)} (${aPc(q.p)})`), val = q => pct ? 100 * q.p : q.n, mx = Math.max(...st.map(val)), axT = pct ? L('Pourcentage pondéré (%)', 'Weighted percentage (%)') : L('Effectif', 'Count');
  mkChart(id, { type: 'bar', data: { labels: st.map(q => q.m), datasets: [{ label: axT, data: st.map(val), backgroundColor: colors || COL.main, barPercentage: 0.7, categoryPercentage: 0.85 }] },
    options: Object.assign(baseOpts('', axT), { indexAxis: 'y', interaction: { mode: 'nearest', intersect: true }, plugins: { legend: { display: false }, tooltip: { callbacks: { label: c => lab[c.dataIndex] } } },
      scales: { x: { beginAtZero: true, suggestedMax: mx * 1.3, title: { display: true, text: axT }, ticks: { callback: v => fmt(v, 0) } }, y: { grid: { display: false } } } }),
    plugins: [{ id: 'acLab', afterDatasetsDraw(ch) { const x = ch.ctx; x.save(); x.font = '11px sans-serif'; x.fillStyle = '#222'; x.textBaseline = 'middle'; ch.getDatasetMeta(0).data.forEach((el, i) => x.fillText(lab[i], el.x + 5, el.y)); x.restore(); } }] }, { caption: name }); }
// Graduations lisibles : séparateur de milliers, décimales seulement si nécessaires
const acadTick = v => fmt(v, Number.isInteger(+(+v).toFixed(6)) ? 0 : Math.abs(v) < 1 ? 2 : 1);
// Histogramme sur un axe numérique continu : classes de même largeur (Freedman-Diaconis), graduations avec séparateur de milliers
function acadHist(id, x, name, k) { const d = describe(x), w = (d.max - d.min) / k || 1, cnt = new Array(k).fill(0); x.forEach(a => cnt[Math.min(k - 1, Math.floor((a - d.min) / w))]++);
  const dg = w < 1 ? 2 : w < 10 ? 1 : 0;
  mkChart(id, { type: 'bar', data: { datasets: [{ label: L('Effectif', 'Count'), data: cnt.map((c, i) => ({ x: d.min + (i + 0.5) * w, y: c })), backgroundColor: COL.main, borderColor: '#fff', borderWidth: 1, barPercentage: 1, categoryPercentage: 1, grouped: false }] },
    options: Object.assign(baseOpts(L('Effectif', 'Count'), name), { plugins: { legend: { display: false }, tooltip: { callbacks: { title: it => { const i = it[0].dataIndex; return `${fmt(d.min + i * w, dg)} – ${fmt(d.min + (i + 1) * w, dg)}`; } } } },
      scales: { x: { type: 'linear', min: d.min, max: d.max, offset: false, title: { display: true, text: name }, ticks: { maxTicksLimit: 9, callback: acadTick } }, y: { beginAtZero: true, title: { display: true, text: L('Effectif', 'Count') }, ticks: { callback: v => fmt(v, 0) } } } }) }, { caption: name }); }
// Variable entière à peu de valeurs : une barre par valeur, la (ou les) barre(s) de la médiane en foncé
function acadIntBar(id, x, name, med) { const lo = Math.min(...x), hi = Math.max(...x), vals = Array.from({ length: hi - lo + 1 }, (_, i) => lo + i), cnt = vals.map(v => x.filter(a => a === v).length), n = x.length;
  const isMed = v => v === Math.floor(med) || v === Math.ceil(med), lab = cnt.map(c => `${fmt(c, 0)} (${aPc(c / n)})`);
  mkChart(id, { type: 'bar', data: { labels: vals.map(v => fmt(v, 0)), datasets: [{ label: L('Effectif', 'Count'), data: cnt, backgroundColor: vals.map(v => isMed(v) ? COL.sec : COL.main), barPercentage: 0.85, categoryPercentage: 0.9 }] },
    options: Object.assign(baseOpts(L('Effectif', 'Count'), name), { plugins: { legend: { display: false }, tooltip: { callbacks: { label: c => lab[c.dataIndex] + (isMed(vals[c.dataIndex]) ? L(' ; médiane', '; median') : '') } } },
      scales: { x: { title: { display: true, text: name }, grid: { display: false } }, y: { beginAtZero: true, title: { display: true, text: L('Effectif', 'Count') }, ticks: { callback: v => fmt(v, 0) } } } }) }, { caption: name }); }

/* ===== Constructeurs de points =====
   Chacun renvoie { id, titre, level, resultats: [phrases], table, fig, prudence: [phrases], def, procs, refs, ord? }.
   def : forme montrée par défaut en mode article ('table' ou 'fig') ; ord : réglage de l'ordre des modalités. */
const acadPoint = o => Object.assign({ level: 3, resultats: [], prudence: [], table: null, fig: null, def: 'table', procs: [], refs: [] }, o);
// Proportion d'une modalité : Wilson, ou pondérée selon le plan de sondage
function acadProp(ids, hit, S) { const n = ids.filter(hit).length, N = ids.length;
  if (S) { const sp = svyDeff(ids.map(i => hit(i) ? 1 : 0), ids.map(i => S.w ? S.w[i] : 1), S.cl ? ids.map(i => S.cl[i]) : null, S.st ? ids.map(i => S.st[i]) : null, S.N, svyPadOf(S, ids)); return { n, p: sp.p, lo: sp.lo, hi: sp.hi, se: sp.se, deff: sp.deff, wor: sp.wor, N: sp.N }; }
  const [lo, hi] = wilson(n, N); return { n, p: n / N, lo, hi }; }
const acadIds = (raw, S) => raw.map((_, i) => i).filter(i => aFilled(raw[i]) && (!S || ((!S.w || Number.isFinite(S.w[i])) && (!S.cl || S.cl[i]))));
const acadMissNote = m => m ? L(`Données manquantes : ${fmt(m, 0)} (exclues).`, `Missing data: ${fmt(m, 0)} (excluded).`) : '';
// Effet de plan (étape B4c) : colonnes du tableau, note, phrase si deff > 2, procédures pour les Méthodes
const acadDeffCells = (q, N) => Number.isFinite(q.deff) ? [bF(q.deff, 2), fmt(N / q.deff, 0)] : ['–', '–'];
function acadDeffInfo(st, ids, S, N) { if (!S) return { note: '', txt: '', procs: [] }; const ok = st.filter(q => Number.isFinite(q.deff)); if (!ok.length) return { note: '', txt: '', procs: [] };
  const wor = ok[0].wor, mx = ok.reduce((b, q) => q.deff > b.deff ? q : b, ok[0]), kish = S.w && !S.cl ? kishDeff(ids.map(i => S.w[i])) : NaN;
  const NN = ok[0].N, note = L(`Effet de plan : variance pondérée rapportée à celle d'un tirage aléatoire simple de même taille ${wor ? `sans remise dans une population de ${fmt(NN, 0)} personnes` : 'avec remise'} ; n effectif = n / effet de plan.`, `Design effect: weighted variance relative to that of a simple random sample of the same size drawn ${wor ? `without replacement from a population of ${fmt(NN, 0)}` : 'with replacement'}; effective n = n / design effect.`)
    + (Number.isFinite(kish) ? ' ' + L(`Effet de plan dû aux seuls poids (approximation de Kish, 1 + CV² des poids) : ${bF(kish, 2)}.`, `Design effect due to weights alone (Kish approximation, 1 + CV² of weights): ${bF(kish, 2)}.`) : '');
  const txt = mx.deff > 2 ? L(`L'effet de plan dépassait 2 (maximum : ${bF(mx.deff, 2)} pour ${aQ(esc(mx.m))}) : avec n = ${fmt(N, 0)}, la précision de ce pourcentage équivalait à celle d'un tirage aléatoire simple d'environ ${fmt(N / mx.deff, 0)} personnes (taille effective).`, `The design effect exceeded 2 (maximum: ${bF(mx.deff, 2)} for ${aQ(esc(mx.m))}): with n = ${fmt(N, 0)}, the precision of this percentage was that of a simple random sample of about ${fmt(N / mx.deff, 0)} people (effective size).`) : '';
  return { note, txt, procs: [wor ? 'deffWor' : 'deffWr'].concat(Number.isFinite(kish) ? ['kish'] : [], !wor && Number.isFinite(S.N) ? ['deffNbad'] : []) }; }
// Liste des variables pour la traçabilité : chaque choix multiple sous la même forme, « question (choix multiple : options) »
function acadVarList(cols) { const MG = acadMultiGroups(cols), done = new Set(), out = [];
  cols.forEach(c => { const g = MG.byKey[c.key]; if (!g) return out.push(esc(c.name)); if (done.has(g.key)) return; done.add(g.key); out.push(`${esc(g.col ? g.col.name : g.name)} (${L('choix multiple : ', 'multiple choice: ')}${g.opts.map(esc).join(', ')})`); });
  return out.join(', '); }
// Règle de présentation (Méthodes) : la même pour toutes les variables d'un même type ; l'auteur peut changer la forme d'un point
const acadPresRule = () => (acadQuantGrouped() ? L('Les variables quantitatives sont résumées dans un seul tableau descriptif (une ligne par variable), et chacune est illustrée par sa figure. ', 'Quantitative variables are summarised in a single descriptive table (one row per variable), and each is illustrated by its figure. ') : '') + (ACAD.mode === 'memoire' ? L('Présentation : chaque variable est présentée par un tableau et une figure (mode mémoire).', 'Presentation: each variable is shown in a table and a figure (thesis mode).')
  : L('Présentation : les variables qualitatives (binaires, nominales, ordinales et à choix multiple) sont présentées en tableau (effectifs, pourcentages et intervalles de confiance) ; les variables quantitatives en tableau (indicateurs de position, de dispersion et de forme) et en figure (distribution) ; en analyse bivariée, un tableau récapitulatif regroupe les tests et chaque variable est illustrée par une figure.', 'Presentation: categorical variables (binary, nominal, ordinal and multiple choice) are shown in tables (counts, percentages and confidence intervals); quantitative variables in a table (location, dispersion and shape) and a figure (distribution); in bivariate analysis, a summary table gathers the tests and each variable is illustrated by a figure.'));
const acadPctNote = S => S ? L('Effectifs non pondérés ; pourcentages et IC 95 % pondérés, tenant compte du plan de sondage.', 'Unweighted counts; weighted percentages and 95% CI accounting for the survey design.') : L('IC 95 % : intervalle de confiance à 95 % de Wilson.', '95% CI: Wilson 95% confidence interval.');

// § 5.1 Variable qualitative nominale. o.svy = { w, cl, st } (tableaux par observation) pour des pourcentages pondérés.
function ptDescQual(c, o = {}) { const fr = aFr(), S = o.svy || null, raw = c.raw, ids = acadIds(raw, S), N = ids.length, nMiss = raw.filter(v => !aFilled(v)).length; if (!N) return null;
  const cnt = {}; ids.forEach(i => { const k = String(raw[i]).trim(); cnt[k] = (cnt[k] || 0) + 1; });
  let mods = Object.keys(cnt).sort((a, b) => (aIsOther(a) - aIsOther(b)) || (cnt[b] - cnt[a]) || a.localeCompare(b, LANG)); const all = mods.slice(), OTH = L('Autres modalités', 'Other categories'); let keep = null;
  if (mods.length > 16) { keep = new Set(mods.filter(m => !aIsOther(m)).slice(0, 15)); mods = [...keep, OTH]; }
  const inM = (i, m) => { const k = String(raw[i]).trim(); return m === OTH ? !keep.has(k) : k === m; };
  const st = mods.map(m => Object.assign({ m, raw: m }, acadProp(ids, i => inM(i, m), S))); st.forEach(q => { if (q.m !== OTH) q.m = acadVal(c, q.m); });
  // Enquête pondérée : modalités triées par pourcentage pondéré décroissant (« Autre », « Non précisé » et les modalités regroupées restent en dernier)
  if (S) st.sort((a, b) => ((a.raw === OTH) - (b.raw === OTH)) || (aIsOther(a.raw) - aIsOther(b.raw)) || (b.p - a.p));
  const DI = acadDeffInfo(st, ids, S, N), dc = q => S ? acadDeffCells(q, N) : [], d0 = S ? ['', ''] : [];
  const name = esc(o.nm || acadLab(c)), rows = st.map(q => [esc(q.m), fmt(q.n, 0), fmt(aP100(q.p), 1), aCI(q.lo, q.hi, 1, ' – ')].concat(dc(q))).concat([[`<b>${L('Total', 'Total')}</b>`, `<b>${fmt(N, 0)}</b>`, `<b>${fmt(100, 1)}</b>`, ''].concat(d0)]);
  const note = [acadPctNote(S), DI.note, L('Les pourcentages peuvent ne pas totaliser 100 en raison des arrondis.', 'Percentages may not total 100 because of rounding.'), acadMissNote(nMiss), keep ? L(`${Object.keys(cnt).length - keep.size} modalités peu fréquentes regroupées.`, `${Object.keys(cnt).length - keep.size} infrequent categories grouped.`) : ''].filter(Boolean).join(' ');
  const top = st.filter(q => q.raw !== OTH && !aIsOther(q.raw)).sort((a, b) => b.p - a.p), t1 = top[0], t2 = top[1]; let r1;
  if (!t1) r1 = L(`Aucune modalité informative n'a été relevée pour ${aQ(name)}.`, `No informative category was recorded for ${aQ(name)}.`);
  else if (st.length === 1) r1 = L(`Toutes les observations renseignées (n = ${fmt(N, 0)}) présentaient la modalité ${aQ(esc(t1.m))} pour ${aQ(name)}.`, `All observations with data (n = ${fmt(N, 0)}) had the category ${aQ(esc(t1.m))} for ${aQ(name)}.`);
  else if (t2 && Math.abs(t1.p - t2.p) < 1e-12) r1 = L(`Pour ${aQ(name)}, les modalités ${aQ(esc(t1.m))} et ${aQ(esc(t2.m))} étaient les plus fréquentes (${aPc(t1.p)} chacune).`, `For ${aQ(name)}, the categories ${aQ(esc(t1.m))} and ${aQ(esc(t2.m))} were the most frequent (${aPc(t1.p)} each).`);
  else r1 = fr ? `Pour ${aQ(name)}, la modalité la plus fréquente était ${aQ(esc(t1.m))} (${aPc(t1.p)} ; IC 95 % : ${aCI(t1.lo, t1.hi)})${t2 ? `, suivie de ${aQ(esc(t2.m))} (${aPc(t2.p)})` : ''}.` : `For ${aQ(name)}, the most frequent category was ${aQ(esc(t1.m))} (${aPc(t1.p)}; 95% CI: ${aCI(t1.lo, t1.hi)})${t2 ? `, followed by ${aQ(esc(t2.m))} (${aPc(t2.p)})` : ''}.`;
  const id = (o.pre || 'ac') + '_q_' + norm(c.key), cap = `${L('Répartition selon', 'Distribution by')} ${aQ(name)} (n = ${fmt(N, 0)})`;
  return acadPoint({ id: (o.pre || 'ac') + ':' + c.key, titre: o.titre || name, level: o.level || 3, resultats: [r1, DI.txt].filter(Boolean), def: 'table',
    table: { caption: cap, head: [name].concat(S ? [L('n (non pondéré)', 'n (unweighted)'), L('% (pondéré)', '% (weighted)')] : ['n', '%'], [L('IC 95 %', '95% CI')], S ? [L('Effet de plan', 'Design effect'), L('n effectif', 'Effective n')] : []), rows, note },
    fig: { id, caption: cap + (S ? L(' ; pourcentages pondérés', '; weighted percentages') : ''), html: acadFigBox(id, Math.max(150, 30 * st.length + 70)), make: () => acadBarH(id, st, o.nm || acadLab(c), null, !!S) },
    ord: all.length >= 2 && all.length <= 15 ? { k: norm(c.key), levels: all, on: false } : null,
    r: { k: 'qual', c, S, N, ids: S ? ids : null, rows: st.map(q => ({ raw: q.raw, m: q.m, n: q.n, p: q.p, lo: q.lo, hi: q.hi, se: q.se, deff: q.deff, wor: q.wor })), keep: keep ? [...keep] : null, oth: OTH, head: [name].concat(S ? [L('n (non pondéré)', 'n (unweighted)'), L('% (pondéré)', '% (weighted)')] : ['n', '%'], [L('IC 95 %', '95% CI')], S ? [L('Effet de plan', 'Design effect'), L('n effectif', 'Effective n')] : []) },
    procs: [S ? 'freqSvy' : 'freq'].concat(DI.procs), refs: [S ? 'lumley' : 'wilson'].concat(DI.procs.length ? ['kish65'] : []) }); }

// § 5.2 Ordre d'une variable ordonnée : échelle reconnue (Likert, fréquence, niveau…), type « ordinale » du projet, ou ordre choisi par l'utilisateur
// Classes de rang (quintiles Q1…Q5, tertiles T1…T3, quartiles, déciles) : ordre naturel des numéros ; la première classe sert de référence
function acadQuantOrder(u) { const R = /^(q|t|quintile|quartile|tertile|tercile|d[ée]cile|quantile)\s*[-_]?\s*(\d{1,2})$/i, m = u.map(v => String(v).trim().match(R)); if (u.length < 2 || m.some(x => !x)) return null;
  const k = m.map(x => +x[2]); if (new Set(m.map(x => x[1].toLowerCase())).size > 1 || new Set(k).size !== k.length || Math.min(...k) < 1 || Math.max(...k) > 10) return null;
  const num = v => +String(v).trim().match(R)[2]; return u.slice().sort((a, b) => num(a) - num(b)); }
function acadOrd(c) { const k = norm(c.key), ov = ACAD.ord[k]; if (ov && ov.on === false) return null;
  const lab = c.type === 'ord' && c.levels && c.v ? c.v.map(v => Number.isFinite(v) ? String(c.levels[v - 1]) : null) : c.raw.map(v => aFilled(v) ? String(v).trim() : null);
  const u = [...new Set(lab.filter(x => x !== null))]; if (u.length < 2) return null; let base = null;
  if (c.type === 'ord' && c.levels) base = c.levels.map(String).filter(l => u.includes(l));
  else if (c.type === 'ord') base = u.slice().sort((a, b) => numv(a) - numv(b));
  else if (['cat', 'text', 'bin'].includes(c.type) && typeof likertOf === 'function') { const S = likertOf(c.raw); if (S) base = u.slice().sort((a, b) => likIndex(S, a) - likIndex(S, b)); }
  if (!base && ['cat', 'text'].includes(c.type)) base = acadQuantOrder(u);
  if (!base && !(ov && ov.on)) return null;
  let levels = base || u.slice().sort((a, b) => lab.filter(x => x === b).length - lab.filter(x => x === a).length);
  if (ov && Array.isArray(ov.levels)) levels = ov.levels.filter(l => u.includes(l)).concat(levels.filter(l => !ov.levels.includes(l)));
  return { levels, lab, k }; }
function ptDescOrd(c, info, o = {}) { const fr = aFr(), S = o.svy || null, { levels, lab } = info, ids = acadIds(lab.map(v => v === null ? '' : v), S).filter(i => levels.includes(lab[i])), N = ids.length; if (!N) return null;
  const nMiss = lab.length - N, k = levels.length, st = levels.map(m => Object.assign({ m }, acadProp(ids, i => lab[i] === m, S)));
  // % cumulé : effectif cumulé / n (sans pondération), pour éviter les erreurs d'arrondi d'une somme de pourcentages (78,75 % → 78,8 et non 78,7)
  let cum = 0, cn = 0; st.forEach(q => { cn += q.n; cum = S ? cum + q.p : cn / N; q.cum = cum; q.m = acadVal(c, q.m); });
  const DI = acadDeffInfo(st, ids, S, N), dc = q => S ? acadDeffCells(q, N) : [], d0 = S ? ['', ''] : [];
  const name = esc(acadLab(c)), rows = st.map(q => [esc(q.m), fmt(q.n, 0), fmt(aP100(q.p), 1), aCI(q.lo, q.hi, 1, ' – '), fmt(aP100(Math.min(q.cum, 1)), 1)].concat(dc(q))).concat([[`<b>${L('Total', 'Total')}</b>`, `<b>${fmt(N, 0)}</b>`, `<b>${fmt(100, 1)}</b>`, '', ''].concat(d0)]);
  const mode = st.reduce((b, q) => q.p > b.p ? q : b, st[0]), med = st.find(q => q.cum >= 0.5 - 1e-12) || st[k - 1], topL = k >= 4 ? st.slice(-2) : st.slice(-1), pTop = topL.reduce((s, q) => s + q.p, 0);
  const topTxt = topL.length === 2 ? aOr(esc(topL[0].m), esc(topL[1].m)) : aQ(esc(topL[0].m));
  // « Au total, … ont déclaré » : seulement pour une échelle de Likert (réponses déclarées) ; sinon (classes de rang, niveaux) : modalité la plus fréquente et médiane
  const lik = typeof likertOf === 'function' && !!(likertOf(c.raw) || (c.levels && likertOf(c.levels.map(String))));
  // Quintiles d'un indice composite : effectifs proches par construction, pas de « modalité la plus fréquente »
  const qIdx = c.idxInfo && c.key === c.idxInfo.qKey, qN = st.map(q => `${esc(q.m)}${L(' : ', ': ')}${fmt(q.n, 0)}`).join(aSemi());
  const r1 = qIdx ? L(`Pour ${aQ(name)}, les ${fmt(N, 0)} observations étaient réparties, par construction, en quintiles d'effectifs proches (${qN}).`, `For ${aQ(name)}, the ${fmt(N, 0)} observations were split, by construction, into quintiles of similar size (${qN}).`) : !lik ? L(`Pour ${aQ(name)}, la modalité la plus fréquente était ${aQ(esc(mode.m))} (${aPc(mode.p)} ; IC 95 % : ${aCI(mode.lo, mode.hi)}). La médiane se situait à ${aQ(esc(med.m))}.`, `For ${aQ(name)}, the most frequent category was ${aQ(esc(mode.m))} (${aPc(mode.p)}; 95% CI: ${aCI(mode.lo, mode.hi)}). The median was ${aQ(esc(med.m))}.`)
    : fr ? `Pour ${aQ(name)}, au total, ${aPc(pTop)} des répondants ont déclaré ${topTxt} ; la modalité la plus fréquente était ${aQ(esc(mode.m))} (${aPc(mode.p)} ; IC 95 % : ${aCI(mode.lo, mode.hi)}). La médiane se situait à ${aQ(esc(med.m))}.`
    : `For ${aQ(name)}, overall ${aPc(pTop)} of respondents reported ${topTxt}; the most frequent category was ${aQ(esc(mode.m))} (${aPc(mode.p)}; 95% CI: ${aCI(mode.lo, mode.hi)}). The median was ${aQ(esc(med.m))}.`;
  const note = [acadPctNote(S), DI.note, L('Modalités dans l\'ordre de l\'échelle ; % cumulé : part des réponses jusqu\'à la modalité incluse.', 'Categories in scale order; cumulative %: share of answers up to and including the category.'), L('Les pourcentages peuvent ne pas totaliser 100 en raison des arrondis.', 'Percentages may not total 100 because of rounding.'), acadMissNote(nMiss)].filter(Boolean).join(' ');
  const id = (o.pre || 'ac') + '_o_' + norm(c.key), cap = `${L('Répartition selon', 'Distribution by')} ${aQ(name)} (n = ${fmt(N, 0)})`;
  return acadPoint({ id: (o.pre || 'ac') + ':' + c.key, titre: o.titre || name, level: o.level || 3, resultats: [r1, DI.txt].filter(Boolean), def: 'table',
    table: { caption: cap, head: [name].concat(S ? [L('n (non pondéré)', 'n (unweighted)'), L('% (pondéré)', '% (weighted)')] : ['n', '%'], [L('IC 95 %', '95% CI'), S ? L('% cumulé (pondéré)', 'Cumulative % (weighted)') : L('% cumulé', 'Cumulative %')], S ? [L('Effet de plan', 'Design effect'), L('n effectif', 'Effective n')] : []), rows, note },
    fig: { id, caption: cap + L(' ; modalités dans l\'ordre de l\'échelle', '; categories in scale order') + (S ? L(' ; pourcentages pondérés', '; weighted percentages') : ''), html: acadFigBox(id, Math.max(150, 30 * k + 70)), make: () => acadBarH(id, st, acadLab(c), acadSeq(k), !!S) },
    ord: { k: info.k, levels, on: true }, r: { k: 'qual', c, S, cum: true, map: rcMap(c.raw, lab), N, ids: S ? ids : null, rows: st.map((q, j) => ({ raw: levels[j], m: q.m, n: q.n, p: q.p, lo: q.lo, hi: q.hi, se: q.se, deff: q.deff, wor: q.wor })), colors: acadSeq(k), head: [name].concat(S ? [L('n (non pondéré)', 'n (unweighted)'), L('% (pondéré)', '% (weighted)')] : ['n', '%'], [L('IC 95 %', '95% CI'), S ? L('% cumulé (pondéré)', 'Cumulative % (weighted)') : L('% cumulé', 'Cumulative %')], S ? [L('Effet de plan', 'Design effect'), L('n effectif', 'Effective n')] : []) },
    procs: ['ord', S ? 'freqSvy' : 'freq'].concat(DI.procs), refs: [S ? 'lumley' : 'wilson'].concat(DI.procs.length ? ['kish65'] : []) }); }

// § 5.3 Questions à choix multiple : (a) une colonne de codes séparés par des espaces (Kobo select_multiple) ;
// (b) des colonnes « question/option » valant 0 ou 1 ; (c) déclaration par l'utilisateur
const MC_TRUE = /^(1|true|vrai|oui|yes)$/i, MC_BOOL = /^(0|1|true|false|vrai|faux|oui|non|yes|no)$/i;
function acadIsMultiAuto(raw) { const v = raw.filter(aFilled).map(x => String(x).trim()); if (v.length < 5) return false; const tk = v.map(x => x.split(/\s+/));
  if (!tk.flat().every(t => /^[a-z0-9_.\-]+$/.test(t))) return false; const multi = tk.filter(t => t.length > 1).length, toks = new Set(tk.flat()), alone = new Set(tk.filter(t => t.length === 1).map(t => t[0]));
  return multi >= 2 && toks.size >= 2 && toks.size <= 40 && alone.size >= 2 && !(typeof likertOf === 'function' && likertOf(raw)); }
function acadMultiGroups(cols) { const used = new Set(), byKey = {}, G = {};
  cols.forEach(c => { const m = String(c.name).match(/^(.+?)\s*\/\s*([^\/]+)$/); if (m && c.raw.every(v => !aFilled(v) || MC_BOOL.test(String(v).trim()))) (G[m[1]] = G[m[1]] || []).push({ c, opt: m[2].trim() }); });
  Object.entries(G).forEach(([q, mem]) => { if (mem.length < 2) return; const g = { key: 'mc_' + norm(q), name: q, kind: 'b', n: mem[0].c.raw.length, opts: mem.map(x => x.opt), optCol: Object.fromEntries(mem.map(x => [x.opt, x.c])),
      sets: mem[0].c.raw.map((_, i) => mem.some(x => aFilled(x.c.raw[i])) ? new Set(mem.filter(x => MC_TRUE.test(String(x.c.raw[i]).trim())).map(x => x.opt)) : null) };
    mem.forEach(x => { used.add(x.c.key); byKey[x.c.key] = g; }); cols.filter(c => String(c.name).trim() === q).forEach(c => { used.add(c.key); byKey[c.key] = g; }); });
  cols.forEach(c => { if (used.has(c.key) || !['cat', 'text'].includes(c.type)) return; const dec = ACAD.multi[norm(c.key)]; if (dec === false || !(dec === true || acadIsMultiAuto(c.raw))) return;
    const sets = c.raw.map(v => aFilled(v) ? new Set(String(v).trim().split(/[\s,;]+/).filter(Boolean)) : null), opts = [...new Set(sets.filter(Boolean).flatMap(s => [...s]))];
    const g = { key: c.key, col: c, name: null, kind: dec === true ? 'c' : 'a', n: c.raw.length, opts, sets }; used.add(c.key); byKey[c.key] = g; });
  return { used, byKey }; }
function ptDescMulti(g, o = {}) { const fr = aFr(), name = esc(acadMQ(g)), ids = g.sets.map((s, i) => s ? i : -1).filter(i => i >= 0), N = ids.length; if (!N) return null;
  const st = g.opts.map(m => { const n = ids.filter(i => g.sets[i].has(m)).length, [lo, hi] = wilson(n, N); return { m: acadMOpt(g, m), o: m, n, p: n / N, lo, hi }; }).sort((a, b) => b.n - a.n || a.m.localeCompare(b.m)), C = st.reduce((s, q) => s + q.n, 0);
  const rows = st.map(q => [esc(q.m), fmt(q.n, 0), fmt(aP100(q.p), 1), aCI(q.lo, q.hi, 1, ' – ')]).concat([[`<b>${L('Total des citations', 'Total mentions')}</b>`, `<b>${fmt(C, 0)}</b>`, '', '']]);
  const t1 = st[0], r1 = fr ? `Pour ${aQ(name)}, les ${fmt(N, 0)} répondants ont donné ${fmt(C, 0)} réponses ; l'option la plus citée était ${aQ(esc(t1.m))} (${aPc(t1.p)} des répondants ; IC 95 % : ${aCI(t1.lo, t1.hi)})${st[1] ? `, suivie de ${aQ(esc(st[1].m))} (${aPc(st[1].p)})` : ''}.`
    : `For ${aQ(name)}, the ${fmt(N, 0)} respondents gave ${fmt(C, 0)} answers; the most cited option was ${aQ(esc(t1.m))} (${aPc(t1.p)} of respondents; 95% CI: ${aCI(t1.lo, t1.hi)})${st[1] ? `, followed by ${aQ(esc(st[1].m))} (${aPc(st[1].p)})` : ''}.`;
  const note = [L('Plusieurs réponses possibles ; le total dépasse 100 %.', 'Several answers possible; the total exceeds 100%.'), L('% des répondants à la question ; IC 95 % de Wilson.', '% of respondents to the question; Wilson 95% CI.'), acadMissNote(g.n - N), o.svy ? L('Description non pondérée.', 'Unweighted description.') : ''].filter(Boolean).join(' ');
  const id = (o.pre || 'ac') + '_m_' + norm(g.key), cap = `${L('Réponses à la question à choix multiple', 'Answers to the multiple-choice question')} ${aQ(name)} (n = ${fmt(N, 0)} ${L('répondants', 'respondents')})`;
  return acadPoint({ id: (o.pre || 'ac') + ':' + g.key, titre: o.titre || name, level: o.level || 3, resultats: [r1], def: 'table',
    table: { caption: cap, head: [L('Option', 'Option'), 'n', L('% des répondants', '% of respondents'), L('IC 95 %', '95% CI')], rows, note },
    fig: { id, caption: cap, html: acadFigBox(id, Math.max(150, 30 * st.length + 70)), make: () => acadBarH(id, st, acadMQ(g)) },
    r: { k: 'multi', g, rows: st.map(q => ({ o: q.o, m: q.m, n: q.n, p: q.p, lo: q.lo, hi: q.hi })), head: [L('Option', 'Option'), 'n', L('% des répondants', '% of respondents'), L('IC 95 %', '95% CI')] }, procs: ['multi'], refs: ['wilson'] }); }

// § 5.4 Variable quantitative : moyenne ± ET si |asymétrie| ≤ 1, sinon médiane [EIQ] ; Shapiro-Wilk si n ≤ 5 000 ;
// histogramme de Freedman-Diaconis, ou barres par valeur pour une variable entière à peu de valeurs (≤ 21)
function ptDescQuant(c, o = {}) { const fr = aFr(), x = c.raw.map(numv).filter(Number.isFinite), N = x.length, nMiss = c.raw.length - N; if (N < 3) return null;
  const d = describe(x), dd = aDec(x), sym = Math.abs(d.skew) <= 1, sw = N <= 5000 ? shapiroWilk(x) : null, k = Math.min(60, nclassFD(x)), rawName = acadLab(c), name = esc(rawName);
  const isInt = x.every(Number.isInteger) && d.max - d.min <= 20 && d.max > d.min;
  const amt = amtDec(x, 1) === 0, fq = v => fmt(v, amt ? 0 : Math.abs(v * Math.pow(10, dd) - Math.round(v * Math.pow(10, dd))) < 1e-9 ? dd : dd + 1), fm = v => fmt(v, amt ? 0 : dd + 1), sk = bF(d.skew, 2), kt = bF(d.kurt, 2);
  const swTxt = sw ? (fr ? `test de Shapiro-Wilk : W = ${fmt(sw.W, 3)} ; ${aP(sw.p)}` : `Shapiro-Wilk test: W = ${fmt(sw.W, 3)}; ${aP(sw.p)}`) : '';
  // Étape B2b (avenant n° 1, § 2.3) : IC 95 % exact de la médiane (statistiques d'ordre, loi binomiale) ; IC 95 % de la moyenne (loi de Student)
  const mc = medianCI(x), mci = mc ? `${L('IC 95 % : ', '95% CI: ')}${fq(mc.lo)}–${fq(mc.hi)}${aSemi()}` : '', mn = N > 1 ? meanCI(x) : null, mni = mn ? `${L('IC 95 % : ', '95% CI: ')}${fm(mn.lo)}–${fm(mn.hi)}${aSemi()}` : '';
  const r1 = sym ? (fr ? `Pour ${aQ(name)}, la moyenne était de ${fm(d.mean)} (${mni}écart-type : ${fm(d.sd)} ; étendue : ${fq(d.min)}–${fq(d.max)} ; n = ${fmt(N, 0)}).` : `For ${aQ(name)}, the mean was ${fm(d.mean)} (${mni}standard deviation: ${fm(d.sd)}; range: ${fq(d.min)}–${fq(d.max)}; n = ${fmt(N, 0)}).`)
      + (amt && mc ? ' ' + L(`La médiane était de ${fq(d.median)} (${mci}EIQ : ${fq(d.q1)}–${fq(d.q3)}).`, `The median was ${fq(d.median)} (${mci}IQR: ${fq(d.q1)}–${fq(d.q3)}).`) : '')
    : (fr ? `Pour ${aQ(name)}, la médiane était de ${fq(d.median)} (${mci}EIQ : ${fq(d.q1)}–${fq(d.q3)} ; étendue : ${fq(d.min)}–${fq(d.max)} ; n = ${fmt(N, 0)}).` : `For ${aQ(name)}, the median was ${fq(d.median)} (${mci}IQR: ${fq(d.q1)}–${fq(d.q3)}; range: ${fq(d.min)}–${fq(d.max)}; n = ${fmt(N, 0)}).`);
  let r2; if (!sw) r2 = L(`La distribution était ${sym ? 'à peu près symétrique' : 'asymétrique'} (coefficient d'asymétrie : ${sk}) ; ${N > 5000 ? 'au-delà de 5 000 observations, la normalité a été appréciée sur l\'histogramme' : 'le test de normalité n\'a pas pu être calculé'}.`, `The distribution was ${sym ? 'roughly symmetric' : 'skewed'} (skewness: ${sk}); ${N > 5000 ? 'above 5,000 observations, normality was judged from the histogram' : 'the normality test could not be computed'}.`);
  else if (sym) r2 = sw.p >= 0.05 ? L(`La distribution était à peu près symétrique (coefficient d'asymétrie : ${sk}) et compatible avec une loi normale (${swTxt}).`, `The distribution was roughly symmetric (skewness: ${sk}) and compatible with a normal distribution (${swTxt}).`) : L(`La distribution était à peu près symétrique (coefficient d'asymétrie : ${sk}), mais s'écartait de la loi normale (${swTxt}).`, `The distribution was roughly symmetric (skewness: ${sk}) but departed from normality (${swTxt}).`);
  else r2 = sw.p < 0.05 ? L(`La distribution était asymétrique (coefficient d'asymétrie : ${sk}) et s'écartait de la loi normale (${swTxt}).`, `The distribution was skewed (skewness: ${sk}) and departed from normality (${swTxt}).`) : L(`La distribution était asymétrique (coefficient d'asymétrie : ${sk}) ; le test de Shapiro-Wilk, peu puissant sur de petits effectifs, ne mettait pas en évidence d'écart à la loi normale (${swTxt}).`, `The distribution was skewed (skewness: ${sk}); the Shapiro-Wilk test, which has little power in small samples, did not detect a departure from normality (${swTxt}).`);
  // Aplatissement : une phrase seulement si |G2| > 2
  if (Math.abs(d.kurt) > 2) r2 += ' ' + (d.kurt > 2 ? L(`L'aplatissement (G2 = ${kt}) indiquait des queues épaisses : valeurs extrêmes plus fréquentes que dans une loi normale.`, `Kurtosis (G2 = ${kt}) indicated heavy tails: extreme values more frequent than under a normal distribution.`)
    : L(`L'aplatissement (G2 = ${kt}) indiquait une distribution plus aplatie qu'une loi normale (queues minces).`, `Kurtosis (G2 = ${kt}) indicated a flatter distribution than a normal one (light tails).`));
  const id = (o.pre || 'ac') + '_n_' + norm(c.key), cap = `${L('Description de', 'Description of')} ${aQ(name)} (n = ${fmt(N, 0)})`;
  const fcap = isInt ? `${L('Répartition de', 'Distribution of')} ${aQ(name)} ${L('par valeur', 'by value')} (n = ${fmt(N, 0)})${aSemi()}${L('en foncé : médiane', 'dark bar: median')} (${fq(d.median)})` : `${L('Distribution de', 'Distribution of')} ${aQ(name)} (n = ${fmt(N, 0)})${L(' ; classes de Freedman-Diaconis', '; Freedman-Diaconis bins')}`;
  const note = [L('ET : écart-type ; EIQ : écart interquartile ; G1, G2 : asymétrie et aplatissement en excès corrigés pour l\'échantillon (0 pour une loi normale).', 'SD: standard deviation; IQR: interquartile range; G1, G2: sample-adjusted skewness and excess kurtosis (0 for a normal distribution).'), mc ? L(`IC 95 % de la médiane : méthode exacte par les statistiques d'ordre (rangs ${mc.k} et ${N - mc.k + 1}, couverture réelle ${fmt(100 * mc.cover, 1)} %).`, `95% CI of the median: exact order-statistic method (ranks ${mc.k} and ${N - mc.k + 1}, actual coverage ${fmt(100 * mc.cover, 1)}%).`) : '', amt ? L('Montants arrondis à l\'unité.', 'Amounts rounded to the unit.') : '', sw ? L('Normalité : test de Shapiro-Wilk (W et valeur p).', 'Normality: Shapiro-Wilk test (W and p value).') : '', acadMissNote(nMiss), o.svy ? L('Description non pondérée.', 'Unweighted description.') : ''].filter(Boolean).join(' ');
  return acadPoint({ id: (o.pre || 'ac') + ':' + c.key, titre: o.titre || name, level: o.level || 3, resultats: [r1, r2], def: 'both',
    table: { caption: cap, head: [L('Variable', 'Variable'), 'n', L('Moyenne (ET)', 'Mean (SD)'), L('Médiane [EIQ]', 'Median [IQR]'), L('IC 95 % de la médiane', '95% CI of the median'), L('Min–max', 'Min–max'), L('Asymétrie (G1)', 'Skewness (G1)'), L('Aplatissement (G2)', 'Kurtosis (G2)'), 'Shapiro-Wilk'],
      rows: [[name, fmt(N, 0), `${fm(d.mean)} (${fm(d.sd)})`, `${fq(d.median)} [${fq(d.q1)}–${fq(d.q3)}]`, mc ? `${fq(mc.lo)}–${fq(mc.hi)}` : '–', `${fq(d.min)}–${fq(d.max)}`, sk, kt, sw ? `W = ${fmt(sw.W, 3)}${aSemi()}${aP(sw.p)}` : '–']], note },
    fig: { id, caption: fcap, html: acadFigBox(id, 260), make: () => isInt ? acadIntBar(id, x, rawName, d.median) : acadHist(id, x, rawName, k) },
    _q: { name, nMiss, amt, mc: !!mc, sw: !!sw }, r: { k: 'quant', c, name, dd, amt, isInt, nb: k, med: d.median, d, mc, sw, head: [L('Variable', 'Variable'), 'n', L('Moyenne (ET)', 'Mean (SD)'), L('Médiane [EIQ]', 'Median [IQR]'), L('IC 95 % de la médiane', '95% CI of the median'), L('Min–max', 'Min–max'), L('Asymétrie (G1)', 'Skewness (G1)'), L('Aplatissement (G2)', 'Kurtosis (G2)'), 'Shapiro-Wilk'] }, procs: [sym ? 'meanSD' : 'medIQR', sw ? 'shapiro' : 'normGraph', isInt ? 'intBar' : 'fd'].concat(mc && (!sym || amt) ? ['medCI'] : [], sym && mn ? ['meanCI'] : []), refs: ['shapiro', 'royston', 'joanes'].concat(isInt ? [] : ['freedman'], mc && (!sym || amt) ? ['campbell'] : []) }); }

// § 5.5 Échelle de plusieurs items : alpha de Cronbach et IC 95 % de Feldt, corrélation item-reste corrigée, alpha si l'item est supprimé, score
const acadAlphaJudge = a => a >= 0.9 ? L('très élevée (redondance possible entre items)', 'very high (items may be redundant)') : a >= 0.8 ? L('bonne', 'good') : a >= 0.7 ? L('acceptable', 'acceptable') : a >= 0.6 ? L('discutable', 'questionable') : L('insuffisante', 'poor');
function ptScale(e, D, o = {}) { const cr = e.cr; if (!cr) return null; const fr = aFr(), a = cr.alpha, [lo, hi] = alphaFeldt(a, cr.n, cr.k), sc = D.cols.find(c => c.key === e.key), sv = sc ? sc.v.filter(Number.isFinite) : [], ds = describe(sv);
  const labC = e.cols.map(c => acadLab(c)), revK = new Set(e.cols.filter(c => e.rev.includes(c.name)).map(c => c.key)), name = esc((ACAD.lab[norm(e.key)] || '').trim() || e.nom), f2 = v => fmt(v, 2);
  const rows = e.cols.map((c, j) => { const v = c.v.filter(Number.isFinite), dd = describe(v); return [esc(labC[j]) + (revK.has(c.key) ? L(' (inversé)', ' (reversed)') : ''), fmt(v.length, 0), `${f2(dd.mean)} (${f2(dd.sd)})`, f2(cr.items[j].r), fmt(cr.items[j].alphaDel, 3)]; });
  const r1 = (fr ? `La cohérence interne de l'échelle ${aQ(name)} (${cr.k} items ; n = ${fmt(cr.n, 0)}) était ${acadAlphaJudge(a)} (α = ${f2(a)} ; IC 95 % : ${f2(lo)}–${f2(hi)}).` : `The internal consistency of the ${aQ(name)} scale (${cr.k} items; n = ${fmt(cr.n, 0)}) was ${acadAlphaJudge(a)} (α = ${f2(a)}; 95% CI: ${f2(lo)}–${f2(hi)}).`)
    + (ds.n ? (fr ? ` Le score moyen était de ${f2(ds.mean)} (écart-type : ${f2(ds.sd)} ; n = ${fmt(ds.n, 0)}).` : ` The mean score was ${f2(ds.mean)} (standard deviation: ${f2(ds.sd)}; n = ${fmt(ds.n, 0)}).`) : '');
  const weak = e.cols.map((c, j) => ({ l: labC[j], r: cr.items[j].r, ad: cr.items[j].alphaDel })).filter(q => q.r < 0.3 || q.ad > a + 0.01);
  const prud = weak.map(q => fr ? `L'item ${aQ(esc(q.l))} (corrélation item-reste : ${f2(q.r)} ; α sans cet item : ${fmt(q.ad, 3)}) mérite d'être réexaminé.` : `Item ${aQ(esc(q.l))} (item-rest correlation: ${f2(q.r)}; α without this item: ${fmt(q.ad, 3)}) deserves review.`);
  const note = [fr ? `α de Cronbach = ${fmt(a, 3)} (IC 95 % de Feldt : ${fmt(lo, 3)}–${fmt(hi, 3)}), calculé sur les ${fmt(cr.n, 0)} répondants ayant répondu aux ${cr.k} items.` : `Cronbach's α = ${fmt(a, 3)} (Feldt 95% CI: ${fmt(lo, 3)}–${fmt(hi, 3)}), computed on the ${fmt(cr.n, 0)} respondents who answered all ${cr.k} items.`,
    L('Corrélation item-reste corrigée : corrélation de l\'item avec la somme des autres items.', 'Corrected item-rest correlation: correlation of the item with the sum of the other items.'),
    L('Score : moyenne des items, après inversion des items formulés en sens contraire.', 'Score: mean of the items, after reversing reverse-worded items.')].join(' ');
  const id = (o.pre || 'ac') + '_s_' + norm(e.key), cap = `${L('Cohérence interne de l\'échelle', 'Internal consistency of the scale')} ${aQ(name)} (${cr.k} items ; n = ${fmt(cr.n, 0)})`;
  const eL = Object.assign({}, e, { cols: e.cols.map((c, j) => Object.assign({}, c, { name: labC[j] })), rev: e.cols.filter(c => revK.has(c.key)).map(c => acadLab(c)) }), F = typeof figLikert === 'function' ? figLikert(id, eL) : null;
  return acadPoint({ id: (o.pre || 'ac') + ':scale:' + e.key, titre: o.titre || L(`Échelle ${aQ(name)}`, `${aQ(name)} scale`), level: o.level || 3, resultats: [r1], prudence: prud, def: 'table',
    table: { caption: cap, head: [L('Item', 'Item'), 'n', L('Moyenne (ET)', 'Mean (SD)'), L('Corrélation item-reste corrigée', 'Corrected item-rest correlation'), L('α si l\'item est supprimé', 'α if item deleted')], rows, note },
    fig: F ? { id, caption: `${L('Réponses aux items de l\'échelle', 'Answers to the items of the scale')} ${aQ(name)} (${L('barres empilées à 100 %, divergentes', '100% stacked diverging bars')})`, html: acadFigBox(id, Math.max(180, 40 * cr.k + 90)), make: () => F.make() } : null,
    r: { k: 'scale', items: e.cols.map((c, j) => ({ c, lab: labC[j], rev: revK.has(c.key), map: c.v ? rcMap(c.raw, c.v.map(v => Number.isFinite(v) ? String(v) : null)) : null })), head: [L('Item', 'Item'), 'n', L('Moyenne (ET)', 'Mean (SD)'), L('Corrélation item-reste corrigée', 'Corrected item-rest correlation'), L('α si l\'item est supprimé', 'α if item deleted')] },
    procs: ['scale'], refs: ['cronbach', 'feldt'] }); }

// Étape C3c (avenant 6, § 3) : score CAP (items notés 0/1), % du score maximal, niveaux à seuils déclarés, alpha de Cronbach
function ptCap(e, D, o = {}) { const C = e.cap, cr = e.cr, pct = C.pct.filter(Number.isFinite), N = pct.length; if (N < 3) return [];
  const fr = aFr(), d = describe(pct), name = esc((ACAD.lab[norm(e.key)] || '').trim() || e.nom), f1 = v => bF(v, 1), pc = v => `${f1(v)}${fr ? ' %' : '%'}`, th = C.thr;
  const cnt = [1, 2, 3].map(l => C.lvl.filter(v => v === l).length), ci = cnt.map(x => wilson(x, N)), pL = cnt.map(x => x / N);
  const lev = [L('un niveau faible', 'a low level'), L('un niveau moyen', 'a medium level'), L('un bon niveau', 'a good level')];
  const r1 = L(`Le score CAP ${aQ(name)} (${C.k} items notés, bonne réponse = 1 ; n = ${fmt(N, 0)} répondants ayant répondu à tous les items) atteignait en moyenne ${pc(d.mean)} du score maximal (écart-type : ${f1(d.sd)} ; médiane : ${pc(d.median)} ; EIQ : ${f1(d.q1)}–${f1(d.q3)}).`,
    `The KAP score ${aQ(name)} (${C.k} scored items, correct answer = 1; n = ${fmt(N, 0)} respondents who answered all items) reached on average ${pc(d.mean)} of the maximum score (standard deviation: ${f1(d.sd)}; median: ${pc(d.median)}; IQR: ${f1(d.q1)}–${f1(d.q3)}).`);
  const pa = i => `${aPc(pL[i])}${i ? '' : L(' des répondants', ' of respondents')} (${L('IC 95 % : ', '95% CI: ')}${aCI(ci[i][0], ci[i][1])})${i ? ' ' : L(' avaient ', ' had ')}${lev[i]}`;
  const r2 = L(`Selon les seuils de ${th[0]} % et ${th[1]} % du score maximal, ${pa(0)}, ${pa(1)} et ${pa(2)}.`, `With cut-offs of ${th[0]}% and ${th[1]}% of the maximum score, ${pa(0)}, ${pa(1)} and ${pa(2)}.`);
  const it = C.M[0].map((_, j) => { const v = C.M.map(r => r[j]).filter(Number.isFinite); return { j, n: v.length, p: v.length ? v.reduce((s, x) => s + x, 0) / v.length : NaN }; }), lo = it.reduce((a, b) => b.p < a.p ? b : a);
  const res = [r1, r2]; if (cr) { const [aL, aH] = alphaFeldt(cr.alpha, cr.n, cr.k); res.push(L(`La cohérence interne du score était ${acadAlphaJudge(cr.alpha)} (α de Cronbach = ${bF(cr.alpha, 2)} ; IC 95 % : ${bF(aL, 2)}–${bF(aH, 2)}).`, `The internal consistency of the score was ${acadAlphaJudge(cr.alpha)} (Cronbach's α = ${bF(cr.alpha, 2)}; 95% CI: ${bF(aL, 2)}–${bF(aH, 2)}).`)); }
  res.push(L(`L'item le moins bien réussi était ${aQ(esc(e.names[lo.j]))} (${aPc(lo.p)} de bonnes réponses).`, `The least well answered item was ${aQ(esc(e.names[lo.j]))} (${aPc(lo.p)} correct answers).`));
  const prud = [L(`Les seuils de ${th[0]} % et ${th[1]} % sont des seuils conventionnels déclarés par l'auteur : ils ne reposent pas sur une validation et peuvent classer différemment des répondants aux scores proches ; le score en pourcentage est présenté à côté des niveaux.`, `The ${th[0]}% and ${th[1]}% cut-offs are conventional cut-offs stated by the author: they are not based on a validation and may classify respondents with close scores differently; the percentage score is shown alongside the levels.`)];
  if (cr && cr.alpha < 0.7) prud.push(L('Cohérence interne inférieure à 0,70 : les items mesurent peut-être des connaissances distinctes ; interpréter le score global avec prudence.', 'Internal consistency below 0.70: the items may measure distinct knowledge; interpret the overall score with caution.'));
  const id = (o.pre || 'ac') + '_cap_' + norm(e.key), rev = new Set(e.rev);
  const p1 = acadPoint({ id: (o.pre || 'ac') + ':cap:' + e.key, titre: o.titre || L(`Score CAP ${aQ(name)}`, `KAP score ${aQ(name)}`), level: o.level || 3, resultats: res, prudence: prud, def: 'table',
    table: { caption: L(`Niveaux du score CAP ${aQ(name)} (n = ${fmt(N, 0)})`, `Levels of the KAP score ${aQ(name)} (n = ${fmt(N, 0)})`), head: [L('Niveau', 'Level'), 'n', '%', L('IC 95 %', '95% CI')], rows: C.labs.map((l, i) => [esc(l), fmt(cnt[i], 0), bF(100 * pL[i], 1), aCI(ci[i][0], ci[i][1])]),
      note: [L(`Score : nombre de bonnes réponses rapporté aux ${C.k} items, en % du score maximal ; répondants ayant répondu à tous les items.`, `Score: number of correct answers out of ${C.k} items, as % of the maximum score; respondents who answered all items.`), L(`Seuils conventionnels déclarés par l'auteur (${th[0]} % et ${th[1]} %).`, `Conventional cut-offs stated by the author (${th[0]}% and ${th[1]}%).`), L('IC 95 % : Wilson.', '95% CI: Wilson.'), cr ? L(`α de Cronbach = ${fmt(cr.alpha, 3)}.`, `Cronbach's α = ${fmt(cr.alpha, 3)}.`) : ''].filter(Boolean).join(' ') },
    fig: { id, caption: L(`Distribution du score CAP ${aQ(name)} (% du score maximal ; n = ${fmt(N, 0)})`, `Distribution of the KAP score ${aQ(name)} (% of maximum score; n = ${fmt(N, 0)})`), html: acadFigBox(id, 260), make: () => acadIntBar(id, pct.map(v => Math.round(v * C.k / 100)), L('Nombre de bonnes réponses', 'Number of correct answers'), Math.round(d.median * C.k / 100)) },
    procs: ['cap'], refs: ['cronbach', 'feldt', 'wilson'] });
  const p2 = acadPoint({ id: (o.pre || 'ac') + ':capItems:' + e.key, titre: L(`Items du score CAP ${aQ(name)}`, `Items of the KAP score ${aQ(name)}`), level: o.level || 3, def: 'table',
    resultats: [L(`Les bonnes réponses allaient de ${aPc(Math.min(...it.map(q => q.p)))} à ${aPc(Math.max(...it.map(q => q.p)))} selon l'item.`, `Correct answers ranged from ${aPc(Math.min(...it.map(q => q.p)))} to ${aPc(Math.max(...it.map(q => q.p)))} across items.`)],
    table: { caption: L(`Bonnes réponses par item du score CAP ${aQ(name)}`, `Correct answers by item of the KAP score ${aQ(name)}`), head: [L('Item', 'Item'), 'n', L('Bonnes réponses, %', 'Correct answers, %')].concat(cr ? [L('Corrélation item-reste corrigée', 'Corrected item-rest correlation'), L('α si l\'item est supprimé', 'α if item deleted')] : []),
      rows: it.map(q => [esc(e.names[q.j]) + (rev.has(e.names[q.j]) ? L(' (bonne réponse = 0)', ' (correct answer = 0)') : ''), fmt(q.n, 0), bF(100 * q.p, 1)].concat(cr ? [bF(cr.items[q.j].r, 2), fmt(cr.items[q.j].alphaDel, 3)] : [])),
      note: L('Corrélation item-reste corrigée : corrélation de l\'item avec la somme des autres items.', 'Corrected item-rest correlation: correlation of the item with the sum of the other items.') }, procs: ['cap'], refs: [] });
  return [p1, p2]; }

/* ===== Points descriptifs d'une liste de colonnes ===== */
function acadDescPoints(cols, o = {}) { const MG = acadMultiGroups(cols), pts = [], done = new Set();
  const YS = L(' (variable dépendante)', ' (outcome)');
  cols.forEach(c => { let p = null;
    if (MG.used.has(c.key)) { const g = MG.byKey[c.key];
      if (g && g.kind === 'b' && o.yKey === c.key) { const opt = Object.keys(g.optCol).find(k => g.optCol[k] === c), nm = acadMQ(g) + ' : ' + acadMOpt(g, opt), py = ptDescQual(c, Object.assign({}, o, { nm, titre: esc(nm) + YS }));
        if (py) pts.push(py); }
      if (!g || done.has(g.key)) return; done.add(g.key); const pm = ptDescMulti(g, o); if (pm) pts.push(pm); return; }
    else if (['num', 'count', 'pop', 'year'].includes(c.type)) p = ptDescQuant(c, o);
    else { const oi = acadOrd(c); p = oi ? ptDescOrd(c, oi, o) : ptDescQual(c, o); }
    if (p) { if (o.yKey && c.key === o.yKey) p.titre += L(' (variable dépendante)', ' (outcome)'); pts.push(p); } });
  return acadQuantGrouped() ? acadGroupQuant(pts, o) : pts; }
// Thèse, mémoire et article (« Tableau 1 ») : un seul tableau descriptif pour toutes les variables quantitatives (une ligne par variable), placé avant la première ;
// chaque variable garde ses phrases et sa figure (évite un tableau d'une ligne, en paysage, par variable)
let ACAD_NAT_CUR = '';
const acadQuantGrouped = () => ['these', 'memoire', 'article'].includes(ACAD_NAT_CUR);
function acadGroupQuant(pts, o) { const Q = pts.filter(p => p._q && p.table); if (!Q.length) return pts;
  const miss = Q.filter(p => p._q.nMiss).map(p => `${p._q.name} (${fmt(p._q.nMiss, 0)})`), any = k => Q.some(p => p._q[k]);
  const note = [L('ET : écart-type ; EIQ : écart interquartile ; G1, G2 : asymétrie et aplatissement en excès corrigés pour l\'échantillon (0 pour une loi normale).', 'SD: standard deviation; IQR: interquartile range; G1, G2: sample-adjusted skewness and excess kurtosis (0 for a normal distribution).'),
    any('mc') ? L('IC 95 % de la médiane : méthode exacte par les statistiques d\'ordre.', '95% CI of the median: exact order-statistic method.') : '', any('amt') ? L('Montants arrondis à l\'unité.', 'Amounts rounded to the unit.') : '', any('sw') ? L('Normalité : test de Shapiro-Wilk (W et valeur p).', 'Normality: Shapiro-Wilk test (W and p value).') : '',
    miss.length ? L(`Données manquantes (exclues) : ${miss.join(', ')}.`, `Missing data (excluded): ${miss.join(', ')}.`) : '', o.svy ? L('Description non pondérée.', 'Unweighted description.') : ''].filter(Boolean).join(' ');
  const syn = acadPoint({ id: (o.pre || 'ac') + ':quantSynth', titre: L('Variables quantitatives : synthèse descriptive', 'Quantitative variables: descriptive summary'), level: 3, def: 'table',
    resultats: [Q.length > 1 ? L(`Le tableau ci-dessous résume les ${Q.length} variables quantitatives ; chacune est décrite ensuite avec sa figure.`, `The table below summarises the ${Q.length} quantitative variables; each is then described with its figure.`) : L('Le tableau ci-dessous résume la variable quantitative, décrite ensuite avec sa figure.', 'The table below summarises the quantitative variable, then described with its figure.')],
    table: { caption: `${L('Description des variables quantitatives', 'Description of the quantitative variables')} (${Q.length} ${Q.length > 1 ? L('variables', 'variables') : L('variable', 'variable')})`, head: Q[0].table.head, rows: Q.map(p => p.table.rows[0]), note },
    r: Q.every(p => p.r) ? { k: 'quantSynth', items: Q.map(p => p.r), head: Q[0].table.head } : null });
  const out = []; pts.forEach(p => { if (p === Q[0]) out.push(syn); out.push(Q.includes(p) ? Object.assign({}, p, { table: null, def: 'fig' }) : p); }); return out; }
// Points recalculés une seule fois par affichage (les Méthodes et les Résultats partagent le même calcul)
function acadLazy(fn) { let gen = -1, cache = []; return () => { if (gen !== ACAD_GEN) { gen = ACAD_GEN; try { cache = fn(); } catch (e) { console.warn(e); cache = []; } } return cache; }; }
const acadProcs = pts => new Set(pts.flatMap(p => p.procs)), acadRefs = pts => [...new Set(pts.flatMap(p => p.refs))];

/* ===== Section Méthodes (§ 3.1) ===== */
// Phrases sur la description, construites seulement à partir des procédures utilisées par les points
function acadDescMethods(P, svy) { const out = [];
  if (P.has('freq') || P.has('freqSvy')) out.push(P.has('freqSvy') || svy ? L('Les variables qualitatives ont été décrites par leurs effectifs (non pondérés) et leurs pourcentages pondérés, avec un intervalle de confiance à 95 % tenant compte du plan de sondage (transformation logit ; Lumley, 2004) ; les modalités sont présentées par pourcentage pondéré décroissant, et les figures donnent les pourcentages pondérés.', 'Categorical variables were described by their (unweighted) counts and weighted percentages, with a 95% confidence interval accounting for the survey design (logit transformation; Lumley, 2004); categories are shown by decreasing weighted percentage, and figures show weighted percentages.')
    : L('Les variables qualitatives ont été décrites par leurs effectifs et pourcentages, avec l\'intervalle de confiance à 95 % de Wilson (Wilson, 1927) ; les modalités sont présentées par effectif décroissant, les modalités « Autre » et « Non précisé » en dernier.', 'Categorical variables were described by counts and percentages with the Wilson 95% confidence interval (Wilson, 1927); categories are shown by decreasing count, with "Other" and "Not specified" last.'));
  if (P.has('deffWor') || P.has('deffWr')) out.push(L(`Pour chaque pourcentage pondéré, l'effet de plan a été calculé comme le rapport de la variance tenant compte du plan de sondage à la variance qu'aurait donnée un tirage aléatoire simple de même taille (Kish, 1965), selon la définition du paquet R survey (svymean) : ${P.has('deffWor') ? 'tirage simple sans remise dans la population dont l\'auteur a déclaré la taille (deff = TRUE, avec des poids dont la somme vaut cette taille) ; les pourcentages et leurs intervalles de confiance ne comportent pas de correction pour population finie' : P.has('deffNbad') ? 'tirage simple avec remise (deff = « replace »), car la taille de population déclarée ne dépassait pas l\'effectif de l\'échantillon' : 'tirage simple avec remise (deff = « replace »), aucune taille de population n\'ayant été déclarée'} ; la taille effective est n divisé par l'effet de plan, et un effet de plan supérieur à 2 est signalé.`, `For each weighted percentage, the design effect was computed as the ratio of the variance accounting for the survey design to the variance of a simple random sample of the same size (Kish, 1965), following the definition of the R survey package (svymean): ${P.has('deffWor') ? 'simple random sampling without replacement from the population whose size was declared by the author (deff = TRUE, with weights summing to that size); percentages and their confidence intervals include no finite population correction' : P.has('deffNbad') ? 'simple random sampling with replacement (deff = "replace"), as the declared population size did not exceed the sample size' : 'simple random sampling with replacement (deff = "replace"), as no population size was declared'}; the effective size is n divided by the design effect, and a design effect above 2 is reported.`)
    + (P.has('kish') ? ' ' + L('En l\'absence de grappes, l\'effet de plan dû aux seuls poids (approximation de Kish, 1 + CV² des poids) est donné en note, à titre indicatif.', 'Without clusters, the design effect due to weights alone (Kish approximation, 1 + CV² of weights) is given in a note, for information.') : ''));
  if (P.has('ord')) out.push(L('Les variables ordinales (échelles de Likert, fréquences, niveaux) ont été présentées dans l\'ordre de leur échelle, avec le pourcentage cumulé et la modalité médiane.', 'Ordinal variables (Likert scales, frequencies, levels) were presented in scale order, with the cumulative percentage and the median category.'));
  if (P.has('multi')) out.push(L('Pour les questions à choix multiple, chaque option a été rapportée au nombre de répondants à la question ; plusieurs réponses étant possibles, le total des pourcentages dépasse 100 %.', 'For multiple-choice questions, each option was related to the number of respondents to the question; as several answers were possible, percentages total more than 100%.'));
  const ms = P.has('meanSD'), mi = P.has('medIQR');
  if (ms || mi) out.push(ms && mi ? L('Les variables quantitatives ont été décrites par la moyenne et l\'écart-type lorsque leur distribution était à peu près symétrique (coefficient d\'asymétrie compris entre −1 et 1), sinon par la médiane et l\'écart interquartile (EIQ) ; l\'étendue a toujours été indiquée.', 'Quantitative variables were described by mean and standard deviation when roughly symmetric (skewness between −1 and 1), otherwise by median and interquartile range (IQR); the range was always reported.')
    : ms ? L('Les variables quantitatives, de distribution à peu près symétrique (coefficient d\'asymétrie compris entre −1 et 1), ont été décrites par la moyenne, l\'écart-type et l\'étendue.', 'Quantitative variables, roughly symmetric (skewness between −1 and 1), were described by mean, standard deviation and range.')
    : L('Les variables quantitatives, de distribution asymétrique (coefficient d\'asymétrie supérieur à 1 en valeur absolue), ont été décrites par la médiane, l\'écart interquartile (EIQ) et l\'étendue.', 'Quantitative variables, skewed (absolute skewness above 1), were described by median, interquartile range (IQR) and range.'));
  if (ms || mi) out.push(L('La forme de chaque distribution a été résumée par les coefficients d\'asymétrie (G1) et d\'aplatissement en excès (G2), corrigés pour la taille de l\'échantillon comme dans SPSS ou Excel (Joanes et Gill, 1998) ; un aplatissement supérieur à 2 en valeur absolue est signalé.', 'The shape of each distribution was summarised by the skewness (G1) and excess kurtosis (G2) coefficients, adjusted for sample size as in SPSS or Excel (Joanes and Gill, 1998); an absolute kurtosis above 2 is reported.'));
  if (P.has('medCI') || P.has('meanCI')) out.push([P.has('meanCI') ? L('L\'intervalle de confiance à 95 % de la moyenne a été calculé par la loi de Student', 'The 95% confidence interval of the mean was computed from the t distribution') : '',
    P.has('medCI') ? L(`${P.has('meanCI') ? 'celui' : 'L\'intervalle de confiance à 95 %'} de la médiane, sans hypothèse sur la distribution, par la méthode exacte fondée sur les statistiques d'ordre et la loi binomiale (Campbell et Gardner, 1988)`, `${P.has('meanCI') ? 'that' : 'The 95% confidence interval'} of the median, without distributional assumption, by the exact method based on order statistics and the binomial distribution (Campbell and Gardner, 1988)`) : ''].filter(Boolean).join(aSemi()) + '.');
  if (P.has('shapiro') || P.has('normGraph')) { const fd = P.has('fd'), ib = P.has('intBar');
    out.push((P.has('shapiro') ? L('L\'écart à la loi normale a été apprécié par le test de Shapiro-Wilk (Shapiro et Wilk, 1965 ; Royston, 1995)', 'Departure from normality was assessed with the Shapiro-Wilk test (Shapiro and Wilk, 1965; Royston, 1995)') : L('La normalité a été appréciée graphiquement', 'Normality was assessed graphically'))
      + (fd && ib ? L(' et sur un histogramme dont le nombre de classes suit la règle de Freedman et Diaconis (1981) ou, pour les variables entières à peu de valeurs, sur un diagramme en barres par valeur.', ' and on a histogram whose number of bins follows the Freedman-Diaconis rule (1981) or, for integer variables with few values, on a bar chart by value.')
        : fd ? L(' et sur un histogramme dont le nombre de classes suit la règle de Freedman et Diaconis (1981).', ' and on a histogram whose number of bins follows the Freedman-Diaconis rule (1981).')
        : ib ? L(' et sur un diagramme en barres par valeur (variables entières à peu de valeurs).', ' and on a bar chart by value (integer variables with few values).') : '.')); }
  if (P.has('cap')) out.push(L('Le score de connaissances, attitudes et pratiques (CAP) a été construit à partir des items notés 1 pour une bonne réponse et 0 pour une mauvaise : nombre de bonnes réponses rapporté au nombre d\'items et exprimé en pourcentage du score maximal, pour les répondants ayant répondu à tous les items. Les niveaux faible, moyen et bon ont été définis par deux seuils exprimés en pourcentage du score maximal (par défaut 60 % et 80 %), seuils conventionnels déclarés par l\'auteur ; la proportion de chaque niveau est donnée avec l\'intervalle de confiance de Wilson. La cohérence interne a été mesurée par l\'alpha de Cronbach (Cronbach, 1951), avec son intervalle de confiance à 95 % (Feldt et al., 1987).',
    'The knowledge, attitudes and practices (KAP) score was built from items scored 1 for a correct answer and 0 for a wrong one: number of correct answers divided by the number of items and expressed as a percentage of the maximum score, for respondents who answered all items. Low, medium and good levels were defined by two cut-offs expressed as a percentage of the maximum score (60% and 80% by default), conventional cut-offs stated by the author; the proportion at each level is given with the Wilson confidence interval. Internal consistency was measured by Cronbach\'s alpha (Cronbach, 1951), with its 95% confidence interval (Feldt et al., 1987).'));
  if (P.has('scale')) out.push(L('La cohérence interne de chaque échelle a été mesurée par l\'alpha de Cronbach (Cronbach, 1951), avec son intervalle de confiance à 95 % (Feldt et al., 1987), la corrélation item-reste corrigée et l\'alpha obtenu en retirant chaque item ; les réponses ont été codées de 1 à k selon l\'ordre de l\'échelle et le score est la moyenne des items, après inversion des items formulés en sens contraire.', 'The internal consistency of each scale was measured by Cronbach\'s alpha (Cronbach, 1951), with its 95% confidence interval (Feldt et al., 1987), the corrected item-rest correlation and the alpha obtained when each item is removed; answers were coded 1 to k in scale order and the score is the mean of the items, after reversing reverse-worded items.'));
  out.push(acadPresRule());
  return out; }
// Phrases descriptives : la dernière (règle de présentation des tableaux et figures) va dans « Présentation des résultats »
const acadDescTag = A => A.map((s, i) => aMG(i === A.length - 1 ? 'pres' : 'desc', s));
const acadTodo = t => `<span class="acTodo">[${t}]</span>`;
// Phrase « Logiciels » (commune au rapport d'enquête et aux outils au format académique)
function acadSoftTxt() { const fr = aFr(), yr = String(CONFIG.date || '').slice(0, 4);
  return fr ? `Les calculs ont été réalisés avec PaluAlerte ${CONFIG.version} (Maomou, ${yr} ; doi : ${CONFIG.doi}), outil libre dont les procédures statistiques sont vérifiées contre le logiciel R.` : `Computations were performed with PaluAlerte ${CONFIG.version} (Maomou, ${yr}; doi: ${CONFIG.doi}), an open tool whose statistical procedures are checked against R.`; }
// Étape D0 : « Analyse statistique » découpée en sous-parties ; chaque phrase porte son groupe ({ g, x }), sinon elle va dans « Description »
const aMG = (g, x) => ({ g, x });
const ACAD_MGROUPS = () => [['qc', L('Contrôle des données', 'Data check')], ['desc', L('Description des variables', 'Description of the variables')], ['biv', L('Analyse bivariée', 'Bivariate analysis')],
  ['mod', L('Modèle multivarié', 'Multivariable model')], ['miss', L('Données manquantes', 'Missing data')], ['pres', L('Présentation des résultats', 'Presentation of results')]];
function acadMethGroups(list) { const G = {}, add = (g, s) => { if (s) (G[g] = G[g] || []).push(s); };
  list.forEach(it => { if (it && typeof it === 'object' && it.g) [].concat((typeof it.x === 'function' ? it.x() : it.x) || []).forEach(s => add(it.g, s)); else add('desc', it); }); return G; }
// Phrases d'un texte de méthodes standard rangées d'après leur contenu (projet guidé)
const acadMethGuess = s => /manquant|missing|imput/i.test(s) ? 'miss' : /régression|regression|modèle|model|ajusté|adjusted|multivari|Hosmer|surdispersion|overdispers|binomiale négative|negative binomial|Poisson/i.test(s) ? 'mod'
  : /khi-deux|chi-square|Fisher|Student|Welch|Mann-Whitney|Kruskal|ANOVA|variance à un|one-way|Spearman|Pearson|corrélation|correlation|McNemar|Wilcoxon|kappa|bivari|seuil de signification|significance level|comparaisons multiples|multiple comparisons|Holm|Benjamini|Cramér|taille d'effet|effect size|hypoth/i.test(s) ? 'biv'
  : /STROBE|RECORD|STARD|CONSORT|TREND|JARS|recommandations|guidelines|reporting/i.test(s) ? 'pres' : 'desc';
function acadMethodsSection(o) { // o : { nat, design, pop: [phrases], dict: () => tableau, analysis: () => [phrases ou { g, x }] }
  const fr = aFr(), soft = acadSoftTxt(); let mg = null, mgGen = -1; const MG = () => { if (mgGen !== ACAD_GEN || !mg) { mgGen = ACAD_GEN; mg = acadMethGroups(o.analysis().filter(Boolean)); } return mg; };
  const eth = acadTodo(L('À compléter par l\'auteur : avis du comité d\'éthique (nom, numéro, date), autorisations obtenues, consentement des participants, anonymisation des données.', 'To be completed by the author: ethics committee approval (name, number, date), permissions, participant consent, data anonymisation.'));
  return { title: ['memoire', 'these'].includes(o.nat || acadNat(null)) ? L('Méthodologie', 'Methodology') : L('Méthodes', 'Methods'), role: 'methods', blocks: [], _src: [
    { h: L('Type d\'étude', 'Study design') }, { p: o.design }, { h: L('Population et échantillon', 'Population and sample') }, { pf: () => o.pop.map(x => typeof x === 'function' ? x() : x).filter(Boolean).join(' ') },
    { h: L('Variables', 'Variables') }, { p: L('Pour chaque variable analysée, le dictionnaire donne le libellé, le type, les modalités ou l\'étendue, et la part de données manquantes.', 'For each variable analysed, the dictionary gives the label, type, categories or range, and the share of missing data.'), _pid: 'acDict' }, { bf: () => [{ table: o.dict(), _pid: 'acDict' }] },
    { h: L('Analyse statistique', 'Statistical analysis') }, ...ACAD_MGROUPS().flatMap(([g, t]) => [{ hf: () => (MG()[g] || []).length ? t : '', level: 3 }, { bf: () => (MG()[g] || []).length ? [{ p: MG()[g].join(' ') }] : [] }]), { h: L('Logiciels', 'Software') }, { p: soft }, { h: L('Considérations éthiques', 'Ethical considerations') }, { p: eth }] }; }
// Dictionnaire des variables : nom, libellé, type, modalités ou étendue, % manquants (recalculé : libellés, ordre, choix multiples)
function acadDict(cols, typeLab, n) { const MG = acadMultiGroups(cols);
  return { caption: L('Dictionnaire des variables analysées', 'Dictionary of the variables analysed'), head: [L('Variable', 'Variable'), L('Libellé', 'Label'), L('Type', 'Type'), L('Modalités ou étendue', 'Categories or range'), L('Manquants', 'Missing')],
    rows: cols.map(c => { const raw = c.raw.filter(aFilled), g = MG.byKey[c.key], oi = !g && !['num', 'count', 'pop', 'year'].includes(c.type) ? acadOrd(c) : null; let mod, ty = typeLab(c);
      const list = u => u.length > 6 ? u.slice(0, 6).map(esc).join(', ') + L(`… (${u.length} modalités)`, `… (${u.length} categories)`) : u.map(esc).join(', ');
      if (g && g.kind !== 'b') { mod = list(g.opts.map(v => acadMOpt(g, v))); ty = L('Choix multiple', 'Multiple choice'); }
      else if (oi) { mod = oi.levels.map(v => esc(acadVal(c, v))).join(' < '); ty = L('Ordinale', 'Ordinal'); }
      else if (['num', 'count', 'pop', 'year'].includes(c.type)) { const x = raw.map(numv).filter(Number.isFinite); mod = x.length ? `${fmt(Math.min(...x), aDec(x))} – ${fmt(Math.max(...x), aDec(x))}` : '–'; }
      else mod = list([...new Set(raw.map(v => String(v).trim()))].map(v => acadVal(c, v)));
      if (g && g.kind === 'b') { ty += L(' (option d\'un choix multiple)', ' (option of a multiple choice)'); const u = [...new Set(raw.map(v => String(v).trim()))], no = u.filter(v => !MC_TRUE.test(v)), yes = u.filter(v => MC_TRUE.test(v));
        mod = (no.length ? no : ['0']).map(v => `${esc(v)} (${L('non cité', 'not cited')})`).concat((yes.length ? yes : ['1']).map(v => `${esc(v)} (${L('cité', 'cited')})`)).join(', '); }
      const lb = acadLab(c); return [esc(c.name), lb === c.name ? '–' : esc(lb), ty, mod, aPc((c.raw.length - raw.length) / (n || c.raw.length || 1))]; }),
    note: L('Manquants : part des observations sans valeur pour la variable. Libellés modifiables dans la barre « Format académique ».', 'Missing: share of observations without a value. Labels can be edited in the "Academic format" bar.') }; }

/* ===== Dépliage, numérotation et règle de non-doublon ===== */
function acadShow(pt) { const c = (ACAD.pt[pt.id] || {}).show, want = c && c !== 'auto' ? c : ACAD.mode === 'memoire' ? 'both' : pt.def;
  if (want === 'none') return { tab: false, fig: false };
  return { tab: !!pt.table && (want === 'table' || want === 'both' || !pt.fig), fig: !!pt.fig && (want === 'fig' || want === 'both' || !pt.table) }; }
// Titre du rapport : modifiable, mémorisé par rapport (clé tirée du titre d'origine)
function acadTitle(rep) { if (rep._title0 === undefined) rep._title0 = rep.title; rep._tkey = norm(stripTags(rep._title0)).slice(0, 80); rep.title = (ACAD.titles[rep._tkey] || '').trim() ? esc(ACAD.titles[rep._tkey].trim()) : rep._title0; }
// Source affichée sous les tableaux et figures : saisie de l'auteur pour ce fichier, sinon le nom du fichier analysé
function acadSrcText(file, typed) { const s = String(typed || '').trim(), fl = String(file || '').trim(); return s || (fl ? L(`fichier « ${fl} »`, `file "${fl}"`) : ''); }
// fin acadSrcText
const acadSrcOf = rep => acadSrcText(rep && rep.srcFile, rep && rep.srcFile ? (ACAD.srcBy || {})[rep.srcFile] : '');
function acadRefresh(rep, early) { if (!rep || !rep.academic) return rep; ACAD_GEN++; if (!early) acadTitle(rep);
  if (rep._refBuild && rep._refBlock && !early) try { rep._refBlock.ul = rep._refBuild(); } catch (e) { console.warn(e); }
  // Format thèse : sigles en tête, annexes lettrées après les Références, numérotation des tableaux et figures par chapitre
  // Liste des sigles : thèse et mémoire (pas en article)
  ACAD_NAT_CUR = acadNat(rep); const TH = acadIsThesis(rep), SG = acadWantsSig(rep); rep._byChap = TH; if (!early) { if (SG) acadSigSection(rep); if (typeof rcEnsure === 'function') rcEnsure(rep); if (TH) acadThesisLayout(rep); else acadQcAfterRefs(rep); if (typeof depotEnsureAbs === 'function') depotEnsureAbs(rep); }
  const S = rep.sections, ri = S.findIndex(s => s.role === 'results'), ch = parseInt(ACAD.chap, 10), noNum = s => s.role === 'annex' || s.role === 'front';
  rep._t0 = Math.max(1, parseInt(ACAD.t0, 10) || 1); rep._f0 = Math.max(1, parseInt(ACAD.f0, 10) || 1);
  const src = acadSrcOf(rep), srcTxt = src ? ' ' + L('Source : ', 'Source: ') + esc(src) + '.' : '', real = String(ACAD.real || '').trim();
  // Légende d'une figure : source, puis ligne facultative « Réalisation : nom, année »
  const figCap = c => c + (src ? '. ' + L('Source : ', 'Source: ') + esc(src) : '') + (real ? '. ' + L('Réalisation : ', 'Prepared by: ') + esc(real) : '');
  S.forEach((s, i) => { s._num = noNum(s) ? '' : ch > 0 ? (i === ri ? String(ch) : (s.role === 'methods' && i === ri - 1 && ch > 1 ? String(ch - 1) : '')) : String(i + 1 - S.slice(0, i).filter(noNum).length);
    // Préfixe des numéros de tableaux et de figures en format thèse : lettre de l'annexe, sinon numéro de la partie (ou du chapitre)
    s._chap = TH ? (s.role === 'annex' ? s._letter || 'A' : s._num || (ch > 0 ? String(ch) : String(i + 1))) : undefined;
    if (!s._src) return; let k2 = 0, k3 = 0; const num = (a, b) => [s._num, a, b].filter(v => v !== '' && v !== 0 && v !== undefined).join('.'), out = [];
    const addPoint = pt => { if (pt.level === 2) { k2++; k3 = 0; } else k3++; const own = (ACAD.pt[pt.id] || {}).title, sh = acadShow(pt); (rep._rPts = rep._rPts || {})[pt.id] = pt;
      out.push({ h: own ? esc(own) : pt.titre, level: pt.level, num: pt.level === 2 ? num(k2) : num(k2, k3), pid: pt.id });
      if (pt.ord) out.push({ html: acadOrdHTML(pt) });
      // _pid et _tab : renvois « (Tableau n) » et relecture avant dépôt (étape C3e)
      if (pt.resultats.length) out.push({ p: pt.resultats.join(' '), _pid: pt.id, _tab: pt.table || null });
      if (sh.tab) out.push({ table: Object.assign({}, pt.table, { note: (pt.table.note || '') + srcTxt }), _pid: pt.id });
      if (sh.fig) out.push({ fig: Object.assign({}, pt.fig, { caption: figCap(pt.fig.caption) }), _pid: pt.id });
      if (pt.prudence.length) out.push({ p: `<i>${pt.prudence.join(' ')}</i>` }); };
    s._src.forEach(b => {
      // Titre conditionnel { hf: () => titre ou rien } : affiché seulement si la partie a un contenu (données appariées…)
      if (b.hf) { const t = b.hf(); if (!t) return; b = { h: t, level: b.level }; }
      if (b.h !== undefined && !b.point) { if (b.level === 3) k3++; else { k2++; k3 = 0; } out.push({ h: b.h, level: b.level || 2, num: b.level === 3 ? num(k2, k3) : num(k2) }); return; }
      if (b.point) return addPoint(b.point); if (b.lazy) return b.lazy().forEach(addPoint);
      if (b.bf) return (b.bf() || []).forEach(x => x && out.push(x));
      if (b.pf) return out.push({ p: b.pf() }); if (b.tf) return out.push({ table: b.tf() }); out.push(b); });
    s.blocks = out; });
  if (rep._masked && typeof maskSmall === 'function') maskSmall(rep);
  // Étape D1 : annexe « Code R » remplie une fois les numéros des tableaux et des figures connus
  // Étape D2 bis : simulations du test de Fisher-Freeman-Halton notées dans la traçabilité (répétitions et graine), si un point l'a utilisé
  if (!early) { const tb = (S.find(s => s._k === 'trace') || { blocks: [] }).blocks.find(b => b.table && b.table.rows && b.table.head && b.table.head[0] === L('Paramètre', 'Parameter')), lab = L('Test exact de Fisher-Freeman-Halton (simulations)', 'Fisher-Freeman-Halton exact test (simulations)');
    if (tb) { tb.table.rows = tb.table.rows.filter(r => r[0] !== lab); if (Object.values(rep._rPts || {}).some(p => p && p.r && p.r.B && p.r.B.procs && p.r.B.procs.has && p.r.B.procs.has('ffh')))
      tb.table.rows.push([lab, L(`${fmt(FFH_B, 0)} répétitions ; graine ${FFH_SEED} (générateur de PaluAlerte ; le code R utilise set.seed(${FFH_SEED}) avec le générateur de R, d'où un écart possible au centième sur la valeur p)`, `${fmt(FFH_B, 0)} repetitions; seed ${FFH_SEED} (PaluAlerte's generator; the R code uses set.seed(${FFH_SEED}) with R's generator, hence a possible difference of about 0.01 in the p value)`)]); } }
  if (!early && typeof rcFill === 'function') try { rcFill(rep); } catch (e) { console.warn(e); }
  if (SG && !early) S.filter(s => s._k === 'sig').forEach(s => { s.blocks = acadSiglesBlocks(rep); });
  // Étape C3d : grille et analyses attendues recalculées sur le texte final du rapport
  if (!early && typeof etudeFinish === 'function') try { etudeFinish(rep); } catch (e) { console.warn(e); }
  // Étape C3e : résultats pour le résumé, puis renvois aux tableaux et aux figures (numérotation finale)
  if (!early && typeof depotFinish === 'function') try { depotFinish(rep); } catch (e) { console.warn(e); }
  // Étape D0 : références de la liste type du projet guidé gardées seulement si leur premier auteur est cité dans le texte (Moran sans analyse spatiale : retirée) ; en dernier, car la grille (C3d) peut reconstruire la liste
  if (!early && rep._refBlock && rep._refStd && rep._refStd.size) { const T = acadReportText(rep), au = r => (String(r).match(/^((?:von |van |de |da |le )?[^\s,]+)/) || [])[1] || '';
    rep._refBlock.ul = rep._refBlock.ul.filter(r => !rep._refStd.has(r) || (au(r) && new RegExp('(^|[^\\p{L}])' + au(r).replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '(?![\\p{L}])', 'u').test(T))); }
  return rep; }

// Étape D0 : hors thèse, l'annexe « Contrôle des données » vient juste après les Références (comme les annexes de la thèse)
function acadQcAfterRefs(rep) { const S = rep.sections, Q = S.filter(s => s._k === 'qc'); if (!Q.length || !S.some(s => s._k === 'refs')) return;
  Q.forEach(q => { S.splice(S.indexOf(q), 1); q.role = 'annex'; }); S.splice(S.findIndex(s => s._k === 'refs') + 1, 0, ...Q); }
/* ===== Format thèse (étape C3a) ===== */
// Le format vient de la fiche du projet guidé (rep.nat) ou, ailleurs, du type choisi dans le cadre du document
const acadNat = rep => (rep && rep.nat) || (typeof getFrame === 'function' ? getFrame().type || '' : '');
const acadIsThesis = rep => acadNat(rep) === 'these', acadWantsSig = rep => ['these', 'memoire'].includes(acadNat(rep));
// Liste des sigles et abréviations : première partie du rapport, sans numéro
function acadSigSection(rep) { const S = rep.sections; let s = S.find(x => x._k === 'sig'); if (!s) s = { title: '', role: 'front', _k: 'sig', blocks: [] }; else S.splice(S.indexOf(s), 1);
  s.title = L('Liste des sigles et abréviations', 'List of abbreviations'); S.unshift(s); }
// Ordre : liste des sigles, corps du rapport, statut et citation, Références, puis les annexes lettrées :
// A. Traçabilité (avec le contrôle du fichier du projet guidé), B. Grille de rédaction, C. Carnet de décisions analytiques
function acadThesisLayout(rep) { const S = rep.sections, of = k => S.filter(s => s._k === k);
  const tr = of('trace')[0], qc = of('qc'); if (tr && qc.length && !tr._qc) { tr._qc = true; tr.blocks = qc.flatMap(s => s.blocks).concat(tr.blocks); }
  const ann = [tr, of('grid')[0], of('carnet')[0]].filter(Boolean).concat(tr ? [] : qc, of('rcode')), own = new Set(['sig', 'cite', 'mask', 'refs', 'trace', 'grid', 'carnet', 'qc', 'rcode']);
  const base = { trace: L('Traçabilité', 'Traceability'), carnet: L('Carnet de décisions analytiques', 'Analytical decision log'), qc: L('Contrôle des données', 'Data check'), rcode: L('Code R', 'R code') };
  ann.forEach((s, j) => { if (s._t0 === undefined) s._t0 = s.title; s._letter = String.fromCharCode(65 + j); s.role = 'annex'; s.title = `${L('Annexe', 'Appendix')} ${s._letter}. ${s._k === 'grid' ? s._t0 : base[s._k]}`; });
  S.splice(0, S.length, ...of('sig').concat(S.filter(s => !own.has(s._k)), of('cite'), of('mask'), of('refs'), ann)); }
// Sigles connus : [sigle FR, signification FR, sigle EN, signification EN] ; seuls ceux qui figurent dans le rapport sont listés
const ACAD_SIGLES = () => [['ACP', 'analyse en composantes principales', 'PCA', 'principal component analysis'], ['AIC', 'critère d\'information d\'Akaike', 'AIC', 'Akaike information criterion'],
  ['ANOVA', 'analyse de la variance', 'ANOVA', 'analysis of variance'], ['APC', 'variation annuelle en pourcentage (annual percent change)', 'APC', 'annual percent change'], ['BCa', 'bootstrap corrigé du biais et accéléré', 'BCa', 'bias-corrected and accelerated bootstrap'],
  ['BIC', 'critère d\'information bayésien de Schwarz', 'BIC', 'Bayesian information criterion (Schwarz)'], ['DHIS2', 'District Health Information Software 2', 'DHIS2', 'District Health Information Software 2'], ['EDS', 'enquête démographique et de santé', 'DHS', 'Demographic and Health Survey'],
  ['EIQ', 'écart interquartile', 'IQR', 'interquartile range'], ['EPV', 'événements par paramètre', 'EPV', 'events per parameter'], ['EQUATOR', 'Enhancing the QUAlity and Transparency Of health Research', 'EQUATOR', 'Enhancing the QUAlity and Transparency Of health Research'],
  ['GATHER', 'Guidelines for Accurate and Transparent Health Estimates Reporting', 'GATHER', 'Guidelines for Accurate and Transparent Health Estimates Reporting'], ['GNF', 'franc guinéen', 'GNF', 'Guinean franc'],
  ['HC3', 'erreurs types robustes à l\'hétéroscédasticité, variante HC3', 'HC3', 'heteroskedasticity-consistent standard errors, HC3 variant'], ['IC', 'intervalle de confiance', 'CI', 'confidence interval'], ['ICC', 'coefficient de corrélation intraclasse', 'ICC', 'intraclass correlation coefficient'],
  ['LISA', 'indicateur local d\'association spatiale', 'LISA', 'local indicator of spatial association'], ['NSP', 'ne sait pas', '', ''], ['OMS', 'Organisation mondiale de la santé', 'WHO', 'World Health Organization'], ['OR', 'rapport de cotes (odds ratio)', 'OR', 'odds ratio'], ['ORa', 'rapport de cotes ajusté', 'aOR', 'adjusted odds ratio'], ['RPa', 'rapport de prévalences ajusté', 'aPR', 'adjusted prevalence ratio'],
  ['RECORD', 'REporting of studies Conducted using Observational Routinely-collected health Data', 'RECORD', 'REporting of studies Conducted using Observational Routinely-collected health Data'], ['ROC', 'caractéristique de fonctionnement du récepteur (receiver operating characteristic)', 'ROC', 'receiver operating characteristic'],
  ['RP', 'rapport de prévalences', 'PR', 'prevalence ratio'], ['RR', 'risque relatif ou rapport de taux', 'RR', 'risk ratio or rate ratio'], ['SHA-256', 'algorithme de hachage sécurisé à 256 bits (Secure Hash Algorithm)', 'SHA-256', 'Secure Hash Algorithm, 256 bits'],
  ['STARD', 'Standards for Reporting of Diagnostic Accuracy Studies', 'STARD', 'Standards for Reporting of Diagnostic Accuracy Studies'], ['STROBE', 'Strengthening the Reporting of Observational Studies in Epidemiology', 'STROBE', 'Strengthening the Reporting of Observational Studies in Epidemiology'],
  ['TDR', 'test de diagnostic rapide', 'RDT', 'rapid diagnostic test'], ['TRIPOD', 'Transparent Reporting of a multivariable prediction model for Individual Prognosis Or Diagnosis', 'TRIPOD', 'Transparent Reporting of a multivariable prediction model for Individual Prognosis Or Diagnosis'],
  ['UTC', 'temps universel coordonné', 'UTC', 'Coordinated Universal Time'], ['VIF', 'facteur d\'inflation de la variance', 'VIF', 'variance inflation factor'], ['VPN', 'valeur prédictive négative', 'NPV', 'negative predictive value'], ['VPP', 'valeur prédictive positive', 'PPV', 'positive predictive value'],
  ['PNLP', 'Programme national de lutte contre le paludisme', 'NMCP', 'National Malaria Control Programme'], ['MILDA', 'moustiquaire imprégnée d\'insecticide à longue durée d\'action', 'LLIN', 'long-lasting insecticidal net'],
  ['CPN', 'consultation prénatale', 'ANC', 'antenatal care'], ['CAP', 'connaissances, attitudes et pratiques', 'KAP', 'knowledge, attitudes and practices'], ['NNT', 'nombre de sujets à traiter', 'NNT', 'number needed to treat']];
// Texte affiché d'un rapport (hors Références et liste des sigles), pour repérer les sigles employés
// (les commandes d'écran placées dans le rapport, cases, listes et volets repliables, ne comptent pas : elles ne sont ni imprimées ni exportées)
const acadHtmlText = h => { if (typeof document === 'undefined' || !document.createElement) return stripTags(h); const d = document.createElement('div'); d.innerHTML = h;
  d.querySelectorAll('.noprint,select,input,label,details,button,script,style').forEach(e => e.remove()); return d.textContent || ''; };
function acadReportText(rep) { const t = [], add = x => { if (x !== undefined && x !== null && x !== '') t.push(stripTags(String(x))); };
  rep.sections.forEach(s => { if (s._k === 'sig' || s._k === 'refs' || s._k === 'rcode') return; add(s.title);
    s.blocks.forEach(b => { add(b.h); add(b.p); if (b.html) add(acadHtmlText(b.html)); (b.ul || []).forEach(add); if (b.table) { add(b.table.caption); add(b.table.note); (b.table.head || []).forEach(add); (b.table.rows || []).forEach(r => r.forEach(add)); } if (b.fig) add(b.fig.caption); }); });
  return ' ' + t.join(' \n ') + ' '; }
// Liste des sigles : sigles connus présents dans le texte, plus ceux que l'auteur ajoute (« SIGLE = signification » ; « SIGLE = » retire un sigle)
function acadSiglesList(rep) { const fr = aFr(), T = acadReportText(rep), M = new Map();
  const has = sg => new RegExp(`(^|[^A-Za-zÀ-ÿ0-9])${sg.replace(/[.*+?^${}()|[\]\\-]/g, '\\$&')}(?![A-Za-zÀ-ÿ0-9])`).test(T);
  ACAD_SIGLES().forEach(e => { const sg = fr ? e[0] : e[2], df = fr ? e[1] : e[3]; if (sg && has(sg)) M.set(sg, df); });
  String(ACAD.sig || '').split('\n').forEach(l => { const m = l.match(/^\s*([^=]+?)\s*=\s*(.*)$/); if (!m) return; if (m[2].trim()) M.set(m[1], m[2].trim()); else M.delete(m[1]); });
  return [...M].sort((a, b) => a[0].localeCompare(b[0], fr ? 'fr' : 'en', { sensitivity: 'base' })); }
function acadSiglesBlocks(rep) { const list = acadSiglesList(rep);
  return list.length ? list.map(([s, d]) => ({ p: `<b>${esc(s)}</b>${L(' : ', ': ')}${esc(d)}` })) : [{ p: L('Aucun sigle relevé dans ce rapport.', 'No abbreviation found in this report.') }]; }

/* ===== Affichage : réglages, libellés, ordre des modalités, titres modifiables, choix tableau ou figure ===== */
const ACAD_REPS = {}; let ACAD_RID = 0;
const acadReg = rep => { const id = ++ACAD_RID; ACAD_REPS[id] = rep; return id; };
const acadDet = (key, sum, body, cls = '') => `<details class="acDet noprint ${cls}" data-open="${esc(key)}"${ACAD_OPEN.has(key) ? ' open' : ''}><summary>${sum}</summary>${body}</details>`;
// Libellés des variables et des modalités, déclaration des questions à choix multiple, import d'un formulaire XLSForm (Kobo)
function acadValsOf(c, MG) { const g = MG.byKey[c.key]; if (g && g.kind !== 'b') return g.opts; if (g || !['bin', 'cat', 'ord', 'text'].includes(c.type)) return null;
  const u = [...new Set(c.raw.filter(aFilled).map(v => String(v).trim()))]; return u.length >= 2 && u.length <= 30 ? u : null; }
function acadVarsHTML(rep) { const V = rep.acadVars || []; if (!V.length) return ''; const MG = acadMultiGroups(V);
  const rows = V.map(c => { const k = norm(c.key), canM = ['cat', 'text'].includes(c.type), isM = MG.byKey[c.key] && MG.byKey[c.key].kind !== 'b', vals = acadValsOf(c, MG), m = ACAD.vlab[k] || {};
    const sub = vals ? `<tr class="acValRow"><td></td><td colspan="2">${acadDet('vl:' + k, `${L('Libellés des modalités', 'Category labels')} (${vals.length})`,
      `<div class="acValGrid">${vals.map(v => `<label><span>${esc(v)}</span><input class="acVal" data-k="${esc(k)}" data-v="${esc(v)}" type="text" value="${esc(m[v] || '')}" placeholder="${esc(v)}"></label>`).join('')}</div>`)}</td></tr>` : '';
    return `<tr><td>${esc(c.name)}</td><td><input class="acLab" data-k="${esc(k)}" type="text" style="width:100%;min-width:220px" value="${esc((ACAD.lab[k] || '').trim() || c._defLab || '')}" placeholder="${esc(c.name)}"></td><td style="text-align:center">${canM ? `<input class="acMulti" data-k="${esc(k)}" type="checkbox"${isM ? ' checked' : ''}>` : (MG.byKey[c.key] ? '✓' : '')}</td></tr>${sub}`; }).join('');
  const X = ACAD.xls && ACAD.xls.name ? `<span class="cap" style="margin:0">${L('Formulaire importé', 'Form imported')} : ${esc(ACAD.xls.name)} (${fmt(ACAD.xls.nv || 0, 0)} ${L('libellés de variables', 'variable labels')}, ${fmt(ACAD.xls.nm || 0, 0)} ${L('libellés de modalités', 'category labels')})</span>` : '';
  return acadDet('vars', `${L('Variables : libellés, modalités et choix multiples', 'Variables: labels, categories and multiple choice')} (${V.length})`,
    `<p class="cap">${L('Le libellé remplace le nom de la variable, et le libellé d\'une modalité remplace son code, dans les titres, les phrases, les tableaux et les figures. Cochez « choix multiple » pour une colonne dont les réponses sont plusieurs codes séparés par des espaces (Kobo select_multiple) ; les colonnes « question/option » sont regroupées automatiquement.', 'The label replaces the variable name, and a category label replaces its code, in titles, sentences, tables and figures. Tick "multiple choice" for a column whose answers are several space-separated codes (Kobo select_multiple); "question/option" columns are grouped automatically.')}</p>
     <div class="row" style="gap:8px;margin:4px 0 8px"><label class="b">${L('Importer un formulaire XLSForm (Kobo)…', 'Import an XLSForm (Kobo)…')}<input class="acXls" type="file" accept=".xlsx,.xls" style="display:none"></label><span class="status acXlsSt"></span>${X}</div>
     <p class="cap" style="margin-top:0">${L('Les feuilles « survey » et « choices » du formulaire donnent les libellés des questions et des modalités (colonne label en français ou en anglais selon la langue choisie). Le fichier est lu dans votre navigateur ; rien n\'est envoyé.', 'The "survey" and "choices" sheets give the question and category labels (label column in French or English according to the chosen language). The file is read in your browser; nothing is uploaded.')}</p>
     <div class="tw"><table><thead><tr><th>${L('Variable', 'Variable')}</th><th>${L('Libellé', 'Label')}</th><th>${L('Choix multiple', 'Multiple choice')}</th></tr></thead><tbody>${rows}</tbody></table></div>`); }
// Lecture d'un formulaire XLSForm : feuille survey (type « select_one liste », name, label) et feuille choices (list_name, name, label)
async function acadImportXLSForm(file, V) { await loadLib('xlsx'); const wb = XLSX.read(await file.arrayBuffer(), { type: 'array' });
  const sheet = n => { const s = wb.SheetNames.find(x => x.trim().toLowerCase() === n); return s ? XLSX.utils.sheet_to_json(wb.Sheets[s], { defval: '' }) : null; };
  const S = sheet('survey'), C = sheet('choices'); if (!S || !S.length) throw new Error(L('Feuille « survey » introuvable : ce fichier n\'est pas un formulaire XLSForm.', 'No "survey" sheet: this file is not an XLSForm.'));
  const keyOf = (rows, re) => Object.keys((rows && rows[0]) || {}).find(k => re.test(k.trim()));
  const labKey = rows => { const ks = Object.keys((rows && rows[0]) || {}).filter(k => /^label(\s*::.*)?$/i.test(k.trim())), want = aFr() ? /fran|french|\(fr\)|::\s*fr\b/i : /engl|\(en\)|::\s*en\b/i; return ks.find(k => want.test(k)) || ks.find(k => k.trim().toLowerCase() === 'label') || ks[0]; };
  const clean = s => String(s || '').replace(/<\/?[a-zA-Z][^<>]*>/g, '').replace(/[*_#`]/g, '').replace(/\$\{[^}]*\}/g, '…').replace(/\s+/g, ' ').trim();
  const lists = {}; if (C && C.length) { const ln = keyOf(C, /^list[ _]?name$/i), nm = keyOf(C, /^name$/i), lb = labKey(C);
    C.forEach(r => { const l = String(r[ln] || '').trim(), n = String(r[nm] || '').trim(); if (l && n) (lists[l] = lists[l] || {})[n] = clean(r[lb]); }); }
  const tK = keyOf(S, /^type$/i), nK = keyOf(S, /^name$/i), lK = labKey(S), segs = c => String(c.name).split('/').map(s => norm(s.trim())); let nv = 0, nm = 0;
  S.forEach(r => { const q = String(r[nK] || '').trim(); if (!q) return; const qn = norm(q), lab = clean(r[lK]), ty = String(r[tK] || '').trim().split(/\s+/), lst = /^select_(one|multiple)$/i.test(ty[0]) ? lists[ty[1]] : null;
    V.forEach(c => { const s = segs(c), k = norm(c.key);
      if (s[s.length - 1] === qn) { if (lab) { ACAD.lab[k] = lab; nv++; } if (lst) { ACAD.vlab[k] = Object.assign(ACAD.vlab[k] || {}, lst); nm += Object.keys(lst).length; } }
      else if (lst && /multiple/i.test(ty[0]) && s.length >= 2 && s[s.length - 2] === qn) { const opt = String(c.name).split('/').pop().trim(), gk = norm('mc_' + norm(String(c.name).split('/').slice(0, -1).join('/').trim()));
        if (lst[opt]) { ACAD.lab[k] = lst[opt]; nm++; } if (lab) ACAD.lab[gk] = lab; ACAD.vlab[gk] = Object.assign(ACAD.vlab[gk] || {}, lst); } }); });
  ACAD.xls = { name: file.name, nv, nm }; acadSave(); return ACAD.xls; }
// Ordre des modalités d'une variable qualitative (mémorisé par colonne)
function acadOrdHTML(pt) { const o = pt.ord, key = 'ord:' + o.k;
  const items = o.levels.map((l, i) => `<li class="acOrdItem" data-v="${esc(l)}"><button class="b acOrdMv" data-k="${esc(o.k)}" data-i="${i}" data-d="-1"${i ? '' : ' disabled'} title="${L('Monter', 'Move up')}">↑</button><button class="b acOrdMv" data-k="${esc(o.k)}" data-i="${i}" data-d="1"${i < o.levels.length - 1 ? '' : ' disabled'} title="${L('Descendre', 'Move down')}">↓</button> ${esc(acadVal({ key: o.k }, l))}</li>`).join('');
  return acadDet(key, L('Ordre des modalités', 'Order of categories'), `<label class="cap"><input class="acOrdOn" data-k="${esc(o.k)}" type="checkbox"${o.on ? ' checked' : ''}> ${L('Variable ordonnée (échelle) : tableau dans cet ordre, % cumulé, médiane, couleurs du clair au foncé', 'Ordered variable (scale): table in this order, cumulative %, median, light-to-dark colours')}</label><ol class="acOrdList">${items}</ol>`, 'acOrd'); }
function acadBarHTML(rep) { const TH = acadIsThesis(rep), sel =(k, opts) => `<select class="acSet" data-k="${k}">${opts.map(([v, t]) => `<option value="${v}"${String(ACAD[k]) === v ? ' selected' : ''}>${t}</option>`).join('')}</select>`;
  return `<div class="noprint acBar"><div class="row" style="gap:10px;flex-wrap:wrap"><b>${L('Format académique', 'Academic format')}</b>
   <label>${L('Tableaux et figures', 'Tables and figures')} ${sel('mode', [['article', L('mode article : jamais les mêmes chiffres deux fois', 'article mode: never the same figures twice')], ['memoire', L('mode mémoire : tableau et figure', 'thesis mode: table and figure')]])}</label>
   <label>${L('Document Word', 'Word document')} ${sel('font', [['tnr12', L('Times New Roman 12, interligne 1,5', 'Times New Roman 12, 1.5 spacing')], ['arial11', L('Arial 11, interligne 1,5', 'Arial 11, 1.5 spacing')], ['calibri11', L('Calibri 11, interligne simple', 'Calibri 11, single spacing')]])} ${sel('toc', [['1', L('avec table des matières et listes', 'with contents and lists')], ['0', L('sans table des matières', 'without contents')]])}</label>
   <label>${L('Figures : police', 'Figures: font')} ${sel('figFont', [['word', L('celle du texte Word', 'that of the Word text')], ['sans', L('sans empattement (Arial)', 'sans serif (Arial)')]])}</label>
   <label>${L('couleurs', 'colours')} ${sel('figCol', [['couleur', L('couleur', 'colour')], ['gris', L('niveaux de gris (impression noir et blanc)', 'greyscale (black-and-white printing)')]])}</label>
   <label>${L('légende', 'legend')} ${sel('figLeg', [['bottom', L('en bas', 'bottom')], ['right', L('à droite', 'right')], ['top', L('en haut', 'top')]])}</label>
   <label>${L('Numéro du chapitre', 'Chapter number')} <input class="acSet" data-k="chap" type="number" min="1" max="30" style="width:64px" value="${esc(ACAD.chap || '')}" placeholder="–"></label>
   ${TH ? `<span class="cap" style="margin:0">${L('Format thèse : tableaux et figures numérotés par chapitre (Tableau 3.2) et par annexe (Tableau A.1)', 'Doctoral thesis format: tables and figures numbered by chapter (Table 3.2) and by appendix (Table A.1)')}</span>`
    : `<label>${L('Premier tableau', 'First table')} <input class="acSet" data-k="t0" type="number" min="1" style="width:64px" value="${esc(ACAD.t0 || 1)}"></label>
   <label>${L('Première figure', 'First figure')} <input class="acSet" data-k="f0" type="number" min="1" style="width:64px" value="${esc(ACAD.f0 || 1)}"></label>`}
   <label>${L('Réalisation (facultatif)', 'Prepared by (optional)')} <input class="acSet" data-k="real" type="text" style="width:170px" value="${esc(ACAD.real || '')}" placeholder="${L('ex. : M. Maomou, 2026', 'e.g. M. Maomou, 2026')}"></label>
   <label>${L('Source des données', 'Data source')} <input class="acSrc" type="text" style="width:220px" value="${esc(rep && rep.srcFile ? (ACAD.srcBy || {})[rep.srcFile] || '' : '')}" placeholder="${esc(rep && rep.srcFile ? acadSrcText(rep.srcFile, '') : L('ex. : registre de la maternité, 2025', 'e.g. maternity register, 2025'))}"></label>${typeof etudeFixHTML === 'function' ? etudeFixHTML(rep) : ''}<button class="b acReview" title="${L('Renvois, numérotation, chiffres, références, champs à compléter, analyses attendues', 'Callouts, numbering, figures, references, fields to complete, expected analyses')}">${L('Relecture avant dépôt', 'Pre-submission check')}</button></div>
   ${rep && rep._rD ? `<label>${L('Annexe « Code R »', 'Appendix "R code"')} ${sel('rcode', [['auto', L('automatique (thèse et mémoire)', 'automatic (doctoral and master\'s thesis)')], ['1', L('oui', 'yes')], ['0', L('non', 'no')]])}</label><button class="b acRcode" type="button">${L('Code R (.R)', 'R code (.R)')}</button><button class="b acRpack" type="button" title="${L('Script analyse_complete.R, fichier de données et LISEZMOI ; le script écrit les tableaux, les figures et la console dans sortie_R/', 'analyse_complete.R script, data file and README; the script writes tables, figures and console output to sortie_R/')}">${L('Analyse complète R (ZIP)', 'Full R analysis (ZIP)')}</button><span class="status acRpackSt"></span>` : ''}
   ${acadOwnShowHTML(rep)}
   <span class="cap" style="margin:0">${L('Titre du rapport et titres des points modifiables (cliquez dessus) ; tableau ou figure au choix pour chaque point.', 'Report title and point titles are editable (click them); choose table or figure for each point.')}</span>${acadWantsSig(rep) ? acadSigHTML(rep) : ''}${acadVarsHTML(rep)}</div>`; }
// Format thèse : sigles relevés automatiquement, et sigles ajoutés ou retirés par l'auteur
function acadSigHTML(rep) { const n = acadSiglesList(rep).length;
  return acadDet('sig', `${L('Liste des sigles et abréviations', 'List of abbreviations')} (${n})`, `<p class="cap">${L('Les sigles connus employés dans le rapport sont listés automatiquement. Ajoutez-en un par ligne sous la forme « SIGLE = signification » ; « SIGLE = » sans signification le retire de la liste.', 'Known abbreviations used in the report are listed automatically. Add one per line as "ABBR = meaning"; "ABBR =" with no meaning removes it from the list.')}</p>
    <textarea class="acSig" style="width:100%;min-height:60px;font-family:var(--sans)" placeholder="${L('ex. : CSU = centre de santé urbain', 'e.g. UHC = urban health centre')}">${esc(ACAD.sig || '')}</textarea>`); }
function acadHeadHTML(b) { const tag = b.level === 3 ? 'h4' : 'h3', num = b.num ? `<span class="acNum">${b.num}</span> ` : '';
  if (!b.pid) return `<${tag} class="acH">${num}${b.h}</${tag}>`;
  const c = (ACAD.pt[b.pid] || {}).show || 'auto', opts = [['auto', L('forme automatique', 'automatic form')], ['table', L('tableau', 'table')], ['fig', L('figure', 'figure')], ['both', L('tableau et figure', 'table and figure')], ['none', L('texte seul', 'text only')]];
  return `<${tag} class="acH">${num}<span class="acTitle" contenteditable="true" spellcheck="false" data-pid="${esc(b.pid)}" title="${L('Titre modifiable', 'Editable title')}">${b.h}</span> <select class="acShow noprint" data-pid="${esc(b.pid)}">${opts.map(([k, v]) => `<option value="${k}"${k === c ? ' selected' : ''}>${v}</option>`).join('')}</select></${tag}>`; }
// Étape D0 : règle commune tableau / figure ; les points dont la forme a été choisie à la main (mémorisée dans le navigateur) sont signalés
const acadOwnShow = rep => Object.keys(rep && rep._rPts || {}).filter(id => { const v = (ACAD.pt[id] || {}).show; return v && v !== 'auto'; });
function acadOwnShowHTML(rep) { const own = acadOwnShow(rep), rule = L('Règle commune : en mode article, tableau pour les variables qualitatives, tableau et figure pour les variables quantitatives, figure bivariée pour les associations significatives (format article) ; en mode mémoire, tableau et figure pour toutes.', 'Common rule: in article mode, table for qualitative variables, table and figure for quantitative variables, bivariate figure for significant associations (article format); in thesis mode, table and figure for all.');
  return `<span class="cap acRule" style="margin:0">${rule}${own.length ? ' ' + L(`${own.length} point(s) suivent une forme choisie à la main dans leur menu (choix mémorisé dans ce navigateur) :`, `${own.length} point(s) follow a form chosen by hand in their menu (choice remembered in this browser):`) + ` ${own.map(id => esc(stripTags((rep._rPts[id] || {}).titre || id))).join(', ')}.` : ''}</span>${own.length ? `<button class="b acShowReset" type="button">${L('Appliquer la même règle à tous les points', 'Apply the same rule to all points')}</button>` : ''}`; }
const acadRepOf = el => { const box = el.closest('.report[data-acad]'); return box ? ACAD_REPS[box.dataset.acad] : null; };
function acadRerender(el) { const box = el.closest('.report[data-acad]'), rep = box && ACAD_REPS[box.dataset.acad]; if (!rep) return;
  const tmp = document.createElement('div'); tmp.innerHTML = renderReportHTML(rep); box.replaceWith(tmp.firstElementChild);
  rep.sections.forEach(s => s.blocks.forEach(b => { if (b.fig && b.fig.make) try { b.fig.make(); } catch (e) { console.warn(e); } })); if (typeof addSwitchers === 'function') addSwitchers(rep); }
const acadOrdList = el => [...el.closest('.acOrd').querySelectorAll('.acOrdItem')].map(li => li.dataset.v);
if (typeof document !== 'undefined' && document.addEventListener) {
  document.addEventListener('change', e => { const t = e.target; if (!t || !t.classList) return; const k = t.dataset && t.dataset.k;
    if (t.classList.contains('acSet')) { ACAD[k] = t.value; acadSave(); acadRerender(t); }
    else if (t.classList.contains('acEtude')) { const r = acadRepOf(t); if (r && typeof etudeFixApply === 'function') { etudeFixApply(r, t.value); acadRerender(t); } }
    else if (t.classList.contains('acSig')) { ACAD.sig = t.value; ACAD_OPEN.add('sig'); acadSave(); acadRerender(t); }
    else if (t.classList.contains('acSrc')) { const rp = acadRepOf(t), fl = rp && rp.srcFile; if (fl) { const v = t.value.trim(); if (v) ACAD.srcBy[fl] = v; else delete ACAD.srcBy[fl]; acadSave(); acadRerender(t); } }
    else if (t.classList.contains('acShow')) { (ACAD.pt[t.dataset.pid] = ACAD.pt[t.dataset.pid] || {}).show = t.value; acadSave(); acadRerender(t); }
    else if (t.classList.contains('acLab')) { ACAD.lab[k] = t.value.trim(); { const rp = acadRepOf(t); if (typeof carnetAdd === 'function') carnetAdd(rp && rp.srcFile, 'label', () => L(`Libellé de la variable « ${carnetVarOf(rp, k)} » modifié`, `Label of variable "${carnetVarOf(rp, k)}" changed`)); } acadSave(); acadRerender(t); }
    else if (t.classList.contains('acMulti')) { ACAD.multi[k] = t.checked; acadSave(); acadRerender(t); }
    else if (t.classList.contains('acVal')) { const m = ACAD.vlab[k] = ACAD.vlab[k] || {}, v = t.value.trim(); if (v) m[t.dataset.v] = v; else delete m[t.dataset.v]; ACAD_OPEN.add('vl:' + k); acadSave(); acadRerender(t); }
    else if (t.classList.contains('acXls') && t.files && t.files[0]) { const rep = acadRepOf(t), st = t.closest('.row').querySelector('.acXlsSt'); st.className = 'status acXlsSt'; st.textContent = L('Lecture du formulaire…', 'Reading the form…');
      acadImportXLSForm(t.files[0], (rep && rep.acadVars) || []).then(() => acadRerender(t)).catch(err => { st.className = 'status err acXlsSt'; st.textContent = err.message; }); }
    else if (t.classList.contains('acOrdOn')) { { const rp = acadRepOf(t), lv = acadOrdList(t); if (typeof carnetAdd === 'function') carnetAdd(rp && rp.srcFile, 'label', () => L(t.checked ? `Ordre des modalités de « ${carnetVarOf(rp, k)} » : ${lv.join(' < ')}` : `Ordre des modalités de « ${carnetVarOf(rp, k)} » : ordre automatique`, t.checked ? `Category order of "${carnetVarOf(rp, k)}": ${lv.join(' < ')}` : `Category order of "${carnetVarOf(rp, k)}": automatic order`)); } ACAD.ord[k] = { on: t.checked, levels: acadOrdList(t) }; ACAD_OPEN.add('ord:' + k); acadSave(); acadRerender(t); } });
  document.addEventListener('click', e => { const t = e.target && e.target.closest && e.target.closest('.acShowReset'); if (!t) return; const r = acadRepOf(t); if (!r) return; acadOwnShow(r).forEach(id => { delete ACAD.pt[id].show; }); acadSave(); acadRerender(t); });
  // Étape D1 : code R du rapport enregistré dans un fichier .R
  document.addEventListener('click', async e => { const t = e.target && e.target.closest && e.target.closest('.acRpack'); if (!t) return; const r = acadRepOf(t), st = t.parentElement.querySelector('.acRpackSt');
    try { if (st) { st.className = 'status acRpackSt'; st.textContent = L('Préparation du paquet…', 'Preparing the package…'); } const names = await rcPackage(r); if (st) st.textContent = rcPackMsg(names); }
    catch (er) { if (st) { st.className = 'status err acRpackSt'; st.textContent = er.message; } } });
  document.addEventListener('click', e => { const t = e.target && e.target.closest && e.target.closest('.acRcode'); if (!t) return; const r = acadRepOf(t); if (r && typeof rcDownload === 'function') rcDownload(r); });
  document.addEventListener('click', e => { const t = e.target && e.target.closest && e.target.closest('.acOrdMv'); if (!t) return; e.preventDefault();
    const L0 = acadOrdList(t), i = +t.dataset.i, j = i + (+t.dataset.d); if (j < 0 || j >= L0.length) return; [L0[i], L0[j]] = [L0[j], L0[i]];
    ACAD.ord[t.dataset.k] = { on: true, levels: L0 }; ACAD_OPEN.add('ord:' + t.dataset.k); acadSave(); acadRerender(t); });
  document.addEventListener('toggle', e => { const t = e.target; if (t && t.classList && t.classList.contains('acDet')) { if (t.open) ACAD_OPEN.add(t.dataset.open); else ACAD_OPEN.delete(t.dataset.open); } }, true);
  document.addEventListener('input', e => { const t = e.target; if (!t || !t.classList) return;
    if (t.classList.contains('acTitle')) { (ACAD.pt[t.dataset.pid] = ACAD.pt[t.dataset.pid] || {}).title = t.innerText.replace(/\s+/g, ' ').trim(); acadSave(); }
    else if (t.classList.contains('acRepTitle')) { const rep = acadRepOf(t); if (rep) { const v = t.innerText.replace(/\s+/g, ' ').trim(); if (rep._tkey === undefined) acadTitle(rep); ACAD.titles[rep._tkey] = v; rep.title = v ? esc(v) : rep._title0; acadSave(); } } });
  document.addEventListener('keydown', e => { const t = e.target; if (t && t.classList && (t.classList.contains('acTitle') || t.classList.contains('acRepTitle')) && e.key === 'Enter') { e.preventDefault(); t.blur(); } });
  if (document.head) document.head.insertAdjacentHTML('beforeend', '<style>.acBar{background:#f7f9fb;border:1px solid var(--line);border-radius:4px;padding:6px 10px;margin:8px 0;font-size:.85rem}.report h3.acH{font-size:1.05rem;margin:18px 0 6px}.report h4.acH{font-size:.98rem;margin:14px 0 4px}.acNum{color:var(--accent)}.acTitle,.acRepTitle{border-bottom:1px dashed transparent;outline:none}.acTitle:hover,.acTitle:focus,.acRepTitle:hover,.acRepTitle:focus{border-bottom-color:#9ab}.acShow{font-size:.75rem;margin-left:8px;vertical-align:middle}.acTodo{background:#fff4d6;padding:0 3px}.acDet{margin:4px 0;font-size:.85rem}.acDet summary{cursor:pointer;color:var(--accent)}.acOrdList{margin:4px 0 4px 18px;padding:0}.acOrdItem{margin:2px 0}.acOrdMv{padding:0 6px;margin-right:2px;font-size:.75rem}.acValGrid{display:grid;grid-template-columns:repeat(auto-fill,minmax(260px,1fr));gap:4px 12px;margin:4px 0}.acValGrid label{display:flex;gap:6px;align-items:center}.acValGrid span{min-width:90px;color:#555;font-family:var(--mono,monospace);font-size:.8rem}.acValGrid input{flex:1}@media print{.acTodo{background:none}}</style>'); }

/* ===== Références et méthodes d'un rapport académique ===== */
// Le rapport académique porte sa propre section Méthodes : on n'ajoute que les références réellement citées et la traçabilité
const withMethods0_std = withMethods0;
const acadStdMethodsTxt = kind => { const t = withMethods0_std({ sections: [] }, kind); return (t.sections[0] && t.sections[0].blocks[0].p) || ''; };
withMethods0 = function (rep, kind, extra) { if (!rep || !rep.academic) return withMethods0_std(rep, kind, extra);
  const tmp = withMethods0_std({ sections: [] }, kind, extra), stdRefs = (tmp.sections[1] && tmp.sections[1].blocks[0].ul) || [];
  // Liste recalculée à chaque affichage : des références s'ajoutent quand l'auteur active une option (Mantel-Haenszel, bootstrap…)
  rep._refBuild = () => { const keys = [...new Set((rep.refKeys || []).concat(rep.refFn ? rep.refFn() : [], ['palualerte']))], mine = keys.map(k => REFKEY[k] && REFS.find(r => r.startsWith(REFKEY[k]))).filter(Boolean).map(refLang);
    rep._refStd = new Set(rep.refMerge ? stdRefs.filter(r => !mine.includes(r)) : []);
    return [...new Set(mine.concat(rep.refMerge ? stdRefs : []))].sort((a, b) => a.localeCompare(b)); };
  rep._refBlock = { ul: rep._refBuild() }; rep.sections.push({ title: L('Références', 'References'), _k: 'refs', blocks: [rep._refBlock] });
  rep.sections.push(traceSection(kind, rep)); acadRefresh(rep, true); return rep; };

/* ===== Analyse libre (« Analyse statistique et rapport », enquête) : Méthodes et description de l'échantillon ===== */
function acadSurvey(o) { // o : { DS, Y, yType, ev, Xs, Wc, Kc, Sc, pw, clu, stv, tests, fam, nModel, nat }
  const fr = aFr(), { DS, Y, Xs } = o, SVY = !!(o.Wc || o.Kc || o.Sc), svy = SVY ? { w: o.pw, cl: o.clu, st: o.stv, N: o.Npop, names: { w: o.Wc && o.Wc.name, cl: o.Kc && o.Kc.name, st: o.Sc && o.Sc.name, dhs: !!(o.Wc && /v005$/.test(o.Wc.key)) } } : null, all = [Y, ...Xs];
  const desc = acadLazy(() => acadDescPoints(all, { pre: 'es', svy, yKey: Y.key })), pts0 = desc(), IDX = typeof acadIndex === 'function' ? acadIndex(all) : null, idxPts = IDX ? acadLazy(IDX.points) : null;
  // Point 0 : contrôle de la qualité des données et diagramme de flux (fichier → analysées → variable dépendante renseignée → modèle)
  const AUD = typeof auditReport === 'function' ? auditReport({ D: DS, pre: 'es', flow: R => { const nY = Y.raw.filter(aFilled).length, st = o.mdl && o.mdl.state ? o.mdl.state() : null, nM = st && !st.cur.empty ? st.cur.n : null, steps = [{ n: R.n0, t: L('Observations dans le fichier', 'Observations in the file') }], excl = [];
      if (R.dropped) { excl.push({ n: R.dropped, t: L('Doublons exclus', 'Duplicates excluded') }); steps.push({ n: R.n, t: L('Observations analysées', 'Observations analysed') }); }
      if (R.n - nY) excl.push({ n: R.n - nY, t: L(`Sans valeur pour ${aQ(esc(Y.name))}`, `No value for ${aQ(esc(Y.name))}`) }); else excl.push(null);
      steps.push({ n: nY, t: L(`Analyse descriptive et bivariée (${aQ(esc(Y.name))} renseignée)`, `Descriptive and bivariate analysis (${aQ(esc(Y.name))} available)`) });
      if (Number.isFinite(nM)) { excl.push(nY - nM ? { n: nY - nM, t: L('Données incomplètes pour les variables du modèle', 'Incomplete data for the model variables') } : null); steps.push({ n: nM, t: L('Modèle multivarié (observations complètes)', 'Multivariable model (complete observations)') }); }
      return { steps, excl }; } }) : null;
  const nY = Y.raw.filter(aFilled).length;
  const design = (fr ? `Il s'agissait d'une étude transversale à visée analytique, fondée sur des données individuelles (une ligne par personne ou par unité observée) issues du fichier ${aQ(esc(DS.name))}. ` : `This was an analytical cross-sectional study based on individual data (one row per person or observed unit) from the file ${aQ(esc(DS.name))}. `)
    + (() => { const F = typeof getFrame === 'function' ? getFrame() : {}, all = F.lieu && F.periode && F.pop;
      const fr0 = [F.lieu && L(`Lieu : ${esc(F.lieu)}.`, `Setting: ${esc(F.lieu)}.`), F.periode && L(`Période de collecte : ${esc(F.periode)}.`, `Data collection period: ${esc(F.periode)}.`), F.pop && L(`Population et critères d'inclusion : ${esc(F.pop)}.`, `Population and eligibility criteria: ${esc(F.pop)}.`), F.src && L(`Sources des données et mode de mesure : ${esc(F.src)}.`, `Data sources and measurement: ${esc(F.src)}.`)].filter(Boolean).join(' ');
      return acadTodo(all ? L('Type d\'étude déduit du plan d\'analyse choisi : à confirmer.', 'Design inferred from the chosen analysis plan: to be confirmed.') : L('Type d\'étude déduit du plan d\'analyse choisi : à confirmer, et à compléter par le lieu, la période et le mode de recrutement.', 'Design inferred from the chosen analysis plan: to be confirmed and completed with setting, period and recruitment.')) + (fr0 ? ' ' + fr0 : ''); })();
  const pop = [fr ? `Le fichier comptait ${fmt((DS._aud && DS._aud.n0) || DS.n, 0)} observations${DS._aud && DS._aud.dropped.length ? ` ; ${DS._aud.dropped.length > 1 ? `${fmt(DS._aud.dropped.length, 0)} doublons ont été exclus` : 'un doublon a été exclu'}, soit ${fmt(DS.n, 0)} observations analysées` : ''}. La variable dépendante ${aQ(esc(Y.name))} était renseignée pour ${fmt(nY, 0)} d'entre elles${DS.n - nY ? (DS.n - nY > 1 ? ` ; ${fmt(DS.n - nY, 0)} observations sans valeur pour cette variable ont été exclues des analyses qui la concernent` : ' ; une observation sans valeur pour cette variable a été exclue des analyses qui la concernent') : ''}.` : `The file contained ${fmt((DS._aud && DS._aud.n0) || DS.n, 0)} observations${DS._aud && DS._aud.dropped.length ? `; ${DS._aud.dropped.length > 1 ? `${fmt(DS._aud.dropped.length, 0)} duplicates were` : 'one duplicate was'} excluded, leaving ${fmt(DS.n, 0)} observations analysed` : ''}. The outcome ${aQ(esc(Y.name))} was available for ${fmt(nY, 0)}${DS.n - nY ? `; ${fmt(DS.n - nY, 0)} ${DS.n - nY > 1 ? 'observations' : 'observation'} without a value ${DS.n - nY > 1 ? 'were' : 'was'} excluded from the analyses involving it` : ''}.`,
    // Effectif de chaque modèle (complet et, s'il est présenté, réduit) ; recalculé quand l'auteur change de modèle
    () => { const st = o.mdl && o.mdl.state ? o.mdl.state() : null, nF = st && !st.full.empty ? st.full.n : o.nModel; if (!(o.fam && nF)) return '';
      const red = st && st.reduced && st.cur === st.reduced ? st.reduced : null;
      return red ? L(`Le modèle multivarié complet aurait porté sur ${fmt(nF, 0)} observations complètes pour l'ensemble des variables (${fmt(DS.n - nF, 0)} exclues) ; le modèle réduit présenté a porté sur ${fmt(red.n, 0)} observations complètes (${fmt(DS.n - red.n, 0)} exclues).`, `The full multivariable model would have used ${fmt(nF, 0)} observations complete for all variables (${fmt(DS.n - nF, 0)} excluded); the reduced model shown used ${fmt(red.n, 0)} complete observations (${fmt(DS.n - red.n, 0)} excluded).`)
        : L(`Le modèle multivarié a porté sur les ${fmt(nF, 0)} observations complètes pour l'ensemble des variables retenues (${fmt(DS.n - nF, 0)} exclues).`, `The multivariable model used the ${fmt(nF, 0)} observations complete for all selected variables (${fmt(DS.n - nF, 0)} excluded).`); },
    SVY ? (fr ? `Le plan de sondage a été pris en compte${o.Wc ? ` : poids ${aQ(esc(o.Wc.name))}` : ''}${o.Kc ? `${o.Wc ? ',' : ' :'} grappes ${aQ(esc(o.Kc.name))}` : ''}${o.Sc ? `, strates ${aQ(esc(o.Sc.name))}` : ''}. Les estimations portant sur une partie des observations (sous-groupe, réponses renseignées, observations complètes d'un modèle) ont été faites sur domaine : le plan complet est gardé et le calcul est restreint au sous-groupe, comme la fonction subset du paquet R survey.` : `The survey design was accounted for${o.Wc ? `: weights ${aQ(esc(o.Wc.name))}` : ''}${o.Kc ? `, clusters ${aQ(esc(o.Kc.name))}` : ''}${o.Sc ? `, strata ${aQ(esc(o.Sc.name))}` : ''}. Estimates based on part of the observations (a subgroup, the answers given, the complete observations of a model) were computed as domain estimates: the full design is kept and the computation is restricted to the subgroup, as with the subset function of the R survey package.`) : ''];
  const TL = TYPE_LAB(), dictCols = [...all, o.Wc, o.Kc, o.Sc].filter(Boolean), dict = () => acadDict(dictCols, c => TL[c.type] || c.type, DS.n);
  // Analyse statistique : seulement les procédures utilisées
  const T = (o.tests || []).join(' '), tl = [], refs = new Set(acadRefs(pts0));
  if (/khi|chi/i.test(T)) tl.push(L('le test du khi-deux de Pearson', 'Pearson\'s chi-square test')); if (/Fisher/.test(T)) tl.push(L('le test exact de Fisher (tableau 2 × 2 dont un effectif attendu était inférieur à 5)', 'Fisher\'s exact test (2 × 2 table with an expected count below 5)'));
  if (/Welch/.test(T)) { tl.push(L('le test t de Welch (Welch, 1947)', 'Welch\'s t test (Welch, 1947)')); refs.add('welch'); } if (/Mann/.test(T)) { tl.push(L('le test de Mann-Whitney (Mann et Whitney, 1947)', 'the Mann-Whitney test (Mann and Whitney, 1947)')); refs.add('mw'); }
  if (/ANOVA/.test(T)) tl.push(L('l\'analyse de variance à un facteur', 'one-way analysis of variance')); if (/Kruskal/.test(T)) { tl.push(L('le test de Kruskal-Wallis (Kruskal et Wallis, 1952)', 'the Kruskal-Wallis test (Kruskal and Wallis, 1952)')); refs.add('kw'); }
  if (/Pearson/.test(T)) tl.push(L('le coefficient de corrélation de Pearson', 'Pearson\'s correlation coefficient')); if (/Wald/.test(T)) { tl.push(L('un test de Wald tenant compte du plan de sondage', 'a design-based Wald test')); refs.add('lumley'); }
  if (IDX) IDX.refs.forEach(k => refs.add(k)); if (AUD) AUD.refs.forEach(k => refs.add(k));
  const an = [], andList = a => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + L(' et ', ' and ') + a[a.length - 1];
  // Phrases recalculées à chaque affichage (fonctions) : elles suivent les réglages faits dans le rapport (bootstrap, modèle réduit ou complet, Mantel-Haenszel)
  if (AUD) an.push(aMG('qc', () => AUD.methods()));
  if (typeof carnetSection === 'function') an.push(aMG('qc', L('Les décisions prises pendant l\'analyse (contrôle des données, choix des variables, tests et modèle) ont été consignées automatiquement, avec leur date et leur heure, dans un carnet de décisions présenté en annexe.', 'Decisions taken during the analysis (data check, choice of variables, tests and model) were recorded automatically, with date and time, in a decision log given in the appendix.')));
  if (IDX) an.push(aMG('desc', () => IDX.methods()));
  if (o.biv) { an.push(aMG('biv', () => acadBivMethods(o.biv.procs))); o.biv.refs.forEach(k => refs.add(k)); }
  else if (tl.length) an.push(aMG('biv', (fr ? `Les associations avec ${aQ(esc(Y.name))} ont été testées par ${andList(tl)}` : `Associations with ${aQ(esc(Y.name))} were tested with ${andList(tl)}`) + (/Welch|Mann|ANOVA|Kruskal/.test(T) ? L(' ; le test non paramétrique a été retenu lorsque la distribution était asymétrique (coefficient d\'asymétrie supérieur à 1 en valeur absolue).', '; the non-parametric test was used when the distribution was skewed (absolute skewness above 1).') : '.')));
  if (o.mdl) an.push(aMG('mod', () => o.mdl.methods()));
  else if (o.fam) { const mn = { binomial: L('régression logistique (rapports de cotes bruts et ajustés)', 'logistic regression (crude and adjusted odds ratios)'), poisson: L('régression de Poisson, ou binomiale négative (paramètre de dispersion estimé par maximum de vraisemblance, comme MASS::glm.nb) en cas de surdispersion (rapports de taux bruts et ajustés)', 'Poisson regression, or negative binomial (dispersion parameter estimated by maximum likelihood, as in MASS::glm.nb) if overdispersed (crude and adjusted rate ratios)'), gaussian: L('régression linéaire (différences de moyennes brutes et ajustées)', 'linear regression (crude and adjusted mean differences)') }[o.fam];
    an.push(aMG('mod', L(`Les facteurs associés ont été estimés par ${mn}, avec leur intervalle de confiance à 95 %, sur les observations complètes.`, `Associated factors were estimated by ${mn}, with 95% confidence intervals, on complete observations.`)));
    if (o.fam === 'binomial' && !SVY) { an.push(aMG('mod', L('La discrimination du modèle a été mesurée par l\'aire sous la courbe ROC et sa calibration par le test de Hosmer-Lemeshow (Hosmer et al., 2013).', 'Model discrimination was measured by the area under the ROC curve and calibration by the Hosmer-Lemeshow test (Hosmer et al., 2013).'))); refs.add('hosmer'); }
    if (SVY) { an.push(aMG('mod', L('Les estimations ont été pondérées et leurs variances calculées par linéarisation de Taylor, comme dans le paquet R survey (Lumley, 2004).', 'Estimates were weighted and variances computed by Taylor linearisation, as in the R survey package (Lumley, 2004).'))); refs.add('lumley'); } }
  // Données appariées et concordance (p32_apparie.js) : phrases présentes seulement si des paires sont déclarées
  const PRS = typeof acadPairs === 'function' ? acadPairs(o) : null; if (PRS) an.push(aMG('biv', () => PRS.methods()));
  an.push(aMG('miss', L('Les données manquantes n\'ont pas été imputées : chaque description porte sur les observations renseignées pour la variable' + (o.fam ? ', et le modèle sur les cas complets.' : '.'), 'Missing data were not imputed: each description uses the observations available for the variable' + (o.fam ? ', and the model uses complete cases.' : '.'))));
  if (tl.length || o.fam || o.biv || o.mdl) an.push(aMG('biv', L('Le seuil de signification a été fixé à 5 % (tests bilatéraux).', 'The significance level was set at 5% (two-sided tests).')));
  // Étape C3d : recommandations selon le type d'étude déclaré (STROBE par défaut)
  { const R = typeof etudeReportingSentence === 'function' ? etudeReportingSentence('enquete') : null; if (R) { an.push(aMG('pres', R.p)); refs.add(R.ref); } else { an.push(aMG('pres', L('La présentation suit les recommandations STROBE pour les études observationnelles (von Elm et al., 2007).', 'Reporting follows the STROBE recommendations for observational studies (von Elm et al., 2007).'))); refs.add('strobe'); } }
  const methods = acadMethodsSection({ nat: o.nat, design, pop, dict, analysis: () => acadDescTag(acadDescMethods(acadProcs(desc()), SVY)).concat(...an.map(x => x && x.g ? [x] : typeof x === 'function' ? x() : [x])) });
  const intro = fr ? `L'échantillon comptait ${fmt(DS.n, 0)} observations. Pour chaque variable, la description porte sur les observations renseignées.` : `The sample included ${fmt(DS.n, 0)} observations. Each variable is described on the observations with data.`;
  const results = { title: L('Résultats', 'Results'), role: 'results', _absY: o.Y ? o.Y.key : '', blocks: [], _src: (AUD ? [{ lazy: AUD.points }] : []).concat([{ h: L('Description de l\'échantillon', 'Description of the sample') }, { p: intro }, { lazy: desc }]).concat(idxPts ? [{ lazy: idxPts }] : [], o.biv ? o.biv.src : []).concat(o.mdl ? o.mdl.src : []).concat(PRS ? PRS.src : []) };
  // Références qui dépendent des réglages faits dans le rapport (modèle, Mantel-Haenszel, bootstrap)
  const refFn = () => [].concat(o.mdl ? o.mdl.refs() : [], PRS ? PRS.refs() : [], o.biv && typeof acadBootOn === 'function' && acadBootOn(o.biv.procs) ? ['efron'] : [], o.biv && typeof acadPadjMethod === 'function' && acadPadjMethod() && o.biv.procs._nt >= 2 ? [acadPadjMethod() === 'bh' ? 'bh' : 'holm'] : [], acadDiscussion(o, SVY, PRS).ns.length ? ['hoenig'] : []);
  return { methods, results, refKeys: [...refs], refFn, vars: all, limits: () => acadLimits(o, SVY), discussion: () => acadDiscussionBlocks(acadDiscussion(o, SVY, PRS)) }; }

/* ===== Limites (cahier des charges § 6) : seulement les phrases dont la règle se déclenche, recalculées à chaque affichage ===== */
function acadLimits(o, SVY, noNs) { const { DS, Y } = o, out = [], QQ = s => aQ(esc(s)), lst = a => { const u = [...new Set(a)]; return u.slice(0, 6).map(QQ).join(', ') + (u.length > 6 ? L(' et d\'autres', ' and others') : ''); };
  const B = o.biv && o.biv.stats, R = B ? B.res.filter(r => !r.skip && r.test && Number.isFinite(r.test.p)) : [], st = o.mdl && o.mdl.state ? o.mdl.state() : null, M = st && !st.cur.empty ? st.cur : null;
  // Devis transversal : vocabulaire d'association
  out.push(L('Étude transversale : les associations observées ne permettent pas de conclure à une relation de cause à effet.', 'Cross-sectional study: the associations observed do not establish cause and effect.'));
  // Causalité inverse : rappel général dès qu'il y a des variables explicatives
  if ((o.Xs || []).length) out.push(L('Vérifier qu\'aucune variable explicative n\'est une conséquence de la variable dépendante plutôt qu\'une cause (causalité inverse) : une telle variable doit être retirée de l\'analyse des facteurs associés, ou interprétée comme une conséquence.', 'Check that no explanatory variable is a consequence of the outcome rather than a cause (reverse causation): such a variable should be removed from the analysis of associated factors, or interpreted as a consequence.'));
  // Plus de 5 % de données manquantes sur une variable du modèle (ou de l'analyse, s'il n'y a pas de modèle)
  const vars = M ? [Y].concat(M.design.map(d => d.c)) : [Y].concat(o.Xs), mp = c => c.raw.filter(v => !aFilled(v)).length / DS.n, hiM = vars.filter(c => mp(c) > 0.05);
  if (hiM.length) out.push(L(`Plus de 5 % de données manquantes pour ${hiM.map(c => `${QQ(acadLab(c))} (${aPc(mp(c))})`).join(', ')}${M ? ` : le modèle porte sur les cas complets (${fmt(M.n, 0)} observations sur ${fmt(DS.n, 0)})` : ''} ; si ces données ne manquent pas au hasard, les résultats peuvent être biaisés.`,
    `More than 5% missing data for ${hiM.map(c => `${QQ(acadLab(c))} (${aPc(mp(c))})`).join(', ')}${M ? `: the model uses complete cases (${fmt(M.n, 0)} of ${fmt(DS.n, 0)} observations)` : ''}; if these data are not missing at random, results may be biased.`));
  // Plan de sondage : pris en compte, ou colonnes qui y ressemblent sans plan déclaré
  if (SVY) out.push(o.Sc ? L('Le plan de sondage (poids, grappes, strates) a été pris en compte ; une strate ne comptant qu\'une grappe ne contribue pas à la variance.', 'The survey design (weights, clusters, strata) was accounted for; a stratum with a single cluster does not contribute to the variance.')
    : L('Le plan de sondage a été pris en compte par les poids et les grappes ; aucune strate n\'a été indiquée, ce qui rend les intervalles légèrement conservateurs.', 'Weights and clusters were accounted for; no strata were given, so intervals are slightly conservative.'));
  else { const dz = DS.cols.filter(c => /^(m|h)?v0(01|05|21|22|23)$|^(poids|weight|wt|ponderation|pond|psu|grappe|cluster)$/i.test(String(c.name).trim()));
    if (dz.length) out.push(L(`Le fichier contient des colonnes qui ressemblent à un plan de sondage (${lst(dz.map(c => c.name))}) : si les données viennent d'une enquête à plan de sondage complexe (EDS, MICS), il faut déclarer les poids, les grappes et les strates, faute de quoi les intervalles de confiance sont trop étroits.`,
      `The file contains columns that look like a survey design (${lst(dz.map(c => c.name))}): if the data come from a complex survey (DHS, MICS), weights, clusters and strata must be declared, otherwise confidence intervals are too narrow.`)); }
  // Effectifs faibles : moins de 30 observations dans un groupe, ou effectif attendu < 5 (test exact)
  const small = R.filter(r => ['fisher', 'ffh'].includes(r.test.name) || (r.rows || []).some(q => q.n < 30) || (r.groups || []).some(g => g.d.n < 30) || (r.kind === 'num' && B.bin && Math.min(r.g1.n, r.g0.n) < 30));
  if (small.length) out.push(L(`Effectifs faibles (moins de 30 observations dans un groupe, ou effectif attendu inférieur à 5) pour ${lst(small.map(r => acadLab(r.c)))} : estimations imprécises.`, `Small numbers (fewer than 30 observations in a group, or an expected count below 5) for ${lst(small.map(r => acadLab(r.c)))}: imprecise estimates.`));
  // IC très larges : amplitude > 30 points de % ou rapport borne supérieure / borne inférieure d'un OR > 10 (analyse bivariée et modèle)
  const wide = R.filter(r => (r.rows || []).some(q => q.hi - q.lo > 0.30 || (!q.ref && q.orHi / q.orLo > 10))).map(r => acadLab(r.c));
  if (M && M.main && (M.main.fam === 'binomial' || M.main.fam === 'poisson')) M.terms.forEach((tm, k) => { const se = M.main.fit.se[k + 1]; if (!M.sep.has(k) && Number.isFinite(se) && Math.exp(2 * M.main.q * se) > 10) wide.push(acadLab(tm.d.c)); });
  const mhC = o.mdl && o.mdl.mh && o.mdl.mh.calc ? o.mdl.mh.calc() : null;
  if (mhC && !mhC.few) mhC.strata.forEach((q, k) => { const w = mhC.r.woolf[k]; if (!w.ne && w.hi / w.lo > 10) wide.push(`${acadLab(mhC.P.st)} = ${bVal(mhC.P.st, q.s)} (${L('strate de Mantel-Haenszel', 'Mantel-Haenszel stratum')})`); });
  if (wide.length) out.push(L(`Intervalles de confiance très larges pour ${lst(wide)} (amplitude de plus de 30 points de pourcentage, ou borne supérieure de l'OR plus de 10 fois la borne inférieure) : ces estimations sont peu précises.`, `Very wide confidence intervals for ${lst(wide)} (more than 30 percentage points, or an OR upper bound more than 10 times the lower bound): these estimates are imprecise.`));
  // Régression ordinale : hypothèse des cotes proportionnelles non tenue
  const oP = o.mdl && o.mdl.ord ? o.mdl.ord.points() : [], bad = oP[0] && oP[0]._poBad;
  if (bad) out.push(L(`Régression ordinale : l'hypothèse des cotes proportionnelles ne tenait pas${bad[0] === '*' ? '' : ` pour ${lst(bad)}`} ; l'OR cumulé commun résume mal ${bad[0] === '*' || bad.length > 1 ? 'ces effets' : 'cet effet'}, qui change d'un seuil à l'autre.`, `Ordinal regression: the proportional-odds assumption did not hold${bad[0] === '*' ? '' : ` for ${lst(bad)}`}; the common cumulative OR summarises ${bad[0] === '*' || bad.length > 1 ? 'these effects' : 'this effect'} poorly, as it changes from one threshold to the next.`));
  // Résultats non significatifs
  const ns = R.filter(r => r.test.p >= 0.05); if (ns.length && !noNs) out.push(L(`L'absence de différence significative pour ${lst(ns.map(r => acadLab(r.c)))} ne prouve pas l'absence d'association (puissance limitée).`, `The absence of a significant difference for ${lst(ns.map(r => acadLab(r.c)))} does not prove the absence of an association (limited power).`));
  // Plus de 5 tests sur la même question : corrections de Holm ou de Benjamini-Hochberg
  if (R.length > 5 && !(typeof acadPadjMethod === 'function' && acadPadjMethod(R.length))) out.push(L(`${R.length} tests bivariés ont porté sur la même variable dépendante : le risque de faux positifs augmente ; une correction de Holm ou de Benjamini-Hochberg peut être appliquée, et les hypothèses définies avant l'analyse doivent être privilégiées.`, `${R.length} bivariate tests addressed the same outcome: the risk of false positives increases; a Holm or Benjamini-Hochberg correction can be applied, and hypotheses set before the analysis should be favoured.`));
  return out; }

/* ===== « Éléments pour la discussion » (cahier des charges § 3 et § 6) : aide non rédigée, recalculée à chaque affichage =====
   Trois rubriques : limites détectées ; résultats non significatifs avec leur estimation et leur IC (sans puissance observée) ;
   résultats principaux à comparer avec la littérature (à compléter par l'auteur). */
function acadDiscussion(o, SVY, PRS) { const sc = aSemi(), QQ = s => aQ(esc(s)), ns = [], lit = [];
  const est = e => `${e.eff} = ${bF(e.est, 2)}${sc}${L('IC 95 % : ', '95% CI: ')}${bCI(e.lo, e.hi)}${sc}${aP(e.p)}`;
  const todo = () => acadTodo(L('comparer avec les études publiées sur le même indicateur, dans des populations et des contextes proches ; discuter les raisons d\'un éventuel écart.', 'compare with published studies of the same indicator, in similar populations and settings; discuss the reasons for any difference.'));
  const cl = L(' : ', ': '), add = (e, tag) => { const lab = QQ(e.lab) + (e.lev ? ` = ${QQ(e.lev)}` : '') + (tag ? ` (${tag})` : ''); if (e.p < 0.05) lit.push(`${lab}${cl}${est(e)}. ${todo()}`); else ns.push(`${lab}${cl}${est(e)}`); };
  // Modèle multivarié (effets ajustés), sinon analyse bivariée
  const mP = o.mdl && o.mdl.points ? o.mdl.points() : [], mS = mP[0] && mP[0]._sum;
  if (mS && mS.length) mS.forEach(e => add(e, L('ajusté', 'adjusted')));
  else if (o.biv && o.biv.stats) o.biv.stats.res.filter(r => !r.skip && r.test && Number.isFinite(r.test.p)).forEach(r => { const lab = QQ(acadLab(r.c)), q = r.rows && r.rows.length === 2 ? r.rows[1] : null;
    const e = q && Number.isFinite(q.or) ? `${L('OR brut', 'crude OR')} = ${bF(q.or, 2)}${sc}${L('IC 95 % : ', '95% CI: ')}${bCI(q.orLo, q.orHi)}${sc}${aP(r.test.p)}` : (r.eff ? bEffTxt(r.eff, true, bDir(r, o.biv)) + sc : '') + aP(r.test.p);
    if (r.test.p < 0.05) lit.push(`${lab}${cl}${e}. ${todo()}`); else ns.push(`${lab}${cl}${e}`); });
  // Régression ordinale
  const oP = o.mdl && o.mdl.ord ? o.mdl.ord.points() : [], oS = oP[0] && oP[0]._sum; if (oS) oS.forEach(e => add(e, L('régression ordinale', 'ordinal regression')));
  // Données appariées : avant-après (changement significatif ou non) et concordance (à comparer aux études de validation)
  (PRS ? PRS.points() : []).forEach(pt => { const s = pt._pair; if (!s) return;
    if (s.type === 'conc') lit.push(`${s.titre}${cl}${acadTodo(L('comparer le niveau d\'accord avec celui des études de validation de ces deux sources ou mesures.', 'compare the level of agreement with that of validation studies of these two sources or measurements.'))}`);
    else if (s.p < 0.05) lit.push(`${s.titre} (${aP(s.p)})${cl}${acadTodo(L('comparer l\'ampleur du changement avec celle d\'interventions ou de suivis comparables.', 'compare the size of the change with that of comparable interventions or follow-ups.'))}`);
    else if (Number.isFinite(s.p)) ns.push(`${s.titre}${cl}${aP(s.p)}`); });
  lit.push(L('Cohérence avec les enquêtes nationales et les données de routine du pays : ', 'Consistency with national surveys and routine data for the country: ') + acadTodo(L('à compléter', 'to be completed')),
    L('Forces de l\'étude (taille, qualité des données, méthode) : ', 'Strengths of the study (size, data quality, methods): ') + acadTodo(L('à compléter', 'to be completed')),
    L('Conséquences pour la pratique, les programmes ou la recherche : ', 'Implications for practice, programmes or research: ') + acadTodo(L('à compléter', 'to be completed')));
  return { limits: acadLimits(o, SVY, true), ns, lit }; }
function acadDiscussionBlocks(D) { const b = [{ p: `<i>${L('Aide à la rédaction, produite automatiquement à partir des résultats : elle signale ce qu\'il faut discuter, mais doit être reformulée et complétée par l\'auteur ; elle ne remplace pas la discussion.', 'Writing aid, produced automatically from the results: it points out what should be discussed, but must be rewritten and completed by the author; it does not replace the discussion.')}</i>` },
    { p: `<b>${L('Limites détectées', 'Limitations detected')}</b>` }, { ul: D.limits }];
  if (D.ns.length) b.push({ p: `<b>${L('Résultats non significatifs, à ne pas surinterpréter', 'Non-significant results, not to be over-interpreted')}</b>` }, { ul: D.ns },
    { p: L('Un résultat non significatif ne prouve pas l\'absence d\'effet : l\'intervalle de confiance indique les effets encore compatibles avec les données, et c\'est lui qu\'il faut discuter. Ne pas calculer de « puissance observée » après coup : elle n\'apporte rien de plus que la valeur p (Hoenig et Heisey, 2001).', 'A non-significant result does not prove the absence of an effect: the confidence interval shows the effects still compatible with the data, and it is what should be discussed. Do not compute an "observed power" after the fact: it adds nothing to the p-value (Hoenig and Heisey, 2001).') });
  b.push({ p: `<b>${L('Comparaisons à faire avec la littérature', 'Comparisons to make with the literature')}</b>` }, { ul: D.lit }); return b; }

/* ===== Projet d'analyse guidé : Méthodes, description de l'échantillon et échelles ===== */
function acadProjetParts(o) { // o : { M, D, nat, dictDefs }
  const fr = aFr(), { M, D } = o, defOf = c => ((o.dictDefs || {})[norm(c.key)] || {}).def;
  D.cols.forEach(c => { const d = String(defOf(c) || '').trim(); c._defLab = d && d.length <= 80 ? d : ''; });
  const cols = D.cols.filter(c => ['num', 'count', 'bin', 'cat', 'ord', 'text'].includes(c.type) && !c.isScore && !/^(id|ident|identifiant|code|numero|num|no|n)$/.test(norm(c.key))
    && !(['cat', 'text'].includes(c.type) && new Set(c.raw.filter(aFilled)).size > Math.max(20, D.n / 2) && !acadIsMultiAuto(c.raw) && ACAD.multi[norm(c.key)] !== true)).slice(0, 40);
  const desc = acadLazy(() => acadDescPoints(cols, { pre: 'pj' })), scales = acadLazy(() => (D.scales || []).flatMap(e => e.cap ? ptCap(e, D, { pre: 'pj' }) : [ptScale(e, D, { pre: 'pj' })]).filter(Boolean)), pts0 = desc().concat(scales());
  const refs = new Set(acadRefs(pts0)), TL = TYPE_LAB2();
  const design = (M.type_etude ? (fr ? `Type d'étude : ${esc(M.type_etude)}.` : `Study design: ${esc(M.type_etude)}.`) : acadTodo(L('Type d\'étude à préciser par l\'auteur (transversale, série temporelle, données agrégées par zone, avant-après…).', 'Study design to be specified by the author (cross-sectional, time series, area-level data, before-after…).')))
    + (M.unite ? ' ' + (fr ? `Unité d'observation : ${esc(M.unite)}.` : `Unit of observation: ${esc(M.unite)}.`) : '');
  const pop = [fr ? `Les données comprenaient ${fmt(D.n, 0)} unités et ${D.cols.length} variables (fichier ${aQ(esc(D.name))})${M.lieu ? `, ${esc(M.lieu)}` : ''}${M.periode ? `, ${esc(M.periode)}` : ''}.` : `The data included ${fmt(D.n, 0)} units and ${D.cols.length} variables (file ${aQ(esc(D.name))})${M.lieu ? `, ${esc(M.lieu)}` : ''}${M.periode ? `, ${esc(M.periode)}` : ''}.`];
  const dict = () => acadDict(D.cols, c => TL[c.type] || c.type, D.n);
  if (M.population) pop.push(L(`Population et critères d'inclusion : ${esc(M.population)}.`, `Population and eligibility criteria: ${esc(M.population)}.`)); if (M.sources_donnees) pop.push(L(`Sources des données et mode de mesure : ${esc(M.sources_donnees)}.`, `Data sources and measurement: ${esc(M.sources_donnees)}.`));
  // Texte habituel du projet sans sa première phrase (description) ni ses phrases sur Likert et Cronbach, remplacées par celles des points
  // Étape D0 : carte et indice de Moran seulement s'il existe une colonne de zones géographiques (sinon ni phrase ni référence)
  const spatial = !!(o.D && o.D.cols.some(c => c.type === 'zone')), std = acadStdMethodsTxt('projet'), rest = std.replace(/^[^.]*\.\s*/, '').split(/(?<=\.)\s+(?=[A-ZÀ-Ý])/).filter(s => !/Likert|Cronbach/i.test(s)).join(' ');
  if (typeof auditReport === 'function' && o.D) ['tukey77', 'strobe'].forEach(k => refs.add(k));
  const analysis = () => (typeof auditReport === 'function' && o.D ? [aMG('qc', auditReport({ D: o.D }).methods())] : []).concat(acadDescTag(acadDescMethods(acadProcs(desc().concat(scales())), false))).concat(typeof carnetSection === 'function' ? [aMG('qc', L('Les décisions prises pendant l\'analyse (contrôle des données, types de variables, méthode de chaque hypothèse) ont été consignées automatiquement, avec leur date et leur heure, dans un carnet de décisions présenté en annexe.', 'Decisions taken during the analysis (data check, variable types, method for each hypothesis) were recorded automatically, with date and time, in a decision log given in the appendix.'))] : []).concat(String(rest || '').split(/(?<=\.)\s+(?=[A-ZÀ-Ý])/).filter(Boolean).filter(s => spatial || !/Moran/.test(s)).map(s => spatial ? s : s.replace(/description et carte/, 'description').replace(/description and map/, 'description')).map(s => aMG(acadMethGuess(s), s)), [aMG('miss', L('Les données manquantes n\'ont pas été imputées.', 'Missing data were not imputed.'))]);
  return { methods: acadMethodsSection({ nat: o.nat, design, pop, dict, analysis }), desc, scales, refKeys: [...refs], vars: cols }; }

/* ===== Indice composite (étape B4d ; avenant n° 2, § 1.7) =====
   Définition gardée dans ACAD.idx (navigateur) : { nom, vars (clés), rev (clés inversées), method ('z' ou 'acp'), quint }.
   L'indice (et ses quintiles) devient une colonne du fichier, recalculée à chaque chargement si toutes ses composantes sont présentes. */
const aIdx = () => (ACAD.idx = Array.isArray(ACAD.idx) ? ACAD.idx : []);
let IDX_OPEN = false, IDX_MSG = '';
// Valeurs numériques d'une composante : variable quantitative, ou échelle ordonnée codée 1, 2, 3… dans l'ordre de l'échelle
function idxValues(c) { if (['num', 'count', 'ord'].includes(c.type)) { const v = c.v && c.v.length === c.raw.length ? c.v : c.raw.map(numv); if (v.some(Number.isFinite)) return v.map(x => Number.isFinite(x) ? x : NaN); }
  if (c.isIndex) return null; const oi = typeof acadOrd === 'function' && ['cat', 'text', 'bin'].includes(c.type) ? acadOrd(c) : null;
  return oi ? oi.lab.map(l => { const k = l === null ? -1 : oi.levels.indexOf(l); return k >= 0 ? k + 1 : NaN; }) : null; }
// Construit l'indice sur les observations complètes et l'ajoute (ou le remplace) dans D.cols ; proj : fichier du projet guidé (quintiles de type ordinal)
function idxBuild(D, def, proj) { const C = def.vars.map(k => D.cols.find(c => c.key === k)); if (C.length < 2 || C.some(c => !c)) return null;
  const V = C.map(idxValues); if (V.some(v => !v)) return null; const N = D.cols[0].raw.length, ids = []; for (let i = 0; i < N; i++) if (V.every(v => Number.isFinite(v[i]))) ids.push(i);
  if (ids.length < C.length + 3) return null;
  const rev = C.map(c => (def.rev || []).includes(c.key)), res = compositeIndex(ids.map(i => V.map(v => v[i])), rev, def.method), key = norm(def.nom), full = new Array(N).fill(NaN); ids.forEach((i, r) => full[i] = res.score[r]);
  const q = def.quint ? quintileCut(res.score) : null, qf = new Array(N).fill(NaN); if (q) ids.forEach((i, r) => qf[i] = q[r]);
  const info = { def, key, nom: def.nom, names: C.map(c => acadLab(c)), keys: C.map(c => c.key), rev, n: ids.length, nMiss: N - ids.length, res, qKey: q ? key + '_quintile' : null, qNom: q ? def.nom + '_quintile' : null };
  const put = col => { const j = D.cols.findIndex(c => c.key === col.key); if (j >= 0) D.cols[j] = col; else D.cols.push(col); };
  put({ key, name: def.nom, raw: full.map(v => Number.isFinite(v) ? String(+v.toFixed(6)) : ''), v: full, type: 'num', isIndex: true, idxInfo: info, miss: N - ids.length });
  if (q) put({ key: info.qKey, name: info.qNom, raw: qf.map(v => Number.isFinite(v) ? 'Q' + v : ''), v: qf, levels: ['Q1', 'Q2', 'Q3', 'Q4', 'Q5'], type: proj ? 'ord' : 'cat', isIndex: true, idxInfo: info, miss: N - ids.length });
  return info; }
// Analyse libre : retire les anciens indices, puis reconstruit ceux dont toutes les composantes sont présentes
function idxApplyAll() { if (typeof DS === 'undefined' || !DS) return; DS.cols = DS.cols.filter(c => !c.isIndex); aIdx().forEach(d => idxBuild(DS, d)); }
const idxInfos = cols => [...new Set((cols || []).filter(Boolean).map(c => c.idxInfo).filter(Boolean))];
const idxList = (a, rv) => a.map((s, j) => aQ(esc(s)) + (rv && rv[j] ? L(' (inversée)', ' (reversed)') : '')).join(', ');
// Méthodes : une phrase par indice utilisé
function idxMethodsText(I) { const R = I.res, nm = aQ(esc(I.nom)), inv = I.names.filter((_, j) => I.rev[j]), invL = inv.map(s => aQ(esc(s))).join(', ');
  return L(`L'indice ${nm} a été construit à partir de ${I.names.length} variables (${I.names.map(s => aQ(esc(s))).join(', ')}), sur les ${fmt(I.n, 0)} observations complètes pour ces variables, selon les étapes du manuel de l'OCDE (Nardo et al., 2008) : ${R.method === 'acp' ? 'l\'indice est le score sur le premier axe d\'une analyse en composantes principales de la matrice des corrélations (Jolliffe et Cadima, 2016), dont le signe a été choisi pour que l\'indice varie dans le même sens que la majorité des variables ; la part de variance expliquée, la valeur propre et les corrélations des variables avec l\'axe sont rapportées' : 'chaque variable a été centrée et réduite (écart-type de l\'échantillon), puis l\'indice a été calculé comme la moyenne de ces scores, chaque variable ayant le même poids'}.`
    + (inv.length ? ` Avant le calcul, ${invL} ${inv.length > 1 ? 'ont été inversées' : 'a été inversée'} (valeur remplacée par minimum + maximum − valeur), pour que toutes les variables varient dans le même sens.` : '')
    + ` Les composantes n'ayant pas la même unité, leur cohérence interne a été mesurée par l'alpha de Cronbach des composantes centrées réduites (alpha standardisé ; Cronbach, 1951) ; une composante qui va en sens contraire des autres (poids négatif sur le premier axe de l'ACP, orienté comme la majorité) est signalée.`
    + (I.qKey ? ` L'indice a ensuite été découpé en quintiles (Q1 : les 20 % les plus faibles ; Q5 : les 20 % les plus élevés), comme l'indice de richesse des enquêtes démographiques et de santé (Filmer et Pritchett, 2001) ; les bornes sont les quantiles empiriques de type 7 (méthode par défaut de R), et la variable ${aQ(esc(I.qNom))} est traitée comme ordinale.` : ''),
    `The ${nm} index was built from ${I.names.length} variables (${I.names.map(s => aQ(esc(s))).join(', ')}), on the ${fmt(I.n, 0)} observations complete for these variables, following the steps of the OECD handbook (Nardo et al., 2008): ${R.method === 'acp' ? 'the index is the score on the first axis of a principal component analysis of the correlation matrix (Jolliffe and Cadima, 2016), its sign chosen so that the index varies in the same direction as most variables; the share of variance explained, the eigenvalue and the correlations of the variables with the axis are reported' : 'each variable was standardised (sample standard deviation), and the index was computed as the mean of these scores, each variable having the same weight'}.`
    + (inv.length ? ` Before computation, ${invL} ${inv.length > 1 ? 'were' : 'was'} reversed (value replaced by minimum + maximum − value), so that all variables vary in the same direction.` : '')
    + ` As the components do not share the same unit, internal consistency was measured by Cronbach's alpha of the standardised components (standardised alpha; Cronbach, 1951); a component varying in the opposite direction to the others (negative weight on the first PCA axis, oriented like the majority) is flagged.`
    + (I.qKey ? ` The index was then cut into quintiles (Q1: the lowest 20%; Q5: the highest 20%), like the wealth index of the Demographic and Health Surveys (Filmer and Pritchett, 2001); cut-offs are type 7 empirical quantiles (R default), and ${aQ(esc(I.qNom))} is treated as ordinal.` : '')); }
const idxRefs = I => ['oecd08', 'cronbach'].concat(I.res.method === 'acp' ? ['jolliffe'] : [], I.qKey ? ['filmer'] : []);
// Tableau de construction : composante, sens, poids, corrélation avec l'indice
function idxTable(I) { const R = I.res, ac = R.method === 'acp';
  return { caption: `${L('Construction de l\'indice', 'Construction of the index')} ${aQ(esc(I.nom))} (n = ${fmt(I.n, 0)})`, head: [L('Composante', 'Component'), L('Sens', 'Direction'), L('Poids', 'Weight'), L('Corrélation avec l\'indice', 'Correlation with the index')],
    rows: I.names.map((s, j) => [esc(s), I.rev[j] ? L('inversé', 'reversed') : L('direct', 'direct'), bF(R.w[j], 3), bF(R.load[j], 2)]),
    note: [ac ? L(`Premier axe de l'ACP de la matrice des corrélations : valeur propre ${bF(R.eig, 2)}, ${aPc(R.pct / 100)} de la variance totale ; poids : coefficients du premier vecteur propre, appliqués aux variables centrées réduites.`, `First axis of the PCA of the correlation matrix: eigenvalue ${bF(R.eig, 2)}, ${aPc(R.pct / 100)} of total variance; weights: first eigenvector coefficients, applied to standardised variables.`)
      : L(`Moyenne des scores centrés réduits : poids 1/${R.k} pour chaque composante.`, `Mean of standardised scores: weight 1/${R.k} for each component.`),
      I.rev.some(Boolean) ? L('Sens « inversé » : valeur remplacée par (minimum + maximum − valeur) avant le calcul.', 'Direction "reversed": value replaced by (minimum + maximum − value) before computation.') : '',
      L(`Alpha de Cronbach des composantes centrées réduites : ${bF(R.alpha, 2)}.`, `Cronbach's alpha of the standardised components: ${bF(R.alpha, 2)}.`), I.nMiss ? (I.nMiss > 1 ? L(`${fmt(I.nMiss, 0)} observations incomplètes exclues.`, `${fmt(I.nMiss, 0)} incomplete observations excluded.`) : L('Une observation incomplète exclue.', 'One incomplete observation excluded.')) : ''].filter(Boolean).join(' ') }; }
function idxSentences(I) { const R = I.res, mn = Math.min(...R.load), mx = Math.max(...R.load), at = typeof alphaTxt === 'function' ? alphaTxt(R.alpha) : '';
  return [L(`L'indice ${aQ(esc(I.nom))} a été calculé sur les ${fmt(I.n, 0)} observations complètes pour ses ${R.k} composantes${I.nMiss ? ` (${fmt(I.nMiss, 0)} ${I.nMiss > 1 ? 'exclues' : 'exclue'} pour données manquantes)` : ''}.`, `The ${aQ(esc(I.nom))} index was computed on the ${fmt(I.n, 0)} observations complete for its ${R.k} components${I.nMiss ? ` (${fmt(I.nMiss, 0)} excluded for missing data)` : ''}.`),
    R.method === 'acp' ? L(`Le premier axe de l'analyse en composantes principales résumait ${aPc(R.pct / 100)} de la variance totale (valeur propre : ${bF(R.eig, 2)}) ; les corrélations des composantes avec l'indice allaient de ${bF(mn, 2)} à ${bF(mx, 2)}.`, `The first principal component summarised ${aPc(R.pct / 100)} of total variance (eigenvalue: ${bF(R.eig, 2)}); correlations of the components with the index ranged from ${bF(mn, 2)} to ${bF(mx, 2)}.`)
      : L(`Chaque composante avait le même poids ; les corrélations des composantes avec l'indice allaient de ${bF(mn, 2)} à ${bF(mx, 2)}.`, `Each component had the same weight; correlations of the components with the index ranged from ${bF(mn, 2)} to ${bF(mx, 2)}.`),
    L(`La cohérence interne des composantes était ${at} (alpha de Cronbach standardisé : ${bF(R.alpha, 2)}).`, `Internal consistency of the components was ${at} (standardised Cronbach's alpha: ${bF(R.alpha, 2)}).`),
    I.qKey ? L(`L'indice a été découpé en quintiles, de Q1 (20 % les plus faibles) à Q5 (20 % les plus élevés) : variable ${aQ(esc(I.qNom))}.`, `The index was cut into quintiles, from Q1 (lowest 20%) to Q5 (highest 20%): variable ${aQ(esc(I.qNom))}.`) : ''].filter(Boolean); }
const idxAlerts = I => I.names.map((s, j) => I.res.neg[j] ? L(`${aQ(esc(s))} allait en sens contraire des autres composantes (poids négatif sur le premier axe de l'ACP ; corrélation moyenne avec les autres : ${bF(I.res.mr[j], 2)}) : vérifier son sens (l'inverser) ou la retirer de l'indice.`, `${aQ(esc(s))} varied in the opposite direction to the other components (negative weight on the first PCA axis; mean correlation with the others: ${bF(I.res.mr[j], 2)}): check its direction (reverse it) or remove it from the index.`) : '').filter(Boolean);
// Point du rapport académique, Méthodes, références et traçabilité pour les indices utilisés dans l'analyse
function acadIndex(cols) { const IS = idxInfos(cols); if (!IS.length) return null;
  return { points: () => IS.map(I => acadPoint({ id: 'idx:' + I.key, titre: L(`Construction de l'indice ${aQ(esc(I.nom))}`, `Construction of the ${aQ(esc(I.nom))} index`), level: 3, resultats: idxSentences(I), prudence: idxAlerts(I), def: 'table', table: idxTable(I) })),
    methods: () => IS.map(idxMethodsText), refs: [...new Set([].concat(...IS.map(idxRefs)))] }; }
const idxTrace = cols => idxInfos(cols).map(I => [L(`Indice composite ${aQ(esc(I.nom))}`, `Composite index ${aQ(esc(I.nom))}`), `${I.res.method === 'acp' ? L('premier axe de l\'ACP (matrice des corrélations, signe aligné sur la majorité)', 'first PCA axis (correlation matrix, sign aligned with the majority)') : L('moyenne des scores centrés réduits', 'mean of standardised scores')}${aSemi()}${idxList(I.names, I.rev)}${aSemi()}n = ${fmt(I.n, 0)}${I.qKey ? L(' ; quintiles (quantiles de type 7)', '; quintiles (type 7 quantiles)') : ''}`]);
// Panneau « Construire un indice composite » de l'analyse libre
function idxPanelHTML() { if (typeof DS === 'undefined' || !DS) return ''; const cand = DS.cols.filter(c => !c.isIndex && idxValues(c)), D = aIdx().filter(d => DS.cols.some(c => c.key === norm(d.nom) && c.isIndex));
  if (cand.length < 2) return '';
  return `<section><details id="idxBox"${IDX_OPEN ? ' open' : ''}><summary><b>${L('Construire un indice composite (facultatif)', 'Build a composite index (optional)')}</b></summary>
   <p class="cap">${L('Un indice résume plusieurs variables quantitatives ou ordinales en un seul score (par exemple un indice de niveau de vie). Cochez les composantes, inversez celles qui varient en sens contraire, puis choisissez la méthode. L\'indice est calculé sur les observations complètes et devient une variable utilisable dans l\'analyse ; sa construction est gardée dans ce navigateur.', 'An index summarises several quantitative or ordinal variables in a single score (for example a standard-of-living index). Tick the components, reverse those varying in the opposite direction, then choose the method. The index is computed on complete observations and becomes a variable usable in the analysis; its construction is kept in this browser.')}</p>
   <div class="grid"><label class="f"><span>${L('Nom de l\'indice', 'Index name')}</span><input id="idxName" placeholder="indice_niveau_vie"></label>
   <label class="f"><span>${L('Méthode', 'Method')}</span><select id="idxMeth"><option value="z">${L('Moyenne des scores centrés réduits', 'Mean of standardised scores')}</option><option value="acp">${L('Premier axe d\'une ACP (matrice des corrélations)', 'First PCA axis (correlation matrix)')}</option></select></label>
   <label class="f"><span>${L('Quintiles', 'Quintiles')}</span><span><input type="checkbox" id="idxQ"> ${L('Découper aussi en quintiles (Q1 = le plus faible)', 'Also cut into quintiles (Q1 = lowest)')}</span></label></div>
   <div class="tw"><table><thead><tr><th>${L('Composante', 'Component')}</th><th>${L('Inverser', 'Reverse')}</th><th>${L('Variable', 'Variable')}</th></tr></thead><tbody>${cand.map(c => `<tr><td><input type="checkbox" class="idxUse" data-k="${esc(c.key)}"></td><td><input type="checkbox" class="idxRev" data-k="${esc(c.key)}"></td><td>${esc(c.name)}</td></tr>`).join('')}</tbody></table></div>
   <div class="row"><button class="b primary" id="idxGo">${L('Construire l\'indice', 'Build the index')}</button><span class="status" id="idxSt">${IDX_MSG}</span></div>
   ${D.length ? `<p>${L('Indices construits :', 'Indices built:')}</p><ul>${D.map(d => { const I = DS.cols.find(c => c.key === norm(d.nom)).idxInfo; return `<li><b>${esc(d.nom)}</b>${L(' : ', ': ')}${d.method === 'acp' ? L('ACP', 'PCA') : L('scores centrés réduits', 'standardised scores')}, ${idxList(I.names, I.rev)}${aSemi()}n = ${fmt(I.n, 0)}${aSemi()}α = ${bF(I.res.alpha, 2)}${I.qKey ? L(' ; quintiles', '; quintiles') : ''} <button class="b" data-idxdel="${esc(norm(d.nom))}">${L('Retirer', 'Remove')}</button></li>`; }).join('')}</ul>` : ''}
   </details></section>`; }
function idxBind() { const box = document.getElementById('idxBox'); if (!box) return; box.addEventListener('toggle', () => { IDX_OPEN = box.open; });
  const go = document.getElementById('idxGo'); if (go) go.onclick = () => { const nom = (document.getElementById('idxName').value || '').trim(), use = [...box.querySelectorAll('.idxUse:checked')].map(b => b.dataset.k), rv = [...box.querySelectorAll('.idxRev:checked')].map(b => b.dataset.k).filter(k => use.includes(k));
    const st = m => { IDX_MSG = ''; document.getElementById('idxSt').textContent = m; };
    if (!nom || use.length < 2) return st(L('Donnez un nom et cochez au moins deux composantes.', 'Give a name and tick at least two components.'));
    if (DS.cols.some(c => c.key === norm(nom) && !c.isIndex)) return st(L('Ce nom est déjà celui d\'une variable du fichier.', 'This name is already a variable of the file.'));
    const def = { nom, vars: use, rev: rv, method: document.getElementById('idxMeth').value, quint: document.getElementById('idxQ').checked }, I = idxBuild({ cols: DS.cols.filter(c => !c.isIndex), n: DS.n }, def);
    if (!I) return st(L('Indice impossible : trop peu d\'observations complètes pour ces composantes.', 'Index not possible: too few complete observations for these components.'));
    ACAD.idx = aIdx().filter(d => norm(d.nom) !== norm(nom)).concat([def]); acadSave(); idxApplyAll(); IDX_OPEN = true;
    if (typeof carnetAdd === 'function') carnetAdd(DS.name, 'index', () => L(`Indice « ${nom} » construit : ${def.method === 'acp' ? 'premier axe de l\'ACP' : 'moyenne des scores centrés réduits'} ; composantes : ${I.names.join(', ')}${rv.length ? ` (inversées : ${I.names.filter((_, j) => I.rev[j]).join(', ')})` : ''} ; n = ${I.n} ; alpha = ${bF(I.res.alpha, 2)}${def.quint ? ' ; quintiles' : ''}`, `Index "${nom}" built: ${def.method === 'acp' ? 'first PCA axis' : 'mean of standardised scores'}; components: ${I.names.join(', ')}${rv.length ? ` (reversed: ${I.names.filter((_, j) => I.rev[j]).join(', ')})` : ''}; n = ${I.n}; alpha = ${bF(I.res.alpha, 2)}${def.quint ? '; quintiles' : ''}`));
    IDX_MSG = L(`Indice « ${nom} » construit (n = ${fmt(I.n, 0)} ; alpha = ${bF(I.res.alpha, 2)})${I.res.neg.some(Boolean) ? ' ; attention : une composante va en sens contraire des autres' : ''}.`, `Index "${nom}" built (n = ${fmt(I.n, 0)}; alpha = ${bF(I.res.alpha, 2)})${I.res.neg.some(Boolean) ? '; warning: a component varies in the opposite direction to the others' : ''}.`); renderVarPanel(); };
  box.querySelectorAll('[data-idxdel]').forEach(b => b.onclick = () => { if (typeof carnetAdd === 'function') carnetAdd(DS.name, 'index', () => L(`Indice « ${b.dataset.idxdel} » retiré`, `Index "${b.dataset.idxdel}" removed`)); ACAD.idx = aIdx().filter(d => norm(d.nom) !== b.dataset.idxdel); acadSave(); idxApplyAll(); IDX_OPEN = true; IDX_MSG = ''; renderVarPanel(); }); }
