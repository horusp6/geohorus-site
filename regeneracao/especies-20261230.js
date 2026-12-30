// especies.js · Perguntas da área, regra de método e sugestão de espécies nativas para o PRAD.
// Espécies: Flora e Funga do Brasil (nativas lenhosas por UF, scripts/07) cruzada com registros do GBIF no entorno da área.
// Regras de método: Skorupa et al. (2021, Embrapa Documentos 373), com apoio de Holl e Aide (2011), Chazdon e Guariguata (2016),
// Crouzeilles et al. (2017), Reis, Bechara e Tres (2010) e Durigan et al. (2011). Tudo roda no navegador.
'use strict';

const REFS_ESP = {
  doc373: 'SKORUPA, L. A.; VIEIRA, D. L. M.; KUHLMANN, M.; SAMPAIO, A. B.; MORAES, L. F. D. de; ISERNHAGEN, I.; RIBEIRO, J. F. <i>Roteiro para elaboração de um projeto de recomposição de áreas degradadas ou alteradas</i>. Planaltina, DF: Embrapa Cerrados, 2021. 58 p. (Documentos, 373).',
  holl: 'HOLL, K. D.; AIDE, T. M. When and where to actively restore ecosystems? <i>Forest Ecology and Management</i>, v. 261, p. 1558-1563, 2011.',
  chazdon: 'CHAZDON, R. L.; GUARIGUATA, M. R. Natural regeneration as a tool for large-scale forest restoration in the tropics: prospects and challenges. <i>Biotropica</i>, v. 48, p. 716-730, 2016. DOI: 10.1111/btp.12381.',
  crouzeilles: 'CROUZEILLES, R. et al. Ecological restoration success is higher for natural regeneration than for active restoration in tropical forests. <i>Science Advances</i>, v. 3, e1701345, 2017.',
  reis: 'REIS, A.; BECHARA, F. C.; TRES, D. R. Nucleation in tropical ecological restoration. <i>Scientia Agricola</i>, v. 67, n. 2, 2010.',
  durigan: 'DURIGAN, G.; MELO, A. C. G.; MAX, J. C. M.; VILAS BOAS, O.; CONTIERI, W. A.; RAMOS, V. S. <i>Manual para recuperação da vegetação de cerrado</i>. 3. ed. rev. e atual. São Paulo: SMA, 2011.',
  flora: 'FLORA E FUNGA DO BRASIL. Jardim Botânico do Rio de Janeiro. Lista oficial, Darwin Core Archive de 01/12/2026. Disponível em: https://floradobrasil.jbrj.gov.br. DOI: 10.15468/1mtkaw. Licença CC BY 4.0.',
  gbif: 'GBIF.org. GBIF Occurrence Search API, consulta de registros de Plantae no entorno da área. Disponível em: https://www.gbif.org.',
};

