# PaluAlerte 4.2 — Préparation d'un fichier EDS individuel pour l'onglet « Confrontation »
# Conception : Moriba Maomou, Université de Labé. Licence MIT.
#
# À utiliser par chaque chercheur avec SES PROPRES fichiers, obtenus auprès de The DHS Program
# (inscription gratuite sur dhsprogram.com, demande d'accès aux enquêtes et aux données GPS).
# Les fichiers individuels ne doivent pas être diffusés : le fichier produit reste sur votre ordinateur
# et PaluAlerte l'analyse localement, sans l'envoyer.
#
# Entrées : fichier des membres du ménage (PR, format Stata .DTA), dossier GPS des grappes (GE, .shp).
# Sortie  : un CSV avec les seules variables utiles à l'analyse du paludisme de l'enfant, et les coordonnées.

PR_DTA  <- "GNPR81FL.DTA"   # exemple : EDS Guinée ; remplacer par le nom de votre fichier PR
GE_SHP  <- "GNGE81FL"        # dossier (ou fichier .shp) GPS des grappes ; NA si non disponible
SORTIE  <- "eds_enfants_paludisme.csv"

# install.packages(c("haven", "sf"))
library(haven)

vars <- c("hv001", "hv005", "hv022", "hv023", "hv024", "hv025", "hv006", "hv007", "hv103", "hv104", "hv270",
          "hc1", "hml12", "hml32", "hml35")
pr <- read_dta(PR_DTA, col_select = any_of(vars))
manque <- setdiff(c("hv001", "hv005", "hc1"), names(pr))
if (length(manque)) stop("Variables absentes du fichier PR : ", paste(manque, collapse = ", "))

# enfants de 6 à 59 mois (les autres membres du ménage ne sont pas utiles ici)
pr <- pr[!is.na(pr$hc1) & pr$hc1 >= 6 & pr$hc1 <= 59, ]

# libellés en clair pour les variables qualitatives (région, milieu, richesse, sexe, moustiquaire)
for (v in intersect(c("hv024", "hv025", "hv270", "hv104", "hml12"), names(pr))) pr[[v]] <- as.character(as_factor(pr[[v]], levels = "labels"))
# résultats des tests et présence de fait : codes numériques (0 = négatif, 1 = positif ; 1 = a dormi dans le ménage)
for (v in intersect(c("hml32", "hml35", "hv103"), names(pr))) pr[[v]] <- as.numeric(zap_labels(pr[[v]]))
pr <- zap_labels(pr)

# coordonnées des grappes (déplacées de 2 à 10 km par DHS pour l'anonymat)
if (!is.na(GE_SHP)) {
  library(sf)
  ge <- st_drop_geometry(st_read(GE_SHP, quiet = TRUE))
  ge <- ge[, c("DHSCLUST", "LATNUM", "LONGNUM")]
  ge <- ge[!(ge$LATNUM == 0 & ge$LONGNUM == 0), ]          # 0,0 = coordonnées manquantes
  pr <- merge(pr, ge, by.x = "hv001", by.y = "DHSCLUST", all.x = TRUE)
}

# écriture en UTF-8 quelle que soit la langue du système (accents des noms de régions conservés)
pr <- as.data.frame(pr)
cel <- function(x) { x <- if (is.numeric(x)) sub(".", ",", format(x, trim = TRUE, scientific = FALSE, digits = 12), fixed = TRUE) else enc2utf8(as.character(x)); x[is.na(x) | x == "NA"] <- ""; ifelse(grepl(";", x), paste0('"', x, '"'), x) }
lignes <- c(paste(names(pr), collapse = ";"), do.call(paste, c(lapply(pr, cel), sep = ";")))
con <- file(SORTIE, open = "wb"); writeLines(enc2utf8(lignes), con, useBytes = TRUE); close(con)
cat("Fichier écrit :", SORTIE, "—", nrow(pr), "enfants de 6 à 59 mois,", length(unique(pr$hv001)), "grappes\n")
cat("Ouvrez PaluAlerte > Confrontation > Niveau 3, et choisissez ce fichier.\n")
