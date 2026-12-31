# Mapa de comunidades e editais de restauração

Página pública da GEO HORUS (rota planejada: geohorus.com/mapa-editais/). O Worker do site busca estes arquivos na branch `main` e serve cada um com o tipo certo.

- `index.html` + `app-AAAAMMDD.js` (hoje `app-20261226b.js`; as versões de 22 a 26/12 foram apagadas em 31/12/2026): a página (Leaflet 1.9.4 pelo cdnjs). O Worker guarda .js por 24h e ignora `?v=`: ao mudar o código, renomeie o arquivo com a data e troque o `<script src>` no index.html.
- `base.json`: contorno dos estados, biomas, semiárido, terras indígenas e as comunidades.
- `editais.json`: editais e listas oficiais de municípios. **É o único arquivo da conferência de 15 em 15 dias.** Edital com prazo vencido some da página sozinho no dia seguinte ao prazo.
- Ao abrir, um pop-up pergunta o que a pessoa quer ver (terras indígenas, quilombos, assentamentos, reservas/territórios tradicionais ou tudo), o estado, se quer só lugares com edital aberto e se quer as camadas ambientais. Nada de pontos é desenhado antes dessa escolha. A escolha fica salva no navegador.
- Busca: ignora acento, maiúscula, hífen e letra dobrada; aceita as palavras em qualquer ordem; acha também pelo povo (TIs), pelo estado e por palavras do tipo (aldeia, tribo, quilombo, assentamento, resex). Sugere "Ir para <município>" e leva o mapa até o resultado.
- Botão "Editais cadastrados" no mapa abre a lista completa (e os encerrados há pouco). O selo "Última atualização" mostra a data mais recente entre `editais.json` (atualizado) e `base.json` (atualizado_base).
- Link direto (o pop-up não aparece): `?edital=<id>` (id de editais.json), `?edital=abertos`, `?uf=AL`, `?tipos=I,Q` (A, Q, T, I), `?q=nome`, `?editais=1` (abre a lista).
- `uf/<UF>.json`: vegetação, rios, nascentes, municípios com indicadores, UCs e áreas prioritárias de cada estado, baixados só quando o mapa chega no estado.

Dados públicos (Brasil, 27 estados): Incra (SIPRA 03/2026 e Acervo Fundiário, cópia de 08/2026 no Internet Archive), Fundação Cultural Palmares (04/2025), IBGE Censo 2022 (territórios quilombolas), MMA/CNUC 08/2025, FUNAI 06/2025 via IPEA, MapBiomas Coleção 11 (2025), IBGE (malha, biomas, vegetação 1:250.000 e BC250 nos estados com camada detalhada), MMA (áreas prioritárias), SUDENE (semiárido) e FBDS (municípios do Recaatingar). Sempre leia o edital oficial antes de montar uma proposta.

Responsável técnico: Paulo Santos Neto, geógrafo · GEO HORUS · geohorus.com

## 13/12/2026
- Editais com `"mapa": false` (prêmios e chamadas sem recorte de território, como SOS Clima do CNPq, Prêmio MapBiomas e COOPERAMAIS) aparecem só na aba Editais do Radar, não no mapa.
- `?embed=1`: modo moldura, usado pela aba **Mapa** do Radar (esconde a barra da marca e mostra o botão "Tela cheia").
- Botão **Compartilhar** copia o link do recorte que está na tela (estado, grupos, edital, busca). Na aba Camadas, texto de **como citar**.
- Prévia para WhatsApp/LinkedIn: `img/mapa-editais-og.jpg` (jsDelivr, fixada no commit). A camada "Municípios do Recaatingar" some quando o edital sai da lista.

## Versão Europa (13/12/2026)

