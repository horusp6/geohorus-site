/* ============================================================================
   PradTurma: a equipe em campo. Cada serviço contratado vira gente andando até o lugar e fazendo, ponto por ponto.
   As regras (regras.js) já cobraram e já fizeram a conta quando o serviço chega aqui: a turma só mostra, e o desenho
   (vista.js) vai revelando a cerca, a muda e o chão limpo conforme alguém passa. Nada aqui muda o resultado.
   Cada boneco faz uma coisa por vez: uma cova, uma muda, um mourão. Serviço grande demais para mostrar inteiro
   passa em dias: a tela escurece, o que foi feito no meio aparece aos poucos, e no dia seguinte eles continuam.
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
  cobertura: {an: ['semear'], d: 'Adubando'}, subsolar: {an: ['cavar'], d: 'Rompendo a camada dura'}, formiga: {an: ['olhar', 'plantar'], d: 'Procurando formigueiro'}, plantar: {an: ['plantar', 'cavar'], d: 'Plantando', leva: 1}, muvuca: {an: ['semear'], d: 'Lançando as sementes'},
  descompactar: {an: ['cavar'], d: 'Soltando o chão duro'}, adubar: {an: ['semear', 'cavar'], d: 'Adubando as covas', leva: 1}, cavar: {an: ['cavar', 'furar'], d: 'Abrindo as covas'}, regar: {an: ['regar'], d: 'Aguando as mudas', leva: 1}, verde: {an: ['cavar', 'semear'], d: 'Semeando nas entrelinhas'}, colher: {an: ['colher'], d: 'Colhendo'}, cortarverde: {an: ['cortar'], d: 'Cortando e deixando no chão'}, trazer: {an: ['plantar'], d: 'Trazendo as mudas do viveiro', leva: 1},
  solo: {an: ['furar'], d: 'Tirando a amostra de solo'}, comp: {an: ['cavar'], d: 'Abrindo a trincheira'}, regen: {an: ['apontar'], d: 'Contando as plantinhas'}, agua: {an: ['furar', 'olhar'], d: 'Olhando a água no solo'}, medir: {an: ['apontar'], d: 'Medindo as parcelas'}, paisagem: {an: ['olhar'], d: 'Olhando em volta'}, historico: {an: ['conversar'], d: 'Conversando com o sitiante'}
};
/* a máquina que entra em cada serviço, se a equipe tiver: primeiro a maior */
const MAQ = {cavar: ['trator', 'perfurador'], subsolar: ['trator'], descompactar: ['trator'], capina: ['micro'], rocar: ['micro'], verde: ['micro'], medir: ['drone'], formiga: ['drone']};
/* tempo de cada unidade, comparado com abrir uma cova; o trator e a roçadeira andam sem parar */
const U = {adubar: .6, regar: .6, capina: .75, coroar: .75, rocar: .4, verde: .35, muvuca: .3, cobertura: .5, colher: .5, cortarverde: .4, formiga: 1.6, isca: 1.4, invasora: 1.3, poleiros: 1.5, medir: 3, trazer: .9, solo: 3.6, comp: 3.6, regen: 3.2, agua: 3.4, historico: 3, paisagem: 3};
/* como se conta: o nome da unidade e quanto vale cada ponto */
const CONTA = {cavar: ['covas', 1], plantar: ['mudas', 1], adubar: ['covas', 1], regar: ['mudas', 1], coroar: ['mudas', 1], cercar: ['mourões', 1], capina: ['m²', 4], rocar: ['m²', 4], descompactar: ['m²', 4], subsolar: ['m²', 4], verde: ['m²', 4], muvuca: ['m²', 4], invasora: ['pés', 1], isca: ['formigueiros', 1]};
const OCIO = ['parado', 'parado', 'olhar', 'conversar', 'parado', 'enxugar', 'assobiar', 'parado'];

/* o ritmo de cada velocidade. u: segundos para abrir uma cova; v: passo, em metros por segundo; ida: a caminhada mais longa que se mostra;
   dl: segundos de um dia de serviço; nd: quantos dias aparecem na tela; noite: segundos da passagem de um dia para o outro */
