/* Lista grande de cursos grátis com certificado, com filtro por área (geohorus.com/radar/cursos.html).
   Dados: cursos-lista.json (feito à mão, ver _como_editar). Sem biblioteca externa.
   Link direto para uma área: cursos.html?area=agronomia  (ids em areas_lista). Busca: ?q=irrigacao */
'use strict';

const $ = (id) => document.getElementById(id);
const POR_PAGINA = 10; // no celular, 30 de uma vez davam quase 10 mil pixels de rolagem
const estado = { area: '', q: '', curtos: false, ja: false, mostrar: POR_PAGINA };
let CURSOS = [];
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

function dataBR(iso) {
  const [a, m, d] = String(iso).split('-');
  return d && m && a ? `${d}/${m}/${a}` : iso;
}

function hoje() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function lerUrl() {
  const p = new URLSearchParams(location.search);
  const a = p.get('area') || '';
  estado.area = AREAS.some((x) => x.id === a) ? a : '';
  estado.q = p.get('q') || '';
  $('cur-busca').value = estado.q;
}

function gravarUrl() {
  const p = new URLSearchParams();
  if (estado.area) p.set('area', estado.area);
  if (estado.q) p.set('q', estado.q);
  const s = p.toString();
  history.replaceState(null, '', location.pathname + (s ? '?' + s : '') + location.hash);
}

function filtrar() {
  const termos = semAcento(estado.q).split(/\s+/).filter(Boolean);
  const h = hoje();
  return CURSOS.filter((c) => {
    if (c.inscricao_ate && c.inscricao_ate < h) return false; // turma fechou: some sozinho
    if (estado.area && !c.areas.includes(estado.area)) return false;
    if (estado.curtos && c.horas > 20) return false;
    if (estado.ja && c.inscricao !== 'imediata') return false;
    if (termos.length) {
      const alvo = semAcento(`${c.nome} ${c.quem} ${c.escola} ${c.areas.map(nomeArea).join(' ')}`);
      if (!termos.every((t) => alvo.includes(t))) return false;
    }
    return true;
  });
}

const nomeArea = (id) => (AREAS.find((a) => a.id === id) || {}).nome || id;

function contar(id) {
  const h = hoje();
  return CURSOS.filter((c) => !(c.inscricao_ate && c.inscricao_ate < h) && (!id || c.areas.includes(id))).length;
}

function botoesArea() {
  const box = $('cur-areas');
  const todos = [{ id: '', nome: 'Todas as áreas' }, ...AREAS];
  box.replaceChildren(...todos.map((a) => {
    const b = el('button', { type: 'button', 'aria-pressed': String(estado.area === a.id), 'data-area': a.id },
      a.nome, el('span', { class: 'n' }, String(contar(a.id))));
    b.addEventListener('click', () => {
      estado.area = a.id; estado.mostrar = POR_PAGINA;
      box.querySelectorAll('button').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
      gravarUrl(); desenhar();
    });
    return b;
  }));
}

function cartao(c) {
  const prazo = c.inscricao === 'imediata'
    ? el('span', { class: 'tag open' }, 'Começa na hora')
    : el('span', { class: 'tag cont' }, `Inscrição até ${dataBR(c.inscricao_ate)}`);
  const meta = el('div', { class: 'meta' },
    el('span', { class: 'tag gov' }, 'Grátis'),
    c.certificado ? el('span', { class: 'tag' }, 'Certificado') : null,
    el('span', null, `${c.horas} h`),
    prazo,
    c.destaque ? el('span', { class: 'tag dest' }, c.destaque) : null);
  const areas = el('div', { class: 'areas' }, ...c.areas.map((a) => el('span', { class: 'tag' }, nomeArea(a))));
  return el('article', { class: 'card' },
    el('h3', null, aExterno(c.link, c.nome)),
    el('p', { class: 'escola' }, c.escola.startsWith(c.quem) ? c.escola : `${c.quem} · ${c.escola}`),
    meta, areas,
    el('div', { class: 'acoes' }, aExterno(c.link, 'Ver o curso no site oficial', 'btn cheio')));
}

function desenhar() {
  const lista = filtrar();
  const area = estado.area ? ` em ${nomeArea(estado.area)}` : '';
  $('cur-total').textContent = lista.length
    ? `${lista.length} ${lista.length === 1 ? 'curso' : 'cursos'}${area}.`
    : `Nenhum curso${area} com esse filtro. Tente outra palavra ou tire um filtro.`;
  const box = $('cur-lista');
  box.replaceChildren(...lista.slice(0, estado.mostrar).map(cartao));
  const mais = $('cur-mais');
  mais.hidden = lista.length <= estado.mostrar;
  mais.textContent = `Ver mais cursos (faltam ${lista.length - estado.mostrar})`;
}

/* ---------- E-mail: manda para /api/assinar (Worker do site). Nada sai daqui para outro domínio. ---------- */
function email() {
  const form = $('em-form');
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
        body: JSON.stringify({ email: em, areas: estado.area ? [estado.area] : [], origem: 'cursos', site: $('em-site').value }),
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
    const r = await fetch('cursos-lista.json', { cache: 'no-cache' });
    if (!r.ok) throw new Error(String(r.status));
    const d = await r.json();
    AREAS = d.areas_lista || [];
    CURSOS = (d.cursos || []).slice().sort((a, b) => (b.destaque ? 1 : 0) - (a.destaque ? 1 : 0) || a.nome.localeCompare(b.nome, 'pt'));
    $('atual-txt').textContent = `${contar('')} cursos · conferidos em ${dataBR(d.atualizado)}`;
  } catch (e) {
    $('cur-total').textContent = 'Não deu para carregar os cursos agora. Recarregue a página.';
    $('atual-txt').textContent = 'sem conexão';
    return;
  }
  lerUrl();
  botoesArea();
  let t;
  $('cur-busca').addEventListener('input', (ev) => {
    clearTimeout(t);
    t = setTimeout(() => { estado.q = ev.target.value.trim(); estado.mostrar = POR_PAGINA; gravarUrl(); desenhar(); }, 200);
  });
  $('cur-curtos').addEventListener('change', (ev) => { estado.curtos = ev.target.checked; estado.mostrar = POR_PAGINA; desenhar(); });
  $('cur-ja').addEventListener('change', (ev) => { estado.ja = ev.target.checked; estado.mostrar = POR_PAGINA; desenhar(); });
  $('cur-mais').addEventListener('click', () => {
    const vistos = estado.mostrar;
    estado.mostrar += POR_PAGINA; desenhar();
    const novo = $('cur-lista').children[vistos]; // o foco vai para o primeiro curso novo (teclado e leitor de tela)
    if (novo) { novo.tabIndex = -1; novo.focus({ preventScroll: true }); }
  });
  desenhar();
}

iniciar();
