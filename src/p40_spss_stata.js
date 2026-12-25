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
    'PRESERVE.', 'SET DECIMAL=DOT MXLOOP=100000.', ssC(L('Réglages rétablis à la fin du fichier (RESTORE)', 'Settings restored at the end of the file (RESTORE)')), '',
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
  // Shapiro-Wilk : PaluAlerte, R (shapiro.test) et SPSS suivent l'algorithme AS R94 de Royston (1995). Le swilk de Stata emploie les mêmes
  // coefficients approchés, mais remplace par défaut les rangs des ex aequo par leur rang moyen ; l'option noties l'en empêche et rend W et p de R.
  // swilk n'accepte que 4 ≤ n ≤ 2000 (shapiro.test : 3 ≤ n ≤ 5000).
  if (sw) { const xs = c.raw.map(numv).filter(Number.isFinite);
    if (xs.length >= 4 && xs.length <= 2000) { X.do.push(stC(L('Shapiro-Wilk : option noties, pour suivre l\'algorithme AS R94 de Royston (1995) comme R, SPSS et le rapport ; sans elle, swilk donne aux ex aequo leur rang moyen, et W et p diffèrent dès que des valeurs se répètent.', 'Shapiro-Wilk: noties option, to follow Royston\'s AS R94 algorithm (1995) as R, SPSS and the report do; without it, swilk gives ties their average rank, and W and p differ as soon as values are repeated.')), `swilk ${nm}, noties`);
      ssCmp(X, lig, 'W (swilk)', 'r(W)', sw.W); ssCmp(X, lig, L('p Shapiro-Wilk (swilk)', 'Shapiro-Wilk p (swilk)'), 'r(p)', sw.p, { tol: 1e-6 }); }
    else X.do.push(stC(L(`Shapiro-Wilk : swilk n'accepte que 4 à 2000 observations (n = ${xs.length}) ; voir le rapport ou analyse_complete.R.`, `Shapiro-Wilk: swilk only accepts 4 to 2000 observations (n = ${xs.length}); see the report or analyse_complete.R.`))); }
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
  ssMcPrep(X, c);
  const xv = cat ? 'x_c' : 'x_n', y = bin ? SS_YB : SS_YN;
  if (cat) ssCode(X, c, xv, q.lv.map(l => ({ raw: [l], lab: bVal(c, l) })), null); else ssNumVar(X, c, xv);
  const rv = L('Valeurs du rapport', 'Report values') + ` (${ssLab(lig)}) : ${{ chi2: L('khi-deux', 'chi-square'), fisher: L('test exact de Fisher', 'Fisher exact test'), ffh: 'Fisher-Freeman-Halton', t: L('t de Welch', 'Welch t'), mw: 'Mann-Whitney', welchA: L('ANOVA de Welch', 'Welch ANOVA'), kw: 'Kruskal-Wallis', pearson: 'Pearson', spearman: 'Spearman' }[t.name] || t.name}${Number.isFinite(t.stat) ? ' = ' + ssNum(t.stat, 2) : ''}${Number.isFinite(t.df) ? ` (${L('ddl', 'df')} ${ssNum(t.df, t.df % 1 ? 2 : 0)}${Number.isFinite(t.df2) ? ' ; ' + ssNum(t.df2, 2) : ''})` : ''} ; p = ${ssNum(t.p, 4)}`;
  X.sps.push(ssC(rv)); X.do.push(stC(rv));
  const P = L('p', 'p'), ok = `!missing(${xv}) & !missing(${y})`, two = (cat && q.lv.length === 2) || !cat;
  // Groupes comparés : modalités de X (Y quantitative), ou Y = 0 / 1 (X quantitative)
  const grp = cat ? xv : SS_YB, val = cat ? y : xv, gA = cat ? 2 : 1, gB = cat ? 1 : 0;
  if (t.name === 'wald') { ssBivSvyTest(X, q, o); return; }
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
  if (q.trend) ssTrend(X, q, xv, y, lig);
  if (q.post) ssPost(X, q, t.name, val, grp, lig); }
// Option d'une question à choix multiple : variable texte Oui / Non construite comme dans PaluAlerte (colonne par option, ou réponses séparées par des espaces, virgules ou points-virgules)
function ssMcPrep(X, c) { if (!c || !c._mc || X.N.has(c.key)) return; const g = c._mc, nm = `mc_${(X.mcN = (X.mcN || 0) + 1)}`, yes = L('Oui', 'Yes'), no = L('Non', 'No'), opt = String(c._opt);
  const d = L(`Option « ${ssLab(opt)} » de la question « ${ssLab(c.name.split(' : ')[0])} » : ${yes} si l'option est cochée, ${no} sinon, vide si la question est sans réponse`, `Option "${ssLab(opt)}" of the question "${ssLab(c.name.split(' : ')[0])}": ${yes} if the option is ticked, ${no} otherwise, empty if the question is unanswered`);
  X.sps.push(ssC(d), `STRING ${nm} (A3).`); X.do.push(stC(d), `capture drop ${nm}`);
  if (g.kind === 'b') { const s = X.v(g.optCol[c._opt]);
    X.sps.push(`IF (${s} <> "") ${nm} = ${spQ(no)}.`, `IF (${s} <> "" & ANY(LOWER(${s}), "1", "true", "vrai", "oui", "yes")) ${nm} = ${spQ(yes)}.`);
    X.do.push(`quietly generate str3 ${nm} = cond(${s} == "", "", cond(inlist(lower(${s}), "1", "true", "vrai", "oui", "yes"), ${stQ(yes)}, ${stQ(no)}))`); }
  else { const s = X.v(g.col);
    X.sps.push(`IF (${s} <> "") ${nm} = ${spQ(no)}.`, `IF (${s} <> "" & CHAR.INDEX(CONCAT(" ", RTRIM(REPLACE(REPLACE(${s}, ",", " "), ";", " ")), " "), ${spQ(' ' + opt + ' ')}) > 0) ${nm} = ${spQ(yes)}.`);
    X.do.push(`quietly generate str3 ${nm} = cond(${s} == "", "", cond(strpos(" " + subinstr(subinstr(${s}, ",", " ", .), ";", " ", .) + " ", ${stQ(' ' + opt + ' ')}) > 0, ${stQ(yes)}, ${stQ(no)}))`); }
  X.sps.push(`VARIABLE LABELS ${nm} ${spQ(ssLab(c.name))}.`); X.do.push(`label variable ${nm} ${stQ(ssLab(c.name))}`); X.N.set(c.key, nm); }
// Test de tendance de Cochran-Armitage (scores 1, 2, 3… dans l'ordre des modalités) : formule dans Stata ; SPSS donne le khi-deux linéaire par linéaire, égal à (N - 1) / N fois la statistique
function ssTrend(X, q, xv, y, lig) { const tr = q.trend, N = q.rows.reduce((s, w) => s + w.n, 0), m = L('tendance', 'trend'), lbl = (N - 1) / N * tr.stat;
  const s = L(`Test de tendance de Cochran-Armitage (scores 1 à ${q.lv.length}) : rapport khi-deux = ${ssNum(tr.stat, 2)} ; p = ${ssNum(tr.p, 4)}`, `Cochran-Armitage trend test (scores 1 to ${q.lv.length}): report chi-square = ${ssNum(tr.stat, 2)}; p = ${ssNum(tr.p, 4)}`);
  X.sps.push(ssC(s), ssC(L(`SPSS : ligne « Association linéaire par linéaire » du tableau des khi-deux, égale à (N - 1) / N × statistique de Cochran-Armitage (N = ${N}), soit ${ssNum(lbl, 4)}`, `SPSS: "Linear-by-Linear Association" row of the chi-square table, equal to (N - 1) / N × Cochran-Armitage statistic (N = ${N}), i.e. ${ssNum(lbl, 4)}`)),
    `CROSSTABS /TABLES=${xv} BY ${y} /STATISTICS=CHISQ /CELLS=COUNT.`);
  X.do.push(stC(s), stC(L('Stata 16 n\'a pas de commande native : statistique calculée par sa formule (Armitage, 1955)', 'Stata 16 has no native command: statistic computed from its formula (Armitage, 1955)')),
    'preserve', `quietly keep if !missing(${xv}) & !missing(${y})`, `collapse (sum) ev = ${y} (count) n = ${y}, by(${xv})`, 'quietly summarize n', 'local N = r(sum)', 'quietly summarize ev', 'local pb = r(sum) / `N\'',
    `quietly generate double ns = n * ${xv}`, 'quietly summarize ns', 'local sb = r(sum) / `N\'', `quietly generate double tt = ev * (${xv} - \`sb')`, `quietly generate double vv = n * (${xv} - \`sb')^2`,
    'quietly summarize tt', 'local T = r(sum)', 'quietly summarize vv', 'local ca = (`T\')^2 / (`pb\' * (1 - `pb\') * r(sum))', 'restore');
  ssCmp(X, lig, m, '`ca\'', tr.stat); ssCmp(X, lig, `${m} p`, 'chi2tail(1, `ca\')', tr.p);
  ssSpss(X, lig, L('linéaire par linéaire', 'linear-by-linear'), lbl); ssSpss(X, lig, L('p linéaire par linéaire', 'linear-by-linear p'), chi2Sf(lbl, 1)); }
