# 05h — altura do dossel: GLAD/UMD Global Forest Canopy Height 2019 (Potapov et al., 2021; GEDI + Landsat, 30 m)
# Recorte do município na grade de ~19 m. Saída: altura.npy (H/2 x W/2, metros, 0 = sem dossel/não floresta, 255 = sem dado)
# Uso: python -I 05h_municipio_altura_dossel.py <pasta>
import sys, os, json, numpy as np, rasterio
from rasterio.vrt import WarpedVRT
from rasterio.enums import Resampling
from rasterio.transform import from_bounds
os.environ.update(CURL_CA_BUNDLE='/root/.ccr/ca-bundle.crt', GDAL_DISABLE_READDIR_ON_OPEN='EMPTY_DIR', GDAL_HTTP_MULTIRANGE='YES', GDAL_HTTP_MERGE_CONSECUTIVE_RANGES='YES', GDAL_HTTP_MAX_RETRY='5', GDAL_HTTP_RETRY_DELAY='3')
W = sys.argv[1]; G = json.load(open(f'{W}/grade.json')); Wd, H = G['largura'] // 2, G['altura'] // 2
tr = from_bounds(*G['b3857'], Wd, H)
with rasterio.open('/vsicurl/https://gladxfer.umd.edu/Potapov/Forest_height_2019/Forest_height_2019_SAM.tif') as src, WarpedVRT(src, crs='EPSG:3857', transform=tr, width=Wd, height=H, resampling=Resampling.nearest) as v:
    a = v.read(1)
a = np.where(a > 60, 0, a).astype(np.uint8)   # 101-103 = água/neve/sem dado no produto: vira 0
np.save(f'{W}/altura.npy', a)
print('ok', a.shape, np.percentile(a, [50, 90, 99]), (a > 5).mean())
