# Coleta OBMEP: medalhas por escola (sem guardar nomes de alunos - LGPD)
import re, html, json, time, sys, urllib.request, collections
ANOS = {2019:"2019", 2021:"16aobmep", 2022:"17obmep", 2023:"18obmep", 2024:"19obmep", 2025:"20obmep"}
UFS = "AC AL AM AP BA CE DF ES GO MA MG MS MT PA PB PE PI PR RJ RN RO RR RS SC SE SP TO".split()
MED = ["Ouro","Prata","Bronze"]
out = collections.Counter()
log = open('/tmp/olimdata/obmep_log.txt','a')
def get(u):
    for k in range(3):
        try:
            return urllib.request.urlopen(urllib.request.Request(u, headers={'User-Agent':'Mozilla/5.0 (pesquisa academica)'}), timeout=40).read().decode('utf-8','replace')
        except Exception as e:
            time.sleep(3*(k+1)); err=e
    log.write(f"FALHA {u} {err}\n"); return ""
import concurrent.futures as cf, threading
lock = threading.Lock()
def tarefa(args):
                ano, d, uf, m, priv = args
                u = f"https://premiacao.obmep.org.br/{d}/verRelatorioPremiados{m}-{uf}{priv}.do.htm"
                t = get(u); t = re.sub(r'<script.*?</script>', '', t, flags=re.S)
                # cada bloco de nivel começa em <a name="nivelN">
                partes = re.split(r'<a name="nivel(\d)">', t)
                n=0
                for i in range(1, len(partes), 2):
                    nivel = partes[i]; bloco = partes[i+1]
                    for row in re.split(r'<tr class="(?:odd|even)">', bloco)[1:]:
                        c = [html.unescape(re.sub(r'\s+',' ',re.sub('<[^>]+>','',x))).strip() for x in re.split(r'<td[^>]*>', row)[1:]]
                        if len(c) < 7: continue
                        # c = [pos, NOME (descartado), escola, tipo, municipio, uf, medalha]
                        with lock: out[(ano, c[5], c[4], c[2], c[3], nivel, c[6])] += 1
                        n+=1
                with lock: log.write(f"{ano} {uf} {m}{priv} {n}\n"); log.flush()
jobs=[(a,d,uf,m,p) for a,d in ANOS.items() for uf in UFS for m in MED for p in ["", ".privada"]]
with cf.ThreadPoolExecutor(6) as ex: list(ex.map(tarefa, jobs))
rows = [dict(ano=k[0], uf=k[1], municipio=k[2], escola=k[3], rede=k[4], nivel=int(k[5]), medalha=k[6], n=v) for k,v in out.items()]
json.dump(rows, open('/tmp/olimdata/obmep_escolas.json','w'), ensure_ascii=False)
print("linhas", len(rows))
