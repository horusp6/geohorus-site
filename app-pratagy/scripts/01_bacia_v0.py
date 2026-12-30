# 01_bacia_e_dados.py — Projeto 1 do portfólio: prioridade de restauração de APP na bacia do Rio Pratagy (AL)
# O que faz:
#   1) pega a foz do Rio Prataji/Pratagy na base oficial IBGE BC100 (2022);
#   2) baixa só a janela necessária do MDE Copernicus GLO-30 e delimita a bacia pelo próprio MDE (pysheds);
#   3) recorta, na mesma grade de 10 m, o ESA WorldCover 2021 e o Hansen GFC v1.11 (cobertura 2000 e ano de perda).
# Uso: python 01_bacia_e_dados.py <pasta_de_trabalho>   (a pasta precisa ter dl/bc100/bc100_al_2022-10-27.gpkg)
# Nada é sobrescrito fora da pasta de trabalho; os COGs remotos são lidos por janela, nunca baixados inteiros.
import os, sys, json
import numpy as np, geopandas as gpd, rasterio
from rasterio.warp import reproject, Resampling, transform_bounds
from rasterio.transform import from_origin
from rasterio.windows import from_bounds
from rasterio import features
from shapely.geometry import Point, shape
if not hasattr(np, "in1d"): np.in1d = np.isin   # pysheds antigo + numpy 2
from pysheds.grid import Grid

W = sys.argv[1]
CRS = 'EPSG:31985'                                   # SIRGAS 2000 / UTM 25S (métrico, padrão em AL)
os.environ['GDAL_DISABLE_READDIR_ON_OPEN'] = 'EMPTY_DIR'
os.environ['GDAL_HTTP_MAX_RETRY'] = '6'; os.environ['GDAL_HTTP_RETRY_DELAY'] = '3'

# ---------- 1. Foz do rio na BC100 ----------
bc = gpd.read_file(f'{W}/dl/bc100/bc100_al_2022-10-27.gpkg', layer='hid_trecho_drenagem_l')
rio = bc[bc['nome'] == 'Rio Prataji'].to_crs(CRS)
# a foz é o vértice mais a leste (o rio corre para o mar, a leste)
pts = [Point(c) for g in rio.geometry for c in (g.geoms[0].coords if g.geom_type == 'MultiLineString' else g.coords)]
foz = max(pts, key=lambda p: p.x)
print('foz (UTM):', round(foz.x), round(foz.y))

# ---------- 2. Janela de trabalho (extensão do rio + 6 km) ----------
xmin, ymin, xmax, ymax = rio.total_bounds
B = 6000
xmin, ymin = np.floor((xmin - B) / 30) * 30, np.floor((ymin - B) / 30) * 30
xmax, ymax = np.ceil((xmax + B) / 30) * 30, np.ceil((ymax + B) / 30) * 30

def warp(url, res, resamp, dtype='float32', nodata_out=np.nan, bounds=None):
    """Lê só a janela necessária de um raster remoto e reprojeta para a grade local (res em metros)."""
    x0, y0, x1, y1 = bounds or (xmin, ymin, xmax, ymax)
    w, h = int(round((x1 - x0) / res)), int(round((y1 - y0) / res))
    tr = from_origin(x0, y1, res, res)
    out = np.full((h, w), nodata_out, dtype=dtype)
    with rasterio.open(url) as s:
        b = transform_bounds(CRS, s.crs, x0, y0, x1, y1, densify_pts=21)
        win = from_bounds(*b, transform=s.transform).round_offsets().round_lengths()
        win = win.intersection(rasterio.windows.Window(0, 0, s.width, s.height))
        arr = s.read(1, window=win)
        reproject(arr, out, src_transform=s.window_transform(win), src_crs=s.crs, src_nodata=s.nodata,
                  dst_transform=tr, dst_crs=CRS, dst_nodata=nodata_out, resampling=resamp)
    return out, tr

def salvar(nome, arr, tr, nodata=None):
    with rasterio.open(f'{W}/rasters/{nome}', 'w', driver='GTiff', height=arr.shape[0], width=arr.shape[1], count=1,
                       dtype=arr.dtype, crs=CRS, transform=tr, nodata=nodata, compress='deflate') as d:
        d.write(arr, 1)
    return f'{W}/rasters/{nome}'

# MDE Copernicus GLO-30 (é modelo de SUPERFÍCIE: inclui dossel e prédios — limitação declarada no README)
DEM = '/vsicurl/https://copernicus-dem-30m.s3.amazonaws.com/Copernicus_DSM_COG_10_S10_00_W036_00_DEM/Copernicus_DSM_COG_10_S10_00_W036_00_DEM.tif'
dem, tr30 = warp(DEM, 30, Resampling.bilinear)
dem[dem < 1.0] = np.nan   # mar e praia (< 1 m) ficam fora: senão toda a janela 'drena' para o oceano
p_dem = salvar('mde_janela_30m.tif', dem.astype('float32'), tr30, np.nan)
print('MDE janela', dem.shape, np.nanmin(dem), np.nanmax(dem))

# ---------- 3. Bacia pelo MDE (pysheds) ----------
# "queima" da hidrografia oficial (BC100) no MDE: baixa 10 m nas células por onde passa um rio do IBGE.
# Sem isso, no tabuleiro plano e urbano (o MDE é de superfície, com prédios) a água "escolhe" caminhos falsos
# e a bacia ganha pedaços que não drenam para o Pratagy. O MDE original continua salvo sem queima.
bc_all = gpd.read_file(f'{W}/dl/bc100/bc100_al_2022-10-27.gpkg', layer='hid_trecho_drenagem_l',
                       bbox=tuple(transform_bounds(CRS, 'EPSG:4674', xmin, ymin, xmax, ymax))).to_crs(CRS)
