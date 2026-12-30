/* ============================================================================
   PradSaiba: o "Saber mais" de cada passo. O cartão fala simples; aqui ficam número, termo técnico e fonte, para quem é da área.
   de(G, x) devolve {l: [[nome, valor]], tx: [{t, c, f, j}]} ou null. Sem tela.
   ============================================================================ */
(function (raiz) {
'use strict';
const nodo = typeof module !== 'undefined' && module.exports, M = nodo ? require('./motor.js') : raiz.PradMotor, R = nodo ? require('./regras.js') : raiz.PradRegras, T = nodo ? require('./textos.js') : PRAD_TXT, F = nodo ? require('./fases.js') : raiz.PradFases;
const {SP, ZONAS} = M, {Z} = R, num = v => Math.round(v).toLocaleString('pt-BR'), pct = v => Math.round(v * 100) + '%', dec = (v, n) => v.toFixed(n == null ? 1 : n).replace('.', ',');
const L = id => T.licoes[id], MAN = 'Moraes et al., Manual técnico do RJ, 2013';
const X = {
  cova: {t: 'Cova e espaçamento', c: 'O manual do Rio de Janeiro pede cova de pelo menos 40 x 40 x 40 cm. No espaçamento de 3 x 2 m cabem cerca de 1.670 mudas por hectare. O coroamento limpa 50 cm em volta de cada muda.', f: MAN},
  duro: {t: 'Solo compactado', c: 'O penetrômetro mede a força para furar o chão. A partir de 2 MPa a raiz costuma encontrar dificuldade; a literatura cita de 2 a 4 MPa. O pisoteio do gado é causa comum em pasto velho.', f: 'Guimarães et al., Embrapa, medições de 2015', j: 'O jogo usa um índice de 0 a 1, não MPa.'},
  estagio: {t: 'Estágios na norma', c: 'Em Alagoas, na floresta ombrófila, a Resolução CONAMA 28/1994 separa a vegetação secundária pela altura média: inicial até 5 m, médio entre 5 e 15 m, avançado acima de 15 m. O diâmetro médio vai até 8 cm no inicial e até 15 cm no médio.', f: 'CONAMA, Resolução 28/1994', j: 'As cinco fases e a porcentagem de mata de volta são do jogo.'}
};
const grupos = l => ['P', 'S', 'T'].map(g => [g, l.filter(s => SP[s].g === g).length]).filter(a => a[1]).map(a => `${a[1]} ${T.grupo[a[0]].toLowerCase()}${a[1] > 1 ? 's' : ''}`).join(', ');
/* os quatro testes, em número */
function laudo(G) { const o = []; for (const z of Z) { const D = G.diag[z], p = Z.length > 1 ? ZONAS[z].n + ': ' : ''; if (D.solo && !D.solo.espera) o.push([p + 'solo', `V ${D.solo.V}%, pH ${dec(D.solo.pH)}, P ${D.solo.P} mg/dm³, MO ${dec(D.solo.MO)}%`]); if (D.comp) o.push([p + 'compactação', D.comp.cls]); if (D.agua) o.push([p + 'drenagem', D.agua.cls]); if (D.regen) o.push([p + 'regenerantes', `${num(D.regen.ha)}/ha, ${D.regen.esp} ${D.regen.esp === 1 ? 'espécie' : 'espécies'}`]); } return o; }
function area(G) { const r = M.medir(G.E), s = (G.serie || [])[(G.serie || []).length - 1] || [], n = r.plantadas, l = [['Cobertura de copa', pct(r.cob)], ['Cobertura de capim', pct(r.capim)], ['Altura do dossel', r.hdom ? `${dec(r.hdom)} m (10% mais altas)` : 'ainda baixa'], ['Regenerantes', `${num(r.regenHa)}/ha, ${r.espRegen} espécies`], ['Mudas vivas', G.plantadas ? `${num(n)} (${pct(Math.min(1, n / Math.max(1, G.plantadas + (G.minha ? 1 : 0))))} do plantado)` : ''], ['Chuva do mês', `${num(G.E.chuva)} mm`], ['Fator limitante', s[7] > .1 && T.lim[s[6]] ? `${T.lim[s[6]][0].toLowerCase()}, em ${pct(s[7])} das mudas` : 'nenhum forte']]; return l.filter(a => a[1]); }
function de(G, x) { const d = x.d || {}, id = x.id, cp = M.medir(G.E, d.z && d.z !== 'tudo' ? d.z : ''), o = (l, ...tx) => ({l, tx: tx.filter(Boolean)});
  switch (id) {
    case 'achados': return o(laudo(G), L('diagnostico'));
    case 'testar': return o(Object.keys(R.DIAG).map(k => [R.DIAG[k].n, R.DIAG[k].t]), L('diagnostico'));
    case 'minha': return o([['Espécie', `${SP.aroeira.n}, ${SP.aroeira.c}`], ['Grupo', 'pioneira: cresce rápido e faz sombra cedo']], X.cova);
    case 'plano': case 'enviar': { const c = R.planoCusto(G), sp = [...R.especiesPlano(G)]; return o(c.mudas ? [['Mudas', num(c.mudas)], ['Espécies', `${sp.length}: ${grupos(sp)}`], ['Até o 3º ano', `R$ ${num(c.custo)}`]] : [], X.cova, L('tardia')); }
    case 'capina': return o([['Capim', `${pct(cp.capim)} de cobertura`], ['Mudas ali', num(cp.plantadas)]], L('capim'));
    case 'descompactar': return o([['Trecho duro', `${num(R.duras(G, d.z || 'tudo').length * 4)} m²`]], X.duro);
    case 'cercar': return o([], L('gado'));
    case 'separar': case 'semente': case 'semear': { const p = R.preciso(G), k = Object.keys(p); return o(k.length ? [['Pedido', `${num(k.reduce((a, s) => a + p[s], 0))} mudas, ${k.length} espécies`], ['Grupos', grupos(k)]] : [], id === 'semear' ? L('dormencia') : id === 'semente' ? L('matrizes') : L('harmonia'), id === 'separar' && L('limite')); }
    case 'sol': return o([], L('rustificar'));
    case 'trazer': { const f = R.orcarTrazer(G); return o([['Distância', `${f.km} km`], ['Carga', `600 mudas de tubete por viagem (número do jogo)`]]); }
    case 'cavar': return o([], X.cova, X.duro);
    case 'adubar': return o(laudo(G).filter(a => /solo$/.test(a[0])), L('adubo'), L('calcario'));
    case 'plantar': return o([['Chuva do mês', `${num(G.E.chuva)} mm`]].concat(laudo(G).filter(a => /solo$/.test(a[0]))), X.cova, L('seca'));
    case 'regar': return o([['Chuva do mês', `${num(G.E.chuva)} mm`]], L('seca'), L('hidrogel'));
    case 'formiga': case 'isca': return o([], L('formiga'));
    case 'verde': return o([], L('adubverde'));
    case 'medir': case 'relatorio': return o([], L('amostra'), L('regua'));
    case 'espera': return G.plantio0 ? o(area(G), X.estagio) : null;
    case 'fases': return o(area(G), X.estagio);
  } return null; }
const API = {de, area, laudo, X};
if (nodo) module.exports = API; else raiz.PradSaiba = API;
})(typeof self !== 'undefined' ? self : this);
