// Contorno com IA · GEO HORUS (protótipo)
// 1) O usuário toca na imagem de satélite; a IA (SlimSAM, no aparelho) devolve a máscara do objeto.
// 2) A máscara vira polígono (curvas de nível da máscara), com área e perímetro geodésicos.
// 3) "Está recuperando?": compara o NDVI semestral da área com uma mata vizinha (Sentinel-2, 2017–2026).
{
const $ = id => document.getElementById(id);
const ESRI = 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}';
const ZMIN = 15;                       // abaixo disso o objeto fica pequeno demais para a IA
const EXEMPLO = [-9.2511, -35.8621];   // pasto em regeneração perto da ESEC de Murici (área pública)

// ---------- mapa ----------
const mapa = L.map('mapa', { zoomControl: false, zoomSnap: 1, maxZoom: 19, attributionControl: true }).setView(EXEMPLO, 17);
L.tileLayer(ESRI, { maxZoom: 19, maxNativeZoom: 18, crossOrigin: 'anonymous', attribution: 'Imagem © Esri, Maxar, Earthstar Geographics · NDVI: Copernicus Sentinel-2' }).addTo(mapa);
L.control.zoom({ position: 'topright' }).addTo(mapa);
L.control.scale({ imperial: false, position: 'bottomleft' }).addTo(mapa);
const camada = L.layerGroup().addTo(mapa), marcas = L.layerGroup().addTo(mapa);
let demoInfo = null;
// no celular a ficha cobre o pé do mapa: escala e créditos sobem junto com ela
const roFicha = new ResizeObserver(() => document.documentElement.style.setProperty('--ficha-h', document.getElementById('ficha').offsetHeight + 'px'));
roFicha.observe(document.getElementById('ficha'));                   // metadados da série (janela demo)

// ---------- estado ----------
let modo = 'um', sinal = 1, pts = [], historico = [], vista = null, lendo = null, geo = null, pedido = 0;
const ia = new Worker('ia.js', { type: 'module' });
const espera = {};                     // respostas do trabalhador por id
ia.onmessage = e => {
  const m = e.data;
  if (m.t === 'baixando') progresso(m.feito, m.total, 'Baixando a IA (só na primeira vez)…');
  else if (m.t === 'lendo') mensagem('A IA está olhando a imagem…', 'Leva alguns segundos no celular.', true);
  else if (m.t === 'achando') progresso(m.feito, m.total, `Procurando parecidos… ${m.feito} de ${m.total}`);
  else if (m.t === 'erro') { mensagem('Não deu certo.', m.msg); Object.values(espera).forEach(f => f.rej(m.msg)); }
  else if (espera[m.id]) { espera[m.id].res(m); delete espera[m.id]; }
};
const pedir = (msg, trans) => new Promise((res, rej) => { const id = ++pedido; espera[id] = { res, rej }; ia.postMessage({ ...msg, id }, trans || []); });

// ---------- mensagens na ficha ----------
function mensagem(t, s = '', barra = false) {
  $('painel-msg').hidden = false; $('dica').textContent = t; $('sub').textContent = s;
  $('barra').hidden = !barra; if (barra) $('barra-i').style.width = '35%';
}
function progresso(a, b, t) {
  $('painel-msg').hidden = false; $('barra').hidden = false; $('dica').textContent = t;
  $('sub').textContent = b > 1e6 ? `${(a / 1e6).toFixed(1)} de ${(b / 1e6).toFixed(1)} MB` : '';
  if (t.startsWith('Procurando')) $('sub').textContent = '';
  $('barra-i').style.width = b ? Math.round(100 * a / b) + '%' : '30%';
}
const fmt = (x, d = 0) => x.toLocaleString('pt-BR', { minimumFractionDigits: d, maximumFractionDigits: d });

