/* ===== Étape D1 : code R de chaque point du rapport académique et annexe « Code R » =====
   Le code relit le fichier de données d'origine (toutes les colonnes en texte), refait les recodages de l'audit (codes déclarés manquants,
   doublons de l'identifiant), puis recalcule chaque tableau et chaque figure, dans l'ordre du rapport et sous les mêmes numéros.
   Les tableaux sont rangés dans la liste TAB (TAB[["Tableau 3"]]) et les figures dans FIG : la comparaison automatique aux tableaux
   du rapport (tests/essai_code_R.js) et le script complet de l'étape D3 s'en servent.
   Points couverts en D1 : § 5.1 à 5.5 (qualitative, ordonnée, choix multiple, quantitative, échelle) ; les autres points renvoient à l'étape D2. */

const rQ = s => '"' + String(s === undefined || s === null ? '' : s).replace(/\\/g, '\\\\').replace(/"/g, '\\"').replace(/\r?\n/g, '\\n') + '"';
const rVec = a => 'c(' + a.map(rQ).join(', ') + ')';
const rNumV = a => 'c(' + a.map(v => Number.isFinite(+v) ? String(+v) : 'NA').join(', ') + ')';
const rTxt = s => stripTags(String(s === undefined || s === null ? '' : s)).replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/\s+/g, ' ').trim();
const rCol = c => `donnees[[${rQ(String(c.name !== undefined ? c.name : c.key))}]]`;
// Colonnes calculées par PaluAlerte (scores, indices) : absentes du fichier
const rcComputed = c => !!(c && (c.isScore || c.isIndex));
// Correspondance valeur du fichier → valeur utilisée par PaluAlerte, quand elles diffèrent (libellés de niveaux, codes numériques…)
function rcMap(raw, used) { const m = new Map(); let diff = false; raw.forEach((v, i) => { const u = used[i]; if (u === null || u === undefined) return; const k = String(v).trim(); if (!m.has(k)) m.set(k, String(u)); if (String(u) !== k) diff = true; }); return diff ? m : null; }
const rcMapCode = (m, v = 'x') => m ? `${v} <- unname(c(${[...m].map(([a, b]) => `${rQ(a)} = ${rQ(b)}`).join(', ')})[${v}])\n` : '';

// Données d'un rapport : nom du fichier, séparateur, format, recodages de l'audit
function rcData(rep) { const D = rep && rep._rD; if (!D) return null; const name = D.name || rep.srcFile || 'donnees.csv', A = D._aud || {}, S = typeof audOf === 'function' ? audOf(D) : {};
  const idk = A.dropped && A.dropped.length && typeof audIdKey === 'function' ? audIdKey(D, S) : null, idc = idk && typeof audCol === 'function' ? audCol(D, idk) : null;
  return { name, delim: D.delim || ';', xlsx: /\.xlsx?$|\.ods$/i.test(name), json: !!D.json, recoded: Object.entries(A.recoded || {}).map(([k, r]) => ({ c: D.cols.find(c => c.key === k), codes: r.codes })).filter(r => r.c), id: A.dropped && A.dropped.length && idc ? idc : null }; }

