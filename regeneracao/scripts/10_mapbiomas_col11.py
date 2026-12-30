# 10 · MapBiomas Coleção 11 (30 m) nos tiles do município-base. Sai um arquivo _m por tile e o bloco "mapbiomas" do indice.json.
# Uso: python -I scripts/10_mapbiomas_col11.py <pasta com os tif de Alagoas> dados/municipio
# Entrada: mapas oficiais recortados (cobertura 1985, 2008, 2017–2025; vegetação secundária 2017–2025), códigos originais, sem reclassificar.
# Vizinho mais próximo: a grade é de 9,4 m, mas o dado continua sendo de 30 m (cada pixel do MapBiomas se repete).
import sys, json, gzip
import numpy as np, rasterio
from rasterio.vrt import WarpedVRT
from rasterio.enums import Resampling
from rasterio.transform import from_bounds
E, D = sys.argv[1:3]; I = json.load(open(f'{D}/indice.json', encoding='utf-8')); t = I['partes']['b'][1]
R0 = 20037508.342789244; s = 2 * R0 / 2 ** I['z']; COB = [1985, 2008, *range(2017, 2026)]; SEC = list(range(2017, 2026))
F = [rasterio.open(f'{E}/mb11_cobertura_{a}_AL.tif') for a in COB] + [rasterio.open(f'{E}/mb11_vegsec_consolidada_{a}_AL.tif') for a in SEC]
tot = 0; cont = {}
for id_ in I['tiles']:
    x, y = map(int, id_.split('_')); b = (-R0 + x * s, R0 - (y + 1) * s, -R0 + (x + 1) * s, R0 - y * s); L = []
    for f in F:
        with WarpedVRT(f, crs='EPSG:3857', transform=from_bounds(*b, t, t), width=t, height=t, resampling=Resampling.nearest) as v: L.append(v.read(1))
    a = np.stack(L).astype(np.uint8); z = gzip.compress(a.tobytes(), 9, mtime=0); tot += len(z)
    for c, n in zip(*np.unique(a[len(COB) - 1], return_counts=True)): cont[int(c)] = cont.get(int(c), 0) + int(n)
    open(f'{D}/t/{id_}_m.bin.gz', 'wb').write(z)
I['partes']['m'] = [len(F), t]; I['mapbiomas'] = {'colecao': 11, 'cobertura': COB, 'secundaria': SEC, 'pixel_m': 30}
open(f'{D}/indice.json', 'w', encoding='utf-8').write(json.dumps(I, ensure_ascii=False))
print(len(I['tiles']), 'tiles', round(tot / 1e6, 2), 'MB; pixels por classe em 2025:', dict(sorted(cont.items())))
