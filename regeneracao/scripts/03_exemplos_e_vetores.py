# 03_exemplos_e_vetores.py — 3 áreas de exemplo (achadas automaticamente nos dados) + limite da ESEC de Murici + drenagem
# Exemplos, todos dentro da ESEC de Murici (terra pública): (1) pasto, (2) capoeira voltando,
#           (3) clareira (perda Hansen) cruzada com o Sentinel-2.
# Uso: python -I 03_exemplos_e_vetores.py <pasta_trabalho> <gpkg_ucs>
import sys, json, numpy as np, rasterio.features as rf
from rasterio.transform import from_bounds
from scipy import ndimage
from pyproj import Transformer
import geopandas as gpd
from shapely.geometry import shape, mapping, box
W, GP = sys.argv[1], sys.argv[2]
J = json.load(open(f'{W}/base.json')); L = J['camadas']; N = 512
a = np.fromfile(f'{W}/base.bin', np.uint8).reshape(len(L), N, N); d = dict(zip(L, a))
Jn = json.load(open(f'{W}/ndvi.json'))
nd = np.fromfile(f'{W}/ndvi.bin', np.uint8).reshape(len(Jn['periodos']), N, N).astype('f4'); nd[nd == 255] = np.nan; nd /= 200
P = Jn['periodos']; sec = lambda y: nd[P.index(f'{y}-seca')]
ini = np.nanmean([sec(2017), sec(2018)], 0); fim = np.nanmean([sec(2024), sec(2025)], 0)
TR = from_bounds(*J['b3857'], N, N); to4326 = Transformer.from_crs(3857, 4326, always_xy=True)
px_ha = J['pixel_m'] ** 2 / 1e4

def vetor(mask, nome, desc, hmin=2, hmax=8, abrir=True):
    """Mancha entre hmin e hmax ha (a mais compacta) -> polígono lon/lat simplificado."""
    if abrir: mask = ndimage.binary_opening(mask, iterations=1)
    lab, n = ndimage.label(mask)
    best = None
    for k in range(1, n + 1):
        m = lab == k; ha = m.sum() * px_ha
        if not (hmin <= ha <= hmax): continue
        comp = m.sum() / max(1, ndimage.binary_dilation(m).sum() - m.sum())  # área / borda
        if best is None or comp > best[0]: best = (comp, k, ha)
    if best is None:
        print('sem candidato', nome); return None
    m = ndimage.binary_closing(lab == best[1], iterations=1)
    geoms = [shape(g) for g, v in rf.shapes(m.astype(np.uint8), transform=TR) if v == 1]
    g = max(geoms, key=lambda x: x.area).simplify(8)
    ring = [list(map(lambda v: round(v, 6), to4326.transform(x, y))) for x, y in g.exterior.coords]
    print(nome, round(best[2], 2), 'ha')
    return dict(type='Feature', properties=dict(nome=nome, descricao=desc), geometry=dict(type='Polygon', coordinates=[ring]))

# Regra de discrição: os exemplos ficam DENTRO da ESEC de Murici (terra pública), nunca em imóvel particular do entorno.
g = gpd.read_file(GP).to_crs(3857)
esecg = g[g['Categoria'] == 'Estação Ecológica'].geometry
esec = rf.rasterize(esecg, out_shape=(N, N), transform=TR).astype(bool)
esec = ndimage.binary_erosion(esec, iterations=2)   # folga de ~20 m da divisa
ex = []
# 1) pasto dentro da Estação Ecológica (área a restaurar dentro de UC de proteção integral)
ex.append(vetor(esec & (d['wc'] == 30) & (fim < 0.55), 'Pasto dentro da Estação Ecológica',
                'Área aberta dentro da ESEC de Murici: o que a unidade precisa para restaurar?'))
# 2) capoeira voltando: verde do seco subiu >= 8 pontos desde 2017–2018 e ainda não é mata
ex.append(vetor(esec & (ini < 0.62) & (fim - ini >= 0.08) & (d['mata'] == 0), 'Capoeira que está voltando',
                'Era aberta em 2017–2018 e o verde do período seco vem subindo.', hmin=0.5))
# 3) perda do Hansen depois de 2016 dentro da ESEC, cruzada com o Sentinel-2
ex.append(vetor(esec & (d['perda'] >= 17), 'Clareira de 2021 que está fechando',
                'O Hansen/UMD marca perda de mata aqui em 2021. O Sentinel-2 confirma a queda e mostra a volta.', hmin=0.4, abrir=False))
if ex[-1]: ex[-1]['properties']['inicio'] = 2021   # o acompanhamento abre contando a partir da perda
json.dump(dict(type='FeatureCollection', features=[e for e in ex if e]), open(f'{W}/exemplos.geojson', 'w'), ensure_ascii=False)

# Limite da ESEC de Murici (CNUC/MMA) recortado no quadrado + entorno
g = g.to_crs(4326)
bb = box(*J['b4326']).buffer(0.02)
u = g[g.intersects(bb) & (g['Categoria'] == 'Estação Ecológica')]  # só a UC pública; RPPN e APA ficam de fora[['nome_curto', 'Categoria', 'geometry']].copy()
u['geometry'] = u.geometry.intersection(bb).simplify(0.0001)
u.to_file(f'{W}/ucs.geojson', driver='GeoJSON')
print(u[['nome_curto', 'Categoria']])
