/* Leis ambientais em mapa mental · GEO HORUS
   Lê normas.json (ou window.__NORMAS na prévia), desenha a árvore em SVG,
   filtra por tema/esfera/estado/assunto, busca sem acento, mostra a ficha
   e as ligações entre as leis (regulamenta, altera, revoga, se sobrepõe...). */
(function () {
  'use strict';
  const $ = (s) => document.querySelector(s);
  const NS = 'http://www.w3.org/2000/svg';
  const CEL = () => window.innerWidth <= 860;

  // ---------- utilidades ----------
  const semAcento = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/['‘’`´]/g, '').toLowerCase();
  const soDig = (s) => String(s || '').replace(/[^0-9a-z]/gi, '');
  function el(tag, attrs, ...kids) {
    const e = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs || {})) {
      if (v == null || v === false) continue;
      if (k === 'class') e.className = v; else if (k === 'style') e.style.cssText = v; else if (k.startsWith('on')) e.addEventListener(k.slice(2), v); else e.setAttribute(k, v);
    }
    for (const c of kids.flat(Infinity)) if (c != null && c !== false) e.append(c.nodeType ? c : document.createTextNode(String(c)));
    return e;
  }
  function sv(tag, attrs, txt) { const e = document.createElementNS(NS, tag); for (const [k, v] of Object.entries(attrs || {})) if (v != null) e.setAttribute(k, v); if (txt != null) e.textContent = txt; return e; }
  function dataBR(d) { if (!d) return ''; const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(d); return m ? `${m[3]}/${m[2]}/${m[1]}` : d; }
  const ano = (d) => String(d || '').slice(0, 4);
  const cap = (s) => String(s || '').charAt(0).toUpperCase() + String(s || '').slice(1);
  const cortar = (t, max) => { t = String(t || ''); return t.length > max ? t.slice(0, Math.max(1, max - 1)) + '…' : t; };
  const ABREV = [[/^Instrução Normativa /, 'IN '], [/^Resolução CONAMA$/, 'Res. CONAMA'], [/^Medida Provisória$/, 'MP'], [/^Decreto estadual \((\w\w)\)$/, 'Decreto $1']];
  const tipoCurto = (t) => ABREV.reduce((s, [a, b]) => s.replace(a, b), String(t || ''));
  const nomeCurto = (n) => `${tipoCurto(n.tipo)} ${n.numero}${/\/\d{4}$/.test(n.numero) ? '' : '/' + ano(n.data)}`;
  const revogada = (n) => n.situacao === 'revogada';
  const UFS = { AL: 'Alagoas', PE: 'Pernambuco', BA: 'Bahia', SE: 'Sergipe', PB: 'Paraíba', RN: 'Rio Grande do Norte' };
  const COR_REV = '#8A6F55';
  const ROT_CURTO = { regulamenta: 'regulamenta', complementa: 'complementa', altera: 'altera', revoga: 'revoga', sobrepoe: 'valem juntas', pune: 'crime', remete: 'cita' };

  // ---------- meus estudos (fica só neste aparelho, no localStorage) ----------
  const CHAVE = 'geohorus-leis-estudo-v1';
  let EST = { lidas: {}, seguindo: {} };
  try { EST = Object.assign(EST, JSON.parse(localStorage.getItem(CHAVE) || '{}')); } catch (e) { /* sem armazenamento */ }
  const salvar = () => { try { localStorage.setItem(CHAVE, JSON.stringify(EST)); } catch (e) { } };
  const hojeISO = () => new Date().toISOString().slice(0, 10);
  // data da última mudança conhecida da norma (alteração mais recente, revogação ou a própria data)
  function ultimaMudanca(n) {
    let d = n.data || '';
    (n.alteracoes || []).forEach((a) => { if (a.data && a.data > d) d = a.data; });
    if (n.revogada_por && n.revogada_por.data > d) d = n.revogada_por.data;
    return d;
  }
  // o que mudou depois de uma data
  const mudancasDesde = (n, data) => (n.alteracoes || []).filter((a) => a.data && a.data > data).concat(n.revogada_por && n.revogada_por.data > data ? [{ data: n.revogada_por.data, norma: n.revogada_por.texto, o_que: 'revogou esta norma' }] : []);
  const lida = (id) => EST.lidas[id];
  const mudouDesdeLeitura = (n) => { const l = lida(n.id); return !!l && ultimaMudanca(n) > l.versao; };
  function marcarLida(id) {
    const n = porId[id];
    if (lida(id) && !mudouDesdeLeitura(n)) delete EST.lidas[id]; else EST.lidas[id] = { em: hojeISO(), versao: ultimaMudanca(n) };
    salvar(); atualizarContador(); abrirFicha(id);
  }
  function seguir(id) {
    if (EST.seguindo[id]) delete EST.seguindo[id]; else EST.seguindo[id] = { desde: hojeISO(), versao: ultimaMudanca(porId[id]) };
    salvar(); atualizarContador(); abrirFicha(id);
  }
  const avisos = () => D.normas.filter((n) => (EST.seguindo[n.id] && ultimaMudanca(n) > EST.seguindo[n.id].versao) || mudouDesdeLeitura(n));
  function atualizarContador() {
    const vig = D.normas.filter((n) => !revogada(n));
    const nl = vig.filter((n) => lida(n.id)).length, av = avisos().length;
    $('#btnEstudo').replaceChildren(...['📚 ', el('span', { class: 'txt-longo' }, 'Meus estudos '), `${nl}/${vig.length}`, av ? el('span', { class: 'bolinha', title: 'Mudou algo' }, av) : null].filter(Boolean));
  }

  // ---------- estado ----------
  let D, porId = {}, filhos = {}, ASS = {}, TEMA = {}, TR = {}, REL = [];
  const st = { q: '', tema: '', esfera: '', uf: '', antigas: true, ligacoes: true, assuntos: new Set(), sel: null, vista: 'mapa', fechados: new Set(), painel: null };
  const vista = { k: 1, x: 40, y: 0 };
  let layout = [], noPor = {};

  async function iniciar() {
    D = window.__NORMAS || await fetch('normas.json', { cache: 'no-cache' }).then((r) => r.json());
    D.assuntos.forEach((a) => { ASS[a.id] = a; });
    D.temas.forEach((t) => { TEMA[t.id] = t; });
    (D.tipos_relacao || []).forEach((t) => { TR[t.id] = t; });
    porId.raiz = { id: 'raiz', tipoNo: 'raiz', apelido: 'Leis ambientais' };
    D.temas.forEach((t) => { porId['tema:' + t.id] = { id: 'tema:' + t.id, tipoNo: 'tema', apelido: t.nome, tema: t.id, pai: 'raiz' }; addFilho('raiz', 'tema:' + t.id); });
    D.normas.forEach((n) => { n.tipoNo = 'norma'; porId[n.id] = n; });
    D.normas.forEach((n) => addFilho(n.pai, n.id));
    D.normas.forEach((n) => { let p = n; while (p && p.tipoNo !== 'tema') p = porId[p.pai]; n.tema = p ? p.tema : ''; });
    montarRelacoes();
    D.normas.forEach((n) => { n._txt = textoBusca(n); });
    montarControles();
    st.vista = CEL() ? 'lista' : 'mapa';
    D.normas.forEach((n) => { if (filhos[n.id] && (CEL() || revogada(n))) st.fechados.add(n.id); });
    lerURL();
    ligarZoom();
    medirBarra();
    render();
    enquadrar();
    if (st.sel) abrirFicha(st.sel, { semRender: true, enquadrar: true });
  }
  function addFilho(p, f) { (filhos[p] = filhos[p] || []).push(f); }
  function medirBarra() { const h = $('.barra').offsetHeight; document.documentElement.style.setProperty('--hb', h + 'px'); }

  // ligações: as escritas no normas.json (conferidas no texto) + as que saem da própria árvore
  function montarRelacoes() {
    REL = (D.relacoes || []).filter((r) => porId[r.de] && porId[r.para]).map((r) => Object.assign({}, r));
    const tem = (de, para, tipo) => REL.some((r) => r.de === de && r.para === para && r.tipo === tipo);
    D.normas.forEach((n) => {
      const pai = porId[n.pai];
      if (pai && pai.tipoNo === 'norma') {
        let tipo = null;
        if (n.rel === 'regulamenta') tipo = 'regulamenta';
        else if (/^aplica|^parâmetros/.test(n.rel || '')) tipo = 'complementa';
        else if (n.rel === 'alterou (revogada)') tipo = 'altera';
        if (tipo && !tem(n.id, pai.id, tipo)) REL.push({ de: n.id, para: pai.id, tipo, texto: n.ementa, derivada: true, conferido: n.conferido, porque: n.porque_ligacao });
      }
      const rp = n.revogada_por;
      if (rp && porId[rp.id] && !tem(rp.id, n.id, 'revoga')) REL.push({ de: rp.id, para: n.id, tipo: 'revoga', onde: rp.texto, texto: `Revogada em ${dataBR(rp.data)}.`, derivada: true });
    });
  }
  const relDe = (id) => REL.filter((r) => r.de === id || r.para === id);
  const outro = (r, id) => (r.de === id ? r.para : r.de);
  const anoRev = (n) => (n.revogada_por && n.revogada_por.data ? ano(n.revogada_por.data) : '');

  function textoBusca(n) {
    const partes = [n.apelido, n.tipo, n.numero, soDig(n.numero), ano(n.data), n.ementa, n.orgao, n.rel, (n.uf || []).join(' '), (n.uf || []).map((u) => UFS[u] || '').join(' ')];
    (n.assuntos || []).forEach((a) => { const x = ASS[a]; if (x) partes.push(x.nome, ...(x.sin || [])); });
    (n.alteracoes || []).forEach((a) => partes.push(a.norma, soDig(a.norma), a.o_que));
    (n.versoes || []).forEach((v) => { partes.push(v.dispositivo); v.textos.forEach((t) => partes.push(t.norma, t.texto)); });
    return ' ' + semAcento(partes.join(' ')) + ' ';
  }

  // ---------- filtros ----------
  function visivel(n) {
    if (n.tipoNo === 'raiz') return true;
    if (n.tipoNo === 'tema') return !st.tema || n.tema === st.tema;
    if (!st.antigas && revogada(n)) return false;
    if (st.tema && n.tema !== st.tema) return false;
    if (st.esfera && n.esfera !== st.esfera) return false;
    if (st.uf && !(n.uf || []).some((u) => u === 'BR' || u === st.uf)) return false;
    return true;
  }
  function assuntosDaBusca(q) {
    const r = new Set(); if (!q) return r;
    for (const a of D.assuntos) {
      const nomes = [a.nome, a.id, ...(a.sin || [])].map(semAcento);
      if (nomes.some((s) => s === q || (q.length >= 4 && s.startsWith(q)) || (s.length >= 4 && (' ' + q + ' ').includes(' ' + s + ' ')))) r.add(a.id);
    }
    return r;
  }
  const temFiltroDestaque = () => !!st.q || st.assuntos.size > 0;
  function achado(n) {
    if (n.tipoNo !== 'norma') return false;
    if (st.assuntos.size && ![...st.assuntos].every((a) => (n.assuntos || []).includes(a) || (n.versoes || []).some((v) => (v.assuntos || []).includes(a)))) return false;
    if (!st.q) return true;
    const q = semAcento(st.q).trim();
    if ([...assuntosDaBusca(q)].some((a) => (n.assuntos || []).includes(a))) return true;
    const toks = q.split(/\s+/).filter(Boolean);
    return toks.every((t) => n._txt.includes(t) || (soDig(t).length >= 3 && /\d/.test(t) && n._txt.includes(soDig(t))));
  }

  // ---------- layout da árvore (horizontal) ----------
  const LARG = { raiz: 168, tema: 224, norma: 268 };
  const ALT = { raiz: 50, tema: 46, norma: 64 };
  const GAPX = 64, GAPY = 14, GAPTEMA = 28;
  function calcular() {
    layout = []; noPor = {};
    const destaque = temFiltroDestaque();
    const achados = new Set(D.normas.filter((n) => visivel(n) && achado(n)).map((n) => n.id));
    const caminho = new Set();
    achados.forEach((id) => { let p = porId[id]; while (p) { caminho.add(p.id); p = porId[p.pai]; } });
    // a norma escolhida e as ligadas a ela ficam com os ramos abertos
    const abrirAte = new Set();
    if (st.sel && st.ligacoes) [st.sel, ...relDe(st.sel).map((r) => outro(r, st.sel))].forEach((id) => { let p = porId[porId[id] ? porId[id].pai : null]; while (p) { abrirAte.add(p.id); p = porId[p.pai]; } });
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
      no.aberto = !st.fechados.has(id) || abrirAte.has(id) || (destaque && caminho.has(id) && ks.some((k) => caminho.has(k)));
      if (n.tipoNo === 'tema' && yCursor > 0) yCursor += GAPTEMA;
      layout.push(no); noPor[id] = no;
      if (no.aberto) ks.forEach((k) => { const c = visitar(k, depth + 1, no); if (c) no.kids.push(c); });
      if (no.kids.length) no.y = (no.kids[0].y + no.kids[no.kids.length - 1].y) / 2;
      else { no.y = yCursor + no.h / 2; yCursor += no.h + GAPY; }
      return no;
    }
    visitar('raiz', 0, null);
    return achados;
  }

  // ---------- desenho ----------
  const corTema = (n) => (TEMA[n.tema] ? TEMA[n.tema].cor : '#0B3439');
  function estilo(n) {
    if (n.tipoNo === 'raiz') return { fill: '#0B3439', stroke: '#0B3439', ink: '#fff' };
    if (n.tipoNo === 'tema') return { fill: corTema(n), stroke: corTema(n), ink: '#fff' };
    if (revogada(n)) return { fill: '#F3ECE1', stroke: COR_REV, ink: '#5B4636', dash: '6 4', faixa: COR_REV };
    if (n.situacao === 'vigente-alterada') return { fill: '#FFFFFF', stroke: '#9FCFC6', ink: '#10292C', faixa: corTema(n) };
    return { fill: '#EAF5EE', stroke: '#A9D3B8', ink: '#10292C', faixa: corTema(n) };
  }

  function render() {
    const achados = calcular();
    const cena = $('#cena');
    cena.replaceChildren();
    const gl = sv('g'), gx = sv('g'), gn = sv('g'), gr = sv('g');
    cena.append(gl, gx, gn, gr);
    // foco nas ligações da norma escolhida
    const ligadas = new Set();
    const relSel = st.sel && st.ligacoes ? relDe(st.sel) : [];
    relSel.forEach((r) => ligadas.add(outro(r, st.sel)));
    const focar = !!st.sel && st.ligacoes && !temFiltroDestaque() && porId[st.sel] && porId[st.sel].tipoNo === 'norma';
    const longe = (no) => focar && no.n.tipoNo === 'norma' && no.n.id !== st.sel && !ligadas.has(no.n.id);
    for (const no of layout) {
      if (no.pai) {
        const x1 = no.pai.x + no.pai.w, y1 = no.pai.y, x2 = no.x, y2 = no.y, mx = (x1 + x2) / 2;
        const rev = no.n.tipoNo === 'norma' && revogada(no.n);
        gl.append(sv('path', { d: `M${x1},${y1} C${mx},${y1} ${mx},${y2} ${x2},${y2}`, stroke: rev ? '#C2AE96' : (no.n.tipoNo === 'tema' ? '#9DB3B0' : corTema(no.n)), 'stroke-opacity': rev ? 1 : .55, class: 'lig' + (rev ? ' rev' : '') + (no.apagado ? ' apagado' : '') + (longe(no) ? ' longe' : '') }));
      }
      gn.append(desenharNo(no, longe(no)));
    }
    if (st.ligacoes) desenharLigacoes(gx, gr, relSel);
    $('#vLista').setAttribute('aria-pressed', st.vista === 'lista'); $('#vMapa').setAttribute('aria-pressed', st.vista === 'mapa');
    $('#mapa').hidden = st.vista !== 'mapa'; $('#lista').hidden = st.vista !== 'lista';
    $('#dica').hidden = !!st.sel || temFiltroDestaque();
    if (st.vista === 'lista') renderLista();
    renderResultado(achados);
    aplicarVista();
    escreverURL();
  }

  function marcador(tipo) {
    const id = 'm-' + tipo;
    if (!document.getElementById(id)) {
      const m = sv('marker', { id, viewBox: '0 0 10 10', refX: 8, refY: 5, markerWidth: 7, markerHeight: 7, orient: 'auto-start-reverse' });
      m.append(sv('path', { d: 'M0,0 L10,5 L0,10 z', fill: (TR[tipo] || {}).cor || '#64748B' }));
      $('#defs').append(m);
    }
    return `url(#${id})`;
  }
  // linhas coloridas entre leis que não estão lado a lado na árvore
  function desenharLigacoes(gx, gr, relSel) {
    const lista = st.sel ? relSel : REL.filter((r) => !r.derivada && !r.base);
    const porPar = {};
    lista.forEach((r) => {
      const a = noPor[r.de], b = noPor[r.para]; if (!a || !b) return;
      const cor = (TR[r.tipo] || {}).cor || '#64748B';
      const forte = !!st.sel;
      const vizinhos = a.pai === b || b.pai === a;
      const chave = [r.de, r.para].sort().join('|'); const i = porPar[chave] = (porPar[chave] || 0) + 1;
      let d, lx, ly;
      if (vizinhos) {
        if (!forte) return;
        const [p, f] = a.pai === b ? [b, a] : [a, b];
        const x1 = p.x + p.w, y1 = p.y, x2 = f.x, y2 = f.y, mx = (x1 + x2) / 2;
        d = `M${x1},${y1} C${mx},${y1} ${mx},${y2} ${x2},${y2}`; lx = mx; ly = (y1 + y2) / 2;
      } else {
        const ax = a.x + a.w, ay = a.y + 16, bx = b.x + b.w, by = b.y + 16;
        const cx = Math.max(ax, bx) + 46 + Math.min(240, Math.abs(ay - by) * 0.22) + (i - 1) * 80;
        d = `M${ax},${ay} C${cx},${ay} ${cx},${by} ${bx},${by}`;
        lx = 0.125 * ax + 0.75 * cx + 0.125 * bx; ly = (ay + by) / 2;
      }
      const p = sv('path', { d, class: 'cruz' + (forte ? '' : ' fraca'), stroke: cor });
      if (forte && !vizinhos) { p.setAttribute('marker-end', marcador(r.tipo)); if (r.tipo === 'sobrepoe') p.setAttribute('marker-start', marcador(r.tipo)); }
      if (forte && vizinhos) p.setAttribute('stroke-width', 4);
      gx.append(p);
      if (forte && !vizinhos) {
        const t = ROT_CURTO[r.tipo] || r.tipo, w = t.length * 7 + 16;
        const g = sv('g', { class: 'rotrel', transform: `translate(${lx - w / 2},${ly - 11 + (vizinhos ? 0 : 0)})` });
        g.append(sv('rect', { width: w, height: 22, rx: 11, fill: '#fff', stroke: cor, 'stroke-width': 1.6 }), sv('text', { x: w / 2, y: 15, 'text-anchor': 'middle', fill: cor }, t));
        gr.append(g);
      }
    });
  }

  function desenharNo(no, longe) {
    const n = no.n, c = estilo(n);
    const g = sv('g', { class: 'no' + (no.apagado ? ' apagado' : '') + (longe ? ' longe' : '') + (no.achado ? ' achado' : '') + (st.sel === n.id ? ' sel' : ''), transform: `translate(${no.x},${no.y - no.h / 2})`, tabindex: 0, role: 'button' });
    g.setAttribute('aria-label', n.tipoNo === 'norma' ? `${nomeCurto(n)}, ${n.apelido}${revogada(n) ? ', revogada' : ''}` : n.apelido);
    if (n.tipoNo === 'norma') {
      g.append(sv('rect', { x: 1, y: 3, width: no.w, height: no.h, rx: 12, fill: 'rgba(16,41,44,.07)' }));
      const r = sv('rect', { class: 'caixa', width: no.w, height: no.h, rx: 12, fill: c.fill, stroke: c.stroke, 'stroke-width': 1.5, 'stroke-dasharray': c.dash });
      g.append(r, sv('rect', { x: 0, y: 0, width: 6, height: no.h, rx: 3, fill: c.faixa }));
      const uf = (n.uf || []).filter((u) => u !== 'BR');
      const selo = n.esfera === 'estadual' ? 'EST' : n.esfera === 'municipal' ? 'MUN' : 'FED';
      const etiqueta = uf.length ? `${selo}·${uf.join(',')}` : selo;
      const wS = 10 + etiqueta.length * 6.6;
      g.append(sv('text', { x: 16, y: 25, 'font-size': 14.5, 'font-weight': 700, fill: c.ink }, cortar(nomeCurto(n), Math.floor((no.w - wS - 34) / 8.1))));
      const ap = revogada(n) ? Math.floor((no.w - 130) / 6.7) : Math.floor((no.w - 30) / 6.7);
      g.append(sv('text', { x: 16, y: 46, 'font-size': 12.5, fill: c.ink, opacity: .8 }, cortar(n.apelido, ap)));
      g.append(sv('rect', { x: no.w - wS - 10, y: 9, width: wS, height: 18, rx: 9, fill: revogada(n) ? '#E6D9C7' : '#E4ECEA' }));
      const bt = sv('text', { x: no.w - wS / 2 - 10, y: 22, 'text-anchor': 'middle', 'font-size': 10.5, 'font-weight': 600, fill: '#10292C' }, etiqueta); bt.style.fontFamily = 'var(--f-mono)';
      g.append(bt);
      if (revogada(n)) g.append(sv('text', { x: no.w - 12, y: 47, 'text-anchor': 'end', 'font-size': 11, fill: COR_REV, 'font-weight': 700 }, 'revogada' + (anoRev(n) ? ' em ' + anoRev(n) : '')));
      if (lida(n.id)) {
        const m = mudouDesdeLeitura(n);
        g.append(sv('circle', { cx: 0, cy: 0, r: 10, fill: m ? '#F0A623' : '#1F7A4D', stroke: '#fff', 'stroke-width': 2 }), sv('text', { x: 0, y: 4.5, 'text-anchor': 'middle', 'font-size': 12, 'font-weight': 700, fill: '#fff' }, m ? '!' : '✓'));
      }
      const nl = relDe(n.id).filter((r) => !r.derivada && !r.base).length;
      if (nl && st.ligacoes && !revogada(n)) {
        const lg = sv('g', { transform: `translate(${no.w - 34},${no.h - 22})` });
        lg.append(sv('rect', { width: 26, height: 16, rx: 8, fill: '#F7EEFA', stroke: '#E7C7F0' }), sv('text', { x: 13, y: 12, 'text-anchor': 'middle', 'font-size': 10.5, 'font-weight': 700, fill: '#86198F' }, '↔' + nl));
        g.append(lg);
      }
    } else {
      g.append(sv('rect', { class: 'caixa', width: no.w, height: no.h, rx: no.h / 2, fill: c.fill, stroke: c.stroke }));
      g.append(sv('text', { x: no.w / 2, y: no.h / 2 + 5.5, 'text-anchor': 'middle', 'font-size': n.tipoNo === 'raiz' ? 15.5 : 14.5, 'font-weight': 700, fill: c.ink }, n.apelido));
    }
    if (no.temFilhos) {
      const bx = sv('g', { transform: `translate(${no.w},${no.h / 2})`, class: 'abrir' });
      bx.append(sv('circle', { r: 11, fill: '#fff', stroke: c.faixa || c.stroke, 'stroke-width': 1.8 }), sv('text', { 'text-anchor': 'middle', y: 5, 'font-size': 15, 'font-weight': 700, fill: '#10292C' }, no.aberto ? '−' : '+'));
      bx.addEventListener('click', (e) => { e.stopPropagation(); if (arrastou) return; alternar(n.id, no.aberto); });
      g.append(bx);
    }
    const acao = () => {
      if (n.tipoNo === 'norma') abrirFicha(n.id, { enquadrar: 'se-precisar' });
      else if (n.tipoNo === 'tema') { st.tema = st.tema === n.tema ? '' : n.tema; $('#tema').value = st.tema; render(); enquadrar(); }
      else if (n.tipoNo === 'raiz') { st.tema = ''; $('#tema').value = ''; fecharFicha(); enquadrar(); }
    };
    g.addEventListener('click', () => { if (arrastou) return; acao(); });
    g.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); acao(); } });
    return g;
  }
  function alternar(id, aberto) { if (aberto) st.fechados.add(id); else st.fechados.delete(id); render(); }

  // ---------- caixa de resultado ----------
  function renderResultado(achados) {
    const box = $('#res');
    if (st.vista === 'mapa' && !D.normas.some(visivel)) {
      box.replaceChildren(el('div', { class: 'vazio' }, st.esfera === 'municipal' ? 'Ainda não há normas municipais no protótipo.' : 'Nenhuma norma com esses filtros no protótipo.'));
      box.hidden = false; return;
    }
    if (!temFiltroDestaque() || st.vista !== 'mapa') { box.hidden = true; return; }
    const ns = D.normas.filter((n) => achados.has(n.id));
    box.replaceChildren(
      el('h3', { onclick: (e) => { if (e.target.tagName !== 'BUTTON') box.classList.toggle('min'); } }, `${ns.length} ${ns.length === 1 ? 'norma encontrada' : 'normas encontradas'}`, el('button', { onclick: limparBusca, 'aria-label': 'Limpar busca' }, 'limpar ✕')),
      ns.length ? el('ul', {}, ns.map((n) => el('li', {}, el('button', { onclick: () => abrirFicha(n.id, { centrar: true }) },
        el('span', { class: 'pt', style: `background:${revogada(n) ? COR_REV : corTema(n)}` }),
        el('span', {}, el('div', { class: 'n' }, nomeCurto(n), revogada(n) ? ` · revogada${anoRev(n) ? ' em ' + anoRev(n) : ''}` : ''), el('div', { class: 's' }, n.apelido))))))
        : el('div', { class: 'vazio' }, 'Nada encontrado no protótipo. Tente outra palavra ou tire um filtro.')
    );
    box.hidden = false;
  }
  function limparBusca() { st.q = ''; $('#q').value = ''; st.assuntos.clear(); marcarChips(); render(); enquadrar(); }

  // ---------- vista em árvore (boa no celular) ----------
  function pills(n) {
    const out = [];
    out.push(el('span', { class: 'pill ' + (revogada(n) ? 'rev' : n.situacao === 'vigente-alterada' ? 'alt' : 'vig') }, revogada(n) ? 'Revogada' + (anoRev(n) ? ' em ' + anoRev(n) : '') : n.situacao === 'vigente-alterada' ? 'Em vigor, alterada' : 'Em vigor'));
    const uf = (n.uf || []).filter((u) => u !== 'BR');
    out.push(el('span', { class: 'pill' }, uf.length ? uf.map((u) => UFS[u] || u).join(', ') : 'Federal'));
    const nl = relDe(n.id).length;
    if (nl) out.push(el('span', { class: 'pill lig' }, `↔ ${nl} ${nl === 1 ? 'ligação' : 'ligações'}`));
    if (mudouDesdeLeitura(n)) out.push(el('span', { class: 'pill mud' }, '🔔 mudou desde a leitura'));
    else if (lida(n.id)) out.push(el('span', { class: 'pill vig' }, '✓ lida'));
    if (EST.seguindo[n.id]) out.push(el('span', { class: 'pill' }, '🔔 acompanhando'));
    return out;
  }
  function renderLista() {
    const box = $('#lista'); box.replaceChildren();
    const destaque = temFiltroDestaque();
    const conta = (id) => (filhos[id] || []).reduce((s, k) => s + (visivel(porId[k]) && (!destaque || mostraNaArvore(k)) ? 1 + conta(k) : 0), 0);
    function mostraNaArvore(id) { const n = porId[id]; if (!visivel(n)) return false; if (!destaque || achado(n)) return true; return (filhos[id] || []).some(mostraNaArvore); }
    function ramo(id, nivel) {
      const ks = (filhos[id] || []).filter(mostraNaArvore);
      if (!ks.length) return null;
      return el('ul', { class: nivel === 0 ? 'arvore' : '' }, ks.map((k) => {
        const n = porId[k];
        const fraco = destaque && !achado(n);
        return el('li', { class: revogada(n) ? 'rev' : '' },
          el('button', { class: 'item' + (revogada(n) ? ' rev' : '') + (st.sel === k ? ' sel' : ''), style: `--cor:${corTema(n)}${fraco ? ';opacity:.55' : ''}`, onclick: () => abrirFicha(k) },
            nivel > 0 && n.rel ? el('span', { class: 'rel' }, n.rel) : null,
            el('span', { class: 't' }, nomeCurto(n)), el('span', { class: 'a' }, n.apelido), el('span', { class: 'p' }, pills(n))),
          ramo(k, nivel + 1));
      }));
    }
    let total = 0;
    D.temas.forEach((t) => {
      if (st.tema && st.tema !== t.id) return;
      const corpo = ramo('tema:' + t.id, 0); if (!corpo) return;
      const qt = conta('tema:' + t.id); total += qt;
      box.append(el('details', { class: 'galho', open: '', style: `--cor:${t.cor}` },
        el('summary', {}, el('svg', { class: 'seta', width: 18, height: 18, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', 'stroke-width': 3 }), t.nome, el('span', { class: 'qt' }, `${qt} ${qt === 1 ? 'norma' : 'normas'}`)), corpo));
    });
    box.querySelectorAll('svg.seta').forEach((s) => { s.innerHTML = '<path d="m9 6 6 6-6 6"/>'; });
    if (!total) box.append(el('div', { class: 'vazio' }, st.esfera === 'municipal' ? 'Ainda não há normas municipais no protótipo.' : 'Nada encontrado no protótipo. Tente outra palavra ou tire um filtro.'));
  }

  // ---------- ficha ----------
  function rotuloSituacao(n) {
    if (revogada(n)) return 'Revogada' + (anoRev(n) ? ' em ' + anoRev(n) : '');
    if (n.situacao === 'vigente-alterada') return 'Em vigor, com alterações';
    return 'Em vigor';
  }
  const linkNorma = (oid, txt) => el('a', { href: '?norma=' + encodeURIComponent(oid), onclick: (e) => { e.preventDefault(); abrirFicha(oid, { centrar: true }); } }, txt);
  const anoNum = (s) => { const m = /(\d{4})/.exec(String(s)); return m ? +m[1] : (s === 'hoje' ? new Date().getFullYear() : null); };
  function regua(v) {
    const ts = v.textos.map((t) => ({ a: anoNum(t.de), b: anoNum(t.ate) || new Date().getFullYear(), atual: !!t.atual }));
    if (ts.some((t) => t.a == null)) return null;
    const ini = ts[0].a, fim = new Date().getFullYear(), tot = Math.max(1, fim - ini);
    return [el('div', { class: 'regua', 'aria-hidden': 'true' }, ts.map((t) => el('i', { class: t.atual ? 'atual' : '', style: `flex:${Math.max(0.6, (t.b - t.a) / tot * 10)}` }))),
      el('div', { class: 'regua-anos' }, el('span', {}, ini), el('span', {}, 'hoje'))];
  }
  function teia(n) {
    const rs = relDe(n.id); if (!rs.length) return null;
    // uma caixa por norma ligada; à esquerda as que agem sobre esta, à direita as que esta afeta
    const grupos = new Map();
    rs.forEach((r) => { const o = outro(r, n.id); if (!grupos.has(o)) grupos.set(o, { o: porId[o], rs: [], daqui: r.de === n.id }); grupos.get(o).rs.push(r); });
    const esq = [], dir = [];
    grupos.forEach((g) => (g.daqui ? dir : esq).push(g));
    if (!esq.length && dir.length > 3) esq.push(...dir.splice(0, Math.floor(dir.length / 2)));
    if (!dir.length && esq.length > 3) dir.push(...esq.splice(0, Math.floor(esq.length / 2)));
    const BW = 136, BH = 54, GAP = 10, W = 440;
    const linhas = Math.max(esq.length, dir.length, 1), H = linhas * (BH + GAP) + 16;
    const s = sv('svg', { class: 'teia', viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': 'Desenho das ligações desta norma' });
    const defs = sv('defs'); s.append(defs);
    const gl = sv('g'), gn = sv('g'); s.append(gl, gn);
    const cw = 128, chh = 56, cx = W / 2, cy = H / 2;
    const seta = (tipo) => { const id = 'tm-' + tipo; if (!defs.querySelector('#' + id)) { const m = sv('marker', { id, viewBox: '0 0 10 10', refX: 9, refY: 5, markerWidth: 6, markerHeight: 6, orient: 'auto-start-reverse' }); m.append(sv('path', { d: 'M0,0 L10,5 L0,10 z', fill: (TR[tipo] || {}).cor || '#64748B' })); defs.append(m); } return `url(#${id})`; };
    [[esq, 4], [dir, W - BW - 4]].forEach(([lista, x]) => {
      const y0 = (H - (lista.length * (BH + GAP) - GAP)) / 2;
      lista.forEach((g, i) => {
        const y = y0 + i * (BH + GAP), o = g.o, r0 = g.rs[0], cor = (TR[r0.tipo] || {}).cor || '#64748B';
        const ladoEsq = x < cx, bx = ladoEsq ? x + BW : x, by = y + BH / 2, ex = ladoEsq ? cx - cw / 2 : cx + cw / 2, ey = cy + Math.max(-chh / 2 + 8, Math.min(chh / 2 - 8, (by - cy) * 0.25));
        const mx = (bx + ex) / 2;
        const p = sv('path', { d: `M${bx},${by} C${mx},${by} ${mx},${ey} ${ex},${ey}`, fill: 'none', stroke: cor, 'stroke-width': 2.4 });
        const vaiParaCentro = r0.de !== n.id;
        p.setAttribute(vaiParaCentro ? 'marker-end' : 'marker-start', seta(r0.tipo));
        if (r0.tipo === 'sobrepoe') { p.setAttribute('marker-end', seta(r0.tipo)); p.setAttribute('marker-start', seta(r0.tipo)); }
        gl.append(p);
        const gg = sv('g', { class: 'tn', transform: `translate(${x},${y})`, tabindex: 0, role: 'button', 'aria-label': nomeCurto(o) });
        gg.append(sv('rect', { width: BW, height: BH, rx: 10, fill: revogada(o) ? '#F3ECE1' : '#fff', stroke: cor, 'stroke-width': 1.8, 'stroke-dasharray': revogada(o) ? '5 3' : null }));
        const verbos = [...new Set(g.rs.map((r) => ROT_CURTO[r.tipo] || r.tipo))].join(' · ');
        gg.append(sv('text', { x: 9, y: 15, 'font-size': 10.5, 'font-weight': 700, fill: cor }, cortar(verbos.toUpperCase(), 22)),
          sv('text', { x: 9, y: 31, 'font-size': 12.5, 'font-weight': 700, fill: '#10292C' }, cortar(nomeCurto(o), 18)),
          sv('text', { x: 9, y: 46, 'font-size': 11, fill: '#566563' }, cortar(o.apelido, 21)));
        gg.addEventListener('click', () => abrirFicha(o.id, { centrar: true }));
        gg.addEventListener('keydown', (e) => { if (e.key === 'Enter') abrirFicha(o.id, { centrar: true }); });
        gn.append(gg);
      });
    });
    const c = sv('g', { transform: `translate(${cx - cw / 2},${cy - chh / 2})` });
    c.append(sv('rect', { width: cw, height: chh, rx: 12, fill: revogada(n) ? '#7A624B' : corTema(n) }),
      sv('text', { x: cw / 2, y: 23, 'text-anchor': 'middle', 'font-size': 12.5, 'font-weight': 700, fill: '#fff' }, cortar(nomeCurto(n), 18)),
      sv('text', { x: cw / 2, y: 40, 'text-anchor': 'middle', 'font-size': 11, fill: '#fff', opacity: .9 }, cortar(n.apelido, 20)));
    gn.append(c);
    if (esq.length && dir.length) gn.append(sv('text', { x: 4, y: 10, 'font-size': 0 }, ''));
    return s;
  }
  function cartaoRel(r, n) {
    const t = TR[r.tipo] || { nome: r.tipo, cor: '#64748B', ida: r.tipo, volta: r.tipo };
    const o = porId[outro(r, n.id)];
    const verbo = r.de === n.id ? t.ida : t.volta;
    return el('div', { class: 'relc', style: `--rc:${t.cor}` },
      el('div', { class: 'v' }, cap(verbo)),
      el('span', { class: 'alvo' }, linkNorma(o.id, `${nomeCurto(o)} · ${o.apelido}`)),
      r.onde ? el('div', { class: 'onde' }, r.onde, ' ', botaoArtigo(r)) : null,
      r.texto && !(r.derivada && r.texto === n.ementa) ? el('div', { class: 'tx' }, r.texto) : null,
      r.aviso ? el('div', { class: 'aviso' }, r.aviso) : null,
      el('details', { class: 'pq' }, el('summary', {}, 'Por que elas se ligam?'),
        el('p', {}, r.porque || t.porque || ''), r.porque && t.porque ? el('p', { class: 'regra' }, el('b', {}, 'Regra geral: '), t.porque) : null,
        t.porque_fonte ? el('div', { class: 'conf' }, 'Base: ', el('a', { href: t.porque_fonte.link, target: '_blank', rel: 'noopener' }, t.porque_fonte.onde + ' ↗')) : null),
      r.link ? el('div', { class: 'conf' }, el('a', { href: r.link, target: '_blank', rel: 'noopener' }, 'Ver no texto oficial ↗')) : null);
  }
  // "Lei 11.428, art. 35" -> abre o leitor no artigo, se o texto estiver na base
  function botaoArtigo(r) {
    const m = /art(?:s)?\.\s*(\d+)(?:º|o)?(-[A-Z])?/i.exec(r.onde || ''); if (!m || !D.textos) return null;
    const alvo = [r.de, r.para].find((id) => D.textos[id] && porId[id] && (r.onde || '').includes(porId[id].numero.split('/')[0]));
    if (!alvo) return null;
    return el('button', { class: 'verart', onclick: () => abrirLeitor(alvo, m[1] + (m[2] || '')) }, `ler o art. ${m[1]}${m[2] || ''} →`);
  }
  function mesmoAssunto(n) {
    const ja = new Set([n.id, ...relDe(n.id).map((r) => outro(r, n.id))]);
    const linhas = [];
    (n.assuntos || []).forEach((a) => {
      const outras = D.normas.filter((m) => !ja.has(m.id) && !revogada(m) && (m.assuntos || []).includes(a));
      if (outras.length) linhas.push(el('p', {}, el('b', {}, (ASS[a] ? ASS[a].nome : a) + ': '), outras.flatMap((m, i) => [i ? ', ' : '', linkNorma(m.id, nomeCurto(m))])));
    });
    return linhas;
  }
  function abrirFicha(id, op) {
    op = op || {};
    const n = porId[id]; if (!n || n.tipoNo !== 'norma') return;
    st.sel = id; st.painel = null;
    if (st.vista === 'mapa' && CEL()) { /* no celular a ficha cobre o mapa: mantém */ }
    const f = $('#ficha');
    const rs = relDe(id);
    const ordem = ['sobrepoe', 'altera', 'regulamenta', 'complementa', 'pune', 'revoga', 'remete'];
    rs.sort((a, b) => ordem.indexOf(a.tipo) - ordem.indexOf(b.tipo) || (a.derivada ? 1 : 0) - (b.derivada ? 1 : 0));
    const kidsAntigas = (filhos[id] || []).map((k) => porId[k]).filter((k) => k.rel === 'versão antiga');
    const pai = porId[n.pai];
    const uf = (n.uf || []).filter((u) => u !== 'BR');
    f.replaceChildren(...[
      el('div', { class: 'cab' + (revogada(n) ? ' rev' : ''), style: `--cor:${corTema(n)}` },
        el('button', { class: 'fechar', 'aria-label': 'Fechar ficha', onclick: fecharFicha }, '✕'),
        el('div', { class: 'num' }, `${n.tipo} nº ${n.numero} · ${dataBR(n.data)}`),
        el('h2', {}, n.apelido),
        el('div', {}, el('span', { class: 'pill' }, rotuloSituacao(n)), el('span', { class: 'pill' }, uf.length ? 'Vale em ' + uf.map((u) => UFS[u] || u).join(', ') : 'Federal · Brasil todo'), TEMA[n.tema] ? el('span', { class: 'pill' }, TEMA[n.tema].nome) : null)),
      el('div', { class: 'corpo' },
        el('p', {}, n.ementa),
        el('a', { class: 'oficial', href: n.link, target: '_blank', rel: 'noopener' }, 'Abrir o texto oficial ↗'),
        D.textos && D.textos[n.id] ? el('button', { class: 'lertudo', onclick: () => abrirLeitor(n.id) }, '📖 Ler a lei inteira aqui') : null,
        el('div', { class: 'conf' }, `Fonte: ${n.conferido ? n.conferido.onde : 'a conferir'} · conferido em ${n.conferido ? dataBR(n.conferido.quando) : '—'}`),
        n.pendente ? el('div', { class: 'aviso' }, '⚠️ ', n.pendente) : null,
        blocoEstudo(n),
        rs.length ? [el('h4', {}, `Leis relacionadas (${rs.length})`), teia(n), rs.map((r) => cartaoRel(r, n))] : null,
        pai && pai.tipoNo === 'norma' && n.rel === 'versão antiga' ? el('p', { class: 'conf' }, 'Versão antiga de: ', linkNorma(pai.id, `${nomeCurto(pai)} · ${pai.apelido}`)) : null,
        kidsAntigas.length ? [el('h4', {}, 'Versões antigas desta lei'), el('p', {}, kidsAntigas.flatMap((k, i) => [i ? ', ' : '', linkNorma(k.id, `${nomeCurto(k)} (${k.apelido})`)]))] : null,
        (n.versoes || []).length ? [el('h4', {}, 'Como o texto mudou'), n.versoes.map((v) => el('div', { class: 'disp' }, el('b', {}, v.dispositivo), regua(v),
          v.textos.map((t) => el('div', { class: 'vt' + (t.atual ? ' atual' : '') }, el('div', { class: 'per' }, `${t.de} → ${t.ate}`, t.atual ? ' · em vigor' : ' · não vale mais'),
            el('div', { class: 'tx' }, t.texto), el('div', { class: 'qual' }, t.link ? el('a', { href: t.link, target: '_blank', rel: 'noopener' }, t.norma) : t.norma)))))] : null,
        (n.alteracoes || []).length ? [el('h4', {}, `Alterações (${n.alteracoes.length})`), el('ul', { class: 'alts' }, n.alteracoes.slice().sort((a, b) => String(a.data).localeCompare(String(b.data))).map((a) => el('li', { class: a.status === 'sem-efeito' ? 'sem' : '' },
          el('span', { class: 'd' }, dataBR(a.data)), a.link ? el('a', { href: a.link, target: '_blank', rel: 'noopener' }, a.norma) : a.norma, ' — ', a.o_que)))] : null,
        mesmoAssunto(n).length ? [el('h4', {}, 'Também tratam do mesmo assunto'), el('div', { class: 'mesmo' }, mesmoAssunto(n))] : null,
        (n.assuntos || []).length ? [el('h4', {}, 'Ver tudo sobre'), el('div', { class: 'tags' }, n.assuntos.map((a) => el('button', { onclick: () => { marcarAssunto(a, true); if (CEL()) fecharFicha(); } }, ASS[a] ? ASS[a].nome : a)))] : null)
    ].flat(Infinity).filter(Boolean));
    mostrarFicha();
    if (!op.semRender) render();
    if (st.vista === 'mapa') requestAnimationFrame(() => { if (op.centrar || op.enquadrar === true) enquadrarIds([id, ...rs.map((r) => outro(r, id))]); else if (op.enquadrar === 'se-precisar') enquadrarIds([id, ...rs.map((r) => outro(r, id))], true); });
  }
  function blocoEstudo(n) {
    const l = lida(n.id), sg = EST.seguindo[n.id], mudou = mudouDesdeLeitura(n);
    const mud = mudou ? mudancasDesde(n, l.versao) : sg && ultimaMudanca(n) > sg.versao ? mudancasDesde(n, sg.versao) : [];
    return el('div', { class: 'estudo' },
      mud.length ? el('div', { class: 'mudou' }, el('b', {}, '🔔 Mudou desde que você ' + (mudou ? 'leu' : 'começou a acompanhar') + ':'),
        el('ul', {}, mud.map((a) => el('li', {}, `${dataBR(a.data)} · ${a.norma}: ${a.o_que}`)))) : null,
      el('div', { class: 'acoes' },
        el('button', { class: 'bt-est' + (l && !mudou ? ' on' : ''), 'aria-pressed': !!(l && !mudou), onclick: () => marcarLida(n.id) }, l && !mudou ? `✓ Lida em ${dataBR(l.em)}` : mudou ? '✓ Li de novo' : '○ Marcar como lida'),
        el('button', { class: 'bt-est' + (sg ? ' on' : ''), 'aria-pressed': !!sg, onclick: () => seguir(n.id) }, sg ? '🔔 Acompanhando' : '🔕 Avisar se mudar')),
      sg ? el('div', { class: 'conf' }, 'O aviso aparece aqui no site, neste aparelho, quando a base for atualizada. Aviso por e-mail ou WhatsApp ainda não está disponível.') : null);
  }
  function abrirEstudos() {
    st.painel = 'estudo';
    const vig = D.normas.filter((n) => !revogada(n));
    const av = avisos();
    const linha = (n) => el('li', {}, linkNorma(n.id, `${nomeCurto(n)} · ${n.apelido}`), lida(n.id) ? el('span', { class: 'conf' }, ` · lida em ${dataBR(lida(n.id).em)}`) : null);
    $('#ficha').replaceChildren(
      el('div', { class: 'cab', style: '--cor:#0B3439' }, el('button', { class: 'fechar', 'aria-label': 'Fechar', onclick: fecharFicha }, '✕'),
        el('div', { class: 'num' }, 'Plano de estudo'), el('h2', {}, 'Meus estudos')),
      el('div', { class: 'corpo' },
        el('p', {}, 'Marque cada lei como lida e acompanhe as que importam. Se a lei mudar depois da sua leitura, ela aparece aqui em “Mudou”.'),
        av.length ? [el('h4', {}, `🔔 Mudou (${av.length})`), el('ul', { class: 'lst' }, av.map(linha))] : null,
        el('h4', {}, 'Progresso por tema'),
        D.temas.map((t) => { const ns = vig.filter((n) => n.tema === t.id); if (!ns.length) return null; const k = ns.filter((n) => lida(n.id)).length;
          return el('div', { class: 'prog' }, el('div', { class: 'pl' }, el('span', {}, t.nome), el('b', {}, `${k}/${ns.length}`)), el('div', { class: 'pb' }, el('i', { style: `width:${(100 * k) / ns.length}%;background:${t.cor}` }))); }),
        el('h4', {}, 'Acompanhando'),
        Object.keys(EST.seguindo).filter((i) => porId[i]).length ? el('ul', { class: 'lst' }, Object.keys(EST.seguindo).filter((i) => porId[i]).map((i) => linha(porId[i]))) : el('p', { class: 'conf' }, 'Nenhuma ainda. Abra uma lei e toque em “Avisar se mudar”.'),
        el('h4', {}, 'Falta ler'),
        el('ul', { class: 'lst' }, vig.filter((n) => !lida(n.id)).map(linha)),
        el('div', { class: 'aviso' }, 'Fica salvo só neste navegador. Aviso por e-mail ou WhatsApp ainda não está disponível.')));
    mostrarFicha();
  }
  function mostrarFicha() { const f = $('#ficha'); f.hidden = false; f.scrollTop = 0; $('#veu').hidden = !CEL(); }
  function fecharFicha() { st.sel = null; st.painel = null; $('#ficha').hidden = true; $('#veu').hidden = true; render(); }

  // ---------- leitor: a lei inteira, com explicações para leigo ----------
  const TEXTOS = {};
  async function carregarTexto(id) {
    if (TEXTOS[id]) return TEXTOS[id];
    TEXTOS[id] = (window.__TEXTOS && window.__TEXTOS[id]) || await fetch('textos/' + id + '.json', { cache: 'no-cache' }).then((r) => r.json());
    return TEXTOS[id];
  }
  const EXPL = {};
  const nomeTipo = { art: 'Artigo', par: 'Parágrafo', inc: 'Inciso', ali: 'Alínea', ite: 'Item', pena: 'Pena', tit: 'Agrupamento', sec: 'Agrupamento' };
  const chaveExpl = { art: 'art', par: 'par', inc: 'inc', ali: 'ali', ite: 'ite', pena: 'pena', tit: 'tit', sec: 'tit' };
  let leigo = true; try { leigo = localStorage.getItem('geohorus-leis-leigo') !== '0'; } catch (e) { }
  function mostrarPop(alvo, titulo, texto, fonte) {
    const p = $('#pop');
    p.replaceChildren(...[el('b', {}, titulo), texto, fonte ? el('span', { class: 'src' }, fonte) : null].filter(Boolean));
    p.hidden = false;
    const r = alvo.getBoundingClientRect(), w = p.offsetWidth, h = p.offsetHeight;
    let x = Math.min(window.innerWidth - w - 12, Math.max(12, r.left)), y = r.bottom + 8;
    if (y + h > window.innerHeight - 8) y = Math.max(8, r.top - h - 8);
    p.style.left = x + 'px'; p.style.top = y + 'px';
  }
  const esconderPop = () => { $('#pop').hidden = true; };
  function explicar(alvo, k) {
    const e = EXPL[chaveExpl[k] || k]; if (!e) return;
    const f = D.estrutura && D.estrutura.fonte ? 'Base: ' + D.estrutura.fonte.onde : '';
    mostrarPop(alvo, `${e.nome}: ${e.curto.toLowerCase()}`, e.expl, f);
  }
  function ligarDica(no, fn) {
    no.addEventListener('click', (ev) => { ev.stopPropagation(); fn(no); });
    no.addEventListener('mouseenter', () => { if (matchMedia('(hover:hover)').matches) fn(no); });
    no.addEventListener('mouseleave', () => { if (matchMedia('(hover:hover)').matches) esconderPop(); });
  }
  const escRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  // escreve o texto marcando termos definidos pela própria lei e o que foi buscado
  function textoRico(txt, defs, busca) {
    const partes = [];
    const pats = [];
    defs.forEach((d, i) => d.t.forEach((t) => { if (t.length >= 3) pats.push({ s: t, i }); }));
    pats.sort((a, b) => b.s.length - a.s.length);
    const marcas = [];
    const usado = new Set();
    pats.forEach((p) => {
      if (usado.has(p.i)) return;
      const m = new RegExp('(^|[^\\wÀ-ú])(' + escRe(p.s) + ')(?=$|[^\\wÀ-ú])', p.s === p.s.toUpperCase() ? '' : 'i').exec(txt);
      if (m) { const ini = m.index + m[1].length, fim = ini + m[2].length; if (!marcas.some((x) => ini < x.fim && fim > x.ini)) { marcas.push({ ini, fim, i: p.i }); usado.add(p.i); } }
    });
    marcas.sort((a, b) => a.ini - b.ini);
    let pos = 0;
    const comBusca = (s) => {
      if (!busca) return [s];
      const out = []; const rx = new RegExp(escRe(busca), 'gi'); let m, last = 0;
      const base = semAcento(s);
      const q = semAcento(busca); let k = base.indexOf(q);
      while (k >= 0) { out.push(s.slice(last, k), el('mark', {}, s.slice(k, k + q.length))); last = k + q.length; k = base.indexOf(q, last); }
      out.push(s.slice(last)); return out;
    };
    marcas.forEach((mk) => {
      partes.push(...comBusca(txt.slice(pos, mk.ini)));
      const d = defs[mk.i];
      const a = el('abbr', { class: 'def', tabindex: 0 }, ...comBusca(txt.slice(mk.ini, mk.fim)));
      ligarDica(a, (no) => mostrarPop(no, d.t.join(' · '), d.d, `Definição da própria lei: ${d.onde}`));
      partes.push(a); pos = mk.fim;
    });
    partes.push(...comBusca(txt.slice(pos)));
    return partes;
  }
  const idArt = (r) => 'art-' + String(r).replace(/^Art\.\s?/i, '').replace(/[º°o\.]/g, '').replace(/\s/g, '').toUpperCase();
  async function abrirLeitor(id, artigo) {
    const n = porId[id]; if (!n) return;
    const L = $('#leitor');
    L.hidden = false; document.body.style.overflow = 'hidden';
    L.replaceChildren(el('div', { class: 'lt' }, el('div', { class: 'lt-corpo' }, 'Carregando o texto…')));
    let T;
    try { T = await carregarTexto(id); } catch (e) { L.replaceChildren(el('div', { class: 'lt' }, el('div', { class: 'lt-corpo' }, 'Não foi possível carregar o texto. ', el('a', { href: n.link, target: '_blank', rel: 'noopener' }, 'Abrir no site oficial ↗')))); return; }
    (D.estrutura ? D.estrutura.itens : []).forEach((x) => { EXPL[x.id] = x; });
    let busca = '';
    const corpo = el('div', { class: 'lt-corpo' + (leigo ? ' leigo' : '') });
    const sumario = el('select', { 'aria-label': 'Ir para' }, el('option', { value: '' }, 'Ir para…'));
    T.blocos.forEach((b, i) => { if (b.k === 'tit' || b.k === 'sec') sumario.append(el('option', { value: 'b' + i }, `${b.r}${b.x ? ' · ' + cortar(b.x, 60) : ''}`)); });
    sumario.addEventListener('change', () => { const a = corpo.querySelector('#' + sumario.value); if (a) a.scrollIntoView({ block: 'start' }); });
    const cont = el('span', { class: 'cont' });
    const caixa = el('input', { type: 'search', placeholder: 'Buscar neste texto (ex.: nascente, 30 metros)', 'aria-label': 'Buscar no texto' });
    let tb; caixa.addEventListener('input', () => { clearTimeout(tb); tb = setTimeout(() => { busca = caixa.value.trim(); desenhar(); const m = corpo.querySelector('mark'); if (m) { m.classList.add('atual'); m.scrollIntoView({ block: 'center' }); } }, 220); });
    const prox = el('button', { class: 'nx', onclick: () => { const ms = [...corpo.querySelectorAll('mark')]; if (!ms.length) return; const k = ms.findIndex((m) => m.classList.contains('atual')); ms.forEach((m) => m.classList.remove('atual')); const nx = ms[(k + 1) % ms.length]; nx.classList.add('atual'); nx.scrollIntoView({ block: 'center' }); } }, 'Próximo ↓');
    const chk = el('input', { type: 'checkbox' }); chk.checked = leigo;
    chk.addEventListener('change', () => { leigo = chk.checked; try { localStorage.setItem('geohorus-leis-leigo', leigo ? '1' : '0'); } catch (e) { } corpo.classList.toggle('leigo', leigo); desenhar(); });
    const topo = el('div', { class: 'lt-top', style: `--cor:${revogada(n) ? '#7A624B' : corTema(n)}` },
      el('div', { class: 'l1' }, el('h3', {}, `${nomeCurto(n)} · ${n.apelido}`), el('button', { class: 'x', 'aria-label': 'Fechar texto', onclick: fecharLeitor }, '✕')),
      el('div', { class: 'sub' }, T.cabecalho || ''),
      el('div', { class: 'lt-ctl' }, caixa, prox, cont, sumario, el('label', { class: 'tog' }, chk, ' Explicar para leigo')));
    function desenhar() {
      const defs = T.definicoes || [];
      const frag = [];
      if (leigo) {
        const ch = ['art', 'par', 'inc', 'ali', 'ite', 'tit', 'nota'].filter((k) => EXPL[k]).map((k) => { const b = el('button', {}, EXPL[k].nome); ligarDica(b, (no) => explicar(no, k)); return b; });
        frag.push(el('div', { class: 'guia' }, el('b', {}, 'Como ler esta lei. '), 'A regra está no ', el('b', {}, 'artigo'), '; os ', el('b', {}, 'parágrafos'), ' completam ou abrem exceção; ', el('b', {}, 'incisos'), ', ', el('b', {}, 'alíneas'), ' e ', el('b', {}, 'itens'), ' são listas dentro dele. Passe o mouse ou toque nas etiquetas coloridas e nas palavras sublinhadas.',
          revogada(n) ? el('p', { class: 'aviso' }, 'Esta norma foi revogada. O Planalto mostra o texto histórico, às vezes com a redação antiga e a nova em sequência.') : null,
          el('div', { class: 'ch' }, ch)));
      }
      if (T.ementa) frag.push(el('p', { class: 'b' }, el('i', {}, T.ementa)));
      let nivel = 0, nInc = 1, total = 0;
      T.blocos.forEach((b, i) => {
        if (b.k === 'art') { nivel = 0; nInc = 1; } else if (b.k === 'par') { nivel = 1; nInc = 2; } else if (b.k === 'inc') nivel = nInc; else if (b.k === 'ali') nivel = nInc + 1; else if (b.k === 'ite') nivel = nInc + 2; else if (b.k === 'pena') nivel = Math.max(nivel, 1);
        if (b.k === 'tit' || b.k === 'sec') {
          const tp = el('button', { class: 'tp tit' }, 'agrupamento'); ligarDica(tp, (no) => explicar(no, 'tit'));
          frag.push(el('div', { class: 'b k-' + b.k, id: 'b' + i }, tp, b.r, b.x ? ' · ' + b.x : '')); return;
        }
        const kids = [];
        if (b.k !== 'txt') {
          const tp = el('button', { class: 'tp ' + b.k }, EXPL[b.k] ? EXPL[b.k].curto : nomeTipo[b.k]);
          ligarDica(tp, (no) => explicar(no, b.k));
          kids.push(tp, el('span', { class: 'rot' }, b.r), ' ');
        }
        const rico = textoRico(b.x, defs, busca);
        if (busca && rico.some((x) => x && x.tagName === 'MARK')) total += rico.filter((x) => x && x.tagName === 'MARK').length;
        kids.push(...rico);
        if (b.notas && b.notas.length) {
          const nt = el('span', { class: 'nt' }, b.notas.join(' · '));
          if (leigo) ligarDica(nt, (no) => explicar(no, 'nota'));
          kids.push(nt);
        }
        frag.push(el('div', { class: 'b k-' + b.k, id: b.k === 'art' ? idArt(b.r) : 'b' + i, style: `margin-left:${nivel * 22}px` }, kids));
      });
      if (T.correlacoes) frag.splice(leigo ? 1 : 0, 0, el('p', { class: 'aviso' }, 'Correlações anotadas pelo CONAMA: ', T.correlacoes));
      frag.push(el('div', { class: 'fimtx' }, `Texto copiado (${D.textos[id].fonte}) em ${dataBR(D.textos[id].baixado)}. ${/CONAMA/.test(D.textos[id].fonte) ? 'Pode trazer trechos já alterados: confira antes de citar. ' : ''}${T.fim || ''} `, el('a', { href: n.link, target: '_blank', rel: 'noopener' }, 'Ver no site oficial ↗')));
      corpo.replaceChildren(...frag);
      cont.textContent = busca ? `${total} ${total === 1 ? 'resultado' : 'resultados'}` : '';
    }
    desenhar();
    L.replaceChildren(el('div', { class: 'lt', style: `--cor:${revogada(n) ? '#7A624B' : corTema(n)}` }, topo, corpo));
    L.onclick = (e) => { if (e.target === L) fecharLeitor(); };
    corpo.addEventListener('scroll', esconderPop);
    if (artigo) {
      const a = corpo.querySelector('#' + idArt(artigo));
      if (a) { a.classList.add('alvo'); requestAnimationFrame(() => a.scrollIntoView({ block: 'start' })); }
    }
    caixa.focus({ preventScroll: true });
  }
  function fecharLeitor() { $('#leitor').hidden = true; esconderPop(); document.body.style.overflow = ''; }

  // ---------- catálogo: todas as resoluções do CONAMA ----------
  async function abrirConama() {
    const L = $('#leitor'); L.hidden = false; document.body.style.overflow = 'hidden';
    L.replaceChildren(el('div', { class: 'lt' }, el('div', { class: 'lt-corpo' }, 'Carregando o catálogo…')));
    let C;
    try { C = window.__CONAMA || await fetch((D.conama && D.conama.arquivo) || 'conama.json', { cache: 'no-cache' }).then((r) => r.json()); } catch (e) { L.replaceChildren(el('div', { class: 'lt' }, el('div', { class: 'lt-corpo' }, 'Não foi possível carregar o catálogo.'))); return; }
    const corpo = el('div', { class: 'lt-corpo' });
    const caixa = el('input', { type: 'search', placeholder: 'Buscar: número, ano ou assunto (ex.: 303, APP, ruído)', 'aria-label': 'Buscar resolução' });
    const filtro = el('select', { 'aria-label': 'Situação' }, el('option', { value: '' }, 'Todas'), el('option', { value: 'nrev' }, 'Sem revogação anotada'), el('option', { value: 'rev' }, 'Revogadas'), el('option', { value: 'mapa' }, 'Só as que estão no mapa'));
    const cont = el('span', { class: 'cont' });
    function desenhar() {
      const q = semAcento(caixa.value.trim()), f = filtro.value;
      const lst = C.resolucoes.filter((r) => {
        if (f === 'rev' && !r.rp) return false; if (f === 'nrev' && r.rp) return false; if (f === 'mapa' && !r.id) return false;
        if (!q) return true;
        const alvo = semAcento(`${r.n}/${r.a} ${r.n} ${r.a} ${r.e} ${r.s || ''}`);
        return q.split(/\s+/).every((t) => alvo.includes(t));
      });
      cont.textContent = `${lst.length} de ${C.total}`;
      corpo.replaceChildren(
        el('div', { class: 'guia' }, el('b', {}, 'O que é uma resolução do CONAMA? '), 'O CONAMA é o conselho do SISNAMA que delibera sobre normas e padrões ambientais (Lei 6.938, art. 6º, II, e art. 8º). As resoluções detalham a parte técnica e ficam abaixo das leis. ',
          el('span', { class: 'conf' }, `Lista copiada do site oficial do CONAMA em ${dataBR(C.consultado_em)}. A coluna de situação é a do próprio site: quando ele não anota nada, isso não garante que a resolução esteja em vigor.`)),
        ...lst.slice(0, 600).map((r) => el('div', { class: 'relc', style: `--rc:${r.rp ? COR_REV : r.id ? '#0F766E' : '#94A3B8'}` + (r.rp ? ';background:#F3ECE1' : '') },
          el('span', { class: 'alvo' }, `Resolução CONAMA ${r.n}/${r.a}`, r.d ? el('span', { class: 'onde' }, ' · ' + dataBR(r.d)) : null),
          el('div', { class: 'tx' }, r.e),
          r.s ? el('div', { class: 'onde' }, r.s) : null,
          el('div', { class: 'tags', style: 'margin-top:6px' },
            r.rp ? el('span', { class: 'pill rev' }, 'Revogada') : null,
            r.id ? el('button', { onclick: () => { fecharLeitor(); abrirFicha(r.id, { centrar: true }); } }, 'Ver no mapa →') : null,
            r.id && D.textos && D.textos[r.id] ? el('button', { onclick: () => abrirLeitor(r.id) }, '📖 Ler aqui') : null,
            r.l ? el('a', { class: 'pill', href: r.l, target: '_blank', rel: 'noopener', style: 'text-decoration:none' }, 'PDF oficial ↗') : null))));
    }
    let tb; caixa.addEventListener('input', () => { clearTimeout(tb); tb = setTimeout(desenhar, 200); });
    filtro.addEventListener('change', desenhar);
    const topo = el('div', { class: 'lt-top', style: '--cor:#334155' },
      el('div', { class: 'l1' }, el('h3', {}, `Todas as resoluções do CONAMA (${C.total})`), el('button', { class: 'x', 'aria-label': 'Fechar', onclick: fecharLeitor }, '✕')),
      el('div', { class: 'sub' }, 'Fonte: conama.mma.gov.br, atos normativos'),
      el('div', { class: 'lt-ctl' }, caixa, filtro, cont));
    desenhar();
    L.replaceChildren(el('div', { class: 'lt', style: '--cor:#334155' }, topo, corpo));
    L.onclick = (e) => { if (e.target === L) fecharLeitor(); };
  }

  // ---------- "Quem vale mais?": como as normas se encaixam ----------
  function abrirHierarquia() {
    const H = D.hierarquia || { itens: [] };
    st.painel = 'hier';
    const degraus = [['Constituição Federal', '#0B3439', 100], ['Leis (federal, estadual ou municipal)', '#14545B', 88], ['Decretos: regulamentam as leis', '#2563A8', 76], ['Resoluções (CONAMA, conselhos) e instruções normativas', '#0E7490', 64]];
    $('#ficha').replaceChildren(
      el('div', { class: 'cab', style: '--cor:#86198F' },
        el('button', { class: 'fechar', 'aria-label': 'Fechar', onclick: fecharFicha }, '✕'),
        el('div', { class: 'num' }, 'Como uma lei se sobrepõe à outra'),
        el('h2', {}, 'Quem vale mais?')),
      el('div', { class: 'corpo' },
        el('h4', {}, 'Dentro de cada esfera'),
        el('div', { class: 'hier' }, degraus.map(([t, c, w]) => el('div', { class: 'degrau', style: `background:${c};width:${w}%` }, t))),
        el('p', {}, 'Quem está embaixo detalha quem está em cima e não pode contrariá-lo. Um decreto regulamenta uma lei; uma resolução do CONAMA traz parâmetros técnicos que uma lei mandou definir.'),
        el('h4', {}, 'Entre União, estados e municípios (o que diz a Constituição)'),
        H.itens.map((i) => el('div', { class: 'cfi' }, el('span', { class: 'onde' }, i.onde), i.texto)),
        H.link ? el('a', { class: 'oficial', href: H.link, target: '_blank', rel: 'noopener' }, 'Abrir a Constituição ↗') : null,
        H.conferido ? el('div', { class: 'conf' }, `Fonte: ${H.conferido.onde} · conferido em ${dataBR(H.conferido.quando)}`) : null,
        (H.perguntas || []).length ? [el('h4', {}, 'Perguntas comuns'), H.perguntas.map((q) => el('details', { class: 'pq' }, el('summary', {}, q.p), el('p', {}, q.r), q.fonte ? el('div', { class: 'conf' }, 'Base: ', el('a', { href: q.fonte.link, target: '_blank', rel: 'noopener' }, q.fonte.onde + ' ↗')) : null))] : null,
        el('h4', {}, 'Quando duas leis valem no mesmo lugar'),
        el('p', {}, 'Elas valem juntas. No mapa, a linha roxa ', el('b', { style: 'color:#C026D3' }, '“valem juntas”'), ' mostra onde uma lei diz, no próprio texto, como conversa com a outra. Exemplo: em área de Mata Atlântica valem o Código Florestal e a Lei da Mata Atlântica, e o art. 35 da Lei 11.428 permite contar a mata conservada como Reserva Legal.'),
        el('p', {}, linkNorma('F-066', 'Ver a Lei da Mata Atlântica e as ligações dela →')),
        el('h4', {}, 'Cores das ligações'),
        el('div', {}, Object.values(TR).map((t) => el('p', {}, el('span', { class: 'ln', style: `border-color:${t.cor};margin-right:8px;vertical-align:middle` }), el('b', {}, t.nome))))));
    mostrarFicha();
  }

  // ---------- controles ----------
  function montarControles() {
    const selTema = $('#tema'); D.temas.forEach((t) => selTema.append(el('option', { value: t.id }, t.nome)));
    const ufs = [...new Set(D.normas.flatMap((n) => n.uf || []).filter((u) => u !== 'BR'))].sort();
    ufs.forEach((u) => $('#uf').append(el('option', { value: u }, UFS[u] || u)));
    const chips = $('#chips');
    D.assuntos.forEach((a) => chips.append(el('button', { class: 'chip', 'data-a': a.id, 'aria-pressed': 'false', onclick: () => marcarAssunto(a.id) }, a.nome)));
    // números da capa
    const vig = D.normas.filter((n) => !revogada(n)).length, rev = D.normas.length - vig;
    $('#numeros').replaceChildren(el('span', {}, el('b', {}, vig), ' normas em vigor'), el('span', {}, el('b', {}, rev), ' versões antigas'), el('span', {}, el('b', {}, REL.length), ' ligações entre leis'), el('span', {}, el('b', {}, D.temas.length), ' temas'), el('span', {}, 'atualizado em ', el('b', {}, dataBR(D.atualizado))));
    $('#data').textContent = 'Atualizado em ' + dataBR(D.atualizado) + '.';
    $('#legenda').replaceChildren(el('span', {}, el('i', { class: 'sw v' }), 'Em vigor'), el('span', {}, el('i', { class: 'sw a' }), 'Em vigor, com alterações'), el('span', {}, el('i', { class: 'sw r' }), 'Versão antiga'),
      ...Object.values(TR).map((t) => el('span', {}, el('i', { class: 'ln', style: `border-color:${t.cor}` }), t.nome)));
    let t; $('#q').addEventListener('input', (e) => { clearTimeout(t); t = setTimeout(() => { st.q = e.target.value; render(); if (st.vista === 'mapa') enquadrar(true); }, 160); });
    $('#q').addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); e.target.blur(); document.querySelector('.barra').scrollIntoView({ behavior: 'smooth' }); } });
    $('#tema').addEventListener('change', (e) => { st.tema = e.target.value; render(); enquadrar(); });
    $('#esfera').addEventListener('change', (e) => { st.esfera = e.target.value; render(); enquadrar(); });
    $('#uf').addEventListener('change', (e) => { st.uf = e.target.value; render(); enquadrar(); });
    $('#antigas').addEventListener('change', (e) => { st.antigas = e.target.checked; render(); enquadrar(); });
    $('#ligacoes').addEventListener('change', (e) => { st.ligacoes = e.target.checked; render(); });
    $('#vMapa').addEventListener('click', () => { st.vista = 'mapa'; render(); enquadrar(); });
    $('#vLista').addEventListener('click', () => { st.vista = 'lista'; render(); });
    $('#btnFiltros').addEventListener('click', () => { const f = $('#filtros'); const ab = f.classList.toggle('aberto'); $('#btnFiltros').setAttribute('aria-expanded', ab); medirBarra(); });
    $('#btnHier').addEventListener('click', abrirHierarquia);
    $('#btnEstudo').addEventListener('click', abrirEstudos);
    $('#btnConama').addEventListener('click', abrirConama);
    atualizarContador();
    $('#veu').addEventListener('click', fecharFicha);
    document.addEventListener('keydown', (e) => { if (e.key !== 'Escape') return; if (!$('#pop').hidden) esconderPop(); else if (!$('#leitor').hidden) fecharLeitor(); else if (!$('#ficha').hidden) fecharFicha(); });
    document.addEventListener('click', (e) => { if (!e.target.closest('#pop')) esconderPop(); });
  }
  function marcarChips() { document.querySelectorAll('#chips .chip').forEach((c) => c.setAttribute('aria-pressed', st.assuntos.has(c.dataset.a))); }
  function marcarAssunto(a, so) {
    if (so) st.assuntos = new Set([a]); else if (st.assuntos.has(a)) st.assuntos.delete(a); else st.assuntos.add(a);
    marcarChips(); render(); if (st.vista === 'mapa') enquadrar(true);
  }

  // ---------- URL compartilhável ----------
  function lerURL() {
    const p = new URLSearchParams(location.search);
    st.q = p.get('q') || ''; $('#q').value = st.q;
    st.tema = p.get('tema') || ''; $('#tema').value = st.tema;
    st.esfera = p.get('esfera') || ''; $('#esfera').value = st.esfera;
    st.uf = (p.get('uf') || '').toUpperCase(); $('#uf').value = st.uf;
    st.antigas = p.get('antigas') !== '0'; $('#antigas').checked = st.antigas;
    st.ligacoes = p.get('ligacoes') !== '0'; $('#ligacoes').checked = st.ligacoes;
    (p.get('assunto') || '').split(',').filter((a) => ASS[a]).forEach((a) => st.assuntos.add(a));
    marcarChips();
    if (p.get('lista') === '1' || p.get('vista') === 'arvore') st.vista = 'lista';
    if (p.get('vista') === 'mapa') st.vista = 'mapa';
    const n = p.get('norma'); if (n && porId[n]) st.sel = n;
  }
  function escreverURL() {
    const p = new URLSearchParams();
    if (st.q) p.set('q', st.q); if (st.tema) p.set('tema', st.tema); if (st.esfera) p.set('esfera', st.esfera); if (st.uf) p.set('uf', st.uf);
    if (!st.antigas) p.set('antigas', '0'); if (!st.ligacoes) p.set('ligacoes', '0'); if (st.assuntos.size) p.set('assunto', [...st.assuntos].join(','));
    if (st.vista !== (CEL() ? 'lista' : 'mapa')) p.set('vista', st.vista === 'lista' ? 'arvore' : 'mapa');
    if (st.sel) p.set('norma', st.sel);
    const s = p.toString();
    try { history.replaceState(null, '', s ? '?' + s : location.pathname); } catch (e) { /* prévia em moldura */ }
  }

  // ---------- zoom e arrasto ----------
  let arrastou = false;
  function aplicarVista() { $('#cena').setAttribute('transform', `translate(${vista.x},${vista.y}) scale(${vista.k})`); }
  function caixaDe(nos) {
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    nos.forEach((no) => { x0 = Math.min(x0, no.x); x1 = Math.max(x1, no.x + no.w + 16); y0 = Math.min(y0, no.y - no.h / 2); y1 = Math.max(y1, no.y + no.h / 2); });
    return { x0, y0, x1, y1 };
  }
  function encaixar(b, extraDir) {
    const box = $('#mapa').getBoundingClientRect(); if (!box.width) return;
    const pad = 30, w = b.x1 - b.x0 + (extraDir || 0), h = b.y1 - b.y0;
    const kMin = CEL() ? 0.5 : 0.62, kFit = Math.min(1.15, (box.width - 2 * pad) / w, (box.height - 2 * pad) / h);
    vista.k = Math.max(kMin, kFit);
    vista.x = w * vista.k > box.width - 2 * pad ? pad - b.x0 * vista.k : (box.width - w * vista.k) / 2 - b.x0 * vista.k;
    vista.y = h * vista.k > box.height - 2 * pad ? (box.height - h * vista.k) / 2 - b.y0 * vista.k : (box.height - h * vista.k) / 2 - b.y0 * vista.k;
    aplicarVista();
  }
  function enquadrar(soAchados) {
    if (st.vista !== 'mapa' || !layout.length) return;
    const ns = soAchados && temFiltroDestaque() ? layout.filter((no) => no.achado) : [];
    encaixar(caixaDe(ns.length ? ns : layout), st.ligacoes ? 60 : 0);
  }
  function enquadrarIds(ids, soSePrecisar) {
    if (st.vista !== 'mapa') return;
    const nos = ids.map((i) => noPor[i]).filter(Boolean); if (!nos.length) return;
    const b = caixaDe(nos);
    if (soSePrecisar) {
      const box = $('#mapa').getBoundingClientRect();
      const dentro = (x, y) => x >= 0 && y >= 0 && x <= box.width && y <= box.height;
      if (dentro(b.x0 * vista.k + vista.x, b.y0 * vista.k + vista.y) && dentro(b.x1 * vista.k + vista.x + 120 * vista.k, b.y1 * vista.k + vista.y)) return;
    }
    encaixar(b, nos.length > 1 ? 200 : 0);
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
      if (e.target.closest('.zoom,.resultado')) return;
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
        if (!arrastou && Math.hypot(dx, dy) > 6) { arrastou = true; m.classList.add('arrastando'); try { m.setPointerCapture(e.pointerId); } catch (_) { } }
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
    let rt; window.addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(() => { medirBarra(); enquadrar(); }, 150); });
  }

  iniciar().catch((e) => { console.error(e); $('#mapa').append(el('div', { class: 'vazio' }, 'Não foi possível carregar as normas. Recarregue a página.')); });
})();
