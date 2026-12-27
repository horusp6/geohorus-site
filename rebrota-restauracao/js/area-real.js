/* ============================================================================
   PradReal: transforma um KML/KMZ do Google Earth no terreno do jogo.
   Sem tela: roda no navegador e no Node (para os testes).

   Caminho dos dados:
     KML/KMZ -> polígono -> grade de 10 m (área + 1 km em volta)
     Sentinel-2 (vários meses) + ESA WorldCover -> o que cobre o chão hoje
     Copernicus DEM + drenagem do IBGE -> relevo, córregos, faixa de APP e baixadas
     NASA POWER -> chuva média de cada mês · IBGE -> bioma e solo
   Tudo é lido ao vivo pelo navegador. O arquivo não sai do aparelho: os serviços
   recebem só o retângulo em volta da área.

   O que o satélite NÃO vê (regenerantes, compactação, fertilidade, formigueiro) é
   estimativa do jogo e está marcado com [N].
   ============================================================================ */
(function (raiz) {
'use strict';
const PX = 10, MARGEM = 1000, MAXLADO = 4000; // metros por pixel, contorno lido em volta, maior área aceita
const PC = 'https://planetarycomputer.microsoft.com/api/', IBGE = 'https://geoservicos.ibge.gov.br/geoserver/ows';
const cl = (v, a, b) => v < a ? a : v > b ? b : v;

/* ---------- classes do chão ---------- */
const CLASSE = {
  1: {n: 'Mata', cor: '#1f7a3a'}, 2: {n: 'Arbustos ou capoeira baixa', cor: '#8db63c'}, 3: {n: 'Pasto ou capim', cor: '#e8d06a'},
  4: {n: 'Lavoura', cor: '#d98be0'}, 5: {n: 'Solo quase nu', cor: '#b5693c'}, 6: {n: 'Água', cor: '#2f7fd0'},
  7: {n: 'Construção', cor: '#d8443c'}, 8: {n: 'Brejo', cor: '#38b0a4'}
};
const PLANTAVEL = {2: 1, 3: 1, 4: 1, 5: 1, 8: 1};

/* ---------- KML e KMZ ---------- */
const semEnt = s => s.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1').replace(/<[^>]+>/g, '').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'").replace(/&amp;/g, '&').trim();
function anel(txt) {
  const m = /<(?:\w+:)?coordinates[^>]*>([\s\S]*?)<\/(?:\w+:)?coordinates>/i.exec(txt); if (!m) return null;
  const r = m[1].trim().split(/\s+/).map(p => p.split(',').slice(0, 2).map(Number)).filter(p => p.length === 2 && isFinite(p[0]) && isFinite(p[1]) && Math.abs(p[0]) <= 180 && Math.abs(p[1]) <= 90);
  if (r.length < 3) return null;
  const a = r[0], b = r[r.length - 1]; if (a[0] !== b[0] || a[1] !== b[1]) r.push([a[0], a[1]]);
  return r.length > 3 ? r : null;
}
/** Lê o texto de um KML. Devolve [{nome, polis}], onde polis = [[anel de fora, buraco, ...], ...] em lon/lat. */
function lerKML(txt) {
  const out = [], tag = (t, s) => [...s.matchAll(new RegExp(`<(?:\\w+:)?${t}\\b[^>]*>([\\s\\S]*?)<\\/(?:\\w+:)?${t}>`, 'gi'))].map(m => m[1]);
  for (const pm of tag('Placemark', txt)) {
    const nome = semEnt((tag('name', pm)[0] || '')).slice(0, 60), polis = [];
    for (const pg of tag('Polygon', pm)) { const f = anel(tag('outerBoundaryIs', pg)[0] || ''); if (f) polis.push([f, ...tag('innerBoundaryIs', pg).map(anel).filter(Boolean)]); }
    // quem desenhou com "caminho" em vez de "polígono": aceita se a linha dá a volta e termina perto do começo
    if (!polis.length) for (const l of tag('LineString', pm)) { const m = /<(?:\w+:)?coordinates[^>]*>([\s\S]*?)</i.exec(l), p = m ? m[1].trim().split(/\s+/).map(q => q.split(',').map(Number)) : []; if (p.length < 4) continue; const a = p[0], b = p[p.length - 1], f = anel(l); if (f && distM(a, b) < .15 * perimetro(f)) polis.push([f]); }
    if (polis.length) out.push({nome, polis});
  }
  return out;
}
/** KMZ é um zip: acha o primeiro .kml de dentro e devolve o texto. */
async function abrirKMZ(buf) {
  const v = new DataView(buf), n = v.byteLength; let e = -1;
  for (let i = n - 22; i >= Math.max(0, n - 65600); i--) if (v.getUint32(i, true) === 0x06054b50) { e = i; break; }
  if (e < 0) throw new Error('O KMZ está incompleto. Salve de novo no Google Earth.');
  let p = v.getUint32(e + 16, true); const q = v.getUint16(e + 10, true);
  for (let i = 0; i < q && p + 46 <= n; i++) {
    if (v.getUint32(p, true) !== 0x02014b50) break;
    const met = v.getUint16(p + 10, true), tam = v.getUint32(p + 20, true), solto = v.getUint32(p + 24, true), ln = v.getUint16(p + 28, true), le = v.getUint16(p + 30, true), lc = v.getUint16(p + 32, true), loc = v.getUint32(p + 42, true);
    const nome = new TextDecoder().decode(new Uint8Array(buf, p + 46, ln));
    if (/\.kml$/i.test(nome)) {
      if (solto > 30e6) throw new Error('O KML de dentro do KMZ é grande demais. Salve só a área que você quer.');
      const ini = loc + 30 + v.getUint16(loc + 26, true) + v.getUint16(loc + 28, true), d = new Uint8Array(buf, ini, tam);
      if (met === 0) return new TextDecoder().decode(d);
      if (met !== 8) throw new Error('Não consegui abrir este KMZ. Salve como KML.');
      const lei = new Blob([d]).stream().pipeThrough(new DecompressionStream('deflate-raw')).getReader(), partes = []; let tot = 0;
      for (;;) { const r = await lei.read(); if (r.done) break; tot += r.value.length; if (tot > 30e6) { lei.cancel(); throw new Error('O KML de dentro do KMZ é grande demais.'); } partes.push(r.value); }
      return new TextDecoder().decode(await new Blob(partes).arrayBuffer());
    }
    p += 46 + ln + le + lc;
  }
  throw new Error('Não achei nenhum KML dentro deste KMZ.');
}

/* ---------- geometria: metros numa projeção local, x para leste e y para o SUL (como no jogo) ---------- */
const kLat = f => 111132.92 - 559.82 * Math.cos(2 * f) + 1.175 * Math.cos(4 * f), kLon = f => 111412.84 * Math.cos(f) - 93.5 * Math.cos(3 * f);
function distM(a, b) { const f = (a[1] + b[1]) / 2 * Math.PI / 180; return Math.hypot((a[0] - b[0]) * kLon(f), (a[1] - b[1]) * kLat(f)); }
function perimetro(r) { let s = 0; for (let i = 1; i < r.length; i++) s += distM(r[i - 1], r[i]); return s; }
function dentro(polis, x, y) { for (const p of polis) { let d = false; for (const r of p) for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const a = r[i], b = r[j]; if ((a[1] > y) !== (b[1] > y) && x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0]) d = !d; } if (d) return true; } return false; }
const areaAnel = r => { let s = 0; for (let i = 1; i < r.length; i++) s += r[i - 1][0] * r[i][1] - r[i][0] * r[i - 1][1]; return Math.abs(s / 2); };
/** Grade de 10 m que cobre a área mais a margem. */
function grade(polis) {
  let w = 180, s = 90, e = -180, n = -90; for (const p of polis) for (const [x, y] of p[0]) { w = Math.min(w, x); e = Math.max(e, x); s = Math.min(s, y); n = Math.max(n, y); }
  const f = (s + n) / 2 * Math.PI / 180, kx = kLon(f), ky = kLat(f), larg = (e - w) * kx, alt = (n - s) * ky;
  if (Math.max(larg, alt) > MAXLADO) throw new Error(`A área tem ${(Math.max(larg, alt) / 1000).toFixed(1).replace('.', ',')} km de ponta a ponta. O limite é ${MAXLADO / 1000} km: desenhe um pedaço menor.`);
  const W = Math.ceil((larg + 2 * MARGEM) / PX), H = Math.ceil((alt + 2 * MARGEM) / PX), lon0 = w - (W * PX - larg) / 2 / kx, lat0 = n + (H * PX - alt) / 2 / ky;
  const g = {W, H, kx, ky, lon0, lat0, bbox: [lon0, lat0 - H * PX / ky, lon0 + W * PX / kx, lat0]};
  g.xy = p => [(p[0] - lon0) * kx, (lat0 - p[1]) * ky]; g.ll = (x, y) => [lon0 + x / kx, lat0 - y / ky];
  g.polis = polis.map(p => p.map(r => r.map(g.xy)));
  g.ha = g.polis.reduce((a, p) => a + areaAnel(p[0]) - p.slice(1).reduce((b, r) => b + areaAnel(r), 0), 0) / 1e4;
  if (g.ha < .1) throw new Error('A área tem menos de 0,1 hectare. O satélite enxerga quadrados de 10 metros: desenhe uma área maior.');
  g.dentro = new Uint8Array(W * H); for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) if (dentro(g.polis, (i + .5) * PX, (j + .5) * PX)) g.dentro[j * W + i] = 1;
  return g;
}

