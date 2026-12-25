# PaluAlerte : contrôle automatique des fichiers Word (.docx) produits par essai_docx.js
# Bibliothèque standard de Python seulement (zipfile, xml) ; conversion en PDF par LibreOffice s'il est installé.
# Usage (dans tests/) : node essai_docx.js   puis   python verifier_docx.py
# Résultat attendu : « Word : N contrôles réussis, 0 échec ».
import pathlib
import glob, json, os, re, shutil, struct, subprocess, sys, tempfile, zipfile
import xml.etree.ElementTree as ET
try: sys.stdout.reconfigure(encoding='utf-8')
except Exception: pass
ICI = os.path.dirname(os.path.abspath(__file__)); SORTIE = os.path.join(ICI, 'sortie_docx'); ok = ko = 0
FFH_DOCS = []
def test(nom, cond, detail=''):
    global ok, ko
    if cond: ok += 1
    else: ko += 1
    print(f"{'RÉUSSI' if cond else 'ÉCHEC '}  {nom}{'' if cond or not detail else '  (' + str(detail)[:160] + ')'}")
def dpi(b):
    if b[:8] == b'\x89PNG\r\n\x1a\n':
        i = b.find(b'pHYs'); return round(struct.unpack('>I', b[i + 4:i + 8])[0] * 0.0254) if i > 0 and b[i + 12] == 1 else None
    if b[:2] == b'\xff\xd8' and b[6:10] == b'JFIF' and b[13] == 1: return struct.unpack('>H', b[14:16])[0]
    return None
