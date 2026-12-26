/* ===== Étape D1 : code R de chaque point du rapport académique et annexe « Code R » =====
   Le code relit le fichier de données d'origine (toutes les colonnes en texte), refait les recodages de l'audit (codes déclarés manquants,
   doublons de l'identifiant), puis recalcule chaque tableau et chaque figure, dans l'ordre du rapport et sous les mêmes numéros.
   Les tableaux sont rangés dans la liste TAB (TAB[["Tableau 3"]]) et les figures dans FIG : la comparaison automatique aux tableaux
   du rapport (tests/essai_code_R.js) et le script complet de l'étape D3 s'en servent.
   Points couverts en D1 : § 5.1 à 5.5 (qualitative, ordonnée, choix multiple, quantitative, échelle) ; les autres points renvoient à l'étape D2. */

const rQ = s => '"' + String(s === undefined || s === null ? '' : s).replace(/\\/g, '\\\\').replace(/"/g, '\\"').replace(/\r?\n/g, '\\n') + '"';
const rVec = a => 'c(' + a.map(rQ).join(', ') + ')';
const rNumV = a => 'c(' + a.map(v => Number.isFinite(+v) ? String(+v) : 'NA').join(', ') + ')';
const rTxt = s => stripTags(String(s === undefined || s === null ? '' : s)).replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/[ \t\r\n]+/g, ' ').trim();  // espaces insécables gardées (séparateur des milliers)
const rCol = c => `donnees[[${rQ(String(c.name !== undefined ? c.name : c.key))}]]`;
// Colonnes calculées par PaluAlerte (scores, indices) : absentes du fichier
const rcComputed = c => !!(c && (c.isScore || c.isIndex));
// Étape D4b : colonne calculée que le code ne sait pas recalculer (aucune à ce jour : scores d'échelle et indices sont recalculés au § 3)
const rcLost = c => rcComputed(c) && !(c.isScore || c.idxInfo);
// Correspondance valeur du fichier → valeur utilisée par PaluAlerte, quand elles diffèrent (libellés de niveaux, codes numériques…)
function rcMap(raw, used) { const m = new Map(); let diff = false; raw.forEach((v, i) => { const u = used[i]; if (u === null || u === undefined) return; const k = String(v).trim(); if (!m.has(k)) m.set(k, String(u)); if (String(u) !== k) diff = true; }); return diff ? m : null; }
const rcMapCode = (m, v = 'x') => m ? `${v} <- unname(c(${[...m].map(([a, b]) => `${rQ(a)} = ${rQ(b)}`).join(', ')})[${v}])\n` : '';

// Données d'un rapport : nom du fichier, séparateur, format, recodages de l'audit
function rcData(rep) { const D = rep && rep._rD; if (!D) return null; const name = D.name || rep.srcFile || 'donnees.csv', A = D._aud || {}, S = typeof audOf === 'function' ? audOf(D) : {};
  const idk = A.dropped && A.dropped.length && typeof audIdKey === 'function' ? audIdKey(D, S) : null, idc = idk && typeof audCol === 'function' ? audCol(D, idk) : null;
  const ov = rep._rcOv || {};  // paquet ZIP (étape D3) : nom du fichier mis dans le paquet
  return { name: ov.name || name, delim: D.delim || ';', xlsx: ov.xlsx === false ? false : /\.xlsx?$|\.ods$/i.test(name), json: !!D.json, recoded: Object.entries(A.recoded || {}).map(([k, r]) => ({ c: D.cols.find(c => c.key === k), codes: r.codes })).filter(r => r.c), id: A.dropped && A.dropped.length && idc ? idc : null }; }

/* Étape D4b : variables calculées par PaluAlerte (score d'échelle, score CAP et niveaux, indice composite et quintiles), recalculées
   à partir des colonnes du fichier et rangées dans donnees, en texte comme les autres colonnes ; leur définition est écrite en commentaire */
function rcValOf(c, vals) { const m = rcMap(c.raw, vals.map(v => Number.isFinite(v) ? String(v) : null)); return m ? `{ x <- trimws(${rCol(c)}); ${rcMapCode(m).trim()}; nombre(x) }` : `nombre(${rCol(c)})`; }
function rcDerived(D) { if (!D || !(D.cols || []).some(rcComputed)) return ''; const out = [`# ${L('3. Variables calculées par PaluAlerte, recalculées ici à partir des colonnes du fichier', '3. Variables computed by PaluAlerte, recomputed here from the file columns')}`];
  const lab = c => rTxt(acadLab(c)), put = (c, v) => `donnees[[${rQ(String(c.name))}]] <- ${v}`;
  (D.scales || []).forEach(e => { if (e.idx) return; const C = e.cols, k = C.length, rev = C.map(c => e.rev.includes(c.name)), inv = `c(${rev.map(b => b ? 'TRUE' : 'FALSE').join(', ')})`;
    const sc = D.cols.find(c => c.key === e.key); if (!sc) return;
    if (e.cap) { const V = C.map(capItem), th = e.cap.thr, labs = e.cap.labs, lv = D.cols.find(c => c.key === e.lk);
      out.push(`# ${L(`Score CAP « ${rTxt(e.nom)} » : items notés 1 (bonne réponse) ou 0 (items inversés : 1 - x) ; score = 100 × somme / ${k} si les ${k} items sont renseignés ; niveaux : < ${th[0]} %, ${th[0]} à < ${th[1]} %, ≥ ${th[1]} %`, `KAP score "${rTxt(e.nom)}": items scored 1 (correct) or 0 (reversed items: 1 - x); score = 100 × sum / ${k} if all ${k} items are answered; levels: < ${th[0]}%, ${th[0]} to < ${th[1]}%, ≥ ${th[1]}%`)}`,
        `M <- cbind(${C.map((c, j) => rcValOf(c, V[j])).join(',\n  ')})`, `inv <- ${inv}; M[, inv] <- 1 - M[, inv]`, `s <- ifelse(rowSums(is.na(M)) == 0, 100 * rowSums(M) / ${k}, NA)`, put(sc, 'ifelse(is.na(s), "", as.character(s))'));
      if (lv) out.push(put(lv, `ifelse(is.na(s), "", ifelse(s < ${th[0]} - 1e-9, ${rQ(labs[0])}, ifelse(s < ${th[1]} - 1e-9, ${rQ(labs[1])}, ${rQ(labs[2])})))`));
      return; }
    out.push(`# ${L(`Score d'échelle « ${rTxt(e.nom)} » : moyenne des ${k} items (items inversés : minimum + maximum observés - x), calculée si au moins la moitié des items sont renseignés`, `Scale score "${rTxt(e.nom)}": mean of the ${k} items (reversed items: observed minimum + maximum - x), computed if at least half of the items are answered`)}`,
      `M <- cbind(${C.map(c => rcValOf(c, c.v)).join(',\n  ')})`, `inv <- ${inv}`, 'for (j in which(inv)) M[, j] <- min(M[, j], na.rm = TRUE) + max(M[, j], na.rm = TRUE) - M[, j]',
      `s <- ifelse(rowSums(!is.na(M)) >= ${k} / 2, rowMeans(M, na.rm = TRUE), NA)`, put(sc, 'ifelse(is.na(s), "", as.character(s))')); });
  const infos = []; D.cols.forEach(c => { if (c.idxInfo && !infos.includes(c.idxInfo)) infos.push(c.idxInfo); });
  infos.forEach(I => { const C = I.keys.map(k => D.cols.find(c => c.key === k)), acp = I.res.method === 'acp', ic = D.cols.find(c => c.key === I.key), qc = I.qKey && D.cols.find(c => c.key === I.qKey);
    out.push(`# ${L(`Indice composite « ${rTxt(I.nom)} » (${acp ? 'premier axe de l\'ACP' : 'moyenne des scores centrés réduits'}) : observations complètes ; composante inversée : minimum + maximum - x ; z = (x - moyenne) / écart-type${acp ? ' ; poids : premier vecteur propre de la matrice de corrélation, de signe choisi pour que la majorité des poids soient positifs' : ''} ; valeur arrondie à 6 décimales${qc ? ' ; quintiles : quantiles de type 7 de l\'indice non arrondi, intervalles fermés à droite' : ''}`,
      `Composite index "${rTxt(I.nom)}" (${acp ? 'first PCA axis' : 'mean of standardised scores'}): complete observations; reversed component: minimum + maximum - x; z = (x - mean) / standard deviation${acp ? '; weights: first eigenvector of the correlation matrix, signed so that most weights are positive' : ''}; value rounded to 6 decimals${qc ? '; quintiles: type 7 quantiles of the unrounded index, right-closed intervals' : ''}`)}`,
      `X <- cbind(${C.map(c => rcValOf(c, idxValues(c))).join(',\n  ')})`, 'ok <- stats::complete.cases(X); X <- X[ok, , drop = FALSE]', `inv <- c(${I.rev.map(b => b ? 'TRUE' : 'FALSE').join(', ')})`,
      'for (j in which(inv)) X[, j] <- min(X[, j]) + max(X[, j]) - X[, j]', 'Z <- scale(X)');
    if (acp) out.push('w <- eigen(stats::cor(X), symmetric = TRUE)$vectors[, 1]', 'if (sum(w < 0) > sum(w > 0) || (sum(w < 0) == sum(w > 0) && sum(w) < 0)) w <- -w', 's <- as.vector(Z %*% w)');
    else out.push('s <- rowMeans(Z)');
    out.push('v <- rep("", nrow(donnees)); v[ok] <- as.character(round(s, 6))', put(ic, 'v'));
    if (qc) out.push('b <- stats::quantile(s, c(0.2, 0.4, 0.6, 0.8), type = 7, names = FALSE)', 'v <- rep("", nrow(donnees)); v[ok] <- paste0("Q", 1 + rowSums(outer(s, b, ">")))', put(qc, 'v')); });
  out.push('rm(list = intersect(c("M", "X", "Z", "w", "s", "b", "v", "ok", "inv"), ls()))');
  return out.join('\n') + '\n'; }

// En-tête commun : paquets, lecture du fichier, fonctions de mise en forme (mêmes arrondis et mêmes séparateurs que le rapport)
// Thème des figures (étape E2), comme dans PaluAlerte : police du texte Word (serif pour Times New Roman, sans sinon), position de la légende ;
// en niveaux de gris, gris du foncé au clair et, au-delà de quatre modalités, hachures (paquet ggpattern)
const rcGray = () => typeof figTheme === 'function' && figTheme().gray;
const rcGrayBars = (n, w, v, extra = '') => `barres_gris(${n}, ${w}, aes(pattern = ${v}, pattern_angle = ${v})${extra})`;
function rcThemeCode() { const T = typeof figTheme === 'function' ? figTheme() : { serif: true, legend: 'bottom', gray: false };
  const out = [`fig_police <- "${T.serif ? 'serif' : 'sans'}"  # ${L('police des figures : celle du texte Word', 'figure font: that of the Word text')}`,
    `${L('theme_rapport', 'theme_rapport')} <- theme_classic(base_size = 11, base_family = fig_police) + theme(legend.position = "${T.legend}")`];
  if (T.gray) out.push(`# ${L('Niveaux de gris : gris du foncé au clair ; au-delà de 4 modalités, les gris ne se distinguent plus : hachures en plus (paquet ggpattern)', 'Greyscale: greys from dark to light; beyond 4 categories greys can no longer be told apart: hatching is added (ggpattern package)')}`,
    'MOTIFS <- c("none", "stripe", "crosshatch", "circle", "stripe", "stripe", "stripe", "crosshatch"); ANGLES <- c(0, 45, 45, 0, 0, -45, 90, 0)',
    `# ${L('inverse = TRUE : modalités affichées dans l\'ordre inverse (barres de haut en bas), motifs dans le même ordre que dans PaluAlerte', 'inverse = TRUE: categories shown in reverse order (bars from top to bottom), patterns in the same order as in PaluAlerte')}`,
    'barres_gris <- function(n, largeur, motif, ..., inverse = FALSE) { if (n <= 4) return(list(geom_col(width = largeur, ...), scale_fill_grey(start = 0.15, end = 0.85)))',
    '  m <- rep_len(MOTIFS, n); a <- rep_len(ANGLES, n); if (inverse) { m <- rev(m); a <- rev(a) }',
    '  list(ggpattern::geom_col_pattern(motif, width = largeur, pattern_fill = "black", pattern_colour = "white", pattern_density = 0.15, pattern_spacing = 0.03, ...),',
    '    ggpattern::scale_pattern_manual(values = m), ggpattern::scale_pattern_angle_manual(values = a), scale_fill_grey(start = 0.15, end = 0.85)) }');
  return out; }
// Couleur fixe d'une figure R en niveaux de gris : gris de même luminance (les quasi-blancs et quasi-noirs restent)
const rcGrayHex = code => code.replace(/"#([0-9a-fA-F]{6})"/g, (m, h) => { const n = parseInt(h, 16), l = Math.round(0.2126 * (n >> 16) + 0.7152 * ((n >> 8) & 255) + 0.0722 * (n & 255));
  if (l > 242 || l < 15) return m; const x = l.toString(16).padStart(2, '0'); return `"#${x}${x}${x}"`; });