/* ---------- rede ---------- */
const espera = ms => new Promise(ok => setTimeout(ok, ms));
async function pega(url, op, seg, vezes) {
  let ult; for (let k = 0; k < (vezes || 3); k++) { if (k) await espera(900 * k); const ac = new AbortController(), t = setTimeout(() => ac.abort(), (seg || 40) * 1000);
    try { const r = await fetch(url, Object.assign({signal: ac.signal}, op)); if (r.ok) return await (/json/.test(r.headers.get('content-type') || '') ? r.json() : r.arrayBuffer()); ult = new Error('HTTP ' + r.status); if (r.status < 500 && r.status !== 429) break; } catch (e) { ult = e; } finally { clearTimeout(t); } }
  throw ult; }
/** Lê um .npy (uint8, uint16 ou float32) no formato [banda][linha][coluna]. */
function npy(buf) {
  const v = new DataView(buf), l = v.getUint8(6) > 1 ? v.getUint32(8, true) : v.getUint16(8, true), i0 = (v.getUint8(6) > 1 ? 12 : 10) + l, cab = new TextDecoder().decode(new Uint8Array(buf, i0 - l, l));
  const tipo = /'descr':\s*'([^']+)'/.exec(cab)[1], sh = /'shape':\s*\(([^)]*)\)/.exec(cab)[1].split(',').map(s => s.trim()).filter(Boolean).map(Number), T = {'|u1': Uint8Array, '<u2': Uint16Array, '<i2': Int16Array, '<f4': Float32Array, '<f8': Float64Array}[tipo];
  if (!T || /True/.test(/'fortran_order':\s*(\w+)/.exec(cab)[1])) throw new Error('Formato de imagem inesperado: ' + tipo);
  const d = new T(buf.slice(i0)), [nb, h, w] = sh, B = []; for (let b = 0; b < nb; b++) B.push(d.subarray(b * w * h, (b + 1) * w * h)); return B; // a última banda é a máscara
}
async function stac(colecao, bbox, extra) { return (await pega(PC + 'stac/v1/search', {method: 'POST', headers: {'content-type': 'application/json'}, body: JSON.stringify(Object.assign({collections: [colecao], bbox, limit: 100}, extra))})).features || []; }
const recorte = (g, col, item, q) => pega(`${PC}data/v1/item/bbox/${g.bbox.map(v => v.toFixed(7)).join(',')}/${g.W}x${g.H}.npy?collection=${col}&item=${encodeURIComponent(item)}&${q}`, {}, 60).then(npy);
/** Junta os quadros de uma base fixa (WorldCover, relevo) que cobrem a grade. */
async function mosaico(g, col, itens, q, vazio) { const o = new Float32Array(g.W * g.H).fill(vazio); let algum = 0; for (const it of itens) { const [a, m] = await recorte(g, col, it.id, q); for (let i = 0; i < o.length; i++) if (m[i] > 0 && o[i] === vazio) { o[i] = a[i]; algum = 1; } } if (!algum) throw new Error('Os satélites não têm dado de chão neste lugar. Se a área está no mar ou na borda do mapa, desenhe em terra firme.'); return o; }

