// Monitor de Regeneração (prévia) · GEO HORUS
// Tudo roda no navegador: as bases da área demo vêm pré-processadas em dados/*.bin (grade EPSG:3857, 512 x 512, ~9,4 m).
'use strict';
const $ = id => document.getElementById(id);
const R = 6378137, rad = d => d * Math.PI / 180;
const ESRI = 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}';

// ---------- janela de dados ----------
// murici = área pública de demonstração (entorno da ESEC de Murici/AL); prad = caso real de PRAD executado (só o polígono do PRAD)
const JAN = new URLSearchParams(location.search).get('janela') === 'prad' ? 'prad' : 'murici';
const DIR = JAN === 'prad' ? 'dados/prad/' : 'dados/';

// ---------- mapa ----------
const mapa = L.map('mapa', { zoomControl: false, maxZoom: 19 }).setView(JAN === 'prad' ? [-10.596, -37.134] : [-9.254, -35.881], 14);
L.tileLayer(ESRI, { maxZoom: 19, maxNativeZoom: 18, attribution: 'Imagem © Esri, Maxar, Earthstar Geographics · Dados: Copernicus, Hansen/UMD, ESA WorldCover, NASA, MMA' }).addTo(mapa);
L.control.zoom({ position: 'topright' }).addTo(mapa);
L.control.scale({ imperial: false, position: 'bottomleft' }).addTo(mapa);
const gArea = L.layerGroup().addTo(mapa), gDes = L.layerGroup().addTo(mapa);
function alturaFicha() { document.documentElement.style.setProperty('--ficha-h', (innerWidth < 900 ? $('ficha').offsetHeight : 0) + 'px'); }
new ResizeObserver(alturaFicha).observe($('ficha'));

// ---------- estado ----------
let M, B, ND, S1 = null, RF, EX;      // metadados, camadas base, cubo NDVI, cubo radar, radar/fogo meta, exemplos
const N = 512, NN = N * N;
let camada = {};                        // nome -> Uint8Array(NN)
let atual = null;                       // resultado da área escolhida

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
function areaAnel(c) { let a = 0; const n = c.length; for (let i = 0; i < n; i++) { const p1 = c[i], p2 = c[(i + 1) % n], p3 = c[(i + 2) % n]; a += (rad(p3[0]) - rad(p1[0])) * Math.sin(rad(p2[1])); } return Math.abs(a * R * R / 2); }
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
  const ov = (url, op = .75) => L.imageOverlay(url, lim, { opacity: op, interactive: false, className: 'pix' });
  const iS = y => ND.per.indexOf(y + '-seca');
  const ndv = (k, i) => { const v = ND.buf[k * NN + i]; return v === 255 ? NaN : v / 200; };
  const mudanca = i => { const a0 = media([ndv(iS(2017), i), ndv(iS(2018), i)].filter(Number.isFinite)), a1 = media([ndv(iS(2024), i), ndv(iS(2025), i)].filter(Number.isFinite)), dd = a1 - a0; if (!Number.isFinite(dd) || Math.abs(dd) < .08) return null; const t = Math.min(1, Math.abs(dd) / .35); return dd > 0 ? [20, 150, 60, 80 + 170 * t] : [150, 85, 20, 80 + 170 * t]; };
  const L1 = {
    'Mata de referência': ov(pintar(i => camada.mata[i] ? [30, 160, 80, 150] : null)),
    'APP modelada e córregos': ov(pintar(i => camada.rios[i] ? [120, 200, 255, 255] : camada.app[i] ? [31, 111, 208, 150] : null), .9),
    'Mata perdida 2001–2024 (Hansen)': ov(pintar(i => { const y = camada.perda[i]; if (!y) return null; const t = (y - 1) / 23; return [255, Math.round(230 - 200 * t), 0, 230]; }), .9),
    'Mudança do verde 2017→2025': ov(pintar(mudanca), .9),
    'Cobertura 2021 (ESA WorldCover)': ov(pintar(i => { const c = WC[camada.wc[i]]; return c ? [...c, 170] : null; }), .7),
  };
  L.control.layers(null, L1, { position: 'topright', collapsed: true }).addTo(mapa);
  L1['APP modelada e córregos'].addTo(mapa);
  L.rectangle(lim, { color: '#fff', weight: 1.5, dashArray: '6 6', fill: false, interactive: false }).addTo(mapa);
  if (JAN === 'murici') fetch('dados/ucs.geojson').then(r => r.json()).then(g => L.geoJSON(g, { interactive: false, style: { color: '#ffffff', weight: 2, fill: false, dashArray: '2 5', opacity: .9 } }).addTo(mapa)
    .eachLayer(l => l.bindTooltip('ESEC de Murici (CNUC/MMA)', { permanent: false }))).catch(() => {});
}

