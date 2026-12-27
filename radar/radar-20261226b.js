/* Radar GEO HORUS (radar-20261226.js; antes radar-20261223b.js). O nome tem a data porque o site guarda .js por um dia: mexeu, salve com data nova e troque no index.html e em scripts/gerar_en.py.
   A aba Início fica em inicio.js e comum.js. Lê os arquivos e monta as abas, em português ou inglês e por região do público:
   - ../mapa-editais/editais.json  (a MESMA lista do mapa: editais do Brasil, conferidos pela GEO HORUS)
   - internacional.json            (chamadas da Europa e da América do Norte, lista curta conferida à mão)
   - novidades.json                (notícias e vídeos, gerado todo dia pelo robô scripts/atualizar_radar.py; campo "area")
   - cursos.json                   (cursos gratuitos públicos, conferidos à mão; campo "areas")
   - dados.json                    (ferramentas GIS grátis e onde baixar dados abertos; campos "areas", "tema", "pais")
   Idioma e região: ?lang=pt|en e ?r=br|eu|na no endereço (para mandar o link certo no LinkedIn),
   senão a última escolha da pessoa, senão o idioma e o fuso do navegador.
   Segurança: todo texto vem de fora, então entra na página só por textContent (nunca innerHTML),
   e link só é aceito se for http(s) ou mailto. */
'use strict';

const $ = (id) => document.getElementById(id);
/* página que já nasce num idioma (ex.: /radar/en.html tem <html data-idioma="en">) */
const FIXO = document.documentElement.dataset.idioma;
const hoje = ((h) => `${h.getFullYear()}-${String(h.getMonth() + 1).padStart(2, '0')}-${String(h.getDate()).padStart(2, '0')}`)(new Date()); // dia no relógio de quem lê

