/* ===================== Carnet de décisions analytiques (avenant 1, § 3.2) =====================
   Journal tenu automatiquement, par fichier, dans le navigateur (ACAD.carnet) : fichier ouvert (nom, lignes, empreinte SHA-256),
   contrôle des données (recodages, exclusions, bornes, règles, période), types, ordres et libellés, variable dépendante, tests retenus
   et pourquoi, sélection du modèle, réglages du rapport. Uniquement des noms de variables et des nombres : jamais d'identifiant ni de valeur
   individuelle. Chaque entrée est rédigée en français et en anglais au moment où elle est notée. Rien n'est envoyé au serveur. */
const CARNET_MAX = 500;
const carnetAll = () => (ACAD.carnet = ACAD.carnet && typeof ACAD.carnet === 'object' ? ACAD.carnet : {});
const carnetOf = file => { const k = String(file || '').trim(); if (!k) return null; return (carnetAll()[k] = carnetAll()[k] || { entries: [] }); };
// Texte d'une entrée dans les deux langues : fn() est évaluée une fois en français, une fois en anglais
function carnetBoth(fn) { const keep = LANG, out = {}; try { LANG = 'fr'; out.fr = fn(); LANG = 'en'; out.en = fn(); } finally { LANG = keep; } return out; }
const carnetPl = (n, s, p) => `${fmt(n, 0)} ${n > 1 ? p : s}`, carnetSep = () => LANG === 'fr' ? ' : ' : ': ';
const carnetStamp = () => { const d = new Date(), p = n => String(n).padStart(2, '0'); return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`; };
// Ajoute une entrée (k : catégorie ; fn : texte) ; une entrée identique à la précédente de même catégorie n'est pas répétée
function carnetAdd(file, k, fn) { const C = carnetOf(file); if (!C) return; let txt; try { txt = carnetBoth(fn); } catch (e) { return; } if (!txt.fr) return;
  const last = C.entries[C.entries.length - 1]; if (last && last.k === k && last.fr === txt.fr) return;
  C.entries.push(Object.assign({ t: carnetStamp(), k }, txt)); if (C.entries.length > CARNET_MAX) C.entries.splice(0, C.entries.length - CARNET_MAX); if (typeof acadSave === 'function') acadSave(); }
const CARNET_CAT = () => ({ open: L('Fichier', 'File'), type: L('Type de variable', 'Variable type'), audit: L('Contrôle des données', 'Data check'), plan: L('Plan d\'analyse', 'Analysis plan'), test: L('Tests retenus', 'Tests chosen'), model: L('Modèle', 'Model'), label: L('Libellés et ordre', 'Labels and order'), report: L('Réglage du rapport', 'Report setting'), index: L('Indice composite', 'Composite index') });
// Fichier ouvert : nom, lignes, colonnes, empreinte SHA-256 du contenu (calculée sans envoi)
function carnetOpen(name, text, n, ncol) { const add = sha => carnetAdd(name, 'open', () => L(`Fichier ouvert : ${name} (${fmt(n, 0)} lignes, ${fmt(ncol, 0)} colonnes ; SHA-256 ${sha})`, `File opened: ${name} (${fmt(n, 0)} rows, ${fmt(ncol, 0)} columns; SHA-256 ${sha})`));
  try { if (typeof sha256 === 'function') sha256(String(text || '')).then(add, () => add(L('non calculée', 'not computed'))); else add(L('non calculée', 'not computed')); } catch (e) { add(L('non calculée', 'not computed')); } }
// Plan, tests retenus et modèle au moment où le rapport est produit (analyse libre)
function carnetSurvey(file, o) { const { Y, Xs, ev, yType, biv, mdl, svy } = o, q = s => `« ${s} »`, qe = s => `"${s}"`;
  carnetAdd(file, 'plan', () => L(`Variable dépendante ${q(Y.name)}${yType === 'bin' && ev ? ` (événement : ${q(ev)})` : ''} ; variables explicatives : ${Xs.length ? Xs.map(c => c.name).join(', ') : 'aucune'}${svy ? ` ; plan de sondage : ${svy}` : ''}`, `Outcome ${qe(Y.name)}${yType === 'bin' && ev ? ` (event: ${qe(ev)})` : ''}; explanatory variables: ${Xs.length ? Xs.map(c => c.name).join(', ') : 'none'}${svy ? `; survey design: ${svy}` : ''}`));
  if (biv && biv.stats && typeof bWhy === 'function') carnetAdd(file, 'test', () => biv.stats.res.filter(r => r.test && r.test.name && r.test.name !== 'none').map(r => `${acadLab(r.c)}${carnetSep()}${stripTags(bWhy(r) || r.test.name)}`).join(' | ') || L('aucun test', 'no test'));
  if (mdl && mdl.state) { const st = mdl.state(), M = st.cur; if (!M.empty) carnetAdd(file, 'model', () => L(`Modèle : ${carnetPl(M.n, 'observation complète', 'observations complètes')}, ${carnetPl(M.terms.length, 'paramètre', 'paramètres')}${st.need ? (st.cur === st.reduced ? ` ; modèle réduit (moins de 10 événements par paramètre), variables écartées : ${st.dropped.map(c => c.name).join(', ')}` : ' ; modèle complet gardé malgré moins de 10 événements par paramètre') : ''}${M.hc3 && ACAD.mdl && ACAD.mdl.hc3 !== false ? ' ; erreurs types robustes HC3' : ''}${st.prMain ? ' ; rapports de prévalence comme modèle principal' : ''}`,
    `Model: ${carnetPl(M.n, 'complete observation', 'complete observations')}, ${carnetPl(M.terms.length, 'parameter', 'parameters')}${st.need ? (st.cur === st.reduced ? `; reduced model (fewer than 10 events per parameter), variables removed: ${st.dropped.map(c => c.name).join(', ')}` : '; full model kept despite fewer than 10 events per parameter') : ''}${M.hc3 && ACAD.mdl && ACAD.mdl.hc3 !== false ? '; HC3 robust standard errors' : ''}${st.prMain ? '; prevalence ratios as the main model' : ''}`)); } }
// Projet guidé : méthode retenue pour chaque hypothèse
function carnetProjet(file, R) { if (!R || !R.hyp) return; carnetAdd(file, 'test', () => R.hyp.map(r => `${r.h.id}${carnetSep()}${r.err ? L('non testée', 'not tested') : stripTags(String(r.model || ''))}${Number.isFinite(r.n) ? ` (n = ${r.n})` : ''}`).join(' | ')); }
// Annexe du rapport : tableau du carnet (recalculé à chaque affichage)
function carnetRows(file) { const C = carnetOf(file), K = CARNET_CAT(), fr = LANG === 'fr'; return C ? C.entries.map(e => [esc(e.t), esc(K[e.k] || e.k), esc(fr ? e.fr : e.en)]) : []; }
function carnetSection(file) { if (!carnetOf(file)) return null;
  return { title: L('Annexe : carnet de décisions analytiques', 'Appendix: analytical decision log'), role: 'annex', blocks: [], _src: [{ bf: () => { const rows = carnetRows(file); return rows.length ? [{ p: L('Journal tenu automatiquement pendant l\'analyse (date et heure de l\'ordinateur). Il ne contient que des noms de variables et des nombres.', 'Log kept automatically during the analysis (computer date and time). It contains only variable names and numbers.') },
    { table: { caption: L('Carnet de décisions analytiques', 'Analytical decision log'), head: [L('Date et heure', 'Date and time'), L('Catégorie', 'Category'), L('Décision', 'Decision')], rows } }] : [{ p: L('Aucune décision notée.', 'No decision recorded.') }]; } }] }; }
function carnetText(file) { const C = carnetOf(file), K = CARNET_CAT(), fr = LANG === 'fr';
  return [L('Carnet de décisions analytiques', 'Analytical decision log') + carnetSep() + file, `PaluAlerte ${CONFIG.version}`, '', ...(C ? C.entries.map(e => `${e.t}\t${K[e.k] || e.k}\t${fr ? e.fr : e.en}`) : [])].join('\r\n') + '\r\n'; }
// Petit panneau : nombre d'entrées, téléchargement, remise à zéro
function carnetPanelHTML(file, pre) { const C = carnetOf(file); if (!C) return ''; const n = C.entries.length;
  return `<div class="row carnetBox" data-pre="${pre}" style="margin:6px 0"><b>${L('Carnet de décisions', 'Decision log')}</b><span class="cap">${n > 1 ? L(`${fmt(n, 0)} entrées`, `${fmt(n, 0)} entries`) : n ? L('1 entrée', '1 entry') : L('vide', 'empty')}</span>
    <button class="b carnetTxt">${L('Télécharger (.txt)', 'Download (.txt)')}</button><button class="b carnetClr">${L('Vider le carnet', 'Clear the log')}</button></div>`; }
function carnetBind(host, file, after) { const b = host && host.querySelector('.carnetBox'); if (!b) return;
  b.querySelector('.carnetTxt').onclick = () => saveBlob(`carnet_decisions_${fileSlug(file)}.txt`, new Blob(['\ufeff' + carnetText(file)], { type: 'text/plain;charset=utf-8' }));
  b.querySelector('.carnetClr').onclick = () => { if (!confirm(L('Vider le carnet de ce fichier ?', 'Clear the log of this file?'))) return; carnetAll()[file] = { entries: [] }; acadSave(); after(); }; }