- `europa.html` + `europa.js` + `europa.json` (98 KB): mapa simples dos 27 países da UE, cor = % da área terrestre protegida (Eurostat SDG_15_20, 2024; Natura 2000 + áreas nacionais), meta de 30% da UE. Clique no país mostra o número. Lista de chamadas vem de `../radar/internacional.json` (área `eu` ou `int`; prazo vencido some sozinho).
- Contorno dos países: Eurostat/GISCO NUTS 2021 nível 0, 1:20 milhões (via eurostat/Nuts2json). Para atualizar o número de um país, trocar `prot` em `europa.json`.
- 15/12/2026 (branch `claude/europa-melhorias`): o JS virou `europa-20261215.js` (`europa.js` velho apagado em 25/12/2026). Novidades:
  - Cores divergentes com corte na meta de 30% (laranja abaixo, verde acima; classes 20/25/30/35).
  - Projeção de áreas iguais ETRS89-LAEA (EPSG:3035), fórmulas elipsoidais de Snyder, conferida com pyproj (erro < 1 cm). Leaflet com CRS próprio; `enquadrar()` mede na projeção.
  - Quadro de Açores, Madeira e Canárias (`ilhas` em `europa.json`, GISCO 1:10 milhões, LAEA própria centrada em 33N 22W).
  - Clique no país: chamadas só daquele país (campo `paises` em `internacional.json`), programas Interreg (`interreg` em `europa.json`: Cohesion Open Data njgb-mwca + site de cada programa B/D), página do LIFE por país, pontos de contato do Horizonte e botão de compartilhar (`?pais=PT`).
  - Países associados ao Horizonte Europa (`associados`, lista da CE v4.2 de 07/10/2026) em azul-acinzentado e clicáveis.
  - Cartões das chamadas com valor, quem pode, financiador, dias que faltam, Google Agenda e .ics; `em_breve` com `abre` vencido vira "Aberta" sozinho.
  - Camada de habitats/Natura 2000 da EEA: não feita, os serviços da EEA estavam fora do ar ("Temporary disruption") em 15/12.
- `?lang=pt|en` e `?embed=1` (dentro do Radar some o cabeçalho). No Radar, a aba Mapa aparece em Brasil e Europa; América do Norte ainda não tem mapa.
- Situação do plano nacional de restauração por país ficou de fora: não há lista oficial atualizada de quem entregou.

## Pedidos do Paulo (13/12/2026, noite)

- Busca acha estado (nome ou sigla) e qualquer município do Brasil (`municipios.json`, 5.571 sedes do IBGE via kelvins/municipios-brasileiros, MIT; carrega só quando a pessoa clica na busca). Município sem comunidade: o mapa vai até a sede.
- Começa limpo: só terras indígenas e territórios tradicionais; nascentes desligadas (o "Camadas ambientais" do pop-up não liga mais nascentes). Preferência salva mudou de chave (`gh-mapa-editais4`), então quem tinha nascentes ligadas começa limpo.
- Fundo de satélite (Esri World Imagery) com rótulos de lugares e estradas (Esri Reference), atribuição no canto. Na aba Camadas dá pra voltar ao mapa simples de biomas.
- "Colorir municípios por" virou "Potencial de restauração", com os indicadores em grupos.

## 15/12/2026 (pedido do Paulo: "melhorar em todos os sentidos")

- Consertos: o mapa abre enquadrando o Brasil; legenda mostra só os grupos escolhidos; nomes de 32 municípios conferidos com a API de localidades do IBGE; 3 comunidades com estado trocado corrigidas; nome do Paulo saiu do selo do mapa e ficou discreto no rodapé da coluna.
- `editais.json` ganhou o campo `publico` (quem pode propor): `org` associação, ONG, fundação ou cooperativa; `com` grupo comunitário ou família; `pub` órgão público; `prod` produtor rural; `pesq` universidade ou pesquisador; `emp` empresa. Lista vazia = o edital ainda não definiu (aparece sempre). Ao cadastrar edital novo, preencher.
- Filtro **"Quem vai propor?"** na aba Editais e na lista "Editais cadastrados" (também no pop-up da comunidade). Link direto: `?quem=org`.
- Pop-up da comunidade mostra **quantos dias faltam** e **por que o edital aparece ali** (município na lista oficial, estado, bioma ou Brasil todo).
- Edital aberto com prazo tem **"Pôr no Google Agenda"** (link do Google, sem login nosso) e **"Baixar .ics"** (Outlook e celular, com lembrete 7 dias e 1 dia antes).
- **Ficha em PDF** no pop-up: abre a impressão do navegador com uma página A4 da comunidade (dados oficiais, editais abertos e por que servem, para acompanhar, fontes e contato da GEO HORUS). Não usa biblioteca de fora.
- Listas novas em `listas`: `ief05_polo_mariana_mg.csv` (77 municípios, Tabela 01 do Termo de Referência do Edital IEF 05/2026), `acordo_rio_doce_49.csv` (38 MG + 11 ES, Portaria GM/MS 8.091/2025) e `floresta_viva_parnaiba_pi.csv` (23 municípios, Anexo A do Edital Funbio 03/2026). Restaura Rio Doce continua `so_lista` (a bacia inteira não tem lista oficial publicada).
- O robô do Radar agora avisa (issue no GitHub, no máximo 3 por dia) quando uma fonte oficial publica chamada que ainda não está aqui. Nada entra sozinho: conferir e cadastrar à mão.

