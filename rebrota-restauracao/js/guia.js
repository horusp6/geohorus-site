/* ============================================================================
   PradGuia: o próximo passo. Olha a partida e diz uma coisa só para fazer agora, por quê, e que botão leva até lá.
   passo(G) devolve {n: etapa de 1 a 7, t: título, p: por quê, b: texto do botão, a: ação da tela, d: dados}
   ============================================================================ */
(function (raiz) {
'use strict';
const nodo = typeof module !== 'undefined' && module.exports, M = nodo ? require('./motor.js') : raiz.PradMotor, R = nodo ? require('./regras.js') : raiz.PradRegras, D = nodo ? require('./decisoes.js') : raiz.PradDecisoes;
const {Z} = R, NA = {mata: 'na beira da mata', encosta: 'na encosta', margem: 'na margem do riacho', brejo: 'na nascente'}, num = v => Math.round(v).toLocaleString('pt-BR');
const ETAPAS = [['Diagnóstico', 'Ver a terra: se é boa, se está dura, onde a água para e o que já nasce sozinho.'], ['O que fazer', 'Escolher o método de cada parte e enviar ao órgão ambiental.'], ['Preparar a terra', 'Cercar, limpar o capim e soltar o chão duro.'], ['Mudas', 'No viveiro: escolher, separar e completar o que falta.'], ['Plantio', 'Trazer as mudas, abrir as covas, adubar e plantar na chuva.'], ['Cuidado', 'Segurar capim, formiga e seca até a copa fechar.'], ['Relatórios', 'Medir, contar ao órgão e bater as metas.']];
/* as quatro perguntas do diagnóstico, uma de cada vez */
const TESTES = {
  solo: ['Ver se a terra é boa', 'Um punhado de terra vai para o laboratório. Ele diz se precisa de adubo, e quanto.'],
  comp: ['Ver se o chão está duro', 'A equipe abre um buraco e olha. Onde o gado pisou muito, a raiz não desce.'],
  agua: ['Ver onde a água para', 'Tem muda que morre afogada no inverno. Melhor saber antes de escolher.'],
  regen: ['Contar o que já nasce', 'Se a mata já volta sozinha, plantamos menos e gastamos menos.']
};
const T = {solo: ['Análise de solo', 'mostra se a terra é boa e a dose de adubo'], comp: ['Trincheira', 'mostra se a raiz consegue descer'], agua: ['Água no inverno', 'mostra onde a muda afoga'], regen: ['Contar plantinhas', 'mostra se a mata já volta sozinha']};
const faltas = (G, z) => Object.keys(T).filter(k => !G.diag[z][k]);
/* de quem é cada assunto: quem joga assume um de cada vez */
const ASSUNTO = {terra: ['Diagnóstico', 't-trado'], plano: ['O que fazer', 't-placa'], preparo: ['Preparar a terra', 't-enxada'], mudas: ['Mudas e viveiro', 't-saco3'], plantio: ['Plantar', 't-muda3'], cuidar: ['Cuidado', 't-regador'], conta: ['Relatórios e contas', 't-bandeirola']};
const capRec = (G, q) => { const C = G.cuid || {}, v = Z.map(z => C['cap_' + z]).filter(a => a != null); return v.length ? Math[q || 'max'](...v) : null; };
/* as partes onde o capim passou do ponto: uma só, ou a área toda */
const capimEm = (G, lim) => { const l = Z.filter(z => M.medir(G.E, z).capim > lim); return l.length === 1 && Z.length > 1 ? l[0] : 'tudo'; };
/* passo(G, o): o.pula(id) diz se quem joga pediu para deixar este passo de lado por enquanto; o.verdes, as adubações verdes já destravadas */
function passo(G, o) {
  o = o || {}; const pula = o.pula || (() => false), P = (as, id, n, t, p, b, a, d) => ({as, id, n, t, p, b, a, d: d || {}});
  const E = G.E, mk = R.marcoAberto(G), cab = (id, z) => { if (pula(id)) return false; const b = R.orcarAcao(G, id, z || 'tudo'); return !b.nao && b.total <= G.din; }, C = G.cuid || {}, chuva = E.mes >= 4 && E.mes <= 7, espera = (n, p) => Object.assign(P('', 'espera', n, 'Deixe o tempo passar', p, 'Soltar o tempo', 'soltar'), {tempo: 1});
  if (G.fim) return P('', 'fim', 7, 'Projeto encerrado', 'A área continua viva. Veja como ela fica daqui a alguns anos.', 'Ver até o ano 20', 'epilogo');
  if (G.fase === 'diag' || G.fase === 'plano') { const k = Object.keys(TESTES).find(q => Z.some(z => !G.diag[z][q])); if (k) { const zs = Z.filter(z => !G.diag[z][k]), b = R.orcar(G, 'tecnico', R.custoTeste(G, zs[0], k).dias); if (!b.ok) return espera(1, 'Os dias de campo deste mês acabaram. No mês que vem dá para continuar.'); return P('terra', 'testar', 1, TESTES[k][0], TESTES[k][1], 'Mandar ver', 'testar', {k, zs}); } }
  if (G.fase === 'diag' || G.fase === 'plano') { const z = Z.find(q => !G.plano[q].metodo || (R.plantaEm(G, q) || G.plano[q].metodo === 'muvuca') && G.plano[q].mix.length < 3); if (z || G.fase === 'plano') return P('plano', 'plano', 2, G.fase === 'plano' ? 'Corrija e envie de novo' : 'Decidir o que fazer em cada parte', G.fase === 'plano' ? `O órgão pediu: ${(G.exig || [])[0] || 'ajustes'}` : 'Com o diagnóstico na mão, dá para saber onde plantar tudo, onde só completar e onde a mata volta sozinha.', 'Montar o projeto', 'irplano', {k: z || Z[0]}); return P('plano', 'enviar', 2, 'Enviar o projeto', `Tudo escolhido. O órgão ambiental responde em ${G.proj && G.proj.ligeiro ? 'um mês' : 'até dois meses'}.`, 'Enviar ao órgão', 'enviar'); }
  if (E.gado && !E.cerca && cab('cercar')) return P('preparo', 'cercar', 3, 'Cercar a área', 'O gado come e pisa tudo o que nasce. Sem cerca, plantar é perder muda.', 'Mandar cercar', 'agirz', {k: 'cercar', z: 'tudo'});
  const sabe = (h, n) => Object.keys(G.eq).some(k => k !== 'voce' && (G.eq[k].h[h] || 0) >= n), noViv = G.lotes.length || G.ped.length || Object.keys(R.falta(G)).length;
  if (!mk && !sabe('viveiro', 2) && G.fase !== 'campo' && !(G.proj && G.proj.ligeiro) && noViv) return P('mudas', 'viveirista', 4, 'Chamar alguém para o viveiro', 'Regar, semear e cuidar das mudas todo mês pede quem saiba. Você só paga os dias trabalhados.', 'Ver quem sabe', 'irequipe', {k: 'viveiro'});
  if (mk) { const r = G.moni[G.moni.length - 1]; return r && E.t - r.t <= 2 ? P('conta', 'relatorio', 7, `Relatório de ${mk} meses`, 'A medição está pronta. Conte ao órgão o que foi feito, o que deu errado e o que vem agora.', 'Montar o relatório', 'irrel') : P('conta', 'medir', 7, 'Medir a área', `Está na hora do relatório de ${mk} meses. A equipe mede faixas sorteadas da área.`, 'Ir medir', 'irrel'); }
  const sol = G.lotes.some(l => l.pronta && !l.rust && !l.rt), prontas = G.lotes.filter(l => l.pronta && l.rust).reduce((a, l) => a + l.n, 0), vagas = Z.reduce((a, z) => a + R.vagas(G, z).length, 0), rm = M.medir(E), pode = G.fase === 'aprov' || G.fase === 'campo';
  const solta = () => { if (pula('descompactar') || R.idade(G) > 30) return null; const zs = Z.filter(q => R.duras(G, q).length > 20), z = zs.length === 1 ? zs[0] : 'tudo'; if (!zs.length || !mudasVem) return null; const b = R.orcarAcao(G, 'descompactar', z); if (b.nao || b.total > G.din * .3 || G.din - b.total < (G.proj && G.proj.ligeiro ? 1500 : 5000)) return null; return P('preparo', 'descompactar', 3, 'Soltar o chão duro', 'Ali a terra está socada. A raiz bate, entorta e a muda não vai para a frente.', 'Mandar soltar', 'agirz', {k: 'descompactar', z}); };
  const mudasVem = R.idade(G) < 1 || E.mes >= 3 && E.mes <= 6 && vagas > 100;
  const escolheMudas = () => { if (pula('separar')) return null; const L = G.lotes.filter(l => l.pronta && !l.campo), f = R.falta(G); if (!(L.some(l => l.rust && !l.sep && !l.guarda && G.plano && Z.some(q => G.plano[q].mix.includes(l.sp))) || L.some(l => l.guarda && l.n > 20 && f[l.sp] > 20))) return null; const n = L.reduce((a, l) => a + l.n, 0); return P('mudas', 'separar', 4, 'Escolher as mudas', `O viveiro tem ${num(n)} mudas prontas. Vão as espécies do projeto, um pouco de cada: umas fazem sombra logo, outras duram cem anos.`, 'Separar as mudas', 'separar'); };
  /* projeto pequeno: enquanto o órgão responde, a terra e as mudas já ficam prontas */
  if (G.fase === 'analise' && G.proj && G.proj.ligeiro) { const cap = capimEm(G, .3); if (rm.capim > .3 && capRec(G) == null && cab('capina', cap)) return P('preparo', 'capina', 3, 'Limpar o capim', `Ele cobre ${Math.round(rm.capim * 100)}% do chão. Rouba água e luz da muda.`, 'Mandar capinar', 'agirz', {k: 'capina', z: cap}); const s = solta() || escolheMudas(); if (s) return s; }
  if (pode) { const s = solta(); if (s) return s; }
  /* seca forte com muda nova no chão */
  if (G.fase === 'campo' && E.chuva < 45 && (C.rega == null || E.t - C.rega > 1)) { const n = R.conta(G, 'tudo', t => t.o === 'plantio' && t.h < 1.3 && t.m < 14); if (n > 30 && cab('regar')) return P('cuidar', 'regar', 6, 'Seca forte: aguar as mudas', `Quase não choveu neste mês, e ${num(n)} mudas ainda têm raiz curta. Aguar custa, mas pode salvar o plantio.`, 'Mandar aguar', 'agirz', {k: 'regar', z: 'tudo'}); }
  const vale = G.plantio0 && R.idade(G) > 0 ? 25 : 5; // replantio pequeno demais não paga a viagem
  if (pode && chuva && prontas > vale && vagas > vale) {
    { const s = escolheMudas(); if (s) return s; }
    if (!sabe('plantio', 2)) return P('plantio', 'plantador', 5, 'Chamar quem sabe plantar', 'Muda mal plantada morre no primeiro mês. Chame alguém com experiência em plantio.', 'Ver quem sabe', 'irequipe', {k: 'plantio'});
    const cap = capimEm(G, .35); if (rm.capim > .35 && (capRec(G) == null || E.t > capRec(G)) && cab('capina', cap)) return P('preparo', 'capina', 3, 'Limpar o capim antes de plantar', `Ele cobre ${Math.round(rm.capim * 100)}% da área e abafa a muda.`, 'Mandar capinar', 'agirz', {k: 'capina', z: cap});
    const fr = R.orcarTrazer(G); if (!pula('trazer') && !fr.nao && fr.total <= G.din) return P('plantio', 'trazer', 5, 'Trazer as mudas do viveiro', `O viveiro fica a ${fr.km} km. São ${num(fr.n)} mudas, em ${fr.viagens} ${fr.viagens === 1 ? 'viagem' : 'viagens'}.`, 'Mandar buscar', 'trazer');
    const cv = R.orcarCavar(G, 'tudo'); if (!pula('cavar') && !cv.nao && cv.n > vale / 2 && cv.total <= G.din) return P('plantio', 'cavar', 5, 'Abrir as covas', `São ${num(cv.n)}, uma para cada muda. Cova funda ajuda a raiz a descer.`, 'Abrir as covas', 'cavar', {z: 'tudo'});
    const ad = R.orcarAdubar(G, 'tudo'); if (!pula('adubar') && !ad.nao && ad.total <= G.din) return P('plantio', 'adubar', 5, 'Adubar as covas', adubaPq(G, ad), 'Mandar adubar', 'adubar', {z: 'tudo'});
    const z = Z.find(q => R.escolher(G, q).n > 5); if (z && !pula('plantar')) { const e = PLANTA(G, z); if (e) return P('plantio', 'plantar', 5, `Plantar ${NA[z]}`, `${num(e.n)} mudas prontas e chuva no chão. Com a terra molhada, a muda pega.`, 'Plantar', 'plantarz', {z}); } }
  /* feijão e amendoim nas entrelinhas, na chuva, depois do plantio */
  if (G.fase === 'campo' && (o.verdes || []).length && !pula('verde') && E.mes >= 4 && E.mes <= 8 && R.idade(G) < 24 && (C.verde == null || E.t - C.verde > 9) && G.plantadas > 20) { const k = qualVerde(G, o.verdes), b = R.orcarVerde(G, 'tudo', k); if (!b.nao && b.total <= G.din * .5) return P('cuidar', 'verde', 6, 'Semear nas entrelinhas', `${R.VERDES[k].n} entre as linhas aduba a terra e não deixa o mato voltar.${R.VERDES[k].kg ? ' E ainda dá colheita.' : ''}`, 'Mandar semear', 'verde', {k, z: 'tudo'}); }
  if (sol && !pula('sol')) return P('mudas', 'sol', 4, 'Pôr as mudas no sol', 'Elas chegaram ao tamanho de campo. Um mês de sol deixa a muda firme.', 'Pôr no sol', 'rusttodos');
  if (!pula('semear') && D.C.semear.quando(G) && R.orcar(G, 'viveiro', .5).ok) return P('mudas', 'semear', 4, 'Semear nos canteiros', 'Há semente guardada esperando. Quanto antes no canteiro, antes vira muda.', 'Semear', 'carta', {k: 'semear', f: 'semear'});
  const f = R.falta(G), nf = Object.values(f).reduce((a, b) => a + b, 0), seca = chuva || E.mes === 3;
  if (nf > (Z.length < 3 ? 40 : 60) && !pula('semente') && !(G.fase === 'campo' && (!chuva || R.idade(G) > 30)) && G.din > 1500 && !(G.ped.length && !chuva)) return P('mudas', 'semente', 4, seca ? 'Completar as mudas que faltam' : 'Conseguir sementes', `${seca ? 'O nosso viveiro não tem todas.' : 'O projeto pede'} ${seca ? 'Faltam' : ''} ${num(nf)} mudas. ${seca ? 'Dá para comprar de outro viveiro, e chegam no mês que vem.' : 'A semente vira muda em 4 a 7 meses. A chuva firma em abril.'}`, seca ? 'Ver as mudas prontas' : 'Conseguir sementes', seca ? 'irviv' : 'carta', seca ? {k: 'comprar'} : {k: 'semente', f: 'coleta'});
  if (G.fase === 'campo') { const cap = capimEm(G, .42); if (rm.capim > .42 && rm.cob < .8 && R.idade(G) < 60 && (capRec(G) == null || E.t - capRec(G) > 1) && cab('capina', cap)) return P('cuidar', 'capina', 6, 'O capim voltou', `Já cobre ${Math.round(rm.capim * 100)}%. Limpar é o que mais faz a muda crescer nos primeiros anos.`, 'Mandar capinar', 'agirz', {k: 'capina', z: cap});
    if (R.idade(G) < 30 && E.chuva <= 105) { if ((C.cacou == null || E.t - C.cacou > 10) && cab('formiga')) return P('cuidar', 'formiga', 6, 'Procurar formigueiro', 'A saúva corta a muda de noite. Primeiro alguém anda pela área e marca os ninhos.', 'Mandar procurar', 'agirz', {k: 'formiga', z: 'tudo'}); if (E.ninhos.some(n => n.visto && n.f > .4) && (C.isca == null || E.t - C.isca > 3) && cab('isca')) return P('cuidar', 'isca', 6, 'Pôr a isca', 'Os formigueiros estão marcados e o chão está seco. A isca só presta assim.', 'Mandar pôr isca', 'agirz', {k: 'isca', z: 'tudo'}); }
    return espera(6, D.vem(G) || 'As árvores crescem.'); }
  return espera(G.fase === 'analise' ? 2 : 4, G.fase === 'analise' ? 'O órgão ambiental está analisando o projeto.' : D.vem(G)); }
/* o plantio que cabe agora numa parte: a escolha equilibrada das espécies, menor se faltar gente ou dinheiro */
function PLANTA(G, z) { const e = R.escolher(G, z); if (!e.n) return null; const cv = G.covas && G.covas[z]; let ad = cv && cv.adn ? cv.ad : R.doseDe(G, z); let k = 1; for (let i = 0; i < 6; i++, k *= .7) { const esc = {}; for (const id in e.esc) esc[id] = Math.floor(e.esc[id] * k); const b = R.orcarPlantio(G, z, esc, {adubo: ad}); if (b.n < 5) return null; if (!b.nao && b.total <= G.din) return {esc, ad, n: b.n, b}; } return null; }
const adubaPq = (G, b) => { const f = Z.map(z => R.diagPronto(G, z, 'solo') ? G.diag[z].solo.fert : null).filter(v => v != null), p = f.length ? Math.min(...f) : null; return `${p == null ? 'Sem o laudo, vai esterco.' : p < .35 ? 'O laudo mostrou terra pobre.' : p < .5 ? 'O laudo mostrou terra mediana.' : 'A terra é boa, mas a muda nova precisa de força.'} O adubo vai no fundo da cova, junto da raiz.`; };
/* o caminho inteiro, etapa por etapa, com o que já foi feito. o que não vai ser preciso não aparece */
function trilha(G) { const h = G.feito || {}, todos = k => Z.every(z => G.diag[z][k]), env = !['diag', 'plano'].includes(G.fase), ap = G.fase === 'aprov' || G.fase === 'campo', lig = G.proj && G.proj.ligeiro, E = G.E; const F = (n, ok) => [n, !!ok];
  return [
    Object.keys(TESTES).map(k => F(TESTES[k][0], todos(k))),
    [F('Decidir o que fazer em cada parte', env || Z.every(z => G.plano[z].metodo)), F('Enviar ao órgão ambiental', env), F('Receber a aprovação', ap)],
    [].concat(E.cerca && h.cercar == null ? [] : [F('Cercar', E.cerca)], [F('Limpar o capim', h.capina != null || G.plantio0)], h.descompactar == null && (G.plantio0 || !Z.some(z => R.duras(G, z).length > 20)) ? [] : [F('Soltar o chão duro', h.descompactar != null)]),
    [].concat(lig ? [] : [F('Conseguir sementes', h.semente != null || G.lotes.length), F('Semear nos canteiros', h.semear != null || G.lotes.length)], [F('Escolher as mudas', h.separar != null || G.plantio0), F('Completar o que falta', h.comprar != null || G.plantio0)]),
    [F('Trazer as mudas', h.trazer != null || G.plantio0), F('Abrir as covas', h.cavar != null || G.plantio0), F('Adubar', h.adubar != null || G.plantio0), F('Plantar', G.plantio0)],
    [F('Capim', M.medir(E).capim < .42 && G.plantio0), F('Formiga', (G.cuid || {}).cacou != null), F('Copa fechando', M.medir(E).cob > .6)],
    R.marcos(G).map(m => F(`${m} meses`, G.entregues[m]))
  ]; }
/* terra pobre pede a que mais aduba; senão, a que dá colheita */
function qualVerde(G, l) { const f = Z.reduce((a, z) => a + R.zE(G, z, 'fert'), 0) / Z.length; return f < .3 && l.includes('porco') ? 'porco' : l.includes('amendoim') && G.E.mes <= 6 ? 'amendoim' : l[0]; }
const API = {TESTES, trilha, NA, passo, PLANTA, qualVerde, ASSUNTO, ETAPAS, faltas, TESTE: T};
if (nodo) module.exports = API; else raiz.PradGuia = API;
})(typeof self !== 'undefined' ? self : this);