// En-tête commun : paquets, lecture du fichier, fonctions de mise en forme (mêmes arrondis et mêmes séparateurs que le rapport)
function rcPreamble(rep, R, pk) { const fr = aFr(), Dd = rcData(rep), sep = Dd ? (Dd.delim === '\t' ? '\\t' : Dd.delim) : ';', pks = ['ggplot2'].concat(pk || []), out = [];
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
    'fr <- function(x, d = 0) vapply(x, function(v) { if (!is.finite(v)) return("\\u2013"); v <- signif(v, 12); y <- v * 10^d; if (abs(y - floor(y) - 0.5) < 1e-9) v <- ceiling(y) / 10^d',
    '  formatC(v, format = "f", digits = d, big.mark = MIL, decimal.mark = DEC) }, "")',
    'fr_signe <- function(x, d) sub("^-", "\\u2212", fr(x, d))',
    'ic_txt <- function(lo, hi, d = 1) paste0(fr(lo, d), " \\u2013 ", fr(hi, d))',
    `p_txt <- function(p) { if (!is.finite(p)) return("p = \\u2013"); if (p < 0.001) return(paste0("p < ", fr(0.001, 3))); d <- min(3, max(2, 1 - floor(log10(p)))); r <- round(p, d); if (r >= 1) return(paste0("p > ", fr(0.99, 2))); paste0("p = ", fr(r, d)) }`,
    'ic_wilson <- function(k, n) if (n > 0) prop.test(k, n, correct = FALSE)$conf.int else c(NA, NA)',
    `${L('theme_rapport', 'theme_rapport')} <- theme_classic(base_size = 11, base_family = "serif")`,
    'TAB <- list(); FIG <- list()', '');
  return out.join('\n'); }

// Plan de sondage (enquête pondérée) : poids, grappes et strates nommés dans le rapport
function rcSvyCode(S) { if (!S || !S.names) return ''; const n = S.names, ids = n.cl ? `~${rcSym(n.cl)}` : '~1', st = n.st ? `, strata = ~${rcSym(n.st)}` : '';
  return `d <- data.frame(x = x0, w = ${n.w ? `nombre(donnees[[${rQ(n.w)}]])${n.dhs ? ' / 1e6' : ''}` : '1'}, g = ${n.cl ? `trimws(donnees[[${rQ(n.cl)}]])` : '1'}, s = ${n.st ? `trimws(donnees[[${rQ(n.st)}]])` : '1'}, stringsAsFactors = FALSE)\n`
    + `d <- d[!manquant(d$x) & is.finite(d$w) & d$w > 0${n.cl ? ' & d$g != ""' : ''}, ]${S.N > 0 ? `\nd$w <- d$w * ${+S.N} / sum(d$w)  # ${L('poids ramenés à la taille de la population déclarée', 'weights scaled to the declared population size')}` : ''}\n`
    + `plan <- svydesign(ids = ${n.cl ? '~g' : '~1'}${n.st ? ', strata = ~s' : ''}, weights = ~w, data = d, nest = TRUE)\n`; }