// ---------- diagnóstico ----------
const CL = { A: 'Alto', M: 'Médio', B: 'Baixo' }, NV = { A: 3, M: 2, B: 1 };
function classe(v, alto, medio, maiorMelhor = true) { if (!Number.isFinite(v)) return null; return maiorMelhor ? (v >= alto ? 'A' : v >= medio ? 'M' : 'B') : (v <= alto ? 'A' : v <= medio ? 'M' : 'B'); }
function calcular(polis, nome, desc) {
  const A = rasterizar(polis);
  if (A.n < 3) return { fora: true };
  const areaHa = polis.reduce((s, p) => s + areaAnel(p[0]) - p.slice(1).reduce((t, h) => t + areaAnel(h), 0), 0) / 1e4;
  const pxHa = M.pixel_m ** 2 / 1e4, idx = []; for (let i = 0; i < NN; i++) if (A.dentro[i]) idx.push(i);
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
  const secos = serie.filter(s => s.p.endsWith('seca') && Number.isFinite(s.rel));
  const verde = media(secos.slice(-2).map(s => s.rel));
  return { nome, desc, polis, idx, ref, n: idx.length, areaHa, fApp, appHa: { rio: appRio * pxHa, nas: appNas * pxHa, dec: appDec * pxHa }, decl, elev: [Math.min(...elev), Math.max(...elev)], cob, tc2000, perdaAno, dMin, mata200: anel200[0] / anel200[1], mata600: anel600[0] / anel600[1], serie, lenhosa, solo, verde };
}
function criterios(r) {
  const campo = { reg: parseFloat($('c-reg').value), esp: parseFloat($('c-esp').value), inv: parseFloat($('c-inv').value), solo: $('c-solo').value };
  const C = [
    { n: 'Cobertura de vegetação nativa', lim: '≥ 60% · 30–60% · < 30%', v: pct(r.lenhosa) + ' com verde de mata no seco', c: classe(r.lenhosa, .6, .3), o: 'satélite' },
    { n: 'Remanescente natural vizinho', lim: '≤ 200 m · 200–600 m · > 600 m', v: Number.isFinite(r.dMin) ? Math.round(r.dMin) + ' m' : '> 650 m', c: classe(Number.isFinite(r.dMin) ? r.dMin : 9999, 200, 600, false), o: 'satélite' },
    { n: 'Solo', lim: 'coberto · exposto em partes · exposto', v: campo.solo ? { A: 'coberto', M: 'exposto em partes', B: 'exposto/compactado' }[campo.solo] : pct(r.solo) + ' com solo à mostra no seco', c: campo.solo || classe(r.solo, .1, .5, false), o: campo.solo ? 'campo' : 'satélite' },
    { n: 'Regenerantes nativos/ha', lim: '≈ 2 mil · 1–2 mil · < 1 mil', v: Number.isFinite(campo.reg) ? campo.reg.toLocaleString('pt-BR') : 'conferir', c: classe(campo.reg, 2000, 1000), o: 'campo' },
    { n: 'Espécies nativas', lim: '> 20 · 10–20 · < 10', v: Number.isFinite(campo.esp) ? campo.esp : 'conferir', c: Number.isFinite(campo.esp) ? (campo.esp > 20 ? 'A' : campo.esp >= 10 ? 'M' : 'B') : null, o: 'campo' },
    { n: 'Invasoras/exóticas competidoras', lim: '≤ 40% · 40–70% · > 70%', v: Number.isFinite(campo.inv) ? campo.inv + '%' : 'conferir', c: classe(campo.inv, 40, 70, false), o: 'campo' },
  ];
  const com = C.filter(c => c.c), nota = com.length ? Math.floor(mediana(com.map(c => NV[c.c]))) : NaN;
  const geral = Number.isFinite(nota) ? ['B', 'B', 'M', 'A'][nota] : null;
  return { C, geral, nCampo: C.filter(c => c.o === 'campo' && c.c).length };
}
const ESTRAT = {
  A: 'Condução da regeneração natural: isolar a área e controlar o que degrada (gado, fogo, gramínea exótica). Plantar só onde falhar.',
  M: 'Plantio conjugado com condução da regeneração: adensamento, enriquecimento ou nucleação nas falhas.',
  B: 'Plantio em área total (mudas ou semeadura direta), com preparo e controle de competidoras.',
};
function mostrarDiag() {
  const r = atual, k = criterios(r);
  const cor = { A: 'var(--ok)', M: 'var(--mid)', B: 'var(--bad)' }[k.geral] || 'var(--muted)';
  $('prn').style.color = cor;
  $('prn-t').style.color = 'var(--ink)';
  $('prn-t').textContent = k.geral ? `Potencial de regeneração ${CL[k.geral].toLowerCase()}` : 'Sem dados suficientes';
  $('prn-p').innerHTML = (k.geral ? esc(ESTRAT[k.geral]) : '') + `<br><span class="fonte">${k.nCampo ? `Satélite + ${k.nCampo} item(ns) de campo.` : 'Pré-classificação só por satélite. Os itens de campo (regenerantes, espécies, invasoras) fecham a classificação.'}</span>`;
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
}

