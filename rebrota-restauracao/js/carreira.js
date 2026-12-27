/* ============================================================================
   PradCarreira: quem joga, de uma partida para a outra. Pontos de experiência (XP), níveis, o que cada nível destrava
   e os equipamentos comprados. Sem tela. Fica guardado só no aparelho. Tudo aqui é número do jogo [N].
   ============================================================================ */
(function (raiz) {
'use strict';
const nodo = typeof module !== 'undefined' && module.exports, R = nodo ? require('./regras.js') : raiz.PradRegras, PJ = nodo ? require('./projetos.js') : raiz.PradProjetos;
const NIVEIS = [
  {n: 'Aprendiz', xp: 0}, {n: 'Ajudante de campo', xp: 150}, {n: 'Mateiro', xp: 700}, {n: 'Técnico', xp: 1500}, {n: 'Engenheiro', xp: 2600}, {n: 'Mestre da mata', xp: 4000}
];
/* em que nível cada coisa aparece; o que não está aqui aparece desde o começo */
const GENTE = {tonho: 2, creusa: 2, kaua: 2, galego: 3, marluce: 3, toinho: 3, edmilson: 4, rosangela: 4, jaciara: 5, valdir: 5, americo: 6};
const VERDE = {feijao: 2, amendoim: 2, porco: 3, guandu: 4}, METODO = {ilhas: 2, muvuca: 4}, PINTAR = 2;
/* pontos por ação e quantas vezes contam na mesma partida */
const PONTOS = {
  teste: [6, 16, 'Teste da terra'], plano: [15, 1, 'Projeto montado'], aprov: [30, 1, 'Projeto aprovado'], obra: [12, 5, 'Obra pronta'], semente: [5, 8, 'Semente garantida'], semear: [6, 8, 'Canteiro semeado'], comprar: [4, 6, 'Mudas encomendadas'], sol: [5, 4, 'Mudas no sol'], separar: [6, 4, 'Mudas escolhidas'], adubar: [8, 5, 'Covas adubadas'],
  trazer: [8, 3, 'Mudas na área'], cavar: [10, 6, 'Covas abertas'], plantar: [20, 8, 'Plantio feito'], capim: [8, 14, 'Capim limpo'], formiga: [6, 6, 'Formigueiro marcado'], isca: [8, 6, 'Isca posta'], regar: [10, 5, 'Mudas salvas da seca'], verde: [12, 5, 'Adubação verde'], colher: [15, 5, 'Colheita'], solo: [8, 4, 'Terra cuidada'],
  medir: [8, 5, 'Parcelas medidas'], relatorio: [25, 5, 'Relatório entregue'], cheio: [20, 5, 'Relatório nota dez'], bicho: [10, 9, 'Bicho novo na área'], prim: [15, 4, 'Primeira vez'], meta: [20, 5, 'Meta cumprida'], raiz: [3, 6, 'Olhou a raiz'], assumir: [15, 6, 'Assumiu a decisão'], contratar: [4, 5, 'Gente na equipe'], equip: [12, 8, 'Equipamento novo'], fim: [120, 1, 'Projeto cumprido'], quase: [50, 1, 'Projeto encerrado']
};
const novo = () => ({v: 1, xp: 0, feitos: {}, equip: {}, quem: null, viu: {}, tudo: 0});
const nivel = J => { let n = 1; NIVEIS.forEach((a, i) => { if (J.xp >= a.xp) n = i + 1; }); return n; };
const pode = (J, nv) => !!J.tudo || nivel(J) >= (nv || 1);
const progresso = J => { const n = nivel(J), a = NIVEIS[n - 1].xp, b = NIVEIS[n]; return {n, nome: NIVEIS[n - 1].n, xp: J.xp, falta: b ? b.xp - J.xp : 0, p: b ? (J.xp - a) / (b.xp - a) : 1, prox: b ? b.n : ''}; };
/* soma pontos por uma ação; devolve null ou {pts, t, subiu} */
function ganha(J, G, k, vezes) { const q = PONTOS[k]; if (!q) return null; const c = G.xpc = G.xpc || {}, livres = Math.max(0, q[1] - (c[k] || 0)), n = Math.min(livres, vezes || 1); if (!n) return null; c[k] = (c[k] || 0) + n; const P = G.proj && PJ.LISTA[G.proj.id], mult = k === 'fim' ? 1 + ((P && P.nv || 1) - 1) * .35 : 1, pts = Math.round(q[0] * n * mult), antes = nivel(J); J.xp += pts; const d = nivel(J); return {pts, t: q[2], subiu: d > antes ? d : 0}; }
/* o que abre em cada nível, para mostrar na tela: [ícone, nome, o que é] */
function abre(n) { const l = []; for (const k in PJ.LISTA) if ((PJ.LISTA[k].nv || 1) === n) l.push([PJ.LISTA[k].ic, PJ.LISTA[k].n, 'projeto']); for (const k in R.EQUIP) if (R.EQUIP[k].nv === n) l.push([R.EQUIP[k].ic, R.EQUIP[k].n, 'equipamento']);
  const v = Object.keys(VERDE).filter(k => VERDE[k] === n); if (v.length) l.push(['t-plantula3', `Adubação verde: ${v.map(k => R.VERDES[k].n.toLowerCase()).join(' e ')}`, 'manejo']); if (PINTAR === n) l.push(['t-quadro', 'Um método em cada pedaço', 'projeto']); for (const k in METODO) if (METODO[k] === n) l.push([R.METODO[k].ico, R.METODO[k].n, 'método']);
  const g = Object.keys(GENTE).filter(k => GENTE[k] === n); if (g.length) l.push(['t-chapeu', g.map(k => R.GENTE[k].n).join(', '), 'equipe']); return l; }
const verdes = J => Object.keys(VERDE).filter(k => pode(J, VERDE[k]));
const API = {NIVEIS, GENTE, VERDE, METODO, PINTAR, PONTOS, novo, nivel, pode, progresso, ganha, abre, verdes};
if (nodo) module.exports = API; else raiz.PradCarreira = API;
})(typeof self !== 'undefined' ? self : this);
