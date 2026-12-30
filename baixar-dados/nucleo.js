/* Núcleo: geometria, recorte e gravação de arquivos. Nada aqui usa a rede.
   Coordenadas sempre [lon, lat]. A área de interesse (AOI) é um MultiPolygon. */
'use strict';
const GH = window.GH = window.GH || {};

/* ---------- Área de interesse ---------- */
GH.criarArea = function (nome, multi) {
  let x0 = 180, y0 = 90, x1 = -180, y1 = -90, ha = 0;
  const arestas = [];
  multi = multi.map(p => p.map(a => {
    const anel = a.map(c => [+c[0], +c[1]]);
    const u = anel[anel.length - 1];
    if (anel[0][0] !== u[0] || anel[0][1] !== u[1]) anel.push(anel[0].slice());
    return anel;
  }).filter(a => a.length >= 4)).filter(p => p.length);
  if (!multi.length) throw new Error(GH.T('a área não tem nenhum polígono fechado'));
  for (const pol of multi) pol.forEach((anel, k) => {
    ha += (k ? -1 : 1) * GH.areaAnelHa(anel);
    for (let i = 0; i < anel.length - 1; i++) {
      const [ax, ay] = anel[i], [bx, by] = anel[i + 1];
      if (!isFinite(ax + ay) || Math.abs(ax) > 180 || Math.abs(ay) > 90)
        throw new Error(GH.T('as coordenadas não estão em latitude e longitude'));
      arestas.push([ax, ay, bx, by]);
      x0 = Math.min(x0, ax); x1 = Math.max(x1, ax); y0 = Math.min(y0, ay); y1 = Math.max(y1, ay);
    }
  });
  // Faixas horizontais: cada consulta olha só as arestas da sua faixa de latitude.
  const N = Math.min(512, Math.max(1, arestas.length >> 1)), h = (y1 - y0) / N || 1;
  const faixas = Array.from({ length: N }, () => []);
  const fx = y => Math.max(0, Math.min(N - 1, Math.floor((y - y0) / h)));
  arestas.forEach((a, i) => { for (let k = fx(Math.min(a[1], a[3])); k <= fx(Math.max(a[1], a[3])); k++) faixas[k].push(i); });
  return { nome, multi, bbox: [x0, y0, x1, y1], ha, arestas, faixas, fx };
};

/* Área geodésica aproximada (esfera autálica), em hectares. */
GH.areaAnelHa = function (anel) {
  const R = 6371007.2, r = Math.PI / 180; let s = 0;
  for (let i = 0; i < anel.length - 1; i++)
    s += (anel[i + 1][0] - anel[i][0]) * r * (2 + Math.sin(anel[i][1] * r) + Math.sin(anel[i + 1][1] * r));
  return Math.abs(s * R * R / 2) / 1e4;
};

GH.dentro = function (area, x, y) {
  const b = area.bbox;
  if (x < b[0] || x > b[2] || y < b[1] || y > b[3]) return false;
  let d = false;
  for (const i of area.faixas[area.fx(y)]) {
    const [ax, ay, bx, by] = area.arestas[i];
    if ((ay > y) !== (by > y) && x < (bx - ax) * (y - ay) / (by - ay) + ax) d = !d;
  }
  return d;
};
GH.dentroGeo = function (geom, x, y) { // ponto em Polygon/MultiPolygon qualquer
  const ps = geom.type === 'Polygon' ? [geom.coordinates] : geom.type === 'MultiPolygon' ? geom.coordinates : [];
  return ps.some(p => {
    let d = false;
    for (const a of p) for (let i = 0, j = a.length - 1; i < a.length; j = i++)
      if ((a[i][1] > y) !== (a[j][1] > y) && x < (a[j][0] - a[i][0]) * (y - a[i][1]) / (a[j][1] - a[i][1]) + a[i][0]) d = !d;
    return d;
  });
};

/* Pontos regulares dentro da área: servem para medir cobertura e nuvem. */
GH.amostra = function (area, alvo = 900) {
  const [x0, y0, x1, y1] = area.bbox; let n = Math.ceil(Math.sqrt(alvo)), pts = [];
  for (let t = 0; t < 4; t++, n *= 2) {
    pts = [];
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
      const x = x0 + (i + .5) * (x1 - x0) / n, y = y0 + (j + .5) * (y1 - y0) / n;
      if (GH.dentro(area, x, y)) pts.push([x, y]);
    }
    if (pts.length >= alvo / 4) break;
  }
  return pts;
};

