// minhas.js · "Minhas áreas": guarda no próprio navegador (localStorage) as áreas que a pessoa desenha ou abre,
// com o nome, o estágio, as respostas de campo, as parcelas, os parâmetros do projeto e o formulário do PRAD.
// Nada vai para servidor. Cópia em arquivo JSON para levar a outro aparelho. Exemplos prontos não entram.
// Também é daqui que cada área recebe só as SUAS respostas: ao trocar de área, as da anterior saem da tela.
'use strict';

const MA_CHAVE = 'geohorus-areas', MA_TIPO = 'regenera-minhas-areas', MA_VERSAO = 1;
const MA_LIM = { areas: 200, vertices: 20000, arquivo: 8e6, soltas: 3, nome: 80 };
const MA_CAMPO = ['c-reg', 'c-esp', 'c-inv', 'c-solo', 'c-cob', 'c-idade', 'c-veg'];   // respostas de campo do Diagnóstico
const MA_Q = { obj: 'q-obj', gado: 'q-gado', fogo: 'q-fogo', capim: 'q-capim', maq: 'q-maq', rec: 'q-rec' };
const MA_TECNICO = ['rt1', 'rt1_form', 'rt1_reg', 'rt1_ctf', 'rt2', 'rt2_form', 'rt2_reg'];   // só isto passa de um PRAD para o próximo
const PRAD_AREA = { f: null, a: {} };   // formulário e perguntas do PRAD da área aberta
let maAvisoErro = '', maFoco = null;

const maId = () => 'a' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const maQuando = iso => { const d = new Date(iso); return isNaN(d) ? '' : d.toLocaleDateString('pt-BR') + ', ' + d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }); };
const maHa = polis => polis.reduce((s, p) => s + areaAnel(p[0]) - p.slice(1).reduce((t, h) => t + areaAnel(h), 0), 0) / 1e4;
const maForma = polis => JSON.stringify(polis.map(p => p.map(a => a.map(([x, y]) => [+(+x).toFixed(7), +(+y).toFixed(7)]))));
const maExemplo = r => !!(EX && EX.features.some(f => maForma(f.geometry.type === 'MultiPolygon' ? f.geometry.coordinates : [f.geometry.coordinates]) === maForma(r.polis)));