/* ---------- textos da página ---------- */
const T = {
  pt: {
    titulo: 'Radar GEO HORUS · concursos, vagas, editais, eventos, cursos e ferramentas de geo e meio ambiente',
    nav_inicio: 'Site da GEO HORUS', nav_mapa: 'Mapa de editais',
    sub: 'Concursos, vagas, editais, eventos, cursos grátis e ferramentas para quem trabalha com mapa e meio ambiente. Com o prazo e o link de quem publicou.',
    ver: 'Ver oportunidades de:', area_mundo: 'Todos os países', area_br: 'Brasil', area_eu: 'Europa', area_na: 'América do Norte',
    nota_fora: 'Lista curta de chamadas e cursos, conferida na fonte oficial. Os títulos das notícias e dos vídeos ficam no idioma de cada fonte.',
    nota_mundo: 'Brasil, Europa e América do Norte juntos. Os títulos das notícias e dos vídeos ficam no idioma de cada fonte.',
    ed_nota_mundo: 'Editais do Brasil e chamadas de fora, conferidos na fonte oficial. Leia sempre a página oficial antes de montar uma proposta.',
    aba_mapa: 'Mapa de editais', mapa_tit: 'Mapa de comunidades e editais de restauração',
    mapa_txt: 'Assentamentos, quilombos, territórios tradicionais e terras indígenas do Brasil todo, a vegetação em volta e os editais abertos que podem financiar a restauração em cada lugar. Só dado público, com a fonte.',
    mapa_abrir: 'Abrir o mapa', mapa_aqui: 'Carregar o mapa aqui', mapa_full: 'Ampliar o mapa ↗',
    mapa_peso: 'O mapa só carrega quando você pede. No celular ele abre em tela cheia, que é melhor para mexer com o dedo.',
    mapa_num: (n, e, r) => [`${n} comunidades e territórios`, '27 estados', `${e} editais abertos ligados a lugares do mapa` + (r ? ` (mais ${r} só na aba Editais)` : '')],
    mapa_alt: 'Prévia do mapa: Brasil com biomas e pontos de comunidades',
    dm_sel: 'Novo', dm_btn: 'Abrir o mapa',
    dm_tit: 'Mapa de editais de restauração', dm_sub: 'Veja no mapa as comunidades e os territórios do Brasil e quais editais abertos podem financiar a restauração em cada lugar. Busque pela sua cidade.',
    dm_tit_eu: 'Mapa da Europa: áreas protegidas e chamadas', dm_sub_eu: 'Quanto de cada país da União Europeia já é protegido e quais chamadas de restauração estão abertas. Toque num país para ver o número.',
    aba_mapa_eu: 'Mapa da Europa', mapa_tit_eu: 'Europa: áreas protegidas e chamadas de restauração',
    mapa_txt_eu: 'Quanto de cada país da União Europeia já é área protegida (Natura 2000 e áreas nacionais) e as chamadas abertas que financiam restauração. Versão simples, só com dado oficial.',
    mapa_num_eu: (e) => ['27 países da UE', 'área protegida: Eurostat 2024', e === 1 ? '1 chamada aberta agora' : `${e} chamadas abertas agora`],
    aba_editais: 'Editais', aba_noticias: 'Notícias', aba_videos: 'Videoaulas', aba_cursos: 'Cursos grátis', aba_dados: 'Dados abertos', aba_vagas: 'Vagas',
    aba_inicio: 'Início', aba_concursos: 'Concursos', aba_eventos: 'Eventos', aba_ferramentas: 'Ferramentas', aba_tendencias: 'Tendências',
    b_tudo: 'Procurar em tudo (ex.: QGIS)', sec_tit: 'O que tem no Radar', novas_ini: 'Saiu de novo', ver_novas: 'Ver todas as novidades', ev_ini: 'Próximos eventos', ver_ev: 'Ver todos os eventos',
    dad_ferr: 'Procura um programa ou um plugin? Veja a lista de ferramentas.',
    carregando: 'carregando…', atualizado: 'Atualizado em ', sem_robo: 'sem conexão com o robô agora',
    ed_nota_br: 'Editais conferidos pela GEO HORUS na fonte oficial. Edital com prazo vencido sai da lista sozinho. Leia sempre o edital oficial antes de montar uma proposta.',
    ed_nota_fora: 'Chamadas de financiamento conferidas pela GEO HORUS na fonte oficial. A lista é curta e não cobre tudo: leia sempre a página oficial antes de montar uma proposta.',
    conferida_em: 'Lista conferida em ',
    ed_conta: (n, prazo, cont, breve, fora) => `${n === 1 ? '1 edital aberto' : n + ' editais abertos'} agora` + (prazo && cont ? `: ${prazo} com prazo e ${cont} em fluxo contínuo` : '') + (breve ? `, e ${breve} que ${breve === 1 ? 'abre' : 'abrem'} em breve` : '') + '.'
      + (fora ? ` No mapa aparecem ${n - fora}; ${fora === 1 ? 'o outro é prêmio ou chamada' : `os outros ${fora} são prêmios ou chamadas`} sem ligação com um lugar.` : ''),
    acomp_tit: (n) => `Para acompanhar (${n})`, acomp_nota: 'Programas sem chamada aberta hoje. Servem para se preparar para a próxima edição.',
    ver_mais: { editais: 'Ver mais editais', noticias: 'Ver mais notícias', videos: 'Ver mais videoaulas', cursos: 'Ver mais cursos', dados: 'Ver mais da lista', acomp: 'Ver mais para acompanhar' }, ver_acomp: 'Ver os editais para acompanhar',
    faltam_n: (n) => ` (faltam ${n})`,
    novas_tit: 'Chamadas que apareceram nas fontes', novas_nota: 'Encontradas pelo robô nas notícias das fontes oficiais. Ainda não conferidas pela GEO HORUS.',
    vid_nota: 'Vídeos novos de canais oficiais. O vídeo abre no YouTube, no canal de quem fez.',
    cur_nota: 'Cursos gratuitos de meio ambiente e geoprocessamento oferecidos por governo, órgãos públicos, universidades e organismos internacionais. A inscrição é feita no site de cada um.',
    rodape: 'Notícias e vídeos vêm de uma lista fechada de fontes oficiais e são lidos todo dia por um robô. Mostramos só o título, a data e o link: o conteúdo é de cada fonte.',
    geografo: 'geógrafo', fontes_agora: 'Fontes com itens agora: ',
    st: { aberto: 'Aberto', continuo: 'Fluxo contínuo', acompanhar: 'Para acompanhar', em_breve: 'Abre em breve' },
    termina_hoje: 'termina hoje', termina_amanha: 'termina amanhã', faltam: (d) => `faltam ${d} dias`, abre_em: (s) => 'abre em ' + s,
    conferido: 'conferido em ',
    rot: { prazo: 'Prazo', valor: 'Valor', quem: 'Quem pode', onde: 'Onde', fin: 'Financia' },
    ler_edital: 'Ler o edital oficial', ver_mapa: 'Ver no mapa', ler_chamada: 'Ler a chamada oficial',
    sem_editais: 'Nenhum edital cadastrado agora.', erro_editais: 'Não deu para carregar a lista agora. Tente de novo mais tarde.',
    sem_chamadas: 'Nenhuma chamada nova nas fontes nos últimos 60 dias.',
    tudo: 'Tudo', nordeste: 'Nordeste e Alagoas', tag_ne: 'Nordeste / AL',
    sem_filtro: 'Nada com esse filtro nos últimos 60 dias.', sem_noticias: 'Nenhuma notícia desta região nos últimos 60 dias.',
    erro_noticias: 'Não deu para carregar as notícias agora. Tente de novo mais tarde.', erro_videos: 'Não deu para carregar os vídeos agora.',
    sem_videos: 'Nenhum vídeo novo nos últimos meses.',
    sem_videos_fora: 'Nenhum vídeo de satélite ou meio ambiente nos canais oficiais desta região nas últimas semanas. Veja a aba Cursos grátis.',
    cur_todos: 'Todos', cur_br: 'Brasil · público', cur_int: 'Internacional', cur_ong: 'Sem fins lucrativos',
    dados_nota: 'Onde baixar dados abertos oficiais: limites, imagens de satélite, relevo, vegetação, água, solo, áreas protegidas e mais. Cada link leva ao site oficial de quem produz o dado.',
    dados_nota_eu: 'Onde baixar dados abertos oficiais da Europa, com destaque para Portugal e Espanha. Cada link leva ao site oficial de quem produz o dado.',
    dados_todos: 'Todos', dados_tudo_pais: 'Todos os países', ver_dados: 'Abrir o site oficial', em_breve: 'Em breve',
    nao_conferido: '⚠️ Link ainda não conferido pela GEO HORUS', sem_dados: 'Lista em breve.', sem_dados_filtro: 'Nada com esses dois filtros juntos. Tire um deles.', erro_dados: 'Não deu para carregar a lista agora.',
    tipo_ferramenta: 'Programa', tipo_dados: 'Dados',
    ver_cursos: 'Ver os cursos', sem_cursos: 'Cursos em breve.', erro_cursos: 'Não deu para carregar os cursos agora.',
    cta_br: ['Achou um edital ou tem um problema com CAR, georreferenciamento ou licença?', ' A GEO HORUS ajuda a montar o mapa, a proposta e a documentação.'],
    cta_fora: ['Achou uma chamada lá fora e precisa de mapa ou dado do Brasil?', ' A GEO HORUS faz o mapa, a análise por satélite e o levantamento de campo no Nordeste.'],
    cta_btn: 'Falar no WhatsApp',
  },
  en: {
    titulo: 'GEO HORUS Radar · jobs, funding calls, events, courses and tools for GIS and the environment',
    nav_inicio: 'GEO HORUS website', nav_mapa: 'Brazil funding map',
    sub: 'Jobs, funding calls, events, free courses and tools for people who work with maps and the environment. Deadlines included, with a link to every source.',
    ver: 'Show opportunities in:', area_mundo: 'All countries', area_br: 'Brazil', area_eu: 'Europe', area_na: 'North America',
    nota_br_en: 'Brazilian listings come from Brazilian sources and stay in Portuguese.',
    nota_fora: 'A short list of calls and courses, checked at the official source. News and video titles stay in each source’s language.',
    nota_mundo: 'Brazil, Europe and North America together. Brazilian listings come from Brazilian sources and stay in Portuguese; news and video titles stay in each source’s language.',
    ed_nota_mundo: 'Funding calls from Brazil and abroad, checked at the official source. Brazilian calls stay in Portuguese, as published. Always read the official page before you write a proposal.',
    aba_mapa: 'Funding map (Brazil)', mapa_tit: 'Map of rural communities and restoration funding in Brazil',
    mapa_txt: 'Agrarian reform settlements, quilombola communities, traditional territories and Indigenous lands across Brazil, the vegetation around them, and the open calls that could fund restoration in each place. Public data only, every layer with its source. The map itself is in Portuguese.',
    mapa_abrir: 'Open the map', mapa_aqui: 'Load the map here', mapa_full: 'Open the full map ↗',
    mapa_peso: 'The map loads only when you ask for it. On a phone it opens full screen, which works better with a finger.',
    mapa_num: (n, e, r) => [`${n} communities and territories`, '27 states', `${e} open calls linked to places on the map` + (r ? ` (plus ${r} only in the Funding calls tab)` : '')],
    mapa_alt: 'Map preview: Brazil with biomes and community points',
    dm_sel: 'New', dm_btn: 'Open the map',
    dm_tit: 'Map of restoration funding in Brazil', dm_sub: 'See Brazil’s rural communities and territories on a map, and which open calls could fund restoration in each place. Search for any town.',
    dm_tit_eu: 'Europe map: protected land and funding calls', dm_sub_eu: 'How much of each EU country is already protected, and which restoration calls are open. Tap a country to see its figure.',
    aba_mapa_eu: 'Europe map', mapa_tit_eu: 'Europe: protected land and restoration funding',
    mapa_txt_eu: 'How much of each EU country is already protected (Natura 2000 plus national areas) and which restoration funding calls are open. A simple version, official data only.',
    mapa_num_eu: (e) => ['27 EU countries', 'protected land: Eurostat 2024', e === 1 ? '1 call open now' : `${e} calls open now`],
    aba_editais: 'Funding calls', aba_noticias: 'News', aba_videos: 'Video lessons', aba_cursos: 'Free courses', aba_dados: 'Open data', aba_vagas: 'Jobs',
    aba_inicio: 'Home', aba_concursos: 'Public exams', aba_eventos: 'Events', aba_ferramentas: 'Tools', aba_tendencias: 'What’s new',
    b_tudo: 'Search everything (e.g. QGIS)', sec_tit: 'What’s on the Radar', novas_ini: 'Just out', ver_novas: 'See everything new', ev_ini: 'Coming up', ver_ev: 'See all events',
    dad_ferr: 'Looking for software or a plugin? See the tools list.',
    carregando: 'loading…', atualizado: 'Updated ', sem_robo: 'the update robot is offline right now',
    ed_nota_br: 'Brazilian calls checked by GEO HORUS at the official source, shown as published (in Portuguese). Calls drop off the list when the deadline passes.',
    ed_nota_fora: 'Funding calls checked by GEO HORUS at the official source. The list is short and not complete, so always read the official page before you write a proposal.',
    conferida_em: 'List checked on ',
    ed_conta: (n, prazo, cont, breve, fora) => `${n === 1 ? '1 call' : n + ' calls'} open now` + (prazo && cont ? `: ${prazo} with a deadline and ${cont} rolling` : '') + (breve ? `, and ${breve} opening soon` : '') + '.'
      + (fora ? ` The map shows ${n - fora}; the other ${fora === 1 ? 'one is a prize or call' : `${fora} are prizes or calls`} not tied to a place.` : ''),
    acomp_tit: (n) => `Watch list (${n})`, acomp_nota: 'Programmes with no open call today. Useful to get ready for the next round.',
    ver_mais: { editais: 'Show more calls', noticias: 'Show more news', videos: 'Show more videos', cursos: 'Show more courses', dados: 'Show more of the list', acomp: 'Show more of the watch list' }, ver_acomp: 'Show the watch list',
    faltam_n: (n) => ` (${n} left)`,
    novas_tit: 'Calls spotted in the sources', novas_nota: 'Found by the robot in official news feeds. Not yet checked by GEO HORUS.',
    vid_nota: 'New videos from official channels. Each video opens on YouTube, on the channel that made it.',
    cur_nota: 'Free courses on environment and geospatial work from governments, public agencies, universities and international organisations. You sign up on each provider’s site.',
    rodape: 'News and videos come from a closed list of official sources, read every day by a robot. We show only the title, date and link. The content belongs to each source.',
    geografo: 'geographer', fontes_agora: 'Sources with items now: ',
    st: { aberto: 'Open', continuo: 'Rolling', acompanhar: 'Watch list', em_breve: 'Opening soon' },
    termina_hoje: 'closes today', termina_amanha: 'closes tomorrow', faltam: (d) => `${d} days left`, abre_em: (s) => 'opens ' + s,
    conferido: 'checked ',
    rot: { prazo: 'Deadline', valor: 'Funding', quem: 'Who can apply', onde: 'Where', fin: 'Funder' },
    ler_edital: 'Read the official call', ver_mapa: 'See on the map', ler_chamada: 'Read the official call',
    sem_editais: 'No calls listed right now.', erro_editais: 'The list could not load. Please try again later.',
    sem_chamadas: 'No new calls in the sources in the last 60 days.',
    tudo: 'All', nordeste: 'Northeast Brazil', tag_ne: 'Northeast Brazil',
    sem_filtro: 'Nothing with this filter in the last 60 days.', sem_noticias: 'No news for this region in the last 60 days.',
    erro_noticias: 'The news could not load. Please try again later.', erro_videos: 'The videos could not load right now.',
    sem_videos: 'No new videos in recent months.',
    sem_videos_fora: 'No satellite or environment videos from this region’s official channels in recent weeks. See the Free courses tab.',
    cur_todos: 'All', cur_br: 'Brazil · public', cur_int: 'International', cur_ong: 'Non-profit',
    dados_nota: 'Where to download official open data: boundaries, satellite imagery, elevation, land cover, water, soil, protected areas and more. Every link goes to the official source.',
    dados_nota_eu: 'Where to download official open data in Europe, with a focus on Portugal and Spain. Every link goes to the official source.',
    dados_todos: 'All', dados_tudo_pais: 'All countries', ver_dados: 'Open the official site', em_breve: 'Coming soon',
    nao_conferido: '⚠️ Link not yet checked by GEO HORUS', sem_dados: 'List coming soon.', sem_dados_filtro: 'Nothing matches both filters. Clear one of them.', erro_dados: 'The list could not load right now.',
    tipo_ferramenta: 'Software', tipo_dados: 'Data',
    ver_cursos: 'See the courses', sem_cursos: 'Courses coming soon.', erro_cursos: 'The courses could not load right now.',
    cta_br: ['Working on a project in Brazil?', ' GEO HORUS does satellite mapping, land and environmental data and field surveys in Northeast Brazil.'],
    cta_fora: ['Working on a project in Brazil?', ' GEO HORUS does satellite mapping, land and environmental data and field surveys in Northeast Brazil.'],
    cta_btn: 'Email GEO HORUS',
  },
};
const MESES = {
  pt: ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'],
  en: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
};

