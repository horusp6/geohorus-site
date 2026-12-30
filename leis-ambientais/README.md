# Horus Lex · Leis ambientais em mapa, rede e simulado (GEO HORUS)

(Antes: "Leis ambientais em mapa mental". Nome escolhido pelo Paulo em 29/12/2026.)
# Leis ambientais em mapa mental (protótipo)

Página planejada: geohorus.com/leis-ambientais/ . **Ainda não está no ar** (branch `claude/leis-ambientais-mapa-mental`). Publicar só com o OK do Paulo e pelo Predator; o Worker do site precisa de uma rota nova `/leis-ambientais/*` (igual à do Radar: html/js/json da main).

- `index.html` + `app-20261230b.js`: a página, sem biblioteca externa (SVG próprio). O Worker guarda .js por 24h: ao mudar o código, renomeie o arquivo com a data e troque o `<script src>`.
- `normas.json`: os dados.
  - `temas`: galhos do mapa.
  - `assuntos`: etiquetas da busca por assunto, com sinônimos sem acento (ex.: "queimada" acha `fogo`).
  - `normas`: uma por nó. `pai` diz onde o nó fica no mapa (`tema:<id>` ou o ID de outra norma) e `rel` a ligação (regulamenta, versão antiga, alterou...). `situacao`: `vigente`, `vigente-alterada` ou `revogada` (com `revogada_por`). `alteracoes`: lista com data e link. `versoes`: textos antigos de um dispositivo, do mais velho ao atual (`atual: true`).
- IDs: os da base de legislação da GEO HORUS (planilha `_METODOLOGIA GEO HORUS\10 - BIBLIOGRAFIA DE REFERENCIA - PLANILHA.xlsx`) quando a norma está lá (F-052, AL-093...). `H-xxx` = versão antiga (revogada) cadastrada à parte; `T-xxx` = norma em vigor que ainda não está na planilha.
- Regra: só fonte oficial (Planalto, órgão, diário oficial). Nada de norma ou artigo sem conferir; o que não foi conferido leva `pendente` e aparece com ⚠️ na ficha.

Link direto: `?q=palavra`, `?assunto=rios,fauna`, `?tema=florestas`, `?esfera=estadual`, `?uf=AL`, `?antigas=0`, `?norma=F-052`, `?lista=1`.

Responsável técnico: Paulo Santos Neto, geógrafo · GEO HORUS · geohorus.com

## Novidades v8 (29/12/2026): funções de estudo e leitura artigo por artigo

- **Leitura artigo por artigo**: na árvore, na lista do foco e no balão do mapa, a lei com texto abre direto no leitor. "Ir para…" lista todos os artigos.
- **Selos por dispositivo** (revogado, vetado, alterado, incluído depois, STF, vigência, regulamento), tirados só das notas do próprio texto oficial copiado (Planalto, Câmara, ALEPE) ou de "(VETADO)"/"(Revogado)" no dispositivo. Cada selo abre a explicação, a nota original e o link: a norma da base (ficha e texto), o processo no STF ou a busca no LexML. Filtros no topo do leitor (só revogados, só alterados, só STF, só ligados a outras leis). Texto de PDF original sem notas ganha aviso de que a falta de selo não quer dizer "sem mudança".
- **Ligações dentro de cada artigo**: faixa "↔" (ligações entre artigos da base e as do usuário) e "📎 cita" (normas da base citadas no texto do dispositivo, abrindo no artigo citado). "← Voltar" volta para a lei anterior. +5 ligações crime × infração (Lei 9.605 × Decreto 6.514, arts. conferidos lado a lado).
- **Ouvir em voz alta**: voz do próprio aparelho (speechSynthesis, pt-BR), por artigo, com pausar, anterior, próximo, velocidade e destaque do trecho; aviso quando não há voz em português.
- **Estudo**: ✓ li, 💡 entendi e 📝 anotação por artigo (no celular, toque no artigo para ver os botões) e por lei; "Meus estudos" lista tudo e baixa/restaura um arquivo .json. Tudo só no localStorage (chave `geohorus-leis-estudo-v1`), sem login nem servidor.
- **Simulado**: só com o que a pessoa marcou (lido, entendido ou uma lei). Perguntas de lacuna (número + unidade), "qual artigo?", "de qual norma?" e ligações da base. A resposta certa é sempre o texto do dispositivo citado no gabarito; as alternativas erradas também saem do texto da base.
- **Foco na entrada** (⭐ Meu foco): concurso, trabalho (área), pesquisa ou só ler. Concursos com a lista de normas do conteúdo programático do edital oficial (`perfis.concursos` no normas.json, conferido em 29/12/2026; nenhum com inscrição aberta nessa data). Áreas = sugestão da GEO HORUS pelos assuntos. As normas do foco vão para o topo da árvore e ganham ⭐ e borda no mapa.
- **Conceitos (📘)**: lista as definições do artigo de conceitos da própria lei.