// ---------- perguntas (todas começam em "não sei") ----------
const PERGUNTAS = [
  ['Histórico', [
    ['p_uso', 'O que tinha na área antes?', [['pasto', 'pasto'], ['cana', 'cana ou lavoura'], ['euca', 'eucalipto ou pinus'], ['mina', 'mineração, aterro ou terraplenagem'], ['mata', 'mata queimada ou raleada']]],
    ['p_tempo', 'Há quanto tempo a área está sem uso?', [['0', 'menos de 1 ano'], ['1', '1 a 3 anos'], ['3', '3 a 10 anos'], ['10', 'mais de 10 anos']]],
    ['p_desmate', 'Há quanto tempo a mata foi derrubada?', [['10', 'menos de 10 anos'], ['30', '10 a 30 anos'], ['99', 'mais de 30 anos']]],
  ]],
  ['Vegetação hoje', [
    ['p_reg', 'Regenerantes nativos (mudinhas e arvoretas nascendo sozinhas)', [['B', `nenhum ou poucos (menos de ${REGEN.tm}/ha)`], ['M', `alguns (${REGEN.tm} a ${REGEN.ta}/ha)`], ['A', `muitos (${REGEN.ta}/ha ou mais)`]], 'doc373'],
    ['p_rebrota', 'Há rebrota de tocos ou raízes de árvores nativas?', [['s', 'sim'], ['n', 'não']], 'doc373'],
    ['p_inv', 'Cobertura de capim ou outras invasoras', [['A', 'até 40%'], ['M', '40% a 70%'], ['B', 'mais de 70%']], 'doc373'],
    ['p_inv_tipo', 'Invasora dominante', [['braq', 'braquiária'], ['colon', 'colonião ou mombaça'], ['gordura', 'capim-gordura'], ['leucena', 'leucena ou outra arbórea exótica'], ['outra', 'outra']]],
    ['p_mata', 'Mata nativa mais próxima da área', [['A', 'até 200 m'], ['M', 'de 200 a 600 m'], ['B', 'mais de 600 m']], 'doc373'],
    ['p_fauna', 'Aves, morcegos ou outros dispersores frequentam a área?', [['s', 'sim'], ['n', 'não']], 'reis'],
  ]],
  ['Solo e água', [
    ['p_solo', 'Solo', [['A', 'coberto, não compactado'], ['M', 'exposto em partes'], ['B', 'exposto ou compactado na maior parte']], 'doc373'],
    ['p_erosao', 'Erosão', [['0', 'nenhuma'], ['sulco', 'sulcos'], ['ravina', 'ravinas'], ['vocoroca', 'voçorocas']]],
    ['p_textura', 'Textura do solo', [['arenoso', 'arenoso'], ['medio', 'médio'], ['argiloso', 'argiloso']]],
    ['p_agua', 'Encharca?', [['n', 'não'], ['temp', 'só na época das chuvas'], ['perm', 'o ano todo']]],
    ['p_pedra', 'Tem pedra ou afloramento rochoso?', [['s', 'sim'], ['n', 'não']]],
    ['p_ambiente', 'Ambiente da área', [['encosta', 'encosta ou topo de morro'], ['ciliar', 'beira de rio ou nascente'], ['varzea', 'várzea ou brejo'], ['restinga', 'restinga (areia litorânea)'], ['rocha', 'afloramento rochoso']]],
  ]],
  ['Operação e recursos', [
    ['p_trator', 'Dá para entrar com trator?', [['s', 'sim'], ['n', 'não']], 'durigan'],
    ['p_irriga', 'Tem água para irrigar as mudas?', [['s', 'sim'], ['n', 'não']]],
    ['p_rec', 'Recurso para mudas e manutenção', [['p', 'pouco'], ['m', 'médio'], ['b', 'bom']]],
    ['p_mudas', 'Viveiro ou rede de sementes perto?', [['s', 'sim'], ['n', 'não']]],
    ['p_saf', 'O dono quer produção na área (sistema agroflorestal com nativas)?', [['s', 'sim'], ['n', 'não']]],
  ]],
  ['Lista de espécies', [
    ['p_arbustos', 'Incluir arbustos (sub-bosque e núcleos)?', [['s', 'sim'], ['n', 'não']]],
    ['p_palmeiras', 'Incluir palmeiras?', [['s', 'sim'], ['n', 'não']]],
    ['p_nesp', 'Quantas espécies na lista?', [['30', '30'], ['45', '45'], ['60', '60'], ['80', '80']]],
  ]],
];
function montarPerguntas() {
  const el = $('pr-perguntas'); if (!el || el.dataset.ok) return;
  el.innerHTML = PERGUNTAS.map(([g, qs]) => `<fieldset><legend>${g}</legend>${qs.map(([id, t, ops]) => `<label class="l2">${t}<select id="${id}"><option value="">não sei</option>${ops.map(([v, n]) => `<option value="${v}">${n}</option>`).join('')}</select></label>`).join('')}</fieldset>`).join('');
  el.dataset.ok = 1;
}
function lerPerguntas() {
  if (!$('p_reg')) return { ...PRAD_AREA.a };   // formulário ainda não montado
  const a = {}; for (const [, qs] of PERGUNTAS) for (const [id] of qs) { const s = $(id); if (s && s.value) a[id] = s.value; }
  PRAD_AREA.a = a;   // ficam com a área aberta (minhas.js), não passam para a próxima
  return a;
}
function preencherPerguntas(r) {
  montarPerguntas();
  const a = { ...PRAD_AREA.a };
  // o que a aba Campo e o Diagnóstico já mediram entra como resposta inicial
  const s = r && r.campo && r.campo.sintese || {};
  if (!a.p_reg && Number.isFinite(s.reg)) a.p_reg = classeRegen(s.reg);
  if (!a.p_inv && Number.isFinite(s.inv)) a.p_inv = s.inv <= 40 ? 'A' : s.inv <= 70 ? 'M' : 'B';
  if (!a.p_solo && $('c-solo') && $('c-solo').value) a.p_solo = $('c-solo').value;
  for (const [, qs] of PERGUNTAS) for (const [id] of qs) { const sl = $(id); if (sl) sl.value = a[id] || ''; }
}

