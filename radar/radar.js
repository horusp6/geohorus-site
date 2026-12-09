/* Radar GEO HORUS (radar.js; app.js e dicas.json antigos ficam só até o cache de 1 h da Cloudflare virar, depois podem ser apagados). Lê três arquivos e monta as abas:
   - ../mapa-editais/editais.json  (a MESMA lista do mapa: um arquivo só, conferido pela GEO HORUS)
   - novidades.json                (notícias e vídeos, gerado todo dia pelo robô scripts/atualizar_radar.py)
   - cursos.json                   (cursos gratuitos públicos, conferidos à mão)
   Segurança: todo texto vem de fora, então entra na página só por textContent (nunca innerHTML),
   e link só é aceito se for http(s). */
'use strict';

const $ = (id) => document.getElementById(id);
const hoje = new Date().toISOString().slice(0, 10);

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
  try { const p = new URL(u, location.href); return (p.protocol === 'https:' || p.protocol === 'http:') ? p.href : null; }
  catch { return null; }
}
function aExterno(url, texto, cls) {
  const h = linkOk(url);
  return h ? el('a', { href: h, target: '_blank', rel: 'noopener noreferrer', class: cls }, texto) : el('span', {}, texto);
}
const MESES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
function dataBr(iso) {
  if (!iso) return '';
  const [a, m, d] = iso.slice(0, 10).split('-');
  return `${+d} ${MESES[+m - 1]} ${a}`;
}
function diasAte(iso) { return Math.round((Date.parse(iso) - Date.parse(hoje)) / 864e5); }
async function lerJson(url) {
  const r = await fetch(url, { cache: 'no-cache' });
  if (!r.ok) throw new Error(url + ' ' + r.status);
  return r.json();
}
function vazio(alvo, msg) { alvo.replaceChildren(el('div', { class: 'vazio' }, msg)); }

/* ---------- abas (com #endereço para poder mandar o link de uma aba) ---------- */
const ABAS = ['editais', 'noticias', 'videos', 'cursos'];
function abrir(aba) {
  if (!ABAS.includes(aba)) aba = 'editais';
  for (const a of ABAS) {
    $('t-' + a).setAttribute('aria-selected', String(a === aba));
    $('t-' + a).tabIndex = a === aba ? 0 : -1;
    $('p-' + a).hidden = a !== aba;
  }
}
document.querySelector('.abas').addEventListener('click', (ev) => {
  const b = ev.target.closest('button[data-aba]');
  if (b) { history.replaceState(null, '', '#' + b.dataset.aba); abrir(b.dataset.aba); }
});
window.addEventListener('hashchange', () => abrir(location.hash.slice(1)));
abrir(location.hash.slice(1));

/* ---------- Editais (do mapa) ---------- */
const ORDEM = { aberto: 0, continuo: 1, acompanhar: 2 };
const ROTULO = { aberto: ['Aberto', 'open'], continuo: ['Fluxo contínuo', 'cont'], acompanhar: ['Para acompanhar', 'watch'] };

function cardEdital(e) {
  const [rot, cls] = ROTULO[e.status] || ['', ''];
  const meta = el('div', { class: 'meta' }, el('span', { class: 'tag ' + cls }, rot));
  if (e.status === 'aberto' && e.prazo) {
    const d = diasAte(e.prazo);
    meta.append(el('span', { class: 'tag' + (d <= 10 ? ' urg' : '') }, d === 0 ? 'termina hoje' : d === 1 ? 'termina amanhã' : `faltam ${d} dias`));
  }
  if (e.conferido) meta.append(el('span', {}, 'conferido em ' + dataBr(e.conferido)));

  const dl = el('dl', {});
  for (const [rotulo, v] of [['Prazo', e.prazo_txt], ['Valor', e.valor], ['Quem pode', e.quem], ['Onde', e.onde_txt], ['Financia', e.financiador]]) {
    if (v) dl.append(el('dt', {}, rotulo), el('dd', {}, v));
  }
  const acoes = el('div', { class: 'acoes' },
    aExterno(e.link, 'Ler o edital oficial', 'btn cheio'),
    el('a', { class: 'btn', href: '../mapa-editais/?edital=' + encodeURIComponent(e.id) }, 'Ver no mapa'));
  return el('article', { class: 'card' }, meta, el('h3', {}, e.nome || e.curto), dl, acoes);
}

async function editais() {
  const alvo = $('ed-lista');
  try {
    const E = await lerJson('../mapa-editais/editais.json');
    // mesma regra do mapa: edital aberto com prazo vencido some sozinho
    const lista = (E.editais || [])
      .filter((e) => !(e.status === 'aberto' && e.prazo && e.prazo < hoje))
      .sort((a, b) => (ORDEM[a.status] ?? 9) - (ORDEM[b.status] ?? 9) || (a.prazo || '9').localeCompare(b.prazo || '9'));
    $('n-editais').textContent = lista.filter((e) => e.status !== 'acompanhar').length || '';
    if (!lista.length) return vazio(alvo, 'Nenhum edital cadastrado agora.');
    alvo.replaceChildren(...lista.map(cardEdital));
    if (E.atualizado) $('ed-nota').prepend(`Lista conferida em ${dataBr(E.atualizado)}. `);
  } catch (err) {
    vazio(alvo, 'Não deu para carregar a lista de editais agora. Veja no mapa de editais.');
  }
}

/* ---------- Notícias e vídeos (do robô) ---------- */
let NOV = { noticias: [], videos: [], temas: {} };
let filtro = 'todos';