// ---------- captura da tela em canvas (imagem que a IA vê) ----------
function chaveVista() { const c = mapa.getCenter(), s = mapa.getSize(); return [mapa.getZoom(), c.lat.toFixed(6), c.lng.toFixed(6), s.x, s.y].join('|'); }
async function capturar() {
  const z = mapa.getZoom(), zc = Math.min(z + 1, 18), f = 2 ** (zc - z), tam = mapa.getSize();
  const tl = mapa.project(mapa.containerPointToLatLng([0, 0]), zc);
  const gw = tam.x * f, gh = tam.y * f, s = Math.min(1, 1024 / Math.max(gw, gh));
  const w = Math.round(gw * s), h = Math.round(gh * s);
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
  const cx = cv.getContext('2d', { willReadFrequently: true }); cx.scale(s, s);
  const tarefas = [];
  for (let tx = Math.floor(tl.x / 256); tx <= Math.floor((tl.x + gw) / 256); tx++)
    for (let ty = Math.floor(tl.y / 256); ty <= Math.floor((tl.y + gh) / 256); ty++)
      tarefas.push(new Promise(ok => {
        const im = new Image(); im.crossOrigin = 'anonymous';
        im.onload = () => { cx.drawImage(im, tx * 256 - tl.x, ty * 256 - tl.y, 256, 256); ok(); };
        im.onerror = ok; im.src = ESRI.replace('{z}', zc).replace('{y}', ty).replace('{x}', tx);
      }));
  await Promise.all(tarefas);
  return { zc, tl, s, w, h, px: cx.getImageData(0, 0, w, h).data.buffer, chave: chaveVista() };
}
const llParaPx = (ll, v) => { const p = mapa.project(ll, v.zc); return [(p.x - v.tl.x) * v.s, (p.y - v.tl.y) * v.s]; };
const pxParaLl = (u, q, v) => mapa.unproject(L.point(v.tl.x + u / v.s, v.tl.y + q / v.s), v.zc);

async function garantirLeitura() {
  if (vista && vista.chave === chaveVista()) return vista;
  if (lendo && lendo.chave === chaveVista()) return lendo.p;
  const ch = chaveVista();
  const p = (async () => {
    mensagem('Preparando a imagem…', '', true);
    const v = await capturar();
    await pedir({ t: 'ler', px: v.px, w: v.w, h: v.h }, [v.px]);
    delete v.px; vista = v; return v;
  })();
  lendo = { chave: ch, p };
  try { return await p; } finally { lendo = null; }
}

// ---------- máscara → polígonos ----------
function simplificar(pts, tol) {          // Douglas-Peucker
  if (pts.length < 4) return pts;
  const keep = new Uint8Array(pts.length); keep[0] = keep[pts.length - 1] = 1;
  const pilha = [[0, pts.length - 1]];
  while (pilha.length) {
    const [a, b] = pilha.pop(); let md = 0, mi = -1;
    const [x1, y1] = pts[a], [x2, y2] = pts[b], dx = x2 - x1, dy = y2 - y1, L2 = dx * dx + dy * dy || 1;
    for (let i = a + 1; i < b; i++) {
      const t = Math.max(0, Math.min(1, ((pts[i][0] - x1) * dx + (pts[i][1] - y1) * dy) / L2));
      const ex = x1 + t * dx - pts[i][0], ey = y1 + t * dy - pts[i][1], d = ex * ex + ey * ey;
      if (d > md) { md = d; mi = i; }
    }
    if (md > tol * tol) { keep[mi] = 1; pilha.push([a, mi], [mi, b]); }
  }
  return pts.filter((_, i) => keep[i]);
}
function areaPx(r) { let a = 0; for (let i = 0, j = r.length - 1; i < r.length; j = i++) a += (r[j][0] + r[i][0]) * (r[j][1] - r[i][1]); return Math.abs(a / 2); }
function mascaraParaPoligonos(mask, v, minPx) {
  const val = Float64Array.from(mask);
  const [mp] = d3.contours().size([v.w, v.h]).thresholds([0.5])(val);
  const polis = [];
  for (const poly of mp.coordinates) {
    if (areaPx(poly[0]) < minPx) continue;
    const aneis = poly.filter(r => areaPx(r) >= minPx / 2).map(r => simplificar(r, 0.9).map(([u, q]) => { const ll = pxParaLl(u, q, v); return [ll.lng, ll.lat]; }));
    polis.push(aneis);
  }
  return polis;                           // lista de polígonos; cada um = [externo, buracos...] em [lng, lat]
}