// ---------- regra de método por classe (Documentos 373, seção 5) ----------
// a resposta de campo vale mais que o satélite; fora do município-base, sem resposta, a distância é desconhecida ('')
function classeDist(r, a = {}) { return a.p_mata || (r.fora && !Number.isFinite(r.dMin)) ? a.p_mata || '' : !Number.isFinite(r.dMed) ? 'B' : r.dMed <= 200 ? 'A' : r.dMed <= 600 ? 'M' : 'B'; }   // mediana da área, não o ponto mais próximo
// o motivo só cita o que foi contado, respondido ou medido: sem contagem de campo, diz que falta contar
function motivoBaixo(R, D) {
  return [R === 'B' ? `menos de ${REGEN.tm} regenerantes/ha` : R === 'M' ? `de ${REGEN.tm} a ${REGEN.ta} regenerantes/ha` : 'regenerantes ainda não contados em campo',
    D === 'B' ? 'a maior parte da área a mais de 600 m da mata' : D === 'M' ? 'mata a menos de 600 m' : D === 'A' ? 'mata a menos de 200 m' : 'distância até a mata a confirmar'].join('; ')
    + (R ? '' : `. Se a contagem der ${REGEN.tm} ou mais regenerantes/ha, reveja o método`);
}
function regraMetodo(r, c, a, f = {}) {
  c = +c; const D = classeDist(r, a), R = a.p_reg, I = a.p_inv, rebrota = a.p_rebrota === 's';
  if (c === 1 || c === 2) return { m: 'nada', por: 'água ou construção: sem intervenção', ref: [] };
  if (c === 8) return { m: 'conservar', por: 'trecho já com mata: proteger e monitorar', ref: ['doc373'] };
  if ((f.uso === 'saf' || a.p_saf === 's') && c >= 3 && c <= 5) return { m: 'saf', por: 'uso futuro em sistema agroflorestal com nativas, onde a lei permitir (em APP, só em pequena propriedade ou posse rural familiar, com exóticas em até 50% da área: Lei 12.651/2012, art. 61-A, § 13, IV; em Reserva Legal, exóticas em até 50%: art. 66, § 3º)', ref: ['doc373'] };
  if (c === 7 || c === 6) {
    if (I === 'B') return { m: 'adensamento', por: 'regeneração presente, mas invasoras acima de 70%: manejo da regeneração com controle das invasoras e adensamento com pioneiras', ref: ['doc373'] };
    if (R === 'A') return { m: 'conducao', por: `regeneração densa medida em campo (${REGEN.ta} ou mais regenerantes/ha): isolar a área, controlar as ameaças e conduzir os regenerantes`, ref: ['doc373', 'chazdon', 'crouzeilles'] };
    if (c === 7 && !R) return { m: 'enriquecimento', por: 'regeneração intermediária vista pelo satélite (estimativa): enriquecimento nas falhas; se a contagem de campo der ' + REGEN.ta + ' ou mais regenerantes/ha, passe a só conduzir', ref: ['doc373'] };
    if (R === 'B') return { m: 'adensamento', por: 'regeneração rala: adensamento com pioneiras de crescimento rápido para fechar as falhas', ref: ['doc373'] };
    return { m: 'enriquecimento', por: 'já há pioneiras: enriquecimento com espécies secundárias e tardias', ref: ['doc373'] };
  }
  // pasto, lavoura e solo exposto (classes 3 a 5)
  if (R === 'A' && I !== 'B' && (D === 'A' || !D)) return { m: 'conducao', por: 'alto potencial (regenerantes ≥ ' + REGEN.ta + '/ha, ' + (D ? 'mata a até 200 m' : 'distância até a mata a confirmar') + ', invasoras controláveis): isolar e conduzir; plantar só onde a densidade não subir em dois anos', ref: ['doc373', 'holl', 'crouzeilles'] };
  // sinais de boa regeneração: pouco tempo desde o desmate, pouco capim e uso recém-parado → esperar e medir
  if (R !== 'A' && a.p_tempo === '0' && a.p_desmate === '10' && I === 'A' && D && D !== 'B') return { m: 'conducao', por: 'área parada há menos de 1 ano, desmatada há menos de 10 anos e com pouco capim: sinais de boa regeneração. Cercar, tirar o fator de degradação e esperar 1 a 3 anos medindo os regenerantes antes de decidir pelo plantio (potencial alto: ' + REGEN.ta + ' ou mais por hectare, Documentos 373)', ref: ['doc373'] };
  // muita regeneração contada, mas com invasoras ou mata mais longe: completar, nunca plantar tudo por cima.
  // Apoio no roteiro (Doc. 373): manejo da regeneração, com adensamento nas falhas, quando já há regenerantes mas pesam invasoras ou
  // distância da mata. Decisão da plataforma de 30/12/2026; o número vem de REGEN (bases.js).
  if (R === 'A') return { m: 'adensamento', por: 'há ' + REGEN.ta + ' ou mais regenerantes/ha, mas ' + [I === 'B' ? 'as invasoras passam de 70%' : '', D === 'M' || D === 'B' ? 'a mata fica a mais de 200 m da maior parte da área' : ''].filter(Boolean).join(' e ') + ': aproveitar os regenerantes, controlar as invasoras e adensar com pioneiras nas falhas', ref: ['doc373'] };
  if ((R === 'M' || rebrota) && D !== 'B') return { m: 'adensamento', por: 'potencial médio (regeneração parcial ou rebrota, ' + (D ? 'mata a até 600 m' : 'distância até a mata a confirmar') + '): adensamento com pioneiras nas falhas', ref: ['doc373', 'holl'] };
  if (a.p_rec === 'p' && D && D !== 'B') return { m: 'nucleacao', por: 'pouco recurso e fonte de sementes próxima: nucleação em cerca de 10% da área (grupos de mudas, poleiros, galharia e transposição de solo)', ref: ['reis', 'doc373'] };
  if (a.p_trator === 's' && a.p_pedra !== 's' && a.p_agua !== 'perm' && a.p_mudas !== 'n') return { m: 'semeadura', por: 'área mecanizável (' + motivoBaixo(R, D) + '): semeadura direta em área total (muvuca), com preparo do solo e controle de invasoras', ref: ['durigan', 'doc373'] };
  return { m: 'plantio33', por: 'plantio de mudas em área total (' + motivoBaixo(R, D) + ')', ref: ['doc373', 'holl'] };
}