queima = features.rasterize(bc_all.geometry, out_shape=dem.shape, transform=tr30, all_touched=False).astype(bool)
dem_q = np.where(queima, dem - 10, dem).astype('float32')
p_q = salvar('mde_janela_30m_queimado.tif', dem_q, tr30, np.nan)
g = Grid.from_raster(p_q); d = g.read_raster(p_q)
d = g.fill_pits(d); d = g.fill_depressions(d); d = g.resolve_flats(d)     # condicionamento hidrológico
fdir = g.flowdir(d); acc = g.accumulation(fdir)
# encaixa a foz: entre as células do próprio Rio Prataji (BC100) a até 2 km da foz, pega a de maior acumulação
accA = np.array(acc)
cands = []
for g_ in rio.geometry:
    for p in (g_.geoms if g_.geom_type == 'MultiLineString' else [g_]):
        L = p.length
        for dd in np.arange(0, L, 15):
            q = p.interpolate(dd)
            if q.distance(foz) <= 2000:
                r_, c_ = rasterio.transform.rowcol(tr30, q.x, q.y)
                for a in range(-2, 3):          # tolerância de 2 células (escala 1:100.000)
                    for b in range(-2, 3):
                        if 0 <= r_+a < accA.shape[0] and 0 <= c_+b < accA.shape[1] and np.isfinite(dem[r_+a, c_+b]):
                            cands.append((accA[r_+a, c_+b], r_+a, c_+b))
_, rr, cc = max(cands)
xo, yo = rasterio.transform.xy(tr30, rr, cc)
cat = g.catchment(x=cc, y=rr, fdir=fdir, xytype='index')   # por índice: a versão por coordenada falhou nesta versão do pysheds
mask = np.array(cat).astype('uint8')
# Corte do "lóbulo" sul: no tabuleiro urbano plano (sem nenhum rio na BC100) o MDE de superfície liga ~35 km²
# à bacia por um gargalo estreito (~x 200 km). Corte manual e declarado: sai tudo a oeste de x = 200.500 m e ao sul
# de y = 8.946.000 m (UTM 25S); depois fica só o pedaço conectado à foz. Conferido contra a hidrografia do IBGE.
from scipy import ndimage as ndi
X_, Y_ = np.meshgrid(tr30.c + 30 * (np.arange(mask.shape[1]) + .5), tr30.f - 30 * (np.arange(mask.shape[0]) + .5))
mask2 = mask.astype(bool) & ~((X_ < 200500) & (Y_ < 8946000))
lab2, _ = ndi.label(mask2, structure=np.ones((3, 3)))
mask = (lab2 == lab2[rr, cc]).astype('uint8')
print('cortado do tabuleiro urbano: %.1f km2' % ((np.array(cat).sum() - mask.sum()) * 900 / 1e6))
area_km2 = mask.sum() * 900 / 1e6
print('bacia: %.1f km2 (acumulação na foz = %d células; foz modelada %.0f, %.0f)' % (area_km2, accA[rr, cc], xo, yo))
geoms = [shape(s) for s, v in features.shapes(mask, mask=mask == 1, transform=tr30)]
bacia = gpd.GeoDataFrame({'nome': ['Bacia do Rio Pratagy (MDE)'], 'area_km2': [round(area_km2, 1)]},
                         geometry=[gpd.GeoSeries(geoms).union_all()], crs=CRS)
bacia.to_file(f'{W}/saida/bacia_pratagy.gpkg', driver='GPKG')
salvar('fluxo_acumulado_30m.tif', np.array(acc).astype('float32'), tr30, None)
salvar('bacia_30m.tif', mask, tr30, 0)
np.save(f'{W}/rasters/fdir_30m.npy', np.array(fdir))

# ---------- 4. Camadas a 10 m na extensão da bacia + 300 m ----------
bx0, by0, bx1, by1 = bacia.buffer(300).total_bounds
bx0, by0 = np.floor(bx0 / 30) * 30, np.floor(by0 / 30) * 30
bx1, by1 = np.ceil(bx1 / 30) * 30, np.ceil(by1 / 30) * 30
BB = (bx0, by0, bx1, by1)
json.dump({'bounds10': BB, 'foz_utm': [xo, yo], 'area_km2': area_km2}, open(f'{W}/saida/grade.json', 'w'))
WC = '/vsicurl/https://esa-worldcover.s3.eu-central-1.amazonaws.com/v200/2021/map/ESA_WorldCover_10m_2021_v200_S12W036_Map.tif'
wc, tr10 = warp(WC, 10, Resampling.nearest, dtype='uint8', nodata_out=0, bounds=BB)
salvar('worldcover2021_10m.tif', wc, tr10, 0); print('WorldCover classes', dict(zip(*np.unique(wc, return_counts=True))))
HB = '/vsicurl/https://storage.googleapis.com/earthenginepartners-hansen/GFC-2023-v1.11/Hansen_GFC-2023-v1.11_{}_00N_040W.tif'   # bloco com canto superior esquerdo em 0°N 40°W (cobre 0–10°S)
tc, _ = warp(HB.format('treecover2000'), 10, Resampling.nearest, dtype='uint8', nodata_out=255, bounds=BB)
ly, _ = warp(HB.format('lossyear'), 10, Resampling.nearest, dtype='uint8', nodata_out=255, bounds=BB)
salvar('hansen_treecover2000_10m.tif', tc, tr10, 255); salvar('hansen_lossyear_10m.tif', ly, tr10, 255)
dem10, _ = warp(p_dem, 10, Resampling.bilinear, bounds=BB)
salvar('mde_10m.tif', dem10.astype('float32'), tr10, np.nan)
print('ok: grade 10 m', wc.shape)
