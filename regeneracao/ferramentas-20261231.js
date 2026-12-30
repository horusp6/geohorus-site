// Regenera (prévia) · GEO HORUS — ferramentas da tela
// 1) painel de mapas e camadas sempre visível  2) desenho (Geoman: polígono, retângulo, linha, ponto, editar, apagar)
// 3) classes dentro do polígono (hectares, cruzadas com APP)  4) pergunta do estágio e índices de vegetação certos
// 5) correlação dos índices com a altura do dossel  6) questionário de restauração que desenha o projeto no polígono
// Usa as variáveis globais de app.js (mapa, camada, ND, M, N, NN, atual, BXY, MUN, IDX...). Carregado antes de app.js;
// app.js chama iniciarFerramentas() na carga inicial.
'use strict';
if (L.PM) L.PM.setOptIn(true);   // só a área escolhida fica editável; camadas de dados não

// ---------- utilidades de grade ----------
const pxParaLatLng = (r, c) => { const [x0, y0, x1, y1] = M.b3857; return L.CRS.EPSG3857.unproject(L.point(x0 + (c + .5) / N * (x1 - x0), y1 - (r + .5) / N * (y1 - y0))); };
const mercParaPx = (x, y) => { const [x0, y0, x1, y1] = M.b3857; return [Math.floor((x - x0) / (x1 - x0) * N), Math.floor((y1 - y) / (y1 - y0) * N)]; };
const fatorK = () => Math.cos(rad((M.b4326[1] + M.b4326[3]) / 2));       // metros Mercator -> metros reais
function imagemMascara(fn) { return pintar(fn); }
function overlayGrade(url, op = .8) { const [a, b, c, d] = M.b4326; return L.imageOverlay(url, [[b, a], [d, c]], { opacity: op, interactive: false, className: 'pix', pmIgnore: true }); }
const rampa = (t, cores) => { t = Math.max(0, Math.min(1, t)); const k = t * (cores.length - 1), i = Math.min(cores.length - 2, Math.floor(k)), f = k - i; return cores[i].map((v, j) => Math.round(v + (cores[i + 1][j] - v) * f)); };
const RAMPA_VERDE = [[140, 81, 10], [216, 179, 101], [246, 232, 195], [199, 234, 229], [90, 180, 172], [1, 102, 94]];
const RAMPA_NDVI = [[165, 0, 38], [244, 109, 67], [254, 224, 139], [217, 239, 139], [102, 189, 99], [0, 104, 55]];
const RAMPA_ALT = [[255, 255, 204], [161, 218, 180], [65, 182, 196], [44, 127, 184], [37, 52, 148]];

// ---------- dados extras por bloco (índices do seco e altura do dossel) ----------
let IND = null, ALT = null;
const INDICES = {
  ndvi: { nome: 'NDVI', longo: 'NDVI (verde)', faixa: [0, .9] },
  evi: { nome: 'EVI', longo: 'EVI (verde que não satura)', faixa: [0, .7] },
  savi: { nome: 'SAVI', longo: 'SAVI (verde corrigido pelo solo)', faixa: [0, .9] },
  ndmi: { nome: 'NDMI', longo: 'NDMI (água na folha)', faixa: [-.2, .5] },
  ndre: { nome: 'NDRE', longo: 'NDRE (borda do vermelho, clorofila)', faixa: [0, .6] },
  bsi: { nome: 'BSI', longo: 'BSI (solo exposto; quanto maior, mais solo)', faixa: [-.4, .2] },
};
const ANOS = [2017, 2018, 2019, 2020, 2021, 2022, 2023, 2024, 2025, 2026];
const temExtras = () => MUN && IDX && IDX.partes && IDX.partes.i;
async function carregarIndices() { if (IND || !temExtras()) return IND; const b = BXY, v = await lerParte('i', ...b); if (b !== BXY) return carregarIndices(); return IND = v; }
async function carregarAltura() { if (ALT || !temExtras()) return ALT; const b = BXY, v = await lerParte('a', ...b); if (b !== BXY) return carregarAltura(); return ALT = v; }
// valor de um índice num pixel e ano (seco). NDVI: semestre seco; EVI: média anual; demais: mediana do seco
function valorIndice(nome, ano, i) {
  if (nome === 'ndvi') { const k = ND.per.indexOf(ano + '-seca'); const v = k < 0 ? 255 : ND.buf[k * NN + i]; return v === 255 ? NaN : v / 200; }
  if (nome === 'evi') { if (!EVI) return NaN; const k = EVI.anos.indexOf(ano); const v = k < 0 ? 255 : EVI.buf[k * NN + i]; return v === 255 ? NaN : v / EVI.esc; }
  if (!IND) return NaN; const j = ['savi', 'ndmi', 'ndre', 'bsi'].indexOf(nome), k = ANOS.indexOf(ano); if (j < 0 || k < 0) return NaN;
  const v = IND[(j * ANOS.length + k) * NN + i]; return v === 255 ? NaN : v / 127 - 1;
}

// ---------- classes (estágio estimado) por pixel ----------
const CLASSES = {
  1: { n: 'Água ou área úmida', cor: [58, 123, 213] },
  2: { n: 'Construído', cor: [150, 150, 150] },
  3: { n: 'Solo exposto', cor: [200, 135, 58] },
  4: { n: 'Lavoura ou cana (cai e volta)', cor: [244, 211, 94] },
  5: { n: 'Pasto ou capim', cor: [230, 226, 154] },
  6: { n: 'Regeneração inicial', cor: [167, 211, 107] },
  7: { n: 'Regeneração intermediária', cor: [76, 175, 80] },
  8: { n: 'Mata (estágio avançado)', cor: [27, 94, 32] },
};
let CLS = null;   // Uint8Array(NN) do bloco atual
function ndSecoPx(i) { const a = [2024, 2025].map(y => valorIndice('ndvi', y, i)).filter(Number.isFinite); return a.length ? a.reduce((s, v) => s + v, 0) / a.length : NaN; }
function classificarBloco() {
  const out = new Uint8Array(NN), mataS = [];
  for (let i = 0; i < NN; i += 7) if (camada.mata[i]) { const v = ndSecoPx(i); if (Number.isFinite(v)) mataS.push(v); }
  const ref = mataS.length ? mediana(mataS) : .8;
  const kSec = ANOS.slice(0, 9).map(y => ND.per.indexOf(y + '-seca'));
  for (let i = 0; i < NN; i++) {
    if (MUN && DISP && !DISP[i]) continue;
    const wc = camada.wc[i];
    if (wc === 80 || wc === 90) { out[i] = 1; continue; }
    if (wc === 50) { out[i] = 2; continue; }
    const v = ndSecoPx(i); if (!Number.isFinite(v)) continue;
    // lavoura: o verde do seco cai e volta (2+ quedas e 2+ subidas de 30% do verde da mata, como no corte da cana)
    let q = 0, s = 0, ant = NaN;
    for (const k of kSec) { const b = ND.buf[k * NN + i]; if (b === 255) continue; const x = b / 200; if (Number.isFinite(ant)) { const d = x - ant; if (d <= -.3 * ref) q++; else if (d >= .3 * ref) s++; } ant = x; }
    const h = ALT ? ALT[i] : 255, rel = v / ref;
    if (v < .30) out[i] = 3;
    else if (q >= 2 && s >= 2 && !camada.mata[i]) out[i] = 4;
    else if (camada.mata[i] || (rel >= .9 && h !== 255 && h >= 12)) out[i] = 8;
    else if (rel < .65) out[i] = 5;
    else if (rel < .85 || (h !== 255 && h < 5)) out[i] = 6;
    else out[i] = 7;
  }
  return out;
}
function classesNaArea(r) {
  const pxHa = haPixel(), t = {};
  for (const i of r.idx) { const c = CLS[i]; if (!c) continue; t[c] = t[c] || { ha: 0, app: 0 }; t[c].ha += pxHa; if (camada.app[i]) t[c].app += pxHa; }
  return t;
}

