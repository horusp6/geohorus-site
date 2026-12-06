# 05d — bases estáticas do município-base na mesma grade do 05b (EPSG:3857, 256 px por tile z14, ~9,4 m)
# Igual ao 01_bases_estaticas.py, mas para uma grade grande que pode cruzar a divisa de tiles das fontes:
# ESA WorldCover 2021 (3°), Hansen GFC v1.12 (10°), Copernicus DEM GLO-30 (1°); drenagem D8 (pysheds) com borda de 3 km;
# APP simplificada (art. 4º Lei 12.651/2012); mata de referência = árvore no WorldCover e NDVI do seco ≥ 0,70 em 2023–2025.
# Precisa de ndvi_sem.npy e series.json (05e). Saída: base.npy (9 x H x W) + base_meta.json
# Uso: python -I 05d_municipio_bases.py <pasta>
import sys, os, json, math, numpy as np, rasterio
from rasterio.vrt import WarpedVRT
from rasterio.enums import Resampling
from rasterio.transform import from_bounds
from scipy import ndimage
if not hasattr(np, 'in1d'): np.in1d = np.isin
W = sys.argv[1]
os.environ.update(GDAL_DISABLE_READDIR_ON_OPEN='EMPTY_DIR', GDAL_HTTP_MULTIRANGE='YES', GDAL_HTTP_MERGE_CONSECUTIVE_RANGES='YES', CURL_CA_BUNDLE='/root/.ccr/ca-bundle.crt', GDAL_HTTP_MAX_RETRY='4', GDAL_HTTP_RETRY_DELAY='2')
G = json.load(open(f'{W}/grade.json')); B = G['b3857']; Wd, H = G['largura'], G['altura']
TR = from_bounds(*B, Wd, H); PX = (B[2] - B[0]) / Wd
LATc = (G['b4326'][1] + G['b4326'][3]) / 2; K = math.cos(math.radians(LATc)); PXm = PX * K
print('pixel real (m)', round(PXm, 2), flush=True)
def ns(v, w): return ('S' if v < 0 else 'N') + f'{abs(v):0{w}d}'
def ew(v): return ('W' if v < 0 else 'E') + f'{abs(v):03d}'
def rd(href, res, tr=TR, w=Wd, h=H, dt=None):
    with rasterio.open(href) as src, WarpedVRT(src, crs='EPSG:3857', transform=tr, width=w, height=h, resampling=res) as v:
        a = v.read(1); return a.astype(dt) if dt else a
def lonlat_grade(tr, w, h):
    xs = tr.c + (np.arange(w) + .5) * tr.a; ys = tr.f + (np.arange(h) + .5) * tr.e
    lon = xs / 6378137 * 180 / math.pi; lat = np.degrees(2 * np.arctan(np.exp(ys / 6378137)) - math.pi / 2)
    return lon, lat
def mosaico(nome_tile, passo, url, res, tr=TR, w=Wd, h=H, dt=None):
    """lê cada tile da fonte que a grade cruza e cola pela posição (lon/lat do centro do pixel)."""
    lon, lat = lonlat_grade(tr, w, h); out = None
    for la0 in sorted(set((np.floor(lat / passo) * passo).astype(int))):
        for lo0 in sorted(set((np.floor(lon / passo) * passo).astype(int))):
            a = rd(url(nome_tile(la0, lo0)), res, tr, w, h, dt)
            if out is None: out = np.zeros_like(a)
            m = np.outer((lat >= la0) & (lat < la0 + passo), (lon >= lo0) & (lon < lo0 + passo)); out[m] = a[m]
            print('  tile', nome_tile(la0, lo0), int(m.sum()), flush=True)
    return out
