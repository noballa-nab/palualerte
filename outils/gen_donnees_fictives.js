// PaluAlerte : génération des fichiers de données FICTIVES utilisés pour les essais du rapport académique.
// Les valeurs sont tirées au hasard avec une graine fixe : relancer le script redonne exactement les mêmes fichiers.
// Aucune donnée réelle : les associations sont fixées à l'avance pour exercer les tests.
// Usage : node outils/gen_donnees_fictives.js
const fs = require('fs'), path = require('path'), ROOT = path.join(__dirname, '..');
let s = 20261216; const rnd = () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const nrm = () => Math.sqrt(-2 * Math.log(rnd() + 1e-12)) * Math.cos(2 * Math.PI * rnd()), pick = (vals, w) => { const u = rnd() * w.reduce((a, b) => a + b, 0); let c = 0; for (let i = 0; i < vals.length; i++) { c += w[i]; if (u < c) return vals[i]; } return vals[vals.length - 1]; };
const pois = l => { let k = 0, p = Math.exp(-l), c = p; const u = rnd(); while (u > c && k < 50) { k++; p *= l / k; c += p; } return k; }, miss = (v, p) => rnd() < p ? '' : v;

/* Étude fictive : césariennes dans une maternité (484 dossiers) */
const MOTIFS = ['Dystocie', 'Souffrance fœtale', 'Utérus cicatriciel', 'Présentation anormale', 'Pré-éclampsie', 'Autre', 'Non précisé'], WM = [30, 22, 18, 11, 8, 6, 5];
const rows = [];
for (let i = 1; i <= 484; i++) {
  const age = Math.round(Math.min(46, Math.max(15, 27 + 6 * nrm()))), parite = Math.min(9, pois(age > 30 ? 3 : 1.6)), cic = rnd() < 0.26 ? 'Oui' : 'Non', nuit = rnd() < 0.38 ? 'Nuit' : 'Jour';
  const urg = rnd() < (cic === 'Oui' ? 0.45 : 0.72) ? 'En urgence' : 'Programmée', prov = rnd() < 0.58 ? 'Urbain' : 'Rural';
  const instr = pick(['Aucun', 'Primaire', 'Secondaire', 'Supérieur'], prov === 'Urbain' ? [22, 26, 34, 18] : [48, 30, 17, 5]);
  const lp = -1.35 + 0.95 * (cic === 'Oui') + 0.48 * (nuit === 'Nuit') + 0.25 * (urg === 'En urgence'), sansInd = rnd() < 1 / (1 + Math.exp(-lp));
  const motif = cic === 'Oui' && rnd() < 0.55 ? 'Utérus cicatriciel' : pick(MOTIFS, WM), dossier = rnd() < 0.72 ? motif : pick(MOTIFS, WM);
  const poids = Math.round((3100 + 480 * nrm() - (urg === 'En urgence' ? 90 : 0)) / 10) * 10, sejour = 3 + pois(1.2) + (rnd() < 0.1 ? 2 + pois(3) : 0);
  const cout = Math.round(Math.exp(Math.log(450000) + 0.55 * nrm() + (prov === 'Urbain' ? 0.15 : 0)) / 5000) * 5000, apgar = Math.max(0, Math.min(10, 10 - pois(urg === 'En urgence' ? 1.8 : 0.9)));
  rows.push([`C${String(i).padStart(3, '0')}`, miss(age, 0.02), miss(parite, 0.01), cic, miss(nuit, 0.03), urg, prov, miss(instr, 0.02), sansInd ? 'Non' : 'Oui', motif, miss(dossier, 0.02), miss(poids, 0.04), sejour, miss(cout, 0.06), apgar]);
}
// Colonnes ajoutées pour l'étape A2 (seconde graine : les colonnes précédentes restent identiques) :
// satisfaction (échelle ordonnée, formes féminines), moyens de paiement (choix multiple Kobo, codes séparés par des espaces),
// difficultés (choix multiple Kobo exporté en colonnes « question/option » valant 0 ou 1)
s = 20261217;
const SATIS = ['Pas du tout satisfaite', 'Peu satisfaite', 'Moyennement satisfaite', 'Satisfaite', 'Très satisfaite'], PAY = [['especes', 0.8], ['mobile_money', 0.35], ['assurance', 0.1], ['tiers', 0.2]];
rows.forEach(r => { const sat = pick(SATIS, [6, 14, 25, 35, 20]); let pay = PAY.filter(([, p]) => rnd() < p).map(([c]) => c); if (!pay.length) pay = ['especes'];
  const dm = rnd() < 0.03, dif = [0.4, 0.55, 0.3].map(p => dm ? '' : (rnd() < p ? 1 : 0)); r.push(miss(sat, 0.03), miss(pay.join(' '), 0.02), ...dif); });
