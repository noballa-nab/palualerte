/* ===================== Carnet de décisions analytiques (avenant 1, § 3.2) =====================
   Journal tenu automatiquement, par fichier, dans le navigateur (ACAD.carnet) : fichier ouvert ou rouvert (nom, lignes, empreinte SHA-256),
   contrôle des données, types, ordres et libellés, variable dépendante, tests retenus (une ligne par variable) et pourquoi, sélection du modèle,
   réglages du rapport. Uniquement des noms de variables et des nombres : jamais d'identifiant ni de valeur individuelle. Heures en temps
   universel (UTC). Chaque entrée est rédigée en français et en anglais au moment où elle est notée. Rien n'est envoyé au serveur. */
// début des fonctions testées du carnet
const CARNET_MAX = 800;
const carnetAll = () => (ACAD.carnet = ACAD.carnet && typeof ACAD.carnet === 'object' ? ACAD.carnet : {});
const carnetOf = file => { const k = String(file || '').trim(); if (!k) return null; return (carnetAll()[k] = carnetAll()[k] || { entries: [] }); };
// Texte d'une entrée dans les deux langues : fn() est évaluée une fois en français, une fois en anglais
function carnetBoth(fn) { const keep = LANG, out = {}; try { LANG = 'fr'; out.fr = fn(); LANG = 'en'; out.en = fn(); } finally { LANG = keep; } return out; }
const carnetPl = (n, s, p) => `${fmt(n, 0)} ${n > 1 ? p : s}`, carnetSep = () => LANG === 'fr' ? ' : ' : ': ';
// Date et heure en temps universel (UTC)
const carnetStamp = (d = new Date()) => d.toISOString().slice(0, 19).replace('T', ' ');
// Nom de variable uniforme : une option de question à choix multiple s'écrit toujours « question : option »
function carnetName(s) { const t = String(s === undefined || s === null ? '' : s).trim(), m = t.match(/^(.+?)\s*(?:\/|\s:\s|:\s)\s*([^\/:]+)$/); return m ? `${m[1].trim()}${carnetSep()}${m[2].trim()}` : t; }
// Ajoute une entrée (k : catégorie ; fn : texte ; extra : champs gardés avec l'entrée) ; une entrée identique à la précédente de même catégorie n'est pas répétée
function carnetAdd(file, k, fn, extra) { const C = carnetOf(file); if (!C) return; let txt; try { txt = carnetBoth(fn); } catch (e) { return; } if (!txt.fr) return;
  const last = C.entries[C.entries.length - 1]; if (last && last.k === k && last.fr === txt.fr && !(extra && extra.always)) return;
  const e = Object.assign({ t: carnetStamp(), k, utc: true }, txt); if (extra && extra.sha) e.sha = extra.sha; C.entries.push(e);
  if (C.entries.length > CARNET_MAX) C.entries.splice(0, C.entries.length - CARNET_MAX); if (typeof acadSave === 'function') acadSave(); }
// Fichier ouvert, ou rouvert avec le même contenu (même empreinte que la dernière ouverture notée)
function carnetOpenSha(name, n, ncol, sha) { const C = carnetOf(name); if (!C) return; const prev = [...C.entries].reverse().find(e => e.k === 'open' && e.sha), same = !!(prev && sha && prev.sha === sha);
  carnetAdd(name, 'open', () => same ? L(`Fichier rouvert (même empreinte) : ${name}`, `File reopened (same fingerprint): ${name}`) : L(`Fichier ouvert : ${name} (${carnetPl(n, 'ligne', 'lignes')}, ${carnetPl(ncol, 'colonne', 'colonnes')} ; SHA-256 ${sha || 'non calculée'})`, `File opened: ${name} (${carnetPl(n, 'row', 'rows')}, ${carnetPl(ncol, 'column', 'columns')}; SHA-256 ${sha || 'not computed'})`), { sha, always: true }); }