# 1) WorldCover 2021 (tiles de 3°, nome = canto inferior esquerdo)
wc = mosaico(lambda la, lo: ns(la, 2) + ew(lo), 3, lambda t: f'/vsicurl/https://esa-worldcover.s3.eu-central-1.amazonaws.com/v200/2021/map/ESA_WorldCover_10m_2021_v200_{t}_Map.tif', Resampling.mode)
print('WorldCover', np.unique(wc, return_counts=True), flush=True)
# 2) Hansen GFC v1.12 (tiles de 10°, nome = canto superior esquerdo)
HB = 'https://storage.googleapis.com/earthenginepartners-hansen/GFC-2024-v1.12/Hansen_GFC-2024-v1.12_{}_{}.tif'
hn = lambda la, lo: f'{abs(la + 10):02d}' + ('S' if la + 10 < 0 else 'N') + '_' + f'{abs(lo):03d}' + ('W' if lo < 0 else 'E')
tc = mosaico(hn, 10, lambda t: '/vsicurl/' + HB.format('treecover2000', t), Resampling.bilinear)
loss = mosaico(hn, 10, lambda t: '/vsicurl/' + HB.format('lossyear', t), Resampling.nearest)
print('perda px', int((loss > 0).sum()), flush=True)
# 3) Copernicus DEM (tiles de 1°, nome = canto inferior esquerdo)
dn = lambda la, lo: ns(la, 2) + '_00_' + ew(lo) + '_00'
du = lambda t: f'/vsicurl/https://copernicus-dem-30m.s3.amazonaws.com/Copernicus_DSM_COG_10_{t}_DEM/Copernicus_DSM_COG_10_{t}_DEM.tif'
dem = mosaico(dn, 1, du, Resampling.bilinear, dt='f4')
gy, gx = np.gradient(dem, PXm); slope = np.degrees(np.arctan(np.hypot(gx, gy)))
buf = 3000 / K; Bb = [B[0] - buf, B[1] - buf, B[2] + buf, B[3] + buf]
wb, hb = int(round((Bb[2] - Bb[0]) / (PX * 3))), int(round((Bb[3] - Bb[1]) / (PX * 3))); TRb = from_bounds(*Bb, wb, hb)
demb = mosaico(dn, 1, du, Resampling.bilinear, TRb, wb, hb, 'f4')
print('elev', dem.min(), dem.max(), 'grade drenagem', wb, hb, flush=True)
# 4) drenagem D8 (limiar 0,5 km²) e nascentes = pontas da rede
from pysheds.grid import Grid
from pysheds.view import Raster, ViewFinder
import pyproj
vf = ViewFinder(affine=TRb, shape=demb.shape, crs=pyproj.Proj('EPSG:3857'), nodata=-9999.0)
g = Grid(viewfinder=vf); r = Raster(demb.astype('f8'), viewfinder=vf)
r = g.fill_depressions(g.fill_pits(r)); r = g.resolve_flats(r)
acc = g.accumulation(g.flowdir(r)); rios_b = np.asarray(acc) > 0.5e6 / (PX * 3 * K) ** 2
xs = (np.arange(Wd) + .5) * PX + B[0]; ys = B[3] - (np.arange(H) + .5) * PX
ci = ((xs - Bb[0]) / (PX * 3)).astype(int); ri = ((Bb[3] - ys) / (PX * 3)).astype(int)
rios = ndimage.binary_closing(rios_b[np.ix_(ri, ci)], iterations=1)
rede = rios_b.astype(np.uint8); viz = ndimage.convolve(rede, np.ones((3, 3), np.uint8), mode='constant') - rede
nasc = np.zeros((H, Wd), bool)
for rr, cc in np.argwhere((rede == 1) & (viz == 1)):
    x = Bb[0] + (cc + .5) * PX * 3; y = Bb[3] - (rr + .5) * PX * 3; c = int((x - B[0]) / PX); q = int((B[3] - y) / PX)
    if 0 <= c < Wd and 0 <= q < H: nasc[q, c] = True
app = np.zeros((H, Wd), np.uint8)
app[ndimage.distance_transform_edt(~rios) * PXm <= 30] |= 1
app[ndimage.distance_transform_edt(~nasc) * PXm <= 50] |= 2
app[slope > 45] |= 4
print('APP ha', (app > 0).sum() * PXm ** 2 / 1e4, 'nascentes', int(nasc.sum()), flush=True)
# 5) mata de referência
S = json.load(open(f'{W}/series.json')); NS = np.load(f'{W}/ndvi_sem.npy', mmap_mode='r')
sec = np.stack([NS[S['periodos'].index(f'{a}-seca')].astype('f4') for a in (2023, 2024, 2025)]); sec[sec == 255] = np.nan
ndmin = np.nanmin(sec / 200, 0); del sec
mata = (wc == 10) & (np.nan_to_num(ndmin) >= 0.70)
lab, n = ndimage.label(mata); areas = ndimage.sum(np.ones_like(lab), lab, index=np.arange(1, n + 1)) * PXm ** 2 / 1e4
keep = np.zeros(n + 1, bool); keep[1:] = areas >= 1; mata = keep[lab]
dist = ndimage.distance_transform_edt(~mata) * PXm
print('mata ha', mata.sum() * PXm ** 2 / 1e4, flush=True)
u8 = lambda a: np.clip(np.round(a), 0, 255).astype(np.uint8)
cam = dict(wc=wc.astype(np.uint8), tc2000=u8(tc), perda=u8(loss), declive=u8(slope), elev=u8(dem / 2), app=app, mata=mata.astype(np.uint8), dist=u8(dist / 10), rios=rios.astype(np.uint8))
np.save(f'{W}/base.npy', np.stack(list(cam.values())))
json.dump(dict(camadas=list(cam), pixel_m=round(PXm, 3), escalas=dict(elev=0.5, dist=10)), open(f'{W}/base_meta.json', 'w'))
print('ok', list(cam))
