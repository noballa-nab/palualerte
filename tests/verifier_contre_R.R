# PaluAlerte — comparaison des calculs de l'application avec R (packages stats, survey, lme4)
# Usage : node run_tests.js ; Rscript verifier_contre_R.R
suppressMessages({ library(jsonlite); library(survey); library(lme4) })
# Se placer dans le dossier du script, d'où qu'on le lance (ex. : Rscript tests/verifier_contre_R.R depuis la racine du projet)
local({ f <- sub("^--file=", "", grep("^--file=", commandArgs(FALSE), value = TRUE)); if (length(f)) setwd(dirname(normalizePath(f[1]))) })
if (interactive() && requireNamespace("rstudioapi", quietly = TRUE)) try(setwd(dirname(rstudioapi::getSourceEditorContext()$path)), silent = TRUE)
J <- fromJSON("resultats_js.json"); ok <- 0; ko <- 0
test <- function(nom, r, js, tol = 1e-6) { d <- max(abs(as.numeric(r) - as.numeric(js))); res <- if (is.finite(d) && d < tol) "RÉUSSI" else "ÉCHEC"
  if (res == "RÉUSSI") ok <<- ok + 1 else ko <<- ko + 1; cat(sprintf("%-8s %-45s écart max = %.2e (tolérance %.0e)\n", res, nom, d, tol)) }
gr <- read.csv("donnees_groupes.csv"); a <- gr$v[gr$g == 0]; b <- gr$v[gr$g == 1]
test("Khi-deux (tableau 2 x 3)", chisq.test(matrix(c(20, 35, 30, 15, 25, 40), 2), correct = FALSE)$p.value, J$chi2)
test("Fisher exact 2 x 2", fisher.test(matrix(c(23, 12, 41, 55), 2))$p.value, J$fisher)
test("t de Welch", t.test(a, b)$p.value, J$welch)
test("ANOVA à un facteur", anova(lm(v ~ factor(g), gr))[1, 5], J$anova)
test("Kruskal-Wallis", kruskal.test(v ~ g, gr)$p.value, J$kw)
d <- read.csv("donnees_enquete.csv"); d$g <- factor(d$g)
ds <- svydesign(ids = ~cl, strata = ~st, weights = ~w, data = d, nest = TRUE); m <- svyglm(y ~ x + g, ds, family = quasibinomial())
test("svyglm : coefficients", coef(m), J$svy$beta); test("svyglm : erreurs types", SE(m), J$svy$se); test("svyglm : valeurs p", summary(m)$coef[, 4], J$svy$p)
test("svyglm : degrés de liberté", m$df.residual, J$svy$df, 0.5); test("regTermTest (Wald)", regTermTest(m, ~g)$p, J$svy$wald)
test("svymean : proportion et erreur type", c(coef(svymean(~y, ds)), SE(svymean(~y, ds))), c(J$svy$prop$p, J$svy$prop$se))
test("svyciprop (logit) : IC 95 %", attr(svyciprop(~y, ds, method = "logit"), "ci"), c(J$svy$prop$lo, J$svy$prop$hi))
# Étape B4c : effet de plan ; par défaut tirage simple avec remise (svymean, deff = "replace") ; taille de population N déclarée : sans remise (deff = TRUE, poids ramenés à une somme N)
dd <- read.csv("donnees_deff.csv"); dd$v <- factor(dd$v, c("a", "b", "c")); DF <- J$deff; dd$wN <- dd$wp * 30000 / sum(dd$wp)
dA <- svydesign(ids = ~g, weights = ~wp, data = dd); dB <- svydesign(ids = ~1, weights = ~wp, data = dd); dN <- svydesign(ids = ~g, weights = ~wN, data = dd)
dfR <- function(m) { d <- unname(deff(m)); cbind(d, nrow(dd) / d) }
test("Effet de plan et taille effective : plan à grappes (avec remise)", dfR(svymean(~v, dA, deff = "replace")), DF$grappes[, 1:2], 1e-9)
test("Effet de plan et taille effective : poids sans grappes (avec remise)", dfR(svymean(~v, dB, deff = "replace")), DF$sansGrappes[, 1:2], 1e-9)
test("Effet de plan : population déclarée N = 30 000 (sans remise, deff = TRUE)", dfR(svymean(~v, dN, deff = TRUE)), DF$declaree[, 1:2], 1e-9)
test("Population déclarée inférieure à n : retour au tirage avec remise", DF$declareeTropPetite[, 1:2], DF$grappes[, 1:2], 1e-12)
test("Choix avec remise / sans remise (sans remise seulement si N déclarée et N > n)", c(DF$grappes[, 3], DF$sansGrappes[, 3], DF$declaree[, 3], DF$declareeTropPetite[, 3]), c(rep(0, 6), rep(1, 3), rep(0, 3)), 0.5)
test("Approximation de Kish 1 + CV² des poids", c(nrow(dd) * sum(dd$wp^2) / sum(dd$wp)^2, 1 + mean((dd$wn - mean(dd$wn))^2) / mean(dd$wn)^2), DF$kish, 1e-9)
bb <- svyby(~y, ~g, ds, svymean); test("svyby : proportions par domaine", bb$y, J$svy$dom$p); test("svyby : erreurs types par domaine", SE(bb), J$svy$dom$se)
mx <- read.csv("donnees_mixtes.csv"); l <- lmer(ylin ~ a + b + (1 | g), mx, REML = TRUE)
test("lmer (REML) : coefficients", fixef(l), J$lmm$beta); test("lmer : erreurs types", sqrt(diag(vcov(l))), J$lmm$se, 1e-5)
test("lmer : variances", c(as.data.frame(VarCorr(l))$vcov), c(J$lmm$tau2, J$lmm$s2), 1e-5)
gm <- glmer(cbind(y, n - y) ~ a + b + (1 | g), mx, family = binomial)
test("glmer (Laplace) : coefficients", fixef(gm), J$glmm$beta, 1e-3); test("glmer : erreurs types", sqrt(diag(vcov(gm))), J$glmm$se, 1e-3)
test("glmer : écart-type de l'effet aléatoire", attr(VarCorr(gm)$g, "stddev"), J$glmm$sigma, 1e-3); test("glmer : déviance", -2 * logLik(gm), J$glmm$dev, 1e-3)
yr <- 2015:2024; v <- c(120, 115, 118, 104, 101, 99, 95, 93, 88, 86); p <- exp(predict(lm(log(v) ~ yr), data.frame(yr = 2030), interval = "prediction"))
test("Projection log-linéaire et intervalle de prédiction", p, c(J$pi$fit, J$pi$lo, J$pi$hi))
x <- c(3, 1, 4, 1, 5, 9, 2, 6, 5, 3); y <- c(2, 7, 1, 8, 2, 8, 1, 8, 2, 8); r <- cor(rank(x), rank(y)); test("Spearman : rho et p", c(r, 2 * pt(-abs(r * sqrt(8 / (1 - r^2))), 8)), c(J$spearman$r, J$spearman$p))
w <- 500 + 50 * (0:4); vv <- c(40, 33, 27, 20, 12); rid <- (cumsum(w) - w / 2) / sum(w); cf <- coef(lm(vv ~ rid, weights = w))
test("Inégalités : SII et RII", c(cf[2], (cf[1] + cf[2]) / cf[1]), c(J$sii, J$rii))
suppressMessages(library(MASS)); pf <- read.csv2("donnees_prefectures_2024.csv", encoding = "UTF-8"); pf$pluie100 <- pf$pluie_normale_mm / 100
nbm <- glm.nb(cas_confirmes_2024 ~ zone_montagne + pluie100 + temp_moy_normale_c + mois_favorables_normale + offset(log(population_2024)), data = pf)
test("glm.nb (MASS) : coefficients", coef(nbm), J$nb$beta, 1e-5); test("glm.nb : erreurs types", sqrt(diag(vcov(nbm))), J$nb$se, 1e-5)
test("glm.nb : paramètre theta", nbm$theta, J$nb$theta, 1e-4); test("glm.nb : log-vraisemblance", logLik(nbm), J$nb$ll, 1e-4)
ed <- read.csv2("donnees_education_fictives.csv", encoding = "UTF-8", dec = "."); lk <- c("Pas du tout d'accord", "Pas d'accord", "Ni d'accord ni pas d'accord", "D'accord", "Tout à fait d'accord")
it <- sapply(paste0("meta", 1:6), function(k) match(ed[[k]], lk)); it[, 4] <- 6 - it[, 4]
alpha <- function(m) { k <- ncol(m); k / (k - 1) * (1 - sum(apply(m, 2, var)) / var(rowSums(m))) }
test("Alpha de Cronbach (6 items, 1 inversé)", alpha(it), J$alpha$alpha)
test("Alpha si l'item est retiré", sapply(1:6, function(j) alpha(it[, -j])), J$alpha$adrop)
test("Corrélation item-reste", sapply(1:6, function(j) cor(it[, j], rowSums(it[, -j]))), J$alpha$rdrop)
ct <- chisq.test(table(ed$filiere, ed$reussite), correct = FALSE); test("Khi-deux filière x réussite et V de Cramér", c(ct$statistic, ct$p.value, sqrt(ct$statistic / nrow(ed))), c(J$edu$chi2, J$edu$p, J$edu$V))
ed$filiere <- factor(ed$filiere, levels = c("Droit", "Lettres", "Médecine", "Sciences")); lg <- glm(I(reussite == "Oui") ~ filiere, binomial, data = ed)
test("Logistique : OR par filière (réf. Droit)", exp(coef(lg)), J$edu$or, 1e-5); test("Logistique : erreurs types", sqrt(diag(vcov(lg))), J$edu$se, 1e-5)
test("Kruskal-Wallis heures d'étude x niveau", kruskal.test(heures_etude ~ factor(niveau), ed)$statistic, J$edu$kw)
# Version 4.4 : calculateurs, foyers locaux, série interrompue (paquets epiR, pROC, metafor, spdep facultatifs)
mt <- matrix(c(30, 15, 70, 85), 2); p1 <- 30/100; p0 <- 15/100; sR <- sqrt(1/30 - 1/100 + 1/15 - 1/100); sO <- sqrt(1/30 + 1/70 + 1/15 + 1/85)
test("2 x 2 : RR et IC (Katz)", c(p1/p0, exp(log(p1/p0) + c(-1, 1) * qnorm(.975) * sR)), c(J$t22$rr, J$t22$rrCI))
test("2 x 2 : OR et IC (Woolf)", c(30*85/(70*15), exp(log(30*85/(70*15)) + c(-1, 1) * qnorm(.975) * sO)), c(J$t22$or, J$t22$orCI))
test("2 x 2 : Fisher exact", fisher.test(mt)$p.value, J$t22$pFisher)
test("Test diagnostique : sensibilité et IC exact", c(90/100, binom.test(90, 100)$conf.int), c(J$diag$se, J$diag$seCI))
test("Test diagnostique : spécificité et IC exact", c(188/200, binom.test(188, 200)$conf.int), c(J$diag$sp, J$diag$spCI))
# Étape C3c : IC de Wald de l'indice de Youden (borné entre −1 et 1) ; comparaison à epiR::epi.tests (IC exacts de Clopper-Pearson)
C3 <- J$c3c; se <- 90/100; sp <- 188/200; yW <- (se + sp - 1) + c(-1, 1) * qnorm(.975) * sqrt(se*(1-se)/100 + sp*(1-sp)/200)
test("Indice de Youden : IC de Wald (Se(1-Se)/n1 + Sp(1-Sp)/n0)", yW, C3$youdenCI, 1e-6)
s0 <- 0.75; y0 <- pmin(1, pmax(-1, (2*s0 - 1) + c(-1, 1) * qnorm(.975) * sqrt(2 * s0*(1-s0)/4)))
test("Indice de Youden : IC de Wald borné entre -1 et 1 (petits effectifs)", y0, C3$youdenCI0, 1e-6)
if (requireNamespace("epiR", quietly = TRUE)) { et <- epiR::epi.tests(as.table(matrix(c(90, 12, 10, 188), nrow = 2, byrow = TRUE)), method = "exact", digits = 4)$detail; g <- function(s) et[et$statistic == s, ]
  ks <- c("se", "sp", "pv.pos", "pv.neg", "diag.ac", "lr.pos", "lr.neg"); test("Test diagnostique : Se, Sp, VPP, VPN, exactitude, RV+, RV-, Youden (epiR::epi.tests)", c(sapply(ks, function(s) g(s)$est), g("youden")$est), C3$diag, 1e-9)
  test("Test diagnostique : bornes inférieures des IC (Clopper-Pearson ; RV de Simel) (epiR)", sapply(ks, function(s) g(s)$lower), C3$diagLo, 1e-6)
  test("Test diagnostique : bornes supérieures des IC (epiR)", sapply(ks, function(s) g(s)$upper), C3$diagHi, 1e-6)
  cat(sprintf("        Indice de Youden : IC de Wald %.4f–%.4f ; IC d'epiR (somme des bornes de Se et Sp) %.4f–%.4f\n", C3$youdenCI[1], C3$youdenCI[2], g("youden")$lower, g("youden")$upper))
  e2 <- epiR::epi.2by2(as.table(matrix(c(15, 85, 30, 70), nrow = 2, byrow = TRUE)), method = "cohort.count")$massoc.detail
  test("Efficacité (1 - RR) x 100 et IC (epiR, RR de Wald)", c(100 * (1 - e2$RR.strata.wald$est), 100 * (1 - e2$RR.strata.wald$upper), 100 * (1 - e2$RR.strata.wald$lower)), C3$eff, 1e-6)
  test("NNT et IC d'Altman (epiR::epi.2by2, NNT de Wald)", c(abs(e2$NNT.strata.wald$est), sort(abs(c(e2$NNT.strata.wald$lower, e2$NNT.strata.wald$upper)))), C3$nntB, 1e-6)
} else cat("epiR absent : comparaisons du test diagnostique, de l'efficacité et du NNT ignorées\n")
orp <- 15*70/(85*30); so <- sqrt(1/15 + 1/85 + 1/30 + 1/70); test("Efficacité (1 - OR) x 100 et IC (Woolf)", c(100*(1 - orp), 100*(1 - orp*exp(qnorm(.975)*so)), 100*(1 - orp*exp(-qnorm(.975)*so))), C3$effOR, 1e-6)
nn <- function(a, b, c, d) { p1 <- a/(a+b); p0 <- c/(c+d); rd <- p1 - p0; s <- sqrt(p1*(1-p1)/(a+b) + p0*(1-p0)/(c+d)); list(rd = rd, ci = rd + c(-1, 1) * qnorm(.975) * s) }
h <- nn(30, 70, 15, 85); test("NNTH (exposition nuisible) et IC d'Altman", c(1/h$rd, sort(1/h$ci)), C3$nntH, 1e-6)
x <- nn(12, 88, 15, 85); test("NNT non significatif : NNTB et NNTH (bornes inversées, Altman 1998)", c(1/abs(x$rd), 1/abs(x$ci[1]), 1/x$ci[2]), C3$nntX, 1e-6)
test("NNT : sens (B, H, B) et passage par l'infini", as.numeric(C3$kinds == "B H B true"), 1, 1e-12)
if (requireNamespace("pROC", quietly = TRUE)) { rr <- read.csv2("donnees_roc_fictives.csv", dec = "."); ro <- pROC::roc(rr$reference, rr$score, direction = "<", levels = c(0, 1), quiet = TRUE); ci <- pROC::ci.auc(ro, method = "delong")
  test("ROC : AUC et IC de DeLong (pROC)", c(as.numeric(pROC::auc(ro)), ci[1], ci[3]), c(J$roc$auc, J$roc$ci)) } else cat("pROC absent : test ROC ignoré\n")
