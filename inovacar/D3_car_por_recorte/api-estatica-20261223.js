/* Versão web (sem servidor) da API "CAR por Recorte" para o site geohorus.com.
   Faz no navegador o mesmo que o servidor.py faz no PC: lê o arquivo do município (dados/recortes/<código>.json)
   e filtra por retângulo, ponto, situação, módulos fiscais e sobreposição. As rotas e as respostas são as mesmas
   (/api/v1/municipios, /api/v1/imoveis, /api/v1/imovel/<cod>, /api/v1/dicionario), então a tela não muda.
   Diferença honesta: aqui o tempo medido é o do navegador, não o de um servidor. */
(function () {
  'use strict';
  const fetchReal = window.fetch.bind(window);
  const BASE = new URL('dados/', document.currentScript.src).href; // pasta dados/ ao lado deste arquivo
  const cache = {};

  const DICIONARIO = {
    cod_imovel: 'Número do recibo do CAR (UF-código IBGE-hash). Público no SICAR.',
    status: 'Situação do cadastro: AT ativo, PE pendente, SU suspenso, CA cancelado.',
    condicao: 'Etapa da análise pelo órgão estadual (ex.: Aguardando análise; Analisado, aguardando atendimento a notificação).',
    tipo: 'IRU imóvel rural; AST assentamento; PCT povos e comunidades tradicionais.',
    area_ha: 'Área no elipsoide GRS80 (SIRGAS 2000), em hectares. Pode diferir um pouco da declarada no SICAR.',
    m_fiscal: 'Tamanho do imóvel em módulos fiscais, como declarado.',
    data_criacao: 'Data de inscrição no CAR.',
    n_sobreposicoes: 'Quantos imóveis vizinhos se sobrepõem a este em pelo menos 0,1 ha (análise preliminar da equipe, não oficial).',
    sobreposicoes: 'Lista [vizinho, tipo do vizinho, ha sobrepostos, % do imóvel menor].',
    crs: 'Coordenadas em SIRGAS 2000 geográfico (EPSG:4674).',
    lgpd: 'A base pública não traz nome nem CPF. Não cruze com dados pessoais sem consentimento.',
  };

  // baixa (uma vez) o recorte do município
  function municipio(cod) {
    cod = String(parseInt(cod, 10));
    if (!cache[cod]) cache[cod] = fetchReal(BASE + 'recortes/' + cod + '.json').then((r) => {
      if (!r.ok) throw new Error('município sem recorte pronto');
      return r.json();
    });
    return cache[cod];
  }

  // ponto dentro de Polygon/MultiPolygon (raio cruzando), considerando buracos
  function noPoligono(x, y, geom) {
    const polys = geom.type === 'Polygon' ? [geom.coordinates] : geom.coordinates;
    const dentro = (anel) => {
      let d = false;
      for (let i = 0, j = anel.length - 1; i < anel.length; j = i++) {
        const xi = anel[i][0], yi = anel[i][1], xj = anel[j][0], yj = anel[j][1];
        if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi + 1e-15) + xi) d = !d;
      }
      return d;
    };
    return polys.some((p) => dentro(p[0]) && !p.slice(1).some(dentro));
  }

  async function filtrar(q) {
    const cod = q.get('municipio');
    if (!cod) throw new Error('informe ?municipio=<código IBGE>');
    const doc = await municipio(cod);
    let feats = doc.features;
    if (q.has('bbox')) {
      const [w, s, e, n] = q.get('bbox').split(',').map(Number);
      feats = feats.filter((f) => !(f.bbox[2] < w || f.bbox[0] > e || f.bbox[3] < s || f.bbox[1] > n));
    }
    if (q.has('ponto')) {
      const [x, y] = q.get('ponto').split(',').map(Number);
      feats = feats.filter((f) => f.bbox[0] <= x && x <= f.bbox[2] && f.bbox[1] <= y && y <= f.bbox[3] && noPoligono(x, y, f.geometry));
    }
    if (q.has('status')) feats = feats.filter((f) => f.properties.status === q.get('status'));
    if (q.has('mf_max')) feats = feats.filter((f) => f.properties.m_fiscal <= parseFloat(q.get('mf_max')));
    if (q.get('com_sobreposicao') === '1') feats = feats.filter((f) => f.properties.n_sobreposicoes > 0);
    const total = feats.length;
    const lim = parseInt(q.get('limite') || '5000', 10);
    return { doc, feats: feats.slice(0, lim), total };
  }

  const resp = (corpo, t0, tipo, status) => new Response(corpo, {
    status: status || 200,
    headers: { 'Content-Type': tipo || 'application/json; charset=utf-8', 'X-Tempo-ms': (performance.now() - t0).toFixed(1) },
  });
  const json = (obj, t0, status) => resp(JSON.stringify(obj), t0, null, status);

  function csv(feats) {
    const cols = ['cod_imovel', 'status', 'condicao', 'tipo', 'area_ha', 'm_fiscal', 'data_criacao', 'n_sobreposicoes'];
    const linhas = [cols.join(';')];
    for (const f of feats) {
      linhas.push(cols.map((c) => {
        let v = f.properties[c];
        if (typeof v === 'number' && !Number.isInteger(v)) v = String(v).replace('.', ',');
        v = v == null ? '' : String(v);
        return /[;"\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v;
      }).join(';'));
    }
    return '\ufeff' + linhas.join('\r\n') + '\r\n';
  }

  async function api(url) {
    const t0 = performance.now();
    const u = new URL(url, location.href), q = u.searchParams, rota = u.pathname.replace(/^.*\/api\/v1\//, '/api/v1/');
    try {
      if (rota === '/api/v1/municipios') return resp(await (await fetchReal(BASE + 'municipios.json')).text(), t0);
      if (rota === '/api/v1/dicionario') return json(DICIONARIO, t0);
      if (rota === '/api/v1/imoveis') {
        const { doc, feats, total } = await filtrar(q);
        if (q.get('formato') === 'csv') return resp(csv(feats), t0, 'text/csv; charset=utf-8');
        return json({
          type: 'FeatureCollection', crs: { type: 'name', properties: { name: 'urn:ogc:def:crs:EPSG::4674' } },
          municipio: doc.municipio, uf: doc.uf, fonte: doc.fonte, total, retornados: feats.length,
          features: feats.map((f) => ({ type: 'Feature', properties: f.properties, geometry: f.geometry })),
        }, t0);
      }
      if (rota.startsWith('/api/v1/imovel/')) {
        const cod = decodeURIComponent(rota.split('/').pop());
        const doc = await municipio(q.get('municipio') || cod.split('-')[1]);
        const f = doc.features.find((x) => x.properties.cod_imovel === cod);
        if (!f) return json({ erro: 'imóvel não encontrado' }, t0, 404);
        const sob = (doc.sobreposicoes[cod] || []).map((v) => ({ vizinho: v[0], tipo_vizinho: v[1], ha: v[2], pct_do_menor: v[3] }));
        return json({ type: 'Feature', properties: Object.assign({}, f.properties, { sobreposicoes: sob }), geometry: f.geometry }, t0);
      }
      return json({ erro: 'rota desconhecida' }, t0, 404);
    } catch (e) {
      return json({ erro: String(e.message || e) }, t0, 400);
    }
  }

  const ehApi = (url) => typeof url === 'string' && /\/api\/v1\//.test(url) && new URL(url, location.href).origin === location.origin;

  window.fetch = function (input, opts) {
    const url = typeof input === 'string' ? input : input && input.url;
    return ehApi(url) ? api(url) : fetchReal(input, opts);
  };

  // botões "Baixar GeoJSON/CSV": monta o arquivo no navegador
  document.addEventListener('click', async (ev) => {
    const a = ev.target.closest && ev.target.closest('a[href]');
    if (!a || !ehApi(a.getAttribute('href'))) return;
    ev.preventDefault();
    const href = a.getAttribute('href'), q = new URL(href, location.href).searchParams;
    const r = await api(href);
    const blob = new Blob([await r.text()], { type: r.headers.get('Content-Type') });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = 'car_' + q.get('municipio') + (q.get('formato') === 'csv' ? '.csv' : '.geojson');
    document.body.appendChild(link); link.click(); link.remove();
    setTimeout(() => URL.revokeObjectURL(link.href), 5000);
  }, true);
})();
