/* Onde restaurar em Alagoas · GEO HORUS
   Lê os critérios já calculados (dados/*.webp, um pixel ≈ 110 m com a média dos pixels de 28 m),
   soma com os pesos escolhidos e pinta o mapa no próprio navegador.
   Segurança: todo texto vindo de arquivo entra por textContent; links só http(s). */
(() => {
'use strict';
const D = 'dados/';
const PESOS = [
  {k: 'agua', n: 'Água', d: 'APP de rio e nascente e faixa até 300 m do rio'},
  {k: 'bio', n: 'Biodiversidade', d: 'perto da mata, pontes entre fragmentos e áreas prioritárias do MMA'},
  {k: 'solo', n: 'Solo', d: 'declividade: quanto mais inclinado, mais erosão'},
  {k: 'soc', n: 'Comunidades', d: 'até 5 km de assentamentos, quilombos e terras indígenas'}];
const CEN = [
  {n: 'Equilibrado', w: {agua: 35, bio: 35, solo: 20, soc: 10}},
  {n: 'Água primeiro', w: {agua: 70, bio: 15, solo: 15, soc: 0}},
  {n: 'Corredores de mata', w: {agua: 15, bio: 70, solo: 10, soc: 5}},
  {n: 'Solo e erosão', w: {agua: 20, bio: 10, solo: 70, soc: 0}},
  {n: 'Comunidades', w: {agua: 25, bio: 20, solo: 10, soc: 45}}];
const BIOMA = ['', 'Mata Atlântica', 'Caatinga'];
const $ = id => document.getElementById(id);
const fmtHa = v => v >= 1e6 ? (v / 1e6).toLocaleString('pt-BR', {maximumFractionDigits: 2}) + ' milhão de ha'
  : v >= 1e4 ? Math.round(v / 1e3).toLocaleString('pt-BR') + ' mil ha' : Math.round(v).toLocaleString('pt-BR') + ' ha';
const fmtN = v => Math.round(v).toLocaleString('pt-BR');
const norm = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[’`´]/g, "'").toLowerCase().trim();
const okLink = u => /^https?:\/\//i.test(String(u || '')) ? String(u) : null;
function el(tag, props, kids) {
  const e = document.createElement(tag);
  if (props) for (const [k, v] of Object.entries(props)) {
    if (k === 'text') e.textContent = v; else if (k === 'cls') e.className = v; else e.setAttribute(k, v);
  }
  for (const k of [].concat(kids || [])) if (k != null) e.append(k);
  return e;
}
function hoje() { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; }

let w = {...CEN[0].w}, corte = 20, R, G, Wd, Hd, N, HA_WK;
let cand, ag, bi, so, sc, mun, app, flor, cls, munInfo, editais = [], listas = {}, camadas, map, overlay;
let altaHa = [], mostrarTodos = false;

/* ---------- carga com progresso ---------- */
const recebido = {};
function prog() { $('prog').textContent = (Object.values(recebido).reduce((a, b) => a + b, 0) / 1048576).toFixed(1) + ' MB recebidos'; }
async function baixar(url) {
  // na página montada (montar.py) os dados vêm dentro do próprio HTML, em base64
  const emb = document.getElementById('dado:' + url);
  if (emb) { const b = atob(emb.textContent), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); emb.remove(); return new Blob([u]); }
  let r;
  for (let t = 0; t < 4; t++) {          // tenta de novo se o servidor recusar de primeira
    r = await fetch(url, {credentials: 'same-origin', cache: t ? 'reload' : 'default'});
    if (r.ok) break;
    await new Promise(ok => setTimeout(ok, 600 * (t + 1)));
  }
  if (!r.ok) throw new Error(url + ' ' + r.status);
  const rd = r.body.getReader(), partes = [];
  recebido[url] = 0;
  for (;;) { const {done, value} = await rd.read(); if (done) break; partes.push(value); recebido[url] += value.length; prog(); }
  return new Blob(partes);
}
async function pixels(url) {
  const blob = await baixar(url);
  const bmp = await createImageBitmap(blob, {premultiplyAlpha: 'none', colorSpaceConversion: 'none'});
  const cv = document.createElement('canvas'); cv.width = bmp.width; cv.height = bmp.height;
  const cx = cv.getContext('2d', {willReadFrequently: true}); cx.drawImage(bmp, 0, 0);
  return cx.getImageData(0, 0, bmp.width, bmp.height).data;
}
async function json(url) { return JSON.parse(await (await baixar(url)).text()); }
async function carregarEditais() {
  for (const u of ['/mapa-editais/editais.json', '../mapa-editais/editais.json']) {
    try { const d = await json(u); if (d && Array.isArray(d.editais)) return d; } catch (e) { /* tenta o próximo */ }
  }
  return {editais: [], listas: {}};
}

/* ---------- editais por município ---------- */
function editaisDo(m) {
  const t = hoje(), out = [];
  for (const e of editais) {
    if (Array.isArray(e.tipos) && !e.tipos.includes('restauracao')) continue;   // só editais de restauração (o arquivo também tem cultura, cidade etc.)
    const o = e.onde || {};
    let vale = false;
    if (o.so_lista) vale = false;
    else if (o.municipios_csv) vale = ((listas[o.municipios_csv] || {}).AL || []).some(x => norm(x) === norm(m.nome));
    else if (o.ufs) vale = o.ufs.includes('AL');
    else if (o.biomas) vale = o.biomas.includes(BIOMA[m.bioma]);
    else vale = true;                        // sem restrição de lugar (Brasil todo)
    if (!vale) continue;
    let st = e.status;
    if (st === 'aberto' && e.prazo && e.prazo < t) continue;      // já fechou
    out.push({e, st});
  }
  const ordem = {aberto: 0, continuo: 1, acompanhar: 2};
  return out.sort((a, b) => (ordem[a.st] ?? 3) - (ordem[b.st] ?? 3));
}
function tagEdital(x) {
  const t = x.st === 'aberto' ? 'aberto' + (x.e.prazo ? ' até ' + x.e.prazo.split('-').reverse().slice(0, 2).join('/') : '')
    : x.st === 'continuo' ? 'fluxo contínuo' : 'acompanhar';
  return el('span', {cls: 'tag' + (x.st === 'aberto' || x.st === 'continuo' ? ' ab' : ''), title: x.e.nome || '', text: (x.e.curto || x.e.nome) + ' · ' + t});
}

/* ---------- cálculo ---------- */
// cor por faixa: baixa (areia clara), média (laranja claro), alta (laranja forte -> vinho, contínuo)
function cor(v, alta, media) {
  const t = v / 255;
  if (alta) { const f = Math.min(1, Math.max(0, (t - (1 - corte / 100)) / (corte / 100)));
    return [Math.round(236 + (158 - 236) * f), Math.round(96 + (11 - 96) * f), Math.round(43 + (43 - 43) * f), 235]; }
  if (media) return [243, 182, 107, 170];
  return [226, 214, 182, 120];
}
let rowSrc;
function calcular() {
  const s = w.agua + w.bio + w.solo + w.soc || 1;
  const hist = new Float64Array(256), sc8 = new Uint8Array(cand.length);
  for (let i = 0; i < cand.length; i++) {
    const v = Math.round((w.agua * ag[i] + w.bio * bi[i] + w.solo * so[i] + w.soc * sc[i]) / s);
    sc8[i] = v; hist[v] += cand[i];
  }
  const tot = hist.reduce((a, b) => a + b, 0), topo = new Float64Array(256);   // fração da área com nota >= v
  let acc = 0; for (let v = 255; v >= 0; v--) { acc += hist[v]; topo[v] = acc / tot; }
  const lim = corte / 100;
  altaHa = new Float64Array(munInfo.length + 1);
  let alta = 0;
  for (let i = 0; i < cand.length; i++) {
    const p = topo[sc8[i]];
    cls[i] = Math.max(1, Math.round((1 - p) * 255));
    if (p <= lim + 1e-9) { const ha = cand[i] * HA_WK; altaHa[mun[i]] += ha; alta += ha; flags[i] = 1; } else flags[i] = 0;
  }
  return alta;
}
let flags, pos;     // pos: índice do pixel na grade para cada candidato
// camada que mostra um <canvas> direto no mapa (sem virar imagem: mais rápido e sem depender de blob: ou data:)
let CanvasLayer, tela;
function pintar() {
  if (!tela) { tela = document.createElement('canvas'); tela.width = Wd; tela.height = Hd; }
  const cx = tela.getContext('2d'), img = cx.createImageData(Wd, Hd), o = img.data;
  const soAlta = $('c-so-alta').checked, mata = $('c-mata').checked;
  for (let k = 0; k < Hd; k++) {
    const r = rowSrc[k], base = r * Wd, ob = k * Wd;
    for (let c = 0; c < Wd; c++) {
      const p = base + c, q = (ob + c) * 4, i = pos[p];
      if (i >= 0 && (!soAlta || flags[i])) {
        const v = cls[i], k2 = cor(v, flags[i], v / 255 >= 1 - (corte + 30) / 100);
        o[q] = k2[0]; o[q + 1] = k2[1]; o[q + 2] = k2[2];
        o[q + 3] = Math.round(k2[3] * (.55 + cand[i] * .028));
      } else if (mata && flor[p] > 40 && C[p * 4]) {
        o[q] = 47; o[q + 1] = 125; o[q + 2] = 74; o[q + 3] = Math.min(150, flor[p] * .6);
      }
    }
  }
  cx.putImageData(img, 0, 0);
  if (!overlay) {
    CanvasLayer = L.ImageOverlay.extend({
      _initImage() {
        const el = this._image = this._url;
        L.DomUtil.addClass(el, 'leaflet-image-layer');
        if (this._zoomAnimated) L.DomUtil.addClass(el, 'leaflet-zoom-animated');
        el.onselectstart = L.Util.falseFn; el.onmousemove = L.Util.falseFn;
        if (this.options.zIndex != null) this._updateZIndex();
        this._updateOpacity();
      }
    });
    overlay = new CanvasLayer(tela, [[G.sul, G.oeste], [G.norte, G.leste]], {opacity: .92, interactive: false}).addTo(map);
  }
}

/* ---------- textos e tabela ---------- */
function atualizar() {
  const alta = calcular();
  pintar();
  $('n-alta').textContent = fmtHa(alta);
  $('n-alta-t').textContent = `nos ${corte} % mais prioritários (cenário atual)`;
  $('lead').textContent = `${fmtHa(alta)} de pasto e lavoura em Alagoas estão nos ${corte} % mais prioritários para restaurar no cenário escolhido. Mude os pesos e veja o mapa, os municípios e os editais mudarem junto.`;
  tabela();
}
// na tabela: quantos valem e os 2 que fecham primeiro (a lista toda, com link, abre no toque do mapa)
function resumoEditais(eds) {
  const ab = eds.filter(x => x.st === 'aberto' && x.e.prazo).sort((a, b) => a.e.prazo < b.e.prazo ? -1 : 1).slice(0, 2);
  return [el('span', {style: 'font-size:13px;display:block', text: `${eds.length} valem aqui` + (ab.length ? '. Fecham primeiro:' : '')}), ...ab.map(tagEdital)];
}
function tabela() {
  const rows = munInfo.map(m => ({m, ha: altaHa[m.i] || 0})).sort((a, b) => b.ha - a.ha);
  const lista = mostrarTodos ? rows : rows.slice(0, 15), max = rows[0].ha || 1;
  const tb = $('rank'); tb.replaceChildren();
  for (const {m, ha} of lista) {
    const eds = editaisDo(m).filter(x => x.st !== 'acompanhar');
    const tr = el('tr', {cls: 'cl', tabindex: '0'}, [
      el('td', null, [el('b', {text: m.nome})]),
      el('td', {cls: 'hide-s', text: BIOMA[m.bioma]}),
      el('td', {cls: 'n'}, [fmtN(ha) + ' ha', el('span', {cls: 'hb', style: `width:${Math.max(2, ha / max * 100)}%`})]),
      el('td', {cls: 'n hide-s', text: fmtN(m.app_ha) + ' ha'}),
      el('td', null, eds.length ? resumoEditais(eds) : [el('span', {style: 'color:var(--muted);font-size:13px', text: 'nenhum aberto agora'})])]);
    const ir = () => irPara(m); tr.addEventListener('click', ir);
    tr.addEventListener('keydown', ev => { if (ev.key === 'Enter') ir(); });
    tb.append(tr);
  }
  $('mais').textContent = mostrarTodos ? 'Ver só os 15 primeiros' : `Ver os ${munInfo.length} municípios`;
}
const camadaMun = {};
function irPara(m) {
  const g = camadaMun[m.cod]; if (!g) return;
  map.fitBounds(g.getBounds(), {padding: [20, 20]});
  document.querySelector('.mapa').scrollIntoView({behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth'});
}

/* ---------- clique no mapa ---------- */
function popup(ll) {
  const r = Math.floor((G.norte - ll.lat) * 1000), c = Math.floor((ll.lng - G.oeste) * 1000);
  if (r < 0 || c < 0 || r >= Hd || c >= Wd) return;
  const p = r * Wd + c, mi = C[p * 4];
  const m = munInfo[mi - 1];
  if (!m) return;
  const i = pos[p], box = el('div', {cls: 'pp'});
  box.append(el('h3', {text: m.nome}), el('div', {cls: 'sub', text: BIOMA[C[p * 4 + 1]] || BIOMA[m.bioma]}));
  if (i >= 0) {
    const pct = Math.max(1, Math.round((1 - cls[i] / 255) * 100));
    const k = flags[i] ? ['alta', 's-alta'] : pct <= corte + 30 ? ['média', 's-media'] : ['baixa', 's-baixa'];
    box.append(el('div', null, [el('span', {cls: 'selo ' + k[1], text: 'Prioridade ' + k[0]}),
      k[0] === 'baixa' ? ` · ${pct} % da área avaliada tem nota igual ou maior` : ` · entre os ${pct} % mais prioritários do estado`]));
    const vals = {agua: ag[i], bio: bi[i], solo: so[i], soc: sc[i]};
    for (const pz of PESOS) {
      const v = vals[pz.k] / 255;
      box.append(el('div', {cls: 'bar'}, [el('span', {text: pz.n}), el('i', null, [el('b', {style: `width:${Math.round(v * 100)}%`})]), el('span', {text: v.toFixed(2).replace('.', ',')})]));
    }
    const ha = cand[i] * HA_WK, haApp = (C[p * 4 + 2] / 15) * HA_WK;
    box.append(el('div', {cls: 'sub', style: 'margin-top:6px', text: `Neste quadrado de ~1,2 ha: ${ha.toFixed(1).replace('.', ',')} ha de pasto ou lavoura` + (haApp > 0 ? `, ${haApp.toFixed(1).replace('.', ',')} ha em APP.` : '.')}));
  } else {
    box.append(el('div', {cls: 'sub', text: 'Aqui não há pasto nem lavoura no mapa de uso (é mata, cidade, água ou várzea), então não entra na conta.'}));
  }
  const eds = editaisDo(m);
  box.append(el('b', {text: eds.length ? 'Editais que valem neste município' : 'Nenhum edital cadastrado vale aqui agora'}));
  if (eds.length) box.append(el('ul', {cls: 'ed'}, eds.slice(0, 6).map(x => {
    const u = okLink(x.e.link);
    return el('li', null, [u ? el('a', {href: u, rel: 'noopener', target: '_blank', text: x.e.curto || x.e.nome}) : (x.e.curto || x.e.nome), ' · ', tagEdital(x).textContent.split(' · ').pop()]);
  })));
  L.popup({maxWidth: 300}).setLatLng(ll).setContent(box).openOn(map);
}

/* ---------- controles ---------- */
function controles() {
  const pre = $('pre');
  CEN.forEach((cz, j) => {
    const b = el('button', {type: 'button', 'aria-pressed': j === 0 ? 'true' : 'false', text: cz.n});
    b.addEventListener('click', () => {
      w = {...cz.w};
      for (const pz of PESOS) { $('w-' + pz.k).value = w[pz.k]; $('o-' + pz.k).textContent = w[pz.k]; }
      pre.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', x === b ? 'true' : 'false'));
      atualizar();
    });
    pre.append(b);
  });
  const box = $('pesos');
  let t;
  for (const pz of PESOS) {
    const inp = el('input', {type: 'range', min: '0', max: '100', step: '5', id: 'w-' + pz.k, value: String(w[pz.k])});
    const out = el('output', {id: 'o-' + pz.k, text: String(w[pz.k])});
    inp.addEventListener('input', () => {
      w[pz.k] = +inp.value; out.textContent = inp.value;
      pre.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', 'false'));
      clearTimeout(t); t = setTimeout(atualizar, 120);
    });
    box.append(el('div', {cls: 'peso'}, [el('label', {for: inp.id}, [pz.n, out]), inp, el('small', {text: pz.d})]));
  }
  $('corte').addEventListener('change', e => { corte = +e.target.value; atualizar(); });
  $('c-so-alta').addEventListener('change', pintar);
  $('c-mata').addEventListener('change', pintar);
  $('mais').addEventListener('click', () => { mostrarTodos = !mostrarTodos; tabela(); });
}

let C;
async function iniciar() {
  map = L.map('mapa', {zoomSnap: .25, attributionControl: true, preferCanvas: true});
  map.attributionControl.setPrefix(false).addAttribution('ESA WorldCover · Copernicus DEM · IBGE · MMA · GEO HORUS');
  // um arquivo de cada vez: menos recusas do servidor e progresso mais claro
  const res = await json(D + 'resumo.json'), A = await pixels(D + 'criterios_a.webp'), B = await pixels(D + 'criterios_b.webp');
  const Cc = await pixels(D + 'municipio_bioma.webp'), cam = await json(D + 'camadas.json'), ed = await carregarEditais();
  C = Cc; R = res; G = res.grade; Wd = G.largura; Hd = G.altura; N = Wd * Hd; HA_WK = G.ha_pixel_trabalho;
  munInfo = res.municipios; editais = ed.editais || []; listas = ed.listas || {}; camadas = cam;
  $('gerado').textContent = 'mapa gerado em ' + res.gerado.split('-').reverse().join('/');
  // vetores candidatos compactos
  let n = 0; for (let p = 0; p < N; p++) if (B[p * 4 + 1]) n++;
  cand = new Uint8Array(n); ag = new Uint8Array(n); bi = new Uint8Array(n); so = new Uint8Array(n); sc = new Uint8Array(n);
  mun = new Uint8Array(n); cls = new Uint8Array(n); flags = new Uint8Array(n); pos = new Int32Array(N).fill(-1);
  flor = new Uint8Array(N);
  for (let p = 0, i = 0; p < N; p++) {
    const q = p * 4; flor[p] = B[q + 2];
    if (!B[q + 1]) continue;
    pos[p] = i; cand[i] = Math.round(B[q + 1] / 15); ag[i] = A[q]; bi[i] = A[q + 1]; so[i] = A[q + 2]; sc[i] = B[q];
    mun[i] = Cc[q]; i++;
  }
  // linhas da imagem em Mercator (o Leaflet estica a imagem em Mercator; a grade é em graus)
  const mer = la => Math.log(Math.tan(Math.PI / 4 + la * Math.PI / 360));
  const yN = mer(G.norte), yS = mer(G.sul); rowSrc = new Int32Array(Hd);
  for (let k = 0; k < Hd; k++) {
    const y = yN - (k + .5) / Hd * (yN - yS), la = (2 * Math.atan(Math.exp(y)) - Math.PI / 2) * 180 / Math.PI;
    rowSrc[k] = Math.min(Hd - 1, Math.max(0, Math.floor((G.norte - la) * 1000)));
  }
  // números fixos
  $('n-cand').textContent = fmtHa(res.totais.candidata_ha);
  $('n-app').textContent = fmtHa(res.totais.candidata_app_ha);
  const abertos = new Set();
  for (const m of munInfo) for (const x of editaisDo(m)) if (x.st !== 'acompanhar') abertos.add(x.e.id);
  $('n-ed').textContent = String(abertos.size);
  // camadas vetoriais
  const ren = L.canvas({padding: .3});
  const gMun = L.layerGroup().addTo(map);
  for (const m of cam.mun) {
    const g = L.geoJSON(m.g, {renderer: ren, style: {color: '#0B3439', weight: .6, opacity: .45, fill: false}, interactive: false});
    camadaMun[m.cod] = g; gMun.addLayer(g);
  }
  const gRios = L.geoJSON({type: 'FeatureCollection', features: cam.rios.map(r => ({type: 'Feature', properties: {}, geometry: r.g}))},
    {renderer: ren, style: {color: '#2E8C80', weight: 1.4, opacity: .8}, interactive: false});
  const gUc = L.geoJSON({type: 'FeatureCollection', features: cam.uc.map(u => ({type: 'Feature', properties: {}, geometry: u.g}))},
    {renderer: ren, style: f => ({color: '#0B3439', weight: 1.6, dashArray: '4 3', fill: false}), interactive: false});
  const CORES = {A: '#7A5C2E', Q: '#8E3B8E', I: '#C2410C', T: '#2563EB'};
  const gCom = L.layerGroup(cam.com.map(c => L.circleMarker([c[4], c[3]], {renderer: ren, radius: 4, color: '#fff', weight: 1, fillColor: CORES[c[0]] || '#555', fillOpacity: .95})
    .bindTooltip(el('span', {text: String(c[1]) + ' · ' + String(c[2])}))));  // texto, nunca HTML
  const liga = (id, g) => { const f = () => $(id).checked ? g.addTo(map) : g.remove(); $(id).addEventListener('change', f); f(); };
  liga('c-rios', gRios); liga('c-uc', gUc); liga('c-com', gCom);
  map.invalidateSize();
  map.fitBounds([[G.sul, G.oeste], [G.norte, G.leste]], {padding: [6, 6]});
  map.on('click', e => popup(e.latlng));
  controles();
  atualizar();
  $('carregando').hidden = true;
  addEventListener('resize', () => map.invalidateSize());
}
iniciar().catch(e => {
  $('carregando').replaceChildren(el('div', null, ['Não foi possível carregar o mapa agora.', el('small', {text: String(e && e.message || e)})]));
});
})();