const head = ['id', 'age', 'parite', 'uterus_cicatriciel', 'moment_intervention', 'type_cesarienne', 'provenance', 'niveau_instruction', 'indication_documentee', 'motif_declare', 'indication_dossier', 'poids_naissance_g', 'duree_sejour_j', 'cout_gnf', 'apgar_5',
  'satisfaction', 'moyens_paiement', 'difficultes/transport', 'difficultes/cout', 'difficultes/attente'];
const csv = [head.join(';')].concat(rows.map(r => r.join(';'))).join('\n') + '\n';
fs.writeFileSync(path.join(ROOT, 'tests', 'donnees_cesarienne_fictives.csv'), csv);
fs.writeFileSync(path.join(ROOT, 'exemples_de_test', 'exemple_cesarienne_fictif.csv'), csv);
console.log(`donnees_cesarienne_fictives.csv : ${rows.length} lignes, ${head.length} colonnes (tests/ et exemples_de_test/)`);

/* Étape B2b : petit fichier stratifié pour les OR de Mantel-Haenszel (troisième graine : les fichiers précédents restent identiques).
   L'effet de l'exposition change d'une strate à l'autre (OR fixés à environ 1 ; 2,5 ; 6,7) : le test de Breslow-Day doit rejeter l'homogénéité. */
s = 20261218;
const STR = [['< 20 ans', 90, -1.6, 0, 0.30], ['20–34 ans', 220, -1.0, 0.9, 0.45], ['≥ 35 ans', 130, -0.4, 1.9, 0.65]], mh = [];
STR.forEach(([st, n, b0, b1, pe]) => { for (let i = 0; i < n; i++) { const ex = rnd() < pe, ev = rnd() < 1 / (1 + Math.exp(-(b0 + b1 * ex))); mh.push([st, ex ? 'Oui' : 'Non', ev ? 'Oui' : 'Non']); } });
fs.writeFileSync(path.join(ROOT, 'tests', 'donnees_mh_fictives.csv'), ['classe_age;exposition;evenement'].concat(mh.map(r => r.join(';'))).join('\n') + '\n');
console.log(`donnees_mh_fictives.csv : ${mh.length} lignes (tests/)`);

/* Étape B3a : enquête fictive avant-après auprès de 300 femmes (quatrième graine : les fichiers précédents restent identiques).
   Format large : paires de colonnes nommées « _avant/_apres » (données appariées) et « _1/_2 » (deux lecteurs ou deux enquêteurs :
   concordance) ; échelles de Likert au féminin, question à choix multiple. Format long : mêmes mesures, une ligne par femme et par temps.
   Effets fixés à l'avance : connaissance des signes de 40 % à 62 % ; score + 2,5 points ; attente (asymétrique) − 15 % ;
   TDR lus par deux lecteurs (accord élevé, « Négatif » dominant : paradoxe du Kappa) ; risque classé par deux enquêteurs (échelle ordonnée) ;
   pression artérielle mesurée par deux infirmières (la seconde mesure 3 mmHg de plus en moyenne). */
