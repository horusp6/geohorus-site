/* ============================================================================
   PradFases: em que ponto a mata está, e o que mudou nos últimos meses, em palavras de todo dia. Sem tela.
   As cinco fases e a porcentagem são do jogo [N]. A classificação oficial em Alagoas é a da Resolução CONAMA 28/1994.
   ============================================================================ */
(function (raiz) {
'use strict';
const nodo = typeof module !== 'undefined' && module.exports, M = nodo ? require('./motor.js') : raiz.PradMotor, R = nodo ? require('./regras.js') : raiz.PradRegras, T = nodo ? require('./textos.js') : PRAD_TXT;
const num = v => Math.round(v).toLocaleString('pt-BR'), pct = v => Math.round(v * 100) + '%', dec = v => v.toFixed(2).replace('.', ',');
/* nome, o que se vê, por que chegou aqui, o que vem agora */
const FASES = [
  {n: 'Pasto', ve: 'Só capim, com uma ou outra planta da mata escondida.', pq: 'O capim pega toda a luz e quase nada cresce.', vem: 'Preparar a terra e plantar.'},
  {n: 'Mudas no chão', ve: 'As mudas estão na terra, ainda menores que o capim.', pq: 'Cova, adubo e chuva dão o empurrão do começo.', vem: 'Agora o perigo é o capim, a formiga e a seca. Quem passar do primeiro ano tem boa chance.'},
  {n: 'Moita', ve: 'As plantas que crescem rápido já passaram do capim e fazem as primeiras sombras.', pq: 'Com o capim limpo, a muda teve luz e água para subir.', vem: 'Quanto mais sombra, menos capim. Falta pouco para a mata se defender sozinha.'},
  {n: 'Capoeira', ve: 'As copas estão se encontrando e o chão tem sombra.', pq: 'Sem sol, o capim perde força. A roçada quase não é mais precisa.', vem: 'Os bichos trazem semente da mata vizinha e novas plantas começam a nascer sozinhas.'},
  {n: 'Mata jovem', ve: 'A copa fechou, as árvores passaram de 7 metros e outras nascem embaixo delas.', pq: 'Bicho, vento e fruto já fazem o plantio por você.', vem: 'Daqui em diante é deixar o tempo trabalhar e vigiar fogo e invasora.'}
];
const alturaMedia = G => { let h = 0, n = 0; for (const t of G.E.arv) if (t.o === 'plantio') { h += t.h; n++; } return n ? h / n : 0; };
function fase(G, r) { if (!G.plantio0) return 0; r = r || M.medir(G.E); return r.cob >= .75 && r.hdom >= 7 && r.regenHa >= 400 ? 4 : R.idade(G) >= 8 && r.cob >= .45 && r.hdom >= 2.5 ? 3 : R.idade(G) >= 4 && (r.cob >= .18 || alturaMedia(G) >= 1.2) ? 2 : 1; }
/* quanto da mata já voltou: metade é sombra, o resto é altura, planta nascendo sozinha e bicho */
function bruto(G, r) { r = r || M.medir(G.E); const c = v => M.cl(v, 0, 1); return .5 * c(r.cob / .8) + .2 * c(r.hdom / 8) * (G.plantio0 ? 1 : 0) + .15 * c(r.regenHa / 800) + .15 * c(Object.keys(G.E.chegou || {}).length / 10); }

/* o pasto de onde se partiu vale zero */
function volta(G) { const v = bruto(G); if (G.v0 == null) G.v0 = G.plantio0 ? .15 : v; return M.cl((v - G.v0) / (1 - G.v0), 0, 1); }

/* ---------- o que mudou ---------- */
const minha = G => (G.seg || []).find(a => a.id === G.minha && !a.fim) || (G.seg || []).find(a => !a.fim) || null;
function retrato(G) { const E = G.E, r = M.medir(E); let h = 0, n = 0; for (const t of E.arv) if (t.o === 'plantio' && t.id !== G.minha) { h += t.h; n++; } const m = minha(G), a = m && E.arv.find(t => t.id === m.id); return {t: E.t, cob: r.cob, cap: r.capim, hm: n ? h / n : 0, n, rg: r.regen, bi: Object.keys(E.chegou || {}).length, pl: G.plantadas, mi: a ? a.id : 0, mh: a ? a.h : 0, ch: 0}; }
const LIM = {capim: 'O capim está atrapalhando.', agua: 'Está faltando água.', enc: 'O chão encharcou.', solo: 'A terra é fraca.', luz: 'Uma está fazendo sombra na outra.', muda: 'Muda fraca demora a pegar.', praga: 'A formiga cortou folha.', raiz: 'A raiz sofreu com a água.'};
/* compara dois retratos e conta em até quatro linhas: {t: título, l: [[ícone, texto, 1 bom | 0 neutro | -1 ruim]]} */
function balanco(G, a, b) {
  const l = [], cm = Math.round((b.hm - a.hm) * 100), s = (G.serie || [])[(G.serie || []).length - 1] || [], lim = s[7] > .3 ? LIM[s[6]] || '' : '', chuva = b.ch / Math.max(1, b.t - a.t), lig = G.proj && G.proj.ligeiro, sabe = G.sabe || {}, cr = b.t - a.t;
  const mort = {}; let m = 0; for (const p of G.perdas || []) if (p[0] > a.t && p[0] <= b.t) { m += p[4]; mort[p[1]] = (mort[p[1]] || 0) + p[4]; } const pc = Object.keys(mort).sort((x, y) => mort[y] - mort[x])[0];
  if (b.n > 3) l.push(cm >= 3 * cr ? ['t-muda3', `As mudas cresceram ${cm} cm. ${chuva > 110 ? 'Choveu bem.' : lim ? 'Podia ser mais: ' + lim[0].toLowerCase() + lim.slice(1) : 'Tiveram luz e água.'}`, 1] : ['t-muda3', `As mudas quase não cresceram. ${lim || (chuva < 60 ? 'Choveu pouco.' : 'A raiz cresce primeiro.')}`, cm < cr ? -1 : 0]);
  if (m) l.push(['t-mudamorta', `${m === 1 ? 'Morreu 1' : `Morreram ${num(m)}`} de ${num(b.n + m)}. ${lig || sabe[pc] ? `${m > mort[pc] ? 'A maior causa' : 'Causa'}: ${T.causa[pc]}.` : 'Toque numa muda seca para ver por quê.'}`, m > (b.n + m) * .08 ? -1 : 0]);
  const dc = b.cap - a.cap; l.push(dc > .03 ? ['t-capim2', `O capim subiu para ${pct(b.cap)}.${b.cap > .36 ? ' Logo vai pedir enxada.' : ''}`, b.cap > .36 ? -1 : 0] : dc < -.03 ? ['t-capim2', `O capim caiu para ${pct(b.cap)}. ${b.cob > .35 ? 'A sombra está vencendo.' : 'A limpeza segurou.'}`, 1] : ['t-capim2', `O capim ficou em ${pct(b.cap)}.`, 0]);
  if (b.bi > a.bi) l.push(['t-plantula2', `${b.bi - a.bi === 1 ? 'Chegou um bicho novo. Ele traz semente.' : `Chegaram ${b.bi - a.bi} bichos novos. Eles trazem semente.`}`, 1]); else if (b.rg > a.rg + 1) l.push(['t-plantula3', `${num(b.rg - a.rg)} plantas que nasceram sozinhas já passaram de meio metro.`, 1]);
  const me = minha(G); if (me && b.mi) l.push(['aroeira-c', `${me.n} está com ${dec(b.mh)} m${a.mi === b.mi && b.mh - a.mh >= .01 ? `, cresceu ${Math.round((b.mh - a.mh) * 100)} cm` : ''}.`, 1]);
  const t = m > (b.n + m) * .15 ? 'Meses difíceis' : b.cap > .42 && b.cob < .5 ? 'O capim está ganhando' : b.cob >= .45 ? 'A sombra está fechando' : cm >= 8 * cr ? 'As mudas dispararam' : cm < cr ? 'As mudas pararam' : 'As mudas estão firmando';
  return {t, l: l.slice(0, 5), de: a.t, ate: b.t, ch: Math.round(b.ch)}; }
/* chama todo mês, depois da conta: a cada três meses fecha um balanço. Plantio novo começa a contagem de novo */
function mes(G) { if (!G.plantio0) { G.tri = null; return null; } const b = retrato(G); if (!G.tri || G.tri.pl !== b.pl) { G.tri = b; return null; } G.tri.ch += G.E.chuva; if (b.t - G.tri.t < 3) return null; b.ch = G.tri.ch; G.bal = balanco(G, G.tri, b); b.ch = 0; G.tri = b; return G.bal; }
const API = {FASES, fase, volta, minha, retrato, balanco, mes};
if (nodo) module.exports = API; else raiz.PradFases = API;
})(typeof self !== 'undefined' ? self : this);
