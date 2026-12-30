/* Vagas em geoprocessamento e meio ambiente (geohorus.com/radar/vagas.html e, em inglês, jobs.html).
   Dados: vagas.json (feito à mão toda semana, ver _como_editar). Sem biblioteca externa.
   Link direto: vagas.html?onde=eu&area=geo  (onde: br, eu, na, al, as, af, oc, tudo; o antigo mundo abre tudo). Busca: ?q=qgis
   Mexeu aqui? Trocar o ?v= do vagas.js no vagas.html e rodar scripts/gerar_jobs.py (o site guarda .js por um dia). */
'use strict';

const $ = (id) => document.getElementById(id);
const EN = document.documentElement.lang === 'en';
const DIAS_SEM_PRAZO = 21; // vaga sem prazo some se ficar este tempo sem ser conferida
const T = EN ? {
  br: 'Brazil', eu: 'Europe', na: 'North America', al: 'Latin America', as: 'Asia', af: 'Africa', oc: 'Oceania', tudo: 'All', todas: 'All fields',
  emprego: 'Job', concurso: 'Public exam', bolsa: 'Fellowship or PhD', remoto: 'Remote', hibrido: 'Hybrid', presencial: 'On site',
  ate: 'Apply by', abre: 'Opens', semPrazo: 'No closing date given', faltam: (n) => (n === 0 ? 'Closes today' : n === 1 ? 'Closes tomorrow' : `Closes in ${n} days`),
  paga: 'Pay', pede: 'Needs', quem: 'Who', ver: 'See the vacancy', banca: 'Go to the exam board', conferida: 'Checked',
  total: (n) => `${n} ${n === 1 ? 'vacancy' : 'vacancies'}, closest deadline first.`, nada: 'Nothing here with this filter. Try another word or clear a filter.',
  topo: (n, d) => `${n} open vacancies · checked ${d}`, erro: 'Could not load the vacancies. Please reload the page.', semCon: 'offline',
} : {
  br: 'Brasil', eu: 'Europa', na: 'América do Norte', al: 'América Latina', as: 'Ásia', af: 'África', oc: 'Oceania', tudo: 'Tudo', todas: 'Todas as áreas',
  emprego: 'Emprego', concurso: 'Concurso', bolsa: 'Bolsa ou doutorado', remoto: 'Remoto', hibrido: 'Híbrido', presencial: 'Presencial',
  ate: 'Até', abre: 'Abre em', semPrazo: 'Sem prazo divulgado', faltam: (n) => (n === 0 ? 'Fecha hoje' : n === 1 ? 'Fecha amanhã' : `Fecha em ${n} dias`),
  paga: 'Paga', pede: 'Pede', quem: 'Quem', ver: 'Ver a vaga', banca: 'Ir ao site da banca', conferida: 'Conferida em',
  total: (n) => `${n} ${n === 1 ? 'vaga' : 'vagas'}, do prazo mais perto para o mais longe.`, nada: 'Nenhuma vaga com esse filtro. Tente outra palavra ou tire um filtro.',
  topo: (n, d) => `${n} vagas abertas · conferidas em ${d}`, erro: 'Não deu para carregar as vagas agora. Recarregue a página.', semCon: 'sem conexão',
};
// Ordem dos botões. Região sem vaga aberta não aparece; volta sozinha quando entrar vaga.
const REGIOES = EN ? ['tudo', 'eu', 'na', 'al', 'as', 'af', 'oc', 'br'] : ['br', 'eu', 'na', 'al', 'as', 'af', 'oc', 'tudo'];
const INICIAL = EN ? 'tudo' : 'br';
const estado = { onde: INICIAL, area: '', q: '', remoto: false };
let VAGAS = [];
let AREAS = [];

function el(tag, attrs, ...filhos) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v == null || v === false) continue;
    if (k === 'class') e.className = v; else e.setAttribute(k, v);
  }
  for (const f of filhos) if (f != null && f !== '') e.append(f instanceof Node ? f : String(f));
  return e;
}

// Só abre link https (o JSON é nosso, mas não custa conferir).
function aExterno(url, texto, cls) {
  let ok = false;
  try { ok = new URL(url).protocol === 'https:'; } catch (e) { ok = false; }
  return ok ? el('a', { href: url, class: cls, target: '_blank', rel: 'noopener' }, texto) : el('span', { class: cls }, texto);
}

