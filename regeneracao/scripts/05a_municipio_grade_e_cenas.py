# 05a — grade do município-base (tiles z14 que tocam o município) e busca das cenas Sentinel-2
# Uso: python -I 05a_municipio_grade_e_cenas.py <pasta> (a pasta tem municipio.geojson, malha do IBGE)
import sys, json, math
from shapely.geometry import shape, box
from pystac_client import Client
W = sys.argv[1]
mun = shape(json.load(open(f'{W}/municipio.geojson'))['features'][0]['geometry'])
z = 14; n = 2 ** z; R = 20037508.342789244; s = 2 * R / n
lon = lambda x: x / n * 360 - 180
lat = lambda y: math.degrees(math.atan(math.sinh(math.pi * (1 - 2 * y / n))))
def tile(lo, la): return int((lo + 180) / 360 * n), int((1 - math.log(math.tan(math.radians(la)) + 1 / math.cos(math.radians(la))) / math.pi) / 2 * n)
b = mun.bounds; x0, y0 = tile(b[0], b[3]); x1, y1 = tile(b[2], b[1])
tiles = [(x, y) for x in range(x0, x1 + 1) for y in range(y0, y1 + 1) if mun.intersects(box(lon(x), lat(y + 1), lon(x + 1), lat(y)))]
b3857 = [-R + x0 * s, R - (y1 + 1) * s, -R + (x1 + 1) * s, R - y0 * s]
b4326 = [lon(x0), lat(y1 + 1), lon(x1 + 1), lat(y0)]
G = dict(z=z, x0=x0, y0=y0, nx=x1 - x0 + 1, ny=y1 - y0 + 1, largura=(x1 - x0 + 1) * 256, altura=(y1 - y0 + 1) * 256, b3857=b3857, b4326=b4326, tiles=tiles)
json.dump(G, open(f'{W}/grade.json', 'w'))
print('tiles', len(tiles), 'grade', G['largura'], G['altura'], b4326, flush=True)
c = Client.open('https://earth-search.aws.element84.com/v1')
items = list(c.search(collections=['sentinel-2-l2a'], bbox=b4326, datetime='2017-01-01/2026-12-05', query={'eo:cloud_cover': {'lt': 70}}).items())
from collections import Counter
print(len(items), Counter(i.id.split('_')[1] for i in items), flush=True)
json.dump([i.to_dict() for i in items], open(f'{W}/itens.json', 'w'))