// Comparaisons deux à deux après une ANOVA de Welch (Games-Howell) ou un test de Kruskal-Wallis (Dunn, p ajustées par Holm)
function ssPost(X, q, test, val, grp, lig) { const G = q.groups, K = G.length, lab = k => ssLab(bVal(q.c, q.lv[k])), pairs = []; for (let i = 0; i < K; i++) for (let j = i + 1; j < K; j++) pairs.push([i, j]);
  if (test === 'welchA') { const gh = gamesHowell(G.map(g => g.v), q.lv);
    X.sps.push(ssC(L('Comparaisons deux à deux de Games-Howell', 'Games-Howell pairwise comparisons')), `ONEWAY ${val} BY ${grp} /POSTHOC=GH ALPHA(0.05).`);
    X.do.push(stC(L('Comparaisons deux à deux de Games-Howell (Games et Howell, 1976) : pas de commande native dans Stata 16 ; formule, avec la loi du range studentisé (tukeyprob)', 'Games-Howell pairwise comparisons (Games and Howell, 1976): no native command in Stata 16; formula, with the studentized range distribution (tukeyprob)')),
      'preserve', `quietly keep if !missing(${val}) & !missing(${grp})`, `collapse (count) n = ${val} (mean) m = ${val} (sd) s = ${val}, by(${grp})`, `sort ${grp}`);
    pairs.forEach(([i, j], k) => { const e = gh[k], nm = `${lab(i)} - ${lab(j)}`;
      X.do.push(`local vi = s[${i + 1}]^2 / n[${i + 1}]`, `local vj = s[${j + 1}]^2 / n[${j + 1}]`, `local q = abs(m[${i + 1}] - m[${j + 1}]) / sqrt((\`vi' + \`vj') / 2)`, `local df = (\`vi' + \`vj')^2 / (\`vi'^2 / (n[${i + 1}] - 1) + \`vj'^2 / (n[${j + 1}] - 1))`, `local p${k + 1} = max(0, 1 - tukeyprob(${K}, \`df', \`q'))`);
      ssCmp(X, nm, 'p Games-Howell', `\`p${k + 1}'`, e.p, { tol: 1e-6 }); ssSpss(X, nm, 'p Games-Howell', e.p, { tol: 1e-4 }); });
    X.do.push('restore'); return; }
  const dn = dunnHolm(G.map(g => g.v), q.lv), M = pairs.length;
  const s = L('Comparaisons deux à deux de Dunn (1964) : z des rangs moyens avec correction des ex aequo, puis p ajustées par la méthode de Holm (1979) ; pas de commande native : formule', 'Dunn (1964) pairwise comparisons: z of mean ranks with tie correction, then p adjusted by Holm\'s method (1979); no native command: formula');
  X.do.push(stC(s), 'preserve', `quietly keep if !missing(${val}) & !missing(${grp})`, `egen double r_ = rank(${val})`, 'quietly count', 'local N = r(N)', `bysort ${val}: generate double t_ = _N`, 'quietly generate double tt_ = (t_^3 - t_) / t_', 'quietly summarize tt_', 'local T = r(sum)',
    "local s2 = `N' * (`N' + 1) / 12 - `T' / (12 * (`N' - 1))", `collapse (mean) mr = r_ (count) n = r_, by(${grp})`, `sort ${grp}`, `matrix P = J(1, ${M}, .)`);
  pairs.forEach(([i, j], k) => X.do.push(`local z${k + 1} = (mr[${i + 1}] - mr[${j + 1}]) / sqrt(\`s2' * (1 / n[${i + 1}] + 1 / n[${j + 1}]))`, `matrix P[1, ${k + 1}] = 2 * normal(-abs(\`z${k + 1}'))`));
  X.do.push('mata: p = st_matrix("P")\'; m = rows(p); o = order(p, 1); a = J(m, 1, .); mx = 0; for (i = 1; i <= m; i++) { v = min((1, (m - i + 1) * p[o[i]])); if (v > mx) mx = v; a[o[i]] = mx; }; st_matrix("PA", a\')', 'restore');
  pairs.forEach(([i, j], k) => { const e = dn[k], nm = `${lab(i)} - ${lab(j)}`; ssCmp(X, nm, 'z Dunn', `\`z${k + 1}'`, e.z); ssCmp(X, nm, L('p Dunn ajustée (Holm)', 'Dunn adjusted p (Holm)'), `PA[1, ${k + 1}]`, e.pAdj); });
  // SPSS : rangs moyens par groupe et constante des ex aequo dans un jeu agrégé, puis z, p et Holm par la procédure MATRIX
  X.sps.push(ssC(s), 'DATASET COPY dn_.', 'DATASET ACTIVATE dn_.', `SELECT IF NOT MISSING(${val}) AND NOT MISSING(${grp}).`, `RANK VARIABLES=${val} (A) /RANK INTO r_ /TIES=MEAN /PRINT=NO.`,
    'AGGREGATE /OUTFILE=* MODE=ADDVARIABLES /n_tot=N.', `AGGREGATE /OUTFILE=* MODE=ADDVARIABLES /BREAK=${val} /t_=N.`, 'COMPUTE tt_ = (t_ ** 3 - t_) / t_.', 'AGGREGATE /OUTFILE=* MODE=ADDVARIABLES /t_tot=SUM(tt_).',
    `AGGREGATE /OUTFILE=* /BREAK=${grp} /mr=MEAN(r_) /n=N /nt=FIRST(n_tot) /tt=FIRST(t_tot).`, `SORT CASES BY ${grp}.`, 'MATRIX.', 'GET G /VARIABLES=mr n nt tt.', 'COMPUTE N = G(1, 3).', 'COMPUTE s2 = N * (N + 1) / 12 - G(1, 4) / (12 * (N - 1)).',
    `COMPUTE R = MAKE(${M}, 4, 0).`, ...pairs.map(([i, j], k) => `COMPUTE R(${k + 1}, 1:2) = {${i + 1}, ${j + 1}}.`),
    `LOOP k = 1 TO ${M}.`, 'COMPUTE i = R(k, 1).', 'COMPUTE j = R(k, 2).', 'COMPUTE R(k, 3) = (G(i, 1) - G(j, 1)) / SQRT(s2 * (1 / G(i, 2) + 1 / G(j, 2))).', 'COMPUTE R(k, 4) = 2 * (1 - CDFNORM(ABS(R(k, 3)))).', 'END LOOP.',
    'COMPUTE p = R(:, 4).', 'COMPUTE B = p.', 'COMPUTE A = p.', `LOOP k = 1 TO ${M}.`, `COMPUTE B(k) = MMIN({1, (${M} - CSUM(p < p(k))) * p(k)}).`, 'END LOOP.',
    `LOOP k = 1 TO ${M}.`, 'COMPUTE A(k) = MMAX(B &* (p <= p(k))).', 'END LOOP.', 'SAVE {R, A} /OUTFILE=* /VARIABLES=g1 g2 z p p_holm.', 'END MATRIX.',
    `SUMMARIZE /TABLES=g1 g2 z p p_holm /FORMAT=LIST NOCASENUM NOTOTAL /CELLS=NONE /TITLE=${spQ(`${X.tag} : ${L('comparaisons de Dunn, p ajustées par Holm', 'Dunn comparisons, Holm-adjusted p')}`)}.`, 'DATASET ACTIVATE donnees.', 'DATASET CLOSE dn_.');
  pairs.forEach(([i, j], k) => { const e = dn[k], nm = `${lab(i)} - ${lab(j)}`; ssSpss(X, nm, 'z Dunn', e.z); ssSpss(X, nm, L('p Dunn ajustée (Holm)', 'Dunn adjusted p (Holm)'), e.pAdj); }); }