const semAcento = (s) => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const campo = (v, k) => (EN && v[k + '_en']) || v[k] || '';
const nomeArea = (id) => { const a = AREAS.find((x) => x.id === id); return a ? campo(a, 'nome') : id; };

function data(iso) {
  const [a, m, d] = String(iso).split('-').map(Number);
  return new Date(a, m - 1, d).toLocaleDateString(EN ? 'en-GB' : 'pt-BR', EN ? { day: 'numeric', month: 'short', year: 'numeric' } : undefined);
}

// Dias de hoje (relógio de quem lê) até a data; negativo = já passou.
function diasAte(iso) {
  const [a, m, d] = String(iso).split('-').map(Number);
  const h = new Date();
  return Math.round((Date.UTC(a, m - 1, d) - Date.UTC(h.getFullYear(), h.getMonth(), h.getDate())) / 864e5);
}

const aberta = (v) => (v.prazo ? diasAte(v.prazo) >= 0 : diasAte(v.conferido) >= -DIAS_SEM_PRAZO);

const lugar = (v) => (v.regiao === 'br' ? 'br' : v.continente);

function passa(v, f) {
  if (f.onde !== 'tudo' && lugar(v) !== f.onde) return false;
  if (f.area && !v.areas.includes(f.area)) return false;
  if (f.remoto && v.modo !== 'remoto' && v.modo !== 'hibrido') return false;
  const termos = semAcento(f.q).split(/\s+/).filter(Boolean);
  if (!termos.length) return true;
  const alvo = semAcento([v.titulo, v.titulo_en, v.empregador, v.empregador_en, v.local, v.local_en, v.pais, v.pais_en, v.pede, v.pede_en, T[v.tipo], ...v.areas.map(nomeArea)].join(' '));
  return termos.every((t) => alvo.includes(t));
}

const contar = (muda) => VAGAS.filter((v) => passa(v, { ...estado, ...muda })).length;

function gravarUrl() {
  const p = new URLSearchParams();
  if (estado.onde !== INICIAL) p.set('onde', estado.onde);
  if (estado.area) p.set('area', estado.area);
  if (estado.q) p.set('q', estado.q);
  const s = p.toString();
  history.replaceState(null, '', location.pathname + (s ? '?' + s : '') + location.hash);
}

function botoes(box, ops, chave) {
  box.replaceChildren(...ops.map(([id, nome]) => {
    const b = el('button', { type: 'button', id: `f-${chave}-${id || 'todas'}`, 'aria-pressed': String(estado[chave] === id) }, nome, ' ', el('span', { class: 'n' }, String(contar({ [chave]: id }))));
    b.addEventListener('click', () => { estado[chave] = id; gravarUrl(); desenhar(); $(b.id).focus(); });
    return b;
  }));
}

function etiquetaPrazo(v) {
  if (v.abre && diasAte(v.abre) > 0) return el('span', { class: 'tag soon' }, `${T.abre} ${data(v.abre)}`);
  if (!v.prazo) return el('span', { class: 'tag watch' }, T.semPrazo);
  const n = diasAte(v.prazo);
  return el('span', { class: n <= 7 ? 'tag urg' : 'tag open' }, n <= 14 ? T.faltam(n) : `${T.ate} ${data(v.prazo)}`);
}

function cartao(v) {
  const etiqueta = etiquetaPrazo(v);
  const linhas = [];
  const linha = (rot, txt) => { if (txt) linhas.push(el('dt', null, rot), el('dd', null, txt)); };
  if (v.prazo && !etiqueta.textContent.includes(data(v.prazo))) linha(EN ? 'Closes' : 'Prazo', data(v.prazo));
  linha(T.paga, campo(v, 'paga'));
  linha(T.pede, campo(v, 'pede'));
  linha(T.quem, campo(v, 'quem'));
  return el('article', { class: 'card' },
    el('div', { class: 'meta' }, etiqueta, el('span', { class: 'tag' }, T[v.tipo]), v.modo ? el('span', { class: 'tag cont' }, T[v.modo]) : null),
    el('h3', null, aExterno(v.link, campo(v, 'titulo'))),
    el('p', { class: 'onde' }, el('strong', null, campo(v, 'empregador')), ` · ${campo(v, 'local')}${v.regiao === 'br' && !EN ? '' : ', ' + campo(v, 'pais')}`),
    linhas.length ? el('dl', null, ...linhas) : null,
    campo(v, 'obs') ? el('p', { class: 'obs' }, campo(v, 'obs')) : null,
    el('div', { class: 'acoes' }, aExterno(v.link, v.tipo === 'concurso' ? T.banca : T.ver, 'btn cheio')),
    el('div', { class: 'meta' }, `${T.conferida} ${data(v.conferido)}`));
}