function rcPreamble(rep, R, pk) { const fr = aFr(), Dd = rcData(rep), sep = Dd ? (Dd.delim === '\t' ? '\\t' : Dd.delim) : ';', pks = ['ggplot2'].concat(pk || [], rcGray() ? ['ggpattern'] : []), out = [];
  out.push(`# PaluAlerte ${CONFIG.version} : ${L('code R du rapport', 'R code of the report')} « ${rTxt(rep.title)} » (${new Date().toISOString().slice(0, 10)} ; doi:${CONFIG.doi})`,
    `# ${L('Ce code refait chaque point du rapport, dans le même ordre ; les numéros des tableaux et des figures sont ceux du rapport.', 'This code redoes each point of the report, in the same order; table and figure numbers are those of the report.')}`,
    `# ${L(`Placez-le dans le dossier du fichier « ${Dd ? Dd.name : 'donnees.csv'} », puis exécutez-le avec R (version 4.1 ou plus récente).`, `Put it in the folder of the file "${Dd ? Dd.name : 'donnees.csv'}", then run it with R (version 4.1 or later).`)}`,
    `for (p in ${rVec(pks.concat(Dd && Dd.xlsx ? ['readxl'] : [], Dd && Dd.json ? ['jsonlite'] : []))}) if (!requireNamespace(p, quietly = TRUE)) install.packages(p)`, `library(ggplot2)${pk && pk.includes('survey') ? '\nlibrary(survey)' : ''}`, '');
  const fn = Dd ? Dd.name : 'donnees.csv';
  out.push(`# ${L('1. Lecture des données : toutes les colonnes en texte, comme dans PaluAlerte', '1. Reading the data: every column as text, as in PaluAlerte')}`, `FICHIER <- ${rQ(fn)}`);
  if (Dd && Dd.xlsx) out.push('donnees <- as.data.frame(readxl::read_excel(FICHIER, sheet = 1, col_types = "text"), check.names = FALSE)', 'donnees[is.na(donnees)] <- ""');
  else if (Dd && Dd.json) out.push('donnees <- as.data.frame(lapply(jsonlite::fromJSON(FICHIER, flatten = TRUE), as.character), check.names = FALSE)', 'donnees[is.na(donnees)] <- ""');
  else out.push('lignes <- sub("^\\ufeff", "", readLines(FICHIER, encoding = "UTF-8", warn = FALSE))',
    'lignes <- lignes[nzchar(trimws(lignes)) & !startsWith(trimws(lignes), "#")]',
    `donnees <- read.table(text = lignes, sep = "${sep}", header = TRUE, quote = "\\"", colClasses = "character", check.names = FALSE, na.strings = character(0), comment.char = "", strip.white = TRUE, fill = TRUE, encoding = "UTF-8")`);
  if (Dd && (Dd.recoded.length || Dd.id)) { out.push('', `# ${L('2. Audit des données (mêmes décisions que dans PaluAlerte)', '2. Data audit (same decisions as in PaluAlerte)')}`);
    Dd.recoded.forEach(r => out.push(`v <- suppressWarnings(as.numeric(sub(",", ".", gsub("\\\\s", "", ${rCol(r.c)}), fixed = TRUE))); ${rCol(r.c)}[!is.na(v) & v %in% ${rNumV(r.codes)}] <- ""  # ${L('codes déclarés manquants', 'codes declared missing')}`));
    if (Dd.id) out.push(`id <- trimws(${rCol(Dd.id)}); donnees <- donnees[!(duplicated(id) & id != ""), , drop = FALSE]  # ${L('doublons de l\'identifiant : première ligne gardée', 'duplicate identifiers: first row kept')}`); }
  out.push('', `# ${L('Fonctions de mise en forme : arrondi, séparateurs et valeurs p écrits comme dans le rapport', 'Formatting helpers: rounding, separators and p values written as in the report')}`,
    `DEC <- "${fr ? ',' : '.'}"; MIL <- "${fr ? '\\u202f' : ','}"; MANQUANT <- c("", "na", "n/a", ".", "nan", "-", "null", "nd", "ns", "#n/a")`,
    'manquant <- function(v) is.na(v) | tolower(trimws(v)) %in% MANQUANT',
    'nombre <- function(v) { v <- trimws(v); v[manquant(v)] <- NA; suppressWarnings(as.numeric(sub(",", ".", gsub("\\\\s", "", v), fixed = TRUE))) }',
    'fr <- function(x, d = 0) vapply(x, function(v) { if (!is.finite(v)) return("\\u2013"); v <- signif(v, 12); y <- v * 10^d; if (abs(abs(y) - floor(abs(y)) - 0.5) < 1e-9) v <- sign(y) * ceiling(abs(y)) / 10^d',
    '  formatC(v, format = "f", digits = d, big.mark = MIL, decimal.mark = DEC) }, "")',
    'fr_signe <- function(x, d) sub("^-", "\\u2212", fr(x, d))',
    'ic_txt <- function(lo, hi, d = 1) paste0(fr(lo, d), " \\u2013 ", fr(hi, d))',
    `p_txt <- function(p) { if (!is.finite(p)) return("p = \\u2013"); if (p < 0.001) return(paste0("p < ", fr(0.001, 3))); d <- min(3, max(2, 1 - floor(log10(p)))); r <- round(p, d); if (r >= 1) return(paste0("p > ", fr(0.99, 2))); paste0("p = ", fr(r, d)) }`,
    'ic_wilson <- function(k, n) if (n > 0) prop.test(k, n, correct = FALSE)$conf.int else c(NA, NA)',
    ...rcThemeCode(),
    'TAB <- list(); FIG <- list()', '');
  const dv = rcDerived(rep && rep._rD); if (dv) out.push('', dv);
  return out.join('\n'); }

// Plan de sondage (enquête pondérée) : poids, grappes et strates nommés dans le rapport
function rcSvyCode(S) { if (!S || !S.names) return ''; const n = S.names, ids = n.cl ? `~${rcSym(n.cl)}` : '~1', st = n.st ? `, strata = ~${rcSym(n.st)}` : '';
  return `d <- data.frame(x = x0, w = ${n.w ? `nombre(donnees[[${rQ(n.w)}]])${n.dhs ? ' / 1e6' : ''}` : '1'}, g = ${n.cl ? `trimws(donnees[[${rQ(n.cl)}]])` : '1'}, s = ${n.st ? `trimws(donnees[[${rQ(n.st)}]])` : '1'}, stringsAsFactors = FALSE)\n`
    + `d <- d[is.finite(d$w) & d$w > 0${n.cl ? ' & d$g != ""' : ''}, ]  # ${L('plan complet : toutes les observations avec poids', 'full design: every observation with a weight')}${n.cl ? L(' et grappe', ' and cluster') : ''}${S.N > 0 ? `\nd$w <- d$w * ${+S.N} / sum(d$w[!manquant(d$x)])  # ${L('poids ramenés à la taille de la population déclarée', 'weights scaled to the declared population size')}` : ''}\n`
    + `${L('# estimation sur domaine : le plan complet est gardé, le calcul porte sur les réponses renseignées (subset)', '# domain estimation: the full design is kept, the computation is restricted to the answers given (subset)')}\n`
    + `plan <- subset(svydesign(ids = ${n.cl ? '~g' : '~1'}${n.st ? ', strata = ~s' : ''}, weights = ~w, data = d, nest = TRUE), !manquant(x))\n`; }
const rcSym = s => '`' + String(s).replace(/`/g, '') + '`';

// Tableau en R : data.frame de textes, mêmes cellules que le rapport, rangé dans TAB
const rcTabStore = (v, lab) => lab ? `TAB[[${rQ(lab)}]] <- ${v}\ncat("\\n", ${rQ(lab)}, "\\n", sep = "")\nprint(${v}, row.names = FALSE, right = FALSE)\n` : `print(${v}, row.names = FALSE, right = FALSE)\n`;
const rcFigStore = (v, lab) => lab ? `FIG[[${rQ(lab)}]] <- ${v}\nprint(${v})\n` : `print(${v})\n`;
const rcAx = () => rQ(L('Effectif', 'Count'));

// Barres horizontales (§ 5.1 à 5.3) : première modalité en haut, étiquette « n (%) », comme la figure du rapport
function rcBarCode(tabV, nV, colors, lab) { const gr = rcGray() && Array.isArray(colors), fill = gr ? '' : Array.isArray(colors) ? `aes(fill = m), width = 0.6, show.legend = FALSE) + scale_fill_manual(values = setNames(${rVec(colors.map(rcHex))}, names(${tabV})))` : `width = 0.6, fill = "${COL.main}")`;
  return `g <- data.frame(m = factor(names(${tabV}), levels = rev(names(${tabV}))), n = as.vector(${tabV}))\n`
    + `g$etiquette <- paste0(fr(g$n), " (", fr(100 * g$n / ${nV}, 1), "${aFr() ? ' %' : '%'})")\n`
    + (gr ? `fig <- ggplot(g, aes(n, m, fill = m)) + ${rcGrayBars(colors.length, 0.6, 'm', ', show.legend = FALSE, inverse = TRUE')} +\n` : `fig <- ggplot(g, aes(n, m)) + geom_col(${fill} +\n`) + `  geom_text(aes(label = etiquette), hjust = -0.08, family = fig_police, size = 3.3) +\n  scale_x_continuous(expand = expansion(mult = c(0, 0.3))) + labs(x = ${rcAx()}, y = NULL) + theme_rapport\n` + rcFigStore('fig', lab); }
const rcHex = c => { const m = String(c).match(/rgb\((\d+),\s*(\d+),\s*(\d+)\)/); return m ? '#' + m.slice(1).map(v => (+v).toString(16).padStart(2, '0')).join('') : String(c); };

// § 5.1 et 5.2 : variable qualitative (nominale ou ordonnée)
function rcQual(r, T, F) { const c = r.c, S = r.S, out = [], pct = aFr() ? ' %' : '%';
  if (rcLost(c)) return `# ${L('Variable calculée par PaluAlerte (score) : voir le code de l\'échelle.', 'Variable computed by PaluAlerte (score): see the scale code.')}\n`;
  out.push(`x0 <- trimws(${rCol(c)})`);
  if (r.map) out.push(rcMapCode(r.map, 'x0').trim());
  const lv = r.rows.map(q => q.raw), lb = r.rows.map(q => rTxt(q.m));
  if (r.keep) out.push(`x0[!manquant(x0) & !x0 %in% ${rVec(r.keep)}] <- ${rQ(r.oth)}  # ${L('modalités peu fréquentes regroupées', 'infrequent categories grouped')}`);
  if (!S) { out.push('x <- x0[!manquant(x0)]', `tab <- table(factor(x, levels = ${rVec(lv)}, labels = ${rVec(lb)})); n <- sum(tab)`,
      'ic <- t(sapply(as.vector(tab), function(k) ic_wilson(k, n) * 100))');
    out.push(`t1 <- data.frame(a = names(tab), n = fr(as.vector(tab)), p = fr(100 * as.vector(tab) / n, 1), ic = ic_txt(ic[, 1], ic[, 2])${r.cum ? ', cum = fr(pmin(100, 100 * cumsum(as.vector(tab)) / n), 1)' : ''})`,
      `t1 <- rbind(t1, data.frame(a = ${rQ(L('Total', 'Total'))}, n = fr(n), p = fr(100, 1), ic = ""${r.cum ? ', cum = ""' : ''}))`,
      `names(t1) <- ${rVec(r.head.map(rTxt))}`); }
  else { out.push(rcSvyCode(S).trim(), `niveaux <- ${rVec(lv)}; libelles <- ${rVec(lb)}`,
      `est <- t(sapply(niveaux, function(m) { plan <- update(plan, z = as.numeric(x == m)); s <- svymean(~z, plan, deff = ${S.N > 0 ? 'TRUE' : '"replace"'}); ci <- attr(svyciprop(~z, plan, method = "logit"), "ci")`,
      '  c(n = sum(plan$variables$x == m), p = unname(coef(s)), lo = unname(ci[1]), hi = unname(ci[2]), deff = unname(deff(s))) }))',
      'N <- sum(!manquant(d$x)); cum <- cumsum(est[, "p"])',
      `t1 <- data.frame(a = libelles, n = fr(est[, "n"]), p = fr(100 * est[, "p"], 1), ic = ic_txt(100 * est[, "lo"], 100 * est[, "hi"])${r.cum ? ', cum = fr(pmin(100, 100 * cum), 1)' : ''}, deff = fr(est[, "deff"], 2), neff = fr(N / est[, "deff"]))`,
      `t1 <- rbind(t1, data.frame(a = ${rQ(L('Total', 'Total'))}, n = fr(N), p = fr(100, 1), ic = ""${r.cum ? ', cum = ""' : ''}, deff = "", neff = ""))`,
      `names(t1) <- ${rVec(r.head.map(rTxt))}`); }
  out.push(rcTabStore('t1', T).trim());
  if (F) { if (!S) out.push(rcBarCode('tab', 'n', r.colors || null, F).trim());
    else out.push(`g <- data.frame(m = factor(libelles, levels = rev(libelles)), p = 100 * est[, "p"], n = est[, "n"])`, `g$etiquette <- paste0(fr(g$p, 1), "${pct} (n = ", fr(g$n), ")")`,
      rcGray() && Array.isArray(r.colors) ? `fig <- ggplot(g, aes(p, m, fill = m)) + ${rcGrayBars(r.colors.length, 0.6, 'm', ', show.legend = FALSE, inverse = TRUE')} +` : `fig <- ggplot(g, aes(p, m)) + geom_col(width = 0.6, ${Array.isArray(r.colors) ? 'aes(fill = m), show.legend = FALSE) + scale_fill_manual(values = ' + rVec(r.colors.map(rcHex)) + ')' : `fill = "${COL.main}")`} +`,
      `  geom_text(aes(label = etiquette), hjust = -0.08, family = fig_police, size = 3.3) + scale_x_continuous(expand = expansion(mult = c(0, 0.3))) +`,
      `  labs(x = ${rQ(L('Pourcentage pondéré (%)', 'Weighted percentage (%)'))}, y = NULL) + theme_rapport`, rcFigStore('fig', F).trim()); }
  return out.join('\n') + '\n'; }

// § 5.3 : question à choix multiple (une colonne de codes, ou une colonne 0/1 par option)
function rcMulti(r, T, F) { const g = r.g, out = [], opts = r.rows.map(q => q.o), lb = r.rows.map(q => rTxt(q.m));
  if (g.kind === 'b') { out.push(`opt <- list(${opts.map(o => `${rQ(o)} = trimws(${rCol(g.optCol[o])})`).join(', ')})`,
      'repond <- Reduce(`|`, lapply(opt, function(v) !manquant(v)))', 'k <- sapply(opt, function(v) sum(repond & grepl("^(1|true|vrai|oui|yes)$", v, ignore.case = TRUE)))'); }
  else out.push(`x <- trimws(${rCol(g.col)}); repond <- !manquant(x)`, 'codes <- strsplit(x[repond], "[[:space:],;]+")',
    `k <- sapply(${rVec(opts)}, function(o) sum(vapply(codes, function(s) o %in% s, TRUE)))`);
  out.push('N <- sum(repond)', `k <- k[${rVec(opts)}]; names(k) <- ${rVec(lb)}`, 'ic <- t(sapply(k, function(v) ic_wilson(v, N) * 100))',
    't1 <- data.frame(a = names(k), n = fr(k), p = fr(100 * k / N, 1), ic = ic_txt(ic[, 1], ic[, 2]))',
    `t1 <- rbind(t1, data.frame(a = ${rQ(L('Total des citations', 'Total mentions'))}, n = fr(sum(k)), p = "", ic = ""))`, `names(t1) <- ${rVec(r.head.map(rTxt))}`, rcTabStore('t1', T).trim());
  if (F) out.push('tab <- k', rcBarCode('tab', 'N', null, F).trim());
  return out.join('\n') + '\n'; }