if (requireNamespace("metafor", quietly = TRUE)) { e <- c(0.55, 0.70, 0.48, 0.81, 0.62); lo <- c(0.40, 0.52, 0.30, 0.63, 0.45); hi <- c(0.76, 0.94, 0.77, 1.04, 0.85); m <- metafor::rma(log(e), sei = (log(hi) - log(lo))/(2*qnorm(.975)), method = "DL")
  test("Méta-analyse DerSimonian-Laird (metafor)", c(m$b, m$ci.lb, m$ci.ub, m$tau2, m$I2/100, m$QE), c(J$meta$re, J$meta$reCI, J$meta$tau2, J$meta$I2, J$meta$Q)) } else cat("metafor absent : test ignoré\n")
if (requireNamespace("spdep", quietly = TRUE)) { sp <- read.csv2("donnees_spatiales.csv", dec = "."); nb <- spdep::knn2nb(spdep::knearneigh(cbind(sp$x, sp$y), k = 4)); lm <- spdep::localmoran(sp$v, spdep::nb2listw(nb, style = "W"), alternative = "two.sided")
  test("Moran local : Ii et z (spdep)", c(lm[, 1], lm[, 4]), c(J$lisa$I, J$lisa$Z)); test("Getis-Ord Gi* (spdep)", as.numeric(spdep::localG(sp$v, spdep::nb2listw(spdep::include.self(nb), style = "B"))), J$gstar$Z)
  # 4.4, étape B3c-3 : Moran global, mêmes voisins, randomisation, test bilatéral
  mg <- spdep::moran.test(sp$v, spdep::nb2listw(nb, style = "W"), randomisation = TRUE, alternative = "two.sided")
  test("Moran global : I, E, variance, z, p (spdep::moran.test)", c(mg$estimate[1], mg$estimate[2], mg$estimate[3], mg$statistic, mg$p.value), c(J$moranG$I, J$moranG$E, J$moranG$V, J$moranG$Z, J$moranG$p)) } else cat("spdep absent : tests spatiaux ignorés\n")