/* ---------- Sentinel-2: o verde ao longo do ano ---------- */
const mediana = a => { a.sort((x, y) => x - y); const n = a.length; return n ? (n & 1 ? a[n >> 1] : (a[n / 2 - 1] + a[n / 2]) / 2) : NaN; };
async function sentinel(g, hoje) {
  const fim = hoje || new Date(), ini = new Date(+fim - 400 * 864e5), F = (await stac('sentinel-2-l2a', g.bbox, {datetime: ini.toISOString().slice(0, 19) + 'Z/' + fim.toISOString().slice(0, 19) + 'Z', query: {'eo:cloud_cover': {lt: 60}}}))
    .filter(f => f.bbox[0] <= g.bbox[0] && f.bbox[1] <= g.bbox[1] && f.bbox[2] >= g.bbox[2] && f.bbox[3] >= g.bbox[3]);
  // uma cena por mês, a menos nublada: assim entram a seca e a chuva
  const mes = {}; for (const f of F.sort((a, b) => a.properties['eo:cloud_cover'] - b.properties['eo:cloud_cover'])) { const k = f.properties.datetime.slice(0, 7); (mes[k] = mes[k] || []).push(f); }
  const fila = Object.values(mes).map(l => l[0]).sort((a, b) => a.properties['eo:cloud_cover'] - b.properties['eo:cloud_cover']).slice(0, 9);
  if (!fila.length) throw new Error('Nenhuma imagem do Sentinel-2 cobre a área inteira.');
  const n = g.W * g.H, cenas = [];
  const uma = async f => { try { const [b2, b3, b4, b8, scl, m] = await recorte(g, 'sentinel-2-l2a', f.id, 'assets=B02&assets=B03&assets=B04&assets=B08&assets=SCL&asset_as_band=true&nodata=0');
      const base = parseFloat(f.properties['s2:processing_baseline'] || '5'), off = base >= 4 ? 1000 : 0; // desde jan/2022 o produto soma 1000
      const nd = new Float32Array(n).fill(NaN), nw = new Float32Array(n).fill(NaN); let bons = 0, dA = 0, bA = 0;
      for (let i = 0; i < n; i++) { if (g.dentro[i]) dA++; const s = scl[i]; if (!m[i] || s < 2 || s === 3 || s >= 8 && s <= 10) continue; const r = Math.max(1, b4[i] - off), v = Math.max(1, b8[i] - off), gr = Math.max(1, b3[i] - off); nd[i] = (v - r) / (v + r); nw[i] = (gr - v) / (gr + v); bons++; if (g.dentro[i]) bA++; }
      if (bA / dA > .5) cenas.push({data: f.properties.datetime.slice(0, 10), nd, nw, rgb: [b4, b3, b2], off, limpo: bons / n, limpoArea: bA / dA}); } catch (e) { /* uma cena a menos não impede o resto */ } };
  for (let i = 0; i < fila.length && cenas.length < 6; i += 3) await Promise.all(fila.slice(i, i + 3).map(uma));
  if (cenas.length < 2) throw new Error('Só achei imagem com nuvem em cima da área. Tente de novo daqui a alguns dias.');
  const med = new Float32Array(n), min = new Float32Array(n), max = new Float32Array(n), agua = new Float32Array(n), t = [], u = [];
  for (let i = 0; i < n; i++) { t.length = u.length = 0; for (const c of cenas) if (c.nd[i] === c.nd[i]) { t.push(c.nd[i]); u.push(c.nw[i]); } med[i] = mediana(t); min[i] = t.length ? t[t.length > 4 ? 1 : 0] : NaN; max[i] = t.length ? t[t.length - 1] : NaN; agua[i] = mediana(u); }
  cenas.sort((a, b) => a.data < b.data ? 1 : -1);
  const bonita = cenas.slice().sort((a, b) => b.limpo - a.limpo)[0], rgb = new Uint8Array(n * 3), f = v => Math.round(cl(Math.pow(cl((v - bonita.off) / 2600, 0, 1), .75), 0, 1) * 255);
  for (let i = 0; i < n; i++) for (let b = 0; b < 3; b++) rgb[i * 3 + b] = f(bonita.rgb[b][i]);
  return {med, min, max, agua, datas: cenas.map(c => c.data), rgb, dataFoto: bonita.data};
}

/* ---------- o que cobre o chão ----------
   WorldCover dá a base (2021); o Sentinel-2 de hoje corrige o que mudou. */