// ---------- acompanhamento ----------
function avaliar(r, inicio, meta) {
  const sec = r.serie.filter(s => s.p.endsWith('seca') && Number.isFinite(s.rel)).map(s => ({ ano: +s.p.slice(0, 4), rel: s.rel }));
  const uso = sec.filter(s => s.ano >= inicio);
  if (uso.length < 3) return { cor: 'mid', t: 'Série curta demais', p: 'Poucos anos com imagem limpa depois do início escolhido.' };
  const atualV = (uso.at(-1).rel + (uso.at(-2)?.rel ?? uso.at(-1).rel)) / 2, ini = uso[0].rel;
  const ult = uso.slice(-6), inc = theilSen(ult.map(s => s.ano), ult.map(s => s.rel));
  const pico = Math.max(...uso.slice(-4, -1).map(s => s.rel)), queda = uso.at(-1).rel - pico;
  const base = `Hoje a área tem ${pct(atualV)} do verde da mata vizinha (em ${uso[0].ano} tinha ${pct(ini)}).`;
  if (queda <= -0.2) return { cor: 'bad', t: 'Queda forte no último ano', p: base + ' Caiu de repente: pode ser corte, fogo ou roçada. Vale vistoriar.' };
  if (meta > 0) {
    const anos = uso.at(-1).ano - inicio, esperado = Math.min(.9, ini + (.9 - ini) * anos / meta);
    if (atualV >= esperado - .05) return { cor: 'ok', t: 'No ritmo da meta', p: base + ` A meta pedia uns ${pct(esperado)} a esta altura.` };
    if (atualV >= esperado - .15) return { cor: 'mid', t: 'Um pouco atrás da meta', p: base + ` A meta pedia uns ${pct(esperado)}.` };
    return { cor: 'bad', t: 'Bem atrás da meta', p: base + ` A meta pedia uns ${pct(esperado)}. Vale vistoriar.` };
  }
  if (atualV >= .9) return { cor: 'ok', t: 'Já parece mata', p: base };
  if (inc >= .02 && atualV >= ini + .08) return { cor: 'ok', t: 'Está recuperando', p: base + ` Sobe cerca de ${Math.round(inc * 100)} pontos por ano.` };
  if (atualV < .75 && inc < .01 && uso.length >= 5) return { cor: 'bad', t: 'Sem sinal de recuperação', p: base + ' Faz anos que não sobe.' };
  return { cor: 'mid', t: 'Devagar ou inconclusivo', p: base + ' A curva oscila; olhe o gráfico e, se precisar, vá a campo.' };
}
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
  const buf = await (await fetch(DIR + 's1vh.bin')).arrayBuffer();
  S1 = new Uint8Array(buf); return S1;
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
  } else if (+ano >= 2009) al.push(['mid', `Hansen/UMD marca ${fmtHa(ha)} de mata perdida em ${ano} (antes da série Sentinel-2).`]);
  if (RF.fogo.anos.length) al.push(['mid', `MODIS registrou queimada no quadrado em ${RF.fogo.anos.join(', ')} (500 m: conferir se pegou esta área).`]);
  if (r.fApp > .3 && r.verde < .75) al.push(['mid', `${pct(r.fApp)} da área está em APP modelada e o verde ainda está em ${pct(r.verde)} do da mata: recomposição obrigatória a acompanhar.`]);
  if (!al.length) al.push(['ok', 'Nenhuma queda brusca, perda de mata ou fogo detectados desde 2017.']);
  $('alertas').innerHTML = al.map(([c, t]) => `<div class="alerta ${c}">${esc(t)}</div>`).join('');
  r.alertas = al.map(a => a[1]);
  // radar (carrega só agora)
  $('g-radar').innerHTML = '<p class="fonte" style="padding-top:60px;text-align:center">Baixando o radar (5 MB)…</p>';
  const s1 = await carregarRadar();
  const vh = (k, ids) => { const a = []; for (const i of ids) { const v = s1[k * NN + i]; if (v !== 255) a.push(v / 8 - 30); } return a.length >= 3 ? mediana(a) : NaN; };
  r.radar = ND.per.map((p, k) => ({ p, area: vh(k, r.idx), mata: vh(k, r.ref) }));
  const todosV = r.radar.flatMap(s => [s.area, s.mata]).filter(Number.isFinite), lo = Math.floor(Math.min(...todosV)) - .5, hi = Math.ceil(Math.max(...todosV)) + .5;
  r.drawR = svgSerie($('g-radar'), [
    { v: r.radar.map(s => s.mata), sel: seco, cor: '#56706F', w: 2 },
    { v: r.radar.map(s => s.area), sel: seco, cor: '#c3d900', w: 2.5, pts: true },
  ], { lo, hi, ticks: [lo + .5, (lo + hi) / 2, hi - .5].map(v => Math.round(v)), fmt: v => v + ' dB', rot: 'Retroespalhamento VH do radar, área e mata' });
}