// ---------- área e perímetro geodésicos ----------
const rad = x => x * Math.PI / 180, R = 6378137;
function areaAnel(c) { let a = 0; const n = c.length; for (let i = 0; i < n; i++) { const p1 = c[i], p2 = c[(i + 1) % n], p3 = c[(i + 2) % n]; a += (rad(p3[0]) - rad(p1[0])) * Math.sin(rad(p2[1])); } return Math.abs(a * R * R / 2); }
function dist(a, b) { const dl = rad(b[1] - a[1]), dg = rad(b[0] - a[0]); const h = Math.sin(dl / 2) ** 2 + Math.cos(rad(a[1])) * Math.cos(rad(b[1])) * Math.sin(dg / 2) ** 2; return 2 * R * Math.asin(Math.sqrt(h)); }
const areaPoli = p => Math.max(0, areaAnel(p[0]) - p.slice(1).reduce((s, r) => s + areaAnel(r), 0));
const perimetro = p => p[0].reduce((s, c, i, r) => s + dist(c, r[(i + 1) % r.length]), 0);

// ---------- desenho e números ----------
const AJUDA = document.getElementById('ajuda-ajuste').textContent;
function desenhar(polis, rotulo) {
  camada.clearLayers();
  if (rotulo === 'contorno') $('ajuda-ajuste').textContent = AJUDA;
  geo = { type: 'FeatureCollection', features: polis.map((p, i) => ({ type: 'Feature', properties: { id: i + 1, area_ha: +(areaPoli(p) / 1e4).toFixed(4), origem: rotulo }, geometry: { type: 'Polygon', coordinates: p.map(r => [...r, r[0]]) } })) };
  for (const p of polis) L.polygon(p.map(r => r.map(([x, y]) => [y, x])), { color: '#E6FF3B', weight: 2.5, fillColor: '#E6FF3B', fillOpacity: .22, interactive: false }).addTo(camada);
  const area = polis.reduce((s, p) => s + areaPoli(p), 0), per = polis.reduce((s, p) => s + perimetro(p), 0);
  $('painel-msg').hidden = true; $('painel-res').hidden = false;
  if (modo === 'um') {
    $('r-area').textContent = area >= 1e4 ? fmt(area / 1e4, 2) + ' ha' : fmt(area) + ' m²'; $('r-area-l').textContent = 'área';
    $('r-per').textContent = per >= 1000 ? fmt(per / 1000, 2) + ' km' : fmt(per) + ' m'; $('r-per-l').textContent = 'perímetro';
  } else {
    $('r-area').textContent = fmt(polis.length); $('r-area-l').textContent = polis.length === 1 ? 'objeto achado' : 'objetos achados';
    $('r-per').textContent = area >= 1e4 ? fmt(area / 1e4, 2) + ' ha' : fmt(area) + ' m²'; $('r-per-l').textContent = 'área somada';
  }
  $('bt-ajuste').hidden = $('ajuda-ajuste').hidden = modo !== 'um';
  $('tamanho').hidden = modo !== 'um' || rotulo === 'exemplo';
  $('b-traj').hidden = modo !== 'um';
  $('b-desfaz').disabled = historico.length === 0;
}
function marcar() {
  marcas.clearLayers();
  for (const p of pts) L.marker(p.ll, { interactive: false, icon: L.divIcon({ className: '', html: `<div class="alvo ${p.l ? 'mais' : 'menos'}"></div>`, iconSize: [18, 18], iconAnchor: [9, 9] }) }).addTo(marcas);
}

// enquadra o desenho na parte do mapa que a ficha não cobre
function enquadrar(cam) {
  const fb = $('ficha').getBoundingClientRect(), largo = innerWidth >= 900;
  const b = L.featureGroup(cam.getLayers()).getBounds();
  if (b.isValid()) mapa.fitBounds(b, { paddingTopLeft: [24, 80], paddingBottomRight: largo ? [fb.width + 40, 24] : [24, fb.height + 24], maxZoom: 17 });
}

