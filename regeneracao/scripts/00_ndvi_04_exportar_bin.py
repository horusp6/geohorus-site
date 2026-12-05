import numpy as np, json
from scipy import ndimage
z=np.load('semestres.npz'); keys=list(z['keys']); c=z['cube']
keep=[i for i,k in enumerate(keys) if k>='2017']
K=[keys[i] for i in keep]; C=c[keep]
J=json.load(open('janela.json'))
q=np.where(np.isnan(C),255,np.clip(np.round(C*200),0,200)).astype('u1')
q.tofile('ndvi.bin')
meta=dict(periodos=K,largura=512,altura=512,escala=200,semdado=255,b3857=J['b3857'],b4326=J['b4326'],
  fonte='Sentinel-2 L2A (Copernicus/ESA) via Earth Search (Element 84), mediana semestral do NDVI com máscara SCL',
  cenas=[int(x) for x in [0]])
json.dump(meta,open('ndvi.json','w'),ensure_ascii=False)
a=C[K.index('2017-seca')]; b=C[K.index('2025-seca')]; d=b-a
m=(d>0.15)&(b>0.6); lab,n=ndimage.label(m); sz=ndimage.sum(m,lab,range(1,n+1))
for i in np.argsort(sz)[::-1][:5]:
    yy,xx=np.where(lab==i+1); cy,cx=yy.mean(),xx.mean()
    x=J['b3857'][0]+(cx+.5)/512*(J['b3857'][2]-J['b3857'][0]); y=J['b3857'][3]-(cy+.5)/512*(J['b3857'][3]-J['b3857'][1])
    from pyproj import Transformer; lo,la=Transformer.from_crs(3857,4326,always_xy=True).transform(x,y)
    print(int(sz[i]),'px',round(la,5),round(lo,5), 'serie seca', [round(float(np.nanmedian(C[K.index(k)][lab==i+1])),2) for k in K if k.endswith('seca')])
