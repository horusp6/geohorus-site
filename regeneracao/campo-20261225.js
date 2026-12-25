// campo-20261225.js · Regenera Campo: o projetista leva o roteiro no celular, anota cada ponto e traz a coleta de volta.
// Funciona sem internet. Tudo fica no aparelho (IndexedDB) até a pessoa enviar o arquivo. Regras e contas: campo-comum.
'use strict';
const $ = id => document.getElementById(id), esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const F = Campo.FICHAS, nf = (v, d = 0) => Number(v).toLocaleString('pt-BR', { maximumFractionDigits: d });
const urls = {}; let ida = null, rot = null, fotos = [], gps = null, vigia = null, norte = null, mapaAtual = null, recado = '', novoEm = null;

// ---------- guardar ----------
let tSalvar = null;
const gravar = async () => { clearTimeout(tSalvar); tSalvar = null; if (!ida) return; try { await Campo.por('coletas', ida); } catch (e) { avisar('Não consegui guardar neste aparelho: ' + (/quota/i.test(e && e.name) ? 'acabou o espaço. Envie a coleta e apague fotos antigas.' : e && e.message || 'erro do navegador') + '.'); } };
const salvar = () => { clearTimeout(tSalvar); tSalvar = setTimeout(gravar, 250); };
addEventListener('pagehide', () => tSalvar && gravar());
document.addEventListener('visibilitychange', () => { if (document.hidden) { if (tSalvar) gravar(); pararGPS(); } else if (ida) ligarGPS(); });
function avisar(t, tipo = 'mal') { recado = t ? `<p class="nota ${tipo}" role="alert">${esc(t)}</p>` : ''; const r = $('recado'); if (r) r.innerHTML = recado; if (t && r) r.scrollIntoView({ block: 'center' }); }

// ---------- GPS e bússola ----------
function chip() { const c = $('gps'), novo = gps && Date.now() - gps.t < 60000; c.className = novo && gps.prec <= 10 ? 'bom' : ''; c.textContent = vigia === null ? 'GPS desligado' : gps ? `GPS ±${Math.round(gps.prec)} m${novo ? '' : ' (antigo)'}` : 'Procurando GPS…'; }
function ligarGPS() {
  if (vigia !== null || !navigator.geolocation) return chip();
  vigia = navigator.geolocation.watchPosition(p => {
    gps = { lat: p.coords.latitude, lng: p.coords.longitude, prec: p.coords.accuracy, t: Date.now() }; chip();
    if (ida && gps.prec <= 30) { const T = ida.trilha, u = T.at(-1); if (!u || Campo.ate({ lat: u[0], lng: u[1] }, gps).m >= 10) { if (T.length < Campo.LIM.trilha) T.push([+gps.lat.toFixed(6), +gps.lng.toFixed(6)]); salvar(); } }
    aoMover();
  }, e => { if (e.code === 1) { pararGPS(); $('gps').textContent = 'GPS sem permissão'; } else chip(); }, { enableHighAccuracy: true, maximumAge: 3000, timeout: 30000 });
  chip();
}
function pararGPS() { if (vigia !== null) navigator.geolocation.clearWatch(vigia); vigia = null; chip(); }
const gpsBom = () => gps && Date.now() - gps.t < 60000 ? gps : null;
const ouvir = e => { let h = null; if (typeof e.webkitCompassHeading === 'number') h = e.webkitCompassHeading; else if (e.absolute && e.alpha != null) { const r = Math.PI / 180, a = e.alpha * r, b = (e.beta || 0) * r, g = (e.gamma || 0) * r; h = Math.atan2(-(Math.cos(g) * Math.sin(a) * Math.sin(b) + Math.cos(a) * Math.sin(g)), -(Math.sin(a) * Math.sin(g) - Math.cos(a) * Math.cos(g) * Math.sin(b))) / r; } if (h !== null && Number.isFinite(h)) norte = (h + 360) % 360; };
let bussola = false;
async function ligarBussola() { if (bussola) return; bussola = true; try { if (window.DeviceOrientationEvent && typeof DeviceOrientationEvent.requestPermission === 'function') await DeviceOrientationEvent.requestPermission(); } catch (e) { /* sem bússola: a foto fica sem direção */ } addEventListener('deviceorientationabsolute', ouvir); addEventListener('deviceorientation', ouvir); }

