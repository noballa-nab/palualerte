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