// § 5.4 : variable quantitative ; ligne du tableau (fonction desc_quant, partagée avec le tableau de synthèse) et figure
const RC_QFUN = () => `desc_quant <- function(x, nom, dd, montant) {
  x <- x[is.finite(x)]; n <- length(x); m <- mean(x); s <- sd(x); q <- quantile(x, c(0.25, 0.5, 0.75), type = 7)
  mo <- function(k) mean((x - m)^k); g1 <- mo(3) / mo(2)^1.5 * sqrt(n * (n - 1)) / (n - 2)
  g2 <- ((n + 1) * (mo(4) / mo(2)^2 - 3) + 6) * (n - 1) / ((n - 2) * (n - 3))
  fq <- function(v) fr(v, if (montant) 0 else if (abs(v * 10^dd - round(v * 10^dd)) < 1e-9) dd else dd + 1)
  fm <- function(v) fr(v, if (montant) 0 else dd + 1)
  ic_med <- if (n >= 6) { k <- max(1, qbinom(0.025, n, 0.5)); xs <- sort(x); paste0(fq(xs[k]), "\\u2013", fq(xs[n - k + 1])) } else "\\u2013"
  sw <- if (n >= 3 && n <= 5000 && diff(range(x)) > 1e-10) shapiro.test(x) else NULL
  data.frame(a = nom, n = fr(n), ms = paste0(fm(m), " (", fm(s), ")"), med = paste0(fq(q[2]), " [", fq(q[1]), "\\u2013", fq(q[3]), "]"), icm = ic_med,
    mm = paste0(fq(min(x)), "\\u2013", fq(max(x))), g1 = fr_signe(g1, 2), g2 = fr_signe(g2, 2),
    sw = if (is.null(sw)) "\\u2013" else paste0("W = ", fr(unname(sw$statistic), 3), "${aSemi()}", p_txt(sw$p.value)), check.names = FALSE)
}`;
function rcQuantRow(r) { return `desc_quant(nombre(${rCol(r.c)}), ${rQ(rTxt(r.name))}, ${r.dd}, ${r.amt ? 'TRUE' : 'FALSE'})`; }
function rcQuant(r, T, F, noTab) { const out = []; if (rcLost(r.c)) return `# ${L('Variable calculée par PaluAlerte (score) : voir le code de l\'échelle.', 'Variable computed by PaluAlerte (score): see the scale code.')}\n`;
  if (!noTab && T) out.push(`t1 <- ${rcQuantRow(r)}`, `names(t1) <- ${rVec(r.head.map(rTxt))}`, rcTabStore('t1', T).trim());
  if (F) { out.push(`x <- nombre(${rCol(r.c)}); x <- x[is.finite(x)]`);
    if (r.isInt) out.push('v <- seq(min(x), max(x)); g <- data.frame(v = v, n = as.vector(table(factor(x, levels = v))))', `g$med <- g$v == ${+r.med}`,
      `fig <- ggplot(g, aes(factor(v), n, fill = med)) + geom_col(width = 0.75, show.legend = FALSE) + scale_fill_manual(values = c("FALSE" = "#9ab3cc", "TRUE" = "${COL.main}")) +`,
      `  labs(x = ${rQ(rTxt(r.name))}, y = ${rcAx()}) + theme_rapport`);
    else out.push(`k <- ${r.nb}; w <- (max(x) - min(x)) / k; if (w == 0) w <- 1; i <- pmin(k - 1, floor((x - min(x)) / w))`,
      'g <- data.frame(centre = min(x) + (0:(k - 1) + 0.5) * w, n = tabulate(i + 1, nbins = k))',
      `fig <- ggplot(g, aes(centre, n)) + geom_col(width = w, fill = "${COL.main}", colour = "white") + labs(x = ${rQ(rTxt(r.name))}, y = ${rcAx()}) + theme_rapport`);
    out.push(rcFigStore('fig', F).trim()); }
  return out.join('\n') + '\n'; }
function rcQuantSynth(r, T) { return `t1 <- rbind(\n  ${r.items.map(rcQuantRow).join(',\n  ')})\nnames(t1) <- ${rVec(r.head.map(rTxt))}\n` + rcTabStore('t1', T); }

// § 5.5 : échelle de plusieurs items (alpha de Cronbach, IC de Feldt, corrélation item-reste, alpha sans l'item)
function rcScale(r, T, F) { const out = [];
  out.push(`items <- list(${r.items.map(it => `${rQ(rTxt(it.lab))} = ${it.map ? `{ x <- trimws(${rCol(it.c)}); ${rcMapCode(it.map).trim()}; nombre(x) }` : `nombre(${rCol(it.c)})`}`).join(',\n  ')})`,
    `inverse <- ${r.items.map(it => it.rev ? 'TRUE' : 'FALSE').length ? 'c(' + r.items.map(it => it.rev ? 'TRUE' : 'FALSE').join(', ') + ')' : 'logical(0)'}`,
    'M <- sapply(seq_along(items), function(j) { v <- items[[j]]; if (inverse[j]) min(v, na.rm = TRUE) + max(v, na.rm = TRUE) - v else v })',
    'M <- M[stats::complete.cases(M), , drop = FALSE]; n <- nrow(M); k <- ncol(M)',
    'alpha <- function(X) { k <- ncol(X); k / (k - 1) * (1 - sum(apply(X, 2, var)) / var(rowSums(X))) }', 'a <- alpha(M)',
    'feldt <- c(1 - (1 - a) * qf(0.975, n - 1, (n - 1) * (k - 1)), 1 - (1 - a) * qf(0.025, n - 1, (n - 1) * (k - 1)))',
    'r_reste <- sapply(1:k, function(j) cor(M[, j], rowSums(M[, -j, drop = FALSE])))',
    'a_sans <- sapply(1:k, function(j) if (k > 2) alpha(M[, -j, drop = FALSE]) else NA)',
    `t1 <- data.frame(a = paste0(names(items), ifelse(inverse, ${rQ(L(' (inversé)', ' (reversed)'))}, "")), n = fr(sapply(items, function(v) sum(is.finite(v)))),`,
    '  ms = sapply(items, function(v) paste0(fr(mean(v, na.rm = TRUE), 2), " (", fr(sd(v, na.rm = TRUE), 2), ")")), r = fr(r_reste, 2), as = fr(a_sans, 3))',
    `names(t1) <- ${rVec(r.head.map(rTxt))}`, rcTabStore('t1', T).trim(),
    `cat(${rQ(L('Alpha de Cronbach = ', "Cronbach's alpha = "))}, fr(a, 3), ${rQ(L(' (IC 95 % de Feldt : ', ' (Feldt 95% CI: '))}, fr(feldt[1], 3), "\\u2013", fr(feldt[2], 3), ")\\n", sep = "")`);
  if (F) out.push(`rep_items <- do.call(rbind, lapply(names(items), function(nm) { v <- items[[nm]]; v <- v[is.finite(v)]; t <- table(v); data.frame(item = nm, reponse = names(t), p = 100 * as.vector(t) / sum(t)) }))`,
    `fig <- ggplot(rep_items, aes(p, factor(item, levels = rev(names(items))), fill = reponse)) + ${rcGray() ? rcGrayBars('length(unique(rep_items$reponse))', 0.65, 'reponse') : 'geom_col(width = 0.65) + scale_fill_brewer(palette = "RdBu", direction = -1)'} +`,
    `  labs(x = ${rQ(L('Pourcentage des réponses (%)', 'Percentage of answers (%)'))}, y = NULL, fill = ${rQ(L('Réponse', 'Answer'))}) + theme_rapport`, rcFigStore('fig', F).trim());
  return out.join('\n') + '\n'; }

/* ===== Étape D2 : analyse bivariée (tableau de synthèse et un point par variable) =====
   Le code R refait chaque croisement avec les mêmes règles de choix des tests que PaluAlerte (effectifs attendus, asymétrie, Shapiro-Wilk). */
