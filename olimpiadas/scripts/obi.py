# Coleta OBI (Olimpíada Brasileira de Informática, Unicamp): medalhas por escola, sem nomes
import re, html, json, time, urllib.request, collections
out = collections.Counter(); log=[]
for ano in [2019,2020,2021,2022,2023,2024,2025,2026]:
    for mod in ["i1","i2","ij","p1","p2","pj","pm","ps"]:  # pm = Nível Mirim, novo em 2026
        if mod=="pm" and ano<2026: continue
        u=f"https://olimpiada.ic.unicamp.br/passadas/OBI{ano}/qmerito/{mod}/"
        if ano==2026: u=f"https://olimpiada.ic.unicamp.br/resultados/qmerito/{mod}/"   # a edição mais recente fica em /resultados/ até virar "passada"
        try: t=urllib.request.urlopen(urllib.request.Request(u,headers={'User-Agent':'Mozilla/5.0'}),timeout=40).read().decode('utf-8','replace')
        except Exception as e: log.append(f"{ano} {mod} FALHA {e}"); continue
        n=0
        for r in re.findall(r'<tr[^>]*>(.*?)</tr>',t,re.S):
            m=re.search(r'medalhinha_(\w+)\.gif',r)
            if not m: continue
            c=[html.unescape(re.sub(r'\s+',' ',re.sub('<[^>]+>','',x))).strip() for x in re.findall(r'<td[^>]*>(.*?)</td>',r,re.S)]
            # c = [medalha img, classif, nota, NOME(descartado), escola, cidade, UF]
            if len(c)<7: continue
            med={'ouro':'Ouro','prata':'Prata','bronze':'Bronze'}.get(m.group(1).lower())
            if not med: continue
            out[(ano,c[6],c[5],c[4],mod,med)]+=1; n+=1
        log.append(f"{ano} {mod} {n}"); time.sleep(0.5)
rows=[dict(ano=k[0],uf=k[1],municipio=k[2],escola=k[3],nivel=k[4],medalha=k[5],n=v) for k,v in out.items()]
json.dump(rows,open('/tmp/olimdata/obi_escolas.json','w'),ensure_ascii=False)
print("\n".join(log)); print("linhas",len(rows), "medalhas", sum(out.values()))