function classificar(g, wc, s2, decl) {
  const n = g.W * g.H, k = new Uint8Array(n); let perdeu = 0;
  // régua local: 0 = capim típico daqui, 1 = mata típica daqui, medindo o verde do ano todo e o do período seco.
  // Acha a árvore que o mapa de 2021 não marcou, como a mata fina na beira de córrego. Limites escolhidos no olho, contra a imagem [N]
  const R = [[], [], [], []]; for (let i = 0; i < n; i++) if (s2.med[i] === s2.med[i]) { const a = wc[i] === 10 && s2.med[i] > .5 ? 0 : wc[i] === 30 ? 2 : -1; if (a >= 0) { R[a].push(s2.med[i]); R[a + 1].push(s2.min[i]); } }
  const [ma, mb, ca, cb] = R.map(a => a.length >= 200 ? mediana(a) : NaN), tem = ma - ca > .1 && mb - cb > .12, verde = i => tem ? Math.min((s2.med[i] - ca) / (ma - ca), (s2.min[i] - cb) / (mb - cb)) : -1;
  for (let i = 0; i < n; i++) { const w = wc[i], m = s2.med[i], cego = m !== m, amp = s2.max[i] - s2.min[i]; let c;
    if (w === 80 || !cego && s2.agua[i] > .05 && m < .15) c = 6; else if (w === 50) c = 7; else if (w === 90) c = 8;
    else if (w === 10 || w === 95) { if (!cego && m < .5) { c = m < .25 ? 5 : 3; if (g.dentro[i]) perdeu++; } else c = 1; }
    else if (w === 40) c = 4; else if (w === 60 || !cego && m < .25) c = 5;
    else if (!cego && verde(i) >= .8) c = 1; else if (w === 20 || !cego && verde(i) >= .5) c = 2; else c = !cego && amp > .5 && s2.max[i] > .75 && s2.min[i] < .3 && !(decl && decl[i] > .15) ? 4 : 3; // chão que fica quase nu e volta forte no ano, em terreno plano: provável lavoura
    k[i] = c; }
  // tira pixel solto: vira a classe da maioria em volta
  const o = k.slice(), {W, H} = g; for (let j = 1; j < H - 1; j++) for (let i = 1; i < W - 1; i++) { const c = j * W + i, t = {}; let ig = 0; for (let b = -1; b < 2; b++) for (let a = -1; a < 2; a++) { const q = k[c + b * W + a]; t[q] = (t[q] || 0) + 1; if (q === k[c]) ig++; } if (ig === 1) o[c] = +Object.keys(t).sort((a, b) => t[b] - t[a])[0]; }
  // lavoura de menos de meio hectare costuma ser engano: volta a ser capim
  const vi = new Uint8Array(n); for (let c0 = 0; c0 < n; c0++) if (o[c0] === 4 && !vi[c0]) { const p = [c0]; vi[c0] = 1; for (let h = 0; h < p.length; h++) { const c = p[h], i = c % W; for (const v of [i ? c - 1 : -1, i < W - 1 ? c + 1 : -1, c - W, c + W]) if (v >= 0 && v < n && o[v] === 4 && !vi[v]) { vi[v] = 1; p.push(v); } } if (p.length < 50) for (const c of p) o[c] = 3; }
  return {classe: o, perdeu: perdeu * PX * PX / 1e4};
}

/* ---------- distâncias em metros até o que interessa (dois passes, 1 e √2) ---------- */
function distancia(W, H, eh) { const d = new Float32Array(W * H).fill(1e6), R = Math.SQRT2; for (let i = 0; i < d.length; i++) if (eh(i)) d[i] = 0;
  const v = (c, i, j, a, b, p) => { const x = i + a, y = j + b; if (x >= 0 && y >= 0 && x < W && y < H) d[c] = Math.min(d[c], d[y * W + x] + p); };
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const c = j * W + i; v(c, i, j, -1, 0, 1); v(c, i, j, 0, -1, 1); v(c, i, j, -1, -1, R); v(c, i, j, 1, -1, R); }
  for (let j = H - 1; j >= 0; j--) for (let i = W - 1; i >= 0; i--) { const c = j * W + i; v(c, i, j, 1, 0, 1); v(c, i, j, 0, 1, 1); v(c, i, j, 1, 1, R); v(c, i, j, -1, 1, R); }
  for (let i = 0; i < d.length; i++) d[i] *= PX; return d; }

/* ---------- relevo: por onde a água corre ----------
   Enche as depressões, manda cada pixel para o vizinho mais baixo e soma quanto terreno drena por ele. */
