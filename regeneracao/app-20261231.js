// Regenera (prévia) · GEO HORUS
// Tudo roda no navegador: as bases da área demo vêm pré-processadas em dados/*.bin (grade EPSG:3857, 512 x 512, ~9,4 m).
'use strict';
const $ = id => document.getElementById(id);
const R = 6378137, rad = d => d * Math.PI / 180;
const ESRI = 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}';

// ---------- janela de dados ----------
// murici = área pública de demonstração (entorno da ESEC de Murici/AL); prad = caso real de PRAD executado (só o polígono do PRAD)
const JAN = new URLSearchParams(location.search).get('janela') === 'prad' ? 'prad' : 'murici';
const DIR = JAN === 'prad' ? 'dados/prad/' : 'dados/';
// município-base (Murici/AL): o estudo completo roda em qualquer ponto dele; os dados ficam em tiles z14 e o navegador
// carrega só os 2 x 2 tiles (~4,8 km) em volta da área escolhida
const MUN = JAN === 'murici', DMUN = 'dados/municipio/';
let IDX = null, BLOCO = null, BXY = null, DISP = null, ovs = [], VISTA = null;

// ---------- mapa ----------
const mapa = L.map('mapa', { zoomControl: false, maxZoom: 21, pmIgnore: false }).setView(JAN === 'prad' ? [-10.596, -37.134] : [-9.27, -35.95], JAN === 'prad' ? 14 : 12);
mapa.attributionControl.addAttribution('Dados: Copernicus, Hansen/UMD, ESA WorldCover, GLAD/UMD, NASA, IBGE, SFB, MMA');
L.control.zoom({ position: 'topright' }).addTo(mapa);
L.control.scale({ imperial: false, position: 'bottomleft' }).addTo(mapa);
const gArea = L.layerGroup().addTo(mapa), gDes = L.layerGroup().addTo(mapa);
function alturaFicha() { document.documentElement.style.setProperty('--ficha-h', (innerWidth < 900 ? $('ficha').offsetHeight : 0) + 'px'); }
new ResizeObserver(alturaFicha).observe($('ficha'));
// celular: o puxador alterna o painel entre baixo (vê o mapa), meio e alto (lê tudo); arrastar para cima ou para baixo também
(() => {
  const f = $('ficha'), pu = $('puxador'), ordem = ['min', 'meio', 'max'];
  const por = alt => { f.dataset.alt = alt; if (alt === 'min') f.scrollTop = 0; };
  let y0 = null;
  pu.addEventListener('pointerdown', e => { y0 = e.clientY; pu.setPointerCapture(e.pointerId); });
  pu.addEventListener('pointerup', e => {
    if (y0 === null) return; const dy = e.clientY - y0; y0 = null; const k = ordem.indexOf(f.dataset.alt || 'meio');
    if (Math.abs(dy) < 12) por(k === 2 ? 'min' : ordem[k + 1]); else por(ordem[Math.max(0, Math.min(2, k + (dy < 0 ? 1 : -1)))]);
  });
  pu.addEventListener('keydown', e => { if (e.key === 'ArrowUp' || e.key === 'ArrowDown') { e.preventDefault(); const k = ordem.indexOf(f.dataset.alt || 'meio'); por(ordem[Math.max(0, Math.min(2, k + (e.key === 'ArrowUp' ? 1 : -1)))]); } });
  window.painelCelular = por;
})();

// ---------- estado ----------
let M, B, ND, S1 = null, RF, EX;      // metadados, camadas base, cubo NDVI, cubo radar, radar/fogo meta, exemplos
const N = 512, NN = N * N;
let camada = {};                        // nome -> Uint8Array(NN)
let atual = null;                       // resultado da área escolhida
let ctl = null, extrasBases = [];       // controle de camadas e camadas das bases oficiais

function painel(id) { for (const p of ['p-carga', 'p-inicio', 'p-desenho', 'p-res']) $(p).hidden = p !== id; }
async function baixarBin(url, total, rotulo, base, soma) {
  const r = await fetch(url); if (!r.ok) throw new Error(url + ' ' + r.status);
  const leitor = r.body.getReader(), buf = new Uint8Array(total); let feito = 0;
  for (;;) { const { done, value } = await leitor.read(); if (done) break; buf.set(value, feito); feito += value.length; $('barra-i').style.width = Math.round((base + feito) / soma * 100) + '%'; }
  return buf;
}

// ---------- utilidades ----------
const mediana = a => { if (!a.length) return NaN; const s = Float64Array.from(a).sort(); const k = s.length >> 1; return s.length % 2 ? s[k] : (s[k - 1] + s[k]) / 2; };
const media = a => a.length ? a.reduce((x, y) => x + y, 0) / a.length : NaN;
function theilSen(xs, ys) { const s = []; for (let i = 0; i < xs.length; i++) for (let j = i + 1; j < xs.length; j++) s.push((ys[j] - ys[i]) / (xs[j] - xs[i])); return mediana(s); }
// área no elipsoide (WGS84/SIRGAS 2000), não na esfera do mapa web, que dá 0,6% a mais nesta latitude
const E2 = .00669438, qAut = f => { const s = Math.sin(f), e = Math.sqrt(E2); return (1 - E2) * (s / (1 - E2 * s * s) + Math.atanh(e * s) / e); };
const fElip = lat => (1 - E2) / (1 - E2 * Math.sin(rad(lat)) ** 2) ** 2;   // área real ÷ área na esfera, para um pixel
const haPixel = () => M.pixel_m ** 2 / 1e4 * fElip((M.b4326[1] + M.b4326[3]) / 2);
function areaAnel(c) { let a = 0; const n = c.length; for (let i = 0; i < n; i++) { const p1 = c[i], p2 = c[(i + 1) % n], p3 = c[(i + 2) % n]; a += (rad(p3[0]) - rad(p1[0])) * qAut(rad(p2[1])) / 2; } return Math.abs(a * R * R / 2); }
const fmtHa = ha => ha >= 100 ? Math.round(ha).toLocaleString('pt-BR') + ' ha' : ha.toLocaleString('pt-BR', { maximumFractionDigits: ha < 10 ? 2 : 1 }) + ' ha';
const pct = x => Number.isFinite(x) ? Math.round(x * 100) + '%' : '–';
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

// lon/lat -> coluna/linha da grade
function paraGrade(lng, lat) { const p = L.CRS.EPSG3857.project(L.latLng(lat, lng)), [x0, y0, x1, y1] = M.b3857; return [(p.x - x0) / (x1 - x0) * N, (y1 - p.y) / (y1 - y0) * N]; }
// polígono (lista de anéis [lng,lat]) -> pixels de dentro (regra par-ímpar, aceita buracos)
function rasterizar(polis) {
  const dentro = new Uint8Array(NN); let n = 0, r0 = N, r1 = 0, c0 = N, c1 = 0;
  for (const poli of polis) {
    const aneis = poli.map(a => a.map(([x, y]) => paraGrade(x, y)));
    const xs = aneis[0].map(p => p[0]), ys = aneis[0].map(p => p[1]);
    const a0 = Math.max(0, Math.floor(Math.min(...xs))), a1 = Math.min(N - 1, Math.ceil(Math.max(...xs))), b0 = Math.max(0, Math.floor(Math.min(...ys))), b1 = Math.min(N - 1, Math.ceil(Math.max(...ys)));
    for (let r = b0; r <= b1; r++) for (let c = a0; c <= a1; c++) {
      const px = c + .5, py = r + .5; let ins = false;
      for (const a of aneis) for (let i = 0, j = a.length - 1; i < a.length; j = i++) { const [xi, yi] = a[i], [xj, yj] = a[j]; if ((yi > py) !== (yj > py) && px < (xj - xi) * (py - yi) / (yj - yi) + xi) ins = !ins; }
      if (ins && !dentro[r * N + c]) { dentro[r * N + c] = 1; n++; r0 = Math.min(r0, r); r1 = Math.max(r1, r); c0 = Math.min(c0, c); c1 = Math.max(c1, c); }
    }
  }
  return { dentro, n, r0, r1, c0, c1 };
}
// distância (em pixels, chanfro 3-4) a partir da área, numa janela em volta dela
function distanciaDaArea(A, margem) {
  const r0 = Math.max(0, A.r0 - margem), r1 = Math.min(N - 1, A.r1 + margem), c0 = Math.max(0, A.c0 - margem), c1 = Math.min(N - 1, A.c1 + margem);
  const w = c1 - c0 + 1, h = r1 - r0 + 1, d = new Float32Array(w * h).fill(1e9);
  for (let r = 0; r < h; r++) for (let c = 0; c < w; c++) if (A.dentro[(r + r0) * N + c + c0]) d[r * w + c] = 0;
  const v = (r, c) => (r < 0 || c < 0 || r >= h || c >= w) ? 1e9 : d[r * w + c];
  for (let r = 0; r < h; r++) for (let c = 0; c < w; c++) { const i = r * w + c; d[i] = Math.min(d[i], v(r - 1, c) + 3, v(r, c - 1) + 3, v(r - 1, c - 1) + 4, v(r - 1, c + 1) + 4); }
  for (let r = h - 1; r >= 0; r--) for (let c = w - 1; c >= 0; c--) { const i = r * w + c; d[i] = Math.min(d[i], v(r + 1, c) + 3, v(r, c + 1) + 3, v(r + 1, c + 1) + 4, v(r + 1, c - 1) + 4); }
  return { d, w, h, r0, c0, px: i => d[i] / 3 };
}

