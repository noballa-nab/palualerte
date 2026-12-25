# PaluAlerte : contrôle du script analyse_complete.R (étape D3), pour l'analyse libre et le projet guidé.
# Usage (dans tests/) : node essai_code_R.js, puis Rscript verifier_sortie_R.R
# Pour chaque rapport marqué « complet » dans essai_code_R.js, le script est lancé par Rscript (nouveau processus, comme chez l'utilisateur),
# puis on vérifie le dossier sortie_R/ :
#  - chaque tableau du rapport a son fichier tableaux/*.csv, avec exactement les mêmes cellules que le tableau affiché ;
#  - sortie_console.txt contient les tableaux dans l'ordre et sous les numéros du rapport ;
#  - chaque figure est un PNG de 300 dpi.
# Résultat attendu : « Sortie R : N contrôles réussis, 0 échec ».
suppressPackageStartupMessages(library(jsonlite))
local({ f <- sub("^--file=", "", grep("^--file=", commandArgs(FALSE), value = TRUE)); if (length(f)) setwd(dirname(normalizePath(f[1]))) })
racine <- normalizePath("sortie_code_R"); ok <- 0; ko <- 0; ncas <- 0
note <- function(res, msg) { if (isTRUE(res)) { ok <<- ok + 1; cat("RÉUSSI :", msg, "\n") } else { ko <<- ko + 1; cat("ÉCHEC  :", msg, "\n") } }
nom_fichier <- function(lab) gsub("^_+|_+$", "", gsub("[^A-Za-z0-9]+", "_", lab))
# Résolution d'un PNG : bloc pHYs (pixels par mètre) ; 300 dpi = 11 811 pixels par mètre
png_dpi <- function(f) { b <- readBin(f, "raw", file.info(f)$size); i <- grepRaw("pHYs", b, fixed = TRUE)
  if (!length(i)) return(NA); v <- b[(i + 4):(i + 7)]; sum(as.integer(v) * 256^(3:0)) * 0.0254 }
