# Radar GEO HORUS

Portal público (geohorus.com/radar/) de geo e meio ambiente. A aba **Início** junta tudo; **Editais**, **Mapa**, **Notícias**, **Videoaulas**, **Cursos grátis** e **Dados abertos** são abas da mesma página; **Concursos**, **Vagas**, **Eventos**, **Ferramentas** e **Tendências** são páginas próprias.

## Portal (22/12/2026)
| Página | Em inglês | Lista que alimenta | Ritmo |
|---|---|---|---|
| `concursos.html` | só português | `concursos.json` + itens `concurso` de `vagas.json` | toda semana |
| `eventos.html` | `events.html` | `eventos.json` | a cada 15 dias |
| `ferramentas.html` | `tools.html` | `ferramentas.json` | a cada 3 meses |
| `tendencias.html` | `trends.html` | `tendencias.json` | toda semana |

- Para mudar o conteúdo, mexa só no JSON (cada um explica as regras em `_como_editar`). O que vence some sozinho.
- As páginas são geradas: `python3 -I radar/scripts/gerar_portal.py`, depois `gerar_en.py`, `gerar_jobs.py` e, por último, `gerar_listas.py`. O menu de `vagas.html` e `cursos.html` também sai do `gerar_portal.py`.
- Código: `comum-20261226.js` (funções comuns), `inicio-20261227.js` (aba Início), `portal.js` (as páginas próprias), `radar-20261226b.js` (as abas). O site guarda `.js` por um dia: **mexeu num deles, salve com nome novo** e troque onde é chamado. O arquivo velho fica mais um ou dois dias e sai na limpeza semanal.
- Links diretos: `concursos.html?uf=AL`, `eventos.html?extra=resumo`, `ferramentas.html?cat=plugin`, `tendencias.html?tema=ia`, `/radar/?q=qgis`, e `#id` abre um item.


| Arquivo | O que é | Quem mexe |
|---|---|---|
| `index.html` + `radar-20261226b.js` + `inicio-20261227.js` + `comum-20261226.js` | a página (sem biblioteca externa) | código |
| `../mapa-editais/editais.json` | editais conferidos. **É o mesmo arquivo do mapa**: o Radar só lê, não copia | conferência de 15 em 15 dias |
| `fontes.json` | lista FECHADA de feeds oficiais e canais do YouTube, temas e palavras, e a lista `ocultar` | à mão, raramente |
| `novidades.json` | notícias e vídeos encontrados | **só o robô** |
| `internacional.json` | chamadas de financiamento da **Europa** e da **América do Norte**, lista curta com texto em pt e en, conferida na fonte oficial | à mão, de 15 em 15 dias (rotina do mapa de editais) |
| `cursos.json` | cursos GRATUITOS de governo, órgão público, universidade ou organismo internacional (nada de concorrente privado); texto curto próprio + link oficial | à mão |
| `dados.json` | aba **Dados abertos**: onde baixar dado aberto oficial, Brasil e Europa (`areas`, `tema`, `pais`). `conferido: null` aparece com ⚠️; `status: em_breve` aparece sem link. Lista-mãe = base GEO HORUS de fontes; aqui só o recorte "onde baixar" | gerado por `scripts/gera_dados.py` (15/12/2026; +5 itens de Cidades e Censo em 16/12) |
| `cursos.html` + `cursos-20261227.js` + `cursos-lista.json` | **Lista grande de cursos grátis com certificado, curso por curso, com filtro por área** (pedido do Paulo 19/12/2026). Link direto por área: `geohorus.com/radar/cursos.html?area=agronomia` (ids em `areas_lista`). Turma com `inscricao_ate` vencida some sozinha | à mão, a cada 15 dias |
| `fontes-cursos.json` | lista INTERNA de onde procurar curso novo (catálogos, como ler, o que fica de fora) | à mão |
| `boletim.html` / `newsletter.html` + `boletim-20261227.js` | inscrição na **newsletter semanal por e-mail**, uma em português e outra em inglês, com escolha de assuntos. Geradas por `scripts/gerar_portal.py`. Envio, edições e regras: `../alertas/README.md` | edição nova toda quinta, só com ok do Paulo |
| `assinar-worker.md` | APOSENTADO em 27/12/2026: era a caixa quinzenal (`/api/assinar` + KV), que terminou com 0 inscritos | não usar |
| `plugin-fontes.json` | lista de fontes que o **plugin do QGIS** GEO HORUS baixa sozinho (`geohorus.com/radar/plugin-fontes.json`). Mesmo formato do `data/fontes.json` do repo do plugin; o plugin confere antes de usar (só tipos conhecidos, só https, sem IP ou rede interna). Mudou uma fonte: suba `versao_catalogo` | varredura de sexta (fonte oficial nova e baixável) |
| `scripts/atualizar_radar.py` | o robô: lê as fontes, filtra por tema e grava `novidades.json` | código |
| `scripts/gerar_listas.py` | grava as listas dentro do HTML das 12 páginas, os dados estruturados e o `sitemap.xml`, para o Google e os robôs de IA lerem sem JavaScript. Roda sozinho (`.github/workflows/radar-listas.yml`) quando um `.json` muda e na atualização diária; não edite à mão o que está entre `<!--LISTA:...-->` e `<!--/LISTA-->` | código |
| `scripts/conferir_links.py` | testa todos os links das listas e do mapa de editais; só lê, não muda nada | código |

