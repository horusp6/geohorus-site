#!/usr/bin/env python3
"""Liga cada comunidade do mapa ao contorno oficial do território, quando existe.

Uso (na pasta mapa-editais):
  python3 ferramentas/poligonos.py <pasta com o shapefile do IBGE>

Entrada:
  - base.json (comunidades em rows; terras indígenas em ti)
  - uf/<UF>.json (UCs em uc)
  - IBGE, Censo 2022, Territórios Quilombolas oficialmente delimitados (2ª apuração, 22/12/2023):
    https://ftp.ibge.gov.br/Censos/Censo_Demografico_2022/Quilombolas_Primeiros_resultados_do_universo/Arquivos_geoespaciais_vetoriais_2a_apuracao_20231222/BR_TQ_2a_apuracao_20231222.zip
Saída:
  - territorios.json: contornos dos territórios quilombolas (simplificados, ~50 m)
  - base.json: campo 13 de cada linha (índice 12) = chave do contorno ou 0
      "tq:<COD_TQ>"  território quilombola do IBGE (territorios.json)
      "ti:<n>"       n-ésima terra indígena de base.json (FUNAI)
      "uc:<n>"       n-ésima UC de uf/<UF da linha>.json (MMA/CNUC)
Precisa de: pip install pyshp shapely
"""
import json, re, sys, unicodedata
import shapefile
from shapely.geometry import shape, Point, mapping
from shapely import STRtree

def norm(s):
    s = unicodedata.normalize('NFD', str(s or '')).encode('ascii', 'ignore').decode().lower()
    s = re.sub(r'[^a-z0-9]+', ' ', s).strip()
    return re.sub(r'^(territorio quilombola|comunidade quilombola|comunidade remanescente de quilombo|comunidade|quilombo|remanescentes de quilombo|ti)\s+', '', s)

def rnd(g, nd=4):
    def r(c):
        return [r(x) for x in c] if isinstance(c[0], (list, tuple)) else [round(c[0], nd), round(c[1], nd)]
    m = mapping(g); return {'type': m['type'], 'coordinates': r(m['coordinates'])}

def main(shpdir):
    import glob
    shp = glob.glob(shpdir.rstrip('/') + '/*.shp')[0][:-4]
    rd = shapefile.Reader(shp)  # .cpg diz utf-8
    TQ = []
    for sr in rd.iterShapeRecords():
        g = shape(sr.shape.__geo_interface__)
        if not g.is_valid: g = g.buffer(0)
        rec = sr.record
        TQ.append(dict(uf=rec['SG_UF'], cod=str(rec['COD_TQ']), nome=rec['NOM_TQ'], st=rec['STATUS'], g=g, k=norm(rec['NOM_TQ'])))
    tree = STRtree([t['g'] for t in TQ])

    b = json.load(open('base.json', encoding='utf-8'))
    ti = [(norm(f['properties']['n']), shape(f['geometry'])) for f in b['ti']['features']]
    ucs = {}
    usados = set(); cont = {'tq': 0, 'ti': 0, 'uc': 0}
    for row in b['rows']:
        while len(row) < 13: row.append(0)
        row[12] = 0
        t, uf, nome, lon, lat, ap = row[0], row[1], row[2], row[9], row[10], row[11]
        k = norm(nome); key = 0
        if t == 'I':
            c = [(i, g) for i, (n, g) in enumerate(ti) if n == k]
            if c and lon is not None:
                p = Point(lon, lat); key = 'ti:%d' % min(c, key=lambda x: x[1].distance(p))[0]
            elif c: key = 'ti:%d' % c[0][0]
        elif t == 'T' and not nome.startswith('Território quilombola'):
            if uf not in ucs:
                try: ucs[uf] = [norm(f['properties'].get('name_conservation_unit')) for f in json.load(open('uf/%s.json' % uf, encoding='utf-8'))['uc']['features']]
                except (FileNotFoundError, KeyError): ucs[uf] = []
            if k in ucs[uf]: key = 'uc:%d' % ucs[uf].index(k)
        if t in 'QT' and not key and (t == 'Q' or nome.startswith('Território quilombola')):
            m = None
            if lon is not None and not ap:
                hits = [TQ[j] for j in tree.query(Point(lon, lat).buffer(0.002), predicate='intersects')]
                if len(hits) > 1:
                    h2 = [h for h in hits if h['k'] == k or k in h['k'] or h['k'] in k]; hits = h2 or hits
                m = hits[0] if hits else None
            if not m:
                c = [x for x in TQ if x['uf'] == uf and x['k'] == k]
                if len(c) == 1: m = c[0]
            if m: key = 'tq:' + m['cod']; usados.add(m['cod'])
        if key: cont[key[:2]] += 1
        row[12] = key
    feats = []
    for x in TQ:
        if x['cod'] not in usados: continue
        g = x['g'].simplify(0.0005, preserve_topology=True)
        feats.append({'type': 'Feature', 'properties': {'cod': x['cod'], 'n': x['nome'], 's': x['st'], 'uf': x['uf']}, 'geometry': rnd(g)})
    out = {'type': 'FeatureCollection', 'fonte': 'IBGE, Censo Demográfico 2022, Territórios Quilombolas oficialmente delimitados (2ª apuração, 22/12/2023)', 'features': feats}
    json.dump(out, open('territorios.json', 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
    json.dump(b, open('base.json', 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
    print('contornos ligados:', cont, '| territórios quilombolas no arquivo:', len(feats))

if __name__ == '__main__':
    main(sys.argv[1])