/* ---------- idioma e região ---------- */
const AREAS = ['mundo', 'br', 'eu', 'na']; // mundo = todos os países juntos (padrão em inglês desde 26/12)
function guardado(k) { try { return localStorage.getItem(k); } catch { return null; } }
function guardar(k, v) { try { localStorage.setItem(k, v); } catch { /* modo privado */ } }
function areaPadrao(lang) { return lang === 'pt' ? 'br' : 'mundo'; } // em inglês abre em todos os países (plano de 26/12)
const q = new URLSearchParams(location.search);
let lang = [q.get('lang'), FIXO, guardado('radar_lang')].find((v) => v === 'pt' || v === 'en')
  || ((navigator.language || 'pt').toLowerCase().startsWith('pt') ? 'pt' : 'en');
let area = [q.get('r'), guardado('radar_area')].find((v) => AREAS.includes(v)) || areaPadrao(lang);
const t = (k) => T[lang][k];

function atualizarEndereco() {
  const u = new URL(location.href);
  u.searchParams.set('lang', lang);
  u.searchParams.set('r', area);
  try { history.replaceState(null, '', u.pathname + u.search + u.hash); } catch { /* moldura sem histórico */ }
}

/* ---------- utilidades ---------- */
function el(tag, attrs, ...filhos) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v == null || v === false) continue;
    if (k === 'class') e.className = v; else e.setAttribute(k, v);
  }
  for (const f of filhos) if (f != null && f !== '') e.append(f instanceof Node ? f : String(f));
  return e;
}
function linkOk(u) {
  try { const p = new URL(u, location.href); return ['https:', 'http:'].includes(p.protocol) ? p.href : null; }
  catch { return null; }
}
function aExterno(url, texto, cls) {
  const h = linkOk(url);
  return h ? el('a', { href: h, target: '_blank', rel: 'noopener noreferrer', class: cls }, texto) : el('span', {}, texto);
}
function data(iso) {
  if (!iso) return '';
  const [a, m, d] = iso.slice(0, 10).split('-');
  return `${+d} ${MESES[lang][+m - 1]} ${a}`;
}
function diasAte(iso) { return Math.round((Date.parse(iso) - Date.parse(hoje)) / 864e5); }
/* campo bilíngue {pt, en} ou texto simples */
function tx(v) { return v && typeof v === 'object' ? (v[lang] || v.pt || v.en || '') : (v || ''); }
const cache = {};
function lerJson(url) {
  if (!cache[url]) cache[url] = fetch(url, { cache: 'no-cache' }).then((r) => { if (!r.ok) throw new Error(url + ' ' + r.status); return r.json(); });
  return cache[url];
}
function vazio(alvo, msg) { alvo.replaceChildren(el('div', { class: 'vazio' }, msg)); if (alvo.botaoMais) alvo.botaoMais.hidden = true; }
/* listas longas: mostra os 10 primeiros e um botão "Ver mais" que traz de 10 em 10.
   Recebe a lista INTEIRA já filtrada; o filtro vale para tudo, não só para o que está na tela.
   Devolve mostrar(n), que abre até o item n (link direto para um item). */