// ---------- motor único de método (Diagnóstico, aba Projeto e PRAD usam o mesmo) ----------
// respostas: perguntas do PRAD (formulário ou as últimas salvas) + contagens de campo do Diagnóstico/aba Campo + perguntas da aba Projeto
function respostasMetodo(r) {
  let a = {};
  if ($('p_reg')) { for (const [, qs] of PERGUNTAS) for (const [id] of qs) { const sl = $(id); if (sl && sl.value) a[id] = sl.value; } }
  else a = { ...PRAD_AREA.a };
  const sc = r && r.campo && r.campo.sintese || {}, num = id => $(id) ? parseFloat($(id).value) : NaN;
  const reg = Number.isFinite(num('c-reg')) ? num('c-reg') : sc.reg, inv = Number.isFinite(num('c-inv')) ? num('c-inv') : sc.inv;
  if (!a.p_reg && Number.isFinite(reg)) a.p_reg = classeRegen(reg);
  if (!a.p_inv && Number.isFinite(inv)) a.p_inv = inv <= 40 ? 'A' : inv <= 70 ? 'M' : 'B';
  const q = r && r.projeto && r.projeto.q;
  if (q) { if (!a.p_trator) a.p_trator = q.maq ? 's' : 'n'; if (!a.p_rec && q.rec) a.p_rec = q.rec; if (!a.p_saf && q.obj === 'saf') a.p_saf = 's'; }
  return a;
}
function metodoUnico(r, c, f = {}) { return regraMetodo(r, c, respostasMetodo(r), f); }

