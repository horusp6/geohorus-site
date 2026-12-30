# gerar_prioridade.py — "Onde restaurar em Alagoas": mapa de prioridade para recuperar vegetação nativa
#
# Segue o roteiro da Resolução Conaveg nº 6/2025 (Planaveg): unidade = pixel, critérios contínuos de fontes
# oficiais ou científicas abertas, pesos ajustáveis (cenários) e resultado como gradiente de prioridade.
# Aqui o script só calcula os CRITÉRIOS (0 a 1) por pixel. A soma com pesos é feita na página, no navegador,
# para que cada pessoa monte o seu cenário.
#
# Área passível de recuperação (candidata): pasto e lavoura no ESA WorldCover 2021 (classes 30 e 40), menos
#   campo em baixada (MDE <= 5 m, várzea ou campo úmido provável).
#   Atenção: na Caatinga o WorldCover chama de "campo" também caatinga aberta. Lá o número é teto, não área a plantar.
#
# Critérios (cada um de 0 a 1):
#   agua  — Segurança hídrica: 1 dentro da APP simplificada (Lei 12.651/2012, art. 4º: 30 m de curso d'água,
#           50 m de nascente, 100 m de lagoa ou rio largo, 500 m do São Francisco, declive > 45°); fora dela
#           cai de 0,6 a 0 até 300 m do curso d'água (zona ripária ampliada).
#   bio   — Biodiversidade e conectividade: 0,45 × perto de fragmento de mata nativa >= 1 ha (1 na borda, 0 a 500 m)
#           + 0,30 × ponte entre fragmentos >= 10 ha separados por até ~600 m
#           + 0,25 × importância biológica das Áreas Prioritárias do MMA (2ª atualização, 2018).
#   solo  — Vulnerabilidade à erosão: declividade do Copernicus DEM, 0 até 3 % e 1 a partir de 45 %.
#   social — Perto de comunidades rurais e tradicionais (assentamentos Incra, quilombos, TIs): 1 em cima, 0 a 5 km.
#
# Uso: python3 -I gerar_prioridade.py <pasta_dl> <pasta_saida>
#   <pasta_dl> precisa de: mun.json, munnomes.json (IBGE), biomas/lm_bioma_250.shp, bc100/bc100_al_2022-10-27.gpkg,
#   ma/MataAtlantica_2a_atualizacao.shp, caa/Caatinga_2a_atualizacao.shp (MMA), base.json (mapa de editais).
#   WorldCover e Copernicus DEM são lidos direto da nuvem (COG), só a janela de Alagoas.
import sys, os, json, math, warnings, time
import numpy as np, pandas as pd, geopandas as gpd, rasterio
from rasterio import features
from rasterio.merge import merge
from rasterio.warp import reproject, Resampling
from rasterio.transform import from_origin
from scipy import ndimage as ndi
from shapely.geometry import Point
from skimage.segmentation import expand_labels
from PIL import Image
warnings.filterwarnings('ignore')

DL, OUT = sys.argv[1], sys.argv[2]
os.makedirs(OUT, exist_ok=True)
os.environ.update(GDAL_HTTP_MAX_RETRY='6', GDAL_HTTP_RETRY_DELAY='3', GDAL_DISABLE_READDIR_ON_OPEN='EMPTY_DIR',
                  CPL_VSIL_CURL_ALLOWED_EXTENSIONS='.tif')
T0 = time.time()
def log(*a): print(f'[{time.time() - T0:6.0f}s]', *a, flush=True)

# ---------- grades ----------
F_OUT, F_WK, F_WC = 1000, 4000, 12000       # pixels por grau: saída (~110 m), trabalho (~28 m), WorldCover (~9 m)
mun = gpd.read_file(f'{DL}/mun.json').to_crs(4326)
mun['code'] = mun.codarea.astype(int)
nomes = {int(m['id']): m['nome'] for m in json.load(open(f'{DL}/munnomes.json'))}
mun['nome'] = mun.code.map(nomes)
mun = mun.sort_values('code').reset_index(drop=True); mun['idx'] = np.arange(1, len(mun) + 1)
b = mun.total_bounds
W_, S_ = math.floor((b[0] - .01) * F_OUT) / F_OUT, math.floor((b[1] - .01) * F_OUT) / F_OUT
E_, N_ = math.ceil((b[2] + .01) * F_OUT) / F_OUT, math.ceil((b[3] + .01) * F_OUT) / F_OUT
BBOX = (W_, S_, E_, N_)
HO, WO = round((N_ - S_) * F_OUT), round((E_ - W_) * F_OUT)
H, Wd = HO * 4, WO * 4
TR = from_origin(W_, N_, 1 / F_WK, 1 / F_WK)
lat_c = (S_ + N_) / 2
f = math.radians(lat_c)
MY = 111132.954 - 559.822 * math.cos(2 * f) + 1.175 * math.cos(4 * f)
MX = 111412.84 * math.cos(f) - 93.5 * math.cos(3 * f)
DY, DX = MY / F_WK, MX / F_WK
HA_WK = DY * DX / 1e4
log('grade de trabalho', H, 'x', Wd, f'pixel {DY:.1f} x {DX:.1f} m = {HA_WK * 1e4:.0f} m²')

