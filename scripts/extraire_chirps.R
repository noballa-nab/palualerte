# PaluAlerte — Extraction de la pluie CHIRPS par zone (pays, régions, préfectures)
# Conception : Moriba Maomou, Université de Labé. Licence MIT.
# Version 2 du script : CHIRPS v3.0 (qui remplace CHIRPS v2.0), lecture directe sur le serveur.
#
# Le script lit chaque grille mensuelle directement sur le serveur du Climate Hazards Center
# et n'en garde que le rectangle du pays (quelques centaines de Ko par mois) : il n'est plus
# nécessaire de télécharger les grilles entières. Chaque mois lu est conservé dans le dossier
# DOSSIER : si le script est interrompu, relancez-le, il reprend où il s'était arrêté.
#
# Le fichier produit se dépose dans PaluAlerte > « Données de l'auteur », type « CHIRPS – pluie mensuelle ».
#
# Paramètres à modifier :
ISO3    <- "GIN"        # code ISO du pays
NIVEAU  <- "ADM2"       # "ADM1" = régions ; "ADM2" = préfectures (Guinée) ; "ADM0" = pays entier
ANNEES  <- 1991:2025    # 1991-2020 au minimum pour les normales
SORTIE  <- sprintf("chirps_%s_%s.csv", tolower(ISO3), tolower(NIVEAU))
DOSSIER <- "chirps_mois" # copies locales des mois déjà lus

# install.packages(c("terra", "sf", "jsonlite"))
options(timeout = 1800)
library(terra); library(sf); library(jsonlite)

# Adresses essayées dans l'ordre : CHIRPS v3.0 Afrique, CHIRPS v3.0 mondial, CHIRPS v2.0 Afrique
SOURCES <- c(
  "v3.0" = "https://data.chc.ucsb.edu/products/CHIRPS/v3.0/monthly/africa/tifs/chirps-v3.0.%d.%02d.tif",
  "v3.0" = "https://data.chc.ucsb.edu/products/CHIRPS/v3.0/monthly/global/tifs/chirps-v3.0.%d.%02d.tif",
  "v2.0" = "https://data.chc.ucsb.edu/products/CHIRPS-2.0/africa_monthly/tifs/chirps-v2.0.%d.%02d.tif.gz")

# 1. Contours geoBoundaries (gbOpen)
contours <- function(iso, adm) {
  meta <- fromJSON(sprintf("https://www.geoboundaries.org/api/current/gbOpen/%s/%s/", iso, adm))
  url  <- sub("https://github.com/wmgeolab/geoBoundaries/raw/",
              "https://media.githubusercontent.com/media/wmgeolab/geoBoundaries/", meta$gjDownloadURL, fixed = TRUE)
  g <- st_read(url, quiet = TRUE)
  g$zone <- if (adm == "ADM0") "PAYS" else g$shapeName
  vect(st_make_valid(g[, "zone"]))
}
Z <- contours(ISO3, NIVEAU)
cadre <- ext(Z) + 0.2
dir.create(DOSSIER, showWarnings = FALSE)

# 2. Lecture d'un mois : copie locale si elle existe, sinon lecture directe du rectangle sur le serveur
VERSION <- NA_character_
lire_mois <- function(y, m) {
  loc <- file.path(DOSSIER, sprintf("chirps_%s_%d_%02d.tif", ISO3, y, m))
  if (file.exists(loc)) return(rast(loc))
  # une seule version de CHIRPS dans toute la série : celle du premier mois lu
  for (k in which(is.na(VERSION) | names(SOURCES) == VERSION)) {
    u <- sprintf(SOURCES[k], y, m)
    r <- try({
      src <- if (grepl("\\.gz$", u)) paste0("/vsigzip//vsicurl/", u) else paste0("/vsicurl/", u)
      crop(rast(src), cadre)
    }, silent = TRUE)
    if (!inherits(r, "try-error")) {
      VERSION <<- names(SOURCES)[k]
      writeRaster(r, loc, overwrite = TRUE)
      return(rast(loc))
    }
  }
  NULL
}

# 3. Moyenne de chaque zone, pondérée par la fraction de chaque pixel couverte (exact = TRUE)
moyenne_zone <- function(r, Z) {
  r[r < 0] <- NA                                  # -9999 = valeur manquante de CHIRPS
  e <- terra::extract(r, Z, exact = TRUE)
  names(e) <- c("ID", "v", "w")
  e <- e[!is.na(e$v), ]
  tapply(e$v * e$w, e$ID, sum) / tapply(e$w, e$ID, sum)
}

res <- list(); echecs <- character(0)
for (y in ANNEES) for (m in 1:12) {
  r <- lire_mois(y, m)
  if (is.null(r)) {
    echecs <- c(echecs, sprintf("%d-%02d", y, m))
    if (length(res) == 0 && length(echecs) >= 3)
      stop("Aucune grille CHIRPS n'a pu être lue (", paste(echecs, collapse = ", "), "). ",
           "Vérifiez la connexion, ou ouvrez dans le navigateur : https://data.chc.ucsb.edu/products/CHIRPS/v3.0/monthly/ ",
           "et envoyez une capture à l'auteur de PaluAlerte.")
    next
  }
  v <- moyenne_zone(r, Z)
  res[[length(res) + 1]] <- data.frame(iso3 = ISO3, zone = Z$zone[as.integer(names(v))],
                                       mois = sprintf("%d-%02d", y, m), pluie_mm = round(as.numeric(v), 1),
                                       source = paste("CHIRPS", VERSION))
  cat(sprintf("%d-%02d lu (CHIRPS %s)\r", y, m, VERSION))
}
out <- do.call(rbind, res)

# 4. Écriture en UTF-8 quelle que soit la langue du système
cel <- function(x) { x <- if (is.numeric(x)) sub(".", ",", format(x, trim = TRUE), fixed = TRUE) else enc2utf8(as.character(x)); x[is.na(x) | x == "NA"] <- ""; x }
lignes <- c(paste(names(out), collapse = ";"), do.call(paste, c(lapply(out, cel), sep = ";")))
con <- file(SORTIE, open = "wb"); writeLines(enc2utf8(lignes), con, useBytes = TRUE); close(con)
cat("\nFichier écrit :", SORTIE, "—", nrow(out), "lignes,", length(unique(out$zone)), "zones,",
    length(unique(out$mois)), "mois, source", unique(out$source), "\n")
if (length(echecs)) cat("Mois non disponibles :", paste(echecs, collapse = ", "), "\n")
# Déposer ensuite ce fichier dans PaluAlerte > Données de l'auteur > type « CHIRPS – pluie mensuelle ».