// ---------- vegetação-alvo pela fitofisionomia do IBGE e pelas respostas ----------
function vegAlvo(fito, a) {
  const t = (fito || '').toLowerCase(), v = new Set();
  if (/ombr[oó]fila mista/.test(t)) v.add('Floresta Ombrófila Mista');
  else if (/ombr[oó]fila/.test(t)) { v.add('Floresta Ombrófila (= Floresta Pluvial)'); v.add('Floresta de Terra Firme'); }
  if (/semidecidual/.test(t)) v.add('Floresta Estacional Semidecidual');
  if (/estacional decidual|decidual/.test(t) && !/semidecidual/.test(t)) v.add('Floresta Estacional Decidual');
  if (/savana-est[eé]pica|caatinga/.test(t)) { v.add('Caatinga (stricto sensu)'); v.add('Carrasco'); v.add('Floresta Estacional Decidual'); }
  else if (/savana|cerrado/.test(t)) { v.add('Cerrado (lato sensu)'); v.add('Savana Amazônica'); }
  if (/estepe|campo/.test(t)) v.add('Campo Limpo');
  if (/pioneira|restinga|mangue/.test(t)) v.add('Restinga');
  if (/campinarana/.test(t)) v.add('Campinarana');
  if (a.p_ambiente === 'ciliar' || a.p_agua === 'temp') v.add('Floresta Ciliar ou Galeria');
  if (a.p_ambiente === 'varzea' || a.p_agua === 'perm') { v.add('Floresta de Várzea'); v.add('Floresta de Igapó'); v.add('Floresta Ciliar ou Galeria'); }
  if (a.p_ambiente === 'restinga' || (a.p_textura === 'arenoso' && /pioneira|restinga/.test(t))) v.add('Restinga');
  if (a.p_ambiente === 'rocha' || a.p_pedra === 's') v.add('Vegetação Sobre Afloramentos Rochosos');
  return v;
}

