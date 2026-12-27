/* Aba Início do Radar: busca em tudo, régua de prazos, seções com contagem, novidades e próximos eventos.
   Carrega DEPOIS do comum.js e ANTES do radar-*.js, que chama inicio() e passa o idioma e a região.
   ATENÇÃO: o site guarda .js por um dia. Se mexer aqui, salve com nome novo e troque no index.html. */
'use strict';

const INICIO = (() => {
  const P = PORTAL;
  const { el, fora, campo, data, dias } = P;
  const $ = (id) => document.getElementById(id);
  const SEMANAS = 8;
  let en = false; let area = 'br'; let D = null; let semana = null; let tudoAberto = false; let indice = null;
  const L = (pt, ing) => (en ? ing : pt);
  const c = (o, k) => campo(o, k, en);
  const pag = (pt, ing) => (en ? ing : pt);

  const NOMES = {
    concursos: ['Concurso', 'Public exam'], vagas: ['Vaga', 'Job'], editais: ['Edital', 'Funding'], trabalhos: ['Envio de trabalho', 'Abstracts'],
  };

  async function carregar() {
    const nomes = ['concursos.json', 'vagas.json', 'eventos.json', 'ferramentas.json', 'tendencias.json', 'dados.json', 'cursos-lista.json', 'novidades.json', '../mapa-editais/editais.json', 'internacional.json', 'cursos.json'];
    const r = await Promise.all(nomes.map(P.lerOuNada));
    const [C, V, E, F, T, DA, CL, N, ED, I, CU] = r;
    return { C, V, E, F, T, DA, CL, N, ED, I, CU };
  }
  const temConcurso = () => !en && area === 'br';
  const minhasVagas = () => P.vagas(D.V).filter((v) => (area === 'mundo' || (area === 'br' ? v.regiao === 'br' : v.regiao === 'mundo')) && !(temConcurso() && v.tipo === 'concurso'));
  const linkVaga = (v) => `${pag('vagas.html', 'jobs.html')}?onde=${v.regiao}`;

  /* ---------- régua de prazos: cada ponto é um prazo no seu dia ---------- */
  function prazos() {
    const l = [];
    const poe = (tipo, prazo, titulo, quem, url, externo) => { if (!prazo) return; const n = dias(prazo); if (n >= 0 && n < SEMANAS * 7) l.push({ tipo, prazo, n, titulo, quem, url, externo }); };
    if (temConcurso()) for (const x of P.concursos(D.C, D.V)) if (x.sit === 'aberto' || x.sit === 'em_breve') poe('concursos', x.prazo, x.titulo, x.orgao, 'concursos.html#' + x.id);
    for (const v of minhasVagas()) poe('vagas', v.prazo, c(v, 'titulo'), c(v, 'empregador'), v.link, true);
    for (const e of P.editais(D.ED, D.I, area, en)) poe('editais', e.prazo, e.titulo, e.quem, e.link, true);
    for (const e of P.eventos(D.E)) poe('trabalhos', e.resumo_ate, c(e, 'nome'), c(e, 'local'), pag('eventos.html#', 'events.html#') + e.id);
    return l.sort((a, b) => a.n - b.n || a.titulo.localeCompare(b.titulo));
  }
  function regua() {
    const l = prazos();
    const box = $('regua');
    box.hidden = !l.length;
    if (!l.length) return;
    $('regua-tit').textContent = L(`${l.length} prazos nas próximas ${SEMANAS} semanas`, `${l.length} deadlines in the next ${SEMANAS} weeks`);
    $('regua-sub').textContent = L('Cada ponto é um prazo. Toque numa semana para ver o que fecha.', 'Each dot is a deadline. Pick a week to see what closes.');
    if (semana === null) semana = Math.floor(l[0].n / 7); // começa na primeira semana que tem prazo
    const porDia = Array.from({ length: SEMANAS * 7 }, (_, n) => l.filter((x) => x.n === n));
    const alto = Math.max(...porDia.map((d) => d.length));
    const fita = $('regua-fita');
    fita.style.setProperty('--alto', alto);
    fita.replaceChildren(...Array.from({ length: SEMANAS }, (_, s) => {
      const ini = P.somaDias(s * 7); const fim = P.somaDias(s * 7 + 6);
      const M = P.MES[en ? 'en' : 'pt'];
      const n = l.filter((x) => Math.floor(x.n / 7) === s).length;
      const rot = `${ini.getDate()} ${M[ini.getMonth()]}`;
      const b = el('button', { type: 'button', 'aria-pressed': String(s === semana), 'aria-label': `${rot} ${L('a', 'to')} ${fim.getDate()} ${M[fim.getMonth()]}: ${n} ${L(n === 1 ? 'prazo' : 'prazos', n === 1 ? 'deadline' : 'deadlines')}` },
        el('span', { class: 'dias' }, ...porDia.slice(s * 7, s * 7 + 7).map((d) => el('span', { class: 'dia' }, ...d.map(() => el('i'))))),
        el('span', { class: 'rot' }, s === 0 ? L('hoje', 'today') : rot));
      b.addEventListener('click', () => { semana = s; tudoAberto = false; regua(); $('regua-fita').children[s].focus(); });
      return b;
    }));
    const daSemana = l.filter((x) => Math.floor(x.n / 7) === semana);
    const mostra = tudoAberto ? daSemana : daSemana.slice(0, 5);
    const ini = P.somaDias(semana * 7); const fim = P.somaDias(semana * 7 + 6); const M = P.MES[en ? 'en' : 'pt'];
    $('regua-qual').textContent = L(`De ${ini.getDate()} ${M[ini.getMonth()]} a ${fim.getDate()} ${M[fim.getMonth()]}`, `${ini.getDate()} ${M[ini.getMonth()]} to ${fim.getDate()} ${M[fim.getMonth()]}`);
    $('regua-lista').replaceChildren(...(mostra.length ? mostra.map((x) => el('li', null,
      el('span', { class: 'qd' + (x.n <= 7 ? ' urg' : '') }, data(x.prazo, en, true)),
      el('span', { class: 'oq' }, x.externo ? fora(x.url, x.titulo) : el('a', { href: x.url }, x.titulo), el('small', null, [L(...NOMES[x.tipo]), x.quem].filter(Boolean).join(', ')))))
      : [el('li', { class: 'nada' }, L('Nada fecha nesta semana.', 'Nothing closes this week.'))]));
    const resto = daSemana.length - mostra.length;
    $('regua-mais').hidden = resto <= 0;
    $('regua-mais').textContent = L(`Ver mais ${resto}`, `Show ${resto} more`);
  }

  /* ---------- seções, com quantos itens há agora ---------- */
  function secoes() {
    const n = (v) => (v ? v : '');
    const conc = P.concursos(D.C, D.V).filter((x) => x.sit === 'aberto' || x.sit === 'em_breve').length;
    const cursosPt = ((D.CL && D.CL.cursos) || []).filter((x) => !x.inscricao_ate || dias(x.inscricao_ate) >= 0).length;
    const cursosFora = ((D.CU && D.CU.cursos) || []).filter((x) => (area === 'mundo' || (x.areas || ['br']).includes(area))).length;
    const daqui = (it) => { const a = it.area || 'br'; return area === 'mundo' || a === area || (a === 'int' && area !== 'br'); };
    const l = [
      temConcurso() && ['Concursos', 'Concursos', conc, 'Cargos públicos para geógrafo, analista ambiental, engenheiro e técnico.', '', 'concursos.html'],
      ['Vagas', 'Jobs', minhasVagas().length, area === 'br' ? 'Emprego e bolsa no Brasil. Tem lista de fora também.' : 'Emprego, bolsa e doutorado fora do Brasil.', area === 'br' ? 'Jobs and fellowships in Brazil, with the original advert.' : 'Jobs, fellowships and PhDs, with the original advert.', `${pag('vagas.html', 'jobs.html')}${area === 'mundo' ? '' : '?onde=' + (area === 'br' ? 'br' : 'mundo')}`],
      ['Editais', 'Funding calls', P.editais(D.ED, D.I, area, en).length, 'Dinheiro para restauração, pesquisa e projeto ambiental.', 'Money for restoration, research and environmental projects.', '#editais'],
      ['Eventos', 'Events', P.eventos(D.E).length, 'Congressos e encontros, com prazo de trabalho.', 'Conferences and meetings, with abstract deadlines.', pag('eventos.html', 'events.html')],
      area === 'br' && !en ? ['Cursos grátis', '', cursosPt, 'Curso por curso, com certificado e filtro por profissão.', '', 'cursos.html'] : ['Cursos grátis', 'Free courses', cursosFora, 'Escolas e plataformas gratuitas da área.', 'Free schools and platforms in the field.', '#cursos'],
      ['Ferramentas', 'Tools', ((D.F && D.F.ferramentas) || []).length, 'Programas, plugins e aplicativos, e por onde começar.', 'Software, plugins and apps, and where to start.', pag('ferramentas.html', 'tools.html')],
      ['Tendências', 'What’s new', ((D.T && D.T.tendencias) || []).length, 'Satélite, IA, dados e regras: o que saiu e o que muda.', 'Satellites, AI, data and rules: what came out and what it changes.', pag('tendencias.html', 'trends.html')],
      area !== 'na' && ['Dados abertos', 'Open data', ((D.DA && D.DA.itens) || []).filter((x) => x.tema !== 'programas' && (area === 'mundo' || (x.areas || ['br']).includes(area))).length, 'Onde baixar limite, imagem, relevo, água e solo.', 'Where to download boundaries, imagery, terrain, water and soil.', '#dados'],
      ['Notícias', 'News', ((D.N && D.N.noticias) || []).filter(daqui).length, 'O que os órgãos oficiais publicaram, todo dia.', 'What official agencies published, every day.', '#noticias'],
      ['Videoaulas', 'Video lessons', ((D.N && D.N.videos) || []).filter(daqui).length, 'Vídeos novos de canais oficiais.', 'New videos from official channels.', '#videos'],
      area !== 'na' && ['Mapa', 'Map', '', area !== 'eu' ? 'Comunidades do Brasil e os editais que servem para cada lugar.' : 'Áreas protegidas e chamadas em cada país da Europa.', area !== 'eu' ? 'Communities in Brazil and the funding that fits each place.' : 'Protected land and funding calls in each EU country.', '#mapa'],
    ].filter(Boolean).filter((x) => x[2] !== 0);
    $('secoes').replaceChildren(...l.map(([pt, ing, k, dpt, ding, url]) => el('li', null, el('a', { href: url }, el('span', { class: 'nome' }, L(pt, ing)), el('span', { class: 'qt' }, n(k)), el('span', { class: 'desc' }, L(dpt, ding))))));
  }

  function novas() {
    const l = ((D.T && D.T.tendencias) || []).filter((x) => x.destaque && (area === 'br' || area === 'mundo' || x.alcance === 'mundo'));
    const resto = ((D.T && D.T.tendencias) || []).filter((x) => !x.destaque && (area === 'br' || area === 'mundo' || x.alcance === 'mundo'));
    const tres = [...l, ...resto].slice(0, 3).sort((a, b) => b.data.localeCompare(a.data));
    $('b-novas').hidden = !tres.length;
    $('novas').replaceChildren(...tres.map((x) => el('li', null, el('a', { href: pag('tendencias.html#', 'trends.html#') + x.id }, c(x, 'titulo')), el('p', null, c(x, 'muda') || c(x, 'o_que')), el('small', null, `${data(x.data, en)}, ${c(x, 'fonte')}`))));
    $('todas-novas').href = pag('tendencias.html', 'trends.html');
  }
  function proximos() {
    const l = P.eventos(D.E).filter((x) => x.inicio);
    const pref = l.filter((x) => (area === 'mundo' ? true : area === 'br' ? x.regiao === 'br' || x.modo !== 'presencial' : x.regiao === 'mundo'));
    const cinco = pref.slice(0, 5);
    $('b-eventos').hidden = !cinco.length;
    $('proximos').replaceChildren(...cinco.map((x) => el('li', null, el('span', { class: 'qd' }, data(x.inicio, en, true)), el('span', { class: 'oq' }, el('a', { href: pag('eventos.html#', 'events.html#') + x.id }, c(x, 'nome')), el('small', null, c(x, 'local'))))));
    $('todos-eventos').href = pag('eventos.html', 'events.html');
  }

  /* ---------- busca em tudo ---------- */
  function montarIndice() {
    const l = [];
    const poe = (sec, titulo, sub, url, texto, externo) => l.push({ sec, titulo, sub, url, externo, t: P.semAcento([titulo, sub, texto].join(' ')) });
    const S = { conc: 'Concursos', vagas: L('Vagas', 'Jobs'), ed: L('Editais', 'Funding calls'), ev: L('Eventos', 'Events'), cur: 'Cursos grátis', fe: L('Ferramentas', 'Tools'), te: L('Tendências', 'What’s new'), da: L('Dados abertos', 'Open data') };
    if (!en) for (const x of P.concursos(D.C, D.V)) poe(S.conc, x.titulo, `${x.orgao}, ${x.sit === 'previsto' ? 'previsto' : x.sit === 'suspenso' ? 'suspenso' : 'até ' + data(x.prazo)}`, 'concursos.html#' + x.id, [x.pede, x.obs, x.local, P.UFS[x.uf], 'concurso'].join(' '));
    for (const v of P.vagas(D.V)) if (en || v.tipo !== 'concurso') poe(S.vagas, c(v, 'titulo'), `${c(v, 'empregador')}, ${c(v, 'local')}`, v.link, [v.pede, v.pede_en, c(v, 'pais'), 'vaga job'].join(' '), true);
    for (const e of P.editais(D.ED, D.I, area, en)) poe(S.ed, e.titulo, [e.quem, e.prazo ? L('até ', 'by ') + data(e.prazo, en) : ''].filter(Boolean).join(', '), e.link, e.mais + ' edital funding', true);
    for (const e of P.eventos(D.E)) poe(S.ev, c(e, 'nome'), [c(e, 'local'), e.inicio ? P.periodo(e.inicio, e.fim, en) : ''].filter(Boolean).join(', '), pag('eventos.html#', 'events.html#') + e.id, [c(e, 'o_que'), c(e, 'pais'), 'evento event'].join(' '));
    if (!en) { const nomes = new Map(((D.CL && D.CL.areas_lista) || []).map((a) => [a.id, a.nome])); for (const x of (D.CL && D.CL.cursos) || []) if (!x.inscricao_ate || dias(x.inscricao_ate) >= 0) poe(S.cur, x.nome, [x.escola, x.horas ? x.horas + ' h' : ''].filter(Boolean).join(', '), x.link, [(x.areas || []).map((a) => nomes.get(a)).join(' '), 'curso gratis'].join(' '), true); }
    const cats = new Map(((D.F && D.F.categorias) || []).map((k) => [k.id, c(k, 'nome')]));
    for (const x of (D.F && D.F.ferramentas) || []) poe(S.fe, c(x, 'nome'), cats.get(x.categoria), pag('ferramentas.html#', 'tools.html#') + x.id, [c(x, 'serve'), c(x, 'comecar')].join(' '));
    for (const x of (D.T && D.T.tendencias) || []) poe(S.te, c(x, 'titulo'), data(x.data, en), pag('tendencias.html#', 'trends.html#') + x.id, [c(x, 'o_que'), c(x, 'muda')].join(' '));
    for (const x of (D.DA && D.DA.itens) || []) if (x.tema !== 'programas' && linkBom(x)) poe(S.da, c(x, 'nome'), c(x, 'quem'), x.link, c(x, 'texto'), true);
    return l;
  }
  const linkBom = (x) => x.status !== 'em_breve' && P.linkOk(x.link);
  function buscar() {
    const termo = $('b-tudo').value.trim();
    const box = $('achados');
    const ativo = termo.length >= 2;
    box.hidden = !ativo; $('radar-abas').hidden = ativo;
    if (!ativo) return;
    if (!D) { box.replaceChildren(el('p', { class: 'nota' }, L('Carregando as listas…', 'Loading the lists…'))); return; }
    indice = indice || montarIndice();
    const t0 = P.semAcento(termo);
    const l = indice.filter((x) => P.casa(termo, x.t)).map((x) => ({ x, p: P.semAcento(x.titulo).includes(t0) ? 0 : 1 })).sort((a, b) => a.p - b.p).map((o) => o.x);
    const secs = [...new Set(l.map((x) => x.sec))].map((s) => [s, l.filter((x) => x.sec === s)]);
    box.replaceChildren(
      el('p', { class: 'nota', role: 'status' }, l.length ? L(`${l.length} ${l.length === 1 ? 'resultado' : 'resultados'} em todo o Radar.`, `${l.length} ${l.length === 1 ? 'result' : 'results'} across the Radar.`) : L(`Nada com “${termo}”. Tente uma palavra só, como o nome do estado, do programa ou da profissão.`, `Nothing for “${termo}”. Try one word, such as a country, a program or a job title.`)),
      ...secs.map(([s, itens]) => {
        const ul = el('ul', null);
        const poe = (k) => ul.replaceChildren(...itens.slice(0, k).map((x) => el('li', null, x.externo ? fora(x.url, x.titulo) : el('a', { href: x.url }, x.titulo), el('small', null, x.sub))));
        poe(5);
        const sec = el('section', null, el('h2', null, s, el('span', { class: 'qt' }, itens.length)), ul);
        if (itens.length > 5) { const b = el('button', { type: 'button', class: 'mais' }, L(`Ver os ${itens.length}`, `Show all ${itens.length}`)); b.addEventListener('click', () => { poe(itens.length); b.remove(); }); sec.append(b); }
        return sec;
      }));
  }

  let ligado = false;
  async function desenhar(idioma, regiao) {
    en = idioma === 'en'; area = regiao; indice = null; tudoAberto = false; semana = null;
    caixa();
    if (!ligado) {
      ligado = true;
      let espera;
      $('b-tudo').addEventListener('input', () => { clearTimeout(espera); espera = setTimeout(buscar, 140); });
      $('regua-mais').addEventListener('click', () => { tudoAberto = true; regua(); });
      const q0 = new URLSearchParams(location.search).get('q');
      if (q0) { $('b-tudo').value = q0; buscar(); }
    }
    D = D || await carregar();
    regua(); secoes(); novas(); proximos(); buscar();
  }
  /* chamada para a newsletter: cada língua tem a sua lista */
  function caixa() {
    $('cx-tit').textContent = en ? 'Get the Radar by email' : 'Receba o Radar no e-mail';
    $('cx-txt').textContent = en ? 'Every Thursday: new jobs, funding calls, free courses, events and tools. You pick the topics and can leave with one click.'
      : 'Toda quinta, o que saiu de novo em concursos, vagas, cursos, editais, eventos e ferramentas. Você escolhe os assuntos e sai com um clique.';
    $('cx-ir').textContent = en ? 'Choose my topics' : 'Escolher meus assuntos';
    $('hero-mail').textContent = en ? 'Get it by email every Thursday' : 'Receba toda quinta no e-mail';
    $('cx-ir').href = $('hero-mail').href = en ? 'newsletter.html' : 'boletim.html';
  }
  const limpar = () => { if ($('b-tudo').value) { $('b-tudo').value = ''; buscar(); } };
  return { desenhar, limpar };
})();