it <- read.csv2("donnees_serie_interrompue.csv", dec = "."); it$t <- 0:(nrow(it) - 1); it$post <- as.integer(it$t >= 48); it$tp <- it$post * (it$t - 48); a <- 2 * pi * it$m / 12
fi <- glm.nb(adj ~ t + post + tp + sin(a) + cos(a) + sin(2*a) + cos(2*a) + offset(log(pop)), data = it)
test("Série interrompue : coefficients (glm.nb)", coef(fi), J$its$beta, 1e-5);
# Étape C3c : Ljung-Box sur les résidus de Pearson de la série interrompue (16 retards = min(24, 84 / 5)) et sur une série fixe
C3 <- J$c3c; bx <- Box.test(residuals(fi, type = "pearson"), lag = 16, type = "Ljung-Box", fitdf = 0)
test("Ljung-Box, résidus de la série interrompue (Box.test, 16 retards)", c(bx$statistic, bx$p.value, 16), C3$lbIts, 1e-4)
tt <- 1:60; bv <- Box.test(sin(tt) + 0.3 * cos(3 * tt), lag = 10, type = "Ljung-Box", fitdf = 2)
test("Ljung-Box, série fixe (Box.test, lag = 10, fitdf = 2)", c(bv$statistic, bv$p.value, bv$parameter), C3$lbVec, 1e-10)
test("Ljung-Box : retards min(24, n / 5) pour n = 84, 300, 30", c(min(24, floor(84/5)), min(24, floor(300/5)), min(24, floor(30/5))), C3$lbLag, 1e-12); test("Série interrompue : erreurs types", sqrt(diag(vcov(fi))), J$its$se, 1e-5)
# Version 4.4 : taille d'échantillon, adéquation des modèles, typologie, différence de différences
z <- qnorm(.975); n0 <- z^2*.3*.7/.04^2; n1 <- n0*2/(1+(n0*2-1)/10000)
test("Taille d'échantillon : proportion (effet de plan, population finie)", c(n0, n1, ceiling(n1/.9)), c(J$ss$prop$raw, J$ss$prop$n, J$ss$prop$final), 1e-4)
test("Taille d'échantillon : deux proportions (power.prop.test)", power.prop.test(p1 = .3, p2 = .2, power = .8)$n, J$ss$p2$perGroup, 1e-3)
test("Taille d'échantillon : deux moyennes (power.t.test)", c(power.t.test(delta = 5, sd = 10, power = .8)$n, power.t.test(n = 40, delta = 5, sd = 10)$power), c(J$ss$t2$perGroup, J$ss$t2n$power), 1e-3)
rg <- read.csv2("donnees_regression_fictives.csv", dec = "."); mr <- lm(y ~ x1 + x2 + x3, rg)
bp <- sum(residuals(mr)^2 * 0); u2 <- residuals(mr)^2; bpm <- lm(u2 ~ x1 + x2 + x3, rg); bps <- nrow(rg) * summary(bpm)$r.squared
test("Breusch-Pagan studentisé", c(bps, pchisq(bps, 3, lower.tail = FALSE)), c(J$mdiag$bp$stat, J$mdiag$bp$p))
test("Distances de Cook", cooks.distance(mr), J$mdiag$cook)
vf <- sapply(c("x1", "x2", "x3"), function(v) 1 / (1 - summary(lm(reformulate(setdiff(c("x1", "x2", "x3"), v), v), rg))$r.squared)); test("Facteurs d'inflation de la variance", vf, J$mdiag$vif)
ty <- as.matrix(read.csv2("donnees_typologie_2024.csv", dec = ".")); test("ACP : valeurs propres", prcomp(ty, scale. = TRUE)$sdev^2, J$typo$eig)
hc <- hclust(dist(scale(ty)), "ward.D2"); test("Ward : hauteurs d'agrégation", sort(hc$height), sort(J$typo$h))
tb <- table(cutree(hc, 3), J$typo$g3); test("Ward : partition en 3 groupes identique", as.numeric(all(rowSums(tb > 0) == 1) && all(colSums(tb > 0) == 1)), 1)
# Étape B4d : indice composite ; scale() et rowMeans, prcomp(scale. = TRUE) avec le même signe (majorité des poids positifs), alpha standardisé recalculé,
# alerte (poids négatif sur le premier axe aligné), quintiles par cut(quantile(type = 7), include.lowest = TRUE)
ix <- read.csv("donnees_indice.csv"); X0 <- as.matrix(ix[complete.cases(ix), ]); IX <- J$indice
rvX <- function(r) { X <- X0; for (j in which(r == 1)) X[, j] <- min(X[, j]) + max(X[, j]) - X[, j]; X }
aR <- function(X) { X <- scale(X); k <- ncol(X); k / (k - 1) * (1 - sum(apply(X, 2, var)) / var(rowSums(X))) }
negR <- function(X) { v <- prcomp(X, scale. = TRUE)$rotation[, 1]; if (sum(v < 0) > sum(v > 0) || (sum(v < 0) == sum(v > 0) && sum(v) < 0)) v <- -v; unname(as.numeric(v < 0)) }
qR <- function(s) as.integer(cut(s, quantile(s, 0:5 / 5, type = 7), include.lowest = TRUE))
zC <- function(r, cs, nm) { X <- rvX(r); s <- rowMeans(scale(X))
  test(paste0("Indice (moyenne des scores centrés réduits), ", nm, " : scores"), s, cs$score, 1e-9)
  test(paste0("Indice (scores centrés réduits), ", nm, " : corrélations composante-indice"), as.vector(cor(X, s)), cs$load, 1e-9)
  test(paste0("Indice, ", nm, " : alpha standardisé et alerte (composante en sens contraire)"), c(aR(X), negR(X)), c(cs$alpha, cs$neg), 1e-9) }
pC <- function(r, cs, nm) { X <- rvX(r); p <- prcomp(X, scale. = TRUE); v <- p$rotation[, 1]; sg <- if (sum(v < 0) > sum(v > 0) || (sum(v < 0) == sum(v > 0) && sum(v) < 0)) -1 else 1; s <- sg * p$x[, 1]
  test(paste0("Indice (premier axe de prcomp, scale. = TRUE, signe aligné), ", nm, " : scores"), unname(s), cs$score, 1e-8)
  test(paste0("Indice (ACP), ", nm, " : valeur propre, part de variance et corrélations variable-axe"), c(p$sdev[1]^2, 100 * p$sdev[1]^2 / sum(p$sdev^2), as.vector(cor(X, s))), c(cs$eig, cs$pct, cs$load), 1e-8)
  test(paste0("Indice (ACP), ", nm, " : alpha standardisé, alerte et quintiles (quantile type 7)"), c(aR(X), negR(X), qR(s)), c(cs$alpha, cs$neg, cs$quint), 1e-9) }
