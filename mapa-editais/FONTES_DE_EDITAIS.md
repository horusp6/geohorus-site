# Onde procurar editais e financiamentos

Lista fixa das páginas que a varredura semanal confere (toda segunda de manhã). O robô diário do Radar lê os feeds oficiais listados em `radar/fontes.json` e põe as pistas em `radar/novidades.json` (editais_para_conferir).
Vale para o mapa de editais (`editais.json`) e para o Radar (`../radar/internacional.json`).

**Regras**
- Só entra edital conferido na página oficial de quem paga ou de quem gere o dinheiro. Notícia de jornal ou agregador serve só de pista.
- `aberto` só com prazo lido na fonte. Sem prazo publicado: `continuo` (fluxo contínuo) ou `acompanhar`.
- Item novo: troque `conferido` e `atualizado`, preencha `publico[]` e `tipos[]`.
- Página que muda de endereço: corrija aqui.
- Agregadores (pistas, nunca fonte): fundsforngos.org, terravivagrants.org, prosas.com.br, capta.org.br, conecta.inescbrasil.org.

Última revisão da lista: 17/12/2026.

## 1. Governo federal (Brasil)
| Quem | Onde olhar |
|---|---|
| MMA, FNMA | https://www.gov.br/mma/pt-br/composicao/secex/dfre/fundo-nacional-do-meio-ambiente/editais-e-termos-de-referencia-1/editais |
| MMA, Prospera (sociobioeconomia) | https://www.gov.br/mma/pt-br/composicao/sbc/dpeb/programa-nacional-de-sociobioeconomia-prospera/Editais |
| MDA, editais de chamamento | https://www.gov.br/mda/pt-br/acesso-a-informacao/participacao-social/Editais-de-chamamento-publico |
| Ministério da Cultura, inscrições abertas | https://www.gov.br/cultura/pt-br/assuntos/editais/inscricoes-abertas |
| Mapa da Cultura (MinC) | https://mapa.cultura.gov.br/ |
| Ministério das Cidades, Novo PAC Seleções | https://www.gov.br/cidades/pt-br/novo-pac-selecoes-2026 |
| Ibama, conversão de multas | https://www.gov.br/ibama/pt-br/servicos/conversao-multas-ambientais |
| CNPq, chamadas | https://www.gov.br/cnpq/pt-br/chamadas |
| Finep, chamadas públicas | https://www.finep.gov.br/chamadas-publicas |
| ANEEL, Programa de Eficiência Energética | https://www.gov.br/aneel/pt-br/assuntos/programa-de-eficiencia-energetica/chamadas-publicas |
| Transferegov (programas abertos para estados, municípios e organizações) | https://www.gov.br/transferegov/pt-br |
| CAIXA, FEP (Portal SIFEP) | https://www.concessoes.caixa.gov.br/sifep-portal/#/chamamentoPublico |

## 2. Bancos e fundos públicos
| Quem | Onde olhar |
|---|---|
| BNDES, Fundo Clima, Floresta Viva, Rio Doce, Periferias | https://www.bndes.gov.br (páginas de cada fundo) |
| Funbio, chamadas (Floresta Viva e outras) | https://chamadas.funbio.org.br/ |
| FBDS, Floresta Viva Caatinga | https://floresta-viva.fbds.org.br/ |
| Banco do Nordeste, Fundeci e FNE Verde | https://www.bnb.gov.br/fundeci/editais e https://www.bnb.gov.br/fne-verde |
| Banco da Amazônia, Amabio e FNO | https://www.bancoamazonia.com.br/programa-amabio |
| Floresta+ Amazônia (PNUD/MMA) | https://www.florestamaisamazonia.org.br/editais/ |
| MapBiomas, prêmio | https://brasil.mapbiomas.org/premio-mapbiomas/ |

## 3. Os 27 estados
Quatro portas em cada estado: a FAP (pesquisa e inovação), a secretaria ou instituto de meio ambiente, a de cultura e a de assistência social. Mais o Mapa Cultural do estado, onde houver. A última coluna diz quais já estão no robô diário do Radar (radar/fontes.json), que lê os feeds e separa o que tem edital no título.

`*` = o site não abre de fora do Brasil (nem da nuvem nem por VPN); conferir no navegador, de uma conexão brasileira.

