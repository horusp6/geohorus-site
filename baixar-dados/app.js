/* Tela: 1 área, 2 dados, 3 baixar. Texto vindo de fora entra sempre por textContent. */
'use strict';
{
// ?v= do próprio endereço: os .json acompanham a versão publicada (ver publicar.py)
const VERSAO = ((document.currentScript || {}).src || '').split('?')[1] || '';
const GH = window.GH, T = GH.T, $ = i => document.getElementById(i), sem = s => (s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const el = (t, p = {}, ...f) => { const e = Object.assign(document.createElement(t), p); e.append(...f); return e; };
const num = GH.num;
const PADRAO_MUNDO = [
  ['Relevo', 'Altitude e declividade de 30 m', ['cop_dem30']],
  ['Uso do solo', 'Mapas de 10 m, ESA e Esri', ['esa_worldcover', 'esri_lulc_anual']],
  ['Ruas e prédios', 'Estradas e construções do OpenStreetMap', ['osm_vias', 'osm_edificios']],
  ['Solo', 'pH, argila, areia e carbono', ['soilgrids']],
  ['Antes e depois', 'Landsat antigo, na data que você escolher, e imagem atual', ['landsat_historico', 's2_l2a_recente']],
  ['Seca e calor', 'Vigor da vegetação, temperatura e água, da NASA', ['modis_ndvi_16d', 'modis_lst_8d', 'modis_et_anual']],
  ['Carbono', 'Biomassa e carbono na vegetação', ['hgb_carbono', 'modis_npp_anual']]
];
/* Período das imagens recentes (pedido do Paulo, 28/12: "melhor imagem de jan 2025"): [início, fim] ou null (últimos dias). */
function periodo() {
  const m = $('periodo').value, a = +$('ano').value; if (!m || !(a >= 1984)) return null;
  if (m === 'ano') return [`${a}-01-01`, `${a}-12-31`];
  const k = +$('mes').value, fim = new Date(Date.UTC(a, k, 0)).getUTCDate(), mm = String(k).padStart(2, '0'); return [`${a}-${mm}-01`, `${a}-${mm}-${fim}`];
}
function mostrarPeriodo() { const m = $('periodo').value; $('rotMes').hidden = m !== 'mes'; $('rotAno').hidden = !m; }
const IMAGEM = ['Imagem recente', 'Sentinel-2 sem nuvem e NDVI', ['s2_l2a_recente']], RIOS_OSM = ['Rios e lagos', 'Rede de rios e massas de água', ['osm_rios', 'osm_agua']];
const KITS = {
  brasil: [
    IMAGEM,
    ['Rios e bacias', 'Drenagem, lagoas e ottobacias', ['ibge_drenagem', 'ibge_massas_dagua', 'ibge_ottobacias']],
    ['Apoio ao CAR', 'Imagem de 2008 e atual, rios, bioma, UC', ['landsat_marco_2008', 's2_l2a_recente', 'ibge_drenagem', 'ibge_biomas', 'mma_cnuc']],
    ['Relevo', 'Altitude e declividade de 30 m', ['cop_dem30', 'inpe_topodata']],
    ['Solo e geologia', 'Tipos de solo e de rocha, cores oficiais', ['ibge_pedologia', 'ibge_geologia']],
    ['Desmatamento e fogo', 'PRODES, focos de calor e perda florestal', ['inpe_prodes', 'inpe_focos', 'hansen_gfc']],
    // 28/12/2026: mesmos pacotes novos do plugin 0.5 (os que funcionam no navegador)
    ['Índices de vegetação', 'NDVI, EVI, SAVI, MSAVI, GNDVI, NDRE e NDMI de uma vez', ['s2_indices_vegetacao']],
    ['Restauração e PRAD', 'Índices, marco de 2008, relevo, solo, uso e perda florestal', ['s2_indices_vegetacao', 'landsat_marco_2008', 'cop_dem30', 'ibge_pedologia', 'esri_lulc_anual', 'hansen_gfc', 'mma_cnuc']],
    ['Bacia e nascentes', 'Relevo, rios, bacias, poços e água desde 1984', ['cop_dem30', 'ibge_drenagem', 'ibge_ottobacias', 'ibge_massas_dagua', 'sgb_siagas', 'jrc_agua']],
    ['Plano diretor', 'Limites, setores e ruas do censo, edificações, área urbana, rodovias e risco', ['ibge_municipios', 'ibge_localidades', 'ibge_setores_2022', 'ibge_faces_logradouro_2022', 'edificacoes_contornos', 'ibge_areas_urbanizadas_2022', 'ibge_favelas_2022', 'ibge_rodovias', 'sgb_risco', 'sgb_suscetibilidade']],
    PADRAO_MUNDO[1], PADRAO_MUNDO[2], ...PADRAO_MUNDO.slice(4)
  ],
  eua: [
    IMAGEM,
    ['Foto aérea', 'NAIP, 60 cm, cor natural e NDVI', ['naip']],
    ['Rios e bacias', 'Drenagem, lagos e microbacias (USGS)', ['nhd_rios', 'nhd_agua', 'wbd_bacias']],
    ['Relevo', 'Altitude e declividade de 10 m', ['usgs_3dep']],
    ['Uso do solo', 'NLCD de 30 m e ESA de 10 m', ['nlcd_2021', 'esa_worldcover']],
    ['Áreas úmidas e protegidas', 'Banhados, parques e terras públicas', ['nwi_wetlands', 'padus']],
    ['Agricultura', 'Culturas plantadas e solo', ['usda_cdl', 'soilgrids']],
    ['Ruas e prédios', 'Vias do Census e construções do OpenStreetMap', ['tiger_vias', 'osm_edificios']],
    ...PADRAO_MUNDO.slice(4)
  ],
  europa: [IMAGEM, RIOS_OSM, ...PADRAO_MUNDO.slice(0, 4), ['Incêndios', 'Áreas queimadas desde 2016 e perda florestal', ['effis_queimadas', 'hansen_gfc']], ['Áreas protegidas', 'Parques e reservas', ['osm_protegidas']], ...PADRAO_MUNDO.slice(4)],
  mundo: [IMAGEM, RIOS_OSM, ...PADRAO_MUNDO.slice(0, 4), ['Desmatamento e fogo', 'Perda florestal e área queimada', ['hansen_gfc', 'modis_queimadas_mes']], ['Áreas protegidas', 'Parques e reservas', ['osm_protegidas']], ...PADRAO_MUNDO.slice(4)]
};
let lista = { fontes: [], temas: [], autores: {} }, municipios = [], area = null, marcadas = new Set(), camadaArea = null, camadas = [], controle = null, zip = null, prontos = [];
// pacote por profissão escolhido, estilo de cada camada (editor), camadas da pessoa ("Adicionar ao mapa") e serviços que não atenderam
let pacote = null, estilos = {}, meus = [], fora = new Set();

/* ---------- Mapa ---------- */
const mapa = L.map('mapa', { zoomControl: false, preferCanvas: true }).setView(...(GH.EN ? [[30, -20], 2] : [[-13.5, -51], 4]));
/* Fundos de uso livre, também comercial: OpenFreeMap (OSM), Sentinel-2 cloudless 2016 (CC BY 4.0) e, nos EUA, foto do USGS. */
/* Mesmo fundo do plugin: mosaico de 2016 (CC BY 4.0). O de 2017 passou a vir em branco no Brasil (27/12/2026); os de 2018 em diante são não comerciais. */
const sat = L.layerGroup([L.tileLayer('https://tiles.maps.eox.at/wmts/1.0.0/s2cloudless_3857/default/g/{z}/{y}/{x}.jpg', { maxZoom: 19, maxNativeZoom: 15, attribution: '<a href="https://s2maps.eu">Sentinel-2 cloudless 2016</a> by EOX IT Services GmbH (CC BY 4.0; contains modified Copernicus Sentinel data 2016)' })]);
const usgs = L.tileLayer('https://basemap.nationalmap.gov/arcgis/rest/services/USGSImageryOnly/MapServer/tile/{z}/{y}/{x}', { maxZoom: 19, maxNativeZoom: 16, bounds: [[17, -180], [72, -64]], attribution: 'USGS The National Map' });
const webgl = (() => { try { return !!document.createElement('canvas').getContext('webgl2'); } catch { return false; } })();
const ruas = webgl ? L.maplibreGL({ style: 'https://tiles.openfreemap.org/styles/liberty', attribution: '<a href="https://openfreemap.org">OpenFreeMap</a> © <a href="https://www.openmaptiles.org/">OpenMapTiles</a>, <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>' }) : L.layerGroup();
/* Nomes e estradas por cima do satélite (pedido do Paulo, 27/12): o mesmo estilo do OpenFreeMap, só com as
   camadas de estrada, limite e rótulo (sem prédios, terreno e ícones). Sem WebGL o satélite fica sem nomes. */
const CAMADAS_NOMES = l => (l.type === 'symbol' && !/^(poi|housenumber|road_one_way|highway-shield|road_shield)/.test(l.id)) ||
  (l.type === 'line' && /^(road_|boundary_|bridge_|tunnel_)/.test(l.id) && !/hatching|path_pedestrian/.test(l.id));
if (webgl) fetch('https://tiles.openfreemap.org/styles/liberty').then(r => r.json()).then(st => {
  st.layers = st.layers.filter(CAMADAS_NOMES);
  for (const l of st.layers) if (l.type === 'line') { l.paint = { ...(l.paint || {}), 'line-opacity': 0.7 }; }
  for (const l of st.layers) if (l.type === 'symbol' && l.paint) { l.paint['text-halo-color'] = 'rgba(0,0,0,0.75)'; l.paint['text-color'] = l.id.startsWith('label_') || l.id.startsWith('water') || l.id.startsWith('highway-name') || l.id.startsWith('waterway') ? '#fff' : l.paint['text-color']; }
  mapa.createPane('nomes').style.zIndex = 250; mapa.getPane('nomes').style.pointerEvents = 'none'; // acima do satélite (tilePane = 200), abaixo da área desenhada
  sat.addLayer(L.maplibreGL({ style: st, interactive: false, pane: 'nomes', attribution: '' }));
}).catch(() => {}); // sem nomes se o OpenFreeMap não responder; o satélite continua
(webgl ? ruas : sat).addTo(mapa);
L.control.zoom({ position: 'topright', zoomInTitle: T('Aproximar'), zoomOutTitle: T('Afastar') }).addTo(mapa); L.control.layers({ ...(webgl ? { [T('Mapa')]: ruas } : {}), [T('Satélite')]: sat }, null, { collapsed: false }).addTo(mapa); L.control.scale({ imperial: GH.EN }).addTo(mapa);
mapa.attributionControl.setPrefix('Leaflet');

/* ---------- Passo 1: área ---------- */
const msg = (t, erro) => { $('msg1').textContent = t; $('msg1').classList.toggle('erro', !!erro); };
function definirArea(nome, multi) {
  let a; try { a = GH.criarArea(nome, multi); } catch (e) { msg(T`Não deu para usar essa área: ${e.message}.`, true); return false; }
  if (a.ha > 5e6) { msg(T`Essa área tem ${GH.areaTxt(a.ha)}. O navegador trabalha bem até ${GH.areaTxt(5e6)}: escolha uma parte dela.`, true); return false; }
  area = GH.paisDe(a); if (camadaArea) camadaArea.remove(); if (GH.EN && !unMexida) { GH.unidade = area.pais === 'US' ? 'us' : 'metrico'; $('unidade').value = GH.unidade; }
  if (area.regiao === 'eua') usgs.addTo(sat); else usgs.removeFrom(sat); desenharFolhas(); rotuloAuto();
  camadaArea = L.geoJSON({ type: 'MultiPolygon', coordinates: a.multi }, { interactive: false, style: { color: '#D8262E', weight: 3, fill: false } }).addTo(mapa);
  mapa.fitBounds(camadaArea.getBounds(), { padding: [30, 30] });
  $('nomeArea').textContent = nome; $('notaArea').textContent = ''; $('tamArea').textContent = GH.areaTxt(a.ha) + (area.pais ? ', ' + GH.nomePais(area.pais) : '');
  $('semArea').hidden = true; $('comArea').hidden = false; $('p1').classList.add('feito'); desenharLista(); atualizar(); return true;
}
$('trocar').onclick = () => { area = null; $('portais').dataset.uf = ''; if (camadaArea) camadaArea.remove(); $('semArea').hidden = false; $('comArea').hidden = true; $('p1').classList.remove('feito'); $('busca').value = ''; msg(T('Arraste o arquivo para o mapa ou abra aqui: KML, KMZ, GeoJSON ou shapefile em .zip. Ele não sai do seu computador.')); desenharLista(); atualizar(); $('busca').focus(); };

let foco = -1, achados = [], unMexida = false;
const lugarMundo = { mundo: true };
$('busca').oninput = () => {
  const q = sem($('busca').value.trim()); achados = GH.EN || q.length < 2 ? [] : municipios.filter(m => (sem(m[1]) + ' ' + m[2].toLowerCase()).includes(q.replace(/[,/-]\s*/g, ' ').replace(/\s+/g, ' '))).sort((a, b) => (sem(b[1]).startsWith(q) - sem(a[1]).startsWith(q)) || a[1].length - b[1].length).slice(0, 30);
  if (q.length > 2) achados.push(lugarMundo);
  foco = achados.length ? 0 : -1; sugerir();
};
function sugerir() { const u = $('sugestoes'); u.replaceChildren(...achados.map((m, i) => { const li = m.mundo ? el('li', { role: 'option', id: 'sg' + i }, T`Procurar “${$('busca').value.trim()}” no mundo todo`) : m.lugar ? el('li', { role: 'option', id: 'sg' + i }, el('b', { textContent: m.nome }), el('small', { textContent: m.resto })) : el('li', { role: 'option', id: 'sg' + i }, el('b', { textContent: m[1] }), ', ' + m[2]); li.setAttribute('aria-selected', i === foco); li.onmousedown = e => { e.preventDefault(); escolher(m); }; return li; })); u.hidden = !achados.length; $('busca').setAttribute('aria-expanded', !u.hidden); $('busca').setAttribute('aria-activedescendant', foco < 0 ? '' : 'sg' + foco); const a = u.children[foco]; if (a) a.scrollIntoView({ block: 'nearest' }); }
$('busca').onkeydown = e => { if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); if (achados.length) { foco = (foco + (e.key === 'ArrowDown' ? 1 : -1) + achados.length) % achados.length; sugerir(); } } else if (e.key === 'Enter' && achados[foco]) { e.preventDefault(); escolher(achados[foco]); } else if (e.key === 'Escape') { achados = []; sugerir(); } };
$('busca').onblur = () => { $('sugestoes').hidden = true; };
const escolher = m => m.mundo ? procurarMundo() : m.lugar ? lugar(m) : municipio(m);
/* Busca mundial no Nominatim (OpenStreetMap): só quando a pessoa pede, nunca a cada letra. */
let ultimaBusca = 0;
async function buscaReserva(q) { // Photon (komoot, mesma base do OpenStreetMap): dá só o retângulo do lugar
  const j = await GH.pedirJson('https://photon.komoot.io/api/', { q, limit: 8, lang: GH.EN ? 'en' : 'default' }, null, 20);
  return j.features.filter(x => x.properties.name).map(({ properties: p, geometry: { coordinates: [lon, lat] } }) => { const [o, n, l, s] = p.extent || [lon, lat, lon, lat]; return { name: p.name, display_name: [p.name, p.city, p.county, p.state, p.country].filter((v, i, a) => v && a.indexOf(v) === i).join(', '), boundingbox: [s, n, o, l] }; });
}
async function procurarMundo() {
  const q = $('busca').value.trim(); achados = []; sugerir(); if (q.length < 2 || Date.now() - ultimaBusca < 1100) return; ultimaBusca = Date.now(); msg(T('Procurando o lugar…'));
  try {
    const r = await GH.pedirJson('https://nominatim.openstreetmap.org/search', { q, format: 'jsonv2', polygon_geojson: 1, polygon_threshold: .0002, limit: 8, 'accept-language': GH.EN ? 'en' : 'pt-BR' }, null, 30).catch(() => buscaReserva(q));
    achados = r.filter(x => x.boundingbox).map(x => { const [n, ...o] = x.display_name.split(', '); return { lugar: true, nome: x.name || n, resto: (x.name && x.name !== n ? n + ', ' : '') + o.join(', '), g: x.geojson, b: x.boundingbox.map(Number) }; });
    if (!achados.length) return msg(T('Não achei esse lugar. Tente com o país, por exemplo: Faro, Portugal.'), true);
    msg(T('Escolha o lugar na lista. Limites: © colaboradores do OpenStreetMap.')); foco = 0; $('busca').focus(); sugerir();
  } catch { msg(T('A busca de lugares não respondeu agora. Tente de novo ou desenhe a área no mapa.'), true); }
}
function lugar(m) {
  achados = []; sugerir(); $('busca').value = m.nome; const [s, n, o, l] = m.b, pais = m.resto.split(', ').pop();
  if (m.g && /Polygon$/.test(m.g.type)) return definirArea(m.nome + (pais ? ', ' + pais : ''), m.g.type === 'Polygon' ? [m.g.coordinates] : m.g.coordinates);
  const f = v => Math.max(0, .01 - v) / 2, a = f(n - s), b = f(l - o); if (definirArea(m.nome + (pais ? ', ' + pais : ''), [[[[o - b, s - a], [l + b, s - a], [l + b, n + a], [o - b, n + a], [o - b, s - a]]]])) $('notaArea').textContent = T('Este lugar não tem limite no mapa: usamos um retângulo em volta dele.');
}
async function municipio([cod, nome, uf]) {
  achados = []; sugerir(); $('busca').value = nome + ', ' + uf; msg(T`Buscando o limite de ${nome} no IBGE…`);
  try {
    let g;
    try { g = (await GH.pedirJson('https://geoservicos.ibge.gov.br/geoserver/ows', { service: 'WFS', version: '2.0.0', request: 'GetFeature', typeNames: 'CCAR:BC250_2025_lml_municipio_a', outputFormat: 'application/json', srsName: 'EPSG:4326', cql_filter: `geocodigo='${+cod}'` }, null, 40)).features[0].geometry; }
    catch { g = (await GH.pedirJson(`https://servicodados.ibge.gov.br/api/v3/malhas/municipios/${+cod}?formato=application/vnd.geo%2Bjson&qualidade=maxima`, null, null, 40)).features[0].geometry; }
    definirArea(nome + ', ' + uf, g.type === 'Polygon' ? [g.coordinates] : g.coordinates);
  } catch (e) { msg(T('O IBGE não respondeu agora. Tente de novo ou desenhe a área no mapa.'), true); }
}

