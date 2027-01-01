/* Mapas prontos para imprimir: um PDF por tema, em A4, A3 ou A1, em escala redonda.
   O corpo do mapa é desenhado num canvas em UTM; textos, grade e quadros vão como vetor no PDF. */
'use strict';
{
const GH = window.GH, T = GH.T;
const FOLHAS = { A4: { l: 297, a: 210, k: 1, dpi: 250 }, A3: { l: 420, a: 297, k: 1.32, dpi: 200 }, A1: { l: 841, a: 594, k: 2.35, dpi: 130 }, Letter: { l: 279.4, a: 215.9, k: .96, dpi: 250 }, Tabloid: { l: 431.8, a: 279.4, k: 1.3, dpi: 200 }, 'Arch D': { l: 914.4, a: 609.6, k: 2.42, dpi: 130 } };
const TINTA = '#0B3439', VERM = '#D8262E', CINZA = '#5B6F70', SEM_DADO = '#D3D7D7';
const LARG_PAINEL = 74, ALT_PAINEL = 92, MARGEM = 8; // mm em A4; crescem com a folha
const num = GH.num;
const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const respira = () => new Promise(r => setTimeout(r));
const MAX_CLASSES = 14;
/* Paletas para o editor de estilo (cores seguras para daltonismo quando possível: viridis, cividis) */
GH.PALETAS = {
  oficial: { nome: 'Cores oficiais do dado', cores: null },
  viridis: { nome: 'Roxo, verde e amarelo (viridis)', cores: ['#440154', '#3B528B', '#21918C', '#5EC962', '#FDE725'] },
  cividis: { nome: 'Azul a amarelo (cividis)', cores: ['#00224E', '#434E6C', '#7D7C78', '#BCAF6F', '#FEE838'] },
  terreno: { nome: 'Terreno (verde, bege, marrom)', cores: ['#4E8D60', '#A7C784', '#F0E2A6', '#D6A473', '#9C6A57'] },
  verdes: { nome: 'Verdes', cores: ['#F7FCF5', '#C7E9C0', '#74C476', '#238B45', '#00441B'] },
  azuis: { nome: 'Azuis', cores: ['#F7FBFF', '#C6DBEF', '#6BAED6', '#2171B5', '#08306B'] },
  calor: { nome: 'Amarelo a vermelho', cores: ['#FFFFB2', '#FECC5C', '#FD8D3C', '#F03B20', '#BD0026'] },
  cinzas: { nome: 'Tons de cinza (impressão P&B)', cores: ['#F0F0F0', '#BDBDBD', '#969696', '#636363', '#252525'] },
  contraste: { nome: 'Cores bem diferentes entre si', cores: ['#1B9E77', '#D95F02', '#7570B3', '#E7298A', '#66A61E', '#E6AB02', '#A6761D', '#666666'] }
};
const rampa = (nome, i, n) => { const c = GH.PALETAS[nome] && GH.PALETAS[nome].cores; if (!c) return null; return nome === 'contraste' ? c[i % c.length] : mistura(c, n > 1 ? i / (n - 1) : .5); };
/* Estilo da imagem com o que a pessoa mudou no editor (paleta e número de classes) */
function estCom(est, s) {
  if (!s || est.tipo === 'foto') return est; const e = { ...est };
  if (s.classes && (e.tipo === 'auto' || e.tipo === 'relevo')) e.nClasses = s.classes;
  if (s.paleta && GH.PALETAS[s.paleta] && GH.PALETAS[s.paleta].cores) { if (e.tipo === 'auto' || e.tipo === 'relevo') e.cores = GH.PALETAS[s.paleta].cores; else if (e.classes) e.classes = e.classes.map((c, i, a) => ({ ...c, cor: rampa(s.paleta, i, a.length) })); }
  return e;
}
const vazioTxt = v => v == null || !String(v).trim() || /^(none|null|-)$/i.test(String(v).trim());
function rotularPor(rot, feats, campo, cor) { if (!campo) return; let n = 0; for (const x of feats) { const v = x.properties && x.properties[campo]; if (vazioTxt(v)) continue; rot.push({ geom: x.geometry, texto: String(v).trim(), cor }); if (++n >= 400) break; } }
function vertices(cx, Q, feats, cor) { // quadradinho em cada vértice (modo avançado)
  const r = mmPx(Q, .28); let n = 0; cx.save(); cx.fillStyle = '#FFFFFF'; cx.strokeStyle = cor; cx.lineWidth = mmPx(Q, .1);
  const anda = c => { if (typeof c[0] === 'number') { if (n++ > 40000) return; const [x, y] = Q.geo(c); cx.fillRect(x - r, y - r, 2 * r, 2 * r); cx.strokeRect(x - r, y - r, 2 * r, 2 * r); } else c.forEach(anda); };
  for (const x of feats) if (!/Point/.test(x.geometry.type)) anda(x.geometry.coordinates); cx.restore();
}

/* ---------- Quais mapas saem do que foi baixado ---------- */
GH.listarMapas = function (prontos, padrao) {
  const l = [], gerais = [];
  for (const p of prontos) {
    if (p.erro || p.vazio) continue;
    for (const im of p.imagens || []) l.push({ tipo: 'imagem', f: p.f, im, data: p.data, est: GH.estiloImagem(p.f.id, im.saida, im.rotulo, im.nBandas, padrao) });
    if (!p.vetores) continue;
    const t = GH.temaVetor(p.f.id);
    if (t && p.vetores.some(c => c.feats.some(x => /Polygon/.test(x.geometry.type)))) l.push({ tipo: 'tema', f: p.f, vetores: p.vetores, est: t });
    else gerais.push(p);
  }
  if (gerais.length) l.unshift({ tipo: 'geral', fontes: gerais, est: { titulo: gerais.length === 1 ? (GH.tracoVetor(gerais[0].f.id, padrao) || gerais[0].f).nome : 'Mapa da área', norma: GH.normaTracos(padrao) } });
  // dois mapas com o mesmo título (ex.: NDVI de dois satélites, ou Copernicus e TOPODATA) ganham o nome curto da fonte no nome do cartão e do arquivo
  const vezes = {}; l.forEach(m => { vezes[m.est.titulo] = (vezes[m.est.titulo] || 0) + 1; });
  l.forEach(m => { if (vezes[m.est.titulo] > 1 && m.f) m.sufixo = T(m.f.nome).split(/[:(]/)[0].trim(); });
  return l;
};

/* ---------- Folha, escala e quadro ---------- */
const PASSOS = [1, 1.5, 2, 2.5, 3, 4, 5, 6, 7.5, 8];
function escalaRedonda(min) { for (let e = 1; ; e *= 10) for (const p of PASSOS) if (p * e >= min && p * e >= 100) return Math.round(p * e); }
function quadro(area, folha, lay) {
  const F = FOLHAS[folha], epsg = GH.epsgUtm(area), prj = proj4(GH.defCrs(4326), GH.defCrs(epsg));
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const [ax, ay, bx, by] of area.arestas) for (const t of [0, .25, .5, .75]) { const [x, y] = prj.forward([ax + t * (bx - ax), ay + t * (by - ay)]); x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  const k = F.k, m = MARGEM * k, eixo = 5 * k, op = [];
  // a composição escolhida diz onde fica o mapa; "auto" fica com a orientação que dá a maior escala
  const { S, inc } = layoutDe(lay), orient = (lay && lay.orient) || 'auto';
  for (const deitada of orient === 'paisagem' ? [true] : orient === 'retrato' ? [false] : [true, false]) {
    if (S.comp === 'social' && deitada && orient === 'auto') continue; // post é sempre em pé (4:5)
    const W = S.comp === 'social' ? F.a : deitada ? F.l : F.a, H = S.comp === 'social' ? F.a * 1.25 : deitada ? F.a : F.l, G = geometria(S.comp || 'painel', S.comp === 'social' ? false : deitada, W, H, k, m, inc.grade, lay && lay.n), { q, enche, livre = [0, 0, 1, 1] } = G;
    op.push({ ...G, deitada: S.comp === 'social' ? false : deitada, W, H, q, livre, esc: escalaRedonda(Math.max((x1 - x0) / (q.l * (livre[2] - livre[0]) * enche), (y1 - y0) / (q.a * (livre[3] - livre[1]) * enche)) * 1000) });
  }
  const o = op.length < 2 || op[0].esc <= op[1].esc ? op[0] : op[1], mm = o.esc / 1000, cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
  const L = o.livre, ux0 = cx - o.q.l * mm * (L[0] + L[2]) / 2, uy1 = cy + o.q.a * mm * (L[1] + L[3]) / 2; // centro da área no centro da janela livre
  const dpi = Math.min(F.dpi, Math.sqrt((matchMedia('(pointer:coarse)').matches ? 5e6 : 11e6) / (o.q.l * o.q.a)) * 25.4), ppm = dpi / 25.4, w = Math.round(o.q.l * ppm), h = Math.round(o.q.a * ppm);
  const Q = { ...o, F, folha, k, m, epsg, prj, mm, ux0, uy1, ux1: ux0 + o.q.l * mm, uy0: uy1 - o.q.a * mm, w, h, ppm, mpx: o.q.l * mm / w };
  Q.px = (x, y) => [(x - ux0) / Q.mpx, (uy1 - y) / Q.mpx]; Q.geo = c => Q.px(...prj.forward(c)); // lon/lat -> pixel
  Q.folhaDe = ([a, b]) => [o.q.x + a / ppm, o.q.y + b / ppm]; // pixel -> mm na folha
  const borda = []; for (let i = 0; i <= 8; i++) borda.push([ux0 + (Q.ux1 - ux0) * i / 8, uy1]); for (let i = 1; i <= 8; i++) borda.push([Q.ux1, uy1 - (uy1 - Q.uy0) * i / 8]); for (let i = 7; i >= 0; i--) borda.push([ux0 + (Q.ux1 - ux0) * i / 8, Q.uy0]); for (let i = 7; i >= 0; i--) borda.push([ux0, uy1 - (uy1 - Q.uy0) * i / 8]);
  Q.areaQuadro = GH.criarArea('quadro', [[borda.map(c => prj.inverse(c))]]);
  const fx = 90 + (Q.ux1 - ux0) * .02, fy = 90 + (uy1 - Q.uy0) * .02; Q.areaFundo = GH.criarArea('fundo', [[borda.map(([x, y]) => prj.inverse([x + Math.sign(x - cx) * fx, y + Math.sign(y - cy) * fy]))]]); return Q; // folga para o sombreado não ter borda
}

/* ---------- Entorno: relevo sombreado, municípios, rios e cidades ---------- */
const IBGE = 'https://geoservicos.ibge.gov.br/geoserver/ows';
function ufDe(area) { // a UF que contém mais pontos do limite (o centro da área pode cair no mar)
  const pts = area.multi.flatMap(p => p[0].filter((_, i) => i % Math.max(1, Math.floor(p[0].length / 60)) === 0)); pts.push([(area.bbox[0] + area.bbox[2]) / 2, (area.bbox[1] + area.bbox[3]) / 2]); let m = null, n = 0;
  for (const u of GH.RECURSOS_MAPA.ufs) { const k = pts.filter(c => u[1].some(p => dentroAnel(p[0], c[0], c[1]))).length; if (k > n) { n = k; m = u; } } return m;
}
async function buscarContexto(Q, area, fora) {
  const sinal = AbortSignal.any([fora, AbortSignal.timeout(45000)]); // fundo que demora não segura o mapa
  if (area.regiao !== 'brasil') return contextoMundo(Q, sinal, fora);
  const brasil = !!ufDe(area), km2 = (Q.ux1 - Q.ux0) * (Q.uy1 - Q.uy0) / 1e6, faltou = [];
  const wfs = (camada, inteiras) => GH.baixarVetor({ id: 'ctx', tipo: 'wfs', url: IBGE, camadas: ['CCAR:BC250_2025_' + camada], manter_inteiras: inteiras }, Q.areaQuadro, sinal, () => {}).then(r => r.camadas.flatMap(c => c.feats));
  const tenta = (p, nome) => p.catch(e => { if (fora.aborted) throw e; faltou.push(nome); return []; });
  const relevo = GH.relevoFundo(Q.areaFundo, sinal).then(r => sombra(Q, r)).catch(e => { if (fora.aborted) throw e; faltou.push(T('relevo')); return null; });
  const [som, mun, rios, cid] = await Promise.all([relevo, brasil && km2 < 1.5e5 ? tenta(wfs('lml_municipio_a', false), T('municípios')) : [], brasil && km2 < 1.5e4 ? tenta(wfs('hid_trecho_drenagem_l', false), T('rios')) : [], brasil && km2 < 1.5e5 ? tenta(wfs('lml_cidade_p', false), T('cidades')) : []]);
  return { sombra: som, mun, rios, cid, brasil, faltou, agua: [], limites: [], vias: [], cita: mun.length || rios.length ? T('Limites, rios e cidades: IBGE, BC250 2025.') : '' };
}
/* Fora do Brasil: rios, lagos, cidades, limites e estradas do OpenStreetMap, em blocos vetoriais do OpenFreeMap. */
async function contextoMundo(Q, sinal, fora) {
  const faltou = [], vazio = { mun: [], rios: [], cid: [], agua: [], limites: [], vias: [], brasil: false, faltou, cita: '' };
  const relevo = GH.relevoFundo(Q.areaFundo, sinal).then(r => sombra(Q, r)).catch(e => { if (fora.aborted) throw e; faltou.push(T('relevo')); return null; });
  const osm = blocosOsm(Q.areaQuadro.bbox, sinal).catch(e => { if (fora.aborted) throw e; console.warn('fundo', e); faltou.push(T('rios e cidades')); return {}; });
  const [som, o] = await Promise.all([relevo, osm]); return { ...vazio, ...o, sombra: som };
}
async function blocosOsm(bbox, sinal, comRuas) {
  const b = await GH.blocos(bbox, 36, sinal), tudo = () => true, nomeDe = p => { const n = GH.EN ? p.name_en || p['name:en'] || p['name:latin'] || p.name : p['name:latin'] || p.name; return n && /^[\u0020-\u017F\u2010-\u2019]+$/.test(n) ? n : ''; }; // a fonte do PDF só tem letras latinas
  const peso = { city: 0, town: 1, village: 2 }, vistos = new Set(), nomear = l => l.map(x => ({ ...x, properties: { ...x.properties, nome: nomeDe(x.properties) } }));
  return {
    rios: nomear(GH.objetosOsm(b, 'waterway', 2, p => /^(river|stream|canal)$/.test(p.class) && p.brunnel !== 'tunnel')), agua: GH.objetosOsm(b, 'water', 3, tudo),
    limites: GH.objetosOsm(b, 'boundary', 2, p => p.admin_level <= 6 && !p.maritime), vias: GH.objetosOsm(b, 'transportation', 2, p => /^(motorway|trunk|primary)$/.test(p.class)),
    ruas: comRuas ? GH.objetosOsm(b, 'transportation', 2, p => /^(secondary|tertiary|minor|service|track|path|raceway)$/.test(p.class) && p.brunnel !== 'tunnel') : [],
    cid: nomear(GH.objetosOsm(b, 'place', 1, p => p.class in peso)).filter(c => c.properties.nome && !vistos.has(c.properties.nome) && vistos.add(c.properties.nome)).sort((x, y) => peso[x.properties.class] - peso[y.properties.class] || (x.properties.rank || 99) - (y.properties.rank || 99)).slice(0, 26),
    cita: T('Rios, limites, estradas e cidades: © colaboradores do OpenStreetMap, OpenMapTiles.')
  };
}
const dentroAnel = (a, x, y) => { let d = false; for (let i = 0, j = a.length - 1; i < a.length; j = i++) if ((a[i][1] > y) !== (a[j][1] > y) && x < (a[j][0] - a[i][0]) * (y - a[i][1]) / (a[j][1] - a[i][1]) + a[i][0]) d = !d; return d; };

/* Malha de controle: converte pixel do mapa em coluna e linha da imagem sem reprojetar ponto a ponto. */
function malha(Q, g, passoPx, w, h, mpx) {
  const P = 32, p = proj4(GH.defCrs(Q.epsg), g.def), igual = GH.defCrs(Q.epsg) === g.def, nx = Math.ceil(w / P) + 1, ny = Math.ceil(h / P) + 1, mx = new Float64Array(nx * ny), my = new Float64Array(nx * ny);
  for (let j = 0, k = 0; j < ny; j++) for (let i = 0; i < nx; i++, k++) { let x = Q.ux0 + (i * P + .5) * mpx, y = Q.uy1 - (j * P + .5) * mpx; if (!igual) [x, y] = p.forward([x, y]); mx[k] = (x - g.x0) / g.rx; my[k] = (g.y1 - y) / g.ry; }
  return (x, y) => { const i = Math.floor(x / P), j = Math.floor(y / P), u = (x - i * P) / P, v = (y - j * P) / P, a = j * nx + i, c = a + nx; return [(mx[a] * (1 - u) + mx[a + 1] * u) * (1 - v) + (mx[c] * (1 - u) + mx[c + 1] * u) * v, (my[a] * (1 - u) + my[a + 1] * u) * (1 - v) + (my[c] * (1 - u) + my[c + 1] * u) * v]; };
}
function sombra(Q, r) { // relevo sombreado em cinza claro, luz de noroeste
  const f = Math.max(1, Math.sqrt(Q.w * Q.h / 1.2e6), 12 / Q.mpx), w = Math.ceil(Q.w / f), h = Math.ceil(Q.h / f), mpx = Q.mpx * Q.w / w, g = r.grade, b = r.bandas[0], nd = r.nodata, em = malha(Q, g, 0, w, h, mpx), z = new Float32Array(w * h);
  const alt = (c, l) => { c = Math.max(0, Math.min(g.w - 1, c)); l = Math.max(0, Math.min(g.h - 1, l)); const v = b[l * g.w + c]; return v === nd || !isFinite(v) ? 0 : v; };
  for (let y = 0, o = 0; y < h; y++) for (let x = 0; x < w; x++, o++) { let [c, l] = em(x, y); c -= .5; l -= .5; const i = Math.floor(c), j = Math.floor(l), u = c - i, v = l - j; z[o] = (alt(i, j) * (1 - u) + alt(i + 1, j) * u) * (1 - v) + (alt(i, j + 1) * (1 - u) + alt(i + 1, j + 1) * u) * v; }
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h; const cx = cv.getContext('2d'), im = cx.createImageData(w, h);
  // exagero vertical conforme o relevo: terreno plano também precisa aparecer
  let s = 0, n = 0; for (let y = 1; y < h; y += 5) for (let x = 1; x < w; x += 5) { s += Math.abs(z[y * w + x] - z[y * w + x - 1]) / mpx; n++; }
  const ex = Math.max(1, Math.min(8, .16 / (s / n || .01))), L = [-.5, .5, .7071];
  const zs = []; for (let i = 0; i < z.length; i += Math.max(1, Math.floor(z.length / 5e4))) zs.push(z[i]); zs.sort((a, b) => a - b); const z0 = zs[Math.floor(zs.length * .02)] || 0, z1 = zs[Math.floor(zs.length * .98)] || 1;
  const hc = document.createElement('canvas'); hc.width = w; hc.height = h; const hcx = hc.getContext('2d'), ih = hcx.createImageData(w, h), cores = HIP.map(hex);
  for (let y = 0, o = 0; y < h; y++) for (let x = 0; x < w; x++, o++) {
    const e = z[o - (x ? 1 : 0)], d = z[o + (x < w - 1 ? 1 : 0)], c = z[o - (y ? w : 0)], a = z[o + (y < h - 1 ? w : 0)], dx = (d - e) / (2 * mpx) * ex, dy = (c - a) / (2 * mpx) * ex, q = 1 / Math.hypot(dx, dy, 1);
    const luz = Math.max(0, (-dx * L[0] - dy * L[1] + L[2]) * q) / L[2], v = Math.max(150, Math.min(252, 236 + (luz - 1) * 110)); im.data[4 * o] = v; im.data[4 * o + 1] = v + 1; im.data[4 * o + 2] = v + 1; im.data[4 * o + 3] = 255;
    const tz = Math.max(0, Math.min(1, (z[o] - z0) / (z1 - z0 || 1))) * (cores.length - 1), i0 = Math.min(cores.length - 2, Math.floor(tz)), f0 = tz - i0, sl = Math.max(.62, Math.min(1.08, .9 + (luz - 1) * .55)); for (let c = 0; c < 3; c++) ih.data[4 * o + c] = Math.min(255, (cores[i0][c] + (cores[i0 + 1][c] - cores[i0][c]) * f0) * sl * .62 + 255 * .38); // véu claro: o fundo recua, o dado avança ih.data[4 * o + 3] = 255;
  }
  cx.putImageData(im, 0, 0); hcx.putImageData(ih, 0, 0); cv.hipso = hc; return cv;
}
const HIP = ['#4E8D60', '#79AC6F', '#A7C784', '#D4DC9C', '#F0E2A6', '#E8C58A', '#D6A473', '#BD8463', '#9C6A57']; // mesma rampa do mapa de relevo

/* ---------- Fundos à escolha na hora de exportar ---------- */
GH.FUNDOS = [['relevo', 'Relevo sombreado (cinza claro)'], ['relevo_cor', 'Relevo colorido (altitude)'], ['satelite', 'Imagem de satélite'], ['ruas', 'Mapa de ruas claro'], ['branco', 'Branco, sem fundo']];
GH.DETALHES = [['limites', 'Limites de municípios'], ['nomes', 'Nomes de cidades e lugares'], ['rios', 'Rios e córregos'], ['estradas', 'Estradas principais'], ['ruas', 'Todas as ruas e caminhos'], ['agua', 'Lagos, açudes e mar']];
GH.FUNDO_PADRAO = { tipo: 'relevo', det: { limites: true, nomes: true, rios: true, estradas: true, ruas: false, agua: true } };
const CITA_EOX = 'Imagem de fundo: Sentinel-2 cloudless 2016, EOX IT Services GmbH (CC BY 4.0; contém dados Copernicus Sentinel modificados de 2016).';
const CITA_DEM = 'Relevo de fundo: Copernicus DEM, © DLR e.V. 2010-2014 e © Airbus Defence and Space GmbH 2014-2018, fornecido pelo COPERNICUS da União Europeia e ESA.';
/* Imagem de satélite de fundo (EOX, Sentinel-2 sem nuvens de 2016, CC BY 4.0): só os ladrilhos do quadro,
   reprojetados de Web Mercator para a UTM do mapa num canvas de até 4 milhões de pixels. Mesmo que a pessoa
   não tenha baixado imagem de satélite. */
async function sateliteFundo(Q, sinal) {
  const b = Q.areaFundo.bbox, lat = (b[1] + b[3]) / 2, R = 6378137, E = 2 * Math.PI * R, mx = lon => (lon + 180) / 360, my = la => (1 - Math.log(Math.tan(Math.PI / 4 + la * Math.PI / 360)) / Math.PI) / 2;
  let z = 15; for (; z > 3; z--) { const n = 2 ** z, nx = Math.floor(mx(b[2]) * n) - Math.floor(mx(b[0]) * n) + 1, ny = Math.floor(my(b[1]) * n) - Math.floor(my(b[3]) * n) + 1, res = E * Math.cos(lat * Math.PI / 180) / (256 * n); if (nx * ny <= 80 && res >= Q.mpx * .7) break; if (nx * ny <= 80 && z <= 15 && res < Q.mpx * .7) continue; if (nx * ny <= 80) break; }
  const n = 2 ** z, tx0 = Math.floor(mx(b[0]) * n), tx1 = Math.floor(mx(b[2]) * n), ty0 = Math.floor(my(b[3]) * n), ty1 = Math.floor(my(b[1]) * n), W = (tx1 - tx0 + 1) * 256, H = (ty1 - ty0 + 1) * 256;
  const M = document.createElement('canvas'); M.width = W; M.height = H; const mc = M.getContext('2d'), fila = []; for (let x = tx0; x <= tx1; x++) for (let y = ty0; y <= ty1; y++) fila.push([x, y]); let ok = 0;
  await Promise.all(Array.from({ length: 6 }, async () => { while (fila.length) { const [x, y] = fila.shift(); try { const r = await fetch(`https://tiles.maps.eox.at/wmts/1.0.0/s2cloudless_3857/default/g/${z}/${y}/${x}.jpg`, { signal: sinal, credentials: 'omit' }); if (!r.ok) continue; const im = await createImageBitmap(await r.blob()); mc.drawImage(im, (x - tx0) * 256, (y - ty0) * 256); ok++; } catch (e) { if (sinal.aborted) throw e; } } }));
  if (!ok) throw new Error('sem imagem');
  const f = Math.max(1, Math.sqrt(Q.w * Q.h / 4e6)), w = Math.ceil(Q.w / f), h = Math.ceil(Q.h / f), mp = Q.mpx * Q.w / w, P = 16, gx = Math.ceil(w / P) + 1, gy = Math.ceil(h / P) + 1, ax = new Float64Array(gx * gy), ay = new Float64Array(gx * gy);
  for (let j = 0, i = 0; j < gy; j++) for (let k = 0; k < gx; k++, i++) { const [lo, la] = Q.prj.inverse([Q.ux0 + k * P * mp, Q.uy1 - j * P * mp]); ax[i] = mx(lo) * n * 256 - tx0 * 256; ay[i] = my(la) * n * 256 - ty0 * 256; }
  const src = mc.getImageData(0, 0, W, H).data, out = document.createElement('canvas'); out.width = w; out.height = h; const oc = out.getContext('2d'), im = oc.createImageData(w, h), D = im.data;
  for (let y = 0, o = 0; y < h; y++) { const j = Math.floor(y / P), v = (y - j * P) / P; for (let x = 0; x < w; x++, o++) { const i = Math.floor(x / P), u = (x - i * P) / P, a = j * gx + i, c = a + gx, sx = Math.round((ax[a] * (1 - u) + ax[a + 1] * u) * (1 - v) + (ax[c] * (1 - u) + ax[c + 1] * u) * v), sy = Math.round((ay[a] * (1 - u) + ay[a + 1] * u) * (1 - v) + (ay[c] * (1 - u) + ay[c + 1] * u) * v); if (sx < 0 || sy < 0 || sx >= W || sy >= H) continue; const s = 4 * (sy * W + sx);
    // fundo recua, dado avança: saturação 35 % menor e um véu claro (estudo de estética GEO HORUS, 5.5)
    const r = src[s], g = src[s + 1], bb = src[s + 2], l = .3 * r + .59 * g + .11 * bb; D[4 * o] = Math.min(255, (l + (r - l) * .65) * .92 + 20); D[4 * o + 1] = Math.min(255, (l + (g - l) * .65) * .92 + 20); D[4 * o + 2] = Math.min(255, (l + (bb - l) * .65) * .92 + 20); D[4 * o + 3] = 255; } }
  oc.putImageData(im, 0, 0); M.width = M.height = 0; return out;
}
/* Busca o que o fundo e os detalhes escolhidos pedem e ainda não estão no quadro (satélite, ruas do OpenStreetMap). */
GH.prepararFundo = async function (Q, area, fundo, sinal) {
  const F = fundo || GH.FUNDO_PADRAO, d = F.det || {}, quer = F.tipo === 'ruas' || d.ruas || d.estradas || d.agua;
  if (F.tipo === 'satelite' && !Q.sat) Q.sat = await sateliteFundo(Q, sinal).catch(e => { if (sinal.aborted) throw e; console.warn('satélite', e); Q.ctx.faltou.push(T('imagem de satélite')); return null; });
  if (quer && !Q.osm) { Q.osm = await blocosOsm(Q.areaQuadro.bbox, sinal, true).catch(e => { if (sinal.aborted) throw e; console.warn('ruas', e); return null; }); if (Q.osm && Q.ctx.brasil) { Q.ctx.vias = Q.osm.vias; if (!Q.ctx.agua.length) Q.ctx.agua = Q.osm.agua; } }
};

/* ---------- Imagem e classes ---------- */
function agradavel(v) { const e = 10 ** Math.floor(Math.log10(v)); return [1, 2, 2.5, 5, 10].map(q => q * e).find(q => q >= v * .999); }
function amostras(b, nd) { const v = [], p = Math.max(1, Math.floor(b.length / 2e5)); for (let i = 0; i < b.length; i += p) if (b[i] !== nd && isFinite(b[i])) v.push(b[i]); return v.sort((x, y) => x - y); }
const mistura = (cores, t) => { const q = Math.max(0, Math.min(1, t)) * (cores.length - 1), i = Math.min(cores.length - 2, Math.floor(q)), a = hex(cores[i]), b = hex(cores[i + 1]); return '#' + a.map((v, z) => Math.round(v + (b[z] - v) * (q - i)).toString(16).padStart(2, '0')).join(''); };
function classesAuto(est, b, nd) { // 5 a 8 classes iguais, com limites redondos, entre os percentis 2 e 98
  const v = amostras(b, nd); if (!v.length) return []; const k = est.fator || 1; let a = v[Math.floor(v.length * .02)] * k, z = v[Math.floor((v.length - 1) * .98)] * k;
  if (est.zero) { z = Math.max(Math.abs(a), Math.abs(z)); a = -z; }
  if (z - a < 1e-9) return [{ ate: Infinity, cor: est.cores[Math.floor(est.cores.length / 2)], nome: num(a, 2) }];
  let p = agradavel((z - a) / (est.nClasses || (est.tipo === 'relevo' ? 8 : 6))); if (est.tipo === 'relevo') p = Math.max(1, p);
  const lim = []; for (let q = Math.ceil(a / p + 1e-9) * p; q < z - p * .15; q += p) lim.push(+q.toPrecision(10)); if (!lim.length) lim.push(+((a + z) / 2).toPrecision(3));
  const d = p >= 1 && Number.isInteger(p) ? 0 : Math.min(4, Math.ceil(-Math.log10(p)) + (Number.isInteger(+(p * 10 ** Math.ceil(-Math.log10(p))).toFixed(6)) ? 0 : 1)), n = lim.length;
  return [...lim.map((q, i) => ({ ate: q / k, nome: i ? T`${num(lim[i - 1], d)} a ${num(q, d)}` : T`Até ${num(q, d)}`, pronto: true })), { ate: Infinity, nome: T`Acima de ${num(lim[n - 1], d)}`, pronto: true }].map((c, i) => ({ ...c, cor: mistura(est.cores, n ? i / n : .5) }));
}
async function abrirTif(im, zip) {
  const u8 = await zip.file(im.caminho).async('uint8array'), t = await GeoTIFF.fromArrayBuffer(u8.buffer.slice(u8.byteOffset, u8.byteOffset + u8.length)), i = await t.getImage(0);
  return { bandas: [...await i.readRasters()], nodata: im.nodata, grade: im.grade };
}
/* Pinta a imagem no canvas do mapa e devolve a legenda com a área de cada classe. */
async function pintarImagem(cx, Q, area, r, est, sinal, s = {}) {
  const { bandas, nodata: nd, grade: g } = r, cv = document.createElement('canvas'), foto = est.tipo === 'foto', em = malha(Q, g, 0, Q.w, Q.h, Q.mpx), b0 = bandas[0]; cv.width = Q.w; cv.height = Q.h;
  const c2 = cv.getContext('2d'), im = c2.createImageData(Q.w, Q.h), D = im.data, geogr = g.epsg === 4326 || g.epsg === 4674, vazioK = est.vazio ? 0 : -1;
  const classes = foto ? [] : est.tipo === 'auto' || est.tipo === 'relevo' ? classesAuto(est, b0, nd) : est.classes.map(c => ({ ...c })), cor = classes.map(c => hex(c.cor));
  const inteiro = b0 instanceof Int16Array && est.tipo === 'faixas' && /NDVI|EVI/.test(est.titulo) ? 1e-4 : 1; // NDVI do INPE vem em inteiro
  const tab = new Map(); if (est.tipo === 'classes') classes.forEach((c, i) => c.v.forEach(v => tab.set(v, i)));
  const classe = v => { if (v === nd || !isFinite(v)) return vazioK; if (est.tipo === 'classes') return tab.has(v) ? tab.get(v) : -1; const q = v * inteiro; for (let i = 0; i < classes.length; i++) if (q < classes[i].ate) return i; return classes.length - 1; };
  // área por classe, contada na imagem inteira (não no desenho)
  let sem = 0; const cont = new Float64Array(classes.length);
  if (!foto) { const lim = Q.mascara(g); for (let l = 0; l < g.h; l++) { const ha = (geogr ? g.rx * 111320 * Math.cos((g.y1 - (l + .5) * g.ry) * Math.PI / 180) * g.ry * 110574 : g.rx * g.ry) / 1e4; for (let c = 0, o = l * g.w; c < g.w; c++, o++) { if (!lim[o]) continue; const k = classe(b0[o]); if (k < 0) sem += ha; else cont[k] += ha; } } }
  const uni = bandas[0] instanceof Uint8Array || bandas[0] instanceof Uint8ClampedArray, faixa = foto && (!uni || est.esticar) ? bandas.slice(0, 3).map(b => { const v = amostras(b, nd); return [v[Math.floor(v.length * .02)] || 0, v[Math.floor(v.length * .98)] || 1]; }) : null;
  const [ax, ay] = em(0, 0), [bx] = em(Math.min(Q.w - 1, 64), 0), passo = Math.abs(bx - ax) / Math.min(Q.w - 1, 64), sub = foto ? Math.max(1, Math.min(4, Math.round(passo))) : 1, liso = foto && passo < 1;
  const pintou = new Float64Array(classes.length); let cinza = 0;
  const px = new Float64Array(3), val = (o, z) => faixa ? 255 * (bandas[z][o] - faixa[z][0]) / (faixa[z][1] - faixa[z][0] || 1) : bandas[z][o], tem = o => { for (let z = 0; z < 3; z++) if (bandas[z][o] !== nd) return true; return false; };
  for (let y = 0, o = 0; y < Q.h; y++) {
    for (let x = 0; x < Q.w; x++, o++) {
      const [c, l] = em(x, y); if (c < 0 || l < 0 || c >= g.w || l >= g.h) continue; const q = Math.floor(l) * g.w + Math.floor(c);
      if (!foto) { const k = classe(b0[q]); if (Q.dentroPx(x, y)) k < 0 ? cinza++ : pintou[k]++; if (k >= 0 && classes[k].vazada) continue; if (k < 0) { if (nd !== null && b0[q] === nd && !Q.dentroPx(x, y)) continue; D[4 * o] = 211; D[4 * o + 1] = 215; D[4 * o + 2] = 215; D[4 * o + 3] = 255; } else { D[4 * o] = cor[k][0]; D[4 * o + 1] = cor[k][1]; D[4 * o + 2] = cor[k][2]; D[4 * o + 3] = 255; } continue; }
      if (!tem(q)) { if (Q.dentroPx(x, y)) { D[4 * o] = 211; D[4 * o + 1] = 215; D[4 * o + 2] = 215; D[4 * o + 3] = 255; } continue; }
      px.fill(0); let peso = 0;
      if (liso) { const i = Math.floor(c - .5), j = Math.floor(l - .5), u = c - .5 - i, v = l - .5 - j; for (const [a, b, p] of [[i, j, (1 - u) * (1 - v)], [i + 1, j, u * (1 - v)], [i, j + 1, (1 - u) * v], [i + 1, j + 1, u * v]]) { if (a < 0 || b < 0 || a >= g.w || b >= g.h) continue; const w = b * g.w + a; if (!tem(w)) continue; for (let z = 0; z < 3; z++) px[z] += p * val(w, z); peso += p; } }
      else for (let j = 0; j < sub; j++) for (let i = 0; i < sub; i++) { const a = Math.floor(c + (i + .5) / sub * passo - passo / 2 + .5 / sub), b = Math.floor(l + (j + .5) / sub * passo - passo / 2 + .5 / sub); if (a < 0 || b < 0 || a >= g.w || b >= g.h) continue; const w = b * g.w + a; if (!tem(w)) continue; for (let z = 0; z < 3; z++) px[z] += val(w, z); peso++; }
      if (!peso) { for (let z = 0; z < 3; z++) px[z] = val(q, z); peso = 1; }
      D[4 * o] = px[0] / peso; D[4 * o + 1] = px[1] / peso; D[4 * o + 2] = px[2] / peso; D[4 * o + 3] = 255;
    }
    if (y % 256 === 255) { await respira(); if (sinal.aborted) throw new DOMException('cancelado', 'AbortError'); }
  }
  // pixel grande em área pequena: a conta por pixel inteiro erra na borda, então vale a proporção desenhada
  if (!foto && cont.reduce((a, b) => a + b, sem) / (Math.abs(g.rx * g.ry) * (geogr ? 1.2e10 : 1) / 1e4) < 4000) { const T = pintou.reduce((a, b) => a + b, cinza) || 1; pintou.forEach((v, i) => { cont[i] = v / T * area.ha; }); sem = cinza / T * area.ha; }
  c2.putImageData(im, 0, 0); cx.save(); caminhoArea(cx, Q, area); cx.clip('evenodd'); cx.globalAlpha = 1 - (s.transp || 0); cx.drawImage(cv, 0, 0); cx.globalAlpha = 1; if (est.tipo === 'relevo' && Q.ctx.sombra) { cx.globalCompositeOperation = 'multiply'; cx.drawImage(Q.ctx.sombra, 0, 0, Q.w, Q.h); } cx.restore();
  let itens = classes.map((c, i) => ({ forma: 'area', cor: c.cor, nome: c.pronto ? c.nome : T(c.nome), ha: cont[i] })).filter(c => c.ha > 0);
  if (itens.length > MAX_CLASSES && est.tipo === 'classes') { const menores = itens.slice().sort((a, b) => b.ha - a.ha).slice(MAX_CLASSES - 1), s = new Set(menores), ha = menores.reduce((a, i) => a + i.ha, 0); itens = itens.filter(i => !s.has(i)); itens.push({ forma: 'area', cor: '#FFFFFF', nome: T`Outras ${menores.length} classes menores`, ha }); }
  if (sem > .005 * (sem + cont.reduce((a, b) => a + b, 0))) itens.push({ forma: 'area', cor: SEM_DADO, nome: T('Sem dado'), ha: sem }); return itens;
}
function caminhoArea(cx, Q, area) { cx.beginPath(); for (const p of area.multi) for (const a of p) { a.forEach((c, i) => { const [x, y] = Q.geo(c); i ? cx.lineTo(x, y) : cx.moveTo(x, y); }); cx.closePath(); } }
function traco(cx, Q, geom) { // Path de linha ou polígono (qualquer tipo de geometria)
  const g = geom.type === 'Polygon' || geom.type === 'MultiLineString' ? geom.coordinates : geom.type === 'MultiPolygon' ? geom.coordinates.flat() : geom.type === 'LineString' ? [geom.coordinates] : [], pol = /Polygon/.test(geom.type);
  cx.beginPath(); for (const a of g) { a.forEach((c, i) => { const [x, y] = Q.geo(c); i ? cx.lineTo(x, y) : cx.moveTo(x, y); }); if (pol) cx.closePath(); }
}
const mmPx = (Q, v) => v * Q.k ** .6 * Q.ppm; // espessuras crescem um pouco com a folha

/* ---------- Vetores ---------- */
function nomeClasse(t, p) { for (const k of t.campos) { const v = p[k]; if (v != null && String(v).trim() && !/^(none|null|-)$/i.test(String(v).trim())) { const s = (t.por && p[t.por] ? p[t.por] + ': ' : '') + String(v).trim(); return s[0].toUpperCase() + s.slice(1); } } return T('Sem classe'); }
/* Escala em que o dado foi feito: a escrita no nome ou descrição (ex.: 1:250.000) ou a conhecida das bases do IBGE e do SGB. */
const ESCALA_DADO = { ibge_vegetacao: 250000, ibge_pedologia: 250000, ibge_geologia: 250000, ibge_geomorfologia: 250000, ibge_biomas: 250000, ibge_municipios: 250000, ibge_area_edificada: 250000, ibge_drenagem: 250000, ibge_massas_dagua: 250000, ibge_rodovias: 250000, ibge_energia: 250000, ibge_localidades: 250000, sgb_litoestratigrafia: 1000000 };
const escalaDoDado = f => { if (!f) return 0; if (ESCALA_DADO[f.id]) return ESCALA_DADO[f.id]; const e = /1:\s?(\d{1,3}(?:\.\d{3})+|\d+)/.exec((f.nome || '') + ' ' + (f.descricao || '')); return e ? +e[1].replace(/\./g, '') : 0; };
GH.escalaDoDado = escalaDoDado; // também para o aviso de escala antes de baixar (numeros.js)
const quaseBranca = h => { const v = /^#?([0-9a-f]{6})$/i.exec(h || ''); if (!v) return false; const n = parseInt(v[1], 16); return .2126 * (n >> 16) + .7152 * (n >> 8 & 255) + .0722 * (n & 255) > 215; };
function pintarTema(cx, Q, m, s = {}, rot = [], area = null) {
  const t = m.est, feats = m.vetores.flatMap(c => c.feats).filter(x => /Polygon/.test(x.geometry.type)), ha = new Map(), de = new Map(), certa = new Map(), OUTRAS = T('Outras classes'); // certa: cor oficial de cada classe
  for (const x of feats) { const of = t.oficial && t.oficial(x.properties), n = of ? of[0] : nomeClasse(t, x.properties); if (of) certa.set(n, of[1]); const ps = x.geometry.type === 'Polygon' ? [x.geometry.coordinates] : x.geometry.coordinates; de.set(x, n); ha.set(n, (ha.get(n) || 0) + ps.reduce((s, p) => s + p.reduce((q, a, i) => q + (i ? -1 : 1) * GH.areaAnelHa(a), 0), 0)); }
  let ordem = [...ha].sort((a, b) => b[1] - a[1]).map(a => a[0]); const cor = new Map(), grupo = new Map();
  if (t.variar) { const usos = new Map(); for (const n of ordem) if (certa.has(n)) { const h = certa.get(n), k = usos.get(h) || 0; usos.set(h, k + 1); if (k) certa.set(n, t.clareia(h, [0, .32, -.16, .52, -.28, .16][k % 6])); } } // mesma idade, tom diferente
  if (t.anos) { const anos = ordem.map(n => +n.slice(0, 4)).filter(isFinite).sort((a, b) => a - b), a0 = anos[0], a1 = anos[anos.length - 1], lar = Math.max(1, Math.ceil((a1 - a0 + 1) / 6)); for (const n of ordem) { const y = +n.slice(0, 4), i = Math.floor((y - a0) / lar), a = a0 + i * lar, b = Math.min(a1, a + lar - 1); grupo.set(n, isFinite(y) ? (a === b ? String(a) : T`${a} a ${b}`) : n); } const gs = [...new Set(grupo.values())].sort(); gs.forEach((g, i) => cor.set(g, mistura(['#FBD28A', '#E36A3D', '#6E1435'], gs.length > 1 ? i / (gs.length - 1) : .6))); }
  else ordem.forEach((n, i) => { grupo.set(n, i < MAX_CLASSES - 1 || ordem.length <= MAX_CLASSES ? n : OUTRAS); const f = t.cores && Object.keys(t.cores).find(q => n.endsWith(q)); cor.set(grupo.get(n), grupo.get(n) === OUTRAS ? '#B9BFBF' : certa.has(n) ? certa.get(n) : f ? t.cores[f] : /d['’´` ]?[áa]gua|^[áa]gua/i.test(n) ? '#6FAED1' : GH.CORES_CLASSE[i % GH.CORES_CLASSE.length]); });
  if (s.paleta && GH.PALETAS[s.paleta] && GH.PALETAS[s.paleta].cores) { const gs = [...new Set(ordem.map(n => grupo.get(n)))].filter(g => g !== OUTRAS); gs.forEach((g, i) => cor.set(g, rampa(s.paleta, i, gs.length))); }
  cx.save(); cx.globalAlpha = 1 - (s.transp || 0); cx.globalCompositeOperation = Q.ctx.sombra ? 'multiply' : 'source-over'; for (const x of feats) { cx.fillStyle = cor.get(grupo.get(de.get(x))); traco(cx, Q, x.geometry); cx.fill('evenodd'); } cx.restore();
  // Cor oficial quase branca (ex.: Agropecuária do IBGE, #E9E9E9) some sobre o relevo: ganha hachura cinza, também na legenda.
  cx.save(); cx.strokeStyle = 'rgba(90,100,100,.55)'; cx.lineWidth = mmPx(Q, .12); const passoH = mmPx(Q, 1.3);
  for (const x of feats) if (quaseBranca(cor.get(grupo.get(de.get(x))))) { cx.save(); traco(cx, Q, x.geometry); cx.clip('evenodd'); cx.beginPath(); for (let d = -Q.h; d < Q.w; d += passoH) { cx.moveTo(d, Q.h); cx.lineTo(d + Q.h, 0); } cx.stroke(); cx.restore(); }
  cx.restore();
  cx.strokeStyle = 'rgba(11,52,57,.55)'; cx.lineWidth = mmPx(Q, s.espessura ?? .12); if (!t.anos || s.espessura) for (const x of feats) { traco(cx, Q, x.geometry); cx.stroke(); }
  if (s.vertices) vertices(cx, Q, feats, TINTA); rotularPor(rot, feats, s.rotulo, TINTA);
  const soma = new Map(); for (const [n, a] of ha) soma.set(grupo.get(n), (soma.get(grupo.get(n)) || 0) + a);
  // 0.9.1 (igual ao plugin): se as classes somadas passam do tamanho da área, há polígonos sobrepostos;
  // cada classe passa a valer a área da união (a terra coberta de verdade), até 1.500 polígonos por classe
  if (area && [...soma.values()].reduce((q, v) => q + v, 0) > area.ha * 1.001) {
    const pols = new Map(); for (const x of feats) { const g = grupo.get(de.get(x)), l = pols.get(g) || []; for (const p of x.geometry.type === 'Polygon' ? [x.geometry.coordinates] : x.geometry.coordinates) l.push([p]); pols.set(g, l); }
    for (const [g, l] of pols) if (l.length > 1 && l.length <= 1500) { try { soma.set(g, Math.min(soma.get(g), polygonClipping.union(...l).reduce((q, p) => q + p.reduce((t, a, i) => t + (i ? -1 : 1) * GH.areaAnelHa(a), 0), 0))); } catch { /* fica a soma */ } }
  }
  const its = [...soma].sort((a, b) => (a[0] === OUTRAS) - (b[0] === OUTRAS) || b[1] - a[1]).map(([n, a]) => ({ forma: 'area', cor: cor.get(n), nome: n, ha: a, hachura: quaseBranca(cor.get(n)) })); return t.anos ? its.sort((a, b) => a.nome < b.nome ? -1 : 1) : its;
}
function pintarGeral(cx, Q, fontes, rot, padrao, E = {}) {
  const leg = [], ordem = x => /Polygon/.test(x) ? 0 : /Line/.test(x) ? 1 : 2, lista = fontes.map((p, i) => { const fs = p.vetores.flatMap(c => c.feats), t = GH.tracoVetor(p.f.id, padrao) || { cor: GH.CORES_CLASSE[i % 14], nome: p.f.nome.split(' – ')[0], modo: 'vazio' }; const s = E[p.f.id] || {}; return { p, fs, ...t, cor: s.cor || t.cor, s, tipo: fs.length ? ordem(fs[0].geometry.type) : 0 }; }).filter(x => x.fs.length)
    .sort((a, b) => (a.s.ordem ?? (a.tipo + 1) * 10) - (b.s.ordem ?? (b.tipo + 1) * 10)); // "ordem" do editor: embaixo (0), no meio (15), por cima (40)
  for (const { p, fs, cor, nome, modo, borda, s } of lista) {
    const op = 1 - (s.transp || 0), esp = s.espessura;
    let nPol = 0, nLin = 0, nPt = 0; const cheia = modo === 'cheia', so = modo === 'so';
    cx.save(); cx.strokeStyle = cor; cx.fillStyle = cor; cx.lineJoin = 'round';
    for (const x of fs) { const T = x.geometry.type;
      if (/Polygon/.test(T)) { nPol++; traco(cx, Q, x.geometry); if (!so) { cx.globalAlpha = (cheia ? .75 : .2) * op; cx.fill('evenodd'); } cx.globalAlpha = op; cx.lineWidth = mmPx(Q, esp ?? (so ? .45 : .3)); cx.setLineDash(so ? [mmPx(Q, 1.6), mmPx(Q, .8)] : []); if (borda) cx.strokeStyle = borda; cx.stroke(); cx.strokeStyle = cor; cx.globalAlpha = 1; }
      else if (/Line/.test(T)) { nLin++; traco(cx, Q, x.geometry); cx.setLineDash([]); cx.globalAlpha = op; const w = esp ?? larg(x.properties) * (fs.length > 1500 ? .6 : 1); if (!/drenagem|rios/.test(p.f.id)) { cx.lineWidth = mmPx(Q, esp ? esp + .35 : fs.length > 1500 ? .55 : 1); cx.strokeStyle = 'rgba(255,255,255,.85)'; cx.stroke(); cx.strokeStyle = cor; } cx.lineWidth = mmPx(Q, w); cx.stroke(); cx.globalAlpha = 1; } }
    const R = mmPx(Q, esp ? esp * 1.6 + .3 : fs.length > 400 ? .5 : fs.length > 80 ? .85 : 1.15); cx.setLineDash([]); cx.globalAlpha = op;
    for (const x of fs) if (/Point/.test(x.geometry.type)) for (const c of x.geometry.type === 'Point' ? [x.geometry.coordinates] : x.geometry.coordinates) { nPt++; const [a, b] = Q.geo(c); cx.beginPath(); cx.arc(a, b, R, 0, 7); cx.fillStyle = cor; cx.fill(); cx.strokeStyle = '#fff'; cx.lineWidth = mmPx(Q, .18); cx.stroke(); }
    if (s.vertices) vertices(cx, Q, fs, cor); rotularPor(rot, fs, s.rotulo, cor === '#FFFFFF' ? TINTA : cor); cx.restore(); const n = nPol + nLin + nPt;
    const conta = (q, um, mais) => num(q) + ' ' + T(q === 1 ? um : mais);
    leg.push({ forma: nPol ? (so ? 'tracejado' : 'area') : nLin ? 'linha' : 'ponto', cor, nome, claro: nPol && !cheia && !so, txt: nLin ? '' : nPol ? conta(n, 'área', 'áreas') : conta(n, 'ponto', 'pontos') });
    if (p.f.id === 'mma_cnuc') for (const x of fs) { const nu = x.properties.nome_uc; if (nu) rot.push({ geom: x.geometry, texto: siglaUc(String(nu)), cor: '#5E3780' }); }
  }
  return leg;
}
const larg = p => /^(motorway|trunk)$/.test(p.class) || p.MTFCC === 'S1100' ? .75 : /^(primary|secondary)$/.test(p.class) || p.MTFCC === 'S1200' ? .55 : /^(tertiary|minor|service|track|path)$/.test(p.class) || p.MTFCC === 'S1400' ? .3 : /^(stream|ditch|drain)$/.test(p.class) ? .3 : .45; // via ou rio mais importante, traço mais grosso
const siglaUc = n => n.replace(/ÁREA DE PROTEÇÃO AMBIENTAL/i, 'APA').replace(/RESERVA PARTICULAR DO PATRIM[ÔO]NIO NATURAL/i, 'RPPN').replace(/ESTAÇÃO ECOLÓGICA/i, 'ESEC').replace(/PARQUE NACIONAL/i, 'PARNA').replace(/RESERVA EXTRATIVISTA/i, 'RESEX');

/* ---------- Camadas que a pessoa desenhou ou abriu ("Adicionar ao mapa"): por cima de tudo, em todos os mapas ---------- */
function pintarMeus(cx, Q, meus, rot) {
  const leg = [];
  for (const c of meus || []) {
    const fs = c.feats, tipo = fs.some(x => /Polygon/.test(x.geometry.type)) ? 'area' : fs.some(x => /Line/.test(x.geometry.type)) ? 'linha' : 'ponto'; cx.save(); cx.lineJoin = 'round'; cx.lineCap = 'round';
    for (const x of fs) { const g = x.geometry;
      if (/Polygon/.test(g.type)) { traco(cx, Q, g); cx.globalAlpha = .28; cx.fillStyle = c.cor; cx.fill('evenodd'); cx.globalAlpha = 1; cx.strokeStyle = '#FFFFFF'; cx.lineWidth = mmPx(Q, .9); cx.stroke(); cx.strokeStyle = c.cor; cx.lineWidth = mmPx(Q, .5); cx.stroke(); }
      else if (/Line/.test(g.type)) { traco(cx, Q, g); cx.strokeStyle = '#FFFFFF'; cx.lineWidth = mmPx(Q, 1.05); cx.stroke(); cx.strokeStyle = c.cor; cx.lineWidth = mmPx(Q, .6); cx.stroke(); }
      else for (const p of g.type === 'Point' ? [g.coordinates] : g.coordinates) { const [a, b] = Q.geo(p); cx.beginPath(); cx.arc(a, b, mmPx(Q, 1.3), 0, 7); cx.fillStyle = c.cor; cx.fill(); cx.strokeStyle = '#FFFFFF'; cx.lineWidth = mmPx(Q, .35); cx.stroke(); } }
    cx.restore(); leg.push({ forma: tipo, cor: c.cor, nome: c.nome, claro: tipo === 'area' });
    if (fs.length <= 30) for (const x of fs) { const p = x.properties || {}, n = p.nome || p.name || p.Name || (fs.length === 1 ? c.nome : ''); if (!vazioTxt(n)) rot.push({ geom: x.geometry, texto: String(n), cor: TINTA }); }
  }
  return leg;
}

/* ---------- Rótulos: rios, municípios, cidades (sem sobrepor) ---------- */
function rotulos(pdf, Q, area, extras, foto) {
  const k = Q.k ** .75, caixas = [], livre = (x, y, l, a, ang) => { const c = Math.abs(Math.cos(ang)), s = Math.abs(Math.sin(ang)), w = l * c + a * s + 1, h = l * s + a * c + 1, b = [x - w / 2, y - h / 2, x + w / 2, y + h / 2], q = Q.q; if (b[0] < q.x + 1 || b[1] < q.y + 1 || b[2] > q.x + q.l - 1 || b[3] > q.y + q.a - 1) return false; if (caixas.some(o => b[0] < o[2] && b[2] > o[0] && b[1] < o[3] && b[3] > o[1])) return false; caixas.push(b); return true; };
  const texto = (t, x, y, fonte, tam, cor, ang = 0) => { pdf.setFont(fonte); pdf.setFontSize(tam); const l = pdf.getTextWidth(t), a = tam * .3528 * .72; if (!livre(x, y, l, a, ang)) return false; const g = -ang * 180 / Math.PI, bx = x - Math.cos(ang) * l / 2 - Math.sin(ang) * a / 2, by = y - Math.sin(ang) * l / 2 + Math.cos(ang) * a / 2;
    pdf.setDrawColor('#FFFFFF'); pdf.setLineWidth(tam * .055); pdf.setLineJoin('round'); pdf.text(t, bx, by, { angle: g, renderingMode: 'stroke' }); pdf.setTextColor(cor); pdf.text(t, bx, by, { angle: g }); return true; };
  const D = Q.det || {}; for (const c of D.nomes === false ? [] : Q.ctx.cid) { const [x, y] = Q.folhaDe(Q.geo(c.geometry.type === 'Point' ? c.geometry.coordinates : c.geometry.coordinates[0])), q = Q.q; if (x < q.x || y < q.y || x > q.x + q.l || y > q.y + q.a) continue; const r = .75 * k; pdf.setFillColor('#FFFFFF'); pdf.setDrawColor(TINTA); pdf.setLineWidth(.25 * k); pdf.circle(x, y, r, 'FD'); pdf.setFillColor(TINTA); pdf.circle(x, y, r * .4, 'F'); caixas.push([x - r, y - r, x + r, y + r]); for (const d of [-2.4, 2.8]) if (texto(c.properties.nome || '', x, y + d * k, 'forte', 7.5 * k, TINTA)) break; }
  for (const e of extras) { const p = /Polygon/.test(e.geom.type) ? miolo(Q, e.geom, null) : pontoRotulo(Q, e.geom); if (p) texto(e.texto.length > 34 ? e.texto.slice(0, 33) + '…' : e.texto, ...Q.folhaDe(p), 'forte', 6 * k, e.cor); }
  const nomeArea = area.nome.split(',')[0].toLowerCase();
  for (const m of D.nomes === false || D.limites === false ? [] : Q.ctx.mun) { const n = m.properties.nome; if (!n || n.toLowerCase() === nomeArea) continue; const p = miolo(Q, m.geometry, area); if (p) texto(n.toUpperCase(), ...Q.folhaDe(p), 'texto', 6.5 * k, '#3E5153'); }
  // rios: o nome acompanha o trecho mais reto; rio comprido repete o nome
  const nomes = new Map(); for (const r of D.rios === false ? [] : Q.ctx.rios) { const n = r.properties.nome; if (!n) continue; const ls = r.geometry.type === 'LineString' ? [r.geometry.coordinates] : r.geometry.coordinates; for (const l of ls) (nomes.get(n) || nomes.set(n, []).get(n)).push(l.map(c => Q.folhaDe(Q.geo(c)))); }
  const comp = l => l.reduce((s, c, i) => i ? s + Math.hypot(c[0] - l[i - 1][0], c[1] - l[i - 1][1]) : 0, 0), ord = [...nomes].map(([n, ls]) => [n, ls.sort((a, b) => comp(b) - comp(a)), ls.reduce((s, l) => s + comp(l), 0)]).sort((a, b) => b[2] - a[2]);
  let total = 0; pdf.setFont('rio');
  for (const [n, ls, tam] of ord.slice(0, 30)) {
    pdf.setFont('rio'); pdf.setFontSize(6.8 * k); const L = pdf.getTextWidth(n) * 1.05, postos = []; if (tam < L * .8) continue;
    for (const l of ls.slice(0, 12)) { const T = comp(l); if (T < L * .7) continue; const em = d => { let s = 0; for (let i = 1; i < l.length; i++) { const q = Math.hypot(l[i][0] - l[i - 1][0], l[i][1] - l[i - 1][1]); if (s + q >= d) { const t = q ? (d - s) / q : 0; return [l[i - 1][0] + t * (l[i][0] - l[i - 1][0]), l[i - 1][1] + t * (l[i][1] - l[i - 1][1])]; } s += q; } return l[l.length - 1]; };
      for (let d = 0; d <= Math.max(0, T - L); d += Math.max(2, L / 3)) { const a = em(d), b = em(Math.min(T, d + L)), corda = Math.hypot(b[0] - a[0], b[1] - a[1]); const meio = em(d + Math.min(T - d, L) / 2); postos.push({ r: corda / L, a, b, meio }); } }
    postos.sort((a, b) => b.r - a.r); const feitos = []; for (const p of postos.slice(0, 25)) { if (p.r < .6 || feitos.length >= (tam > 160 * k ? 2 : 1)) break; if (feitos.some(f => Math.hypot(f[0] - p.meio[0], f[1] - p.meio[1]) < 60 * k)) continue; let g = Math.atan2(p.b[1] - p.a[1], p.b[0] - p.a[0]); if (g > Math.PI / 2) g -= Math.PI; if (g <= -Math.PI / 2) g += Math.PI; const f = 1.7 * k; if (texto(n, p.meio[0] + Math.sin(g) * f, p.meio[1] - Math.cos(g) * f, 'rio', 6.8 * k, foto ? '#0F4F8A' : '#1F66A3', g)) { feitos.push(p.meio); total++; } }
    if (total > 18) break;
  }
}
function pontoRotulo(Q, g) { // ponto: logo acima; linha: no meio do trecho mais longo
  if (/Point/.test(g.type)) { const [x, y] = Q.geo(g.type === 'Point' ? g.coordinates : g.coordinates[0]); return x < 0 || y < 0 || x > Q.w || y > Q.h ? null : [x, y - mmPx(Q, 2.4)]; }
  const ls = g.type === 'LineString' ? [g.coordinates] : g.type === 'MultiLineString' ? g.coordinates : []; if (!ls.length) return null; const l = ls.reduce((a, b) => b.length > a.length ? b : a), [x, y] = Q.geo(l[Math.floor(l.length / 2)]); return x < 0 || y < 0 || x > Q.w || y > Q.h ? null : [x, y];
}
function miolo(Q, geom, fora) { // ponto bem dentro do polígono visível e fora da área principal
  const ps = geom.type === 'Polygon' ? [geom.coordinates] : geom.type === 'MultiPolygon' ? geom.coordinates : []; let m = null;
  for (const p of ps) { const a = p[0].map(c => Q.geo(c)); let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity; for (const [x, y] of a) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); } x0 = Math.max(0, x0); y0 = Math.max(0, y0); x1 = Math.min(Q.w, x1); y1 = Math.min(Q.h, y1); if (x1 <= x0 || y1 <= y0) continue; const N = 14, ok = [];
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const x = x0 + (i + .5) * (x1 - x0) / N, y = y0 + (j + .5) * (y1 - y0) / N; ok.push(dentroAnel(a, x, y) && !(fora && Q.dentroPx(Math.floor(x), Math.floor(y))) ? 1 : 0); }
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { if (!ok[j * N + i]) continue; const corre = (dx, dy) => { let n = 0, a = i + dx, b = j + dy; while (a >= 0 && b >= 0 && a < N && b < N && ok[b * N + a]) { n++; a += dx; b += dy; } return n; }, h = Math.min(corre(1, 0), corre(-1, 0)) + .5, v = Math.min(corre(0, 1), corre(0, -1)) + .5, nota = Math.min(h * (x1 - x0) / N / 3, v * (y1 - y0) / N); if (!m || nota > m.n) m = { n: nota, p: [x0 + (i + .5) * (x1 - x0) / N, y0 + (j + .5) * (y1 - y0) / N] }; } }
  return m && m.n > mmPx(Q, 1.2) ? m.p : null;
}

/* ---------- Montagem da folha ---------- */
function novoPdf(Q) {
  const R = GH.RECURSOS_MAPA, pdf = new jspdf.jsPDF({ orientation: Q.deitada ? 'landscape' : 'portrait', unit: 'mm', format: [Q.W, Q.H], compress: true, putOnlyUsedFonts: true });
  for (const [n, b] of Object.entries(R.fontes)) { pdf.addFileToVFS(n + '.ttf', b); pdf.addFont(n + '.ttf', n, 'normal'); } return pdf;
}
function grade(pdf, Q) { // coordenadas UTM na borda
  const q = Q.q, k = Q.k ** .75, passo = agradavel((Q.ux1 - Q.ux0) / 5), s = 1.6 * k; pdf.setFont('texto'); pdf.setFontSize(5.8 * k); pdf.setTextColor(CINZA); pdf.setDrawColor(TINTA); pdf.setLineWidth(.15 * k);
  for (let x = Math.ceil(Q.ux0 / passo) * passo; x < Q.ux1; x += passo) { const X = q.x + (x - Q.ux0) / Q.mm; if (X < q.x + 8 * k || X > q.x + q.l - 8 * k) continue; pdf.line(X, q.y, X, q.y - s * .6); pdf.line(X, q.y + q.a, X, q.y + q.a + s * .6); pdf.text(num(x) + ' E', X, q.y - s, { align: 'center' }); pdf.text(num(x) + ' E', X, q.y + q.a + s * 2.1, { align: 'center' }); for (let y = Math.ceil(Q.uy0 / passo) * passo; y < Q.uy1; y += passo) { const Y = q.y + (Q.uy1 - y) / Q.mm, c = 1.1 * k; if (Y < q.y + c || Y > q.y + q.a - c) continue; pdf.line(X - c, Y, X + c, Y); pdf.line(X, Y - c, X, Y + c); } }
  for (let y = Math.ceil(Q.uy0 / passo) * passo; y < Q.uy1; y += passo) { const Y = q.y + (Q.uy1 - y) / Q.mm, t = num(y) + ' N', l = pdf.getTextWidth(t) / 2; if (Y < q.y + 10 * k || Y > q.y + q.a - 10 * k) continue; pdf.line(q.x, Y, q.x - s * .6, Y); pdf.line(q.x + q.l, Y, q.x + q.l + s * .6, Y); pdf.text(t, q.x - s, Y + l, { angle: 90 }); pdf.text(t, q.x + q.l + s * 2.1, Y + l, { angle: 90 }); }
}
function norte(pdf, x, y, r, INK = TINTA) { // norte da quadrícula, com N S L O
  pdf.setLineWidth(r * .03); for (const [a, c1, c2] of [[45, '#C9D6D5', '#E9EFEE'], [135, '#C9D6D5', '#E9EFEE'], [225, '#C9D6D5', '#E9EFEE'], [315, '#C9D6D5', '#E9EFEE'], [90, INK, '#7E9A9B'], [180, INK, '#7E9A9B'], [270, INK, '#7E9A9B'], [0, VERM, '#F0A3A5']]) { const g = a * Math.PI / 180, R = a % 90 ? r * .5 : r * .78, d = r * .16, P = (q, w) => [x + Math.sin(g + q) * w, y - Math.cos(g + q) * w], t = P(0, R), e = P(-Math.PI / 4, d * 1.2), f = P(Math.PI / 4, d * 1.2); pdf.setFillColor(c1); pdf.triangle(x, y, ...t, ...e, 'F'); pdf.setFillColor(c2); pdf.triangle(x, y, ...t, ...f, 'F'); }
  pdf.setFont('titulo'); pdf.setFontSize(r * 1.05); pdf.setTextColor(INK); const h = r * .13; pdf.text('N', x, y - r * .84, { align: 'center' }); pdf.text('S', x, y + r * .84 + h * 2, { align: 'center' }); pdf.text(GH.EN ? 'E' : 'L', x + r * .95, y + h, { align: 'center' }); pdf.text(GH.EN ? 'W' : 'O', x - r * .95, y + h, { align: 'center' });
}
function escalaGrafica(pdf, Q, x, y, larg, INK = TINTA) {
  const us = GH.unidade === 'us', k = Q.k ** .8, mi = us && larg * .93 * Q.mm / 4 > 400, un = us ? (mi ? 1609.344 : .3048) : 1, seg = agradavelBaixo(larg * .93 * Q.mm / 4 / un), l = seg * un / Q.mm, km = !us && seg >= 1000, h = 1.5 * k; pdf.setDrawColor(INK); pdf.setLineWidth(.2 * k);
  for (let i = 0; i < 4; i++) { pdf.setFillColor(i % 2 ? '#FFFFFF' : INK); pdf.rect(x + i * l, y, l, h, 'FD'); }
  pdf.setFont('texto'); pdf.setFontSize(6 * k); pdf.setTextColor(INK); for (let i = 0; i <= 4; i++) pdf.text(num(i * seg / (km ? 1000 : 1), 2) + (i === 4 ? (mi ? ' mi' : us ? ' ft' : km ? ' km' : ' m') : ''), x + i * l, y - .9 * k, { align: i ? 'center' : 'left' }); return y + h;
}
const agradavelBaixo = v => { const e = 10 ** Math.floor(Math.log10(v)); return [5, 2.5, 2, 1].map(q => q * e).find(q => q <= v * 1.001); };
/* Fora do Brasil: país e vizinhos, ou país e estado (EUA, Canadá e Austrália), com a área em vermelho. */
function localizacaoMundo(pdf, Q, area, x, y, l, a) {
  const pais = GH.PAISES.find(p => p[0] === area.pais); if (!pais) return false;
  const cx = (area.bbox[0] + area.bbox[2]) / 2, cy = (area.bbox[1] + area.bbox[3]) / 2, cxs = ps => ps.map(p => { let b = [180, 90, -180, -90]; for (const [q, w] of p[0]) b = [Math.min(b[0], q), Math.min(b[1], w), Math.max(b[2], q), Math.max(b[3], w)]; return b; }), folga = (a, b) => Math.max(0, a[0] - b[2], b[0] - a[2], a[1] - b[3], b[1] - a[3]);
  const principal = ps => { const bs = cxs(ps), g = [cx, cy, cx, cy]; let i = 0; bs.forEach((b, k) => { if (folga(b, g) < folga(bs[i], g)) i = k; }); let c = bs[i]; for (let n = 0; n < 3; n++) for (const b of bs) if (folga(b, c) < 2.5) c = [Math.min(b[0], c[0]), Math.min(b[1], c[1]), Math.max(b[2], c[2]), Math.max(b[3], c[3])]; return c; }; // sem ilhas e partes distantes
  const est = GH.ESTADOS.filter(e => e[0] === area.pais), bp = principal(pais[1]);
  const uf = est.length && est.map(e => [e, GH.dentroGeo({ type: 'MultiPolygon', coordinates: e[2] }, cx, cy)]).find(e => e[1]), f = (b, q) => { const d = Math.max(b[2] - b[0], b[3] - b[1], .3) * q; return [b[0] - d, b[1] - d, b[2] + d, b[3] + d]; };
  const pinta = (itens, b, X, L) => { const c = Math.cos((b[1] + b[3]) / 2 * Math.PI / 180), s = Math.min(L / ((b[2] - b[0]) * c), a / (b[3] - b[1])), dx = (L / s / c - (b[2] - b[0])) / 2, dy = (a / s - (b[3] - b[1])) / 2, B = [b[0] - dx, b[1] - dy, b[2] + dx, b[3] + dy], P = ([q, w]) => [X + (q - B[0]) * c * s, y + (B[3] - w) * s], q = [[[B[0], B[1]], [B[2], B[1]], [B[2], B[3]], [B[0], B[3]], [B[0], B[1]]]]; pdf.setLineWidth(.12 * Q.k);
    for (const [ps, cor] of itens) for (const p of ps) { let r; try { r = polygonClipping.intersection([p[0]], q); } catch { continue; } for (const g of r) { const t = g[0].map(P); pdf.setFillColor(cor); pdf.setDrawColor('#FFFFFF'); pdf.lines(t.slice(1).map((v, i) => [v[0] - t[i][0], v[1] - t[i][1]]), ...t[0], [1, 1], 'FD', true); } } return P; };
  const claro = '#DDE5E4', L1 = l * .46, L2 = l * .48;
  if (uf) pinta(est.map(e => [e[2], e === uf[0] ? VERM : claro]), bp, x, L1); else pinta([...GH.PAISES.filter(p => p !== pais).map(p => [p[1], claro]), [pais[1], VERM]], f(bp, .45), x, L1);
  const P = uf ? pinta([[uf[0][2], claro]], f(principal(uf[0][2]), .03), x + l * .52, L2) : pinta([[pais[1], claro]], f(bp, .03), x + l * .52, L2);
  marcaArea(pdf, Q, area, P); return true;
}
function localizacao(pdf, Q, area, x, y, l, a) { // Brasil e estado, com a área em vermelho
  if (area.regiao !== 'brasil') return localizacaoMundo(pdf, Q, area, x, y, l, a);
  const U = GH.RECURSOS_MAPA.ufs, uf = ufDe(area); if (!uf) return false;
  const quadro = (lista, X, L, destaque) => { let b = [180, 90, -180, -90]; for (const u of lista) for (const p of u[1]) for (const [q, w] of p[0]) b = [Math.min(b[0], q), Math.min(b[1], w), Math.max(b[2], q), Math.max(b[3], w)]; if (b[2] > -34 && lista.length > 1) b[2] = -34.7; const c = Math.cos((b[1] + b[3]) / 2 * Math.PI / 180), s = Math.min(L / ((b[2] - b[0]) * c), a / (b[3] - b[1])), ox = X + (L - (b[2] - b[0]) * c * s) / 2, oy = y + (a - (b[3] - b[1]) * s) / 2, P = ([q, w]) => [ox + (q - b[0]) * c * s, oy + (b[3] - w) * s];
    pdf.setLineWidth(.12 * Q.k); for (const u of lista) for (const p of u[1]) { if (p[0].every(([q]) => q > b[2])) continue; const t = p[0].map(P); pdf.setFillColor(destaque && u === uf ? VERM : '#DDE5E4'); pdf.setDrawColor('#FFFFFF'); pdf.lines(t.slice(1).map((v, i) => [v[0] - t[i][0], v[1] - t[i][1]]), ...t[0], [1, 1], 'FD', true); } return P; };
  quadro(U, x, l * .46, true); const P = quadro([uf], x + l * .52, l * .48, false); marcaArea(pdf, Q, area, P); return uf[0];
}
/* Estados do Brasil numa caixa (X, Y, L, A): enquadra "lista" e pinta "todos" (recortados na caixa) com a cor de cada um. Devolve lon/lat -> mm. */
function mapaUfs(pdf, Q, lista, todos, X, Y, L, A, cor) {
  let b = [180, 90, -180, -90]; for (const u of lista) for (const p of u[1]) for (const [q, w] of p[0]) b = [Math.min(b[0], q), Math.min(b[1], w), Math.max(b[2], q), Math.max(b[3], w)]; if (b[2] > -34 && lista.length > 1) b[2] = -34.7;
  const d = lista.length > 1 ? 0 : Math.max(b[2] - b[0], b[3] - b[1]) * .06; b = [b[0] - d, b[1] - d, b[2] + d, b[3] + d];
  const c = Math.cos((b[1] + b[3]) / 2 * Math.PI / 180), s = Math.min(L / ((b[2] - b[0]) * c), A / (b[3] - b[1])), ox = X + (L - (b[2] - b[0]) * c * s) / 2, oy = Y + (A - (b[3] - b[1]) * s) / 2, P = ([q, w]) => [ox + (q - b[0]) * c * s, oy + (b[3] - w) * s];
  pdf.saveGraphicsState(); pdf.rect(X, Y, L, A, null); pdf.clip(); pdf.discardPath(); pdf.setLineWidth(.12 * Q.k);
  for (const u of todos) for (const p of u[1]) { if (lista.length > 1 && p[0].every(([q]) => q > b[2])) continue; const t = p[0].map(P); pdf.setFillColor(cor(u)); pdf.setDrawColor('#FFFFFF'); pdf.lines(t.slice(1).map((v, i) => [v[0] - t[i][0], v[1] - t[i][1]]), ...t[0], [1, 1], 'FD', true); }
  pdf.restoreGraphicsState(); return P;
}
const cinzaHex = c => { if (typeof c !== 'string' || !/^#[0-9a-f]{6}$/i.test(c)) return c; const [r, g, b] = [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)), l = Math.round(.3 * r + .59 * g + .11 * b).toString(16).padStart(2, '0'); return '#' + l + l + l; };
function marcaArea(pdf, Q, area, P) {
  const [ax, ay] = P([area.bbox[0], area.bbox[3]]), [bx, by] = P([area.bbox[2], area.bbox[1]]), r = .9 * Q.k; pdf.setFillColor(VERM); pdf.setDrawColor('#FFFFFF');
  if (bx - ax < 2 * r && by - ay < 2 * r) pdf.circle((ax + bx) / 2, (ay + by) / 2, r, 'FD'); else for (const p of area.multi) { const pas = Math.max(1, Math.floor(p[0].length / 400)), t = p[0].filter((_, i) => i % pas === 0).map(P); if (t.length > 2) pdf.lines(t.slice(1).map((v, i) => [v[0] - t[i][0], v[1] - t[i][1]]), ...t[0], [1, 1], 'F', true); }
}
/* Convergência meridiana e declinação magnética no centro do mapa (Decreto 89.817/1984, art. 15; modelo WMM2025). */
function nortes(Q, itens) {
  const [lon, lat] = Q.prj.inverse([(Q.ux0 + Q.ux1) / 2, (Q.uy0 + Q.uy1) / 2]), R = Math.PI / 180, fz = parseInt(GH.fusoDe(Q.epsg).fuso) * 6 - 183, hoje = new Date(), daqui = new Date(hoje.getTime() + 365.25 * 864e5), fr = [];
  const gms = v => { let m = Math.round(Math.abs(v) * 60); return Math.floor(m / 60) + '°' + String(m % 60).padStart(2, '0') + "'"; }, lado = v => v < 0 ? (GH.EN ? 'W' : 'O') : (GH.EN ? 'E' : 'L');
  if (itens.includes('convergencia_meridiana')) { const c = Math.atan(Math.tan((lon - fz) * R) * Math.sin(lat * R)) / R; fr.push(T`Convergência meridiana no centro: ${(c < 0 ? '-' : '+') + gms(c)}.`); }
  if (itens.includes('declinacao_magnetica')) { const d = declinacaoWMM(lon, lat, hoje), v = declinacaoWMM(lon, lat, daqui) - d; fr.push(itens.includes('variacao_anual') ? T`Declinação magnética em ${hoje.getFullYear()}: ${gms(d) + ' ' + lado(d)}, varia ${gms(v) + ' ' + lado(v)} por ano (WMM2025).` : T`Declinação magnética em ${hoje.getFullYear()}: ${gms(d) + ' ' + lado(d)} (WMM2025).`); }
  return fr.join(' ');
}

/* Estilos de layout: cada um é uma composição diferente da folha (onde ficam mapa, título, legenda,
   escala, localização e carimbo), inspirada nas referências da GEO HORUS (prancha A3 com painel ao lado,
   prancha de projeto com carimbo, figura numerada de laudo e artigo, pôster com número-chave e mapa
   limpo para o cliente). A pessoa ainda pode ligar e desligar cada item e escolher paisagem ou retrato. */
GH.ESTILOS_LAYOUT = {
  tecnico: { nome: 'Prancha técnica (painel ao lado)', desc: 'Padrão GEO HORUS: mapa grande e um painel ao lado com título, localização, legenda, escala, rosa e fontes. Para laudo, CAR e licenciamento.', comp: 'painel', faixa: TINTA, titulo: 15, inclui: { grade: true, localizacao: true, legenda: true, escala: true, norte: true, fontes: true, numeros: true } },
  prancha: { nome: 'Prancha de projeto (carimbo embaixo)', desc: 'Moldura dupla, mapa em cima e uma faixa embaixo com legenda, localização, escala e o carimbo do projeto (título, elaborado por, data, escala e folha).', comp: 'carimbo', moldura: true, titulo: 12, inclui: { grade: true, localizacao: true, legenda: true, escala: true, norte: true, fontes: true, numeros: true } },
  cientifico: { nome: 'Figura de artigo, TCC ou laudo', desc: 'O mapa ocupa a folha; legenda, escala, norte e localização ficam em quadros dentro dele, e a legenda da figura vai embaixo (Figura 1 – título; fonte), em letra com serifa e preto.', comp: 'figura', tinta: '#111111', destaque: '#111111', serifa: true, titulo: 10, inclui: { grade: true, localizacao: true, legenda: true, escala: true, norte: true, fontes: true, numeros: false } },
  apresentacao: { nome: 'Pôster e apresentação', desc: 'Faixa de título bem grande no alto, mapa no meio e um rodapé com a legenda e os números da área em destaque.', comp: 'poster', faixa: '#0F3D2E', titulo: 24, inclui: { grade: false, localizacao: true, legenda: true, escala: true, norte: true, fontes: true, numeros: true } },
  localizacao: { nome: 'Localização da área de estudo (a, b, c)', desc: 'A "Figura 1" de artigo, TCC e dissertação: (a) Brasil com o estado, (b) o estado com a área e (c) o mapa do dado, ligados por linhas. Nada fica por cima do mapa.', comp: 'localizacao', titulo: 10, inclui: { grade: true, localizacao: true, legenda: true, escala: true, norte: true, fontes: true, numeros: false } },
  paineis: { nome: 'Vários mapas numa folha (a, b, c, d)', desc: 'Todos os temas baixados da área lado a lado, na mesma escala, cada um com a sua legenda. Para artigo, relatório e para comparar.', comp: 'paineis', titulo: 13, inclui: { grade: false, localizacao: true, legenda: true, escala: true, norte: true, fontes: true, numeros: false } },
  grafico: { nome: 'Relatório com gráfico de barras', desc: 'O mapa e, ao lado, quanto tem de cada classe num gráfico de barras, em hectares e %. Para relatório, prefeitura, cliente e público geral.', comp: 'grafico', faixa: TINTA, titulo: 15, inclui: { grade: false, localizacao: true, legenda: true, escala: true, norte: true, fontes: true, numeros: true } },
  pb: { nome: 'Preto e branco (revista e impressora comum)', desc: 'Tons de cinza e traço preto: sai igual na impressora comum e nas revistas que cobram pela cor. Fica melhor com o fundo branco ou de relevo.', comp: 'figura', tinta: '#000000', destaque: '#000000', cinza: true, titulo: 10, inclui: { grade: true, localizacao: false, legenda: true, escala: true, norte: true, fontes: true, numeros: false } },
  social: { nome: 'Post para Instagram e LinkedIn (4:5)', desc: 'Formato de post em pé (4:5): título grande, o mapa, o número principal da área e a marca pequena. Salve como imagem (PNG).', comp: 'social', faixa: '#0F3D2E', titulo: 22, inclui: { grade: false, localizacao: false, legenda: true, escala: true, norte: false, fontes: false, numeros: true } },
  simples: { nome: 'Mapa cheio (WhatsApp e cliente)', desc: 'O mapa ocupa a folha inteira, de ponta a ponta; título, legenda e escala ficam em quadros pequenos por cima. Sem grade, leitura rápida.', comp: 'cheio', titulo: 15, inclui: { grade: false, localizacao: false, legenda: true, escala: true, norte: true, fontes: false, numeros: false } }
};
GH.ITENS_LAYOUT = [['grade', 'Grade de coordenadas'], ['localizacao', 'Mapa de localização'], ['legenda', 'Legenda'], ['escala', 'Escala'], ['norte', 'Norte'], ['fontes', 'Fontes e notas técnicas'], ['numeros', 'Área e % de cada classe na legenda']];
GH.ORIENTACOES = [['auto', 'Automática (a que deixa o mapa maior)'], ['paisagem', 'Paisagem (deitada)'], ['retrato', 'Retrato (em pé)']];
const layoutDe = l => { const S = GH.ESTILOS_LAYOUT[(l && l.estilo) || 'tecnico'] || GH.ESTILOS_LAYOUT.tecnico; return { S, inc: { ...S.inclui, ...((l && l.inclui) || {}) } }; };
/* Onde fica o mapa na folha, para cada composição (mm; k = tamanho da folha em relação ao A4).
   "enche" é quanto do quadro a área ocupa: menos quando há quadros por cima do mapa. */
function geometria(comp, deitada, W, H, k, m, grade, n) {
  const e = grade ? 5 * k : 1.5 * k;
  // Figura 1 de artigo: (a) Brasil e (b) estado numa coluna à esquerda (deitada) ou numa linha no alto (em pé); (c) mapa
  if (comp === 'localizacao') { const c = 18 * k, g = 7 * k; if (deitada) { const lc = (W - 2 * m) * .3; return { q: { x: m + lc + g, y: m + e, l: W - 2 * m - lc - g - e, a: H - 2 * m - 2 * e - c }, enche: .9 }; } const top = (H - 2 * m) * .21, band = (H - 2 * m) * .15; return { q: { x: m + e, y: m + top + g, l: W - 2 * m - 2 * e, a: H - 2 * m - top - g - 2 * e - band - c }, enche: .9 }; }
  // relatório com gráfico: coluna à direita (deitada) ou faixa embaixo (em pé) com título, número-chave e barras
  if (comp === 'grafico') { if (deitada) { const lc = (W - 2 * m) * .37; return { q: { x: m + e, y: m + e, l: W - 2 * m - lc - 2 * e - 5 * k, a: H - 2 * m - 2 * e }, enche: .92 }; } const band = (H - 2 * m) * .38; return { q: { x: m + e, y: m + e, l: W - 2 * m - 2 * e, a: H - 2 * m - 2 * e - band }, enche: .92 }; }
  // post 4:5: faixa de título no alto e números embaixo
  if (comp === 'social') { const t = 42 * k, r = 54 * k; return { q: { x: m, y: m + t, l: W - 2 * m, a: H - 2 * m - t - r }, enche: .9 }; }
  // vários mapas numa folha: grade de até 6 painéis por página, cada um com rótulo em cima e legenda embaixo
  if (comp === 'paineis') {
    const N = Math.min(6, Math.max(1, n || 4)), [cols, rows] = deitada ? (N === 1 ? [1, 1] : N === 2 ? [2, 1] : N === 3 ? [3, 1] : N === 4 ? [2, 2] : [3, 2]) : (N === 1 ? [1, 1] : N === 2 ? [1, 2] : N === 3 ? [1, 3] : N === 4 ? [2, 2] : [2, 3]);
    const top = 15 * k, bot = 30 * k, g = 6 * k, cw = (W - 2 * m - (cols - 1) * g) / cols, ch = (H - 2 * m - top - bot - (rows - 1) * g) / rows, lab = 5.5 * k, leg = Math.max(17 * k, ch * .27), ma = ch - lab - leg, celulas = [];
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) celulas.push({ x: m + c * (cw + g), y: m + top + r * (ch + g) + lab });
    return { q: { x: celulas[0].x, y: celulas[0].y, l: cw, a: ma }, enche: .9, celulas, cel: { leg, lab } };
  }
  if (comp === 'carimbo') { const z = (deitada ? 47 : 64) * k, d = 2.2 * k; return { q: { x: m + e + d, y: m + e + d, l: W - 2 * m - 2 * e - 2 * d, a: H - 2 * m - 2 * e - 2 * d - z }, enche: .93 }; }
  // REGRA (Paulo, 29/12): nenhum quadro pode cobrir a área. Nas composições com quadros por cima do mapa, a área
  // fica dentro de uma "janela livre" (frações do quadro) e os quadros só vão para fora dela.
  if (comp === 'figura') { const c = 15 * k; return { q: { x: m + e, y: m + e, l: W - 2 * m - 2 * e, a: H - 2 * m - 2 * e - c }, enche: .94, livre: [0, 0, 1, deitada ? .68 : .7] }; }
  if (comp === 'poster') { const t = 26 * k, r = (deitada ? 34 : 50) * k; return { q: { x: m, y: m + t + 3 * k, l: W - 2 * m, a: H - 2 * m - t - r - 6 * k }, enche: .9 }; }
  if (comp === 'cheio') { const b = m * .6; return { q: { x: b, y: b, l: W - 2 * b, a: H - 2 * b }, enche: .94, livre: deitada ? [.33, 0, 1, 1] : [0, .15, 1, .7] }; }
  const pn = LARG_PAINEL * k, pa = ALT_PAINEL * k; // painel ao lado (paisagem) ou embaixo (retrato)
  return { q: deitada ? { x: m + e, y: m + e, l: W - 2 * m - 2 * e - pn, a: H - 2 * m - 2 * e } : { x: m + e, y: m + e, l: W - 2 * m - 2 * e, a: H - 2 * m - 2 * e - pa }, enche: .93 };
}

function folhaPdf(Q, area, m, legenda, imgUrl, op, extras) {
  // "vários mapas numa folha": cada mapa entra num painel da mesma folha (op.alvo guarda a folha entre um mapa e outro)
  const A = op.alvo, P6 = Q.celulas ? Q.celulas.length : 1, ci = A ? A.i % P6 : 0; if (A && Q.celulas) { if (!A.pdf) A.pdf = novoPdf(Q); else if (ci === 0) A.pdf.addPage([Q.W, Q.H], Q.deitada ? 'landscape' : 'portrait'); Q.q.x = Q.celulas[ci].x; Q.q.y = Q.celulas[ci].y; }
  const pdf = A && Q.celulas ? A.pdf : novoPdf(Q), k = Q.k, q = Q.q, hoje = GH.data(new Date()), est = m.est, pd = op.padrao, { S, inc } = layoutDe(op.layout), INK = S.tinta || TINTA, DEST = S.destaque || VERM; pdf.setProperties({ title: T(est.titulo) + ' - ' + area.nome, creator: 'geohorus.com' });
  // fontes da marca (Oswald e Nunito Sans) ou serifada (Times) na figura de artigo
  const FONTE = S.serifa ? { titulo: ['times', 'bold'], texto: ['times', 'normal'], forte: ['times', 'bold'] } : { titulo: ['titulo', 'normal'], texto: ['texto', 'normal'], forte: ['forte', 'normal'] };
  const fonte = f => { const [n, s] = FONTE[f] || [f, 'normal']; pdf.setFont(n, s); };
  const t = (s, x, y, f, tam, cor, o) => { fonte(f); pdf.setFontSize(tam * k); pdf.setTextColor(cor || INK); pdf.text(s, x, y, o); };
  const quebra = (s, l, f, tam) => { fonte(f); pdf.setFontSize(tam * k); return pdf.splitTextToSize(s, l); }, sub = (s, x, y, cor) => { t(s, x, y, 'titulo', 8.2, cor || INK); return y + 3.6 * k; };
  const caixa = (x, y, l, a) => { pdf.setFillColor('#FFFFFF'); pdf.setDrawColor(S.serifa ? '#111111' : '#9AA8A8'); pdf.setLineWidth(.2 * k); pdf.rect(x, y, l, a, 'FD'); };
  const autor = (op.autor || '').trim().slice(0, 60), comp = S.comp || 'painel';
  // corpo do mapa, rótulos, grade e moldura do mapa
  pdf.addImage(imgUrl, 'JPEG', q.x, q.y, q.l, q.a, undefined, 'FAST'); rotulos(pdf, Q, area, extras, est.tipo === 'foto'); if (inc.grade) grade(pdf, Q); pdf.setDrawColor(INK); pdf.setLineWidth((S.tinta ? .25 : .35) * k); pdf.rect(q.x, q.y, q.l, q.a);
  if (S.moldura) { const m0 = Q.m; pdf.setDrawColor(INK); pdf.setLineWidth(.6 * k); pdf.rect(m0 * .45, m0 * .45, Q.W - m0 * .9, Q.H - m0 * .9); pdf.setLineWidth(.15 * k); pdf.rect(m0 * .45 + 1.2 * k, m0 * .45 + 1.2 * k, Q.W - m0 * .9 - 2.4 * k, Q.H - m0 * .9 - 2.4 * k); }

  // ---------- conteúdo comum: fontes, notas e itens da legenda ----------
  const z = GH.fusoDe(Q.epsg), fonteDado = m.tipo === 'geral' ? [...new Set(m.fontes.map(p => p.f.orgao))].map(o => o + ' (' + m.fontes.filter(p => p.f.orgao === o).map(p => (GH.tracoVetor(p.f.id, pd) || { nome: p.f.nome.split(' – ')[0] }).nome.toLowerCase()).join(', ') + ')').join('; ') + '.' : `${m.f.orgao}: ${(m.f.titulo || m.f.nome).replace(/\s*\([^)]*(escolha|ajustes)[^)]*\)/g, '')}.`;
  const sentinel = !!(m.f && m.data && /sentinel/i.test(m.f.nome + m.f.colecao + (m.f.titulo || '')));
  const ctx = []; if (sentinel) ctx.push(T`Contém dados Copernicus Sentinel modificados, ${m.data.match(/\d{4}/)[0]}.`); if (Q.ctx.cita) ctx.push(Q.ctx.cita); for (const c of op.citaFundo || []) ctx.push(c);
  if (op.meus && op.meus.length) ctx.push(T`Camadas adicionadas por quem fez o mapa: ${op.meus.map(c => c.nome).join(', ')}.`);
  // Dado de escala pequena num mapa de detalhe (ex.: vegetação do IBGE 1:250.000 num imóvel a 1:10.000): avisa o limite.
  const escDado = Math.max(0, ...(m.tipo === 'geral' ? m.fontes.map(p => escalaDoDado(p.f)) : m.f ? [escalaDoDado(m.f)] : []));
  if (escDado >= 5 * Q.esc) ctx.push(T`Dado feito na escala 1:${num(escDado)}: manchas pequenas, matas estreitas e beiras de rio não aparecem nesta escala. Para o imóvel, confira na imagem de satélite e em campo.`);
  const el = pd.elementos, aviso = T('Mapa automático e ilustrativo: não substitui peça técnica assinada por profissional habilitado.');
  // "Fontes e notas" desligado: fica só a fonte do dado e os créditos (licenças pedem) e o aviso de mapa ilustrativo
  const notas = (inc.fontes ? [T`Projeção UTM, fuso ${z.fuso}, ${z.datum}, EPSG ${Q.epsg}.` + (nortes(Q, el) ? ' ' + nortes(Q, el) : ''), T`Fonte: ${fonteDado}`, est.norma, ...ctx, el.includes('aviso_exatidao') ? T('Sem classificação de exatidão (PEC, Decreto 89.817/1984).') : '', aviso] : [T`Fonte: ${fonteDado}`, ...ctx.filter(c => /Copernicus|EOX|OpenStreetMap|IBGE/.test(c)).slice(0, 2), aviso]).filter(Boolean);
  const contorno = { forma: 'contorno', cor: Q.corArea, nome: T('Limite da área') };
  const its = [...legenda, contorno, ...(m.vias ? [{ forma: 'linha', cor: GH.tracoBase(pd, 'rodovia'), nome: T('Estradas principais') }] : []), ...(m.ruas ? [{ forma: 'linha', cor: '#9AA3A3', nome: T('Ruas e caminhos') }] : []), ...(m.temRios && !legenda.some(i => i.nome === T('Rios e córregos')) ? [{ forma: 'linha', cor: GH.tracoBase(pd, 'agua_linha'), nome: T('Rios e córregos') }] : []), ...(m.lagos ? [{ forma: 'area', cor: GH.tracoBase(pd, 'agua_area'), nome: T('Lagos e mar') }] : []), ...(m.temLimites ? [{ forma: 'tracejado', cor: Q.corLimite, nome: T(Q.ctx.brasil ? 'Limite de município' : 'Limite administrativo') }] : []), ...(op.meusLegenda || [])].map(i => inc.numeros ? i : { ...i, ha: 0, txt: i.ha ? '' : i.txt }), tot = Math.max(area.ha, legenda.reduce((s, i) => s + (i.ha || 0), 0));
  if (S.cinza) for (const i of its) i.cor = cinzaHex(i.cor); // preto e branco: amostras da legenda em tons de cinza
  const subtitulo = () => [area.nome, GH.areaTxt(area.ha), m.data ? GH.dataMapa(m.f.id, m.data) : ''].filter(Boolean);

  // ---------- blocos que as composições usam ----------
  // legenda em 1 ou mais colunas; diminui a letra até caber; desenhar=false só mede a altura
  const legendaEm = (x, y0, l, fim, cols = 1, tamMax = 8, desenhar = true, cor = INK) => {
    if (!inc.legenda || !its.length) return y0; const gap = 4 * k, lc = (l - (cols - 1) * gap) / cols, comHa = its.some(i => i.ha);
    let y1 = y0; if (comHa) y1 += 3 * k;
    const medir = tam => its.map(i => quebra(i.nome, lc - (i.ha ? 7.4 + 3.45 * tam : i.txt ? 7.4 + 2.4 * tam : 8) * k, 'texto', tam));
    const encaixa = (lin, tam) => { let c = 0, y = y1, fundo = y1; const pos = []; for (let i = 0; i < its.length; i++) { const h = lin[i].length * tam * .43 * k; if (y + h > fim && y > y1) { c++; y = y1; } if (c >= cols) return { pos, cabe: false, fundo }; pos.push([x + c * (lc + gap), y]); y += h + 1.3 * k; fundo = Math.max(fundo, y); } return { pos, cabe: true, fundo }; };
    let tam = tamMax, lin, r; for (; ; tam -= .4) { lin = medir(tam); r = encaixa(lin, tam); if (r.cabe || tam < 5) break; }
    // cabeçalho "Área e % do total" só nas colunas que têm número
    if (desenhar && comHa) for (let c = 0; c < cols; c++) { const cx0 = x + c * (lc + gap); if (r.pos.some(([px], i) => its[i].ha && Math.abs(px - cx0) < 1e-6)) t(T('Área e % do total'), cx0 + lc, y0 + .2 * k, 'texto', 5.8, CINZA, { align: 'right' }); }
    if (desenhar) r.pos.forEach(([px, py], i) => { const it = its[i], my = py + tam * .2 * k; amostra(pdf, it, px, my - 1.35 * k, 5.4 * k, 2.7 * k, k); t(lin[i], px + 7.4 * k, py + tam * .33 * k, 'texto', tam, cor, { lineHeightFactor: 1.22 });
      if (it.ha) { t(GH.unidade === 'us' ? num(it.ha * 2.4710538, it.ha < 40 ? 1 : 0) + ' ac' : num(it.ha, it.ha < 100 ? 1 : 0) + ' ha', px + lc - 1.23 * tam * k, py + tam * .33 * k, 'forte', tam, cor, { align: 'right' }); t(it.ha / tot < .0005 ? '<' + num(.1, 1) + '%' : num(100 * it.ha / tot, it.ha / tot < .1 ? 1 : 0) + '%', px + lc, py + tam * .33 * k, 'texto', tam, CINZA, { align: 'right' }); } else if (it.txt) t(it.txt, px + lc, py + tam * .33 * k, 'forte', tam, cor, { align: 'right' }); });
    if (desenhar && est.nota && r.fundo + 4 * k < fim && cols === 1) t(quebra(T(est.nota), l, 'texto', 6.2), x, r.fundo + 2.5 * k, 'texto', 6.2, CINZA);
    return r.fundo;
  };
  // escala numérica + gráfica e rosa dos ventos lado a lado; devolve a altura usada
  const rn = 8.2 * k, altEscala = inc.escala || inc.norte ? 2 * rn + 6.5 * k : 0;
  const escalaEm = (x, y, l, cor = INK) => { if (!altEscala) return y; if (inc.norte) norte(pdf, x + l - rn - 1 * k, y + rn + 1.5 * k, rn, cor);
    if (inc.escala) { const ll = inc.norte ? l - 2 * rn - 5 * k : l; t(T`Escala 1:${num(Q.esc)}`, x, y + 5 * k, 'titulo', 10.5, cor); escalaGrafica(pdf, Q, x, y + 12.5 * k, ll, cor); t(T`Válida impressa em ${Q.folha}, a 100%`, x, y + 18 * k, 'texto', 5.6, cor === INK ? CINZA : cor); } return y + altEscala; };
  const notasEm = (x, y, l, tam = 5.8, cor = CINZA, fim = Infinity) => { const lin = notas.flatMap(s => quebra(s, l, 'texto', tam)), h = tam * .44 * k, n = Math.max(0, Math.min(lin.length, Math.floor((fim - y) / h))); if (n) t(lin.slice(0, n), x, y, 'texto', tam, cor, { lineHeightFactor: 1.25 }); return y + n * h; };
  const altNotas = (l, tam = 5.8) => notas.flatMap(s => quebra(s, l, 'texto', tam)).length * tam * .44 * k;
  // marca e título; devolve o y depois do bloco
  const tituloEm = (x, y, l, tt, corT, corSub, marca = false, corMarca = INK) => {
    const R = GH.RECURSOS_MAPA, lh = 6.2 * k; if (marca) { pdf.addImage(R.logo, 'PNG', x, y, lh * R.logoProp, lh); t('GEO HORUS', x + lh * R.logoProp + 2 * k, y + 4.7 * k, 'titulo', 11, corMarca); y += lh + 7 * k; } else y += tt * .36 * k;
    const tl = quebra(T(est.titulo), l, 'titulo', tt); t(tl, x, y, 'titulo', tt, corT, { lineHeightFactor: 1.12 }); y += tl.length * tt * .397 * k - .6 * k;
    const [nome, ...resto] = subtitulo(), st = quebra(nome, l, 'forte', 8.5); t(st, x, y, 'forte', 8.5, corSub); y += st.length * 3.5 * k; for (const r of resto) { t(r, x, y, 'texto', 7, corSub === DEST ? CINZA : corSub); y += 3.6 * k; } return y;
  };
  // carimbo de prancha: título no alto, local e área, e uma linha de células
  const carimboEm = (x, y, l, a) => {
    pdf.setDrawColor(INK); pdf.setLineWidth(.35 * k); pdf.rect(x, y, l, a); const R = GH.RECURSOS_MAPA, h1 = a * .44, h2 = a * .22, lh = 5.2 * k;
    t(T('Título'), x + 2 * k, y + 3.6 * k, 'texto', 5.6, CINZA); pdf.addImage(R.logo, 'PNG', x + l - 2 * k - lh * .6 * R.logoProp, y + 1.6 * k, lh * .6 * R.logoProp, lh * .6);
    const tl = quebra(T(est.titulo).toUpperCase(), l - 4 * k, 'titulo', 10); t(tl.slice(0, 2), x + 2 * k, y + 9 * k, 'titulo', 10, INK, { lineHeightFactor: 1.1 });
    pdf.setLineWidth(.2 * k); pdf.line(x, y + h1, x + l, y + h1); t(T('Local e área'), x + 2 * k, y + h1 + 3.2 * k, 'texto', 5.6, CINZA); t(quebra(area.nome + ' · ' + GH.areaTxt(area.ha), l - 4 * k, 'forte', 7.4)[0], x + 2 * k, y + h1 + 7.4 * k, 'forte', 7.4, INK);
    pdf.line(x, y + h1 + h2, x + l, y + h1 + h2); const cel = [[T('Elaborado por'), autor || T('geohorus.com')], [T('Data'), hoje], [T('Escala'), '1:' + num(Q.esc)], [T('Folha'), Q.folha]], w = [.4, .22, .22, .16], yc = y + h1 + h2;
    let cx0 = x; cel.forEach(([r, v], i) => { const lc = l * w[i]; if (i) pdf.line(cx0, yc, cx0, y + a); t(r, cx0 + 1.6 * k, yc + 3.4 * k, 'texto', 5.6, CINZA); t(quebra(v, lc - 3 * k, 'forte', 7.4)[0], cx0 + 1.6 * k, yc + 8 * k, 'forte', 7.4, INK); cx0 += lc; });
  };
  const selo = (x, y, cor = CINZA, dir = false) => { const R = GH.RECURSOS_MAPA, lh = 3.2 * k, w = lh * R.logoProp, txt = (autor ? T`Elaborado por ${autor}` + ' · ' : '') + T('feito em geohorus.com') + ' · ' + hoje; fonte('texto'); pdf.setFontSize(5.6 * k); const tw = pdf.getTextWidth(txt), x0 = dir ? x - tw - w - 1.4 * k : x; pdf.addImage(R.logo, 'PNG', x0, y - lh * .8, w, lh); t(txt, x0 + w + 1.4 * k, y, 'texto', 5.6, cor); };
  const fim = () => new Uint8Array(pdf.output('arraybuffer'));

  // ---------- composições ----------
  if (comp === 'carimbo') {
    // faixa embaixo do mapa: legenda (2 colunas) | localização e escala | notas e carimbo
    const zy = q.y + q.a + (inc.grade ? 5 * k : 1.5 * k) + 3 * k, zb = Q.H - Q.m - 1 * k, L = q.l, g = 5 * k, w = [L * .4, L * .25, L * .35 - 2 * g].map(v => v), x1 = q.x, x2 = x1 + w[0] + g, x3 = x2 + w[1] + g;
    pdf.setDrawColor(INK); pdf.setLineWidth(.2 * k); pdf.line(x2 - g / 2, zy, x2 - g / 2, zb); pdf.line(x3 - g / 2, zy, x3 - g / 2, zb);
    if (inc.legenda) legendaEm(x1, sub(est.legenda ? T`Legenda: ${T(est.legenda)}` : T('Legenda'), x1, zy + 2 * k), w[0], zb - 5 * k, Q.deitada ? 2 : 1, 7.4);
    let y2 = zy + 1 * k; const al = Math.min(21 * k, (zb - zy) - altEscala - 4 * k); if (inc.localizacao && al > 10 * k && localizacao(pdf, Q, area, x2, y2, w[1], al)) y2 += al + 3 * k; escalaEm(x2, y2, w[1]);
    const ac = Math.min(34 * k, zb - zy); notasEm(x3, zy + 2 * k, w[2], 5.2, CINZA, zb - ac - 2 * k); carimboEm(x3, zb - ac, w[2], ac); selo(x1, zb - .8 * k);
    return fim();
  }
  if (comp === 'figura') {
    // quadros brancos na faixa de baixo do mapa, fora da janela livre onde está a área (nada cobre a área):
    // legenda à esquerda, localização no meio, escala e norte à direita
    const p = 3 * k, b = 2.2 * k, fy = q.y + q.a * Q.livre[3] + p, fh = q.y + q.a - p - fy, g = 3 * k;
    const lw = Math.min(q.l * (inc.localizacao ? .42 : .55), 90 * k), cols = lw > 60 * k && its.length > 5 ? 2 : 1;
    if (inc.legenda) { const lh = Math.min(fh, legendaEm(0, 0, lw, fh - 5 * k - 2 * b, cols, 7, false) + 5 * k + 2 * b); caixa(q.x + p, fy, lw + 2 * b, lh); legendaEm(q.x + p + b, sub(est.legenda ? T(est.legenda) : T('Legenda'), q.x + p + b, fy + b + 2.6 * k), lw, fy + lh - b, cols, 7); }
    const ew = Math.min(q.l * .26, 62 * k), r = 6.5 * k, xe = q.x + q.l - p - ew - 2 * b;
    if (inc.escala || inc.norte) { const eh = Math.min(fh, 2 * r + 2 * b + 14 * k); caixa(xe, fy, ew + 2 * b, eh); if (inc.norte) norte(pdf, xe + ew + b - r, fy + b + r + 1.5 * k, r * .9, INK); if (inc.escala) { t(T`Escala 1:${num(Q.esc)}`, xe + b, fy + eh - 9 * k, 'titulo', 8.5, INK); escalaGrafica(pdf, Q, xe + b, fy + eh - 3.5 * k, ew, INK); } }
    if (inc.localizacao) { const x0 = q.x + p + (inc.legenda ? lw + 2 * b + g : 0), x1 = (inc.escala || inc.norte ? xe - g : q.x + q.l - p), lw2 = Math.min(x1 - x0 - 2 * b, (fh - 2 * b) / .46); if (lw2 > 20 * k) { const la = Math.min(fh - 2 * b, lw2 * .46); caixa(x0, fy, lw2 + 2 * b, la + 2 * b); localizacao(pdf, Q, area, x0 + b, fy + b, lw2, la); } }
    // legenda da figura, embaixo: "Figura 1 – título: local." e as fontes
    let y = q.y + q.a + (inc.grade ? 6.5 * k : 4 * k); const cap = quebra(T`Figura 1 – ${T(est.titulo)}: ${subtitulo().join(', ')}.`, q.l, 'forte', 9); t(cap, q.x, y + 2.5 * k, 'forte', 9, INK); y += cap.length * 3.9 * k + 1.6 * k;
    notas.splice(0, notas.length, ...notas.filter(n => n !== aviso), aviso);
    notasEm(q.x, y + 1 * k, q.l, 6.2, INK, Q.H - Q.m * .5 - 4 * k); selo(q.x + q.l, Q.H - Q.m * .5, CINZA, true);
    return fim();
  }
  if (comp === 'poster') {
    // faixa de título no alto
    const R = GH.RECURSOS_MAPA, hy = Q.m, hh = 26 * k, cor = S.faixa; pdf.setFillColor(cor); pdf.rect(0, 0, Q.W, hy + hh, 'F');
    const tx = Q.m, tw = Q.W - tx - Q.m - 30 * k, tl = quebra(T(est.titulo), tw, 'titulo', S.titulo); t(tl.slice(0, 1), tx, hy + hh / 2 + 1 * k, 'titulo', tl.length > 1 ? S.titulo * .8 : S.titulo, '#FFFFFF');
    t(subtitulo().join('  ·  '), tx, hy + hh / 2 + 7.5 * k, 'texto', 8, '#CFE0DD'); t(Q.folha, Q.W - Q.m, hy + hh / 2 + 1 * k, 'titulo', 13, '#FFFFFF', { align: 'right' }); if (R) selo(Q.W - Q.m, Q.H - Q.m * .45, CINZA, true);
    // rodapé: legenda | número-chave | escala e notas
    const ry = q.y + q.a + 4 * k, rb = Q.H - Q.m, L = q.l, g = 6 * k, wl = L * (Q.deitada ? .52 : .5), wn = L * .2, we = L - wl - wn - 2 * g, xn = q.x + wl + g, xe = xn + wn + g;
    if (inc.legenda) legendaEm(q.x, sub(T('Legenda'), q.x, ry + 2 * k), wl, rb, Q.deitada ? 2 : 1, 7.6);
    pdf.setFillColor('#EEF3F1'); pdf.rect(xn, ry, wn, rb - ry, 'F'); t(T('Área estudada'), xn + 3 * k, ry + 5 * k, 'texto', 6.5, CINZA); const ha = GH.areaTxt(area.ha); t(quebra(ha, wn - 6 * k, 'titulo', 18), xn + 3 * k, ry + 13 * k, 'titulo', 18, cor);
    const maior = legenda.filter(i => i.ha).sort((a, b) => b.ha - a.ha)[0]; if (maior && inc.numeros) { t(T('Maior classe'), xn + 3 * k, ry + 20 * k, 'texto', 6.5, CINZA); t(num(100 * maior.ha / tot, 0) + '%', xn + 3 * k, ry + 27.5 * k, 'titulo', 16, cor); t(quebra(maior.nome, wn - 6 * k, 'texto', 6.5).slice(0, 2), xn + 3 * k, ry + 31 * k, 'texto', 6.5, INK); }
    let ye = escalaEm(xe, ry, we); if (inc.localizacao && !Q.deitada) { const al = 18 * k; if (ye + al < rb - 8 * k && localizacao(pdf, Q, area, xe, ye + 1 * k, we, al)) ye += al + 3 * k; } notasEm(xe, ye + 1 * k, we, 5, CINZA, rb);
    return fim();
  }
  if (comp === 'cheio') {
    // quadros por cima do mapa, todos fora da janela livre onde está a área (nada cobre a área).
    // Deitado: coluna à esquerda com título, legenda e, embaixo, escala, créditos e selo.
    // Em pé: título numa faixa no alto; legenda (esquerda) e escala com créditos (direita) na faixa de baixo.
    const p = 4 * k, b = 3 * k, L = Q.livre, colW = Q.deitada ? q.l * L[0] - 2 * p : 0;
    const tw = Q.deitada ? colW - 2 * b : Math.min(q.l * .6, 110 * k), ht = (() => { const lin = quebra(T(est.titulo), tw, 'titulo', S.titulo), [nome, ...resto] = subtitulo(); return S.titulo * .36 * k + lin.length * S.titulo * .397 * k - .6 * k + quebra(nome, tw, 'forte', 8.5).length * 3.5 * k + 3.6 * k * resto.length - 1.5 * k; })();
    caixa(q.x + p, q.y + p, tw + 2 * b, ht + 2 * b); tituloEm(q.x + p + b, q.y + p + b, tw, S.titulo, S.faixa || INK, DEST);
    const ew = Q.deitada ? colW - 2 * b : Math.min(q.l * .38, 70 * k), ex = Q.deitada ? q.x + p : q.x + q.l - p - ew - 2 * b;
    const cred = quebra(notas.slice(0, -1).join(' ') + ' ' + aviso, ew + 2 * b - 2.4 * k, 'texto', 4.8).slice(0, 6), hc = cred.length * 2.12 * k + 2.4 * k, hs = 5 * k, ea = altEscala ? altEscala + 2 * b : 0, ey = q.y + q.a - p - hs - hc - ea;
    if (altEscala) { caixa(ex, ey, ew + 2 * b, ea); escalaEm(ex + b, ey + b - 1 * k, ew); }
    pdf.setFillColor('#FFFFFF'); pdf.rect(ex, q.y + q.a - p - hs - hc, ew + 2 * b, hc + hs, 'F'); t(cred, ex + 1.2 * k, q.y + q.a - p - hs - hc + 2.6 * k, 'texto', 4.8, CINZA, { lineHeightFactor: 1.2 });
    selo(ex + ew + 2 * b - 1.2 * k, q.y + q.a - p - 1.5 * k, CINZA, true);
    if (inc.legenda) {
      const lx = q.x + p, ly = Q.deitada ? q.y + p + ht + 2 * b + 3 * k : q.y + q.a * L[3] + p, lw = Q.deitada ? colW - 2 * b : ex - 3 * k - lx - 2 * b, fimL = Q.deitada ? ey - 3 * k : q.y + q.a - p;
      const lh = Math.min(fimL - ly, legendaEm(0, 0, lw, fimL - ly - 5 * k - 2 * b, lw > 90 * k ? 2 : 1, 7.6, false) + 5 * k + 2 * b);
      caixa(lx, ly, lw + 2 * b, lh); legendaEm(lx + b, sub(T('Legenda'), lx + b, ly + b + 2.6 * k), lw, ly + lh - b, lw > 90 * k ? 2 : 1, 7.6);
    }
    return fim();
  }

  if (comp === 'localizacao') {
    // Figura 1 de artigo: (a) Brasil com o estado, (b) estado com a área e o quadro do mapa, (c) o mapa; linhas ligam os níveis
    const g = 7 * k, U = GH.RECURSOS_MAPA.ufs, uf = area.regiao === 'brasil' ? ufDe(area) : null; let Pa, Pb, Z, B;
    const Ar = Q.deitada ? { x: Q.m, y: q.y, l: q.x - g - Q.m, a: (q.a - 2 * g) * .3 } : { x: q.x, y: Q.m, l: (q.l - g) / 2, a: q.y - g - Q.m };
    B = Q.deitada ? { x: Q.m, y: Ar.y + Ar.a + g, l: Ar.l, a: Ar.a } : { x: Ar.x + Ar.l + g, y: Ar.y, l: Ar.l, a: Ar.a };
    Z = Q.deitada ? { x: Q.m, y: B.y + B.a + g, l: Ar.l, b: q.y + q.a } : { x: q.x, y: q.y + q.a + (inc.grade ? 7.5 * k : 4 * k), l: q.l, b: Q.H - Q.m - 18 * k };
    const moldura = R => { pdf.setDrawColor(INK); pdf.setLineWidth(.25 * k); pdf.rect(R.x, R.y, R.l, R.a); };
    const letra = (s, x, y) => { pdf.setFillColor('#FFFFFF'); pdf.setDrawColor(INK); pdf.setLineWidth(.2 * k); pdf.rect(x, y, 5.6 * k, 5.6 * k, 'FD'); t(s, x + 2.8 * k, y + 4.2 * k, 'forte', 9, INK, { align: 'center' }); };
    const ext = [[Q.ux0, Q.uy0], [Q.ux1, Q.uy0], [Q.ux1, Q.uy1], [Q.ux0, Q.uy1]].map(c => Q.prj.inverse(c)), caixaDe = pts => [Math.min(...pts.map(p => p[0])), Math.min(...pts.map(p => p[1])), Math.max(...pts.map(p => p[0])), Math.max(...pts.map(p => p[1]))];
    if (uf) {
      Pa = mapaUfs(pdf, Q, U, U, Ar.x, Ar.y, Ar.l, Ar.a, u => u === uf ? DEST : '#DDE5E4');
      Pb = mapaUfs(pdf, Q, [uf], U, B.x, B.y, B.l, B.a, u => u === uf ? '#E4EAE9' : '#F4F6F5'); marcaArea(pdf, Q, area, Pb);
      const [e0, f0, e1, f1] = caixaDe(ext.map(Pb)), r = Math.max(1.2 * k, 0), ex = [(e0 + e1) / 2 - Math.max(e1 - e0, r) / 2, (f0 + f1) / 2 - Math.max(f1 - f0, r) / 2, Math.max(e1 - e0, r), Math.max(f1 - f0, r)];
      pdf.setDrawColor(INK); pdf.setLineWidth(.3 * k); pdf.rect(...ex); moldura(Ar); moldura(B);
      const [u0, v0, u1, v1] = caixaDe(uf[1].flatMap(p => p[0].filter((_, i) => i % 20 === 0)).map(Pa)); pdf.setLineWidth(.25 * k); pdf.rect(u0, v0, u1 - u0, v1 - v0);
      pdf.setDrawColor('#6F8283'); pdf.setLineWidth(.18 * k); pdf.setLineDashPattern([.8 * k, .6 * k], 0);
      if (Q.deitada) { pdf.line(u0, v1, B.x, B.y); pdf.line(u1, v1, B.x + B.l, B.y); pdf.line(ex[0] + ex[2], ex[1], q.x, q.y); pdf.line(ex[0] + ex[2], ex[1] + ex[3], q.x, q.y + q.a); }
      else { pdf.line(u1, v0, B.x, B.y); pdf.line(u1, v1, B.x, B.y + B.a); pdf.line(ex[0], ex[1] + ex[3], q.x, q.y); pdf.line(ex[0] + ex[2], ex[1] + ex[3], q.x + q.l, q.y); }
      pdf.setLineDashPattern([], 0);
    } else { localizacao(pdf, Q, area, Ar.x + 1 * k, Ar.y + 1 * k, Ar.l - 2 * k, Ar.a - 2 * k); moldura(Ar); B = null; }
    letra('a', Ar.x, Ar.y); if (B) letra('b', B.x, B.y); letra('c', q.x, q.y);
    // legenda, escala e norte: embaixo da coluna (deitada) ou na faixa sob o mapa (em pé)
    if (Q.deitada) { const fimL = Z.b - altEscala - 2 * k; if (inc.legenda) legendaEm(Z.x, sub(est.legenda ? T(est.legenda) : T('Legenda'), Z.x, Z.y + 3 * k), Z.l, fimL, 2, 7); escalaEm(Z.x, Z.b - altEscala, Z.l); }
    else { if (inc.legenda) legendaEm(Z.x, sub(est.legenda ? T(est.legenda) : T('Legenda'), Z.x, Z.y + 3 * k), Z.l * .6, Z.b, 2, 7); escalaEm(Z.x + Z.l * .66, Z.y + 1 * k, Z.l * .34); }
    // legenda da figura (o que é cada letra) e fontes
    let y = Q.deitada ? q.y + q.a + (inc.grade ? 7.5 * k : 4 * k) + 1.5 * k : Z.b + 3.5 * k;
    const cap = quebra(T`Figura 1 – Localização da área de estudo.` + ' ' + (uf ? T`(a) Brasil, com o estado em destaque; (b) ${uf[0]}, com a área em destaque e o recorte do mapa; (c) ${T(est.titulo)}: ${subtitulo().join(', ')}.` : T`(a) Localização; (c) ${T(est.titulo)}: ${subtitulo().join(', ')}.`), Q.W - 2 * Q.m, 'forte', 8.5);
    t(cap, Q.m, y, 'forte', 8.5, INK); y += cap.length * 3.6 * k; notas.splice(0, notas.length, ...notas.filter(n => n !== aviso), aviso); notasEm(Q.m, y + .5 * k, Q.W - 2 * Q.m - 60 * k, 5.4, CINZA, Q.H - Q.m * .35); selo(Q.W - Q.m, Q.H - Q.m * .45, CINZA, true);
    return fim();
  }
  if (comp === 'grafico') {
    // relatório: título, número-chave e um gráfico de barras com a área de cada classe (da maior para a menor)
    const g = 6 * k, R = Q.deitada ? { x: q.x + q.l + 7 * k, y: q.y, l: Q.W - Q.m - (q.x + q.l + 7 * k), b: q.y + q.a } : { x: q.x, y: q.y + q.a + 7 * k, l: q.l, b: Q.H - Q.m };
    const C1 = Q.deitada ? { x: R.x, l: R.l } : { x: R.x, l: R.l * .42 }, C2 = Q.deitada ? C1 : { x: R.x + R.l * .42 + g, l: R.l * .58 - g };
    let y = tituloEm(C1.x, R.y, C1.l, S.titulo, S.faixa || INK, DEST) + 2 * k;
    pdf.setFillColor('#EEF3F1'); pdf.rect(C1.x, y, C1.l, 15 * k, 'F'); t(T('Área estudada'), C1.x + 3 * k, y + 5 * k, 'texto', 6.5, CINZA); t(GH.areaTxt(area.ha), C1.x + 3 * k, y + 12.4 * k, 'titulo', 16, S.faixa || INK); y += 19 * k;
    const cl = legenda.filter(i => i.ha).sort((a, b) => b.ha - a.ha), resto = its.filter(i => !i.ha || !legenda.includes(i)).filter(i => !cl.some(c => c.nome === i.nome)), yG = Q.deitada ? y : R.y;
    let y2 = yG; if (cl.length) {
      y2 = sub(T('Quanto tem de cada classe'), C2.x, yG + 1 * k) + .5 * k; const lim = Q.deitada ? R.b - 58 * k : R.b - 16 * k, n = Math.max(1, Math.min(cl.length, Math.floor((lim - y2) / (4.6 * k)))), hb = Math.min(5.4 * k, (lim - y2) / n), nw = C2.l * .4, vw = 24 * k, bw = C2.l - nw - vw - 2 * k;
      cl.slice(0, n).forEach((c, i) => { const yy = y2 + i * hb, nome = quebra(c.nome, nw - 2 * k, 'texto', 6.4)[0]; t(nome, C2.x, yy + hb * .62, 'texto', 6.4, INK); pdf.setFillColor(typeof c.cor === 'string' ? c.cor : '#8FA6A3'); pdf.rect(C2.x + nw, yy + hb * .18, Math.max(.4 * k, bw * c.ha / cl[0].ha), hb * .62, 'F'); t(`${GH.unidade === 'us' ? num(c.ha * 2.4710538, 0) + ' ac' : num(c.ha, c.ha < 100 ? 1 : 0) + ' ha'} · ${num(100 * c.ha / tot, c.ha / tot < .1 ? 1 : 0)}%`, C2.x + C2.l, yy + hb * .62, 'forte', 6.4, INK, { align: 'right' }); });
      y2 += n * hb + (cl.length > n ? 3 * k : 0); if (cl.length > n) t(T`e mais ${cl.length - n} classes menores`, C2.x, y2, 'texto', 6, CINZA); y2 += 3 * k;
    } else if (inc.legenda) y2 = legendaEm(C2.x, sub(T('Legenda'), C2.x, yG + 1 * k), C2.l, R.b - 40 * k, 1, 7.2);
    // o resto da legenda (limite, rios, estradas...) em linha curta
    let yr = Q.deitada ? y2 + 1 * k : y; for (const i of resto.slice(0, 6)) { const X = C1.x, Y = yr; amostra(pdf, i, X, Y, 5 * k, 2.5 * k, k); t(quebra(i.nome, C1.l - 8 * k, 'texto', 6.4)[0], X + 7 * k, Y + 2.2 * k, 'texto', 6.4, INK); yr += 3.8 * k; }
    let ye = escalaEm(C1.x, yr + 2 * k, C1.l); if (inc.localizacao && !Q.deitada && ye + 16 * k < R.b - 10 * k && localizacao(pdf, Q, area, C1.x, ye + 1 * k, C1.l, 15 * k)) ye += 17 * k;
    notasEm(Q.deitada ? C1.x : C2.x, Q.deitada ? ye + 1.5 * k : Math.max(y2, ye) + 1.5 * k, Q.deitada ? C1.l : C2.l, 5, CINZA, R.b - 4 * k); selo(R.x + R.l, R.b - .5 * k, CINZA, true);
    return fim();
  }
  if (comp === 'social') {
    // post 4:5: fundo de cor em volta do mapa, título grande, número principal e marca pequena
    const cor = S.faixa || '#0F3D2E', cl = legenda.filter(i => i.ha).sort((a, b) => b.ha - a.ha); pdf.setFillColor(cor); pdf.rect(0, 0, Q.W, q.y, 'F'); pdf.rect(0, q.y + q.a, Q.W, Q.H - q.y - q.a, 'F'); pdf.rect(0, q.y, q.x, q.a, 'F'); pdf.rect(q.x + q.l, q.y, Q.W - q.x - q.l, q.a, 'F');
    const tl = quebra(T(est.titulo), Q.W - 2 * Q.m, 'titulo', S.titulo).slice(0, 2); t(tl, Q.m, Q.m + S.titulo * .4 * k, 'titulo', S.titulo, '#FFFFFF', { lineHeightFactor: 1.05 }); t(subtitulo()[0], Q.m, Q.m + S.titulo * .4 * k + tl.length * S.titulo * .37 * k + 3 * k, 'forte', 11, '#CFE0DD');
    let y = q.y + q.a + 9 * k; t(GH.areaTxt(area.ha), Q.m, y + 6 * k, 'titulo', 24, '#FFFFFF'); t(T('área analisada'), Q.m, y + 11 * k, 'texto', 8, '#CFE0DD');
    if (cl.length && inc.numeros) { const x = Q.W * .45; cl.slice(0, 4).forEach((c, i) => { const yy = y + i * 5.2 * k; pdf.setFillColor(typeof c.cor === 'string' ? c.cor : '#8FA6A3'); pdf.rect(x, yy, 3.6 * k, 3.6 * k, 'F'); t(quebra(c.nome, Q.W - Q.m - x - 26 * k, 'texto', 8)[0], x + 5.5 * k, yy + 3 * k, 'texto', 8, '#FFFFFF'); t(num(100 * c.ha / tot, c.ha / tot < .1 ? 1 : 0) + '%', Q.W - Q.m, yy + 3 * k, 'titulo', 11, '#FFFFFF', { align: 'right' }); }); }
    else if (inc.legenda) its.slice(0, 4).forEach((i, n) => { const x = Q.W * .45, yy = y + n * 5.2 * k; amostra(pdf, i, x, yy, 5 * k, 3 * k, k); t(quebra(i.nome, Q.W - Q.m - x - 8 * k, 'texto', 8)[0], x + 7 * k, yy + 2.8 * k, 'texto', 8, '#FFFFFF'); });
    if (inc.escala) escalaGrafica(pdf, Q, Q.m, Q.H - Q.m - 13 * k, 40 * k, '#9FC3BC');
    t(quebra([T`Fonte: ${fonteDado}`, ...(op.citaFundo || [])].join(' '), Q.W - 2 * Q.m - 50 * k, 'texto', 4.6).slice(0, 3), Q.m, Q.H - Q.m - 6.5 * k, 'texto', 4.6, '#9FBDB8', { lineHeightFactor: 1.2 }); selo(Q.W - Q.m, Q.H - Q.m * .6, '#CFE0DD', true);
    return fim();
  }
  if (comp === 'paineis') {
    // um painel por mapa: letra e título em cima, legenda embaixo; no fim de cada página, escala, norte, localização e fontes
    const C = Q.celulas[ci], cw = q.l, L = Q.cel, letraP = String.fromCharCode(97 + A.i);
    if (ci === 0) { const tt = quebra(T`Mapas da área: ${area.nome}`, Q.W - 2 * Q.m - 30 * k, 'titulo', S.titulo)[0]; t(tt, Q.m, Q.m + 6 * k, 'titulo', S.titulo, S.faixa || INK); t([GH.areaTxt(area.ha), hoje].join(' · '), Q.m, Q.m + 11 * k, 'texto', 7.5, CINZA); t(Q.folha, Q.W - Q.m, Q.m + 6 * k, 'titulo', 12, INK, { align: 'right' }); A.notas = new Set(); }
    t(letraP, q.x, q.y - 1.4 * k, 'forte', 9, INK); t(quebra(T(est.titulo), cw - 6 * k, 'titulo', 8.5)[0], q.x + 4.5 * k, q.y - 1.4 * k, 'titulo', 8.5, INK);
    if (inc.legenda) legendaEm(q.x, q.y + q.a + 3 * k, cw, q.y + q.a + L.leg - 1 * k, cw > 110 * k ? 2 : 1, 6.4);
    for (const n of notas) if (n !== aviso && !/^Projeção|^Proyección|^Projection/.test(n)) A.notas.add(n);
    A.i++; const fimPag = A.i === A.n || ci === P6 - 1; if (!fimPag) return null;
    // rodapé da página: escala (a mesma em todos os painéis), localização, fontes e selo
    const ry = Q.H - Q.m - 26 * k; pdf.setDrawColor('#C9D6D5'); pdf.setLineWidth(.2 * k); pdf.line(Q.m, ry - 2 * k, Q.W - Q.m, ry - 2 * k);
    const ew = Math.min(70 * k, (Q.W - 2 * Q.m) * .3); escalaEm(Q.m, ry, ew); t(T`Mesma escala em todos os painéis.`, Q.m, ry + altEscala + 1 * k, 'texto', 5.6, CINZA);
    let xn = Q.m + ew + 6 * k; if (inc.localizacao && localizacao(pdf, Q, area, xn, ry, 40 * k, 18 * k)) xn += 46 * k;
    const ns = [T`Projeção UTM, fuso ${z.fuso}, ${z.datum}, EPSG ${Q.epsg}.`, ...A.notas, aviso]; t(quebra(ns.join(' '), Q.W - Q.m - xn, 'texto', 5).slice(0, 7), xn, ry + 1.5 * k, 'texto', 5, CINZA, { lineHeightFactor: 1.2 }); selo(Q.W - Q.m, Q.H - Q.m * .45, CINZA, true);
    return A.i === A.n ? fim() : null;
  }

  // painel (padrão GEO HORUS): painel à direita (paisagem) ou embaixo (retrato)
  const m0 = Q.m, g = 5 * k, rod = 11 * k, eixo = 5 * k; let cols, base;
  if (Q.deitada) { const x = q.x + q.l + eixo + g, l = Q.W - m0 - x; cols = [[x, l], [x, l], [x, l]]; base = Q.H - m0 - rod; } else { const y0 = q.y + q.a + eixo + 3 * k, L = Q.W - 2 * m0, w = (L - 2 * g) / 3; cols = [0, 1, 2].map(i => [m0 + i * (w + g), w, y0]); base = Q.H - m0 - rod; }
  // rodapé: faixa colorida com quem fez e a folha
  const rx = Q.deitada ? cols[0][0] : m0, rl = Q.deitada ? cols[0][1] : Q.W - 2 * m0;
  pdf.setDrawColor(INK); pdf.setLineWidth(.2 * k); pdf.line(rx, base + 2 * k, rx + rl, base + 2 * k); selo(rx, base + 7.2 * k); t(Q.folha, rx + rl, base + 7.6 * k, 'titulo', 11, INK, { align: 'right' });
  // coluna 1: marca, título, localização
  let [x, l, y] = cols[0]; y = y ?? m0 + eixo; y = tituloEm(x, y, l, S.titulo || 15, INK, DEST);
  y += 3 * k; const al = 21 * k; if (inc.localizacao && localizacao(pdf, Q, area, x, y, l, al)) y += al + 6 * k;
  // coluna 3 primeiro, para saber quanto sobra para a legenda: escala, norte, notas
  const [x3, l3, y3] = cols[2], bloco = altEscala + (altEscala ? -1.5 * k : 0) + altNotas(l3) + 5 * k; let yb = y3 ?? base - bloco - 1 * k; const topo3 = yb;
  yb = escalaEm(x3, yb, l3); notasEm(x3, yb, l3);
  // legenda
  let [xl, ll, yl] = cols[1]; yl = yl ?? y; if (inc.legenda) legendaEm(xl, sub(est.legenda ? T`Legenda: ${T(est.legenda)}` : T('Legenda'), xl, yl + 2 * k), ll, Q.deitada ? topo3 - 2 * k : base - 2 * k);
  return fim();
}
function amostra(pdf, i, x, y, l, a, k) {
  pdf.setLineWidth(.2 * k); if (i.forma === 'area') { pdf.setFillColor(i.claro ? mistura(['#FFFFFF', i.cor], .25) : i.cor); pdf.setDrawColor(i.claro ? i.cor : '#8A9A9A'); pdf.rect(x, y, l, a, 'FD'); if (i.hachura) { pdf.setDrawColor('#7A8484'); pdf.setLineWidth(.12 * k); for (let d = 1.1 * k; d < l + a; d += 1.1 * k) { const u0 = Math.max(0, d - a), u1 = Math.min(l, d); pdf.line(x + u0, y + a - (d - u0), x + u1, y + a - (d - u1)); } } return; }
  if (i.forma === 'ponto') { pdf.setFillColor(i.cor); pdf.circle(x + l / 2, y + a / 2, .95 * k, 'F'); return; }
  pdf.setDrawColor(i.cor); if (i.forma === 'contorno') { pdf.setLineWidth(.65 * k); pdf.rect(x + .3 * k, y + .2 * k, l - .6 * k, a - .4 * k, 'S'); return; }
  pdf.setLineWidth(.45 * k); if (i.forma === 'tracejado') pdf.setLineDashPattern([1.1 * k, .6 * k], 0); pdf.line(x, y + a / 2, x + l, y + a / 2); pdf.setLineDashPattern([], 0);
}

/* ---------- Entrada ---------- */
GH.prepararFolha = async function (area, folha, sinal, lay) { // quadro e entorno servem para todos os mapas da mesma folha e composição
  const Q = quadro(area, folha, lay); Q.ctx = await buscarContexto(Q, area, sinal);
  const cv = document.createElement('canvas'), f = Math.max(1, Math.sqrt(Q.w * Q.h / 2e6)), w = cv.width = Math.ceil(Q.w / f), h = cv.height = Math.ceil(Q.h / f), cx = cv.getContext('2d', { willReadFrequently: true }); cx.scale(w / Q.w, h / Q.h); caminhoArea(cx, Q, area); cx.fill('evenodd'); const d = cx.getImageData(0, 0, w, h).data; Q.dentroPx = (x, y) => d[4 * (Math.min(h - 1, Math.floor(y * h / Q.h)) * w + Math.min(w - 1, Math.floor(x * w / Q.w))) + 3] > 127;
  Q.mascara = g => GH.mascaraArea(g, area, proj4(GH.defCrs(4326), g.def)); return Q;
};
GH.fazerMapa = async function (Q, area, m, zip, op, sinal) {
  // Preto e branco: a rampa colorida de altitude vira cinza com o mesmo tom nas pontas (verde escuro e marrom); usa uma rampa de cinza do claro (baixo) ao escuro (alto)
  if (layoutDe(op.layout).S.cinza && m.est && m.est.cores && (m.est.tipo === 'relevo' || m.est.tipo === 'auto')) m = { ...m, est: { ...m.est, cores: GH.PALETAS.cinzas.cores } };
  const cv = document.createElement('canvas'); cv.width = Q.w; cv.height = Q.h; const cx = cv.getContext('2d'), extras = [], pd = op.padrao, E = op.estilos || {}; let legenda = [];
  // fundo escolhido pela pessoa; se faltar (servidor fora), cai no relevo cinza ou no branco
  const F = op.fundo || GH.FUNDO_PADRAO, det = { ...GH.FUNDO_PADRAO.det, ...(F.det || {}) }, cita = []; Q.det = det; cx.imageSmoothingQuality = 'high';
  const base = F.tipo === 'satelite' && Q.sat ? Q.sat : F.tipo === 'relevo_cor' && Q.ctx.sombra ? Q.ctx.sombra.hipso : F.tipo === 'branco' || F.tipo === 'ruas' ? null : Q.ctx.sombra;
  cx.fillStyle = F.tipo === 'branco' ? '#FFFFFF' : F.tipo === 'ruas' ? '#F5F4F0' : '#ECEFEE'; cx.fillRect(0, 0, Q.w, Q.h); if (base) cx.drawImage(base, 0, 0, Q.w, Q.h);
  if (base === Q.sat) cita.push(T(CITA_EOX)); else if (base) cita.push(T(CITA_DEM)); if (F.tipo === 'ruas' && Q.osm) cita.push(T('Ruas e água de fundo: © colaboradores do OpenStreetMap, OpenMapTiles.'));
  const satFundo = base === Q.sat;
  if (m.tipo === 'imagem') legenda = await pintarImagem(cx, Q, area, await abrirTif(m.im, zip), m.est = estCom(m.est, E[m.f.id]), sinal, E[m.f.id]); else if (m.tipo === 'tema') legenda = pintarTema(cx, Q, m, E[m.f.id], extras, area);
  const foto = m.est.tipo === 'foto', azul = GH.tracoBase(pd, 'agua_linha'); Q.corLimite = pd.id === 'produto' ? '#6F8283' : GH.tracoBase(pd, 'limite');
  const claro = foto || satFundo, linhaComHalo = (g, cor, larg, halo) => { traco(cx, Q, g); cx.strokeStyle = halo; cx.lineWidth = mmPx(Q, larg + .38); cx.stroke(); cx.strokeStyle = cor; cx.lineWidth = mmPx(Q, larg); cx.stroke(); };
  const agua = (Q.osm && Q.osm.agua.length ? Q.osm.agua : Q.ctx.agua), vias = Q.osm && Q.osm.vias.length ? Q.osm.vias : Q.ctx.vias, ruas = Q.osm ? Q.osm.ruas : [];
  m.lagos = (det.agua || F.tipo === 'ruas') && !foto && m.tipo !== 'imagem' && agua.length > 0 && !(m.fontes || []).some(p => /_agua/.test(p.f.id)); if (m.lagos) { cx.fillStyle = GH.tracoBase(pd, 'agua_area'); for (const x of agua) { traco(cx, Q, x.geometry); cx.fill('evenodd'); } }
  cx.lineJoin = cx.lineCap = 'round'; m.ruas = (det.ruas || F.tipo === 'ruas') && ruas.length > 0; if (m.ruas) for (const x of ruas) linhaComHalo(x.geometry, claro ? 'rgba(255,255,255,.75)' : '#B4BBBB', /minor|secondary|tertiary/.test(x.properties.class) ? .18 : .12, claro ? 'rgba(0,0,0,.25)' : 'rgba(255,255,255,.7)');
  m.vias = det.estradas && vias.length > 0 && !(m.fontes || []).some(p => /vias|rodovias/.test(p.f.id)); if (m.vias) for (const x of vias) linhaComHalo(x.geometry, GH.tracoBase(pd, 'rodovia'), x.properties.class === 'motorway' ? .5 : .32, 'rgba(255,255,255,.85)');
  const limites = det.limites ? [...Q.ctx.mun, ...Q.ctx.limites] : []; m.temLimites = Q.ctx.mun.length > 1 && det.limites || Q.ctx.limites.length > 0 && det.limites;
  cx.strokeStyle = claro ? '#FFFFFF' : Q.corLimite; cx.lineWidth = mmPx(Q, .25); cx.setLineDash([mmPx(Q, 1.5), mmPx(Q, .8)]); for (const x of limites) { traco(cx, Q, x.geometry); cx.stroke(); } cx.setLineDash([]);
  if (m.tipo === 'geral') legenda = pintarGeral(cx, Q, m.fontes, extras, pd, E);
  m.temRios = det.rios && Q.ctx.rios.length > 0; if (m.temRios) for (const x of Q.ctx.rios) { traco(cx, Q, x.geometry); if (claro) { cx.strokeStyle = 'rgba(255,255,255,.6)'; cx.lineWidth = mmPx(Q, .55); cx.stroke(); } cx.strokeStyle = azul; cx.lineWidth = mmPx(Q, .28); cx.stroke(); }
  const meusLegenda = pintarMeus(cx, Q, op.meus, extras);
  Q.corArea = claro ? '#F2C230' : TINTA; caminhoArea(cx, Q, area); cx.strokeStyle = claro ? 'rgba(11,52,57,.8)' : 'rgba(255,255,255,.9)'; cx.lineWidth = mmPx(Q, 1.1); cx.stroke(); cx.strokeStyle = Q.corArea; cx.lineWidth = mmPx(Q, .6); cx.stroke();
  if (layoutDe(op.layout).S.cinza) { const d = cx.getImageData(0, 0, Q.w, Q.h), D = d.data; for (let i = 0; i < D.length; i += 4) { const l = .3 * D[i] + .59 * D[i + 1] + .11 * D[i + 2]; D[i] = D[i + 1] = D[i + 2] = l; } cx.putImageData(d, 0, 0); } // preto e branco
  const pdf = folhaPdf(Q, area, m, legenda, cv.toDataURL('image/jpeg', .9), { ...op, meusLegenda, citaFundo: cita }, extras);
  const mi = document.createElement('canvas'), e = 480 / Math.max(Q.w, Q.h); mi.width = Math.round(Q.w * e); mi.height = Math.round(Q.h * e); const cm = mi.getContext('2d'); cm.imageSmoothingQuality = 'high'; cm.drawImage(cv, 0, 0, mi.width, mi.height); const miniatura = mi.toDataURL('image/jpeg', .85); cv.width = cv.height = 0;
  if (op.alvo) { // vários mapas numa folha: a miniatura é uma grade com todos os painéis
    const A = op.alvo; (A.minis = A.minis || []).push(mi); if (!pdf) return { pdf: null };
    const n = A.minis.length, c = Math.ceil(Math.sqrt(n)), r = Math.ceil(n / c), g = document.createElement('canvas'); g.width = 480; g.height = 360; const gx = g.getContext('2d'); gx.fillStyle = '#fff'; gx.fillRect(0, 0, 480, 360);
    A.minis.forEach((x, i) => { const w = 480 / c - 6, h = 360 / r - 6, s = Math.min(w / x.width, h / x.height); gx.drawImage(x, (i % c) * 480 / c + 3, Math.floor(i / c) * 360 / r + 3, x.width * s, x.height * s); });
    return { pdf, miniatura: g.toDataURL('image/jpeg', .85), titulo: T`${n} mapas da área numa folha`, escala: Q.esc, folha: Q.folha, legenda };
  }
  return { pdf, miniatura, titulo: T(m.est.titulo) + (m.sufixo ? ' – ' + m.sufixo : ''), escala: Q.esc, folha: Q.folha, legenda };
};
}
