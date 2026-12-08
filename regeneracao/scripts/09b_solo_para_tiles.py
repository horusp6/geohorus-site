# 09b — MapBiomas Solo (GeoTIFF do 09_GEE_mapbiomas_solo.js) nos tiles z14 do município-base.
# Gera {x}_{y}_o.bin.gz (6 camadas uint8 a 128 x 128, ~19 m, vizinho mais próximo; 255 = sem dado):
#   carbono t/ha 0–30 cm, argila %, areia %, silte % (média 0–30 cm), subgrupamento textural 0–30 cm, prof. até 50 % de pedras (cm)
# e acrescenta partes.o e o bloco "solo" ao indice.json. A grade sai do próprio indice.json (z, tiles).
# Uso: python -I 09b_solo_para_tiles.py <mapbiomas_solo_cN_carbonoAAAA_municipio_murici.tif> <pasta dados/municipio>
import sys, os, re, json, gzip, math, numpy as np, rasterio
from rasterio.vrt import WarpedVRT
from rasterio.enums import Resampling
from rasterio.transform import from_bounds

TIF, O = sys.argv[1], sys.argv[2]
IDX = json.load(open(f'{O}/indice.json'))
z = IDX['z']; T = [tuple(map(int, t.split('_'))) for t in IDX['tiles']]
x0, y0 = min(x for x, _ in T), min(y for _, y in T); nx, ny = max(x for x, _ in T) - x0 + 1, max(y for _, y in T) - y0 + 1
R = 6378137 * math.pi; tam = 2 * R / 2 ** z
b3857 = (-R + x0 * tam, R - (y0 + ny) * tam, -R + (x0 + nx) * tam, R - y0 * tam)
W, H = nx * 128, ny * 128
with rasterio.open(TIF) as src:
    assert src.count == 6, f'esperava 6 bandas, veio {src.count}'
    with WarpedVRT(src, crs='EPSG:3857', transform=from_bounds(*b3857, W, H), width=W, height=H, resampling=Resampling.nearest, nodata=255) as v:
        A = v.read().astype(np.uint8)
nome = os.path.basename(TIF)
m = re.search(r'_c(\d+)_carbono(\d{4})_', nome)
col, ano = (int(m.group(1)), int(m.group(2))) if m else (None, None)
tot = 0
for x, y in T:
    r0, c0 = (y - y0) * 128, (x - x0) * 128
    dado = gzip.compress(np.ascontiguousarray(A[:, r0:r0 + 128, c0:c0 + 128]).tobytes(), 9, mtime=0); tot += len(dado)
    open(f'{O}/t/{x}_{y}_o.bin.gz', 'wb').write(dado)
IDX['partes']['o'] = [6, 128]
IDX['solo'] = dict(colecao=col, ano_carbono=ano, camadas=['carbono', 'argila', 'areia', 'silte', 'textura', 'pedra'],
                   fonte=f'MapBiomas Solo, Coleção {col} (30 m, CC BY 4.0)')
if 'MapBiomas Solo' not in IDX.get('fontes', ''): IDX['fontes'] = IDX.get('fontes', '') + f', MapBiomas Solo Coleção {col}'
json.dump(IDX, open(f'{O}/indice.json', 'w'), ensure_ascii=False)
v = A[0][A[0] != 255]
print('tiles', len(T), 'kB', round(tot / 1e3), 'coleção', col, 'carbono', ano, 'mediana t/ha', np.median(v) if v.size else '-')
