# Painel das Olimpíadas do Conhecimento (protótipo, 20/12/2026)

Página `geohorus.com/olimpiadas/`: medalhas da **OBMEP** (2019, 2021–2026) e da **OBI** (2019–2026) por estado, município e instituição.

| Arquivo | O que é |
|---|---|
| `index.html` + `olimpiadas.js` | a página, sem biblioteca externa |
| `dados.json` | dados prontos (gerado por `scripts/montar.py`) |
| `scripts/obmep.py` | coleta as listas públicas de medalhistas da OBMEP (premiacao.obmep.org.br), por UF, medalha e rede |
| `scripts/obi.py` | coleta os quadros de medalhas da OBI (olimpiada.ic.unicamp.br/passadas/OBIxxxx/qmerito/) |
| `scripts/montar.py` | junta tudo, agrupa campi (IFs, CEFETs, Pedro II), põe população (Censo 2022) e contorno dos estados (IBGE) |

## Regras
- **LGPD:** a coleta descarta o nome do aluno e do professor na hora. `dados.json` só tem contagem por escola, ano, olimpíada e medalha.
- Formato de `dados.json`: `escolas` = `[nome, município, UF, rede M/E/F/P, instituição ou null]`; `reg` = `[escola, olimpíada, ano, ouro, prata, bronze]`.
- Com "Todas" as olimpíadas, ano em que alguma não teve prova (2020, sem OBMEP) fica fora das somas.
- Ficha da instituição: `?ficha=I:IFAL` abre direto; botão de PDF usa a impressão do navegador (uma folha).
- A OBI mais recente fica em `/resultados/qmerito/` até virar edição passada (ver `obi.py`).
- Links diretos: `?uf=AL`, `?q=IFAL`, `#inst`, `#comparar`, `#metodo`.

## Para refazer os dados
Os scripts gravam em `/tmp/olimdata/`. Rodar `obmep.py` (≈5 min, 6 conexões), `obi.py`, baixar `uf.geojson`, `ufs.json` e `pop.json` do IBGE (endereços em `montar.py`) e rodar `montar.py`; copiar `/tmp/olimdata/dados.json` para cá.

## Próximos passos
ONHB, OBF, OBQ, OBB, OBA, Olimpíada de Geografia, OBR, ONC; ligar cada escola ao código INEP (Censo Escolar) para medalha por aluno e Indicador de Regularidade do Docente (rotatividade de professores).

- Ao atualizar dados ou código, trocar o `?v=` em `index.html` e em `olimpiadas.js` (o site guarda os arquivos por até 1 hora).
