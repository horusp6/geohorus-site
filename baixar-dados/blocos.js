/* OpenStreetMap em blocos vetoriais (OpenFreeMap, uso livre): rios, estradas, prédios, limites, parques e serviços do mundo todo.
   Cada bloco traz o objeto cortado na sua borda; aqui os pedaços do mesmo objeto (mesmo id) são emendados. */
'use strict';
{
const GH = window.GH, T = GH.T, RAIZ = 'https://tiles.openfreemap.org/', E = 4096;
let endereco = null; const guardados = new Map();
GH.limparBlocos = () => guardados.clear();
const lin = ([x0, y0, x1, y1], z) => { const px = x => (x + 180) / 360 * 2 ** z, py = y => (1 - Math.asinh(Math.tan(y * Math.PI / 180)) / Math.PI) / 2 * 2 ** z; return [px(x0), py(y1), px(x1), py(y0)].map(Math.floor); };

/* Lê os blocos que tocam a caixa, no maior zoom que cabe em "maximo" blocos. */
GH.blocos = async function (bbox, maximo, sinal, passo = () => {}) {
  let z = 14, l; for (; z > 0; z--) { l = lin(bbox, z); if ((l[2] - l[0] + 1) * (l[3] - l[1] + 1) <= maximo) break; }
  if (!endereco) { const u = (await GH.pedirJson(RAIZ + 'planet', null, sinal, 20)).tiles[0]; if (!u.startsWith(RAIZ)) throw new Error('endereço inesperado'); endereco = u; }
  const fila = [], r = []; for (let x = l[0]; x <= l[2]; x++) for (let y = l[1]; y <= l[3]; y++) fila.push([x, y]); const n = fila.length; let feitos = 0;
  const um = async (x, y) => { const u = endereco.replace('{z}', z).replace('{x}', x).replace('{y}', y); if (!guardados.has(u)) { const p = pedir(u, sinal); p.catch(() => guardados.delete(u)); guardados.set(u, p); } const b = await guardados.get(u); if (b.length) r.push({ x, y, t: LerMvt(b) }); };
  await Promise.all(Array.from({ length: 6 }, async () => { while (fila.length) { await um(...fila.shift()); feitos++; if (feitos % 5 === 0) passo(T`lendo o mapa: ${Math.round(100 * feitos / n)}%`); } }));
  return { z, lista: r };
};
async function pedir(u, sinal) {
  for (let t = 0; ; t++) { try { const r = await fetch(u, { signal: AbortSignal.any([sinal, AbortSignal.timeout(30000)]) }); if (r.status === 404 || r.status === 204) return new Uint8Array(0); if (!r.ok) throw new Error(T`o servidor respondeu com erro (${r.status})`); return new Uint8Array(await r.arrayBuffer()); } catch (e) { if (sinal.aborted) throw e; if (t > 1) throw e.name === 'TypeError' || e.name === 'TimeoutError' ? new Error(T('o servidor não respondeu')) : e; await new Promise(s => setTimeout(s, 1200 * (t + 1))); } }
}

/* Corte na borda do bloco, em unidades inteiras do bloco. */
function cortaLinha(l) {
  const saida = []; let atual = null;
  for (let i = 1; i < l.length; i++) {
    const [ax, ay] = l[i - 1], dx = l[i][0] - ax, dy = l[i][1] - ay; let a = 0, b = 1, fora = false;
    for (const [p, q] of [[-dx, ax], [dx, E - ax], [-dy, ay], [dy, E - ay]]) { if (!p) { if (q < 0) fora = true; } else { const r = q / p; if (p < 0) a = Math.max(a, r); else b = Math.min(b, r); } }
    if (fora || a >= b) { atual = null; continue; }
    if (!atual || a > 0) saida.push(atual = [[ax + a * dx, ay + a * dy]]);
    atual.push([ax + b * dx, ay + b * dy]); if (b < 1) atual = null;
  }
  return saida;
}
function cortaAnel(l) {
  let p = l.slice(0, -1);
  for (const [k, lim, s] of [[0, 0, 1], [0, E, -1], [1, 0, 1], [1, E, -1]]) { const q = [], d = c => s * (c[k] - lim) >= 0; for (let i = 0; i < p.length; i++) { const a = p[(i + p.length - 1) % p.length], b = p[i], da = d(a), db = d(b); if (da !== db) { const t = (lim - a[k]) / (b[k] - a[k]), c = [a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1])]; c[k] = lim; q.push(c); } if (db) q.push(b); } p = q; if (!p.length) return null; }
  return p.length > 2 ? [...p, p[0]] : null;
}
const sinalAnel = a => { let s = 0; for (let i = 1; i < a.length; i++) s += a[i - 1][0] * a[i][1] - a[i][0] * a[i - 1][1]; return Math.sign(s); };
function emenda(partes) { // junta trechos cujas pontas se encontram (até 2 unidades, cerca de 1 m no zoom 14)
  const l = partes.slice(), perto = (a, b) => Math.abs(a[0] - b[0]) <= 2 && Math.abs(a[1] - b[1]) <= 2, r = [];
  while (l.length) { let a = l.pop(); for (let achou = true; achou;) { achou = false; for (let i = 0; i < l.length; i++) { const b = l[i], f = a[a.length - 1]; if (perto(b[0], f)) a = a.concat(b.slice(1)); else if (perto(b[b.length - 1], a[0])) a = b.concat(a.slice(1)); else if (perto(b[b.length - 1], f)) a = a.concat(b.slice(0, -1).reverse()); else if (perto(b[0], a[0])) a = b.slice().reverse().concat(a.slice(1)); else continue; l.splice(i, 1); achou = true; break; } } r.push(a); }
  return r;
}