// ---------- camadas do mapa (pintadas no próprio navegador) ----------
function pintar(fn) {
  const cv = document.createElement('canvas'); cv.width = cv.height = N; const cx = cv.getContext('2d'), im = cx.createImageData(N, N);
  for (let i = 0; i < NN; i++) { const c = fn(i); if (c) { im.data[i * 4] = c[0]; im.data[i * 4 + 1] = c[1]; im.data[i * 4 + 2] = c[2]; im.data[i * 4 + 3] = c[3] ?? 200; } }
  cx.putImageData(im, 0, 0); return cv.toDataURL();
}
const WC = { 10: [0, 100, 0], 20: [255, 187, 34], 30: [255, 255, 76], 40: [240, 150, 255], 50: [250, 0, 0], 60: [180, 180, 180], 80: [0, 100, 200], 90: [0, 150, 160], 95: [0, 207, 117] };
function montarCamadas() {
  const [a, b, c, d] = M.b4326, lim = [[b, a], [d, c]];
  ovs.forEach(l => mapa.removeLayer(l)); ovs = [];
  ovs.push(L.rectangle(lim, { color: '#fff', weight: 1.5, dashArray: '6 6', fill: false, interactive: false, pmIgnore: true }).addTo(mapa));
  aoCarregarBloco();
}
function contornos() {
    if (MUN) fetch('dados/ucs.geojson').then(r => r.json()).then(g => L.geoJSON(g, { interactive: false, pmIgnore: true, style: { color: '#ffffff', weight: 2, fill: false, dashArray: '2 5', opacity: .9 } }).addTo(mapa)
    .eachLayer(l => l.bindTooltip('ESEC de Murici (CNUC/MMA)', { permanent: false }))).catch(() => {});
}

// ---------- município-base: tiles ----------
const ZT = 2 ** 14, R0 = 20037508.342789244;
const tileXY = (lng, lat) => [(lng + 180) / 360 * ZT, (1 - Math.log(Math.tan(rad(lat)) + 1 / Math.cos(rad(lat))) / Math.PI) / 2 * ZT];
const lonT = x => x / ZT * 360 - 180, latT = y => Math.atan(Math.sinh(Math.PI * (1 - 2 * y / ZT))) * 180 / Math.PI;
function escolherBloco(polis) {
  let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
  polis.forEach(p => p[0].forEach(([lng, lat]) => { const [x, y] = tileXY(lng, lat); x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }));
  const cabe = (a, b) => { for (const c of [Math.round((a + b) / 2) - 1, Math.floor(a), Math.ceil(b) - 2]) if (a >= c && b <= c + 2) return c; return null; };
  const bx = cabe(x0, x1), by = cabe(y0, y1);
  return bx === null || by === null ? null : [bx, by];
}
const VIZ = [[0, 0], [1, 0], [0, 1], [1, 1]];
async function lerParte(k, bx, by) {
  const [nl, t] = IDX.partes[k], W2 = 2 * t, out = new Uint8Array(nl * W2 * W2).fill(k === 'b' || k === 'h' ? 0 : 255);
  await Promise.all(VIZ.map(async ([dx, dy]) => {
    const id = `${bx + dx}_${by + dy}`; if (!IDX.tiles.includes(id) || (k === 'h' && !IDX.elev_alto.includes(id))) return;
    const r = await fetch(DMUN + 't/' + id + '_' + k + '.bin.gz'); if (!r.ok) throw new Error('tile ' + id + ' ' + r.status);
    const a = new Uint8Array(await new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
    for (let l = 0; l < nl; l++) for (let row = 0; row < t; row++) out.set(a.subarray(l * t * t + row * t, l * t * t + (row + 1) * t), l * W2 * W2 + (dy * t + row) * W2 + dx * t);
  }));
  if (W2 === N) return out;
  const up = new Uint8Array(nl * NN), h = N / 2;   // radar e EVI vêm a ~19 m: dobra para a grade de ~9,4 m
  for (let l = 0; l < nl; l++) for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) up[l * NN + r * N + c] = out[l * h * h + (r >> 1) * h + (c >> 1)];
  return up;
}
let filaBloco = Promise.resolve();
function carregarBloco(bx, by) { return (filaBloco = filaBloco.catch(() => {}).then(() => _carregarBloco(bx, by))); }
async function _carregarBloco(bx, by) {
  const id = bx + '_' + by; if (BLOCO === id) return;
  const ids = VIZ.map(([dx, dy]) => `${bx + dx}_${by + dy}`).filter(t => IDX.tiles.includes(t));
  if (!ids.length) throw new Error('fora do município');
  $('carga-h').textContent = 'Carregando esta parte do município…'; $('carga-t').textContent = 'Bases e série de satélite de ~4,8 km × 4,8 km em volta da área (cerca de 4 MB).'; $('barra-i').style.width = '30%'; painel('p-carga');
  const [b, n, h] = await Promise.all([lerParte('b', bx, by), lerParte('n', bx, by), ids.some(t => (IDX.elev_alto || []).includes(t)) ? lerParte('h', bx, by) : null]);
  $('barra-i').style.width = '100%';
  M.camadas.forEach((c, k) => camada[c] = b.subarray(k * NN, (k + 1) * NN));
  if (h) camada.elev = Uint16Array.from(camada.elev, (v, i) => v + h[i]);   // serra acima de 510 m: o que passa dos 8 bits vem à parte (scripts/05i)
  ND = { per: IDX.periodos, buf: n };
  DISP = new Uint8Array(NN);
  VIZ.forEach(([dx, dy]) => { if (!IDX.tiles.includes(`${bx + dx}_${by + dy}`)) return; for (let r = 0; r < 256; r++) DISP.fill(1, (dy * 256 + r) * N + dx * 256, (dy * 256 + r) * N + dx * 256 + 256); });
  const s = 2 * R0 / ZT;
  M.b3857 = [-R0 + bx * s, R0 - (by + 2) * s, -R0 + (bx + 2) * s, R0 - by * s];
  M.b4326 = [lonT(bx), latT(by + 2), lonT(bx + 2), latT(by)];
  RF = { fogo: { anos: [...new Set(ids.flatMap(t => IDX.fogo[t] || []))].sort() } };
  S1 = null; EVI = null; BLOCO = id; BXY = [bx, by];
  montarCamadas();
}