function itemNoticia(n) {
  const meta = el('div', { class: 'meta' }, el('span', {}, dataBr(n.data)), el('span', {}, '·'), el('span', {}, n.fonte_nome || n.fonte));
  if (n.regiao) meta.append(el('span', { class: 'tag ne' }, 'Nordeste / AL'));
  for (const t of n.temas || []) if (NOV.temas[t]) meta.append(el('span', { class: 'tag' }, NOV.temas[t]));
  return el('article', { class: 'card' }, el('div', { class: 'corpo' }, el('h3', {}, aExterno(n.link, n.titulo)), meta));
}

function desenharNoticias() {
  const alvo = $('not-lista');
  const lista = NOV.noticias.filter((n) =>
    filtro === 'todos' ? true : filtro === 'regiao' ? n.regiao : (n.temas || []).includes(filtro));
  if (!lista.length) return vazio(alvo, 'Nada com esse filtro nos últimos 60 dias.');
  alvo.replaceChildren(...lista.map(itemNoticia));
}

function montarFiltros() {
  const box = $('filtros');
  const usados = new Set(NOV.noticias.flatMap((n) => n.temas || []));
  const opcoes = [['todos', 'Tudo'], ['regiao', 'Nordeste e Alagoas'],
    ...Object.entries(NOV.temas).filter(([k]) => usados.has(k))];
  box.replaceChildren(...opcoes.map(([k, rot]) =>
    el('button', { type: 'button', 'data-f': k, 'aria-pressed': String(k === filtro) }, rot)));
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
  const meta = el('div', { class: 'meta' }, el('span', {}, dataBr(v.data)), el('span', {}, '·'), el('span', {}, v.fonte_nome || v.fonte));
  return el('article', { class: 'card video' }, capa ? aExterno(link, capa) : null, el('h3', {}, aExterno(link, v.titulo)), meta);
}

async function novidades() {
  try {
    NOV = await lerJson('novidades.json');
    NOV.noticias = NOV.noticias || []; NOV.videos = NOV.videos || []; NOV.temas = NOV.temas || {};
  } catch (err) {
    vazio($('not-lista'), 'Não deu para carregar as notícias agora. Tente de novo mais tarde.');
    vazio($('vid-lista'), 'Não deu para carregar os vídeos agora.');
    vazio($('ed-novas'), 'Sem chamadas novas para mostrar agora.');
    $('atual').lastChild.textContent = 'sem conexão com o robô agora';
    return;
  }
  if (NOV.atualizado) {
    const d = new Date(NOV.atualizado.replace('Z', ':00Z'));
    $('atual').lastChild.textContent = 'Atualizado em ' + (isNaN(d) ? NOV.atualizado :
      d.toLocaleString('pt-BR', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }));
  }
  $('n-noticias').textContent = NOV.noticias.length || '';
  $('n-videos').textContent = NOV.videos.length || '';
  montarFiltros();
  desenharNoticias();

  const vids = $('vid-lista');
  if (NOV.videos.length) vids.replaceChildren(...NOV.videos.map(cardVideo)); else vazio(vids, 'Nenhum vídeo novo nos últimos meses.');

  // Chamadas vistas nas fontes (tema "editais"), ainda sem conferência: ficam embaixo dos editais conferidos
  const novas = NOV.noticias.filter((n) => n.chamada).slice(0, 8);
  if (novas.length) $('ed-novas').replaceChildren(...novas.map(itemNoticia)); else vazio($('ed-novas'), 'Nenhuma chamada nova nas fontes nos últimos 60 dias.');

  const nomes = [...new Set([...NOV.noticias, ...NOV.videos].map((n) => n.fonte_nome).filter(Boolean))];
  if (nomes.length) $('fontes').textContent = 'Fontes com itens agora: ' + nomes.join(', ') + '.';
}

/* ---------- Cursos gratuitos (lista conferida à mão em cursos.json) ---------- */
const GRUPO = { governo: ['Brasil · público', 'gov'], publico: ['Brasil · público', 'gov'],
  internacional: ['Internacional', 'int'], universidade: ['Internacional', 'int'], ong: ['Sem fins lucrativos', ''] };
async function cursos() {
  const alvo = $('cur-lista');
  try {
    const C = await lerJson('cursos.json');
    const lista = C.cursos || [];
    $('n-cursos').textContent = lista.length || '';
    if (!lista.length) return vazio(alvo, 'Cursos em breve.');
    const cards = lista.map((c) => {
      const [rot, cls] = GRUPO[c.tipo] || ['', ''];
      const meta = el('div', { class: 'meta' }, rot ? el('span', { class: 'tag ' + cls }, rot) : null, el('span', {}, c.quem));
      const card = el('article', { class: 'card', 'data-g': rot }, meta, el('h3', {}, c.nome), el('p', { style: 'margin:0' }, c.texto),
        c.detalhe ? el('div', { class: 'meta' }, c.detalhe) : null,
        el('div', { class: 'acoes' }, aExterno(c.link, 'Ver os cursos', 'btn cheio')));
      return card;
    });
    alvo.replaceChildren(...cards);
    // filtro simples: Todos / Brasil · público / Internacional
    const box = $('cur-filtros');
    const ops = ['Todos', 'Brasil · público', 'Internacional'];
    box.replaceChildren(...ops.map((o, i) => el('button', { type: 'button', 'data-f': o, 'aria-pressed': String(i === 0) }, o)));
    box.onclick = (ev) => {
      const b = ev.target.closest('button[data-f]');
      if (!b) return;
      for (const x of box.children) x.setAttribute('aria-pressed', String(x === b));
      for (const k of cards) k.hidden = !(b.dataset.f === 'Todos' || k.dataset.g === b.dataset.f);
    };
  } catch (err) {
    vazio(alvo, 'Não deu para carregar os cursos agora.');
  }
}

editais();
novidades();
cursos();