// ---------- conferência do que vem de fora (arquivo ou armazenamento): só passa campo conhecido, no formato certo ----------
const maTxt = (v, n) => typeof v === 'string' || typeof v === 'number' ? String(v).replace(/[\u0000-\u0009\u000b-\u001f\u007f]/g, ' ').slice(0, n).trim() : '';
const maNum = (v, a, b) => { const x = typeof v === 'string' && v.trim() !== '' ? +v : typeof v === 'number' ? v : NaN; return Number.isFinite(x) && x >= a && x <= b ? x : null; };
const maObj = v => v && typeof v === 'object' && !Array.isArray(v) ? v : {};
const maOpcao = (id, v) => { const s = $(id); return s && s.tagName === 'SELECT' && [...s.options].some(o => o.value === v) ? v : ''; };
const maData = v => { const d = new Date(v); return typeof v === 'string' && !isNaN(d) ? d.toISOString() : new Date().toISOString(); };
function maPolis(v) {   // [[anel, anel…], …], cada anel com 3 ou mais cantos em longitude e latitude; fecha o anel se vier aberto
  if (!Array.isArray(v) || !v.length || v.length > 200) throw new Error('sem polígono');
  let n = 0;
  const polis = v.map(p => {
    if (!Array.isArray(p) || !p.length) throw new Error('polígono vazio');
    return p.map(anel => {
      if (!Array.isArray(anel)) throw new Error('contorno inválido');
      if ((n += anel.length) > MA_LIM.vertices) throw new Error(`mais de ${MA_LIM.vertices.toLocaleString('pt-BR')} cantos`);
      const a = anel.map(c => { const x = Array.isArray(c) ? c[0] : null, y = Array.isArray(c) ? c[1] : null; if (typeof x !== 'number' || typeof y !== 'number' || !Number.isFinite(x) || !Number.isFinite(y) || Math.abs(x) > 180 || Math.abs(y) > 85) throw new Error('coordenada inválida'); return [x, y]; });
      if (a.length && (a[0][0] !== a.at(-1)[0] || a[0][1] !== a.at(-1)[1])) a.push([...a[0]]);
      if (new Set(a.map(String)).size < 3) throw new Error('contorno com menos de 3 cantos');
      return a;
    });
  });
  if (!(maHa(polis) > 0)) throw new Error('área zerada');
  return polis;
}
function maLimpar(x) {   // devolve um registro novo só com o que é conhecido; joga erro se a geometria não servir
  x = maObj(x); const o = { id: /^[\w-]{4,40}$/.test(x.id) ? x.id : maId(), nome: maTxt(x.nome, MA_LIM.nome).replace(/\s+/g, ' ') || 'Área sem nome', guardada: x.guardada !== false, criada: maData(x.criada), alterada: maData(x.alterada), jan: x.jan === 'prad' ? 'prad' : 'murici', polis: maPolis(x.polis) };
  const c = maObj(x.campo); o.campo = {};
  for (const id of MA_CAMPO) { const v = c[id]; if (v == null || v === '') continue; const r = $(id).tagName === 'SELECT' ? maOpcao(id, String(v)) : maNum(v, 0, 1e6); if (r !== '' && r !== null) o.campo[id] = String(r); }
  for (const id of ['s-ini', 's-meta']) { const v = maOpcao(id, String(c[id] ?? '')); if (v) o.campo[id] = v; }
  if (c.ref === true) o.campo.ref = true;
  if (ESTAGIOS[x.estagio] && Object.hasOwn(ESTAGIOS, x.estagio)) { o.estagio = x.estagio; o.estagioFonte = x.estagioFonte === 'usuário' ? 'usuário' : 'satélite'; }
  if (x.projeto) {
    const p = maObj(x.projeto), q = maObj(p.q), met = k => typeof k === 'string' && Object.hasOwn(METODOS, k);
    o.projeto = { q: { obj: ['app', 'rl', 'prad', 'saf'].includes(q.obj) ? q.obj : 'app', gado: q.gado === true, fogo: q.fogo === true, capim: q.capim === true, maq: q.maq === true, rec: ['p', 'm', 'b'].includes(q.rec) ? q.rec : 'm' },
      metodos: Object.fromEntries(Object.entries(maObj(p.metodos)).filter(([k, m]) => Object.hasOwn(CLASSES, k) && met(m))), entre: typeof p.entre === 'string' && Object.hasOwn(ENTRE, p.entre) ? p.entre : '', desenhado: p.desenhado === true };
    const e = Array.isArray(p.espaco) ? [maNum(p.espaco[0], 1, 10), maNum(p.espaco[1], .5, 10)] : []; if (e[0] && e[1]) o.projeto.espaco = e;
    if ([3, 4, 5].includes(p.anos)) o.projeto.anos = p.anos;
    const pm = maNum(p.pessoaMes, 1, 1e6); if (pm) o.projeto.pessoaMes = pm;
  }
  if (x.parcelas) {
    const p = maObj(x.parcelas), dados = maObj(p.dados); o.parcelas = { modo: p.modo === 'cbrn' ? 'cbrn' : 'aninhada', n: Math.round(maNum(p.n, 1, 60) || 5), w: maNum(p.w, 2, 50) || 10, l: maNum(p.l, 2, 200) || 50, semente: Math.round(maNum(p.semente, 1, 1e6) || 1), dados: {} };
    if (Array.isArray(p.lista)) {
      o.parcelas.lista = p.lista.slice(0, 60).map(maObj).filter(k => /^P\d{1,3}$/.test(k.id) && maNum(k.lat, -85, 85) !== null && maNum(k.lng, -180, 180) !== null).map(k => ({ id: k.id, lat: +k.lat, lng: +k.lng, classe: Object.hasOwn(CLASSES, k.classe) ? +k.classe : 0, elev: maNum(k.elev, -100, 9000) || 0 }));
      for (const k of o.parcelas.lista) { const d = maObj(dados[k.id]), s = {}; for (const c2 of ['r3', 'r2', 'esp', 'inv', 'cob', 'reg']) { const v = maNum(d[c2], 0, 1e5); if (v !== null) s[c2] = v; } if (Object.keys(s).length) o.parcelas.dados[k.id] = s; }
    }
    const riq = maNum(p.riq, 0, 1e4); if (riq !== null) o.parcelas.riq = riq;
    const st = maObj(p.sintese), s2 = {}; for (const k of ['reg', 'esp', 'inv', 'cob']) { const v = maNum(st[k], 0, 1e7); if (v !== null) s2[k] = v; } if (Object.keys(s2).length) o.parcelas.sintese = s2;
  }
  if (Array.isArray(x.visitas)) { const V = x.visitas.slice(-12).map(v => { try { return Campo.limparColeta(v, true); } catch (e) { return null; } }).filter(Boolean); if (V.length) o.visitas = V; }   // coletas de campo recebidas (ida-campo.js)
  if (x.prad) { const f = maObj(x.prad); o.prad = {}; for (const k of CAMPOS_PRAD) { if (!(k in f)) continue; const el = $('pr-' + k); if (!el) continue; if (el.type === 'checkbox') o.prad[k] = f[k] === true; else if (el.tagName === 'SELECT') { const v = maOpcao('pr-' + k, String(f[k] ?? '')); if (v) o.prad[k] = v; } else if (el.type === 'month') { if (/^\d{4}-\d{2}$/.test(f[k])) o.prad[k] = f[k]; } else o.prad[k] = maTxt(f[k], k === 'descricao' ? 4000 : 300); } }
  const a = maObj(x.perguntas), pq = {}; for (const [, qs] of PERGUNTAS) for (const [id, , ops] of qs) if (ops.some(([v]) => v === a[id])) pq[id] = a[id]; if (Object.keys(pq).length) o.perguntas = pq;
  if (x.cerca) { const c2 = maObj(x.cerca); o.cerca = { ...CERCA_PAD, tipo: c2.tipo === 'liso' ? 'liso' : 'farpado' }; for (const [k, a2, b] of [['fios', 1, 12], ['esp', 1, 15], ['estic', 20, 300], ['rolo', 100, 1250], ['bal', 0, 5], ['p_rolo', 0, 1e6], ['p_estaca', 0, 1e6], ['p_mourao', 0, 1e6], ['p_bal', 0, 1e6], ['p_mo', 0, 1e6]]) { const v = maNum(c2[k], a2, b); if (v !== null) o.cerca[k] = v; } }
  const mf = maNum(x.modulos, .01, 1e5); if (mf) o.modulos = mf;
  return o;
}