// ---------- toque no mapa ----------
let ocupado = false;
mapa.on('click', async e => {
  if (ocupado) return;
  if (mapa.getZoom() < ZMIN) { mensagem('Aproxime mais o mapa.', 'A IA precisa ver o objeto grande na tela (zoom 15 ou mais).'); return; }
  ocupado = true; $('painel-traj').hidden = true;
  try {
    if (modo === 'um') {
      historico.push(pts.slice());
      if (!pts.length) sinal = 1;
      pts.push({ ll: e.latlng, l: pts.length ? sinal : 1 });
      marcar();
      await contornar();
    } else {
      pts = [{ ll: e.latlng, l: 1 }]; marcar();
      const v = await garantirLeitura();
      const [x, y] = llParaPx(e.latlng, v);
      const r = await pedir({ t: 'parecidos', x, y, limiar: +limiar, maximo: 80 });
      const polis = mascaraParaPoligonos(r.mask, v, 12);
      desenhar(polis, 'parecidos');
      $('ajuda-ajuste').hidden = false; $('ajuda-ajuste').textContent = 'Toque em outro exemplo para refazer. A IA compara textura e forma, então confira os que ela marcou.';
    }
  } catch (err) { mensagem('Não deu certo.', String(err)); }
  ocupado = false;
});
async function contornar() {
  const v = await garantirLeitura();
  const p2 = pts.map(p => [...llParaPx(p.ll, v), p.l]).filter(p => p[0] >= 0 && p[1] >= 0 && p[0] < v.w && p[1] < v.h);
  if (!p2.length) return;
  const r = await pedir({ t: 'contornar', pts: p2 });
  mostrarContorno(r, v);
}
function marcarTamanho(n) { document.querySelectorAll('#tamanho button').forEach(b => b.setAttribute('aria-pressed', +b.dataset.n === n)); }
document.querySelectorAll('#tamanho button').forEach(bt => bt.onclick = async () => {
  if (ocupado || !vista || !pts.length) return;
  ocupado = true;
  try { mostrarContorno(await pedir({ t: 'tamanho', nivel: +bt.dataset.n }), vista); } catch (err) { mensagem('Não deu certo.', String(err)); }
  ocupado = false;
});
function mostrarContorno(r, v) {
  marcarTamanho(r.nivel);
  let polis = mascaraParaPoligonos(r.mask, v, 20);
  // fica só com os pedaços que contêm um ponto de "incluir" (ou o maior)
  const dentro = (p, pt) => { let c = false; for (const anel of p) for (let i = 0, j = anel.length - 1; i < anel.length; j = i++) { const [xi, yi] = anel[i], [xj, yj] = anel[j]; if ((yi > pt[1]) !== (yj > pt[1]) && pt[0] < (xj - xi) * (pt[1] - yi) / (yj - yi) + xi) c = !c; } return c; };
  const pos = pts.filter(p => p.l).map(p => [p.ll.lng, p.ll.lat]);
  const sel = polis.filter(p => pos.some(pt => dentro(p, pt)));
  if (sel.length) polis = sel; else if (polis.length) polis = [polis.sort((a, b) => areaPoli(b) - areaPoli(a))[0]];
  if (!polis.length) { mensagem('A IA não achou um contorno aqui.', 'Tente aproximar mais ou tocar no meio do objeto.'); return; }
  desenhar(polis, 'contorno');
}

