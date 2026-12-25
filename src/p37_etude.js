/* ---------- PaluAlerte 4.4, étape C3d (avenant 6, lot 1) : type d'étude, analyses attendues et grille de rédaction ----------
   Le type d'étude vient, dans cet ordre : du calculateur lui-même (test diagnostique, série interrompue, tableau 2 × 2),
   du cadre du document, du type d'étude saisi dans le projet guidé, ou de la nature de l'analyse (série, carte).
   Il choisit la grille : STROBE (observationnelle), STARD 2015 (test diagnostique), CONSORT 2025 (essai randomisé),
   TREND (intervention sans tirage au sort), RECORD (données de routine, études écologiques). La liste des analyses
   attendues est cochée d'après le texte du rapport ; « fourni » seulement si l'information y figure. */

const ETUDES = () => ({
  trans_desc: { lab: L('Transversale descriptive', 'Descriptive cross-sectional'), grid: 'STROBE' },
  trans_ana: { lab: L('Transversale analytique', 'Analytical cross-sectional'), grid: 'STROBE' },
  cc: { lab: L('Cas-témoins', 'Case-control'), grid: 'STROBE' },
  cc_app: { lab: L('Cas-témoins appariée', 'Matched case-control'), grid: 'STROBE' },
  cohorte: { lab: L('Cohorte ou suivi', 'Cohort or follow-up'), grid: 'STROBE' },
  diag: { lab: L('Évaluation d\'un test diagnostique', 'Diagnostic test evaluation'), grid: 'STARD' },
  essai: { lab: L('Essai randomisé (intervention tirée au sort)', 'Randomised trial'), grid: 'CONSORT' },
  quasi: { lab: L('Évaluation d\'une intervention sans tirage au sort (avant-après, série interrompue, groupes comparés)', 'Non-randomised intervention evaluation (before-after, interrupted time series, compared groups)'), grid: 'TREND' },
  surv: { lab: L('Série de surveillance (données de routine)', 'Surveillance series (routine data)'), grid: 'RECORD' },
  eco: { lab: L('Étude écologique ou spatiale', 'Ecological or spatial study'), grid: 'RECORD' },
  quest: { lab: L('Validation d\'un questionnaire', 'Questionnaire validation'), grid: 'STROBE' } });

// Type d'étude saisi en texte libre (projet guidé) : reconnaissance par mots-clés
function etudeGuess(t) { const s = String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''); if (!s.trim()) return '';
  return /diagnost|tdr|sensibilit|specificit/.test(s) ? 'diag' : /randomis|essai|trial/.test(s) ? 'essai' : /avant.?apres|serie.?interrompue|quasi|intervention|before.?after/.test(s) ? 'quasi'
    : /cas.?temoin.*appari|apparie|matched/.test(s) ? 'cc_app' : /cas.?temoin|case.?control/.test(s) ? 'cc' : /cohort|suivi|follow/.test(s) ? 'cohorte'
    : /surveillance|routine|dhis|serie/.test(s) ? 'surv' : /ecolog|spatial|geograph/.test(s) ? 'eco' : /validation|valider|psychometr|validity/.test(s) ? 'quest'
    : /descripti/.test(s) ? 'trans_desc' : /transversal|cross.?section|enquete|survey|cap\b|kap\b/.test(s) ? 'trans_ana' : ''; }
// Type retenu pour un rapport ; kind : nature de l'analyse (enquete, serie, zone, projet, lab)
// src : 'fix' corrigé par l'auteur dans le rapport, 'tool' fixé par le calculateur, 'frame' cadre du document, 'kw' mots-clés du projet guidé, 'kind' nature de l'analyse, '' non précisé
function etudeSrc(rep, kind) { const E = ETUDES(); if (rep && rep._etude === 'none') return { e: '', src: 'fix' };
  if (rep && rep._etude && E[rep._etude]) return { e: rep._etude, src: rep._etudeFix ? 'fix' : 'tool' }; const F = getFrame(); if (F.etude && E[F.etude]) return { e: F.etude, src: 'frame' };
  const g = etudeGuess(rep && rep._etudeTxt); if (g) return { e: g, src: 'kw' }; const k = kind === 'serie' ? 'surv' : kind === 'zone' ? 'eco' : ''; return { e: k, src: k ? 'kind' : '' }; }