test("Indice composite : observations complètes", nrow(X0), IX$n, 0.5)
zC(c(0, 0, 0, 1, 0), IX$A, "v4 inversée"); pC(c(0, 0, 0, 1, 0), IX$B, "v4 inversée"); pC(c(0, 0, 0, 0, 0), IX$C, "sans inversion"); zC(c(0, 0, 0, 0, 0), IX$D, "sans inversion")
dd <- read.csv2("donnees_did_fictives.csv"); dd$k <- dd$annee * 12 + dd$mois; dd$did <- as.integer(dd$unite == "CS Daka" & dd$k >= 2025 * 12 + 6)
fd <- glm.nb(cas ~ factor(unite) + factor(k) + did, data = dd); test("Différence de différences (glm.nb à effets fixes)", c(coef(fd)["did"], sqrt(vcov(fd)["did", "did"])), c(J$did$beta, J$did$se), 1e-5)
# 9. Rapport académique (étape A1)
nm <- read.csv2("donnees_normalite.csv", dec = "."); S <- split(nm$v, factor(nm$serie, levels = J$acad$names))
sw <- t(sapply(S, function(x) { r <- shapiro.test(x); c(r$statistic, r$p.value) }))
test("Shapiro-Wilk : W (n = 3 à 484, 12 séries)", sw[, 1], J$acad$sw[, 1], 1e-6)
test("Shapiro-Wilk : valeur p (n = 3 à 484)", sw[, 2], J$acad$sw[, 2], 1e-6)
test("Nombre de classes de Freedman-Diaconis (nclass.FD)", sapply(S, nclass.FD), J$acad$fd, 1e-9)
# Étape B4a : asymétrie G1 et aplatissement G2 corrigés pour l'échantillon (type 2 de e1071, comme SPSS et Excel ; Joanes et Gill, 1998)
test("Coefficient d'asymétrie G1 (e1071::skewness, type 2)", sapply(S, function(x) e1071::skewness(x, type = 2)), J$acad$skew, 1e-9)
K4 <- sapply(S, length) >= 4; G2r <- function(x) { n <- length(x); m <- mean(x); m2 <- mean((x - m)^2); ((n + 1) * (mean((x - m)^4) / m2^2 - 3) + 6) * (n - 1) / ((n - 2) * (n - 3)) }
test("Coefficient d'aplatissement G2 (formule recodée)", sapply(S[K4], G2r), J$acad$kurt[K4], 1e-9)
test("Coefficient d'aplatissement G2 (e1071::kurtosis, type 2)", sapply(S[K4], function(x) e1071::kurtosis(x, type = 2)), J$acad$kurt[K4], 1e-9)
iag <- c(7, 65, 81, 14); wl <- t(sapply(iag, function(x) prop.test(x, sum(iag), correct = FALSE)$conf.int))
test("IC 95 % de Wilson (prop.test sans correction)", wl, J$acad$wilson, 1e-9)
test("IC de Wilson arrondis = valeurs du cahier des charges", c(2.0, 8.4, 31.9, 46.5, 41.0, 56.0, 5.1, 13.6), J$acad$wilsonRound, 1e-9)
# Étape A2 : loi F et IC de Feldt de l'alpha de Cronbach (même formule que psych::alpha.ci)
fq <- rbind(c(.975, 4, 20), c(.025, 4, 20), c(.95, 1, 10), c(.5, 3, 7), c(.99, 10, 1000), c(.025, 483, 2415), c(.975, 149, 1043))
test("Quantiles de la loi F (qf)", apply(fq, 1, function(r) qf(r[1], r[2], r[3])), J$acad$fq, 1e-8)
itE <- sapply(paste0("meta", 1:6), function(k) match(ed[[k]], lk)); itE[, 4] <- 6 - itE[, 4]
a <- alpha(itE); n <- nrow(itE); k <- ncol(itE)
test("Alpha de Cronbach : IC 95 % de Feldt", c(1 - (1 - a) * qf(.975, n - 1, (n - 1) * (k - 1)), 1 - (1 - a) * qf(.025, n - 1, (n - 1) * (k - 1))), J$alpha$feldt, 1e-8)
test("Alpha de Cronbach : n et nombre d'items", c(n, k), c(J$alpha$n, J$alpha$k), 0.5)
# Étape B1 : tests bivariés et tailles d'effet (données césarienne fictives)
B <- J$b1; ce <- read.csv2("donnees_cesarienne_fictives.csv", encoding = "UTF-8", dec = ".", na.strings = "", check.names = FALSE)
LV <- c("Aucun", "Primaire", "Secondaire", "Supérieur"); niv <- factor(ce$niveau_instruction, LV); ind <- factor(ce$indication_documentee, c("Non", "Oui"))
test("Loi du khi-deux non centrale (pchisq, ncp)", c(pchisq(5, 2, 3), pchisq(15.8, 1, 10), pchisq(3, 4, 0.5), pchisq(40, 3, 25), pchisq(0.2, 5, 1)), B$pnc, 1e-9)
test("Loi de l'étendue studentisée (ptukey)", c(ptukey(3.5, 3, 20), ptukey(2, 4, 10), ptukey(4.2, 5, 100), ptukey(3.1, 3, 1000), ptukey(2.8, 2, 5), ptukey(5, 6, 30000)), B$ptk, 1e-7)
cvR <- function(t) { cs <- suppressWarnings(chisq.test(t, correct = FALSE)); x <- unname(cs$statistic); df <- unname(cs$parameter); N <- sum(t); k <- min(dim(t))
  f <- function(p) if (pchisq(x, df, 0) < p) 0 else uniroot(function(l) pchisq(x, df, l) - p, c(0, max(10, 2 * x) * 4), tol = 1e-12)$root
  lL <- f(0.975); lU <- f(0.025); c(x, sqrt(x / (N * (k - 1))), if (lL > 0) min(1, sqrt((lL + df) / (N * (k - 1)))) else 0, min(1, sqrt((lU + df) / (N * (k - 1))))) }
test("V de Cramér et IC 95 % (niveau d'instruction × indication)", cvR(table(niv, ind)), B$cvNiv, 1e-6)
test("V de Cramér et IC 95 % (satisfaction × provenance)", cvR(table(factor(ce$satisfaction, c("Pas du tout satisfaite", "Peu satisfaite", "Moyennement satisfaite", "Satisfaite", "Très satisfaite")), factor(ce$provenance, c("Rural", "Urbain")))), B$cvSat, 1e-6)
m60 <- head(ce, 60); test("Fisher-Freeman-Halton par simulation (20 000 tableaux) ≈ test exact", fisher.test(table(factor(m60$motif_declare, B$mot), factor(m60$indication_documentee, c("Non", "Oui"))))$p.value, B$ffh, 0.015)
a1 <- ce$age[ind %in% "Non"]; a2 <- ce$age[ind %in% "Oui"]; a1 <- a1[!is.na(a1)]; a2 <- a2[!is.na(a2)]; n1 <- length(a1); n2 <- length(a2)
sp <- sqrt(((n1 - 1) * var(a1) + (n2 - 1) * var(a2)) / (n1 + n2 - 2)); d <- (mean(a1) - mean(a2)) / sp; se <- sqrt((n1 + n2) / (n1 * n2) + d^2 / (2 * (n1 + n2)))
test("d de Cohen et IC 95 %", c(d, d - qnorm(0.975) * se, d + qnorm(0.975) * se), B$cohen, 1e-9)
c1 <- ce$cout_gnf[ind %in% "Non"]; c2 <- ce$cout_gnf[ind %in% "Oui"]; c1 <- c1[!is.na(c1)]; c2 <- c2[!is.na(c2)]; pw <- wilcox.test(c1, c2, exact = FALSE)$p.value
test("Mann-Whitney : |Z|, r = |Z|/√N, p", c(abs(qnorm(pw / 2)), abs(qnorm(pw / 2)) / sqrt(length(c1) + length(c2)), pw), c(abs(B$mwr[1]), B$mwr[2], B$mwr[3]), 1e-6)
da <- data.frame(y = ce$age, g = niv)[!is.na(ce$age) & !is.na(niv), ]; dc <- data.frame(y = ce$cout_gnf, g = niv)[!is.na(ce$cout_gnf) & !is.na(niv), ]
ss <- summary(aov(y ~ g, da))[[1]][["Sum Sq"]]; test("η² (ANOVA à un facteur)", ss[1] / sum(ss), B$eta2, 1e-9)
test("ε² (Kruskal-Wallis) = H/(N − 1)", unname(kruskal.test(y ~ g, dc)$statistic) / (nrow(dc) - 1), B$eps2, 1e-9)
ow <- oneway.test(y ~ g, da, var.equal = FALSE); test("ANOVA de Welch (oneway.test) : F, ddl, p", c(unname(ow$statistic), unname(ow$parameter[2]), ow$p.value), B$welch, 1e-8)
# Étape B3d : test de tendance de Cochran-Armitage (prop.trend.test) ; effectifs recomptés dans R à partir des données
tb <- table(niv, ind); t1 <- prop.trend.test(tb[, "Oui"], rowSums(tb)); t2 <- prop.trend.test(c(15, 10, 8, 4, 2), c(40, 42, 39, 41, 38)); t3 <- prop.trend.test(c(3, 5, 9), c(30, 31, 29), score = c(0, 1, 3))
test("Test de tendance de Cochran-Armitage (prop.trend.test) : χ² et p", unname(c(t1$statistic, t1$p.value, t2$statistic, t2$p.value, t3$statistic, t3$p.value)), J$b3d$trend, 1e-9)
# Étape B4a : tau-b de Kendall (cor.test, exact = FALSE) et différence de proportions avec l'IC de Newcombe (méthode 10, recodée à partir de prop.test)
SAT <- c("Pas du tout satisfaite", "Peu satisfaite", "Moyennement satisfaite", "Satisfaite", "Très satisfaite"); K <- J$b4a$kendall
kc <- function(x, y) { ok <- !is.na(x) & !is.na(y); r <- suppressWarnings(cor.test(x[ok], y[ok], method = "kendall", exact = FALSE)); c(r$estimate, r$statistic, r$p.value) }
test("Tau-b de Kendall : âge × parité (ex aequo)", kc(ce$age, ce$parite), K[1, ], 1e-9)
test("Tau-b de Kendall : deux échelles ordinales", kc(as.integer(niv), as.integer(factor(ce$satisfaction, SAT))), K[2, ], 1e-9)
test("Tau-b de Kendall : série sans ex aequo", kc(c(1.2, 3.4, 2.2, 5.1, 4.4, 0.3, 6.6, 7.1, 2.9, 8.4), c(2, 1, 4, 3, 6, 5, 8, 7, 10, 9)), K[3, ], 1e-9)
ncR <- function(x1, n1, x2, n2) { a <- suppressWarnings(prop.test(x1, n1, correct = FALSE)$conf.int); b <- suppressWarnings(prop.test(x2, n2, correct = FALSE)$conf.int); p1 <- x1 / n1; p2 <- x2 / n2; d <- p1 - p2
  c(d, d - sqrt((p1 - a[1])^2 + (b[2] - p2)^2), d + sqrt((a[2] - p1)^2 + (p2 - b[1])^2)) }
test("Différence de proportions et IC 95 % de Newcombe (4 cas, dont des cases nulles)", rbind(ncR(56, 70, 48, 80), ncR(5, 40, 0, 35), ncR(12, 30, 20, 25), ncR(9, 10, 10, 10)), J$b4a$newcombe, 1e-9)
gh <- c(); for (i in 1:3) for (j in (i + 1):4) { x <- da$y[da$g == LV[i]]; y <- da$y[da$g == LV[j]]; vi <- var(x) / length(x); vj <- var(y) / length(y)
  q <- abs(mean(x) - mean(y)) / sqrt((vi + vj) / 2); df <- (vi + vj)^2 / (vi^2 / (length(x) - 1) + vj^2 / (length(y) - 1)); gh <- c(gh, ptukey(q, 4, df, lower.tail = FALSE)) }
