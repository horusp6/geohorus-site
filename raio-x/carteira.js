// Plataforma Raio-X - módulo Carteira (v1.11): grupo de fazendas do mesmo cliente, varrido sozinho na periodicidade
// contratada, com relatório do que mudou. Carregado antes do app.js, como o pessoa.js: cria a aba e a seção (o app.js
// liga o botão da aba como as outras) e pega o mapa do Leaflet quando o app.js o cria. Não depende do app.js.
(function () {
  'use strict';
  const $ = (s, r) => (r || document).querySelector(s);
  let mapa = null;
  if (window.L) L.Map.addInitHook(function () { if (!mapa) mapa = this; });

  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) =>
    ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const num = (v, c = 0) => Number(v || 0).toLocaleString('pt-BR', { minimumFractionDigits: c, maximumFractionDigits: c });
  const reais = (v) => 'R$ ' + num(v, 2);
  const quando = (t) => t ? new Date(t * 1000).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' }) : '-';
  const dia = (t) => t ? new Date(t * 1000).toLocaleDateString('pt-BR') : '-';
  const COR_TXT = { verde: 'OK', amarelo: 'ATENÇÃO', vermelho: 'CRÍTICO', cinza: 'SEM DADOS' };
  const COR_HEX = { verde: '#1e8e3e', amarelo: '#e8a200', vermelho: '#d93025', cinza: '#8a8f98' };
  const GRAV = { critico: ['crítica(s)', '#d93025'], atencao: ['atenção', '#e8a200'], melhora: ['melhorou', '#1e8e3e'],
    info: ['informativo', '#6b7280'] };
  const ajuda = (id) => (window.raioxAjuda ? window.raioxAjuda(id) : ''); // "?" do glossário (vem do app.js)
  const dataBr = (d) => (d ? String(d).slice(0, 10).split('-').reverse().join('/') : '-');
  const selo = (cor) => `<span class="selo cor-${esc(cor || 'cinza')}">${COR_TXT[cor] || '...'}</span>`;

  async function api(url, opts) {
    const r = await fetch(url, Object.assign({ credentials: 'same-origin' }, opts || {}));
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(j.erro || ('Erro ' + r.status));
    return j;
  }
  const json = (url, metodo, corpo) => api(url, { method: metodo, headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(corpo || {}) });

  // ---------------------------------------------------------------- aba e seção
  const estilo = document.createElement('style');
  estilo.textContent = `
    .ct-topo { display: flex; justify-content: space-between; align-items: center; gap: 8px; margin: 4px 0 8px; }
    .ct-topo h2 { margin: 0; font-size: 18px; }
    .ct-card { border: 1px solid #dadce0; border-left: 5px solid var(--c, #8a8f98); border-radius: 8px; padding: 10px 12px;
      margin: 8px 0; background: #fff; cursor: pointer; }
    .ct-card:hover { background: #f8faf8; }
    .ct-card b { font-size: 15px; }
    .ct-linha { display: flex; flex-wrap: wrap; gap: 4px 10px; font-size: 13px; color: #5f6368; margin-top: 3px; }
    .ct-mod { border: 1px solid #dadce0; border-radius: 8px; padding: 8px 10px; margin: 8px 0; }
    .ct-mod label.ch { display: flex; gap: 8px; align-items: flex-start; font-weight: 600; font-size: 14px; }
    .ct-mod label.ch input { width: auto; margin-top: 3px; }
    .ct-mod .o { font-size: 12px; color: #5f6368; margin: 4px 0 6px 24px; }
    .ct-mod select { margin-left: 24px; width: calc(100% - 24px); }
    .ct-orc { background: #f1f5f2; border-radius: 8px; padding: 10px 12px; margin: 10px 0; font-size: 14px; }
    .ct-orc b.t { font-size: 20px; color: #14532d; }
    .ct-orc .dica { display: block; margin-top: 4px; }
    .ct-sim { display: flex; gap: 8px; align-items: center; flex-wrap: wrap; font-size: 13px; margin-top: 6px; }
    .ct-sim input { width: 80px; }
    .ct-acoes { display: flex; flex-wrap: wrap; gap: 8px; margin: 10px 0; }
    .ct-sec { margin-top: 16px; font-size: 13px; font-weight: 700; color: #14532d; text-transform: uppercase; }
    .ct-faz { display: grid; grid-template-columns: 1fr auto auto; gap: 6px; align-items: center; padding: 7px 0;
      border-bottom: 1px solid #eee; font-size: 14px; }
    .ct-faz .n { word-break: break-word; } .ct-faz .n small { display: block; color: #5f6368; font-size: 12px; }
    .ct-faz select { width: auto; font-size: 13px; padding: 4px; }
    .ct-faz details { grid-column: 1 / -1; font-size: 13px; } .ct-faz details input { width: auto; }
    .ct-add { display: grid; gap: 8px; margin: 8px 0; }
    .ct-add select { width: 100%; }
    .ct-rod { border: 1px solid #dadce0; border-left: 5px solid var(--c, #8a8f98); border-radius: 8px; padding: 8px 10px;
      margin: 8px 0; font-size: 13px; background: #fff; }
    .ct-rod p { margin: 6px 0; font-size: 14px; }
    .ct-chip { display: inline-block; border-radius: 99px; padding: 1px 8px; color: #fff; font-size: 12px; font-weight: 700;
      background: var(--c); margin-right: 4px; }
    .ct-barra { height: 6px; background: #e6e6e6; border-radius: 3px; overflow: hidden; margin: 6px 0; }
    .ct-barra i { display: block; height: 100%; background: #1e7a43; }
    .ct-painel { border: 1px solid #dadce0; border-radius: 8px; padding: 10px 12px; margin: 10px 0; background: #fff; }
    .ct-painel h3 { margin: 0 0 6px; font-size: 15px; display: flex; align-items: center; gap: 6px; }
    .ct-semaf { display: flex; flex-wrap: wrap; gap: 6px; margin: 4px 0 8px; }
    .ct-semaf span { border: 1px solid #dadce0; border-radius: 99px; padding: 2px 10px 2px 6px; font-size: 12.5px;
      max-width: 100%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .ct-semaf i, .ct-fila i.b { display: inline-block; width: 11px; height: 11px; border-radius: 50%; margin-right: 5px;
      vertical-align: -1px; background: var(--c); }
    .ct-fila { list-style: none; margin: 0; padding: 0; }
    .ct-fila li { display: grid; grid-template-columns: 28px 1fr; gap: 2px 6px; padding: 7px 0; border-top: 1px solid #eee;
      font-size: 13px; }
    .ct-fila .p { font-weight: 700; font-size: 15px; color: #14532d; grid-row: span 2; }
    .ct-fila .q { color: #3c4043; word-break: break-word; }
    .ct-ajudas { display: flex; flex-wrap: wrap; align-items: center; gap: 4px; margin-top: 4px; }
    .ct-lista { margin: 4px 0 0; padding-left: 18px; font-size: 13px; } .ct-lista li { margin: 2px 0; word-break: break-word; }
  `;
  document.head.appendChild(estilo);

  const abas = $('.abas');
  const secHist = $('#aba-historico');
  if (!abas || !secHist) return;
  abas.insertAdjacentHTML('beforeend', '<button class="aba" data-aba="carteira" type="button" role="tab" aria-selected="false">Carteiras</button>');
  secHist.insertAdjacentHTML('afterend', '<section id="aba-carteira" class="conteudo" hidden><div id="ct"></div></section>');
  const sec = $('#aba-carteira');
  const raiz = $('#ct');

  document.addEventListener('click', (ev) => {
    const b = ev.target.closest('.aba');
    if (!b) return;
    try { b.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'smooth' }); } catch (e) { /* ok */ }
    sec.hidden = b.dataset.aba !== 'carteira';
    if (!sec.hidden) {
      ['#aba-nova', '#aba-historico', '#aba-redor', '#aba-conta', '#aba-pessoa'].forEach((s) => {
        const el = $(s); if (el) el.hidden = true;
      });
      document.querySelectorAll('.aba').forEach((x) => x.classList.toggle('ativa', x === b));
      lista();
    } else { tirarDoMapa(); }
  });
  // o app abriu outra tela sem clique na aba (Minha conta, Como usar, consulta do histórico): sai do mapa
  document.addEventListener('raiox:aba', (ev) => { if (ev.detail !== 'carteira') { sec.hidden = true; tirarDoMapa(); } });

  let CAT = null;
  let atual = null; // carteira aberta
  let espera = null;
  async function catalogo() { if (!CAT) CAT = await api('/api/carteiras/planos'); return CAT; }

  // ---------------------------------------------------------------- lista
  async function lista() {
    pararEspera();
    tirarDoMapa();
    atual = null;
    raiz.innerHTML = '<p class="dica">Carregando...</p>';
    let cs = [];
    try { cs = await api('/api/carteiras'); } catch (e) { raiz.innerHTML = `<p class="erro">${esc(e.message)}</p>`; return; }
    raiz.innerHTML = `
      <div class="ct-topo"><h2>Carteiras de fazendas</h2>
        <button class="btn primario peq" id="ct-nova" type="button">+ Nova carteira</button></div>
      <p class="dica">Um grupo de fazendas do mesmo cliente (usina, grupo familiar, cooperativa, banco) fica ligado: a
        plataforma refaz a varredura sozinha na periodicidade contratada e manda o relatório do que mudou.</p>
      ${cs.length ? cs.map(cartao).join('') : '<p class="dica">Nenhuma carteira ainda.</p>'}`;
    $('#ct-nova').addEventListener('click', () => formPlano(null));
    raiz.querySelectorAll('.ct-card').forEach((el) => el.addEventListener('click', () => abrir(el.dataset.id)));
  }

  function cartao(c) {
    const u = c.ultima;
    const cor = u && u.cor_geral;
    const cont = u && u.contagem ? contagem(u.contagem) : '';
    const prox = Object.values(c.agenda || {}).map((a) => a.proxima).filter(Boolean).sort()[0];
    return `<div class="ct-card" data-id="${esc(c.id)}" style="--c:${COR_HEX[cor] || '#8a8f98'}">
      <b>${esc(c.nome)}</b> ${c.ativa ? '' : '<span class="dica">(desligada)</span>'}
      <div class="ct-linha"><span>${esc(c.cliente || '')}</span><span>${c.n_fazendas} fazenda(s) · ${num(c.area_ha)} ha</span>
        <span>${esc(c.orcamento.resumo_plano)}</span><span>${reais(c.orcamento.total_mes)}/mês</span></div>
      <div class="ct-linha">${u ? `Última varredura ${quando(u.criado)}: ${u.status === 'pronto' ? selo(cor) + ' ' + cont : esc(u.status)}`
        : 'Ainda não varrida'}${c.ativa && prox ? ` · próxima ${dia(prox)}` : ''}</div></div>`;
  }

  function contagem(ct) {
    return ['critico', 'atencao', 'melhora'].filter((g) => ct[g]).map((g) =>
      `<span class="ct-chip" style="--c:${GRAV[g][1]}">${ct[g]} ${GRAV[g][0]}</span>`).join('') ||
      '<span class="dica">sem mudança importante</span>';
  }

  // ---------------------------------------------------------------- plano (nova carteira ou alterar)
  async function formPlano(c) {
    pararEspera();
    const cat = await catalogo();
    const plano = c ? c.plano : { modulos: { juridico: { periodo: 'semanal' } }, perfil: 'completo' };
    raiz.innerHTML = `
      <div class="ct-topo"><h2>${c ? 'Alterar plano' : 'Nova carteira'}</h2>
        <button class="link" id="ct-voltar" type="button">← Voltar</button></div>
      <label class="campo">Nome da carteira<input id="ct-nome" value="${esc(c ? c.nome : '')}"
        placeholder="Ex.: Usina Boa Vista - fornecedores"></label>
      <label class="campo">Cliente<input id="ct-cliente" value="${esc(c ? c.cliente : '')}" placeholder="Nome do cliente"></label>
      <label class="campo">Finalidade do Raio-X<select id="ct-perfil">${cat.perfis.map((p) =>
        `<option value="${esc(p.id)}"${p.id === (plano.perfil || 'completo') ? ' selected' : ''}>${esc(p.nome)}</option>`).join('')}
      </select></label>
      <div class="ct-sec">O que acompanhar e com que frequência</div>
      ${cat.modulos.map((m) => {
        const sel = plano.modulos[m.id];
        return `<div class="ct-mod"><label class="ch"><input type="checkbox" data-mod="${esc(m.id)}"${sel ? ' checked' : ''}>
          ${esc(m.icone)} ${esc(m.nome)}</label><div class="o">${esc(m.o_que)}${m.id === 'alertas' ?
            `<span class="ct-ajudas">O que é: alerta leve ${ajuda('alerta_leve')} DETER ${ajuda('deter')} foco de calor
              ${ajuda('foco_calor')} MapBiomas Alerta ${ajuda('mapbiomas_alerta')}</span>` : ''}</div>
          <select data-per="${esc(m.id)}">${m.periodos.map((p) => `<option value="${esc(p.id)}"${sel && sel.periodo === p.id ?
            ' selected' : ''}>${esc(p.nome)} · ${reais(p.preco_fazenda_mes)} por fazenda/mês</option>`).join('')}</select></div>`;
      }).join('')}
      <label class="campo">E-mails que recebem o relatório <span class="dica">(separe por vírgula)</span>
        <input id="ct-emails" value="${esc(c ? c.emails.join(', ') : '')}" placeholder="gerente@usina.com.br" inputmode="email"></label>
      <label class="campo">Celulares que recebem o resumo no WhatsApp <span class="dica">(até 5, com o código do
        país e o DDD, ex.: 55 82 99999-0000)</span>
        <input id="ct-telefones" value="${esc(c ? (c.telefones || []).join(', ') : '')}" placeholder="5582999990000"
          inputmode="tel"></label>
      <label class="campo">Endereço do sistema que recebe o resumo (webhook, opcional) ${ajuda('webhook')}
        <input id="ct-webhook" value="${esc(c ? c.webhook || '' : '')}" placeholder="https://sistema.banco.com.br/solum"
          inputmode="url"></label>
      <label class="campo">Mandar o aviso<select id="ct-avisar">
        <option value="sempre">Toda varredura</option>
        <option value="so_mudanca"${c && c.avisar === 'so_mudanca' ? ' selected' : ''}>Só quando mudar algo</option></select></label>
      <div class="ct-orc" id="ct-orc"></div>
      ${c ? '' : `<div class="ct-sim">Simular com <input id="ct-sim-n" type="number" min="1" max="500" value="10"> fazendas de
        <input id="ct-sim-ha" type="number" min="0" value="300"> ha</div>`}
      <div class="ct-acoes"><button class="btn primario" id="ct-salvar" type="button">${c ? 'Salvar plano' : 'Criar carteira'}</button></div>
      <p class="erro" id="ct-erro"></p>`;
    $('#ct-voltar').addEventListener('click', () => (c ? abrir(c.id) : lista()));
    const lerPlano = () => {
      const mods = {};
      raiz.querySelectorAll('[data-mod]').forEach((ch) => {
        if (ch.checked) mods[ch.dataset.mod] = { periodo: raiz.querySelector(`[data-per="${ch.dataset.mod}"]`).value };
      });
      return { modulos: mods, perfil: $('#ct-perfil').value };
    };
    const orc = async () => {
      const corpo = { plano: lerPlano() };
      if (c) corpo.fazendas = c.fazendas.filter((f) => f.ativa);
      else { corpo.n_fazendas = +$('#ct-sim-n').value || 1; corpo.area_media_ha = +$('#ct-sim-ha').value || 0; }
      try {
        const o = await json('/api/carteiras/orcamento', 'POST', corpo);
        $('#ct-orc').innerHTML = orcHtml(o, !c);
      } catch (e) { $('#ct-orc').innerHTML = `<span class="erro">${esc(e.message)}</span>`; }
    };
    raiz.querySelectorAll('[data-mod], [data-per], #ct-sim-n, #ct-sim-ha').forEach((el) => el.addEventListener('input', orc));
    orc();
    $('#ct-salvar').addEventListener('click', async () => {
      $('#ct-erro').textContent = '';
      const corpo = { nome: $('#ct-nome').value, cliente: $('#ct-cliente').value, plano: lerPlano(),
        emails: $('#ct-emails').value, telefones: $('#ct-telefones').value, webhook: $('#ct-webhook').value,
        avisar: $('#ct-avisar').value };
      try {
        const r = c ? await json('/api/carteiras/' + c.id, 'PATCH', corpo) : await json('/api/carteiras', 'POST', corpo);
        mostrar(r);
      } catch (e) { $('#ct-erro').textContent = e.message; }
    });
  }

  function orcHtml(o, simulacao) {
    return `${simulacao ? 'Simulação: ' : ''}<b class="t">${reais(o.total_mes)}</b> por mês · ${reais(o.total_ano)} por ano
      <span class="dica">${o.n_fazendas} fazenda(s), ${num(o.area_ha)} ha${o.desconto_pct ? ` · desconto de ${num(o.desconto_pct)}%
        por quantidade` : ''}${o.aplicou_minimo ? ` · mínimo mensal de ${reais(o.minimo_mes)}` : ''}</span>
      ${o.exemplo ? `<span class="dica">${esc(o.aviso)}</span>` : ''}`;
  }

  // ---------------------------------------------------------------- detalhe
  async function abrir(id) {
    try { mostrar(await api('/api/carteiras/' + id)); } catch (e) { raiz.innerHTML = `<p class="erro">${esc(e.message)}</p>`; }
  }

  async function mostrar(c) {
    atual = c;
    const cat = await catalogo();
    const rodando = c.rodadas.find((r) => r.status === 'fila' || r.status === 'rodando');
    raiz.innerHTML = `
      <div class="ct-topo"><h2>${esc(c.nome)}</h2><button class="link" id="ct-voltar" type="button">← Carteiras</button></div>
      <div class="ct-linha">${esc(c.cliente || '')} ${c.ativa ? '' : '<b>· desligada (não varre sozinha)</b>'}</div>
      ${painelHtml(c.painel)}
      <div class="ct-orc">${esc(c.orcamento.resumo_plano)}<br>${orcHtml(c.orcamento, false)}
        ${c.emails.length ? `<span class="dica">Relatório para ${esc(c.emails.join(', '))}${c.email_configurado ? '' :
          ' (o servidor ainda não tem e-mail configurado: o relatório fica aqui)'}</span>` : ''}
        ${(c.telefones || []).length ? `<span class="dica">WhatsApp para ${c.telefones.length} celular(es)${c.whatsapp_configurado ?
          '' : ' (o servidor ainda não tem WhatsApp configurado)'}</span>` : ''}
        ${c.webhook ? `<span class="dica">Webhook: ${esc(c.webhook)}${c.webhook_configurado ? '' :
          ' (o servidor ainda não tem a chave de assinatura: nada é enviado)'}</span>` : ''}</div>
      <div class="ct-acoes">
        <button class="btn primario" id="ct-varrer" type="button"${rodando || !c.n_fazendas ? ' disabled' : ''}>Varrer agora</button>
        <button class="btn peq" id="ct-plano" type="button">Alterar plano</button>
        <button class="btn peq" id="ct-liga" type="button">${c.ativa ? 'Desligar' : 'Religar'}</button>
      </div>
      <div id="ct-andamento"></div>
      <p class="erro" id="ct-erro"></p>
      <div class="ct-sec">Fazendas (${c.n_fazendas})</div>
      <div id="ct-fazendas">${c.fazendas.map((f) => fazendaHtml(f, cat)).join('') ||
        '<p class="dica">Adicione as fazendas do grupo abaixo.</p>'}</div>
      <div class="ct-add">
        <label class="btn peq">Enviar arquivo com as fazendas (KML, KMZ, SHP em zip, GeoJSON)
          <input id="ct-arq" type="file" multiple accept=".kml,.kmz,.zip,.geojson,.json,.gpkg,.shp,.dbf,.shx,.prj" hidden></label>
        <span class="dica">Cada polígono vira uma fazenda, com o nome que estiver no arquivo.</span>
        <label class="btn peq">Adicionar fazendas por planilha (CSV ou Excel)
          <input id="ct-planilha" type="file" accept=".csv,.txt,.xlsx" hidden></label>
        <span class="dica">Uma coluna <b>car</b> com o código do CAR de cada fazenda; se quiser, também <b>nome</b>,
          <b>cultura</b> (cana, soja ou milho), <b>plantio</b> e <b>colheita</b> (dd/mm/aaaa). O desenho de cada
          fazenda vem do SICAR. <a href="${MODELO}" download="modelo-carteira.csv">Baixar modelo</a></span>
        <div id="ct-lote"></div>
        <select id="ct-consulta"><option value="">...ou trazer de uma consulta já feita</option></select>
      </div>
      <div class="ct-sec">Varreduras</div>
      <div id="ct-rodadas">${c.rodadas.map(rodadaHtml).join('') || '<p class="dica">Nenhuma varredura ainda.</p>'}</div>`;
    $('#ct-voltar').addEventListener('click', lista);
    $('#ct-plano').addEventListener('click', () => formPlano(c));
    $('#ct-liga').addEventListener('click', async () => {
      try { mostrar(c.ativa ? await json(`/api/carteiras/${c.id}/arquivar`, 'POST') :
        await json('/api/carteiras/' + c.id, 'PATCH', { ativa: true })); } catch (e) { $('#ct-erro').textContent = e.message; }
    });
    $('#ct-varrer').addEventListener('click', async () => {
      try { await json(`/api/carteiras/${c.id}/varrer`, 'POST'); abrir(c.id); } catch (e) { $('#ct-erro').textContent = e.message; }
    });
    $('#ct-arq').addEventListener('change', async (ev) => {
      const fd = new FormData();
      [...ev.target.files].forEach((f) => fd.append('arquivos', f));
      await adicionar({ method: 'POST', body: fd });
    });
    $('#ct-planilha').addEventListener('change', async (ev) => {
      const arq = ev.target.files[0];
      if (!arq) return;
      const fd = new FormData();
      fd.append('arquivo', arq);
      $('#ct-erro').textContent = '';
      $('#ct-lote').innerHTML = '<p class="dica">Buscando cada código no SICAR... pode levar alguns minutos.</p>';
      try {
        const r = await api(`/api/carteiras/${c.id}/fazendas/planilha`, { method: 'POST', body: fd });
        await mostrar(r.carteira);
        $('#ct-lote').innerHTML = loteHtml(r);
      } catch (e) { $('#ct-lote').innerHTML = ''; $('#ct-erro').textContent = e.message; }
    });
    consultas();
    $('#ct-consulta').addEventListener('change', async (ev) => {
      if (!ev.target.value) return;
      await adicionar({ method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ consulta: ev.target.value }) });
    });
    ligarFazendas(c);
    desenhar(c.id);
    if (rodando) acompanhar(c.id, rodando.id);
  }

  // semáforo de cada fazenda e a fila "Quem olhar primeiro" (o mais grave, depois o alerta mais recente, depois a área)
  function painelHtml(pn) {
    if (!pn || !pn.fazendas || !pn.fazendas.length) return '';
    const fila = pn.ranking.slice(0, 10);
    return `<div class="ct-painel"><h3>Quem olhar primeiro ${ajuda('alerta_leve')}</h3>
      <div class="ct-semaf">${pn.fazendas.map((f) => `<span title="${esc(COR_TXT[f.cor] || '')}" style="--c:${COR_HEX[f.cor] ||
        '#8a8f98'}"><i></i>${esc(f.nome)}</span>`).join('')}</div>
      ${fila.length ? `<ol class="ct-fila">${fila.map((f) => `<li><span class="p">${f.posicao}</span>
        <span><i class="b" style="--c:${COR_HEX[f.cor] || '#8a8f98'}"></i><b>${esc(f.nome)}</b>
          <span class="ct-chip" style="--c:${GRAV[f.gravidade][1]}">${f.gravidade === 'critico' ? 'crítico' : 'atenção'}</span></span>
        <span class="q">${esc(f.motivo)}<span class="dica"> · ${f.ultimo_alerta ? 'último alerta ' + dataBr(f.ultimo_alerta) + ' · ' : ''}${num(f.area_ha, 1)} ha</span></span>
        </li>`).join('')}</ol>${pn.ranking.length > fila.length ? `<p class="dica">e mais ${pn.ranking.length - fila.length}
          no relatório do grupo</p>` : ''}` : '<p class="dica">Nenhuma fazenda pede atenção agora.</p>'}
      <p class="dica">Situação de ${esc(pn.data || '-')}. Verde: nada encontrado. Amarelo: conferir. Vermelho: problema
        sério. Cinza: a fonte não respondeu ou ainda sem varredura ${ajuda('semaforo')}</p></div>`;
  }

  function fazendaHtml(f, cat) {
    return `<div class="ct-faz" data-fid="${esc(f.id)}"><span class="n">${esc(f.nome)}
        <small>${num(f.area_ha, 1)} ha${f.car ? ' · ' + esc(f.car.slice(0, 18)) + '…' : ''}</small></span>
      <select data-campo="cultura" aria-label="Cultura"><option value="">sem lavoura</option>${cat.culturas.map((x) =>
        `<option value="${esc(x.id)}"${f.cultura === x.id ? ' selected' : ''}>${esc(x.nome)}</option>`).join('')}</select>
      <button class="link" data-tirar type="button" aria-label="Tirar da carteira">tirar</button>
      ${f.cultura ? `<details><summary>Datas declaradas (crédito rural)</summary>
        Plantio <input type="date" data-campo="plantio" value="${esc(f.plantio || '')}">
        Colheita <input type="date" data-campo="colheita" value="${esc(f.colheita || '')}"></details>` : ''}</div>`;
  }

  function ligarFazendas(c) {
    raiz.querySelectorAll('.ct-faz').forEach((el) => {
      const fid = el.dataset.fid;
      el.querySelectorAll('[data-campo]').forEach((inp) => inp.addEventListener('change', async () => {
        try { mostrar(await json(`/api/carteiras/${c.id}/fazendas/${fid}`, 'PATCH', { [inp.dataset.campo]: inp.value }));
        } catch (e) { $('#ct-erro').textContent = e.message; }
      }));
      el.querySelector('[data-tirar]').addEventListener('click', async () => {
        if (!confirm('Tirar esta fazenda da carteira? Os relatórios antigos continuam guardados.')) return;
        try { mostrar(await api(`/api/carteiras/${c.id}/fazendas/${fid}`, { method: 'DELETE' })); }
        catch (e) { $('#ct-erro').textContent = e.message; }
      });
    });
  }

  // modelo da planilha (código fictício, só para mostrar o formato)
  const MODELO = 'data:text/csv;charset=utf-8,' + encodeURIComponent('\ufeffcar;nome;cultura;plantio;colheita\n' +
    'AL-2702306-0123456789ABCDEF0123456789ABCDEF;Fazenda Exemplo;cana;01/03/2026;15/08/2027\n');

  function loteHtml(r) {
    const ok = r.adicionadas.length;
    const ruins = r.problemas || [];
    return `<div class="ct-orc"><b>${ok} fazenda(s) adicionada(s)</b> de ${r.n_linhas} linha(s) da planilha.
      ${ruins.length ? `<div class="ct-sec">Não entraram (${ruins.length})</div><ul class="ct-lista">${ruins.map((p) =>
        `<li>Linha ${p.linha}${p.car ? ' · ' + esc(p.car) : ''}: ${esc(p.motivo)}</li>`).join('')}</ul>` : ''}
      ${(r.avisos || []).length ? `<ul class="ct-lista dica">${r.avisos.map((a) => `<li>${esc(a)}</li>`).join('')}</ul>` : ''}
    </div>`;
  }

  async function adicionar(opts) {
    $('#ct-erro').textContent = '';
    try {
      const r = await api(`/api/carteiras/${atual.id}/fazendas`, opts);
      await mostrar(r.carteira);
      if (r.avisos && r.avisos.length) $('#ct-erro').textContent = r.avisos.join(' ');
    } catch (e) { $('#ct-erro').textContent = e.message; }
  }

  async function consultas() {
    try {
      const l = await api('/api/consultas?limite=50');
      $('#ct-consulta').insertAdjacentHTML('beforeend', l.filter((q) => q.status === 'pronto').map((q) =>
        `<option value="${esc(q.id)}">${esc(q.titulo)} (${q.n_imoveis} imóvel(is), ${quando(q.criado)})</option>`).join(''));
    } catch (e) { /* sem histórico: só o arquivo */ }
  }

  function rodadaHtml(r) {
    const base = `/api/carteiras/${atual.id}/arquivos/`;
    const cor = r.status === 'pronto' ? COR_HEX[r.cor_geral] : '#8a8f98';
    const e2 = r.entrega || {};
    const ent = [['E-mail', e2], ['WhatsApp', e2.whatsapp], ['Webhook', e2.webhook]]
      .filter(([, x]) => x && x.status && x.status !== 'sem_destinatario')
      .map(([n, x]) => `<div class="dica">${n}: ${esc(x.msg)}</div>`).join('');
    return `<div class="ct-rod" style="--c:${cor}"><b>${quando(r.criado)}</b> · ${r.motivo === 'agendada' ? 'automática' : 'manual'}
      · ${esc(r.modulos.map((m) => (m === 'juridico' ? 'jurídico' : m)).join(' + '))}
      ${r.status === 'pronto' ? `<div>${contagem(r.contagem || {})}</div><p>${esc(r.narrativa)}</p>
        <a class="btn peq" href="${base + encodeURI(r.arquivos.html)}" target="_blank" rel="noopener">Abrir relatório do grupo</a>
        <a class="btn peq" href="${base + encodeURI(r.arquivos.csv)}" download>Planilha</a>${ent}` :
        r.status === 'erro' ? `<p class="erro">${esc(r.erro)}</p>` : `<div class="dica">${esc(r.status)}</div>`}</div>`;
  }

  function pararEspera() { if (espera) { clearTimeout(espera); espera = null; } }
  function acompanhar(cid, rid) {
    pararEspera();
    const passo = async () => {
      if (!atual || atual.id !== cid || sec.hidden) return;
      try {
        const r = await api(`/api/carteiras/${cid}/rodadas/${rid}`);
        if (r.status === 'fila' || r.status === 'rodando') {
          $('#ct-andamento').innerHTML = `<div class="dica">Varrendo as fazendas... ${num(r.progresso)}%
            (o Raio-X de cada fazenda entra na fila das consultas; a lavoura usa imagens de satélite)</div>
            <div class="ct-barra"><i style="width:${Math.max(3, r.progresso || 0)}%"></i></div>
            <button class="link" id="ct-cancelar" type="button">cancelar</button>`;
          $('#ct-cancelar').addEventListener('click', () => json(`/api/carteiras/${cid}/rodadas/${rid}/cancelar`, 'POST'));
          espera = setTimeout(passo, 3000);
        } else { abrir(cid); }
      } catch (e) { espera = setTimeout(passo, 6000); }
    };
    passo();
  }

  // ---------------------------------------------------------------- mapa
  let camada = null;
  function tirarDoMapa() { if (camada && mapa) { mapa.removeLayer(camada); } camada = null; }
  async function desenhar(cid) {
    tirarDoMapa();
    if (!mapa || !window.L) return;
    try {
      const gj = await api(`/api/carteiras/${cid}/mapa`);
      if (!gj.features.length || !atual || atual.id !== cid) return;
      camada = L.geoJSON(gj, {
        style: (f) => ({ color: COR_HEX[f.properties.cor] || '#14532d', weight: 2, fillOpacity: f.properties.ativa ? 0.18 : 0.04 }),
        onEachFeature: (f, l) => l.bindTooltip(`${esc(f.properties.nome)} · ${num(f.properties.area_ha, 1)} ha`),
      }).addTo(mapa);
      mapa.fitBounds(camada.getBounds(), { padding: [20, 20], maxZoom: 15 });
    } catch (e) { /* mapa é só apoio */ }
  }
})();
