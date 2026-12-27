# Rebrota Restauração Ecológica no site (geohorus.com/rebrota-restauracao/)

Jogo de gestão de um PRAD (viveiro, plantio, regeneração e monitoramento até o ano 20), irmão do **Rebrota** (`rebrota/`).

- Origem: "Mata de Volta" 0.3 (23/12/2026). Aqui é a versão **0.4.0**; por enquanto esta pasta é o único lugar do código no GitHub.
- O jogo não usa servidor, não pede cadastro e não manda dados: o progresso fica no navegador (localStorage, chave `prad-gestao-1`; a área real usa outra, `prad-gestao-real-1`).
- Exceção: ao trazer uma área real, o navegador pede imagens e mapas a três serviços públicos (Microsoft Planetary Computer, IBGE e NASA POWER). Vai só o retângulo em volta da área; o arquivo não sai do aparelho.
- Quem serve a pasta é o Worker `geohorus-site`: rota em `rebrota-restauracao-worker.md`.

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
