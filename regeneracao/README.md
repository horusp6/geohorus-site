# Regenera (prévia)

Ferramenta da GEO HORUS para **diagnosticar** e **acompanhar** áreas em recuperação (APP, PRAD, PRA) a partir de satélite e bases abertas. No ar em `geohorus.com/regeneracao/`, como prévia (sem entrar no Google nem no menu do site). O site serve direto da branch `regeneracao`. Nasceu com o nome “Monitor de Regeneração”.

## Por que existe

Os métodos usuais de diagnóstico e acompanhamento de áreas em recomposição dependem quase só do que o técnico observa e digita em campo; o satélite entra como imagem de fundo. Esta ferramenta testa o caminho complementar: **calcular automaticamente, com bases abertas, os critérios que dá para medir de longe** (limiares do roteiro da Embrapa, Documentos 373, 2021) e acompanhar a área por série temporal, deixando para o campo só o que só o campo vê.

## O que faz

1. **Escolher a área**: 3 exemplos prontos, desenhar no mapa, ou abrir KML/GeoJSON (o arquivo não sai do navegador).
2. **Diagnóstico**: pré-classificação do potencial de regeneração (alto/médio/baixo) e estratégia sugerida.
   - Satélite: cobertura com verde de mata no seco, distância à mata nativa (mediana dos pedaços da área, com a parte até 200 m, de 200 a 600 m e além), solo à mostra no seco.
   - Campo (opcional, na própria tela): regenerantes/ha, nº de espécies, invasoras, solo. A classe final é a mediana das classes dos critérios preenchidos, arredondada para baixo (conservadora).
   - Contexto: APP modelada (30 m de córrego, 50 m de nascente, declive > 45°), declividade, cobertura de árvores em 2000, mata perdida 2001–2024 (e quanto depois de 22/07/2008), mata no entorno de 200 e 600 m, cobertura ESA 2021, fogo MODIS.
3. **Acompanhamento**: verde da área ÷ mata vizinha por semestre (Sentinel-2, 2017–2026), semáforo com início e meta (regra única em `semaforo.js`, a mesma do Contorno com IA, que reconhece lavoura que cai e volta), radar Sentinel-1 (estrutura, atravessa nuvem), alertas (queda brusca, perda Hansen **cruzada com o Sentinel-2**, APP sem recomposição).
4. **Relatório**: PDF de uma página e GeoJSON com os resultados.

## Dados (`dados/`)

Tudo numa grade EPSG:3857 de 512 × 512 (≈ 9,4 m) no quadrado demo de ≈ 23 km² no entorno da ESEC de Murici (AL), área pública. Nenhum imóvel identificado.

| Arquivo | Conteúdo | Fonte |
|---|---|---|
| `ndvi.bin` | 20 semestres × NDVI×200 | Sentinel-2 L2A (Earth Search), mediana semestral, máscara SCL (mesma série do Contorno com IA) |
| `s1vh.bin` | 20 semestres × (VH dB + 30)×8 | Sentinel-1 RTC (Planetary Computer), mediana semestral |
| `base.bin` | wc, tc2000, perda, declive, elev, app, mata, dist, rios | ESA WorldCover 2021; Hansen GFC v1.12; Copernicus DEM GLO-30 (drenagem D8, limiar 0,5 km²) |
| `radar_fogo.json` | metadados S1 e anos com fogo | MODIS MCD64A1 v6.1 (nenhuma cicatriz no quadrado em 2017–2026) |
| `exemplos.geojson`, `ucs.geojson` | 3 áreas de exemplo, todas dentro da ESEC (terra pública); limite da ESEC | gerados pelos scripts; CNUC/MMA |

### Caso real (`dados/prad/`, abre com `?janela=prad`)

PRAD executado por Paulo Santos Neto (APP de riacho e de três nascentes, antiga área de cana, plantio concluído em 2023), publicado com autorização do proprietário. Só o polígono do PRAD, sem o limite do imóvel nem nomes. Polígono digitalizado do mapa do projeto (UTM SIRGAS 2000 24S; área conferida com a do projeto, diferença < 1 %). Mesmas bases e mesma grade (janela z14 x=6500-6501, y=8676-8677), mais uma foto de drone de 10/2023 sem metadados.