/* Desenho: um clique por canto */
let pts = [], rasc = null, modoDes = null; // modoDes: null = área de estudo; 'ponto' | 'linha' | 'area' = camada da pessoa
const MINIMO = { ponto: 1, linha: 2, area: 3 };
const rascunho = () => { if (rasc) rasc.remove(); const cor = modoDes ? $('meuCor').value : '#D8262E', m = modoDes || 'area', min = MINIMO[m];
  rasc = L.layerGroup([...(m === 'ponto' ? [] : [m === 'area' && pts.length > 2 ? L.polygon(pts, { color: cor, weight: 3, fillOpacity: .12, interactive: false }) : L.polyline(pts, { color: cor, weight: 3, interactive: false })]), ...pts.map(p => L.circleMarker(p, { radius: m === 'ponto' ? 7 : 5, color: '#fff', weight: 2, fillColor: cor, fillOpacity: 1, interactive: false }))]).addTo(mapa);
  $('concluir').disabled = pts.length < min; $('txtDes').textContent = m === 'ponto' ? (pts.length ? T`${pts.length} ponto(s) marcado(s)` : T('Clique onde fica cada ponto')) : m === 'linha' ? (pts.length < 2 ? T('Clique ao longo da linha') : T`${pts.length} vértices marcados`) : pts.length < 3 ? T('Clique nos cantos da área') : T`${pts.length} cantos marcados`; };
