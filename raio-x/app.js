// Plataforma Raio-X GEO HORUS - V1 (computador e celular)
(function () {
  'use strict';
  const $ = (s) => document.querySelector(s);
  const COR_TXT = { verde: 'OK', amarelo: 'ATENÇÃO', vermelho: 'CRÍTICO', cinza: 'SEM DADOS' };
  const COR_HEX = { verde: '#1e8e3e', amarelo: '#e8a200', vermelho: '#d93025', cinza: '#8a8f98' };
  // nome e cor das camadas, iguais aos do relatório (resultados novos já trazem isso no GeoJSON)
  const TIPO = {
    CAR: ['CAR (SICAR)', '#f28c28'], SIGEF: ['Parcela SIGEF', '#1f9d55'], SNCI: ['Imóvel certificado SNCI', '#0f766e'],
    EMB_IBAMA: ['Embargo IBAMA', '#d62728'], EMB_ICMBIO: ['Embargo ICMBio', '#b91c1c'], TI: ['Terra Indígena', '#8c564b'],
    UC_FED: ['UC federal', '#6a3d9a'], UC_EST: ['UC estadual', '#9467bd'], ASSENT: ['Assentamento INCRA', '#c2185b'],
    QUILOMBO: ['Território quilombola', '#827717'], PRODES: ['Desmatamento PRODES', '#ff6f00'],
    OUTORGA: ['Outorga de água', '#0277bd'],
  };
  const CLASSES = { coincidente: 'Coincide com o imóvel', contem_imovel: 'Abrange todo o imóvel',
    dentro_imovel: 'Está dentro do imóvel', parcial: 'Sobreposição parcial' };
  const RESTRICOES = ['EMB_IBAMA', 'EMB_ICMBIO', 'TI', 'UC_FED', 'UC_EST', 'ASSENT', 'QUILOMBO', 'PRODES'];
  const toque = window.matchMedia('(pointer: coarse)').matches;
  const celular = () => window.matchMedia('(max-width: 820px)').matches;
  let TEMAS = [];
  // ---------------------------------------------------------------- "?" que explica o termo (v1.12)
  // O texto vem do servidor (/api/glossario, o mesmo do relatório e do PDF). PC: passar o mouse; celular: tocar.
  let GLOSS = {};
  fetch('/api/glossario').then((r) => r.json()).then((g) => { GLOSS = g || {}; }).catch(() => {});
  function ajuda(id) {
    const t = GLOSS[id];
    return `<button type="button" class="aj" data-aj="${id}" aria-expanded="false" ` +
      `aria-label="O que é ${t ? t.nome.replace(/"/g, '') : 'isto'}?">?</button>`;
  }
  window.raioxAjuda = ajuda; // Carteiras e outros scripts usam o mesmo "?"
  const balao = document.createElement('div');
  balao.id = 'balao'; balao.className = 'balao'; balao.setAttribute('role', 'tooltip'); balao.hidden = true;
  document.body.appendChild(balao);
  let balaoDe = null, balaoTempo = null, balaoDesde = 0;
  function mostrarBalao(b) {
    const t = GLOSS[b.dataset.aj];
    if (!t) return;
    clearTimeout(balaoTempo);
    if (balaoDe !== b || balao.hidden) balaoDesde = Date.now(); // o toque gera foco e clique: o clique não fecha
    balao.innerHTML = `<b>${esc(t.nome)}</b><p>${esc(t.o_que_e)}</p><p><i>Por que importa:</i> ${esc(t.por_que)}</p>` +
      '<button type="button" class="link balao-fechar">Entendi</button>';
    balao.hidden = false;
    if (balaoDe && balaoDe !== b) balaoDe.setAttribute('aria-expanded', 'false');
    balaoDe = b; b.setAttribute('aria-expanded', 'true');
    const folhaCel = window.matchMedia('(max-width: 820px)').matches;
    balao.classList.toggle('folha', folhaCel);
    if (folhaCel) { balao.style.left = balao.style.top = ''; return; }
    const r = b.getBoundingClientRect(), w = balao.offsetWidth, a = balao.offsetHeight;
    const x = Math.min(Math.max(8, r.left + r.width / 2 - w / 2), window.innerWidth - w - 8);
    let y = r.bottom + 8;
    if (y + a > window.innerHeight - 8) y = Math.max(8, r.top - a - 8);
    balao.style.left = x + 'px'; balao.style.top = y + 'px';
  }
  function esconderBalao() {
    clearTimeout(balaoTempo);
    balao.hidden = true;
    if (balaoDe) balaoDe.setAttribute('aria-expanded', 'false');
    balaoDe = null;
  }
  document.addEventListener('click', (ev) => {
    const b = ev.target.closest('.aj');
    if (b) { // não abre o <details> nem o cartão em volta
      ev.preventDefault(); ev.stopPropagation();
      if (balaoDe === b && !balao.hidden && Date.now() - balaoDesde > 500) esconderBalao(); else mostrarBalao(b);
      return;
    }
    if (ev.target.closest('.balao-fechar')) { esconderBalao(); return; }
    // o toque gera foco e um clique "fantasma" logo depois, às vezes fora do "?": esse não fecha
    if (!ev.target.closest('#balao') && Date.now() - balaoDesde > 500) esconderBalao();
  }, true);
  if (window.matchMedia('(hover: hover)').matches) {
    document.addEventListener('mouseover', (ev) => {
      const b = ev.target.closest('.aj');
      // janela estreita: a explicação abre como folha embaixo e cobriria os botões; aí só abre no clique
      if (b && window.matchMedia('(max-width: 820px)').matches) return;
      if (b) mostrarBalao(b); else if (ev.target.closest('#balao')) clearTimeout(balaoTempo);
    });
    document.addEventListener('mouseout', (ev) => {
      if (balao.classList.contains('folha')) return; // a folha de baixo fecha no "Entendi" ou num clique fora
      if (ev.target.closest('.aj, #balao')) { clearTimeout(balaoTempo); balaoTempo = setTimeout(esconderBalao, 250); }
    });
  }
  document.addEventListener('focusin', (ev) => { const b = ev.target.closest && ev.target.closest('.aj'); if (b) mostrarBalao(b); });
  document.addEventListener('scroll', () => { if (!balao.hidden && !balao.classList.contains('folha')) esconderBalao(); }, true);
  document.addEventListener('keydown', (ev) => { if (ev.key === 'Escape' && !balao.hidden) esconderBalao(); });
  let arquivos = [];
  let atual = null; // id da consulta acompanhada
  let rodando = false;
  let timer = null;

  // ---------------------------------------------------------------- utilidades
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) =>
    ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const ha = (v, c = 2) => v == null ? '-' : v.toLocaleString('pt-BR', { minimumFractionDigits: c, maximumFractionDigits: c });
  const num = (v, c = 0) => v.toLocaleString('pt-BR', { minimumFractionDigits: c, maximumFractionDigits: c });
  const data = (t) => t ? new Date(t * 1000).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' }) : '';
  const curto = (s) => String(s || '').replace(/^([A-Z]{2}-\d{7}-[0-9A-F]{5})[0-9A-F]{6,}$/i, '$1…');
  const selo = (cor) => `<span class="selo cor-${cor || 'cinza'}">${COR_TXT[cor] || '...'}</span>`;

  async function api(url, opts = {}) {
    const r = await fetch(url, Object.assign({ credentials: 'same-origin' }, opts));
    const j = await r.json().catch(() => ({}));
    if (r.status === 401 && !/\/api\/(login|convite)$/.test(url)) { mostrarLogin(); throw new Error('Faça login'); }
    if (!r.ok) throw new Error(j.erro || ('Erro ' + r.status));
    return j;
  }
  const postJson = (url, corpo) => api(url, { method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(corpo) });

  // UTM (SIRGAS 2000 / GRS80, fuso natural) - fórmulas de Snyder, erro de milímetros dentro do fuso
  function utm(lat, lon) {
    const a = 6378137, f = 1 / 298.257222101, k0 = 0.9996, e2 = f * (2 - f), ep2 = e2 / (1 - e2);
    const fuso = Math.floor((lon + 180) / 6) + 1;
    const fi = lat * Math.PI / 180, dl = (lon - ((fuso - 1) * 6 - 177)) * Math.PI / 180;
    const s = Math.sin(fi), c = Math.cos(fi), t = Math.tan(fi);
    const N = a / Math.sqrt(1 - e2 * s * s), T = t * t, C = ep2 * c * c, A = c * dl;
    const M = a * ((1 - e2 / 4 - 3 * e2 * e2 / 64 - 5 * e2 ** 3 / 256) * fi
      - (3 * e2 / 8 + 3 * e2 * e2 / 32 + 45 * e2 ** 3 / 1024) * Math.sin(2 * fi)
      + (15 * e2 * e2 / 256 + 45 * e2 ** 3 / 1024) * Math.sin(4 * fi) - (35 * e2 ** 3 / 3072) * Math.sin(6 * fi));
    const E = 500000 + k0 * N * (A + (1 - T + C) * A ** 3 / 6 + (5 - 18 * T + T * T + 72 * C - 58 * ep2) * A ** 5 / 120);
    let Nn = k0 * (M + N * t * (A * A / 2 + (5 - T + 9 * C + 4 * C * C) * A ** 4 / 24
      + (61 - 58 * T + T * T + 600 * C - 330 * ep2) * A ** 6 / 720));
    if (lat < 0) Nn += 10000000;
    return { fuso: fuso + (lat < 0 ? 'S' : 'N'), e: E, n: Nn };
  }
  const coordTxt = (lat, lon) => {
    const u = utm(lat, lon);
    return `${lat.toFixed(6)}, ${lon.toFixed(6)} · UTM ${u.fuso} ${num(u.e)} E ${num(u.n)} N`;
  };

  // geometria simples para "você está dentro do imóvel?" (GeoJSON em lon/lat)
  function dentroAnel(p, anel) {
    let d = false;
    for (let i = 0, j = anel.length - 1; i < anel.length; j = i++) {
      const [xi, yi] = anel[i], [xj, yj] = anel[j];
      if ((yi > p[1]) !== (yj > p[1]) && p[0] < (xj - xi) * (p[1] - yi) / (yj - yi) + xi) d = !d;
    }
    return d;
  }
  const poligonos = (g) => !g ? [] : g.type === 'Polygon' ? [g.coordinates] : g.type === 'MultiPolygon' ? g.coordinates : [];
  const dentro = (p, g) => poligonos(g).some((pol) => dentroAnel(p, pol[0]) && !pol.slice(1).some((b) => dentroAnel(p, b)));
  function distBorda(p, g) { // metros, projeção local (erro < 1% nessas distâncias)
    const kx = 111320 * Math.cos(p[1] * Math.PI / 180), ky = 110574;
    let min = Infinity;
    poligonos(g).forEach((pol) => pol.forEach((anel) => {
      for (let i = 1; i < anel.length; i++) {
        const ax = (anel[i - 1][0] - p[0]) * kx, ay = (anel[i - 1][1] - p[1]) * ky;
        const dx = (anel[i][0] - p[0]) * kx - ax, dy = (anel[i][1] - p[1]) * ky - ay, l2 = dx * dx + dy * dy;
        const t = l2 ? Math.max(0, Math.min(1, -(ax * dx + ay * dy) / l2)) : 0;
        min = Math.min(min, Math.hypot(ax + t * dx, ay + t * dy));
      }
    }));
    return min;
  }

  // ---------------------------------------------------------------- mapa
  const mapa = L.map('mapa', { zoomControl: true, preferCanvas: true }).setView([-9.6, -36.5], 7);
  const satelite = L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
    { maxZoom: 19, attribution: 'Imagem © Esri, Maxar, Earthstar Geographics' }).addTo(mapa);
  const ruas = L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
    { maxZoom: 19, attribution: '© OpenStreetMap' });
  // rótulos de estradas e lugares (Esri) por cima da imagem: o padrão, para se localizar
  const refEsri = (s) => L.tileLayer(`https://server.arcgisonline.com/ArcGIS/rest/services/Reference/${s}/MapServer/tile/{z}/{y}/{x}`,
    { maxZoom: 19, maxNativeZoom: 18 });
  const hibrido = L.layerGroup([refEsri('World_Transportation'), refEsri('World_Boundaries_and_Places')]).addTo(mapa);
  const controle = L.control.layers({ 'Satélite': satelite, 'Mapa': ruas }, { 'Nomes de estradas e lugares': hibrido }).addTo(mapa);
  L.control.scale({ imperial: false, position: 'bottomleft' }).addTo(mapa);
  const camada = L.featureGroup().addTo(mapa); // imóveis (preenchimento, clicável)
  const contornos = L.featureGroup(); // imóveis (contorno por cima das outras camadas)
  const camadaCar = L.featureGroup().addTo(mapa); // CARs achados no ponto
  mapa.createPane('local').style.zIndex = 640;
  mapa.getPane('local').style.pointerEvents = 'none';
  const svgLocal = L.svg({ pane: 'local' });
  let imoveisMapa = []; // imóveis desenhados (para dentro/fora)
  let feicoesMapa = []; // polígonos da consulta carregados no mapa (para "você está dentro de")
  let camadasConsulta = [];
  let camadasDe = null;

  // ---------------------------------------------------------------- painel deslizante (celular)
  const app = $('#app');
  const painel = $('#painel');
  function folha(estado) { if (celular()) app.dataset.folha = estado; }
  function alturaFolha(estado) {
    if (!celular()) return 0;
    const H = app.clientHeight;
    return { mini: 56, meio: H * 0.52, cheio: H - 56 }[estado || app.dataset.folha] || 0;
  }
  // enquadra no pedaço do mapa que aparece acima do painel
  function enquadrar(limites, maxZoom, estado) {
    if (!limites || !limites.isValid()) return;
    mapa.fitBounds(limites, { maxZoom: maxZoom || 17, paddingTopLeft: [20, 20],
      paddingBottomRight: [20, alturaFolha(estado) + 20] });
  }
  (function () {
    let y0 = null, h0 = 0, moveu = false, ptr = null;
    function inicio(ev) {
      if (!celular() || ev.target.closest('button, a, input')) return;
      y0 = ev.clientY; h0 = painel.getBoundingClientRect().height; moveu = false; ptr = ev.pointerId;
      ev.currentTarget.setPointerCapture(ev.pointerId);
    }
    function mover(ev) {
      if (y0 === null || ev.pointerId !== ptr) return;
      const dy = ev.clientY - y0;
      if (!moveu && Math.abs(dy) < 6) return;
      moveu = true;
      app.classList.add('arrastando');
      app.style.setProperty('--folha-h', Math.max(60, Math.min(app.clientHeight - 40, h0 - dy)) + 'px');
    }
    function fim(ev) {
      if (y0 === null || ev.pointerId !== ptr) return;
      const h = h0 - (ev.clientY - y0);
      y0 = null;
      app.classList.remove('arrastando');
      app.style.removeProperty('--folha-h');
      if (!moveu) { folha(app.dataset.folha === 'meio' ? 'mini' : 'meio'); return; }
      let melhor = 'meio', dif = Infinity;
      ['mini', 'meio', 'cheio'].forEach((k) => {
        const d = Math.abs(alturaFolha(k) - h);
        if (d < dif) { dif = d; melhor = k; }
      });
      folha(melhor);
    }
    ['#alca', '#topo'].forEach((s) => {
      const el = $(s);
      el.addEventListener('pointerdown', inicio);
      el.addEventListener('pointermove', mover);
      el.addEventListener('pointerup', fim);
      el.addEventListener('pointercancel', fim);
    });
  })();
  const mini = (h) => { $('#mini').innerHTML = h; };
  painel.addEventListener('focusin', (ev) => { if (ev.target.matches('textarea, input[type=number], select')) folha('cheio'); });

  // ---------------------------------------------------------------- imóveis e camadas da consulta no mapa
  function desenhar(imoveis, comCor) {
    camada.clearLayers();
    contornos.clearLayers();
    limparCamadas();
    imoveisMapa = [];
    imoveis.forEach((im, i) => {
      if (!im.geom) return;
      const cor = comCor ? COR_HEX[im.cor_geral] : '#ffd400';
      const l = L.geoJSON(im.geom, { style: { stroke: false, fillColor: cor, fillOpacity: comCor ? 0.16 : 0.08 } });
      l.bindTooltip(esc(im.nome) + (im.area_ha != null ? ' · ' + ha(im.area_ha) + ' ha' : ''));
      if (comCor) l.on('click', () => selecionar(i));
      camada.addLayer(l);
      contornos.addLayer(L.geoJSON(im.geom, { interactive: false, style: { color: cor, weight: 3, fill: false } }));
      im._camada = l;
      imoveisMapa.push(im);
    });
    contornos.addTo(mapa);
    if (camada.getLayers().length) enquadrar(camada.getBounds(), 16);
    atualizarLocal();
  }

  function limparCamadas() {
    camadasConsulta.forEach((l) => { mapa.removeLayer(l); controle.removeLayer(l); });
    camadasConsulta = [];
    feicoesMapa = [];
    camadasDe = null;
  }

  function popupFeicao(p, nome) {
    const sob = p.sobrep_ha > 0 ? `<br>Sobreposição: ${ha(p.sobrep_ha, 4)} ha (${ha(p.pct_imovel, 1)}% do imóvel)` : '';
    return `<b>${esc(nome)}</b><br>${esc(p.identificacao)}<br>${esc(p.relacao)}${sob}` +
      (p.fonte ? `<br><span class="dica">${esc(p.fonte)}</span>` : '');
  }

  // feições achadas na consulta (embargos, CARs vizinhos, SIGEF, outorgas...) vêm do GeoJSON do imóvel
  async function carregarCamadas(id, im) {
    const chave = id + '|' + im.arquivos.geojson;
    if (camadasDe === chave) return;
    limparCamadas();
    camadasDe = chave;
    let gj;
    try { gj = await api(urlArq(id, im.arquivos.geojson)); } catch (e) { return; }
    if (camadasDe !== chave) return;
    const grupos = {}, cores = {};
    const sob = L.featureGroup();
    (gj.features || []).forEach((f) => {
      const p = f.properties || {};
      if (p.camada === 'imovel' || !f.geometry) return;
      const [nomeT, corT] = TIPO[p.tipo] || [p.tipo, '#555555'];
      const nome = p.tipo_nome || nomeT, cor = p.cor || corT;
      // sobreposição só com terceiros (o CAR do próprio imóvel "coincide" e não é sobreposição)
      const classe = p.classe || Object.keys(CLASSES).find((k) => CLASSES[k] === p.relacao);
      if (p.camada === 'sobreposicao') {
        if (classe !== 'parcial') return;
        sob.addLayer(L.geoJSON(f, { style: { color: '#ff2d20', weight: 2, fillColor: '#ff2d20', fillOpacity: 0.35 } })
          .bindPopup(popupFeicao(p, 'Sobreposição - ' + nome)));
        return;
      }
      const sig = p.significativa != null ? p.significativa : p.sobrep_ha > 0;
      const preenche = classe === 'coincidente' ? 0 : classe === 'contem_imovel' ? 0.05 : sig ? 0.15 : 0.04;
      const g = grupos[nome] || (grupos[nome] = L.featureGroup());
      cores[nome] = cor;
      g.addLayer(L.geoJSON(f, {
        style: { color: cor, weight: sig ? 2.5 : 1.5, dashArray: sig ? null : '5 4', fillColor: cor, fillOpacity: preenche },
        pointToLayer: (pt, ll) => L.circleMarker(ll, { radius: 7, color: '#fff', weight: 2, fillColor: cor, fillOpacity: 1 }),
      }).bindPopup(popupFeicao(p, nome)));
      if (/Polygon/.test(f.geometry.type)) feicoesMapa.push({ nome, tipo: p.tipo, ident: p.identificacao, geom: f.geometry });
    });
    Object.keys(grupos).sort().forEach((n) => {
      camadasConsulta.push(grupos[n].addTo(mapa));
      controle.addOverlay(grupos[n], `<i class="bola" style="background:${esc(cores[n])}"></i> ${esc(n)}`);
    });
    if (sob.getLayers().length) {
      camadasConsulta.push(sob.addTo(mapa));
      controle.addOverlay(sob, '<i class="bola" style="background:#ff2d20"></i> Sobreposições');
    }
    contornos.remove().addTo(mapa); // contorno do imóvel por cima
    atualizarLocal();
  }

  // ---------------------------------------------------------------- localização em tempo real
  let vigia = null, seguir = false, primeira = true, eu = null, precisao = null, pos = null, telaAcesa = null;
  const btnLocal = $('#btn-local');
  btnLocal.addEventListener('click', () => {
    if (vigia === null) { ligarLocal(); return; }
    if (!seguir && pos) { seguir = true; centralizar(false); botaoLocal(); return; }
    desligarLocal();
  });
  $('#pl-fechar').addEventListener('click', desligarLocal);
  mapa.on('dragstart', () => { if (seguir) { seguir = false; botaoLocal(); } });

  function botaoLocal() {
    btnLocal.classList.toggle('ligado', vigia !== null);
    btnLocal.classList.toggle('seguindo', vigia !== null && seguir);
    btnLocal.title = vigia === null ? 'Minha localização' : seguir ? 'Desligar a localização' : 'Voltar para onde estou';
  }
  function avisoLocal(titulo, texto) {
    $('#painel-local').hidden = false;
    $('#pl-onde').textContent = titulo;
    $('#pl-dentro').innerHTML = texto || '';
    $('#pl-coord').textContent = '';
    $('#pl-acoes').hidden = true;
  }
  function ligarLocal() {
    if (!window.isSecureContext || !navigator.geolocation) {
      avisoLocal('Localização indisponível', 'O celular só libera a localização pelo link <b>https</b> (o do QR code).');
      return;
    }
    seguir = true; primeira = true;
    avisoLocal('Procurando o sinal do GPS...');
    vigia = navigator.geolocation.watchPosition(novaPosicao, erroPosicao,
      { enableHighAccuracy: true, maximumAge: 3000, timeout: 30000 });
    manterTelaAcesa();
    botaoLocal();
  }
  function desligarLocal() {
    if (vigia !== null) navigator.geolocation.clearWatch(vigia);
    vigia = null; seguir = false; pos = null;
    if (eu) { mapa.removeLayer(eu); mapa.removeLayer(precisao); eu = precisao = null; }
    if (telaAcesa) { telaAcesa.release().catch(() => {}); telaAcesa = null; }
    $('#painel-local').hidden = true;
    botaoLocal();
  }
  function novaPosicao(p) {
    pos = { lat: p.coords.latitude, lon: p.coords.longitude, acc: p.coords.accuracy, t: Date.now() };
    const ll = L.latLng(pos.lat, pos.lon);
    if (!eu) {
      precisao = L.circle(ll, { renderer: svgLocal, interactive: false, radius: pos.acc, color: '#1a73e8', weight: 1, fillOpacity: 0.12 }).addTo(mapa);
      eu = L.circleMarker(ll, { renderer: svgLocal, interactive: false, radius: 8, color: '#fff', weight: 3, fillColor: '#1a73e8', fillOpacity: 1 }).addTo(mapa);
    }
    eu.setLatLng(ll);
    precisao.setLatLng(ll).setRadius(pos.acc);
    if (seguir) centralizar(primeira);
    primeira = false;
    atualizarLocal();
    const ponto = [pos.lon, pos.lat];
    // GPS ligado: carrega sozinho as camadas do município onde a pessoa está (e troca quando ela passa para outro)
    const saiu = redor.area && redor.area.geom && !/^raio/.test(redor.area.cod) && !dentro(ponto, redor.area.geom);
    if (!redor.carregando && pos.acc < 500 && (!redor.area || saiu) && Date.now() - redor.tentou > 60000) {
      carregarRedor(ll, false);
    }
  }
  function erroPosicao(e) {
    if (e.code === 1) {
      desligarLocal();
      avisoLocal('Localização bloqueada', 'Libere a localização para este site: toque no cadeado ao lado do endereço → ' +
        'Permissões → Localização → Permitir. Confira também se o GPS do celular está ligado.');
    } else if (!pos) {
      avisoLocal('Procurando o sinal do GPS...', e.code === 3 ? 'Está demorando. Em lugar aberto o GPS pega mais rápido.'
        : esc(e.message));
    }
  }
  function centralizar(aproximar) {
    if (!pos) return;
    const z = aproximar ? Math.max(mapa.getZoom(), 17) : mapa.getZoom();
    const alvo = mapa.unproject(mapa.project(L.latLng(pos.lat, pos.lon), z).add([0, alturaFolha() / 2]), z);
    mapa.setView(alvo, z, { animate: !aproximar });
  }
  async function manterTelaAcesa() {
    try { if ('wakeLock' in navigator && !telaAcesa) telaAcesa = await navigator.wakeLock.request('screen'); }
    catch (e) { telaAcesa = null; }
    if (telaAcesa) telaAcesa.addEventListener('release', () => { telaAcesa = null; });
  }
  function atualizarLocal() {
    if (!pos) return;
    const p = [pos.lon, pos.lat];
    let onde = 'Você está aqui';
    let cls = '';
    if (imoveisMapa.length) {
      const im = imoveisMapa.find((x) => dentro(p, x.geom));
      if (im) { onde = 'Dentro do imóvel ' + curto(im.nome); cls = 'ok'; } else {
        const perto = imoveisMapa.map((x) => [x, distBorda(p, x.geom)]).sort((a, b) => a[1] - b[1])[0];
        onde = `Fora do imóvel ${curto(perto[0].nome)}, a ${num(perto[1])} m da divisa`;
      }
    }
    const nomesIm = new Set(imoveisMapa.map((x) => x.nome));
    const vistos = new Set();
    const em = feicoesMapa.filter((f) => !nomesIm.has(f.ident) && dentro(p, f.geom)).concat(redorNoPonto(p))
      .filter((f) => { const k = f.nome + f.ident; if (vistos.has(k)) return false; vistos.add(k); return true; });
    const alerta = em.some((f) => RESTRICOES.includes(f.tipo) || f.alerta);
    $('#painel-local').hidden = false;
    $('#pl-onde').textContent = onde;
    $('#pl-onde').className = cls;
    $('#pl-dentro').innerHTML = em.length ? `<span class="${alerta ? 'pl-alerta' : ''}">Neste ponto: ` +
      em.slice(0, 5).map((f) => esc(f.nome + ' ' + curto(f.ident))).join('; ') + (em.length > 5 ? '...' : '') + '</span>' : '';
    $('#pl-coord').textContent = coordTxt(pos.lat, pos.lon) + ` · ±${num(pos.acc)} m`;
    $('#pl-acoes').hidden = false;
  }
  $('#pl-copiar').addEventListener('click', (ev) => {
    if (!pos) return;
    navigator.clipboard.writeText(coordTxt(pos.lat, pos.lon)).then(() => {
      ev.target.textContent = 'Copiado';
      setTimeout(() => { ev.target.textContent = 'Copiar coordenadas'; }, 2000);
    }).catch(() => {});
  });
  $('#pl-car').addEventListener('click', () => { if (pos) acharCar(L.latLng(pos.lat, pos.lon)); });

  // toque longo (ou botão direito) no mapa: coordenada do ponto e CAR dali
  mapa.on('contextmenu', (ev) => {
    L.popup().setLatLng(ev.latlng).setContent(`<div>${esc(coordTxt(ev.latlng.lat, ev.latlng.lng))}</div>` +
      '<button class="btn peq primario popup-car" type="button">Achar o CAR neste ponto</button> ' +
      '<button class="btn peq popup-redor" type="button">Camadas ao redor daqui</button>').openOn(mapa);
  });
  mapa.on('popupopen', (e) => {
    const b = e.popup.getElement().querySelector('.popup-car');
    if (b) b.addEventListener('click', () => { mapa.closePopup(); acharCar(e.popup.getLatLng()); });
    const r = e.popup.getElement().querySelector('.popup-redor');
    if (r) r.addEventListener('click', () => { mapa.closePopup(); abrirAba('redor'); folha('meio'); redor.area = null;
      carregarRedor(e.popup.getLatLng(), false); });
    const u = e.popup.getElement().querySelector('.popup-usar-car');
    if (u) u.addEventListener('click', () => {
      mapa.closePopup();
      const t = $('#codigos'), lista = t.value.split(/[\s,;]+/).filter(Boolean);
      if (!lista.includes(u.dataset.car)) lista.push(u.dataset.car);
      t.value = lista.join(', ');
      abrirAba('nova');
      folha('meio');
      $('#rodar').scrollIntoView({ block: 'nearest' });
    });
  });

  // ---------------------------------------------------------------- CAR no ponto
  const caixaCar = $('#car-lista');
  function avisoCar(h) { caixaCar.hidden = false; caixaCar.innerHTML = h; }
  $('#car-aqui').addEventListener('click', () => {
    if (pos && Date.now() - pos.t < 60000) { acharCar(L.latLng(pos.lat, pos.lon)); return; }
    if (!window.isSecureContext || !navigator.geolocation) {
      avisoCar('<p class="erro">O celular só libera a localização pelo link https (o do QR code).</p>');
      return;
    }
    avisoCar('<p class="car-aviso">Pegando sua localização...</p>');
    navigator.geolocation.getCurrentPosition((p) => acharCar(L.latLng(p.coords.latitude, p.coords.longitude), p.coords.accuracy),
      (e) => avisoCar(`<p class="erro">${e.code === 1 ? 'Localização bloqueada para este site (libere no cadeado ao lado do endereço).'
        : 'Não consegui a localização: ' + esc(e.message)}</p>`), { enableHighAccuracy: true, timeout: 25000, maximumAge: 10000 });
  });
  async function acharCar(ll, acc) {
    abrirAba('nova');
    folha('meio');
    avisoCar('<p class="car-aviso">Procurando o CAR deste ponto no SICAR...</p>');
    caixaCar.scrollIntoView({ block: 'nearest' });
    let r;
    try { r = await api(`/api/car-aqui?lat=${ll.lat.toFixed(6)}&lon=${ll.lng.toFixed(6)}`); } catch (e) {
      avisoCar(`<p class="erro">${esc(e.message)}</p>`);
      return;
    }
    camadaCar.clearLayers();
    if (!r.cars.length) {
      avisoCar(`<p class="car-aviso">${r.falhas.length && !r.fonte ? 'O SICAR não respondeu agora. Tente de novo em instantes.'
        : 'Nenhum CAR cadastrado neste ponto (nem a 60 m dele).'}</p>`);
      return;
    }
    const impreciso = acc > 100 ? `<p class="car-aviso">Atenção: localização imprecisa (±${num(acc)} m).</p>` : '';
    avisoCar(r.cars.map((c, i) => `<div class="car-item${c.cancelado ? ' cancelado' : ''}"><b>${esc(c.codigo)}</b>
        <button class="btn peq primario" type="button" data-usar="${i}">Usar</button>
        <span class="sub">${esc(c.status)} · ${ha(c.area_ha)} ha${c.municipio ? ' · ' + esc(c.municipio) : ''} ·
        ${c.dentro ? 'o ponto está dentro' : 'a ' + num(c.dist_m) + ' m do ponto'}</span></div>`).join('') + impreciso +
      `<p class="car-aviso">Fonte: ${esc(r.fonte)}. Toque em "Usar" e depois em Rodar Raio-X.</p>`);
    r.cars.forEach((c) => camadaCar.addLayer(L.geoJSON(c.geom, { style: { color: '#ffd400', weight: 2, dashArray: '6 4',
      fillOpacity: 0.05 } }).bindTooltip(esc(c.codigo))));
    enquadrar(L.geoJSON(r.cars[0].geom).getBounds(), 17);
    caixaCar.onclick = (ev) => {
      const b = ev.target.closest('[data-usar]');
      if (!b) return;
      const t = $('#codigos'), cod = r.cars[+b.dataset.usar].codigo;
      const lista = t.value.split(/[\s,;]+/).filter(Boolean);
      if (!lista.includes(cod)) lista.push(cod);
      t.value = lista.join(', ');
      b.textContent = 'Usando';
      b.disabled = true;
    };
  }

  // ---------------------------------------------------------------- ao redor: camadas do município onde a pessoa está
  mapa.createPane('redor').style.zIndex = 390; // abaixo das camadas da consulta
  mapa.createPane('rotulos').style.zIndex = 630;
  mapa.getPane('rotulos').style.pointerEvents = 'none';
  const rendRedor = L.canvas({ pane: 'redor', padding: 0.3, tolerance: toque ? 6 : 2 });
  const contornoArea = L.geoJSON(null, { pane: 'redor', renderer: rendRedor, interactive: false,
    style: { color: '#ffffff', weight: 2.5, dashArray: '8 6', fill: false, opacity: 0.9 } });
  const camadaRotulos = L.layerGroup().addTo(mapa);
  // ordem dos rótulos (quem vem antes ganha o lugar quando dois se encostam)
  const ORDEM_ROT = ['lugares', 'rodovias', 'vias', 'rios', 'massas', 'agua', 'ti', 'quilombo', 'assent', 'uc', 'sigef', 'snci', 'car', 'emb_ibama',
    'emb_icmbio', 'outorga_semarh', 'outorga_ana', 'casas'];
  const ALERTA_REDOR = /^(ti|quilombo|assent|uc|emb_|est_)/;
  const CORES_CASA = { 1: '#f9a8d4', 3: '#a3e635', 4: '#fbbf24', 5: '#f87171', 8: '#c084fc' };
  const VIA_FORTE = /^(motorway|trunk|primary|secondary)$/;
  const redor = { area: null, camadas: [], carregando: false, fila: [], tentou: 0, ponto: null };
  let desligadas;
  try { desligadas = new Set(JSON.parse(localStorage.getItem('raiox_redor_off') || '[]')); } catch (e) { desligadas = new Set(); }
  const guardarDesligadas = () => {
    try { localStorage.setItem('raiox_redor_off', JSON.stringify([...desligadas])); } catch (e) { /* sem armazenamento */ }
  };

  function estiloRedor(c, f) {
    const s = (f.properties || {}).s;
    if (c.id === 'rodovias') return { color: '#facc15', weight: 4, opacity: 0.95 };
    if (c.id === 'rios') return { color: '#0ea5e9', weight: 2.5, opacity: 0.9 };
    if (c.id === 'massas') return { color: '#0ea5e9', weight: 1, fillColor: '#0ea5e9', fillOpacity: 0.35 };
    if (c.id === 'vias') {
      if (VIA_FORTE.test(s)) return { color: '#facc15', weight: 4, opacity: 0.95 };
      if (s === 'tertiary') return { color: '#fde68a', weight: 3, opacity: 0.9 };
      if (s === 'track') return { color: '#e7c08a', weight: 1.8, dashArray: '5 4', opacity: 0.85 };
      return { color: '#ffffff', weight: 1.8, opacity: 0.8 };
    }
    if (c.id === 'agua') {
      if (/Polygon/.test(f.geometry.type)) return { color: '#38bdf8', weight: 1, fillColor: '#38bdf8', fillOpacity: 0.35 };
      return { color: '#38bdf8', weight: s === 'river' ? 3.5 : s === 'canal' ? 2.5 : 1.6, opacity: 0.9 };
    }
    if (c.id === 'car' && s === 'cancelado') return { color: '#9ca3af', weight: 1.2, dashArray: '4 4', fill: false };
    return { color: c.cor, weight: c.id === 'car' ? 1.4 : 2, fillColor: c.cor, fillOpacity: c.id === 'car' ? 0.04 : 0.12 };
  }
  function pontoRedor(c, f, ll) {
    const s = (f.properties || {}).s;
    if (c.id === 'lugares') return L.circleMarker(ll, { renderer: rendRedor, radius: /^(city|town)$/.test(s) ? 6 : 4,
      color: '#111', weight: 1.5, fillColor: '#fff', fillOpacity: 1 });
    if (c.id === 'casas') return L.circleMarker(ll, { renderer: rendRedor, radius: s === '1' ? 3.5 : 5, color: '#111',
      weight: 1, fillColor: CORES_CASA[s] || '#e5e7eb', fillOpacity: 0.95 });
    return L.circleMarker(ll, { renderer: rendRedor, radius: 5.5, color: '#fff', weight: 1.5, fillColor: c.cor, fillOpacity: 1 });
  }
  function popupRedor(c, p) {
    const linhas = (p.d || []).map(([k, v]) => `<tr><td>${esc(k)}</td><td>${esc(v)}</td></tr>`).join('');
    const car = c.id === 'car' && p.d && p.d[0] ? p.d[0][1] : null;
    return `<div class="pop-redor"><span class="dica">${esc(c.nome)}</span><br><b>${esc(p.r || c.nome)}</b>` +
      `<table>${linhas}</table>` + (car ? `<button class="btn peq primario popup-usar-car" type="button" data-car="${esc(car)}">` +
      'Fazer o Raio-X deste CAR</button>' : '') + '</div>';
  }
  const caixaGeom = (g) => {
    let x1 = Infinity, y1 = Infinity, x2 = -Infinity, y2 = -Infinity;
    poligonos(g).forEach((pol) => pol[0].forEach(([x, y]) => {
      if (x < x1) x1 = x; if (x > x2) x2 = x; if (y < y1) y1 = y; if (y > y2) y2 = y;
    }));
    return [x1, y1, x2, y2];
  };
  function zoomRotulo(c, s) {
    if (c.id === 'lugares') return /^(city|town)$/.test(s) ? 9 : /^(village|suburb)$/.test(s) ? 12 : 14;
    if (c.id === 'vias') return VIA_FORTE.test(s) ? 11 : s === 'tertiary' ? 13 : 15;
    if (c.id === 'agua') return s === 'river' ? 12 : 14;
    return c.zoom;
  }

  function montarCamada(c, gj) {
    c.feats = gj.features || [];
    c.meta = gj.meta || {};
    c.grupo = c.densa ? L.featureGroup() : L.geoJSON(gj, {
      pane: 'redor', renderer: rendRedor, style: (f) => estiloRedor(c, f),
      pointToLayer: (f, ll) => pontoRedor(c, f, ll),
      onEachFeature: (f, l) => l.bindPopup(() => popupRedor(c, f.properties || {}), { maxWidth: 300 }),
    });
    c.rotulos = [];
    c.polis = [];
    const cls = 'r-' + (ALERTA_REDOR.test(c.id) ? 'alerta' : c.id);
    c.feats.forEach((f) => {
      const p = f.properties || {};
      if (p.r && !c.densa) {
        const anc = p.a || (f.geometry.type === 'Point' ? [f.geometry.coordinates] : []);
        const z = zoomRotulo(c, p.s);
        anc.forEach(([x, y]) => c.rotulos.push({ ll: L.latLng(y, x), t: p.r, z, cls }));
      }
      if (c.estilo === 'poligono' && /Polygon/.test(f.geometry.type)) {
        c.polis.push({ b: caixaGeom(f.geometry), geom: f.geometry, nome: c.curto, ident: p.r || '',
          alerta: ALERTA_REDOR.test(c.id) });
      }
    });
    if (c.ligada) c.grupo.addTo(mapa);
    if (c.densa) desenharDensa(c);
  }

  // casas: muitas (milhares por município); só desenha as que estão na tela, de perto
  function desenharDensa(c) {
    if (!c.grupo) return;
    c.grupo.clearLayers();
    c.rotulos = [];
    if (!c.ligada || mapa.getZoom() < 15) return;
    const b = mapa.getBounds().pad(0.3);
    let n = 0;
    for (const f of c.feats) {
      const [x, y] = f.geometry.coordinates, ll = L.latLng(y, x);
      if (!b.contains(ll)) continue;
      const p = f.properties || {};
      c.grupo.addLayer(pontoRedor(c, f, ll).bindPopup(() => popupRedor(c, p), { maxWidth: 300 }));
      if (p.r) c.rotulos.push({ ll, t: p.r, z: c.zoom, cls: 'r-casas' });
      if (++n >= 4000) break;
    }
  }

  let tRot = null;
  function desenharRotulos() {
    clearTimeout(tRot);
    tRot = setTimeout(() => {
      camadaRotulos.clearLayers();
      const z = mapa.getZoom(), b = mapa.getBounds().pad(0.05), ocupado = [];
      let n = 0;
      const cams = redor.camadas.filter((c) => c.ligada && c.rotulos && c.rotulos.length)
        .sort((a, b2) => (ORDEM_ROT.indexOf(a.id) + 99) % 99 - (ORDEM_ROT.indexOf(b2.id) + 99) % 99);
      for (const c of cams) {
        for (const it of c.rotulos) {
          if (z < it.z || !b.contains(it.ll)) continue;
          const pt = mapa.latLngToContainerPoint(it.ll), w = Math.min(it.t.length, 36) * 6.6 + 6, h = 15;
          const r = [pt.x - w / 2, pt.y - h / 2, pt.x + w / 2, pt.y + h / 2];
          if (ocupado.some((o) => r[0] < o[2] && r[2] > o[0] && r[1] < o[3] && r[3] > o[1])) continue;
          ocupado.push(r);
          camadaRotulos.addLayer(L.marker(it.ll, { pane: 'rotulos', interactive: false, keyboard: false,
            icon: L.divIcon({ className: 'rotulo ' + it.cls, html: `<span>${esc(it.t)}</span>`, iconSize: null }) }));
          if (++n >= 250) return;
        }
      }
    }, 120);
  }
  mapa.on('moveend', () => {
    if (!redor.area) return;
    redor.camadas.filter((c) => c.densa && c.feats).forEach(desenharDensa);
    desenharRotulos();
  });

  // o que há "neste ponto" nas camadas ao redor (para o painel da localização)
  function redorNoPonto(p) {
    const out = [];
    redor.camadas.forEach((c) => {
      if (!c.ligada || !c.polis) return;
      c.polis.forEach((x) => {
        if (p[0] >= x.b[0] && p[0] <= x.b[2] && p[1] >= x.b[1] && p[1] <= x.b[3] && dentro(p, x.geom)) out.push(x);
      });
    });
    return out;
  }

  function listaRedor() {
    const caixa = $('#redor-lista');
    if (!redor.area) { caixa.innerHTML = ''; return; }
    let grupo = null, h = '';
    const ordemG = [...new Set(redor.camadas.map((c) => c.grupoNome))];
    redor.camadas.map((c, i) => [c, i]).sort((x, y) => ordemG.indexOf(x[0].grupoNome) - ordemG.indexOf(y[0].grupoNome)
      || x[1] - y[1]).forEach(([c, i]) => {
      if (c.grupoNome !== grupo) { grupo = c.grupoNome; h += `<div class="redor-grupo">${esc(grupo)}</div>`; }
      let st;
      if (c.estado === 'carregando') st = 'carregando…';
      else if (c.estado === 'fila') st = c.ligada ? 'na fila' : '';
      else if (c.estado === 'erro') st = `<span class="erro">não respondeu</span> <button class="link" data-redor-de-novo="${i}" type="button">tentar de novo</button>`;
      else if (c.estado === 'pronta') {
        const n = c.feats.length;
        st = (n ? num(n) : 'nada aqui') + (c.meta.guardada ? ' · guardada' : '') +
          (c.densa && n && mapa.getZoom() < 15 ? ' · aproxime para ver' : '') +
          ` <button class="link" data-redor-de-novo="${i}" type="button" title="Baixar de novo">atualizar</button>` +
          (c.meta.aviso ? `<span class="aviso">${esc(c.meta.aviso)}</span>` : '');
      } else st = '';
      h += `<div class="redor-cam"><label><input type="checkbox" data-redor="${i}"${c.ligada ? ' checked' : ''}>` +
        `<i class="bola" style="background:${esc(c.cor)}"></i><span>${esc(c.nome)}</span></label>` +
        `<span class="st${c.estado === 'erro' ? ' erro' : ''}">${st}</span></div>`;
    });
    caixa.innerHTML = h;
  }
  $('#redor-lista').addEventListener('change', (ev) => {
    const i = ev.target.dataset.redor;
    if (i == null) return;
    const c = redor.camadas[+i];
    c.ligada = ev.target.checked;
    if (c.ligada) desligadas.delete(c.id); else desligadas.add(c.id);
    guardarDesligadas();
    if (c.grupo) {
      if (c.ligada) c.grupo.addTo(mapa); else mapa.removeLayer(c.grupo);
      if (c.densa) desenharDensa(c);
    } else if (c.ligada) { c.estado = 'fila'; redor.fila.push(c); puxarFila(); }
    listaRedor();
    desenharRotulos();
    atualizarLocal();
  });
  $('#redor-lista').addEventListener('click', (ev) => {
    const i = ev.target.dataset.redorDeNovo;
    if (i == null) return;
    const c = redor.camadas[+i];
    if (c.grupo) { mapa.removeLayer(c.grupo); c.grupo = null; }
    c.estado = 'fila'; c.atualizar = true; c.ligada = true;
    redor.fila.push(c);
    puxarFila();
    listaRedor();
  });

  let ativas = 0;
  function puxarFila() {
    while (ativas < 3 && redor.fila.length) {
      const c = redor.fila.shift();
      if (c.estado !== 'fila') continue;
      ativas++;
      baixarCamada(c).finally(() => { ativas--; puxarFila(); botaoRedor(); });
    }
    botaoRedor();
  }
  async function baixarCamada(c) {
    const area = redor.area;
    c.estado = 'carregando';
    listaRedor();
    let gj, atualizar = c.atualizar;
    // camada demorada (OpenStreetMap, município grande): o servidor responde "carregando" e a gente pergunta de novo
    for (;;) {
      try {
        gj = await api(`/api/entorno/camada?area=${encodeURIComponent(area.cod)}&id=${encodeURIComponent(c.id)}` +
          (atualizar ? '&atualizar=1' : ''));
      } catch (e) { gj = { features: [], meta: { status: 'erro', msg: e.message } }; }
      if (redor.area !== area) return;
      if (!gj.meta || gj.meta.status !== 'carregando') break;
      atualizar = false;
      await new Promise((ok) => setTimeout(ok, 2500));
    }
    c.atualizar = false;
    if (gj.meta && gj.meta.status === 'erro') { c.estado = 'erro'; c.erro = gj.meta.msg; listaRedor(); return; }
    montarCamada(c, gj);
    c.estado = 'pronta';
    listaRedor();
    pedirPanorama();
    desenharRotulos();
    atualizarLocal();
  }
  function botaoRedor() {
    const b = $('#btn-redor');
    b.classList.toggle('ligado', !!redor.area);
    b.classList.toggle('carregando', redor.carregando || ativas > 0 || redor.fila.length > 0);
  }

  // panorama do município: números das camadas já baixadas (o servidor junta; atualiza conforme as camadas chegam)
  let tPan = null;
  function pedirPanorama() {
    clearTimeout(tPan);
    tPan = setTimeout(async () => {
      const area = redor.area;
      if (!area) return;
      let p;
      try { p = await api('/api/entorno/panorama?area=' + encodeURIComponent(area.cod)); } catch (e) { return; }
      if (redor.area !== area) return;
      const caixa = $('#panorama');
      if (!p.destaques.length) { caixa.hidden = true; return; }
      caixa.hidden = false;
      const url = '/api/entorno/panorama.html?area=' + encodeURIComponent(area.cod);
      caixa.innerHTML = `<h4>Panorama ${/^Raio/.test(area.nome) ? 'da área' : 'de ' + esc(area.nome)}</h4>` +
        `<ul>${p.destaques.map((x) => `<li>${esc(x)}</li>`).join('')}</ul><div class="acoes">` +
        `<a class="btn peq primario" target="_blank" href="${url}">Relatório do município</a>` +
        (p.area.ibge ? `<a class="btn peq" target="_blank" rel="noopener" href="${esc(p.area.ibge)}">IBGE Cidades</a>` : '') +
        '</div>' + (p.faltam.length ? `<div class="dica">Ainda carregando ou sem números: ${esc(p.faltam.slice(0, 4).join(', '))}` +
        (p.faltam.length > 4 ? '...' : '') + '</div>' : '');
    }, 1200);
  }

  function limparRedor() {
    redor.camadas.forEach((c) => { if (c.grupo) mapa.removeLayer(c.grupo); });
    redor.camadas = [];
    redor.fila = [];
    redor.area = null;
    contornoArea.clearLayers();
    camadaRotulos.clearLayers();
    $('#panorama').hidden = true;
  }

  async function carregarRedor(ll, enquadrarArea) {
    if (redor.carregando) return;
    redor.carregando = true;
    redor.tentou = Date.now();
    redor.ponto = ll;
    botaoRedor();
    const info = $('#redor-area');
    info.hidden = false;
    info.innerHTML = 'Descobrindo o município deste ponto...';
    const raio = $('#redor-raio').value;
    let a;
    try {
      a = await api(`/api/entorno/area?lat=${ll.lat.toFixed(6)}&lon=${ll.lng.toFixed(6)}` + (raio ? '&raio_km=' + raio : ''));
    } catch (e) {
      info.innerHTML = `<span class="erro">${esc(e.message)}</span>`;
      redor.carregando = false; botaoRedor();
      return;
    }
    redor.carregando = false;
    if (redor.area && redor.area.cod === a.cod) { // mesma área: só tenta de novo o que deu erro
      redor.camadas.filter((c) => c.estado === 'erro' && c.ligada).forEach((c) => { c.estado = 'fila'; redor.fila.push(c); });
      puxarFila();
      listaRedor();
      return;
    }
    limparRedor();
    redor.area = a;
    try { localStorage.setItem('raiox_redor_ponto', JSON.stringify([ll.lat, ll.lng, raio])); } catch (e) { /* ok */ }
    info.innerHTML = `<b>${esc(a.nome)}${a.uf && !/^Raio/.test(a.nome) ? ' / ' + esc(a.uf) : ''}</b>` +
      (a.aviso ? `<span class="dica">${esc(a.aviso)}</span>` : '');
    mini('Ao redor: ' + esc(a.nome));
    if (a.geom) contornoArea.addData(a.geom).addTo(mapa);
    redor.camadas = a.camadas.map((c) => Object.assign({}, c, { grupoNome: c.grupo, grupo: null,
      curto: c.nome.replace(/\s*\(.*\)$/, ''), ligada: !desligadas.has(c.id), estado: 'fila' }));
    redor.fila = redor.camadas.filter((c) => c.ligada);
    listaRedor();
    puxarFila();
    if (enquadrarArea && !seguir && contornoArea.getLayers().length) enquadrar(contornoArea.getBounds(), 15);
  }
  function redorAqui(gps) {
    if (!gps) { carregarRedor(mapa.getCenter(), false); return; }
    if (pos && Date.now() - pos.t < 60000) { carregarRedor(L.latLng(pos.lat, pos.lon), false); return; }
    if (!window.isSecureContext || !navigator.geolocation) {
      $('#redor-area').hidden = false;
      $('#redor-area').innerHTML = '<span class="erro">O celular só libera a localização pelo link https (o do QR code). ' +
        'Use "Centro do mapa".</span>';
      return;
    }
    $('#redor-area').hidden = false;
    $('#redor-area').textContent = 'Pegando sua localização...';
    navigator.geolocation.getCurrentPosition((p) => carregarRedor(L.latLng(p.coords.latitude, p.coords.longitude), true),
      (e) => { $('#redor-area').innerHTML = `<span class="erro">${e.code === 1 ? 'Localização bloqueada para este site.'
        : 'Não consegui a localização.'} Use "Centro do mapa".</span>`; },
      { enableHighAccuracy: true, timeout: 25000, maximumAge: 30000 });
  }
  $('#redor-gps').addEventListener('click', () => redorAqui(true));
  $('#redor-centro').addEventListener('click', () => redorAqui(false));
  $('#redor-raio').addEventListener('change', () => {
    if (!redor.ponto) return;
    const ll = pos && Date.now() - pos.t < 60000 ? L.latLng(pos.lat, pos.lon) : redor.ponto;
    carregarRedor(ll, true);
  });
  $('#btn-redor').addEventListener('click', () => {
    abrirAba('redor');
    if (app.dataset.folha === 'mini' || app.dataset.folha === 'cheio') folha('meio');
    if (!redor.area) redorAqui(!!(pos || (toque && window.isSecureContext)));
  });

  // ---------------------------------------------------------------- login
  function mostrarLogin(msg) {
    fecharGuia(false);
    $('#app').hidden = true;
    $('#tela-login').hidden = false;
    $('#erro-login').textContent = msg || '';
    // v1.9: quem já entrou neste aparelho vai direto ao formulário (a apresentação fica a um toque)
    let volta = false;
    try { volta = !!localStorage.getItem('raiox_ja_entrou'); } catch (e) { volta = false; }
    $('#tela-login').classList.toggle('volta', volta);
    $('#ver-apresentacao').hidden = !volta;
    if (!volta) carregarExemplo();
  }
  $('#ver-apresentacao').addEventListener('click', () => {
    $('#tela-login').classList.remove('volta');
    $('#ver-apresentacao').hidden = true;
    carregarExemplo();
  });
  // página de entrada: cartão do relatório de exemplo (FAZENDA TESTE CORURIPE, dados simulados, rota pública)
  let exemploPedido = false;
  async function carregarExemplo() {
    if (exemploPedido) return;
    exemploPedido = true;
    const caixa = $('#ex-cartao');
    try {
      const r = await fetch('/exemplo/resumo.json');
      if (!r.ok) throw new Error(r.status);
      const ex = await r.json();
      const sems = ex.temas.map(([id, nome]) => {
        const s = ex.semaforos[id];
        return s ? `<li><span class="bola cor-${s.cor}"></span><span><span class="tema">${esc(nome)}:</span> ${esc(s.titulo)}</span></li>` : '';
      }).join('');
      if (ex.codigo) $('#ex-verificar').href = '/verificar.html?c=EXEMPLO&v=' + encodeURIComponent(ex.codigo);
      caixa.className = 'cartao borda-' + ex.cor_geral;
      caixa.innerHTML = `<div class="cartao-topo"><h3>${esc(ex.nome)}</h3>${selo(ex.cor_geral)}</div>` +
        `<div class="sub">${ha(ex.area_ha)} ha${ex.municipios.length ? ' · ' + esc(ex.municipios.join(', ')) : ''}</div>` +
        `<ul class="sems">${sems}</ul>` +
        (ex.credito ? `<div class="credito cor-b-${ex.credito.cor}"><b>Crédito rural: ${esc(ex.credito.titulo)}</b></div>` : '');
    } catch (e) { caixa.hidden = true; }
  }
  async function entrar() {
    const eu_ = await api('/api/eu');
    TEMAS = eu_.temas;
    PERFIS = eu_.perfis || [];
    try { localStorage.setItem('raiox_ja_entrou', '1'); } catch (e) { /* sem armazenamento */ }
    app.classList.toggle('convidado', !!eu_.convidado); // entrou pelo convite de amigo: só vê as consultas dele
    $('#abrir-valor').hidden = !eu_.valor_terra; // módulo VALOR TERRA instalado: abre em outra janela
    $('#temas').innerHTML = TEMAS.map(([id, nome]) =>
      `<label><input type="checkbox" value="${id}" checked> ${esc(nome)}</label>`).join('');
    montarPerfis();
    $('#tela-login').hidden = true;
    $('#app').hidden = false;
    setTimeout(() => mapa.invalidateSize(), 50);
    carregarHistorico();
    if (!guiaVisto()) setTimeout(abrirGuia, 500); // primeira abertura neste aparelho
    if (!eu_.convidado) api('/api/ajustes').then((a) => {
      ['empresa', 'nome', 'registro', 'contato'].forEach((k) => { $('#aj-' + k).value = (a.tecnico || {})[k] || ''; });
      $('#aj-endereco').value = a.endereco_publico || '';
      $('#aj-validade').value = a.validade_dias || 30;
      mostrarLogo(a.tem_logo);
      carregarPrecos();
      carregarBases();
    }).catch(() => {});
    // volta com as camadas ao redor do último lugar (o servidor já guardou: abre na hora)
    let ultimo = null;
    try { ultimo = JSON.parse(localStorage.getItem('raiox_redor_ponto') || 'null'); } catch (e) { ultimo = null; }
    if (ultimo && !redor.area) {
      if (ultimo[2]) $('#redor-raio').value = ultimo[2];
      carregarRedor(L.latLng(ultimo[0], ultimo[1]), true);
    }
  }
  $('#form-login').addEventListener('submit', async (ev) => {
    ev.preventDefault();
    const f = new FormData(ev.target);
    $('#erro-login').textContent = '';
    try {
      await postJson('/api/login', { usuario: f.get('usuario'), senha: f.get('senha') });
      await entrar();
    } catch (e) { $('#erro-login').textContent = e.message; }
  });
  $('#aj-salvar').addEventListener('click', async () => {
    const t = {};
    ['empresa', 'nome', 'registro', 'contato'].forEach((k) => { t[k] = $('#aj-' + k).value; });
    try { await postJson('/api/ajustes', { tecnico: t }); $('#aj-ok').textContent = 'Salvo: sai nos próximos relatórios.'; }
    catch (e) { $('#aj-ok').textContent = e.message; }
  });
  $('#ir-entrar').addEventListener('click', () => {
    $('#form-login').scrollIntoView({ behavior: 'smooth', block: 'start' });
    setTimeout(() => $('#senha').focus({ preventScroll: true }), 400);
  });
  $('#ver-senha').addEventListener('change', (ev) => { $('#senha').type = ev.target.checked ? 'text' : 'password'; });
  $('#sair').addEventListener('click', async () => { await api('/api/logout', { method: 'POST' }); mostrarLogin(); });

  // ---------------------------------------------------------------- abas
  document.querySelectorAll('.aba').forEach((b) => b.addEventListener('click', () => {
    abrirAba(b.dataset.aba);
    if (app.dataset.folha === 'mini') folha('meio');
  }));
  // abas criadas por outros scripts (Proprietário): a do "Ao redor" também some
  document.querySelector('.abas').addEventListener('click', (ev) => {
    const b = ev.target.closest('.aba');
    if (b && b.dataset.aba !== 'redor') $('#aba-redor').hidden = true;
    if (b) $('#aba-conta').hidden = true;
  });
  // abas que não cabem (celular): esmaece a borda direita enquanto houver aba escondida
  (function () {
    const nav = document.querySelector('.abas');
    const ver = () => nav.classList.toggle('tem-mais', nav.scrollLeft + nav.clientWidth < nav.scrollWidth - 4);
    nav.addEventListener('scroll', ver, { passive: true });
    window.addEventListener('resize', ver);
    new ResizeObserver(ver).observe(nav);
  })();
  // teclado: setas esquerda/direita andam entre as abas (padrão de abas acessíveis)
  document.querySelector('.abas').addEventListener('keydown', (ev) => {
    if (ev.key !== 'ArrowRight' && ev.key !== 'ArrowLeft') return;
    const todas = [...document.querySelectorAll('.abas .aba')];
    const i = todas.indexOf(document.activeElement);
    if (i < 0) return;
    const prox = todas[(i + (ev.key === 'ArrowRight' ? 1 : todas.length - 1)) % todas.length];
    ev.preventDefault();
    prox.focus();
    prox.click();
  });
  function abrirAba(nome) {
    document.querySelectorAll('.aba').forEach((b) => {
      b.classList.toggle('ativa', b.dataset.aba === nome);
      b.setAttribute('aria-selected', b.dataset.aba === nome ? 'true' : 'false');
    });
    // todas as seções, inclusive as criadas por outros scripts (Proprietário, Carteiras): só uma fica aberta
    document.querySelectorAll('.painel .conteudo').forEach((s) => { s.hidden = s.id !== 'aba-' + nome; });
    document.dispatchEvent(new CustomEvent('raiox:aba', { detail: nome }));
    if (nome === 'historico') carregarHistorico();
  }
  // v1.9: dados do técnico, marca, bases estaduais e preços saíram da tela de consulta
  $('#abrir-conta').addEventListener('click', () => { abrirAba('conta'); if (app.dataset.folha === 'mini') folha('meio'); });
  $('#conta-voltar').addEventListener('click', () => abrirAba('nova'));

  // ---------------------------------------------------------------- finalidade (v1.9)
  // "Para que é este Raio-X?": escolhe os temas (menos fontes = mais rápido) e o que o resultado mostra primeiro
  let PERFIS = [];
  let perfil = 'completo';
  const CHAVE_PERFIL = 'raiox_perfil';
  const perfilDe = (id) => PERFIS.find((x) => x.id === id) || PERFIS.find((x) => x.id === 'completo') || null;
  function montarPerfis() {
    const tem = PERFIS.length > 0;
    document.querySelectorAll('.passo-tit, #perfis, #perfil-info').forEach((el) => { el.hidden = !tem; });
    if (!tem) return; // servidor antigo: tudo como antes
    try { const p = localStorage.getItem(CHAVE_PERFIL); if (PERFIS.some((x) => x.id === p)) perfil = p; } catch (e) { /* ok */ }
    $('#perfis').innerHTML = PERFIS.map((p) => `<button type="button" class="perfil" role="radio" aria-checked="false" ` +
      `data-perfil="${esc(p.id)}"><span class="pf-ico" aria-hidden="true">${esc(p.icone)}</span>` +
      `<span class="pf-nome">${esc(p.nome)}</span><span class="pf-quem">${esc(p.quem)}</span></button>`).join('');
    escolherPerfil(perfil, false);
  }
  function infoPerfil() {
    const p = perfilDe(perfil);
    if (!p) return;
    const nomes = Object.fromEntries(TEMAS);
    const marcados = [...document.querySelectorAll('#temas input:checked')].map((i) => i.value);
    const igual = marcados.length === p.temas.length && p.temas.every((t) => marcados.includes(t));
    $('#perfil-info').innerHTML = `Responde: <b>${esc(p.pergunta)}</b><br>Consulta ${marcados.length} de ${TEMAS.length} temas: ` +
      marcados.map((t) => esc(nomes[t] || t)).join(', ') + (igual ? '.' : ' <i>(personalizado em Avançado)</i>.');
  }
  function escolherPerfil(id, salvar = true) {
    const p = perfilDe(id);
    if (!p) return;
    perfil = p.id;
    document.querySelectorAll('#perfis .perfil').forEach((b) => {
      const on = b.dataset.perfil === perfil;
      b.classList.toggle('ativo', on);
      b.setAttribute('aria-checked', on ? 'true' : 'false');
    });
    document.querySelectorAll('#temas input').forEach((i) => { i.checked = p.temas.includes(i.value); });
    infoPerfil();
    if (salvar) { try { localStorage.setItem(CHAVE_PERFIL, perfil); } catch (e) { /* ok */ } }
  }
  $('#perfis').addEventListener('click', (ev) => {
    const b = ev.target.closest('.perfil');
    if (b) escolherPerfil(b.dataset.perfil);
  });
  $('#temas').addEventListener('change', infoPerfil);

  // ---------------------------------------------------------------- arquivos + prévia
  if (toque) {
    $('#soltar-t').textContent = 'Toque para escolher o arquivo do imóvel';
    $('#soltar-s').textContent = 'KML, KMZ, SHP (zip) ou GeoJSON. Vários arquivos = lote.';
    $('#arquivos').removeAttribute('accept'); // no Android o filtro esconde KML/KMZ baixados do WhatsApp
  } else {
    $('#car-aqui').hidden = true;
    $('#car-lista').insertAdjacentHTML('beforebegin',
      '<p class="dica">No mapa, clique com o botão direito num ponto para achar o CAR dali.</p>');
  }
  const soltar = $('#soltar');
  ['dragenter', 'dragover'].forEach((e) => soltar.addEventListener(e, (ev) => { ev.preventDefault(); soltar.classList.add('sobre'); }));
  ['dragleave', 'drop'].forEach((e) => soltar.addEventListener(e, (ev) => { ev.preventDefault(); soltar.classList.remove('sobre'); }));
  soltar.addEventListener('drop', (ev) => adicionar(ev.dataTransfer.files));
  $('#arquivos').addEventListener('change', (ev) => { adicionar(ev.target.files); ev.target.value = ''; });
  $('#modo').addEventListener('change', previa);

  function adicionar(lista) {
    camadaCar.clearLayers();
    for (const f of lista) {
      if (!arquivos.some((a) => a.name === f.name && a.size === f.size)) arquivos.push(f);
    }
    previa();
  }

  async function previa() {
    const ul = $('#lista-arquivos');
    $('#erro-consulta').textContent = '';
    if (!arquivos.length) { ul.innerHTML = ''; desenhar([], false); return; }
    ul.innerHTML = arquivos.map((a, i) => `<li><span>${esc(a.name)}</span><button class="link" data-tirar="${i}" type="button">tirar</button></li>`).join('');
    const fd = new FormData();
    arquivos.forEach((a) => fd.append('arquivos', a));
    fd.append('modo', $('#modo').value);
    try {
      const r = await api('/api/previa', { method: 'POST', body: fd });
      const itens = r.imoveis.map((im) => `<li><span>${esc(im.nome)}</span><span class="ha">${ha(im.area_ha)} ha</span></li>`);
      const avisos = r.avisos.filter((a) => a.includes('AVISO') || a.includes('aviso'))
        .map((a) => `<li class="erro">${esc(a.replace('[AVISO] ', ''))}</li>`);
      ul.innerHTML = itens.join('') + avisos.join('') +
        `<li><span class="dica">${r.imoveis.length} imóvel(is) para analisar</span><button class="link" data-tirar="todos" type="button">limpar</button></li>`;
      desenhar(r.imoveis, false);
    } catch (e) { $('#erro-consulta').textContent = e.message; }
  }
  $('#lista-arquivos').addEventListener('click', (ev) => {
    const t = ev.target.dataset.tirar;
    if (t == null) return;
    if (t === 'todos') arquivos = []; else arquivos.splice(+t, 1);
    previa();
  });

  // ---------------------------------------------------------------- rodar
  $('#form-consulta').addEventListener('submit', async (ev) => {
    ev.preventDefault();
    $('#erro-consulta').textContent = '';
    const fd = new FormData();
    arquivos.forEach((a) => fd.append('arquivos', a));
    fd.append('codigos', $('#codigos').value);
    fd.append('modo', $('#modo').value);
    fd.append('temas', [...document.querySelectorAll('#temas input:checked')].map((i) => i.value).join(','));
    if (PERFIS.length) fd.append('perfil', perfil);
    ['buffer', 'tol_pct', 'tol_ha'].forEach((k) => fd.append(k, $('#' + k).value || '0'));
    $('#rodar').disabled = true;
    camadaCar.clearLayers();
    try {
      const r = await api('/api/consultas', { method: 'POST', body: fd });
      $('#resultado').innerHTML = '';
      document.activeElement.blur(); // fecha o teclado do celular
      acompanhar(r.id);
    } catch (e) { $('#erro-consulta').textContent = e.message; $('#rodar').disabled = false; }
  });

  $('#cancelar').addEventListener('click', async () => {
    if (atual) { try { await api(`/api/consultas/${atual}/cancelar`, { method: 'POST' }); } catch (e) { /* já terminou */ } }
  });

  function acompanhar(id) {
    atual = id;
    clearTimeout(timer);
    $('#andamento').hidden = false;
    $('#andamento').scrollIntoView({ block: 'nearest' });
    passo();
  }

  async function passo() {
    clearTimeout(timer);
    let d;
    const id = atual;
    try { d = await api('/api/consultas/' + id); } catch (e) { timer = setTimeout(passo, 4000); return; }
    if (id !== atual) return;
    rodando = d.status === 'fila' || d.status === 'rodando';
    const st = { fila: 'Na fila', rodando: 'Consultando as bases...', pronto: 'Pronto', erro: 'Deu erro',
      cancelado: 'Cancelado' }[d.status] || d.status;
    $('#and-status').textContent = st;
    $('#and-barra').style.width = (d.progresso || 0) + '%';
    $('.barra').classList.toggle('indef', rodando && (d.progresso || 0) < 1);
    $('#cancelar').hidden = !rodando;
    $('#and-dica').hidden = !rodando;
    const pre = $('#and-log');
    const fim = pre.scrollTop + pre.clientHeight >= pre.scrollHeight - 10;
    pre.textContent = d.log || '';
    if (fim) pre.scrollTop = pre.scrollHeight;
    if (rodando) {
      mini(`${st} ${Math.round(d.progresso || 0)}%`);
      document.title = `${Math.round(d.progresso || 0)}% - Raio-X`;
      timer = setTimeout(passo, 2000);
      return;
    }
    document.title = 'SOLUM Raio-X';
    $('#rodar').disabled = false;
    if (d.status === 'erro') { $('#erro-consulta').textContent = d.erro || 'Erro na consulta'; mini('Deu erro na consulta'); }
    if (d.resumo) {
      if (navigator.vibrate && d.terminado && Date.now() / 1000 - d.terminado < 30) navigator.vibrate(200);
      mostrarResultado(d);
    }
  }
  // o celular congela a página com a tela bloqueada: ao voltar, atualiza na hora
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState !== 'visible') return;
    if (rodando) passo();
    if (vigia !== null) manterTelaAcesa();
  });

  // ---------------------------------------------------------------- resultado
  function urlArq(id, caminho) {
    return `/api/consultas/${id}/arquivos/` + caminho.split('/').map(encodeURIComponent).join('/');
  }

  let resultado = null;
  function selecionar(i) {
    if (!resultado) return;
    const im = resultado.resumo.imoveis[i];
    if (im && im.arquivos) carregarCamadas(resultado.id, im);
    folha('meio');
    abrirAba('nova');
    const c = document.getElementById('im-' + i);
    if (c) c.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  function mostrarResultado(d) {
    resultado = d;
    const r = d.resumo;
    const lote = r.imoveis.length > 1;
    // v1.9: finalidade da consulta (consultas antigas: "completo", como antes)
    const pf = perfilDe(r.perfil || (d.parametros || {}).perfil || 'completo');
    const secoes = pf ? pf.secoes : ['credito', 'valor', 'plano', 'confrontantes', 'onr'];
    const acaoPrincipal = pf ? pf.acao : 'relatorio';
    let h = `<div class="res-topo"><h2>${lote ? 'Lote de ' + r.imoveis.length + ' imóveis' : 'Resultado'} ${selo(r.cor_geral)}${ajuda('semaforo')}</h2>
      ${pf && pf.id !== 'completo' ? `<div class="res-fin">${esc(pf.icone)} ${esc(pf.nome)}</div>` : ''}
      <div class="acoes">${lote ? `<a class="btn peq" target="_blank" href="${urlArq(d.id, r.principal)}">Resumo do lote</a>` +
        (acaoPrincipal === 'planilha' ? `<a class="btn peq primario" href="${urlArq(d.id, 'RESUMO DO LOTE.csv')}">Planilha do lote</a>` : '') : ''}
      <a class="btn peq" href="${urlArq(d.id, 'raio-x.zip')}">Baixar tudo (ZIP)</a>
      ${incompleto(r) ? '<button class="btn peq" type="button" id="refazer" title="Alguma fonte não respondeu">Refazer a consulta</button>' : ''}</div></div>`;
    if (incompleto(r)) h += '<p class="dica">Alguma fonte do governo não respondeu (aparece em cinza). Toque em ' +
      '"Refazer a consulta" daqui a pouco: os mesmos arquivos e opções são usados.</p>';
    if (!r.imoveis.length) h += '<p class="vazio">Nenhum imóvel foi processado.</p>';
    // v1.13: achados em Impede, Condicional, Não verificado e Informativo (o servidor só reagrupa o resultado)
    const CLASSES_AC = [['impede', 'Impede'], ['condicional', 'Condicional'], ['nao_verificado', 'Não verificado'],
      ['informativo', 'Informativo']];
    const blocoAchados = (ac) => {
      if (!ac || !ac.contagem) return '';
      const chips = CLASSES_AC.map(([c, n]) => `<span class="ac-chip ac-${c}"><b>${ac.contagem[c] || 0}</b> ${n}</span>`).join('');
      const lista = CLASSES_AC.map(([c, n]) => ac.itens.filter((x) => x.classe === c)
        .map((x) => `<li class="ac-${c}"><b>${n} · ${esc(x.titulo)}:</b> ${esc(x.txt)}</li>`).join('')).join('');
      return `<div class="achados"><div class="ac-chips">${chips}${ajuda('achados')}</div>` +
        (lista ? `<details${ac.contagem.impede ? ' open' : ''}><summary>Ver o que foi achado</summary><ul>${lista}</ul></details>` : '') +
        '</div>';
    };
    // v1.13: "Mais detalhes" do cartão: divergência entre cadastros e protocolos de compradores com nome
    const maisDetalhes = (im) => {
      const dv = (im.divergencias || []).map((x) => `<li class="${x.flag ? 'dv-sim' : 'dv-nao'}"><b>${esc(x.titulo)}:</b> ` +
        `${esc(x.txt)}${x.flag ? `<div class="dica">Como corrigir: ${esc(x.corrigir)}` +
        (x.link ? ` <a href="${esc(x.link)}" target="_blank" rel="noopener">${esc(x.link_txt || 'abrir')}</a>` : '') + '</div>' : ''}</li>`).join('');
      const pr = ((im.veredito || {}).protocolos || []).map((x) => `<li><b>${esc(x.titulo)}</b> · ${esc(x.situacao || '')}: ` +
        `${esc(x.txt)}${(x.conferir || []).length ? '<div class="dica">Conferir fora do Raio-X: ' + x.conferir.map((c) =>
          c.link ? `<a href="${esc(c.link)}" target="_blank" rel="noopener">${esc(c.txt)}</a>` : esc(c.txt)).join(' · ') + '</div>' : ''}</li>`).join('');
      if (!dv && !pr) return '';
      const nDv = (im.divergencias || []).filter((x) => x.flag).length;
      return `<details class="mais-det"><summary>Mais detalhes${nDv ? ` (${nDv} divergência(s) entre cadastros)` : ''}</summary>` +
        (dv ? `<div class="md-tit">Divergência entre cadastros${ajuda('divergencia')}</div><ul class="md-lista">${dv}</ul>` : '') +
        (pr ? `<div class="md-tit">Protocolos de compradores</div><ul class="md-lista">${pr}</ul>` : '') + '</details>';
    };
    r.imoveis.forEach((im, i) => {
      const sems = TEMAS.map(([id, nome]) => {
        const s = im.semaforos[id];
        if (!s || (pf && pf.id !== 'completo' && s.titulo === 'Não consultado')) return '';
        return `<li><span class="bola cor-${s.cor}"></span><span><span class="tema">${esc(nome)}${ajuda(id)}:</span> ${esc(s.titulo)}</span></li>`;
      }).join('');
      const v = im.veredito;
      const nSem = TEMAS.filter(([id]) => im.semaforos[id] && im.semaforos[id].titulo !== 'Não consultado').length;
      // com a resposta da finalidade: os temas ficam recolhidos (menos a ler); sem ela (consulta antiga), como antes
      const blocoSems = v && pf && pf.id !== 'completo'
        ? `<details class="temas-res"><summary>Ver os ${nSem} temas consultados</summary><ul class="sems">${sems}</ul></details>`
        : `<ul class="sems">${sems}</ul>`;
      const resto = v ? im.pendencias.length - v.passos.length : 0;
      const resposta = v ? `<div class="resposta cor-b-${v.cor}"><div class="re-perg">${esc(v.pergunta)}</div>` +
        `<div class="re-txt">${esc(v.resposta)}</div>` +
        (v.passos.length ? `<div class="re-passos"><b>Próximos passos</b><ol>${v.passos.map((x) => `<li>${esc(x)}</li>`).join('')}</ol>` +
          (resto > 0 ? `<details><summary>+${resto} pendência(s)</summary><ol start="${v.passos.length + 1}">` +
            im.pendencias.slice(v.passos.length).map((x) => `<li>${esc(x)}</li>`).join('') + '</ol></details>' : '') + '</div>' : '') +
        '</div>' : '';
      // v1.12: "o que isso quer dizer para você", em palavras simples (Meu imóvel, Compra e venda, Completo)
      const expl = secoes.includes('explica') ? TEMAS.filter(([id]) => {
        const s = im.semaforos[id];
        return s && s.titulo !== 'Não consultado' && s.cor !== 'verde' && GLOSS[s.cor === 'cinza' ? 'nao_verificado' : id];
      }).map(([id, nome]) => {
        const s = im.semaforos[id], t = GLOSS[s.cor === 'cinza' ? 'nao_verificado' : id];
        return `<li><span class="bola cor-${s.cor}"></span><span><b>${esc(nome)}:</b> ${esc(t.por_que)}</span></li>`;
      }).join('') : '';
      const explica = expl ? `<details class="explica"${pf && pf.id === 'proprietario' ? ' open' : ''}>` +
        `<summary>O que isso quer dizer para você</summary><ul>${expl}</ul></details>` : '';
      const pend = v ? '' : im.pendencias.length
        ? `<details><summary>${im.pendencias.length} pendência(s)</summary><ol class="pend">${im.pendencias.map((p) => `<li>${esc(p)}</li>`).join('')}</ol></details>`
        : '<div class="sub">Nenhuma pendência nas fontes consultadas.</div>';
      const a = im.arquivos;
      // crédito: na finalidade "Crédito rural" a resposta já é o crédito; aparece junto em Compra e Completo
      const cr = secoes.includes('credito') && !(v && v.perfil === 'credito') ? im.credito : null;
      const credito = cr ? `<div class="credito cor-b-${cr.cor}"><b>Crédito rural: ${esc(cr.titulo)}</b>${esc(cr.resumo)}` +
        (cr.itens.some((x) => x.status === 'impede' || x.status === 'atencao') ? '<ul>' + cr.itens
          .filter((x) => x.status === 'impede' || x.status === 'atencao')
          .map((x) => `<li>${x.status === 'impede' ? '⛔' : '⚠️'} ${esc(x.titulo)}</li>`).join('') + '</ul>' : '') +
        (cr.porte ? `<div class="dica">${esc(cr.porte)}</div>` : '') + '</div>' : '';
      h += `<article class="cartao borda-${im.cor_geral}" id="im-${i}">
        <div class="cartao-topo"><h3 data-mapa="${i}">${esc(im.nome)}</h3>${selo(im.cor_geral)}</div>
        <div class="sub">${ha(im.area_ha)} ha · ${esc(im.arquivo || '')}</div>
        ${blocoAchados(im.achados)}
        ${im.validade ? `<div class="dica validade-app${im.validade.vencido ? ' vencido' : ''}">Válido até <b>${esc(im.validade.ate)}</b>` +
          `${im.validade.vencido ? ' (já passou: refaça a consulta)' : ' · as bases públicas mudam: é uma foto do dia da consulta'}${ajuda('validade')}</div>` : ''}
        ${im.mudancas && !im.mudancas.piorou && !im.mudancas.melhorou && !im.mudancas.itens.length
          ? '<div class="dica mudou-nada">🔄 Nada mudou desde a consulta anterior deste imóvel.</div>'
          : im.mudancas ? `<div class="mudou-cartao ${im.mudancas.piorou ? 'piorou' : im.mudancas.melhorou ? 'melhorou' : ''}">` +
          `<b>${esc(im.mudancas.resumo)}</b>${im.mudancas.itens.length ? '<ul>' + im.mudancas.itens.slice(0, 4)
            .map((x) => `<li>${esc(x)}</li>`).join('') + '</ul>' : ''}</div>` : ''}
        ${resposta}${explica}${blocoSems}${credito}${secoes.includes('valor') ? blocoValor(im.valor) : ''}${pend}${maisDetalhes(im)}
        ${botoes(d, im, i, acaoPrincipal)}</article>`;
    });
    // v1.13: o bloco padrão de limites, o mesmo texto do relatório e dos PDFs (vem do servidor)
    if (r.limites && r.limites.itens) h += `<div class="limites-app"><b>${esc(r.limites.titulo)}</b><ul>` +
      r.limites.itens.map((x) => `<li>${esc(x)}</li>`).join('') + '</ul></div>';
    $('#resultado').innerHTML = h;
    const bRef = $('#refazer');
    if (bRef) bRef.addEventListener('click', () => refazer(d.id, bRef));
    folha('meio');
    desenhar(r.imoveis, true);
    if (r.imoveis.length === 1) carregarCamadas(d.id, r.imoveis[0]);
    const um = r.imoveis[0];
    mini(r.imoveis.length ? `${selo(r.cor_geral)}${esc(lote ? 'Lote de ' + r.imoveis.length + ' imóveis' : um.nome)}` +
      (lote ? '' : ` · ${ha(um.area_ha)} ha`) : 'Nenhum imóvel processado');
    $('#resultado').scrollIntoView({ behavior: 'smooth', block: 'start' });
    $('#resultado').querySelectorAll('[data-orc]').forEach((b) => b.addEventListener('click', () => abrirOrcamento(d, +b.dataset.orc)));
    $('#resultado').querySelectorAll('[data-comp]').forEach((b) => b.addEventListener('click', () => abrirCompartilhar(d, +b.dataset.comp)));
    $('#resultado').querySelectorAll('[data-prod]').forEach((b) => b.addEventListener('click', () => abrirProdutividade(d, +b.dataset.prod)));
    $('#resultado').querySelectorAll('[data-mapa]').forEach((el) => el.addEventListener('click', () => {
      const i = +el.dataset.mapa, im = r.imoveis[i];
      if (im.arquivos) carregarCamadas(d.id, im);
      folha('mini');
      if (im._camada) enquadrar(im._camada.getBounds(), 17, 'mini');
    }));
  }

  // v1.9: um botão principal por finalidade; o resto fica em "Mais opções"
  function botoes(d, im, i, principal) {
    const a = im.arquivos;
    const pdf = urlArq(d.id, a.pdf || a.html.replace(/\.html$/, '.pdf'));
    // v1.12: resumo de 1 página em palavras simples (feito na hora pelo servidor)
    const resumo = urlArq(d.id, (a.pdf || a.html.replace(/\.html$/, '.pdf')).replace(/\.pdf$/, ' - resumo.pdf'));
    const def = {
      resumo: (c) => `<a class="btn peq ${c}" href="${resumo}" download title="A resposta, as cores e o que isso quer dizer, em 1 página">Resumo (1 página)</a>`,
      relatorio: (c) => `<a class="btn peq ${c}" target="_blank" href="${urlArq(d.id, a.html)}">Abrir relatório</a>`,
      pdf: (c) => `<a class="btn peq ${c}" href="${pdf}" download>Baixar PDF</a>`,
      orcamento: (c) => `<button class="btn peq ${c}" type="button" data-orc="${i}">Orçamento e proposta</button>`,
      whatsapp: (c) => `<a class="btn peq whats ${c}" target="_blank" rel="noopener" href="${whatsResumo(im, d)}">Mandar no WhatsApp</a>`,
      planilha: (c) => `<a class="btn peq ${c}" href="${urlArq(d.id, a.csv)}">Planilha (CSV)</a>`,
      liberar: (c) => `<button class="btn peq ${c}" type="button" data-comp="${i}" title="Link só de leitura, com prazo, para o banco ou o comprador">🔗 Liberar para banco ou comprador</button>`,
    };
    const prin = def[principal] ? principal : 'relatorio';
    const leigo = prin === 'whatsapp'; // Meu imóvel: o resumo de 1 página fica à vista
    const outros = ['liberar', 'resumo', 'relatorio', 'pdf', 'orcamento', 'whatsapp', 'planilha']
      .filter((k) => k !== prin && !(leigo && k === 'resumo'));
    return `<div class="acoes">${def[prin]('primario')}${leigo ? def.resumo('') : ''}
        <button class="btn peq" type="button" data-mapa="${i}">Ver no mapa</button>
        <button class="btn peq" type="button" data-prod="${i}">📈 Produtividade</button></div>
      <details class="baixar"><summary>Mais opções</summary><div class="acoes">${outros.map((k) => def[k]('')).join('')}
        <a class="btn peq" href="${urlArq(d.id, a.kml)}">KML</a>
        <a class="btn peq" href="${urlArq(d.id, a.geojson)}">GeoJSON</a></div></details>`;
  }

  // v1.10: módulo Produtividade. Parte do imóvel da consulta; a cultura escolhida fica guardada no aparelho.
  let prod = null;
  let prodTimer = null;
  const COR_PROD = { verde: 'verde', amarelo: 'amarelo', vermelho: 'vermelho', cinza: 'cinza' };
  function abrirProdutividade(d, i) {
    const im = d.resumo.imoveis[i];
    prod = { id: d.id, i };
    clearTimeout(prodTimer);
    $('#prod').hidden = false;
    $('#prod-erro').textContent = '';
    $('#prod-resultado').innerHTML = '';
    $('#prod-andamento').hidden = true;
    $('#prod-rodar').disabled = false;
    $('#prod-imovel').textContent = `${im.nome} · ${ha(im.area_ha)} ha · Raio-X nº ${d.id}`;
    try { const c = localStorage.getItem('raiox_prod_cultura'); if (c) $('#prod-cultura').value = c; } catch (e) { /* ok */ }
  }
  $('#prod-fechar').addEventListener('click', () => { $('#prod').hidden = true; clearTimeout(prodTimer); });
  $('#prod-rodar').addEventListener('click', async () => {
    if (!prod) return;
    $('#prod-erro').textContent = '';
    $('#prod-resultado').innerHTML = '';
    const cultura = $('#prod-cultura').value;
    try { localStorage.setItem('raiox_prod_cultura', cultura); } catch (e) { /* ok */ }
    $('#prod-rodar').disabled = true;
    try {
      const r = await postJson('/api/produtividade', { consulta: prod.id, i: prod.i, cultura, anos: +$('#prod-anos').value,
        plantio: $('#prod-plantio').value || null, colheita: $('#prod-colheita').value || null,
        area_financiada: $('#prod-financiada').value || null });
      prod.pid = r.id;
      $('#prod-andamento').hidden = false;
      $('#prod-andamento').textContent = 'Lendo as imagens de satélite do imóvel...';
      acompanharProd();
    } catch (e) { $('#prod-erro').textContent = e.message; $('#prod-rodar').disabled = false; }
  });
  async function acompanharProd() {
    clearTimeout(prodTimer);
    if (!prod || !prod.pid || $('#prod').hidden) return;
    let st;
    try { st = await api('/api/produtividade/' + prod.pid); } catch (e) { prodTimer = setTimeout(acompanharProd, 4000); return; }
    if (st.status === 'rodando') {
      const ult = (st.log || '').split('\n').filter(Boolean).pop();
      $('#prod-andamento').textContent = ult || 'Lendo as imagens de satélite do imóvel...';
      prodTimer = setTimeout(acompanharProd, 2500);
      return;
    }
    $('#prod-andamento').hidden = true;
    $('#prod-rodar').disabled = false;
    if (st.status !== 'pronto') { $('#prod-erro').textContent = st.erro || 'A análise não terminou.'; return; }
    const v = st.veredito, q = st.qualidade, pn = st.painel || {};
    $('#prod-resultado').innerHTML = `<div class="resposta cor-b-${COR_PROD[v.cor] || 'cinza'}"><div class="re-perg">${esc(v.pergunta)}</div>` +
      `<div class="re-txt">${esc(v.resposta)}</div><div class="dica">${q.usadas} imagens limpas de ${q.datas} datas · ` +
      `maior intervalo sem imagem: ${q.maior_intervalo_dias} dias</div></div>` +
      prodPainel(pn) +
      `<div class="acoes"><a class="btn peq primario" target="_blank" href="${urlArq(prod.id, st.arquivos.html)}">Abrir o relatório com o gráfico</a>` +
      `<a class="btn peq" href="${urlArq(prod.id, st.arquivos.csv)}">Série (CSV)</a></div>`;
  }

  // v1.14: quadro do módulo Produtividade (linha do tempo, marcos, cultura, área, clima, estimativa)
  const PROD_SIT = { usada: ['#1e8e3e', 'imagem limpa usada'], nublada: ['#9aa3ad', 'nublada'],
    sem_dado: ['#e8a200', 'sem dado'] };
  const prodDia = (s) => { const [a, m, d] = String(s).slice(0, 10).split('-').map(Number); return Date.UTC(a, m - 1, d); };
  const prodBr = (s) => s ? String(s).slice(0, 10).split('-').reverse().join('/') : '-';
  function prodFaixa(pn) {
    // uma marca por data (cor = situação); o título mostra a data ao passar o mouse
    const d0 = prodDia(pn.inicio), tot = Math.max(prodDia(pn.fim) - d0, 1);
    const trilhas = [['Imagens', (pn.linha_tempo || []).map((x) => [x.d, (PROD_SIT[x.s] || PROD_SIT.sem_dado)[0], `${prodBr(x.d)}: ${x.m}`])]];
    (pn.trilhas || []).forEach((t) => trilhas.push([t.nome, t.marcas.map((x) => [x.d, x.c, `${prodBr(x.d)}: ${x.m}`])]));
    const W = 1000, alt = 16, passo = 22, larg = Math.max(2, Math.min(8, 0.8 * 5 * 86400000 * W / tot));
    let svg = `<svg class="prod-faixa" style="height:${passo * trilhas.length}px" viewBox="0 0 ${W} ${passo * trilhas.length}" preserveAspectRatio="none" role="img" aria-label="Linha do tempo das imagens">`;
    trilhas.forEach(([, marcas], k) => {
      svg += `<rect x="0" y="${k * passo}" width="${W}" height="${alt}" fill="#f1f3f5"/>`;
      marcas.forEach(([d, c, t]) => {
        const x = W * (prodDia(d) - d0) / tot;
        if (x >= 0 && x <= W) svg += `<rect x="${(x - larg / 2).toFixed(1)}" y="${k * passo}" width="${larg.toFixed(1)}" height="${alt}" fill="${c}"><title>${esc(t)}</title></rect>`;
      });
    });
    svg += '</svg>';
    const nomes = trilhas.length > 1 ? `<div class="prod-trilhas">${trilhas.map(([n]) => `<span>${esc(n)}</span>`).join('')}</div>` : '';
    const leg = Object.values(PROD_SIT).map(([c, t]) => `<span><i style="background:${c}"></i>${esc(t)}</span>`).join('') +
      (pn.trilhas || []).map((t) => (t.legenda || []).map(([c, l]) => `<span><i style="background:${c}"></i>${esc(l)}</span>`).join('')).join('');
    const lr = pn.linha_resumo || {};
    return `<div class="prod-bloco"><b>Linha do tempo das imagens</b><div class="prod-faixa-caixa">${nomes}<div class="prod-faixa-svg">${svg}` +
      `<div class="prod-eixo"><span>${prodBr(pn.inicio)}</span><span>${prodBr(pn.fim)}</span></div></div></div>` +
      `<div class="prod-leg">${leg}</div><div class="dica">${lr.usada || 0} usada(s), ${lr.nublada || 0} nublada(s), ${lr.sem_dado || 0} sem dado. ` +
      'Marca cinza é nuvem, não lavoura fraca.</div></div>';
  }
  const PROD_MARCO = { ok: '✓', previsto: '…', atrasado: '!', nao_detectado: '?' };
  function prodMarcos(pn) {
    if (!pn.marcos || !pn.marcos.length) return '';
    const aj = window.raioxAjuda ? window.raioxAjuda('marcos_safra') : '';
    return `<div class="prod-bloco"><b>Marcos da safra${aj}</b><ul class="prod-marcos">` + pn.marcos.map((m) =>
      `<li class="pm-${esc(m.status)}"><span class="pm-ic" aria-hidden="true">${PROD_MARCO[m.status] || '?'}</span>` +
      `<span class="pm-txt"><b>${esc(m.nome)}</b> <span class="pm-st">${esc(m.rotulo)}` +
      `${m.data ? ' · ' + prodBr(m.data) + (m.data_tipo === 'prevista' ? ' (prevista)' : '') : ''}</span>` +
      `<span class="dica">${esc(m.txt)}</span></span></li>`).join('') + '</ul></div>';
  }
  const PROD_COMP = { bate: 'verde', nao_bate: 'amarelo', inconclusivo: 'cinza' };
  function prodCultura(pn) {
    const c = pn.cultura;
    if (!c) return '';
    const aj = window.raioxAjuda ? window.raioxAjuda('cultura_confirmada') : '';
    return `<div class="prod-bloco"><b>A cultura bate com o satélite?${aj}</b>` +
      `<div class="prod-linha"><span class="prod-tag cor-b-${PROD_COMP[c.comparacao] || 'cinza'}">${esc(c.comparacao_txt)}</span> ` +
      `parece <b>${esc(c.classe_nome.toLowerCase())}</b> (confiança ${esc(c.confianca === 'media' ? 'média' : c.confianca)})</div>` +
      `<div class="dica">${esc(c.txt)}</div></div>`;
  }
  function prodArea(pn) {
    const a = pn.area;
    if (!a) return '';
    const aj = window.raioxAjuda ? window.raioxAjuda('area_cultivada') : '';
    if (a.status !== 'ok') return `<div class="prod-bloco"><b>Área cultivada na safra${aj}</b><div class="dica">Não verificado: ${esc(a.motivo || '')}.</div></div>`;
    const f = a.financiada;
    const comp = f ? `Financiada: <b>${ha(f.financiada_ha, 1)} ha</b> · com lavoura: <b>${ha(f.cultivada_ha, 1)} ha</b> (${f.diferenca_pct > 0 ? '+' : ''}${ha(f.diferenca_pct, 0)}%)` +
      (f.situacao === 'bate' ? '' : '. <b>Conferir</b>: menor que a financiada.')
      : `Com sinal de lavoura: <b>${ha(a.cultivada_ha, 1)} ha</b> (${ha(a.cultivada_pct, 0)}% de ${ha(a.area_imovel_ha, 1)} ha)`;
    return `<div class="prod-bloco"><b>Área cultivada na safra${aj}</b><div class="prod-area">` +
      `<img src="data:image/png;base64,${a.png}" alt="Mapa da área com sinal de lavoura">` +
      `<div><div>${comp}</div><ul class="prod-classes">` + a.classes.filter((c) => c.pixels).map((c) =>
        `<li><i style="background:${esc(c.cor)}"></i>${esc(c.nome)}: ${ha(c.ha, 1)} ha (${ha(c.pct, 0)}%)</li>`).join('') +
      '</ul></div></div></div>';
  }
  function prodRadar(pn) {
    const r = pn.radar;
    if (!r) return '';
    const aj = window.raioxAjuda ? window.raioxAjuda('radar') : '';
    const corpo = r.status !== 'ok' ? `Radar não usado: ${esc(r.motivo || 'sem dados')}.` :
      (r.eventos.length ? r.eventos.map((x) => `${prodBr(x.data)}: ${esc(x.txt)}.`).join('<br>') :
        `${r.lidas} passagem(ns) de radar lida(s); nenhuma queda forte nos meses nublados.`);
    return `<div class="prod-bloco"><b>Radar nos meses nublados${aj}</b><div class="dica">${corpo} ` +
      'O radar é só um sinal de apoio: chuva e umidade também mexem nele.</div></div>';
  }
  function prodClima(pn) {
    if (!pn.clima && !pn.zarc) return '';
    const ok = !!window.raioxAjuda;
    return `<div class="prod-bloco"><b>Chuva, veranico${ok ? window.raioxAjuda('veranico') : ''} e ZARC${ok ? window.raioxAjuda('zarc') : ''}</b>` +
      (pn.clima ? `<div class="dica">${esc(pn.clima)}</div>` : '') +
      (pn.zarc ? `<div class="dica"><b>ZARC:</b> ${esc(pn.zarc)}</div>` : '') + '</div>';
  }
  function prodEstimativa(pn) {
    const es = pn.estimativa;
    if (!es) return '';
    const aj = window.raioxAjuda ? window.raioxAjuda('estimativa_faixa') : '';
    if (es.status !== 'ok') return `<div class="prod-bloco"><b>Estimativa de produtividade${aj}</b><div class="dica">Sem estimativa: ${esc(es.motivo || '')}.</div></div>`;
    return `<div class="prod-bloco"><b>Estimativa de produtividade${aj}</b><div class="prod-estim">${esc(es.txt.charAt(0).toUpperCase() + es.txt.slice(1))}</div>` +
      `<div class="dica">Confiança ${esc(es.confianca === 'media' ? 'média' : es.confianca)}. ${esc(es.como.charAt(0).toUpperCase() + es.como.slice(1))}.</div>` +
      `<ul class="prod-caveats">${(es.caveats || []).map((c) => `<li>${esc(c)}</li>`).join('')}</ul></div>`;
  }
  function prodPainel(pn) {
    if (!pn || !pn.inicio) return '';
    return prodFaixa(pn) + prodMarcos(pn) + prodCultura(pn) + prodArea(pn) + prodRadar(pn) + prodClima(pn) + prodEstimativa(pn);
  }

  // v1.8: valor da terra nua pelo módulo VALOR TERRA
  const reais = (v) => v == null ? '-' : 'R$ ' + Number(v).toLocaleString('pt-BR', { maximumFractionDigits: 0 });
  function blocoValor(v) {
    if (!v) return '';
    if (v.status !== 'ok') return `<div class="valor-cartao fora">${esc(v.msg || '')}</div>`;
    return `<div class="valor-cartao"><b>💰 Terra nua estimada: ${reais(v.vtn_total)}</b>` +
      `<span>${reais(v.vtn_ha_medio)}/ha · VALOR TERRA ${esc(v.data_ref || '')}</span>` +
      `<a href="${esc(v.link)}" target="_blank" rel="noopener">Abrir no VALOR TERRA ↗</a></div>`;
  }
  // alguma fonte não respondeu (tema cinza que foi consultado)
  const incompleto = (r) => r.imoveis.some((im) => Object.values(im.semaforos).some((s) => s.cor === 'cinza' &&
    s.titulo !== 'Não consultado'));
  async function refazer(id, botao) {
    if (botao) botao.disabled = true;
    try {
      const r = await api(`/api/consultas/${id}/refazer`, { method: 'POST' });
      abrirAba('nova');
      $('#resultado').innerHTML = '';
      acompanhar(r.id);
    } catch (e) { $('#erro-consulta').textContent = e.message; if (botao) botao.disabled = false; }
  }
  // resumo em texto para mandar ao cliente pelo WhatsApp
  function whatsResumo(im, d) {
    const linhas = [`*Raio-X do imóvel: ${im.nome}*`, `${ha(im.area_ha)} ha${im.municipios && im.municipios.length ?
      ' · ' + im.municipios.join(', ') : ''}`, `Situação geral: *${COR_TXT[im.cor_geral]}*`, ''];
    if (im.veredito) linhas.push(`*${im.veredito.pergunta}* ${im.veredito.resposta}`, '');
    const ic = { verde: '🟢', amarelo: '🟡', vermelho: '🔴', cinza: '⚪' };
    TEMAS.forEach(([id, nome]) => {
      const s = im.semaforos[id];
      if (s && s.titulo !== 'Não consultado') linhas.push(`${ic[s.cor] || '⚪'} ${nome}: ${s.titulo}`);
    });
    if (im.credito) linhas.push('', `${ic[im.credito.cor] || '⚪'} *Crédito rural:* ${im.credito.titulo}`);
    // no WhatsApp, sem o detalhe técnico "(comparação parcial: ...)", que fica no relatório
    if (im.mudancas) linhas.push('', `🔄 ${im.mudancas.resumo.replace(/ \(comparação parcial[^]*$/, '')}`);
    if (im.valor && im.valor.status === 'ok') linhas.push('', `💰 Terra nua estimada: ${reais(im.valor.vtn_total)} (VALOR TERRA, ${im.valor.data_ref || ''})`);
    if (im.pendencias.length) {
      linhas.push('', '*Próximos passos:*');
      im.pendencias.slice(0, 6).forEach((p, k) => linhas.push(`${k + 1}. ${p}`));
      if (im.pendencias.length > 6) linhas.push(`(+${im.pendencias.length - 6} no relatório)`);
    }
    linhas.push('', `Consulta nº ${d.id} em bases públicas (SICAR, INCRA, IBAMA, INPE, ANA). Não substitui certidões.`);
    if (im.codigo) linhas.push(`Código de verificação: ${im.codigo}`);
    return 'https://wa.me/?text=' + encodeURIComponent(linhas.join('\n'));
  }

  // ---------------------------------------------------------------- histórico
  let historico = [];
  const semAcento = (t) => String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  async function carregarHistorico() {
    try { historico = await api('/api/consultas'); } catch (e) { return; }
    mostrarHistorico();
  }
  function mostrarHistorico() {
    const q = semAcento($('#hist-busca').value).trim(), cor = $('#hist-cor').value;
    const lista = historico.filter((c) => (!q || semAcento(c.titulo + ' ' + c.id).includes(q)) &&
      (!cor || (c.status === 'pronto' && c.cor_geral === cor)));
    $('#historico').innerHTML = lista.length ? lista.map((c) => `<li data-id="${c.id}">
        <span class="t">${esc(c.titulo || c.id)}</span>${c.status === 'pronto' ? selo(c.cor_geral) : `<span class="d">${esc(c.status)}</span>`}
        <span class="d">${data(c.criado)}${c.n_imoveis ? ' · ' + c.n_imoveis + ' imóvel(is)' : ''}${c.convidado && !app.classList.contains('convidado') ? ' · <b class="conv">convidado</b>' : ''}</span></li>`).join('')
      : `<li class="vazio">${historico.length ? 'Nada com esse filtro.' : 'Nenhuma consulta ainda.'}</li>`;
  }
  $('#hist-busca').addEventListener('input', mostrarHistorico);
  $('#hist-cor').addEventListener('change', mostrarHistorico);
  $('#historico').addEventListener('click', (ev) => {
    const li = ev.target.closest('li[data-id]');
    if (!li) return;
    abrirAba('nova');
    $('#resultado').innerHTML = '';
    acompanhar(li.dataset.id);
  });

  // ---------------------------------------------------------------- v1.7: tabela de preços, marca do técnico e proposta
  const brl = (v) => v == null || v === '' || isNaN(v) ? 'a combinar'
    : 'R$ ' + Number(v).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const numBr = (t) => { const s = String(t == null ? '' : t).trim().replace(/\s|R\$/g, ''); if (!s) return null;
    // formato brasileiro: "3.500" é três mil e quinhentos; "3.500,50" e "3500,5" também valem
    const br = s.includes(',') || /^\d{1,3}(\.\d{3})+$/.test(s);
    const n = Number(br ? s.replace(/\./g, '').replace(',', '.') : s); return isNaN(n) || n < 0 ? null : n; };
  const fmtNum = (v) => v == null ? '' : String(v).replace('.', ',');
  let CATALOGO = [];
  async function carregarPrecos() {
    let r;
    try { r = await api('/api/servicos'); } catch (e) { return; }
    CATALOGO = r.catalogo;
    const pr = r.precos || {};
    $('#tabela-precos').innerHTML = CATALOGO.map((c) => {
      const p = pr[c.id] || {}, un = p.unidade || c.unidade;
      return `<div class="preco-linha" data-sid="${c.id}"><div class="preco-nome"><b>${esc(c.nome)}</b>` +
        `<span class="dica">${esc(c.descricao)}</span></div>` +
        `<input class="p-valor" inputmode="decimal" placeholder="R$" value="${esc(fmtNum(p.valor))}" aria-label="Valor">` +
        `<select class="p-unid" aria-label="Unidade"><option value="fixo"${un === 'fixo' ? ' selected' : ''}>por serviço</option>` +
        `<option value="ha"${un === 'ha' ? ' selected' : ''}>por hectare</option></select>` +
        `<input class="p-min" inputmode="decimal" placeholder="mínimo" value="${esc(fmtNum(p.minimo))}" aria-label="Mínimo"${un === 'ha' ? '' : ' hidden'}>` +
        `<input class="p-prazo" placeholder="${esc(c.prazo)}" value="${esc(p.prazo || '')}" aria-label="Prazo"></div>`;
    }).join('');
  }
  $('#tabela-precos').addEventListener('change', (ev) => {
    if (ev.target.classList.contains('p-unid')) ev.target.parentNode.querySelector('.p-min').hidden = ev.target.value !== 'ha';
  });
  $('#precos-salvar').addEventListener('click', async () => {
    const precos = {};
    document.querySelectorAll('#tabela-precos .preco-linha').forEach((l) => {
      precos[l.dataset.sid] = { valor: numBr(l.querySelector('.p-valor').value), unidade: l.querySelector('.p-unid').value,
        minimo: numBr(l.querySelector('.p-min').value), prazo: l.querySelector('.p-prazo').value };
    });
    try { await postJson('/api/ajustes', { precos }); $('#precos-ok').textContent = 'Preços salvos: valem nas próximas propostas.'; }
    catch (e) { $('#precos-ok').textContent = e.message; }
  });
  function mostrarLogo(tem) {
    $('#aj-logo-img').hidden = !tem;
    $('#aj-logo-tirar').hidden = !tem;
    if (tem) $('#aj-logo-img').src = '/api/ajustes/logo?t=' + Date.now();
  }
  $('#aj-logo').addEventListener('change', async (ev) => {
    const f = ev.target.files[0];
    ev.target.value = '';
    if (!f) return;
    const fd = new FormData();
    fd.append('arquivo', f);
    try { await api('/api/ajustes/logo', { method: 'POST', body: fd }); mostrarLogo(true);
      $('#aj-marca-ok').textContent = 'Logo salvo: sai nos próximos relatórios e propostas.'; }
    catch (e) { $('#aj-marca-ok').textContent = e.message; }
  });
  $('#aj-logo-tirar').addEventListener('click', async () => {
    try { await api('/api/ajustes/logo', { method: 'DELETE' }); mostrarLogo(false); } catch (e) { /* já não tinha */ }
  });
  $('#aj-endereco').addEventListener('change', async (ev) => {
    try { await postJson('/api/ajustes', { endereco_publico: ev.target.value.trim() });
      $('#aj-marca-ok').textContent = ev.target.value.trim() ? 'Endereço salvo: os próximos relatórios saem com QR code.' : ''; }
    catch (e) { $('#aj-marca-ok').textContent = e.message; }
  });

  $('#aj-validade').addEventListener('change', async (ev) => {
    try { const a = await postJson('/api/ajustes', { validade_dias: ev.target.value.trim() });
      ev.target.value = a.validade_dias;
      $('#aj-validade-ok').textContent = `Salvo: os próximos relatórios valem por ${a.validade_dias} dias.`; }
    catch (e) { $('#aj-validade-ok').textContent = e.message; }
  });

  let orc = null; // { id, i, plano }
  async function abrirOrcamento(d, i) {
    $('#orc-erro').textContent = '';
    $('#orc').hidden = false;
    $('#orc-itens').innerHTML = '<p class="dica">Montando o plano de ação...</p>';
    let pl;
    try { pl = await api(`/api/consultas/${d.id}/plano?i=${i}`); } catch (e) { $('#orc-itens').innerHTML = ''; $('#orc-erro').textContent = e.message; return; }
    orc = { id: d.id, i, plano: pl };
    $('#orc-imovel').textContent = `${pl.nome} · ${ha(pl.area_ha)} ha · Raio-X nº ${d.id} · código ${pl.codigo}`;
    $('#orc-refazer').innerHTML = pl.refazer.length ? '⚠️ Alguma fonte não respondeu: refaça a consulta antes de fechar o orçamento.' : '';
    $('#orc-itens').innerHTML = pl.itens.map((it, k) => `<div class="orc-item">` +
      `<label><input type="checkbox" data-k="${k}"${it.opcional ? '' : ' checked'}><span><b>${esc(it.nome)}</b>` +
      `${it.opcional ? ' <span class="dica">(opcional)</span>' : ''}<br><span class="dica">${esc(it.motivos[0] || it.descricao)}</span></span></label>` +
      `<input class="o-valor" data-k="${k}" inputmode="decimal" placeholder="a combinar" value="${it.valor == null ? '' : esc(fmtNum(it.valor))}" aria-label="Valor">` +
      `<input class="o-prazo" data-k="${k}" value="${esc(it.prazo)}" aria-label="Prazo"></div>`).join('') ||
      '<p class="dica">Nenhum serviço necessário pelas fontes consultadas.</p>';
    const semPreco = pl.itens.every((it) => it.valor == null);
    $('#orc-dica').textContent = app.classList.contains('convidado') ? 'Preencha os valores de cada serviço.'
      : semPreco ? 'Dica: preencha sua tabela em Opções > "Seus serviços e preços" e os valores entram sozinhos.' : '';
    try { $('#orc-cond').value = localStorage.getItem('raiox_orc_cond') || ''; } catch (e) { /* ok */ }
    somarOrc();
  }
  function itensOrc() {
    return [...document.querySelectorAll('#orc-itens input[type=checkbox]:checked')].map((c) => {
      const k = c.dataset.k;
      return { id: orc.plano.itens[k].id, valor: numBr(document.querySelector(`.o-valor[data-k="${k}"]`).value),
        prazo: document.querySelector(`.o-prazo[data-k="${k}"]`).value };
    });
  }
  function somarOrc() {
    if (!orc) return;
    const its = itensOrc(), comb = its.filter((x) => x.valor == null).length;
    $('#orc-total').textContent = brl(its.reduce((t, x) => t + (x.valor || 0), 0)) + (comb ? ` + ${comb} a combinar` : '');
  }
  $('#orc-itens').addEventListener('input', somarOrc);
  $('#orc-itens').addEventListener('change', somarOrc);
  $('#orc-fechar').addEventListener('click', () => { $('#orc').hidden = true; });
  $('#orc').addEventListener('click', (ev) => { if (ev.target.id === 'orc') $('#orc').hidden = true; });
  function corpoOrc(formato) {
    try { localStorage.setItem('raiox_orc_cond', $('#orc-cond').value); } catch (e) { /* ok */ }
    return { i: orc.i, itens: itensOrc(), cliente: $('#orc-cliente').value, validade_dias: +$('#orc-validade').value || 15,
      condicoes: $('#orc-cond').value, formato };
  }
  $('#orc-pdf').addEventListener('click', async () => {
    $('#orc-erro').textContent = '';
    const b = $('#orc-pdf');
    b.disabled = true;
    try {
      const r = await fetch(`/api/consultas/${orc.id}/proposta`, { method: 'POST', credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(corpoOrc('pdf')) });
      if (!r.ok) throw new Error((await r.json().catch(() => ({}))).erro || 'Erro ' + r.status);
      const url = URL.createObjectURL(await r.blob());
      const a = document.createElement('a');
      a.href = url;
      a.download = `PROPOSTA ${orc.plano.nome}.pdf`;
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 30000);
    } catch (e) { $('#orc-erro').textContent = e.message; }
    b.disabled = false;
  });
  $('#orc-whats').addEventListener('click', async () => {
    $('#orc-erro').textContent = '';
    const janela = window.open('', '_blank'); // abre já no toque (o navegador bloqueia janela aberta depois)
    try {
      const r = await postJson(`/api/consultas/${orc.id}/proposta`, corpoOrc('texto'));
      const url = 'https://wa.me/?text=' + encodeURIComponent(r.texto);
      if (janela) janela.location = url; else location.href = url;
    } catch (e) { if (janela) janela.close(); $('#orc-erro').textContent = e.message; }
  });

  // ---------------------------------------------------------------- v1.16: liberar o relatório (link só de leitura)
  let comp = null; // { id, i, nome }
  const SIT_COMP = { ativo: 'ativo', vencido: 'vencido', cancelado: 'cancelado' };
  async function abrirCompartilhar(d, i) {
    const im = d.resumo.imoveis[i];
    comp = { id: d.id, i, nome: im.nome };
    $('#comp').hidden = false;
    $('#comp-erro').textContent = '';
    $('#comp-novo').hidden = true;
    $('#comp-imovel').textContent = `${im.nome} · ${ha(im.area_ha)} ha · Raio-X nº ${d.id}`;
    // padrão: até o fim da validade do relatório (o link não deve durar mais que a leitura das bases)
    const m = String((im.validade && im.validade.ate) || '').match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
    const resta = m ? Math.ceil((new Date(+m[3], +m[2] - 1, +m[1], 23, 59) - Date.now()) / 86400000) : 30;
    $('#comp-dias').value = Math.max(1, Math.min(90, resta));
    listarComp();
  }
  async function listarComp() {
    const ul = $('#comp-lista');
    let ls = [];
    try { ls = (await api(`/api/consultas/${comp.id}/compartilhamentos`)).filter((x) => x.imovel === comp.i); }
    catch (e) { ul.innerHTML = `<li class="erro">${esc(e.message)}</li>`; return; }
    ul.innerHTML = ls.length ? ls.map((x) => `<li class="comp-${SIT_COMP[x.situacao] || 'vencido'}"><div>` +
      `<b>${esc(x.para || 'Sem nome')}</b> <span class="comp-sit">${esc(x.situacao)}</span><br>` +
      `<span class="dica">${x.situacao === 'ativo' ? 'até ' + esc(x.expira_txt) : ''}` +
      ` · aberto ${x.acessos} vez(es)${x.ultimo_acesso ? ', a última em ' + esc(data(x.ultimo_acesso)) : ''}</span></div>` +
      (x.situacao === 'ativo' ? `<div class="acoes"><button class="link" type="button" data-comp-copiar="${esc(x.url)}">copiar</button>` +
        `<button class="link" type="button" data-comp-cancelar="${esc(x.id)}">cancelar</button></div>` : '') + '</li>').join('')
      : '<li class="dica">Nenhum link ainda.</li>';
  }
  function copiar(txt, onde) {
    const ok = () => { onde.textContent = 'Link copiado.'; };
    if (navigator.clipboard) navigator.clipboard.writeText(txt).then(ok, () => { $('#comp-url').select(); });
    else { $('#comp-url').select(); }
  }
  $('#comp-criar').addEventListener('click', async () => {
    $('#comp-erro').textContent = '';
    const b = $('#comp-criar');
    b.disabled = true;
    try {
      const x = await postJson(`/api/consultas/${comp.id}/compartilhar`,
        { i: comp.i, para: $('#comp-para').value, dias: +$('#comp-dias').value || 30 });
      $('#comp-novo').hidden = false;
      $('#comp-url').value = x.url;
      const txt = `Relatório SOLUM Raio-X de ${comp.nome}${x.para ? ' para ' + x.para : ''}, válido até ${x.expira_txt}: ${x.url}`;
      $('#comp-whats').href = 'https://wa.me/?text=' + encodeURIComponent(txt);
      $('#comp-aviso').textContent = /\/\/(localhost|127\.|192\.168\.|10\.)/.test(x.url)
        ? 'Atenção: este endereço só abre na sua rede. Para mandar a quem está fora, informe o endereço público em Minha conta.'
        : `Válido até ${x.expira_txt}. Qualquer pessoa com o link abre o relatório até lá.`;
      listarComp();
    } catch (e) { $('#comp-erro').textContent = e.message; }
    b.disabled = false;
  });
  $('#comp-copiar').addEventListener('click', () => copiar($('#comp-url').value, $('#comp-aviso')));
  $('#comp-lista').addEventListener('click', async (ev) => {
    const c = ev.target.dataset.compCopiar, k = ev.target.dataset.compCancelar;
    if (c) copiar(c, $('#comp-erro'));
    if (k) {
      try { await postJson(`/api/compartilhamentos/${encodeURIComponent(k)}/cancelar`, {}); listarComp(); }
      catch (e) { $('#comp-erro').textContent = e.message; }
    }
  });
  $('#comp-fechar').addEventListener('click', () => { $('#comp').hidden = true; });
  $('#comp').addEventListener('click', (ev) => { if (ev.target.id === 'comp') $('#comp').hidden = true; });

  // ---------------------------------------------------------------- v1.8: bases dos órgãos estaduais
  const NOME_UF = { AC: 'Acre', AL: 'Alagoas', AM: 'Amazonas', AP: 'Amapá', BA: 'Bahia', CE: 'Ceará', DF: 'Distrito Federal',
    ES: 'Espírito Santo', GO: 'Goiás', MA: 'Maranhão', MG: 'Minas Gerais', MS: 'Mato Grosso do Sul', MT: 'Mato Grosso',
    PA: 'Pará', PB: 'Paraíba', PE: 'Pernambuco', PI: 'Piauí', PR: 'Paraná', RJ: 'Rio de Janeiro', RN: 'Rio Grande do Norte',
    RO: 'Rondônia', RR: 'Roraima', RS: 'Rio Grande do Sul', SC: 'Santa Catarina', SE: 'Sergipe', SP: 'São Paulo', TO: 'Tocantins' };
  const dataBr = (s) => s ? `${s.slice(8, 10)}/${s.slice(5, 7)}/${s.slice(0, 4)}` : '';
  async function carregarBases(uf) {
    let r;
    try { r = await api('/api/bases-estaduais' + (uf ? '?uf=' + uf : '')); } catch (e) { return; }
    const sel = $('#bases-uf');
    if (!uf) {
      const padrao = r.em_uso[0] || 'AL';
      sel.innerHTML = Object.keys(NOME_UF).map((u) => `<option value="${u}"${u === padrao ? ' selected' : ''}>` +
        `${u} - ${NOME_UF[u]} (${r.ufs[u] ? r.ufs[u].total : 0})${r.em_uso.includes(u) ? ' · em uso' : ''}</option>`).join('');
      return carregarBases(padrao);
    }
    $('#bases-cont').textContent = `${r.fontes.length} fonte(s) no catálogo`;
    $('#bases-lista').innerHTML = r.fontes.length ? r.fontes.map((f) => {
      const c = f.copia, u = f.ultimo || {};
      let st;
      if (f.modo === 'copia_semanal') st = c ? `cópia de ${dataBr(c.baixado_em)} · ${num(c.n || 0)} registro(s)` : 'ainda não baixada';
      else st = 'ao vivo: consultada na hora, só no retângulo do imóvel';
      if (f.dados_ate) st += ` · dados até ${esc(f.dados_ate)}`;
      const erro = u.ok === false ? `<span class="st erro">Última tentativa (${dataBr(u.quando)}): ${esc(u.erro || '')}</span>` : '';
      const ok = u.ok === true && u.teste ? `<span class="st ok">Testada em ${dataBr(u.quando)}: ${esc(u.teste)}</span>` : '';
      const semUrl = !f.verificada && !u.ok ? '<span class="st">Ainda não testada: ligue e use o botão para conferir.</span>' : '';
      return `<div class="base-linha" data-fid="${esc(f.id)}"><input type="checkbox" class="b-ativa"${f.ativa ? ' checked' : ''} aria-label="Usar esta fonte">` +
        `<div><b>${esc(f.nome)}</b><span class="etiqueta">${esc(f.tema_nome)}</span>` +
        `<span class="etiqueta">${f.modo === 'copia_semanal' ? 'cópia semanal' : 'ao vivo'}</span></div>` +
        `<span class="st">${st}</span>${ok}${erro}${semUrl}` +
        `<div class="acoes"><button class="btn peq b-agora" type="button">${f.modo === 'copia_semanal' ? 'Baixar a mais recente' : 'Testar agora'}</button>` +
        (f.pagina ? ` <a class="btn peq" href="${esc(f.pagina)}" target="_blank" rel="noopener">Ver a fonte</a>` : '') + '</div></div>';
    }).join('') : '<p class="dica">Ainda não há fonte pública conhecida deste estado no catálogo.</p>';
  }
  $('#bases-uf').addEventListener('change', (ev) => carregarBases(ev.target.value));
  $('#bases-lista').addEventListener('change', async (ev) => {
    if (!ev.target.classList.contains('b-ativa')) return;
    const fid = ev.target.closest('[data-fid]').dataset.fid;
    try { await postJson(`/api/bases-estaduais/${encodeURIComponent(fid)}/ativa`, { ativa: ev.target.checked }); }
    catch (e) { ev.target.checked = !ev.target.checked; alert(e.message); }
  });
  $('#bases-lista').addEventListener('click', async (ev) => {
    const b = ev.target.closest('.b-agora');
    if (!b) return;
    const fid = b.closest('[data-fid]').dataset.fid, txt0 = b.textContent;
    b.disabled = true; b.textContent = 'Aguarde...';
    try { const r = await api(`/api/bases-estaduais/${encodeURIComponent(fid)}/agora`, { method: 'POST' }); b.textContent = '✓ ' + r.msg; }
    catch (e) { b.textContent = '✗ ' + e.message; }
    setTimeout(() => carregarBases($('#bases-uf').value), 2500);
  });

  // ---------------------------------------------------------------- primeira abertura: guia em 3 passos
  const GUIA = [
    { titulo: 'Para que é este Raio-X?', alvos: ['#perfis'],
      txt: '<p>Escolha a finalidade: <b>Meu imóvel</b>, <b>Crédito rural</b>, <b>Compra e venda</b>, <b>Regularização</b>, ' +
        '<b>Licenciamento ambiental</b> ou <b>Compradores de produção</b>.</p>' +
        '<p>Ela escolhe só as bases que importam (a consulta fica mais rápida) e o resultado responde a sua pergunta, ' +
        'como "Pode financiar?". A escolha fica guardada para a próxima vez. <b>Completo</b> consulta tudo.</p>' },
    { titulo: 'Arquivo ou CAR', alvos: ['#soltar', '#codigos', '#rodar'],
      txt: '<p>Escolha o arquivo do imóvel (KML, KMZ, SHP zipado ou GeoJSON) <b>ou</b> digite o código do CAR e toque em ' +
        '<b>Rodar Raio-X</b>.</p>' +
        (toque ? '<p>Também dá para tocar em <b>📍 Achar o CAR onde estou</b>. Pode bloquear a tela: o celular vibra quando termina.</p>'
          : '<p>Pode arrastar o arquivo para a caixa. Vários arquivos viram um lote.</p>') },
    { titulo: 'Ler a resposta', alvos: [],
      txt: '<p>No topo vem a resposta da sua pergunta numa frase e os 3 próximos passos. A cor diz a situação:</p><ul class="guia-legenda">' +
        '<li><span class="selo cor-verde">OK</span><span>nada encontrado nas bases</span></li>' +
        '<li><span class="selo cor-amarelo">ATENÇÃO</span><span>algo para conferir antes de fechar negócio</span></li>' +
        '<li><span class="selo cor-vermelho">CRÍTICO</span><span>problema sério: embargo, sobreposição, área protegida</span></li>' +
        '<li><span class="selo cor-cinza">SEM DADOS</span><span>o órgão não respondeu: o tema <b>não foi verificado</b>. ' +
        'Use "Refazer a consulta"</span></li></ul>' +
        '<p>O botão verde é o próximo passo da sua finalidade (PDF, proposta, WhatsApp...). O resto fica em <b>Mais opções</b>.</p>' +
        '<p>Para acompanhar várias fazendas do mesmo cliente, com relatório automático do que mudou, use a aba <b>Carteiras</b>.</p>' +
        '<a class="btn peq" href="/exemplo/relatorio.html" target="_blank" rel="noopener">Ver um relatório de exemplo</a>' },
  ];
  const CHAVE_GUIA = 'raiox_guia_v19'; // guia novo na 1.9: aparece uma vez para quem já tinha visto o antigo
  let guiaPasso = -1;
  function guiaVisto() { try { return !!localStorage.getItem(CHAVE_GUIA); } catch (e) { return false; } }
  function abrirGuia() {
    abrirAba('nova');
    guiaPasso = 0;
    mostrarGuia();
  }
  function mostrarGuia() {
    document.querySelectorAll('.guia-alvo').forEach((el) => el.classList.remove('guia-alvo'));
    const p = GUIA[guiaPasso];
    $('#guia').hidden = false;
    $('#guia-num').textContent = `Passo ${guiaPasso + 1} de ${GUIA.length}`;
    $('#guia-titulo').textContent = p.titulo;
    $('#guia-txt').innerHTML = p.txt;
    $('#guia').querySelectorAll('.guia-pontos i').forEach((i, k) => i.classList.toggle('ativo', k === guiaPasso));
    $('#guia-voltar').hidden = guiaPasso === 0;
    $('#guia-prox').textContent = guiaPasso === GUIA.length - 1 ? 'Começar' : 'Próximo';
    if (celular()) folha(p.alvos.length ? 'meio' : 'mini'); // sem alvo (semáforo): painel recolhido, quadro maior
    const alvos = p.alvos.map((sel) => document.querySelector(sel)).filter((el) => el && el.offsetParent !== null);
    alvos.forEach((el) => el.classList.add('guia-alvo'));
    if (alvos[0]) alvos[0].scrollIntoView({ block: 'center', behavior: 'smooth' });
  }
  function fecharGuia(marcar = true) {
    if (guiaPasso < 0 && $('#guia').hidden) return;
    guiaPasso = -1;
    $('#guia').hidden = true;
    document.querySelectorAll('.guia-alvo').forEach((el) => el.classList.remove('guia-alvo'));
    if (marcar) { try { localStorage.setItem(CHAVE_GUIA, '1'); } catch (e) { /* sem armazenamento: mostra de novo */ } }
    // o último passo recolhe o painel no celular: ao terminar, volta com o formulário à vista
    if (celular() && app.dataset.folha === 'mini') folha('meio');
    const topo = $('#form-consulta'); if (topo && !$('#aba-nova').hidden) topo.scrollIntoView({ block: 'start' });
  }
  $('#guia-prox').addEventListener('click', () => {
    if (guiaPasso >= GUIA.length - 1) { fecharGuia(); return; }
    guiaPasso++;
    mostrarGuia();
  });
  $('#guia-voltar').addEventListener('click', () => { if (guiaPasso > 0) { guiaPasso--; mostrarGuia(); } });
  $('#guia-pular').addEventListener('click', () => fecharGuia());
  $('#guia-fechar').addEventListener('click', () => fecharGuia());
  $('#como-usar').addEventListener('click', abrirGuia);
  document.addEventListener('keydown', (ev) => {
    if (ev.key !== 'Escape') return;
    if (!$('#prod').hidden) $('#prod').hidden = true;
    else if (!$('#comp').hidden) $('#comp').hidden = true;
    else if (!$('#orc').hidden) $('#orc').hidden = true; else if (!$('#guia').hidden) fecharGuia();
  });

  // ---------------------------------------------------------------- início (o QR code do PC traz um convite)
  (async function () {
    const m = location.hash.match(/entrar=([^&]+)/);
    if (m) {
      history.replaceState(null, '', location.pathname + location.search);
      try { await postJson('/api/convite', { token: decodeURIComponent(m[1]) }); } catch (e) {
        mostrarLogin(e.message);
        return;
      }
    }
    entrar().catch(() => mostrarLogin());
  })();
})();
