# Demonstrações no site (branch `demos`)

Esta branch guarda páginas de demonstração servidas pelo Worker do geohorus.com (rotas `/inovacar/` e `/raio-x/`),
fora do menu e do sitemap, com `noindex`.

- `inovacar/`: protótipos Solum do InovaCAR (v2 de 09/12/2026). D1 Retifica, D2 Mapa de Consenso, D3 CAR por Recorte.
  O D3 roda a API no navegador (`D3_car_por_recorte/api-estatica-20261223.js`), lendo `dados/recortes/<IBGE>.json`.
  Origem: pasta `CAR - CONCURSO\PROTOTIPOS` (scripts .py, .bat e rasters .tif ficaram de fora).
- `raio-x/`: demonstração do SOLUM Raio-X sem servidor (front v1.16 + `previa-20261223.js`, que responde às chamadas com a
  fazenda de exemplo de `previa-dados.json`). Não consulta órgãos ao vivo.