const RC_BIV = () => `# Analyse bivariée : fonctions communes (mêmes règles de choix des tests que le rapport)
A_TXT <- ${rQ(L('à', 'to'))}; NONEST <- ${rQ(L('non estimable', 'not estimable'))}; DFLOW <- ${rQ(DFLOW_TXT())}; CI_NC <- ${rQ(DFLOW_CI())}; REF1 <- ${rQ(L('1 (réf.)', '1 (ref.)'))}; PV <- ${rQ(aSemi())}
IC_TXT <- ${rQ(L('IC 95 % : ', '95% CI: '))}; MED_TXT <- ${rQ(L('médiane [EIQ]', 'median [IQR]'))}; MOY_TXT <- ${rQ(L('moyenne ± ET', 'mean ± SD'))}
LETTRE <- c(chi2 = "a", fisher = "b", ffh = "c", wald = "d", t = "e", mw = "f", anova = "g", welchA = "h", kw = "i", pearson = "j", spearman = "k")
CONV <- glm.control(epsilon = 1e-14, maxit = 100)  # ${L('convergence poussée, comme PaluAlerte', 'tight convergence, as in PaluAlerte')}
lettre <- function(t) if (t %in% names(LETTRE)) LETTRE[[t]] else ""
ic_b <- function(lo, hi, d = 2) if (isTRUE(lo < 0 || hi < 0)) paste(fr_signe(lo, d), A_TXT, fr_signe(hi, d)) else paste0(fr_signe(lo, d), "\\u2013", fr_signe(hi, d))
or_txt <- function(or, lo, hi) if (!is.finite(or)) NONEST else if (!is.finite(lo) || !is.finite(hi)) paste0(fr_signe(or, 2), " (", CI_NC, ")") else paste0(fr_signe(or, 2), " (", ic_b(lo, hi), ")")  # ${L('IC non calculable : aucun degré de liberté (plan de sondage)', 'CI not computable: no degrees of freedom (survey design)')}
p_cel <- function(p) sub("^p = ", "", sub("^p ([<>]) ", "\\\\1 ", p_txt(p)))
p_col <- function(p, t) { cel <- if (t == "wald" && !is.finite(p)) DFLOW else p_cel(p); if (nzchar(lettre(t))) paste0(cel, " ^", lettre(t)) else cel }  # ^a : ${L('lettre du test, en exposant dans le rapport', 'test letter, superscript in the report')}
cen <- function(v, np, dk) { if (!length(v)) return("\\u2013"); if (np) { q <- quantile(v, c(0.25, 0.5, 0.75), type = 7); paste0(fr_signe(q[[2]], dk), " [", fr_signe(q[[1]], dk), "\\u2013", fr_signe(q[[3]], dk), "]") }
  else paste0(fr_signe(mean(v), dk), " \\u00b1 ", fr_signe(sd(v), dk)) }
# Asymétrie G1 corrigée (Joanes et Gill, 1998) ; échelle ordinale : 3 à 7 valeurs entières distinctes
asym <- function(v) { n <- length(v); if (n <= 2) return(0); m <- mean(v); mo <- function(k) mean((v - m)^k); mo(3) / mo(2)^1.5 * sqrt(n * (n - 1)) / (n - 2) }
ordinale <- function(v) { u <- unique(v); length(u) >= 3 && length(u) <= 7 && all(u == round(u)) }
# Test non paramétrique si |asymétrie| > 1, ou si un groupe de moins de 15 observations s'écarte de la loi normale (Shapiro-Wilk, p < 0,05)
non_param <- function(gs, sk) { if (isTRUE(abs(sk) > 1)) return(TRUE)
  for (g in gs) if (length(g) >= 3 && length(g) < 15 && diff(range(g)) > 1e-10 && shapiro.test(g)$p.value < 0.05) return(TRUE); FALSE }
mann_whitney <- function(a, b) { w <- suppressWarnings(wilcox.test(a, b, exact = FALSE, correct = TRUE)); w$r <- abs(qnorm(w$p.value / 2)) / sqrt(length(a) + length(b)); w }
d_cohen <- function(a, b) (mean(a) - mean(b)) / sqrt(((length(a) - 1) * var(a) + (length(b) - 1) * var(b)) / (length(a) + length(b) - 2))
games_howell <- function(gs) { k <- length(gs); out <- NULL; for (i in 1:(k - 1)) for (j in (i + 1):k) { vi <- var(gs[[i]]) / length(gs[[i]]); vj <- var(gs[[j]]) / length(gs[[j]])
  df <- (vi + vj)^2 / (vi^2 / (length(gs[[i]]) - 1) + vj^2 / (length(gs[[j]]) - 1)); q <- abs(mean(gs[[i]]) - mean(gs[[j]])) / sqrt((vi + vj) / 2)
  out <- rbind(out, data.frame(a = names(gs)[i], b = names(gs)[j], p = ptukey(q, k, df, lower.tail = FALSE))) }; out }
dunn_holm <- function(gs) { v <- unlist(gs); N <- length(v); r <- rank(v); g <- rep(seq_along(gs), lengths(gs)); mr <- tapply(r, g, mean); tt <- table(v); s2 <- N * (N + 1) / 12 - sum(tt^3 - tt) / (12 * (N - 1)); out <- NULL
  for (i in 1:(length(gs) - 1)) for (j in (i + 1):length(gs)) { z <- (mr[i] - mr[j]) / sqrt(s2 * (1 / length(gs[[i]]) + 1 / length(gs[[j]]))); out <- rbind(out, data.frame(a = names(gs)[i], b = names(gs)[j], p = 2 * pnorm(-abs(z)))) }
  out$p_holm <- p.adjust(out$p, "holm"); out }
# Variable qualitative x variable dépendante binaire : effectifs, % (IC de Wilson ou pondéré), OR brut (régression logistique), test
biv_cat_bin <- function(x, y, niv, lib, nom, P = NULL, tendance = FALSE) {
  ok <- !is.na(y) & x %in% niv; xf <- factor(x[ok], levels = niv, labels = lib); yy <- y[ok]; k <- length(niv)
  n <- as.vector(table(xf)); ev <- as.vector(tapply(yy, xf, sum)); ev[is.na(ev)] <- 0
  if (is.null(P)) { p <- ev / n; ic <- t(sapply(seq_len(k), function(j) ic_wilson(ev[j], n[j]))); fit <- glm(yy ~ xf, family = binomial, control = CONV); q <- qnorm(0.975) }
  else { fit <- svyglm(y ~ x, plan_de(ok, y = y, x = factor(x, levels = niv, labels = lib)), family = quasibinomial()); q <- qt(0.975, fit$df.residual)
    pr <- t(sapply(seq_len(k), function(j) { ci <- svyciprop(~y, plan_de(ok & x == niv[j], y = y), method = "logit"); c(unname(coef(ci)), attr(ci, "ci")) })); p <- pr[, 1]; ic <- pr[, 2:3, drop = FALSE] }
  b <- coef(fit)[-1]; se <- sqrt(diag(vcov(fit)))[-1]; sep <- ev == 0 | ev == n
  orc <- c(REF1, vapply(seq_len(k)[-1], function(j) if (sep[j] || sep[1]) NONEST else or_txt(exp(b[j - 1]), exp(b[j - 1] - q * se[j - 1]), exp(b[j - 1] + q * se[j - 1])), ""))
  tab <- cbind(ev, n - ev); E <- outer(rowSums(tab), colSums(tab)) / sum(tab)
  if (!is.null(P)) { test <- "wald"; ht <- regTermTest(fit, ~x); pv <- as.numeric(ht$p) }
  else { if (min(E) < 5 && k == 2) { test <- "fisher"; ht <- fisher.test(tab) } else if (k > 2 && mean(E < 5) > 0.2) { test <- "ffh"; set.seed(${FFH_SEED}); ht <- fisher.test(tab, simulate.p.value = TRUE, B = ${FFH_B}) }
    else { test <- "chi2"; ht <- suppressWarnings(chisq.test(tab, correct = FALSE)) }; pv <- ht$p.value }
  if (tendance) print(prop.trend.test(ev, n))  # ${L('tendance de Cochran-Armitage (scores 1, 2, 3…)', 'Cochran-Armitage trend (scores 1, 2, 3…)')}
  synth <- rbind(c(nom, "", "", "", p_col(pv, test), ""), cbind(lib, fr(n), paste0(fr(ev), " (", fr(100 * p, 1), ")"), paste0(fr(n - ev), " (", fr(100 * (1 - p), 1), ")"), "", orc))
  detail <- data.frame(a = lib, n = fr(n), ev = fr(ev), p = paste0(fr(100 * p, 1), " (", fr(100 * ic[, 1], 1), "\\u2013", fr(100 * ic[, 2], 1), ")"), or = orc)
  list(p = pv, test = test, test_R = ht, synth = synth, detail = detail, fig = data.frame(m = paste0(lib, " (n = ", fr(n), ")"), p = 100 * p, lo = 100 * ic[, 1], hi = 100 * ic[, 2])) }
# Variable quantitative x variable dépendante binaire : moyenne ou médiane par groupe, test t de Welch ou Mann-Whitney, OR brut pour l'unité lisible
biv_num_bin <- function(x, y, nom, dk, unite, unite_txt, ev_lab, non_lab, P = NULL) {
  ok <- !is.na(y) & is.finite(x); xa <- x; x <- x[ok]; yy <- y[ok]; g1 <- x[yy == 1]; g0 <- x[yy == 0]; sk <- asym(x); np <- isTRUE(abs(sk) > 1); ht <- NULL
  if (is.null(P)) { fit <- glm(yy ~ x, family = binomial, control = CONV); q <- qnorm(0.975) } else { fit <- svyglm(y ~ x, plan_de(ok, y = y, x = xa), family = quasibinomial()); q <- qt(0.975, fit$df.residual) }
  b <- coef(fit)[[2]]; sb <- sqrt(vcov(fit)[2, 2]); ortx <- if (!isTRUE(sb < 8)) NONEST else paste(or_txt(exp(unite * b), exp(unite * (b - q * sb)), exp(unite * (b + q * sb))), unite_txt)
  if (!is.null(P)) { test <- "wald"; pv <- summary(fit)$coefficients[2, 4]; ht <- summary(fit) }
  else if (length(g1) < 2 || length(g0) < 2) { test <- "none"; pv <- NA }
  else { np <- non_param(list(g1, g0), sk); if (!np) { test <- "t"; ht <- t.test(g1, g0) } else { test <- "mw"; ht <- mann_whitney(g1, g0) }; pv <- ht$p.value }
  synth <- rbind(c(paste0(nom, ", ", if (np) MED_TXT else MOY_TXT), fr(length(x)), cen(g1, np, dk), cen(g0, np, dk), p_col(pv, test), ortx))
  detail <- data.frame(a = c(ev_lab, non_lab), n = fr(c(length(g1), length(g0))), ms = c(cen(g1, FALSE, dk), cen(g0, FALSE, dk)), med = c(cen(g1, TRUE, dk), cen(g0, TRUE, dk)))
  list(p = pv, test = test, test_R = ht, synth = synth, detail = detail, box = data.frame(g = factor(rep(c(ev_lab, non_lab), c(length(g1), length(g0))), levels = c(ev_lab, non_lab)), v = c(g1, g0))) }
# Variable qualitative x variable dépendante quantitative : t de Welch (d de Cohen), Mann-Whitney (r), ANOVA de Welch (η²), Kruskal-Wallis (ε²)
biv_cat_num <- function(x, y, niv, lib, nom, dk, sens, P = NULL) {
  ok <- !is.na(y) & x %in% niv; xf <- factor(x[ok], levels = niv, labels = lib); yy <- y[ok]; gs <- split(yy, xf); k <- length(gs); n <- lengths(gs); eff <- ""; ht <- NULL; post <- NULL
  if (any(n < 2)) { test <- "none"; pv <- NA }
  else if (!is.null(P)) { fit <- svyglm(y ~ x, plan_de(ok, y = y, x = factor(x, levels = niv, labels = lib))); ht <- regTermTest(fit, ~x); pv <- as.numeric(ht$p); test <- "wald" }
  else { np <- non_param(gs, Y_SK)
    if (k == 2 && !np) { test <- "t"; ht <- t.test(gs[[2]], gs[[1]]); d <- d_cohen(gs[[2]], gs[[1]])
      eff <- paste0("d = ", fr_signe(abs(d), 2), if (fr_signe(mean(gs[[2]]), DK_Y) != fr_signe(mean(gs[[1]]), DK_Y)) paste0(PV, if (d >= 0) sens[2] else sens[1]) else "") }
    else if (k == 2) { test <- "mw"; ht <- mann_whitney(gs[[2]], gs[[1]]); eff <- paste0("r = ", fr_signe(ht$r, 2)) }
    else if (!np) { test <- "welchA"; ht <- oneway.test(yy ~ xf, var.equal = FALSE); eff <- paste0("\\u03b7\\u00b2 = ", fr_signe(summary(lm(yy ~ xf))$r.squared, 3)); if (ht$p.value < 0.05) post <- games_howell(gs) }
    else { test <- "kw"; ht <- kruskal.test(yy ~ xf); eff <- paste0("\\u03b5\\u00b2 = ", fr_signe(unname(ht$statistic) / (length(yy) - 1), 3)); if (ht$p.value < 0.05) post <- dunn_holm(gs) }
    pv <- ht$p.value }
  synth <- rbind(c(nom, "", "", p_col(pv, test), eff), cbind(lib, fr(n), vapply(gs, cen, "", Y_ASYM, DK_Y), "", ""))
  detail <- data.frame(a = lib, n = fr(n), ms = vapply(gs, cen, "", FALSE, dk), med = vapply(gs, cen, "", TRUE, dk))
  list(p = pv, test = test, test_R = ht, post = post, synth = synth, detail = detail, box = data.frame(g = xf, v = yy)) }
# Deux variables quantitatives : Pearson (IC par la transformation z de Fisher) ou Spearman ; tau-b de Kendall si peu de valeurs distinctes
biv_num_num <- function(x, y, nom, P = NULL) {
  ok <- !is.na(y) & is.finite(x); xa <- x; x <- x[ok]; yy <- y[ok]; xo <- ordinale(x); kd <- NULL
  if (!is.null(P)) { fit <- svyglm(y ~ x, plan_de(ok, y = y, x = xa)); test <- "wald"; pv <- summary(fit)$coefficients[2, 4]; eff <- "\\u2013"; ht <- summary(fit) }
  else { if (!isTRUE(abs(asym(x)) > 1) && !Y_ASYM && !xo && !Y_ORD) { test <- "pearson"; ht <- cor.test(x, yy); eff <- paste0("r = ", fr_signe(ht$estimate, 2), PV, IC_TXT, ic_b(ht$conf.int[1], ht$conf.int[2])) }
    else { test <- "spearman"; ht <- suppressWarnings(cor.test(x, yy, method = "spearman", exact = FALSE)); eff <- paste0("\\u03c1 = ", fr_signe(ht$estimate, 2)) }
    pv <- ht$p.value
    if ((xo && Y_ORD) || min(length(unique(x)), length(unique(yy))) <= 10) { kd <- cor.test(x, yy, method = "kendall", exact = FALSE); eff <- paste0(eff, PV, "\\u03c4b = ", fr_signe(kd$estimate, 2)) } }
  list(p = pv, test = test, test_R = ht, kendall = kd, synth = rbind(c(nom, fr(length(x)), eff, p_col(pv, test), "")), nuage = data.frame(x = x, y = yy)) }
`;
// Colonne d'une variable explicative en R : texte (variable qualitative), nombre, ou option de choix multiple recodée en Oui / Non
function rcBivX(c) { const yes = rQ(L('Oui', 'Yes')), no = rQ(L('Non', 'No'));
  if (c._mc && c._mc.kind === 'b') return `{ v <- trimws(${rCol(c._mc.optCol[c._opt])}); ifelse(manquant(v), "", ifelse(grepl("^(1|true|vrai|oui|yes)$", v, ignore.case = TRUE), ${yes}, ${no})) }`;
  if (c._mc) return `{ v <- trimws(${rCol(c._mc.col)}); ifelse(manquant(v), "", ifelse(vapply(strsplit(v, "[[:space:],;]+"), function(s) ${rQ(c._opt)} %in% s, TRUE), ${yes}, ${no})) }`;
  return B_NUM(c) ? `nombre(${rCol(c)})` : `trimws(${rCol(c)})`; }
// Appel de la fonction R qui correspond au croisement
function rcBivCall(q, o) { const c = q.c, nom = rQ(rTxt(acadLab(c))), P = o.S ? ', P' : '', bin = o.yType === 'bin';
  if (rcLost(c)) return null;
  if (q.kind === 'cat') { const niv = rVec(q.lv), lib = rVec(q.lv.map(l => rTxt(bVal(c, l))));
    if (bin) return `biv_cat_bin(${rcBivX(c)}, y, ${niv}, ${lib}, ${nom}${P}${q.trend ? ', tendance = TRUE' : ''})`;
    const sens = q.lv.map(l => rTxt(L(`valeurs plus élevées en cas de ${bQ(acadLab(c))} = ${bQ(bVal(c, l))}`, `higher values when ${bQ(acadLab(c))} = ${bQ(bVal(c, l))}`)));
    return `biv_cat_num(${rcBivX(c)}, y, ${niv}, ${lib}, ${nom}, dk = ${+o.yDk}, sens = ${rVec(sens)}${P})`; }
  if (bin) { const u = typeof acadUnit === 'function' ? acadUnit(c, q.x) : 1;
    return `biv_num_bin(${rcBivX(c)}, y, ${nom}, dk = ${+q.dk}, unite = ${+u}, unite_txt = ${rQ(rTxt(typeof acadUnitTxt === 'function' ? acadUnitTxt(u) : L('par unité', 'per unit')))}, ev_lab = ${rQ(rTxt(`${o.yLab()} = ${o.evLab()}`))}, non_lab = ${rQ(rTxt(`${o.yLab()} = ${o.nonLab()}`))}${P})`; }
  return `biv_num_num(${rcBivX(c)}, y, ${nom}${P})`; }
// Variable dépendante et plan de sondage (mêmes observations que le rapport)
function rcBivY(o) { const out = [o.yType === 'bin' ? `y_brut <- trimws(${rCol(o.Y)}); y <- ifelse(manquant(y_brut), NA, as.integer(y_brut == ${rQ(o.ev)}))  # 1 = ${rQ(rTxt(o.evLab()))}` : `y <- nombre(${rCol(o.Y)})`];
  const S = o.S, n = S && S.names;
  if (n) out.push(`P <- data.frame(w = ${n.w ? `nombre(donnees[[${rQ(n.w)}]])${n.dhs ? ' / 1e6' : ''}` : '1'}, g = ${n.cl ? `trimws(donnees[[${rQ(n.cl)}]])` : 'seq_len(nrow(donnees))'}, s = ${n.st ? `trimws(donnees[[${rQ(n.st)}]])` : '"1"'}, stringsAsFactors = FALSE)`,
    `B_OK <- is.finite(P$w) & P$w > 0${n.cl ? ' & P$g != ""' : ''}; y[!B_OK] <- NA  # ${L('observations sans poids ou sans grappe : hors du plan', 'observations without weight or cluster: outside the design')}`,
    `options(survey.lonely.psu = "certainty")  # ${L('strate à une seule grappe : aucune contribution à la variance, comme dans PaluAlerte', 'stratum with a single cluster: no contribution to the variance, as in PaluAlerte')}`,
    `# ${L('estimation sur domaine : plan construit sur toutes les observations, puis restreint au sous-groupe ok (subset), comme dans PaluAlerte', 'domain estimation: design built on every observation, then restricted to the subgroup ok (subset), as in PaluAlerte')}`,
    `plan_de <- function(ok, ...) { V <- data.frame(P, ..., stringsAsFactors = FALSE)[B_OK, , drop = FALSE]; subset(svydesign(ids = ${n.cl ? '~g' : '~1'}${n.st ? ', strata = ~s' : ''}, weights = ~w, data = V, nest = TRUE), ok[B_OK]) }`);
  if (o.yType !== 'bin') out.push(`Y_SK <- asym(y[!is.na(y)]); Y_ASYM <- isTRUE(abs(Y_SK) > 1); Y_ORD <- ordinale(y[!is.na(y)]); DK_Y <- ${+o.yDk}`);
  return out.join('\n'); }
