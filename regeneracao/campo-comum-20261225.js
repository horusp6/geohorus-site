// campo-comum.js · o que a página de campo (campo.html) e a plataforma (index.html) dividem:
// os tipos de ficha, a conferência do que vem de arquivo, as contas da vistoria, o banco local e o zip.
// Nada aqui fala com servidor. Fontes de cada medida: ver FONTES no fim.
'use strict';
const Campo = (() => {
  const TIPO_R = 'regenera-roteiro', TIPO_C = 'regenera-coleta', VERSAO = 1;
  const LIM = { pontos: 300, passos: 5000, trilha: 3000, fotos: 200, especies: 120, vertices: 20000, zip: 250e6, foto: 12e6 };
  const CLASSES = { 1: 'água ou área úmida', 2: 'construído', 3: 'solo exposto', 4: 'lavoura ou cana', 5: 'pasto ou capim', 6: 'regeneração inicial', 7: 'regeneração intermediária', 8: 'mata' };
  const SN = [['s', 'sim'], ['n', 'não']];

  // ---------- fichas: k = tipo do campo (op escolha, num número, pct porcentagem, txt texto, esp lista de espécies, dres nota do solo, lab amostra) ----------
  const REAL = { id: 'real', k: 'op', t: 'O que você vê aqui, de verdade?', r: 'Cobertura observada', ops: Object.entries(CLASSES), aj: 'O satélite pode ter errado. Sua resposta mostra onde o diagnóstico precisa mudar e mede o acerto dele.' };
  const ESPECIES = { id: 'especies', k: 'esp', t: 'Espécies nativas que você reconhece', r: 'Espécies nativas reconhecidas', aj: 'Uma por vez. Não sabe o nome? Tire foto da folha, do tronco e do fruto e escreva “sp. 1”.' };
  const NOTA = { id: 'nota', k: 'txt', t: 'Anotação', aj: 'Dá para ditar: toque no microfone do teclado.' };
  const FICHAS = {
    parcela: { n: 'Parcela de vegetação', s: 'Parcela', cor: '#4F6B00', campos: [REAL,
      { id: 'copa', k: 'pct', t: 'Sombra das copas sobre a parcela', modo: 'aninhada' },
      { id: 'r3', k: 'num', t: 'R3 (5 × 5 m): nativas lenhosas com 1 m ou mais', r: 'Nativas lenhosas com 1 m ou mais em R3 (5 × 5 m)', aj: 'Tronco com menos de 5 cm de diâmetro. Conte todas dentro do quadrado.', max: 2000, modo: 'aninhada' },
      { id: 'r2', k: 'num', t: 'R2 (2 × 2 m): mudinhas nativas de 30 cm a 1 m', r: 'Plântulas nativas de 30 cm a 1 m em R2 (2 × 2 m)', max: 2000, modo: 'aninhada' },
      { id: 'inv', k: 'pct', t: 'R1 (1 × 1 m): chão coberto por capim ou outra invasora', r: 'Capim ou outra invasora em R1 (1 × 1 m)', modo: 'aninhada' },
      { id: 'exp', k: 'pct', t: 'R1 (1 × 1 m): solo exposto', r: 'Solo exposto em R1 (1 × 1 m)', modo: 'aninhada' },
      { id: 'cob', k: 'num', t: 'Linha de 25 m: metros debaixo de copa nativa', r: 'Copa nativa na linha de 25 m', aj: 'Estique a trena no meio da parcela e some só os trechos com copa de nativa por cima.', max: 25, passo: .5, un: 'm', modo: 'cbrn' },
      { id: 'reg', k: 'num', t: 'Regenerantes nativos na faixa (altura de 50 cm ou mais, CAP menor que 15 cm)', aj: 'Dois metros para cada lado da linha.', max: 5000, modo: 'cbrn' },
      ESPECIES, NOTA] },
    solo: { n: 'Ponto de solo', s: 'Solo', cor: '#8A4B14', campos: [
      { id: 'tex', k: 'op', t: 'Textura', ops: [['arenosa', 'arenosa'], ['media', 'média'], ['argilosa', 'argilosa']], aj: 'Molhe um punhado e amasse. Não vira rolinho firme de 15 cm: arenosa. Vira rolinho, mas quebra ao fechar em anel: média. Fecha o anel: argilosa.' },
      { id: 'prof', k: 'op', t: 'Profundidade', ops: [['profundo', 'profundo'], ['cascalho', 'raso sobre cascalho'], ['rocha', 'raso sobre rocha']] },
      { id: 'dren', k: 'op', t: 'Drenagem', ops: [['bem', 'bem drenado'], ['mod', 'moderada'], ['temp', 'alaga na época das chuvas'], ['perm', 'alagado o ano todo']] },
      { id: 'umid', k: 'op', t: 'Umidade agora', r: 'Umidade na visita', ops: [['seco', 'seco e duro'], ['friavel', 'úmido, esfarela'], ['molhado', 'molhado, gruda']], aj: 'A nota de estrutura abaixo só vale com o solo úmido, que esfarela na mão.' },
      { id: 'dres', k: 'dres', t: 'Estrutura do solo até 25 cm (método DRES, da Embrapa)', aj: 'Abra uma minitrincheira, tire um bloco com a pá reta e desmanche com a mão na bandeja. Se o bloco tiver camadas diferentes, avalie cada uma.' },
      { id: 'lab', k: 'lab', t: 'Amostra para o laboratório', aj: 'Ande em zigue-zague na parte parecida da área e junte de 10 a 20 porções no balde. Misture e ensaque uns 500 g. Fuja de formigueiro, trilha de gado, queimada e adubo.' },
      NOTA] },
    agua: { n: 'Água: nascente ou riacho', s: 'Água', cor: '#1558B0', campos: [
      { id: 'oque', k: 'op', t: 'O que existe aqui', r: 'O que existe no ponto', ops: [['curso', 'riacho ou rio'], ['nascente', 'nascente ou olho-d’água'], ['brejo', 'brejo, água espalhada'], ['nada', 'nada: não há água nem canal']] },
      { id: 'hoje', k: 'op', t: 'Hoje a água está', r: 'Água no dia da visita', ops: [['corre', 'correndo'], ['parada', 'parada'], ['seco', 'seca']], se: ['oque', ['curso', 'nascente', 'brejo']] },
      { id: 'perm', k: 'op', t: 'Durante o ano (pergunte a quem mora perto)', r: 'Durante o ano', ops: [['ano', 'corre o ano todo'], ['parte', 'seca parte do ano'], ['chuva', 'só corre quando chove'], ['ns', 'ninguém soube dizer']], se: ['oque', ['curso', 'nascente', 'brejo']] },
      { id: 'larg', k: 'num', t: 'Largura do leito regular, de margem a margem', un: 'm', max: 3000, passo: .5, se: ['oque', ['curso']] },
      { id: 'volta', k: 'op', t: 'Em volta tem', r: 'Entorno', ops: [['mata', 'mata'], ['ralo', 'árvores ralas'], ['capim', 'capim ou lavoura'], ['solo', 'solo exposto']], se: ['oque', ['curso', 'nascente', 'brejo']] },
      { id: 'gado', k: 'op', t: 'Gado entra na água?', r: 'Gado entra na água', ops: SN, se: ['oque', ['curso', 'nascente', 'brejo']] }, NOTA] },
    erosao: { n: 'Erosão', s: 'Erosão', cor: '#B3261E', campos: [
      { id: 'tipo', k: 'op', t: 'Tipo', ops: [['nada', 'não há erosão'], ['laminar', 'laminar: solo lavado, sem canal'], ['sulco', 'sulcos: riscos rasos'], ['ravina', 'ravina: canal profundo'], ['vocoroca', 'voçoroca: canal muito profundo']] },
      { id: 'comp', k: 'num', t: 'Comprimento', un: 'm', max: 5000, se: ['tipo', ['sulco', 'ravina', 'vocoroca']] },
      { id: 'larg', k: 'num', t: 'Largura maior', un: 'm', max: 500, passo: .5, se: ['tipo', ['sulco', 'ravina', 'vocoroca']] },
      { id: 'profm', k: 'num', t: 'Profundidade maior', un: 'm', max: 100, passo: .5, se: ['tipo', ['sulco', 'ravina', 'vocoroca']] },
      { id: 'ativa', k: 'op', t: 'Está aumentando? (parede nua, terra solta no fundo)', r: 'Erosão ativa', ops: SN, se: ['tipo', ['laminar', 'sulco', 'ravina', 'vocoroca']] },
      { id: 'causa', k: 'op', t: 'De onde vem a água', r: 'Origem da água', ops: [['estrada', 'estrada ou carreador'], ['acima', 'enxurrada de morro acima'], ['gado', 'trilha de gado'], ['nu', 'da própria área, sem cobertura'], ['ns', 'não deu para ver']], se: ['tipo', ['laminar', 'sulco', 'ravina', 'vocoroca']] }, NOTA] },
    mata: { n: 'Mata de referência', s: 'Mata', cor: '#1B5E20', campos: [
      { id: 'form', k: 'op', t: 'Formação', ops: [['floresta', 'floresta'], ['savana', 'savana (árvores espaçadas)'], ['campo', 'campo']] },
      { id: 'alt', k: 'num', t: 'Altura das árvores que formam o teto', r: 'Altura do dossel', un: 'm', max: 60 },
      { id: 'estado', k: 'op', t: 'Estado', ops: [['boa', 'bem conservada'], ['alterada', 'alterada'], ['muito', 'muito alterada']] }, ESPECIES, NOTA] },
    conferir: { n: 'Conferir o satélite', s: 'Conferir', cor: '#6A3D9A', campos: [REAL, NOTA] },
    foto: { n: 'Ponto de foto', s: 'Foto', cor: '#374151', campos: [{ id: 'quatro', k: 'quatro', t: 'Quatro fotos do mesmo lugar', aj: 'Repita estas quatro direções em toda visita: é a comparação que mostra a área mudando.' }, NOTA] },
    achado: { n: 'Achado', s: 'Achado', cor: '#7A5200', campos: [
      { id: 'tipo', k: 'op', t: 'O que é', r: 'Achado', ops: [['formiga', 'formigueiro de cortadeira'], ['gado', 'gado ou pisoteio'], ['cerca', 'cerca quebrada ou ausente'], ['fogo', 'sinal de fogo'], ['invasora', 'mancha de invasora'], ['matriz', 'árvore para colher semente'], ['fauna', 'bicho ou rastro'], ['lixo', 'lixo ou entulho'], ['acesso', 'acesso ou estrada'], ['outro', 'outra coisa']] },
      { id: 'especie', k: 'txt', t: 'Espécie, se souber', r: 'Espécie', se: ['tipo', ['invasora', 'matriz', 'fauna']], curto: true }, NOTA] },
  };
  const PASSOS = { n: 'planta nativa', i: 'capim ou invasora', p: 'palha ou folha seca', e: 'solo exposto' };
  const DRES_AG = [['m70', 'mais de 70%'], ['50', 'de 50 a 70%'], ['men', 'menos de 50%']];

  // ---------- conferência: só passa campo conhecido, no formato certo ----------
  const obj = v => v && typeof v === 'object' && !Array.isArray(v) ? v : {}, arr = v => Array.isArray(v) ? v : [];
  const txt = (v, n) => typeof v === 'string' || typeof v === 'number' ? String(v).replace(/[\u0000-\u0009\u000b-\u001f\u007f]/g, ' ').slice(0, n).trim() : '';
  const num = (v, a, b) => { const x = typeof v === 'number' ? v : typeof v === 'string' && v.trim() !== '' ? +v : NaN; return Number.isFinite(x) && x >= a && x <= b ? x : null; };
  const data = v => { const d = new Date(v); return typeof v === 'string' && !isNaN(d) ? d.toISOString() : null; };
  const idOk = (v, re = /^[\w-]{1,60}$/) => typeof v === 'string' && re.test(v) ? v : null;
  const pos = p => { const la = num(p.lat, -85, 85), lo = num(p.lng, -180, 180); return la === null || lo === null ? null : { lat: la, lng: lo }; };
  function polis(v) {
    if (!Array.isArray(v) || !v.length || v.length > 200) throw new Error('sem o contorno da área'); let n = 0;
    return v.map(p => { if (!Array.isArray(p) || !p.length) throw new Error('contorno vazio'); return p.map(a => { if (!Array.isArray(a) || a.length < 4) throw new Error('contorno com menos de 3 cantos'); if ((n += a.length) > LIM.vertices) throw new Error('contorno com cantos demais');
      return a.map(c => { const x = num(arr(c)[0], -180, 180), y = num(arr(c)[1], -85, 85); if (x === null || y === null) throw new Error('coordenada inválida'); return [x, y]; }); }); });
  }
  const chave = s => txt(s, 90).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, ' ');
  function valor(c, v) {   // um campo da ficha
    if (v == null || v === '') return undefined;
    if (c.k === 'op') return c.ops.some(([o]) => o === String(v)) ? String(v) : undefined;
    if (c.k === 'num') return num(v, 0, c.max || 1e5) ?? undefined;
    if (c.k === 'pct') return num(v, 0, 100) ?? undefined;
    if (c.k === 'txt') return txt(v, c.curto ? 90 : 1500) || undefined;
    if (c.k === 'esp') { const vistos = new Set(), L = arr(v).slice(0, LIM.especies).map(e => ({ nome: txt(obj(e).nome, 90), ci: txt(obj(e).ci, 90), n: Math.round(num(obj(e).n, 1, 9999) || 1) })).filter(e => { const k = chave(e.ci || e.nome); return k && !vistos.has(k) && vistos.add(k); }); return L.length ? L : undefined; }
    if (c.k === 'dres') { const L = arr(v).slice(0, 3).map(obj).map(e => ({ cm: num(e.cm, 1, 25), deg: e.deg === 's' || e.deg === 'n' ? e.deg : '', ag: DRES_AG.some(([o]) => o === e.ag) ? e.ag : '' })); return L.length ? L : undefined; }
    if (c.k === 'lab') { const o = {}; for (const k of ['a', 'b']) { const n = num(obj(v)[k], 0, 60); if (n) o[k] = Math.round(n); } return Object.keys(o).length ? o : undefined; }
    return undefined;
  }
  function fichaLimpa(tipo, d) { const o = {}; d = obj(d); for (const c of FICHAS[tipo].campos) { const v = valor(c, d[c.id]); if (v !== undefined) o[c.id] = v; } return o; }
  const visivel = (c, d, modo) => (!c.modo || c.modo === modo) && (!c.se || c.se[1].includes(d[c.se[0]]));
  function ponto(p) {
    p = obj(p); if (!Object.hasOwn(FICHAS, p.tipo)) return null; const id = idOk(p.id, /^[A-Z]{1,3}\d{1,4}$/), l = pos(p); if (!id || !l) return null;
    const o = { id, tipo: p.tipo, ...l, titulo: txt(p.titulo, 120), porque: txt(p.porque, 300), livre: p.livre === true };
    const cl = num(p.classe, 1, 8); if (cl) o.classe = Math.round(cl);
    const m = pos(obj(p.medido)); if (m) o.medido = { ...m, prec: num(p.medido.prec, 0, 1e5) };
    const h = data(p.hora); if (h) o.hora = h; o.feito = p.feito === true; o.d = fichaLimpa(p.tipo, p.d); return o;
  }
  const unicos = L => { const s = new Set(); return L.filter(p => p && !s.has(p.id) && s.add(p.id)); };
  function base(x, tipo) {
    x = obj(x); if (x.tipo !== tipo) throw new Error(tipo === TIPO_R ? 'este arquivo não é um roteiro de campo do Regenera' : 'este arquivo não é uma coleta de campo do Regenera');
    if (!(x.versao >= 1 && x.versao <= VERSAO)) throw new Error('o arquivo foi feito numa versão mais nova; atualize a página');
    const id = idOk(x.id), areaId = idOk(x.areaId); if (!id) throw new Error('arquivo sem identificação');
    return { tipo, versao: VERSAO, id, areaId, uf: idOk(x.uf, /^[A-Z]{2}$/) || '', nome: txt(x.nome, 80) || 'Área sem nome', areaHa: num(x.areaHa, 0, 1e7) || 0, criado: data(x.criado) || new Date().toISOString(), modo: x.modo === 'cbrn' ? 'cbrn' : 'aninhada', parcela: { w: num(obj(x.parcela).w, 2, 50) || 10, l: num(obj(x.parcela).l, 2, 200) || 50 }, pontos: unicos(arr(x.pontos).slice(0, LIM.pontos).map(ponto)) };
  }
  function limparRoteiro(x) {
    const o = base(x, TIPO_R); o.polis = polis(x.polis);
    // fundo do mapa: grade de até 160 × 160 quadros, uma letra por quadro ('.' = nada); a legenda diz a cor de cada letra
    const f = obj(x.fundo), b = arr(f.lim).map(v => num(v, -180, 180)), w = num(f.w, 1, 160), h = num(f.h, 1, 160);
    if (w && h && b.length === 4 && !b.includes(null) && typeof f.px === 'string' && f.px.length === w * h && /^[.a-z0-9]+$/.test(f.px)) o.fundo = { w, h, lim: b, px: f.px, leg: arr(f.leg).slice(0, 14).map(l => [/^[a-z0-9]$/.test(arr(l)[0]) ? l[0] : '', /^#[0-9a-f]{6}$/i.test(arr(l)[1]) ? l[1] : '#888888', txt(arr(l)[2], 60)]).filter(l => l[0]) };
    o.especies = arr(x.especies).slice(0, 6000).map(e => [txt(arr(e)[0], 90), txt(arr(e)[1], 90)]).filter(e => e[1]);
    o.perguntas = arr(x.perguntas).slice(0, 40).map(q => [idOk(arr(q)[0], /^p_\w{1,20}$/), txt(arr(q)[1], 160), arr(arr(q)[2]).slice(0, 12).map(z => [txt(arr(z)[0], 20), txt(arr(z)[1], 80)]).filter(z => z[0])]).filter(q => q[0] && q[1] && q[2].length);
    return o;
  }
  function limparColeta(x, curta = false) {   // curta = sem contorno nem trajeto (é o que fica guardado junto com a área)
    const o = base(x, TIPO_C); if (!curta) o.polis = polis(x.polis);
    o.inicio = data(x.inicio) || o.criado; o.fim = data(x.fim); o.quem = txt(x.quem, 80);
    o.perguntas = {}; for (const [k, v] of Object.entries(obj(x.perguntas))) if (/^p_\w{1,20}$/.test(k) && txt(v, 20)) o.perguntas[k] = txt(v, 20);
    if (curta) o.aplicada = data(x.aplicada);   // quando entrou no projeto
    o.origem = idOk(x.origem, /^[\w-]{1,20}$/) || 'unico';   // qual aparelho coletou: dois celulares podem usar o mesmo roteiro
    const cont = f => Object.fromEntries(Object.keys(PASSOS).map(k => [k, f(k)]));
    if (curta && x.passosPor) o.passosPor = Object.fromEntries(Object.entries(obj(x.passosPor)).filter(([k]) => idOk(k, /^[\w-]{1,20}$/)).slice(0, 10).map(([k, v]) => [k, cont(t => num(obj(v)[t], 0, LIM.passos) || 0)]));
    else { const P = arr(x.passos).slice(0, LIM.passos).map(p => obj(p)).filter(p => Object.hasOwn(PASSOS, p.t)).map(p => ({ t: p.t, ...(pos(p) || {}) })); if (curta) o.passosPor = { [o.origem]: cont(t => P.filter(p => p.t === t).length) }; else o.passos = P; }
    if (!curta) { o.trilha = arr(x.trilha).slice(0, LIM.trilha).map(p => pos({ lat: arr(p)[0], lng: arr(p)[1] })).filter(Boolean).map(p => [p.lat, p.lng]);
      const nomes = new Set(); o.fotos = arr(x.fotos).slice(0, LIM.fotos).map(obj).map(f => ({ id: idOk(f.id), ponto: idOk(f.ponto, /^[A-Z]{1,3}\d{1,4}$/) || '', leg: txt(f.leg, 120), data: data(f.data), ...(pos(f) || {}), prec: num(f.prec, 0, 1e5), az: num(f.az, 0, 360), azFonte: txt(f.azFonte, 80), arq: typeof f.arq === 'string' && /^fotos\/[\w.-]{1,120}\.jpg$/.test(f.arq) ? f.arq : '' })).filter(f => f.id && !nomes.has(f.id) && nomes.add(f.id)); }
    return o;
  }
  // junta uma coleta que chega (b) com a que já estava guardada (a), as duas na versão curta e do mesmo roteiro. Vale a ficha mais nova.
  // Registro livre com o mesmo código e outro lugar veio de outro celular: ganha código novo. Devolve { coleta, trocas: código antigo → novo }
  function juntar(a, b) {
    const pts = new Map(a.pontos.map(p => [p.id, p])), trocas = {}, cheio = p => p.feito || Object.keys(p.d).length;
    for (const p of b.pontos) {
      const q = pts.get(p.id), outro = q && p.livre && q.livre && (q.lat !== p.lat || q.lng !== p.lng || q.tipo !== p.tipo);
      if (outro) { const igual = [...pts.values()].find(x => x.livre && x.tipo === p.tipo && x.lat === p.lat && x.lng === p.lng); let n = 1; while (!igual && (pts.has('A' + n) || b.pontos.some(x => x.id === 'A' + n))) n++; const id = igual ? igual.id : 'A' + n; trocas[p.id] = id; pts.set(id, { ...p, id }); }
      else if (!q || (cheio(p) && (!cheio(q) || String(p.hora || '') >= String(q.hora || '')))) pts.set(p.id, p);
    }
    return { trocas, coleta: { ...a, ...b, inicio: a.inicio < b.inicio ? a.inicio : b.inicio, quem: [...new Set([a.quem, b.quem].flatMap(q => (q || '').split('; ')).filter(Boolean))].join('; ').slice(0, 80), perguntas: { ...a.perguntas, ...b.perguntas }, passosPor: { ...a.passosPor, ...b.passosPor }, pontos: [...pts.values()] } };
  }

  // ---------- contas ----------
  const media = a => a.length ? a.reduce((s, v) => s + v, 0) / a.length : null, val = Number.isFinite;
  // DRES, Embrapa Soja, Documentos 390 (2017): nota da camada pela presença de feições de degradação e pela % de agregados
  function dresCamada(c) { if (!c || !c.deg || !c.ag) return null; return c.deg === 'n' ? { m70: 6, 50: 5, men: 4 }[c.ag] : { men: 3, 50: 2, m70: 1 }[c.ag]; }
  function dresAmostra(L) { const v = arr(L).map(c => [c.cm, dresCamada(c)]).filter(([cm, q]) => q && cm > 0); if (!v.length || v.length < arr(L).length) return null; const t = v.reduce((s, [cm]) => s + cm, 0); return v.reduce((s, [cm, q]) => s + cm * q, 0) / t; }
  const dresNome = q => q == null ? '' : q >= 5 ? 'muito boa' : q >= 4 ? 'boa' : q >= 3 ? 'regular' : q >= 2 ? 'ruim' : 'muito ruim';
  // Lei 12.651/2012, art. 4º, I (cursos d'água perenes e intermitentes, excluídos os efêmeros) e IV (nascentes). Regra geral, sem o art. 61-A
  function faixaAPP(d) {
    if (!d || !d.oque) return null; if (d.oque === 'nada') return { m: 0, t: 'Sem água nem canal: a APP modelada aqui não se confirma.' };
    if (d.perm === 'chuva') return { m: 0, t: 'Só corre quando chove (efêmero): não gera faixa de APP pelo art. 4º. Registre bem com fotos.' };
    if (d.oque === 'nascente') return { m: 50, t: 'Raio de 50 m em volta da nascente (art. 4º, IV).' };
    if (d.oque === 'curso' && val(d.larg)) { const m = d.larg < 10 ? 30 : d.larg <= 50 ? 50 : d.larg <= 200 ? 100 : d.larg <= 600 ? 200 : 500; return { m, t: `Faixa de ${m} m em cada margem, contada da borda do leito regular (art. 4º, I).` }; }
    return { m: null, t: d.oque === 'brejo' ? 'Área úmida: procure o olho-d’água e confira o enquadramento com o órgão.' : 'Meça a largura do leito para saber a faixa.' };
  }
  const PIOR = ['nada', 'laminar', 'sulco', 'ravina', 'vocoroca'];
  function resumo(c) {
    const feitos = c.pontos.filter(p => p.feito || Object.keys(p.d).length), de = t => feitos.filter(p => p.tipo === t), par = de('parcela'), r = { feitos: feitos.length, total: c.pontos.length, nPar: 0 };
    const reg = c.modo === 'cbrn' ? par.filter(p => val(p.d.reg)).map(p => p.d.reg * 100) : par.filter(p => val(p.d.r3) || val(p.d.r2)).map(p => ((p.d.r3 || 0) / 25 + (p.d.r2 || 0) / 4) * 1e4);
    r.nPar = reg.length; r.reg = reg.length ? Math.round(media(reg)) : null;
    const inv = par.map(p => p.d.inv).filter(val), nomes = new Set(par.flatMap(p => arr(p.d.especies).map(e => chave(e.ci || e.nome))));
    r.inv = inv.length ? Math.round(media(inv)) : null; r.esp = nomes.size || null;
    const N = Object.fromEntries(Object.keys(PASSOS).map(k => [k, c.passosPor ? Object.values(c.passosPor).reduce((s, v) => s + v[k], 0) : arr(c.passos).filter(p => p.t === k).length])), t = Object.values(N).reduce((s, v) => s + v, 0);
    r.passos = t; r.pc = t ? Object.fromEntries(Object.entries(N).map(([k, v]) => [k, Math.round(v / t * 100)])) : null;
    if (c.modo === 'cbrn') { const cb = par.map(p => p.d.cob).filter(val); r.cob = cb.length ? Math.round(media(cb) / 25 * 100) : null; } else r.cob = t >= 30 ? r.pc.n : null;
    if (r.inv === null && t >= 30) { r.inv = r.pc.i; r.invFonte = 'caminhada'; }
    const S = de('solo'), modo = v => { const m = {}; v.filter(Boolean).forEach(x => m[x] = (m[x] || 0) + 1); return (Object.entries(m).sort((a, b) => b[1] - a[1])[0] || [])[0] || null; };
    const D = S.map(p => dresAmostra(p.d.dres)).filter(val); r.solo = S.length ? { n: S.length, tex: modo(S.map(p => p.d.tex)), prof: modo(S.map(p => p.d.prof)), dren: modo(S.map(p => p.d.dren)), dres: D.length ? media(D) : null, nDres: D.length, foraDoPonto: S.filter(p => p.d.dres && p.d.umid && p.d.umid !== 'friavel').length, lab: S.filter(p => p.d.lab).length } : null;
    const E = de('erosao').map(p => p.d.tipo).filter(Boolean); r.erosao = E.length ? E.sort((a, b) => PIOR.indexOf(b) - PIOR.indexOf(a))[0] : null;
    r.achados = {}; de('achado').forEach(p => { if (p.d.tipo) r.achados[p.d.tipo] = (r.achados[p.d.tipo] || 0) + 1; });
    const conf = feitos.filter(p => p.d.real && p.classe); r.sat = conf.length ? { n: conf.length, ok: conf.filter(p => +p.d.real === p.classe).length } : null;
    // respostas do PRAD que saem das medidas (mesmos cortes do roteiro da Embrapa, Documentos 373)
    const a = {}; if (r.reg !== null) a.p_reg = r.reg >= 2000 ? 'A' : r.reg >= 1000 ? 'M' : 'B'; if (r.inv !== null) a.p_inv = r.inv <= 40 ? 'A' : r.inv <= 70 ? 'M' : 'B';
    if (r.solo && r.solo.tex) a.p_textura = { arenosa: 'arenoso', media: 'medio', argilosa: 'argiloso' }[r.solo.tex];
    if (r.erosao) { const e = { nada: '0', sulco: 'sulco', ravina: 'ravina', vocoroca: 'vocoroca' }[r.erosao]; if (e) a.p_erosao = e; }
    r.respostas = { ...c.perguntas, ...a };
    r.ameacas = { amea_gado: !!r.achados.gado || de('agua').some(p => p.d.gado === 's'), amea_fogo: !!r.achados.fogo, amea_formiga: !!r.achados.formiga, amea_capim: !!r.achados.invasora || (r.inv !== null && r.inv > 40), amea_erosao: !!(r.erosao && r.erosao !== 'nada') };
    return r;
  }
  const rotulo = (tipo, campo, v) => { const c = FICHAS[tipo].campos.find(x => x.id === campo), o = c && c.ops && c.ops.find(([k]) => k === String(v)); return o ? o[1] : String(v ?? ''); };
  function linhas(p, modo) {   // ficha preenchida → [[pergunta, resposta]]
    const out = [];
    for (const c of FICHAS[p.tipo].campos) { const v = p.d[c.id]; if (v === undefined || !visivel(c, p.d, modo)) continue;
      if (c.k === 'op') out.push([c.r || c.t, rotulo(p.tipo, c.id, v)]); else if (c.k === 'num') out.push([c.r || c.t, String(v).replace('.', ',') + (c.un ? ' ' + c.un : '')]); else if (c.k === 'pct') out.push([c.r || c.t, v + '%']); else if (c.k === 'txt') out.push([c.r || c.t, v]);
      else if (c.k === 'esp') out.push([c.r || c.t, v.map(e => (e.nome || '') + (e.ci ? (e.nome ? ' (' + e.ci + ')' : e.ci) : '') + (e.n > 1 ? ' × ' + e.n : '')).join('; ')]);
      else if (c.k === 'dres') { const q = dresAmostra(v); if (q !== null) out.push(['Estrutura do solo (DRES)', q.toFixed(1).replace('.', ',') + ' de 6, ' + dresNome(q)]); }
      else if (c.k === 'lab') out.push([c.r || c.t, [v.a ? `0–20 cm (${v.a} porções)` : '', v.b ? `20–40 cm (${v.b} porções)` : ''].filter(Boolean).join(' e ')]); }
    if (p.tipo === 'agua') { const f = faixaAPP(p.d); if (f) out.push(['APP (regra geral)', f.t]); }
    return out;
  }
  // distância (m) e rumo (graus) entre dois pontos próximos
  function ate(a, b) { const k = Math.PI / 180, x = (b.lng - a.lng) * k * Math.cos((a.lat + b.lat) / 2 * k) * 6371008.8, y = (b.lat - a.lat) * k * 6371008.8; return { m: Math.hypot(x, y), az: (Math.atan2(x, y) / k + 360) % 360 }; }
  const rumo = h => ['N', 'NE', 'L', 'SE', 'S', 'SO', 'O', 'NO'][Math.round(h / 45) % 8];

  // ---------- banco local (IndexedDB): roteiros, coletas e fotos ----------
  const DB = 'geohorus-campo'; let aberto = null;
  function banco() { return aberto = aberto || new Promise((ok, no) => { const q = indexedDB.open(DB, 1); q.onupgradeneeded = () => { for (const s of ['roteiros', 'coletas']) q.result.createObjectStore(s, { keyPath: 'id' }); q.result.createObjectStore('fotos', { keyPath: 'id' }).createIndex('ida', 'ida'); }; q.onsuccess = () => { q.result.onversionchange = () => { q.result.close(); aberto = null; }; ok(q.result); }; q.onerror = () => { aberto = null; no(q.error); }; }); }
  const op = async (st, modo, f) => { const d = await banco(); return new Promise((ok, no) => { const t = d.transaction(st, modo), q = f(t.objectStore(st)); t.oncomplete = () => ok(q && q.result); t.onerror = t.onabort = () => no(t.error || new Error('não consegui gravar')); }); };
  const por = (st, v) => op(st, 'readwrite', s => s.put(v)), ler = (st, id) => op(st, 'readonly', s => s.get(id)), todos = st => op(st, 'readonly', s => s.getAll()), apagar = (st, id) => op(st, 'readwrite', s => s.delete(id));
  const fotosDe = ida => op('fotos', 'readonly', s => s.index('ida').getAll(ida));

  // ---------- zip sem compressão (foto JPEG já vem comprimida) ----------
  const T = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
  const crc = b => { let c = 0xFFFFFFFF; for (let i = 0; i < b.length; i++) c = T[(c ^ b[i]) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; };
  function zip(arqs) {   // [[nome, Uint8Array]]
    const e = new TextEncoder(), A = [], C = []; let p = 0;
    for (const [nome, b] of arqs) { const n = e.encode(nome), k = crc(b), h = new DataView(new ArrayBuffer(30)), c = new DataView(new ArrayBuffer(46));
      h.setUint32(0, 0x04034b50, true); h.setUint16(4, 20, true); h.setUint16(6, 0x0800, true); h.setUint16(12, 0x21, true); h.setUint32(14, k, true); h.setUint32(18, b.length, true); h.setUint32(22, b.length, true); h.setUint16(26, n.length, true);
      c.setUint32(0, 0x02014b50, true); c.setUint16(4, 20, true); c.setUint16(6, 20, true); c.setUint16(8, 0x0800, true); c.setUint16(14, 0x21, true); c.setUint32(16, k, true); c.setUint32(20, b.length, true); c.setUint32(24, b.length, true); c.setUint16(28, n.length, true); c.setUint32(42, p, true);
      A.push(new Uint8Array(h.buffer), n, b); C.push(new Uint8Array(c.buffer), n); p += 30 + n.length + b.length; }
    const f = new DataView(new ArrayBuffer(22)); f.setUint32(0, 0x06054b50, true); f.setUint16(8, arqs.length, true); f.setUint16(10, arqs.length, true); f.setUint32(12, C.reduce((s, x) => s + x.length, 0), true); f.setUint32(16, p, true);
    return new Blob([...A, ...C, new Uint8Array(f.buffer)], { type: 'application/zip' });
  }
  function unzip(buf) {   // só o que zip() grava: sem compressão. Devolve Map nome → bytes
    const v = new DataView(buf), u = new Uint8Array(buf), M = new Map(); let p = 0;
    while (p + 30 <= u.length && v.getUint32(p, true) === 0x04034b50) { const met = v.getUint16(p + 8, true), t = v.getUint32(p + 18, true), nl = v.getUint16(p + 26, true), i = p + 30 + nl + v.getUint16(p + 28, true); if (met !== 0) throw new Error('o arquivo foi recompactado por outro programa; use o original que saiu do celular'); if (i + t > u.length) throw new Error('o arquivo chegou incompleto; mande de novo'); M.set(new TextDecoder().decode(u.subarray(p + 30, p + 30 + nl)), u.subarray(i, i + t)); p = i + t; }
    if (!M.size) throw new Error('este arquivo não é uma coleta de campo do Regenera'); return M;
  }

  // ---------- roteiro dentro do link (vai depois do #, não passa por servidor): JSON compactado em base64 ----------
  const passar = async (dados, fluxo, max) => { const r = new Blob([dados]).stream().pipeThrough(fluxo).getReader(), L = []; let n = 0; for (;;) { const { done, value } = await r.read(); if (done) break; if ((n += value.length) > max) { r.cancel(); throw new Error('o link é grande demais'); } L.push(value); } return new Uint8Array(await new Blob(L).arrayBuffer()); };
  async function paraLink(R) { const u = await passar(new TextEncoder().encode(JSON.stringify({ ...R, especies: [] })), new CompressionStream('deflate-raw'), 1e6); let s = ''; for (const b of u) s += String.fromCharCode(b); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); }
  async function doLink(t) {
    if (!/^[\w-]{20,200000}$/.test(t)) throw new Error('o link chegou cortado; copie de novo'); let j;
    try { const s = atob(t.replace(/-/g, '+').replace(/_/g, '/')), u = Uint8Array.from(s, c => c.charCodeAt(0)); j = JSON.parse(new TextDecoder().decode(await passar(u, new DecompressionStream('deflate-raw'), 3e6))); } catch (e) { throw new Error('o link chegou cortado; copie de novo'); }
    return limparRoteiro(j);
  }

  const FONTES = 'Skorupa et al., Embrapa Documentos 373 (2021): textura, profundidade, drenagem, regenerantes, invasoras, caminhada da ponta da bota. Ralisch et al., Embrapa Soja Documentos 390 (2017): DRES. FAO, método do anel: textura ao tato. Embrapa Rondônia: coleta de solo, 10 a 20 amostras simples. IBGE, Manual técnico de pedologia: tipos de erosão. Lei 12.651/2012, art. 4º: faixas de APP.';
  return { TIPO_R, TIPO_C, VERSAO, LIM, CLASSES, FICHAS, PASSOS, DRES_AG, FONTES, limparRoteiro, limparColeta, juntar, paraLink, doLink, fichaLimpa, visivel, resumo, dresCamada, dresAmostra, dresNome, faixaAPP, rotulo, linhas, ate, rumo, chave, por, ler, todos, apagar, fotosDe, zip, unzip };
})();
if (typeof module !== 'undefined') module.exports = Campo;