// ---------- diagnóstico ----------
const CL = { A: 'Alto', M: 'Médio', B: 'Baixo' }, NV = { A: 3, M: 2, B: 1 };
function classe(v, alto, medio, maiorMelhor = true) { if (!Number.isFinite(v)) return null; return maiorMelhor ? (v >= alto ? 'A' : v >= medio ? 'M' : 'B') : (v <= alto ? 'A' : v <= medio ? 'M' : 'B'); }
function calcular(polis, nome, desc) {
  const A = rasterizar(polis);
  if (A.n < 3) return { fora: true };
  const areaHa = polis.reduce((s, p) => s + areaAnel(p[0]) - p.slice(1).reduce((t, h) => t + areaAnel(h), 0), 0) / 1e4;
  const pxHa = haPixel(), idx = []; for (let i = 0; i < NN; i++) if (A.dentro[i]) idx.push(i);
  const cnt = f => idx.reduce((s, i) => s + (f(i) ? 1 : 0), 0);
  // APP
  const fApp = cnt(i => camada.app[i] > 0) / idx.length;
  const appRio = cnt(i => camada.app[i] & 1), appNas = cnt(i => camada.app[i] & 2), appDec = cnt(i => camada.app[i] & 4);
  // relevo
  const decl = media(idx.map(i => camada.declive[i])), elev = idx.map(i => camada.elev[i] * 2);
  // cobertura 2021
  const cob = {}; idx.forEach(i => { cob[camada.wc[i]] = (cob[camada.wc[i]] || 0) + 1; });
  // Hansen
  const tc2000 = media(idx.map(i => camada.tc2000[i])), perdaAno = {}; idx.forEach(i => { const y = camada.perda[i]; if (y) perdaAno[2000 + y] = (perdaAno[2000 + y] || 0) + pxHa; });
  // paisagem: distância até mata (fora da área) e mata no entorno de 200 e 600 m
  const D = distanciaDaArea(A, Math.ceil(650 / M.pixel_m));
  let dMin = Infinity, anel200 = [0, 0], anel600 = [0, 0];
  for (let r = 0; r < D.h; r++) for (let c = 0; c < D.w; c++) {
    const g = (r + D.r0) * N + c + D.c0; if (A.dentro[g]) continue;
    const dm = D.px(r * D.w + c) * M.pixel_m;
    if (camada.mata[g]) dMin = Math.min(dMin, dm);
    if (dm <= 200) { anel200[1]++; if (camada.mata[g]) anel200[0]++; }
    if (dm <= 600) { anel600[1]++; if (camada.mata[g]) anel600[0]++; }
  }
  if (cnt(i => camada.mata[i]) / idx.length > .5) dMin = 0;
  // distância de cada pedaço da área até a mata: numa área grande, só a borda pode estar perto. A nota usa a mediana
  const dist = idx.map(i => camada.dist[i] * M.escalas.dist), dMed = mediana(dist), faixas = [d => d <= 200, d => d > 200 && d <= 600, d => d > 600].map(f => dist.filter(f).length / dist.length);
  // série NDVI: área vs mata vizinha (referência = mata fora da área, até 1,5 km; amplia se faltar)
  let cx = 0, cy = 0; idx.forEach(i => { cx += i % N; cy += (i / N) | 0; }); cx /= idx.length; cy /= idx.length;
  let ref = [];
  for (const raio of [160, 320, 1e9]) { ref = []; for (let i = 0; i < NN; i++) if (camada.mata[i] && !A.dentro[i]) { const dx = i % N - cx, dy = ((i / N) | 0) - cy; if (dx * dx + dy * dy <= raio * raio) ref.push(i); } if (ref.length >= 80) break; }
  const serie = ND.per.map((p, k) => {
    const a = [], b = []; for (const i of idx) { const v = ND.buf[k * NN + i]; if (v !== 255) a.push(v / 200); }
    for (const i of ref) { const v = ND.buf[k * NN + i]; if (v !== 255) b.push(v / 200); }
    const va = a.length >= Math.max(3, idx.length * .3) ? mediana(a) : NaN, vb = mediana(b);
    return { p, area: va, mata: vb, rel: va / vb };
  });
  // cobertura lenhosa estimada (verde no seco 2024–2025) e solo exposto (NDVI seco < 0,30)
  const k24 = ND.per.indexOf('2024-seca'), k25 = ND.per.indexOf('2025-seca');
  const ndSeco = i => media([ND.buf[k24 * NN + i], ND.buf[k25 * NN + i]].filter(v => v !== 255).map(v => v / 200));
  const vals = idx.map(ndSeco).filter(Number.isFinite);
  // "lenhosa" = pixel com pelo menos 85% do verde da mata vizinha no seco (relativo: um ano seco não derruba tudo)
  const refSeco = mediana(ref.map(ndSeco).filter(Number.isFinite));
  const lenhosa = vals.filter(v => v >= .85 * refSeco).length / vals.length, solo = vals.filter(v => v < .30).length / vals.length;
  // tendência da cobertura arbórea: fração com verde de mata em cada seco (cada ano contra a mata vizinha do mesmo ano)
  const lenAno = ND.per.map((p, k) => { if (!p.endsWith('seca')) return null; const vm = mediana(ref.map(i => ND.buf[k * NN + i]).filter(v => v !== 255)), a = idx.map(i => ND.buf[k * NN + i]).filter(v => v !== 255);
    return Number.isFinite(vm) && a.length >= Math.max(3, idx.length * .3) ? { ano: +p.slice(0, 4), f: a.filter(v => v >= .85 * vm).length / a.length } : null; }).filter(Boolean).slice(-4);
  const tendLen = lenAno.length >= 3 ? theilSen(lenAno.map(x => x.ano), lenAno.map(x => x.f)) : NaN;   // fração por ano
  const secos = serie.filter(s => s.p.endsWith('seca') && Number.isFinite(s.rel));
  const verde = media(secos.slice(-2).map(s => s.rel));
  return { nome, desc, polis, idx, ref, n: idx.length, areaHa, fApp, appHa: { rio: appRio * pxHa, nas: appNas * pxHa, dec: appDec * pxHa }, decl, elev: [Math.min(...elev), Math.max(...elev)], cob, tc2000, perdaAno, dMin, dMed, faixas, mata200: anel200[0] / anel200[1], mata600: anel600[0] / anel600[1], serie, lenhosa, solo, verde, lenAno, tendLen };
}
// "metade da área está a até X m": mediana, ponto mais próximo e quanto da área cai em cada faixa
const distMataTxt = r => r.dMed <= 0 ? 'a mata já ocupa a maior parte da área' : `metade da área a até ${r.dMed >= 2550 ? 'mais de 2.500' : Math.round(r.dMed).toLocaleString('pt-BR')} m (ponto mais próximo: ${Number.isFinite(r.dMin) ? Math.round(r.dMin) + ' m' : 'mais de 650 m'}). ` + ['até 200 m', 'de 200 a 600 m', 'além de 600 m'].map((t, i) => [r.faixas[i], t]).filter(([f]) => f >= .005).map(([f, t]) => `${pct(f)} ${t}`).join(', ');
function criterios(r) {
  const campo = { reg: parseFloat($('c-reg').value), esp: parseFloat($('c-esp').value), inv: parseFloat($('c-inv').value), solo: $('c-solo').value };
  const C = [
    { n: 'Cobertura arbórea (verde de mata no seco)', lim: '≥ 60% · 30–60% · < 30%', v: pct(r.lenhosa) + ' da área', c: classe(r.lenhosa, .6, .3), o: 'satélite' },
    { n: 'Tendência da cobertura arbórea', lim: 'sobe ≥ 10%/ano · sobe < 10%/ano · parada ou caindo', v: Number.isFinite(r.tendLen) ? (r.tendLen > 0 ? '+' : '') + (r.tendLen * 100).toFixed(1).replace('.', ',') + ' pontos/ano (' + r.lenAno[0].ano + '–' + r.lenAno[r.lenAno.length - 1].ano + ')' : 'série curta', c: Number.isFinite(r.tendLen) ? (r.tendLen >= .1 ? 'A' : r.tendLen > .005 ? 'M' : 'B') : null, o: 'satélite' },
    { n: 'Remanescente natural vizinho', lim: '≤ 200 m · 200–600 m · > 600 m', v: distMataTxt(r), c: classe(r.dMed, 200, 600, false), o: 'satélite' },
    // satélite só vê solo à mostra; chão verde pode ser capim (a principal barreira), por isso "coberto" só vale com campo
    { n: 'Solo', lim: 'coberto · exposto em partes · exposto', v: campo.solo ? { A: 'coberto', M: 'exposto em partes', B: 'exposto/compactado' }[campo.solo] : pct(r.solo) + ' com solo à mostra no seco' + (r.solo < .1 ? ' (chão verde: capim ou nativa? conferir)' : ''), c: campo.solo || (r.solo < .1 ? null : classe(r.solo, .1, .5, false)), o: campo.solo ? 'campo' : 'satélite' },
    { n: 'Regenerantes nativos/ha', lim: `≥ ${REGEN.ta} · ${REGEN.tm} a ${REGEN.ta} · < ${REGEN.tm}`, v: Number.isFinite(campo.reg) ? campo.reg.toLocaleString('pt-BR') : 'conferir', c: classe(campo.reg, REGEN.alto, REGEN.medio), o: 'campo' },
    { n: 'Espécies nativas', lim: '> 20 · 10–20 · < 10', v: Number.isFinite(campo.esp) ? campo.esp : 'conferir', c: Number.isFinite(campo.esp) ? (campo.esp > 20 ? 'A' : campo.esp >= 10 ? 'M' : 'B') : null, o: 'campo' },
    { n: 'Invasoras/exóticas competidoras', lim: '≤ 40% · 40–70% · > 70%', v: Number.isFinite(campo.inv) ? campo.inv + '%' : 'conferir', c: classe(campo.inv, 40, 70, false), o: 'campo' },
  ];
  const com = C.filter(c => c.c), nota = com.length ? Math.floor(mediana(com.map(c => NV[c.c]))) : NaN;
  let geral = Number.isFinite(nota) ? ['B', 'B', 'M', 'A'][nota] : null;
  // "Alto" (só conduzir) exige certeza: regenerantes contados em campo (≥ 2.000/ha, Documentos 373). Só com satélite, no máximo Médio.
  const altoSat = geral === 'A' && classe(campo.reg, REGEN.alto, REGEN.medio) !== 'A';
  if (altoSat) geral = 'M';
  const nCampo = C.filter(c => c.o === 'campo' && c.c).length;
  return { C, geral, nCampo, altoSat, conf: classe(campo.reg, REGEN.alto, REGEN.medio) && Number.isFinite(campo.inv) ? 'alta' : nCampo ? 'média' : 'baixa' };
}
const ESTRAT = {
  A: 'Condução da regeneração natural: isolar a área e controlar o que degrada (gado, fogo, gramínea exótica). Plantar só onde falhar.',
  M: 'Plantio conjugado com condução da regeneração: adensamento, enriquecimento ou nucleação nas falhas.',
  B: 'Plantio em área total (mudas ou semeadura direta), com preparo e controle de competidoras.',
};
function textoPotencial(k) {
  if (!k.geral) return '';
  return esc(ESTRAT[k.geral]) + (k.altoSat ? ' O satélite aponta sinais de potencial alto, mas só a contagem de regenerantes em campo (' + REGEN.ta + ' ou mais por hectare) permite recomendar apenas conduzir.' : '')
    + (k.conf === 'alta' ? '' : ' Esta classificação é uma estimativa por sensoriamento remoto' + (k.nCampo ? ' com parte dos dados de campo' : '') + ': confirme em campo antes de decidir.');
}
function mostrarDiag() {
  const r = atual, k = criterios(r);
  const cor = { A: 'var(--ok)', M: 'var(--mid)', B: 'var(--bad)' }[k.geral] || 'var(--muted)';
  $('prn').style.color = cor;
  $('prn-t').style.color = 'var(--ink)';
  $('prn-t').textContent = k.geral ? `Potencial de regeneração ${CL[k.geral].toLowerCase()}${k.conf === 'alta' ? '' : ' (estimativa)'}` : 'Sem dados suficientes';
  $('prn-p').innerHTML = (k.geral ? esc(ESTRAT[k.geral]) : '') + (k.altoSat ? ' O satélite aponta sinais de potencial alto, mas só a contagem de regenerantes em campo (' + REGEN.ta + ' ou mais por hectare) permite recomendar apenas conduzir.' : '')
    + `<br><span class="fonte">${k.conf === 'alta' ? `Satélite + ${k.nCampo} itens de campo: confiança alta.` : k.nCampo ? `Satélite + ${k.nCampo} item(ns) de campo: confiança média. Faltam regenerantes/ha e invasoras para fechar.` : 'Estimativa só por sensoriamento remoto (confiança baixa): o satélite não separa capim de vegetação nativa baixa. Os itens de campo (regenerantes, espécies, invasoras) fecham a classificação.'}</span>`;
  $('tab-crit').innerHTML = '<tr><th>Critério</th><th>Na área</th><th>Classe</th></tr>' + k.C.map(c => `<tr><td>${esc(c.n)}<br><span class="fonte">${esc(c.lim)} · ${c.o}</span></td><td>${esc(c.v)}</td><td>${c.c ? `<span class="tag ${c.c}">${CL[c.c]}</span>` : '<span class="tag N">campo</span>'}</td></tr>`).join('');
  const perda = Object.entries(r.perdaAno).sort(), perdaHa = perda.reduce((s, [, v]) => s + v, 0), pos2008 = perda.filter(([a]) => +a >= 2009).reduce((s, [, v]) => s + v, 0);
  const fogo = RF.fogo.anos.length ? 'ver alertas' : 'nenhuma cicatriz 2017–2026';
  const linhas = [
    ['Área de Preservação Permanente (modelada)', `${pct(r.fApp)} da área` + (r.fApp ? `<br><span class="fonte">${[r.appHa.rio ? fmtHa(r.appHa.rio) + ' na faixa de 30 m de córrego' : '', r.appHa.nas ? fmtHa(r.appHa.nas) + ' no raio de 50 m de nascente' : '', r.appHa.dec ? fmtHa(r.appHa.dec) + ' com declive > 45°' : ''].filter(Boolean).join(' · ')}</span>` : ''), 'Copernicus DEM'],
    ['Declividade média · altitude', `${r.decl.toFixed(0)}° · ${Math.round(r.elev[0])}–${Math.round(r.elev[1])} m`, 'Copernicus DEM'],
    ['Cobertura de árvores em 2000', `${Math.round(r.tc2000)}%`, 'Hansen/UMD'],
    ['Mata perdida 2001–2024', perdaHa ? `${fmtHa(perdaHa)} (${perda.map(([a]) => a).join(', ')})` + (pos2008 ? `<br><span class="fonte">${fmtHa(pos2008)} depois de 22/07/2008: não entra como área rural consolidada (Lei 12.651/2012, art. 3º, IV) ⚠️ conferir no caso</span>` : '') : 'nenhuma', 'Hansen/UMD'],
    ['Mata nativa no entorno', `${pct(r.mata200)} até 200 m · ${pct(r.mata600)} até 600 m`, 'WorldCover + Sentinel-2'],
    ['Verde no seco hoje', `${pct(r.verde)} da mata vizinha`, 'Sentinel-2'],
    ['Fogo (MODIS 500 m)', fogo, 'NASA'],
  ];
  $('tab-diag').innerHTML = '<tr><th>Item</th><th>Resultado</th><th>Base</th></tr>' + linhas.map(([a, b, c]) => `<tr><td>${a}</td><td>${b}</td><td class="fonte">${c}</td></tr>`).join('');
  const nomes = { 10: 'árvore', 20: 'arbusto', 30: 'pasto/campo', 40: 'lavoura', 50: 'construído', 60: 'solo exposto', 80: 'água', 90: 'área úmida' };
  const tot = Object.values(r.cob).reduce((s, v) => s + v, 0), ord = Object.entries(r.cob).sort((a, b) => b[1] - a[1]);
  $('cob').innerHTML = `<h2>Cobertura em 2021 (ESA WorldCover)</h2><div class="fx">${ord.map(([c, v]) => `<i style="width:${v / tot * 100}%;background:rgb(${(WC[c] || [150, 150, 150]).join(',')})"></i>`).join('')}</div><div class="leg">${ord.map(([c, v]) => `<span><i style="background:rgb(${(WC[c] || [150, 150, 150]).join(',')})"></i>${nomes[c] || c} ${Math.round(v / tot * 100)}%</span>`).join('')}</div>`;
  if (typeof mostrarSolo === 'function') mostrarSolo(r);
  if (typeof protDiag === 'function') protDiag(r);
}

