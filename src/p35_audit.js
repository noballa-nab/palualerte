/* ===================== Contrôle de la qualité des données : « point 0 » du rapport (avenant 1, § 3.1) =====================
   Doublons, codes de non-réponse, valeurs impossibles (bornes de l'auteur ou contraintes d'un XLSForm Kobo), incohérences entre
   variables, valeurs extrêmes (barrières extérieures de Tukey), dates hors période, données manquantes ; diagramme de flux (STROBE, point 13).
   Réglages gardés dans le navigateur (ACAD.audit, par fichier) ; aucune donnée n'est envoyée. */

// début des fonctions testées
const AUD_CODES = [8, 9, 98, 99, 998, 999, 9999], AUD_TXT = /^(nsp|ne sait pas|ne sais pas|dk|don'?t know|nr|non r[ée]ponse|refus|refused)$/i;
// Codes de non-réponse : un code de la liste n'est retenu que s'il est isolé au-dessus des autres valeurs (au-delà de M + 1 et d'au moins 1,5 M,
// M = plus grande valeur qui n'est pas un code) : jamais 8 ou 9 au milieu de valeurs ordinaires. Les codes déclarés par l'auteur sont toujours retenus.
function auditCodes(x, declared) { const dec = new Set((declared || []).map(Number).filter(Number.isFinite)), vals = x.filter(Number.isFinite), others = vals.filter(v => !AUD_CODES.includes(v) && !dec.has(v));
  const M = others.length ? Math.max(...others) : NaN, auto = Number.isFinite(M) ? vals.filter(v => AUD_CODES.includes(v) && v > M + 1 && v >= 1.5 * M) : [];
  const codes = [...new Set([...dec].concat(auto))].filter(c => vals.includes(c)).sort((a, b) => a - b); return { codes, M, idx: x.map((v, i) => codes.includes(v) ? i : -1).filter(i => i >= 0) }; }
// Valeurs extrêmes : au-delà des barrières extérieures de Tukey (Q1 − 3 EIQ ; Q3 + 3 EIQ), quartiles de type 7 ; signalées, jamais supprimées
function auditFences(x) { const v = x.filter(Number.isFinite); if (v.length < 4) return null; const q1 = quantile(v, 0.25), q3 = quantile(v, 0.75), iqr = q3 - q1, lo = q1 - 3 * iqr, hi = q3 + 3 * iqr;
  return { q1, q3, iqr, lo, hi, idx: x.map((a, i) => Number.isFinite(a) && (a < lo || a > hi) ? i : -1).filter(i => i >= 0) }; }
// Doublons : lignes dont l'identifiant est déjà apparu plus haut (la première ligne est gardée)
function auditDups(ids) { const seen = new Map(), extra = [], rows = new Set(); ids.forEach((v, i) => { const k = String(v === undefined || v === null ? '' : v).trim(); if (!k) return; if (seen.has(k)) { extra.push(i); rows.add(seen.get(k)); rows.add(i); } else seen.set(k, i); });
  return { extra, rows: [...rows].sort((a, b) => a - b) }; }
// Bornes [min, max] (l'une peut manquer)
function auditBounds(x, lo, hi) { return x.map((v, i) => Number.isFinite(v) && ((Number.isFinite(lo) && v < lo) || (Number.isFinite(hi) && v > hi)) ? i : -1).filter(i => i >= 0); }
// Règle entre deux variables (« parite <= gestite ») : lignes où les deux valeurs existent et la règle n'est pas respectée
const AUD_OPS = { '<=': (a, b) => a <= b, '<': (a, b) => a < b, '>=': (a, b) => a >= b, '>': (a, b) => a > b, '=': (a, b) => a === b, '==': (a, b) => a === b, '!=': (a, b) => a !== b };
function auditRule(xa, op, xb) { const f = AUD_OPS[op]; return f ? xa.map((a, i) => Number.isFinite(a) && Number.isFinite(xb[i]) && !f(a, xb[i]) ? i : -1).filter(i => i >= 0) : []; }
function auditParseRule(s) { const m = String(s).trim().match(/^([^<>=!]+?)\s*(<=|>=|==|!=|<|>|=)\s*([^<>=!]+)$/); return m ? { a: m[1].trim(), op: m[2], b: m[3].trim() } : null; }
// Date : jj/mm/aaaa, aaaa-mm-jj, aaaa-mm (premier jour), ou numéro de série Excel ; renvoie un nombre de jours depuis 1970 (NaN sinon)
function auditDate(s) { const t = String(s === undefined || s === null ? '' : s).trim(); let m;
  if ((m = t.match(/^(\d{4})-(\d{1,2})(?:-(\d{1,2}))?/))) return Date.UTC(+m[1], +m[2] - 1, +(m[3] || 1)) / 864e5;
  if ((m = t.match(/^(\d{1,2})[\/.](\d{1,2})[\/.](\d{4})/))) return Date.UTC(+m[3], +m[2] - 1, +m[1]) / 864e5;
  if (/^\d{5}(\.\d+)?$/.test(t)) { const n = +t; return n > 20000 && n < 80000 ? Math.floor(n) - 25569 : NaN; } return NaN; }
const auditISO = d => Number.isFinite(d) ? new Date(d * 864e5).toISOString().slice(0, 10) : '';
// Contrainte d'un XLSForm Kobo (« . >= 15 and . <= 49 », « .<100 ») : bornes [min, max] ; autres formes ignorées
function auditKoboBounds(c) { let lo = NaN, hi = NaN; String(c || '').replace(/\s+/g, ' ').split(/\band\b/i).forEach(p => { const m = p.trim().match(/^\.\s*(<=|>=|<|>)\s*(-?\d+(?:\.\d+)?)$/); if (!m) return; const v = +m[2];
    if (m[1] === '>=') lo = v; else if (m[1] === '>') lo = v; else if (m[1] === '<=') hi = v; else hi = v; }); return Number.isFinite(lo) || Number.isFinite(hi) ? [lo, hi] : null; }
// Période saisie dans le cadre (« 01/03/2025 – 30/06/2025 », « mars à juin 2025 », « 2025 ») : [début, fin] en dates ISO, à valider par l'auteur
const AUD_MOIS = ['janv', 'fevr', 'mars', 'avr', 'mai', 'juin', 'juil', 'aout', 'sept', 'oct', 'nov', 'dec'], AUD_MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
function auditFramePeriod(txt) { const t = String(txt || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase(), ds = [...t.matchAll(/(\d{1,2}[\/.]\d{1,2}[\/.]\d{4}|\d{4}-\d{1,2}-\d{1,2})/g)].map(m => auditDate(m[1])).filter(Number.isFinite);
  if (ds.length >= 2) return [auditISO(Math.min(...ds)), auditISO(Math.max(...ds))];
  const yrs = [...t.matchAll(/\b(19|20)\d{2}\b/g)].map(m => +m[0]); if (!yrs.length) return null; const mo = [];
  t.replace(/[a-z]+/g, w => { const k = AUD_MOIS.findIndex(p => w.startsWith(p)), e = AUD_MONTHS.findIndex(p => w.startsWith(p) && w.length >= 3); const j = k >= 0 ? k : e; if (j >= 0 && !(w === 'mars' && false)) mo.push(j); return w; });
  const y0 = Math.min(...yrs), y1 = Math.max(...yrs), m0 = mo.length ? mo[0] : 0, m1 = mo.length ? mo[mo.length - 1] : 11, end = Date.UTC(y1, m1 + 1, 0) / 864e5;
  return [auditISO(Date.UTC(y0, m0, 1) / 864e5), auditISO(end)]; }
// Nom de fichier lisible : sans extension ni accents, séparateurs gardés (« donnees_cesarienne_fictives »)
function fileSlug(s, max = 60) { return String(s || '').replace(/\.[a-z0-9]{1,5}$/i, '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^A-Za-z0-9_-]+/g, '_').replace(/_{2,}/g, '_').replace(/^_+|_+$/g, '').slice(0, max) || 'fichier'; }
// fin des fonctions testées

const audAll = () => (ACAD.audit = ACAD.audit && typeof ACAD.audit === 'object' ? ACAD.audit : {});
const audOf = D => { const k = String((D && D.name) || 'fichier'); return (audAll()[k] = Object.assign({ id: null, codes: {}, bounds: {}, kobo: {}, rules: '', d0: '', d1: '', recode: {}, dropDup: false }, audAll()[k] || {})); };
// Variable numérique : type numérique, ou catégorielle / binaire dont les valeurs sont des nombres (échelle 1 à 5 codée en chiffres, 0/1…)
const audNum = c => !c.isIndex && !c.isScore && (['num', 'count', 'pop', 'year', 'ord'].includes(c.type) || (['cat', 'bin', 'text'].includes(c.type) && (() => { const v = c.raw.filter(x => !audMiss(x)); return v.length > 0 && v.filter(x => Number.isFinite(numv(x))).length >= 0.9 * v.length; })()));
const audFmt = v => Number.isFinite(v) ? fmt(v, Math.min(6, (String(v).split('.')[1] || '').length)) : '–';
const audVals = c => c.v && c.v.length === c.raw.length && c.type !== 'cat' ? c.v.map(x => Number.isFinite(x) ? x : NaN) : c.raw.map(numv);
const audMiss = v => v === undefined || v === null || /^\s*$|^(na|nan|null|\.)$/i.test(String(v));
const audIsDate = c => c.type === 'date' || /(^|_)date|^dt_|_dt$/i.test(norm(c.key)) || /date/i.test(c.name);
function audIdGuess(D) { const C = D.cols.filter(c => !c.isIndex && !c.isScore), byName = C.find(c => /^(id|ident|identifiant|code_?id|numero|num_?dossier|n_?dossier|record_?id|_?uuid|_?index)$/i.test(norm(c.key)) || /^(id|identifiant)$/i.test(String(c.name).trim()));
  return byName ? byName.key : (C.find(c => ['text', 'id'].includes(c.type) && new Set(c.raw.filter(v => !audMiss(v))).size >= 0.9 * c.raw.length) || {}).key || null; }
// Identifiant : choix de l'auteur (« aucun » = chaîne vide), sinon colonne devinée
const audIdKey = (D, S) => S.id === null || S.id === undefined ? audIdGuess(D) : S.id;
const audCol = (D, key) => D.cols.find(c => c.key === key || norm(c.key) === norm(key) || norm(c.name) === norm(key));

// Applique les décisions de l'auteur sur une copie de travail : recodage des codes de non-réponse en manquants, exclusion des doublons.
// La copie d'origine est gardée (D._orig) : chaque nouvelle décision repart des données d'origine.
function auditApply(D) { if (!D || !D.cols || !D.cols.length) return D; const S = audOf(D);
  if (!D._orig) D._orig = { n: D.n, cols: D.cols.filter(c => !c.isIndex && !c.isScore).map(c => ({ c, raw: c.raw.slice(), v: c.v ? c.v.slice() : null })) };
  D.cols = D._orig.cols.map(o => { o.c.raw = o.raw.slice(); if (o.v) o.c.v = o.v.slice(); return o.c; }); D.n = D._orig.n; const done = { recoded: {}, dropped: [], n0: D._orig.n };
  Object.entries(S.recode || {}).forEach(([k, codes]) => { const c = audCol(D, k); if (!c || !codes || !codes.length) return; const x = audVals(c); let n = 0;
    x.forEach((v, i) => { if (codes.includes(v)) { c.raw[i] = ''; if (c.v) c.v[i] = NaN; n++; } }); if (n) done.recoded[c.key] = { codes: codes.slice(), n }; });
  const idk = audIdKey(D, S), idc = idk ? audCol(D, idk) : null;
  if (S.dropDup && idc) { const drop = new Set(auditDups(idc.raw).extra); if (drop.size) { D.cols.forEach(c => { c.raw = c.raw.filter((_, i) => !drop.has(i)); if (c.v) c.v = c.v.filter((_, i) => !drop.has(i)); if (c.miss !== undefined) c.miss = c.raw.filter(audMiss).length; }); D.n -= drop.size; done.dropped = [...drop]; } }
  D._aud = done; return D; }

// Contrôles sur les données de travail (après recodages et exclusions) ; ids : lignes concernées (jamais reprises dans le rapport ni le carnet)
function auditRun(D) { const S = audOf(D), R = { n0: (D._aud && D._aud.n0) || D.n, n: D.n, dropped: (D._aud && D._aud.dropped.length) || 0, recoded: (D._aud && D._aud.recoded) || {}, id: null, dup: null, codes: [], textCodes: [], bounds: [], rules: [], ruleErr: [], extremes: [], dates: [], miss: [], rows: [] };
  const flag = (i, ctl, c, val) => R.rows.push({ i, ctl, v: c ? c.name : '', val });
  const idk = audIdKey(D, S), idc = idk ? audCol(D, idk) : null; R.id = idc ? idc.name : null;
  if (idc) { const d = auditDups(idc.raw); R.dup = { n: d.extra.length, rows: d.rows.length }; d.rows.forEach(i => flag(i, 'dup', idc, idc.raw[i])); }
  D.cols.filter(c => !c.isIndex && !c.isScore).forEach(c => { const k = norm(c.key), nm = c.raw.filter(audMiss).length; R.miss.push({ c: c.name, n: nm, p: D.n ? nm / D.n : 0 });
    if (audNum(c)) { const x = audVals(c), kb = S.kobo[k], ub = S.bounds[k] || [], lo = Number.isFinite(+ub[0]) && ub[0] !== '' ? +ub[0] : kb ? kb[0] : NaN, hi = Number.isFinite(+ub[1]) && ub[1] !== '' ? +ub[1] : kb ? kb[1] : NaN, hasB = Number.isFinite(lo) || Number.isFinite(hi);
      const dec = String(S.codes[k] || '').split(/[\s,;]+/).filter(s => s !== '').map(Number).filter(Number.isFinite), cd = auditCodes(hasB ? x.filter((v, i) => !auditBounds([v], lo, hi).length || dec.includes(v)) : x, dec);
      // Bornes (Kobo ou auteur) : elles priment ; une valeur hors bornes est « impossible », sauf si l'auteur l'a déclarée comme code
      const codes = hasB ? dec.filter(v => x.includes(v)) : cd.codes, ci = x.map((v, i) => codes.includes(v) ? i : -1).filter(i => i >= 0);
      if (codes.length) { R.codes.push({ c: c.name, key: c.key, codes, n: ci.length, recoded: !!R.recoded[c.key] }); ci.forEach(i => flag(i, 'code', c, x[i])); }
      if (hasB) { const bi = auditBounds(x, lo, hi).filter(i => !codes.includes(x[i])); R.bounds.push({ c: c.name, lo, hi, src: S.bounds[k] && (S.bounds[k][0] !== '' || S.bounds[k][1] !== '') ? 'auteur' : 'kobo', n: bi.length }); bi.forEach(i => flag(i, 'bound', c, x[i])); }
      const xf = x.map((v, i) => codes.includes(v) ? NaN : v), fe = auditFences(xf); if (fe && fe.idx.length) { R.extremes.push({ c: c.name, lo: fe.lo, hi: fe.hi, n: fe.idx.length }); fe.idx.forEach(i => flag(i, 'extreme', c, x[i])); } }
    else { const tc = c.raw.filter(v => AUD_TXT.test(String(v).trim())).length; if (tc && c.raw.filter(v => Number.isFinite(numv(v))).length > 0.5 * D.n) R.textCodes.push({ c: c.name, n: tc }); }
    if (audIsDate(c) && (S.d0 || S.d1)) { const d0 = S.d0 ? auditDate(S.d0) : -Infinity, d1 = S.d1 ? auditDate(S.d1) : Infinity, di = c.raw.map((v, i) => { const d = auditDate(v); return Number.isFinite(d) && (d < d0 || d > d1) ? i : -1; }).filter(i => i >= 0);
      if (di.length) { R.dates.push({ c: c.name, n: di.length }); di.forEach(i => flag(i, 'date', c, c.raw[i])); } } });
  String(S.rules || '').split(/\n+/).map(s => s.trim()).filter(Boolean).forEach(s => { const r = auditParseRule(s), a = r && audCol(D, r.a), b = r && audCol(D, r.b);
    if (!a || !b) { R.ruleErr.push(s); return; } const ri = auditRule(audVals(a), r.op, audVals(b)); R.rules.push({ txt: `${a.name} ${r.op} ${b.name}`, n: ri.length }); ri.forEach(i => flag(i, 'rule', a, `${a.raw[i]} / ${b.raw[i]}`)); });
  R.nIssues = (R.dup ? R.dup.n : 0) + R.codes.filter(q => !q.recoded).reduce((s, q) => s + q.n, 0) + R.bounds.reduce((s, q) => s + q.n, 0) + R.rules.reduce((s, q) => s + q.n, 0) + R.extremes.reduce((s, q) => s + q.n, 0) + R.dates.reduce((s, q) => s + q.n, 0);
  return R; }

// Export CSV des lignes concernées (identifiant ou numéro de ligne) : données personnelles, gardées sur l'ordinateur de l'auteur
function auditCSV(D) { const R = auditRun(D), S = audOf(D), idk = audIdKey(D, S), idc = idk ? audCol(D, idk) : null, L0 = { dup: L('doublon', 'duplicate'), code: L('code de non-réponse', 'non-response code'), bound: L('valeur impossible', 'impossible value'), rule: L('incohérence', 'inconsistency'), extreme: L('valeur extrême', 'extreme value'), date: L('date hors période', 'date out of period') };
  const q = s => '"' + String(s === undefined || s === null ? '' : s).replace(/"/g, '""') + '"', head = [L('ligne', 'row'), L('identifiant', 'identifier'), L('contrôle', 'check'), L('variable', 'variable'), L('valeur', 'value')];
  const body = R.rows.sort((a, b) => a.i - b.i).map(r => [r.i + 2, idc ? idc.raw[r.i] : '', L0[r.ctl], r.v, r.val].map(q).join(';'));
  return '\ufeff' + q(L('Données personnelles, à garder sur votre ordinateur.', 'Personal data, keep on your computer.')) + '\n' + head.map(q).join(';') + '\n' + body.join('\n'); }

/* ---- Panneau « Contrôle de la qualité des données » (analyse libre : pre = 'au' ; projet guidé : pre = 'pjau') ---- */
const AUD_OPEN = new Set();
function auditPanelHTML(D, pre) { if (!D || !D.cols || !D.cols.length) return ''; const S = audOf(D), R = auditRun(D), fr = aFr(), C = D.cols.filter(c => !c.isIndex && !c.isScore), F = typeof getFrame === 'function' ? getFrame() : {}, fp = !S.d0 && !S.d1 && F.periode ? auditFramePeriod(F.periode) : null;
  const opt = (sel, list) => list.map(([v, t]) => `<option value="${esc(v)}"${v === sel ? ' selected' : ''}>${esc(t)}</option>`).join('');
  const sum = R.nIssues ? L(`${fmt(R.nIssues, 0)} point(s) à examiner`, `${fmt(R.nIssues, 0)} item(s) to review`) : L('aucun problème repéré', 'no problem found');
  const rows = C.map(c => { const k = norm(c.key), num = audNum(c), mi = R.miss.find(m => m.c === c.name), cd = R.codes.find(q => q.key === c.key), ex = R.extremes.find(q => q.c === c.name), kb = S.kobo[k], ub = S.bounds[k] || ['', ''];
    const rec = (S.recode[c.key] || []).length > 0, cdTxt = cd ? `${cd.codes.join(', ')} (n = ${fmt(cd.n, 0)})` : rec ? L('recodés', 'recoded') : '–';
    return `<tr><td>${esc(c.name)}</td><td>${mi ? aPc(mi.p) : '–'}</td>
      <td>${num ? `<input class="audB" data-k="${esc(k)}" data-j="0" type="text" style="width:5em" value="${esc(ub[0])}" placeholder="${kb && Number.isFinite(kb[0]) ? audFmt(kb[0]) + ' (Kobo)' : 'min'}"> <input class="audB" data-k="${esc(k)}" data-j="1" type="text" style="width:5em" value="${esc(ub[1])}" placeholder="${kb && Number.isFinite(kb[1]) ? audFmt(kb[1]) + ' (Kobo)' : 'max'}">` : '–'}</td>
      <td>${num ? `<input class="audC" data-k="${esc(k)}" type="text" style="width:6em" value="${esc(S.codes[k] || '')}" placeholder="${L('ex. 99', 'e.g. 99')}">` : '–'}</td>
      <td>${cdTxt}${(cd || rec) ? ` <label><input type="checkbox" class="audR" data-c="${esc(c.key)}" data-codes="${esc((cd ? cd.codes : S.recode[c.key]).join(','))}"${rec ? ' checked' : ''}> ${L('recoder en manquants', 'recode as missing')}</label>` : ''}</td><td>${ex ? fmt(ex.n, 0) : '–'}</td></tr>`; }).join('');
  return `<section><details class="audBox" data-pre="${pre}"${AUD_OPEN.has(pre) ? ' open' : ''}><summary><b>${L('Contrôle de la qualité des données', 'Data quality control')}</b>${L(' : ', ': ')}${sum}</summary>
   <p class="cap">${L('Contrôles faits avant toute analyse. Rien n\'est supprimé sans votre accord : les codes de non-réponse ne sont recodés en manquants que si vous cochez la case ; les valeurs extrêmes sont seulement signalées. Les réglages restent dans ce navigateur.', 'Checks run before any analysis. Nothing is removed without your agreement: non-response codes are recoded as missing only if you tick the box; extreme values are only flagged. Settings stay in this browser.')}</p>
   <div class="grid"><label class="f"><span>${L('Identifiant', 'Identifier')}</span><select class="audId">${opt(audIdKey(D, S) || '', [['', L('aucun', 'none')]].concat(C.map(c => [c.key, c.name])))}</select></label>
   <label class="f"><span>${L('Doublons', 'Duplicates')}</span><span>${R.dup ? `${fmt(R.dup.n, 0)} ${L('ligne(s) en double', 'duplicate row(s)')}` : (D._aud && D._aud.dropped.length ? '' : '–')}${(R.dup && R.dup.n) || S.dropDup ? ` <label><input type="checkbox" class="audDup"${S.dropDup ? ' checked' : ''}> ${L('exclure (la première ligne est gardée)', 'exclude (first row kept)')}</label>` : ''}${D._aud && D._aud.dropped.length ? ` ${L('exclues :', 'excluded:')} ${fmt(D._aud.dropped.length, 0)}` : ''}</span></label>
   <label class="f"><span>${L('Début de la période d\'étude', 'Study period start')}</span><input class="audD" data-k="d0" type="date" value="${esc(S.d0)}"></label><label class="f"><span>${L('Fin de la période d\'étude', 'Study period end')}</span><input class="audD" data-k="d1" type="date" value="${esc(S.d1)}"></label></div>
   ${fp ? `<p><button class="b audFp" data-d0="${fp[0]}" data-d1="${fp[1]}">${L('Utiliser la période du cadre', 'Use the frame period')}${L(' : ', ': ')}${fp[0]} – ${fp[1]}</button> <span class="cap">${L('(proposée d\'après « Période de collecte » ; à valider)', '(suggested from "Data collection period"; to confirm)')}</span></p>` : ''}
   <div class="row"><label>${L('Formulaire Kobo (XLSForm) : bornes lues dans la colonne « constraint »', 'Kobo form (XLSForm): bounds read from the "constraint" column')} <input type="file" class="audXls" accept=".xlsx,.xls"></label><span class="status audSt"></span></div>
   <div class="tw"><table><thead><tr><th>${L('Variable', 'Variable')}</th><th>${L('Manquants', 'Missing')}</th><th>${L('Bornes (min, max)', 'Bounds (min, max)')}</th><th>${L('Codes déclarés', 'Declared codes')}</th><th>${L('Codes de non-réponse', 'Non-response codes')}</th><th>${L('Extrêmes (> 3 EIQ)', 'Extremes (> 3 IQR)')}</th></tr></thead><tbody>${rows}</tbody></table></div>
   <label class="f"><span>${L('Règles entre variables (une par ligne, par exemple : parite <= gestite)', 'Rules between variables (one per line, e.g. parity <= gravidity)')}</span><textarea class="audRules" rows="2" style="width:100%">${esc(S.rules || '')}</textarea></label>
   ${R.ruleErr.length ? `<p class="status err">${L('Règle non comprise ou variable introuvable :', 'Rule not understood or variable not found:')} ${R.ruleErr.map(esc).join(' ; ')}</p>` : ''}
   <p>${[R.bounds.filter(q => q.n).map(q => `${esc(q.c)} : ${fmt(q.n, 0)} ${L('hors bornes', 'out of bounds')}`).join(' ; '), R.rules.filter(q => q.n).map(q => `${esc(q.txt)} : ${fmt(q.n, 0)} ${L('ligne(s) en défaut', 'row(s) failing')}`).join(' ; '), R.dates.map(q => `${esc(q.c)} : ${fmt(q.n, 0)} ${L('date(s) hors période', 'date(s) out of period')}`).join(' ; ')].filter(Boolean).join(' ; ')}</p>
   <div class="row"><button class="b audCsv">${L('Exporter les lignes concernées (CSV)', 'Export the rows concerned (CSV)')}</button><span class="cap"><b>${L('Données personnelles, à garder sur votre ordinateur.', 'Personal data, keep on your computer.')}</b></span></div></details></section>`; }
// Branche les réglages du panneau : D = données, after() = recalcul de l'affichage
function auditBind(host, D, after) { const box = host && host.querySelector('.audBox'); if (!box) return; const S = audOf(D), pre = box.dataset.pre, done = () => { AUD_OPEN.add(pre); acadSave(); auditApply(D); after(); };
  box.addEventListener('toggle', () => { if (box.open) AUD_OPEN.add(pre); else AUD_OPEN.delete(pre); });
  box.querySelector('.audId').onchange = e => { S.id = e.target.value; done(); };
  const dup = box.querySelector('.audDup'); if (dup) dup.onchange = e => { S.dropDup = e.target.checked; done(); };
  box.querySelectorAll('.audD').forEach(i => i.onchange = () => { S[i.dataset.k] = i.value; done(); });
  const fp = box.querySelector('.audFp'); if (fp) fp.onclick = () => { S.d0 = fp.dataset.d0; S.d1 = fp.dataset.d1; done(); };
  box.querySelectorAll('.audB').forEach(i => i.onchange = () => { const b = S.bounds[i.dataset.k] = S.bounds[i.dataset.k] || ['', '']; b[+i.dataset.j] = i.value.trim().replace(',', '.'); if (b[0] === '' && b[1] === '') delete S.bounds[i.dataset.k]; done(); });
  box.querySelectorAll('.audC').forEach(i => i.onchange = () => { const v = i.value.trim(); if (v) S.codes[i.dataset.k] = v; else delete S.codes[i.dataset.k]; done(); });
  box.querySelectorAll('.audR').forEach(i => i.onchange = () => { if (i.checked) S.recode[i.dataset.c] = i.dataset.codes.split(',').map(Number).filter(Number.isFinite); else delete S.recode[i.dataset.c]; done(); });
  box.querySelector('.audRules').onchange = e => { S.rules = e.target.value; done(); };
  box.querySelector('.audCsv').onclick = () => saveBlob(`controle_donnees_${fileSlug(D.name)}.csv`, new Blob([auditCSV(D)], { type: 'text/csv;charset=utf-8' }));
  box.querySelector('.audXls').onchange = async e => { const f = e.target.files[0], st = box.querySelector('.audSt'); if (!f) return; try { const n = await auditImportXLS(f, D); st.className = 'status audSt'; st.textContent = L(`${n} borne(s) lue(s).`, `${n} bound(s) read.`); done(); } catch (er) { st.className = 'status err audSt'; st.textContent = er.message; } }; }
// Contraintes d'un XLSForm Kobo : feuille « survey », colonnes « name » et « constraint » ; associées aux colonnes du fichier par leur nom
async function auditImportXLS(file, D) { await loadLib('xlsx'); const wb = XLSX.read(await file.arrayBuffer(), { type: 'array' }), sh = wb.Sheets[wb.SheetNames.find(s => /^survey$/i.test(s)) || wb.SheetNames[0]], rows = XLSX.utils.sheet_to_json(sh, { defval: '' }), S = audOf(D); let n = 0;
  rows.forEach(r => { const K = Object.keys(r), nk = K.find(k => /^name$/i.test(k.trim())), ck = K.find(k => /^constraint$/i.test(k.trim())); if (!nk || !ck) return; const b = auditKoboBounds(r[ck]); if (!b) return;
    const c = D.cols.find(cc => norm(cc.name) === norm(r[nk]) || norm(String(cc.name).split('/').pop()) === norm(r[nk])); if (c) { S.kobo[norm(c.key)] = b; n++; } });
  if (!n) throw new Error(L('Aucune contrainte numérique reconnue dans la colonne « constraint ».', 'No numeric constraint recognised in the "constraint" column.')); return n; }

/* ---- Point 0 du rapport : tableau de contrôle et diagramme de flux des observations (STROBE, point 13) ---- */
// steps : [{ n, t }] boîtes principales ; excl : [{ n, t }] boîtes latérales (exclusions) entre deux boîtes principales
function auditFlowSVG(id, steps, excl) { const W = 640, bw = 300, bx = 20, sw = 260, sx = 360, bh = 46, gap = 34, wrap = (s, n) => { const w = String(s).split(' '), out = []; let cur = ''; w.forEach(x => { if ((cur + ' ' + x).trim().length > n && cur) { out.push(cur); cur = x; } else cur = (cur + ' ' + x).trim(); }); out.push(cur); return out; };
  let y = 10, s = ''; const tx = (x, yy, lines, bold) => lines.map((l, k) => `<text x="${x}" y="${yy + 18 + k * 15}" text-anchor="middle" font-size="12" fill="#222"${bold ? ' font-weight="bold"' : ''}>${esc(l)}</text>`).join('');
  steps.forEach((st, i) => { const lines = wrap(`${st.t} (n = ${fmt(st.n, 0)})`, 42), h = Math.max(bh, 12 + lines.length * 15); s += `<rect x="${bx}" y="${y}" width="${bw}" height="${h}" fill="#fff" stroke="#1f4e79" stroke-width="1.5"/>${tx(bx + bw / 2, y, lines, true)}`;
    const ex = excl[i]; y += h; if (i < steps.length - 1) { const yA = y, yB = y + gap + (ex ? 26 : 0); s += `<line x1="${bx + bw / 2}" y1="${yA}" x2="${bx + bw / 2}" y2="${yB - 4}" stroke="#444" stroke-width="1.3"/><path d="M${bx + bw / 2 - 5},${yB - 9} L${bx + bw / 2},${yB - 1} L${bx + bw / 2 + 5},${yB - 9}" fill="none" stroke="#444" stroke-width="1.3"/>`;
      if (ex) { const el = wrap(`${ex.t} (n = ${fmt(ex.n, 0)})`, 36), eh = Math.max(36, 8 + el.length * 15), ey = (yA + yB) / 2 - eh / 2; s += `<line x1="${bx + bw / 2}" y1="${(yA + yB) / 2}" x2="${sx}" y2="${(yA + yB) / 2}" stroke="#444" stroke-width="1.3"/><rect x="${sx}" y="${ey}" width="${sw}" height="${eh}" fill="#f7f7f7" stroke="#888" stroke-width="1"/>${el.map((l, k) => `<text x="${sx + sw / 2}" y="${ey + 16 + k * 15}" text-anchor="middle" font-size="11.5" fill="#333">${esc(l)}</text>`).join('')}`; }
      y = yB; } });
  return `<svg id="${id}" viewBox="0 0 ${W} ${y + 10}" xmlns="http://www.w3.org/2000/svg" style="width:100%;max-width:${W}px;font-family:Segoe UI,Arial,sans-serif">${s}</svg>`; }
// o : { D, pre, flow: () => ({ steps, excl }) } ; renvoie { points, methods, refs }
function auditReport(o) { const D = o.D; if (!D || !D.cols) return null;
  const points = () => { const R = auditRun(D), fr = aFr(), sc = aSemi(), rec = Object.entries(R.recoded), recN = rec.reduce((s, [, q]) => s + q.n, 0), fl = o.flow ? o.flow(R) : null;
    const nm = k => esc((D.cols.find(c => c.key === k) || { name: k }).name), lst = a => a.length ? a.map(q => `${esc(q.c)} (${fmt(q.n, 0)})`).join(', ') : '–', hiMiss = R.miss.filter(m => m.p > 0.05).sort((a, b) => b.p - a.p);
    const rows = [[L('Doublons sur l\'identifiant', 'Duplicates on the identifier'), R.id ? esc(R.id) : L('aucun identifiant choisi', 'no identifier chosen'), R.id ? fmt((R.dup ? R.dup.n : 0) + R.dropped, 0) : '–', R.dropped ? L(`${fmt(R.dropped, 0)} exclus (première ligne gardée)`, `${fmt(R.dropped, 0)} excluded (first row kept)`) : R.dup && R.dup.n ? L('signalés', 'flagged') : '–'],
      [L('Codes de non-réponse', 'Non-response codes'), rec.length || R.codes.length ? rec.map(([k, q]) => `${nm(k)} (${q.codes.join(', ')})`).concat(R.codes.filter(q => !q.recoded).map(q => `${esc(q.c)} (${q.codes.join(', ')})`)).join(', ') : '–', fmt(recN + R.codes.filter(q => !q.recoded).reduce((s, q) => s + q.n, 0), 0), recN ? L(`${fmt(recN, 0)} recodés en manquants`, `${fmt(recN, 0)} recoded as missing`) + (R.codes.some(q => !q.recoded) ? L(' ; autres signalés', '; others flagged') : '') : R.codes.length ? L('signalés', 'flagged') : '–'],
      [L('Valeurs impossibles (bornes)', 'Impossible values (bounds)'), R.bounds.length ? R.bounds.map(q => `${esc(q.c)} [${audFmt(q.lo)}${aSemi()}${audFmt(q.hi)}]${q.src === 'kobo' ? ' (Kobo)' : ''}`).join(', ') : L('aucune borne déclarée', 'no bound declared'), fmt(R.bounds.reduce((s, q) => s + q.n, 0), 0), R.bounds.some(q => q.n) ? L('signalées', 'flagged') : '–'],
      [L('Incohérences entre variables', 'Inconsistencies between variables'), R.rules.length ? R.rules.map(q => esc(q.txt)).join(', ') : L('aucune règle déclarée', 'no rule declared'), fmt(R.rules.reduce((s, q) => s + q.n, 0), 0), R.rules.some(q => q.n) ? L('signalées', 'flagged') : '–'],
      [L('Valeurs extrêmes (au-delà de 3 EIQ)', 'Extreme values (beyond 3 IQR)'), lst(R.extremes), fmt(R.extremes.reduce((s, q) => s + q.n, 0), 0), R.extremes.length ? L('signalées, gardées', 'flagged, kept') : '–'],
      [L('Dates hors de la période d\'étude', 'Dates outside the study period'), (audOf(D).d0 || audOf(D).d1) ? lst(R.dates) + ` (${audOf(D).d0 || '…'} – ${audOf(D).d1 || '…'})` : L('période non déclarée', 'period not declared'), fmt(R.dates.reduce((s, q) => s + q.n, 0), 0), R.dates.length ? L('signalées', 'flagged') : '–'],
      [L('Données manquantes (plus de 5 %)', 'Missing data (over 5%)'), hiMiss.length ? hiMiss.slice(0, 8).map(m => `${esc(m.c)} (${aPc(m.p)})`).join(', ') + (hiMiss.length > 8 ? '…' : '') : L('aucune variable', 'no variable'), '–', hiMiss.length ? L('non imputées', 'not imputed') : '–']];
    const r1 = L(`Le fichier comptait ${fmt(R.n0, 0)} observations${R.dropped ? `, dont ${R.dropped > 1 ? `${fmt(R.dropped, 0)} doublons exclus` : 'un doublon exclu'} ; ${fmt(R.n, 0)} observations ont été analysées` : ''}.`, `The file contained ${fmt(R.n0, 0)} observations${R.dropped ? `, of which ${R.dropped > 1 ? `${fmt(R.dropped, 0)} duplicates were` : 'one duplicate was'} excluded; ${fmt(R.n, 0)} observations were analysed` : ''}.`);
    const r2 = [recN ? L(`${recN > 1 ? `${fmt(recN, 0)} codes de non-réponse ont été recodés` : 'Un code de non-réponse a été recodé'} en manquants (${rec.map(([k, q]) => `${nm(k)} : ${q.codes.join(', ')}`).join(sc)}).`, `${recN > 1 ? `${fmt(recN, 0)} non-response codes were` : 'One non-response code was'} recoded as missing (${rec.map(([k, q]) => `${nm(k)}: ${q.codes.join(', ')}`).join(sc)}).`) : '',
      R.extremes.length ? L(`Des valeurs extrêmes ont été signalées pour ${R.extremes.map(q => `${aQ(esc(q.c))} (${fmt(q.n, 0)})`).join(', ')} ; elles ont été gardées.`, `Extreme values were flagged for ${R.extremes.map(q => `${aQ(esc(q.c))} (${fmt(q.n, 0)})`).join(', ')}; they were kept.`) : ''].filter(Boolean);
    const prud = [R.dup && R.dup.n ? L(`${R.dup.n > 1 ? `${fmt(R.dup.n, 0)} lignes en double` : 'Une ligne en double'} sur ${aQ(esc(R.id))} ${R.dup.n > 1 ? 'n\'ont pas été exclues' : 'n\'a pas été exclue'} : vérifier la base.`, `${R.dup.n > 1 ? `${fmt(R.dup.n, 0)} duplicate rows` : 'One duplicate row'} on ${aQ(esc(R.id))} ${R.dup.n > 1 ? 'were' : 'was'} not excluded: check the data.`) : '',
      R.codes.some(q => !q.recoded) ? L(`Codes de non-réponse probables non recodés : ${R.codes.filter(q => !q.recoded).map(q => `${aQ(esc(q.c))} (${q.codes.join(', ')})`).join(', ')} ; ils faussent moyennes et tests tant qu'ils restent des valeurs.`, `Probable non-response codes not recoded: ${R.codes.filter(q => !q.recoded).map(q => `${aQ(esc(q.c))} (${q.codes.join(', ')})`).join(', ')}; they bias means and tests while they remain values.`) : '',
      R.bounds.some(q => q.n) || R.rules.some(q => q.n) || R.dates.length ? L('Des valeurs impossibles, incohérentes ou hors période restent dans la base : les corriger à la source (liste exportable depuis le panneau de contrôle).', 'Impossible, inconsistent or out-of-period values remain in the data: correct them at the source (list exportable from the control panel).') : ''].filter(Boolean);
    const fid = (o.pre || 'au') + '_flow', fig = fl ? { id: fid, caption: L('Diagramme de flux des observations (STROBE, point 13)', 'Flow diagram of observations (STROBE, item 13)'), html: auditFlowSVG(fid, fl.steps, fl.excl), make: () => { } } : null;
    return [acadPoint({ id: (o.pre || 'au') + ':audit', titre: L('Contrôle de la qualité des données et flux des observations', 'Data quality control and flow of observations'), level: 3, resultats: [r1].concat(r2), prudence: prud, def: 'both',
      table: { caption: L('Contrôle de la qualité des données', 'Data quality control'), head: [L('Contrôle', 'Check'), L('Variables concernées', 'Variables concerned'), L('Lignes', 'Rows'), L('Suite donnée', 'Action')], rows, note: L('EIQ : écart interquartile ; valeurs extrêmes : au-delà de Q1 − 3 EIQ ou de Q3 + 3 EIQ (barrières extérieures de Tukey, quartiles de type 7). Les identifiants concernés ne figurent pas dans le rapport.', 'IQR: interquartile range; extreme values: beyond Q1 − 3 IQR or Q3 + 3 IQR (Tukey\'s outer fences, type 7 quartiles). The identifiers concerned are not shown in the report.') }, fig })]; };
  const methods = () => { const R = auditRun(D), S = audOf(D), parts = [R.id ? L(`doublons sur l'identifiant ${aQ(esc(R.id))}${R.dropped ? ` (${fmt(R.dropped, 0)} exclus, la première ligne étant gardée)` : ''}`, `duplicates on the identifier ${aQ(esc(R.id))}${R.dropped ? ` (${fmt(R.dropped, 0)} excluded, the first row being kept)` : ''}`) : '',
      L('codes de non-réponse dans les variables numériques (codes isolés au-dessus des autres valeurs, ou déclarés par l\'auteur)', 'non-response codes in numeric variables (codes isolated above the other values, or declared by the author)') + (Object.keys(R.recoded).length ? L(', recodés en manquants avec l\'accord de l\'auteur', ', recoded as missing with the author\'s agreement') : ''),
      R.bounds.length ? L(`valeurs hors des bornes ${R.bounds.some(q => q.src === 'kobo') ? 'du formulaire Kobo ou ' : ''}déclarées par l'auteur`, `values outside the bounds ${R.bounds.some(q => q.src === 'kobo') ? 'of the Kobo form or ' : ''}declared by the author`) : '',
      R.rules.length ? L('incohérences entre variables', 'inconsistencies between variables') : '', (S.d0 || S.d1) ? L('dates hors de la période d\'étude', 'dates outside the study period') : '',
      L('valeurs extrêmes au-delà des barrières extérieures de Tukey (quartiles ± 3 écarts interquartiles, quartiles de type 7 ; Tukey, 1977), signalées sans être supprimées', 'extreme values beyond Tukey\'s outer fences (quartiles ± 3 interquartile ranges, type 7 quartiles; Tukey, 1977), flagged but not removed'), L('taux de données manquantes par variable', 'missing data rate per variable')].filter(Boolean);
    return [L(`Avant l'analyse, la qualité des données a été contrôlée : ${parts.join(' ; ')}. Le flux des observations, du fichier initial aux analyses, est présenté selon la recommandation STROBE (point 13 ; von Elm et al., 2007).`, `Before analysis, data quality was checked: ${parts.join('; ')}. The flow of observations, from the initial file to the analyses, is shown following the STROBE recommendation (item 13; von Elm et al., 2007).`)]; };
  return { points: acadLazy(points), methods, refs: ['tukey77', 'strobe'] }; }