function relevo(g, dem) {
  const {W, H} = g, n = W * H, z = new Float32Array(n);
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { let s = 0, q = 0; for (let b = -2; b < 3; b++) for (let a = -2; a < 3; a++) { const x = i + a, y = j + b; if (x < 0 || y < 0 || x >= W || y >= H) continue; s += dem[y * W + x]; q++; } z[j * W + i] = s / q; }
  const decl = new Float32Array(n); for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const x0 = Math.max(0, i - 2), x1 = Math.min(W - 1, i + 2), y0 = Math.max(0, j - 2), y1 = Math.min(H - 1, j + 2); decl[j * W + i] = Math.hypot((z[j * W + x1] - z[j * W + x0]) / ((x1 - x0) * PX), (z[y1 * W + i] - z[y0 * W + i]) / ((y1 - y0) * PX)); }
  // fila de prioridade (monte binário) para encher as depressões a partir das bordas
  const ch = z.slice(), para = new Int32Array(n).fill(-1), visto = new Uint8Array(n), hp = [], ordem = [];
  const poe = c => { let i = hp.length; hp.push(c); while (i) { const p = (i - 1) >> 1; if (ch[hp[p]] <= ch[c]) break; hp[i] = hp[p]; i = p; } hp[i] = c; };
  const tira = () => { const t = hp[0], u = hp.pop(); if (hp.length) { let i = 0; for (;;) { let f = 2 * i + 1; if (f >= hp.length) break; if (f + 1 < hp.length && ch[hp[f + 1]] < ch[hp[f]]) f++; if (ch[hp[f]] >= ch[u]) break; hp[i] = hp[f]; i = f; } hp[i] = u; } return t; };
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) if (!i || !j || i === W - 1 || j === H - 1) { visto[j * W + i] = 1; poe(j * W + i); }
  while (hp.length) { const c = tira(); ordem.push(c); const i = c % W, j = c / W | 0; for (let b = -1; b < 2; b++) for (let a = -1; a < 2; a++) { const x = i + a, y = j + b, q = y * W + x; if (!a && !b || x < 0 || y < 0 || x >= W || y >= H || visto[q]) continue; visto[q] = 1; ch[q] = Math.max(z[q], ch[c] + 1e-4); para[q] = c; poe(q); } }
  // segue pela maior descida quando ela existe; senão, pelo caminho que encheu a depressão
  for (let c = 0; c < n; c++) { const i = c % W, j = c / W | 0; let m = 0, k = para[c]; if (!i || !j || i === W - 1 || j === H - 1) continue; for (let b = -1; b < 2; b++) for (let a = -1; a < 2; a++) { if (!a && !b) continue; const q = (j + b) * W + i + a, d = (ch[c] - ch[q]) / (a && b ? Math.SQRT2 : 1); if (d > m) { m = d; k = q; } } para[c] = k; }
  const ac = new Float32Array(n).fill(PX * PX / 1e4); for (let i = ordem.length - 1; i >= 0; i--) { const c = ordem[i]; if (para[c] >= 0) ac[para[c]] += ac[c]; } // em hectares
  return {z, decl, para, ac, ordem};
}
const AC_CORREGO = 15; // ha de terreno drenando para considerar um córrego provável [N]
/** Marca os córregos (linha oficial e, se pedido, os que o relevo sugere) e a altura de cada pixel acima da água. */
function agua(g, R, rios, usarRelevo) {
  const {W, H} = g, n = W * H, rio = new Uint8Array(n), risca = (a, b, v) => { const m = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 5) || 1; for (let i = 0; i <= m; i++) { const x = (a[0] + (b[0] - a[0]) * i / m) / PX | 0, y = (a[1] + (b[1] - a[1]) * i / m) / PX | 0; if (x >= 0 && y >= 0 && x < W && y < H) rio[y * W + x] = v; } };
  for (const l of rios) for (let i = 1; i < l.length; i++) risca(l[i - 1], l[i], 1);
  const dOf = distancia(W, H, c => rio[c] === 1), linhas = rios.map(l => ({of: 1, p: l}));
  if (usarRelevo) { const eh = c => R.ac[c] >= AC_CORREGO && dOf[c] > 60; // perto da linha oficial é o mesmo rio desenhado noutra escala
    for (let c = 0; c < n; c++) if (eh(c)) rio[c] = 2;
    const chega = new Uint8Array(n); for (let c = 0; c < n; c++) if (rio[c] === 2 && R.para[c] >= 0 && rio[R.para[c]] === 2) chega[R.para[c]] = 1;
    const usado = new Uint8Array(n); for (let c0 = 0; c0 < n; c0++) if (rio[c0] === 2 && !chega[c0]) { const l = []; let c = c0; while (c >= 0 && rio[c] === 2) { l.push([(c % W + .5) * PX, ((c / W | 0) + .5) * PX]); if (usado[c]) break; usado[c] = 1; c = R.para[c]; } for (let s = 0; s < 20 && c >= 0 && rio[c] !== 2 && l.length > 3; s++) { l.push([(c % W + .5) * PX, ((c / W | 0) + .5) * PX]); if (rio[c]) break; rio[c] = 3; c = R.para[c]; } // desce até encontrar o rio do mapa
      if (l.length > 3) linhas.push({of: 0, p: alisar(l)}); } }
  // altura acima da água mais próxima rio abaixo
  const alt = new Float32Array(n).fill(99); for (const c of R.ordem) alt[c] = rio[c] ? 0 : R.para[c] >= 0 && alt[R.para[c]] < 99 ? Math.max(0, alt[R.para[c]] + R.z[c] - R.z[R.para[c]]) : 99;
  return {rio, linhas, dRio: distancia(W, H, c => rio[c] > 0), alt};
}
const alisar = l => { for (let k = 0; k < 3; k++) l = l.map((p, i) => i && i < l.length - 1 ? [(l[i - 1][0] + 2 * p[0] + l[i + 1][0]) / 4, (l[i - 1][1] + 2 * p[1] + l[i + 1][1]) / 4] : p); return l; };

/* ---------- partes da área: as mesmas quatro do jogo ---------- */
function partes(g, k, A, dMata, decl) {
  const n = g.W * g.H, z = new Uint8Array(n); // 1 mata (beira) · 2 encosta · 3 margem · 4 brejo · 0 não se planta
  for (let i = 0; i < n; i++) { if (!PLANTAVEL[k[i]]) continue;
    if (k[i] === 8 || A.dRio[i] <= 50 && A.alt[i] <= 1 && decl[i] < .05) z[i] = 4; else if (A.dRio[i] <= 30) z[i] = 3; else if (dMata[i] <= 20) z[i] = 1; else z[i] = 2; }
  return z;
}
const PARTE = ['fora', 'mata', 'encosta', 'margem', 'brejo'];

/* ---------- IBGE e NASA ---------- */
async function wfs(g, camada, max) { const j = await pega(`${IBGE}?service=WFS&version=1.0.0&request=GetFeature&typeName=${camada}&outputFormat=application/json&srsName=EPSG:4326&maxFeatures=${max || 200}&bbox=${g.bbox.map(v => v.toFixed(6)).join(',')},EPSG:4326`, {}, 30, 2); if (!j.features) throw new Error('resposta inesperada do IBGE'); return j.features; }
const BC100 = {AC: 'CCAR:BC100_AC_2023_Trecho_Drenagem_L', AL: 'CCAR:BC100_AL_2022_Trecho_Drenagem_L', SE: 'CCAR:BC100_SE_2019_Trecho_Drenagem_L', RS: 'CCAR:BC100_RS_2021_Trecho_Drenagem_L'};
const polisDe = q => !q ? [] : q.type === 'Polygon' ? [q.coordinates] : q.type === 'MultiPolygon' ? q.coordinates : [];
const linhasDe = q => !q ? [] : q.type === 'LineString' ? [q.coordinates] : q.type === 'MultiLineString' ? q.coordinates : [];
function centro(g) { let x = 0, y = 0, n = 0; for (let i = 0; i < g.dentro.length; i++) if (g.dentro[i]) { x += i % g.W; y += i / g.W | 0; n++; } return g.ll((x / n + .5) * PX, (y / n + .5) * PX); }
const noPonto = (F, p) => F.find(f => dentro(polisDe(f.geometry), p[0], p[1]));
async function chuva(p) { const j = await pega(`https://power.larc.nasa.gov/api/temporal/climatology/point?parameters=PRECTOTCORR&community=AG&longitude=${p[0].toFixed(3)}&latitude=${p[1].toFixed(3)}&format=JSON`, {}, 30, 2), q = j.properties.parameter.PRECTOTCORR, d = [31, 28.25, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31]; return [0, ...['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'].map((m, i) => Math.round(q[m] * d[i]))]; }

