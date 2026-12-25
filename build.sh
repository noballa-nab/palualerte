#!/bin/sh
# PaluAlerte — assemblage de l'application à partir des sources
# Produit dist/index.html (fichier unique, toutes les bibliothèques dans la page : clé USB, usage sans connexion), dist/web.html (version découpée)
# et dist/worker.js (version découpée, bibliothèques sur /lib/, relais Cloudflare).
# Usage : sh build.sh   (nécessite Node.js)
set -e
cd "$(dirname "$0")/src"
mkdir -p ../dist
{ cat p1_head.html
  # Bibliothèques de tiers intégrées, copies intactes des paquets npm (voir THIRD_PARTY.md) ; séquences HTML neutralisées.
  # Chart.js est exécuté au chargement ; docx, JSZip, SheetJS et PptxGenJS sont gardés en texte et exécutés au premier usage.
  esc() { sed -e 's#<!--#<\\!--#g' -e 's#</script#<\\/script#g' -e 's#<script#<\\script#g' "$1"; }
  printf '<script id="lib-chart">'; esc lib/chart.umd.js; echo '</script>'
  for kf in docx:docx.umd.js jszip:jszip.min.js xlsx:xlsx.full.min.js pptx:pptxgen.bundle.js; do
    printf '<script type="text/plain" id="lib-%s">' "${kf%%:*}"; esc "lib/${kf#*:}"; echo '</script>'
  done
  echo '<script>'
  cat geo_gin.js; echo; cat geo_afr.js; echo; cat grid_gin.js; echo; cat ctry_cells.js; echo
  cat p2_i18n.js p3_stats.js p3b_stats2.js p4_district.js p5_pays.js p6_afrique.js p8_fig.js p9_live.js p9b_clim.js p10_analyse.js p11_extra.js p12_v32.js p13_country.js p14_v4.js p15_v41.js p16_v42.js p17_v43.js p18_routine.js p19_v44.js p20_projet.js p21_bc.js p22_disciplines.js p23_graphs.js p24_lab.js p25_more.js p26_institution.js p27_methods.js p28_academique.js p29_bivarie.js p30_multivarie.js p31_stratifie.js p32_apparie.js p33_ordinal.js p34_outils_acad.js p35_audit.js p36_carnet.js p37_etude.js p38_depot.js p39_rcode.js p40_spss_stata.js p7_pages.js
  echo '</script>'
  echo '</body>'
  echo '</html>'
} > ../dist/index.html
# Version découpée (page principale, puis /lib/…) et Worker : build_web.js, commun avec build.js
node ../build_web.js
echo "Construit : dist/index.html (fichier unique), dist/web.html et dist/worker.js"