function etudeOf(rep, kind) { return etudeSrc(rep, kind).e; }
// Grille selon le type, pour les analyses (pas pour les tableaux de bord, bulletins et prévisions) ; APA JARS conservée hors santé
function etudeGridName(kind, rep) { if (!['enquete', 'serie', 'zone', 'projet', 'lab'].includes(kind)) return ''; if (rep && rep.kindCheck === 'APA JARS') return '';
  const e = etudeOf(rep, kind); return e ? ETUDES()[e].grid : ''; }

/* ===== Grilles STARD 2015, CONSORT 2025 et TREND : éléments essentiels reformulés =====
   Code d'état : comme dans checklistSection ; une fonction (T : texte du rapport en minuscules) indique si l'élément figure dans le rapport */
const ckHas = re => T => re.test(T);
function etudeChecks() { return {
  STARD: { ref: 'Bossuyt et al., 2015', items: [[L('Étude de performance diagnostique indiquée dans le titre ou le résumé', 'Diagnostic accuracy study identified in title or abstract'), 0], [L('Contexte, usage prévu du test et objectifs', 'Background, intended use of the test and objectives'), 'f'],
    [L('Cadre, lieux et période de recrutement', 'Setting, locations and recruitment period'), 'lp'], [L('Critères d\'inclusion et mode de recrutement des participants', 'Eligibility criteria and recruitment of participants'), 'pop'],
    [L('Test évalué et examen de référence décrits, avec leurs seuils de positivité', 'Index test and reference standard described, with positivity cut-offs'), 'src'], [L('Lecture de chaque test sans connaître le résultat de l\'autre', 'Each test read blind to the other result'), 0],
    [L('Sensibilité et spécificité avec intervalles de confiance', 'Sensitivity and specificity with confidence intervals'), ckHas(/sensibilit|sensitivity/)], [L('Valeurs prédictives et rapports de vraisemblance', 'Predictive values and likelihood ratios'), ckHas(/valeur prédictive|predictive value/)],
    [L('Tableau croisé du test et de l\'examen de référence', 'Cross tabulation of the index test by the reference standard'), ckHas(/vrais positifs|true positives/)], [L('Résultats indéterminés et données manquantes', 'Indeterminate results and missing data'), 0],
    [L('Diagramme de flux des participants', 'Participant flow diagram'), ckHas(/diagramme de flux|flow diagram/)], [L('Limites et usage clinique ou de terrain', 'Limitations and clinical or field implications'), 'lim'], [L('Financement et rôle des financeurs', 'Funding and role of funders'), 0]] },
  // Numéros des éléments de la grille CONSORT 2025 (30 éléments ; section « science ouverte » 2 à 5, participation des patients 8, effets indésirables 15 et 27 : nouveautés par rapport à 2010)
  CONSORT: { ref: 'Hopewell et al., 2025', items: [[L('1a. Essai randomisé indiqué dans le titre', '1a. Identified as a randomised trial in the title'), 0], [L('2. Enregistrement de l\'essai : registre, numéro, date', '2. Trial registration: registry, number, date'), 0],
    [L('3. Accès au protocole et au plan d\'analyse statistique', '3. Access to the protocol and statistical analysis plan'), 0], [L('4. Partage des données anonymisées, du dictionnaire et du code d\'analyse', '4. Sharing of de-identified data, data dictionary and analysis code'), 0],
    [L('5a–5b. Financement, rôle des financeurs et conflits d\'intérêts', '5a–5b. Funding, role of funders and conflicts of interest'), 0], [L('6–7. Contexte et objectifs portant sur les bénéfices et les effets indésirables', '6–7. Background and objectives covering benefits and harms'), 'f'],
    [L('8. Participation des patients et du public', '8. Patient and public involvement'), 0], [L('11. Cadre de l\'essai : lieux et période', '11. Trial setting: locations and period'), 'lp'], [L('12a. Critères d\'éligibilité des participants', '12a. Participant eligibility criteria'), 'pop'],
    [L('13. Intervention et comparateur, décrits de façon reproductible', '13. Intervention and comparator, described reproducibly'), 0], [L('14. Critères de jugement définis à l\'avance', '14. Prespecified outcomes'), 'src'], [L('15. Définition et recueil des effets indésirables', '15. Definition and assessment of harms'), 0],
    [L('16a. Calcul de la taille de l\'échantillon', '16a. Sample size calculation'), ckHas(/taille de l.échantillon a été calculée|sample size was computed/)], [L('17–20. Séquence de randomisation, dissimulation de l\'allocation, insu', '17–20. Randomisation sequence, allocation concealment, blinding'), 0],
    [L('21b. Population de chaque analyse (intention de traiter)', '21b. Population of each analysis (intention to treat)'), ckHas(/intention de traiter|intention.to.treat/)], [L('21c. Traitement des données manquantes', '21c. Handling of missing data'), ckHas(/manquant|missing/)],
    [L('22a. Diagramme de flux des participants', '22a. Participant flow diagram'), ckHas(/diagramme de flux|flow diagram/)],
    [L('26. Effet avec intervalle de confiance, en valeur relative et absolue', '26. Effect with confidence interval, relative and absolute'), ckHas(/(risque relatif|risk ratio).*(différence de risques|risk difference)|(différence de risques|risk difference).*(risque relatif|risk ratio)/)],
    [L('27. Effets indésirables observés dans chaque groupe', '27. Harms observed in each group'), 0], [L('30. Limites : biais, imprécision, généralisation', '30. Limitations: bias, imprecision, generalisability'), 'lim']] },
  TREND: { ref: 'Des Jarlais et al., 2004', items: [[L('Mode d\'attribution de l\'intervention indiqué dans le titre ou le résumé', 'Allocation method stated in title or abstract'), 0], [L('Contexte, théorie de l\'intervention et objectifs', 'Background, intervention theory and objectives'), 'f'],
    [L('Cadre, lieux et période', 'Setting, locations and period'), 'lp'], [L('Population et critères d\'inclusion', 'Population and eligibility criteria'), 'pop'], [L('Intervention et comparaison décrites (contenu, durée, lieu)', 'Intervention and comparison described (content, duration, place)'), 0],
    [L('Critères de jugement et mode de mesure', 'Outcomes and measurement'), 'src'], [L('Unité d\'attribution et unité d\'analyse', 'Unit of assignment and unit of analysis'), 0],
    [L('Méthode tenant compte de l\'absence de tirage au sort (tendance antérieure, groupe de comparaison)', 'Method accounting for non-randomisation (prior trend, comparison group)'), ckHas(/tendance avant|pre.intervention trend|tendances parallèles|parallel trends|contrefactuel|counterfactual/)],
    [L('Effet estimé avec intervalle de confiance', 'Estimated effect with confidence interval'), ckHas(/rapport de taux|rate ratio|risque relatif|risk ratio/)], [L('Biais possibles et facteurs de confusion', 'Possible biases and confounders'), 'lim'],
    [L('Financement et rôle des financeurs', 'Funding and role of funders'), 0]] } }; }