// ---------- acompanhamento ----------
// regra única do semáforo (mesma do Contorno com IA): semaforo.js
const avaliar = (r, inicio, meta) => semaforoRecuperacao(r.serie, inicio, meta);
function svgSerie(el, linhas, { lo, hi, ticks, fmt, rot }) {
  const draw = () => {
    const W = el.clientWidth || 380, H = el.clientHeight || 170, m = { l: 44, r: 8, t: 10, b: 22 }, n = ND.per.length;
    const X = i => m.l + i * (W - m.l - m.r) / (n - 1), Y = v => m.t + (hi - Math.min(hi, Math.max(lo, v))) / (hi - lo) * (H - m.t - m.b);
    const tk = ticks.map(v => `<line x1="${m.l}" x2="${W - m.r}" y1="${Y(v)}" y2="${Y(v)}" stroke="#D5E0DF"/><text x="${m.l - 6}" y="${Y(v) + 4}" text-anchor="end" font-size="12" fill="#56706F">${fmt(v)}</text>`).join('');
    const anos = ND.per.map((p, i) => p.endsWith('seca') && (+p.slice(0, 4)) % (W < 420 ? 3 : 2) === 0 ? `<text x="${X(i)}" y="${H - 5}" text-anchor="middle" font-size="12" fill="#56706F">${p.slice(0, 4)}</text>` : '').join('');
    const paths = linhas.map(l => { let d = '', pen = false; l.v.forEach((v, i) => { if (!l.sel(i) || !Number.isFinite(v)) return; d += (pen ? 'L' : 'M') + X(i).toFixed(1) + ',' + Y(v).toFixed(1); pen = true; }); return `<path d="${d}" fill="none" stroke="${l.cor}" stroke-width="${l.w || 2}" ${l.dash ? `stroke-dasharray="${l.dash}"` : ''}/>` + (l.pts ? l.v.map((v, i) => l.sel(i) && Number.isFinite(v) ? `<circle cx="${X(i)}" cy="${Y(v)}" r="3.5" fill="${l.cor}" stroke="#4d5600" stroke-width="1"/>` : '').join('') : ''); }).join('');
    el.innerHTML = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${rot}">${tk}${anos}${paths}</svg>`;
  };
  draw(); return draw;
}
const seco = i => ND.per[i].endsWith('seca'), todos = () => true;
async function carregarRadar() {
  if (S1) return S1;
  if (MUN) { const b = BXY, v = await lerParte('s', ...b); if (b !== BXY) return carregarRadar(); return S1 = v; }   // trocou de bloco no meio: lê de novo
  const buf = await (await fetch(DIR + 's1vh.bin')).arrayBuffer();
  S1 = new Uint8Array(buf); return S1;
}
// ---------- padrão MapBiomas (classe atual + transição + ΔEVI) ----------
let EVI = null;
async function carregarEVI() {
  if (EVI) return EVI;
  if (MUN) { const b = BXY, buf = await lerParte('e', ...b); if (b !== BXY) return carregarEVI(); return EVI = { anos: IDX.evi_anos, esc: 250, buf }; }
  const [m, buf] = await Promise.all([fetch(DIR + 'evi_anual.json').then(r => r.json()), fetch(DIR + 'evi_anual.bin').then(r => r.arrayBuffer())]);
  EVI = { anos: m.anos, esc: m.escala, buf: new Uint8Array(buf) }; return EVI;
}
async function mostrarMapBiomas(r, inicio) {
  try {
    const E = await carregarEVI(), mb = typeof mbDaArea === 'function' ? await mbDaArea(r, inicio).catch(() => null) : null; if (atual !== r) return;
    r.mb11 = mb;
    const k0 = E.anos.indexOf(inicio), k1 = E.anos.length - 1;
    const med = (k, ids) => { let s = 0, n = 0; for (const i of ids) { const v = E.buf[k * NN + i]; if (v !== 255) { s += v / E.esc; n++; } } return n >= 3 ? s / n : NaN; };
    if (k0 < 0 || k0 >= k1) { $('mb').innerHTML = '<p class="fonte">Escolha um ano de início anterior ao último ano da série.</p>'; return; }
    const dA = med(k1, r.idx) - med(k0, r.idx), dM = med(k1, r.ref) - med(k0, r.ref), dRel = dA - dM;
    const moda = +Object.entries(r.cob).sort((a, b) => b[1] - a[1])[0][0];
    let cls = [10, 20].includes(moda) ? ['compatível', 'vegetação nativa (árvore/arbusto)'] : [40, 50, 60].includes(moda) ? ['não compatível', 'uso antrópico (lavoura, construído ou solo exposto)'] : ['inconclusivo', moda === 30 ? 'campo ou pasto (o WorldCover não separa)' : 'água ou área úmida'];
    const cE = dA > .1 ? 'compatível' : dA < -.1 ? 'não compatível' : 'inconclusivo';
    // com o mapa do MapBiomas, os 3 critérios e o resultado seguem a tabela do factsheet; sem ele, vale a adaptação com o WorldCover
    const LT = { A: 'compatível', I: 'inconclusivo', N: 'não compatível' }, t2 = mb && mb.trans.length ? MB_TRANS[mb.trans[0][0]] : null;
    if (mb) { const k = mb.cls[0][0]; cls = [LT[mbCrit1(k)], `${(MB_CLS[k] || ['não observado'])[0].toLowerCase()} (${pct(mb.cls[0][1])} da área)`]; }
    const inicial = t => t === 'compatível' ? 'A' : t === 'não compatível' ? 'N' : 'I';
    const final = t2 ? mbFinal(inicial(cE), t2[1], inicial(cls[0])) : (cE === 'não compatível' || cls[0] === 'não compatível') ? 'Não compatível' : (cE === 'compatível') ? 'Compatível' : 'Inconclusivo';
    const tag = { 'compatível': 'A', 'inconclusivo': 'N', 'não compatível': 'B' };
    const f2 = v => { const x = Math.round(v * 100) / 100 || 0; return (x > 0 ? '+' : '') + x.toFixed(2).replace('.', ','); };
    r.mapbiomas = { final, dEVI: dA, dEVImata: dM, classe: cls[1], transicao: t2 ? t2[0] : null, de: inicio, ate: E.anos[k1] };
    const ganhou = mb && mb.trans.some(([t, f]) => t === 'ganho' && f >= .1);
    $('mb').innerHTML = `<div class="cartao"><span class="luz" style="color:${/^(Muito c|C)ompatível$/.test(final) ? 'var(--ok)' : final === 'Não compatível' ? 'var(--bad)' : 'var(--mid)'}"></span><div><b class="t">${final === 'Inconclusivo' ? 'Inconclusivo' : final + ' com recuperação'}</b><p>No critério do MapBiomas, que não comprova a recuperação: diz se ela é compatível com o que o satélite vê.${cE === 'compatível' && dRel <= .1 ? ' Atenção: a mata vizinha também subiu, então boa parte do ganho pode ser do ano mais chuvoso.' : ''}</p></div></div>
      <table><tr><th>Critério</th><th>Na área</th><th>Leitura</th></tr>
      <tr><td>1. Classe atual</td><td>${esc(cls[1])}<br><span class="fonte">${mb ? `MapBiomas ${mb.fim}, classe que predomina` : 'ESA WorldCover 2021 (moda)'}</span></td><td><span class="tag ${tag[cls[0]]}">${cls[0]}</span></td></tr>
      <tr><td>2. Transição de uso desde ${inicio}</td><td>${t2 ? `${t2[0]} (${pct(mb.trans[0][1])} da área)${mb.trans.length > 1 ? `<br><span class="fonte">no resto: ${mb.trans.slice(1, 4).map(([t, f]) => `${MB_TRANS[t][0]} ${pct(f)}`).join('; ')}</span>` : ''}</td><td><span class="tag ${tag[LT[t2[1]]]}">${LT[t2[1]]}</span>` : `não avaliada: ${temMB && temMB() ? 'sem mapa do MapBiomas para esse ano ou lugar' : 'os mapas anuais do MapBiomas só foram carregados para Murici'}</td><td><span class="tag N">sem dado</span>`}</td></tr>
      <tr><td>3. ΔEVI ${inicio}→${E.anos[k1]}</td><td>${f2(dA)} na área · ${f2(dM)} na mata vizinha<br><span class="fonte">descontando a mata (efeito do ano): ${f2(dRel)}</span></td><td><span class="tag ${tag[cE]}">${cE}</span></td></tr></table>${mb ? `
      <p><b>Vegetação nativa na área, pelo MapBiomas:</b> ${mb.nativa.filter(([a]) => [1985, 2008, 2017, mb.fim].includes(a)).map(([a, f]) => `${pct(f)} em ${a}`).join(' · ')}.${mb.sec >= .01 ? ` Em ${mb.fim}, ${pct(mb.sec)} da área aparece como vegetação secundária.` : ''}</p>${ganhou ? '<div class="alerta mid">Mata nova no mapa pode ser árvore plantada em linha, como eucalipto. Confira na imagem ou em campo antes de contar como recuperação.</div>' : ''}${mb.px30 < 12 ? `<div class="alerta mid">Área pequena para este mapa: cabem cerca de ${mb.px30} pixels de 30 m. Leia como indício.</div>` : ''}
      <p class="fonte">${esc(mbFonte())}.</p>` : ''}`;
  } catch (e) { $('mb').innerHTML = '<p class="fonte">Não consegui carregar o EVI: ' + esc(e.message) + '</p>'; }
}
async function mostrarAcomp() {
  const r = atual, a = avaliar(r, +$('s-ini').value, +$('s-meta').value);
  $('sem').style.color = { ok: 'var(--ok)', mid: 'var(--mid)', bad: 'var(--bad)' }[a.cor]; $('sem-t').style.color = 'var(--ink)';
  $('sem-t').textContent = a.t; $('sem-p').textContent = a.p; r.semaforo = a;
  r.drawN = svgSerie($('g-ndvi'), [
    { v: r.serie.map(s => s.rel), sel: todos, cor: '#9fb0ae', w: 1, dash: '3 3' },
    { v: r.serie.map(() => 1), sel: todos, cor: '#56706F', w: 1.5 },
    { v: r.serie.map(s => s.rel), sel: seco, cor: '#c3d900', w: 2.5, pts: true },
  ], { lo: .2, hi: 1.15, ticks: [.25, .5, .75, 1], fmt: v => Math.round(v * 100) + '%', rot: 'Verde da área em relação à mata vizinha' });
  // alertas
  const al = [];
  const sec = r.serie.map((s, i) => ({ ...s, i })).filter(s => seco(s.i) && Number.isFinite(s.rel));
  for (let j = 1; j < sec.length; j++) { const d = sec[j].rel - sec[j - 1].rel; if (d <= -.2) al.push(['', `Queda de ${Math.round(-d * 100)} pontos no verde entre o seco de ${sec[j - 1].p.slice(0, 4)} e o de ${sec[j].p.slice(0, 4)} (Sentinel-2). Corte, fogo ou roçada?`]); }
  // perda do Hansen cruzada com o Sentinel-2: o verde caiu mesmo naquele ano?
  const relSeco = y => r.serie.find(s => s.p === y + '-seca')?.rel;
  for (const [ano, ha] of Object.entries(r.perdaAno).sort()) if (+ano >= 2018) {
    const antes = relSeco(+ano - 1), depois = Math.min(...[relSeco(+ano), relSeco(+ano + 1)].filter(Number.isFinite)), q = antes - depois;
    if (Number.isFinite(q) && q >= .1) al.push(['', `Hansen/UMD marca ${fmtHa(ha)} de mata perdida em ${ano}, e o Sentinel-2 confirma: o verde caiu ${Math.round(q * 100)} pontos.`]);
    else al.push(['mid', `Hansen/UMD marca ${fmtHa(ha)} de mata perdida em ${ano}, mas o Sentinel-2 não vê queda do verde. As bases discordam: pode ser dano no dossel, corte seletivo ou falso alarme. Vale vistoriar.`]);
  } else if (+ano >= 2009) al.push(['mid', `Hansen/UMD marca ${fmtHa(ha)} de mata perdida em ${ano}${+ano === 2017 ? ' (primeiro ano da série Sentinel-2, sem ano anterior para comparar)' : ', antes da série Sentinel-2'}.`]);
  if (RF.fogo.anos.length) al.push(['mid', `MODIS registrou queimada no quadrado em ${RF.fogo.anos.join(', ')} (500 m: conferir se pegou esta área).`]);
  if (r.fApp > .3 && r.verde < .75) al.push(['mid', `${pct(r.fApp)} da área está em APP modelada e o verde ainda está em ${pct(r.verde)} do da mata: recomposição obrigatória a acompanhar.`]);
  if (!al.length) al.push(['ok', 'Nenhuma queda brusca, perda de mata ou fogo detectados desde 2017.']);
  $('alertas').innerHTML = al.map(([c, t]) => `<div class="alerta ${c}">${esc(t)}</div>`).join('');
  r.alertas = al.map(a => a[1]);
  mostrarMapBiomas(r, +$('s-ini').value);
  // radar (carrega só agora)
  $('g-radar').innerHTML = '<p class="fonte" style="padding-top:60px;text-align:center">Baixando o radar (5 MB)…</p>';
  const s1 = await carregarRadar(); if (atual !== r) return;
  const vh = (k, ids) => { const a = []; for (const i of ids) { const v = s1[k * NN + i]; if (v !== 255) a.push(v / 8 - 30); } return a.length >= 3 ? mediana(a) : NaN; };
  r.radar = ND.per.map((p, k) => ({ p, area: vh(k, r.idx), mata: vh(k, r.ref) }));
  const todosV = r.radar.flatMap(s => [s.area, s.mata]).filter(Number.isFinite), lo = Math.floor(Math.min(...todosV)) - .5, hi = Math.ceil(Math.max(...todosV)) + .5;
  r.drawR = svgSerie($('g-radar'), [
    { v: r.radar.map(s => s.mata), sel: seco, cor: '#56706F', w: 2 },
    { v: r.radar.map(s => s.area), sel: seco, cor: '#c3d900', w: 2.5, pts: true },
  ], { lo, hi, ticks: [lo + .5, (lo + hi) / 2, hi - .5].map(v => Math.round(v)), fmt: v => v + ' dB', rot: 'Retroespalhamento VH do radar, área e mata' });
}