const PASSO = 10;
function emPartes(alvo, cards, chave, inicial = PASSO) {
  let vistos = 0;
  if (!alvo.botaoMais) {
    alvo.botaoMais = el('button', { type: 'button', class: 'btn mais' });
    alvo.after(alvo.botaoMais);
  }
  const btn = alvo.botaoMais;
  const mostrar = (n) => {
    alvo.append(...cards.slice(vistos, n));
    vistos = Math.max(vistos, Math.min(n, cards.length));
    btn.hidden = vistos >= cards.length;
    btn.textContent = vistos ? t('ver_mais')[chave] + t('faltam_n')(cards.length - vistos) : t('ver_acomp');
  };
  btn.onclick = () => {
    const primeiro = cards[vistos];
    mostrar(vistos + PASSO);
    primeiro.tabIndex = -1; primeiro.focus({ preventScroll: true }); // teclado e leitor de tela continuam de onde a lista parou
  };
  alvo.replaceChildren();
  mostrar(inicial);
  return mostrar;
}
/* item do robô vale para a região escolhida? "int" aparece em Europa e América do Norte */
function daArea(it) { const a = it.area || 'br'; return area === 'mundo' || a === area || (a === 'int' && area !== 'br'); }

/* ---------- abas (com #endereço para poder mandar o link de uma aba) ---------- */
const ABAS = ['inicio', 'editais', 'mapa', 'noticias', 'videos', 'cursos', 'dados'];
const temMapa = () => area === 'br' || area === 'eu' || area === 'mundo'; // Brasil: mapa de comunidades; Europa: mapa simples por país. América do Norte ainda não tem.
const temDados = () => area === 'br' || area === 'eu' || area === 'mundo'; // Dados e ferramentas: Brasil e Europa (América do Norte ainda não tem)
const abasDaArea = () => ABAS.filter((a) => (a !== 'mapa' || temMapa()) && (a !== 'dados' || temDados()));
function abrir(aba) {
  if (aba.startsWith('edital-')) aba = 'editais'; // link direto para um edital
  if (!abasDaArea().includes(aba)) aba = 'inicio';
  for (const a of ABAS) {
    $('t-' + a).setAttribute('aria-selected', String(a === aba));
    $('t-' + a).tabIndex = a === aba ? 0 : -1;
    $('p-' + a).hidden = a !== aba;
  }
  $('t-mapa').hidden = !temMapa();
  $('t-dados').hidden = !temDados();
  destaque(aba);
  $('t-mapa').firstElementChild.textContent = t(area === 'eu' ? 'aba_mapa_eu' : 'aba_mapa');
  $('l-concursos').hidden = lang === 'en' || area !== 'br'; // concurso é só do Brasil
  if (aba === 'mapa') mapa();
}
document.querySelector('.abas').addEventListener('click', (ev) => {
  const b = ev.target.closest('button[data-aba]');
  if (b) { history.replaceState(null, '', location.pathname + location.search + '#' + b.dataset.aba); abrir(b.dataset.aba); }
});
window.addEventListener('hashchange', () => { INICIO.limpar(); abrir(location.hash.slice(1)); if (location.hash) $('radar-abas').scrollIntoView(); });
// a primeira abertura de aba acontece em tudo(), lá embaixo, depois de tudo definido

