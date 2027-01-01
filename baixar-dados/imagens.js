/* Imagens de satélite e rasters: lê só os pixels da área dentro de arquivos COG públicos.
   A lógica é a mesma do plugin (stac.py): nuvem medida DENTRO da área e mosaico sem nuvem. */
'use strict';
{
const GH = window.GH, T = GH.T;
const MAX_PX = 24e6;       // acima disso o navegador sofre: a resolução é reduzida e avisada
const MAX_CENAS = 24, MAX_MOSAICO = 8, MAX_MOSAICO_ALVO = 16; // imagem antiga: mais nuvem e listras, junta mais datas

/* ---------- Sistemas de coordenadas ---------- */
function def(epsg) {
  if (epsg === 4326 || epsg === 4674) return '+proj=longlat +ellps=GRS80 +no_defs';
  if (epsg > 32600 && epsg <= 32660) return `+proj=utm +zone=${epsg - 32600} +datum=WGS84 +units=m +no_defs`;
  if (epsg > 32700 && epsg <= 32760) return `+proj=utm +zone=${epsg - 32700} +south +datum=WGS84 +units=m +no_defs`;
  if (epsg > 26900 && epsg <= 26923) return `+proj=utm +zone=${epsg - 26900} +ellps=GRS80 +units=m +no_defs`; // NAD83
  if (epsg >= 25828 && epsg <= 25838) return `+proj=utm +zone=${epsg - 25800} +ellps=GRS80 +units=m +no_defs`; // ETRS89
  if (epsg === 5070) return '+proj=aea +lat_0=23 +lon_0=-96 +lat_1=29.5 +lat_2=45.5 +x_0=0 +y_0=0 +ellps=GRS80 +units=m +no_defs';
  if (epsg >= 31965 && epsg <= 31976) return `+proj=utm +zone=${epsg - 31954} +ellps=GRS80 +units=m +no_defs`;
  if (epsg >= 31977 && epsg <= 31985) return `+proj=utm +zone=${epsg - 31960} +south +ellps=GRS80 +units=m +no_defs`;
  return null;
}
function epsgUtm(area) { // fuso UTM do centro da área, no referencial oficial: SIRGAS 2000 no Brasil, NAD83 nos EUA, ETRS89 na Europa, WGS 84 no resto
  const x = (area.bbox[0] + area.bbox[2]) / 2, y = (area.bbox[1] + area.bbox[3]) / 2, z = Math.floor((x + 180) / 6) + 1;
  if (area.regiao === 'eua' && z <= 19 && y > 0) return 26900 + z; if (area.regiao === 'europa' && z >= 28 && z <= 38) return 25800 + z;
  if (z >= 18 && z <= 25 && y < 0) return 31960 + z;
  if (z >= 18 && z <= 22 && y >= 0 && y < 6) return 31954 + z;
  return (y < 0 ? 32700 : 32600) + z;
}
GH.defCrs = def; GH.epsgUtm = epsgUtm;
GH.fusoDe = e => { if (e > 26900 && e <= 26923) return { datum: 'NAD83', fuso: e - 26900 + 'N' }; if (e >= 25828 && e <= 25838) return { datum: 'ETRS89', fuso: e - 25800 + 'N' }; const sir = e >= 31965 && e <= 31985, z = !sir ? e % 100 : e >= 31977 ? e - 31960 : e - 31954, sul = sir ? e >= 31977 : e > 32700; return { datum: sir ? 'SIRGAS 2000' : 'WGS 84', fuso: z + (sul ? 'S' : 'N') }; };
function crsDoTiff(k) {
  if (k.ProjectedCSTypeGeoKey && def(k.ProjectedCSTypeGeoKey)) return { epsg: k.ProjectedCSTypeGeoKey, def: def(k.ProjectedCSTypeGeoKey) };
  if (k.GTModelTypeGeoKey === 2) return { epsg: 4326, def: def(4326) };
  if (k.ProjCoordTransGeoKey === 24) return { epsg: null, def: `+proj=sinu +lon_0=${k.ProjCenterLongGeoKey ?? k.ProjNatOriginLongGeoKey ?? 0} +x_0=${k.ProjFalseEastingGeoKey ?? 0} +y_0=${k.ProjFalseNorthingGeoKey ?? 0} +R=${k.GeogSemiMajorAxisGeoKey ?? 6371007.181} +units=m +no_defs` }; // MODIS
  if (k.ProjCoordTransGeoKey === 11) return { epsg: null, def: `+proj=aea +lat_1=${k.ProjStdParallel1GeoKey} +lat_2=${k.ProjStdParallel2GeoKey} +lat_0=${k.ProjNatOriginLatGeoKey ?? k.ProjFalseOriginLatGeoKey ?? 0} +lon_0=${k.ProjNatOriginLongGeoKey ?? k.ProjFalseOriginLongGeoKey ?? 0} +x_0=${k.ProjFalseEastingGeoKey ?? k.ProjFalseOriginEastingGeoKey ?? 0} +y_0=${k.ProjFalseNorthingGeoKey ?? k.ProjFalseOriginNorthingGeoKey ?? 0} +ellps=GRS80 +units=m +no_defs` };
  throw new Error(T('sistema de coordenadas da imagem não reconhecido'));
}

/* ---------- Abrir e ler ---------- */
let pool = null; const abertos = new Map();
function descompressor() { if (pool === null) { try { pool = new GeoTIFF.Pool(Math.min(4, navigator.hardwareConcurrency || 2)); } catch { pool = undefined; } } return pool; }
/* O geotiff.js 3.0.5 lê a lista de posições dos blocos na ordem de bytes do computador, mesmo em arquivo big-endian ("MM",
   como o GeoServer do NLCD entrega). Aqui essa lista é invertida antes, para a leitura dele dar certo. */
/* Só inverte quando a leitura do geotiff.js deu posições fora do arquivo: o GeoTIFF do ES (2 blocos, "MM") ele lê certo,
   e inverter quebrava a leitura (27/12/2026). */
async function abrirBytes(b) {
  const t = await GeoTIFF.fromArrayBuffer(b), fd = (await t.getImage(0)).fileDirectory;
  const pos = (await fd.loadValue('TileOffsets')) || (await fd.loadValue('StripOffsets')) || [];
  if (Array.from(pos).every(o => o > 0 && o < b.byteLength)) return t;
  return GeoTIFF.fromArrayBuffer(ordemDosBytes(b));
}
function ordemDosBytes(b) {
  const v = new DataView(b); if (v.getUint16(0) !== 0x4D4D || v.getUint16(2) !== 42) return b;
  for (let ifd = v.getUint32(4); ifd;) {
    const n = v.getUint16(ifd);
    for (let i = 0; i < n; i++) {
      const e = ifd + 2 + 12 * i, tag = v.getUint16(e), tam = { 3: 2, 4: 4 }[v.getUint16(e + 2)], q = v.getUint32(e + 4); if (![273, 279, 324, 325].includes(tag) || !tam || tam * q <= 4) continue;
      for (let j = 0, o = v.getUint32(e + 8); j < q; j++, o += tam) if (tam === 4) v.setUint32(o, v.getUint32(o), true); else v.setUint16(o, v.getUint16(o), true);
    }
    ifd = v.getUint32(ifd + 2 + 12 * n);
  }
  return b;
}
async function abrir(url, bytes, ndFixo) { // bytes: arquivo que já veio inteiro (WCS)
  const chave = url.split('?')[0];
  if (!abertos.has(chave)) abertos.set(chave, (async () => {
    const t = bytes ? await abrirBytes(bytes) : await GeoTIFF.fromUrl(url, { blockSize: 65536, cacheSize: 1000 } /* menor que a janela lida, a biblioteca baixa tudo de novo */), n = await t.getImageCount(), im = await t.getImage(0), fd = im.fileDirectory;
    const mt = await fd.loadValue('ModelTransformation'), esc = (await fd.loadValue('ModelPixelScale')) || [mt[0], -mt[5]], tp = (await fd.loadValue('ModelTiepoint')) || [0, 0, 0, mt[3], mt[7], 0], paleta = await fd.loadValue('ColorMap'), k = im.getGeoKeys(), meio = k.GTRasterTypeGeoKey === 2 ? .5 : 0;
    const rx = esc[0], ry = esc[1], niveis = [{ im, f: 1, solto: !!bytes }]; // solto: o arquivo está na memória; passar os bytes aos ajudantes esvaziaria a cópia
    for (let i = 1; i < n; i++) { const o = await t.getImage(i), f = im.getWidth() / o.getWidth(); if (!(((await o.fileDirectory.loadValue('NewSubfileType')) || 0) & 4) && Math.abs(im.getHeight() / o.getHeight() / f - 1) < .05) niveis.push({ im: o, f }); }
    niveis.sort((a, b) => a.f - b.f);
    const nd = ndFixo ?? im.getGDALNoData();
    return { niveis, w: im.getWidth(), h: im.getHeight(), rx, ry, x0: tp[3] - (tp[0] + meio) * rx, y1: tp[4] + (tp[1] + meio) * ry, crs: crsDoTiff(k), nodata: Number.isFinite(nd) ? nd : null, bandas: im.getSamplesPerPixel(), cores: paleta ? Array.from(paleta) : null };
  })().catch(e => { abertos.delete(chave); throw e; }));
  return abertos.get(chave);
}
GH.limparCache = () => abertos.clear();

async function ler(nivel, janela, sinal) {
  for (let t = 0; ; t++) {
    try { return await nivel.im.readRasters({ window: janela, signal: sinal, ...(nivel.solto ? {} : { pool: descompressor() }) }); }
    catch (e) { if (sinal && sinal.aborted) throw e; if (t >= 2) throw new Error(T('a leitura da imagem foi interrompida')); await new Promise(s => setTimeout(s, 1500 * (t + 1))); }
  }
}

/* Cena dos fusos 1 e 60 cruza o meridiano 180 e o catálogo dá a ela a caixa do mundo inteiro: ela aparece em qualquer busca
   e, por ser de outro fuso, erra a área. Vale só a cena com um pedaço que toca mesmo a área. */
function tocaMesmo(g, [x0, y0, x1, y1]) {
  const ps = g && (g.type === 'Polygon' ? [g.coordinates] : g.type === 'MultiPolygon' ? g.coordinates : null); if (!ps) return true;
  return ps.some(([a]) => { let l = Infinity, o = Infinity, e = -Infinity, n = -Infinity; for (const [x, y] of a) { l = Math.min(l, x); e = Math.max(e, x); o = Math.min(o, y); n = Math.max(n, y); } if (e - l > 180) return x1 > 174 || x0 < -174; return l <= x1 && e >= x0 && o <= y1 && n >= y0; });
}

/* ---------- Grade de saída ---------- */
function criarGrade(meta, area) {
  const epsg = meta.crs.epsg || epsgUtm(area), d = def(epsg), p = proj4(def(4326), d);
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const [ax, ay, bx, by] of area.arestas) for (const t of [0, .25, .5, .75]) { const [x, y] = p.forward([ax + t * (bx - ax), ay + t * (by - ay)]); x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  let rx = meta.rx, ry = meta.ry, red = 1;
  while ((x1 - x0) / rx * (y1 - y0) / ry > (area.maxPx || MAX_PX)) { rx *= 2; ry *= 2; red *= 2; }
  const ox = meta.crs.epsg ? meta.x0 : 0, oy = meta.crs.epsg ? meta.y1 : 0; // alinhada aos pixels originais
  const c0 = Math.floor((x0 - ox) / rx + 1e-9), l0 = Math.floor((oy - y1) / ry + 1e-9);
  const g = { epsg, def: d, rx, ry, x0: ox + c0 * rx, y1: oy - l0 * ry, red };
  g.w = Math.max(1, Math.ceil((x1 - g.x0) / rx - 1e-9)); g.h = Math.max(1, Math.ceil((g.y1 - y0) / ry - 1e-9));
  g.dentro = mascaraArea(g, area, p); return g;
}
GH.mascaraArea = mascaraArea;
function mascaraArea(g, area, p) { // 1 dentro da área, 0 fora (desenhada em tiras para poupar memória)
  const m = new Uint8Array(g.w * g.h), T = 512, cv = document.createElement('canvas'); cv.width = g.w; cv.height = Math.min(T, g.h);
  const cx = cv.getContext('2d', { willReadFrequently: true });
  const aneis = area.multi.map(pol => pol.map(a => a.map(c => { const [x, y] = p.forward(c); return [(x - g.x0) / g.rx, (g.y1 - y) / g.ry]; })));
  for (let y = 0; y < g.h; y += T) {
    const l = Math.min(T, g.h - y); cx.clearRect(0, 0, g.w, T);
    for (const pol of aneis) { cx.beginPath(); for (const a of pol) { a.forEach(([px, py], i) => i ? cx.lineTo(px, py - y) : cx.moveTo(px, py - y)); cx.closePath(); } cx.fill('evenodd'); }
    const d = cx.getImageData(0, 0, g.w, l).data; for (let i = 0, j = y * g.w; i < l * g.w; i++, j++) m[j] = d[4 * i + 3] > 127 ? 1 : 0;
  }
  return m;
}

/* ---------- Reamostragem (vizinho mais próximo, com malha de controle como o GDAL) ---------- */
async function montar(urls, g, sinal, soBanda, ndCat = null) { // ndCat: valor vazio do catálogo, para arquivo que não o declara
  let saida = null, nd = null, cores = null, preenchido = new Uint8Array(g.w * g.h);
  for (const url of urls) {
    const s = await abrir(url), mesma = s.crs.def === g.def, p = mesma ? null : proj4(g.def, s.crs.def);
    const ndS = s.nodata ?? ndCat; if (nd === null) nd = ndS; cores = cores || s.cores;
    const alvo = Math.max(1, (p ? 1 : g.rx / s.rx)); let nivel = s.niveis[0];
    const escala = p ? escalaRel(g, s, p) : alvo; for (const n of s.niveis) if (n.f <= escala * 1.05) nivel = n;
    const P = 32, nx = Math.ceil(g.w / P) + 1, ny = Math.ceil(g.h / P) + 1, mx = new Float64Array(nx * ny), my = new Float64Array(nx * ny);
    let c0 = Infinity, c1 = -Infinity, l0 = Infinity, l1 = -Infinity;
    const W = nivel.im.getWidth(), H = nivel.im.getHeight(), fx = s.w / W, fy = s.h / H;
    for (let j = 0, k = 0; j < ny; j++) for (let i = 0; i < nx; i++, k++) {
      let x = g.x0 + (i * P + .5) * g.rx, y = g.y1 - (j * P + .5) * g.ry; if (p) [x, y] = p.forward([x, y]);
      const c = (x - s.x0) / s.rx / fx, l = (s.y1 - y) / s.ry / fy; mx[k] = c; my[k] = l;
      if (c < c0) c0 = c; if (c > c1) c1 = c; if (l < l0) l0 = l; if (l > l1) l1 = l;
    }
    const jan = [Math.max(0, Math.floor(c0) - 1), Math.max(0, Math.floor(l0) - 1), Math.min(W, Math.ceil(c1) + 2), Math.min(H, Math.ceil(l1) + 2)];
    if (jan[2] <= jan[0] || jan[3] <= jan[1]) continue; // esta cena não toca a área
    const r = await ler(nivel, jan, sinal), larg = jan[2] - jan[0], nb = soBanda ? 1 : r.length;
    if (!saida) saida = Array.from({ length: nb }, () => new r[0].constructor(g.w * g.h));
    let falta = 0;
    for (let y = 0; y < g.h; y++) {
      const j = Math.floor(y / P), v = (y - j * P) / P;
      for (let x = 0, o = y * g.w; x < g.w; x++, o++) {
        if (preenchido[o] || !g.dentro[o]) continue;
        const i = Math.floor(x / P), u = (x - i * P) / P, a = j * nx + i, b = a + 1, c = a + nx, d = c + 1;
        const cc = Math.floor((mx[a] * (1 - u) + mx[b] * u) * (1 - v) + (mx[c] * (1 - u) + mx[d] * u) * v), ll = Math.floor((my[a] * (1 - u) + my[b] * u) * (1 - v) + (my[c] * (1 - u) + my[d] * u) * v);
        if (cc < jan[0] || cc >= jan[2] || ll < jan[1] || ll >= jan[3]) { falta++; continue; }
        const q = (ll - jan[1]) * larg + cc - jan[0];
        if (ndS !== null) { let vazio = true; for (let z = 0; z < nb; z++) if (r[z][q] !== ndS) { vazio = false; break; } if (vazio) { falta++; continue; } }
        for (let z = 0; z < nb; z++) saida[z][o] = r[z][q];
        preenchido[o] = 1;
      }
      if (y % 512 === 511) { await new Promise(s => setTimeout(s)); if (sinal.aborted) throw new DOMException('cancelado', 'AbortError'); }
    }
    if (!falta) break;
  }
  if (!saida) throw new Error(T('a imagem não cobre a área'));
  return { bandas: saida, tem: preenchido, nodata: nd, cores };
}
function escalaRel(g, s, p) { const x = g.x0 + g.w / 2 * g.rx, y = g.y1 - g.h / 2 * g.ry, a = p.forward([x, y]), b = p.forward([x + g.rx, y]); return Math.hypot(b[0] - a[0], b[1] - a[1]) / s.rx; }

const VAZIO = { Uint8Array: 255, Uint16Array: 65535, Int16Array: -32768, Uint32Array: 4294967295, Int32Array: -2147483648, Float32Array: -9999 };
function fechar(r, g) { // escreve "sem dado" fora da área e onde a imagem não tem pixel
  const T = r.bandas[0].constructor.name, nd = r.nodata ?? VAZIO[T]; if (nd === undefined) throw new Error(GH.T`tipo de pixel não aceito: ${T}`);
  for (const b of r.bandas) for (let i = 0; i < b.length; i++) if (!r.tem[i]) b[i] = nd;
  return nd;
}

/* ---------- Catálogos STAC ---------- */
const chaves = new Map();
async function assinatura(href, sinal) { // leitura anônima, por conta e pasta (a chave por coleção não abre o MODIS)
  const u = new URL(href), col = u.hostname.split('.')[0] + '/' + u.pathname.split('/')[1], c = chaves.get(col); if (c && c.ate > Date.now() + 6e5) return c.t;
  const j = await GH.pedirJson('https://planetarycomputer.microsoft.com/api/sas/v1/token/' + col, null, sinal, 30);
  chaves.set(col, { t: j.token, ate: Date.parse(j['msft:expiry']) || Date.now() + 18e5 }); return j.token;
}
const ativo = (f, it, a) => it.assets[(f.apelidos && f.apelidos[it.collection] || {})[a] || a];
async function link(f, it, a, sinal) {
  const x = ativo(f, it, a); if (!x) return null; let h = x.href;
  if (f.assinar === 'pc' && new URL(h).hostname.endsWith('.blob.core.windows.net')) h += '?' + await assinatura(h, sinal);
  return h;
}
const links = async (f, cena, a, s) => (await Promise.all(cena.map(i => link(f, i, a, s)))).filter(Boolean);
const dia = it => (it.properties.datetime || it.properties.start_datetime || '').slice(0, 10);

async function procurar(f, area, op, sinal, meses = 18) {
  const itens = [], modo = f.modo || 'mosaico';
  for (const col of f.colecoes || [f.colecao]) {
    const p = { collections: col, bbox: area.bbox.join(), limit: modo === 'mosaico' ? 100 : 200 };
    if (modo === 'recente' && op.periodo) p.datetime = `${op.periodo[0]}T00:00:00Z/${op.periodo[1]}T23:59:59Z`; // um mês ou um ano escolhido
    else if (modo === 'recente') { const fim = new Date(), ini = new Date(fim - 864e5 * Math.max(op.dias, f.dias_min || 0)); p.datetime = ini.toISOString().slice(0, 19) + 'Z/' + fim.toISOString().slice(0, 19) + 'Z'; }
    if (modo === 'data_alvo') { // poucos meses em volta da data: numa janela longa viriam só as cenas mais novas
      const perto = n => new Date(Date.parse(f.data_alvo) + n * meses * 30 * 864e5).toISOString().slice(0, 10), a = perto(-1), b = perto(1);
      p.datetime = `${a > f.janela[0] ? a : f.janela[0]}T00:00:00Z/${b < f.janela[1] ? b : f.janela[1]}T23:59:59Z`;
    }
    if (modo !== 'mosaico') p.sortby = '-properties.datetime';
    let j; try { j = await GH.pedirJson(f.url + '/search', p, sinal, 120); } catch (e) { if (sinal.aborted || !p.sortby) throw e; delete p.sortby; j = await GH.pedirJson(f.url + '/search', p, sinal, 120); }
    itens.push(...(j.features || []).filter(x => tocaMesmo(x.geometry, area.bbox)));
  }
  if (!itens.length && modo === 'data_alvo' && meses < 200) return procurar(f, area, op, sinal, meses * 4); // satélite antigo tem anos sem nenhuma foto
  const id = f.filtro_id && new RegExp(f.filtro_id);
  return itens.filter(i => (!f.filtroAno || dia(i).startsWith(f.filtroAno)) && (!id || id.test(i.id)) && Object.entries(f.filtro_prop || {}).every(([k, v]) => i.properties[k] === v));
}
function cenas(f, itens, pts, op) {
  const grupos = new Map();
  for (const it of itens) {
    if (f.plataformas && !f.plataformas.includes(it.properties.platform)) continue;
    const cc = it.properties['eo:cloud_cover']; if (cc != null && cc > Math.max(op.nuvem * 3, 70)) continue;
    const k = (f.agrupar === 'ano' ? dia(it).slice(0, 4) : dia(it)) + '|' + it.collection; (grupos.get(k) || grupos.set(k, []).get(k)).push(it);
  }
  let l = [...grupos].map(([k, its]) => ({ dia: dia(its[0]), itens: its, cob: pts.filter(([x, y]) => its.some(i => i.geometry && GH.dentroGeo(i.geometry, x, y))).length / pts.length })).filter(c => c.cob >= .5);
  if (f.modo === 'data_alvo') {
    const alvo = Date.parse(f.data_alvo), pref = f.plataformas_pref || [], nota = c => { const r = pref.indexOf(c.itens[0].properties.platform); return Math.abs(Date.parse(c.dia) - alvo) / 864e5 + 180 * (r < 0 ? pref.length : r) - 30 * c.cob; };
    l.sort((a, b) => nota(a) - nota(b));
  } else { const ch = l.filter(c => c.cob >= .95).sort((a, b) => a.dia < b.dia ? 1 : -1), pa = l.filter(c => c.cob < .95).sort((a, b) => b.cob - a.cob); l = [...ch, ...pa]; }
  return l;
}
const ehNuvem = (m, v) => m.valores ? m.valores.includes(v) : m.bits.some(b => (v >> b) & 1);

/* Cobertura e nuvem dentro da área, lendo a máscara da cena em baixa resolução. */
async function medirNuvem(f, cena, pts, area, sinal) {
  let n = 0, nuv = 0; const feitos = new Uint8Array(pts.length);
  for (const u of await links(f, cena.itens, f.mascara.ativo, sinal)) {
    const s = await abrir(u), p = proj4(def(4326), s.crs.def), pix = pts.map(q => { const [x, y] = p.forward(q); return [(x - s.x0) / s.rx, (s.y1 - y) / s.ry]; });
    const passo = Math.sqrt((area.bbox[2] - area.bbox[0]) * (area.bbox[3] - area.bbox[1]) * 1.21e10 / 1e5) / s.rx; let nv = s.niveis[0]; for (const k of s.niveis) if (k.f <= Math.max(1, passo)) nv = k;
    const W = nv.im.getWidth(), H = nv.im.getHeight(), fx = s.w / W, fy = s.h / H, cs = pix.map(([c, l]) => [Math.floor(c / fx), Math.floor(l / fy)]), ok = cs.filter(([c, l]) => c >= 0 && l >= 0 && c < W && l < H);
    if (!ok.length) continue;
    const jan = [Infinity, Infinity, 0, 0]; for (const [c, l] of ok) { jan[0] = Math.min(jan[0], c); jan[1] = Math.min(jan[1], l); jan[2] = Math.max(jan[2], c + 1); jan[3] = Math.max(jan[3], l + 1); }
    const [d] = await ler(nv, jan, sinal), lg = jan[2] - jan[0];
    cs.forEach(([c, l], i) => { if (feitos[i] || c < 0 || l < 0 || c >= W || l >= H) return; const v = d[(l - jan[1]) * lg + c - jan[0]]; if ((f.mascara.ignorar || []).includes(v) || v === s.nodata) return; feitos[i] = 1; n++; if (ehNuvem(f.mascara, v)) nuv++; });
  }
  return { cob: n / pts.length, nuvem: n ? nuv / n : 1 };
}

/* Índices além do NDVI (mesmas fórmulas do plugin, stac.py), sobre a reflectância (0 a 1). Referências conferidas:
   EVI: Huete et al. (2002); SAVI: Huete (1988), L = 0,5; MSAVI: Qi et al. (1994); GNDVI: Gitelson et al. (1996);
   NDRE: Gitelson e Merzlyak (1994); CIgreen: Gitelson et al. (2003). A fórmula é escolhida pelo nome, nunca montada de texto. */
const nd = (a, b) => (a - b) / (a + b);
const FORMULAS = {
  ndvi: ([n, r]) => nd(n, r), gndvi: ([n, g]) => nd(n, g), ndre: ([n, re]) => nd(n, re), ndmi: ([n, s]) => nd(n, s), nbr: ([n, s]) => nd(n, s), ndwi: ([g, n]) => nd(g, n),
  evi: ([n, r, b]) => 2.5 * (n - r) / (n + 6 * r - 7.5 * b + 1),
  savi: ([n, r]) => 1.5 * (n - r) / (n + r + 0.5),
  msavi: ([n, r]) => (2 * n + 1 - Math.sqrt((2 * n + 1) ** 2 - 8 * (n - r))) / 2,
  ci_green: ([n, g]) => n / g - 1
};
const saidasDe = f => f.saidas || Object.entries(f.ativos || { [f.ativo]: '' }).map(([a, nome]) => ({ nome, bandas: [a] }));
// fator do catálogo vence o STAC (igual ao plugin): escala que a fonte não publica (HGB: valor do arquivo x 0,1 = t C/ha, guia ORNL DAAC)
const escala = (f, it, a) => { if (f.fator) return [+f.fator, 0]; const x = ativo(f, it, a), b = (x['raster:bands'] || x['eo:bands'] || [{}])[0] || {}; return [b.scale || 1, b.offset ?? b.scale_add ?? 0]; }; // o INPE publica a escala em eo:bands

/* Uma cena (ou várias, no mosaico sem nuvem): cada pixel vem da data mais nova limpa. */
async function construir(f, lista, area, sinal, passo) {
  const saidas = saidasDe(f), nomes = [...new Set(saidas.flatMap(s => s.bandas || s.indice))], mosaico = lista.length > 1;
  const prim = (await links(f, lista[0].itens, nomes[0], sinal)); if (!prim.length) throw new Error(T`a cena não tem a banda ${nomes[0]}`);
  const g = criarGrade(await abrir(prim[0]), area), total = g.dentro.reduce((s, v) => s + v, 0), acc = {}, usadas = [], limpo = new Uint8Array(g.w * g.h); let feitos = 0;
  const lerCena = async cena => {
    const rs = {}; await Promise.all(nomes.map(async a => { rs[a] = await montar(await links(f, cena.itens, a, sinal), g, sinal, false, ((ativo(f, cena.itens[0], a)['raster:bands'] || [{}])[0] || {}).nodata ?? null); }));
    let m = null; if (f.mascara) try { m = await montar(await links(f, cena.itens, f.mascara.ativo, sinal), g, sinal, true); } catch (e) { if (sinal.aborted || mosaico) throw e; }
    return { rs, m };
  };
  const adiante = new Map(), pedir = c => { if (c && !adiante.has(c)) { const p = lerCena(c); p.catch(() => {}); adiante.set(c, p); } return adiante.get(c); };
  for (const [ordem, cena] of lista.entries()) {
    passo(!cena.dia ? T('lendo os pixels da área') : mosaico ? T`juntando a cena de ${GH.data(cena.dia)}` : T`lendo ${GH.data(cena.dia)}`);
    if (ordem) for (const c of lista.slice(ordem + 1, ordem + 3)) pedir(c); // adianta as duas próximas
    const { rs, m } = await pedir(cena); adiante.delete(cena);
    if (f.mascara && !m) cena.semMascara = true;
    const ign = f.mascara && f.mascara.ignorar || [], tab = new Map(), nv = v => { let r = tab.get(v); if (r === undefined) tab.set(v, r = ehNuvem(f.mascara, v)); return r; };
    let ganhou = 0;
    for (let i = 0; i < limpo.length; i++) {
      if (!g.dentro[i] || limpo[i]) continue;
      if (mosaico && (!m.tem[i] || ign.includes(m.bandas[0][i]) || nv(m.bandas[0][i]))) continue;
      let com = 0; for (const a of nomes) com += rs[a].tem[i];
      if (mosaico ? com < nomes.length : !com) continue; // sem pixel nesta cena
      limpo[i] = m && m.tem[i] && nv(m.bandas[0][i]) ? 2 : 1; ganhou++; // 2 = nuvem (só na cena única): fica na foto, sai do índice
      if (lista[0] !== cena) for (const a of nomes) for (let b = 0; b < acc[a].bandas.length; b++) acc[a].bandas[b][i] = rs[a].bandas[b][i];
      if (lista[0] !== cena) for (const a of nomes) acc[a].tem[i] = 1;
    }
    if (cena === lista[0]) for (const a of nomes) { acc[a] = rs[a]; if (mosaico) acc[a].tem = limpo.slice(); }
    feitos += ganhou; if (ganhou) usadas.push([cena, ganhou]);
    if (mosaico) for (const a of [...nomes, ...(f.mascara ? [f.mascara.ativo] : [])]) for (const i of cena.itens) { const x = ativo(f, i, a); if (x) abertos.delete(x.href.split('?')[0]); } // libera memória
    if (mosaico && feitos >= .98 * total) break;
  }
  if (!feitos) throw new Error(T('nenhum pixel limpo nas cenas recentes'));
  const dias = usadas.map(u => u[0].dia).filter(Boolean).sort(), eti = !dias.length ? '' : dias.length > 1 ? `mosaico_${dias[0]}_a_${dias[dias.length - 1]}` : dias[0], it0 = usadas[0][0].itens[0], res = [], vazios = [];
  // índices primeiro: "fechar" escreve o valor vazio por cima das bandas
  const ehIndice = s => s.indice || s.formula ? 1 : 0;
  for (const s of [...saidas].sort((a, b) => ehIndice(b) - ehIndice(a))) {
    let bandas, nd, cores = null;
    if (s.formula && FORMULAS[s.formula]) { // índice de vegetação por fórmula; fora da faixa válida vira vazio
      const rs = s.bandas.map(k => acc[k]), es = s.bandas.map(k => escala(f, it0, k)), fn = FORMULAS[s.formula], [lo, hi] = s.faixa || [-1, 1], v = new Float32Array(g.w * g.h).fill(-9999), x = new Array(rs.length);
      for (let i = 0; i < v.length; i++) {
        if (limpo[i] !== 1 || rs.some(r => !r.tem[i])) continue;
        for (let k = 0; k < rs.length; k++) x[k] = rs[k].bandas[0][i] * es[k][0] + es[k][1];
        const q = fn(x); if (isFinite(q) && q >= lo && q <= hi) v[i] = q;
      }
      bandas = [v]; nd = -9999;
    } else if (s.indice) {
      const [a, b] = s.indice.map(k => acc[k]), [ca, cb] = s.canais || [0, 0], [[sa, oa], [sb, ob]] = s.indice.map(k => escala(f, it0, k)), v = new Float32Array(g.w * g.h).fill(-9999);
      for (let i = 0; i < v.length; i++) if (limpo[i] === 1 && a.tem[i] && b.tem[i]) { const x = a.bandas[ca][i] * sa + oa, y = b.bandas[cb][i] * sb + ob, q = (x - y) / (x + y); if (isFinite(q)) v[i] = Math.max(-1, Math.min(1, q)); }
      bandas = [v]; nd = -9999;
    } else if (s.escala || s.palsar_db) { // valor físico: escala publicada no catálogo, ou DN do radar ALOS em dB (JAXA)
      const a = acc[s.bandas[0]], [k, o] = s.escala ? escala(f, it0, s.bandas[0]) : [1, 0], nulos = new Set(s.nulos || []), v = new Float32Array(g.w * g.h).fill(-9999); let n = 0;
      for (let i = 0; i < v.length; i++) { const q = a.bandas[0][i]; if (!a.tem[i] || q === a.nodata || nulos.has(q) || (s.palsar_db && q <= 0)) continue; v[i] = s.palsar_db ? 20 * Math.log10(q) - 83 : q * k + o - (s.k_para_c ? 273.15 : 0); n++; }
      if (n < .5 * feitos) vazios.push(n ? T`${T(s.rotulo || s.nome)}: só ${Math.round(100 * n / feitos)}% da área tem valor nesta data` : T`${T(s.rotulo || s.nome)}: nada da área tem valor nesta data`);
      bandas = [v]; nd = -9999;
    } else if (s.db) {
      const a = acc[s.bandas[0]], v = new Float32Array(g.w * g.h).fill(-9999); for (let i = 0; i < v.length; i++) if (a.tem[i] && a.bandas[0][i] > 0) v[i] = 10 * Math.log10(a.bandas[0][i]); bandas = [v]; nd = -9999;
    } else { const rs = s.bandas.map(k => acc[k]); nd = fechar(rs[0], g); rs.slice(1).forEach(r => fechar(r, g)); bandas = rs.flatMap(r => r.bandas); if (s.canais) bandas = s.canais.map(i => bandas[i]); cores = rs.length === 1 ? rs[0].cores : null; }
    res.push({ nome: [f.id, s.nome, eti].filter(Boolean).join('_'), saida: s.nome, rotulo: (GH.EN && s.rotulo_en) || T(s.rotulo || ''), bandas, nodata: nd, cores, grade: g });
  }
  const cob = feitos / total;
  return { rasters: res, data: eti, dias, cob, cenas: usadas.map(([c, n]) => (c.itens.map(i => i.id).join(' + ')) + (mosaico ? T` (${Math.round(100 * n / feitos)}% dos pixels)` : '')).join(', '), nCenas: usadas.length, vazios, semMascara: lista[0].semMascara };
}

/* Imagens antigas em que a pessoa escolhe a data (o marco de 2008 é fixo). */
GH.dataLivre = f => f.modo === 'data_alvo' && f.id !== 'landsat_marco_2008';

/* Entrada: devolve {rasters, data, cenas, nuvem, avisos}. */
GH.baixarImagem = async function (f, area, op, sinal, passo) {
  if (GH.dataLivre(f) && op.alvo) { if (op.alvo < f.janela[0] || op.alvo > f.janela[1]) throw new Error(T('não existe imagem deste satélite na data escolhida')); f = { ...f, data_alvo: op.alvo }; }
  const avisos = []; let r;
  if (f.max_km2 && area.ha > f.max_km2 * 100) throw new Error(T`este dado aceita áreas de até ${GH.areaTxt(f.max_km2 * 100)}, a sua tem ${GH.areaTxt(area.ha)}`);
  if (f.tipo === 'hansen') r = await hansen(f, area, sinal, passo);
  else if (f.tipo === 'wcs') r = await wcs(f, area, sinal, passo);
  else {
    passo(T('procurando imagens')); const itens = await procurar(f, area, op, sinal), modo = f.modo || 'mosaico';
    if (!itens.length) throw new Error(T('nenhuma imagem para a área nesse período'));
    if (modo === 'mosaico') r = await construir(f, [{ dia: '', itens }], area, sinal, passo);
    else {
      const pts = GH.amostra(area), cs = cenas(f, itens, pts, op); if (!cs.length) throw new Error(T('nenhuma imagem cobre a área com os filtros de data e nuvem'));
      const lim = op.nuvem / 100, menos = op.criterio === 'menos_nuvem' && modo !== 'data_alvo'; // "a de menos nuvem no período": mede todas e fica com a mais limpa
      if (menos && !f.mascara) cs.sort((a, b) => (a.itens[0].properties['eo:cloud_cover'] ?? 100) - (b.itens[0].properties['eo:cloud_cover'] ?? 100));
      if (f.mascara) {
        let melhor = null;
        // mede 4 cenas por vez, sem perder a ordem de preferência
        for (let i = 0; i < Math.min(cs.length, MAX_CENAS) && !(melhor && melhor.boa && !menos); i += 4) {
          const lote = cs.slice(i, Math.min(i + 4, MAX_CENAS)); passo(T`medindo nuvem em ${GH.data(lote[0].dia)}`);
          const ms = await Promise.all(lote.map(c => medirNuvem(f, c, pts, area, sinal).catch(e => { if (sinal.aborted) throw e; return null; })));
          for (let k = 0; k < lote.length; k++) { const m = ms[k]; if (!m) continue; const nota = m.cob * (1 - m.nuvem); lote[k].util = nota; const boa = m.cob >= .9 && m.nuvem <= lim; if (window.GH_DEPURAR) console.warn(f.id, lote[k].dia, lote[k].itens[0].properties.platform, m.cob.toFixed(2), m.nuvem.toFixed(2));
            if (menos) { const p = m.cob >= .9 ? 2 - m.nuvem : nota; if (!melhor || p > melhor.p) melhor = { nota, p, c: lote[k], ...m, boa }; continue; } // cobre a área: ganha a de menos nuvem
            if (boa || !melhor || nota > melhor.nota) melhor = { nota, c: lote[k], ...m, boa }; if (boa) break; }
        }
        const boa = melhor && melhor.boa, cheias = modo === 'data_alvo' ? cs.filter(c => !(c.util < .1)).slice(0, MAX_MOSAICO_ALVO) : cs.filter(c => c.cob >= .9 && !(c.util < .05)).sort((a, b) => a.dia < b.dia ? 1 : -1).slice(0, MAX_MOSAICO);
        if (!boa && f.preencher && cheias.length > 1) { r = await construir(f, cheias, area, sinal, passo); avisos.push(modo === 'data_alvo' ? T`nenhuma data sozinha estava limpa: mosaico de ${r.nCenas} datas, cada pixel da data mais perto de ${GH.data(f.data_alvo)} sem nuvem` : T`nenhuma data sozinha estava limpa: mosaico de ${r.nCenas} datas, cada pixel da data mais nova sem nuvem`); }
        else if (!melhor || melhor.nota < .05) throw new Error(T('nenhuma cena limpa cobre a área: aumente o período de busca'));
        else { r = await construir(f, [melhor.c], area, sinal, passo); r.nuvem = Math.round(melhor.nuvem * 1000) / 10; if (!boa) avisos.push(T`nenhuma cena ficou limpa e completa: a melhor tem ${Math.round(100 * melhor.nuvem)}% de nuvem e cobre ${Math.floor(100 * melhor.cob)}% da área` + (/landsat-7/.test(melhor.c.itens[0].properties.platform) ? T(' (o Landsat 7 tem listras sem dado desde 2003)') : '')); }
        if (modo === 'data_alvo') { // distância até a data pedida; num mosaico vale a data mais longe que entrou
          const n = r.dias.map(d => Math.round((Date.parse(d) - Date.parse(f.data_alvo)) / 864e5)).sort((a, b) => Math.abs(b) - Math.abs(a))[0], q = Math.round(Math.abs(n) / 30), t = q > 23 ? T`${Math.round(q / 12)} anos` : T`${q} meses`, dt = GH.data(f.data_alvo);
          if (Math.abs(n) > 45) avisos.push((r.dias.length > 1 ? n > 0 ? T`tem pixel de até ${t} depois de ${dt}` : T`tem pixel de até ${t} antes de ${dt}` : n > 0 ? T`imagem de ${t} depois de ${dt}` : T`imagem de ${t} antes de ${dt}`) + (GH.dataLivre(f) ? '' : T(': confira antes de usar como prova do marco')));
        }
        if (r.semMascara) avisos.push(T('a máscara de nuvem desta cena não abriu: o índice pode ter nuvem'));
      } else {
        for (const c of cs.slice(0, 4)) { let t; try { t = await construir(f, [c], area, sinal, passo); } catch (e) { if (sinal.aborted) throw e; continue; } if (!r || t.cob > r.cob) r = t; if (t.cob >= .9) break; }
        if (!r) throw new Error(T('nenhuma imagem cobre a área nesse período'));
        if (modo === 'data_alvo') avisos.push(T('a nuvem não é medida neste satélite: confira a imagem no mapa'));
      }
    }
  }
  if (f.declive && area.regiao !== 'brasil') r.rasters.push(declividade(r.rasters[0], f.id)); // no Brasil já existe a do TOPODATA
  if (f.data) r.data = f.data;
  avisos.push(...(r.vazios || []));
  if (r.cob < .97) avisos.push(T`tem dado em ${Math.floor(100 * r.cob)}% da área`);
  if (r.rasters[0].grade.red > 1) avisos.push(T`área grande: pixel ${r.rasters[0].grade.red} vezes maior que o original`);
  return { ...r, avisos };
};
/* Relevo leve do quadro do mapa impresso (só para o sombreado de fundo). */
GH.relevoFundo = async (quadro, sinal) => (await GH.baixarImagem({ id: 'fundo', tipo: 'stac', url: 'https://planetarycomputer.microsoft.com/api/stac/v1', colecao: 'cop-dem-glo-30', ativo: 'data', assinar: 'pc', modo: 'mosaico' }, Object.assign(quadro, { maxPx: 1.6e6 }), { dias: 0, nuvem: 100 }, sinal, () => {})).rasters[0];
/* Servidores WCS: mandam um GeoTIFF já recortado no retângulo da área. */
/* WCS 1.0.0 dos órgãos estaduais (mesma fonte e mesmo jeito do plugin, raster.wcs): a grade nativa vem do DescribeCoverage
   e pede-se só a caixa da área, num GeoTIFF; o servidor recusa pedidos grandes, então o lado fica em até 4000 pixels. */
async function wcs10(f, area, sinal, passo) {
  const pede = async (q, tipo) => { for (let t = 0; ; t++) { try { const r = await fetch(f.url + '?' + new URLSearchParams(q), { signal: AbortSignal.any([sinal, AbortSignal.timeout(180000)]) }); if (!r.ok) throw new Error(T`o servidor respondeu com erro (${r.status})`); return tipo === 'xml' ? await r.text() : await r.arrayBuffer(); } catch (e) { if (sinal.aborted || t > 0) throw e.name === 'TypeError' || e.name === 'TimeoutError' ? new Error(T('o servidor não respondeu')) : e; await new Promise(s => setTimeout(s, 3000)); } } };
  passo(T('lendo a grade da imagem'));
  const x = new DOMParser().parseFromString(await pede({ service: 'WCS', version: '1.0.0', request: 'DescribeCoverage', coverage: f.cobertura }, 'xml'), 'application/xml');
  const grade = x.getElementsByTagNameNS('*', 'RectifiedGrid')[0], ofs = grade ? [...grade.getElementsByTagNameNS('*', 'offsetVector')].map(o => o.textContent.trim().split(/\s+/).map(Number)) : [];
  const srs = grade && grade.getAttribute('srsName') || '', epsg = +(srs.match(/(\d+)\s*$/) || [])[1];
  if (ofs.length < 2 || !def(epsg)) throw new Error(T('o serviço não descreveu a grade da imagem'));
  const rx = Math.abs(ofs[0][0]) || Math.abs(ofs[0][1]), ry = Math.abs(ofs[1][1]) || Math.abs(ofs[1][0]), p = proj4(def(4326), def(epsg)); let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const [ax, ay, bx, by] of area.arestas) for (const t of [0, .5]) { const [a, b] = p.forward([ax + t * (bx - ax), ay + t * (by - ay)]); x0 = Math.min(x0, a); x1 = Math.max(x1, a); y0 = Math.min(y0, b); y1 = Math.max(y1, b); }
  x0 -= 2 * rx; x1 += 2 * rx; y0 -= 2 * ry; y1 += 2 * ry;
  let w = Math.max(1, Math.ceil((x1 - x0) / rx)), h = Math.max(1, Math.ceil((y1 - y0) / ry)); const k = Math.max(w / 4000, h / 4000, 1); w = Math.max(1, Math.floor(w / k)); h = Math.max(1, Math.floor(h / k));
  passo(T('lendo os pixels da área'));
  const b = await pede({ service: 'WCS', version: '1.0.0', request: 'GetCoverage', coverage: f.cobertura, crs: 'EPSG:' + epsg, bbox: [x0, y0, x1, y1].join(','), width: w, height: h, format: 'GeoTIFF' }), v = new Uint8Array(b, 0, 2);
  if (!(v[0] === v[1] && (v[0] === 0x49 || v[0] === 0x4D))) throw new Error(T('o serviço não devolveu a imagem'));
  const u = 'wcs:' + f.id, s = await abrir(u, b); if (s.crs.epsg !== epsg) s.crs = { epsg, def: def(epsg) };
  const g = criarGrade(s, area), r = await montar([u], g, sinal), nd = fechar(r, g); let n = 0, tot = 0;
  for (let i = 0; i < g.dentro.length; i++) if (g.dentro[i]) { tot++; n += r.tem[i]; }
  return { rasters: [{ nome: f.id, saida: '', rotulo: '', bandas: r.bandas, nodata: nd, cores: r.cores, grade: g }], data: '', cob: n / tot, cenas: f.cobertura, vazios: k >= 1.5 ? [T`área grande: pixel ${Math.round(k)} vezes maior que o original`] : [] };
}
async function wcs(f, area, sinal, passo) {
  if (f.cobertura) return wcs10(f, area, sinal, passo);
  const p = proj4(def(4326), def(f.crs)); let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const [ax, ay, bx, by] of area.arestas) for (const t of [0, .5]) { const [x, y] = p.forward([ax + t * (bx - ax), ay + t * (by - ay)]); x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  const m = 2 * f.passo, rasters = []; let g = null, cob = 1; passo(T('lendo os pixels da área'));
  const arqs = await Promise.all(f.coberturas.map(async c => {
    const q = new URLSearchParams({ ...f.params, ...c.extra, coverageId: c.id }); q.append('subset', `${f.eixos[0]}(${x0 - m},${x1 + m})`); q.append('subset', `${f.eixos[1]}(${y0 - m},${y1 + m})`);
    for (let t = 0; ; t++) { try { const r = await fetch(f.url + '?' + q, { signal: AbortSignal.any([sinal, AbortSignal.timeout(90000)]) }), b = await r.arrayBuffer(), v = new Uint8Array(b, 0, 2); if (!r.ok || !(v[0] === v[1] && (v[0] === 0x49 || v[0] === 0x4D))) throw new Error(T`o servidor respondeu com erro (${r.status})`); return b; } catch (e) { if (sinal.aborted || t > 1) throw e.name === 'TypeError' || e.name === 'TimeoutError' ? new Error(T('o servidor não respondeu')) : e; await new Promise(s => setTimeout(s, 2000)); } }
  }));
  for (const [i, c] of f.coberturas.entries()) {
    const u = 'wcs:' + f.id + '/' + c.id, s = await abrir(u, arqs[i], f.nodata); if (s.crs.epsg !== f.crs) s.crs = { epsg: f.crs, def: def(f.crs) }; g = g || criarGrade(s, area);
    const r = await montar([u], g, sinal); let n = 0, tot = 0, bandas = r.bandas, nd;
    if (c.fator) { const v = new Float32Array(g.w * g.h).fill(-9999); for (let k = 0; k < v.length; k++) if (r.tem[k] && f.zero_vazio && !r.bandas[0][k]) r.tem[k] = 0; else if (r.tem[k]) v[k] = r.bandas[0][k] * c.fator; bandas = [v]; nd = -9999; } else nd = fechar(r, g);
    for (let k = 0; k < g.dentro.length; k++) if (g.dentro[k]) { tot++; n += r.tem[k]; } if (!i) cob = n / tot;
    rasters.push({ nome: [f.id, c.nome].filter(Boolean).join('_'), saida: c.nome, rotulo: (GH.EN && c.rotulo_en) || c.rotulo, bandas, nodata: nd, cores: r.cores, grade: g });
  }
  return { rasters, data: '', cob, cenas: f.coberturas.map(c => c.id).join(', ') };
}
/* Declividade em %, método de Horn (o mesmo do QGIS), a partir do relevo baixado. */
function declividade(r, id) {
  const g = r.grade, b = r.bandas[0], nd = r.nodata, v = new Float32Array(g.w * g.h).fill(-9999), geogr = g.epsg === 4326 || g.epsg === 4674;
  for (let l = 0; l < g.h; l++) { const my = geogr ? g.ry * 110574 : g.ry, mx = geogr ? g.rx * 111320 * Math.cos((g.y1 - (l + .5) * g.ry) * Math.PI / 180) : g.rx;
    for (let c = 0, o = l * g.w; c < g.w; c++, o++) { const z0 = b[o]; if (z0 === nd || !isFinite(z0)) continue; const z = (i, j) => { const x = c + i, y = l + j; if (x < 0 || y < 0 || x >= g.w || y >= g.h) return z0; const q = b[y * g.w + x]; return q === nd || !isFinite(q) ? z0 : q; };
      const a = z(-1, -1), e = z(0, -1), d = z(1, -1), f = z(-1, 0), h = z(1, 0), i = z(-1, 1), j = z(0, 1), k = z(1, 1); v[o] = 100 * Math.hypot(((d + 2 * h + k) - (a + 2 * f + i)) / (8 * mx), ((i + 2 * j + k) - (a + 2 * e + d)) / (8 * my)); } }
  return { nome: id + '_declividade', saida: 'declividade', rotulo: T('Declividade (%)'), bandas: [v], nodata: -9999, cores: null, grade: g };
}
async function hansen(f, area, sinal, passo) {
  const [x0, y0, x1, y1] = area.bbox, q = [], ver = f.url.replace(/\/$/, '').split('/').pop();
  for (let t = Math.ceil(y1 / 10) * 10; t > y0; t -= 10) for (let l = Math.floor(x0 / 10) * 10; l < x1; l += 10) q.push(`${String(Math.abs(t)).padStart(2, 0)}${t >= 0 ? 'N' : 'S'}_${String(Math.abs(l)).padStart(3, 0)}${l >= 0 ? 'E' : 'W'}`);
  let g = null, cob = 1; const rasters = [];
  for (const [k, nome] of Object.entries(f.ativos)) { passo(T('lendo os pixels da área')); const us = q.map(t => `${f.url}Hansen_${ver}_${k}_${t}.tif`); g = g || criarGrade(await abrir(us[0]), area); const r = await montar(us, g, sinal); rasters.push({ nome: f.id + '_' + nome, saida: nome, rotulo: '', nodata: fechar(r, g), bandas: r.bandas, cores: null, grade: g }); }
  return { rasters, data: '', cob, cenas: q.join(', ') };
}