// ---------- painel de mapas ----------
const FUNDOS = {
  sat: { n: 'Satélite (Esri)', l: () => L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', { maxZoom: 21, maxNativeZoom: 18, attribution: 'Imagem © Esri, Maxar, Earthstar Geographics' }) },
  satn: { n: 'Satélite com nomes', l: () => L.layerGroup([FUNDOS.sat.l(), L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}', { maxZoom: 21, maxNativeZoom: 19 }), L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Transportation/MapServer/tile/{z}/{y}/{x}', { maxZoom: 21, maxNativeZoom: 19, opacity: .7 })]) },
  osm: { n: 'Ruas (OpenStreetMap)', l: () => L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 21, maxNativeZoom: 19, attribution: '© OpenStreetMap' }) },
  topo: { n: 'Relevo (OpenTopoMap)', l: () => L.tileLayer('https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png', { maxZoom: 21, maxNativeZoom: 17, attribution: '© OpenTopoMap (CC-BY-SA), © OpenStreetMap' }) },
};
let fundoAtual = null;
const GRUPOS = [
  ['veg', 'Vegetação e satélite'],
  ['alertas', 'Desmatamento e alertas'],
  ['agua', 'Água e APP'],
  ['solo', 'Solo (MapBiomas Solo)'],
  ['legal', 'Limites e situação legal'],
  ['fis', 'Meio físico desta área (bases oficiais)'],
];
// camadas do painel: id -> { g: grupo, n: nome, criar: async () => layer, leg: html, precisaBloco, so: 'mun' }
const CAMS = {};
const ligadas = new Set(['app', 'mun']);
const camLayer = {};
function registrar(id, def) { CAMS[id] = def; }
const legBarra = (cores, a, b) => `<div class="leg-barra" style="background:linear-gradient(90deg,${cores.map(c => `rgb(${c.join(',')})`).join(',')})"></div><div class="leg-ext"><span>${a}</span><span>${b}</span></div>`;
const legItens = it => `<div class="leg">${it.map(([c, t]) => `<span><i style="background:${Array.isArray(c) ? `rgb(${c.join(',')})` : c}"></i>${t}</span>`).join('')}</div>`;
let anoNDVI = 2025, indiceMapa = 'savi';
function registrarCamadas() {
  registrar('ndvi', { g: 'veg', n: 'NDVI no período seco', precisaBloco: true, extra: () => `<select id="pm-ano-ndvi" aria-label="Ano">${ANOS.map(a => `<option ${a === anoNDVI ? 'selected' : ''}>${a}</option>`).join('')}</select>`,
    criar: () => overlayGrade(pintar(i => { const v = valorIndice('ndvi', anoNDVI, i); return Number.isFinite(v) ? [...rampa(v / .9, RAMPA_NDVI), 210] : null; }), .85),
    leg: () => legBarra(RAMPA_NDVI, '0 (solo)', '0,9 (mata)') });
  registrar('indice', { g: 'veg', n: 'Outro índice no seco', precisaBloco: true, so: 'mun', extra: () => `<select id="pm-indice" aria-label="Índice">${['evi', 'savi', 'ndmi', 'ndre', 'bsi'].map(k => `<option value="${k}" ${k === indiceMapa ? 'selected' : ''}>${INDICES[k].nome}</option>`).join('')}</select>`,
    criar: async () => { await Promise.all([carregarIndices(), carregarEVI()]); const [lo, hi] = INDICES[indiceMapa].faixa; return overlayGrade(pintar(i => { const v = valorIndice(indiceMapa, anoNDVI, i); return Number.isFinite(v) ? [...rampa((v - lo) / (hi - lo), indiceMapa === 'bsi' ? [...RAMPA_NDVI].reverse() : RAMPA_NDVI), 210] : null; }), .85); },
    leg: () => legBarra(indiceMapa === 'bsi' ? [...RAMPA_NDVI].reverse() : RAMPA_NDVI, INDICES[indiceMapa].faixa[0].toLocaleString('pt-BR'), INDICES[indiceMapa].faixa[1].toLocaleString('pt-BR')) + `<p class="fonte">${INDICES[indiceMapa].longo}. Ano escolhido no NDVI.</p>` });
  registrar('classes', { g: 'veg', n: 'Estágio estimado (classes)', precisaBloco: true,
    criar: async () => { await garantirClasses(); const d = atual && !atual.fora && atual.idx ? new Uint8Array(NN) : null; if (d) atual.idx.forEach(i => d[i] = 1);
      return overlayGrade(pintar(i => CLS[i] && (!d || d[i]) ? [...CLASSES[CLS[i]].cor, 220] : null), .85); },
    leg: () => legItens(Object.values(CLASSES).map(c => [c.cor, c.n])) + '<p class="fonte">Com uma área aberta, mostra só dentro dela. Estimado pelo verde do seco 2024–2025 em relação à mata, pela série desde 2017 e pela altura do dossel. Confirmar em campo.</p>' });
  registrar('mudanca', { g: 'veg', n: 'Mudança do verde 2017→2025', precisaBloco: true,
    criar: () => { const iS = y => ND.per.indexOf(y + '-seca'); const ndv = (k, i) => { const v = ND.buf[k * NN + i]; return v === 255 ? NaN : v / 200; };
      return overlayGrade(pintar(i => { const a0 = media([ndv(iS(2017), i), ndv(iS(2018), i)].filter(Number.isFinite)), a1 = media([ndv(iS(2024), i), ndv(iS(2025), i)].filter(Number.isFinite)), dd = a1 - a0; if (!Number.isFinite(dd) || Math.abs(dd) < .08) return null; const t = Math.min(1, Math.abs(dd) / .35); return dd > 0 ? [20, 150, 60, 80 + 170 * t] : [150, 85, 20, 80 + 170 * t]; }), .9); },
    leg: () => legItens([[[20, 150, 60], 'ganhou verde'], [[150, 85, 20], 'perdeu verde']]) });
  registrar('altura', { g: 'veg', n: 'Altura do dossel 2019', precisaBloco: true, so: 'mun',
    criar: async () => { await carregarAltura(); return overlayGrade(pintar(i => { const h = ALT[i]; return h && h !== 255 ? [...rampa(h / 25, RAMPA_ALT), 200] : null; }), .85); },
    leg: () => legBarra(RAMPA_ALT, '1 m', '25 m ou mais') + '<p class="fonte">GLAD/UMD, Potapov et al. (2021): GEDI + Landsat, 30 m.</p>' });
  registrar('wc', { g: 'veg', n: 'Cobertura 2021 (ESA WorldCover)', precisaBloco: true,
    criar: () => overlayGrade(pintar(i => { const c = WC[camada.wc[i]]; return c ? [...c, 170] : null; }), .7),
    leg: () => legItens([[WC[10], 'árvore'], [WC[20], 'arbusto'], [WC[30], 'pasto/campo'], [WC[40], 'lavoura'], [WC[50], 'construído'], [WC[80], 'água']]) });
  registrar('mata', { g: 'veg', n: 'Mata de referência', precisaBloco: true,
    criar: () => overlayGrade(pintar(i => camada.mata[i] ? [30, 160, 80, 150] : null), .75), leg: () => legItens([[[30, 160, 80], 'árvore que fica verde no seco, manchas ≥ 1 ha']]) });
  registrar('perda', { g: 'alertas', n: 'Mata perdida 2001–2024 (Hansen)', precisaBloco: true,
    criar: () => overlayGrade(pintar(i => { const y = camada.perda[i]; if (!y) return null; const t = (y - 1) / 23; return [255, Math.round(230 - 200 * t), 0, 230]; }), .9),
    leg: () => legBarra([[255, 230, 0], [255, 30, 0]], '2001', '2024') });
  registrar('alerta', { g: 'alertas', n: 'MapBiomas Alerta (alertas validados)', vetor: true, so: 'mun',
    criar: () => wmsCam(WMS_ALERTA, 'mapbiomas-alertas:dashboard-alerts'), leg: () => `<div class="leg"><span><img src="${WMS_ALERTA}?service=WMS&request=GetLegendGraphic&format=image/png&layer=mapbiomas-alertas:dashboard-alerts" alt="" width="14" height="14" style="vertical-align:-2px;margin-right:4px">desmatamento detectado e validado (2019 em diante)</span></div><p class="fonte">MapBiomas Alerta, consultado agora.</p>` });
  registrar('prodes', { g: 'alertas', n: 'PRODES: desmatamento por ano (INPE)', vetor: true, so: 'mun',
    criar: () => wmsCam(WMS_INPE, 'prodes-mata-atlantica-nb:yearly_deforestation'), leg: () => `<img class="leg-img" src="${WMS_INPE}?service=WMS&request=GetLegendGraphic&format=image/png&layer=prodes-mata-atlantica-nb:yearly_deforestation" alt="Legenda PRODES por ano"><p class="fonte">INPE, PRODES Mata Atlântica (TerraBrasilis), consultado agora.</p>` });
  registrar('prodes0', { g: 'alertas', n: 'PRODES: desmatado até 2000', vetor: true, so: 'mun',
    criar: () => wmsCam(WMS_INPE, 'prodes-mata-atlantica-nb:accumulated_deforestation_2000', .6), leg: () => '<p class="fonte">INPE, PRODES Mata Atlântica: vegetação nativa já suprimida até 2000.</p>' });
  registrar('deter', { g: 'alertas', n: 'DETER (alertas diários do INPE)', so: 'mun', indisponivel: 'O DETER cobre só a Amazônia e o Cerrado; Murici fica na Mata Atlântica.' });
  registrar('app', { g: 'agua', n: 'APP modelada e córregos', precisaBloco: true,
    criar: () => overlayGrade(pintar(i => camada.rios[i] ? [120, 200, 255, 255] : camada.app[i] ? [31, 111, 208, 150] : null), .9),
    leg: () => legItens([[[120, 200, 255], 'córrego modelado'], [[31, 111, 208], '30 m do córrego, 50 m da nascente, declive > 45°']]) });
  registrar('hidro', { g: 'agua', n: 'Hidrografia oficial (IBGE)', vetor: true, so: 'mun',
    criar: () => wfsVista('https://geoservicos.ibge.gov.br/geoserver/ows', 'CCAR:BC100_AL_2022_Trecho_Drenagem_L', { color: '#4fc3ff', weight: 2 }, 1500, null), leg: () => legItens([['#4fc3ff', 'trecho de drenagem 1:100 mil']]) });
  registrar('mun', { g: 'legal', n: 'Município (IBGE)', vetor: true, so: 'mun',
    criar: async () => L.geoJSON(await (await fetch(DMUN + 'municipio.geojson')).json(), { interactive: false, pmIgnore: true, style: { color: '#ffffff', weight: 2.5, fill: false } }), leg: () => legItens([['#ffffff', 'Murici (AL), município-base']]) });
  registrar('uc', { g: 'legal', n: 'Unidades de conservação', vetor: true, so: 'mun',
    criar: () => wfsVista('https://geoservicos.ibge.gov.br/geoserver/ows', 'CCAR:BC250_2019_Unidade_Protegida_A', { color: '#ffffff', weight: 2, dashArray: '2 5', fillOpacity: .05 }, 200, 'nome'), leg: () => legItens([['#ffffff', 'UC (IBGE BC250)']]) });
  registrar('car', { g: 'legal', n: 'Imóveis do CAR (SICAR)', vetor: true, so: 'mun',
    criar: () => wfsVista('https://geoserver.car.gov.br/geoserver/sicar/wfs', 'sicar:sicar_imoveis_al', { color: '#ff9f1c', weight: 1.2, fillOpacity: .04 }, 3000, null),
    leg: () => legItens([['#ff9f1c', 'imóvel declarado (contorno)']]) + '<p class="fonte">Camada pública do SICAR, consultada agora. APP e Reserva Legal declaradas não estão abertas nesse serviço.</p>' });
  registrar('cnfp', { g: 'legal', n: 'Florestas públicas (Serviço Florestal)', vetor: true, so: 'mun',
    criar: async () => L.geoJSON(await (await fetch(DMUN + 'florestas_publicas.geojson')).json(), { pmIgnore: true, style: { color: '#7bd389', weight: 1.5, fillOpacity: .12 }, onEachFeature: (f, l) => l.bindTooltip(esc([f.properties.nome, f.properties.tipo].filter(Boolean).join(' · ')), { sticky: true }) }),
    leg: () => legItens([['#7bd389', 'Cadastro Nacional de Florestas Públicas 2025']]) });
  if (typeof registrarMB === 'function') registrarMB();
  if (typeof registrarSolo === 'function') registrarSolo();
  registrar('appcar', { g: 'legal', n: 'APP e Reserva Legal declaradas (CAR)', indisponivel: 'Não são públicas no serviço do SICAR; entram com o download do CAR do município.' });
}
const WMS_ALERTA = 'https://geoserver.alerta.mapbiomas.org/geoserver/ows', WMS_INPE = 'https://terrabrasilis.dpi.inpe.br/geoserver/ows';
const wmsCam = (url, camada, op = .9) => L.tileLayer.wms(url, { layers: camada, format: 'image/png', transparent: true, version: '1.1.1', opacity: op, maxZoom: 21, pmIgnore: true, attribution: url === WMS_INPE ? 'INPE/PRODES' : 'MapBiomas Alerta' });
// WFS do retângulo visível (ou do município) — desenho só de contorno; CAR nunca na janela do caso real
async function wfsVista(url, tipo, estilo, max, rotuloCampo) {
  const b = MUN && !BXY ? IDX.b4326 : M.b4326;
  const q = new URLSearchParams({ service: 'WFS', version: '1.0.0', request: 'GetFeature', typeName: tipo, outputFormat: 'application/json', srsName: 'EPSG:4326', bbox: b.map(v => v.toFixed(5)).join(',') + ',EPSG:4326', maxFeatures: String(max) });
  const r = await fetch(url + '?' + q); if (!r.ok) throw new Error('o serviço respondeu ' + r.status);
  const g = await r.json();
  return L.geoJSON(g, { pmIgnore: true, interactive: !!rotuloCampo, style: estilo, onEachFeature: rotuloCampo ? (f, l) => { const t = f.properties[rotuloCampo] || f.properties.nome || f.properties.nm_uc; if (t) l.bindTooltip(esc(t), { sticky: true }); } : undefined });
}
const extrasArea = [];   // camadas das bases oficiais desta área (vêm de app.js via ctl.addOverlay)
const painelMapas = {
  addOverlay(layer, nome) { extrasArea.push([layer, nome]); desenharPainel(); },
  removeLayer(layer) { const k = extrasArea.findIndex(([l]) => l === layer); if (k >= 0) extrasArea.splice(k, 1); desenharPainel(); },
};
function desenharPainel() {
  const el = $('pm-corpo'); if (!el) return;
  const fundo = `<h3>Mapa de fundo</h3><div class="pm-fundos">${Object.entries(FUNDOS).map(([k, f]) => `<label><input type="radio" name="pm-fundo" value="${k}" ${k === fundoAtual ? 'checked' : ''}> ${f.n}</label>`).join('')}</div>`;
  const grupos = GRUPOS.map(([g, t]) => {
    if (g === 'fis') return extrasArea.length ? `<h3>${t}</h3>` + extrasArea.map(([l, n], k) => `<label class="pm-it"><input type="checkbox" data-extra="${k}" ${mapa.hasLayer(l) ? 'checked' : ''}> ${esc(n)}</label>`).join('') : `<h3>${t}</h3><p class="fonte">Solos, geologia, relevo e vegetação original aparecem aqui depois que você abre uma área.</p>`;
    const its = Object.entries(CAMS).filter(([, c]) => c.g === g && !(c.so === 'mun' && !MUN)).map(([id, c]) => {
      if (c.indisponivel) return `<div class="pm-it off"><input type="checkbox" disabled aria-label="${esc(c.n)}, indisponível"> ${c.n}<small>${c.indisponivel}</small></div>`;
      const on = ligadas.has(id);
      return `<div class="pm-it"><label><input type="checkbox" data-cam="${id}" ${on ? 'checked' : ''}> ${c.n}</label>${on && c.extra ? c.extra() : ''}${on && c.leg ? `<div class="pm-leg">${c.leg()}</div>` : ''}${c.erro ? `<small class="erro">${esc(c.erro)}</small>` : ''}</div>`;
    }).join('');
    return `<h3>${t}</h3>${its}`;
  }).join('');
  el.innerHTML = fundo + grupos;
  el.querySelectorAll('input[name=pm-fundo]').forEach(i => i.onchange = () => trocarFundo(i.value));
  el.querySelectorAll('input[data-cam]').forEach(i => i.onchange = () => alternar(i.dataset.cam, i.checked));
  el.querySelectorAll('input[data-extra]').forEach(i => i.onchange = () => { const l = extrasArea[+i.dataset.extra][0]; i.checked ? l.addTo(mapa) : mapa.removeLayer(l); });
  const sm = $('pm-ano-mb'); if (sm) sm.onchange = () => { anoMB = +sm.value; refazer('mapbiomas'); };
  const sa = $('pm-ano-ndvi'); if (sa) sa.onchange = () => { anoNDVI = +sa.value; refazer('ndvi'); if (ligadas.has('indice')) refazer('indice'); };
  const si = $('pm-indice'); if (si) si.onchange = () => { indiceMapa = si.value; refazer('indice'); };
}
function trocarFundo(k) { if (fundoAtual && FUNDOS[fundoAtual].obj) mapa.removeLayer(FUNDOS[fundoAtual].obj); fundoAtual = k; FUNDOS[k].obj = FUNDOS[k].obj || FUNDOS[k].l(); FUNDOS[k].obj.addTo(mapa); FUNDOS[k].obj.bringToBack && FUNDOS[k].obj.bringToBack(); }
async function alternar(id, on) {
  const c = CAMS[id];
  if (!on) { ligadas.delete(id); if (camLayer[id]) mapa.removeLayer(camLayer[id]); desenharPainel(); return; }
  ligadas.add(id); c.erro = null;
  if (c.precisaBloco && MUN && !BXY) { const cen = mapa.getCenter(), bl = escolherBloco([[[[cen.lng, cen.lat]]]]); try { await carregarBloco(...bl); painel(atual ? 'p-res' : 'p-inicio'); } catch (e) { c.erro = 'Aproxime o mapa de Murici para ver esta camada.'; ligadas.delete(id); desenharPainel(); return; } return; }
  await refazer(id);
}
async function refazer(id) {
  const c = CAMS[id]; if (camLayer[id]) { mapa.removeLayer(camLayer[id]); delete camLayer[id]; }
  if (!ligadas.has(id)) return;
  if (c.precisaBloco && !M.b3857) { desenharPainel(); return; }
  try { camLayer[id] = await c.criar(); if (ligadas.has(id)) { camLayer[id].addTo(mapa); if (!c.vetor && atual && gArea) gArea.eachLayer(l => l.bringToFront && l.bringToFront()); } }
  catch (e) { c.erro = id === 'car' ? 'O SICAR não respondeu agora (o serviço às vezes recusa); tente de novo em instantes.' : 'Não carregou agora; tente de novo em instantes.'; ligadas.delete(id); }
  desenharPainel();
}
// chamado por app.js quando um bloco novo de dados entra (ou a janela fixa carrega)
async function aoCarregarBloco() {
  IND = null; ALT = null; CLS = null;
  for (const id of Object.keys(CAMS)) if (CAMS[id].precisaBloco || (CAMS[id].vetor && id !== 'mun' && id !== 'cnfp' && ligadas.has(id))) await refazer(id);
  desenharPainel();
}
async function garantirClasses() { if (CLS) return CLS; if (temExtras()) await carregarAltura(); CLS = classificarBloco(); return CLS; }