## Idioma e região (13/12/2026)
- Botões PT/EN no topo e Brasil / Europa / América do Norte embaixo do título. A escolha fica guardada no navegador.
- Link direto: `geohorus.com/radar/?lang=en&r=eu#editais` (lang = pt ou en; r = br, eu ou na; a âncora escolhe a aba).
- Sem escolha, a página usa o idioma do navegador; em inglês, o fuso decide entre Europa e América do Norte.
- Fontes e cursos têm o campo de região (`area` em fontes.json, `areas` em cursos.json). Notícia de fonte `int` aparece em Europa e em América do Norte.
- Todo texto em inglês passa pelo Humanizer antes de entrar.

## Listas longas (22/12/2026)
- Editais, notícias, videoaulas, cursos e dados mostram 10 itens e um botão "Ver mais" (`emPartes` em `radar-20261226b.js`). O filtro sempre roda na lista inteira.
- O número da aba Editais conta só os **abertos agora** (com prazo ou fluxo contínuo), a mesma conta do mapa. Os "Para acompanhar" ficam num bloco separado. O texto no alto da aba explica a diferença para o mapa (itens com `"mapa": false`).
- Link direto para um edital: `geohorus.com/radar/#edital-<id>` (id de `editais.json` ou `internacional.json`).

## Aba Mapa (13/12/2026)
- Brasil e Europa (América do Norte ainda não tem). Desde 13/12 (pedido do Paulo) a aba já mostra o mapa pequeno e interativo também no celular, com botão "Ampliar o mapa" pra página cheia; o do Brasil abre em `?embed=1&edital=abertos` (sem o pop-up inicial). Europa: `/mapa-editais/europa.html?embed=1&lang=..` (~120 KB), mesma regra de carregar só no computador; no celular o botão abre em tela cheia.
- Brasil: nada pesado carrega antes de abrir a aba: no computador (tela de 900 px ou mais, com mouse) a aba põe `/mapa-editais/?embed=1` numa moldura; no celular mostra uma imagem leve (`img/mapa-editais-previa.webp`, 60 KB, pelo jsDelivr) e o botão abre o mapa em tela cheia.
- O número de editais abertos sai do mesmo `editais.json`; o de comunidades é fixo em `radar-20261226b.js` (N_COMUNIDADES) e muda quando a base do mapa mudar.

## Como o robô funciona
- `.github/workflows/radar-atualizar.yml` roda todo dia às 6h17 (Brasília) e grava só `radar/novidades.json` na main, se algo mudou. Também dá para rodar na hora pelo botão *Run workflow* na aba Actions.
- Só Python padrão, nada para instalar, nenhuma chave ou senha.
- Guarda só **título, data, fonte e link** (e a capa do vídeo no YouTube). O resumo do feed é usado só para achar o tema e é descartado: não copiamos texto nem vídeo de ninguém.
- Notícia fica 60 dias; vídeo, 180 dias. No máximo 8 itens novos por fonte por rodada.
- Título com termo de `excluir_titulo` (em `fontes.json`) não entra, e o que já estava na página sai na rodada seguinte: concurso, licitação, resultado de prêmio, aviso de satélite fora do ar, assunto fora da Terra.
- Fonte de fora do Brasil: quando o título não diz o tema, o resumo precisa citar o tema pelo menos 2 vezes (25/12/2026).
- Vídeo que o canal apagou sai da lista sozinho (o robô pergunta ao YouTube a cada rodada).
- Fonte fora do ar não derruba as outras; se nenhuma responder, o arquivo não muda.