/* ===== Analyses attendues selon le type d'étude =====
   [libellé, détecteur (texte en minuscules), niveau] ; niveau : 'all' attendu partout, 'ta' attendu en thèse et en article,
   'opt' selon les données, 'na' non disponible dans cette version (prévu en 4.5) */
function etudeExpected(e) { const D = (fr, en, re, lv = 'all') => [L(fr, en), re, lv];
  const desc = [D('Description de l\'échantillon et des variables', 'Description of the sample and variables', /description|décrit|described/), D('Proportions et moyennes avec IC 95 %', 'Proportions and means with 95% CI', /ic 95 %|95% ci/), D('Données manquantes décrites', 'Missing data described', /manquant|missing/)];
  const svy = D('Plan de sondage (poids, grappes, effet de plan) si l\'échantillon est complexe', 'Survey design (weights, clusters, design effect) if the sample is complex', /pondér|plan de sondage|effet de plan|weighted|survey design|design effect/, 'opt');
  const biv = [D('Analyse bivariée (test adapté à chaque variable)', 'Bivariate analysis (test suited to each variable)', /bivari/), D('Ajustement pour comparaisons multiples', 'Adjustment for multiple comparisons', /holm|benjamini/, 'ta')];
  const mdl = [D('Modèle multivarié (effets ajustés)', 'Multivariable model (adjusted effects)', /ajusté|adjusted/), D('Nombre d\'événements par paramètre du modèle', 'Events per model parameter', /événements par paramètre|events per parameter/), D('Adéquation du modèle (Hosmer-Lemeshow, aire sous la courbe, résidus)', 'Model fit (Hosmer-Lemeshow, area under the curve, residuals)', /hosmer|aire sous la courbe|area under the curve|surdispersion|overdispersion/, 'ta')];
  const L45 = (fr, en) => D(fr, en, null, 'na');
  return ({
    trans_desc: [...desc, svy],
    trans_ana: [...desc, svy, ...biv, ...mdl],
    cc: [D('Rapport de cotes avec IC 95 %', 'Odds ratio with 95% CI', /rapport de cotes|odds ratio/), ...biv, ...mdl],
    cc_app: [D('Analyse tenant compte de l\'appariement (McNemar, données appariées)', 'Analysis accounting for matching (McNemar, paired data)', /mcnemar|apparié|matched|paired/), L45('Régression logistique conditionnelle', 'Conditional logistic regression'), D('Rapport de cotes avec IC 95 %', 'Odds ratio with 95% CI', /rapport de cotes|odds ratio/)],
    cohorte: [D('Risques par groupe et risque relatif avec IC 95 %', 'Risks by group and risk ratio with 95% CI', /risque relatif|risk ratio/), D('Différence de risques avec IC 95 %', 'Risk difference with 95% CI', /différence de risques|risk difference/), D('Nombre de sujets à traiter (NNT)', 'Number needed to treat (NNT)', /\bnnt\b/, 'opt'), ...mdl, L45('Taux d\'incidence par personne-temps et survie (Kaplan-Meier, Cox)', 'Person-time incidence rates and survival (Kaplan-Meier, Cox)')],
    diag: [D('Sensibilité et spécificité avec IC 95 % exacts', 'Sensitivity and specificity with exact 95% CI', /sensibilit|sensitivity/), D('Valeurs prédictives et prévalence de l\'échantillon', 'Predictive values and sample prevalence', /valeur prédictive|predictive value/), D('Rapports de vraisemblance', 'Likelihood ratios', /rapport de vraisemblance|likelihood ratio/), D('Indice de Youden avec IC 95 %', 'Youden index with 95% CI', /youden/), D('Courbe ROC et aire sous la courbe (test à résultat continu)', 'ROC curve and area under the curve (continuous test)', /\broc\b|aire sous la courbe|area under the curve/, 'opt'), D('Concordance entre lecteurs (kappa)', 'Inter-reader agreement (kappa)', /kappa/, 'opt')],
    essai: [D('Effet en valeur relative avec IC 95 %', 'Relative effect with 95% CI', /risque relatif|risk ratio|rapport de taux|rate ratio/), D('Effet en valeur absolue (différence de risques, NNT)', 'Absolute effect (risk difference, NNT)', /différence de risques|risk difference|\bnnt\b/), D('Efficacité, (1 − RR) × 100', 'Efficacy, (1 − RR) × 100', /efficacité|efficacy/, 'opt'), D('Calcul de la taille de l\'échantillon', 'Sample size calculation', /taille de l.échantillon a été calculée|sample size was computed/, 'ta'), D('Analyse en intention de traiter', 'Intention-to-treat analysis', /intention de traiter|intention.to.treat/)],
    quasi: [D('Effet de l\'intervention avec IC 95 %', 'Intervention effect with 95% CI', /rapport de taux|rate ratio|risque relatif|risk ratio/), D('Tendance avant l\'intervention ou tendances parallèles', 'Pre-intervention trend or parallel trends', /tendance avant|pre.intervention trend|tendances parallèles|parallel trends/), D('Saisonnalité prise en compte', 'Seasonality accounted for', /saisonn|seasonal|fourier/), D('Autocorrélation des résidus (Ljung-Box)', 'Residual autocorrelation (Ljung-Box)', /ljung/, 'ta')],
    surv: [D('Description de la série (période, valeurs manquantes)', 'Series description (period, missing values)', /la série|the series/), D('Tendance (variation annuelle, Mann-Kendall)', 'Trend (annual change, Mann-Kendall)', /mann-kendall|variation annuelle|annual change|changed on average/), D('Saisonnalité', 'Seasonality', /saisonn|seasonal/), D('Autocorrélation des résidus (Ljung-Box)', 'Residual autocorrelation (Ljung-Box)', /ljung/, 'ta'), D('Complétude des rapports discutée', 'Reporting completeness discussed', /complétude|completeness/)],
    eco: [D('Taux par unité avec IC 95 %', 'Rates by unit with 95% CI', /pour 1 000|per 1,000|rsi|sir|incidence/), D('Autocorrélation spatiale globale (Moran)', 'Global spatial autocorrelation (Moran)', /moran/), D('Foyers locaux (LISA, Getis-Ord)', 'Local clusters (LISA, Getis-Ord)', /lisa|getis|foyer|cluster/, 'ta'), D('Biais écologique discuté', 'Ecological bias discussed', /écologique|ecological/)],
    quest: [D('Alpha de Cronbach avec IC 95 %', 'Cronbach\'s alpha with 95% CI', /cronbach/), D('Corrélation item-reste corrigée', 'Corrected item-rest correlation', /item-reste|item-rest/), L45('Analyse factorielle (KMO, Bartlett, saturations)', 'Factor analysis (KMO, Bartlett, loadings)')] })[e] || []; }

