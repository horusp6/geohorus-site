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
  // artigo certo para o nome da norma: o Decreto, a Lei, a Resolução...
  const masc = (n) => /^(Decreto|Decreto-Lei)\b/i.test(n.tipo || '');
  const nomeCurto = (n) => `${tipoCurto(n.tipo)} ${n.numero}${/\/\d{4}$/.test(n.numero) ? '' : '/' + ano(n.data)}`;
  const revogada = (n) => n.situacao === 'revogada';
  const UFS = { AL: 'Alagoas', PE: 'Pernambuco', BA: 'Bahia', SE: 'Sergipe', PB: 'Paraíba', RN: 'Rio Grande do Norte' };
  const COR_REV = '#8A6F55';
  const ROT_CURTO = { regulamenta: 'regulamenta', complementa: 'complementa', altera: 'altera', revoga: 'revoga', sobrepoe: 'valem juntas', pune: 'crime', remete: 'cita' };

  // ---------- meus estudos (fica só neste aparelho, no localStorage) ----------
  const CHAVE = 'geohorus-leis-estudo-v1';
  let EST = { lidas: {}, seguindo: {}, ligArt: [] };
  try { EST = Object.assign(EST, JSON.parse(localStorage.getItem(CHAVE) || '{}')); } catch (e) { /* sem armazenamento */ }
  if (!Array.isArray(EST.ligArt)) EST.ligArt = [];
  ['ent', 'arts', 'notas'].forEach((k) => { if (!EST[k] || typeof EST[k] !== 'object') EST[k] = {}; }); // entendidas, marcas por artigo, anotações
  if (!Array.isArray(EST.sims)) EST.sims = []; // histórico de simulados
  const salvar = () => { try { localStorage.setItem(CHAVE, JSON.stringify(EST)); } catch (e) { } };
  // data LOCAL (no Brasil o dia não pode virar às 21h, como acontecia com a data em UTC)
  const hojeISO = () => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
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
    if (pintandoEstudo() && st.painel !== 'cores') setTimeout(redesenharCores, 0);
    $('#btnEstudo').replaceChildren(...['📚 ', el('span', { class: 'txt-longo' }, 'Meus estudos '), `${nl}/${vig.length}`, av ? el('span', { class: 'bolinha', title: 'Mudou algo' }, av) : null].filter(Boolean));
  }

  // ---------- estado ----------
  let D, porId = {}, filhos = {}, ASS = {}, TEMA = {}, TR = {}, REL = [];
  const st = { q: '', tema: '', esfera: '', uf: '', antigas: true, ligacoes: true, assuntos: new Set(), sel: null, vista: 'mapa', fechados: new Set(), painel: null, artNorma: new Set(), abertos: new Set(), ligando: null };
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
    try { if (['arts', 'notas', 'lidas', 'ent'].some((k) => Object.keys(EST[k] || {}).some((x) => /^C-\d/.test(x)))) await carregarConama(); } catch (e) { }
    indexarNormas(); calcularFoco(); aplicarCoresTema();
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
    atualizarBotaoFoco();
    if (D.indice) { const b = $('#btnConama'); b.replaceChildren('📜 Índice ', el('span', { class: 'txt-longo' }, 'geral')); b.title = 'Índice geral: leis, decretos e resoluções do CONAMA, com ementa, situação e link oficial'; }
    if (!EST.perfil && D.perfis && !st.sel && !/[?&](id|q)=/.test(location.search)) abrirPerfil(true);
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
        else if (/^lei estadual/.test(n.rel || '') && pai.esfera === 'federal' && TR.suplementa) tipo = 'suplementa';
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
    if (n.tipoNo === 'raiz' || n.tipoNo === 'art' || n.tipoNo === 'texto') return true;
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
  const LARG = { raiz: 168, tema: 224, norma: 268, texto: 268, art: 268 };
  const ALT = { raiz: 50, tema: 46, norma: 78, texto: 50, art: 58 };
  const tamanho = (n) => [LARG[n.tipoNo], n.tipoNo === 'art' && (n.k === 'tit' || n.k === 'sec') ? 50 : ALT[n.tipoNo]];
  const sint = (n) => n && (n.tipoNo === 'art' || n.tipoNo === 'texto');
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
      const [w, h] = tamanho(n);
      const no = { n, depth, x: x(depth), w, h, pai: paiNo, kids: [] };
      let ks;
      if (sint(n)) {
        no.achado = !!st.q && semAcento(n.x || '').includes(semAcento(st.q).trim());
        no.apagado = false;
        ks = (ARV[n.norma].filhos[id] || []).slice();
        no.aberto = st.abertos.has(id);
      } else {
        no.achado = destaque && achados.has(id);
        no.apagado = destaque && !achados.has(id) && !caminho.has(id);
        ks = (filhos[id] || []).filter((k) => visivel(porId[k]));
        if (n.tipoNo === 'norma' && st.artNorma.has(id) && ARV[id]) ks.unshift(ARV[id].raiz);
        no.aberto = !st.fechados.has(id) || abrirAte.has(id) || (destaque && caminho.has(id) && ks.some((k) => caminho.has(k)));
      }
      no.temFilhos = ks.length > 0;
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
    if (n.tipoNo === 'norma' && pintandoEstudo()) { const c = corEstudo(n); return { fill: clareia(c, revogada(n) ? 0.9 : 0.8), stroke: c, ink: '#10292C', dash: revogada(n) ? '6 4' : undefined, faixa: c }; }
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
        const rev = (no.n.tipoNo === 'norma' && revogada(no.n)) || (sint(no.n) && revogada(porId[no.n.norma]));
        gl.append(sv('path', { d: `M${x1},${y1} C${mx},${y1} ${mx},${y2} ${x2},${y2}`, stroke: rev ? '#C2AE96' : (no.n.tipoNo === 'tema' ? '#9DB3B0' : corTema(no.n)), 'stroke-opacity': rev ? 1 : .55, class: 'lig' + (rev ? ' rev' : '') + (no.apagado ? ' apagado' : '') + (longe(no) ? ' longe' : '') }));
      }
      gn.append(desenharNo(no, longe(no)));
    }
    if (st.ligacoes) { desenharLigacoes(gx, gr, relSel); desenharLigArt(gx, gr); }
    $('#vLista').setAttribute('aria-pressed', st.vista === 'lista'); $('#vMapa').setAttribute('aria-pressed', st.vista === 'mapa'); $('#vRede').setAttribute('aria-pressed', st.vista === 'rede');
    $('#mapa').hidden = st.vista !== 'mapa'; $('#lista').hidden = st.vista !== 'lista'; $('#rede').hidden = st.vista !== 'rede';
    if (st.vista === 'rede') renderRede();
    $('#dica').hidden = !!st.sel || temFiltroDestaque();
    if (st.vista === 'lista') renderLista();
    renderResultado(achados);
    legendaEstudo();
    aplicarVista();
    if (!st.ligando || st.vista !== 'mapa') $('#ligbar').hidden = true;
    escreverURL();
  }

  function marcador(tipo, cor) {
    const id = 'm-' + tipo;
    if (!document.getElementById(id)) {
      const m = sv('marker', { id, viewBox: '0 0 10 10', refX: 8, refY: 5, markerWidth: 7, markerHeight: 7, orient: 'auto-start-reverse' });
      m.append(sv('path', { d: 'M0,0 L10,5 L0,10 z', fill: cor || (TR[tipo] || {}).cor || '#64748B' }));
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
    const g = sv('g', { class: 'no' + (no.apagado ? ' apagado' : '') + (longe ? ' longe' : '') + (no.achado ? ' achado' : '') + (st.sel === n.id ? ' sel' : '') + (no.piscar ? ' piscar' : '') + (st.ligando ? ' alvo-lig' : '') + (n.tipoNo === 'norma' && noFoco(n.id) ? ' foco' : ''), transform: `translate(${no.x},${no.y - no.h / 2})`, tabindex: 0, role: 'button' });
    g.setAttribute('aria-label', n.tipoNo === 'norma' ? `${nomeCurto(n)}, ${n.apelido}${revogada(n) ? ', revogada' : ''}, ${dataBR(n.data)}` : sint(n) ? (n.tipoNo === 'texto' ? 'Texto da lei' : `${refDe(n) || n.r}: ${cortar(n.x, 80)}`) : n.apelido);
    if (sint(n)) desenharSint(no, g);
    else if (n.tipoNo === 'norma') {
      g.append(sv('rect', { x: 1, y: 3, width: no.w, height: no.h, rx: 12, fill: 'rgba(16,41,44,.07)' }));
      const r = sv('rect', { class: 'caixa', width: no.w, height: no.h, rx: 12, fill: c.fill, stroke: c.stroke, 'stroke-width': 1.5, 'stroke-dasharray': c.dash });
      g.append(r, sv('rect', { x: 0, y: 0, width: 6, height: no.h, rx: 3, fill: c.faixa }));
      const uf = (n.uf || []).filter((u) => u !== 'BR');
      const selo = n.esfera === 'estadual' ? 'EST' : n.esfera === 'municipal' ? 'MUN' : 'FED';
      const etiqueta = uf.length ? `${selo}·${uf.join(',')}` : selo;
      const wS = 10 + etiqueta.length * 6.6;
      g.append(sv('text', { x: 16, y: 25, 'font-size': 14.5, 'font-weight': 700, fill: c.ink }, (noFoco(n.id) ? '⭐ ' : '') + cortar(nomeCurto(n), Math.floor((no.w - wS - 34) / 8.1) - (noFoco(n.id) ? 2 : 0))));
      const ap = revogada(n) ? Math.floor((no.w - 130) / 6.7) : Math.floor((no.w - 30) / 6.7);
      g.append(sv('text', { x: 16, y: 45, 'font-size': 12.5, fill: c.ink, opacity: .8 }, cortar(n.apelido, Math.floor((no.w - 30) / 6.7))));
      const dt = sv('text', { x: 16, y: 66, 'font-size': 11.5, fill: c.ink, opacity: .72 }, '📅 ' + dataBR(n.data)); dt.style.fontFamily = 'var(--f-mono)'; g.append(dt);
      g.append(sv('rect', { x: no.w - wS - 10, y: 9, width: wS, height: 18, rx: 9, fill: revogada(n) ? '#E6D9C7' : '#E4ECEA' }));
      const bt = sv('text', { x: no.w - wS / 2 - 10, y: 22, 'text-anchor': 'middle', 'font-size': 10.5, 'font-weight': 600, fill: '#10292C' }, etiqueta); bt.style.fontFamily = 'var(--f-mono)';
      g.append(bt);
      if (revogada(n)) g.append(sv('text', { x: no.w - 12, y: 66, 'text-anchor': 'end', 'font-size': 11, fill: COR_REV, 'font-weight': 700 }, 'revogada' + (anoRev(n) ? ' em ' + anoRev(n) : '')));
      if (D.textos && D.textos[n.id] && !revogada(n)) {
        const on = st.artNorma.has(n.id), tx = on ? '§ esconder' : '§ ' + D.textos[n.id].artigos + ' art.', wA = tx.length * 6.3 + 14;
        const ag = sv('g', { class: 'btart', transform: `translate(${no.w - wA - 44},${no.h - 22})` });
        ag.append(sv('rect', { width: wA, height: 16, rx: 8, fill: on ? '#0B5560' : '#E4F1EE', stroke: '#9FCFC6' }), sv('text', { x: wA / 2, y: 12, 'text-anchor': 'middle', 'font-size': 10.5, 'font-weight': 700, fill: on ? '#fff' : '#0B5560' }, tx));
        ag.addEventListener('click', (e) => { e.stopPropagation(); if (arrastou) return; on ? esconderArtigos(n.id) : mostrarArtigosDe(n.id, false); });
        g.append(ag);
      }
      if (lida(n.id)) {
        const m = mudouDesdeLeitura(n);
        g.append(sv('circle', { cx: 0, cy: 0, r: 10, fill: m ? '#F0A623' : '#1F7A4D', stroke: '#fff', 'stroke-width': 2 }), sv('text', { x: 0, y: 4.5, 'text-anchor': 'middle', 'font-size': 12, 'font-weight': 700, fill: '#fff' }, m ? '!' : '✓'));
      }
      const nl = relDe(n.id).filter((r) => !r.derivada && !r.base).length;
      if (nl && st.ligacoes && !revogada(n)) {
        const lg = sv('g', { transform: `translate(${no.w - 36},${no.h - 22})` });
        lg.append(sv('rect', { width: 26, height: 16, rx: 8, fill: '#F7EEFA', stroke: '#E7C7F0' }), sv('text', { x: 13, y: 12, 'text-anchor': 'middle', 'font-size': 10.5, 'font-weight': 700, fill: '#86198F' }, '↔' + nl));
        g.append(lg);
      }
    } else {
      g.append(sv('rect', { class: 'caixa', width: no.w, height: no.h, rx: no.h / 2, fill: c.fill, stroke: c.stroke }));
      g.append(sv('text', { x: no.w / 2, y: no.h / 2 + 5.5, 'text-anchor': 'middle', 'font-size': n.tipoNo === 'raiz' ? 15.5 : 14.5, 'font-weight': 700, fill: c.ink }, n.apelido));
    }
    if (no.temFilhos && !(n.tipoNo === 'texto')) {
      const bx = sv('g', { transform: `translate(${no.w},${no.h / 2})`, class: 'abrir' });
      bx.append(sv('circle', { r: 11, fill: '#fff', stroke: c.faixa || c.stroke, 'stroke-width': 1.8 }), sv('text', { 'text-anchor': 'middle', y: 5, 'font-size': 15, 'font-weight': 700, fill: '#10292C' }, no.aberto ? '−' : '+'));
      bx.addEventListener('click', (e) => { e.stopPropagation(); if (arrastou) return; alternar(n.id, no.aberto); });
      g.append(bx);
    }
    const acao = () => {
      if (st.ligando && (n.tipoNo === 'norma' || n.tipoNo === 'art')) { formLigacao(st.ligando, n.tipoNo === 'norma' ? { n: n.id, c: '' } : { n: n.norma, c: n.chave }); return; }
      if (sint(n)) { balaoArt(noPor[n.id]); return; }
      if (n.tipoNo === 'norma') { selecionar(n.id); return; }
      else if (n.tipoNo === 'tema') { st.tema = st.tema === n.tema ? '' : n.tema; $('#tema').value = st.tema; render(); enquadrar(); }
      else if (n.tipoNo === 'raiz') { st.tema = ''; $('#tema').value = ''; fecharFicha(); enquadrar(); }
    };
    g.addEventListener('click', (e) => { e.stopPropagation(); if (arrastou) return; acao(); });
    if (n.tipoNo === 'norma') g.addEventListener('dblclick', (e) => { e.stopPropagation(); fecharBalao(); abrirFicha(n.id, { enquadrar: 'se-precisar' }); });
    g.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); acao(); } });
    return g;
  }
  function alternar(id, aberto) {
    manterNo(id, () => {
      if (sint(porId[id])) { if (aberto) st.abertos.delete(id); else st.abertos.add(id); return; }
      if (aberto) st.fechados.add(id); else st.fechados.delete(id);
    });
  }
  // tocar numa lei: destaca as ligações e mostra o balão com o resumo (sem abrir a ficha)
  function selecionar(id) {
    st.sel = id; st.painel = null;
    if (!$('#ficha').hidden && !CEL()) abrirFicha(id, { semRender: true });
    render();
    enquadrarIds([id, ...relDe(id).map((r) => outro(r, id))], true);
    balaoNorma(porId[id]);
  }
  function desenharSint(no, g) {
    const n = no.n, lei = porId[n.norma], rev = revogada(lei);
    if (n.tipoNo === 'texto') {
      const A = ARV[n.norma];
      g.append(sv('rect', { x: 1, y: 3, width: no.w, height: no.h, rx: 12, fill: 'rgba(16,41,44,.07)' }), sv('rect', { class: 'caixa', width: no.w, height: no.h, rx: 12, fill: '#fff', stroke: corTema(lei), 'stroke-width': 2 }));
      g.append(sv('text', { x: 14, y: 21, 'font-size': 13.5, 'font-weight': 700, fill: '#10292C' }, '📜 Texto da lei'), sv('text', { x: 14, y: 39, 'font-size': 11.5, fill: '#566563' }, `${A.arts} artigos · toque para abrir tudo`));
      const bx = sv('g', { transform: `translate(${no.w},${no.h / 2})`, class: 'abrir' });
      bx.append(sv('circle', { r: 11, fill: '#fff', stroke: corTema(lei), 'stroke-width': 1.8 }), sv('text', { 'text-anchor': 'middle', y: 5, 'font-size': 15, 'font-weight': 700, fill: '#10292C' }, no.aberto ? '−' : '+'));
      bx.addEventListener('click', (e) => { e.stopPropagation(); if (arrastou) return; alternar(n.id, no.aberto); });
      g.append(bx);
      return;
    }
    const grupo = n.k === 'tit' || n.k === 'sec', cor = KCOR[n.k] || '#64748B';
    const morto = /^\(?\s*(revogad|vetad)/i.test(n.x) || /^\(VETADO\)/.test(n.x);
    if (grupo) {
      g.append(sv('rect', { class: 'caixa', width: no.w, height: no.h, rx: 10, fill: '#EEF3F2', stroke: '#C9D9D6', 'stroke-width': 1.4 }));
      g.append(sv('text', { x: 12, y: 20, 'font-size': 12.5, 'font-weight': 800, fill: cor }, cortar(n.r, 34)), sv('text', { x: 12, y: 38, 'font-size': 11.5, fill: '#334155' }, cortar(n.x, 38)));
    } else {
      g.append(sv('rect', { class: 'caixa', width: no.w, height: no.h, rx: 10, fill: rev ? '#FBF7F1' : '#fff', stroke: '#D5E0DE', 'stroke-width': 1.3, 'stroke-dasharray': rev ? '5 3' : null }), sv('rect', { width: 5, height: no.h, rx: 2.5, fill: cor }));
      const rot = n.k === 'txt' ? 'trecho' : n.k === 'pena' ? 'Pena' : limpaRot(n);
      const t1 = sv('text', { x: 13, y: 20, 'font-size': 13, 'font-weight': 700, fill: cor }, cortar(rot, 18)); g.append(t1);
      const kn = KNOME[n.k] || n.k, wk = kn.length * 6 + 12;
      g.append(sv('rect', { x: no.w - wk - 8, y: 7, width: wk, height: 16, rx: 8, fill: '#F1F5F4' }), sv('text', { x: no.w - wk / 2 - 8, y: 19, 'text-anchor': 'middle', 'font-size': 10, 'font-weight': 600, fill: '#566563' }, kn));
      g.append(sv('text', { x: 13, y: 42, 'font-size': 12, fill: '#10292C', opacity: morto ? .5 : .85, 'font-style': morto ? 'italic' : null }, cortar(n.x, 40)));
      const nl = ligArtDe(n.norma, n.chave).length;
      if (nl) {
        const lg = sv('g', { transform: `translate(${no.w - 40},${no.h - 20})` });
        lg.append(sv('rect', { width: 32, height: 15, rx: 7.5, fill: '#FCE7F3', stroke: '#F9A8D4' }), sv('text', { x: 16, y: 11.5, 'text-anchor': 'middle', 'font-size': 10, 'font-weight': 700, fill: '#9D174D' }, '🔗' + nl));
        g.append(lg);
      }
    }
  }

  // ---------- artigos e subdivisões dentro do mapa ----------
  // ARV[idNorma] = árvore do texto: nós (artigo, parágrafo, inciso, alínea, item, pena, trecho, agrupamentos)
  // Cada nó tem uma "chave" estável (ex.: art-4/par-1/inc-II) usada nas ligações entre artigos.
  const ARV = {};
  const KCOR = { art: '#0B5560', par: '#5B3EA8', inc: '#1E4E9A', ali: '#8A4B06', ite: '#475569', pena: '#B91C1C', txt: '#94A3B8', tit: '#334155', sec: '#475569' };
  const KNOME = { art: 'artigo', par: 'parágrafo', inc: 'inciso', ali: 'alínea', ite: 'item', pena: 'pena', txt: 'trecho', tit: 'agrupamento', sec: 'agrupamento' };
  const RANK = { parte: 1, livro: 2, titulo: 3, capitulo: 4, secao: 5, subsecao: 6 };
  const rankDe = (r) => { const p = semAcento(String(r || '').split(/\s+/)[0]); return RANK[p] || (/^resolu/.test(p) ? 0 : 5); };
  function chaveGrupo(r) {
    const p = semAcento(String(r || '').trim()).split(/\s+/);
    const tipo = p[0] || 'g', num = (p[1] === 'n' || p[1] === 'no' || p[1] === 'nº' ? p[2] : p[1]) || '';
    return tipo.slice(0, 3) + '-' + num.replace(/[^0-9a-z.-]/gi, '').toUpperCase();
  }
  function chaveDe(k, r) {
    const s = String(r || '').trim();
    if (k === 'art') return idArt(s).replace(/\.$/, '');
    if (k === 'par') return /nico/i.test(s) ? 'par-u' : 'par-' + s.replace(/§/g, '').replace(/(\d)\s*[º°o]/, '$1').replace(/[^0-9A-Za-z-]/g, '').toUpperCase();
    if (k === 'inc') return 'inc-' + s.replace(/\s*[-–—]\s*$/, '').replace(/\s/g, '');
    if (k === 'ali') return 'ali-' + s.replace(/\)\s*$/, '').replace(/\s/g, '');
    if (k === 'ite') return 'ite-' + s.replace(/[.)\s]+$/, '');
    return k;
  }
  function construirArvore(id, T) {
    if (ARV[id]) return ARV[id];
    const lei = porId[id];
    const raizId = id + '::';
    const A = { nos: {}, filhos: {}, chave: [], arts: 0, raiz: raizId, ordem: [] };
    const raiz = { id: raizId, tipoNo: 'texto', norma: id, chave: '', pai: id, tema: lei.tema, k: 'texto' };
    A.nos[raizId] = raiz; porId[raizId] = raiz;
    const usadas = new Set();
    const unica = (c) => { let k = c, i = 2; while (usadas.has(k)) k = c + '~' + i++; usadas.add(k); return k; };
    let grupos = [], resol = null, art = null, par = null, inc = null, ali = null, ite = null;
    const topo = () => (grupos.length ? grupos[grupos.length - 1].no : raiz);
    T.blocos.forEach((b, bi) => {
      const k = b.k; let pai, chave;
      if (k === 'tit' || k === 'sec') {
        const rk = rankDe(b.r);
        while (grupos.length && grupos[grupos.length - 1].rank >= rk) grupos.pop();
        pai = topo();
        chave = unica((pai.chave ? pai.chave + '/' : '') + chaveGrupo(b.r));
      } else if (k === 'art') { pai = topo(); chave = unica((resol ? resol.chave + '/' : '') + chaveDe('art', b.r)); }
      else if (k === 'par') pai = art || topo();
      else if (k === 'inc') pai = par || art || topo();
      else if (k === 'ali') pai = inc || par || art || topo();
      else if (k === 'ite') pai = ali || inc || par || art || topo();
      else if (k === 'pena') pai = par || art || topo();
      else pai = ite || ali || inc || par || art || topo();
      if (!chave) chave = unica((pai.chave ? pai.chave + '/' : '') + chaveDe(k, b.r));
      const no = { id: id + '::' + chave, tipoNo: 'art', k, r: b.r || '', x: b.x || '', notas: b.notas, bi, norma: id, chave, pai: pai.id, tema: lei.tema };
      A.nos[no.id] = no; porId[no.id] = no; A.chave[bi] = chave; A.ordem.push(no.id);
      (A.filhos[pai.id] = A.filhos[pai.id] || []).push(no.id);
      if (k === 'tit' || k === 'sec') { const rk = rankDe(b.r); grupos.push({ rank: rk, no }); if (rk === 0) resol = no; art = par = inc = ali = ite = null; }
      else if (k === 'art') { art = no; par = inc = ali = ite = null; A.arts++; }
      else if (k === 'par') { par = no; inc = ali = ite = null; }
      else if (k === 'inc') { inc = no; ali = ite = null; }
      else if (k === 'ali') { ali = no; ite = null; }
      else if (k === 'ite') ite = no;
    });
    ARV[id] = A;
    return A;
  }
  async function garantirArvore(id) {
    if (ARV[id]) return ARV[id];
    if (!D.textos || !D.textos[id]) return null;
    const T = await carregarTexto(id);
    return construirArvore(id, T);
  }
  // "Art. 4º, § 1º, II, a" a partir do nó
  const limpaRot = (no) => {
    const r = String(no.r || '').trim();
    if (no.k === 'art') return r.replace(/\.$/, '').replace(/(\d)o\b/, '$1º');
    if (no.k === 'par') return /nico/i.test(r) ? 'parágrafo único' : r.replace(/\.$/, '').replace(/(\d)o\b/, '$1º');
    if (no.k === 'inc') return r.replace(/\s*[-–—]\s*$/, '');
    if (no.k === 'ali') return r.replace(/\)\s*$/, '');
    if (no.k === 'ite') return 'item ' + r.replace(/[.)\s]+$/, '');
    if (no.k === 'pena') return 'pena';
    if (no.k === 'txt') return 'trecho';
    return r;
  };
  function refDe(no) {
    if (!no || no.tipoNo === 'texto') return 'texto inteiro';
    if (no.k === 'tit' || no.k === 'sec') return no.r;
    const partes = []; let p = no;
    while (p && p.tipoNo === 'art' && p.k !== 'tit' && p.k !== 'sec') { partes.unshift(limpaRot(p)); p = porId[p.pai]; }
    return partes.join(', ');
  }
  // texto bonito de uma chave quando a lei ainda não foi carregada (ex.: art-6/inc-I -> art. 6º, I)
  function chaveBonita(c) {
    if (!c) return 'a lei inteira';
    return c.split('/').map((p) => {
      const [t, ...v] = p.split('-'); const x = v.join('-').replace(/~\d+$/, '');
      if (t === 'art') return 'art. ' + (/^[1-9]$/.test(x) ? x + 'º' : /^[1-9]-/.test(x) ? x.replace(/^(\d)/, '$1º') : x);
      if (t === 'par') return x === 'U' || x === 'u' ? 'parágrafo único' : '§ ' + (/^[1-9]$/.test(x) ? x + 'º' : x);
      if (t === 'inc' || t === 'ali') return x;
      if (t === 'ite') return 'item ' + x;
      if (t === 'cap') return 'Capítulo ' + x; if (t === 'tit') return 'Título ' + x; if (t === 'sec') return 'Seção ' + x; if (t === 'sub') return 'Subseção ' + x;
      return p;
    }).join(', ');
  }
  function refPonta(e) {
    const lei = porId[e.n]; if (!lei) return e.n;
    const no = e.c && ARV[e.n] ? ARV[e.n].nos[e.n + '::' + e.c] : null;
    return `${nomeCurto(lei)}${e.c ? ', ' + (no ? refDe(no) : chaveBonita(e.c)) : ''}`;
  }
  // abre no mapa os ramos até um artigo e mostra o artigo
  async function mostrarArtigo(n, c, op) {
    const A = await garantirArvore(n); if (!A) { abrirFicha(n, { centrar: true }); return; }
    st.artNorma.add(n); st.fechados.delete(n);
    let p = porId[n]; while (p) { st.fechados.delete(p.id); p = porId[p.pai]; }
    let alvo = c ? A.nos[n + '::' + c] : null;
    st.abertos.add(A.raiz);
    if (alvo) { let q = porId[alvo.pai]; while (q && sint(q)) { st.abertos.add(q.id); q = porId[q.pai]; } }
    if (st.vista !== 'mapa') st.vista = 'mapa';
    if (op && op.fecharLeitor) fecharLeitor();
    if (CEL()) { $('#ficha').hidden = true; $('#veu').hidden = true; }
    render();
    const ids = [alvo ? alvo.id : A.raiz].concat(op && op.junto ? op.junto : []);
    requestAnimationFrame(() => { enquadrarIds(ids.filter((i) => noPor[i])); if (alvo && noPor[alvo.id]) piscar(alvo.id); });
  }
  function piscar(id) { const no = noPor[id]; if (!no) return; no.piscar = true; render(); setTimeout(() => { no.piscar = false; }, 50); }
  async function mostrarArtigosDe(n, tudo) {
    const A = await garantirArvore(n); if (!A) return;
    const jaVisivel = !!noPor[A.raiz];
    st.artNorma.add(n); st.fechados.delete(n);
    let p = porId[n]; while (p) { st.fechados.delete(p.id); p = porId[p.pai]; }
    if (!tudo) Object.keys(A.nos).forEach((i) => st.abertos.delete(i));
    st.abertos.add(A.raiz);
    Object.values(A.nos).forEach((no) => {
      const temK = (A.filhos[no.id] || []).length > 0; if (!temK) return;
      if (tudo || no.k === 'tit' || no.k === 'sec') st.abertos.add(no.id);
    });
    if (st.vista !== 'mapa') st.vista = 'mapa';
    if (CEL()) { $('#ficha').hidden = true; $('#veu').hidden = true; }
    const primeiro = tudo ? A.ordem.find((i) => A.nos[i].k === 'art') : (A.filhos[A.raiz] || [])[0];
    if (jaVisivel) manterNo(A.raiz, () => {}); else { render(); requestAnimationFrame(() => centrarNo(primeiro && noPor[primeiro] ? primeiro : A.raiz)); }
  }
  function esconderArtigos(n) {
    st.artNorma.delete(n);
    const A = ARV[n]; if (A) Object.keys(A.nos).forEach((i) => st.abertos.delete(i));
    render();
  }
  // muda o mapa mantendo um nó no mesmo lugar da tela (não "pula")
  function manterNo(id, fn) {
    const a = noPor[id]; const sx = a ? a.x * vista.k + vista.x : null, sy = a ? a.y * vista.k + vista.y : null;
    fn(); render();
    const b = noPor[id]; if (a && b) { vista.x = sx - b.x * vista.k; vista.y = sy - b.y * vista.k; aplicarVista(); }
  }
  function abrirAbaixo(no, tudo) {
    const A = ARV[no.norma];
    manterNo(no.id, () => {
      st.abertos.add(no.id);
      if (tudo) { const pilha = [no.id]; while (pilha.length) { const i = pilha.pop(); const ks = A.filhos[i] || []; if (ks.length) { st.abertos.add(i); pilha.push(...ks); } } }
    });
  }
  function fecharAbaixo(no) {
    const A = ARV[no.norma];
    manterNo(no.id, () => { const pilha = [no.id]; while (pilha.length) { const i = pilha.pop(); st.abertos.delete(i); pilha.push(...(A.filhos[i] || [])); } });
  }

  // ---------- ligações entre artigos (as conferidas + as que a pessoa cria) ----------
  const todasLigArt = () => (D.ligacoes_artigos || []).map((x, i) => Object.assign({ oficial: true, idx: i }, x))
    .concat(EST.ligArt.map((x, i) => Object.assign({ minha: true, idx: i }, x)));
  const pontaEm = (e, n, c) => e.n === n && (c == null || e.c === c || (c && String(e.c || '').startsWith(c + '/')));
  const ligArtDe = (n, c) => todasLigArt().filter((l) => pontaEm(l.de, n, c) || pontaEm(l.para, n, c));
  function pontaVisivel(e) {
    const id = e.c ? e.n + '::' + e.c : e.n;
    if (noPor[id]) return noPor[id];
    let p = porId[id];
    while (p) { if (noPor[p.id]) return noPor[p.id]; p = porId[p.pai]; }
    return noPor[e.n] || null;
  }
  function desenharLigArt(gx, gr) {
    const porPar = {};
    todasLigArt().forEach((l) => {
      const a = pontaVisivel(l.de), b = pontaVisivel(l.para);
      if (!a || !b || a === b) return;
      if (!sint(a.n) && !sint(b.n)) return;
      const t = TR[l.tipo] || {}; const cor = l.minha ? '#DB2777' : (t.cor || '#64748B');
      const chave = [a.n.id, b.n.id].sort().join('|'); const i = porPar[chave] = (porPar[chave] || 0) + 1;
      const ax = a.x + a.w, ay = a.y, bx = b.x + b.w, by = b.y;
      const cx = Math.max(ax, bx) + 40 + Math.min(220, Math.abs(ay - by) * 0.2) + (i - 1) * 50;
      const p = sv('path', { d: `M${ax},${ay} C${cx},${ay} ${cx},${by} ${bx},${by}`, class: 'cruz art' + (l.minha ? ' minha' : ''), stroke: cor });
      p.setAttribute('marker-end', marcador(l.minha ? 'minha' : l.tipo, cor));
      gx.append(p);
      const lx = 0.125 * ax + 0.75 * cx + 0.125 * bx, ly = (ay + by) / 2;
      const txt = (l.minha ? 'minha · ' : '') + (ROT_CURTO[l.tipo] || l.tipo), w = txt.length * 6.6 + 16;
      const g = sv('g', { class: 'rotrel', transform: `translate(${lx - w / 2},${ly - 10})` });
      g.append(sv('rect', { width: w, height: 20, rx: 10, fill: '#fff', stroke: cor, 'stroke-width': 1.5 }), sv('text', { x: w / 2, y: 14, 'text-anchor': 'middle', fill: cor, 'font-size': 11.5 }, txt));
      gr.append(g);
    });
  }
  function apagarLigacao(idx) {
    EST.ligArt.splice(idx, 1); salvar(); fecharBalao(); render();
    if (st.sel && !$('#ficha').hidden && !st.painel) abrirFicha(st.sel, { semRender: true });
    else if (st.painel === 'estudo') abrirEstudos();
  }
  function linhaLig(l, daqui) {
    const t = TR[l.tipo] || { ida: l.tipo, volta: l.tipo, cor: '#64748B' };
    const ida = !daqui || (l.de.n === daqui.n && (daqui.c == null || pontaEm(l.de, daqui.n, daqui.c)));
    const [a, b] = ida ? [l.de, l.para] : [l.para, l.de];
    const verbo = ida ? t.ida : t.volta;
    return el('div', { class: 'relc la' + (l.minha ? ' minha' : ''), style: `--rc:${l.minha ? '#DB2777' : t.cor}` },
      el('div', { class: 'v' }, l.minha ? 'Minha ligação · ' : '', cap(verbo || l.tipo), l.data ? ` · ${dataBR(l.data)}` : ''),
      el('div', { class: 'par-art' },
        el('button', { class: 'ref', onclick: () => mostrarArtigo(a.n, a.c, { fecharLeitor: true, junto: [b.c ? b.n + '::' + b.c : b.n] }) }, refPonta(a)),
        el('span', { class: 'seta' }, ' → '),
        el('button', { class: 'ref', onclick: () => mostrarArtigo(b.n, b.c, { fecharLeitor: true, junto: [a.c ? a.n + '::' + a.c : a.n] }) }, refPonta(b))),
      l.texto ? el('div', { class: 'tx' }, l.texto) : null,
      l.nota ? el('div', { class: 'tx' }, '📝 ', l.nota) : null,
      l.porque ? el('details', { class: 'pq' }, el('summary', {}, 'Por que elas se ligam?'), el('p', {}, l.porque)) : null,
      el('div', { class: 'conf' }, l.minha ? `Criada por você em ${dataBR(l.em)} · fica só neste navegador ` : (l.fonte || ''),
        l.minha ? el('button', { class: 'apagar', onclick: () => apagarLigacao(l.idx) }, 'Apagar') : null));
  }

  // ---------- balão: o resumo ao tocar numa caixa do mapa ----------
  let ancora = null;
  function fecharBalao() { const b = $('#balao'); if (b) { b.hidden = true; b.classList.remove('form'); } ancora = null; }
  function abrirBalao(conteudo, no, classe) {
    ancora = no && no.n ? no.n.id : null;
    const b = $('#balao');
    b.className = 'balao' + (classe ? ' ' + classe : '');
    b.replaceChildren(el('button', { class: 'bx', 'aria-label': 'Fechar', onclick: fecharBalao }, '✕'), ...conteudo.flat(Infinity).filter(Boolean));
    b.hidden = false; b.scrollTop = 0;
    posicionarBalao();
  }
  function posicionarBalao() {
    const b = $('#balao'); if (!b || b.hidden) return;
    b.style.left = ''; b.style.top = '';
    if (CEL() || !ancora || !noPor[ancora] || st.vista !== 'mapa') {
      if (!CEL()) { b.style.left = Math.max(12, (window.innerWidth - b.offsetWidth) / 2) + 'px'; b.style.top = Math.max(12, (window.innerHeight - b.offsetHeight) / 2) + 'px'; }
      return;
    }
    const nn = noPor[ancora];
    const r = $('#mapa').getBoundingClientRect(), w = b.offsetWidth, h = b.offsetHeight;
    let x = r.left + vista.x + (nn.x + nn.w) * vista.k + 18;
    if (x + w > window.innerWidth - 10) x = r.left + vista.x + nn.x * vista.k - w - 14;
    let y = r.top + vista.y + (nn.y - nn.h / 2) * vista.k - 10;
    if (x < 10) {
      x = Math.max(10, Math.min(window.innerWidth - w - 10, r.left + vista.x + nn.x * vista.k));
      const abaixo = r.top + vista.y + (nn.y + nn.h / 2) * vista.k + 12, acima = r.top + vista.y + (nn.y - nn.h / 2) * vista.k - h - 12;
      y = abaixo + h < window.innerHeight - 10 ? abaixo : acima > 10 ? acima : y;
    }
    y = Math.max(10, Math.min(window.innerHeight - h - 10, y));
    b.style.left = x + 'px'; b.style.top = y + 'px';
  }
  const botao = (txt, fn, cls) => el('button', { class: 'bb' + (cls ? ' ' + cls : ''), onclick: (e) => { e.stopPropagation(); fn(); } }, txt);
  function balaoNorma(n) {
    const meta = D.textos && D.textos[n.id];
    const nl = relDe(n.id).length, la = ligArtDe(n.id).length;
    const uf = (n.uf || []).filter((u) => u !== 'BR');
    const um = ultimaMudanca(n);
    const mostrando = st.artNorma.has(n.id);
    abrirBalao([
      el('div', { class: 'bn-num', style: `--cor:${revogada(n) ? COR_REV : corTema(n)}` }, `${n.tipo} nº ${n.numero}`),
      el('h4', {}, n.apelido),
      el('div', { class: 'bn-pills' },
        el('span', { class: 'pill' }, '📅 ' + dataBR(n.data)),
        el('span', { class: 'pill ' + (revogada(n) ? 'rev' : n.situacao === 'vigente-alterada' ? 'alt' : 'vig') }, rotuloSituacao(n)),
        el('span', { class: 'pill' }, uf.length ? uf.map((u) => UFS[u] || u).join(', ') : 'Federal')),
      el('p', { class: 'resumo' }, el('b', {}, 'Em poucas palavras: '), n.resumo || n.ementa),
      revogada(n) && n.revogada_por ? el('p', { class: 'conf' }, `Revogada em ${dataBR(n.revogada_por.data)} por ${n.revogada_por.texto || ''}`) : null,
      um && um > n.data && !revogada(n) ? el('p', { class: 'conf' }, `Última mudança conhecida: ${dataBR(um)}`) : null,
      el('p', { class: 'conf' }, [meta ? `${meta.artigos} artigos no texto` : 'Texto completo ainda não copiado para o site', nl ? ` · ${nl} ${nl === 1 ? 'lei ligada' : 'leis ligadas'}` : '', la ? ` · ${la} ${la === 1 ? 'ligação' : 'ligações'} entre artigos` : ''].join('')),
      el('div', { class: 'bn-acoes' },
        meta ? botao('📖 Ler artigo por artigo', () => { fecharBalao(); HIST_LT.length = 0; abrirLeitor(n.id); }, 'pri') : null,
        botao(meta ? 'Ficha da lei' : 'Abrir a ficha', () => { fecharBalao(); abrirFicha(n.id, { enquadrar: 'se-precisar' }); }, meta ? '' : 'pri'),
        meta ? botao(mostrando ? '📜 Esconder os artigos do mapa' : '📜 Mostrar os artigos no mapa', () => { fecharBalao(); mostrando ? esconderArtigos(n.id) : mostrarArtigosDe(n.id, false); }) : null,
        meta ? botao('⤢ Abrir todas as subdivisões no mapa', () => { fecharBalao(); mostrarArtigosDe(n.id, true); }) : null,
        el('a', { class: 'bb', href: n.link, target: '_blank', rel: 'noopener' }, 'Texto oficial ↗')),
      el('p', { class: 'nota-res' }, D.resumo_nota || '')
    ], noPor[n.id]);
  }
  function contarKids(A, id) {
    const c = {}; (A.filhos[id] || []).forEach((k) => { const x = A.nos[k]; c[x.k] = (c[x.k] || 0) + 1; });
    const nomes = { art: ['artigo', 'artigos'], par: ['parágrafo', 'parágrafos'], inc: ['inciso', 'incisos'], ali: ['alínea', 'alíneas'], ite: ['item', 'itens'], pena: ['pena', 'penas'], txt: ['trecho', 'trechos'], tit: ['agrupamento', 'agrupamentos'], sec: ['seção', 'seções'] };
    return Object.entries(c).map(([k, v]) => `${v} ${nomes[k] ? nomes[k][v === 1 ? 0 : 1] : k}`).join(', ');
  }
  function balaoArt(no) {
    const n = no.n, lei = porId[n.norma], A = ARV[n.norma];
    (D.estrutura ? D.estrutura.itens : []).forEach((x) => { EXPL[x.id] = x; });
    const temK = (A.filhos[n.id] || []).length > 0;
    if (n.tipoNo === 'texto') {
      abrirBalao([el('div', { class: 'bn-num', style: `--cor:${corTema(lei)}` }, nomeCurto(lei)), el('h4', {}, 'Texto da lei no mapa'),
        el('p', { class: 'conf' }, `${A.arts} artigos · ${A.ordem.length} partes ao todo (artigos, parágrafos, incisos, alíneas...)`),
        el('div', { class: 'bn-acoes' },
          botao('Mostrar só os artigos', () => { fecharBalao(); mostrarArtigosDe(lei.id, false); }, 'pri'),
          botao('⤢ Abrir todas as subdivisões', () => { fecharBalao(); mostrarArtigosDe(lei.id, true); }),
          botao('Recolher tudo', () => { fecharBalao(); fecharAbaixo(n); }),
          botao('Esconder os artigos do mapa', () => { fecharBalao(); esconderArtigos(lei.id); }))], no);
      return;
    }
    const grupo = n.k === 'tit' || n.k === 'sec';
    const e = EXPL[chaveExpl[n.k] || n.k];
    const tp = el('button', { class: 'tp ' + n.k, style: 'display:inline-block' }, e ? e.curto : KNOME[n.k]);
    if (e) ligarDica(tp, (x) => explicar(x, n.k));
    const ligs = grupo ? [] : ligArtDe(lei.id, n.chave);
    const meu = { n: lei.id, c: n.chave };
    abrirBalao([
      el('div', { class: 'bn-num', style: `--cor:${corTema(lei)}` }, `${nomeCurto(lei)} · ${dataBR(lei.data)}`),
      el('h4', {}, tp, ' ', grupo ? n.r : refDe(n)),
      el('div', { class: 'bn-txt' }, grupo ? n.x : textoRico(n.x, (TEXTOS[lei.id] && TEXTOS[lei.id].definicoes) || [], '')),
      n.notas && n.notas.length ? el('div', { class: 'nt' }, n.notas.join(' · ')) : null,
      e && !grupo ? el('p', { class: 'conf' }, el('b', {}, `O que é ${e.nome.toLowerCase()}: `), e.expl) : null,
      temK ? el('p', { class: 'conf' }, 'Dentro: ' + contarKids(A, n.id)) : null,
      ligs.length ? [el('h5', {}, `Ligações (${ligs.length})`), ligs.map((l) => linhaLig(l, meu))] : null,
      el('div', { class: 'bn-acoes' },
        temK ? botao(st.abertos.has(n.id) ? 'Recolher' : 'Abrir as subdivisões', () => { fecharBalao(); st.abertos.has(n.id) ? fecharAbaixo(n) : abrirAbaixo(n, false); }, 'pri') : null,
        temK ? botao('⤢ Abrir tudo abaixo', () => { fecharBalao(); abrirAbaixo(n, true); }) : null,
        grupo ? null : botao('🔗 Ligar a outro artigo', () => iniciarLigacao(meu)),
        botao('📖 Ver no texto', () => { fecharBalao(); abrirLeitor(lei.id, null, n.bi); }))
    ], no);
  }

  // ---------- criar uma ligação ----------
  function iniciarLigacao(origem) {
    st.ligando = origem;
    if (!$('#leitor').hidden || st.vista !== 'mapa' || CEL()) { formLigacao(origem, null); return; }
    fecharBalao();
    const b = $('#ligbar');
    b.replaceChildren(el('span', {}, '🔗 Ligando ', el('b', {}, refPonta(origem)), '. Toque no artigo de destino no mapa (abra os artigos da outra lei) ou '),
      el('button', { onclick: () => formLigacao(origem, null) }, 'escolha da lista'),
      el('button', { class: 'cancel', onclick: cancelarLigacao }, 'Cancelar'));
    b.hidden = false;
  }
  function cancelarLigacao() { st.ligando = null; $('#ligbar').hidden = true; fecharBalao(); }
  function seletorPonta(rotulo, ponta) {
    const selN = el('select', { 'aria-label': rotulo + ': lei' });
    const ord = D.normas.slice().sort((a, b) => (D.textos[b.id] ? 1 : 0) - (D.textos[a.id] ? 1 : 0) || nomeCurto(a).localeCompare(nomeCurto(b), 'pt'));
    ord.forEach((m) => selN.append(el('option', { value: m.id }, `${nomeCurto(m)} · ${cortar(m.apelido, 40)}${D.textos[m.id] ? '' : ' (sem texto)'}`)));
    const selA = el('select', { 'aria-label': rotulo + ': artigo' });
    const busca = el('input', { type: 'search', placeholder: 'Filtrar: 4, II, nascente…', 'aria-label': rotulo + ': filtrar artigos' });
    async function encher() {
      const id = selN.value; selA.replaceChildren(el('option', { value: '' }, 'A lei inteira'));
      const A = await garantirArvore(id); if (!A || selN.value !== id) return;
      const q = semAcento(busca.value.trim());
      A.ordem.forEach((i) => {
        const no = A.nos[i]; if (no.k === 'txt') return;
        const rot = (no.k === 'tit' || no.k === 'sec') ? `▸ ${no.r}${no.x ? ' · ' + cortar(no.x, 40) : ''}` : `${refDe(no)} · ${cortar(no.x, 56)}`;
        if (q && !semAcento(rot).includes(q)) return;
        selA.append(el('option', { value: no.chave }, rot));
      });
      if (ponta && ponta.n === id && ponta.c) selA.value = ponta.c;
    }
    selN.addEventListener('change', () => { ponta = null; encher(); });
    let tb; busca.addEventListener('input', () => { clearTimeout(tb); tb = setTimeout(encher, 200); });
    if (ponta) selN.value = ponta.n;
    encher();
    return { el: el('fieldset', { class: 'fs' }, el('legend', {}, rotulo), selN, busca, selA), valor: () => ({ n: selN.value, c: selA.value || '' }) };
  }
  function formLigacao(origem, destino) {
    const A1 = seletorPonta('De', origem), A2 = seletorPonta('Para', destino || (origem ? { n: origem.n, c: '' } : null));
    const tipo = el('select', { 'aria-label': 'Tipo de ligação' }, Object.values(TR).map((t) => el('option', { value: t.id }, `${t.nome} (${t.ida})`)));
    tipo.value = TR.remete ? 'remete' : Object.keys(TR)[0];
    const nota = el('textarea', { rows: 2, placeholder: 'Por que se ligam? Ex.: o art. 4º define a faixa de APP que o art. 61-A permite manter em área consolidada.', 'aria-label': 'Anotação' });
    const msg = el('div', { class: 'aviso', hidden: true });
    abrirBalao([
      el('h4', {}, '🔗 Nova ligação entre artigos'),
      el('p', { class: 'conf' }, 'Escolha os dois lados. Pode ser artigo, parágrafo, inciso, alínea ou a lei inteira. Fica salva só neste navegador.'),
      A1.el, A2.el,
      el('label', { class: 'lb' }, 'Tipo ', tipo), nota, msg,
      el('div', { class: 'bn-acoes' },
        botao('Salvar ligação', () => {
          const de = A1.valor(), para = A2.valor();
          if (de.n === para.n && de.c === para.c) { msg.hidden = false; msg.textContent = 'Os dois lados são iguais. Escolha outro destino.'; return; }
          EST.ligArt.push({ de, para, tipo: tipo.value, nota: nota.value.trim(), em: hojeISO() }); salvar();
          st.ligando = null; $('#ligbar').hidden = true; fecharBalao();
          if (!$('#leitor').hidden) fecharLeitor();
          mostrarArtigo(de.n, de.c, { junto: [para.c ? para.n + '::' + para.c : para.n] }).then(() => mostrarArtigo(para.n, para.c, { junto: [de.c ? de.n + '::' + de.c : de.n] }));
          atualizarContador();
        }, 'pri'),
        botao('Cancelar', cancelarLigacao))
    ], null, 'form');
  }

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

  // ---------- vista em rede (mapa neural): grupos por tema, linhas suaves, painel com as ligações ----------
  // Ideias tiradas de grafos bem resolvidos (Obsidian, InfraNodus, Smart Cluster Graph): fundo escuro e calmo,
  // cor = grupo, grupos separados com um halo, linhas neutras que só ganham cor ao focar, nomes que aparecem com o zoom.
  const PAL = {
    escuro: { fundo: '#0E1A1D', grade: 'rgba(255,255,255,.035)', linha: 'rgba(170,196,200,.16)', linhaApag: 'rgba(170,196,200,.04)', texto: '#E7EFEE', contorno: 'rgba(14,26,29,.9)', anel: '#0E1A1D', rev: '#A08A73', revFundo: '#2A2621', sel: '#FFFFFF' },
    claro: { fundo: '#FBF9F4', grade: 'rgba(16,41,44,.05)', linha: 'rgba(60,80,85,.18)', linhaApag: 'rgba(60,80,85,.05)', texto: '#10292C', contorno: 'rgba(251,249,244,.95)', anel: '#FFFFFF', rev: '#8A6F55', revFundo: '#EFE6D8', sel: '#0B3439' }
  };
  const REDE = { nos: [], arestas: [], porId: {}, viz: {}, k: 1, x: 0, y: 0, alpha: 0, raf: 0, hover: null, chave: '', pronta: false, w: 0, h: 0,
    ancoras: {}, isolar: null, cam: null, focoDesde: 0, mouse: null, tema: 'escuro',
    opc: { leis: true, arts: true, arvore: false, nomes: true } };
  try { const t = localStorage.getItem('geohorus-leis-rede-tema'); if (t && PAL[t]) REDE.tema = t; } catch (e) { /* sem armazenamento */ }
  const P = () => PAL[REDE.tema];
  const redeCanvas = () => $('#redeCanvas');
  const corNo = (n) => (n.tipoNo === 'tema' ? (TEMA[n.tema] || {}).cor : corTema(n)) || '#64748B';
  function chaveRede() { return [st.tema, st.esfera, st.uf, st.antigas, REDE.opc.arvore, REDE.opc.leis, REDE.opc.arts, EST.ligArt.length, REDE.isolar].join('|'); }

  function montarRede() {
    const antes = REDE.porId, nos = [], porN = {};
    let vis = D.normas.filter(visivel);
    // modo "isolar": só a lei escolhida e as vizinhas diretas
    if (REDE.isolar && porId[REDE.isolar]) {
      const ok = new Set([REDE.isolar]);
      REL.forEach((r) => { if (r.de === REDE.isolar) ok.add(r.para); if (r.para === REDE.isolar) ok.add(r.de); });
      todasLigArt().forEach((l) => { if (l.de.n === REDE.isolar) ok.add(l.para.n); if (l.para.n === REDE.isolar) ok.add(l.de.n); });
      vis = D.normas.filter((n) => ok.has(n.id));
    }
    // âncoras dos grupos (temas) num círculo; cada lei é puxada para o seu grupo
    const temas = D.temas.filter((t) => vis.some((n) => n.tema === t.id));
    const R = REDE.isolar ? 0 : 120 + 30 * temas.length;
    REDE.ancoras = {};
    temas.forEach((t, i) => { const a = -Math.PI / 2 + i * 2 * Math.PI / temas.length; REDE.ancoras[t.id] = { x: Math.cos(a) * R, y: Math.sin(a) * R, t }; });
    vis.forEach((n) => {
      const o = antes[n.id], an = REDE.ancoras[n.tema] || { x: 0, y: 0 };
      const a = { id: n.id, n, x: o ? o.x : an.x + (Math.random() - 0.5) * 90, y: o ? o.y : an.y + (Math.random() - 0.5) * 90, vx: 0, vy: 0, grau: 0, fixo: false, luz: o ? o.luz : 0 };
      nos.push(a); porN[n.id] = a;
    });
    const arestas = [], viz = {};
    const liga = (a, b, e) => {
      if (!porN[a] || !porN[b] || a === b) return;
      e.a = porN[a]; e.b = porN[b]; arestas.push(e);
      if (e.a.n.tema !== e.b.n.tema && !REDE.isolar) { e.forca *= 0.25; e.comp *= 1.6; }
      (viz[a] = viz[a] || new Set()).add(b); (viz[b] = viz[b] || new Set()).add(a);
      const p = e.tipo === 'arvore' ? 0.5 : 1; e.a.grau += p; e.b.grau += p;
    };
    if (REDE.opc.leis) {
      const vistos = {};
      REL.forEach((r) => {
        if (r.base) return;
        const k = [r.de, r.para].sort().join('>');
        if (vistos[k]) { vistos[k].rels.push(r); return; }
        const e = { tipo: 'rel', rels: [r], de: r.de, comp: 95, forca: 0.12 };
        vistos[k] = e; liga(r.de, r.para, e);
      });
    }
    if (REDE.opc.arts) {
      const pares = {};
      todasLigArt().forEach((l) => {
        if (l.de.n === l.para.n) return;
        const k = l.de.n + '>' + l.para.n;
        const p = pares[k] = pares[k] || { tipo: 'art', de: l.de.n, para: l.para.n, qt: 0, minha: false, comp: 100, forca: 0.12 };
        p.qt++; if (l.minha) p.minha = true;
      });
      Object.values(pares).forEach((p) => liga(p.de, p.para, p));
    }
    if (REDE.opc.arvore) nos.forEach((no) => {
      let p = porId[no.n.pai];
      while (p && p.tipoNo === 'norma' && !porN[p.id]) p = porId[p.pai];
      if (p && porN[p.id] && !(viz[no.id] && viz[no.id].has(p.id))) liga(no.id, p.id, { tipo: 'arvore', comp: 70, forca: 0.2 });
    });
    nos.forEach((no) => { no.r = Math.min(22, 6 + Math.sqrt(no.grau) * 2.7); });
    if (REDE.isolar && porN[REDE.isolar]) { const c = porN[REDE.isolar]; c.x = 0; c.y = 0; c.r = Math.max(c.r, 14); arestas.forEach((e) => { e.comp = 150; e.forca = 0.2; }); }
    REDE.nos = nos; REDE.arestas = arestas; REDE.porId = porN; REDE.viz = viz;
  }
  function passoRede() {
    const N = REDE.nos, A = REDE.alpha, n = N.length, iso = REDE.isolar;
    for (let i = 0; i < n; i++) {
      const a = N[i];
      for (let j = i + 1; j < n; j++) {
        const b = N[j];
        let dx = b.x - a.x, dy = b.y - a.y, d2 = dx * dx + dy * dy;
        if (d2 > 250000) continue;
        if (d2 < 1) { dx = Math.random() - 0.5; dy = Math.random() - 0.5; d2 = 1; }
        const d = Math.sqrt(d2), f = (a.n.tema === b.n.tema ? 900 : 1800) * A / d2;
        const fx = dx / d * f, fy = dy / d * f;
        a.vx -= fx; a.vy -= fy; b.vx += fx; b.vy += fy;
        const min = a.r + b.r + 12;
        if (d < min) { const s = (min - d) / d * 0.5; a.x -= dx * s; a.y -= dy * s; b.x += dx * s; b.y += dy * s; }
      }
    }
    REDE.arestas.forEach((e) => {
      const dx = e.b.x - e.a.x, dy = e.b.y - e.a.y, d = Math.sqrt(dx * dx + dy * dy) || 1;
      const f = (d - e.comp) / d * e.forca * A;
      e.a.vx += dx * f; e.a.vy += dy * f; e.b.vx -= dx * f; e.b.vy -= dy * f;
    });
    N.forEach((no) => {
      if (no.fixo || (iso && no.id === iso)) { no.vx = no.vy = 0; if (iso && no.id === iso && !no.fixo) { no.x = 0; no.y = 0; } return; }
      const an = !iso && REDE.ancoras[no.n.tema];
      const ax = an ? an.x : 0, ay = an ? an.y : 0, g = an ? 0.11 : 0.02;
      no.vx += (ax - no.x) * g * A; no.vy += (ay - no.y) * g * A;
      no.vx *= 0.58; no.vy *= 0.58;
      no.x += Math.max(-30, Math.min(30, no.vx)); no.y += Math.max(-30, Math.min(30, no.vy));
    });
    REDE.alpha *= 0.978;
  }
  // um laço só: física, câmera suave, brilho que acende e apaga, pulsos nas linhas em foco
  function animarRede() {
    if (REDE.raf) return;
    const laco = (t) => {
      REDE.raf = 0;
      if (st.vista !== 'rede') return;
      let mexe = false;
      if (REDE.alpha > 0.004) { passoRede(); mexe = true; } else if (REDE.ajustar) { REDE.ajustar = false; ajustarRede(); }
      if (REDE.cam) {
        const c = REDE.cam, u = Math.max(0, Math.min(1, (t - c.t0) / c.dur)), e = 1 - Math.pow(1 - u, 3);
        REDE.k = Math.max(0.05, c.k0 + (c.k1 - c.k0) * e); REDE.x = c.x0 + (c.x1 - c.x0) * e; REDE.y = c.y0 + (c.y1 - c.y0) * e;
        if (u >= 1) REDE.cam = null; mexe = true;
      }
      const foco = emFoco();
      REDE.nos.forEach((no) => {
        const alvo = !foco || no.id === foco.id || foco.viz.has(no.id) ? 1 : 0.12;
        if (Math.abs(no.luz - alvo) > 0.01) { no.luz += (alvo - no.luz) * 0.22; mexe = true; } else no.luz = alvo;
      });
      const pulsando = foco && t - REDE.focoDesde < 9000;
      desenharRede(t);
      if (mexe || pulsando) REDE.raf = requestAnimationFrame(laco);
    };
    REDE.raf = requestAnimationFrame(laco);
  }
  function aquecer(a) { REDE.alpha = Math.max(REDE.alpha, a); animarRede(); }
  function tamanhoRede() {
    const c = redeCanvas(), box = $('#rede').getBoundingClientRect(), dpr = window.devicePixelRatio || 1;
    if (!box.width) return false;
    if (REDE.w !== box.width || REDE.h !== box.height) {
      const cx = REDE.w ? (REDE.x - REDE.w / 2) : 0, cy = REDE.h ? (REDE.y - REDE.h / 2) : 0;
      REDE.w = box.width; REDE.h = box.height;
      c.width = Math.round(box.width * dpr); c.height = Math.round(box.height * dpr);
      c.style.width = box.width + 'px'; c.style.height = box.height + 'px';
      REDE.x = REDE.w / 2 + cx; REDE.y = REDE.h / 2 + cy;
    }
    return true;
  }
  function camera(k, x, y, dur) {
    REDE.cam = { t0: performance.now(), dur: dur || 550, k0: REDE.k, x0: REDE.x, y0: REDE.y, k1: k, x1: x, y1: y };
    animarRede();
  }
  function areaLivre() {
    // o painel da lei cobre a direita (no computador) ou a parte de baixo (no celular)
    const pn = $('#rdPainel'), aberto = pn && !pn.hidden;
    return { l: 0, t: 0, r: REDE.w - (aberto && !CEL() ? pn.offsetWidth + 24 : 0), b: REDE.h - (aberto && CEL() ? pn.offsetHeight : 0) };
  }
  function enquadrarRede(ids, suave) {
    const nos = ids ? ids.map((i) => REDE.porId[i]).filter(Boolean) : REDE.nos;
    if (!nos.length || !tamanhoRede()) return;
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    nos.forEach((n) => { x0 = Math.min(x0, n.x - n.r); x1 = Math.max(x1, n.x + n.r); y0 = Math.min(y0, n.y - n.r); y1 = Math.max(y1, n.y + n.r); });
    if (!ids && REDE.halos && !REDE.isolar) REDE.halos.forEach((h) => { y0 = Math.min(y0, h.y - h.r); x0 = Math.min(x0, h.x - h.r * 0.7); x1 = Math.max(x1, h.x + h.r * 0.7); });
    const A = areaLivre(), pad = CEL() ? 28 : 60, W = A.r - A.l, H = A.b - A.t;
    const k = Math.max(0.2, Math.min(ids ? 1.5 : REDE.isolar ? 2 : 1.4, (W - 2 * pad) / Math.max(1, x1 - x0), (H - 2 * pad) / Math.max(1, y1 - y0)));
    const x = A.l + W / 2 - (x0 + x1) / 2 * k, y = A.t + H / 2 - (y0 + y1) / 2 * k;
    if (suave) camera(k, x, y); else { REDE.k = k; REDE.x = x; REDE.y = y; desenharRede(); }
  }
  function ajustarRede() {
    if (REDE.isolar) { enquadrarRede(null, true); return; }
    const ids = temFiltroDestaque() ? D.normas.filter((n) => visivel(n) && achado(n)).map((n) => n.id) : [];
    enquadrarRede(ids.length ? ids : null, true);
  }
  function renderRede() {
    if (!tamanhoRede()) { requestAnimationFrame(renderRede); return; }
    $('#rede').dataset.tema = REDE.tema;
    const ch = chaveRede();
    if (ch !== REDE.chave) {
      const primeira = !REDE.pronta;
      REDE.chave = ch; montarRede();
      if (primeira) { REDE.alpha = 1; for (let i = 0; i < 300; i++) passoRede(); REDE.pronta = true; enquadrarRede(); REDE.ajustar = true; }
      else if (REDE.isolar) { REDE.alpha = 0.8; for (let i = 0; i < 220; i++) passoRede(); REDE.ajustar = false; aquecer(0.05); enquadrarRede(null, true); }
      else { aquecer(0.7); REDE.ajustar = true; }
    }
    const nl = REDE.arestas.filter((e) => e.tipo !== 'arvore').length;
    $('#redeInfo').textContent = `${REDE.nos.length} normas · ${nl} ligações`;
    if (st.sel && REDE.porId[st.sel]) painelRede(st.sel); else fecharPainelRede();
    desenharLegendaRede();
    desenharRede(); animarRede();
  }
  function emFoco() {
    const f = REDE.hover || (st.sel && REDE.porId[st.sel] ? st.sel : null);
    return f ? { id: f, viz: REDE.viz[f] || new Set() } : null;
  }
  const corAresta = (e) => (e.tipo === 'art' ? (e.minha ? '#F472B6' : '#A78BFA') : e.tipo === 'arvore' ? '#94A3A0' : (TR[e.rels[0].tipo] || {}).cor || '#94A3B8');
  function curva(e) {
    const dx = e.b.x - e.a.x, dy = e.b.y - e.a.y;
    return { cx: (e.a.x + e.b.x) / 2 - dy * 0.15, cy: (e.a.y + e.b.y) / 2 + dx * 0.15 };
  }
  function pontoCurva(e, c, u, inv) {
    const a = inv ? e.b : e.a, b = inv ? e.a : e.b, v = 1 - u;
    return { x: v * v * a.x + 2 * v * u * c.cx + u * u * b.x, y: v * v * a.y + 2 * v * u * c.cy + u * u * b.y };
  }
  function desenharRede(t) {
    const c = redeCanvas(); if (!c || !REDE.w) return;
    t = t || performance.now();
    const g = c.getContext('2d'), dpr = window.devicePixelRatio || 1, k = REDE.k, pal = P();
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.fillStyle = pal.fundo; g.fillRect(0, 0, REDE.w, REDE.h);
    const foco = emFoco(), achou = temFiltroDestaque() ? new Set(D.normas.filter((n) => visivel(n) && achado(n)).map((n) => n.id)) : null;
    g.save(); g.translate(REDE.x, REDE.y); g.scale(k, k);
    // halos dos grupos
    if (REDE.isolar) REDE.halos = null;
    else {
      const grupos = {};
      REDE.nos.forEach((no) => { (grupos[no.n.tema] = grupos[no.n.tema] || []).push(no); });
      REDE.halos = [];
      Object.entries(grupos).forEach(([tm, ns]) => {
        let sx = 0, sy = 0; ns.forEach((n) => { sx += n.x; sy += n.y; }); sx /= ns.length; sy /= ns.length;
        const ds = ns.map((n) => Math.hypot(n.x - sx, n.y - sy) + n.r).sort((a, b) => a - b);
        const r = Math.max(50, ds[Math.floor((ds.length - 1) * 0.85)] + 28);
        const cor = (TEMA[tm] || {}).cor || '#64748B';
        const gr = g.createRadialGradient(sx, sy, r * 0.2, sx, sy, r);
        gr.addColorStop(0, cor + (REDE.tema === 'escuro' ? '30' : '1C')); gr.addColorStop(1, cor + '00');
        g.globalAlpha = (foco ? 0.45 : 1) * (pintandoEstudo() ? 0.45 : 1); g.fillStyle = gr; g.beginPath(); g.arc(sx, sy, Math.max(0, r), 0, 6.2832); g.fill();
        const pgT = progressoTema(tm);
        if (pgT.total && pgT.pct === 100) { g.globalAlpha = foco ? 0.5 : 0.95; g.setLineDash([]); g.lineWidth = 2.5 / Math.sqrt(k); g.strokeStyle = REDE.tema === 'escuro' ? '#FFE08A' : '#C99A00'; g.beginPath(); g.arc(sx, sy, Math.max(0, r * 0.92), 0, 6.2832); g.stroke(); }
        REDE.halos.push({ tm, x: sx, y: sy, r, cor });
      });
    }
    // linhas
    const ord = { arvore: 0, art: 1, rel: 2 };
    const emF = (e) => foco && (e.a.id === foco.id || e.b.id === foco.id);
    REDE.arestas.slice().sort((p, q) => (emF(p) - emF(q)) || (ord[p.tipo] - ord[q.tipo])).forEach((e) => {
      const toca = emF(e), apag = (foco && !toca) || (achou && !(achou.has(e.a.id) || achou.has(e.b.id)));
      const cv = curva(e);
      g.beginPath(); g.moveTo(e.a.x, e.a.y); g.quadraticCurveTo(cv.cx, cv.cy, e.b.x, e.b.y);
      g.setLineDash(e.tipo === 'art' ? [4 / k, 4 / k] : []);
      if (toca) {
        g.globalAlpha = 0.95; g.strokeStyle = corAresta(e); g.lineWidth = (e.tipo === 'art' ? 1.6 + Math.min(2.5, Math.log2(1 + e.qt)) : 2.2) / Math.sqrt(k);
      } else {
        g.globalAlpha = 1; g.strokeStyle = apag ? pal.linhaApag : pal.linha; g.lineWidth = (e.tipo === 'art' ? 1.1 : 1.2) / Math.sqrt(k);
      }
      g.stroke(); g.setLineDash([]);
      if (toca) {
        // seta no fim e pulsos andando na direção da ligação
        const inv = e.tipo === 'rel' ? e.rels[0].para === e.a.id : e.tipo === 'art' ? e.para === e.a.id : false;
        const alvo = inv ? e.a : e.b, p1 = pontoCurva(e, cv, 0.96, inv), ang = Math.atan2(alvo.y - p1.y, alvo.x - p1.x);
        const tx = alvo.x - Math.cos(ang) * (alvo.r + 2), ty = alvo.y - Math.sin(ang) * (alvo.r + 2), s = 7 / Math.sqrt(k);
        g.fillStyle = corAresta(e); g.beginPath(); g.moveTo(tx, ty); g.lineTo(tx - Math.cos(ang - 0.45) * s, ty - Math.sin(ang - 0.45) * s); g.lineTo(tx - Math.cos(ang + 0.45) * s, ty - Math.sin(ang + 0.45) * s); g.fill();
        if (t - REDE.focoDesde < 9000) {
          const u = ((t / 1600) + (e.a.x * 0.013 % 1) + 1) % 1, p = pontoCurva(e, cv, u, inv);
          g.globalAlpha = 0.9 * Math.sin(u * Math.PI); g.beginPath(); g.arc(p.x, p.y, Math.max(0, 2.6 / Math.sqrt(k)), 0, 6.2832); g.fill();
        }
      }
    });
    // bolinhas
    REDE.nos.forEach((no) => {
      const n = no.n, rev = revogada(n), cor = pintandoEstudo() ? corEstudo(n) : rev ? pal.rev : corNo(n), sel = no.id === st.sel, hov = no.id === REDE.hover;
      const apagAchou = achou && !achou.has(no.id);
      g.globalAlpha = Math.max(0.08, no.luz * (apagAchou ? 0.25 : 1));
      if ((sel || hov || (foco && no.luz > 0.9)) && REDE.tema === 'escuro') { g.shadowColor = cor; g.shadowBlur = (sel || hov ? 22 : 10); }
      g.beginPath(); g.arc(no.x, no.y, Math.max(0, no.r), 0, 6.2832);
      if (rev) { g.fillStyle = pal.revFundo; g.fill(); g.setLineDash([3, 2]); g.lineWidth = 1.8; g.strokeStyle = cor; g.stroke(); g.setLineDash([]); }
      else if (n.esfera !== 'federal') { g.fillStyle = pal.anel; g.fill(); g.lineWidth = Math.max(2.4, no.r * 0.45); g.strokeStyle = cor; g.stroke(); }
      else { g.fillStyle = cor; g.fill(); }
      g.shadowBlur = 0;
      if (sel || hov || (achou && achou.has(no.id))) { g.beginPath(); g.arc(no.x, no.y, Math.max(0, no.r + 4.5 / k + 1.5), 0, 6.2832); g.lineWidth = 1.8 / k; g.strokeStyle = sel ? pal.sel : '#F59E0B'; g.stroke(); }
    });
    g.restore(); g.globalAlpha = 1;
    // nomes dos grupos
    const fonte = 'system-ui, -apple-system, Segoe UI, sans-serif';
    const algumEstudo = Object.keys(EST.lidas).length + Object.keys(EST.ent).length > 0;
    // nomes dos temas: calculados antes (para os nomes das leis desviarem deles) e desenhados por cima, no fim
    const ocup = [], rotTemas = [], fonteTema = `700 ${CEL() ? 11 : 12}px ${fonte}`;
    if (REDE.halos && !REDE.isolar) {
      g.font = fonteTema;
      REDE.halos.forEach((h) => {
        const sx = REDE.x + h.x * k, sy = REDE.y + (h.y - h.r) * k + 14;
        let cor = REDE.tema === 'escuro' ? clarear(h.cor) : h.cor;
        const pg = algumEstudo ? progressoTema(h.tm) : null;
        const tx = (TEMA[h.tm] ? TEMA[h.tm].nome.toUpperCase() : h.tm) + (pg && pg.pct ? ` · ${pg.pct}%` + (pg.selo ? ' ★' : '') : ''), tw = g.measureText(tx).width;
        if (pg && pg.pct === 100) cor = REDE.tema === 'escuro' ? '#FFE08A' : '#8A6200';
        const x = Math.max(tw / 2 + 6, Math.min(REDE.w - tw / 2 - 6, sx));
        rotTemas.push({ tx, x, y: sy, cor });
        if (!foco) ocup.push([x - tw / 2 - 4, sy - 16, x + tw / 2 + 4, sy + 3]);
      });
    }
    // nomes das leis: os mais importantes primeiro, sem encavalar
    const perto = (no) => foco && (no.id === foco.id || foco.viz.has(no.id));
    const prio = (no) => (foco && no.id === foco.id ? 1e6 : 0) + (perto(no) ? 1e5 : 0) + (achou && achou.has(no.id) ? 1e4 : 0) + no.grau;
    g.textAlign = 'center'; g.textBaseline = 'top';
    REDE.nos.slice().sort((a, b) => prio(b) - prio(a)).forEach((no) => {
      const pp = perto(no);
      if (!pp) {
        if (!REDE.opc.nomes || foco) return;
        if (achou && !achou.has(no.id)) return;
        if (!(achou || k >= 1.15 || no.grau >= (k >= 0.8 ? 3 : 6))) return;
      }
      const sx = REDE.x + no.x * k, sy = REDE.y + (no.y + no.r) * k + 4;
      if (sx < -120 || sx > REDE.w + 120 || sy < -20 || sy > REDE.h + 20) return;
      const forte = foco && no.id === foco.id;
      g.font = `${forte ? 700 : 600} ${forte ? 13 : 11.5}px ${fonte}`;
      const txt = nomeCurtoRede(no.n), w = g.measureText(txt).width;
      const r = [sx - w / 2 - 3, sy - 1, sx + w / 2 + 3, sy + 15];
      if (!forte && ocup.some((o) => r[0] < o[2] && r[2] > o[0] && r[1] < o[3] && r[3] > o[1])) return;
      ocup.push(r);
      g.globalAlpha = 1; g.lineJoin = 'round'; g.lineWidth = 4; g.strokeStyle = pal.contorno; g.strokeText(txt, sx, sy);
      g.fillStyle = pal.texto; g.fillText(txt, sx, sy);
    });
    g.textAlign = 'center'; g.textBaseline = 'bottom'; g.font = fonteTema; g.lineJoin = 'round';
    rotTemas.forEach((r) => {
      g.globalAlpha = foco ? 0.35 : 1; g.lineWidth = 4; g.strokeStyle = pal.contorno; g.strokeText(r.tx, r.x, r.y);
      g.fillStyle = r.cor; g.fillText(r.tx, r.x, r.y);
    });
    g.globalAlpha = 1;
  }
  function clarear(hex) {
    const n = parseInt(hex.slice(1), 16), r = n >> 16, gg = (n >> 8) & 255, b = n & 255, m = (v) => Math.round(v + (255 - v) * 0.45);
    return `rgb(${m(r)},${m(gg)},${m(b)})`;
  }
  function nomeCurtoRede(n) {
    const uf = (n.uf || []).filter((u) => u !== 'BR');
    const t = n.apelido.length > 34 ? n.apelido.slice(0, 32) + '…' : n.apelido;
    return (uf.length ? uf[0] + ' · ' : '') + t;
  }
  function noNaTela(sx, sy) {
    const wx = (sx - REDE.x) / REDE.k, wy = (sy - REDE.y) / REDE.k;
    let best = null, bd = Infinity;
    REDE.nos.forEach((no) => { const d = Math.hypot(no.x - wx, no.y - wy); const lim = no.r + (CEL() ? 14 : 7) / REDE.k; if (d < lim && d < bd) { bd = d; best = no; } });
    return best;
  }
  // ---------- painel da lei escolhida (no lugar do balão, nesta vista) ----------
  function ligacoesDe(id) {
    const grupos = {};
    REL.filter((r) => !r.base && (r.de === id || r.para === id)).forEach((r) => {
      const t = TR[r.tipo] || { nome: r.tipo, ida: r.tipo, volta: r.tipo, cor: '#64748B' };
      const ida = r.de === id, rot = ida ? t.ida : t.volta;
      (grupos[rot] = grupos[rot] || { cor: t.cor, itens: [] }).itens.push({ outro: ida ? r.para : r.de, onde: r.onde || '' });
    });
    const art = {};
    todasLigArt().forEach((l) => {
      if (l.de.n === id && l.para.n !== id) art[l.para.n] = (art[l.para.n] || 0) + 1;
      else if (l.para.n === id && l.de.n !== id) art[l.de.n] = (art[l.de.n] || 0) + 1;
    });
    if (Object.keys(art).length) grupos['ligações entre artigos'] = { cor: '#A78BFA', itens: Object.entries(art).map(([o, q]) => ({ outro: o, onde: q + (q === 1 ? ' artigo' : ' artigos') })) };
    return grupos;
  }
  function painelRede(id) {
    const n = porId[id], pn = $('#rdPainel'); if (!n || !pn) return;
    const uf = (n.uf || []).filter((u) => u !== 'BR'), meta = D.textos && D.textos[id];
    const grupos = ligacoesDe(id), total = Object.values(grupos).reduce((s, g) => s + g.itens.length, 0);
    pn.replaceChildren(
      el('button', { class: 'bx', 'aria-label': 'Fechar', onclick: () => { st.sel = null; REDE.isolar = null; render(); } }, '✕'),
      el('div', { class: 'rp-num', style: `--cor:${revogada(n) ? COR_REV : corTema(n)}` }, `${n.tipo} nº ${n.numero} · ${dataBR(n.data)}`),
      el('h4', {}, n.apelido),
      el('div', { class: 'rp-est' }, rotuloEstudo(n) || 'Você ainda não marcou nada nesta lei.'),
      el('div', { class: 'bn-pills' },
        el('span', { class: 'pill ' + (revogada(n) ? 'rev' : n.situacao === 'vigente-alterada' ? 'alt' : 'vig') }, rotuloSituacao(n)),
        el('span', { class: 'pill' }, uf.length ? uf.map((u) => UFS[u] || u).join(', ') : 'Federal')),
      el('p', { class: 'rp-res' }, n.resumo || n.ementa),
      el('div', { class: 'rp-acoes' },
        el('button', { class: 'bb pri', onclick: () => abrirFicha(id, {}) }, 'Ficha e texto inteiro'),
        el('button', { class: 'bb' + (REDE.isolar === id ? ' ativo' : ''), onclick: () => { REDE.isolar = REDE.isolar === id ? null : id; render(); } }, REDE.isolar === id ? '◎ Mostrar todas' : '◎ Só as ligadas'),
        meta ? el('button', { class: 'bb', onclick: () => mostrarArtigosDe(id, false) }, '📜 Artigos no mapa') : null),
      el('h5', {}, total ? `Ligações (${total})` : 'Sem ligações registradas ainda'),
      el('div', { class: 'rp-lig' }, Object.entries(grupos).map(([rot, gr]) => el('div', { class: 'rp-g' },
        el('div', { class: 'rp-gt' }, el('i', { style: `background:${gr.cor}` }), rot),
        gr.itens.map((it) => { const o = porId[it.outro]; if (!o) return null;
          const b = el('button', { class: 'rp-i', onclick: () => irParaNaRede(it.outro) }, el('b', {}, nomeCurtoRede(o)), it.onde ? el('small', {}, it.onde) : null);
          b.addEventListener('mouseenter', () => { if (REDE.porId[it.outro]) { REDE.hover = it.outro; REDE.focoDesde = performance.now(); animarRede(); } });
          b.addEventListener('mouseleave', () => { REDE.hover = null; animarRede(); });
          return b; })))));
    const abrindo = pn.hidden; pn.hidden = false;
    if (abrindo) pn.scrollTop = 0;
  }
  function fecharPainelRede() { const pn = $('#rdPainel'); if (pn) pn.hidden = true; }
  function irParaNaRede(id) {
    if (!REDE.porId[id]) { st.tema = ''; st.esfera = ''; st.uf = ''; $('#tema').value = ''; $('#esfera').value = ''; $('#uf').value = ''; }
    st.sel = id; REDE.hover = null; REDE.focoDesde = performance.now(); mostrarDicaRede(null);
    if (REDE.isolar) REDE.isolar = id;
    render();
    setTimeout(() => focarVizinhas(id), REDE.isolar ? 500 : 30);
  }
  function focarVizinhas(id) {
    const ids = [id, ...(REDE.viz[id] || [])];
    if (ids.length < 2) { centrarNaRede(id); return; }
    requestAnimationFrame(() => enquadrarRede(ids, true));
  }
  function centrarNaRede(id) {
    const no = REDE.porId[id]; if (!no) return;
    const A = areaLivre(), k = Math.max(REDE.k, CEL() ? 0.9 : 1.05);
    camera(k, (A.l + A.r) / 2 - no.x * k, (A.t + A.b) / 2 - no.y * k);
  }
  function tocarNoRede(no) {
    if (st.ligando) { formLigacao(st.ligando, { n: no.id, c: '' }); return; }
    fecharBalao(); mostrarDicaRede(null);
    st.sel = no.id; st.painel = null; REDE.focoDesde = performance.now();
    if (!$('#ficha').hidden && !CEL()) abrirFicha(no.id, { semRender: true });
    render();
    // aproxima a lei e as vizinhas, na parte da tela que o painel não cobre
    focarVizinhas(no.id);
  }
  function desenharLegendaRede() {
    const box = $('#rdTemas'); if (!box) return;
    const usados = new Set(REDE.nos.map((n) => n.n.tema));
    box.replaceChildren(...D.temas.filter((t) => usados.has(t.id) || st.tema === t.id).map((t) => el('button', {
      class: 'rd-tema' + (st.tema === t.id ? ' on' : ''), title: st.tema === t.id ? 'Mostrar todos os temas' : 'Mostrar só este tema',
      onclick: () => { st.tema = st.tema === t.id ? '' : t.id; $('#tema').value = st.tema; render(); }
    }, el('i', { style: `background:${t.cor}` }), t.nome)));
  }
  function ligarRede() {
    const c = redeCanvas(), toques = new Map();
    let arr = null, pinca = null, ultimoToque = 0, ultimoId = null, ultimoPos = null;
    const pos = (e) => { const r = c.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
    c.addEventListener('pointerdown', (e) => {
      c.setPointerCapture(e.pointerId); REDE.cam = null;
      const p = pos(e); toques.set(e.pointerId, p);
      if (toques.size === 2) {
        const [a, b] = [...toques.values()];
        pinca = { d: Math.hypot(a.x - b.x, a.y - b.y), k: REDE.k, cx: (a.x + b.x) / 2, cy: (a.y + b.y) / 2, x: REDE.x, y: REDE.y };
        if (arr && arr.no) arr.no.fixo = false; arr = null; return;
      }
      const no = noNaTela(p.x, p.y);
      arr = { no, x0: p.x, y0: p.y, vx: REDE.x, vy: REDE.y, moveu: false };
      if (no) no.fixo = true;
    });
    c.addEventListener('pointermove', (e) => {
      const p = pos(e);
      if (toques.has(e.pointerId)) toques.set(e.pointerId, p);
      if (pinca && toques.size === 2) {
        const [a, b] = [...toques.values()], d = Math.hypot(a.x - b.x, a.y - b.y);
        const k = Math.max(0.15, Math.min(5, pinca.k * d / pinca.d));
        REDE.x = pinca.cx - (pinca.cx - pinca.x) * k / pinca.k; REDE.y = pinca.cy - (pinca.cy - pinca.y) * k / pinca.k; REDE.k = k;
        desenharRede(); return;
      }
      if (arr) {
        const dx = p.x - arr.x0, dy = p.y - arr.y0;
        if (!arr.moveu && Math.hypot(dx, dy) > 4) { arr.moveu = true; c.classList.add('arrastando'); }
        if (!arr.moveu) return;
        if (arr.no) { arr.no.x = (p.x - REDE.x) / REDE.k; arr.no.y = (p.y - REDE.y) / REDE.k; aquecer(0.2); }
        else { REDE.x = arr.vx + dx; REDE.y = arr.vy + dy; desenharRede(); }
        return;
      }
      if (e.pointerType === 'mouse') {
        const no = noNaTela(p.x, p.y), id = no ? no.id : null;
        if (id !== REDE.hover) { REDE.hover = id; REDE.focoDesde = performance.now(); c.style.cursor = id ? 'pointer' : 'grab'; mostrarDicaRede(no, p); animarRede(); }
        else if (no) mostrarDicaRede(no, p);
      }
    });
    const fim = (e) => {
      toques.delete(e.pointerId);
      if (pinca) { if (toques.size < 2) pinca = null; return; }
      if (!arr) return;
      const a = arr; arr = null; c.classList.remove('arrastando');
      if (a.no) a.no.fixo = false;
      if (a.moveu || e.type === 'pointercancel') return;
      // duplo toque: vale também se a câmera andou entre os dois toques (o 1º toque centra a lei), desde que o dedo não tenha saído do lugar
      const agora = Date.now(), perto = ultimoPos && Math.hypot(e.clientX - ultimoPos.x, e.clientY - ultimoPos.y) < 16;
      const duploId = agora - ultimoToque < 350 && ultimoId && ((a.no && a.no.id === ultimoId) || perto) ? ultimoId : null;
      ultimoToque = agora; ultimoId = a.no ? a.no.id : null; ultimoPos = { x: e.clientX, y: e.clientY };
      if (duploId) { ultimoId = null; abrirFicha(duploId, {}); return; }
      if (a.no) tocarNoRede(a.no);
      else if (st.sel) { st.sel = null; render(); }
    };
    c.addEventListener('pointerup', fim); c.addEventListener('pointercancel', fim);
    c.addEventListener('pointerleave', () => { mostrarDicaRede(null); if (REDE.hover) { REDE.hover = null; animarRede(); } });
    c.addEventListener('wheel', (e) => {
      e.preventDefault(); REDE.cam = null;
      const p = pos(e), k = Math.max(0.15, Math.min(5, REDE.k * Math.exp(-e.deltaY * 0.0015)));
      REDE.x = p.x - (p.x - REDE.x) * k / REDE.k; REDE.y = p.y - (p.y - REDE.y) * k / REDE.k; REDE.k = k;
      desenharRede();
    }, { passive: false });
    const zoomCentro = (f) => { const k = Math.max(0.15, Math.min(5, REDE.k * f)), cx = REDE.w / 2, cy = REDE.h / 2; camera(k, cx - (cx - REDE.x) * k / REDE.k, cy - (cy - REDE.y) * k / REDE.k, 260); };
    $('#rMais').addEventListener('click', () => zoomCentro(1.3));
    $('#rMenos').addEventListener('click', () => zoomCentro(0.77));
    $('#rFit').addEventListener('click', () => enquadrarRede(null, true));
    $('#rMexer').addEventListener('click', () => { REDE.nos.forEach((n) => { n.x += (Math.random() - 0.5) * 140; n.y += (Math.random() - 0.5) * 140; }); aquecer(1); REDE.ajustar = true; });
    $('#rTema').addEventListener('click', () => { REDE.tema = REDE.tema === 'escuro' ? 'claro' : 'escuro'; try { localStorage.setItem('geohorus-leis-rede-tema', REDE.tema); } catch (e) { /* sem armazenamento */ } $('#rede').dataset.tema = REDE.tema; $('#rTema').textContent = REDE.tema === 'escuro' ? '☀' : '☾'; desenharRede(); });
    $('#rTema').textContent = REDE.tema === 'escuro' ? '☀' : '☾';
    if (CEL()) $('#rede .rd-opc').removeAttribute('open');
    [['oArvore', 'arvore'], ['oLeis', 'leis'], ['oArts', 'arts'], ['oNomes', 'nomes']].forEach(([id, k]) => {
      const cb = $('#' + id); cb.checked = REDE.opc[k];
      cb.addEventListener('change', () => { REDE.opc[k] = cb.checked; renderRede(); });
    });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && st.vista === 'rede' && st.sel && $('#ficha').hidden && $('#balao').hidden) { st.sel = null; REDE.isolar = null; render(); } });
    if (window.ResizeObserver) new ResizeObserver(() => { if (st.vista === 'rede' && tamanhoRede()) desenharRede(); }).observe($('#rede'));
  }
  function mostrarDicaRede(no, p) {
    const d = $('#rdDica'); if (!d) return;
    if (!no || CEL()) { d.hidden = true; return; }
    const n = no.n, uf = (n.uf || []).filter((u) => u !== 'BR'), nl = (REDE.viz[no.id] || new Set()).size;
    d.replaceChildren(el('b', {}, n.apelido), el('span', {}, `${nomeCurto(n)} · ${uf.length ? uf.join(', ') : 'Federal'} · ${nl} ${nl === 1 ? 'ligada' : 'ligadas'}`));
    d.hidden = false;
    const x = Math.min(REDE.w - d.offsetWidth - 10, p.x + 16), y = Math.max(8, p.y - d.offsetHeight - 12);
    d.style.left = x + 'px'; d.style.top = y + 'px';
  }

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
    const fl = blocoFocoLista(); if (fl) box.append(fl);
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
          el('button', { class: 'item' + (revogada(n) ? ' rev' : '') + (st.sel === k ? ' sel' : ''), style: `--cor:${pintandoEstudo() ? corEstudo(n) : corTema(n)}${fraco ? ';opacity:.55' : ''}`, onclick: () => abrirLei(k) },
            nivel > 0 && n.rel ? el('span', { class: 'rel' }, n.rel) : null,
            el('span', { class: 't' }, noFoco(k) ? '⭐ ' : '', nomeCurto(n), el('span', { class: 'dt' }, ' · ' + dataBR(n.data))), el('span', { class: 'a' }, n.apelido), n.resumo ? el('span', { class: 'rs' }, n.resumo) : null, el('span', { class: 'p' }, pills(n))),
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
    if (porId[id] && porId[id].tipoNo === 'catalogo') { abrirLeitor(id); return; }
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
    const meta = D.textos && D.textos[n.id];
    const las = ligArtDe(n.id);
    const textoNaFicha = el('div', { class: 'conf' }, 'Carregando o texto…');
    const irPara = (alvo) => { const a = f.querySelector('#' + alvo); if (a) a.scrollIntoView({ behavior: 'smooth', block: 'start' }); };
    f.replaceChildren(...[
      el('div', { class: 'cab' + (revogada(n) ? ' rev' : ''), style: `--cor:${corTema(n)}` },
        el('button', { class: 'fechar', 'aria-label': 'Fechar ficha', onclick: fecharFicha }, '✕'),
        el('div', { class: 'num' }, `${n.tipo} nº ${n.numero} · ${dataBR(n.data)}`),
        el('h2', {}, n.apelido),
        el('div', {}, el('span', { class: 'pill' }, rotuloSituacao(n)), el('span', { class: 'pill' }, uf.length ? 'Vale em ' + uf.map((u) => UFS[u] || u).join(', ') : 'Federal · Brasil todo'), TEMA[n.tema] ? el('span', { class: 'pill' }, TEMA[n.tema].nome) : null)),
      el('div', { class: 'corpo' },
        n.resumo ? el('p', { class: 'resumo' }, el('b', {}, 'Em poucas palavras: '), n.resumo) : null,
        el('p', {}, el('b', {}, 'Ementa: '), n.ementa),
        el('nav', { class: 'indice', 'aria-label': 'Partes da ficha' },
          meta ? el('button', { onclick: () => irPara('f-texto') }, `📜 Texto inteiro (${meta.artigos} art.)`) : null,
          rs.length ? el('button', { onclick: () => irPara('f-leis') }, `↔ Leis ligadas (${rs.length})`) : null,
          el('button', { onclick: () => irPara('f-arts') }, `🔗 Ligações entre artigos (${las.length})`),
          (n.versoes || []).length || (n.alteracoes || []).length ? el('button', { onclick: () => irPara('f-versoes') }, '🕘 Versões e alterações') : null),
        el('a', { class: 'oficial', href: n.link, target: '_blank', rel: 'noopener' }, 'Abrir o texto oficial ↗'),
        meta ? el('button', { class: 'lertudo', onclick: () => abrirLeitor(n.id) }, '📖 Ler em tela cheia') : null,
        meta ? el('button', { class: 'lertudo', onclick: () => { st.artNorma.has(n.id) ? esconderArtigos(n.id) : mostrarArtigosDe(n.id, false); if (CEL()) fecharFicha(); else abrirFicha(n.id, { semRender: true }); } }, st.artNorma.has(n.id) ? '📜 Esconder artigos do mapa' : '📜 Artigos no mapa') : null,
        el('div', { class: 'conf' }, `Fonte: ${n.conferido ? n.conferido.onde : 'a conferir'} · conferido em ${n.conferido ? dataBR(n.conferido.quando) : '—'}`),
        n.pendente ? el('div', { class: 'aviso' }, '⚠️ ', n.pendente) : null,
        blocoEstudo(n),
        rs.length ? [el('h4', { id: 'f-leis' }, `Leis relacionadas (${rs.length})`), teia(n), rs.map((r) => cartaoRel(r, n))] : null,
        el('h4', { id: 'f-arts' }, `Ligações entre artigos (${las.length})`),
        las.length ? las.map((l) => linhaLig(l, { n: n.id })) : el('p', { class: 'conf' }, 'Nenhuma ainda.'),
        meta ? el('button', { class: 'bt-est', onclick: () => formLigacao({ n: n.id, c: '' }, null) }, '🔗 Criar uma ligação a partir desta lei') : null,
        pai && pai.tipoNo === 'norma' && n.rel === 'versão antiga' ? el('p', { class: 'conf' }, 'Versão antiga de: ', linkNorma(pai.id, `${nomeCurto(pai)} · ${pai.apelido}`)) : null,
        kidsAntigas.length ? [el('h4', {}, 'Versões antigas desta lei'), el('p', {}, kidsAntigas.flatMap((k, i) => [i ? ', ' : '', linkNorma(k.id, `${nomeCurto(k)} (${k.apelido})`)]))] : null,
        (n.versoes || []).length ? [el('h4', { id: 'f-versoes' }, 'Como o texto mudou'), n.versoes.map((v) => el('div', { class: 'disp' }, el('b', {}, v.dispositivo), regua(v),
          v.textos.map((t) => el('div', { class: 'vt' + (t.atual ? ' atual' : '') }, el('div', { class: 'per' }, `${t.de} → ${t.ate}`, t.atual ? ' · em vigor' : ' · não vale mais'),
            el('div', { class: 'tx' }, t.texto), el('div', { class: 'qual' }, t.link ? el('a', { href: t.link, target: '_blank', rel: 'noopener' }, t.norma) : t.norma)))))] : null,
        (n.alteracoes || []).length ? [el('h4', { id: (n.versoes || []).length ? null : 'f-versoes' }, `Alterações (${n.alteracoes.length})`), el('ul', { class: 'alts' }, n.alteracoes.slice().sort((a, b) => String(a.data).localeCompare(String(b.data))).map((a) => el('li', { class: a.status === 'sem-efeito' ? 'sem' : '' },
          el('span', { class: 'd' }, dataBR(a.data)), a.link ? el('a', { href: a.link, target: '_blank', rel: 'noopener' }, a.norma) : a.norma, ' — ', a.o_que)))] : null,
        mesmoAssunto(n).length ? [el('h4', {}, 'Também tratam do mesmo assunto'), el('div', { class: 'mesmo' }, mesmoAssunto(n))] : null,
        (n.assuntos || []).length ? [el('h4', {}, 'Ver tudo sobre'), el('div', { class: 'tags' }, n.assuntos.map((a) => el('button', { onclick: () => { marcarAssunto(a, true); if (CEL()) fecharFicha(); } }, ASS[a] ? ASS[a].nome : a)))] : null,
        el('h4', { id: 'f-texto' }, 'Texto inteiro da norma'),
        meta ? textoNaFicha : el('p', { class: 'conf' }, 'O texto completo desta norma ainda não foi copiado para o site. ', el('a', { href: n.link, target: '_blank', rel: 'noopener' }, 'Abrir no site oficial ↗')))
    ].flat(Infinity).filter(Boolean));
    if (meta) carregarTexto(n.id).then((T) => {
      if (st.sel !== id) return;
      const chk = el('input', { type: 'checkbox' }); chk.checked = leigo;
      const pinta = () => { const r = blocosTexto(n.id, T, { leigo, prefixo: 'f-', estreito: true, semGuia: true }); caixaTxt.replaceChildren(...r.frag); caixaTxt.classList.toggle('leigo', leigo); };
      chk.addEventListener('change', () => { leigo = chk.checked; try { localStorage.setItem('geohorus-leis-leigo', leigo ? '1' : '0'); } catch (e) { } pinta(); });
      const caixaTxt = el('div', { class: 'lt-corpo naficha' });
      textoNaFicha.replaceChildren(el('div', { class: 'naficha-ctl' }, el('label', { class: 'tog' }, chk, ' Explicar para leigo'), el('span', { class: 'conf' }, 'Etiquetas coloridas e palavras sublinhadas explicam ao tocar. 🔗+ liga o trecho a outro artigo; 🗺 mostra no mapa.')), caixaTxt);
      pinta();
    }).catch(() => { textoNaFicha.replaceChildren(el('p', { class: 'conf' }, 'Não foi possível carregar o texto.')); });
    mostrarFicha();
    if (!op.semRender) render();
    if (st.vista === 'mapa') requestAnimationFrame(() => { if (op.centrar || op.enquadrar === true) enquadrarIds([id, ...rs.map((r) => outro(r, id))]); else if (op.enquadrar === 'se-precisar') enquadrarIds([id, ...rs.map((r) => outro(r, id))], true); });
  }
  function blocoEstudo(n) {
    const l = lida(n.id), sg = EST.seguindo[n.id], mudou = mudouDesdeLeitura(n), en = EST.ent[n.id];
    const mud = mudou ? mudancasDesde(n, l.versao) : sg && ultimaMudanca(n) > sg.versao ? mudancasDesde(n, sg.versao) : [];
    const pref = n.id + '::';
    const nArts = Object.keys(EST.arts).filter((k) => k.startsWith(pref));
    const nota = notaDe(n.id);
    return el('div', { class: 'estudo' },
      mud.length ? el('div', { class: 'mudou' }, el('b', {}, '🔔 Mudou desde que você ' + (mudou ? 'leu' : 'começou a acompanhar') + ':'),
        el('ul', {}, mud.map((a) => el('li', {}, `${dataBR(a.data)} · ${a.norma}: ${a.o_que}`)))) : null,
      el('div', { class: 'acoes' },
        el('button', { class: 'bt-est' + (l && !mudou ? ' on' : ''), 'aria-pressed': !!(l && !mudou), onclick: () => marcarLida(n.id) }, l && !mudou ? `✓ Lida em ${dataBR(l.em)}` : mudou ? '✓ Li de novo' : '○ Marcar como lida'),
        el('button', { class: 'bt-est' + (en ? ' on' : ''), 'aria-pressed': !!en, onclick: () => { if (EST.ent[n.id]) delete EST.ent[n.id]; else EST.ent[n.id] = { em: hojeISO() }; salvar(); atualizarContador(); abrirFicha(n.id); } }, en ? '💡 Entendi' : '💡 Marcar como entendida'),
        el('button', { class: 'bt-est' + (nota ? ' on' : ''), onclick: () => { editarNota(n.id, null, `${nomeCurto(n)} · ${n.apelido}`); } }, nota ? '📝 Ver minha anotação' : '📝 Anotar'),
        el('button', { class: 'bt-est' + (sg ? ' on' : ''), 'aria-pressed': !!sg, onclick: () => seguir(n.id) }, sg ? '🔔 Acompanhando' : '🔕 Avisar se mudar')),
      (l || en) ? el('div', { class: 'acoes' }, el('button', { class: 'bt-est' + (revisoes(n.id).includes(hojeISO()) ? ' on' : ''), 'aria-pressed': revisoes(n.id).includes(hojeISO()), onclick: () => revisarHoje(n.id) },
        revisoes(n.id).includes(hojeISO()) ? `🔁 Revisei hoje (${revisoes(n.id).length}ª revisão)` : `🔁 Revisei hoje${revisoes(n.id).length ? ` (já são ${revisoes(n.id).length})` : ''}`)) : null,
      seloDaLei(n.id) && !revogada(n) ? el('div', { class: 'conf' }, el('span', { class: 'selo-pg', style: `--sc:${corSelo(seloDaLei(n.id))}` }, '★ ' + nomeSelo(seloDaLei(n.id))), seloDaLei(n.id) === 'leitura' ? ' Revise para ganhar o selo “Revisado”.' : seloDaLei(n.id) === 'revisao' ? ' Faça 80% no simulado desta lei para o selo “Domínio”.' : ' Selo máximo nesta lei.') : null,
      rotuloEstudo(n) ? el('div', { class: 'conf' }, 'Seu estudo desta lei: ' + rotuloEstudo(n) + (revisoes(n.id).length ? ` · última revisão em ${dataBR(revisoes(n.id).slice(-1)[0])}` : '')) : null,
      nota ? el('div', { class: 'minha-nota' }, el('b', {}, '📝 Minha anotação: '), nota) : null,
      nArts.length ? el('div', { class: 'conf' }, `Você marcou ${nArts.filter((k) => EST.arts[k].li).length} trechos como lidos e ${nArts.filter((k) => EST.arts[k].ent).length} como entendidos nesta lei.`) : null,
      (l || en || nArts.length) && D.textos[n.id] ? el('button', { class: 'bt-est', onclick: () => abrirSimulado({ modo: 'lei', alvo: n.id }) }, '🎯 Simulado desta lei') : null,
      sg ? el('div', { class: 'conf' }, 'O aviso aparece aqui no site, neste aparelho, quando a base for atualizada. Aviso por e-mail ou WhatsApp ainda não está disponível.') : null);
  }
  function abrirEstudos() {
    st.painel = 'estudo';
    const vig = D.normas.filter((n) => !revogada(n));
    const av = avisos();
    const linha = (n) => el('li', {}, linkNorma(n.id, `${nomeCurto(n)} · ${n.apelido}`), lida(n.id) ? el('span', { class: 'conf' }, ` · lida em ${dataBR(lida(n.id).em)}`) : null, EST.ent[n.id] ? el('span', { class: 'conf' }, ' · 💡 entendida') : null);
    const arts = Object.entries(EST.arts), notas = Object.entries(EST.notas);
    const refK = (k) => { const [id, c] = k.split('::'); const n = porId[id]; if (!n) return null; if (!c) return { id, txt: `${nomeCurto(n)} · ${n.apelido}` }; const A = ARV[id]; const no = A && A.nos[k]; return { id, c, txt: `${nomeCurto(n)}, ${no ? refDe(no) : c.replace(/^art-/, 'art. ')}` }; };
    const abrirK = (k) => { const r = refK(k); if (!r) return; if (!r.c) { abrirFicha(r.id); return; } garantirArvore(r.id).then((A) => { const no = A && A.nos[k]; abrirLeitor(r.id, null, no ? no.bi : null); }); };
    const cL = contaEscopo('lido'), cE = contaEscopo('ent');
    $('#ficha').replaceChildren(
      el('div', { class: 'cab', style: '--cor:#0B3439' }, el('button', { class: 'fechar', 'aria-label': 'Fechar', onclick: fecharFicha }, '✕'),
        el('div', { class: 'num' }, 'Plano de estudo'), el('h2', {}, 'Meus estudos')),
      el('div', { class: 'corpo' },
        el('p', {}, 'Marque cada lei (ou cada artigo, no texto) como lida e entendida, e escreva suas anotações. O simulado usa só o que você marcou.'),
        el('div', { class: 'acoes' }, el('button', { class: 'bt-est on', onclick: () => abrirSimulado() }, `🎯 Fazer simulado (${cL.leis + cL.arts ? `${cL.leis} leis e ${cL.arts} trechos marcados` : 'escolha uma lei'})`), el('button', { class: 'bt-est', onclick: () => abrirPerfil(false) }, '⭐ Meu foco' + (rotuloPerfil() ? ': ' + rotuloPerfil() : '')), el('button', { class: 'bt-est', onclick: () => abrirCaderno() }, `📓 Caderno de anotações${notas.length ? ` (${notas.length})` : ''}`)),
        av.length ? [el('h4', {}, `🔔 Mudou (${av.length})`), el('ul', { class: 'lst' }, av.map(linha))] : null,
        el('h4', {}, 'Progresso por tema'),
        D.temas.map((t) => { const ns = vig.filter((n) => n.tema === t.id); if (!ns.length) return null; const k = ns.filter((n) => lida(n.id)).length;
          return el('div', { class: 'prog' }, el('div', { class: 'pl' }, el('span', {}, t.nome), el('b', {}, `${k}/${ns.length}`)), el('div', { class: 'pb' }, el('i', { style: `width:${(100 * k) / ns.length}%;background:${t.cor}` }))); }),
        el('h4', {}, `💡 Leis entendidas (${Object.keys(EST.ent).filter((i) => porId[i]).length})`),
        Object.keys(EST.ent).filter((i) => porId[i]).length ? el('ul', { class: 'lst' }, Object.keys(EST.ent).filter((i) => porId[i]).map((i) => linha(porId[i]))) : el('p', { class: 'conf' }, 'Nenhuma ainda. Na ficha da lei, toque em “Marcar como entendida”.'),
        el('h4', {}, 'Seu progresso'),
        blocoProgresso(),
        el('h4', {}, 'Visão geral no mapa e na rede'),
        el('div', { class: 'vg-est' }, ['leitura', 'revisao', 'simulado'].map((m) => {
          const cont = {}; vig.forEach((n) => { const c = classeEstudo(n, m); cont[c] = (cont[c] || 0) + 1; });
          return el('button', { class: 'vg-lin', onclick: () => { EST.cor.modo = m; salvar(); fecharFicha(); redesenharCores(); } },
            el('b', {}, MODOS_COR[m].nome),
            el('span', { class: 'vg-barra' }, MODOS_COR[m].classes.map(([c, rot]) => (cont[c] ? el('i', { style: `flex:${cont[c]};background:${corClasse(m, c)}`, title: `${rot}: ${cont[c]}` }) : null))),
            el('small', {}, MODOS_COR[m].classes.filter(([c]) => cont[c]).map(([c, rot]) => `${rot}: ${cont[c]}`).join(' · ')));
        })),
        el('p', { class: 'conf' }, 'Toque numa linha para pintar o mapa e a rede desse jeito. ', el('button', { class: 'lnk', onclick: abrirCores }, '🎨 Escolher as cores')),
        el('h4', {}, `Trechos marcados no texto (${arts.length})`),
        arts.length ? el('ul', { class: 'lst' }, arts.slice(-40).reverse().map(([k, v]) => { const r = refK(k); return r ? el('li', {}, el('button', { class: 'lnk', onclick: () => abrirK(k) }, r.txt), ` · ${v.li ? '✓ li' : ''}${v.li && v.ent ? ' · ' : ''}${v.ent ? '💡 entendi' : ''}`) : null; })) : el('p', { class: 'conf' }, 'Nenhum ainda. No texto da lei, cada artigo tem ✓ (li) e 💡 (entendi).'),
        el('h4', {}, `📝 Minhas anotações (${notas.length})`, notas.length ? [' ', el('button', { class: 'lnk', onclick: () => abrirCaderno() }, '📓 abrir o caderno')] : null),
        notas.length ? el('ul', { class: 'lst notas' }, notas.sort((a, b) => (b[1].em || '').localeCompare(a[1].em || '')).map(([k, v]) => { const r = refK(k); return r ? el('li', {}, el('button', { class: 'lnk', onclick: () => abrirK(k) }, r.txt), el('span', { class: 'conf' }, ` · ${dataBR(v.em)}`), el('div', { class: 'minha-nota' }, v.t)) : null; })) : el('p', { class: 'conf' }, 'Nenhuma ainda. Use 📝 na ficha da lei ou em cada artigo.'),
        EST.sims.length ? [el('h4', {}, 'Últimos simulados'), el('ul', { class: 'lst' }, EST.sims.slice(-6).reverse().map((s) => el('li', {}, `${dataBR(s.em)} · ${s.escopo} · ${s.acertos}/${s.total}`)))] : null,
        el('h4', {}, 'Acompanhando'),
        Object.keys(EST.seguindo).filter((i) => porId[i]).length ? el('ul', { class: 'lst' }, Object.keys(EST.seguindo).filter((i) => porId[i]).map((i) => linha(porId[i]))) : el('p', { class: 'conf' }, 'Nenhuma ainda. Abra uma lei e toque em “Avisar se mudar”.'),
        el('h4', {}, `Minhas ligações entre artigos (${EST.ligArt.length})`),
        EST.ligArt.length ? todasLigArt().filter((l) => l.minha).map((l) => linhaLig(l)) : el('p', { class: 'conf' }, 'Nenhuma ainda. Toque num artigo no mapa (ou no 🔗+ do texto) e escolha “Ligar a outro artigo”.'),
        el('h4', {}, 'Guardar e levar para outro aparelho'),
        el('div', { class: 'acoes' }, el('button', { class: 'bt-est', onclick: baixarEstudos }, '⬇ Baixar meus estudos'), el('button', { class: 'bt-est', onclick: restaurarEstudos }, '⬆ Restaurar de um arquivo')),
        el('div', { class: 'aviso' }, 'Tudo fica salvo só neste navegador, sem login e sem enviar nada para servidor. Para não perder (ou para usar no celular e no computador), baixe o arquivo e restaure no outro aparelho. Login e sincronização ficam para uma próxima etapa.'),
        el('h4', {}, 'Falta ler'),
        el('ul', { class: 'lst' }, vig.filter((n) => !lida(n.id)).map(linha))));
    mostrarFicha();
  }
  // ---------- caderno: todas as anotações, por lei e na ordem dos artigos ----------
  async function juntarCaderno() {
    const porLei = {};
    Object.entries(EST.notas).forEach(([k, v]) => { if (!v || !v.t) return; const id = k.split('::')[0]; (porLei[id] = porLei[id] || []).push([k, v]); });
    const ids = Object.keys(porLei);
    await Promise.all(ids.map((id) => (/::/.test(porLei[id].map((x) => x[0]).join(' ')) ? garantirArvore(id).catch(() => null) : null)));
    const ordemLei = (id) => { const i = D.normas.findIndex((n) => n.id === id); if (i >= 0) return i; const n = porId[id]; return 100000 + (n ? parseInt(n.numero, 10) || 0 : 0); };
    return ids.filter((id) => porId[id]).sort((a, b) => ordemLei(a) - ordemLei(b)).map((id) => {
      const n = porId[id], A = ARV[id];
      const itens = porLei[id].map(([k, v]) => {
        const no = A && A.nos[k]; const c = k.split('::')[1];
        return { k, v, no, ordem: !c ? -1 : no ? A.ordem.indexOf(k) : 1e9,
          ref: !c ? 'Anotação sobre a lei inteira' : no ? refDe(no) : chaveBonita(c),
          trecho: no ? `${no.r ? no.r + ' ' : ''}${no.x || ''}`.trim() : '' };
      }).sort((a, b) => a.ordem - b.ordem || a.k.localeCompare(b.k));
      return { id, n, nome: `${nomeCurto(n)} · ${n.apelido}`, itens };
    });
  }
  function textoCaderno(G) {
    const L = ['CADERNO DE ANOTAÇÕES · Horus Lex (GEO HORUS)', `Gerado em ${dataBR(hojeISO())}. As anotações são suas; o texto das leis é só um trecho para lembrar. Confira sempre na fonte oficial.`, ''];
    G.forEach((g) => { L.push('='.repeat(8) + ' ' + g.nome); g.itens.forEach((it) => { L.push('', `• ${it.ref} (${dataBR(it.v.em)})`); if (it.trecho) L.push(`  Texto: "${cortar(it.trecho, 300)}"`); L.push('  ' + it.v.t.replace(/\n/g, '\n  ')); }); L.push(''); });
    return L.join('\n');
  }
  function imprimirCaderno(G) {
    const esc = (t) => String(t || '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
    const corpo = G.map((g) => `<h2>${esc(g.nome)}</h2>` + g.itens.map((it) => `<div class="n"><h3>${esc(it.ref)} <small>${esc(dataBR(it.v.em))}</small></h3>${it.trecho ? `<blockquote>${esc(cortar(it.trecho, 400))}</blockquote>` : ''}<p>${esc(it.v.t)}</p></div>`).join('')).join('');
    const html = `<!DOCTYPE html><html lang="pt-BR"><head><meta charset="utf-8"><title>Caderno de anotações · Horus Lex</title><style>body{font:15px/1.5 Georgia,serif;color:#10292C;max-width:720px;margin:24px auto;padding:0 18px}h1{font:600 22px system-ui,sans-serif;margin:0 0 4px}.sub{color:#566563;font:13px system-ui,sans-serif;margin:0 0 18px}h2{font:600 17px system-ui,sans-serif;border-bottom:2px solid #0B3439;padding-bottom:4px;margin:26px 0 8px;break-after:avoid}h3{font:600 14.5px system-ui,sans-serif;margin:14px 0 4px}h3 small{color:#566563;font-weight:400}blockquote{margin:4px 0 6px;padding:6px 12px;border-left:3px solid #C9D6D3;color:#566563;font-size:13.5px}p{white-space:pre-wrap;margin:0 0 6px}.n{break-inside:avoid}@media print{body{margin:0 auto}}</style></head><body><h1>Caderno de anotações</h1><p class="sub">Horus Lex · GEO HORUS · ${esc(dataBR(hojeISO()))}. As anotações são suas; o texto das leis aparece só como lembrete. Confira sempre na fonte oficial.</p>${corpo}</body></html>`;
    const w = window.open('', '_blank');
    if (!w) { baixarArquivo(new Blob([html], { type: 'text/html' }), 'caderno-de-anotacoes.html'); return; }
    w.document.open(); w.document.write(html); w.document.close(); setTimeout(() => { try { w.focus(); w.print(); } catch (e) { } }, 400);
  }
  function baixarArquivo(blob, nome) {
    const a = el('a', { href: URL.createObjectURL(blob), download: nome });
    document.body.append(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
  }
  async function abrirCaderno() {
    st.painel = 'caderno';
    const G = await juntarCaderno();
    const total = G.reduce((s, g) => s + g.itens.length, 0);
    const lista = el('div', { class: 'cad' });
    const busca = el('input', { type: 'search', placeholder: 'Procurar nas anotações', 'aria-label': 'Procurar nas anotações', class: 'cad-busca' });
    const abrirIt = (it) => { if (!it.no) { if (it.k.includes('::')) abrirLeitor(it.k.split('::')[0]); else abrirFicha(it.k); return; } abrirLeitor(it.no.norma, null, it.no.bi); };
    const desenhar = () => {
      const q = semAcento(busca.value.trim());
      const vis = G.map((g) => ({ g, its: g.itens.filter((it) => !q || semAcento(`${g.nome} ${it.ref} ${it.v.t} ${it.trecho}`).includes(q)) })).filter((x) => x.its.length);
      lista.replaceChildren(...(vis.length ? vis.map(({ g, its }) => el('section', { class: 'cad-lei' },
        el('h4', {}, el('button', { class: 'lnk', onclick: () => (porId[g.id].tipoNo === 'catalogo' ? abrirLeitor(g.id) : abrirFicha(g.id)) }, g.nome), el('span', { class: 'conf' }, ` · ${its.length} ${its.length === 1 ? 'anotação' : 'anotações'}`)),
        its.map((it) => el('div', { class: 'cad-nota' },
          el('div', { class: 'cad-ref' }, el('button', { class: 'lnk', onclick: () => abrirIt(it) }, it.ref), el('span', { class: 'conf' }, ` · ${dataBR(it.v.em)}`)),
          it.trecho ? el('blockquote', {}, cortar(it.trecho, 260)) : null,
          el('div', { class: 'minha-nota' }, it.v.t))))) : [el('p', { class: 'conf' }, total ? 'Nada encontrado com essa busca.' : 'Nenhuma anotação ainda. No texto de uma lei, toque em 📝 em qualquer artigo, ou use 📝 na ficha da lei.')]));
    };
    busca.addEventListener('input', desenhar);
    const copiar = async (bt) => { const t = textoCaderno(G); try { await navigator.clipboard.writeText(t); bt.textContent = '✓ Copiado'; } catch (e) { baixarArquivo(new Blob([t], { type: 'text/plain;charset=utf-8' }), 'caderno-de-anotacoes.txt'); } setTimeout(() => { bt.textContent = '📋 Copiar o texto'; }, 2000); };
    const btCop = el('button', { class: 'bt-est', onclick: () => copiar(btCop) }, '📋 Copiar o texto');
    $('#ficha').replaceChildren(
      el('div', { class: 'cab', style: '--cor:#0B3439' }, el('button', { class: 'fechar', 'aria-label': 'Fechar', onclick: fecharFicha }, '✕'),
        el('div', { class: 'num' }, 'Plano de estudo'), el('h2', {}, '📓 Caderno de anotações')),
      el('div', { class: 'corpo' },
        el('p', {}, el('button', { class: 'lnk', onclick: abrirEstudos }, '← Meus estudos')),
        el('p', { class: 'conf' }, `${total} ${total === 1 ? 'anotação' : 'anotações'} em ${G.length} ${G.length === 1 ? 'norma' : 'normas'}, na ordem dos artigos. Fica só neste aparelho.`),
        total ? el('div', { class: 'acoes' }, el('button', { class: 'bt-est', onclick: () => imprimirCaderno(G) }, '🖨 Imprimir ou salvar em PDF'), btCop, el('button', { class: 'bt-est', onclick: () => baixarArquivo(new Blob([textoCaderno(G)], { type: 'text/plain;charset=utf-8' }), 'caderno-de-anotacoes.txt') }, '⬇ Baixar .txt')) : null,
        total > 3 ? busca : null,
        lista));
    desenhar(); mostrarFicha();
  }
  function baixarLigacoes() {
    const dados = { site: 'Horus Lex · GEO HORUS', gerado_em: hojeISO(), ligacoes: EST.ligArt.map((l) => Object.assign({}, l, { de_texto: refPonta(l.de), para_texto: refPonta(l.para) })) };
    const a = el('a', { href: URL.createObjectURL(new Blob([JSON.stringify(dados, null, 1)], { type: 'application/json' })), download: 'minhas-ligacoes-leis.json' });
    document.body.append(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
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
  const idArt = (r) => 'art-' + String(r).replace(/^Art\.?\s?/i, '').replace(/[º°o\.]/g, '').replace(/\s/g, '').toUpperCase();
  // o texto da lei em blocos (usado no leitor de tela cheia e dentro da ficha)
  function blocosTexto(id, T, op) {
    const n = porId[id], leigo = op.leigo, busca = op.busca || '', pf = op.prefixo || '';
    const A = construirArvore(id, T);
    (D.estrutura ? D.estrutura.itens : []).forEach((x) => { EXPL[x.id] = x; });
    const defs = T.definicoes || [];
    const frag = [];
    const cont = { rev: 0, vet: 0, alt: 0, inc: 0, stf: 0, lig: 0 };
    if (leigo && !op.semGuia) {
      const ch = ['art', 'par', 'inc', 'ali', 'ite', 'tit', 'nota'].filter((k) => EXPL[k]).map((k) => { const b = el('button', {}, EXPL[k].nome); ligarDica(b, (no) => explicar(no, k)); return b; });
      frag.push(el('div', { class: 'guia' }, el('b', {}, 'Como ler esta lei. '), 'A regra está no ', el('b', {}, 'artigo'), '; os ', el('b', {}, 'parágrafos'), ' completam ou abrem exceção; ', el('b', {}, 'incisos'), ', ', el('b', {}, 'alíneas'), ' e ', el('b', {}, 'itens'), ' são listas dentro dele. Passe o mouse ou toque nas etiquetas coloridas e nas palavras sublinhadas. Os selos coloridos mostram o que foi revogado, vetado, alterado ou julgado pelo STF, e a faixa “↔ / 📎” mostra com que outra lei o artigo se liga.',
        revogada(n) ? el('p', { class: 'aviso' }, 'Esta norma foi revogada. O texto oficial mostra o texto histórico, às vezes com a redação antiga e a nova em sequência.') : null,
        el('div', { class: 'ch' }, ch)));
    }
    if (T.ementa) frag.push(el('p', { class: 'b' }, el('i', {}, T.ementa)));
    let nivel = 0, nInc = 1, total = 0, ga = -1, artRev = false;
    T.blocos.forEach((b, i) => {
      if (b.k === 'art') { nivel = 0; nInc = 1; } else if (b.k === 'par') { nivel = 1; nInc = 2; } else if (b.k === 'inc') nivel = nInc; else if (b.k === 'ali') nivel = nInc + 1; else if (b.k === 'ite') nivel = nInc + 2; else if (b.k === 'pena') nivel = Math.max(nivel, 1);
      if (b.k === 'tit' || b.k === 'sec') {
        ga = -1;
        const tp = el('button', { class: 'tp tit' }, 'agrupamento'); ligarDica(tp, (no) => explicar(no, 'tit'));
        frag.push(el('div', { class: 'b k-' + b.k, id: pf + 'b' + i, 'data-bi': i }, tp, b.r, b.x ? ' · ' + b.x : '')); return;
      }
      if (b.k === 'art') ga = i;
      const kids = [];
      const chave = A.chave[i];
      const selos = b.k === 'txt' ? [] : selosDe(b, n);
      const st0 = selos.length ? selos[0].tipo : '';
      if (b.k === 'art') artRev = st0 === 'rev';
      const tipos = new Set(selos.map((x) => x.tipo));
      ['rev', 'vet', 'alt', 'inc', 'stf'].forEach((t) => { if (tipos.has(t)) cont[t]++; });
      if (b.k !== 'txt') {
        const tp = el('button', { class: 'tp ' + b.k }, EXPL[b.k] ? EXPL[b.k].curto : nomeTipo[b.k]);
        ligarDica(tp, (no) => explicar(no, b.k));
        kids.push(tp, el('span', { class: 'rot' }, b.r), ' ');
      }
      const rico = textoRico(b.x, defs, busca);
      if (busca) total += rico.filter((x) => x && x.tagName === 'MARK').length;
      kids.push(el('span', { class: 'tx' }, ...rico));
      if (selos.length) kids.push(el('span', { class: 'selos' }, selos.filter((x) => x.tipo !== 'nota' || selos.length < 3).map(seloEl)));
      else if (b.notas && b.notas.length) kids.push(el('span', { class: 'nt' }, b.notas.join(' · ')));
      let ligs = null;
      if (b.k !== 'txt') {
        const ak = chaveEst(id, chave), ma = EST.arts[ak] || {};
        const ferr = el('span', { class: 'ferr' });
        const mk = (cls, txt, tit, fn, on) => { const x = el('button', { class: 'lk ' + cls + (on ? ' on' : ''), title: tit, 'aria-label': tit, 'aria-pressed': on == null ? null : !!on }, txt); x.addEventListener('click', (ev) => { ev.stopPropagation(); fn(x); }); return x; };
        ferr.append(
          mk('est-li', '✓', 'Li este trecho', () => marcarArt(id, chave, 'li'), !!ma.li),
          mk('est-ent', '💡', 'Entendi este trecho', () => marcarArt(id, chave, 'ent'), !!ma.ent),
          mk('est-nota', '📝', 'Minha anotação', () => editarNota(id, chave, `${nomeCurto(n)}, ${refDe(A.nos[id + '::' + chave])}`), !!notaDe(ak)),
          mk('est-voz', '🔊', 'Ouvir a partir daqui', () => { if (op.aoOuvir) op.aoOuvir(i); }),
          mk('', '🔗+', st.ligando ? 'Ligar a este trecho' : 'Ligar este trecho a outro artigo', () => { if (st.ligando) formLigacao(st.ligando, { n: id, c: chave }); else formLigacao({ n: id, c: chave }, null); }),
          mk('', '🗺', 'Mostrar no mapa mental', () => mostrarArtigo(id, chave, { fecharLeitor: true })));
        kids.push(ferr);
        ligs = chipsLigacao(id, chave, b);
        if (ligs) cont.lig++;
      }
      const cls = 'b k-' + b.k + (st0 === 'rev' || (artRev && b.k !== 'art') ? ' b-rev' : st0 === 'vet' ? ' b-vet' : st0 === 'stf' ? ' b-stf' : '');
      const attrs = { class: cls, id: b.k === 'art' ? pf + idArt(b.r) : pf + 'b' + i, 'data-bi': i, 'data-ga': ga, 'data-st': [...tipos].join(' ') + (ligs ? ' lig' : ''), style: `margin-left:${nivel * (op.estreito ? 14 : 22)}px` };
      if (b.k !== 'txt') attrs['data-ak'] = chaveEst(id, chave);
      const dv = el('div', attrs, kids);
      if (b.k !== 'txt') dv.addEventListener('click', (ev) => { if (ev.target.closest('button,a,abbr,.def')) return; const at = dv.classList.contains('ativo'); dv.parentNode && dv.parentNode.querySelectorAll('.b.ativo').forEach((x) => x.classList.remove('ativo')); if (!at) dv.classList.add('ativo'); });
      frag.push(dv);
      if (ligs) { ligs.style.marginLeft = `${nivel * (op.estreito ? 14 : 22) + 8}px`; ligs.dataset.ga = ga; frag.push(ligs); }
      if (b.k !== 'txt' && notaDe(chaveEst(id, chave))) frag.push(el('div', { class: 'minha-nota', 'data-ga': ga, style: `margin-left:${nivel * (op.estreito ? 14 : 22)}px` }, el('b', {}, '📝 Minha anotação: '), notaDe(chaveEst(id, chave))));
    });
    if (T.correlacoes) frag.splice(leigo && !op.semGuia ? 1 : 0, 0, el('p', { class: 'aviso' }, 'Correlações anotadas pelo CONAMA: ', T.correlacoes));
    frag.push(el('div', { class: 'fimtx' }, `Texto copiado (${D.textos[id].fonte}) em ${dataBR(D.textos[id].baixado)}. ${/CONAMA/.test(D.textos[id].fonte) ? 'Pode trazer trechos já alterados: confira antes de citar. ' : ''}${T.fim || ''} `, el('a', { href: n.link, target: '_blank', rel: 'noopener' }, 'Ver no site oficial ↗')));
    return { frag, total, cont };
  }
  // de onde vêm os selos deste texto (para dizer com franqueza quando não dá para confirmar)
  function coberturaSelos(id, T) {
    if (porId[id] && porId[id].tipoNo === 'catalogo') return { ok: false, txt: `⚠️ Texto copiado do PDF oficial do CONAMA (conama.mma.gov.br) e conferido por programa, sem o preâmbulo (os “considerandos”). Esta resolução não está no mapa: o site não marca aqui o que foi alterado ou revogado depois.${porId[id].sit ? ' Situação na lista do CONAMA: ' + porId[id].sit : ''} Antes de citar, confira no PDF oficial.` };
    const f = D.textos[id].fonte || '', comNotas = T.blocos.some((b) => b.notas && b.notas.length);
    const n = porId[id];
    if (comNotas) return { ok: true, txt: `Selos tirados das notas do próprio texto oficial (${f}), copiado em ${dataBR(D.textos[id].baixado)}. Mudança feita depois dessa data ainda não aparece.` };
    const alt = (n.alteracoes || []).length;
    return { ok: false, txt: `⚠️ Este texto veio da ${/original|PDF/i.test(f) ? 'publicação original' : 'fonte'} (${f}), que não marca artigo por artigo o que mudou depois. Por isso, a falta de selo aqui NÃO quer dizer que o artigo está em vigor sem mudanças.${alt ? ` Mudanças conhecidas desta norma: ${n.alteracoes.map((a) => `${a.norma} (${dataBR(a.data)})`).join('; ')}.` : ''} Confira no site oficial antes de citar.` };
  }
  async function abrirLeitor(id, artigo, bi, opL) {
    const n = porId[id]; if (!n) return;
    opL = opL || {};
    if (!opL.manterHist) HIST_LT.length = 0;
    vozParar();
    const L = $('#leitor');
    L.hidden = false; document.body.style.overflow = 'hidden';
    L.replaceChildren(el('div', { class: 'lt' }, el('div', { class: 'lt-corpo' }, 'Carregando o texto…')));
    let T;
    try { T = await carregarTexto(id); } catch (e) { L.replaceChildren(el('div', { class: 'lt' }, el('div', { class: 'lt-corpo' }, 'Não foi possível carregar o texto. ', el('a', { href: n.link, target: '_blank', rel: 'noopener' }, 'Abrir no site oficial ↗')))); return; }
    (D.estrutura ? D.estrutura.itens : []).forEach((x) => { EXPL[x.id] = x; });
    const A = construirArvore(id, T);
    let busca = '', filtro = '';
    const corpo = el('div', { class: 'lt-corpo' + (leigo ? ' leigo' : '') });
    const sumario = el('select', { 'aria-label': 'Ir para o artigo' }, el('option', { value: '' }, 'Ir para…'));
    T.blocos.forEach((b, i) => { if (b.k === 'tit' || b.k === 'sec') sumario.append(el('option', { value: 'b' + i }, `${b.r}${b.x ? ' · ' + cortar(b.x, 60) : ''}`)); else if (b.k === 'art') sumario.append(el('option', { value: idArt(b.r) }, `   ${b.r.replace(/\.$/, '')} · ${cortar(b.x, 50)}`)); });
    sumario.addEventListener('change', () => { const a = corpo.querySelector('#' + CSS.escape(sumario.value)); if (a) a.scrollIntoView({ block: 'start' }); sumario.value = ''; });
    const cont = el('span', { class: 'cont' });
    const caixa = el('input', { type: 'search', placeholder: 'Buscar neste texto (ex.: nascente, 30 metros)', 'aria-label': 'Buscar no texto' });
    let tb; caixa.addEventListener('input', () => { clearTimeout(tb); tb = setTimeout(() => { busca = caixa.value.trim(); desenhar(); const m = corpo.querySelector('mark'); if (m) { m.classList.add('atual'); m.scrollIntoView({ block: 'center' }); } }, 220); });
    const prox = el('button', { class: 'nx', onclick: () => { const ms = [...corpo.querySelectorAll('mark')]; if (!ms.length) return; const k = ms.findIndex((m) => m.classList.contains('atual')); ms.forEach((m) => m.classList.remove('atual')); const nx = ms[(k + 1) % ms.length]; nx.classList.add('atual'); nx.scrollIntoView({ block: 'center' }); } }, 'Próximo ↓');
    const chk = el('input', { type: 'checkbox' }); chk.checked = leigo;
    chk.addEventListener('change', () => { leigo = chk.checked; try { localStorage.setItem('geohorus-leis-leigo', leigo ? '1' : '0'); } catch (e) { } corpo.classList.toggle('leigo', leigo); desenhar(); });
    const voz = barraVoz(T, A, corpo);
    const biVisivel = () => { const bs = [...corpo.querySelectorAll('[data-bi]')]; const b = bs.find((d) => d.getBoundingClientRect().bottom > (corpo.getBoundingClientRect().top + 10)); return b ? +b.dataset.bi : 0; };
    LT_ATUAL = { id, biVisivel };
    const ant = HIST_LT.length ? HIST_LT[HIST_LT.length - 1] : null;
    const btVoltar = ant ? el('button', { class: 'lt-volta', onclick: () => { const h = HIST_LT.pop(); abrirLeitor(h.id, null, h.bi, { manterHist: true }); } }, '← Voltar para a ' + nomeCurto(porId[ant.id])) : null;
    const btOuvir = el('button', { class: 'bt-voz', onclick: () => voz.lerDe(biVisivel()) }, '🔊 Ouvir');
    const btBusca = el('button', { class: 'bt-voz bt-busca', 'aria-label': 'Buscar no texto', onclick: () => { topo.classList.toggle('buscando'); if (topo.classList.contains('buscando')) caixa.focus(); } }, '🔍');
    const defs = T.definicoes || [];
    const btConc = defs.length ? el('button', { class: 'bt-voz', onclick: () => abrirBalao([el('h4', {}, '📘 Conceitos que a própria lei define'), el('p', { class: 'conf' }, 'Leia o artigo de conceitos antes do resto: ele muda o sentido das outras regras.'), el('dl', { class: 'conceitos' }, defs.map((d) => [el('dt', {}, d.t[0]), el('dd', {}, d.d, el('span', { class: 'conf' }, ' · ' + d.onde))]))], null, 'form') }, `📘 Conceitos (${defs.length})`) : null;
    const filtros = el('div', { class: 'lt-filtros', role: 'group', 'aria-label': 'Mostrar só' });
    const cob = coberturaSelos(id, T);
    const topo = el('div', { class: 'lt-top', style: `--cor:${revogada(n) ? '#7A624B' : corTema(n)}` },
      btVoltar,
      el('div', { class: 'l1' }, el('h3', {}, `${nomeCurto(n)} · ${n.apelido}`), el('button', { class: 'x', 'aria-label': 'Fechar texto', onclick: fecharLeitor }, '✕')),
      el('div', { class: 'sub' }, T.cabecalho || ''),
      el('div', { class: 'lt-ctl' }, btOuvir, btConc, btBusca, sumario, caixa, prox, cont, el('label', { class: 'tog' }, chk, ' Explicar para leigo')),
      filtros);
    const avisoCob = el('div', { class: 'cob' + (cob.ok ? '' : ' nao') }, cob.txt, CEL() ? el('div', { class: 'dica-toque' }, 'Toque num artigo para marcar ✓ li, 💡 entendi, 📝 anotar ou 🔊 ouvir.') : null);
    function desenhar() {
      const r = blocosTexto(id, T, { leigo, busca, aoOuvir: (bi2) => voz.lerDe(bi2, true) });
      corpo.replaceChildren(avisoCob, ...r.frag);
      cont.textContent = busca ? `${r.total} ${r.total === 1 ? 'resultado' : 'resultados'}` : '';
      const c = r.cont, op = [['', `Tudo (${A.arts} artigos)`], ['rev', `✕ Revogados (${c.rev})`], ['vet', `⊘ Vetados (${c.vet})`], ['alt', `✎ Alterados (${c.alt})`], ['inc', `+ Incluídos (${c.inc})`], ['stf', `⚖ STF (${c.stf})`], ['lig', `↔ Ligados a outras leis (${c.lig})`]];
      filtros.replaceChildren(...op.filter(([k], j) => !k || c[k]).map(([k, t]) => el('button', { class: 'fl' + (filtro === k ? ' on' : ''), 'aria-pressed': filtro === k, onclick: () => { filtro = k; aplicarFiltro(); filtros.querySelectorAll('.fl').forEach((b) => b.classList.toggle('on', b.textContent === t)); } }, t)));
      aplicarFiltro();
      voz.atualizar();
    }
    function aplicarFiltro() {
      const grupos = new Set();
      if (filtro) corpo.querySelectorAll('[data-st]').forEach((d) => { if (d.dataset.st.split(' ').includes(filtro)) grupos.add(d.dataset.ga); });
      corpo.querySelectorAll('[data-ga]').forEach((d) => { d.classList.toggle('oculto', !!filtro && !grupos.has(d.dataset.ga)); });
      corpo.querySelectorAll('.k-tit,.k-sec').forEach((d) => d.classList.toggle('oculto', !!filtro));
    }
    desenhar();
    L.replaceChildren(el('div', { class: 'lt', style: `--cor:${revogada(n) ? '#7A624B' : corTema(n)}` }, topo, corpo, voz.el));
    L.onclick = (e) => { if (e.target === L) fecharLeitor(); };
    corpo.addEventListener('scroll', esconderPop);
    if (artigo || bi != null) {
      const a = bi != null ? corpo.querySelector(`[data-bi="${bi}"]`) : corpo.querySelector('#' + CSS.escape(idArt(artigo)));
      if (a) { a.classList.add('alvo'); requestAnimationFrame(() => a.scrollIntoView({ block: opL.manterHist && !artigo ? 'start' : 'center' })); }
    }
    if (!CEL()) caixa.focus({ preventScroll: true });
  }
  function fecharLeitor() { vozParar(); LT_ATUAL = null; $('#leitor').hidden = true; esconderPop(); document.body.style.overflow = ''; }

  // ---------- catálogo: todas as resoluções do CONAMA ----------
  async function abrirConama() {
    const L = $('#leitor'); L.hidden = false; document.body.style.overflow = 'hidden';
    L.replaceChildren(el('div', { class: 'lt' }, el('div', { class: 'lt-corpo' }, 'Carregando o catálogo…')));
    let C;
    try { C = await carregarConama(); } catch (e) { L.replaceChildren(el('div', { class: 'lt' }, el('div', { class: 'lt-corpo' }, 'Não foi possível carregar o catálogo.'))); return; }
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
            r.id && D.textos && D.textos[r.id] ? el('button', { onclick: () => abrirLeitor(r.id) }, '📖 Ler aqui') : !r.id && r.tx ? el('button', { onclick: () => lerConama(r) }, '📖 Ler aqui') : null,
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
    let t; $('#q').addEventListener('input', (e) => { clearTimeout(t); t = setTimeout(() => { st.q = e.target.value; render(); if (st.vista !== 'lista') enquadrar(true); }, 160); });
    $('#q').addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); e.target.blur(); document.querySelector('.barra').scrollIntoView({ behavior: 'smooth' }); } });
    $('#tema').addEventListener('change', (e) => { st.tema = e.target.value; render(); enquadrar(); });
    $('#esfera').addEventListener('change', (e) => { st.esfera = e.target.value; render(); enquadrar(); });
    $('#uf').addEventListener('change', (e) => { st.uf = e.target.value; render(); enquadrar(); });
    $('#antigas').addEventListener('change', (e) => { st.antigas = e.target.checked; render(); enquadrar(); });
    $('#ligacoes').addEventListener('change', (e) => { st.ligacoes = e.target.checked; render(); });
    $('#vMapa').addEventListener('click', () => { st.vista = 'mapa'; render(); enquadrar(); });
    $('#vLista').addEventListener('click', () => { st.vista = 'lista'; render(); });
    $('#vRede').addEventListener('click', () => { st.vista = 'rede'; fecharBalao(); render(); });
    $('#vMapa').addEventListener('click', () => { REDE.isolar = null; });
    ligarRede();
    $('#btnFiltros').addEventListener('click', () => { const f = $('#filtros'); const ab = f.classList.toggle('aberto'); $('#btnFiltros').setAttribute('aria-expanded', ab); medirBarra(); });
    $('#btnHier').addEventListener('click', abrirHierarquia);
    $('#btnEstudo').addEventListener('click', abrirEstudos);
    $('#btnFoco').addEventListener('click', () => abrirPerfil(false));
    $('#btnSimulado').addEventListener('click', abrirSimulado);
    $('#btnCores').addEventListener('click', abrirCores);
    const rcm = $('#rCorModo'); if (rcm) { rcm.value = modoCor(); rcm.addEventListener('change', () => { EST.cor.modo = rcm.value; salvar(); redesenharCores(); }); }
    $('#btnConama').addEventListener('click', () => (D.indice ? abrirIndice() : abrirConama()));
    atualizarContador();
    $('#veu').addEventListener('click', fecharFicha);
    document.addEventListener('keydown', (e) => { if (e.key !== 'Escape') return; if (!$('#pop').hidden) esconderPop(); else if (!$('#balao').hidden) { fecharBalao(); if (st.ligando && $('#ligbar').hidden) st.ligando = null; } else if (st.ligando) cancelarLigacao(); else if (!$('#leitor').hidden) fecharLeitor(); else if (!$('#ficha').hidden) fecharFicha(); });
    document.addEventListener('click', (e) => { if (!e.target.closest('#pop')) esconderPop(); if (!e.target.closest('#balao, #pop, .no, #ligbar, #redeCanvas')) { if (!$('#balao').hidden && $('#balao').classList.contains('form')) return; fecharBalao(); } });
  }
  function marcarChips() { document.querySelectorAll('#chips .chip').forEach((c) => c.setAttribute('aria-pressed', st.assuntos.has(c.dataset.a))); }
  function marcarAssunto(a, so) {
    if (so) st.assuntos = new Set([a]); else if (st.assuntos.has(a)) st.assuntos.delete(a); else st.assuntos.add(a);
    marcarChips(); render(); if (st.vista !== 'lista') enquadrar(true);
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
    if (p.get('vista') === 'rede') st.vista = 'rede';
    const n = p.get('norma'); if (n && porId[n]) st.sel = n;
  }
  function escreverURL() {
    const p = new URLSearchParams();
    if (st.q) p.set('q', st.q); if (st.tema) p.set('tema', st.tema); if (st.esfera) p.set('esfera', st.esfera); if (st.uf) p.set('uf', st.uf);
    if (!st.antigas) p.set('antigas', '0'); if (!st.ligacoes) p.set('ligacoes', '0'); if (st.assuntos.size) p.set('assunto', [...st.assuntos].join(','));
    if (st.vista !== (CEL() ? 'lista' : 'mapa')) p.set('vista', st.vista === 'lista' ? 'arvore' : st.vista);
    if (st.sel) p.set('norma', st.sel);
    const s = p.toString();
    try { history.replaceState(null, '', s ? '?' + s : location.pathname); } catch (e) { /* prévia em moldura */ }
  }

  // ---------- zoom e arrasto ----------
  let arrastou = false;
  function aplicarVista() { $('#cena').setAttribute('transform', `translate(${vista.x},${vista.y}) scale(${vista.k})`); if (ancora) posicionarBalao(); }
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
    if (st.vista === 'rede') { if (REDE.raf) REDE.ajustar = true; else ajustarRede(); return; }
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
    const box = $('#mapa').getBoundingClientRect();
    if ((b.y1 - b.y0) * (CEL() ? 0.5 : 0.62) > box.height - 40 || (b.x1 - b.x0) * (CEL() ? 0.5 : 0.62) > box.width * 1.6) { centrarNo(nos[0].n.id); return; }
    encaixar(b, nos.length > 1 ? 200 : 0);
  }
  // põe um nó à esquerda, um pouco acima do meio, sem mudar muito o zoom
  function centrarNo(id) {
    const no = noPor[id]; const box = $('#mapa').getBoundingClientRect(); if (!no || !box.width) return;
    vista.k = Math.max(vista.k, CEL() ? 0.7 : 0.85);
    vista.x = Math.min(box.width * 0.5, box.width * 0.08 + 0) - no.x * vista.k;
    vista.y = box.height * 0.38 - no.y * vista.k;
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

  // ======================================================================
  // v8 · leitura artigo por artigo: selos (revogado, vetado, alterado, STF),
  // ligações de cada artigo com outras leis e leitura em voz alta.
  // Regra: o selo só aparece quando o próprio texto oficial copiado diz
  // (nota do Planalto/Câmara/ALEPE ou "(VETADO)"/"(Revogado)" no dispositivo).
  // ======================================================================
  const FAM = (tipo) => { const t = semAcento(tipo || ''); return /^lei complementar/.test(t) ? 'lc' : /^decreto-lei/.test(t) ? 'dl' : /^decreto/.test(t) ? 'dec' : /^medida/.test(t) ? 'mp' : /^resolu/.test(t) ? 'res' : /^instru/.test(t) ? 'in' : /^lei/.test(t) ? 'lei' : 'x'; };
  const numNorm = (s) => String(s || '').replace(/\./g, '').replace(/^0+(?=\d)/, '').toUpperCase();
  const RX_REF = /\b(Lei Complementar|Decreto-Lei|Decreto Legislativo|Decreto|Lei|Medida Provis[óo]ria|Resolu[çc][ãa]o(?:\s+(?:do\s+)?CONAMA)?|Instru[çc][ãa]o Normativa(?:\s+(?:do\s+)?(?:IBAMA|MMA|ICMBio))?)\s*(?:Federal\s+|Estadual\s+)?(?:n[º°o.]{0,2}\s*|N[º°]\s*)?(\d[\d.]*(?:-\d+)?(?:\/\d{2,4})?)([^;)\]]{0,40})/gi;
  const RX_STF = /\b(ADI|ADIN|ADC|ADPF)\s*(?:n[º°o.]{0,2}\s*)?(\d[\d.]*)/i;
  const IDX_N = {}; // família|número -> normas
  function indexarNormas() {
    D.normas.forEach((n) => { const k = FAM(n.tipo) + '|' + numNorm(String(n.numero).split('/')[0]); (IDX_N[k] = IDX_N[k] || []).push(n); });
  }
  // acha na base a norma citada num texto (ou null). origem = norma onde a citação está.
  function acharCitada(tipoTxt, numTxt, resto, origem) {
    let fam = FAM(tipoTxt);
    const [num, anoBarra] = String(numTxt).split('/');
    const ano = anoBarra ? (anoBarra.length === 2 ? (+anoBarra > 30 ? '19' : '20') + anoBarra : anoBarra) : ((resto || '').match(/\b(19|20)\d{2}\b/) || [])[0];
    if (fam === 'res' && !/conama/i.test(tipoTxt) && !(origem && /CONAMA/.test(origem.tipo))) return { fam, num, ano, n: null };
    const cands = (IDX_N[fam + '|' + numNorm(num)] || []).filter((n) => !ano || String(n.data || '').slice(0, 4) === ano);
    if (!cands.length) return { fam, num, ano, n: null };
    const ufO = origem && origem.esfera === 'estadual' ? (origem.uf || [])[0] : null;
    const mesma = cands.filter((n) => (n.esfera === 'estadual' ? (n.uf || [])[0] === ufO : !ufO || !/estadual/i.test(tipoTxt)));
    const fed = cands.filter((n) => n.esfera === 'federal');
    const esc = ufO ? (mesma.find((n) => n.esfera === 'estadual') || (!ano && mesma.length ? null : fed[0])) : fed[0];
    return { fam, num, ano, n: esc || null };
  }
  const urlLexml = (q) => 'https://www.lexml.gov.br/busca/search?keyword=' + encodeURIComponent(q);
  const urlSTF = (cls, num) => `https://portal.stf.jus.br/processos/listarProcessos.asp?classe=${cls === 'ADIN' ? 'ADI' : cls}&numeroProcesso=${String(num).replace(/\./g, '')}`;
  const TIPO_SELO = [
    ['stf', /inconstitucional|\bADI\b|\bADIN\b|\bADC\b|\bADPF\b|\bSTF\b/i, 'STF', '⚖'],
    ['rev', /revogad/i, 'Revogado', '✕'],
    ['vet', /vetad|partes vetadas/i, 'Vetado', '⊘'],
    ['alt', /reda[çc][ãa]o (dada|alterada)|com reda[çc][ãa]o|alterad|renumerad|transformad|nova reda/i, 'Alterado', '✎'],
    ['inc', /inclu[íi]d|acrescid|acrescentad/i, 'Incluído depois', '+'],
    ['vig', /vig[êe]ncia|produz(ir)? efeito|entra(r)? em vigor/i, 'Vigência', '⏱'],
    ['reg', /regulament/i, 'Regulamento', '⚙'],
  ];
  function lerNota(nota, origem) {
    const t = (TIPO_SELO.find(([, rx]) => rx.test(nota)) || ['nota', null, 'Nota', 'ℹ']);
    const s = { tipo: t[0], nome: t[2], ic: t[3], txt: nota, alvo: null, link: null };
    const stf = nota.match(RX_STF);
    if (stf) { s.alvo = `${stf[1] === 'ADIN' ? 'ADI' : stf[1]} ${stf[2]}`; s.link = urlSTF(stf[1].toUpperCase(), stf[2]); return s; }
    RX_REF.lastIndex = 0; const m = RX_REF.exec(nota);
    if (m) {
      const c = acharCitada(m[1], m[2], m[3], origem);
      if (c.n && c.n.id !== origem.id) { s.norma = c.n.id; s.alvo = nomeCurto(c.n); s.link = c.n.link; }
      else { s.alvo = `${m[1]} ${m[2]}${c.ano && !/\//.test(m[2]) ? '/' + c.ano : ''}`; s.link = urlLexml(`${m[1]} ${String(m[2]).split('/')[0]} ${c.ano || ''}`.trim()); }
    }
    return s;
  }
  // situação de um bloco: lista de selos (o primeiro manda na cor)
  function selosDe(b, origem) {
    const out = (b.notas || []).map((nt) => lerNota(nt, origem));
    if (/^\(?\s*vetad/i.test(b.x || '') && !out.some((s) => s.tipo === 'vet')) out.unshift({ tipo: 'vet', nome: 'Vetado', ic: '⊘', txt: 'O próprio texto oficial traz “(VETADO)”.', alvo: null, link: null });
    if (/^\(?\s*revogad/i.test(b.x || '') && !out.some((s) => s.tipo === 'rev')) out.unshift({ tipo: 'rev', nome: 'Revogado', ic: '✕', txt: 'O próprio texto oficial traz “(Revogado)”, sem dizer por qual norma.', alvo: null, link: null });
    const ordem = ['stf', 'rev', 'vet', 'alt', 'inc', 'vig', 'reg', 'nota'];
    return out.sort((a, c) => ordem.indexOf(a.tipo) - ordem.indexOf(c.tipo));
  }
  function seloEl(s) {
    const bt = el('button', { class: 'selo s-' + s.tipo, title: s.txt }, el('i', {}, s.ic), ' ', s.nome, s.alvo ? el('span', { class: 'sa' }, (s.tipo === 'stf' ? ' · ' : s.tipo === 'reg' ? ' por ' : ' pela ') + s.alvo) : null);
    bt.addEventListener('click', (ev) => { ev.stopPropagation(); balaoSelo(s, bt); });
    return bt;
  }
  const EXPL_SELO = {
    rev: 'Este dispositivo não vale mais. Ele foi revogado (retirado) por outra norma. O texto continua aparecendo no texto oficial só como histórico. Quando a norma nova diz “fica revogado o art. X”, a revogação é expressa; quando só diz “revogam-se as disposições em contrário”, é tácita e depende de interpretação.',
    vet: 'O presidente (ou o governador) vetou este trecho quando a lei foi sancionada. Ele nunca entrou em vigor, a não ser que o veto tenha sido derrubado depois pelo Congresso ou pela Assembleia.',
    alt: 'O texto que você está lendo é a redação atual, escrita por uma norma posterior. Para fatos antigos, vale a redação da época do fato: confira o histórico no texto oficial.',
    inc: 'Este trecho não existia na versão original. Foi acrescentado depois pela norma indicada.',
    stf: 'O Supremo Tribunal Federal julgou (ou está julgando) se este trecho é compatível com a Constituição. Uma decisão do STF pode tirar o efeito de um artigo mesmo sem lei nova. Abra o processo para ver o resultado.',
    vig: 'A nota trata de quando este trecho passa a valer.',
    reg: 'Este trecho foi detalhado por um regulamento (decreto ou outra norma de baixo).',
    nota: 'Nota do texto oficial.',
  };
  function balaoSelo(s, ancora) {
    abrirBalao([el('div', { class: 'bn-num s-' + s.tipo }, s.ic + ' ' + s.nome), el('p', {}, EXPL_SELO[s.tipo]),
      el('p', { class: 'conf' }, 'O que diz o texto oficial: ', el('i', {}, s.txt)),
      el('div', { class: 'bn-acoes' }, s.norma && D.textos[s.norma] ? botao('📖 Ler a ' + nomeCurto(porId[s.norma]), () => { fecharBalao(); irParaLei(s.norma); }, 'pri') : null,
        s.norma ? botao('Ficha da norma', () => { fecharBalao(); fecharLeitor(); abrirFicha(s.norma, { centrar: true }); }) : null,
        s.link ? el('a', { class: 'bb', href: s.link, target: '_blank', rel: 'noopener' }, s.tipo === 'stf' ? 'Processo no STF ↗' : s.norma ? 'Texto oficial ↗' : 'Procurar no LexML ↗') : null)], null, 'form');
  }
  // citações de outras normas dentro do texto do dispositivo
  function citacoesNoTexto(x, origem) {
    const out = []; if (!x) return out; RX_REF.lastIndex = 0; let m;
    while ((m = RX_REF.exec(x))) {
      const c = acharCitada(m[1], m[2], m[3], origem);
      if (!c.n || c.n.id === origem.id) continue;
      const antes = x.slice(Math.max(0, m.index - 45), m.index);
      const a = [...antes.matchAll(/\bart(?:igo)?s?\.?\s*(\d+)\s*[º°o]?(-[A-Z])?/gi)].pop();
      out.push({ n: c.n.id, art: a ? 'Art. ' + a[1] + (a[2] || '') : null });
    }
    const vis = new Set(); return out.filter((o) => { const k = o.n + (o.art || ''); if (vis.has(k)) return false; vis.add(k); return true; });
  }
  function chipsLigacao(id, chave, b) {
    const n = porId[id], chips = [];
    todasLigArt().filter((l) => (l.de.n === id && l.de.c === chave) || (l.para.n === id && l.para.c === chave)).forEach((l) => {
      const o = l.de.n === id && l.de.c === chave ? l.para : l.de; if (!porId[o.n]) return;
      const tr = TR[l.tipo];
      const c = el('button', { class: 'lig-chip' + (l.minha ? ' minha' : ''), title: l.texto || '' }, el('b', {}, '↔ '), `${tr ? (o === l.para ? tr.ida : tr.volta) + ' ' : 'liga com '}`, el('u', {}, refPonta(o)));
      c.addEventListener('click', (ev) => { ev.stopPropagation(); abrirBalao([el('h4', {}, `${nomeCurto(n)} ↔ ${nomeCurto(porId[o.n])}`), linhaLig(l, { n: id, c: chave }),
        el('div', { class: 'bn-acoes' }, D.textos[o.n] ? botao('📖 Ir para ' + refPonta(o), () => { fecharBalao(); irParaLei(o.n, { chave: o.c }); }, 'pri') : null)], null, 'form'); });
      chips.push(c);
    });
    citacoesNoTexto(b.x, n).forEach((c) => {
      if (chips.length > 7) return; const alvo = porId[c.n];
      const ch = el('button', { class: 'lig-chip cita' }, el('b', {}, '📎 '), 'cita ', el('u', {}, `${c.art ? c.art.toLowerCase().replace('art.', 'art.') + ' da ' : ''}${nomeCurto(alvo)}`), el('span', { class: 'ap' }, ' · ' + cortar(alvo.apelido, 38)));
      ch.addEventListener('click', (ev) => { ev.stopPropagation(); if (D.textos[c.n]) irParaLei(c.n, { artigo: c.art }); else { fecharLeitor(); abrirFicha(c.n, { centrar: true }); } });
      chips.push(ch);
    });
    return chips.length ? el('div', { class: 'ligs' }, chips) : null;
  }
  // histórico do leitor (para voltar à lei anterior depois de seguir uma ligação)
  const HIST_LT = [];
  let LT_ATUAL = null;
  function irParaLei(id, op) {
    op = op || {};
    if (LT_ATUAL && LT_ATUAL.id !== id) HIST_LT.push({ id: LT_ATUAL.id, bi: LT_ATUAL.biVisivel() });
    let bi = null;
    if (op.chave && ARV[id]) { const no = ARV[id].nos[id + '::' + op.chave]; if (no) bi = no.bi; }
    abrirLeitor(id, op.artigo || null, bi, { manterHist: true });
  }

  // ---------- leitura em voz alta (voz do próprio aparelho, sem servidor) ----------
  const VOZ = { fila: [], i: 0, rodando: false, token: 0, rate: 1, aoMudar: null, corpo: null };
  const temVoz = () => 'speechSynthesis' in window && 'SpeechSynthesisUtterance' in window;
  function vozPT() {
    if (!temVoz()) return null;
    const vs = speechSynthesis.getVoices().filter((v) => /^pt/i.test(v.lang));
    return vs.find((v) => /pt[-_]BR/i.test(v.lang) && /google|luciana|francisca|thalita|natural|online/i.test(v.name)) || vs.find((v) => /pt[-_]BR/i.test(v.lang)) || vs[0] || null;
  }
  if (temVoz()) { try { speechSynthesis.getVoices(); speechSynthesis.addEventListener('voiceschanged', () => { if (VOZ.aoMudar) VOZ.aoMudar(); }); } catch (e) { } }
  const ROM = { I: 1, V: 5, X: 10, L: 50, C: 100, D: 500, M: 1000 };
  const romano = (s) => { let t = 0; for (let i = 0; i < s.length; i++) { const a = ROM[s[i]], b = ROM[s[i + 1]] || 0; t += a < b ? -a : a; } return t; };
  function paraFala(b) {
    let r = String(b.r || '').trim(), rot = '';
    if (b.k === 'art') rot = 'Artigo ' + r.replace(/^Art\.?\s*/i, '').replace(/\.$/, '') + '. ';
    else if (b.k === 'par') rot = /nico/i.test(r) ? 'Parágrafo único. ' : 'Parágrafo ' + r.replace(/§\s*/, '').replace(/\.$/, '') + '. ';
    else if (b.k === 'inc') { const m = r.match(/^([IVXLCDM]+)/); rot = m ? 'Inciso ' + romano(m[1]) + '. ' : r + '. '; }
    else if (b.k === 'ali') rot = 'Alínea ' + r.replace(/\)\s*$/, '') + '. ';
    else if (b.k === 'ite') rot = 'Item ' + r.replace(/[.)\s]+$/, '') + '. ';
    else if (b.k === 'pena') rot = '';
    else if (b.k === 'tit' || b.k === 'sec') rot = r + (b.x ? '. ' : '');
    const x = String(b.x || '').replace(/\(\s*VETADO\s*\)/gi, 'vetado').replace(/\(\s*revogad[oa]s?\s*\)/gi, 'revogado')
      .replace(/§§/g, 'parágrafos ').replace(/§\s*/g, 'parágrafo ').replace(/\barts\.\s*/gi, 'artigos ').replace(/\bart\.\s*/gi, 'artigo ')
      .replace(/\bn[º°]\s*/gi, 'número ').replace(/\binc\.\s*/gi, 'inciso ').replace(/\bha\b/g, 'hectares').replace(/(\d)\s?m\b/g, '$1 metros').replace(/(\d)\s?km\b/g, '$1 quilômetros').replace(/\s+/g, ' ');
    return (rot + x).trim();
  }
  function pedacos(s) { const out = []; let rest = s; while (rest.length > 230) { let k = rest.lastIndexOf('; ', 230); if (k < 80) k = rest.lastIndexOf('. ', 230); if (k < 80) k = rest.lastIndexOf(', ', 230); if (k < 80) k = 230; out.push(rest.slice(0, k + 1)); rest = rest.slice(k + 1).trim(); } if (rest) out.push(rest); return out; }
  function vozParar() { VOZ.token++; VOZ.rodando = false; if (temVoz()) speechSynthesis.cancel(); document.querySelectorAll('.falando').forEach((e) => e.classList.remove('falando')); if (VOZ.aoMudar) VOZ.aoMudar(); }
  function vozFalar(i) {
    if (!temVoz()) return;
    const tk = ++VOZ.token; speechSynthesis.cancel();
    VOZ.i = i; VOZ.rodando = true;
    const item = VOZ.fila[i]; if (!item) { vozParar(); return; }
    document.querySelectorAll('.falando').forEach((e) => e.classList.remove('falando'));
    const div = VOZ.corpo && VOZ.corpo.querySelector(`[data-bi="${item.bi}"]`);
    if (div) { div.classList.add('falando'); const r = div.getBoundingClientRect(); if (r.top < 90 || r.bottom > innerHeight - 90) div.scrollIntoView({ block: 'center', behavior: 'smooth' }); }
    if (VOZ.aoMudar) VOZ.aoMudar();
    const ps = pedacos(item.fala); let j = 0;
    const v = vozPT();
    const prox = () => {
      if (tk !== VOZ.token) return;
      if (j >= ps.length) { if (i + 1 < VOZ.fila.length && !(VOZ.soArt && VOZ.fila[i + 1].art !== item.art)) vozFalar(i + 1); else vozParar(); return; }
      const u = new SpeechSynthesisUtterance(ps[j++]); u.lang = v ? v.lang : 'pt-BR'; if (v) u.voice = v; u.rate = VOZ.rate;
      u.onend = prox; u.onerror = (e) => { if (tk === VOZ.token && e.error !== 'interrupted' && e.error !== 'canceled') prox(); };
      speechSynthesis.speak(u);
    };
    prox();
  }
  function montarFilaVoz(T, A) {
    let art = -1; const fila = [];
    T.blocos.forEach((b, bi) => { if (b.k === 'art') art = bi; const f = paraFala(b); if (f) fila.push({ bi, art, fala: f, k: b.k }); });
    return fila;
  }
  function barraVoz(T, A, corpo) {
    const bar = el('div', { class: 'voz', hidden: true, role: 'region', 'aria-label': 'Leitura em voz alta' });
    const rot = el('span', { class: 'vz-rot' });
    const btPlay = el('button', { class: 'vz-b grande', 'aria-label': 'Pausar ou continuar' }, '⏸');
    const btAnt = el('button', { class: 'vz-b', 'aria-label': 'Artigo anterior', title: 'Artigo anterior' }, '⏮');
    const btProx = el('button', { class: 'vz-b', 'aria-label': 'Próximo artigo', title: 'Próximo artigo' }, '⏭');
    const btParar = el('button', { class: 'vz-b', 'aria-label': 'Parar e fechar', title: 'Parar' }, '⏹');
    const vel = el('select', { class: 'vz-vel', 'aria-label': 'Velocidade' }, [0.8, 1, 1.2, 1.5].map((r) => el('option', { value: r, selected: r === VOZ.rate }, r === 1 ? 'normal' : r + 'x')));
    const aviso = el('div', { class: 'vz-aviso', hidden: true });
    bar.append(el('div', { class: 'vz-l' }, btAnt, btPlay, btProx, btParar, vel, rot), aviso);
    VOZ.fila = montarFilaVoz(T, A); VOZ.corpo = corpo;
    const atualizar = () => {
      const it = VOZ.fila[VOZ.i];
      btPlay.textContent = VOZ.rodando ? '⏸' : '▶'; btPlay.setAttribute('aria-label', VOZ.rodando ? 'Pausar' : 'Continuar');
      rot.textContent = it ? (VOZ.rodando ? 'Lendo ' : 'Parado em ') + (it.art >= 0 ? T.blocos[it.art].r.replace(/\.$/, '') : 'início') : '';
      const v = vozPT();
      if (!temVoz()) { aviso.hidden = false; aviso.textContent = 'Este navegador não lê em voz alta. Tente o Chrome, o Edge ou o Safari atualizados.'; }
      else if (speechSynthesis.getVoices().length && !v) { aviso.hidden = false; aviso.textContent = '⚠️ Este aparelho não tem voz em português instalada, então a leitura pode sair com sotaque de outra língua. No Android: Configurações › Idioma › Saída de texto para fala › Português (Brasil). No Windows: Configurações › Hora e idioma › Fala.'; }
      else aviso.hidden = true;
    };
    VOZ.aoMudar = atualizar;
    const artIdx = (dir) => { const atual = VOZ.fila[VOZ.i] ? VOZ.fila[VOZ.i].art : -1; const arts = [...new Set(VOZ.fila.map((f) => f.art))]; let k = arts.indexOf(atual) + dir; k = Math.max(0, Math.min(arts.length - 1, k)); return VOZ.fila.findIndex((f) => f.art === arts[k]); };
    btPlay.addEventListener('click', () => { if (VOZ.rodando) { VOZ.token++; VOZ.rodando = false; speechSynthesis.cancel(); atualizar(); } else vozFalar(VOZ.i); });
    btAnt.addEventListener('click', () => { VOZ.soArt = false; vozFalar(Math.max(0, artIdx(-1))); });
    btProx.addEventListener('click', () => { VOZ.soArt = false; vozFalar(Math.max(0, artIdx(1))); });
    btParar.addEventListener('click', () => { vozParar(); bar.hidden = true; });
    vel.addEventListener('change', () => { VOZ.rate = +vel.value; if (VOZ.rodando) vozFalar(VOZ.i); });
    return {
      el: bar,
      lerDe(bi, soArt) { bar.hidden = false; VOZ.soArt = !!soArt; let k = VOZ.fila.findIndex((f) => f.bi >= bi); if (k < 0) k = 0; vozFalar(k); },
      atualizar,
    };
  }
  // ---------- v8 · perfil: o que a pessoa quer fazer aqui (concurso, trabalho, pesquisa, só ler) ----------
  // Destaca primeiro as normas do foco escolhido, sem esconder as outras.
  // Concursos: lista de normas tirada do conteúdo programático do edital oficial (link e data no próprio item).
  // Áreas de trabalho: sugestão da GEO HORUS (por assunto), mostrada como sugestão.
  let FOCO = new Map(); // id -> motivo
  function calcularFoco() {
    FOCO = new Map(); const P = EST.perfil; if (!P || !D.perfis) return;
    if (P.concurso) { const c = (D.perfis.concursos || []).find((x) => x.id === P.concurso); if (c) c.normas.forEach((x) => { if (x.id && porId[x.id]) FOCO.set(x.id, 'Cobrada no ' + c.edital_curto); }); }
    if (P.area) { const a = (D.perfis.areas || []).find((x) => x.id === P.area); if (a) D.normas.forEach((n) => { if (revogada(n) || FOCO.has(n.id)) return; if ((a.ids || []).includes(n.id) || (n.assuntos || []).some((s) => (a.assuntos || []).includes(s))) FOCO.set(n.id, 'Sugerida para ' + a.nome.toLowerCase()); }); }
  }
  const noFoco = (id) => FOCO.has(id);
  function rotuloPerfil() {
    const P = EST.perfil; if (!P || !D.perfis) return null;
    const o = (D.perfis.objetivos || []).find((x) => x.id === P.objetivo);
    const c = P.concurso && (D.perfis.concursos || []).find((x) => x.id === P.concurso);
    const a = P.area && (D.perfis.areas || []).find((x) => x.id === P.area);
    return [o && o.curto, c && c.orgao, a && a.curto].filter(Boolean).join(' · ');
  }
  function abrirPerfil(primeiraVez) {
    const L = $('#leitor'); L.hidden = false; document.body.style.overflow = 'hidden';
    const P = Object.assign({}, EST.perfil || {});
    const corpo = el('div', { class: 'lt-corpo perfil' });
    const salvarFoco = () => { EST.perfil = Object.assign({ em: hojeISO() }, P); salvar(); calcularFoco(); fecharLeitor(); atualizarBotaoFoco(); render(); };
    const pular = () => { if (!EST.perfil) { EST.perfil = { objetivo: 'ler', em: hojeISO(), pulou: true }; salvar(); } fecharLeitor(); atualizarBotaoFoco(); };
    function passo() {
      const PF = D.perfis;
      const op = (sel, v, txt, sub, fn) => el('button', { class: 'pf-op' + (sel ? ' on' : ''), 'aria-pressed': !!sel, onclick: fn }, el('b', {}, txt), sub ? el('span', {}, sub) : null);
      const blocos = [
        el('p', { class: 'pf-intro' }, primeiraVez ? 'Antes de começar: o que você quer fazer aqui? As leis do seu foco aparecem primeiro e com ⭐. As outras continuam todas lá. Dá para trocar quando quiser no botão “⭐ Meu foco”.' : 'Escolha o seu foco. As leis dele aparecem primeiro e com ⭐; as outras continuam todas lá.'),
        el('div', { class: 'pf-grade' }, PF.objetivos.map((o) => op(P.objetivo === o.id, o.id, o.nome, o.sub, () => { P.objetivo = o.id; if (o.id !== 'concurso') delete P.concurso; if (o.id === 'ler') delete P.area; passo(); }))),
      ];
      if (P.objetivo === 'concurso') {
        blocos.push(el('h4', {}, 'Qual concurso?'),
          el('p', { class: 'conf' }, `Conferido em ${dataBR(PF.concursos_conferido)}: ${PF.concursos.some((c) => c.situacao === 'inscricoes_abertas') ? 'há concurso com inscrição aberta (marcado abaixo).' : 'nenhum destes está com inscrição aberta. A lista de leis vem do último edital de cada um, que costuma se repetir no próximo.'}`),
          el('div', { class: 'pf-lista' }, PF.concursos.map((c) => op(P.concurso === c.id, c.id, c.titulo, `${c.situacao === 'inscricoes_abertas' ? '🟢 Inscrições abertas' : 'Último edital'}: ${c.edital}, ${c.banca}, publicado em ${dataBR(c.publicado)} · ${c.normas.filter((x) => x.id).length} leis do edital já estão no site`, () => { P.concurso = c.id; passo(); }))));
      }
      if (P.objetivo && P.objetivo !== 'ler') {
        blocos.push(el('h4', {}, P.objetivo === 'concurso' ? 'Quer somar uma área? (opcional)' : 'Qual a sua área?'),
          el('p', { class: 'conf' }, 'Sugestão nossa, pelos assuntos das leis. Não é lista oficial.'),
          el('div', { class: 'pf-grade' }, PF.areas.map((a) => op(P.area === a.id, a.id, a.nome, a.sub, () => { P.area = P.area === a.id ? undefined : a.id; passo(); }))));
      }
      blocos.push(el('div', { class: 'pf-acoes' }, el('button', { class: 'bt-est on', onclick: salvarFoco, disabled: !P.objetivo }, 'Pronto'), el('button', { class: 'bt-est', onclick: pular }, primeiraVez ? 'Pular, só quero ver o mapa' : 'Fechar sem mudar'),
        EST.perfil && !primeiraVez ? el('button', { class: 'bt-est', onclick: () => { delete EST.perfil; salvar(); calcularFoco(); fecharLeitor(); atualizarBotaoFoco(); render(); } }, 'Tirar o foco') : null));
      corpo.replaceChildren(...blocos);
    }
    passo();
    L.replaceChildren(el('div', { class: 'lt lt-perfil', style: '--cor:#0B3439' }, el('div', { class: 'lt-top' }, el('div', { class: 'l1' }, el('h3', {}, '⭐ Seu foco'), el('button', { class: 'x', 'aria-label': 'Fechar', onclick: pular }, '✕')),
      el('div', { class: 'sub' }, 'Leva 10 segundos e fica só neste aparelho')), corpo));
    L.onclick = (e) => { if (e.target === L) pular(); };
  }
  function atualizarBotaoFoco() { const b = $('#btnFoco'); if (!b) return; const r = rotuloPerfil(); b.classList.toggle('on', !!(EST.perfil && FOCO.size)); b.title = r ? 'Seu foco: ' + r : 'Escolher o seu foco'; }
  function blocoFocoLista() {
    if (!FOCO.size) return null;
    const ids = [...FOCO.keys()].filter((i) => porId[i] && visivel(porId[i]));
    const P = EST.perfil, c = P.concurso && D.perfis.concursos.find((x) => x.id === P.concurso);
    const faltam = c ? c.normas.filter((x) => !x.id) : [];
    return el('section', { class: 'foco-lista' }, el('h3', {}, `⭐ Para o seu foco (${ids.length})`, el('button', { class: 'bb', onclick: () => abrirPerfil(false) }, 'trocar')),
      c ? el('p', { class: 'conf' }, `${c.situacao === 'inscricoes_abertas' ? '🟢 Inscrições abertas' : 'Último edital'}: ${c.edital} (${c.banca}), publicado em ${dataBR(c.publicado)}. `, el('a', { href: c.link, target: '_blank', rel: 'noopener' }, 'Ver o edital ↗')) : null,
      el('ul', {}, ids.map((i) => { const n = porId[i]; return el('li', {}, el('button', { class: 'item', style: `--cor:${corTema(n)}`, onclick: () => abrirLei(i) }, el('span', { class: 't' }, '⭐ ' + nomeCurto(n)), el('span', { class: 'a' }, n.apelido), el('span', { class: 'rs' }, FOCO.get(i)))); })),
      faltam.length ? el('details', { class: 'faltam' }, el('summary', {}, `Mais ${faltam.length} normas do edital que ainda não estão no site`), el('ul', {}, faltam.map((x) => el('li', {}, x.texto, ' · ', el('a', { href: urlLexml(x.texto), target: '_blank', rel: 'noopener' }, 'procurar no LexML ↗'))))) : null);
  }
  // abrir uma lei pela lista: com texto, vai direto para a leitura artigo por artigo
  function abrirLei(id) { const n = porId[id]; if (n && D.textos && D.textos[id]) { HIST_LT.length = 0; abrirLeitor(id); } else abrirFicha(id); }
  // ---------- estudante: simulado feito só com o texto das normas ----------
  // Regra: toda pergunta sai de um trecho real do texto (ou de uma ligação conferida da base).
  // A resposta certa é sempre o que está escrito no dispositivo citado no gabarito. Nada é inventado:
  // até as alternativas erradas são números, artigos ou normas que existem no próprio texto da base.
  const SIM_UNID = [['%', /^(%|por cento)$/], ['m', /^(m|metros?)$/], ['km', /^(km|quilometros?)$/], ['ha', /^(ha|hectares?)$/], ['ano', /^anos?$/], ['mes', /^(mes|meses)$/],
    ['dia', /^dias?$/], ['hora', /^horas?$/], ['mf', /^modulos? fisca(l|is)$/], ['grau', /^graus?$/], ['cm', /^(cm|centimetros?)$/]];
  const RX_NUM = /\b\d{1,4}(?:[.,]\d{1,3})?(?:\s?\([^()]{2,60}\))?\s?(?:%|por cento|metros?|m(?![a-zà-ú\d])|quil[ôo]metros?|km|hectares?|ha(?![a-zà-ú])|anos?|dias?|meses|m[êe]s|horas?|m[óo]dulos? fisca(?:l|is)|graus?|cent[íi]metros?|cm)(?![a-zà-ú])/gi;
  function unidNum(s) {
    const u = semAcento(s).replace(/\([^)]*\)/g, ' ').replace(/^[\d.,\s]+/, '').trim();
    const f = SIM_UNID.find(([, rx]) => rx.test(u)); return f ? f[0] : null;
  }
  const valorNum = (s) => semAcento(s).replace(/\([^)]*\)/g, '').match(/[\d.,]+/)[0].replace(/\./g, '').replace(',', '.');
  const embaralhar = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const ruimSim = (x) => !x || x.length < 45 || /^\(?\s*(vetad|revogad)/i.test(x) || /entra(r[áa])? em vigor|revogam-se|revogadas as disposi|ficam revogad|^["“]/i.test(x);

  // o que entra no simulado: leis marcadas (lida ou entendida) e artigos marcados
  function escopoSim(modo, alvo) {
    const leis = new Map(); // id -> null (lei inteira) ou Set(chaves de artigo)
    const pega = (id, c) => { if (!D.textos[id] || !porId[id]) return; if (c == null) { leis.set(id, null); return; } if (leis.get(id) === null) return; if (!leis.has(id)) leis.set(id, new Set()); leis.get(id).add(c); };
    if (modo === 'lei') { if (alvo) pega(alvo, null); return leis; }
    Object.keys(EST.ent).forEach((id) => pega(id, null));
    if (modo === 'lido') Object.keys(EST.lidas).forEach((id) => pega(id, null));
    Object.entries(EST.arts).forEach(([k, v]) => { const [id, c] = k.split('::'); if (v.ent || (modo === 'lido' && v.li)) pega(id, c); });
    return leis;
  }
  function contaEscopo(modo) { const L = escopoSim(modo); let arts = 0; L.forEach((v) => { if (v) arts += v.size; }); return { leis: [...L.values()].filter((v) => v === null).length, arts }; }

  async function trechosSim(leis) {
    const out = [];
    for (const [id, so] of leis) {
      const T = await carregarTexto(id); const A = construirArvore(id, T); const n = porId[id];
      let art = null; const vistos = new Set();
      T.blocos.forEach((b, bi) => {
        if (b.k === 'tit' || b.k === 'sec') return;
        if (b.k === 'art') { const c = A.chave[bi]; art = vistos.has(c.replace(/~\d+$/, '')) ? null : c; vistos.add(c.replace(/~\d+$/, '')); }
        if (!art || b.k === 'txt' || ruimSim(b.x)) return;
        if (so && !so.has(art)) return;
        const no = A.nos[id + '::' + A.chave[bi]];
        out.push({ id, bi, k: b.k, x: b.x, art, artR: limpaRot(A.nos[id + '::' + art]), ref: `${nomeCurto(n)}, ${refDe(no)}` });
      });
    }
    return out;
  }
  function qLacuna(t, todos) {
    const ms = [...t.x.matchAll(RX_NUM)]; if (!ms.length) return null;
    const m = ms[Math.floor(Math.random() * ms.length)], u = unidNum(m[0]); if (!u) return null;
    const certo = m[0].trim(), v = valorNum(certo);
    const vistos = new Set([v]), outros = [];
    for (const o of embaralhar(todos)) { for (const mm of o.x.matchAll(RX_NUM)) { const s = mm[0].trim(); if (unidNum(s) !== u) continue; const vv = valorNum(s); if (vistos.has(vv)) continue; vistos.add(vv); outros.push(s); } if (outros.length >= 6) break; }
    if (outros.length < 2) return null;
    const ops = embaralhar([certo, ...embaralhar(outros).slice(0, 3)]);
    const lac = t.x.slice(0, m.index) + ' ______ ' + t.x.slice(m.index + m[0].length);
    return { tipo: 'Complete', enun: `Complete conforme o texto (${t.ref}):`, trecho: cortarEm(lac, m.index), ops, certa: ops.indexOf(certo), t };
  }
  const cortarEm = (s, i) => { const a = Math.max(0, i - 260), b = Math.min(s.length, i + 200); return (a ? '…' : '') + s.slice(a, b) + (b < s.length ? '…' : ''); };
  function qArtigo(t, todos) {
    if (t.k !== 'art' || t.x.length > 520) return null;
    const outros = [...new Set(todos.filter((o) => o.id === t.id && o.k === 'art' && o.artR !== t.artR).map((o) => o.artR))];
    if (outros.length < 2) return null;
    const ops = embaralhar([t.artR, ...embaralhar(outros).slice(0, 3)]);
    return { tipo: 'Qual artigo?', enun: `Em qual artigo ${masc(porId[t.id]) ? 'do' : 'da'} ${nomeCurto(porId[t.id])} (${porId[t.id].apelido}) está esta regra?`, trecho: t.x, ops, certa: ops.indexOf(t.artR), t };
  }
  function qNorma(t, todos) {
    const leis = [...new Set(todos.map((o) => o.id))]; if (leis.length < 2 || t.x.length > 520) return null;
    const rot = (id) => `${nomeCurto(porId[id])} · ${porId[id].apelido}`;
    const ops = embaralhar([t.id, ...embaralhar(leis.filter((i) => i !== t.id)).slice(0, 3)]);
    return { tipo: 'De qual norma?', enun: 'De qual norma é este trecho?', trecho: t.x, ops: ops.map(rot), certa: ops.indexOf(t.id), t };
  }
  function qRelacao(ids) {
    const rs = embaralhar(REL.filter((r) => (ids.has(r.de) || ids.has(r.para)) && TR[r.tipo] && porId[r.de] && porId[r.para] && r.de !== r.para));
    const usadas = new Set(), out = [];
    rs.forEach((r) => {
      const k = [r.de, r.para].sort().join('|'); if (usadas.has(k)) return;
      if (REL.some((o) => o !== r && ((o.de === r.de && o.para === r.para) || (o.de === r.para && o.para === r.de)))) return; // par com mais de um tipo: ambíguo, fica de fora
      usadas.add(k);
      const tipos = embaralhar(Object.keys(TR).filter((x) => x !== r.tipo)).slice(0, 3);
      const ops = embaralhar([r.tipo, ...tipos]);
      out.push({ tipo: 'Ligação', enun: `Segundo a base, como ${masc(porId[r.de]) ? 'o' : 'a'} ${nomeCurto(porId[r.de])} (${porId[r.de].apelido}) se liga ${masc(porId[r.para]) ? 'ao' : 'à'} ${nomeCurto(porId[r.para])} (${porId[r.para].apelido})?`,
        ops: ops.map((x) => { const m1 = masc(porId[r.de]), m2 = masc(porId[r.para]), ida = TR[x].ida, cont = / a$/.test(ida); return `${m1 ? 'Ele' : 'Ela'} ${cont ? ida.replace(/ a$/, '') + (m2 ? ' ao' : ' à') : ida + (m2 ? ' o' : ' a')} ${m2 ? 'outro' : 'outra'} (${TR[x].nome.toLowerCase()})`; }), certa: ops.indexOf(r.tipo), r });
    });
    return out;
  }
  async function montarSimulado(modo, alvo, qtd) {
    const leis = escopoSim(modo, alvo);
    const todos = await trechosSim(leis);
    const ids = new Set([...leis.keys()]);
    if (modo !== 'lei') Object.keys(EST.lidas).concat(Object.keys(EST.ent)).forEach((i) => ids.add(i));
    const qs = [], usados = new Set();
    const rel = qRelacao(ids);
    const gera = [qLacuna, qArtigo, qNorma];
    let tentativas = 0, g = 0;
    const cand = embaralhar(todos);
    while (qs.length < qtd && tentativas < cand.length * 3 + 30) {
      tentativas++;
      if (rel.length && (g % 5 === 4 || !cand.length)) { qs.push(rel.shift()); g++; continue; }
      const t = cand[tentativas % Math.max(1, cand.length)]; if (!t) break;
      if (usados.has(t.id + ':' + t.bi)) continue;
      const q = gera[g % 3](t, todos); g++;
      if (q) { usados.add(t.id + ':' + t.bi); qs.push(q); }
    }
    while (qs.length < qtd && rel.length) qs.push(rel.shift());
    return { qs: qs.slice(0, qtd), leis };
  }

  function abrirSimulado(pre) {
    pre = pre && pre.modo ? pre : null;
    const L = $('#leitor'); L.hidden = false; document.body.style.overflow = 'hidden';
    const comTexto = D.normas.filter((n) => D.textos[n.id]).sort((a, b) => (lida(b.id) || EST.ent[b.id] ? 1 : 0) - (lida(a.id) || EST.ent[a.id] ? 1 : 0) || a.apelido.localeCompare(b.apelido));
    const cL = contaEscopo('lido'), cE = contaEscopo('ent');
    const radio = (v, txt, dis) => el('label', { class: 'sim-op' + (dis ? ' off' : '') }, el('input', { type: 'radio', name: 'simEsc', value: v, disabled: !!dis }), ' ', txt);
    const sel = el('select', { 'aria-label': 'Escolher a lei' }, comTexto.map((n) => el('option', { value: n.id }, `${lida(n.id) || EST.ent[n.id] ? '✓ ' : ''}${nomeCurto(n)} · ${cortar(n.apelido, 60)}`)));
    const qtd = el('select', { 'aria-label': 'Quantas perguntas' }, [5, 10, 20].map((q) => el('option', { value: q, selected: q === 10 }, q + ' perguntas')));
    const rL = radio('lido', `Tudo o que marquei como lido (${cL.leis} leis inteiras e ${cL.arts} artigos)`, !cL.leis && !cL.arts);
    const rE = radio('ent', `Só o que marquei como entendido (${cE.leis} leis e ${cE.arts} artigos)`, !cE.leis && !cE.arts);
    const rU = radio('lei', 'Uma lei específica:');
    if (pre && pre.modo === 'lei') { sel.value = pre.alvo; rU.querySelector('input').checked = true; } else [rL, rE, rU].find((r) => !r.querySelector('input').disabled).querySelector('input').checked = true;
    sel.addEventListener('change', () => { rU.querySelector('input').checked = true; });
    const hist = EST.sims.slice(-6).reverse();
    const corpo = el('div', { class: 'lt-corpo' },
      el('div', { class: 'guia' }, el('b', {}, 'Como funciona. '), 'As perguntas saem só do texto das normas que você escolher. A resposta certa é sempre o que está escrito no artigo indicado no gabarito, e até as alternativas erradas são números, artigos ou normas que existem na base. Nada é inventado.',
        el('p', { class: 'conf' }, 'Para marcar: na ficha da lei, use “Marcar como lida” ou “Entendi”. No texto, cada artigo tem ✓ (li) e 💡 (entendi).')),
      el('h4', {}, 'Do que vai ser o simulado?'), rL, rE, el('div', { class: 'sim-lei' }, rU, sel),
      el('h4', {}, 'Tamanho'), qtd,
      el('div', { class: 'bn-acoes' }, el('button', { class: 'bt-est on', onclick: comecar }, '🎯 Começar o simulado')),
      hist.length ? [el('h4', {}, 'Meus últimos simulados'), el('ul', { class: 'lst' }, hist.map((s) => el('li', {}, `${dataBR(s.em)} · ${s.escopo} · ${s.acertos}/${s.total} acertos`)))] : null);
    L.replaceChildren(el('div', { class: 'lt', style: '--cor:#0B3439' }, el('div', { class: 'lt-top' }, el('div', { class: 'l1' }, el('h3', {}, '🎯 Simulado'), el('button', { class: 'x', 'aria-label': 'Fechar', onclick: fecharLeitor }, '✕')),
      el('div', { class: 'sub' }, 'Perguntas tiradas do texto oficial, com o gabarito apontando o artigo')), corpo));
    L.onclick = (e) => { if (e.target === L) fecharLeitor(); };
    async function comecar() {
      const modo = (L.querySelector('input[name=simEsc]:checked') || {}).value || 'lei';
      corpo.replaceChildren(el('p', {}, 'Montando as perguntas…'));
      const { qs } = await montarSimulado(modo, sel.value, +qtd.value);
      const escopo = modo === 'lei' ? nomeCurto(porId[sel.value]) : modo === 'ent' ? 'o que entendi' : 'o que li';
      if (!qs.length) { corpo.replaceChildren(el('p', {}, 'Não deu para montar perguntas com esse conteúdo (texto curto ou sem artigos). Escolha outra lei ou marque mais artigos.'), el('button', { class: 'bt-est', onclick: abrirSimulado }, '← Voltar')); return; }
      rodar(qs, escopo);
    }
    function rodar(qs, escopo) {
      let i = 0; const res = [];
      const passo = () => {
        if (i >= qs.length) return fim();
        const q = qs[i];
        const caixa = el('div', { class: 'sim-gab', hidden: true });
        const ops = q.ops.map((o, k) => el('button', { class: 'sim-alt', onclick: () => responder(k) }, el('b', {}, 'ABCD'[k] + ') '), o));
        function responder(k) {
          if (!caixa.hidden) return;
          const ok = k === q.certa; res.push({ q, ok });
          ops.forEach((b, j) => { b.disabled = true; if (j === q.certa) b.classList.add('certa'); else if (j === k) b.classList.add('errada'); });
          caixa.hidden = false;
          caixa.replaceChildren(el('b', {}, ok ? '✓ Certo!' : `✗ Não. A resposta é ${'ABCD'[q.certa]}.`), gabarito(q),
            el('div', { class: 'bn-acoes' }, el('button', { class: 'bt-est on', onclick: () => { i++; passo(); } }, i + 1 < qs.length ? 'Próxima →' : 'Ver resultado')));
          caixa.scrollIntoView({ block: 'nearest' });
        }
        corpo.replaceChildren(el('div', { class: 'sim-prog' }, el('span', {}, `Pergunta ${i + 1} de ${qs.length}`), el('span', { class: 'conf' }, q.tipo)),
          el('p', { class: 'sim-enun' }, q.enun), q.trecho ? el('blockquote', { class: 'sim-trecho' }, q.trecho) : null, el('div', { class: 'sim-alts' }, ops), caixa);
        corpo.scrollTop = 0;
      };
      const fim = () => {
        const ac = res.filter((r) => r.ok).length;
        EST.sims.push({ em: hojeISO(), escopo, acertos: ac, total: res.length }); EST.sims = EST.sims.slice(-30); guardarNotaSim(res); salvar();
        const por = {}; res.forEach((r) => { const id = r.q.t ? r.q.t.id : r.q.r.de; (por[id] = por[id] || [0, 0])[1]++; if (r.ok) por[id][0]++; });
        const erros = res.filter((r) => !r.ok).map((r) => r.q);
        corpo.replaceChildren(el('h2', {}, `${ac} de ${res.length} acertos`),
          el('div', { class: 'prog' }, el('div', { class: 'pb' }, el('i', { style: `width:${(100 * ac) / res.length}%;background:#2F7D4F` }))),
          el('h4', {}, 'Por norma'), el('ul', { class: 'lst' }, Object.entries(por).map(([id, [a, t]]) => el('li', {}, linkNorma(id, `${nomeCurto(porId[id])} · ${porId[id].apelido}`), ` · ${a}/${t}`))),
          erros.length ? [el('h4', {}, 'Para revisar'), erros.map((q) => el('div', { class: 'sim-rev' }, el('p', { class: 'sim-enun' }, q.enun), q.trecho ? el('blockquote', { class: 'sim-trecho' }, q.trecho) : null, el('p', {}, el('b', {}, 'Resposta: '), q.ops[q.certa]), gabarito(q, true)))] : el('p', {}, 'Acertou tudo. 👏'),
          el('div', { class: 'bn-acoes' }, erros.length ? el('button', { class: 'bt-est on', onclick: () => rodar(embaralhar(erros), escopo + ' (refazendo os erros)') }, '↻ Refazer só os que errei') : null,
            el('button', { class: 'bt-est', onclick: abrirSimulado }, 'Novo simulado')));
        corpo.scrollTop = 0;
      };
      passo();
    }
  }
  function gabarito(q, final) {
    if (q.t) return el('div', { class: 'sim-fonte' }, el('div', {}, 'Está no ', el('b', {}, q.t.ref), ':'), el('blockquote', {}, q.t.x),
      el('div', { class: 'bn-acoes' }, final ? el('button', { class: 'bb', onclick: () => abrirLeitor(q.t.id, null, q.t.bi) }, '📖 Abrir no texto da lei') : null, el('span', { class: 'conf' }, `Fonte: ${D.textos[q.t.id].fonte}${porId[q.t.id].pendente ? ' · ⚠️ ' + cortar(porId[q.t.id].pendente.replace(/^⚠️\s*/, ''), 120) : ''}`)));
    const r = q.r, tr = TR[r.tipo];
    return el('div', { class: 'sim-fonte' }, el('div', {}, el('b', {}, tr.nome), r.onde ? ` · ${r.onde}` : ''), r.texto ? el('blockquote', {}, r.texto) : null,
      el('p', { class: 'conf' }, 'Por quê: ', r.porque || tr.porque), !final ? null : el('div', { class: 'bn-acoes' }, botao('Abrir a ficha', () => { fecharLeitor(); abrirFicha(r.de, { centrar: true }); })));
  }

  // ---------- estudante: lido / entendido por artigo e anotações ----------
  const chaveEst = (id, c) => id + '::' + c;
  function marcarArt(id, c, campo, bt) {
    const k = chaveEst(id, c), v = EST.arts[k] || {};
    if (v[campo]) delete v[campo]; else v[campo] = hojeISO();
    if (Object.keys(v).length) EST.arts[k] = v; else delete EST.arts[k];
    salvar(); atualizarContador();
    document.querySelectorAll(`[data-ak="${CSS.escape(k)}"] .est-${campo}`).forEach((b) => { b.classList.toggle('on', !!v[campo]); b.setAttribute('aria-pressed', !!v[campo]); });
  }
  function notaDe(k) { return EST.notas[k] ? EST.notas[k].t : ''; }
  function editarNota(id, c, titulo) {
    const k = c ? chaveEst(id, c) : id;
    const ta = el('textarea', { rows: 5, placeholder: 'Sua anotação: resumo com suas palavras, dúvida, exemplo do trabalho, ligação com outra lei…', 'aria-label': 'Minha anotação' }); ta.value = notaDe(k);
    const gravar = () => {
      const t = ta.value.trim();
      if (t) EST.notas[k] = { t, em: hojeISO() }; else delete EST.notas[k];
      salvar(); fecharBalao(); mostrarNota(k); if (!c && !$('#ficha').hidden && st.sel === id) abrirFicha(id);
    };
    abrirBalao([el('h4', {}, '📝 ' + titulo), ta, el('p', { class: 'conf' }, 'Fica salva só neste aparelho. Em “Meus estudos” dá para baixar tudo num arquivo e levar para outro aparelho.'),
      el('div', { class: 'bn-acoes' }, botao('Salvar', gravar, 'pri'), notaDe(k) ? botao('Apagar', () => { ta.value = ''; gravar(); }) : null)], null, 'form');
    setTimeout(() => ta.focus(), 50);
  }
  function mostrarNota(k) {
    document.querySelectorAll(`[data-ak="${CSS.escape(k)}"]`).forEach((div) => {
      const ref = div.nextElementSibling && div.nextElementSibling.classList.contains('ligs') ? div.nextElementSibling : div;
      let nd = ref.nextElementSibling;
      if (!nd || !nd.classList.contains('minha-nota')) { nd = null; }
      const t = notaDe(k);
      if (!t) { if (nd) nd.remove(); div.querySelectorAll('.est-nota').forEach((b) => b.classList.remove('on')); return; }
      const novo = el('div', { class: 'minha-nota', style: div.getAttribute('style') || '' }, el('b', {}, '📝 Minha anotação: '), t);
      if (nd) nd.replaceWith(novo); else ref.after(novo);
      div.querySelectorAll('.est-nota').forEach((b) => b.classList.add('on'));
    });
  }
  function baixarEstudos() {
    const dados = Object.assign({ site: 'Horus Lex · GEO HORUS', gerado_em: hojeISO(), formato: CHAVE }, EST);
    const a = el('a', { href: URL.createObjectURL(new Blob([JSON.stringify(dados, null, 1)], { type: 'application/json' })), download: 'meus-estudos-leis-ambientais.json' });
    document.body.append(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
  }
  function restaurarEstudos() {
    const inp = el('input', { type: 'file', accept: '.json,application/json' });
    inp.addEventListener('change', async () => {
      try {
        const x = JSON.parse(await inp.files[0].text());
        const limpo = (o) => { const r = {}; Object.keys(o).forEach((kk) => { if (kk !== '__proto__' && kk !== 'constructor' && kk !== 'prototype' && o[kk] && typeof o[kk] === 'object') r[kk] = o[kk]; }); return r; };
        ['lidas', 'seguindo', 'ent', 'arts', 'notas'].forEach((k) => { if (x[k] && typeof x[k] === 'object' && !Array.isArray(x[k])) EST[k] = Object.assign({}, EST[k], limpo(x[k])); });
        Object.values(EST.notas).forEach((v) => { v.t = String(v.t || '').slice(0, 5000); });
        if (Array.isArray(x.ligArt)) { const tem = new Set(EST.ligArt.map((l) => JSON.stringify([l.de, l.para]))); x.ligArt.forEach((l) => { if (l && l.de && l.para && !tem.has(JSON.stringify([l.de, l.para]))) EST.ligArt.push(l); }); }
        if (Array.isArray(x.sims)) EST.sims = EST.sims.concat(x.sims).slice(-30);
        const arrOk = (v) => Array.isArray(v) && v.length <= 50;
        ['rev', 'simLei'].forEach((k) => { if (x[k] && typeof x[k] === 'object' && !Array.isArray(x[k])) Object.keys(x[k]).forEach((id) => { if (porId[id] && arrOk(x[k][id])) EST[k][id] = x[k][id].map((v) => (k === 'rev' ? String(v).slice(0, 10) : v ? 1 : 0)); }); });
        if (x.cor && typeof x.cor === 'object') { if (MODOS_COR[x.cor.modo]) EST.cor.modo = x.cor.modo; ['tema', 'cores'].forEach((k) => { if (x.cor[k] && typeof x.cor[k] === 'object') EST.cor[k] = JSON.parse(JSON.stringify(x.cor[k], (kk, v) => (kk === '__proto__' || kk === 'constructor' || kk === 'prototype' ? undefined : typeof v === 'string' && !HEX.test(v) ? undefined : v))); }); aplicarCoresTema(); }
        salvar(); atualizarContador(); abrirEstudos();
      } catch (e) { alert('Não consegui ler esse arquivo. Use o arquivo baixado em “Baixar meus estudos”.'); }
    });
    inp.click();
  }

  // ---------- índice geral: muitas normas, só com ementa, situação e link oficial ----------
  // Camada 2 do site: não tem o texto aqui, só a ficha curta. Fontes: dados abertos do Senado (leis, decretos)
  // e a lista oficial do CONAMA. "Sem revogação registrada" NÃO quer dizer "em vigor": é só o que a fonte anota.
  const NOME_T = { LEI: 'Lei', LCP: 'Lei Complementar', DEL: 'Decreto-Lei', DEC: 'Decreto', CONAMA: 'Resolução CONAMA' };
  let IND = null;
  // ---------- textos do catálogo do CONAMA (fora do mapa): só para ler e marcar ----------
  let CAT_CONAMA = null;
  async function carregarConama() {
    if (CAT_CONAMA) return CAT_CONAMA;
    CAT_CONAMA = window.__CONAMA || await fetch((D.conama && D.conama.arquivo) || 'conama.json', { cache: 'no-cache' }).then((r) => r.json());
    (CAT_CONAMA.resolucoes || []).forEach((r) => { if (r.s) r.s = String(r.s).replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim(); registrarConama(r); });
    return CAT_CONAMA;
  }
  function registrarConama(r) {
    if (!r || !r.tx || porId[r.tx]) return;
    porId[r.tx] = { id: r.tx, tipoNo: 'catalogo', tipo: 'Resolução CONAMA', numero: String(r.n), data: r.d || `${r.a}-01-01`, apelido: cortar(r.e, 90), ementa: r.e,
      situacao: r.rp ? 'revogada' : 'vigente', link: r.l, tema: '', uf: ['BR'], esfera: 'federal', sit: r.s || '' };
    D.textos[r.tx] = { baixado: (CAT_CONAMA && CAT_CONAMA.textos_em) || '', fonte: 'PDF oficial do CONAMA', artigos: r.ta || 0, blocos: r.tb || 0 };
  }
  async function lerConama(r) { await carregarConama(); registrarConama(r); abrirLeitor(r.tx); }
  async function carregarIndice() {
    if (IND) return IND;
    const F = window.__INDICE || await fetch((D.indice && D.indice.arquivo) || 'indice.json', { cache: 'no-cache' }).then((r) => r.json());
    const C = await carregarConama();
    const naBase = (t, n, a) => { const f = { LEI: 'lei', LCP: 'lc', DEL: 'dl', DEC: 'dec', CONAMA: 'res' }[t]; const c = (IDX_N[f + '|' + numNorm(n)] || []).filter((x) => x.esfera === 'federal' && (t !== 'CONAMA' || /CONAMA/.test(x.tipo)) && String(x.data || '').slice(0, 4) === String(a)); return c[0] ? c[0].id : null; };
    const linhas = F.normas.map((x) => ({ t: x.t, n: x.n, a: +x.d.slice(0, 4), d: x.d, e: x.e, rev: x.sit === 'R', sit: x.sit === 'R' ? 'Revogada, segundo o Senado' : '', l: x.link || x.senado, l2: x.senado, ix: x.ix || '', id: naBase(x.t, x.n, x.d.slice(0, 4)) }))
      .concat(C.resolucoes.filter((r) => r.e && r.l).map((r) => ({ t: 'CONAMA', n: r.n, a: +r.a, d: r.d || '', e: r.e, rev: !!r.rp, sit: r.s || '', l: r.l, ix: '', tx: r.tx, cat: r, id: r.id || naBase('CONAMA', r.n, r.a) })));
    linhas.forEach((r) => {
      const num = String(r.n || '').replace(/\D/g, '');
      r.nome = r.t === 'CONAMA' ? `Resolução CONAMA nº ${r.n}/${r.a}` : num ? `${NOME_T[r.t]} nº ${Number(num).toLocaleString('pt-BR')}/${r.a}` : `${NOME_T[r.t]} sem número, de ${dataBR(r.d)}`;
      r._b = semAcento(`${r.nome} ${r.n} ${num} ${r.a} ${r.e} ${r.ix} ${r.sit}`).replace(/(\d)\.(\d)/g, '$1$2');
    });
    linhas.sort((x, y) => (y.d || '').localeCompare(x.d || ''));
    IND = { meta: F, conama: C, linhas };
    return IND;
  }
  async function abrirIndice() {
    const L = $('#leitor'); L.hidden = false; document.body.style.overflow = 'hidden';
    L.replaceChildren(el('div', { class: 'lt' }, el('div', { class: 'lt-corpo' }, 'Carregando o índice…')));
    let I;
    try { I = await carregarIndice(); } catch (e) { L.replaceChildren(el('div', { class: 'lt' }, el('div', { class: 'lt-corpo' }, 'Não foi possível carregar o índice.'))); return; }
    const corpo = el('div', { class: 'lt-corpo' });
    const caixa = el('input', { type: 'search', placeholder: 'Buscar: número, ano ou assunto (ex.: 9.605, parque nacional, agrotóxico)', 'aria-label': 'Buscar no índice' });
    const ROT_T = { LEI: 'Leis', LCP: 'Leis complementares', DEL: 'Decretos-leis', DEC: 'Decretos', CONAMA: 'Resoluções do CONAMA' };
    const fT = el('select', { 'aria-label': 'Tipo' }, el('option', { value: '' }, 'Tipo: todos'), Object.keys(ROT_T).map((t) => el('option', { value: t }, ROT_T[t])));
    const fS = el('select', { 'aria-label': 'Situação' }, el('option', { value: '' }, 'Situação: todas'), el('option', { value: 'nrev' }, 'Sem revogação registrada'), el('option', { value: 'rev' }, 'Revogadas'), el('option', { value: 'base' }, 'Só as que têm ficha no mapa'));
    const cont = el('span', { class: 'cont' });
    let lim = 80;
    function desenhar() {
      const q = semAcento(caixa.value.trim()).replace(/(\d)\.(\d)/g, '$1$2'), t = fT.value, s = fS.value;
      const lst = I.linhas.filter((r) => {
        if (t && r.t !== t) return false; if (s === 'rev' && !r.rev) return false; if (s === 'nrev' && r.rev) return false; if (s === 'base' && !r.id) return false;
        if (!q) return true;
        return q.split(/\s+/).every((w) => r._b.includes(w));
      });
      const qn = q.match(/^(\d+)(?:\/(\d{4}))?$/);
      if (qn) lst.sort((x, y) => { const ex = (r) => (String(r.n).replace(/\D/g, '') === qn[1] && (!qn[2] || String(r.a) === qn[2]) ? 0 : 1); return ex(x) - ex(y); });
      cont.textContent = `${lst.length.toLocaleString('pt-BR')} de ${I.linhas.length.toLocaleString('pt-BR')}`;
      corpo.replaceChildren(
        el('div', { class: 'guia' }, el('b', {}, 'Índice geral. '), `Normas federais ambientais (leis, leis complementares, decretos-leis e decretos) dos dados abertos do Senado, consultados em ${dataBR(I.meta.consultado_em)}, e as resoluções do CONAMA da lista oficial do conselho, consultada em ${dataBR(I.conama.consultado_em)}. Aqui aparecem só a ementa, a situação e o link oficial; o texto artigo por artigo está nas normas do mapa (com 📖).`,
          el('p', { class: 'conf' }, '“Sem revogação registrada” quer dizer só que a fonte não anota revogação. Não garante que a norma esteja em vigor nem que não tenha sido alterada. A seleção é feita por palavras da ementa (meio ambiente, florestas, fauna, recursos hídricos, unidades de conservação…), então pode faltar alguma norma ou sobrar alguma de outro assunto.')),
        ...lst.slice(0, lim).map((r) => el('div', { class: 'relc', style: `--rc:${r.rev ? COR_REV : r.id ? '#0F766E' : '#94A3B8'}` + (r.rev ? ';background:#F3ECE1' : '') },
          el('span', { class: 'alvo' }, r.nome, r.d ? el('span', { class: 'onde' }, ' · ' + dataBR(r.d)) : null),
          el('div', { class: 'tx' }, r.e),
          r.sit ? el('div', { class: 'onde' }, r.sit) : null,
          r.id && porId[r.id] ? el('div', { class: 'onde' }, 'Na base do mapa: ' + rotuloSituacao(porId[r.id])) : null,
          el('div', { class: 'tags', style: 'margin-top:6px' },
            r.rev ? el('span', { class: 'pill rev' }, 'Revogada') : el('span', { class: 'pill' }, 'Sem revogação registrada'),
            r.id && D.textos && D.textos[r.id] ? el('button', { onclick: () => abrirLeitor(r.id) }, '📖 Ler artigo por artigo') : !r.id && r.tx ? el('button', { onclick: () => lerConama(r.cat) }, '📖 Ler aqui') : null,
            r.id ? el('button', { onclick: () => { fecharLeitor(); abrirFicha(r.id, { centrar: true }); } }, 'Ver no mapa →') : null,
            r.l ? el('a', { class: 'pill', href: r.l, target: '_blank', rel: 'noopener', style: 'text-decoration:none' }, (r.t === 'CONAMA' ? 'Texto oficial' : 'Texto oficial (normas.leg.br)') + ' ↗') : null,
            r.l2 && r.l2 !== r.l ? el('a', { class: 'pill', href: r.l2, target: '_blank', rel: 'noopener', style: 'text-decoration:none' }, 'Ficha no Senado ↗') : null))),
        lst.length > lim ? el('button', { class: 'bt-est', onclick: () => { lim += 150; desenhar(); } }, `Mostrar mais (${(lst.length - lim).toLocaleString('pt-BR')} restantes)`) : null);
    }
    let tb; caixa.addEventListener('input', () => { clearTimeout(tb); tb = setTimeout(() => { lim = 80; desenhar(); }, 200); });
    fT.addEventListener('change', () => { lim = 80; desenhar(); }); fS.addEventListener('change', () => { lim = 80; desenhar(); });
    const topo = el('div', { class: 'lt-top ind', style: '--cor:#334155' },
      el('div', { class: 'l1' }, el('h3', {}, `Índice geral (${I.linhas.length.toLocaleString('pt-BR')} normas)`), el('button', { class: 'x', 'aria-label': 'Fechar', onclick: fecharLeitor }, '✕')),
      el('div', { class: 'sub' }, 'Fontes: dados abertos do Senado (legis.senado.leg.br) e conama.mma.gov.br'),
      el('div', { class: 'lt-ctl' }, caixa, fT, fS, cont));
    desenhar();
    L.replaceChildren(el('div', { class: 'lt', style: '--cor:#334155' }, topo, corpo));
    L.onclick = (e) => { if (e.target === L) fecharLeitor(); };
  }

  // ---------- cores: pintar o mapa e a rede pelo tema ou pelo meu estudo ----------
  // Tudo fica neste aparelho (EST.cor, EST.rev, EST.simLei). Nada vai para servidor.
  const MODOS_COR = {
    tema: { nome: 'Tema', dica: 'Cada assunto com a sua cor (padrão).' },
    leitura: { nome: 'O que já li', dica: 'Mostra o que você ainda não leu, o que leu e o que marcou como entendido.',
      classes: [['nao', 'Ainda não li', '#9AA5A8'], ['parte', 'Li só alguns artigos', '#8EC5F0'], ['lida', 'Lida', '#2F6FB0'], ['ent', 'Entendida', '#1F8A4C']] },
    revisao: { nome: 'Quantas vezes revisei', dica: 'Use o botão “🔁 Revisei hoje” na ficha da lei. Conta no máximo uma revisão por dia.',
      classes: [['nao', 'Ainda não li', '#9AA5A8'], ['r0', 'Li, mas não revisei', '#F2C94C'], ['r1', 'Revisei 1 vez', '#9BD08A'], ['r2', 'Revisei 2 vezes', '#3FA35B'], ['r3', 'Revisei 3 vezes ou mais', '#14532D']] },
    simulado: { nome: 'Nota no simulado', dica: 'Conta as últimas 10 perguntas de cada lei nos seus simulados.',
      classes: [['sem', 'Sem simulado', '#9AA5A8'], ['ruim', 'Abaixo de 50%', '#D64545'], ['media', 'De 50% a 79%', '#E9A23B'], ['boa', '80% ou mais', '#1F8A4C']] },
  };
  const HEX = /^#[0-9a-f]{6}$/i;
  if (!EST.cor || typeof EST.cor !== 'object') EST.cor = {};
  if (!EST.rev || typeof EST.rev !== 'object') EST.rev = {};
  if (!EST.simLei || typeof EST.simLei !== 'object') EST.simLei = {};
  const TEMA_ORIG = {};
  function aplicarCoresTema() {
    Object.keys(TEMA).forEach((k) => { if (!TEMA_ORIG[k]) TEMA_ORIG[k] = TEMA[k].cor; const c = (EST.cor.tema || {})[k]; TEMA[k].cor = c && HEX.test(c) ? c : TEMA_ORIG[k]; });
  }
  const modoCor = () => (MODOS_COR[EST.cor.modo] ? EST.cor.modo : 'tema');
  const pintandoEstudo = () => modoCor() !== 'tema';
  const revisoes = (id) => (Array.isArray(EST.rev[id]) ? EST.rev[id] : []);
  function notaSim(id) { const s = EST.simLei[id]; if (!Array.isArray(s) || !s.length) return null; return { a: s.filter(Boolean).length, t: s.length }; }
  function classeEstudo(n, modo) {
    modo = modo || modoCor(); const id = n.id;
    if (modo === 'leitura') {
      if (EST.ent[id]) return 'ent'; if (lida(id)) return 'lida';
      const p = id + '::'; return Object.keys(EST.arts).some((k) => k.startsWith(p) && (EST.arts[k].li || EST.arts[k].ent)) ? 'parte' : 'nao';
    }
    if (modo === 'revisao') { const r = revisoes(id).length; if (!r && !lida(id) && !EST.ent[id]) return 'nao'; return r >= 3 ? 'r3' : 'r' + r; }
    if (modo === 'simulado') { const s = notaSim(id); if (!s) return 'sem'; const p = s.a / s.t; return p >= 0.8 ? 'boa' : p >= 0.5 ? 'media' : 'ruim'; }
    return null;
  }
  function corClasse(modo, cl) { const c = ((EST.cor.cores || {})[modo] || {})[cl]; if (c && HEX.test(c)) return c; const d = (MODOS_COR[modo].classes || []).find((x) => x[0] === cl); return d ? d[2] : '#9AA5A8'; }
  const corEstudo = (n) => corClasse(modoCor(), classeEstudo(n));
  function clareia(hex, t) { const v = parseInt(hex.slice(1), 16), f = (c) => Math.round(c + (255 - c) * t); return `rgb(${f(v >> 16)},${f((v >> 8) & 255)},${f(v & 255)})`; }
  function rotuloEstudo(n) {
    const out = [];
    if (EST.ent[n.id]) out.push('💡 entendida'); else if (lida(n.id)) out.push('✓ lida');
    const r = revisoes(n.id).length; if (r) out.push(`🔁 ${r} revis${r > 1 ? 'ões' : 'ão'}`);
    const s = notaSim(n.id); if (s) out.push(`🎯 ${Math.round((100 * s.a) / s.t)}% no simulado (${s.a}/${s.t})`);
    return out.join(' · ');
  }
  function revisarHoje(id) {
    const r = revisoes(id).slice(), h = hojeISO();
    if (r.includes(h)) r.splice(r.indexOf(h), 1); else r.push(h);
    if (r.length) EST.rev[id] = r.slice(-50); else delete EST.rev[id];
    if (!lida(id)) EST.lidas[id] = { em: h, versao: ultimaMudanca(porId[id]) };
    salvar(); atualizarContador(); abrirFicha(id);
  }
  function guardarNotaSim(res) {
    res.forEach((r) => { const id = r.q.t ? r.q.t.id : r.q.r && r.q.r.de; if (!id || !porId[id]) return; const s = Array.isArray(EST.simLei[id]) ? EST.simLei[id] : []; s.push(r.ok ? 1 : 0); EST.simLei[id] = s.slice(-10); });
  }
  // legenda do modo atual, com quantas leis em cada nível (só as que aparecem com os filtros de agora)
  function legendaEstudo() {
    const box = $('#legEstudo'); if (!box) return;
    const m = modoCor();
    if (m === 'tema') { box.hidden = true; box.replaceChildren(); return; }
    const vis = D.normas.filter((n) => visivel(n) && !revogada(n)), cont = {};
    vis.forEach((n) => { const c = classeEstudo(n, m); cont[c] = (cont[c] || 0) + 1; });
    box.hidden = false;
    box.replaceChildren(el('b', {}, `Pintado por: ${MODOS_COR[m].nome}`),
      ...MODOS_COR[m].classes.map(([c, rot]) => el('span', {}, el('i', { class: 'sw-est', style: `background:${corClasse(m, c)}` }), `${rot} (${cont[c] || 0})`)),
      el('button', { class: 'lnk', onclick: abrirCores }, '🎨 mudar'));
  }
  function redesenharCores() { aplicarCoresTema(); const rcm = $('#rCorModo'); if (rcm) rcm.value = modoCor(); render(); if (st.vista === 'rede' && REDE.pronta) desenharRede(); }
  function abrirCores() {
    st.painel = 'cores';
    const m = modoCor();
    const linhaCor = (rot, valor, aoMudar, extra) => {
      const inp = el('input', { type: 'color', value: valor, 'aria-label': 'Cor de ' + rot });
      inp.addEventListener('input', () => aoMudar(inp.value));
      inp.addEventListener('change', () => { aoMudar(inp.value); abrirCores(); });
      return el('label', { class: 'cor-lin' }, inp, el('span', {}, rot), extra ? el('small', { class: 'conf' }, extra) : null);
    };
    const vis = D.normas.filter((n) => visivel(n) && !revogada(n));
    let cores;
    if (m === 'tema') {
      cores = D.temas.map((t) => linhaCor(t.nome, TEMA[t.id].cor, (v) => { EST.cor.tema = Object.assign({}, EST.cor.tema, { [t.id]: v }); salvar(); redesenharCores(); }));
    } else {
      cores = MODOS_COR[m].classes.map(([c, rot]) => linhaCor(rot, corClasse(m, c), (v) => { EST.cor.cores = EST.cor.cores || {}; EST.cor.cores[m] = Object.assign({}, EST.cor.cores[m], { [c]: v }); salvar(); redesenharCores(); },
        `${vis.filter((n) => classeEstudo(n, m) === c).length} leis`));
    }
    const escolher = (k) => { EST.cor.modo = k; salvar(); redesenharCores(); abrirCores(); };
    $('#ficha').replaceChildren(
      el('div', { class: 'cab', style: '--cor:#0B3439' }, el('button', { class: 'fechar', 'aria-label': 'Fechar', onclick: fecharFicha }, '✕'),
        el('div', { class: 'num' }, 'Mapa e rede'), el('h2', {}, '🎨 Cores e jeitos de ver')),
      el('div', { class: 'corpo' },
        el('p', {}, 'Escolha o que as cores mostram no mapa e na rede. Assim dá para ver de uma vez o que você já estudou, o que falta e onde foi mal no simulado.'),
        el('div', { class: 'pf-lista' }, Object.entries(MODOS_COR).map(([k, v]) => el('button', { class: 'pf-op' + (k === m ? ' on' : ''), 'aria-pressed': k === m, onclick: () => escolher(k) },
          el('b', {}, (k === m ? '● ' : '○ ') + v.nome), el('span', {}, v.dica)))),
        el('h4', {}, m === 'tema' ? 'Cor de cada tema' : 'Cores de cada nível'),
        el('p', { class: 'conf' }, 'Toque na cor para trocar.'),
        el('div', { class: 'cor-grade' }, cores),
        el('div', { class: 'acoes' },
          el('button', { class: 'bt-est', onclick: () => { if (m === 'tema') delete EST.cor.tema; else if (EST.cor.cores) delete EST.cor.cores[m]; salvar(); redesenharCores(); abrirCores(); } }, '↺ Voltar às cores originais'),
          st.vista !== 'rede' ? el('button', { class: 'bt-est', onclick: () => { fecharFicha(); $('#vRede').click(); } }, 'Ver na rede →') : el('button', { class: 'bt-est', onclick: () => { fecharFicha(); $('#vMapa').click(); } }, 'Ver no mapa →')),
        el('div', { class: 'aviso' }, 'As cores e o seu estudo ficam só neste aparelho. Em “Meus estudos” dá para baixar tudo num arquivo e levar para outro aparelho.')));
    mostrarFicha();
  }

  // ---------- progresso: selos por tema e por lei, rede que acende, missão da semana, dias seguidos ----------
  // Sem níveis nem apelidos: só critérios claros. Tudo calculado das marcações que já ficam neste aparelho.
  const SELOS = [
    ['leitura', 'Leitura completa', 'todas as normas lidas', '#B7791F'],
    ['revisao', 'Revisado', 'todas lidas e revisadas pelo menos 1 vez', '#64748B'],
    ['dominio', 'Domínio', 'todas revisadas e com 80% ou mais no simulado', '#B8860B'],
  ];
  function seloDaLei(id) {
    if (!(lida(id) || EST.ent[id])) return null;
    const s = notaSim(id), r = revisoes(id).length;
    if (r && s && s.a / s.t >= 0.8) return 'dominio';
    if (r) return 'revisao';
    return 'leitura';
  }
  const ORD_SELO = { leitura: 1, revisao: 2, dominio: 3 };
  function progressoTema(tm) {
    const ns = D.normas.filter((n) => n.tema === tm && !revogada(n));
    const fe = ns.filter((n) => lida(n.id) || EST.ent[n.id]).length;
    let selo = ns.length && fe === ns.length ? 'dominio' : null;
    if (selo) ns.forEach((n) => { const s = seloDaLei(n.id); if (!s || ORD_SELO[s] < ORD_SELO[selo]) selo = s; });
    return { total: ns.length, feitas: fe, pct: ns.length ? Math.round((100 * fe) / ns.length) : 0, selo };
  }
  const nomeSelo = (k) => (SELOS.find((s) => s[0] === k) || [])[1] || '';
  const corSelo = (k) => (SELOS.find((s) => s[0] === k) || [])[3] || '#94A3B8';
  // dias em que houve estudo (ler, entender, revisar, marcar artigo, anotar, simulado)
  function diasDeEstudo() {
    const d = new Set();
    const add = (x) => { if (typeof x === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(x.slice(0, 10))) d.add(x.slice(0, 10)); };
    Object.values(EST.lidas).forEach((v) => add(v && v.em)); Object.values(EST.ent).forEach((v) => add(v && v.em));
    Object.values(EST.rev).forEach((a) => (Array.isArray(a) ? a : []).forEach(add)); EST.sims.forEach((s) => add(s && s.em));
    Object.values(EST.notas).forEach((v) => add(v && v.em)); Object.values(EST.arts).forEach((v) => { if (v) { add(v.li); add(v.ent); } });
    return d;
  }
  const diaMenos = (iso, n) => { const t = new Date(iso + 'T12:00:00Z'); t.setUTCDate(t.getUTCDate() - n); return t.toISOString().slice(0, 10); };
  function sequencia() {
    const d = diasDeEstudo(), hoje = hojeISO();
    let atual = 0, i = d.has(hoje) ? 0 : 1; // se ainda não estudou hoje, a sequência de ontem continua valendo
    while (d.has(diaMenos(hoje, i))) { atual++; i++; }
    const ord = [...d].sort(); let rec = 0, run = 0, ant = null;
    ord.forEach((x) => { run = ant && diaMenos(x, 1) === ant ? run + 1 : 1; rec = Math.max(rec, run); ant = x; });
    return { atual, recorde: Math.max(rec, atual), hoje: d.has(hoje), total: d.size };
  }
  // missão da semana (segunda a domingo)
  function inicioSemana() { const t = new Date(hojeISO() + 'T12:00:00Z'), w = (t.getUTCDay() + 6) % 7; return diaMenos(hojeISO(), w); }
  function missoes() {
    const ini = inicioSemana(), naSemana = (x) => typeof x === 'string' && x >= ini;
    const revSem = Object.keys(EST.rev).filter((id) => revisoes(id).some(naSemana));
    const fracas = Object.keys(EST.simLei).filter((id) => porId[id] && notaSim(id) && notaSim(id).a / notaSim(id).t < 0.5);
    const simSem = EST.sims.filter((s) => naSemana(s.em)).length;
    const novas = Object.entries(EST.lidas).filter(([, v]) => v && naSemana(v.em)).length;
    const m = [
      { t: 'Revisar 3 leis', feito: revSem.length, meta: 3 },
      { t: 'Fazer 1 simulado', feito: simSem, meta: 1 },
      fracas.length ? { t: `Revisar ${Math.min(2, fracas.length)} lei${fracas.length > 1 ? 's' : ''} com nota abaixo de 50%`, feito: fracas.filter((id) => revisoes(id).some(naSemana)).length, meta: Math.min(2, fracas.length), ids: fracas }
        : { t: 'Ler 3 leis novas', feito: novas, meta: 3 },
    ];
    m.forEach((x) => { x.feito = Math.min(x.feito, x.meta); });
    return { ini, m };
  }
  function blocoProgresso() {
    const sq = sequencia(), ms = missoes();
    const temas = D.temas.map((t) => Object.assign({ t }, progressoTema(t.id))).filter((x) => x.total);
    const barra = (pct, cor) => el('span', { class: 'pg-barra' }, el('i', { style: `width:${pct}%;background:${cor}` }));
    const seloEl = (k) => (k ? el('span', { class: 'selo-pg', style: `--sc:${corSelo(k)}` }, '★ ' + nomeSelo(k)) : null);
    return el('div', { class: 'pg' },
      el('div', { class: 'pg-topo' },
        el('div', { class: 'pg-num' }, el('b', {}, sq.atual), el('span', {}, sq.atual === 1 ? 'dia seguido' : 'dias seguidos'), el('small', {}, sq.hoje ? 'Hoje já conta.' : sq.atual ? 'Estude hoje para continuar.' : 'Comece hoje.')),
        el('div', { class: 'pg-num' }, el('b', {}, sq.recorde), el('span', {}, 'seu recorde'), el('small', {}, `${sq.total} dia${sq.total === 1 ? '' : 's'} de estudo no total`))),
      el('h4', {}, `Missão da semana (desde ${dataBR(ms.ini)})`),
      el('ul', { class: 'pg-miss' }, ms.m.map((x) => el('li', { class: x.feito >= x.meta ? 'ok' : '' }, el('span', {}, (x.feito >= x.meta ? '✓ ' : '○ ') + x.t), el('small', {}, `${x.feito}/${x.meta}`), barra((100 * x.feito) / x.meta, x.feito >= x.meta ? '#1F8A4C' : '#2F6FB0')))),
      el('h4', {}, 'Selos por tema'),
      el('p', { class: 'conf' }, SELOS.map((s) => `${s[1]}: ${s[2]}`).join(' · ') + '.'),
      el('ul', { class: 'pg-temas' }, temas.map((x) => el('li', {},
        el('button', { class: 'lnk', onclick: () => { $('#tema').value = x.t.id; $('#tema').dispatchEvent(new Event('change')); fecharFicha(); } }, x.t.nome),
        el('small', {}, `${x.feitas}/${x.total} · ${x.pct}%`), seloEl(x.selo), barra(x.pct, TEMA[x.t.id] ? TEMA[x.t.id].cor : '#2F6FB0')))));
  }

  window.__leis = { garantirArvore, ARV, todasLigArt, REDE, montarSimulado, selosDe, EST, FOCO: () => FOCO, VOZ };
  iniciar().catch((e) => { console.error(e); $('#mapa').append(el('div', { class: 'vazio' }, 'Não foi possível carregar as normas. Recarregue a página.')); });
})();
