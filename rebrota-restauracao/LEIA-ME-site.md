# Rebrota Restauração Ecológica no site (geohorus.com/rebrota-restauracao/)

Jogo de gestão de um PRAD (viveiro, plantio, regeneração e monitoramento até o ano 20), irmão do **Rebrota** (`rebrota/`).

- Origem: "Mata de Volta" 0.3 (23/12/2026). Aqui é a versão **0.11.1**; por enquanto esta pasta é o único lugar do código no GitHub.
- O jogo não usa servidor, não pede cadastro e não manda dados: o progresso fica no navegador (localStorage: `prad-gestao-1` a partida, `prad-gestao-real-1` a área real, `prad-jogador` os pontos, o nível e os equipamentos).
- Exceção: ao trazer uma área real, o navegador pede imagens e mapas a três serviços públicos (Microsoft Planetary Computer, IBGE e NASA POWER). Vai só o retângulo em volta da área; o arquivo não sai do aparelho.
- Quem serve a pasta é o Worker `geohorus-site`: rota em `rebrota-restauracao-worker.md`.

## 0.11.1: mais leve em celular simples (levar também para o projeto de origem)
- **A cena só é refeita onde mudou** (`V.sujarEm`, `refaz(reg)` em `js/vista.js`): cada cova, muda ou pedaço capinado redesenha o seu canto, não a tela inteira.
- **Nitidez que se ajusta** (`mede`): aparelho que fica abaixo de uns 22 quadros por segundo desenha com menos pontos, em até dois degraus. Quem dá conta não muda.
- Câmera andando sozinha usa a cena guardada enquanto ela cobre a tela.
- Medido no Chromium com o processador 6 vezes mais lento e sem placa de vídeo: equipe trabalhando de 3 a 7 para 34 a 42 quadros por segundo; girar a vista segue pesado, de 4 para 6. Não é medida de celular de verdade.
- Os seis projetos foram jogados até o fim na tela, com todas as metas cumpridas (um sorteio cada).

## 0.11.0: progressão e entendimento (levar também para o projeto de origem)
Pedido do Paulo (27/12): o ritmo estava estranho, no sentido de progressão e de entender o que acontece. Tem de ser fácil e divertido para leigo e ter detalhe para quem é da área.

- **Primeira muda logo no começo** (`R.primeira`): a pessoa planta a "Teimosa" antes de qualquer teste e acompanha a altura dela. Essa árvore não morre nos dois primeiros anos (campo `mi`, número do jogo) e não conta nas metas de plantio.
- **Uma volta só no terreno**: os quatro testes viram uma caminhada, com quatro perguntas simples e as respostas aparecendo (`PI.darVolta`, `PI.achados`).
- **Cinco fases** (`js/fases.js`): Pasto, Mudas no chão, Moita, Capoeira, Mata jovem. A cada troca, uma janela com antes e agora, o que mudou, por quê e o que vem. A barra "Mata de volta" parte de zero em cada partida. Fases e porcentagem são régua do jogo, não classificação oficial.
- **Balanço a cada três meses**: quanto cresceu, quantas morreram e a maior causa, capim, planta nascendo sozinha e bicho novo.
- **"Saber mais"** (`js/saiba.js`): valores técnicos e a fonte de cada passo, fechado para quem não quer. "Deixar sempre aberto" serve a quem é da área.
- **Ritmo**: cenas curtas, cada pessoa cava, aduba e planta a própria cova, e meses sem nada para decidir passam mais depressa. Nas velocidades Lento e Voando nada muda sozinho.
- **Menos cartões no primeiro projeto**: sem mudas no limite, covas e aceiro.
- Com chuva, a Iracema sugere marcar os olheiros e esperar o chão secar, em vez de pôr isca molhada.
- Fontes novas do "Saber mais": Moraes et al. (2013), manual técnico do Rio de Janeiro (cova, espaçamento e coroa); Guimarães et al., Embrapa (resistência do solo); Resolução CONAMA 28/1994 (estágios em Alagoas).
- Conferido: os dois primeiros projetos jogados até o fim na tela e simulados com quatro sorteios. Nos demais, dois a três sorteios simulados. O projeto "quatro" perdeu a meta de capim em um de quatro sorteios, igual à 0.10.0. Falta celular de verdade.