// Phrase des Méthodes : recommandations suivies selon la grille retenue, et clé de la référence
function etudeReportingSentence(kind, rep) { const g = (typeof etudeGridName === 'function' && etudeGridName(kind, rep || {})) || 'STROBE';
  const M = { STROBE: [L('les recommandations STROBE pour les études observationnelles (von Elm et al., 2007)', 'the STROBE recommendations for observational studies (von Elm et al., 2007)'), 'strobe'], STARD: [L('les recommandations STARD 2015 pour les études de performance diagnostique (Bossuyt et al., 2015)', 'the STARD 2015 recommendations for diagnostic accuracy studies (Bossuyt et al., 2015)'), 'stard'],
    CONSORT: [L('les recommandations CONSORT 2025 pour les essais randomisés (Hopewell et al., 2025)', 'the CONSORT 2025 recommendations for randomised trials (Hopewell et al., 2025)'), 'consort25'], TREND: [L('les recommandations TREND pour les évaluations d\'interventions sans tirage au sort (Des Jarlais et al., 2004)', 'the TREND recommendations for non-randomised intervention evaluations (Des Jarlais et al., 2004)'), 'trend'],
    RECORD: [L('les recommandations RECORD pour les études fondées sur des données de routine (Benchimol et al., 2015)', 'the RECORD recommendations for studies using routinely collected data (Benchimol et al., 2015)'), 'record'] }[g] || [];
  return M.length ? { p: L(`La présentation suit ${M[0]}.`, `Reporting follows ${M[0]}.`), ref: M[1] } : null; }