// Contrôle des données, noté même sans changement
function carnetAuditText(R) { if (!R) return L('Contrôle consulté : aucun recodage ni exclusion', 'Check consulted: no recoding or exclusion');
  const rec = Object.entries(R.recoded || {}), parts = rec.map(([k, q]) => `${carnetName(q.name || k)} (${q.codes.join(', ')}${carnetSep()}${carnetPl(q.n, L('valeur', 'value'), L('valeurs', 'values'))})`);
  if (!rec.length && !R.dropped) return L(`Contrôle consulté : aucun recodage ni exclusion${R.nIssues ? ` (${carnetPl(R.nIssues, 'point signalé', 'points signalés')})` : ''}`, `Check consulted: no recoding or exclusion${R.nIssues ? ` (${carnetPl(R.nIssues, 'item flagged', 'items flagged')})` : ''}`);
  return L(`Contrôle appliqué : ${[rec.length ? `codes recodés en manquants : ${parts.join(', ')}` : '', R.dropped ? `doublons exclus : ${carnetPl(R.dropped, 'ligne', 'lignes')}` : ''].filter(Boolean).join(' ; ')}`, `Check applied: ${[rec.length ? `codes recoded as missing: ${parts.join(', ')}` : '', R.dropped ? `duplicates excluded: ${carnetPl(R.dropped, 'row', 'rows')}` : ''].filter(Boolean).join('; ')}`); }
// Modèle : effectif, paramètres et raison exacte d'un modèle réduit
// st : { cur, full, reduced, need, dropped: [noms], forced, hc3, prMain } avec n, terms (longueur), epv
function carnetModelText(st) { const M = st.cur, fu = st.full, red = st.reduced, np = x => Array.isArray(x.terms) ? x.terms.length : x.terms;
  const base = L(`Modèle : ${carnetPl(M.n, 'observation complète', 'observations complètes')}, ${carnetPl(np(M), 'paramètre', 'paramètres')}`, `Model: ${carnetPl(M.n, 'complete observation', 'complete observations')}, ${carnetPl(np(M), 'parameter', 'parameters')}`);
  const why = !st.need ? '' : red && M === red ? L(` ; modèle complet : ${bF(fu.epv, 1)} événements par paramètre (< 10) ; modèle réduit aux variables associées à p < 0,20${st.forced ? ' et aux variables gardées au titre des hypothèses' : ''} : ${carnetPl(np(red), 'paramètre', 'paramètres')}, ${bF(red.epv, 1)} événements par paramètre${st.dropped && st.dropped.length ? ` ; variables écartées : ${st.dropped.map(carnetName).join(', ')}` : ''}`,
      `; full model: ${bF(fu.epv, 1)} events per parameter (< 10); model reduced to variables associated at p < 0.20${st.forced ? ' and variables kept for the hypotheses' : ''}: ${carnetPl(np(red), 'parameter', 'parameters')}, ${bF(red.epv, 1)} events per parameter${st.dropped && st.dropped.length ? `; variables removed: ${st.dropped.map(carnetName).join(', ')}` : ''}`)
    : L(` ; modèle complet gardé malgré ${bF(fu.epv, 1)} événements par paramètre (< 10)`, `; full model kept despite ${bF(fu.epv, 1)} events per parameter (< 10)`);
  return base + why + (st.hc3 ? L(' ; erreurs types robustes HC3', '; HC3 robust standard errors') : '') + (st.prMain ? L(' ; rapports de prévalence comme modèle principal', '; prevalence ratios as the main model') : ''); }
// Analyse produite : entrées { k, fn } ; si leurs textes sont identiques à la dernière analyse notée, une seule ligne « Analyse relancée, réglages inchangés »
function carnetAnalysis(file, list) { const C = carnetOf(file); if (!C) return; const texts = list.map(x => carnetBoth(x.fn)), sig = JSON.stringify(texts.map(x => x.fr));
  if (C.sig === sig) { carnetAdd(file, 'plan', () => L('Analyse relancée, réglages inchangés', 'Analysis run again, settings unchanged'), { always: true }); return; }
  list.forEach((x, i) => carnetAdd(file, x.k, () => LANG === 'fr' ? texts[i].fr : texts[i].en, { always: true })); C.sig = sig; if (typeof acadSave === 'function') acadSave(); }
