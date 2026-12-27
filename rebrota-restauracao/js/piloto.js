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
/* a proposta inteira, a partir dos testes, sem mexer na partida: {zona: {metodo, mix, adubo, prep, pq}} */
function rascunho(G) { const o = {}, lig = G.proj && G.proj.ligeiro; for (const z of Z) { const q = G.diag[z].regen, m = q && q.ha >= 2500 && !lig ? 'conducao' : q && q.ha >= 1000 && !lig ? 'adensa' : 'total'; o[z] = {metodo: m, mix: m !== 'conducao' ? mistura(G, z) : [], adubo: R.diagPronto(G, z, 'solo') || G.diag[z].solo ? 'analise' : 'olho', prep: R.duras(G, z).length > 20 ? 'subsolo' : 'cova', pq: !q ? 'Sem a contagem, o mais seguro é plantar tudo.' : m === 'conducao' ? 'A mata já volta sozinha. Basta cercar e segurar o capim.' : m === 'adensa' ? 'Já nasce bastante planta. Falta só completar os vazios.' : lig && q.ha >= 1000 ? 'Alguma coisa já nasce, mas o capim abafa. Plantar tudo fecha mais rápido.' : 'Nasce pouca planta sozinha. Precisa plantar.'}; } return o; }
/* aplica o rascunho. Devolve quantas partes estavam testadas */
function proposta(G) { let n = 0; const o = rascunho(G); for (const z of Z) { const p = G.plano[z]; p.metodo = o[z].metodo; p.mix = o[z].mix; p.adubo = o[z].adubo; if (!GU.faltas(G, z).length) n++; } if (!G.E.real) G.obras.palicada = true; G.obras.cerca = true; if (!(G.E.corte && Z.length === 1)) G.obras.aceiro = true; return n; }
/* o meio de uma parte da área: a célula de plantio com mais chão da mesma parte em volta */
function meio(G, z) { let sx = 0, sy = 0, n = 0; const E = G.E; for (let c = 0; c < 2500; c++) if (E.zona[c] === z) { sx += c % 50; sy += c / 50 | 0; n++; } sx /= n; sy /= n; let b = null, bd = 1e9; for (let c = 0; c < 2500; c++) if (E.zona[c] === z) { const d = Math.hypot(c % 50 - sx, (c / 50 | 0) - sy); if (d < bd) { bd = d; b = c; } } return {x: b % 50 * 2 + 1, y: (b / 50 | 0) * 2 + 1}; }
/* os quatro testes no mesmo ponto */
function testar(G, z, pt) { const f = GU.faltas(G, z); let n = 0, t = ''; for (const k of f) { const r = R.diagnosticar(G, z, k, pt || meio(G, z)); if (!r.ok) { t = r.t; break; } n++; } return {ok: n, n, t}; }
const FRASE = {solo: d => d.espera ? 'O laboratório responde no mês que vem.' : d.fert < .35 ? 'Terra pobre.' : d.fert < .5 ? 'Terra mediana.' : 'Terra boa.', comp: d => d.cls === 'alta' ? 'Chão duro: a cova dá trabalho.' : d.cls === 'média' ? 'Chão um pouco duro.' : 'Chão fofo.', agua: d => d.cls === 'encharca' ? 'Encharca no inverno.' : d.cls === 'enche às vezes' ? 'Alaga em ano de muita chuva.' : 'Não encharca.', regen: d => d.ha >= 2000 ? 'A mata já volta quase sozinha.' : d.ha >= 1000 ? 'Já nasce bastante planta.' : 'Quase nada nasce sozinho.'};
/* um ponto bom para cada teste: perto do meio da parte, cada um num lugar; o do chão duro procura onde o gado mais pisou */
function ponto(G, z, k) { const m = meio(G, z), l = [], d = {solo: [-9, -1], comp: [9, 1], agua: [0, 3], regen: [-2, -2]}[k]; for (let c = 0; c < 2500; c++) if (G.E.zona[c] === z && M.plantavel(G.E, c)) l.push(c); const alvo = [m.x + d[0], m.y + d[1]]; let b = l[0], bv = 1e9; for (const c of l) { const x = c % 50 * 2 + 1, y = (c / 50 | 0) * 2 + 1, v = Math.hypot(x - alvo[0], y - alvo[1]) - (k === 'comp' ? G.E.comp[c] * 46 : 0) + (x < 8 || x > 92 ? 20 : 0); if (v < bv) { bv = v; b = c; } } return {x: b % 50 * 2 + 1, y: (b / 50 | 0) * 2 + 1}; }
/* um teste só, em todas as partes que faltam */
function testarUm(G, k, zs) { let n = 0, t = ''; for (const z of zs) { if (G.diag[z][k]) continue; const r = R.diagnosticar(G, z, k, ponto(G, z, k)); if (!r.ok) { t = r.t; break; } n++; } return {ok: n, n, t}; }
/* o que o teste mostrou e o que isso muda no projeto */
function achado(G, k) { const l = Z.filter(z => G.diag[z][k]), e = f => { const a = l.filter(f).map(z => GU.NA[z]); return a.length > 1 ? a.slice(0, -1).join(', ') + ' e ' + a[a.length - 1] : a[0] || ''; }, tudo = f => l.every(f), D = z => G.diag[z][k];
  if (k === 'solo') { if (l.some(z => D(z).espera)) return {t: 'Amostras a caminho', p: 'O laboratório responde no mês que vem. Enquanto isso, seguimos com o resto.', m: 'solo'}; const f = z => D(z).fert < .5; return tudo(z => !f(z)) ? {t: 'A terra é boa', p: 'Um pouco de adubo na cova já basta para a muda arrancar.', m: 'fert'} : {t: tudo(z => D(z).fert < .35) || l.length === 1 && D(l[0]).fert < .35 ? 'A terra é pobre' : 'A terra precisa de ajuda', p: `Terra fraca ${e(f)}. Vamos adubar cada cova com a dose certa.`, m: 'fert'}; }
  if (k === 'comp') { const n = R.duras(G, 'tudo').length * 4; return n > 80 ? {t: 'Tem chão duro', p: `${num(n)} m² de terra socada ${e(z => R.duras(G, z).length > 20)}. Vamos soltar antes de plantar.`, m: 'comp'} : {t: 'O chão está fofo', p: 'A raiz desce sem ajuda. Dá para abrir as covas direto.', m: 'comp'}; }
  if (k === 'agua') { const f = z => D(z).cls === 'encharca'; return l.some(f) ? {t: 'Tem lugar que encharca', p: `A água para ${e(f)}. Ali só vai muda que aguenta pé molhado.`, m: 'agua'} : {t: 'A água não empoça', p: 'Pode ir muda de terra seca, e a maioria delas serve.', m: 'agua'}; }
  const f = z => D(z).ha >= 1000; return l.some(f) ? {t: 'A mata já tenta voltar', p: `Nasce bastante planta ${e(f)}.${G.proj && G.proj.ligeiro ? ' O capim abafa quase tudo, por isso vamos plantar também.' : ' Ali plantamos menos.'}`, m: 'filhas'} : {t: 'Nasce pouca coisa sozinha', p: 'Cada ponto laranja é uma plantinha da mata. São poucas, e o capim abafa. Vamos ter de plantar.', m: 'filhas'}; }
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
/* nas etapas que são uma decisão com várias saídas, qual ela escolheria */
function escolha(G, x) { if (x.a !== 'carta') return null; const c = D.C[x.d.k], k = c && c.quando(G, []) ? c.faz(G, []) : null, i = k ? opcao(G, k) : -1; return i < 0 ? null : {t: k.op[i].t, v: k.op[i].v}; }
function fazer(G, x) { const d = x.d || {};
  switch (x.a) {
    case 'mirar': { const r = testar(G, d.z); return {ok: r.ok, t: r.ok ? emPalavras(G, d.z) : r.t, xp: ['teste', r.n]}; }
    case 'testar': { const r = testarUm(G, d.k, d.zs); return {ok: r.ok, t: r.ok ? achado(G, d.k).t : r.t, xp: ['teste', r.n], achado: r.ok ? d.k : ''}; }
    case 'separar': { const r = R.separar(G, d.sps); return Object.assign(r, {xp: ['separar'], viv: 'separar'}); }
    case 'adubar': return R.adubar(G, d.z, d.ad);
    case 'irplano': { proposta(G); return {ok: 1, t: Z.map(z => `${ZONAS[z].n}: ${R.METODO[G.plano[z].metodo].n.toLowerCase()}`).join('. ') + '.', xp: ['plano']}; }
    case 'enviar': return R.enviar(G);
    case 'agirz': { const r = R.agir(G, d.k, d.z); return r; }
    case 'irequipe': { const k = CHAMA[d.k].find(q => !G.eq[q]) || Object.keys(R.GENTE).find(q => !G.eq[q] && R.GENTE[q].h[d.k] >= 2); if (!k) return {ok: 0, t: ''}; R.contratar(G, k); return {ok: 1, t: `${R.GENTE[k].n} entrou na equipe.`, xp: ['contratar'], quem: k}; }
    case 'irviv': return Object.assign(comprar(G), {xp: ['comprar'], viv: 'comprar'});
    case 'trazer': return R.trazer(G);
    case 'cavar': return R.cavar(G, d.z);
    case 'plantarz': { const e = GU.PLANTA(G, d.z); return e ? R.plantar(G, d.z, e.esc, {adubo: e.ad}) : {ok: 0, t: 'Falta gente ou dinheiro para plantar aqui.'}; }
    case 'verde': return R.semearVerde(G, d.z, d.k);
    case 'rusttodos': { const l = G.lotes.filter(a => a.pronta && !a.rust && !a.rt); for (const a of l) a.rt = 1; return {ok: l.length, t: 'Mudas no sol. Em um mês estão firmes.', xp: ['sol'], viv: 'sol', l: l.map(a => a.id)}; }
    case 'carta': { const ant = G.lotes.map(a => a.id), r = carta(G, d.k); if (r.ok) { r.viv = d.k; r.l = G.lotes.filter(a => !ant.includes(a.id)).map(a => a.id); } if (r.ok) r.xp = d.k === 'semear' ? ['semear', 3] : d.k === 'semente' ? ['semente', 3] : null; return r; }
    case 'irrel': { const m = R.marcoAberto(G), r = G.moni[G.moni.length - 1]; if (!r || G.E.t - r.t > 2) return R.monitorar(G, Z.length === 1 ? 3 : 5, 'sorteio'); return {ok: 1, relatorio: m}; }
  } return {ok: 0, t: ''}; }