## Novidades v7 (26/12/2026): Resolução CONAMA 521/2026
- Norma nova T-086 (521/2026, DOU de 24/12/2026, edição 242-C, conferida no DOU), ligada à 303 e ao Código Florestal. São 156 normas.
- F-070 (302 e 303): texto da 303 atualizado com a redação da 521 (arts. 2º, 3º e 3º-A, cada trecho com a nota de quem mudou), mais a linha do tempo antes/depois. O texto antigo está em `_bruto/CONAMA-303-2002.txt`.
- Código Florestal, linha do tempo da APP de nascente: entrou a interpretação do STF (ADI 4.903, 28/02/2018), que inclui as intermitentes. Conferida no acórdão publicado no site do Senado.
- `conama.json`: a 521 foi acrescentada à mão (a lista do site do CONAMA é de 15/12/2026).

## Novidades v6 (20/12/2026): busca aprofundada
- 74 normas novas (155 no total), 64 com texto inteiro; AL-091 e AL-097 também ganharam o texto.
- Federais (26): resíduos sólidos (12.305 e Decreto 10.936), clima (12.187, Decreto 9.578, mercado de carbono 15.042), educação ambiental (9.795, Decreto 4.281), florestas públicas (11.284), PSA (14.119), agricultura familiar (11.326), PRA (14.595, Decreto 11.015), biodiversidade (13.123, Decreto 8.772), pesca (11.959), ação civil pública (7.347), acesso à informação ambiental (10.650), gerenciamento costeiro (7.661, Decreto 5.300), ESEC e APA (6.902), barragens (12.334), saneamento (11.445), Estatuto da Cidade (10.257), parcelamento do solo (6.766), Reurb (13.465), agrotóxicos (14.785). Fonte: Senado (dados abertos: ementa, data, regulamentos) e Câmara (texto atualizado; publicação original para 13.123, 10.650 e 11.959). Tudo com ⚠️ até conferir no Planalto, que bloqueia a nuvem. Script fora do repositório: `fetch_fed.py`.
- CONAMA (28): 357, 430, 396, 274, 420, 460, 506, 382, 436, 001/1990, 307, 358, 362, 416, 401, 313, 009/1987, 371, 312, 413, 422, 417 (restinga), 454, 498; versões antigas: 491/2018, 002/1996, 013/1990, 375/2006. Texto do PDF oficial (conama.mma.gov.br); números de nota de rodapé podem vir grudados (⚠️).
- Estaduais: AL +11 (CEPRAM 3.859, replantio 5.310, APA de Santa Rita 4.607, madeira 6.841, saneamento 7.081, circo 7.173, pesca 7.618, Selo Verde 7.772, Delegacia 6.059, estrutura do IMA 6.340, usina nuclear 5.017) e texto inteiro de AL-091 e AL-097; PE +6 (educação ambiental 16.688 e Decreto 52.986, desertificação 14.091, PSA 15.809, águas subterrâneas 11.427, versão antiga 11.426/1997); PB +3 só com ementa (PDF digitalizado): SUDEMA autarquia 6.757, reposição florestal 6.960, responsável técnico ambiental 9.794.
- Tema novo `cidade` (cidade, solo urbano e saneamento) e assuntos `educacao`, `saneamento`, `biodiversidade`, `costa`.
- Ligações achadas nos próprios textos (script `citacoes.py`): quando um artigo cita outra norma da base, vira ligação "Cita" com o trecho do artigo; quando cita um artigo certo ("art. 3º da Lei nº 11.326"), vira também ligação artigo → artigo.

