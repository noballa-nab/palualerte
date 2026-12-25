/* ---------- PaluAlerte 4.4, étape C3e : plan d'analyse, résultats pour le résumé, relecture avant dépôt ----------
   1) Plan d'analyse exporté en Word depuis le projet guidé, avant l'analyse des données, daté et signé de la version de PaluAlerte.
   2) Paragraphe « Résultats pour le résumé » (120 mots au plus), formé de phrases des Résultats : les chiffres sont ceux des tableaux.
   3) Renvois « (Tableau n) » et « (Figure n) » ajoutés à la fin du paragraphe de chaque point, avec la numérotation finale.
   4) Relecture avant dépôt : renvois, numérotation, chiffres des phrases et des tableaux, références, champs à compléter,
      analyses attendues absentes ; rapport de contrôle exportable (Word, PDF). */

const dpDate = iso => (iso ? new Date(iso + 'T12:00:00') : new Date()).toLocaleDateString(LANG === 'fr' ? 'fr-FR' : 'en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
const dpWords = s => (stripTags(String(s || '')).match(/\S+/g) || []).filter(w => /[\wÀ-ÿ]/.test(w)).length;
// Phrases d'un paragraphe (la virgule décimale française et le point décimal anglais ne coupent pas)
const dpSentences = s => stripTags(String(s || '')).replace(/\s+/g, ' ').trim().split(/(?<=[.!?])\s+(?=[A-ZÀ-Ý«"(])/).map(x => x.trim()).filter(Boolean);
// Nombres décimaux d'un texte, normalisés (1 234,5 → 1234.5 ; 0.03 → 0.03 ; le signe moins typographique est gardé)
const dpNums = s => (stripTags(String(s || '')).replace(/[\u00a0\u202f]/g, ' ').match(/[−-]?\d{1,3}(?: \d{3})*(?:[.,]\d+)|[−-]?\d+[.,]\d+/g) || []).map(x => x.replace(/ /g, '').replace('−', '-').replace(',', '.'))
  .filter(x => !/^\d+\.\d+\.\d+$/.test(x)).map(x => String(parseFloat(x)));

/* ===== 1) Plan d'analyse (projet guidé) ===== */
// Copie du plan au moment de son export (date, version, projet, données déjà chargées ou non), gardée dans le projet :
// le paquet ZIP refait ensuite le même plan, avec sa date d'origine, et non un plan daté du jour
function depotPlanSnap(meta, data) { const m = Object.assign({}, meta || {}); delete m.plan;
  return { date: new Date().toISOString().slice(0, 10), ver: CONFIG.version, meta: JSON.parse(JSON.stringify(m)), data: data ? { name: data.name, n: data.n } : null }; }
const depotPlanOf = s => depotPlanRep(s.meta, s.data, s);
const DP_OBJ = () => ({ decrire: L('Effectifs et pourcentages avec IC 95 % (méthode de Wilson) ; moyenne et écart-type, ou médiane et intervalle interquartile selon la distribution ; carte si les données sont par zone.', 'Counts and percentages with 95% CI (Wilson method); mean and standard deviation, or median and interquartile range depending on the distribution; map if data are by area.'),
  comparer: L('Comparaison des groupes : khi-deux de Pearson ou test exact de Fisher pour les variables qualitatives ; t de Welch ou Mann-Whitney, ANOVA de Welch ou Kruskal-Wallis pour les variables quantitatives, choisis selon la nature et la distribution des variables.', 'Group comparison: Pearson chi-square or Fisher exact test for categorical variables; Welch t or Mann-Whitney, Welch ANOVA or Kruskal-Wallis for quantitative variables, chosen according to the type and distribution of the variables.'),
  associer: L('Analyse bivariée, puis modèle multivarié choisi selon la variable dépendante (régression logistique, de Poisson ou binomiale négative) ; effets ajustés avec IC 95 %.', 'Bivariate analysis, then a multivariable model chosen according to the outcome (logistic, Poisson or negative binomial regression); adjusted effects with 95% CI.'),
  evolution: L('Tendance (test de Mann-Kendall, pente de Sen) et saisonnalité ; série temporelle interrompue si une intervention est datée ; autocorrélation des résidus (Ljung-Box).', 'Trend (Mann-Kendall test, Sen slope) and seasonality; interrupted time series if an intervention is dated; residual autocorrelation (Ljung-Box).') });
const dpObjKind = o => { const t = norm(o); return /compar/.test(t) ? 'comparer' : /associ|relation|lien|facteur|influence|effet|determin/.test(t) ? 'associer' : /evolu|tendance|temps|annee|mois|saiso|trend/.test(t) ? 'evolution' : 'decrire'; };
function depotPlanRep(M, data, fix) { M = M || {}; const fr = LANG === 'fr', E = typeof ETUDES === 'function' ? ETUDES() : {}, F = typeof getFrame === 'function' ? getFrame() : {};
  const e = (F.etude && E[F.etude]) ? F.etude : (typeof etudeGuess === 'function' ? etudeGuess(M.type_etude) : ''), grid = e ? E[e].grid : '', GF = { STARD: 'STARD 2015', CONSORT: 'CONSORT 2025' };
  const NAT = typeof NATURES === 'function' ? NATURES() : {}, v = x => x ? esc(x) : acadTodo(L('à compléter', 'to be completed'));
  const st = [L(`Plan établi le ${dpDate(fix && fix.date)} avec PaluAlerte ${(fix && fix.ver) || CONFIG.version}.`, `Plan drawn up on ${dpDate(fix && fix.date)} with PaluAlerte ${(fix && fix.ver) || CONFIG.version}.`),
    data ? L(`Données déjà chargées dans PaluAlerte au moment de l'export : fichier « ${esc(data.name)} » (${fmt(data.n, 0)} lignes). Ce plan n'a donc pas été établi avant tout accès aux données dans l'outil ; le signaler dans le rapport.`, `Data already loaded in PaluAlerte at the time of export: file "${esc(data.name)}" (${fmt(data.n, 0)} rows). This plan was therefore not drawn up before any access to the data in the tool; report this.`)
      : L('Aucune donnée n\'était chargée dans PaluAlerte au moment de l\'export : plan établi avant l\'analyse des données.', 'No data were loaded in PaluAlerte at the time of export: plan drawn up before data analysis.'),
    L('Toute modification ultérieure (variable, test, modèle, sous-groupe) est un écart au plan : la signaler et la justifier dans le rapport.', 'Any later change (variable, test, model, subgroup) is a deviation from the plan: report and justify it.')];
  const obj = (M.objectifs || []).map(o => [esc(o), DP_OBJ()[dpObjKind(o)]]);
  const hyp = (M.hypotheses || []).map(h => [esc(h.id || ''), esc(h.texte || ''), L('Test d\'association adapté au type des deux variables, puis effet ajusté dans le modèle ; hypothèse retenue si p < 0,05 (bilatéral) et effet dans le sens attendu. Variables à relier aux colonnes du fichier à l\'étape 4.', 'Association test suited to the type of both variables, then adjusted effect in the model; hypothesis supported if p < 0.05 (two-sided) and effect in the expected direction. Variables to be linked to file columns at step 4.')]);
  const exp = e && typeof etudeExpected === 'function' ? etudeExpected(e).map(([lab, , lv]) => lab + ({ ta: L(' (attendue en thèse et en article)', ' (expected in a doctoral thesis and an article)'), opt: L(' (selon les données)', ' (depending on the data)'), na: L(' (non disponible dans cette version : à réaliser avec un autre logiciel)', ' (not available in this version: to be done with other software)') }[lv] || '')) : [];
  const rules = [L('Seuil de signification : 5 %, tests bilatéraux ; intervalles de confiance à 95 %.', 'Significance level: 5%, two-sided tests; 95% confidence intervals.'),
    L('Données manquantes : décrites pour chaque variable, non imputées ; modèle sur les cas complets.', 'Missing data: described for each variable, not imputed; model on complete cases.'),
    L('Comparaisons multiples : valeurs p ajustées par la méthode de Holm en article et en thèse.', 'Multiple comparisons: p-values adjusted by the Holm method in an article and a doctoral thesis.'),
    L('Modèle : au moins 10 événements par paramètre ; variables choisies d\'après les hypothèses et la littérature, pas d\'après les valeurs p.', 'Model: at least 10 events per parameter; variables chosen from the hypotheses and the literature, not from p-values.'),
    L(`Logiciel : PaluAlerte ${(fix && fix.ver) || CONFIG.version} (calculs vérifiés contre R).`, `Software: PaluAlerte ${(fix && fix.ver) || CONFIG.version} (calculations checked against R).`)];
  const refK = { STROBE: 'strobe', STARD: 'stard', CONSORT: 'consort25', TREND: 'trend', RECORD: 'record' }[grid], ref = refK && REFKEY[refK] ? REFS.find(r => r.startsWith(REFKEY[refK])) : '';
  return { title: L('Plan d\'analyse : ', 'Analysis plan: ') + (M.titre ? esc(M.titre) : L('projet sans titre', 'untitled project')), subtitle: [M.auteurs ? esc(M.auteurs) : '', `PaluAlerte ${(fix && fix.ver) || CONFIG.version}`, dpDate(fix && fix.date)].filter(Boolean).join(' · '), sections: [
    { title: L('Statut du plan', 'Status of the plan'), blocks: [{ ul: st }] },
    { title: L('Le projet', 'The project'), blocks: [{ p: `<b>${L('Nature du document', 'Document type')}${L(' : ', ': ')}</b>${v(NAT[M.nature])}` }, { p: `<b>${L('Problématique', 'Research problem')}${L(' : ', ': ')}</b>${v(M.problematique)}` }, { p: `<b>${L('Question de recherche', 'Research question')}${L(' : ', ': ')}</b>${v(M.question)}` }, { p: `<b>${L('Objectif général', 'General objective')}${L(' : ', ': ')}</b>${v(M.objectif_general)}` }] },
    { title: L('Type d\'étude et cadre', 'Study design and setting'), blocks: [{ table: { caption: L('Cadre de l\'étude', 'Study setting'), head: [L('Élément', 'Item'), L('Contenu', 'Content')], rows: [
      [L('Type d\'étude', 'Study design'), e ? `${E[e].lab}${M.type_etude && !F.etude ? L(` (d'après « ${esc(M.type_etude)} »)`, ` (from "${esc(M.type_etude)}")`) : ''}` : v(M.type_etude)], [L('Grille de rédaction', 'Reporting checklist'), grid ? GF[grid] || grid : acadTodo(L('dépend du type d\'étude', 'depends on the study design'))],
      [L('Unité d\'analyse', 'Unit of analysis'), v(M.unite)], [L('Lieu', 'Place'), v(M.lieu)], [L('Période', 'Period'), v(M.periode)], [L('Population et critères d\'inclusion', 'Population and eligibility criteria'), v(M.population)], [L('Sources des données et mode de mesure', 'Data sources and measurement'), v(M.sources_donnees)]] } }] },
    { title: L('Analyses prévues', 'Planned analyses'), blocks: [].concat(
      obj.length ? [{ table: { caption: L('Objectifs spécifiques et analyses prévues', 'Specific objectives and planned analyses'), head: [L('Objectif spécifique', 'Specific objective'), L('Analyse prévue', 'Planned analysis')], rows: obj } }] : [{ p: acadTodo(L('objectifs spécifiques à saisir à l\'étape 1', 'specific objectives to enter at step 1')) }],
      hyp.length ? [{ table: { caption: L('Hypothèses et règle de décision', 'Hypotheses and decision rule'), head: [L('N°', 'No.'), L('Hypothèse', 'Hypothesis'), L('Test prévu et règle de décision', 'Planned test and decision rule')], rows: hyp } }] : [],
      exp.length ? [{ p: `<b>${L(`Analyses attendues pour une étude de type « ${esc(E[e].lab)} »`, `Analyses expected for a study of type "${esc(E[e].lab)}"`)}</b>` }, { ul: exp }] : [],
      [{ p: `<b>${L('Règles communes', 'Common rules')}</b>` }, { ul: rules }]) }].concat(ref ? [{ title: L('Référence', 'Reference'), blocks: [{ ul: [refLang(ref)] }] }] : []) }; }

/* ===== 2) Résultats pour le résumé (120 mots au plus) ===== */
const DP_MAXW = 120;
function depotAbstract(rep) { const R = rep.sections.find(s => s.role === 'results'); if (!R) return null; const B = R.blocks || [];
  const res = B.filter(b => b._pid && typeof b.p === 'string'), intro = B.find(b => typeof b.p === 'string' && !b._pid && /échantillon comptait|sample included/.test(b.p));
  // Ordre : taille de l'échantillon, variable dépendante, synthèse bivariée, modèle (effets ajustés), puis les autres points
  const rank = id => R._absY && !/^e[bm]/.test(id) && id.split(':').slice(-1)[0] === R._absY ? 0 : /:synthese$/.test(id) ? 1 : /^em:|^emh:/.test(id) ? 2 : /:audit$|:quantSynth$|^em[a-z]*:diag/.test(id) ? 9 : 3, order = res.filter(b => rank(b._pid) < 9).sort((a, b) => rank(a._pid) - rank(b._pid));
  const good = s => /\d/.test(s) && !/ci-dessous|ci-après|below|tableau suivant|following table/i.test(s), clean = s => s.replace(DP_CALL_RE, '').replace(/\s+\.$/, '.');
  const pick = b => { const S = dpSentences(b.p).map(clean).filter(good), k = rank(b._pid); if (k === 2) { const a = S.filter(s => /ORa|RPa|RRa|aOR|aPR|aRR|ajusté|adjusted|IC 95|95% CI/.test(s) && !/événements par paramètre|events per parameter/.test(s)); return (a.length ? a : S).slice(0, 2); } return S.slice(0, k === 1 ? 2 : 1); };
  const cand = (intro ? [dpSentences(intro.p)[0]] : []).concat(...order.map(pick));
  // Sans résultat principal (variable dépendante, synthèse, modèle), on prend les premiers points ; sinon on s'en tient à eux
  const core = order.filter(b => rank(b._pid) < 3).length > 0, cand2 = core ? (intro ? [dpSentences(intro.p)[0]] : []).concat(...order.filter(b => rank(b._pid) < 3).map(pick)) : cand;
  // Étape D0 : projet guidé avec hypothèses : effectif, puis le résultat de chaque hypothèse (H1, H2…), avant les descriptions
  const cand3 = rep._absHyp && rep._absHyp.length ? [rep._absN].concat(rep._absHyp).filter(Boolean) : cand2;
  const out = []; let w = 0; cand3.forEach(s => { const n = dpWords(s); if (s && w + n <= DP_MAXW) { out.push(s); w += n; } });
  return out.length ? { txt: out.join(' '), words: w } : null; }
function depotAbsSection(rep) { const A = depotAbstract(rep); if (!A) return null;
  return { title: L('Résultats pour le résumé', 'Results for the abstract'), role: 'front', _k: 'abs', blocks: [{ p: esc(A.txt).replace(/&amp;/g, '&'), _abs: true },
    { p: `<i>${L(`${A.words} mots (${DP_MAXW} au plus), repris mot pour mot des Résultats : les chiffres sont ceux des tableaux. Le reste du résumé (contexte, objectif, méthodes, conclusion) est à rédiger par l'auteur.`, `${A.words} words (${DP_MAXW} at most), taken word for word from the Results: figures are those of the tables. The rest of the abstract (background, objective, methods, conclusion) is to be written by the author.`)}</i>` }] }; }

/* ===== 3) Renvois aux tableaux et aux figures dans le paragraphe de chaque point ===== */
const DP_CALL_RE = /\s\((?:Tableau|Table|Figure)s? [^()]*\)(?=\.?$)/;
function depotCallouts(rep) { const CN = capNums(rep), lab = new Map(); let t = 0, f = 0, fr = LANG === 'fr';
  rep.sections.forEach(s => (s.blocks || []).forEach(b => { if (b.table) lab.set(b, (fr ? 'Tableau ' : 'Table ') + CN.T[t++].lab); if (b.fig) lab.set(b, 'Figure ' + CN.F[f++].lab); }));
  rep.sections.forEach(s => (s.blocks || []).forEach((b, i, B) => { if (!b._pid || typeof b.p !== 'string' || b._abs) return; const own = B.filter(x => x._pid === b._pid && (x.table || x.fig)).map(x => lab.get(x)).filter(Boolean); if (!own.length) return;
    const c = ` (${own.join(fr ? ' et ' : ' and ')})`; b.p = b.p.replace(DP_CALL_RE, '').replace(/\s*(\.?)\s*$/, (m, d) => c + (d || '.')); })); }

/* ===== Fin de l'affichage : résumé (avant les renvois), puis renvois ===== */
// Place réservée avant la numérotation des sections (après la liste des sigles, sinon en tête), remplie à la fin
function depotEnsureAbs(rep) { if (!rep || !rep.academic || !rep.sections.some(s => s.role === 'results')) return; if (rep.sections.some(s => s._k === 'abs')) return;
  const k = rep.sections.findIndex(s => s._k === 'sig'); rep.sections.splice(k >= 0 ? k + 1 : 0, 0, { title: L('Résultats pour le résumé', 'Results for the abstract'), role: 'front', _k: 'abs', blocks: [] }); }
function depotFinish(rep) { if (!rep || !rep.academic) return; const S = rep.sections.find(s => s._k === 'abs');
  if (S) { const A = depotAbsSection(rep); S.title = L('Résultats pour le résumé', 'Results for the abstract'); S.blocks = A ? A.blocks : [{ p: L('Aucun résultat chiffré à reprendre.', 'No numerical result to reuse.') }]; }
  depotCallouts(rep); }

/* ===== 4) Relecture avant dépôt ===== */
// x est-il la somme de modalités consécutives (au moins deux) d'une colonne du tableau, ou 100 moins un pourcentage cumulé ? Tolérance : arrondi de chaque terme
function dpCalc(T, x) { const rows = (T && T.rows) || [], nc = Math.max(0, ...rows.map(r => r.length));
  for (let j = 1; j < nc; j++) { const v = rows.map(r => { const m = dpNums(r[j] === undefined ? '' : String(r[j])); return m.length ? +m[0] : NaN; });
    for (let a = 0; a < v.length; a++) { let s = 0; for (let k = a; k < v.length; k++) { if (!Number.isFinite(v[k])) break; s += v[k]; if (k > a && Math.abs(s - x) <= 0.051 * (k - a + 1)) return true; } }
    if (v.some(y => Number.isFinite(y) && Math.abs(100 - y - x) <= 0.051)) return true; }
  return false; }
function depotRefParts(r) { const s = stripTags(r), au = (s.match(/^(.+?)\s+[A-Z][A-Za-z]{0,2}(?:[,.;]|\s|$)/) || [])[1] || s.split(/[.,]/)[0], yr = (s.match(/((?:19|20)\d{2})[a-z]?(?=;|\.\s|\.$|\)|,\s*\d)/) || [])[1] || '';
  return { au: au.replace(/\s+(?:et al|on behalf).*$/, '').trim(), sur: au.trim().split(/\s+/).slice(-1)[0], yr }; }
function depotReview(rep) { const fr = LANG === 'fr', CN = capNums(rep), Q = s => L(`« ${s} »`, `"${s}"`), ok = L('✓ conforme', '✓ compliant'), chk = c => c ? ok : L('✗ à corriger', '✗ to correct');
  const exempt = s => ['grid', 'trace', 'refs', 'sig', 'abs'].includes(s._k) || s.role === 'annex';
  // Texte courant : paragraphes et listes, hors légendes, tableaux, références, grille et traçabilité
  const body = rep.sections.filter(s => !['refs', 'grid', 'trace', 'sig', 'cite', 'rcode'].includes(s._k)).map(s => (s.blocks || []).map(b => stripTags(String(b.p || '') + ' ' + (b.ul || []).join(' ') + (b.html && !/noprint/.test(b.html) ? ' ' + b.html : ''))).join(' ')).join(' \n ').replace(/[\u00a0\u202f]/g, ' ');
  // 1. Tableaux et figures cités dans le texte
  const items = []; let t = 0, f = 0;
  rep.sections.forEach(s => (s.blocks || []).forEach(b => { if (b.table) items.push({ k: 'T', lab: CN.T[t++].lab, cap: b.table.caption, s }); if (b.fig) items.push({ k: 'F', lab: CN.F[f++].lab, cap: b.fig.caption, s }); }));
  const word = it => it.k === 'T' ? (fr ? 'Tableau' : 'Table') : 'Figure', cited = it => new RegExp(`(?:${it.k === 'T' ? 'Tableaux?|Tables?' : 'Figures?'})[^()]*?(?:^|[\\s(])${it.lab.replace('.', '\\.')}(?![\\d]|\\.\\d)|${word(it)} ${it.lab.replace('.', '\\.')}(?![\\d]|\\.\\d)`).test(body);
  const r1 = items.map(it => [`${word(it)} ${it.lab}`, stripTags(it.cap || '').slice(0, 90), stripTags(it.s.title || ''), exempt(it.s) ? L('renvoi non exigé (annexe, grille ou traçabilité)', 'callout not required (appendix, checklist or traceability)') : cited(it) ? L('✓ cité', '✓ cited') : L('✗ non cité dans le texte', '✗ not cited in the text')]);
  const n1 = r1.filter(r => /^✗/.test(r[3])).length;
  // 2. Numérotation suivie, sans trou, et renvois vers des numéros qui existent
  const gaps = []; ['T', 'F'].forEach(k => { const A = CN[k], by = {}; A.forEach(x => (by[x.pre] = by[x.pre] || []).push(x.k)); Object.entries(by).forEach(([pre, ks]) => ks.forEach((v, i) => { if (i && v !== ks[i - 1] + 1) gaps.push(`${k === 'T' ? (fr ? 'Tableau' : 'Table') : 'Figure'} ${pre}${ks[i - 1]} → ${pre}${v}`); })); });
  const labs = { T: new Set(CN.T.map(x => x.lab)), F: new Set(CN.F.map(x => x.lab)) }, ghost = [];
  (body.match(/\((?:Tableau|Table|Figure)s? [^()]*\)/g) || []).forEach(m => { const k = /^\(Fig/.test(m) ? 'F' : 'T'; (m.match(/(?:Tableau|Table|Figure) (\d+(?:\.\d+)?)/g) || []).forEach(x => { const lb = x.split(' ')[1], kk = /^Fig/.test(x) ? 'F' : 'T'; if (!labs[kk].has(lb)) ghost.push(x); }); });
  // 3. Chiffres des phrases comparés à ceux du tableau du même point (nombres décimaux seulement)
  // Nombres de tous les tableaux du rapport (une valeur peut venir d'un autre tableau, par exemple le tableau descriptif)
  const allT = new Set(dpNums(rep.sections.flatMap(s => (s.blocks || []).filter(b => b.table).map(b => [b.table.caption, b.table.note].concat((b.table.rows || []).flat()).join(' '))).join(' ')));
  const r3 = [], r3c = []; rep.sections.forEach(s => (s.blocks || []).forEach(b => { if (!b._pid || typeof b.p !== 'string' || !b._tab) return; const T = b._tab, tn = new Set([...allT, ...dpNums([T.caption, T.note].concat((T.rows || []).flat(), T.head || []).join(' '))]);
    const miss = [...new Set(dpNums(stripTags(b.p).replace(DP_CALL_RE, '').replace(/[<>≤≥]\s*0[.,]0*1\b/g, '')))].filter(x => !tn.has(x));
    // Valeur calculée à partir du tableau : somme de modalités consécutives d'une colonne, ou complément à 100 d'un pourcentage cumulé
    const fmtN = x => fr ? x.replace('.', ',') : x, calc = miss.filter(x => dpCalc(b._tab, +x)), other = miss.filter(x => !calc.includes(x)), pas = stripTags(dpSentences(b.p)[0] || '').slice(0, 80) + '…';
    if (calc.length) r3c.push([stripTags(s.title || ''), pas, calc.map(fmtN).join(fr ? ' ; ' : '; ')]); if (other.length) r3.push([stripTags(s.title || ''), pas, other.map(fmtN).join(fr ? ' ; ' : '; ')]); }));
  const absB = rep.sections.find(s => s._k === 'abs'), resNums = new Set(dpNums(rep.sections.filter(s => s.role === 'results').map(s => (s.blocks || []).map(b => String(b.p || '') + ' ' + (b.table ? (b.table.rows || []).flat().join(' ') : '')).join(' ')).join(' ')));
  const absMiss = absB ? [...new Set(dpNums(stripTags(absB.blocks[0].p).replace(/[<>≤≥]\s*0[.,]0*1\b/g, '')))].filter(x => !resNums.has(x)) : [];
  // 4. Références : citées dans le texte et présentes dans la liste, et inversement
  const list = (rep._refBlock && rep._refBlock.ul) || [], P = list.map(r => Object.assign({ r }, depotRefParts(r)));
  const has = p => p.yr && new RegExp(`${p.sur.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}[^\\n]{0,60}?${p.yr}`).test(body);
  const r4a = P.filter(p => !has(p)).map(p => stripTags(p.r).slice(0, 110));
  const cites = [...new Set((body.match(/(?:(?:von|van|de|Des|Le|La) )?[A-Z][A-Za-zÀ-ÿ'’-]+(?: et al\.| (?:et|and|&) (?:(?:von|van|de) )?[A-Z][A-Za-zÀ-ÿ'’-]+)?(?:, | \()(?:19|20)\d{2}[a-z]?\)?/g) || []).filter(c => / et al\.| (?:et|and|&) |\(|, (?:19|20)\d{2}/.test(c)).map(c => c.replace(/\)$/, '').trim()))];
  const r4b = cites.filter(c => { const yr = (c.match(/(19|20)\d{2}/) || [])[0], sur = c.replace(/(?:, | \().*$/, '').replace(/ et al\.$/, '').split(/ (?:et|and|&) /)[0].trim().split(' ').slice(-1)[0].split('-')[0];
    if (/^(Tableau|Table|Figure|PaluAlerte|Source|Réalisation|Prepared|Version)$/.test(sur)) return false;
    return !P.some(p => p.yr === yr && stripTags(p.r).includes(sur)); });
  // 5. Champs « à compléter » : texte (marques entre crochets) et grille de rédaction
  const todo = []; rep.sections.forEach(s => (s.blocks || []).forEach(b => { const h = [b.p, b.html].concat(b.ul || [], b.table ? (b.table.rows || []).flat() : []).filter(Boolean).join(' ');
    (String(h).match(/<span class="acTodo">\[(.*?)\]<\/span>/g) || []).forEach(m => todo.push([stripTags(s.title || ''), stripTags(m).replace(/^\[|\]$/g, '')]));
    if (s._k === 'grid' && b.table) (b.table.rows || []).forEach(r => { if (/^(à compléter|to complete|partiel|partial)/i.test(stripTags(String(r[1] || '')))) todo.push([stripTags(s.title || ''), `${stripTags(String(r[0]))} : ${stripTags(String(r[1]))}`]); }); }));
  // 6. Analyses attendues absentes
  const g = rep.sections.find(s => s._k === 'grid' && s._ckKind), PL = g && typeof etudePlan === 'function' ? etudePlan(rep, g._ckKind) : null, miss = PL ? PL.rows.filter(r => r.st === 'miss') : [], rec = PL ? PL.rows.filter(r => r.st === 'rec') : [];
  const sum = [[L('1. Tableaux et figures cités dans le texte', '1. Tables and figures cited in the text'), n1 ? L(`✗ ${n1} non cité(s) sur ${items.length}`, `✗ ${n1} not cited out of ${items.length}`) : ok],
    [L('2. Numérotation suivie, sans trou ; renvois vers des numéros existants', '2. Continuous numbering, no gaps; callouts to existing numbers'), chk(!gaps.length && !ghost.length)],
    [L('3. Chiffres des phrases identiques à ceux des tableaux', '3. Figures in sentences identical to those in tables'), (r3.length || absMiss.length ? L(`à vérifier : ${r3.length + (absMiss.length ? 1 : 0)} passage(s)`, `to check: ${r3.length + (absMiss.length ? 1 : 0)} passage(s)`) : ok) + (r3c.length ? L(` ; ${r3c.length} valeur(s) calculée(s) à partir du tableau`, `; ${r3c.length} value(s) calculated from the table`) : '')],
    [L('4. Références citées présentes dans la liste, et inversement', '4. Cited references present in the list, and vice versa'), r4a.length || r4b.length ? L(`à vérifier : ${r4a.length} non citée(s), ${r4b.length} citation(s) sans référence`, `to check: ${r4a.length} not cited, ${r4b.length} citation(s) without reference`) : ok],
    [L('5. Champs « à compléter »', '5. "To be completed" fields'), todo.length ? L(`${todo.length} champ(s) à compléter`, `${todo.length} field(s) to complete`) : ok],
    [L('6. Analyses attendues pour le type d\'étude', '6. Analyses expected for the study design'), !PL ? L('type d\'étude non précisé : contrôle impossible', 'study design not stated: check not possible') : miss.length ? L(`✗ ${miss.length} absente(s)`, `✗ ${miss.length} missing`) : ok]];
  const tb = (caption, head, rows, none) => rows.length ? [{ table: { caption, head, rows } }] : [{ p: none || ok }];
  // Sections numérotées comme les contrôles du bilan (1 à 6) : pas de numéro automatique en plus
  const RV = { title: L('Relecture avant dépôt : ', 'Pre-submission check: ') + stripTags(rep.title || ''), subtitle: L(`Contrôle automatique du ${dpDate()} · PaluAlerte ${CONFIG.version}`, `Automatic check of ${dpDate()} · PaluAlerte ${CONFIG.version}`), sections: [
    { title: L('Bilan', 'Summary'), blocks: [{ p: L('Ce contrôle relit le rapport tel qu\'il est affiché (format, tableaux et figures choisis). Il ne juge pas le fond : il signale ce qu\'un jury ou un relecteur relèverait d\'abord.', 'This check reads the report as displayed (format, tables and figures chosen). It does not judge the substance: it flags what an examiner or reviewer would notice first.') }, { table: { caption: L('Bilan de la relecture', 'Summary of the check'), head: [L('Contrôle', 'Check'), L('Résultat', 'Result')], rows: sum } }] },
    { title: L('1. Renvois aux tableaux et aux figures', '1. Callouts to tables and figures'), blocks: tb(L('Tableaux et figures du rapport et renvoi dans le texte', 'Tables and figures of the report and callout in the text'), [L('Numéro', 'Number'), L('Légende', 'Caption'), L('Section', 'Section'), L('Renvoi', 'Callout')], r1, L('Aucun tableau ni figure.', 'No table or figure.')) },
    { title: L('2. Numérotation', '2. Numbering'), blocks: [{ p: !gaps.length && !ghost.length ? L(`${ok} : ${CN.T.length} tableau(x) et ${CN.F.length} figure(s) numérotés sans trou ; tous les renvois désignent un numéro existant.`, `${ok}: ${CN.T.length} table(s) and ${CN.F.length} figure(s) numbered without gaps; all callouts point to an existing number.`) : L(`Trous : ${gaps.join(' ; ') || 'aucun'}. Renvois vers un numéro inexistant : ${[...new Set(ghost)].join(' ; ') || 'aucun'}.`, `Gaps: ${gaps.join('; ') || 'none'}. Callouts to a missing number: ${[...new Set(ghost)].join('; ') || 'none'}.`) }] },
    { title: L('3. Chiffres des phrases et des tableaux', '3. Figures in sentences and tables'), blocks: [{ p: L('Chaque nombre décimal d\'un paragraphe de résultats est recherché dans le tableau du même point ; chaque nombre du paragraphe « Résultats pour le résumé » est recherché dans les Résultats. Un écart peut venir d\'un arrondi ou d\'une valeur calculée à partir du tableau : le vérifier.', 'Each decimal number of a results paragraph is looked up in the table of the same point; each number of the "Results for the abstract" paragraph is looked up in the Results. A difference may come from rounding or from a value derived from the table: check it.') }].concat(
      tb(L('Nombres des phrases absents du tableau du même point', 'Numbers in sentences missing from the table of the same point'), [L('Section', 'Section'), L('Passage', 'Passage'), L('Nombres non retrouvés', 'Numbers not found')], r3, L(`${ok} : chaque nombre décimal des phrases figure dans un tableau, ou se calcule à partir du tableau de son point.`, `${ok}: each decimal number in the sentences appears in a table, or is calculated from the table of its point.`)),
      r3c.length ? [{ table: { caption: L('Valeurs calculées à partir du tableau (cumul de modalités)', 'Values calculated from the table (sum of categories)'), head: [L('Section', 'Section'), L('Passage', 'Passage'), L('Valeur calculée à partir du tableau', 'Value calculated from the table')], rows: r3c } }] : [], absB ? [{ p: absMiss.length ? L(`Résultats pour le résumé : nombres non retrouvés dans les Résultats : ${absMiss.join(' ; ')}.`, `Results for the abstract: numbers not found in the Results: ${absMiss.join('; ')}.`) : L(`Résultats pour le résumé : ${ok}, tous les nombres figurent dans les Résultats (${dpWords(absB.blocks[0].p)} mots).`, `Results for the abstract: ${ok}, all numbers appear in the Results (${dpWords(absB.blocks[0].p)} words).`) }] : []) },
    { title: L('4. Références', '4. References'), blocks: [{ p: L(`${list.length} référence(s) dans la liste. Recherche du premier auteur et de l'année dans le texte, et de chaque citation (Auteur, année) dans la liste.`, `${list.length} reference(s) in the list. The first author and year are looked up in the text, and each citation (Author, year) in the list.`) }].concat(
      r4a.length ? [{ p: `<b>${L('Références de la liste non retrouvées dans le texte', 'References in the list not found in the text')}</b>` }, { ul: r4a }] : [{ p: L(`${ok} : chaque référence de la liste est citée.`, `${ok}: each reference in the list is cited.`) }],
      r4b.length ? [{ p: `<b>${L('Citations du texte sans référence dans la liste', 'Citations in the text without a reference in the list')}</b>` }, { ul: r4b.map(esc) }] : [{ p: L(`${ok} : chaque citation du texte figure dans la liste.`, `${ok}: each citation in the text appears in the list.`) }]) },
    { title: L('5. Champs à compléter', '5. Fields to complete'), blocks: tb(L('Champs à compléter par l\'auteur', 'Fields to be completed by the author'), [L('Section', 'Section'), L('Champ', 'Field')], todo, L(`${ok} : aucun champ à compléter.`, `${ok}: no field to complete.`)) },
    { title: L('6. Analyses attendues absentes', '6. Missing expected analyses'), blocks: !PL ? [{ p: L('Type d\'étude non précisé : choisissez-le dans le cadre du document ou dans la barre du rapport.', 'Study design not stated: choose it in the document frame or in the report bar.') }]
      : [{ p: L(`Type d'étude : ${esc(PL.lab)}.`, `Study design: ${esc(PL.lab)}.`) }].concat(miss.length ? [{ ul: miss.map(r => r.lab) }] : [{ p: L(`${ok} : aucune analyse attendue ne manque.`, `${ok}: no expected analysis is missing.`) }], rec.length ? [{ p: L(`Recommandées en thèse et en article, absentes : ${rec.map(r => r.lab.charAt(0).toLowerCase() + r.lab.slice(1)).join(' ; ')}.`, `Recommended in a doctoral thesis and an article, missing: ${rec.map(r => r.lab.charAt(0).toLowerCase() + r.lab.slice(1)).join('; ')}.`) }] : []) }]  };
  RV.sections.forEach(s => { s._num = ''; }); return RV; }

// Bouton de la barre du format académique : rapport de contrôle affiché sous le rapport, avec sa propre barre d'export
let DP_N = 0;
function depotReviewShow(btn) { const box = btn.closest('.report[data-acad]'), rep = box && ACAD_REPS[box.dataset.acad]; if (!rep) return; const R = depotReview(rep), id = 'dpRv' + (++DP_N);
  let host = box.parentNode.querySelector(':scope > .dpReview'); if (!host) { host = document.createElement('div'); host.className = 'dpReview'; box.after(host); }
  host.innerHTML = `<section id="${id}" style="margin-top:14px;border-top:2px solid var(--line,#ccc);padding-top:8px">${exportBar(id + 'x', () => R, 'relecture_' + new Date().toISOString().slice(0, 10), id)}${renderReportHTML(R)}</section>`; window.__DPREV = R; host.scrollIntoView({ behavior: 'smooth', block: 'start' }); }
if (typeof document !== 'undefined' && document.addEventListener) document.addEventListener('click', e => { const b = e.target && e.target.closest && e.target.closest('.acReview'); if (b) depotReviewShow(b); });