// 'preclick': chega mesmo quando o clique cai num dado baixado (o popup do dado engole o 'click')
const clicou = e => { pts.push(e.latlng.wrap()); rascunho(); setTimeout(() => mapa.closePopup()); };
const pararDesenho = () => { mapa.off('preclick', clicou); mapa.doubleClickZoom.enable(); document.body.classList.remove('desenhando'); $('barraDes').hidden = true; if (rasc) rasc.remove(); pts = []; modoDes = null; $('desenhar').textContent = T('Desenhar no mapa'); };
function comecarDesenho(modo) { if (document.body.classList.contains('desenhando')) pararDesenho(); pts = []; modoDes = modo; mapa.on('preclick', clicou); mapa.doubleClickZoom.disable(); document.body.classList.add('desenhando'); $('barraDes').hidden = false; rascunho(); if (!modo) $('desenhar').textContent = T('Parar de desenhar'); $('mapa').scrollIntoView({ block: 'center' }); if (!mapa.hasLayer(sat)) { ruas.remove(); sat.addTo(mapa); } }
$('desenhar').onclick = () => document.body.classList.contains('desenhando') ? pararDesenho() : comecarDesenho(null);
$('desfazer').onclick = () => { pts.pop(); rascunho(); };
$('concluir').onclick = () => { if (modoDes) { const c = pts.map(p => [p.lng, p.lat]), g = modoDes === 'ponto' ? c.map(x => ({ type: 'Point', coordinates: x })) : [modoDes === 'linha' ? { type: 'LineString', coordinates: c } : { type: 'Polygon', coordinates: [[...c, c[0]]] }]; adicionarMeu($('meuNome').value, g.map(geometry => ({ type: 'Feature', properties: {}, geometry }))); pararDesenho(); return; } const anel = pts.map(p => [p.lng, p.lat]); anel.push(anel[0]); let m; try { m = polygonClipping.union([anel]); } catch { m = [[anel]]; } if (definirArea(T('Área desenhada'), m)) pararDesenho(); };

/* Arquivo: lido aqui mesmo, sem envio */
/* Lê o arquivo aqui mesmo (nada é enviado): limite de 30 MB, tipo conferido pelo conteúdo (PK = zip, { = GeoJSON, <kml),
   .zip com no máximo 300 arquivos e 150 MB abertos (contra zip bomb), KML lido pelo DOMParser (sem entidades externas). */
async function lerFeicoes(f) {
  if (f.size > 30e6) throw new Error(T('o arquivo passa de 30 MB'));
  const u8 = new Uint8Array(await f.arrayBuffer()), fs = [];
  const deGeojson = j => { for (const x of [].concat(j)) for (const y of x.type === 'FeatureCollection' ? x.features : [x]) { const g = y.type === 'Feature' ? y.geometry : y; if (g) for (const h of g.type === 'GeometryCollection' ? g.geometries : [g]) fs.push({ type: 'Feature', properties: (y.type === 'Feature' && y.properties) || {}, geometry: h }); } };
  if (u8[0] === 0x50 && u8[1] === 0x4B) { // zip: KMZ ou shapefile
    const z = await JSZip.loadAsync(u8), nomes = Object.values(z.files).filter(x => !x.dir);
    if (nomes.length > 300 || nomes.reduce((s, x) => s + ((x._data && x._data.uncompressedSize) || 0), 0) > 150e6) throw new Error(T('o .zip é grande demais'));
    const kml = nomes.find(x => /\.kml$/i.test(x.name)); if (kml) fs.push(...deKml(await kml.async('string'))); else if (nomes.some(x => /\.shp$/i.test(x.name))) deGeojson(await shp(u8.buffer)); else throw new Error(T('não achei .kml nem .shp dentro dele'));
  } else { const t = new TextDecoder().decode(u8).trim(); if (t.startsWith('{') || t.startsWith('[')) deGeojson(JSON.parse(t)); else if (/<kml/i.test(t)) fs.push(...deKml(t)); else throw new Error(T('use KML, KMZ, GeoJSON ou shapefile em .zip')); }
  return fs.filter(x => x.geometry && Array.isArray(x.geometry.coordinates));
}
async function lerArquivo(f) {
  msg(T`Lendo ${f.name}…`);
  try {
    const gs = (await lerFeicoes(f)).map(x => x.geometry);
    const pols = gs.flatMap(g => g.type === 'Polygon' ? [g.coordinates] : g.type === 'MultiPolygon' ? g.coordinates : []).map(p => p.map(a => a.map(c => [c[0], c[1]])));
    if (!pols.length) throw new Error(T('ele não tem polígono, só pontos ou linhas'));
    let m = pols; try { m = polygonClipping.union(...pols.map(p => [p])); } catch { /* fica como veio */ }
    definirArea(f.name.replace(/\.[^.]+$/, ''), m);
  } catch (e) { msg(T`Não deu para usar o arquivo: ${e.message}.`, true); }
}
/* KML: cada Placemark vira feição com o nome dele; pontos, linhas e polígonos (a área usa só os polígonos) */
function deKml(t) {
  const d = new DOMParser().parseFromString(t, 'text/xml'), co = n => n ? n.textContent.trim().split(/\s+/).map(s => s.split(',').map(Number).slice(0, 2)).filter(c => isFinite(c[0] + c[1])) : [], tag = (n, x) => [...n.getElementsByTagNameNS('*', x)], saida = [];
  const marcas = tag(d, 'Placemark'), donos = marcas.length ? marcas : [d.documentElement];
  for (const m of donos) {
    const nome = (tag(m, 'name')[0] || {}).textContent || '', props = nome.trim() ? { nome: nome.trim().slice(0, 200) } : {};
    for (const p of tag(m, 'Polygon')) { const c = ['outerBoundaryIs', 'innerBoundaryIs'].flatMap(b => tag(p, b).map(x => co(tag(x, 'coordinates')[0]))).filter(a => a.length > 3); if (c.length) saida.push({ type: 'Feature', properties: props, geometry: { type: 'Polygon', coordinates: c } }); }
    for (const l of tag(m, 'LineString')) { const c = co(tag(l, 'coordinates')[0]); if (c.length > 1) saida.push({ type: 'Feature', properties: props, geometry: { type: 'LineString', coordinates: c } }); }
    for (const p of tag(m, 'Point')) { const c = co(tag(p, 'coordinates')[0]); if (c.length) saida.push({ type: 'Feature', properties: props, geometry: { type: 'Point', coordinates: c[0] } }); }
  }
  return saida;
}
$('arquivo').onchange = e => { const f = e.target.files[0]; if (f) lerArquivo(f); e.target.value = ''; };
$('rotArq').onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); $('arquivo').click(); } };
addEventListener('dragover', e => { e.preventDefault(); document.body.classList.add('soltar'); }); addEventListener('dragleave', () => document.body.classList.remove('soltar'));
addEventListener('drop', e => { e.preventDefault(); document.body.classList.remove('soltar'); if (e.dataTransfer.files[0] && !controle) lerArquivo(e.dataTransfer.files[0]); });

/* ---------- Passo 2: dados ---------- */
const regiao = () => area ? area.regiao : GH.EN ? 'mundo' : 'brasil';
/* Dado estadual (tem "caixa", a caixa do estado): só aparece quando a área toca o estado, como no plugin. */
const noEstado = f => !f.caixa || !area || (area.bbox[0] <= f.caixa[2] && area.bbox[2] >= f.caixa[0] && area.bbox[1] <= f.caixa[3] && area.bbox[3] >= f.caixa[1]);
const alcance = f => f.caixa ? 'brasil' : f.abrangencia, serve = f => !f.repasse && (alcance(f) === 'mundo' || alcance(f) === regiao()) && noEstado(f);
const pesquisa = f => sem([f.nome, f.palavras, f.descricao, f.orgao, T(f.tema)].join(' '));
const porId = id => lista.fontes.find(f => f.id === id);
function desenharKits() { $('kits').replaceChildren(...KITS[regiao()].map(([n, d, ids]) => [T(n), T(d), ids.filter(i => porId(i) && serve(porId(i)))]).filter(k => k[2].length).map(([n, d, ids]) => { const b = el('button', { type: 'button', className: 'kit' }, el('b', { textContent: n }), el('span', { textContent: d })); b.setAttribute('aria-pressed', ids.every(i => marcadas.has(i))); b.onclick = () => { const tira = ids.every(i => marcadas.has(i)); ids.forEach(i => tira ? marcadas.delete(i) : marcadas.add(i)); desenharLista(); atualizar(); }; return b; })); }
/* Pacotes por profissão (catálogo do plugin, grupo "profissao"): marcam os dados daquele trabalho e trazem as perguntas
   que os Números da área respondem depois de baixar. Só no Brasil, como no plugin. */
const idsPacote = p => GH.idsDaqui(p.ids).filter(i => porId(i) && serve(porId(i)));
function desenharProfissao() {
  const box = $('profissao'), ps = regiao() === 'brasil' ? (lista.pacotes || []).filter(p => p.grupo === 'profissao' && Array.isArray(p.ids)) : [];
  if (box.dataset.r === regiao() + ps.length) return; box.dataset.r = regiao() + ps.length; if (!ps.length) { box.replaceChildren(); pacote = null; return; }
  const s = el('select', { id: 'prof' }, el('option', { value: '', textContent: T('Escolha o seu trabalho (opcional)') }), ...ps.map((p, i) => el('option', { value: i, textContent: T(p.nome) }))), mais = el('div');
  s.onchange = () => { if (pacote) idsPacote(pacote).forEach(i => marcadas.delete(i)); pacote = ps[s.value] || null; mais.replaceChildren();
    if (pacote) { idsPacote(pacote).forEach(i => marcadas.add(i)); mais.append(el('p', { className: 'desc', textContent: T(pacote.descricao || '') }), ...(pacote.perguntas || []).length ? [el('p', { className: 'desc', textContent: T('Depois de baixar, os Números da área respondem:') }), el('ol', {}, ...pacote.perguntas.map(q => el('li', { textContent: T(q.texto) })))] : []); }
    desenharLista(); atualizar(); };
  box.replaceChildren(el('label', { className: 'regra' }, T('Pacote do seu trabalho: os dados que cada profissão precisa enxergar'), s), mais);
}
function desenharLista() {
  desenharPortais(); desenharLogin(); desenharProfissao();
  const q = sem($('filtro').value).split(/\s+/).filter(Boolean), cont = [];
  for (const t of lista.temas) { const fs = lista.fontes.filter(f => f.tema === t && (serve(f) || (f.repasse && regiao() === 'brasil' && noEstado(f))) && q.every(p => pesquisa(f).includes(p))); if (!fs.length) continue;
    cont.push(el('h3', { textContent: T(t) })); for (const f of fs) { const ok = serve(f), c = el('input', { type: 'checkbox', checked: marcadas.has(f.id) && ok, disabled: !ok }); c.onchange = () => { c.checked ? marcadas.add(f.id) : marcadas.delete(f.id); atualizar(); };
      const info = el('div', { className: 'saber', hidden: true }), bt = el('button', { type: 'button', className: 'btSaber', textContent: T('ℹ Saber mais'), title: T('O que é, quem faz, como citar e a página oficial') });
      bt.onclick = ev => { ev.preventDefault(); ev.stopPropagation(); if (!info.childElementCount) info.append(...saberMais(f)); info.hidden = !info.hidden; bt.setAttribute('aria-expanded', String(!info.hidden)); };
      cont.push(el('label', { className: 'fonte' + (ok ? '' : ' fora') }, c, el('span', {}, f.nome, ' ', bt, el('small', { textContent: f.repasse ? T('Ainda não baixa pelo navegador.') : f.descricao || '' }))), info); } }
  $('lista').replaceChildren(...(cont.length ? cont : [el('p', { className: 'dica', textContent: T('Nada com esse nome. Tente uma palavra mais curta, como "rio" ou "solo".') })])); $('sumLista').textContent = T`Escolher na lista completa (${lista.fontes.filter(serve).length} conjuntos)`;
}
$('filtro').oninput = desenharLista;
/* "Saber mais" de cada dado (igual à janela do plugin): quem faz, escala, ano, cobertura, como citar
   e o link da página oficial ("pagina" no catálogo, conferida à mão). Sem página conferida, um link de
   busca na internet, avisando que é só uma busca: nunca adivinhamos endereço. Links abrem em outra aba. */
