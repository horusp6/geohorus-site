# 03_indice_e_sensibilidade.py — Projeto 1: índice de prioridade (soma ponderada), teste de sensibilidade e ranking de trechos
# Pesos v0 (escolha direta, justificada no README; a versão AHP com o Paulo vem depois):
#   F1 nascente 0,30 | F3 conectividade 0,25 | F2 declividade 0,20 | F5 perda pós-2008 0,15 | F4 uso atual 0,10
# Sensibilidade: (a) um-de-cada-vez ±20 % em cada peso (renormalizado); (b) Monte Carlo com 500 jogos de pesos
#   sorteados de uma Dirichlet centrada nos pesos v0. Resultado: probabilidade de cada pixel ficar no top 20 %.
import sys, json
import numpy as np, geopandas as gpd, rasterio
from rasterio import features

W = sys.argv[1]; CRS = 'EPSG:31985'
Z = np.load(f'{W}/rasters/criterios_10m.npz')
NOMES = ['F1', 'F2', 'F3', 'F4', 'F5']
PESOS = np.array([0.30, 0.20, 0.25, 0.10, 0.15])
m = Z['deficit']                                   # restrição: só APP em déficit entra no ranking
X = np.stack([Z[k][m] for k in NOMES], axis=1)     # (n_pixels, 5)
print('pixels de APP em déficit:', len(X))

def indice(w): return X @ (w / w.sum())
base = indice(PESOS)
q = np.quantile(base, [0.2, 0.4, 0.6, 0.8])
classe = 1 + np.searchsorted(q, base, side='right')          # 1..5 = quintis (prioridade RELATIVA na bacia)
top_base = base >= q[3]

# (a) um de cada vez ±20 %
oat = {}
for i, k in enumerate(NOMES):
    for f in (0.8, 1.2):
        w = PESOS.copy(); w[i] *= f
        s = indice(w); c = 1 + np.searchsorted(np.quantile(s, [0.2, 0.4, 0.6, 0.8]), s, side='right')
        oat[f'{k} x{f}'] = round(100 * float((c != classe).mean()), 1)   # % de pixels que mudam de classe
# (b) Monte Carlo (Dirichlet, concentração 50 → cada peso varia cerca de ±30 % do valor)
rng = np.random.default_rng(42)
N = 500; conta = np.zeros(len(X), 'float32')
for w in rng.dirichlet(PESOS * 50, size=N):
    s = indice(w); conta += s >= np.quantile(s, 0.8)
p_top = conta / N
estavel = float(((p_top >= 0.9) | (p_top <= 0.1)).mean())
print('mudança de classe (um de cada vez, %):', oat)
print('pixels estáveis (sempre ou nunca no top 20 %%): %.1f %%' % (100 * estavel))

# ---------- rasters de saída ----------
shp = m.shape
def cheio(v, dt, nod):
    a = np.full(shp, nod, dt); a[m] = v; return a
with rasterio.open(f'{W}/rasters/worldcover2021_10m.tif') as r: tr = r.transform
for nome, arr, dt, nod in [('indice_prioridade_10m.tif', base, 'float32', np.nan),
                           ('classe_prioridade_10m.tif', classe, 'uint8', 0),
                           ('prob_top20_10m.tif', p_top, 'float32', np.nan)]:
    with rasterio.open(f'{W}/rasters/{nome}', 'w', driver='GTiff', height=shp[0], width=shp[1], count=1, dtype=dt,
                       crs=CRS, transform=tr, nodata=nod, compress='deflate') as o: o.write(cheio(arr, dt, nod), 1)

# ---------- ranking por trecho de rio ----------
# cada pixel em déficit vai para o trecho de drenagem mais próximo; por trecho: ha em déficit, índice médio, estabilidade
dren = gpd.read_file(f'{W}/saida/drenagem_modelada.gpkg')
rr, cc = np.nonzero(m)
xs, ys = rasterio.transform.xy(tr, rr, cc)
pts = gpd.GeoDataFrame({'ind': base, 'p': p_top, 'F5': X[:, 4]}, geometry=gpd.points_from_xy(xs, ys), crs=CRS)
j = gpd.sjoin_nearest(pts, dren[['trecho', 'geometry']], how='left', max_distance=80)
j = j[~j.index.duplicated()]
agg = j.groupby('trecho').agg(deficit_ha=('ind', lambda v: len(v) * 0.01), indice_medio=('ind', 'mean'),
                              prob_top20_media=('p', 'mean'), perda_pos2008_ha=('F5', lambda v: v.sum() * 0.01),
                              ha_prioritario_robusto=('p', lambda v: v.sum() * 0.01))
tre = dren.merge(agg, on='trecho', how='left').fillna({'deficit_ha': 0})
# nota do trecho = hectares que ficam no top 20 % mesmo variando os pesos (soma da probabilidade × 0,01 ha por pixel).
# Lê-se direto: "neste trecho há X ha de APP sem mata que são prioridade qualquer que seja o peso razoável".
tre['nota'] = tre['ha_prioritario_robusto'].fillna(0)
tre = tre.sort_values('nota', ascending=False).reset_index(drop=True)
tre['rank'] = np.arange(1, len(tre) + 1)
tre = tre.round({'deficit_ha': 2, 'indice_medio': 3, 'prob_top20_media': 2, 'perda_pos2008_ha': 2, 'ha_prioritario_robusto': 2, 'nota': 2})
tre.to_file(f'{W}/saida/trechos_prioridade.gpkg', driver='GPKG')
print(tre.head(10)[['rank', 'trecho', 'comp_m', 'deficit_ha', 'indice_medio', 'prob_top20_media', 'ha_prioritario_robusto', 'perda_pos2008_ha']].to_string())

res = json.load(open(f'{W}/saida/resumo_app.json'))
res.update({'pesos_v0': dict(zip(NOMES, PESOS.tolist())), 'quintis_indice': [round(float(v), 3) for v in q],
            'oat_mudanca_classe_pct': oat, 'mc_rodadas': N, 'pct_pixels_estaveis': round(100 * estavel, 1),
            'top20_trechos_deficit_ha': round(float(tre.head(20).deficit_ha.sum()), 1),
            'top20_trechos_ha_robusto': round(float(tre.head(20).ha_prioritario_robusto.sum()), 1),
            'ha_sempre_top20': round(float((p_top >= 0.9).sum()) * 0.01, 1), 'ha_top20_base': round(float(top_base.sum()) * 0.01, 1)})
json.dump(res, open(f'{W}/saida/resumo_app.json', 'w'), ensure_ascii=False, indent=1)