## 15/12/2026, tarde (Paulo: mapa "muito denso" ao abrir)

- Abre leve: só as comunidades (e o limite das TIs). Semiárido, estradas e tudo de ambiental começam desligados. A preferência salva mudou de chave (`gh-mapa-editais5`), então todo mundo começa leve.
- Pop-up inicial: caixa "Informações ambientais" com cada camada para ligar sozinha (rios, nascentes, vegetação, pasto degradado, áreas embargadas, UCs, áreas prioritárias, semiárido, estradas).
- Camadas novas, servidas direto pelos órgãos (só imagem, nada de dado pessoal):
  - **Pasto degradado**: WMS do LAPIG/UFG, camada `pasture_vigor_col9_s100` (MapBiomas Coleção 9, vigor das pastagens), filtro `MSFILTER=year=2023`. Baixo vigor = degradado. Aparece do zoom 5 em diante.
  - **Áreas embargadas**: ArcGIS do Ibama (PAMGIA), `01_Publicacoes_Bases/adm_embargos_ibama_a` e `adm_embargo_icmbio_a`, pedidas por `export` com cor própria (`dynamicLayers`). Do zoom 7 em diante. Não há clique nem popup: a camada tem nome e CPF/CNPJ de autuados, e o mapa não mostra isso.
  - "Áreas degradadas" de forma geral: não há mapa oficial nacional aberto com esse nome; o PRODES (INPE/TerraBrasilis) não respondeu daqui. Ficou pasto degradado + embargos.
- **Nomes das comunidades** no mapa a partir do zoom 9, sem sobrepor (lugar com edital aberto tem prioridade). Desliga na aba Camadas.
- **Editais nesta área**: caixinha no mapa que junta os editais das comunidades visíveis e muda sozinha ao mover ou aproximar. Clicar num edital filtra as comunidades dele. Aberta no computador, fechada no celular.

## 15/12/2026, fim da tarde (Paulo: faltam os rótulos; mostrar o polígono do território)

- **Nomes das comunidades** agora aparecem a partir do zoom 7 (estado inteiro na tela). A regra de não sobrepor usa a largura real de cada nome, então cabem mais rótulos.
- **"Mostrar o território no mapa"**: botão no pop-up da comunidade quando existe contorno oficial. Desenha o limite em amarelo, aproxima o mapa e mostra de onde veio o contorno. Clicar de novo esconde.
  - Terras indígenas (637): contorno da FUNAI que já estava em `base.json` (`ti`).
  - RESEX e RDS (147 de 195): contorno da UC no `uf/<UF>.json` (MMA/CNUC).
  - Quilombos (512 comunidades certificadas + 58 territórios): IBGE, Censo 2022, Territórios Quilombolas oficialmente delimitados (2ª apuração, 22/12/2023), em `territorios.json` (495 territórios, simplificados a ~50 m, baixado só no 1º clique). O ponto da comunidade cai dentro do território (ou tem o mesmo nome no mesmo estado).
  - Assentamentos ainda sem contorno: o Acervo Fundiário do Incra está fora do ar e a cópia do Internet Archive não respondeu hoje.
- Campo novo em `base.json`: 13º item de cada linha = chave do contorno (`ti:<n>`, `uc:<n>`, `tq:<COD_TQ>`) ou 0. Gerado por `ferramentas/poligonos.py` (explica tudo no topo; precisa de pyshp e shapely).
- `?debug=1` deixa o mapa acessível ao teste automático (`window.__mapa`); não muda nada para quem visita.

## 15/12/2026, noite: tipos de edital

- Campo opcional `tipos` em `editais.json`: `restauracao`, `cultura`, `social`, `renda` (sem o campo = `restauracao`). Explicação em `_tipos`.
- Pop-up inicial ganhou "Tipos de edital" (restauração vem marcado; os outros o usuário marca). A barra das listas de editais ganhou o seletor "Tipo" ao lado de "Quem vai propor?". Link direto: `?tipo=cultura,social`.
- O filtro de tipo vale para tudo: "só lugares com edital aberto", caixa "Editais nesta área", pop-up do ponto, ficha e listas.
- Editais novos: Fundo Brasil Territórios de Direitos (até 15/02/2027), Fundo Brasil Labora 2027 (até 05/02/2027) e Certificação de Ponto de Cultura (contínua). `coopmais` = renda; `fmais` = restauração + renda.
- JS = `app-20261215e.js` (`app-20261215d.js` fica 1 dia por causa do cache; `15c` apagado).

## 15/12/2026, noite: prefeituras (Paulo: "coloque prefeituras também e tudo que prefeitura pode participar")