// ---------- botões ----------
function trocarModo(m) {
  modo = m; $('m-um').setAttribute('aria-pressed', m === 'um'); $('m-todos').setAttribute('aria-pressed', m === 'todos');
  novo();
  if (m === 'todos') mensagem('Toque num exemplo: uma palmeira, uma árvore, um telhado.', 'A IA procura os parecidos na tela. Funciona melhor bem de perto (zoom 18–19).');
}
function novo() { pts = []; historico = []; camada.clearLayers(); marcas.clearLayers(); geo = null; $('painel-res').hidden = true; $('painel-traj').hidden = true; mensagem('Toque numa mata, palmeira ou talhão.', 'A IA desenha o contorno. Aproxime bem antes de tocar.'); }
$('m-um').onclick = () => trocarModo('um');
$('m-todos').onclick = () => trocarModo('todos');
$('b-mais').onclick = () => { sinal = 1; $('b-mais').setAttribute('aria-pressed', true); $('b-menos').setAttribute('aria-pressed', false); };
$('b-menos').onclick = () => { sinal = 0; $('b-mais').setAttribute('aria-pressed', false); $('b-menos').setAttribute('aria-pressed', true); };
$('b-novo').onclick = novo;
$('b-desfaz').onclick = async () => { if (!historico.length || ocupado) return; pts = historico.pop(); marcar(); if (!pts.length) return novo(); ocupado = true; try { await contornar(); } finally { ocupado = false; } };
function baixar(nome, texto, tipo) { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([texto], { type: tipo })); a.download = nome; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500); }
$('b-geo').onclick = () => geo && baixar('contorno-ia-geohorus.geojson', JSON.stringify(geo), 'application/geo+json');
$('b-kml').onclick = () => {
  if (!geo) return;
  const pm = geo.features.map(f => `<Placemark><name>Área ${f.properties.id}</name><description>${f.properties.area_ha} ha · Contorno com IA (GEO HORUS)</description><Style><LineStyle><color>ff3bffe6</color><width>2</width></LineStyle><PolyStyle><color>553bffe6</color></PolyStyle></Style><Polygon>${f.geometry.coordinates.map((r, i) => `<${i ? 'innerBoundaryIs' : 'outerBoundaryIs'}><LinearRing><coordinates>${r.map(c => c[0].toFixed(7) + ',' + c[1].toFixed(7)).join(' ')}</coordinates></LinearRing></${i ? 'innerBoundaryIs' : 'outerBoundaryIs'}>`).join('')}</Polygon></Placemark>`).join('');
  baixar('contorno-ia-geohorus.kml', `<?xml version="1.0" encoding="UTF-8"?><kml xmlns="http://www.opengis.net/kml/2.2"><Document><name>Contorno com IA · GEO HORUS</name>${pm}</Document></kml>`, 'application/vnd.google-earth.kml+xml');
};
let limiar = 0.72;                       // semelhança mínima no modo "parecidos"