// ---------- armazenamento ----------
function maLer() {   // relê sempre do navegador: outra aba pode ter mexido
  try { const j = JSON.parse(localStorage.getItem(MA_CHAVE) || 'null'); return j && Array.isArray(j.areas) ? j.areas.filter(a => a && typeof a === 'object' && a.id) : []; } catch (e) { return []; }
}
function maGravar(L_) {
  try { localStorage.setItem(MA_CHAVE, JSON.stringify({ v: MA_VERSAO, areas: L_ })); maAvisoErro = ''; return true; }
  catch (e) { maAvisoErro = /quota|exceeded/i.test(e.name + e.message) ? 'Não consegui guardar: acabou o espaço que o navegador dá a esta página. Baixe suas áreas e apague as antigas.' : 'Não consegui guardar: este navegador está bloqueando o armazenamento (janela anônima, por exemplo).'; return false; }
}
const maTemDados = a => !!(a.prad && Object.entries(a.prad).some(([k, v]) => typeof v === 'string' && v && !MA_TECNICO.includes(k) && $('pr-' + k) && $('pr-' + k).tagName !== 'SELECT' && k !== 'inicio')) || Object.keys(a.perguntas || {}).length > 0 || !!(a.visitas && a.visitas.length) || !!(a.parcelas && Object.keys(a.parcelas.dados).length) || ['c-reg', 'c-esp', 'c-inv', 'c-solo', 'c-cob', 'c-idade'].some(k => (a.campo || {})[k]) || !!(a.projeto && (a.projeto.desenhado || Object.keys(a.projeto.metodos).length));
function maPor(reg) {   // põe ou troca um registro; as não guardadas ficam só como recuperação, as 3 últimas
  const L_ = maLer(), i = L_.findIndex(a => a.id === reg.id);
  if (i >= 0) L_[i] = reg; else L_.push(reg);
  const cheia = a => { try { return +maTemDados(maLimpar(a)); } catch (e) { return 0; } };   // na falta de espaço, sai primeiro a que não tem nada preenchido
  const soltas = L_.filter(a => a.guardada === false && a.id !== reg.id).map(a => [a, cheia(a)]).sort(([a, x], [b, y]) => y - x || String(b.alterada).localeCompare(String(a.alterada))).slice(MA_LIM.soltas - (reg.guardada ? 0 : 1)).map(([a]) => a.id);
  return maGravar(L_.filter(a => !soltas.includes(a.id)));
}