O que o caso mostra: o Sentinel-2 de 10 m ainda não separa as mudas de 2023 do capim (curva estável, semáforo "inconclusivo"), e a imagem Esri de alta resolução neste ponto é de 2013 em todas as versões do Wayback. É o caso em que o campo e o drone confirmam o que o satélite ainda não vê; a série fica como linha de base.

Para gerar outra janela: `00_ndvi_01_buscar_cenas.py <lat> <lon>` e depois os demais scripts na mesma pasta (os tiles de WorldCover, Hansen e DEM saem da latitude e longitude).

Scripts em `scripts/` (rodar com `python -I script.py <pasta>`): `00_ndvi_*` (série NDVI, do Contorno com IA), `01_bases_estaticas.py`, `02_radar_e_fogo.py`, `03_exemplos_e_vetores.py`.

**Base testada e descartada:** altura de dossel Meta/WRI 1 m (Tolan et al., 2024). Nesta área marca 0 m em boa parte da mata fechada visível na imagem; ficou fora para não induzir erro.

## Município-base: Murici (AL) inteiro (`dados/municipio/`)

O estudo completo roda em qualquer ponto do município de Murici (418 km², malha IBGE 2025). Os dados ficam em 103 tiles z14 (256 × 256 px, ~9,4 m) em `dados/municipio/t/`, um arquivo gzip por tile e por tipo: `_b` bases (9 camadas), `_n` NDVI semestral (20), `_s` radar VH (20, a ~19 m), `_e` EVI anual (10, a ~19 m), `_i` SAVI, NDMI, NDRE e BSI do período seco de cada ano (4 × 10, a ~19 m) `_a` altura do dossel 2019 (GLAD/UMD, a ~19 m) e, só nos 18 tiles da serra, `_h` com o que passa de 510 m de altitude. O navegador escolhe o bloco de 2 × 2 tiles (~4,8 km) em volta do polígono e baixa só ele (~4 MB). Área maior que isso, ou fora do município, cai no diagnóstico só pelas bases oficiais. Índice: `dados/municipio/indice.json`.

Para gerar outro município: `scripts/05a` (grade e cenas, a partir de `municipio.geojson`), `05b` (NDVI e EVI de cada data Sentinel-2), `05c` (radar Sentinel-1 e fogo MODIS), `05e` (semestres e anos), `05d` (WorldCover, Hansen, DEM, drenagem, APP, mata de referência), `05g` (índices extras do seco), `05h` (altura do dossel), `05f` (corta os tiles) e `05i` (altitude acima de 510 m, que não cabe na camada de 8 bits). Em Murici: 534 datas Sentinel-2 e 378 passagens Sentinel-1, cerca de 55 minutos numa máquina de 4 núcleos, ~190 MB de tiles. `florestas_publicas.geojson` é o Cadastro Nacional de Florestas Públicas 2025 (Serviço Florestal Brasileiro) recortado no retângulo do município.

## Ferramentas da tela (`ferramentas.js`)

