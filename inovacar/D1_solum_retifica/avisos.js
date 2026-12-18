/* Solum Retifica · Avisos e tradutor de pendências (v2, 09/12/2026)
   Por que existe: em nov/2026, ~1,3 milhão de cadastros no país e ~80 % dos analisados em Alagoas
   esperavam o produtor responder (CPI/PUC-Rio, "Onde Estamos 2026"). O CPI recomenda avisar por
   e-mail, SMS e WhatsApp, sem depender só da Central do Proprietário. O briefing do InovaCAR pede
   linguagem simples e avisos nos "momentos críticos" (Pronaf, seguro rural, nota fiscal).
   O protótipo NÃO envia mensagens: ele monta o texto que o Sicar/Meu Imóvel Rural dispararia. */
'use strict';

/* Bloco 1. Catálogo de pendências: redação técnica de EXEMPLO (escrita pela equipe, não é texto oficial)
   ao lado da versão em linguagem simples. Trocar pelo texto real das notificações do IMA/AL e da CPRH. */
const PENDENCIAS = [
  {id: 'sobreposicao', icone: '⚠', titulo: 'Desenho entra no terreno do vizinho',
    tecnico: 'Identificada sobreposição entre o perímetro declarado do imóvel e o perímetro de imóvel confrontante inscrito no CAR, acima da tolerância admitida. Retificar o perímetro ou apresentar documentação comprobatória.',
    simples: 'O desenho do seu terreno no CAR entra no terreno do vizinho. Você pode acertar o desenho, mostrar onde fica a cerca ou provar que está certo.',
    fazer: 'Abrir a pendência e escolher: concordo, ajusto no campo ou não concordo.',
    lei: 'Lei 12.651/2012, art. 29 (o CAR é declaratório); Decreto 7.830/2012, art. 7º.'},
  {id: 'app', icone: '🌊', titulo: 'Beira de rio sem mata (APP)',
    tecnico: 'Constatado uso alternativo do solo em Área de Preservação Permanente associada à hidrografia de referência. Declarar área rural consolidada, quando couber, e aderir ao PRA para recomposição.',
    simples: 'Na beira do rio do seu terreno falta mata. Se a roça ou o pasto já estavam lá antes de julho de 2008, a lei pede replantar só uma faixa menor.',
    fazer: 'Dizer desde quando usa a beira do rio. O app mostra o tamanho da faixa a replantar.',
    lei: 'Lei 12.651/2012, art. 4º (APP) e art. 61-A (faixa para quem usava antes de 22/07/2008).'},
  {id: 'rl', icone: '🌳', titulo: 'Reserva Legal menor que o mínimo',
    tecnico: 'A área de Reserva Legal declarada é inferior ao percentual mínimo exigido. Complementar a declaração, propor compensação ou aderir ao PRA.',
    simples: 'A lei pede guardar um pedaço de mata no terreno, a Reserva Legal. O seu desenho mostra menos do que o pedido.',
    fazer: 'Marcar a mata que existe. Em imóvel de até 4 módulos fiscais, vale a mata que existia em julho de 2008, mesmo que seja menos.',
    lei: 'Lei 12.651/2012, art. 12 (20 % fora da Amazônia) e art. 67 (imóveis de até 4 módulos fiscais).'},
  {id: 'protegida', icone: '🛡', titulo: 'Desenho entra em área protegida',
    tecnico: 'Verificada sobreposição do perímetro declarado com Unidade de Conservação, Terra Indígena ou outra área de uso restrito. Retificar ou apresentar justificativa e documentação.',
    simples: 'O desenho do seu terreno entra numa área protegida do governo, como reserva ou terra indígena.',
    fazer: 'Conferir a divisa. Se o desenho estiver errado, recuar. Se estiver certo, juntar documento.',
    lei: '⚠ Base legal varia por estado e tipo de área: conferir com o órgão estadual antes de usar no pitch.'},
  {id: 'desmate', icone: '🪓', titulo: 'Mata tirada depois de julho de 2008',
    tecnico: 'Detectada supressão de vegetação nativa posterior a 22/07/2008 sem autorização vinculada. Apresentar autorização de supressão ou aderir à recomposição.',
    simples: 'As imagens de satélite mostram mata tirada depois de julho de 2008. Se você tinha licença, é só mostrar. Se não tinha, essa área precisa ser recuperada.',
    fazer: 'Juntar a licença (ASV) ou foto e relato. O satélite vê a mudança, mas não sabe se foi legal.',
    lei: 'Lei 12.651/2012, art. 3º, IV (marco de 22/07/2008) e art. 7º (recompor APP suprimida).'},
  {id: 'fundiario', icone: '📄', titulo: 'Desenho diferente do documento da terra',
    tecnico: 'Divergência entre o perímetro declarado no CAR e a base fundiária de referência (SIGEF/SNCI/SNCR). Retificar ou justificar.',
    simples: 'O desenho do CAR não bate com o desenho do terreno no Incra.',
    fazer: 'Mostrar o documento (CCIR, escritura ou recibo) ou ajustar o desenho no campo.',
    lei: 'Decreto 7.830/2012, art. 7º, § 4º (o órgão pode pedir documentos a qualquer tempo).'}
];
const pendencia = id => PENDENCIAS.find(p => p.id === id);
const pendenciasDoCaso = c => ['sobreposicao', ...(c.app_ha > 0 ? ['app'] : [])].map(pendencia);