def rasterizar(geoms, vals=None, all_touched=False, dtype='uint8'):
    geoms = [g for g in geoms if g is not None and not g.is_empty]
    if not geoms: return np.zeros((H, Wd), dtype)
    shapes = zip(geoms, vals) if vals is not None else ((g, 1) for g in geoms)
    return features.rasterize(shapes, out_shape=(H, Wd), transform=TR, fill=0, all_touched=all_touched, dtype=dtype)

def dist(mask):
    if not mask.any(): return np.full((H, Wd), 1e9, 'float32')
    return ndi.distance_transform_edt(~mask, sampling=(DY, DX)).astype('float32')

# ---------- municípios e biomas ----------
MUN = rasterizar(mun.geometry, mun.idx.tolist())
bio_ibge = gpd.read_file(f'{DL}/biomas/lm_bioma_250.shp', bbox=BBOX).to_crs(4326)
col = [c for c in bio_ibge.columns if c.lower() in ('bioma', 'nom_bioma', 'name_biome')][0]
cod_bioma = {'Mata Atlântica': 1, 'Caatinga': 2}
bio_ibge['v'] = bio_ibge[col].map(cod_bioma).fillna(0).astype(int)
BIOMA = rasterizar(bio_ibge.geometry, bio_ibge.v.tolist())
# litoral fora do polígono de bioma: herda o bioma mais próximo
if ((MUN > 0) & (BIOMA == 0)).any():
    idx = ndi.distance_transform_edt(BIOMA == 0, return_distances=False, return_indices=True)
    BIOMA = np.where(MUN > 0, BIOMA[idx[0], idx[1]], 0).astype('uint8'); del idx
log('biomas', {k: int(((BIOMA == v) & (MUN > 0)).sum() * HA_WK) for k, v in cod_bioma.items()}, 'ha')

# ---------- WorldCover 2021 (10 m) -> contagens por pixel de trabalho (3x3) ----------
WC = [f'/vsicurl/https://esa-worldcover.s3.eu-central-1.amazonaws.com/v200/2021/map/ESA_WorldCover_10m_2021_v200_{t}_Map.tif'
      for t in ('S12W039', 'S12W036', 'S09W039', 'S09W036')]
wc_ds = [rasterio.open(u) for u in WC]
lc, _ = merge(wc_ds, bounds=BBOX, res=1 / F_WC)
lc = lc[0][:H * 3, :Wd * 3]
assert lc.shape == (H * 3, Wd * 3), lc.shape
log('WorldCover lido', lc.shape)
def conta(codes):
    m = np.isin(lc, codes)
    return m.reshape(H, 3, Wd, 3).sum(axis=(1, 3), dtype='uint8')
n_arv = conta((10, 95)); n_arb = conta((20,)); n_campo = conta((30,)); n_lav = conta((40,))
del lc
log('contagens prontas')

# ---------- Copernicus DEM GLO-30 ----------
DEM = [f'/vsicurl/https://copernicus-dem-30m.s3.amazonaws.com/Copernicus_DSM_COG_10_{la}_00_{lo}_00_DEM/Copernicus_DSM_COG_10_{la}_00_{lo}_00_DEM.tif'
       for la in ('S09', 'S10', 'S11') for lo in ('W036', 'W037', 'W038', 'W039')]
dem_ds = []
for u in DEM:
    try: dem_ds.append(rasterio.open(u))
    except Exception: pass
d0, dtr = merge(dem_ds, bounds=(W_ - .01, S_ - .01, E_ + .01, N_ + .01))
dem = np.zeros((H, Wd), 'float32')
reproject(d0[0].astype('float32'), dem, src_transform=dtr, src_crs='EPSG:4326', dst_transform=TR, dst_crs='EPSG:4326',
          resampling=Resampling.bilinear)
del d0
gy, gx = np.gradient(dem, DY, DX)
decl_pct = (np.hypot(gx, gy) * 100).astype('float32'); del gx, gy
log('MDE e declividade prontos', len(dem_ds), 'folhas')

# ---------- área candidata ----------
terra = MUN > 0
conv = (n_campo + n_lav) >= 5
varzea = (n_campo >= 5) & (dem <= 5)
CAND = conv & ~varzea & terra
caat = BIOMA == 2
nat = np.where(caat, n_arv + n_arb, n_arv) >= 5            # vegetação nativa (na Caatinga, arbustiva também)
FLOR = np.where(caat, n_arv + n_arb, n_arv)                 # 0..9, para desenhar a mata de fundo
log('candidata', int(CAND.sum() * HA_WK), 'ha | nativa', int((nat & terra).sum() * HA_WK), 'ha')