const CARNET_CAT = () => ({ open: L('Fichier', 'File'), type: L('Type de variable', 'Variable type'), audit: L('Contrôle des données', 'Data check'), plan: L('Plan d\'analyse', 'Analysis plan'), test: L('Test retenu', 'Test chosen'), model: L('Modèle', 'Model'), label: L('Libellés et ordre', 'Labels and order'), report: L('Réglage du rapport', 'Report setting'), index: L('Indice composite', 'Composite index') });
const carnetTime = e => e.utc ? e.t : `${e.t} ${L('(heure locale)', '(local time)')}`;
function carnetText(file) { const C = carnetOf(file), K = CARNET_CAT(), fr = LANG === 'fr';
  return [L('Carnet de décisions analytiques', 'Analytical decision log') + carnetSep() + file, `PaluAlerte ${CONFIG.version}`, L('Heures en temps universel coordonné (UTC).', 'Times in Coordinated Universal Time (UTC).'), '', ...(C ? C.entries.map(e => `${carnetTime(e)}\t${K[e.k] || e.k}\t${fr ? e.fr : e.en}`) : [])].join('\r\n') + '\r\n'; }
// fin des fonctions testées du carnet

// Fichier ouvert : empreinte SHA-256 du contenu (calculée sans envoi)
function carnetOpen(name, text, n, ncol) { const go = sha => carnetOpenSha(name, n, ncol, sha); try { if (typeof sha256 === 'function') sha256(String(text || '')).then(go, () => go('')); else go(''); } catch (e) { go(''); } }
// Variable désignée par sa clé dans un réglage du rapport : nom lisible et uniforme
const carnetVarOf = (rep, k) => { const c = ((rep && rep.acadVars) || []).find(x => norm(x.key) === k || x.key === k); return carnetName(c ? c.name : k); };
// Analyse libre : contrôle des données, plan, tests retenus (une ligne par variable), modèle
function carnetSurvey(file, o) { const { Y, Xs, ev, yType, biv, mdl, svy, D } = o, q = s => `« ${s} »`, qe = s => `"${s}"`, list = [];
  list.push({ k: 'audit', fn: () => carnetAuditText(D && typeof auditRun === 'function' ? (() => { const R = auditRun(D); Object.entries(R.recoded || {}).forEach(([k, v]) => { v.name = (D.cols.find(c => c.key === k) || { name: k }).name; }); return R; })() : null) });
  list.push({ k: 'plan', fn: () => L(`Variable dépendante ${q(carnetName(Y.name))}${yType === 'bin' && ev ? ` (événement : ${q(ev)})` : ''} ; variables explicatives : ${Xs.length ? Xs.map(c => carnetName(c.name)).join(', ') : 'aucune'}${svy ? ` ; plan de sondage : ${svy}` : ''}`, `Outcome ${qe(carnetName(Y.name))}${yType === 'bin' && ev ? ` (event: ${qe(ev)})` : ''}; explanatory variables: ${Xs.length ? Xs.map(c => carnetName(c.name)).join(', ') : 'none'}${svy ? `; survey design: ${svy}` : ''}`) });
  if (biv && biv.stats && typeof bWhy === 'function') biv.stats.res.filter(r => r.test && r.test.name && r.test.name !== 'none').forEach(r => list.push({ k: 'test', fn: () => `${carnetName(r.c.name)}${carnetSep()}${stripTags(bWhy(r) || r.test.name)}` }));
  if (mdl && mdl.state) { const st = mdl.state(); if (!st.cur.empty) list.push({ k: 'model', fn: () => carnetModelText({ cur: st.cur, full: st.full, reduced: st.reduced, need: st.need, dropped: (st.dropped || []).map(c => c.name), forced: Object.values(ACAD.force || {}).some(Boolean), hc3: !!(st.cur.hc3 && (!ACAD.mdl || ACAD.mdl.hc3 !== false)), prMain: st.prMain }) }); }
  carnetAnalysis(file, list); }