function saberMais(f) {
  const lin = (k, v) => v ? el('div', {}, el('b', { textContent: T(k) + ': ' }), String(v)) : '',
    cob = f.abrangencia === 'mundo' ? T('mundo inteiro') : (f.abrangencia && f.abrangencia !== 'brasil' ? T('só o estado') + ' ' + f.abrangencia : T('Brasil')),
    busca = 'https://duckduckgo.com/?q=' + encodeURIComponent(((f.titulo || f.nome) + ' ' + f.orgao).trim()),
    pag = [f.pagina, f.link].find(u => u && /^https:\/\//.test(u)),
    link = pag
      ? el('a', { href: pag, target: '_blank', rel: 'noopener noreferrer', textContent: T('🔗 Página oficial do dado') })
      : el('span', {}, el('a', { href: busca, target: '_blank', rel: 'noopener noreferrer', textContent: T('🔎 Procurar a página oficial na internet') }), el('small', { textContent: ' ' + T('(ainda não conferimos a página oficial deste dado)') }));
  return [f.titulo && f.titulo !== f.nome ? el('div', {}, el('i', { textContent: f.titulo })) : '', f.sobre ? el('p', { textContent: f.sobre }) : '',
    lin('Quem faz', f.orgao), lin('Escala ou resolução', f.escala), lin('Ano', f.ano), lin('Cobertura', cob), lin('Licença', f.licenca),
    el('div', {}, link), el('div', {}, el('b', { textContent: T('Como citar (ABNT, confira antes de usar)') + ': ' }), abnt(f))].filter(Boolean);
}
/* Onde achar mais dados do estado: só links para sites oficiais (o mesmo arquivo do plugin, portais-estaduais.json).
   A página não lê esses sites; quem abre é o navegador da pessoa. */
let portais = { sites: [] };
const UFS = 'AC AL AM AP BA CE DF ES GO MA MG MS MT PA PB PE PI PR RJ RN RO RR RS SC SE SP TO'.split(' ');
const TIPO_PORTAL = { geoportal: 'mapa on-line', downloads: 'arquivos para baixar', 'dados abertos': 'dados abertos', ZEE: 'zoneamento (ZEE)', atlas: 'atlas' };
function desenharPortais() {
  const box = $('portais'); if (regiao() !== 'brasil' || !portais.sites.length) { box.replaceChildren(); return; }
  const m = area && /,\s*([A-Z]{2})$/.exec(area.nome || ''), uf = box.dataset.uf || (m && UFS.includes(m[1]) ? m[1] : '');
  const sel = el('select', { id: 'ufPortal' }, el('option', { value: '', textContent: T('Escolha o estado') }), ...UFS.map(u => el('option', { value: u, textContent: u, selected: u === uf })));
  sel.setAttribute('aria-label', T('Estado')); sel.onchange = () => { box.dataset.uf = sel.value; desenharPortais(); };
  const lista = portais.sites.filter(x => x.uf === uf && /^https?:\/\//.test(x.url)).map(x => el('li', {}, el('a', { href: x.url, target: '_blank', rel: 'noopener noreferrer', textContent: x.nome }), el('small', { textContent: ' · ' + T(TIPO_PORTAL[x.tipo] || x.tipo) })));
  const d = portais.conferido ? portais.conferido.split('-').reverse().join('/') : '';
  const det = el('details', { open: box.dataset.aberto === '1' }, el('summary', { textContent: T('Onde achar mais dados do estado (sites oficiais)') }),
    el('p', { className: 'dica', textContent: T('Muitos órgãos estaduais não deixam a página baixar direto. Abra o site e baixe por lá.') }), sel,
    uf ? (lista.length ? el('ul', { className: 'portais' }, ...lista) : el('p', { className: 'dica', textContent: T('Nenhum site encontrado para este estado.') })) : '',
    d ? el('p', { className: 'dica', textContent: T`Endereços conferidos em ${d}. Se um não abrir, procure o órgão pelo nome.` }) : '');
  det.ontoggle = () => { box.dataset.aberto = det.open ? '1' : ''; }; box.replaceChildren(det);
}
/* Dados que precisam de login (NASA Earthdata e Google Earth Engine): passo a passo, mesmo arquivo do plugin
   (dados-login.json). A busca no catálogo da NASA (CMR) não pede login; o arquivo abre numa aba nova e o
   login é feito no site da NASA. Esta página não pede, não guarda e não manda senha nem token. */
let comLogin = { dados: [] };
const httpsOk = u => typeof u === 'string' && u.startsWith('https://');
function desenharLogin() {
  const box = $('login'), C = comLogin, N = C.nasa || {}, G = C.gee || {};
  if (!(C.dados || []).length) { box.replaceChildren(); return; }
  const passos = (tit, l) => [el('h3', { textContent: T(tit) }), el('ol', {}, ...(l || []).map(x => el('li', { textContent: T(x) })))];
  const link = (txt, u) => httpsOk(u) ? el('a', { href: u, target: '_blank', rel: 'noopener noreferrer', className: 'botaoLink', textContent: T(txt) }) : '';
  const dados = C.dados.filter(d => d && d.short_name), sel = el('select', { id: 'dadoLogin' }, ...dados.map((d, i) => el('option', { value: i, textContent: T(d.nome), selected: String(i) === box.dataset.dado })));
  sel.setAttribute('aria-label', T('Dado'));
  const d = dados[+sel.value || 0], info = el('p', { className: 'dica' }, T(d.serve), el('br'), el('b', { textContent: T('Arquivo:') + ' ' }), T(d.formato) + ' · ' + T('Centro de dados:') + ' ' + d.centro,
    httpsOk(d.doi) ? ' · ' : '', httpsOk(d.doi) ? el('a', { href: d.doi, target: '_blank', rel: 'noopener noreferrer', textContent: T('referência (DOI)') }) : '');
  const res = el('ul', { className: 'portais', id: 'resLogin' }), bt = el('button', { type: 'button', className: 'botaoLink', textContent: T('Procurar na minha área') });
  bt.disabled = !area || d.busca === false; if (d.busca === false) bt.title = T('Este produto não traz a área certa no catálogo: use o Earthdata Search.');
  bt.onclick = async () => {
    if (!area || !httpsOk(C.cmr)) return; res.replaceChildren(el('li', { textContent: T('Procurando...') }));
    try {
      const j = await GH.pedirJson(C.cmr, { short_name: d.short_name, version: d.versao, bounding_box: area.bbox.map(x => x.toFixed(5)).join(), page_size: 30, sort_key: '-start_date' }, new AbortController().signal, 60);
      const itens = ((j.feed || {}).entry || []).map(g => {
        const ls = (g.links || []).filter(l => String(l.rel || '').endsWith('/data#') && httpsOk(l.href)).map(l => l.href);
        let m = ls.filter(u => /\.(h5|nc|tif|tiff)$/i.test(u)); if (d.principal) m = [...m.filter(u => u.endsWith(d.principal)), ...m.filter(u => !u.endsWith(d.principal))];
        const u = (m.length ? m : ls)[0]; return u ? el('li', {}, el('small', { textContent: String(g.time_start || '').slice(0, 10) + ' · ' }), el('a', { href: u, target: '_blank', rel: 'noopener noreferrer', textContent: g.title || u })) : null;
      }).filter(Boolean);
      res.replaceChildren(...(itens.length ? itens : [el('li', { textContent: T('Nenhum arquivo deste dado na sua área.') })]));
    } catch (e) { res.replaceChildren(el('li', { className: 'erro', textContent: T`A busca na NASA falhou: ${e.message}` })); }
  };
  const eds = httpsOk(C.earthdata_search) && d.concept_id ? C.earthdata_search + '?p=' + encodeURIComponent(d.concept_id) + (area ? '&sb=' + area.bbox.map(x => x.toFixed(4)).join(',') : '') : '';
  sel.onchange = () => { box.dataset.dado = sel.value; desenharLogin(); };
  const dt = C.conferido ? C.conferido.split('-').reverse().join('/') : '';
  const det = el('details', { open: box.dataset.aberto === '1' }, el('summary', { textContent: T('Dados que precisam de login (NASA e Google)') }),
    el('p', { className: 'dica', textContent: T('Alguns dados muito bons pedem uma conta grátis. Aqui está o passo a passo. A página não pede nem guarda sua senha: o login é feito no site de cada um.') }),
    ...passos('Como baixar dados da NASA', N.passos_site || N.passos), el('p', { className: 'dica', textContent: T(N.uso || '') }),
    el('p', {}, link('Criar conta grátis na NASA', N.conta), ' ', link('Token para scripts (avançado)', N.token)),
    sel, info, el('p', {}, bt, ' ', eds ? link('Ver no Earthdata Search (mapa)', eds) : ''), area ? '' : el('p', { className: 'dica', textContent: T('Escolha a área no passo 1 para procurar arquivos.') }), res,
    ...passos('Google Earth Engine: conta e regras', G.passos_site || []), // o passo a passo dentro do QGIS fica no plugin
    el('p', {}, link('Registrar no Earth Engine', G.registrar), ' ', link('Regras do uso não comercial', G.nao_comercial), ' ', link('Uso comercial (pago)', G.comercial), ' ', link('Cotas mensais', G.cotas)),
    dt ? el('p', { className: 'dica', textContent: T`Endereços e regras conferidos em ${dt}.` }) : '');
  det.ontoggle = () => { box.dataset.aberto = det.open ? '1' : ''; }; box.replaceChildren(det);
}
const escolhidas = () => lista.fontes.filter(f => marcadas.has(f.id) && serve(f));
const texto = id => $(id).selectedOptions[0] ? $(id).selectedOptions[0].textContent : '';
function resumoOpcoes() { $('resumoOp').textContent = [texto('formato'), $('folha').value ? T`mapas em ${$('folha').value}` : T('sem mapas'), $('padrao').value ? texto('padrao') : GH.EN && !area ? T('regra de cada país') : GH.nomePadrao(GH.padraoDe('', area || { pais: 'BR' }))].join(', '); }
$('opcoes').addEventListener('change', resumoOpcoes);
$('periodo').onchange = mostrarPeriodo; $('ano').value = new Date().getFullYear(); $('ano').max = new Date().getFullYear(); $('mes').value = new Date().getMonth() + 1;
function avisarEscala() { // dado grosseiro para o tamanho da área (regra de Tobler, igual ao plugin)
  const gs = area ? escolhidas().filter(f => GH.avisoEscala(f, area.ha)) : [], p = $('notaEscala'); p.hidden = !gs.length; if (!gs.length) return;
  p.textContent = '⚠ ' + (gs.length === 1 ? T`${gs[0].nome} foi feito numa escala que não mostra detalhe numa área deste tamanho: serve como ideia geral. Para laudo ou projeto, confirme em campo ou com dado mais detalhado.` : T`${gs.length} dos dados escolhidos (como ${gs[0].nome}) foram feitos numa escala que não mostra detalhe numa área deste tamanho: servem como ideia geral. Para laudo ou projeto, confirme em campo ou com dado mais detalhado.`);
}
function atualizar() { resumoOpcoes(); desenharKits(); avisarEscala(); const n = escolhidas().length, b = $('baixar'); $('p2').classList.toggle('feito', n > 0); $('rotAlvo').hidden = !escolhidas().some(GH.dataLivre); if (!$('rotAlvo').hidden && !$('rotAlvo').dataset.visto) { $('rotAlvo').dataset.visto = 1; $('ajustes').open = true; } b.disabled = !area || !n; b.textContent = !area ? T('Escolha a área') : !n ? T('Escolha os dados') : n > 1 ? T`Baixar ${n} conjuntos` : T('Baixar 1 conjunto'); }

/* ---------- Passo 3: baixar ---------- */
const eImagem = f => ['stac', 'worldcover', 'hansen', 'wcs'].includes(f.tipo);
$('baixar').onclick = async () => {
  if (document.body.classList.contains('desenhando')) pararDesenho();
  let fila = escolhidas(); const op = { dias: +$('dias').value, nuvem: +$('nuvem').value, criterio: $('criterio').value, periodo: periodo(), alvo: $('alvo').value, formato: $('formato').value, folha: $('folha').value, crs: $('crs').value }, ini = Date.now(); controle = new AbortController(); const sinal = controle.signal; estilos = {}; $('numeros').hidden = true; $('foraAr').hidden = true;
  GH.limparCache(); GH.limparBlocos(); $('mapas').hidden = true; folhasProntas = {}; folhaAtual = ''; zip = new JSZip(); prontos = []; camadas.forEach(c => c.remove()); camadas = [];
  $('escolher').hidden = true; $('andamento').hidden = false; $('peEscolha').hidden = true; $('peAnda').hidden = false; $('salvar').hidden = true; $('voltar').textContent = T('Cancelar'); $('titAnd').textContent = T`Baixando ${area.nome}`; $('barra').style.width = '3%';
  const linhas = new Map(fila.map(f => { const p = el('p', { textContent: T('na fila') }), d = el('div', { className: 'item' }, el('span', { className: 'sinal' }), el('b', { textContent: f.nome }), el('span'), p); return [f.id, { d, p }]; })); $('itens').replaceChildren(...[...linhas.values()].map(l => l.d));
  // serviço fora do ar: avisa antes e deixa por último (igual ao plugin 0.6)
  $('titAnd').textContent = T('Conferindo se os serviços respondem…'); fora = await GH.sondar(fila).catch(() => new Set()); if (sinal.aborted) return; $('titAnd').textContent = T`Baixando ${area.nome}`;
  const nf = fila.filter(f => fora.has(f.id)); fila = [...fila.filter(f => !fora.has(f.id)), ...nf]; $('itens').replaceChildren(...fila.map(f => linhas.get(f.id).d));
  if (nf.length) { $('foraAr').hidden = false; $('foraAr').textContent = '⚠ ' + T`Parece fora do ar agora: ${nf.map(f => f.nome).join('; ')}. Fica(m) por último na fila; se não vier(em), tente mais tarde.`; }
  let feitos = 0; const um = async f => {
    const { d, p } = linhas.get(f.id), t0 = Date.now(); d.className = 'item anda'; d.querySelectorAll('p.av,button').forEach(x => x.remove()); p.className = ''; p.textContent = T('conectando');
    const passo = t => { if (!sinal.aborted) p.textContent = t; }; let r;
    try { r = eImagem(f) ? await umaImagem(f, op, sinal, passo) : await umVetor(f, op, sinal, passo); d.className = 'item ' + (r.vazio ? 'vazio' : 'ok'); }
    catch (e) { if (sinal.aborted) return; console.warn(f.id, e); r = { erro: e.message, avisos: [] }; d.className = 'item falha'; p.className = 'er'; }
    if (sinal.aborted) return;
    p.textContent = r.erro ? (fora.has(f.id) ? T('Serviço fora do ar no momento; tente mais tarde.') + ' ' : '') + T`Não veio: ${r.erro}.` : r.resumo; for (const a of r.avisos) d.append(el('p', { className: 'av', textContent: a[0].toUpperCase() + a.slice(1) + '.' }));
    if (r.camada) { const c = el('input', { type: 'checkbox', checked: true }); c.onchange = () => c.checked ? r.camada.addTo(mapa) : r.camada.remove(); d.children[2].replaceChildren(el('label', { className: 'olho' }, c, T('ver'))); r.camada.addTo(mapa); camadas.push(r.camada); camadaArea.bringToFront();
      if (!r.vazio) { const be = el('button', { type: 'button', className: 'btEst', textContent: T('🎨 Estilo'), title: T('Cor, paleta e, no modo avançado, espessura, transparência, rótulo, vértices, classes, ordem e tabela') }); let caixa = null; be.onclick = () => { if (caixa) { caixa.hidden = !caixa.hidden; return; } caixa = editorEstilo(f, r); d.append(caixa); }; d.children[2].append(be); } }
    if (r.erro) { const b = el('button', { className: 'link', type: 'button', textContent: T('Tentar de novo') }); b.onclick = async () => { prontos.splice(prontos.findIndex(x => x.f === f), 1); feitos--; await um(f); fechar(); }; d.children[2].replaceChildren(b); }
    prontos.push({ f, ...r, seg: Math.round((Date.now() - t0) / 1000) }); feitos++; $('barra').style.width = 100 * feitos / fila.length + '%';
  };
  const correr = async (l, n) => { const q = [...l]; await Promise.all(Array.from({ length: n }, async () => { while (q.length && !sinal.aborted) await um(q.shift()); })); };
  await Promise.all([correr(fila.filter(f => !eImagem(f)), 3), correr(fila.filter(eImagem), 1)]); // uma imagem por vez: pesa na memória
  const fechar = () => { if (sinal.aborted) return; mostrarNumeros(); const ok = prontos.filter(x => !x.erro && !x.vazio).length; $('titAnd').textContent = ok ? T`Pronto em ${tempo(Date.now() - ini)}` : T('Nada para salvar'); $('salvar').hidden = !ok; $('voltar').textContent = T('Escolher outros dados'); };
  if (sinal.aborted) return;
  mostrarNumeros(); if (op.folha && prontos.some(x => !x.erro && !x.vazio)) await montarMapas(op.folha, sinal);
  const auto = !sinal.aborted; fechar(); const temMapa = urlsMapa.length > 0; $('salvar').classList.toggle('so-av', temMapa);
  if (auto && !$('salvar').hidden && (!temMapa || document.body.classList.contains('av'))) salvar(); // no modo simples quem tem mapa salva PDF ou imagem de cada um
};

/* Mapas prontos para imprimir: um PDF por tema, refeitos quando a pessoa troca a folha ou o nome. */
let urlsMapa = [], ctlMapa = null, folhasProntas = {}, folhaAtual = '';
const folhasDaRegiao = () => GH.EN && area && ['US', 'CA'].includes(area.pais) ? ['Letter', 'Tabloid', 'Arch D'] : ['A4', 'A3', 'A1'];
function desenharFolhas() { // folhas americanas só na página em inglês e em área dos EUA ou do Canadá
  const fs = folhasDaRegiao(), s = $('folha'), i = Math.max(0, s.selectedIndex); if (s.options.length && s.options[0].value === fs[0]) return;
  s.replaceChildren(...fs.map(f => el('option', { value: f, textContent: T`Sim, em ${f}` })), el('option', { value: '', textContent: T('Não fazer') })); s.selectedIndex = i;
  $('folhas').replaceChildren(...fs.map(f => { const b = el('button', { type: 'button', value: f, textContent: f }); b.setAttribute('aria-pressed', false); return b; }));
}
/* Padrão cartográfico: a mesma escolha antes de baixar e nos mapas prontos. */
function rotuloAuto() { const n = GH.nomePadrao(GH.padraoDe('', area || { pais: GH.EN ? '' : 'BR' })); for (const s of ['padrao', 'padrao2']) $(s).options[0].textContent = !area && GH.EN ? T('Automático, conforme o país') : T`Automático (${n})`; }
function desenharPadroes() { for (const s of ['padrao', 'padrao2']) { $(s).replaceChildren(el('option', { value: '' }), ...GH.PADROES.map(p => el('option', { value: p.id, textContent: GH.nomePadrao(p) }))); $(s).onchange = () => { $('padrao').value = $('padrao2').value = $(s).value; if (folhaAtual && controle && prontos.length) montarMapas(folhaAtual, controle.signal); }; } rotuloAuto(); }
async function montarMapas(folha, geral) {
  if (ctlMapa) ctlMapa.abort(); const meu = ctlMapa = new AbortController(), sinal = AbortSignal.any([geral, meu.signal]); // pedido novo substitui o que está sendo desenhado
  const padrao = GH.padraoDe($('padrao').value, area), l = GH.listarMapas(prontos, padrao), cx = $('cartoes'), st = $('stMapas'); if (!l.length) return;
  $('mapas').hidden = false; $('avisoImp').hidden = true; folhaAtual = folha; document.querySelectorAll('#folhas button').forEach(b => { b.setAttribute('aria-pressed', b.value === folha); }); $('salvar').disabled = true;
  urlsMapa.forEach(URL.revokeObjectURL); urlsMapa = []; cx.replaceChildren(); zip.remove(T('mapas')); let n = 0;
  try {
    st.textContent = T`Preparando a folha ${folha}…`; const lay = { ...layoutAtual(), n: l.length }, chave = [folha, lay.estilo, lay.orient, lay.estilo === 'paineis' ? l.length : ''].join('|'); // o quadro muda com a folha, o estilo, a posição e (painéis) o número de mapas
    const alvo = lay.estilo === 'paineis' ? { i: 0, n: l.length, pdf: null } : null; // vários mapas numa folha: um PDF só
    const Q = folhasProntas[chave] || await GH.prepararFolha(area, folha, sinal, lay); GH.limparCache(); if (sinal.aborted) return; if (!Q.ctx.faltou.length) folhasProntas[chave] = Q;
    if (lay.fundo.tipo === 'satelite' || lay.fundo.tipo === 'ruas' || lay.fundo.det.ruas || lay.fundo.det.estradas) st.textContent = T('Buscando o fundo do mapa…'); await GH.prepararFundo(Q, area, lay.fundo, sinal); if (sinal.aborted) return;
    for (const m of l) {
      st.textContent = T`Desenhando mapa ${n + 1} de ${l.length}: ${T(m.est.titulo)}`; await new Promise(r => setTimeout(r));
      try {
        const r = await GH.fazerMapa(Q, area, m, zip, { autor: $('autor').value, padrao, layout: lay, fundo: lay.fundo, estilos, meus, alvo }, sinal); if (sinal.aborted) return; if (!r.pdf) continue; const nome = T('Mapa') + `_${String(++n).padStart(2, 0)}_${sem(r.titulo).replace(/[^a-z0-9]+/g, '_').replace(/_$/, '')}_${folha.replace(' ', '')}.pdf`, u = URL.createObjectURL(new Blob([r.pdf], { type: 'application/pdf' })); urlsMapa.push(u); zip.file(T('mapas') + '/' + nome, r.pdf);
        // cartão: clicar abre o PDF para imprimir; embaixo, salvar como PDF ou como imagem (PNG)
        const png = el('button', { type: 'button', className: 'bt', textContent: T('Imagem (PNG)'), title: T('Salvar como imagem, para pôr em trabalho, slide ou mensagem') }), dados = r.pdf;
        png.onclick = async () => { png.disabled = true; png.textContent = T('Gerando…'); try { baixar(await pdfParaPng(dados), nome.replace(/\.pdf$/, '.png')); png.textContent = T('Imagem (PNG)'); } catch (e) { console.warn('png', e); png.textContent = T('Não deu, tente de novo'); } finally { png.disabled = false; } };
        cx.append(el('div', { className: 'cartao' }, el('a', { className: 'cartao', href: u, target: '_blank', rel: 'noopener', title: T`Abrir para imprimir em ${folha}` }, el('img', { src: r.miniatura, alt: '' }), el('b', { textContent: r.titulo }), el('span', { textContent: `1:${num(r.escala)}, ${tam(r.pdf.length)}` })),
          el('div', { className: 'salvarMapa' }, el('a', { className: 'bt', href: u, download: nome, textContent: T('Salvar PDF') }), png)));
      } catch (e) { if (sinal.aborted) return; console.warn('mapa', m.est.titulo, e); cx.append(el('p', { className: 'dica er', textContent: T`O mapa "${T(m.est.titulo)}" não saiu. Os dados dele estão no .zip.` })); }
    }
    st.textContent = (n === 1 ? T('1 mapa pronto.') : T`${n} mapas prontos.`) + (Q.ctx.faltou.length ? ' ' + T`Sem ${Q.ctx.faltou.join(', ')} no fundo: o servidor não respondeu.` : '');
    const av = $('avisoImp'); av.hidden = !n; av.textContent = '🖨 ' + T`Clique no mapa para abrir e imprimir em ${folha}. Na impressora, escolha "tamanho real" (100%).`;
  } catch (e) { if (!sinal.aborted) { console.warn(e); st.textContent = T('Os mapas não saíram desta vez. Troque a folha para tentar de novo.'); } }
  finally { if (ctlMapa === meu) { ctlMapa = null; $('salvar').disabled = false; $('salvar').textContent = T('Salvar tudo (.zip)'); } }
}
$('folhas').onclick = e => { const b = e.target.closest('button'); if (b && controle) montarMapas(b.value, controle.signal); };
$('autor').onchange = () => { const b = document.querySelector('#folhas [aria-pressed=true]'); if (b && controle) montarMapas(b.value, controle.signal); };
const tempo = ms => { const s = Math.round(ms / 1000); return s < 90 ? T`${s} segundos` : T`${Math.round(s / 60)} minutos`; };
const tam = b => b < 1e6 ? num(Math.max(1, b / 1e3)) + ' KB' : num(b / 1e6, 1) + ' MB';
const PALETA = ['#2F7FD6', '#E3762B', '#8A5BD1', '#1FA187', '#C2387A', '#B58900', '#4B6BFB', '#D1495B'];

async function umVetor(f, op, sinal, passo) {
  const { camadas: cs, avisos } = await GH.baixarVetor(f, area, sinal, passo); if (!cs.length) return { vazio: true, resumo: T('Não existe registro nesta área'), avisos };
  let bytes = 0, n = 0; const grupo = L.layerGroup(), cor = PALETA[lista.fontes.indexOf(f) % PALETA.length];
  for (const c of cs) {
    n += c.feats.length; let arqs;
    if (op.formato === 'shp') arqs = GH.shapefile(c.nome, c.feats, sistemaShape(op.crs)); else if (op.formato === 'kml') arqs = { [c.nome + '.kml']: GH.kml(c.nome, c.feats) }; else arqs = { [c.nome + '.geojson']: JSON.stringify({ type: 'FeatureCollection', name: c.nome, features: c.feats }) };
    for (const [k, v] of Object.entries(arqs)) { zip.file(T('vetores') + '/' + k, v, { compression: 'DEFLATE' }); bytes += v.length; }
    L.geoJSON({ type: 'FeatureCollection', features: c.feats.length > 8000 ? c.feats.slice(0, 8000) : c.feats }, { style: x => /Point$/.test(x.geometry.type) ? {} : { color: cor, weight: 2, fillOpacity: .13 }, pointToLayer: (x, ll) => L.circleMarker(ll, { radius: 5, color: '#fff', weight: 1.5, fillColor: cor, fillOpacity: 1 }), onEachFeature: (x, l) => l.bindPopup(() => ficha(x.properties)) }).addTo(grupo);
  }
  const ae = GH.avisoEscala(f, area.ha); if (ae) avisos.push(ae); let numeros = []; try { numeros = GH.numerosVetor(f, cs, area); } catch (e) { console.warn('números', f.id, e); }
  return { resumo: (n > 1 ? T`${num(n)} feições` : T('1 feição')) + (cs.length > 1 ? T` em ${cs.length} camadas` : '') + ', ' + tam(bytes), avisos, camada: grupo, cor, arquivos: cs.map(c => c.nome + ' (' + num(c.feats.length) + ')'), vetores: cs, numeros };
}
const ficha = p => el('dl', {}, ...Object.entries(p).filter(([, v]) => v != null && v !== '').slice(0, 25).flatMap(([k, v]) => [el('dt', { textContent: k }), el('dd', { textContent: typeof v === 'object' ? JSON.stringify(v) : v })]));

async function umaImagem(f, op, sinal, passo) {
  const r = await GH.baixarImagem(f, area, op, sinal, passo).finally(GH.limparCache); let bytes = 0; const g = r.rasters[0].grade;
  passo(T('gravando GeoTIFF'));
  for (const x of r.rasters) { const t = await GH.geotiff(x.bandas, x.grade, x.nodata, x.cores); zip.file(T('imagens') + '/' + x.nome + '.tif', t); bytes += t.length; }
  const vis = r.rasters.find(x => x.bandas.length === 3) || r.rasters[0], url = GH.previa(vis, area), [x0, y0, x1, y1] = area.bbox, grupo = L.layerGroup([L.imageOverlay(url, [[y0, x0], [y1, x1]], { className: vis.cores ? 'nitida' : '' })]);
  let numeros = []; try { const pd = GH.padraoDe($('padrao').value, area); numeros = r.rasters.map(x => { const q = GH.numerosImagem(x, GH.estiloImagem(f.id, x.saida || '', x.rotulo, x.bandas.length, pd), area); if (q && r.rasters.length > 1) q.rotulo = x.rotulo || x.nome; return q; }).filter(Boolean); } catch (e) { console.warn('números', f.id, e); }
  const m = g.epsg === 4326 || g.epsg === 4674 ? g.ry * 111320 : g.rx, res = m > 8 ? Math.round(m / 5) * 5 : Math.round(m), d = r.data ? GH.dataMapa(f.id, r.data) + ', ' : '';
  return { resumo: d + T`pixel de ${m < 1 ? num(m, 1) : res} m` + (r.nuvem != null ? ', ' + T`${num(r.nuvem, 1)}% de nuvem na área` : '') + ', ' + (r.rasters.length > 1 ? T`${r.rasters.length} arquivos` + ', ' : '') + tam(bytes), avisos: r.avisos, camada: grupo, cenas: r.cenas, data: r.data, epsg: g.epsg, numeros, imagens: r.rasters.map(x => ({ caminho: T('imagens') + '/' + x.nome + '.tif', saida: x.saida || '', rotulo: x.rotulo, nBandas: x.bandas.length, nodata: x.nodata, grade: { ...x.grade, dentro: null } })), arquivos: r.rasters.map(x => x.nome + '.tif' + (x.rotulo ? ': ' + x.rotulo : '')) };
}

/* Referências ABNT e registro do que foi baixado, iguais aos do plugin */
const MES = ['jan.', 'fev.', 'mar.', 'abr.', 'maio', 'jun.', 'jul.', 'ago.', 'set.', 'out.', 'nov.', 'dez.'];
function abnt(f) { const h = new Date(), a = lista.autores[f.orgao] || f.orgao.toUpperCase(); if (GH.EN) return `${f.orgao}. ${f.titulo || f.nome}. ${f.ano ? f.ano + '.' : 'n.d.'} Available at: ${f.urlOficial}. Accessed ${GH.data(h)}.`; return `${a}. ${f.titulo || f.nome}.${f.escala ? ' Escala ' + f.escala + '.' : ''} [S. l.]: ${f.orgao}, ${f.ano || '[s. d.]'}. Disponível em: ${f.urlOficial}. Acesso em: ${h.getDate()} ${MES[h.getMonth()]} ${h.getFullYear()}.`; }
function relatorio() {
  const N = GH.montarNumeros(prontos, area, pacote); if (N.blocos.length) { const a = GH.arquivosNumeros(N, area, pacote); zip.file(T('NUMEROS_DA_AREA.html'), a.html); zip.file(T('NUMEROS_DA_AREA.csv'), a.csv); }
  zip.remove(T('minhas_camadas')); for (const c of meus) { const n = 'minha_' + (sem(c.nome).replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '').slice(0, 40) || 'camada'), fm = $('formato').value, arqs = fm === 'shp' ? GH.shapefile(n, c.feats, sistemaShape($('crs').value)) : fm === 'kml' ? { [n + '.kml']: GH.kml(c.nome, c.feats) } : { [n + '.geojson']: JSON.stringify({ type: 'FeatureCollection', name: c.nome, features: c.feats }) }; for (const [k, v] of Object.entries(arqs)) zip.file(T('minhas_camadas') + '/' + k, v); }
  const e = GH.escapar, refs = [...new Set(prontos.filter(x => !x.erro).map(x => abnt(x.f)))].sort();
  const lics = [...new Set(prontos.filter(x => !x.erro && x.f.licenca).map(x => `${x.f.orgao}: ${x.f.licenca}`))];
  zip.file(T('REFERENCIAS_ABNT.txt'), '\uFEFF' + T('Referências das fontes (montadas automaticamente: confira antes de usar)') + '\r\n\r\n' + refs.join('\r\n\r\n') + (lics.length ? '\r\n\r\n' + T('Licenças que pedem crédito:') + '\r\n' + lics.join('\r\n') : '') + '\r\n\r\n' + T('Dados reunidos em') + ' https://geohorus.com\r\n');
  zip.file(T('FONTES_E_CITACOES.html'), `<!doctype html><html lang="${GH.EN ? 'en' : 'pt-BR'}"><meta charset="utf-8"><title>${T('Fontes')}: ${e(area.nome)}</title><style>body{font:15px/1.5 Arial,sans-serif;margin:2em auto;max-width:980px;padding:0 1em;color:#0B3439}table{border-collapse:collapse;width:100%}td,th{border:1px solid #cfdcdb;padding:.5em .6em;vertical-align:top;text-align:left}th{background:#E3EEEC}small{color:#4F6968}</style><h1>${e(area.nome)}</h1><p>${GH.areaTxt(area.ha)}. ${T`Baixado em ${GH.data(new Date())}.`} ${T('Vetores em WGS 84 (EPSG:4326); imagens no sistema indicado em cada linha. Dados recortados no limite da área, menos bacias, unidades de conservação e processos minerários, que vêm inteiros.')}${(() => { const x = $('formato').value === 'shp' && sistemaShape($('crs').value); return x ? ' ' + e(T`Os shapefiles foram gravados em ${$('crs').selectedOptions[0].textContent}${x.epsg ? ' (EPSG ' + x.epsg + ')' : ' (EPSG 4674)'}.`) : ''; })()}</p><table><tr><th>${T('Fonte')}</th><th>${T('Arquivos')}</th><th>${T('Situação')}</th></tr>${prontos.map(x => `<tr><td>${e(x.f.nome)}<br><small>${e(x.f.orgao)}</small></td><td>${(x.arquivos || []).map(e).join('<br>') || '-'}${x.epsg ? '<br><small>EPSG:' + x.epsg + '</small>' : ''}${x.cenas ? '<br><small>' + T('Cena') + ': ' + e(x.cenas) + '</small>' : ''}</td><td>${x.erro ? T`Não veio: ${e(x.erro)}.` : e(x.resumo)}${x.avisos.map(a => '<br><small>' + T('Atenção') + ': ' + e(a) + '</small>').join('')}</td></tr>`).join('')}</table><h2>${T('Referências (ABNT NBR 6023)')}</h2><p>${T('Montadas automaticamente. Confira título, ano e escala na página do órgão antes de usar em trabalho ou laudo.')}</p>${refs.map(r => '<p>' + e(r) + '</p>').join('')}<p><a href="https://geohorus.com/">geohorus.com</a></p></html>`);
}
async function salvar() {
  const b = $('salvar'); b.disabled = true; b.textContent = T('Montando o .zip…'); relatorio(); const limite = GH.shapefile('area', [{ type: 'Feature', properties: { nome: area.nome, hectares: Math.round(area.ha * 100) / 100 }, geometry: { type: 'MultiPolygon', coordinates: area.multi } }], sistemaShape($('crs').value));
  for (const [k, v] of Object.entries(limite)) zip.file(T('area') + '/' + k, v);
  const blob = await zip.generateAsync({ type: 'blob' }), a = el('a', { href: URL.createObjectURL(blob), download: sem(area.nome).replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '').slice(0, 60) + '_geohorus.zip' }); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 6e4);
  b.disabled = false; b.textContent = T`Salvar de novo (.zip, ${tam(blob.size)})`;
}
$('salvar').onclick = salvar;
$('voltar').onclick = () => { controle.abort(); controle = null; $('escolher').hidden = false; $('andamento').hidden = true; $('peEscolha').hidden = false; $('peAnda').hidden = true; camadas.forEach(c => c.remove()); camadas = []; atualizar(); };

