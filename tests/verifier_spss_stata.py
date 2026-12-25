# PaluAlerte : contrôle des fichiers SPSS (analyse.sps) et Stata (analyse.do) du rapport (étape D4).
# Usage (dans tests/) : node essai_code_R.js, puis python verifier_spss_stata.py
# Pour chaque rapport d'essai, le do-file est lancé par Stata en mode commande (StataMP-64.exe /e do analyse.do)
# et la syntaxe par SPSS en mode commande (statisticspython3.bat), dans une copie du dossier ; aucun réglage des logiciels n'est modifié.
#  - Stata : chaque ligne « » Tableau | ligne | mesure = valeur » doit donner la valeur du rapport ;
#  - SPSS : chaque valeur du rapport doit figurer parmi les nombres des tableaux SPSS du point (sortie OMS au format OXML,
#    demandée par ce contrôle seulement) ; aucune erreur SPSS.
# Si un logiciel n'est pas installé, ses contrôles sont signalés « non exécutés » (pas d'échec).
# Résultat attendu : « SPSS et Stata : N contrôles réussis, 0 échec ».
import json, os, re, shutil, subprocess, sys, tempfile, glob
import xml.etree.ElementTree as ET

ICI = os.path.dirname(os.path.abspath(__file__)); RACINE = os.environ.get('RACINE') or os.path.join(ICI, 'sortie_code_R')
STATA = next((p for p in glob.glob(r'C:\Program Files\Stata*\Stata*-64.exe') + glob.glob(r'C:\Program Files (x86)\Stata*\Stata*.exe')), None)
SPSS = next((p for p in sorted(glob.glob(r'C:\Program Files\IBM\SPSS\Statistics\*\statisticspython3.bat'), reverse=True)), None)
ok = ko = 0
def note(res, msg):
    global ok, ko
    if res: ok += 1; print('RÉUSSI :', msg)
    else: ko += 1; print('ÉCHEC  :', msg)
def proche(a, v, e):
    if e.get('abs'): a, v = abs(a), abs(v)
    tol = e.get('tol') or max(1e-9, 1e-6 * abs(v))
    return abs(a - v) <= tol

# Points du fichier : blocs qui commencent par « * ---- … ---- »
def balise(tag, ligne): return re.search(r'(?<![\w.])' + re.escape(tag) + r'(?![\d.])', ligne) is not None

def stata(cas, nom, att):
    d = tempfile.mkdtemp(prefix='palu_stata_')
    try:
        for f in os.listdir(cas):
            if f.endswith(('.csv', '.txt', '.tsv')) or f == 'analyse.do': shutil.copy(os.path.join(cas, f), d)
        subprocess.run([STATA, '/e', 'do', 'analyse.do'], cwd=d, timeout=600)
        log = open(os.path.join(d, 'analyse.log'), encoding='utf-8', errors='replace').read()
    finally: shutil.rmtree(d, ignore_errors=True)
    err = re.findall(r'^r\((\d+)\);', log, re.M)
    note(not err and 'end of do-file' in log, f'{nom} : Stata exécute analyse.do sans erreur' + (f' (erreurs r({", ".join(err[:3])}))' if err else ''))
    res = {}
    for m in re.finditer(r'^» (.*?) \| (.*?) \| (.*?) = +(\S+)\s*$', log, re.M):
        try: res[(m.group(1), m.group(2), m.group(3))] = float(m.group(4))
        except ValueError: res[(m.group(1), m.group(2), m.group(3))] = float('nan')
    manque = [e['lig'] for e in att if e.get('manque')]
    note(not manque, f'{nom} : toutes les variables calculées par PaluAlerte sont recalculées' + (f' (manque : {", ".join(manque)})' if manque else ''))
    att = [e for e in att if not e.get('manque')]
    E = [e for e in att if e.get('prog') != 'spss']; bad = []
    for e in E:
        a = res.get((e['tag'], e['lig'], e['mes']))
        if a is None or not proche(a, e['v'], e): bad.append(f"{e['tag']} | {e['lig']} | {e['mes']} : rapport {e['v']:.10g}, Stata {a if a is None else f'{a:.10g}'}")
    for b in bad[:8]: print('   ', b)
    note(E and not bad, f'{nom} : Stata donne les {len(E)} valeurs du rapport' + (f' ({len(bad)} écart(s))' if bad else ''))