const rcSym = s => '`' + String(s).replace(/`/g, '') + '`';

// Tableau en R : data.frame de textes, mêmes cellules que le rapport, rangé dans TAB
const rcTabStore = (v, lab) => lab ? `TAB[[${rQ(lab)}]] <- ${v}\nprint(${v}, row.names = FALSE, right = FALSE)\n` : `print(${v}, row.names = FALSE, right = FALSE)\n`;
const rcFigStore = (v, lab) => lab ? `FIG[[${rQ(lab)}]] <- ${v}\nprint(${v})\n` : `print(${v})\n`;
const rcAx = () => rQ(L('Effectif', 'Count'));

// Barres horizontales (§ 5.1 à 5.3) : première modalité en haut, étiquette « n (%) », comme la figure du rapport
function rcBarCode(tabV, nV, colors, lab) { const fill = Array.isArray(colors) ? `aes(fill = m), width = 0.6, show.legend = FALSE) + scale_fill_manual(values = setNames(${rVec(colors.map(rcHex))}, names(${tabV})))` : `width = 0.6, fill = "${COL.main}")`;
  return `g <- data.frame(m = factor(names(${tabV}), levels = rev(names(${tabV}))), n = as.vector(${tabV}))\n`
    + `g$etiquette <- paste0(fr(g$n), " (", fr(100 * g$n / ${nV}, 1), "${aFr() ? ' %' : '%'})")\n`
    + `fig <- ggplot(g, aes(n, m)) + geom_col(${fill} +\n  geom_text(aes(label = etiquette), hjust = -0.08, family = "serif", size = 3.3) +\n  scale_x_continuous(expand = expansion(mult = c(0, 0.3))) + labs(x = ${rcAx()}, y = NULL) + theme_rapport\n` + rcFigStore('fig', lab); }
const rcHex = c => { const m = String(c).match(/rgb\((\d+),\s*(\d+),\s*(\d+)\)/); return m ? '#' + m.slice(1).map(v => (+v).toString(16).padStart(2, '0')).join('') : String(c); };

// § 5.1 et 5.2 : variable qualitative (nominale ou ordonnée)
function rcQual(r, T, F) { const c = r.c, S = r.S, out = [], pct = aFr() ? ' %' : '%';
  if (rcComputed(c)) return `# ${L('Variable calculée par PaluAlerte (score) : voir le code de l\'échelle.', 'Variable computed by PaluAlerte (score): see the scale code.')}\n`;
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
      'N <- nrow(d); cum <- cumsum(est[, "p"])',
      `t1 <- data.frame(a = libelles, n = fr(est[, "n"]), p = fr(100 * est[, "p"], 1), ic = ic_txt(100 * est[, "lo"], 100 * est[, "hi"])${r.cum ? ', cum = fr(pmin(100, 100 * cum), 1)' : ''}, deff = fr(est[, "deff"], 2), neff = fr(N / est[, "deff"]))`,
      `t1 <- rbind(t1, data.frame(a = ${rQ(L('Total', 'Total'))}, n = fr(N), p = fr(100, 1), ic = ""${r.cum ? ', cum = ""' : ''}, deff = "", neff = ""))`,
      `names(t1) <- ${rVec(r.head.map(rTxt))}`); }
  out.push(rcTabStore('t1', T).trim());
  if (F) { if (!S) out.push(rcBarCode('tab', 'n', r.colors || null, F).trim());
    else out.push(`g <- data.frame(m = factor(libelles, levels = rev(libelles)), p = 100 * est[, "p"], n = est[, "n"])`, `g$etiquette <- paste0(fr(g$p, 1), "${pct} (n = ", fr(g$n), ")")`,
      `fig <- ggplot(g, aes(p, m)) + geom_col(width = 0.6, ${Array.isArray(r.colors) ? 'aes(fill = m), show.legend = FALSE) + scale_fill_manual(values = ' + rVec(r.colors.map(rcHex)) + ')' : `fill = "${COL.main}")`} +`,
      `  geom_text(aes(label = etiquette), hjust = -0.08, family = "serif", size = 3.3) + scale_x_continuous(expand = expansion(mult = c(0, 0.3))) +`,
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
function rcQuant(r, T, F, noTab) { const out = []; if (rcComputed(r.c)) return `# ${L('Variable calculée par PaluAlerte (score) : voir le code de l\'échelle.', 'Variable computed by PaluAlerte (score): see the scale code.')}\n`;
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
    `fig <- ggplot(rep_items, aes(p, factor(item, levels = rev(names(items))), fill = reponse)) + geom_col(width = 0.65) + scale_fill_brewer(palette = "RdBu", direction = -1) +`,
    `  labs(x = ${rQ(L('Pourcentage des réponses (%)', 'Percentage of answers (%)'))}, y = NULL, fill = ${rQ(L('Réponse', 'Answer'))}) + theme_rapport`, rcFigStore('fig', F).trim());
  return out.join('\n') + '\n'; }

