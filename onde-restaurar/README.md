# Onde restaurar em Alagoas

Mapa de prioridade para recuperar a vegetação nativa em Alagoas, com pesos ajustáveis, ligado aos editais
do mapa de editais (`../mapa-editais/editais.json`). Segue o roteiro da Resolução Conaveg nº 6/2025 (Planaveg).

**Situação:** publicada em `geohorus.com/estudos/onde-restaurar/` (30/12/2026). A rota `/estudos/<pasta>/` serve um HTML por pasta:
`montar.py` junta página, mapa e dados em `estudos/onde-restaurar/index.html` (7 MB). Rodar depois de mexer aqui; não editar o arquivo montado.
Só os editais do tipo restauração entram (o `editais.json` também tem cultura, cidade e renda).

## Arquivos

| Arquivo | O que é |
|---|---|
| `index.html` | Página (CSP só `'self'`, sem script embutido; `noindex` enquanto for prévia) |
| `onde.js` | Lê os critérios, soma com os pesos, pinta o mapa no navegador, ranking e editais por município |
| `leaflet.min.js/.css` | Leaflet 1.9.4 (BSD-2), cópia do cdnjs. sha256 do js: `5c9aecfc30e4564519dbdcddcc53a418227dcc7568e619e9762ddcec7609ed47` |
| `dados/criterios_a.webp` | R = água, G = biodiversidade, B = solo (0–255 = 0–1) |
| `dados/criterios_b.webp` | R = comunidades, G = pixels candidatos × 15 (0–16), B = vegetação nativa |
| `dados/municipio_bioma.webp` | R = índice do município, G = bioma (1 MA, 2 Caatinga), B = candidatos em APP × 15 |
| `dados/resumo.json` | Grade, municípios, totais e fontes |
| `dados/camadas.json` | Limites municipais, UCs, rios principais e comunidades (tirados do mapa de editais) |
| `scripts/gerar_prioridade.py` | Gera todos os `dados/` (menos `camadas.json`) |

Cada pixel das imagens tem ~110 m e guarda a média dos pixels de ~28 m (1/4000°) que são pasto ou lavoura.
As imagens são WebP sem perda: os valores chegam exatos ao navegador.

## Como refazer

```
pip install rasterio geopandas scipy scikit-image pillow
python3 -I scripts/gerar_prioridade.py <pasta_dl> dados/
```

`<pasta_dl>` precisa de: `mun.json` e `munnomes.json` (API do IBGE), `biomas/lm_bioma_250.shp` (IBGE),
`bc100/bc100_al_2022-10-27.gpkg` (IBGE), `ma/MataAtlantica_2a_atualizacao.shp` e
`caa/Caatinga_2a_atualizacao.shp` (dados.mma.gov.br, Áreas Prioritárias 2018) e `base.json` do mapa de editais.
WorldCover e Copernicus DEM são lidos direto da nuvem. Leva ~4 min e ~10 GB de memória.

## Limites conhecidos

- Uso do solo de 2021 (WorldCover). Trocar pelo MapBiomas (via Earth Engine) quando possível.
- Na Caatinga, "campo" do WorldCover inclui caatinga aberta: a área candidata lá é teto.
- APP com as faixas gerais do art. 4º da Lei 12.651/2012, sem área consolidada nem CAR.
- Sem critério de clima (carbono) e sem custo de implantação.
- Pesos ainda não validados com especialistas (o roteiro da Conaveg pede validação participativa).