// ---------- mapa próprio (canvas), sem depender de internet ----------
function criarMapa(el, op = {}) {
  el.innerHTML = `<canvas role="img" aria-label="Mapa da área com os pontos do roteiro"></canvas><div class="mz"><button type="button" aria-label="Aproximar">+</button><button type="button" aria-label="Afastar">−</button><button type="button" aria-label="Ver a área toda">⤢</button></div>`;
  const cv = el.querySelector('canvas'), cx = cv.getContext('2d'), an = rot.polis.flatMap(p => p[0]);
  const lo0 = an.reduce((s, c) => s + c[0], 0) / an.length, la0 = an.reduce((s, c) => s + c[1], 0) / an.length, k = Math.PI / 180 * 6371008.8, kx = k * Math.cos(la0 * Math.PI / 180);
  const M = (lng, lat) => [(lng - lo0) * kx, (lat - la0) * k]; let W, H, z = 1, ox = 0, oy = 0, img = null;
  const T = (lng, lat) => { const [x, y] = M(lng, lat); return [W / 2 + (x - ox) * z, H / 2 - (y - oy) * z]; }, inv = (px, py) => ({ lng: lo0 + ((px - W / 2) / z + ox) / kx, lat: la0 + ((H / 2 - py) / z + oy) / k });
  function tudo() { const P = [...an.map(c => M(...c)), ...ida.pontos.map(p => M(p.lng, p.lat))], X = P.map(p => p[0]), Y = P.map(p => p[1]), a = Math.min(...X), b = Math.max(...X), c = Math.min(...Y), d = Math.max(...Y); ox = (a + b) / 2; oy = (c + d) / 2; z = Math.min((W - 70) / Math.max(b - a, 20), (H - 70) / Math.max(d - c, 20)); }
  function desenhar() {
    cx.setTransform(devicePixelRatio, 0, 0, devicePixelRatio, 0, 0); cx.clearRect(0, 0, W, H);
    if (img) { const [n, s, l, o] = rot.fundo.lim, [x0, y0] = T(o, n), [x1, y1] = T(l, s); cx.imageSmoothingEnabled = false; cx.drawImage(img, x0, y0, x1 - x0, y1 - y0); }
    cx.beginPath(); for (const p of rot.polis) for (const a of p) a.forEach((c, i) => { const [x, y] = T(...c); i ? cx.lineTo(x, y) : cx.moveTo(x, y); }); cx.lineJoin = 'round'; cx.strokeStyle = '#0B3439'; cx.lineWidth = 5; cx.stroke(); cx.strokeStyle = '#E6FF3B'; cx.lineWidth = 2.5; cx.stroke();
    if (ida.trilha.length > 1) { cx.beginPath(); ida.trilha.forEach(([la, lo], i) => { const [x, y] = T(lo, la); i ? cx.lineTo(x, y) : cx.moveTo(x, y); }); cx.strokeStyle = '#1a73e8'; cx.lineWidth = 2; cx.setLineDash([5, 5]); cx.stroke(); cx.setLineDash([]); }
    cx.textAlign = 'center'; cx.textBaseline = 'middle';
    for (const p of ida.pontos) { const [x, y] = T(p.lng, p.lat); cx.beginPath(); cx.arc(x, y, 15, 0, 7); cx.fillStyle = p.feito ? '#fff' : F[p.tipo].cor; cx.fill(); cx.strokeStyle = p.feito ? F[p.tipo].cor : '#fff'; cx.lineWidth = 2.5; cx.stroke(); cx.fillStyle = p.feito ? F[p.tipo].cor : '#fff'; cx.font = '700 12px system-ui,sans-serif'; cx.fillText(p.feito ? '✓' : p.id, x, y + .5); }
    const g = gps; if (g) { const [x, y] = T(g.lng, g.lat); cx.beginPath(); cx.arc(x, y, Math.max(10, g.prec * z), 0, 7); cx.fillStyle = 'rgba(26,115,232,.18)'; cx.fill(); cx.beginPath(); cx.arc(x, y, 8, 0, 7); cx.fillStyle = '#1a73e8'; cx.fill(); cx.strokeStyle = '#fff'; cx.lineWidth = 3; cx.stroke(); }
    if (op.marca) { const m = op.marca(); if (m) { const [x, y] = T(m.lng, m.lat); cx.strokeStyle = '#B3261E'; cx.lineWidth = 4; cx.beginPath(); cx.moveTo(x - 14, y); cx.lineTo(x + 14, y); cx.moveTo(x, y - 14); cx.lineTo(x, y + 14); cx.stroke(); } }
    // escala
    const alvo = 90 / z, b = 10 ** Math.floor(Math.log10(alvo)), e = [5, 2, 1].map(f => f * b).find(v => v <= alvo) || b; cx.fillStyle = 'rgba(255,255,255,.85)'; cx.fillRect(8, H - 32, e * z + 16, 25); cx.fillStyle = '#0B3439'; cx.fillRect(16, H - 14, e * z, 3); cx.font = '600 12px system-ui,sans-serif'; cx.textAlign = 'left'; cx.fillText(e >= 1000 ? nf(e / 1000) + ' km' : nf(e, 1) + ' m', 16, H - 22);
  }
  function medir() { const r = cv.getBoundingClientRect(); if (!r.width) return; const prim = !W; W = r.width; H = r.height; cv.width = Math.round(W * devicePixelRatio); cv.height = Math.round(H * devicePixelRatio); if (prim) tudo(); desenhar(); }
  const zoom = (f, px = W / 2, py = H / 2) => { const nz = Math.max(.02, Math.min(40, z * f)), a = (px - W / 2), b = (H / 2 - py); ox += a / z - a / nz; oy += b / z - b / nz; z = nz; desenhar(); };
  const [mais, menos, area] = el.querySelectorAll('.mz button'); mais.onclick = () => zoom(1.6); menos.onclick = () => zoom(1 / 1.6); area.onclick = () => { tudo(); desenhar(); };
  const D = new Map(); let andou = 0;
  cv.onpointerdown = e => { cv.setPointerCapture(e.pointerId); if (!D.size) andou = 0; D.set(e.pointerId, [e.offsetX, e.offsetY]); };
  cv.onpointermove = e => { const a = D.get(e.pointerId); if (!a) return; const n = [e.offsetX, e.offsetY];
    if (D.size === 1) { ox -= (n[0] - a[0]) / z; oy += (n[1] - a[1]) / z; andou += Math.hypot(n[0] - a[0], n[1] - a[1]); D.set(e.pointerId, n); desenhar(); }
    else { const o = [...D].find(([i]) => i !== e.pointerId)[1], d0 = Math.hypot(a[0] - o[0], a[1] - o[1]), d1 = Math.hypot(n[0] - o[0], n[1] - o[1]); andou += 20; D.set(e.pointerId, n); if (d0 > 5) zoom(d1 / d0, (n[0] + o[0]) / 2, (n[1] + o[1]) / 2); } };
  cv.onpointerup = e => { const a = D.get(e.pointerId); D.delete(e.pointerId); if (!a || D.size || andou > 10) return;
    if (op.toque) return op.toque(inv(...a)); const q = ida.pontos.map(p => { const [x, y] = T(p.lng, p.lat); return [Math.hypot(x - a[0], y - a[1]), p]; }).sort((x, y) => x[0] - y[0])[0]; if (q && q[0] < 26) ir('p=' + q[1].id); };
  cv.onpointercancel = e => D.delete(e.pointerId);
  if (rot.fundo) { const f = rot.fundo, cor = Object.fromEntries(f.leg.map(([k, c]) => [k, c])); img = document.createElement('canvas'); img.width = f.w; img.height = f.h; const q = img.getContext('2d'); for (let i = 0; i < f.px.length; i++) if (cor[f.px[i]]) { q.fillStyle = cor[f.px[i]]; q.fillRect(i % f.w, (i / f.w) | 0, 1, 1); } }
  const ro = new ResizeObserver(medir); ro.observe(cv); mapaAtual = { desenhar: () => W && desenhar(), fim: () => ro.disconnect() };
}