/* ---------- ler tudo ---------- */
/** lugar = {nome, polis}. avisa(texto, fração) mostra o andamento. O que é opcional e falhar entra em `faltou`. */
async function ler(lugar, avisa, op) {
  op = op || {}; avisa = avisa || (() => {}); const g = grade(lugar.polis), c = centro(g), faltou = [], tenta = (nome, p) => p.catch(() => { faltou.push(nome); return null; });
  let feito = 0; const conta = (t, p) => p.then(v => { avisa(t, ++feito / 7); return v; });
  avisa('Buscando as imagens de satélite…', 0);
  const [s2, wc, dem, ch, uf, bio, solo] = await Promise.all([
    conta('Sentinel-2 lido', sentinel(g, op.hoje)),
    conta('Cobertura do solo lida', stac('esa-worldcover', g.bbox).then(F => mosaico(g, 'esa-worldcover', F.filter(f => /_2021_v200/.test(f.id)), 'assets=map', 0))),
    conta('Relevo lido', stac('cop-dem-glo-30', g.bbox).then(F => mosaico(g, 'cop-dem-glo-30', F, 'assets=data&resampling=bilinear', -9999)).then(d => { for (let i = 0; i < d.length; i++) if (d[i] === -9999) d[i] = 0; return d; })),
    conta('Chuva lida', tenta('chuva da região', chuva(c))),
    conta('Estado lido', tenta('estado', wfs(g, 'CCAR:BC250_2025_lml_unidade_federacao_a'))),
    conta('Bioma lido', tenta('bioma', wfs(g, 'CGMAT:qg_2025_240_bioma'))),
    conta('Solo lido', tenta('solo do IBGE', wfs(g, 'BDIA:pedo_area')))]);
  const pu = uf && noPonto(uf, c), sigla = pu ? Object.values(pu.properties).find(v => /^[A-Z]{2}$/.test(v)) || '' : '';
  avisa('Procurando os córregos…', .95); let rios = null, escRio = '';
  if (BC100[sigla]) { rios = await tenta('', wfs(g, BC100[sigla], 600)); if (rios) escRio = 'IBGE 1:100.000'; }
  if (!rios) { rios = await tenta('drenagem do IBGE', wfs(g, 'CCAR:BC250_2025_hid_trecho_drenagem_l', 600)); if (rios) escRio = 'IBGE 1:250.000'; }
  const pb = bio && noPonto(bio, c), ps = solo && noPonto(solo, c), limpa = s => String(s || '').replace(/\s+/g, ' ').trim();
  const D = {nome: lugar.nome || 'Minha área', g, s2, wc, dem, chuva: ch, uf: sigla, bioma: pb ? limpa(pb.properties.nm_bioma) : '', solo: ps ? limpa(ps.properties.legenda || [ps.properties.ordem, ps.properties.subordem, ps.properties.grande_gru].map(limpa).filter(Boolean).join(' ')) : '', soloP: ps ? ps.properties : null,
    rios: (rios || []).flatMap(f => linhasDe(f.geometry)).map(l => l.map(g.xy)), escRio, faltou: faltou.filter(Boolean)};
  return analisar(D, true);
}
/** Da leitura para o diagnóstico. Separado para poder ligar e desligar os córregos que o relevo sugere. */
function analisar(D, usarRelevo) {
  const {g} = D, n = g.W * g.H; if (!D.R) D.R = relevo(g, D.dem); if (!D.k) { const q = classificar(g, D.wc, D.s2, D.R.decl); D.k = q.classe; D.perdeu = q.perdeu; } if (!D.dMata) D.dMata = distancia(g.W, g.H, i => D.k[i] === 1);
  D.usarRelevo = usarRelevo; D.A = agua(g, D.R, D.rios, usarRelevo); D.z = partes(g, D.k, D.A, D.dMata, D.R.decl);
  const classes = {}, zonas = {mata: 0, encosta: 0, margem: 0, brejo: 0}; let tot = 0, app = 0, appSem = 0, ing = 0, mata1 = 0, n1 = 0, longe = 0, pl = 0;
  for (let i = 0; i < n; i++) { n1++; if (D.k[i] === 1) mata1++; if (!g.dentro[i]) continue; tot++; classes[D.k[i]] = (classes[D.k[i]] || 0) + 1; if (D.z[i]) { zonas[PARTE[D.z[i]]]++; pl++; if (D.dMata[i] > 100) longe++; } if (D.A.dRio[i] <= 30) { app++; if (D.k[i] !== 1 && D.k[i] !== 6) appSem++; } if (D.R.decl[i] > .2) ing++; }
  const ha = v => v / tot * g.ha; for (const q in classes) classes[q] = ha(classes[q]); for (const q in zonas) zonas[q] = ha(zonas[q]);
  D.res = {ha: g.ha, classes, zonas, plantavel: ha(pl), app: ha(app), appSem: ha(appSem), ingreme: ing / tot, mata1km: mata1 / n1, longe: pl ? longe / pl : 0, perdeu: D.perdeu, chuvaAno: D.chuva ? D.chuva.reduce((a, b) => a + b, 0) : 0};
  return D;
}

/* ---------- escolher o hectare ---------- */
/** Conta o que há num quadrado de 100 x 100 m com canto em x0,y0 (metros na grade). */
function conferir(D, x0, y0) { const c = {plantavel: 0, mata: 0, fora: 0, zonas: {}}; for (let j = 0; j < 20; j++) for (let i = 0; i < 20; i++) { const x = (x0 + i * 5 + 2.5) / PX | 0, y = (y0 + j * 5 + 2.5) / PX | 0, q = y * D.g.W + x; if (x < 0 || y < 0 || x >= D.g.W || y >= D.g.H || !D.g.dentro[q]) { c.fora++; continue; } if (D.k[q] === 1) c.mata++; if (D.z[q]) { c.plantavel++; const k = PARTE[D.z[q]]; c.zonas[k] = (c.zonas[k] || 0) + 1; } } c.plantavel /= 400; c.mata /= 400; c.fora /= 400; return c; }
/** O hectare com mais chão para plantar e mais situações diferentes. */
function sugerir(D) { let b = null; const {W, H, dentro: dn} = D.g, p = Math.max(1, Math.round(Math.sqrt(W * H) / 150)); for (let j = 0; j < H - 10; j += p) for (let i = 0; i < W - 10; i += p) { if (!dn[(j + 5) * W + i + 5]) continue; const c = conferir(D, i * PX, j * PX), nz = Object.values(c.zonas).filter(v => v >= 16).length, nota = Math.min(c.plantavel, .8) + nz * .16 - c.fora * .4; if (!b || nota > b.nota) b = {x0: i * PX, y0: j * PX, nota}; } return b || {x0: 0, y0: 0}; }

