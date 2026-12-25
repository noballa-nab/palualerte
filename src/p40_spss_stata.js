/* ===== Étape D4 : syntaxe SPSS (analyse.sps) et do-file Stata (analyse.do) du rapport académique =====
   Mêmes points que le code R, dans le même ordre et sous les mêmes numéros. Commandes natives des deux logiciels ;
   chaque résultat à comparer au rapport est aussi écrit sur une ligne « » Tableau | ligne | mesure = valeur » (Stata),
   et les valeurs du rapport sont rappelées en commentaire. PaluAlerte n'exécute pas ces fichiers.
   D4a : lecture des données, audit, variables qualitatives, choix multiples, variables quantitatives, tests bivariés non pondérés.
   Les autres points (modèles, échelles, données appariées, enquêtes pondérées) sont signalés en commentaire. */

// Noms de variables valides dans les deux logiciels : lettres minuscules, chiffres et _, 28 caractères au plus, uniques
const SS_RES = new Set(['all', 'and', 'by', 'eq', 'ge', 'gt', 'le', 'lt', 'ne', 'not', 'or', 'to', 'with', 'if', 'in', 'using', 'byte', 'int', 'long', 'float', 'double', 'str', 'strl', 'n', 'pi', 'e']);
function ssNames(D) { const m = new Map(), used = new Set();
  (D && D.cols || []).forEach(c => { let b = String(c.name === undefined ? c.key : c.name).trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '');
    if (!b || !/^[a-z]/.test(b)) b = 'v_' + b; b = b.slice(0, 28).replace(/_+$/, ''); if (SS_RES.has(b)) b += '_v';
    let s = b, k = 2; while (used.has(s)) s = b.slice(0, 25) + '_' + k++; used.add(s); m.set(c.key, s); });
  return m; }