- **Mapas e camadas**: painel fixo com 4 mapas de fundo e as camadas por grupo (vegetação e satélite, água e APP, limites e situação legal, meio físico da área), cada uma com legenda. NDVI e os outros índices têm seletor de ano. CAR (contorno dos imóveis, consulta ao vivo ao SICAR), hidrografia e UCs do IBGE só no município-base; nunca na janela do caso real.
- **Desenho** (Leaflet-Geoman): polígono, retângulo, linha (vira faixa de largura escolhida, ex.: 30 m de APP) e ponto (vira círculo, ex.: 50 m de nascente); editar cantos, mover e apagar. Editar refaz o estudo. Abre KML, KMZ e GeoJSON.
- **Classes dentro da área**: água, construído, solo exposto, lavoura (verde que cai e volta), pasto, regeneração inicial, intermediária e mata, em hectares e em hectares dentro da APP modelada. Regra: NDVI do seco 2024–2025 em relação à mata de referência do bloco, série do seco desde 2017 e altura do dossel.
- **Estágio e índices**: pergunta o estágio (ou estima) e mostra os índices indicados para ele, área contra mata vizinha por ano: solo exposto → BSI, SAVI, NDVI; pasto → SAVI, NDMI, NDVI; inicial → SAVI, NDRE, NDVI; intermediária e avançada → EVI, NDRE, NDMI.
- **Correlação**: r de Pearson entre a altura do dossel (2019) e cada índice do seco de 2019, nos pixels com vegetação do bloco.
- **Desmatamento e alertas**: MapBiomas Alerta (WMS público), PRODES Mata Atlântica por ano e acumulado até 2000 (INPE/TerraBrasilis, WMS) e Hansen. DETER não cobre a Mata Atlântica.
- **Mapas no relatório**: o PDF monta sozinho os mapas da área (satélite, elevação com relevo sombreado, declividade em classes da Embrapa, uso do solo, estágio, APP e drenagem, NDVI, altura do dossel, Hansen, PRODES + Alerta, solos, geologia, geomorfologia, vegetação original), com escala e norte.
- **Projeto**: questionário curto (objetivo, gado, fogo, capim, trator, recurso), método sugerido por classe (editável) e desenho esquemático no polígono: linhas de plantio em nível, mudas de enriquecimento, núcleos, cerca e aceiro, com hectares e número de mudas. Entra no PDF e no GeoJSON.
- **Campo**: sorteia parcelas de vistoria dentro da área, distribuídas pelas classes (proporcional aos hectares, sem sobreposição), com subparcelas aninhadas no canto sudoeste (exemplo: parcela 10 × 50 m para árvores com DAP ≥ 5 cm; R3 5 × 5 m regenerantes ≥ 1 m; R2 2 × 2 m plântulas de 30 cm a 1 m; R1 1 × 1 m cobertura de capim e solo). Tamanho da parcela ajustável: a norma não fixa o tamanho, que deve ser justificado. Baixa KML (Google Earth, Avenza, QField) e ficha de campo em PDF com mapa e coordenadas. As contagens digitadas viram regenerantes/ha, número de espécies e % de invasoras e preenchem os critérios de campo do Diagnóstico.
- **Ida a campo com o celular** (`ida-campo`, `campo.html`, `campo-comum`, `campo-sw.js`): na aba Campo, "Montar o roteiro de campo" escolhe os pontos que o satélite não resolve (parcelas, solo, água a confirmar, trecho inclinado com pouca cobertura, perda de mata, mata de referência, foto fixa). O roteiro vai para o celular por link (dados depois do `#`, não passam por servidor), arquivo ou direto no mesmo navegador. A página `campo.html` abre sem internet (service worker), guarda tudo em IndexedDB (`geohorus-campo`) e tem GPS, mapa próprio, fichas, caminhada da ponta da bota, perguntas da área e fotos. A volta é um `.zip` (coleta.json, pontos.geojson, pontos.csv, fotos) ou o mesmo navegador (`#coleta=`). Antes de usar, a tela mostra o que estava e o que o campo diz, linha por linha. Entram: critérios de campo, perguntas e ameaças do PRAD, tabela de parcelas, espécies vistas, fotos, e a seção "Vistoria de campo" do PRAD. A cobertura observada em cada ponto mede o acerto das classes de satélite. Vale em qualquer lugar do Brasil; fora do município-base as parcelas são ao acaso, sem classe. Dois celulares podem usar o mesmo roteiro (as coletas são juntadas). Mudou arquivo da página de campo: trocar a data no nome, a lista e a `VERSAO` do `campo-sw.js`. Fontes das fichas: `FONTES` em `campo-comum`.
- **PRAD completo** (aba Relatório): gera no navegador um PRAD no modelo do Termo de Referência do PRAD Completo da IN Ibama nº 14/2024 (Anexo II), com quadro de atendimento ao TR e ao art. 17. Usa o que a plataforma mediu (classes, relevo, APP modelada, perda florestal, bases oficiais, parcelas e contagens de campo) e o que o técnico preencher. Inclui memorial descritivo em SIRGAS 2000 / UTM (vértices, azimutes, distâncias), cenário ambiental sugerido (art. 7º) e Termo de Referência pela matriz do Anexo I, unidades de projeto e métodos (art. 22), lista-base de espécies, manutenção, plano de contingência, indicadores com linha de base e metas, cronograma físico semestral com as datas dos relatórios, orçamento com memória de cálculo e até 12 pranchas A4 em paisagem com grade UTM, norte, escalas, legenda e carimbo. Clima: NASA POWER (climatologia 2001–2025); bacias: ottobacias do IBGE. Os dados do formulário ficam só no navegador, com a área aberta (`minhas.js`). O enquadramento final é sempre do Ibama.
  - **Perguntas da área e espécies por local** (no formulário do PRAD): 20 perguntas de vistoria (histórico, regenerantes, invasoras, solo, encharcamento, ambiente, trator, recursos), todas opcionais. As respostas definem o método de cada classe pelas regras de Skorupa et al. (2021, Embrapa Documentos 373), com apoio de Holl e Aide (2011), Chazdon e Guariguata (2016), Crouzeilles et al. (2017), Reis, Bechara e Tres (2010) e Durigan et al. (2011). A lista de espécies parte das árvores, arbustos e palmeiras nativas da Flora e Funga do Brasil para a UF da área (dados/flora/, gerados por scripts/07_flora_nativas_por_uf.py), filtra por bioma e vegetação de referência do IBGE e pontua pelos registros do GBIF a até ~15 e ~50 km; preferência para as espécies já usadas nos PRADs da GEO HORUS e no máximo 3 por gênero. speciesLink fica para depois (exige conta e chave de acesso).