// Tableau de synthèse : tous les croisements, puis colonne « p ajusté » (Holm ou Benjamini-Hochberg) si le rapport l'affiche
function rcBivSynth(r, T) { const B = r.B, o = r.o, done = B.res.filter(q => !q.skip && q.test), out = [rcBivY(o), 'BIV <- list()'], pc = B.bin ? 4 : 3;
  done.forEach(q => { const call = rcBivCall(q, o); out.push(call ? `BIV[[${rQ(q.c.key)}]] <- ${call}` : `# ${rTxt(acadLab(q.c))} : ${L('variable calculée par PaluAlerte (score), voir le code de l\'échelle', 'variable computed by PaluAlerte (score), see the scale code')}`); });
  out.push(`p_brut <- vapply(BIV, function(b) as.numeric(b$p), 0)`);
  if (r.pm) out.push(`p_aj <- rep(NA, length(p_brut)); f <- is.finite(p_brut); p_aj[f] <- p.adjust(p_brut[f], ${rQ(r.pm === 'bh' ? 'BH' : 'holm')})  # ${L('méthode retenue dans le rapport', 'method used in the report')}`,
    `t1 <- do.call(rbind, lapply(seq_along(BIV), function(i) { s <- BIV[[i]]$synth; aj <- c(if (is.finite(p_aj[i])) p_cel(p_aj[i]) else "", rep("", nrow(s) - 1)); cbind(s[, 1:${pc + 1}, drop = FALSE], aj, s[, -(1:${pc + 1}), drop = FALSE]) }))`);
  else out.push('t1 <- do.call(rbind, lapply(BIV, function(b) b$synth))');
  out.push(`t1 <- as.data.frame(t1, stringsAsFactors = FALSE); rownames(t1) <- NULL; names(t1) <- ${rVec(r.head.map(rTxt))}`, rcTabStore('t1', T).trim());
  return out.join('\n') + '\n'; }
// Point d'une variable : test détaillé (sortie de R), tableau et figure
function rcBiv(r, T, F) { const q = r.R, o = r.o, k = rQ(q.c.key); if (rcLost(q.c)) return `# ${L('Variable calculée par PaluAlerte (score) : voir le code de l\'échelle.', 'Variable computed by PaluAlerte (score): see the scale code.')}\n`;
  const out = [`res <- BIV[[${k}]]`, `print(res$test_R)${q.kind === 'cat' && o.yType !== 'bin' ? '; if (!is.null(res$post)) print(res$post)' : ''}${q.kind === 'num' && o.yType !== 'bin' ? '; if (!is.null(res$kendall)) print(res$kendall)' : ''}`];
  if (r.head) out.push(`t1 <- res$detail; names(t1) <- ${rVec(r.head.map(rTxt))}`, rcTabStore('t1', T).trim());
  if (F) { if (q.kind === 'cat' && o.yType === 'bin') out.push(`fig <- ggplot(res$fig, aes(m, p)) + geom_errorbar(aes(ymin = lo, ymax = hi), width = 0.15, colour = "${COL.main}") + geom_point(size = 2.5, colour = "${COL.main}") +`,
      `  scale_x_discrete(limits = res$fig$m) + scale_y_continuous(limits = c(0, NA)) + labs(x = NULL, y = ${rQ(rTxt(r.ylab))}) + theme_rapport`);
    else if (q.kind === 'num' && o.yType !== 'bin') out.push(`fig <- ggplot(res$nuage, aes(x, y)) + geom_point(alpha = 0.45, colour = "${COL.main}") + labs(x = ${rQ(rTxt(acadLab(q.c)))}, y = ${rQ(rTxt(o.yLab()))}) + theme_rapport`);
    else out.push(`fig <- ggplot(res$box, aes(g, v)) + geom_boxplot(fill = "#dbe5f0", colour = "${COL.main}", width = 0.5) + labs(x = NULL, y = ${rQ(rTxt(q.kind === 'cat' ? o.yLab() : acadLab(q.c)))}) + theme_rapport`);
    out.push(rcFigStore('fig', F).trim()); }
  return out.join('\n') + '\n'; }

/* ===== Étape D2 : modèle multivarié (logistique, Poisson à variance robuste, Poisson ou binomiale négative, linéaire ; pondéré si plan de sondage) ===== */
const RC_MOD = () => `# Modèle multivarié : fonctions communes
CONV <- glm.control(epsilon = 1e-14, maxit = 100)
p3 <- function(p) if (!is.finite(p)) "\\u2013" else if (p < 0.001) paste0("< ", fr(0.001, 3)) else fr(p, 3)
effet <- function(b, se, q, u, lin) if (lin) c(u * b, u * (b - q * se), u * (b + q * se)) else exp(c(u * b, u * (b - q * se), u * (b + q * se)))
cell_e <- function(e, ne, dl = FALSE) if (ne || !is.finite(e[1]) || (!dl && !all(is.finite(e)))) NONEST else if (dl) paste0(fr_signe(e[1], 2), " (", CI_NC, ")") else paste0(fr_signe(e[1], 2), " (", ic_b(e[2], e[3]), ")")
p_m <- function(p, ne, dl) if (ne) "\\u2013" else if (dl) DFLOW else p3(p)  # ${L('aucun degré de liberté : valeur p non calculable', 'no degrees of freedom: p value not computable')}
# Ajustement d'un modèle : coefficients (sans la constante), erreurs types, valeurs p et quantile de l'IC à 95 %
modele <- function(form, D, fam, robuste = "", P = NULL) {
  if (!is.null(P)) { fit <- svyglm(form, plan_de(P$ok, P$D), family = switch(fam, binomial = quasibinomial(), poisson = quasipoisson(), gaussian())); V <- vcov(fit); df <- fit$df.residual; q <- qt(0.975, df) }
  else { fit <- if (fam == "nb") MASS::glm.nb(form, data = D) else glm(form, family = fam, data = D, control = CONV)
    V <- if (robuste == "") vcov(fit) else sandwich::vcovHC(fit, type = robuste); df <- if (fam == "gaussian") nrow(D) - length(coef(fit)) else Inf; q <- if (is.finite(df)) qt(0.975, df) else qnorm(0.975) }
  b <- coef(fit); se <- sqrt(diag(V)); z <- b / se; p <- if (is.finite(df)) 2 * pt(-abs(z), df) else 2 * pnorm(-abs(z))
  list(fit = fit, b = b[-1], se = se[-1], p = p[-1], q = q, dl = !is.null(P) && !isTRUE(df >= 1)) }
`;
// Colonnes du modèle : variable qualitative (modalité de référence en premier, au plus 12 modalités) ou continue
function rcModel(r, T, F) { const M = r.M, m = r.m, o = r.o, out = [], lin = m.fam === 'gaussian' && !m.robust, fam = m.nb ? 'nb' : m.fam, rob = m.robust ? 'HC0' : m.hc3 ? 'HC3' : '';
  const D = M.design, u = d => d.cat ? 1 : acadUnit(d.c, M.idx.map(i => numv(d.c.raw[i])));
  if (D.some(d => rcLost(d.c))) return `# ${L('Modèle avec une variable calculée par PaluAlerte (score) : voir le code de l\'échelle.', 'Model with a variable computed by PaluAlerte (score): see the scale code.')}\n`;
  out.push(`# ${L('Variable dépendante', 'Outcome')} : ${rTxt(o.yLab())}`, rcBivY({ Y: o.Y, yType: o.fam === 'binomial' ? 'bin' : 'num', ev: o.ev, evLab: o.evLab, S: o.S, yDk: 0 }).split('\n').filter(l => !/^Y_SK/.test(l)).join('\n'));
  if (r.st.need) out.push(`# ${r.st.cur === r.st.reduced ? L(`Moins de 10 événements par paramètre dans le modèle complet : modèle réduit aux variables associées à p < 0,20 en analyse bivariée (ou gardées au titre des hypothèses) ; écartées : ${r.st.dropped.map(c => rTxt(acadLab(c))).join(', ')}`, `Fewer than 10 events per parameter in the full model: model reduced to variables associated at p < 0.20 in bivariate analysis (or kept for the hypotheses); removed: ${r.st.dropped.map(c => rTxt(acadLab(c))).join(', ')}`) : L('Moins de 10 événements par paramètre : modèle complet gardé', 'Fewer than 10 events per parameter: full model kept')}`);
  out.push(`MD <- data.frame(y = y,\n  ${D.map((d, j) => `v${j + 1} = ${d.cat ? `{ x <- ${rcBivX(d.c)}; factor(ifelse(x %in% ${rVec([d.ref].concat(d.lv))}, x, NA), levels = ${rVec([d.ref].concat(d.lv))}) }` : rcBivX(d.c)}`).join(',\n  ')})`,
    `garde <- complete.cases(MD)${o.S ? `; PM <- list(ok = garde, D = MD)  # ${L('plan complet gardé, modèle restreint aux observations complètes (subset)', 'full design kept, model restricted to complete observations (subset)')}` : ''}; MD <- MD[garde, ]  # ${L('observations complètes', 'complete observations')} : n = ${fmt(M.n, 0)}`,
    `VARS <- list(\n  ${D.map((d, j) => d.cat ? `list(v = "v${j + 1}", lab = ${rQ(rTxt(acadLab(d.c)))}, lib = ${rVec([d.ref].concat(d.lv).map(l => rTxt(bVal(d.c, l))))})` : `list(v = "v${j + 1}", lab = ${rQ(rTxt(acadLab(d.c)))}, u = ${+u(d)}, ut = ${rQ(rTxt(acadUnitTxt(u(d))))})`).join(',\n  ')})`,
    `NE <- ${M.terms.length && !m.robust && M.sep.size ? rNumV([...M.sep.keys()].map(k => k + 1)) : 'integer(0)'}  # ${L('termes non estimables (séparation), repérés comme dans le rapport', 'non-estimable terms (separation), identified as in the report')}`,
    `FAM <- ${rQ(fam)}; ROB <- ${rQ(rob)}; LIN <- ${lin ? 'TRUE' : 'FALSE'}; RV <- ${rQ(rTxt((lin ? '0' : '1') + L(' (réf.)', ' (ref.)')))}`,
    `aj <- modele(as.formula(paste("y ~", paste(sapply(VARS, function(v) v$v), collapse = " + "))), MD, FAM, ROB${o.S ? ', PM' : ''})`, 'print(summary(aj$fit))');
  if (M.bp) out.push(`print(lmtest::bptest(lm(y ~ ., data = MD)))  # ${L('Breusch-Pagan studentisé', 'studentized Breusch-Pagan')}`);
  if (M.ic && !m.robust) out.push('cat("AIC =", fr(AIC(aj$fit), 1), " BIC =", fr(BIC(aj$fit), 1), "\\n")');
  out.push(`# ${L('Effets bruts (une variable à la fois, mêmes observations) et ajustés', 'Crude (one variable at a time, same observations) and adjusted effects')}`,
    'lig <- list(); k <- 0; FO <- NULL',
    `for (v in VARS) { cr <- modele(as.formula(paste("y ~", v$v)), MD, ${m.nb ? '"poisson"' : 'FAM'}, ROB${o.S ? ', PM' : ''}); lig[[length(lig) + 1]] <- c(v$lab, "", "", "", "")`,
    '  if (!is.null(v$lib)) lig[[length(lig) + 1]] <- c(v$lib[1], RV, "", RV, "")',
    '  et <- if (is.null(v$lib)) v$ut else v$lib[-1]; uu <- if (is.null(v$lib)) v$u else 1',
    '  for (j in seq_along(et)) { k <- k + 1; ne <- k %in% NE; ea <- effet(aj$b[k], aj$se[k], aj$q, uu, LIN)',
    '    lig[[length(lig) + 1]] <- c(et[j], cell_e(effet(cr$b[j], cr$se[j], cr$q, uu, LIN), ne, cr$dl), p_m(cr$p[j], ne, cr$dl), cell_e(ea, ne, aj$dl), p_m(aj$p[k], ne, aj$dl))',
    '    if (!ne && all(is.finite(ea))) FO <- rbind(FO, data.frame(t = paste0(v$lab, " : ", et[j]), e = ea[1], lo = ea[2], hi = ea[3])) } }',
    `t1 <- as.data.frame(do.call(rbind, lig), stringsAsFactors = FALSE); names(t1) <- ${rVec(r.head.map(rTxt))}`, rcTabStore('t1', T).trim());
  if (F && !lin) out.push(`fig <- ggplot(FO, aes(e, factor(t, levels = rev(t)))) + geom_vline(xintercept = 1, colour = "grey45") + geom_errorbar(aes(xmin = lo, xmax = hi), width = 0.2, orientation = "y", colour = "${COL.main}") + geom_point(shape = 15, size = 2.5, colour = "${COL.main}") +`,
    `  scale_x_log10() + labs(x = ${rQ(rTxt(r.xl))}, y = NULL) + theme_rapport`, rcFigStore('fig', F).trim());
  // Aucun intervalle calculable (séparation, ou aucun degré de liberté avec le plan de sondage) : pas de figure à tracer
  if (F && !lin) { const i = out.findIndex(s => s.startsWith('fig <- ggplot(FO,')); out[i] = `if (is.null(FO)) cat(${rQ(L('Aucun intervalle de confiance calculable : pas de figure.', 'No computable confidence interval: no figure.'))}, "\\n") else {\n` + out[i]; out[out.length - 1] += '\n}'; }
  return out.join('\n') + '\n'; }