/* País da área: conta em qual país caem os pontos do limite e do centro. Perto da costa, procura em volta. */
GH.paisDe = function (area) {
  const pts = GH.amostra(area, 40); area.multi.forEach(p => p[0].forEach((c, i) => { if (i % Math.max(1, Math.ceil(p[0].length / 30)) === 0) pts.push(c); }));
  const acha = l => { const n = new Map(); for (const [c, ps, , cont] of GH.PAISES) { const k = l.filter(q => GH.dentroGeo({ type: 'MultiPolygon', coordinates: ps }, q[0], q[1])).length; if (k) n.set(c, [k, cont]); } return [...n].sort((a, b) => b[1][0] - a[1][0])[0]; };
  let r = acha(pts); for (const d of [.1, .3, .8]) { if (r) break; r = acha(pts.slice(0, 12).flatMap(([x, y]) => [[x + d, y], [x - d, y], [x, y + d], [x, y - d], [x + d, y + d], [x - d, y - d], [x + d, y - d], [x - d, y + d]])); }
  area.pais = r ? r[0] : ''; area.regiao = area.pais === 'BR' ? 'brasil' : area.pais === 'US' ? 'eua' : r && r[1][1] === 'Europe' && !['RU', 'BY', 'UA', 'MD'].includes(r[0]) ? 'europa' : 'mundo'; return area;
};

/* ---------- Recorte de vetores ---------- */
function caixa(coords, b = [Infinity, Infinity, -Infinity, -Infinity]) {
  if (typeof coords[0] === 'number') {
    b[0] = Math.min(b[0], coords[0]); b[1] = Math.min(b[1], coords[1]);
    b[2] = Math.max(b[2], coords[0]); b[3] = Math.max(b[3], coords[1]);
  } else for (const c of coords) caixa(c, b);
  return b;
}
function tocaBorda(area, b) { // alguma aresta da área passa pela caixa b?
  if (b[2] < area.bbox[0] || b[0] > area.bbox[2] || b[3] < area.bbox[1] || b[1] > area.bbox[3]) return false;
  for (let k = area.fx(b[1]); k <= area.fx(b[3]); k++) for (const i of area.faixas[k]) {
    const a = area.arestas[i];
    if (Math.max(a[0], a[2]) >= b[0] && Math.min(a[0], a[2]) <= b[2] && Math.max(a[1], a[3]) >= b[1] && Math.min(a[1], a[3]) <= b[3]) return true;
  }
  return false;
}
function cortaLinha(area, linha) {
  const partes = []; let atual = null;
  for (let i = 0; i < linha.length - 1; i++) {
    const [ax, ay] = linha[i], [bx, by] = linha[i + 1], ts = [0, 1];
    if (tocaBorda(area, [Math.min(ax, bx), Math.min(ay, by), Math.max(ax, bx), Math.max(ay, by)])) {
      const vistos = new Set();
      for (let k = area.fx(Math.min(ay, by)); k <= area.fx(Math.max(ay, by)); k++) for (const n of area.faixas[k]) {
        if (vistos.has(n)) continue; vistos.add(n);
        const [cx, cy, dx, dy] = area.arestas[n];
        const den = (bx - ax) * (dy - cy) - (by - ay) * (dx - cx); if (!den) continue;
        const t = ((cx - ax) * (dy - cy) - (cy - ay) * (dx - cx)) / den, u = ((cx - ax) * (by - ay) - (cy - ay) * (bx - ax)) / den;
        if (t > 0 && t < 1 && u >= 0 && u <= 1) ts.push(t);
      }
      ts.sort((p, q) => p - q);
    }
    for (let j = 0; j < ts.length - 1; j++) {
      const t0 = ts[j], t1 = ts[j + 1]; if (t1 - t0 < 1e-12) continue;
      const m = (t0 + t1) / 2, p = t => t === 0 ? [ax, ay] : t === 1 ? [bx, by] : [ax + t * (bx - ax), ay + t * (by - ay)];
      if (GH.dentro(area, ax + m * (bx - ax), ay + m * (by - ay))) {
        if (!atual) { atual = [p(t0)]; partes.push(atual); }
        atual.push(p(t1));
      } else atual = null;
    }
  }
  return partes;
}
const tira3d = c => typeof c[0] === 'number' ? [c[0], c[1]] : c.map(tira3d);

/* Devolve a feição recortada na área, ou null se nada sobrar.
   inteira = true: mantém a feição completa quando ela toca a área. */
