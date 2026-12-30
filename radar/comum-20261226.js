/* Radar GEO HORUS, parte comum (comum-20261226.js; antes comum.js): usada pela página inicial (inicio.js) e pelas páginas
   concursos, eventos, ferramentas e tendências (portal.js). Tudo dentro de PORTAL, para não brigar
   com as funções do radar.js. Todo texto entra na página por textContent e link só abre se for http(s).
   ATENÇÃO: o site guarda .js por um dia. Se mexer aqui, salve com nome novo e troque nas páginas. */
'use strict';

const PORTAL = (() => {
  const MES = {
    pt: ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'],
    en: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
  };
  const MES_LONGO = {
    pt: ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'],
    en: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'],
  };
  const DIAS_VAGA_SEM_PRAZO = 21; // mesma regra do vagas.js

  /* ---------- página ---------- */
  function el(tag, attrs, ...filhos) {
    const e = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs || {})) {
      if (v == null || v === false) continue;
      if (k === 'class') e.className = v; else e.setAttribute(k, v);
    }
    for (const f of filhos) if (f != null && f !== '' && f !== false) e.append(f instanceof Node ? f : String(f));
    return e;
  }
  function linkOk(u) {
    try { const p = new URL(u, location.href); return /^https?:$/.test(p.protocol) ? p.href : null; } catch { return null; }
  }
  function fora(url, texto, cls) {
    const h = linkOk(url);
    return h ? el('a', { href: h, class: cls, target: '_blank', rel: 'noopener noreferrer' }, texto) : el('span', { class: cls }, texto);
  }
  const cache = {};
  function ler(url) {
    if (!cache[url]) cache[url] = fetch(url, { cache: 'no-cache' }).then((r) => { if (!r.ok) throw new Error(url + ' ' + r.status); return r.json(); });
    return cache[url];
  }
  /* arquivo que falhar vira null, para uma lista fora do ar não derrubar as outras */
  const lerOuNada = (url) => ler(url).catch(() => null);

  /* ---------- texto e data ---------- */
  const semAcento = (s) => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const campo = (o, k, en) => (en && o[k + '_en']) || o[k] || '';
  const partes = (iso) => String(iso).slice(0, 10).split('-').map(Number);
  function dias(iso) { // de hoje (relógio de quem lê) até a data; negativo = já passou
    const [a, m, d] = partes(iso);
    const h = new Date();
    return Math.round((Date.UTC(a, m - 1, d) - Date.UTC(h.getFullYear(), h.getMonth(), h.getDate())) / 864e5);
  }
  function somaDias(n) { const h = new Date(); return new Date(h.getFullYear(), h.getMonth(), h.getDate() + n); }
  function data(iso, en, semAno) {
    const [a, m, d] = partes(iso);
    return `${d} ${MES[en ? 'en' : 'pt'][m - 1]}${semAno ? '' : ' ' + a}`;
  }
  function periodo(ini, fim, en) {
    if (!fim || fim === ini) return data(ini, en);
    const [a, m, d] = partes(ini); const [a2, m2, d2] = partes(fim);
    const M = MES[en ? 'en' : 'pt'];
    if (a === a2 && m === m2) return en ? `${d} to ${d2} ${M[m - 1]} ${a}` : `${d} a ${d2} ${M[m - 1]} ${a}`;
    return a === a2 ? `${d} ${M[m - 1]} ${en ? 'to' : 'a'} ${d2} ${M[m2 - 1]} ${a}` : `${data(ini, en)} ${en ? 'to' : 'a'} ${data(fim, en)}`;
  }
  const mesLongo = (iso, en) => { const [a, m] = partes(iso); const n = MES_LONGO[en ? 'en' : 'pt'][m - 1]; return en ? `${n} ${a}` : `${n[0].toUpperCase()}${n.slice(1)} de ${a}`; };
  function fecha(n, en) {
    if (en) return n === 0 ? 'closes today' : n === 1 ? 'closes tomorrow' : `${n} days left`;
    return n === 0 ? 'fecha hoje' : n === 1 ? 'fecha amanhã' : `faltam ${n} dias`;
  }
  function casa(termo, texto) { // todas as palavras digitadas, em qualquer ordem, sem ligar para acento
    const t = semAcento(termo).split(/\s+/).filter(Boolean);
    return t.every((x) => texto.includes(x));
  }

  /* ---------- listas prontas (vencido já sai aqui) ---------- */
  const UFS = { AC: 'Acre', AL: 'Alagoas', AP: 'Amapá', AM: 'Amazonas', BA: 'Bahia', CE: 'Ceará', DF: 'Distrito Federal', ES: 'Espírito Santo', GO: 'Goiás', MA: 'Maranhão', MT: 'Mato Grosso', MS: 'Mato Grosso do Sul', MG: 'Minas Gerais', PA: 'Pará', PB: 'Paraíba', PR: 'Paraná', PE: 'Pernambuco', PI: 'Piauí', RJ: 'Rio de Janeiro', RN: 'Rio Grande do Norte', RS: 'Rio Grande do Sul', RO: 'Rondônia', RR: 'Roraima', SC: 'Santa Catarina', SP: 'São Paulo', SE: 'Sergipe', TO: 'Tocantins', BR: 'Brasil todo' };
  function ufDoLocal(local) {
    const m = /,\s*([A-Z]{2})\b/.exec(local || '');
    if (m && UFS[m[1]]) return m[1];
    const s = Object.entries(UFS).filter(([u]) => u !== 'BR').sort((a, b) => b[1].length - a[1].length).find(([, n]) => (local || '').includes(n));
    return s ? s[0] : '';
  }
  function situacao(c) {
    if (c.situacao === 'previsto' || c.situacao === 'suspenso') return c.situacao;
    if (c.prazo && dias(c.prazo) < 0) return 'encerrado';
    if (c.abre && dias(c.abre) > 0) return 'em_breve';
    return 'aberto';
  }
  const PESO = { aberto: 0, em_breve: 1, previsto: 2, suspenso: 3 };
  /* concursos.json + os itens de tipo "concurso" do vagas.json (se o id se repete, vale o do concursos.json) */
  function concursos(C, V) {
    const meus = (C && C.concursos) || [];
    const ids = new Set(meus.map((c) => c.id));
    const deVagas = ((V && V.vagas) || []).filter((v) => v.tipo === 'concurso' && !ids.has(v.id)).map((v) => ({
      id: v.id, titulo: v.titulo, orgao: v.empregador, local: v.local, uf: ufDoLocal(v.local), nivel: [], areas: v.areas,
      paga: v.paga, pede: v.pede, abre: v.abre, prazo: v.prazo, obs: v.obs, link: v.link, fonte: v.fonte, conferido: v.conferido,
    }));
    return [...meus, ...deVagas].map((c) => ({ ...c, sit: situacao(c) })).filter((c) => c.sit !== 'encerrado')
      .sort((a, b) => PESO[a.sit] - PESO[b.sit] || String(a.sit === 'em_breve' ? a.abre : a.prazo || '9').localeCompare(String(b.sit === 'em_breve' ? b.abre : b.prazo || '9')));
  }
  const vagas = (V) => ((V && V.vagas) || []).filter((v) => (v.prazo ? dias(v.prazo) >= 0 : dias(v.conferido) >= -DIAS_VAGA_SEM_PRAZO));
  const eventos = (E) => ((E && E.eventos) || []).filter((e) => !e.inicio || dias(e.fim || e.inicio) >= 0)
    .sort((a, b) => String(a.inicio || '9').localeCompare(String(b.inicio || '9')));
  /* editais do Brasil (mapa-editais) ou chamadas da Europa e América do Norte (internacional.json) */
  function editais(E, I, area, en) {
    const tx = (v) => (v && typeof v === 'object' ? (en ? v.en || v.pt : v.pt || v.en) : v || '');
    const doBr = () => ((E && E.editais) || []).map((e) => ({ id: e.id, titulo: e.nome || e.curto, quem: e.financiador, status: e.status, prazo: e.prazo, link: e.link, mais: [e.quem, e.onde_txt, e.valor].join(' ') }));
    const fora = () => ((I && I.chamadas) || []).filter((c) => area === 'mundo' || c.area === area || c.area === 'int').map((c) => ({ id: c.id, titulo: tx(c.nome), quem: tx(c.financiador), status: c.status, prazo: c.prazo, link: c.link, mais: [tx(c.quem), tx(c.texto)].join(' ') }));
    const lista = area === 'br' ? doBr() : area === 'mundo' ? [...doBr(), ...fora()] : fora(); // mundo = todos os países (26/12)
    return lista.filter((e) => e.status !== 'acompanhar' && !(e.prazo && dias(e.prazo) < 0));
  }

  /* ---------- caixa de e-mail (só nas páginas em português) ---------- */
  function email(origem) {
    const form = document.getElementById('em-form');
    if (!form) return;
    const v = (id) => document.getElementById(id);
    const msg = v('em-msg');
    const diz = (cls, txt) => { msg.className = cls; msg.textContent = txt; };
    form.addEventListener('submit', async (ev) => {
      ev.preventDefault();
      diz('', '');
      const em = v('em-email').value.trim();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(em)) return diz('ruim', 'Confira o e-mail digitado.');
      if (!v('em-ok').checked) return diz('ruim', 'Marque a caixa de aceite para receber a lista.');
      const btn = v('em-btn');
      btn.disabled = true;
      try {
        const r = await fetch('/api/assinar', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ email: em, areas: [], origem, site: v('em-site').value }) });
        if (!r.ok) throw new Error(String(r.status));
        form.reset();
        diz('bom', 'Pronto! A próxima lista chega no seu e-mail.');
        location.assign('/obrigado/');
      } catch {
        diz('ruim', 'Não deu para salvar agora. Tente de novo daqui a pouco ou escreva para paulo@geohorus.com.');
      } finally { btn.disabled = false; }
    });
  }

  return { el, linkOk, fora, ler, lerOuNada, semAcento, campo, dias, somaDias, data, periodo, mesLongo, fecha, casa, UFS, concursos, vagas, eventos, editais, email, MES };
})();