// Texte du rapport sans la grille elle-même (pour ne pas se reconnaître) ; minuscules
function etudeText(rep) { const keep = rep.sections; rep.sections = keep.filter(s => !['grid', 'refs', 'trace', 'sig'].includes(s._k));
  let t = ''; try { t = typeof acadReportText === 'function' ? acadReportText(rep) : rep.sections.flatMap(s => s.blocks || []).map(b => stripTags(String(b.p || (b.ul || []).join(' ') || (b.table ? [b.table.caption, b.table.note].concat((b.table.rows || []).flat()).join(' ') : '')))).join(' '); } finally { rep.sections = keep; } return t.toLowerCase(); }
// État de chaque analyse attendue : 'ok' présente, 'miss' absente et attendue pour ce format, 'rec' absente mais seulement recommandée, 'opt', 'na'
function etudePlan(rep, kind) { const e = etudeOf(rep, kind); if (!e) return null; const T = etudeText(rep), nat = typeof acadNat === 'function' ? acadNat(rep) : (getFrame().type || ''), deep = ['these', 'article'].includes(nat);
  const rows = etudeExpected(e).map(([lab, re, lv]) => ({ lab, lv, st: lv === 'na' ? 'na' : re.test(T) ? 'ok' : lv === 'opt' ? 'opt' : lv === 'ta' && !deep ? 'rec' : 'miss' }));
  return { e, lab: ETUDES()[e].lab, rows, deep }; }