// ---------- tela → registro ----------
function maColetar(r) {
  const g = r.reg, o = { ...g, nome: r.nome, polis: r.polis, jan: JAN };
  o.campo = {}; for (const id of [...MA_CAMPO, 's-ini', 's-meta']) if ($(id) && $(id).value !== '') o.campo[id] = $(id).value;
  if ($('c-ref') && $('c-ref').checked) o.campo.ref = true;
  if (r.estagio) { o.estagio = r.estagio; o.estagioFonte = r.estagioFonte; }
  if (r.restaurado && r.projeto) {   // só depois de montar a aba Projeto; antes disso vale o que já estava guardado
    const P = r.projeto; o.projeto = { q: respostas(), metodos: Object.fromEntries(Object.keys(P.manual).filter(c => P.manual[c] && P.zonas[c]).map(c => [c, P.zonas[c]])), entre: P.entre || '', espaco: [...METODOS.plantiox.linhas], desenhado: !!P.geo };
    if (r.anosProj) o.projeto.anos = r.anosProj; if (r.custoPM) o.projeto.pessoaMes = r.custoPM;
  }
  if (r.campo) { const C = r.campo; o.parcelas = { modo: r.campoModo === 'cbrn' ? 'cbrn' : 'aninhada', n: C.n, w: NIVEIS[0].w, l: NIVEIS[0].l, semente, dados: JSON.parse(JSON.stringify(C.dados || {})) };
    if (C.parcelas) o.parcelas.lista = C.parcelas.map(p => ({ id: p.id, lat: p.lat, lng: p.lng, classe: p.classe, elev: p.elev })); if (C.riq != null) o.parcelas.riq = C.riq; if (C.sintese) o.parcelas.sintese = C.sintese; }
  if (r.visitas && r.visitas.length) o.visitas = r.visitas; else delete o.visitas;
  if (PRAD_AREA.f) o.prad = { ...PRAD_AREA.f }; if (Object.keys(PRAD_AREA.a).length) o.perguntas = { ...PRAD_AREA.a }; else delete o.perguntas;
  if (CERCA && CERCA.o) o.cerca = CERCA.o; if (Number.isFinite(CF.mfManual)) o.modulos = CF.mfManual; else delete o.modulos;
  return o;
}
let maTempo = null;
const maNovo = r => ({ id: maId(), nome: r.nome, guardada: false, criada: new Date().toISOString(), alterada: new Date().toISOString(), jan: JAN, polis: r.polis });
function maCapturar() { const r = atual; if (!r) return null; try { return maLimpar(maColetar({ ...r, reg: r.reg || maNovo(r) })); } catch (e) { return null; } }   // tudo o que está na tela agora
const maIgual = (a, b) => JSON.stringify({ ...a, alterada: 0 }) === JSON.stringify({ ...b, alterada: 0 });
function guardarAgora() {   // chamada depois de cada mudança e antes de trocar de área
  clearTimeout(maTempo); const r = atual; if (!r || !r.reg) return true;
  const na = maLer().find(a => a.id === r.reg.id);
  if (r.reg.guardada && !na) { r.reg.guardada = false; maEstado(); }   // apagada em outra aba: não volta sozinha para a lista
  let o; try { o = maLimpar(maColetar(r)); } catch (e) { return false; }
  if (na && maIgual(o, na)) { r.reg = o; return true; }
  o.alterada = new Date().toISOString(); r.reg = o;
  const ok = maPor(o); maEstado(); return ok;
}
const maAgendar = () => { if (!atual || !atual.reg) return; clearTimeout(maTempo); maTempo = setTimeout(guardarAgora, 600); };

