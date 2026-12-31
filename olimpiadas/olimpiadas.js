/* Painel das Olimpíadas do Conhecimento (protótipo GEO HORUS, 20/12/2026)
   Lê dados.json:
   - olimpiadas: [{id,nome,area,anos,...}]
   - escolas: [nome, municipio, uf, rede(M/E/F/P), instituicao|null]
   - reg: [escola, olimpiada, ano, ouro, prata, bronze]
   - ufs: [{uf,nome,reg,pop,d,cx,cy}]
   Nada de nome de aluno: só contagens por escola. */
(function () {
  'use strict';
  var D, ANOS = [], UFS = {}, CORES = ['#257de0', '#f47230'];
  var $ = function (s) { return document.querySelector(s); };
  var el = function (t, a, h) { var e = document.createElement(t); if (a) for (var k in a) e.setAttribute(k, a[k]); if (h != null) e.innerHTML = h; return e; };
  var esc = function (s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var fmt = function (n, d) { return (n == null || isNaN(n)) ? '–' : n.toLocaleString('pt-BR', { maximumFractionDigits: d || 0, minimumFractionDigits: d || 0 }); };
  var semAcento = function (s) { return s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase(); };
  var REDE = { M: 'Municipal', E: 'Estadual', F: 'Federal', P: 'Privada', C: 'Comunitária' };
  var estado = { aba: 'estados', comparar: [], ficha: null };

  // ---------- filtros ----------
  function F() {
    return {
      olimp: $('#f-olimp').value, de: +$('#f-de').value, ate: +$('#f-ate').value,
      rede: $('#f-rede').value, conta: $('#f-conta').value, uf: $('#f-uf').value,
      agrupa: $('#f-agrupa').checked
    };
  }
  function valor(r, conta) { // r = [esc, ol, ano, ouro, prata, bronze]
    if (conta === 'ouro') return r[3];
    if (conta === 'pts') return 3 * r[3] + 2 * r[4] + r[5];
    return r[3] + r[4] + r[5];
  }
  function passa(r, f, ignorarUf) {
    if (r[2] < f.de || r[2] > f.ate) return false;
    if (f.olimp !== 'todas' && D.olimpiadas[r[1]].id !== f.olimp) return false;
    var e = D.escolas[r[0]];
    if (f.rede === 'pub') { if (e[3] === 'P') return false; }
    else if (f.rede !== 'todas' && e[3] !== f.rede) return false;
    if (!ignorarUf && f.uf && e[2] !== f.uf) return false;
    return true;
  }
  function chaveInst(i, f) { var e = D.escolas[i]; return (f.agrupa && e[4]) ? 'I:' + e[4] : 'E:' + i; }
  function nomeChave(k) {
    if (k.indexOf('I:') === 0) return k.slice(2);
    if (k.indexOf('U:') === 0) { var u = UFS[k.slice(2)]; return u ? u.nome : k.slice(2); }
    return D.escolas[+k.slice(2)][0];
  }
  // série anual {ano: valor} e por olimpíada para um conjunto de registros
  function serie(lista, f) {
    var s = {}, so = {}, med = {};
    ANOS.forEach(function (a) { s[a] = 0; med[a] = [0, 0, 0]; });
    lista.forEach(function (r) {
      var v = valor(r, f.conta); s[r[2]] += v;
      so[r[1]] = so[r[1]] || {}; so[r[1]][r[2]] = (so[r[1]][r[2]] || 0) + v;
      med[r[2]][0] += r[3]; med[r[2]][1] += r[4]; med[r[2]][2] += r[5];
    });
    return { ano: s, olimp: so, med: med };
  }
  function anosPeriodo(f) { return ANOS.filter(function (a) { return a >= f.de && a <= f.ate; }); }
  function teveProva(a, f) { // ano conta só se TODAS as olimpíadas escolhidas tiveram prova (2020 não teve OBMEP)
    return D.olimpiadas.every(function (o) { return (f.olimp !== 'todas' && o.id !== f.olimp) || o.anos.indexOf(a) >= 0; });
  }
  function nomesSemProva(a, f) { return D.olimpiadas.filter(function (o) { return (f.olimp === 'todas' || o.id === f.olimp) && o.anos.indexOf(a) < 0; }).map(function (o) { return o.nome; }).join(' e '); }
  function variacao(s, f) { // último ano do período x ano anterior com prova
    var as = anosPeriodo(f).filter(function (a) { return teveProva(a, f); });
    if (as.length < 2) return null;
    var b = as[as.length - 1], a = as[as.length - 2];
    return { a: a, b: b, va: s[a] || 0, vb: s[b] || 0, d: (s[b] || 0) - (s[a] || 0) };
  }
  function seta(v) {
    if (!v) return '<span class="eq">–</span>';
    if (v.d > 0) return '<span class="up">▲ ' + fmt(v.d) + '</span>';
    if (v.d < 0) return '<span class="down">▼ ' + fmt(-v.d) + '</span>';
    return '<span class="eq">= 0</span>';
  }

  // ---------- pequenos gráficos ----------
  function spark(s, f) {
    var as = anosPeriodo(f).filter(function (a) { return teveProva(a, f); }); if (as.length < 2) return '';
    var w = 90, h = 24, mx = 1;
    as.forEach(function (a) { mx = Math.max(mx, s[a] || 0); });
    var pts = as.map(function (a, i) { return [(i / (as.length - 1)) * (w - 4) + 2, h - 3 - ((s[a] || 0) / mx) * (h - 6)]; });
    return '<svg width="' + w + '" height="' + h + '" aria-hidden="true"><polyline fill="none" stroke="#0B3439" stroke-width="1.6" points="' + pts.map(function (p) { return p.join(','); }).join(' ') + '"/><circle cx="' + pts[pts.length - 1][0] + '" cy="' + pts[pts.length - 1][1] + '" r="2.4" fill="#0B3439"/></svg>';
  }
  // gráfico de linhas com tooltip; series = [{nome, cor, dados:{ano:v}, anos:[anos válidos]}]
  function linhas(alvo, series, f, rotulo) {
    var as = anosPeriodo(f), W = 760, H = 260, m = { l: 44, r: 120, t: 14, b: 30 };
    var mx = 1; series.forEach(function (s) { as.forEach(function (a) { if (s.dados[a] != null) mx = Math.max(mx, s.dados[a]); }); });
    var passo = Math.pow(10, Math.floor(Math.log10(mx))); var topo = Math.ceil(mx / passo) * passo; if (topo / passo < 3) { passo /= 2; }
    var x = function (i) { return m.l + (as.length < 2 ? 0 : i / (as.length - 1)) * (W - m.l - m.r); };
    var y = function (v) { return H - m.b - (v / topo) * (H - m.t - m.b); };
    var g = '<svg viewBox="0 0 ' + W + ' ' + H + '" width="100%" role="img" aria-label="' + esc(rotulo || 'Gráfico por ano') + '">';
    for (var v = 0; v <= topo + 1e-9; v += passo) g += '<line x1="' + m.l + '" x2="' + (W - m.r) + '" y1="' + y(v) + '" y2="' + y(v) + '" stroke="#E3EEEC"/><text x="' + (m.l - 6) + '" y="' + (y(v) + 4) + '" text-anchor="end" font-size="11" fill="#56706F">' + fmt(v) + '</text>';
    as.forEach(function (a, i) { g += '<text x="' + x(i) + '" y="' + (H - 10) + '" text-anchor="middle" font-size="11" fill="#56706F">' + a + '</text>'; });
    var ult = [];
    series.forEach(function (s) {
      var seg = [], cur = [];
      as.forEach(function (a, i) { if (s.anos.indexOf(a) >= 0) cur.push([x(i), y(s.dados[a] || 0), a, s.dados[a] || 0]); else { if (cur.length) seg.push(cur); cur = []; } });
      if (cur.length) seg.push(cur);
      seg.forEach(function (c) {
        g += '<polyline fill="none" stroke="' + s.cor + '" stroke-width="2" stroke-linejoin="round" points="' + c.map(function (p) { return p[0] + ',' + p[1]; }).join(' ') + '"/>';
        c.forEach(function (p) { g += '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="4" fill="' + s.cor + '" stroke="#fff" stroke-width="2" data-tip="' + esc(s.nome + ' · ' + p[2] + ': ' + fmt(p[3])) + '"/>'; });
      });
      var l = seg.length ? seg[seg.length - 1] : null; if (l) ult.push({ y: l[l.length - 1][1], nome: s.nome, cor: s.cor });
    });
    // rótulos no fim das linhas, afastados para não encostar
    ult.sort(function (a, b) { return a.y - b.y; });
    for (var i = 1; i < ult.length; i++) if (ult[i].y - ult[i - 1].y < 14) ult[i].y = ult[i - 1].y + 14;
    ult.forEach(function (u) { g += '<text x="' + (W - m.r + 8) + '" y="' + (u.y + 4) + '" font-size="12" fill="#0B3439"><tspan fill="' + u.cor + '">●</tspan> ' + esc(u.nome.length > 16 ? u.nome.slice(0, 15) + '…' : u.nome) + '</text>'; });
    g += '</svg>';
    alvo.innerHTML = g;
  }

  // ---------- tooltip ----------
  var tip = $('#tip');
  document.addEventListener('mousemove', function (ev) {
    var t = ev.target.closest && ev.target.closest('[data-tip]');
    if (!t) { tip.hidden = true; return; }
    tip.innerHTML = t.getAttribute('data-tip'); tip.hidden = false;
    var x = ev.clientX + 14, y = ev.clientY + 14;
    if (x + 290 > innerWidth) x = ev.clientX - 290;
    tip.style.left = x + 'px'; tip.style.top = y + 'px';
  });

  // ---------- ABA ESTADOS ----------
  function desenhaEstados() {
    var f = F(), por = {}, tot = 0, nEsc = {}, porOl = {};
    D.ufs.forEach(function (u) { por[u.uf] = []; porOl[u.uf] = {}; });
    D.reg.forEach(function (r) {
      if (!passa(r, f, true)) return;
      var uf = D.escolas[r[0]][2]; if (!por[uf]) return;
      por[uf].push(r); var v = valor(r, f.conta); if (!f.uf || uf === f.uf) { tot += v; nEsc[r[0]] = 1; } // com estado escolhido, os números do alto são só dele
      porOl[uf][r[1]] = (porOl[uf][r[1]] || 0) + v;
    });
    var pc = $('#f-percap').checked, linhasUf = D.ufs.map(function (u) {
      var s = serie(por[u.uf], f), soma = 0; anosPeriodo(f).forEach(function (a) { if (teveProva(a, f)) soma += s.ano[a]; });
      return { u: u, s: s, soma: soma, taxa: soma / u.pop * 1e5, v: variacao(s.ano, f) };
    });
    var chave = pc ? 'taxa' : 'soma';
    linhasUf.sort(function (a, b) { return b[chave] - a[chave]; });
    // blocos de números
    var t = $('#tiles'), conta = { tot: 'medalhas', ouro: 'medalhas de ouro', pts: 'pontos' }[f.conta];
    var top = linhasUf[0];
    t.innerHTML = '<div class="tile"><b>' + fmt(tot) + '</b><span>' + conta + ' no período (' + f.de + '–' + f.ate + ')</span></div>' +
      '<div class="tile"><b>' + fmt(Object.keys(nEsc).length) + '</b><span>escolas com pelo menos uma medalha</span></div>' +
      (f.uf ? '<div class="tile"><b>' + (linhasUf.findIndex(function (l) { return l.u.uf === f.uf; }) + 1) + 'º</b><span>lugar de ' + esc(UFS[f.uf].nome) + ' entre os estados, ' : '<div class="tile"><b>' + esc(top.u.uf) + '</b><span>estado na frente ') + (pc ? 'por habitante' : 'em número') + '</span></div>';
    // mapa coroplético (uma cor, claro → escuro, em 5 classes por quantil)
    var vals = linhasUf.map(function (l) { return l[chave]; }).sort(function (a, b) { return a - b; });
    var q = [0.2, 0.4, 0.6, 0.8].map(function (p) { return vals[Math.floor(p * (vals.length - 1))]; });
    var ramp = ['#cce3fd', '#84b9f3', '#338ced', '#1b64be', '#0e3d7e'];
    var cls = function (v) { var i = 0; while (i < 4 && v > q[i]) i++; return i; };
    var svg = $('#mapa'), h = '';
    linhasUf.forEach(function (l) {
      var c = ramp[cls(l[chave])];
      h += '<path d="' + l.u.d + '" fill="' + c + '" data-uf="' + l.u.uf + '" class="' + (f.uf === l.u.uf ? 'sel' : '') + '" data-tip="<b>' + esc(l.u.nome) + '</b><br>' + fmt(l.soma) + ' ' + conta + '<br>' + fmt(l.taxa, 1) + ' por 100 mil hab.' + (l.v ? '<br>' + l.v.b + ' x ' + l.v.a + ': ' + fmt(l.v.vb) + ' x ' + fmt(l.v.va) : '') + '"/>';
    });
    linhasUf.forEach(function (l) { var esc5 = cls(l[chave]) >= 3; h += '<text x="' + l.u.cx + '" y="' + l.u.cy + '" text-anchor="middle" font-size="15" font-weight="600" fill="' + (esc5 ? '#fff' : '#0B3439') + '" pointer-events="none">' + l.u.uf + '</text>'; });
    svg.innerHTML = h;
    $('#mapa-tit').textContent = (pc ? 'Medalhas por 100 mil habitantes' : 'Medalhas por estado').replace('Medalhas', f.conta === 'pts' ? 'Pontos' : f.conta === 'ouro' ? 'Ouros' : 'Medalhas');
    var lim = [vals[0]].concat(q).concat([vals[vals.length - 1]]);
    $('#mapa-leg').innerHTML = ramp.map(function (c, i) { return '<span><span class="dot" style="background:' + c + '"></span>' + fmt(lim[i], pc ? 1 : 0) + '–' + fmt(lim[i + 1], pc ? 1 : 0) + '</span>'; }).join('');
    // tabela
    var tb = '<thead><tr><th>#</th><th>Estado</th><th class="n">Total</th><th class="n">Por 100 mil</th><th class="n">Variação</th><th>Tendência</th></tr></thead><tbody>';
    linhasUf.forEach(function (l, i) {
      tb += '<tr class="click" data-uf="' + l.u.uf + '"><td>' + (i + 1) + '</td><td>' + esc(l.u.nome) + '</td><td class="n">' + fmt(l.soma) + '</td><td class="n">' + fmt(l.taxa, 1) + '</td><td class="n" data-tip="' + (l.v ? l.v.b + ': ' + fmt(l.v.vb) + ' · ' + l.v.a + ': ' + fmt(l.v.va) : '') + '">' + seta(l.v) + '</td><td>' + spark(l.s.ano, f) + '</td></tr>';
    });
    $('#t-uf').innerHTML = tb + '</tbody>';
    // áreas por estado: fatia de cada estado no total do Brasil, em cada olimpíada
    // (comparar fatias, e não medalhas brutas, porque a OBMEP dá muito mais medalhas que a OBI)
    var nac = D.olimpiadas.map(function (o, i) { var t = 0; D.ufs.forEach(function (u) { t += porOl[u.uf][i] || 0; }); return t; });
    var ao;
    if (f.olimp !== 'todas') ao = '<p class="sub">Escolha "Todas" em Olimpíada para comparar as áreas.</p>';
    else {
      var fat = D.ufs.map(function (u) { return { u: u, p: D.olimpiadas.map(function (o, i) { return nac[i] ? (porOl[u.uf][i] || 0) / nac[i] * 100 : 0; }) }; });
      var mx = 0.1; fat.forEach(function (x) { x.p.forEach(function (v) { mx = Math.max(mx, v); }); });
      fat.sort(function (a, b) { return (b.p[0] + b.p[1]) - (a.p[0] + a.p[1]); });
      ao = '<div class="legenda">' + D.olimpiadas.map(function (o, i) { return '<span><span class="dot" style="background:' + CORES[i] + '"></span>' + o.nome + ' (' + o.area + ')</span>'; }).join('') + '</div><table><thead><tr><th>Estado</th><th>Fatia do Brasil em cada olimpíada</th><th>Leitura</th></tr></thead><tbody>';
      fat.forEach(function (x) {
        if (!x.p[0] && !x.p[1]) return;
        var barras = D.olimpiadas.map(function (o, i) { return '<div style="display:flex;align-items:center;gap:6px;margin:2px 0"><div style="height:9px;width:' + Math.max(x.p[i] / mx * 75, x.p[i] > 0 ? 0.6 : 0) + '%;background:' + CORES[i] + ';border-radius:0 3px 3px 0" data-tip="' + esc(x.u.nome + ' · ' + o.nome + ': ' + fmt(porOl[x.u.uf][i] || 0) + ' de ' + fmt(nac[i]) + ' no Brasil') + '"></div><span style="font-size:12px;color:#56706F">' + fmt(x.p[i], 1) + '%</span></div>'; }).join('');
        var r = x.p[0] ? x.p[1] / x.p[0] : 0, leit = !x.p[1] ? 'sem medalha na OBI' : r >= 1.5 ? 'forte em informática' : r <= 0.67 ? 'forte em matemática' : 'equilibrado';
        ao += '<tr><td style="width:60px"><b>' + x.u.uf + '</b></td><td>' + barras + '</td><td style="width:170px;font-size:13px">' + leit + '</td></tr>';
      });
      ao += '</tbody></table>';
    }
    $('#areas-uf').innerHTML = ao;
  }
  $('#mapa').addEventListener('click', function (ev) { var p = ev.target.closest('[data-uf]'); if (p) irParaUf(p.getAttribute('data-uf')); });
  $('#t-uf').addEventListener('click', function (ev) { var p = ev.target.closest('[data-uf]'); if (p) irParaUf(p.getAttribute('data-uf')); });
  function irParaUf(uf) { $('#f-uf').value = uf; trocaAba('inst'); }

  // ---------- ABA INSTITUIÇÕES ----------
  function agrupa(f) { // {chave: {regs, escolas:Set}}
    var g = {};
    D.reg.forEach(function (r) {
      if (!passa(r, f)) return;
      var k = chaveInst(r[0], f); g[k] = g[k] || { regs: [], esc: {} };
      g[k].regs.push(r); g[k].esc[r[0]] = 1;
    });
    return g;
  }
  function desenhaInst() {
    var f = F(), g = agrupa(f), busca = semAcento($('#f-busca').value.trim()), lista = [];
    Object.keys(g).forEach(function (k) {
      var e0 = D.escolas[+Object.keys(g[k].esc)[0]], nome = nomeChave(k);
      var muns = {}; Object.keys(g[k].esc).forEach(function (i) { muns[D.escolas[i][1] + '/' + D.escolas[i][2]] = 1; });
      var local = Object.keys(muns).length > 1 ? Object.keys(muns).length + ' municípios' : Object.keys(muns)[0];
      if (busca && semAcento(nome + ' ' + local).indexOf(busca) < 0) return;
      var s = serie(g[k].regs, f), soma = 0; anosPeriodo(f).forEach(function (a) { if (teveProva(a, f)) soma += s.ano[a]; });
      var porOl = D.olimpiadas.map(function (o, i) { var t = 0; for (var a in (s.olimp[i] || {})) t += s.olimp[i][a]; return t; });
      lista.push({ k: k, nome: nome, local: local, rede: e0[3], s: s, soma: soma, porOl: porOl, v: variacao(s.ano, f), n: Object.keys(g[k].esc).length });
    });
    var ordem = $('#f-ordem').value;
    lista.sort(function (a, b) {
      if (ordem === 'var') return (a.v ? a.v.d : 0) - (b.v ? b.v.d : 0) || b.soma - a.soma;
      if (ordem === 'varup') return (b.v ? b.v.d : 0) - (a.v ? a.v.d : 0) || b.soma - a.soma;
      return b.soma - a.soma;
    });
    var mostra = lista.slice(0, 300);
    var h = '<thead><tr><th>#</th><th>Instituição</th><th>Local</th><th>Rede</th>' + D.olimpiadas.map(function (o, i) { return '<th class="n"><span class="dot" style="background:' + CORES[i] + '"></span>' + o.nome + '</th>'; }).join('') + '<th class="n">Total</th><th class="n">Variação</th><th>Tendência</th></tr></thead><tbody>';
    mostra.forEach(function (l, i) {
      h += '<tr class="click" data-k="' + esc(l.k) + '"><td>' + (i + 1) + '</td><td>' + esc(l.nome) + (l.n > 1 ? ' <span class="pill">' + l.n + ' unidades</span>' : '') + '</td><td>' + esc(l.local) + '</td><td>' + (REDE[l.rede] || '') + '</td>' + l.porOl.map(function (v) { return '<td class="n">' + fmt(v) + '</td>'; }).join('') + '<td class="n"><b>' + fmt(l.soma) + '</b></td><td class="n">' + seta(l.v) + '</td><td>' + spark(l.s.ano, f) + '</td></tr>';
    });
    if (!mostra.length) h += '<tr><td colspan="9">Nada encontrado com esses filtros.</td></tr>';
    $('#t-inst').innerHTML = h + '</tbody>';
    $('#inst-rodape').textContent = fmt(lista.length) + (lista.length === 1 ? ' instituição' : ' instituições') + (lista.length > 300 ? ' (mostrando as 300 primeiras; use a busca ou o filtro de estado)' : '') + (f.uf ? ' em ' + UFS[f.uf].nome : ' no Brasil') + '.';
    if (estado.ficha) desenhaFicha(estado.ficha);
  }
  $('#t-inst').addEventListener('click', function (ev) {
    var tr = ev.target.closest('[data-k]'); if (!tr) return;
    estado.ficha = tr.getAttribute('data-k'); desenhaFicha(estado.ficha);
    $('#ficha').scrollIntoView({ behavior: 'smooth', block: 'start' });
  });

  function regsDaChave(k, f) {
    return D.reg.filter(function (r) {
      if (k.indexOf('U:') === 0) return D.escolas[r[0]][2] === k.slice(2) && passa(r, f, true);
      return chaveInst(r[0], f) === k && passa(r, f, true);
    });
  }
  function desenhaFicha(k) {
    var f = F(), regs = regsDaChave(k, f), box = $('#ficha');
    if (!regs.length) { box.hidden = true; return; }
    var s = serie(regs, f), as = anosPeriodo(f), nome = nomeChave(k);
    var escs = {}; regs.forEach(function (r) { escs[r[0]] = 1; });
    var e0 = D.escolas[+Object.keys(escs)[0]];
    var soma = 0; as.forEach(function (a) { if (teveProva(a, f)) soma += s.ano[a]; });
    // posição no estado no último ano com prova
    var asp = as.filter(function (a) { return teveProva(a, f); }), ultimo = asp[asp.length - 1];
    var rankUf = '';
    if (ultimo && k.indexOf('U:') !== 0) {
      var tot = {}; D.reg.forEach(function (r) { if (r[2] !== ultimo || !passa(r, f, true) || D.escolas[r[0]][2] !== e0[2]) return; var kk = chaveInst(r[0], f); tot[kk] = (tot[kk] || 0) + valor(r, f.conta); });
      var ord = Object.keys(tot).sort(function (a, b) { return tot[b] - tot[a]; });
      var pos = ord.indexOf(k); if (pos >= 0) rankUf = (pos + 1) + 'º lugar em ' + e0[2] + ' em ' + ultimo + ' (de ' + ord.length + ')';
    }
    var h = '<div style="display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap"><div><h2>' + esc(nome) + '</h2><p class="sub">' + (k.indexOf('U:') === 0 ? 'Estado' : esc(Object.keys(escs).length > 1 ? Object.keys(escs).length + ' unidades' : e0[1] + '/' + e0[2]) + ' · ' + (REDE[e0[3]] || '')) + (rankUf ? ' · ' + rankUf : '') + '</p></div><div><button class="btn pri" id="fi-pdf">Imprimir ou salvar em PDF</button> <button class="btn" id="fi-link">Copiar link</button> <button class="btn" id="fi-comp">+ Comparar</button> <button class="btn" id="fi-fecha">Fechar</button></div></div>';
    h += '<div class="tiles"><div class="tile"><b>' + fmt(soma) + '</b><span>no período ' + f.de + '–' + f.ate + '</span></div>';
    var v = variacao(s.ano, f);
    if (v) h += '<div class="tile"><b>' + seta(v) + '</b><span>' + v.b + ' (' + fmt(v.vb) + ') contra ' + v.a + ' (' + fmt(v.va) + ')</span></div>';
    var melhor = asp.slice().sort(function (a, b) { return s.ano[b] - s.ano[a]; })[0];
    h += '<div class="tile"><b>' + melhor + '</b><span>melhor ano (' + fmt(s.ano[melhor]) + ')</span></div></div>';
    h += '<h3>Ano a ano, por olimpíada</h3><div class="legenda">' + D.olimpiadas.map(function (o, i) { return '<span><span class="dot" style="background:' + CORES[i] + '"></span>' + o.nome + ' (' + o.area + ')</span>'; }).join('') + '</div><div id="fi-graf"></div>';
    // tabela de medalhas
    h += '<div class="tabela" style="max-height:none"><table><thead><tr><th>Ano</th><th class="n">Ouro</th><th class="n">Prata</th><th class="n">Bronze</th>' + D.olimpiadas.map(function (o) { return '<th class="n">' + o.nome + '</th>'; }).join('') + '<th class="n">Total (' + ({ tot: 'medalhas', ouro: 'ouros', pts: 'pontos' }[f.conta]) + ')</th></tr></thead><tbody>';
    as.forEach(function (a) {
      var m = s.med[a], sem = !teveProva(a, f);
      h += '<tr><td>' + a + '</td>' + (sem ? '<td colspan="' + (4 + D.olimpiadas.length) + '" class="eq">ano fora da soma: não houve ' + nomesSemProva(a, f) + (D.olimpiadas.some(function (o, i) { return (s.olimp[i] || {})[a]; }) ? ' (OBI: ' + fmt((s.olimp[1] || {})[a] || 0) + ')' : '') + '</td>' : '<td class="n">' + m[0] + '</td><td class="n">' + m[1] + '</td><td class="n">' + m[2] + '</td>' + D.olimpiadas.map(function (o, i) { return '<td class="n">' + (o.anos.indexOf(a) < 0 ? '<span class="eq">–</span>' : fmt((s.olimp[i] || {})[a] || 0)) + '</td>'; }).join('') + '<td class="n"><b>' + fmt(s.ano[a]) + '</b></td>') + '</tr>';
    });
    h += '</tbody></table></div>';
    // antes x depois (núcleo olímpico, troca de professor, etc.)
    h += '<div id="fi-mud" class="nao-papel"><h3>Antes e depois de uma mudança</h3><p class="sub">Ex.: o ano em que o núcleo olímpico começou, ou em que um professor saiu. O painel compara a média de medalhas por ano antes e depois.</p>';
    h += '<label class="sub">A mudança começou em <select id="fi-ano">' + asp.slice(1).map(function (a) { return '<option' + (a === asp[Math.floor(asp.length / 2)] ? ' selected' : '') + '>' + a + '</option>'; }).join('') + '</select></label><div id="fi-ad"></div>';
    h += '</div>';   // só vai para o papel depois que a pessoa escolhe o ano da mudança
    // texto para divulgação
    h += '<h3 class="nao-papel">Texto para divulgação</h3><textarea class="texto-div" id="fi-txt" aria-label="Texto para divulgação"></textarea><p><button class="btn pri" id="fi-copia">Copiar texto</button></p>';
    h = '<p class="so-papel sub">Painel das Olimpíadas do Conhecimento · GEO HORUS · geohorus.com/olimpiadas</p>' + h +
      '<p class="so-papel sub">Fonte: listas públicas de medalhistas da OBMEP e da OBI (contagem por escola, sem nome de aluno). Dados reunidos em ' + D.gerado.split('-').reverse().join('/') + '. Medalha depende também de quantos alunos a escola inscreve e das regras de cada edição.</p>';
    box.innerHTML = h; box.hidden = false;
    linhas($('#fi-graf'), D.olimpiadas.map(function (o, i) { return { nome: o.nome, cor: CORES[i], dados: s.olimp[i] || {}, anos: o.anos }; }).filter(function (x, i) { return f.olimp === 'todas' || D.olimpiadas[i].id === f.olimp; }), f, 'Medalhas por ano de ' + nome);
    function antesDepois() {
      var c = +$('#fi-ano').value, an = asp.filter(function (a) { return a < c; }), de = asp.filter(function (a) { return a >= c; });
      var med = function (l) { var t = 0; l.forEach(function (a) { t += s.ano[a]; }); return l.length ? t / l.length : 0; };
      var ma = med(an), md = med(de), d = ma ? (md - ma) / ma * 100 : null;
      $('#fi-ad').innerHTML = '<div class="tiles"><div class="tile"><b>' + fmt(ma, 1) + '</b><span>média por ano antes (' + an.join(', ') + ')</span></div><div class="tile"><b>' + fmt(md, 1) + '</b><span>média por ano depois (' + de.join(', ') + ')</span></div><div class="tile"><b class="' + (md > ma ? 'up' : md < ma ? 'down' : 'eq') + '">' + (d == null ? '–' : (d > 0 ? '+' : '') + fmt(d, 0) + '%') + '</b><span>diferença</span></div></div>' +
        '<div class="aviso">Leia com cuidado: poucos anos de comparação, mudança nas regras da olimpíada (a OBMEP aumentou o número de medalhas em 2023) e o número de alunos inscritos também mudam o resultado. Compare com o estado no mesmo período antes de concluir.</div>';
    }
    $('#fi-ano') && $('#fi-ano').addEventListener('change', function () { $('#fi-mud').classList.remove('nao-papel'); antesDepois(); }); if ($('#fi-ano')) antesDepois();
    // texto pronto
    var partes = [];
    if (ultimo) {
      var m = s.med[ultimo], tm = m[0] + m[1] + m[2];
      var ol = D.olimpiadas.filter(function (o, i) { return ((s.olimp[i] || {})[ultimo] || 0) > 0; }).map(function (o) { return o.nome; });
      partes.push(nome + ' conquistou ' + tm + ' medalha' + (tm === 1 ? '' : 's') + ' em ' + ultimo + (ol.length ? ' (' + ol.join(' e ') + ')' : '') + ': ' + m[0] + ' de ouro, ' + m[1] + ' de prata e ' + m[2] + ' de bronze.');
    }
    if (rankUf) partes.push('É o ' + rankUf.replace(' (de', ', entre').replace(')', ' instituições premiadas') + '.');
    if (soma) partes.push('De ' + f.de + ' a ' + f.ate + ', foram ' + fmt(soma) + ' ' + ({ tot: 'medalhas', ouro: 'medalhas de ouro', pts: 'pontos' }[f.conta]) + '.');
    partes.push('Fonte: resultados oficiais ' + D.olimpiadas.filter(function (o) { return f.olimp === 'todas' || o.id === f.olimp; }).map(function (o) { return o.nome; }).join(' e ') + '; painel GEO HORUS.');
    $('#fi-txt').value = partes.join(' ');
    $('#fi-copia').addEventListener('click', function () { var t = $('#fi-txt'); t.select(); (navigator.clipboard ? navigator.clipboard.writeText(t.value) : Promise.reject()).then(function () { $('#fi-copia').textContent = 'Copiado'; }, function () { document.execCommand('copy'); }); });
    $('#fi-fecha').addEventListener('click', function () { estado.ficha = null; box.hidden = true; });
    // resumo da instituição: imprimir (a folha de impressão do CSS mostra só a ficha) e link que abre direto nela
    $('#fi-pdf').addEventListener('click', function () { var t = document.title; document.title = nome + ' nas olimpíadas do conhecimento'; window.print(); document.title = t; });
    $('#fi-link').addEventListener('click', function () {
      var b = this, u = location.origin + location.pathname + '?ficha=' + encodeURIComponent(k.indexOf('E:') === 0 ? 'E:' + [e0[0], e0[1], e0[2]].join('|') : k);
      (navigator.clipboard ? navigator.clipboard.writeText(u) : Promise.reject()).then(function () { b.textContent = 'Link copiado'; }, function () { window.prompt('Copie o link:', u); });
    });
    $('#fi-comp').addEventListener('click', function () { addComparar(k); trocaAba('comparar'); });
  }

  // ---------- ABA COMPARAR ----------
  var indiceBusca = null;
  function montaIndice() {
    var f = F(), g = {};
    D.escolas.forEach(function (e, i) { var k = chaveInst(i, f); if (!g[k]) g[k] = { k: k, nome: nomeChave(k), local: e[1] + '/' + e[2] }; else if (k[0] === 'I') g[k].local = 'várias unidades'; });
    indiceBusca = Object.keys(g).map(function (k) { return g[k]; });
    D.ufs.forEach(function (u) { indiceBusca.push({ k: 'U:' + u.uf, nome: u.nome, local: 'estado (' + u.uf + ')', uf: u.uf }); });
    indiceBusca.forEach(function (x) { x.b = semAcento(x.nome + ' ' + x.local + ' ' + (x.uf || '')); });
  }
  $('#c-busca').addEventListener('input', function () {
    if (!indiceBusca) montaIndice();
    var q = semAcento(this.value.trim()), res = $('#c-res');
    if (q.length < 2) { res.hidden = true; return; }
    // estado com a sigla exata primeiro, depois nomes que começam com o texto, depois os que contêm
    var nota = function (x) { if (x.uf && x.uf.toLowerCase() === q) return 0; var n = semAcento(x.nome); if (n.indexOf(q) === 0) return 1; if (n.indexOf(q) >= 0) return 2; return x.b.indexOf(q) >= 0 ? 3 : 9; };
    var ach = indiceBusca.map(function (x) { return [nota(x), x]; }).filter(function (p) { return p[0] < 9; }).sort(function (a, b) { return a[0] - b[0]; }).slice(0, 30).map(function (p) { return p[1]; });
    res.innerHTML = ach.map(function (x) { return '<div data-k="' + esc(x.k) + '">' + esc(x.nome) + ' <span class="pill">' + esc(x.local) + '</span></div>'; }).join('') || '<div>Nada encontrado</div>';
    res.hidden = false;
  });
  $('#c-res').addEventListener('click', function (ev) { var d = ev.target.closest('[data-k]'); if (!d) return; addComparar(d.getAttribute('data-k')); $('#c-busca').value = ''; this.hidden = true; });
  function addComparar(k) { if (estado.comparar.indexOf(k) < 0 && estado.comparar.length < 4) estado.comparar.push(k); desenhaComparar(); }
  $('#c-chips').addEventListener('click', function (ev) { var b = ev.target.closest('[data-rm]'); if (!b) return; estado.comparar.splice(+b.getAttribute('data-rm'), 1); desenhaComparar(); });
  function desenhaComparar() {
    var f = F(), cores = ['#257de0', '#f47230', '#00b894', '#f2a600'];
    $('#c-chips').innerHTML = estado.comparar.map(function (k, i) { return '<span class="chip"><span class="dot" style="background:' + cores[i] + '"></span>' + esc(nomeChave(k)) + ' <button data-rm="' + i + '" aria-label="Tirar">×</button></span>'; }).join('');
    if (!estado.comparar.length) { $('#c-graf').innerHTML = '<p class="sub">Comece digitando acima. Dica: compare a sua instituição com o estado dela, ou dois IFs.</p>'; $('#c-tab').innerHTML = ''; return; }
    var as = anosPeriodo(f), anosOk = as.filter(function (a) { return teveProva(a, f); });
    var ss = estado.comparar.map(function (k, i) { var s = serie(regsDaChave(k, f), f); return { nome: nomeChave(k), cor: cores[i], dados: s.ano, anos: anosOk, s: s }; });
    linhas($('#c-graf'), ss, f, 'Comparação ano a ano');
    var t = '<table><thead><tr><th>Ano</th>' + ss.map(function (s) { return '<th class="n"><span class="dot" style="background:' + s.cor + '"></span>' + esc(s.nome) + '</th>'; }).join('') + '</tr></thead><tbody>';
    as.forEach(function (a) { t += '<tr><td>' + a + '</td>' + ss.map(function (s) { return '<td class="n">' + (anosOk.indexOf(a) < 0 ? '<span class="eq">sem ' + nomesSemProva(a, f) + '</span>' : fmt(s.dados[a])) + '</td>'; }).join('') + '</tr>'; });
    $('#c-tab').innerHTML = t + '</tbody></table>';
  }

  // ---------- abas e eventos ----------
  function trocaAba(a) {
    estado.aba = a;
    document.querySelectorAll('[role=tab]').forEach(function (b) { b.setAttribute('aria-selected', b.getAttribute('data-aba') === a); });
    document.querySelectorAll('[role=tabpanel]').forEach(function (p) { p.hidden = p.id !== 'aba-' + a; });
    desenha();
    try { history.replaceState(null, '', '#' + a); } catch (e) { }
  }
  document.querySelector('.abas').addEventListener('click', function (ev) { var b = ev.target.closest('[data-aba]'); if (b) trocaAba(b.getAttribute('data-aba')); });
  function desenha() {
    if (estado.aba === 'estados') desenhaEstados();
    else if (estado.aba === 'inst') desenhaInst();
    else if (estado.aba === 'comparar') desenhaComparar();
  }
  var tmr; function logo() { clearTimeout(tmr); tmr = setTimeout(desenha, 120); }
  ['#f-olimp', '#f-de', '#f-ate', '#f-rede', '#f-conta', '#f-uf', '#f-ordem', '#f-percap'].forEach(function (s) { $(s).addEventListener('change', desenha); });
  $('#f-agrupa').addEventListener('change', function () { indiceBusca = null; estado.ficha = null; $('#ficha').hidden = true; desenha(); });
  $('#f-busca').addEventListener('input', logo);

  // ---------- carga ----------
  fetch('dados.json?v=20261230').then(function (r) { return r.json(); }).then(function (d) {
    D = d;
    var s = {}; D.olimpiadas.forEach(function (o) { o.anos.forEach(function (a) { s[a] = 1; }); });
    for (var a = Math.min.apply(null, Object.keys(s)); a <= Math.max.apply(null, Object.keys(s)); a++) ANOS.push(a);
    D.ufs.forEach(function (u) { UFS[u.uf] = u; });
    D.olimpiadas.forEach(function (o) { $('#f-olimp').appendChild(el('option', { value: o.id }, esc(o.nome + ' · ' + o.area))); });
    ANOS.forEach(function (a) { $('#f-de').appendChild(el('option', null, a)); $('#f-ate').appendChild(el('option', null, a)); });
    $('#f-de').value = ANOS[0]; $('#f-ate').value = ANOS[ANOS.length - 1];
    D.ufs.slice().sort(function (a, b) { return a.nome.localeCompare(b.nome); }).forEach(function (u) { $('#f-uf').appendChild(el('option', { value: u.uf }, esc(u.nome))); });
    // link direto: #inst, ?uf=AL, ?q=IFAL
    var p = new URLSearchParams(location.search);
    if (p.get('uf') && UFS[p.get('uf').toUpperCase()]) $('#f-uf').value = p.get('uf').toUpperCase();
    if (p.get('q')) $('#f-busca').value = p.get('q');
    // ?ficha=I:IFAL abre a ficha da instituição; escola vai pelo nome (E:nome|município|UF), porque o número dela muda a cada atualização
    var fi = p.get('ficha');
    if (fi) {
      if (fi.indexOf('E:') === 0) { var alvo = fi.slice(2), n = -1; D.escolas.some(function (e, i) { if ([e[0], e[1], e[2]].join('|') === alvo) { n = i; return true; } return false; }); fi = n >= 0 ? chaveInst(n, F()) : null; }
      else if (!D.escolas.some(function (e) { return 'I:' + e[4] === fi; })) fi = null;
      if (fi) { estado.ficha = fi; $('#f-busca').value = nomeChave(fi); trocaAba('inst'); $('#ficha').scrollIntoView(); return; }
    }
    var h = location.hash.replace('#', '');
    trocaAba(['estados', 'inst', 'comparar', 'metodo'].indexOf(h) >= 0 ? h : (p.get('q') || p.get('uf') ? 'inst' : 'estados'));
  }).catch(function () { $('#tiles').innerHTML = '<div class="aviso">Não consegui carregar os dados. Tente recarregar a página.</div>'; });
})();