// ---------- ocorrências no entorno (GBIF) ----------
async function gbifEntorno(lat, lon, raioGraus) {
  const base = new URLSearchParams({ kingdomKey: '6', hasCoordinate: 'true', hasGeospatialIssue: 'false', occurrenceStatus: 'PRESENT', limit: '0', facet: 'speciesKey', facetLimit: '1000',
    decimalLatitude: `${(lat - raioGraus).toFixed(4)},${(lat + raioGraus).toFixed(4)}`, decimalLongitude: `${(lon - raioGraus).toFixed(4)},${(lon + raioGraus).toFixed(4)}` });
  for (const b of ['PRESERVED_SPECIMEN', 'HUMAN_OBSERVATION', 'MATERIAL_SAMPLE', 'OCCURRENCE']) base.append('basisOfRecord', b);
  const out = new Map(); let total = 0;
  for (let off = 0; off < 4000; off += 1000) {
    base.set('facetOffset', off);
    const j = await comTempo(fetch('https://api.gbif.org/v1/occurrence/search?' + base).then(r => { if (!r.ok) throw new Error('GBIF ' + r.status); return r.json(); }), 30000);
    total = j.count; const cs = (j.facets[0] || { counts: [] }).counts; cs.forEach(c => out.set(+c.name, c.count));
    if (cs.length < 1000) break;
  }
  return { n: out, total };
}