// ---------- desenho (Leaflet-Geoman) ----------
let modoBuffer = null;
function iniciarDesenho() {
  if (!mapa.pm) return;
  mapa.pm.setLang('pt_br');
  mapa.pm.addControls({ position: 'topright', drawCircle: false, drawCircleMarker: false, drawText: false, cutPolygon: false, rotateMode: false, drawMarker: true, drawPolyline: true, drawRectangle: true, drawPolygon: true, editMode: true, dragMode: true, removalMode: true });
  document.querySelectorAll('.leaflet-pm-toolbar .button-container').forEach(d => { const a = d.querySelector('.leaflet-buttons-control-button'); if (a && d.title) a.setAttribute('aria-label', d.title); });   // o nome da ferramenta para leitor de tela
  mapa.pm.setGlobalOptions({ pathOptions: { color: '#E6FF3B', weight: 3, fillOpacity: .15 }, snappable: false, allowSelfIntersection: false });
  mapa.on('pm:create', e => {
    const l = e.layer, sh = e.shape; mapa.removeLayer(l);
    if (sh === 'Polygon' || sh === 'Rectangle') { const ll = l.getLatLngs(); abrirArea([ll.map(a => a.map(p => [p.lng, p.lat]).concat([[a[0].lng, a[0].lat]]))], 'Área desenhada', ''); }
    else if (sh === 'Line') pedirFaixa('linha', l.getLatLngs());
    else if (sh === 'Marker') pedirFaixa('ponto', [l.getLatLng()]);
  });
}
// faixa ao longo de uma linha (ex.: APP de 30 m de cada lado) ou raio em volta de um ponto (ex.: 50 m da nascente)
function pedirFaixa(tipo, pts) {
  modoBuffer = { tipo, pts };
  $('fx-t').textContent = tipo === 'linha' ? 'Faixa ao longo da linha' : 'Círculo em volta do ponto';
  $('fx-l').textContent = tipo === 'linha' ? 'Largura de cada lado (m)' : 'Raio (m)';
  $('fx-v').value = tipo === 'linha' ? 30 : 50;
  $('fx-p').textContent = tipo === 'linha' ? 'Ex.: 30 m para APP de rio com menos de 10 m de largura (Lei 12.651/2012, art. 4º).' : 'Ex.: 50 m para APP de nascente (Lei 12.651/2012, art. 4º).';
  $('dlg-faixa').showModal();
}
function faixaPoligono(tipo, pts, m) {
  const P = pts.map(p => L.CRS.EPSG3857.project(p)), K = Math.cos(rad(pts.reduce((s, p) => s + p.lat, 0) / pts.length)), d = m / K;
  const volta = a => { const l = a.map(([x, y]) => L.CRS.EPSG3857.unproject(L.point(x, y))).map(p => [p.lng, p.lat]); l.push(l[0]); return l; };
  if (tipo === 'ponto') return [[volta(Array.from({ length: 64 }, (_, k) => { const a = k / 64 * 2 * Math.PI; return [P[0].x + d * Math.cos(a), P[0].y + d * Math.sin(a)]; }))]];
  return [contornoFaixa(P, d).map(volta)];
}
// contorno de tudo que está a até d da linha: calcula a distância numa grade e traça a curva onde ela vale d.
// Assim a faixa sai certa também em curva fechada, em vai e volta e nas pontas. Devolve [contorno, buraco, buraco...]
function contornoFaixa(P, d) {
  const X = P.map(p => p.x), Y = P.map(p => p.y), larg = Math.max(...X) - Math.min(...X) + 2 * d, alt = Math.max(...Y) - Math.min(...Y) + 2 * d;
  const h = Math.max(d / 6, Math.sqrt(larg * alt / 1.5e6)), x0 = Math.min(...X) - d - 2 * h, y0 = Math.min(...Y) - d - 2 * h, w = Math.ceil(larg / h) + 5, a = Math.ceil(alt / h) + 5, Q = new Float32Array(w * a).fill(d + 2 * h);
  for (let k = 0; k < P.length - 1; k++) {
    const A = P[k], B = P[k + 1], dx = B.x - A.x, dy = B.y - A.y, l2 = dx * dx + dy * dy || 1e-9, r = d + 2 * h;
    const c0 = Math.max(0, Math.floor((Math.min(A.x, B.x) - r - x0) / h)), c1 = Math.min(w - 1, Math.ceil((Math.max(A.x, B.x) + r - x0) / h)), l0 = Math.max(0, Math.floor((Math.min(A.y, B.y) - r - y0) / h)), l1 = Math.min(a - 1, Math.ceil((Math.max(A.y, B.y) + r - y0) / h));
    for (let l = l0; l <= l1; l++) for (let c = c0; c <= c1; c++) { const px = x0 + c * h - A.x, py = y0 + l * h - A.y, t = Math.max(0, Math.min(1, (px * dx + py * dy) / l2)), q = Math.hypot(px - t * dx, py - t * dy); if (q < Q[l * w + c]) Q[l * w + c] = q; }
  }
  // quadrado a quadrado: por onde a curva entra e por onde sai (dentro sempre à esquerda)
  const seg = new Map(), pt = new Map(), den = (c, l) => Q[l * w + c] < d;
  const corte = (c, l, c2, l2) => { const i = Math.min(l * w + c, l2 * w + c2), k = i * 2 + (l === l2 ? 0 : 1); if (!pt.has(k)) { const a1 = Q[l * w + c], b1 = Q[l2 * w + c2], t = (d - a1) / (b1 - a1); pt.set(k, [x0 + (c + t * (c2 - c)) * h, y0 + (l + t * (l2 - l)) * h]); } return k; };
  for (let l = 0; l < a - 1; l++) for (let c = 0; c < w - 1; c++) {
    const V = [[c, l], [c + 1, l], [c + 1, l + 1], [c, l + 1]], b = V.map(v => den(...v)), n = b[0] + b[1] + b[2] + b[3]; if (!n || n === 4) continue;
    const sai = [], entra = []; for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; if (b[i] && !b[j]) sai.push([i, corte(...V[i], ...V[j])]); else if (!b[i] && b[j]) entra.push([i, corte(...V[i], ...V[j])]); }
    const junto = sai.length === 2 && V.reduce((s, [p, q]) => s + Q[q * w + p], 0) / 4 < d;   // sela: os dois lados se encostam?
    for (const [i, k] of sai) { const e = entra.length === 1 ? entra[0] : entra.find(([z]) => z === (junto ? (i + 1) % 4 : (i + 3) % 4)); seg.set(k, e[1]); }
  }
  const aneis = []; while (seg.size) { const ini = seg.keys().next().value, o = []; let k = ini; do { o.push(pt.get(k)); const n = seg.get(k); seg.delete(k); k = n; } while (k !== ini && seg.has(k)); if (o.length > 3) aneis.push(o); }
  const areaA = r => r.reduce((s, p, i) => { const q = r[(i + 1) % r.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0) / 2;
  return aneis.sort((p, q) => Math.abs(areaA(q)) - Math.abs(areaA(p))).filter((r, i) => !i || Math.abs(areaA(r)) > h * h).map(r => enxugar(r, h * .03));
}
function enxugar(r, tol) {   // tira cantos que não mudam a forma (Douglas-Peucker), num anel aberto
  let far = 0, fd = -1; r.forEach((p, i) => { const q = Math.hypot(p[0] - r[0][0], p[1] - r[0][1]); if (q > fd) { fd = q; far = i; } });
  const dp = L_ => { const fica = new Uint8Array(L_.length); fica[0] = fica[L_.length - 1] = 1; const pilha = [[0, L_.length - 1]];
    while (pilha.length) { const [a, b] = pilha.pop(), [ax, ay] = L_[a], dx = L_[b][0] - ax, dy = L_[b][1] - ay, l = Math.hypot(dx, dy) || 1e-9; let m = tol, k = -1; for (let i = a + 1; i < b; i++) { const q = Math.abs((L_[i][0] - ax) * dy - (L_[i][1] - ay) * dx) / l; if (q > m) { m = q; k = i; } } if (k > 0) { fica[k] = 1; pilha.push([a, k], [k, b]); } }
    return L_.filter((_, i) => fica[i]); };
  return [...dp(r.slice(0, far + 1)).slice(0, -1), ...dp([...r.slice(far), r[0]]).slice(0, -1)];
}
// área aberta fica editável: ao terminar de mexer, recalcula
function tornarEditavel(lay) {
  lay.options.pmIgnore = false; if (L.PM && L.PM.reInitLayer) L.PM.reInitLayer(lay);
  lay.on('pm:edit pm:dragend', () => { const ll = lay.getLatLngs(); const polis = (Array.isArray(ll[0][0]) ? ll : [ll]).map(p => p.map(a => a.map(q => [q.lng, q.lat]).concat([[a[0].lng, a[0].lat]]))); abrirArea(polis, atual ? atual.nome : 'Área desenhada', atual ? atual.desc : '', {}, true); });
  lay.on('pm:remove', () => { guardarAgora(); atual = null; gArea.clearLayers(); limparProjeto(); maLista(''); painel('p-inicio'); });
}

// ---------- KMZ (zip) ----------
async function lerKMZ(buf) {
  const v = new DataView(buf), u8 = new Uint8Array(buf);
  for (let p = 0; p < u8.length - 30;) {
    if (v.getUint32(p, true) !== 0x04034b50) break;
    const met = v.getUint16(p + 8, true), tam = v.getUint32(p + 18, true), nl = v.getUint16(p + 26, true), xl = v.getUint16(p + 28, true);
    const nome = new TextDecoder().decode(u8.subarray(p + 30, p + 30 + nl)), ini = p + 30 + nl + xl, dados = u8.subarray(ini, ini + tam);
    if (/\.kml$/i.test(nome)) return met === 0 ? new TextDecoder().decode(dados) : await new Response(new Blob([dados]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).text();
    p = ini + tam;
  }
  throw new Error('não achei o .kml dentro do .kmz');
}

// ---------- estágio, índices e correlação ----------
const ESTAGIOS = {
  solo: { n: 'Solo exposto ou degradado', ind: ['bsi', 'savi', 'ndvi'], por: 'Com pouca planta, o NDVI fica baixo e oscila com a umidade do solo. O BSI mede o solo à mostra e o SAVI corrige o efeito do solo de fundo.' },
  pasto: { n: 'Pasto ou capim', ind: ['savi', 'ndmi', 'ndvi'], por: 'Capim seca na estiagem e lenhosa não: o NDMI (água na folha) separa os dois; o SAVI corrige o solo entre as touceiras.' },
  inicial: { n: 'Regeneração inicial', ind: ['savi', 'ndre', 'ndvi'], por: 'Cobertura ainda rala: o SAVI corrige o solo e o NDRE (borda do vermelho) começa a responder à clorofila das copas.' },
  intermediaria: { n: 'Regeneração intermediária', ind: ['evi', 'ndre', 'ndmi'], por: 'O NDVI começa a saturar. EVI e NDRE continuam diferenciando o dossel, e o NDMI acompanha a água das copas no seco.' },
  avancada: { n: 'Mata em estágio avançado', ind: ['evi', 'ndre', 'ndmi'], por: 'Em mata fechada o NDVI satura perto do máximo. EVI, NDRE e NDMI, com a altura do dossel, mostram melhor a estrutura.' },
};
const CLASSE_PARA_ESTAGIO = { 3: 'solo', 4: 'pasto', 5: 'pasto', 6: 'inicial', 7: 'intermediaria', 8: 'avancada' };
async function aoAbrirArea(r, editado) {
  await garantirClasses();
  if (atual !== r) return;
  r.classes = classesNaArea(r);
  mostrarClasses(r);
  ligadas.add('classes'); await refazer('classes');
  prepararProjeto(r); maProjeto(r);
  if (!$('t-campo').hidden) abrirCampo(r);
  // exemplos prontos e o caso real abrem direto no resultado; quem quiser troca o estágio em "mudar"
  const pronto = !editado && EX && EX.features.some(f => f.properties.nome === r.nome);
  if (!editado && !pronto && !r.estagio) { $('dlg-estagio').dataset.auto = estagioEstimado(r); $('est-auto').textContent = ESTAGIOS[estagioEstimado(r)].n.toLowerCase(); $('dlg-estagio').showModal(); }
  else escolherEstagio(r.estagio || estagioEstimado(r), r.estagioFonte || 'satélite');
}
function estagioEstimado(r) {
  let best = null, ha = 0;
  for (const [c, v] of Object.entries(r.classes)) if (CLASSE_PARA_ESTAGIO[c] && v.ha > ha) { ha = v.ha; best = CLASSE_PARA_ESTAGIO[c]; }
  return best || 'pasto';
}
function mostrarClasses(r) {
  const t = Object.entries(r.classes).sort((a, b) => b[1].ha - a[1].ha), tot = t.reduce((s, [, v]) => s + v.ha, 0), totApp = t.reduce((s, [, v]) => s + v.app, 0);
  $('classes').innerHTML = `<h2>O que tem dentro da área (estimado por satélite)</h2>
    <div class="fx">${t.map(([c, v]) => `<i style="width:${v.ha / tot * 100}%;background:rgb(${CLASSES[c].cor.join(',')})"></i>`).join('')}</div>
    <table><tr><th>Classe</th><th class="c">Hectares</th><th class="c">%</th><th class="c">Em APP</th></tr>
    ${t.map(([c, v]) => `<tr><td><i class="sw" style="background:rgb(${CLASSES[c].cor.join(',')})"></i>${CLASSES[c].n}</td><td class="c">${fmtHa(v.ha)}</td><td class="c">${pct(v.ha / tot)}</td><td class="c">${v.app ? fmtHa(v.app) : '–'}</td></tr>`).join('')}
    <tr><td><b>Total</b></td><td class="c"><b>${fmtHa(tot)}</b></td><td></td><td class="c"><b>${totApp ? fmtHa(totApp) : '–'}</b></td></tr></table>
    <p class="fonte">Classes estimadas pelo verde do período seco (2024–2025) em relação à mata vizinha, pela série desde 2017 (lavoura cai e volta) e pela altura do dossel (GLAD 2019). APP = APP modelada. Estágios sucessionais legais se confirmam em campo pelos parâmetros da resolução CONAMA do estado.</p>`;
}
function escolherEstagio(est, fonte) {
  const r = atual; if (!r) return;
  r.estagio = est; r.estagioFonte = fonte;
  const E = ESTAGIOS[est];
  $('indices').innerHTML = `<h2>Índices indicados: ${E.n.toLowerCase()}</h2>
    <p class="sub">${fonte === 'satélite' ? 'Estágio estimado pelo satélite.' : 'Estágio informado por você.'} <a href="#" id="est-mudar">mudar</a></p>
    <p class="nota">${esc(E.por)}</p><div id="g-ind"></div><div id="corr"></div>`;
  $('est-mudar').onclick = e => { e.preventDefault(); $('dlg-estagio').showModal(); };
  graficosIndices(r, E.ind);
}
async function graficosIndices(r, lista) {
  if (!temExtras()) { $('g-ind').innerHTML = '<p class="fonte">Os índices extras e a altura do dossel foram processados só para o município-base (Murici).</p>'; return; }
  $('g-ind').innerHTML = '<p class="fonte">Calculando os índices…</p>';
  await Promise.all([carregarIndices(), carregarEVI(), carregarAltura()]); if (atual !== r) return;
  const med = (nome, ano, ids) => { const a = []; for (const i of ids) { const v = valorIndice(nome, ano, i); if (Number.isFinite(v)) a.push(v); } return a.length >= 3 ? mediana(a) : NaN; };
  $('g-ind').innerHTML = lista.map(k => `<div class="mini"><b>${INDICES[k].longo}</b><div class="graf p" id="gi-${k}"></div></div>`).join('') + '<div class="leg"><span><i style="background:#c3d900"></i>área</span><span><i style="background:#56706F"></i>mata vizinha</span></div>';
  for (const k of lista) {
    const A = ANOS.map(y => med(k, y, r.idx)), B = ANOS.map(y => med(k, y, r.ref));
    graficoAnos($('gi-' + k), [{ v: B, cor: '#56706F' }, { v: A, cor: '#c3d900', pts: true }], k);
  }
  r.indices = Object.fromEntries(lista.map(k => [k, Object.fromEntries(ANOS.map(y => [y, +med(k, y, r.idx).toFixed(3)]))]));
  correlacao(r);
}
function graficoAnos(el, linhas, k) {
  const W = el.clientWidth || 380, H = 120, m = { l: 40, r: 8, t: 8, b: 20 }, todos = linhas.flatMap(l => l.v).filter(Number.isFinite);
  if (!todos.length) { el.innerHTML = '<p class="fonte">sem dado</p>'; return; }
  let lo = Math.min(...todos), hi = Math.max(...todos); const pad = (hi - lo) * .15 || .05; lo -= pad; hi += pad;
  const X = i => m.l + i * (W - m.l - m.r) / (ANOS.length - 1), Y = v => m.t + (hi - v) / (hi - lo) * (H - m.t - m.b);
  const tk = [lo + pad, (lo + hi) / 2, hi - pad].map(v => `<line x1="${m.l}" x2="${W - m.r}" y1="${Y(v)}" y2="${Y(v)}" stroke="#D5E0DF"/><text x="${m.l - 5}" y="${Y(v) + 4}" text-anchor="end" font-size="11" fill="#56706F">${v.toFixed(2).replace('.', ',')}</text>`).join('');
  const anos = ANOS.map((a, i) => a % 2 ? '' : `<text x="${X(i)}" y="${H - 4}" text-anchor="middle" font-size="11" fill="#56706F">${a}</text>`).join('');
  const ps = linhas.map(l => { let d = '', pen = false; l.v.forEach((v, i) => { if (!Number.isFinite(v)) return; d += (pen ? 'L' : 'M') + X(i).toFixed(1) + ',' + Y(v).toFixed(1); pen = true; }); return `<path d="${d}" fill="none" stroke="${l.cor}" stroke-width="2.2"/>` + (l.pts ? l.v.map((v, i) => Number.isFinite(v) ? `<circle cx="${X(i)}" cy="${Y(v)}" r="3" fill="${l.cor}" stroke="#4d5600"/>` : '').join('') : ''); }).join('');
  el.innerHTML = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${INDICES[k].nome} por ano">${tk}${anos}${ps}</svg>`;
}
// correlação de Pearson entre a altura do dossel (2019) e cada índice do seco de 2019, nos pixels com vegetação do bloco
function correlacao(r) {
  const ids = []; for (let i = 0; i < NN; i += 3) { const h = ALT[i], w = camada.wc[i]; if (h !== 255 && (w === 10 || w === 20 || w === 30)) ids.push(i); }
  const lin = Object.keys(INDICES).map(k => {
    let n = 0, sx = 0, sy = 0, sxx = 0, syy = 0, sxy = 0;
    for (const i of ids) { const x = ALT[i], y = valorIndice(k, 2019, i); if (!Number.isFinite(y)) continue; n++; sx += x; sy += y; sxx += x * x; syy += y * y; sxy += x * y; }
    const rr = (n * sxy - sx * sy) / Math.sqrt((n * sxx - sx * sx) * (n * syy - sy * sy));
    return [k, rr, n];
  }).filter(([, rr]) => Number.isFinite(rr)).sort((a, b) => Math.abs(b[1]) - Math.abs(a[1]));
  r.correlacao = Object.fromEntries(lin.map(([k, rr]) => [k, +rr.toFixed(2)]));
  const hA = mediana(r.idx.map(i => ALT[i]).filter(v => v !== 255));
  $('corr').innerHTML = `<h2>Qual índice acompanha a altura do dossel aqui</h2>
    <p class="sub">Altura mediana do dossel na área em 2019: <b>${Number.isFinite(hA) ? Math.round(hA) + ' m' : '–'}</b>. Correlação entre a altura (GLAD 2019) e cada índice do seco de 2019, em ${lin[0] ? lin[0][2].toLocaleString('pt-BR') : 0} pixels com vegetação em volta da área:</p>
    <table><tr><th>Índice</th><th class="c">r</th><th></th></tr>${lin.map(([k, rr], j) => `<tr><td>${INDICES[k].longo}</td><td class="c">${rr.toFixed(2).replace('.', ',')}</td><td><div class="corbar"><i style="width:${Math.abs(rr) * 100}%;background:${rr >= 0 ? 'var(--ok)' : 'var(--bad)'}"></i></div>${j === 0 ? ' <b>melhor</b>' : ''}</td></tr>`).join('')}</table>
    <p class="fonte">r perto de 1 (ou −1, no caso do BSI): o índice sobe (ou desce) junto com a altura. Serve para escolher o índice que melhor representa a estrutura da vegetação nesta paisagem.</p>`;
}

// ---------- projeto de restauração ----------
const METODOS = {
  conservar: { n: 'Conservar e proteger', cor: [27, 94, 32], mudas: 0 },
  conducao: { n: 'Condução da regeneração', cor: [76, 175, 80], mudas: 0 },
  enriquecimento: { n: 'Condução + enriquecimento (6 × 6 m)', cor: [139, 195, 74], mudas: 278, grade: [6, 6] },
  adensamento: { n: 'Adensamento (3 × 6 m)', cor: [205, 220, 57], mudas: 556, grade: [3, 6] },
  nucleacao: { n: 'Nucleação (núcleos de 5 mudas a cada 20 m)', cor: [255, 193, 7], mudas: 125, nucleo: 20 },
  plantio32: { n: 'Plantio total 3 × 2 m', cor: [255, 112, 67], mudas: 1667, linhas: [3, 2] },
  plantio33: { n: 'Plantio total 3 × 3 m', cor: [255, 138, 101], mudas: 1111, linhas: [3, 3] },
  plantio22: { n: 'Plantio total 2 × 2 m', cor: [244, 81, 30], mudas: 2500, linhas: [2, 2] },
  plantio315: { n: 'Plantio total 3 × 1,5 m', cor: [251, 140, 0], mudas: 2222, linhas: [3, 1.5] },
  plantio2525: { n: 'Plantio total 2,5 × 2,5 m', cor: [255, 167, 38], mudas: 1600, linhas: [2.5, 2.5] },
  plantio42: { n: 'Plantio total 4 × 2 m', cor: [255, 183, 77], mudas: 1250, linhas: [4, 2] },
  plantiox: { n: 'Plantio total, espaçamento personalizado', cor: [230, 74, 25], mudas: 1667, linhas: [3, 2], personal: true },
  semeadura: { n: 'Semeadura direta (muvuca) em linhas', cor: [186, 104, 200], mudas: 0, linhas: [1.5, 0] },
  saf: { n: 'Sistema agroflorestal (SAF)', cor: [121, 85, 72], mudas: 1667, linhas: [3, 2] },
  nada: { n: 'Não intervir', cor: [158, 158, 158], mudas: 0 },
};
// grupos de mudas: pioneiras (preenchimento: pioneiras e secundárias iniciais, crescem rápido e sombreiam) e
// clímax (diversidade: secundárias tardias e clímax). Fração de pioneiras por método; o resto é clímax.
// Plantio total e SAF: linhas alternadas meio a meio (referencial do Pacto pela Restauração da Mata Atlântica, Rodrigues, Brancalion e Isernhagen, org., 2009).
// Adensamento só com pioneiras, enriquecimento só com clímax e núcleo de 5 mudas (4 pioneiras em volta de 1 clímax): proporções usuais, sem fonte conferida (⚠).
const GRUPO_P = { saf: .5, adensamento: 1, enriquecimento: 0, nucleacao: .8 }, GRUPO_CONF = {};
for (const k of Object.keys(METODOS)) if (/^plantio/.test(k)) { GRUPO_P[k] = .5; GRUPO_CONF[k] = true; }
// espaçamento personalizado (entre linhas × entre plantas, em metros)
function espacoPersonal(a, b) { const m = METODOS.plantiox; a = Math.min(10, Math.max(1, +a || 3)); b = Math.min(10, Math.max(.5, +b || 2)); m.linhas = [a, b]; m.mudas = Math.round(1e4 / (a * b)); m.n = `Plantio total ${String(a).replace('.', ',')} × ${String(b).replace('.', ',')} m (personalizado)`; }
const COR_P = '#fbc02d', COR_C = '#1b5e20';
function mudasGrupo(k, ha) { const m = METODOS[k], n = Math.round(ha * (m.mudas || 0)), p = Math.round(n * (GRUPO_P[k] || 0)); return { n, p, c: n - p }; }
const fmtN = v => Math.round(v).toLocaleString('pt-BR');
function celMudas(g, k) { return g.n ? `<br><small>≈ <b>${fmtN(g.n)}</b> mudas<br>${fmtN(g.p)} pion. · ${fmtN(g.c)} clím.${GRUPO_CONF[k] ? '' : ' ⚠'}</small>` : '<br><small>sem mudas</small>'; }
const gProj = L.layerGroup();
// pontos das mudas crescem com o zoom (no zoom máximo dá para ver muda por muda)
const MUDAS_MK = [], fatorMuda = () => { const z = mapa.getZoom(); return z >= 21 ? 2.4 : z >= 20 ? 1.6 : 1; };
let mudasZoomOk = false;
let projRender = null;
function prepararProjeto(r) {
  limparProjeto();
  $('t-proj-corpo').innerHTML = `<p class="sub">Responda e a ferramenta sugere o método para cada parte da área. Você pode trocar. Depois, desenhe o projeto no mapa.</p>
    <div class="campo q">
      <label for="q-obj">Objetivo</label><select id="q-obj"><option value="app">Recompor APP</option><option value="rl">Recompor Reserva Legal</option><option value="prad">Recuperar área degradada (PRAD)</option><option value="saf">Recuperar com renda (SAF)</option></select>
      <label for="q-gado">Gado ou animais entram na área?</label><select id="q-gado"><option value="s">sim</option><option value="n">não</option></select>
      <label for="q-fogo">Já pegou fogo ou tem risco (cana, pasto vizinho)?</label><select id="q-fogo"><option value="s">sim</option><option value="n">não</option></select>
      <label for="q-capim">Tem capim agressivo (braquiária, colonião)?</label><select id="q-capim"><option value="s">sim</option><option value="n">não</option></select>
      <label for="q-maq">Dá para entrar com trator?</label><select id="q-maq"><option value="n">não</option><option value="s">sim</option></select>
      <label for="q-rec">Recurso para mudas e manutenção</label><select id="q-rec"><option value="m">médio</option><option value="p">pouco</option><option value="b">bom</option></select>
    </div>
    <div id="proj-zonas"></div>
    <div class="botoes"><button class="forte" id="b-proj">Desenhar o projeto no mapa</button><button id="b-sim" disabled title="Desenhe o projeto primeiro">Simular plantas</button><button id="b-proj-limpar">Limpar desenho</button><button id="b-kmz-proj" disabled title="Desenhe o projeto primeiro">Baixar KMZ do projeto</button></div>
    <div id="proj-res"></div><div id="sim-res"></div>
    <h2>Viveiros perto do projeto</h2>
    <label class="chk"><input type="checkbox" id="vivp-nat"> só nomes de viveiro florestal, ambiental ou de instituição</label>
    <div class="botoes"><button id="b-vivp">Procurar viveiros</button></div>
    <div id="vivp-res"></div>`;
  if (typeof ligarViveirosProjeto === 'function') ligarViveirosProjeto();
  $('b-sim').onclick = () => typeof simularPlantas === 'function' && simularPlantas(r);
  $('b-kmz-proj').onclick = () => typeof kmzProjeto === 'function' && kmzProjeto(r);
  ['q-obj', 'q-gado', 'q-fogo', 'q-capim', 'q-maq', 'q-rec'].forEach(id => $(id).onchange = () => sugerir(r));
  $('b-proj').onclick = () => desenharProjeto(r);
  $('b-proj-limpar').onclick = limparProjeto;
  sugerir(r);
}
function respostas() { const g = id => $(id).value; return { obj: g('q-obj'), gado: g('q-gado') === 's', fogo: g('q-fogo') === 's', capim: g('q-capim') === 's', maq: g('q-maq') === 's', rec: g('q-rec') }; }
function sugestao(c, q) {
  if (c == 1 || c == 2) return 'nada';
  if (c == 8) return 'conservar';
  if (c == 7) return q.capim ? 'enriquecimento' : 'conducao';
  if (c == 6) return q.rec === 'p' ? 'conducao' : 'enriquecimento';
  if (q.obj === 'saf') return 'saf';
  if (c == 5) return q.rec === 'p' ? 'nucleacao' : q.maq ? 'semeadura' : 'plantio32';
  return q.maq && q.rec !== 'b' ? 'semeadura' : 'plantio32';   // lavoura e solo exposto
}
function sugerir(r) {
  const q = respostas(), z = Object.entries(r.classes).sort((a, b) => b[1].ha - a[1].ha);
  const manual = r.projeto && r.projeto.manual || {}, antes = r.projeto && r.projeto.zonas || {};
  r.projeto = { q, zonas: {}, manual, entre: r.projeto && r.projeto.entre || '' };
  $('proj-zonas').innerHTML = `<h2>Método sugerido por parte da área</h2><table class="zonas"><tr><th>Parte</th><th class="c">ha · mudas</th><th>Método</th></tr>${z.map(([c, v]) => { const s = manual[c] && antes[c] ? antes[c] : typeof metodoUnico === 'function' ? metodoUnico(r, c).m : sugestao(+c, q); r.projeto.zonas[c] = s;
    return `<tr><td><i class="sw" style="background:rgb(${CLASSES[c].cor.join(',')})"></i>${CLASSES[c].n}</td><td class="c" data-m="${c}" data-ha="${fmtHa(v.ha)}"></td><td><select data-z="${c}" aria-label="Método para ${CLASSES[c].n}">${Object.entries(METODOS).map(([k, m]) => `<option value="${k}" ${k === s ? 'selected' : ''}>${m.n}</option>`).join('')}</select></td></tr>`; }).join('')}<tr><td><b>Total</b></td><td class="c" id="zonas-tot" data-ha="${fmtHa(z.reduce((a, [, v]) => a + v.ha, 0))}"></td><td></td></tr></table>
    <ul class="fonte">${[q.gado && 'Cercar o perímetro (gado ou animais entram).', q.fogo && 'Aceiro de 3 m capinado no perímetro (risco de fogo).', q.capim && 'Controlar o capim agressivo antes e depois do plantio (coroamento e roçada nas entrelinhas).', 'Combater formigas cortadeiras antes do plantio e nos primeiros anos.', (z.find(([c]) => c == 3)) && 'Solo exposto: descompactar (subsolagem) e adubação verde antes do plantio.'].filter(Boolean).map(t => `<li>${t}</li>`).join('')}</ul>
    <p class="fonte">Mesma regra do Diagnóstico e do PRAD, baseada no roteiro da Embrapa (Documentos 373, 2021): quanto mais regeneração e mata por perto, menos plantio. "Só conduzir" só aparece com regenerantes contados em campo. Espaçamentos e densidades são os usuais em restauração; ajuste ao projeto e às normas do estado.</p>`;
  const [ea, eb] = METODOS.plantiox.linhas;
  $('proj-zonas').insertAdjacentHTML('beforeend', `<div class="campo q" id="esp-x" hidden><label for="esp-a">Personalizado: entre linhas (m)</label><input id="esp-a" type="number" inputmode="decimal" min="1" max="10" step="0.5" value="${ea}"><label for="esp-b">Personalizado: entre plantas na linha (m)</label><input id="esp-b" type="number" inputmode="decimal" min="0.5" max="10" step="0.5" value="${eb}"></div>
    <div id="entre-op"></div>`);
  const espX = () => { espacoPersonal($('esp-a').value, $('esp-b').value); mudasZonas(r); };
  $('esp-a').oninput = $('esp-b').oninput = espX;
  $('proj-zonas').querySelectorAll('select[data-z]').forEach(s => s.onchange = () => { r.projeto.zonas[s.dataset.z] = s.value; r.projeto.manual[s.dataset.z] = true; mudasZonas(r); });
  if (typeof entrelinhasUI === 'function') entrelinhasUI(r);
  mudasZonas(r);
}
function mudasZonas(r) {   // mudas aproximadas por parte (ha × densidade do método), com pioneiras e clímax
  const t = { n: 0, p: 0, c: 0 };
  if ($('esp-x')) $('esp-x').hidden = !Object.values(r.projeto.zonas).includes('plantiox');
  if (typeof entrelinhasUI === 'function') entrelinhasUI(r);
  for (const [c, v] of Object.entries(r.classes)) { const td = $('proj-zonas').querySelector(`[data-m="${c}"]`); if (!td) continue; const k = r.projeto.zonas[c], g = mudasGrupo(k, v.ha); td.innerHTML = td.dataset.ha + celMudas(g, k); t.n += g.n; t.p += g.p; t.c += g.c; }
  resumoMetodosDiag(r);
  const zt = $('zonas-tot'); if (zt) zt.innerHTML = `<b>${zt.dataset.ha}</b>` + (t.n ? `<br><small>≈ <b>${fmtN(t.n)}</b> mudas<br>${fmtN(t.p)} pion. · ${fmtN(t.c)} clím.</small>` : '');
}
// refaz os métodos que o técnico não trocou à mão (depois de novas respostas de campo ou do PRAD) e redesenha se já desenhado
function sincronizarProjeto(r) {
  if (!r || !r.projeto || !r.classes || !$('proj-zonas')) return;
  const P = r.projeto; let mudou = false;
  for (const c of Object.keys(r.classes)) { if (P.manual[c]) continue; const m = typeof metodoUnico === 'function' ? metodoUnico(r, c).m : P.zonas[c]; if (m !== P.zonas[c]) { P.zonas[c] = m; mudou = true; const sl = $('proj-zonas').querySelector(`select[data-z="${c}"]`); if (sl) sl.value = m; } }
  if (mudou) mudasZonas(r);
  if (P.geo) desenharProjeto(r); else resumoMetodosDiag(r);
}
// Diagnóstico: o método por parte, igual ao da aba Projeto e do PRAD
function resumoMetodosDiag(r) {
  const el = $('prn-met'); if (!el) return;
  if (!r || !r.projeto || !r.classes) { el.innerHTML = ''; return; }
  const por = {}; for (const [c, v] of Object.entries(r.classes)) { const k = r.projeto.zonas[c] || 'nada'; por[k] = (por[k] || 0) + v.ha; }
  const it = Object.entries(por).filter(([k, ha]) => ha > .005 && k !== 'nada').sort((a, b) => b[1] - a[1]).map(([k, ha]) => { const n = mudasGrupo(k, ha).n; return `${METODOS[k].n} em ${fmtHa(ha)}${n ? ` (≈ ${fmtN(n)} mudas)` : ''}`; });
  el.innerHTML = it.length ? `<b>Método por parte da área</b> (o mesmo da aba Projeto e do PRAD): ${it.join('; ')}.` : '';
}
function limparProjeto() { gProj.clearLayers(); if (mapa.hasLayer(gProj)) mapa.removeLayer(gProj); if ($('proj-res')) $('proj-res').innerHTML = ''; if (typeof limparSimulacao === 'function') limparSimulacao(); ['b-sim', 'b-kmz-proj'].forEach(id => { if ($(id)) $(id).disabled = true; }); if (atual && atual.projeto) atual.projeto.geo = null; }
function desenharProjeto(r) {
  limparProjeto(); gProj.addTo(mapa);
  const dentro = new Uint8Array(NN); r.idx.forEach(i => dentro[i] = 1);
  const met = new Uint8Array(NN), chaves = Object.keys(METODOS);   // método por pixel (índice + 1)
  for (const i of r.idx) { const c = CLS[i]; const m = r.projeto.zonas[c] || 'nada'; met[i] = chaves.indexOf(m) + 1; }
  gProj.addLayer(overlayGrade(pintar(i => met[i] ? [...METODOS[chaves[met[i] - 1]].cor, 150] : null), .85));
  const K = fatorK(), [x0, y0, x1, y1] = M.b3857, pxM = (x1 - x0) / N;
  const naZona = (x, y, m) => { const [c, rr] = mercParaPx(x, y); if (c < 0 || rr < 0 || c >= N || rr >= N) return false; const i = rr * N + c; return dentro[i] && met[i] === m; };
  // direção das linhas: em nível (perpendicular à descida média do terreno na área)
  let gx = 0, gy = 0; for (const i of r.idx) { const c = i % N, rr = (i / N) | 0; if (c < 1 || rr < 1 || c >= N - 1 || rr >= N - 1) continue; gx += camada.elev[i + 1] - camada.elev[i - 1]; gy += camada.elev[i - N] - camada.elev[i + N]; }
  const ang = (Math.hypot(gx, gy) > 1 ? Math.atan2(gy, gx) : 0) + Math.PI / 2, ux = Math.cos(ang), uy = Math.sin(ang), vx = -uy, vy = ux;
  let bx0 = Infinity, bx1 = -Infinity, by0 = Infinity, by1 = -Infinity; for (const i of r.idx) { const c = i % N, rr = (i / N) | 0; bx0 = Math.min(bx0, c); bx1 = Math.max(bx1, c); by0 = Math.min(by0, rr); by1 = Math.max(by1, rr); }
  const cx = x0 + ((bx0 + bx1) / 2 + .5) * pxM, cy = y1 - ((by0 + by1) / 2 + .5) * pxM, R = Math.hypot(bx1 - bx0 + 2, by1 - by0 + 2) * pxM / 2;
  const ll = (x, y) => L.CRS.EPSG3857.unproject(L.point(x, y));
  const resumo = {}; let nPts = 0; const pontos = [], mudasL = [], geo = { linhas: [], pontos, met, chaves, entre: [] };
  const EL = typeof ENTRE !== 'undefined' && r.projeto.entre ? ENTRE[r.projeto.entre] : null;
  const varrer = (o, passo, mi) => { let seg = null; const segs = [];   // trechos de uma linha (deslocamento o) dentro da zona
    for (let t = -R; t <= R; t += passo) { const x = cx + vx * o + ux * t, y = cy + vy * o + uy * t; if (naZona(x, y, mi)) { if (!seg) seg = [ll(x, y)]; seg[1] = ll(x, y); } else if (seg) { segs.push(seg); seg = null; } }
    if (seg) segs.push(seg); return segs.filter(q => q[1]); };
  for (const [k, m] of Object.entries(METODOS)) {
    const mi = chaves.indexOf(k) + 1; let px = 0; for (const i of r.idx) if (met[i] === mi) px++;
    if (!px) continue;
    const ha = px * haPixel(); resumo[k] = { ha, mudas: Math.round(ha * m.mudas) };
    if (m.linhas) {   // linhas de plantio em nível
      const esp = m.linhas[0] / K, passo = 1 / K;
      for (let o = -R; o <= R; o += esp) { const segs = varrer(o, passo, mi);
        const fila = Math.round((o + R) / esp);
        if (EL && k !== 'semeadura') varrer(o + esp / 2, passo, mi).forEach(q => { geo.entre.push(q); gProj.addLayer(L.polyline(q, { color: EL.cor, weight: 2.2, opacity: .85, dashArray: '4 4', interactive: false, pmIgnore: true })); });
        if (m.linhas[1] > 0) segs.forEach(q => { const d = mapa.distance(q[0], q[1]), n = Math.floor(d / m.linhas[1]) + 1;   // cada muda na linha
          for (let j = 0; j < n; j++) { const f = n > 1 ? j * m.linhas[1] / d : .5; mudasL.push([L.latLng(q[0].lat + (q[1].lat - q[0].lat) * f, q[0].lng + (q[1].lng - q[0].lng) * f), GRUPO_P[k] === .5 ? (fila % 2 ? 'C' : 'P') : 'P']); } });
        const cor = GRUPO_P[k] === .5 ? (fila % 2 ? COR_C : COR_P) : `rgb(${m.cor.join(',')})`;   // linhas alternadas: pioneiras e clímax
        segs.forEach(s => { geo.linhas.push({ k, fila, a: s[0], b: s[1] }); gProj.addLayer(L.polyline(s, { color: cor, weight: 1, opacity: .6, interactive: false, pmIgnore: true })); });
      }
    }
    if (m.grade || m.nucleo) {   // mudas de enriquecimento/adensamento ou núcleos
      const ex = (m.grade ? m.grade[0] : m.nucleo) / K, ey = (m.grade ? m.grade[1] : m.nucleo) / K;
      for (let o = -R; o <= R; o += ey) for (let t = -R; t <= R; t += ex) { const x = cx + vx * o + ux * t, y = cy + vy * o + uy * t; if (naZona(x, y, mi)) { pontos.push([ll(x, y), m, !!m.nucleo, k]); nPts++; } }
    }
  }
  const rend = L.canvas({ padding: .3 });
  MUDAS_MK.length = 0;
  if (!mudasZoomOk) { mudasZoomOk = true; mapa.on('zoomend', () => { const f = fatorMuda(); MUDAS_MK.forEach(m => m.setRadius(m._raio * f)); }); }
  const muda = (p, cor, raio = 2.4) => { const m = L.circleMarker(p, { renderer: rend, radius: raio * fatorMuda(), color: '#263238', weight: .8, fillColor: cor, fillOpacity: 1, interactive: false, pmIgnore: true }); m._raio = raio; MUDAS_MK.push(m); gProj.addLayer(m); };
  const nMudas = mudasL.length + nPts * 5;
  if (nMudas <= 40000) mudasL.forEach(([p, g]) => muda(p, g === 'C' ? COR_C : COR_P, g === 'C' ? 2.6 : 2.2));
  if (nPts <= 30000) pontos.forEach(([p, m, nuc, k]) => { const q = L.latLng(p);
    if (nuc) { const dy = 1.5 / 111320, dx = dy / Math.cos(q.lat * Math.PI / 180); [[1, 1], [1, -1], [-1, 1], [-1, -1]].forEach(([a, b]) => muda([q.lat + a * dy, q.lng + b * dx], COR_P, 1.8)); muda(q, COR_C, 2.2); }   // núcleo: 4 pioneiras em volta de 1 clímax
    else muda(q, (GRUPO_P[k] || 0) >= .5 ? COR_P : COR_C); });
  // cerca e aceiro no perímetro
  const q = r.projeto.q, perim = r.polis.reduce((s, p) => s + p[0].slice(1).reduce((t, b, j) => t + mapa.distance(L.latLng(p[0][j][1], p[0][j][0]), L.latLng(b[1], b[0])), 0), 0);
  r.polis.forEach(p => { const lls = p[0].map(([x, y]) => [y, x]);
    if (q.fogo) gProj.addLayer(L.polyline(lls, { color: '#ff6d00', weight: 7, opacity: .55, interactive: false, pmIgnore: true }));
    if (q.gado) gProj.addLayer(L.polyline(lls, { color: '#4e342e', weight: 2.5, dashArray: '2 6', interactive: false, pmIgnore: true })); });
  gArea.eachLayer(l => l.bringToFront && l.bringToFront());
  r.projeto.geo = geo; ['b-sim', 'b-kmz-proj'].forEach(id => { if ($(id)) { $(id).disabled = false; $(id).title = ''; } });
  r.projeto.resumo = resumo; r.projeto.cerca_m = q.gado ? Math.round(perim) : 0; r.projeto.aceiro_m = q.fogo ? Math.round(perim) : 0;
  for (const [k, v] of Object.entries(resumo)) { const g = mudasGrupo(k, v.ha); v.mudas = g.n; v.pioneiras = g.p; v.climax = g.c; }
  const tot = Object.values(resumo).reduce((s, v) => s + v.mudas, 0), totP = Object.values(resumo).reduce((s, v) => s + v.pioneiras, 0);
  const usaGrupo = Object.keys(resumo).some(k => GRUPO_P[k] != null), semFonte = Object.keys(resumo).some(k => GRUPO_P[k] != null && !GRUPO_CONF[k]);
  $('proj-res').innerHTML = `<h2>Projeto desenhado</h2><table><tr><th>Método</th><th class="c">ha</th><th class="c">Mudas</th><th class="c">Pioneiras</th><th class="c">Clímax</th></tr>${Object.entries(resumo).map(([k, v]) => `<tr><td><i class="sw" style="background:rgb(${METODOS[k].cor.join(',')})"></i>${METODOS[k].n}</td><td class="c">${fmtHa(v.ha)}</td><td class="c">${v.mudas ? fmtN(v.mudas) : '–'}</td><td class="c">${v.mudas ? fmtN(v.pioneiras) : '–'}</td><td class="c">${v.mudas ? fmtN(v.climax) + (GRUPO_CONF[k] ? '' : ' ⚠') : '–'}</td></tr>`).join('')}
    <tr><td><b>Total</b></td><td></td><td class="c"><b>${fmtN(tot)}</b></td><td class="c"><b>${fmtN(totP)}</b></td><td class="c"><b>${fmtN(tot - totP)}</b></td></tr></table>
    <p class="sub">${q.gado ? `Cerca: <b>${Math.round(perim).toLocaleString('pt-BR')} m</b>. ` : ''}${q.fogo ? `Aceiro: <b>${Math.round(perim).toLocaleString('pt-BR')} m</b> (3 m de largura). ` : ''}Linhas de plantio em nível (cortando a descida do terreno).${nMudas > 40000 || nPts > 30000 ? ' Mudas escondidas no mapa: são muitas para mostrar.' : ' Cada ponto é uma muda: amarelo = pioneira, verde-escuro = clímax.'}</p>
    <div class="leg">${Object.keys(resumo).map(k => `<span><i style="background:rgb(${METODOS[k].cor.join(',')})"></i>${METODOS[k].n}</span>`).join('')}${usaGrupo ? `<span><i style="background:${COR_P}"></i>pioneira</span><span><i style="background:${COR_C}"></i>clímax</span>` : ''}${EL && geo.entre.length ? `<span><i style="background:${EL.cor}"></i>entrelinha: ${EL.curto}</span>` : ''}${q.gado ? '<span><i style="background:#4e342e"></i>cerca</span>' : ''}${q.fogo ? '<span><i style="background:#ff6d00"></i>aceiro</span>' : ''}</div>
    ${usaGrupo ? `<p class="fonte">Pioneiras = grupo de preenchimento (pioneiras e secundárias iniciais, crescem rápido e sombreiam o capim). Clímax = grupo de diversidade (secundárias tardias e clímax). No plantio total, as linhas se alternam meio a meio, uma de pioneiras e outra de clímax, como no referencial do Pacto pela Restauração da Mata Atlântica (Rodrigues, Brancalion e Isernhagen, org., 2009).${semFonte ? ' ⚠ Adensamento só com pioneiras, enriquecimento só com clímax e núcleo com 4 pioneiras em volta de 1 clímax são proporções usuais, ainda sem fonte conferida.' : ''}</p>` : ''}
    <p class="fonte">Desenho esquemático para discutir o projeto; a locação final é feita em campo.</p>
    ${EL && geo.entre.length && typeof entrelinhasTexto === 'function' ? entrelinhasTexto(r, EL) : ''}
    <div id="proj-fin"></div>`;
  if (typeof financeiroProjeto === 'function') financeiroProjeto(r);
}

// ---------- mapas automáticos do relatório ----------
const RAMPA_ELEV = [[46, 125, 50], [139, 195, 74], [255, 235, 59], [255, 152, 0], [141, 85, 36], [240, 240, 240]];
const DECL_CL = [[3, 'plano (0–3%)', [230, 245, 208]], [8, 'suave ondulado (3–8%)', [184, 225, 134]], [20, 'ondulado (8–20%)', [255, 224, 102]], [45, 'forte ondulado (20–45%)', [253, 141, 60]], [75, 'montanhoso (45–75%)', [215, 48, 31]], [1e9, 'escarpado (> 75%)', [127, 0, 0]]];
function quadroRel(polis, W, H, minM = 700) {
  let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
  polis.forEach(p => p[0].forEach(([lng, lat]) => { const q = L.CRS.EPSG3857.project(L.latLng(lat, lng)); x0 = Math.min(x0, q.x); x1 = Math.max(x1, q.x); y0 = Math.min(y0, q.y); y1 = Math.max(y1, q.y); }));
  const K = Math.cos(rad(polis[0][0][0][1])), min = minM / K;
  let w = Math.max(x1 - x0, min) * 1.35, h = Math.max(y1 - y0, min) * 1.35;
  if (w / h > W / H) h = w * H / W; else w = h * W / H;
  const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
  return { x0: cx - w / 2, x1: cx + w / 2, y0: cy - h / 2, y1: cy + h / 2, W, H, K };
}
const qPx = (Q, x, y) => [(x - Q.x0) / (Q.x1 - Q.x0) * Q.W, (Q.y1 - y) / (Q.y1 - Q.y0) * Q.H];
const qMerc = (Q, px, py) => [Q.x0 + (px + .5) / Q.W * (Q.x1 - Q.x0), Q.y1 - (py + .5) / Q.H * (Q.y1 - Q.y0)];
function novoCanvas(Q) { const cv = document.createElement('canvas'); cv.width = Q.W; cv.height = Q.H; const c = cv.getContext('2d'); c.fillStyle = '#eef1f1'; c.fillRect(0, 0, Q.W, Q.H); return [cv, c]; }
function rasterRel(c, Q, fn) {
  const im = c.getImageData(0, 0, Q.W, Q.H), d = im.data;
  for (let py = 0; py < Q.H; py++) for (let px = 0; px < Q.W; px++) {
    const [x, y] = qMerc(Q, px, py), [gc, gr] = mercParaPx(x, y); if (gc < 0 || gr < 0 || gc >= N || gr >= N) continue;
    const i = gr * N + gc; if (MUN && DISP && !DISP[i]) continue; const cor = fn(i); if (!cor) continue;
    const k = (py * Q.W + px) * 4, a = (cor[3] ?? 255) / 255; for (let j = 0; j < 3; j++) d[k + j] = Math.round(d[k + j] * (1 - a) + cor[j] * a); d[k + 3] = 255;
  }
  c.putImageData(im, 0, 0);
}
function caminho(c, Q, anel) { anel.forEach(([lng, lat], j) => { const q = L.CRS.EPSG3857.project(L.latLng(lat, lng)), [px, py] = qPx(Q, q.x, q.y); j ? c.lineTo(px, py) : c.moveTo(px, py); }); }
function vetorRel(c, Q, feats, estilo) {
  for (const f of feats) { const g = f.geometry; if (!g) continue; const st = estilo(f.properties);
    const polys = g.type === 'Polygon' ? [g.coordinates] : g.type === 'MultiPolygon' ? g.coordinates : null, linhas = g.type === 'LineString' ? [g.coordinates] : g.type === 'MultiLineString' ? g.coordinates : null;
    c.beginPath(); if (polys) polys.forEach(p => p.forEach(a => { caminho(c, Q, a); c.closePath(); })); if (linhas) linhas.forEach(a => caminho(c, Q, a));
    if (polys) { c.fillStyle = st.fill; c.fill('evenodd'); } c.strokeStyle = st.stroke || 'rgba(255,255,255,.8)'; c.lineWidth = st.w || .8; c.stroke(); }
}
function molduraRel(c, Q, polis, extra) {
  if (extra) extra(c);
  c.lineJoin = 'round';
  for (const [cor, w] of [['#ffffff', 5], ['#111111', 2.2]]) { c.beginPath(); polis.forEach(p => p.forEach(a => { caminho(c, Q, a); c.closePath(); })); c.strokeStyle = cor; c.lineWidth = w; c.stroke(); }
  // escala e norte
  const mPx = (Q.x1 - Q.x0) * Q.K / Q.W, alvo = mPx * Q.W / 4, pot = 10 ** Math.floor(Math.log10(alvo)), m = [1, 2, 5].map(v => v * pot).filter(v => v <= alvo).pop() || pot, len = m / mPx;
  c.fillStyle = 'rgba(255,255,255,.85)'; c.fillRect(8, Q.H - 30, len + 70, 22); c.fillStyle = '#111'; c.fillRect(14, Q.H - 16, len, 4);
  c.font = '600 12px Inter, Arial, sans-serif'; c.fillText(m >= 1000 ? m / 1000 + ' km' : m + ' m', 20 + len, Q.H - 12);
  c.fillStyle = 'rgba(255,255,255,.85)'; c.fillRect(Q.W - 30, 8, 22, 30); c.fillStyle = '#111'; c.beginPath(); c.moveTo(Q.W - 19, 12); c.lineTo(Q.W - 25, 26); c.lineTo(Q.W - 13, 26); c.closePath(); c.fill(); c.fillText('N', Q.W - 23, 37);
}
async function satRel(c, Q) {
  const span = Q.x1 - Q.x0, z = Math.min(18, Math.ceil(Math.log2(Q.W * 2 * 20037508.342789244 / (256 * span))));
  const n = 2 ** z, ts = 2 * 20037508.342789244 / n, tx0 = Math.floor((Q.x0 + 20037508.342789244) / ts), tx1 = Math.floor((Q.x1 + 20037508.342789244) / ts), ty0 = Math.floor((20037508.342789244 - Q.y1) / ts), ty1 = Math.floor((20037508.342789244 - Q.y0) / ts);
  const tarefas = [];
  for (let tx = tx0; tx <= tx1; tx++) for (let ty = ty0; ty <= ty1; ty++) tarefas.push(new Promise(ok => { const im = new Image(); im.crossOrigin = 'anonymous';
    im.onload = () => { const X = -20037508.342789244 + tx * ts, Y = 20037508.342789244 - ty * ts, [a, b] = qPx(Q, X, Y), [e, f] = qPx(Q, X + ts, Y - ts); c.drawImage(im, a, b, e - a, f - b); ok(); };
    im.onerror = ok; setTimeout(ok, 8000); im.src = `https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/${z}/${ty}/${tx}`; }));
  await Promise.all(tarefas);
}
const figRel = (cv, titulo, leg, fonte) => `<figure class="mapa-rel"><img src="${cv.toDataURL('image/jpeg', .88)}" alt="${esc(titulo)}"><figcaption><b>${esc(titulo)}</b>${leg || ''}<span class="fonte">${esc(fonte)}</span></figcaption></figure>`;
function sombra(i) { const c = i % N, r = (i / N) | 0; if (c < 1 || r < 1 || c >= N - 1 || r >= N - 1) return 1; const e = camada.elev, s = M.pixel_m / 2; const dx = (e[i + 1] - e[i - 1]) * 2 / (2 * s), dy = (e[i - N] - e[i + N]) * 2 / (2 * s); const nz = 1 / Math.hypot(dx, dy, 1); return Math.max(.35, Math.min(1.1, (-dx * -.5 + -dy * .5 + 1 * .7) * nz + .25)); }
async function mapasRelatorio(r) {
  const Q = quadroRel(r.polis, 640, 440), out = [], polis = r.polis;
  const fazer = async (titulo, desenha, leg, fonte, extra) => { const [cv, c] = novoCanvas(Q); await desenha(c); molduraRel(c, Q, polis, extra); out.push(figRel(cv, titulo, leg, fonte)); };
  await fazer('Imagem de satélite', c => satRel(c, Q), '', 'Esri World Imagery (data da imagem varia por local)');
  const dentroBloco = !r.fora && M.b3857;
  if (dentroBloco) {
    const ev = []; for (const i of r.idx) ev.push(camada.elev[i] * 2); const lo = Math.min(...ev) - 10, hi = Math.max(...ev) + 10;
    await fazer('Elevação e relevo sombreado', c => rasterRel(c, Q, i => { const t = (camada.elev[i] * 2 - lo) / (hi - lo), s = sombra(i); return rampa(t, RAMPA_ELEV).map(v => Math.min(255, v * s)); }), legBarra(RAMPA_ELEV, Math.round(lo + 10) + ' m', Math.round(hi - 10) + ' m'), 'Copernicus DEM GLO-30');
    await fazer('Declividade (classes de relevo)', c => rasterRel(c, Q, i => DECL_CL.find(([lim]) => Math.tan(rad(camada.declive[i])) * 100 < lim)[2]), legItens(DECL_CL.map(([, n, cor]) => [cor, n])), 'Copernicus DEM GLO-30; classes de relevo da Embrapa (% de declive)');
    await fazer('Uso e cobertura do solo 2021', c => rasterRel(c, Q, i => WC[camada.wc[i]] || null), legItens([[WC[10], 'árvore'], [WC[20], 'arbusto'], [WC[30], 'pasto/campo'], [WC[40], 'lavoura'], [WC[50], 'construído'], [WC[60], 'solo nu'], [WC[80], 'água'], [WC[90], 'área úmida']]), 'ESA WorldCover 10 m 2021');
    await garantirClasses();
    await fazer('Estágio estimado (classes)', c => satRel(c, Q).then(() => rasterRel(c, Q, i => CLS[i] ? [...CLASSES[CLS[i]].cor, 215] : null)), legItens(Object.values(CLASSES).map(x => [x.cor, x.n])), 'Sentinel-2 (seco 2024–2025 e série desde 2017), altura do dossel GLAD 2019');
    const hid = r.bases && r.bases.camadas.hidro ? r.bases.camadas.hidro.feats : [];
    await fazer('APP modelada e drenagem', c => satRel(c, Q).then(() => rasterRel(c, Q, i => camada.rios[i] ? [120, 200, 255, 255] : camada.app[i] ? [31, 111, 208, 160] : null)), legItens([[[120, 200, 255], 'córrego modelado'], [[31, 111, 208], 'APP modelada (30 m do córrego, 50 m da nascente, declive > 45°)']].concat(hid.length ? [['#00e5ff', 'rio oficial (IBGE)']] : [])), 'Copernicus DEM; IBGE BC100', c => vetorRel(c, Q, hid, () => ({ stroke: '#00e5ff', w: 2 })));
    const iS = ND.per.indexOf('2025-seca');
    await fazer('Verde no período seco 2025 (NDVI)', c => rasterRel(c, Q, i => { const v = ND.buf[iS * NN + i]; return v === 255 ? null : rampa(v / 200 / .9, RAMPA_NDVI); }), legBarra(RAMPA_NDVI, '0 (solo)', '0,9 (mata)'), 'Sentinel-2 L2A, mediana set/2025–fev/2026');
    if (temExtras()) { await carregarAltura(); await fazer('Altura do dossel 2019', c => rasterRel(c, Q, i => { const h = ALT[i]; return h === 255 ? null : h ? rampa(h / 25, RAMPA_ALT) : [245, 245, 235]; }), legBarra(RAMPA_ALT, '1 m', '25 m ou mais') + legItens([[[245, 245, 235], 'sem dossel (< 3 m)']]), 'GLAD/UMD, Potapov et al. (2021)'); }
    await fazer('Mata perdida 2001–2024', c => satRel(c, Q).then(() => rasterRel(c, Q, i => { const y = camada.perda[i]; if (!y) return null; const t = (y - 1) / 23; return [255, Math.round(230 - 200 * t), 0, 235]; })), legBarra([[255, 230, 0], [255, 30, 0]], '2001', '2024'), 'Hansen/UMD Global Forest Change v1.12');
  }
  if (MUN) {
    const wmsImg = (url, camada) => new Promise(ok => { const [a, b] = [L.CRS.EPSG3857.unproject(L.point(Q.x0, Q.y0)), L.CRS.EPSG3857.unproject(L.point(Q.x1, Q.y1))];
      const q = new URLSearchParams({ service: 'WMS', version: '1.1.1', request: 'GetMap', layers: camada, styles: '', srs: 'EPSG:3857', bbox: [Q.x0, Q.y0, Q.x1, Q.y1].join(','), width: Q.W, height: Q.H, format: 'image/png', transparent: 'true' });
      const im = new Image(); im.crossOrigin = 'anonymous'; im.onload = () => ok(im); im.onerror = () => ok(null); setTimeout(() => ok(null), 15000); im.src = url + '?' + q; });
    const [iP, iA] = await Promise.all([wmsImg(WMS_INPE, 'prodes-mata-atlantica-nb:yearly_deforestation'), wmsImg(WMS_ALERTA, 'mapbiomas-alertas:dashboard-alerts')]);
    if (iP || iA) await fazer('Desmatamento: PRODES e MapBiomas Alerta', async c => { await satRel(c, Q); if (iP) c.drawImage(iP, 0, 0); if (iA) { c.globalAlpha = .95; c.drawImage(iA, 0, 0); c.globalAlpha = 1; } },
      `<img class="leg-img" src="${WMS_INPE}?service=WMS&request=GetLegendGraphic&format=image/png&layer=prodes-mata-atlantica-nb:yearly_deforestation" alt="">` + legItens([['#f30707', 'MapBiomas Alerta (contorno do alerta, quando houver)']]), 'INPE, PRODES Mata Atlântica (TerraBrasilis); MapBiomas Alerta. Consultados na hora de gerar.');
  }
  const vet = r.bases ? r.bases.camadas : {};
  for (const [k, titulo] of [['solos', 'Solos'], ['geologia', 'Geologia'], ['geomorf', 'Geomorfologia'], ['vegetacao', 'Vegetação original']]) {
    const cm = vet[k]; if (!cm || !cm.feats.length) continue;
    const rot = [...new Set(cm.feats.map(f => cm.rotulo(f.properties)).filter(Boolean))].slice(0, 10);
    await fazer(titulo, c => vetorRel(c, Q, cm.feats, p => ({ fill: corClasse(cm.rotulo(p)), stroke: '#ffffff', w: 1 })), `<div class="leg">${rot.map(t => `<span><i style="background:${corClasse(t)}"></i>${esc(t)}</span>`).join('')}</div>`, cm.titulo.replace(/\)$/, ', em escala regional)'));
  }
  return `<h2>Mapas da área</h2><div class="mapas-rel">${out.join('')}</div>`;
}

// ---------- campo: parcelas de vistoria ----------
// parcela principal com subparcelas aninhadas no canto (quanto menor a planta, menor a área medida)
const NIVEIS = [
  { k: 'P', n: 'Parcela', w: 10, l: 50, cor: '#ffffff', o: 'Árvores com DAP ≥ 5 cm: espécie, DAP e altura. Cobertura de copa.' },
  { k: 'R3', n: 'R3', w: 5, l: 5, cor: '#c3d900', o: 'Regenerantes lenhosos com altura ≥ 1 m e DAP < 5 cm: contar e identificar.' },
  { k: 'R2', n: 'R2', w: 2, l: 2, cor: '#ffb300', o: 'Plântulas lenhosas de 30 cm a 1 m: contar.' },
  { k: 'R1', n: 'R1', w: 1, l: 1, cor: '#ff5252', o: 'Cobertura (%) de capim ou invasoras e de solo exposto.' },
];
const gCampo = L.layerGroup();
let semente = 1;
function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
function retMerc(cx, cy, w, l, K, ax = 0, ay = 0) {   // retângulo w (leste) × l (norte) em metros, com canto sudoeste em (cx + ax, cy + ay) da parcela
  const x0 = cx - NIVEIS[0].w / 2 / K + ax / K, y0 = cy - NIVEIS[0].l / 2 / K + ay / K;
  return [[x0, y0], [x0 + w / K, y0], [x0 + w / K, y0 + l / K], [x0, y0 + l / K]];
}
const mercLL = ([x, y]) => L.CRS.EPSG3857.unproject(L.point(x, y));
function sortearParcelas(r, n) {
  const dentro = new Uint8Array(NN); r.idx.forEach(i => dentro[i] = 1);
  const K = fatorK(), [x0, , , y1] = M.b3857, pxM = (M.b3857[2] - x0) / N, R = rng(semente);
  const cabe = (cx, cy) => { const [P] = [retMerc(cx, cy, NIVEIS[0].w, NIVEIS[0].l, K)]; for (let a = 0; a <= 1; a += .25) for (let b = 0; b <= 1; b += .1) { const x = P[0][0] + a * (P[1][0] - P[0][0]), y = P[0][1] + b * (P[3][1] - P[0][1]), [c, rr] = mercParaPx(x, y); if (c < 0 || rr < 0 || c >= N || rr >= N || !dentro[rr * N + c]) return false; } return true; };
  // parcelas por classe, proporcionais à área (pelo menos 1 em classe com 5% ou mais), sem água e construído
  const cls = Object.entries(r.classes || {}).filter(([c]) => c > 2).sort((a, b) => b[1].ha - a[1].ha), tot = cls.reduce((s, [, v]) => s + v.ha, 0);
  let cotas = cls.map(([c, v]) => [+c, v.ha / tot >= .05 ? Math.max(1, Math.round(n * v.ha / tot)) : 0]).filter(([, q]) => q);
  if (!cotas.length) cotas = [[0, n]];
  const out = [], dmin = Math.max(30, Math.sqrt(r.areaHa * 1e4 / n) * .5);
  for (const [c, q] of cotas) {
    const pix = r.idx.filter(i => !c || CLS[i] === c);
    for (let t = 0, feitos = 0; t < 400 && feitos < q && pix.length; t++) {
      const i = pix[Math.floor(R() * pix.length)], cx = x0 + ((i % N) + R()) * pxM, cy = y1 - (((i / N) | 0) + R()) * pxM;
      if (!cabe(cx, cy)) continue;
      if (out.some(p => Math.hypot((p.cx - cx) * K, (p.cy - cy) * K) < dmin || (Math.abs(p.cx - cx) * K < NIVEIS[0].w + 10 && Math.abs(p.cy - cy) * K < NIVEIS[0].l + 10))) continue;
      out.push({ cx, cy, classe: c }); feitos++;
    }
  }
  // ordem de caminhada: do oeste para o leste, em faixas
  out.sort((a, b) => a.cx - b.cx); out.forEach((p, j) => { p.id = 'P' + (j + 1); const ll = mercLL([p.cx, p.cy]); p.lat = ll.lat; p.lng = ll.lng; const [gc, gr] = mercParaPx(p.cx, p.cy); p.elev = camada.elev[gr * N + gc] * 2; });
  return out;
}
function desenharParcelas(r) {
  gCampo.clearLayers(); gCampo.addTo(mapa); const K = fatorK();
  for (const p of r.campo.parcelas) {
    NIVEIS.forEach((nv, j) => gCampo.addLayer(L.polygon(retMerc(p.cx, p.cy, nv.w, nv.l, K).map(mercLL), { color: nv.cor, weight: j ? 1.5 : 2.5, fillColor: nv.cor, fillOpacity: j ? .55 : .08, interactive: !j, pmIgnore: true })
      .bindTooltip(j ? '' : `<b>${p.id}</b> · ${p.classe ? CLASSES[p.classe].n : ''}`, { permanent: false })));
    gCampo.addLayer(L.marker(mercLL([p.cx, p.cy]), { interactive: false, keyboard: false, pmIgnore: true, icon: L.divIcon({ className: 'rot-parc', html: p.id, iconSize: [30, 16], iconAnchor: [-6, 8] }) }));
  }
  gArea.eachLayer(l => l.bringToFront && l.bringToFront());
}
function limparCampo() { if (typeof gIda !== 'undefined') gIda.clearLayers(); gCampo.clearLayers(); if (mapa.hasLayer(gCampo)) mapa.removeLayer(gCampo); }
function animacaoCampo() {
  // parcela em escala (deitada: 50 m na horizontal) e lupa no canto com as subparcelas
  const P = NIVEIS[0], s1 = 280 / Math.max(P.l, P.w), pw = P.l * s1, ph = P.w * s1, ox = 18, oy = 16;
  const lado = Math.max(...NIVEIS.slice(1).map(n => Math.max(n.w, n.l))), s2 = 96 / lado, lx = ox + pw - 96 - 4, ly = oy + ph + 30;
  const sub = NIVEIS.slice(1).map(nv => `<rect data-k="${nv.k}" x="${lx}" y="${ly + 96 - nv.w * s2}" width="${nv.l * s2}" height="${nv.w * s2}" fill="${nv.cor}" fill-opacity=".5" stroke="${nv.cor}" stroke-width="1.5"/><text x="${lx + nv.l * s2 - 3}" y="${ly + 96 - nv.w * s2 + 12}" text-anchor="end" font-size="10" font-weight="700" fill="#0B3439">${nv.k}</text>`).join('');
  const mini = NIVEIS.slice(1).map(nv => `<rect x="${ox}" y="${oy + ph - nv.w * s1}" width="${nv.l * s1}" height="${nv.w * s1}" fill="${nv.cor}"/>`).join('');
  return `<div class="anim-campo"><svg viewBox="0 0 ${ox * 2 + pw} ${ly + 96 + 22}" role="img" aria-label="Parcela de ${P.w} por ${P.l} metros com subparcelas aninhadas no canto">
    <rect data-k="P" x="${ox}" y="${oy}" width="${pw}" height="${ph}" fill="#2f5d3a" fill-opacity=".25" stroke="#0B3439" stroke-width="2"/>${mini}
    <text x="${ox + pw / 2}" y="${oy - 4}" text-anchor="middle" font-size="11" fill="#56706F">${P.l} m</text>
    <text x="${ox + pw + 4}" y="${oy + ph / 2 + 4}" font-size="11" fill="#56706F">${P.w} m</text>
    <path d="M${ox} ${oy + ph}L${lx} ${ly + 96}M${ox + lado * s1} ${oy + ph - lado * s1}L${lx + 96} ${ly}" stroke="#56706F" stroke-dasharray="3 3" fill="none"/>
    <rect x="${lx}" y="${ly}" width="96" height="96" fill="#fff" stroke="#56706F"/>${sub}
    <text x="${lx - 8}" y="${ly + 96 + 16}" text-anchor="end" font-size="11" fill="#56706F">canto ampliado</text>
    <text x="${lx + 48}" y="${ly + 96 + 16}" text-anchor="middle" font-size="11" fill="#56706F">${lado} m</text></svg>
    <div class="anim-txt"><b id="an-t"></b><span id="an-d"></span><small>Quanto menor a planta, menor a área onde ela é medida.</small></div></div>`;
}
let animTimer = null;
function rodarAnimacao() {
  clearInterval(animTimer); let k = 0;
  const passo = () => { const nv = NIVEIS[k % NIVEIS.length]; document.querySelectorAll('.anim-campo rect[data-k]').forEach(el => el.classList.toggle('on', el.dataset.k === nv.k)); if ($('an-t')) { $('an-t').textContent = `${nv.n} · ${nv.w} × ${nv.l} m`; $('an-d').textContent = nv.o; } k++; };
  passo(); if (!matchMedia('(prefers-reduced-motion: reduce)').matches) animTimer = setInterval(() => { if (!$('an-t')) return clearInterval(animTimer); passo(); }, 2600);
}
function abrirCampo(r) {
  if (typeof idaCampo === 'function') idaCampo(r);   // roteiro e coleta pelo celular (ida-campo.js): vale em qualquer lugar do Brasil
  if (!r || r.fora) { $('t-campo-corpo').innerHTML = '<p class="sub">A tabela de parcelas por classe de satélite existe só dentro do município-base. Aqui, use o roteiro acima: as parcelas são distribuídas ao acaso dentro da área.</p>'; return; }
  if (!r.classes) { $('t-campo-corpo').innerHTML = '<p class="sub">Calculando as classes da área…</p>'; return; }
  if (r.campoModo === 'cbrn' && typeof abrirCampoCBRN === 'function') return abrirCampoCBRN(r);   // protocolo 25 × 4 m (protocolo.js)
  const nSug = Math.max(3, Math.min(20, Math.round(Math.sqrt(r.areaHa) * 3)));
  r.campo = r.campo || { n: nSug, parcelas: null, dados: {} };
  $('t-campo-corpo').innerHTML = `<p class="sub">O satélite diz onde olhar; o campo confirma. A ferramenta sorteia parcelas dentro da área, distribuídas pelas classes, e diz o que medir em cada subparcela. Os dados de campo completam o diagnóstico.</p>
    ${animacaoCampo()}
    <div class="campo q">${typeof seletorCampo === 'function' ? seletorCampo(r) : ''}<label for="cp-n">Número de parcelas</label><input id="cp-n" type="number" min="1" max="60" value="${r.campo.n}">
    <label for="cp-w">Parcela: largura × comprimento (m)</label><span class="dupla"><input id="cp-w" aria-label="Largura da parcela (m)" type="number" min="2" max="50" value="${NIVEIS[0].w}"> × <input id="cp-l" aria-label="Comprimento da parcela (m)" type="number" min="2" max="200" value="${NIVEIS[0].l}"></span></div>
    <div class="botoes"><button class="forte" id="cp-sortear">Sortear parcelas no mapa</button><button id="cp-kml" disabled>Baixar KML</button><button id="cp-ficha" disabled>Ficha de campo (PDF)</button></div>
    <div id="cp-res"></div>
    <p class="fonte">Tamanhos de exemplo: a norma não fixa o tamanho da parcela, que deve ser justificado e adaptado à vegetação (ajuste acima). Indicadores de campo do roteiro da Embrapa (Documentos 373, 2021): regenerantes por hectare, número de espécies nativas e cobertura de invasoras.</p>`;
  rodarAnimacao(); if (typeof ligarSeletorCampo === 'function') ligarSeletorCampo(r);
  $('cp-sortear').onclick = () => { r.campo.n = Math.max(1, Math.min(60, +$('cp-n').value || nSug)); NIVEIS[0].w = Math.max(2, +$('cp-w').value || 10); NIVEIS[0].l = Math.max(2, +$('cp-l').value || 50); if (r.campo.parcelas) semente++; r.campo.parcelas = sortearParcelas(r, r.campo.n); r.campo.dados = {}; mostrarParcelas(r); };
  $('cp-kml').onclick = () => baixarKML(r);
  $('cp-ficha').onclick = () => fichaCampo(r);
  if (r.campo.parcelas) mostrarParcelas(r);
}
function mostrarParcelas(r) {
  const P = r.campo.parcelas; desenharParcelas(r);
  $('cp-kml').disabled = $('cp-ficha').disabled = !P.length; $('cp-sortear').textContent = 'Sortear de novo';
  const falta = r.campo.n - P.length;
  $('cp-res').innerHTML = `<h2>${P.length} parcelas sorteadas</h2>${falta > 0 ? `<p class="fonte">${falta} não couberam: a área é estreita para parcelas de ${NIVEIS[0].w} × ${NIVEIS[0].l} m. Diminua o tamanho ou o número.</p>` : ''}
    <p class="sub">Depois do campo, preencha e o diagnóstico se completa.</p>
    <table class="cp-t"><tr><th>Parcela</th><th>Classe</th><th class="c">R3 (nº)</th><th class="c">R2 (nº)</th><th class="c">Espécies</th><th class="c">Invasoras %</th></tr>
    ${P.map(p => `<tr><td><b>${p.id}</b><br><span class="fonte">${p.lat.toFixed(5)}, ${p.lng.toFixed(5)}</span></td><td><i class="sw" style="background:rgb(${(CLASSES[p.classe] || CLASSES[5]).cor.join(',')})"></i>${p.classe ? CLASSES[p.classe].n : ''}</td>${['r3', 'r2', 'esp', 'inv'].map(c => `<td class="c"><input data-p="${p.id}" data-c="${c}" type="number" inputmode="numeric" min="0" value="${(r.campo.dados[p.id] || {})[c] ?? ''}" aria-label="${p.id} ${c}"></td>`).join('')}</tr>`).join('')}</table>
    <div id="cp-sint"></div>`;
  $('cp-res').querySelectorAll('input[data-p]').forEach(inp => inp.oninput = () => { const d = r.campo.dados[inp.dataset.p] = r.campo.dados[inp.dataset.p] || {}; d[inp.dataset.c] = inp.value === '' ? undefined : +inp.value; if (inp.dataset.c === 'esp') r.campo.riq = null; sintetizarCampo(r); });
  sintetizarCampo(r);
}
function sintetizarCampo(r) {
  const A3 = NIVEIS[1].w * NIVEIS[1].l, A2 = NIVEIS[2].w * NIVEIS[2].l, ds = Object.values(r.campo.dados);
  const reg = ds.filter(d => Number.isFinite(d.r3) || Number.isFinite(d.r2)).map(d => ((d.r3 || 0) / A3 + (d.r2 || 0) / A2) * 1e4);
  const esp = ds.map(d => d.esp).filter(Number.isFinite), inv = ds.map(d => d.inv).filter(Number.isFinite);
  if (!reg.length && !esp.length && !inv.length) { $('cp-sint').innerHTML = ''; return; }
  const v = { reg: reg.length ? Math.round(media(reg)) : null, esp: r.campo.riq ?? (esp.length ? Math.max(...esp) : null), inv: inv.length ? Math.round(media(inv)) : null };
  r.campo.sintese = v;
  [['c-reg', v.reg], ['c-esp', v.esp], ['c-inv', v.inv]].forEach(([id, x]) => { if (x != null) $(id).value = x; });
  $('det-campo').open = true; mostrarDiag(); agendarSinc();
  $('cp-sint').innerHTML = `<p class="nota">Campo até agora: <b>${v.reg != null ? v.reg.toLocaleString('pt-BR') + ' regenerantes/ha' : '–'}</b> (média de ${reg.length} parcela${reg.length === 1 ? '' : 's'}), <b>${v.esp ?? '–'} espécie${v.esp === 1 ? '' : 's'}</b> (${r.campo.riq != null ? 'lista única de todas as parcelas' : 'maior número numa parcela'}) e <b>${v.inv ?? '–'}%</b> de invasoras. Os critérios de campo do Diagnóstico já foram preenchidos.</p>`;
}
function kmlRet(nome, pts, cor) { const c = pts.concat([pts[0]]).map(mercLL).map(p => `${p.lng.toFixed(7)},${p.lat.toFixed(7)},0`).join(' '); return `<Placemark><name>${nome}</name><Style><LineStyle><color>ff${cor.slice(5, 7)}${cor.slice(3, 5)}${cor.slice(1, 3)}</color><width>2</width></LineStyle><PolyStyle><fill>0</fill></PolyStyle></Style><Polygon><outerBoundaryIs><LinearRing><coordinates>${c}</coordinates></LinearRing></outerBoundaryIs></Polygon></Placemark>`; }
function baixarKML(r) {
  const K = fatorK(), area = r.polis.map((p, j) => `<Placemark><name>Área</name><Style><LineStyle><color>ff3bffe6</color><width>3</width></LineStyle><PolyStyle><fill>0</fill></PolyStyle></Style><Polygon><outerBoundaryIs><LinearRing><coordinates>${p[0].map(([x, y]) => `${x},${y},0`).join(' ')}</coordinates></LinearRing></outerBoundaryIs></Polygon></Placemark>`).join('');
  const ps = r.campo.parcelas.map(p => `<Folder><name>${p.id}</name><Placemark><name>${p.id} (centro)</name><description>${p.classe ? CLASSES[p.classe].n : ''}</description><Point><coordinates>${p.lng.toFixed(7)},${p.lat.toFixed(7)},0</coordinates></Point></Placemark>${NIVEIS.map(nv => kmlRet(`${p.id} ${nv.n} ${nv.w}x${nv.l} m`, retMerc(p.cx, p.cy, nv.w, nv.l, K), nv.cor)).join('')}</Folder>`).join('');
  const kml = `<?xml version="1.0" encoding="UTF-8"?><kml xmlns="http://www.opengis.net/kml/2.2"><Document><name>Parcelas de campo · ${esc(r.nome)}</name>${area}${ps}</Document></kml>`;
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([kml], { type: 'application/vnd.google-earth.kml+xml' })); a.download = 'parcelas-campo-geohorus.kml'; document.body.appendChild(a); a.click(); setTimeout(() => a.remove(), 500);
}
async function fichaCampo(r) {
  const bt = $('cp-ficha'), txt = bt.textContent; bt.disabled = true; bt.textContent = 'Preparando…';
  const Q = quadroRel(r.polis, 720, 480, 250), [cv, c] = novoCanvas(Q); await satRel(c, Q);
  const K = fatorK();
  molduraRel(c, Q, r.polis, c2 => { for (const p of r.campo.parcelas) { const P = retMerc(p.cx, p.cy, NIVEIS[0].w, NIVEIS[0].l, K); c2.beginPath(); P.forEach(([x, y], j) => { const [a, b] = qPx(Q, x, y); j ? c2.lineTo(a, b) : c2.moveTo(a, b); }); c2.closePath(); c2.fillStyle = 'rgba(195,217,0,.6)'; c2.fill(); c2.strokeStyle = '#fff'; c2.lineWidth = 1.5; c2.stroke(); const [a, b] = qPx(Q, p.cx, p.cy); c2.font = '700 13px Inter, Arial'; c2.lineWidth = 3; c2.strokeStyle = '#000'; c2.strokeText(p.id, a + 7, b + 4); c2.fillStyle = '#fff'; c2.fillText(p.id, a + 7, b + 4); } });
  bt.disabled = false; bt.textContent = txt;
  const linhas = r.campo.parcelas.map(p => `<tr><td><b>${p.id}</b></td><td>${p.lat.toFixed(6)}<br>${p.lng.toFixed(6)}</td><td>${Math.round(p.elev)} m</td><td>${p.classe ? CLASSES[p.classe].n : ''}</td><td></td><td></td><td></td><td></td><td></td></tr>`).join('');
  $('relatorio').innerHTML = `<h1>Ficha de campo: parcelas de vistoria</h1><p><b>${esc(r.nome)}</b> · ${fmtHa(r.areaHa)} · ${r.campo.parcelas.length} parcelas · gerada em ${new Date().toLocaleDateString('pt-BR')}</p>
    <figure class="mapa-rel"><img src="${cv.toDataURL('image/jpeg', .9)}" alt="Mapa das parcelas"><figcaption class="fonte">Parcelas sorteadas por classe (verde-limão) dentro da área (contorno). Imagem Esri World Imagery. Coordenadas em graus decimais, SIRGAS 2000 / WGS 84.</figcaption></figure>
    <h2>O que medir</h2><table><tr><th>Nível</th><th>Tamanho</th><th>O que anotar</th></tr>${NIVEIS.map(nv => `<tr><td><b>${nv.n}</b></td><td>${nv.w} × ${nv.l} m</td><td>${nv.o}</td></tr>`).join('')}</table>
    <p class="fonte">Subparcelas aninhadas no canto sudoeste da parcela; o lado maior da parcela no sentido norte–sul.</p>
    <h2>Anotações</h2><table class="ficha-t"><tr><th>Parcela</th><th>Lat / Lon</th><th>Altitude</th><th>Classe (satélite)</th><th>R3 (nº)</th><th>R2 (nº)</th><th>Espécies</th><th>Invasoras %</th><th>Obs.</th></tr>${linhas}</table>
    <p class="fonte">Regenerantes/ha = (nº em R3 ÷ ${NIVEIS[1].w * NIVEIS[1].l} m² + nº em R2 ÷ ${NIVEIS[2].w * NIVEIS[2].l} m²) × 10.000. Indicadores do roteiro da Embrapa (Documentos 373, 2021). Gerado na plataforma Regenera (GEO HORUS) · geohorus.com</p>`;
  setTimeout(() => print(), 100);
}

