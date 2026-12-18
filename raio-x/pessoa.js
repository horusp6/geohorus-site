// Plataforma Raio-X GEO HORUS - busca por proprietário (CPF/CNPJ ou nome). Só para o dono (convidado não vê a aba).
// Carregado antes do app.js: cria a aba e a seção (o app.js liga o botão da aba como as outras) e pega o mapa do
// Leaflet quando o app.js o cria. Não depende de nada de dentro do app.js.
(function () {
  'use strict';
  const $ = (s, r) => (r || document).querySelector(s);
  let mapa = null;
  if (window.L) L.Map.addInitHook(function () { if (!mapa) mapa = this; });

  const TIPO = {
    EMB_IBAMA: ['Embargo IBAMA', '#d62728'], EMB_ICMBIO: ['Embargo ICMBio', '#b91c1c'], EMB_IMA: ['Embargo IMA-AL', '#b71c1c'],
    OUTORGA: ['Outorga de água', '#0277bd'],
  };
  const GRAV = { critico: ['CRÍTICO', 'vermelho'], atencao: ['ATENÇÃO', 'amarelo'], info: ['INFORMATIVO', 'verde'] };
  const COMO = { cpf: 'CPF igual', cnpj: 'CNPJ igual', parcial: 'CPF mascarado na fonte: confira o nome',
    nome: 'achado pelo nome: confira se não é homônimo' };
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) =>
    ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const dataBr = (s) => /^\d{4}-\d{2}-\d{2}/.test(s || '') ? s.slice(8, 10) + '/' + s.slice(5, 7) + '/' + s.slice(0, 4) : (s || '');
  const quando = (t) => new Date(t * 1000).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' });
  const tipoNome = (t) => (TIPO[t] || [t, '#6d4c41']);
  const ehArea = (g) => g && /Polygon/.test(g.type);
  let atual = null; // resultado mostrado
  let camada = null;

  async function api(url, opts) {
    const r = await fetch(url, Object.assign({ credentials: 'same-origin' }, opts || {}));
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(j.erro || ('Erro ' + r.status));
    return j;
  }

  // ---------------------------------------------------------------- aba e seção
  const estilo = document.createElement('style');
  estilo.textContent = `
    .app.convidado .aba[data-aba=pessoa] { display: none; }
    .ps-form .linha2 { display: grid; grid-template-columns: 1fr; gap: 8px; }
    .ps-form input { width: 100%; box-sizing: border-box; }
    .ps-aviso { font-size: 12px; color: #5f6368; margin: 6px 0 10px; }
    .ps-quem { background: #f1f5f2; border-radius: 8px; padding: 10px; margin: 10px 0; font-size: 14px; }
    .ps-quem b { font-size: 15px; }
    .ps-socios { margin: 6px 0 0; padding-left: 18px; }
    .ps-socios button { margin-left: 6px; }
    .ps-resumo { display: flex; gap: 6px; flex-wrap: wrap; margin: 8px 0; }
    .ps-item { border: 1px solid #dadce0; border-left: 5px solid var(--c, #888); border-radius: 8px; padding: 8px 10px;
      margin: 8px 0; font-size: 13px; background: #fff; }
    .ps-item .t { font-weight: 600; font-size: 14px; display: block; margin: 2px 0; word-break: break-word; }
    .ps-item .m { color: #5f6368; }
    .ps-item .nome { color: #a15c00; }
    .ps-item .acoes { display: flex; gap: 10px; align-items: center; margin-top: 6px; flex-wrap: wrap; }
    .ps-item label { display: inline-flex; gap: 4px; align-items: center; font-size: 13px; width: auto; margin: 0;
      white-space: nowrap; }
    .ps-item label input { width: auto; margin: 0; }
    .ps-tipo { font-size: 11px; font-weight: 700; color: var(--c, #555); text-transform: uppercase; }
    .ps-fontes, .ps-links, .ps-hist { list-style: none; padding: 0; margin: 6px 0; font-size: 13px; }
    .ps-fontes li, .ps-links li { padding: 5px 0; border-bottom: 1px solid #eee; }
    .ps-fontes .erro { color: #d93025; }
    .ps-links a { font-weight: 600; }
    .ps-hist li { padding: 6px 0; border-bottom: 1px solid #eee; cursor: pointer; }
    .ps-hist li:hover { background: #f6f6f6; }
    .ps-sec { margin-top: 14px; font-size: 13px; font-weight: 700; color: #14532d; text-transform: uppercase; }
    .ps-vazio { padding: 10px; background: #e6f4ea; border-radius: 8px; font-size: 14px; }
  `;
  document.head.appendChild(estilo);

  const abas = $('.abas');
  const secHist = $('#aba-historico');
  if (!abas || !secHist) return;
  abas.insertAdjacentHTML('beforeend', '<button class="aba" data-aba="pessoa" type="button" role="tab" aria-selected="false">Proprietário</button>');
  secHist.insertAdjacentHTML('afterend', `
  <section id="aba-pessoa" class="conteudo" hidden>
    <form id="ps-form" class="ps-form">
      <div class="linha2">
        <label class="campo">CPF ou CNPJ do proprietário
          <input id="ps-doc" inputmode="numeric" autocomplete="off" placeholder="000.000.000-00"></label>
        <label class="campo">Nome completo <span class="dica">(opcional no CNPJ; com ele também procuro no IMA-AL e
          na SEMARH-AL, que não guardam CPF)</span>
          <input id="ps-nome" autocomplete="off" autocapitalize="characters" placeholder="JOSÉ DA SILVA"></label>
      </div>
      <p class="ps-aviso">Busca em listas públicas (embargos IBAMA/ICMBio/IMA, outorgas ANA/SEMARH). Use para o seu
        trabalho com o cliente. O CPF não fica guardado inteiro no histórico.</p>
      <button class="btn primario largo" id="ps-buscar" type="submit">Buscar tudo deste proprietário</button>
      <p class="erro" id="ps-erro"></p>
    </form>
    <div id="ps-res"></div>
    <div class="ps-sec">Buscas anteriores</div>
    <ul class="ps-hist" id="ps-hist"></ul>
  </section>`);
  const sec = $('#aba-pessoa');

  document.addEventListener('click', (ev) => {
    const b = ev.target.closest('.aba');
    if (!b) return;
    sec.hidden = b.dataset.aba !== 'pessoa';
    if (!sec.hidden) {
      ['#aba-nova', '#aba-historico'].forEach((s) => { const el = $(s); if (el) el.hidden = true; });
      document.querySelectorAll('.aba').forEach((x) => x.classList.toggle('ativa', x === b));
      historico();
    }
  });

  // ---------------------------------------------------------------- busca
  $('#ps-doc').addEventListener('input', (ev) => {
    const d = ev.target.value.replace(/\D/g, '').slice(0, 14);
    let f = d;
    if (d.length <= 11) f = d.replace(/^(\d{3})(\d)/, '$1.$2').replace(/^(\d{3})\.(\d{3})(\d)/, '$1.$2.$3').replace(/\.(\d{3})(\d)/, '.$1-$2');
    else f = d.replace(/^(\d{2})(\d{3})(\d{3})(\d{4})(\d{0,2}).*/, '$1.$2.$3/$4-$5');
    ev.target.value = f;
  });

  $('#ps-form').addEventListener('submit', async (ev) => {
    ev.preventDefault();
    await buscar($('#ps-doc').value, $('#ps-nome').value);
  });

  async function buscar(doc, nome) {
    $('#ps-erro').textContent = '';
    const btn = $('#ps-buscar');
    btn.disabled = true;
    btn.textContent = 'Consultando IBAMA, ICMBio, ANA e as bases locais...';
    try {
      const r = await api('/api/pessoa', { method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ doc, nome }) });
      mostrar(r);
      historico();
    } catch (e) { $('#ps-erro').textContent = e.message; }
    btn.disabled = false;
    btn.textContent = 'Buscar tudo deste proprietário';
  }

  async function historico() {
    try {
      const l = await api('/api/pessoa');
      $('#ps-hist').innerHTML = l.length ? l.map((x) => `<li data-pid="${esc(x.id)}"><b>${esc(x.nome || x.doc)}</b>
        <span class="dica">${esc(x.nome && x.doc ? x.doc + ' · ' : '')}${quando(x.criado)} · ${x.n_achados} achado(s)</span></li>`).join('')
        : '<li class="dica">Nenhuma busca ainda.</li>';
    } catch (e) { $('#ps-hist').innerHTML = ''; }
  }
  $('#ps-hist').addEventListener('click', async (ev) => {
    const li = ev.target.closest('li[data-pid]');
    if (!li) return;
    try { mostrar(await api('/api/pessoa/' + li.dataset.pid)); } catch (e) { $('#ps-erro').textContent = e.message; }
  });

  // ---------------------------------------------------------------- resultado
  function selo(g) { const x = GRAV[g] || ['', 'cinza']; return `<span class="selo cor-${x[1]}">${x[0]}</span>`; }

  function mostrar(r) {
    atual = r;
    const ach = r.achados || [];
    const cont = { critico: 0, atencao: 0, info: 0 };
    ach.forEach((a) => { cont[a.gravidade] = (cont[a.gravidade] || 0) + 1; });
    let h = `<div class="ps-quem"><b>${esc(r.nome || 'Sem nome')}</b>${r.doc ? ' · ' + esc(r.doc) : ''}`;
    const rf = r.receita;
    if (rf) {
      h += `<div>${esc(rf.razao_social)}${rf.nome_fantasia ? ' (' + esc(rf.nome_fantasia) + ')' : ''} · <b>${esc(rf.situacao)}</b>
        · ${esc(rf.municipio)}/${esc(rf.uf)}${rf.abertura ? ' · aberta em ' + dataBr(rf.abertura) : ''}</div>
        <div class="dica">${esc(rf.atividade)}</div>`;
      if (rf.socios && rf.socios.length) {
        h += '<div>Sócios:</div><ul class="ps-socios">' + rf.socios.map((s) => `<li>${esc(s.nome)}
          <span class="dica">${esc(s.qualificacao)}</span><button class="link" type="button" data-socio="${esc(s.nome)}">buscar</button></li>`).join('') + '</ul>';
      }
    }
    h += '</div>';
    if (!ach.length) {
      h += '<div class="ps-vazio">Nada encontrado nas bases que responderam. Veja abaixo quais fontes não foram verificadas e use os links oficiais (cartório, IBAMA, IMA).</div>';
    } else {
      h += `<div class="ps-resumo">${cont.critico ? selo('critico') + ' ' + cont.critico : ''} ${cont.atencao ? selo('atencao') + ' ' + cont.atencao : ''}
        ${cont.info ? selo('info') + ' ' + cont.info : ''} <span class="dica">${ach.length} registro(s)</span></div>`;
      h += ach.map((a, i) => {
        const [tn, cor] = tipoNome(a.tipo);
        const local = [a.municipio, a.uf].filter(Boolean).join('/');
        const podeRaioX = a.cod_car || ehArea(a.geom);
        return `<div class="ps-item" style="--c:${cor}">
          <span class="ps-tipo">${esc(tn)}</span> ${selo(a.gravidade)}
          <span class="t">${esc(a.rotulo)}</span>
          <span class="m">${esc(a.situacao)}${a.situacao && (local || a.data) ? ' · ' : ''}${esc(local)}${a.data ? ' · ' + dataBr(a.data) : ''}</span>
          ${a.cod_car ? `<div class="m">CAR ${esc(a.cod_car)}</div>` : ''}
          <div class="m ${a.como === 'nome' || a.como === 'parcial' ? 'nome' : ''}">${esc(COMO[a.como] || '')} · ${esc(a.fonte)}</div>
          <div class="acoes">
            ${a.geom ? `<button class="link" type="button" data-ver="${i}">ver no mapa</button>` : ''}
            ${podeRaioX ? `<label><input type="checkbox" data-sel="${i}" ${a.como === 'nome' ? '' : 'checked'}> incluir no Raio-X</label>`
              : (a.geom && a.geom.type === 'Point' ? `<button class="link" type="button" data-carponto="${i}">achar o CAR deste ponto</button>` : '')}
          </div></div>`;
      }).join('');
      h += `<button class="btn primario largo" type="button" id="ps-raiox">Rodar Raio-X dos imóveis marcados</button>
        <p class="dica">Os embargos com polígono entram como imóvel; os que têm CAR entram pelo código do CAR. Para as
        outorgas (pontos), use "achar o CAR deste ponto".</p><p class="erro" id="ps-erro2"></p>`;
    }
    h += '<div class="ps-sec">Fontes consultadas</div><ul class="ps-fontes">' + (r.fontes || []).map((f) => `<li>
      <b>${esc(f.nome)}</b>: ${f.status === 'ok' ? f.n + ' registro(s)' : f.status === 'erro' ? '<span class="erro">NÃO VERIFICADA</span>' : 'não consultada'}
      ${f.obs ? `<div class="dica">${esc(f.obs)}</div>` : ''}</li>`).join('') + '</ul>';
    h += `<div class="ps-sec">Consultas oficiais (abrir e colar o CPF/CNPJ)</div>
      <button class="btn peq" type="button" id="ps-copiar">Copiar o CPF/CNPJ digitado</button>
      <ul class="ps-links">` + (r.links || []).map((l) => `<li><a href="${esc(l.url)}" target="_blank" rel="noopener">${esc(l.nome)}</a>
      <div class="dica">${esc(l.obs || '')}</div></li>`).join('') + '</ul>';
    $('#ps-res').innerHTML = h;
    desenhar(ach);
    $('#ps-res').scrollIntoView({ block: 'start' });
  }

  function desenhar(ach) {
    if (!mapa) return;
    if (camada) camada.remove();
    camada = L.featureGroup().addTo(mapa);
    ach.forEach((a, i) => {
      if (!a.geom) return;
      const cor = tipoNome(a.tipo)[1];
      const lyr = L.geoJSON(a.geom, {
        style: { color: cor, weight: 2, fillOpacity: 0.25 },
        pointToLayer: (_, ll) => L.circleMarker(ll, { radius: 7, color: '#fff', weight: 2, fillColor: cor, fillOpacity: 1 }),
      });
      lyr.bindPopup(`<b>${esc(tipoNome(a.tipo)[0])}</b><br>${esc(a.rotulo)}<br>${esc(a.situacao)}`);
      lyr.ps = i;
      camada.addLayer(lyr);
    });
    if (camada.getLayers().length) mapa.fitBounds(camada.getBounds(), { maxZoom: 15, padding: [30, 30] });
  }

  $('#aba-pessoa').addEventListener('click', async (ev) => {
    const t = ev.target;
    if (t.dataset.socio) {
      $('#ps-doc').value = '';
      $('#ps-nome').value = t.dataset.socio;
      buscar('', t.dataset.socio);
    } else if (t.dataset.ver != null && camada) {
      const lyr = camada.getLayers().find((l) => l.ps === +t.dataset.ver);
      if (lyr) {
        const b = lyr.getBounds();
        mapa.fitBounds(b, { maxZoom: 16 });
        lyr.openPopup(b.getCenter());
      }
    } else if (t.dataset.carponto != null) {
      carDoPonto(+t.dataset.carponto, t);
    } else if (t.id === 'ps-copiar') {
      const v = $('#ps-doc').value;
      if (v && navigator.clipboard) navigator.clipboard.writeText(v).then(() => { t.textContent = 'Copiado'; });
      else t.textContent = 'Digite o CPF/CNPJ no campo acima';
    } else if (t.id === 'ps-raiox') {
      rodarRaioX(t);
    }
  });

  async function carDoPonto(i, btn) {
    const a = atual.achados[i];
    const [lon, lat] = a.geom.coordinates;
    btn.textContent = 'procurando o CAR...';
    try {
      const r = await api(`/api/car-aqui?lat=${lat}&lon=${lon}`);
      const c = (r.cars || []).filter((x) => !x.cancelado)[0] || (r.cars || [])[0];
      if (!c) { btn.textContent = 'nenhum CAR neste ponto'; return; }
      a.cod_car = c.codigo;
      a.car_do_ponto = true;
      const div = btn.closest('.acoes');
      div.insertAdjacentHTML('beforebegin', `<div class="m">CAR no ponto: ${esc(c.codigo)} (${c.status ? esc(c.status) + ', ' : ''}${c.dentro ? 'o ponto está dentro' : 'a ' + Math.round(c.dist_m) + ' m'})</div>`);
      btn.outerHTML = `<label><input type="checkbox" data-sel="${i}" checked> incluir no Raio-X</label>`;
    } catch (e) { btn.textContent = 'não deu: ' + e.message; }
  }

  async function rodarRaioX(btn) {
    const marcados = [...document.querySelectorAll('#ps-res [data-sel]:checked')].map((c) => atual.achados[+c.dataset.sel]);
    $('#ps-erro2').textContent = '';
    if (!marcados.length) { $('#ps-erro2').textContent = 'Marque pelo menos um imóvel.'; return; }
    const cars = [...new Set(marcados.filter((a) => a.cod_car).map((a) => a.cod_car))];
    const feats = marcados.filter((a) => !a.cod_car && ehArea(a.geom)).map((a, k) => ({
      type: 'Feature', geometry: a.geom,
      properties: { nome: (tipoNome(a.tipo)[0] + ' ' + (k + 1) + ' - ' + a.rotulo).slice(0, 80) } }));
    const fd = new FormData();
    if (feats.length) {
      const nome = 'PROPRIETARIO ' + (atual.nome || atual.doc || '').replace(/[^\w À-ú-]+/g, ' ').trim().slice(0, 40) + '.geojson';
      fd.append('arquivos', new Blob([JSON.stringify({ type: 'FeatureCollection', features: feats })],
        { type: 'application/geo+json' }), nome);
    }
    fd.append('codigos', cars.join(', '));
    fd.append('modo', '1'); // um relatório por polígono
    btn.disabled = true;
    try {
      const r = await api('/api/consultas', { method: 'POST', body: fd });
      seguir(r.id);
    } catch (e) { $('#ps-erro2').textContent = e.message; }
    btn.disabled = false;
  }

  // abre a consulta criada na aba Consulta, pelo mesmo caminho do clique no histórico do app.js
  function seguir(id) {
    const ul = $('#historico');
    const li = document.createElement('li');
    li.dataset.id = id;
    li.hidden = true;
    ul.appendChild(li);
    sec.hidden = true;
    li.click();
    li.remove();
    if (camada) { camada.remove(); camada = null; }
  }
})();
