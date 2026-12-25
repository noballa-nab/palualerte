# PaluAlerte : exécution du code R produit pour chaque rapport (étape D1) et comparaison aux tableaux du rapport.
# Usage (dans tests/) : node essai_code_R.js, puis Rscript verifier_code_R.R
# Chaque tableau de R (liste TAB, mêmes numéros que le rapport) doit avoir exactement les mêmes cellules que le tableau affiché ;
# chaque figure de la liste FIG doit pouvoir être construite par ggplot2.
suppressPackageStartupMessages({ library(jsonlite); library(ggplot2) })
racine <- normalizePath("sortie_code_R"); ok <- 0; ko <- 0
note <- function(res, msg) { if (res) { ok <<- ok + 1; cat("RÉUSSI :", msg, "\n") } else { ko <<- ko + 1; cat("ÉCHEC  :", msg, "\n") } }
for (cas in list.dirs(racine, recursive = FALSE)) {
  nom <- basename(cas); att <- fromJSON(file.path(cas, "attendu.json"), simplifyVector = FALSE)
  old <- setwd(cas); env <- new.env(); grDevices::pdf(NULL)
  # Avis de dépréciation (ggplot2 et autres paquets du « lifecycle ») : tous affichés, puis recensés
  op <- options(lifecycle_verbosity = "warning"); dep <- character(0)
  err <- tryCatch({ withCallingHandlers(capture.output(sys.source("analyse.R", envir = env, keep.source = FALSE)),
      warning = function(w) { m <- conditionMessage(w); if (grepl("deprecat|d.pr.ci|obsol|was translated to|defunct|superseded", m, ignore.case = TRUE)) dep <<- c(dep, m); invokeRestart("muffleWarning") },
      message = function(m) { s <- conditionMessage(m); if (grepl("deprecat|d.pr.ci|obsol|was translated to|defunct|superseded", s, ignore.case = TRUE)) { dep <<- c(dep, s); invokeRestart("muffleMessage") } }); NULL },
    error = function(e) conditionMessage(e)); options(op)
  grDevices::dev.off(); setwd(old)
  note(is.null(err), sprintf("%s : analyse.R exécuté sans erreur%s", nom, if (is.null(err)) "" else paste0(" (", err, ")")))
  note(!length(dep), sprintf("%s : aucun avis de dépréciation%s", nom, if (length(dep)) paste0(" (", paste(head(unique(trimws(dep)), 2), collapse = " | "), ")") else ""))
  if (!is.null(err)) next
  for (lab in names(att$tabs)) {
    attendu <- att$tabs[[lab]]; obtenu <- env$TAB[[lab]]
    if (is.null(obtenu)) { note(FALSE, sprintf("%s : %s absent de TAB", nom, lab)); next }
    M <- as.matrix(obtenu); M[is.na(M)] <- ""; M <- trimws(M)
    A <- do.call(rbind, lapply(attendu, function(r) trimws(unlist(r))))
    same <- identical(dim(M), dim(A)) && all(M == A)
    # Test exact de Fisher-Freeman-Halton (lettre c) : valeur p estimée par 20 000 simulations, différentes dans R et dans PaluAlerte ; écart toléré de 0,02
    ap <- Filter(function(a) a[[1]] == lab, att$approx)
    if (!same && length(ap) && identical(dim(M), dim(A))) { num <- function(s) suppressWarnings(as.numeric(sub(",", ".", gsub("[^0-9,.]", "", s), fixed = TRUE)))
      D <- M != A; okc <- TRUE; for (i in which(rowSums(D) > 0)) for (j in which(D[i, ])) okc <- okc && any(vapply(ap, function(a) a[[2]] == i, TRUE)) && isTRUE(abs(num(M[i, j]) - num(A[i, j])) <= 0.02)
      if (okc) { same <- TRUE; cat("  (valeurs p de Fisher-Freeman-Halton simulées : écart ≤ 0,02)\n") } }
    if (!same && identical(dim(M), dim(A))) { w <- which(M != A, arr.ind = TRUE); for (k in seq_len(min(8, nrow(w)))) cat(sprintf("  ligne %d, colonne %d : attendu « %s », obtenu « %s »\n", w[k, 1], w[k, 2], A[w[k, 1], w[k, 2]], M[w[k, 1], w[k, 2]])) }
    else if (!same) { cat("  attendu :\n"); print(A); cat("  obtenu :\n"); print(unname(M)) }
    note(same, sprintf("%s : %s identique au rapport (%d lignes)", nom, lab, nrow(A)))
  }
  for (tx in att$textes) note(isTRUE(tx$ok), sprintf("%s : « %s » présent dans le rapport", nom, tx$s))
  nf <- 0; for (f in names(env$FIG)) { g <- tryCatch({ ggplot_build(env$FIG[[f]]); TRUE }, error = function(e) FALSE); if (!g) note(FALSE, sprintf("%s : %s non construite", nom, f)) else nf <- nf + 1 }
  note(nf == length(env$FIG) && nf > 0, sprintf("%s : %d figure(s) ggplot2 construite(s)", nom, nf))
}
cat(sprintf("\nCode R : %d contrôle(s) réussi(s), %d échec(s).\n", ok, ko))