if (GH.EN) $('unidade').onchange = () => { unMexida = true; GH.unidade = $('unidade').value; if (area) $('tamArea').textContent = GH.areaTxt(area.ha) + (area.pais ? ', ' + GH.nomePais(area.pais) : ''); if (folhaAtual && controle && prontos.length) montarMapas(folhaAtual, controle.signal); };

/* ---------- Sistema de coordenadas dos shapefiles (modo avançado) ---------- */
function sistemaShape(v) {
  if (!area || !v || v === '4326') return null; if (v === '4674') return { prj: GH.prjDe(4674) };
  const e = GH.epsgUtm(area), d = GH.defCrs(e), prj = GH.prjDe(e); if (!d || !prj) return null; const pj = proj4(GH.defCrs(4326), d); return { prj, fn: c => pj.forward([c[0], c[1]]), epsg: e };
}

/* ---------- Números da área (numeros.js) ---------- */
function mostrarNumeros() { if (!area) return; const N = GH.montarNumeros(prontos, area, pacote); $('numeros').hidden = !N.blocos.length; if (N.blocos.length) GH.desenharNumeros($('listaNum'), N, el); }

/* ---------- Estilo de cada camada: simples (cor ou paleta) e, no modo avançado, o resto ---------- */
let tRefazer = 0;
const refazer = () => { clearTimeout(tRefazer); tRefazer = setTimeout(() => { if (folhaAtual && controle && prontos.length) montarMapas(folhaAtual, controle.signal); }, 700); };
function aplicarLeaflet(f, r) { // a prévia na tela acompanha o editor
  const s = estilos[f.id] || {}, op = 1 - (s.transp || 0), cor = s.cor || r.cor;
  if (r.vetores) r.camada.eachLayer(g => { if (g.setStyle) g.setStyle(x => /Point$/.test(x.geometry.type) ? { fillColor: cor, fillOpacity: op, opacity: op } : { color: cor, weight: s.espessura ? Math.max(1, s.espessura * 4) : 2, opacity: op, fillOpacity: .13 * op }); });
  else r.camada.eachLayer(g => g.setOpacity && g.setOpacity(op));
}
function selPaleta(s, muda) { const x = el('select', {}, ...Object.entries(GH.PALETAS).map(([k, p]) => el('option', { value: k, textContent: T(p.nome) }))); x.value = s.paleta || 'oficial'; x.onchange = () => { s.paleta = x.value === 'oficial' ? undefined : x.value; muda(); }; return x; }
function tabela(feats) { // até 100 linhas e 12 colunas; texto sempre por textContent
  const cols = [...new Set(feats.slice(0, 100).flatMap(x => Object.keys(x.properties || {})))].slice(0, 12), linhas = feats.slice(0, 100);
  return el('div', { className: 'tabela' }, el('table', {}, el('tr', {}, ...cols.map(c => el('th', { textContent: c }))), ...linhas.map(x => el('tr', {}, ...cols.map(c => { const v = (x.properties || {})[c]; return el('td', { textContent: v == null ? '' : typeof v === 'object' ? JSON.stringify(v) : String(v), title: v == null ? '' : String(v) }); })))),
    ...(feats.length > 100 ? [el('p', { className: 'dica', textContent: T`Mostrando 100 de ${num(feats.length)} feições. A tabela inteira está no arquivo do .zip.` })] : []));
}
function editorEstilo(f, r) {
  const s = estilos[f.id] = estilos[f.id] || {}, caixa = el('div', { className: 'estilo' }), muda = () => { aplicarLeaflet(f, r); refazer(); };
  const campo = (rot, inp, av, cls) => el('label', { className: [av ? 'so-av' : '', cls || ''].join(' ').trim() }, T(rot), inp);
  const transp = el('input', { type: 'range', min: 0, max: 90, step: 5, value: Math.round((s.transp || 0) * 100) }); transp.oninput = () => { s.transp = +transp.value / 100; muda(); };
  if (r.vetores) {
    const feats = r.vetores.flatMap(c => c.feats), tema = GH.temaVetor(f.id) && feats.some(x => /Polygon/.test(x.geometry.type));
    if (tema) caixa.append(campo('Cores das classes', selPaleta(s, muda)));
    else { const c = el('input', { type: 'color', value: s.cor || (GH.tracoVetor(f.id, GH.padraoDe($('padrao').value, area)) || {}).cor || r.cor }); c.oninput = () => { s.cor = c.value; muda(); }; caixa.append(campo('Cor', c)); }
    const esp = el('input', { type: 'number', min: .05, max: 3, step: .05, value: s.espessura ?? '', placeholder: T('automática') }); esp.onchange = () => { s.espessura = esp.value ? Math.min(3, Math.max(.05, +esp.value)) : undefined; muda(); };
    const campos = [...new Set(feats.slice(0, 200).flatMap(x => Object.keys(x.properties || {})))], rot = el('select', {}, el('option', { value: '', textContent: T('Sem rótulo') }), ...campos.map(c => el('option', { value: c, textContent: c }))); rot.value = s.rotulo || ''; rot.onchange = () => { s.rotulo = rot.value || undefined; refazer(); };
    const vert = el('input', { type: 'checkbox', checked: !!s.vertices }); vert.onchange = () => { s.vertices = vert.checked; refazer(); };
    caixa.append(campo('Espessura da linha (mm)', esp, true), campo('Transparência', transp, true), campo('Rótulo no mapa (campo)', rot, true), el('label', { className: 'so-av lado' }, vert, T('Mostrar os vértices')));
    if (!tema) { const ord = el('select', {}, ...[['', 'Automática'], ['0', 'Embaixo das outras'], ['15', 'No meio'], ['40', 'Por cima de todas']].map(([v, n]) => el('option', { value: v, textContent: T(n) }))); ord.value = s.ordem == null ? '' : String(s.ordem); ord.onchange = () => { s.ordem = ord.value === '' ? undefined : +ord.value; refazer(); }; caixa.append(campo('Ordem no mapa da área', ord, true)); }
    const bt = el('button', { type: 'button', className: 'link so-av cheia', textContent: T('Ver a tabela de atributos') }); let tb = null; bt.onclick = () => { if (tb) { tb.hidden = !tb.hidden; return; } tb = tabela(feats); caixa.append(tb); }; caixa.append(bt);
  } else if (r.imagens && r.imagens.length) {
    const im = r.imagens[0], est = GH.estiloImagem(f.id, im.saida, im.rotulo, im.nBandas, GH.padraoDe($('padrao').value, area));
    if (est.tipo === 'foto') caixa.append(el('p', { className: 'dica cheia', textContent: T('Foto em cores reais: no modo avançado dá para deixar transparente.') }));
    else caixa.append(campo('Paleta de cores', selPaleta(s, muda)));
    if (est.tipo === 'auto' || est.tipo === 'relevo') { const n = el('input', { type: 'number', min: 3, max: 12, step: 1, value: s.classes || '', placeholder: T('automático') }); n.onchange = () => { s.classes = n.value ? Math.min(12, Math.max(3, Math.round(+n.value))) : undefined; refazer(); }; caixa.append(campo('Número de classes', n, true)); }
    caixa.append(campo('Transparência', transp, true));
  }
  caixa.append(el('p', { className: 'dica cheia', textContent: T('Muda a prévia na tela e os mapas para imprimir. Os arquivos do .zip ficam como vieram do órgão.') }));
  return caixa;
}