- Novo código em `publico`: `pref` = prefeitura ou consórcio de municípios. `pub` passou a ser só órgão público estadual ou federal.
- "Quem vai propor?" ganhou **Prefeitura** nas listas e também no pop-up inicial (`#w-quem`). Link direto: `?quem=pref`.
- Edital só para poder público (`publico` só com `pref` e/ou `pub`) não aparece no pop-up das comunidades, na caixa "Editais nesta área" nem na ficha, a não ser que a pessoa escolha Prefeitura ou Órgão público. Na aba Editais ele aparece sempre, sem o botão "Ver comunidades".
- Pop-up do **município** (clique no município com o estado carregado) mostra "Editais para a prefeitura". Ao ir para um município pela busca, abre um balão na sede com os mesmos editais. Bioma do município = o mais comum entre as comunidades dele; se não houver comunidade, edital com recorte de bioma aparece com aviso para conferir.
- JS = `app-20261215f.js` (`app-20261215e.js` e `app-20261215d.js` ficam 1 dia por causa do cache).
- Tipo novo `cidade` = "Cidade e gestão pública" (iluminação, defesa civil, saneamento, planejamento urbano). Escolher Prefeitura no pop-up inicial marca esse tipo junto.
- Dados (conferidos em 15/12/2026): `pref` marcado em ReVerdeAr (Edital Ibama 22/2026, item 4.1-I-c), Fundeci 01/2026 (item 4.1) e Prêmio MapBiomas. 13 itens novos para prefeitura: abertos `fepcaixa-ip26` (até 25/01/2027) e `carnavalba27` (só BA, até 20/12/2026); contínuos `fundoclima-urbano`, `s2id-defesacivil`, `paa-adesao`, `mapa-turismo`, `sinapir-adesao`; para acompanhar `adaptacao-mcid` (⚠️ 2ª seleção anunciada, chamada não conferida), `pnab-ciclo2`, `fnma-municipios`, `novopac-selecoes`, `funasa-saneamento`, `equipadh`.
- Não conferidos (site bloqueia acesso automático): Edital BDMG Municípios 2027, Fundo Socioambiental CAIXA e Prêmio AMM de Boas Práticas.

## 15/12/2026, fim da tarde: informações ambientais no Brasil todo + RJ e ES

- Rios: serviço WMS do IBGE (BC250 2025, `CCAR:BC250_2025_hid_trecho_drenagem_l`) em todo o Brasil, a partir do zoom 8. Vegetação: WMS do IBGE (Base Contínua de Vegetação, `BDIA:gpc_vege`) a partir do zoom 7, com link para a legenda do IBGE. Nos estados com camada própria (AL, PB, PE, SE; vegetação também PA) a nossa fica por cima.
- Áreas prioritárias do MMA (2ª atualização, 2018) agora nos 27 estados: geradas dos shapes oficiais do MMA (dados.mma.gov.br, conjunto `areas_prioritarias`: Amazônia, Caatinga, Cerrado/Pantanal, Mata Atlântica, Pampa e Zona Costeira e Marinha), recortadas por estado, simplificadas a ~200 m. Mata Atlântica, Pampa e ZCM têm a ação em código: traduzida pelas listas oficiais de ações do MMA. "rec" = a ação principal é recuperação de áreas degradadas.
- Nascentes estimadas continuam só em AL, PB, PE e SE (o ponto de início de drenagem do IBGE não está publicado no serviço).
- Editais: Cultura Presente ao Vivo e a Cores (SECEC-RJ, até 29/01/2027), Reflorestar ES (acompanhar), BNDES Territórios da Restauração: Bacias Resilientes (acompanhar).
- JS = `app-20261215g.js` (`f`, `e` e `d` ficam 1 dia).

## 15/12/2026, noite: Sul (PR, SC, RS)

Só o editais.json mudou (60 editais; JS continua app-20261215g.js).
- Abertos: IAT/PR curso de coleta de sementes nativas para OSC (até 19/02/2027), Audiovisual RS editais 43 e 44/2026 (até 14/01/2027), BRDE Nexus (até 17/12/2026).
- Acompanhar: PSA do Arroz RS (edital novo prometido em out/2026 ⚠️ não achado), Desenvolve RS Rural indígenas e quilombolas (última chamada 2025 ⚠️), SC Rural 2 (1ª etapa fechou 24/10/2026; fonte reproduzida no Agrolink ⚠️).
- Não achado aberto: PIC/SC (só notícia de 2023), Profice/PR 2026-27 (a edição de 2025 abriu em novembro), LIC/RS (último edital de 2026 já tem resultado), TrilhaRS (fechou 15/12/2026).

