## =====================================================================
## PaluAlerte : climat mensuel d'un district à partir de NASA POWER
## À exécuter sur un ordinateur connecté à Internet.
## Source : NASA Prediction Of Worldwide Energy Resources (POWER),
##          https://power.larc.nasa.gov  (accès libre, sans compte)
## Variables : PRECTOTCORR (pluie corrigée, mm/jour en moyenne mensuelle),
##             T2M (température à 2 m, °C), T2M_MIN, RH2M (humidité, %)
## Coordonnées par défaut : ville de Labé (environ 11,32° N ; 12,28° O).
## Pour un autre district, modifier lat, lon et nom ci-dessous.
## Pour un district entier, préférer CHIRPS moyenné sur la surface.
## =====================================================================
if (!requireNamespace("jsonlite", quietly = TRUE)) install.packages("jsonlite")
lat <- 11.32; lon <- -12.28; nom <- "labe"; debut <- 2016; fin <- 2025
url <- sprintf(paste0("https://power.larc.nasa.gov/api/temporal/monthly/point?",
  "parameters=PRECTOTCORR,T2M,T2M_MIN,RH2M&community=AG&longitude=%.4f&latitude=%.4f&start=%d&end=%d&format=JSON"),
  lon, lat, debut, fin)
js <- jsonlite::fromJSON(url)
p <- js$properties$parameter
cles <- names(p$T2M); cles <- cles[substr(cles, 5, 6) != "13"]     # retire les moyennes annuelles (mois 13)
annee <- as.integer(substr(cles, 1, 4)); mois <- as.integer(substr(cles, 5, 6))
jours <- mapply(function(a, m) { d1 <- as.Date(sprintf("%d-%02d-01", a, m)); as.integer(format(seq(d1, by = "month", length.out = 2)[2] - 1, "%d")) }, annee, mois)
clim <- data.frame(annee, mois,
  pluie_mm = round(unlist(p$PRECTOTCORR[cles]) * jours, 1),            # mm/jour x nombre de jours = cumul mensuel
  temp_moy = round(unlist(p$T2M[cles]), 2), temp_min = round(unlist(p$T2M_MIN[cles]), 2),
  humidite = round(unlist(p$RH2M[cles]), 1))
clim[clim == -999] <- NA                                               # code des valeurs manquantes de POWER
f1 <- paste0("climat_", nom, "_nasa_power.csv")
write.csv2(clim, f1, row.names = FALSE)
## Version directement compatible avec PaluAlerte (colonnes mois, pluie, temp) :
## à fusionner avec les colonnes cas, tests, completude, population, milda issues de DHIS2.
pa <- data.frame(mois = sprintf("%d-%02d", clim$annee, clim$mois), pluie = clim$pluie_mm, temp = clim$temp_moy)
f2 <- paste0("climat_", nom, "_pour_paluAlerte.csv")
write.table(pa, f2, sep = ";", dec = ",", row.names = FALSE, quote = FALSE, na = "")
print(head(clim, 12)); cat(nrow(clim), "mois enregistrés dans", f1, "et", f2, "\n")
## Source à citer : NASA Langley Research Center, POWER Project, données mensuelles,
## consultées à la date d'exécution du script.