// ---------- caminho entre telas (o botão voltar do celular funciona) ----------
const ir = q => { location.hash = '#ida=' + ida.id + (q ? '&' + q : ''); };
const par = () => new URLSearchParams(location.hash.slice(1));
addEventListener('hashchange', () => { recado = ''; abrir(); });
async function abrir() {
  const h = par(), id = h.get('ida');
  if (h.get('r')) { const t = h.get('r'); history.replaceState(null, '', location.pathname); try { return await receberRoteiro(await Campo.doLink(t)); } catch (e) { await telaInicio(); return avisar('Não consegui abrir: ' + e.message + '.'); } }
  if (!id) { if (tSalvar) await gravar(); ida = rot = null; pararGPS(); return telaInicio(); }
  if (!ida || ida.id !== id) {
    const R = await Campo.ler('roteiros', id).catch(() => null); if (!R) { history.replaceState(null, '', location.pathname); await telaInicio(); return avisar('Este roteiro não está neste aparelho. Abra o arquivo do roteiro.'); }
    try { rot = Campo.limparRoteiro(R); } catch (e) { history.replaceState(null, '', location.pathname); await telaInicio(); return avisar('Não consegui abrir o roteiro: ' + e.message + '.'); }
    const C = await Campo.ler('coletas', id).catch(() => null);
    try { ida = C ? Campo.limparColeta(C) : null; } catch (e) { ida = null; }
    if (!ida) ida = Campo.limparColeta({ ...rot, tipo: Campo.TIPO_C, inicio: new Date().toISOString(), perguntas: {}, origem: Math.random().toString(36).slice(2, 10) });
    fotos = await Campo.fotosDe(id).catch(() => []); gravar(); if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
  }
  ligarGPS(); buscarEspecies();
  const p = h.get('p') && ida.pontos.find(x => x.id === h.get('p')), t = h.get('t');
  if (p) telaPonto(p); else if (t === 'novo') telaNovo(); else if (t === 'passos') telaPassos(); else if (t === 'perguntas') telaPerguntas(); else if (t === 'fim') telaFim(); else telaIda();
}
async function receberRoteiro(r) {   // mesmo roteiro de novo: fica o que já foi coletado
  await Campo.por('roteiros', r); if (ida && ida.id === r.id) { await gravar(); ida = null; } location.hash = '#ida=' + r.id;
}
// o link não leva a lista de espécies do estado (é grande): baixa na primeira vez que abrir com internet e fica no aparelho
let buscando = false;
async function buscarEspecies() {
  const R = rot; if (!R || R.especies.length || !R.uf || buscando) return; buscando = true;
  try { const x = await fetch(`dados/flora/${R.uf}.json`); if (x.ok) { R.especies = Campo.limparRoteiro({ ...R, especies: (await x.json()).esp.map(e => [e[4] || '', e[2]]) }).especies; await Campo.por('roteiros', R); } } catch (e) { /* sem internet: dá para escrever o nome */ }
  buscando = false; const el = $('semlista'); if (el && rot === R) el.hidden = R.especies.length > 0;
}
function pintar(html, { titulo = 'Regenera Campo', volta = null, pe = '', topo = true } = {}) {
  if (mapaAtual) mapaAtual.fim(); mapaAtual = null;
  $('titulo').textContent = titulo; $('volta').hidden = volta === null; $('volta').onclick = () => { if (volta === '#') location.hash = ''; else ir(volta); };
  $('tela').innerHTML = `<div id="recado">${recado}</div>` + html; $('pe').hidden = !pe; $('pe-b').innerHTML = pe; $('gps').hidden = !ida; if (topo) { scrollTo(0, 0); const h = $('tela').querySelector('h1'); if (h) { h.tabIndex = -1; h.focus({ preventScroll: true }); } }
}
const urlFoto = f => urls[f.id] = urls[f.id] || URL.createObjectURL(f.mini || f.blob);   // miniatura: leve, fica até fechar a página
let aoMover = () => {};