/* ---------- textos fixos, idioma e região ---------- */
function textosFixos() {
  document.documentElement.lang = lang === 'pt' ? 'pt-BR' : 'en';
  document.title = t('titulo');
  for (const n of document.querySelectorAll('[data-t]')) { const v = t(n.dataset.t); if (typeof v === 'string') n.textContent = v; }
  for (const [id, pt, en] of [['vagas', 'vagas.html', 'jobs.html'], ['eventos', 'eventos.html', 'events.html'], ['ferramentas', 'ferramentas.html', 'tools.html'], ['tendencias', 'tendencias.html', 'trends.html']]) $('l-' + id).href = lang === 'en' ? en : pt;
  $('dad-ferr').href = $('l-ferramentas').href;
  $('b-tudo').placeholder = t('b_tudo'); $('b-tudo').setAttribute('aria-label', t('b_tudo'));
  for (const b of document.querySelectorAll('[data-lang]')) b.setAttribute('aria-pressed', String(b.dataset.lang === lang));
  for (const b of document.querySelectorAll('[data-area]')) b.setAttribute('aria-pressed', String(b.dataset.area === area));

  const nota = $('area-nota');
  const msg = area === 'mundo' ? t('nota_mundo') : area !== 'br' ? t('nota_fora') : (lang === 'en' ? t('nota_br_en') : '');
  nota.textContent = msg; nota.hidden = !msg;

  // chamada para contato: WhatsApp em português, e-mail em inglês
  const [forte, resto] = area === 'br' ? t('cta_br') : t('cta_fora');
  $('cta-txt').replaceChildren(el('strong', {}, forte), resto);
  const btn = $('cta-btn');
  btn.textContent = t('cta_btn');
  btn.href = lang === 'pt'
    ? 'https://wa.me/5582988537763?text=' + encodeURIComponent('Olá! Vim pelo Radar da GEO HORUS.')
    : 'mailto:paulo@geohorus.com?subject=' + encodeURIComponent('GEO HORUS Radar');
  if (lang === 'pt') btn.setAttribute('target', '_blank'); else btn.removeAttribute('target');
}
document.querySelector('.idioma').addEventListener('click', (ev) => {
  const b = ev.target.closest('button[data-lang]');
  if (!b || b.dataset.lang === lang) return;
  lang = b.dataset.lang; guardar('radar_lang', lang); atualizarEndereco(); tudo();
});
document.querySelector('.regioes').addEventListener('click', (ev) => {
  const b = ev.target.closest('button[data-area]');
  if (!b || b.dataset.area === area) return;
  area = b.dataset.area; guardar('radar_area', area); atualizarEndereco(); tudo();
});

/* ---------- Editais ---------- */
const ORDEM = { aberto: 0, em_breve: 1, continuo: 2, acompanhar: 3 };
const CLS = { aberto: 'open', em_breve: 'soon', continuo: 'cont', acompanhar: 'watch' };

function metaStatus(status, prazo, abre, conferido) {
  const meta = el('div', { class: 'meta' }, el('span', { class: 'tag ' + (CLS[status] || '') }, t('st')[status] || ''));
  if (status === 'aberto' && prazo) {
    const d = diasAte(prazo);
    meta.append(el('span', { class: 'tag' + (d <= 10 ? ' urg' : '') }, d === 0 ? t('termina_hoje') : d === 1 ? t('termina_amanha') : t('faltam')(d)));
  }
  if (status === 'em_breve' && abre) meta.append(el('span', { class: 'tag' }, t('abre_em')(data(abre))));
  if (conferido) meta.append(el('span', {}, t('conferido') + data(conferido)));
  return meta;
}
function linhas(pares) {
  const dl = el('dl', {});
  for (const [rot, v] of pares) if (v) dl.append(el('dt', {}, t('rot')[rot]), el('dd', {}, v));
  return dl;
}
function ordenar(a, b) { return (ORDEM[a.status] ?? 9) - (ORDEM[b.status] ?? 9) || (a.prazo || '9').localeCompare(b.prazo || '9'); }

function cardEditalBr(e) {
  const acoes = el('div', { class: 'acoes' },
    aExterno(e.link, t('ler_edital'), 'btn cheio'),
    e.mapa === false ? null : el('a', { class: 'btn', href: '../mapa-editais/?edital=' + encodeURIComponent(e.id) }, t('ver_mapa')));
  return el('article', { class: 'card' }, metaStatus(e.status, e.prazo, null, e.conferido), el('h3', {}, e.nome || e.curto),
    linhas([['prazo', e.prazo_txt], ['valor', e.valor], ['quem', e.quem], ['onde', e.onde_txt], ['fin', e.financiador]]), acoes);
}
function cardChamada(c) {
  return el('article', { class: 'card' }, metaStatus(c.status, c.prazo, c.abre, c.conferido), el('h3', {}, tx(c.nome)),
    c.texto ? el('p', { class: 'txt' }, tx(c.texto)) : null,
    linhas([['prazo', tx(c.prazo_txt)], ['valor', tx(c.valor)], ['quem', tx(c.quem)], ['fin', tx(c.financiador)]]),
    el('div', { class: 'acoes' }, aExterno(c.link, t('ler_chamada'), 'btn cheio')));
}

// chamada "em breve" com data de abertura que já chegou vira aberta sozinha (igual ao mapa da Europa)
const abriu = (c) => (c.status === 'em_breve' && /^\d{4}-\d\d-\d\d$/.test(c.abre || '') && c.abre <= hoje ? { ...c, status: 'aberto' } : c);
const estaAberto = (e) => e.status === 'aberto' || e.status === 'continuo'; // mesma conta do mapa de editais
/* "Para acompanhar" fica separado dos abertos: não conta no número da aba. O bloco nasce aqui, sem depender do HTML. */
function blocoAcompanhar() {
  let b = $('ed-acomp');
  if (!b) {
    b = el('div', { id: 'ed-acomp' }, el('h2', { class: 'sub' }), el('p', { class: 'nota' }), el('div', { class: 'grade' }));
    ($('ed-lista').botaoMais || $('ed-lista')).after(b);
  }
  return b;
}
async function editais() {
  const alvo = $('ed-lista');
  const nota = $('ed-nota');
  const daqui = area + lang;
  const mundo = area === 'mundo';
  nota.textContent = area === 'br' ? t('ed_nota_br') : mundo ? t('ed_nota_mundo') : t('ed_nota_fora');
  try {
    const br = area === 'br';
    const [JB, JI] = await Promise.all([br || mundo ? lerJson('../mapa-editais/editais.json') : null, br ? null : lerJson('internacional.json')]);
    if (daqui !== area + lang) return; // trocou de região ou idioma enquanto lia
    const J = JB || JI;
    const doBr = new Set(JB ? JB.editais || [] : []);
    const fora = JI ? (JI.chamadas || []).filter((c) => mundo || c.area === area || c.area === 'int').map(abriu) : [];
    const lista = [...doBr, ...fora]
      .filter((e) => !(e.status === 'aberto' && e.prazo && e.prazo < hoje)).sort(ordenar); // prazo vencido some sozinho
    const card = (e) => { const c = (doBr.has(e) ? cardEditalBr : cardChamada)(e); c.id = 'edital-' + e.id; return c; };
    const abertos = lista.filter(estaAberto);
    const breve = lista.filter((e) => e.status === 'em_breve').length;
    const partes = [lista.filter((e) => e.status !== 'acompanhar').map(card), lista.filter((e) => e.status === 'acompanhar').map(card)];
    $('n-editais').textContent = abertos.length || '';
    if (!lista.length) { if ($('ed-acomp')) $('ed-acomp').hidden = true; return vazio(alvo, t('sem_editais')); }
    let mais = null;
    if (partes[0].length) mais = emPartes(alvo, partes[0], 'editais'); else vazio(alvo, t('sem_editais'));
    const ac = blocoAcompanhar();
    ac.hidden = !partes[1].length;
    ac.children[0].textContent = t('acomp_tit')(partes[1].length);
    ac.children[1].textContent = t('acomp_nota');
    // com muitos editais abertos, os de acompanhar começam fechados e o botão abre a lista
    const maisAc = emPartes(ac.children[2], partes[1], 'acomp', partes[0].length > PASSO ? 0 : PASSO);
    if (abertos.length || breve) nota.prepend(t('ed_conta')(abertos.length, abertos.filter((e) => e.status === 'aberto').length, abertos.filter((e) => e.status === 'continuo').length, breve, abertos.filter((e) => e.mapa === false).length) + ' ');
    if (J.atualizado) nota.prepend(t('conferida_em') + data(J.atualizado) + '. ');
    irAoItem(partes, [mais, maisAc]);
  } catch (err) {
    $('n-editais').textContent = '';
    vazio(alvo, t('erro_editais'));
  }
}
/* link direto para um edital: /radar/#edital-<id>. Abre a lista até ele, mesmo que esteja depois dos 10 primeiros. */
let AO_ITEM = () => {};
function irAoItem(partes, abrirAte) {
  AO_ITEM = () => {
    const id = location.hash.slice(1);
    if (!id.startsWith('edital-')) return;
    partes.forEach((cards, i) => {
      const n = cards.findIndex((c) => c.id === id);
      if (n < 0) return;
      abrirAte[i](n + 1);
      cards[n].tabIndex = -1; cards[n].scrollIntoView({ block: 'start' }); cards[n].focus({ preventScroll: true });
    });
  };
  AO_ITEM();
}
window.addEventListener('hashchange', () => AO_ITEM());

