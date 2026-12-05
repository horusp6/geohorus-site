# 01_bases_estaticas.py — bases estáticas de uma janela de demonstração (padrão: entorno da ESEC de Murici/AL)
# Grade: EPSG:3857, 512 x 512 (~9,55 m), a mesma da série NDVI do Contorno com IA (ndvi.json).
# Saída: base.bin (camadas uint8 de 512x512 empilhadas) + base.json (metadados) + ucs.geojson + drenagem.geojson
# Uso: python -I 01_bases_estaticas.py <pasta_trabalho>
import sys, os, json, numpy as np, rasterio
from rasterio.vrt import WarpedVRT
from rasterio.enums import Resampling
from rasterio.transform import from_bounds
from scipy import ndimage
if not hasattr(np, 'in1d'): np.in1d = np.isin  # compatibilidade pysheds x numpy 2

W = sys.argv[1]
os.environ.update(GDAL_DISABLE_READDIR_ON_OPEN='EMPTY_DIR', GDAL_HTTP_MULTIRANGE='YES',
                  GDAL_HTTP_MERGE_CONSECUTIVE_RANGES='YES', CURL_CA_BUNDLE='/root/.ccr/ca-bundle.crt',
                  GDAL_HTTP_MAX_RETRY='4', GDAL_HTTP_RETRY_DELAY='2')
J = json.load(open(f'{W}/ndvi.json'))
B = J['b3857']; N = 512
TR = from_bounds(*B, N, N)
PX = (B[2] - B[0]) / N            # tamanho do pixel em metros "Mercator"
LATc = (J['b4326'][1] + J['b4326'][3]) / 2; LONc = (J['b4326'][0] + J['b4326'][2]) / 2
K = np.cos(np.radians(LATc))      # fator de escala de Mercator nesta latitude -> metros reais
import math
def ns(v, w): return ('S' if v < 0 else 'N') + f'{abs(v):0{w}d}'
def ew(v): return ('W' if v < 0 else 'E') + f'{abs(v):03d}'
# nomes dos tiles de cada base (a janela cabe num tile só de cada uma)
WC_TILE = ns(math.floor(LATc / 3) * 3, 2) + ew(math.floor(LONc / 3) * 3)
HA_TILE = f'{abs(math.ceil(LATc / 10) * 10):02d}' + ('S' if math.ceil(LATc / 10) * 10 < 0 else 'N') + '_' + f'{abs(math.floor(LONc / 10) * 10):03d}' + ('W' if LONc < 0 else 'E')
DEM_TILE = ns(math.floor(LATc), 2) + '_00_' + ew(math.floor(LONc)) + '_00'
print('tiles', WC_TILE, HA_TILE, DEM_TILE)
PXm = PX * K
print('pixel real (m):', round(PXm, 2))

def rd(href, res, crs='EPSG:3857', tr=TR, w=N, h=N):
    """Lê qualquer raster remoto já reprojetado na grade da área demo."""
    with rasterio.open(href) as src, WarpedVRT(src, crs=crs, transform=tr, width=w, height=h, resampling=res) as v:
        return v.read(1)

# 1) ESA WorldCover 2021 v200 (10 m) — classe por pixel
wc = rd('/vsicurl/https://esa-worldcover.s3.eu-central-1.amazonaws.com/v200/2021/map/ESA_WorldCover_10m_2021_v200_' + WC_TILE + '_Map.tif', Resampling.mode)
print('WorldCover classes', np.unique(wc, return_counts=True))

# 2) Hansen GFC v1.12: cobertura arbórea 2000 (%) e ano de perda (1..24 = 2001..2024)
HB = 'https://storage.googleapis.com/earthenginepartners-hansen/GFC-2024-v1.12/Hansen_GFC-2024-v1.12_{}_' + HA_TILE + '.tif'
tc = rd('/vsicurl/' + HB.format('treecover2000'), Resampling.bilinear)
loss = rd('/vsicurl/' + HB.format('lossyear'), Resampling.nearest)
print('perda Hansen px', (loss > 0).sum())

# 3) Copernicus DEM GLO-30: elevação (com borda de 3 km para a drenagem) e declividade
buf = 3000 / K
Bb = [B[0] - buf, B[1] - buf, B[2] + buf, B[3] + buf]
Nb = int(round((Bb[2] - Bb[0]) / (PX * 3)))     # ~28 m para a drenagem
TRb = from_bounds(*Bb, Nb, Nb)
DEMURL = f'/vsicurl/https://copernicus-dem-30m.s3.amazonaws.com/Copernicus_DSM_COG_10_{DEM_TILE}_DEM/Copernicus_DSM_COG_10_{DEM_TILE}_DEM.tif'
demb = rd(DEMURL, Resampling.bilinear, tr=TRb, w=Nb, h=Nb).astype('f4')
dem = rd(DEMURL, Resampling.bilinear).astype('f4')
gy, gx = np.gradient(dem, PXm)
slope = np.degrees(np.arctan(np.hypot(gx, gy)))
print('elev', dem.min(), dem.max(), 'declive máx', slope.max())