// Projet guidé : contrôle des données et méthode de chaque hypothèse (une ligne par hypothèse)
function carnetProjet(file, R, D) { if (!R || !R.hyp) return; const list = [{ k: 'audit', fn: () => carnetAuditText(D && typeof auditRun === 'function' ? auditRun(D) : null) }];
  R.hyp.forEach(r => list.push({ k: 'test', fn: () => `${r.h.id}${carnetSep()}${r.err ? L('non testée', 'not tested') : stripTags(String(r.model || ''))}${Number.isFinite(r.n) ? ` (n = ${r.n})` : ''}` })); carnetAnalysis(file, list); }
// Annexe du rapport : tableau du carnet (recalculé à chaque affichage) ; pas de numéro de partie (role « annex »)
function carnetRows(file) { const C = carnetOf(file), K = CARNET_CAT(), fr = LANG === 'fr'; return C ? C.entries.map(e => [esc(carnetTime(e)), esc(K[e.k] || e.k), esc(fr ? e.fr : e.en)]) : []; }
function carnetSection(file) { if (!carnetOf(file)) return null;
  return { title: L('Annexe : carnet de décisions analytiques', 'Appendix: analytical decision log'), role: 'annex', _k: 'carnet', blocks: [], _src: [{ bf: () => { const rows = carnetRows(file); return rows.length ? [{ p: L('Journal tenu automatiquement pendant l\'analyse ; heures en temps universel coordonné (UTC). Il ne contient que des noms de variables et des nombres.', 'Log kept automatically during the analysis; times in Coordinated Universal Time (UTC). It contains only variable names and numbers.') },
    { table: { caption: L('Carnet de décisions analytiques', 'Analytical decision log'), head: [L('Date et heure (UTC)', 'Date and time (UTC)'), L('Catégorie', 'Category'), L('Décision', 'Decision')], rows } }] : [{ p: L('Aucune décision notée.', 'No decision recorded.') }]; } }] }; }
// Place une annexe après les Références et la Traçabilité (avant la grille de rédaction et la citation) ; rapport non académique : à la fin
// (dans le rapport académique, l'annexe n'a pas de numéro et ne décale pas celui des parties suivantes)
function carnetPlace(rep, annex) { if (!rep || !annex) return rep; if (!rep.academic) { rep.sections.push(annex); return rep; } const S = rep.sections, it = S.findIndex(s => /^(Traçabilité|Traceability)/.test(stripTags(s.title))), ir = S.findIndex(s => /^(Références|References)/.test(stripTags(s.title)));
  const at = it >= 0 ? it + 1 : ir >= 0 ? ir + 1 : S.length; S.splice(at, 0, annex); return rep; }
// Petit panneau : nombre d'entrées, téléchargement, remise à zéro
function carnetPanelHTML(file, pre) { const C = carnetOf(file); if (!C) return ''; const n = C.entries.length;
  return `<div class="row carnetBox" data-pre="${pre}" style="margin:6px 0"><b>${L('Carnet de décisions', 'Decision log')}</b><span class="cap">${n > 1 ? L(`${fmt(n, 0)} entrées`, `${fmt(n, 0)} entries`) : n ? L('1 entrée', '1 entry') : L('vide', 'empty')}</span>
    <button class="b carnetTxt">${L('Télécharger (.txt)', 'Download (.txt)')}</button><button class="b carnetClr">${L('Vider le carnet', 'Clear the log')}</button></div>`; }
function carnetBind(host, file, after) { const b = host && host.querySelector('.carnetBox'); if (!b) return;
  b.querySelector('.carnetTxt').onclick = () => saveBlob(`carnet_decisions_${fileSlug(file)}.txt`, new Blob(['\ufeff' + carnetText(file)], { type: 'text/plain;charset=utf-8' }));
  b.querySelector('.carnetClr').onclick = () => { if (!confirm(L('Vider le carnet de ce fichier ?', 'Clear the log of this file?'))) return; carnetAll()[file] = { entries: [] }; acadSave(); after(); }; }
