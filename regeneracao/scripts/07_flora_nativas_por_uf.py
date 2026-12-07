"""Nativas lenhosas por UF para a sugestão de espécies do PRAD.

Entrada: Darwin Core Archive da Flora e Funga do Brasil (IPT do JBRJ, CC BY 4.0),
  https://ipt.jbrj.gov.br/jbrj/resource?r=lista_especies_flora_brasil  (doi:10.15468/1mtkaw)
  e as chaves do GBIF Backbone (nubKey) da mesma lista no GBIF (datasetKey aacd816d-662c-49d2-ad1a-97e66e2a2908),
  baixadas por família em species/search (offset < 10.000).
Saída: dados/flora/<UF>.json com árvores, arbustos e palmeiras terrícolas nativas que ocorrem na UF.
Uso: python 07_flora_nativas_por_uf.py <pasta_dwca> <gbif_nub.json> <pasta_saida>
"""
import csv, json, sys, os, collections
csv.field_size_limit(10**9)
D, NUB, OUT = sys.argv[1], sys.argv[2], sys.argv[3]
VEG = ['Floresta Ombrófila (= Floresta Pluvial)', 'Floresta de Terra Firme', 'Floresta Ombrófila Mista', 'Floresta Estacional Semidecidual', 'Floresta Estacional Decidual', 'Floresta Estacional Perenifólia', 'Floresta Ciliar ou Galeria', 'Floresta de Várzea', 'Floresta de Igapó', 'Restinga', 'Manguezal', 'Cerrado (lato sensu)', 'Savana Amazônica', 'Caatinga (stricto sensu)', 'Carrasco', 'Campo rupestre', 'Campo Limpo', 'Campo de Altitude', 'Campo de Várzea', 'Campinarana', 'Vegetação Sobre Afloramentos Rochosos', 'Palmeiral', 'Vegetação Aquática', 'Área Antrópica']
DOM = ['Amazônia', 'Caatinga', 'Cerrado', 'Mata Atlântica', 'Pampa', 'Pantanal']
REG = {'Norte': 'AC AM AP PA RO RR TO', 'Nordeste': 'AL BA CE MA PB PE PI RN SE', 'Centro-Oeste': 'DF GO MS MT', 'Sudeste': 'ES MG RJ SP', 'Sul': 'PR RS SC'}
UF2REG = {u: r for r, us in REG.items() for u in us.split()}
EST = {'AC': 'Acre', 'AL': 'Alagoas', 'AP': 'Amapá', 'AM': 'Amazonas', 'BA': 'Bahia', 'CE': 'Ceará', 'DF': 'Distrito Federal', 'ES': 'Espírito Santo', 'GO': 'Goiás', 'MA': 'Maranhão', 'MT': 'Mato Grosso', 'MS': 'Mato Grosso do Sul', 'MG': 'Minas Gerais', 'PA': 'Pará', 'PB': 'Paraíba', 'PR': 'Paraná', 'PE': 'Pernambuco', 'PI': 'Piauí', 'RJ': 'Rio de Janeiro', 'RN': 'Rio Grande do Norte', 'RS': 'Rio Grande do Sul', 'RO': 'Rondônia', 'RR': 'Roraima', 'SC': 'Santa Catarina', 'SP': 'São Paulo', 'SE': 'Sergipe', 'TO': 'Tocantins'}
DOMESTICADAS = {'Manihot esculenta'}   # cultivo agrícola: fora da sugestão
FORMAS = {'Árvore': 'A', 'Arbusto': 'B', 'Palmeira': 'P'}

def linhas(f):
    with open(os.path.join(D, f), encoding='utf-8') as fh:
        r = csv.reader(fh, delimiter='\t', quoting=csv.QUOTE_NONE); h = next(r)
        for x in r: yield dict(zip(h, x))

tax = {}
for t in linhas('taxon.txt'):
    if t['kingdom'] == 'Plantae' and t['taxonRank'] == 'ESPECIE' and t['taxonomicStatus'] == 'NOME_ACEITO':
        tax[t['id']] = {'fam': t['family'], 'sp': f"{t['genus']} {t['specificEpithet']}", 'aut': t['scientificNameAuthorship']}
for p in linhas('speciesprofile.txt'):
    t = tax.get(p['id'])
    if not t or not p['lifeForm']: continue
    try: j = json.loads(p['lifeForm'])
    except ValueError: continue
    t['forma'] = ''.join(sorted({FORMAS[x] for x in j.get('lifeForm', []) if x in FORMAS}))
    t['veg'] = j.get('vegetationType', []); t['hab'] = j.get('habitat', [])
dist = collections.defaultdict(lambda: {'uf': set(), 'dom': set(), 'end': False})
for d in linhas('distribution.txt'):
    if d['id'] not in tax or d['establishmentMeans'] != 'Nativa': continue
    x = dist[d['id']]; x['uf'].add(d['locationID'].replace('BR-', ''))
    try:
        o = json.loads(d['occurrenceRemarks']); x['dom'].update(o.get('phytogeographicDomain', [])); x['end'] = o.get('endemism') == 'Endemica'
    except ValueError: pass
pop = collections.defaultdict(list)
for v in linhas('vernacularname.txt'):
    if v['id'] in tax and v['language'] == 'PORTUGUES': pop[v['id']].append((v['vernacularName'].strip(), v['locality'].strip().lower()))
nub = json.load(open(NUB))

def nome_pop(i, uf):
    P = pop.get(i, [])
    if not P: return ''
    est, reg = EST[uf].lower(), UF2REG[uf].lower()
    for alvo in (lambda l: l == est, lambda l: l.startswith(reg), lambda l: l in ('', 'brasil')):
        n = [a for a, l in P if alvo(l)]
        if n: return ', '.join(dict.fromkeys(n[:2]))
    return P[0][0]

por_uf = collections.defaultdict(list)
for i, t in tax.items():
    if not t.get('forma') or t['sp'] in DOMESTICADAS: continue
    if t.get('hab') and 'Terrícola' not in t['hab']: continue
    d = dist.get(i)
    if not d or not d['uf']: continue
    vb = sum(1 << VEG.index(v) for v in t['veg'] if v in VEG); db = sum(1 << DOM.index(v) for v in d['dom'] if v in DOM)
    for uf in d['uf']:
        if uf in EST: por_uf[uf].append([nub.get(i, 0), t['fam'], t['sp'], t['aut'], nome_pop(i, uf), t['forma'], vb, db, 1 if d['end'] else 0, int(i)])
os.makedirs(OUT, exist_ok=True)
for uf, L in sorted(por_uf.items()):
    L.sort(key=lambda x: (x[1], x[2]))
    json.dump({'fonte': 'Flora e Funga do Brasil (JBRJ), Darwin Core Archive do IPT, licença CC BY 4.0; chaves GBIF Backbone', 'versao': '2026-12-01', 'campos': ['gbif', 'familia', 'especie', 'autor', 'nome_popular', 'forma (A árvore, B arbusto, P palmeira)', 'vegetacao (bits)', 'dominio (bits)', 'endemica do Brasil', 'id Flora'], 'veg': VEG, 'dom': DOM, 'esp': L},
              open(os.path.join(OUT, uf + '.json'), 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
    print(uf, len(L))