// ---------- registro → tela ----------
// chamada por app.js logo que a área nova vira a atual. antes = o que estava na tela, quando a pessoa só mexeu nos cantos
function maPreparar(r, reg, editado, antes) {
  r.restaurar = null; r.restaurado = false; r.visitas = ((editado ? antes : reg) || {}).visitas || [];
  if (editado) {   // mesma área com outro contorno: as respostas continuam valendo
    r.reg = maNovo(r); if (antes) { r.reg = { ...antes, polis: r.polis }; r.estagio = antes.estagio; r.estagioFonte = antes.estagioFonte; maPorProjeto(r, antes.projeto); if (antes.parcelas && Object.keys(antes.parcelas.dados).length) maPorParcelas(r, antes.parcelas); else if (antes.parcelas) r.campoModo = antes.parcelas.modo === 'cbrn' ? 'cbrn' : undefined; }
    maAgendar(); maEstado(); return;
  }
  const g = reg || {}, c = g.campo || {};
  r.reg = maExemplo(r) ? null : reg || maNovo(r);
  for (const id of MA_CAMPO) $(id).value = c[id] ?? (id === 'c-veg' ? 'floresta' : '');
  if (reg) { $('s-ini').value = c['s-ini'] || '2017'; $('s-meta').value = c['s-meta'] || '0'; } else { $('s-meta').value = '0'; if (r.reg) $('s-ini').value = '2017'; }   // nos exemplos, app.js já pôs o ano
  if ($('prot-diag')) $('prot-diag').innerHTML = c.ref ? '<input type="checkbox" id="c-ref" checked hidden>' : '';   // protDiag lê a marca antes de redesenhar
  $('det-campo').open = MA_CAMPO.some(id => id !== 'c-veg' && c[id]);
  PRAD_AREA.f = g.prad || null; PRAD_AREA.a = g.perguntas || {};
  if ($('p_reg')) for (const [, qs] of PERGUNTAS) for (const [id] of qs) if ($(id)) $(id).value = PRAD_AREA.a[id] || '';
  CERCA = null; if ($('cerca-corpo')) $('cerca-corpo').innerHTML = ''; $('det-cerca').open = false;
  if (g.cerca) { const o = { ...CERCA_PAD, ...g.cerca }; CERCA = { ...cercaCalcular(cercaPerimetro(r), cercaCantos(r), o), o, desc: cercaDesc(o) }; }
  CF.mfManual = g.modulos || null;
  r.estagio = g.estagio; r.estagioFonte = g.estagioFonte;
  maPorProjeto(r, g.projeto); NIVEIS[0].w = 10; NIVEIS[0].l = 50; if (g.parcelas) maPorParcelas(r, g.parcelas);
  maAgendar(); maEstado();
}
function maPorProjeto(r, P) {
  Object.assign(METODOS.plantiox, { linhas: [3, 2], mudas: 1667, n: 'Plantio total, espaçamento personalizado' }); if (!P) return;
  if (P.espaco && Object.values(P.metodos).includes('plantiox')) espacoPersonal(...P.espaco);
  r.anosProj = P.anos; r.custoPM = P.pessoaMes; r.restaurar = P;
}
function maPorParcelas(r, C) {
  NIVEIS[0].w = C.w; NIVEIS[0].l = C.l; semente = C.semente; r.campoModo = C.modo === 'cbrn' ? 'cbrn' : undefined;
  r.campo = { n: C.n, dados: JSON.parse(JSON.stringify(C.dados)), parcelas: C.lista ? C.lista.map(p => { const q = L.CRS.EPSG3857.project(L.latLng(p.lat, p.lng)); return { ...p, cx: q.x, cy: q.y }; }) : null };
  if (C.riq != null) r.campo.riq = C.riq; if (C.sintese) r.campo.sintese = { ...C.sintese };
}
// depois que a aba Projeto existe (ferramentas.js): respostas, métodos trocados à mão, entrelinhas e desenho
function maProjeto(r) {
  const P = r.restaurar; r.restaurar = null; r.restaurado = true;
  if (!P) return;
  for (const [k, id] of Object.entries(MA_Q)) $(id).value = typeof P.q[k] === 'boolean' ? (P.q[k] ? 's' : 'n') : P.q[k];
  r.projeto = { ...r.projeto, manual: Object.fromEntries(Object.keys(P.metodos).map(c => [c, true])), zonas: { ...r.projeto.zonas, ...P.metodos }, entre: P.entre };
  sugerir(r); if (P.desenhado) desenharProjeto(r);
}
// a mesma área aberta de novo (o mesmo KML, por exemplo) volta com o que já foi preenchido
function maMesma(polis) { const f = maForma(polis), a = maLer().filter(x => { try { return (x.jan === 'prad' ? 'prad' : 'murici') === JAN && maForma(x.polis) === f; } catch (e) { return false; } }).sort((x, y) => (y.guardada !== false) - (x.guardada !== false) || String(y.alterada).localeCompare(String(x.alterada)))[0]; try { return a ? maLimpar(a) : null; } catch (e) { return null; } }