test("Games-Howell : p des 6 comparaisons", gh, B$gh, 1e-7)
rk <- rank(dc$y); N <- nrow(dc); tt <- table(dc$y); s2 <- N * (N + 1) / 12 - sum(tt^3 - tt) / (12 * (N - 1)); mr <- tapply(rk, dc$g, mean); nn <- table(dc$g); pd <- c()
for (i in 1:3) for (j in (i + 1):4) pd <- c(pd, 2 * pnorm(-abs((mr[i] - mr[j]) / sqrt(s2 * (1 / nn[i] + 1 / nn[j])))))
test("Dunn : p ajustées par Holm (6 comparaisons)", p.adjust(pd, "holm"), B$dunn, 1e-9)
ct <- cor.test(ce$age, ce$poids_naissance_g); test("Pearson : r, IC 95 % (z de Fisher), p", c(unname(ct$estimate), ct$conf.int, ct$p.value), B$pearson, 1e-9)
cs <- suppressWarnings(cor.test(ce$age, ce$cout_gnf, method = "spearman", exact = FALSE)); test("Spearman : ρ et p", c(unname(cs$estimate), cs$p.value), B$spearman, 1e-9)
test("Correction de Holm (p.adjust)", p.adjust(c(0.01, 0.04, 0.03, 0.2, 0.001), "holm"), B$holm, 1e-12)
# Étape C3b : colonne « p ajusté » du tableau bivarié
p12 <- c(0.01, 0.04, 0.03, 0.2, 0.001, 0.04, 0.5, 0.9, 0.0004, 0.03, 0.07, 1)
test("Holm, 12 tests avec ex aequo (p.adjust)", p.adjust(p12, "holm"), B$holm12, 1e-12)
test("Benjamini-Hochberg, 12 tests avec ex aequo (p.adjust)", p.adjust(p12, "BH"), B$bh12, 1e-12)
test("Benjamini-Hochberg, un seul test (p inchangé)", p.adjust(0.03, "BH"), B$bh1, 1e-12)
# Étape B2a : régression de Poisson à variance robuste (sandwich HC0) et unité lisible des variables continues
suppressMessages(library(sandwich)); B2 <- J$b2a
dm <- data.frame(y = as.integer(ce$indication_documentee == "Non"), cic = as.integer(ce$uterus_cicatriciel == "Oui"), age = ce$age, niv = factor(ce$niveau_instruction, LV))
dm <- dm[complete.cases(dm), ]; fp <- glm(y ~ cic + age + niv, family = poisson, data = dm, control = glm.control(epsilon = 1e-14, maxit = 100)); sh <- sqrt(diag(vcovHC(fp, type = "HC0")))
test("Poisson robuste : effectif du modèle", nrow(dm), B2$n, 0.5)
test("Poisson robuste : coefficients (log RP)", unname(coef(fp)), B2$prBeta, 1e-7)
test("Poisson robuste : erreurs types HC0 (sandwich::vcovHC)", unname(sh), B2$prSe, 1e-7)
# Étape B4b : AIC, BIC et test du rapport de vraisemblance (logistique, modèles emboîtés sur le même échantillon)
B4 <- J$b4b; fl1 <- glm(y ~ cic + age + niv, family = binomial, data = dm, control = glm.control(epsilon = 1e-14, maxit = 100)); fl0 <- glm(y ~ cic + age, family = binomial, data = dm, control = glm.control(epsilon = 1e-14, maxit = 100))
test("Logistique : AIC et BIC (complet, réduit)", c(AIC(fl1), BIC(fl1), AIC(fl0), BIC(fl0)), B4$logit, 1e-6)
av <- anova(fl0, fl1, test = "LRT"); test("Rapport de vraisemblance, même échantillon (anova, LRT)", c(av$Deviance[2], av$Df[2], av[["Pr(>Chi)"]][2]), B4$lr, 1e-6)
# Régression linéaire : AIC, BIC, test de Breusch-Pagan et erreurs types HC3 (sandwich::vcovHC, lmtest::coeftest)
suppressMessages(library(lmtest)); dl <- data.frame(y = ce$cout_gnf, age = ce$age, niv = factor(ce$niveau_instruction, LV)); dl <- dl[complete.cases(dl), ]; ml <- lm(y ~ age + niv, dl)
test("Régression linéaire : effectif", nrow(dl), B4$n, 0.5)
test("Régression linéaire : AIC et BIC", c(AIC(ml), BIC(ml)), B4$lin, 1e-6)
ct <- coeftest(ml, vcov. = vcovHC(ml, type = "HC3")); test("Erreurs types HC3 (sandwich::vcovHC)", unname(ct[, 2]), B4$hc3Se, 1e-6)
test("Valeurs p avec HC3 (coeftest, loi t à n − p ddl)", unname(ct[, 4]), B4$hc3P, 1e-6)
test("Erreurs types classiques rappelées en note", unname(sqrt(diag(vcov(ml)))), B4$hc3Classic, 1e-6)
# Étape C2a : contrôle de la qualité des données (fichier fictif) ; doublons (duplicated), barrières extérieures de Tukey (quantile type 7), règle parite <= gestite
au <- read.csv2("donnees_audit_fictives.csv", dec = ".", na.strings = ""); CA <- J$c2a
test("Doublons sur l'identifiant (duplicated, première ligne gardée)", which(duplicated(au$id)), CA$dupExtra, 0.5)
fen <- function(x) { x <- x[!is.na(x)]; q <- quantile(x, c(0.25, 0.75), type = 7); lo <- q[1] - 3 * diff(q); hi <- q[2] + 3 * diff(q); c(lo, hi, sum(x < lo | x > hi)) }
test("Valeurs extrêmes : barrières Q1 − 3 EIQ et Q3 + 3 EIQ, nombre de valeurs (coût, âge)", unname(c(fen(au$cout), fen(au$age))), CA$fences, 1e-9)
test("Incohérence parite <= gestite : lignes en défaut", which(!is.na(au$parite) & !is.na(au$gestite) & !(au$parite <= au$gestite)), CA$rule, 0.5)
test("Codes de non-réponse, contraintes Kobo, période du cadre, noms de fichier (18 cas)", rep(1, 18), CA$chk, 0.5)
# Étape C2d : carnet de décisions (contrôles logiques, sans calcul statistique)
CD <- J$c2d
test("Carnet 1 : fichier rouvert (même empreinte), analyse relancée sans changement (8 cas)", rep(1, 8), CD$p1, 0.5)
test("Carnet 2 : une ligne par variable pour les tests retenus (2 cas)", rep(1, 2), CD$p2, 0.5)
test("Carnet 3 : raison exacte du modèle réduit, FR et EN (3 cas)", rep(1, 3), CD$p3, 0.5)
test("Carnet 4 : options de choix multiple « question : option » (5 cas)", rep(1, 5), CD$p4, 0.5)
test("Carnet 5 : contrôle consulté sans changement, heure UTC en tête (7 cas)", rep(1, 7), CD$p5, 0.5)
# Étape B4e : source sous les tableaux et figures (nom du fichier par défaut, jamais un nombre isolé) ; « point » au singulier sous 2
test("Source : saisie de l'auteur, sinon nom du fichier analysé (4 cas)", 1, J$b4e$srcOk, 0.5)
test("Source : jamais un nombre isolé comme « 0.17 »", 0, J$b4e$srcBad, 0.5)
test("« point » au singulier quand |valeur affichée| < 2 (5 cas)", rep(1, 5), J$b4e$pts, 0.5)
# Règle du tau-b : 2 = deux échelles ordinales ; 1 = une variable à 10 valeurs distinctes ou moins (k) ; 0 = pas de tau-b
kwR <- function(x, y) { ord <- function(a) { u <- unique(a); length(u) >= 3 && length(u) <= 7 && all(u == round(u)) }; if (ord(x) && ord(y)) return(c(2, 0)); k <- min(length(unique(x)), length(unique(y))); if (k <= 10) c(1, k) else c(0, 0) }
nv <- as.integer(niv[!is.na(niv)]); s40 <- function(n) (0:39) %% n; pa <- ce[!is.na(ce$age) & !is.na(ce$parite), ]
test("Règle du tau-b (5 cas : ordinal, peu de valeurs, 10 et 11 valeurs, continu)", rbind(kwR(nv, (nv * 7 + seq_along(nv) - 1) %% 5 + 1), kwR(pa$age, pa$parite), kwR(s40(10), s40(40) * 1.5), kwR(s40(11), s40(40) * 1.5), kwR(s40(40) / 3, s40(40)^2)), B4$kw, 1e-12)
test("Poisson robuste : p (z robuste)", unname(2 * pnorm(-abs(coef(fp) / sh))), B2$prP, 1e-7)
un <- sapply(list(ce$age, ce$cout_gnf, ce$poids_naissance_g, ce$parite), function(v) 10^floor(log10(2 * sd(v, na.rm = TRUE))))
test("Unité lisible : 10^floor(log10(2 ET))", un, B2$units, 1e-12)
# Étape B2b : effectifs attendus, Mantel-Haenszel avec Breslow-Day et Tarone (recodés), IC exact de la médiane, IC de la moyenne, bootstrap BCa
suppressMessages(library(boot)); C2 <- J$b2b
E <- suppressWarnings(chisq.test(table(ce$motif_declare[1:60], ce$indication_documentee[1:60]))$expected)
test("Effectifs attendus : minimum, nombre et part < 5", c(min(E), sum(E < 5), mean(E < 5)), C2$exp, 1e-12)
mhT <- function(ex, ev, st, lv) { k <- !is.na(ex) & !is.na(ev) & !is.na(st); table(factor(ex[k], c("Oui", "Non")), factor(ev[k], c("Oui", "Non")), factor(st[k], lv)) }
bdR <- function(T, or) { X <- 0; sa <- 0; se <- 0; sv <- 0; for (k in seq_len(dim(T)[3])) { a <- T[1, 1, k]; n1 <- sum(T[1, , k]); n0 <- sum(T[2, , k]); m1 <- sum(T[, 1, k])
    e <- uniroot(function(e) e * (n0 - m1 + e) - or * (n1 - e) * (m1 - e), c(max(0, m1 - n0), min(n1, m1)), tol = 1e-13)$root
    v <- 1 / (1 / e + 1 / (n1 - e) + 1 / (m1 - e) + 1 / (n0 - m1 + e)); X <- X + (a - e)^2 / v; sa <- sa + a; se <- se + e; sv <- sv + v }
  tar <- X - (sa - se)^2 / sv; c(X, tar, pchisq(tar, dim(T)[3] - 1, lower.tail = FALSE)) }