/* ---------- o hectare vira terreno do jogo ---------- */
const JAN = 50, PAS = 5, NJ = (100 + 2 * JAN) / PAS; // janela desenhada: 50 m de vizinhança de cada lado, amostra a cada 5 m
const semRuido = (a, b) => { let h = (a * 374761393 + b * 668265263) | 0; h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
const ondula = (x, y, s) => { const i = Math.floor(x / 7), j = Math.floor(y / 7), u = x / 7 - i, v = y / 7 - j, a = (p, q) => semRuido(i + p + s * 977, j + q); return (a(0, 0) * (1 - u) + a(1, 0) * u) * (1 - v) + (a(0, 1) * (1 - u) + a(1, 1) * u) * v - .5; };
function terreno(D, x0, y0) {
  const {g} = D, {W, H} = g, px = (x, y) => cl((y0 + y) / PX | 0, 0, H - 1) * W + cl((x0 + x) / PX | 0, 0, W - 1);
  // o contorno de 10 m do satélite ganha uma borda ondulada de até 4 m: a mata não termina em degraus
  const onde = (x, y) => px(x + ondula(x, y, 1) * 8, y + ondula(x, y, 2) * 8);
  const bil = (a, x, y) => { const u = cl((x0 + x) / PX - .5, 0, W - 1.001), v = cl((y0 + y) / PX - .5, 0, H - 1.001), i = u | 0, j = v | 0, f = u - i, h = v - j, c = j * W + i; return (a[c] * (1 - f) + a[c + 1] * f) * (1 - h) + (a[c + W] * (1 - f) + a[c + W + 1] * f) * h; };
  const cls = [], alt = []; let base = 1e9;
  for (let j = 0; j <= NJ; j++) for (let i = 0; i <= NJ; i++) { const h = bil(D.R.z, i * PAS - JAN, j * PAS - JAN); alt.push(h); base = Math.min(base, h); }
  for (let i = 0; i < alt.length; i++) alt[i] = +(alt[i] - base).toFixed(2);
  const T = 2, NC = (100 + 2 * JAN) / T; for (let j = 0; j < NC; j++) for (let i = 0; i < NC; i++) cls.push(D.k[onde(i * T - JAN + 1, j * T - JAN + 1)]);
  const perto = l => { const o = []; let q = []; for (const p of l) { const x = p[0] - x0, y = p[1] - y0; if (x > -JAN - 60 && x < 160 + JAN && y > -JAN - 60 && y < 160 + JAN) q.push([+x.toFixed(1), +y.toFixed(1)]); else { if (q.length > 1) o.push(q); q = []; } } if (q.length > 1) o.push(q); return o; };
  const densa = l => { const o = []; for (let i = 0; i < l.length; i++) { if (i) { const a = l[i - 1], b = l[i], m = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 12); for (let k = 1; k < m; k++) o.push([a[0] + (b[0] - a[0]) * k / m, a[1] + (b[1] - a[1]) * k / m]); } o.push(l[i]); } return o; };
  const rios = D.A.linhas.flatMap(l => perto(densa(l.p)).map(p => ({of: l.of, p}))), dSeg = (x, y, a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], t = cl(((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy || 1), 0, 1); return Math.hypot(x - a[0] - t * dx, y - a[1] - t * dy); };
  const divisa = g.polis.flatMap(p => perto(densa(p[0])));
  // células de 2 m do hectare
  const zona = [], cel = [], cap = [], dm = [], ndvi = [], reg = [], nz = {};
  for (let j = 0; j < 50; j++) for (let i = 0; i < 50; i++) { const x = i * 2 + 1, y = j * 2 + 1, c = onde(x, y); let k = D.k[c], z = dentro(g.polis, x0 + x, y0 + y) ? PARTE[D.z[c]] : 'fora';
    for (const r of rios) for (let q = 1; q < r.p.length; q++) if (dSeg(x, y, r.p[q - 1], r.p[q]) < 1.6) z = 'fora';
    const v = bil(D.s2.med, x, y), nv = v === v ? v : .5, d = bil(D.dMata, x, y); zona.push(z); cel.push(k); ndvi.push(+nv.toFixed(2)); dm.push(Math.round(d)); nz[z] = (nz[z] || 0) + 1;
    // capim: a classe diz o tipo e o verde de hoje regula a força [N]
    cap.push(+cl(({2: .5, 3: .78, 4: .4, 5: .12, 8: .65}[k] || .5) * cl(.55 + nv * .75, .5, 1.2), .05, 1).toFixed(2));
    // plantinhas por m²: o satélite não vê; estimado pela distância da mata e pelo tipo de chão [N]
    reg.push(+(({2: .22, 3: .012, 4: .003, 5: .004, 8: .03}[k] || 0) + ({2: .1, 3: .14, 4: .01, 5: .03, 8: .1}[k] || 0) * Math.exp(-d / 18)).toFixed(3)); }
  for (const k in nz) if (k !== 'fora' && nz[k] < 50) for (let c = 0; c < 2500; c++) if (zona[c] === k) { let m = null, md = 1e9; for (let q = 0; q < 2500; q++) if (zona[q] !== 'fora' && zona[q] !== k && nz[zona[q]] >= 50) { const e = (q % 50 - c % 50) ** 2 + ((q / 50 | 0) - (c / 50 | 0)) ** 2; if (e < md) { md = e; m = zona[q]; } } if (m) zona[c] = m; } // pedacinho de menos de 200 m² entra na parte vizinha
  // beiras de mata num raio de 150 m: de onde sai a semente
  const fonte = []; for (let j = (y0 - 150) / PX | 0; j < (y0 + 250) / PX; j++) for (let i = (x0 - 150) / PX | 0; i < (x0 + 250) / PX; i++) { if (i < 1 || j < 1 || i >= W - 1 || j >= H - 1) continue; const c = j * W + i; if (D.k[c] === 1 && (D.k[c - 1] !== 1 || D.k[c + 1] !== 1 || D.k[c - W] !== 1 || D.k[c + W] !== 1)) fonte.push([Math.round((i + .5) * PX - x0), Math.round((j + .5) * PX - y0)]); }
  const media = (a, z) => { let s = 0, n = 0; for (let c = 0; c < 2500; c++) if (zona[c] === z) { s += a(c); n++; } return n ? s / n : 0; }, desc = {};
  for (const z of ['mata', 'encosta', 'margem', 'brejo']) { const n = zona.filter(q => q === z).length; if (!n) continue; const t = {}; for (let c = 0; c < 2500; c++) if (zona[c] === z) t[cel[c]] = (t[cel[c]] || 0) + 1; const top = +Object.keys(t).sort((a, b) => t[b] - t[a])[0], dc = media(c => bil(D.R.decl, c % 50 * 2 + 1, (c / 50 | 0) * 2 + 1), z);
    desc[z] = `No satélite: ${CLASSE[top].n.toLowerCase()} em ${Math.round(t[top] / n * 100)}% desta parte, declive médio de ${Math.round(dc * 100)}%, mata a ${Math.round(media(c => dm[c], z))} m em média.`; }
  const pl = zona.filter(z => z !== 'fora').length; if (pl < 250) throw new Error('Quase não há chão para plantar neste hectare. Escolha outro lugar no mapa.');
  const eu = D.soloP ? JSON.stringify(D.soloP).toLowerCase() : '', fert = /eutr/.test(eu) ? .15 : /distr|álic|alic/.test(eu) ? -.08 : 0;
  return {nome: D.nome, canto: g.ll(x0, y0).map(v => +v.toFixed(5)), zona, cel, cap, dm, reg, ndvi, cls, alt, rios, divisa, fonte, desc, ha: +(pl * 4 / 1e4).toFixed(2), clima: D.chuva, fert, paisagem: +cl(D.res.mata1km / .3, .25, 1.4).toFixed(2), mata1km: +D.res.mata1km.toFixed(3), bioma: D.bioma, uf: D.uf, datas: D.s2.datas, jan: JAN, pas: PAS, nj: NJ + 1, nc: NC};
}

