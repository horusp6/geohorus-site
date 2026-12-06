# 05g — índices de vegetação extras no semestre seco de cada ano (mediana; set–fev, ano de setembro), grade de ~19 m
# SAVI (L = 0,5; Huete 1988), NDMI (umidade, NIR/SWIR1), NDRE (borda do vermelho, B8A/B5), BSI (solo exposto)
# Saída: indices_seco.npy (4 índices x 10 anos x H/2 x W/2; valor = (índice + 1) * 127, 255 = sem dado) e indices.json
# Uso: python -I 05g_municipio_indices_seco.py <pasta>
import sys, os, json, numpy as np, rasterio, concurrent.futures as cf, time, warnings
warnings.filterwarnings('ignore')
from rasterio.vrt import WarpedVRT
from rasterio.enums import Resampling
from rasterio.transform import from_bounds
os.environ.update(GDAL_DISABLE_READDIR_ON_OPEN='EMPTY_DIR', CPL_VSIL_CURL_ALLOWED_EXTENSIONS='.tif', GDAL_HTTP_MULTIRANGE='YES', GDAL_HTTP_MERGE_CONSECUTIVE_RANGES='YES', AWS_NO_SIGN_REQUEST='YES', GDAL_HTTP_MAX_RETRY='5', GDAL_HTTP_RETRY_DELAY='3', CURL_CA_BUNDLE='/root/.ccr/ca-bundle.crt', GDAL_CACHEMAX='256')
W = sys.argv[1]; G = json.load(open(f'{W}/grade.json')); Wd, H = G['largura'] // 2, G['altura'] // 2
tr = from_bounds(*G['b3857'], Wd, H)
its = json.load(open(f'{W}/itens.json'))
best = {}
for i in its:
    p = i['properties']; d = p['datetime'][:10]; k = (p.get('earthsearch:boa_offset_applied', False), p.get('s2:processing_baseline', ''), i['id'])
    if d not in best or k > best[d][0]: best[d] = (k, i)
def ano_seco(d):
    a, m = int(d[:4]), int(d[5:7])
    return None if 3 <= m <= 8 else (a if m >= 9 else a - 1)
datas = [d for d in sorted(best) if ano_seco(d) is not None and 2017 <= ano_seco(d) <= 2026]
items = [best[d][1] for d in datas]; anos = list(range(2017, 2027))
print('datas secas', len(datas), flush=True)
IDX = ['savi', 'ndmi', 'ndre', 'bsi']
C = np.lib.format.open_memmap(f'{W}/ind_datas.npy', 'w+', np.uint8, (len(IDX), len(datas), H, Wd))
def rd(href, res, dt='f4'):
    with rasterio.open(href) as src, WarpedVRT(src, crs='EPSG:3857', transform=tr, width=Wd, height=H, resampling=res) as v: return v.read(1).astype(dt)
def q(v, ok):
    o = np.full(v.shape, 255, np.uint8); m = ok & np.isfinite(v); o[m] = np.clip(np.round((np.clip(v[m], -1, 1) + 1) * 127), 0, 254); return o
def job(k):
    i = items[k]; p = i['properties']; a = i['assets']
    for t in range(3):
        try:
            ok = np.isin(rd(a['scl']['href'], Resampling.nearest, 'u1'), [4, 5, 6, 7])
            if ok.mean() < 0.05: C[:, k] = 255; return k
            b = {x: rd(a[x]['href'], Resampling.average) for x in ('blue', 'red', 'rededge1', 'nir', 'nir08', 'swir16')}
            if not p.get('earthsearch:boa_offset_applied', False) and p.get('s2:processing_baseline', '00') >= '04.00': b = {x: v - 1000 for x, v in b.items()}
            b = {x: v / 10000 for x, v in b.items()}
            ok &= (b['red'] > 0) & (b['nir'] > 0) & (b['swir16'] > 0) & (b['blue'] > 0) & (b['rededge1'] > 0)
            B2, B4, B5, B8, B8A, B11 = (b[x] for x in ('blue', 'red', 'rededge1', 'nir', 'nir08', 'swir16'))
            C[0, k] = q(1.5 * (B8 - B4) / (B8 + B4 + 0.5), ok)
            C[1, k] = q((B8A - B11) / (B8A + B11), ok)
            C[2, k] = q((B8A - B5) / (B8A + B5), ok)
            C[3, k] = q(((B11 + B4) - (B8 + B2)) / ((B11 + B4) + (B8 + B2)), ok)
            return k
        except Exception as e:
            print('erro', i['id'], str(e)[:100], flush=True); time.sleep(5)
    C[:, k] = 255; return k
t0 = time.time()
with cf.ThreadPoolExecutor(4) as ex:
    for n, k in enumerate(ex.map(job, range(len(items)))):
        if n % 25 == 0: print(n, datas[k], round(time.time() - t0), 's', flush=True)
C.flush()
O = np.lib.format.open_memmap(f'{W}/indices_seco.npy', 'w+', np.uint8, (len(IDX), len(anos), H, Wd))
for j, y in enumerate(anos):
    ks = [k for k, d in enumerate(datas) if ano_seco(d) == y]
    for ii in range(len(IDX)):
        for r0 in range(0, H, 256):
            a = C[ii, ks, r0:r0 + 256].astype('f4'); a[a == 255] = np.nan
            n = np.sum(np.isfinite(a), 0); m = np.nanmedian(a, 0); o = np.full(m.shape, 255, np.uint8); v = (n >= 2) & np.isfinite(m); o[v] = np.round(m[v]); O[ii, j, r0:r0 + 256] = o
    print('ano', y, len(ks), flush=True)
O.flush()
json.dump(dict(indices=IDX, anos=anos, escala='(v+1)*127', semdado=255, cenas=[sum(1 for d in datas if ano_seco(d) == y) for y in anos]), open(f'{W}/indices.json', 'w'))
print('ok', round(time.time() - t0), 's')