const etudeStLab = r => ({ ok: L('✓ présente dans le rapport', '✓ present in the report'), miss: L('✗ absente : à réaliser ou à justifier', '✗ missing: to perform or justify'), rec: L('absente (recommandée en thèse et en article)', 'missing (recommended in a doctoral thesis and an article)'),
  opt: L('absente (selon les données)', 'missing (depending on the data)'), na: L('non disponible dans cette version (prévue en 4.5)', 'not available in this version (planned for 4.5)') })[r.st];
function etudePlanBlocks(P) { if (!P) return [];
  return [{ p: L(`<b>Analyses attendues pour une étude de type « ${esc(P.lab)} »</b>, cochées d'après le contenu de ce rapport${P.deep ? '' : ' (les analyses marquées « recommandées » sont surtout attendues en thèse et en article)'}.`, `<b>Analyses expected for a study of type "${esc(P.lab)}"</b>, checked against the content of this report${P.deep ? '' : ' (analyses marked "recommended" are mainly expected in a doctoral thesis and an article)'}.`) },
    { table: { caption: L('Analyses attendues selon le type d\'étude et état dans ce rapport', 'Expected analyses by study type and status in this report'), head: [L('Analyse', 'Analysis'), L('État', 'Status')], rows: P.rows.map(r => [r.lab, etudeStLab(r)]) } }]; }
// Phrase pour les « Éléments pour la discussion » : analyses attendues absentes
function etudeMissText(P) { const m = P ? P.rows.filter(r => r.st === 'miss') : []; if (!m.length) return '';
  return L(`Analyses attendues pour une étude de type « ${esc(P.lab)} » absentes de ce rapport : ${m.map(r => r.lab.charAt(0).toLowerCase() + r.lab.slice(1)).join(' ; ')}. À réaliser, ou à justifier dans la discussion.`, `Analyses expected for a study of type "${esc(P.lab)}" missing from this report: ${m.map(r => r.lab.charAt(0).toLowerCase() + r.lab.slice(1)).join('; ')}. To perform, or to justify in the discussion.`); }

/* ===== Fin de l'affichage d'un rapport académique : grille et analyses attendues recalculées sur le texte final ===== */
const ETUDE_GRID_FULL = { STARD: 'STARD 2015', CONSORT: 'CONSORT 2025' }, ETUDE_REFK = ['strobe', 'stard', 'consort25', 'trend', 'record'];
// Phrase des Méthodes : « Type d'étude déclaré : … ; grille appliquée : … », avec l'origine du type
function etudeDeclText(rep, kind, grid) { const { e, src } = etudeSrc(rep, kind), lc = s => s.charAt(0).toLowerCase() + s.slice(1), lab = e ? lc(ETUDES()[e].lab).replace(/\s*\([^)]*\)$/, '') : L('non précisé', 'not stated');
  const o = { fix: L('corrigé par l\'auteur', 'corrected by the author'), tool: L('fixé par le calculateur', 'set by the calculator'), frame: '', kw: L(`reconnu d'après le texte saisi « ${esc(String(rep._etudeTxt || '').slice(0, 80))} », à vérifier`, `recognised from the text entered "${esc(String(rep._etudeTxt || '').slice(0, 80))}", to be checked`),
    kind: L('déduit de la nature de l\'analyse', 'inferred from the type of analysis'), '': L('à choisir dans le cadre du document', 'to be chosen in the document frame') }[src];
  return L(`Type d'étude déclaré : ${lab}${o ? ' (' + o + ')' : ''} ; grille appliquée : ${ETUDE_GRID_FULL[grid] || grid}.`, `Declared study design: ${lab}${o ? ' (' + o + ')' : ''}; checklist applied: ${ETUDE_GRID_FULL[grid] || grid}.`); }
