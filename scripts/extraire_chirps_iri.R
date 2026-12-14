# PaluAlerte — Pluie CHIRPS par zone, méthode robuste pour connexion lente
# Conception : Moriba Maomou, Université de Labé. Licence MIT.
#
# Le serveur de l'IRI (Université Columbia) découpe lui-même CHIRPS v2.0 (0,05°, mm par mois)
# sur le rectangle du pays : on télécharge seulement quelques fichiers de 3 à 5 Mo (un par période de 5 ans)
# au lieu de centaines de grilles. Chaque fichier téléchargé est gardé : si la connexion coupe,
# relancez le script, il reprend où il s'était arrêté.
#
# Le fichier produit se dépose dans PaluAlerte > « Données de l'auteur », type « CHIRPS – pluie mensuelle ».
#
# Paramètres à modifier :
ISO3    <- "GIN"         # code ISO du pays
NIVEAU  <- "ADM2"        # "ADM1" = régions ; "ADM2" = préfectures (Guinée) ; "ADM0" = pays entier
DEBUT   <- 1991          # première année (1991 au plus tard pour les normales 1991-2020)
FIN     <- 2025          # dernière année (les données de l'IRI s'arrêtent mi-2025)
SORTIE  <- sprintf("chirps_%s_%s.csv", tolower(ISO3), tolower(NIVEAU))
DOSSIER <- "chirps_iri"  # fichiers téléchargés

# install.packages(c("terra", "sf", "jsonlite"))
options(timeout = 3600)
library(terra); library(sf); library(jsonlite)

# 1. Contours geoBoundaries
contours <- function(iso, adm) {
  meta <- fromJSON(sprintf("https://www.geoboundaries.org/api/current/gbOpen/%s/%s/", iso, adm))
  url  <- sub("https://github.com/wmgeolab/geoBoundaries/raw/",
              "https://media.githubusercontent.com/media/wmgeolab/geoBoundaries/", meta$gjDownloadURL, fixed = TRUE)
  g <- st_read(url, quiet = TRUE)
  g$zone <- if (adm == "ADM0") "PAYS" else g$shapeName
  vect(st_make_valid(g[, "zone"]))
}
Z <- contours(ISO3, NIVEAU)
e <- ext(Z) + 0.2
dir.create(DOSSIER, showWarnings = FALSE)
MOIS <- c("Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec")

# 2. Téléchargement par périodes de 5 ans (rectangle du pays seulement)
periodes <- lapply(seq(DEBUT, FIN, by = 5), function(a) c(a, min(a + 4, FIN)))
fichier_periode <- function(p) {
  f <- file.path(DOSSIER, sprintf("chirps_%s_%d_%d.nc", ISO3, p[1], p[2]))
  if (file.exists(f) && file.size(f) > 10000) return(f)
  u <- sprintf(paste0("https://iridl.ldeo.columbia.edu/SOURCES/.UCSB/.CHIRPS/.v2p0/.monthly/.global/.precipitation/",
                      "X/%.2f/%.2f/RANGEEDGES/Y/%.2f/%.2f/RANGEEDGES/T/(Jan%%20%d)/(Dec%%20%d)/RANGEEDGES/data.nc"),
               e$xmin, e$xmax, e$ymin, e$ymax, p[1], p[2])
  for (essai in 1:4) {
    cat(sprintf("Téléchargement %d-%d (essai %d)…\n", p[1], p[2], essai))
    ok <- try(download.file(u, f, mode = "wb", quiet = TRUE), silent = TRUE)
    if (!inherits(ok, "try-error") && file.exists(f) && file.size(f) > 10000) return(f)
    Sys.sleep(15)
  }
  if (file.exists(f)) file.remove(f)
  NA_character_
}

# 3. Moyenne de chaque zone, pondérée par la fraction de chaque pixel couverte, pour tous les mois d'un fichier
moyennes <- function(r, Z) {
  r <- clamp(r, lower = 0, values = FALSE)                       # valeurs négatives = manquantes
  e <- terra::extract(r, Z, exact = TRUE)
  w <- e$fraction; id <- e$ID; v <- as.matrix(e[, 2:(ncol(e) - 1), drop = FALSE])
  t(sapply(split(seq_along(id), id), function(ix) { vv <- v[ix, , drop = FALSE]; ww <- w[ix]
    colSums(vv * ww, na.rm = TRUE) / colSums((!is.na(vv)) * ww) }))
}

res <- list(); manque <- character(0)
for (p in periodes) {
  f <- fichier_periode(p)
  if (is.na(f)) { manque <- c(manque, sprintf("%d-%d", p[1], p[2])); next }
  r <- rast(f)
  mois <- unlist(lapply(p[1]:p[2], function(a) sprintf("%d-%02d", a, 1:12)))[seq_len(nlyr(r))]
  M <- moyennes(r, Z); if (is.null(dim(M))) M <- matrix(M, nrow = 1)
  for (j in seq_along(mois)) res[[length(res) + 1]] <- data.frame(iso3 = ISO3, zone = Z$zone[as.integer(rownames(M))],
                                                                  mois = mois[j], pluie_mm = round(M[, j], 1), source = "CHIRPS v2.0 (IRI)")
  cat(sprintf("%d-%d : %d mois traités\n", p[1], p[2], nlyr(r)))
}
if (!length(res)) stop("Aucune période téléchargée. Vérifiez la connexion puis relancez le script.")
out <- do.call(rbind, res)

# 4. Écriture en UTF-8
cel <- function(x) { x <- if (is.numeric(x)) sub(".", ",", format(x, trim = TRUE), fixed = TRUE) else enc2utf8(as.character(x)); x[is.na(x) | x == "NA"] <- ""; x }
lignes <- c(paste(names(out), collapse = ";"), do.call(paste, c(lapply(out, cel), sep = ";")))
con <- file(SORTIE, open = "wb"); writeLines(enc2utf8(lignes), con, useBytes = TRUE); close(con)
cat("\nFichier écrit :", SORTIE, "—", nrow(out), "lignes,", length(unique(out$zone)), "zones,",
    length(unique(out$mois)), "mois (", min(out$mois), "à", max(out$mois), ")\n")
if (length(manque)) cat("Périodes non téléchargées (relancez le script) :", paste(manque, collapse = ", "), "\n")