// ---------- telas ----------
async function telaInicio() {
  const [R, C] = await Promise.all([Campo.todos('roteiros'), Campo.todos('coletas')]).catch(() => [null, null]), pronto = await semRede();
  aoMover = () => {};
  const itens = (R || []).sort((a, b) => String(b.criado).localeCompare(String(a.criado))).map(r => { const c = C.find(x => x.id === r.id), n = (r.pontos || []).length + (c ? c.pontos.filter(p => p.livre).length : 0), f = c ? c.pontos.filter(p => p.feito).length : 0;
    return `<li><button type="button" data-ida="${esc(r.id)}"><span class="m"><b>${esc(r.nome)}</b><small>${nf(r.areaHa, 1)} ha, ${c ? `${f} de ${n} pontos feitos` : `${n} pontos, ainda não começou`}</small></span><span class="d" aria-hidden="true">›</span></button></li>`; }).join('');
  pintar(`<h1>Sua ida a campo</h1>
    ${R === null ? '<p class="nota mal">Este navegador está bloqueando o armazenamento (janela anônima, por exemplo). Abra numa janela normal.</p>' : ''}
    ${itens ? `<ul class="pts">${itens}</ul>` : `<p>O roteiro sai pronto do Regenera: abra a área, entre na aba <b>Campo</b> e toque em <b>Montar o roteiro de campo</b>. Mande o link para o celular e toque nele.</p>`}
    <fieldset style="margin-top:16px"><label class="rot" for="cola">Cole aqui o link do roteiro</label><input id="cola" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="geohorus.com/regeneracao/campo.html#r=…"></fieldset>
    <div class="lin"><label class="bt cam">Ou abra o arquivo do roteiro<input type="file" id="arq" accept=".json,application/json,text/plain,application/octet-stream"></label></div>
    <p class="nota ${pronto ? 'bem' : ''}" id="offline">${pronto ? 'Esta página já abre sem internet neste aparelho.' : 'Espere esta faixa ficar verde antes de sair: ela avisa quando a página já abre sem internet.'}</p>
    <h2>Antes de sair de casa</h2>
    <p>Abra o roteiro uma vez com internet, permita a localização e carregue a bateria. No iPhone, toque em Compartilhar e em <b>Adicionar à Tela de Início</b> e abra sempre por ali, colando o link do roteiro: o Safari pode apagar os dados de páginas que ficam dias sem uso.</p>
    <p class="peq">O roteiro, as anotações e as fotos ficam só neste aparelho até você enviar. <a href="./">Ir para o Regenera</a></p>`);
  $('cola').oninput = async e => { const m = e.target.value.match(/#r=([\w-]+)/); if (!m) return; try { await receberRoteiro(await Campo.doLink(m[1])); } catch (x) { avisar('Não consegui abrir: ' + x.message + '.'); } };
  $('arq').onchange = async e => { const f = e.target.files[0]; e.target.value = ''; if (!f) return; try { if (f.size > 12e6) throw new Error('o arquivo é grande demais para ser um roteiro'); let j; try { j = JSON.parse(await f.text()); } catch (x) { throw new Error('este arquivo não é um roteiro de campo do Regenera'); } await receberRoteiro(Campo.limparRoteiro(j)); } catch (x) { avisar('Não consegui abrir: ' + x.message + '.'); } };
}
async function semRede() { try { if (!('serviceWorker' in navigator)) return false; const ks = await caches.keys(); if (!ks.some(k => k.startsWith('regenera-campo-'))) return false; return !!(await caches.match('campo.html')) && !!(await caches.match('campo-20261225.js')); } catch (e) { return false; } }

const distTxt = m => m < 1000 ? nf(m) + ' m' : nf(m / 1000, 1) + ' km';
function ordem() { const g = gps; return [...ida.pontos].sort((a, b) => a.feito - b.feito || (g ? Campo.ate(g, a).m - Campo.ate(g, b).m : 0)); }
function linhaPonto(p) { const a = gps && !p.feito ? Campo.ate(gps, p) : null, n = fotos.filter(f => f.ponto === p.id).length, mexido = !p.feito && Object.keys(p.d).length;
  return `<li><button type="button" data-p="${p.id}"><span class="sel" style="background:${F[p.tipo].cor}">${p.id}</span><span class="m"><b>${esc(p.titulo || F[p.tipo].n)}</b><small>${mexido ? 'Começado, falta concluir. ' : ''}${esc(p.livre ? (Campo.linhas(p, ida.modo)[0] || ['', 'registrado por você'])[1] : p.porque)}${n ? ` ${n} foto${n > 1 ? 's' : ''}.` : ''}</small></span><span class="d${p.feito ? ' ok' : ''}">${p.feito ? '✓ feito' : a ? distTxt(a.m) + '<br>' + Campo.rumo(a.az) : ''}</span></button></li>`; }
function cartaoProximo() {
  const p = ordem().find(x => !x.feito); if (!p) return '<p class="nota bem">Todos os pontos do roteiro foram feitos. Responda às perguntas da área e envie a coleta.</p>';
  const a = gps ? Campo.ate(gps, p) : null, gira = a ? a.az - (norte || 0) : 0;
  return `<div class="prox"><svg width="52" height="52" viewBox="0 0 52 52" aria-hidden="true"><circle cx="26" cy="26" r="24" fill="#E3EEEC"/>${a ? `<path d="M26 7 38 41 26 34 14 41Z" fill="#0B3439" transform="rotate(${gira.toFixed(0)} 26 26)"/>` : ''}</svg><b>Próximo: ${p.id}, ${esc((p.titulo || F[p.tipo].n).toLowerCase())}</b><span>${a ? `${distTxt(a.m)} para ${Campo.rumo(a.az)}` : 'Esperando o GPS para dizer a distância.'}</span><div class="lin"><button type="button" class="forte" data-p="${p.id}">Abrir ficha ${p.id}</button></div></div>`;
}
function telaIda() {
  const r = Campo.resumo(ida), q = rot.perguntas.length, qf = rot.perguntas.filter(([id]) => ida.perguntas[id]).length;
  pintar(`<h1>${esc(ida.nome)}</h1><p class="peq">${nf(ida.areaHa, 1)} ha. ${ida.pontos.filter(p => p.feito).length} de ${ida.pontos.length} pontos feitos, ${fotos.length} foto${fotos.length === 1 ? '' : 's'}.</p>
    <p class="nota" id="semlista" ${!rot.uf || rot.especies.length ? 'hidden' : ''}>Falta baixar a lista de espécies do estado. Fique com internet mais um instante.</p>
    <div id="prox">${cartaoProximo()}</div>
    <div id="mapa"></div>${rot.fundo ? `<div class="leg">${rot.fundo.leg.map(([, c, t]) => `<span><i style="background:${c}"></i>${esc(t)}</span>`).join('')}</div>` : ''}
    <div class="lin"><button type="button" data-t="passos">Caminhada: o que cobre o chão${r.passos ? ` (${r.passos} passos)` : ''}</button><button type="button" data-t="perguntas">Perguntas da área (${qf} de ${q})</button></div>
    <h2>Pontos do roteiro</h2><ul class="pts" id="lista">${ordem().map(linhaPonto).join('')}</ul>`,
  { titulo: ida.nome, volta: '#', pe: '<button type="button" class="lima" data-t="novo">+ Registrar o que vi aqui</button><button type="button" class="forte" data-t="fim">Enviar</button>' });
  criarMapa($('mapa')); let t = 0;
  aoMover = () => { if (mapaAtual) mapaAtual.desenhar(); if (Date.now() - t < 2500) return; t = Date.now(); if ($('prox') && !$('prox').contains(document.activeElement)) $('prox').innerHTML = cartaoProximo(); if ($('lista') && !$('lista').contains(document.activeElement)) $('lista').innerHTML = ordem().map(linhaPonto).join(''); };
}
function telaNovo() {
  novoEm = null; const onde = () => novoEm || gpsBom();
  const T = [['agua', 'Nascente, riacho ou brejo'], ['erosao', 'Erosão'], ['solo', 'Ponto de solo'], ['achado', 'Gado, fogo, formigueiro, invasora, árvore para semente…'], ['conferir', 'O satélite errou aqui'], ['foto', 'Quatro fotos do lugar'], ['mata', 'Mata de referência']];
  const txt = () => novoEm ? 'Vai ficar na cruz vermelha que você marcou.' : gpsBom() ? `Vai ficar onde você está agora (±${Math.round(gps.prec)} m). Viu de longe? Toque no lugar certo no mapa.` : 'Ainda sem GPS. Toque no mapa para marcar o lugar.';
  pintar(`<h1>O que você viu?</h1><p id="onde">${txt()}</p><div id="mapa"></div><div class="ops">${T.map(([k, n]) => `<button type="button" data-novo="${k}">${n}</button>`).join('')}</div>`, { titulo: 'Registrar', volta: '' });
  criarMapa($('mapa'), { marca: onde, toque: l => { novoEm = { ...l, prec: null }; $('onde').textContent = txt(); mapaAtual.desenhar(); } });
  aoMover = () => { if (mapaAtual) mapaAtual.desenhar(); if ($('onde')) $('onde').textContent = txt(); };
}
function criarPonto(tipo) {
  const l = novoEm || gpsBom(); if (!l) return avisar('Ainda sem GPS. Toque no mapa para marcar o lugar.');
  if (ida.pontos.length >= Campo.LIM.pontos) return avisar('Já são muitos pontos nesta ida. Envie a coleta e abra outro roteiro.');
  const n = Math.max(0, ...ida.pontos.filter(p => /^A\d+$/.test(p.id)).map(p => +p.id.slice(1))) + 1;
  ida.pontos.push({ id: 'A' + n, tipo, lat: +l.lat.toFixed(7), lng: +l.lng.toFixed(7), titulo: F[tipo].n, porque: '', livre: true, feito: false, d: {}, ...(novoEm ? {} : { medido: { lat: l.lat, lng: l.lng, prec: l.prec } }), hora: new Date().toISOString() });
  salvar(); location.replace('#ida=' + ida.id + '&p=A' + n);
}

// ---------- ficha de um ponto ----------
function campoHTML(c, p) {
  const v = p.d[c.id], aj = c.aj ? `<p class="aj" id="aj-${c.id}">${esc(c.aj)}</p>` : '', L = t => `<fieldset><legend>${esc(c.t)}</legend>${aj}${t}</fieldset>`;
  if (c.k === 'op') return L(`<div class="ops${c.ops.every(([, n]) => n.length < 15) ? ' dois' : ''}">${c.ops.map(([o, n]) => `<button type="button" data-op="${c.id}" data-v="${o}" aria-pressed="${v === o}">${esc(n)}</button>`).join('')}</div>`);
  if (c.k === 'num' || c.k === 'pct') return L(`<div class="con"><button type="button" data-mais="${c.id}" data-d="${-(c.k === 'pct' ? 5 : c.passo || 1)}" aria-label="Menos">−</button><input id="n-${c.id}" data-num="${c.id}" inputmode="decimal" autocomplete="off" value="${v === undefined ? '' : String(v).replace('.', ',')}" placeholder="${c.k === 'pct' ? '%' : c.un || 'nº'}" aria-label="${esc(c.t)}"><button type="button" data-mais="${c.id}" data-d="${c.k === 'pct' ? 5 : c.passo || 1}" aria-label="Mais">+</button></div>${c.k === 'pct' ? `<div class="pcs">${[0, 10, 25, 50, 75, 100].map(x => `<button type="button" data-pc="${c.id}" data-v="${x}">${x}%</button>`).join('')}</div>` : ''}`);
  if (c.k === 'txt') return `<fieldset><label class="rot" for="t-${c.id}">${esc(c.t)}</label>${aj}${c.curto ? `<input id="t-${c.id}" data-txt="${c.id}" maxlength="90" autocomplete="off" value="${esc(v || '')}">` : `<textarea id="t-${c.id}" data-txt="${c.id}" maxlength="1500">${esc(v || '')}</textarea>`}</fieldset>`;
  if (c.k === 'esp') return `<fieldset><label class="rot" for="esp-in">${esc(c.t)}</label>${aj}<input id="esp-in" autocomplete="off" placeholder="nome popular ou científico"><div class="sug" id="esp-sug"></div><ul class="esp" id="esp-l">${espHTML(v)}</ul></fieldset>`;
  if (c.k === 'dres') { const Q = v || [], q = Campo.dresAmostra(Q); return L(`${Q.map((x, i) => { const n = Campo.dresCamada(x); return `<div class="cam-dres"><b>Camada ${i + 1}${n ? `: nota ${n}` : ''}</b><span class="rot">Espessura, em cm</span><div class="con"><button type="button" data-cm="${i}" data-d="-1" aria-label="Menos">−</button><input data-cmv="${i}" inputmode="numeric" value="${x.cm ?? ''}" aria-label="Espessura da camada ${i + 1} em centímetros"><button type="button" data-cm="${i}" data-d="1" aria-label="Mais">+</button></div>
      <span class="rot">Há sinais de solo estragado? Raiz torta ou achatada, torrão liso e anguloso, terra virando pó</span><div class="ops dois">${[['s', 'sim'], ['n', 'não']].map(([o, n]) => `<button type="button" data-dres="${i}" data-c="deg" data-v="${o}" aria-pressed="${x.deg === o}">${n}</button>`).join('')}</div>
      ${x.deg ? `<span class="rot">${x.deg === 'n' ? 'Quanto do volume são torrões bons, de 1 a 4 cm?' : 'Quanto do volume é torrão maior que 7 cm ou terra menor que 1 cm?'}</span><div class="ops">${Campo.DRES_AG.map(([o, n]) => `<button type="button" data-dres="${i}" data-c="ag" data-v="${o}" aria-pressed="${x.ag === o}">${n}</button>`).join('')}</div>` : ''}</div>`; }).join('')}
      ${q !== null ? `<p class="nota ${q >= 3 ? 'bem' : ''}">Estrutura ${Campo.dresNome(q)}: ${nf(q, 1)} de 6.${p.d.umid && p.d.umid !== 'friavel' ? ' Atenção: com o solo assim, a nota pode enganar.' : ''}</p>` : ''}
      <div class="lin">${Q.length < 3 ? `<button type="button" data-cam="+">${Q.length ? 'Tem outra camada' : 'Avaliar a estrutura'}</button>` : ''}${Q.length ? '<button type="button" data-cam="-">Tirar a última</button>' : ''}</div>`); }
  if (c.k === 'lab') { const o = v || {}; return L([['a', '0 a 20 cm', '0-20'], ['b', '20 a 40 cm', '20-40']].map(([k, n, e]) => `<span class="rot" style="margin-top:8px">Porções de ${n}</span><div class="con"><button type="button" data-lab="${k}" data-d="-1" aria-label="Menos">−</button><input data-labv="${k}" inputmode="numeric" value="${o[k] ?? ''}" aria-label="Porções de ${n}"><button type="button" data-lab="${k}" data-d="1" aria-label="Mais">+</button></div>${o[k] ? `<p class="aj">${o[k] < 10 ? `Faltam ${10 - o[k]} para o mínimo de 10. ` : ''}Escreva no saco: <b>${esc(etiqueta(p, e))}</b></p>` : ''}`).join('')); }
  if (c.k === 'quatro') return L(`<div class="lin">${[['N', 0, 'norte'], ['L', 90, 'leste'], ['S', 180, 'sul'], ['O', 270, 'oeste']].map(([s, az, n]) => { const f = fotos.find(x => x.ponto === p.id && x.leg === 'Olhando para o ' + n); return `<label class="bt cam${f ? '' : ' forte'}">${f ? '✓ ' : ''}Para o ${n}<input type="file" accept="image/*" capture="environment" data-foto="Olhando para o ${n}" data-az="${az}"></label>`; }).join('')}</div>`);
  return '';
}
const etiqueta = (p, prof) => `${ida.nome.normalize('NFD').replace(/[^A-Za-z0-9 ]/g, '').trim().split(/\s+/).map(x => x.slice(0, 4)).join('').slice(0, 12).toUpperCase() || 'AREA'}-${p.id}-${prof}`;
const espHTML = L => (L || []).map((e, i) => `<li><span style="text-align:left;font-weight:400"><b>${esc(e.nome || e.ci)}</b>${e.nome && e.ci ? `<i>${esc(e.ci)}</i>` : ''}</span><button type="button" data-en="${i}" data-d="-1" aria-label="Menos uma ou tirar ${esc(e.nome || e.ci)}">−</button><span>${e.n}</span><button type="button" data-en="${i}" data-d="1" aria-label="Mais uma ${esc(e.nome || e.ci)}">+</button></li>`).join('');
function sugestoes(p) {
  const v = $('esp-in').value.trim(), q = Campo.chave(v), el = $('esp-sug'); if (q.length < 2) { el.innerHTML = ''; return; }
  const A = []; for (const [pop, ci] of rot.especies) { const a = Campo.chave(pop), b = Campo.chave(ci), i = Math.min(a && a.startsWith(q) ? 0 : 9, b.startsWith(q) ? 0 : 9, a.includes(q) ? 1 : 9, b.includes(q) ? 2 : 9); if (i < 9) A.push([i, pop, ci]); }
  el.innerHTML = A.sort((x, y) => x[0] - y[0]).slice(0, 5).map(([, pop, ci]) => `<button type="button" data-add="${esc(pop)}" data-ci="${esc(ci)}">${pop ? esc(pop) + ' ' : ''}<i>${esc(ci)}</i></button>`).join('') + `<button type="button" data-add="${esc(v)}" data-ci="">Anotar “${esc(v)}” assim mesmo</button>`;
}
function telaPonto(p, topo = true) {
  const f = F[p.tipo], a = gps && Campo.ate(gps, p), ap = p.tipo === 'agua' ? Campo.faixaAPP(p.d) : null, FT = fotos.filter(x => x.ponto === p.id);
  pintar(`<h1>${p.id}: ${esc(p.titulo || f.n)}</h1>${p.porque ? `<p>${esc(p.porque)}</p>` : ''}${p.classe && ['parcela', 'conferir'].includes(p.tipo) ? `<p class="nota">O satélite diz: <b>${Campo.CLASSES[p.classe]}</b>.</p>` : ''}
    <p class="peq" id="dist">${distPonto(p, a)}</p>
    ${p.tipo === 'parcela' ? `<p class="peq">${ida.modo === 'cbrn' ? 'Parcela de 25 × 4 m: estique a trena de 25 m pelo meio.' : `Parcela de ${nf(ida.parcela.w)} × ${nf(ida.parcela.l)} m, lado maior no sentido norte-sul. Os quadrados R3, R2 e R1 ficam no canto sudoeste.`}</p>` : ''}
    ${f.campos.filter(c => Campo.visivel(c, p.d, ida.modo)).map(c => campoHTML(c, p)).join('')}
    ${ap ? `<p class="nota ${ap.m ? 'bem' : ''}">${esc(ap.t)} <span class="peq">Regra geral da Lei 12.651/2012.</span></p>` : ''}
    <h2>Fotos</h2><div class="fts">${FT.map(x => `<figure><img src="${urlFoto(x)}" alt="${esc(x.leg || 'Foto do ponto ' + p.id)}"><button type="button" data-tirar="${x.id}" aria-label="Apagar esta foto">✕</button><figcaption>${esc(x.leg || '')}${!x.leg && x.az != null ? 'Para ' + Campo.rumo(x.az) : ''}</figcaption></figure>`).join('')}</div>
    <label class="bt cam cheio">Tirar foto<input type="file" accept="image/*" capture="environment" data-foto=""></label>
    ${p.livre ? '<div class="lin" style="margin-top:20px"><button type="button" data-apagar="1">Apagar este registro</button></div>' : ''}`,
  { titulo: ida.nome, volta: '', topo, pe: `<button type="button" class="forte" data-ok="1">${p.feito ? 'Voltar ao roteiro' : 'Concluir ' + p.id}</button>` });
  aoMover = () => { const d = $('dist'); if (d) d.innerHTML = distPonto(p, Campo.ate(gps, p)); };
  const E = $('esp-in'); if (E) { E.oninput = () => sugestoes(p); E.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); const b = $('esp-sug').querySelector('button'); if (b) b.click(); } }; }
}
function distPonto(p, a) { const m = p.medido ? ` Posição gravada${p.medido.prec != null ? ` (±${Math.round(p.medido.prec)} m)` : ''}.` : ''; if (!a) return 'Esperando o GPS.' + m; return (a.m <= Math.max(12, gps.prec) ? '<b>Você está no ponto.</b>' : `Você está a <b>${distTxt(a.m)}</b> do ponto. Ele fica para ${Campo.rumo(a.az)}.`) + m; }
const pontoAberto = () => ida && ida.pontos.find(p => p.id === par().get('p'));
function mudou(p) { if (!p.medido && gpsBom() && Campo.ate(gps, p).m < 60) p.medido = { lat: gps.lat, lng: gps.lng, prec: gps.prec }; if (!p.hora) p.hora = new Date().toISOString(); salvar(); }
function redesenhar(p) { const y = scrollY, foco = document.activeElement && document.activeElement.closest('[data-op],[data-dres],[data-cam],[data-cm],[data-lab]'), k = foco && Object.entries(foco.dataset).map(([a, v]) => `[data-${a}="${CSS.escape(v)}"]`).join(''); telaPonto(p, false); scrollTo(0, y); const n = k && $('tela').querySelector(k); if (n) n.focus({ preventScroll: true }); }