- **Viveiros credenciados** (aba Relatório e PRAD): produtores de mudas inscritos no RENASEM (MAPA, consulta pública), os do estado e os mais perto da área, por distância até a sede do município. Pessoa física aparece sem nome nem CPF (LGPD). Telefone só de empresa fora do MEI, buscado na hora nos dados públicos do CNPJ (Receita Federal, via BrasilAPI), sem guardar. Dados em `dados/viveiros/` (scripts/08_viveiros_renasem.py). Nesta versão: Alagoas; os demais estados entram na próxima carga.
- **Fotos da área** (botão de câmera no mapa): foto do celular (GPS e bússola do aparelho) ou do computador (GPS, direção e data do EXIF; sem GPS, marca-se no mapa). No mapa, ponto com cone na direção da foto; o clique mostra a foto, a data, a coordenada e o azimute (editável). Ficam só no navegador (IndexedDB). As fotos dentro da área entram no PRAD como registro fotográfico.
- **Solo (MapBiomas Solo)** (Diagnóstico, painel de camadas e PRAD): estoque de carbono orgânico 0–30 cm, argila/areia/silte, textura e profundidade até as pedras, a 30 m, com a leitura do que muda no método (solo arenoso, argiloso, pedregoso) e o carbono da mata vizinha como referência. No PRAD entra na caracterização do solo, como indicador de monitoramento (linha de base de carbono) e nas referências. Só no município-base: roteiro do Earth Engine em `scripts/09_GEE_mapbiomas_solo.js` (tenta a Coleção 4 e cai para a 3) e conversão para os tiles em `scripts/09b_solo_para_tiles.py`. Estimativa por modelo: não substitui a análise de solo.
- **Simular plantas** (aba Projeto, depois de desenhar): cada muda vira um ponto com espécie sorteada da lista do local, em linhas alternadas de preenchimento e diversidade (Pacto pela Restauração da Mata Atlântica, 2009); copas por ano (ilustrativas) e cobertura de copa estimada; lista de mudas por espécie com 10% de replantio (CSV). `plantas.js`.
- **Minhas áreas** (`minhas.js`, tela inicial): guarda no navegador (localStorage, chave `geohorus-areas`) as áreas desenhadas ou abertas, com nome, estágio, respostas de campo, parcelas, parâmetros do projeto, cerca e formulário do PRAD. Depois de guardada, o que muda na área é salvo sozinho. As 3 últimas áreas não guardadas ficam na lista como recuperação. Exemplos prontos não entram. "Baixar minhas áreas" gera um JSON (`tipo: regenera-minhas-areas`, `versao: 1`) e "Abrir cópia" junta com o que já existe, sem passar por cima; o arquivo é conferido campo a campo (geometria, limites, opções conhecidas; até 200 áreas, 20 mil cantos por área e 8 MB). Fotos não vão na cópia. Cada área tem as próprias respostas: ao trocar de área, só o responsável técnico passa para o próximo PRAD; o resto do último PRAD só entra a pedido.
- **PRAD em Word** (`docx.js`): o mesmo texto do PDF (`textoPRAD`) em .docx editável, com títulos no estilo do Word, sumário, listas, tabelas e um mapa por página em paisagem. Montado no navegador, sem biblioteca, com o gravador de zip de `kml.js`. No Word, as páginas do sumário aparecem depois de "Atualizar campo".
- **KMZ** do diagnóstico (área, estágio, APP modelada, mata de referência, mata perdida, solo, parcelas, fotos) e do projeto (métodos, linhas em nível, mudas, cerca/aceiro, plantas simuladas): vetores como Placemarks e camadas de pixel como GroundOverlay, montado no navegador. `kml.js`.
- **Viveiros na aba Projeto**: botão "Procurar viveiros" com município, distância até a área, telefone e e-mail públicos do CNPJ (empresa fora do MEI) e link para procurar o site.

