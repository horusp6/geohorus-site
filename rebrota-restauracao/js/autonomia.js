/* ============================================================================
   PradAutonomia: quanto cada guia decide sozinho. A Iracema conduz o projeto na área; o Seu Zuza conduz o viveiro.
   Quem joga escolhe um de quatro níveis para cada um, e troca quando quiser. Sem tela.
   ============================================================================ */
(function (raiz) {
'use strict';
const ORDEM = ['muito', 'normal', 'avisa', 'manual'];
const GUIAS = {
  iracema: {id: 'iracema', n: 'Iracema', art: 'A Iracema', de: 'com a Iracema', cuida: 'Projeto na área',
    nivel: {muito: 'Muito autônoma', normal: 'Normal', avisa: 'Sempre avisando', manual: 'Totalmente manual'},
    diz: {muito: 'Deixa comigo. Eu resolvo e conto depois o que foi feito.', normal: 'A rotina eu toco: capim, formiga, seca, covas. Projeto, relatório e gasto alto eu pergunto antes.', avisa: 'Eu mostro o que fazer, onde e quanto custa. Só faço quando você aceitar.', manual: 'Você decide tudo e eu não dou palpite. Se quiser uma dica, é só pedir.'}},
  viveiro: {id: 'zuza', n: 'Seu Zuza', art: 'O Seu Zuza', de: 'com o Seu Zuza', cuida: 'Viveiro e sementes',
    look: {sk: '#9A5A34', hc: '#E4E0D8', cab: 'curto', cam: 'viveiro', ch: 'palha', tipo: 'macacao', bc: '#C8AC7C'}, x: {velho: 1, barba: 'bigode', bg: ['#3E6A34', '#8FB86A']},
    nivel: {muito: 'Muito autônomo', normal: 'Normal', avisa: 'Sempre avisando', manual: 'Totalmente manual'},
    diz: {muito: 'Pode ir para o campo sossegado. Eu semeio, compro o que faltar e aviso quando estiver pronto.', normal: 'Semear, pôr no sol e separar muda eu faço. Compra grande eu pergunto antes.', avisa: 'Eu digo o que o viveiro está pedindo. Você manda, eu faço.', manual: 'O viveiro é seu. Eu rego e cuido, mas só mexo no que você mandar.'}}
};
const RESUMO = {muito: 'Faz tudo e só conta depois.', normal: 'Toca a rotina. Pergunta o que é decisão grande ou gasto alto.', avisa: 'Mostra cada passo e espera você aceitar.', manual: 'Não sugere nem faz. Tudo sai da sua mão.'};
/* no normal, isto sempre volta para quem joga */
const GRANDE = ['plano', 'enviar', 'cercar', 'viveirista', 'plantador', 'relatorio'];
const guia = x => x && x.as === 'mudas' ? 'viveiro' : 'iracema';
const nivel = (G, p) => G.aut && ORDEM.includes(G.aut[p]) ? G.aut[p] : 'avisa';
/* gasto alto: mais de um quarto do caixa, e pelo menos mil reais */
const alto = (G, v) => v > Math.max(1000, G.din * .25);
/* quem decide o passo x: 'ia' (o guia faz), 'eu' (o guia propõe e espera) ou 'manual' (o guia fica quieto). custo pode ser função */
function decide(G, x, custo) { const n = nivel(G, guia(x)); if (n === 'muito') return 'ia'; if (n === 'avisa') return 'eu'; if (n === 'manual') return 'manual'; return GRANDE.includes(x.id) || alto(G, typeof custo === 'function' ? custo() : custo || 0) ? 'eu' : 'ia'; }
/* jogo salvo antes da 0.9 guardava "Iracema ou eu" por assunto */
function migra(q, tudo) { const um = l => tudo || l.length && l.every(v => v === 'ia') ? 'muito' : l.some(v => v === 'ia') ? 'normal' : 'avisa'; q = q || {}; return {iracema: um(Object.keys(q).filter(k => k !== 'mudas').map(k => q[k])), viveiro: um(q.mudas ? [q.mudas] : [])}; }
const API = {ORDEM, GUIAS, RESUMO, GRANDE, guia, nivel, alto, decide, migra};
if (typeof module !== 'undefined' && module.exports) module.exports = API; else raiz.PradAutonomia = API;
})(typeof self !== 'undefined' ? self : this);