/* ---------- Estilo do layout e o que entra no mapa ---------- */
function layoutAtual() {
  const inclui = {}, det = {}; for (const c of $('incluir').querySelectorAll('input')) inclui[c.value] = c.checked; for (const c of $('detalhes').querySelectorAll('input')) det[c.value] = c.checked;
  return { estilo: $('estiloLayout').value, inclui, orient: $('orient').value, fundo: { tipo: $('fundo').value, det } };
}
/* PNG: o PDF já pronto é desenhado de novo pelo pdf.js (Mozilla, Apache-2.0, carregado só quando a pessoa pede),
   a uns 200 ppp, sem passar de 16 milhões de pixels (limite do Safari no iPhone); folha A1 sai com menos ppp. */
let pdfjs = null;
async function pdfParaPng(bytes) {
  // pdf.js direto em lib/: o Worker do site só serve lib/<arquivo>, sem subpasta (lib/pdfjs/ dava 404 no ar)
  if (!pdfjs) { pdfjs = await import('./lib/pdf.min.js'); pdfjs.GlobalWorkerOptions.workerSrc = 'lib/pdf.worker.min.js'; }
  const doc = await pdfjs.getDocument({ data: new Uint8Array(bytes), isEvalSupported: false }).promise;
  try {
    const pg = await doc.getPage(1), v1 = pg.getViewport({ scale: 1 }), esc = Math.min(200 / 72, Math.sqrt(1.6e7 / (v1.width * v1.height))), vp = pg.getViewport({ scale: esc });
    const cv = document.createElement('canvas'); cv.width = Math.floor(vp.width); cv.height = Math.floor(vp.height); const c = cv.getContext('2d'); c.fillStyle = '#fff'; c.fillRect(0, 0, cv.width, cv.height);
    await pg.render({ canvasContext: c, viewport: vp }).promise; const b = await new Promise(r => cv.toBlob(r, 'image/png')); cv.width = cv.height = 0; if (!b) throw new Error('png'); return b;
  } finally { doc.destroy(); }
}
function baixar(blob, nome) { const u = URL.createObjectURL(blob), a = el('a', { href: u, download: nome }); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 6e4); }
function desenharLayout() {
  const s = $('estiloLayout'); s.replaceChildren(...Object.entries(GH.ESTILOS_LAYOUT).map(([k, e]) => el('option', { value: k, textContent: T(e.nome) })));
  $('incluir').append(...GH.ITENS_LAYOUT.map(([k, n]) => el('label', {}, el('input', { type: 'checkbox', value: k }), T(n))));
  const padrao = () => { const e = GH.ESTILOS_LAYOUT[s.value]; $('descLayout').textContent = T(e.desc); for (const c of $('incluir').querySelectorAll('input')) c.checked = !!e.inclui[c.value]; };
  $('orient').replaceChildren(...GH.ORIENTACOES.map(([k, n]) => el('option', { value: k, textContent: T(n) })));
  $('fundo').replaceChildren(...GH.FUNDOS.map(([k, n]) => el('option', { value: k, textContent: T(n) })));
  $('detalhes').append(...GH.DETALHES.map(([k, n]) => el('label', {}, el('input', { type: 'checkbox', value: k, checked: !!GH.FUNDO_PADRAO.det[k] }), T(n))));
  s.onchange = () => { padrao(); refazer(); }; for (const i of ['incluir', 'orient', 'fundo', 'detalhes']) $(i).onchange = refazer; padrao();
}