GH.cortarLinha = (area, linha) => cortaLinha(area, linha); // usado pelos números da área
GH.recortar = function (area, f, inteira) {
  if (!f.geometry || !f.geometry.coordinates || !f.geometry.coordinates.length) return null;
  const t = f.geometry.type, c = tira3d(f.geometry.coordinates);
  const nova = (type, coordinates) => ({ type: 'Feature', properties: f.properties || {}, geometry: { type, coordinates } });
  if (t === 'Point') return GH.dentro(area, c[0], c[1]) ? nova(t, c) : null;
  if (t === 'MultiPoint') { const d = c.filter(p => GH.dentro(area, p[0], p[1])); return d.length ? nova(t, d) : null; }
  const b = caixa(c), borda = tocaBorda(area, b);
  let p0 = c; while (typeof p0[0] !== 'number') p0 = p0[0];
  if (!borda && b[0] >= area.bbox[0] && b[2] <= area.bbox[2] && b[1] >= area.bbox[1] && b[3] <= area.bbox[3])
    return GH.dentro(area, p0[0], p0[1]) ? nova(t, c) : null;
  if (/LineString$/.test(t)) {
    const partes = (t === 'LineString' ? [c] : c).flatMap(l => cortaLinha(area, l));
    if (!partes.length) return null;
    if (inteira) return nova(t, c);
    return partes.length === 1 ? nova('LineString', partes[0]) : nova('MultiLineString', partes);
  }
  if (/Polygon$/.test(t)) {
    const g = t === 'Polygon' ? [c] : c; let r;
    try { r = polygonClipping.intersection(g, area.multi); }
    catch (e) { f.semRecorte = true; return nova(t, c); } // geometria com defeito na origem: entrega inteira e avisa
    if (!r.length) return null;
    if (inteira) return nova(t, c);
    return r.length === 1 ? nova('Polygon', r[0]) : nova('MultiPolygon', r);
  }
  return null;
};

/* ---------- Gravação de vetores ---------- */
const txt = v => v == null ? '' : typeof v === 'object' ? JSON.stringify(v) : String(v);
const xml = v => txt(v).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' }[c]));
GH.escapar = xml;

GH.kml = function (nome, feats) {
  const co = l => l.map(p => p[0].toFixed(7) + ',' + p[1].toFixed(7)).join(' ');
  const pol = p => '<Polygon>' + p.map((a, i) => i ? `<innerBoundaryIs><LinearRing><coordinates>${co(a)}</coordinates></LinearRing></innerBoundaryIs>` : `<outerBoundaryIs><LinearRing><coordinates>${co(a)}</coordinates></LinearRing></outerBoundaryIs>`).join('') + '</Polygon>';
  const g = ({ type: t, coordinates: c }) => t === 'Point' ? `<Point><coordinates>${co([c])}</coordinates></Point>` : t === 'LineString' ? `<LineString><coordinates>${co(c)}</coordinates></LineString>` : t === 'Polygon' ? pol(c) : `<MultiGeometry>${c.map(k => g({ type: t.slice(5), coordinates: k })).join('')}</MultiGeometry>`;
  const chaves = feats[0] ? Object.keys(feats[0].properties) : [];
  const rotulo = chaves.find(k => /^(nome|name|no_|nm_)/i.test(k) && feats.some(f => f.properties[k])) || chaves.find(k => /nome|name|classe|species/i.test(k));
  return `<?xml version="1.0" encoding="UTF-8"?>\n<kml xmlns="http://www.opengis.net/kml/2.2"><Document><name>${xml(nome)}</name><Style id="s"><LineStyle><color>ff2e26d8</color><width>2</width></LineStyle><PolyStyle><color>402e26d8</color></PolyStyle></Style>` +
    feats.map(f => `<Placemark><name>${xml(rotulo ? f.properties[rotulo] : '')}</name><styleUrl>#s</styleUrl><ExtendedData>${Object.entries(f.properties).filter(([, v]) => v != null && v !== '').map(([k, v]) => `<Data name="${xml(k)}"><value>${xml(v)}</value></Data>`).join('')}</ExtendedData>${g(f.geometry)}</Placemark>`).join('\n') + '</Document></kml>';
};

const WGS84_PRJ = 'GEOGCS["GCS_WGS_1984",DATUM["D_WGS_1984",SPHEROID["WGS_1984",6378137.0,298.257223563]],PRIMEM["Greenwich",0.0],UNIT["Degree",0.0174532925199433]]';

