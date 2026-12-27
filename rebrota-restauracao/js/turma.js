/* ============================================================================
   PradTurma: a equipe em campo. Cada serviço contratado vira gente andando até o lugar e fazendo, ponto por ponto.
   As regras (regras.js) já cobraram e já fizeram a conta quando o serviço chega aqui: a turma só mostra, e o desenho
   (vista.js) vai revelando a cerca, a muda e o chão limpo conforme alguém passa. Nada aqui muda o resultado.
   ============================================================================ */
(function (raiz) {
'use strict';
const M = raiz.PradMotor, R = raiz.PradRegras, cl = M.cl, N = 50;
// quem vem de diarista, sem nome
const AVULSOS = [{look: {sk: '#7E4C2E', hc: '#1E1612', cab: 'curto', cam: 'listrada', ch: 'palha', bc: '#5A5240'}}, {look: {sk: '#A8744A', hc: '#2A1A10', cab: 'rabo', cam: 'regata', ch: 'lenco', bc: '#6A4A5A'}}, {look: {sk: '#5A3826', hc: '#1E1612', cab: 'curto', cam: 'jaqueta', ch: 'bucket', bc: '#4A5A3A'}, x: {barba: 'bigode'}}, {look: {sk: '#C08A5E', hc: '#4A2C1A', cab: 'cacheado', cam: 'viveiro', ch: 'viseira', bc: '#3A5A88'}}, {look: {sk: '#8A5A38', hc: '#C8C4BC', cab: 'curto', cam: 'xadrez', ch: 'couro', bc: '#4A4238'}, x: {velho: 1, barba: 'cheia'}}];
/* cada serviço: o que o boneco faz (an), como se diz, quantos pontos por pessoa */
const JEITO = {
  cercar: {an: ['furar', 'cavar'], d: 'Fazendo a cerca', leva: 1}, aceiro: {an: ['cavar'], d: 'Abrindo o aceiro'}, palicada: {an: ['cavar', 'plantar'], d: 'Montando a paliçada', leva: 1}, poleiros: {an: ['furar'], d: 'Pondo os poleiros'},
  capina: {an: ['cavar'], d: 'Limpando o capim'}, coroar: {an: ['cavar'], d: 'Coroando as mudas'}, rocar: {an: ['cortar'], d: 'Roçando'}, isca: {an: ['semear', 'plantar'], d: 'Pondo isca nos formigueiros'}, invasora: {an: ['cortar', 'cavar'], d: 'Arrancando leucena'},
  cobertura: {an: ['semear'], d: 'Adubando'}, subsolar: {an: ['cavar'], d: 'Rompendo a camada dura'}, formiga: {an: ['olhar', 'plantar'], d: 'Procurando formigueiro'}, plantar: {an: ['furar', 'plantar'], d: 'Plantando', leva: 1}, muvuca: {an: ['semear'], d: 'Lançando as sementes'},
  descompactar: {an: ['cavar'], d: 'Soltando o chão duro'}, adubar: {an: ['semear', 'plantar'], d: 'Adubando as covas', leva: 1}, cavar: {an: ['cavar'], d: 'Abrindo as covas'}, regar: {an: ['regar'], d: 'Aguando as mudas', leva: 1}, verde: {an: ['cavar', 'semear'], d: 'Semeando nas entrelinhas'}, colher: {an: ['colher'], d: 'Colhendo'}, cortarverde: {an: ['cortar'], d: 'Cortando e deixando no chão'}, trazer: {an: ['plantar'], d: 'Trazendo as mudas do viveiro', leva: 1},
  solo: {an: ['furar'], d: 'Tirando a amostra de solo'}, comp: {an: ['cavar'], d: 'Abrindo a trincheira'}, regen: {an: ['apontar'], d: 'Contando as plantinhas'}, agua: {an: ['furar', 'olhar'], d: 'Olhando a água no solo'}, medir: {an: ['apontar'], d: 'Medindo as parcelas'}, paisagem: {an: ['olhar'], d: 'Olhando em volta'}, historico: {an: ['conversar'], d: 'Conversando com o sitiante'}
};
/* a máquina que entra em cada serviço, se a equipe tiver: primeiro a maior */
const MAQ = {cavar: ['trator', 'perfurador'], subsolar: ['trator'], descompactar: ['trator'], capina: ['micro'], rocar: ['micro'], verde: ['micro'], medir: ['drone'], formiga: ['drone']};
const OCIO = ['parado', 'parado', 'olhar', 'conversar', 'parado', 'enxugar', 'assobiar', 'parado'];

function criar(o) { // o: {V(), G(), mudou(), acabou(s), passo() → 1 é o normal}
  const T = {fila: [], saindo: [], gente: new Map(), n: 0}; let ant = 0;
  const base = () => { const E = o.G().E; if (E.corte) return [-9, E.corte.length === 1 ? 14 : 36]; if (E.lote) return [E.lote[0] - 5, E.lote[1] + 6]; return E.real ? [3, 50] : [-9, 47]; };
  const pessoa = k => { const G = o.G(); let p = T.gente.get(k); if (!p) { const b = base(), n = T.gente.size, d = G.eq[k] || AVULSOS[(+String(k).slice(1) || 0) % AVULSOS.length], cs = [b[0] + (n % 3) * 3.2 - 3, b[1] + (n / 3 | 0) * 4 + (n % 2) * 1.4]; p = {k, look: d.look, xx: d.x || {}, casa: cs, x: cs[0], y: cs[1], dir: 'down', an: 'parado', fase: n * 1.7, rota: null}; T.gente.set(k, p); } return p; };
  /* quem é da equipe fica por perto do sítio mesmo sem serviço */
  T.chama = () => { const G = o.G(); if (!G) return; for (const k in G.eq) pessoa(k); for (const [k, p] of T.gente) if (!G.eq[k] && !p.rota) T.gente.delete(k); };
  T.ocupada = () => T.fila.length > 0;
  T.base = base;
  T.atual = () => T.fila.find(s => s.em) || T.fila[0] || null;
  T.frase = s => { const n = s.quem.map(k => o.G().eq[k]).filter(Boolean).map(p => p.n === 'Você' ? 'você' : p.n.replace(/^(Seu|Dona) /, m => m)), av = s.quem.filter(k => k[0] === '_').length; const l = n.slice(0, 2); const resto = n.length - l.length + av; const q = l.concat(resto ? [resto === 1 ? (av ? 'um diarista' : 'mais uma pessoa') : `mais ${resto}`] : []); if (s.tipo === 'trazer') return JEITO.trazer.d; if (s.maq === 'trator' && s.tipo === 'descompactar') return 'O trator e a equipe estão soltando o chão duro'; if (!n.length) return `${JEITO[s.tipo].d}: ${av} ${av === 1 ? 'diarista' : 'diaristas'}`; return `${JEITO[s.tipo].d}: ${q.length > 1 ? q.slice(0, -1).join(', ') + ' e ' + q[q.length - 1] : q[0]}`; };

  /* ---------- por onde a turma passa ---------- */
  const celulas = z => { const E = o.G().E, l = []; for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const c = j * N + i; if (z === 'tudo' || !z ? M.plantavel(E, c) : E.zona[c] === z) l.push(c); } return l; };
  const cx = c => [c % N * 2 + 1, (c / N | 0) * 2 + 1];
  /* pontos bem espalhados: quadrados de lado crescente até caber em n */
  function espalha(itens, n, pos) { if (!itens.length) return []; let L = 6, g; for (;;) { g = new Map(); for (const a of itens) { const p = pos(a), k = (p[1] / L | 0) * 100 + (p[0] / L | 0); (g.get(k) || g.set(k, []).get(k)).push(a); } if (g.size <= n) break; L *= 1.18; }
    return [...g.entries()].map(([k, l]) => { let x = 0, y = 0; for (const a of l) { const p = pos(a); x += p[0]; y += p[1]; } return {x: x / l.length, y: y / l.length, l, k: Math.floor(k / 100) * 1000 + (Math.floor(k / 100) % 2 ? 99 - k % 100 : k % 100)}; }).sort((a, b) => a.k - b.k); }

  /* s: {tipo, z, uso, dia, antes, pt, ps, t} vindo das regras */
  T.manda = s => { const G = o.G(), E = G.E, V = o.V(); if (!V || !JEITO[s.tipo]) return; const quem = (s.uso || []).map(u => u[0]).filter(k => G.eq[k]).slice(0, 6), av = Math.min(5, Math.ceil((s.dia || 0) / 5)); for (let i = 0; i < av && quem.length < 8; i++) quem.push('_' + i); if (!quem.length) quem.push('voce'); if (['capina', 'coroar', 'rocar', 'cavar', 'plantar', 'regar', 'verde', 'colher', 'descompactar', 'subsolar', 'adubar', 'cercar'].includes(s.tipo) && G.quem) for (const k of Object.keys(G.eq).reverse()) if (quem.length < 3 && !quem.includes(k)) quem.push(k);
    const dias = (s.uso || []).reduce((a, u) => a + u[1], 0) + (s.dia || 0), n = quem.length * 7; let pts = [], fim = null; const A = s.antes || {};
    if (s.tipo === 'plantar') { const nv = E.arv.filter(t => t.id >= A.prox).map(t => [t.x, t.y]); V.covas = (V.covas || []).filter(c => !nv.some(q => Math.abs(q[0] - c[0]) < .9 && Math.abs(q[1] - c[1]) < .9)).concat(nv); if (s.cavar) T.manda({tipo: 'cavar', z: s.z, uso: s.uso, dia: s.dia, dias: s.dias * .55, custo: s.custo * .55, l: nv, junto: 1}); }
    const zerar = () => { V.velho = null; V.sujar(1); };
    if (s.tipo === 'cercar') { const ps = V.postes(); V.semCerca = new Set(ps.map(p => (p[0] | 0) + ',' + (p[1] | 0))); const q = Math.max(1, Math.ceil(ps.length / (quem.length * 8))); for (let i = 0; i < ps.length; i += q) { const l = ps.slice(i, i + q); pts.push({x: l[0][0], y: l[0][1], f() { for (const p of l) if (V.semCerca) V.semCerca.delete((p[0] | 0) + ',' + (p[1] | 0)); V.sujar(); }}); } fim = () => { V.semCerca = null; V.refazBichos(); }; }
    else if (['capina', 'coroar', 'rocar'].includes(s.tipo) && A.cap) { const cs = celulas(s.z), v = V.velho = V.velho || {cap: A.cap, falta: new Uint8Array(N * N), n: 0}; v.n++; for (const c of cs) { v.falta[c] = 1; v.cap[c] = A.cap[c]; } pts = espalha(cs, n, cx).map(p => ({x: p.x, y: p.y, f() { for (const c of p.l) v.falta[c] = 0; V.cel(p.l); }})); fim = () => { for (const c of cs) v.falta[c] = 0; if (--v.n <= 0 && V.velho === v) V.velho = null; V.sujar(1); }; }
    else if (s.tipo === 'plantar' || s.tipo === 'muvuca') { const nv = E.arv.filter(t => t.id >= A.prox); V.ocultas = V.ocultas || new Set(); for (const t of nv) V.ocultas.add(t.id); pts = espalha(nv, n, t => [t.x, t.y]).map(p => ({x: p.x, y: p.y, f() { for (const t of p.l) if (V.ocultas) V.ocultas.delete(t.id); const ids = new Set(p.l.map(t => t.x + '|' + t.y)); V.covas = (V.covas || []).filter(c => !ids.has(c[0] + '|' + c[1])); V.sujar(); }})); }
    else if (s.tipo === 'cavar') { const l = s.l || []; V.ocCova = V.ocCova || new Set(); for (const c of l) V.ocCova.add(c[0] + '|' + c[1]); if (!s.junto) V.covas = (V.covas || []).concat(l.filter(c => !(V.covas || []).some(q => q[0] === c[0] && q[1] === c[1]))); pts = espalha(l, n, c => c).map(p => ({x: p.x, y: p.y, f() { for (const c of p.l) if (V.ocCova) V.ocCova.delete(c[0] + '|' + c[1]); V.sujar(); }})); }
    else if (s.tipo === 'adubar') { V.ocAdub = V.ocAdub || new Set(); for (const c of s.l || []) V.ocAdub.add(c[0] + '|' + c[1]); V.adub = new Set([...(V.adub || []), ...(s.l || []).map(c => c[0] + '|' + c[1])]); pts = espalha(s.l || [], n, c => c).map(p => ({x: p.x, y: p.y, f() { for (const c of p.l) if (V.ocAdub) V.ocAdub.delete(c[0] + '|' + c[1]); V.sujar(); }})); fim = () => { V.ocAdub = null; V.sujar(); }; }
    else if (s.tipo === 'descompactar') { V.solta = V.solta || new Set(); pts = espalha(s.cels || [], n, cx).map(p => ({x: p.x, y: p.y, f() { for (const c of p.l) V.solta.add(c); V.cel(p.l); }})); fim = () => { V.sujar(1); }; }
    else if (s.tipo === 'verde') { const zs = s.zs || [], cs = zs.flatMap(z => celulas(z)); V.ocVerde = V.ocVerde || new Set(); for (const c of cs) V.ocVerde.add(c); pts = espalha(cs, n, cx).map(p => ({x: p.x, y: p.y, f() { for (const c of p.l) if (V.ocVerde) V.ocVerde.delete(c); V.sujar(); }})); }
    else if (s.tipo === 'trazer') { const b = base(); pts = [0, 1, 2, 3, 4, 5].map(i => ({x: b[0] + (i % 2 ? 9 : 1), y: b[1] + (i % 2 ? 2 : -4) + i * .6})); if (quem.length < 2) quem.push('_0', '_1'); }
    else if (s.tipo === 'aceiro') { V.aceiro = 0; for (let i = 0; i < 12; i++) pts.push({x: i % 2 ? 98 : 2, y: 6 + (i / 2 | 0) * 17, f: () => { V.aceiro = (i + 1) / 12; V.sujar(1); }}); fim = () => { V.aceiro = 1; V.sujar(1); }; }
    else if (s.tipo === 'palicada') { const g = E.gully; V.ocPal = g.length; pts = g.filter((_, i) => i % 3 === 1).map((c, i, l) => ({x: cx(c)[0], y: cx(c)[1], f() { V.ocPal = Math.max(0, g.length - Math.round((i + 1) / l.length * g.length)); V.sujar(); }})); fim = () => { V.ocPal = 0; V.sujar(); }; }
    else if (s.tipo === 'poleiros') { const l = E.poleiros.slice(A.pol || 0); V.ocPol = l.length; pts = l.map(p => ({x: p.x, y: p.y, f() { V.ocPol = Math.max(0, V.ocPol - 1); V.sujar(); }})); fim = () => { V.ocPol = 0; V.sujar(); }; }
    else if (s.tipo === 'formiga') { const nv = E.ninhos.filter(a => a.visto && !(A.vistos || []).includes(a)); V.ocNinho = new Set(nv); pts = espalha(celulas('tudo'), quem.length * 5, cx).map(p => { const perto = nv.filter(a => Math.hypot(a.x - p.x, a.y - p.y) < 16); return {x: perto[0] ? perto[0].x : p.x, y: perto[0] ? perto[0].y : p.y, f() { for (const a of perto) if (V.ocNinho) V.ocNinho.delete(a); V.sujar(); }}; }); fim = () => { V.ocNinho = null; V.sujar(); }; }
    else if (s.tipo === 'isca') pts = (A.vistosPos || []).map(a => ({x: a[0], y: a[1]}));
    else if (s.tipo === 'invasora') pts = espalha((A.exoticas || []).map(t => [t.x, t.y]), n, a => a).map(p => ({x: p.x, y: p.y}));
    else if (s.pt) pts = [{x: s.pt.x, y: s.pt.y}];
    else if (s.tipo === 'regar') { const l = E.arv.filter(t => t.o === 'plantio' && t.h < 2.5 && (s.z === 'tudo' || !s.z || E.zona[M.cel(t.x, t.y)] === s.z)); pts = espalha(l, n, t => [t.x, t.y]).map(p => ({x: p.x, y: p.y, f() { V.molhadas = (V.molhadas || []).concat(p.l.map(t => [t.x, t.y])); V.sujar(); }})); fim = () => { V.molhadas = null; V.sujar(); }; }
    else if (s.ps) pts = s.ps.map(p => ({x: p.x + p.w / 2, y: p.y + p.h / 2, f() { V.parcelas = V.parcelas.concat([p]); V.sujar(); }}));
    else if (['solo', 'comp', 'regen', 'agua'].includes(s.tipo)) { const cs = celulas(s.z), m = cs[cs.length * (.3 + .4 * ((s.tipo.length * 7 + G.E.t) % 5) / 5) | 0]; pts = [{x: cx(m)[0], y: cx(m)[1]}]; }
    else if (s.tipo === 'historico' || s.tipo === 'paisagem') pts = [{x: base()[0] + 4, y: base()[1] + 8}];
    else pts = espalha(celulas(s.z), n, cx).map(p => ({x: p.x, y: p.y}));
    if (!pts.length) { if (fim) fim(); zerar(); if (s.ao) s.ao(); return; }
    const teste = !!s.pt || ['solo', 'comp', 'regen', 'agua', 'historico', 'paisagem'].includes(s.tipo);
    const G2 = o.G(), mq = s.z === 'brejo' && s.tipo !== 'medir' && s.tipo !== 'formiga' ? null : s.tipo === 'descompactar' || s.tipo === 'subsolar' ? 'trator' : (MAQ[s.tipo] || []).find(k => R.temEq(G2, k)); T.fila.push({id: ++T.n, maq: mq, km: s.km, vg: s.viagens, dias: s.dias || 0, custo: s.custo || 0, carro: s.tipo === 'trazer' ? R.temEq(G2, 'caminhonete') ? 'caminhonete' : 'caminhao' : '', tipo: s.tipo, z: s.z || 'tudo', quem: teste ? quem.slice(0, 1) : quem, pts, fim, ao: s.ao, t: s.t, D: teste ? 1.7 : s.tipo === 'trazer' ? 6 : cl(4 + dias * .45, 5, 13), prog: 0, feitos: 0});
    comeca(); o.mudou(); return T.fila[T.fila.length - 1]; };

  const choca = (a, b) => a.quem.some(k => b.quem.includes(k)) || a.z === b.z || a.z === 'tudo' || b.z === 'tudo';
  function comeca() { T.fila.forEach((s, i) => { if (s.em || T.fila.slice(0, i).some(b => choca(b, s))) return; s.em = 1; const k = Math.min(s.quem.length, s.pts.length), por = s.pts.length / k; s.ativos = k; s.quem.slice(0, k).forEach((q, j) => { const p = pessoa(q), l = s.pts.slice(Math.round(j * por), Math.round((j + 1) * por)); p.rota = {s, l, i: -1, u: 0, de: [p.x, p.y], ida: 1}; }); }); }
  function fechaPt(s, a) { if (a.ok) return; a.ok = 1; s.feitos++; if (a.f) a.f(); }
  function termina(s) { if (s.carro) T.saindo.push({c: s.carro, k: 0}); for (const a of s.pts) fechaPt(s, a); if (s.fim) s.fim(); const i = T.fila.indexOf(s); if (i >= 0) T.fila.splice(i, 1); for (const p of T.gente.values()) if (p.rota && p.rota.s === s) { p.rota = null; p.volta = 1; } const V = o.V(); if (s.tipo === 'plantar' || s.tipo === 'muvuca') { if (!T.fila.some(q => q.tipo === 'plantar' || q.tipo === 'muvuca')) V.ocultas = null; } if (s.tipo === 'cavar' && !T.fila.some(q => q.tipo === 'cavar')) V.ocCova = null; if (s.tipo === 'verde' && !T.fila.some(q => q.tipo === 'verde')) V.ocVerde = null; if (s.ao) s.ao(); comeca(); }
  /* adianta: o que falta aparece pronto */
  T.termina = () => { let k = 0; while (T.fila.length && k++ < 60) termina(T.fila[0]); o.acabou(null); };
  T.limpa = () => { T.fila = []; T.saindo = []; T.gente.clear(); };

  const JAN = (p, a, b, k) => { const dx = b[0] - a[0], dy = b[1] - a[1], X = dx - dy, Y = dx + dy; p.x = a[0] + dx * k; p.y = a[1] + dy * k; p.dir = Math.abs(X) > Math.abs(Y) * .6 ? X > 0 ? 'right' : 'left' : Y > 0 ? 'down' : 'up'; };
  function anda(dt) { let fechou = null; for (const s of T.fila) if (s.em && s.carro) s.chega = Math.min(1, (s.chega || 0) + dt / 2.2);
    for (const c of T.saindo) c.k += dt / 2.6; T.saindo = T.saindo.filter(c => c.k < 1);
    for (const p of T.gente.values()) { const r = p.rota; if (!r) { const d = Math.hypot(p.x - p.casa[0], p.y - p.casa[1]); if (p.volta && d > .6) { const v = Math.min(1, dt * 26 / d); JAN(p, [p.x, p.y], p.casa, v); p.an = 'andar'; p.mv = 1; } else { p.volta = 0; p.mv = 0; p.dir = 'down'; if (p.k[0] === '_') T.gente.delete(p.k); } continue; }
      const s = r.s, J = JEITO[s.tipo]; if (r.i < 0) { const d = Math.hypot(r.l[0].x - r.de[0], r.l[0].y - r.de[1]), dur = cl(d / 38, .35, 1.7); r.u += dt / dur; JAN(p, r.de, [r.l[0].x, r.l[0].y], Math.min(1, r.u)); p.an = J.leva ? 'carregar' : 'andar'; p.mv = 1; if (r.u >= 1) { r.i = 0; r.u = .4; } continue; }
      if (r.i >= r.l.length) { p.an = 'parado'; p.mv = 0; continue; }
      if (s.carro && s.chega < 1) { p.an = 'parado'; p.mv = 0; continue; } const seg = s.D / r.l.length, a = r.l[r.i], b = r.l[r.i - 1]; r.u += dt / seg; if (r.u < .4 && b) { JAN(p, [b.x, b.y], [a.x, a.y], r.u / .4); p.an = 'andar'; p.mv = 1; } else { p.x = a.x; p.y = a.y; p.mv = 0; p.an = J.an[r.u > .72 && J.an[1] ? 1 : 0]; if (p.dir === 'up') p.dir = 'right'; }
      if (r.u >= 1) { fechaPt(s, a); r.i++; r.u = 0; if (s.feitos >= s.pts.length) fechou = s; } s.prog = s.feitos / s.pts.length; }
    if (fechou) { termina(fechou); if (!T.fila.length) o.acabou(fechou); else o.mudou(); } }

  T.quadro = (g, P, V, t) => { const dt = cl(t - ant, 0, .1); ant = t; anda(dt * o.passo()); const alt = cl(56 / V.z, 20, 100), l = [...T.gente.values()].sort((a, b) => P.prof(a.x, a.y) - P.prof(b.x, b.y)), B = raiz.PradBoneco; if (!B) return;
    /* a caminhonete chega pela estrada de terra, descarrega e volta */
    const MQ = raiz.PradMaquinas, b0 = base(), carro = (k, u, ind) => { const im = MQ && MQ.img(k); if (!im) return; const x = b0[0] - 2, y = b0[1] - 5 - (1 - u) * 34, q = P.p(x, y), h = alt * .82, w = h * MQ.prop(k), tr = u < 1 ? Math.sin(t * 22) * .5 : 0; g.fillStyle = 'rgba(20,24,10,.3)'; g.beginPath(); g.ellipse(q[0], q[1], w * .46, h * .14, 0, 0, 7); g.fill(); g.save(); g.translate(q[0], 0); if (!ind) g.scale(-1, 1); g.imageSmoothingEnabled = true; g.drawImage(im, -w / 2, q[1] - h * .94 + tr, w, h); g.restore(); if (u < 1) { g.fillStyle = 'rgba(196,164,120,.5)'; for (let i = 0; i < 4; i++) { const r = (t * 1.6 + i / 4) % 1; g.beginPath(); g.arc(q[0] + (ind ? -1 : 1) * (w * .4 + r * w * .4), q[1] - r * h * .3, h * (.08 + r * .12), 0, 7); g.fill(); } } };
    for (const s of T.fila) if (s.em && s.carro) { const u = s.chega || 0; carro(s.carro, 1 - (1 - u) * (1 - u), 0); } for (const c of T.saindo) carro(c.c, 1 - c.k * c.k, 1);
    for (const p of l) { const q = P.p(p.x, p.y), trab = p.rota && !p.mv, sv = p.rota && p.rota.s;
      if (sv && sv.maq && sv.quem[0] === p.k && MQ) { const im = MQ.img(sv.maq), dr = sv.maq === 'drone', gd = sv.maq === 'trator' || sv.maq === 'micro'; if (im && (gd || dr)) { const h = alt * (dr ? .42 : sv.maq === 'trator' ? 1.15 : .8), w = h * MQ.prop(sv.maq), y = q[1] - (dr ? alt * (1.5 + .1 * Math.sin(t * 3)) : 0) + (trab ? Math.sin(t * 26) * .4 : 0); g.fillStyle = 'rgba(20,24,10,.3)'; g.beginPath(); g.ellipse(q[0], q[1], w * .42, h * .13, 0, 0, 7); g.fill(); g.save(); g.translate(q[0], 0); if (p.dir === 'left' || p.dir === 'down') g.scale(-1, 1); g.imageSmoothingEnabled = true; g.drawImage(im, -w / 2, y - h * .94, w, h); g.restore(); if (trab && gd) { g.fillStyle = 'rgba(110,74,42,.8)'; for (let i = 0; i < 6; i++) { const k = (t * 2.2 + i / 6) % 1; g.fillRect(q[0] + (p.dir === 'left' || p.dir === 'down' ? 1 : -1) * (w * .4 + k * w * .12), q[1] - Math.sin(k * 3.1) * h * .2, alt * .04, alt * .04); } } if (gd) continue; } } let an = p.an; if (!p.rota && !p.volta) an = OCIO[(t / 5 + p.fase | 0) % OCIO.length]; const A = B.ANIM[an] || B.ANIM.parado, f = Math.floor((t + p.fase) * A.fps * (p.mv ? 1.15 : 1)), c = B(p.look, p.xx, p.dir, an, f, p.mv), w = alt * .8, x = q[0], y = q[1];
      g.fillStyle = 'rgba(20,24,10,.3)'; g.beginPath(); g.ellipse(x, y, alt * .17, alt * .07, 0, 0, 7); g.fill(); g.imageSmoothingEnabled = alt * V.z < 60; if (p.dir === 'left') { g.save(); g.translate(x, 0); g.scale(-1, 1); g.drawImage(c, -w / 2, y - alt * .9, w, alt); g.restore(); } else g.drawImage(c, x - w / 2, y - alt * .9, w, alt);
      if (trab && (p.an === 'cavar' || p.an === 'furar')) { g.fillStyle = 'rgba(110,74,42,.8)'; for (let i = 0; i < 4; i++) { const k = (t * 2.2 + i / 4 + p.fase) % 1; g.fillRect(x + (p.dir === 'left' ? -1 : 1) * (alt * .16 + k * alt * .14) + i, y - Math.sin(k * 3.1) * alt * .16, alt * .03, alt * .03); } } }
  };
  return T;
}
raiz.PradTurma = {criar, JEITO};
})(typeof self !== 'undefined' ? self : this);