// ---------- caminhada da ponta da bota ----------
function telaPassos(topo = true) {
  const r = Campo.resumo(ida), N = k => ida.passos.filter(p => p.t === k).length;
  pintar(`<h1>O que cobre o chão?</h1><p>Ande em linha reta pela área. A cada passo, olhe a ponta da bota e toque no que está embaixo dela.</p>
    <div class="pes">${Object.entries(Campo.PASSOS).map(([k, n]) => `<button type="button" data-passo="${k}"><b>${N(k)}</b>${n}</button>`).join('')}</div>
    <p style="margin-top:16px"><b>${r.passos} passo${r.passos === 1 ? '' : 's'}.</b> ${r.pc ? `Nativa ${r.pc.n}%, invasora ${r.pc.i}%, palha ${r.pc.p}%, solo exposto ${r.pc.e}%.` : ''} ${r.passos < 30 ? 'A partir de 30 passos a conta entra no diagnóstico.' : ''}</p>
    <div class="lin"><button type="button" data-desf="1" ${r.passos ? '' : 'disabled'}>Desfazer o último</button></div>
    <p class="peq">Quanto mais passos e mais cantos da área, melhor. Método da ponta da bota, do roteiro da Embrapa (Documentos 373). O mínimo de 30 é parâmetro desta ferramenta.</p>`, { titulo: ida.nome, volta: '', topo, pe: '<button type="button" class="forte" data-volta="1">Pronto</button>' });
  aoMover = () => {};
}
function telaPerguntas(topo = true) {
  pintar(`<h1>Perguntas da área</h1><p>Vale para a área toda. Responda no fim da visita, ou pergunte a quem mora perto. O que não souber, deixe em branco.</p>
    ${rot.perguntas.map(([id, t, ops]) => `<fieldset><legend>${esc(t)}</legend><div class="ops${ops.every(o => o[1].length < 15) ? ' dois' : ''}">${ops.map(([v, n]) => `<button type="button" data-perg="${id}" data-v="${esc(v)}" aria-pressed="${ida.perguntas[id] === v}">${esc(n)}</button>`).join('')}</div></fieldset>`).join('')}`, { titulo: ida.nome, volta: '', topo, pe: '<button type="button" class="forte" data-volta="1">Pronto</button>' });
  aoMover = () => {};
}
function telaFim() {
  const r = Campo.resumo(ida), falta = ida.pontos.filter(p => !p.feito), L = [['Pontos feitos', `${ida.pontos.length - falta.length} de ${ida.pontos.length}`], ['Fotos', fotos.length]];
  if (r.reg !== null) L.push(['Regenerantes nativos por hectare', `${nf(r.reg)} (média de ${r.nPar} parcela${r.nPar > 1 ? 's' : ''})`]); if (r.esp) L.push(['Espécies nativas anotadas', r.esp]); if (r.inv !== null) L.push(['Capim e invasoras', r.inv + '%']); if (r.cob !== null) L.push(['Chão com planta nativa', r.cob + '%']);
  if (r.solo && r.solo.dres) L.push(['Estrutura do solo', `${nf(r.solo.dres, 1)} de 6, ${Campo.dresNome(r.solo.dres)}`]); if (r.sat) L.push(['Acerto do satélite', `${r.sat.ok} de ${r.sat.n} pontos`]);
  pintar(`<h1>Enviar a coleta</h1>${falta.length ? `<p class="nota">Ainda ${falta.length === 1 ? 'falta' : 'faltam'} ${falta.map(p => p.id).slice(0, 12).join(', ')}${falta.length > 12 ? ` e mais ${falta.length - 12}` : ''}. Você pode enviar assim mesmo e completar depois.</p>` : ''}
    <table>${L.map(([a, b]) => `<tr><th scope="row">${a}</th><td>${esc(b)}</td></tr>`).join('')}</table>
    <fieldset><label class="rot" for="quem">Quem fez a visita (opcional)</label><input id="quem" maxlength="80" autocomplete="name" value="${esc(ida.quem)}"></fieldset>
    <button type="button" class="forte cheio" id="mandar">Gerar o arquivo da coleta</button><p class="peq" style="margin-top:8px" id="mandar-t" role="status">Um arquivo só, com as fichas e as fotos. Mande para o computador por WhatsApp (como documento), e-mail ou Drive. No Regenera: aba Campo, <b>Receber a coleta</b>.</p>
    <h2>Vai continuar neste aparelho?</h2><p>Se o projeto está neste mesmo navegador, a coleta já entra direto.</p><a class="bt cheio" style="text-decoration:none" href="./#coleta=${esc(ida.id)}">Levar para o projeto</a>
    <h2>Liberar espaço</h2><button type="button" id="limpar">Apagar esta ida do aparelho</button><p class="peq" style="margin-top:8px">Só depois de conferir a coleta no Regenera.</p>`, { titulo: ida.nome, volta: '' });
  aoMover = () => {}; $('quem').oninput = e => { ida.quem = e.target.value.slice(0, 80); salvar(); };
  let pronto = null; $('mandar').onclick = async e => { const b = e.currentTarget, m = $('mandar-t');
    if (pronto) { try { await navigator.share({ files: [pronto], title: 'Coleta de campo: ' + ida.nome }); } catch (x) { if (x.name !== 'AbortError') baixar(pronto); } return; }
    b.disabled = true; b.textContent = 'Juntando as fotos…'; try { const a = await arquivo(); let pode = false; try { pode = !!(navigator.canShare && navigator.canShare({ files: [a] })); } catch (x) { /* não compartilha arquivo */ }
      if (pode) { pronto = a; b.textContent = 'Compartilhar o arquivo'; m.textContent = `Pronto: ${a.name}, ${nf(a.size / 1e6, 1)} MB.`; } else { baixar(a); b.textContent = 'Baixar de novo'; m.textContent = `Salvo na pasta Downloads: ${a.name}, ${nf(a.size / 1e6, 1)} MB. Mande esse arquivo para o computador.`; } }
    catch (x) { b.textContent = 'Tentar de novo'; avisar('Não consegui montar o arquivo: ' + x.message + '.'); } b.disabled = false; };
  let certeza = false; $('limpar').onclick = async e => { if (!certeza) { certeza = true; e.currentTarget.textContent = 'Toque de novo para apagar fichas e fotos'; return; } const id = ida.id; clearTimeout(tSalvar); tSalvar = null; ida = null; for (const f of fotos) await Campo.apagar('fotos', f.id); await Campo.apagar('coletas', id); await Campo.apagar('roteiros', id); fotos = []; location.hash = ''; };
}
const baixar = a => { const l = document.createElement('a'); l.href = URL.createObjectURL(a); l.download = a.name; document.body.appendChild(l); l.click(); setTimeout(() => { URL.revokeObjectURL(l.href); l.remove(); }, 4000); };
async function arquivo() {   // zip: coleta.json (para o Regenera), pontos.geojson (QGIS), pontos.csv (Excel) e as fotos
  ida.fim = new Date().toISOString(); await gravar(); const e = new TextEncoder(), A = [], metas = [], cont = {};
  for (const f of fotos) { const k = f.ponto || 'area', n = cont[k] = (cont[k] || 0) + 1, arq = `fotos/${k}_${String(n).padStart(2, '0')}.jpg`; metas.push({ ...f, blob: undefined, mini: undefined, ida: undefined, arq }); A.push([arq, new Uint8Array(await f.blob.arrayBuffer())]); }
  const c = Campo.limparColeta({ ...ida, fotos: metas }), feitos = c.pontos.filter(p => p.feito || Object.keys(p.d).length), P = p => p.medido || p;
  const g = { type: 'FeatureCollection', features: feitos.map(p => ({ type: 'Feature', geometry: { type: 'Point', coordinates: [P(p).lng, P(p).lat] }, properties: { ponto: p.id, tipo: F[p.tipo].n, hora: p.hora || null, precisao_m: p.medido ? p.medido.prec : null, satelite: p.classe ? Campo.CLASSES[p.classe] : null, ...Object.fromEntries(Campo.linhas(p, c.modo)), fotos: metas.filter(f => f.ponto === p.id).map(f => f.arq).join(', ') } })) };
  // célula que começa com = + - @ viraria fórmula no Excel
  const cel = v => { let s = String(v ?? '').replace(/"/g, '""'); if (/^[=+@\t]|^-(?!\d)/.test(s)) s = "'" + s; return `"${s}"`; };
  const csv = '\ufeff' + [['ponto', 'tipo', 'latitude', 'longitude', 'precisao_m', 'hora', 'pergunta', 'resposta'], ...feitos.flatMap(p => (Campo.linhas(p, c.modo).length ? Campo.linhas(p, c.modo) : [['', '']]).map(([q, r]) => [p.id, F[p.tipo].n, P(p).lat.toFixed(6), P(p).lng.toFixed(6), p.medido && p.medido.prec != null ? Math.round(p.medido.prec) : '', p.hora ? new Date(p.hora).toLocaleString('pt-BR') : '', q, r]))].map(l => l.map(cel).join(';')).join('\r\n');
  const z = Campo.zip([['coleta.json', e.encode(JSON.stringify(c))], ['pontos.geojson', e.encode(JSON.stringify(g))], ['pontos.csv', e.encode(csv)], ...A]);
  const nome = ida.nome.normalize('NFD').replace(/[^\w]+/g, '-').replace(/^-|-$/g, '').slice(0, 40).toLowerCase() || 'area';
  return new File([z], `coleta-${nome}-${new Date().toLocaleDateString('sv-SE')}.zip`, { type: 'application/zip' });
}

// ---------- fotos ----------
async function reduzir(arq, lado, q) { const b = await createImageBitmap(arq), k = Math.min(1, lado / Math.max(b.width, b.height)), c = document.createElement('canvas'); c.width = Math.round(b.width * k); c.height = Math.round(b.height * k); c.getContext('2d').drawImage(b, 0, 0, c.width, c.height); b.close && b.close(); return new Promise((ok, no) => c.toBlob(x => x ? ok(x) : no(new Error('foto não lida')), 'image/jpeg', q)); }
let rumoClique = null;
async function receberFoto(inp) {
  const arq = inp.files[0], p = pontoAberto(), leg = inp.dataset.foto || '', azf = inp.dataset.az; inp.value = ''; if (!arq || !p) return;
  if (fotos.length >= Campo.LIM.fotos) return avisar(`Já são ${Campo.LIM.fotos} fotos nesta ida. Envie a coleta antes de continuar.`);
  try {
    const [blob, mini] = [await reduzir(arq, 1600, .82), await reduzir(arq, 320, .7)], g = gpsBom(), l = g || p.medido || null;
    const f = { id: 'f' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7), ida: ida.id, ponto: p.id, leg, blob, mini, data: new Date().toISOString(), lat: l ? l.lat : p.lat, lng: l ? l.lng : p.lng, prec: l ? l.prec : null, az: azf !== undefined ? +azf : rumoClique, azFonte: azf !== undefined ? 'direção pedida na ficha' : rumoClique != null ? 'bússola do aparelho (norte magnético, aproximado)' : '' };
    if (leg) for (const v of fotos.filter(x => x.ponto === p.id && x.leg === leg)) { await Campo.apagar('fotos', v.id); fotos = fotos.filter(x => x !== v); }
    await Campo.por('fotos', f); fotos.push(f); mudou(p); redesenhar(p);
  } catch (e) { avisar('Não consegui guardar a foto: ' + (/quota/i.test(e.name) ? 'acabou o espaço do aparelho' : e.message) + '.'); }
}

// ---------- toques ----------
const passoNum = (v, d, max) => { const x = Math.round(((v ?? 0) + d) * 10) / 10; return Math.max(0, Math.min(max, x)); };
const lerNum = s => { s = s.trim().replace(',', '.'); return s === '' ? null : Number.isFinite(+s) ? +s : NaN; };
document.addEventListener('click', async e => {
  const b = e.target.closest('button,label.cam'); if (!b) return; const D = b.dataset;
  if (b.matches('label.cam')) { ligarBussola(); rumoClique = norte; return; }
  if (D.ida) { location.hash = '#ida=' + D.ida; ligarBussola(); return; }
  if (!ida) return; if (D.p) return ir('p=' + D.p); if (D.t) return ir('t=' + D.t); if (D.novo) return criarPonto(D.novo); if (D.volta) return ir('');
  if (D.passo) { const g = gpsBom(); if (ida.passos.length < Campo.LIM.passos) ida.passos.push({ t: D.passo, ...(g ? { lat: +g.lat.toFixed(6), lng: +g.lng.toFixed(6) } : {}) }); if (navigator.vibrate) navigator.vibrate(15); salvar(); telaPassos(false); const n = $('tela').querySelector(`[data-passo="${D.passo}"]`); if (n) n.focus({ preventScroll: true }); return; }
  if (D.desf) { ida.passos.pop(); salvar(); return telaPassos(false); }
  if (D.perg) { if (ida.perguntas[D.perg] === D.v) delete ida.perguntas[D.perg]; else ida.perguntas[D.perg] = D.v; salvar(); $('tela').querySelectorAll(`[data-perg="${D.perg}"]`).forEach(x => x.setAttribute('aria-pressed', ida.perguntas[D.perg] === x.dataset.v)); return; }
  const p = pontoAberto(); if (!p) return; const campo = id => F[p.tipo].campos.find(c => c.id === id);
  if (D.op) { if (p.d[D.op] === D.v) delete p.d[D.op]; else p.d[D.op] = D.v; for (const c of F[p.tipo].campos) if (!Campo.visivel(c, p.d, ida.modo)) delete p.d[c.id]; mudou(p); return redesenhar(p); }
  if (D.mais || D.pc) { const id = D.mais || D.pc, c = campo(id), v = D.pc ? +D.v : passoNum(p.d[id], +D.d, c.k === 'pct' ? 100 : c.max || 1e5); p.d[id] = v; $('n-' + id).value = String(v).replace('.', ','); mudou(p); return; }
  if (D.add !== undefined) { const L = p.d.especies = p.d.especies || [], k = Campo.chave(D.ci || D.add), j = L.find(x => Campo.chave(x.ci || x.nome) === k); if (j) j.n++; else if (L.length < Campo.LIM.especies) L.push({ nome: D.add, ci: D.ci, n: 1 }); $('esp-l').innerHTML = espHTML(L); $('esp-in').value = ''; $('esp-sug').innerHTML = ''; $('esp-in').focus(); mudou(p); return; }
  if (D.en) { const L = p.d.especies, x = L[+D.en]; x.n += +D.d; if (x.n < 1) L.splice(+D.en, 1); if (!L.length) delete p.d.especies; $('esp-l').innerHTML = espHTML(p.d.especies); mudou(p); return; }
  if (D.cam) { const L = p.d.dres = p.d.dres || []; if (D.cam === '+') L.push({ cm: Math.max(1, 25 - L.reduce((s, x) => s + (x.cm || 0), 0)), deg: '', ag: '' }); else L.pop(); if (!L.length) delete p.d.dres; mudou(p); return redesenhar(p); }
  if (D.cm) { const x = p.d.dres[+D.cm]; x.cm = Math.max(1, Math.min(25, (x.cm || 0) + +D.d)); mudou(p); return redesenhar(p); }
  if (D.dres) { const x = p.d.dres[+D.dres]; if (D.c === 'deg' && x.deg !== D.v) x.ag = ''; x[D.c] = D.v; mudou(p); return redesenhar(p); }
  if (D.lab) { const o = p.d.lab = p.d.lab || {}; o[D.lab] = passoNum(o[D.lab], +D.d, 60); if (!o[D.lab]) delete o[D.lab]; if (!Object.keys(o).length) delete p.d.lab; mudou(p); return redesenhar(p); }
  if (D.tirar) { if (!b.classList.contains('certeza')) { b.classList.add('certeza'); b.textContent = '?'; b.setAttribute('aria-label', 'Toque de novo para apagar a foto'); return; } await Campo.apagar('fotos', D.tirar); fotos = fotos.filter(f => f.id !== D.tirar); return redesenhar(p); }
  if (D.apagar) { if (!b.classList.contains('certeza')) { b.classList.add('certeza'); b.textContent = 'Toque de novo para apagar'; return; } for (const f of fotos.filter(x => x.ponto === p.id)) await Campo.apagar('fotos', f.id); fotos = fotos.filter(x => x.ponto !== p.id); ida.pontos = ida.pontos.filter(x => x !== p); salvar(); return ir(''); }
  if (D.ok) { if (!p.feito) { if (!Object.keys(p.d).length && !fotos.some(f => f.ponto === p.id)) return avisar('A ficha está vazia. Marque ao menos uma resposta ou tire uma foto.'); mudou(p); p.feito = true; p.hora = new Date().toISOString(); await gravar(); } return ir(''); }
});
document.addEventListener('input', e => {
  const t = e.target, p = ida && pontoAberto(); if (!p) return; const D = t.dataset, bad = r => t.setAttribute('aria-invalid', r);
  if (D.num) { const c = F[p.tipo].campos.find(x => x.id === D.num), v = lerNum(t.value), ok = v === null || (Number.isFinite(v) && v >= 0 && v <= (c.k === 'pct' ? 100 : c.max || 1e5)); bad(!ok); if (v === null) delete p.d[D.num]; else if (ok) p.d[D.num] = v; mudou(p); }
  else if (D.txt) { if (t.value.trim()) p.d[D.txt] = t.value; else delete p.d[D.txt]; mudou(p); }
  else if (D.cmv) { const v = lerNum(t.value); if (v >= 1 && v <= 25) { p.d.dres[+D.cmv].cm = v; mudou(p); } }
  else if (D.labv) { const v = lerNum(t.value), o = p.d.lab = p.d.lab || {}; if (v >= 1 && v <= 60) o[D.labv] = Math.round(v); else delete o[D.labv]; mudou(p); }
});
document.addEventListener('change', e => { if (e.target.matches('input[type=file][data-foto]')) receberFoto(e.target); });

// ---------- início ----------
if ('serviceWorker' in navigator && window.isSecureContext) navigator.serviceWorker.register('campo-sw.js', { scope: 'campo.html', updateViaCache: 'none' }).then(() => { let n = 0; const t = setInterval(async () => { const el = $('offline'); if (await semRede()) { clearInterval(t); if (el) { el.className = 'nota bem'; el.textContent = 'Esta página já abre sem internet neste aparelho.'; } } else if (++n > 30) clearInterval(t); }, 1000); }).catch(() => {});
abrir();