// ---------- exportar (GeoJSON) ----------
function extrasExport(r) {
  const o = {};
  if (r.classes) o.classes_ha = Object.fromEntries(Object.entries(r.classes).map(([c, v]) => [CLASSES[c].n, { ha: +v.ha.toFixed(2), em_app_ha: +v.app.toFixed(2) }]));
  if (r.estagio) { o.estagio = ESTAGIOS[r.estagio].n; o.estagio_fonte = r.estagioFonte; o.indices_indicados = ESTAGIOS[r.estagio].ind.map(k => INDICES[k].nome); }
  if (r.indices) o.indices_seco_mediana = r.indices;
  if (r.correlacao) o.correlacao_altura_dossel_2019 = r.correlacao;
  if (r.soloMB) o.solo_mapbiomas = { colecao: r.soloMB.colecao, carbono_0_30cm_t_ha: Math.round(r.soloMB.carbono), carbono_mata_vizinha_t_ha: Number.isFinite(r.soloMB.carbMata) ? Math.round(r.soloMB.carbMata) : null, argila_pct: Math.round(r.soloMB.argila), areia_pct: Math.round(r.soloMB.areia), silte_pct: Math.round(r.soloMB.silte), textura: r.soloMB.textura.slice(0, 3).map(([t, f]) => ({ classe: SOLO_TEX[t], fracao: +f.toFixed(2) })) };
  if (r.projeto && r.projeto.resumo) o.projeto = { respostas: r.projeto.q, metodo_por_classe: Object.fromEntries(Object.entries(r.projeto.zonas).map(([c, m]) => [CLASSES[c].n, METODOS[m].n])), resumo: Object.fromEntries(Object.entries(r.projeto.resumo).map(([k, v]) => [METODOS[k].n, { ha: +v.ha.toFixed(2), mudas: v.mudas }])), cerca_m: r.projeto.cerca_m, aceiro_m: r.projeto.aceiro_m };
  if (r.campo && r.campo.parcelas) o.campo = { parcelas: r.campo.parcelas.map(p => ({ id: p.id, lat: +p.lat.toFixed(6), lon: +p.lng.toFixed(6), classe: p.classe ? CLASSES[p.classe].n : null, ...(r.campo.dados[p.id] || {}) })), sintese: r.campo.sintese || null, parcela_m: [NIVEIS[0].w, NIVEIS[0].l] };
  return o;
}