/* ---------- Adicionar ao mapa: camadas da pessoa (desenhadas ou abertas), em todos os mapas, com nome e cor ---------- */
function adicionarMeu(nome, feats) {
  feats = feats.filter(x => /^(Multi)?(Point|LineString|Polygon)$/.test(x.geometry.type)).slice(0, 20000); if (!feats.length) { $('msgMeus').textContent = T('Nada para adicionar: o arquivo não tem ponto, linha nem polígono.'); return; }
  const cor = $('meuCor').value, c = { nome: (nome || '').trim().slice(0, 60) || T`Minha camada ${meus.length + 1}`, cor, feats };
  c.camada = L.geoJSON({ type: 'FeatureCollection', features: feats }, { style: { color: cor, weight: 3, fillOpacity: .2 }, pointToLayer: (x, ll) => L.circleMarker(ll, { radius: 7, color: '#fff', weight: 2, fillColor: cor, fillOpacity: 1 }), onEachFeature: (x, l) => l.bindPopup(() => ficha({ [T('camada')]: c.nome, ...x.properties })) }).addTo(mapa);
  meus.push(c); $('meuNome').value = ''; desenharMeus(); refazer(); $('msgMeus').textContent = T`“${c.nome}” entra em todos os mapas.` + (folhaAtual ? ' ' + T('Os mapas estão sendo refeitos.') : '');
}
function desenharMeus() { $('listaMeus').replaceChildren(...meus.map(c => { const x = el('button', { type: 'button', className: 'link', textContent: T('Tirar') }); x.onclick = () => { c.camada.remove(); meus.splice(meus.indexOf(c), 1); desenharMeus(); refazer(); }; const i = el('i'); i.style.background = c.cor; return el('li', {}, i, el('span', { textContent: `${c.nome} (${num(c.feats.length)})` }), x); })); }
for (const b of document.querySelectorAll('#meus [data-modo]')) b.onclick = () => comecarDesenho(b.dataset.modo);
$('meuArq').onchange = async e => { const f = e.target.files[0]; e.target.value = ''; if (!f) return; $('msgMeus').textContent = T`Lendo ${f.name}…`; try { adicionarMeu($('meuNome').value || f.name.replace(/\.[^.]+$/, ''), await lerFeicoes(f)); } catch (x) { $('msgMeus').textContent = T`Não deu para usar o arquivo: ${x.message}.`; } };
$('rotMeuArq').onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); $('meuArq').click(); } };

