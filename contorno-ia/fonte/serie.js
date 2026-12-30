// serie.js · série do verde (NDVI, Sentinel-2) para qualquer lugar, direto do navegador.
// Fonte: Microsoft Planetary Computer (API aberta, sem chave). Só o retângulo em volta da área é enviado.
// 1) lista as cenas com pouca nuvem; 2) escolhe o semestre mais seco do lugar; 3) baixa só o recorte de até 3 cenas por ano;
// 4) tira nuvem e sombra (banda SCL) e devolve a pilha { largura, altura, b3857, periodos, buf } em NDVI × 200.
'use strict';
{
const API = 'https://planetarycomputer.microsoft.com/api', COL = 'sentinel-2-l2a';
const POR_ANO = 3;                                       // imagens por ano: a mediana de 3 descarta uma ruim
const LADO = 208, PX_MIN = 10, PX_MAX = 32;            // recorte de 208 × 208 pixels; pixel de 10 a 32 m
const esperar = ms => new Promise(r => setTimeout(r, ms));
async function pedir(url, op, tipo) {                    // até 3 tentativas, 30 s cada
  let erro;
  for (let k = 0; k < 3; k++) {
    try {
      const r = await fetch(url, { ...op, signal: AbortSignal.timeout(30000), referrerPolicy: 'no-referrer' });
      if (r.ok) return await r[tipo]();
      erro = new Error('resposta ' + r.status); if (r.status === 404 || r.status === 422) break;
    } catch (e) { erro = e; }
    await esperar(800 * (k + 1));
  }
  throw erro;
}
// lista de cenas no ponto central, sem baixar imagem (2017 fica fora: o catálogo tem poucas cenas do Brasil naquele ano)
async function cenas(lng, lat) {
  const hoje = new Date().toISOString().slice(0, 10);
  const faixas = [`2018-03-01/2021-08-31`, `2021-09-01/${hoje}`];
  const partes = await Promise.all(faixas.map(datetime => pedir(API + '/stac/v1/search', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({
    collections: [COL], intersects: { type: 'Point', coordinates: [lng, lat] }, datetime, limit: 1000, query: { 'eo:cloud_cover': { lt: 60 } },
    fields: { include: ['id', 'properties.datetime', 'properties.eo:cloud_cover', 'properties.s2:processing_baseline'], exclude: ['assets', 'links', 'geometry', 'bbox'] } }) }, 'json')));
  const vistas = new Set(), lista = [];
  for (const f of partes.flatMap(p => p.features || [])) {
    const p = f.properties, dia = p.datetime.slice(0, 10); if (!/^\d{4}-\d\d-\d\d$/.test(dia) || vistas.has(dia)) continue; vistas.add(dia);
    const ano = +dia.slice(0, 4), mes = +dia.slice(5, 7), verao = mes >= 9 || mes <= 2;   // set–fev (o ano é o de setembro) ou mar–ago
    lista.push({ id: f.id, dia, nuvem: p['eo:cloud_cover'], base: parseFloat(p['s2:processing_baseline']) || 0, sem: verao ? 'set–fev' : 'mar–ago', ano: verao && mes <= 2 ? ano - 1 : ano });
  }
  return lista;
}
// .npy uint16 (bandas, linhas, colunas)
function lerNpy(ab) {
  const dv = new DataView(ab), n = dv.getUint16(8, true), cab = new TextDecoder().decode(new Uint8Array(ab, 10, n));
  const forma = cab.match(/'shape': \(([^)]*)\)/)[1].split(',').map(s => parseInt(s)).filter(Number.isFinite);
  if (!cab.includes("'<u2'") || cab.includes("'fortran_order': True")) throw new Error('formato inesperado');
  return { forma, v: new Uint16Array(ab.slice(10 + n)) };
}
const meioDe = a => { a.sort((x, y) => x - y); const k = a.length >> 1; return a.length % 2 ? a[k] : (a[k - 1] + a[k]) / 2; };
const LIMPO = new Set([4, 5, 7]);                        // SCL: vegetação, solo exposto, não classificado (nuvem, sombra e água saem)
async function recorte(c, caixa) {
  const u = `${API}/data/v1/item/bbox/${caixa.map(x => x.toFixed(1)).join(',')}/${LADO}x${LADO}.npy?collection=${COL}&item=${encodeURIComponent(c.id)}&assets=B04&assets=B08&assets=SCL&asset_as_band=true&coord_crs=EPSG:3857&dst_crs=EPSG:3857&nodata=0&resampling=nearest`;
  const { forma, v } = lerNpy(await pedir(u, {}, 'arrayBuffer')), N = LADO * LADO;
  if (forma[0] < 3 || forma[1] !== LADO || forma[2] !== LADO) throw new Error('recorte inesperado');
  const desc = c.base >= 4 ? 1000 : 0, o = new Float32Array(N).fill(NaN);   // desde a versão 04.00 (2022) a ESA soma 1000 ao valor
  for (let i = 0; i < N; i++) {
    if (!LIMPO.has(v[2 * N + i]) || !v[i]) continue;
    const r = Math.max(1, v[i] - desc), n = Math.max(1, v[N + i] - desc); o[i] = (n - r) / (n + r);
  }
  return o;
}
// caixa quadrada em Web Mercator em volta da área
function caixaDe(aneis, proj) {
  const ps = aneis[0].map(([x, y]) => proj(x, y)), xs = ps.map(p => p[0]), ys = ps.map(p => p[1]);
  const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys), cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
  const lat = Math.atan(Math.sinh(cy / 6378137)), k = 1 / Math.cos(lat);  // exagero do Mercator nesta latitude
  const maior = Math.max(x1 - x0, y1 - y0) / k, px = Math.max(PX_MIN, maior * 1.8 / LADO, 2400 / LADO);
  if (px > PX_MAX) return { grande: true };
  const m = px * k * LADO / 2;
  return { caixa: [cx - m, cy - m, cx + m, cy + m], px };
}
async function serieQualquerLugar(aneis, proj, dentroFn, aviso) {
  const cx = aneis[0].reduce((s, p) => s + p[0], 0) / aneis[0].length, cy = aneis[0].reduce((s, p) => s + p[1], 0) / aneis[0].length;
  const cb = caixaDe(aneis, proj); if (cb.grande) return { grande: true };
  aviso(0, 1);
  const todas = await cenas(cx, cy);
  // semestre mais seco = o que tem mais cenas com menos de 30% de nuvem
  const n = s => todas.filter(c => c.sem === s && c.nuvem < 30).length, sem = n('set–fev') >= n('mar–ago') ? 'set–fev' : 'mar–ago';
  const uso = todas.filter(c => c.sem === sem), anos = [...new Set(uso.map(c => c.ano))].filter(a => a >= 2018).sort();
  // prefere cena limpa e sempre da mesma época do ano (perto de 1º/dez ou 20/jul): mudar de mês muda o verde do pasto
  const meio = c => Math.abs(new Date(c.dia) - new Date(sem === 'set–fev' ? `${c.ano}-12-01` : `${c.ano}-07-20`)) / 864e5;
  const nota = c => c.nuvem + .3 * meio(c);
  const N = LADO * LADO, base = { largura: LADO, altura: LADO, b3857: cb.caixa }, dentro = dentroFn(base);
  if (!dentro.size) return { pequena: true };
  const buf = new Uint8Array(anos.length * N).fill(255), usadas = []; let feito = 0; const total = anos.length;
  aviso(0, total);
  const fila = anos.map((ano, k) => async () => {
    const cand = uso.filter(c => c.ano === ano).sort((a, b) => nota(a) - nota(b)).slice(0, 9), boas = [];
    for (const c of cand) {
      let o; try { o = await recorte(c, cb.caixa); } catch { continue; }
      let ok = 0; dentro.forEach(i => { if (o[i] === o[i]) ok++; });
      if (ok < dentro.size * .6) continue;               // nuvem em cima da área: tenta a próxima cena
      boas.push(o); usadas.push(c.dia); if (boas.length === POR_ANO) break;
    }
    for (let i = 0; i < N; i++) { const v = boas.map(o => o[i]).filter(x => x === x); if (v.length) buf[k * N + i] = Math.max(0, Math.min(200, Math.round(meioDe(v) * 200))); }
    aviso(++feito, total);
  });
  let falhou = null;
  await Promise.all(Array.from({ length: 5 }, async () => { while (fila.length) { try { await fila.shift()(); } catch (e) { falhou = e; } } }));
  if (!usadas.length) throw falhou || new Error('nenhuma cena limpa');
  // mata de referência: ficou verde (NDVI ≥ 0,75) em pelo menos 80% dos anos
  const mata = new Uint8Array(N);
  for (let i = 0; i < N; i++) { let ok = 0, q = 0; for (let k = 0; k < anos.length; k++) { const v = buf[k * N + i]; if (v === 255) continue; q++; if (v >= 150) ok++; } mata[i] = q >= Math.min(6, anos.length) && ok >= .8 * q ? 1 : 0; }
  return { m: { ...base, periodos: anos.map(a => a + '-seca') }, buf, N, nP: anos.length, mata, dentro, sem, px: cb.px, cenas: usadas.sort() };
}
window.serieQualquerLugar = serieQualquerLugar;
}
