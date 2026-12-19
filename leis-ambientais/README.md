# Leis ambientais em mapa mental (protótipo)

Página planejada: geohorus.com/leis-ambientais/ . **Ainda não está no ar** (branch `claude/leis-ambientais-mapa-mental`). Publicar só com o OK do Paulo e pelo Predator; o Worker do site precisa de uma rota nova `/leis-ambientais/*` (igual à do Radar: html/js/json da main).

- `index.html` + `app-20261219.js`: a página, sem biblioteca externa (SVG próprio). O Worker guarda .js por 24h: ao mudar o código, renomeie o arquivo com a data e troque o `<script src>`.
- `normas.json`: os dados.
  - `temas`: galhos do mapa.
  - `assuntos`: etiquetas da busca por assunto, com sinônimos sem acento (ex.: "queimada" acha `fogo`).
  - `normas`: uma por nó. `pai` diz onde o nó fica no mapa (`tema:<id>` ou o ID de outra norma) e `rel` a ligação (regulamenta, versão antiga, alterou...). `situacao`: `vigente`, `vigente-alterada` ou `revogada` (com `revogada_por`). `alteracoes`: lista com data e link. `versoes`: textos antigos de um dispositivo, do mais velho ao atual (`atual: true`).
- IDs: os da base de legislação da GEO HORUS (planilha `_METODOLOGIA GEO HORUS\10 - BIBLIOGRAFIA DE REFERENCIA - PLANILHA.xlsx`) quando a norma está lá (F-052, AL-093...). `H-xxx` = versão antiga (revogada) cadastrada à parte; `T-xxx` = norma em vigor que ainda não está na planilha.
- Regra: só fonte oficial (Planalto, órgão, diário oficial). Nada de norma ou artigo sem conferir; o que não foi conferido leva `pendente` e aparece com ⚠️ na ficha.

Link direto: `?q=palavra`, `?assunto=rios,fauna`, `?tema=florestas`, `?esfera=estadual`, `?uf=AL`, `?antigas=0`, `?norma=F-052`, `?lista=1`.

Responsável técnico: Paulo Santos Neto, geógrafo · GEO HORUS · geohorus.com

## Novidades (15/12/2026, v2)
- `textos/<ID>.json`: texto completo de cada norma (Planalto), estruturado em título/capítulo/seção/artigo/parágrafo/inciso/alínea/item, com as notas "(Redação dada...)" separadas e as definições da própria lei (para as dicas do modo leigo). Gerado de `_bruto/<ID>.txt` (baixado pelo PC do Paulo, porque o Planalto bloqueia a nuvem) com `estruturar.py` (fora do repositório). `_bruto/` é temporário.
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