/* Bloco 2. Momentos críticos: o aviso chega quando o produtor mais precisa do CAR em dia */
const MOMENTOS = {
  nova: {rotulo: 'Notificação nova', abre: 'Chegou uma pendência no CAR do seu terreno'},
  pronaf: {rotulo: 'Pediu Pronaf', abre: 'Para o seu Pronaf sair sem atraso, o CAR precisa estar em dia'},
  seguro: {rotulo: 'Pediu seguro rural', abre: 'Para o seguro da sua roça, o CAR precisa estar em dia'},
  nota: {rotulo: 'Tirou nota do produtor', abre: 'Você tirou nota do produtor. Aproveite para acertar o CAR'}
};

/* Bloco 3. Monta a mensagem de cada canal (SMS tem 160 caracteres; WhatsApp e e-mail podem ter mais) */
function mensagem(c, canal, momento) {
  const ps = pendenciasDoCaso(c), m = MOMENTOS[momento] || MOMENTOS.nova;
  const nome = c.produtor.split(' ').slice(-1)[0];
  if (canal === 'sms') return `CAR: ${nome}, seu cadastro tem ${ps.length} pendência(s). Abra Meu Imóvel Rural > Notificações ou procure o sindicato. Prazo no app.`.slice(0, 160);
  const lista = ps.map(p => `${p.icone} ${p.simples}`).join('\n');
  return `Olá, ${c.produtor}. ${m.abre}.\n\n${lista}\n\nResolver leva poucos minutos e funciona sem internet: abra o app Meu Imóvel Rural > Notificações, ou procure o sindicato ou a associação.\n\nSe não responder no prazo, o cadastro pode ser cancelado (Decreto 7.830/2012, art. 7º). Nesta etapa não há multa.`;
}

/* Bloco 4. Tela "Avisos" (a escolha de canal e momento fica guardada enquanto a tela é redesenhada) */
const AV_SEL = {canal: 'whatsapp', momento: 'nova'};
const TELAS_AVISOS = {
  avisos() {
    main.innerHTML = `<h2>Avisos aos produtores</h2>
    <p class="pequeno">Hoje a pendência só aparece na Central do Proprietário, e metade dos cadastros analisados no país está parada esperando o produtor (CPI/PUC-Rio, nov/2026). Aqui o aviso vai pelo canal que o produtor usa, em linguagem simples, e no momento em que ele mais precisa do CAR. <b>Protótipo: nada é enviado.</b> Na versão real, quem dispara é o Sicar ou o Meu Imóvel Rural.</p>
    <div class="cartao"><div class="linha">
      <label>Canal <select id="canal"><option value="whatsapp">WhatsApp</option><option value="sms">SMS</option><option value="email">E-mail</option></select></label>
      <label>Momento <select id="momento">${Object.entries(MOMENTOS).map(([k, v]) => `<option value="${k}">${v.rotulo}</option>`).join('')}</select></label></div></div>
    <div id="lista-avisos"></div>
    <h2>Tradutor de pendências</h2>
    <p class="pequeno">À esquerda, um exemplo de texto técnico (escrito pela equipe, no estilo das notificações). À direita, o que o produtor recebe. Trocar pelos textos reais do IMA/AL e da CPRH no piloto.</p>
    ${PENDENCIAS.map(p => `<div class="cartao trad"><h3>${p.icone} ${p.titulo}</h3><div class="duas">
      <div><b class="pequeno">Como costuma vir</b><p class="tecnico">${p.tecnico}</p></div>
      <div><b class="pequeno">Em linguagem simples</b><p>${p.simples}</p><p><b>O que fazer:</b> ${p.fazer}</p>
      <button class="btn sec" onclick="falar(pendencia('${p.id}').simples+' '+pendencia('${p.id}').fazer)">🔊 Ouvir</button></div></div>
      <p class="lei">${p.lei}</p></div>`).join('')}`;
    $('#canal').value = AV_SEL.canal; $('#momento').value = AV_SEL.momento;
    const desenhar = () => {
      const canal = AV_SEL.canal = $('#canal').value, momento = AV_SEL.momento = $('#momento').value;
      $('#lista-avisos').innerHTML = CASOS.map(c => { const e = est(c.id), txt = mensagem(c, canal, momento);
        return `<div class="cartao"><div class="linha" style="justify-content:space-between"><b>${c.produtor}</b>${e.aviso ? `<span class="etiqueta ok">✔ Avisado por ${e.aviso.canal} em ${dataBR(e.aviso.data)}</span>` : '<span class="etiqueta alerta">Ainda não avisado</span>'}</div>
        <div class="balao ${canal}" aria-label="Prévia da mensagem">${txt.replace(/</g, '&lt;').replace(/\n/g, '<br>')}</div>
        <p class="pequeno">${canal === 'sms' ? txt.length + ' de 160 caracteres' : txt.split(/\s+/).length + ' palavras'}</p>
        <div class="linha"><button class="btn sec" onclick="falar(mensagem(caso('${c.id}'),'${canal}','${momento}'))">🔊 Ouvir</button>
        <button class="btn sec" onclick="marcarAviso('${c.id}','${canal}','${momento}')">📣 Marcar como avisado (simulação)</button>
        <a class="btn" href="#caso/${c.id}/1/${canal}">Abrir como o produtor →</a></div></div>`; }).join('');
    };
    $('#canal').onchange = desenhar; $('#momento').onchange = desenhar; desenhar();
  }
};
window.marcarAviso = (id, canal, momento) => { const e = est(id); e.aviso = {canal, momento, data: agora()}; salvar(); const y = window.scrollY; rota(); window.scrollTo(0, y); };