# ---------- água (BC100 IBGE 2022) ----------
BC = f'{DL}/bc100/bc100_al_2022-10-27.gpkg'
dren = gpd.read_file(BC, layer='hid_trecho_drenagem_l').to_crs(4326)
massa = gpd.read_file(BC, layer='hid_massa_dagua_a').to_crs(4326)
rio_largo = massa[(massa.tipomassadagua == 'Rio') & (massa.artificial != 'Sim')]
sfco = rio_largo[rio_largo.nome.fillna('').str.contains('São Francisco', case=False)]
rio_largo = rio_largo.drop(sfco.index)
lagoa = massa[(massa.tipomassadagua == 'Lago/Lagoa') & (massa.artificial != 'Sim')]
agua_aberta = massa[massa.tipomassadagua.isin(['Rio', 'Lago/Lagoa', 'Oceano', 'Represa/açude'])]
pts = []
for g in dren.geometry:
    for ln in getattr(g, 'geoms', [g]):
        c = list(ln.coords); pts += [c[0], c[-1]]
cont = pd.Series([(round(x, 6), round(y, 6)) for x, y in pts]).value_counts()
nasc = gpd.GeoDataFrame(geometry=[Point(p) for p, n in cont.items() if n == 1], crs=4326)
AEA = '+proj=aea +lat_1=-9.2 +lat_2=-10.2 +lat_0=-9.6 +lon_0=-36.6 +ellps=GRS80 +units=m +no_defs'
nasc = nasc[~nasc.intersects(agua_aberta.to_crs(AEA).buffer(100).to_crs(4326).union_all())]
log('nascentes (pontas de linha do BC100):', len(nasc))

d_dren = dist(rasterizar(dren.geometry, all_touched=True).astype(bool))
d_nasc = dist(rasterizar(nasc.geometry, all_touched=True).astype(bool))
APP = (d_dren <= 30) | (d_nasc <= 50) | (decl_pct > 100)          # 45° = 100 %
for gdf, larg in ((rio_largo, 100), (lagoa, 100), (sfco, 500)):
    m = rasterizar(gdf.geometry).astype(bool)
    if m.any(): APP |= (dist(m) <= larg) & ~m
AGUA = np.maximum(np.clip(1 - d_dren / 300, 0, 1) * .6, np.clip(1 - d_nasc / 300, 0, 1) * .6)
AGUA[APP] = 1
del d_dren, d_nasc
log('APP na área candidata', int((APP & CAND).sum() * HA_WK), 'ha')

# ---------- biodiversidade ----------
lab, n = ndi.label(nat & terra, structure=np.ones((3, 3)))
tam = ndi.sum(np.ones_like(lab, dtype='float32'), lab, index=np.arange(1, n + 1)) * HA_WK if n else np.array([])
ok1 = np.zeros(n + 1, bool); ok1[1:] = tam >= 1
prox = np.clip(1 - dist(ok1[lab]) / 500, 0, 1)
ok10 = np.zeros(n + 1, bool); ok10[1:] = tam >= 10
L = np.where(ok10[lab], lab, 0).astype('int32'); del lab
E = expand_labels(L, distance=round(300 / ((DX + DY) / 2)))
BIG = np.int32(2 ** 31 - 1)
mx = ndi.maximum_filter(E, 3); mn = ndi.minimum_filter(np.where(E > 0, E, BIG), 3)
fronteira = (E > 0) & (mn != BIG) & (mx != mn)
PONTE = ndi.binary_dilation(fronteira, iterations=4) & (E > 0) & (L == 0)
del E, mx, mn, fronteira, L
log('fragmentos', n, '| >=10 ha', int(ok10.sum()), '| ponte na candidata', int((PONTE & CAND).sum() * HA_WK), 'ha')

imp_val = {'Extremamente Alta': 1.0, 'Muito Alta': .75, 'Alta': .5}
ap = []
for fn, colimp in (('ma/MataAtlantica_2a_atualizacao.shp', 'ImportBio_'), ('caa/Caatinga_2a_atualizacao.shp', 'Import_bio')):
    g = gpd.read_file(f'{DL}/{fn}', bbox=BBOX).to_crs(4326)
    g['v'] = g[colimp].map(imp_val).fillna(0)
    ap.append(g[g.v > 0][['v', 'geometry']])
ap = pd.concat(ap).sort_values('v')
MMA = rasterizar(ap.geometry, (ap.v * 100).astype(int).tolist()).astype('float32') / 100
BIO = .45 * prox + .30 * PONTE + .25 * MMA
del prox
log('áreas prioritárias MMA em AL:', len(ap))