## 0.10.0: relevo e giro da vista
Pedido do Paulo (27/12): terreno com relevo, porque estava tudo plano, e girar a tela.

- **Relevo** (`relevo` em `js/motor.js`): cada sítio tem morro, ombro de encosta, grota e baixada, presos à semente da partida. Formas do jogo, não de um lugar real. Fica fora do estado `E`, então o jogo salvo não muda. Na área real a altura vem do Copernicus DEM, em escala verdadeira.
- **O que o relevo muda na conta** (números do jogo): no alto a terra seca antes e na baixa a água junta (até uns 15% em volta da média da parte); na ladeira sem planta a enxurrada cava mais. Simulação dos seis projetos com três sorteios: todas as metas cumpridas.
- **Desenho** (`js/vista.js`): o chão é pintado visto de cima (`chao`), recebe a sombra do relevo (`relevar`) e é assentado no terreno em quadros (`assenta`). Por isso girar não repinta nada. A projeção é `isometrica()`, com `gira` e `volta` para passar do terreno à vista e de volta.
- **Girar:** botão com bússola (um oitavo de volta por toque; a agulha vermelha é o norte), torcer com dois dedos, arrastar com o botão direito, teclas Q e E. No passo a passo fica parado. A foto do relatório sai sempre do mesmo lado.
- Árvore de fora da área que ficaria na frente do plantio aparece quase transparente (`tapa`).
- **Mapa Relevo:** cor pela altura, curvas de nível e declive médio.

## 0.9.0: ritmo, Seu Zuza, autonomia e banco de sementes
Pedidos do Paulo (27/12): tempo mais lento, cada boneco fazendo a sua cova, um viveirista, níveis de autonomia e o banco de sementes em primeira pessoa.

- **Cada um faz uma coisa por vez** (`js/turma.js`). Um ponto é uma cova, uma muda, um mourão ou uma célula de 2 x 2 m. A turma trabalha lado a lado, em fileiras (`umPorUm`, `reparte`). O ritmo de cada velocidade está em `RITMO`: segundos por cova, passo, duração do dia e quantos dias aparecem.
- **Serviço grande passa em dias.** Quando não cabe na tela, ela escurece e aparece, por exemplo, "2 dias depois, +625 covas". Antes e depois disso, é um por um. O botão Adiantar continua.
- **Tempo:** 45, 22, 8 ou 1,2 segundo por mês (`VEL`, em `js/tela.js`). O relógio espera a equipe. A câmera chega perto e acompanha a turma, até quem joga mexer no mapa (`pertoDaTurma`).
- **Seu Zuza** (`js/autonomia.js`, `GUIAS.viveiro`) conduz o viveiro. É personagem fixo: não entra na folha nem muda a conta do jogo.
- **Autonomia** (`js/autonomia.js`): um nível para a Iracema e outro para o Seu Zuza, em `G.aut`. Muito: faz e conta depois. Normal: toca a rotina e pergunta projeto, relatório, contratação e gasto acima de um quarto do caixa (mínimo de R$ 1.000). Sempre avisando: propõe e espera. Manual: não sugere, e o tempo não para por causa dele. Jogo salvo antes da 0.9 é convertido (`migra`).
- **Banco de sementes** (`js/banco.js`): um pote por espécie, com o que há em `G.sem`. A tarja do rótulo mostra se a semente ainda está boa. Dali se manda colher, encomendar e semear. Entra pela casinha do viveiro ou pelo botão.
- Desenhos novos: `img/banco.webp`, `pote.webp`, `maos.webp` e `zuza.webp`, feitos com IA (gemini-3-pro-image) e recortados.
- As contas do motor não mudaram.