// ---------- início ----------
function iniciarFerramentas() {
  registrarCamadas();
  trocarFundo('sat');
  if (MUN) refazer('mun');
  // painel de mapas
  const pm = document.createElement('aside'); pm.className = 'pm'; pm.id = 'pm';
  pm.innerHTML = `<button class="pm-bt" id="pm-bt" aria-expanded="true"><svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M12 3 2 8l10 5 10-5-10-5Zm-8.2 9L2 13l10 5 10-5-1.8-1L12 16l-8.2-4Zm0 4L2 17l10 5 10-5-1.8-1L12 20l-8.2-4Z" fill="currentColor"/></svg> Mapas e camadas</button><div class="pm-corpo" id="pm-corpo"></div>`;
  document.body.appendChild(pm);
  const fechar = innerWidth < 900; if (fechar) { pm.classList.add('fechado'); $('pm-bt').setAttribute('aria-expanded', 'false'); }
  $('pm-bt').onclick = () => { const f = pm.classList.toggle('fechado'); $('pm-bt').setAttribute('aria-expanded', String(!f)); };
  L.DomEvent.disableClickPropagation(pm); L.DomEvent.disableScrollPropagation(pm);
  desenharPainel();
  iniciarDesenho();
  // diálogos
  $('dlg-estagio').addEventListener('cancel', () => { if (atual && !atual.fora && !atual.estagio) escolherEstagio($('dlg-estagio').dataset.auto, 'satélite'); });   // fechou sem escolher: vale a estimativa
  $('fx-ok').onclick = e => { e.preventDefault(); const m = Math.max(1, +$('fx-v').value || 30); $('dlg-faixa').close(); if (modoBuffer) abrirArea(faixaPoligono(modoBuffer.tipo, modoBuffer.pts, m), modoBuffer.tipo === 'linha' ? `Faixa de ${m} m ao longo da linha` : `Círculo de ${m} m`, ''); modoBuffer = null; };
  $('fx-canc').onclick = e => { e.preventDefault(); $('dlg-faixa').close(); modoBuffer = null; };
  document.querySelectorAll('#dlg-estagio button[data-est]').forEach(b => b.onclick = e => { e.preventDefault(); $('dlg-estagio').close(); const v = b.dataset.est; escolherEstagio(v === 'auto' ? $('dlg-estagio').dataset.auto : v, v === 'auto' ? 'satélite' : 'usuário'); });
  return painelMapas;
}
