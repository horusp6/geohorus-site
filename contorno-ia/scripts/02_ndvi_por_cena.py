# Baixa NDVI Sentinel-2 L2A (Earth Search) na janela demo, grade EPSG:3857 512x512 alinhada aos tiles z14
import json, numpy as np, rasterio, concurrent.futures as cf, os
from rasterio.vrt import WarpedVRT
from rasterio.enums import Resampling
from rasterio.transform import from_bounds
os.environ.update(GDAL_DISABLE_READDIR_ON_OPEN='EMPTY_DIR', CPL_VSIL_CURL_ALLOWED_EXTENSIONS='.tif', GDAL_HTTP_MULTIRANGE='YES', GDAL_HTTP_MERGE_CONSECUTIVE_RANGES='YES', AWS_NO_SIGN_REQUEST='YES', GDAL_HTTP_MAX_RETRY='4', GDAL_HTTP_RETRY_DELAY='2', CURL_CA_BUNDLE='/root/.ccr/ca-bundle.crt')
J=json.load(open('janela.json')); W=H=512
tr=from_bounds(*J['b3857'],W,H)
its=json.load(open('itens.json'))
# 1 item por data: prefere offset aplicado e versão mais nova
best={}
for i in its:
    d=i['properties']['datetime'][:10]; k=(i['properties'].get('earthsearch:boa_offset_applied',False), i['properties'].get('s2:processing_baseline',''), i['id'])
    if d not in best or k>best[d][0]: best[d]=(k,i)
items=[v[1] for v in sorted(best.values(), key=lambda v:v[1]['properties']['datetime'])]
print('datas unicas',len(items),flush=True)
def rd(href,res):
    with rasterio.open(href) as src, WarpedVRT(src,crs='EPSG:3857',transform=tr,width=W,height=H,resampling=res) as v:
        return v.read(1)
def job(i):
    p=i['properties']; a=i['assets']
    try:
        scl=rd(a['scl']['href'],Resampling.nearest)
        ok=np.isin(scl,[4,5,6,7,11])  # vegetação, solo, água, não classificado(7)... 11 neve não ocorre; mantido simples
        ok&=~np.isin(scl,[0,1,2,3,8,9,10])
        if ok.mean()<0.15: return i['properties']['datetime'][:10],None
        r=rd(a['red']['href'],Resampling.bilinear).astype('f4'); n=rd(a['nir']['href'],Resampling.bilinear).astype('f4')
        if not p.get('earthsearch:boa_offset_applied',False) and p.get('s2:processing_baseline','00')>='04.00':
            r-=1000; n-=1000
        nd=(n-r)/np.maximum(n+r,1); nd[~ok|(r<=0)|(n<=0)]=np.nan
        return p['datetime'][:10], nd.astype('f4')
    except Exception as e:
        print('erro',i['id'],e,flush=True); return p['datetime'][:10],None
out={}
with cf.ThreadPoolExecutor(12) as ex:
    for k,(d,nd) in enumerate(ex.map(job,items)):
        if nd is not None: out[d]=nd
        if k%25==0: print(k,len(out),flush=True)
dates=sorted(out); np.savez_compressed('ndvi_cenas.npz',dates=np.array(dates),cube=np.stack([out[d] for d in dates]))
print('ok',len(dates))
