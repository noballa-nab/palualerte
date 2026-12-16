import json
s=open('outils/p20_projet.src.js').read(); P='outils/exemples/'; Q='outils/exemples/'
r={'__EX_CSV__':json.dumps(open(P+'exemple_paludisme_prefectures_2024.csv',encoding='utf-8').read(),ensure_ascii=False),
 '__EX_META__':json.dumps(json.load(open(P+'projet_exemple_paludisme.json',encoding='utf-8')),ensure_ascii=False),
 '__EX_DICT__':json.dumps(open(P+'dictionnaire_variables.csv',encoding='utf-8').read(),ensure_ascii=False),
 '__EX2_CSV__':json.dumps(open(Q+'exemple_education_fictif.csv',encoding='utf-8').read(),ensure_ascii=False),
 '__EX2_META__':json.dumps(json.load(open(Q+'projet_exemple_education.json',encoding='utf-8')),ensure_ascii=False)}
for k,v in r.items(): s=s.replace(k,v)
open('src/p20_projet.js','w').write(s)