## Bases oficiais no diagnóstico (`bases.js`)

Funciona em qualquer lugar do Brasil, também fora do quadrado da prévia (aí sai só esta parte). O navegador consulta na hora, por WFS, só o recorte do polígono:

- IBGE (geoservicos.ibge.gov.br): biomas 2025, solos, geomorfologia e vegetação (BDiA 1:250 mil), hidrografia (BC100 do estado, senão BC250 2025), unidades protegidas (BC250 2019), terras indígenas e territórios quilombolas (2022).
- Serviço Geológico do Brasil (geoservicos.sgb.gov.br): litoestratigrafia e geodiversidade 1:1 milhão, domínios hidrogeológicos, cartas de suscetibilidade a deslizamento e inundação.
- SICAR (geoserver.car.gov.br): só a camada pública de imóveis. A ferramenta conta imóveis, situação e sobreposição, sem mostrar código nem contorno. APP e Reserva Legal declaradas não são públicas no WFS: vêm do download do imóvel no SICAR.

Cada tema ganha um selo (favorável, atenção, restritivo) por regras simples, escritas em `bases.js` (por exemplo: solo distrófico pede adubação; Neossolo Litólico é raso; rio oficial a menos de 30 m indica APP, Lei 12.651/2012, art. 4º; UC a até 3 km, Res. CONAMA 428/2010). As escalas são regionais: orientam a vistoria, não substituem levantamento.

## Leitura no padrão do MapBiomas

Adapta os 3 critérios do Monitor da Recuperação do MapBiomas (factsheet de 23/10/2025, doi:10.58053/MapBiomas/JT6U7G): classe atual, transição de uso desde o ano do compromisso e ΔEVI (abaixo de −0,1 negativo, de −0,1 a 0,1 estável, acima de 0,1 positivo). Em Murici, a classe atual e a transição vêm do mapa oficial da Coleção 11 (`mapbiomas-20261231.js`, tiles `_m` gerados por `scripts/10_mapbiomas_col11.py`: cobertura de 1985, 2008 e 2017 a 2025, vegetação secundária de 2017 a 2025) e o resultado segue a tabela de combinações do factsheet (p. 8). A combinação "ΔEVI inconclusivo, transição inconclusiva, classe aceita" aparece lá duas vezes, com resultados diferentes; aqui ela sai como inconclusiva. "Sem transição" concorre com as outras transições por área, ponto que o factsheet não detalha. Fora de Murici, a classe vem do ESA WorldCover 2021 e a transição fica sem dado. Diferença que continua: o EVI vem do Sentinel-2 (10 m, média anual, `scripts/00_evi_anual.py`, `dados/evi_anual.*`) em vez do Landsat. A mais: o ΔEVI da mata vizinha no mesmo período, para separar o efeito de um ano mais chuvoso.

## Limites (com franqueza)

- Triagem para decidir onde ir a campo, não laudo. NDVI vê "verde", não espécie: capim alto, cana e eucalipto também ficam verdes.
- 10 m não vê muda pequena nem conta regenerantes; por isso esses critérios ficam para o campo.
- APP modelada no MDE de 30 m (de superfície), não é a hidrografia oficial. Mata de referência estimada.
- Os limiares "verde de mata no seco" (≥ 85% da mata vizinha) e "solo à mostra" (NDVI seco < 0,30; ≤ 10% alto, ≤ 50% médio) são aproximação nossa dos critérios do roteiro, **sem validação de campo ainda**.
- MODIS (500 m) é grosso para áreas pequenas.

## Para escalar

Qualquer polígono do Brasil via Google Earth Engine; MapBiomas (cobertura 1985–2024, Fogo, vegetação secundária) e Alerta; CAR/SICAR e embargos públicos; validação com drone e parcelas (protocolos estaduais do PRA).

Responsável técnico: Paulo Santos Neto, geógrafo · GEO HORUS · geohorus.com

- Os `.js` alterados em 23/12/2026 têm a data no nome porque o site guarda `.js` por um dia. Mexeu num deles: salve com data nova e troque no `index.html`.