/* Prédios e ruas vêm agrupados no bloco: centenas de objetos numa feição só, com o id de um deles. Aqui cada parte
   vira um objeto, e só se emenda o que foi cortado na borda do bloco (mesmos atributos dos dois lados). */
const AGRUPADAS = new Set(['building', 'transportation']);
function gruposNaBorda(itens, tipo) { // itens: {chave, g}; devolve listas de índices que são o mesmo objeto
  const pai = itens.map((_, i) => i), raiz = i => { while (pai[i] !== i) i = pai[i] = pai[pai[i]]; return i; }, borda = new Map(), poe = (k, v) => { const l = borda.get(k); if (l) l.push(v); else borda.set(k, [v]); };
  itens.forEach(({ chave, g }, i) => {
    if (tipo === 2) { for (const lado of [0, 1]) { const p = lado ? g[g.length - 1] : g[0]; for (const e of [0, 1]) if (p[e] % E === 0) poe(`${chave}|${e}|${p[e]}`, { i, a: p[1 - e] - 2, b: p[1 - e] + 2, lado }); } return; }
    const a = g[0]; for (const e of [0, 1]) { const f = new Map(); for (let j = 1; j < a.length; j++) if (a[j][e] === a[j - 1][e] && a[j][e] % E === 0) { const v = [a[j][1 - e], a[j - 1][1 - e]], o = f.get(a[j][e]) || [Infinity, -Infinity]; f.set(a[j][e], [Math.min(o[0], ...v), Math.max(o[1], ...v)]); } for (const [c, [x0, x1]] of f) poe(`${chave}|${e}|${c}`, { i, a: x0, b: x1, lado: a.some(p => p[e] < c) ? 0 : 1 }); }
  });
  for (const l of borda.values()) { l.sort((p, q) => p.a - q.a); for (let j = 0; j < l.length; j++) for (let k = j + 1; k < l.length && l[k].a < l[j].b; k++) { const p = l[j], q = l[k]; if (p.i === q.i || (tipo === 3 && (p.lado === q.lado || Math.min(p.b, q.b) - q.a < .5 * Math.min(p.b - p.a, q.b - q.a)))) continue; pai[raiz(p.i)] = raiz(q.i); } }
  const r = new Map(); itens.forEach((_, i) => { const k = raiz(i); if (r.has(k)) r.get(k).push(i); else r.set(k, [i]); }); return [...r.values()];
}
/* O nome da rua fica em outra camada; o trecho certo é o que passa pelos mesmos vértices. */
function nomesDeRua(t) {
  const c = t.layers.transportation_name, m = new Map(); if (!c) return () => null;
  for (let i = 0; i < c.length; i++) { const f = c.feature(i); if (f.type !== 2) continue; for (const l of f.loadGeometry()) for (const p of l) { const k = p.x + ',' + p.y, o = m.get(k); if (o) o.add(f.properties); else m.set(k, new Set([f.properties])); } }
  return (l, classe) => { const v = new Map(); for (const p of l) for (const q of m.get(p.x + ',' + p.y) || []) if (q.class === classe) v.set(q, (v.get(q) || 0) + 1); let r = null, n = 0, par = false; for (const [q, k] of v) if (k > n) { r = q; n = k; par = false; } else if (k === n && q.name !== r.name) par = true; return !par && n >= 2 && n >= .5 * l.length ? r : null; };
}

