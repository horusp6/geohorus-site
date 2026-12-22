/* Páginas concursos.html, eventos.html / events.html, ferramentas.html / tools.html e tendencias.html / trends.html.
   Um motor só: <html data-pagina="..."> diz qual lista desenhar. Precisa do comum.js antes.
   Link direto: ?q=qgis&area=geo&uf=AL (os filtros vão para o endereço) e #id abre o item.
   ATENÇÃO: o site guarda .js por um dia. Se mexer aqui, salve com nome novo e troque em scripts/gerar_portal.py. */
'use strict';

(() => {
  const P = PORTAL;
  const { el, fora, campo, data, dias } = P;
  const EN = document.documentElement.lang === 'en';
  const PAG = document.documentElement.dataset.pagina;
  const $ = (id) => document.getElementById(id);
  const L = (pt, en) => (EN ? en : pt);
  const c = (o, k) => campo(o, k, EN);

  const AREA_CONC = { geo: 'Geo e mapas', ambiental: 'Meio ambiente', agraria: 'Agrária e florestal', agua: 'Água', geologia: 'Geologia', ensino: 'Professor', restauracao: 'Restauração', clima: 'Clima', pesquisa: 'Pesquisa' };
  const AREA_EV = {
    geo: ['Geoprocessamento', 'GIS'], sensoriamento: ['Sensoriamento remoto', 'Remote sensing'], ambiental: ['Meio ambiente', 'Environment'],
    restauracao: ['Restauração', 'Restoration'], agua: ['Água', 'Water'], clima: ['Clima', 'Climate'], geologia: ['Geologia', 'Geology'], agro: ['Agro', 'Agriculture'], drones: ['Drones', 'Drones'],
  };
  const NIVEL = { medio: 'médio', tecnico: 'técnico', superior: 'superior' };
  const IDIOMA_EN = { 'inglês': 'English', 'português': 'Portuguese', espanhol: 'Spanish', 'alemão': 'German', 'francês': 'French' };
  const RODA = { windows: 'Windows', mac: 'Mac', linux: 'Linux', web: L('navegador', 'browser'), android: 'Android', ios: 'iPhone' };

  const dl = (pares) => { const d = el('dl'); for (const [r, v] of pares) if (v) d.append(el('dt', null, r), el('dd', null, v)); return d.children.length ? d : null; };
  const tag = (txt, cls) => el('span', { class: 'tag' + (cls ? ' ' + cls : '') }, txt);
  const conferido = (x, extra) => el('p', { class: 'fonte' }, extra || null, x.conferido ? L('Conferido em ', 'Checked ') + data(x.conferido, EN) : null);
  const mais = (rot, ...f) => { const d = f.filter(Boolean); return d.length ? el('details', null, el('summary', null, rot), ...d) : null; };

  /* ---------- as quatro listas ---------- */
  const PAGINAS = {
    concursos: {
      arquivos: ['concursos.json', 'vagas.json'],
      itens: ([C, V]) => P.concursos(C, V),
      texto: (x) => [x.titulo, x.orgao, x.local, P.UFS[x.uf], x.vagas, x.pede, x.obs, ...(x.areas || []).map((a) => AREA_CONC[a])],
      filtros: [
        { k: 'sit', ops: () => [['', 'Todos'], ['aberto', 'Inscrição aberta'], ['em_breve', 'Abre em breve'], ['previsto', 'Previstos'], ['suspenso', 'Suspensos']], passa: (x, v) => x.sit === v },
        { k: 'area', ops: () => [['', 'Todas as áreas'], ...Object.entries(AREA_CONC)], passa: (x, v) => (x.areas || []).includes(v) },
        { k: 'uf', seletor: 'Estado', ops: (T) => [['', 'Todos os estados'], ...[...new Set(T.map((x) => x.uf).filter(Boolean))].sort((a, b) => P.UFS[a].localeCompare(P.UFS[b], 'pt')).map((u) => [u, P.UFS[u]])], passa: (x, v) => x.uf === v },
      ],
      grupos: (l) => [['aberto', 'Inscrição aberta'], ['em_breve', 'Abre em breve'], ['previsto', 'Previstos, ainda sem edital'], ['suspenso', 'Suspensos']].map(([k, n]) => [n, l.filter((x) => x.sit === k)]),
      total: (n) => `${n} ${n === 1 ? 'concurso ou seleção' : 'concursos e seleções'}`,
      item: (x) => {
        const n = x.prazo ? dias(x.prazo) : null;
        const lado = x.sit === 'aberto' ? [data(x.prazo, false, true), P.fecha(n), n <= 7 ? 'urg' : ''] : x.sit === 'em_breve' ? [data(x.abre, false, true), `abre em ${dias(x.abre)} ${dias(x.abre) === 1 ? 'dia' : 'dias'}`, ''] : x.sit === 'previsto' ? ['Previsto', 'sem data', 'leve'] : ['Suspenso', 'sem data', 'leve'];
        return linha(x, lado, el('h3', null, fora(x.link, x.titulo)),
          el('p', { class: 'onde' }, el('strong', null, x.orgao), x.local && !String(x.orgao).includes(x.local) ? ', ' + x.local : ''),
          dl([['Vagas', x.vagas], ['Paga', x.paga], ['Inscrição', x.prazo ? (x.abre ? `${data(x.abre)} a ${data(x.prazo)}` : `até ${data(x.prazo)}`) : '']]),
          x.sit === 'previsto' || x.sit === 'suspenso' ? el('p', { class: 'obs' }, x.obs) : null,
          mais('Requisitos, taxa e prova', dl([['Pede', x.pede], ['Nível', (x.nivel || []).map((v) => NIVEL[v]).join(' e ')], ['Taxa', x.taxa], ['Prova', x.prova ? data(x.prova) : ''], ['Atenção', x.sit === 'previsto' || x.sit === 'suspenso' ? '' : x.obs]]), conferido(x, x.fonte ? `Fonte: ${x.fonte}. ` : null)),
          el('div', { class: 'acoes' }, fora(x.link, x.sit === 'aberto' || x.sit === 'em_breve' ? 'Ir ao site da inscrição' : 'Site do órgão', 'btn'), x.edital && x.edital !== x.link ? fora(x.edital, 'Abrir o edital', 'btn leve') : null));
      },
    },

    eventos: {
      arquivos: ['eventos.json'],
      itens: ([E]) => P.eventos(E),
      texto: (x) => [x.nome, x.nome_en, x.local, x.local_en, x.pais, x.pais_en, x.o_que, x.o_que_en, x.organiza, ...x.areas.map((a) => (AREA_EV[a] || [a]).join(' '))],
      filtros: [
        { k: 'onde', ops: () => [['', L('Tudo', 'All')], ['br', L('No Brasil', 'In Brazil')], ['mundo', L('Fora do Brasil', 'Outside Brazil')], ['online', L('Dá para ver online', 'Online or hybrid')]], passa: (x, v) => (v === 'online' ? x.modo !== 'presencial' : x.regiao === v && (v === 'br' || x.modo !== 'online')) },
        { k: 'area', ops: () => [['', L('Todas as áreas', 'All fields')], ...Object.entries(AREA_EV).map(([k, v]) => [k, L(...v)])], passa: (x, v) => x.areas.includes(v) },
        { k: 'extra', ops: () => [['', L('Qualquer um', 'Any')], ['resumo', L('Ainda aceita trabalho', 'Abstracts still open')], ['gratis', L('De graça', 'Free')]], passa: (x, v) => (v === 'gratis' ? x.gratis === true : !!x.resumo_ate && dias(x.resumo_ate) >= 0) },
      ],
      grupos: (l) => {
        const m = new Map();
        for (const x of l) { const k = x.inicio ? P.mesLongo(x.inicio, EN) : L('Confirmado, falta a data', 'Confirmed, date to come'); if (!m.has(k)) m.set(k, []); m.get(k).push(x); }
        return [...m];
      },
      total: (n) => L(`${n} ${n === 1 ? 'evento' : 'eventos'}, do mais perto para o mais longe`, `${n} ${n === 1 ? 'event' : 'events'}, soonest first`),
      item: (x) => {
        const resumo = x.resumo_ate && dias(x.resumo_ate) >= 0; const desc = x.desconto_ate && dias(x.desconto_ate) >= 0;
        const lado = x.inicio ? [data(x.inicio, EN, true), x.fim && x.fim !== x.inicio ? L('até ', 'to ') + data(x.fim, EN, true) : L('um dia', 'one day'), ''] : [x.id.match(/20\d\d/) ? x.id.match(/20\d\d/)[0] : '', L('data a sair', 'date to come'), 'leve'];
        const idioma = x.idioma ? (EN ? IDIOMA_EN[x.idioma] || x.idioma : x.idioma) : '';
        return linha(x, lado, el('h3', null, fora(x.link, c(x, 'nome'))),
          el('p', { class: 'onde' }, el('strong', null, c(x, 'local')), x.regiao !== 'br' && x.pais && !c(x, 'local').includes(c(x, 'pais')) ? ', ' + c(x, 'pais') : ''),
          el('p', { class: 'txt' }, c(x, 'o_que')),
          c(x, 'obs') ? el('p', { class: 'obs' }, c(x, 'obs')) : null,
          el('div', { class: 'etq' }, x.modo === 'hibrido' ? tag(L('Presencial e online', 'On site and online')) : null, x.modo === 'online' && c(x, 'local') !== 'Online' ? tag('Online') : null, x.gratis === true ? tag(L('De graça', 'Free'), 'open') : null,
            resumo ? tag(L('Trabalhos até ', 'Abstracts by ') + data(x.resumo_ate, EN), dias(x.resumo_ate) <= 14 ? 'urg' : 'soon') : null,
            desc ? tag(L('Preço menor até ', 'Early price until ') + data(x.desconto_ate, EN), 'watch') : null),
          mais(L('Preço, idioma e quem organiza', 'Price, language and organiser'), dl([[L('Preço', 'Price'), c(x, 'preco')], [L('Idioma', 'Language'), idioma], [L('Organiza', 'Organiser'), c(x, 'organiza')]]), conferido(x)),
          el('div', { class: 'acoes' }, fora(x.link, L('Site do evento', 'Event website'), 'btn'), x.inicio ? fora(agenda(x), L('Pôr na agenda', 'Add to calendar'), 'btn leve') : null));
      },
    },

    ferramentas: {
      arquivos: ['ferramentas.json'],
      itens: ([F]) => F.ferramentas,
      texto: (x) => [x.nome, x.nome_en, x.quem, x.serve, x.serve_en, x.comecar, x.comecar_en, x.licenca, ...(DADOS[0].categorias.filter((k) => k.id === x.categoria).flatMap((k) => [k.nome, k.nome_en]))],
      filtros: [
        { k: 'cat', ops: () => [['', L('Todas', 'All')], ...DADOS[0].categorias.map((k) => [k.id, c(k, 'nome')])], passa: (x, v) => x.categoria === v },
        { k: 'tipo', ops: () => [['', L('Qualquer nível', 'Any level')], ['iniciante', L('Boa para começar', 'Good for beginners')], ['aberto', L('Código aberto', 'Open source')], ['web', L('Sem instalar', 'Nothing to install')], ['celular', L('No celular', 'On the phone')], ['portugues', L('Em português', 'In Portuguese')]],
          passa: (x, v) => (v === 'iniciante' ? x.nivel === 'iniciante' : v === 'aberto' ? x.aberto === true : v === 'portugues' ? x.portugues === true : v === 'web' ? (x.roda || []).includes('web') : (x.roda || []).some((r) => r === 'android' || r === 'ios')) },
      ],
      grupos: (l) => DADOS[0].categorias.map((k) => [c(k, 'nome'), l.filter((x) => x.categoria === k.id)]),
      total: (n) => L(`${n} ${n === 1 ? 'ferramenta' : 'ferramentas'}`, `${n} ${n === 1 ? 'tool' : 'tools'}`),
      classe: 'duas',
      item: (x) => {
        const custo = x.status === 'em_breve' ? [L('Em breve', 'Coming soon'), 'soon'] : x.custo === 'gratis' ? [L('Grátis', 'Free'), 'open'] : x.custo === 'gratis_limite' ? [L('Grátis com limite', 'Free with limits'), 'watch'] : [L('Pago', 'Paid'), ''];
        return el('article', { class: 'ferr', id: x.id },
          el('div', { class: 'cab' }, el('h3', null, x.link ? fora(x.link, c(x, 'nome')) : c(x, 'nome')), tag(...custo)),
          el('p', { class: 'txt' }, c(x, 'serve')),
          c(x, 'comecar') ? el('p', { class: 'comeco' }, el('strong', null, L('Para começar: ', 'To start: ')), c(x, 'comecar')) : null,
          mais(L('Ver detalhes', 'Details'), dl([[L('Quem faz', 'Made by'), c(x, 'quem')], [L('Roda em', 'Runs on'), (x.roda || []).map((r) => RODA[r] || r).join(', ')], [L('Licença', 'Licence'), x.licenca], [L('Versão', 'Version'), x.versao], [L('Atenção', 'Note'), c(x, 'atencao')]]), conferido(x)));
      },
    },

    tendencias: {
      arquivos: ['tendencias.json'],
      itens: ([T]) => T.tendencias,
      texto: (x) => [x.titulo, x.titulo_en, x.o_que, x.o_que_en, x.muda, x.muda_en, x.teste, x.teste_en, x.fonte],
      filtros: [
        { k: 'tema', ops: () => [['', L('Tudo', 'All')], ...DADOS[0].temas.map((k) => [k.id, c(k, 'nome')])], passa: (x, v) => x.tema === v },
        { k: 'onde', ops: () => [['', L('Brasil e mundo', 'Brazil and world')], ['br', L('Só Brasil', 'Brazil only')], ['mundo', L('Só mundo', 'World only')]], passa: (x, v) => x.alcance === v },
      ],
      grupos: (l) => { const m = new Map(); for (const x of l) { const k = P.mesLongo(x.data, EN); if (!m.has(k)) m.set(k, []); m.get(k).push(x); } return [...m]; },
      total: (n) => L(`${n} ${n === 1 ? 'novidade' : 'novidades'}, da mais nova para a mais antiga`, `${n} ${n === 1 ? 'update' : 'updates'}, newest first`),
      item: (x) => {
        const tema = DADOS[0].temas.find((k) => k.id === x.tema);
        return linha(x, [x.so_mes ? P.MES[EN ? 'en' : 'pt'][+x.data.slice(5, 7) - 1] : data(x.data, EN, true), tema ? c(tema, 'nome') : '', 'calmo'],
          el('h3', null, fora(x.link, c(x, 'titulo'))),
          el('p', { class: 'txt' }, c(x, 'o_que')),
          c(x, 'muda') ? el('p', { class: 'txt' }, el('strong', null, L('O que muda para você: ', 'What it changes for you: ')), c(x, 'muda')) : null,
          c(x, 'teste') ? el('p', { class: 'teste' }, el('strong', null, L('Para testar: ', 'Try it: ')), c(x, 'teste')) : null,
          el('p', { class: 'fonte' }, L('Fonte: ', 'Source: '), fora(x.link, c(x, 'fonte'))));
      },
    },
  };

  /* linha com a data ao lado: a data é o que a pessoa procura primeiro */
  function linha(x, [forte, fraco, cls], ...corpo) {
    return el('article', { class: 'linha', id: x.id }, el('div', { class: 'lado' + (cls ? ' ' + cls : '') }, el('b', null, forte), el('span', null, fraco)), el('div', { class: 'corpo' }, ...corpo));
  }
  function agenda(x) {
    const f = new Date(`${x.fim || x.inicio}T12:00:00Z`); f.setUTCDate(f.getUTCDate() + 1); // na agenda, o último dia é exclusivo
    const s = new URLSearchParams({ action: 'TEMPLATE', text: c(x, 'nome'), dates: `${x.inicio.replaceAll('-', '')}/${f.toISOString().slice(0, 10).replaceAll('-', '')}`, location: c(x, 'local'), details: x.link });
    return 'https://calendar.google.com/calendar/render?' + s;
  }

  /* ---------- motor: busca, filtros, endereço ---------- */
  const pg = PAGINAS[PAG];
  let DADOS = []; let TODOS = [];
  const url = new URLSearchParams(location.search);
  const estado = { q: url.get('q') || '' };
  for (const f of pg.filtros) estado[f.k] = url.get(f.k) || '';

  const passa = (x, e) => pg.filtros.every((f) => !e[f.k] || f.passa(x, e[f.k])) && P.casa(e.q, x._t);
  const contar = (muda) => TODOS.filter((x) => passa(x, { ...estado, ...muda })).length;
  function gravar() {
    const p = new URLSearchParams();
    for (const [k, v] of Object.entries(estado)) if (v) p.set(k, v);
    history.replaceState(null, '', location.pathname + (String(p) ? '?' + p : ''));
  }
  function desenharFiltros() {
    for (const f of pg.filtros) {
      const box = $('f-' + f.k);
      const ops = f.ops(TODOS).filter(([v]) => v === '' || v === estado[f.k] || TODOS.some((x) => f.passa(x, v)));
      if (f.seletor) {
        const s = el('select', { 'aria-label': f.seletor, id: `s-${f.k}` }, ...ops.map(([v, n]) => el('option', { value: v, selected: v === estado[f.k] ? '' : null }, v ? `${n} (${contar({ [f.k]: v })})` : n)));
        s.addEventListener('change', () => { estado[f.k] = s.value; mudou(`s-${f.k}`); });
        box.replaceChildren(s);
      } else {
        box.replaceChildren(...ops.map(([v, n]) => {
          const b = el('button', { type: 'button', id: `b-${f.k}-${v || 'tudo'}`, 'aria-pressed': String(estado[f.k] === v) }, n, v ? el('span', { class: 'n' }, contar({ [f.k]: v })) : null);
          b.addEventListener('click', () => { estado[f.k] = estado[f.k] === v ? '' : v; mudou(b.id); });
          return b;
        }));
      }
    }
  }
  function mudou(foco) { gravar(); desenhar(); if (foco && $(foco)) $(foco).focus(); }
  function desenhar() {
    desenharFiltros();
    const l = TODOS.filter((x) => passa(x, estado));
    const limpo = Object.values(estado).every((v) => !v);
    $('total').replaceChildren(l.length ? pg.total(l.length) + '.' : L('Nada com esse filtro.', 'Nothing matches this filter.'));
    if (!limpo) {
      const b = el('button', { type: 'button', class: 'limpar' }, L('Limpar filtros', 'Clear filters'));
      b.addEventListener('click', () => { for (const k of Object.keys(estado)) estado[k] = ''; $('busca').value = ''; mudou('busca'); });
      $('total').append(' ', b);
    }
    $('lista').replaceChildren(...pg.grupos(l).filter(([, x]) => x.length).map(([nome, itens]) => el('section', { class: 'grupo' }, el('h2', null, nome, el('span', { class: 'n' }, itens.length)), el('div', { class: pg.classe || 'fila' }, ...itens.map(pg.item)))));
  }
  function irPara() {
    const id = decodeURIComponent(location.hash.slice(1));
    const alvo = id && $(id);
    for (const x of document.querySelectorAll('.achado')) x.classList.remove('achado');
    if (!alvo || !alvo.closest('#lista')) return;
    alvo.classList.add('achado');
    alvo.scrollIntoView({ block: 'center' });
  }

  async function comecar() {
    try {
      DADOS = await Promise.all(pg.arquivos.map((a, i) => (i ? P.lerOuNada(a) : P.ler(a))));
      TODOS = pg.itens(DADOS).map((x) => ({ ...x, _t: P.semAcento(pg.texto(x).filter(Boolean).join(' ')) }));
      $('atual-txt').textContent = L('Lista conferida em ', 'List checked on ') + data(DADOS[0].atualizado, EN);
      $('busca').value = estado.q;
      let espera;
      $('busca').addEventListener('input', () => { clearTimeout(espera); espera = setTimeout(() => { estado.q = $('busca').value.trim(); gravar(); desenhar(); }, 120); });
      desenhar(); irPara();
      window.addEventListener('hashchange', irPara);
    } catch {
      $('total').textContent = L('Não deu para carregar a lista agora. Recarregue a página.', 'The list could not load. Please reload the page.');
      $('atual-txt').textContent = L('sem conexão', 'offline');
    }
  }
  P.email(PAG);
  const aqui = document.querySelector('.menu [aria-current]'); // no celular o menu rola de lado: mostra onde a pessoa está
  if (aqui) aqui.parentNode.scrollLeft = aqui.offsetLeft - aqui.parentNode.offsetLeft - 60;
  comecar();
})();