// ---------- escolher área ----------
function abrirArea(polis, nome, desc, extra = {}) {
  const r = calcular(polis, nome, desc);
  if (r.fora) { alert('A área precisa estar dentro do quadrado tracejado nesta prévia.'); return; }
  atual = r; gArea.clearLayers(); gDes.clearLayers();
  const lay = L.polygon(polis.map(p => p.map(a => a.map(([x, y]) => [y, x]))), { color: '#E6FF3B', weight: 3, fillColor: '#E6FF3B', fillOpacity: .15 }).addTo(gArea);
  mapa.fitBounds(lay.getBounds(), { paddingTopLeft: [20, 70], paddingBottomRight: innerWidth >= 900 ? [480, 20] : [20, Math.min(innerHeight * .55, 420)], maxZoom: 17 });
  $('r-nome').textContent = nome; $('r-desc').textContent = desc || '';
  $('r-foto').hidden = !extra.foto; if (extra.foto) { const im = $('r-foto').querySelector('img'); im.src = DIR + extra.foto; im.alt = extra.foto_legenda || ''; im.onclick = () => im.classList.toggle('grande'); $('r-foto').querySelector('figcaption').textContent = extra.foto_legenda || ''; }
  $('r-nota').hidden = !extra.nota; $('r-nota').textContent = extra.nota || '';
  $('r-area').textContent = fmtHa(r.areaHa); $('r-app').textContent = pct(r.fApp); $('r-verde').textContent = pct(r.verde);
  painel('p-res'); aba('diag'); mostrarDiag();
  r.acompFeito = false;
}
function aba(q) {
  for (const t of ['diag', 'acomp', 'rel']) { $('a-' + t).setAttribute('aria-selected', t === q); $('t-' + t).hidden = t !== q; }
  if (q === 'acomp' && atual && !atual.acompFeito) { atual.acompFeito = true; mostrarAcomp(); }
  if (q === 'acomp' && atual) { atual.drawN && atual.drawN(); atual.drawR && atual.drawR(); }
}
$('a-diag').onclick = () => aba('diag'); $('a-acomp').onclick = () => aba('acomp'); $('a-rel').onclick = () => aba('rel');
['c-reg', 'c-esp', 'c-inv', 'c-solo'].forEach(id => $(id).addEventListener('input', () => atual && mostrarDiag()));
$('s-ini').innerHTML = Array.from({ length: 8 }, (_, i) => `<option>${2017 + i}</option>`).join('');
$('s-ini').onchange = $('s-meta').onchange = () => atual && mostrarAcomp();
$('b-outra').onclick = () => { atual = null; gArea.clearLayers(); painel('p-inicio'); const [a, b, c, d] = M.b4326; mapa.fitBounds([[b, a], [d, c]], { paddingBottomRight: innerWidth >= 900 ? [460, 0] : [0, 200] }); };