/* ---------- Notícias e vídeos (do robô) ---------- */
let NOV = null;
let filtro = 'todos';
function rotTema(k) { return (lang === 'en' && NOV.temas_en && NOV.temas_en[k]) || NOV.temas[k]; }

function itemNoticia(n) {
  const meta = el('div', { class: 'meta' }, el('span', {}, data(n.data)), el('span', {}, '·'), el('span', {}, n.fonte_nome || n.fonte));
  if (n.regiao && area === 'br') meta.append(el('span', { class: 'tag ne' }, t('tag_ne')));
  for (const k of n.temas || []) if (NOV.temas[k]) meta.append(el('span', { class: 'tag' }, rotTema(k)));
  return el('article', { class: 'card' }, el('div', { class: 'corpo' }, el('h3', {}, aExterno(n.link, n.titulo)), meta));
}
function noticiasDaArea() { return NOV.noticias.filter(daArea); }
function desenharNoticias() {
  const base = noticiasDaArea();
  const lista = base.filter((n) => filtro === 'todos' ? true : filtro === 'regiao' ? n.regiao : (n.temas || []).includes(filtro));
  if (!lista.length) return vazio($('not-lista'), base.length ? t('sem_filtro') : t('sem_noticias'));
  emPartes($('not-lista'), lista.map(itemNoticia), 'noticias');
}
function montarFiltros() {
  const box = $('filtros');
  const base = noticiasDaArea();
  const usados = new Set(base.flatMap((n) => n.temas || []));
  const opcoes = [['todos', t('tudo')]];
  if (area === 'br') opcoes.push(['regiao', t('nordeste')]);
  for (const k of Object.keys(NOV.temas)) if (usados.has(k)) opcoes.push([k, rotTema(k)]);
  if (!opcoes.some(([k]) => k === filtro)) filtro = 'todos';
  box.replaceChildren(...opcoes.map(([k, rot]) => el('button', { type: 'button', 'data-f': k, 'aria-pressed': String(k === filtro) }, rot)));
  box.onclick = (ev) => {
    const b = ev.target.closest('button[data-f]');
    if (!b) return;
    filtro = b.dataset.f;
    for (const x of box.children) x.setAttribute('aria-pressed', String(x === b));
    desenharNoticias();
  };
}
function cardVideo(v) {
  const id = /^[A-Za-z0-9_-]{6,20}$/.test(v.video_id || '') ? v.video_id : null;
  const link = id ? 'https://www.youtube.com/watch?v=' + id : v.link;
  const capa = id ? el('img', { src: `https://i.ytimg.com/vi/${id}/hqdefault.jpg`, alt: '', loading: 'lazy', width: '480', height: '270' }) : null;
  const meta = el('div', { class: 'meta' }, el('span', {}, data(v.data)), el('span', {}, '·'), el('span', {}, v.fonte_nome || v.fonte));
  const aCapa = capa ? aExterno(link, capa) : null;
  if (aCapa) { aCapa.tabIndex = -1; aCapa.setAttribute('aria-hidden', 'true'); } // repete o link do título logo abaixo
  return el('article', { class: 'card video' }, aCapa, el('h3', {}, aExterno(link, v.titulo)), meta);
}

async function novidades() {
  try {
    if (!NOV) {
      NOV = await lerJson('novidades.json');
      NOV.noticias = NOV.noticias || []; NOV.videos = NOV.videos || []; NOV.temas = NOV.temas || {};
    }
  } catch (err) {
    vazio($('not-lista'), t('erro_noticias'));
    vazio($('vid-lista'), t('erro_videos'));
    vazio($('ed-novas'), t('sem_chamadas'));
    $('atual-txt').textContent = t('sem_robo');
    return;
  }
  if (NOV.atualizado) {
    const d = new Date(NOV.atualizado.replace('Z', ':00Z'));
    $('atual-txt').textContent = t('atualizado') + (isNaN(d) ? NOV.atualizado :
      d.toLocaleString(lang === 'pt' ? 'pt-BR' : 'en-GB', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }));
  }
  const nots = noticiasDaArea();
  const vids = NOV.videos.filter(daArea);
  $('n-noticias').textContent = nots.length || '';
  $('n-videos').textContent = vids.length || '';
  montarFiltros();
  desenharNoticias();

  if (vids.length) emPartes($('vid-lista'), vids.map(cardVideo), 'videos'); else vazio($('vid-lista'), area === 'br' ? t('sem_videos') : t('sem_videos_fora'));

  // chamadas vistas nas fontes, ainda sem conferência: ficam embaixo dos editais conferidos
  const novas = nots.filter((n) => n.chamada).slice(0, 8);
  if (novas.length) $('ed-novas').replaceChildren(...novas.map(itemNoticia)); else vazio($('ed-novas'), t('sem_chamadas'));

  const nomes = [...new Set([...nots, ...vids].map((n) => n.fonte_nome).filter(Boolean))];
  $('fontes').textContent = nomes.length ? t('fontes_agora') + nomes.join(', ') + '.' : '';
}

