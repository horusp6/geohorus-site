/* Conectores de vetores: pedem a cada órgão só o que toca a área e recortam no navegador.
   A lista de fontes é a MESMA do plugin QGIS (fontes.json); aqui ficam só as diferenças do navegador. */
'use strict';
{
const GH = window.GH, T = GH.T;
GH.LISTA_URL = '/radar/plugin-fontes.json';

/* Estas fontes não deixam outro site ler os arquivos: precisam de um repasse no servidor da GEO HORUS. */
GH.PRECISA_REPASSE = new Set(['fbds_hidrografia', 'fbds_app_uso', 'bdc_cbers4a_wpm', 'cbers_wfi_recente', 'cbers_mux_recente',
  // dados estaduais cujos servidores recusam outro site (conferido em 27/12/2026: GO responde 403, PR não manda o cabeçalho CORS)
  'go_ucs_estaduais', 'go_outorgas', 'go_area_queimada_2025', 'pr_solos', 'pr_microbacias', 'pr_licenciamento',
  // IPHAN responde, mas sem o cabeçalho CORS (conferido em 28/12/2026): só no plugin por enquanto
  'iphan_sitios_arqueologicos', 'iphan_bens_materiais']);

/* O plugin baixa o OpenStreetMap pelo Overpass (tipo "osm"); aqui o mesmo dado vem dos blocos do OpenFreeMap
   (fontes-mundo.json). Os pacotes do catálogo citam os nomes do plugin: cada um aponta para o(s) daqui. */
GH.APELIDOS = { osm_ruas_nomes: ['osm_vias'], osm_edificacoes: ['osm_edificios'], osm_agua: ['osm_rios', 'osm_agua'] };
GH.idsDaqui = ids => [...new Set(ids.flatMap(i => GH.APELIDOS[i] || [i]))];

/* Aviso de serviço fora do ar (igual ao plugin 0.6): antes de baixar, uma batida rápida na porta de cada órgão.
   Sem CORS o navegador não vê o código da resposta nem separa "recusou" de "bloqueado por política" (o IBGE manda
   Cross-Origin-Resource-Policy e cai como erro, mas está no ar). Por isso só conta como fora do ar quem não
   atende em 8 segundos (servidor parado ou travado): esse fica por último na fila. */
GH.sondar = async function (fontes) {
  const hosts = new Map(); for (const f of fontes) { let h; try { h = new URL(f.url).origin; } catch { continue; } (hosts.get(h) || hosts.set(h, []).get(h)).push(f.id); }
  const fora = new Set();
  await Promise.all([...hosts].map(async ([h, ids]) => { try { await fetch(h + '/', { method: 'HEAD', mode: 'no-cors', cache: 'no-store', credentials: 'omit', signal: AbortSignal.timeout(8000) }); } catch (e) { if (e && (e.name === 'TimeoutError' || e.name === 'AbortError')) ids.forEach(i => fora.add(i)); } }));
  return fora;
};

/* Mesmo dado, servidor que aceita o navegador (Planetary Computer, sem cadastro). */
const PC = 'https://planetarycomputer.microsoft.com/api/stac/v1';
const TROCAS = {
  cop_dem30: { url: PC, colecao: 'cop-dem-glo-30', ativo: 'data', assinar: 'pc', declive: true },
  esa_worldcover: { tipo: 'stac', url: PC, colecao: 'esa-worldcover', ativo: 'map', assinar: 'pc', modo: 'mosaico', filtroAno: '2021' }
};
const TIPOS = new Set(['wfs', 'arcgis', 'gbif', 'fbds', 'stac', 'worldcover', 'hansen', 'blocos', 'wcs', 'fgb', 'power', 'sidra']); // power e sidra: tabelas (01/01/2027)

/* O catálogo cita o botão ⚙ do plugin; aqui a data das imagens antigas fica nos ajustes da página. */
const semBotao = (f, t) => !t ? t : f.modo === 'data_alvo' ? t.replace(/no ⚙/g, 'nos ajustes') : t.replace(/\s*\([^()]*⚙[^()]*\)/g, '').replace(/[^.]*⚙[^.]*\.?/g, '').trim();
// Licença que proíbe uso comercial (CC BY-NC-SA): não entra nesta página. Conferido no STAC do Planetary Computer em 27/12/2026.
const SO_NAO_COMERCIAL = new Set(['chloris_biomassa']);
// Fusão do CBERS-4A feita a partir das bandas de 8 m e da pancromática de 2 m: lê faixas inteiras da cena (pesado demais para o navegador). Só no plugin.
const SO_PLUGIN = new Set(['cbers4a_wpm_fusao']);
// Fontes que pedem o plugin 0.5 vêm como "stac_0_5" (os plugins antigos pulam esse tipo); aqui são STAC comum.
const tipoDe = f => f.tipo === 'stac_0_5' ? 'stac' : f.tipo;
GH.prepararLista = function (dados, mundo) { // catálogo do plugin + fontes do mundo; no inglês, nomes traduzidos
  if (!dados || !Array.isArray(dados.fontes)) throw new Error('lista de fontes em formato desconhecido');
  const en = f => !GH.EN ? {} : { nome: f.nome_en || (GH.FONTES_EN[f.id] || [f.nome])[0], descricao: f.descricao_en || (GH.FONTES_EN[f.id] || [])[1] || '' };
  const fontes = [...dados.fontes, ...((mundo || {}).fontes || [])].map(f => ({ ...f, tipo: tipoDe(f) })).filter(f => TIPOS.has(f.tipo) && !SO_NAO_COMERCIAL.has(f.id) && !SO_PLUGIN.has(f.id) && /^[a-z0-9_]{2,60}$/.test(f.id) && /^https:\/\/[^/]+\.[a-z]/.test(f.url))
    .map(f => ({ ...f, ...(TROCAS[f.id] || {}), nome: semBotao(f, f.nome), descricao: semBotao(f, f.descricao), ...en(f), urlOficial: f.link || f.url, repasse: f.tipo === 'fbds' || GH.PRECISA_REPASSE.has(f.id) }));
  return { ...dados, fontes, temas: [...new Set([...dados.temas, ...fontes.map(f => f.tema)])] };
};

GH.pedirJson = async function (url, params, sinal, segundos = 180) {
  const u = params ? url + (url.includes('?') ? '&' : '?') + new URLSearchParams(params) : url;
  const erro = m => { const e = new Error(m); e.rede = true; return e; };
  for (let t = 0; ; t++) {
    const lim = AbortSignal.timeout(segundos * 1000); let r, corpo;
    try { r = await fetch(u, { signal: sinal ? AbortSignal.any([sinal, lim]) : lim }); corpo = await r.text(); }
    catch (e) {
      if (sinal && sinal.aborted) throw e;
      if (lim.aborted) throw Object.assign(erro(T`o servidor demorou mais de ${Math.ceil(segundos / 60)} min para responder`), { demorou: true });
      if (t < 2) { await new Promise(s => setTimeout(s, 1500 * (t + 1))); continue; }
      throw erro(T('o servidor não respondeu'));
    }
    if ((r.status >= 500 || r.status === 429) && t < 2) { await new Promise(s => setTimeout(s, 2000 * (t + 1))); continue; }
    try { const j = JSON.parse(corpo); if (r.ok) return j; } catch { /* resposta em XML ou HTML: tratada abaixo */ }
    const m = corpo.match(/<(?:ows:)?ExceptionText>([\s\S]*?)<\//) || corpo.match(/<ServiceException[^>]*>([\s\S]*?)<\//);
    throw erro(m && /java\.|exception|connection|timed out/i.test(m[1]) ? T('o servidor do órgão está com falha agora, tente mais tarde') : m ? m[1].trim().slice(0, 200) : T`o servidor respondeu com erro (${r.status})`);
  }
};

const PAG = 1000, MAX = 50000;
async function camadaWfs(f, camada, [x0, y0, x1, y1], sinal, passo) {
  const espera = f.pesado ? 420 : 240, base = { service: 'WFS', request: 'GetFeature', outputFormat: f.formato || 'application/json', srsName: 'EPSG:4326' };
  if (f.wfs_versao === '1.0.0') {
    const r = (await GH.pedirJson(f.url, { ...base, version: '1.0.0', typeName: camada, maxFeatures: MAX, bbox: [x0, y0, x1, y1].join() }, sinal, espera)).features || [];
    r.limite = r.length >= MAX; return r;
  }
  const tudo = []; let paginar = true;
  for (;;) {
    const p = { ...base, version: '2.0.0', typeNames: camada, bbox: [y0, x0, y1, x1].join() + ',urn:ogc:def:crs:EPSG::4326', count: paginar ? PAG : MAX };
    if (paginar) p.startIndex = tudo.length;
    let j; try { j = await GH.pedirJson(f.url, p, sinal, espera); }
    catch (e) { if (paginar && (/primary key/i.test(e.message) || (!tudo.length && /details omitted|\(400\)/i.test(e.message)))) { paginar = false; continue; } throw e; } // IBGE censo 2022: 400 "(details omitted)" ao paginar
    for (const x of j.features || []) tudo.push(x);
    passo(T`${GH.num(tudo.length)} feições`);
    if (!paginar || (j.features || []).length < PAG) break;
    if (tudo.length >= MAX) { tudo.limite = true; break; }
  }
  return tudo;
}
// campos: lista do catálogo (outFields) para deixar de fora colunas com dado pessoal (nome, CPF)
async function camadaArcgis(url, [x0, y0, x1, y1], sinal, passo, campos) {
  const tudo = []; let paginar = true;
  const outFields = /^(\*|[A-Za-z0-9_]+(,[A-Za-z0-9_]+)*)$/.test(campos || '') ? campos : '*';
  for (;;) {
    const p = { where: '1=1', outFields, f: 'geojson', geometry: [x0, y0, x1, y1].join(), geometryType: 'esriGeometryEnvelope', inSR: 4326, outSR: 4326, spatialRel: 'esriSpatialRelIntersects', returnGeometry: true };
    if (paginar) Object.assign(p, { resultOffset: tudo.length, resultRecordCount: PAG });
    const j = await GH.pedirJson(url + '/query', p, sinal, 45).catch(e => { if (sinal.aborted || !e.demorou) throw e; return GH.pedirJson(url + '/query', p, sinal, 180); }); // servidor que empaca (USGS) costuma responder logo no segundo pedido
    if (j.error) { if (paginar && /agination/.test(j.error.message || '')) { paginar = false; continue; } throw new Error(j.error.message || T('erro no servidor')); }
    const fs = j.features || []; for (const x of fs) tudo.push(x); passo(T`${GH.num(tudo.length)} feições`);
    const mais = j.exceededTransferLimit || (j.properties && j.properties.exceededTransferLimit);
    if (!mais || !fs.length) break;
    if (!paginar || tudo.length >= MAX) { tudo.limite = true; break; }
  }
  return tudo;
}
async function gbif(f, [x0, y0, x1, y1], sinal, passo) {
  const geometry = `POLYGON((${x0} ${y0},${x1} ${y0},${x1} ${y1},${x0} ${y1},${x0} ${y0}))`, lim = f.limite || 3000, tudo = [];
  const campos = ['gbifID', 'scientificName', 'species', 'family', 'kingdom', 'eventDate', 'year', 'basisOfRecord', 'recordedBy', 'institutionCode', 'datasetName', 'license', 'occurrenceID'];
  for (let o = 0; o < lim;) {
    const j = await GH.pedirJson(f.url, { geometry, hasCoordinate: true, hasGeospatialIssue: false, limit: 300, offset: o }, sinal, 120), rs = j.results || [];
    for (const r of rs) if (r.decimalLongitude != null) tudo.push({ type: 'Feature', properties: { ...Object.fromEntries(campos.map(k => [k, r[k] ?? null])), link: 'https://www.gbif.org/occurrence/' + r.gbifID }, geometry: { type: 'Point', coordinates: [r.decimalLongitude, r.decimalLatitude] } });
    o += rs.length; passo(T`${GH.num(tudo.length)} registros`);
    if (j.endOfRecords || !rs.length) return tudo;
  }
  tudo.limite = true; return tudo;
}

/* Tabelas que viram camada (01/01/2027, igual ao tabelas.py do plugin 0.8.0).
   NASA POWER: médias de cada mês num ponto por célula da grade MERRA-2 (0,5° x 0,625°, cerca de 50 km) dentro da área;
   área pequena ganha 1 ponto. IBGE SIDRA: números de cada município que toca a área, no contorno inteiro do município. */
const MESES = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'], MESES_PT = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
const DIAS = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31]; // ano comum: mm/dia x dias = mm no mês
function pontosGrade(area) {
  const [x0, y0, x1, y1] = area.bbox, r4 = v => Math.round(v * 1e4) / 1e4; let pts = [];
  for (let la = Math.round(y0 / .5) * .5; la <= y1; la += .5) for (let lo = Math.round(x0 / .625) * .625; lo <= x1; lo += .625) if (GH.dentro(area, lo, la)) pts.push([r4(lo), r4(la)]);
  if (pts.length > 16) { const p = pts.length / 16; pts = Array.from({ length: 16 }, (_, i) => pts[Math.floor(i * p)]); } // amostra espalhada
  if (!pts.length) { // área pequena: o ponto da área mais perto do meio do retângulo
    const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, a = GH.amostra(area, 100);
    const m = a.length ? a.reduce((b, q) => Math.hypot(q[0] - cx, q[1] - cy) < Math.hypot(b[0] - cx, b[1] - cy) ? q : b) : [cx, cy]; pts = [[r4(m[0]), r4(m[1])]];
  }
  return pts;
}
const valPower = v => v == null || v <= -998 ? null : v; // a NASA POWER marca falta com -999
function pontoPower(lo, la, j) {
  const p = j.properties.parameter, h = j.header || {}, chuva = MESES.map(m => valPower(p.PRECTOTCORR[m])), temp = MESES.map(m => valPower(p.T2M[m]));
  const mm = chuva.map((c, i) => c == null ? null : Math.round(c * DIAS[i])), ok = mm.every(x => x != null), rad = valPower(p.ALLSKY_SFC_SW_DWN.ANN);
  const pr = { chuva_ano: ok ? mm.reduce((a, b) => a + b, 0) : null, temp_med: valPower(p.T2M.ANN), umid_med: valPower(p.RH2M.ANN), rad_kwh: rad == null ? null : Math.round(rad / 3.6 * 100) / 100, vento_ms: valPower(p.WS2M.ANN) };
  if (ok) { pr.mes_chuva = MESES_PT[mm.indexOf(Math.max(...mm))]; pr.mes_seco = MESES_PT[mm.indexOf(Math.min(...mm))]; }
  MESES_PT.forEach((m, i) => { pr['chuva_' + m] = mm[i]; }); MESES_PT.forEach((m, i) => { pr['temp_' + m] = temp[i]; });
  const rg = String(h.range || ''); pr.periodo = rg.includes('(') ? rg.slice(rg.indexOf('(') + 1, rg.indexOf(')')) : rg;
  pr.celula = '0,5 x 0,625 graus (cerca de 50 km)'; pr.fonte = 'NASA POWER ' + ((h.api || {}).version || '');
  return { type: 'Feature', properties: pr, geometry: { type: 'Point', coordinates: [lo, la] } };
}
async function power(f, area, sinal, passo) {
  const tudo = [], falhas = [];
  for (const [lo, la] of pontosGrade(area)) {
    try { tudo.push(pontoPower(lo, la, await GH.pedirJson(f.url, { parameters: 'PRECTOTCORR,T2M,RH2M,ALLSKY_SFC_SW_DWN,WS2M', community: 'AG', format: 'JSON', longitude: lo, latitude: la }, sinal, 120))); passo(T`${GH.num(tudo.length)} pontos`); }
    catch (e) { if (sinal.aborted) throw e; falhas.push(e.message); }
  }
  if (!tudo.length) throw new Error(falhas[0] || T('a NASA POWER não respondeu'));
  if (falhas.length) tudo.aviso = T`faltaram ${falhas.length} pontos (a NASA POWER não respondeu)`;
  return tudo;
}
// SIDRA: '-' é zero; 'X' (sigilo), '..' e '...' (sem dado) ficam vazios, nunca zero
const numSidra = v => { v = String(v).trim(); if (v === '-') return 0; const n = Number(v); return v !== '' && isFinite(n) ? n : null; };
const REBANHOS = { 2670: 'bovinos', 2681: 'caprinos', 2677: 'ovinos', 32794: 'suinos', 32796: 'galinaceos' };
// Códigos conferidos no apisidra.ibge.gov.br em 01/01/2027: Censo 2022 (4709), estimativa (6579), PPM (3939), PAM (5457)
const TAB_SIDRA = [['população 2022', '/t/4709/n6/{m}/v/93/p/all'], ['população estimada', '/t/6579/n6/{m}/v/9324/p/last%201'],
  ['rebanhos', '/t/3939/n6/{m}/v/105/p/last%201/c79/2670,2681,2677,32794,32796'], ['lavouras', '/t/5457/n6/{m}/v/8331/p/last%201/c782/all'],
  ['Censo Agropecuário', '/t/6754/n6/{m}/v/183,184/p/all']]; // Censo Agro 2017: 183 = estabelecimentos, 184 = área (ha), igual ao plugin 0.9.0
const CAMPOS_SIDRA = ['geocodigo', 'municipio', 'pop_2022', 'pop_est', 'ano_pop', 'bovinos', 'caprinos', 'ovinos', 'suinos', 'galinaceos', 'ano_reb', 'lav_ha', 'ano_lav', ...[1, 2, 3, 4, 5].flatMap(i => ['lav' + i + '_nome', 'lav' + i + '_ha']), 'estab_agro', 'area_agro', 'ano_agro', 'fonte'];
async function sidra(f, area, sinal, passo) {
  const ibge = { id: 'ctx', tipo: 'wfs', url: 'https://geoservicos.ibge.gov.br/geoserver/ows', camadas: ['CCAR:BC250_2025_lml_municipio_a'] };
  const mun = (await camadaWfs(ibge, ibge.camadas[0], area.bbox, sinal, passo)).filter(x => GH.recortar(area, x, true)); // o retângulo pega vizinhos que não tocam a área
  if (!mun.length) return [];
  if (mun.length > 80) throw new Error(T`a área toca ${mun.length} municípios; o limite é 80 (use uma área menor)`);
  const cods = mun.map(x => String(x.properties.geocodigo)), num = Object.fromEntries(cods.map(c => [c, {}])), lav = Object.fromEntries(cods.map(c => [c, []])), falhas = [];
  for (const [rot, t] of TAB_SIDRA) {
    passo(T`SIDRA: ${T(rot)}`);
    try {
      const linhas = (await GH.pedirJson(f.url.replace(/\/$/, '') + t.replace('{m}', cods.join(',')), null, sinal, 120)).slice(1);
      for (const r of linhas) {
        const p = num[r.D1C]; if (!p) continue; const v = numSidra(r.V);
        if (rot === 'população 2022') p.pop_2022 = v;
        else if (rot === 'população estimada') { p.pop_est = v; p.ano_pop = r.D3N; }
        else if (rot === 'Censo Agropecuário') { const k = { 183: 'estab_agro', 184: 'area_agro' }[r.D2C]; if (k) { p[k] = v; p.ano_agro = r.D3N; } }
        else if (rot === 'rebanhos') { if (REBANHOS[r.D4C]) { p[REBANHOS[r.D4C]] = v; p.ano_reb = r.D3N; } }
        else if (r.D4C === '0') { p.lav_ha = v; p.ano_lav = r.D3N; } else if (v) lav[r.D1C].push([v, String(r.D4N || '').replace(/\*/g, '').trim()]);
      }
    } catch (e) { if (sinal.aborted) throw e; falhas.push(T(rot) + ' (' + e.message.slice(0, 80) + ')'); }
  }
  if (falhas.length === TAB_SIDRA.length) throw new Error(T`o SIDRA não respondeu: ${falhas.join('; ')}`);
  const tudo = mun.map((x, k) => {
    const c = cods[k], p = { geocodigo: c, municipio: x.properties.nome, ...num[c], fonte: 'IBGE SIDRA (Censo 2022, estimativa, PPM, PAM e Censo Agro 2017)' };
    lav[c].sort((a, b) => b[0] - a[0]).slice(0, 5).forEach(([v, n], i) => { p['lav' + (i + 1) + '_nome'] = n; p['lav' + (i + 1) + '_ha'] = v; });
    return { type: 'Feature', geometry: x.geometry, properties: Object.fromEntries(CAMPOS_SIDRA.map(k => [k, p[k] ?? null])) };
  });
  if (falhas.length) tudo.aviso = T`faltou no SIDRA: ${falhas.join('; ')}`;
  return tudo;
}

const curto = c => c.split(':').pop().replace(/^BC250_\d{4}_/, '').replace(/[^A-Za-z0-9_]+/g, '_').toLowerCase();

/* Devolve {camadas: [{nome, feats}], avisos: []}. */
GH.baixarVetor = async function (f, area, sinal, passo) {
  const brutas = [], avisos = [];
  // entorno_km (igual ao plugin 0.8.0, postos da ANA): vale também o que está até N km em volta da área,
  // porque um sítio pequeno quase nunca tem posto dentro. O retângulo cresce N km de cada lado e nada é recortado.
  let caixa = area.bbox; const ent = +f.entorno_km || 0;
  if (ent > 0) { const [x0, y0, x1, y1] = area.bbox, dy = ent / 111.32, dx = dy / Math.max(.2, Math.cos((y0 + y1) / 2 * Math.PI / 180)); caixa = [x0 - dx, y0 - dy, x1 + dx, y1 + dy]; }
  const naCaixa = x => { let p = x.geometry && x.geometry.coordinates; if (!p) return null; while (Array.isArray(p[0])) p = p[0]; return p[0] >= caixa[0] && p[0] <= caixa[2] && p[1] >= caixa[1] && p[1] <= caixa[3] ? x : null; };
  if (f.max_km2 && area.ha > f.max_km2 * 100) throw new Error(T`este dado aceita áreas de até ${GH.areaTxt(f.max_km2 * 100)}, a sua tem ${GH.areaTxt(area.ha)}`);
  if (f.tipo === 'wfs') {
    const falhas = [];
    // caixas (igual ao plugin 0.9.0, solos da Embrapa): só pede as camadas cuja caixa [x0, y0, x1, y1] toca a área;
    // rotulos dá o nome de cada parte. Nenhum estudo cobre a área = "nada nesta área", não é erro.
    const [a0, b0, a1, b1] = area.bbox, toca = c => { const k = (f.caixas || {})[c]; return !k || !(k[2] < a0 || k[0] > a1 || k[3] < b0 || k[1] > b1); };
    const lista = f.camadas.filter(toca);
    if (!lista.length) return { camadas: [], avisos };
    for (const c of lista) {
      try { const fs = await camadaWfs(f, c, area.bbox, sinal, passo); brutas.push([(f.rotulos || {})[c] || curto(c), fs]); }
      catch (e) { if (sinal.aborted) throw e; falhas.push(curto(c) + ': ' + e.message); }
    }
    if (!brutas.length) throw new Error(falhas[0]);
    if (falhas.length) avisos.push(T`não veio: ${falhas.join('; ')}`);
    if (f.juntar) { const lim = brutas.some(b => b[1].limite), t = brutas.flatMap(b => b[1]); t.limite = lim; brutas.splice(0, brutas.length, ['', t]); }
  } else if (f.tipo === 'arcgis') {
    const urls = [f.url, ...(f.urls_extras || [])], partes = await Promise.all(urls.map(u => camadaArcgis(u, caixa, sinal, passo, f.campos)));
    // datas (igual ao plugin 0.9.0): o ArcGIS manda data em milissegundos desde 1970; vira AAAA-MM-DD
    for (const r of partes) for (const x of r) for (const k of f.datas || []) { const v = x.properties && x.properties[k]; if (typeof v === 'number' && isFinite(v)) x.properties[k] = new Date(v).toISOString().slice(0, 10); }
    if (Array.isArray(f.separar) && f.separar.length === urls.length) partes.forEach((r, i) => brutas.push([f.separar[i], r])); // pontos, linhas e áreas separados (licenciamento IBAMA)
    else { const t = []; for (const r of partes) { if (r.limite) t.limite = true; for (const x of r) t.push(x); } brutas.push(['', t]); }
  } else if (f.tipo === 'blocos') brutas.push(['', await GH.baixarOsm(f, area, sinal, passo)]);
  else if (f.tipo === 'gbif') brutas.push(['', await gbif(f, area.bbox, sinal, passo)]);
  else if (f.tipo === 'power') brutas.push(['', await power(f, area, sinal, passo)]);
  else if (f.tipo === 'sidra') brutas.push(['', await sidra(f, area, sinal, passo)]);
  else if (f.tipo === 'fgb') { // arquivo FlatGeobuf na nuvem (edificações): lê só o pedaço da área (fgb.js)
    const [x0, y0, x1, y1] = area.bbox, km2 = (x1 - x0) * 111.32 * Math.cos((y0 + y1) / 2 * Math.PI / 180) * (y1 - y0) * 110.57, lim = f.area_max_km2 || 3000;
    if (km2 > lim) throw new Error(T`área grande demais para este dado (retângulo de ${GH.num(Math.round(km2))} km², limite ${GH.num(lim)} km²): escolha um município ou desenhe uma área menor`);
    brutas.push(['', await GH.lerFgb(f.url, area.bbox, sinal, passo)]);
  }
  passo(T('recortando'));
  const camadas = []; let defeito = 0;
  for (const [rot, fs] of brutas) {
    if (fs.simplificado) avisos.push(T('área grande: as linhas e contornos vieram simplificados'));
    if (fs.aviso) avisos.push(fs.aviso); // tabelas: ponto ou tabela que não veio
    if (fs.limite) avisos.push(T`o limite de ${GH.num(fs.length)} feições foi atingido: pode faltar dado, use uma área menor`);
    const feats = []; let t0 = performance.now();
    for (const x of fs) {
      const r = ent > 0 ? naCaixa(x) : GH.recortar(area, x, f.manter_inteiras); if (r) feats.push(r); if (x.semRecorte) defeito++;
      if (performance.now() - t0 > 40) { await new Promise(s => setTimeout(s)); if (sinal.aborted) throw new DOMException('cancelado', 'AbortError'); t0 = performance.now(); }
    }
    if (feats.length) camadas.push({ nome: f.id + (rot && brutas.length > 1 ? '_' + rot : ''), feats });
  }
  if (defeito) avisos.push(T`${defeito} polígonos têm defeito na origem e vieram sem recorte`);
  return { camadas, avisos };
};
}
