/* Leis ambientais em mapa mental · GEO HORUS
   Lê normas.json (ou window.__NORMAS na prévia), desenha a árvore em SVG,
   filtra por tema/esfera/estado/assunto, busca sem acento e mostra a ficha. */
(function () {
  'use strict';
  const $ = (s) => document.querySelector(s);
  const NS = 'http://www.w3.org/2000/svg';

  // ---------- utilidades ----------
  const semAcento = (s) => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/['\u2018\u2019`\u00b4]/g, '').toLowerCase();
  const soDig = (s) => String(s || '').replace(/[^0-9a-z]/gi, '');
  function el(tag, attrs, ...kids) {
    const e = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs || {})) {
      if (v == null || v === false) continue;
      if (k === 'class') e.className = v; else if (k.startsWith('on')) e.addEventListener(k.slice(2), v); else e.setAttribute(k, v);
    }
    for (const c of kids.flat(Infinity)) if (c != null && c !== false) e.append(c.nodeType ? c : document.createTextNode(String(c)));
    return e;
  }
  function sv(tag, attrs) { const e = document.createElementNS(NS, tag); for (const [k, v] of Object.entries(attrs || {})) e.setAttribute(k, v); return e; }
  const MESES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
  function dataBR(d) { if (!d) return ''; const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(d); return m ? `${m[3]}/${m[2]}/${m[1]}` : d; }
  const ano = (d) => String(d || '').slice(0, 4);
  const ABREV = [[/^Instrução Normativa /, 'IN '], [/^Resolução CONAMA$/, 'Res. CONAMA'], [/^Medida Provisória$/, 'MP'], [/^Decreto estadual \((\w\w)\)$/, 'Decreto $1']];
  const tipoCurto = (t) => ABREV.reduce((s, [a, b]) => s.replace(a, b), String(t || ''));
  const nomeCurto = (n) => `${tipoCurto(n.tipo)} ${n.numero}${/\/\d{4}$/.test(n.numero) ? '' : '/' + ano(n.data)}`;
  const revogada = (n) => n.situacao === 'revogada';
  const UFS = { AL: 'Alagoas', PE: 'Pernambuco', BA: 'Bahia', SE: 'Sergipe', PB: 'Paraíba', RN: 'Rio Grande do Norte' };

  // ---------- estado ----------
  let D, porId = {}, filhos = {}, ASS = {};
  const st = { q: '', tema: '', esfera: '', uf: '', antigas: true, assuntos: new Set(), sel: null, vista: 'mapa', fechados: new Set() };
  const vista = { k: 1, x: 40, y: 0 };
  let layout = [];

  async function iniciar() {
    D = window.__NORMAS || await fetch('normas.json', { cache: 'no-cache' }).then((r) => r.json());
    D.assuntos.forEach((a) => { ASS[a.id] = a; });
    // nós sintéticos: raiz e temas
    porId.raiz = { id: 'raiz', tipoNo: 'raiz', apelido: 'Leis ambientais' };
    D.temas.forEach((t) => { porId['tema:' + t.id] = { id: 'tema:' + t.id, tipoNo: 'tema', apelido: t.nome, tema: t.id }; addFilho('raiz', 'tema:' + t.id); });
    D.normas.forEach((n) => { n.tipoNo = 'norma'; porId[n.id] = n; });
    D.normas.forEach((n) => addFilho(n.pai, n.id));
    // tema de cada norma = tema do ancestral
    D.normas.forEach((n) => { let p = n; while (p && p.tipoNo !== 'tema') p = porId[p.pai]; n.tema = p ? p.tema : ''; });
    D.normas.forEach((n) => { n._txt = textoBusca(n); });
    $('#data').textContent = 'Atualizado em ' + dataBR(D.atualizado);
    montarControles();
    if (window.innerWidth <= 760) D.normas.forEach((n) => { if (filhos[n.id]) st.fechados.add(n.id); });
    lerURL();
    ligarZoom();
    render();
    enquadrar();
    if (st.sel) abrirFicha(st.sel, true);
  }
  function addFilho(p, f) { (filhos[p] = filhos[p] || []).push(f); }

  function textoBusca(n) {
    const partes = [n.apelido, n.tipo, n.numero, soDig(n.numero), ano(n.data), n.ementa, n.orgao, n.rel, (n.uf || []).join(' '), (n.uf || []).map((u) => UFS[u] || '').join(' ')];
    (n.assuntos || []).forEach((a) => { const x = ASS[a]; if (x) partes.push(x.nome, ...(x.sin || [])); });
    (n.alteracoes || []).forEach((a) => partes.push(a.norma, soDig(a.norma), a.o_que));
    (n.versoes || []).forEach((v) => { partes.push(v.dispositivo); v.textos.forEach((t) => partes.push(t.norma, t.texto)); });
    return ' ' + semAcento(partes.join(' ')) + ' ';
  }

  // ---------- filtros ----------
  // "visível": passa pelos filtros que escondem (tema, esfera, estado, versões antigas)
  function visivel(n) {
    if (n.tipoNo === 'raiz') return true;
    if (n.tipoNo === 'tema') return !st.tema || n.tema === st.tema;
    if (!st.antigas && revogada(n)) return false;
    if (st.tema && n.tema !== st.tema) return false;
    if (st.esfera && n.esfera !== st.esfera) return false;
    if (st.uf && !(n.uf || []).some((u) => u === 'BR' || u === st.uf)) return false;
    return true;
  }
  // assuntos que a busca digitada acerta pelo nome ou sinônimo (ex.: "queimada" -> fogo)
  function assuntosDaBusca(q) {
    const r = new Set(); if (!q) return r;
    for (const a of D.assuntos) {
      const nomes = [a.nome, a.id, ...(a.sin || [])].map(semAcento);
      if (nomes.some((s) => s === q || (q.length >= 4 && s.startsWith(q)) || (s.length >= 4 && (' ' + q + ' ').includes(' ' + s + ' ')))) r.add(a.id);
    }
    return r;
  }
  // "achado": passa pela busca e pelos assuntos marcados (destaca; o resto fica apagado)
  function temFiltroDestaque() { return !!st.q || st.assuntos.size > 0; }
  function achado(n) {
    if (n.tipoNo !== 'norma') return false;
    if (st.assuntos.size && ![...st.assuntos].every((a) => (n.assuntos || []).includes(a) || (n.versoes || []).some((v) => (v.assuntos || []).includes(a)))) return false;
    if (!st.q) return true;
    const q = semAcento(st.q).trim();
    const viaAssunto = assuntosDaBusca(q);
    if ([...viaAssunto].some((a) => (n.assuntos || []).includes(a))) return true;
    const toks = q.split(/\s+/).filter(Boolean);
    return toks.every((t) => n._txt.includes(t) || (soDig(t).length >= 3 && /\d/.test(t) && n._txt.includes(soDig(t))));
  }

  // ---------- layout da árvore (horizontal, da esquerda para a direita) ----------
  const LARG = { raiz: 150, tema: 214, norma: 240 };
  const ALT = { raiz: 46, tema: 40, norma: 54 };
  const GAPX = 56, GAPY = 12, GAPTEMA = 22;
  function calcular() {
    layout = [];
    const destaque = temFiltroDestaque();
    const achados = new Set(D.normas.filter((n) => visivel(n) && achado(n)).map((n) => n.id));
    // ancestrais dos achados ficam abertos e acesos
    const caminho = new Set();
    achados.forEach((id) => { let p = porId[id]; while (p) { caminho.add(p.id); p = porId[p.pai] || (p.tipoNo === 'tema' ? porId.raiz : null); } });
    let yCursor = 0;
    const colX = [0];
    function x(depth) { while (colX.length <= depth) { const d = colX.length; colX.push(colX[d - 1] + (d === 1 ? LARG.raiz : d === 2 ? LARG.tema : LARG.norma) + GAPX); } return colX[depth]; }
    function visitar(id, depth, paiNo) {
      const n = porId[id];
      if (!visivel(n)) return null;
      const no = { n, depth, x: x(depth), w: LARG[n.tipoNo], h: ALT[n.tipoNo], pai: paiNo, kids: [] };
      no.achado = destaque && achados.has(id);
      no.apagado = destaque && !achados.has(id) && !caminho.has(id);
      const ks = (filhos[id] || []).filter((k) => visivel(porId[k]));
      no.temFilhos = ks.length > 0;
      const aberto = !st.fechados.has(id) || (destaque && caminho.has(id) && ks.some((k) => caminho.has(k)));
      no.aberto = aberto;
      if (n.tipoNo === 'tema' && yCursor > 0) yCursor += GAPTEMA;
      layout.push(no);
      if (aberto && ks.length) {
        ks.forEach((k) => { const c = visitar(k, depth + 1, no); if (c) no.kids.push(c); });
      }
      if (no.kids.length) {
        no.y = (no.kids[0].y + no.kids[no.kids.length - 1].y) / 2;
      } else { no.y = yCursor + no.h / 2; yCursor += no.h + GAPY; }
      return no;
    }
    visitar('raiz', 0, null);
    // espaço extra entre temas
    return achados;
  }

  // ---------- desenho ----------
  function corNo(n) {
    if (n.tipoNo === 'raiz') return { fill: '#0B3439', stroke: '#0B3439', ink: '#fff' };
    if (n.tipoNo === 'tema') return { fill: '#163F44', stroke: '#163F44', ink: '#fff' };
    if (revogada(n)) return { fill: '#F7E9DF', stroke: '#A4532B', ink: '#5a2f17', dash: '5 4' };
    if (n.situacao === 'vigente-alterada') return { fill: '#FFFFFF', stroke: '#2E8C80', ink: '#0B3439' };
    return { fill: '#E2F1E7', stroke: '#1F7A4D', ink: '#0B3439' };
  }
  function cortar(t, max) { t = String(t || ''); return t.length > max ? t.slice(0, max - 1) + '…' : t; }

  function render() {
    const achados = calcular();
    const cena = $('#cena');
    cena.replaceChildren();
    const gl = sv('g'); const gn = sv('g');
    cena.append(gl, gn);
    for (const no of layout) {
      if (no.pai) {
        const x1 = no.pai.x + no.pai.w, y1 = no.pai.y, x2 = no.x, y2 = no.y, mx = (x1 + x2) / 2;
        const p = sv('path', { d: `M${x1},${y1} C${mx},${y1} ${mx},${y2} ${x2},${y2}`, class: 'lig' + (no.n.tipoNo === 'norma' && revogada(no.n) ? ' rev' : '') + (no.apagado ? ' apagado' : '') });
        gl.append(p);
      }
      gn.append(desenharNo(no));
    }
    $('#vLista').setAttribute('aria-pressed', st.vista === 'lista'); $('#vMapa').setAttribute('aria-pressed', st.vista === 'mapa');
    $('#mapa').hidden = st.vista !== 'mapa'; $('#lista').hidden = st.vista !== 'lista';
    if (st.vista === 'lista') renderLista();
    renderResultado(achados);
    aplicarVista();
    escreverURL();
  }

  function desenharNo(no) {
    const n = no.n, c = corNo(n);
    const g = sv('g', { class: 'no' + (no.apagado ? ' apagado' : '') + (no.achado ? ' achado' : '') + (st.sel === n.id ? ' sel' : ''), transform: `translate(${no.x},${no.y - no.h / 2})`, tabindex: 0, role: 'button' });
    g.setAttribute('aria-label', n.tipoNo === 'norma' ? `${nomeCurto(n)}, ${n.apelido}${revogada(n) ? ', revogada' : ''}` : n.apelido);
    const r = sv('rect', { class: 'caixa', width: no.w, height: no.h, rx: n.tipoNo === 'norma' ? 9 : 20, fill: c.fill, stroke: c.stroke });
    if (c.dash) r.setAttribute('stroke-dasharray', c.dash);
    g.append(r);
    if (n.tipoNo === 'norma') {
      // selo da esfera / estado
      const uf = (n.uf || []).filter((u) => u !== 'BR');
      const selo = n.esfera === 'estadual' ? 'EST' : n.esfera === 'municipal' ? 'MUN' : 'FED';
      const etiqueta = uf.length ? `${selo}·${uf.join(',')}` : selo;
      const wS = 8 + etiqueta.length * 6.4;
      const t1 = sv('text', { x: 12, y: 21, 'font-size': 13, 'font-weight': 700, fill: c.ink }); t1.textContent = cortar(nomeCurto(n), Math.floor((no.w - wS - 26) / 7.4));
      const t2 = sv('text', { x: 12, y: 39, 'font-size': 11.5, fill: c.ink, opacity: .82 }); t2.textContent = cortar(n.apelido, revogada(n) ? 28 : 36);
      g.append(t1, t2);
      const b = sv('rect', { x: no.w - wS - 8, y: 7, width: wS, height: 16, rx: 8, fill: revogada(n) ? '#ECD3C2' : '#E3EEEC' });
      const bt = sv('text', { x: no.w - wS / 2 - 8, y: 19, 'text-anchor': 'middle', 'font-size': 9.5, fill: '#0B3439' }); bt.style.fontFamily = 'var(--f-mono)'; bt.textContent = etiqueta;
      g.append(b, bt);
      if (revogada(n)) { const ra = sv('text', { x: no.w - 10, y: 40, 'text-anchor': 'end', 'font-size': 9.5, fill: '#A4532B', 'font-weight': 600 }); ra.textContent = 'revogada'; g.append(ra); }
    } else {
      const t = sv('text', { x: no.w / 2, y: no.h / 2 + 5, 'text-anchor': 'middle', 'font-size': n.tipoNo === 'raiz' ? 14 : 13.5, 'font-weight': 700, fill: c.ink }); t.textContent = n.apelido;
      g.append(t);
    }
    if (no.temFilhos) {
      const bx = sv('g', { transform: `translate(${no.w},${no.h / 2})`, class: 'abrir' });
      bx.append(sv('circle', { r: 9, fill: '#fff', stroke: c.stroke, 'stroke-width': 1.5 }));
      const s = sv('text', { 'text-anchor': 'middle', y: 4.5, 'font-size': 13, 'font-weight': 700, fill: '#0B3439' }); s.textContent = no.aberto ? '−' : '+';
      bx.append(s);
      bx.addEventListener('click', (e) => { e.stopPropagation(); alternar(n.id, no.aberto); });
      g.append(bx);
    }
    const acao = () => { if (n.tipoNo === 'norma') abrirFicha(n.id); else if (n.tipoNo === 'tema') { st.tema = st.tema === n.tema ? '' : n.tema; $('#tema').value = st.tema; render(); enquadrar(); } };
    g.addEventListener('click', (e) => { if (arrastou) return; acao(); });
    g.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); acao(); } });
    return g;
  }
  function alternar(id, aberto) { if (aberto) st.fechados.add(id); else st.fechados.delete(id); render(); }

  // ---------- lista de achados ----------
  function renderResultado(achados) {
    const box = $('#res');
    if (st.vista === 'mapa' && !temFiltroDestaque() && !D.normas.some(visivel)) {
      box.replaceChildren(el('div', { class: 'vazio' }, st.esfera === 'municipal' ? 'Ainda não há normas municipais no protótipo.' : 'Nenhuma norma com esses filtros no protótipo.'));
      box.hidden = false; return;
    }
    if (!temFiltroDestaque() || st.vista !== 'mapa') { box.hidden = true; return; }
    const ns = D.normas.filter((n) => achados.has(n.id));
    box.replaceChildren(
      el('h3', { onclick: (e) => { if (e.target.tagName !== 'BUTTON') box.classList.toggle('min'); } }, `${ns.length} ${ns.length === 1 ? 'norma encontrada' : 'normas encontradas'}`, el('button', { onclick: limparBusca, 'aria-label': 'Limpar busca' }, 'limpar ✕')),
      ns.length ? el('ul', {}, ns.map((n) => el('li', {}, el('button', { onclick: () => { abrirFicha(n.id); centrar(n.id); } },
        el('div', { class: 'n' }, nomeCurto(n), revogada(n) ? ' · revogada' : ''), el('div', { class: 's' }, n.apelido)))))
        : el('div', { class: 'vazio' }, 'Nada encontrado no protótipo. Tente outra palavra ou tire um filtro.')
    );
    box.hidden = false;
  }
  function limparBusca() { st.q = ''; $('#q').value = ''; st.assuntos.clear(); document.querySelectorAll('#chips .chip').forEach((c) => c.setAttribute('aria-pressed', 'false')); render(); }

  // ---------- vista em lista ----------
  function renderLista() {
    const box = $('#lista'); box.replaceChildren();
    const destaque = temFiltroDestaque();
    let total = 0;
    D.temas.forEach((t) => {
      if (st.tema && st.tema !== t.id) return;
      const itens = [];
      (function desce(id, nivel) {
        (filhos[id] || []).forEach((k) => {
          const n = porId[k]; if (!visivel(n)) return;
          if (!destaque || achado(n)) itens.push([n, nivel]);
          desce(k, nivel + 1);
        });
      })('tema:' + t.id, 0);
      if (!itens.length) return;
      total += itens.length;
      box.append(el('h3', {}, t.nome));
      itens.forEach(([n, nivel]) => box.append(el('div', { class: 'cartao' + (revogada(n) ? ' rev' : '') + (nivel === 1 ? ' sub' : nivel >= 2 ? ' sub2' : ''), tabindex: 0, role: 'button', onclick: () => abrirFicha(n.id), onkeydown: (e) => { if (e.key === 'Enter') abrirFicha(n.id); } },
        el('div', { class: 't' }, nomeCurto(n), ' · ', n.apelido),
        el('div', { class: 'm' }, [rotuloSituacao(n), n.rel && nivel ? n.rel : '', n.esfera === 'estadual' || (n.uf || []).some((u) => u !== 'BR') ? (n.uf || []).join(', ') : 'federal'].filter(Boolean).join(' · ')))));
    });
    if (!total) box.append(el('div', { class: 'vazio' }, 'Nada encontrado no protótipo. Tente outra palavra ou tire um filtro.'));
  }

  // ---------- ficha ----------
  function rotuloSituacao(n) {
    if (revogada(n)) return 'Revogada' + (n.revogada_por ? ' pela ' + n.revogada_por.texto.replace(/,.*$/, '') : '');
    if (n.situacao === 'vigente-alterada') return 'Em vigor, com alterações';
    return 'Em vigor';
  }
  function abrirFicha(id, semRender) {
    const n = porId[id]; if (!n) return;
    st.sel = id;
    const f = $('#ficha');
    const linkNorma = (oid, txt) => el('a', { href: '?norma=' + encodeURIComponent(oid), onclick: (e) => { e.preventDefault(); abrirFicha(oid); centrar(oid); } }, txt);
    const pai = porId[n.pai];
    const kids = (filhos[id] || []).map((k) => porId[k]);
    const rels = [];
    if (n.revogada_por) rels.push(el('p', {}, 'Revogada por: ', porId[n.revogada_por.id] ? linkNorma(n.revogada_por.id, n.revogada_por.texto) : n.revogada_por.texto, ` (${dataBR(n.revogada_por.data)})`));
    if (pai && pai.tipoNo === 'norma') rels.push(el('p', {}, `${cap(n.rel)} de: `, linkNorma(pai.id, `${nomeCurto(pai)} · ${pai.apelido}`)));
    const grupos = {};
    kids.forEach((k) => { (grupos[k.rel] = grupos[k.rel] || []).push(k); });
    Object.entries(grupos).forEach(([rel, ks]) => rels.push(el('p', {}, rotuloGrupo(rel), ': ', ks.flatMap((k, i) => [i ? ', ' : '', linkNorma(k.id, nomeCurto(k))]))));
    f.replaceChildren(...[
      el('button', { class: 'fechar', 'aria-label': 'Fechar ficha', onclick: fecharFicha }, '✕'),
      el('div', { class: 'num' }, `${n.tipo} nº ${n.numero} · ${dataBR(n.data)}`),
      el('h2', {}, n.apelido),
      el('div', {}, el('span', { class: 'selo ' + (revogada(n) ? 'rev' : n.situacao === 'vigente-alterada' ? 'alt' : 'vig') }, rotuloSituacao(n)),
        el('span', { class: 'selo esf' }, cap(n.esfera) + ((n.uf || []).some((u) => u !== 'BR') ? ' · vale para ' + n.uf.map((u) => UFS[u] || u).join(', ') : ' · Brasil todo'))),
      el('p', {}, n.ementa),
      el('a', { class: 'oficial', href: n.link, target: '_blank', rel: 'noopener' }, 'Abrir o texto oficial ↗'),
      el('div', { class: 'conf' }, `Fonte: ${n.conferido ? n.conferido.onde : 'a conferir'}. Conferido em ${n.conferido ? dataBR(n.conferido.quando) : '—'}.`),
      n.pendente ? el('div', { class: 'aviso' }, '⚠️ ', n.pendente) : null,
      (n.assuntos || []).length ? [el('h4', {}, 'Assuntos'), el('div', { class: 'tags' }, n.assuntos.map((a) => el('button', { onclick: () => marcarAssunto(a, true) }, ASS[a] ? ASS[a].nome : a)))] : null,
      (n.versoes || []).length ? [el('h4', {}, 'Como o texto mudou'), n.versoes.map((v) => el('div', { class: 'vers' }, el('b', {}, v.dispositivo),
        v.textos.map((t) => el('div', { class: 'vt' + (t.atual ? ' atual' : '') }, el('div', { class: 'per' }, `${t.de} → ${t.ate}`, t.atual ? ' · em vigor' : ' · não vale mais'),
          el('div', { class: 'tx' }, t.texto), el('div', { class: 'qual' }, t.link ? el('a', { href: t.link, target: '_blank', rel: 'noopener' }, t.norma) : t.norma)))))] : null,
      (n.alteracoes || []).length ? [el('h4', {}, `Alterações (${n.alteracoes.length})`), el('ul', { class: 'alts' }, n.alteracoes.slice().sort((a, b) => String(a.data).localeCompare(String(b.data))).map((a) => el('li', { class: a.status === 'sem-efeito' ? 'sem' : '' },
        el('span', { class: 'd' }, dataBR(a.data)), ' ', a.link ? el('a', { href: a.link, target: '_blank', rel: 'noopener' }, a.norma) : a.norma, ' — ', a.o_que)))] : null,
      rels.length ? [el('h4', {}, 'Ligações'), el('div', { class: 'rels' }, rels)] : null
    ].flat(Infinity).filter(Boolean));
    f.hidden = false; f.scrollTop = 0;
    if (!semRender) render();
  }
  function fecharFicha() { st.sel = null; $('#ficha').hidden = true; render(); }
  const cap = (s) => String(s || '').charAt(0).toUpperCase() + String(s || '').slice(1);
  function rotuloGrupo(rel) {
    return ({ 'regulamenta': 'Regulamentada por', 'versão antiga': 'Versões antigas', 'alterou (revogada)': 'Leis que a alteraram (já revogadas)', 'parâmetros técnicos': 'Parâmetros técnicos', 'aplica em Alagoas': 'Norma de Alagoas', 'aplica em Pernambuco': 'Norma de Pernambuco', 'parâmetros para Alagoas': 'Parâmetros para Alagoas', 'parâmetros para Pernambuco': 'Parâmetros para Pernambuco' })[rel] || cap(rel);
  }

  // ---------- controles ----------
  function montarControles() {
    const selTema = $('#tema'); D.temas.forEach((t) => selTema.append(el('option', { value: t.id }, t.nome)));
    const ufs = [...new Set(D.normas.flatMap((n) => n.uf || []).filter((u) => u !== 'BR'))].sort();
    ufs.forEach((u) => $('#uf').append(el('option', { value: u }, UFS[u] || u)));
    const chips = $('#chips');
    D.assuntos.forEach((a) => chips.append(el('button', { class: 'chip', 'data-a': a.id, 'aria-pressed': 'false', onclick: () => marcarAssunto(a.id) }, a.nome)));
    let t; $('#q').addEventListener('input', (e) => { clearTimeout(t); t = setTimeout(() => { st.q = e.target.value; render(); }, 120); });
    $('#tema').addEventListener('change', (e) => { st.tema = e.target.value; render(); enquadrar(); });
    $('#esfera').addEventListener('change', (e) => { st.esfera = e.target.value; render(); enquadrar(); });
    $('#uf').addEventListener('change', (e) => { st.uf = e.target.value; render(); enquadrar(); });
    $('#antigas').addEventListener('change', (e) => { st.antigas = e.target.checked; render(); enquadrar(); });
    $('#vMapa').addEventListener('click', () => { st.vista = 'mapa'; render(); enquadrar(); });
    $('#vLista').addEventListener('click', () => { st.vista = 'lista'; render(); });
    $('#btnFiltros').addEventListener('click', () => { const f = $('#filtros'); const ab = f.classList.toggle('aberto'); $('#btnFiltros').setAttribute('aria-expanded', ab); });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !$('#ficha').hidden) fecharFicha(); });
  }
  function marcarAssunto(a, so) {
    if (so) { st.assuntos = new Set([a]); } else if (st.assuntos.has(a)) st.assuntos.delete(a); else st.assuntos.add(a);
    document.querySelectorAll('#chips .chip').forEach((c) => c.setAttribute('aria-pressed', st.assuntos.has(c.dataset.a)));
    render(); if (st.vista === 'mapa') enquadrar(true);
  }

  // ---------- URL compartilhável ----------
  function lerURL() {
    const p = new URLSearchParams(location.search);
    st.q = p.get('q') || ''; $('#q').value = st.q;
    st.tema = p.get('tema') || ''; $('#tema').value = st.tema;
    st.esfera = p.get('esfera') || ''; $('#esfera').value = st.esfera;
    st.uf = (p.get('uf') || '').toUpperCase(); $('#uf').value = st.uf;
    st.antigas = p.get('antigas') !== '0'; $('#antigas').checked = st.antigas;
    (p.get('assunto') || '').split(',').filter((a) => ASS[a]).forEach((a) => st.assuntos.add(a));
    document.querySelectorAll('#chips .chip').forEach((c) => c.setAttribute('aria-pressed', st.assuntos.has(c.dataset.a)));
    if (p.get('lista') === '1') st.vista = 'lista';
    const n = p.get('norma'); if (n && porId[n]) st.sel = n;
  }
  function escreverURL() {
    const p = new URLSearchParams();
    if (st.q) p.set('q', st.q); if (st.tema) p.set('tema', st.tema); if (st.esfera) p.set('esfera', st.esfera); if (st.uf) p.set('uf', st.uf);
    if (!st.antigas) p.set('antigas', '0'); if (st.assuntos.size) p.set('assunto', [...st.assuntos].join(',')); if (st.vista === 'lista') p.set('lista', '1'); if (st.sel) p.set('norma', st.sel);
    const s = p.toString();
    try { history.replaceState(null, '', s ? '?' + s : location.pathname); } catch (e) { /* prévia em moldura */ }
  }

  // ---------- zoom e arrasto ----------
  let arrastou = false;
  function aplicarVista() { $('#cena').setAttribute('transform', `translate(${vista.x},${vista.y}) scale(${vista.k})`); }
  function limites(soAchados) {
    const ns = layout.filter((no) => !soAchados || no.achado);
    const lista = ns.length ? ns : layout;
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    lista.forEach((no) => { x0 = Math.min(x0, no.x); x1 = Math.max(x1, no.x + no.w + 12); y0 = Math.min(y0, no.y - no.h / 2); y1 = Math.max(y1, no.y + no.h / 2); });
    return { x0, y0, x1, y1 };
  }
  function enquadrar(soAchados) {
    if (st.vista !== 'mapa') return;
    const box = $('#mapa').getBoundingClientRect(); if (!box.width) return;
    const b = limites(soAchados && temFiltroDestaque());
    const pad = 30, w = b.x1 - b.x0, h = b.y1 - b.y0;
    vista.k = Math.max(window.innerWidth <= 760 ? 0.55 : 0.3, Math.min(1.25, (box.width - 2 * pad) / w, (box.height - 2 * pad) / h));
    vista.x = (box.width - w * vista.k) / 2 - b.x0 * vista.k;
    vista.y = (box.height - h * vista.k) / 2 - b.y0 * vista.k;
    aplicarVista();
  }
  function centrar(id) {
    if (st.vista !== 'mapa') return;
    const no = layout.find((x) => x.n.id === id); if (!no) return;
    const box = $('#mapa').getBoundingClientRect();
    vista.k = Math.max(vista.k, 0.9);
    const larguraUtil = $('#ficha').hidden || window.innerWidth <= 760 ? box.width : box.width;
    vista.x = larguraUtil / 2 - (no.x + no.w / 2) * vista.k;
    vista.y = (window.innerWidth <= 760 ? box.height * 0.28 : box.height / 2) - no.y * vista.k;
    aplicarVista();
  }
  function zoomEm(fator, cx, cy) {
    const k2 = Math.max(0.25, Math.min(2.5, vista.k * fator));
    vista.x = cx - (cx - vista.x) * (k2 / vista.k); vista.y = cy - (cy - vista.y) * (k2 / vista.k); vista.k = k2; aplicarVista();
  }
  function ligarZoom() {
    const m = $('#mapa');
    const ptrs = new Map(); let ini = null, dist0 = 0, k0 = 1;
    m.addEventListener('wheel', (e) => { e.preventDefault(); const r = m.getBoundingClientRect(); zoomEm(Math.exp(-e.deltaY * 0.0015), e.clientX - r.left, e.clientY - r.top); }, { passive: false });
    m.addEventListener('pointerdown', (e) => {
      if (e.target.closest('.zoom,.resultado,.legenda')) return;
      ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
      arrastou = false;
      if (ptrs.size === 1) ini = { x: e.clientX, y: e.clientY, vx: vista.x, vy: vista.y };
      if (ptrs.size === 2) { const [a, b] = [...ptrs.values()]; dist0 = Math.hypot(a.x - b.x, a.y - b.y); k0 = vista.k; }
    });
    m.addEventListener('pointermove', (e) => {
      if (!ptrs.has(e.pointerId)) return;
      ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (ptrs.size === 1 && ini) {
        const dx = e.clientX - ini.x, dy = e.clientY - ini.y;
        if (!arrastou && Math.hypot(dx, dy) > 5) { arrastou = true; m.classList.add('arrastando'); try { m.setPointerCapture(e.pointerId); } catch (_) { } }
        if (arrastou) { vista.x = ini.vx + dx; vista.y = ini.vy + dy; aplicarVista(); }
      } else if (ptrs.size === 2) {
        arrastou = true;
        const [a, b] = [...ptrs.values()]; const d = Math.hypot(a.x - b.x, a.y - b.y); const r = m.getBoundingClientRect();
        zoomEm((k0 * d / dist0) / vista.k, (a.x + b.x) / 2 - r.left, (a.y + b.y) / 2 - r.top);
      }
    });
    const fim = (e) => { ptrs.delete(e.pointerId); if (!ptrs.size) { m.classList.remove('arrastando'); ini = null; setTimeout(() => { arrastou = false; }, 0); } };
    m.addEventListener('pointerup', fim); m.addEventListener('pointercancel', fim);
    const centro = () => { const r = m.getBoundingClientRect(); return [r.width / 2, r.height / 2]; };
    $('#zMais').addEventListener('click', () => zoomEm(1.25, ...centro()));
    $('#zMenos').addEventListener('click', () => zoomEm(0.8, ...centro()));
    $('#zFit').addEventListener('click', () => enquadrar());
    let rt; window.addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(() => enquadrar(), 150); });
  }

  iniciar().catch((e) => { console.error(e); $('#mapa').append(el('div', { class: 'vazio' }, 'Não foi possível carregar as normas. Recarregue a página.')); });
})();