woolfR <- function(m) { l <- log(m[1, 1] * m[2, 2] / (m[1, 2] * m[2, 1])); s <- sqrt(sum(1 / m)); exp(l + c(0, -1, 1) * qnorm(0.975) * s) }
mhR <- function(T) { h <- mantelhaen.test(T, correct = TRUE); P <- apply(T, 1:2, sum)
  c(unname(h$estimate), h$conf.int, unname(h$statistic), h$p.value, woolfR(P), bdR(T, unname(h$estimate))) }
evN <- ifelse(ce$indication_documentee == "Non", "Oui", ifelse(ce$indication_documentee == "Oui", "Non", NA))
T1 <- mhT(ce$uterus_cicatriciel, evN, ce$moment_intervention, c("Jour", "Nuit"))
mf <- read.csv2("donnees_mh_fictives.csv", encoding = "UTF-8", colClasses = "character"); T2 <- mhT(mf$exposition, mf$evenement, mf$classe_age, C2$sl)
for (z in list(list("utérus cicatriciel / moment", T1, C2$t1, C2$mh1, C2$w1), list("fichier stratifié, 3 strates", T2, C2$t2, C2$mh2, C2$w2))) {
  test(paste0("MH (", z[[1]], ") : tableaux par strate"), as.vector(aperm(z[[2]], c(2, 1, 3))), z[[3]], 0.5)
  test(paste0("MH (", z[[1]], ") : OR, IC RGB, khi-deux, p, OR brut, BD, Tarone, p"), mhR(z[[2]]), z[[4]], 1e-7)
  test(paste0("MH (", z[[1]], ") : OR de Woolf par strate"), unlist(lapply(seq_len(dim(z[[2]])[3]), function(k) woolfR(z[[2]][, , k]))), z[[5]], 1e-9) }
cat(sprintf("         (Breslow-Day avec Tarone, fichier stratifié : p = %.2e ; utérus/moment : p = %.3f)\n", C2$mh2[11], C2$mh1[11]))
mciR <- function(x) { x <- sort(x); n <- length(x); k <- max(1, qbinom(0.025, n, 0.5)); c(median(x), x[k], x[n - k + 1], k, 1 - 2 * pbinom(k - 1, n, 0.5)) }
cg <- ce$cout_gnf[!is.na(ce$cout_gnf)]; cr <- ce$cout_gnf[!is.na(ce$cout_gnf) & ce$provenance == "Rural"]
test("IC exact de la médiane (qbinom) : coût, n total", mciR(cg), C2$medAll, 1e-9)
test("IC exact de la médiane (qbinom) : coût, rural", mciR(cr), C2$medRural, 1e-9)
test("IC exact de la médiane (qbinom) : âge, n = 12", mciR(ce$age[!is.na(ce$age)][1:12]), C2$med12, 1e-9)
test("IC 95 % de la moyenne (t.test)", c(mean(cg), t.test(cg)$conf.int), C2$mean, 1e-6)
set.seed(2026); dd <- ce[!is.na(ce$cout_gnf) & !is.na(ce$provenance), c("cout_gnf", "provenance")]
bt <- boot(dd, function(d, i) { d <- d[i, ]; median(d$cout_gnf[d$provenance == "Urbain"]) - median(d$cout_gnf[d$provenance == "Rural"]) }, R = 2000, strata = factor(dd$provenance))
bm <- boot(cg, function(x, i) mean(x[i]), R = 2000)
# 1) Contrôle exact de l'algorithme : boot.ci reçoit les 2 000 rééchantillons de JavaScript (t) et l'influence par le jackknife de boot::empinf
za <- function(tt, t0, L) c(qnorm(sum(tt < t0) / length(tt)), sum(L^3) / (6 * sum(L^2)^1.5))
Lm <- empinf(bt, type = "jack"); Lb <- empinf(bm, type = "jack")
test("BCa, mêmes tirages : z0 et accélération (médianes)", za(C2$bootMedT, bt$t0, Lm), C2$bootMedZA, 1e-9)
test("BCa, mêmes tirages : bornes (boot.ci, médianes ; rapport)", boot.ci(bt, type = "bca", t0 = bt$t0, t = C2$bootMedT, L = Lm)$bca[4:5] / C2$bootMed[2:3], c(1, 1), 1e-7)
test("BCa, mêmes tirages : z0 et accélération (moyenne)", za(C2$bootMeanT, bm$t0, Lb), C2$bootMeanZA, 1e-9)
test("BCa, mêmes tirages : bornes (boot.ci, moyenne ; rapport)", boot.ci(bm, type = "bca", t0 = bm$t0, t = C2$bootMeanT, L = Lb)$bca[4:5] / C2$bootMean[2:3], c(1, 1), 1e-7)
# 2) Tirages indépendants de R (boot.ci par défaut) : écart relatif des bornes < 3 % (avenant n° 1, § 2.3)
b1 <- c(bt$t0, boot.ci(bt, type = "bca")$bca[4:5]); b2 <- c(bm$t0, boot.ci(bm, type = "bca")$bca[4:5])
test("BCa, tirages de R : moyenne du coût (rapport JS/R)", C2$bootMean / b2, rep(1, 3), 0.03)
# Différence de médianes de montants arrondis à 5 000 GNF, borne basse proche de 0 : R lui-même varie de plus de 3 % d'une graine à l'autre.
# Critère retenu : chaque borne de JavaScript se trouve dans l'étendue des bornes de R sur 20 graines (enveloppe de Monte-Carlo).
env <- t(sapply(2026 + 0:19, function(s) { set.seed(s); boot.ci(boot(dd, bt$statistic, R = 2000, strata = factor(dd$provenance)), type = "bca")$bca[4:5] }))
inEnv <- c(C2$bootMed[2] >= min(env[, 1]) && C2$bootMed[2] <= max(env[, 1]), C2$bootMed[3] >= min(env[, 2]) && C2$bootMed[3] <= max(env[, 2]))
test("BCa, tirages de R : médianes, bornes JS dans l'enveloppe de 20 graines", as.numeric(inEnv), c(1, 1), 0.5)
cat(sprintf("         (médianes : JS %s / %s ; R sur 20 graines : basse %s à %s, haute %s à %s)\n", round(C2$bootMed[2]), round(C2$bootMed[3]),
  round(min(env[, 1])), round(max(env[, 1])), round(min(env[, 2])), round(max(env[, 2]))))

# Étape B3a : données appariées (McNemar, Stuart-Maxwell recodé, t apparié, Wilcoxon signé) et concordance (Kappa simple et pondéré recodés
# avec l'erreur type de Fleiss, Cohen et Everitt, PABAK, ICC à partir des carrés moyens d'aov(), Bland-Altman avec mean, sd et qt)
P3 <- J$b3a; lk3 <- read.csv2("donnees_likert_fictives.csv", encoding = "UTF-8", dec = ".", na.strings = "", colClasses = "character")
tabQ <- function(a, b, lv) { ok <- a %in% lv & b %in% lv; table(factor(a[ok], lv), factor(b[ok], lv)) }
numP <- function(a, b) { a <- as.numeric(a); b <- as.numeric(b); ok <- is.finite(a) & is.finite(b); list(a = a[ok], b = b[ok]) }
smR <- function(t) { k <- nrow(t); n <- rowSums(t); m <- colSums(t); d <- (n - m)[-k]; V <- -(t + base::t(t)); diag(V) <- n + m - 2 * diag(t); V <- V[-k, -k, drop = FALSE]
  s <- as.numeric(d %*% solve(V) %*% d); c(s, k - 1, pchisq(s, k - 1, lower.tail = FALSE)) }