// ---------- bases oficiais (IBGE, SGB, SICAR), ao vivo ----------
const SELO = { 'favorável': 'f', 'atenção': 'a', 'restritivo': 'r', 'sem dado': 'n' };
const corClasse = t => { let h = 0; for (const ch of t) h = (h * 31 + ch.charCodeAt(0)) >>> 0; return `hsl(${h % 360} 55% 55%)`; };
function tabelaBases(b) {
  const linhaT = t => `<tr><td><b>${esc(t.tema)}</b><br><span class="selo ${SELO[basesOficiais.resumo(t)]}">${basesOficiais.resumo(t)}</span></td><td>${t.itens.map(i => `${esc(i.rotulo)}${i.frac != null ? ` <b>${pct(i.frac)}</b>` : ''}${i.det ? `<br><span class="fonte">${esc(i.det)}</span>` : ''}${i.notas && i.notas.length ? `<ul>${i.notas.map(n => `<li>${esc(n)}</li>`).join('')}</ul>` : ''}`).join('<br>') || 'nada mapeado aqui'}</td><td class="fonte">${esc(t.fonte)}</td></tr>`;
  const linhaL = l => `<tr><td><b>${esc(l.item)}</b><br><span class="selo ${l.nivel ? 'a' : 'f'}">${l.nivel ? 'atenção' : 'ok'}</span></td><td>${esc(l.valor)}${l.det ? `<br><span class="fonte">${esc(l.det)}</span>` : ''}${l.nota ? `<ul><li>${esc(l.nota)}</li></ul>` : ''}</td><td class="fonte">${esc(l.fonte)}</td></tr>`;
  const ordem = ['bioma', 'vege', 'solo', 'geom', 'geod', 'geol', 'hidg', 'susc'], ordL = ['hidro', 'uc', 'car', 'tiq'];
  const T = [...b.temas].sort((x, y) => ordem.indexOf(x.id) - ordem.indexOf(y.id)), Lg = [...b.legal].sort((x, y) => ordL.indexOf(x.id) - ordL.indexOf(y.id));
  return `<table class="bases-t"><tr><th>Meio físico</th><th>Na área</th><th>Base</th></tr>${T.map(linhaT).join('')}</table>
    <table class="bases-t"><tr><th>Situação legal e entorno</th><th>Na área</th><th>Base</th></tr>${Lg.map(linhaL).join('')}</table>` +
    (b.erros.length ? `<p class="fonte">Não responderam agora: ${esc(b.erros.join(' · '))}. Tente de novo em instantes.</p>` : '');
}
async function carregarBases(r) {
  extrasBases.forEach(l => { ctl.removeLayer(l); mapa.removeLayer(l); }); extrasBases = [];
  $('bases').innerHTML = '<p class="fonte">Consultando as bases oficiais…</p>';
  const b = await basesOficiais.consultar(r.polis, n => { if (atual === r) $('bases').innerHTML = `<p class="fonte">Consultando: ${esc(n)}…</p>`; });
  if (atual !== r) return;
  r.bases = b; $('bases').innerHTML = tabelaBases(b);
  if (typeof mostrarLegal === 'function') mostrarLegal(r);
  // mapas temáticos no seletor de camadas (CAR nunca entra como desenho)
  for (const [k, c] of Object.entries(b.camadas)) {
    if (!c.feats.length) continue;
    const lay = c.linhas
      ? L.geoJSON({ type: 'FeatureCollection', features: c.feats }, { interactive: false, pmIgnore: true, style: { color: '#4fc3ff', weight: 2 } })
      : L.geoJSON({ type: 'FeatureCollection', features: c.feats }, { pmIgnore: true, style: f => ({ color: '#fff', weight: 1, fillColor: corClasse(c.rotulo(f.properties)), fillOpacity: .45 }), onEachFeature: (f, l) => l.bindTooltip(esc(c.rotulo(f.properties)), { sticky: true }) });
    ctl.addOverlay(lay, c.titulo); extrasBases.push(lay);
  }
}