// ---------- telas ----------
function maEstado() {   // linha no alto da ficha da área
  const el = $('g-estado'), r = atual; if (!el || !r) return; const g = r.reg;
  $('b-guardar').hidden = !g || g.guardada; $('b-renomear').hidden = !g || !g.guardada;
  el.className = maAvisoErro && g ? 'fonte g-erro' : 'fonte';
  const t = !g ? 'Exemplo pronto: não entra em Minhas áreas.' : maAvisoErro || (g.guardada ? `Guardada só neste aparelho. O que você muda aqui é guardado sozinho.` : '');
  if (el.textContent !== t) el.textContent = t;
}
function maDialogo(modo, a) {   // guardar ou dar outro nome
  const d = $('dlg-guardar'); d.dataset.modo = modo; d.dataset.id = a.id;
  $('gu-h').textContent = modo === 'guardar' ? 'Guardar esta área' : 'Mudar o nome da área'; $('gu-ok').textContent = modo === 'guardar' ? 'Guardar' : 'Salvar nome';
  $('gu-aviso').hidden = modo !== 'guardar'; $('gu-msg').textContent = ''; $('gu-nome').value = a.nome; d.showModal(); $('gu-nome').select();
}
function maConfirmar() {
  const d = $('dlg-guardar'), nome = maTxt($('gu-nome').value, MA_LIM.nome).replace(/\s+/g, ' '); if (!nome) { $('gu-msg').textContent = 'Escreva um nome para a área.'; $('gu-nome').focus(); return; }
  const id = d.dataset.id; let ok;
  if (d.dataset.modo === 'guardar' && maLer().filter(a => a.guardada !== false).length >= MA_LIM.areas) { $('gu-msg').textContent = `Já são ${MA_LIM.areas} áreas guardadas. Baixe uma cópia e apague as antigas.`; return; }
  if (atual && atual.reg && atual.reg.id === id) {
    const antes = [atual.nome, atual.reg.guardada]; atual.nome = nome; atual.reg = { ...atual.reg, nome, guardada: true };
    try { const o = maLimpar(maColetar(atual)); o.alterada = new Date().toISOString(); ok = maPor(o); if (ok) atual.reg = o; } catch (e) { ok = false; maAvisoErro = maAvisoErro || 'Não consegui guardar: ' + e.message + '.'; }
    if (!ok) { atual.nome = antes[0]; atual.reg.guardada = antes[1]; } else $('r-nome').textContent = nome;
  } else { const a = maLer().find(x => x.id === id); ok = !!a && maPor({ ...a, nome, guardada: true, alterada: new Date().toISOString() }); }
  if (!ok) { $('gu-msg').textContent = maAvisoErro || 'Esta área não está mais na lista.'; return; }
  d.close(); maEstado(); maLista(); if (!atual) { const b = document.querySelector(`#minhas-lista [data-id="${id}"] .ma-abrir`); if (b) b.focus(); } else $('b-renomear').focus();
}
function maLista(msg) {
  const el = $('minhas'); if (!el) return;
  const L_ = maLer().sort((a, b) => String(b.alterada).localeCompare(String(a.alterada))), G = L_.filter(a => a.guardada !== false), S = L_.filter(a => a.guardada === false);
  const item = a => { let ha = ''; try { ha = fmtHa(maHa(a.polis)); } catch (e) { ha = 'contorno com defeito'; } const solta = a.guardada === false;
    return `<li data-id="${esc(a.id)}"><button type="button" class="ma-abrir"><b>${esc(a.nome)}</b><small>${ha} · ${solta ? 'ainda não guardada, ' : ''}${esc(maQuando(a.alterada))}</small></button>
      <div class="ma-ac"><button type="button" data-ac="${solta ? 'guardar' : 'nome'}" aria-label="${solta ? 'Guardar' : 'Renomear'} ${esc(a.nome)}">${solta ? 'Guardar' : 'Renomear'}</button><button type="button" data-ac="apagar" aria-label="Apagar ${esc(a.nome)}">Apagar</button></div></li>`; };
  $('minhas-lista').innerHTML = G.map(item).join('') + (S.length ? `<li class="ma-tit">Abertas há pouco e não guardadas</li>${S.map(item).join('')}` : '');
  $('minhas-vazio').hidden = G.length + S.length > 0; $('minhas-aviso').hidden = !(G.length + S.length); $('b-ma-baixar').hidden = !G.length; $('minhas-arq').hidden = !G.length;
  if (msg !== undefined) $('minhas-msg').textContent = msg;
  // quem já tem área vê a lista primeiro; quem chega agora vê os exemplos primeiro
  $('p-inicio').insertBefore(el, G.length + S.length ? $('ex-h') : $('dica-desenho'));
}
function maAbrir(id) {
  const x = maLer().find(a => a.id === id); if (!x) { maLista('Esta área não está mais na lista.'); return; }
  let a; try { a = maLimpar(x); } catch (e) { maLista(`Não consegui abrir “${x.nome}”: ${e.message}.`); return; }
  if (a.jan !== JAN) { location.href = location.pathname + (a.jan === 'prad' ? '?janela=prad' : '') + '#area=' + encodeURIComponent(id); return; }   // os dados de satélite dela são da outra janela
  abrirArea(a.polis, a.nome, '', { guardada: a });
}
function maPorEndereco() {
  const ida = location.hash.match(/^#coleta=([\w-]{1,60})$/); if (ida) { history.replaceState(null, '', location.pathname + location.search); idaPorEndereco(ida[1]); return true; }
  const m = location.hash.match(/^#area=([\w-]{4,40})$/); if (!m) return false;
  history.replaceState(null, '', location.pathname + location.search); const x = maLer().find(a => a.id === m[1]); if (!x || (x.jan === 'prad' ? 'prad' : 'murici') !== JAN) return false;
  maAbrir(m[1]); return true;
}
function maBaixar() {
  const areas = maLer().filter(a => a.guardada !== false); if (!areas.length) return;
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify({ tipo: MA_TIPO, versao: MA_VERSAO, gerado_em: new Date().toISOString(), areas }, null, 1)], { type: 'application/json' }));
  a.download = `regenera-minhas-areas-${new Date().toISOString().slice(0, 10)}.json`; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 2000);
  $('minhas-msg').textContent = `Cópia com ${areas.length} ${areas.length === 1 ? 'área' : 'áreas'} baixada.`;
}
const maEhCopia = t => { try { const j = JSON.parse(t); return j && j.tipo === MA_TIPO; } catch (e) { return false; } };
function maAbrirCopia(t) {   // junta com o que já existe e nunca passa por cima
  let j; try { j = JSON.parse(t); } catch (e) { return 'Este arquivo não é uma cópia de Minhas áreas (não consegui ler).'; }
  if (!j || j.tipo !== MA_TIPO || !Array.isArray(j.areas)) return 'Este arquivo não é uma cópia de Minhas áreas. Para abrir um contorno, use “Abrir KML, KMZ ou GeoJSON”.';
  if (!(j.versao >= 1 && j.versao <= MA_VERSAO)) return 'Esta cópia foi feita numa versão mais nova da ferramenta. Atualize a página e tente de novo.';
  const nu = x => { try { const y = maLimpar(x); return JSON.stringify({ ...y, id: 0, criada: 0, alterada: 0, guardada: 0, nome: y.nome.replace(/ \(cópia\)$/, '') }); } catch (e) { return ''; } };   // conteúdo, sem código nem datas
  const L_ = maLer(); let novas = 0, iguais = 0, cheias = 0; const ruins = [];
  for (const [i, x] of j.areas.slice(0, 1000).entries()) {
    let a; try { a = maLimpar(x); } catch (e) { ruins.push(`${maTxt(x && x.nome, 40) || 'área ' + (i + 1)} (${e.message})`); continue; }
    a.guardada = true; const na = nu(a), igual = L_.find(y => nu(y) === na);
    if (igual) { igual.guardada = true; iguais++; continue; }
    if (L_.some(y => y.id === a.id)) { a.id = maId() + i; a.nome = (a.nome.slice(0, MA_LIM.nome - 8) + ' (cópia)'); }
    if (L_.filter(y => y.guardada !== false).length >= MA_LIM.areas) { cheias++; continue; }
    L_.push(a); novas++;
  }
  if ((novas || iguais) && !maGravar(L_)) return maAvisoErro;
  const n = (q, um, varios) => q + ' ' + (q === 1 ? um : varios);
  return [novas ? n(novas, 'área aberta da cópia.', 'áreas abertas da cópia.') : 'Nenhuma área nova.', iguais ? n(iguais, 'já estava aqui.', 'já estavam aqui.') : '', cheias ? n(cheias, 'ficou de fora', 'ficaram de fora') + ` (limite de ${MA_LIM.areas}).` : '', ruins.length ? `Não deu para aproveitar: ${ruins.slice(0, 3).join('; ')}${ruins.length > 3 ? ` e mais ${ruins.length - 3}` : ''}.` : ''].filter(Boolean).join(' ');
}
async function maArquivo(f) { if (!f) return; maLista(f.size > MA_LIM.arquivo ? 'Arquivo grande demais para ser uma cópia de Minhas áreas (limite de 8 MB).' : maAbrirCopia(await f.text())); }