/* ===== Étape D2 : régression logistique ordinale (MASS::polr) et test de Brant recalculé à partir des régressions binaires successives ===== */
const RC_ORD = () => `# Régression ordinale : test de Brant (1990) à partir des régressions logistiques binaires successives Y > j
brant <- function(X, yi, J) { p <- ncol(X) - 1; gr <- attr(X, "assign")[-1]
  fits <- lapply(0:(J - 1), function(j) glm.fit(X, as.numeric(yi > j), family = binomial(), control = glm.control(epsilon = 1e-14, maxit = 100)))
  mu <- sapply(fits, function(f) f$fitted.values); Ai <- lapply(1:J, function(j) solve(t(X) %*% (X * (mu[, j] * (1 - mu[, j]))), tol = 1e-300)); V <- matrix(0, p * J, p * J)
  if (any(sapply(Ai, function(A) any(!(sqrt(diag(A))[-1] < 8))))) stop(${rQ(L('séparation dans une régression binaire successive : test de Brant non calculable', 'separation in a successive binary regression: Brant test not computable'))})
  for (j in 1:J) for (l in j:J) { B <- if (j == l) Ai[[j]] else Ai[[j]] %*% (t(X) %*% (X * (mu[, l] - mu[, j] * mu[, l]))) %*% Ai[[l]]
    V[(j - 1) * p + 1:p, (l - 1) * p + 1:p] <- B[-1, -1]; V[(l - 1) * p + 1:p, (j - 1) * p + 1:p] <- t(B[-1, -1]) }
  bs <- unlist(lapply(fits, function(f) f$coefficients[-1]))
  wd <- function(cols) { D <- do.call(rbind, lapply(2:J, function(j) t(sapply(cols, function(m) { r <- rep(0, p * J); r[m] <- 1; r[(j - 1) * p + m] <- -1; r }))))
    d <- D %*% bs; s <- as.numeric(t(d) %*% solve(D %*% V %*% t(D), tol = 1e-300) %*% d); c(chi2 = s, ddl = nrow(D), p = pchisq(s, nrow(D), lower.tail = FALSE)) }
  list(global = wd(1:p), vars = lapply(unique(gr), function(g) wd(which(gr == g))), seuils = matrix(bs, nrow = p)) }
`;
function rcOrd(r, T, F) { const C = r.C, D = C.design, Y = r.Y, out = [];
  if (D.some(d => rcLost(d.c)) || rcLost(Y)) return `# ${L('Variable calculée par PaluAlerte (score) : voir le code de l\'échelle.', 'Variable computed by PaluAlerte (score): see the scale code.')}\n`;
  out.push(`NIV_Y <- ${rVec(r.lvY)}  # ${L('niveaux ordonnés de', 'ordered levels of')} ${rTxt(r.yLab)}`,
    r.num ? `yo <- as.character(nombre(${rCol(Y)}))` : `yo <- trimws(${rCol(Y)}); yo[manquant(yo)] <- NA`,
    `MO <- data.frame(y = factor(yo, levels = NIV_Y, ordered = TRUE),\n  ${D.map((d, j) => `v${j + 1} = ${d.cat ? `{ x <- ${rcBivX(d.c)}; factor(ifelse(x %in% ${rVec([d.ref].concat(d.lv))}, x, NA), levels = ${rVec([d.ref].concat(d.lv))}) }` : rcBivX(d.c)}`).join(',\n  ')})`,
    `MO <- MO[complete.cases(MO), ]  # n = ${fmt(C.n, 0)}`,
    `po <- MASS::polr(y ~ ., data = MO, Hess = TRUE, control = list(reltol = 1e-14, maxit = 1000)); print(summary(po))`,
    `b <- coef(po); se <- sqrt(diag(vcov(po)))[names(b)]; pv <- 2 * pnorm(-abs(b / se)); J <- length(NIV_Y) - 1`,
    `X <- model.matrix(~ ., data = MO[, -1, drop = FALSE]); br <- tryCatch(brant(X, as.integer(MO$y) - 1, J), error = function(e) NULL); if (!is.null(br) && !is.finite(br$global[["chi2"]])) br <- NULL`,
    `if (!is.null(br)) print(br$global)`,
    `VARS <- list(\n  ${D.map((d, j) => d.cat ? `list(lab = ${rQ(rTxt(acadLab(d.c)))}, lib = ${rVec([d.ref].concat(d.lv).map(l => rTxt(bVal(d.c, l))))})` : `list(lab = ${rQ(rTxt(acadLab(d.c)))}, u = ${+C.units[j]}, ut = ${rQ(rTxt(acadUnitTxt(C.units[j])))})`).join(',\n  ')})`,
    `REF <- ${rQ(L(' (réf.)', ' (ref.)'))}; lig <- list(); k <- 0`,
    'for (i in seq_along(VARS)) { v <- VARS[[i]]; lig[[length(lig) + 1]] <- c(v$lab, "", "", rep("", J), if (is.null(br)) "\\u2013" else p3(br$vars[[i]][["p"]]))',
    '  if (!is.null(v$lib)) lig[[length(lig) + 1]] <- c(paste0(v$lib[1], REF), "1", "", rep("1", J), "")',
    '  et <- if (is.null(v$lib)) v$ut else v$lib[-1]; u <- if (is.null(v$lib)) v$u else 1',
    '  for (j in seq_along(et)) { k <- k + 1; ne <- !isTRUE(se[k] < 8) || po$convergence != 0',
    '    lig[[length(lig) + 1]] <- c(et[j], if (ne) NONEST else paste0(fr_signe(exp(u * b[k]), 2), " (", ic_b(exp(u * (b[k] - qnorm(0.975) * se[k])), exp(u * (b[k] + qnorm(0.975) * se[k]))), ")"), if (ne) "\\u2013" else p3(pv[k]),',
    '      if (is.null(br)) rep("", J) else fr_signe(exp(u * br$seuils[k, ]), 2), "") } }',
    `t1 <- as.data.frame(do.call(rbind, lig), stringsAsFactors = FALSE); names(t1) <- ${rVec(r.head.map(rTxt))}`, rcTabStore('t1', T).trim());
  if (F) out.push(`FO <- data.frame(t = names(b), e = exp(b), lo = exp(b - qnorm(0.975) * se), hi = exp(b + qnorm(0.975) * se))`,
    `fig <- ggplot(FO, aes(e, factor(t, levels = rev(t)))) + geom_vline(xintercept = 1, colour = "grey45") + geom_errorbar(aes(xmin = lo, xmax = hi), width = 0.2, orientation = "y", colour = "${COL.main}") + geom_point(shape = 15, size = 2.5, colour = "${COL.main}") + scale_x_log10() + labs(x = ${rQ(L('Rapport de cotes cumulé ajusté (échelle log)', 'Adjusted cumulative odds ratio (log scale)'))}, y = NULL) + theme_rapport`, rcFigStore('fig', F).trim());
  return out.join('\n') + '\n'; }

/* ===== Étape D2 : analyse stratifiée de Mantel-Haenszel (OR de Woolf par strate, OR brut, OR commun, Breslow-Day avec correction de Tarone) ===== */
function rcMH(r, T) { const C = r.C, { ex, st } = C.P, out = [];
  out.push(rcBivY({ Y: r.o.Y, yType: 'bin', ev: r.o.ev, evLab: r.o.evLab, S: null, yDk: 0 }),
    `x <- trimws(${rCol(ex)}); s <- trimws(${rCol(st)})`,
    `ok <- !is.na(y) & x %in% ${rVec([C.E1, C.E0])} & s %in% ${rVec(C.strata.map(q => q.s))}`,
    `TT <- table(factor(x[ok], levels = ${rVec([C.E1, C.E0])}), factor(y[ok], levels = c(1, 0)), factor(s[ok], levels = ${rVec(C.strata.map(q => q.s))}))  # ${L('exposé, puis référence ; événement, puis non-événement ; strates', 'exposed, then reference; event, then non-event; strata')}`,
    `TT <- TT[, , apply(TT, 3, sum) > 1, drop = FALSE]`,
    `woolf <- function(m) { if (any(m == 0)) return(c(NA, NA, NA)); l <- log(m[1, 1] * m[2, 2] / (m[1, 2] * m[2, 1])); s <- sqrt(sum(1 / m)); exp(l + c(0, -1, 1) * qnorm(0.975) * s) }`,
    `breslow_day <- function(T, or) { X <- 0; sa <- 0; se <- 0; sv <- 0; for (k in seq_len(dim(T)[3])) { a <- T[1, 1, k]; n1 <- sum(T[1, , k]); n0 <- sum(T[2, , k]); m1 <- sum(T[, 1, k])`,
    `    e <- uniroot(function(e) e * (n0 - m1 + e) - or * (n1 - e) * (m1 - e), c(max(0, m1 - n0), min(n1, m1)), tol = 1e-13)$root`,
    `    v <- 1 / (1 / e + 1 / (n1 - e) + 1 / (m1 - e) + 1 / (n0 - m1 + e)); X <- X + (a - e)^2 / v; sa <- sa + a; se <- se + e; sv <- sv + v }`,
    `  tar <- X - (sa - se)^2 / sv; c(bd = X, tarone = tar, ddl = dim(T)[3] - 1, p = pchisq(tar, dim(T)[3] - 1, lower.tail = FALSE)) }`,
    `mh <- mantelhaen.test(TT, correct = TRUE); print(mh); bd <- breslow_day(TT, unname(mh$estimate)); print(bd)  # ${L('Breslow-Day avec correction de Tarone', 'Breslow-Day with Tarone\'s correction')}`,
    `ortx <- function(e) if (!is.finite(e[1])) NONEST else paste0(fr_signe(e[1], 2), " (", ic_b(e[2], e[3]), ")")`,
    `pct <- function(a, n) if (n > 0) paste0(fr(a), "/", fr(n), " (", fr(100 * a / n, 1), ")") else "\\u2013"`,
    `lig <- lapply(seq_len(dim(TT)[3]), function(k) { m <- TT[, , k]; c(${rVec(C.strata.map(q => rTxt(bVal(st, q.s))))}[k], fr(sum(m)), pct(m[1, 1], sum(m[1, ])), pct(m[2, 1], sum(m[2, ])), ortx(woolf(m))) })`,
    `P2 <- apply(TT, 1:2, sum); lig[[length(lig) + 1]] <- c(${rQ(L('Ensemble (OR brut)', 'Overall (crude OR)'))}, fr(sum(P2)), pct(P2[1, 1], sum(P2[1, ])), pct(P2[2, 1], sum(P2[2, ])), ortx(woolf(P2)))`,
    `lig[[length(lig) + 1]] <- c(${rQ(L('OR de Mantel-Haenszel', 'Mantel-Haenszel OR'))}, "", "", "", if (bd[["p"]] < 0.05) ${rQ(L('non présenté (hétérogénéité)', 'not shown (heterogeneity)'))} else ortx(c(unname(mh$estimate), mh$conf.int)))`,
    `t1 <- as.data.frame(do.call(rbind, lig), stringsAsFactors = FALSE); names(t1) <- ${rVec(r.head.map(rTxt))}`, rcTabStore('t1', T).trim());
  return out.join('\n') + '\n'; }

/* ===== Étape D2 : données appariées (avant-après) et concordance de deux sources ===== */
const RC_PAIR = () => `# Données appariées : fonctions communes
mcnemar_pa <- function(tab) { b <- tab[1, 2]; c <- tab[2, 1]; m <- b + c; if (m < 25) binom.test(min(b, c), m, 0.5) else mcnemar.test(tab, correct = TRUE) }  # ${L('exact si moins de 25 paires discordantes', 'exact if fewer than 25 discordant pairs')}
stuart_maxwell <- function(tab) { g <- rowSums(tab) + colSums(tab) > 0; tab <- tab[g, g, drop = FALSE]; k <- nrow(tab); d <- (rowSums(tab) - colSums(tab))[-k]
  V <- -(tab + t(tab))[-k, -k, drop = FALSE]; diag(V) <- (rowSums(tab) + colSums(tab) - 2 * diag(tab))[-k]; s <- as.numeric(t(d) %*% solve(V) %*% d); c(chi2 = s, ddl = k - 1, p = pchisq(s, k - 1, lower.tail = FALSE)) }
kappa_cohen <- function(tab, quad = FALSE) { k <- nrow(tab); p <- tab / sum(tab); w <- if (quad) 1 - (outer(1:k, 1:k, "-") / (k - 1))^2 else diag(k)
  po <- sum(w * p); pe <- sum(w * outer(rowSums(p), colSums(p))); c(kappa = (po - pe) / (1 - pe), accord = sum(diag(p)), pabak = (k * sum(diag(p)) - 1) / (k - 1)) }
# ICC(A,1) et ICC(C,1) : modèle à deux facteurs, mesure unique (McGraw et Wong, 1996), IC par la loi F
icc_2 <- function(a, b) { n <- length(a); k <- 2; X <- cbind(a, b); gm <- mean(X); SSR <- k * sum((rowMeans(X) - gm)^2); SSC <- n * sum((colMeans(X) - gm)^2); SST <- sum((X - gm)^2)
  MSR <- SSR / (n - 1); MSC <- SSC / (k - 1); MSE <- (SST - SSR - SSC) / ((n - 1) * (k - 1)); F0 <- MSR / MSE; FL <- F0 / qf(0.975, n - 1, n - 1); FU <- F0 * qf(0.975, n - 1, n - 1)
  iA <- (MSR - MSE) / (MSR + (k - 1) * MSE + k * (MSC - MSE) / n); aa <- k * iA / (n * (1 - iA)); bb <- 1 + k * iA * (n - 1) / (n * (1 - iA))
  v <- (aa * MSC + bb * MSE)^2 / ((aa * MSC)^2 / (k - 1) + (bb * MSE)^2 / ((n - 1) * (k - 1))); FL2 <- qf(0.975, n - 1, v); FU2 <- qf(0.975, v, n - 1)
  list(A = c(iA, n * (MSR - FL2 * MSE) / (FL2 * (k * MSC + (k * n - k - n) * MSE) + n * MSR), n * (FU2 * MSR - MSE) / (k * MSC + (k * n - k - n) * MSE + n * FU2 * MSR)),
    C = c((MSR - MSE) / (MSR + (k - 1) * MSE), (FL - 1) / (FL + k - 1), (FU - 1) / (FU + k - 1))) }
# Bland et Altman (1986, 1999) : biais a - b et limites d'agrément, avec leurs IC
bland_altman <- function(a, b) { d <- a - b; n <- length(d); s <- sd(d); q <- qt(0.975, n - 1); z <- qnorm(0.975); seB <- s / sqrt(n); seL <- s * sqrt(3 / n); bi <- mean(d)
  rbind(biais = c(bi, bi - q * seB, bi + q * seB), inf = c(bi - z * s, bi - z * s - q * seL, bi - z * s + q * seL), sup = c(bi + z * s, bi + z * s - q * seL, bi + z * s + q * seL)) }
`;
// Paires complètes : deux colonnes (format large), ou identifiant + temps + mesure (format long, première ligne gardée pour un même identifiant et un même temps)
function rcPairData(p) { const val = c => B_NUM(c) ? 'nombre' : 'trimws', okF = p.num ? 'is.finite' : '!manquant';
  if (p.src === 'long') return [`id <- trimws(donnees[[${rQ(p.idName)}]]); tt <- trimws(donnees[[${rQ(p.tName)}]]); v <- ${val(p.cA)}(${rCol(p.cA)})`,
    `s <- which(!manquant(id) & tt %in% ${rVec([p.t0, p.t1])}); s <- s[!duplicated(paste(id[s], tt[s], sep = "\\r"))]  # ${L('première ligne gardée', 'first row kept')}`,
    `A <- setNames(v[s][tt[s] == ${rQ(p.t0)}], id[s][tt[s] == ${rQ(p.t0)}]); B <- setNames(v[s][tt[s] == ${rQ(p.t1)}], id[s][tt[s] == ${rQ(p.t1)}])`,
    `ids <- intersect(names(A), names(B)); a <- unname(A[ids]); b <- unname(B[ids]); ok <- ${okF}(a) & ${okF}(b); a <- a[ok]; b <- b[ok]  # n = ${p.a.length} ${L('paires', 'pairs')}`].join('\n');
  return [`a <- ${val(p.cA)}(${rCol(p.cA)}); b <- ${val(p.cB)}(${rCol(p.cB)})`, `ok <- ${okF}(a) & ${okF}(b); a <- a[ok]; b <- b[ok]  # n = ${p.a.length} ${L('paires', 'pairs')}`].join('\n'); }
