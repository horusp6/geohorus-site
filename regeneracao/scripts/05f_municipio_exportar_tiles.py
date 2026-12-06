# 05f — corta o município-base em tiles z14 (256 x 256 px, ~9,4 m) para o navegador carregar só o pedaço da área
# Por tile: {x}_{y}_b.bin.gz (bases, 9 camadas), _n (NDVI semestral, 20), _s (radar VH, 20, a 128 x 128), _e (EVI anual, 10, a 128 x 128),
# _i (SAVI, NDMI, NDRE, BSI do seco x 10 anos, a 128 x 128; saída do 05g) e _a (altura do dossel 2019, m, a 128 x 128; saída do 05h)
# Uso: python -I 05f_municipio_exportar_tiles.py <pasta_trabalho> <pasta_saida>
import sys, os, json, gzip, numpy as np
W, O = sys.argv[1], sys.argv[2]; os.makedirs(f'{O}/t', exist_ok=True)
G = json.load(open(f'{W}/grade.json')); S = json.load(open(f'{W}/series.json')); BM = json.load(open(f'{W}/base_meta.json')); RF = json.load(open(f'{W}/radar_fogo.json'))
BA = np.load(f'{W}/base.npy', mmap_mode='r'); NS = np.load(f'{W}/ndvi_sem.npy', mmap_mode='r'); S1 = np.load(f'{W}/s1vh.npy', mmap_mode='r'); EV = np.load(f'{W}/evi_ano.npy', mmap_mode='r')
IN = np.load(f'{W}/indices_seco.npy', mmap_mode='r'); IN = IN.reshape(-1, *IN.shape[2:]); AL = np.load(f'{W}/altura.npy', mmap_mode='r')[None]
def meia(a):  # média 2x2 ignorando 255
    a = a.astype('f4'); a[a == 255] = np.nan; L, h, w = a.shape
    m = np.nanmean(a.reshape(L, h // 2, 2, w // 2, 2), axis=(2, 4)); q = np.full(m.shape, 255, np.uint8); v = np.isfinite(m); q[v] = np.round(m[v]); return q
tot = 0
import warnings; warnings.filterwarnings('ignore')
for x, y in G['tiles']:
    r0, c0 = (y - G['y0']) * 256, (x - G['x0']) * 256
    partes = {'b': BA[:, r0:r0 + 256, c0:c0 + 256], 'n': NS[:, r0:r0 + 256, c0:c0 + 256], 's': S1[:, r0 // 2:r0 // 2 + 128, c0 // 2:c0 // 2 + 128], 'e': meia(EV[:, r0:r0 + 256, c0:c0 + 256]),
              'i': IN[:, r0 // 2:r0 // 2 + 128, c0 // 2:c0 // 2 + 128], 'a': AL[:, r0 // 2:r0 // 2 + 128, c0 // 2:c0 // 2 + 128]}
    for k, a in partes.items():
        dado = gzip.compress(np.ascontiguousarray(a, np.uint8).tobytes(), 9, mtime=0); tot += len(dado)
        open(f'{O}/t/{x}_{y}_{k}.bin.gz', 'wb').write(dado)
idx = dict(municipio='Murici', uf='AL', cod_ibge='2705507', z=G['z'], tiles=[f'{x}_{y}' for x, y in G['tiles']], b4326=G['b4326'],
           camadas=BM['camadas'], pixel_m=BM['pixel_m'], escalas=BM['escalas'], periodos=S['periodos'], cenas_s2=S['cenas'], evi_anos=S['anos'],
           s1_cenas=RF['s1']['cenas'], fogo=RF['fogo'], partes=dict(b=[9, 256], n=[len(S['periodos']), 256], s=[len(S['periodos']), 128], e=[len(S['anos']), 128], i=[IN.shape[0], 128], a=[1, 128]),
           indices=json.load(open(f'{W}/indices.json')),
           fontes='Sentinel-2 L2A (Copernicus/ESA, Earth Search), Sentinel-1 RTC (Copernicus/ESA, Microsoft Planetary Computer), ESA WorldCover 2021, Hansen/UMD GFC v1.12, Copernicus DEM GLO-30, MODIS MCD64A1 v6.1, GLAD/UMD Forest Height 2019 (Potapov et al. 2021)')
json.dump(idx, open(f'{O}/indice.json', 'w'), ensure_ascii=False)
print('tiles', len(G['tiles']), 'MB', round(tot / 1e6, 1))
