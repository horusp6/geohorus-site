# Nascentes potenciais de Messias/AL

Página pública da GEO HORUS (rota planejada: geohorus.com/nascentes-messias/). Mapa interativo das cabeceiras de drenagem candidatas a nascente no município de Messias, Alagoas. Versão 1.1, preliminar: falta a validação de campo.

- `index.html`: a página (mapa em SVG próprio, sem bibliotecas externas).
- `dados.json`: 507 candidatas com as evidências, drenagem modelada, limite municipal, nomes dos rios, estradas, localidades e resultados dos testes.
- `relevo.jpg`, `satelite_seca.jpg`, `umidade_seca.jpg`: fundos do mapa (SIRGAS 2000 / UTM 25S, 10 m).

Método: cabeceiras da drenagem gerada do Copernicus DEM (30 m); confiança pela soma de 3 evidências (terreno convergente, umidade topográfica alta e vegetação mais úmida e verde que o entorno em 26 imagens Sentinel-2 da seca, 2023 a 2026); teste do buffer de 50 m contra anel de controle. Nomes dos rios, estradas e localidades: IBGE, Base Cartográfica Contínua de Alagoas 1:100.000 (2022), com o nome dado ao rio modelado mais próximo.

Não serve para delimitar APP. Responsável técnico: Paulo Santos Neto · GEO HORUS · geohorus.com