// ---------- escolher área ----------
const AVISO = {
  janela: 'Esta área fica fora das janelas de satélite desta prévia. Abaixo, o diagnóstico pelas bases oficiais, que funciona em qualquer lugar do Brasil. A série de satélite e o acompanhamento entram na versão completa.',
  fora: 'Esta área fica fora de Murici (AL), o município-base desta prévia. Abaixo, o diagnóstico pelas bases oficiais, que funciona em qualquer lugar do Brasil. O estudo por satélite está preparado só para Murici; levar para outros municípios é processar os mesmos dados para eles.',
  grande: 'A área passa de uns 4 km de lado. Nesta prévia o estudo por satélite roda em áreas até esse tamanho: divida o polígono em partes. Abaixo, o diagnóstico pelas bases oficiais.',
  erro: 'Não consegui baixar os dados de satélite desta parte agora (conexão). Abaixo, o diagnóstico pelas bases oficiais; tente abrir a área de novo em instantes.',
};
async function abrirArea(polis, nome, desc, extra = {}, editado = false) {
  // minhas.js: guarda a área que sai da tela; a que entra traz as próprias respostas (ou começa em branco)
  const antes = editado ? maCapturar() : (guardarAgora(), null), reg = editado ? null : extra.guardada || maMesma(polis);
  if (reg) nome = reg.nome;
  let motivo = MUN ? null : 'janela';
  if ($('viv-res')) $('viv-res').innerHTML = '';
  if (MUN) {
    const bl = escolherBloco(polis);
    if (!bl) motivo = 'grande';
    else { try { await carregarBloco(...bl); } catch (e) { motivo = /fora/.test(e.message) ? 'fora' : 'erro'; } }
  }
  let r = MUN && motivo ? { fora: true } : calcular(polis, nome, desc);
  if (MUN && !r.fora && r.idx.filter(i => DISP[i]).length < .8 * r.idx.length) { r = { fora: true }; motivo = 'fora'; }
  const fora = !!r.fora;
  $('aviso-fora').textContent = AVISO[motivo] || AVISO.janela;
  if (fora) r = { nome, desc, polis, fora: true, areaHa: polis.reduce((s, p) => s + areaAnel(p[0]) - p.slice(1).reduce((t, h) => t + areaAnel(h), 0), 0) / 1e4 };
  $('p-res').classList.toggle('so-bases', fora); $('aviso-fora').hidden = !fora;
  atual = r; maPreparar(r, reg, editado, antes); gArea.clearLayers(); gDes.clearLayers();
  const lay = L.polygon(polis.map(p => p.map(a => a.map(([x, y]) => [y, x]))), { color: '#E6FF3B', weight: 3, fillColor: '#E6FF3B', fillOpacity: .15, pmIgnore: false }).addTo(gArea);
  tornarEditavel(lay);
  if (!editado) mapa.fitBounds(lay.getBounds(), { paddingTopLeft: [20, 70], paddingBottomRight: innerWidth >= 900 ? [480, 20] : [20, Math.min(innerHeight * .55, 420)], maxZoom: 17 });
  $('r-nome').textContent = nome; $('r-desc').textContent = desc || '';
  $('r-foto').hidden = !extra.foto; if (extra.foto) { const im = $('r-foto').querySelector('img'); im.src = DIR + extra.foto; im.alt = extra.foto_legenda || ''; im.onclick = () => im.classList.toggle('grande'); $('r-foto').querySelector('figcaption').textContent = extra.foto_legenda || ''; }
  $('r-nota').hidden = !extra.nota; $('r-nota').textContent = extra.nota || '';
  $('r-area').textContent = fmtHa(r.areaHa); $('r-app').textContent = fora ? '–' : pct(r.fApp); $('r-verde').textContent = fora ? '–' : pct(r.verde);
  painel('p-res'); if (!editado || fora) aba('diag'); else aba(document.querySelector('.abas [aria-selected=true]').id.slice(2)); if (!fora) mostrarDiag();
  r.acompFeito = false;
  ['classes', 'indices'].forEach(id => $(id).innerHTML = ''); limparProjeto(); limparCampo(); if (!$('t-campo').hidden) abrirCampo(r);
  if (fora) { ligadas.delete('classes'); refazer('classes'); }
  if (typeof cfNovaArea === 'function') cfNovaArea(r);
  carregarBases(r);
  if (!fora) aoAbrirArea(r, editado);
}
function aba(q) {
  for (const t of ['diag', 'acomp', 'proj', 'campo', 'rel']) { $('a-' + t).setAttribute('aria-selected', t === q); $('t-' + t).hidden = t !== q; }
  { const b = $('a-' + q), A = b.parentElement; if (A.scrollWidth > A.clientWidth) A.scrollTo({ left: b.offsetLeft - A.clientWidth / 2 + b.offsetWidth / 2, behavior: 'smooth' }); }
  if (q === 'campo') abrirCampo(atual);
  if (q === 'acomp' && atual && !atual.acompFeito && !atual.fora) { atual.acompFeito = true; mostrarAcomp(); }
  if (q === 'acomp' && atual) { atual.drawN && atual.drawN(); atual.drawR && atual.drawR(); }
}
$('a-diag').onclick = () => aba('diag'); $('a-acomp').onclick = () => aba('acomp'); $('a-proj').onclick = () => aba('proj'); $('a-campo').onclick = () => aba('campo'); $('a-rel').onclick = () => aba('rel');
['c-reg', 'c-esp', 'c-inv', 'c-solo', 'c-cob', 'c-idade', 'c-veg'].forEach(id => $(id) && $(id).addEventListener('input', () => atual && (atual.fora ? typeof protDiag === 'function' && protDiag(atual) : mostrarDiag())));
// regenerantes e invasoras de campo mudam o método por parte (motor único): Projeto e PRAD acompanham
let tSinc = null; const agendarSinc = () => { clearTimeout(tSinc); tSinc = setTimeout(() => atual && !atual.fora && typeof sincronizarProjeto === 'function' && sincronizarProjeto(atual), 700); };
['c-reg', 'c-inv'].forEach(id => $(id) && $(id).addEventListener('input', agendarSinc));
$('s-ini').innerHTML = Array.from({ length: 8 }, (_, i) => `<option>${2017 + i}</option>`).join('');
$('s-ini').onchange = $('s-meta').onchange = () => atual && mostrarAcomp();
if ($('det-cerca')) $('det-cerca').addEventListener('toggle', () => { if ($('det-cerca').open && typeof abrirCerca === 'function') abrirCerca(atual); });
$('b-outra').onclick = $('b-voltar').onclick = () => { guardarAgora(); maLista(''); if (typeof limparLegal === 'function') limparLegal(); atual = null; gArea.clearLayers(); limparProjeto(); limparCampo(); painel('p-inicio'); $('ficha').scrollTop = 0; const [a, b, c, d] = VISTA; mapa.fitBounds([[b, a], [d, c]], { paddingBottomRight: innerWidth >= 900 ? [460, 0] : [0, 200] }); };