addEventListener('DOMContentLoaded', () => {
  const lista = $('minhas-lista'); let armado = null, tArm = null;
  const desarmar = () => { clearTimeout(tArm); if (armado && armado.isConnected) { armado.textContent = 'Apagar'; armado.classList.remove('certeza'); } armado = null; };
  lista.addEventListener('click', e => {
    const b = e.target.closest('button'), li = b && b.closest('[data-id]'); if (!li) return; const id = li.dataset.id;
    if (b.dataset.ac !== 'apagar') desarmar();
    if (b.classList.contains('ma-abrir')) return maAbrir(id);
    const a = maLer().find(x => x.id === id); if (!a) return maLista('Esta área não está mais na lista.');
    if (b.dataset.ac === 'nome' || b.dataset.ac === 'guardar') return maDialogo(b.dataset.ac, a);
    if (armado !== b) { desarmar(); armado = b; b.textContent = 'Apagar mesmo?'; b.classList.add('certeza'); $('minhas-msg').textContent = `Toque de novo para apagar “${a.nome}” deste aparelho. Não dá para desfazer.`; tArm = setTimeout(() => { desarmar(); $('minhas-msg').textContent = ''; }, 6000); return; }
    clearTimeout(tArm); armado = null; const ok = maGravar(maLer().filter(x => x.id !== id)); maLista(ok ? `“${a.nome}” foi apagada.` : maAvisoErro); $('minhas-h').focus();
  });
  $('b-ma-baixar').onclick = maBaixar;
  $('ma-coleta').onchange = e => { const f = e.target.files[0]; e.target.value = ''; idaArquivo(f); };
  $('b-ma-abrir').onclick = () => $('ma-arq').click();
  $('ma-arq').onchange = e => { const f = e.target.files[0]; e.target.value = ''; maArquivo(f); };
  $('b-guardar').onclick = () => atual && atual.reg && maDialogo('guardar', { id: atual.reg.id, nome: atual.nome });
  $('b-renomear').onclick = () => atual && atual.reg && maDialogo('nome', { id: atual.reg.id, nome: atual.nome });
  $('gu-form').onsubmit = e => { e.preventDefault(); maConfirmar(); };
  $('gu-canc').onclick = () => $('dlg-guardar').close();
  for (const ev of ['input', 'change', 'click']) document.addEventListener(ev, maAgendar, true);
  addEventListener('pagehide', guardarAgora); document.addEventListener('visibilitychange', () => { if (document.hidden) guardarAgora(); });
  addEventListener('storage', e => { if (e.key === MA_CHAVE && !atual) maLista(); });
  maLista();
});
