# Rebrota Restauração Ecológica no site (geohorus.com/rebrota-restauracao/)

Jogo de gestão de um PRAD (viveiro, plantio, regeneração e monitoramento até o ano 20), irmão do **Rebrota** (`rebrota/`).

- Origem: "Mata de Volta" 0.3 (23/12/2026). Aqui é a versão **0.3.1**; por enquanto esta pasta é o único lugar do código no GitHub.
- O jogo não usa servidor, não pede cadastro e não manda dados: o progresso fica no navegador (localStorage, chave `prad-gestao-1`).
- Quem serve a pasta é o Worker `geohorus-site`: rota em `rebrota-restauracao-worker.md`.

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
