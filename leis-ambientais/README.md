# Leis ambientais em mapa mental (protótipo)

Página planejada: geohorus.com/leis-ambientais/ . **Ainda não está no ar** (branch `claude/leis-ambientais-mapa-mental`). Publicar só com o OK do Paulo e pelo Predator; o Worker do site precisa de uma rota nova `/leis-ambientais/*` (igual à do Radar: html/js/json da main).

- `index.html` + `app-20261215.js`: a página, sem biblioteca externa (SVG próprio). O Worker guarda .js por 24h: ao mudar o código, renomeie o arquivo com a data e troque o `<script src>`.
- `normas.json`: os dados.
  - `temas`: galhos do mapa.
  - `assuntos`: etiquetas da busca por assunto, com sinônimos sem acento (ex.: "queimada" acha `fogo`).
  - `normas`: uma por nó. `pai` diz onde o nó fica no mapa (`tema:<id>` ou o ID de outra norma) e `rel` a ligação (regulamenta, versão antiga, alterou...). `situacao`: `vigente`, `vigente-alterada` ou `revogada` (com `revogada_por`). `alteracoes`: lista com data e link. `versoes`: textos antigos de um dispositivo, do mais velho ao atual (`atual: true`).
- IDs: os da base de legislação da GEO HORUS (planilha `_METODOLOGIA GEO HORUS\10 - BIBLIOGRAFIA DE REFERENCIA - PLANILHA.xlsx`, mantida pelo IMHOTEP) quando a norma está lá (F-052, AL-093...). `H-xxx` = versão antiga (revogada) cadastrada pelo THOTH; `T-xxx` = norma em vigor que ainda não está na planilha.
- Regra: só fonte oficial (Planalto, órgão, diário oficial). Nada de norma ou artigo sem conferir; o que não foi conferido leva `pendente` e aparece com ⚠️ na ficha.

Link direto: `?q=palavra`, `?assunto=rios,fauna`, `?tema=florestas`, `?esfera=estadual`, `?uf=AL`, `?antigas=0`, `?norma=F-052`, `?lista=1`.

Responsável técnico: Paulo Santos Neto, geógrafo · GEO HORUS · geohorus.com