NV <- c("Faible", "Moyen", "Élevé"); tC <- tabQ(lk3$connait_signes_avant, lk3$connait_signes_apres, c("Non", "Oui")); mR <- mcnemar.test(tC)
test("B3a McNemar : tableau avant × après", as.vector(t(tC)), P3$tC, 0.5)
test("B3a McNemar : khi-deux corrigé, p, p exact (binom.test)", c(mR$statistic, mR$p.value, binom.test(tC[1, 2], tC[1, 2] + tC[2, 1])$p.value), P3$mc, 1e-9)
test("B3a Stuart-Maxwell, k = 2 = McNemar sans correction", c(mcnemar.test(tC, correct = FALSE)$statistic, mcnemar.test(tC, correct = FALSE)$p.value), P3$sm2, 1e-9)
tN <- tabQ(lk3$niveau_connaissance_avant, lk3$niveau_connaissance_apres, NV)
test("B3a Stuart-Maxwell 3 × 3 (recodé) : statistique, ddl, p", smR(tN), P3$sm3, 1e-9)
c40 <- lk3[1:40, ]; t40 <- tabQ(c40$connait_signes_avant, c40$connait_signes_apres, c("Non", "Oui"))
test("B3a McNemar exact (40 premières lignes) : b + c, p exact, p khi-deux", c(t40[1, 2] + t40[2, 1], binom.test(t40[1, 2], t40[1, 2] + t40[2, 1])$p.value, mcnemar.test(t40)$p.value), P3$mc40, 1e-9)
sc <- numP(lk3$score_avant, lk3$score_apres); tt <- t.test(sc$b, sc$a, paired = TRUE); dd <- sc$b - sc$a
test("B3a t apparié : n, moyenne, ET, t, ddl, p, IC, dz", c(length(dd), mean(dd), sd(dd), tt$statistic, tt$parameter, tt$p.value, tt$conf.int, mean(dd) / sd(dd)), P3$pt, 1e-9)
# |z| tiré de la valeur p de R ; si p est trop petite pour être représentée (0), |z| est recalculé à partir du V de R (correction de continuité et des ex aequo)
# différences arrondies à 9 décimales avant le classement (vrais ex aequo malgré la virgule flottante), comme PaluAlerte et SPSS
wsR <- function(a, b) { d <- round(b - a, 9); w <- wilcox.test(d, exact = FALSE, correct = TRUE); d <- d[d != 0]; n <- length(d); V <- unname(w$statistic)
  z <- if (w$p.value > 1e-280) qnorm(w$p.value / 2, lower.tail = FALSE) else { nt <- table(rank(abs(d))); (abs(V - n * (n + 1) / 4) - 0.5) / sqrt(n * (n + 1) * (2 * n + 1) / 24 - sum(nt^3 - nt) / 48) }
  c(V, n, z, w$p.value, z / sqrt(n)) }
test("B3a Wilcoxon signé (score, ex aequo) : V, n, |z|, p, r", wsR(sc$a, sc$b), abs(P3$ws), 1e-7)
lg3 <- read.csv2("donnees_appariees_large_fictives.csv", encoding = "UTF-8", dec = ".", na.strings = "", colClasses = "character"); dl <- numP(lg3$douleur_avant, lg3$douleur_apres)
test("D4b Wilcoxon signé (douleur à une décimale, ex aequo à l'arrondi machine près) : V, n, |z|, p, r", wsR(dl$a, dl$b), abs(P3$wd), 1e-7)
at <- numP(lk3$attente_min_avant, lk3$attente_min_apres); test("B3a Wilcoxon signé (attente) : V, n, |z|, p, r", wsR(at$a, at$b), abs(P3$wa), 1e-7)
kapR <- function(t, quad = FALSE) { k <- nrow(t); N <- sum(t); p <- t / N; pr <- rowSums(p); pc <- colSums(p); W <- if (quad) 1 - (outer(1:k, 1:k, "-") / (k - 1))^2 else diag(k)
  po <- sum(W * p); pe <- sum(W * outer(pr, pc)); ka <- (po - pe) / (1 - pe); wi <- as.vector(W %*% pc); wj <- as.vector(base::t(W) %*% pr)
  A <- sum(p * (W - outer(wi, wj, "+") * (1 - ka))^2); B <- sum(outer(pr, pc) * (W - outer(wi, wj, "+"))^2)
  se <- sqrt((A - (ka - pe * (1 - ka))^2) / (N * (1 - pe)^2)); se0 <- sqrt((B - pe^2) / (N * (1 - pe)^2)); z <- ka / se0; ag <- sum(diag(p))
  c(ka, se, ka - qnorm(0.975) * se, ka + qnorm(0.975) * se, se0, z, 2 * pnorm(-abs(z)), ag, (k * ag - 1) / (k - 1)) }
tT <- tabQ(lk3$tdr_lecteur_1, lk3$tdr_lecteur_2, c("Négatif", "Positif")); tK <- tabQ(lk3$risque_enqueteur_1, lk3$risque_enqueteur_2, NV)
test("B3a Kappa : tableaux des deux lecteurs et des deux enquêteurs", c(as.vector(t(tT)), as.vector(t(tK))), c(P3$tT, P3$tK), 0.5)
test("B3a Kappa simple (TDR) : κ, ET, IC, ET0, z, p, accord, PABAK", kapR(tT), P3$kT, 1e-9)
test("B3a Kappa simple (risque, 3 modalités)", kapR(tK), P3$kS, 1e-9)
test("B3a Kappa pondéré quadratique (risque)", kapR(tK, TRUE), P3$kW, 1e-9)
# Kappa pondéré quadratique = ICC de cohérence des rangs (identité de Fleiss et Cohen, 1973) : contrôle indépendant de l'estimation
kq <- with(lk3[lk3$risque_enqueteur_1 %in% NV & lk3$risque_enqueteur_2 %in% NV, ], { a <- match(risque_enqueteur_1, NV); b <- match(risque_enqueteur_2, NV); n <- length(a)
  sa <- sum((a - mean(a))^2) / n; sb <- sum((b - mean(b))^2) / n; 2 * sum((a - mean(a)) * (b - mean(b))) / n / (sa + sb + (mean(a) - mean(b))^2) })
test("B3a Kappa pondéré quadratique = formule de Fleiss et Cohen (1973)", kq, P3$kW[1], 1e-9)
iccR <- function(a, b) { n <- length(a); k <- 2; d <- data.frame(y = c(a, b), s = factor(rep(1:n, 2)), r = factor(rep(1:2, each = n)))
  ms <- summary(aov(y ~ s + r, d))[[1]][["Mean Sq"]]; MSR <- ms[1]; MSC <- ms[2]; MSE <- ms[3]; F0 <- MSR / MSE
  iC <- (MSR - MSE) / (MSR + (k - 1) * MSE); FL <- F0 / qf(0.975, n - 1, (n - 1) * (k - 1)); FU <- F0 * qf(0.975, (n - 1) * (k - 1), n - 1)
  iA <- (MSR - MSE) / (MSR + (k - 1) * MSE + k * (MSC - MSE) / n); a2 <- k * iA / (n * (1 - iA)); b2 <- 1 + k * iA * (n - 1) / (n * (1 - iA))
  v <- (a2 * MSC + b2 * MSE)^2 / ((a2 * MSC)^2 / (k - 1) + (b2 * MSE)^2 / ((n - 1) * (k - 1))); FL2 <- qf(0.975, n - 1, v); FU2 <- qf(0.975, v, n - 1)
  c(n, MSR, MSC, MSE, iA, n * (MSR - FL2 * MSE) / (FL2 * (k * MSC + (k * n - k - n) * MSE) + n * MSR), n * (FU2 * MSR - MSE) / (k * MSC + (k * n - k - n) * MSE + n * FU2 * MSR),
    iC, (FL - 1) / (FL + k - 1), (FU - 1) / (FU + k - 1)) }