// ---------- trajetória (série NDVI) ----------
let serieDados = null;
async function carregarSerie() {
  if (serieDados) return serieDados;
  mensagem('Baixando a série de satélite…', 'Sentinel-2, 2017 a 2026 (5 MB, só uma vez).', true);
  const [m, r] = await Promise.all([fetch('dados/ndvi.json').then(r => r.json()), fetch('dados/ndvi.bin')]);
  const total = 5242880, leitor = r.body.getReader(), buf = new Uint8Array(total); let feito = 0;
  for (;;) { const { done, value } = await leitor.read(); if (done) break; buf.set(value, feito); feito += value.length; progresso(feito, total, 'Baixando a série de satélite…'); }
  const N = m.largura * m.altura, nP = m.periodos.length;
  // mata de referência: pixel com NDVI ≥ 0,75 em pelo menos 80% dos períodos secos
  const secos = m.periodos.map((p, i) => p.endsWith('seca') ? i : -1).filter(i => i >= 0);
  const mata = new Uint8Array(N);
  for (let i = 0; i < N; i++) { let ok = 0, n = 0; for (const k of secos) { const v = buf[k * N + i]; if (v === 255) continue; n++; if (v >= 150) ok++; } mata[i] = n >= 6 && ok >= .8 * n ? 1 : 0; }
  serieDados = { m, buf, N, nP, mata };
  return serieDados;
}
const mediana = a => { if (!a.length) return NaN; a.sort((x, y) => x - y); const k = a.length >> 1; return a.length % 2 ? a[k] : (a[k - 1] + a[k]) / 2; };
async function calcularSerie(poli) {
  const S = await carregarSerie(), { m, buf, N, nP, mata } = S, [x0, y0, x1, y1] = m.b3857, W = m.largura, H = m.altura;
  const anel = poli.map(r => r.map(([lng, lat]) => { const p = L.CRS.EPSG3857.project(L.latLng(lat, lng)); return [(p.x - x0) / (x1 - x0) * W, (y1 - p.y) / (y1 - y0) * H]; }));
  const xs = anel[0].map(p => p[0]), ys = anel[0].map(p => p[1]);
  const c0 = Math.max(0, Math.floor(Math.min(...xs))), c1 = Math.min(W - 1, Math.ceil(Math.max(...xs))), r0 = Math.max(0, Math.floor(Math.min(...ys))), r1 = Math.min(H - 1, Math.ceil(Math.max(...ys)));
  const dentro = new Set();
  for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) {
    const px = c + .5, py = r + .5; let ins = false;
    for (const a of anel) for (let i = 0, j = a.length - 1; i < a.length; j = i++) { const [xi, yi] = a[i], [xj, yj] = a[j]; if ((yi > py) !== (yj > py) && px < (xj - xi) * (py - yi) / (yj - yi) + xi) ins = !ins; }
    if (ins) dentro.add(r * W + c);
  }
  if (!dentro.size) return { fora: true };
  // mata vizinha: até 1,5 km do centro da área (amplia se tiver pouca)
  let cxm = 0, cym = 0; dentro.forEach(i => { cxm += i % W; cym += (i / W) | 0; }); cxm /= dentro.size; cym /= dentro.size;
  let ref = [];
  for (const raio of [160, 320, 1e9]) { ref = []; for (let i = 0; i < N; i++) if (mata[i] && !dentro.has(i)) { const dx = i % W - cxm, dy = ((i / W) | 0) - cym; if (dx * dx + dy * dy <= raio * raio) ref.push(i); } if (ref.length >= 80) break; }
  const serie = [];
  for (let k = 0; k < nP; k++) {
    const a = [], b = [];
    dentro.forEach(i => { const v = buf[k * N + i]; if (v !== 255) a.push(v / 200); });
    for (const i of ref) { const v = buf[k * N + i]; if (v !== 255) b.push(v / 200); }
    const va = a.length >= Math.max(3, dentro.size * .3) ? mediana(a) : NaN, vb = mediana(b);
    serie.push({ p: m.periodos[k], area: va, mata: vb, rel: va / vb });
  }
  return { serie, pixels: dentro.size, refPixels: ref.length };
}