s = 20261219;
const SAT_F = ['Pas du tout satisfaite', 'Peu satisfaite', 'Moyennement satisfaite', 'Satisfaite', 'Très satisfaite'], FREQ = ['Jamais', 'Parfois', 'Souvent', 'Toujours'], NIV = ['Faible', 'Moyen', 'Élevé'];
const RAIS = [['cout', 0.45], ['distance', 0.35], ['attente', 0.3], ['accueil', 0.15]], lk = [], lg = [];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), shift = (lv, i, p) => lv[clamp(i + (rnd() < p ? 1 : 0) - (rnd() < p / 4 ? 1 : 0), 0, lv.length - 1)];
for (let i = 1; i <= 300; i++) {
  const age = Math.round(clamp(28 + 7 * nrm(), 15, 49)), zone = rnd() < 0.55 ? 'Urbain' : 'Rural', sat = pick(SAT_F, [5, 12, 28, 37, 18]), freq = pick(FREQ, [10, 25, 35, 30]);
  let rs = RAIS.filter(([, p]) => rnd() < p).map(([c]) => c); const rais = rs.join(' ');
  const cAv = rnd() < 0.40, cAp = cAv ? rnd() < 0.88 : rnd() < 0.45, nAv = pick([0, 1, 2], [45, 38, 17]), nAp = NIV.indexOf(shift(NIV, nAv, 0.45));
  const base = 10 + 3 * nrm(), sAv = Math.round(clamp(base, 0, 20)), sAp = Math.round(clamp(base + 2.5 + 2 * nrm(), 0, 20));
  const att = Math.exp(Math.log(45) + 0.6 * nrm()), aAv = Math.round(att), aAp = Math.round(att * Math.exp(-0.16 + 0.25 * nrm()));
  const tdr = rnd() < 0.14 ? 'Positif' : 'Négatif', t2 = rnd() < 0.94 ? tdr : (tdr === 'Positif' ? 'Négatif' : 'Positif');
  const rk = pick([0, 1, 2], [40, 40, 20]), r2 = clamp(rk + (rnd() < 0.18 ? (rnd() < 0.5 ? 1 : -1) : 0), 0, 2);
  const pa = 125 + 15 * nrm(), p1 = Math.round(pa + 4 * nrm()), p2 = Math.round(pa + 3 + 4 * nrm());
  const id = `F${String(i).padStart(3, '0')}`;
  lk.push([id, age, zone, miss(sat, 0.03), freq, miss(rais, 0.02), cAv ? 'Oui' : 'Non', miss(cAp ? 'Oui' : 'Non', 0.03), NIV[nAv], NIV[nAp], sAv, miss(sAp, 0.03), aAv, aAp, tdr, miss(t2, 0.02), NIV[rk], NIV[r2], p1, miss(p2, 0.03)]);
  const r = lk[lk.length - 1]; lg.push([id, 'Avant', r[6], r[8], r[10], r[12]], [id, 'Après', r[7], r[9], r[11], r[13]]);
}
const headL = ['id', 'age', 'zone', 'satisfaction', 'frequence_moustiquaire', 'raisons_absence', 'connait_signes_avant', 'connait_signes_apres', 'niveau_connaissance_avant', 'niveau_connaissance_apres',
  'score_avant', 'score_apres', 'attente_min_avant', 'attente_min_apres', 'tdr_lecteur_1', 'tdr_lecteur_2', 'risque_enqueteur_1', 'risque_enqueteur_2', 'pas_mmhg_1', 'pas_mmhg_2'];
const csvL = [headL.join(';')].concat(lk.map(r => r.join(';'))).join('\n') + '\n', csvG = ['id;temps;connait_signes;niveau_connaissance;score;attente_min'].concat(lg.map(r => r.join(';'))).join('\n') + '\n';
fs.writeFileSync(path.join(ROOT, 'tests', 'donnees_likert_fictives.csv'), csvL); fs.writeFileSync(path.join(ROOT, 'exemples_de_test', 'exemple_likert_avant_apres_fictif.csv'), csvL);
fs.writeFileSync(path.join(ROOT, 'tests', 'donnees_appariees_long_fictives.csv'), csvG); fs.writeFileSync(path.join(ROOT, 'exemples_de_test', 'exemple_avant_apres_long_fictif.csv'), csvG);
console.log(`donnees_likert_fictives.csv : ${lk.length} lignes ; donnees_appariees_long_fictives.csv : ${lg.length} lignes (tests/ et exemples_de_test/)`);

/* Étape B3b : régression ordinale (cinquième graine : les fichiers précédents restent identiques). 400 femmes fictives, satisfaction à 5 niveaux.
   Modèle générateur : logit P(Y > j) = α_j + 0,7 × (zone urbaine) + 0,03 × (âge − 28) + γ_j × (accueil « Bon »), avec γ_j = 1,8 ; 1,2 ; 0,5 ; 0 :
   « zone » et « âge » respectent les cotes proportionnelles ; l'effet de « accueil » diminue d'un seuil à l'autre (le test de Brant doit le signaler). */
s = 20261220;
const ALPHA = [2.2, 1.0, -0.4, -2.0], GAM = [1.8, 1.2, 0.5, 0], od = [];
for (let i = 1; i <= 400; i++) { const age = Math.round(clamp(28 + 7 * nrm(), 15, 49)), urb = rnd() < 0.5, bon = rnd() < 0.55;
  const pg = ALPHA.map((a, j) => 1 / (1 + Math.exp(-(a + 0.7 * urb + 0.03 * (age - 28) + GAM[j] * bon)))), u = rnd();
  let k = 0; while (k < 4 && u < pg[k]) k++;
  od.push([`S${String(i).padStart(3, '0')}`, miss(age, 0.02), urb ? 'Urbain' : 'Rural', bon ? 'Bon' : 'Mauvais', miss(SAT_F[k], 0.02)]); }