/* quanto custa mandar fazer este passo agora: {v: reais, dias: diárias} ou null */
function preco(G, x) { const d = x.d || {}; let b = null; if (x.a === 'agirz') b = R.orcarAcao(G, d.k, d.z); else if (x.a === 'trazer') { b = R.orcarTrazer(G); return {v: b.total, dias: 0}; } else if (x.a === 'cavar') b = R.orcarCavar(G, d.z); else if (x.a === 'adubar') b = R.orcarAdubar(G, d.z, d.ad); else if (x.a === 'irviv') return {v: Math.min(R.orcarFalta(G).total, G.din), dias: 0}; else if (x.a === 'testar') { let v = 0, n = 0; for (const z of d.zs) { const c = R.custoTeste(G, z, d.k); v += c.mat; n += c.dias; } return {v, dias: n}; } else if (x.a === 'verde') b = R.orcarVerde(G, d.z, d.k); else if (x.a === 'plantarz') { const e = GU.PLANTA(G, d.z); b = e && e.b; } else if (x.a === 'irrel') { const o = R.orcar(G, 'tecnico', 2.5); return x.id === 'medir' ? {v: o.custo, dias: 2.5} : null; } else if (x.a === 'carta') { const c = D.C[d.k], k = c.quando(G, []) ? c.faz(G, []) : null, i = k ? opcao(G, k) : -1; return i >= 0 ? {v: k.op[i].v, dias: 0} : null; } return b ? {v: b.total, dias: b.dias} : null; }
/* onde o serviço vai acontecer: células para acender no mapa, pontos para marcar, e a legenda */
function onde(G, x) { const d = x.d || {}, E = G.E, tudo = (z, f) => { const o = []; for (let c = 0; c < 2500; c++) if ((z === 'tudo' || !z ? M.plantavel(E, c) : E.zona[c] === z && M.plantavel(E, c)) && (!f || f(c))) o.push(c); return o; }, nz = z => z === 'tudo' || !z ? Z.length === 1 ? GU.NA[Z[0]] : 'na área toda' : GU.NA[z];
  const m2 = l => l.length * 4 >= 1e4 ? `${(l.length * 4 / 1e4).toFixed(2).replace('.', ',')} ha` : `${num(l.length * 4)} m²`;
  if (x.a === 'testar') return {cels: [], pts: d.zs.map(z => Object.assign(ponto(G, z, d.k), {k: d.k})), z: d.zs.length === 1 ? d.zs[0] : 'tudo', tx: d.zs.length === 1 ? nz(d.zs[0]) : `um ponto em cada parte (${d.zs.length})`};
  if (x.id === 'plano') return {cels: [], pts: [], z: 'tudo', modo: 'metodo', tx: ''};
  if (x.a === 'agirz') { const k = d.k, z = d.z; if (k === 'descompactar') { const l = R.duras(G, z); return {cels: l, pts: [], z, tx: `${m2(l)} ${nz(z)}`, rot: `Aqui: ${m2(l)}`}; } if (k === 'cercar') return {cels: tudo('tudo'), so: 1, pts: [], z: 'tudo', tx: 'em volta da área toda', rot: 'Cerca aqui'}; if (k === 'isca') return {cels: [], pts: E.ninhos.filter(n => n.visto).map(n => ({x: n.x, y: n.y, k: 'ninho'})), z: 'tudo', tx: 'nos formigueiros marcados'}; if (k === 'regar') { const s = new Set(E.arv.filter(t => t.o === 'plantio' && t.h < 2.5).map(t => M.cel(t.x, t.y))); return {cels: tudo(z, c => s.has(c)), pts: [], z, tx: `nas mudas pequenas ${nz(z)}`}; } const l = tudo(z); return {cels: l, pts: [], z, tx: `${m2(l)} ${nz(z)}`, rot: `Aqui: ${m2(l)}`}; }
  if (x.a === 'cavar') { const b = R.orcarCavar(G, d.z), pv = []; for (const q in b.por) { const {v, n} = b.por[q]; for (let i = 0; i < n; i++) { const c = v[Math.floor(i * v.length / n)]; pv.push([c.x, c.y]); } } const zs = Object.keys(b.por); return {cels: zs.flatMap(z => tudo(z)), so: 1, pts: [], previa: pv, z: zs.length === 1 ? zs[0] : 'tudo', tx: zs.map(nz).join(', ')}; }
  if (x.a === 'adubar') { const zs = R.orcarAdubar(G, d.z, d.ad).zs.map(a => a[0]); return {cels: zs.flatMap(z => tudo(z)), so: 1, pts: [], previa: zs.flatMap(z => G.covas[z].l), z: zs.length === 1 ? zs[0] : 'tudo', tx: zs.map(nz).join(', ')}; }
  if (x.a === 'plantarz') { const c = G.covas && G.covas[d.z]; return {cels: tudo(d.z), so: 1, pts: [], previa: c ? c.l : null, z: d.z, tx: nz(d.z)}; }
  if (x.a === 'verde') { const l = tudo(d.z); return {cels: l, pts: [], z: d.z, tx: `entre as linhas, ${nz(d.z)}`}; }
  if (x.id === 'medir') return {cels: tudo('tudo'), so: 1, pts: [], z: 'tudo', tx: 'em faixas sorteadas'};
  return null; }
const API = {escolha, rascunho, ponto, testarUm, achado, onde, fazer, preco, proposta, mistura, MISTURAS, meio, testar, emPalavras, comprar, ficha, opcao, CHAMA};
if (nodo) module.exports = API; else raiz.PradPiloto = API;
})(typeof self !== 'undefined' ? self : this);