/* Shapefile: um conjunto por tipo de geometria. Devolve {nome.ext: bytes}. */
/* Sistema de coordenadas do shapefile (modo avançado): WGS 84 (padrão), SIRGAS 2000 geográfico ou UTM do fuso da área.
   O .prj é escrito no formato ESRI, que o QGIS e o ArcGIS reconhecem. */
const GCS = { wgs: ['GCS_WGS_1984', 'D_WGS_1984', 'WGS_1984', 298.257223563], sirgas: ['GCS_SIRGAS_2000', 'D_SIRGAS_2000', 'GRS_1980', 298.257222101], nad83: ['GCS_North_American_1983', 'D_North_American_1983', 'GRS_1980', 298.257222101], etrs: ['GCS_ETRS_1989', 'D_ETRS_1989', 'GRS_1980', 298.257222101] };
const gcs = k => { const [g, d, e, f] = GCS[k]; return `GEOGCS["${g}",DATUM["${d}",SPHEROID["${e}",6378137.0,${f}]],PRIMEM["Greenwich",0.0],UNIT["Degree",0.0174532925199433]]`; };
GH.prjDe = function (epsg) {
  if (epsg === 4326) return WGS84_PRJ; if (epsg === 4674) return gcs('sirgas');
  const d = GH.defCrs(epsg), z = d && /zone=(\d+)/.exec(d); if (!z) return null; const sul = /\+south/.test(d), k = epsg >= 31965 && epsg <= 31985 ? 'sirgas' : epsg > 26900 && epsg <= 26923 ? 'nad83' : epsg >= 25828 && epsg <= 25838 ? 'etrs' : 'wgs';
  const nome = { sirgas: 'SIRGAS_2000', nad83: 'NAD_1983', etrs: 'ETRS_1989', wgs: 'WGS_1984' }[k] + `_UTM_Zone_${z[1]}${sul ? 'S' : 'N'}`;
  return `PROJCS["${nome}",${gcs(k)},PROJECTION["Transverse_Mercator"],PARAMETER["False_Easting",500000.0],PARAMETER["False_Northing",${sul ? '10000000.0' : '0.0'}],PARAMETER["Central_Meridian",${+z[1] * 6 - 183}.0],PARAMETER["Scale_Factor",0.9996],PARAMETER["Latitude_Of_Origin",0.0],UNIT["Meter",1.0]]`;
};
const mudaCoords = (c, fn) => typeof c[0] === 'number' ? fn(c) : c.map(x => mudaCoords(x, fn));
/* sis (opcional): { prj, fn } — fn leva [lon, lat] para o sistema de saída */
GH.shapefile = function (nome, feats, sis) {
  if (sis && sis.fn) feats = feats.map(f => ({ ...f, geometry: { type: f.geometry.type, coordinates: mudaCoords(f.geometry.coordinates, sis.fn) } }));
  const prj = (sis && sis.prj) || WGS84_PRJ;
  const grupos = { ponto: [], linha: [], poligono: [] }, saida = {};
  for (const f of feats) (/Point$/.test(f.geometry.type) ? grupos.ponto : /Line/.test(f.geometry.type) ? grupos.linha : grupos.poligono).push(f);
  const usados = Object.keys(grupos).filter(k => grupos[k].length);
  for (const k of usados) Object.assign(saida, umShape(usados.length > 1 ? nome + '_' + k : nome, k, grupos[k], prj));
  return saida;
};
function umShape(nome, tipo, feats, prj) {
  if (tipo === 'ponto') feats = feats.flatMap(f => f.geometry.type === 'Point' ? [f] : f.geometry.coordinates.map(c => ({ properties: f.properties, geometry: { type: 'Point', coordinates: c } })));
  const cod = { ponto: 1, linha: 3, poligono: 5 }[tipo];
  const orienta = (a, horario) => { let s = 0; for (let i = 0; i < a.length - 1; i++) s += (a[i + 1][0] - a[i][0]) * (a[i + 1][1] + a[i][1]); return (s > 0) === horario ? a : a.slice().reverse(); };
  const partes = f => { const { type: t, coordinates: c } = f.geometry;
    if (cod === 3) return t === 'LineString' ? [c] : c;
    return (t === 'Polygon' ? [c] : c).flatMap(p => p.map((a, i) => orienta(a, i === 0))); };
  const recs = feats.map(f => {
    if (cod === 1) { const v = new DataView(new ArrayBuffer(20)); v.setInt32(0, 1, true); v.setFloat64(4, f.geometry.coordinates[0], true); v.setFloat64(12, f.geometry.coordinates[1], true); return v; }
    const ps = partes(f), n = ps.reduce((s, p) => s + p.length, 0), v = new DataView(new ArrayBuffer(44 + 4 * ps.length + 16 * n)), b = caixa(ps);
    v.setInt32(0, cod, true); b.forEach((x, i) => v.setFloat64(4 + 8 * i, x, true)); v.setInt32(36, ps.length, true); v.setInt32(40, n, true);
    let o = 44 + 4 * ps.length, k = 0;
    ps.forEach((p, i) => { v.setInt32(44 + 4 * i, k, true); k += p.length; for (const c of p) { v.setFloat64(o, c[0], true); v.setFloat64(o + 8, c[1], true); o += 16; } });
    return v;
  });
  const total = recs.reduce((s, r) => s + 8 + r.byteLength, 100), shp = new Uint8Array(total), shx = new Uint8Array(100 + 8 * recs.length);
  const b = [Infinity, Infinity, -Infinity, -Infinity]; feats.forEach(f => caixa(f.geometry.coordinates, b));
  for (const [arr, tam] of [[shp, total], [shx, shx.length]]) {
    const v = new DataView(arr.buffer); v.setInt32(0, 9994); v.setInt32(24, tam / 2); v.setInt32(28, 1000, true); v.setInt32(32, cod, true); b.forEach((x, i) => v.setFloat64(36 + 8 * i, x, true));
  }
  const vs = new DataView(shp.buffer), vx = new DataView(shx.buffer); let o = 100;
  recs.forEach((r, i) => { vx.setInt32(100 + 8 * i, o / 2); vx.setInt32(104 + 8 * i, r.byteLength / 2); vs.setInt32(o, i + 1); vs.setInt32(o + 4, r.byteLength / 2); shp.set(new Uint8Array(r.buffer), o + 8); o += 8 + r.byteLength; });
  return { [nome + '.shp']: shp, [nome + '.shx']: shx, [nome + '.dbf']: dbf(feats), [nome + '.prj']: prj || WGS84_PRJ, [nome + '.cpg']: 'UTF-8' };
}
function dbf(feats) {
  const enc = new TextEncoder(), chaves = [...new Set(feats.flatMap(f => Object.keys(f.properties)))].slice(0, 250), nomes = new Set();
  const campos = (chaves.length ? chaves : ['id']).map(k => {
    const base = k.normalize('NFD').replace(/[^A-Za-z0-9_]/g, '').slice(0, 10) || 'campo'; let n = base, i = 1;
    while (nomes.has(n.toUpperCase())) { const s = '_' + i++; n = base.slice(0, 10 - s.length) + s; } nomes.add(n.toUpperCase());
    const vals = feats.map(f => f.properties[k]).filter(v => v != null);
    const num = vals.length && vals.every(v => typeof v === 'number' && isFinite(v) && Math.abs(v) < 1e15);
    if (num) { const dec = vals.every(Number.isInteger) ? 0 : 6; return { k, n, t: 'N', dec, w: Math.min(24, Math.max(1, ...vals.map(v => v.toFixed(dec).length))) }; }
    let w = 1; for (const v of vals) w = Math.max(w, Math.min(254, enc.encode(txt(v)).length)); return { k, n, t: 'C', dec: 0, w };
  });
  const tam = 1 + campos.reduce((s, c) => s + c.w, 0), cab = 33 + 32 * campos.length, out = new Uint8Array(cab + tam * feats.length + 1).fill(32), v = new DataView(out.buffer), d = new Date();
  out.fill(0, 0, cab); out[0] = 3; out[1] = d.getFullYear() - 1900; out[2] = d.getMonth() + 1; out[3] = d.getDate();
  v.setUint32(4, feats.length, true); v.setUint16(8, cab, true); v.setUint16(10, tam, true);
  campos.forEach((c, i) => { const o = 32 + 32 * i; out.set(enc.encode(c.n), o); out[o + 11] = c.t.charCodeAt(0); out[o + 16] = c.w; out[o + 17] = c.dec; });
  out[cab - 1] = 13; let o = cab;
  for (const f of feats) { o++; for (const c of campos) {
    const x = f.properties[c.k];
    if (x != null) { let s = c.t === 'N' ? enc.encode(x.toFixed(c.dec).padStart(c.w)) : enc.encode(txt(x));
      if (s.length > c.w) { let q = c.w; while (q > 0 && (s[q] & 0xC0) === 0x80) q--; s = s.subarray(0, q); } // não corta letra acentuada ao meio
      out.set(s, o); }
    o += c.w; } }
  out[o] = 26; return out;
}

