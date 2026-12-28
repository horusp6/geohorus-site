/* Leitor de FlatGeobuf na nuvem, feito aqui (sem biblioteca de fora), para o dado
   "Contorno de cada edificação" (arquivo único do Brasil com 36 GB).
   Como funciona: o arquivo tem um índice espacial (árvore R "Hilbert empacotada").
   O navegador lê só o cabeçalho, os pedaços do índice que tocam a área e as feições
   achadas, com pedidos HTTP "Range". Uma cidade vem em segundos; o arquivo nunca é baixado inteiro.
   Formato: https://flatgeobuf.org (especificação 3). Só lê o que o dado usa: polígonos, multipolígonos,
   pontos e linhas, e atributos simples (números, texto, lógico). */
'use strict';
{
const GH = window.GH, T = GH.T;
const NO = 40;                 // bytes por nó do índice: minX, minY, maxX, maxY (double) + deslocamento (uint64)
const JUNTAR = 64 * 1024;      // pedaços a menos de 64 KB um do outro viram um pedido só
const MAX_FEICOES = 400000;    // trava de segurança para o navegador não travar

/* Pedido de um intervalo de bytes [a, b) */
async function faixa(url, a, b, sinal) {
  const lim = AbortSignal.timeout(120000);
  const r = await fetch(url, { headers: { Range: `bytes=${a}-${b - 1}` }, signal: sinal ? AbortSignal.any([sinal, lim]) : lim });
  if (r.status !== 206 && r.status !== 200) throw Object.assign(new Error(T`o servidor respondeu com erro (${r.status})`), { rede: true });
  const buf = new Uint8Array(await r.arrayBuffer());
  return r.status === 200 ? buf.subarray(a, b) : buf; // 200 = servidor ignorou o Range (não deve acontecer aqui)
}

/* Leitura mínima de FlatBuffers: tabela, campo, vetor e texto */
const dec = new TextDecoder();
function fb(bytes) {
  const v = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const campo = (t, i) => { const vt = t - v.getInt32(t, true), tam = v.getUint16(vt, true); return 4 + 2 * i < tam ? v.getUint16(vt + 4 + 2 * i, true) : 0; };
  const ref = p => p + v.getUint32(p, true);
  return {
    v, raiz: p => ref(p),
    u8: (t, i, d = 0) => { const o = campo(t, i); return o ? v.getUint8(t + o) : d; },
    u16: (t, i, d = 0) => { const o = campo(t, i); return o ? v.getUint16(t + o, true) : d; },
    u64: (t, i, d = 0) => { const o = campo(t, i); return o ? Number(v.getBigUint64(t + o, true)) : d; },
    tabela: (t, i) => { const o = campo(t, i); return o ? ref(t + o) : null; },
    vetor: (t, i) => { const o = campo(t, i); if (!o) return null; const p = ref(t + o); return { n: v.getUint32(p, true), p: p + 4 }; },
    texto: (t, i) => { const o = campo(t, i); if (!o) return null; const p = ref(t + o); return dec.decode(bytes.subarray(p + 4, p + 4 + v.getUint32(p, true))); },
    item: (vec, k) => ref(vec.p + 4 * k)
  };
}

/* Cabeçalho: tipo de geometria, colunas, número de feições e tamanho do nó do índice */
async function cabecalho(url, sinal) {
  let b = await faixa(url, 0, 4096, sinal);
  const magico = [0x66, 0x67, 0x62, 0x03, 0x66, 0x67, 0x62];
  if (!magico.every((x, i) => b[i] === x)) throw new Error(T('o arquivo não é FlatGeobuf'));
  const tam = new DataView(b.buffer, b.byteOffset).getUint32(8, true);
  if (12 + tam > b.length) b = await faixa(url, 0, 12 + tam, sinal);
  const f = fb(b.subarray(12, 12 + tam)), h = f.raiz(0), colunas = [], cv = f.vetor(h, 7);
  for (let k = 0; cv && k < cv.n; k++) { const c = f.item(cv, k); colunas.push({ nome: f.texto(c, 0), tipo: f.u8(c, 1) }); }
  return { tipoGeom: f.u8(h, 2), colunas, n: f.u64(h, 8), noTam: f.u16(h, 9, 16), inicioIndice: 12 + tam };
}

/* Níveis da árvore: [início, fim) de cada nível, do nível das folhas (0) até a raiz */
function niveis(n, noTam) {
  const qtd = [n]; let m = n, total = n;
  do { m = Math.ceil(m / noTam); total += m; qtd.push(m); } while (m !== 1);
  const lim = []; let fim = total;
  for (const q of qtd) { lim.push([fim - q, fim]); fim -= q; }
  return { lim, total };
}

/* Junta intervalos [a, b) próximos para fazer menos pedidos */
function juntar(intervalos, folga) {
  intervalos.sort((x, y) => x[0] - y[0]); const r = [];
  for (const [a, b] of intervalos) { const u = r[r.length - 1]; if (u && a <= u[1] + folga) u[1] = Math.max(u[1], b); else r.push([a, b]); }
  return r;
}

/* Busca no índice: devolve os deslocamentos (no bloco de feições) das feições cujo retângulo toca a caixa */
async function buscar(url, cab, [x0, y0, x1, y1], sinal, passo) {
  const { lim, total } = niveis(cab.n, cab.noTam), base = cab.inicioIndice;
  let nos = [[0, 1]];                                   // começa na raiz
  for (let nivel = lim.length - 1; nivel >= 0; nivel--) {
    const folha = nivel === 0, proximos = [];
    for (const [a, b] of juntar(nos, 512)) {
      const buf = await faixa(url, base + a * NO, base + b * NO, sinal), v = new DataView(buf.buffer, buf.byteOffset, buf.byteLength);
      for (let i = a; i < b; i++) {
        const o = (i - a) * NO;
        if (v.getFloat64(o + 16, true) < x0 || v.getFloat64(o + 24, true) < y0 || v.getFloat64(o, true) > x1 || v.getFloat64(o + 8, true) > y1) continue;
        const desl = Number(v.getBigUint64(o + 32, true));
        if (folha) proximos.push(desl);
        else proximos.push([desl, Math.min(desl + cab.noTam, lim[nivel - 1][1])]); // filhos deste nó
      }
    }
    if (folha) return { deslocs: proximos, inicioFeicoes: base + total * NO };
    nos = proximos; if (!nos.length) return { deslocs: [], inicioFeicoes: base + total * NO };
    passo(T('lendo o índice do arquivo'));
  }
}

/* Geometria FlatGeobuf -> GeoJSON */
function geometria(f, g, tipo) {
  const t = f.u8(g, 6) || tipo, xyv = f.vetor(g, 1), ends = f.vetor(g, 0), v = f.v;
  const pts = (a, b) => { const r = []; for (let k = a; k < b; k++) r.push([v.getFloat64(xyv.p + 16 * k, true), v.getFloat64(xyv.p + 16 * k + 8, true)]); return r; };
  const aneis = () => { if (!xyv) return []; const n = xyv.n / 2, r = []; let a = 0; const fins = ends ? Array.from({ length: ends.n }, (_, k) => v.getUint32(ends.p + 4 * k, true)) : [n]; for (const e of fins) { r.push(pts(a, e)); a = e; } return r; };
  if (t === 1) return xyv ? { type: 'Point', coordinates: pts(0, 1)[0] } : null;
  if (t === 2) return { type: 'LineString', coordinates: pts(0, (xyv ? xyv.n : 0) / 2) };
  if (t === 3) return { type: 'Polygon', coordinates: aneis() };
  if (t === 4) return { type: 'MultiPoint', coordinates: pts(0, (xyv ? xyv.n : 0) / 2) };
  if (t === 5) return { type: 'MultiLineString', coordinates: aneis() };
  if (t === 6) { const ps = f.vetor(g, 7), r = []; for (let k = 0; ps && k < ps.n; k++) { const p = geometria(f, f.item(ps, k), 3); if (p) r.push(p.coordinates); } return { type: 'MultiPolygon', coordinates: r }; }
  return null;
}

/* Atributos: sequência de (índice da coluna uint16, valor) */
function atributos(f, ft, colunas) {
  const pv = f.vetor(ft, 1), r = {}; if (!pv) return r;
  const v = f.v; let p = pv.p; const fim = pv.p + pv.n;
  while (p + 2 <= fim) {
    const c = colunas[v.getUint16(p, true)]; p += 2; if (!c) break;
    switch (c.tipo) {
      case 0: r[c.nome] = v.getInt8(p); p += 1; break;
      case 1: r[c.nome] = v.getUint8(p); p += 1; break;
      case 2: r[c.nome] = !!v.getUint8(p); p += 1; break;
      case 3: r[c.nome] = v.getInt16(p, true); p += 2; break;
      case 4: r[c.nome] = v.getUint16(p, true); p += 2; break;
      case 5: r[c.nome] = v.getInt32(p, true); p += 4; break;
      case 6: r[c.nome] = v.getUint32(p, true); p += 4; break;
      case 7: r[c.nome] = Number(v.getBigInt64(p, true)); p += 8; break;
      case 8: r[c.nome] = Number(v.getBigUint64(p, true)); p += 8; break;
      case 9: r[c.nome] = v.getFloat32(p, true); p += 4; break;
      case 10: r[c.nome] = v.getFloat64(p, true); p += 8; break;
      default: { const n = v.getUint32(p, true); p += 4; if (c.tipo !== 14) r[c.nome] = dec.decode(new Uint8Array(v.buffer, v.byteOffset + p, n)); p += n; } // texto, JSON, data; binário é pulado
    }
  }
  return r;
}

/* Lê as feições da caixa. Devolve uma lista de Features GeoJSON (com .limite se bateu a trava). */
GH.lerFgb = async function (url, caixa, sinal, passo) {
  passo(T('lendo o cabeçalho do arquivo'));
  const cab = await cabecalho(url, sinal);
  if (!cab.n || !cab.noTam) throw new Error(T('o arquivo não tem índice espacial'));
  const { deslocs, inicioFeicoes } = await buscar(url, cab, caixa, sinal, passo);
  const saida = []; if (!deslocs.length) return saida;
  if (deslocs.length > MAX_FEICOES) { deslocs.length = MAX_FEICOES; saida.limite = true; }
  deslocs.sort((a, b) => a - b);
  // Cada feição = uint32 tamanho + FlatBuffer. Pede do primeiro deslocamento do grupo até o último + 4 KB e completa se faltar.
  const grupos = juntar(deslocs.map(d => [d, d + 1]), JUNTAR); let feitos = 0, k = 0;
  for (const [a, b] of grupos) {
    let buf = await faixa(url, inicioFeicoes + a, inicioFeicoes + b + 4096, sinal);
    for (; k < deslocs.length && deslocs[k] < b; k++) {
      let o = deslocs[k] - a;
      if (o + 4 > buf.length) buf = await mais(buf, url, inicioFeicoes + a, o + 4 + 4096, sinal);
      const tam = new DataView(buf.buffer, buf.byteOffset, buf.byteLength).getUint32(o, true);
      if (o + 4 + tam > buf.length) buf = await mais(buf, url, inicioFeicoes + a, o + 4 + tam + 4096, sinal);
      const f = fb(buf.subarray(o + 4, o + 4 + tam)), ft = f.raiz(0), g = f.tabela(ft, 0);
      const geom = g ? geometria(f, g, cab.tipoGeom) : null;
      if (geom) saida.push({ type: 'Feature', properties: atributos(f, ft, cab.colunas), geometry: geom });
      if (++feitos % 5000 === 0) { passo(T`${GH.num(feitos)} feições`); await new Promise(s => setTimeout(s)); }
    }
  }
  passo(T`${GH.num(saida.length)} feições`);
  return saida;
};
/* Completa um pedaço que veio curto (feição maior que a folga) */
async function mais(buf, url, inicio, ate, sinal) {
  const resto = await faixa(url, inicio + buf.length, inicio + ate, sinal), n = new Uint8Array(buf.length + resto.length);
  n.set(buf); n.set(resto, buf.length); return n;
}
}