/* ---------- o que o diagnóstico sugere ---------- */
/** Caminhos possíveis para cada parte. São hipóteses: a contagem de regenerantes em campo decide. */
function caminhos(D) { const r = D.res, o = [], q = (z, t, m, p) => { if (r.zonas[z] >= .02) o.push({z, ha: r.zonas[z], t, m, p}); };
  q('mata', 'Beira da mata (até 20 m)', 'Cercar e conduzir o que nasce sozinho; adensar só nas falhas.', 'A semente chega mais fácil aqui. Mas capim fechado barra a rebrota mesmo ao lado da mata: conte os regenerantes antes.');
  q('margem', 'Margem de córrego (até 30 m)', 'Plantio com espécies que aguentam cheia, com cerca.', 'Faixa de 30 m vale para curso d’água de até 10 m de largura (Lei 12.651/2012, art. 4º). Em imóvel com uso consolidado a obrigação pode ser menor.');
  q('brejo', 'Baixada ou nascente', 'Só espécie de solo encharcado, sem trator.', 'O relevo de 30 m apenas sugere onde a água para. Confirme no inverno, com trado.');
  q('encosta', 'Longe da mata e da água', r.longe > .5 ? 'Plantio total ou muvuca: pouca semente deve chegar sozinha.' : 'Ilhas de mudas ou plantio total, conforme o capim.', 'É onde o plantio costuma pesar mais no custo.');
  return o; }
/** Avisos honestos sobre esta leitura. */
function cuidados(D) { const o = []; if (D.bioma && !/atl/i.test(D.bioma)) o.push(`Sua área está no bioma ${D.bioma}. As espécies e o crescimento do jogo são da Mata Atlântica de Alagoas: o desenho vale, a simulação da mata não.`); else if (D.uf && D.uf !== 'AL') o.push('As espécies do jogo são as da Zona da Mata de Alagoas. Confira a lista do seu estado antes de usar fora do jogo.');
  if (D.res.chuvaAno && D.res.chuvaAno < 900) o.push(`Chove perto de ${Math.round(D.res.chuvaAno / 10) * 10} mm por ano aí. É menos do que o jogo foi feito para simular.`);
  if ((D.res.classes[4] || 0) > .1 * D.res.ha || (D.res.classes[3] || 0) > .3 * D.res.ha && D.res.classes[4]) o.push('Cana, outras lavouras e capim se parecem para o satélite. O jogo pode ter trocado um pelo outro.');
  if (!D.rios.length && !D.usarRelevo) o.push('Nenhum córrego entrou na conta. Se existe um, ligue os córregos sugeridos pelo relevo.');
  if (D.res.perdeu > .05) o.push(`Cerca de ${D.res.perdeu.toFixed(1).replace('.', ',')} ha eram árvore no mapa de 2021 e hoje aparecem abertos. Pode ser corte, fogo ou erro do mapa.`);
  if (D.faltou.length) o.push(`Não respondeu agora: ${D.faltou.join(', ')}. O jogo usa o valor padrão no lugar.`); return o; }

const API = {CLASSE, PARTE, PX, lerKML, abrirKMZ, grade, npy, relevo, agua, distancia, classificar, partes, ler, analisar, sugerir, conferir, terreno, caminhos, cuidados, dentro};
if (typeof module !== 'undefined' && module.exports) module.exports = API; else raiz.PradReal = API;
})(typeof self !== 'undefined' ? self : this);