## 0.8.1: nem toda semente vira planta (levar também para o projeto de origem)

- A tela escolhia de preferência as visitas que davam certo, e parecia que toda semente nascia. Agora mostra uma amostra sem escolha.
- Cada bicho larga de 4 a 8 sementes miúdas, ou uma graúda. Umas 6 em cada 100 nascem, e cerca de 4 em cada 10 plantinhas passam do primeiro ano (números do jogo, em `CAI`, no motor.js). Referência: semente posta à mão em restauração tropical germina em média 24% e vinga 11% (Ceccon, González e Martorell, 2016, doi 10.1002/ldr.2421).
- O cartão diz quantas caíram, quantas nasceram e o que mais pesou contra: capim, sombra, sol, água, gado, enxurrada, seca ou azar.
- Caderno, aba Bichos: quantas de cada 100 sementes nasceram na partida.
- Metas de nativas nascendo sozinhas, por hectare: livre 700, cinco 500, oito 800, quatro 450. Partida guardada com a meta antiga usa a menor.

## 0.8.0: bichos e frutas à vista (levar também para o projeto de origem)
- **`js/fauna.js`** (novo): cada visita que o motor calcula no mês vira cena. O bicho chega da mata, pousa no pé, come, leva a semente e larga; se o motor fez nascer, a plantinha aparece. Entre uma visita e outra eles passeiam e voltam a comer. É só desenho: não muda a conta.
- **Fruto e flor** (`V.epocaDe` e `enfeite` em `js/vista.js`): na época de cada espécie, só em árvore com idade e porte. A mata vizinha também floresce e frutifica (parte das adultas).
- **Ver bicho**: a câmera acompanha um bicho e um cartão conta o que ele faz (chega, come, leva, larga, nasce). Tocar num bicho no mapa faz o mesmo.
- **Mapa Bichos** mostra quem está dando fruta agora. **Caderno > Bichos** traz o calendário de frutos e o que cada bicho come.
- **Cinco bichos novos no motor** (`FAUNA`): raposinha, gambá, teiú, jabuti e araçari. Também beija-flor, jataí e borboletas nas flores, só no desenho.
- **Quem come o quê** (`PAR` em `js/motor.js`): de 5 para 15 árvores, com o Atlantic Frugivory (Bello et al. 2017, Ecology, doi 10.1002/ecy.1818): mesma espécie de planta e mesmo gênero de bicho. O jabuti segue sem par confirmado, e o jogo diz isso.
- **Desenhos**: 16 bichos com poses, gerados por IA (Gemini) e juntados na folha por `ferramentas/juntar-bichos.py`.
- **Metas**: tipos de bicho em "segunda" (3 para 8) e "livre" (8 para 12), porque agora há 14 no total.
- **Números do jogo, não de norma**: cobertura que atrai cada bicho, frequência das visitas, tamanho dos bichos na tela (maiores que o real, para dar para ver).

## 0.7.0: a Iracema propõe, a pessoa aceita ou faz (levar também para o projeto de origem)
- **Sete etapas** (`GU.ETAPAS`): diagnóstico, o que fazer, preparar a terra, mudas, plantio, cuidado e relatórios. O diagnóstico agora é um teste de cada vez, e cada um termina com um cartão "O que descobrimos".
- **Cartão de proposta** (`cartao` em `js/tela.js`): o que, onde, por que e quanto custa, com "Aceitar", "Eu faço" e "Agora não". O dinheiro só sai no aceite.
- **Lugar aceso no mapa** (`PI.onde` em `js/piloto.js`, `V.onde` em `js/vista.js`): contorno, área em m² e prévia das covas antes de aceitar.
- **Chamar a Iracema para resolver** (`G.auto`): esta etapa ou o projeto todo, em qualquer projeto. "Retomar" devolve o comando. A escolha de quem joga vale para o projeto seguinte (`J.modo`).
- **Preparo do solo** (`js/regras.js`): `descompactar` só no trecho duro (`duras`) e `adubar` nas covas, com a dose da análise. Os dois mudam o chão no mapa.
- **Tela do viveiro** (`js/cena-viveiro.js`): cena própria, com gente semeando e separando muda, caixas na saída e caminhão. Dali saem a escolha das mudas (`separar`) e a compra do que faltou em outro viveiro (`orcarFalta`).
- **Partida salva** de versões anteriores abre; o assunto novo (`preparo`) começa com quem joga.
- **Números do jogo, não de norma**: custo e rendimento de soltar o chão e adubar, área mínima do trecho duro e quantidade de mudas por espécie.
- `js/motor.js` não mudou.