| UF | FAP (pesquisa) | Meio ambiente | Cultura | Assistência social | Mapa Cultural | No robô do Radar |
|---|---|---|---|---|---|---|
| AC | https://fapac.ac.gov.br/ | https://sema.ac.gov.br/ | (Fundação Elias Mansour: endereço não achado em 17/12) | https://seasdh.ac.gov.br/ |  |  |
| AL | https://www.fapeal.br/ | https://www2.ima.al.gov.br/ (IMA); Semarh: semarh.al.gov.br * | cultura.al.gov.br * | Seades AL: endereço a conferir do Brasil |  | fapeal |
| AP | fapeap.portal.ap.gov.br * | sema.portal.ap.gov.br * | secult.portal.ap.gov.br * | sims.portal.ap.gov.br * |  |  |
| AM | fapeam.am.gov.br * | https://www.sema.am.gov.br/ | https://cultura.am.gov.br/ | https://www.seas.am.gov.br/ |  | sema-am, seas-am |
| BA | https://www.ba.gov.br/fapesb/ | https://www.ba.gov.br/meioambiente/ | https://www.ba.gov.br/cultura/ | https://www.ba.gov.br/social/ |  | fapesb, sema-ba, secult-ba |
| CE | https://www.ce.gov.br/funcap * | https://www.ce.gov.br/sema * | https://www.ce.gov.br/secult * | https://www.ce.gov.br/sps * | https://mapacultural.secult.ce.gov.br/ |  |
| DF | fap.df.gov.br * | sema.df.gov.br * | cultura.df.gov.br * | sedes.df.gov.br * |  |  |
| ES | https://fapes.es.gov.br/ | https://seama.es.gov.br/ | https://secult.es.gov.br/ | https://setades.es.gov.br/ |  |  |
| GO | https://goias.gov.br/fapeg/ | https://goias.gov.br/meioambiente/ | https://goias.gov.br/cultura/ | https://goias.gov.br/social/ | https://mapagoiano.cultura.go.gov.br/ | fapeg, semad-go, secult-go, social-go |
| MA | https://www.fapema.br/ | https://www.sema.ma.gov.br/ | https://www.cultura.ma.gov.br/ | https://sedes.ma.gov.br/ |  | fapema |
| MT | https://www.fapemat.mt.gov.br/ | https://www.sema.mt.gov.br/ | https://www.secel.mt.gov.br/ | https://www.setasc.mt.gov.br/ |  |  |
| MS | https://www.fundect.ms.gov.br/ | https://www.semadesc.ms.gov.br/ | https://www.fundacaodecultura.ms.gov.br/ | https://www.sead.ms.gov.br/ |  | fundect, semadesc-ms, fcms, sead-ms |
| MG | https://fapemig.br/ | https://meioambiente.mg.gov.br/ | https://www.secult.mg.gov.br/ | https://social.mg.gov.br/ |  |  |
| PA | https://www.fapespa.pa.gov.br/ | https://www.semas.pa.gov.br/ | https://www.secult.pa.gov.br/ | seaster.pa.gov.br * | https://mapacultural.pa.gov.br/oportunidades/ | fapespa |
| PB | fapesq.rpp.br * | https://sudema.pb.gov.br/ | https://paraiba.pb.gov.br/diretas/secretaria-da-cultura | https://paraiba.pb.gov.br/diretas/secretaria-de-desenvolvimento-humano | https://mapacultural.pb.gov.br/ | sudema-pb |
| PR | https://www.fappr.pr.gov.br/ | https://www.iat.pr.gov.br/ | https://www.cultura.pr.gov.br/ | https://www.desenvolvimentosocial.pr.gov.br/ |  | fappr, iat-pr, cultura-pr, social-pr |
| PE | https://www.facepe.br/ (instável em 17/12) | https://semas.pe.gov.br/ | https://www.cultura.pe.gov.br/ | https://www.sas.pe.gov.br/ | https://mapacultural.pe.gov.br/ | semas-pe, sas-pe |
| PI | https://www.fapepi.pi.gov.br/ | https://www.semarh.pi.gov.br/ | secult.pi.gov.br * | https://portal.pi.gov.br/sasc/ |  | fapepi, sasc-pi |
| RJ | https://www.faperj.br/ | inea.rj.gov.br * | https://cultura.rj.gov.br/ | rj.gov.br * |  | faperj, cultura-rj |
| RN | fapern.rn.gov.br * | idema.rn.gov.br e semarh.rn.gov.br * | fja.rn.gov.br (Fundação José Augusto) * | sethas.rn.gov.br * |  |  |
| RS | https://fapergs.rs.gov.br/inicial | https://sema.rs.gov.br/inicial | https://cultura.rs.gov.br/inicial | https://social.rs.gov.br/inicial |  |  |
| RO | https://rondonia.ro.gov.br/fapero/ | https://rondonia.ro.gov.br/sedam/ | rondonia.ro.gov.br/sejucel/ * | https://rondonia.ro.gov.br/seas/ |  |  |
| RR | (endereço da FAP de Roraima não achado em 17/12) | https://femarh.rr.gov.br/ | https://secult.rr.gov.br/ | https://setrabes.rr.gov.br/ |  | setrabes-rr |
| SC | https://fapesc.sc.gov.br/ | https://www.ima.sc.gov.br/ | https://www.cultura.sc.gov.br/ | https://www.sas.sc.gov.br/ |  | fapesc, ima-sc |
| SP | https://fapesp.br/ | https://semil.sp.gov.br/ | https://www.cultura.sp.gov.br/ | https://www.desenvolvimentosocial.sp.gov.br/ |  | semil-sp |
| SE | fapitec.se.gov.br * | semac.se.gov.br * | funcap.se.gov.br * | seasic.se.gov.br * |  |  |
| TO | to.gov.br/fapt * | to.gov.br/semarh e to.gov.br/naturatins * | to.gov.br/secult * | to.gov.br/setas * | https://mapa.cultura.to.gov.br/ |  |


