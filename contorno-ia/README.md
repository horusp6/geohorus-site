# Contorno com IA

Toque na imagem de satélite e a IA desenha o contorno. Depois, "Está recuperando?" compara o verde da área com uma mata vizinha, ano a ano, em qualquer lugar.

No ar em `geohorus.com/estudos/contorno-ia/` (a rota `/estudos/<pasta>/` do site serve um `index.html` por pasta, por isso tudo vira um arquivo só).

## Pastas
- `fonte/`: `index.html` (tela), `app.js` (mapa, contorno, gráfico), `ia.js` (IA no aparelho), `serie.js` (satélite), `semaforo.js` (regra única, cópia da do Regenera), `exemplo.json`.
- `montar.py`: junta tudo em `estudos/contorno-ia/index.html`. Rodar depois de mexer em `fonte/`. Não editar o arquivo montado.

## Como funciona
- **Contorno**: SlimSAM (`Xenova/slimsam-77-uniform`) com transformers.js 3.5.1 num Web Worker. Nada sai do aparelho.
- **Série**: Microsoft Planetary Computer, API aberta e sem chave. Lista as cenas Sentinel-2 com menos de 60% de nuvem, escolhe o semestre mais seco do lugar (set–fev ou mar–ago), baixa só o recorte de 208 × 208 pixels de até 3 cenas por ano, de 2018 até hoje, perto da mesma data, tira nuvem e sombra (SCL), corrige o +1000 das versões 04.00 em diante e usa a mediana. Mata de referência = NDVI ≥ 0,75 em 80% dos anos, pintada no mapa.
- **Outras entradas**: KML ou GeoJSON do usuário (lido no aparelho), coordenada, posição do celular.

## Testes (30/12/2026, Chromium com tela de Pixel 7)
| Lugar | Resultado |
|---|---|
| Capoeira perto da ESEC de Murici (AL) | 61% para 85% da mata, "Está recuperando". A conta antiga (403 datas) dava 78% para 85% no mesmo período |
| Mata em Murici | 98%, "Já parece mata" |
| Cana em São Miguel dos Campos (AL) | "Cai e volta: lavoura ou pasto" |
| Pasto em Araras (SP) | Sobe, mas oscila: a regra única dizia "Está recuperando" e aqui vira "Subindo, mas oscila muito" |
| Área aberta em Rondônia | 94% para 50%, "Sem sinal de recuperação" |
| Caatinga (AL) e mar | "Não achei mata para comparar" |

De 14 a 44 s por área, uns 10 MB. Primeiro contorno em ~11 s (baixa ~25 MB). Se o servidor da IA (Hugging Face) responder 429, a página tenta 4 vezes e depois avisa. **Não testado em celular de verdade.**

## Limites
Triagem, não laudo. NDVI não separa espécie; a mata vizinha pode ser eucalipto ou pomar; na Caatinga não serve; área abaixo de ~0,3 ha tem poucos pixels. Depende de serviço gratuito de terceiros, que pode ficar fora do ar. Esri World Imagery: conferir os termos antes de uso pago.