const RITMO = {calmo: {u: 3.6, v: 1.6, ida: 4.5, dl: 42, nd: 4, noite: 3.4}, normal: {u: 2.2, v: 2.6, ida: 3.2, dl: 25, nd: 3, noite: 2.8}, rapido: {u: .8, v: 6, ida: 1.4, dl: 9, nd: 2, noite: 1.4}, voando: {u: .12, v: 40, ida: .3, dl: 1.2, nd: 1, noite: .5}, aula: {u: 1.3, v: 3, ida: 2, dl: 9, nd: 2, noite: 1.6}};
function criar(o) { // o: {V(), G(), mudou(), acabou(s), noite(s, n), ritmo() → {u: segundos por cova, v: passo em m/s, ida: teto da caminhada, dl: duração do dia, nd: dias mostrados}}
  const T = {fila: [], saindo: [], gente: new Map(), n: 0}; let ant = 0, suja = 0, ultS = 0;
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

  /* um ponto por coisa. A área vira quadras de 25 m, e cada um pega três fileiras vizinhas: a turma avança junta, lado a lado */
  const QD = 25, FL = 2.6, FX = 3;
  function umPorUm(itens, pos) { return itens.map(a => { const p = pos(a), q = p[0] / QD | 0, b = p[1] / FL | 0; return {x: p[0], y: p[1], l: [a], fx: q * 100 + (q % 2 ? 60 - (b / FX | 0) : b / FX | 0), k: b * 200 + (b % FX % 2 ? 100 - p[0] : p[0])}; }).sort((a, b) => a.fx - b.fx || a.k - b.k); }
  /* divide o serviço: faixas inteiras, uma para cada um, ou partes iguais quando não há fileira */
  function reparte(pts, n) { if (pts[0].fx == null) { const por = pts.length / n; return [...Array(n).keys()].map(j => pts.slice(Math.round(j * por), Math.round((j + 1) * por))); } const f = new Map(); for (const a of pts) (f.get(a.fx) || f.set(a.fx, []).get(a.fx)).push(a); const o = [...Array(n).keys()].map(() => []); let i = 0; for (const l of f.values()) o[i++ % n].push(...l); return o; }
  const pede = () => { suja = 1; };

  /* s: {tipo, z, uso, dia, antes, pt, ps, t} vindo das regras */
  T.manda = s => { const G = o.G(), E = G.E, V = o.V(); if (!V || !JEITO[s.tipo]) return; const quem = (s.uso || []).map(u => u[0]).filter(k => G.eq[k]).slice(0, 6), av = Math.min(5, Math.ceil((s.dia || 0) / 5)); for (let i = 0; i < av && quem.length < 8; i++) quem.push('_' + i); if (!quem.length) quem.push('voce'); if (['capina', 'coroar', 'rocar', 'cavar', 'plantar', 'regar', 'verde', 'colher', 'descompactar', 'subsolar', 'adubar', 'cercar'].includes(s.tipo) && G.aut) for (const k of Object.keys(G.eq).reverse()) if (quem.length < 3 && !quem.includes(k)) quem.push(k);
    const dias = (s.uso || []).reduce((a, u) => a + u[1], 0) + (s.dia || 0); let pts = [], fim = null; const A = s.antes || {};
    if (s.tipo === 'plantar') { const nv = E.arv.filter(t => t.id >= A.prox).map(t => [t.x, t.y]); V.covas = (V.covas || []).filter(c => !nv.some(q => Math.abs(q[0] - c[0]) < .9 && Math.abs(q[1] - c[1]) < .9)).concat(nv); if (s.cavar) T.manda({tipo: 'cavar', z: s.z, uso: s.uso, dia: s.dia, dias: s.dias * .55, custo: s.custo * .55, l: nv, junto: 1}); }
    const zerar = () => { V.velho = null; V.sujar(1); };
    if (s.tipo === 'cercar') { const ps = V.postes(); V.semCerca = new Set(ps.map(p => (p[0] | 0) + ',' + (p[1] | 0))); for (const p0 of ps) { const l = [p0]; pts.push({x: l[0][0], y: l[0][1], f() { for (const p of l) if (V.semCerca) V.semCerca.delete((p[0] | 0) + ',' + (p[1] | 0)); pede(); }}); } fim = () => { V.semCerca = null; V.refazBichos(); }; }
    else if (['capina', 'coroar', 'rocar'].includes(s.tipo) && A.cap) { const cs = celulas(s.z), v = V.velho = V.velho || {cap: A.cap, falta: new Uint8Array(N * N), n: 0}; v.n++; for (const c of cs) { v.falta[c] = 1; v.cap[c] = A.cap[c]; } const pe = s.tipo === 'coroar' ? E.arv.filter(t => t.o === 'plantio' && t.h < 2.5 && cs.includes(M.cel(t.x, t.y))).map(t => [t.x, t.y]) : []; pts = pe.length ? umPorUm(pe, a => a).map(p => ({x: p.x, y: p.y, fx: p.fx, f() { const c = M.cel(p.x, p.y); v.falta[c] = 0; V.cel([c]); }})) : umPorUm(cs, cx).map(p => ({x: p.x, y: p.y, fx: p.fx, f() { for (const c of p.l) v.falta[c] = 0; V.cel(p.l); }})); fim = () => { for (const c of cs) v.falta[c] = 0; if (--v.n <= 0 && V.velho === v) V.velho = null; V.sujar(1); }; }
    else if (s.tipo === 'plantar' || s.tipo === 'muvuca') { const nv = E.arv.filter(t => t.id >= A.prox); V.ocultas = V.ocultas || new Set(); for (const t of nv) V.ocultas.add(t.id); pts = umPorUm(nv, t => [t.x, t.y]).map(p => ({x: p.x, y: p.y, fx: p.fx, f() { for (const t of p.l) if (V.ocultas) V.ocultas.delete(t.id); const ids = new Set(p.l.map(t => t.x + '|' + t.y)); V.covas = (V.covas || []).filter(c => !ids.has(c[0] + '|' + c[1])); pede(); }})); }
    else if (s.tipo === 'cavar') { const l = s.l || []; V.ocCova = V.ocCova || new Set(); for (const c of l) V.ocCova.add(c[0] + '|' + c[1]); if (!s.junto) V.covas = (V.covas || []).concat(l.filter(c => !(V.covas || []).some(q => q[0] === c[0] && q[1] === c[1]))); pts = umPorUm(l, c => c).map(p => ({x: p.x, y: p.y, fx: p.fx, f() { for (const c of p.l) if (V.ocCova) V.ocCova.delete(c[0] + '|' + c[1]); pede(); }})); }
    else if (s.tipo === 'adubar') { V.ocAdub = V.ocAdub || new Set(); for (const c of s.l || []) V.ocAdub.add(c[0] + '|' + c[1]); V.adub = new Set([...(V.adub || []), ...(s.l || []).map(c => c[0] + '|' + c[1])]); pts = umPorUm(s.l || [], c => c).map(p => ({x: p.x, y: p.y, fx: p.fx, f() { for (const c of p.l) if (V.ocAdub) V.ocAdub.delete(c[0] + '|' + c[1]); pede(); }})); fim = () => { V.ocAdub = null; V.sujar(); }; }
    else if (s.tipo === 'descompactar') { V.solta = V.solta || new Set(); pts = umPorUm(s.cels || [], cx).map(p => ({x: p.x, y: p.y, fx: p.fx, f() { for (const c of p.l) V.solta.add(c); V.cel(p.l); }})); fim = () => { V.sujar(1); }; }
    else if (s.tipo === 'verde') { const zs = s.zs || [], cs = zs.flatMap(z => celulas(z)); V.ocVerde = V.ocVerde || new Set(); for (const c of cs) V.ocVerde.add(c); pts = umPorUm(cs, cx).map(p => ({x: p.x, y: p.y, fx: p.fx, f() { for (const c of p.l) if (V.ocVerde) V.ocVerde.delete(c); pede(); }})); }
    else if (s.tipo === 'trazer') { const b = base(); pts = [...Array(12).keys()].map(i => ({x: b[0] + (i % 2 ? 9 : 1), y: b[1] + (i % 2 ? 2 : -4) + (i % 6) * .7})); if (quem.length < 2) quem.push('_0', '_1'); }
    else if (s.tipo === 'aceiro') { V.aceiro = 0; const na = 40; for (let i = 0; i < na; i++) pts.push({x: i < na / 2 ? 2 : 98, y: 3 + (i % (na / 2)) * 4.9, f: () => { V.aceiro = Math.min(1, (V.aceiro || 0) + 1 / na); if (!(i % 4)) V.sujar(1); }}); fim = () => { V.aceiro = 1; V.sujar(1); }; }
    else if (s.tipo === 'palicada') { const g = E.gully; V.ocPal = g.length; pts = g.map((c, i, l) => ({x: cx(c)[0], y: cx(c)[1], f() { V.ocPal = Math.max(0, g.length - Math.round((i + 1) / l.length * g.length)); pede(); }})); fim = () => { V.ocPal = 0; V.sujar(); }; }
    else if (s.tipo === 'poleiros') { const l = E.poleiros.slice(A.pol || 0); V.ocPol = l.length; pts = l.map(p => ({x: p.x, y: p.y, fx: p.fx, f() { V.ocPol = Math.max(0, V.ocPol - 1); pede(); }})); fim = () => { V.ocPol = 0; V.sujar(); }; }
    else if (s.tipo === 'formiga') { const nv = E.ninhos.filter(a => a.visto && !(A.vistos || []).includes(a)); V.ocNinho = new Set(nv); pts = espalha(celulas('tudo'), quem.length * 5, cx).map(p => { const perto = nv.filter(a => Math.hypot(a.x - p.x, a.y - p.y) < 16); return {x: perto[0] ? perto[0].x : p.x, y: perto[0] ? perto[0].y : p.y, f() { for (const a of perto) if (V.ocNinho) V.ocNinho.delete(a); V.sujar(); }}; }); fim = () => { V.ocNinho = null; V.sujar(); }; }
    else if (s.tipo === 'isca') pts = (A.vistosPos || []).map(a => ({x: a[0], y: a[1]}));
    else if (s.tipo === 'invasora') pts = umPorUm((A.exoticas || []).map(t => [t.x, t.y]), a => a).map(p => ({x: p.x, y: p.y, fx: p.fx}));
    else if (s.pt) pts = [{x: s.pt.x, y: s.pt.y}];
    else if (s.tipo === 'regar') { const l = E.arv.filter(t => t.o === 'plantio' && t.h < 2.5 && (s.z === 'tudo' || !s.z || E.zona[M.cel(t.x, t.y)] === s.z)); pts = umPorUm(l, t => [t.x, t.y]).map(p => ({x: p.x, y: p.y, fx: p.fx, f() { V.molhadas = (V.molhadas || []).concat(p.l.map(t => [t.x, t.y])); pede(); }})); fim = () => { V.molhadas = null; V.sujar(); }; }
    else if (s.ps) pts = s.ps.map(p => ({x: p.x + p.w / 2, y: p.y + p.h / 2, f() { V.parcelas = V.parcelas.concat([p]); pede(); }}));
    else if (['solo', 'comp', 'regen', 'agua'].includes(s.tipo)) { const cs = celulas(s.z), m = cs[cs.length * (.3 + .4 * ((s.tipo.length * 7 + G.E.t) % 5) / 5) | 0]; pts = [{x: cx(m)[0], y: cx(m)[1]}]; }
    else if (s.tipo === 'historico' || s.tipo === 'paisagem') pts = [{x: base()[0] + 4, y: base()[1] + 8}];
    else pts = umPorUm(celulas(s.z), cx).map(p => ({x: p.x, y: p.y, fx: p.fx}));
    if (!pts.length) { if (fim) fim(); zerar(); if (s.ao) s.ao(); return; }
    const teste = !!s.pt || ['solo', 'comp', 'regen', 'agua', 'historico', 'paisagem'].includes(s.tipo);
    const G2 = o.G(), mq = s.z === 'brejo' && s.tipo !== 'medir' && s.tipo !== 'formiga' ? null : s.tipo === 'descompactar' || s.tipo === 'subsolar' ? 'trator' : (MAQ[s.tipo] || []).find(k => R.temEq(G2, k)); T.fila.push({id: ++T.n, maq: mq, km: s.km, vg: s.viagens, dias: s.dias || 0, custo: s.custo || 0, carro: s.tipo === 'trazer' ? R.temEq(G2, 'caminhonete') ? 'caminhonete' : 'caminhao' : '', tipo: s.tipo, z: s.z || 'tudo', quem: teste || mq === 'trator' ? quem.slice(0, 1) : quem, pts, fim, ao: s.ao, t: s.t, u: mq === 'trator' ? .16 : U[s.tipo] || 1, prog: 0, feitos: 0, dia: 1, td: 0, curto: dias / Math.max(1, quem.length) < 1.3});
    comeca(); o.mudou(); return T.fila[T.fila.length - 1]; };

  const choca = (a, b) => a.quem.some(k => b.quem.includes(k)) || a.z === b.z || a.z === 'tudo' || b.z === 'tudo';
  function comeca() { T.fila.forEach((s, i) => { if (s.em || T.fila.slice(0, i).some(b => choca(b, s))) return; s.em = 1; const k = Math.min(s.quem.length, s.pts.length), partes = reparte(s.pts, k); s.ativos = k; s.quem.slice(0, k).forEach((q, j) => { const p = pessoa(q); p.rota = {s, l: partes[j], i: -1, u: 0, de: [p.x, p.y], ida: 1}; }); }); }
  function fechaPt(s, a) { if (a.ok) return; a.ok = 1; s.feitos++; if (a.f) a.f(); }
  function termina(s) { if (s.carro) T.saindo.push({c: s.carro, k: 0}); for (const a of s.pts) fechaPt(s, a); if (s.fim) s.fim(); const i = T.fila.indexOf(s); if (i >= 0) T.fila.splice(i, 1); for (const p of T.gente.values()) if (p.rota && p.rota.s === s) { p.rota = null; p.volta = 1; } const V = o.V(); if (s.tipo === 'plantar' || s.tipo === 'muvuca') { if (!T.fila.some(q => q.tipo === 'plantar' || q.tipo === 'muvuca')) V.ocultas = null; } if (s.tipo === 'cavar' && !T.fila.some(q => q.tipo === 'cavar')) V.ocCova = null; if (s.tipo === 'verde' && !T.fila.some(q => q.tipo === 'verde')) V.ocVerde = null; if (s.ao) s.ao(); comeca(); }
  /* adianta: o que falta aparece pronto */
  T.termina = () => { let k = 0; while (T.fila.length && k++ < 60) termina(T.fila[0]); o.acabou(null); };
  /* onde a turma está, para a câmera ir junto */
  T.onde = () => { let x = 0, y = 0, n = 0, z = 0; for (const p of T.gente.values()) if (p.rota) { const a = p.rota.l[Math.max(0, p.rota.i)]; if (a) { x += a.x; y += a.y; n++; } } if (!n) return null; x /= n; y /= n; for (const p of T.gente.values()) if (p.rota) { const a = p.rota.l[Math.max(0, p.rota.i)]; if (a) z = Math.max(z, Math.hypot(a.x - x, a.y - y)); } return {x, y, r: z, n}; };
  T.limpa = () => { T.fila = []; T.saindo = []; T.gente.clear(); };

  const JAN = (p, a, b, k) => { const dx = b[0] - a[0], dy = b[1] - a[1], X = dx - dy, Y = dx + dy; p.x = a[0] + dx * k; p.y = a[1] + dy * k; if (Math.abs(dx) + Math.abs(dy) > .05) p.dir = Math.abs(X) > Math.abs(Y) * .6 ? X > 0 ? 'right' : 'left' : Y > 0 ? 'down' : 'up'; };
  /* quem trabalha fica ao lado da cova, não em cima */
  const LADO = .5, pe = (s, a) => s.maq === 'trator' || s.carro ? [a.x, a.y] : [a.x - LADO, a.y + LADO];
  const falta = r => r.l.length - Math.max(0, r.i);
  /* quem acaba a sua fileira ajuda quem tem mais para fazer */
  function ajuda(p) { let m = null; for (const q of T.gente.values()) if (q !== p && q.rota && q.rota.s === p.rota.s && falta(q.rota) > 3 && (!m || falta(q.rota) > falta(m.rota))) m = q; if (!m) return; const l = m.rota.l, k = Math.ceil(falta(m.rota) / 2); p.rota = {s: p.rota.s, l: l.splice(l.length - k, k).reverse(), i: 0, u: 0, de: [p.x, p.y], f: 'ir'}; }
  /* fim do dia: o que não dá para mostrar inteiro é feito enquanto a tela escurece */
  function anoitece(s, K) { const w = K.u * s.u + .7 * Math.min(1, 3 / K.v), rest = Math.max(1, K.nd - (s.vez || 1)), l = []; let g = 0; for (const p of T.gente.values()) if (p.rota && p.rota.s === s) { const r = p.rota, tem = falta(r) - 1, cabe = Math.max(1, Math.floor(K.dl / w)) * rest; g++; if (tem > cabe * 1.25) { const k = Math.min(tem - 1, Math.ceil((tem - cabe) / rest)); l.push(...r.l.splice(r.i + 1, k)); } } s.td = 0; if (!l.length) return; { const d = Math.round(l.length / s.pts.length * s.dias / Math.max(1, s.quem.length)); s.passou = d; s.dia += Math.max(1, d); s.vez = (s.vez || 1) + 1; } l.sort((a, b) => a.y - b.y); s.noite = {t: 0, D: K.noite, l, n: l.length}; if (o.noite) o.noite(s, l.length); }
  function anda(dt) { let fechou = null; const K = o.ritmo(); for (const s of T.fila) if (s.em) { if (s.carro) s.chega = Math.min(1, (s.chega || 0) + dt / Math.min(3, K.ida)); const n = s.noite; if (n) { n.t += dt; const q = Math.min(1, n.t / n.D), ate = Math.ceil(n.n * cl((q - .2) / .6, 0, 1)); while (n.n - n.l.length < ate) fechaPt(s, n.l.shift()); s.prog = s.feitos / s.pts.length; if (q >= 1) s.noite = null; } else if ((s.td += dt) > K.dl) anoitece(s, K); }
    for (const c of T.saindo) c.k += dt / 2.6; T.saindo = T.saindo.filter(c => c.k < 1);
    for (const p of T.gente.values()) { const r = p.rota; if (!r) { const d = Math.hypot(p.x - p.casa[0], p.y - p.casa[1]); if (p.volta && d > .6) { const v = Math.min(1, dt * Math.max(K.v * 1.6, d / K.ida) / d); JAN(p, [p.x, p.y], p.casa, v); p.an = 'andar'; p.mv = 1; } else { p.volta = 0; p.mv = 0; p.dir = 'down'; if (p.k[0] === '_') T.gente.delete(p.k); } continue; }
      const s = r.s, J = JEITO[s.tipo]; p.mv = 0; p.k_ = 0; if (r.i < 0) { r.i = 0; r.f = 'ir'; r.u = 0; r.de = [p.x, p.y]; }
      if (r.i >= r.l.length) { p.an = 'enxugar'; ajuda(p); continue; }
      if (s.noite || s.carro && s.chega < 1) { p.an = 'parado'; continue; }
      const a = r.l[r.i], q = pe(s, a);
      if (r.f === 'ir') { const d = Math.hypot(q[0] - r.de[0], q[1] - r.de[1]), dur = cl(d / K.v * (s.maq === 'trator' ? .4 : 1), .02, K.ida); r.u += dt / dur; JAN(p, r.de, q, Math.min(1, r.u)); p.an = J.leva ? 'carregar' : 'andar'; p.mv = 1; if (r.u >= 1) { r.f = 'faz'; r.u = 0; } continue; }
      r.u += dt / (K.u * s.u * (s.maq && s.quem[0] === p.k && s.maq !== 'trator' ? .5 : 1)); p.k_ = Math.min(1, r.u); if (s.maq !== 'trator') p.dir = 'right'; p.an = J.an[r.u > .55 && J.an[1] ? 1 : 0];
      if (r.u >= 1) { fechaPt(s, a); r.i++; r.u = 0; r.f = 'ir'; r.de = [p.x, p.y]; p.k_ = 0; if (s.feitos >= s.pts.length) fechou = s; } s.prog = s.feitos / s.pts.length; }
    if (fechou) { termina(fechou); if (!T.fila.length) o.acabou(fechou); else o.mudou(); } }
  /* o que está sendo feito agora no chão: a cova que se abre, a muda que entra, a água que molha */
  function obra(g, P, p) { const s = p.rota.s, a = p.rota.l[p.rota.i], k = p.k_; if (!a || !k) return; const c = P.p(a.x, a.y), r = P.hz * .3, el = (x, y, w, h, cor) => { g.fillStyle = cor; g.beginPath(); g.ellipse(x, y, w, h, 0, 0, 7); g.fill(); };
    if (['cavar', 'cercar', 'comp', 'solo', 'agua', 'poleiros', 'palicada'].includes(s.tipo)) { el(c[0] + r * 1.25, c[1] - r * .1, r * .8 * Math.sqrt(k), r * .5 * k, '#a8713f'); el(c[0], c[1], r * (.35 + .65 * k), r * .5 * (.35 + .65 * k), '#3a2414'); }
    else if (s.tipo === 'plantar') { el(c[0], c[1], r, r * .5, k > .55 ? '#6b4426' : '#3a2414'); if (k > .2) { const h = P.vt * .55 * Math.min(1, k * 2); g.strokeStyle = '#4a7a2a'; g.lineWidth = Math.max(1, r * .16); g.beginPath(); g.moveTo(c[0], c[1]); g.lineTo(c[0], c[1] - h); g.stroke(); for (const [x, y] of [[-1, .62], [1, .72], [-.8, .9], [.8, 1]]) el(c[0] + x * r * .42, c[1] - h * y, r * .42, r * .2, x > 0 ? '#6cb04a' : '#4f9238'); } }
    else if (s.tipo === 'regar') el(c[0], c[1], r * 1.5 * k, r * .75 * k, 'rgba(58,38,24,.55)'); else if (s.tipo === 'adubar') el(c[0], c[1], r * .6 * k, r * .3 * k, '#e8e0cc'); }

  T.quadro = (g, P, V, t) => { const dt = cl(t - ant, 0, .1); ant = t; anda(dt); if (suja && t - ultS > .22) { suja = 0; ultS = t; V.sujar(); } const alt = cl(60 / V.z, 24, 100), l = [...T.gente.values()].sort((a, b) => P.prof(a.x, a.y) - P.prof(b.x, b.y)), B = raiz.PradBoneco; if (!B) return;
    /* a caminhonete chega pela estrada de terra, descarrega e volta */
    const MQ = raiz.PradMaquinas, b0 = base(), carro = (k, u, ind) => { const im = MQ && MQ.img(k); if (!im) return; const x = b0[0] - 2, y = b0[1] - 5 - (1 - u) * 34, q = P.p(x, y), h = alt * .82, w = h * MQ.prop(k), tr = u < 1 ? Math.sin(t * 22) * .5 : 0; g.fillStyle = 'rgba(20,24,10,.3)'; g.beginPath(); g.ellipse(q[0], q[1], w * .46, h * .14, 0, 0, 7); g.fill(); g.save(); g.translate(q[0], 0); if (!ind) g.scale(-1, 1); g.imageSmoothingEnabled = true; g.drawImage(im, -w / 2, q[1] - h * .94 + tr, w, h); g.restore(); if (u < 1) { g.fillStyle = 'rgba(196,164,120,.5)'; for (let i = 0; i < 4; i++) { const r = (t * 1.6 + i / 4) % 1; g.beginPath(); g.arc(q[0] + (ind ? -1 : 1) * (w * .4 + r * w * .4), q[1] - r * h * .3, h * (.08 + r * .12), 0, 7); g.fill(); } } };
    for (const s of T.fila) if (s.em && s.carro) { const u = s.chega || 0; carro(s.carro, 1 - (1 - u) * (1 - u), 0); } for (const c of T.saindo) carro(c.c, 1 - c.k * c.k, 1);
    for (const p of l) if (p.rota && p.k_) obra(g, P, p);
    for (const p of l) { const q = P.p(p.x, p.y), trab = p.rota && !p.mv && p.k_ > 0, sv = p.rota && p.rota.s;
      if (sv && sv.maq && sv.quem[0] === p.k && MQ) { const im = MQ.img(sv.maq), dr = sv.maq === 'drone', gd = sv.maq === 'trator' || sv.maq === 'micro'; if (im && (gd || dr)) { const h = alt * (dr ? .42 : sv.maq === 'trator' ? 1.15 : .8), w = h * MQ.prop(sv.maq), y = q[1] - (dr ? alt * (1.5 + .1 * Math.sin(t * 3)) : 0) + (trab ? Math.sin(t * 26) * .4 : 0); g.fillStyle = 'rgba(20,24,10,.3)'; g.beginPath(); g.ellipse(q[0], q[1], w * .42, h * .13, 0, 0, 7); g.fill(); g.save(); g.translate(q[0], 0); if (p.dir === 'left' || p.dir === 'down') g.scale(-1, 1); g.imageSmoothingEnabled = true; g.drawImage(im, -w / 2, y - h * .94, w, h); g.restore(); if (trab && gd) { g.fillStyle = 'rgba(110,74,42,.8)'; for (let i = 0; i < 6; i++) { const k = (t * 2.2 + i / 6) % 1; g.fillRect(q[0] + (p.dir === 'left' || p.dir === 'down' ? 1 : -1) * (w * .4 + k * w * .12), q[1] - Math.sin(k * 3.1) * h * .2, alt * .04, alt * .04); } } if (gd) continue; } } let an = p.an; if (!p.rota && !p.volta) an = OCIO[(t / 5 + p.fase | 0) % OCIO.length]; const A = B.ANIM[an] || B.ANIM.parado, f = Math.floor((t + p.fase) * A.fps * (p.mv ? 1.15 : 1)), c = B(p.look, p.xx, p.dir, an, f, p.mv), w = alt * .8, x = q[0], y = q[1];
      g.fillStyle = 'rgba(20,24,10,.3)'; g.beginPath(); g.ellipse(x, y, alt * .17, alt * .07, 0, 0, 7); g.fill(); g.imageSmoothingEnabled = alt * V.z < 60; if (p.dir === 'left') { g.save(); g.translate(x, 0); g.scale(-1, 1); g.drawImage(c, -w / 2, y - alt * .9, w, alt); g.restore(); } else g.drawImage(c, x - w / 2, y - alt * .9, w, alt);
      if (trab && (p.an === 'cavar' || p.an === 'furar')) { g.fillStyle = 'rgba(110,74,42,.8)'; for (let i = 0; i < 4; i++) { const k = (t * 2.2 + i / 4 + p.fase) % 1; g.fillRect(x + (p.dir === 'left' ? -1 : 1) * (alt * .16 + k * alt * .14) + i, y - Math.sin(k * 3.1) * alt * .16, alt * .03, alt * .03); } } }
    const nt = T.fila.reduce((m, a) => a.noite ? Math.max(m, Math.sin(Math.PI * Math.min(1, a.noite.t / a.noite.D)) * (a.noite.D < 1 || a.curto ? .22 : .62)) : m, 0); if (nt > .01 && g.canvas) { g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = `rgba(14,20,58,${nt.toFixed(2)})`; g.fillRect(0, 0, g.canvas.width, g.canvas.height); g.restore(); }
  };
  return T;
}
raiz.PradTurma = {criar, JEITO, CONTA, RITMO};
})(typeof self !== 'undefined' ? self : this);