// desenhar
let verts = [];
function redesenhar() {
  gDes.clearLayers();
  verts.forEach(v => L.marker(v, { interactive: false, icon: L.divIcon({ className: '', html: '<div class="vert"></div>', iconSize: [12, 12], iconAnchor: [6, 6] }) }).addTo(gDes));
  if (verts.length > 1) L.polygon(verts, { color: '#E6FF3B', weight: 2.5, fillOpacity: .12, dashArray: verts.length < 3 ? '4 4' : null, interactive: false }).addTo(gDes);
  $('b-conc').disabled = verts.length < 3;
  $('desenho-t').textContent = verts.length < 3 ? `Faltam ${3 - verts.length} ponto(s). Dentro do quadrado tracejado.` : `${verts.length} pontos. Toque em Concluir quando fechar a área.`;
}
$('b-desenhar').onclick = () => { $('s-ini').value = 2017; verts = []; atual = null; gArea.clearLayers(); painel('p-desenho'); redesenhar(); };
$('b-desf').onclick = () => { verts.pop(); redesenhar(); };
$('b-canc').onclick = () => { verts = []; gDes.clearLayers(); painel('p-inicio'); };
$('b-conc').onclick = () => { const anel = verts.map(v => [v.lng, v.lat]); anel.push(anel[0]); verts = []; abrirArea([[anel]], 'Área desenhada', ''); };
mapa.on('click', e => { if (!$('p-desenho').hidden) { verts.push(e.latlng); redesenhar(); } });

// abrir KML / GeoJSON
$('arq').onchange = async e => {
  const f = e.target.files[0]; if (!f) return; const t = await f.text(); e.target.value = '';
  let polis = [];
  try {
    if (/\.kml$/i.test(f.name) || t.trim().startsWith('<')) {
      const xml = new DOMParser().parseFromString(t, 'application/xml');
      xml.querySelectorAll('Polygon').forEach(pg => {
        const anel = s => s.trim().split(/\s+/).map(c => c.split(',').map(Number).slice(0, 2));
        const ext = pg.querySelector('outerBoundaryIs coordinates'), ins = [...pg.querySelectorAll('innerBoundaryIs coordinates')];
        if (ext) polis.push([anel(ext.textContent), ...ins.map(i => anel(i.textContent))]);
      });
    } else {
      const g = JSON.parse(t), feats = g.type === 'FeatureCollection' ? g.features : g.type === 'Feature' ? [g] : [{ geometry: g }];
      feats.forEach(ft => { const gm = ft.geometry; if (!gm) return; if (gm.type === 'Polygon') polis.push(gm.coordinates); if (gm.type === 'MultiPolygon') polis.push(...gm.coordinates); });
    }
  } catch (err) { alert('Não consegui ler o arquivo: ' + err.message); return; }
  if (!polis.length) { alert('O arquivo não tem polígono.'); return; }
  abrirArea(polis, f.name.replace(/\.(kml|geojson|json)$/i, ''), 'Arquivo aberto do seu computador (não sai do navegador).');
};