const csvO = ['id;age;zone;accueil;satisfaction'].concat(od.map(r => r.join(';'))).join('\n') + '\n';
fs.writeFileSync(path.join(ROOT, 'tests', 'donnees_ordinales_fictives.csv'), csvO); fs.writeFileSync(path.join(ROOT, 'exemples_de_test', 'exemple_satisfaction_ordinale_fictif.csv'), csvO);
console.log(`donnees_ordinales_fictives.csv : ${od.length} lignes (tests/ et exemples_de_test/)`);

/* Étape D2 bis : enquête fictive à deux degrés (4 strates, 24 grappes) où le milieu urbain manque dans des grappes entières et dans toute
   la strate Sud : sert à vérifier l'estimation sur domaine (plan complet gardé, calcul restreint au sous-groupe, comme subset() de survey) */
s = 20261225;
const STRD = ['Nord', 'Centre', 'Est', 'Sud'], ed = [];
STRD.forEach((st, h) => { for (let g = 1; g <= 6; g++) { const gr = `G${h + 1}${g}`, urb = st !== 'Sud' && g <= 2, wg = (urb ? 1.2 : 2.6) * (1 + 0.15 * h), eff = 0.5 * nrm();
  for (let j = 0; j < 25; j++) { const sexe = rnd() < 0.52 ? 'Femme' : 'Homme', ag = pick(['15-24 ans', '25-49 ans', '50 ans et plus'], [35, 45, 20]);
    const lp = -0.2 + (urb ? 0.9 : 0) + (sexe === 'Femme' ? 0.35 : 0) + eff, moust = rnd() < 1 / (1 + Math.exp(-lp)) ? 'Oui' : 'Non';
    ed.push([`E${String(ed.length + 1).padStart(3, '0')}`, st, gr, (wg * (0.85 + 0.3 * rnd())).toFixed(3), urb ? 'Urbain' : 'Rural', miss(sexe, 0.03), ag, miss(moust, 0.04)]); } } });
fs.writeFileSync(path.join(ROOT, 'tests', 'donnees_enquete_domaines_fictives.csv'), ['id;strate;grappe;poids;milieu;sexe;age_groupe;moustiquaire'].concat(ed.map(r => r.join(';'))).join('\n') + '\n');
console.log(`donnees_enquete_domaines_fictives.csv : ${ed.length} lignes (tests/)`);

/* Délai de consultation (jours) très asymétrique dans trois centres fictifs : exerce le test de Kruskal-Wallis et les comparaisons de Dunn */
s = 20261226;
const kw = [];
['Centre A', 'Centre B', 'Centre C'].forEach((c, k) => { for (let j = 0; j < 32; j++) kw.push([`K${String(kw.length + 1).padStart(3, '0')}`, c, rnd() < 0.5 ? 'Femme' : 'Homme', Math.round(Math.exp(0.6 + 0.45 * k + 0.9 * nrm()))]); });
fs.writeFileSync(path.join(ROOT, 'tests', 'donnees_kruskal_fictives.csv'), ['id;centre;sexe;delai_consultation_j'].concat(kw.map(r => r.join(';'))).join('\n') + '\n');
console.log(`donnees_kruskal_fictives.csv : ${kw.length} lignes (tests/)`);

/* Petite enquête fictive : 3 strates de 2 grappes (3 degrés de liberté pour le plan). Le croisement avec la source d'eau (4 modalités, 4 paramètres)
   et le modèle multivarié n'ont plus aucun degré de liberté : valeur p « non calculable », comme dans R */
s = 20261227;
const pg = [];
['Haute', 'Moyenne', 'Basse'].forEach((st, h) => { for (let g = 1; g <= 2; g++) { const eff = 0.4 * nrm(), wg = 1.5 + h * 0.4 + 0.2 * g;
  for (let j = 0; j < 30; j++) { const sexe = rnd() < 0.5 ? 'Femme' : 'Homme', ag = pick(['15-24 ans', '25-49 ans', '50 ans et plus'], [35, 45, 20]), eau = pick(['Forage', 'Puits', 'Rivière', 'Robinet'], [35, 30, 15, 20]);
    const lp = -0.1 + (sexe === 'Femme' ? 0.4 : 0) + (eau === 'Robinet' ? 0.5 : eau === 'Rivière' ? -0.4 : 0) + eff;
    pg.push([`P${String(pg.length + 1).padStart(3, '0')}`, st, `${st.slice(0, 1)}${g}`, (wg * (0.9 + 0.2 * rnd())).toFixed(3), sexe, ag, eau, rnd() < 1 / (1 + Math.exp(-lp)) ? 'Oui' : 'Non']); } } });