/* ---------- Modo avançado (guardado só como preferência deste navegador) ---------- */
const avancado = on => { document.body.classList.toggle('av', on); $('btAvancado').setAttribute('aria-pressed', on); try { localStorage.setItem('gh-avancado', on ? '1' : ''); } catch { /* sem armazenamento: só nesta visita */ } };
$('btAvancado').onclick = () => avancado(!document.body.classList.contains('av'));
try { if (localStorage.getItem('gh-avancado')) avancado(true); } catch { /* idem */ }

/* ---------- Início: a lista do plugin, publicada no site; se faltar, a cópia local ---------- */
(async () => {
  const pega = async u => { const r = await fetch(u + (VERSAO && !u.startsWith('/') ? '?' + VERSAO : '')); if (!r.ok) throw new Error(u); return r.json(); }, D = window.GH_DADOS;
  try { lista = GH.prepararLista(D ? D.fontes : await pega(GH.LISTA_URL).catch(() => pega('fontes.json')), D ? D.mundo : await pega('fontes-mundo.json')); GH.usarPadroes(D ? D.padroes : await pega('padroes-cartograficos.json'), D ? D.sgb : await pega('padroes-geologia-sgb.json')); municipios = GH.EN ? [] : D ? D.municipios : await pega('municipios.json'); portais = D ? D.portais || portais : await pega('portais-estaduais.json').catch(() => portais); comLogin = D ? D.login || comLogin : await pega('dados-login.json').catch(() => comLogin); }
  catch (e) { console.error(e); msg(T('A lista de dados não abriu. Recarregue a página.'), true); return; }
  desenharFolhas(); desenharPadroes(); desenharLayout(); desenharLista(); atualizar(); GH.pronto = true;
})();
}
