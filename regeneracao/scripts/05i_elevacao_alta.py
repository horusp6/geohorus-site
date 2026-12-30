# 05i · Completa a altitude acima de 510 m. A camada "elev" guarda altitude/2 em 8 bits e para em 255 (510 m);
# aqui sai um arquivo _h por tile da serra com o que passa disso, também em altitude/2, e a lista desses tiles no indice.json.
# Uso: python -I scripts/05i_elevacao_alta.py dados/municipio
# Fonte: Copernicus DEM GLO-30, mesma leitura bilinear do 05d.
import sys, json, gzip, math, os
import numpy as np, rasterio
from rasterio.vrt import WarpedVRT
from rasterio.enums import Resampling
from rasterio.transform import from_bounds
D = sys.argv[1]; I = json.load(open(f'{D}/indice.json', encoding='utf-8')); nl, t = I['partes']['b']; k = I['camadas'].index('elev')
os.environ.update(GDAL_DISABLE_READDIR_ON_OPEN='EMPTY_DIR')
R0 = 20037508.342789244; s = 2 * R0 / 2 ** I['z']; altos = []; erro = []
def lat(y): return math.degrees(2 * math.atan(math.exp(y / 6378137)) - math.pi / 2)
def dem(x, y):
    b = (-R0 + x * s, R0 - (y + 1) * s, -R0 + (x + 1) * s, R0 - y * s); la, lo = math.floor(lat((b[1] + b[3]) / 2)), math.floor((b[0] + b[2]) / 2 / 6378137 * 180 / math.pi)
    n = f"{'S' if la < 0 else 'N'}{abs(la):02d}_00_{'W' if lo < 0 else 'E'}{abs(lo):03d}_00"
    with rasterio.open(f'/vsicurl/https://copernicus-dem-30m.s3.amazonaws.com/Copernicus_DSM_COG_10_{n}_DEM/Copernicus_DSM_COG_10_{n}_DEM.tif') as f, WarpedVRT(f, crs='EPSG:3857', transform=from_bounds(*b, t, t), width=t, height=t, resampling=Resampling.bilinear) as v: return v.read(1).astype('f4')
for id_ in I['tiles']:
    e = np.frombuffer(gzip.open(f'{D}/t/{id_}_b.bin.gz').read(), np.uint8).reshape(nl, t, t)[k]
    if not (e == 255).any(): continue
    h = dem(*map(int, id_.split('_'))); m = e == 255; x = np.where(m, np.clip(np.rint(h / 2) - 255, 0, 255), 0).astype(np.uint8)
    if (~m).any(): erro.append(float(np.abs(h[~m] - e[~m] * 2.0).max()))   # confere: onde não satura, tem que bater com o que já existe
    if x.any():
        with open(f'{D}/t/{id_}_h.bin.gz', 'wb') as f: f.write(gzip.compress(x.tobytes(), 9, mtime=0))
        altos.append(id_)
    print(id_, f'{m.mean():.1%} acima de 510 m', 'máximo', round(float(h.max())), flush=True)
print('maior diferença onde não satura (m):', max(erro)); I['elev_alto'] = altos; I['partes']['h'] = [1, t]
open(f'{D}/indice.json', 'w', encoding='utf-8').write(json.dumps(I, ensure_ascii=False))