function rcPair(r, T, F) { const p = r.p, out = [rcPairData(p)], sc = aSemi();
  if (rcLost(p.cA) || rcLost(p.cB)) return `# ${L('Variable calculée par PaluAlerte (score) : voir le code de l\'échelle.', 'Variable computed by PaluAlerte (score): see the scale code.')}\n`;
  if (!p.num) out.push(`NIV <- ${rVec(r.lv)}; LIB <- ${rVec(r.lv.map(l => rTxt(acadVal(p.cA, l))))}`, 'tab <- table(factor(a, levels = NIV), factor(b, levels = NIV)); n <- sum(tab); print(tab)');
  if (p.type === 'evol' && !p.num) { out.push(r.lv.length === 2 ? 'print(mcnemar_pa(tab))' : 'print(stuart_maxwell(tab))',
    `t1 <- data.frame(m = c(LIB, ${rQ(L('Total', 'Total'))}), a = c(paste0(fr(rowSums(tab)), " (", fr(100 * rowSums(tab) / n, 1), ")"), fr(n)), b = c(paste0(fr(colSums(tab)), " (", fr(100 * colSums(tab) / n, 1), ")"), fr(n)))`);
    if (F) out.push(`g <- rbind(data.frame(t = ${rQ(rTxt(p.ta))}, m = LIB, p = 100 * rowSums(tab) / n), data.frame(t = ${rQ(rTxt(p.tb))}, m = LIB, p = 100 * colSums(tab) / n))`,
      `fig <- ggplot(g, aes(p, factor(t, levels = rev(unique(t))), fill = factor(m, levels = rev(LIB)))) + ${rcGray() ? rcGrayBars('length(LIB)', 0.6, 'factor(m, levels = rev(LIB))', ', inverse = TRUE') : 'geom_col(width = 0.6) + scale_fill_brewer(palette = "Blues", direction = -1)'} + labs(x = "%", y = NULL, fill = NULL) + theme_rapport`, rcFigStore('fig', F).trim()); }
  else if (p.type === 'evol') { const dk = r.dk, row = (lab, v) => `c(${rQ(lab)}, fr(length(${v})), paste0(fr_signe(mean(${v}), ${dk}), " \\u00b1 ", fr_signe(sd(${v}), ${dk})), cen(${v}, TRUE, ${dk}))`;
    out.push(`d <- b - a; sk <- asym(d); np <- isTRUE(abs(sk) > 1) || (length(d) < 15 && length(d) >= 3 && diff(range(d)) > 1e-10 && shapiro.test(d)$p.value < 0.05)  # ${L('règle appliquée aux différences', 'rule applied to the differences')}`,
      `print(if (!np) t.test(b, a, paired = TRUE) else suppressWarnings(wilcox.test(round(b - a, 9), exact = FALSE, correct = TRUE)))  # ${L('différences arrondies à 9 décimales : vrais ex aequo reconnus malgré la virgule flottante', 'differences rounded to 9 decimals: true ties recognised despite floating point')}`,
      `t1 <- as.data.frame(rbind(${row(rTxt(p.ta), 'a')}, ${row(rTxt(p.tb), 'b')}, ${row(rTxt(L(`Différence (${p.tb} − ${p.ta})`, `Difference (${p.tb} − ${p.ta})`)), 'd')}), stringsAsFactors = FALSE)`); }
  else if (!p.num) { const ord = r.ord; out.push(`print(kappa_cohen(tab${ord ? ', quad = TRUE' : ''}))${ord ? '; print(kappa_cohen(tab))' : ''}`,
    `t1 <- as.data.frame(rbind(cbind(LIB, matrix(fr(tab), nrow(tab)), fr(rowSums(tab))), c(${rQ(L('Total', 'Total'))}, fr(colSums(tab)), fr(n))), stringsAsFactors = FALSE)`); }
  else { const d1 = r.dk + 1; out.push('ic <- icc_2(a, b); ba <- bland_altman(a, b); print(ic); print(ba)', `ci_l <- function(lab, e, d) c(lab, fr_signe(e[1], d), ic_b(e[2], e[3], d))`,
    `t1 <- as.data.frame(rbind(ci_l("ICC(A,1)", ic$A, 2),${r.C ? ' ci_l("ICC(C,1)", ic$C, 2),' : ''} ci_l(${rQ(rTxt(L(`Biais moyen (${p.la} − ${p.lb})`, `Mean bias (${p.la} − ${p.lb})`)))}, ba["biais", ], ${d1}), ci_l(${rQ(L('Limite d\'agrément inférieure', 'Lower limit of agreement'))}, ba["inf", ], ${d1}), ci_l(${rQ(L('Limite d\'agrément supérieure', 'Upper limit of agreement'))}, ba["sup", ], ${d1})), stringsAsFactors = FALSE)`);
    if (F) out.push(`g <- data.frame(m = (a + b) / 2, d = a - b)`, `fig <- ggplot(g, aes(m, d)) + geom_point(alpha = 0.5, colour = "${COL.main}") + geom_hline(yintercept = ba[, 1], linetype = c("solid", "dashed", "dashed"), colour = c("${COL.main}", "#a32b2b", "#a32b2b")) + labs(x = ${rQ(L('Moyenne des deux mesures', 'Mean of the two measurements'))}, y = ${rQ(rTxt(L(`Différence (${p.la} − ${p.lb})`, `Difference (${p.la} − ${p.lb})`)))}) + theme_rapport`, rcFigStore('fig', F).trim()); }
  out.push(`names(t1) <- ${rVec(r.head.map(rTxt))}`, rcTabStore('t1', T).trim());
  return out.join('\n') + '\n'; }

// Code d'un point, avec ses numéros de tableau et de figure dans le rapport
function rcPoint(pt, T, F) { const c = rcPoint0(pt, T, F); return c && rcGray() ? rcGrayHex(c) : c; }
function rcPoint0(pt, T, F) { const r = pt.r; if (!r) return '';
  try { if (r.k === 'qual') return rcQual(r, T, F); if (r.k === 'multi') return rcMulti(r, T, F); if (r.k === 'quant') return rcQuant(r, T, F, !pt.table);
    if (r.k === 'quantSynth') return rcQuantSynth(r, T); if (r.k === 'scale') return rcScale(r, T, F);
    if (r.k === 'bivSynth') return rcBivSynth(r, T); if (r.k === 'biv') return rcBiv(r, T, F); if (r.k === 'model') return rcModel(r, T, F); if (r.k === 'ord') return rcOrd(r, T, F); if (r.k === 'mh') return rcMH(r, T); if (r.k === 'pair') return rcPair(r, T, F); } catch (e) { console.warn(e); }
  return ''; }

/* ----- Annexe « Code R » ----- */
// Affichée par défaut en thèse et en mémoire ; au choix (oui, non) dans la barre du format académique
const rcWanted = rep => { const v = ACAD.rcode || 'auto'; return v === '1' || (v === 'auto' && ['these', 'memoire'].includes(acadNat(rep))); };
function rcEnsure(rep) { if (!rep || !rep.academic || !rep._rD) return; const S = rep.sections, i = S.findIndex(s => s._k === 'rcode');
  if (!rcWanted(rep)) { if (i >= 0) S.splice(i, 1); return; }
  if (i < 0) S.push({ title: L('Annexe. Code R', 'Appendix. R code'), role: 'annex', _k: 'rcode', blocks: [] }); }
// Points du rapport, dans l'ordre, avec leurs numéros (Tableau n, Figure n)
function rcCollect(rep) { const CN = capNums(rep), lab = (kind, x) => (kind === 'T' ? L('Tableau', 'Table') : 'Figure') + ' ' + x.lab, pid = {}; let nT = 0, nF = 0;
  rep.sections.forEach(s => s.blocks.forEach(b => { if (b.table) { const t = CN.T[nT++]; if (b._pid && t) (pid[b._pid] = pid[b._pid] || { T: null, F: null }).T = lab('T', t); }
    if (b.fig) { const f = CN.F[nF++]; if (b._pid && f) (pid[b._pid] = pid[b._pid] || { T: null, F: null }).F = lab('F', f); } }));
  const pts = []; rep.sections.forEach(s => s.blocks.forEach(b => { if (b.pid && b.h !== undefined && rep._rPts && rep._rPts[b.pid]) pts.push({ pt: rep._rPts[b.pid], num: b.num, h: b.h, nums: pid[b.pid] || {} }); }));
  return pts; }
// Texte complet du code R (annexe et fichier .R)
// Paquets et fonctions communes nécessaires aux points du rapport
const rcNeedSvy = P => P.some(p => p.pt.r && ((p.pt.r.S && p.pt.r.k === 'qual') || (p.pt.r.o && p.pt.r.o.S)));
const rcFuns = P => (P.some(p => p.pt.r && ['quant', 'quantSynth'].includes(p.pt.r.k)) ? RC_QFUN() + '\n\n' : '') + (P.some(p => p.pt.r && ['bivSynth', 'model', 'ord', 'mh', 'pair'].includes(p.pt.r.k)) ? RC_BIV() + '\n' : '') + (P.some(p => p.pt.r && ['model', 'ord'].includes(p.pt.r.k)) ? RC_MOD() + '\n' : '') + (P.some(p => p.pt.r && p.pt.r.k === 'ord') ? RC_ORD() + '\n' : '') + (P.some(p => p.pt.r && p.pt.r.k === 'pair') ? RC_PAIR() + '\n' : '');
const rcPk = P => (rcNeedSvy(P) ? ['survey'] : []).concat(P.some(p => p.pt.r && p.pt.r.k === 'model' && (p.pt.r.m.robust || p.pt.r.m.hc3)) ? ['sandwich'] : [], P.some(p => p.pt.r && ((p.pt.r.k === 'model' && p.pt.r.m.nb) || p.pt.r.k === 'ord')) ? ['MASS'] : [], P.some(p => p.pt.r && p.pt.r.k === 'model' && p.pt.r.M.bp) ? ['lmtest'] : []);
function rcScript(rep) { const P = rcCollect(rep), need = rcPk(P);
  let s = rcPreamble(rep, null, need) + rcFuns(P);
  P.forEach(p => { const code = rcPoint(p.pt, p.nums.T, p.nums.F); const ref = [p.nums.T, p.nums.F].filter(Boolean).join(L(' et ', ' and '));
    s += `# ---- ${p.num ? p.num + ' ' : ''}${rTxt(p.h)}${ref ? ` (${ref})` : ''} ----\n` + (code || `# ${L('Contrôle des données : décisions de l\'audit appliquées à la lecture des données (début du code).', 'Data check: audit decisions applied when reading the data (start of the code).')}\n`) + '\n'; });
  return s; }