## Novidades (15/12/2026, v2)
- `textos/<ID>.json`: texto completo de cada norma (Planalto), estruturado em título/capítulo/seção/artigo/parágrafo/inciso/alínea/item, com as notas "(Redação dada...)" separadas e as definições da própria lei (para as dicas do modo leigo). Gerado de `_bruto/<ID>.txt` (baixado pelo PC do Paulo, porque o Planalto bloqueia a nuvem) com `estruturar.py` (fora do repositório). `_bruto/` é temporário.
- Caderno de anotações (30/12/2026): em "Meus estudos", botão "📓 Caderno de anotações" junta todas as notas (`EST.notas`) por norma, na ordem dos artigos, com o trecho do texto, busca, imprimir/salvar PDF (janela própria), copiar e baixar .txt. Nada sai do aparelho.
- `textos/C-<id>.json` (30/12/2026): texto das resoluções do CONAMA que NÃO estão no mapa, copiado do PDF oficial (`conama.json` campo `l`, o `<id>` é o id do download). No `conama.json`, `tx` = arquivo do texto, `ta` = artigos, `tb` = blocos. Só entram as que passaram em todas as conferências automáticas (palavras do PDF todas presentes, numeração sem salto, sem artigo/inciso repetido, sem tabela achatada); assinaturas, rodapés do livro do CONAMA e preâmbulo saem. As que ficaram de fora (tabelas, redação antiga riscada junto da nova, ordem de leitura trocada) esperam leitura visual. O leitor mostra ⚠️ e pede conferir no PDF oficial antes de citar.
- `normas.json` ganhou: `relacoes` (ligações conferidas, com `porque`), `tipos_relacao` (cores e "por quê" geral), `hierarquia` (CF arts. 23, 24, 30 e perguntas comuns), `estrutura` (explicações para leigo, base LC 95/1998), `textos` (quais normas têm texto completo).
- Meus estudos (lida / acompanhar / mudou desde a leitura) fica só no navegador (localStorage). Aviso por e-mail ou WhatsApp ainda não existe.

## Novidades v4 (19/12/2026)
- 24 normas estaduais novas (AL, PE, PB, SE, RN), todas com o texto inteiro copiado da fonte oficial: IMA/AL (PDFs em www2.ima.al.gov.br), ALEPE (texto compilado, partes revogadas riscadas são retiradas), SUDEMA, ADEMA, Assembleia de SE e ANA/Progestão. A Lei 14.249/2010 de PE ganhou o texto inteiro e a Lei 11.516/1997 entrou como versão antiga (revogada pelo art. 79 da 14.249).
- Tema novo `outras` (clima, resíduos, ar, educação, desertificação) e assuntos `clima`, `residuos`, `poluicao`.
- Tipo de ligação novo `suplementa`: lei estadual cujo pai é federal (`rel` começando com "lei estadual") vira ligação "Suplementa", com o porquê da CF, art. 24.
- Ligações novas entre leis e entre artigos tiradas do próprio texto estadual (ex.: Lei 11.206/PE art. 10-A § 3º → Código Florestal arts. 8º e 11-A; Lei 7.827/AL art. 8º → Lei 6.938 art. 17-P).
- Vista "Rede" (botão ao lado de Mapa e Árvore, ou `?vista=rede`): cada lei é uma bolinha (cheia = federal, anel = estadual, marrom tracejada = revogada; tamanho = número de ligações). Linhas: lei-mãe (cinza), ligações entre leis (cor do tipo) e entre artigos (tracejada). Simulação de forças própria em canvas, sem biblioteca. Passar o mouse ou tocar mostra as vizinhas; arrastar mexe; duplo clique abre a ficha; filtros e busca valem também aqui.
- Rede refeita (19/12, noite): fundo escuro (botão ☀/☾ troca para claro), leis agrupadas por tema com halo e nome do grupo, linhas neutras que só ganham cor e setas ao focar, pulsos mostrando a direção, nomes sem encavalar. Tocar numa lei abre um painel à direita (no celular, embaixo) com as ligações agrupadas por tipo e clicáveis, "Só as ligadas" (mostra só a lei e as vizinhas), atalho para a ficha e para os artigos. Temas embaixo filtram com um toque.
- Conversor dos textos estaduais (PDF e HTML da ALEPE) fica fora do repositório; os textos brutos estão em `_bruto/`.