// desenhar (Leaflet-Geoman; a barra no mapa tem também retângulo, linha, ponto, editar, mover e apagar)
let nVerts = 0;
mapa.on('pm:drawstart', e => { nVerts = 0; if (e.shape === 'Polygon') { $('b-conc').disabled = true; e.workingLayer.on('pm:vertexadded', () => { nVerts++; $('b-conc').disabled = nVerts < 3; $('desenho-t').textContent = nVerts < 3 ? `Faltam ${3 - nVerts} ponto(s).` : `${nVerts} pontos. Clique no primeiro ponto ou em Concluir para fechar.`; }); } });
mapa.on('pm:drawend', () => { if (!$('p-desenho').hidden) painel(atual ? 'p-res' : 'p-inicio'); });
$('b-desenhar').onclick = () => { $('s-ini').value = 2017; painel('p-desenho'); mapa.pm.enableDraw('Polygon'); };
$('b-desf').onclick = () => { const d = mapa.pm.Draw.Polygon; if (d._layer && d._layer.getLatLngs().length) { d._removeLastVertex(); nVerts = Math.max(0, nVerts - 1); $('b-conc').disabled = nVerts < 3; } };
$('b-canc').onclick = () => { mapa.pm.disableDraw(); painel(atual ? 'p-res' : 'p-inicio'); };
$('b-conc').onclick = () => mapa.pm.Draw.Polygon._finishShape();

// abrir KML / GeoJSON
$('b-arq').onclick = () => $('arq').click();
const coordOk = aneis => aneis.every(a => a.every(([x, y]) => Math.abs(x) <= 180 && Math.abs(y) <= 85));   // NaN também reprova
const ERRO_COORD = 'As coordenadas do arquivo não estão em graus (latitude e longitude). Parece UTM: no QGIS, exporte de novo escolhendo o sistema EPSG:4326 ou EPSG:4674.';
$('arq').onchange = async e => {
  const f = e.target.files[0]; if (!f) return; e.target.value = '';
  let polis = [], linha = null, t;
  try { t = /\.kmz$/i.test(f.name) ? await lerKMZ(await f.arrayBuffer()) : await f.text(); } catch (err) { alert('Não consegui ler o arquivo: ' + err.message); return; }
  try {
    if (/\.kml$/i.test(f.name) || t.trim().startsWith('<')) {
      const xml = new DOMParser().parseFromString(t, 'application/xml');
      xml.querySelectorAll('Polygon').forEach(pg => {
        const anel = s => s.trim().split(/\s+/).map(c => c.split(',').map(Number).slice(0, 2));
        const ext = pg.querySelector('outerBoundaryIs coordinates'), ins = [...pg.querySelectorAll('innerBoundaryIs coordinates')];
        if (ext) polis.push([anel(ext.textContent), ...ins.map(i => anel(i.textContent))]);
      });
      const ls = xml.querySelector('LineString coordinates'); if (ls) linha = ls.textContent.trim().split(/\s+/).map(c => c.split(',').map(Number));
    } else {
      const g = JSON.parse(t), feats = g.type === 'FeatureCollection' ? g.features : g.type === 'Feature' ? [g] : [{ geometry: g }];
      feats.forEach(ft => { const gm = ft.geometry; if (!gm) return; if (gm.type === 'Polygon') polis.push(gm.coordinates); if (gm.type === 'MultiPolygon') polis.push(...gm.coordinates); if (gm.type === 'LineString' && !linha) linha = gm.coordinates; });
    }
  } catch (err) { alert('Não consegui ler o arquivo: ' + (err instanceof SyntaxError ? 'ele está vazio ou não é KML, KMZ nem GeoJSON.' : err.message)); return; }
  if (!polis.length && !linha && maEhCopia(t)) { maLista(maAbrirCopia(t)); return; }   // é uma cópia de "Minhas áreas"
  if (!polis.length && linha && linha.length > 1) { if (!coordOk([linha])) { alert(ERRO_COORD); return; } pedirFaixa('linha', linha.map(([x, y]) => L.latLng(y, x))); return; }
  if (!polis.length) { alert('O arquivo não tem polígono nem linha.'); return; }
  polis = polis.map(p => p.filter(a => a.length > 3)).filter(p => p.length);
  if (!polis.length) { alert('O polígono do arquivo tem menos de 3 cantos.'); return; }
  if (!polis.every(coordOk)) { alert(ERRO_COORD); return; }
  abrirArea(polis, f.name.replace(/\.(kml|kmz|geojson|json)$/i, ''), 'Arquivo aberto do seu computador (não sai do navegador).');
};

