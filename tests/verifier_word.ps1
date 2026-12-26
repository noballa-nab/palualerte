# PaluAlerte : ouverture des rapports .docx dans Microsoft Word (étape E3), sans modifier les fichiers.
# Pour chaque .docx du dossier : ouverture, mise à jour de tous les champs (numéros SEQ, table des matières, listes des tableaux et des figures),
# puis relevé : images, tableaux, légendes numérotées (champs SEQ), entrées de chaque liste. Fermeture sans enregistrer.
# Usage : powershell -ExecutionPolicy Bypass -File verifier_word.ps1 <dossier>   →  une ligne JSON par document
param([string]$Dossier)
$ErrorActionPreference = 'Stop'
$word = New-Object -ComObject Word.Application
$word.Visible = $false; $word.DisplayAlerts = 0
try {
  Get-ChildItem -Path $Dossier -Filter *.docx | ForEach-Object {
    $r = [ordered]@{ fichier = $_.Name; ouvert = $false }
    $doc = $null
    try {
      $doc = $word.Documents.Open($_.FullName, $false, $true, $false)  # ConfirmConversions, ReadOnly, AddToRecentFiles
      $r.ouvert = $true
      [void]$doc.Fields.Update()
      foreach ($t in $doc.TablesOfContents) { [void]$t.Update() }
      foreach ($t in $doc.TablesOfFigures) { [void]$t.Update() }
      $r.images = $doc.InlineShapes.Count
      $r.tableaux = $doc.Tables.Count
      $seq = @{}
      foreach ($f in $doc.Fields) { if ($f.Type -eq 12) { $k = ($f.Code.Text.Trim() -split '\s+')[1]; if ($k) { $seq[$k] = 1 + [int]$seq[$k] } } }  # 12 = wdFieldSequence
      $r.seq = $seq
      $r.toc = $doc.TablesOfContents.Count
      $listes = @()
      foreach ($t in $doc.TablesOfFigures) {
        $txt = $t.Range.Text
        $lignes = @($txt -split "`r" | Where-Object { $_.Trim().Length -gt 0 })
        $listes += [ordered]@{ entrees = $lignes.Count; premiere = $(if ($lignes.Count) { $lignes[0].Trim() } else { '' }); erreur = ($txt -match 'Aucune entrée|No table of figures entries|Error!|Erreur !') }
      }
      $r.listes = $listes
      $r.erreurs_champs = @($doc.Fields | Where-Object { $_.Result.Text -match 'Error!|Erreur !' }).Count
      $r.pages = $doc.ComputeStatistics(2)  # 2 = wdStatisticPages
    } catch { $r.erreur = $_.Exception.Message }
    finally { if ($doc) { $doc.Close([ref]0) } }  # 0 = wdDoNotSaveChanges
    $r | ConvertTo-Json -Compress -Depth 5
  }
} finally { $word.Quit([ref]0); [void][System.Runtime.InteropServices.Marshal]::ReleaseComObject($word) }