# ---------- solo ----------
SOLO = np.clip((decl_pct - 3) / (45 - 3), 0, 1)

# ---------- social ----------
base = json.load(open(f'{DL}/base.json'))
com = [r for r in base['rows'] if r[1] == 'AL']
pc = gpd.GeoDataFrame(geometry=[Point(r[9], r[10]) for r in com], crs=4326)
SOC = np.clip(1 - dist(rasterizar(pc.geometry, all_touched=True).astype(bool)) / 5000, 0, 1)
log('comunidades AL:', len(com))

# ---------- agrega para a saída (4x4) ----------
def blocos(a, how='mean'):
    a = a.reshape(HO, 4, WO, 4)
    return a.sum(axis=(1, 3)) if how == 'sum' else a.max(axis=(1, 3))
cand_n = blocos(CAND.astype('uint8'), 'sum')                       # 0..16
def media_cand(x):
    s = blocos(np.where(CAND, x, 0).astype('float32'), 'sum')
    return np.where(cand_n > 0, s / np.maximum(cand_n, 1), 0)
def q(x):
    # 0..1 -> 0..255 em degraus de 8 (32 níveis): basta para pesos e mapa e deixa o arquivo ~40 % menor
    v = np.clip(np.floor(x * 255 / 8) * 8 + 4, 0, 255)
    return np.where(x > 0, v, 0).astype('uint8')
A = np.dstack([q(media_cand(AGUA)), q(media_cand(BIO)), q(media_cand(SOLO))])
B = np.dstack([q(media_cand(SOC)), (cand_n * 15).astype('uint8'), q(blocos(FLOR.astype('float32'), 'sum') / 144)])
app_n = blocos((APP & CAND).astype('uint8'), 'sum')
C = np.dstack([blocos(MUN), blocos(BIOMA), (app_n * 15).astype('uint8')])
for nome, arr in (('criterios_a', A), ('criterios_b', B), ('municipio_bioma', C)):
    Image.fromarray(arr, 'RGB').save(f'{OUT}/{nome}.webp', 'WEBP', lossless=True, quality=100, method=6)
log('imagens salvas (WebP sem perda)', [f'{x}: {os.path.getsize(f"{OUT}/{x}.webp") // 1024} KB' for x in ('criterios_a', 'criterios_b', 'municipio_bioma')])

# ---------- resumo ----------
tot = lambda m: round(float(m.sum() * HA_WK))
res = {
    'gerado': time.strftime('%Y-%m-%d'),
    'grade': {'oeste': W_, 'sul': S_, 'leste': E_, 'norte': N_, 'largura': WO, 'altura': HO,
              'ha_pixel_trabalho': round(HA_WK, 5), 'pixels_trabalho_por_saida': 16},
    'codificacao': {
        'criterios_a.webp': 'R = água, G = biodiversidade, B = solo (0 a 255 = 0 a 1; média dos pixels candidatos do bloco)',
        'criterios_b.webp': 'R = social, G = pixels candidatos × 15 (0 a 16), B = vegetação nativa no bloco (0 a 255)',
        'municipio_bioma.webp': 'R = índice do município (lista abaixo), G = bioma (1 Mata Atlântica, 2 Caatinga), B = candidatos em APP × 15'},
    'municipios': [{'i': int(r.idx), 'cod': int(r.code), 'nome': r.nome,
                    'bioma': int(np.bincount(BIOMA[MUN == r.idx], minlength=3)[1:].argmax() + 1),
                    'cand_ha': tot(CAND & (MUN == r.idx)), 'app_ha': tot(CAND & APP & (MUN == r.idx))} for r in mun.itertuples()],
    'totais': {'terra_ha': tot(terra), 'candidata_ha': tot(CAND), 'candidata_app_ha': tot(CAND & APP),
               'candidata_ma_ha': tot(CAND & (BIOMA == 1)), 'candidata_caatinga_ha': tot(CAND & (BIOMA == 2)),
               'nativa_ha': tot(nat & terra), 'ponte_ha': tot(PONTE & CAND)},
    'fontes': ['ESA WorldCover 2021 v200 (10 m)', 'Copernicus DEM GLO-30', 'IBGE BC100 Alagoas 2022 (hidrografia)',
               'IBGE Biomas 1:250.000 (2019)', 'IBGE malha municipal (API v3)',
               'MMA Áreas Prioritárias para a Biodiversidade, 2ª atualização (2018)',
               'Incra, Fundação Palmares e Funai (comunidades do mapa de editais da GEO HORUS, base de 28/11/2026)'],
}
json.dump(res, open(f'{OUT}/resumo.json', 'w'), ensure_ascii=False, indent=1)
log('totais', res['totais'])
