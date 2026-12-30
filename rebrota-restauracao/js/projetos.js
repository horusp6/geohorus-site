/* ============================================================================
   PradProjetos: os projetos que se pode pegar, com prazo e metas, e o relatório que o jogador monta para o órgão ambiental. Sem tela.
   Projetos, contratantes, prazos e metas são do jogo [N]. Não são norma: a norma federal de PRAD não dá número mínimo
   (IBAMA, IN 14/2024). As metas foram calibradas jogando: bem cuidado cumpre, cuidado pela metade não.
   ============================================================================ */
(function (raiz) {
'use strict';
const nodo = typeof module !== 'undefined' && module.exports, M = nodo ? require('./motor.js') : raiz.PradMotor, R = nodo ? require('./regras.js') : raiz.PradRegras;
const pct = v => Math.round(v * 100) + '%', num = v => Math.round(v).toLocaleString('pt-BR');
/* o que se mede em cada meta: nome, valor agora, como se escreve, e se é melhor para cima (1) ou para baixo (-1) */
const MEDE = {
  cob: {n: 'Copa cobrindo o chão', v: r => r.cob, f: pct, s: 1}, capim: {n: 'Capim', v: r => r.capim, f: pct, s: -1},
  regen: {n: 'Nativas nascendo sozinhas por hectare', v: r => r.regenHa, f: num, s: 1}, esp: {n: 'Espécies nativas na área', v: r => r.esp, f: num, s: 1},
  altura: {n: 'Altura das árvores mais altas', v: r => r.hdom, f: v => v.toFixed(1).replace('.', ',') + ' m', s: 1}, bichos: {n: 'Tipos de bicho que já vieram', v: (r, G) => Object.keys(G.E.chegou || {}).length, f: num, s: 1},
  rel: {n: 'Relatórios entregues no prazo', v: (r, G) => Object.values(G.entregues).filter(e => !e.perdeu).length, f: num, s: 1}
};
/* do mais fácil ao mais difícil. nv: nível que destrava · km: distância até o viveiro · corte: só estas partes do sítio */
const LISTA = {
  primeira: {n: 'Um pedaço na beira da mata', quem: 'Dona Nininha', ic: 't-muda2', nivel: 'Começo', nv: 1, km: 4, d: 'Pouca área, já cercada, encostada na mata. O viveiro do povoado tem as mudas, e Seu Cícero ajuda a plantar.', corte: ['mata'], ini: 3, ligeiro: 1, cercado: 1, mudas: {aroeira: 70, inga: 70, paupombo: 60, pitanga: 60, araca: 55, paubrasil: 55}, gente: ['cicero'], curral: [74, 12, 9], prazo: 0, valor: .9, caixa: 6500, marcos: [12, 24], parcela: {12: .25, 24: .25}, metas: {cob: .5, capim: .35, rel: 1}},
  segunda: {n: 'A encosta do gado', quem: 'Dona Nininha', ic: 'b-vaca', nivel: 'Fácil', nv: 2, km: 12, d: 'Agora entra a encosta, com gado solto e terra dura. É aqui que você aprende a fazer a própria muda.', corte: ['mata', 'encosta'], prazo: 0, valor: 1.15, caixa: 13000, marcos: [12, 24, 36], parcela: {12: .2, 24: .15, 36: .15}, metas: {cob: .55, capim: .4, rel: 2, bichos: 8}},
  livre: {n: 'A mata da família', quem: 'Dona Nininha', ic: 't-mata', nivel: 'Médio', nv: 3, km: 35, d: 'Ninguém cobra data. Ela quer ouvir o riacho e ver bicho de novo. Acaba quando as metas forem cumpridas.', prazo: 0, valor: 1, caixa: 14000, marcos: [12, 24, 36, 60], metas: {cob: .8, regen: 700, esp: 20, altura: 10, bichos: 12}},
  cinco: {n: 'Contrato de cinco anos', quem: 'Contratante do PRAD', ic: 't-mesa', nivel: 'Exige mais', nv: 4, km: 20, d: 'Quatro relatórios, aos 12, 24, 36 e 60 meses depois do plantio. Cada um paga conforme o resultado.', prazo: 0, contrato: 1, valor: 1, caixa: 14000, marcos: [12, 24, 36, 60], metas: {cob: .7, regen: 500, esp: 10, rel: 4}},
  oito: {n: 'Oito anos para virar mata', quem: 'Empresa que abriu uma estrada', ic: 't-placa', nivel: 'Difícil', nv: 5, km: 60, d: 'É compensação: a empresa derrubou em outro lugar e paga por mata de verdade aqui. Mais tempo, meta mais alta.', prazo: 96, valor: 1.15, caixa: 14000, marcos: [12, 24, 36, 60, 84], parcela: {12: .1, 24: .1, 36: .1, 60: .1, 84: .1}, metas: {cob: .8, capim: .32, regen: 800, altura: 8, rel: 5}},
  quatro: {n: 'Quatro anos para recuperar', quem: 'Ministério Público', ic: 't-bandeirola', nivel: 'Muito difícil', nv: 6, km: 90, d: 'O sítio assinou um acordo. Em quatro anos a mata tem de estar fechando, ou vem multa.', prazo: 48, valor: .9, caixa: 13000, marcos: [12, 24, 36], parcela: {12: .15, 24: .15, 36: .2}, metas: {cob: .5, capim: .45, regen: 450, rel: 3}}
};
/* grava o projeto na partida nova. Área real sem mata perto recebe menos semente: a meta do que nasce sozinho acompanha */
function comecar(G, id) { const P = LISTA[id] || LISTA.cinco, k = LISTA[id] ? id : 'cinco', E = G.E, metas = Object.assign({}, P.metas); if (E.real) { const f = .4 + .6 * Math.min(1, E.real.paisagem); if (metas.regen) metas.regen = Math.round(metas.regen * f / 50) * 50; if (metas.bichos) metas.bichos = 7; if (metas.esp) metas.esp = Math.min(metas.esp, 15); }
  G.proj = {id: k, km: E.real ? 15 : P.km, ligeiro: P.ligeiro || 0, prazo: P.prazo, marcos: P.marcos, parcela: P.parcela || null, metas, contrato: P.contrato || 0, mais: 0}; G.valor = Math.round(G.valor * P.valor / 500) * 500; G.din = P.caixa;
  if (P.cercado) { M.acoes.cercar(E); G.obras.cerca = true; } if (E.corte && E.palicada) G.obras.palicada = true;
  if (P.ligeiro) { G.sabe = {}; for (const k of ['encharcou', 'raizpodre', 'seca', 'capim', 'formiga', 'gado', 'mudaruim', 'pegamento', 'foice', 'sombra', 'velhice', 'calcario', 'enxurrada', 'fogo', 'acaso']) G.sabe[k] = 1; } // no primeiro projeto a causa da morte aparece logo
  if (P.gente) for (const k of P.gente) R.contratar(G, k);
  if (P.mudas) for (const sp in P.mudas) G.lotes.push(R.lote(G, {sp, n: P.mudas[sp], rec: 't280', sub: 'comercial', ad: 'lenta', idade: 5, h: 32, pronta: 1, rust: 1, mat: 18, de: 'Viveiro do povoado'}));
  if (P.curral) { const [x, y, r] = P.curral; for (let c = 0; c < 2500; c++) { const d = Math.hypot((c % 50 * 2 + 1 - x) / 1.5, (c / 50 | 0) * 2 + 1 - y); if (d < r && M.plantavel(E, c)) E.comp[c] = Math.max(E.comp[c], .86 - d / r * .22); } }
  return G; }
/* o que a partida nova precisa saber antes de criar o terreno */
const opcoes = id => { const P = LISTA[id] || {}; return {corte: P.corte, ini: P.ini}; };
const dados = G => G.proj && LISTA[G.proj.id] || LISTA.cinco;
let _r = null, _rt = ''; const med = G => { const k = G.E.base + '/' + G.E.t + '/' + G.E.arv.length + '/' + (G.hist || []).length; if (k !== _rt) { _r = M.medir(G.E); _rt = k; } return _r; };
function metas(G) { const l = G.proj ? G.proj.metas : LISTA.cinco.metas, r = med(G); return Object.keys(l).map(k => { const d = MEDE[k], v = d.v(r, G), alvo = k === 'regen' ? Math.min(l[k], dados(G).metas.regen || l[k]) : l[k], ok = d.s > 0 ? v >= alvo - 1e-6 : v <= alvo + 1e-6; return {k, n: d.n, v, alvo, ok, tv: d.f(v), ta: (d.s > 0 ? '' : 'até ') + d.f(alvo), p: M.cl(d.s > 0 ? v / alvo : v <= alvo ? 1 : (1 - v) / (1 - alvo), 0, 1)}; }); }
const falta = G => G.proj && G.proj.prazo ? G.proj.prazo + G.proj.mais - G.E.t : null;
/* no fim do mês: o prazo venceu? as metas sem prazo foram cumpridas? devolve null ou {bom, metas, pode} */
function confere(G, agora) { const P = G.proj; if (!P || P.contrato || P.saiu) return null; const l = metas(G), ok = l.filter(a => a.ok).length; if (P.prazo) { if (falta(G) > 0 && !agora) return null; return {bom: ok === l.length, ok, l, quase: ok >= l.length - 1, pode: !P.mais}; } if (ok === l.length && G.plantio0) return {bom: true, ok, l}; return null; }
function prorroga(G) { G.proj.mais = 12; G.rep = M.cl(G.rep - 8, 0, 100); const v = Math.min(3000, Math.max(0, G.din * .2)); G.din -= v; G.gasto['multa e taxa'] = (G.gasto['multa e taxa'] || 0) + v; return v; }

/* ---------- o relatório que vai para o órgão ambiental ---------- */
const PROB = {capim: 'Capim alto competindo com as mudas', mortes: 'Mudas mortas acima do esperado', formiga: 'Ataque de saúva', erosao: 'Erosão no terreno', fogo: 'Fogo na área', invasora: 'Leucena, planta invasora', nenhum: 'Nenhum problema importante'};
const FAZER = {capina: 'Controlar o capim', replantio: 'Replantar as falhas', isca: 'Combater a formiga', aceiro: 'Abrir aceiro', obra: 'Conter a erosão', invasora: 'Arrancar a invasora', acompanhar: 'Só acompanhar'};
const REMEDIO = {capim: ['capina'], mortes: ['replantio'], formiga: ['isca'], erosao: ['obra'], fogo: ['aceiro'], invasora: ['invasora']};
const CONC = {sim: 'A área está no caminho: metas do período atingidas', parte: 'A área avança, mas parte das metas ainda não foi atingida', nao: 'A área não atingiu o esperado e precisa de correção'};
/* o que de fato aconteceu desde o último relatório: é com isto que o órgão compara */
function real(G, r) { const E = G.E, de = E.t - 12, m = (G.perdas || []).filter(p => p[0] > de), soma = l => l.reduce((a, p) => a + p[4], 0), o = {}; if (r.capim > .45) o.capim = `Capim cobrindo ${pct(r.capim)} nas parcelas.`; if (soma(m) > Math.max(40, G.plantadas * .15)) o.mortes = `${num(soma(m))} mudas morreram em doze meses.`; if (soma(m.filter(p => p[1] === 'formiga')) > 25) o.formiga = `${num(soma(m.filter(p => p[1] === 'formiga')))} mudas perdidas para a saúva.`; if (E.queimou && E.t - E.queimou.t < 12) o.fogo = 'O fogo passou pela área neste período.'; if (r.inv > 2) o.invasora = 'Há leucena dentro das parcelas.'; if (!E.real && !E.palicada) o.erosao = 'O rasgo de erosão continua sem obra.'; return o; }
function servicos(G) { const c = {}, ult = (G.rels || []).length ? G.rels[G.rels.length - 1].t : -1; for (const [t, n] of G.hist || []) if (t >= ult) { const k = String(n).replace(/ de \d+$/, ''); c[k] = c[k] || {n: k, q: 0, m: 0}; c[k].q++; const u = / de (\d+)$/.exec(n); if (u) c[k].m += +u[1]; } const p = (G.pontos || []).filter(a => a.t >= ult).length; if (p) c.t = {n: 'Testes de solo e de campo', q: p, m: 0}; return Object.values(c); }
/* f: {serv:{}, prob:{}, faz:{}, conc} → lista do que o analista devolveria */
function pendencias(G, f, marco, r) { const l = [], a = marco ? R.avaliar(marco, r) : null, v = real(G, r), P = Object.keys(f.prob).filter(k => f.prob[k] && k !== 'nenhum'), F = Object.keys(f.faz).filter(k => f.faz[k]);
  if (!Object.keys(f.serv).some(k => f.serv[k])) l.push({t: 'Diga o que foi feito no período. Sem isso não há o que analisar.'});
  if (!P.length && !f.prob.nenhum) l.push({t: 'Faltou marcar os problemas encontrados, ou dizer que não houve nenhum.'});
  for (const k in v) if (!f.prob[k]) l.push({t: `${v[k]} Isso não aparece no relatório.`, grave: f.prob.nenhum ? 1 : 0});
  for (const k of P) if (REMEDIO[k] && !REMEDIO[k].some(x => f.faz[x])) l.push({t: `Você aponta “${PROB[k].toLowerCase()}” e não diz o que vai fazer.`});
  if (!F.length) l.push({t: 'Falta dizer os próximos passos.'});
  if (!f.conc) l.push({t: 'Falta a conclusão.'}); else if (a) { const pior = Math.min(...a.map(x => x[2])); if (f.conc === 'sim' && pior < 2) l.push({t: `A conclusão diz que atingiu, mas “${a.find(x => x[2] === pior)[0].toLowerCase()}” ficou ${pior ? 'só no mínimo' : 'abaixo do mínimo'}.`, grave: 1}); if (f.conc === 'nao' && pior === 2) l.push({t: 'Os números estão todos adequados, e a conclusão diz o contrário.'}); }
  return l; }
const API = {opcoes, LISTA, MEDE, PROB, FAZER, CONC, REMEDIO, comecar, dados, metas, falta, confere, prorroga, real, servicos, pendencias};
if (nodo) module.exports = API; else raiz.PradProjetos = API;
})(typeof self !== 'undefined' ? self : this);