fs.writeFileSync(path.join(ROOT, 'tests', 'donnees_enquete_peu_grappes_fictives.csv'), ['id;strate;grappe;poids;sexe;age_groupe;source_eau;moustiquaire'].concat(pg.map(r => r.join(';'))).join('\n') + '\n');
console.log(`donnees_enquete_peu_grappes_fictives.csv : ${pg.length} lignes (tests/)`);

/* Étape D4b : exemple Éducation du projet guidé, plus 5 items de connaissances notés Oui / Non (score CAP fictif).
   Sert à vérifier que SPSS et Stata recalculent les variables dérivées (score d'échelle, score CAP et niveaux, indice composite et quintiles) */
s = 20261228;
{ const src = fs.readFileSync(path.join(ROOT, 'outils', 'exemples', 'exemple_education_fictif.csv'), 'utf8').replace(/^\ufeff/, '').trim().split(/\r?\n/);
  const out = [src[0] + ';cap1;cap2;cap3;cap4;cap5'].concat(src.slice(1).map(l => { const lat = nrm(); return l + ';' + [0.4, 0.1, -0.2, 0.6, 0].map(b => rnd() < 1 / (1 + Math.exp(-(b + 0.9 * lat))) ? 'Oui' : 'Non').join(';'); }));
  fs.writeFileSync(path.join(ROOT, 'tests', 'donnees_education_cap_fictives.csv'), out.join('\n') + '\n');
  console.log(`donnees_education_cap_fictives.csv : ${out.length - 1} lignes (tests/)`); }

/* Étape D4b : pression artérielle systolique (mmHg, à peu près normale) dans trois centres fictifs aux moyennes et variances différentes :
   exerce l'ANOVA de Welch et les comparaisons de Games-Howell */
s = 20261229;
{ const an = []; [['Centre A', 128, 9], ['Centre B', 134, 13], ['Centre C', 124, 16]].forEach(([c, m, sd]) => { for (let j = 0; j < 36; j++) an.push([`W${String(an.length + 1).padStart(3, '0')}`, c, rnd() < 0.5 ? 'Femme' : 'Homme', (m + sd * nrm()).toFixed(1)]); });
  fs.writeFileSync(path.join(ROOT, 'tests', 'donnees_anova_fictives.csv'), ['id;centre;sexe;pas_mmhg'].concat(an.map(r => r.join(';'))).join('\n') + '\n');
  console.log(`donnees_anova_fictives.csv : ${an.length} lignes (tests/)`); }

/* Étape D4b : données appariées au format large (deux colonnes par mesure) : niveau à trois modalités avant et après (Stuart-Maxwell),
   douleur très asymétrique avant et après (rangs signés de Wilcoxon), diagnostic de deux lecteurs à trois modalités non ordonnées (Kappa simple) */
s = 20261230;
{ const NV = ['Faible', 'Moyen', 'Élevé'], DG = ['Paludisme', 'Typhoïde', 'Autre'], out = [];
  for (let i = 0; i < 80; i++) { const a = pick([0, 1, 2], [45, 35, 20]), b = Math.min(2, Math.max(0, a + (rnd() < 0.45 ? 1 : rnd() < 0.15 ? -1 : 0))), d0 = Math.round(10 * Math.exp(0.9 * nrm())) / 10, d1 = Math.max(0, Math.round(10 * (d0 - Math.exp(0.8 * nrm()) + 0.4)) / 10);
    const g = pick([0, 1, 2], [50, 30, 20]), g2 = rnd() < 0.75 ? g : pick([0, 1, 2], [34, 33, 33]);
    out.push([`L${String(i + 1).padStart(3, '0')}`, rnd() < 0.5 ? 'Femme' : 'Homme', NV[a], NV[b], d0.toFixed(1), d1.toFixed(1), DG[g], DG[g2]].join(';')); }
  fs.writeFileSync(path.join(ROOT, 'tests', 'donnees_appariees_large_fictives.csv'), ['id;sexe;niveau_avant;niveau_apres;douleur_avant;douleur_apres;diag_lecteur1;diag_lecteur2'].concat(out).join('\n') + '\n');
  console.log(`donnees_appariees_large_fictives.csv : ${out.length} lignes (tests/)`); }