## 15/12/2026, noite: Norte (PA, AM, AC, RO, RR, AP, TO)

Só o editais.json mudou (64 editais).
- Aberto: Amabio 002/2026 do Banco da Amazônia (Amazônia Legal, até 18/12/2026, edital em PDF conferido).
- Contínuos: Mapa Cultural do Pará e do Ceará (os editais de cultura do Estado e das prefeituras aparecem lá; a API do Mapas Culturais, /api/opportunity/find, lista os abertos).
- Acompanhar: editais da FAS com o Fundo Amazônia (AM).
- Não achei edital estadual aberto em AC, RO, RR, AP e TO em 15/12/2026.

## 15/12/2026, noite: MA, PB, RN e Centro-Oeste

67 editais (inclui o bloco Norte do PR #19).
- Abertos: Secma/MA prêmio de Pontos e Pontões de Cultura (até 28/12/2026); FCMS audiovisual MS 029 a 031/2026 (até 04/02/2027, conferido só no jornal A Crítica ⚠️).
- Acompanhar: PSA Comunidades Tradicionais da Semad/GO.
- PB e RN: os sites do governo não abriram nem da nuvem nem do Predator em 15/12/2026; nada conferido. MT e DF: nada estadual aberto achado.

## 22/12/2026: listas por estado e mesmas contas do Radar

- As duas listas de editais (aba Editais e janela) ganharam o filtro **Estado**, ligado ao estado do mapa. Edital com recorte de municípios, estados ou biomas só aparece nos estados que alcança; sem recorte conhecido aparece sempre (`serveUF`).
- O número do botão "Editais" é o de **abertos** (com prazo ou fluxo contínuo) com os filtros de agora. O total de abertos do mapa não inclui os itens com `"mapa": false`, que ficam só no Radar; a nota da aba Editais diz quantos são.
- Dia de hoje e dias que faltam contados pelo dia de Brasília (antes, depois das 21h o edital do dia já sumia, e o último dia aparecia como "falta 1 dia").
- Link `?edital=` de edital encerrado, fora do mapa ou que saiu da lista abre a janela com um aviso.
- "Ver editais cadastrados", na tela inicial, voltou a abrir a lista.
- JS = `app-20261222.js` (as versões `d` a `g` de 15/12 e o `europa.js` velho foram apagados em 25/12/2026).

## Páginas por estado (26/12/2026)

`al.html`, `pe.html` ... (27) são cópias do `index.html` geradas por `ferramentas/paginas_estados.py`, cada uma com
título, descrição e prévia de link próprios (WhatsApp e Google leem sem JavaScript), a lista dos editais abertos no
estado escrita no HTML e `window.GH_PAGE={uf}`. Abrem com o estado escolhido e perguntam só "quem vai pedir?";
com `?quem=org` (ou `?quem=` vazio) abrem direto na lista. As imagens de prévia ficam em `img/estados/` (refazer com `--imagens`).

**Sempre que mudar o `index.html` ou o nome do JS, rode `python3 -I mapa-editais/ferramentas/paginas_estados.py` antes do commit**,
senão as páginas dos estados ficam com o JS antigo. O robô diário do Radar roda o mesmo script às 6h17 e grava se algo mudou
(edital vencido sai, números da prévia mudam).

O campo `modo` do `editais.json` separa empréstimo (`credito`) e certificado (`certificado`) do dinheiro que não se devolve.


## Versão em inglês (26/12/2026)

- `en.html` é o mesmo mapa em inglês. Sai do `index.html` pelo `ferramentas/pagina_en.py`, que o `paginas_estados.py`
  chama no fim (o robô diário refaz junto). Textos fixos já vão traduzidos no HTML; o que o app escreve na hora
  (pop-ups, listas, legendas) é traduzido pelo `en-<hash>.js`, gerado do dicionário `ferramentas/en.json`.
- `en.json`: "textos" = frase inteira -> tradução; "regras" = expressão regular -> troca ($1, $2), aplicadas em ordem.
  Texto novo no app? Acrescente no `en.json` e rode `python3 -I mapa-editais/ferramentas/paginas_estados.py`.
  O nome do .js muda sozinho; apague o antigo um dia depois de publicar.
- Os dados dos editais (nome, valor, prazo, quem pode) ficam em português, como o financiador publicou; a página avisa.
- O alerta por e-mail fica escondido em inglês (os e-mails são em português). A Ficha em PDF sai em português.
- Links: `en.html?uf=AL&quem=org&lista=1` abre direto na lista; o botão do WhatsApp e o "Copiar o link" já usam esse formato.
