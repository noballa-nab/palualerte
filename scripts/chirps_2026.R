# PaluAlerte — Pluie CHIRPS de l'année 2026 par préfecture (complément de la série 1991-2025)
# Conception : Moriba Maomou, Université de Labé. Licence MIT.
#
# Même méthode que extraire_chirps_iri.R, mais seulement pour 2026.
# Le script demande d'abord janvier à décembre 2026, puis recule d'un mois
# tant que le serveur refuse : il garde donc tous les mois déjà publiés.
# Le fichier produit se dépose dans PaluAlerte > « Données de l'auteur », type « CHIRPS – pluie mensuelle ».

ISO3    <- "GIN"
NIVEAU  <- "ADM2"
ANNEE   <- 2026
SORTIE  <- sprintf("chirps_%s_%s_%d.csv", tolower(ISO3), tolower(NIVEAU), ANNEE)
DOSSIER <- "chirps_iri"

options(timeout = 3600)
library(terra); library(sf); library(jsonlite)

# 1. Contours des préfectures (geoBoundaries)
meta <- fromJSON(sprintf("https://www.geoboundaries.org/api/current/gbOpen/%s/%s/", ISO3, NIVEAU))
url  <- sub("https://github.com/wmgeolab/geoBoundaries/raw/",
            "https://media.githubusercontent.com/media/wmgeolab/geoBoundaries/", meta$gjDownloadURL, fixed = TRUE)
g <- st_read(url, quiet = TRUE); g$zone <- g$shapeName
Z <- vect(st_make_valid(g[, "zone"]))
e <- ext(Z) + 0.2
dir.create(DOSSIER, showWarnings = FALSE)
MOIS <- c("Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec")

# 2. Téléchargement : de janvier jusqu'au dernier mois publié
f <- file.path(DOSSIER, sprintf("chirps_%s_%d.nc", ISO3, ANNEE))
if (file.exists(f)) file.remove(f)          # toujours reprendre la version la plus récente
fin <- NA
for (m in 12:1) {
  u <- sprintf(paste0("https://iridl.ldeo.columbia.edu/SOURCES/.UCSB/.CHIRPS/.v2p0/.monthly/.global/.precipitation/",
                      "X/%.2f/%.2f/RANGEEDGES/Y/%.2f/%.2f/RANGEEDGES/T/(Jan%%20%d)/(%s%%20%d)/RANGEEDGES/data.nc"),
               e$xmin, e$xmax, e$ymin, e$ymax, ANNEE, MOIS[m], ANNEE)
  cat(sprintf("Essai : janvier à %s %d…\n", MOIS[m], ANNEE))
  ok <- try(download.file(u, f, mode = "wb", quiet = TRUE), silent = TRUE)
  if (!inherits(ok, "try-error") && file.exists(f) && file.size(f) > 5000) { fin <- m; break }
  if (file.exists(f)) file.remove(f)
}
if (is.na(fin)) stop("Aucun mois de ", ANNEE, " n'est encore disponible (ou la connexion a échoué). Réessayez plus tard.")

# 3. Moyenne de chaque préfecture, pondérée par la part de chaque pixel dans la préfecture
r <- clamp(rast(f), lower = 0, values = FALSE)
n <- nlyr(r)
mois <- sprintf("%d-%02d", ANNEE, seq_len(n))
x <- terra::extract(r, Z, exact = TRUE)
w <- x$fraction; id <- x$ID; v <- as.matrix(x[, 2:(ncol(x) - 1), drop = FALSE])
M <- t(sapply(split(seq_along(id), id), function(ix) { vv <- v[ix, , drop = FALSE]; ww <- w[ix]
  colSums(vv * ww, na.rm = TRUE) / colSums((!is.na(vv)) * ww) }))
if (is.null(dim(M)) || ncol(M) != n) M <- matrix(M, ncol = n)
out <- do.call(rbind, lapply(seq_len(n), function(j)
  data.frame(iso3 = ISO3, zone = Z$zone[as.integer(rownames(M))], mois = mois[j],
             pluie_mm = round(M[, j], 1), source = "CHIRPS v2.0 (IRI)")))

# 4. Écriture en UTF-8
cel <- function(x) { x <- if (is.numeric(x)) sub(".", ",", format(x, trim = TRUE), fixed = TRUE) else enc2utf8(as.character(x)); x[is.na(x) | x == "NA"] <- ""; x }
lignes <- c(paste(names(out), collapse = ";"), do.call(paste, c(lapply(out, cel), sep = ";")))
con <- file(SORTIE, open = "wb"); writeLines(enc2utf8(lignes), con, useBytes = TRUE); close(con)

# 5. Contrôle immédiat pour Labé
NORMALE_LABE <- c(1, 3, 7, 26, 129, 202, 368, 453, 276, 142, 26, 3)   # CHIRPS 1991-2020, mm
lab <- out[out$zone == "Labe", ]
cat("\nFichier écrit :", SORTIE, "—", nrow(out), "lignes,", length(unique(out$zone)), "préfectures,",
    n, "mois (", mois[1], "à", mois[n], ")\n\n")
if (nrow(lab)) {
  tot <- sum(lab$pluie_mm); nor <- sum(NORMALE_LABE[seq_len(n)])
  print(data.frame(mois = lab$mois, pluie_2026 = lab$pluie_mm, normale = NORMALE_LABE[seq_len(n)]), row.names = FALSE)
  cat(sprintf("\nLabé, %s à %s : %.0f mm contre une normale de %.0f mm, soit %+.0f %%\n",
              mois[1], mois[n], tot, nor, 100 * (tot / nor - 1)))
}