SOFFICE = next((p for p in [shutil.which('soffice'), r'C:\Program Files\LibreOffice\program\soffice.exe', r'C:\Program Files (x86)\LibreOffice\program\soffice.exe', '/usr/bin/soffice', '/Applications/LibreOffice.app/Contents/MacOS/soffice'] if p and os.path.exists(p)), None)
fichiers = sorted(glob.glob(os.path.join(SORTIE, '*.docx')))
if not fichiers: print('Aucun fichier : lancez d\'abord « node essai_docx.js ».'); sys.exit(1)
for f in fichiers:
    R = json.load(open(f[:-5] + '.json', encoding='utf8')); fr = R['lang'] == 'fr'; nom = R['nom']; print(f'--- {nom}')
    z = zipfile.ZipFile(f); noms = z.namelist()
    # Documents courts (plan d'analyse, rapport de relecture) : sans table des matières ni partie « Résultats »
    COURT = nom.startswith(('plan', 'relecture'))
    test(f'{nom} : archive ZIP valide', z.testzip() is None)
    parts = [n for n in noms if n.endswith('.xml') or n.endswith('.rels')]; mal = []
    for n in parts:
        try: ET.fromstring(z.read(n))
        except ET.ParseError as e: mal.append(f'{n} : {e}')
    test(f'{nom} : {len(parts)} parties XML bien formées', not mal, mal)
    test(f'{nom} : parties obligatoires présentes', all(p in noms for p in ['[Content_Types].xml', '_rels/.rels', 'word/document.xml', 'word/styles.xml', 'word/settings.xml']))
    doc = z.read('word/document.xml').decode('utf8'); sty = z.read('word/styles.xml').decode('utf8'); sett = z.read('word/settings.xml').decode('utf8'); rels = z.read('word/_rels/document.xml.rels').decode('utf8')
    lab = 'Tableau' if fr else 'Table'; seq = lambda L: [m.group(1) for m in re.finditer(r'<w:fldSimple w:instr="SEQ ' + L + r'[^"]*"[^>]*>.*?<w:t[^>]*>(\d+)</w:t>', doc, re.S)]
    media = [n for n in noms if n.startswith('word/media/') and not n.endswith('/')]
    test(f'{nom} : {doc.count("<w:tbl>")} tableaux Word = {R["tabAff"]} tableaux du rapport affiché', doc.count('<w:tbl>') == R['tabAff'])
    test(f'{nom} : {len(media)} images = {R["figAff"]} figures du rapport (aucun tableau en image)', len(media) == R['figAff'] and doc.count('<w:drawing>') == R['figAff'])
    d = [dpi(z.read(n)) for n in media]; test(f'{nom} : toutes les images à 300 dpi (résolution inscrite dans le fichier)', all(x == 300 for x in d), d)
    emb = re.findall(r'r:embed="([^"]+)"', doc); test(f'{nom} : chaque image renvoie à un fichier de l\'archive', all(f'Id="{e}"' in rels for e in emb))
    # Numéro complet de chaque légende (préfixe du chapitre compris : « 3.2 », « A.1 ») : texte du paragraphe de style Légende
    caps = [(m.group(1), m.group(2)) for p in re.findall(r'<w:p>(?:(?!</w:p>).)*?<w:pStyle w:val="Caption"/>.*?</w:p>', doc, re.S) for m in [re.match(r'^(\S+)\s+(\S+?)\s*[:.](?:\s|$)', ''.join(re.findall(r'<w:t[^>]*>([^<]*)</w:t>', p)))] if m]
    capn = lambda L: ','.join(n for k, n in caps if k == L)
    test(f'{nom} : numéros des légendes « {lab} n » identiques au rapport', capn(lab) == R['tabNums'], (capn(lab), R['tabNums']))
    test(f'{nom} : numéros des légendes « Figure n » identiques au rapport', capn('Figure') == R['figNums'], (capn('Figure'), R['figNums']))
    test(f'{nom} : champs SEQ cohérents avec les numéros affichés', ','.join(seq(lab)) == ','.join(n.split('.')[-1] for n in R['tabNums'].split(',') if n) and ','.join(seq('Figure')) == ','.join(n.split('.')[-1] for n in R['figNums'].split(',') if n))
    cap = doc.count('<w:pStyle w:val="Caption"/>'); test(f'{nom} : {cap} légendes en style Légende (une par tableau et par figure)', cap == R['tabAff'] + R['figAff'])
    test(f'{nom} : style Légende défini (nom Word « caption »)', 'w:styleId="Caption"' in sty and '<w:name w:val="caption"/>' in sty)
    if not COURT: test(f'{nom} : titres en styles Word Titre 1 et Titre 2 ou 3', '<w:pStyle w:val="Heading1"/>' in doc and ('<w:pStyle w:val="Heading2"/>' in doc or '<w:pStyle w:val="Heading3"/>' in doc))
    toc = re.findall(r'w:instr="(TOC[^"]*)"', doc)
    if not COURT: test(f'{nom} : table des matières et listes (champs TOC) : {len(toc)}', len(toc) == 1 + (R['tabAff'] > 0) + (R['figAff'] > 0), toc)
    if not COURT: test(f'{nom} : mise à jour des champs demandée à l\'ouverture', bool(re.search(r'<w:updateFields(?: w:val="(?:true|1)")?/>', sett)))
    if not COURT: test(f'{nom} : texte de secours « Mettre à jour les champs »', (('Mettre à jour les champs' in doc) if fr else ('Update Field' in doc)))
    notes = doc.count('<w:pStyle w:val="TableNote"/>'); test(f'{nom} : {notes} notes de tableau = {R["notesAff"]} du rapport', notes == R['notesAff'])
    refs = doc.count('<w:ind w:left="567" w:hanging="567"/>'); test(f'{nom} : {refs} références = {R["refsAff"]} du rapport', refs == R['refsAff'])
    test(f'{nom} : aucune balise HTML restée dans le texte', not re.search(r'&lt;/?(b|i|sup|sub|span|br|p|div|table)\b', doc))
    mots = ([lab] if R['tabAff'] else []) + (['Figure'] if R['figAff'] else []) + ([] if COURT else (['Résultats'] if fr else ['Results'])); test(f'{nom} : langue du document ({R["lang"]})', all(m in doc for m in mots) and not ((' Table ' in doc and 'Results' in doc) if fr else ('Résultats' in doc)), mots)
    test(f'{nom} : aucune requête réseau pendant l\'export', not R['requetes'], R['requetes'])
    test(f'{nom} : taille {R["octets"] / 1048576:.2f} Mo (au plus 15 Mo)', R['octets'] <= 15 * 1048576)
    heads = [(int(m.group(1)), re.sub(r'<[^>]+>', '', ''.join(re.findall(r'<w:t[^>]*>([^<]*)</w:t>', m.group(2))))) for m in re.finditer(r'<w:p>(?:(?!</w:p>).)*?<w:pStyle w:val="Heading(\d)"/>(.*?)</w:p>', doc, re.S)]
    pos = lambda rx: next((i for i, (_, h) in enumerate(heads) if re.search(rx, h)), -1); ian, itr, irf = pos(r'^(Annexe : carnet|Appendix: analytical decision log)'), pos(r'Traçabilité|Traceability'), pos(r'^\d*\.?\s*(Références|References)')
    if ian >= 0: test(f'{nom} : annexe du carnet après les Références et la Traçabilité', ian > itr >= 0 and ian > irf >= 0, (irf, itr, ian))
    nq = [h for _, h in heads if re.search(r'Contrôle de la qualité des données|Data quality control', h)]
    if nq: test(f'{nom} : un seul titre pour le contrôle des données', len(nq) == 1, nq)
    tb = next((x for x in re.findall(r'<w:tbl>.*?</w:tbl>', doc, re.S) if re.search(r'Date et heure|Date and time', x)), None)
    if tb:
        bad = [i for i, row in enumerate(re.findall(r'<w:tr[ >].*?</w:tr>', tb, re.S)) for j, cell in enumerate(re.findall(r'<w:tc>.*?</w:tc>', row, re.S)) if j >= 1 and '<w:jc w:val="center"/>' in cell]
        test(f'{nom} : colonnes de texte de l\'annexe alignées à gauche dans le Word', not bad, bad[:5])
    dirs = [n for n in noms if n.endswith('/')]; test(f'{nom} : aucune entrée « dossier » dans l\'archive', not dirs, dirs)
    sp = re.findall(r'<w:spacing [^>]*w:line="\d+"[^>]*/>', doc + sty); test(f'{nom} : {len(sp)} interlignes, tous en règle « auto » (lineRule)', sp and all('w:lineRule="auto"' in x for x in sp), [x for x in sp if 'lineRule' not in x][:2])
    lg = re.findall(r'<w:lang w:val="([^"]+)"', sty); test(f'{nom} : langue déclarée {lg[:1]} ({"fr-FR" if fr else "en-GB"} attendu)', lg[:1] == (['fr-FR'] if fr else ['en-GB']))
    s1 = lambda L: (re.findall(r'w:instr="(SEQ ' + L + r'[^"]*)"', doc) or [''])[0]
    test(f'{nom} : premier champ SEQ avec « \\r n » (numérotation qui repart au premier numéro)', all(re.search(r'\\r ' + (R[k].split(',')[0].split('.')[-1] or '1') + r'\b', s1(L)) for L, k in ([(lab, 'tabNums')] if R['tabAff'] else []) + ([('Figure', 'figNums')] if R['figAff'] else [])), (s1(lab), s1('Figure')))
    # Paysage : chaque tableau de 8 colonnes ou plus est dans une section en paysage (sectPr suivant le tableau) ; portrait pour les figures
    tbls = [(m.start(), len(re.findall(r'<w:gridCol ', m.group(0)))) for m in re.finditer(r'<w:tbl>.*?</w:tbl>', doc, re.S)]
    sects = [(m.start(), 'w:orient="landscape"' in m.group(0)) for m in re.finditer(r'<w:sectPr\b.*?</w:sectPr>', doc, re.S)]
    landOf = lambda pos: next((l for s, l in sects if s > pos), False)
    bad = [nc for pos, nc in tbls if nc >= 8 and not landOf(pos)]
    test(f'{nom} : tableaux de 8 colonnes ou plus en paysage ({sum(1 for _, nc in tbls if nc >= 8)} tableau(x), {sum(1 for _, l in sects if l)} section(s) paysage)', not bad, bad)
    lsz = [m.group(0) for m in re.finditer(r'<w:pgSz [^>]*/>', doc)]
    test(f'{nom} : sections paysage au format A4 couché (16838 × 11906)', all(('w:w="16838"' in x and 'w:h="11906"' in x) == ('landscape' in x) for x in lsz), lsz)
    # Contenu de chaque section en paysage : au moins un tableau, aucune figure, et pas seulement des tableaux d'une ligne (page presque vide)
    bounds = [0] + [m.end() for m in re.finditer(r'<w:sectPr\b.*?</w:sectPr>', doc, re.S)]
    lsecs = [doc[bounds[k]:bounds[k + 1]] for k in range(len(bounds) - 1) if 'w:orient="landscape"' in doc[bounds[k]:bounds[k + 1]][-600:]]
    rowsOf = lambda s: [len(re.findall(r'<w:tr[ >]', x)) - 1 for x in re.findall(r'<w:tbl>.*?</w:tbl>', s, re.S)]
    test(f'{nom} : {len(lsecs)} section(s) en paysage, chacune avec un tableau et sans figure', all(rowsOf(s) and '<w:drawing>' not in s for s in lsecs))
    if nom.startswith(('these', 'memoire', 'article')): test(f'{nom} : aucune section en paysage ne contient seulement des tableaux d\'une ligne', not [s for s in lsecs if max(rowsOf(s) or [0]) <= 1], [rowsOf(s) for s in lsecs if max(rowsOf(s) or [0]) <= 1][:3])
    R['lsecs'] = len(lsecs)
    if nom.startswith('article'):
        tx = re.sub(r'<[^>]+>', '', doc).replace('&apos;', "'").replace('&quot;', '"').replace('&amp;', '&')
        decl = {'article_fr': "Type d'étude déclaré : transversale analytique ; grille appliquée : STROBE.", 'article_corrige_fr': "Type d'étude déclaré : essai randomisé (corrigé par l'auteur) ; grille appliquée : CONSORT 2025."}[nom]
        test(f'{nom} : Méthodes « Type d\'étude déclaré : … ; grille appliquée : … », une seule fois', tx.count(decl) == 1 and tx.count("Type d'étude déclaré") == 1, tx.count("Type d'étude déclaré"))
    if nom == 'article_corrige_fr':
        test(f'{nom} : correction d\'un clic : grille CONSORT, numéros 2025, phrase et référence de Hopewell et al.', 'Grille de rédaction : CONSORT' in tx and '4. Partage des données' in tx and '8. Participation des patients' in tx and 'recommandations CONSORT 2025' in tx and 'Hopewell S, Chan AW' in tx and 'recommandations STROBE pour' not in tx)
        test(f'{nom} : analyses attendues pour un essai, manques rappelés dans la discussion', 'absentes de ce rapport' in tx and 'analyse en intention de traiter' in tx)
    if nom == 'plan_fr':
        tx = re.sub(r'<[^>]+>', '', doc).replace('&apos;', "'")
        test(f'{nom} : plan daté avec la version de PaluAlerte, établi sans données chargées', re.search(r"Plan établi le \d{1,2} \w+ 20\d\d avec PaluAlerte 4\.4", tx) is not None and "Aucune donnée n'était chargée" in tx)
        test(f'{nom} : objectifs, hypothèses, type d\'étude, analyses attendues et règles communes', all(k in tx for k in ['Objectifs spécifiques et analyses prévues', 'Hypothèses et règle de décision', 'Étude écologique ou spatiale', 'RECORD', 'Analyses attendues pour une étude de type', 'Règles communes', 'écart au plan']))
    if nom == 'relecture_fr':
        tx = re.sub(r'<[^>]+>', '', doc).replace('&apos;', "'")
        test(f'{nom} : rapport de contrôle avec les six contrôles', all(k in tx for k in ['Relecture avant dépôt', '1. Tableaux et figures cités dans le texte', '2. Numérotation suivie', '3. Chiffres des phrases identiques', '4. Références citées présentes', '5. Champs « à compléter »', '6. Analyses attendues pour le type']))
        test(f'{nom} : cumuls de modalités signalés « valeur calculée à partir du tableau », pas « à vérifier »', 'Valeurs calculées à partir du tableau' in tx and '39,2' in tx and 'à vérifier' not in tx.split('Bilan de la relecture')[1].split('1. Renvois')[0])
        test(f'{nom} : numérotation sans trou et références cohérentes dans l\'article', 'numérotés sans trou' in tx and 'chaque référence de la liste est citée' in tx and 'chaque citation du texte figure dans la liste' in tx)
    if nom.startswith(('cesarienne', 'article', 'these', 'memoire', 'audit', 'calculateur')):
        test(f'{nom} : PaluAlerte, cité dans les Méthodes, figure dans la liste des références', re.search(r'Maomou M\. PaluAlerte.{0,200}Version 4\.4 \[(logiciel|software)\]', re.sub(r'<[^>]+>', '', doc).replace('&apos;', "'")) is not None)
    if nom == 'article_fr':
        tx = re.sub(r'<[^>]+>', '', doc).replace('&apos;', "'")
        m = re.search(r'Résultats pour le résumé(.*?)(\d+) mots \(120 au plus\)', tx)
        test(f'{nom} : « Résultats pour le résumé » de 120 mots au plus', m is not None and int(m.group(2)) <= 120, m.group(2) if m else None)
        test(f'{nom} : renvois « (Tableau n) » et « (Figure n) » dans le texte', len(re.findall(r'\(Tableau \d+', tx)) >= 10 and len(re.findall(r'\(Figure \d+|et Figure \d+', tx)) >= 5)
        test(f'{nom} : analyses attendues pour une étude transversale analytique (type d\'étude déclaré)', 'Analyses attendues pour une étude de type' in tx and 'Transversale analytique' in tx)
        test(f'{nom} : grille STROBE et phrase des Méthodes adaptée', 'Grille de rédaction : STROBE' in tx and 'La présentation suit les recommandations STROBE' in tx)
    if nom.startswith(('these', 'memoire', 'article')):
        cq = [c for c in re.findall(r'<w:t[^>]*>([^<]*)</w:t>', doc) if re.search(r'Description des variables quantitatives|Description of the quantitative variables', c)]
        c1 = len(re.findall(r'Description de (?:&#171;|«)', doc))
        test(f'{nom} : un seul tableau descriptif pour les variables quantitatives (thèse, mémoire, article)', len(cq) >= 1 and c1 == 0, (len(cq), c1))
    imgs = [m.start() for m in re.finditer(r'<w:drawing>', doc)]
    test(f'{nom} : figures en portrait', not any(landOf(p) for p in imgs))
    if nom.startswith('memoire'):
        H1 = [h for lv, h in heads if lv == 1]
        test(f'{nom} : liste des sigles en tête du rapport (mémoire)', H1 and re.search(r'Liste des sigles|List of abbreviations', H1[0]), H1[:2])
        test(f'{nom} : pas d\'annexes lettrées ni de numéros par chapitre (réservés à la thèse)', not any(re.match(r'^(Annexe|Appendix) [A-Z]\.', h) for h in H1) and all(re.match(r'^\d+$', n) for n in R['tabNums'].split(',')), (H1[-3:], R['tabNums'][:30]))
    if nom.startswith('cesarienne') or nom.startswith('calculateur'):
        test(f'{nom} : pas de liste des sigles hors thèse et mémoire', not re.search(r'Liste des sigles|List of abbreviations', doc))
    if nom == 'cesarienne_en':
        test(f'{nom} : référence de Welch avec guillemets anglais', '“Student' in doc and '«' not in doc, [m for m in re.findall(r'.{30}Student.{20}', doc)][:1])
    # Étape D2 bis : test de Fisher-Freeman-Halton : valeur p dite estimée par simulation, avec le nombre de répétitions et la graine, graine dans la traçabilité
    if 'Freeman-Halton' in doc:
        FFH_DOCS.append(nom); en = nom.endswith('_en')
        test(f'{nom} : FFH, répétitions et graine écrites dans le rapport', re.search(r'20[ \u00a0\u202f,]000 (simulations|tableaux|random tables)[^<]{0,80}(graine|seed) 2026', doc) is not None)
        test(f'{nom} : FFH, graine notée dans la traçabilité', re.search(r'(Test exact de Fisher-Freeman-Halton \(simulations\)|Fisher-Freeman-Halton exact test \(simulations\))(<[^>]*>)+20[ \u00a0\u202f,]000 (répétitions|repetitions) ; graine 2026|\(simulations\)(<[^>]*>)+20[ \u00a0\u202f,]000 repetitions; seed 2026', doc) is not None)
    # Étape D0 : aucune valeur « < 0,001 » perdue dans le Word (tous les tableaux, phrases, notes, calculateurs) ; lecture des balises sur un texte piège
    nlt = len(re.findall(r'&lt;[ \u00a0]0[,.]001', doc))
    test(f'{nom} : {nlt} « < 0,001 » dans le Word = {R.get("lt")} dans le rapport affiché', nlt == R.get('lt'), (nlt, R.get('lt')))
    if nom == 'calculateur_2x2_fort_fr': test(f'{nom} : calculateur avec p < 0,001 couvert par le contrôle', nlt > 0 and nlt == R.get('lt'), nlt)
    test(f'{nom} : « p < 0,001 ; OR > 2 » gardé par la lecture des balises', R.get('strip') == 'p < 0,001 ; OR > 2 x', R.get('strip'))
    # ===== Étape D0 : six corrections après l'essai en ligne de l'auteur =====
    dec = lambda s: s.replace('&lt;', '<').replace('&gt;', '>').replace('&quot;', '"').replace('&apos;', "'").replace('&amp;', '&')
    cells = [dec(''.join(re.findall(r'<w:t[^>]*>([^<]*)</w:t>', c))).strip() for c in re.findall(r'<w:tc>(.*?)</w:tc>', doc, re.S)]
    paras = [dec(''.join(re.findall(r'<w:t[^>]*>([^<]*)</w:t>', p))) for p in re.findall(r'<w:p[ >].*?</w:p>', doc, re.S)]
    if nom in ('cesarienne_fr', 'cesarienne_en', 'memoire_fr'):
        # 1) plus de 10 tests sur la même variable dépendante : colonne « p ajusté » (Holm) même hors article et thèse
        test(f'{nom} : colonne « p ajusté » automatique au-delà de 10 tests (21 tests)', any(c in ('p ajusté', 'Adjusted p', 'adjusted p') for c in cells) and ('Holm' in doc), [c for c in cells if 'ajust' in c.lower()][:2])
    if nom.startswith(('cesarienne', 'these', 'memoire', 'article')) and not nom.startswith('article_corrige'):
        # 2) « Analyse statistique » découpée en sous-parties (titres de niveau 3)
        H3 = [h for lv, h in heads if lv == 3]; want = ['Contrôle des données', 'Description des variables', 'Analyse bivariée', 'Données manquantes'] if fr else ['Data check', 'Description of the variables', 'Bivariate analysis', 'Missing data']
        test(f'{nom} : « Analyse statistique » en sous-parties ({", ".join(want)})', all(any(re.sub(r'^[\d.]+\s*', '', h).strip() == w for h in H3) for w in want), H3[:8])
    if nom.startswith('projet'):
        # 3) résumé du projet guidé : effectif puis résultat de chaque hypothèse
        ia = next((i for i, p in enumerate(paras) if p.strip() in ('Résultats pour le résumé', 'Results for the abstract')), -1); ab = paras[ia + 1] if ia >= 0 else ''
        test(f'{nom} : « Résultats pour le résumé » avec les résultats de H1 à H4', all(f'H{k} : ' in ab for k in range(1, 5)) and 'hypothèse' in ab, ab[:120])
        # 6a) colonne p du tableau des hypothèses remplie (« < 0,001 » n'est plus effacé)
        hp = {}
        for i in range(len(cells) - 4):
            if re.fullmatch(r'H\d', cells[i]) and cells[i] not in hp: hp[cells[i]] = cells[i + 3]
        test(f'{nom} : colonne p du tableau des hypothèses remplie pour H1 à H4', len(hp) >= 4 and all(hp.get(f'H{k}') for k in range(1, 5)), hp)
        # 6c) annexe « Contrôle des données » juste après les Références
        H1 = [h for lv, h in heads if lv == 1]; ir = next((i for i, h in enumerate(H1) if re.search(r'Références|References', h)), -1)
        test(f'{nom} : annexe « Contrôle des données » juste après les Références', ir >= 0 and ir + 1 < len(H1) and re.search(r'contrôle des données|data check', H1[ir + 1], re.I), H1[ir:ir + 2])
    if nom == 'projet_education_fr':
        test(f'{nom} : p < 0,001 affiché pour H1, H3 et H4', all(hp.get(k) == '< 0,001' for k in ('H1', 'H3', 'H4')), hp)
        # 6b) pas d'analyse spatiale : ni phrase ni référence de Moran ; références limitées aux auteurs cités
        test(f'{nom} : référence Moran (1950) absente d\'une enquête sans analyse spatiale', 'Moran' not in doc)
    if nom == 'projet_guinee_fr':
        test(f'{nom} : référence Moran (1950) gardée quand l\'indice de Moran est calculé', 'Moran PAP' in doc and 'indice de Moran' in doc)
        # SPI négatif : pas une erreur (aucune borne déclarée par l'auteur ni contrainte Kobo)
        test(f'{nom} : SPI négatif non signalé comme erreur (« 0 erreur(s) » dans l\'annexe du contrôle)', 'valeur négative' not in doc and 'Contrôle des données : 0 erreur(s)' in dec(doc), re.findall(r'Contrôle des données : [^<]{0,40}', dec(doc))[:1])
    if nom == 'regle_figures_fr':
        # 4) formes choisies à la main signalées, puis ramenées à la règle commune : plus de figure descriptive pour ces variables qualitatives
        X = R.get('extra') or {}
        test(f'{nom} : 2 formes choisies à la main signalées, bouton « Appliquer la même règle à tous les points »', X.get('btn') and X.get('own') == 2, X)
        test(f'{nom} : après le bouton, même règle pour toutes les variables qualitatives (aucune figure descriptive qualitative)', X.get('after') == 0 and not any(re.match(r'Répartition selon «', c) for c in R['figCaps']), [c[:50] for c in R['figCaps'] if c.startswith('Répartition selon')])
    if nom == 'article_fr':
        # 5) article : figure bivariée seulement pour les associations significatives (uterus_cicatriciel, motif_declare)
        cc = [re.sub(r'[\s\u00a0\u202f]+', ' ', c) for c in R['figCaps']]
        bv = sorted(set((re.search(r'Oui » selon « ([^»]+?) »', c) or re.search(r': « ([^»]+?) » selon « indication_documentee »', c)).group(1) for c in cc if re.search(r'Oui » selon «|» selon « indication_documentee »', c)))
        test(f'{nom} : figures bivariées limitées aux variables significatives', bv == ['motif_declare', 'uterus_cicatriciel'], bv)
    # Étape D1 : annexe « Code R » en thèse et en mémoire (police à chasse fixe, lecture du fichier, tableaux rangés sous leur numéro) ; absente ailleurs par défaut
    if nom.startswith('these') or nom.startswith('memoire'):
        test(f'{nom} : annexe « Code R » avec le code de chaque point (Consolas, read.table, TAB[["Tableau …"]], ggplot)', 'Code R' in doc and 'w:ascii="Consolas"' in doc and 'read.table(text = lignes' in doc and 'TAB[[&quot;Tableau' in doc and 'ggplot(' in doc, re.findall(r'TAB\[\[[^\]]{0,30}', doc)[:2])
    elif nom.startswith('cesarienne') or nom.startswith('article'):
        test(f'{nom} : pas d\'annexe « Code R » par défaut hors thèse et mémoire', 'w:ascii="Consolas"' not in doc and 'read.table(' not in doc)
    if nom.startswith('these'):
        H1 = [h for lv, h in heads if lv == 1]
        test(f'{nom} : liste des sigles en tête du rapport', H1 and re.search(r'Liste des sigles|List of abbreviations', H1[0]), H1[:2])
        an = [h for h in H1 if re.match(r'^(Annexe|Appendix) [A-Z]\.', h)]
        test(f'{nom} : annexes A. Traçabilité, B. Grille de rédaction, C. Carnet de décisions analytiques, D. Code R', [re.sub(r'\s*:.*$', '', h) for h in an] == (['Annexe A. Traçabilité', 'Annexe B. Grille de rédaction', 'Annexe C. Carnet de décisions analytiques', 'Annexe D. Code R'] if fr else ['Appendix A. Traceability', 'Appendix B. Reporting checklist', 'Appendix C. Analytical decision log', 'Appendix D. R code']), an)
        ir = next((i for i, h in enumerate(H1) if re.search(r'Références|References', h)), -1)
        test(f'{nom} : annexes regroupées à la fin, juste après les Références', ir >= 0 and H1[ir + 1:] == an, H1[ir:])
        test(f'{nom} : tableaux numérotés par chapitre (3.k) et par annexe (A.k)', R['tabNums'] and all(re.match(r'^(\d+|[A-Z])\.\d+$', n) for n in R['tabNums'].split(',')) and any(n.startswith('3.') for n in R['tabNums'].split(',')) and any(n.startswith('A.') for n in R['tabNums'].split(',')), R['tabNums'])
        test(f'{nom} : numérotation qui repart à 1 dans chaque chapitre (SEQ « \\r 1 »)', all(re.search(r'\\r 1\b', i) for i in re.findall(r'w:instr="(SEQ [^"]*\\r[^"]*)"', doc)) and len(re.findall(r'w:instr="SEQ [^"]*\\r', doc)) >= 2)
        test(f'{nom} : ligne « Réalisation » sous chaque figure', R['figCaps'] and all('Réalisation : M. Maomou, 2026' in c for c in R['figCaps']) and doc.count('Réalisation : M. Maomou, 2026') >= R['figAff'])
        test(f'{nom} : sigles relevés (IC, OR) et sigle ajouté par l\'auteur (CSU)', all(s in doc for s in ['intervalle de confiance', 'rapport de cotes', 'centre de santé urbain']))
        test(f'{nom} : saut de page avant chaque annexe', doc.count('<w:pageBreakBefore/>') >= len(an))
    if SOFFICE:
        # profil LibreOffice à part (dossier temporaire) : la conversion ne dépend pas du profil de l'utilisateur, qui peut être ouvert ou verrouillé
        tmp = tempfile.mkdtemp(); prof = pathlib.Path(tmp, 'profil').as_uri(); r = subprocess.run([SOFFICE, '-env:UserInstallation=' + prof, '--headless', '--convert-to', 'pdf', '--outdir', tmp, f], capture_output=True, timeout=300)
        pdf = os.path.join(tmp, os.path.basename(f)[:-5] + '.pdf'); b = open(pdf, 'rb').read() if os.path.exists(pdf) else b''
        boxes = [tuple(float(v) for v in m.groups()) for m in re.finditer(rb'/MediaBox\s*\[\s*([\d.]+)\s+([\d.]+)\s+([\d.]+)\s+([\d.]+)\s*\]', b)]
        lpages = sum(1 for x0, y0, x1, y1 in boxes if x1 - x0 > y1 - y0)
        test(f'{nom} : {lpages} page(s) en paysage dans le PDF, pas plus de deux par section en paysage ({R["lsecs"]})', R['lsecs'] <= lpages <= 2 * R['lsecs'] if R['lsecs'] else lpages == 0, (lpages, R['lsecs']))
        pages = len(re.findall(rb'/Type\s*/Page[^s]', b)); test(f'{nom} : ouvert et converti en PDF par LibreOffice ({pages} pages)', r.returncode == 0 and b[:5] == b'%PDF-' and pages >= 1, r.stderr[-200:])
        shutil.rmtree(tmp, ignore_errors=True)
    else: print(f'(LibreOffice introuvable : conversion non testée pour {nom})')
test(f'Au moins un document d\'essai utilise le test de Fisher-Freeman-Halton ({", ".join(FFH_DOCS) or "aucun"})', len(FFH_DOCS) > 0)
print(f'Word : {ok} contrôle(s) réussi(s), {ko} échec(s).'); sys.exit(1 if ko else 0)