ENVELOPPE = r'''
import spss, sys, os, re, json
os.chdir(sys.argv[1]); src = open('analyse.sps', encoding='utf-8-sig').read()
# Python de SPSS 26 (3.4) : re.split ne coupe pas sur une correspondance vide, d'où ce découpage ligne par ligne
blocs = ['']
for l in src.split('\n'):
    if l.startswith('* ---- '): blocs.append('')
    blocs[-1] += l + '\n'
res = []
for i, b in enumerate(blocs):
    f = os.path.abspath('bloc_%d.xml' % i).replace('\\', '/'); err = ''
    try: spss.Submit("OMS /SELECT ALL /DESTINATION FORMAT=OXML OUTFILE='%s' /TAG='b%d'." % (f, i))
    except Exception as e: err = 'OMS : ' + str(e)
    try: spss.Submit(b)
    except Exception as e: err = str(e)
    try: spss.Submit("OMSEND TAG='b%d'." % i)
    except Exception: pass
    res.append({'tete': b.split('\n', 1)[0], 'xml': f, 'err': err, 'sing': ('Avertissement attendu : matrice de covariance singuli' in b) or ('Expected warning: singular covariance matrix' in b)})
json.dump(res, open('blocs.json', 'w', encoding='utf-8'))
spss.StopSPSS()
'''
def nombres(f):
    out, warn = [], []
    try: root = ET.parse(f).getroot()
    except Exception: return out, warn
    for el in root.iter():
        t = el.tag.split('}')[-1]
        if t == 'cell' and el.get('number') is not None:
            try: out.append(float(el.get('number')))
            except ValueError: pass
        if t == 'pivotTable' and el.get('subType') == 'Warnings':
            txt = ' '.join(x.get('text', '') for x in el.iter() if x.tag.split('}')[-1] == 'cell')
            # note affichée par chaque procédure Complex Samples (cohérence du fichier de plan non vérifiée) : information, pas un défaut
            if not re.sub(r'This procedure does not check the consistency of the working data file with the plan file\.[^.]*\.', '', txt).strip(): continue
            warn.append(txt[:200])
        if t == 'textBlock' or t == 'text':
            if el.text and re.search(r'(?i)error #|erreur n°', el.text): warn.append(el.text.strip()[:200])
    return out, warn

def spss_cas(cas, nom, att):
    d = tempfile.mkdtemp(prefix='palu_spss_')
    try:
        for f in os.listdir(cas):
            if f.endswith(('.csv', '.txt', '.tsv')) or f == 'analyse.sps': shutil.copy(os.path.join(cas, f), d)
        open(os.path.join(d, 'enveloppe.py'), 'w', encoding='utf-8').write(ENVELOPPE)
        subprocess.run(['cmd', '/c', SPSS, 'enveloppe.py', d], cwd=d, timeout=900, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, env=dict(os.environ, PYTHONIOENCODING='utf-8'))
        B = json.load(open(os.path.join(d, 'blocs.json'), encoding='utf-8'))
        errs = [b['tete'][:70] + ' : ' + b['err'][:120] for b in B if b['err']]; nums = []; warns = []
        for b in B:
            n, w = nombres(b['xml']); nums.append((b['tete'], n))
            # point annoncé comme « non calculable » (moins d'un degré de liberté) : matrice de covariance singulière attendue, et seulement là
            if b.get('sing'): w = [x for x in w if 'design-based covariance matrix is singular' not in x]
            warns += [b['tete'][:60] + ' : ' + x for x in w]
    except Exception as e:
        note(False, f'{nom} : SPSS n\'a pas pu exécuter analyse.sps ({e})'); return
    finally: shutil.rmtree(d, ignore_errors=True)
    for x in (errs + warns)[:6]: print('   ', x)
    note(not errs, f'{nom} : SPSS exécute analyse.sps sans erreur' + (f' ({len(errs)} bloc(s) en erreur)' if errs else ''))
    note(not warns, f'{nom} : aucun avertissement SPSS' + (f' ({len(warns)})' if warns else ''))
    E = [e for e in att if e.get('prog') == 'spss' and not e.get('manque')]; bad = []
    for e in E:
        pool = [x for t, n in nums if balise(e['tag'], t) for x in n]
        if not any(proche(a, e['v'], e) for a in pool): bad.append(f"{e['tag']} | {e['lig']} | {e['mes']} : rapport {e['v']:.10g} absent des tableaux SPSS")
    for b in bad[:8]: print('   ', b)
    note(E and not bad, f'{nom} : SPSS donne les {len(E)} valeurs du rapport' + (f' ({len(bad)} écart(s))' if bad else ''))

ncas = 0; filtre = os.environ.get('CAS', '')
for cas in sorted(glob.glob(os.path.join(RACINE, '*'))):
    nom = os.path.basename(cas)
    if not os.path.isfile(os.path.join(cas, 'attendu_ss.json')) or not re.search(filtre, nom): continue
    att = json.load(open(os.path.join(cas, 'attendu_ss.json'), encoding='utf-8'))
    if not att: print('   ', nom, ': aucun point traduit à cette étape'); continue
    ncas += 1
    if STATA: stata(cas, nom, att)
    if SPSS: spss_cas(cas, nom, att)
if not STATA: print('NON EXÉCUTÉ : Stata introuvable sur ce poste')
if not SPSS: print('NON EXÉCUTÉ : SPSS introuvable sur ce poste')
note(ncas >= 1, f'{ncas} rapport(s) d\'essai contrôlé(s) dans SPSS et Stata')
print(f'\nSPSS et Stata : {ok} contrôle(s) réussi(s), {ko} échec(s).')
sys.exit(1 if ko else 0)
