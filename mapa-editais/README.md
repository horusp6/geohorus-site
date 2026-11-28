# Mapa de comunidades e editais de restauração

Página pública da GEO HORUS (rota planejada: geohorus.com/mapa-editais/). O Worker do site busca estes arquivos na branch `main` e serve cada um com o tipo certo.

- `index.html` + `app.js`: a página (Leaflet 1.9.4 pelo cdnjs).
- `base.json`: contorno dos estados, biomas, semiárido, terras indígenas e as comunidades.
- `editais.json`: editais e listas oficiais de municípios. **É o único arquivo da conferência de 15 em 15 dias.** Edital com prazo vencido some da página sozinho no dia seguinte ao prazo.
- `uf/<UF>.json`: vegetação, rios, nascentes, municípios com indicadores, UCs e áreas prioritárias de cada estado, baixados só quando o mapa chega no estado.

Dados públicos (Brasil, 27 estados): Incra (SIPRA 03/2026 e Acervo Fundiário, cópia de 08/2026 no Internet Archive), Fundação Cultural Palmares (04/2025), IBGE Censo 2022 (territórios quilombolas), MMA/CNUC 08/2025, FUNAI 06/2025 via IPEA, MapBiomas Coleção 11 (2025), IBGE (malha, biomas, vegetação 1:250.000 e BC250 nos estados com camada detalhada), MMA (áreas prioritárias), SUDENE (semiárido) e FBDS (municípios do Recaatingar). Sempre leia o edital oficial antes de montar uma proposta.

Responsável técnico: Paulo Santos Neto, geógrafo · GEO HORUS · geohorus.com