/* ---------- Cursos gratuitos (lista conferida à mão em cursos.json) ---------- */
const GRUPO = { governo: ['cur_br', 'gov'], publico: ['cur_br', 'gov'], internacional: ['cur_int', 'int'], universidade: ['cur_int', 'int'], ong: ['cur_ong', ''] };
const campo = (c, k) => (lang === 'en' && c[k + '_en']) || c[k];

async function cursos() {
  const alvo = $('cur-lista');
  const box = $('cur-filtros');
  try {
    const C = await lerJson('cursos.json');
    const lista = (C.cursos || []).filter((c) => area === 'mundo' || (c.areas || ['br']).includes(area));
    $('n-cursos').textContent = lista.length || '';
    if (!lista.length) { box.replaceChildren(); return vazio(alvo, t('sem_cursos')); }
    const cards = lista.map((c) => {
      const [k, cls] = GRUPO[c.tipo] || ['', ''];
      const rot = k ? t(k) : '';
      const meta = el('div', { class: 'meta' }, rot ? el('span', { class: 'tag ' + cls }, rot) : null, el('span', {}, campo(c, 'quem')));
      return el('article', { class: 'card', 'data-g': k }, meta, el('h3', {}, campo(c, 'nome')), el('p', { class: 'txt' }, campo(c, 'texto')),
        c.detalhe ? el('div', { class: 'meta' }, campo(c, 'detalhe')) : null,
        el('div', { class: 'acoes' }, aExterno(c.link, t('ver_cursos'), 'btn cheio')));
    });
    // Lista grande, curso por curso e por área (só em português, Brasil): cursos.html
    if (lang === 'pt' && area === 'br') {
      cards.unshift(el('article', { class: 'card', 'data-g': 'cur_br' },
        el('div', { class: 'meta' }, el('span', { class: 'tag urg' }, 'Novo')),
        el('h3', {}, 'Lista grande: mais de 170 cursos por área'),
        el('p', { class: 'txt' }, 'Agronomia, engenharia ambiental, civil, florestal, recursos hídricos, defesa civil, clima, dados e mais. Curso por curso, com carga horária e prazo.'),
        el('div', { class: 'acoes' }, el('a', { class: 'btn cheio', href: 'cursos.html' }, 'Ver os cursos da minha área'))));
    }
    emPartes(alvo, cards, 'cursos');
    // filtro simples só no Brasil, onde há cursos públicos daqui e internacionais
    if (area !== 'br') { box.replaceChildren(); return; }
    const ops = [['', t('cur_todos')], ['cur_br', t('cur_br')], ['cur_int', t('cur_int')]];
    box.replaceChildren(...ops.map(([k, rot], i) => el('button', { type: 'button', 'data-f': k, 'aria-pressed': String(i === 0) }, rot)));
    box.onclick = (ev) => {
      const b = ev.target.closest('button[data-f]');
      if (!b) return;
      for (const x of box.children) x.setAttribute('aria-pressed', String(x === b));
      emPartes(alvo, cards.filter((c) => b.dataset.f === '' || c.dataset.g === b.dataset.f), 'cursos');
    };
  } catch (err) {
    box.replaceChildren();
    vazio(alvo, t('erro_cursos'));
  }
}

/* ---------- Dados e ferramentas (lista conferida à mão em dados.json) ----------
   Ferramentas GIS gratuitas e onde baixar dado aberto oficial. Filtro por tema e, na Europa, por país.
   Link não conferido aparece com aviso; item "em_breve" aparece sem link. */
async function dados() {
  const alvo = $('dad-lista');
  const box = $('dad-filtros');
  const boxPais = $('dad-paises');
  $('dad-nota').textContent = t(area === 'eu' ? 'dados_nota_eu' : 'dados_nota');
  if (!temDados()) { box.replaceChildren(); boxPais.replaceChildren(); alvo.replaceChildren(); if (alvo.botaoMais) alvo.botaoMais.hidden = true; $('n-dados').textContent = ''; return; }
  try {
    const D = await lerJson('dados.json');
    const nomeTema = (k) => ((D.temas || {})[k] || [k, k])[lang === 'en' ? 1 : 0];
    const nomePais = (k) => ((D.paises || {})[k] || [k, k])[lang === 'en' ? 1 : 0];
    const lista = (D.itens || []).filter((x) => x.tema !== 'programas' && (area === 'mundo' || (x.areas || ['br']).includes(area)));
    $('n-dados').textContent = lista.length || '';
    if (!lista.length) { box.replaceChildren(); boxPais.replaceChildren(); return vazio(alvo, t('sem_dados')); }
    const cards = lista.map((x) => {
      const meta = el('div', { class: 'meta' },
        el('span', { class: 'tag ' + (x.tipo === 'ferramenta' ? 'int' : 'gov') }, nomeTema(x.tema)),
        area !== 'br' && x.pais ? el('span', { class: 'tag' }, nomePais(x.pais)) : null,
        el('span', {}, campo(x, 'quem')));
      const acoes = x.status === 'em_breve' || !linkOk(x.link)
        ? el('div', { class: 'acoes' }, el('span', { class: 'tag soon' }, t('em_breve')))
        : el('div', { class: 'acoes' }, aExterno(x.link, t('ver_dados'), 'btn cheio'));
      const rodape = x.status === 'em_breve' ? null
        : x.conferido ? el('div', { class: 'meta' }, t('conferido') + data(x.conferido))
        : el('div', { class: 'meta aviso' }, t('nao_conferido'));
      return el('article', { class: 'card', 'data-tema': x.tema, 'data-pais': x.pais || '' }, meta,
        el('h3', {}, campo(x, 'nome')), el('p', { class: 'txt' }, campo(x, 'texto')),
        campo(x, 'como') ? el('p', { class: 'como' }, campo(x, 'como')) : null,
        campo(x, 'aviso') ? el('div', { class: 'meta aviso' }, '⚠️ ' + campo(x, 'aviso')) : null,
        rodape, acoes);
    });
    emPartes(alvo, cards, 'dados');
    // filtros: tema (sempre) e país (só Europa); os dois se somam
    let fTema = '', fPais = '';
    const aplicar = () => {
      const passam = cards.filter((c) => (fTema === '' || c.dataset.tema === fTema) && (fPais === '' || c.dataset.pais === fPais));
      if (passam.length) emPartes(alvo, passam, 'dados'); else vazio(alvo, t('sem_dados_filtro'));
    };
    const temas = Object.keys(D.temas || {}).filter((k) => lista.some((x) => x.tema === k));
    const botoes = (alvoBox, ops, cb) => {
      alvoBox.replaceChildren(...ops.map(([k, rot], i) => el('button', { type: 'button', 'data-f': k, 'aria-pressed': String(i === 0) }, rot)));
      alvoBox.onclick = (ev) => {
        const b = ev.target.closest('button[data-f]');
        if (!b) return;
        for (const y of alvoBox.children) y.setAttribute('aria-pressed', String(y === b));
        cb(b.dataset.f); aplicar();
      };
    };
    botoes(box, [['', t('dados_todos')], ...temas.map((k) => [k, nomeTema(k)])], (v) => { fTema = v; });
    if (area === 'eu' || area === 'mundo') {
      const paises = Object.keys(D.paises || {}).filter((k) => lista.some((x) => x.pais === k));
      botoes(boxPais, [['', t('dados_tudo_pais')], ...paises.map((k) => [k, nomePais(k)])], (v) => { fPais = v; });
    } else boxPais.replaceChildren();
  } catch (err) {
    box.replaceChildren(); boxPais.replaceChildren();
    vazio(alvo, t('erro_dados'));
  }
}