Também ajudam: os portais de editais de cada governo (ex.: https://www.ma.gov.br/todos-os-editais), o Diário Oficial do estado e, para cultura, o Mapa da Cultura federal (https://mapa.cultura.gov.br/), que reúne oportunidades de vários estados e municípios.

## 4. Fundos da sociedade civil (Brasil)
| Quem | Onde olhar |
|---|---|
| Fundo Ecos (ISPN) | https://fundoecos.org.br/editais/ |
| Fundo Casa Socioambiental | https://casa.org.br/chamadas/ |
| Fundo Brasil de Direitos Humanos | https://www.fundobrasil.org.br/ |
| Fundo Baobá | https://editais.baoba.org.br/ |
| FAS (Amazônia) | https://fas-amazonia.org/ |
| Petrobras Cultural, Instituto Cultural Vale | https://petrobras.com.br/cultural/selecoes-publicas-culturais e https://institutoculturalvale.org/editais |

## 5. De fora, abertos a quem está no Brasil
| Quem | Onde olhar |
|---|---|
| Japão, APC (ONG e prefeitura) | Recife (Nordeste): https://www.recife.br.emb-japan.go.jp/itpr_pt/cooperacao_economica.html ; Belém: https://www.belem.br.emb-japan.go.jp/itpr_pt/cooperacao_economica.html ; regras: https://www.br.emb-japan.go.jp/itpr_pt/sobre_apc.html |
| Alemanha, pequenos projetos (consulado no Recife) | https://brasil.diplo.de/ (edital em PDF do Consulado-Geral no Recife) |
| Alemanha, IKI Small Grants | https://iki-small-grants.de/funding/ |
| Canadá, FCIL Brasil | https://www.international.gc.ca/world-monde/funding-financement/cfli-fcil/brazil-bresil.aspx?lang=por |
| Austrália, Direct Aid Program | https://brazil.embassy.gov.au/bras/direct_aid_program.html |
| Rufford Small Grants | https://apply.ruffordsmallgrants.org |
| Fundo Mohamed bin Zayed (espécies) | https://www.speciesconservation.org/grants/timetable |
| The Pollination Project | https://thepollinationproject.org/apply/ |
| CEPF (Cerrado) | https://www.cepf.net/our-work/biodiversity-hotspots/cerrado |
| Darwin Initiative (Reino Unido) | https://www.darwininitiative.org.uk/apply/ |
| Whitley Award | https://whitleyaward.org/apply-for-conservation-funding/apply-for-a-whitley-award/ |
| National Geographic Society | https://www.nationalgeographic.org/society/grants-and-investments/ |
| UK PACT Brasil | https://www.ukpact.co.uk/country-programme/brazil |
| Conservation Leadership Programme | https://www.conservationleadershipprogramme.org/grants/grant-overview/future-conservationist-award/ |
| Embaixada dos EUA (avisos de financiamento) | https://simpler.grants.gov/ (buscar "Brazil") |

## 6. Europa e América do Norte (Radar internacional)
| Quem | Onde olhar |
|---|---|
| Horizonte Europa | https://www.ffg.at/en/europa/heu/nature |
| Alemanha, IKI Medium Grants | https://www.international-climate-initiative.com/en/find-funding/ |
| EEA Grants Portugal | (ver link no `internacional.json`) |
| Irlanda, restauração da natureza | https://www.gov.ie/en/department-of-housing-local-government-and-heritage/ |
| NASA ROSES, NFWF, 2 Billion Trees (Canadá) | links no `internacional.json` |
