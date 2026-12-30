# 04_imagens_mapa_v2.py — Projeto 1: prepara as camadas do mapa interativo (imagens em Web Mercator + GeoJSON em WGS84)
# As imagens vão embutidas no HTML (a página não pode buscar mosaicos de fora), por isso tudo sai leve.
import sys, json, base64, io
import numpy as np, geopandas as gpd, rasterio
from rasterio.warp import calculate_default_transform, reproject, Resampling, transform_bounds
from PIL import Image

W = sys.argv[1]; OUT = f'{W}/site'; CRS = 'EPSG:31985'; WM = 'EPSG:3857'
ref = rasterio.open(f'{W}/rasters/worldcover2021_10m.tif')
tr, w, h = calculate_default_transform(CRS, WM, ref.width, ref.height, *ref.bounds, resolution=10)

def para_wm(arr, src_tr, resamp, nod):
    out = np.full((h, w), nod, arr.dtype)
    reproject(arr, out, src_transform=src_tr, src_crs=CRS, src_nodata=nod, dst_transform=tr, dst_crs=WM,
              dst_nodata=nod, resampling=resamp)
    return out

def png(rgba, nome, q=None):
    im = Image.fromarray(rgba, 'RGBA' if rgba.shape[2] == 4 else 'RGB')
    b = io.BytesIO()
    if q: im.convert('RGB').save(b, 'JPEG', quality=q); mime = 'jpeg'
    else: im.save(b, 'PNG', optimize=True); mime = 'png'
    open(f'{OUT}/{nome}', 'wb').write(b.getvalue())
    return f'data:image/{mime};base64,' + base64.b64encode(b.getvalue()).decode()

# ---------- fundo: relevo sombreado × cobertura do solo (cores suaves) ----------
dem = rasterio.open(f'{W}/rasters/mde_10m.tif').read(1)
gy, gx = np.gradient(np.nan_to_num(dem, nan=0), 10, 10)
az, alt = np.radians(315), np.radians(45)
slope = np.arctan(np.hypot(gx, gy) * 2); aspect = np.arctan2(-gx, gy)
hs = np.clip(np.sin(alt) * np.cos(slope) + np.cos(alt) * np.sin(slope) * np.cos(az - aspect), 0, 1)
wc = ref.read(1)
cores = {10: (62, 110, 64), 20: (130, 150, 90), 30: (214, 206, 150), 40: (232, 214, 160), 50: (180, 170, 168),
         60: (220, 200, 180), 80: (90, 140, 190), 90: (110, 160, 150), 95: (60, 120, 110), 0: (240, 240, 240)}
rgb = np.zeros(wc.shape + (3,), 'float32')
for k, c in cores.items(): rgb[wc == k] = c
rgb = rgb * (0.55 + 0.45 * hs[..., None])
bac = np.load(f'{W}/rasters/criterios_10m.npz')['bac']
rgb[~bac] = rgb[~bac] * 0.55 + 255 * 0.45            # fora da bacia fica esmaecido
base = np.stack([para_wm(rgb[..., i].astype('uint8'), ref.transform, Resampling.bilinear, 0) for i in range(3)], -1)
uri_base = png(base, 'fundo.jpg', q=82)

# ---------- prioridade (quintis) ----------
cl = rasterio.open(f'{W}/rasters/classe_prioridade_10m.tif').read(1)
cl = para_wm(cl, ref.transform, Resampling.nearest, 0)
pal = {1: (255, 237, 160), 2: (254, 196, 79), 3: (253, 141, 60), 4: (227, 26, 28), 5: (128, 0, 38)}
rgba = np.zeros(cl.shape + (4,), 'uint8')
for k, c in pal.items(): rgba[cl == k] = c + (255,)
uri_pri = png(rgba, 'prioridade.png')