/* ---------- Prévia no mapa: reprojeta para o mapa da tela e colore ---------- */
const RAMPA = { ndvi: [[-.2, 120, 80, 50], [.1, 214, 188, 130], [.35, 240, 232, 150], [.55, 140, 190, 90], [.75, 50, 135, 60], [.95, 10, 75, 40]], padrao: [[0, 38, 84, 124], [.25, 46, 140, 128], [.5, 170, 200, 120], [.75, 226, 178, 84], [1, 150, 72, 50]] };
const cor = (r, v) => { let i = 1; while (i < r.length - 1 && v > r[i][0]) i++; const a = r[i - 1], b = r[i], t = Math.max(0, Math.min(1, (v - a[0]) / (b[0] - a[0]))); return [1, 2, 3].map(k => a[k] + t * (b[k] - a[k])); };
GH.previa = function (r, area) {
  const [x0, y0, x1, y1] = area.bbox, my = y => Math.log(Math.tan(Math.PI / 4 + y * Math.PI / 360)), iy = m => (Math.atan(Math.exp(m)) - Math.PI / 4) * 360 / Math.PI;
  const m0 = my(y0), m1 = my(y1), W = 900, H = Math.max(1, Math.min(1600, Math.round(W * (m1 - m0) / ((x1 - x0) * Math.PI / 180)))), g = r.grade, p = proj4(def(4326), g.def), cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const cx = cv.getContext('2d'), im = cx.createImageData(W, H), idx = new Int32Array(W * H).fill(-1);
  for (let j = 0, o = 0; j < H; j++) { const y = iy(m1 - (j + .5) * (m1 - m0) / H); for (let i = 0; i < W; i++, o++) { const [a, b] = p.forward([x0 + (i + .5) * (x1 - x0) / W, y]), c = Math.floor((a - g.x0) / g.rx), l = Math.floor((g.y1 - b) / g.ry); if (c >= 0 && l >= 0 && c < g.w && l < g.h) { const k = l * g.w + c; if (g.dentro[k] && r.bandas[0][k] !== r.nodata) idx[o] = k; } } }
  const faixa = b => { const v = []; for (let i = 0; i < idx.length; i += 7) if (idx[i] >= 0) v.push(b[idx[i]]); v.sort((q, w) => q - w); return [v[Math.floor(v.length * .02)] || 0, v[Math.floor(v.length * .98)] || 1]; };
  const rgb = r.bandas.length === 3, u8 = r.bandas[0] instanceof Uint8Array, fs = rgb && u8 ? null : r.bandas.map(faixa);
  for (let o = 0; o < idx.length; o++) { const k = idx[o]; if (k < 0) continue; let c;
    if (rgb) c = r.bandas.map((b, z) => fs ? 255 * (b[k] - fs[z][0]) / (fs[z][1] - fs[z][0] || 1) : b[k]);
    else { const v = r.bandas[0][k]; if (r.cores) { const n = r.cores.length / 3; c = [0, 1, 2].map(z => r.cores[z * n + v] / 257); } else if (/ndvi/i.test(r.nome)) c = cor(RAMPA.ndvi, r.bandas[0] instanceof Int16Array ? v / 1e4 : v); else c = cor(RAMPA.padrao, (v - fs[0][0]) / (fs[0][1] - fs[0][0] || 1)); }
    im.data[4 * o] = c[0]; im.data[4 * o + 1] = c[1]; im.data[4 * o + 2] = c[2]; im.data[4 * o + 3] = 255; }
  cx.putImageData(im, 0, 0); return cv.toDataURL('image/png');
};
}