/* ---------- Mapa: nada pesado até a pessoa abrir a aba ----------
   Brasil: /mapa-editais/?embed=1 (comunidades, base de 3 MB). Europa: /mapa-editais/europa.html?embed=1 (~120 KB).
   No computador a aba põe o mapa numa moldura (iframe). No celular mostra o cartão e o botão abre o mapa em tela cheia. */
const N_COMUNIDADES = 14051; // base.json de 28/11/2026 (27 estados)
const mapaUrl = (embed) => area === 'eu'
  ? `../mapa-editais/europa.html?lang=${lang}${embed ? '&embed=1' : ''}`
  : `../mapa-editais/${lang === 'en' ? 'en.html' : ''}${embed ? '?embed=1&edital=abertos' : ''}`; // dentro do Radar já abre nos lugares com edital aberto (sem o pop-up inicial)
const DM_IMG = { br: 'https://cdn.jsdelivr.net/gh/horusp6/geohorus-site@3b2d11f73e5febcc680ed20f35dfc3ed87ceb2fb/img/mapa-editais-previa.webp',
  eu: 'https://cdn.jsdelivr.net/gh/horusp6/geohorus-site@7e1303161004e50efdf8c656c1678dcb9928db18/img/mapa-europa-previa.webp' };
DM_IMG.mundo = DM_IMG.br;
function destaque(aba) { // cartão grande do mapa, acima das abas (Paulo, 13/12: mapa mais visível)
  const d = $('destaque-mapa'); if (!d) return;
  d.hidden = !temMapa() || aba === 'mapa';
  if (d.hidden) return;
  const eu = area === 'eu';
  const img = $('dm-img'); if (img.getAttribute('src') !== DM_IMG[area]) img.src = DM_IMG[area];
  img.alt = t(eu ? 'mapa_tit_eu' : 'mapa_alt');
  $('dm-tit').textContent = t(eu ? 'dm_tit_eu' : 'dm_tit');
  $('dm-sub').textContent = t(eu ? 'dm_sub_eu' : 'dm_sub');
}
document.getElementById('destaque-mapa')?.addEventListener('click', (ev) => {
  ev.preventDefault(); history.replaceState(null, '', location.pathname + location.search + '#mapa'); abrir('mapa');
  $('t-mapa').scrollIntoView({ behavior: 'smooth', block: 'start' });
});
function carregarMapa() {
  const box = $('mapa-moldura');
  const src = mapaUrl(true);
  if (box.dataset.src === src) return;
  box.dataset.src = src;
  box.replaceChildren(el('iframe', { src, title: t(area === 'eu' ? 'mapa_tit_eu' : 'mapa_tit'), loading: 'lazy', allow: 'clipboard-write; fullscreen' }));
  box.hidden = false;
  $('p-mapa').querySelector('.mapa-card').classList.add('compacto'); // com o mapa aberto, a prévia sai e fica só o texto
  $('mapa-full').textContent = t('mapa_full');
  $('mapa-aqui').hidden = true;
  $('mapa-peso').hidden = true;
}
async function mapa() {
  const eu = area === 'eu';
  const box = $('mapa-moldura');
  if (box.dataset.src && box.dataset.src !== mapaUrl(true)) { box.replaceChildren(); box.hidden = true; delete box.dataset.src; } // trocou região/idioma
  const card = $('p-mapa').querySelector('.mapa-card');
  card.classList.add('compacto'); // o próprio mapa aparece logo abaixo; a imagem de prévia não é mais baixada
  card.querySelector('[data-t="mapa_tit"]').textContent = t(eu ? 'mapa_tit_eu' : 'mapa_tit');
  card.querySelector('[data-t="mapa_txt"]').textContent = t(eu ? 'mapa_txt_eu' : 'mapa_txt');
  $('mapa-full').href = mapaUrl(false);
  $('mapa-full').textContent = t(box.dataset.src ? 'mapa_full' : 'mapa_abrir');
  $('mapa-aqui').onclick = carregarMapa;
  $('mapa-peso').hidden = !!box.dataset.src;
  let num;
  if (eu) {
    let abertos = 0;
    try {
      const I = await lerJson('internacional.json');
      abertos = (I.chamadas || []).map(abriu).filter((c) => (c.area === 'eu' || c.area === 'int') && estaAberto(c) && !(c.prazo && c.prazo < hoje)).length;
    } catch { /* conta fica zerada */ }
    num = t('mapa_num_eu')(abertos);
  } else {
    let abertos = 0, soLista = 0;
    try {
      const E = await lerJson('../mapa-editais/editais.json');
      const ab = (E.editais || []).filter((e) => estaAberto(e) && !(e.prazo && e.prazo < hoje));
      soLista = ab.filter((e) => e.mapa === false).length;
      abertos = ab.length - soLista;
    } catch { /* conta fica sem o número */ }
    num = t('mapa_num')(N_COMUNIDADES.toLocaleString(lang === 'pt' ? 'pt-BR' : 'en-GB'), abertos, soLista);
  }
  $('mapa-num').replaceChildren(...num.map((x) => el('span', { class: 'tag' }, x)));
  if (area !== (eu ? 'eu' : area === 'mundo' ? 'mundo' : 'br')) return; // trocou de região enquanto lia
  carregarMapa(); // Paulo, 13/12: versão pequena já interativa na aba (celular também), com botão de ampliar
}

function tudo() {
  textosFixos();
  abrir(location.hash.slice(1));
  if (!NOV) $('atual-txt').textContent = t('carregando');
  INICIO.desenhar(lang, area);
  editais();
  novidades();
  cursos();
  dados();
}
tudo();