## 0.6.0: mais fácil de começar, com níveis (levar também para o projeto de origem)
| Arquivo novo | O que faz |
|---|---|
| `js/piloto.js` | A Iracema toca o projeto pelo mesmo caminho de quem joga: recebe o passo do guia e faz |
| `js/carreira.js` | Pontos (XP), seis níveis e o que cada um destrava. Vale de um projeto para o outro |
| `js/maquinas.js` | Desenhos de trator, microtrator, caminhonete, drone e perfurador, em SVG |

- **Quem decide** (`G.quem`): cada assunto (terra, projeto, mudas, plantio, cuidado, relatório) é da Iracema ou de quem joga. Na primeira partida só o teste da terra é de quem joga. Partida salva antes da 0.6 continua toda com quem joga.
- **Projetos** (`js/projetos.js`): seis, do pedaço de 0,2 ha já cercado ao prazo de quatro anos. `nv` é o nível que abre, `km` a distância do viveiro, `corte` as partes do sítio que entram.
- **Regras novas** (`js/regras.js`): covas antes do plantio (`cavar`), frete pela distância (`frete`), aguar na seca (`ACOES.regar`), adubação verde com colheita (`semearVerde`), equipamentos (`EQUIP`) e método pintado por pedaço (`G.pint`).
- **Tocar no chão** abre o que dá para mandar fazer ali, com preço e diárias. Os avisos não param mais o jogo; só as decisões param.
- **Números do jogo, não de norma**: XP, distâncias, preços, diárias, rendimento dos equipamentos, quilos e ciclo da adubação verde.
- Sem corte e com a mesma semente, o motor dá o mesmo resultado da 0.5 (conferido).

## 0.5.0: equipe em campo, metas, relatório e guia (levar também para o projeto de origem)
| Arquivo novo | O que faz |
|---|---|
| `js/bonecos.js` | Desenha as pessoas da equipe (vem dos bonecos do Rebrota) |
| `js/turma.js` | A equipe anda até o lugar e faz o serviço. Só mostra: a conta já foi feita por `regras.js`, que avisa por `R.ouvinte` |
| `js/autonomia.js` | Os dois guias (Iracema e Seu Zuza) e quanto cada um decide sozinho |
| `js/banco.js` | O banco de sementes por dentro, em primeira pessoa |
| `js/projetos.js` | Os quatro projetos (4 anos, 8 anos, sem prazo e contrato de 5 anos), metas, prorrogação e conferência do relatório |
| `js/guia.js` | O próximo passo: olha a partida e diz uma coisa só para fazer |
| `js/relato.js` | O relatório que o jogador monta para o órgão ambiental |

- **Solo em manchas** (`motor.js`, `SOLOS` e `manchas`): terra comum, areia, barro, terra preta e cascalho mudam água, fertilidade, compactação e vigor. Para o solo antigo, todo igual: `M.criar({manchas: false})`. Jogo salvo antes da 0.5 continua como era.
- **Testes no ponto tocado** (`R.diagnosticar(G, z, k, {x, y})`): mede em volta do ponto, e o resultado da parte é a média dos pontos. Sem o ponto, vale a média da parte, como antes.
- **Tempo**: 15, 8, 3 ou 0,9 segundo por mês (`VEL`, em `tela.js`). O tempo espera a equipe terminar.
- **Mapas de destaque** (`V.modo`, em `vista.js`): solo, crescimento, sintropia, bichos, capim, água, sombra, fertilidade, solo duro, nascidas e por baixo da copa.
- **Números do jogo, não de norma**: metas, prazos, preços, diárias, jeitos das pessoas e efeito de cada solo.
- O relatório traz escrito que não vale como documento oficial.