// ---------- sugestão de espécies ----------
const UF_BIOMA_TXT = { 'Mata Atlântica': 'Mata Atlântica', 'Amazônia': 'Amazônia', 'Cerrado': 'Cerrado', 'Caatinga': 'Caatinga', 'Pampa': 'Pampa', 'Pantanal': 'Pantanal' };
async function sugerirEspecies(r, a, metodosUsados) {
  for (let t = 0; t < 120 && !r.bases; t++) await new Promise(ok => setTimeout(ok, 500));   // bases oficiais ainda chegando
  const B = r.bases || {}, uf = B.uf, temas = B.temas || [];
  if (!uf) throw new Error('estado não identificado nas bases do IBGE');
  const db = await comTempo(fetch(`dados/flora/${uf}.json`).then(x => { if (!x.ok) throw new Error('lista do estado indisponível'); return x.json(); }), 30000);
  const it = id => ((temas.find(t => t.id === id) || {}).itens || []);
  const biomas = it('bioma').filter(i => i.frac >= .05).map(i => i.rotulo).filter(b => db.dom.includes(b));
  const fito = it('vege').filter(i => i.frac >= .05).map(i => i.rotulo).join(' ; ');
  const alvo = vegAlvo(fito, a), bitsAlvo = [...alvo].reduce((s, v) => db.veg.includes(v) ? s | (1 << db.veg.indexOf(v)) : s, 0);
  const bitsDom = biomas.reduce((s, b) => s | (1 << db.dom.indexOf(b)), 0), bitAntr = 1 << db.veg.indexOf('Área Antrópica');
  const umido = 1 << db.veg.indexOf('Floresta de Várzea') | 1 << db.veg.indexOf('Floresta de Igapó') | 1 << db.veg.indexOf('Floresta Ciliar ou Galeria');
  const [lon, lat] = centroide(r.polis);
  const [g15, g50] = await Promise.all([gbifEntorno(lat, lon, .135).catch(e => ({ erro: e.message, n: new Map(), total: 0 })), gbifEntorno(lat, lon, .45).catch(e => ({ erro: e.message, n: new Map(), total: 0 }))]);
  const aberto = metodosUsados.some(m => ['plantio33', 'plantio32', 'semeadura', 'adensamento', 'nucleacao', 'saf'].includes(m));
  const querArb = a.p_arbustos === 's' || (a.p_arbustos !== 'n' && metodosUsados.includes('nucleacao')), querPalm = a.p_palmeiras !== 'n';
  const base = new Map(ESPECIES_MA_NE.map(e => [e.sp.split(' ').slice(0, 2).join(' '), e]));
  const cand = [], vistas = new Set((typeof idaEspecies === 'function' ? idaEspecies(r) : []).map(e => Campo.chave(e.ci).split(' ').slice(0, 2).join(' ')).filter(k => k.includes(' ')));   // reconhecidas na vistoria
  for (const [gk, fam, sp, aut, pop, forma, vb, dbits, end] of db.esp) {
    if (!forma.includes('A') && !(querArb && forma.includes('B')) && !(querPalm && forma.includes('P'))) continue;
    if (bitsDom && dbits && !(dbits & bitsDom)) continue;               // fora do bioma da área
    if (a.p_agua === 'perm' && !(vb & umido)) continue;                 // encharcado o ano todo: só espécies de ambientes úmidos
    const n15 = g15.n.get(gk) || 0, n50 = g50.n.get(gk) || 0, conhecida = base.get(sp);
    let s = 0; const motivo = [];
    if (vistas.has(Campo.chave(sp).split(' ').slice(0, 2).join(' '))) { s += 4; motivo.push('vista na área, na vistoria de campo'); }
    if (vb & bitsAlvo) { s += 3; motivo.push('vegetação da área'); }
    if (n15) { s += 3 + Math.log2(1 + n15); motivo.push(`${n15} registro(s) a até ~15 km`); }
    else if (n50) { s += 1.5 + Math.log2(1 + n50) / 2; motivo.push(`${n50} registro(s) a até ~50 km`); }
    if (conhecida) { s += 2; motivo.push('usada em PRADs da GEO HORUS'); }
    if (aberto && (vb & bitAntr)) { s += 1; motivo.push('ocorre em área antropizada'); }
    if (forma.includes('A')) s += 1;
    if (!dbits) s -= 1;
    if (!(vb & bitsAlvo) && !n15 && !n50 && !conhecida) continue;      // sem nenhum vínculo com o local
    cand.push({ fam, sp, aut, pop: pop || (conhecida && conhecida.pop) || '', forma, end: !!end, s, n15, n50, motivo, grupo: conhecida ? GRUPO[conhecida.g] : '', antr: !!(vb & bitAntr) });
  }
  cand.sort((x, y) => y.s - x.s || (y.n15 + y.n50) - (x.n15 + x.n50));
  const N = +(a.p_nesp || 45), porGen = {}, porFam = {}, lista = [];
  for (const c of cand) { const g = c.sp.split(' ')[0]; if ((porGen[g] || 0) >= 3 || (porFam[c.fam] || 0) >= Math.max(6, Math.ceil(N / 7))) continue; porGen[g] = (porGen[g] || 0) + 1; porFam[c.fam] = (porFam[c.fam] || 0) + 1; lista.push(c); if (lista.length >= N) break; }
  lista.sort((x, y) => x.fam.localeCompare(y.fam) || x.sp.localeCompare(y.sp));
  return { lista, uf, biomas, fito, alvo: [...alvo], total15: g15.total, total50: g50.total, erroGbif: g15.erro || g50.erro, candidatos: cand.length, nUF: db.esp.length };
}
// ---------- função de cada espécie na restauração (escolher por função, não só por grupo) ----------
// Recobrimento: grupo pioneira. Leguminosa: Fabaceae (pode fixar nitrogênio; nem toda nodula, conferir).
// Atrai fauna: famílias de fruto carnoso ou arilado (estimativa pela família; conferir por espécie).
const FAM_ZOO = new Set(['Myrtaceae', 'Lauraceae', 'Sapotaceae', 'Annonaceae', 'Moraceae', 'Urticaceae', 'Arecaceae', 'Chrysobalanaceae', 'Burseraceae', 'Myristicaceae', 'Salicaceae', 'Anacardiaceae', 'Erythroxylaceae', 'Boraginaceae']);
function funcaoEsp(e) {
  const g = e.grupo || (e.g && GRUPO[e.g]) || '';
  return [/pioneira/i.test(g) && 'recobrimento rápido', e.fam === 'Fabaceae' && 'leguminosa (pode fixar N)', FAM_ZOO.has(e.fam) && 'atrai fauna (fruto)'].filter(Boolean).join(' · ') || '—';
}
const FORMA_TXT = f => [f.includes('A') && 'árvore', f.includes('B') && 'arbusto', f.includes('P') && 'palmeira'].filter(Boolean).join(', ');
