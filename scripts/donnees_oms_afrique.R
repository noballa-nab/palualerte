## =====================================================================
## PaluAlerte -- Téléchargement des estimations officielles de l'OMS
## pour les pays africains (cas, décès, incidence, mortalité).
## L'ancienne API GHO de l'OMS (ghoapi.azureedge.net) a été retirée ;
## ce script lit les mêmes estimations de l'Observatoire mondial de la
## santé, diffusées par Our World in Data (licence CC BY 4.0).
## Sortie : oms_afrique.csv, au format de l'onglet « 3. Afrique ».
## Citer : OMS, Observatoire mondial de la santé, via Our World in Data,
##         avec la date de téléchargement.
## =====================================================================
url <- function(slug) paste0("https://ourworldindata.org/grapher/", slug,
                             ".csv?v=1&csvType=full&useColumnShortNames=false")
lire <- function(slug, nom) {
  d <- read.csv(url(slug), check.names = FALSE, encoding = "UTF-8")
  v <- setdiff(names(d), c("Entity", "Code", "Year"))
  v <- v[!grepl("low|high|region", v, ignore.case = TRUE)][1]
  d <- d[grepl("^[A-Z]{3}$", d$Code), c("Code", "Year", v)]
  names(d) <- c("iso3", "annee", nom); d
}
iso_afrique <- c("DZA","AGO","BEN","BWA","BFA","BDI","CPV","CMR","CAF","TCD","COM","COG","COD","CIV","DJI",
  "EGY","GNQ","ERI","SWZ","ETH","GAB","GMB","GHA","GIN","GNB","KEN","LSO","LBR","LBY","MDG","MWI","MLI","MRT",
  "MUS","MAR","MOZ","NAM","NER","NGA","RWA","STP","SEN","SYC","SLE","SOM","ZAF","SSD","SDN","TZA","TGO","TUN",
  "UGA","ZMB","ZWE")
tabs <- list(lire("estimated-number-of-malaria-cases", "cas_estimes"),
             lire("number-of-deaths-from-malaria-who", "deces_estimes"),
             lire("incidence-of-malaria", "incidence_1000"),
             lire("death-rate-from-malaria", "mortalite_100000"))
oms <- Reduce(function(a, b) merge(a, b, by = c("iso3", "annee"), all = TRUE), tabs)
oms <- oms[oms$iso3 %in% iso_afrique, ]
oms <- oms[order(oms$iso3, oms$annee), ]
write.csv2(oms, "oms_afrique.csv", row.names = FALSE, na = "")
cat(nrow(oms), "lignes ;", length(unique(oms$iso3)), "pays ; années", min(oms$annee), "à", max(oms$annee), "\n")
cat("Fichier écrit : oms_afrique.csv (téléchargé le", format(Sys.Date()), ")\n")