/* ---------- GeoTIFF ---------- */
const deflate = async u8 => new Uint8Array(await new Response(new Blob([u8]).stream().pipeThrough(new CompressionStream('deflate'))).arrayBuffer());

/* Grava bandas (arrays do mesmo tipo) num GeoTIFF comprimido, em faixas.
   grade: {w, h, x0, y1, rx, ry, epsg}. cores: mapa de cores do TIFF original (classes). */
GH.geotiff = async function (bandas, grade, nodata, cores) {
  const { w, h } = grade, T = bandas[0].constructor, bytes = T.BYTES_PER_ELEMENT, n = bandas.length, flut = T === Float32Array, sinal = T === Int16Array;
  const porFaixa = Math.max(16, Math.min(h, Math.floor(1048576 / (w * n * bytes)) || 16)), faixas = [];
  for (let y = 0; y < h; y += porFaixa) {
    const l = Math.min(porFaixa, h - y), buf = new T(l * w * n);
    for (let b = 0; b < n; b++) { const src = bandas[b]; for (let i = 0, j = y * w, k = b; i < l * w; i++, j++, k += n) buf[k] = src[j]; }
    if (!flut) for (let r = 0; r < l; r++) for (let i = (r + 1) * w * n - 1, m = r * w * n + n; i >= m; i--) buf[i] -= buf[i - n]; // preditor horizontal
    faixas.push(await deflate(new Uint8Array(buf.buffer)));
  }
  const geo = grade.epsg === 4326 || grade.epsg === 4674, asc = s => new TextEncoder().encode(s + '\0');
  const u16 = a => new Uint8Array(new Uint16Array(a).buffer), u32 = a => new Uint8Array(new Uint32Array(a).buffer), f64 = a => new Uint8Array(new Float64Array(a).buffer);
  const S = 3, L = 4, D = 12, A = 2, tags = [
    [256, L, u32([w]), 1], [257, L, u32([h]), 1], [258, S, u16(Array(n).fill(bytes * 8)), n], [259, S, u16([8]), 1],
    [262, S, u16([cores ? 3 : n === 3 ? 2 : 1]), 1], [273, L, null, faixas.length], [277, S, u16([n]), 1], [278, L, u32([porFaixa]), 1],
    [279, L, u32(faixas.map(f => f.length)), faixas.length], [284, S, u16([1]), 1], [317, S, u16([flut ? 1 : 2]), 1]];
  if (cores) tags.push([320, S, u16(cores), cores.length]);
  tags.push([339, S, u16(Array(n).fill(flut ? 3 : sinal ? 2 : 1)), n], [33550, D, f64([grade.rx, grade.ry, 0]), 3], [33922, D, f64([0, 0, 0, grade.x0, grade.y1, 0]), 6]);
  const chaves = geo ? [1, 1, 0, 3, 1024, 0, 1, 2, 1025, 0, 1, 1, 2048, 0, 1, grade.epsg] : [1, 1, 0, 3, 1024, 0, 1, 1, 1025, 0, 1, 1, 3072, 0, 1, grade.epsg];
  tags.push([34735, S, u16(chaves), chaves.length]);
  if (nodata != null) { const s = asc(String(nodata)); tags.push([42113, A, s, s.length]); }
  const ifd = 8, fimIfd = ifd + 2 + 12 * tags.length + 4; let extra = fimIfd; const pos = tags.map(t => { const len = t[0] === 273 ? 4 * t[3] : t[2].length; if (len <= 4) return 0; const p = extra; extra += len + (len & 1); return p; });
  const offs = []; let o = extra; for (const f of faixas) { offs.push(o); o += f.length + (f.length & 1); }
  tags.find(t => t[0] === 273)[2] = u32(offs);
  const out = new Uint8Array(o), v = new DataView(out.buffer); v.setUint16(0, 0x4949); v.setUint16(2, 42, true); v.setUint32(4, ifd, true); v.setUint16(ifd, tags.length, true);
  tags.forEach((t, i) => { const p = ifd + 2 + 12 * i; v.setUint16(p, t[0], true); v.setUint16(p + 2, t[1], true); v.setUint32(p + 4, t[3], true); if (pos[i]) { v.setUint32(p + 8, pos[i], true); out.set(t[2], pos[i]); } else out.set(t[2], p + 8); });
  faixas.forEach((f, i) => out.set(f, offs[i]));
  return out;
};
