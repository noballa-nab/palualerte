suppressMessages({library(sf); library(spData)}); sf_use_s2(FALSE)
w <- world[world$continent=="Africa",]; w <- st_make_valid(w)
ea <- "+proj=aea +lat_1=20 +lat_2=-23 +lat_0=0 +lon_0=25 +datum=WGS84 +units=m"
iso2to3 <- c(DZ="DZA",AO="AGO",BJ="BEN",BW="BWA",BF="BFA",BI="BDI",CM="CMR",CF="CAF",TD="TCD",CG="COG",CD="COD",CI="CIV",DJ="DJI",EG="EGY",GQ="GNQ",ER="ERI",SZ="SWZ",ET="ETH",GA="GAB",GM="GMB",GH="GHA",GN="GIN",GW="GNB",KE="KEN",LS="LSO",LR="LBR",LY="LBY",MG="MDG",MW="MWI",ML="MLI",MR="MRT",MA="MAR",MZ="MOZ","NA"="NAM",NE="NER",NG="NGA",RW="RWA",SN="SEN",SL="SLE",SO="SOM",ZA="ZAF",SS="SSD",SD="SDN",TZ="TZA",TG="TGO",TN="TUN",UG="UGA",ZM="ZMB",ZW="ZWE",EH="ESH")
w$iso2 <- ifelse(is.na(w$iso_a2), "", w$iso_a2); w$iso2[w$name_long=="Namibia"] <- "NA"
w$iso3 <- unname(iso2to3[w$iso2]); w$iso3[w$name_long=="Somaliland"] <- "SOM"
w <- w[!is.na(w$iso3),]
w <- do.call(rbind, lapply(split(w, w$iso3), function(d) st_sf(iso3=d$iso3[1], geometry=st_union(st_geometry(d)))))
out <- c(); nb <- c()
for (i in seq_len(nrow(w))) { g <- w[i,]; bb <- st_bbox(g)
  lat0 <- seq(floor(bb["ymin"]*2)/2, ceiling(bb["ymax"]*2)/2, by=0.5); lon0 <- seq(floor(bb["xmin"]/0.625)*0.625, ceiling(bb["xmax"]/0.625)*0.625, by=0.625)
  n <- length(lat0)*length(lon0); k <- 1; while (n/(k*k) > 120) k <- k+1
  # blocs de k x k mailles, représentés par leur maille centrale (taille du bloc : k*0.5 x k*0.625 degrés)
  la <- lat0[seq(1,length(lat0),by=k)] + (k-1)*0.25; lo <- lon0[seq(1,length(lon0),by=k)] + (k-1)*0.3125
  la <- round(la*2)/2; lo <- round(lo/0.625)*0.625
  cells <- expand.grid(lat=unique(la), lon=unique(lo)); hw <- k*0.3125; hh <- k*0.25
  polys <- lapply(seq_len(nrow(cells)), function(j) st_polygon(list(matrix(c(cells$lon[j]-hw,cells$lat[j]-hh, cells$lon[j]+hw,cells$lat[j]-hh, cells$lon[j]+hw,cells$lat[j]+hh, cells$lon[j]-hw,cells$lat[j]+hh, cells$lon[j]-hw,cells$lat[j]-hh),ncol=2,byrow=TRUE))))
  cs <- st_sf(cells, geometry=st_sfc(polys, crs=4326))
  gp <- st_make_valid(st_buffer(st_transform(g, ea), 0)); ix <- suppressWarnings(st_intersection(st_make_valid(st_transform(cs, ea)), gp)); ix$a <- as.numeric(st_area(ix)); ix <- ix[ix$a > 0.02*max(ix$a),]
  ix <- ix[order(-ix$a),]; if (nrow(ix) > 40) ix <- ix[1:40,]
  wts <- ix$a/sum(ix$a)
  out <- c(out, sprintf('"%s":[%s]', g$iso3, paste(sprintf("[%.2f,%.4f,%.4f]", ix$lat, ix$lon, wts), collapse=",")))
}
tch <- st_is_within_distance(w, w, dist=0.1)
for (i in seq_len(nrow(w))) { j <- setdiff(tch[[i]], i); nb <- c(nb, sprintf('"%s":[%s]', w$iso3[i], paste0('"', w$iso3[j], '"', collapse=","))) }
writeLines(c(paste0("const CTRY_CELLS={", paste(out, collapse=","), "};"), paste0("const NEIGH={", paste(nb, collapse=","), "};")), "ctry_cells.js")
cat(nrow(w), "pays\n")
