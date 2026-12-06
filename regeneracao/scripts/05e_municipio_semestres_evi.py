# 05e — mediana semestral do NDVI (chuva = mar–ago; seca = set–fev, ano de setembro; mínimo 2 cenas válidas)
#       e EVI médio anual (ano civil, mínimo 3 cenas) a partir das cenas do 05b. Processa em faixas de linhas.
# Saída: ndvi_sem.npy (20 x H x W, NDVI*200) e evi_ano.npy (10 x H x W, EVI*250); 255 = sem dado
# Uso: python -I 05e_municipio_semestres_evi.py <pasta>
import sys, json, numpy as np, warnings
warnings.filterwarnings('ignore')
W = sys.argv[1]
datas = json.load(open(f'{W}/datas.json'))
ND = np.load(f'{W}/ndvi_datas.npy', mmap_mode='r'); EV = np.load(f'{W}/evi_datas.npy', mmap_mode='r')
_, H, Wd = ND.shape
def sem(d):
    a, m = int(d[:4]), int(d[5:7])
    if 3 <= m <= 8: return f'{a}-chuva'
    return f'{a}-seca' if m >= 9 else f'{a-1}-seca'
per = [f'{a}-{s}' for a in range(2017, 2027) for s in ('chuva', 'seca')]
anos = list(range(2017, 2027))
gS = {p: [k for k, d in enumerate(datas) if sem(d) == p] for p in per}
gA = {a: [k for k, d in enumerate(datas) if int(d[:4]) == a] for a in anos}
print({p: len(v) for p, v in gS.items()}, flush=True)
OS = np.lib.format.open_memmap(f'{W}/ndvi_sem.npy', 'w+', np.uint8, (len(per), H, Wd))
OE = np.lib.format.open_memmap(f'{W}/evi_ano.npy', 'w+', np.uint8, (len(anos), H, Wd))
F = 128
for r0 in range(0, H, F):
    r1 = min(H, r0 + F)
    for j, p in enumerate(per):
        ks = gS[p]
        if not ks: OS[j, r0:r1] = 255; continue
        a = ND[ks, r0:r1].astype('f4'); a[a == 255] = np.nan
        n = np.sum(np.isfinite(a), 0); m = np.nanmedian(a, 0); q = np.full(m.shape, 255, np.uint8)
        v = (n >= 2) & np.isfinite(m); q[v] = np.round(m[v]).astype(np.uint8); OS[j, r0:r1] = q
    for j, y in enumerate(anos):
        ks = gA[y]
        a = EV[ks, r0:r1].astype('f4'); a[a == 255] = np.nan
        n = np.sum(np.isfinite(a), 0); m = np.nanmean(a, 0); q = np.full(m.shape, 255, np.uint8)
        v = (n >= 3) & np.isfinite(m); q[v] = np.round(m[v]).astype(np.uint8); OE[j, r0:r1] = q
    print('linhas', r1, '/', H, flush=True)
OS.flush(); OE.flush()
json.dump(dict(periodos=per, cenas=[len(gS[p]) for p in per], anos=anos, cenas_ano=[len(gA[a]) for a in anos]), open(f'{W}/series.json', 'w'))
print('ok')
