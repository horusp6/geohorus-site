# Junta OBMEP + OBI num arquivo só para o protótipo (sem nomes de alunos)
import json, re, unicodedata, collections, math
D='/tmp/olimdata/'
def sem_acento(s): return ''.join(c for c in unicodedata.normalize('NFD', s) if unicodedata.category(c)!='Mn')
def norm(s):
    s=sem_acento(s).upper()
    s=re.sub(r'[^A-Z0-9 ]',' ',s)
    trocas={'COL':'COLEGIO','ESC':'ESCOLA','EST':'ESTADUAL','MUN':'MUNICIPAL','MUL':'MUNICIPAL','EDUC':'EDUCACAO','ENS':'ENSINO','FUND':'FUNDAMENTAL','PROF':'PROFESSOR','PROFA':'PROFESSORA','DR':'DOUTOR','STA':'SANTA','STO':'SANTO','N':'NOSSA','SRA':'SENHORA','INST':'INSTITUTO','FED':'FEDERAL','E':'E'}
    w=[trocas.get(x,x) for x in s.split()]
    w=[x for x in w if x not in ('LTDA','ME','EIRELI','DE','DA','DO','DOS','DAS','E','EM','A','O')]
    return ' '.join(w)
ESTADOS={'ACRE':'AC','ALAGOAS':'AL','AMAZONAS':'AM','AMAPA':'AP','BAHIA':'BA','CEARA':'CE','BRASILIA':'DF','DISTRITO FEDERAL':'DF','ESPIRITO SANTO':'ES','GOIAS':'GO','MARANHAO':'MA','MINAS GERAIS':'MG','MATO GROSSO SUL':'MS','MATO GROSSO':'MT','PARA':'PA','PARAIBA':'PB','PERNAMBUCO':'PE','PIAUI':'PI','PARANA':'PR','RIO JANEIRO':'RJ','RIO GRANDE NORTE':'RN','RONDONIA':'RO','RORAIMA':'RR','RIO GRANDE SUL':'RS','SANTA CATARINA':'SC','SERGIPE':'SE','SAO PAULO':'SP','TOCANTINS':'TO'}
ESPECIAIS=[('BAIANO','IF Baiano'),('SERTAO PERNAMBUCANO','IF Sertão Pernambucano'),('SUDESTE','IF Sudeste de Minas'),('SUL MINAS','IF Sul de Minas'),('NORTE MINAS','IF Norte de Minas'),('TRIANGULO','IF Triângulo Mineiro'),('GOIANO','IF Goiano'),('CATARINENSE','IF Catarinense'),('FARROUPILHA','IF Farroupilha'),('SUL RIO GRANDENSE','IF Sul-rio-grandense'),('SUL RIOGRANDENSE','IF Sul-rio-grandense'),('FLUMINENSE','IF Fluminense')]
SIGLAS_IF={'IFBAIANO':'IF Baiano','IFSERTAOPE':'IF Sertão Pernambucano','IFSERTAO':'IF Sertão Pernambucano','IFSULDEMINAS':'IF Sul de Minas','IFNMG':'IF Norte de Minas','IFTM':'IF Triângulo Mineiro','IFGOIANO':'IF Goiano','IFC':'IF Catarinense','IFFAR':'IF Farroupilha','IFSUL':'IF Sul-rio-grandense','IFF':'IF Fluminense','IFB':'IFB','IFS':'IFS'}
def instituicao(n, uf):
    """Agrupa campi da mesma instituição (por enquanto só a rede federal técnica)."""
    if re.search(r'\bPEDRO II\b', n) and uf=='RJ': return 'Colégio Pedro II'
    if re.search(r'\bCEFET\b', n) or 'CENTRO FEDERAL EDUCACAO TECNOLOGICA' in n or n.startswith('C FEDERAL EDUCACAO TEC') or n.startswith('C FEDERAL'):
        if uf in ('MG','RJ'): return 'CEFET-'+uf
        return {'DF':'IFB','SE':'IFS','GO':'IFG'}.get(uf,'IF'+uf)
    m=re.match(r'^(IF[A-Z]{1,12})\b', n)
    if m and m.group(1) not in ('IFE',):
        s=m.group(1)
        if s in SIGLAS_IF: return SIGLAS_IF[s]
        if len(s)==4: return {'IFGO':'IFG'}.get(s,s)
        if s in ('IFG','IFAP','IFAC','IFAM','IFPA','IFRO','IFRR','IFTO','IFMT','IFMS','IFPI','IFMA','IFCE','IFRN','IFPB','IFPE','IFAL','IFBA','IFES','IFRJ','IFSP','IFPR','IFSC','IFRS','IFMG'): return s
    if 'INSTITUTO FEDERAL' in n:
        for k,v in ESPECIAIS:
            if k in n: return v
        rest=n.split('INSTITUTO FEDERAL',1)[1]
        for nome,sg in sorted(ESTADOS.items(), key=lambda x:-len(x[0])):
            if re.search(r'\b'+nome+r'\b', rest):
                return {'DF':'IFB','SE':'IFS','GO':'IFG'}.get(sg,'IF'+sg)
        return {'DF':'IFB','SE':'IFS','GO':'IFG'}.get(uf,'IF'+uf)
    return None