/* Objetos de uma camada, já inteiros, em GeoJSON. quero(p) escolhe pelos atributos. */
GH.objetosOsm = function ({ z, lista }, camada, tipo, quero) {
  const obj = new Map(), W = E * 2 ** z, soltos = [], junto = AGRUPADAS.has(camada); let solto = 0;
  for (const { x, y, t } of lista) { const c = t.layers[camada]; if (!c) continue; const s = E / c.extent, nome = camada === 'transportation' ? nomesDeRua(t) : null;
    for (let i = 0; i < c.length; i++) {
      const f = c.feature(i); if (f.type !== tipo || !quero(f.properties)) continue; const bruto = f.loadGeometry(), g = bruto.map(l => l.map(p => [p.x * s, p.y * s])), poe = p => p.map(([a, b]) => [a + x * E, b + y * E]); let ps = [];
      if (tipo === 1) ps = g.flat().filter(([a, b]) => a >= 0 && b >= 0 && a < E && b < E).map(p => poe([p])[0]); else if (tipo === 2) ps = g.flatMap(cortaLinha).map(poe);
      else { let fora = 0; for (const a of g) { if (a.length < 4) continue; const sg = sinalAnel(a); fora ||= sg; const q = cortaAnel(a); if (sg === fora) ps.push(q ? [poe(q)] : []); else if (q && ps.length && ps[ps.length - 1].length) ps[ps.length - 1].push(poe(q)); } ps = ps.filter(p => p.length); }
      if (junto) {
        if (nome) bruto.forEach((l, j) => { const q = nome(l, f.properties.class), p = { ...f.properties, name: q ? q.name : undefined, ref: q ? q.ref : undefined }, chave = JSON.stringify(p); for (const a of cortaLinha(g[j])) soltos.push({ p, chave, g: poe(a), id: bruto.length === 1 ? f.id : undefined }); });
        else { const chave = JSON.stringify(f.properties); for (const a of ps) soltos.push({ p: f.properties, chave, g: a, id: ps.length === 1 ? f.id : undefined }); }
        continue;
      }
      if (!ps.length) continue; const id = f.id ?? 's' + solto++, o = obj.get(id); if (o) o.ps.push(...ps); else obj.set(id, { p: f.properties, ps, id });
    } }
  if (junto) for (const l of gruposNaBorda(soltos, tipo)) { const ids = new Set(l.map(i => soltos[i].id)); obj.set(solto++, { p: soltos[l[0]].p, ps: l.map(i => soltos[i].g), id: ids.size === 1 ? soltos[l[0]].id : undefined }); }
  const geo = ([a, b]) => [a / W * 360 - 180, Math.atan(Math.sinh(Math.PI * (1 - 2 * b / W))) * 180 / Math.PI], saida = [];
  for (const { p, ps, id } of obj.values()) {
    let geometry; if (tipo === 1) geometry = { type: 'Point', coordinates: geo(ps[0]) };
    else if (tipo === 2) { const l = (ps.length > 1 ? emenda(ps) : ps).map(a => a.map(geo)); geometry = l.length > 1 ? { type: 'MultiLineString', coordinates: l } : { type: 'LineString', coordinates: l[0] }; }
    else { let m = ps; if (ps.length > 1) try { m = polygonClipping.union(...ps.map(q => [q])); } catch { /* fica em pedaços */ } m = m.map(q => q.map(a => a.map(geo))); geometry = m.length > 1 ? { type: 'MultiPolygon', coordinates: m } : { type: 'Polygon', coordinates: m[0] }; }
    saida.push({ type: 'Feature', id, properties: p, geometry });
  }
  return saida;
};
const TIPO_OSM = ['', 'node', 'way', 'relation'];
/* Conector do catálogo: {tipo: 'blocos', camada, geometria: ponto|linha|area, classes, campos}. */
GH.baixarOsm = async function (f, area, sinal, passo) {
  const b = await GH.blocos(area.bbox, 400, sinal, passo), cl = f.classes && new Set(f.classes), sub = f.subclasses && new Set(f.subclasses); passo(T('juntando os blocos'));
  const quer = p => (!cl || cl.has(p.class)) && (!sub || sub.has(p.subclass)) && (!f.nivel_max || p.admin_level <= f.nivel_max) && !p.maritime;
  // "camadas": mais de uma camada do bloco no mesmo dado (uso do solo = landuse + landcover)
  const l = (f.camadas || [f.camada]).flatMap(c => GH.objetosOsm(b, c, { ponto: 1, linha: 2, area: 3 }[f.geometria], quer));
  const r = l.map(x => { const p = x.properties, v = { osm: typeof x.id === 'number' && x.id < 1e13 && TIPO_OSM[x.id % 10] ? TIPO_OSM[x.id % 10] + '/' + Math.floor(x.id / 10) : null, name: p.name ?? null }; for (const k of f.campos) v[k] = p[k] ?? null; return { type: 'Feature', properties: v, geometry: x.geometry }; });
  r.simplificado = b.z < 14; return r;
};
}