pa <- numP(lk3$pas_mmhg_1, lk3$pas_mmhg_2); test("B3a ICC(A,1) et ICC(C,1) avec IC (carrés moyens d'aov, qf)", iccR(pa$a, pa$b), P3$icc, 1e-7)
dB <- pa$a - pa$b; mB <- (pa$a + pa$b) / 2; nB <- length(dB); sB <- sd(dB); qB <- qt(0.975, nB - 1); lo <- mean(dB) - qnorm(0.975) * sB; hi <- mean(dB) + qnorm(0.975) * sB; seL <- sB * sqrt(3 / nB)
sl <- summary(lm(dB ~ mB))$coefficients
test("B3a Bland-Altman : biais, ET, IC, limites et leurs IC, pente et p", c(nB, mean(dB), sB, mean(dB) + c(-1, 1) * qB * sB / sqrt(nB), lo, hi, lo + c(-1, 1) * qB * seL, hi + c(-1, 1) * qB * seL, sl[2, 1], sl[2, 4]), P3$ba, 1e-9)
# Format long : la même information, une ligne par personne et par temps, redonne le tableau du format large
lg3 <- read.csv2("donnees_appariees_long_fictives.csv", encoding = "UTF-8", na.strings = "", colClasses = "character"); wl <- reshape(lg3[, c("id", "temps", "connait_signes")], idvar = "id", timevar = "temps", direction = "wide")
test("B3a format long remis en format large : même tableau McNemar", as.vector(t(tabQ(wl[["connait_signes.Avant"]], wl[["connait_signes.Après"]], c("Non", "Oui")))), P3$tC, 0.5)
# Étape B3b : régression ordinale (MASS::polr, optimisation resserrée) et test de Brant recodé à partir des régressions logistiques binaires (glm)
P4 <- J$b3b; od <- read.csv2("donnees_ordinales_fictives.csv", encoding = "UTF-8", dec = ".", na.strings = "", colClasses = "character")
SAT <- c("Pas du tout satisfaite", "Peu satisfaite", "Moyennement satisfaite", "Satisfaite", "Très satisfaite"); od <- od[!is.na(od$age) & od$satisfaction %in% SAT, ]
od$y <- factor(od$satisfaction, levels = SAT, ordered = TRUE); od$urb <- as.numeric(od$zone == "Urbain"); od$age <- as.numeric(od$age); od$bon <- as.numeric(od$accueil == "Bon")
pm <- MASS::polr(y ~ urb + age + bon, data = od, Hess = TRUE, control = list(reltol = 1e-14, maxit = 1000)); vc <- sqrt(diag(vcov(pm)))
test("B3b polr : n, β, ζ", c(nrow(od), coef(pm), pm$zeta), c(P4$n, P4$beta, P4$theta), 1e-5)
test("B3b polr : erreurs types de β et ζ (hessienne)", c(vc[1:3], vc[4:7]), c(P4$se, P4$seTheta), 1e-4)
ciR <- exp(cbind(coef(pm), confint.default(pm)))
test("B3b polr : OR cumulés et IC de Wald 95 % = exp(confint.default())", as.vector(t(ciR)), P4$orCI, 1e-4)
test("B3b polr : log-vraisemblance", as.numeric(logLik(pm)), P4$ll, 1e-6)
brR <- function(d) { X <- cbind(1, d$urb, d$age, d$bon); yi <- as.integer(d$y) - 1; J <- 4; p <- 3
  fits <- lapply(0:(J - 1), function(j) glm(as.numeric(yi > j) ~ urb + age + bon, family = binomial, data = d, control = glm.control(epsilon = 1e-14, maxit = 100)))
  mu <- sapply(fits, fitted); Ai <- lapply(1:J, function(j) solve(t(X) %*% (X * (mu[, j] * (1 - mu[, j]))))); V <- matrix(0, p * J, p * J)
  for (j in 1:J) for (l in j:J) { B <- if (j == l) Ai[[j]] else Ai[[j]] %*% (t(X) %*% (X * (mu[, l] - mu[, j] * mu[, l]))) %*% Ai[[l]]
    V[(j - 1) * p + 1:p, (l - 1) * p + 1:p] <- B[-1, -1]; V[(l - 1) * p + 1:p, (j - 1) * p + 1:p] <- t(B[-1, -1]) }
  bs <- unlist(lapply(fits, function(f) coef(f)[-1]))
  wd <- function(cols) { D <- do.call(rbind, lapply(2:J, function(j) t(sapply(cols, function(m) { r <- rep(0, p * J); r[m] <- 1; r[(j - 1) * p + m] <- -1; r }))))
    d <- D %*% bs; s <- as.numeric(t(d) %*% solve(D %*% V %*% t(D)) %*% d); c(s, nrow(D), pchisq(s, nrow(D), lower.tail = FALSE)) }
  list(omni = wd(1:3), vars = c(wd(1), wd(2), wd(3)), cut = bs) }
bR <- brR(od)
test("B3b Brant global : χ², ddl, p", bR$omni, P4$brOmni, 1e-6)
test("B3b Brant par variable (zone, âge, accueil) : χ², ddl, p", bR$vars, P4$brVars, 1e-6)
test("B3b logits binaires successifs : pentes (glm)", bR$cut, P4$cut, 1e-6)
# Étape C3c : score CAP (8 items notés 0/1, répondants complets), niveaux à 60 et 80 %, alpha de Cronbach
cp <- read.csv2("donnees_cap_fictives.csv"); pc <- 100 * rowSums(cp) / ncol(cp); pc[is.na(pc)] <- -1
test("Score CAP : % du score maximal (répondants ayant répondu à tous les items)", pc, J$cap$pct, 1e-12)
pv <- pc[pc >= 0]; test("Score CAP : effectifs des niveaux (< 60, 60 à < 80, >= 80 %)", as.numeric(table(cut(pv, c(-Inf, 60, 80, Inf), right = FALSE))), J$cap$n, 1e-12)
cc <- na.omit(cp); kk <- ncol(cc); test("Score CAP : alpha de Cronbach (formule de Cronbach, items 0/1)", kk/(kk - 1) * (1 - sum(apply(cc, 2, var)) / var(rowSums(cc))), J$cap$alpha, 1e-10)
# Étape D2 bis : estimation sur domaine, plan complet gardé et calcul restreint au sous-groupe (subset() du package survey) ;
# le milieu urbain manque dans des grappes entières et dans toute la strate Sud
local({ dm <- read.csv("donnees_enquete_domaines_fictives.csv", sep = ";", na.strings = "", encoding = "UTF-8"); dm$y <- as.numeric(dm$moustiquaire == "Oui")
  op <- options(survey.lonely.psu = "certainty"); on.exit(options(op)); JD <- J$domaine
  DM <- svydesign(ids = ~grappe, strata = ~strate, weights = ~poids, data = dm, nest = TRUE)
  cip <- function(s, f) { r <- svyciprop(f, s, method = "logit"); c(coef(r), SE(r), attr(r, "ci")) }
  test("Domaine : % pondéré et IC, milieu urbain (subset)", cip(subset(DM, milieu == "Urbain" & !is.na(y)), ~y), JD$urbain)
  test("Domaine : % pondéré et IC, milieu rural (subset)", cip(subset(DM, milieu == "Rural" & !is.na(y)), ~y), JD$rural)
  sf <- subset(DM, !is.na(sexe)); mf <- svymean(~I(sexe == "Femme"), sf, deff = "replace")
  test("Domaine : % de femmes parmi les réponses, IC et effet de plan", c(cip(sf, ~I(sexe == "Femme")), deff(mf)[2]), JD$femme)
  m1 <- svyglm(y ~ sexe, subset(DM, !is.na(y) & !is.na(sexe)), family = quasibinomial())
  test("Domaine : svyglm sur les observations complètes", c(coef(m1), SE(m1), summary(m1)$coef[, 4], m1$df.residual), unlist(JD$glmSexe[c("beta", "se", "p", "df")]))
  m2 <- svyglm(y ~ I(age_groupe == "50 ans et plus"), subset(DM, !is.na(y) & !is.na(sexe) & milieu == "Urbain"), family = quasibinomial())
  test("Domaine : svyglm dans le milieu urbain (strate absente)", c(coef(m2), SE(m2), summary(m2)$coef[, 4], m2$df.residual), unlist(JD$glmUrbain[c("beta", "se", "p", "df")])) })
# Étape D3 : 3 strates de 2 grappes ; avec 4 paramètres, svyglm n'a plus de degré de liberté (df.residual = 0) et ne donne pas de valeur p
local({ dp <- read.csv("donnees_enquete_peu_grappes_fictives.csv", sep = ";", encoding = "UTF-8"); dp$y <- as.numeric(dp$moustiquaire == "Oui"); dp$source_eau <- factor(dp$source_eau, c("Forage", "Puits", "Rivière", "Robinet"))
  op <- options(survey.lonely.psu = "certainty"); on.exit(options(op)); JN <- J$ddlNul
  DP <- svydesign(ids = ~grappe, strata = ~strate, weights = ~poids, data = dp, nest = TRUE)
  m0 <- svyglm(y ~ source_eau, DP, family = quasibinomial()); m1 <- svyglm(y ~ sexe, DP, family = quasibinomial())
  test("Aucun degré de liberté : coefficients et erreurs types", c(coef(m0), SE(m0)), c(JN$beta, JN$se))
  test("Aucun degré de liberté : R sans valeur p, PaluAlerte « non calculable »", c(m0$df.residual == 0, all(is.na(summary(m0)$coef[, 4]))), c(JN$dfLow, JN$pNaN), 0.5)
  test("Même plan, 2 paramètres : 2 degrés de liberté et valeurs p", c(coef(m1), SE(m1), summary(m1)$coef[, 4], m1$df.residual, 0), c(JN$sexe$beta, JN$sexe$se, JN$sexe$p, JN$sexe$df, JN$sexe$dfLow)) })
cat(sprintf("\nBilan : %d test(s) réussi(s), %d échec(s).\n", ok, ko))
