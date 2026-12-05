# Contorno com IA (protótipo)

Ferramenta da GEO HORUS para o site (rota planejada: `geohorus.com/contorno-ia/`). **Ainda não está no ar**: vive no branch `contorno-ia` até o Paulo dizer "pode publicar".

Junta duas ideias de 02–03/12/2026:

1. **Reel do plugin "AI Segmentation" (TerraLab) no QGIS**: a IA contorna objetos na imagem (no vídeo, 25 mil árvores em Miami Beach). O plugin é comercial e roda na nuvem deles.
2. **Post da Agência FAPESP sobre a Visiona (PIPE-FAPESP) e o Monitor da Recuperação do MapBiomas** (pedido P-004 da Seshat): série temporal de índice de vegetação para dizer se uma área em restauração está no ritmo (verde/amarelo/vermelho) e onde vale vistoria.

Aqui: **a IA desenha o contorno no celular → o satélite diz se a área está recuperando.**

## O que faz

- **Contornar**: toque numa mata, capoeira, talhão ou copa. A IA (SlimSAM) devolve o contorno, com área e perímetro geodésicos. Dá para trocar o tamanho (menor/médio/maior), incluir ou tirar pedaços com mais toques, desfazer e baixar KML ou GeoJSON.
- **Achar parecidos**: toque num exemplo (uma árvore, uma palmeira, um telhado) e a IA marca os parecidos na tela, com contagem e área somada. Compara os vetores internos da IA (semelhança de cosseno) e redesenha cada candidato.
- **Está recuperando?**: para o contorno, calcula a mediana semestral do NDVI (Sentinel-2, 2017–2026) dentro da área e numa mata vizinha estável; usa a razão *área ÷ mata* no período seco (set–fev). Semáforo: verde = ≥ 90% da mata ou subindo ≥ 2 pontos/ano (Theil–Sen); vermelho = queda ≥ 20 pontos no último ano ou anos sem subir abaixo de 75%; amarelo = o resto. Opcional: ano de início e meta do plano (curva esperada até 90%).

## Como roda

- Tudo no navegador, sem servidor: `ia.js` é um Web Worker com [transformers.js 3.5.1](https://github.com/huggingface/transformers.js) e o modelo `Xenova/slimsam-77-uniform` (codificador q8, decodificador fp32; ~15 MB baixados do Hugging Face na primeira vez e guardados no cache). A imagem não sai do aparelho.
- Imagem de fundo: Esri World Imagery (tiles com CORS). Uso para visualizar e contornar; **conferir os termos da Esri antes de uso comercial** (ver Limites).
- Série: `dados/ndvi.bin` (20 semestres × 512 × 512, uint8 = NDVI×200, 255 = sem dado) + `dados/ndvi.json`. Gerada a partir de 403 datas Sentinel-2 L2A (Earth Search / Element 84, máscara SCL), grade EPSG:3857 alinhada aos tiles z14 (≈ 9,4 m), num quadrado de ~4,9 km no entorno da ESEC de Murici (AL), área pública.
- `dados/exemplo.json`: exemplo que abre pronto (capoeira de 3,1 ha, 69% → 82% da mata vizinha, "Está recuperando"), gerado pela própria ferramenta.

## Testado (03/12/2026, Chromium, tela de celular 390×800)

- Primeiro toque: ~12 s (baixa o modelo + lê a imagem). Toques seguintes na mesma vista: < 1 s.
- Copa isolada num pasto: 70 m² (menor 56 m², maior 9,2 ha = o pasto todo).
- "Achar parecidos" num pasto com árvores (zoom 18): 26 copas/moitas em ~17 s. Pega a maioria, erra algumas.
- Num celular real o tempo deve ser maior (WASM, sem GPU). Ainda não testado num aparelho.

## Limites (com franqueza)

- **Triagem, não laudo.** NDVI vê "verde", não espécie: capim alto, cana e eucalipto também ficam verdes. O semáforo é a regra única de `/regeneracao/semaforo.js`, a mesma do Monitor de Regeneração. Cana tem queda todo ano (colheita): desde 05/12/2026 o semáforo reconhece o padrão "cai e volta" (2 ou mais quedas e subidas de 15 pontos nos anos secos) e avisa "Parece lavoura" em vez de dar vermelho ou verde.
- **A série só existe no quadrado demo.** Fora dele, o contorno funciona e a série não. Para qualquer lugar, falta um serviço (Google Earth Engine ou Sentinel-2 via STAC num servidor).
- Área < ~0,3 ha tem poucos pixels de 10 m.
- O SlimSAM é a versão leve do SAM: contorno bom em manchas com borda clara, fraco em borda difusa. Não entende texto ("palmeira"); para isso seria o SAM 3 ou Grounding DINO num servidor com GPU.
- Esri World Imagery: imagem atual (data varia), não é a mesma data da série. Para produto pago, avaliar imagem própria (drone), CBERS-4A WPM (2 m, INPE) ou licença.

## Próximos passos sugeridos

1. Testar no celular do Paulo; medir tempo real.
2. Série para qualquer polígono (servidor com GEE) e base de AL (embargos IMA-AL/Ibama, CAR/PRA).
3. Relatório de 1 página em PDF (logo GEO HORUS, RT) e modos PRA/PRADA, TCRA/TAC, condicionante.
4. Palmeiras: comparar o "Achar parecidos" com o fluxo YOLO/NetFlora da pesquisa de palmeiras.
5. Publicar: adicionar a rota `/contorno-ia/` no Worker do site (ele lê a branch `main`).

Responsável técnico: Paulo Santos Neto, geógrafo · GEO HORUS · geohorus.com