RSCRIPT <- file.path(R.home("bin"), if (.Platform$OS.type == "windows") "Rscript.exe" else "Rscript")
# Dépréciations (ggplot2 et autres paquets du « lifecycle ») : un profil R temporaire les fait toutes afficher, même les plus discrètes,
# puis la sortie d'erreur de Rscript ne doit contenir aucun message de dépréciation
PROFIL <- tempfile(fileext = ".R"); writeLines('options(lifecycle_verbosity = "warning")', PROFIL); Sys.setenv(R_PROFILE_USER = PROFIL)
DEPREC <- "deprecat|d.pr.ci|obsol|was translated to|defunct|superseded"
for (cas in list.dirs(racine, recursive = FALSE)) {
  dc <- file.path(cas, "complet"); if (!file.exists(file.path(dc, "analyse_complete.R"))) next
  nom <- basename(cas); ncas <- ncas + 1; att <- fromJSON(file.path(cas, "attendu.json"), simplifyVector = FALSE)
  unlink(file.path(dc, "sortie_R"), recursive = TRUE)
  st <- system2(RSCRIPT, shQuote(normalizePath(file.path(dc, "analyse_complete.R"))), stdout = file.path(dc, "rscript_sortie.txt"), stderr = file.path(dc, "rscript_erreurs.txt"))
  note(st == 0, sprintf("%s : Rscript analyse_complete.R terminé sans erreur%s", nom, if (st == 0) "" else paste0(" (", paste(tail(readLines(file.path(dc, "rscript_erreurs.txt"), warn = FALSE), 3), collapse = " | "), ")")))
  S <- file.path(dc, "sortie_R"); if (st != 0) next
  av <- grep(DEPREC, readLines(file.path(dc, "rscript_erreurs.txt"), encoding = "UTF-8", warn = FALSE), value = TRUE, ignore.case = TRUE)
  note(!length(av), sprintf("%s : aucun message de dépréciation pendant Rscript%s", nom, if (length(av)) paste0(" (", paste(head(unique(av), 2), collapse = " | "), ")") else ""))
  note(!file.exists(file.path(dc, "Rplots.pdf")), sprintf("%s : aucun fichier Rplots.pdf laissé dans le dossier", nom))
  sep <- if (grepl("_en$", nom)) "," else ";"
  for (lab in names(att$tabs)) {
    f <- file.path(S, "tableaux", paste0(nom_fichier(lab), ".csv"))
    if (!file.exists(f)) { note(FALSE, sprintf("%s : %s absent de sortie_R/tableaux", nom, basename(f))); next }
    M <- as.matrix(read.table(f, sep = sep, header = TRUE, quote = "\"", colClasses = "character", check.names = FALSE, na.strings = character(0), comment.char = "", encoding = "UTF-8", fileEncoding = "UTF-8"))
    M[is.na(M)] <- ""; M <- trimws(unname(M)); A <- do.call(rbind, lapply(att$tabs[[lab]], function(r) trimws(unlist(r))))
    same <- identical(dim(M), dim(A)) && all(M == A)
    # Fisher-Freeman-Halton : valeur p simulée, générateurs différents dans R et dans PaluAlerte ; écart toléré de 0,02 (comme verifier_code_R.R)
    ap <- Filter(function(a) a[[1]] == lab, att$approx)
    if (!same && length(ap) && identical(dim(M), dim(A))) { num <- function(s) suppressWarnings(as.numeric(sub(",", ".", gsub("[^0-9,.]", "", s), fixed = TRUE)))
      D <- M != A; okc <- TRUE; for (i in which(rowSums(D) > 0)) for (j in which(D[i, ])) okc <- okc && any(vapply(ap, function(a) a[[2]] == i, TRUE)) && isTRUE(abs(num(M[i, j]) - num(A[i, j])) <= 0.02)
      same <- okc }
    if (!same && identical(dim(M), dim(A))) { w <- which(M != A, arr.ind = TRUE); for (k in seq_len(min(5, nrow(w)))) cat(sprintf("  ligne %d, colonne %d : attendu « %s », obtenu « %s »\n", w[k, 1], w[k, 2], A[w[k, 1], w[k, 2]], M[w[k, 1], w[k, 2]])) }
    else if (!same) cat(sprintf("  dimensions : attendu %s, obtenu %s\n", paste(dim(A), collapse = " x "), paste(dim(M), collapse = " x ")))
    note(same, sprintf("%s : sortie_R/tableaux/%s identique au %s du rapport", nom, basename(f), lab))
  }
  # Console : tous les tableaux, dans l'ordre du rapport
  con <- readLines(file.path(S, "sortie_console.txt"), encoding = "UTF-8", warn = FALSE)
  pos <- vapply(names(att$tabs), function(lab) { i <- which(con == lab); if (length(i)) i[1] else NA_integer_ }, 1L)
  note(all(!is.na(pos)) && !is.unsorted(pos), sprintf("%s : sortie_console.txt contient les %d tableaux dans l'ordre du rapport", nom, length(pos)))
  note(any(grepl("sessionInfo|R version", con)), sprintf("%s : sortie_console.txt se termine par la description de la session R", nom))
  figs <- list.files(file.path(S, "figures"), pattern = "\\.png$", full.names = TRUE); dpi <- vapply(figs, png_dpi, 1)
  note(length(figs) > 0 && all(abs(dpi - 300) < 1), sprintf("%s : %d figure(s) PNG à 300 dpi dans sortie_R/figures", nom, length(figs)))
}
note(ncas >= 2, sprintf("%d paquet(s) « Analyse complète R » contrôlé(s) (analyse libre et projet guidé)", ncas))
cat(sprintf("\nSortie R : %d contrôle(s) réussi(s), %d échec(s).\n", ok, ko))
