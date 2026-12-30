# 02_app_fbds.py: versão 2 da APP do Pratagy. A v0 usava rios MODELADOS pelo relevo (um trecho caía dentro de uma pedreira);
# aqui a rede, as nascentes e as massas d'água vêm da FBDS (mapeamento 1:25.000 sobre imagem RapidEye de 5 m).
# Faixas (Lei 12.651/2012, art. 4º, simplificadas): linha < 10 m: 30 m de cada lado; nascente: raio de 50 m; massa d'água: 30 m.
# Critérios iguais aos da v0 (F1 a F5). Os trechos vão de confluência a confluência e são partidos em pedaços de até 1 km.
import sys, json, glob, numpy as np, geopandas as gpd, pandas as pd, rasterio
from rasterio import features
from rasterio.warp import reproject, Resampling
from scipy import ndimage as ndi
from shapely.ops import linemerge, unary_union, substring
W = sys.argv[1]; CRS = 'EPSG:31985'; R = lambda n: rasterio.open(f'{W}/rasters/{n}')
B = gpd.read_file(f'{W}/saida/bacia_pratagy.gpkg').to_crs(CRS).union_all()
def le(k): return pd.concat([gpd.read_file(f).to_crs(CRS)[['geometry']] for f in glob.glob(f'{W}/fbds/*_{k}.shp')], ignore_index=True)
# 1. rede: corta na bacia, junta e separa nas confluências
u = unary_union(le('RIOS_SIMPLES').clip(B).geometry.values); m = linemerge(u) if u.geom_type != 'LineString' else u
partes = []
for l in (m.geoms if hasattr(m, 'geoms') else [m]):
    n = max(1, int(np.ceil(l.length / 1000))); partes += [substring(l, i / n, (i + 1) / n, normalized=True) for i in range(n)]
dren = gpd.GeoDataFrame({'trecho': range(len(partes))}, geometry=partes, crs=CRS); dren = dren[dren.length > 1].reset_index(drop=True); dren['trecho'] = dren.index; dren['comp_m'] = dren.length.round(0)
nasc = le('NASCENTES').clip(B).explode().drop_duplicates('geometry'); ag = le('MASSAS_DAGUA').clip(B)
print('rede %.1f km, %d trechos, %d nascentes, %.0f ha de massa d\'água' % (dren.length.sum() / 1000, len(dren), len(nasc), ag.union_all().area / 1e4))
# 2. grade de 10 m e APP
wcR = R('worldcover2021_10m.tif'); wc = wcR.read(1); tr10 = wcR.transform; shp = wc.shape
ras = lambda g: features.rasterize(g, out_shape=shp, transform=tr10).astype(bool)
bac = ras([B]); agua = ras(ag.geometry) | (wc == 80)
app = (ras(dren.buffer(30).geometry) | ras(nasc.buffer(50).geometry) | ras(ag.buffer(30).geometry)) & bac & ~agua
nativa = np.isin(wc, [10, 20, 90, 95]); construida = wc == 50; deficit = app & np.isin(wc, [30, 40, 60])
ha = lambda x: round(float(x.sum()) * .01, 1)
res = {'versao': 'v2 (30/12/2026), rede FBDS 1:25.000', 'bacia_km2': round(float(bac.sum()) / 1e4, 1), 'drenagem_km': round(dren.length.sum() / 1000, 1), 'nascentes_fbds': len(nasc), 'app_ha': ha(app),
       'app_nativa_ha': ha(app & nativa), 'app_construida_ha': ha(app & construida), 'app_deficit_ha': ha(deficit), 'deficit_pasto_ha': ha(deficit & (wc == 30)),
       'deficit_lavoura_ha': ha(deficit & (wc == 40)), 'deficit_solo_exposto_ha': ha(deficit & (wc == 60)), 'bacia_nativa_pct': round(100 * float((nativa & bac).sum()) / bac.sum(), 1)}
# 3. critérios (0 a 1, 1 = mais prioritário)
lin = lambda x, a, b: np.clip((x - a) / (b - a), 0, 1).astype('float32')
F1 = lin(ndi.distance_transform_edt(~ras(nasc.buffer(8).geometry)) * 10, 1000, 50)
d = R('mde_janela_30m.tif'); dem = d.read(1); gy, gx = np.gradient(dem, 30, 30); sl = np.full(shp, np.nan, 'float32')
reproject((np.hypot(gx, gy) * 100).astype('float32'), sl, src_transform=d.transform, src_crs=CRS, dst_transform=tr10, dst_crs=CRS, resampling=Resampling.bilinear)
F2 = lin(np.nan_to_num(sl), 3, 30)
mata = wc == 10; lab, n = ndi.label(mata, structure=np.ones((3, 3))); t = ndi.sum(mata, lab, index=np.arange(1, n + 1))
F3 = lin(ndi.distance_transform_edt(~np.isin(lab, np.nonzero(t >= 100)[0] + 1)) * 10, 500, 30)
F4 = np.zeros(shp, 'float32'); F4[wc == 60] = 1; F4[wc == 30] = .8; F4[wc == 40] = .6
ly = R('hansen_lossyear_10m.tif').read(1); F5 = ((ly >= 8) & (ly <= 23)).astype('float32'); res['deficit_com_perda_pos2008_ha'] = ha(deficit & (F5 == 1))
np.savez_compressed(f'{W}/rasters/criterios_10m.npz', F1=F1, F2=F2, F3=F3, F4=F4, F5=F5, app=app, deficit=deficit, nativa=nativa, bac=bac)
with rasterio.open(f'{W}/rasters/app_10m.tif', 'w', driver='GTiff', height=shp[0], width=shp[1], count=1, dtype='uint8', crs=CRS, transform=tr10, nodata=0, compress='deflate') as o: o.write(app.astype('uint8') + deficit.astype('uint8'), 1)
dren.to_file(f'{W}/saida/drenagem_modelada.gpkg', driver='GPKG')   # mesmo nome para os scripts 03 e 04 lerem; é a rede FBDS
nasc.to_file(f'{W}/saida/nascentes_fbds.gpkg', driver='GPKG'); ag.to_file(f'{W}/saida/massas_dagua_fbds.gpkg', driver='GPKG')
json.dump(res, open(f'{W}/saida/resumo_app.json', 'w'), ensure_ascii=False, indent=1); print(json.dumps(res, ensure_ascii=False, indent=1))