## Aviso de edital novo (15/12/2026)
Quando uma fonte publica uma chamada (edital, prêmio, chamamento no título) do Brasil que ainda não está em
`mapa-editais/editais.json`, o robô a coloca em `editais_para_conferir` dentro de `novidades.json` (fica 45 dias).
Se a chamada é dos últimos 7 dias, o workflow abre um aviso (issue) no GitHub, no máximo 3 por rodada; o GitHub
manda e-mail ao dono do repositório. **Nada entra no mapa sozinho**: uma pessoa confere na fonte oficial e cadastra
à mão, ou fecha o aviso. O robô também lê RSS 1.0 (RDF), formato do gov.br; por isso o Ibama passou a usar o feed
geral `gov.br/ibama/pt-br/RSS` (fotos e arquivos são ignorados).

## Conferir os links (25/12/2026)
`python3 -I radar/scripts/conferir_links.py` testa os cerca de 700 links em uns 2 minutos e separa em:
- **quebrado** (404 ou 410): a página não existe mais; procurar o endereço novo no site oficial ou tirar o item.
- **mudou**: caiu na página inicial do site; quase sempre é página apagada.
- **conferir**: não deu para saber dali. Muito site de governo (BNDES, IBGE, Senar, Ibama) recusa servidor ou acesso de fora do Brasil. **Não é link quebrado**: abrir num navegador comum antes de mexer.

## Tirar um item do ar
Cole o link dele na lista `ocultar` de `fontes.json`. Na próxima rodada ele some (ou rode o robô na hora).

## Testar no computador
```
python3 -I radar/scripts/atualizar_radar.py
python3 -m http.server 8000     # na raiz do repositório
```
Abrir http://localhost:8000/radar/

## Publicar
Precisa do OK do Paulo. Depois do merge na main, falta a rota `/radar/*` no Worker da Cloudflare (igual à de `/passeio-3d/*`).

## Aba Dados abertos (15/12/2026; os programas foram para `ferramentas.json` em 22/12)
- Pedido do Paulo: ferramentas GIS gratuitas e bases de dados abertas, uma versão Brasil e outra Europa.
- Link direto: `geohorus.com/radar/#dados` (Brasil) e `geohorus.com/radar/?r=eu#dados` (Europa). América do Norte não tem a aba.
- Filtro por tema; na Europa também por país (União Europeia, Mundo todo, Portugal, Espanha).
- Regra: só link oficial (governo, universidade, organismo internacional, agência espacial, projeto aberto reconhecido). Link que não abriu da nossa verificação fica com ⚠️ até alguém conferir e pôr a data em `conferido`.

## Lista grande de cursos por área (19/12/2026)
- Página `cursos.html` (10 por vez, com "Ver mais cursos"): 180 cursos (106 da EV.G, 74 do Senar Play) conferidos em 19/12, 12 áreas (agronomia, zootecnia, florestal, ambiental, biologia, recursos hídricos, civil, geografia/geoprocessamento, defesa civil, clima, dados, gestão pública), busca, filtros "até 20 horas" e "começa na hora".
- Fora da lista por regra do Paulo: georreferenciamento, topografia, CAR, Reurb, drone/mapeamento de imóvel e outorga de água feita pelo produtor.
- A aba Cursos grátis do Radar (só PT/Brasil) ganhou um cartão que leva para `cursos.html`.
- E-mail: `boletim.html` (PT) e `newsletter.html` (EN), ver `../alertas/README.md`. A política de privacidade fala da newsletter na seção 3 (âncoras `#lista` e `#newsletter-en`).
- `comum-20261226.js` ainda tem a função `email()` da caixa antiga, sem uso: tirar na próxima troca de nome.


## Todos os países (26/12/2026)

- Região nova `mundo` ("Todos os países" / "All countries"): Brasil, Europa e América do Norte juntos. É a região padrão
  em inglês (`areaPadrao`); em português continua Brasil. Link: `?lang=en&r=mundo`.
- Editais em `mundo`: os do `../mapa-editais/editais.json` (em português) mais todas as chamadas do `internacional.json`.
- Aba Mapa em `mundo` mostra o mapa do Brasil; em inglês ele abre na versão em inglês (`../mapa-editais/en.html`).
- Os .js ganharam data no nome (`comum-20261226.js`, `inicio-20261226.js`, `radar-20261226b.js`). Os antigos
  (`comum.js`, `inicio.js`, `radar-20261223b.js`, `radar-20261226.js`) foram apagados na limpeza de 31/12/2026.
