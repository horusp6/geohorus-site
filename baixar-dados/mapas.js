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
  // dois mapas com o mesmo título (ex.: NDVI de dois satélites) ganham o satélite no subtítulo, que já vem da fonte
  return l;
};

/* ---------- Folha, escala e quadro ---------- */
const PASSOS = [1, 1.5, 2, 2.5, 3, 4, 5, 6, 7.5, 8];
function escalaRedonda(min) { for (let e = 1; ; e *= 10) for (const p of PASSOS) if (p * e >= min && p * e >= 100) return Math.round(p * e); }
function quadro(area, folha) {
  const F = FOLHAS[folha], epsg = GH.epsgUtm(area), prj = proj4(GH.defCrs(4326), GH.defCrs(epsg));
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const [ax, ay, bx, by] of area.arestas) for (const t of [0, .25, .5, .75]) { const [x, y] = prj.forward([ax + t * (bx - ax), ay + t * (by - ay)]); x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  const k = F.k, m = MARGEM * k, eixo = 5 * k, op = [];
  for (const deitada of [true, false]) {
    const W = deitada ? F.l : F.a, H = deitada ? F.a : F.l, pn = LARG_PAINEL * k, pa = ALT_PAINEL * k;
    const q = deitada ? { x: m + eixo, y: m + eixo, l: W - 2 * m - 2 * eixo - pn, a: H - 2 * m - 2 * eixo } : { x: m + eixo, y: m + eixo, l: W - 2 * m - 2 * eixo, a: H - 2 * m - 2 * eixo - pa };
    op.push({ deitada, W, H, q, esc: escalaRedonda(Math.max((x1 - x0) / (q.l * .93), (y1 - y0) / (q.a * .93)) * 1000) });
  }
  const o = op[0].esc <= op[1].esc ? op[0] : op[1], mm = o.esc / 1000, cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
  const ux0 = cx - o.q.l * mm / 2, uy1 = cy + o.q.a * mm / 2;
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
async function blocosOsm(bbox, sinal) {
  const b = await GH.blocos(bbox, 36, sinal), tudo = () => true, nomeDe = p => { const n = GH.EN ? p.name_en || p['name:en'] || p['name:latin'] || p.name : p['name:latin'] || p.name; return n && /^[\u0020-\u017F\u2010-\u2019]+$/.test(n) ? n : ''; }; // a fonte do PDF só tem letras latinas
  const peso = { city: 0, town: 1, village: 2 }, vistos = new Set(), nomear = l => l.map(x => ({ ...x, properties: { ...x.properties, nome: nomeDe(x.properties) } }));
  return {
    rios: nomear(GH.objetosOsm(b, 'waterway', 2, p => /^(river|stream|canal)$/.test(p.class) && p.brunnel !== 'tunnel')), agua: GH.objetosOsm(b, 'water', 3, tudo),
    limites: GH.objetosOsm(b, 'boundary', 2, p => p.admin_level <= 6 && !p.maritime), vias: GH.objetosOsm(b, 'transportation', 2, p => /^(motorway|trunk|primary)$/.test(p.class)),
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
  for (let y = 0, o = 0; y < h; y++) for (let x = 0; x < w; x++, o++) {
    const e = z[o - (x ? 1 : 0)], d = z[o + (x < w - 1 ? 1 : 0)], c = z[o - (y ? w : 0)], a = z[o + (y < h - 1 ? w : 0)], dx = (d - e) / (2 * mpx) * ex, dy = (c - a) / (2 * mpx) * ex, q = 1 / Math.hypot(dx, dy, 1);
    const luz = Math.max(0, (-dx * L[0] - dy * L[1] + L[2]) * q) / L[2], v = Math.max(150, Math.min(252, 236 + (luz - 1) * 110)); im.data[4 * o] = v; im.data[4 * o + 1] = v + 1; im.data[4 * o + 2] = v + 1; im.data[4 * o + 3] = 255;
  }
  cx.putImageData(im, 0, 0); return cv;
}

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
function pintarTema(cx, Q, m, s = {}, rot = []) {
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
  for (const c of Q.ctx.cid) { const [x, y] = Q.folhaDe(Q.geo(c.geometry.type === 'Point' ? c.geometry.coordinates : c.geometry.coordinates[0])), q = Q.q; if (x < q.x || y < q.y || x > q.x + q.l || y > q.y + q.a) continue; const r = .75 * k; pdf.setFillColor('#FFFFFF'); pdf.setDrawColor(TINTA); pdf.setLineWidth(.25 * k); pdf.circle(x, y, r, 'FD'); pdf.setFillColor(TINTA); pdf.circle(x, y, r * .4, 'F'); caixas.push([x - r, y - r, x + r, y + r]); for (const d of [-2.4, 2.8]) if (texto(c.properties.nome || '', x, y + d * k, 'forte', 7.5 * k, TINTA)) break; }
  for (const e of extras) { const p = /Polygon/.test(e.geom.type) ? miolo(Q, e.geom, null) : pontoRotulo(Q, e.geom); if (p) texto(e.texto.length > 34 ? e.texto.slice(0, 33) + '…' : e.texto, ...Q.folhaDe(p), 'forte', 6 * k, e.cor); }
  const nomeArea = area.nome.split(',')[0].toLowerCase();
  for (const m of Q.ctx.mun) { const n = m.properties.nome; if (!n || n.toLowerCase() === nomeArea) continue; const p = miolo(Q, m.geometry, area); if (p) texto(n.toUpperCase(), ...Q.folhaDe(p), 'texto', 6.5 * k, '#3E5153'); }
  // rios: o nome acompanha o trecho mais reto; rio comprido repete o nome
  const nomes = new Map(); for (const r of Q.ctx.rios) { const n = r.properties.nome; if (!n) continue; const ls = r.geometry.type === 'LineString' ? [r.geometry.coordinates] : r.geometry.coordinates; for (const l of ls) (nomes.get(n) || nomes.set(n, []).get(n)).push(l.map(c => Q.folhaDe(Q.geo(c)))); }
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

/* Estilos de layout (os mesmos 5 do plugin 0.6) e o que cada um mostra; a pessoa pode ligar e desligar cada item. */
GH.ESTILOS_LAYOUT = {
  tecnico: { nome: 'Técnico (laudo, CAR, licenciamento)', desc: 'Grade de coordenadas, legenda ao lado, fontes e créditos.', faixa: TINTA, titulo: 15, inclui: { grade: true, localizacao: true, legenda: true, escala: true, norte: true, fontes: true, numeros: true } },
  prancha: { nome: 'Prancha com carimbo', desc: 'Moldura e quadro de informações embaixo (elaborado por, data, escala, folha), como prancha de projeto.', carimbo: true, moldura: true, titulo: 15, inclui: { grade: true, localizacao: true, legenda: true, escala: true, norte: true, fontes: true, numeros: true } },
  cientifico: { nome: 'Científico (artigo, TCC)', desc: 'Limpo, elementos em preto, mapa de localização e grade fina.', tinta: '#111111', destaque: '#111111', titulo: 13, inclui: { grade: true, localizacao: true, legenda: true, escala: true, norte: true, fontes: true, numeros: false } },
  apresentacao: { nome: 'Apresentação e redes sociais', desc: 'Faixa colorida, título grande, sem grade.', faixa: '#1F766C', titulo: 20, inclui: { grade: false, localizacao: false, legenda: true, escala: true, norte: true, fontes: true, numeros: false } },
  simples: { nome: 'Simples (rápido, para WhatsApp)', desc: 'Só o mapa, legenda, escala e norte.', titulo: 15, inclui: { grade: false, localizacao: false, legenda: true, escala: true, norte: true, fontes: false, numeros: false } }
};
GH.ITENS_LAYOUT = [['grade', 'Grade de coordenadas'], ['localizacao', 'Mapa de localização'], ['legenda', 'Legenda'], ['escala', 'Escala'], ['norte', 'Norte'], ['fontes', 'Fontes e notas técnicas'], ['numeros', 'Área e % de cada classe na legenda']];
const layoutDe = l => { const S = GH.ESTILOS_LAYOUT[(l && l.estilo) || 'tecnico'] || GH.ESTILOS_LAYOUT.tecnico; return { S, inc: { ...S.inclui, ...((l && l.inclui) || {}) } }; };

function folhaPdf(Q, area, m, legenda, imgUrl, op, extras) {
  const pdf = novoPdf(Q), k = Q.k, q = Q.q, hoje = GH.data(new Date()), est = m.est, pd = op.padrao, { S, inc } = layoutDe(op.layout), INK = S.tinta || TINTA, DEST = S.destaque || VERM; pdf.setProperties({ title: T(est.titulo) + ' - ' + area.nome, creator: 'geohorus.com' });
  pdf.addImage(imgUrl, 'JPEG', q.x, q.y, q.l, q.a, undefined, 'FAST'); rotulos(pdf, Q, area, extras, est.tipo === 'foto'); if (inc.grade) grade(pdf, Q); pdf.setDrawColor(INK); pdf.setLineWidth((S.tinta ? .25 : .35) * k); pdf.rect(q.x, q.y, q.l, q.a);
  const t = (s, x, y, fonte, tam, cor, o) => { pdf.setFont(fonte); pdf.setFontSize(tam * k); pdf.setTextColor(cor || INK); pdf.text(s, x, y, o); };
  const quebra = (s, l, fonte, tam) => { pdf.setFont(fonte); pdf.setFontSize(tam * k); return pdf.splitTextToSize(s, l); }, sub = (s, x, y) => { t(s, x, y, 'titulo', 8.2, INK); return y + 3.6 * k; };
  // colunas: painel à direita (folha deitada) ou embaixo (folha em pé)
  const m0 = Q.m, g = 5 * k, rod = 11 * k, eixo = 5 * k; let cols, base;
  if (Q.deitada) { const x = q.x + q.l + eixo + g, l = Q.W - m0 - x; cols = [[x, l], [x, l], [x, l]]; base = Q.H - m0 - rod; } else { const y0 = q.y + q.a + eixo + 3 * k, L = Q.W - 2 * m0, w = (L - 2 * g) / 3; cols = [0, 1, 2].map(i => [m0 + i * (w + g), w, y0]); base = Q.H - m0 - rod; }
  if (S.moldura) { pdf.setDrawColor(INK); pdf.setLineWidth(.6 * k); pdf.rect(m0 * .45, m0 * .45, Q.W - m0 * .9, Q.H - m0 * .9); pdf.setLineWidth(.15 * k); pdf.rect(m0 * .45 + 1.2 * k, m0 * .45 + 1.2 * k, Q.W - m0 * .9 - 2.4 * k, Q.H - m0 * .9 - 2.4 * k); }
  // rodapé: faixa colorida, carimbo (prancha) ou só uma linha fina
  const rx = Q.deitada ? cols[0][0] : m0, rl = Q.deitada ? cols[0][1] : Q.W - 2 * m0, autor = (op.autor || '').trim().slice(0, 60);
  if (S.carimbo) {
    pdf.setDrawColor(INK); pdf.setLineWidth(.3 * k); pdf.rect(rx, base, rl, rod); const cel = [[T('Elaborado por'), autor || 'geohorus.com'], [T('Data'), hoje], [T('Escala'), '1:' + num(Q.esc)], [T('Folha'), Q.folha]], w = [.4, .22, .22, .16];
    let cx0 = rx; cel.forEach(([a, b], i) => { const l = rl * w[i]; if (i) pdf.line(cx0, base, cx0, base + rod); t(a, cx0 + 1.6 * k, base + 3.6 * k, 'texto', 5.6, CINZA); const v = quebra(b, l - 3 * k, 'forte', 7.4); t(v[0], cx0 + 1.6 * k, base + 8.3 * k, 'forte', 7.4, INK); cx0 += l; });
  } else if (S.faixa) {
    pdf.setFillColor(S.faixa); pdf.rect(rx, base, rl, rod, 'F');
    t(autor ? T`Elaborado por ${autor}` : T('Mapa gerado em geohorus.com'), rx + 2.5 * k, base + 4.4 * k, 'forte', 7, '#FFFFFF'); t(autor ? T`Gerado em geohorus.com, ${hoje}` : hoje, rx + 2.5 * k, base + 8.2 * k, 'texto', 6, '#CFE0DD'); t(Q.folha, rx + rl - 2.5 * k, base + 7.4 * k, 'titulo', 13, '#FFFFFF', { align: 'right' });
  } else {
    pdf.setDrawColor(INK); pdf.setLineWidth(.2 * k); pdf.line(rx, base + 1 * k, rx + rl, base + 1 * k);
    t(autor ? T`Elaborado por ${autor}` : T('Mapa gerado em geohorus.com'), rx, base + 5.2 * k, 'forte', 7, INK); t(autor ? T`Gerado em geohorus.com, ${hoje}` : hoje, rx, base + 8.8 * k, 'texto', 6, CINZA); t(Q.folha, rx + rl, base + 7.6 * k, 'titulo', 11, INK, { align: 'right' });
  }
  // coluna 1: marca, título, localização
  let [x, l, y] = cols[0]; y = y ?? m0 + eixo; const R = GH.RECURSOS_MAPA, lh = 6.2 * k; pdf.addImage(R.logo, 'PNG', x, y, lh * R.logoProp, lh); t('GEO HORUS', x + lh * R.logoProp + 2 * k, y + 4.7 * k, 'titulo', 11, INK); y += lh + 7 * k;
  const tt = S.titulo || 15, tl = quebra(T(est.titulo), l, 'titulo', tt); t(tl, x, y, 'titulo', tt, S.faixa && S.faixa !== TINTA ? S.faixa : INK, { lineHeightFactor: 1.12 }); y += tl.length * tt * .397 * k - .6 * k;
  const st = quebra(area.nome, l, 'forte', 8.5); t(st, x, y, 'forte', 8.5, DEST); y += st.length * 3.5 * k; t(GH.areaTxt(area.ha), x, y, 'texto', 7, CINZA); y += 3.6 * k;
  const d = m.data ? GH.dataMapa(m.f.id, m.data) : ''; if (d) { t(d, x, y, 'texto', 7, CINZA); y += 3.6 * k; }
  y += 3 * k; const al = 21 * k; if (inc.localizacao && localizacao(pdf, Q, area, x, y, l, al)) y += al + 6 * k;
  // coluna 3 primeiro, para saber quanto sobra para a legenda: escala, norte, dados
  const z = GH.fusoDe(Q.epsg), fonte = m.tipo === 'geral' ? [...new Set(m.fontes.map(p => p.f.orgao))].map(o => o + ' (' + m.fontes.filter(p => p.f.orgao === o).map(p => (GH.tracoVetor(p.f.id, pd) || { nome: p.f.nome.split(' – ')[0] }).nome.toLowerCase()).join(', ') + ')').join('; ') + '.' : `${m.f.orgao}: ${(m.f.titulo || m.f.nome).replace(/\s*\([^)]*(escolha|ajustes)[^)]*\)/g, '')}.`;
  const ctx = []; if (m.f && m.data && /sentinel/i.test(m.f.nome + m.f.colecao + (m.f.titulo || ''))) ctx.push(T`Contém dados Copernicus Sentinel modificados, ${m.data.match(/\d{4}/)[0]}.`); if (Q.ctx.cita) ctx.push(Q.ctx.cita); if (Q.ctx.sombra) ctx.push(T('Relevo de fundo: Copernicus DEM, © DLR e.V. 2010-2014 e © Airbus Defence and Space GmbH 2014-2018, fornecido pelo COPERNICUS da União Europeia e ESA.'));
  if (op.meus && op.meus.length) ctx.push(T`Camadas adicionadas por quem fez o mapa: ${op.meus.map(c => c.nome).join(', ')}.`);
  // Dado de escala pequena num mapa de detalhe (ex.: vegetação do IBGE 1:250.000 num imóvel a 1:10.000): avisa o limite.
  const escDado = Math.max(0, ...(m.tipo === 'geral' ? m.fontes.map(p => escalaDoDado(p.f)) : m.f ? [escalaDoDado(m.f)] : []));
  if (escDado >= 5 * Q.esc) ctx.push(T`Dado feito na escala 1:${num(escDado)}: manchas pequenas, matas estreitas e beiras de rio não aparecem nesta escala. Para o imóvel, confira na imagem de satélite e em campo.`);
  const el = pd.elementos, aviso = T('Mapa automático e ilustrativo: não substitui peça técnica assinada por profissional habilitado.');
  // "Fontes e notas" desligado: fica só a fonte do dado (licenças pedem o crédito) e o aviso de mapa ilustrativo
  const inf = (inc.fontes ? [T`Projeção UTM, fuso ${z.fuso}, ${z.datum}, EPSG ${Q.epsg}.` + (nortes(Q, el) ? ' ' + nortes(Q, el) : ''), T`Fonte: ${fonte}`, est.norma, ...ctx, el.includes('aviso_exatidao') ? T('Sem classificação de exatidão (PEC, Decreto 89.817/1984).') : '', aviso] : [T`Fonte: ${fonte}`, ...(Q.ctx.sombra || (m.f && m.data && /sentinel/i.test(m.f.nome + m.f.colecao + (m.f.titulo || ''))) ? ctx.slice(0, 1) : []), aviso]).filter(Boolean).flatMap(s => quebra(s, l, 'texto', 5.8)), ai = inf.length * 2.55 * k, rn = 8.2 * k, temEsc = inc.escala || inc.norte, bloco = (temEsc ? 2 * rn + 5 * k : 0) + ai + 5 * k;
  const [x3, l3, y3] = cols[2]; let yb = y3 ?? base - bloco - 1 * k; const topo3 = yb;
  if (inc.norte) norte(pdf, x3 + l3 - rn - 1 * k, yb + rn + 1.5 * k, rn, INK);
  if (inc.escala) { t(T`Escala 1:${num(Q.esc)}`, x3, yb + 5 * k, 'titulo', 10.5, INK); escalaGrafica(pdf, Q, x3, yb + 12.5 * k, l3 - 2 * rn - 5 * k, INK); t(T`Válida impressa em ${Q.folha}, a 100%`, x3, yb + 18 * k, 'texto', 5.6, CINZA); }
  if (temEsc) yb += 2 * rn + 6.5 * k; t(inf, x3, yb, 'texto', 5.8, CINZA, { lineHeightFactor: 1.25 });
  // legenda
  if (!inc.legenda) return new Uint8Array(pdf.output('arraybuffer'));
  let [xl, ll, yl] = cols[1]; yl = yl ?? y; const fim = Q.deitada ? topo3 - 2 * k : base - 2 * k, contorno = { forma: 'contorno', cor: Q.corArea, nome: T('Limite da área') }; yl = sub(est.legenda ? T`Legenda: ${T(est.legenda)}` : T('Legenda'), xl, yl + 2 * k);
  const its = [...legenda, contorno, ...(m.vias ? [{ forma: 'linha', cor: GH.tracoBase(pd, 'rodovia'), nome: T('Estradas principais') }] : []), ...(Q.ctx.rios.length && !legenda.some(i => i.nome === T('Rios e córregos')) ? [{ forma: 'linha', cor: GH.tracoBase(pd, 'agua_linha'), nome: T('Rios e córregos') }] : []), ...(m.lagos ? [{ forma: 'area', cor: GH.tracoBase(pd, 'agua_area'), nome: T('Lagos e mar') }] : []), ...(Q.ctx.mun.length > 1 || Q.ctx.limites.length ? [{ forma: 'tracejado', cor: Q.corLimite, nome: T(Q.ctx.brasil ? 'Limite de município' : 'Limite administrativo') }] : []), ...(op.meusLegenda || [])].map(i => inc.numeros ? i : { ...i, ha: 0, txt: i.ha ? '' : i.txt }), tot = Math.max(area.ha, legenda.reduce((s, i) => s + (i.ha || 0), 0));
  if (its.some(i => i.ha)) { t(T('Área e % do total'), xl + ll, yl + .2 * k, 'texto', 5.8, CINZA, { align: 'right' }); yl += 3 * k; }
  let tam = 8, linhas, esp; for (; ; tam -= .4) { linhas = its.map(i => quebra(i.nome, ll - (i.ha ? 7.4 + 3.45 * tam : i.txt ? 7.4 + 2.4 * tam : 8) * k, 'texto', tam)); esp = linhas.reduce((s, n) => s + (n.length * tam * .43 + 1.3) * k, 0); if (yl + esp <= fim || tam < 5) break; }
  for (let i = 0; i < its.length; i++) { const it = its[i], h = linhas[i].length * tam * .43 * k, my = yl + tam * .2 * k; if (yl + h > fim + 1 * k) break; amostra(pdf, it, xl, my - 1.35 * k, 5.4 * k, 2.7 * k, k); t(linhas[i], xl + 7.4 * k, yl + tam * .33 * k, 'texto', tam, INK, { lineHeightFactor: 1.22 }); if (it.ha) { t(GH.unidade === 'us' ? num(it.ha * 2.4710538, it.ha < 40 ? 1 : 0) + ' ac' : num(it.ha, it.ha < 100 ? 1 : 0) + ' ha', xl + ll - 1.23 * tam * k, yl + tam * .33 * k, 'forte', tam, INK, { align: 'right' }); t(it.ha / tot < .0005 ? '<' + num(.1, 1) + '%' : num(100 * it.ha / tot, it.ha / tot < .1 ? 1 : 0) + '%', xl + ll, yl + tam * .33 * k, 'texto', tam, CINZA, { align: 'right' }); } else if (it.txt) t(it.txt, xl + ll, yl + tam * .33 * k, 'forte', tam, INK, { align: 'right' }); yl += h + 1.3 * k; }
  if (est.nota && yl + 4 * k < fim) t(quebra(T(est.nota), ll, 'texto', 6.2), xl, yl + 2.5 * k, 'texto', 6.2, CINZA);
  return new Uint8Array(pdf.output('arraybuffer'));
}
function amostra(pdf, i, x, y, l, a, k) {
  pdf.setLineWidth(.2 * k); if (i.forma === 'area') { pdf.setFillColor(i.claro ? mistura(['#FFFFFF', i.cor], .25) : i.cor); pdf.setDrawColor(i.claro ? i.cor : '#8A9A9A'); pdf.rect(x, y, l, a, 'FD'); if (i.hachura) { pdf.setDrawColor('#7A8484'); pdf.setLineWidth(.12 * k); for (let d = 1.1 * k; d < l + a; d += 1.1 * k) { const u0 = Math.max(0, d - a), u1 = Math.min(l, d); pdf.line(x + u0, y + a - (d - u0), x + u1, y + a - (d - u1)); } } return; }
  if (i.forma === 'ponto') { pdf.setFillColor(i.cor); pdf.circle(x + l / 2, y + a / 2, .95 * k, 'F'); return; }
  pdf.setDrawColor(i.cor); if (i.forma === 'contorno') { pdf.setLineWidth(.65 * k); pdf.rect(x + .3 * k, y + .2 * k, l - .6 * k, a - .4 * k, 'S'); return; }
  pdf.setLineWidth(.45 * k); if (i.forma === 'tracejado') pdf.setLineDashPattern([1.1 * k, .6 * k], 0); pdf.line(x, y + a / 2, x + l, y + a / 2); pdf.setLineDashPattern([], 0);
}

/* ---------- Entrada ---------- */
GH.prepararFolha = async function (area, folha, sinal) { // quadro e entorno servem para todos os mapas da mesma folha
  const Q = quadro(area, folha); Q.ctx = await buscarContexto(Q, area, sinal);
  const cv = document.createElement('canvas'), f = Math.max(1, Math.sqrt(Q.w * Q.h / 2e6)), w = cv.width = Math.ceil(Q.w / f), h = cv.height = Math.ceil(Q.h / f), cx = cv.getContext('2d', { willReadFrequently: true }); cx.scale(w / Q.w, h / Q.h); caminhoArea(cx, Q, area); cx.fill('evenodd'); const d = cx.getImageData(0, 0, w, h).data; Q.dentroPx = (x, y) => d[4 * (Math.min(h - 1, Math.floor(y * h / Q.h)) * w + Math.min(w - 1, Math.floor(x * w / Q.w))) + 3] > 127;
  Q.mascara = g => GH.mascaraArea(g, area, proj4(GH.defCrs(4326), g.def)); return Q;
};
GH.fazerMapa = async function (Q, area, m, zip, op, sinal) {
  const cv = document.createElement('canvas'); cv.width = Q.w; cv.height = Q.h; const cx = cv.getContext('2d'), extras = [], pd = op.padrao, E = op.estilos || {}; let legenda = [];
  cx.fillStyle = '#ECEFEE'; cx.fillRect(0, 0, Q.w, Q.h); if (Q.ctx.sombra) { cx.imageSmoothingQuality = 'high'; cx.drawImage(Q.ctx.sombra, 0, 0, Q.w, Q.h); }
  if (m.tipo === 'imagem') legenda = await pintarImagem(cx, Q, area, await abrirTif(m.im, zip), m.est = estCom(m.est, E[m.f.id]), sinal, E[m.f.id]); else if (m.tipo === 'tema') legenda = pintarTema(cx, Q, m, E[m.f.id], extras);
  const foto = m.est.tipo === 'foto', azul = GH.tracoBase(pd, 'agua_linha'); Q.corLimite = pd.id === 'produto' ? '#6F8283' : GH.tracoBase(pd, 'limite');
  m.lagos = !foto && m.tipo !== 'imagem' && Q.ctx.agua.length > 0 && !(m.fontes || []).some(p => /_agua/.test(p.f.id)); if (m.lagos && m.tipo === 'geral') { cx.fillStyle = GH.tracoBase(pd, 'agua_area'); for (const x of Q.ctx.agua) { traco(cx, Q, x.geometry); cx.fill('evenodd'); } } else m.lagos = false;
  m.vias = m.tipo === 'geral' && Q.ctx.vias.length > 0 && !m.fontes.some(p => /vias|rodovias/.test(p.f.id)); if (m.vias) for (const x of Q.ctx.vias) { traco(cx, Q, x.geometry); cx.strokeStyle = 'rgba(255,255,255,.85)'; cx.lineWidth = mmPx(Q, .7); cx.stroke(); cx.strokeStyle = GH.tracoBase(pd, 'rodovia'); cx.lineWidth = mmPx(Q, x.properties.class === 'motorway' ? .5 : .32); cx.stroke(); }
  cx.lineJoin = 'round'; cx.strokeStyle = Q.corLimite; cx.lineWidth = mmPx(Q, .25); cx.setLineDash([mmPx(Q, 1.5), mmPx(Q, .8)]); for (const x of [...Q.ctx.mun, ...Q.ctx.limites]) { traco(cx, Q, x.geometry); cx.stroke(); } cx.setLineDash([]);
  if (m.tipo === 'geral') legenda = pintarGeral(cx, Q, m.fontes, extras, pd, E);
  for (const x of Q.ctx.rios) { traco(cx, Q, x.geometry); if (foto) { cx.strokeStyle = 'rgba(255,255,255,.6)'; cx.lineWidth = mmPx(Q, .55); cx.stroke(); } cx.strokeStyle = azul; cx.lineWidth = mmPx(Q, .28); cx.stroke(); }
  const meusLegenda = pintarMeus(cx, Q, op.meus, extras);
  Q.corArea = foto ? '#F2C230' : TINTA; caminhoArea(cx, Q, area); cx.strokeStyle = foto ? 'rgba(11,52,57,.8)' : 'rgba(255,255,255,.9)'; cx.lineWidth = mmPx(Q, 1.1); cx.stroke(); cx.strokeStyle = Q.corArea; cx.lineWidth = mmPx(Q, .6); cx.stroke();
  const pdf = folhaPdf(Q, area, m, legenda, cv.toDataURL('image/jpeg', .9), { ...op, meusLegenda }, extras);
  const mi = document.createElement('canvas'), e = 480 / Math.max(Q.w, Q.h); mi.width = Math.round(Q.w * e); mi.height = Math.round(Q.h * e); const cm = mi.getContext('2d'); cm.imageSmoothingQuality = 'high'; cm.drawImage(cv, 0, 0, mi.width, mi.height); const miniatura = mi.toDataURL('image/jpeg', .85); cv.width = cv.height = 0;
  return { pdf, miniatura, titulo: T(m.est.titulo), escala: Q.esc, folha: Q.folha, legenda };
};
}
