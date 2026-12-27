/* ============================================================================
   PradRealTela: a tela que recebe o KML/KMZ, mostra o diagnóstico e deixa escolher o hectare.
   abrir({el, jogar(terreno), voltar()}) monta tudo dentro de `el`. Quem lê os dados é o PradReal.
   ============================================================================ */
(function (raiz) {
'use strict';
const Q = raiz.PradReal, esc = s => String(s).replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
const ha = v => (v < 10 ? v.toFixed(v < 1 ? 2 : 1) : Math.round(v).toLocaleString('pt-BR')).replace('.', ',') + ' ha', pct = v => Math.round(v * 100) + '%', dataBR = s => s.split('-').reverse().join('/');
const ZN = {mata: 'beira da mata', encosta: 'encosta', margem: 'margem', brejo: 'brejo'};

/* ---------- exemplos prontos (exemplos-real.js): a leitura já feita, para jogar sem internet ---------- */
const b64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
async function infla(s) { return new Uint8Array(await new Response(new Blob([b64(s)]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer()); }
async function desempacotar(x) {
  const g = Q.grade(x.polis), n = g.W * g.H, [k, dm, md] = await Promise.all([infla(x.k), infla(x.dem), infla(x.med)]), alt = new Int16Array(dm.buffer), dem = new Float32Array(n), med = new Float32Array(n);
  if (k.length !== n || alt.length !== n) throw new Error('O exemplo não combina com esta versão do jogo.');
  for (let i = 0, h = 0; i < n; i++) { h += alt[i]; dem[i] = h / 10; med[i] = md[i] / 200; }
  return Q.analisar({nome: x.nome, g, k, dem, s2: {med, datas: x.datas, dataFoto: x.dataFoto}, foto: x.foto, perdeu: x.perdeu, chuva: x.chuva, uf: x.uf, bioma: x.bioma, solo: x.solo, soloP: x.soloP, rios: x.rios, escRio: x.escRio, faltou: []}, true);
}

function abrir(op) {
  const el = op.el, EX = raiz.PRAD_EXEMPLOS || []; let D = null, sq = null, conta = null, modo = 'foto', perto = false, vez = 0, lugares = [], foto = null, camada = null, morto = false, mv = null;
  const $ = s => el.querySelector(s);
  el.hidden = false; el.className = 'pg-real';

  function comeco(erro) { D = null; vez++;
    el.innerHTML = `<div class="pg-rcab"><button class="pg-b claro" data-r="voltar">‹ Voltar</button><h2>Trazer uma área real</h2></div>
     <div class="pg-rcorpo"><div class="pg-rcol">${erro ? `<div class="pg-aviso2 ruim" role="alert">${esc(erro)}</div>` : ''}
      <p>Desenhe um pedaço de terra no Google Earth. O jogo busca o que os satélites veem ali e monta o terreno: mata, capim, córrego e relevo.</p>
      <ol class="pg-ul"><li>No Google Earth, use <b>Adicionar polígono</b> e contorne a área.</li><li>Salve ou exporte como <b>KML</b> ou <b>KMZ</b>.</li><li>Escolha o arquivo aqui embaixo.</li></ol>
      <label class="pg-b ouro cheio pg-arq">Escolher o arquivo KML ou KMZ<input type="file" accept=".kml,.kmz,application/vnd.google-earth.kml+xml,application/vnd.google-earth.kmz"></label>
      <p class="pg-sub">De 0,1 hectare até 4 km de ponta a ponta. Leva de 10 segundos a 1 minuto.</p>
      ${raiz.PRAD_PREVIA ? '<div class="pg-aviso2">Nesta prévia em página o seu arquivo não carrega, porque ela não pode acessar os satélites. Use os exemplos abaixo, ou abra o arquivo HTML do jogo no computador.</div>' : ''}
      ${EX.length ? `<h3>Ou veja um exemplo pronto</h3>${EX.map((x, i) => `<button class="pg-b claro cheio" data-r="ex" data-k="${i}">${esc(x.nome)}<small>${esc(x.sobre)}</small></button>`).join('')}` : ''}
      <p class="pg-sub"><b>Privacidade:</b> o arquivo não sai do seu aparelho. Para buscar as imagens, o navegador manda aos serviços públicos (Microsoft Planetary Computer, IBGE e NASA) só o retângulo em volta da área.</p></div></div>`;
    $('input').addEventListener('change', e => { if (e.target.files[0]) arquivo(e.target.files[0]); }); }

  async function arquivo(f) { const v = ++vez; try {
      if (f.size > 20e6) throw new Error('O arquivo passa de 20 MB. Salve no Google Earth só a área que você quer.');
      const b = await f.arrayBuffer(), zip = b.byteLength > 4 && new DataView(b).getUint32(0, true) === 0x04034b50; lugares = Q.lerKML(zip ? await Q.abrirKMZ(b) : new TextDecoder().decode(b));
      if (v !== vez || morto) return; if (!lugares.length) throw new Error('Não achei nenhum polígono neste arquivo. No Google Earth, use “Adicionar polígono”, não um marcador.');
      if (lugares.length === 1) return ler(lugares[0]);
      el.querySelector('.pg-rcol').innerHTML = `<h3>O arquivo tem ${lugares.length} áreas. Qual você quer?</h3>` + lugares.slice(0, 40).map((l, i) => `<button class="pg-b claro cheio" data-r="lugar" data-k="${i}">${esc(l.nome || 'Área ' + (i + 1))}</button>`).join('');
    } catch (e) { if (v === vez && !morto) comeco(e.message); } }

  async function ler(l) { const v = ++vez; el.querySelector('.pg-rcol').innerHTML = `<h3>${esc(l.nome || 'Sua área')}</h3><p class="pg-rmsg" role="status">Começando…</p><div class="pg-med"><i style="width:4%"></i></div><p class="pg-sub">O jogo compara imagens de vários meses, para separar a mata do capim que só fica verde na chuva.</p>`;
    try { const d = await Q.ler(l, (t, f) => { if (v !== vez || morto) return; $('.pg-rmsg').textContent = t; $('.pg-med i').style.width = Math.max(4, Math.round(f * 100)) + '%'; }); if (v === vez && !morto) mostra(d); }
    catch (e) { if (v === vez && !morto) comeco(/fetch|network|abort|HTTP/i.test(e.message || '') || e.name === 'AbortError' ? 'Um dos serviços de satélite não respondeu. Confira a internet e tente de novo em um minuto.' : e.message); } }

  /* ---------- diagnóstico ---------- */
  async function mostra(d) { D = d; sq = Q.sugerir(D); foto = null; modo = 'foto'; perto = false;
    el.querySelector('.pg-rcorpo').innerHTML = `<div class="pg-rcol pg-rmapa"><div class="pg-rcv"><canvas aria-label="Mapa da área. Toque para mudar o hectare do jogo."></canvas><span class="pg-rn" aria-hidden="true">N ↑</span></div>
      <div class="pg-chips"><button class="pg-op" data-r="foto">Satélite</button><button class="pg-op" data-r="classes">O que o jogo viu</button><button class="pg-op" data-r="perto">Aproximar</button></div><div class="pg-rleg"></div><p class="pg-sub">O quadrado branco é o hectare do jogo. Toque no mapa para mudar de lugar.</p>
      <div class="pg-rsq" role="status"></div><button class="pg-b ouro cheio" data-r="jogar">Jogar este hectare</button></div><div class="pg-rcol pg-rdiag"></div>`;
    const cv = $('canvas'); cv.addEventListener('pointerdown', e => { mv = 1; try { cv.setPointerCapture(e.pointerId); } catch (x) {} move(e); }); cv.addEventListener('pointermove', e => { if (mv && !perto) move(e); }); const f = () => { if (mv) { mv = null; if (perto) desenha(); } }; cv.addEventListener('pointerup', f); cv.addEventListener('pointercancel', f);
    fotoDe(D).then(c => { foto = c; if (!morto && D === d) desenha(); }); pintaClasses(); diag(); desenha(); }
  function diag() { const r = D.res, C = Object.keys(r.classes).sort((a, b) => r.classes[b] - r.classes[a]), cam = Q.caminhos(D), cui = Q.cuidados(D);
    $('.pg-rdiag').innerHTML = `<h2>${esc(D.nome)}</h2><p class="pg-sub">${ha(r.ha)}${D.uf ? ', ' + esc(D.uf) : ''}${D.bioma ? ', ' + esc(D.bioma) : ''}</p>
     <h3>O que cobre o chão hoje</h3>${C.map(k => `<div class="pg-dado"><span>${Q.CLASSE[k].n}</span><div class="pg-med"><i style="width:${Math.max(2, Math.round(r.classes[k] / r.ha * 100))}%;background:${Q.CLASSE[k].cor}"></i></div><b>${ha(r.classes[k])}</b></div>`).join('')}
     <h3>O lugar</h3><ul class="pg-ul"><li>Mata em ${pct(r.mata1km)} da área e do quilômetro em volta.</li><li>${r.app > .005 ? `${ha(r.app)} a até 30 m de córrego. Sem mata: <b>${ha(r.appSem)}</b>.` : 'Nenhum córrego encostado na área.'}</li><li>${pct(r.ingreme)} da área com declive acima de 20%.</li>${r.chuvaAno ? `<li>Chuva média de ${Math.round(r.chuvaAno / 10) * 10} mm por ano.</li>` : ''}${D.solo ? `<li>Solo no mapa do IBGE: ${esc(D.solo)}.</li>` : ''}</ul>
     <label class="pg-rliga"><input type="checkbox" data-r="rel" ${D.usarRelevo ? 'checked' : ''}> Usar também os córregos que o relevo sugere <small>Podem não existir. Desligue se você conhece o lugar e sabe que ali não corre água.</small></label>
     <h3>Caminhos possíveis</h3>${cam.map(c => `<div class="pg-rcam"><b>${c.t}: ${ha(c.ha)}</b><p>${c.m}</p><p class="pg-sub">${c.p}</p></div>`).join('') || '<p>Não há chão para plantar dentro da área.</p>'}
     ${cui.length ? `<h3>Cuidado com esta leitura</h3>${cui.map(c => `<div class="pg-aviso2">${esc(c)}</div>`).join('')}` : ''}
     <h3>O que o satélite não vê</h3><p>Quantas plantinhas já nascem, se o solo está duro ou pobre e onde há formigueiro. No jogo, isso é estimativa. No campo, é você quem mede.</p>
     <p class="pg-sub">Fontes: Sentinel-2 (${D.s2.datas.map(dataBR).join(', ')}), ESA WorldCover 2021 (10 m) e Copernicus DEM (30 m), pelo Microsoft Planetary Computer. ${D.escRio ? `Córregos: ${D.escRio}. ` : ''}Chuva: NASA POWER. Solo e bioma: IBGE. Não substitui vistoria nem laudo.</p>`;
    $('[data-r=rel]').addEventListener('change', e => { Q.analisar(D, e.target.checked); pintaClasses(); diag(); desenha(); }); }

  /* ---------- mapa ---------- */
  function fotoDe(d) { return new Promise(ok => { if (d.s2.rgb) { const c = document.createElement('canvas'); c.width = d.g.W; c.height = d.g.H; const x = c.getContext('2d'), I = x.createImageData(c.width, c.height); for (let i = 0; i < d.g.W * d.g.H; i++) { for (let b = 0; b < 3; b++) I.data[i * 4 + b] = d.s2.rgb[i * 3 + b]; I.data[i * 4 + 3] = 255; } x.putImageData(I, 0, 0); return ok(c); } const m = new Image(); m.onload = () => ok(m); m.onerror = () => ok(null); m.src = d.foto || ''; }); }
  function pintaClasses() { const {W, H} = D.g, c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d'), I = x.createImageData(W, H), cor = {}; for (const k in Q.CLASSE) cor[k] = [1, 3, 5].map(i => parseInt(Q.CLASSE[k].cor.slice(i, i + 2), 16)); for (let i = 0; i < W * H; i++) { const q = cor[D.k[i]] || [128, 128, 128]; I.data.set([q[0], q[1], q[2], 255], i * 4); } x.putImageData(I, 0, 0); camada = c; }
  function quadro() { const g = D.g; let a = 1e9, b = 1e9, c = -1e9, d = -1e9; if (perto) { a = sq.x0 - 200; c = sq.x0 + 300; b = sq.y0 - 200; d = sq.y0 + 300; } else { for (const p of g.polis) for (const [x, y] of p[0]) { a = Math.min(a, x); b = Math.min(b, y); c = Math.max(c, x); d = Math.max(d, y); } const m = Math.max(80, (c - a) * .08, (d - b) * .08); a -= m; b -= m; c += m; d += m; } const l = Math.max(c - a, d - b); return {x: (a + c) / 2 - l / 2, y: (b + d) / 2 - l / 2, l}; }
  function desenha() { const cv = $('canvas'); if (!cv || !D) return; const dp = Math.min(raiz.devicePixelRatio || 1, 2), L = Math.round(cv.clientWidth * dp); if (!L) return; if (cv.width !== L) cv.width = cv.height = L; const x = cv.getContext('2d'), q = quadro(), e = L / q.l, P = p => [(p[0] - q.x) * e, (p[1] - q.y) * e], W = D.g.W * Q.PX, H = D.g.H * Q.PX;
    x.fillStyle = '#cfe3d4'; x.fillRect(0, 0, L, L); const im = modo === 'foto' ? foto : camada; x.imageSmoothingEnabled = modo === 'foto'; if (im) x.drawImage(im, -q.x * e, -q.y * e, W * e, H * e);
    x.lineJoin = 'round'; for (const r of D.A.linhas) { x.beginPath(); r.p.forEach((p, i) => { const s = P(p); i ? x.lineTo(s[0], s[1]) : x.moveTo(s[0], s[1]); }); x.setLineDash(r.of ? [] : [5 * dp, 4 * dp]); x.lineWidth = 2.4 * dp; x.strokeStyle = '#59c2ff'; x.stroke(); } x.setLineDash([]);
    for (const p of D.g.polis) for (const r of p) { x.beginPath(); r.forEach((v, i) => { const s = P(v); i ? x.lineTo(s[0], s[1]) : x.moveTo(s[0], s[1]); }); x.lineWidth = 4.5 * dp; x.strokeStyle = 'rgba(30,24,12,.55)'; x.stroke(); x.lineWidth = 2.4 * dp; x.strokeStyle = '#ffe15a'; x.stroke(); }
    const s = P([sq.x0, sq.y0]), t = 100 * e; x.fillStyle = 'rgba(255,255,255,.16)'; x.fillRect(s[0], s[1], t, t); x.lineWidth = 5 * dp; x.strokeStyle = 'rgba(30,24,12,.6)'; x.strokeRect(s[0], s[1], t, t); x.lineWidth = 2.6 * dp; x.strokeStyle = '#fff'; x.strokeRect(s[0], s[1], t, t);
    const vistos = new Set(D.g.dentro.length ? Array.from(D.k) : []); $('.pg-rleg').innerHTML = (modo === 'foto' ? `<span>Sentinel-2 de ${dataBR(D.s2.dataFoto)}, cada ponto tem 10 m</span>` : Object.keys(Q.CLASSE).filter(k => vistos.has(+k)).map(k => `<span><i style="background:${Q.CLASSE[k].cor}"></i>${Q.CLASSE[k].n}</span>`).join('')) + `<span><i class="tr" style="background:#59c2ff"></i>Córrego no mapa do IBGE</span>${D.usarRelevo ? '<span><i class="tr pt"></i>Sugerido pelo relevo</span>' : ''}`;
    for (const k of ['foto', 'classes']) $(`[data-r=${k}]`).setAttribute('aria-pressed', modo === k); const bp = $('[data-r=perto]'); bp.textContent = perto ? 'Ver a área toda' : 'Aproximar'; bp.setAttribute('aria-pressed', perto);
    conta = Q.conferir(D, sq.x0, sq.y0); const zs = Object.keys(ZN).filter(k => conta.zonas[k] >= 8), ok = conta.plantavel >= .12; $('.pg-rsq').innerHTML = ok ? `Neste hectare, perto de <b>${pct(conta.plantavel)}</b> é chão para plantar: ${zs.map(k => `${ZN[k]} ${pct(conta.zonas[k] / 400)}`).join(', ')}.${conta.mata > .02 ? ` Mata em pé: ${pct(conta.mata)}.` : ''}${conta.fora > .02 ? ` Fora da sua divisa: ${pct(conta.fora)}.` : ''}` : '<b>Aqui quase não há chão para plantar.</b> Toque em outro ponto dentro da linha amarela.'; $('[data-r=jogar]').disabled = !ok; }
  function move(e) { const cv = $('canvas'), q = quadro(), v = q.l / cv.clientWidth; sq = {x0: Math.max(0, Math.min(D.g.W * Q.PX - 100, Math.round((q.x + e.offsetX * v - 50) / 5) * 5)), y0: Math.max(0, Math.min(D.g.H * Q.PX - 100, Math.round((q.y + e.offsetY * v - 50) / 5) * 5))}; if (!perto) desenha(); }

  const ACT = {voltar() { if (D) return comeco(); sair(); op.voltar(); }, async ex(d) { const v = ++vez; try { const x = await desempacotar(EX[d.k]); if (v === vez && !morto) mostra(x); } catch (e) { if (!morto) comeco(e.message); } }, lugar(d) { ler(lugares[d.k]); }, foto() { modo = 'foto'; desenha(); }, classes() { modo = 'classes'; desenha(); }, perto() { perto = !perto; desenha(); },
    jogar() { try { const t = Q.terreno(D, sq.x0, sq.y0); sair(); op.jogar(t); } catch (e) { $('.pg-rsq').textContent = e.message; } }};
  const clique = e => { const b = e.target.closest('[data-r]'); if (!b || b.disabled || b.tagName === 'INPUT') return; e.stopPropagation(); if (ACT[b.dataset.r]) ACT[b.dataset.r](b.dataset); }, tam = () => desenha();
  el.addEventListener('click', clique); raiz.addEventListener('resize', tam);
  function sair() { morto = true; vez++; el.removeEventListener('click', clique); raiz.removeEventListener('resize', tam); el.innerHTML = ''; el.hidden = true; }
  comeco(); return {sair, arquivo, _: () => ({D, sq}), escolher(x0, y0) { sq = {x0, y0}; desenha(); }};
}
raiz.PradRealTela = {abrir};
})(typeof self !== 'undefined' ? self : this);