## 0.4.0: jogar com uma área real (levar também para o projeto de origem)
A pessoa escolhe um KML/KMZ do Google Earth. O jogo lê os satélites, mostra o diagnóstico e monta **um hectare** daquela área.

| Arquivo | O que faz |
|---|---|
| `js/area-real.js` | Lê KML/KMZ, busca os dados, classifica o chão, calcula relevo e córregos, e monta o terreno do jogo |
| `js/real-tela.js` | Tela de escolha, mapa e diagnóstico |
| `js/exemplos-real.js` | Três exemplos prontos na ESEC de Murici (gerado, não editar à mão) |
| `ferramentas/gerar-exemplos.js` | Gera o arquivo acima |
| `ferramentas/arquivo-unico.js` | Junta tudo num HTML só, para testar com dois cliques |

- Dados: Sentinel-2 L2A (10 m, vários meses), ESA WorldCover 2021 (10 m), Copernicus DEM (30 m), IBGE (córregos, UF, bioma, solo) e NASA POWER (chuva).
- `motor.js`, `regras.js`, `vista.js`, `decisoes.js` e `tela.js` aceitam `E.real`. Sem ele, o Sítio Olho d'Água dá o mesmo resultado de antes (mesma semente, 120 meses).
- Do satélite: mata, capim, lavoura, água e relevo. **Estimativa do jogo**: plantinhas nascendo, solo, compactação e formigueiros.
- Limites: área de 0,1 ha a 4 km de ponta a ponta; cana nova e capim alto se confundem; córrego "sugerido pelo relevo" pode não existir; as espécies são da Mata Atlântica de Alagoas.
- MapBiomas ainda não entra: os mapas não abrem direto no navegador. O caminho é deixar um recorte pronto.
- A leitura do KML depende da política de segurança (CSP) do site deixar o navegador acessar os três serviços. Hoje deixa; ver `rebrota-restauracao-worker.md`, parte 3.
- Nunca pôr área de cliente ou imóvel identificável em `exemplos-real.js`: a pasta é pública.

## O que mudou da 0.3 para a 0.3.1 (levar também para o projeto de origem)
1. Nome: "Mata de Volta" virou "Rebrota Restauração Ecológica" (`js/textos.js`, `index.html`). O título quebra em linhas no celular (`css/prad.css`).
2. `js/tela.js`, função `virar`: havia `;` no lugar de `,` e as variáveis `antes` e `ev` ficavam sem declarar. O botão "1 mês" dava erro e o tempo não andava.
3. `js/tela.js`: endereço absoluto das imagens. Antes os ícones eram procurados em `css/img/` e não apareciam.
4. `js/iniciar.js`: a chamada que abre o jogo saiu de dentro do HTML, porque a CSP do site só aceita script em arquivo.
5. Textos (`js/textos.js`): sem os códigos internos das fichas. Três lições corrigidas depois de conferir a fonte:
   - rustificação dura de 15 a 30 dias (Santos, Rio Rural, 2008), e não de 20 a 30;
   - o teste de alelopatia de Moraes et al. (2026) usou gergelim como planta-alvo, e não outra nativa;
   - Angbonda et al. (2024) mediu mudas de autofecundação crescendo menos; não mediu os filhos delas.
6. Caderno > Sobre: aviso de que as fontes ainda estão em revisão, e de que nada é enviado.

## Fontes
Conferidas uma a uma na página ou no resumo em 25/12/2026: ver o PR. As demais existem no levantamento, mas não foram reabertas.
