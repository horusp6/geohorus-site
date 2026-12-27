/* ============================================================================
   PradRegras: as regras do jogo (viveiro, equipe, dinheiro, plano, parecer, monitoramento). Sem tela.
   Números com fonte levam o código da ficha de revisao/*.json; [N] é decisão nossa, de jogo.
   ============================================================================ */
(function (raiz) {
'use strict';
const M = (typeof module !== 'undefined' && module.exports) ? require('./motor.js') : raiz.PradMotor;
const {SP, ZONAS, cl} = M;
const MES = ['', 'jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
const Z = ['mata', 'encosta', 'margem', 'brejo'], NA = {mata: 'na beira da mata', encosta: 'na encosta', margem: 'na margem do riacho', brejo: 'na nascente e no brejo'}, DA = {mata: 'a beira da mata', encosta: 'a encosta', margem: 'a margem do riacho', brejo: 'a nascente e o brejo'};

/* ---------- viveiro ---------- */
// dose de adubo, volumes e sobrevivência: [F01-F08, F16, F18-F26]. Preço de sacola e tubete [N]
const REC = {
  saco: {n: 'Saquinho 1,5 L', m2: 188, lim: 12, s: 1, L: 1.5, c: .28, dia: 3.4, ico: 't-saco2'},
  t280: {n: 'Tubete 280 mL', m2: 574, lim: 8, s: .96, L: .28, c: .42, dia: 1.6, ico: 't-tub2'},
  t180: {n: 'Tubete 180 mL', m2: 850, lim: 6, s: .9, L: .18, c: .3, dia: 1.4, ico: 't-tub2'},
  t50: {n: 'Tubete 50 mL', m2: 1900, lim: 4, s: .85, L: .05, c: .14, dia: 1.2, ico: 't-tub1'}
};
const SUB = {
  terra: {n: 'Só terra de barranco', q: .7, c: .02, ico: 't-terra'},
  mistura: {n: 'Terra e esterco 3:1', q: 1, c: .09, ico: 't-composto'},
  bagaco: {n: 'Bagaço curtido e torta de filtro', q: .9, c: .05, ico: 't-areia'},
  cru: {n: 'Bagaço cru', q: .32, c: .01, ico: 't-palha'},
  comercial: {n: 'Substrato comercial', q: .9, c: .6, ico: 't-saca'}
};
const ADV = {nada: {n: 'Sem adubo', qs: .85, vel: .8, c: 0}, lenta: {n: 'Liberação lenta, 4 kg/m³', qs: 1, vel: 1, c: .07}, demais: {n: 'Caprichar: 10 kg/m³', qs: .88, vel: 1.12, c: .17}};
const SOMBRA = {sol: {n: 'Sol desde o começo'}, inicio: {n: 'Tela só no começo'}, sempre: {n: 'Tela o tempo todo'}};
const TRAT = {nada: 'Semear como veio', despolpar: 'Despolpar e lavar', lixar: 'Lixar a casca', molho: 'Molho de 48 horas'};
// meses até a muda ficar pronta, germinação, tratamento e o que acontece sem ele [F37-F43]; val: meses que a semente dura; sem: preço [N]
const VIV = {
  embauba: {m: 3, g: .6, val: 6, p: .1}, aroeira: {m: 4, g: .75, val: 10, p: .1}, capixingui: {m: 4, g: .45, val: 4, p: .12},
  inga: {m: 4, g: .85, val: 1, p: .35}, urucum: {m: 4, g: .7, val: 6, p: .1, t: 'molho', sem: .6}, paupombo: {m: 5, g: .95, val: 1, p: .2, t: 'despolpar', sem: .06},
  jenipapo: {m: 6, g: .7, val: 2, p: .15, t: 'molho', sem: .6}, munguba: {m: 4, g: .85, val: 1, p: .4}, araca: {m: 6, g: .85, val: 3, p: .15, t: 'despolpar', sem: .6}, pitanga: {m: 6, g: .8, val: 1, p: .25, t: 'despolpar', sem: .6},
  caja: {m: 7, g: .5, val: 3, p: .35}, visgueiro: {m: 5, g: .95, val: 12, p: .3, t: 'lixar', sem: .03}, cedro: {m: 6, g: .75, val: 6, p: .25}, pauferro: {m: 5, g: .85, val: 12, p: .2, t: 'lixar', sem: .3},
  oiti: {m: 7, g: .8, val: 1, p: .4}, jatoba: {m: 6, g: .95, val: 12, p: .4, t: 'lixar', sem: .3}, ipe: {m: 6, g: .75, val: 3, p: .2}, piuva: {m: 6, g: .75, val: 3, p: .2},
  paubrasil: {m: 7, g: .85, val: 2, p: .45}, jacaranda: {m: 6, g: .7, val: 6, p: .3}, sucupira: {m: 7, g: .7, val: 12, p: .3, t: 'lixar', sem: .15}
};
const VENDA = Object.keys(VIV);
const PRECO = {P: 3.9, S: 4.7, T: 6.4}; // atacado = 1,7 x custo próprio [F52-F56], corrigido pelo IPCA [D66]
const FORN = {
  coop: {n: 'Viveiro da Cooperativa', k: 1, t: 'Atacado. Poucas espécies, muda correta em tubete grande.', sp: ['aroeira', 'inga', 'embauba', 'capixingui', 'urucum', 'paupombo', 'jenipapo', 'pauferro', 'ipe', 'caja'], lote: {rec: 't280', idade: 5, sub: 'comercial', rust: 1, mat: 15, h: 32}},
  flor: {n: 'Viveiro Flor do Tabuleiro', k: 1.9, t: 'Varejo. Tem quase tudo, até as tardias, muda de primeira em saco. Caro.', sp: VENDA, lote: {rec: 'saco', idade: 7, sub: 'mistura', rust: 1, mat: 20, h: 42}},
  beira: {n: 'Viveiro Beira de Estrada', k: .55, t: 'Barato e bonito de longe: muda alta, no tubete faz tempo.', sp: ['aroeira', 'inga', 'ipe', 'piuva', 'jatoba', 'oiti', 'urucum', 'caja', 'pauferro'], lote: {rec: 't180', idade: 11, sub: 'terra', rust: 0, mat: 3, h: 68, tela: 1}}
};
function qualidade(l) { // devolve sobrevivência, crescimento e a lista do porquê
  const q = [], R = REC[l.rec], S = SUB[l.sub]; const poe = (k, s, g, t, visto) => q.push({k, s, g, t, visto});
  if (R.s < 1 || (l.sp === 'inga' && l.rec !== 'saco')) { const s = l.sp === 'aroeira' ? 1 : l.sp === 'inga' && l.rec !== 't280' ? .75 : l.sp === 'cedro' && l.rec !== 't280' ? R.s * .9 : R.s; if (s < 1) poe('recipiente', s, .97, `Raiz curta: ${R.n.toLowerCase()} guarda pouca terra para a muda atravessar o veranico.`, 1); }
  if (S.q < 1) poe('substrato', cl(.55 + .45 * S.q, 0, 1), cl(.6 + .4 * S.q, 0, 1), S.q < .5 ? 'Bagaço cru esquenta, some o nitrogênio e a muda amarela.' : S.q < .8 ? 'Terra pura compacta e quase não alimenta: raiz rala.' : 'Substrato bom, um pouco mais fraco que terra com esterco.', 1);
  if ((l.rec !== 'saco') && (l.sub === 'terra' || l.sub === 'mistura')) poe('peso', .93, .95, 'Terra pesada em tubete: encharca, falta ar na raiz e o torrão se desmancha.', 1);
  const A = ADV[l.ad || 'lenta']; if (A.qs < 1) poe('adubo', A.qs, l.ad === 'nada' ? .93 : .97, l.ad === 'nada' ? 'Sem adubo no viveiro: folha clara, coleto fino, pouca reserva.' : 'Adubo demais: parte aérea grande para pouca raiz.', 1);
  const pass = l.idade - R.lim; if (pass > 0) poe('passou', cl(1 - .07 * pass, .55, 1), cl(1 - .05 * pass, .6, 1), `Passou ${pass} ${pass > 1 ? 'meses' : 'mês'} do ponto: a raiz enrolou no fundo do recipiente.`, 1);
  if (!l.rust && l.pronta) poe('rustificar', .84, .95, 'Saiu da sombra e da água farta direto para o campo: murcha na primeira seca.', 1);
  if (l.sombra === 'sempre' || l.tela) poe('estiolada', .8, .85, 'Cresceu debaixo de tela o tempo todo: alta, fina e tomba.', 1);
  if (l.mat < 8) poe('matrizes', .92, .88, 'Sementes de poucas árvores: irmãs entre si, crescem menos. No viveiro não dá para ver.', 0);
  let s = 1, g = 1; for (const x of q) { s *= x.s; g *= x.g; } return {s: +s.toFixed(3), g: +g.toFixed(3), q};
}

/* ---------- equipe ---------- */
const HAB = {semente: 'Sementes', viveiro: 'Viveiro', rocada: 'Capina e roçada', plantio: 'Plantio', formiga: 'Formiga', tecnico: 'Técnico', obra: 'Cerca e obras'};
/* r: quanto rende a mais ou a menos que o normal · q: quanto capricha · j: o jeito, em duas palavras. Preços e jeitos são do jogo [N] */
const GENTE = {
  biu: {n: 'Seu Biu', d: 'Mateiro velho. Conhece cada árvore da mata pelo cheiro da casca.', diaria: 150, h: {semente: 3, formiga: 2, rocada: 1, plantio: 1}, dias: 14, look: {sk: '#8A5A38', hc: '#D8D4CC', cab: 'curto', cam: 'xadrez', ch: 'palha'}, x: {velho: 1, barba: 'cheia', bg: ['#4A6A3A', '#7A9A5A']}},
  zefinha: {n: 'Dona Zefinha', d: 'Viveirista de mão boa. Vende muda de fruta na feira.', diaria: 150, h: {viveiro: 3, semente: 2, plantio: 1}, dias: 14, look: {sk: '#A8744A', hc: '#3A2A20', cab: 'coque', cam: 'floral', ch: 'lenco'}, x: {velho: 1, brinco: '#F2C230', bg: ['#2A6A8A', '#6AB8C8']}},
  cicero: {n: 'Cícero', d: 'Cortou cana quinze anos. Abre cova o dia inteiro e ainda canta.', diaria: 135, h: {plantio: 3, rocada: 2, obra: 1}, dias: 18, look: {sk: '#6E4428', hc: '#1E1612', cab: 'curto', cam: 'listrada', ch: 'bone'}, x: {barba: 'bigode', bg: ['#A8703A', '#E0B070']}},
  lindalva: {n: 'Lindalva', d: 'Da associação de mulheres do povoado. Aprende tudo e ensina o resto.', diaria: 135, h: {plantio: 2, viveiro: 2, semente: 1, rocada: 1}, dias: 16, look: {sk: '#7A4C2E', hc: '#1E1612', cab: 'cacheado', cam: 'viveiro'}, x: {brinco: '#E8402A', bg: ['#A84A5A', '#E09098']}},
  damiao: {n: 'Damião', d: 'Roçadeira nas costas e olho bom para achar olheiro de saúva.', diaria: 140, h: {rocada: 3, formiga: 2, plantio: 1, obra: 1}, dias: 18, look: {sk: '#9A6840', hc: '#2A1E16', cab: 'curto', cam: 'jaqueta', ch: 'couro'}, x: {barba: 'cavanhaque', bg: ['#5A6A2A', '#98A850']}},
  juninho: {n: 'Juninho', d: 'Terminou o curso técnico agora. Barato, animado e ainda verde.', diaria: 95, h: {plantio: 1, viveiro: 1, rocada: 1, semente: 1, formiga: 1}, dias: 20, look: {sk: '#A8744A', hc: '#2A1A10', cab: 'franja', cam: 'regata', ch: 'bone'}, x: {jovem: 1, bg: ['#C85A2A', '#F0A060']}},
  iracema: {n: 'Iracema', d: 'Engenheira florestal. Lê parcela, solo e portaria sem piscar.', diaria: 320, h: {tecnico: 3, semente: 1}, dias: 8, look: {sk: '#B88458', hc: '#1E1612', cab: 'tranca', cam: 'social'}, x: {oculos: 1, bg: ['#2F6FA8', '#6AA8D8']}},
  tonho: {n: 'Tonho do Mourão', d: 'Cerqueiro. Estica arame reto no olho e não deixa mourão bambo.', diaria: 170, j: 'Caprichoso', q: 1.06, h: {obra: 3, plantio: 1}, dias: 16, look: {sk: '#7A4C2E', hc: '#2A1E16', cab: 'curto', cam: 'xadrez', ch: 'couro', bc: '#4A4238', corpo: 'forte'}, x: {barba: 'cheia', bg: ['#6A4A2A', '#B08A5A']}},
  galego: {n: 'Zé Galego', d: 'Faz em um dia o que os outros fazem em dois. Nem sempre olha onde a lâmina passa.', diaria: 155, j: 'Rápido e descuidado', r: 1.35, q: .82, h: {rocada: 3, obra: 2, plantio: 1}, dias: 18, look: {sk: '#E0B088', hc: '#B8602E', cab: 'curto', cam: 'regata', ch: 'bone', bc: '#5A5240'}, x: {barba: 'bigode', bg: ['#8A6A2A', '#E0C060']}},
  marluce: {n: 'Marluce', d: 'Coletora da rede de sementes. Sobe em árvore, conhece as matrizes e anota tudo.', diaria: 185, j: 'Caprichosa', q: 1.08, h: {semente: 3, viveiro: 2}, dias: 12, look: {sk: '#8A5A38', hc: '#1E1612', cab: 'tranca', cam: '#2E8A7A', ch: 'palha', bc: '#6A5444'}, x: {bg: ['#2A6A5A', '#6AC0A0']}},
  rosangela: {n: 'Rosângela', d: 'Tocou viveiro de usina por dez anos. Produz muito sem perder muda.', diaria: 210, j: 'Rende muito', r: 1.25, h: {viveiro: 3, plantio: 2, semente: 1}, dias: 16, look: {sk: '#C08A5E', hc: '#4A2C1A', cab: 'rabo', cam: 'viveiro', ch: 'viseira'}, x: {brinco: '#F2C230', bg: ['#3A6A8A', '#80B8D0']}},
  toinho: {n: 'Toinho Formiga', d: 'Segue carreiro de saúva no escuro. Acha olheiro que ninguém viu.', diaria: 165, h: {formiga: 3, rocada: 1}, dias: 12, look: {sk: '#5A3826', hc: '#1E1612', cab: 'curto', cam: '#C8902A', ch: 'bucket', bc: '#4A5A3A', corpo: 'fino'}, x: {bg: ['#8A3A2A', '#D88060']}},
  valdir: {n: 'Valdir', d: 'Tem trator próprio. Roça e faz obra ligeiro, mas a diária vem com o óleo.', diaria: 290, j: 'Rende em dobro', r: 1.9, q: .92, h: {rocada: 3, obra: 3}, dias: 8, look: {sk: '#A8744A', hc: '#8E8C94', cab: 'curto', cam: 'jaqueta', ch: 'bone', bc: '#2E3A4A', corpo: 'fofo'}, x: {velho: 1, barba: 'bigode', bg: ['#3A4A6A', '#8098C0']}},
  jaciara: {n: 'Jaciara', d: 'Bióloga. Sabe o nome da plantinha antes da segunda folha.', diaria: 250, j: 'Caprichosa', q: 1.05, h: {tecnico: 2, semente: 2, viveiro: 1}, dias: 10, look: {sk: '#9A6840', hc: '#1E1612', cab: 'comprido', cam: '#8A5AB0', ch: 'explorador', bc: '#6A5444'}, x: {bg: ['#6A3A7A', '#B890C8']}},
  edmilson: {n: 'Edmilson', d: 'Técnico agrícola. Faz de tudo um pouco e faz direito.', diaria: 200, h: {tecnico: 2, plantio: 2, formiga: 2, obra: 1}, dias: 14, look: {sk: '#7E4C2E', hc: '#1E1612', cab: 'curto', cam: 'social', ch: 'palha'}, x: {barba: 'cavanhaque', bg: ['#2A5A3A', '#78B088']}},
  creusa: {n: 'Dona Creusa', d: 'Cuida de horta há trinta anos. Vai devagar, mas não erra.', diaria: 105, j: 'Devagar e caprichosa', r: .75, q: 1.12, h: {viveiro: 2, rocada: 1, plantio: 1}, dias: 14, look: {sk: '#A8744A', hc: '#C8C4BC', cab: 'coque', cam: 'floral', ch: 'palha', tipo: 'saia', bc: '#7A3A5A'}, x: {velho: 1, bg: ['#A8603A', '#E8B080']}},
  kaua: {n: 'Kauã', d: 'Primeiro emprego. Aprende em dobro quando trabalha.', diaria: 80, j: 'Aprende rápido', ap: 2, h: {rocada: 1, plantio: 1, obra: 1}, dias: 20, look: {sk: '#8A5A38', hc: '#2A1A10', cab: 'cacheado', cam: '#E87A3A', bc: '#3A5A88', corpo: 'fino'}, x: {jovem: 1, bg: ['#2A7A8A', '#70C8D0']}},
  americo: {n: 'Dr. Américo', d: 'Consultor antigo. Mede uma parcela enquanto os outros montam a trena.', diaria: 480, j: 'Rende em dobro', r: 1.6, q: 1.05, h: {tecnico: 3}, dias: 4, look: {sk: '#D8A078', hc: '#D8D4CC', cab: 'curto', cam: 'social', ch: 'explorador', bc: '#6A5444'}, x: {velho: 1, oculos: 1, bg: ['#4A4A5A', '#9A9AB0']}}
};
const PROD = [.6, .75, 1, 1.35], QUAL = [.6, .74, .88, 1];
const DIARISTA = {diaria: 120, max: 45};

/* ---------- começo ---------- */
function novo(op) {
  op = op || {}; const ha = op.real ? op.real.ha : 1;
  const G = {v: 1, nome: op.nome || 'você', din: op.dinheiro == null ? 14000 : op.dinheiro, modulo: !!op.modulo, rep: 50, fase: 'diag', E: usar(M.criar({semente: op.semente || (Date.now() % 1e9 | 0), real: op.real})),
    diag: {}, geral: {}, plano: {}, obras: {}, envio: 0, aprov: 0, exig: [], recom: [], eq: {voce: {n: op.nome || 'Você', d: 'Responsável técnico do projeto.', diaria: 0, h: {tecnico: 2, semente: 1, viveiro: 1, plantio: 1, formiga: 1, rocada: 0}, dias: 10, look: {sk: '#A8744A', hc: '#2A1A10', cab: 'curto', cam: 'viveiro', ch: 'explorador'}, x: {bg: ['#4A7A4A', '#86B878']}}}, disp: {}, diaristas: DIARISTA.max,
    sem: [], lotes: [], ped: [], canteiros: 16, nl: 1, plantio0: 0, plantadas: 0, planejadas: 0, moni: [], entregues: {}, pago: 0, valor: op.valor || Math.round((12000 + 40000 * ha) / 500) * 500, // parte fixa (cerca, projeto) + parte por hectare [N]
     fiado: 0, cad: {}, hist: [], gasto: {}, prev: null, fim: 0, visto: {}, custoMuda: 0, mudasFeitas: 0, compradas: 0};
  for (const z of TODAS) { G.diag[z] = {}; G.plano[z] = {metodo: '', prep: 'cova', adubo: 'nada', mix: []}; }
  for (const k of op.equipe || []) if (GENTE[k]) contratar(G, k);
  if (op.mudas) for (const s in op.mudas) if (SP[s] && VIV[s] && op.mudas[s] > 0) G.lotes.push(lote(G, {sp: s, n: op.mudas[s], rec: 't280', sub: 'mistura', ad: 'lenta', idade: 5, h: 32, pronta: 1, rust: 1, mat: 15, de: 'Rebrota'}));
  virouDias(G); return G;
}
const lote = (G, o) => Object.assign({id: G.nl++, sp: 'aroeira', n: 0, rec: 'saco', sub: 'mistura', ad: 'lenta', sombra: 'inicio', trat: 'nada', mat: 12, idade: 0, h: 0, germ: 0, pronta: 0, rust: 0, rt: 0, de: '', ex: 0}, o);
function virouDias(G) { const chuva = G.E.chuva > 230 ? .75 : 1, sj = G.E.mes === 6 ? .85 : 1; for (const k in G.eq) G.disp[k] = Math.round(G.eq[k].dias * chuva * sj); G.diaristas = DIARISTA.max; }
function contratar(G, k) { if (G.eq[k] || !GENTE[k]) return false; const p = GENTE[k]; G.eq[k] = {n: p.n, d: p.d, diaria: p.diaria, h: Object.assign({}, p.h), dias: p.dias, look: p.look, x: p.x, exp: {}, r: p.r || 1, q: p.q || 1, ap: p.ap || 1, j: p.j || ''}; G.disp[k] = p.dias; return true; }
function dispensar(G, k) { if (k !== 'voce') { delete G.eq[k]; delete G.disp[k]; } }
const pagar = (G, v, em) => { G.din -= v; G.gasto[em] = (G.gasto[em] || 0) + v; };

/* quem faz: usa primeiro quem é melhor naquilo; o que falta vira diarista */
function orcar(G, hab, dias, op) {
  op = op || {}; let falta = dias, custo = 0, q = 0; const uso = [];
  const l = Object.keys(G.eq).filter(k => (G.eq[k].h[hab] || 0) > 0 && G.disp[k] > 0 && !(k === 'voce' && op.semVoce)).sort((a, b) => (hab === 'tecnico' ? 0 : (a === 'voce') - (b === 'voce')) || (G.eq[b].h[hab] - G.eq[a].h[hab]) || (G.eq[a].diaria / (G.eq[a].r || 1) - G.eq[b].diaria / (G.eq[b].r || 1)));
  for (const k of l) { if (falta <= .01) break; const n = G.eq[k].h[hab], pr = PROD[n] * (G.eq[k].r || 1), pode = G.disp[k] * pr, faz = Math.min(pode, falta), d = faz / pr; uso.push([k, d]); custo += d * G.eq[k].diaria; q += Math.min(1, QUAL[n] * (G.eq[k].q || 1)) * faz; falta -= faz; }
  let dia = 0; if (falta > .01 && hab !== 'tecnico') { dia = falta / .75; if (dia > G.diaristas) return {ok: false, falta: Math.ceil(dia - G.diaristas), custo: 0, q: 0, uso}; custo += dia * DIARISTA.diaria; q += .7 * falta; falta = 0; }
  if (falta > .01) return {ok: false, falta: Math.ceil(falta), custo: 0, q: 0, uso};
  return {ok: true, custo: Math.round(custo), q: dias > 0 ? q / dias : 1, uso, dia};
}
function trabalhar(G, hab, o) { for (const [k, d] of o.uso) { G.disp[k] = Math.max(0, +(G.disp[k] - d).toFixed(2)); const p = G.eq[k]; p.exp = p.exp || {}; p.exp[hab] = (p.exp[hab] || 0) + d * (p.ap || 1); if (p.h[hab] < 3 && p.exp[hab] > 28 * p.h[hab]) { p.h[hab]++; p.exp[hab] = 0; G.subiu = [k, hab]; } } G.diaristas = +(G.diaristas - (o.dia || 0)).toFixed(2); pagar(G, o.custo, 'mão de obra'); }

/* ---------- ações ---------- */
const areaZ = {}, TODAS = Z.slice();
/* Z e areaZ são os da partida aberta: numa área real podem faltar partes (sem riacho, sem brejo) */
function usar(E) { const n = {}; for (const z of E.zona) n[z] = (n[z] || 0) + 1; Z.length = 0; for (const z of TODAS) { areaZ[z] = (n[z] || 0) * 4 / 1e4; if (n[z]) Z.push(z); } areaZ.tudo = M.area(E) * 4 / 1e4; return E; }
usar(M.criar({semente: 1}));
const zE = (G, z, f) => { let v = 0, n = 0; for (let c = 0; c < 2500; c++) if (z === 'tudo' ? M.plantavel(G.E, c) : G.E.zona[c] === z) { v += G.E[f][c]; n++; } return v / n; };
const diagPronto = (G, z, k) => !!(G.diag[z] && G.diag[z][k] && !G.diag[z][k].espera);
const DIAG = {
  solo: {n: 'Análise de solo', hab: 'tecnico', dias: .5, mat: 190, ico: 't-trado', t: 'Amostra composta de 0 a 20 cm. O laboratório responde no mês que vem.', faz(G, z) { G.diag[z].solo = {espera: 1, V: Math.round(8 + zE(G, z, 'fert') * 62), pH: +(4.1 + zE(G, z, 'fert') * 1.7).toFixed(1), P: Math.round(1 + zE(G, z, 'fert') * 7), MO: +(.8 + zE(G, z, 'fert') * 3).toFixed(1), fert: zE(G, z, 'fert')}; return 'Amostra a caminho do laboratório.'; }},
  comp: {n: 'Trincheira e penetrômetro', hab: 'tecnico', dias: .5, mat: 0, ico: 't-cavadeira', t: 'Ver se a raiz consegue descer.', faz(G, z) { const c = zE(G, z, 'comp'); G.diag[z].comp = {v: c, cls: c > .6 ? 'alta' : c > .33 ? 'média' : 'baixa'}; return `Compactação ${G.diag[z].comp.cls}.`; }},
  regen: {n: 'Parcelas de regenerantes', hab: 'tecnico', dias: 1, mat: 0, ico: 't-plantula3', t: 'Duas parcelas de 25 x 4 m. Conta toda nativa lenhosa com mais de 50 cm.', faz(G, z) { const ps = sorteia(G, z, 2); let n = 0, cap = 0; const esp = {}; for (const p of ps) { n += p.regen; cap += p.capim / 2; for (const s in p.esp) esp[s] = (esp[s] || 0) + p.esp[s]; } G.diag[z].regen = {ha: Math.round(n / 200 * 1e4), esp: Object.keys(esp).length, capim: cap, ps: ps.map(p => ({x: p.x, y: p.y, w: p.w, h: p.h}))}; return `${G.diag[z].regen.ha.toLocaleString('pt-BR')} regenerantes por hectare, de ${G.diag[z].regen.esp} espécies.`; }},
  agua: {n: 'Água no inverno', hab: 'tecnico', dias: .5, mat: 0, ico: 't-balde', t: 'Cor do solo no trado e conversa com quem mora ali há quarenta invernos.', faz(G, z) { G.diag[z].agua = {cls: z === 'brejo' ? 'encharca' : z === 'margem' ? 'enche às vezes' : 'drena bem'}; if (G.E.real) return z === 'brejo' ? 'O relevo indica que a água para aqui. No jogo, encharca nos meses de chuva.' : z === 'margem' ? 'Perto do córrego. No jogo, em ano de muita chuva a água sai do leito.' : 'A água escorre ou infiltra. Não empoça.'; return z === 'brejo' ? '“De junho a agosto aí é lama até o joelho”, diz Dona Nininha. O trado confirma: solo cinza a 30 cm.' : z === 'margem' ? 'Em ano de muita chuva o riacho sai do leito e fica uns dias.' : 'A água escorre ou infiltra. Não empoça.'; }}
};
const paisagemReal = E => { const T = E.real, d = T.zona.reduce((a, z, c) => z === 'fora' ? a : Math.min(a, T.dm[c]), 1e9); return `${Math.round(T.mata1km * 100)}% da vizinhança é mata. A mais próxima está ${d < 12 ? 'encostada neste hectare' : 'a uns ' + Math.round(d / 10) * 10 + ' m'}.`; };
const GERAL = {
  formiga: {n: 'Caçar formigueiro', hab: 'formiga', dias: 1.5, ico: 't-formigueiro', t: 'Andar a área toda atrás de terra solta e carreiro.', faz(G) { let n = 0; for (const f of G.E.ninhos) if (M.rng(G.E) < .93) { f.visto = 1; n++; } G.geral.formiga = G.E.t || 1; return n === 1 ? 'Um formigueiro de saúva marcado no mapa.' : `${n} formigueiros de saúva marcados no mapa.`; }},
  paisagem: {n: 'Imagem de satélite', hab: 'tecnico', dias: .5, ico: 't-quadro', t: 'O que existe em volta e a que distância.', faz(G) { G.geral.paisagem = 1; if (G.E.real) return paisagemReal(G.E); return 'Há mata nativa encostada no lado de cima. Sementes e bichos têm de onde vir.'; }},
  historico: {n: 'Conversa com o sitiante', hab: 'tecnico', dias: .5, ico: 't-chapeu', t: 'O que já aconteceu nessa terra.', faz(G) { G.geral.historico = 1; if (G.E.real) return 'O jogo não sabe a história deste lugar. No campo, pergunte: há quanto tempo é pasto, se pega fogo e onde alaga.'; return 'Pasto há uns trinta anos, gado solto, e o fogo do canavial vizinho já pulou o aceiro duas vezes.'; }}
};
/* quem quiser mostrar o serviço no mapa (turma.js) recebe aqui o que foi feito, por quem e como estava antes */
const foto = G => API.ouvinte ? {cap: G.E.cap.slice(), prox: G.E.prox, pol: G.E.poleiros.length, vistos: G.E.ninhos.filter(n => n.visto), vistosPos: G.E.ninhos.filter(n => n.visto).map(n => [n.x, n.y]), exoticas: G.E.arv.filter(t => SP[t.sp].exotica).map(t => ({x: t.x, y: t.y}))} : null;
const avisa = s => { if (API.ouvinte) API.ouvinte(s); };
const conta = (G, z, f) => { let n = 0; for (const t of G.E.arv) if (f(t) && (z === 'tudo' || G.E.zona[M.cel(t.x, t.y)] === z)) n++; return n; };
const ACOES = {
  cercar: {g: 'obra', n: 'Cercar a área', hab: 'obra', dias: () => 9, mat: () => 7600, ico: 't-mourao', t: 'Tira o gado. Sem isso nada vinga.', pode: G => G.E.cerca ? 'Já está cercada.' : '', faz(G) { M.acoes.cercar(G.E); return 'Cerca de pé. O gado ficou do lado de fora.'; }},
  aceiro: {g: 'obra', n: 'Abrir aceiro de 5 m', hab: 'rocada', dias: () => 4, mat: () => 60, ico: 't-enxada', t: 'Faixa limpa contra o fogo do canavial. Vale um ano.', pode: G => G.E.aceiro > 3 ? 'O aceiro ainda está limpo.' : '', faz(G) { G.E.aceiro = 12; return 'Aceiro aberto. Dura uns doze meses.'; }},
  palicada: {g: 'obra', n: 'Paliçada no rasgo de erosão', hab: 'obra', dias: () => 6, mat: () => 450, ico: 't-tora', t: 'Segura a terra e desvia a enxurrada.', pode: G => G.E.palicada ? 'Já foi feita.' : G.E.real ? 'Nenhum rasgo de erosão marcado neste terreno.' : '', faz(G) { G.E.palicada = true; return 'Paliçadas de madeira e canaleta prontas. A enxurrada perdeu força.'; }},
  poleiros: {g: 'obra', n: 'Pôr 8 poleiros', hab: 'obra', dias: () => 1.5, mat: () => 90, ico: 't-estaca', t: 'Pouso para ave largar semente onde ainda não há árvore.', zona: 1, pode: G => G.E.poleiros.length >= 32 ? 'Já há poleiro bastante.' : '', faz(G, z) { M.acoes.poleirar(G.E, z, 8); return 'Oito poleiros de pé.'; }},
  capina: {g: 'capim', n: 'Controlar o capim na área toda', hab: 'rocada', dias: (G, z) => 13 * areaZ[z] * (.45 + .7 * zE(G, z, 'cap')), mat: (G, z) => 160 * areaZ[z], ico: 't-pulverizador', t: 'O mais caro e o que mais funciona: a muda cresce quase o dobro.', zona: 1, faz(G, z, q) { M.acoes.capinaTotal(G.E, z, .55 + .4 * q); return 'Capim controlado na área toda.'; }},
  coroar: {g: 'capim', n: 'Coroar as mudas', hab: 'rocada', dias: (G, z) => conta(G, z, t => t.h < 2.5 && (t.o === 'plantio' || t.h > .3) && !SP[t.sp].exotica) / 190, mat: () => 0, ico: 't-enxada', t: 'Limpa meio metro em volta de cada muda e regenerante. O capim do meio continua puxando água e luz.', zona: 1, faz(G, z, q) { M.acoes.coroar(G.E, z, .5 + .5 * q); return 'Coroas limpas.'; }},
  rocar: {g: 'capim', n: 'Roçar', hab: 'rocada', dias: (G, z) => 4 * areaZ[z], mat: (G, z) => 90 * areaZ[z], ico: 't-rocadeira', t: 'Rápido e barato. Se ninguém coroou antes, a lâmina leva muda junto.', zona: 1, faz(G, z, q) { const n = M.acoes.rocar(G.E, z, .6 + .4 * q, .13 - .1 * q); return n ? `Roçado. A lâmina cortou ${n} plantas que o capim escondia.` : 'Roçado.'; }},
  isca: {g: 'praga', n: 'Isca nos formigueiros marcados', hab: 'formiga', dias: G => .4 + .35 * G.E.ninhos.filter(n => n.visto).length, mat: G => 35 * G.E.ninhos.filter(n => n.visto).length, ico: 't-formigueiro', t: 'Só presta com o chão seco. Chuva desmancha a isca.', pode: G => G.E.ninhos.some(n => n.visto) ? '' : 'Nenhum formigueiro marcado. Procure primeiro.', faz(G, z, q) { const molhado = G.E.chuva > 110; const n = M.acoes.isca(G.E, molhado ? .2 : .6 + .3 * q, false); return molhado ? 'Choveu e a isca virou papa. Quase nada adiantou.' : `Isca posta em ${n} ${n === 1 ? 'formigueiro' : 'formigueiros'}.`; }},
  invasora: {g: 'praga', n: 'Arrancar leucena', hab: 'rocada', dias: G => 1 + conta(G, 'tudo', t => SP[t.sp].exotica) / 40, mat: () => 30, ico: 't-tesoura', t: 'Exótica que toma a borda e abafa o resto.', pode: G => conta(G, 'tudo', t => SP[t.sp].exotica) ? '' : 'Não há leucena na área.', faz(G) { return `${M.acoes.invasora(G.E)} leucenas arrancadas.`; }},
  cobertura: {g: 'solo', n: 'Adubar em cobertura', hab: 'plantio', dias: (G, z) => conta(G, z, t => t.o === 'plantio' && t.h < 3) / 350, mat: (G, z) => conta(G, z, t => t.o === 'plantio' && t.h < 3) * .45, ico: 't-npk', t: 'Só vale onde a análise mostrou solo pobre. Árvore de crescimento lento quase não responde.', zona: 1, pode: (G, z) => z === 'tudo' ? 'Escolha uma parte da área.' : !diagPronto(G, z, 'solo') ? 'Sem análise de solo não dá para acertar a dose.' : '', faz(G, z) { const n = M.acoes.adubar(G.E, z, .9); return `${n} plantas adubadas.`; }},
  subsolar: {g: 'solo', n: 'Subsolar', hab: 'tecnico', dias: () => .5, mat: (G, z) => 900 * areaZ[z] + 250, ico: 't-carrinho', t: 'Trator com haste rompe a camada dura. Faça antes de plantar.', zona: 1, pode: (G, z) => z === 'tudo' ? 'Escolha uma parte da área.' : z === 'brejo' ? 'Trator atola no brejo, e ali é nascente.' : conta(G, z, t => t.o === 'plantio') ? 'Já tem muda plantada aí.' : '', faz(G, z) { M.acoes.subsolar(G.E, z); return 'Camada dura rompida.'; }}
};
function orcarAcao(G, id, z) { const a = ACOES[id] || GERAL[id]; z = a.zona ? (z || 'tudo') : 'tudo'; const nao = a.pode ? a.pode(G, z) : ''; const dias = typeof a.dias === 'function' ? a.dias(G, z) : a.dias, mat = Math.round(a.mat ? (typeof a.mat === 'function' ? a.mat(G, z) : a.mat) : 0); const o = orcar(G, a.hab, dias); return {nao: nao || (!o.ok ? `Faltam ${o.falta} dias de gente para isso neste mês.` : ''), dias, mat, mo: o.custo, total: o.custo + mat, o}; }
const zonasDe = z => !z || z === 'tudo' ? Z : [z];
function anota(G, id, z) { const C = G.cuid = G.cuid || {}; if (['capina', 'coroar', 'rocar'].includes(id)) for (const k of zonasDe(z)) { C['cap_' + k] = G.E.t; if (id !== 'rocar') C['cor_' + k] = G.E.t; } if (id === 'formiga') C.cacou = G.E.t; if (id === 'isca') { C.isca = G.E.t; C.molhou = G.E.chuva > 110 ? 1 : 0; } }
function agir(G, id, z) { const a = ACOES[id] || GERAL[id], b = orcarAcao(G, id, z); if (b.nao) return {ok: 0, t: b.nao}; if (b.total > G.din) return {ok: 0, t: 'Não há dinheiro em caixa para isso.'}; trabalhar(G, a.hab, b.o); if (b.mat) pagar(G, b.mat, a.g === 'obra' ? 'obras' : 'insumos'); anota(G, id, a.zona ? z || 'tudo' : 'tudo'); const antes = foto(G), t = a.faz(G, a.zona ? (z || 'tudo') : 'tudo', b.o.q); G.hist.push([G.E.t, a.n, z || '']); M.luz(G.E); avisa({tipo: id, z: a.zona ? z || 'tudo' : 'tudo', uso: b.o.uso, dia: b.o.dia, antes, t}); return {ok: 1, t}; }
/* ---------- testes no ponto escolhido ----------
   O jogador aponta no chão. Cada ponto mede só o que está ali; o resultado da parte é a média dos pontos.
   No mesmo mês, mais um ponto de solo na mesma parte entra no mesmo balde: é a amostra composta, e o laboratório cobra uma vez. */
const MAIS = {solo: .1, comp: .25, regen: .5, agua: .25};
const custoTeste = (G, z, k) => { const l = (G.pontos || []).filter(p => p.z === z && p.k === k), junto = l.some(p => p.t === G.E.t); return {dias: junto || k === 'regen' ? MAIS[k] : DIAG[k].dias, mat: junto ? 0 : DIAG[k].mat, n: l.length}; };
const emVolta = (G, x, y, f) => { let v = 0, n = 0; for (let j = -2; j < 3; j++) for (let i = -2; i < 3; i++) { const X = x + i * 2, Y = y + j * 2; if (X < 0 || Y < 0 || X >= 100 || Y >= 100) continue; const c = M.cel(X, Y); if (!M.plantavel(G.E, c)) continue; v += G.E[f][c]; n++; } return n ? v / n : 0; };
const laudo = f => ({V: Math.round(8 + f * 62), pH: +(4.1 + f * 1.7).toFixed(1), P: Math.round(1 + f * 7), MO: +(.8 + f * 3).toFixed(1), fert: f});
const clsComp = c => c > .6 ? 'alta' : c > .33 ? 'média' : 'baixa';
function juntaPontos(G, z, k) { const l = (G.pontos || []).filter(p => p.z === z && p.k === k && (k !== 'solo' || p.pronto)), D = G.diag[z]; if (!l.length) return; const med = f => l.reduce((a, p) => a + p[f], 0) / l.length;
  if (k === 'solo') D.solo = Object.assign(laudo(med('v')), {espera: 0, n: l.length, min: Math.min(...l.map(p => p.v)), max: Math.max(...l.map(p => p.v))});
  if (k === 'comp') D.comp = {v: med('v'), cls: clsComp(med('v')), n: l.length};
  if (k === 'regen') { const e = {}; for (const p of l) for (const s of p.esp) e[s] = 1; D.regen = {ha: Math.round(med('v') * 100), esp: Object.keys(e).length, capim: med('cap'), n: l.length, ps: l.map(p => p.par)}; }
  if (k === 'agua') { DIAG.agua.faz(G, z); D.agua.n = l.length; } }
function noPonto(G, z, k, x, y) { const c = M.cel(x, y), so = M.soloEm(G.E, c), p = {k, z, x: +x.toFixed(1), y: +y.toFixed(1), t: G.E.t, so: so.k}; G.pontos = G.pontos || []; let t;
  if (k === 'solo') { p.v = emVolta(G, x, y, 'fert'); p.pronto = 0; if (!G.diag[z].solo) G.diag[z].solo = {espera: 1}; t = `${so.n} aqui. A amostra vai para o laboratório e volta no mês que vem.`; }
  if (k === 'comp') { p.v = emVolta(G, x, y, 'comp'); t = `${so.n}. Compactação ${clsComp(p.v)}${p.v > .6 ? ': a raiz para nos 15 cm' : ''}.`; }
  if (k === 'regen') { const q = M.parcela(G.E, x, y, x > 14 && x < 86); p.v = q.regen; p.cap = q.capim; p.esp = Object.keys(q.esp); p.par = {x: q.x, y: q.y, w: q.w, h: q.h}; t = `${q.regen} ${q.regen === 1 ? 'plantinha nativa' : 'plantinhas nativas'} nesta faixa de 100 m². Dá ${(q.regen * 100).toLocaleString('pt-BR')} por hectare.`; }
  if (k === 'agua') t = DIAG.agua.faz(G, z) + (so.k === 'areia' || so.k === 'cascalho' ? ` Neste ponto é ${so.n.toLowerCase()}: a água some depressa.` : '');
  G.pontos.push(p); if (k !== 'solo') juntaPontos(G, z, k); return t; }
function diagnosticar(G, z, k, pt) { const d = DIAG[k], cu = pt ? custoTeste(G, z, k) : d, o = orcar(G, 'tecnico', cu.dias); if (!o.ok) return {ok: 0, t: 'Os dias de técnico deste mês acabaram. Passe o mês ou chame mais alguém.'}; if (o.custo + cu.mat > G.din) return {ok: 0, t: 'Não há dinheiro em caixa.'}; trabalhar(G, 'tecnico', o); if (cu.mat) pagar(G, cu.mat, 'diagnóstico'); const t = pt ? noPonto(G, z, k, pt.x, pt.y) : d.faz(G, z); avisa({tipo: k, z, uso: o.uso, dia: 0, pt, t}); return {ok: 1, t}; }

/* ---------- sementes e lotes ---------- */
function coletar(G, sp, modo) { const dias = modo === 'longe' ? 4 : 1.5, o = orcar(G, 'semente', dias); if (!SP[sp].fr.includes(G.E.mes)) return {ok: 0, t: `${SP[sp].n} não está com fruto agora.`}; if (!o.ok) return {ok: 0, t: 'Falta gente com tempo para coletar neste mês.'}; if (o.custo > G.din) return {ok: 0, t: 'Não há dinheiro em caixa.'}; trabalhar(G, 'semente', o); const mat = modo === 'longe' ? Math.round(9 + 7 * o.q) : 3, n = Math.round((SP[sp].sg ? 420 : 900) * (modo === 'longe' ? 1.3 : .8) * (.7 + .4 * o.q)); G.sem.push({sp, n, mat, t: G.E.t, de: 'coleta'}); return {ok: 1, t: `${n} sementes de ${SP[sp].n.toLowerCase()}, de ${mat} árvores.`}; }
function comprarSemente(G, sp, n) { const c = Math.round(n * VIV[sp].p + 25); if (c > G.din) return {ok: 0, t: 'Não há dinheiro em caixa.'}; pagar(G, c, 'sementes'); G.ped.push({tipo: 'sem', sp, n, em: G.E.t + 1}); return {ok: 1, t: 'Pedido feito. Chega no mês que vem.'}; }
const germSem = (G, s) => { const v = VIV[s.sp], id = G.E.t - s.t; return v.g * (id <= v.val ? 1 : cl(1 - (id - v.val) * .35, 0, 1)); };
function custoLote(l) { const R = REC[l.rec], S = SUB[l.sub]; return l.n * (R.c + R.L * S.c + R.L * ADV[l.ad].c); }
function semear(G, i, op) { const s = G.sem[i]; if (!s) return {ok: 0, t: 'Sem semente.'}; const n = Math.min(op.n, s.n); if (n < 10) return {ok: 0, t: 'Pouca semente.'}; if (G.lotes.filter(l => !l.comprada || l.n > 0).length >= G.canteiros) return {ok: 0, t: 'Todos os canteiros estão ocupados.'};
  const v = VIV[s.sp], certo = !v.t || op.trat === v.t, g = germSem(G, s) * (certo ? 1 : v.sem); const nm = Math.round(n * g), l = lote(G, {sp: s.sp, n: nm, rec: op.rec, sub: op.sub, ad: op.ad, sombra: op.sombra, trat: op.trat, mat: s.mat, semeadas: n, certo});
  const mat = Math.round(custoLote(Object.assign({}, l, {n: Math.round(n * .95)}))), dias = n / 1000 * REC[op.rec].dia + (op.trat !== 'nada' ? .3 : 0), o = orcar(G, 'viveiro', dias); if (!o.ok) return {ok: 0, t: 'Falta gente no viveiro neste mês.'}; if (mat + o.custo > G.din) return {ok: 0, t: 'Não há dinheiro em caixa.'};
  trabalhar(G, 'viveiro', o); pagar(G, mat, 'viveiro'); G.custoMuda += mat + o.custo; l.oq = o.q; s.n -= n; if (s.n < 10) G.sem.splice(i, 1); G.lotes.push(l); return {ok: 1, t: `${n} sementes de ${SP[l.sp].n.toLowerCase()} no canteiro.`, l}; }
function comprarMuda(G, f, sp, n) { const F = FORN[f], pr = PRECO[SP[sp].g] * F.k, c = Math.round(n * pr + 120); if (c > G.din) return {ok: 0, t: 'Não há dinheiro em caixa.'}; pagar(G, c, 'mudas compradas'); G.compradas += n; G.ped.push({tipo: 'muda', f, sp, n, em: G.E.t + 1}); return {ok: 1, t: 'Pedido feito. As mudas chegam no mês que vem.'}; }
function rustificar(G, l) { l.rt = l.rt ? 0 : 1; return {ok: 1, t: l.rt ? 'Lote no sol e com menos água. Um mês basta.' : 'Lote de volta à rega normal.'}; }
function mesViveiro(G, ev) { const E = G.E; let tot = 0; for (const l of G.lotes) tot += l.n;
  if (tot) { const dias = tot / 1000 * 1.3 + G.lotes.length * .15, o = orcar(G, 'viveiro', dias); if (o.ok && o.custo <= G.din) { trabalhar(G, 'viveiro', o); G.custoMuda += o.custo; G.semRega = 0; } else { G.semRega = 1; for (const l of G.lotes) l.n = Math.round(l.n * .82); ev.push({k: 'semrega'}); } }
  for (const l of G.lotes) { l.idade++; const v = VIV[l.sp], S = SUB[l.sub], A = ADV[l.ad || 'lenta'], alvo = l.rec === 't50' ? 22 : 30; l.h += alvo / v.m * (l.h > alvo ? .35 : 1) * (.45 + .55 * S.q) * A.vel * (l.sombra === 'sempre' || l.tela ? 1.15 : 1) * (l.rt ? .4 : 1);
    if (l.h >= alvo * .82 && !l.pronta) { l.pronta = 1; ev.push({k: 'pronta', l: l.id}); if (!l.de) G.mudasFeitas += l.n; } if (l.rt && l.idade > 1) { l.rust = 1; } if (l.idade === REC[l.rec].lim) ev.push({k: 'limite', l: l.id}); if (l.idade > REC[l.rec].lim + 4) l.n = Math.round(l.n * .93); if (S.q < .5) l.n = Math.round(l.n * .9); if (l.idade === 2 && l.certo === false) ev.push({k: 'dorm', l: l.id}); }
  G.lotes = G.lotes.filter(l => l.n > 0);
  G.ped = G.ped.filter(p => { if (p.em > E.t) return true; if (p.tipo === 'sem') { G.sem.push({sp: p.sp, n: p.n, mat: 15, t: E.t, de: 'rede'}); ev.push({k: 'chegou', t: `Chegaram ${p.n} sementes de ${SP[p.sp].n.toLowerCase()}.`}); } else { const F = FORN[p.f].lote; G.lotes.push(lote(G, {sp: p.sp, n: p.n, rec: F.rec, sub: F.sub, ad: 'lenta', idade: F.idade, h: F.h, rust: F.rust, mat: F.mat, tela: F.tela || 0, pronta: 1, de: FORN[p.f].n, comprada: 1})); ev.push({k: 'chegou', t: `Chegaram ${p.n} mudas de ${SP[p.sp].n.toLowerCase()}.`}); } return false; });
  G.sem = G.sem.filter(s => germSem(G, s) > .05); }

/* ---------- plano, parecer ---------- */
const METODO = {
  conducao: {n: 'Condução da regeneração', t: 'Cercar, controlar o capim e deixar crescer o que já nasceu. O mais barato.', ico: 't-plantula3'},
  adensa: {n: 'Adensamento', t: 'Plantar só nos vazios, entre as que já nasceram.', ico: 't-muda2', covas: 'adensa'},
  total: {n: 'Plantio total 3 x 2 m', t: '1.667 mudas por hectare. Fecha mais rápido, custa mais.', ico: 't-muda3', covas: 'total'},
  ilhas: {n: 'Ilhas (nucleação)', t: 'Grupos de 13 mudas e o meio por conta dos bichos. Precisa de mata perto e pouco capim.', ico: 't-mata', covas: 'ilhas'},
  muvuca: {n: 'Muvuca de sementes', t: 'Mistura de sementes direto no chão bem limpo, no começo da chuva.', ico: 't-saca'}
};
const PREP = {cova: 'Coveamento', subsolo: 'Subsolagem e cova'};
const ADUBO = {nada: {n: 'Sem adubo', c: 0}, esterco: {n: 'Esterco curtido na cova', c: .9}, analise: {n: 'Fósforo, potássio e calcário pela análise', c: 1.35}, olho: {n: 'Adubo e calcário no olho', c: 1.2}};
function nCovas(G, z) { const m = METODO[G.plano[z].metodo]; if (!m || !m.covas) return 0; const E = G.E, s = E.sem, c = M.covas(E, z, m.covas).length; E.sem = s; return c; }
function planoCusto(G) { let mudas = 0, c = 0; for (const z of Z) { const n = nCovas(G, z), p = G.plano[z]; mudas += n; c += n * (2.6 + 1.9 + ADUBO[p.adubo].c) + (p.prep === 'subsolo' ? 900 * areaZ[z] + 250 : 0) + (p.metodo === 'muvuca' ? 2600 * areaZ[z] : 0) + 13500 * areaZ[z] * (p.metodo === 'conducao' ? .8 : 1); } const o = G.obras; c += (o.cerca && !G.E.cerca ? 8900 : 0) + (o.aceiro ? 1900 : 0) + (o.palicada ? 1300 : 0) + (o.poleiros ? 300 : 0); return {mudas, custo: Math.round(c / 100) * 100}; }
const especiesPlano = G => { const s = new Set(); for (const z of Z) if (G.plano[z].metodo !== 'conducao') for (const k of G.plano[z].mix) s.add(k); return s; };
function avisos(G, z, sp) { // só fala do que foi diagnosticado
  const s = SP[sp], D = G.diag[z], a = [];
  if (!diagPronto(G, z, 'agua')) a.push(['?', 'Água no inverno: não avaliada']); else if (D.agua.cls === 'encharca') a.push(s.enc >= 1.5 ? ['bom', 'Aguenta chão encharcado'] : s.enc >= 1 ? ['meio', 'Aguenta pouco tempo de encharcamento'] : ['ruim', 'Não aguenta: a raiz apodrece no inverno']); else if (D.agua.cls === 'enche às vezes' && s.enc < 1) a.push(['meio', 'Sofre se o riacho sair do leito']); else if (z === 'encosta' && s.seca < 1) a.push(['ruim', 'Sente a seca na encosta']);
  if (diagPronto(G, z, 'solo') && D.solo.fert < .35 && s.g === 'P' && !s.fixa) a.push(['meio', 'Solo pobre: responde bem a fósforo']); if (!diagPronto(G, z, 'solo')) a.push(['?', 'Solo: não avaliado']);
  if (s.broca) a.push(['meio', 'A pleno sol a broca quebra a ponta. Melhor entrar depois, na meia-sombra']); if (s.ferrugem) a.push(['meio', 'Pode pegar ferrugem']); return a; }
function parecer(G) { const ex = [], rc = [];
  if (G.E.gado && !G.obras.cerca) ex.push('O gado continua na área e o projeto não prevê cerca.');
  for (const z of Z) { const p = G.plano[z], D = G.diag[z], n = DA[z]; const falta = ['solo', 'comp', 'regen', 'agua'].filter(k => !D[k]);
    if (falta.length > 2) ex.push(`Falta caracterizar ${n}: ${falta.map(k => ({solo: 'solo', comp: 'compactação', regen: 'regenerantes', agua: 'regime de água'})[k]).join(', ')}.`); else if (falta.length) rc.push(`${ZONAS[z].n}: ${falta.map(k => ({solo: 'análise de solo', comp: 'compactação', regen: 'regenerantes', agua: 'água no inverno'})[k]).join(' e ')} ficou sem avaliar.`);
    if (!p.metodo) ex.push(`Falta escolher o método ${NA[z]}.`); else { if (p.metodo !== 'conducao' && p.mix.length < 3) ex.push(`Escolha ao menos três espécies para ${n}.`);
      if (z === 'brejo' && p.metodo !== 'conducao' && p.mix.some(s => SP[s].enc < 1)) ex.push(`${p.mix.filter(s => SP[s].enc < 1).map(s => SP[s].n).join(', ')}: espécie de terra seca não serve para nascente.`);
      if (D.regen && p.metodo === 'conducao' && D.regen.ha < 800) ex.push(`Condução ${NA[z]} não se sustenta com ${D.regen.ha} regenerantes por hectare.`); if (D.regen && p.metodo === 'total' && D.regen.ha > 1800) rc.push(`${ZONAS[z].n} já tem ${D.regen.ha.toLocaleString('pt-BR')} regenerantes por hectare. Plantio total ali é gasto à toa.`); if (p.metodo === 'ilhas' && !G.geral.paisagem) rc.push('Ilhas dependem de mata perto. A paisagem não foi avaliada.'); const pio = p.mix.filter(s => SP[s].g === 'P').length; if (p.metodo === 'total' && pio < 2) rc.push(`${ZONAS[z].n}: poucas espécies de copa rápida. O capim vai demorar a perder a luz.`); } }
  if (especiesPlano(G).size < 10) ex.push(`O conjunto tem ${especiesPlano(G).size} espécies. O analista pede ao menos 10 nativas da região.`);
  if (!G.obras.palicada && !G.E.real) rc.push('O rasgo de erosão da encosta não tem obra prevista.'); if (!G.obras.aceiro) rc.push(G.E.real ? 'Nenhum aceiro previsto contra o fogo da vizinhança.' : 'Há canavial ao lado e nenhum aceiro previsto.'); return {ex, rc}; }
function enviar(G) { G.envio = G.E.t + (G.tentou ? 1 : 2); G.tentou = (G.tentou || 0) + 1; G.fase = 'analise'; G.planejadas = Z.reduce((a, z) => a + nCovas(G, z), 0); return {ok: 1, t: 'Projeto protocolado. O órgão ambiental responde em até dois meses.'}; }

/* ---------- plantio ---------- */
function vagas(G, z) { const m = METODO[G.plano[z].metodo]; if (!m || !m.covas) return []; const s = G.E.sem; G.E.sem = 777 + z.length; const c = M.covas(G.E, z, m.covas); G.E.sem = s; return c; }
function orcarPlantio(G, z, esc, op) { let n = 0, dias = 0; for (const id in esc) { const l = G.lotes.find(a => a.id == id); if (!l) continue; const k = Math.min(esc[id], l.n); n += k; dias += k / (l.rec === 'saco' ? 75 : 150); } const c = zE(G, z, 'comp'); dias += n / 140 * (1 + c * .6); const mat = Math.round(n * (ADUBO[op.adubo].c + (op.hidrogel ? .35 : 0))); const o = orcar(G, 'plantio', dias); return {n, dias, mat, mo: o.custo, total: mat + o.custo, o, nao: !o.ok ? `Faltam ${o.falta} dias de gente. Plante menos ou chame mais alguém.` : ''}; }
function plantar(G, z, esc, op) { op = op || {adubo: 'nada'}; const v = vagas(G, z), b = orcarPlantio(G, z, esc, op); if (!b.n) return {ok: 0, t: 'Escolha as mudas.'}; if (b.n > v.length) return {ok: 0, t: `Só há ${v.length} covas livres aqui.`}; if (b.nao) return {ok: 0, t: b.nao}; if (b.total > G.din) return {ok: 0, t: 'Não há dinheiro em caixa.'};
  if (op.adubo === 'analise' && !diagPronto(G, z, 'solo')) return {ok: 0, t: 'Sem análise de solo não há dose certa.'}; trabalhar(G, 'plantio', b.o); if (b.mat) pagar(G, b.mat, 'insumos');
  const l2 = []; const E = G.E; for (const id in esc) { const l = G.lotes.find(a => a.id == id); if (!l) continue; const k = Math.min(esc[id], l.n), q = qualidade(l); for (let i = 0; i < k; i++) l2.push({sp: l.sp, h: cl(l.h / 100 * (.8 + M.rng(E) * .4), .15, .9), qs: cl(q.s * (.86 + .14 * b.o.q), .3, 1), qg: q.g, lote: l.id}); l.n -= k; G.passado = G.passado || {}; G.passado[l.id] = {q: q.q.map(a => [a.k, a.s]), sp: l.sp, rec: l.rec, de: l.de, mat: l.mat, t0: E.t - l.idade, sub: l.sub, ag: diagPronto(G, z, 'agua') ? 1 : 0}; }
  for (let i = l2.length - 1; i > 0; i--) { const j = M.rng(E) * (i + 1) | 0; [l2[i], l2[j]] = [l2[j], l2[i]]; } // mistura as espécies no terreno
  const passo = v.length / l2.length; l2.forEach((m, i) => { const c = v[Math.floor(i * passo)]; m.x = c.x; m.y = c.y; let a = 0; if (op.adubo === 'esterco') a = .55; if (op.adubo === 'analise') a = 1; if (op.adubo === 'olho') { const r = M.rng(E); a = r < .3 ? -.6 : r < .6 ? .3 : .8; } m.ad = a; m.adm = a ? 18 : 0; m.hg = op.hidrogel ? 5 : 0; });
  const prox = E.prox; M.plantar(E, l2); avisa({tipo: 'plantar', z, uso: b.o.uso, dia: b.o.dia, antes: {prox}, n: l2.length}); G.lotes = G.lotes.filter(l => l.n > 0); if (!G.plantio0) { G.plantio0 = E.t; } G.plantadas += l2.length; G.hist.push([E.t, 'Plantio de ' + l2.length, z]); if (G.fase === 'aprov') G.fase = 'campo'; return {ok: 1, t: `${l2.length} mudas na terra.`, n: l2.length}; }
function muvuca(G, z) { const p = G.plano[z], custo = Math.round(2100 * areaZ[z]), o = orcar(G, 'plantio', 5 * areaZ[z] + .5); if (G.E.chuva < 70 && G.E.mes > 8) return {ok: 0, t: 'Semente no chão seco vira comida de formiga. Espere a chuva.'}; if (!o.ok) return {ok: 0, t: 'Falta gente neste mês.'}; if (custo + o.custo > G.din) return {ok: 0, t: 'Não há dinheiro em caixa.'}; trabalhar(G, 'plantio', o); pagar(G, custo, 'sementes'); const prox = G.E.prox, n = M.semear(G.E, z, p.mix, .75); avisa({tipo: 'muvuca', z, uso: o.uso, dia: o.dia, antes: {prox}}); if (!G.plantio0) G.plantio0 = G.E.t; p.semeou = G.E.t; if (G.fase === 'aprov') G.fase = 'campo'; return {ok: 1, t: `Muvuca lançada. Perto de ${n} plantas nasceram.`}; }

/* ---------- monitoramento ---------- */
const foraDa = (E, p) => { let f = 0; for (let i = 0; i < 25; i++) if (!M.plantavel(E, M.cel(p.x + (i + .5) / 25 * p.w, p.y + (i + .5) / 25 * p.h))) f++; return f / 25; }; // quanto da parcela cai em chão que não é de plantio
function sorteia(G, z, n, bonita) { const E = G.E, r = []; let tent = 0; for (let i = 0; i < n; i++) { let b = null; for (let k = 0; k < (bonita ? 14 : 1); k++) { let x, y, q = 0; do { x = 4 + M.rng(E) * 92; y = 4 + M.rng(E) * 92; q++; } while ((z && z !== 'tudo' ? E.zona[M.cel(x, y)] !== z : !M.plantavel(E, M.cel(x, y))) && q < 200); const s = E.sem; let p = M.parcela(E, x, y, M.rng(E) < .5); if (E.real && foraDa(E, p) > .2) { const v = M.parcela(E, x, y, p.w < p.h); if (foraDa(E, v) < foraDa(E, p)) p = v; if (foraDa(E, p) > .2 && tent++ < 60) { k--; continue; } } p.nota = p.cob - p.capim + p.regen / 40; if (!b || p.nota > b.nota) b = p; } r.push(b); } return r; }
const MARCOS = [12, 24, 36, 60], PARCELA = {12: .15, 24: .1, 36: .1, 60: .15};
/* cada projeto (projetos.js) pode ter os seus meses de relatório e as suas parcelas; sem projeto, valem os de sempre */
const marcos = G => G.proj && G.proj.marcos || MARCOS, parcela = (G, m) => (G.proj && G.proj.parcela || PARCELA)[m] || 0;
const idade = G => G.plantio0 ? G.E.t - G.plantio0 : 0;
const marcoAberto = G => { const i = idade(G); return marcos(G).find(m => !G.entregues[m] && i >= m - 1 && i <= m + 5) || 0; };
function monitorar(G, n, modo) { const o = orcar(G, 'tecnico', n * .5); if (!o.ok) return {ok: 0, t: 'Faltam dias de técnico neste mês.'}; if (o.custo > G.din) return {ok: 0, t: 'Não há dinheiro em caixa.'}; trabalhar(G, 'tecnico', o); const ps = sorteia(G, 'tudo', n, modo === 'bonita'); const r = resumo(ps); r.modo = modo; r.t = G.E.t; r.ps = ps.map(p => ({x: p.x, y: p.y, w: p.w, h: p.h, regen: p.regen, cob: p.cob})); r.vivas = G.plantadas ? conta(G, 'tudo', t => t.o === 'plantio') / G.plantadas : 0; G.moni.push(r); avisa({tipo: 'medir', z: 'tudo', uso: o.uso, dia: 0, ps: r.ps}); return {ok: 1, t: `${n} parcelas medidas.`, r}; }
function resumo(ps) { const n = ps.length, esp = {}, v = ps.map(p => p.regen / (p.w * p.h) * 1e4), med = v.reduce((a, b) => a + b, 0) / n; for (const p of ps) for (const s in p.esp) esp[s] = 1; const dp = Math.sqrt(v.reduce((a, b) => a + (b - med) ** 2, 0) / Math.max(1, n - 1)); return {n, cob: ps.reduce((a, p) => a + p.cob, 0) / n, capim: ps.reduce((a, p) => a + p.capim, 0) / n, regen: Math.round(med), erro: Math.round(1.96 * dp / Math.sqrt(n)), esp: Object.keys(esp).length, inv: ps.reduce((a, p) => a + p.inv, 0)}; }
// régua paulista, SMA 32/2014 [D]; vale em SP, aqui é referência. 12 e 24 meses são critério do jogo [N, C37, C46]
const REGUA = {36: {cob: [.15, .8], regen: [0, 200], esp: [0, 3]}, 60: {cob: [.3, .8], regen: [200, 1000], esp: [3, 10]}, 120: {cob: [.5, .8], regen: [1000, 2000], esp: [10, 20]}, 180: {cob: [.7, .8], regen: [2000, 2500], esp: [20, 25]}, 240: {cob: [.8, .8], regen: [3000, 3000], esp: [30, 30]}};
// entre dois marcos da tabela, o valor do meio do caminho [N]
const regua = m => { if (REGUA[m]) return REGUA[m]; const k = Object.keys(REGUA).map(Number), a = k.filter(q => q < m).pop() || k[0], b = k.find(q => q > m) || k[k.length - 1], u = a === b ? 0 : (m - a) / (b - a), o = {}; for (const c of ['cob', 'regen', 'esp']) o[c] = REGUA[a][c].map((v, i) => { const w = v + (REGUA[b][c][i] - v) * u; return c === 'cob' ? +w.toFixed(2) : Math.round(w); }); return o; };
const nivel = (v, [a, b]) => v >= b ? 2 : v >= a ? 1 : 0;
function avaliar(marco, r) { if (marco <= 24) return [['Mudas vivas', r.vivas, nivel(r.vivas, [.6, .8]), 'pct'], ['Capim', r.capim, r.capim <= .35 ? 2 : r.capim <= .6 ? 1 : 0, 'pct'], ['Copa cobrindo o chão', r.cob, marco === 12 ? nivel(r.cob, [.05, .12]) : nivel(r.cob, [.15, .35]), 'pct']]; const g = regua(marco); return [['Copa cobrindo o chão', r.cob, nivel(r.cob, g.cob), 'pct'], ['Regenerantes por hectare', r.regen, nivel(r.regen, g.regen), 'n'], ['Espécies nascendo sozinhas', r.esp, nivel(r.esp, g.esp), 'n']]; }
function relatorio(G, marco) { const r = G.moni[G.moni.length - 1]; if (!r || G.E.t - r.t > 2) return {ok: 0, t: 'Meça as parcelas primeiro. O relatório precisa de dado novo.'}; const a = avaliar(marco, r); let pior = Math.min(...a.map(x => x[2])), med = a.reduce((s, x) => s + x[2], 0) / a.length, pega = 0;
  if (r.modo === 'bonita' && M.rng(G.E) < .6) { pega = 1; G.rep = cl(G.rep - 18, 0, 100); } const f = pega ? 0 : med >= 1.99 ? 1 : pior === 0 ? (med >= 1.3 ? .35 : .15) : med >= 1.6 ? .8 : .55; const val = Math.round(G.valor * parcela(G, marco) * f); if (!pega) { G.din += val; G.pago += val; G.rep = cl(G.rep + (f === 1 ? 10 : f > .5 ? 4 : -6), 0, 100); G.entregues[marco] = {f, val, t: G.E.t, a: a.map(x => [x[0], x[1], x[2], x[3]])}; } return {ok: 1, a, f, val, pega, r}; }

/* ---------- mudas do plano: quanto pede e quanto já tem ---------- */
function preciso(G) { const c = {}; for (const z of Z) { const p = G.plano[z]; if (!p.metodo || !METODO[p.metodo].covas || !p.mix.length) continue; const n = G.fase === 'campo' ? vagas(G, z).length : nCovas(G, z); for (const s of p.mix) c[s] = (c[s] || 0) + n / p.mix.length; } return c; }
const tenho = (G, s) => G.lotes.filter(l => l.sp === s).reduce((a, l) => a + l.n, 0) + G.ped.filter(p => p.tipo === 'muda' && p.sp === s).reduce((a, p) => a + p.n, 0);
function falta(G) { const p = preciso(G), f = {}; for (const s in p) { const v = VIV[s], sem = G.sem.filter(a => a.sp === s).reduce((a, x) => a + x.n * germSem(G, x), 0) + G.ped.filter(a => a.tipo === 'sem' && a.sp === s).reduce((a, x) => a + x.n * v.g, 0), d = Math.ceil(p[s] * 1.1 - tenho(G, s) - sem); if (d > 8) f[s] = d; } return f; }
/* escolhe os lotes prontos do plano para uma parte da área, dividindo entre as espécies */
function escolher(G, z, so) { const v = vagas(G, z).length, mix = G.plano[z].mix, alvo = Math.ceil(v / Math.max(1, mix.length)), esc = {}; let rest = v; const ls = G.lotes.filter(l => mix.includes(l.sp) && l.pronta && (!so || so.includes(l.id))); for (let volta = 0; volta < 2; volta++) for (const l of ls) { const j = ls.filter(a => a.sp === l.sp).reduce((a, b) => a + (esc[b.id] || 0), 0), n = Math.max(0, Math.min(l.n - (esc[l.id] || 0), volta ? rest : alvo - j, rest)); if (n) { esc[l.id] = (esc[l.id] || 0) + n; rest -= n; } } return {esc, n: v - rest, vagas: v}; }
function repicar(G, l) { const mat = Math.round(l.n * (REC.saco.c + 1.5 * SUB.mistura.c)), o = orcar(G, 'viveiro', l.n / 1000 * 6); return {custo: mat + o.custo, ok: o.ok, faz() { trabalhar(G, 'viveiro', o); pagar(G, mat, 'viveiro'); l.rec = 'saco'; l.sub = 'mistura'; l.n = Math.round(l.n * .92); return {ok: 1, t: `${l.n} mudas de ${SP[l.sp].n.toLowerCase()} em saquinho novo.`}; }}; }

/* ---------- cada morte com a decisão que mais pesou ----------
   Devolve "código|mês da decisão|valor". Sem culpa clara, 'azar' ou 'natural': nem tudo é erro de quem joga. */
const mesDe = t => [(8 + t) % 12 + 1, 1 + Math.floor((8 + t) / 12)];
function decisao(G, t) { const E = G.E, C = G.cuid || {}, z = E.zona[M.cel(t.x, t.y)], s = SP[t.sp], pl = E.t - t.m, L = G.passado && G.passado[t.lote], cap = C['cap_' + z];
  const molhada = () => s.enc < 1 && z === 'brejo' || s.enc < 1 && z === 'margem' || s.enc < 1.5 && z === 'brejo';
  switch (t.causa) {
    case 'encharcou': case 'raizpodre': return molhada() ? (L && !L.ag ? 'semagua|' + pl : 'lugar|' + pl) : 'inverno|' + E.t;
    case 'capim': return cap == null || cap < pl - 2 ? `semcapina|${pl}|0` : E.t - cap > 3 ? `semcapina|${cap}|${E.t - cap}` : 'teimoso|' + E.t;
    case 'formiga': return C.cacou == null ? 'semcaca|' + pl : C.isca == null || C.isca < C.cacou && E.t - C.cacou > 1 ? 'semisca|' + C.cacou : C.molhou && E.t - C.isca < 7 ? 'iscamolhada|' + C.isca : E.t - Math.max(C.isca, C.cacou) > 8 ? `iscavelha|${C.isca}|${E.t - C.isca}` : 'azar|' + E.t;
    case 'gado': return 'semcerca|' + pl; case 'foice': return 'semcoroa|' + E.t; case 'calcario': return 'olho|' + pl;
    case 'enxurrada': return E.palicada ? 'azar|' + E.t : 'sempalicada|' + pl; case 'fogo': return E.aceiro > 0 ? 'fogoforte|' + E.t : 'semaceiro|' + E.t;
    case 'sombra': case 'velhice': return 'natural|' + E.t;
    case 'seca': case 'pegamento': case 'mudaruim': { const o = [], m = mesDe(pl)[0]; for (const [k, v] of L ? L.q : []) o.push(['muda:' + k, 1 / v, k === 'passou' ? pl - 1 : k === 'rustificar' ? pl - 1 : L.t0]); if (t.m < 6 && (m < 4 || m > 7)) o.push(['epoca', 2.4, pl]); if (s.seca < 1 && z === 'encosta') o.push(['seco', 1.5, pl]); if (E.seco < .82) o.push(['anoseco', 1.35, E.t]); o.sort((a, b) => b[1] - a[1]); return o.length && o[0][1] > 1.1 ? o[0][0] + '|' + o[0][2] : t.causa === 'seca' ? 'veranico|' + E.t : 'normal|' + E.t; }
  } return 'acontece|' + E.t; }
function perdas(G, de, ate) { const g = {}, sab = G.sabe || {}; let n = 0, escondidas = 0; for (const [t, causa, por, sp, q] of G.perdas || []) { if (t < de || t > ate) continue; n += q; if (!sab[causa]) { escondidas += q; continue; } const cod = por.split('|')[0], k = causa + '/' + cod, a = g[k] = g[k] || {causa, cod, n: 0, sp: {}, por, max: 0}; a.n += q; a.sp[sp] = (a.sp[sp] || 0) + q; if (q > a.max) { a.max = q; a.por = por; } } return {n, escondidas, grupos: Object.values(g).sort((a, b) => b.n - a.n)}; }
function abrirCovas(G) { const o = orcar(G, 'tecnico', .5); if (!o.ok) return {ok: 0, t: 'Seus dias de campo deste mês acabaram.'}; trabalhar(G, 'tecnico', o); G.sabe = G.sabe || {}; for (const [t, c] of G.perdas || []) if (G.E.t - t < 14) G.sabe[c] = 1; return {ok: 1, t: 'Covas abertas. Agora dá para ver o que matou.'}; }
/* a vida de uma árvore, em ordem: [mês, código, dado] */
function historia(G, t) { const E = G.E, h = [], nasc = (t.v ? E.t : t.quando) - t.m, L = G.passado && G.passado[t.lote]; if (t.o === 'plantio') { if (L) h.push([L.t0, 'viveiro', L]); h.push([nasc, 'plantio']); } else if (t.velha) h.push([0, 'velha']); else h.push([nasc, t.o === 'semeadura' ? 'muvuca' : 'nasceu', t.via]);
  if (t.nc) h.push([t.cort, 'saúva', t.nc]); if (t.qf) h.push([t.qf, 'fogo']); if (t.m2) h.push([t.m2, 'dois']); if (t.fl) h.push([t.fl, 'fruto']); if (t.co) h.push([t.co, 'comeu', t.coq]); if (t.nf) h.push([Math.max(t.fl || 0, t.co || 0), 'filhas', t.nf]); if (!t.v) h.push([t.quando, 'morte', t.causa]); return h.map((a, i) => [a, i]).sort((a, b) => a[0][0] - b[0][0] || a[1] - b[1]).map(a => a[0]); }

/* ---------- virar o mês ---------- */
function mes(G, op) { const E = G.E, ev = M.passo(E, op); mesViveiro(G, ev); virouDias(G);
  { const g = {}; for (const e of ev) if (e.k === 'morte') { const a = e.a; a.por = decisao(G, a); const k = a.causa + '#' + a.por + '#' + a.sp; g[k] = (g[k] || 0) + 1; delete e.a; } G.perdas = G.perdas || []; for (const k in g) { const [c, p, s] = k.split('#'); G.perdas.push([E.t, c, p, s, g[k]]); } if (G.perdas.length > 1500) G.perdas.splice(0, G.perdas.length - 1500); }
  if (G.plantio0) { const P = E.prim; for (const [q, f] of [['ninguem', t => M.FAUNA[t.via] && t.h >= .5 && t.m < 90 && E.t - t.m > G.plantio0], ['filha', t => t.mp && t.h >= .3]]) if (!P[q]) { const a = E.arv.find(t => t.o === 'regen' && !SP[t.sp].exotica && f(t)); if (a) { P[q] = E.t; ev.push({k: 'prim', q, id: a.id}); } } }
  for (const s of G.seg || []) if (!s.fim && !E.arv.some(t => t.id === s.id)) { s.fim = E.t; const m = E.mortas.find(t => t.id === s.id); ev.push({k: 'segmorreu', s, a: m}); }
  for (const z of Z) { const nv = (G.pontos || []).filter(p => p.z === z && p.k === 'solo' && !p.pronto); if (nv.length) { for (const p of nv) p.pronto = 1; juntaPontos(G, z, 'solo'); ev.push({k: 'lab', z}); } else if (G.diag[z].solo && G.diag[z].solo.espera) { G.diag[z].solo.espera = 0; ev.push({k: 'lab', z}); } }
  if (G.fase === 'analise' && E.t >= G.envio) { const p = parecer(G); G.exig = p.ex; G.recom = p.rc; if (p.ex.length) { G.fase = 'plano'; ev.push({k: 'exig'}); } else { G.fase = 'aprov'; G.aprov = E.t; const v = Math.round(G.valor * .3); G.din += v; G.pago += v; ev.push({k: 'aprov', v}); if (Z.every(z => G.plano[z].metodo === 'conducao')) { G.fase = 'campo'; G.plantio0 = E.t; } } }
  if (G.fase === 'campo' && !G.pagPl && G.plantadas >= G.planejadas * .8) { G.pagPl = 1; const v = Math.round(G.valor * .2); G.din += v; G.pago += v; ev.push({k: 'pagPl', v}); }
  const m = marcoAberto(G); if (m && !G.visto['m' + m]) { G.visto['m' + m] = 1; ev.push({k: 'marco', m}); } for (const mm of marcos(G)) if (!G.entregues[mm] && G.plantio0 && idade(G) === mm + 6) { G.entregues[mm] = {f: 0, val: 0, t: E.t, perdeu: 1, a: []}; G.rep = cl(G.rep - 10, 0, 100); ev.push({k: 'perdeu', m: mm}); }
  if (E.mes === 6 && G.fase !== 'diag') ev.push({k: 'sjoao'});
  const r = M.medir(E); G.serie = G.serie || []; let li = {}, nl = 0; for (const t of E.arv) if (t.o === 'plantio') { nl++; if (t.lim) li[t.lim] = (li[t.lim] || 0) + 1; } const kl = Object.keys(li).sort((a, b) => li[b] - li[a])[0]; G.serie.push([E.t, +r.cob.toFixed(3), r.regen, +r.hdom.toFixed(1), +r.capim.toFixed(2), r.espRegen, kl || '', kl ? +(li[kl] / nl).toFixed(2) : 0]); return ev; }
function fiado(G) { if (G.fiado) return {ok: 0, t: 'O adiantamento já foi usado.'}; G.fiado = 1; G.din += 9000; G.valor -= 10000 / .5; if (G.valor < 30000) G.valor = 30000; return {ok: 1, t: 'O contratante adiantou R$ 9.000. As próximas parcelas vêm menores.'}; }

/* ---------- previsão do plano (o motor rodando o plano bem cuidado, com azar diferente em cada rodada) ---------- */
// azar: 0 = plano bem cuidado; 1 = cuidado pela metade; 2 = bem cuidado com anos secos
function prepararPrevisao(G, semente, azar) { const E = M.importar(M.exportar(G.E)); E.base = E.sem = semente; M.acoes.cercar(E); if (G.obras.palicada) E.palicada = true; return {E, t: 0, serie: [], fotos: {}, plantou: 0, azar: azar || 0}; }
function passoPrevisao(G, P) { const E = P.E, meio = P.azar === 1; if (P.azar === 2) E.seco = Math.min(E.seco, .82); M.passo(E, {semfogo: 1}); P.t++;
  if (!P.plantou && E.mes === 5) { P.plantou = P.t; M.acoes.isca(E, .85, 1); for (const z of Z) { const p = G.plano[z], m = METODO[p.metodo]; if (!m) continue; if (p.prep === 'subsolo') M.acoes.subsolar(E, z); if (p.metodo === 'muvuca') { M.acoes.capinaTotal(E, z, .9); M.semear(E, z, p.mix, .75); } else if (m.covas && p.mix.length) M.plantar(E, M.covas(E, z, m.covas).map(c => ({x: c.x, y: c.y, sp: M.pick(E, p.mix), h: .3, qs: meio ? .82 : .96, qg: meio ? .92 : 1, ad: p.adubo === 'nada' ? 0 : p.adubo === 'esterco' ? .5 : p.adubo === 'olho' ? .2 : 1, adm: 18}))); } }
  const k = P.plantou ? P.t - P.plantou : 0; if (k && (meio ? [2, 6, 12, 18, 26] : [1, 3, 5, 8, 11, 14, 17, 21, 25, 30]).includes(k)) { if (meio) { M.acoes.coroar(E, 'tudo', .8); M.acoes.rocar(E, 'tudo', .8, 0); } else M.acoes.capinaTotal(E, 'tudo', .7); } if (k === 5 || k === 17) M.acoes.isca(E, .8, 1); if (k === 6) M.acoes.invasora(E);
  if (k > 0) { const r = M.medir(E); P.serie.push([k, +r.cob.toFixed(3), r.regen, +r.hdom.toFixed(1)]); if ([36, 60, 120].includes(k)) P.fotos[k] = M.exportar(E); } return k >= 120; }

function exportar(G) { const o = Object.assign({}, G); o.E = JSON.parse(M.exportar(G.E)); return JSON.stringify(o); }
function importar(s) { const G = JSON.parse(s); G.E = usar(M.importar(G.E)); for (const k in G.eq) if (GENTE[k] && GENTE[k].h.obra && !G.eq[k].h.obra) G.eq[k].h.obra = GENTE[k].h.obra; return G; } // jogo salvo antes da 0.5 não tinha a habilidade de obras
const API = {ouvinte: null, juntaPontos, marcos, parcela, regua, custoTeste, usar, paisagemReal, MES, Z, REC, SUB, ADV, SOMBRA, TRAT, VIV, VENDA, FORN, PRECO, HAB, GENTE, DIAG, GERAL, ACOES, METODO, PREP, ADUBO, MARCOS, PARCELA, REGUA, areaZ, DIARISTA, novo, lote, contratar, dispensar, orcar, orcarAcao, agir, diagnosticar, diagPronto, coletar, comprarSemente, germSem, semear, custoLote, comprarMuda, rustificar, qualidade, nCovas, planoCusto, especiesPlano, avisos, parecer, enviar, vagas, orcarPlantio, plantar, muvuca, sorteia, idade, marcoAberto, monitorar, resumo, avaliar, relatorio, mes, fiado, prepararPrevisao, passoPrevisao, exportar, importar, conta, zE, preciso, tenho, falta, escolher, repicar, mesDe, decisao, perdas, abrirCovas, historia};
if (typeof module !== 'undefined' && module.exports) module.exports = API; else raiz.PradRegras = API;
})(typeof self !== 'undefined' ? self : this);