# ---------- estabilidade (probabilidade de ficar no top 20 % com pesos variando) ----------
pt = rasterio.open(f'{W}/rasters/prob_top20_10m.tif').read(1)
pt = para_wm(pt, ref.transform, Resampling.nearest, np.nan)
rgba = np.zeros(pt.shape + (4,), 'uint8')
rgba[(pt >= 0.5) & (pt < 0.9)] = (240, 120, 30, 255)
rgba[pt >= 0.9] = (150, 0, 60, 255)
uri_est = png(rgba, 'estabilidade.png')

# ---------- APP já com vegetação nativa ----------
Z = np.load(f'{W}/rasters/criterios_10m.npz')
ok = (Z['app'] & Z['nativa']).astype('uint8')
ok = para_wm(ok, ref.transform, Resampling.nearest, 0)
rgba = np.zeros(ok.shape + (4,), 'uint8'); rgba[ok == 1] = (20, 120, 60, 255)
uri_nat = png(rgba, 'app_nativa.png')

# limites em lat/lon do quadro em Web Mercator (o Leaflet estica a imagem entre esses cantos)
x0, y1 = tr.c, tr.f; x1, y0 = x0 + w * tr.a, y1 + h * tr.e
lo0, la0, lo1, la1 = transform_bounds(WM, 'EPSG:4326', x0, y0, x1, y1)

# ---------- vetores ----------
bacia = gpd.read_file(f'{W}/saida/bacia_pratagy.gpkg').to_crs(4326)
bacia['geometry'] = bacia.simplify(0.0002)
tre = gpd.read_file(f'{W}/saida/trechos_prioridade.gpkg')
top = tre[tre['rank'] <= 20].to_crs(4326)
cols = ['rank', 'comp_m', 'deficit_ha', 'indice_medio', 'prob_top20_media', 'ha_prioritario_robusto', 'perda_pos2008_ha']
bc = gpd.read_file(f'{W}/dl/rios_nome_bc100.geojson').to_crs(4326).clip(bacia)   # rios com nome da BC100 (já recortados na v0)
# nome de referência: rio nomeado do IBGE mais próximo do meio do trecho (até 300 m); senão "afluente sem nome"
bcu = bc[bc.nome.notna()].to_crs(CRS)
meio = top.to_crs(CRS).copy(); meio['geometry'] = meio.geometry.interpolate(0.5, normalized=True)
nn = gpd.sjoin_nearest(meio[['rank', 'geometry']], bcu[['nome', 'geometry']], how='left', max_distance=200)
nn = nn[~nn.index.duplicated()]
top['nome'] = nn['nome'].fillna('afluente sem nome no IBGE').values
c = top.to_crs(CRS).geometry.interpolate(0.5, normalized=True).to_crs(4326)
top['lat'] = c.y.round(5); top['lon'] = c.x.round(5)
top = top[cols + ['nome', 'lat', 'lon', 'geometry']]
bc = bc[bc.nome.notna()][['nome', 'geometry']]
rede = gpd.read_file(f'{W}/saida/drenagem_modelada.gpkg')[['geometry']]; rede['geometry'] = rede.simplify(4); rede = rede.to_crs(4326)
nasc = gpd.read_file(f'{W}/saida/nascentes_fbds.gpkg')[['geometry']].to_crs(4326)
res = json.load(open(f'{W}/saida/resumo_app.json'))
dados = {'limites': [[la0, lo0], [la1, lo1]], 'img': {'fundo': uri_base, 'prioridade': uri_pri, 'estabilidade': uri_est, 'nativa': uri_nat},
         'bacia': json.loads(bacia.to_json()), 'top': json.loads(top.to_json()), 'rios': json.loads(bc.to_json()), 'rede': json.loads(rede.to_json()), 'nasc': json.loads(nasc.to_json()), 'resumo': res}
open(f'{OUT}/dados.js', 'w').write('window.DADOS=' + json.dumps(dados, ensure_ascii=False) + ';')
print('ok', w, h, {k: round(len(v) / 1e6, 2) for k, v in dados['img'].items()})