// Remplit l'annexe : introduction, en-tête commun, puis un sous-titre et un bloc de code par point
function rcFill(rep) { const sec = rep.sections.find(s => s._k === 'rcode'); if (!sec) return; const P = rcCollect(rep), blocks = [];
  blocks.push({ p: L(`Code R qui refait les analyses de ce rapport à partir du fichier « ${esc(rcData(rep) ? rcData(rep).name : '')} », dans le même ordre et sous les mêmes numéros de tableaux et de figures. Paquets : base R et ggplot2${rcNeedSvy(P) ? ', survey (enquête pondérée)' : ''}. Le bouton « Code R (.R) » de la barre du format académique enregistre ce code dans un fichier prêt à exécuter.`,
    `R code that redoes the analyses of this report from the file "${esc(rcData(rep) ? rcData(rep).name : '')}", in the same order and under the same table and figure numbers. Packages: base R and ggplot2${rcNeedSvy(P) ? ', survey (weighted survey)' : ''}. The "R code (.R)" button of the academic format bar saves this code in a file ready to run.`) });
  blocks.push({ h: L('Lecture des données et fonctions communes', 'Reading the data and common functions'), level: 3 }, { code: (rcPreamble(rep, null, rcPk(P)) + rcFuns(P)).trim() });
  P.forEach(p => { const code = rcPoint(p.pt, p.nums.T, p.nums.F); if (!code) return; const ref = [p.nums.T, p.nums.F].filter(Boolean).join(L(' et ', ' and '));
    blocks.push({ h: `${p.num ? p.num + ' ' : ''}${p.h}${ref ? ` (${ref})` : ''}`, level: 3 }, { code: code.trim() }); });
  const nD2 = P.filter(p => !rcPoint(p.pt, null, null)).length;
  if (nD2) blocks.push({ p: `<i>${L(`${nD2} point(s) du rapport sans code propre (contrôle des données) : les décisions de l'audit sont reprises dans la lecture des données, au début du code.`, `${nD2} point(s) of the report without their own code (data check): the audit decisions are applied when reading the data, at the start of the code.`)}</i>` });
  sec.blocks = blocks; }
/* ===== Étape D3 : analyse_complete.R et dossier sortie_R/ (analyse libre et projet guidé) =====
   Le script complet reprend le code du rapport (mêmes tableaux, mêmes numéros), puis écrit dans sortie_R/ : sortie_console.txt (sink),
   tableaux/*.csv (un fichier par tableau de TAB) et figures/*.png (300 dpi, une par figure de FIG). */
// Fichier de données mis dans le paquet : le texte lu par PaluAlerte, sous son nom s'il s'agit d'un texte délimité (ou d'un JSON),
// sinon (classeur Excel converti, données collées) sous un nom en .csv lu comme texte délimité
function rcPackData(rep) { const D = rep && rep._rD; if (!D || typeof D.text !== 'string' || !D.text) return null; const nm = String(D.name || 'donnees'), safe = s => s.replace(/[\\/:*?"<>|]/g, '_');
  const keep = /\.(csv|txt|tsv)$/i.test(nm) || (D.json && /\.json$/i.test(nm)), name = keep ? safe(nm) : (norm(nm.replace(/\.[a-z0-9]+$/i, '')).slice(0, 40) || 'donnees') + '.csv';
  return { name, text: D.text, ov: { name, xlsx: false } }; }
function rcComplete(rep) { const pk = rcPackData(rep); rep._rcOv = pk ? pk.ov : null; let body; try { body = rcScript(rep); } finally { rep._rcOv = null; }
  const sep = aFr() ? ';' : ',';
  const head = [`# analyse_complete.R : ${L('refait tout le rapport, puis écrit les résultats dans le dossier sortie_R/', 'redoes the whole report, then writes the results to the sortie_R/ folder')}`,
    `# ${L('Utilisation : gardez ce script dans le dossier du fichier de données, puis lancez « Rscript analyse_complete.R » (ou ouvrez-le dans RStudio et cliquez sur « Source »).', 'Use: keep this script in the folder of the data file, then run "Rscript analyse_complete.R" (or open it in RStudio and click "Source").')}`,
    `# ${L('Résultats : sortie_R/sortie_console.txt (tableaux dans l\'ordre et sous les numéros du rapport), sortie_R/tableaux/*.csv, sortie_R/figures/*.png (300 dpi).', 'Results: sortie_R/sortie_console.txt (tables in the order and under the numbers of the report), sortie_R/tableaux/*.csv, sortie_R/figures/*.png (300 dpi).')}`,
    `# ${L('Dossier de travail : celui du script', 'Working folder: the script folder')}`,
    'local({ f <- sub("^--file=", "", grep("^--file=", commandArgs(FALSE), value = TRUE)); if (length(f)) setwd(dirname(normalizePath(f[1]))) })',
    'if (interactive() && requireNamespace("rstudioapi", quietly = TRUE)) try(setwd(dirname(rstudioapi::getSourceEditorContext()$path)), silent = TRUE)',
    `if (!interactive()) grDevices::pdf(NULL)  # ${L('pas de fichier Rplots.pdf : les figures sont écrites dans sortie_R/figures', 'no Rplots.pdf file: figures are written to sortie_R/figures')}`,
    'SORTIE <- "sortie_R"; for (d in file.path(SORTIE, c("tableaux", "figures"))) dir.create(d, recursive = TRUE, showWarnings = FALSE)',
    'sink(file.path(SORTIE, "sortie_console.txt"), split = TRUE)', ''];
  const tail = ['', `# ---- ${L('Écriture des résultats dans sortie_R/', 'Writing the results to sortie_R/')} ----`,
    `nom_fichier <- function(lab) gsub("^_+|_+$", "", gsub("[^A-Za-z0-9]+", "_", lab))  # ${L('« Tableau 2.3 » donne Tableau_2_3', '"Table 2.3" gives Table_2_3')}`,
    `for (lab in names(TAB)) write.table(TAB[[lab]], file.path(SORTIE, "tableaux", paste0(nom_fichier(lab), ".csv")), sep = "${sep}", row.names = FALSE, fileEncoding = "UTF-8", qmethod = "double")`,
    'for (lab in names(FIG)) ggsave(file.path(SORTIE, "figures", paste0(nom_fichier(lab), ".png")), FIG[[lab]], width = 16, height = 11, units = "cm", dpi = 300)',
    `cat("\\n", ${rQ(L('Tableaux écrits : ', 'Tables written: '))}, length(TAB), "${aSemi()}", ${rQ(L('figures écrites : ', 'figures written: '))}, length(FIG), "\\n", sep = "")`,
    'print(sessionInfo())', 'sink()'];
  return head.join('\n') + '\n' + body + tail.join('\n') + '\n'; }
// Paquets ZIP (analyse libre et projet guidé) : pièces communes, dans l'ordre du LISEZMOI
// P : liste de { n : nom du fichier, d : texte ou octets, fr, en : à quoi sert le fichier }
const rcPlanOf = rep => (typeof PRJ === 'object' && PRJ && PRJ.rep && PRJ.rep === rep && PRJ.meta && PRJ.meta.plan) ? PRJ.meta.plan : null;
async function rcPackParts(rep, pk, more) { const P = [], dt = s => typeof dpDate === 'function' ? dpDate(s) : s;
  const word = async (r, what) => { let b = null; try { b = await exportDocx(r, 'x', null, { blob: true }); } catch (e) { throw new Error(L(`${what} : document Word non produit (${e.message})`, `${what}: Word document not produced (${e.message})`)); } return new Uint8Array(await b.arrayBuffer()); };
  P.push({ n: 'rapport.docx', d: await word(rep, L('Rapport', 'Report')), fr: 'le rapport tel que PaluAlerte l\'a produit (textes, tableaux, figures, annexes), au format Word ; c\'est la référence à laquelle comparer les résultats de R', en: 'the report as PaluAlerte produced it (text, tables, figures, appendices), in Word format; it is the reference against which to compare the R results' });
  const pl = rcPlanOf(rep);
  if (pl && typeof depotPlanOf === 'function') P.push({ n: 'plan_analyse.docx', d: await word(depotPlanOf(pl), L('Plan d\'analyse', 'Analysis plan')), fr: `le plan d'analyse exporté le ${dt(pl.date)} depuis le projet guidé (PaluAlerte ${pl.ver}), refait à l'identique ; ${pl.data ? 'des données étaient déjà chargées à cette date, comme le plan l\'indique' : 'aucune donnée n\'était chargée à cette date'} ; il permet de vérifier que l'analyse suit ce qui était prévu`, en: `the analysis plan exported on ${dt(pl.date)} from the guided project (PaluAlerte ${pl.ver}), rebuilt identically; ${pl.data ? 'data were already loaded on that date, as the plan states' : 'no data were loaded on that date'}; it shows whether the analysis follows what was planned` });
  P.push({ n: 'analyse_complete.R', d: rcComplete(rep), fr: 'le script R qui refait tout le rapport (mêmes tableaux, mêmes numéros) et écrit les résultats dans le dossier sortie_R/', en: 'the R script that redoes the whole report (same tables, same numbers) and writes the results to the sortie_R/ folder' });
  if (typeof ssFiles === 'function') { const ss = ssFiles(rep);
    P.push({ n: 'analyse.sps', d: ss.sps, fr: 'la syntaxe SPSS des mêmes points (testée avec SPSS 26), avec les valeurs du rapport en commentaire ; les modèles, échelles, données appariées et enquêtes pondérées y sont encore signalés par un renvoi au script R', en: 'the SPSS syntax of the same points (tested with SPSS 26), with the report values in comments; models, scales, paired data and weighted surveys are still flagged there with a pointer to the R script' },
      { n: 'analyse.do', d: ss.do, fr: 'le do-file Stata des mêmes points (testé avec Stata 16) ; chaque résultat à comparer au rapport est écrit sur une ligne « » Tableau | ligne | mesure = valeur »', en: 'the Stata do-file of the same points (tested with Stata 16); each result to compare with the report is written on a "» Table | row | measure = value" line' }); }
  P.push({ n: pk.name, d: pk.text, fr: 'le fichier de données lu par PaluAlerte, sans aucune modification ; le script le lit et refait lui-même les recodages', en: 'the data file read by PaluAlerte, unchanged; the script reads it and redoes the recoding itself' });
  (more || []).forEach(x => P.push(x));
  const D = rep._rD; if (typeof carnetText === 'function' && D && D.name) { try { P.push({ n: 'carnet_decisions.txt', d: carnetText(D.name), fr: 'le carnet des décisions analytiques (recodages, exclusions, choix des tests), daté, à citer dans les Méthodes', en: 'the log of analytic decisions (recoding, exclusions, choice of tests), dated, to cite in the Methods' }); } catch (e) { } }
  return P; }
// LISEZMOI : à quoi sert chaque fichier, puis mode d'emploi
function rcReadme(P) { const d = new Date().toISOString().slice(0, 10), fr = aFr(), plan = P.some(x => x.n === 'plan_analyse.docx');
  const all = P.concat([{ n: 'LISEZMOI.txt', fr: 'ce fichier', en: 'this file' }, { n: 'SHA256SUMS.txt', fr: 'les empreintes SHA-256 de tous les autres fichiers, pour vérifier qu\'aucun n\'a été modifié (commande : sha256sum -c SHA256SUMS.txt)', en: 'the SHA-256 checksums of all the other files, to check that none has been changed (command: sha256sum -c SHA256SUMS.txt)' }]);
  const list = all.map(x => `- ${x.n}${fr ? ' : ' : ': '}${fr ? x.fr : x.en}${fr ? ' ;' : ';'}`).join('\n').replace(/ ?;$/, '.');
  return L(`Paquet de reproductibilité produit par PaluAlerte ${CONFIG.version} (doi : ${CONFIG.doi}) le ${d}.\n\nÀ quoi sert chaque fichier :\n${list}\n${plan ? '' : '\nPas de plan d\'analyse dans ce paquet : il s\'exporte depuis le projet guidé (« Exporter le plan d\'analyse (Word) »), de préférence avant d\'analyser les données.\n'}\nUtilisation :\n1. Décompressez le paquet dans un dossier.\n2. Dans ce dossier, lancez « Rscript analyse_complete.R », ou ouvrez le script dans RStudio et cliquez sur « Source » (R 4.1 ou plus récent ; les paquets manquants sont installés au premier lancement).\n3. Le script crée le dossier sortie_R/ : sortie_console.txt (tableaux dans l'ordre et sous les numéros du rapport, puis description de la session R), tableaux/*.csv (un fichier par tableau : Tableau_2_1.csv correspond au Tableau 2.1 du rapport) et figures/*.png (300 dpi).\n4. Comparez les tableaux de sortie_R/ à ceux de rapport.docx : les chiffres doivent être identiques.\n\nAvant de déposer ce paquet (Zenodo, annexe du mémoire), vérifiez qu'il ne contient aucune donnée individuelle identifiante et que vous avez le droit de partager les données.\n`,
    `Reproducibility package produced by PaluAlerte ${CONFIG.version} (doi: ${CONFIG.doi}) on ${d}.\n\nWhat each file is for:\n${list}\n${plan ? '' : '\nNo analysis plan in this package: it is exported from the guided project ("Export the analysis plan (Word)"), preferably before analysing the data.\n'}\nUse:\n1. Unzip the package into a folder.\n2. In this folder, run "Rscript analyse_complete.R", or open the script in RStudio and click "Source" (R 4.1 or later; missing packages are installed on first run).\n3. The script creates the sortie_R/ folder: sortie_console.txt (tables in the order and under the numbers of the report, then the R session description), tableaux/*.csv (one file per table: Table_2_1.csv matches Table 2.1 of the report) and figures/*.png (300 dpi).\n4. Compare the tables in sortie_R/ with those of rapport.docx: the numbers must be identical.\n\nBefore depositing it, check that it holds no identifying individual data and that you may share the data.\n`); }
// Écrit le ZIP : pièces, LISEZMOI, puis empreintes SHA-256 de tous les fichiers ; renvoie la liste des noms
async function rcZip(P, zipName) { await loadLib('jszip'); const F = P.map(x => ({ n: x.n, d: x.d })); F.push({ n: 'LISEZMOI.txt', d: rcReadme(P) });
  const sums = []; for (const x of F) sums.push(`${await sha256(x.d)}  ${x.n}`); F.push({ n: 'SHA256SUMS.txt', d: sums.join('\n') + '\n' });
  const z = new JSZip(); F.forEach(x => z.file(x.n, x.d)); saveBlob(zipName, await z.generateAsync({ type: 'blob' })); return F.map(x => x.n); }
const rcPackMsg = names => L(`Paquet téléchargé (${names.length} fichiers) : ${names.join(', ')}.`, `Package downloaded (${names.length} files): ${names.join(', ')}.`);
// Paquet ZIP de l'analyse libre : rapport Word, plan d'analyse s'il existe, script complet, données, carnet de décisions, LISEZMOI et empreintes
async function rcPackage(rep) { const pk = rcPackData(rep); if (!pk) throw new Error(L('fichier de données introuvable : rechargez-le, puis relancez l\'analyse', 'data file not found: reload it, then rerun the analysis'));
  await loadLib('jszip'); return rcZip(await rcPackParts(rep, pk), 'analyse_complete_' + norm(rcTxtName(rep)).slice(0, 30) + '.zip'); }

function rcDownload(rep) { const blob = new Blob([rcScript(rep)], { type: 'text/plain;charset=utf-8' }), f = 'analyse_' + norm(rcTxtName(rep)).slice(0, 40) + '.R';
  if (typeof saveBlob === 'function') saveBlob(f, blob); else { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = f; document.body.appendChild(a); a.click(); a.remove(); } }
const rcTxtName = rep => rTxt(rep.title).replace(/^(Rapport d'analyse|Analysis report)\s*:\s*/, '') || 'rapport';