// ---------- relatório ----------
$('b-geo').onclick = () => {
  const r = atual, k = r.fora ? {} : criterios(r);
  const bases = basesProps(r);
  const props = r.fora ? { nome: r.nome, area_ha: +r.areaHa.toFixed(3), ...bases, gerado_em: new Date().toISOString(), fonte: 'Regenera (prévia) · GEO HORUS' } : { nome: r.nome, area_ha: +r.areaHa.toFixed(3), app_pct: Math.round(r.fApp * 100), verde_vs_mata_pct: Math.round(r.verde * 100), potencial_regeneracao: k.geral ? CL[k.geral] : null, estrategia: k.geral ? ESTRAT[k.geral] : null, distancia_mata_mediana_m: Math.round(r.dMed), distancia_mata_m: Number.isFinite(r.dMin) ? Math.round(r.dMin) : null, mata_600m_pct: Math.round(r.mata600 * 100), perda_hansen_ha: r.perdaAno, semaforo: r.semaforo ? r.semaforo.t : null, mapbiomas_adaptado: r.mapbiomas ? r.mapbiomas.final : null, mapbiomas_transicao: r.mapbiomas ? r.mapbiomas.transicao : null, mapbiomas_nativa_pct: r.mb11 ? Object.fromEntries(r.mb11.nativa.map(([a, f]) => [a, Math.round(f * 100)])) : null, delta_evi: r.mapbiomas ? +r.mapbiomas.dEVI.toFixed(3) : null, ...bases, gerado_em: new Date().toISOString(), fonte: 'Regenera (prévia) · GEO HORUS' };
  if (!r.fora) Object.assign(props, extrasExport(r));
  const g = { type: 'FeatureCollection', features: [{ type: 'Feature', properties: props, geometry: r.polis.length === 1 ? { type: 'Polygon', coordinates: r.polis[0] } : { type: 'MultiPolygon', coordinates: r.polis } }] };
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(g, null, 1)], { type: 'application/geo+json' })); a.download = 'regeneracao-geohorus.geojson'; document.body.appendChild(a); a.click(); setTimeout(() => a.remove(), 500);
};
function basesProps(r) {
  const o = {}; if (!r.bases) return o;
  for (const t of r.bases.temas || []) o['base_' + t.id] = (t.itens || []).slice(0, 3).map(c => c.rotulo + (c.frac != null ? ' (' + Math.round(c.frac * 100) + '%)' : '')).join('; ') || null;
  for (const t of r.bases.legal || []) o['legal_' + t.id] = t.valor;
  return o;
}
$('b-pdf').onclick = async () => {
  const r = atual, bt = $('b-pdf'), txt = bt.textContent; bt.disabled = true; bt.textContent = 'Preparando os mapas…';
  if (!r.bases) { bt.textContent = 'Esperando as bases oficiais…'; for (let t = 0; t < 60 && !r.bases && atual === r; t++) await new Promise(ok => setTimeout(ok, 500)); bt.textContent = 'Preparando os mapas…'; }
  let mapasH = ''; try { mapasH = await mapasRelatorio(r); } catch (e) { mapasH = '<p class="fonte">Não consegui montar os mapas agora: ' + esc(e.message) + '</p>'; }
  bt.disabled = false; bt.textContent = txt;
  const basesH = $('bases').innerHTML, fonteB = 'Bases oficiais consultadas na hora: IBGE (BDIA, BC250/BC100, biomas, TIs e quilombolas), Serviço Geológico do Brasil (geologia, geodiversidade, hidrogeologia, suscetibilidade) e SICAR (imóveis). Escalas regionais (1:250 mil a 1:5 milhões): servem para orientar, não substituem levantamento de campo.';
  if (r.fora) {
    $('relatorio').innerHTML = `<h1>Diagnóstico da área: meio físico e situação legal</h1>
      <p><b>${esc(r.nome)}</b> · ${fmtHa(r.areaHa)} · gerado em ${new Date().toLocaleDateString('pt-BR')}</p>${basesH}${mapasH}
      <p class="fonte">${fonteB} Gerado na plataforma Regenera (GEO HORUS) · geohorus.com</p>`;
    return laudoRelatorio(r, `<section class="capa"><h1>Diagnóstico da área</h1><p class="capa-sub">Meio físico e situação legal</p></section>
      <h2>Meio físico e situação legal</h2>${basesH}${mapasH}<h2 class="semnum">Fontes e limites</h2><p class="fonte">${fonteB}</p>`, 'Diagnóstico da área', bt, txt);
  }
  if (!r.acompFeito) { r.acompFeito = true; await mostrarAcomp(); }
  const k = criterios(r), data = new Date().toLocaleDateString('pt-BR');
  const rel = $('relatorio');
  rel.innerHTML = `<h1>Diagnóstico e acompanhamento da regeneração</h1>
    <p><b>${esc(r.nome)}</b> · ${fmtHa(r.areaHa)} · ${pct(r.fApp)} em APP modelada · gerado em ${data}</p>
    <h2>Diagnóstico: potencial de regeneração ${k.geral ? CL[k.geral].toLowerCase() + (k.conf === 'alta' ? '' : ' (estimativa)') : '–'}</h2><p>${textoPotencial(k)}</p>
    ${$('tab-crit').outerHTML}${$('tab-diag').outerHTML}
    <h2>Meio físico e situação legal</h2>${basesH}
    <h2>Acompanhamento: ${esc(r.semaforo ? r.semaforo.t : '')}</h2><p>${esc(r.semaforo ? r.semaforo.p : '')}</p>
    <div class="graf">${$('g-ndvi').innerHTML}</div><p class="fonte">Verde da área ÷ mata vizinha no período seco (Sentinel-2, 2017–2026).</p>
    <h2>Alertas</h2><ul>${(r.alertas || []).map(a => `<li>${esc(a)}</li>`).join('')}</ul>
    <h2>Leitura no padrão do MapBiomas (adaptada)</h2>${$('mb').innerHTML}
    ${$('classes').innerHTML}${$('indices').innerHTML.replace(/<a href="#" id="est-mudar">mudar<\/a>/, '')}
    ${mapasH}
    ${r.projeto && r.projeto.resumo ? `<h2>Projeto de restauração (esquemático)</h2>${$('proj-res').innerHTML.replace(/<h2>Projeto desenhado<\/h2>/, '')}` : ''}
    <p class="fonte">Triagem por satélite para orientar a vistoria; não substitui laudo. Critérios: Embrapa, Documentos 373 (2021). Bases: Sentinel-2 e Sentinel-1 (Copernicus/ESA), Hansen/UMD GFC v1.12, ESA WorldCover 2021, Copernicus DEM, MODIS MCD64A1. ${fonteB} Gerado na plataforma Regenera (GEO HORUS) · geohorus.com</p>`;
  const crit = $('tab-crit').outerHTML + $('tab-diag').outerHTML;
  laudoRelatorio(r, `<section class="capa"><h1>Diagnóstico e acompanhamento da regeneração</h1><p class="capa-sub">Triagem por satélite para orientar a vistoria de campo</p></section>
    <h2>Diagnóstico: potencial de regeneração ${k.geral ? CL[k.geral].toLowerCase() + (k.conf === 'alta' ? '' : ' (estimativa)') : '–'}</h2><p>${textoPotencial(k)}</p>
    <p class="cap">Quadro 1. Critérios do potencial de regeneração</p>${crit}
    <h2>Meio físico e situação legal</h2>${basesH}
    <h2>Acompanhamento: ${esc(r.semaforo ? r.semaforo.t : '')}</h2><p>${esc(r.semaforo ? r.semaforo.p : '')}</p>
    <figure><div class="graf">${$('g-ndvi').innerHTML}</div><figcaption>Figura 1. Verde da área ÷ mata vizinha no período seco (Sentinel-2, 2017–2026).</figcaption></figure>
    ${(r.alertas || []).length ? `<h2>Alertas</h2><ul>${r.alertas.map(a => `<li>${esc(a)}</li>`).join('')}</ul>` : ''}
    <h2>Leitura no padrão do MapBiomas (adaptada)</h2>${$('mb').innerHTML}
    ${$('classes').innerHTML}${$('indices').innerHTML.replace(/<a href="#" id="est-mudar">mudar<\/a>/, '')}
    ${mapasH.replace('<h2>Mapas da área</h2>', '<h2>Mapas da área</h2><p>Mapas na mesma escala, com a área em destaque. As bases regionais servem para orientar e não substituem levantamento de campo.</p>')}
    ${r.projeto && r.projeto.resumo ? `<h2>Projeto de restauração (esquemático)</h2>${$('proj-res').innerHTML.replace(/<h2>Projeto desenhado<\/h2>/, '')}` : ''}
    <h2 class="semnum">Fontes e limites</h2><p class="fonte">Triagem por satélite para orientar a vistoria; não substitui laudo de campo. Critérios: Embrapa, Documentos 373 (2021). Bases: Sentinel-2 e Sentinel-1 (Copernicus/ESA), Hansen/UMD GFC v1.12, ESA WorldCover 2021, Copernicus DEM, MODIS MCD64A1. ${fonteB}</p>`,
    'Diagnóstico e acompanhamento da regeneração', bt, txt, k);
};
// relatório em PDF (pdf.js); se o gerador não carregar, cai na impressão do navegador
async function laudoRelatorio(r, html, titulo, bt, txt, k) {
  const [lon0, lat0] = typeof centroide === 'function' ? centroide(r.polis) : [NaN, NaN];
  const ident = [['Área', r.nome], ['Superfície', fmtHa(r.areaHa)]];
  if (!r.fora) ident.push(['Em APP modelada', pct(r.fApp)]);
  if (k && k.geral) ident.push(['Potencial de regeneração', CL[k.geral] + (k.conf === 'alta' ? '' : ' (estimativa por satélite, a confirmar em campo)')]);
  if (Number.isFinite(lat0) && typeof gms === 'function') ident.push(['Coordenada central', gms(lat0, 'lat') + ' · ' + gms(lon0, 'lon') + ' (SIRGAS 2000)']);
  ident.push(['Data', new Date().toLocaleDateString('pt-BR')]);
  const slug = String(r.nome || 'area').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^\w]+/g, '-').replace(/^-|-$/g, '').slice(0, 40).toLowerCase();
  bt.disabled = true;
  try { await baixarLaudo({ html, titulo, ident, arquivo: `Regenera-diagnostico-${slug}-${new Date().toISOString().slice(0, 10)}.pdf`, aviso: 'Triagem por satélite para orientar a vistoria; não substitui laudo de campo.', passo: t => { bt.textContent = t; } }); }
  catch (e) { console.error(e); setTimeout(() => print(), 100); }
  finally { bt.disabled = false; bt.textContent = txt; }
}

// ---------- carga inicial ----------
(async () => {
  try {
    ctl = iniciarFerramentas();
    if (MUN) {
      [IDX, EX] = await Promise.all([fetch(DMUN + 'indice.json').then(r => r.json()), fetch(DIR + 'exemplos.geojson').then(r => r.json())]);
      M = { camadas: IDX.camadas, pixel_m: IDX.pixel_m, escalas: IDX.escalas, b4326: IDX.b4326 }; RF = { fogo: { anos: [] } };
      VISTA = IDX.b4326;
    } else {
      [M, RF, EX] = await Promise.all(['base.json', 'radar_fogo.json', 'exemplos.geojson'].map(u => fetch(DIR + u).then(r => r.json())));
      const mN = await fetch(DIR + 'ndvi.json').then(r => r.json());
      const tB = M.camadas.length * NN, tN = mN.periodos.length * NN, soma = tB + tN;
      const bb = await baixarBin(DIR + 'base.bin', tB, 'base', 0, soma);
      M.camadas.forEach((c, k) => camada[c] = bb.subarray(k * NN, (k + 1) * NN));
      ND = { per: mN.periodos, buf: await baixarBin(DIR + 'ndvi.bin', tN, 'ndvi', tB, soma) };
      VISTA = M.b4326;
      montarCamadas();
    }
    contornos();
    $('lista-ex').innerHTML = EX.features.map((f, i) => `<button data-i="${i}"><b>${esc(f.properties.nome)}</b><small>${esc(f.properties.descricao)}</small></button>`).join('');
    const abrirEx = f => { $('s-ini').value = f.properties.inicio || 2017; abrirArea(f.geometry.type === 'MultiPolygon' ? f.geometry.coordinates : [f.geometry.coordinates], f.properties.nome, f.properties.descricao, f.properties); };
    $('lista-ex').querySelectorAll('button').forEach(b => b.onclick = () => abrirEx(EX.features[+b.dataset.i]));
    document.querySelectorAll('[data-jan]').forEach(el => el.hidden = el.dataset.jan !== JAN);
    painel('p-inicio');
    const caso = EX.features.find(f => f.properties.abrir);
    if (document.readyState === 'loading') await new Promise(ok => addEventListener('DOMContentLoaded', ok, { once: true }));
    window.regeneracao = { mapa, abrirArea, estado: () => atual, EX, ctl: () => ctl };
    if (maPorEndereco()) return;   // área guardada que pertence a esta janela de dados
    if (caso) { abrirEx(caso); return; }
    const [a, b, c, d] = VISTA; mapa.fitBounds([[b, a], [d, c]], { paddingTopLeft: [10, 60], paddingBottomRight: innerWidth >= 900 ? [470, 10] : [10, Math.min(innerHeight * .55, 420)] });
  } catch (e) { $('carga-t').textContent = 'Não consegui carregar as bases: ' + e.message; }
})();
