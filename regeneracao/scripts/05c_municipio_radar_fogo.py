# 05c — Sentinel-1 RTC (VH, mediana semestral, grade de ~19 m = metade da resolução) e fogo MODIS MCD64A1 no município
# Saída: s1vh.npy (semestres x altura/2 x largura/2, (dB+30)*8, 255 = sem dado), fogo_anos.json (anos com queimada por tile z14)
# Uso: python -I 05c_municipio_radar_fogo.py <pasta>
import sys, os, json, numpy as np, rasterio, concurrent.futures as cf
from rasterio.vrt import WarpedVRT
from rasterio.enums import Resampling
from rasterio.transform import from_bounds
import planetary_computer as pc
from pystac_client import Client
W = sys.argv[1]
os.environ.update(GDAL_DISABLE_READDIR_ON_OPEN='EMPTY_DIR', GDAL_HTTP_MULTIRANGE='YES', GDAL_HTTP_MERGE_CONSECUTIVE_RANGES='YES', CURL_CA_BUNDLE='/root/.ccr/ca-bundle.crt', GDAL_HTTP_MAX_RETRY='5', GDAL_HTTP_RETRY_DELAY='3')
G = json.load(open(f'{W}/grade.json')); Wd, H = G['largura'] // 2, G['altura'] // 2
TR = from_bounds(*G['b3857'], Wd, H); BB = G['b4326']
cat = Client.open('https://planetarycomputer.microsoft.com/api/stac/v1', modifier=pc.sign_inplace)
def rd(href, res, tr=TR, w=Wd, h=H):
    with rasterio.open(href) as src, WarpedVRT(src, crs='EPSG:3857', transform=tr, width=w, height=h, resampling=res) as v: return v.read(1)
def semestre(d):
    a, m = int(d[:4]), int(d[5:7])
    if 3 <= m <= 8: return f'{a}-chuva'
    return f'{a}-seca' if m >= 9 else f'{a-1}-seca'
per = [f'{a}-{s}' for a in range(2017, 2027) for s in ('chuva', 'seca')]
its = list(cat.search(collections=['sentinel-1-rtc'], bbox=BB, datetime='2017-03-01/2026-12-05').items())
print('S1 itens', len(its), flush=True)
def job(i):
    for t in range(3):
        try:
            vh = rd(pc.sign(i.assets['vh'].href), Resampling.average).astype('f4'); vh[vh <= 0] = np.nan
            return semestre(i.properties['datetime'][:10]), (np.clip(np.round((10 * np.log10(vh) + 30) * 8), 0, 254)).astype('f4')
        except Exception as e: print('erro', i.id, str(e)[:100], flush=True)
    return None, None
acc = {}
with cf.ThreadPoolExecutor(3) as ex:
    for k, (s, q) in enumerate(ex.map(job, its)):
        if s in per and q is not None and np.isfinite(q).mean() > 0.2: acc.setdefault(s, []).append(q.astype(np.float16))
        if k % 50 == 0: print(k, flush=True)
cube = np.full((len(per), H, Wd), 255, np.uint8); ncen = []
for j, p in enumerate(per):
    L = acc.pop(p, []); ncen.append(len(L))
    if L:
        S = np.stack(L).astype('f4'); med = np.nanmedian(S, 0); del S
        cube[j][np.isfinite(med)] = np.round(med[np.isfinite(med)]).astype(np.uint8)
np.save(f'{W}/s1vh.npy', cube)
print('cenas S1', ncen, flush=True)
# fogo MODIS: anos com área queimada por tile z14
mits = list(cat.search(collections=['modis-64A1-061'], bbox=BB, datetime='2017-01-01/2026-12-05').items())
x0, y0 = G['x0'], G['y0']; Wf, Hf = G['largura'], G['altura']; TRf = from_bounds(*G['b3857'], G['nx'] * 32, G['ny'] * 32)
fogo = {}
def mjob(i):
    try: return (i.properties.get('start_datetime') or i.properties['datetime'])[:4], rd(pc.sign(i.assets['Burn_Date'].href), Resampling.nearest, TRf, G['nx'] * 32, G['ny'] * 32)
    except Exception as e: print('erro', i.id, str(e)[:100], flush=True); return None, None
with cf.ThreadPoolExecutor(4) as ex:
    for a, bd in ex.map(mjob, mits):
        if a is None: continue
        for (x, y) in G['tiles']:
            sub = bd[(y - y0) * 32:(y - y0 + 1) * 32, (x - x0) * 32:(x - x0 + 1) * 32]
            if (sub > 0).any(): fogo.setdefault(f'{x}_{y}', set()).add(int(a))
json.dump(dict(s1=dict(periodos=per, cenas=ncen), fogo={k: sorted(v) for k, v in fogo.items()}, modis_itens=len(mits)), open(f'{W}/radar_fogo.json', 'w'))
print('ok fogo tiles', len(fogo))
