# 01_dados_v2.py: baixa as camadas de 10 m na janela da bacia (a bacia é a mesma da v0, delimitada pelo MDE)
# Uso: python 01_dados_v2.py <pasta>   precisa de saida/bacia_pratagy.gpkg, saida/grade.json e fbds/ (baixado de geo.fbds.org.br/AL)
import os, sys, json, numpy as np, rasterio
from rasterio.warp import reproject, Resampling, transform_bounds
from rasterio.transform import from_origin
from rasterio.windows import from_bounds, Window
os.environ['GDAL_DISABLE_READDIR_ON_OPEN'] = 'EMPTY_DIR'
W = sys.argv[1]; CRS = 'EPSG:31985'; BB = json.load(open(f'{W}/saida/grade.json'))['bounds10']
def warp(url, res, resamp, dtype, nod):
    x0, y0, x1, y1 = BB; w, h = round((x1 - x0) / res), round((y1 - y0) / res); tr = from_origin(x0, y1, res, res)
    out = np.full((h, w), nod, dtype)
    with rasterio.open(url) as s:
        b = transform_bounds(CRS, s.crs, x0 - 200, y0 - 200, x1 + 200, y1 + 200, densify_pts=21)
        win = from_bounds(*b, transform=s.transform).round_offsets().round_lengths().intersection(Window(0, 0, s.width, s.height))
        reproject(s.read(1, window=win), out, src_transform=s.window_transform(win), src_crs=s.crs, src_nodata=s.nodata,
                  dst_transform=tr, dst_crs=CRS, dst_nodata=nod, resampling=resamp)
    return out, tr
def salvar(n, a, tr, nod):
    with rasterio.open(f'{W}/rasters/{n}', 'w', driver='GTiff', height=a.shape[0], width=a.shape[1], count=1, dtype=a.dtype, crs=CRS, transform=tr, nodata=nod, compress='deflate') as d: d.write(a, 1)
DEM = '/vsicurl/https://copernicus-dem-30m.s3.amazonaws.com/Copernicus_DSM_COG_10_S10_00_W036_00_DEM/Copernicus_DSM_COG_10_S10_00_W036_00_DEM.tif'
WC = '/vsicurl/https://esa-worldcover.s3.eu-central-1.amazonaws.com/v200/2021/map/ESA_WorldCover_10m_2021_v200_S12W036_Map.tif'
HB = '/vsicurl/https://storage.googleapis.com/earthenginepartners-hansen/GFC-2023-v1.11/Hansen_GFC-2023-v1.11_lossyear_00N_040W.tif'
for n, u, res, rs, dt, nod in [('mde_janela_30m.tif', DEM, 30, Resampling.bilinear, 'float32', np.nan), ('mde_10m.tif', DEM, 10, Resampling.bilinear, 'float32', np.nan),
        ('worldcover2021_10m.tif', WC, 10, Resampling.nearest, 'uint8', 0), ('hansen_lossyear_10m.tif', HB, 10, Resampling.nearest, 'uint8', 255)]:
    a, tr = warp(u, res, rs, dt, nod); salvar(n, a, tr, nod); print(n, a.shape)