MIN=set('de da do dos das e em a o à na no nas nos para com'.split())
def bonito(s):
    if s!=s.upper(): return s
    w=s.lower().split()
    out=[]
    for i,x in enumerate(w):
        if i and x in MIN: out.append(x)
        elif re.fullmatch(r'(if[a-z]{1,4}|cefet|seb|ee|eeef|eef|emef|emeif|ii|iii|iv|vi|vii|viii|ix|xi|xii|xv|xx|ltda|sesi|senai|sesc|ufal|ufpe)', x): out.append(x.upper())
        else: out.append(x[:1].upper()+x[1:])
    return ' '.join(out)
def rede_obi(n):
    if instituicao(n,'')  or re.search(r'\b(UNIVERSIDADE FEDERAL|COLEGIO MILITAR|APLICACAO UF|FEDERAL)\b', n): return 'F'
    if re.search(r'\bESTADUAL\b|^EE\b|^EEEFM\b|^EEFM\b|ETEC\b|CENTRO PAULA SOUZA', n): return 'E'
    if re.search(r'\bMUNICIPAL\b|^EM\b|^EMEF\b', n): return 'M'
    return 'P'
esc={}; escolas=[]
def idx(nome, mun, uf, rede):
    n=norm(nome); k=(n, norm(mun), uf)
    if k not in esc:
        esc[k]=len(escolas); escolas.append({'nome':bonito(nome),'mun':bonito(mun),'uf':uf,'rede':rede,'inst':instituicao(n,uf)})
    else:
        e=escolas[esc[k]]
        if nome!=nome.upper(): e['nome']=nome; 
        if mun!=mun.upper(): e['mun']=mun
        if rede!='P' or e['rede']=='?': e['rede']=rede if e['rede'] in ('?','P') and rede!='P' else e['rede']
    return esc[k]
reg=collections.defaultdict(lambda:[0,0,0])
MI={'Ouro':0,'Prata':1,'Bronze':2}
for x in json.load(open(D+'obmep_escolas.json')):
    med=next((m for m in MI if x['medalha'].startswith(m)),None)
    if not med: continue
    i=idx(x['escola'],x['municipio'],x['uf'],x['rede'] if x['rede'] in 'MEFP' else 'E')
    reg[(i,0,x['ano'])][MI[med]]+=x['n']
for x in json.load(open(D+'obi_escolas.json')):
    n=norm(x['escola'])
    i=idx(x['escola'],x['municipio'],x['uf'],rede_obi(n))
    reg[(i,1,x['ano'])][MI[x['medalha']]]+=x['n']
# UFs: geometria IBGE (malha mínima) projetada para SVG
g=json.load(open(D+'uf.geojson')); info={str(u['id']):u for u in json.load(open(D+'ufs.json'))}
pop={s['localidade']['id']:int(list(s['serie'].values())[0]) for s in json.load(open(D+'pop.json'))[0]['resultados'][0]['series']}
lat0=math.radians(-15); W=1000
def P(lon,lat): return ((lon+74)*math.cos(lat0)*W/40.0, (6-lat)*W/40.0)
ufs=[]
for f in g['features']:
    c=f['properties']['codarea']; geo=f['geometry']
    polys=geo['coordinates'] if geo['type']=='MultiPolygon' else [geo['coordinates']]
    d=''; xs=[];ys=[]
    for poly in polys:
        for ring in poly:
            pts=[P(*p) for p in ring]; xs+= [p[0] for p in pts]; ys+=[p[1] for p in pts]
            d+='M'+'L'.join(f'{x:.1f},{y:.1f}' for x,y in pts)+'Z'
    u=info[c]; ufs.append({'uf':u['sigla'],'nome':u['nome'],'reg':u['regiao']['sigla'],'pop':pop[c],'d':d,'cx':round(sum(xs)/len(xs),1),'cy':round(sum(ys)/len(ys),1)})
usados=sorted(set(k[0] for k in reg)); novo={o:i for i,o in enumerate(usados)}
saida={'gerado':'2026-12-20','olimpiadas':[
  {'id':'obmep','nome':'OBMEP','longo':'Olimpíada Brasileira de Matemática das Escolas Públicas e Privadas','area':'Matemática','grande':'Exatas','fonte':'https://www.obmep.org.br/premiados.htm','anos':sorted(set(k[2] for k in reg if k[1]==0))},
  {'id':'obi','nome':'OBI','longo':'Olimpíada Brasileira de Informática','area':'Informática','grande':'Exatas e tecnologia','fonte':'https://olimpiada.ic.unicamp.br/passadas/','anos':sorted(set(k[2] for k in reg if k[1]==1))}],
 'escolas':[[escolas[o]['nome'],escolas[o]['mun'],escolas[o]['uf'],escolas[o]['rede'],escolas[o]['inst']] for o in usados],
 'reg':[[novo[k[0]],k[1],k[2]]+v for k,v in sorted(reg.items())],
 'ufs':ufs}
json.dump(saida,open('/tmp/olimdata/dados.json','w'),ensure_ascii=False,separators=(',',':'))
print('escolas',len(usados),'registros',len(saida['reg']))
c=collections.Counter()
for k,v in reg.items():
    e=escolas[k[0]]
    if e['inst']: c[(e['inst'],k[1])]+=sum(v)
for k,v in c.most_common(25): print(v,k)
