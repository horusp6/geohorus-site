/* ============================================================================
   PradTutorial: o exemplo. Um PRAD de 20 x 20 m, do teste da terra à primeira planta que ninguém plantou.
   Usa o mesmo motor, as mesmas regras e as mesmas telas do jogo. Só encurta o que é espera (laboratório, órgão ambiental).
   Nada aqui é salvo. Cada passo diz o que fazer, por quê, qual botão acende (alvo, do mais fundo para o mais raso) e quando acabou (ok).
   ============================================================================ */
(function (raiz) {
'use strict';
const M = raiz.PradMotor, R = raiz.PradRegras, X0 = 40, X1 = 60, Y0 = 2, Y1 = 22, AREA = .04, AREA_MATA = R.areaZ.mata;
const dentro = (x, y) => x >= X0 && x < X1 && y >= Y0 && y < Y1;

function novo() {
  const G = R.novo({semente: 4, dinheiro: 5000, valor: 9000}), E = G.E = M.criar({semente: 4, mes: 11, leucena: false, manchas: false});
  E.t = 2; E.cerca = true; E.gado = false; E.palicada = true; E.gully = []; E.lote = [X0, Y0, X1, Y1];
  for (let c = 0; c < 2500; c++) { const x = c % 50 * 2 + 1, y = (c / 50 | 0) * 2 + 1, d = dentro(x, y); if (E.zona[c] === 'mata' && !d) E.zona[c] = 'encosta'; if (d) { E.zona[c] = 'mata'; E.fert[c] = .38; E.comp[c] = .5; E.cap[c] = .82; } E.eros[c] = 0; }
  let k = 0; E.arv = E.arv.filter(t => !dentro(t.x, t.y) || (t.h > .25 && t.h < .9 && k++ < 9)); E.ninhos = [{x: 63, y: 14, f: .75, visto: 0}];
  M.luz(E); R.areaZ.mata = AREA; G.exemplo = 1; G.disp.voce = 10; return G;
}
const solta = () => { R.areaZ.mata = AREA_MATA; };

/* o: ponte com a tela (só leitura do estado e umas poucas janelas) */
function criar(o) {
  const g = () => o.G(), E = () => g().E, naTerra = () => g().plantio0 ? E().t - g().plantio0 : 0, C = () => g().cuid || {}, aba = k => `.pg-nav [data-k=${k}]`, mix = () => g().plano.mata.mix, lote = () => g().lotes.find(l => l.sp === 'visgueiro');
  const S = {i: -1, zonas: ['mata'], morta: null, marca: null, parou: 0}; let fase = 0;
  const SEM = [['Quantas sementes', 'Cinquenta bastam, e sobra para o replantio. Toque em Seguir.', '[data-a=fpasso][data-k="1"]'],
    ['Preparo: lixar', 'O visgueiro tem casca dura. Sem lixar, a água não entra e quase nada nasce.', '[data-a=fesc][data-k=lixar]'],
    ['Recipiente: tubete de 280 mL', 'Leve, e a muda pode esperar até 8 meses nele. O saquinho dá mais raiz, mas pesa.', '[data-a=fesc][data-k=t280]'],
    ['Terra: substrato comercial', 'Solto e leve, combina com tubete. Terra pesada em tubete encharca a raiz.', '[data-a=fesc][data-k=comercial]'],
    ['Adubo: liberação lenta', 'Alimenta aos poucos. Adubo demais dá folha grande e raiz pequena.', '[data-a=fesc][data-k=lenta]'],
    ['Sombra: só no começo', 'Protege a plantinha nova. Sombra o tempo todo estica a muda, e ela tomba.', '[data-a=fesc][data-k=inicio]'],
    ['Confira e semeie', 'Aqui aparece quanto deve nascer, quando fica pronta e o que pode dar errado.', '[data-a=semear]']];
  const TOQUE = {solo: ['Toque no chão, no círculo', 'A Iracema vai até lá e tira a amostra de solo. Ela diz se a terra é boa.'], comp: ['Agora a trincheira: toque no círculo', 'Um buraco pequeno mostra se a raiz consegue descer.'], regen: ['Conte as plantinhas: toque no círculo', 'Se muita coisa já nascesse sozinha, nem seria preciso plantar tudo.'], agua: ['Olhe a água: toque no círculo', 'Se o chão encharca no inverno, muita espécie morre afogada.']}, falta1 = () => ['solo', 'comp', 'regen', 'agua'].find(k => !g().diag.mata[k]) || 'agua';
  const P = [
    {t: () => o.mira() ? TOQUE[falta1()][0] : 'Teste a terra', p: () => o.mira() ? TOQUE[falta1()][1] : 'Antes de plantar, descubra como é o lugar. Você escolhe no chão onde cada teste vai ser feito.', alvo: () => o.mira() ? [] : [`[data-a=mirar][data-k=${falta1()}]`, '[data-a=manejo][data-k=testes]', aba('area')], ok: () => ['solo', 'comp', 'regen', 'agua'].every(k => g().diag.mata[k])},
    {t: 'Leia o resultado', p: 'A água não empoça, o solo é mediano e quase nada nasce sozinho no meio do capim. Então aqui é preciso plantar.', bt: 'Entendi', alvo: []},
    {t: 'Escolha o método', p: 'Plantio total: uma muda a cada 3 x 2 metros. Se muita coisa já nascesse sozinha, bastaria cuidar.', alvo: ['[data-a=metodo][data-k=total]', aba('projeto')], ok: () => g().plano.mata.metodo === 'total'},
    {t: 'Escolha três espécies', p: () => ({aroeira: 'Aroeira: cresce rápido e faz sombra, que mata o capim.', inga: 'Ingá: também faz sombra e melhora o solo.', visgueiro: 'Visgueiro: demora mais, mas vira gigante e fica cem anos.'})[falta3()], alvo: () => [`[data-a=mix][data-k=${falta3()}]`, aba('projeto')], ok: () => !falta3()},
    {t: 'Veja o visgueiro de perto', p: 'Toda espécie abre assim, em qualquer lugar do jogo. Toque nas partes: folha, flor, fruto, semente, casca. Depois feche.', alvo: ['.pg-corpo [data-a=planta][data-k=visgueiro]', aba('projeto')], ok: () => { if (o.planta()) fase = 1; return fase && !o.planta(); }},
    {t: 'Envie o projeto', p: 'Só se planta com o projeto aprovado. No caso de verdade o órgão ambiental demora e pode pedir correção.', alvo: ['[data-a=enviar]', aba('projeto')], ok: () => g().fase === 'aprov'},
    {t: 'Chame quem sabe', p: 'Dona Zefinha entende de semente e de viveiro. Você paga só os dias em que ela trabalhar.', alvo: ['[data-a=contratar][data-k=zefinha]', aba('equipe')], ok: () => !!g().eq.zefinha},
    {t: 'Colha a semente', p: 'O visgueiro está com fruto. Escolha "Espalhada": semente de muitas árvores-mãe faz uma mata mais forte.', alvo: ['[data-a=coletar][data-k=visgueiro][data-m=longe]', '[data-a=sub][data-k=coleta]', aba('viveiro')], ok: () => g().sem.length > 0},
    {t: () => 'Semeie. ' + SEM[pas()][0], p: () => SEM[pas()][1], alvo: () => [SEM[pas()][2], '[data-a=sub][data-k=semear]', aba('viveiro')], ok: () => !!lote()},
    {t: 'Solte o tempo', p: 'As mudas crescem enquanto os meses passam. O tempo para sozinho quando algo precisa de você.', alvo: ['[data-a=soltar]'], tempo: 1, ok: () => lote() && lote().pronta},
    {t: 'Ponha as mudas no sol', p: 'Chegaram ao tamanho certo, mas sempre na sombra. Um mês de sol e menos água deixa a muda firme para o campo.', alvo: ['[data-a=rusttodos]', '[data-a=sub][data-k=lotes]', aba('viveiro')], ok: () => lote() && lote().rt},
    {t: 'Compre as outras duas', p: () => `A chuva está chegando. A sua muda saiu por R$ ${(g().mudasFeitas ? g().custoMuda / g().mudasFeitas : 0).toFixed(2).replace('.', ',')}. A comprada sai a R$ ${(R.PRECO.P + 120 / 20).toFixed(2).replace('.', ',')} com o frete, mas já vem pronta.`, alvo: () => [`[data-a=compramuda][data-k=${['aroeira', 'inga'].find(s => !g().ped.some(q => q.sp === s) && !g().lotes.some(l => l.sp === s))}]`, '[data-a=sub][data-k=comprar]', aba('viveiro')], ok: () => ['aroeira', 'inga'].every(s => g().ped.some(q => q.sp === s) || g().lotes.some(l => l.sp === s))},
    {t: 'Passe um mês', p: 'As mudas compradas chegam, e as suas terminam de firmar no sol.', alvo: ['[data-a=mes]'], ok: () => lote() && lote().rust && g().lotes.length > 2},
    {t: 'Limpe o capim', p: 'O capim é o maior inimigo da muda: rouba luz, água e comida. Limpe antes de plantar.', alvo: ['[data-a=agir][data-k=capina]', '[data-a=manejo][data-k=fazer]', aba('area')], ok: () => C().cap_mata != null},
    {t: 'Adube a cova', p: 'A análise de solo deu a dose: fósforo, potássio e um pouco de calcário. Sem análise, o adubo vai no olho.', alvo: ['[data-a=fadubo][data-k=analise]', '[data-a=manejo][data-k=plantar]', aba('area')], ok: () => o.form().adubo === 'analise'},
    {t: 'Plante', p: 'Tem chuva no chão. O jogo já dividiu as três espécies pelas covas e misturou no terreno.', alvo: ['[data-a=plantar]:not([disabled])', '[data-a=manejo][data-k=plantar]', aba('area')], ok: () => g().plantadas > 0},
    {t: 'Solte o tempo', p: 'Repare nas mudas: cada uma cresce do seu jeito. E o capim volta.', alvo: ['[data-a=soltar]'], tempo: 1, ok: () => naTerra() >= 3},
    {t: 'O capim voltou: limpe de novo', p: 'Nos dois primeiros anos é assim, várias vezes, até a copa das árvores fazer sombra.', alvo: ['[data-a=agir][data-k=capina]', '[data-a=manejo][data-k=fazer]', aba('area')], ok: () => C().cap_mata >= g().plantio0 + 3},
    {t: 'Solte o tempo até a seca', p: 'A isca contra formiga só presta com o chão seco.', alvo: ['[data-a=soltar]'], tempo: 1, ok: () => naTerra() >= 5 && E().chuva <= 105},
    {t: () => E().ninhos.some(n => n.visto) ? 'Agora ponha a isca' : 'Ache o formigueiro', p: () => E().ninhos.some(n => n.visto) ? 'O formigueiro apareceu no mapa. A saúva leva a isca para dentro e o ninho morre.' : 'A saúva corta muda nova de noite. Primeiro alguém anda pela área atrás do ninho.', alvo: () => [E().ninhos.some(n => n.visto) ? '[data-a=agir][data-k=isca]' : '[data-a=agir][data-k=formiga]', '[data-a=manejo][data-k=fazer]', aba('area')], ok: () => C().isca != null},
    {t: 'Descubra por que uma muda morreu', p: () => S.sel() ? 'Arranque a muda e olhe a raiz. Cada morte tem uma causa, e muitas vêm de uma decisão sua.' : 'Sempre morrem algumas. Toque na muda seca marcada no mapa.', bt: () => S.sel() ? '' : 'Abrir a muda', alvo: ['[data-a=cavar]'], entra() { S.acha(); }, pula: () => !S.morta, ok: () => S.morta && o.sub().cova === S.morta.id},
    {t: 'Solte o tempo até um ano', p: 'Um ano depois do plantio vem o primeiro relatório. A equipe segue limpando o capim.', alvo: ['[data-a=soltar]'], tempo: 1, ok: () => naTerra() >= 12},
    {t: 'Meça a área', p: 'Sorteie duas faixas e conte o que está vivo. Escolher só o pedaço bonito engana você e o fiscal.', alvo: ['[data-a=medir]', '[data-a=sub][data-k=relat]', aba('projeto')], ok: () => g().moni.length > 0},
    {t: 'Entregue o relatório', p: 'Verde é adequado, amarelo é o mínimo, vermelho é crítico. O pagamento depende disso.', alvo: ['[data-a=entregar]', '[data-a=sub][data-k=relat]', aba('projeto')], ok: () => !!g().entregues[12]},
    {t: 'Solte os anos', p: 'As árvores fecham a sombra, o capim some e os bichos começam a trazer semente da mata.', alvo: ['[data-a=soltar]'], tempo: 1, ok: () => S.achou || naTerra() >= 72},
    {t: 'Olhe quem nasceu', p: '', mudo: 1, alvo: [], ok: () => !S.achou || (S.achou === 2 && !o.momento())}
  ];
  const falta3 = () => ['aroeira', 'inga', 'visgueiro'].find(s => !mix().includes(s)), pas = () => Math.max(0, Math.min(6, o.form().passo || 0));
  const val = v => typeof v === 'function' ? v() : v;
  S.sel = () => o.folha() === 'arvore' && o.V().sel && S.morta && o.V().sel.id === S.morta.id;
  S.acha = () => { const l = E().mortas.filter(t => t.o === 'plantio' && E().t - t.quando < 18).sort((a, b) => b.h - a.h); S.morta = l[0] || null; if (S.morta) { S.marca = {x: S.morta.x, y: S.morta.y, h: .8, n: 'Toque aqui'}; o.camera(S.morta.x, S.morta.y, 1.6); } };
  S.total = P.length - 1; S.passo = () => P[S.i] || null;
  S.texto = () => { const p = P[S.i]; return p && !p.mudo ? {t: val(p.t), p: val(p.p), bt: val(p.bt) || '', n: Math.min(S.i + 1, S.total)} : null; };
  S.alvos = () => { const p = P[S.i]; return p ? val(p.alvo) || [] : []; };
  S.vaiTempo = () => { const p = P[S.i]; return !!(p && p.tempo); };
  S.avanca = () => { S.i++; fase = 0; S.marca = null; const p = P[S.i]; if (!p) { S.fim = 1; return; } if (p.entra) p.entra(); if (p.pula && p.pula()) S.avanca(); };
  S.confere = () => { let n = 0; while (!S.fim && P[S.i] && P[S.i].ok && P[S.i].ok()) { S.avanca(); if (++n > 40) break; } return n; };
  S.botao = () => { const p = P[S.i]; if (!p) return; if (S.morta && p.entra) return o.abrir(S.morta); if (!p.ok) S.avanca(); };
  /* depois de cada mês: cuida do que o jogador já aprendeu a cuidar, e diz se é hora de parar */
  S.mes = () => { const n = naTerra(); if ([8, 11, 14, 18, 22, 27, 33].includes(n)) M.acoes.capinaTotal(E(), 'mata', .75); if ([14, 26, 38].includes(n)) { E().ninhos.forEach(f => { f.visto = 1; }); M.acoes.isca(E(), .8, 1); }
    if (S.i === P.length - 2 && !S.achou && n > 12) { const a = E().arv.find(t => t.o === 'regen' && !t.velha && dentro(t.x, t.y) && M.FAUNA[t.via] && t.h >= .5 && E().t - t.m > g().plantio0 && !M.SP[t.sp].exotica); if (a) { S.achou = 1; o.mostra('ninguem', a.id, () => { S.achou = 2; }); } }
    return !!(P[S.i] && P[S.i].tempo && P[S.i].ok()); };
  S.ponto = k => ({solo: {x: 46, y: 8}, comp: {x: 55, y: 9}, regen: {x: 50, y: 13}, agua: {x: 45, y: 17}})[k];
  S.diag = () => { const D = g().diag.mata; if (D.solo && D.solo.espera) { for (const p of g().pontos || []) p.pronto = 1; R.juntaPontos(g(), 'mata', 'solo'); } if (D.regen) { const l = E().arv.filter(t => dentro(t.x, t.y) && t.h >= .5); D.regen = {ha: l.length * 25, esp: new Set(l.map(t => t.sp)).size, capim: R.zE(g(), 'mata', 'cap'), ps: []}; } };
  S.agiu = k => { if (k === 'formiga') E().ninhos.forEach(n => { n.visto = 1; }); };
  S.aprova = () => { const G = g(); G.fase = 'aprov'; G.aprov = E().t; G.planejadas = R.nCovas(G, 'mata'); G.din += 2700; G.pago += 2700; return G.planejadas; };
  S.mede = () => { const G = g(), ps = [[X0 + 10, Y0 + 5], [X0 + 10, Y0 + 14]].map(q => M.parcela(E(), q[0], q[1], true, 20)), r = R.resumo(ps); Object.assign(r, {modo: 'sorteio', t: E().t, ps, vivas: G.plantadas ? R.conta(G, 'mata', t => t.o === 'plantio') / G.plantadas : 0}); G.moni.push(r); return r; };
  return S;
}
raiz.PradTutorial = {novo, criar, solta};
})(typeof self !== 'undefined' ? self : this);