// Code d'un point, avec ses numéros de tableau et de figure dans le rapport
function rcPoint(pt, T, F) { const r = pt.r; if (!r) return '';
  try { if (r.k === 'qual') return rcQual(r, T, F); if (r.k === 'multi') return rcMulti(r, T, F); if (r.k === 'quant') return rcQuant(r, T, F, !pt.table);
    if (r.k === 'quantSynth') return rcQuantSynth(r, T); if (r.k === 'scale') return rcScale(r, T, F); } catch (e) { console.warn(e); }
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
function rcScript(rep) { const P = rcCollect(rep), need = P.some(p => p.pt.r && p.pt.r.S && p.pt.r.k === 'qual') ? ['survey'] : [];
  let s = rcPreamble(rep, null, need); if (P.some(p => p.pt.r && ['quant', 'quantSynth'].includes(p.pt.r.k))) s += RC_QFUN() + '\n\n';
  P.forEach(p => { const code = rcPoint(p.pt, p.nums.T, p.nums.F); const ref = [p.nums.T, p.nums.F].filter(Boolean).join(L(' et ', ' and '));
    s += `# ---- ${p.num ? p.num + ' ' : ''}${rTxt(p.h)}${ref ? ` (${ref})` : ''} ----\n` + (code || `# ${L('Code R de ce point : étape D2 (analyses bivariées, multivariées et autres).', 'R code of this point: step D2 (bivariate, multivariable and other analyses).')}\n`) + '\n'; });
  return s; }
// Remplit l'annexe : introduction, en-tête commun, puis un sous-titre et un bloc de code par point
function rcFill(rep) { const sec = rep.sections.find(s => s._k === 'rcode'); if (!sec) return; const P = rcCollect(rep), blocks = [];
  blocks.push({ p: L(`Code R qui refait les analyses de ce rapport à partir du fichier « ${esc(rcData(rep) ? rcData(rep).name : '')} », dans le même ordre et sous les mêmes numéros de tableaux et de figures. Paquets : base R et ggplot2${P.some(p => p.pt.r && p.pt.r.S) ? ', survey (enquête pondérée)' : ''}. Le bouton « Code R (.R) » de la barre du format académique enregistre ce code dans un fichier prêt à exécuter.`,
    `R code that redoes the analyses of this report from the file "${esc(rcData(rep) ? rcData(rep).name : '')}", in the same order and under the same table and figure numbers. Packages: base R and ggplot2${P.some(p => p.pt.r && p.pt.r.S) ? ', survey (weighted survey)' : ''}. The "R code (.R)" button of the academic format bar saves this code in a file ready to run.`) });
  blocks.push({ h: L('Lecture des données et fonctions communes', 'Reading the data and common functions'), level: 3 }, { code: rcPreamble(rep, null, P.some(p => p.pt.r && p.pt.r.S && p.pt.r.k === 'qual') ? ['survey'] : []).trim() + (P.some(p => p.pt.r && ['quant', 'quantSynth'].includes(p.pt.r.k)) ? '\n\n' + RC_QFUN() : '') });
  P.forEach(p => { const code = rcPoint(p.pt, p.nums.T, p.nums.F); if (!code) return; const ref = [p.nums.T, p.nums.F].filter(Boolean).join(L(' et ', ' and '));
    blocks.push({ h: `${p.num ? p.num + ' ' : ''}${p.h}${ref ? ` (${ref})` : ''}`, level: 3 }, { code: code.trim() }); });
  const nD2 = P.filter(p => !rcPoint(p.pt, null, null)).length;
  if (nD2) blocks.push({ p: `<i>${L(`${nD2} point(s) du rapport (analyses bivariées, multivariées et autres) recevront leur code R à l'étape suivante.`, `${nD2} point(s) of the report (bivariate, multivariable and other analyses) will receive their R code at the next step.`)}</i>` });
  sec.blocks = blocks; }
function rcDownload(rep) { const blob = new Blob([rcScript(rep)], { type: 'text/plain;charset=utf-8' }), f = 'analyse_' + norm(rcTxtName(rep)).slice(0, 40) + '.R';
  if (typeof saveBlob === 'function') saveBlob(f, blob); else { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = f; document.body.appendChild(a); a.click(); a.remove(); } }
const rcTxtName = rep => rTxt(rep.title).replace(/^(Rapport d'analyse|Analysis report)\s*:\s*/, '') || 'rapport';
