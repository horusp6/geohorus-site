# 05_conferencia_visual.py: aplica a conferência visual (30/12/2026, Esri World Imagery) dos 20 primeiros trechos.
# Fica só o trecho em que a linha da FBDS coincide com o vale e a faixa está mesmo sem mata. Os outros saem da lista (não do cálculo de área).
# Uso: python 05_conferencia_visual.py <pasta>   (depois do 04; regrava site/dados.js e grava saida/trechos_conferidos.gpkg e saida/conferencia_visual.csv)
import sys, json, csv, geopandas as gpd
W = sys.argv[1]
FORA = {3: 'linha fora do vale: a mata está ao lado', 4: 'linha fora do vale: a mata está ao lado', 9: 'nascente em cima da cana, acima da mata: duvidoso',
        10: 'linha na borda da mata: duvidoso', 11: 'linha na borda da mata, deslocada', 13: 'nascente em cima da lavoura, acima da mata: duvidoso', 17: 'linha ao lado da mata no trecho de cima: duvidoso'}
p = f'{W}/site/dados.js'; d = json.loads(open(p, encoding='utf-8').read()[len('window.DADOS='):-1])
todos = sorted(d['top']['features'], key=lambda f: f['properties']['rank']); assert len(todos) == 20
ok = [f for f in todos if f['properties']['rank'] not in FORA]
csv_ = csv.writer(open(f'{W}/saida/conferencia_visual.csv', 'w', newline='', encoding='utf-8-sig')); csv_.writerow(['posicao_no_calculo', 'lat', 'lon', 'sem_mata_ha', 'situacao'])
for f in todos: q = f['properties']; csv_.writerow([q['rank'], q['lat'], q['lon'], round(q['deficit_ha'], 1), FORA.get(q['rank'], 'confere na imagem')])
for i, f in enumerate(ok, 1): f['properties']['rank_calculo'] = f['properties']['rank']; f['properties']['rank'] = i
d['top']['features'] = ok; r = d['resumo']; r['conferidos'] = len(ok); r['fora_na_imagem'] = len(FORA)
r['top10_conferidos_ha'] = round(sum(f['properties']['deficit_ha'] for f in ok[:10]), 1)
open(p, 'w', encoding='utf-8').write('window.DADOS=' + json.dumps(d, ensure_ascii=False) + ';')
gpd.GeoDataFrame.from_features(d['top']['features'], crs=4326).to_file(f'{W}/saida/trechos_conferidos.gpkg', driver='GPKG')
json.dump(r, open(f'{W}/saida/resumo_app.json', 'w'), ensure_ascii=False, indent=1); print(len(ok), r['top10_conferidos_ha'])