// Tableau de synthèse : un test par variable explicative
function ssBivSynth(X, r) { const o = r.o; ssBivY(X, o); if (o.S) ssSvy(X, o.S); r.B.res.filter(q => !q.skip && q.test).forEach(q => ssBivTest(X, q, o)); }
// Point d'une variable : effectifs et pourcentages par modalité (Y binaire), ou description de chaque groupe (Y ou X quantitative)
function ssBivDetail(X, r) { const q = r.R, o = r.o, c = q.c, bin = o.yType === 'bin';
  ssMcPrep(X, c); if (o.S) ssSvy(X, o.S);
  if (o.S && q.kind === 'cat' && bin) { ssBivSvyDetail(X, q, o); return; }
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

/* ----- Étape D4b : modèles multivariés (logistique, Poisson à variance robuste, Poisson, binomiale négative, linéaire avec ou sans erreurs types HC3) ----- */
// Variables d'un modèle : une indicatrice 0/1 par modalité autre que la référence, ou la variable continue ; ok_ = 1 pour une observation complète
function ssDesign(X, D, y) { const vars = [], groups = [], labs = [];
  D.forEach((d, j) => { const g = []; ssMcPrep(X, d.c);
    if (d.cat) { const cv = `m${j + 1}`, L0 = [d.ref].concat(d.lv); ssCode(X, d.c, cv, L0.map(l => ({ raw: [l], lab: bVal(d.c, l) })), null);
      d.lv.forEach((l, i) => { const nm = `m${j + 1}_${i + 2}`, lb = ssLab(`${acadLab(d.c)} : ${bVal(d.c, l)}`);
        X.sps.push(`COMPUTE ${nm} = (${cv} = ${i + 2}).`, `VARIABLE LABELS ${nm} ${spQ(lb)}.`); X.do.push(`capture drop ${nm}`, `quietly generate byte ${nm} = (${cv} == ${i + 2}) if !missing(${cv})`, `label variable ${nm} ${stQ(lb)}`); g.push(nm); labs.push(lb); }); }
    else { const nm = `m${j + 1}`; ssNumVar(X, d.c, nm); g.push(nm); labs.push(ssLab(acadLab(d.c))); }
    groups.push(g); vars.push(...g); });
  const all = [y].concat(vars);
  X.sps.push(`COMPUTE ok_ = (NMISS(${all.join(', ')}) = 0).`); X.do.push('capture drop ok_', `quietly generate byte ok_ = !missing(${all.join(', ')})`);
  return { vars, groups, labs }; }
function ssModel(X, r) { const M = r.M, m = r.m, o = r.o, D = M.design, bin = o.fam === 'binomial', lin = m.fam === 'gaussian' && !m.robust, nb = !!m.nb, rob = !!m.robust, hc3 = !!m.hc3;
  const y = bin ? SS_YB : SS_YN; ssBivY(X, { Y: o.Y, yType: bin ? 'bin' : 'num', ev: o.ev, yLab: o.yLab, evLab: o.evLab, nonLab: o.nonLab || (() => L('Non', 'No')) });
  const { vars, groups, labs } = ssDesign(X, D, y), kind = rob ? L('Poisson à variance robuste (HC0)', 'Poisson with robust variance (HC0)') : bin ? L('logistique', 'logistic') : nb ? L('binomiale négative', 'negative binomial') : m.fam === 'poisson' ? 'Poisson' : hc3 ? L('linéaire, erreurs types HC3', 'linear, HC3 standard errors') : L('linéaire', 'linear');
  const s = L(`Modèle ${kind} ; n = ${M.n} observations complètes ; coefficients comparés sur l'échelle du modèle (log, ou unité de la variable pour le modèle linéaire), avant exponentiation`, `${kind} model; n = ${M.n} complete observations; coefficients compared on the model scale (log, or variable unit for the linear model), before exponentiation`);
  X.sps.push(ssC(s), 'FILTER BY ok_.'); X.do.push(stC(s));
  // Stata : commande, erreurs types (HC0 = erreur robuste de Stata × racine((N - 1) / N), Stata appliquant le facteur N / (N - 1)) et valeur p
  const stCmd = v => rob ? `poisson ${y} ${v.join(' ')} if ok_, vce(robust)` : bin ? `logit ${y} ${v.join(' ')} if ok_` : nb ? `nbreg ${y} ${v.join(' ')} if ok_` : m.fam === 'poisson' ? `poisson ${y} ${v.join(' ')} if ok_` : `regress ${y} ${v.join(' ')} if ok_${hc3 ? ', vce(hc3)' : ''}`;
  const se = v => rob ? `(_se[${v}] * sqrt((e(N) - 1) / e(N)))` : `_se[${v}]`, pv = v => lin || hc3 ? `2 * ttail(e(df_r), abs(_b[${v}] / ${se(v)}))` : `2 * normal(-abs(_b[${v}] / ${se(v)}))`;
  if (rob) X.do.push(stC(L('vce(robust) de Stata multiplie la variance robuste par N / (N - 1) ; le rapport et R (sandwich, HC0) ne le font pas : erreur type ramenée à HC0 ci-dessous', 'Stata\'s vce(robust) multiplies the robust variance by N / (N - 1); the report and R (sandwich, HC0) do not: standard error brought back to HC0 below')));
  if (nb) X.do.push(stC(L('Binomiale négative : thêta = 1 / alpha de Stata, estimé par maximum de vraisemblance comme MASS::glm.nb', 'Negative binomial: theta = 1 / Stata\'s alpha, estimated by maximum likelihood as MASS::glm.nb')));
  // SPSS : GENLIN (logistique, Poisson, binomiale négative), REGRESSION (linéaire), UNIANOVA (linéaire, HC3)
  const spCmd = v => lin && !hc3 ? `REGRESSION /MISSING=LISTWISE /STATISTICS=COEFF /DEPENDENT=${y} /METHOD=ENTER ${v.join(' ')}.`
    : bin && !rob ? `LOGISTIC REGRESSION VARIABLES ${y} /METHOD=ENTER ${v.join(' ')} /CRITERIA=ITERATE(100) BCON(0) LCON(0) CUT(.5).`
    : hc3 ? `UNIANOVA ${y} WITH ${v.join(' ')} /METHOD=SSTYPE(3) /INTERCEPT=INCLUDE /PRINT=PARAMETER /ROBUST=HC3 /DESIGN=${v.join(' ')}.`
    : `GENLIN ${y}${bin ? ' (REFERENCE=FIRST)' : ''} WITH ${v.join(' ')} /MODEL ${v.join(' ')} INTERCEPT=YES DISTRIBUTION=${bin && !rob ? 'BINOMIAL LINK=LOGIT' : nb ? 'NEGBIN(MLE) LINK=LOG' : 'POISSON LINK=LOG'} /CRITERIA METHOD=FISHER(1) SCALE=1 COVB=${rob ? 'ROBUST' : 'MODEL'} MAXITERATIONS=200 PCONVERGE=1E-006 (ABSOLUTE) SINGULAR=1E-012 CILEVEL=95 CITYPE=WALD LIKELIHOOD=FULL /PRINT SOLUTION.`;
  const ne = k => !rob && M.sep && M.sep.has(k), B = m.fit;
  X.sps.push(ssC(L('Modèle ajusté', 'Adjusted model')), spCmd(vars)); X.do.push(stC(L('Modèle ajusté', 'Adjusted model')), stCmd(vars));
  if (nb && Number.isFinite(m.nb)) { const a = 1 / m.nb, s2 = L(`Erreurs types : comme MASS::glm.nb et le rapport, information attendue à thêta fixé (thêta estimé = ${ssNum(m.nb, 6)}, alpha = 1 / thêta = ${ssNum(a, 8)}) ; nbreg et NEGBIN(MLE) estiment alpha avec les coefficients et donnent des erreurs types un peu différentes`, `Standard errors: as MASS::glm.nb and the report, expected information at fixed theta (estimated theta = ${ssNum(m.nb, 6)}, alpha = 1 / theta = ${ssNum(a, 8)}); nbreg and NEGBIN(MLE) estimate alpha together with the coefficients and give slightly different standard errors`);
    ssCmp(X, L('modèle ajusté', 'adjusted model'), L('thêta', 'theta'), '1 / e(alpha)', m.nb, { tol: 1e-5 * m.nb }); X.do.push(stC(s2), 'local a_nb = e(alpha)', `glm ${y} ${vars.join(' ')} if ok_, family(nbinomial \`a_nb') link(log) irls ltolerance(1e-14) iterate(500)`);
    X.sps.push(ssC(L('Binomiale négative : coefficients et paramètre alpha (ligne « Negative binomial ») comparés au rapport ; GENLIN calcule les erreurs types par l\'information observée, même à alpha fixé, alors que MASS::glm.nb et le rapport emploient l\'information attendue : écart de l\'ordre de 1 % sur les erreurs types et les valeurs p, non comparées ici', 'Negative binomial: coefficients and alpha parameter ("Negative binomial" row) compared with the report; GENLIN computes standard errors from the observed information, even at fixed alpha, whereas MASS::glm.nb and the report use the expected information: a difference of about 1% in standard errors and p values, not compared here'))); ssSpss(X, L('modèle ajusté', 'adjusted model'), 'alpha', a, { tol: 1e-4 * a }); }
  vars.forEach((v, k) => { if (ne(k)) return; const lg = `${labs[k]} (${L('ajusté', 'adjusted')})`;
    ssCmp(X, lg, 'b', `_b[${v}]`, B.beta[k + 1], { tol: 1e-6 * Math.max(1, Math.abs(B.beta[k + 1])) }); ssCmp(X, lg, L('ET', 'SE'), se(v), B.se[k + 1], { tol: 1e-5 * B.se[k + 1] }); ssCmp(X, lg, 'p', pv(v), B.pval[k + 1], { tol: 1e-5 * Math.max(B.pval[k + 1], 1e-6) });
    ssSpss(X, lg, 'b', B.beta[k + 1], { tol: 1e-5 * Math.max(1, Math.abs(B.beta[k + 1])) }); if (!nb) ssSpss(X, lg, L('ET', 'SE'), B.se[k + 1], { tol: 1e-4 * B.se[k + 1] }); });
  // Effets bruts : une variable à la fois, sur les mêmes observations (binomiale négative : Poisson, comme le rapport)
  const crudeSt = v => nb ? `poisson ${y} ${v.join(' ')} if ok_` : stCmd(v), crudeSp = v => nb ? spCmd(v).replace('NEGBIN(MLE)', 'POISSON') : spCmd(v);
  X.sps.push(ssC(L('Effets bruts : une variable à la fois, mêmes observations', 'Crude effects: one variable at a time, same observations'))); X.do.push(stC(L('Effets bruts : une variable à la fois, mêmes observations', 'Crude effects: one variable at a time, same observations')));
  let k0 = 0; groups.forEach(g => { X.sps.push(crudeSp(g)); X.do.push('quietly ' + crudeSt(g));
    g.forEach((v, i) => { const k = k0 + i, c = m.crude[k]; if (ne(k) || !c) return; const lg = `${labs[k]} (${L('brut', 'crude')})`;
      ssCmp(X, lg, 'b', `_b[${v}]`, c.b, { tol: 1e-6 * Math.max(1, Math.abs(c.b)) }); ssCmp(X, lg, L('ET', 'SE'), se(v), c.se, { tol: 1e-5 * c.se }); ssCmp(X, lg, 'p', pv(v), c.p, { tol: 1e-5 * Math.max(c.p, 1e-6) });
      ssSpss(X, lg, 'b', c.b, { tol: 1e-5 * Math.max(1, Math.abs(c.b)) }); ssSpss(X, lg, L('ET', 'SE'), c.se, { tol: 1e-4 * c.se }); }); k0 += g.length; });
  X.sps.push('FILTER OFF.'); }

/* ----- Étape D4b : régression logistique ordinale (cotes proportionnelles) ----- */
function ssOrd(X, r) { const C = r.C, Y = r.Y, K = r.lvY.length; if (!C || C.empty) return;
  X.sps.push(ssC(L(`Variable dépendante ordonnée « ${ssLab(r.yLab)} » codée 1 à ${K} : ${r.lvY.map((l, k) => `${k + 1} = ${ssLab(r.num ? l : bVal(Y, l))}`).join(', ')}`, `Ordered outcome "${ssLab(r.yLab)}" coded 1 to ${K}: ${r.lvY.map((l, k) => `${k + 1} = ${ssLab(r.num ? l : bVal(Y, l))}`).join(', ')}`)));
  X.do.push(stC(L(`Variable dépendante ordonnée codée 1 à ${K}`, `Ordered outcome coded 1 to ${K}`)));
  if (r.num) { ssNumVar(X, Y, 'y_v'); X.sps.push(`RECODE y_v ${r.lvY.map((l, k) => `(${l}=${k + 1})`).join(' ')} (ELSE=SYSMIS) INTO y_o.`); X.do.push('capture drop y_o', 'quietly generate y_o = .', ...r.lvY.map((l, k) => `quietly replace y_o = ${k + 1} if y_v == ${l}`)); }
  else ssCode(X, Y, 'y_o', r.lvY.map(l => ({ raw: [l], lab: bVal(Y, l) })), null);
  const { vars, labs } = ssDesign(X, C.design, 'y_o'), f = C.fit;
  const s = L(`Régression logistique ordinale (cotes proportionnelles), n = ${C.n} : logit P(Y ≤ j) = seuil j - xβ, comme MASS::polr, ologit et PLUM ; le test de Brant n'a pas de commande native (voir analyse_complete.R) ; les colonnes « Y > j » du rapport sont les régressions logistiques binaires successives, refaites ici`, `Ordinal logistic regression (proportional odds), n = ${C.n}: logit P(Y ≤ j) = threshold j - xβ, as MASS::polr, ologit and PLUM; the Brant test has no native command (see analyse_complete.R); the "Y > j" columns of the report are the successive binary logistic regressions, redone here`);
  X.sps.push(ssC(s), ssC(L('PLUM calcule les erreurs types par l\'information attendue (score de Fisher), MASS::polr, ologit et le rapport par l\'information observée : écart de l\'ordre de 0,3 % sur les erreurs types et les valeurs p, non comparées ici ; coefficients et seuils comparés', 'PLUM computes standard errors from the expected information (Fisher scoring), MASS::polr, ologit and the report from the observed information: a difference of about 0.3% in standard errors and p values, not compared here; coefficients and thresholds compared')), 'FILTER BY ok_.', `PLUM y_o WITH ${vars.join(' ')} /LINK=LOGIT /CRITERIA=MXITER(200) PCONVERGE(1.0E-10) /PRINT=PARAMETER SUMMARY TPARALLEL.`); X.do.push(stC(s), `ologit y_o ${vars.join(' ')} if ok_`);
  vars.forEach((v, k) => { const e = C.eff[k]; if (e && e.ne) return;
    ssCmp(X, labs[k], 'b', `_b[${v}]`, f.beta[k], { tol: 1e-5 * Math.max(1, Math.abs(f.beta[k])) }); ssCmp(X, labs[k], L('ET', 'SE'), `_se[${v}]`, f.se[k], { tol: 1e-4 * f.se[k] }); ssCmp(X, labs[k], 'p', `2 * normal(-abs(_b[${v}] / _se[${v}]))`, f.pval[k], { tol: 1e-4 * Math.max(f.pval[k], 1e-6) });
    ssSpss(X, labs[k], 'b', f.beta[k], { tol: 1e-4 * Math.max(1, Math.abs(f.beta[k])) }); });
  f.theta.forEach((th, j) => { ssCmp(X, L('seuil ', 'threshold ') + (j + 1), 'b', `_b[/cut${j + 1}]`, th, { tol: 1e-5 * Math.max(1, Math.abs(th)) }); ssSpss(X, L('seuil ', 'threshold ') + (j + 1), 'b', th, { tol: 1e-4 * Math.max(1, Math.abs(th)) }); });
  if (C.br && C.br.cut && C.br.cut.length) { X.sps.push(ssC(L('Régressions logistiques binaires successives (Y > j)', 'Successive binary logistic regressions (Y > j)'))); X.do.push(stC(L('Régressions logistiques binaires successives (Y > j)', 'Successive binary logistic regressions (Y > j)')));
    C.br.cut.forEach((cu, j) => { X.sps.push(`COMPUTE y_gt = (y_o > ${j + 1}).`, `LOGISTIC REGRESSION VARIABLES y_gt /METHOD=ENTER ${vars.join(' ')} /CRITERIA=ITERATE(100) BCON(0) LCON(0) CUT(.5).`); X.do.push('capture drop y_gt', `quietly generate byte y_gt = (y_o > ${j + 1}) if !missing(y_o)`, `logit y_gt ${vars.join(' ')} if ok_`);
      vars.forEach((v, k) => { const e = C.eff[k]; if (e && e.ne) return; const lg = `${labs[k]} (Y > ${j + 1})`; ssCmp(X, lg, 'b', `_b[${v}]`, cu.beta[k], { tol: 1e-5 * Math.max(1, Math.abs(cu.beta[k])) }); ssSpss(X, lg, 'b', cu.beta[k], { tol: 1e-4 * Math.max(1, Math.abs(cu.beta[k])) }); }); }); }
  X.sps.push('FILTER OFF.'); }

/* ----- Étape D4b : analyse stratifiée de Mantel-Haenszel ----- */
function ssMH(X, r) { const C = r.C, o = r.o; if (!C || C.few) return; const { ex, st } = C.P, R = C.r, sv = C.strata.map(q => q.s);
  ssBivY(X, { Y: o.Y, yType: 'bin', ev: o.ev, yLab: o.yLab, evLab: o.evLab, nonLab: o.nonLab || (() => L('Non', 'No')) }); ssMcPrep(X, ex); ssMcPrep(X, st);
  const e = X.v(ex);
  X.sps.push(ssC(L(`Exposition codée 1 = ${ssLab(bVal(ex, C.E1))}, 2 = ${ssLab(bVal(ex, C.E0))} (référence) ; événement codé 1 = ${ssLab(o.evLab())}, 2 = ${ssLab((o.nonLab || (() => 'Non'))())} : l'OR de SPSS est alors celui du rapport`, `Exposure coded 1 = ${ssLab(bVal(ex, C.E1))}, 2 = ${ssLab(bVal(ex, C.E0))} (reference); event coded 1 = ${ssLab(o.evLab())}, 2 = ${ssLab((o.nonLab || (() => 'No'))())}: SPSS's OR is then that of the report`)),
    `RECODE ${e} (${spQ(C.E1)}=1) (${spQ(C.E0)}=2) (ELSE=SYSMIS) INTO e_mh.`, `COMPUTE y_mh = 2 - ${SS_YB}.`, `VALUE LABELS e_mh 1 ${spQ(ssLab(bVal(ex, C.E1)))} 2 ${spQ(ssLab(bVal(ex, C.E0)))} /y_mh 1 ${spQ(ssLab(o.evLab()))} 2 ${spQ(ssLab((o.nonLab || (() => L('Non', 'No')))()))}.`);
  X.do.push(stC(L(`Exposition : 1 = ${ssLab(bVal(ex, C.E1))}, 0 = ${ssLab(bVal(ex, C.E0))} (référence)`, `Exposure: 1 = ${ssLab(bVal(ex, C.E1))}, 0 = ${ssLab(bVal(ex, C.E0))} (reference)`)), 'capture drop e_mh', `quietly generate byte e_mh = 1 if ${e} == ${stQ(C.E1)}`, `quietly replace e_mh = 0 if ${e} == ${stQ(C.E0)}`);
  ssCode(X, st, 's_mh', sv.map(l => ({ raw: [l], lab: bVal(st, l) })), null);
  X.sps.push('COMPUTE ok_ = (NMISS(e_mh, y_mh, s_mh) = 0).', 'FILTER BY ok_.', 'CROSSTABS /TABLES=e_mh BY y_mh BY s_mh /STATISTICS=RISK CMH(1) /CELLS=COUNT ROW.', 'CROSSTABS /TABLES=e_mh BY y_mh /STATISTICS=RISK /CELLS=COUNT ROW.', 'FILTER OFF.');
  X.do.push('capture drop ok_', `quietly generate byte ok_ = !missing(e_mh, ${SS_YB}, s_mh)`, stC(L('OR de chaque strate et OR brut : IC de Woolf (option woolf), comme le rapport', 'Stratum and crude ORs: Woolf CI (woolf option), as in the report')));
  const or3 = (lig, w) => { if (!Number.isFinite(w.or)) return; ssCmp(X, lig, 'OR', 'r(or)', w.or); ssCmp(X, lig, L('IC bas', 'CI low'), 'r(lb_or)', w.lo); ssCmp(X, lig, L('IC haut', 'CI high'), 'r(ub_or)', w.hi); [['OR', w.or], [L('IC bas', 'CI low'), w.lo], [L('IC haut', 'CI high'), w.hi]].forEach(([m, v]) => ssSpss(X, lig, m, v)); };
  C.strata.forEach((q, k) => { X.do.push(`cc ${SS_YB} e_mh if ok_ & s_mh == ${k + 1}, woolf`); or3(ssLab(bVal(st, q.s)), R.woolf[k]); });
  X.do.push(`cc ${SS_YB} e_mh if ok_, woolf`); or3(L('Ensemble (OR brut)', 'Overall (crude OR)'), R.crude);
  X.do.push(stC(L('OR de Mantel-Haenszel (IC de Robins, Breslow et Greenland), test de Breslow-Day et correction de Tarone', 'Mantel-Haenszel OR (Robins, Breslow and Greenland CI), Breslow-Day test and Tarone\'s correction')), `cc ${SS_YB} e_mh if ok_, by(s_mh) bd tarone`);
  const mh = L('OR de Mantel-Haenszel', 'Mantel-Haenszel OR');
  ssCmp(X, mh, 'OR', 'r(or)', R.or); ssCmp(X, mh, L('IC bas', 'CI low'), 'r(lb_or)', R.lo); ssCmp(X, mh, L('IC haut', 'CI high'), 'r(ub_or)', R.hi); ssCmp(X, 'Breslow-Day', L('khi-deux', 'chi-square'), 'r(chi2_bd)', R.bd.stat); ssCmp(X, 'Tarone', L('khi-deux', 'chi-square'), 'r(chi2_t)', R.bd.tarone);
  [['OR', R.or], [L('IC bas', 'CI low'), R.lo], [L('IC haut', 'CI high'), R.hi]].forEach(([m, v]) => ssSpss(X, mh, m, v)); ssSpss(X, 'Breslow-Day', L('khi-deux', 'chi-square'), R.bd.stat); ssSpss(X, 'Tarone', L('khi-deux', 'chi-square'), R.bd.tarone); ssSpss(X, 'Tarone', 'p', R.bd.p);
  ssSpss(X, 'Mantel-Haenszel', L('khi-deux corrigé', 'corrected chi-square'), R.chi); ssSpss(X, 'Mantel-Haenszel', 'p', R.p); }

/* ----- Étape D4b : données appariées (avant-après, concordance de deux sources) ----- */
// Paires complètes, dans une copie des données : deux colonnes (format large) ; ou identifiant + temps + mesure (format long : première ligne gardée
// pour un même identifiant et un même temps, puis une ligne par identifiant) ; mesures pa et pb (nombres), ou codes ca et cb (modalités 1 à k)
function ssPairData(X, p, lv) { const D = X.D, col = n => D.cols.find(c => c.name === n), q = s => X.v(col(s)), num = p.num;
  X.sps.push('DATASET COPY pr_.', 'DATASET ACTIVATE pr_.'); X.do.push('preserve');
  if (p.src === 'long') { const id = q(p.idName), tm = q(p.tName), v = X.v(p.cA);
    const s = L(`Format long : identifiant « ${ssLab(p.idName)} », temps « ${ssLab(p.tName)} » (${ssLab(p.t0)}, puis ${ssLab(p.t1)}), mesure « ${ssLab(p.cA.name)} » ; première ligne gardée pour un même identifiant et un même temps`, `Long format: identifier "${ssLab(p.idName)}", time "${ssLab(p.tName)}" (${ssLab(p.t0)}, then ${ssLab(p.t1)}), measurement "${ssLab(p.cA.name)}"; first row kept for the same identifier and time`);
    X.sps.push(ssC(s), `SELECT IF (${id} <> "" AND (${tm} = ${spQ(p.t0)} OR ${tm} = ${spQ(p.t1)})).`, 'COMPUTE o_ = $CASENUM.', `SORT CASES BY ${id} ${tm} o_.`, `MATCH FILES /FILE=* /FIRST=f_ /BY ${id} ${tm}.`, 'SELECT IF f_ = 1.', `COMPUTE tt_ = 1 + (${tm} = ${spQ(p.t1)}).`,
      `STRING m_ (A1000).`, `COMPUTE m_ = ${v}.`, `MATCH FILES /FILE=* /KEEP=${id} tt_ m_.`, `SORT CASES BY ${id} tt_.`, 'FORMATS tt_ (F1.0).', `CASESTOVARS /ID=${id} /INDEX=tt_ /GROUPBY=VARIABLE.`, 'RENAME VARIABLES (m_.1 m_.2 = pa_s pb_s).');
    X.do.push(stC(s), `quietly keep if ${id} != "" & inlist(${tm}, ${stQ(p.t0)}, ${stQ(p.t1)})`, 'quietly generate long o_ = _n', `bysort ${id} ${tm} (o_): keep if _n == 1`, `quietly generate byte tt_ = 1 + (${tm} == ${stQ(p.t1)})`,
      `keep ${id} tt_ ${v}`, `rename ${v} m_`, `quietly reshape wide m_, i(${id}) j(tt_)`, 'capture confirm variable m_1', 'if _rc quietly generate strL m_1 = ""', 'capture confirm variable m_2', 'if _rc quietly generate strL m_2 = ""', 'rename (m_1 m_2) (pa_s pb_s)'); }
  else { const a = X.v(p.cA), b = X.v(p.cB); X.sps.push('STRING pa_s pb_s (A1000).', `COMPUTE pa_s = ${a}.`, `COMPUTE pb_s = ${b}.`); X.do.push(`generate strL pa_s = ${a}`, `generate strL pb_s = ${b}`); }
  if (num) { ['pa', 'pb'].forEach(v => { X.sps.push(`COMPUTE ${v} = $SYSMIS.`, `IF (${v}_s <> "") ${v} = NUMBER(REPLACE(REPLACE(${v}_s, " ", ""), ",", ".", 1), F40).`); X.do.push(`quietly generate double ${v} = real(subinstr(subinstr(${v}_s, " ", "", .), ",", ".", 1))`); });
    X.sps.push('SELECT IF NOT SYSMIS(pa) AND NOT SYSMIS(pb).', 'EXECUTE.'); X.do.push('quietly keep if !missing(pa, pb)'); }
  else { ['ca', 'cb'].forEach((v, h) => { const s = h ? 'pb_s' : 'pa_s'; X.sps.push(`RECODE ${s} ${lv.map((l, k) => `(${spQ(l)}=${k + 1})`).join(' ')} (ELSE=SYSMIS) INTO ${v}.`, `VALUE LABELS ${v} ${lv.map((l, k) => `${k + 1} ${spQ(ssLab(acadVal(p.cA, l)))}`).join(' ')}.`);
      X.do.push(`quietly generate ${v} = .`, ...lv.map((l, k) => `quietly replace ${v} = ${k + 1} if ${s} == ${stQ(l)}`)); });
    X.sps.push('SELECT IF NOT SYSMIS(ca) AND NOT SYSMIS(cb).', 'EXECUTE.'); X.do.push('quietly keep if !missing(ca, cb)'); }
  X.do.push('quietly count'); ssCmp(X, L('paires complètes', 'complete pairs'), 'n', 'r(N)', p.a.length); }
const ssPairEnd = X => { X.sps.push('DATASET ACTIVATE donnees.', 'DATASET CLOSE pr_.'); X.do.push('restore'); };
function ssPair(X, r) { const p = r.p, lv = r.lv, n = p.a.length, kind = p.type === 'conc' ? L('concordance', 'agreement') : L('avant-après', 'before-after');
  X.sps.push(ssC(L(`Données appariées (${kind}) : ${ssLab(p.la)} et ${ssLab(p.lb)} ; ${n} paires complètes`, `Paired data (${kind}): ${ssLab(p.la)} and ${ssLab(p.lb)}; ${n} complete pairs`))); X.do.push(stC(L(`Données appariées (${kind}) : ${n} paires complètes`, `Paired data (${kind}): ${n} complete pairs`)));
  ssPairData(X, p, lv);
  if (p.type === 'evol' && !p.num && lv.length === 2) { const tab = prXtab(p, lv), m = mcnemarTest(tab), lg = 'McNemar';
    X.sps.push(`CROSSTABS /TABLES=ca BY cb /STATISTICS=MCNEMAR /CELLS=COUNT.`); X.do.push('quietly generate byte a01 = (ca == 2)', 'quietly generate byte b01 = (cb == 2)', stC(L('mcc : ligne « Exact McNemar significance probability » ; khi-deux avec correction de continuité calculé ensuite', 'mcc: "Exact McNemar significance probability" row; chi-square with continuity correction computed next')), 'mcc a01 b01',
      'quietly count if ca == 1 & cb == 2', 'local nb = r(N)', 'quietly count if ca == 2 & cb == 1', 'local nc = r(N)');
    X.do.push(stC(L('p exacte calculée par la loi binomiale : la valeur de mcc (1 - Binomial()) perd sa précision quand elle est très petite', 'exact p computed from the binomial distribution: the mcc value (1 - Binomial()) loses precision when it is very small'))); ssCmp(X, lg, L('p exacte', 'exact p'), 'min(1, 2 * binomial(`nb\' + `nc\', min(`nb\', `nc\'), 0.5))', m.pEx); ssSpss(X, lg, L('p exacte', 'exact p'), m.pEx);
    ssCmp(X, lg, L('khi-deux corrigé', 'corrected chi-square'), '(abs(`nb\' - `nc\') - 1)^2 / (`nb\' + `nc\')', m.stat); ssCmp(X, lg, L('p du khi-deux corrigé', 'corrected chi-square p'), 'chi2tail(1, (abs(`nb\' - `nc\') - 1)^2 / (`nb\' + `nc\'))', m.pChi);
    X.do.push(stC(L(`Le rapport retient ${m.exact ? 'le test exact (moins de 25 paires discordantes)' : 'le khi-deux corrigé (au moins 25 paires discordantes)'}`, `The report uses ${m.exact ? 'the exact test (fewer than 25 discordant pairs)' : 'the corrected chi-square (at least 25 discordant pairs)'}`))); }
  else if (p.type === 'evol' && !p.num) { const s = stuartMaxwell(prXtab(p, lv)), k = lv.length;
    X.do.push('symmetry ca cb'); ssCmp(X, 'Stuart-Maxwell', L('khi-deux', 'chi-square'), 'r(chi2_sm)', s.stat); ssCmp(X, 'Stuart-Maxwell', 'p', 'r(p_sm)', s.p);
    X.sps.push(ssC(L('Test de Stuart-Maxwell : pas de commande native dans SPSS 26 ; formule (procédure MATRIX), sur le tableau croisé des paires', 'Stuart-Maxwell test: no native command in SPSS 26; formula (MATRIX procedure), on the cross-table of pairs')), 'CROSSTABS /TABLES=ca BY cb /CELLS=COUNT.',
      'MATRIX.', 'GET A /VARIABLES=ca cb.', `COMPUTE kk = {${[...Array(k).keys()].map(i => i + 1).join(', ')}}.`, 'COMPUTE un = MAKE(NROW(A), 1, 1).', `COMPUTE Ia = (A(:, 1) * MAKE(1, ${k}, 1) = un * kk).`, `COMPUTE Ib = (A(:, 2) * MAKE(1, ${k}, 1) = un * kk).`, 'COMPUTE TB = T(Ia) * Ib.', 'COMPUTE nr = RSUM(TB).', 'COMPUTE nc = T(CSUM(TB)).',
      `COMPUTE d = nr(1:${k - 1}) - nc(1:${k - 1}).`, `COMPUTE V = -(TB(1:${k - 1}, 1:${k - 1}) + T(TB(1:${k - 1}, 1:${k - 1}))).`, `LOOP i = 1 TO ${k - 1}.`, 'COMPUTE V(i, i) = nr(i) + nc(i) - 2 * TB(i, i).', 'END LOOP.',
      'COMPUTE chi2 = T(d) * INV(V) * d.', `COMPUTE res = {chi2, ${k - 1}, 1 - CHICDF(chi2, ${k - 1})}.`, 'SAVE res /OUTFILE=* /VARIABLES=khi2 ddl p.', 'END MATRIX.',
      `SUMMARIZE /TABLES=khi2 ddl p /FORMAT=LIST NOCASENUM NOTOTAL /CELLS=NONE /TITLE=${spQ(`${X.tag} : Stuart-Maxwell`)}.`);
    ssSpss(X, 'Stuart-Maxwell', L('khi-deux', 'chi-square'), s.stat); ssSpss(X, 'Stuart-Maxwell', 'p', s.p); ssPairEnd(X); return; }
  else if (p.type === 'evol') { const d = p.a.map((x, i) => p.b[i] - x), dd = describe(d); let np = Math.abs(dd.skew) > 1; if (!np && n < 15) { const sw = shapiroWilk(d); np = !!(sw && sw.p < 0.05); }
    X.sps.push('COMPUTE d_ = pb - pa.'); X.do.push('quietly generate double d_ = pb - pa');
    if (!np) { const tt = pairedT(p.a, p.b), lg = L('t apparié', 'paired t');
      X.sps.push(`T-TEST PAIRS=pb WITH pa (PAIRED) /CRITERIA=CI(.95).`); X.do.push('ttest pb == pa');
      ssCmp(X, lg, 't', 'r(t)', tt.t); ssCmp(X, lg, L('ddl', 'df'), 'r(df_t)', tt.df); ssCmp(X, lg, 'p', 'r(p)', tt.p); ssCmp(X, lg, L('différence moyenne', 'mean difference'), 'r(mu_1) - r(mu_2)', tt.md);
      [['t', tt.t], ['p', tt.p], [L('différence moyenne', 'mean difference'), tt.md], [L('IC bas', 'CI low'), tt.lo], [L('IC haut', 'CI high'), tt.hi]].forEach(([m, v]) => ssSpss(X, lg, m, v)); }
    else { const w = wilcoxonSigned(p.a, p.b), nz = d.map(rnd9).filter(v => v !== 0), { r: rk, ties } = ranks(nz.map(Math.abs)), m0 = nz.length, mu = m0 * (m0 + 1) / 4, s2 = m0 * (m0 + 1) * (2 * m0 + 1) / 24 - ties / 48, V9 = nz.reduce((s, v, i) => s + (v > 0 ? rk[i] : 0), 0), zU = (V9 - mu) / Math.sqrt(s2), lg = 'Wilcoxon'; if (Math.abs(V9 - w.V) > 1e-9) throw new Error('Wilcoxon : V');
      X.sps.push(ssC(L('SPSS n\'applique pas la correction de continuité : z et p comparés aux valeurs sans correction ; le rapport et R l\'appliquent', 'SPSS applies no continuity correction: z and p compared with uncorrected values; the report and R apply it')), ssC(L('SPSS reconnaît comme ex aequo les différences égales à l\'arrondi machine près, comme le rapport et R (différences arrondies à 9 décimales)', 'SPSS treats as ties differences equal up to machine rounding, as do the report and R (differences rounded to 9 decimals)')), 'NPAR TESTS /WILCOXON=pb WITH pa (PAIRED).');
      X.do.push(stC(L('signrank : différences nulles retirées avant le test, comme le rapport et R ; z et p avec la correction de continuité calculés ensuite (signrank ne l\'applique pas)', 'signrank: zero differences removed before the test, as in the report and R; z and p with the continuity correction computed next (signrank does not apply it)')),
        stC(L('Différences arrondies à 9 décimales avant le classement, comme le rapport : 1,2 et 1,2000000000000002 sont des ex aequo', 'Differences rounded to 9 decimals before ranking, as in the report: 1.2 and 1.2000000000000002 are ties')), 'quietly replace d_ = round(d_, 1e-9)', 'signrank d_ = 0 if d_ != 0', 'local V = r(sum_pos)', 'local mu = (r(N_pos) + r(N_neg)) * (r(N_pos) + r(N_neg) + 1) / 4', "local zc = (`V' - `mu' - 0.5 * sign(`V' - `mu')) / sqrt(r(Var_a))");
      ssCmp(X, lg, 'V', '`V\'', w.V); ssCmp(X, lg, 'p', '2 * normal(-abs(`zc\'))', w.p); ssSpss(X, lg, L('z sans correction', 'z without correction'), -Math.abs(zU), { abs: true }); ssSpss(X, lg, L('p sans correction', 'p without correction'), 2 * (1 - normCdf(Math.abs(zU)))); } }
  else if (!p.num) { const tab = prXtab(p, lv), ks = cohenKappa(tab), kw = r.ord ? cohenKappa(tab, 'quad') : null, lg = 'Kappa';
    X.sps.push('CROSSTABS /TABLES=ca BY cb /STATISTICS=KAPPA /CELLS=COUNT.'); X.do.push('kap ca cb');
    ssCmp(X, lg, 'kappa', 'r(kappa)', ks.kappa); ssCmp(X, lg, L('accord observé', 'observed agreement'), 'r(prop_o)', ks.agree); ssCmp(X, lg, 'z', 'r(z)', ks.z); ssSpss(X, lg, 'kappa', ks.kappa);
    if (kw) { const lw = L('Kappa pondéré (poids quadratiques)', 'Weighted kappa (quadratic weights)'); X.sps.push(ssC(L('Kappa pondéré : pas de commande native dans SPSS 26 (il existe à partir de la version 27) ; voir Stata ou analyse_complete.R', 'Weighted kappa: no native command in SPSS 26 (available from version 27); see Stata or analyse_complete.R')));
      X.do.push(stC(L('Poids quadratiques w2 : 1 - ((i - j) / (k - 1))^2, comme le rapport', 'Quadratic weights w2: 1 - ((i - j) / (k - 1))^2, as in the report')), 'kap ca cb, wgt(w2)'); ssCmp(X, lw, 'kappa', 'r(kappa)', kw.kappa); ssCmp(X, lw, 'z', 'r(z)', kw.z); } }
  else { const ic = iccTwoWay(p.a, p.b), ba = blandAltman(p.a, p.b), C = r.C;
    X.sps.push(`RELIABILITY /VARIABLES=pa pb /SCALE('icc') ALL /MODEL=ALPHA /ICC=MODEL(RANDOM) TYPE(ABSOLUTE) CIN=95 TESTVAL=0.`); if (C) X.sps.push(`RELIABILITY /VARIABLES=pa pb /SCALE('icc') ALL /MODEL=ALPHA /ICC=MODEL(RANDOM) TYPE(CONSISTENCY) CIN=95 TESTVAL=0.`);
    X.sps.push('COMPUTE d_ = pa - pb.', 'DESCRIPTIVES VARIABLES=d_ /STATISTICS=MEAN STDDEV.');
    [['ICC(A,1)', ic.A]].concat(C ? [['ICC(C,1)', ic.C]] : []).forEach(([lg, e]) => [['ICC', e.icc], [L('IC bas', 'CI low'), e.lo], [L('IC haut', 'CI high'), e.hi]].forEach(([m, v]) => ssSpss(X, lg, m, v)));
    ssSpss(X, 'Bland-Altman', L('biais moyen', 'mean bias'), ba.bias); ssSpss(X, 'Bland-Altman', L('ET des différences', 'SD of differences'), ba.sd);
    X.do.push('quietly generate long id_ = _n', 'quietly generate double y_1 = pa', 'quietly generate double y_2 = pb', 'quietly generate double d_ = pa - pb', 'quietly reshape long y_, i(id_) j(source)',
      stC(L('ICC(A,1) : modèle à deux facteurs aléatoires, accord absolu, mesure unique', 'ICC(A,1): two-way random effects, absolute agreement, single measurement')), 'icc y_ id_ source, absolute');
    [['ICC', 'r(icc_i)', ic.A.icc], [L('IC bas', 'CI low'), 'r(icc_i_lb)', ic.A.lo], [L('IC haut', 'CI high'), 'r(icc_i_ub)', ic.A.hi]].forEach(([m, e, v]) => ssCmp(X, 'ICC(A,1)', m, e, v));
    if (C) { X.do.push('icc y_ id_ source, consistency'); [['ICC', 'r(icc_i)', ic.C.icc], [L('IC bas', 'CI low'), 'r(icc_i_lb)', ic.C.lo], [L('IC haut', 'CI high'), 'r(icc_i_ub)', ic.C.hi]].forEach(([m, e, v]) => ssCmp(X, 'ICC(C,1)', m, e, v)); }
    X.do.push(stC(L('Bland-Altman (1986, 1999) : biais = moyenne des différences, limites = biais ± 1,96 ET ; IC par la loi de Student', 'Bland-Altman (1986, 1999): bias = mean difference, limits = bias ± 1.96 SD; CIs from Student\'s distribution')), 'quietly summarize d_ if source == 1', 'local n = r(N)', 'local b = r(mean)', 'local s = r(sd)', 'local q = invttail(`n\' - 1, 0.025)', 'local z = invnormal(0.975)');
    [[L('biais moyen', 'mean bias'), '`b\'', ba.bias], [L('IC bas du biais', 'bias CI low'), '`b\' - `q\' * `s\' / sqrt(`n\')', ba.biasCI[0]], [L('IC haut du biais', 'bias CI high'), '`b\' + `q\' * `s\' / sqrt(`n\')', ba.biasCI[1]],
      [L('limite inférieure', 'lower limit'), '`b\' - `z\' * `s\'', ba.lo], [L('IC bas de la limite inférieure', 'lower limit CI low'), '`b\' - `z\' * `s\' - `q\' * `s\' * sqrt(3 / `n\')', ba.loCI[0]], [L('IC haut de la limite supérieure', 'upper limit CI high'), '`b\' + `z\' * `s\' + `q\' * `s\' * sqrt(3 / `n\')', ba.hiCI[1]]].forEach(([m, e, v]) => ssCmp(X, 'Bland-Altman', m, e, v)); }
  ssPairEnd(X); }

/* ----- Étape D4b : cohérence interne d'une échelle (alpha de Cronbach, IC de Feldt, corrélations item-reste, alpha sans l'item) ----- */
function ssScale(X, r) { const keys = r.items.map(it => it.c.key), e = (X.D.scales || []).find(s => s.cols.length === keys.length && s.cols.every((c, j) => c.key === keys[j])); if (!e || !e.cr) return;
  const cr = e.cr, k = keys.length, it = j => `sc_${j + 1}`, IL = keys.map((_, j) => it(j)), idx = !!e.idx, [fl, fh] = alphaFeldt(cr.alpha, cr.n, cr.k), nm = ssLab(e.nom);
  const s = L(`Échelle « ${nm} » : ${k} items${idx ? ' (composantes de l\'indice, valeurs brutes)' : ''}, items inversés (minimum + maximum ${idx ? 'des observations complètes' : 'observés'} - x), répondants ayant répondu à tous les items (n = ${cr.n})`, `Scale "${nm}": ${k} items${idx ? ' (index components, raw values)' : ''}, reversed items (${idx ? 'complete-observation' : 'observed'} minimum + maximum - x), respondents who answered all items (n = ${cr.n})`);
  X.sps.push(ssC(s)); X.do.push(stC(s));
  e.cols.forEach((c, j) => ssItem(X, c, idx ? idxValues(c) : c.v, it(j)));
  if (idx) { X.sps.push(`DO IF NMISS(${IL.join(', ')}) > 0.`, ...IL.map(v => `COMPUTE ${v} = $SYSMIS.`), 'END IF.'); X.do.push(...IL.map(v => `quietly replace ${v} = . if missing(${IL.join(', ')})`)); }
  const rv = idx ? e.idx.rev : e.cols.map(c => e.rev.includes(c.name));
  e.cols.forEach((c, j) => { if (!rv[j]) return; X.sps.push(`AGGREGATE /OUTFILE=* MODE=ADDVARIABLES /mn_=MIN(${it(j)}) /mx_=MAX(${it(j)}).`, `COMPUTE ${it(j)} = mn_ + mx_ - ${it(j)}.`, 'EXECUTE.', 'DELETE VARIABLES mn_ mx_.'); X.do.push(`quietly summarize ${it(j)}, meanonly`, `quietly replace ${it(j)} = r(min) + r(max) - ${it(j)}`); });
  X.sps.push(`RELIABILITY /VARIABLES=${IL.join(' ')} /SCALE(${spQ(nm.slice(0, 60))}) ALL /MODEL=ALPHA /SUMMARY=TOTAL.`);
  X.do.push(stC(L('alpha : options asis (aucun item retourné automatiquement) et casewise (répondants complets), comme le rapport', 'alpha: asis (no item reversed automatically) and casewise (complete respondents) options, as in the report')), `alpha ${IL.join(' ')}, asis casewise item`, 'matrix IR = r(ItemRestCorr)', 'matrix AD = r(Alpha)', 'local a = r(alpha)', 'quietly count if !missing(' + IL.join(', ') + ')', 'local n = r(N)');
  const A = L('alpha de Cronbach', "Cronbach's alpha");
  ssCmp(X, nm, A, '`a\'', cr.alpha); ssCmp(X, nm, 'n', '`n\'', cr.n); ssCmp(X, nm, L('IC bas de Feldt', 'Feldt CI low'), `1 - (1 - \`a') * invF(\`n' - 1, (\`n' - 1) * ${k - 1}, 0.975)`, fl); ssCmp(X, nm, L('IC haut de Feldt', 'Feldt CI high'), `1 - (1 - \`a') * invF(\`n' - 1, (\`n' - 1) * ${k - 1}, 0.025)`, fh);
  ssSpss(X, nm, A, cr.alpha);
  cr.items.forEach((q, j) => { const lg = ssLab(acadLab(e.cols[j])); ssCmp(X, lg, L('corrélation item-reste', 'item-rest correlation'), `IR[1, ${j + 1}]`, q.r); ssSpss(X, lg, L('corrélation item-reste', 'item-rest correlation'), q.r);
    if (k > 2 && Number.isFinite(q.alphaDel)) { ssCmp(X, lg, L('alpha sans l\'item', 'alpha if item deleted'), `AD[1, ${j + 1}]`, q.alphaDel); ssSpss(X, lg, L('alpha sans l\'item', 'alpha if item deleted'), q.alphaDel); } }); }

/* ----- Étape D4b : score CAP (niveaux et items), à partir des variables recalculées au § 3 ----- */
function ssCap(X, id) { const m = String(id).match(/:(cap|capItems):(.+)$/), D = X.D, s = m ? (D.scales || []).findIndex(e => e.cap && e.key === m[2]) : -1; if (s < 0) return false;
  const e = D.scales[s], C = e.cap, sc = D.cols.find(c => c.key === e.key), lv = D.cols.find(c => c.key === e.lk), nm = ssLab(e.nom), it = j => `it${s + 1}_${j + 1}`, IL = e.cols.map((_, j) => it(j));
  if (m[1] === 'cap') { const pct = C.pct.filter(Number.isFinite), N = pct.length, d = describe(pct), n = X.v(sc), nl = X.v(lv);
    X.sps.push(ssC(L(`Score CAP « ${nm} » (variables ${n} et ${nl} recalculées au § 3) : ${N} répondants ayant répondu aux ${C.k} items`, `KAP score "${nm}" (variables ${n} and ${nl} recomputed in § 3): ${N} respondents who answered all ${C.k} items`)), `DESCRIPTIVES VARIABLES=${n} /STATISTICS=MEAN STDDEV MIN MAX.`, `EXAMINE VARIABLES=${n} /PLOT=NONE /STATISTICS=DESCRIPTIVES /PERCENTILES(25,50,75)=HAVERAGE.`, `FREQUENCIES VARIABLES=${nl}.`);
    X.do.push(stC(L(`Score CAP « ${nm} » : ${N} répondants`, `KAP score "${nm}": ${N} respondents`)), `summarize ${n}, detail`);
    [['n', 'r(N)', N], [L('moyenne', 'mean'), 'r(mean)', d.mean], [L('ET', 'SD'), 'r(sd)', d.sd], [L('médiane', 'median'), 'r(p50)', d.median]].forEach(([q, ex, v]) => { ssCmp(X, nm, q, ex, v); ssSpss(X, nm, q, v); });
    C.labs.forEach((l, i) => { const k = C.lvl.filter(v => v === i + 1).length, [lo, hi] = wilson(k, N), lg = ssLab(l);
      X.do.push('capture drop l_', `quietly generate byte l_ = (${nl} == ${stQ(l)}) if !missing(${n})`, 'quietly ci proportions l_, wilson');
      X.sps.push(`COMPUTE l_ = $SYSMIS.`, `IF NOT SYSMIS(${n}) l_ = (${nl} = ${spQ(l)}).`, `COMPUTE lev_ = ${i + 1}.`, `VALUE LABELS lev_ ${i + 1} ${spQ(lg)}.`);
      spsWilson(X, 'AGGREGATE /OUTFILE=ic_ /BREAK=lev_ /k=SUM(l_) /n=NU(l_).', ssWilsonTitle(X), 'lev_');
      [['n', 'r(N) * r(proportion)', k], ['%', '100 * r(proportion)', 100 * k / N], [L('IC bas', 'CI low'), '100 * r(lb)', 100 * lo], [L('IC haut', 'CI high'), '100 * r(ub)', 100 * hi]].forEach(([q, ex, v]) => { ssCmp(X, lg, q, ex, v); ssSpss(X, lg, q, v); }); });
    X.sps.push('DELETE VARIABLES l_ lev_.'); X.do.push('drop l_'); return true; }
  // Items : n et % de bonnes réponses (items inversés : 1 - x, comme au § 3), corrélation item-reste et alpha sans l'item
  const cr = e.cr, M = C.M;
  X.sps.push(ssC(L(`Items du score CAP « ${nm} » (variables ${IL.join(', ')} du § 3 ; bonne réponse = 1)`, `Items of the KAP score "${nm}" (variables ${IL.join(', ')} of § 3; correct answer = 1)`)), `DESCRIPTIVES VARIABLES=${IL.join(' ')} /STATISTICS=MEAN.`);
  X.do.push(stC(L(`Items du score CAP « ${nm} » (bonne réponse = 1)`, `Items of the KAP score "${nm}" (correct answer = 1)`)));
  e.cols.forEach((c, j) => { const v = M.map(r => r[j]).filter(Number.isFinite), lg = ssLab(e.names[j]), pc = v.length ? 100 * v.reduce((a, b) => a + b, 0) / v.length : NaN;
    X.do.push(`quietly summarize ${it(j)}`); ssCmp(X, lg, 'n', 'r(N)', v.length); ssCmp(X, lg, L('% bonnes réponses', '% correct'), '100 * r(mean)', pc); ssSpss(X, lg, 'n', v.length); ssSpss(X, lg, L('proportion de bonnes réponses', 'proportion correct'), pc / 100); });
  if (cr) { X.sps.push(`RELIABILITY /VARIABLES=${IL.join(' ')} /SCALE(${spQ(nm.slice(0, 60))}) ALL /MODEL=ALPHA /SUMMARY=TOTAL.`); X.do.push(`alpha ${IL.join(' ')}, asis casewise item`, 'matrix IR = r(ItemRestCorr)', 'matrix AD = r(Alpha)');
    ssCmp(X, nm, L('alpha de Cronbach', "Cronbach's alpha"), 'r(alpha)', cr.alpha); ssSpss(X, nm, L('alpha de Cronbach', "Cronbach's alpha"), cr.alpha);
    cr.items.forEach((q, j) => { const lg = ssLab(e.names[j]); ssCmp(X, lg, L('corrélation item-reste', 'item-rest correlation'), `IR[1, ${j + 1}]`, q.r); ssSpss(X, lg, L('corrélation item-reste', 'item-rest correlation'), q.r);
      if (e.cols.length > 2 && Number.isFinite(q.alphaDel)) { ssCmp(X, lg, L('alpha sans l\'item', 'alpha if item deleted'), `AD[1, ${j + 1}]`, q.alphaDel); ssSpss(X, lg, L('alpha sans l\'item', 'alpha if item deleted'), q.alphaDel); } }); }
  return true; }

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

/* ----- Étape D4c : enquêtes pondérées (plan de sondage : poids, grappes, strates) ----- */
// Degrés de liberté d'un sous-groupe (domaine), comme degf() du package survey sur le plan restreint (subset) et comme PaluAlerte :
// grappes moins strates parmi les observations du sous-groupe (sans grappe : chaque observation est une grappe)
function ssDf(S, ids) { const C = new Set(), H = new Set(); ids.forEach(i => { const h = S.st ? S.st[i] : '1'; C.add(h + '|' + (S.cl ? S.cl[i] : 'o' + i)); H.add(h); }); return C.size - H.size; }
const ssPlanIds = S => { const n = (S.w || S.cl || S.st).length, out = []; for (let i = 0; i < n; i++) if ((!S.w || (Number.isFinite(S.w[i]) && S.w[i] > 0)) && (!S.cl || S.cl[i])) out.push(i); return out; };
// Plan de sondage, une fois par fichier : poids w_ (observations sans poids positif ou sans grappe hors du plan), grappe g_, strate s_
function ssSvy(X, S) { if (X.svyOn) return; X.svyOn = true; const D = X.D, n = S.names || {}, col = nm => nm ? D.cols.find(c => c.name === nm) : null, cw = col(n.w), cc = col(n.cl), cs = col(n.st);
  const s = L(`Plan de sondage : poids ${cw ? `« ${ssLab(cw.name)} »${n.dhs ? ' / 1 000 000' : ''}` : 'égaux à 1'}, grappes ${cc ? `« ${ssLab(cc.name)} »` : 'absentes (chaque observation est une unité primaire)'}, strates ${cs ? `« ${ssLab(cs.name)} »` : 'absentes'} ; observations sans poids positif${cc ? ' ou sans grappe' : ''} hors du plan, comme dans PaluAlerte et R. Estimation sur domaine : le plan entier est gardé et le calcul porte sur le sous-groupe (subpop dans Stata, SUBPOP ou DOMAIN dans SPSS, subset() dans R)`,
    `Survey design: weights ${cw ? `"${ssLab(cw.name)}"${n.dhs ? ' / 1,000,000' : ''}` : 'equal to 1'}, clusters ${cc ? `"${ssLab(cc.name)}"` : 'none (each observation is a primary unit)'}, strata ${cs ? `"${ssLab(cs.name)}"` : 'none'}; observations without a positive weight${cc ? ' or without a cluster' : ''} outside the design, as in PaluAlerte and R. Domain estimation: the whole design is kept and the computation is restricted to the subgroup (subpop in Stata, SUBPOP or DOMAIN in SPSS, subset() in R)`);
  const sv = (h, v) => h ? `COMPUTE ${v} = ${X.v(h)}.` : `COMPUTE ${v} = ${v === 'g_' ? 'LTRIM(STRING($CASENUM, F12.0))' : '"1"'}.`;
  X.sps.push('', ssC(s), 'COMPUTE w_ = 1.', ...(cw ? ['COMPUTE w_ = $SYSMIS.', `IF (${X.v(cw)} <> "") w_ = NUMBER(REPLACE(REPLACE(${X.v(cw)}, " ", ""), ",", ".", 1), F40)${n.dhs ? ' / 1000000' : ''}.`] : []), 'IF NOT (w_ > 0) w_ = $SYSMIS.',
    'STRING g_ s_ (A1000).', sv(cc, 'g_'), sv(cs, 's_'), ...(cc ? ['IF (g_ = "") w_ = $SYSMIS.'] : []), 'COMPUTE plan_ = NOT SYSMIS(w_).', 'EXECUTE.',
    ssC(L('Fichier de plan de Complex Samples écrit dans le dossier courant ; estimateur de la variance : tirage avec remise des unités primaires (linéarisation), comme R et le rapport ; effet de plan par rapport à un tirage simple avec remise (SRSESTIMATOR TYPE=WR), comme svymean(deff = "replace")', 'Complex Samples plan file written in the current folder; variance estimator: with-replacement sampling of primary units (linearisation), as in R and the report; design effect relative to simple random sampling with replacement (SRSESTIMATOR TYPE=WR), as svymean(deff = "replace")')),
    `CSPLAN ANALYSIS /PLAN FILE='plan_palualerte.csaplan' /PLANVARS ANALYSISWEIGHT=w_ /SRSESTIMATOR TYPE=WR /DESIGN STRATA=s_ CLUSTER=g_ /ESTIMATOR TYPE=WR.`, '');
  const st = (h, v) => h ? `quietly generate strL ${v} = ${X.v(h)}` : `quietly generate strL ${v} = ${v === 'g_' ? 'string(_n)' : '"1"'}`;
  X.do.push('', stC(s), 'capture drop w_ g_ s_ plan_', cw ? `quietly generate double w_ = real(subinstr(subinstr(${X.v(cw)}, " ", "", .), ",", ".", 1))${n.dhs ? ' / 1e6' : ''}` : 'quietly generate double w_ = 1', 'quietly replace w_ = . if !(w_ > 0)',
    st(cc, 'g_'), st(cs, 's_'), ...(cc ? ['quietly replace w_ = . if g_ == ""'] : []), 'quietly generate byte plan_ = !missing(w_)',
    stC(L('singleunit(certainty) : une strate à une seule grappe ne contribue pas à la variance, comme options(survey.lonely.psu = "certainty") dans R et comme le rapport', 'singleunit(certainty): a stratum with a single cluster does not contribute to the variance, as options(survey.lonely.psu = "certainty") in R and as the report')),
    'svyset g_ [pweight = w_], strata(s_) singleunit(certainty)',
    stC(L('ddl_dom : degrés de liberté d\'un sous-groupe = grappes - strates parmi ses observations, comme degf() de R sur le plan restreint (subset) et comme le rapport ; Stata, par défaut, prend ceux du plan entier : ils sont imposés par l\'option dof()', 'ddl_dom: degrees of freedom of a subgroup = clusters - strata among its observations, as R\'s degf() on the restricted design (subset) and as the report; Stata by default uses those of the whole design: they are set with the dof() option')),
    'capture program drop ddl_dom', 'program define ddl_dom, rclass', '  syntax [if]', '  marksample tu', '  tempvar t h', '  quietly egen `t\' = tag(s_ g_) if `tu\' & plan_', '  quietly egen `h\' = tag(s_) if `tu\' & plan_',
    '  quietly count if `t\' == 1', '  local c = r(N)', '  quietly count if `h\' == 1', '  return scalar df = `c\' - r(N)', 'end', ''); }
// Colonnes de SPSS : degrés de liberté du plan entier (pas de ceux du sous-groupe) ; IC comparés seulement quand les deux coïncident
const ssSpDfNote = X => ssC(L('Tests de Wald de SPSS : TYPE=CHISQUARE donne W = q × F, F étant celui du rapport et de R (W / q) ; TYPE=F donnerait le F ajusté (d - q + 1) / (d q) × W', 'SPSS Wald tests: TYPE=CHISQUARE gives W = q × F, F being that of the report and R (W / q); TYPE=F would give the adjusted F (d - q + 1) / (d q) × W')) + '\n' + ssC(L('SPSS Complex Samples prend les degrés de liberté du plan entier (grappes - strates) ; R, Stata (dof()) et le rapport, ceux du sous-groupe, et pour un modèle, grappes - strates + 1 - paramètres (svyglm) : IC et valeurs p de SPSS comparés seulement quand ces nombres coïncident ; proportions, erreurs types, coefficients et statistiques F toujours comparés', 'SPSS Complex Samples uses the degrees of freedom of the whole design (clusters - strata); R, Stata (dof()) and the report use those of the subgroup, and for a model clusters - strata + 1 - parameters (svyglm): SPSS CIs and p values compared only when these numbers coincide; proportions, standard errors, coefficients and F statistics always compared'));
// Avertissement attendu de SPSS quand il reste moins d'un degré de liberté (le vérificateur ne l'accepte que dans un point qui porte cette mention)
const ssSpSing = () => ssC(L('Avertissement attendu : matrice de covariance singulière (trop peu de grappes pour le nombre de paramètres), c\'est le cas « non calculable » du rapport et de R', 'Expected warning: singular covariance matrix (too few clusters for the number of parameters), the "not computable" case of the report and R'));
// Variable qualitative pondérée : proportion, IC logit (loi de Student), effet de plan (tirage simple avec remise dans le sous-groupe), n effectif
function ssQualSvy(X, r) { const c = r.c, S = r.S, nm = 'c_' + X.v(c).slice(0, 26), lv = r.rows.filter(q => q.raw !== r.oth).map(q => ({ raw: ssRawOf(r, q.raw), lab: q.m })), rows = r.rows;
  ssSvy(X, S); const other = r.keep && rows.some(q => q.raw === r.oth) ? r.oth : null, K = ssCode(X, c, nm, lv, other), N = r.N, ids = r.ids || [], dD = ssDf(S, ids), dF = ssDf(S, ssPlanIds(S)), wor = rows.some(q => q.wor);
  const rv = L('Valeurs du rapport', 'Report values') + ' : ' + rows.map(q => `${ssLab(q.m)} ${ssNum(q.n, 0)} (${ssPct(q.p)} % ; IC ${ssPct(q.lo)}–${ssPct(q.hi)} ; ${L('effet de plan', 'design effect')} ${ssNum(q.deff, 3)})`).join(' ; ');
  X.sps.push(ssC(rv), ssSpDfNote(X), 'COMPUTE dom_ = plan_ AND NOT MISSING(' + nm + ').', 'FORMATS dom_ (F1.0).',
    `CSTABULATE /PLAN FILE='plan_palualerte.csaplan' /TABLES VARIABLES=${nm} /SUBPOP TABLE=dom_ /CELLS TABLEPCT /STATISTICS SE CIN(95) DEFF COUNT /MISSING SCOPE=TABLE CLASSMISSING=EXCLUDE.`);
  X.do.push(stC(rv), `ddl_dom if !missing(${nm})`, 'local d = max(1, r(df))', `svy, subpop(if !missing(${nm})) dof(\`d'): proportion ${nm}`, 'matrix T = r(table)',
    stC(L('estat effects, srssubpop : tirage simple avec remise dans le sous-groupe, comme svymean(deff = "replace") et le rapport', 'estat effects, srssubpop: simple random sampling with replacement within the subgroup, as svymean(deff = "replace") and the report')), 'estat effects, srssubpop', 'matrix DE = r(deffsub)');
  ssCmp(X, L('Total', 'Total'), L('ddl', 'df'), 'e(df_r)', Math.max(1, dD));
  if (wor) { const s = L('Taille de la population déclarée : effet de plan du rapport par rapport à un tirage sans remise (svymean(deff = TRUE)), non comparé ici', 'Declared population size: report design effect relative to sampling without replacement (svymean(deff = TRUE)), not compared here'); X.sps.push(ssC(s)); X.do.push(stC(s)); }
  rows.forEach((q, j) => { const lg = ssLab(q.m), J = j + 1;
    X.do.push(`quietly count if ${nm} == ${J} & plan_`); ssCmp(X, lg, 'n', 'r(N)', q.n); ssCmp(X, lg, '%', `100 * T[1, ${J}]`, 100 * q.p); ssCmp(X, lg, L('ET', 'SE'), `100 * T[2, ${J}]`, 100 * q.se);
    ssCmp(X, lg, L('IC bas', 'CI low'), `100 * T[5, ${J}]`, 100 * q.lo); ssCmp(X, lg, L('IC haut', 'CI high'), `100 * T[6, ${J}]`, 100 * q.hi);
    ssSpss(X, lg, 'n', q.n); ssSpss(X, lg, '%', 100 * q.p); ssSpss(X, lg, L('ET', 'SE'), 100 * q.se, { tol: 1e-4 });
    if (dD === dF) { ssSpss(X, lg, L('IC bas', 'CI low'), 100 * q.lo); ssSpss(X, lg, L('IC haut', 'CI high'), 100 * q.hi); }
    if (!wor && Number.isFinite(q.deff)) { ssCmp(X, lg, L('effet de plan', 'design effect'), `DE[1, ${J}]`, q.deff); ssCmp(X, lg, L('n effectif', 'effective n'), `${N} / DE[1, ${J}]`, N / q.deff); ssSpss(X, lg, L('effet de plan', 'design effect'), q.deff, { tol: 1e-3 }); } });
  X.do.push(`quietly count if !missing(${nm}) & plan_`); ssCmp(X, L('Total', 'Total'), 'n', 'r(N)', N); ssSpss(X, L('Total', 'Total'), 'n', N); }
// Croisement pondéré : variable dépendante et observations du plan ; indicatrices de X (référence = première modalité)
function ssBivSvyPrep(X, q, o) { const c = q.c, bin = o.yType === 'bin', cat = q.kind === 'cat', y = bin ? SS_YB : SS_YN, xv = cat ? 'x_c' : 'x_n', d = [];
  if (cat) q.lv.slice(1).forEach((l, i) => { const nm = `xd_${i + 2}`; d.push(nm); X.sps.push(`COMPUTE ${nm} = (x_c = ${i + 2}).`); X.do.push(`capture drop ${nm}`, `quietly generate byte ${nm} = (x_c == ${i + 2}) if !missing(x_c)`); });
  X.sps.push(`COMPUTE okb_ = plan_ AND NOT MISSING(${xv}) AND NOT MISSING(${y}).`, 'FORMATS okb_ (F1.0).'); X.do.push('capture drop okb_', `quietly generate byte okb_ = plan_ & !missing(${xv}, ${y})`);
  return { y, xv, d: cat ? d : [xv] }; }
// Test de Wald du croisement pondéré (svyglm, puis regTermTest dans R) : F = W / q, ddl (q, grappes - strates + 1 - paramètres)
function ssBivSvyTest(X, q, o) { const c = q.c, t = q.test, lig = acadLab(c), bin = o.yType === 'bin', cat = q.kind === 'cat', { y, d } = ssBivSvyPrep(X, q, o), P = d.length + 1, low = !!t.dfLow;
  const cmd = bin ? 'logit' : 'regress', opt = bin ? ', tolerance(1e-10) ltolerance(1e-12)' : '', spc = bin ? `CSLOGISTIC ${y}(LOW) WITH ${d.join(' ')}` : `CSGLM ${y} WITH ${d.join(' ')}`;
  if (low) X.sps.push(ssSpSing());
  X.sps.push(ssSpDfNote(X), `${spc} /PLAN FILE='plan_palualerte.csaplan' /DOMAIN VARIABLE=okb_(1) /MODEL ${d.join(' ')} /INTERCEPT INCLUDE=YES /STATISTICS PARAMETER SE TTEST /TEST TYPE=CHISQUARE PADJUST=LSD /MISSING CLASSMISSING=EXCLUDE.`);
  X.do.push(stC(L(`Modèle pondéré (${bin ? 'logistique' : 'linéaire'}) sur le sous-groupe ; ddl = grappes - strates + 1 - ${P} paramètres, comme svyglm${low ? ' ; ici moins de 1 : valeurs p et IC non calculables, comme dans R et le rapport (coefficients et erreurs types comparés)' : ''}`, `Weighted ${bin ? 'logistic' : 'linear'} model on the subgroup; df = clusters - strata + 1 - ${P} parameters, as svyglm${low ? '; here below 1: p values and CIs not computable, as in R and the report (coefficients and standard errors compared)' : ''}`)),
    'ddl_dom if okb_', `local d = r(df) + 1 - ${P}`, `svy, subpop(okb_)${low ? '' : " dof(`d')"}: ${cmd} ${y} ${d.join(' ')}${opt}`);
  if (cat && bin) q.rows.forEach((w, k) => { if (!k || w.sep || !Number.isFinite(w.or)) return; const v = d[k - 1], lg = ssLab(bVal(c, w.l)), b = Math.log(w.or), qt = low ? NaN : tInv975(t.df2), se = low ? NaN : (Math.log(w.orHi) - b) / qt;
    ssCmp(X, lg, 'b', `_b[${v}]`, b); ssSpss(X, lg, 'b', b, { tol: 1e-5 });
    if (!low) { ssCmp(X, lg, L('ET', 'SE'), `_se[${v}]`, se); ssCmp(X, lg, 'OR', `exp(_b[${v}])`, w.or); ssCmp(X, lg, L('IC bas', 'CI low'), `exp(_b[${v}] - invttail(e(df_r), 0.025) * _se[${v}])`, w.orLo); ssCmp(X, lg, L('IC haut', 'CI high'), `exp(_b[${v}] + invttail(e(df_r), 0.025) * _se[${v}])`, w.orHi); ssSpss(X, lg, L('ET', 'SE'), se, { tol: 1e-4 }); } });
  if (!cat && bin) { ssCmp(X, lig, 'b', `_b[${d[0]}]`, q.b); ssCmp(X, lig, L('ET', 'SE'), `_se[${d[0]}]`, q.sb); ssSpss(X, lig, 'b', q.b, { tol: 1e-5 }); ssSpss(X, lig, L('ET', 'SE'), q.sb, { tol: 1e-4 }); }
  if (low) return;
  X.do.push(stC(L('Test de Wald non ajusté (nosvyadjust) : F = W / q, comme regTermTest de R et le rapport', 'Unadjusted Wald test (nosvyadjust): F = W / q, as R\'s regTermTest and the report')), `test ${d.join(' ')}, nosvyadjust`);
  if (Number.isFinite(t.stat)) { ssCmp(X, lig, 'F', 'r(F)', t.stat); ssCmp(X, lig, L('ddl2', 'df2'), 'r(df_r)', t.df2); ssSpss(X, lig, L('khi-deux de Wald (q × F)', 'Wald chi-square (q × F)'), t.stat * t.df, { tol: 1e-4 }); }
  ssCmp(X, lig, 'p', 'r(p)', t.p); }
// Proportions pondérées de chaque modalité (Y binaire) : moyenne pondérée de y sur le sous-groupe, IC logit à grappes - strates du sous-groupe ddl
function ssBivSvyDetail(X, q, o) { const c = q.c;
  ssCode(X, c, 'x_c', q.lv.map(l => ({ raw: [l], lab: bVal(c, l) })), null); X.sps.push(`COMPUTE okb_ = plan_ AND NOT MISSING(x_c) AND NOT MISSING(${SS_YB}).`, 'FORMATS okb_ (F1.0).'); X.do.push('capture drop okb_', `quietly generate byte okb_ = plan_ & !missing(x_c, ${SS_YB})`);
  const rv = L('Valeurs du rapport', 'Report values') + ' : ' + q.rows.map(w => `${ssLab(bVal(c, w.l))} ${w.ev}/${w.n} (${ssPct(w.p)} % ; IC ${ssPct(w.lo)}–${ssPct(w.hi)})`).join(' ; ');
  X.sps.push(ssC(rv), ssSpDfNote(X), `CSTABULATE /PLAN FILE='plan_palualerte.csaplan' /TABLES VARIABLES=x_c BY ${SS_YB} /SUBPOP TABLE=okb_ /CELLS ROWPCT /STATISTICS SE CIN(95) COUNT /MISSING SCOPE=TABLE CLASSMISSING=EXCLUDE.`);
  X.do.push(stC(rv), stC(L('IC logit, comme svyciprop(method = "logit") de R : logit(p) ± t × ET / (p (1 - p)), t à grappes - strates du sous-groupe ddl', 'Logit CI, as R\'s svyciprop(method = "logit"): logit(p) ± t × SE / (p (1 - p)), t with clusters - strata of the subgroup df')));
  q.rows.forEach((w, j) => { const lg = ssLab(bVal(c, w.l)), J = j + 1, inner = w.p > 0 && w.p < 1;
    X.do.push(`ddl_dom if okb_ & x_c == ${J}`, 'local d = max(1, r(df))', `quietly svy, subpop(if okb_ & x_c == ${J}) dof(\`d'): mean ${SS_YB}`, `local p = _b[${SS_YB}]`, `local s = _se[${SS_YB}]`, "local e = invttail(`d', 0.025) * `s' / (`p' * (1 - `p'))");
    ssCmp(X, lg, '%', '100 * `p\'', 100 * w.p); ssSpss(X, lg, '%', 100 * w.p); if (Number.isFinite(w.se)) { ssCmp(X, lg, L('ET', 'SE'), '100 * `s\'', 100 * w.se); ssSpss(X, lg, L('ET', 'SE'), 100 * w.se, { tol: 1e-4 }); }
    if (inner) { ssCmp(X, lg, L('IC bas', 'CI low'), "100 * invlogit(logit(`p') - `e')", 100 * w.lo); ssCmp(X, lg, L('IC haut', 'CI high'), "100 * invlogit(logit(`p') + `e')", 100 * w.hi); }
    X.do.push(`quietly count if okb_ & x_c == ${J}`); ssCmp(X, lg, 'n', 'r(N)', w.n); ssSpss(X, lg, 'n', w.n); }); }
// Modèle multivarié pondéré : svy, subpop() ; ddl = grappes - strates + 1 - paramètres (svyglm) ; effets bruts sur les mêmes observations
function ssModelSvy(X, r) { const M = r.M, m = r.m, o = r.o, D = M.design, bin = o.fam === 'binomial', poi = m.fam === 'poisson', S = o.S;
  const y = bin ? SS_YB : SS_YN; ssBivY(X, { Y: o.Y, yType: bin ? 'bin' : 'num', ev: o.ev, yLab: o.yLab, evLab: o.evLab, nonLab: o.nonLab || (() => L('Non', 'No')) }); ssSvy(X, S);
  const { vars, groups, labs } = ssDesign(X, D, y), B = m.fit, P = vars.length + 1, low = !!B.dfLow, cmd = bin ? 'logit' : poi ? 'poisson' : 'regress', opt = bin || poi ? ', tolerance(1e-10) ltolerance(1e-12)' : '', kind = bin ? L('logistique', 'logistic') : poi ? 'Poisson' : L('linéaire', 'linear');
  X.sps.push('COMPUTE ok_ = ok_ AND plan_.', 'FORMATS ok_ (F1.0).'); X.do.push('quietly replace ok_ = ok_ & plan_');
  const s = L(`Modèle ${kind} pondéré ; n = ${M.n} observations complètes du plan ; ddl = grappes - strates + 1 - ${P} paramètres, comme svyglm${low ? ' ; ici moins de 1 : valeurs p et IC non calculables, comme dans R et le rapport (coefficients et erreurs types comparés)' : ''} ; coefficients sur l'échelle du modèle`, `Weighted ${kind} model; n = ${M.n} complete observations of the design; df = clusters - strata + 1 - ${P} parameters, as svyglm${low ? '; here below 1: p values and CIs not computable, as in R and the report (coefficients and standard errors compared)' : ''}; coefficients on the model scale`);
  X.sps.push(ssC(s), ssSpDfNote(X)); if (low || groups.some((g, j) => { const c0 = m.crude[groups.slice(0, j).reduce((a, h) => a + h.length, 0)]; return !c0 || !Number.isFinite(c0.p); })) X.sps.push(ssSpSing()); X.do.push(stC(s), 'ddl_dom if ok_', 'local dd = r(df)');
  const spCmd = v => bin ? `CSLOGISTIC ${y}(LOW) WITH ${v.join(' ')} /PLAN FILE='plan_palualerte.csaplan' /DOMAIN VARIABLE=ok_(1) /MODEL ${v.join(' ')} /INTERCEPT INCLUDE=YES /STATISTICS PARAMETER SE TTEST /TEST TYPE=CHISQUARE PADJUST=LSD /MISSING CLASSMISSING=EXCLUDE.`
    : poi ? ssC(L('Poisson pondéré : pas de procédure Complex Samples dans SPSS 26 (CSGLM est linéaire, CSLOGISTIC logistique) ; voir Stata ou analyse_complete.R', 'Weighted Poisson: no Complex Samples procedure in SPSS 26 (CSGLM is linear, CSLOGISTIC logistic); see Stata or analyse_complete.R'))
    : `CSGLM ${y} WITH ${v.join(' ')} /PLAN FILE='plan_palualerte.csaplan' /DOMAIN VARIABLE=ok_(1) /MODEL ${v.join(' ')} /INTERCEPT INCLUDE=YES /STATISTICS PARAMETER SE TTEST /TEST TYPE=CHISQUARE PADJUST=LSD /MISSING CLASSMISSING=EXCLUDE.`;
  const ne = k => M.sep && M.sep.has(k), cmp = (lg, v, b, se, p, sp) => { ssCmp(X, lg, 'b', `_b[${v}]`, b, { tol: 1e-6 * Math.max(1, Math.abs(b)) }); ssCmp(X, lg, L('ET', 'SE'), `_se[${v}]`, se, { tol: 1e-5 * se });
    if (Number.isFinite(p)) ssCmp(X, lg, 'p', `2 * ttail(e(df_r), abs(_b[${v}] / _se[${v}]))`, p, { tol: 1e-5 * Math.max(p, 1e-6) });
    if (sp) { ssSpss(X, lg, 'b', b, { tol: 1e-5 * Math.max(1, Math.abs(b)) }); ssSpss(X, lg, L('ET', 'SE'), se, { tol: 1e-4 * se }); } };
  X.sps.push(ssC(L('Modèle ajusté', 'Adjusted model')), spCmd(vars)); X.do.push(stC(L('Modèle ajusté', 'Adjusted model')), `local d = \`dd' + 1 - ${P}`, `svy, subpop(ok_)${low ? '' : " dof(`d')"}: ${cmd} ${y} ${vars.join(' ')}${opt}`);
  if (!low) ssCmp(X, L('modèle ajusté', 'adjusted model'), L('ddl', 'df'), 'e(df_r)', B.dfD);
  vars.forEach((v, k) => { if (!ne(k)) cmp(`${labs[k]} (${L('ajusté', 'adjusted')})`, v, B.beta[k + 1], B.se[k + 1], low ? NaN : B.pval[k + 1], !poi); });
  X.sps.push(ssC(L('Effets bruts : une variable à la fois, mêmes observations', 'Crude effects: one variable at a time, same observations'))); X.do.push(stC(L('Effets bruts : une variable à la fois, mêmes observations', 'Crude effects: one variable at a time, same observations')));
  let k0 = 0; groups.forEach(g => { const c0 = m.crude[k0], lw = !c0 || !Number.isFinite(c0.p); X.sps.push(spCmd(g)); X.do.push(`local d = \`dd' + 1 - ${g.length + 1}`, `quietly svy, subpop(ok_)${lw ? '' : " dof(`d')"}: ${cmd} ${y} ${g.join(' ')}${opt}`);
    g.forEach((v, i) => { const k = k0 + i, c = m.crude[k]; if (ne(k) || !c) return; cmp(`${labs[k]} (${L('brut', 'crude')})`, v, c.b, c.se, lw ? NaN : c.p, !poi); }); k0 += g.length; }); }

/* ----- Assemblage ----- */
const SS_LATER = { model: 'D4b', ord: 'D4b', mh: 'D4b', pair: 'D4b', scale: 'D4b' };
function ssBuild(rep) { const X = ssCtx(rep); ssHead(X); ssDerived(X);
  rcCollect(rep).forEach(p => { const r = p.pt.r, ref = [p.nums.T, p.nums.F].filter(Boolean).join(L(' et ', ' and '));
    X.tag = p.nums.T || p.nums.F || `${p.num || ''} ${rTxt(p.h)}`.trim();
    const h = `---- ${p.num ? p.num + ' ' : ''}${ssLab(p.h)}${ref ? ` (${ref})` : ''} ----`; X.sps.push(ssC(h)); X.do.push(stC(h));
    const later = (k, why) => { const s = L(`Point traité à l'étape ${k}${why ? ' (' + why + ')' : ''} : voir analyse_complete.R`, `Point handled in step ${k}${why ? ' (' + why + ')' : ''}: see analyse_complete.R`); X.sps.push(ssC(s)); X.do.push(stC(s)); };
    try { if (!r) { if (!ssCap(X, p.pt.id)) { const s = /:qc|audit|controle/i.test(String(p.pt.id)) || !p.pt.id ? L('Contrôle des données : décisions de l\'audit appliquées à la lecture des données (début du fichier)', 'Data check: audit decisions applied when reading the data (start of the file)') : L('Point sans calcul à refaire : voir le rapport et analyse_complete.R', 'Point with no computation to redo: see the report and analyse_complete.R'); X.sps.push(ssC(s)); X.do.push(stC(s)); } }
      else if (r.S && r.k === 'qual') ssQualSvy(X, r);
      else if (r.o && r.o.S && r.k === 'model' && (r.m.nb || r.m.robust)) later('D4c', L('enquête pondérée', 'weighted survey'));
      else if (r.o && r.o.S && r.k === 'model') ssModelSvy(X, r);
      else if (r.k === 'qual') ssQual(X, r);
      else if (r.k === 'multi') ssMulti(X, r);
      else if (r.k === 'quant') { if (p.pt.table) ssQuant(X, r, r.name); else { const s = L('Statistiques dans le tableau descriptif de synthèse', 'Statistics in the summary descriptive table'); X.sps.push(ssC(s)); X.do.push(stC(s)); } }
      else if (r.k === 'quantSynth') r.items.forEach(it => ssQuant(X, it, it.name));
      else if (r.k === 'bivSynth') ssBivSynth(X, r);
      else if (r.k === 'biv') ssBivDetail(X, r);
      else if (r.k === 'model') ssModel(X, r);
      else if (r.k === 'ord') ssOrd(X, r);
      else if (r.k === 'mh') ssMH(X, r);
      else if (r.k === 'pair') ssPair(X, r);
      else if (r.k === 'scale') ssScale(X, r);
      else later(SS_LATER[r.k] || 'D4b'); }
    catch (e) { console.warn('SPSS/Stata', e); const s = L('Point non traduit (erreur) : voir analyse_complete.R', 'Point not translated (error): see analyse_complete.R'); X.sps.push(ssC(s)); X.do.push(stC(s)); }
    X.sps.push(''); X.do.push(''); });
  X.sps.push('RESTORE.'); X.do.push('set linesize `_largeur\'', 'set varabbrev `_abrev\'');
  return { sps: '\ufeff' + X.sps.join('\n') + '\n', do: X.do.join('\n') + '\n', exp: X.exp }; }
// Fichiers du paquet : même nom de fichier de données que le script R du paquet
function ssFiles(rep) { const pk = typeof rcPackData === 'function' ? rcPackData(rep) : null; rep._rcOv = pk ? pk.ov : null; try { return ssBuild(rep); } finally { rep._rcOv = null; } }