# 4) Drenagem modelada (D8, pysheds) no MDE com borda; limiar ~0,5 km² de área de contribuição
from pysheds.grid import Grid
from pysheds.view import Raster, ViewFinder
from affine import Affine
import pyproj
vf = ViewFinder(affine=TRb, shape=demb.shape, crs=pyproj.Proj('EPSG:3857'), nodata=-9999.0)
g = Grid(viewfinder=vf)
r = Raster(demb.astype('f8'), viewfinder=vf)
r = g.fill_depressions(g.fill_pits(r)); r = g.resolve_flats(r)
fdir = g.flowdir(r)
acc = g.accumulation(fdir)
cellm2 = (PX * 3 * K) ** 2
thr = 0.5e6 / cellm2
rios_b = np.asarray(acc) > thr
# reamostra a rede para a grade fina (vizinho mais próximo)
xs = (np.arange(N) + 0.5) * PX + B[0]; ys = B[3] - (np.arange(N) + 0.5) * PX
ci = ((xs - Bb[0]) / (PX * 3)).astype(int); ri = ((Bb[3] - ys) / (PX * 3)).astype(int)
rios = rios_b[np.ix_(ri, ci)]
rios = ndimage.binary_closing(rios, iterations=1)
# nascentes = início das linhas (célula de rio sem nenhum rio a montante): pontas da rede
rede_b = rios_b.astype(np.uint8)
viz = ndimage.convolve(rede_b, np.ones((3, 3), np.uint8), mode='constant') - rede_b
pontas_b = (rede_b == 1) & (viz == 1)
pts = np.argwhere(pontas_b)
nasc = np.zeros((N, N), bool)
for (rr, cc) in pts:
    x = Bb[0] + (cc + 0.5) * PX * 3; y = Bb[3] - (rr + 0.5) * PX * 3
    c = int((x - B[0]) / PX); rrow = int((B[3] - y) / PX)
    if 0 <= c < N and 0 <= rrow < N: nasc[rrow, c] = True
# APP (Lei 12.651/2012, art. 4º, simplificado): 30 m do curso d'água (largura < 10 m), 50 m da nascente, declive > 45°
d_rio = ndimage.distance_transform_edt(~rios) * PXm
d_nas = ndimage.distance_transform_edt(~nasc) * PXm
app = np.zeros((N, N), np.uint8)
app[d_rio <= 30] |= 1
app[d_nas <= 50] |= 2
app[slope > 45] |= 4
print('APP ha', (app > 0).sum() * PXm ** 2 / 1e4, 'nascentes', nasc.sum())

# 5) Altura do dossel (Meta/WRI 1 m) foi TESTADA e descartada: nesta área marca 0 m em boa parte da mata
#    fechada visível na imagem (mediana 3 m dentro da classe árvore do WorldCover). Ver README.
# 6) Mata de referência: árvore no WorldCover 2021 E NDVI do período seco >= 0,70 em 2023, 2024 e 2025
#    (cana e pasto caem no seco; mata fica verde) ; manchas >= 1 ha
nd = np.fromfile(f'{W}/ndvi.bin', np.uint8).reshape(len(J['periodos']), N, N).astype('f4')
nd[nd == 255] = np.nan; nd /= J['escala']
iseca = [J['periodos'].index(f'{a}-seca') for a in (2023, 2024, 2025)]
ndmin = np.nanmin(nd[iseca], 0)
mata = (wc == 10) & (np.nan_to_num(ndmin) >= 0.70)
lab, n = ndimage.label(mata)
areas = ndimage.sum(np.ones_like(lab), lab, index=np.arange(1, n + 1)) * PXm ** 2 / 1e4
keep = np.zeros(n + 1, bool); keep[1:] = areas >= 1
mata = keep[lab]
dist = ndimage.distance_transform_edt(~mata) * PXm
print('mata ha', mata.sum() * PXm ** 2 / 1e4)

# 7) Empacota (cada camada = 512x512 uint8)
def u8(a): return np.clip(np.round(a), 0, 255).astype(np.uint8)
camadas = {
    'wc': wc.astype(np.uint8),
    'tc2000': u8(tc),
    'perda': u8(loss),
    'declive': u8(slope),
    'elev': u8(dem / 2),                 # m/2
    'app': app,
    'mata': mata.astype(np.uint8),
    'dist': u8(dist / 10),               # m/10 (até 2.550 m)
    'rios': rios.astype(np.uint8),
}
ordem = list(camadas)
np.stack([camadas[k] for k in ordem]).tofile(f'{W}/base.bin')
json.dump(dict(camadas=ordem, largura=N, altura=N, b3857=B, b4326=J['b4326'], pixel_m=round(PXm, 3),
               escalas=dict(elev=0.5, dist=10),
               fontes={
                   'wc': 'ESA WorldCover 2021 v200, 10 m (Zanaga et al., 2022), CC BY 4.0',
                   'tc2000/perda': 'Hansen/UMD/Google/USGS/NASA Global Forest Change v1.12 (2000–2024), CC BY 4.0',
                   'elev/declive/rios/app': 'Copernicus DEM GLO-30 (ESA/UE); drenagem D8 modelada (limiar 0,5 km²); APP simplificada (art. 4º Lei 12.651/2012)',
                   'mata': 'árvore no WorldCover 2021 e NDVI do seco ≥ 0,70 em 2023–2025 (Sentinel-2), manchas ≥ 1 ha',
               }), open(f'{W}/base.json', 'w'), ensure_ascii=False, indent=1)
print('ok', ordem)