// Aberta com prazo primeiro (o mais perto antes), depois sem prazo, depois as que ainda vão abrir.
const ordem = (v) => (v.abre && diasAte(v.abre) > 0 ? '2' + v.abre : v.prazo ? '0' + v.prazo : '1');

function desenhar() {
  botoes($('vg-regiao'), REGIOES.filter((r) => r === 'tudo' || r === estado.onde || VAGAS.some((v) => lugar(v) === r)).map((r) => [r, T[r]]), 'onde');
  botoes($('vg-areas'), [['', T.todas], ...AREAS.filter((a) => a.id === estado.area || contar({ area: a.id })).map((a) => [a.id, campo(a, 'nome')])], 'area');
  const lista = VAGAS.filter((v) => passa(v, estado)).sort((a, b) => ordem(a).localeCompare(ordem(b)));
  $('cur-total').textContent = lista.length ? T.total(lista.length) : T.nada;
  $('vg-lista').replaceChildren(...lista.map(cartao));
}

/* ---------- E-mail (só na página em português): manda para /api/assinar, no próprio site. ---------- */
function email() {
  const form = $('em-form');
  if (!form) return;
  const msg = $('em-msg');
  form.addEventListener('submit', async (ev) => {
    ev.preventDefault();
    msg.className = ''; msg.textContent = '';
    const em = $('em-email').value.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(em)) { msg.className = 'ruim'; msg.textContent = 'Confira o e-mail digitado.'; return; }
    if (!$('em-ok').checked) { msg.className = 'ruim'; msg.textContent = 'Marque a caixa de aceite para receber a lista.'; return; }
    const btn = $('em-btn');
    btn.disabled = true;
    try {
      const r = await fetch('/api/assinar', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ email: em, areas: [], origem: 'vagas', site: $('em-site').value }),
      });
      if (!r.ok) throw new Error(String(r.status));
      form.reset();
      msg.className = 'bom';
      msg.textContent = 'Pronto! A próxima lista chega no seu e-mail.';
      location.assign('/obrigado/');
    } catch (e) {
      msg.className = 'ruim';
      msg.textContent = 'Não deu para gravar agora. Tente de novo daqui a pouco ou escreva para paulo@geohorus.com.';
    } finally {
      btn.disabled = false;
    }
  });
}

async function iniciar() {
  email();
  try {
    const r = await fetch('vagas.json', { cache: 'no-cache' });
    if (!r.ok) throw new Error(String(r.status));
    const d = await r.json();
    AREAS = d.areas_lista || [];
    VAGAS = (d.vagas || []).filter(aberta);
    $('atual-txt').textContent = T.topo(VAGAS.length, data(d.atualizado));
  } catch (e) {
    $('cur-total').textContent = T.erro;
    $('atual-txt').textContent = T.semCon;
    return;
  }
  const p = new URLSearchParams(location.search);
  const onde = p.get('onde') === 'mundo' ? 'tudo' : p.get('onde');
  if (REGIOES.includes(onde)) estado.onde = onde;
  if (AREAS.some((a) => a.id === p.get('area'))) estado.area = p.get('area');
  estado.q = p.get('q') || '';
  $('vg-busca').value = estado.q;
  let t;
  $('vg-busca').addEventListener('input', (ev) => {
    clearTimeout(t);
    t = setTimeout(() => { estado.q = ev.target.value.trim(); gravarUrl(); desenhar(); }, 200);
  });
  $('vg-remoto').addEventListener('change', (ev) => { estado.remoto = ev.target.checked; desenhar(); });
  desenhar();
}

iniciar();
