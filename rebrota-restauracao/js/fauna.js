/* ============================================================================
   PradFauna: a vida na tela. O motor decide quem está na área e o que cada visita trouxe;
   aqui o bicho chega, pousa, come, leva a semente e larga. Nada daqui muda a conta do jogo.
   ============================================================================ */
(function (raiz) {
'use strict';
const M = raiz.PradMotor, {SP, FAUNA} = M, cl = M.cl, rnd = (a, b) => a + Math.random() * (b - a), um = l => l[Math.random() * l.length | 0];
/* cor do fruto e da flor na copa e no chão */
const FRUTO = {embauba: '#8a8f3c', aroeira: '#e2263c', capixingui: '#b98a3a', inga: '#c9c34a', urucum: '#e8344a', paupombo: '#5b2f73', jenipapo: '#c79a4a', munguba: '#9a5a32', araca: '#ffd83a', pitanga: '#ff3a24', caja: '#ffb21e', visgueiro: '#7a3b22', pauferro: '#5a3520', oiti: '#ffa929', jatoba: '#7a3f22', murici: '#ffcf2e', crindiuva: '#ff7a2a', lacre: '#c8a13a', camboata: '#f2662a', mundururu: '#4a3aa0', cafezinho: '#e2482e', carrapeta: '#c4552c', imbiriba: '#9a6a3a', sambacuim: '#6a5a8a', praiba: '#7a2f4a', louro: '#3a2f5a'};
const FLOR = {ipe: '#ffd21e', piuva: '#d85ab8', jacaranda: '#8f5fd0', sucupira: '#7a5fd8', paubrasil: '#ffd23c', pauferro: '#ffd84a', pitanga: '#ffffff', araca: '#ffffff', inga: '#fff6e0', munguba: '#fff0d8', urucum: '#ffb6d0'};
/* jeito: ave voa de copa em copa, macaco anda pela copa, chao anda. w: largura do desenho em unidades do mapa */
const BICHO = {
  bemtevi: {w: 14.9, j: 'ave'}, sanhaco: {w: 13.5, j: 'ave'}, sabia: {w: 14.9, j: 'ave'}, saira: {w: 12.8, j: 'ave'}, asabranca: {w: 16.2, j: 'ave'}, aracari: {w: 20.2, j: 'ave'}, morcego: {w: 14.9, j: 'ave'}, jacu: {w: 21.6, j: 'chao'},
  sagui: {w: 17.6, j: 'copa'}, cutia: {w: 20.2, j: 'chao'}, quati: {w: 20.4, j: 'chao'}, gamba: {w: 20.2, j: 'chao'}, raposa: {w: 25.2, j: 'chao'}, jabuti: {w: 14.9, j: 'chao', v: .35}, teiu: {w: 24, j: 'chao'},
  tatu: {w: 17.6, j: 'chao'}, prea: {w: 12.2, j: 'chao'}, capivara: {w: 25.2, j: 'chao'}, garca: {w: 21.6, j: 'ave'}, queroquero: {w: 14.9, j: 'chao'}, vaca: {w: 34, j: 'chao', v: .3},
  morpho: {w: 9.5, j: 'flor'}, borboleta88: {w: 8.1, j: 'flor', i: 1}, beijaflor: {w: 10.8, j: 'flor'}, jatai: {w: 4.6, j: 'flor', i: 1}, libelula: {w: 8.1, j: 'flor', i: 1}
};
const come = k => !!FAUNA[k];
for (const k in BICHO) { const a = PRAD_ARTE, b = 'b-' + k, q = a[b + '-p'] || a[b + '-m1']; if (q) a[b] = q; } // retrato do bicho nas listas

function criar(o) { // o: {A, P(), E(), V, folha, mata, spr, janela(), REAL()}
  const {A, V} = o; let L = [], sementes = [], brotos = [], migalhas = [], fila = [], ant = 0, frut = [], flor = [], ft = -1, seg = null, eu = 0;
  let deE = null; const tem = k => !!A[k], pre = k => (BICHO[k] && BICHO[k].i ? 'i-' : 'b-') + k;
  /* pose: m anda ou voa · p parado · c comendo · x cavando. Quem não tem desenho próprio usa os dois quadros antigos */
  function quadro(k, pose, q) { const b = pre(k), novo = tem(b + '-m1'); if (!novo) return pose === 'm' && q ? (tem(b + '-b') ? b + '-b' : b) : b; const c = pose === 'm' ? '-m' + (q ? 2 : 1) : pose === 'c' ? '-c' : pose === 'x' ? '-x' : '-p'; return tem(b + c) ? b + c : b + '-m1'; }
  const largura = t => Math.max(1.6, t.d || 2 * Math.sqrt((t.A || 1) / Math.PI)) * o.P().hz;
  /* lista das árvores com fruto e com flor: as da área e as da beira da mata que aparecem na tela */
  function epoca() { const e = o.E(); if (ft === e.t && frut.de === e.arv) return; ft = e.t; frut = []; flor = []; frut.de = e.arv; for (const t of e.arv) { if (t.h < 1.2 || SP[t.sp].exotica) continue; const x = V.epocaDe(t, e.mes); if (x === 'fruto' && SP[t.sp].via !== 'vento') frut.push(t); else if (x === 'flor') flor.push(t); } frut.mata = []; flor.mata = []; for (const t of o.mata) { if (!perto(t)) continue; const x = V.epocaDe(t, e.mes); if (x === 'fruto' && SP[t.sp].via !== 'vento') frut.mata.push(t); else if (x === 'flor') flor.mata.push(t); } }
  const perto = t => t.x > -8 && t.x < 108 && t.y > -9 && t.y < 108;
  const dentro = (x, y) => x > 1 && y > 1 && x < 99 && y < 99 && M.plantavel(o.E(), M.cel(x, y));
  /* de onde o bicho vem: a árvore da mata mais perto dali, com um pouco de acaso */
  function daMata(x, y, fr) { const l = fr && frut.mata.length ? frut.mata : o.mata; let b = null, bd = 1e9; for (let i = 0; i < 26 && l.length; i++) { const t = um(l); if (!perto(t) && i < 25) continue; const d = Math.hypot(t.x - x, t.y - y) + Math.random() * 14; if (d < bd) { bd = d; b = t; } } return b || {x: cl(x, 0, 100), y: -5, h: 9, fora: 1}; }
  const chaoLivre = (x, y) => { for (let i = 0; i < 8; i++) { const a = x + rnd(-9, 9), b = y + rnd(-9, 9); if (dentro(a, b)) return [a, b]; } return null; };
  function noPe(b, t) { const j = BICHO[b.k].j, w = largura(t); if (j === 'chao') { const a = Math.random() * 6.28; return {x: t.x + Math.cos(a) * 1.1, y: t.y + .5 + Math.abs(Math.sin(a)) * 1.1, h: 0, sx: 0, t}; } return {x: t.x, y: t.y + .05, h: t.h * rnd(.52, .84), sx: rnd(-.34, .34) * w, t}; }
  function novo(k, x, y, h) { const b = {k, id: ++eu, x, y, h: h || 0, sx: 0, dx: Math.random() < .5 ? -1 : 1, pl: [], f: Math.random() * 9, pose: 'p', at: 0}; L.push(b); return b; }
  function nasceBicho(k, chegando) { const e = o.E(), j = BICHO[k].j; if (chegando) { const m = daMata(rnd(5, 95), 0); return novo(k, m.x, m.y, j === 'chao' ? 0 : m.h * .7); }
    if (k === 'garca') return novo(k, rnd(8, 92), o.REAL() ? rnd(5, 95) : 103, 0); if (k === 'capivara') return novo(k, 20, 97, 0);
    for (let i = 0; i < 30; i++) { const x = rnd(4, 96), y = rnd(4, 96); if (dentro(x, y)) return novo(k, x, y, 0); } return novo(k, rnd(5, 95), rnd(5, 95), 0); }

  /* quem deve estar na tela agora. Quem já está continua onde está; quem chega vem da mata; quem sobra vai embora */
  function acerta(tudo) { const e = o.E(), f = e.fauna || {}, q = {}; if (deE !== e) { deE = e; tudo = 1; } epoca();
    if (e.gado) { q.vaca = 5; q.queroquero = 2; }
    for (const k in f) q[k] = Math.max(1, Math.round(f[k] * ({ave: 3, copa: 3, chao: 1.2})[BICHO[k].j])); if (q.morcego > 2) q.morcego = 2; if (!q.bemtevi) q.bemtevi = 1;
    if (!o.REAL() || o.REAL().rios.length) q.garca = 1; if (e.cobM > .15) q.asabranca = 2; if (e.cobM > .3) q.morpho = 2; if (e.cobM > .35) q.prea = 1; if (e.cobM > .5) q.tatu = 1; if (!o.REAL() && !e.lote && e.agua.brejo > 60) q.capivara = 1; q.borboleta88 = 2; if (!o.REAL() && !e.lote) q.libelula = 2;
    const nf = flor.length + flor.mata.length; if (nf) { q.beijaflor = Math.min(3, 1 + (nf / 14 | 0)); q.jatai = Math.min(6, 2 + (nf / 8 | 0)); }
    if (tudo) { L = []; fila = []; sementes = []; brotos = []; migalhas = []; seg = null; }
    for (const k in q) { let n = L.filter(b => b.k === k && !b.saindo).length; for (; n < q[k]; n++) nasceBicho(k, !tudo && come(k)); }
    for (const k in BICHO) { const l = L.filter(b => b.k === k && !b.saindo); for (const b of l.slice(q[k] || 0)) if (!b.vis && b !== seg) { const m = daMata(b.x, b.y); b.pl = [{a: 'ir', p: {x: m.x, y: m.y, h: BICHO[k].j === 'chao' ? 0 : m.h * .8, sx: 0}}, {a: 'fim'}]; b.saindo = 1; } }
  }
  /* uma visita que o motor fez no mês vira um passeio: chega, come, leva, larga */
  function passeio(v) { const e = o.E(), mae = v.mae && e.arv.find(t => t.id === v.mae), de = mae || (frut.mata.filter(t => t.sp === v.sp && Math.abs(t.x - v.x) < 45)[0]) || daMata(v.x, 0, 1); if (!BICHO[v.b]) return null; let b = L.find(a => a.k === v.b && !a.vis && !a.saindo && a !== seg); if (!b) { const m = daMata(de.x, de.y); b = novo(v.b, m.x, m.y, BICHO[v.b].j === 'chao' ? 0 : m.h * .8); }
    // quem está longe demais do pé chega pela mata, para a cena não demorar
    const j = BICHO[v.b].j, p = noPe(b, de); if (j !== 'ave' && Math.hypot(b.x - de.x, b.y - de.y) > 26) { const a = rnd(0, 6.28), x = cl(de.x + Math.cos(a) * 16, 0, 99), y = cl(de.y + Math.sin(a) * 16, -4, 99); if (!naTela(b) && !naTela({x, y, h: 0})) { b.x = x; b.y = y; } }
    const copa = pousoPerto(v.x, v.y), fim = j === 'chao' || !copa ? {x: v.x, y: v.y, h: j === 'chao' ? 0 : 3.2, sx: 0} : {x: copa.x, y: copa.y + .05, h: copa.h * .7, sx: 0, t: copa};
    b.vis = Object.assign({de: mae, sp: v.sp, n: v.n, dist: mae ? Math.hypot(v.x - mae.x, v.y - mae.y) : 0}, v, {de, mae});
    b.pl = [{a: 'ir', p, d: 'indo'}, {a: 'come', t: 3.4, d: 'comendo', pe: de}, {a: 'pega'}, {a: 'ir', p: fim, d: 'levando'}, {a: 'para', t: .7, d: 'levando'}, {a: v.b === 'cutia' ? 'enterra' : 'larga', x: v.x, y: v.y, t: v.b === 'cutia' ? 1.6 : .5, d: 'largando'}, {a: 'para', t: 3.2, d: 'fim'}, {a: 'acabou'}]; b.et = ''; return b; }
  function pousoPerto(x, y) { const e = o.E(); let b = null, bd = 5; for (const t of e.arv) { if (t.h < 2.2) continue; const d = Math.hypot(t.x - x, t.y - y); if (d < bd) { bd = d; b = t; } } return b; }
  function visitas() { const e = o.E(), l = (e.visitas || []).slice(); epoca(); const pes = new Map(e.arv.map(t => [t.id, t])), w = v => (v.mae ? (pes.get(v.mae) || {}).o === 'plantio' ? 5 : 3 : 0) + (M.temPar(v.sp, v.b) ? 1 : 0) + Math.random(); l.forEach(v => { v._w = w(v); }); l.sort((a, b) => b._w - a._w); const vistos = {}; fila = []; for (const v of l) { if ((vistos[v.b] || 0) > 1) continue; vistos[v.b] = (vistos[v.b] || 0) + 1; fila.push(v); if (fila.length > 6) break; } }
  /* entre uma visita e outra: passear, pousar, comer de novo num pé com fruto */
  function aToa(b) { const c = BICHO[b.k], j = c.j, e = o.E();
    if (j === 'flor') { const l = flor.length && Math.random() < .75 ? flor : flor.mata.length ? flor.mata : null, t = l && um(l); if (b.k === 'libelula') return [{a: 'ir', p: {x: rnd(4, 96), y: rnd(98, 104), h: rnd(.6, 2), sx: 0}}, {a: 'paira', t: rnd(.6, 2)}]; if (!t) return b.k === 'beijaflor' || b.k === 'jatai' ? [{a: 'para', t: 3}] : [{a: 'ir', p: {x: rnd(5, 95), y: rnd(5, 95), h: rnd(1, 4), sx: 0}}]; const r = []; for (let i = 0; i < 3; i++) r.push({a: 'ir', p: noPe(b, t)}, {a: 'paira', t: rnd(.8, 2.2)}); return r; }
    if (b.k === 'garca' || b.k === 'capivara') return [{a: 'para', t: rnd(4, 9)}, {a: 'ir', p: {x: cl(b.x + rnd(-14, 14), 4, 96), y: o.REAL() ? cl(b.y + rnd(-9, 9), 4, 96) : b.k === 'garca' ? rnd(100.5, 106) : rnd(94, 99), h: 0, sx: 0}}];
    if (come(b.k) && Math.random() < .7) { let t = null; for (let i = 0; i < 9; i++) { const l = frut.length && (j === 'chao' || Math.random() < .8 || !frut.mata.length) ? frut : frut.mata; if (!l.length) break; const q = um(l); if (j === 'chao' ? M.FAUNA[b.k].v !== 'cutia' && SP[q.sp].via !== 'ave' : SP[q.sp].via !== 'ave') continue; if (!t || M.temPar(q.sp, b.k) && !M.temPar(t.sp, b.k) || Math.hypot(q.x - b.x, q.y - b.y) < Math.hypot(t.x - b.x, t.y - b.y) * .6) t = q; } if (t) return [{a: 'ir', p: noPe(b, t)}, {a: 'come', t: rnd(3, 6), pe: t}, {a: 'para', t: rnd(.6, 2)}]; }
    if (j === 'chao') { const p = chaoLivre(b.x, b.y) || [cl(b.x + rnd(-6, 6), 2, 98), cl(b.y + rnd(-6, 6), 2, 98)]; return [{a: 'para', t: rnd(1, 4)}, {a: 'ir', p: {x: p[0], y: p[1], h: 0, sx: 0}}]; }
    let q = null; for (let i = 0; i < 7; i++) { const a = e.arv.length ? um(e.arv) : null; if (a && a.h > 1.6 && (j !== 'copa' || a.h > 3) && (!q || Math.hypot(a.x - b.x, a.y - b.y) < Math.hypot(q.x - b.x, q.y - b.y))) q = a; } if (!q || j === 'ave' && Math.random() < .2) q = daMata(b.x, b.y); return [{a: 'ir', p: noPe(b, q)}, {a: 'para', t: rnd(3, 8)}]; }

  function acaba(b) { b.vis = null; b.et = ''; }
  function anda(b, dt, t) { if (!b.pl.length) b.pl = aToa(b); const s = b.pl[0], c = BICHO[b.k]; if (s.d) b.et = s.d; b.at += dt; const segue = () => { b.pl.shift(); b.at = 0; };
    if (s.a === 'ir') { const p = s.p, P = o.P(), dx = p.x - b.x, dy = p.y - b.y, dh = p.h - b.h, ds = p.sx - b.sx, d = Math.hypot(dx, dy) + Math.abs(dh) * .5 + Math.abs(ds) / P.hz; if (d < .15) { b.h = p.h; b.sx = p.sx; b.arco = 0; return segue(); }
      if (!s.d0) { s.d0 = Math.max(d, .5); b.h0 = b.h; } const voa = c.j === 'ave' || c.j === 'flor', base = c.j === 'ave' ? 15 : c.j === 'flor' ? 5 : c.j === 'copa' ? 7.5 : b.vis ? 7 : 3.4, v = Math.min(base * (c.v || 1) * (voa ? cl(d / 6, .3, 1) * cl(b.at * 2 + .3, .3, 1) : 1) * dt, d) / d; b.x += dx * v; b.y += dy * v; b.h += dh * v; b.sx += ds * v; b.arco = voa && c.j === 'ave' ? Math.sin(cl(1 - d / s.d0, 0, 1) * 3.14) * Math.min(4, s.d0 * .16) : c.j === 'copa' ? Math.abs(Math.sin(t * 7)) * .35 : 0; const gi = P.gira(dx, dy), q = gi[0] - gi[1] + ds * .1; if (Math.abs(q) > .08) b.dx = q < 0 ? -1 : 1; b.pose = 'm'; b.f += dt * (c.j === 'ave' ? 9 : c.j === 'flor' ? 13 : 6 * (c.v || 1)); }
    else if (s.a === 'para') { b.pose = c.j === 'flor' ? 'm' : 'p'; if (b.at > s.t) segue(); }
    else if (s.a === 'paira') { b.pose = 'm'; b.f += dt * 13; b.arco = Math.sin(t * 6 + b.id) * .12; if (b.at > s.t) segue(); }
    else if (s.a === 'come') { const n = b.at * 1.6 | 0; b.pose = c.j === 'ave' ? (b.at * 1.6) % 1 < .5 ? 'c' : 'p' : b.k === 'jacu' || b.k === 'cutia' || b.at > 1.3 ? 'c' : 'x'; b.bica = (b.at * 1.6) % 1 < .5 ? 1 : 0; if (n !== b.nb) { b.nb = n; if (s.pe) for (let i = 0; i < 2; i++) migalhas.push({x: b.x, y: b.y, h: b.h + .5, sx: b.sx + b.dx * 4 + rnd(-2, 2), v: rnd(.6, 1.8), c: FRUTO[s.pe.sp] || '#e2263c', t: 0}); } if (b.at > s.t) { b.bica = 0; segue(); } }
    else if (s.a === 'pega') { b.leva = b.vis && b.vis.sp; segue(); }
    else if (s.a === 'larga') { b.pose = 'p'; if (b.at > s.t) { solta(b, s.x, s.y); b.leva = 0; segue(); } }
    else if (s.a === 'enterra') { b.pose = 'x'; if (b.at > s.t) { if (b.vis) { if (b.vis.n) brota(s.x, s.y); b.vis.fez = b.vis.n ? 2 : 1; } b.leva = 0; segue(); } }
    else if (s.a === 'acabou') { if (b === seg && b.at < 3) { b.pose = 'p'; return; } acaba(b); segue(); }
    else if (s.a === 'fim') { b.morto = 1; }
    else segue(); }
  function brota(x, y) { brotos.push({x, y, t: 0}); }
  /* caem várias sementes; só as que o motor fez nascer viram broto, as outras secam no chão */
  function solta(b, x, y) { const v = b.vis, n = Math.min(8, Math.max(1, v && v.l || 1, v ? v.n : 0)), bons = v ? v.n : 0, vez = Math.random() * n | 0;
    for (let i = 0; i < n; i++) { const a = i * 2.4 + Math.random(), d = i ? .5 + Math.random() * 1.1 : 0; sementes.push({x: x + Math.cos(a) * d, y: y + Math.sin(a) * d, h: Math.max(.6, b.h), x0: b.x, y0: b.y, t: -i * .07, c: FRUTO[b.leva] || '#7a4a22', n: (i + vez) % n < bons, v, fim: i === n - 1}); } }

  const naTela = b => { const p = o.P().p(b.x, b.y, b.h || 0), m = 30; return Math.abs(p[0] - V.cx) < V.lw / 2 + m && Math.abs(p[1] - V.cy) < V.lh / 2 + m; };
  function desenha(g, b, t) { const c = BICHO[b.k], P = o.P(), z = V.z, forte = V.modo === 'bichos', p = P.p(b.x, b.y, b.h + (b.arco || 0)), X = p[0] + b.sx, Y = p[1], min = c.j === 'flor' ? (c.w < 4 ? 5 : 11) : b.k === 'vaca' ? 0 : b.vis || b === seg ? 30 : 23; let w = Math.max(c.w, min / z) * (forte && come(b.k) ? 1.3 : b === seg ? 1.2 : 1); const k = quadro(b.k, b.pose, Math.floor(b.f) % 2), q = A[k]; if (!q) return; const base = A[quadro(b.k, 'm', 0)] || q; w *= q[2] / base[2]; const h = w * q[3] / q[2];
    if (forte && come(b.k)) { g.fillStyle = 'rgba(255,236,120,.42)'; g.beginPath(); g.ellipse(X, Y - h * .45, w * .72, h * .75, 0, 0, 7); g.fill(); }
    if (b.h < .3 && c.j !== 'flor') { g.fillStyle = 'rgba(20,20,10,.26)'; g.beginPath(); g.ellipse(X, Y, w * .38, w * .13, 0, 0, 7); g.fill(); } else if (c.j === 'ave' && b.pose === 'm' && b.y > 0) { const s = P.p(b.x, b.y); g.fillStyle = 'rgba(20,20,10,.16)'; g.beginPath(); g.ellipse(s[0] + b.sx, s[1], w * .26, w * .1, 0, 0, 7); g.fill(); }
    o.spr(g, k, X, Y + (b.bica ? .5 : 0) + (b.h < .3 ? 1 : 0), w, h, b.dx < 0);
    if (b.leva) { const r = Math.max(1.1, 2.6 / z); g.fillStyle = FRUTO[b.leva] || '#e2263c'; g.strokeStyle = 'rgba(40,20,10,.8)'; g.lineWidth = r * .35; g.beginPath(); g.arc(X + b.dx * w * .46, Y - h * (b.pose === 'm' && c.j === 'ave' ? .42 : .55), r, 0, 7); g.fill(); g.stroke(); }
    if (b === seg) { const r = 5 / z, y = Y - h - 6 / z - Math.sin(t * 4) * 1.6 / z; g.fillStyle = '#ffe45c'; g.strokeStyle = 'rgba(40,24,6,.7)'; g.lineWidth = 1.2 / z; g.beginPath(); g.moveTo(X, y + r); g.lineTo(X - r, y - r * .6); g.lineTo(X + r, y - r * .6); g.closePath(); g.fill(); g.stroke(); }
    if (b.nome && (b.nome -= .016) > 0) { const f = 12.5 / z; g.font = `bold ${f}px ui-rounded, system-ui, sans-serif`; g.textAlign = 'center'; g.lineJoin = 'round'; g.lineWidth = f * .3; g.strokeStyle = 'rgba(31,74,51,.95)'; g.fillStyle = '#fff'; g.strokeText(b.rot, X, Y - h - 5 / z); g.fillText(b.rot, X, Y - h - 5 / z); } }

  function quadroTela(g, t) { const dt = cl(t - ant, 0, .1); ant = t; epoca(); const P = o.P(), z = V.z; V.lw = o.larg() / z; V.lh = o.alt() / z;
    const ativos = L.filter(b => b.vis).length; if (fila.length && ativos < 5 && !(seg && seg.vis) && Math.random() < dt * 1.4) passeio(fila.shift());
    for (const b of L) anda(b, dt, t); if (L.some(b => b.morto)) L = L.filter(b => !b.morto);
    for (const b of L.slice().sort((a, b) => P.prof(a.x, a.y) - P.prof(b.x, b.y))) if (naTela(b)) desenha(g, b, t);
    for (const m of migalhas) { m.t += dt; m.h -= dt * (2 + m.t * 9); const p = P.p(m.x, m.y, Math.max(0, m.h)), r = Math.max(.7, 1.5 / z); g.globalAlpha = cl(1.4 - m.t, 0, 1); g.fillStyle = m.c; g.beginPath(); g.arc(p[0] + m.sx, p[1], r, 0, 7); g.fill(); } g.globalAlpha = 1; migalhas = migalhas.filter(m => m.t < 1.4 && migalhas.length < 160);
    for (const s of sementes) { s.t += dt; if (s.t < 0) continue; const k = cl(s.t / .8, 0, 1), h = s.h * (1 - k * k), p = P.p(s.x0 + (s.x - s.x0) * k, s.y0 + (s.y - s.y0) * k, h), seca = s.n ? 0 : cl((s.t - 1.3) / .7, 0, 1), r = Math.max(1.2, 2.8 / z) * (1 - seca * .3);
      g.globalAlpha = s.n ? 1 : cl((4.6 - s.t) / 1.4, 0, 1); g.fillStyle = seca > .5 ? '#6f6250' : s.c; g.strokeStyle = 'rgba(40,20,10,.8)'; g.lineWidth = r * .35; g.beginPath(); g.ellipse(p[0], p[1] - r, r, r * (1 - seca * .45), 0, 0, 7); g.fill(); g.stroke();
      if (s.t > 1.5 && !s.caiu) { s.caiu = 1; if (s.n) brota(s.x, s.y); if (s.fim && s.v) s.v.fez = s.v.n ? 2 : 1; } }
    g.globalAlpha = 1; sementes = sementes.filter(s => s.t < (s.n ? 1.6 : 4.6));
    for (const b of brotos) { b.t += dt; const p = P.p(b.x, b.y), k = cl(b.t / 1.3, 0, 1), f = 1 + Math.sin(Math.min(k, 1) * 3.14) * .25, H = Math.max(9, 19 / z) * k * f, q = A['t-plantula2'], r = Math.max(6, 13 / z) * (.5 + b.t * .5); g.globalAlpha = cl(1.6 - b.t, 0, 1); g.strokeStyle = '#ffe45c'; g.lineWidth = 2 / z; g.beginPath(); g.ellipse(p[0], p[1], r, r * .5, 0, 0, 7); g.stroke(); g.globalAlpha = cl(5 - b.t, 0, 1); if (H > 1) o.spr(g, 't-plantula2', p[0], p[1] + 1, H * q[2] / q[3], H); } g.globalAlpha = 1; brotos = brotos.filter(b => b.t < 5); }

  return {acerta, visitas, quadro: quadroTela, get lista() { return L; }, get seg() { return seg; }, get fila() { return fila; },
    frutos: () => { epoca(); return frut; },
    chegou(k, rot) { const b = L.find(a => a.k === k && !a.saindo); if (b) { b.rot = rot; b.nome = 7; } },
    /* um pé que ganhou destaque: o bicho vai até ele agora */
    vaiComer(t, k) { if (!BICHO[k]) return; const m = daMata(t.x, t.y), b = novo(k, cl(t.x + rnd(-12, 12), 0, 99), cl(t.y - 12, -5, 99), BICHO[k].j === 'chao' ? 0 : Math.max(5, t.h + 2)); b.pl = [{a: 'ir', p: noPe(b, t)}, {a: 'come', t: 7, pe: t}, {a: 'ir', p: {x: m.x, y: m.y, h: BICHO[k].j === 'chao' ? 0 : m.h * .8, sx: 0}}, {a: 'fim'}]; b.saindo = 1; },
    /* acompanhar: escolhe quem tem a história mais completa. fora: ids já vistos */
    acompanha(b, fora) { epoca(); if (b && !b.vis) { const v = fila.find(a => a.b === b.k); if (v) { fila.splice(fila.indexOf(v), 1); L.find(a => a === b); const c = passeio(v); b = c || b; } }
      if (!b) { b = L.filter(a => a.vis && (a.et === '' || a.et === 'indo') && !(fora || []).includes(a.id))[0]; if (!b && fila.length) b = passeio(fila.shift()); if (!b) { const v = (o.E().visitas || []).filter(a => BICHO[a.b]); if (v.length) b = passeio(um(v)); } if (!b) b = um(L.filter(a => come(a.k))); }
      seg = b || null; return seg; },
    solta() { seg = null; }, em(X, Y) { const P = o.P(); let r = null, rd = 1e9; for (const b of L) { if (BICHO[b.k].j === 'flor' || b.k === 'vaca') continue; const p = P.p(b.x, b.y, b.h), w = Math.max(BICHO[b.k].w, 22 / V.z), d = Math.hypot(p[0] + b.sx - X, p[1] - w * .4 - Y); if (d < w * .75 && d < rd) { rd = d; r = b; } } return r; }};
}
raiz.PradFauna = {criar, FRUTO, FLOR, BICHO, come};
})(typeof self !== 'undefined' ? self : this);
