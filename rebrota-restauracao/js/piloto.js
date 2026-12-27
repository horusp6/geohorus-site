/* ============================================================================
   PradPiloto: a Iracema tocando o projeto. Recebe o passo do guia e faz, do jeito que ela faria. Sem tela.
   É o mesmo caminho que quem joga usa: as mesmas regras, o mesmo caixa. fazer(G, x) devolve {ok, t}
   ============================================================================ */
(function (raiz) {
'use strict';
const nodo = typeof module !== 'undefined' && module.exports, M = nodo ? require('./motor.js') : raiz.PradMotor, R = nodo ? require('./regras.js') : raiz.PradRegras, D = nodo ? require('./decisoes.js') : raiz.PradDecisoes, PJ = nodo ? require('./projetos.js') : raiz.PradProjetos, GU = nodo ? require('./guia.js') : raiz.PradGuia;
const {SP, ZONAS} = M, {Z} = R, num = v => Math.round(v).toLocaleString('pt-BR');
/* a mistura de cada parte; sem o teste da água, só a de prateleira */
const MISTURAS = {mata: ['aroeira', 'inga', 'paupombo', 'pitanga', 'araca', 'paubrasil'], encosta: ['aroeira', 'capixingui', 'urucum', 'pauferro', 'visgueiro', 'ipe', 'jatoba', 'sucupira'], margem: ['inga', 'embauba', 'aroeira', 'jenipapo', 'paupombo', 'caja', 'capixingui'], brejo: ['inga', 'embauba', 'paupombo', 'munguba', 'jenipapo']};
const mistura = (G, z) => (R.diagPronto(G, z, 'agua') ? MISTURAS[z] : ['aroeira', 'inga', 'capixingui', 'ipe', 'jatoba', 'jenipapo']).slice();
/* a proposta inteira, a partir dos testes. Devolve quantas partes estavam testadas */
function proposta(G) { let n = 0; for (const z of Z) { const p = G.plano[z], q = G.diag[z].regen; p.metodo = q && q.ha >= 2500 && !(G.proj && G.proj.ligeiro) ? 'conducao' : q && q.ha >= 1000 && !(G.proj && G.proj.ligeiro) ? 'adensa' : 'total'; p.mix = p.metodo !== 'conducao' ? mistura(G, z) : []; p.adubo = R.diagPronto(G, z, 'solo') || G.diag[z].solo ? 'analise' : 'olho'; if (!GU.faltas(G, z).length) n++; } if (!G.E.real) G.obras.palicada = true; G.obras.cerca = true; if (!(G.E.corte && Z.length === 1)) G.obras.aceiro = true; return n; }
/* o meio de uma parte da área: a célula de plantio com mais chão da mesma parte em volta */
function meio(G, z) { let sx = 0, sy = 0, n = 0; const E = G.E; for (let c = 0; c < 2500; c++) if (E.zona[c] === z) { sx += c % 50; sy += c / 50 | 0; n++; } sx /= n; sy /= n; let b = null, bd = 1e9; for (let c = 0; c < 2500; c++) if (E.zona[c] === z) { const d = Math.hypot(c % 50 - sx, (c / 50 | 0) - sy); if (d < bd) { bd = d; b = c; } } return {x: b % 50 * 2 + 1, y: (b / 50 | 0) * 2 + 1}; }
/* os quatro testes no mesmo ponto */
function testar(G, z, pt) { const f = GU.faltas(G, z); let n = 0, t = ''; for (const k of f) { const r = R.diagnosticar(G, z, k, pt || meio(G, z)); if (!r.ok) { t = r.t; break; } n++; } return {ok: n, n, t}; }
const FRASE = {solo: d => d.espera ? 'O laboratório responde no mês que vem.' : d.fert < .35 ? 'Terra pobre.' : d.fert < .5 ? 'Terra mediana.' : 'Terra boa.', comp: d => d.cls === 'alta' ? 'Chão duro: a cova dá trabalho.' : d.cls === 'média' ? 'Chão um pouco duro.' : 'Chão fofo.', agua: d => d.cls === 'encharca' ? 'Encharca no inverno.' : d.cls === 'enche às vezes' ? 'Alaga em ano de muita chuva.' : 'Não encharca.', regen: d => d.ha >= 2000 ? 'A mata já volta quase sozinha.' : d.ha >= 1000 ? 'Já nasce bastante planta.' : 'Quase nada nasce sozinho.'};
/* o resultado dos testes em palavras de todo dia */
const emPalavras = (G, z) => ['comp', 'agua', 'regen', 'solo'].filter(k => G.diag[z][k]).map(k => FRASE[k](G.diag[z][k])).join(' ');
/* quem chamar: o melhor por um preço justo */
const CHAMA = {viveiro: ['zefinha', 'lindalva'], plantio: ['cicero', 'lindalva']};
function comprar(G) { const f = R.falta(G), k = Object.keys(f).sort((a, b) => f[b] - f[a]); let n = 0, v = G.din; for (const s of k) { const q = R.FORN.coop.sp.includes(s) ? 'coop' : 'flor', p = R.comprarMuda; if (G.din < 1500) break; const r = p(G, q, s, f[s]); if (r.ok) n += f[s]; } v -= G.din; return {ok: n ? 1 : 0, t: n ? `${num(n)} mudas encomendadas. Chegam no mês que vem.` : 'Não há dinheiro para mais mudas agora.', custo: v}; }
/* o relatório honesto: conta o que houve e o que vai ser feito */
function ficha(G, m, r) { const f = {serv: {}, prob: {}, faz: {}, conc: ''}, s = PJ.servicos(G), v = PJ.real(G, r); for (const a of s) f.serv[a.n] = true; if (!s.length) f.serv.Acompanhamento = true; for (const k in v) { f.prob[k] = true; f.faz[(PJ.REMEDIO[k] || ['acompanhar'])[0]] = true; } if (!Object.keys(v).length) { f.prob.nenhum = true; f.faz.acompanhar = true; } const p = Math.min(...R.avaliar(m, r).map(a => a[2])); f.conc = p === 2 ? 'sim' : p === 1 ? 'parte' : 'nao'; return f; }
/* nas decisões que aparecem no meio do caminho, a primeira que dá para pagar; em aperto, a mais barata */
function opcao(G, k) { const l = k.op.map((o, i) => i).filter(i => !k.op[i].nao && k.op[i].v <= G.din); if (!l.length) return -1; const i = l[0]; return k.op[i].v > G.din * .6 && l.length > 1 && k.id !== 'limite' ? l[l.length - 1] : i; }
function carta(G, id) { const c = D.C[id], k = c && c.quando(G, []) ? c.faz(G, []) : null; if (!k) return {ok: 0, t: ''}; k.id = id; const i = opcao(G, k); if (i < 0) return {ok: 0, t: ''}; return Object.assign({op: k.op[i].t, custo: k.op[i].v}, D.escolher(G, k, i)); }
function fazer(G, x) { const d = x.d || {};
  switch (x.a) {
    case 'mirar': { const r = testar(G, d.z); return {ok: r.ok, t: r.ok ? emPalavras(G, d.z) : r.t, xp: ['teste', r.n]}; }
    case 'irplano': { proposta(G); return {ok: 1, t: Z.map(z => `${ZONAS[z].n}: ${R.METODO[G.plano[z].metodo].n.toLowerCase()}`).join('. ') + '.', xp: ['plano']}; }
    case 'enviar': return R.enviar(G);
    case 'agirz': { const r = R.agir(G, d.k, d.z); return r; }
    case 'irequipe': { const k = CHAMA[d.k].find(q => !G.eq[q]) || Object.keys(R.GENTE).find(q => !G.eq[q] && R.GENTE[q].h[d.k] >= 2); if (!k) return {ok: 0, t: ''}; R.contratar(G, k); return {ok: 1, t: `${R.GENTE[k].n} entrou na equipe.`, xp: ['contratar'], quem: k}; }
    case 'irviv': return Object.assign(comprar(G), {xp: ['comprar']});
    case 'trazer': return R.trazer(G);
    case 'cavar': return R.cavar(G, d.z);
    case 'plantarz': { const e = GU.PLANTA(G, d.z); return e ? R.plantar(G, d.z, e.esc, {adubo: e.ad}) : {ok: 0, t: 'Falta gente ou dinheiro para plantar aqui.'}; }
    case 'verde': return R.semearVerde(G, d.z, d.k);
    case 'rusttodos': { const l = G.lotes.filter(a => a.pronta && !a.rust && !a.rt); for (const a of l) a.rt = 1; return {ok: l.length, t: 'Mudas no sol. Em um mês estão firmes.', xp: ['sol']}; }
    case 'carta': { const r = carta(G, d.k); if (r.ok) r.xp = d.k === 'semear' ? ['semear', 3] : d.k === 'semente' ? ['semente', 3] : null; return r; }
    case 'irrel': { const m = R.marcoAberto(G), r = G.moni[G.moni.length - 1]; if (!r || G.E.t - r.t > 2) return R.monitorar(G, Z.length === 1 ? 3 : 5, 'sorteio'); return {ok: 1, relatorio: m}; }
  } return {ok: 0, t: ''}; }
/* quanto custa mandar fazer este passo agora: {v: reais, dias: diárias} ou null */
function preco(G, x) { const d = x.d || {}; let b = null; if (x.a === 'agirz') b = R.orcarAcao(G, d.k, d.z); else if (x.a === 'trazer') { b = R.orcarTrazer(G); return {v: b.total, dias: 0}; } else if (x.a === 'cavar') b = R.orcarCavar(G, d.z); else if (x.a === 'verde') b = R.orcarVerde(G, d.z, d.k); else if (x.a === 'plantarz') { const e = GU.PLANTA(G, d.z); b = e && e.b; } else if (x.a === 'irrel') { const o = R.orcar(G, 'tecnico', 2.5); return x.id === 'medir' ? {v: o.custo, dias: 2.5} : null; } else if (x.a === 'carta') { const c = D.C[d.k], k = c.quando(G, []) ? c.faz(G, []) : null, i = k ? opcao(G, k) : -1; return i >= 0 ? {v: k.op[i].v, dias: 0} : null; } return b ? {v: b.total, dias: b.dias} : null; }
const API = {fazer, preco, proposta, mistura, MISTURAS, meio, testar, emPalavras, comprar, ficha, opcao, CHAMA};
if (nodo) module.exports = API; else raiz.PradPiloto = API;
})(typeof self !== 'undefined' ? self : this);
