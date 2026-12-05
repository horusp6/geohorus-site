import math, json, sys
# Uso: python 00_ndvi_01_buscar_cenas.py [lat lon]  (padrão: entorno da ESEC de Murici/AL)
from pystac_client import Client
from pyproj import Transformer
def t(lat,lon,z):
    x=(lon+180)/360*2**z; y=(1-math.log(math.tan(math.radians(lat))+1/math.cos(math.radians(lat)))/math.pi)/2*2**z; return int(x),int(y)
LAT,LON=(float(sys.argv[1]),float(sys.argv[2])) if len(sys.argv)>2 else (-9.255,-35.865)
z=14; cx,cy=t(LAT,LON,z)
x0,y0=cx-1,cy-1; x1,y1=cx+1,cy+1  # tiles x0..x1-1
R=20037508.342789244; s=2*R/2**z
minx=-R+x0*s; maxx=-R+x1*s; maxy=R-y0*s; miny=R-y1*s
tr=Transformer.from_crs(3857,4326,always_xy=True)
lo0,la0=tr.transform(minx,miny); lo1,la1=tr.transform(maxx,maxy)
print(z,x0,y0,(minx,miny,maxx,maxy),(lo0,la0,lo1,la1))
json.dump(dict(z=z,x0=x0,y0=y0,b3857=[minx,miny,maxx,maxy],b4326=[lo0,la0,lo1,la1]),open('janela.json','w'))
c=Client.open('https://earth-search.aws.element84.com/v1')
items=list(c.search(collections=['sentinel-2-l2a'],bbox=[lo0,la0,lo1,la1],datetime='2017-01-01/2026-12-02',query={'eo:cloud_cover':{'lt':70}}).items())
print(len(items))
from collections import Counter
print(Counter(i.properties.get('s2:mgrs_tile') or i.id.split('_')[1] for i in items))
print(Counter(i.datetime.year for i in items))
p=items[0].properties; print({k:v for k,v in p.items() if 'offset' in k or 'baseline' in k})
print(list(items[0].assets.keys()))
json.dump([i.to_dict() for i in items],open('itens.json','w'))