// ---------- relatório ----------
$('b-geo').onclick = () => {
  const r = atual, k = criterios(r);
  const props = { nome: r.nome, area_ha: +r.areaHa.toFixed(3), app_pct: Math.round(r.fApp * 100), verde_vs_mata_pct: Math.round(r.verde * 100), potencial_regeneracao: k.geral ? CL[k.geral] : null, estrategia: k.geral ? ESTRAT[k.geral] : null, distancia_mata_m: Number.isFinite(r.dMin) ? Math.round(r.dMin) : null, mata_600m_pct: Math.round(r.mata600 * 100), perda_hansen_ha: r.perdaAno, semaforo: r.semaforo ? r.semaforo.t : null, gerado_em: new Date().toISOString(), fonte: 'Monitor de Regeneração (prévia) · GEO HORUS' };
  const g = { type: 'FeatureCollection', features: [{ type: 'Feature', properties: props, geometry: r.polis.length === 1 ? { type: 'Polygon', coordinates: r.polis[0] } : { type: 'MultiPolygon', coordinates: r.polis } }] };
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(g, null, 1)], { type: 'application/geo+json' })); a.download = 'regeneracao-geohorus.geojson'; document.body.appendChild(a); a.click(); setTimeout(() => a.remove(), 500);
};
$('b-pdf').onclick = async () => {
  const r = atual; if (!r.acompFeito) { r.acompFeito = true; await mostrarAcomp(); }
  const k = criterios(r), data = new Date().toLocaleDateString('pt-BR');
  const rel = $('relatorio');
  rel.innerHTML = `<h1>Diagnóstico e acompanhamento da regeneração</h1>
    <p><b>${esc(r.nome)}</b> · ${fmtHa(r.areaHa)} · ${pct(r.fApp)} em APP modelada · gerado em ${data}</p>
    <h2>Diagnóstico: potencial de regeneração ${k.geral ? CL[k.geral].toLowerCase() : '–'}</h2><p>${k.geral ? esc(ESTRAT[k.geral]) : ''}</p>
    ${$('tab-crit').outerHTML}${$('tab-diag').outerHTML}
    <h2>Acompanhamento: ${esc(r.semaforo ? r.semaforo.t : '')}</h2><p>${esc(r.semaforo ? r.semaforo.p : '')}</p>
    <div class="graf">${$('g-ndvi').innerHTML}</div><p class="fonte">Verde da área ÷ mata vizinha no período seco (Sentinel-2, 2017–2026).</p>
    <h2>Alertas</h2><ul>${(r.alertas || []).map(a => `<li>${esc(a)}</li>`).join('')}</ul>
    <p class="fonte">Triagem por satélite para orientar a vistoria; não substitui laudo. Critérios: Embrapa, Documentos 373 (2021). Bases: Sentinel-2 e Sentinel-1 (Copernicus/ESA), Hansen/UMD GFC v1.12, ESA WorldCover 2021, Copernicus DEM, MODIS MCD64A1. Prévia da GEO HORUS · Paulo Santos Neto, geógrafo · geohorus.com</p>`;
  setTimeout(() => print(), 100);
};

// ---------- carga inicial ----------
(async () => {
  try {
    [M, RF, EX] = await Promise.all(['base.json', 'radar_fogo.json', 'exemplos.geojson'].map(u => fetch(DIR + u).then(r => r.json())));
    const mN = await fetch(DIR + 'ndvi.json').then(r => r.json());
    const tB = M.camadas.length * NN, tN = mN.periodos.length * NN, soma = tB + tN;
    const bb = await baixarBin(DIR + 'base.bin', tB, 'base', 0, soma);
    M.camadas.forEach((c, k) => camada[c] = bb.subarray(k * NN, (k + 1) * NN));
    ND = { per: mN.periodos, buf: await baixarBin(DIR + 'ndvi.bin', tN, 'ndvi', tB, soma) };
    montarCamadas();
    $('lista-ex').innerHTML = EX.features.map((f, i) => `<button data-i="${i}"><b>${esc(f.properties.nome)}</b><small>${esc(f.properties.descricao)}</small></button>`).join('');
    const abrirEx = f => { $('s-ini').value = f.properties.inicio || 2017; abrirArea(f.geometry.type === 'MultiPolygon' ? f.geometry.coordinates : [f.geometry.coordinates], f.properties.nome, f.properties.descricao, f.properties); };
    $('lista-ex').querySelectorAll('button').forEach(b => b.onclick = () => abrirEx(EX.features[+b.dataset.i]));
    document.querySelectorAll('[data-jan]').forEach(el => el.hidden = el.dataset.jan !== JAN);
    painel('p-inicio');
    const caso = EX.features.find(f => f.properties.abrir);
    window.regeneracao = { mapa, abrirArea, estado: () => atual, EX };
    if (caso) { abrirEx(caso); return; }
    const [a, b, c, d] = M.b4326; mapa.fitBounds([[b, a], [d, c]], { paddingTopLeft: [10, 60], paddingBottomRight: innerWidth >= 900 ? [470, 10] : [10, Math.min(innerHeight * .55, 420)] });
  } catch (e) { $('carga-t').textContent = 'Não consegui carregar as bases: ' + e.message; }
})();
