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
const TIPOS = new Set(['wfs', 'arcgis', 'gbif', 'fbds', 'stac', 'worldcover', 'hansen', 'blocos', 'wcs', 'fgb']);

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

const curto = c => c.split(':').pop().replace(/^BC250_\d{4}_/, '').replace(/[^A-Za-z0-9_]+/g, '_').toLowerCase();

/* Devolve {camadas: [{nome, feats}], avisos: []}. */
GH.baixarVetor = async function (f, area, sinal, passo) {
  const brutas = [], avisos = [];
  if (f.max_km2 && area.ha > f.max_km2 * 100) throw new Error(T`este dado aceita áreas de até ${GH.areaTxt(f.max_km2 * 100)}, a sua tem ${GH.areaTxt(area.ha)}`);
  if (f.tipo === 'wfs') {
    const falhas = [];
    for (const c of f.camadas) {
      try { const fs = await camadaWfs(f, c, area.bbox, sinal, passo); brutas.push([curto(c), fs]); }
      catch (e) { if (sinal.aborted) throw e; falhas.push(curto(c) + ': ' + e.message); }
    }
    if (!brutas.length) throw new Error(falhas[0]);
    if (falhas.length) avisos.push(T`não veio: ${falhas.join('; ')}`);
    if (f.juntar) { const lim = brutas.some(b => b[1].limite), t = brutas.flatMap(b => b[1]); t.limite = lim; brutas.splice(0, brutas.length, ['', t]); }
  } else if (f.tipo === 'arcgis') {
    const t = []; for (const r of await Promise.all([f.url, ...(f.urls_extras || [])].map(u => camadaArcgis(u, area.bbox, sinal, passo, f.campos)))) { if (r.limite) t.limite = true; for (const x of r) t.push(x); }
    brutas.push(['', t]);
  } else if (f.tipo === 'blocos') brutas.push(['', await GH.baixarOsm(f, area, sinal, passo)]);
  else if (f.tipo === 'gbif') brutas.push(['', await gbif(f, area.bbox, sinal, passo)]);
  else if (f.tipo === 'fgb') { // arquivo FlatGeobuf na nuvem (edificações): lê só o pedaço da área (fgb.js)
    const [x0, y0, x1, y1] = area.bbox, km2 = (x1 - x0) * 111.32 * Math.cos((y0 + y1) / 2 * Math.PI / 180) * (y1 - y0) * 110.57, lim = f.area_max_km2 || 3000;
    if (km2 > lim) throw new Error(T`área grande demais para este dado (retângulo de ${GH.num(Math.round(km2))} km², limite ${GH.num(lim)} km²): escolha um município ou desenhe uma área menor`);
    brutas.push(['', await GH.lerFgb(f.url, area.bbox, sinal, passo)]);
  }
  passo(T('recortando'));
  const camadas = []; let defeito = 0;
  for (const [rot, fs] of brutas) {
    if (fs.simplificado) avisos.push(T('área grande: as linhas e contornos vieram simplificados'));
    if (fs.limite) avisos.push(T`o limite de ${GH.num(fs.length)} feições foi atingido: pode faltar dado, use uma área menor`);
    const feats = []; let t0 = performance.now();
    for (const x of fs) {
      const r = GH.recortar(area, x, f.manter_inteiras); if (r) feats.push(r); if (x.semRecorte) defeito++;
      if (performance.now() - t0 > 40) { await new Promise(s => setTimeout(s)); if (sinal.aborted) throw new DOMException('cancelado', 'AbortError'); t0 = performance.now(); }
    }
    if (feats.length) camadas.push({ nome: f.id + (rot && brutas.length > 1 ? '_' + rot : ''), feats });
  }
  if (defeito) avisos.push(T`${defeito} polígonos têm defeito na origem e vieram sem recorte`);
  return { camadas, avisos };
};
}
