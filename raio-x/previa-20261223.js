/* Prévia estática do SOLUM Raio-X (v1.15).
   Troca as chamadas ao servidor (/api/..., /exemplo/...) por respostas gravadas de uma consulta de exemplo
   (FAZENDA TESTE CORURIPE, dados simulados). Nada é gravado e nada consulta o governo ao vivo. */
(function () {
  'use strict';
  const fetchReal = window.fetch.bind(window);
  let logado = true;
  const links = [];
  let corpoAtual = {};
  // a consulta de exemplo é simulada: as datas dela andam com o calendário, senão a demonstração aparece vencida
  const diaBR = (n) => new Date(Date.now() + n * 864e5).toLocaleDateString('pt-BR');
  const DATAS = [['31/10/2026', diaBR(-7)], ['30/11/2026', diaBR(23)]];
  const DADOS = fetchReal('previa-dados.json').then((r) => r.json()).then((d) => {
    Object.keys(d).forEach((k) => {
      if (d[k] && typeof d[k].body === 'string' && /consultas\/|exemplo\//.test(k)) DATAS.forEach(([de, para]) => { d[k].body = d[k].body.split(de).join(para); });
    });
    return d;
  });
  const CONSULTA = '20261128-175903-324614';
  const MSG_GRAVAR = 'Na prévia nada é gravado. No sistema de verdade este botão funciona.';
  const MSG_AO_VIVO = 'Esta parte consulta os servidores do governo ao vivo e não funciona na prévia.';

  const ehNosso = (u) => /^\/(api|exemplo|valor)\b/.test(u);
  function caminho(url) {
    try {
      const u = new URL(url, location.href);
      if (u.origin !== location.origin) return null;
      return u.pathname + u.search;
    } catch (e) { return null; }
  }
  // o artefato fica numa subpasta: guardamos só o que começa em /api, /exemplo ou /valor
  function normalizar(url) {
    if (typeof url !== 'string') url = url && url.url ? url.url : String(url);
    if (ehNosso(url)) return url;
    const c = caminho(url);
    if (!c) return null;
    const m = c.match(/\/(api|exemplo|valor)\/.*$/);
    return m ? m[0] : null;
  }
  const resp = (status, corpo, tipo) => new Response(corpo, {
    status, headers: { 'Content-Type': tipo || 'application/json; charset=utf-8' } });
  const json = (status, obj) => resp(status, JSON.stringify(obj));

  async function achar(metodo, url) {
    const d = await DADOS;
    const semQuery = url.split('?')[0];
    return d[metodo + ' ' + url] || d[metodo + ' ' + decodeURI(url)] || d[metodo + ' ' + semQuery] || null;
  }

  async function responder(metodo, url) {
    const semQuery = url.split('?')[0];
    if (metodo === 'POST' && semQuery === '/api/login') { logado = true; return json(200, { usuario: 'paulo' }); }
    if (metodo === 'POST' && semQuery === '/api/convite') { logado = true; return json(200, { usuario: 'paulo' }); }
    if (metodo === 'POST' && semQuery === '/api/logout') { logado = false; return json(200, { ok: true }); }
    if (!logado && /^\/api\//.test(url) && !/^\/api\/glossario/.test(url)) return json(401, { erro: 'Faça login' });
    if (metodo === 'POST' && semQuery === '/api/consultas') { pedido = pedidoAtual(); aviso('Prévia: não consulta o governo. Mostrando a fazenda de exemplo.'); return json(200, { id: CONSULTA }); }
    if (metodo === 'POST' && /^\/api\/consultas\/[^/]+\/refazer$/.test(semQuery)) return json(200, { id: CONSULTA });
    if (metodo === 'POST' && semQuery === '/api/previa') {
      const r = await achar('POST', '/api/previa');
      if (r) return resp(200, r.body, r.type);
    }
    if (metodo === 'POST' && semQuery === '/api/carteiras/orcamento') {
      const r = await achar('POST', '/api/carteiras/orcamento');
      if (r) return resp(200, r.body, r.type);
    }
    // v1.16: links do relatório liberado (só na memória da prévia; o link não abre aqui)
    const mc = semQuery.match(/^\/api\/consultas\/[^/]+\/compartilhar$/);
    if (metodo === 'POST' && mc) {
      const exp = Date.now() / 1000 + (+corpoAtual.dias || 30) * 86400;
      const x = { id: 'previa' + (links.length + 1), imovel: 0, para: corpoAtual.para || '', criado: Date.now() / 1000,
        expira: exp, expira_txt: new Date(exp * 1000).toLocaleDateString('pt-BR'), situacao: 'ativo', acessos: 0,
        ultimo_acesso: null, url: 'https://raiox.suaempresa.com.br/r/exemplo-de-link-' + (links.length + 1) + '/' };
      links.unshift(x);
      aviso('Na prévia o link é só de exemplo: ele não abre.');
      return json(200, x);
    }
    if (metodo === 'GET' && /^\/api\/consultas\/[^/]+\/compartilhamentos$/.test(semQuery)) return json(200, links);
    const mx = semQuery.match(/^\/api\/compartilhamentos\/([^/]+)\/cancelar$/);
    if (metodo === 'POST' && mx) {
      const x = links.find((l) => l.id === decodeURIComponent(mx[1]));
      if (x) x.situacao = 'cancelado';
      return json(200, x || {});
    }
    if (metodo !== 'GET') return json(400, { erro: MSG_GRAVAR });
    // outra consulta do histórico que não existe aqui: mostra a de exemplo
    const r = await achar('GET', url);
    if (r) return resp(r.status, r.body, r.type);
    if (/^\/api\/consultas\/[^/]+$/.test(semQuery)) {
      const ex = await achar('GET', '/api/consultas/' + CONSULTA);
      return resp(200, ex.body, ex.type);
    }
    return json(404, { erro: MSG_AO_VIVO });
  }

  window.fetch = function (input, opts) {
    const url = normalizar(typeof input === 'string' ? input : input && input.url);
    if (!url) return fetchReal(input, opts);
    const metodo = ((opts && opts.method) || (input && input.method) || 'GET').toUpperCase();
    try { corpoAtual = opts && typeof opts.body === 'string' ? JSON.parse(opts.body) : {}; } catch (e) { corpoAtual = {}; }
    return responder(metodo, url);
  };

  // ------------------------------------------------------------ links para relatórios e arquivos
  let caixa = null;
  function abrirCaixa(titulo, html, ehHtml) {
    if (!caixa) {
      caixa = document.createElement('div');
      caixa.className = 'pv-caixa';
      caixa.innerHTML = '<div class="pv-janela" role="dialog" aria-modal="true"><div class="pv-topo"><b></b>' +
        '<button type="button" class="pv-fechar" aria-label="Fechar">×</button></div><div class="pv-corpo"></div></div>';
      caixa.addEventListener('click', (ev) => { if (ev.target === caixa || ev.target.closest('.pv-fechar')) caixa.hidden = true; });
      document.addEventListener('keydown', (ev) => { if (ev.key === 'Escape' && caixa) caixa.hidden = true; });
      document.body.appendChild(caixa);
    }
    caixa.querySelector('.pv-topo b').textContent = titulo;
    const corpo = caixa.querySelector('.pv-corpo');
    corpo.innerHTML = '';
    if (ehHtml) {
      const f = document.createElement('iframe');
      f.setAttribute('sandbox', 'allow-same-origin allow-scripts allow-popups');
      f.srcdoc = html;
      corpo.appendChild(f);
    } else {
      const pre = document.createElement('pre');
      pre.textContent = html;
      corpo.appendChild(pre);
    }
    caixa.hidden = false;
  }

  let tAviso = null;
  function aviso(txt) {
    let el = document.querySelector('.pv-aviso');
    if (!el) { el = document.createElement('div'); el.className = 'pv-aviso'; el.setAttribute('role', 'status'); document.body.appendChild(el); }
    el.textContent = txt;
    el.hidden = false;
    clearTimeout(tAviso);
    tAviso = setTimeout(() => { el.hidden = true; }, 7000);
  }

  document.addEventListener('click', async (ev) => {
    const a = ev.target.closest && ev.target.closest('a[href]');
    if (!a) return;
    const href = a.getAttribute('href');
    if (/^(https?:|mailto:|tel:|#|whatsapp:)/.test(href) && !normalizar(href)) {
      if (/wa\.me|whatsapp/.test(href)) { ev.preventDefault(); aviso('Na prévia o WhatsApp não abre. No sistema ele abre com o texto pronto.'); }
      return;
    }
    const url = normalizar(href);
    if (!url) return;
    ev.preventDefault();
    if (/\.(pdf|zip)(\?|$)/i.test(decodeURI(url)) || a.hasAttribute('download') && !/\.(csv|kml|geojson)$/i.test(decodeURI(url))) {
      aviso('Baixar arquivos não funciona na prévia. Abra o relatório para ver o conteúdo.');
      return;
    }
    const r = await achar('GET', url);
    if (!r) { aviso(MSG_AO_VIVO); return; }
    const nome = decodeURIComponent(url.split('?')[0].split('/').pop());
    abrirCaixa(nome, r.body, /html/.test(r.type || ''));
  }, true);

  // ------------------------------------------------------------ aviso no resultado quando a pessoa roda uma consulta
  let pedido = null;
  function pedidoAtual() {
    const cod = (document.querySelector('#codigos') || {}).value || '';
    const arqs = [...document.querySelectorAll('#lista-arquivos li > span:first-child')].map((x) => x.textContent).filter(Boolean);
    return (arqs.join(', ') || cod.trim()).slice(0, 160);
  }
  function marcarResultado() {
    const r = document.querySelector('#resultado');
    if (!r || !pedido || !r.firstElementChild || r.querySelector('.pv-nota')) return;
    const n = document.createElement('div');
    n.className = 'pv-nota';
    n.setAttribute('role', 'note');
    n.innerHTML = '<b>Isto é uma prévia.</b> Ela não consulta o SICAR, o INCRA nem os outros órgãos, então <b></b> ' +
      'não foi analisado. Abaixo está o resultado da fazenda de exemplo, só para você ver como a tela fica. ' +
      'Para analisar um imóvel de verdade, fale com a GEO HORUS.';
    n.querySelectorAll('b')[1].textContent = pedido;
    const fin = document.querySelector('#perfis .perfil[aria-checked="true"]');
    if (fin && fin.dataset.perfil !== 'compra') {
      const f = document.createElement('p');
      f.style.margin = '6px 0 0';
      f.textContent = 'Você escolheu "' + fin.querySelector('.pf-nome').textContent + '", mas o exemplo gravado responde a "Compra e venda". No sistema a resposta muda com a finalidade.';
      n.appendChild(f);
    }
    r.prepend(n);
    n.scrollIntoView({ block: 'nearest' });
  }
  document.addEventListener('DOMContentLoaded', () => {
    const r = document.querySelector('#resultado');
    if (r) new MutationObserver(marcarResultado).observe(r, { childList: true });
  });

  window.open = function () { aviso('Na prévia esta janela não abre.'); return null; };

  // ------------------------------------------------------------ selo da prévia
  document.addEventListener('DOMContentLoaded', () => {
    const selo = document.createElement('details');
    selo.className = 'pv-selo';
    selo.innerHTML = '<summary>Demonstração · dados de exemplo</summary><div>' +
      '<p>Demonstração do SOLUM Raio-X rodando sem servidor, no site da GEO HORUS.</p>' +
      '<ul><li>A fazenda e a carteira são de exemplo (FAZENDA TESTE CORURIPE, dados simulados).</li>' +
      '<li>Qualquer consulta mostra essa fazenda.</li>' +
      '<li>O fundo do mapa (satélite) não carrega aqui; os polígonos aparecem.</li>' +
      '<li>Ao redor, Produtividade, PDF e salvar ajustes só funcionam no sistema de verdade.</li></ul></div>';
    document.body.appendChild(selo);
  });
})();