const ETUDE_DECL_RE = /\s*(Type d'étude déclaré|Declared study design)[^]*?(grille appliquée|checklist applied)[^.]*\./, ETUDE_SENT_RE = /(La présentation suit|Reporting follows) [^]*?\)\./;
function etudeFinish(rep) { const g = rep.sections.find(s => s._k === 'grid' && s._ckKind); if (!g) return; const kind = g._ckKind, ck = checklistSection(kind, rep);
  // Titre conservé (« Annexe B. … » en format thèse) ; seul le nom de la grille change si l'auteur corrige le type d'étude
  if (ck) { if (g._ckName && ck._ckName && g._ckName !== ck._ckName) g.title = g.title.replace(g._ckName, ck._ckName); g._ckName = ck._ckName; g.blocks = ck.blocks; }
  const grid = (ck && ck._ckName) || g._ckName || '';
  // Méthodes : phrase sur les recommandations suivies selon la grille actuelle, puis la déclaration du type d'étude
  const M = rep.sections.find(s => s.role === 'methods'), R = etudeReportingSentence(kind, rep), dec = etudeDeclText(rep, kind, grid);
  if (M && M.blocks) { /* copies : les blocs dépliés peuvent être ceux de _src */ M.blocks = M.blocks.map(b => typeof b.p === 'string' ? Object.assign({}, b, { p: b.p.replace(ETUDE_DECL_RE, '') }) : b);
    let b = M.blocks.find(b => typeof b.p === 'string' && ETUDE_SENT_RE.test(b.p));
    if (b && R && ETUDE_REFK.includes(R.ref) && ['STROBE', 'STARD', 'CONSORT', 'TREND', 'RECORD'].includes(grid)) b.p = b.p.replace(ETUDE_SENT_RE, R.p);
    if (!b) b = M.blocks.find(b => typeof b.p === 'string' && grid && b.p.includes(grid.split(' ')[0])) || M.blocks.filter(b => typeof b.p === 'string' && !b._soft).slice(-1)[0];
    if (b) b.p = b.p.replace(/\s*$/, '') + ' ' + dec; }
  // Références : la référence de la grille suit le type d'étude (on ne retire que celle que la phrase avait ajoutée)
  // Références des grilles : celle de la grille appliquée est ajoutée ; une autre n'est gardée que si le texte la cite encore (premier auteur)
  if (R && ETUDE_REFK.includes(R.ref) && rep.refKeys && rep._refBuild && rep._refBlock) { const T = etudeText(rep), AU = { strobe: 'von elm', stard: 'bossuyt', consort25: 'hopewell', trend: 'des jarlais', record: 'benchimol' };
    const keys = rep.refKeys.filter(k => k === R.ref || !ETUDE_REFK.includes(k) || T.includes(AU[k])), nk = keys.includes(R.ref) ? keys : keys.concat([R.ref]);
    if (nk.join() !== rep.refKeys.join()) { rep.refKeys = nk; try { rep._refBlock.ul = rep._refBuild(); } catch (e) { console.warn(e); } } }
  const P = etudePlan(rep, kind), txt = etudeMissText(P), dsc = rep.sections.find(s => s.title === L('Éléments pour la discussion', 'Points for discussion'));
  if (dsc) { dsc.blocks = (dsc.blocks || []).filter(b => !b._plan); if (txt) dsc.blocks.push({ p: txt, _plan: true }); } }
// Correction d'un clic, dans la barre du format académique (à l'écran seulement, hors Word et PDF)
function etudeFixHTML(rep) { const g = rep && rep.sections.find(s => s._k === 'grid' && s._ckKind); if (!g) return ''; const cur = etudeOf(rep, g._ckKind);
  return `<label>${L('Type d\'étude (corriger si besoin)', 'Study design (correct if needed)')} <select class="acEtude" title="${L('Change la grille, la phrase des Méthodes et les analyses attendues', 'Changes the checklist, the Methods sentence and the expected analyses')}"><option value="none"${cur ? '' : ' selected'}>${L('non précisé', 'not stated')}</option>${Object.entries(ETUDES()).map(([k, v]) => `<option value="${k}"${k === cur ? ' selected' : ''}>${v.lab} (${ETUDE_GRID_FULL[v.grid] || v.grid})</option>`).join('')}</select></label>`; }
function etudeFixApply(rep, v) { rep._etude = v; rep._etudeFix = true;
  // Hors calculateurs, la correction est aussi gardée dans le cadre du document, pour les rapports suivants
  if (!rep._etudeTool) try { const F = getFrame(); F.etude = v === 'none' ? '' : v; localStorage.setItem('palu_frame', JSON.stringify(F)); } catch (e) { } }
