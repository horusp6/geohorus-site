# 00_evi_anual.py — EVI médio anual (Sentinel-2 L2A, Earth Search) na grade da janela, para o critério ΔEVI
# no padrão do Monitor da Recuperação do MapBiomas (ΔEVI = EVI do ano atual − EVI do ano de início; ±0,1).
# EVI = 2,5 (NIR − R) / (NIR + 6R − 7,5B + 1), refletância de superfície; máscara SCL (vegetação, solo, água, não classificado).
# Usa janela.json e itens.json da pasta (gerados por 00_ndvi_01_buscar_cenas.py). Saída: evi_anual.bin (anos x 512 x 512,
# uint8 = EVI*250, 255 = sem dado) e evi_anual.json.  Uso: python -I 00_evi_anual.py <pasta>
import sys, os, json, numpy as np, rasterio, concurrent.futures as cf
from rasterio.vrt import WarpedVRT
from rasterio.enums import Resampling
from rasterio.transform import from_bounds
os.environ.update(GDAL_DISABLE_READDIR_ON_OPEN='EMPTY_DIR', CPL_VSIL_CURL_ALLOWED_EXTENSIONS='.tif', GDAL_HTTP_MULTIRANGE='YES', GDAL_HTTP_MERGE_CONSECUTIVE_RANGES='YES', AWS_NO_SIGN_REQUEST='YES', GDAL_HTTP_MAX_RETRY='4', GDAL_HTTP_RETRY_DELAY='2', CURL_CA_BUNDLE='/root/.ccr/ca-bundle.crt')
W = sys.argv[1]; J = json.load(open(f'{W}/janela.json')); N = 512
tr = from_bounds(*J['b3857'], N, N)
its = json.load(open(f'{W}/itens.json'))
best = {}
for i in its:
    d = i['properties']['datetime'][:10]; k = (i['properties'].get('earthsearch:boa_offset_applied', False), i['properties'].get('s2:processing_baseline', ''), i['id'])
    if d not in best or k > best[d][0]: best[d] = (k, i)
items = [v[1] for v in sorted(best.values(), key=lambda v: v[1]['properties']['datetime']) if v[1]['properties']['datetime'][:4] >= '2017']
def rd(href, res):
    with rasterio.open(href) as src, WarpedVRT(src, crs='EPSG:3857', transform=tr, width=N, height=N, resampling=res) as v: return v.read(1)
def job(i):
    p = i['properties']; a = i['assets']
    try:
        scl = rd(a['scl']['href'], Resampling.nearest); ok = np.isin(scl, [4, 5, 6, 7])
        if ok.mean() < 0.15: return None, None
        b = [rd(a[k]['href'], Resampling.bilinear).astype('f4') for k in ('blue', 'red', 'nir')]
        if not p.get('earthsearch:boa_offset_applied', False) and p.get('s2:processing_baseline', '00') >= '04.00': b = [x - 1000 for x in b]
        B, R, Nn = [x / 10000 for x in b]
        evi = 2.5 * (Nn - R) / (Nn + 6 * R - 7.5 * B + 1)
        evi[~ok | (R <= 0) | (Nn <= 0) | (B <= 0) | ~np.isfinite(evi)] = np.nan
        return int(p['datetime'][:4]), np.clip(evi, -0.2, 1).astype('f4')
    except Exception as e:
        print('erro', i['id'], str(e)[:100], flush=True); return None, None
soma, cont = {}, {}
with cf.ThreadPoolExecutor(12) as ex:
    for k, (a, e) in enumerate(ex.map(job, items)):
        if a is None: continue
        if a not in soma: soma[a] = np.zeros((N, N), 'f8'); cont[a] = np.zeros((N, N), 'i4')
        f = np.isfinite(e); soma[a][f] += e[f]; cont[a][f] += 1
        if k % 50 == 0: print(k, flush=True)
anos = sorted(soma)
q = np.full((len(anos), N, N), 255, np.uint8)
for j, a in enumerate(anos):
    m = soma[a] / np.maximum(cont[a], 1); v = cont[a] >= 3
    q[j][v] = np.clip(np.round(np.maximum(m[v], 0) * 250), 0, 250).astype(np.uint8)
q.tofile(f'{W}/evi_anual.bin')
json.dump(dict(anos=anos, escala=250, semdado=255, minimo_cenas=3,
               fonte='Sentinel-2 L2A (Copernicus/ESA) via Earth Search; EVI médio de cada ano civil com máscara SCL'), open(f'{W}/evi_anual.json', 'w'), ensure_ascii=False)
print('ok', anos)