// Theil–Sen: mediana das inclinações entre todos os pares (robusta a um ano ruim)
function theilSen(xs, ys) { const s = []; for (let i = 0; i < xs.length; i++) for (let j = i + 1; j < xs.length; j++) s.push((ys[j] - ys[i]) / (xs[j] - xs[i])); return mediana(s); }
function avaliar(res, inicio, meta) {
  const sec = res.serie.filter(s => s.p.endsWith('seca') && Number.isFinite(s.rel)).map(s => ({ ano: +s.p.slice(0, 4), rel: s.rel }));
  const uso = sec.filter(s => s.ano >= inicio);
  if (uso.length < 3) return { cor: 'mid', t: 'Série curta demais', p: 'Há poucos anos com imagem limpa depois do início escolhido.' };
  const atual = (uso.at(-1).rel + (uso.at(-2)?.rel ?? uso.at(-1).rel)) / 2, ini = uso[0].rel;
  const ult = uso.slice(-6), inc = theilSen(ult.map(s => s.ano), ult.map(s => s.rel));
  const pico = Math.max(...uso.slice(-4, -1).map(s => s.rel)), queda = uso.at(-1).rel - pico;
  const pct = x => Math.round(x * 100) + '%';
  const base = `Hoje a área tem ${pct(atual)} do verde da mata vizinha (em ${uso[0].ano} tinha ${pct(ini)}).`;
  const det = { atual, ini, inc, queda };
  // Revisão 05/12/2026: cana e lavoura caem e voltam todo ano (colheita). Sem esta regra, o semáforo daria
  // "Queda forte" ou "Está recuperando" para um talhão. Conta, em todos os anos secos, quedas e subidas de ≥ 15 pontos.
  let quedas = 0, subidas = 0;
  for (let i = 1; i < sec.length; i++) { const d = sec[i].rel - sec[i - 1].rel; if (d <= -0.15) quedas++; else if (d >= 0.15) subidas++; }
  det.quedas = quedas; det.subidas = subidas;
  if (quedas >= 2 && subidas >= 2) return { cor: 'mid', t: 'Parece lavoura (cai e volta)', p: base + ` O verde caiu e voltou ${Math.min(quedas, subidas)} vezes: padrão de colheita (cana, roça) ou de corte repetido, não de mata se recuperando. Confira em campo ou na imagem.`, det };
  if (queda <= -0.2) return { cor: 'bad', t: 'Queda forte no último ano', p: base + ' Caiu de repente: pode ser corte, fogo ou colheita. Vale ir a campo.', det };
  if (meta > 0) {
    const anos = uso.at(-1).ano - inicio, esperado = Math.min(.9, ini + (.9 - ini) * anos / meta);
    det.esperado = esperado;
    if (atual >= esperado - .05) return { cor: 'ok', t: 'No ritmo da meta', p: base + ` A meta pedia uns ${pct(esperado)} a esta altura.`, det };
    if (atual >= esperado - .15) return { cor: 'mid', t: 'Um pouco atrás da meta', p: base + ` A meta pedia uns ${pct(esperado)}.`, det };
    return { cor: 'bad', t: 'Bem atrás da meta', p: base + ` A meta pedia uns ${pct(esperado)}. Vale vistoriar.`, det };
  }
  if (atual >= .9) return { cor: 'ok', t: 'Já parece mata', p: base, det };
  if (inc >= .02 && atual >= ini + .08) return { cor: 'ok', t: 'Está recuperando', p: base + ` Sobe cerca de ${Math.round(inc * 100)} pontos por ano.`, det };
  if (atual < .75 && inc < .01 && uso.length >= 5) return { cor: 'bad', t: 'Sem sinal de recuperação', p: base + ' Faz anos que não sobe.', det };
  return { cor: 'mid', t: 'Devagar ou inconclusivo', p: base + ' A curva oscila; olhe o gráfico e, se precisar, vá a campo.', det };
}
function grafico(res) {
  const s = $('graf');
  const draw = () => {
    const W = s.clientWidth, H = s.clientHeight, m = { l: 42, r: 8, t: 10, b: 22 };
    const n = res.serie.length, X = i => m.l + i * (W - m.l - m.r) / (n - 1), lo = .3, hi = 1.15, Y = v => m.t + (hi - Math.min(hi, Math.max(lo, v))) / (hi - lo) * (H - m.t - m.b);
    const linha = sel => { let d = '', pen = false; res.serie.forEach((p, i) => { if (!sel(p) || !Number.isFinite(p.rel)) { return; } d += (pen ? 'L' : 'M') + X(i).toFixed(1) + ',' + Y(p.rel).toFixed(1); pen = true; }); return d; };
    const tik = [.5, .75, 1].map(v => `<line x1="${m.l}" x2="${W - m.r}" y1="${Y(v)}" y2="${Y(v)}" stroke="var(--line)" ${v === 1 ? 'stroke-width="2" stroke="var(--muted)"' : ''}/><text x="${m.l - 6}" y="${Y(v) + 4}" text-anchor="end" font-size="12" fill="var(--muted)">${Math.round(v * 100)}%</text>`).join('');
    const anos = res.serie.map((p, i) => p.p.endsWith('seca') && (+p.p.slice(0, 4)) % (W < 420 ? 3 : 2) === 0 ? `<text x="${X(i)}" y="${H - 5}" text-anchor="middle" font-size="12" fill="var(--muted)">${p.p.slice(0, 4)}</text>` : '').join('');
    const pts = res.serie.map((p, i) => p.p.endsWith('seca') && Number.isFinite(p.rel) ? `<circle cx="${X(i)}" cy="${Y(p.rel)}" r="4" fill="#E6FF3B" stroke="#4d5600" stroke-width="1.5"/>` : '').join('');
    s.innerHTML = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Verde da área em relação à mata vizinha, 2017 a 2026">${tik}${anos}
      <path d="${linha(() => true)}" fill="none" stroke="var(--muted)" stroke-width="1" stroke-dasharray="3 3" opacity=".7"/>
      <path d="${linha(p => p.p.endsWith('seca'))}" fill="none" stroke="#8a9a00" stroke-width="2.5"/>${pts}</svg>`;
  };
  draw(); if (!grafico.ro) { grafico.ro = new ResizeObserver(() => grafico.ult && grafico.ult()); grafico.ro.observe(s); } grafico.ult = draw;
}
let ultimoRes = null;
function mostrarAvaliacao() {
  if (!ultimoRes) return;
  const a = avaliar(ultimoRes, +$('a-ini').value, +$('a-meta').value);
  const cor = { ok: 'var(--ok)', mid: 'var(--mid)', bad: 'var(--bad)' }[a.cor];
  $('sem').style.color = cor; $('sem-t').style.color = 'var(--ink)'; $('sem-t').textContent = a.t; $('sem-p').textContent = a.p;
  const d = a.det || {};
  $('det-num').innerHTML = `<p style="font-size:13px;color:var(--muted)">Pixels na área: ${ultimoRes.pixels} · na mata de referência: ${ultimoRes.refPixels}` + (Number.isFinite(d.inc) ? ` · tendência (Theil–Sen, últimos 6 anos): ${(d.inc * 100).toFixed(1)} pontos/ano` : '') + (Number.isFinite(d.queda) ? ` · maior queda recente: ${(d.queda * 100).toFixed(0)} pontos` : '') + (d.quedas ? ` · quedas/subidas fortes na série: ${d.quedas}/${d.subidas}` : '') + '</p>';
  grafico(ultimoRes);
}
$('a-ini').innerHTML = Array.from({ length: 8 }, (_, i) => `<option>${2017 + i}</option>`).join('');
$('a-ini').onchange = $('a-meta').onchange = mostrarAvaliacao;
$('b-traj').onclick = async () => {
  if (!geo || ocupado) return;
  ocupado = true;
  try {
    const maior = geo.features.slice().sort((a, b) => b.properties.area_ha - a.properties.area_ha)[0];
    const r = await calcularSerie(maior.geometry.coordinates);
    $('painel-msg').hidden = true;
    if (r.fora) { mensagem('Série só na área de demonstração.', 'Nesta versão a série de satélite existe só no quadrado tracejado (entorno da ESEC de Murici). O contorno funciona em qualquer lugar.'); $('painel-res').hidden = false; }
    else { ultimoRes = r; $('painel-traj').hidden = false; mostrarAvaliacao(); $('painel-traj').scrollIntoView({ behavior: 'smooth', block: 'nearest' }); }
  } catch (err) { mensagem('Não deu para calcular a série.', String(err)); }
  ocupado = false;
};

// estado legível (útil para testes e para integrar no site depois)
window.contornoIA = { mapa, estado: () => ({ geo, serie: ultimoRes, pts: pts.map(p => [p.ll.lat, p.ll.lng, p.l]) }) };

// ---------- quadrado da demonstração + exemplo pronto ----------
fetch('dados/ndvi.json').then(r => r.json()).then(m => {
  demoInfo = m; const [a, b, c, d] = m.b4326;
  L.rectangle([[b, a], [d, c]], { color: '#fff', weight: 1.5, dashArray: '6 6', fill: false, interactive: false }).addTo(mapa);
}).catch(() => {});
fetch('dados/exemplo.json').then(r => r.json()).then(ex => {
  if (pts.length || geo) return;      // o usuário já começou
  desenhar(ex.poligonos, 'exemplo');
  enquadrar(camada);
  $('b-traj').hidden = false; $('bt-ajuste').hidden = true;
  $('ajuda-ajuste').hidden = false; $('ajuda-ajuste').textContent = 'Exemplo pronto: capoeira em regeneração perto da ESEC de Murici (AL). Toque em outra área para a IA contornar.';
  ultimoRes = ex.serie; $('painel-traj').hidden = false; mostrarAvaliacao();
}).catch(() => {});
}