## Novidades v3 (15/12/2026)
- Tocar numa lei abre um balão com "Em poucas palavras" (campo `resumo` no normas.json), data, situação e botões. Duas vezes (ou "Abrir a ficha") abre a ficha, que agora traz o texto inteiro no fim.
- Artigos no mapa: o botão "§ N art." na caixa da lei mostra os artigos como nós (capítulos, seções, artigos, §, incisos, alíneas, itens). "Abrir todas as subdivisões" abre tudo de uma vez.
- Ligações entre artigos: `ligacoes_artigos` no normas.json (conferidas no texto do Planalto) + as criadas pela pessoa (localStorage, botão 🔗). Cada ponta = `{n: ID da norma, c: chave}`; a chave sai da estrutura do texto, ex. `art-4/par-1/inc-II`, `art-36/par-3`.
- `textos/*.json` refeitos para F-, H- e T- (a Lei 6.938 usa "Art 2º" sem ponto e não separava os artigos).

## Índice geral (29/12/2026, só na branch, ainda não publicado)

- Botão "📜 Índice geral" (substitui a lista do CONAMA quando `normas.json` tem o bloco `indice`).
- `indice.json`: 1.700 normas federais (leis, leis complementares, decretos-leis, decretos) dos dados abertos do Senado, consultados em 29/12/2026: ementa, situação (`sit: "R"` = o Senado registra revogação) e link oficial (normas.leg.br + ficha no Senado). Seleção por termos ambientais da ementa, tirando desapropriação, pessoal, crédito, autorização de lavra etc.; mais as normas federais do mapa que a palavra-chave não pegava.
- Junta as 520 resoluções do `conama.json` que têm link (6 sem link ficam de fora).
- "Sem revogação registrada" não quer dizer "em vigor". Quando a norma está no mapa, aparece também a situação da base.
- Refazer: scripts fora do repo (`tools/indice/senado.py` → `filtrar.py` → `extra.py` → `montar.py`).

## Cores e jeitos de ver (29/12/2026, só na branch)

- Botão "🎨 Cores" e seletor "Pintar por" na Rede: pintar o mapa, a árvore e a rede por **tema**, **o que já li** (não li / li alguns artigos / lida / entendida), **quantas vezes revisei** (0, 1, 2, 3+) ou **nota no simulado** (últimas 10 perguntas de cada lei: <50%, 50–79%, ≥80%).
- Cada tema e cada nível pode ter a cor trocada (input de cor); "Voltar às cores originais".
- Legenda com quantas leis há em cada nível; "Visão geral" em Meus estudos com barras por modo.
- Ficha da lei: botão "🔁 Revisei hoje" (uma por dia, toca de novo para desfazer). Painel da rede mostra o estudo da lei.
- Dados novos no localStorage: `EST.rev` (datas das revisões), `EST.simLei` (acertos por lei), `EST.cor` (modo e cores). Entram no "Baixar/Restaurar meus estudos" (restauração só aceita cor #rrggbb e leis da base).

## Progresso discreto (29/12/2026)

Em "Meus estudos" > "Seu progresso": dias seguidos de estudo e recorde (sem castigo quando a sequência para), missão da semana (segunda a domingo: revisar 3 leis, fazer 1 simulado, revisar leis com nota < 50% ou ler 3 leis novas) e selos por tema (Leitura completa, Revisado, Domínio, com critério escrito). Na rede, o tema mostra a % estudada e ganha um anel dourado quando todas as normas dele foram lidas. A ficha da lei mostra o selo dela. Sem níveis nem apelidos (pedido do Paulo). Tudo calculado das marcações já salvas no aparelho.
