# 02_radar_e_fogo.py — Sentinel-1 (radar, atravessa nuvem) e cicatrizes de fogo MODIS na grade demo
# Sentinel-1 RTC (Planetary Computer): mediana semestral do VH em dB, mesmos semestres da série NDVI
# MODIS MCD64A1 v6.1 (área queimada, 500 m): ano de cada queimada detectada 2017–2026
# Saída: s1vh.bin (semestres x 512 x 512, uint8 = (dB+30)*8, 255 = sem dado) e fogo.bin (2 camadas: nº de anos com fogo, último ano-2000)
# Uso: python -I 02_radar_e_fogo.py <pasta_trabalho>
import sys, os, json, numpy as np, rasterio, concurrent.futures as cf
from rasterio.vrt import WarpedVRT
from rasterio.enums import Resampling
from rasterio.transform import from_bounds
import planetary_computer as pc
from pystac_client import Client

W = sys.argv[1]
os.environ.update(GDAL_DISABLE_READDIR_ON_OPEN='EMPTY_DIR', GDAL_HTTP_MULTIRANGE='YES',
                  GDAL_HTTP_MERGE_CONSECUTIVE_RANGES='YES', CURL_CA_BUNDLE='/root/.ccr/ca-bundle.crt',
                  GDAL_HTTP_MAX_RETRY='5', GDAL_HTTP_RETRY_DELAY='3')
J = json.load(open(f'{W}/ndvi.json')); N = 512
TR = from_bounds(*J['b3857'], N, N); BB = J['b4326']
cat = Client.open('https://planetarycomputer.microsoft.com/api/stac/v1', modifier=pc.sign_inplace)

def rd(href, res):
    with rasterio.open(href) as src, WarpedVRT(src, crs='EPSG:3857', transform=TR, width=N, height=N, resampling=res) as v:
        return v.read(1)

def semestre(d):  # 'AAAA-MM-DD' -> rótulo do semestre igual ao ndvi.json
    a, m = int(d[:4]), int(d[5:7])
    if 3 <= m <= 8: return f'{a}-chuva'
    return f'{a}-seca' if m >= 9 else f'{a-1}-seca'

# ---- Sentinel-1 RTC
its = list(cat.search(collections=['sentinel-1-rtc'], bbox=BB, datetime='2017-01-01/2026-12-02').items())
print('S1 itens', len(its), flush=True)
def job(i):
    try:
        vh = rd(i.assets['vh'].href, Resampling.average).astype('f4')
        vh[vh <= 0] = np.nan
        return semestre(i.properties['datetime'][:10]), 10 * np.log10(vh)
    except Exception as e:
        print('erro', i.id, str(e)[:120], flush=True); return None, None
acc = {}
with cf.ThreadPoolExecutor(10) as ex:
    for k, (s, db) in enumerate(ex.map(job, its)):
        if s is not None and np.isfinite(db).mean() > 0.5: acc.setdefault(s, []).append(db.astype('f4'))
        if k % 50 == 0: print(k, flush=True)
per = J['periodos']; cube = np.full((len(per), N, N), 255, np.uint8); ncen = []
for p_i, p in enumerate(per):
    L = acc.get(p, []); ncen.append(len(L))
    if L:
        med = np.nanmedian(np.stack(L), 0)
        q = np.clip(np.round((med + 30) * 8), 0, 254); q[~np.isfinite(med)] = 255
        cube[p_i] = q.astype(np.uint8)
cube.tofile(f'{W}/s1vh.bin')
print('cenas S1 por semestre', ncen)

# ---- MODIS MCD64A1 (área queimada mensal)
mits = list(cat.search(collections=['modis-64A1-061'], bbox=BB, datetime='2017-01-01/2026-12-02').items())
print('MODIS itens', len(mits), flush=True)
nanos = np.zeros((N, N), np.uint8); ultimo = np.zeros((N, N), np.uint8); anos = {}
def mjob(i):
    try: return i.properties['datetime'][:4] if i.properties.get('datetime') else i.properties['start_datetime'][:4], rd(i.assets['Burn_Date'].href, Resampling.nearest)
    except Exception as e: print('erro', i.id, str(e)[:120], flush=True); return None, None
with cf.ThreadPoolExecutor(10) as ex:
    for a, bd in ex.map(mjob, mits):
        if a is None: continue
        q = bd > 0
        if q.any(): anos.setdefault(int(a), np.zeros((N, N), bool)); anos[int(a)] |= q
for a, q in sorted(anos.items()):
    nanos += q.astype(np.uint8); ultimo[q] = a - 2000
    print('fogo', a, q.sum())
np.stack([nanos, ultimo]).tofile(f'{W}/fogo.bin')
json.dump(dict(s1=dict(periodos=per, cenas=ncen, escala='(dB+30)*8', semdado=255,
                       fonte='Sentinel-1 RTC (Copernicus/ESA; correção de terreno Catalyst/Microsoft Planetary Computer), VH, mediana semestral'),
               fogo=dict(camadas=['anos_com_fogo', 'ultimo_ano_menos_2000'], anos=sorted(anos),
                         fonte='MODIS MCD64A1 v6.1 (NASA/USGS), área queimada mensal, 500 m')),
          open(f'{W}/radar_fogo.json', 'w'), ensure_ascii=False, indent=1)
print('ok')
