# 05b — NDVI e EVI de cada data Sentinel-2 L2A na grade do município (EPSG:3857, 256 px por tile z14, ~9,4 m)
# Máscara SCL (vegetação, solo, água, não classificado); correção do offset de -1000 a partir da baseline 04.00.
# Saída: ndvi_datas.u8 e evi_datas.u8 (datas x altura x largura; NDVI*200 e EVI*250, 255 = sem dado) + datas.json
# Uso: python -I 05b_municipio_s2_por_data.py <pasta>
import sys, os, json, numpy as np, rasterio, concurrent.futures as cf, time
from rasterio.vrt import WarpedVRT
from rasterio.enums import Resampling
from rasterio.transform import from_bounds
os.environ.update(GDAL_DISABLE_READDIR_ON_OPEN='EMPTY_DIR', CPL_VSIL_CURL_ALLOWED_EXTENSIONS='.tif', GDAL_HTTP_MULTIRANGE='YES', GDAL_HTTP_MERGE_CONSECUTIVE_RANGES='YES', AWS_NO_SIGN_REQUEST='YES', GDAL_HTTP_MAX_RETRY='5', GDAL_HTTP_RETRY_DELAY='3', CURL_CA_BUNDLE='/root/.ccr/ca-bundle.crt', GDAL_CACHEMAX='256')
W = sys.argv[1]; G = json.load(open(f'{W}/grade.json')); Wd, H = G['largura'], G['altura']
tr = from_bounds(*G['b3857'], Wd, H)
its = json.load(open(f'{W}/itens.json'))
best = {}
for i in its:
    p = i['properties']; d = p['datetime'][:10]; k = (p.get('earthsearch:boa_offset_applied', False), p.get('s2:processing_baseline', ''), i['id'])
    if d not in best or k > best[d][0]: best[d] = (k, i)
datas = sorted(best); items = [best[d][1] for d in datas]
print('datas', len(datas), flush=True)
json.dump(datas, open(f'{W}/datas.json', 'w'))
ND = np.lib.format.open_memmap(f'{W}/ndvi_datas.npy', 'w+', np.uint8, (len(datas), H, Wd))
EV = np.lib.format.open_memmap(f'{W}/evi_datas.npy', 'w+', np.uint8, (len(datas), H, Wd))
def rd(href, res, dt='f4'):
    with rasterio.open(href) as src, WarpedVRT(src, crs='EPSG:3857', transform=tr, width=Wd, height=H, resampling=res) as v: return v.read(1).astype(dt)
def job(k):
    i = items[k]; p = i['properties']; a = i['assets']
    for tent in range(3):
        try:
            scl = rd(a['scl']['href'], Resampling.nearest, 'u1'); ok = np.isin(scl, [4, 5, 6, 7]); del scl
            if ok.mean() < 0.05: ND[k] = 255; EV[k] = 255; return k, 0.0
            b = [rd(a[x]['href'], Resampling.bilinear) for x in ('blue', 'red', 'nir')]
            if not p.get('earthsearch:boa_offset_applied', False) and p.get('s2:processing_baseline', '00') >= '04.00': b = [x - 1000 for x in b]
            B, R, N = [x / 10000 for x in b]; del b
            ok &= (R > 0) & (N > 0) & (B > 0)
            nd = (N - R) / np.maximum(N + R, 1e-4)
            ev = 2.5 * (N - R) / (N + 6 * R - 7.5 * B + 1)
            q = np.full((H, Wd), 255, np.uint8); m = ok & np.isfinite(nd); q[m] = np.clip(np.round(nd[m] * 200), 0, 200); ND[k] = q
            q = np.full((H, Wd), 255, np.uint8); m = ok & np.isfinite(ev); q[m] = np.clip(np.round(np.clip(ev[m], 0, 1) * 250), 0, 250); EV[k] = q
            return k, float(ok.mean())
        except Exception as e:
            print('erro', i['id'], str(e)[:120], flush=True); time.sleep(5)
    ND[k] = 255; EV[k] = 255; return k, -1.0
t0 = time.time(); cob = {}
with cf.ThreadPoolExecutor(4) as ex:
    for n, (k, c) in enumerate(ex.map(job, range(len(items)))):
        cob[datas[k]] = c
        if n % 20 == 0: print(n, datas[k], round(c, 2), round(time.time() - t0), 's', flush=True)
ND.flush(); EV.flush()
json.dump(cob, open(f'{W}/cobertura_datas.json', 'w'))
print('ok', len(datas), round(time.time() - t0), 's')
