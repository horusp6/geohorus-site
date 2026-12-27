/* ============================================================================
   PradVista: desenha a área (motor.js) numa tela. Só lê o estado, nunca muda.
   proj 'iso' = isométrica 2:1 · 'topo' = vista de cima com árvores em pé, como no Rebrota.
   ============================================================================ */
(function (raiz) {
'use strict';
const M = raiz.PradMotor, {SP, N, CEL} = M, cl = M.cl;
const hash = (a, b) => { let h = (a * 374761393 + b * 668265263) | 0; h = (h ^ h >>> 13) * 1274126177 | 0; return ((h ^ h >>> 16) >>> 0) / 4294967296; };
let REAL = null; // terreno da partida aberta, quando é uma área real (area-real.js)
const altReal = (x, y) => { const T = REAL, m = T.nj - 1.001, u = cl((x + T.jan) / T.pas, 0, m), v = cl((y + T.jan) / T.pas, 0, m), i = u | 0, j = v | 0, f = u - i, g = v - j, c = j * T.nj + i, a = T.alt; return (a[c] * (1 - f) + a[c + 1] * f) * (1 - g) + (a[c + T.nj] * (1 - f) + a[c + T.nj + 1] * f) * g; };
const clsReal = (x, y) => { const T = REAL, i = (x + T.jan) / 2 | 0, j = (y + T.jan) / 2 | 0; return i < 0 || j < 0 || i >= T.nc || j >= T.nc ? 0 : T.cls[j * T.nc + i]; };
const alt = (x, y) => REAL ? altReal(x, y) : y > 100 ? -.8 : 12 * Math.pow(cl(1 - y / 104, 0, 1.24), 1.15) + .8 * Math.sin(x / 17) * cl(1 - y / 100, 0, 1);
const PROJ = {
  iso:  {ux: 6, uy: 3, hz: 8.49, vt: 7.35, p: (x, y, h) => [(x - y) * 6, (x + y) * 3 - (alt(x, y) + (h || 0)) * 7.35], inv(X, Y) { let x = 50, y = 50; const k = REAL ? .4 : 1; for (let i = 0; i < (REAL ? 40 : 14); i++) { const e = alt(x, y) * 7.35, s = (Y + e) / 3, d = X / 6; x += ((s + d) / 2 - x) * k; y += ((s - d) / 2 - y) * k; } return [x, y]; }, prof: (x, y) => x + y},
  topo: {ux: 9, uy: 9, hz: 9, vt: 8, p: (x, y, h) => [x * 9, y * 9 - (h || 0) * 8], inv: (X, Y) => [X / 9, Y / 9], prof: (x, y) => y}
};
let X0 = -26, X1 = 126, Y0 = -26, Y1 = 118;
const janela = E => { REAL = E.real || null; if (REAL) { X0 = Y0 = -REAL.jan; X1 = Y1 = 100 + REAL.jan; } else { X0 = Y0 = -26; X1 = 126; Y1 = 118; } };

function criar(tela, E, folha, op) {
  op = op || {}; janela(E);
  const A = PRAD_ARTE, V = {E, z: op.z || 1, cx: 0, cy: 0, modo: 'normal', proj: op.proj || 'iso', sel: null, parcelas: [], bichos: [], marcas: [], anim: true, sujo: true, chaoSujo: true, dica: null, fantasmas: null, gente: null, velho: null, ocultas: null, semCerca: null, ocNinho: null, ocPol: 0, ocPal: 0, aceiro: 1, pinos: [], covas: [], ocCova: null, ocVerde: null, molhadas: null, metodo: null, zonaAcesa: null, onde: null, solta: null, adub: null, ocAdub: null};
  let P = PROJ[V.proj]; const g = tela.getContext('2d'), dpr = () => Math.min(op.dpr || (raiz.devicePixelRatio || 1), 2.5);
  const cena = document.createElement('canvas'), cg = cena.getContext('2d'), chao = document.createElement('canvas'), hg = chao.getContext('2d'), SC = op.sc || (REAL ? 1.25 : 1.6);
  let cz = 1, cX = 0, cY = 0, ox = 0, oy = 0, base = null; const fundo = document.createElement('canvas'), fg = fundo.getContext('2d');
  { const c = P.p(50, 48); V.cx = c[0]; V.cy = c[1]; }

  /* ---------- chão ---------- */
  function limites() { let a = 1e9, b = -1e9, c = 1e9, d = -1e9; for (let x = X0; x <= X1; x += 8) for (let y = Y0; y <= Y1; y += 8) { const q = P.p(x, y); a = Math.min(a, q[0]); b = Math.max(b, q[0]); c = Math.min(c, q[1]); d = Math.max(d, q[1]); } return [a - 8, c - 8, b + 8, d + 46]; }
  const L = limites(); ox = L[0]; oy = L[1];
  for (const c of [chao, fundo]) { c.width = Math.ceil((L[2] - L[0]) * SC); c.height = Math.ceil((L[3] - L[1]) * SC); }
  function tile(c, k, x, y, a, s) { s = s || CEL; const q = A['c-' + k], p0 = P.p(x, y), p1 = P.p(x + s, y), p2 = P.p(x, y + s), f = SC / 32 * 1.05; c.globalAlpha = a; c.setTransform((p1[0] - p0[0]) * f, (p1[1] - p0[1]) * f, (p2[0] - p0[0]) * f, (p2[1] - p0[1]) * f, (p0[0] - ox) * SC, (p0[1] - oy) * SC); c.drawImage(folha, q[0], q[1], 32, 32, 0, 0, 32, 32); }
  function losango(c, x, y, cor, s) { s = s || CEL; const e = .06, q = [P.p(x - e, y - e), P.p(x + s + e, y - e), P.p(x + s + e, y + s + e), P.p(x - e, y + s + e)]; c.setTransform(SC, 0, 0, SC, -ox * SC, -oy * SC); c.globalAlpha = 1; c.fillStyle = cor; c.beginPath(); q.forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); c.fill(); }
  /* área real: cada pedaço de chão que não é de plantio é pintado pela classe do satélite */
  function chaoReal(c, x, y) { const r = hash(x + 99, y + 7), k = clsReal(x + 1, y + 1);
    if (k === 1) { tile(c, r < .5 ? 'folhas2' : 'folhas3', x, y, 1); losango(c, x, y, 'rgba(20,45,20,.42)'); }
    else if (k === 6) { tile(c, 'agua', x, y, 1); losango(c, x, y, 'rgba(30,80,110,.2)'); }
    else if (k === 4) { tile(c, 'terra1', x, y, 1); losango(c, x, y, 'rgba(120,130,50,.35)'); }
    else if (k === 5 || k === 7) { tile(c, 'terra2', x, y, 1); losango(c, x, y, k === 7 ? 'rgba(190,176,150,.35)' : 'rgba(150,84,52,.18)'); }
    else { tile(c, r < .6 ? 'grama1' : r < .8 ? 'grama2' : 'grama4', x, y, 1); losango(c, x, y, k === 8 ? 'rgba(40,70,60,.35)' : k === 2 ? 'rgba(50,80,24,.25)' : 'rgba(120,110,30,.12)'); } }
  /* a parte do sítio que ficou fora deste projeto: pasto, com o caminho da água */
  function foraDoCorte(c, x, y, j, r) { tile(c, r < .6 ? 'grama1' : r < .8 ? 'grama2' : 'grama4', x, y, 1); losango(c, x, y, M.zonaDe && M.zonaDe(x + 1, y + 1) === 'brejo' ? 'rgba(52,84,60,.4)' : 'rgba(120,110,30,.2)'); }
  const naJanela = (x, y) => x >= X0 + .5 && y >= Y0 + .5 && x <= X1 - .5 && y <= Y1 - .5;
  function tracar(c, l) { let on = false; for (let i = 1; i < l.length; i++) for (let k = i > 1 ? 1 : 0; k <= 8; k++) { const x = l[i - 1][0] + (l[i][0] - l[i - 1][0]) * k / 8, y = l[i - 1][1] + (l[i][1] - l[i - 1][1]) * k / 8; if (!naJanela(x, y)) { on = false; continue; } const p = P.p(x, y); on ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]); on = true; } }
  function rioReal(c) { c.setTransform(SC, 0, 0, SC, -ox * SC, -oy * SC); c.globalAlpha = 1; c.lineCap = 'butt'; c.lineJoin = 'round';
    for (const [w, cor] of [[34, 'rgba(70,56,38,.55)'], [24, '#3f8f9c'], [12, '#68b7c0']]) { c.lineWidth = w; c.strokeStyle = cor; for (const r of REAL.rios) { c.beginPath(); tracar(c, r.p); c.stroke(); } } }
  function divisaReal(c) { c.setTransform(SC, 0, 0, SC, -ox * SC, -oy * SC); c.globalAlpha = 1; c.lineWidth = 3; c.strokeStyle = 'rgba(255,225,90,.95)'; for (const r of REAL.divisa) { c.beginPath(); tracar(c, r); c.stroke(); } }
  function fundoFixo() { // o que está fora da área: mata, riacho, canavial, sítio
    fg.setTransform(1, 0, 0, 1, 0, 0); fg.clearRect(0, 0, fundo.width, fundo.height); fg.imageSmoothingEnabled = true;
    for (let y = Y0; y < Y1; y += 2) for (let x = X0; x < X1; x += 2) { if (x >= 0 && x < 100 && y >= 0 && y < 100) continue; const r = hash(x + 99, y + 7);
      if (REAL) chaoReal(fg, x, y);
      else if (y < 0) { tile(fg, r < .5 ? 'folhas2' : 'folhas3', x, y, 1); losango(fg, x, y, 'rgba(20,45,20,.45)'); }
      else if (y >= 101 && y < 108) { tile(fg, 'agua', x, y, 1); losango(fg, x, y, y > 105 || y < 103 ? 'rgba(40,90,90,.35)' : 'rgba(30,80,110,.18)'); }
      else if (y >= 100) { tile(fg, r < .5 ? 'grama1' : 'grama3', x, y, 1); losango(fg, x, y, 'rgba(60,90,30,.18)'); }
      else if (x >= 104) { tile(fg, 'terra1', x, y, 1); losango(fg, x, y, 'rgba(120,130,50,.35)'); }
      else if (x >= 100) tile(fg, 'terra2', x, y, 1);
      else if (x < -8 && x > -14) tile(fg, 'terra1', x, y, 1);
      else { tile(fg, r < .6 ? 'grama1' : r < .8 ? 'grama2' : 'grama4', x, y, 1); losango(fg, x, y, 'rgba(120,110,30,.12)'); } }
    if (V.proj === 'iso') { fg.setTransform(SC, 0, 0, SC, -ox * SC, -oy * SC); const faixa = (pts, cores) => { let d = 0; for (const [esp, cor] of cores) { fg.fillStyle = cor; fg.beginPath(); pts.forEach((q, i) => i ? fg.lineTo(q[0], q[1] + d) : fg.moveTo(q[0], q[1] + d)); for (let i = pts.length - 1; i >= 0; i--) fg.lineTo(pts[i][0], pts[i][1] + d + esp); fg.closePath(); fg.fill(); d += esp - .4; } };
      const a = [], b = []; for (let x = X0; x <= X1; x += 4) a.push(P.p(x, Y1)); for (let y = Y0; y <= Y1; y += 4) b.push(P.p(X1, y)); faixa(b, [[7, '#4a3524'], [20, '#a4553a'], [10, '#8a4631']]); faixa(a, [[7, '#3c2b1e'], [20, '#8c4630'], [10, '#713726']]); }
    fg.globalAlpha = 1; base = true;
  }
  /* manchas de solo com a borda macia: peso de 0 a 1 de cada tipo em cada pedaço */
  let pesos = null, pesoDe = null;
  function pesoSolo(e) { if (!e.solo) return null; if (pesoDe === e.solo) return pesos; pesoDe = e.solo; pesos = [1, 2, 3, 4].map(k => { const o = new Float32Array(N * N); for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { let v = 0, n = 0; for (let b = -1; b < 2; b++) for (let d = -1; d < 2; d++) { const x = i + d, y = j + b; if (x < 0 || y < 0 || x >= N || y >= N) continue; const w = b || d ? 1 : 3; v += (e.solo[y * N + x] === k ? 1 : 0) * w; n += w; } o[j * N + i] = v / n; } return o; }); return pesos; }
  const COR = {areia: '236,206,140', barro: '176,72,40', boa: '38,26,18', cascalho: '150,146,138'};
  const capDe = c => V.velho && V.velho.falta[c] ? V.velho.cap[c] : V.E.cap[c]; // capim que ainda não foi limpo pela equipe
  /* so: lista de células para refazer (serviço em andamento); sem lista, refaz tudo */
  function desenhaChao(so) {
    if (!base) fundoFixo(); const pes = pesoSolo(V.E), tudo = !so;
    hg.setTransform(1, 0, 0, 1, 0, 0); hg.globalAlpha = 1; hg.imageSmoothingEnabled = true; if (tudo) { hg.clearRect(0, 0, chao.width, chao.height); hg.drawImage(fundo, 0, 0); }
    const e = V.E, seco = e.seca || 0, luzZ = V.zonaAcesa && V.zonaAcesa !== 'tudo' ? V.zonaAcesa : null; const suave = a => { const o = new Float32Array(N * N); for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { let v = 0, n = 0; for (let b = -1; b < 2; b++) for (let d = -1; d < 2; d++) { const x = i + d, y = j + b; if (x < 0 || y < 0 || x >= N || y >= N) continue; const w = b || d ? 1 : 2; v += a[y * N + x] * w; n += w; } o[j * N + i] = v / n; } return o; }, sCob = suave(e.cob), sCap = suave(V.velho ? e.cap.map((v, c) => capDe(c)) : e.cap), terra = !!CHAO[V.modo], fosco = V.modo === 'cresc' || V.modo === 'sint' || V.modo === 'bichos';
    for (const c of so || TODAS) { const j = c / N | 0, i = c % N, x = i * 2, y = j * 2, r = hash(i, j), z = e.zona[c]; if (z === 'fora') { if (REAL) chaoReal(hg, x, y); else foraDoCorte(hg, x, y, j, r); continue; } const g0 = sCap[c], cob = sCob[c], ar = pes ? pes[0][c] : 0, ba = pes ? pes[1][c] : 0, bo = pes ? pes[2][c] : 0, ca = pes ? pes[3][c] : 0, ralo = cl(1 - ar * .62 - ca * .55, .2, 1);
      tile(hg, r < .8 ? 'terra1' : 'terra2', x, y, 1);
      if (z === 'brejo') losango(hg, x, y, `rgba(52,42,34,${(.5 + .2 * e.enc.brejo).toFixed(2)})`); else if (z !== 'encosta') losango(hg, x, y, `rgba(74,52,34,${z === 'mata' ? .45 : .35})`); else losango(hg, x, y, `rgba(150,84,52,${(.1 + .18 * r).toFixed(2)})`);
      if (ar > .1) { if (A['c-brita'] && ar > .85 && r > .93) tile(hg, 'brita', x, y, .5); losango(hg, x, y, `rgba(${COR.areia},${(ar * (.72 + .2 * r)).toFixed(2)})`); } if (ba > .1) losango(hg, x, y, `rgba(${COR.barro},${(ba * (.55 + .2 * r)).toFixed(2)})`); if (bo > .1) losango(hg, x, y, `rgba(${COR.boa},${(bo * .6).toFixed(2)})`); if (ca > .1) { tile(hg, 'brita', x, y, ca * .9); losango(hg, x, y, `rgba(${COR.cascalho},${(ca * .28).toFixed(2)})`); }
      if (V.solta && V.solta.has(c)) { losango(hg, x, y, 'rgba(92,54,30,.92)'); losango(hg, x + .2, y + .45, 'rgba(150,98,60,.8)', .35); losango(hg, x + .2, y + 1.35, 'rgba(150,98,60,.8)', .35); }
      else if (g0 > .05) { tile(hg, r < .5 ? 'grama1' : r < .8 ? 'grama2' : 'grama3', x, y, cl(g0 * 1.35, 0, 1) * ralo); if (bo > .2) losango(hg, x, y, `rgba(18,74,22,${(bo * g0 * .34).toFixed(2)})`); if (ba > .2) losango(hg, x, y, `rgba(150,96,30,${(ba * g0 * .26).toFixed(2)})`); if (ar > .2) losango(hg, x, y, `rgba(226,204,120,${(ar * g0 * .3).toFixed(2)})`); }
      const f = cl(cob * 1.2 - g0 * .8, 0, .92); if (f > .08) tile(hg, r < .45 ? 'folhas1' : r < .75 ? 'folhas2' : 'folhas3', x, y, f);
      if (f > .3) losango(hg, x, y, `rgba(50,36,22,${(f * .35).toFixed(2)})`);
      if (e.queimou && e.t - e.queimou.t < 9 && e.queimou.set && e.queimou.set.has(c)) losango(hg, x, y, `rgba(28,24,22,${(.75 - (e.t - e.queimou.t) * .08).toFixed(2)})`);
      
      if (e.eros[c] > .35) { losango(hg, x, y, `rgba(96,38,20,${(e.eros[c] * .75).toFixed(2)})`); if (e.eros[c] > .6) losango(hg, x + .5, y + .5, 'rgba(60,22,14,.55)', 1); }
      if (seco > .2 && g0 > .2 && z !== 'brejo') losango(hg, x, y, `rgba(222,186,80,${(seco * .34 * g0).toFixed(2)})`);
      if (e.aceiro > 0 && !e.lote && !REAL && (i < 2 || i > N - 3) && c / (N * N) <= V.aceiro) { tile(hg, 'terra2', x, y, .85); losango(hg, x, y, 'rgba(170,110,66,.35)'); }
      if (luzZ && !terra && z === luzZ) losango(hg, x, y, 'rgba(255,240,150,.22)');
      if (terra) { const v = camadaValor(c); if (v) losango(hg, x, y, v); } else if (fosco) losango(hg, x, y, 'rgba(14,24,16,.58)');
    }
    if (so) { hg.globalAlpha = 1; return; }
    if (REAL) { rioReal(hg); divisaReal(hg); }
    hg.globalAlpha = 1; hg.setTransform(SC, 0, 0, SC, -ox * SC, -oy * SC);
    if (e.enc.brejo > .4 && V.modo === 'normal') { hg.fillStyle = 'rgba(120,170,186,.55)'; for (let c = 0; c < N * N; c++) { const i = c % N, j = c / N | 0, r = hash(i * 5, j * 3); if (e.zona[c] !== 'brejo' || r > .2 * e.enc.brejo + .04) continue; const p = P.p(i * 2 + 1, j * 2 + 1), w = 7 + r * 60; hg.beginPath(); hg.ellipse(p[0], p[1], w, w * .42, 0, 0, 7); hg.fill(); } hg.fillStyle = 'rgba(232,246,250,.5)'; if (!REAL) { const o = P.p(12, 74); hg.beginPath(); hg.ellipse(o[0], o[1], 20, 8, 0, 0, 7); hg.fill(); } }
    // divisa das quatro partes
    if (V.divisas !== false) { hg.strokeStyle = 'rgba(255,248,220,.5)'; hg.lineWidth = 1.2; hg.setLineDash([5, 4]); hg.beginPath(); for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const z = e.zona[j * N + i]; if (i < N - 1 && e.zona[j * N + i + 1] !== z) { const a = P.p(i * 2 + 2, j * 2), b = P.p(i * 2 + 2, j * 2 + 2); hg.moveTo(a[0], a[1]); hg.lineTo(b[0], b[1]); } if (j < N - 1 && e.zona[j * N + i + N] !== z) { const a = P.p(i * 2, j * 2 + 2), b = P.p(i * 2 + 2, j * 2 + 2); hg.moveTo(a[0], a[1]); hg.lineTo(b[0], b[1]); } } hg.stroke(); hg.setLineDash([]); }
    V.chaoSujo = false;
  }
  const TODAS = Array.from({length: N * N}, (_, i) => i), CHAO = {solo: 1, fert: 1, comp: 1, agua: 1, luz: 1, capim: 1, metodo: 1}, MCOR = {conducao: 'rgba(96,190,92,.88)', adensa: 'rgba(240,196,60,.9)', total: 'rgba(226,120,54,.9)', ilhas: 'rgba(92,140,226,.9)', muvuca: 'rgba(186,110,200,.88)'};
  const SOLOCOR = ['#c79a5e', '#ffe08a', '#d8452a', '#3b2416', '#b9bcc4'];
  function camadaValor(c) { const e = V.E, m = V.modo; const cor = (v, a, b) => { const q = [0, 1, 2].map(i => Math.round(a[i] + (b[i] - a[i]) * cl(v, 0, 1))); return `rgba(${q},.93)`; };
    if (m === 'metodo') return V.metodo && MCOR[V.metodo(c)] || 'rgba(150,140,120,.75)';
    if (m === 'solo') return SOLOCOR[e.solo ? e.solo[c] : 0];
    if (m === 'agua') { const z = e.zona[c], u = e.agua[z] / M.ZONAS[z].cap * .8 * M.soloEm(e, c).agua + (e.enc[z] || 0) * .3; return cor(u, [236, 206, 140], [22, 78, 168]); }
    if (m === 'luz') return cor(1 - e.luzC[c], [255, 232, 130], [24, 52, 92]); if (m === 'capim') return cor(capDe(c), [120, 82, 52], [186, 226, 60]);
    if (m === 'fert') return V.sabe && !V.sabe(e.zona[c], 'solo') ? 'rgba(120,120,120,.85)' : cor(e.fert[c], [214, 120, 80], [58, 38, 26]); if (m === 'comp') return V.sabe && !V.sabe(e.zona[c], 'comp') ? 'rgba(120,120,120,.85)' : cor(e.comp[c], [240, 226, 190], [150, 30, 30]); return null; }

  /* ---------- peças ---------- */
  const emMata = (x, y) => clsReal(x, y) === 1 && !(x >= 0 && y >= 0 && x < 100 && y < 100 && E.zona[M.cel(x, y)] !== 'fora');
  const mataArv = []; { const sps = ['visgueiro', 'embauba', 'paupombo', 'louro', 'conduru', 'praiba', 'imbiriba', 'murici', 'carrapeta', 'sucupira', 'caja', 'jatoba', 'sambacuim', 'camboata']; for (let y = Y0 + 1; y < (REAL ? Y1 : -1); y += REAL ? 4 : 3.4) for (let x = X0 + 1; x < X1 - 1; x += REAL ? 4.2 : 3.6) { if (REAL && !emMata(x, y)) continue; const r = hash(x * 10 | 0, y * 10 | 0); const h = 9 + r * 10 + (hash(y * 3 | 0, x * 7 | 0) > .93 ? 6 : 0); mataArv.push({sp: sps[(hash(x * 31 | 0, y * 17 | 0) * sps.length) | 0], x: x + r * 2.4, y: y + hash(x | 0, y * 9 | 0) * 2, h, d: h * .72, id: x * 100 + y | 0, fora: 1}); } }
  const canaP = [], casas = []; if (REAL) for (let y = Y0 + 2; y < Y1 - 2; y += 2.6) for (let x = X0 + 2; x < X1 - 2; x += 2.4) { const k = clsReal(x, y), d = x >= 0 && y >= 0 && x < 100 && y < 100; if (k === 4 && !(d && E.zona[M.cel(x, y)] !== 'fora')) canaP.push([x + hash(x | 0, y * 5 | 0), y + hash(y * 7 | 0, x | 0)]); if (k === 7 && !casas.some(c => Math.hypot(c[0] - x, c[1] - y) < 22)) casas.push([x, y]); }
  else for (let y = 1; y < 99; y += 2.2) for (let x = 105; x < 125; x += 2) canaP.push([x + hash(x | 0, y * 5 | 0), y + hash(y * 7 | 0, x | 0)]);
  const margemP = []; if (!REAL) for (let x = -24; x < 125; x += 2.6) { const r = hash(x * 3 | 0, 5); margemP.push([x + r, 109.5 + r * 7, r]); }
  function spr(c, k, X, Y, w, h, flip) { const q = A[k]; if (!q) return; if (flip) { c.save(); c.translate(X, Y); c.scale(-1, 1); c.drawImage(folha, q[0], q[1], q[2], q[3], -w / 2, -h, w, h); c.restore(); } else c.drawImage(folha, q[0], q[1], q[2], q[3], X - w / 2, Y - h, w, h); }
  const amarela = {}; // cópias amareladas das plantas novas, para fome de nutriente ou seca
  function tingida(k, cor) { const id = k + cor; if (amarela[id]) return amarela[id]; const q = A[k], c = document.createElement('canvas'); c.width = q[2]; c.height = q[3]; const x = c.getContext('2d'); x.drawImage(folha, q[0], q[1], q[2], q[3], 0, 0, q[2], q[3]); x.globalCompositeOperation = 'source-atop'; x.fillStyle = cor; x.fillRect(0, 0, q[2], q[3]); return amarela[id] = c; }
  function clara(k, br, tom) { const id = 'cl' + k + br; if (amarela[id]) return amarela[id]; const q = A[k], c = document.createElement('canvas'); c.width = q[2]; c.height = q[3]; const x = c.getContext('2d'); x.drawImage(folha, q[0], q[1], q[2], q[3], 0, 0, q[2], q[3]); x.globalCompositeOperation = 'source-atop'; x.globalAlpha = br; x.fillStyle = tom; x.fillRect(0, 0, q[2], q[3]); return amarela[id] = c; }
  function chaveArv(t, mes) { const s = SP[t.sp], h = t.h, tem = x => A[t.sp + x]; if (h < .32 && t.o !== 'plantio') return 't-plantula' + (h < .22 ? 1 : 2); if (h < .55) return t.o === 'plantio' ? 't-muda' + (h < .3 ? 1 : h < .45 ? 2 : 3) : 't-plantula3'; if (h < 1.5) return t.sp + '-a'; if (h < 3.2) return t.sp + '-b'; if (h < 5.5 && tem('-c')) return t.sp + '-c';
    if (!t.fora && h > s.H * .22 && (t.id0 + t.m) / 12 >= s.mat * .8) { if (s.fr.includes(mes) && tem('-fruto')) return t.sp + '-fruto'; if (s.fl.includes(mes) && tem('-flor')) return t.sp + '-flor'; } return t.sp + '-folhas'; }
  function arvore(c, t, z, mes) { const p = P.p(t.x, t.y), k = chaveArv(t, mes), q = A[k]; if (!q) return; let H, W;
    if (t.h < .55) { H = (.75 + t.h) * P.vt; W = H * q[2] / q[3]; if (k[2] === 'm') { W *= 1.15; } } else { H = Math.max(1.1, t.h) * P.vt; const nat = H * q[2] / q[3], d = t.d || 2 * Math.sqrt((t.A || 1) / Math.PI); W = cl(d * P.hz, nat * .68, nat * 1.2); }
    const px = H * z; if (px < 2.2) return; const X = p[0], Y = p[1] + 1; let a = 1; if (V.modo === 'raiox' && t.h > 1.5) a = .22; if (CHAO[V.modo]) a = t.fora ? .5 : t.h > 1.5 ? .2 : .55; else if (V.modo === 'cresc' || V.modo === 'sint' || V.modo === 'bichos') a = t.fora ? .45 : .5; if (V.modo === 'filhas' && t.o === 'plantio') a = .28; if (t.desf > .4) a *= t.h > 1.5 ? .6 : .8; c.globalAlpha = a;
    const fome = t.h < 3 && (t.lim === 'solo' || t.lim === 'enc' || t.raiz > .4) && !t.fora, sede = t.h < 3 && t.lim === 'agua' && t.fx < .5 && !t.fora;
    if ((fome || sede) && k[0] !== 't') { c.drawImage(tingida(k, sede ? 'rgba(150,110,50,.42)' : 'rgba(236,206,60,.42)'), X - W / 2, Y - H, W, H); } else spr(c, k, X, Y, W, H, t.id & 1); c.globalAlpha = 1; }

  /* ---------- cena (guardada; só refaz quando algo muda) ---------- */
  function refaz() {
    if (V.chaoSujo) { desenhaChao(); V.chaoParte = null; } else if (V.chaoParte) { desenhaChao(V.chaoParte); V.chaoParte = null; }
    const e = V.E, D = dpr(), w = tela.width, h = tela.height, m = 1.3; cz = V.z; cena.width = Math.ceil(w * m); cena.height = Math.ceil(h * m); cX = V.cx; cY = V.cy;
    const s = cz * D, c = cg; c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = V.ceu || '#cfe3d4'; c.fillRect(0, 0, cena.width, cena.height); c.setTransform(s, 0, 0, s, cena.width / 2 - cX * s, cena.height / 2 - cY * s); c.imageSmoothingEnabled = true; c.imageSmoothingQuality = s < 1.4 ? 'medium' : 'low';
    c.drawImage(chao, ox, oy, chao.width / SC, chao.height / SC);
    const vx0 = cX - cena.width / 2 / s, vx1 = cX + cena.width / 2 / s, vy0 = cY - cena.height / 2 / s, vy1 = cY + cena.height / 2 / s, ve = (p, r, a) => p[0] + r > vx0 && p[0] - r < vx1 && p[1] - a < vy1 && p[1] + 12 > vy0;
    // riscos de água
    const nb = REAL ? 440 : 270, d0 = REAL ? 110 : 55, baldes = new Array(nb); const poe = (d, f) => { const i = cl(d + d0 | 0, 0, nb - 1); (baldes[i] || (baldes[i] = [])).push(f); };
    // sombras num só caminho
    c.fillStyle = 'rgba(18,30,14,.26)'; c.beginPath(); const lista = [];
    for (const t of e.arv) { if (V.ocultas && V.ocultas.has(t.id)) continue; const p = P.p(t.x, t.y); if (!ve(p, 60, t.h * 8 + 20)) continue; lista.push(t); if (t.h > .8 && V.modo !== 'raiox') { const r = Math.sqrt((t.A || .5) / Math.PI) * .9; c.moveTo(p[0] + r * P.hz + 1.5 * r, p[1]); c.ellipse(p[0] + 1.5 * r, p[1] + .6 * r, r * P.hz, r * P.hz * (V.proj === 'iso' ? .5 : .42), 0, 0, 7); } }
    c.fill();
    const mes = e.mes, prof = P.prof;
    for (const t of lista) poe(prof(t.x, t.y), t);
    for (const t of mataArv) if (ve(P.p(t.x, t.y), 90, 220)) poe(prof(t.x, t.y), t);
    if (s > .6) for (let c0 = 0; c0 < N * N; c0++) { const g0 = capDe(c0) * (e.solo ? [1, .8, 1, 1.1, .7][e.solo[c0]] : 1); if (g0 < .3) continue; const i = c0 % N, j = c0 / N | 0, r = hash(i * 3, j * 5); if (V.modo !== 'normal' && V.modo !== 'filhas') break; const x = i * 2 + r * 2, y = j * 2 + hash(j, i * 7) * 2; if (!ve(P.p(x, y), 14, 14)) continue; poe(prof(x, y), ['cap', x, y, g0, r]); if (g0 > .6 && s > 1.3) poe(prof(x - r, y + 1 - r), ['cap', cl(i * 2 + 2 - r * 1.7, 0, 99.5), cl(j * 2 + r * 1.6, 0, 99.5), g0 * .85, 1 - r]); }
    if (s > .5) for (const q of canaP) if (ve(P.p(q[0], q[1]), 14, 24)) poe(prof(q[0], q[1]), ['cana', q[0], q[1]]);
    for (const q of margemP) if (ve(P.p(q[0], q[1]), 40, 60)) poe(prof(q[0], q[1]), ['marg', q[0], q[1], q[2]]);
    for (const q of V.covas || []) if (!(V.ocCova && V.ocCova.has(q[0] + '|' + q[1]))) { if (ve(P.p(q[0], q[1]), 8, 8)) poe(prof(q[0], q[1]) - .1, ['cova', q[0], q[1]]); }
    for (const q of V.molhadas || []) if (ve(P.p(q[0], q[1]), 8, 8)) poe(prof(q[0], q[1]) - .2, ['molha', q[0], q[1]]);
    if (e.av && s > .35) for (let c0 = 0; c0 < N * N; c0++) { const a = e.av[e.zona[c0]]; if (!a || V.ocVerde && V.ocVerde.has(c0) || V.modo !== 'normal') continue; const i = c0 % N, j = c0 / N | 0, k = cl((a.i + .5) / (M.VERDES[a.k].m - .5), .12, 1); if (e.cob[c0] > .7) continue; for (let u = 0; u < 3; u++) { const x = i * 2 + .35 + u * .65, y = j * 2 + 1 + (hash(i * 3 + u, j) - .5) * .3; if (ve(P.p(x, y), 10, 10)) poe(prof(x, y), ['verde', x, y, k, a.k]); } }
    for (const n of e.ninhos) if ((n.visto || V.verTudo) && !(V.ocNinho && V.ocNinho.has(n))) poe(prof(n.x, n.y), ['ninho', n.x, n.y, n.f]);
    for (const p of V.ocPol ? e.poleiros.slice(0, -V.ocPol) : e.poleiros) poe(prof(p.x, p.y), ['poleiro', p.x, p.y]);
    for (const t of e.mortas) if (e.t - t.quando < 20 && (t.h > 1 || t.o === 'plantio') && t.causa !== 'sombra') { const p = P.p(t.x, t.y); if (ve(p, 20, 30)) poe(prof(t.x, t.y), ['morta', t.x, t.y, t.h, t]); }
    if (e.palicada) for (let i = 1; i < e.gully.length - V.ocPal; i += 3) { const x = (e.gully[i] % N) * 2 + 1, y = (e.gully[i] / N | 0) * 2 + 1; poe(prof(x, y), ['pal', x, y]); }
    cercas(poe, e); sitio(poe);
    if (V.fantasmas) for (const f of V.fantasmas) if (ve(P.p(f.x, f.y), 10, 10)) poe(prof(f.x, f.y), ['fant', f.x, f.y, f.cor]);
    for (const b of baldes) if (b) for (const f of b) { if (f.sp) arvore(c, f, s, mes); else peca(c, f, s); }
    if (e.lote) { const [a, b, c2, d] = e.lote; c.lineWidth = 2.2; c.strokeStyle = 'rgba(255,246,208,.9)'; c.beginPath(); [[a, b], [c2, b], [c2, d], [a, d]].forEach((q, i) => { const p = P.p(q[0], q[1]); i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]); }); c.closePath(); c.stroke(); }
    for (const q of V.parcelas) { c.lineWidth = 2; c.strokeStyle = '#fff6d0'; c.fillStyle = 'rgba(255,240,170,.22)'; c.beginPath(); [[q.x, q.y], [q.x + q.w, q.y], [q.x + q.w, q.y + q.h], [q.x, q.y + q.h]].forEach((a, i) => { const p = P.p(a[0], a[1]); i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]); }); c.closePath(); c.fill(); c.stroke(); }
    if (V.modo === 'cresc' || V.modo === 'sint') realce(c, lista);
    if (V.modo === 'bichos') { const rg = (x, y, h, cor, k) => { const p = P.p(x, y, h); c.fillStyle = cor; c.strokeStyle = '#fff'; c.lineWidth = 1; c.beginPath(); c.arc(p[0], p[1], k, 0, 7); c.fill(); c.stroke(); }; for (const t of lista) if (t.fru && t.h > 1) rg(t.x, t.y, t.h * .7, '#ff5a8a', 3.4); for (const p of e.poleiros) rg(p.x, p.y, 3.6, '#ffe45c', 3); for (const n of e.ninhos) if (n.visto) rg(n.x, n.y, .5, '#ff7a2a', 5); }
    if (V.modo === 'filhas') { for (const t of lista) if (t.o !== 'plantio' && t.h > .3 && !SP[t.sp].exotica) { const p = P.p(t.x, t.y, t.h * .5); c.fillStyle = t.mae ? '#ffd23c' : '#ff8a3c'; c.beginPath(); c.arc(p[0], p[1], 2.4, 0, 7); c.fill(); } }
    V.sujo = false; V.nCena = lista.length;
  }
  /* realce das plantas: ritmo de crescimento ou lugar na sucessão, uma bola por planta do tamanho da copa */
  const GCOR = {P: '#ffb02e', S: '#35d06a', T: '#4fa3ff', X: '#ff3b30'};
  V.ritmo = t => { if (t._rt !== V.E.t) { let f = 1; const F = M.fatores(V.E, t); for (const k in F) f *= F[k]; t._rt = V.E.t; t._rv = f; } return t._rv; };
  function realce(c, lista) { const cr = V.modo === 'cresc', l = lista.filter(t => t.h > .25 || t.o === 'plantio').sort((a, b) => a.h - b.h); c.lineWidth = .8; c.strokeStyle = 'rgba(255,255,255,.85)';
    for (const t of l) { const p = P.p(t.x, t.y, t.h * .75), r = cl(2.2 + Math.sqrt((t.A || .3) / Math.PI) * 3.4, 2.6, 13); let cor; if (cr) { const v = V.ritmo(t); cor = v < .18 ? '#ff3b30' : v < .34 ? '#ff9f2e' : v < .52 ? '#f7e04b' : v < .7 ? '#8fdc4a' : '#1fae4b'; } else cor = GCOR[SP[t.sp].exotica ? 'X' : SP[t.sp].g]; c.fillStyle = cor; c.globalAlpha = .9; c.beginPath(); c.arc(p[0], p[1], r, 0, 7); c.fill(); c.stroke(); } c.globalAlpha = 1; }
  function peca(c, f, s) { const [k, x, y] = f, p = P.p(x, y);
    if (k === 'cap') { const h = 3.5 + f[3] * 7, sec = V.E.seca > .2 && V.E.zona[M.cel(x, y)] !== 'brejo'; c.drawImage(clara(f[4] < .4 ? 't-capim1' : f[4] < .75 ? 't-capim2' : 't-capim3', sec ? .5 : .42, sec ? '#c9b25a' : '#8fc04a'), p[0] - h * .6, p[1] + 2 - h, h * 1.2, h); }
    else if (k === 'cana') { c.drawImage(clara('t-capim3', .5, '#b9d070'), p[0] - 5.5, p[1] - 19, 11, 21); }
    else if (k === 'marg') { if (f[3] < .35) spr(c, 'inga-b', p[0], p[1], 34, 34); else spr(c, f[3] < .6 ? 't-arbusto' : 't-capim2', p[0], p[1], 14, 14); }
    else if (k === 'ninho') { const h = 8 + f[3] * 9; spr(c, 't-formigueiro', p[0], p[1] + 4, h * 1.5, h); }
    else if (k === 'poleiro') { c.strokeStyle = '#6a4526'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(p[0], p[1]); c.lineTo(p[0], p[1] - 30); c.moveTo(p[0] - 7, p[1] - 27); c.lineTo(p[0] + 7, p[1] - 30); c.moveTo(p[0] - 5, p[1] - 21); c.lineTo(p[0] + 6, p[1] - 18); c.stroke(); }
    else if (k === 'morta') { if (f[3] < 1.5) spr(c, 't-mudamorta', p[0], p[1] + 2, 9, 9); else { const h = f[3] * P.vt; c.strokeStyle = 'rgba(92,72,54,.9)'; c.lineWidth = Math.max(.8, h * .02); c.beginPath(); c.moveTo(p[0], p[1]); c.lineTo(p[0], p[1] - h * .8); c.moveTo(p[0], p[1] - h * .5); c.lineTo(p[0] - h * .18, p[1] - h * .7); c.moveTo(p[0], p[1] - h * .6); c.lineTo(p[0] + h * .16, p[1] - h * .82); c.stroke(); } }
    else if (k === 'pal') { spr(c, 't-tora', p[0], p[1] + 3, 20, 12); }
    else if (k === 'cova') { c.fillStyle = 'rgba(150,96,58,.95)'; c.beginPath(); c.ellipse(p[0] + 2.6, p[1] + .6, 3, 1.6, 0, 0, 7); c.fill(); c.fillStyle = '#2b1a10'; c.beginPath(); c.ellipse(p[0], p[1], 2.7, 1.5, 0, 0, 7); c.fill(); const kk = x + '|' + y; if (V.adub && V.adub.has(kk) && !(V.ocAdub && V.ocAdub.has(kk))) { c.fillStyle = '#f6efdc'; for (const [u, v] of [[-1.2, -.2], [.2, .4], [1, -.3], [-.2, -.7]]) c.fillRect(p[0] + u - .4, p[1] + v - .4, .9, .9); } }
    else if (k === 'molha') { c.fillStyle = 'rgba(40,58,84,.42)'; c.beginPath(); c.ellipse(p[0], p[1], 5.4, 2.8, 0, 0, 7); c.fill(); }
    else if (k === 'verde') { const q = f[3], alto = f[4] === 'guandu' ? 9 : f[4] === 'porco' ? 5.6 : 4.2, h = 1.6 + alto * q, w = 2.4 + (f[4] === 'guandu' ? 4 : 5) * q; c.fillStyle = {feijao: '#5fa83a', amendoim: '#78b83e', porco: '#3f8f3a', guandu: '#8aa63c'}[f[4]]; c.beginPath(); c.ellipse(p[0], p[1] - h * .5, w * .5, h * .55, 0, 0, 7); c.fill(); c.fillStyle = 'rgba(255,255,220,.28)'; c.beginPath(); c.ellipse(p[0] - w * .12, p[1] - h * .72, w * .24, h * .22, 0, 0, 7); c.fill(); if (q > .55) { c.fillStyle = {feijao: '#e9e2f2', amendoim: '#ffd84a', porco: '#d98ad0', guandu: '#ffcf3a'}[f[4]]; c.fillRect(p[0] - .6, p[1] - h, 1.2, 1.2); c.fillRect(p[0] + w * .22, p[1] - h * .7, 1, 1); } }
    else if (k === 'post') { c.fillStyle = '#6b4a2c'; c.fillRect(p[0] - .9, p[1] - 10, 1.8, 10); c.fillStyle = '#8d6540'; c.fillRect(p[0] - .9, p[1] - 10, .8, 10); }
    else if (k === 'fio') { const q = P.p(f[3], f[4]); c.strokeStyle = 'rgba(70,66,60,.75)'; c.lineWidth = .5; c.beginPath(); for (const h of [3, 6, 9]) { c.moveTo(p[0], p[1] - h); c.lineTo(q[0], q[1] - h); } c.stroke(); }
    else if (k === 'img') spr(c, f[3], p[0], p[1], f[4], f[5]);
    else if (k === 'fant') { c.fillStyle = f[3] || 'rgba(255,255,255,.8)'; c.beginPath(); c.ellipse(p[0], p[1], 3, 1.6, 0, 0, 7); c.fill(); }
  }
  function cercas(poe, e) { const lado = (x0, y0, x1, y1) => { const d = Math.hypot(x1 - x0, y1 - y0), n = Math.round(d / 5); for (let i = 0; i <= n; i++) { const x = x0 + (x1 - x0) * i / n, y = y0 + (y1 - y0) * i / n, ok = e.cerca && !(V.semCerca && V.semCerca.has((x | 0) + ',' + (y | 0))); if (V._post) V._post.push([x, y]); if (!ok && hash(x | 0, y | 0) < .45 || REAL && [1, 6].includes(clsReal(x, y))) continue; poe(P.prof(x, y) + .2, ['post', x, y]); if (ok && i < n) poe(P.prof(x, y), ['fio', x, y, x0 + (x1 - x0) * (i + 1) / n, y0 + (y1 - y0) * (i + 1) / n]); } }; if (e.lote) { const [a, b, c, d] = e.lote; lado(a, b, a, d); lado(c, b, c, d); lado(a, b, c, b); lado(a, d, c, d); return; } if (e.corte) { const b = V.caixa || (V.caixa = caixa(e)); lado(0, 0, 0, b); lado(100, 0, 100, b); lado(0, b, 100, b); return; } lado(0, 0, 0, 100); lado(100, 0, 100, 100); lado(0, 0, 100, 0); if (e.aceiro > 0) return; }
  /* até onde desce o pedaço do projeto */
  function caixa(e) { let m = 0; for (let c = 0; c < N * N; c++) if (e.zona[c] !== 'fora') m = Math.max(m, (c / N | 0) * 2 + 2); return m; }
  function sitio(poe) { const im = (k, x, y, w) => { const q = A[k]; if (q) poe(P.prof(x, y), ['img', x, y, k, w, w * q[3] / q[2]]); }; if (REAL) { for (const c of casas) im('p-casinha1', c[0], c[1], 74); return; } im('p-casinha1', -19, 32, 74); im('p-eq_lona', -18, 54, 78); im('t-caixadagua', -21, 41, 16); im('t-bananeira', -22, 24, 22); im('t-bananeira', -23, 27, 20); im('e-carroca', -16, 66, 24); im('oiti-folhas', -21, 72, 62); im('caja-folhas', -20, 12, 90); im('e-poco', -16, 41, 18); }

  V.postes = () => { V._post = []; cercas(() => {}, V.E); const l = V._post; V._post = null; return l; }; // por onde passa a cerca, na ordem
  V.cel = l => { V.chaoParte = (V.chaoParte || []).concat(l); V.sujo = true; };
  /* ---------- quadro ---------- */
  const paraTela = (x, y, h) => { const p = P.p(x, y, h), D = dpr(), s = V.z * D; return [(p[0] - V.cx) * s + tela.width / 2, (p[1] - V.cy) * s + tela.height / 2]; };
  V.paraTela = (x, y, h) => paraTela(x, y, h).map(v => v / dpr());
  V.doTela = (px, py) => { const D = dpr(); return P.inv((px * D - tela.width / 2) / (V.z * D) + V.cx, (py * D - tela.height / 2) / (V.z * D) + V.cy); };
  V.achar = (px, py) => { // árvore mais à frente cujo desenho cobre o toque
    let b = null, bd = -1; const D = dpr(), X = (px * D - tela.width / 2) / (V.z * D) + V.cx, Y = (py * D - tela.height / 2) / (V.z * D) + V.cy, fol = 9 / V.z;
    const ver = t => { const p = P.p(t.x, t.y), H = Math.max(t.h, .9) * P.vt, W = Math.max(t.h > 1.5 ? 2 * Math.sqrt((t.A || 1) / Math.PI) * P.hz * .8 : 6, 6); if (Math.abs(X - p[0]) < W / 2 + fol * .5 && Y < p[1] + fol * .6 && Y > p[1] - H - fol * .4) { const d = P.prof(t.x, t.y) - Math.abs(X - p[0]) * .6 - (Y < p[1] - H ? 5 : 0); if (d > bd) { bd = d; b = t; } } };
    for (const t of V.E.arv) { if (V.modo === 'raiox' && t.h > 1.5) continue; if (V.modo === 'filhas' && t.o === 'plantio') continue; ver(t); }
    for (const t of V.E.mortas) if (V.E.t - t.quando < 20 && t.o === 'plantio') { const p = P.p(t.x, t.y); if (Math.abs(X - p[0]) < 4 + fol * .4 && Math.abs(Y - p[1] + 4) < 5 + fol * .4) { const d = P.prof(t.x, t.y) + 1; if (d > bd) { bd = d; b = t; } } }
    return b; };
  V.quadro = function (t) {
    const D = dpr(), w = Math.round(tela.clientWidth * D), h = Math.round(tela.clientHeight * D); if (!w || !h) return; if (tela.width !== w || tela.height !== h) { tela.width = w; tela.height = h; V.sujo = true; }
    const s = V.z * D, fx = (cX - V.cx) * s, fy = (cY - V.cy) * s, r = V.z / cz; const fora = Math.abs(fx) > w * .14 || Math.abs(fy) > h * .14;
    if (V.sujo || V.chaoSujo || (r !== 1 && !V.pin) || (fora && !V.pin) || r > 1.7 || r < .6) { refaz(); return V.quadro(t); }
    g.setTransform(1, 0, 0, 1, 0, 0); g.imageSmoothingEnabled = true; g.fillStyle = V.ceu || '#cfe3d4'; g.fillRect(0, 0, w, h); const cw = cena.width * r, ch = cena.height * r; g.drawImage(cena, w / 2 - cw / 2 + fx, h / 2 - ch / 2 + fy, cw, ch);
    g.setTransform(s, 0, 0, s, w / 2 - V.cx * s, h / 2 - V.cy * s);
    agua(t); if (V.anim) bichos(t); if (V.gente) V.gente.quadro(g, P, V, t); marcas(t); if (V.anim && V.E.chuva > 170 && V.chovendo) chuva(t, w, h, D);
  };
  function agua(t) { if (REAL) return brilhoReal(t); g.strokeStyle = 'rgba(235,250,255,.55)'; g.lineWidth = .9; g.beginPath(); for (let i = 0; i < 26; i++) { const x = ((i * 23.7 + t * 1.6) % 148) - 24, y = 102 + (i * 1.7 % 5), a = P.p(x, y), b = P.p(x + 2.4, y); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); } g.stroke(); }
  function brilhoReal(t) { g.strokeStyle = 'rgba(235,250,255,.6)'; g.lineWidth = 1.1; g.beginPath(); for (const r of REAL.rios) for (let i = 1; i < r.p.length; i++) { const a = r.p[i - 1], b = r.p[i], f = (t * .12 + i * .37) % .85, k = v => [a[0] + (b[0] - a[0]) * v, a[1] + (b[1] - a[1]) * v], p = k(f), q = k(f + .15); if (p[0] < X0 || p[1] < Y0 || p[0] > X1 || p[1] > Y1) continue; const u = P.p(p[0], p[1]), v = P.p(q[0], q[1]); g.moveTo(u[0], u[1]); g.lineTo(v[0], v[1]); } g.stroke(); }
  function chuva(t, w, h, D) { g.setTransform(1, 0, 0, 1, 0, 0); g.strokeStyle = 'rgba(220,235,245,.35)'; g.lineWidth = D; g.beginPath(); for (let i = 0; i < 70; i++) { const x = (i * 97.3 + t * 90) % (w + 60) - 30, y = (i * 61.7 + t * 900 * (1 + i % 3 * .2)) % (h + 40) - 20; g.moveTo(x, y); g.lineTo(x - 3 * D, y + 14 * D); } g.stroke(); }
  /* bichos: aparecem os que o motor diz que estão na área; o voo com semente é uma visita que aconteceu no mês */
  const TAM = {bemtevi: 9, sanhaco: 8, sabia: 9, saira: 8, asabranca: 10, garca: 18, queroquero: 11, sagui: 12, jacu: 18, cutia: 13, quati: 16, vaca: 34, tatu: 12, teiu: 14, capivara: 20, morpho: 7, prea: 9};
  const AVE = {bemtevi: 1, sanhaco: 1, sabia: 1, saira: 1, morpho: 1, jacu: 0, morcego: 1};
  V.refazBichos = function () { const e = V.E, l = [], f = e.fauna || {}, r = (a, b) => a + Math.random() * (b - a); const bota = (k, n) => { for (let i = 0; i < n; i++) l.push({k, x: r(5, 95), y: r(3, 95), h: 0, t: Math.random() * 9, e: Math.random() * 6, dx: 1}); };
    if (e.gado) { for (let i = 0; i < 5; i++) l.push({k: 'vaca', x: r(10, 90), y: r(25, 90), h: 0, t: 0, e: r(0, 6), dx: 1}); bota('queroquero', 2); }
    for (const k in f) if (k !== 'morcego') bota(k, Math.max(1, Math.round(f[k] * (AVE[k] ? 3 : k === 'sagui' ? 3 : 1)))); if (!REAL || REAL.rios.length) bota('garca', 1); if (e.cobM > .3) bota('morpho', 2); if (e.cobM > .5) { bota('tatu', 1); bota('teiu', 1); } if (!REAL && e.agua.brejo > 60) l.push({k: 'capivara', x: 20, y: 97, h: 0, t: 0, e: 3, dx: 1}); V.bichos = l; V.voos = []; };
  V.mostrarVisitas = function () { const v = (V.E.visitas || []).filter(a => a.n > 0 && a.b !== 'morcego'); V.voos = v.slice(0, 7).map((a, i) => { const m = a.mae && V.E.arv.find(t => t.id === a.mae); return {b: a.b, sp: a.sp, de: m ? [m.x, m.y, m.h] : REAL ? (q => [cl(q[0], X0, X1), cl(q[1], Y0, Y1), 12])(REAL.fonte.reduce((m, f) => !m || Math.hypot(f[0] - a.x, f[1] - a.y) < Math.hypot(m[0] - a.x, m[1] - a.y) ? f : m, null) || [a.x, -50]) : [a.x + (Math.random() - .5) * 20, -4, 14], pa: [a.x, a.y, 3], t0: null, at: i * .5}; }); };
  function bichoSpr(k, X, Y, passo, dir) { let w = TAM[k] || 10; if (V.modo === 'bichos') { w *= 1.7; g.fillStyle = 'rgba(255,236,120,.45)'; g.strokeStyle = '#ffe45c'; g.lineWidth = 1.6; g.beginPath(); g.ellipse(X, Y - w * .3, w * .8, w * .6, 0, 0, 7); g.fill(); g.stroke(); } const q = A['b-' + k + (passo ? '-b' : '')]; if (!q) return; spr(g, 'b-' + k + (passo ? '-b' : ''), X, Y, w, w * q[3] / q[2], dir < 0); }
  let ant = 0;
  function bichos(t) { const dt = Math.min(.1, Math.max(0, t - ant)); ant = t; const e = V.E;
    for (const b of V.bichos) { b.e -= dt; const ave = AVE[b.k];
      if (b.e <= 0) { b.e = ave ? 4 + Math.random() * 6 : 3 + Math.random() * 5; if (ave && e.arv.length) { let q = null; for (let i = 0; i < 6; i++) { const a = e.arv[Math.random() * e.arv.length | 0]; if (a.h > 1.6 && (!q || a.h > q.h)) q = a; } if (b.k === 'morpho' || !q) b.al = [5 + Math.random() * 90, 5 + Math.random() * 90, 2 + Math.random() * 3]; else b.al = [q.x, q.y, q.h * .82]; } else b.al = [cl(b.x + (Math.random() - .5) * 16, 2, 98), cl(b.y + (Math.random() - .5) * 16, b.k === 'garca' || b.k === 'capivara' ? 92 : 3, 98), 0]; }
      let anda = false; if (b.al) { const dx = b.al[0] - b.x, dy = b.al[1] - b.y, dh = b.al[2] - b.h, d = Math.hypot(dx, dy), v = (ave ? 14 : b.k === 'vaca' ? 1.2 : 2.6) * dt; if (d > .4) { anda = true; b.x += dx / d * Math.min(v, d); b.y += dy / d * Math.min(v, d); b.h += dh * Math.min(1, v / d * 1.3); b.dx = (dx - (V.proj === 'iso' ? dy : 0)) < 0 ? -1 : 1; } else b.h = b.al[2]; }
      const p = P.p(b.x, b.y, b.h + (anda && ave ? 1.2 : 0)); if (!ave && !b.h) { g.fillStyle = 'rgba(20,20,10,.22)'; g.beginPath(); g.ellipse(p[0], p[1], (TAM[b.k] || 10) * .36, (TAM[b.k] || 10) * .13, 0, 0, 7); g.fill(); } bichoSpr(b.k, p[0], p[1], anda && Math.floor(t * (ave ? 9 : 4)) % 2, b.dx); }
    for (const v of V.voos || []) { if (v.t0 === null) v.t0 = t + v.at; const u = (t - v.t0) / 2.6; if (u < 0 || u > 1.6) continue; const k = Math.min(1, u), x = v.de[0] + (v.pa[0] - v.de[0]) * k, y = v.de[1] + (v.pa[1] - v.de[1]) * k, h = v.de[2] + (v.pa[2] - v.de[2]) * k + Math.sin(k * 3.14) * 3; if (u <= 1) { const p = P.p(x, y, h); bichoSpr(v.b, p[0], p[1], Math.floor(t * 9) % 2, v.pa[0] - v.de[0]); } else { const q = P.p(v.pa[0], v.pa[1], 3 * (1.6 - u) / .6); g.fillStyle = '#ffdd55'; g.beginPath(); g.arc(q[0], q[1], 1.8, 0, 7); g.fill(); const p2 = P.p(v.pa[0], v.pa[1]); spr(g, 't-plantula2', p2[0], p2[1], 9, 9); } } }
  /* o lugar da proposta: acende as células, desenha o contorno e põe a legenda. V.onde = {cels, so (só o contorno), pts, previa, rot} */
  function acende(t) { const o = V.onde; if (!o) return; if (!o.p2) { const q = new Set(o.cels || []), a = o.p2 = new Path2D(), b = o.b2 = new Path2D(); let sx = 0, ty = 1e9; for (const c of q) { const x = c % N * 2, y = (c / N | 0) * 2, e = [P.p(x, y), P.p(x + 2, y), P.p(x + 2, y + 2), P.p(x, y + 2)]; if (!o.so) { a.moveTo(e[0][0], e[0][1]); for (let i = 1; i < 4; i++) a.lineTo(e[i][0], e[i][1]); a.closePath(); } const l = (u, v) => { b.moveTo(e[u][0], e[u][1]); b.lineTo(e[v][0], e[v][1]); }; if (!q.has(c - N) || c < N) l(0, 1); if (!q.has(c + 1) || c % N === N - 1) l(1, 2); if (!q.has(c + N)) l(2, 3); if (!q.has(c - 1) || c % N === 0) l(3, 0); sx += e[0][0]; ty = Math.min(ty, e[0][1]); } o.pos = q.size ? [sx / q.size, ty] : null; }
    const k = .5 + .5 * Math.sin(t * 3.4), z = 1 / V.z; if (!o.so) { g.fillStyle = `rgba(255,226,70,${(.2 + .24 * k).toFixed(2)})`; g.fill(o.p2); } g.lineJoin = 'round'; g.strokeStyle = 'rgba(40,24,6,.55)'; g.lineWidth = 5.5 * z; g.stroke(o.b2); g.strokeStyle = '#ffe45c'; g.lineWidth = (2.4 + k) * z; g.stroke(o.b2);
    if (o.previa) { const r = Math.max(1.5, 2.4 * z); g.fillStyle = 'rgba(40,24,6,.75)'; g.beginPath(); for (const c of o.previa) { const p = P.p(c[0], c[1]); g.moveTo(p[0] + r * 1.5, p[1]); g.ellipse(p[0], p[1], r * 1.5, r * .85, 0, 0, 7); } g.fill(); g.fillStyle = '#ffe45c'; g.beginPath(); for (const c of o.previa) { const p = P.p(c[0], c[1]); g.moveTo(p[0] + r, p[1]); g.ellipse(p[0], p[1], r, r * .55, 0, 0, 7); } g.fill(); }
    for (const a of o.pts || []) { const p = P.p(a.x, a.y), r = (15 + 7 * k) * z; g.strokeStyle = 'rgba(40,24,6,.5)'; g.lineWidth = 5 * z; g.beginPath(); g.ellipse(p[0], p[1], r, r * .5, 0, 0, 7); g.stroke(); g.strokeStyle = '#ffe45c'; g.lineWidth = 2.6 * z; g.stroke(); }
    if (o.rot && o.pos) { const f = 14 * z; g.font = `bold ${f}px ui-rounded, system-ui, sans-serif`; g.textAlign = 'center'; const w = g.measureText(o.rot).width + f * 1.3, y = o.pos[1] - (12 + 3 * k) * z, h = f * 1.75; g.fillStyle = '#ffe45c'; g.strokeStyle = 'rgba(40,24,6,.6)'; g.lineWidth = 1.5 * z; g.beginPath(); g.roundRect(o.pos[0] - w / 2, y - h, w, h, f * .5); g.fill(); g.stroke(); g.beginPath(); g.moveTo(o.pos[0] - f * .5, y - .5 * z); g.lineTo(o.pos[0] + f * .5, y - .5 * z); g.lineTo(o.pos[0], y + f * .5); g.fill(); g.fillStyle = '#2b1c04'; g.fillText(o.rot, o.pos[0], y - h * .32); } }
  function marcas(t) { acende(t); if (V.sel) { const a = V.sel, p = P.p(a.x, a.y), r = Math.max(5, Math.sqrt((a.A || 1) / Math.PI) * P.hz); g.strokeStyle = '#ffe45c'; g.lineWidth = 2 / V.z + .5; g.beginPath(); g.ellipse(p[0], p[1], r, r * .5, 0, 0, 7); g.stroke(); const q = P.p(a.x, a.y, a.h + 1.4 + Math.sin(t * 4) * .3), k = 5 / Math.sqrt(V.z); g.fillStyle = '#ffe45c'; g.beginPath(); g.moveTo(q[0], q[1] + k); g.lineTo(q[0] - k, q[1] - k * .6); g.lineTo(q[0] + k, q[1] - k * .6); g.fill(); if (a.mae) { const m = V.E.arv.find(b => b.id === a.mae); if (m) { const o = P.p(m.x, m.y, m.h * .7); g.setLineDash([4, 4]); g.beginPath(); g.moveTo(o[0], o[1]); g.quadraticCurveTo((o[0] + p[0]) / 2, Math.min(o[1], p[1]) - 50, p[0], p[1]); g.stroke(); g.setLineDash([]); } } }
    for (const a of V.pinos) { const p = P.p(a.x, a.y), k = 1 / V.z, h = 26 * k; g.fillStyle = a.cor || '#1f4a33'; g.strokeStyle = '#fff'; g.lineWidth = 2 * k; g.beginPath(); g.moveTo(p[0], p[1]); g.lineTo(p[0] - 6 * k, p[1] - h * .55); g.arc(p[0], p[1] - h, 13 * k, Math.PI * .8, Math.PI * 2.2); g.closePath(); g.fill(); g.stroke(); if (a.ic && A[a.ic]) { const q = A[a.ic], e = 17 * k / Math.max(q[2], q[3]); g.drawImage(folha, q[0], q[1], q[2], q[3], p[0] - q[2] * e / 2, p[1] - h - q[3] * e / 2, q[2] * e, q[3] * e); } if (a.n) { g.font = `bold ${12 * k}px system-ui, sans-serif`; g.textAlign = 'center'; g.lineWidth = 3.5 * k; g.strokeStyle = 'rgba(31,74,51,.95)'; g.fillStyle = '#fff'; g.strokeText(a.n, p[0], p[1] - h - 17 * k); g.fillText(a.n, p[0], p[1] - h - 17 * k); } }
    if (V.alvo) { const p = P.p(V.alvo.x, V.alvo.y), r = (14 + Math.sin(t * 5) * 4) / V.z; g.strokeStyle = '#ffe45c'; g.lineWidth = 3.5 / V.z; g.beginPath(); g.ellipse(p[0], p[1], r * 1.5, r * .75, 0, 0, 7); g.stroke(); }
    for (const m of V.marcas) { const p = P.p(m.x, m.y, m.h || 0); const q = P.p(m.x, m.y, (m.h || 0) + 1), f = 13 / V.z; g.font = `bold ${f}px ui-rounded, system-ui, sans-serif`; g.textAlign = 'center'; g.lineJoin = 'round'; g.lineWidth = f * .3; g.strokeStyle = 'rgba(31,74,51,.95)'; g.fillStyle = '#fff'; g.strokeText(m.n, q[0], q[1]); g.fillText(m.n, q[0], q[1]); } }
  V.sujar = ch => { V.sujo = true; if (ch) V.chaoSujo = true; };
  /* foto da área inteira, para o relatório: enquadra, desenha e volta como estava */
  V.retrato = (w, h) => { const a = [V.cx, V.cy, V.z, V.modo, V.gente, V.marcas, V.pinos, V.parcelas, V.alvo, V.onde], tw = tela.width, th = tela.height; if (!tw || !th) return ''; const c = P.p(50, 50); V.cx = c[0]; V.cy = c[1] - 10; const D = dpr(); V.z = Math.min(tw / D / 1330, th / D / 800); V.modo = 'normal'; V.marcas = []; V.pinos = []; V.parcelas = []; V.alvo = V.onde = null; V.chaoSujo = V.chaoSujo || a[3] !== 'normal'; refaz(); const o = document.createElement('canvas'); o.width = w; o.height = h; const x = o.getContext('2d'), e = V.z * D, lw = 1300 * e, lh = lw * h / w; x.imageSmoothingQuality = 'high'; x.drawImage(cena, (cena.width - lw) / 2, (cena.height - lh) / 2, lw, lh, 0, 0, w, h); [V.cx, V.cy, V.z, V.modo, V.gente, V.marcas, V.pinos, V.parcelas, V.alvo, V.onde] = a; V.sujo = true; if (a[3] !== 'normal') V.chaoSujo = true; try { return o.toDataURL('image/jpeg', .72); } catch (q) { return ''; } };
  Object.defineProperty(V, 'P', {get: () => P});
  V.trocarProj = n => { V.proj = n; };
  V.centrar = (x, y, z) => { const p = P.p(x, y, 2); V.cx = p[0]; V.cy = p[1]; if (z) V.z = z; };
  V.prender = () => { V.z = cl(V.z, .26, 4.2); V.cx = cl(V.cx, L[0] + 60, L[2] - 60); V.cy = cl(V.cy, L[1] + 20, L[3] - 20); };
  V.limites = L; V.refazBichos();
  return V;
}
raiz.PradVista = {criar, alt};
})(typeof self !== 'undefined' ? self : this);