// Libellés affichés (sans guillemets, accents graves ni dollars, qui ont un sens dans Stata)
const ssLab = s => rTxt(s).replace(/[`$"]/g, "'").replace(/\s+/g, ' ').trim();
const spQ = s => '"' + String(s).replace(/"/g, '""') + '"';
// Chaîne Stata : les caractères " ` $ sont écrits par char() pour ne pas être interprétés
const stQ = s => { const p = String(s).split(/([`$"])/); return p.map((x, i) => i % 2 ? `char(${x.charCodeAt(0)})` : `"${x}"`).filter(x => x !== '""').join(' + ') || '""'; };
const ssNum = (v, d) => Number.isFinite(v) ? fmt(v, d) : '–';
const ssPct = v => ssNum(100 * v, 1);

// Valeurs du fichier qui correspondent à une modalité du rapport (recodage de l'échelle, libellés…)
function ssRawOf(r, raw) { if (!r.map) return [raw]; const out = []; r.map.forEach((u, f) => { if (u === raw) out.push(f); }); return out.length ? out : [raw]; }

/* ----- Contexte : données, noms, langue ----- */
function ssCtx(rep) { const D = rep._rD, N = ssNames(D), Dd = rcData(rep), fr = aFr();
  const v = c => N.get(c.key) || 'v_inconnue';
  return { rep, D, N, Dd, fr, v, sps: [], do: [], exp: [], tag: '' }; }
const ssC = s => '* ' + String(s).replace(/\s+/g, ' ').replace(/[.\s]+$/, '') + '.';  // commentaire SPSS (fini par un point)
const stC = s => '* ' + String(s).replace(/\s+/g, ' ');
// Résultat à comparer : ligne Stata, valeur attendue (rapport) pour l'essai automatique
const stA = s => '"' + ssLab(s) + '"';  // argument de comparer : un seul mot entre guillemets
function ssCmp(X, lig, mes, stExpr, v, o = {}) { X.do.push(`comparer ${stA(X.tag)} ${stA(lig)} ${stA(mes)} "${stExpr}"`);
  if (Number.isFinite(v)) X.exp.push(Object.assign({ tag: X.tag, lig: ssLab(lig), mes, v }, o)); }
// Valeur attendue dans SPSS seulement (recherchée parmi les nombres des tableaux SPSS du point)
const ssSpss = (X, lig, mes, v, o = {}) => { if (Number.isFinite(v)) X.exp.push(Object.assign({ tag: X.tag, lig: ssLab(lig), mes, v, prog: 'spss' }, o)); };

/* ----- En-têtes ----- */
function ssHead(X) { const { rep, Dd, D, N, fr } = X, fn = Dd ? Dd.name : 'donnees.csv', title = ssLab(rep.title), d = new Date().toISOString().slice(0, 10);
  // Colonnes du fichier seulement : les scores et indices calculés par PaluAlerte n'y figurent pas
  const cols = (D.cols || []).filter(c => !rcComputed(c)), del = Dd ? Dd.delim : ';', vars = cols.map(c => N.get(c.key));
  const warn = L('PaluAlerte n\'exécute pas ce fichier : lancez-le vous-même, puis comparez les résultats aux valeurs du rapport rappelées en commentaire (lignes « Valeurs du rapport »).', 'PaluAlerte does not run this file: run it yourself, then compare the results with the report values recalled in comments ("Report values" lines).');
  // --- SPSS
  const S = X.sps; S.push(ssC(`PaluAlerte ${CONFIG.version} : ${L('syntaxe SPSS du rapport', 'SPSS syntax of the report')} « ${title} » (${d} ; doi:${CONFIG.doi})`), ssC(warn),
    ssC(L('Mêmes points que le code R (analyse_complete.R), dans le même ordre ; les numéros des tableaux sont ceux du rapport', 'Same points as the R code (analyse_complete.R), in the same order; table numbers are those of the report')),
    ssC(L(`Gardez ce fichier dans le dossier de « ${fn} ». Si SPSS ne trouve pas le fichier, retirez l'astérisque de la ligne CD ci-dessous et indiquez ce dossier`, `Keep this file in the folder of "${fn}". If SPSS cannot find the file, remove the asterisk of the CD line below and give that folder`)),
    '* CD "C:/chemin/du/dossier".',
    ssC(L('PRESERVE et RESTORE (à la fin) : le point décimal n\'est imposé que pendant cette syntaxe, vos réglages sont ensuite rétablis', 'PRESERVE and RESTORE (at the end): the decimal point is set only while this syntax runs, your settings are then restored')),
    'PRESERVE.', 'SET DECIMAL=DOT.', '',
    ssC(L('1. Lecture des données : toutes les colonnes en texte, comme dans PaluAlerte', '1. Reading the data: every column as text, as in PaluAlerte')),
    `GET DATA /TYPE=TXT /FILE=${spQ(fn)} /ENCODING='UTF8' /ARRANGEMENT=DELIMITED /DELCASE=LINE /FIRSTCASE=2 /DELIMITERS=${spQ(del === '\t' ? '\\t' : del)} /QUALIFIER='"'`,
    '  /VARIABLES=' + vars.map(n => `${n} A1000`).join(' ') + '.',
    'DATASET NAME donnees WINDOW=FRONT.',
    `VARIABLE LABELS ${cols.map(c => `${N.get(c.key)} ${spQ(ssLab(acadLab(c)))}`).join(' /')}.`,
    ssC(L('Valeurs manquantes : cellule vide ou NA, N/A, ., NaN, -, NULL, ND, NS, #N/A (comme dans PaluAlerte)', 'Missing values: empty cell or NA, N/A, ., NaN, -, NULL, ND, NS, #N/A (as in PaluAlerte)')),
    `DO REPEAT v = ${vars.join(' ')}.`, 'COMPUTE v = LTRIM(RTRIM(v)).', 'IF ANY(LOWER(v), "na", "n/a", ".", "nan", "-", "null", "nd", "ns", "#n/a") v = "".', 'END REPEAT.', 'EXECUTE.');
  // --- Stata
  const T = X.do; T.push(stC(`PaluAlerte ${CONFIG.version} : ${L('do-file Stata du rapport', 'Stata do-file of the report')} « ${title} » (${d} ; doi:${CONFIG.doi})`), stC(warn),
    stC(L('Mêmes points que le code R (analyse_complete.R), dans le même ordre ; les numéros des tableaux sont ceux du rapport.', 'Same points as the R code (analyse_complete.R), in the same order; table numbers are those of the report.')),
    stC(L(`Gardez ce fichier dans le dossier de « ${fn} », puis lancez-le depuis ce dossier (double-clic sur le fichier, ou commande cd).`, `Keep this file in the folder of "${fn}", then run it from that folder (double-click the file, or use cd).`)),
    stC(L('Testé avec Stata 16.', 'Tested with Stata 16.')), 'version 16', 'clear all', 'local _largeur = c(linesize)', 'set linesize 255', 'local _abrev = c(varabbrev)', 'set varabbrev off  // ' + L('noms de variables complets (pas d\'abréviation)', 'full variable names (no abbreviation)'),
    stC(L('Ligne « » Tableau | ligne | mesure = valeur » : résultat à comparer au rapport', '"» Table | row | measure = value" line: result to compare with the report')),
    'capture program drop comparer', 'program define comparer', '  args tab ligne mesure valeur', '  display as text "» `tab\' | `ligne\' | `mesure\' = " as result %21.15g (`valeur\')', 'end', '',
    stC(L('1. Lecture des données : toutes les colonnes en texte, comme dans PaluAlerte', '1. Reading the data: every column as text, as in PaluAlerte')),
    `import delimited using ${stQ(fn)}, delimiters(${del === '\t' ? 'tab' : stQ(del)}) varnames(nonames) stringcols(_all) encoding("utf-8") bindquote(strict) clear`,
    'drop in 1', stC(L('ligne des noms de colonnes', 'row of column names')));
  vars.forEach((n, i) => T.push(`capture rename v${i + 1} ${n}`));
  T.push(...cols.map(c => `label variable ${N.get(c.key)} ${stQ(ssLab(acadLab(c)))}`),
    stC(L('Valeurs manquantes : cellule vide ou NA, N/A, ., NaN, -, NULL, ND, NS, #N/A (comme dans PaluAlerte)', 'Missing values: empty cell or NA, N/A, ., NaN, -, NULL, ND, NS, #N/A (as in PaluAlerte)')),
    `foreach v of varlist ${vars.join(' ')} {`, '  quietly replace `v\' = strtrim(`v\')', '  quietly replace `v\' = "" if inlist(lower(`v\'), "na", "n/a", ".", "nan", "-", "null", "nd", "ns", "#n/a")', '}');
  // Audit : codes déclarés manquants, doublons de l'identifiant
  if (Dd && (Dd.recoded.length || Dd.id)) { S.push('', ssC(L('2. Audit des données (mêmes décisions que dans PaluAlerte)', '2. Data audit (same decisions as in PaluAlerte)'))); T.push('', stC(L('2. Audit des données (mêmes décisions que dans PaluAlerte)', '2. Data audit (same decisions as in PaluAlerte)')));
    Dd.recoded.forEach(r => { const n = X.v(r.c), codes = r.codes.filter(Number.isFinite);
      S.push(`COMPUTE #v = $SYSMIS.`, `IF (${n} <> "") #v = NUMBER(REPLACE(REPLACE(${n}, " ", ""), ",", ".", 1), F40).`, `IF ANY(#v, ${codes.join(', ')}) ${n} = "".`, ssC(L('codes déclarés manquants', 'codes declared missing')));
      T.push(`quietly replace ${n} = "" if inlist(real(subinstr(subinstr(${n}, " ", "", .), ",", ".", 1)), ${codes.join(', ')})  // ${L('codes déclarés manquants', 'codes declared missing')}`); });
    if (Dd.id) { const n = X.v(Dd.id);
      S.push('COMPUTE ordre_ = $CASENUM.', `SORT CASES BY ${n} ordre_.`, `COMPUTE double_ = (${n} <> "" & ${n} = LAG(${n})).`, 'SELECT IF double_ = 0.', 'SORT CASES BY ordre_.', 'DELETE VARIABLES ordre_ double_.', ssC(L('doublons de l\'identifiant : première ligne gardée', 'duplicate identifiers: first row kept')));
      T.push('generate long _ordre = _n', `bysort ${n} (_ordre): drop if _n > 1 & ${n} != ""  // ${L('doublons de l\'identifiant : première ligne gardée', 'duplicate identifiers: first row kept')}`, 'sort _ordre', 'drop _ordre'); } }
  S.push(''); T.push(''); }

// Variable numérique (virgule ou point décimal, espaces retirés), comme nombre() du code R
function ssNumVar(X, c, nm) { const n = X.v(c);
  if (rcComputed(c)) { X.sps.push(`COMPUTE ${nm} = ${n}.`); X.do.push(`capture drop ${nm}`, `quietly generate double ${nm} = ${n}`); return; }  // variable recalculée plus haut (§ 3)
  X.sps.push(`COMPUTE ${nm} = $SYSMIS.`, `IF (${n} <> "") ${nm} = NUMBER(REPLACE(REPLACE(${n}, " ", ""), ",", ".", 1), F40).`, `VARIABLE LABELS ${nm} ${spQ(ssLab(acadLab(c)))}.`);
  X.do.push(`capture drop ${nm}`, `quietly generate double ${nm} = real(subinstr(subinstr(${n}, " ", "", .), ",", ".", 1))`, `label variable ${nm} ${stQ(ssLab(acadLab(c)))}`); }
// Variable codée 1, 2, … dans l'ordre du rapport, avec ses libellés ; autre = code des modalités regroupées
function ssCode(X, c, nm, levels, other) { const n = X.v(c), K = levels.length + (other ? 1 : 0);
  X.sps.push(`RECODE ${n} ${levels.map((l, j) => '(' + l.raw.map(spQ).join(' ') + `=${j + 1})`).join(' ')} (ELSE=${other ? K : 'SYSMIS'}) INTO ${nm}.`);
  if (other) X.sps.push(`IF (${n} = "") ${nm} = $SYSMIS.`);
  X.sps.push(`VARIABLE LABELS ${nm} ${spQ(ssLab(acadLab(c)))}.`, `VALUE LABELS ${nm} ${levels.concat(other ? [{ lab: other }] : []).map((l, j) => `${j + 1} ${spQ(ssLab(l.lab))}`).join(' ')}.`, `FORMATS ${nm} (F3.0).`);
  X.do.push(`capture drop ${nm}`, `quietly generate ${nm} = .`);
  levels.forEach((l, j) => l.raw.forEach(f => X.do.push(`quietly replace ${nm} = ${j + 1} if ${n} == ${stQ(f)}`)));
  if (other) X.do.push(`quietly replace ${nm} = ${K} if missing(${nm}) & ${n} != ""`);
  X.do.push(`capture label drop l_${nm}`, `label define l_${nm} ${levels.concat(other ? [{ lab: other }] : []).map((l, j) => `${j + 1} ${stQ(ssLab(l.lab))}`).join(' ')}`, `label values ${nm} l_${nm}`, `label variable ${nm} ${stQ(ssLab(acadLab(c)))}`);
  return K; }
// IC de Wilson dans SPSS (pas de commande native en version 26) : formule de Wilson sur un jeu de données agrégé (k succès sur n)
function spsWilson(X, agg, title, cat) { X.sps.push('DATASET DECLARE ic_.', agg, 'DATASET ACTIVATE ic_.', `SELECT IF NOT SYSMIS(${cat}).`,
    'COMPUTE pct = 100 * k / n.', 'COMPUTE #z = IDF.NORMAL(0.975, 0, 1).', 'COMPUTE #c = (k / n + #z ** 2 / (2 * n)) / (1 + #z ** 2 / n).', 'COMPUTE #h = #z * SQRT(k / n * (1 - k / n) / n + #z ** 2 / (4 * n ** 2)) / (1 + #z ** 2 / n).',
    'COMPUTE ic_bas = 100 * (#c - #h).', 'COMPUTE ic_haut = 100 * (#c + #h).', 'FORMATS k n (F8.0) pct ic_bas ic_haut (F8.1).',
    `SUMMARIZE /TABLES=${cat} k n pct ic_bas ic_haut /FORMAT=LIST NOCASENUM NOTOTAL /CELLS=NONE /TITLE=${spQ(title)}.`, 'DATASET ACTIVATE donnees.', 'DATASET CLOSE ic_.'); }
const ssWilsonTitle = X => `${X.tag} : ${L('IC 95 % de Wilson (formule de Wilson, comme dans le rapport)', 'Wilson 95% CI (Wilson formula, as in the report)')}`;

/* ----- § 5.1 et 5.2 : variable qualitative ----- */
function ssQual(X, r) { const c = r.c, nm = 'c_' + X.v(c).slice(0, 26), lv = r.rows.filter(q => q.raw !== r.oth).map(q => ({ raw: ssRawOf(r, q.raw), lab: q.m }));
  const other = r.keep && r.rows.some(q => q.raw === r.oth) ? r.oth : null, K = ssCode(X, c, nm, lv, other), rows = r.rows;
  X.sps.push(ssC(L('Valeurs du rapport', 'Report values') + ' : ' + rows.map(q => `${ssLab(q.m)} ${ssNum(q.n, 0)} (${ssPct(q.p)} %${q.lo !== undefined ? ' ; IC ' + ssPct(q.lo) + '–' + ssPct(q.hi) : ''})`).join(' ; ')), `FREQUENCIES VARIABLES=${nm} /ORDER=ANALYSIS.`);
  spsWilson(X, `AGGREGATE /OUTFILE=ic_ /BREAK=${nm} /k=N.\nDATASET ACTIVATE ic_.\nAGGREGATE /OUTFILE=* MODE=ADDVARIABLES /n=SUM(k).\nDATASET ACTIVATE donnees.`, ssWilsonTitle(X), nm);
  X.do.push(stC(L('Valeurs du rapport', 'Report values') + ' : ' + rows.map(q => `${ssLab(q.m)} ${ssNum(q.n, 0)} (${ssPct(q.p)} % ; IC ${ssPct(q.lo)}–${ssPct(q.hi)})`).join(' ; ')), `tabulate ${nm}`,
    stC(L('IC 95 % de Wilson de chaque modalité', 'Wilson 95% CI of each category')), `forvalues j = 1/${K} {`, `  quietly generate byte _m = (${nm} == \`j') if !missing(${nm})`, '  quietly ci proportions _m, wilson', `  local lab : label l_${nm} \`j'`,
    `  comparer ${stA(X.tag)} "\`lab'" "n" "r(N)*r(proportion)"`, `  comparer ${stA(X.tag)} "\`lab'" "%" "100*r(proportion)"`, `  comparer ${stA(X.tag)} "\`lab'" ${stQ(L('IC bas', 'CI low'))} "100*r(lb)"`, `  comparer ${stA(X.tag)} "\`lab'" ${stQ(L('IC haut', 'CI high'))} "100*r(ub)"`, '  drop _m', '}');
  rows.forEach(q => { [['n', q.n], ['%', 100 * q.p], [L('IC bas', 'CI low'), 100 * q.lo], [L('IC haut', 'CI high'), 100 * q.hi]].forEach(([m, v]) => { if (Number.isFinite(v)) X.exp.push({ tag: X.tag, lig: ssLab(q.m), mes: m, v }); }); });
  X.do.push(`quietly count if !missing(${nm})`); ssCmp(X, L('Total', 'Total'), 'n', 'r(N)', r.N); ssSpss(X, L('Total', 'Total'), 'n', r.N); }

/* ----- § 5.3 : question à choix multiple ----- */
function ssMulti(X, r) { const g = r.g, rows = r.rows, yes = ['1', 'true', 'vrai', 'oui', 'yes'];
  X.sps.push(ssC(L('Valeurs du rapport', 'Report values') + ' : ' + rows.map(q => `${ssLab(q.m)} ${ssNum(q.n, 0)} (${ssPct(q.p)} %)`).join(' ; ')));
  X.do.push(stC(L('Valeurs du rapport', 'Report values') + ' : ' + rows.map(q => `${ssLab(q.m)} ${ssNum(q.n, 0)} (${ssPct(q.p)} %)`).join(' ; ')), 'capture drop _rep _o*');
  if (g.kind === 'b') { const cols = rows.map(q => X.v(g.optCol[q.o]));
    X.sps.push(`COMPUTE rep_ = ${cols.map(n => `${n} <> ""`).join(' | ')}.`); rows.forEach((q, j) => X.sps.push(`COMPUTE o${j + 1}_ = ANY(LOWER(${cols[j]}), ${yes.map(spQ).join(', ')}).`));
    X.do.push(`quietly generate byte _rep = ${cols.map(n => `${n} != ""`).join(' | ')}`); rows.forEach((q, j) => X.do.push(`quietly generate byte _o${j + 1} = inlist(lower(${cols[j]}), ${yes.map(stQ).join(', ')}) if _rep`)); }
  else { const n = X.v(g.col);
    X.sps.push(`COMPUTE rep_ = ${n} <> "".`, `STRING #s (A1002).`, `COMPUTE #s = CONCAT(" ", REPLACE(REPLACE(${n}, ",", " "), ";", " "), " ").`);
    rows.forEach((q, j) => X.sps.push(`COMPUTE o${j + 1}_ = CHAR.INDEX(#s, ${spQ(' ' + q.o + ' ')}) > 0.`));
    X.do.push(`quietly generate byte _rep = ${n} != ""`, `quietly generate strL _s = " " + ustrregexra(${n}, "[\\s,;]+", " ") + " "`); rows.forEach((q, j) => X.do.push(`quietly generate byte _o${j + 1} = strpos(_s, ${stQ(' ' + q.o + ' ')}) > 0 if _rep`)); X.do.push('drop _s'); }
  // SPSS : une ligne par option (VARSTOCASES), puis IC de Wilson
  X.sps.push('DATASET DECLARE ic_.', `AGGREGATE /OUTFILE=ic_ /BREAK= /n=SUM(rep_) ${rows.map((q, j) => `/k${j + 1}=SUM(o${j + 1}_)`).join(' ')}.`, 'DATASET ACTIVATE ic_.',
    `VARSTOCASES /MAKE k FROM ${rows.map((q, j) => `k${j + 1}`).join(' ')} /INDEX=option.`, `VALUE LABELS option ${rows.map((q, j) => `${j + 1} ${spQ(ssLab(q.m))}`).join(' ')}.`, 'DATASET ACTIVATE donnees.');
  spsWilson(X, '', ssWilsonTitle(X), 'option'); X.sps.splice(X.sps.lastIndexOf('DATASET DECLARE ic_.'), 1); X.sps.push(`DELETE VARIABLES rep_ ${rows.map((q, j) => `o${j + 1}_`).join(' ')}.`);
  rows.forEach((q, j) => { X.do.push(`quietly ci proportions _o${j + 1}, wilson`); ssCmp(X, q.m, 'n', 'r(N)*r(proportion)', q.n); ssCmp(X, q.m, '%', '100*r(proportion)', 100 * q.p); ssCmp(X, q.m, L('IC bas', 'CI low'), '100*r(lb)', 100 * q.lo); ssCmp(X, q.m, L('IC haut', 'CI high'), '100*r(ub)', 100 * q.hi); });
  X.do.push('drop _rep _o*'); }

/* ----- § 5.4 : variable quantitative ----- */
function ssQuant(X, r, lig) { const c = r.c, nm = 'n_' + X.v(c).slice(0, 26), d = r.d || {}, mc = r.mc, sw = r.sw; ssNumVar(X, c, nm);
  const dd = r.dd, f = v => ssNum(v, r.amt ? 0 : dd + 1), rv = L('Valeurs du rapport', 'Report values') + ` : n = ${d.n} ; ${L('moyenne', 'mean')} ${f(d.mean)} (${L('ET', 'SD')} ${f(d.sd)}) ; ${L('médiane', 'median')} ${f(d.median)} [${f(d.q1)}–${f(d.q3)}] ; min–max ${f(d.min)}–${f(d.max)} ; G1 ${ssNum(d.skew, 2)} ; G2 ${ssNum(d.kurt, 2)}${sw ? ` ; Shapiro-Wilk W = ${ssNum(sw.W, 3)}` : ''}`;
  // SPSS : DESCRIPTIVES (G1 et G2 comme le rapport), EXAMINE (Shapiro-Wilk), puis quartiles et IC de la médiane du rapport
  X.sps.push(ssC(rv), `DESCRIPTIVES VARIABLES=${nm} /STATISTICS=MEAN STDDEV MIN MAX SKEWNESS KURTOSIS.`, `EXAMINE VARIABLES=${nm} /PLOT NPPLOT /STATISTICS NONE /MISSING LISTWISE /NOTOTAL.`,
    ssC(L('Quartiles : PaluAlerte et R utilisent la définition n° 7 de Hyndman et Fan (interpolation entre les rangs (n - 1)p + 1), absente des commandes de SPSS ; elle est recalculée ici, avec l\'IC 95 % exact de la médiane (statistiques d\'ordre)', 'Quartiles: PaluAlerte and R use Hyndman and Fan definition 7 (interpolation between ranks (n - 1)p + 1), not available in SPSS commands; it is computed here, with the exact 95% CI of the median (order statistics)')),
    'DATASET COPY q_.', 'DATASET ACTIVATE q_.', `SELECT IF NOT SYSMIS(${nm}).`, `SORT CASES BY ${nm}.`, 'COMPUTE i = $CASENUM.', 'AGGREGATE /OUTFILE=* MODE=ADDVARIABLES /n=N.', `SHIFT VALUES VARIABLE=${nm} RESULT=suiv LEAD=1.`,
    'COMPUTE h1 = (n - 1) * 0.25 + 1.', 'COMPUTE h3 = (n - 1) * 0.75 + 1.', `IF (i = TRUNC(h1)) q1_ = ${nm} + (h1 - i) * (h1 > i) * SUM(suiv - ${nm}, 0).`, `IF (i = TRUNC(h3)) q3_ = ${nm} + (h3 - i) * (h3 > i) * SUM(suiv - ${nm}, 0).`,
    'IF (CDF.BINOM(i, n, 0.5) >= 0.025) ik = i.', 'AGGREGATE /OUTFILE=* MODE=ADDVARIABLES /k=MIN(ik).', `IF (i = k) mb_ = ${nm}.`, `IF (i = n - k + 1) mh_ = ${nm}.`,
    'AGGREGATE /OUTFILE=* /n=FIRST(n) /q1=MAX(q1_) /q3=MAX(q3_) /med_bas=MAX(mb_) /med_haut=MAX(mh_).', 'IF (n < 6) med_bas = $SYSMIS.', 'IF (n < 6) med_haut = $SYSMIS.',
    `SUMMARIZE /TABLES=n q1 q3 med_bas med_haut /FORMAT=LIST NOCASENUM NOTOTAL /CELLS=NONE /TITLE=${spQ(`${X.tag} : ${L('quartiles (définition n° 7) et IC 95 % de la médiane', 'quartiles (definition 7) and 95% CI of the median')}`)}.`, 'DATASET ACTIVATE donnees.', 'DATASET CLOSE q_.');
  // Stata : summarize, detail ; G1 et G2 corrigés pour l'échantillon ; quartiles n° 7 et IC de la médiane ; swilk
  X.do.push(stC(rv), `summarize ${nm}, detail`);
  ssCmp(X, lig, 'n', 'r(N)', d.n); ssCmp(X, lig, L('moyenne', 'mean'), 'r(mean)', d.mean); ssCmp(X, lig, L('ET', 'SD'), 'r(sd)', d.sd); ssCmp(X, lig, L('médiane', 'median'), 'r(p50)', d.median);
  ssCmp(X, lig, 'min', 'r(min)', d.min); ssCmp(X, lig, 'max', 'r(max)', d.max);
  X.do.push(stC(L('G1 et G2 : asymétrie et aplatissement en excès corrigés pour l\'échantillon, comme dans le rapport et dans SPSS (summarize donne les coefficients non corrigés)', 'G1 and G2: sample-adjusted skewness and excess kurtosis, as in the report and in SPSS (summarize gives the unadjusted coefficients)')));
  ssCmp(X, lig, 'G1', 'r(skewness)*sqrt(r(N)*(r(N)-1))/(r(N)-2)', d.skew); ssCmp(X, lig, 'G2', '((r(N)+1)*(r(kurtosis)-3)+6)*(r(N)-1)/((r(N)-2)*(r(N)-3))', d.kurt);
  X.do.push(stC(L('Quartiles : définition n° 7 de Hyndman et Fan, comme le rapport et R (centile et summarize en utilisent d\'autres) ; IC 95 % exact de la médiane (statistiques d\'ordre)', 'Quartiles: Hyndman and Fan definition 7, as in the report and R (centile and summarize use others); exact 95% CI of the median (order statistics)')),
    'preserve', `quietly keep if !missing(${nm})`, `sort ${nm}`, 'foreach q in 25 75 {', '  local h = (_N - 1) * `q\' / 100 + 1', '  local b = floor(`h\')', `  local q\`q' = ${nm}[\`b'] + (\`h' - \`b') * (${nm}[min(\`b' + 1, _N)] - ${nm}[\`b'])`, '}');
  ssCmp(X, lig, 'Q1', "`q25'", d.q1); ssCmp(X, lig, 'Q3', "`q75'", d.q3);
  if (mc) { X.do.push('local k = 0', 'while binomial(_N, `k\', 0.5) < 0.025 {', '  local ++k', '}', 'local k = max(1, `k\')');
    ssCmp(X, lig, L('IC bas médiane', 'median CI low'), `${nm}[\`k']`, mc.lo); ssCmp(X, lig, L('IC haut médiane', 'median CI high'), `${nm}[_N - \`k' + 1]`, mc.hi); }
  X.do.push('restore');
  // Shapiro-Wilk de Stata (swilk) : autre version de l'algorithme de Royston et autre traitement des ex aequo que R, SPSS et le rapport.
  // Tolérance : W à 0,001 et p à 0,1 (p très sensible à W près de 0,5) si les valeurs se répètent peu (aucun ex aequo : sur un indice de 240 valeurs dont 220 distinctes, R donne W = 0,9746 et swilk 0,9838 sur les mêmes valeurs) et n ≥ 50 ;
  // sinon W à 0,1 seulement (écarts observés jusqu'à 0,08), p non comparé.
  if (sw) { const xs = c.raw.map(numv).filter(Number.isFinite), few = new Set(xs).size === xs.length && xs.length >= 50;
    X.do.push(stC(L('Shapiro-Wilk : swilk utilise une autre version de l\'algorithme de Royston et traite autrement les ex aequo que R, SPSS et le rapport ; W et p peuvent donc différer un peu, et nettement quand des valeurs se répètent (variable entière, échelle). Ce n\'est pas une erreur : la valeur de référence est celle du rapport, identique dans SPSS.', 'Shapiro-Wilk: swilk uses another version of Royston\'s algorithm and handles ties differently from R, SPSS and the report; W and p may therefore differ slightly, and clearly when values are repeated (integer variable, scale). This is not an error: the reference value is that of the report, identical in SPSS.')), `swilk ${nm}`);
    ssCmp(X, lig, 'W (swilk)', 'r(W)', sw.W, { tol: few ? 0.001 : 0.1 }); if (few) ssCmp(X, lig, L('p Shapiro-Wilk (swilk)', 'Shapiro-Wilk p (swilk)'), 'r(p)', sw.p, { tol: 0.1 }); }
  [['n', d.n], [L('moyenne', 'mean'), d.mean], [L('ET', 'SD'), d.sd], ['min', d.min], ['max', d.max], ['G1', d.skew], ['G2', d.kurt], ['Q1', d.q1], ['Q3', d.q3]].forEach(([m, v]) => ssSpss(X, lig, m, v));
  if (mc) { ssSpss(X, lig, L('IC bas médiane', 'median CI low'), mc.lo); ssSpss(X, lig, L('IC haut médiane', 'median CI high'), mc.hi); }
  if (sw) { ssSpss(X, lig, 'W', sw.W, { tol: 1e-4 }); ssSpss(X, lig, L('p Shapiro-Wilk', 'Shapiro-Wilk p'), sw.p, { tol: 0.002 }); } }

/* ----- Analyse bivariée (sans pondération) ----- */
const SS_YB = 'y_b', SS_YN = 'y_n';
function ssBivY(X, o) { const n = X.v(o.Y);
  if (o.yType === 'bin') { X.sps.push(`RECODE ${n} (${spQ(o.ev)}=1) (ELSE=0) INTO ${SS_YB}.`, `IF (${n} = "") ${SS_YB} = $SYSMIS.`, `VARIABLE LABELS ${SS_YB} ${spQ(ssLab(o.yLab()))}.`, `VALUE LABELS ${SS_YB} 1 ${spQ(ssLab(o.evLab()))} 0 ${spQ(ssLab(o.nonLab()))}.`, `FORMATS ${SS_YB} (F1.0).`);
    X.do.push(`capture drop ${SS_YB}`, `quietly generate byte ${SS_YB} = (${n} == ${stQ(o.ev)}) if ${n} != ""`, `capture label drop l_${SS_YB}`, `label define l_${SS_YB} 1 ${stQ(ssLab(o.evLab()))} 0 ${stQ(ssLab(o.nonLab()))}`, `label values ${SS_YB} l_${SS_YB}`, `label variable ${SS_YB} ${stQ(ssLab(o.yLab()))}`); }
  else ssNumVar(X, o.Y, SS_YN); }
// Rangs et variance du test de Mann-Whitney sans correction de continuité (valeur donnée par SPSS)
function ssMwNoCC(a, b) { const n1 = a.length, n2 = b.length, N = n1 + n2, { r, ties } = ranks(a.concat(b)), R1 = r.slice(0, n1).reduce((s, v) => s + v, 0), U = R1 - n1 * (n1 + 1) / 2, mu = n1 * n2 / 2, s2 = n1 * n2 / 12 * ((N + 1) - ties / (N * (N - 1))), z = (U - mu) / Math.sqrt(s2);
  return { U, Umin: Math.min(U, n1 * n2 - U), z: Math.abs(z), p: 2 * (1 - normCdf(Math.abs(z))) }; }
function ssBivTest(X, q, o) { const c = q.c, t = q.test || {}, lig = acadLab(c), bin = o.yType === 'bin', cat = q.kind === 'cat';
  if (c._mc) { X.sps.push(ssC(`${ssLab(lig)} : ${L('option de choix multiple : traitée à l\'étape D4b ; voir analyse_complete.R', 'multiple-choice option: handled in step D4b; see analyse_complete.R')}`)); X.do.push(stC(`${ssLab(lig)} : ${L('option de choix multiple : traitée à l\'étape D4b ; voir analyse_complete.R', 'multiple-choice option: handled in step D4b; see analyse_complete.R')}`)); return; }
  const xv = cat ? 'x_c' : 'x_n', y = bin ? SS_YB : SS_YN;
  if (cat) ssCode(X, c, xv, q.lv.map(l => ({ raw: [l], lab: bVal(c, l) })), null); else ssNumVar(X, c, xv);
  const rv = L('Valeurs du rapport', 'Report values') + ` (${ssLab(lig)}) : ${{ chi2: L('khi-deux', 'chi-square'), fisher: L('test exact de Fisher', 'Fisher exact test'), ffh: 'Fisher-Freeman-Halton', t: L('t de Welch', 'Welch t'), mw: 'Mann-Whitney', welchA: L('ANOVA de Welch', 'Welch ANOVA'), kw: 'Kruskal-Wallis', pearson: 'Pearson', spearman: 'Spearman' }[t.name] || t.name}${Number.isFinite(t.stat) ? ' = ' + ssNum(t.stat, 2) : ''}${Number.isFinite(t.df) ? ` (${L('ddl', 'df')} ${ssNum(t.df, t.df % 1 ? 2 : 0)}${Number.isFinite(t.df2) ? ' ; ' + ssNum(t.df2, 2) : ''})` : ''} ; p = ${ssNum(t.p, 4)}`;
  X.sps.push(ssC(rv)); X.do.push(stC(rv));
  const P = L('p', 'p'), ok = `!missing(${xv}) & !missing(${y})`, two = (cat && q.lv.length === 2) || !cat;
  // Groupes comparés : modalités de X (Y quantitative), ou Y = 0 / 1 (X quantitative)
  const grp = cat ? xv : SS_YB, val = cat ? y : xv, gA = cat ? 2 : 1, gB = cat ? 1 : 0;
  switch (t.name) {
    case 'chi2': X.sps.push(`CROSSTABS /TABLES=${xv} BY ${y} /STATISTICS=CHISQ /CELLS=COUNT ROW.`); X.do.push(`tabulate ${xv} ${y}, chi2 row`);
      ssCmp(X, lig, L('khi-deux', 'chi-square'), 'r(chi2)', t.stat); ssCmp(X, lig, L('ddl', 'df'), '(r(r)-1)*(r(c)-1)', t.df); ssCmp(X, lig, P, 'r(p)', t.p);
      ssSpss(X, lig, L('khi-deux', 'chi-square'), t.stat); ssSpss(X, lig, P, t.p); break;
    case 'fisher': X.sps.push(`CROSSTABS /TABLES=${xv} BY ${y} /STATISTICS=CHISQ /CELLS=COUNT ROW.`); X.do.push(`tabulate ${xv} ${y}, exact row`);
      ssCmp(X, lig, P, 'r(p_exact)', t.p); ssSpss(X, lig, P, t.p); break;
    case 'ffh': X.sps.push(ssC(L('Test exact de Fisher-Freeman-Halton : valeur p exacte (module Exact Tests) ; le rapport l\'estime par 20 000 simulations, d\'où un écart possible au deuxième chiffre', 'Fisher-Freeman-Halton exact test: exact p value (Exact Tests module); the report estimates it from 20,000 simulations, hence a possible difference in the second digit')),
        `CROSSTABS /TABLES=${xv} BY ${y} /STATISTICS=CHISQ /CELLS=COUNT ROW /METHOD=EXACT TIMER(5).`);
      X.do.push(stC(L('Test exact de Fisher-Freeman-Halton : valeur p exacte ; le rapport l\'estime par 20 000 simulations (écart possible au deuxième chiffre)', 'Fisher-Freeman-Halton exact test: exact p value; the report estimates it from 20,000 simulations (possible difference in the second digit)')), `tabulate ${xv} ${y}, exact row`);
      ssCmp(X, lig, P, 'r(p_exact)', t.p, { tol: 0.02 }); ssSpss(X, lig, P, t.p, { tol: 0.02 }); break;
    case 't': X.sps.push(ssC(L('Lire la ligne « Hypothèse de variances inégales » (t de Welch)', 'Read the "Equal variances not assumed" row (Welch t test)')), `T-TEST GROUPS=${grp}(${gA} ${gB}) /VARIABLES=${val} /CRITERIA=CI(.95).`);
      X.do.push(stC(L('t de Welch (unequal) ; Stata soustrait la moyenne du second groupe de celle du premier, d\'où le signe inversé', 'Welch t (unequal); Stata subtracts the second group mean from the first, hence the reversed sign')), `ttest ${val}, by(${grp}) unequal`);
      ssCmp(X, lig, 't', '-r(t)', t.stat); ssCmp(X, lig, L('ddl', 'df'), 'r(df_t)', t.df); ssCmp(X, lig, P, 'r(p)', t.p);
      ssSpss(X, lig, 't', t.stat); ssSpss(X, lig, L('ddl', 'df'), t.df); ssSpss(X, lig, P, t.p); break;
    case 'mw': { const a = cat ? q.groups[1].v : q.v1, b = cat ? q.groups[0].v : q.v0, nc = ssMwNoCC(a, b);
      X.sps.push(ssC(L('SPSS n\'applique pas la correction de continuité : son z et sa valeur p diffèrent un peu de ceux du rapport (et de R), qui l\'appliquent', 'SPSS applies no continuity correction: its z and p value differ slightly from those of the report (and of R), which apply it')), `NPAR TESTS /M-W=${val} BY ${grp}(${gB} ${gA}).`);
      X.do.push(`ranksum ${val}, by(${grp})`, stC(L('U du second groupe, puis z et p avec la correction de continuité, comme le rapport et R (ranksum ne l\'applique pas)', 'U of the second group, then z and p with the continuity correction, as in the report and R (ranksum does not apply it)')),
        'local U = r(N_1) * r(N_2) - (r(sum_obs) - r(N_1) * (r(N_1) + 1) / 2)',
        'local mu = r(N_1) * r(N_2) / 2', 'local zc = (`U\' - `mu\' - 0.5 * sign(`U\' - `mu\')) / sqrt(r(Var_a))');
      ssCmp(X, lig, 'U', '`U\'', t.stat); ssCmp(X, lig, P, '2*normal(-abs(`zc\'))', t.p);
      ssSpss(X, lig, 'U', nc.Umin); ssSpss(X, lig, L('z sans correction', 'z without correction'), -nc.z, { abs: true }); ssSpss(X, lig, L('p sans correction', 'p without correction'), nc.p); break; }
    case 'welchA': { const K = q.lv.length;
      X.sps.push(`ONEWAY ${val} BY ${grp} /STATISTICS=DESCRIPTIVES WELCH.`);
      X.do.push(stC(L('ANOVA classique (variances égales), pour information ; le rapport donne l\'ANOVA de Welch, calculée ensuite (pas de commande native dans Stata 16)', 'Classical ANOVA (equal variances), for information; the report gives Welch\'s ANOVA, computed next (no native command in Stata 16)')), `oneway ${val} ${grp}, tabulate`,
        'preserve', `quietly keep if ${ok}`, `collapse (count) n = ${val} (mean) m = ${val} (sd) s = ${val}, by(${grp})`, 'quietly generate double w = n / s^2', 'quietly summarize w', 'local sw = r(sum)', 'quietly generate double wm = w * m', 'quietly summarize wm', 'local mw = r(sum) / `sw\'',
        'quietly generate double a = w * (m - `mw\')^2', 'quietly summarize a', 'local A = r(sum)', 'quietly generate double b = (1 - w / `sw\')^2 / (n - 1)', 'quietly summarize b', 'local B = r(sum)', `local k = ${K}`,
        'local F = (`A\' / (`k\' - 1)) / (1 + 2 * (`k\' - 2) / (`k\'^2 - 1) * `B\')', 'local d2 = (`k\'^2 - 1) / (3 * `B\')', 'restore');
      ssCmp(X, lig, 'F', '`F\'', t.stat); ssCmp(X, lig, L('ddl', 'df'), '`k\'-1', t.df); ssCmp(X, lig, L('ddl2', 'df2'), '`d2\'', t.df2); ssCmp(X, lig, P, 'Ftail(`k\'-1,`d2\',`F\')', t.p);
      ssSpss(X, lig, 'F', t.stat); ssSpss(X, lig, L('ddl2', 'df2'), t.df2); ssSpss(X, lig, P, t.p); break; }
    case 'kw': X.sps.push(`NPAR TESTS /K-W=${val} BY ${grp}(1 ${q.lv.length}).`);
      X.do.push(stC(L('kwallis : H corrigé pour les ex aequo (chi2_adj) ; il peut différer du rapport, de R et de SPSS au cinquième chiffre significatif', 'kwallis: H corrected for ties (chi2_adj); it may differ from the report, R and SPSS in the fifth significant digit')), `kwallis ${val}, by(${grp})`);
      ssCmp(X, lig, 'H', 'r(chi2_adj)', t.stat, { tol: 1e-4 * Math.abs(t.stat) }); ssCmp(X, lig, L('ddl', 'df'), 'r(df)', t.df); ssCmp(X, lig, P, 'chi2tail(r(df),r(chi2_adj))', t.p, { tol: 1e-4 * Math.max(t.p, 1e-6) });
      ssSpss(X, lig, 'H', t.stat); ssSpss(X, lig, P, t.p); break;
    case 'pearson': { const rr = q.eff && q.eff.v; X.sps.push(`CORRELATIONS /VARIABLES=${xv} ${y} /PRINT=TWOTAIL NOSIG.`); X.do.push(`pwcorr ${xv} ${y}, sig obs`);
      ssCmp(X, lig, 'r', 'r(rho)', rr); ssCmp(X, lig, 't', 'r(rho)*sqrt((r(N)-2)/(1-r(rho)^2))', t.stat); ssCmp(X, lig, P, '2*ttail(r(N)-2,abs(r(rho)*sqrt((r(N)-2)/(1-r(rho)^2))))', t.p);
      ssSpss(X, lig, 'r', rr); ssSpss(X, lig, P, t.p); break; }
    case 'spearman': { const rr = q.eff && q.eff.v; X.sps.push(`NONPAR CORR /VARIABLES=${xv} ${y} /PRINT=SPEARMAN TWOTAIL NOSIG.`); X.do.push(`spearman ${xv} ${y}`);
      ssCmp(X, lig, 'rho', 'r(rho)', rr); ssCmp(X, lig, P, 'r(p)', t.p); ssSpss(X, lig, 'rho', rr); ssSpss(X, lig, P, t.p); break; }
    default: X.sps.push(ssC(L('Test non traduit à cette étape : voir analyse_complete.R', 'Test not translated at this step: see analyse_complete.R'))); X.do.push(stC(L('Test non traduit à cette étape : voir analyse_complete.R', 'Test not translated at this step: see analyse_complete.R'))); }
  if (q.trend) { X.sps.push(ssC(L('Test de tendance de Cochran-Armitage : étape D4b ; voir analyse_complete.R', 'Cochran-Armitage trend test: step D4b; see analyse_complete.R'))); X.do.push(stC(L('Test de tendance de Cochran-Armitage : étape D4b ; voir analyse_complete.R', 'Cochran-Armitage trend test: step D4b; see analyse_complete.R'))); }
  if (q.post) { X.sps.push(ssC(L('Comparaisons deux à deux (Games-Howell ou Dunn) : étape D4b ; voir analyse_complete.R', 'Pairwise comparisons (Games-Howell or Dunn): step D4b; see analyse_complete.R'))); X.do.push(stC(L('Comparaisons deux à deux (Games-Howell ou Dunn) : étape D4b ; voir analyse_complete.R', 'Pairwise comparisons (Games-Howell or Dunn): step D4b; see analyse_complete.R'))); } }
// Tableau de synthèse : un test par variable explicative
function ssBivSynth(X, r) { const o = r.o; ssBivY(X, o); r.B.res.filter(q => !q.skip && q.test).forEach(q => ssBivTest(X, q, o)); }
// Point d'une variable : effectifs et pourcentages par modalité (Y binaire), ou description de chaque groupe (Y ou X quantitative)
function ssBivDetail(X, r) { const q = r.R, o = r.o, c = q.c, bin = o.yType === 'bin';
  if (c._mc) return ssBivTest(X, q, o);
  if (q.kind === 'cat' && bin) { ssCode(X, c, 'x_c', q.lv.map(l => ({ raw: [l], lab: bVal(c, l) })), null);
    X.sps.push(ssC(L('Valeurs du rapport', 'Report values') + ' : ' + q.rows.map(w => `${ssLab(bVal(c, w.l))} ${w.ev}/${w.n} (${ssPct(w.p)} %)`).join(' ; ')), `CROSSTABS /TABLES=x_c BY ${SS_YB} /CELLS=COUNT ROW.`);
    spsWilson(X, `AGGREGATE /OUTFILE=ic_ /BREAK=x_c /k=SUM(${SS_YB}) /n=NU(${SS_YB}).`, ssWilsonTitle(X), 'x_c');
    X.do.push(stC(L('Valeurs du rapport', 'Report values') + ' : ' + q.rows.map(w => `${ssLab(bVal(c, w.l))} ${w.ev}/${w.n} (${ssPct(w.p)} %)`).join(' ; ')), `tabulate x_c ${SS_YB}, row`);
    q.rows.forEach((w, j) => { const lab = bVal(c, w.l); X.do.push(`quietly ci proportions ${SS_YB} if x_c == ${j + 1}, wilson`);
      ssCmp(X, lab, 'n', 'r(N)', w.n); ssCmp(X, lab, '%', '100*r(proportion)', 100 * w.p); ssCmp(X, lab, L('IC bas', 'CI low'), '100*r(lb)', 100 * w.lo); ssCmp(X, lab, L('IC haut', 'CI high'), '100*r(ub)', 100 * w.hi);
      [['n', w.n], ['%', 100 * w.p], [L('IC bas', 'CI low'), 100 * w.lo], [L('IC haut', 'CI high'), 100 * w.hi]].forEach(([m, v]) => ssSpss(X, lab, m, v)); });
    return; }
  if (q.kind === 'num' && !bin) return;  // corrélation : le test du tableau de synthèse suffit
  // Groupes : modalités de X (Y quantitative), ou Y = 1 / 0 (X quantitative)
  const G = q.kind === 'cat' ? q.groups.map((g, j) => ({ lab: bVal(c, g.l), d: g.d, code: j + 1 })) : [{ lab: o.evLab(), d: q.g1, code: 1 }, { lab: o.nonLab(), d: q.g0, code: 0 }];
  const grp = q.kind === 'cat' ? 'x_c' : SS_YB, val = q.kind === 'cat' ? SS_YN : 'x_n';
  if (q.kind === 'cat') ssCode(X, c, 'x_c', q.lv.map(l => ({ raw: [l], lab: bVal(c, l) })), null); else ssNumVar(X, c, 'x_n');
  const rv = L('Valeurs du rapport', 'Report values') + ' : ' + G.map(g => `${ssLab(g.lab)} n = ${g.d.n}, ${L('moyenne', 'mean')} ${ssNum(g.d.mean, 2)}, ${L('médiane', 'median')} ${ssNum(g.d.median, 2)}`).join(' ; ');
  X.sps.push(ssC(rv), `MEANS TABLES=${val} BY ${grp} /CELLS=COUNT MEAN STDDEV MEDIAN MIN MAX.`);
  X.do.push(stC(rv), `tabstat ${val}, by(${grp}) statistics(n mean sd p50 min max)`);
  G.forEach(g => { X.do.push(`quietly summarize ${val} if ${grp} == ${g.code}, detail`);
    [['n', 'r(N)', g.d.n], [L('moyenne', 'mean'), 'r(mean)', g.d.mean], [L('ET', 'SD'), 'r(sd)', g.d.sd], [L('médiane', 'median'), 'r(p50)', g.d.median]].forEach(([m, e, v]) => { ssCmp(X, g.lab, m, e, v); ssSpss(X, g.lab, m, v); }); }); }

/* ----- § 3 : variables calculées par PaluAlerte (scores d'échelle, score CAP et niveaux, indice composite et quintiles) -----
   Recalculées dans les deux logiciels à partir des colonnes du fichier, avec leur définition en commentaire ; contrôle : n, moyenne,
   écart-type, minimum, maximum et somme des valeurs pondérées par le numéro de ligne (vérifie que chaque ligne reçoit la bonne valeur). */
// Valeurs utilisées par PaluAlerte pour une colonne : nombre lu dans le fichier, ou codage du texte (échelle de Likert, Oui/Non…)
function ssValMap(c, vals) { const m = new Map(); let num = true;
  c.raw.forEach((r, i) => { const s = String(r === undefined || r === null ? '' : r).trim(), v = vals[i]; if (!Number.isFinite(v)) return; if (numv(s) !== v) num = false; if (!m.has(s)) m.set(s, v); });
  return num ? null : m; }
function ssItem(X, c, vals, nm) { const m = ssValMap(c, vals), n = X.v(c);
  if (!m) { const sv = X.sps.length; ssNumVar(X, c, nm); return; }
  const pairs = [...m].sort((a, b) => a[1] - b[1]);
  X.sps.push(ssC(`${ssLab(acadLab(c))} : ${pairs.map(([s, v]) => `${ssLab(s)} = ${v}`).join(', ')}`), `RECODE ${n} ${pairs.map(([s, v]) => `(${spQ(s)}=${v})`).join(' ')} (ELSE=SYSMIS) INTO ${nm}.`);
  X.do.push(stC(`${ssLab(acadLab(c))} : ${pairs.map(([s, v]) => `${ssLab(s)} = ${v}`).join(', ')}`), `capture drop ${nm}`, `quietly generate double ${nm} = .`, ...pairs.map(([s, v]) => `quietly replace ${nm} = ${v} if ${n} == ${stQ(s)}`)); }
// Contrôle d'une variable calculée (numérique ou texte)
function ssDerivedCheck(X, c) { const n = X.v(c), lig = acadLab(c);
  // valeurs telles que PaluAlerte les garde dans la colonne (indice : arrondi à 6 décimales)
  if (c.type === 'num') { const v = c.raw.map(numv).map((x, i) => [x, i + 1]).filter(([x]) => Number.isFinite(x)), d = describe(v.map(([x]) => x)), chk = v.reduce((s, [x, i]) => s + i * x, 0);
    X.sps.push(`COMPUTE chk_ = $CASENUM * ${n}.`, `DESCRIPTIVES VARIABLES=${n} chk_ /STATISTICS=MEAN STDDEV MIN MAX SUM.`, 'DELETE VARIABLES chk_.');
    X.do.push(`quietly summarize ${n}`); [['n', 'r(N)', d.n], [L('moyenne', 'mean'), 'r(mean)', d.mean], [L('ET', 'SD'), 'r(sd)', d.sd], ['min', 'r(min)', d.min], ['max', 'r(max)', d.max]].forEach(([m, e, x]) => { ssCmp(X, lig, m, e, x); ssSpss(X, lig, m, x); });
    X.do.push('capture drop _chk', `quietly generate double _chk = _n * ${n}`, 'quietly summarize _chk'); ssCmp(X, lig, L('somme ligne × valeur', 'sum row × value'), 'r(sum)', chk); ssSpss(X, lig, L('somme ligne × valeur', 'sum row × value'), chk); X.do.push('drop _chk'); }
  else { const lv = c.levels || [...new Set(c.raw.filter(Boolean))]; X.sps.push(`FREQUENCIES VARIABLES=${n}.`); X.do.push(`tabulate ${n}`);
    lv.forEach(l => { const k = c.raw.filter(r => r === l).length; X.do.push(`quietly count if ${n} == ${stQ(l)}`); ssCmp(X, l, 'n', 'r(N)', k); ssSpss(X, l, 'n', k); }); } }
// Quantiles de type 7 (R, PaluAlerte) d'une variable, rangés dans des variables constantes q_1… (SPSS) ou des macros (Stata)
function ssCuts(X, nm, probs, pre) {
  X.sps.push('DATASET COPY qc_.', 'DATASET ACTIVATE qc_.', `SELECT IF NOT SYSMIS(${nm}).`, `SORT CASES BY ${nm}.`, 'COMPUTE i = $CASENUM.', 'AGGREGATE /OUTFILE=* MODE=ADDVARIABLES /n=N.', `SHIFT VALUES VARIABLE=${nm} RESULT=suiv LEAD=1.`);
  probs.forEach((p, j) => X.sps.push(`COMPUTE #h = (n - 1) * ${p} + 1.`, `IF (i = TRUNC(#h)) b${j + 1}_ = ${nm} + (#h - i) * (#h > i) * SUM(suiv - ${nm}, 0).`));
  X.sps.push('COMPUTE cle_ = 1.', 'DATASET DECLARE qb_.', `AGGREGATE /OUTFILE=qb_ /BREAK=cle_ ${probs.map((p, j) => `/${pre}${j + 1}=MAX(b${j + 1}_)`).join(' ')}.`, 'DATASET ACTIVATE donnees.', 'DATASET CLOSE qc_.', 'COMPUTE cle_ = 1.', 'MATCH FILES /FILE=* /TABLE=qb_ /BY cle_.', 'DATASET NAME donnees.', 'DATASET CLOSE qb_.', 'EXECUTE.', 'DELETE VARIABLES cle_.');
  X.do.push('preserve', `quietly keep if !missing(${nm})`, `sort ${nm}`);
  probs.forEach((p, j) => X.do.push(`local h = (_N - 1) * ${p} + 1`, "local b = floor(`h')", `local ${pre}${j + 1} = ${nm}[\`b'] + (\`h' - \`b') * (${nm}[min(\`b' + 1, _N)] - ${nm}[\`b'])`));
  X.do.push('restore'); }
function ssDerived(X) { const D = X.D, cols = (D.cols || []).filter(rcComputed); if (!cols.length) return;
  const hd = L('3. Variables calculées par PaluAlerte, recalculées ici à partir des colonnes du fichier (définition en commentaire)', '3. Variables computed by PaluAlerte, recomputed here from the file columns (definition in comments)');
  const done = new Set(), tag0 = X.tag; X.tag = L('Variables calculées', 'Computed variables');
  X.sps.push(ssC(`---- ${X.tag} ----`), ssC(hd)); X.do.push(stC(`---- ${X.tag} ----`), stC(hd));
  (D.scales || []).forEach((e, s) => { if (e.idx) return; const C = e.cols, k = C.length, rev = C.map(c => e.rev.includes(c.name)), it = j => `it${s + 1}_${j + 1}`;
    if (e.cap) { const V = C.map(capItem), th = e.cap.thr, labs = e.cap.labs, sc = D.cols.find(c => c.key === e.key), lv = D.cols.find(c => c.key === e.lk);
      const def = L(`Score CAP « ${ssLab(e.nom)} » : items notés 1 (bonne réponse) ou 0${rev.some(Boolean) ? ', items inversés notés 1 - x' : ''} ; score = 100 × somme / ${k} si les ${k} items sont renseignés ; niveaux : < ${th[0]} %, ${th[0]} à < ${th[1]} %, ≥ ${th[1]} %`, `KAP score "${ssLab(e.nom)}": items scored 1 (correct) or 0${rev.some(Boolean) ? ', reversed items scored 1 - x' : ''}; score = 100 × sum / ${k} if all ${k} items are answered; levels: < ${th[0]}%, ${th[0]} to < ${th[1]}%, ≥ ${th[1]}%`);
      X.sps.push(ssC(def)); X.do.push(stC(def)); C.forEach((c, j) => { ssItem(X, c, V[j], it(j)); if (rev[j]) { X.sps.push(`COMPUTE ${it(j)} = 1 - ${it(j)}.`); X.do.push(`quietly replace ${it(j)} = 1 - ${it(j)}`); } });
      const L1 = C.map((_, j) => it(j)), n = X.v(sc), nl = lv && X.v(lv);
      X.sps.push(`COMPUTE ${n} = $SYSMIS.`, `IF (NMISS(${L1.join(', ')}) = 0) ${n} = 100 * SUM(${L1.join(', ')}) / ${k}.`, `VARIABLE LABELS ${n} ${spQ(ssLab(e.nom))}.`);
      X.do.push(`capture drop ${n}`, `quietly egen _nv = rownonmiss(${L1.join(' ')})`, `quietly egen double ${n} = rowtotal(${L1.join(' ')})`, `quietly replace ${n} = cond(_nv == ${k}, 100 * ${n} / ${k}, .)`, 'drop _nv', `label variable ${n} ${stQ(ssLab(e.nom))}`);
      if (nl) { X.sps.push(`STRING ${nl} (A120).`, `IF (NOT SYSMIS(${n}) & ${n} < ${th[0]} - 1E-9) ${nl} = ${spQ(labs[0])}.`, `IF (NOT SYSMIS(${n}) & ${n} >= ${th[0]} - 1E-9 & ${n} < ${th[1]} - 1E-9) ${nl} = ${spQ(labs[1])}.`, `IF (NOT SYSMIS(${n}) & ${n} >= ${th[1]} - 1E-9) ${nl} = ${spQ(labs[2])}.`);
        X.do.push(`capture drop ${nl}`, `quietly generate strL ${nl} = ""`, `quietly replace ${nl} = ${stQ(labs[0])} if !missing(${n}) & ${n} < ${th[0]} - 1e-9`, `quietly replace ${nl} = ${stQ(labs[1])} if !missing(${n}) & ${n} >= ${th[0]} - 1e-9 & ${n} < ${th[1]} - 1e-9`, `quietly replace ${nl} = ${stQ(labs[2])} if !missing(${n}) & ${n} >= ${th[1]} - 1e-9`); }
      if (sc) { ssDerivedCheck(X, sc); done.add(sc.key); } if (lv) { ssDerivedCheck(X, lv); done.add(lv.key); } return; }
    // Score d'échelle : moyenne des items, items inversés min + max - x, au moins la moitié des items renseignés
    const sc = D.cols.find(c => c.key === e.key); if (!sc) return; const m = Math.ceil(k / 2), L1 = C.map((_, j) => it(j)), n = X.v(sc);
    const def = L(`Score d'échelle « ${ssLab(e.nom)} » : moyenne des ${k} items${rev.some(Boolean) ? ` ; items inversés (${C.filter((_, j) => rev[j]).map(c => ssLab(acadLab(c))).join(', ')}) : minimum + maximum observés - x` : ''} ; calculé si au moins ${m} items sont renseignés`, `Scale score "${ssLab(e.nom)}": mean of the ${k} items${rev.some(Boolean) ? `; reversed items (${C.filter((_, j) => rev[j]).map(c => ssLab(acadLab(c))).join(', ')}): observed minimum + maximum - x` : ''}; computed if at least ${m} items are answered`);
    X.sps.push(ssC(def)); X.do.push(stC(def));
    C.forEach((c, j) => { ssItem(X, c, c.v, it(j)); if (rev[j]) { X.sps.push(`AGGREGATE /OUTFILE=* MODE=ADDVARIABLES /mn_=MIN(${it(j)}) /mx_=MAX(${it(j)}).`, `COMPUTE ${it(j)} = mn_ + mx_ - ${it(j)}.`, 'EXECUTE.', 'DELETE VARIABLES mn_ mx_.'); X.do.push(`quietly summarize ${it(j)}, meanonly`, `quietly replace ${it(j)} = r(min) + r(max) - ${it(j)}`); } });
    X.sps.push(`COMPUTE ${n} = MEAN.${m}(${L1.join(', ')}).`, `VARIABLE LABELS ${n} ${spQ(ssLab(e.nom))}.`);
    X.do.push(`capture drop ${n}`, `quietly egen _nv = rownonmiss(${L1.join(' ')})`, `quietly egen double ${n} = rowmean(${L1.join(' ')})`, `quietly replace ${n} = . if _nv < ${m}`, 'drop _nv', `label variable ${n} ${stQ(ssLab(e.nom))}`);
    ssDerivedCheck(X, sc); done.add(sc.key); });
  // Indice composite : composantes standardisées (écart-type à n - 1) sur les observations complètes ; moyenne des z, ou premier axe de l'ACP
  const infos = []; cols.forEach(c => { if (c.idxInfo && !infos.includes(c.idxInfo)) infos.push(c.idxInfo); });
  infos.forEach((I, s) => { const C = I.keys.map(k => D.cols.find(c => c.key === k)), k = C.length, x = j => `ix${s + 1}_${j + 1}`, z = j => `iz${s + 1}_${j + 1}`, acp = I.res.method === 'acp';
    const ic = D.cols.find(c => c.key === I.key), qc = I.qKey && D.cols.find(c => c.key === I.qKey), n = X.v(ic), XL = C.map((_, j) => x(j)), ZL = C.map((_, j) => z(j));
    const def = L(`Indice composite « ${ssLab(I.nom)} » (${acp ? 'premier axe d\'une analyse en composantes principales' : 'moyenne des scores centrés réduits'}) : ${k} composantes (${C.map((c, j) => ssLab(acadLab(c)) + (I.rev[j] ? ' inversée' : '')).join(', ')}), observations complètes seulement ; composante inversée : minimum + maximum - x ; z = (x - moyenne) / écart-type (n - 1)${acp ? ' ; indice = somme des z pondérés par le premier vecteur propre de la matrice de corrélation, de signe choisi pour que la majorité des poids soient positifs' : ' ; indice = moyenne des z'} ; valeur gardée arrondie à 6 décimales, comme dans PaluAlerte${qc ? ' ; quintiles : bornes = quantiles de type 7 à 20, 40, 60 et 80 % de l\'indice non arrondi, intervalles fermés à droite' : ''}`,
      `Composite index "${ssLab(I.nom)}" (${acp ? 'first axis of a principal component analysis' : 'mean of standardised scores'}): ${k} components (${C.map((c, j) => ssLab(acadLab(c)) + (I.rev[j] ? ' reversed' : '')).join(', ')}), complete observations only; reversed component: minimum + maximum - x; z = (x - mean) / standard deviation (n - 1)${acp ? '; index = sum of z weighted by the first eigenvector of the correlation matrix, signed so that most weights are positive' : '; index = mean of z'}; value kept rounded to 6 decimals, as in PaluAlerte${qc ? '; quintiles: cut-offs = type 7 quantiles at 20, 40, 60 and 80% of the unrounded index, right-closed intervals' : ''}`);
    X.sps.push(ssC(def)); X.do.push(stC(def)); C.forEach((c, j) => ssItem(X, c, idxValues(c), x(j)));
    X.sps.push(`DO IF NMISS(${XL.join(', ')}) > 0.`, ...XL.map(v => `COMPUTE ${v} = $SYSMIS.`), 'END IF.');
    X.do.push(`quietly generate byte _ok = !missing(${XL.join(', ')})`, ...XL.map(v => `quietly replace ${v} = . if !_ok`));
    C.forEach((c, j) => { if (I.rev[j]) { X.sps.push(`AGGREGATE /OUTFILE=* MODE=ADDVARIABLES /mn_=MIN(${x(j)}) /mx_=MAX(${x(j)}).`, `COMPUTE ${x(j)} = mn_ + mx_ - ${x(j)}.`, 'EXECUTE.', 'DELETE VARIABLES mn_ mx_.'); X.do.push(`quietly summarize ${x(j)}, meanonly`, `quietly replace ${x(j)} = r(min) + r(max) - ${x(j)}`); } });
    X.sps.push(`AGGREGATE /OUTFILE=* MODE=ADDVARIABLES ${C.map((_, j) => `/m${j + 1}_=MEAN(${x(j)}) /s${j + 1}_=SD(${x(j)})`).join(' ')}.`, ...C.map((_, j) => `COMPUTE ${z(j)} = (${x(j)} - m${j + 1}_) / s${j + 1}_.`), 'EXECUTE.', `DELETE VARIABLES ${C.map((_, j) => `m${j + 1}_ s${j + 1}_`).join(' ')}.`);
    X.do.push(...C.map((_, j) => `quietly egen double ${z(j)} = std(${x(j)})`));
    const full = `${n}_c`.slice(0, 32);
    if (!acp) { X.sps.push(`COMPUTE ${full} = (${ZL.join(' + ')}) / ${k}.`); X.do.push(`quietly generate double ${full} = (${ZL.join(' + ')}) / ${k}`); }
    else { X.sps.push(ssC(L('Premier vecteur propre de la matrice de corrélation (procédure MATRIX), signe fixé comme dans PaluAlerte', 'First eigenvector of the correlation matrix (MATRIX procedure), sign fixed as in PaluAlerte')), 'MATRIX.', `GET Z /VARIABLES=${ZL.join(' ')} /MISSING=OMIT.`, 'COMPUTE R = T(Z) * Z / (NROW(Z) - 1).', 'CALL EIGEN(R, V, ev).', 'COMPUTE w = V(:, 1).',
        'COMPUTE neg = CSUM(w < 0).', 'COMPUTE pos = CSUM(w > 0).', 'DO IF (neg > pos OR (neg = pos AND CSUM(w) < 0)).', 'COMPUTE w = -w.', 'END IF.', `PRINT T(w) /TITLE=${spQ(L('Poids de l\'indice (premier vecteur propre)', 'Index weights (first eigenvector)'))} /FORMAT=F12.6.`, `SAVE T(w) /OUTFILE=* /VARIABLES=${C.map((_, j) => `w${j + 1}_`).join(' ')}.`, 'END MATRIX.',
        'DATASET NAME mx_.', 'COMPUTE cle_ = 1.', 'EXECUTE.', 'DATASET ACTIVATE donnees.', 'COMPUTE cle_ = 1.', 'MATCH FILES /FILE=* /TABLE=mx_ /BY cle_.', 'DATASET NAME donnees.', 'DATASET CLOSE mx_.',
        `DESCRIPTIVES VARIABLES=${C.map((_, j) => `w${j + 1}_`).join(' ')} /STATISTICS=MIN.`, `COMPUTE ${full} = ${C.map((_, j) => `w${j + 1}_ * ${z(j)}`).join(' + ')}.`, 'EXECUTE.', `DELETE VARIABLES cle_ ${C.map((_, j) => `w${j + 1}_`).join(' ')}.`);
      X.do.push(stC(L('Premier vecteur propre de la matrice de corrélation (pca), signe fixé comme dans PaluAlerte', 'First eigenvector of the correlation matrix (pca), sign fixed as in PaluAlerte')), `pca ${ZL.join(' ')} if _ok`, 'matrix V = e(L)', 'local neg = 0', 'local pos = 0', 'local som = 0',
        `forvalues j = 1/${k} {`, "  local w`j' = V[`j', 1]", "  local neg = `neg' + (`w`j'' < 0)", "  local pos = `pos' + (`w`j'' > 0)", "  local som = `som' + `w`j''", '}', "local sg = cond(`neg' > `pos' | (`neg' == `pos' & `som' < 0), -1, 1)",
        `quietly generate double ${full} = \`sg' * (${C.map((_, j) => `\`w${j + 1}' * ${z(j)}`).join(' + ')})`);
      I.res.w.forEach((w, j) => { X.do.push(`comparer ${stA(X.tag)} ${stA(I.nom)} ${stA(L('poids ', 'weight ') + (j + 1))} "\`sg' * \`w${j + 1}'"`); X.exp.push({ tag: X.tag, lig: ssLab(I.nom), mes: L('poids ', 'weight ') + (j + 1), v: w, tol: 1e-8 }); ssSpss(X, I.nom, L('poids ', 'weight ') + (j + 1), w, { tol: 1e-6 }); }); }
    X.sps.push(`COMPUTE ${n} = RND(${full}, 0.000001).`, `VARIABLE LABELS ${n} ${spQ(ssLab(I.nom))}.`);
    X.do.push(`capture drop ${n}`, `quietly generate double ${n} = round(${full}, 1e-6)`, `label variable ${n} ${stQ(ssLab(I.nom))}`);
    ssDerivedCheck(X, ic); done.add(ic.key);
    if (qc) { const q = X.v(qc); ssCuts(X, full, [0.2, 0.4, 0.6, 0.8], 'qb');
      X.sps.push(`STRING ${q} (A2).`, `IF (NOT SYSMIS(${full})) ${q} = CONCAT("Q", LTRIM(STRING(1 + (${full} > qb1) + (${full} > qb2) + (${full} > qb3) + (${full} > qb4), F1.0))).`, 'EXECUTE.', 'DELETE VARIABLES qb1 qb2 qb3 qb4.');
      X.do.push(`capture drop ${q}`, `quietly generate str2 ${q} = "Q" + string(1 + (${full} > \`qb1') + (${full} > \`qb2') + (${full} > \`qb3') + (${full} > \`qb4')) if !missing(${full})`);
      ssDerivedCheck(X, qc); done.add(qc.key); }
    X.sps.push('EXECUTE.', `DELETE VARIABLES ${full}.`); X.do.push(`drop _ok ${full}`); });
  cols.filter(c => !done.has(c.key)).forEach(c => { const s = L(`${ssLab(acadLab(c))} : variable calculée par PaluAlerte non recalculée ici ; voir analyse_complete.R`, `${ssLab(acadLab(c))}: variable computed by PaluAlerte not recomputed here; see analyse_complete.R`); X.sps.push(ssC(s)); X.do.push(stC(s)); X.exp.push({ tag: X.tag, lig: ssLab(acadLab(c)), mes: 'absente', v: NaN, manque: true }); });
  X.sps.push('EXECUTE.', ''); X.do.push(''); X.tag = tag0; }

/* ----- Assemblage ----- */
const SS_LATER = { model: 'D4b', ord: 'D4b', mh: 'D4b', pair: 'D4b', scale: 'D4b' };
function ssBuild(rep) { const X = ssCtx(rep); ssHead(X); ssDerived(X);
  rcCollect(rep).forEach(p => { const r = p.pt.r, ref = [p.nums.T, p.nums.F].filter(Boolean).join(L(' et ', ' and '));
    X.tag = p.nums.T || p.nums.F || `${p.num || ''} ${rTxt(p.h)}`.trim();
    const h = `---- ${p.num ? p.num + ' ' : ''}${ssLab(p.h)}${ref ? ` (${ref})` : ''} ----`; X.sps.push(ssC(h)); X.do.push(stC(h));
    const later = (k, why) => { const s = L(`Point traité à l'étape ${k}${why ? ' (' + why + ')' : ''} : voir analyse_complete.R`, `Point handled in step ${k}${why ? ' (' + why + ')' : ''}: see analyse_complete.R`); X.sps.push(ssC(s)); X.do.push(stC(s)); };
    try { if (!r) { const s = L('Contrôle des données : décisions de l\'audit appliquées à la lecture des données (début du fichier)', 'Data check: audit decisions applied when reading the data (start of the file)'); X.sps.push(ssC(s)); X.do.push(stC(s)); }
      else if ((r.S && r.k === 'qual') || (r.o && r.o.S)) later('D4c', L('enquête pondérée', 'weighted survey'));
      else if (r.k === 'qual') ssQual(X, r);
      else if (r.k === 'multi') ssMulti(X, r);
      else if (r.k === 'quant') { if (p.pt.table) ssQuant(X, r, r.name); else { const s = L('Statistiques dans le tableau descriptif de synthèse', 'Statistics in the summary descriptive table'); X.sps.push(ssC(s)); X.do.push(stC(s)); } }
      else if (r.k === 'quantSynth') r.items.forEach(it => ssQuant(X, it, it.name));
      else if (r.k === 'bivSynth') ssBivSynth(X, r);
      else if (r.k === 'biv') ssBivDetail(X, r);
      else later(SS_LATER[r.k] || 'D4b'); }
    catch (e) { console.warn('SPSS/Stata', e); const s = L('Point non traduit (erreur) : voir analyse_complete.R', 'Point not translated (error): see analyse_complete.R'); X.sps.push(ssC(s)); X.do.push(stC(s)); }
    X.sps.push(''); X.do.push(''); });
  X.sps.push('RESTORE.'); X.do.push('set linesize `_largeur\'', 'set varabbrev `_abrev\'');
  return { sps: '\ufeff' + X.sps.join('\n') + '\n', do: X.do.join('\n') + '\n', exp: X.exp }; }
// Fichiers du paquet : même nom de fichier de données que le script R du paquet
function ssFiles(rep) { const pk = typeof rcPackData === 'function' ? rcPackData(rep) : null; rep._rcOv = pk ? pk.ov : null; try { return ssBuild(rep); } finally { rep._rcOv = null; } }
