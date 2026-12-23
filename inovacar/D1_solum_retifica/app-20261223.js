/* Solum Retifica · protótipo InovaCAR (Desafio 1) · v2 (09/12/2026: avisos, tradutor de pendências, conferência sem internet)
   Fluxo: 1 Entender → 2 Decidir → 3 Resolver (concordar, ajustar ou contestar) → 4 Vizinho → 5 Enviar
   Tudo roda no navegador, sem servidor e sem internet (o fundo de satélite só aparece com internet).
   O estado de cada atendimento fica no próprio aparelho (localStorage). Nada vai para o SICAR. */
'use strict';
const CASOS = window.CASOS || [];
const $ = s => document.querySelector(s);
const main = $('#conteudo');
const n = (v, d = 2) => (+v).toLocaleString('pt-BR', {maximumFractionDigits: d, minimumFractionDigits: 0});
const mascara = c => c ? c.slice(0, 2) + '-' + c.slice(3, 10) + '-…' + c.slice(-4) : '';
const agora = () => new Date().toISOString();
const dataBR = iso => new Date(iso).toLocaleString('pt-BR', {dateStyle: 'short', timeStyle: 'short'});

/* ---------- Bloco 1. Estado guardado no aparelho ---------- */
let EST = {};
try { EST = JSON.parse(localStorage.getItem('solum_estado') || '{}'); } catch (e) { EST = {}; }
function salvar() { try { localStorage.setItem('solum_estado', JSON.stringify(EST)); } catch (e) { aviso('Memória do aparelho cheia: a foto não foi guardada.'); } }
function est(id) { if (!EST[id]) EST[id] = {inicio: null, decisao: null, sub: null, geomNova: null, geomVizNova: null, evid: [], decl: {a: false, b: false}, envio: null, fim: null, aviso: null, origem: null, decisaoData: null, conf: null}; return EST[id]; }
const caso = id => CASOS.find(c => c.id === id);

/* ---------- Bloco 2. Regras simples da lei (texto + artigo) ---------- */
// Faixa mínima de recomposição de APP em área rural consolidada (Lei 12.651/2012, art. 61-A)
function faixaRecompor(mf) {
  if (mf <= 1) return {m: 5, par: '§ 1º'};
  if (mf <= 2) return {m: 8, par: '§ 2º'};
  return {m: 15, par: '§ 3º'};
}
function textoSobreposicao(c) {
  return `O desenho do seu terreno no CAR entra ${n(c.sobreposicao_ha)} hectare no terreno do vizinho, ${c.vizinho}. ` +
    `Isso é uma sobreposição. Enquanto ela existir, o cadastro dos dois pode ficar travado na análise. ` +
    `Você pode concordar e recuar o desenho, ajustar a divisa no campo, ou dizer que não concorda e mostrar provas.`;
}
function textoAPP(c) {
  const f = faixaRecompor(c.mf_a);
  return `Na beira de rio ou nascente do seu terreno existe área de preservação, a APP, de ${n(c.app_ha)} hectare pelo mapa de referência. ` +
    `Pelas imagens de satélite, cerca de ${n(c.app_sem_mata_ha)} hectare dela está sem mata nativa hoje. ` +
    `Se esse uso já existia antes de 22 de julho de 2008, a lei pede recompor uma faixa de pelo menos ${f.m} metros na beira do rio, porque seu imóvel tem ${n(c.mf_a, 1)} módulo fiscal. Se o uso começou depois, a faixa é a APP inteira.`;
}

/* ---------- Bloco 3. Áudio (leitura em voz alta, sem internet no Android e no Windows) ---------- */
function falar(t) {
  if (!('speechSynthesis' in window)) { aviso('Este aparelho não tem leitura em voz.'); return; }
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(t); u.lang = 'pt-BR'; u.rate = .95;
  const voz = speechSynthesis.getVoices().find(v => v.lang && v.lang.startsWith('pt'));
  if (voz) u.voice = voz;
  speechSynthesis.speak(u);
}
function aviso(t) { const d = document.createElement('div'); d.className = 'cartao'; d.setAttribute('role', 'alert'); d.textContent = t; main.prepend(d); setTimeout(() => d.remove(), 6000); }

/* ---------- Bloco 4. Mapa ---------- */
const COR = {meu: '#1351b4', viz: '#555', sobrep: '#d32f2f', app: '#7b1fa2', novo: '#168821', trilha: '#ff6d00'};
function criarMapa(el, c, op = {}) {
  const m = L.map(el, {zoomControl: true, attributionControl: true, zoomSnap: 0.25});
  const sat = L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', {maxZoom: 20, maxNativeZoom: 19, attribution: 'Imagem Esri/Maxar (só com internet)'});
  // casos deslocados: sem satélite, para não pôr o desenho em cima de terra de outra pessoa
  if (navigator.onLine && !window.SOLUM_DESLOCADO) sat.addTo(m);
  const g = {};
  g.viz = L.geoJSON(op.geomViz || c.geom_b, {style: {color: COR.viz, weight: 2, dashArray: '6 4', fillOpacity: .05}}).addTo(m).bindTooltip('Vizinho: ' + c.vizinho);
  g.meu = L.geoJSON(c.geom_a, {style: {color: COR.meu, weight: 3, fillOpacity: op.geomNova ? .02 : .12}}).addTo(m).bindTooltip('Seu terreno no CAR');
  if (c.geom_app && op.app !== false) g.app = L.geoJSON(c.geom_app, {style: {color: COR.app, weight: 1, fillColor: COR.app, fillOpacity: .25}}).addTo(m).bindTooltip('APP de referência (FBDS)');
  if (c.rios && op.app !== false) L.geoJSON(c.rios, {style: {color: '#1e88e5', weight: 2}}).addTo(m);
  if (op.sobrep !== false) g.sobrep = L.geoJSON(c.geom_sobrep, {style: {color: COR.sobrep, weight: 2, fillColor: COR.sobrep, fillOpacity: .55}}).addTo(m).bindTooltip(`Área em conflito: ${n(c.sobreposicao_ha)} ha`, {permanent: true, direction: 'top', offset: [0, -14], className: 'rot'});
  if (op.geomNova) g.novo = L.geoJSON(op.geomNova, {style: {color: COR.novo, weight: 4, fillOpacity: .15}}).addTo(m).bindTooltip('Seu novo desenho');
  m.fitBounds(g.meu.getBounds().extend(g.viz.getBounds()), {padding: [20, 20]});
  setTimeout(() => m.invalidateSize(), 50);
  return {m, g};
}
function legendaMapa(extra = '') {
  return `<div class="legenda" aria-hidden="true"><span><i style="background:${COR.meu}"></i>Seu terreno</span><span><i style="background:#999"></i>Vizinho (tracejado)</span>
  <span><i style="background:${COR.sobrep}"></i>Área em conflito</span><span><i style="background:${COR.app}"></i>APP</span>${extra}</div>`;
}

/* ---------- Bloco 5. Geometria (turf) ---------- */
const feat = g => ({type: 'Feature', properties: {}, geometry: g});
// O turf calcula a área numa esfera. Este fator leva para o elipsoide GRS80 (SIRGAS 2000), como a conta oficial.
function fatorElipsoide(lat) {
  const a = 6378137, e2 = 0.00669438002290, w = 1 - e2 * Math.sin(lat * Math.PI / 180) ** 2;
  return (a * (1 - e2) / w ** 1.5) * (a / Math.sqrt(w)) / 6371008.8 ** 2;
}
const areaHa = g => { if (!g) return 0; const f = feat(g), b = turf.bbox(f); return turf.area(f) * fatorElipsoide((b[1] + b[3]) / 2) / 1e4; };
function diferenca(a, b) { const r = turf.difference(turf.featureCollection([feat(a), feat(b)])); return r ? r.geometry : null; }
function intersec(a, b) { const r = turf.intersect(turf.featureCollection([feat(a), feat(b)])); return r ? r.geometry : null; }
function validar(nova, c, viz) {
  const msgs = [];
  if (!nova) return [{t: 'erro', m: 'O desenho ficou vazio.'}];
  const k = turf.kinks(feat(nova)).features.length;
  msgs.push(k ? {t: 'erro', m: `O contorno se cruza em ${k} ponto(s). Mova os pontos para desfazer o "laço".`} : {t: 'ok', m: 'O contorno não se cruza.'});
  const s = intersec(nova, viz || c.geom_b), hs = areaHa(s);
  msgs.push(hs < 0.05 ? {t: 'ok', m: 'Não entra mais no vizinho (sobra menos de 0,05 ha, dentro da tolerância de desenho).'} : {t: 'alerta', m: `Ainda entra ${n(hs)} ha no vizinho.`});
  const dif = 100 * (areaHa(nova) - c.area_a_ha) / c.area_a_ha;
  msgs.push(Math.abs(dif) > 15 ? {t: 'alerta', m: `A área mudou ${n(dif, 1)} % (${n(c.area_a_ha)} → ${n(areaHa(nova))} ha). Mudança grande: confira.`} : {t: 'ok', m: `Área: ${n(c.area_a_ha)} → ${n(areaHa(nova))} ha (${n(dif, 1)} %).`});
  return msgs;
}
const htmlMsgs = ms => ms.map(x => `<p class="${x.t}">${x.t === 'ok' ? '✔' : x.t === 'erro' ? '✖' : '⚠'} ${x.m}</p>`).join('');
function anelPrincipal(g) { // contorno externo do maior polígono
  if (g.type === 'Polygon') return g.coordinates[0].slice(0, -1);
  let best = null, ba = -1; g.coordinates.forEach(p => { const a = turf.area(turf.polygon(p)); if (a > ba) { ba = a; best = p; } });
  return best[0].slice(0, -1);
}
const poligono = anel => ({type: 'Polygon', coordinates: [[...anel, anel[0]]]});
async function sha256(buf) { if (!crypto.subtle) return 'indisponível (abra pelo endereço localhost)'; const h = await crypto.subtle.digest('SHA-256', buf); return [...new Uint8Array(h)].map(b => b.toString(16).padStart(2, '0')).join(''); }

/* ---------- Bloco 6. Telas ---------- */
const PASSOS = ['Entender', 'Decidir', 'Resolver', 'Vizinho', 'Enviar'];
function barraPassos(p) { return `<div class="passos" aria-label="Passo ${p} de 5">${PASSOS.map((t, i) => `<span class="${i + 1 < p ? 'feito' : i + 1 === p ? 'atual' : ''}">${i + 1}. ${t}</span>`).join('')}</div>`; }
function statusCaso(e) {
  if (e.envio && e.envio.status === 'recebido') return '<span class="etiqueta ok">✔ Enviado</span>';
  if (e.envio) return '<span class="etiqueta alerta">⏳ Na fila de envio</span>';
  if (e.decisao) return '<span class="etiqueta alerta">✎ Em andamento</span>';
  return '<span class="etiqueta erro">● Pendência aberta</span>';
}
const telas = {
  lista() {
    main.innerHTML = `<h2>Produtores atendidos</h2>
    <p class="pequeno">Modo técnico: você (sindicato, associação, ATER ou topógrafo) atende vários produtores, com autorização de cada um. Funciona sem internet.</p>
    ${CASOS.map(c => { const e = est(c.id); return `<div class="cartao pend">
      <div class="linha" style="justify-content:space-between"><b>${c.produtor}</b>${statusCaso(e)}</div>
      <p class="pequeno">CAR ${mascara(c.cod_a)} · ${n(c.area_a_ha)} ha · ${c.municipio}/${c.uf}</p>
      <p>⚠ Sobreposição de <b>${n(c.sobreposicao_ha)} ha</b> com ${c.vizinho}${c.app_ha > 0 ? ` · 🌊 APP com ${n(c.app_sem_mata_ha)} ha sem mata` : ''}</p>
      <p class="pequeno">${e.aviso ? `📣 Avisado por ${e.aviso.canal} em ${dataBR(e.aviso.data)}` : '📣 Ainda não avisado (<a href="#avisos">mandar aviso</a>)'}</p>
      <a class="btn" href="#caso/${c.id}/1">${e.decisao ? 'Continuar' : 'Abrir pendência'} →</a></div>`; }).join('')}`;
  },
  caso(id, p, origem) {
    const c = caso(id); if (!c) return telas.lista();
    const e = est(id); if (!e.inicio) { e.inicio = agora(); salvar(); }
    if (origem && !e.origem) { e.origem = origem; salvar(); }
    p = +p || 1;
    ({1: passo1, 2: passo2, 3: passo3, 4: passo4, 5: passo5})[p](c, e);
  },
  fila() {
    const itens = CASOS.filter(c => est(c.id).envio);
    main.innerHTML = `<h2>Envios</h2><p class="pequeno">Os pacotes ficam guardados no aparelho e seguem quando houver sinal. ${navigator.onLine ? 'Agora há internet.' : 'Agora está sem internet.'}</p>
    ${itens.length ? itens.map(c => { const e = est(c.id); return `<div class="cartao"><b>${c.produtor}</b> ${statusCaso(e)}<p class="pequeno">Colocado na fila em ${dataBR(e.envio.fila)}${e.envio.recebido ? ' · recebido em ' + dataBR(e.envio.recebido) : ''}</p>
      <button class="btn sec" onclick="baixarPacote('${c.id}')">⬇ Baixar pacote (GeoJSON)</button></div>`; }).join('') : '<p>Nenhum envio ainda.</p>'}`;
  },
  painel() {
    const T = CASOS.length, es = CASOS.map(c => est(c.id));
    const resp = es.filter(e => e.decisao).length, concl = es.filter(e => e.envio).length, avis = es.filter(e => e.aviso).length;
    const tempos = es.filter(e => e.fim && e.inicio).map(e => (new Date(e.fim) - new Date(e.inicio)) / 60000);
    const med = tempos.length ? tempos.reduce((a, b) => a + b, 0) / tempos.length : null;
    // Métrica que o briefing pede: tempo entre o aviso (notificação) e a resposta do produtor
    const tAviso = es.filter(e => e.aviso && e.decisaoData).map(e => (new Date(e.decisaoData) - new Date(e.aviso.data)) / 60000).filter(x => x >= 0);
    const medAviso = tAviso.length ? tAviso.reduce((a, b) => a + b, 0) / tAviso.length : null;
    const cont = k => es.filter(e => e.decisao === k).length;
    const haRes = CASOS.filter(c => est(c.id).envio && est(c.id).decisao !== 'contestar').reduce((s, c) => s + c.sobreposicao_ha, 0);
    const porCanal = ['whatsapp', 'sms', 'email'].map(k => { const av = es.filter(e => e.aviso && e.aviso.canal === k); return {k, av: av.length, resp: av.filter(e => e.decisao).length}; });
    const conf = es.filter(e => e.conf && e.envio).length;
    const fmtMin = m => m === null ? '—' : m < 120 ? n(m, 0) + ' min' : n(m / 1440, 1) + ' dias';
    let hip = {}; try { hip = JSON.parse(localStorage.getItem('solum_hip') || '{}'); } catch (e) {}
    const semPac = hip.sem || 40, comPac = hip.com || 10;
    main.innerHTML = `<h2>Painel da analista</h2><p class="pequeno">O que o briefing pede medir: taxa de resposta e tempo entre a notificação e a resolução. Dados deste aparelho.</p>
    <div class="cartao"><div class="linha" style="justify-content:space-around;text-align:center">
      <div><div class="grande-num">${Math.round(100 * avis / T)} %</div>avisados</div>
      <div><div class="grande-num">${Math.round(100 * resp / T)} %</div>responderam</div>
      <div><div class="grande-num">${Math.round(100 * concl / T)} %</div>concluíram</div>
      <div><div class="grande-num">${fmtMin(medAviso)}</div>do aviso à resposta</div>
      <div><div class="grande-num">${fmtMin(med)}</div>para resolver</div>
      <div><div class="grande-num">${n(haRes)} ha</div>de sobreposição resolvida</div></div></div>
    <div class="cartao"><b>Resposta por canal de aviso</b><table><thead><tr><th>Canal</th><th>Avisados</th><th>Responderam</th></tr></thead><tbody>
      ${porCanal.map(x => `<tr><td>${({whatsapp: 'WhatsApp', sms: 'SMS', email: 'E-mail'})[x.k]}</td><td>${x.av}</td><td>${x.resp}</td></tr>`).join('')}</tbody></table>
      <p class="pequeno">No piloto, este quadro mostra qual canal faz o produtor responder. Hoje o Sicar só usa a Central do Proprietário.</p></div>
    <table><caption class="sr">Situação de cada pendência</caption><thead><tr><th>Produtor</th><th>Aviso</th><th>Decisão</th><th>Provas</th><th>Conferido</th><th>Vizinho assinou</th><th>Situação</th></tr></thead><tbody>
    ${CASOS.map(c => { const e = est(c.id); return `<tr><td>${c.produtor}</td><td>${e.aviso ? e.aviso.canal : '—'}</td><td>${({concordar: 'Concordou', ajustar: 'Ajustou no campo', contestar: 'Contestou'})[e.decisao] || '—'}</td>
      <td>${e.evid.length}</td><td>${e.conf ? '✔ ' + e.conf.ms + ' ms' : '—'}</td><td>${e.decl.a && e.decl.b ? 'Sim' : e.decl.a || e.decl.b ? 'Um lado' : '—'}</td><td>${statusCaso(e)}</td></tr>`; }).join('')}</tbody></table>
    <p class="pequeno">Concordaram: ${cont('concordar')} · Ajustaram: ${cont('ajustar')} · Contestaram com prova: ${cont('contestar')} · Chegaram já conferidos: ${conf} de ${concl}</p>
    <div class="cartao"><b>Tempo da analista (estimativa)</b>
      <p class="pequeno">Suposições para medir no piloto, não números medidos. Troque pelos tempos reais da equipe do órgão.</p>
      <div class="linha"><label>Minutos por pendência hoje <input type="number" id="hSem" min="1" value="${semPac}" style="width:6rem"></label>
      <label>Minutos com o pacote conferido <input type="number" id="hCom" min="0" value="${comPac}" style="width:6rem"></label></div>
      <p id="hRes"></p></div>
    <button class="btn sec" onclick="if(confirm('Apagar todos os atendimentos deste aparelho?')){localStorage.removeItem('solum_estado');location.hash='#lista';location.reload();}">Recomeçar a demonstração</button>`;
    const calc = () => { const a = +$('#hSem').value || 0, b = +$('#hCom').value || 0; try { localStorage.setItem('solum_hip', JSON.stringify({sem: a, com: b})); } catch (e) {}
      $('#hRes').innerHTML = `Com ${conf} pacote(s) conferido(s): <b>${n((a - b) * conf / 60, 1)} h</b> a menos de trabalho. Em 1.000 pendências: <b>${n((a - b) * 1000 / 60, 0)} h</b>.`; };
    $('#hSem').oninput = calc; $('#hCom').oninput = calc; calc();
  },
  sobre() {
    main.innerHTML = `<h2>Sobre este protótipo</h2><div class="cartao">
    <p><b>O Meu Imóvel Rural avisa. O Solum ajuda o produtor a corrigir, no próprio terreno, até sem internet.</b></p>
    <p>É um <b>módulo para o Meu Imóvel Rural e o Sicar</b>, não um app paralelo: o produtor continua no app oficial, e o pacote de retificação volta para o sistema oficial.</p>
    <ul><li><b>Por que agora:</b> em novembro de 2026, cerca de 1,3 milhão de cadastros no país esperavam o produtor responder. Em Alagoas, 86 % dos cadastros já tiveram a análise iniciada, mas cerca de 80 % deles estão parados nessa fila (CPI/PUC-Rio, "Onde Estamos 2026").</li>
    <li><b>Avisos por WhatsApp, SMS e e-mail</b>, em linguagem simples e nos momentos em que o produtor precisa do CAR (Pronaf, seguro, nota fiscal). O CPI recomenda não depender só da Central do Proprietário.</li>
    <li><b>Conferência sem internet:</b> antes de enviar, o celular confere contorno, sobreposição, APP e faixa a recompor, em metros e sem contar área em dobro. O CAR pré-preenchido hoje só funciona online.</li>
    <li><b>Rápido em computador fraco:</b> o simulador da equipe calculou um imóvel real com muitos vértices em 0,9 s, contra cerca de 41 s do módulo offline oficial 3.9 (teste de 09/12/2026).</li>
    <li>Os ${CASOS.length} casos partem de sobreposições reais entre pequenos imóveis do Agreste de PE, na base pública do SICAR (20/11/2026). As medidas são as reais. Nomes e códigos são fictícios, e o desenho foi girado e tirado do lugar para não expor nenhum imóvel. Por isso o mapa aparece sem satélite.</li>
    <li>A APP de referência vem da FBDS; a parte "sem mata" vem do Mapa de Consenso (Desafio 2).</li>
    <li>Fotos de prova recebem data, hora, posição e uma impressão digital (SHA-256) para mostrar que não foram trocadas.</li>
    <li>A declaração com o vizinho serve como prova para fins do CAR. Ela não substitui escritura nem retificação em cartório.</li>
    <li>Limites: o GPS do celular erra de 3 a 10 m (mais sob mata). Por isso o app faz média de leituras e mostra a precisão. O protótipo não tem a camada de vegetação de 2008, então a Reserva Legal só é informada, não conferida.</li></ul></div>
    <div class="cartao"><b>Requisitos do briefing do InovaCAR</b><table><tbody>
    <tr><td>Código aberto</td><td>Sim. Repositório público com licença aberta (a criar antes da inscrição).</td></tr>
    <tr><td>Funciona sem internet</td><td>Sim. App instalável (PWA) com fila de envio.</td></tr>
    <tr><td>Celular primeiro</td><td>Sim. Botões grandes e telas de uma decisão por vez.</td></tr>
    <tr><td>Linguagem simples</td><td>Sim. Tradutor de pendências e áudio em todas as explicações.</td></tr>
    <tr><td>Acessibilidade (eMAG e WCAG 2.2 AA)</td><td>Em andamento: texto ampliável, alto contraste, teclado, setas no lugar do arrasto e textos alternativos nos mapas. Falta a auditoria completa.</td></tr>
    <tr><td>Integração ao Meu Imóvel Rural</td><td>Pacote GeoJSON em SIRGAS 2000. Falta o ambiente de teste (sandbox) do governo.</td></tr>
    <tr><td>Foco em até 4 módulos fiscais</td><td>Sim. Todos os casos têm menos de 0,5 módulo fiscal.</td></tr></tbody></table></div>`;
  }
};
/* Passo 1: entender */
function passo1(c, e) {
  main.innerHTML = `${barraPassos(1)}<h2>${c.produtor}, você tem ${c.app_ha > 0 ? 'duas pendências' : 'uma pendência'} no CAR</h2>
  <div class="cartao pend"><h3>⚠ Seu desenho entra no terreno do vizinho</h3><p>${textoSobreposicao(c)}</p>
  <button class="btn sec" onclick="falar(textoSobreposicao(caso('${c.id}')))">🔊 Ouvir</button>
  <p class="lei">Base: Decreto 7.830/2012, art. 7º (o órgão pode pedir correções) e Lei 12.651/2012, art. 29. O CAR não é título de propriedade: ele só registra o que cada um declara.</p></div>
  <div id="m1" class="mapa" role="group" aria-label="Mapa: seu terreno em azul, o do vizinho tracejado e a área em conflito em vermelho. O texto acima descreve o mesmo."></div>${legendaMapa()}
  ${c.app_ha > 0 ? `<div class="cartao pend app"><h3>🌊 Beira de rio sem mata (APP)</h3><p>${textoAPP(c)}</p>
  <button class="btn sec" onclick="falar(textoAPP(caso('${c.id}')))">🔊 Ouvir</button>
  <p class="lei">Base: Lei 12.651/2012, art. 4º (APP) e art. 61-A ${faixaRecompor(c.mf_a).par} (faixa mínima para quem já usava antes de 22/07/2008).</p></div>` : ''}
  <div class="cartao"><b>E se eu não responder?</b><p>O cadastro fica parado na análise e, passado o prazo, pode ser cancelado. Sem CAR em dia, fica mais difícil pegar crédito rural (Pronaf) e aderir ao PRA. Nesta etapa não há multa.</p>
  <p class="lei">Base: Decreto 7.830/2012, art. 7º, § 1º (sem a correção no prazo, a inscrição pode ser cancelada).</p></div>
  <a class="btn grande" href="#caso/${c.id}/2">Entendi, quero resolver →</a>`;
  criarMapa('m1', c);
}
/* Passo 2: decidir */
function passo2(c, e) {
  main.innerHTML = `${barraPassos(2)}<h2>O que você quer fazer?</h2><div class="coluna">
  <button class="btn grande verde" onclick="decidir('${c.id}','concordar')">✔ Concordo<br><span style="font-weight:400;font-size:.9rem">O mapa está certo. Quero acertar o desenho.</span></button>
  <button class="btn grande" onclick="decidir('${c.id}','ajustar')">✎ Quero ajustar no campo<br><span style="font-weight:400;font-size:.9rem">A divisa é outra. Vou mostrar onde é a cerca.</span></button>
  <button class="btn grande vermelho" onclick="decidir('${c.id}','contestar')">✖ Não concordo<br><span style="font-weight:400;font-size:.9rem">Meu desenho está certo e tenho como provar.</span></button></div>
  <p><a href="#caso/${c.id}/1">← Voltar</a></p>`;
}
window.decidir = (id, d) => { const e = est(id); if (!e.decisaoData) e.decisaoData = agora(); e.decisao = d; e.sub = null; e.geomNova = null; e.geomVizNova = null; salvar(); location.hash = `#caso/${id}/3`; };

/* Passo 3: resolver */
function passo3(c, e) {
  if (!e.decisao) { location.hash = `#caso/${c.id}/2`; return; }
  if (e.decisao === 'concordar') return p3Concordar(c, e);
  if (e.decisao === 'ajustar') return p3Ajustar(c, e);
  return p3Contestar(c, e);
}
function p3Concordar(c, e) {
  main.innerHTML = `${barraPassos(3)}<h2>Como acertar a área em conflito?</h2>
  <div class="coluna"><label class="cartao cx"><input type="radio" name="op" value="recuo" ${e.sub === 'recuo' ? 'checked' : ''}><span><b>A faixa é do vizinho.</b> Meu desenho recua até a divisa dele.</span></label>
  <label class="cartao cx"><input type="radio" name="op" value="vizinho" ${e.sub === 'vizinho' ? 'checked' : ''}><span><b>A faixa é minha.</b> O desenho do vizinho é que precisa recuar. Vamos conversar com ele.</span></label></div>
  <div id="m3" class="mapa" role="group" aria-label="Mapa com o desenho proposto em verde."></div>${legendaMapa(`<span><i style="background:${COR.novo}"></i>Novo desenho</span>`)}
  <div id="val" class="cartao" aria-live="polite"></div>
  <a class="btn grande" id="seguir" href="#caso/${c.id}/4">Continuar →</a>`;
  let mm = null;
  const desenhar = () => {
    const s = (document.querySelector('input[name=op]:checked') || {}).value; e.sub = s || null;
    if (s === 'recuo') { e.geomNova = diferenca(c.geom_a, c.geom_b); e.geomVizNova = null; }
    if (s === 'vizinho') { e.geomNova = null; e.geomVizNova = diferenca(c.geom_b, c.geom_a); }
    salvar();
    $('#m3').innerHTML = ''; if (mm) mm.m.remove();
    mm = criarMapa('m3', c, {geomNova: e.geomNova || null, geomViz: e.geomVizNova || null, app: false});
    $('#val').innerHTML = s === 'recuo' ? htmlMsgs(validar(e.geomNova, c)) : s === 'vizinho' ? `<p>✔ Proposta: o terreno do vizinho passa de ${n(c.area_b_ha)} para ${n(areaHa(e.geomVizNova))} ha. Ele precisa concordar no próximo passo.</p>` : '<p>Escolha uma das opções.</p>';
    $('#seguir').style.display = s ? '' : 'none';
  };
  document.querySelectorAll('input[name=op]').forEach(r => r.onchange = desenhar);
  desenhar();
}
function p3Ajustar(c, e) {
  let anel = e.geomNova ? anelPrincipal(e.geomNova) : anelPrincipal(c.geom_a), sel = 0, trilha = [], watch = null;
  main.innerHTML = `${barraPassos(3)}<h2>Ajustar a divisa</h2>
  <p>Mova os pontos amarelos até onde fica a cerca. Pode arrastar no mapa <b>ou</b> escolher o ponto na lista e usar as setas (cada toque move 1 metro) ou a sua posição no GPS.</p>
  <div id="m3" class="mapa" role="application" aria-label="Mapa de edição. Use a lista de pontos e as setas abaixo como alternativa ao arrasto."></div>${legendaMapa(`<span><i style="background:${COR.novo}"></i>Novo desenho</span><span><i style="background:${COR.trilha}"></i>Caminhada</span>`)}
  <div class="cartao"><div class="linha" style="align-items:flex-start">
    <div style="flex:1;min-width:12rem"><b>Pontos do contorno</b><div class="vert-lista" id="vl" role="group" aria-label="Pontos do contorno"></div></div>
    <div><b>Mover ponto</b><div class="setas" aria-label="Mover o ponto escolhido 1 metro">
      <span></span><button aria-label="Norte" data-d="0,1">↑</button><span></span>
      <button aria-label="Oeste" data-d="-1,0">←</button><button aria-label="Apagar ponto" data-del="1">🗑</button><button aria-label="Leste" data-d="1,0">→</button>
      <span></span><button aria-label="Sul" data-d="0,-1">↓</button><span></span></div></div></div>
    <div class="linha" style="margin-top:.6rem"><button class="btn sec" id="gpsPto">📍 Levar o ponto para onde estou (média de 5 leituras)</button></div>
    <p class="gps" id="gpsInfo" aria-live="polite">GPS: ainda não ligado.</p></div>
  <div class="cartao"><b>Caminhar a divisa (opcional)</b><p class="pequeno">Ande junto à cerca com o celular. A trilha aparece em laranja e vira prova de campo.</p>
    <div class="linha"><button class="btn sec" id="trIni">▶ Começar caminhada</button><button class="btn sec" id="trFim" disabled>■ Parar</button>
    <button class="btn sec" id="trSim">🧪 Simular caminhada (demonstração)</button></div><p class="pequeno" id="trInfo"></p></div>
  <div class="linha"><button class="btn sec" id="recuo">✂ Recuar só a área em conflito</button><button class="btn sec" id="desfazer">↺ Voltar ao desenho original</button></div>
  <div id="val" class="cartao" aria-live="polite"></div>
  <a class="btn grande" href="#caso/${c.id}/4">Salvar e continuar →</a>`;
  const mm = criarMapa('m3', c, {app: false});
  const lyNovo = L.polygon([], {color: COR.novo, weight: 4, fillOpacity: .15}).addTo(mm.m);
  const lyTr = L.polyline([], {color: COR.trilha, weight: 4}).addTo(mm.m);
  let marcadores = [];
  const icone = s => L.divIcon({className: 'vertice-icone' + (s ? ' sel' : ''), iconSize: [16, 16]});
  function redesenhar(validar_ = true) {
    lyNovo.setLatLngs(anel.map(p => [p[1], p[0]]));
    marcadores.forEach(mk => mk.remove());
    marcadores = anel.map((p, i) => L.marker([p[1], p[0]], {draggable: true, icon: icone(i === sel), keyboard: false, title: 'Ponto ' + (i + 1)})
      .on('dragend', ev => { const ll = ev.target.getLatLng(); anel[i] = [ll.lng, ll.lat]; sel = i; redesenhar(); })
      .on('click', () => { sel = i; redesenhar(false); }).addTo(mm.m));
    $('#vl').innerHTML = anel.map((p, i) => `<button aria-pressed="${i === sel}" data-i="${i}">Ponto ${i + 1}: ${p[1].toFixed(6)}, ${p[0].toFixed(6)}</button>`).join('');
    $('#vl').querySelectorAll('button').forEach(b => b.onclick = () => { sel = +b.dataset.i; redesenhar(false); });
    e.geomNova = poligono(anel); salvar();
    if (validar_) $('#val').innerHTML = htmlMsgs(validar(e.geomNova, c));
  }
  document.querySelectorAll('.setas button').forEach(b => b.onclick = () => {
    if (b.dataset.del) { if (anel.length > 3) { anel.splice(sel, 1); sel = Math.max(0, sel - 1); redesenhar(); } return; }
    const [dx, dy] = b.dataset.d.split(',').map(Number), lat = anel[sel][1];
    anel[sel] = [anel[sel][0] + dx / (111320 * Math.cos(lat * Math.PI / 180)), anel[sel][1] + dy / 110540]; redesenhar();
  });
  $('#recuo').onclick = () => { const g = diferenca(poligono(anel), c.geom_b); if (g) { anel = anelPrincipal(g); sel = 0; redesenhar(); } };
  $('#desfazer').onclick = () => { anel = anelPrincipal(c.geom_a); sel = 0; trilha = []; lyTr.setLatLngs([]); redesenhar(); };
  // GPS: média de 5 leituras para o ponto escolhido, mostrando a precisão
  $('#gpsPto').onclick = () => {
    if (!navigator.geolocation) { $('#gpsInfo').textContent = 'Este aparelho não tem GPS.'; return; }
    const leit = []; $('#gpsInfo').textContent = 'Lendo o GPS… fique parado junto à cerca.';
    const w = navigator.geolocation.watchPosition(pos => {
      leit.push(pos.coords); const pr = pos.coords.accuracy;
      $('#gpsInfo').innerHTML = `Leitura ${leit.length}/5 · precisão <span class="${pr <= 5 ? 'prec-boa' : pr <= 10 ? 'prec-media' : 'prec-ruim'}">±${pr.toFixed(0)} m</span>`;
      if (leit.length >= 5) {
        navigator.geolocation.clearWatch(w);
        const lon = leit.reduce((s, k) => s + k.longitude, 0) / 5, la = leit.reduce((s, k) => s + k.latitude, 0) / 5;
        anel[sel] = [lon, la]; redesenhar();
        e.evid.push({tipo: 'ponto GPS (média de 5)', data: agora(), lat: la, lon, precisao_m: Math.min(...leit.map(k => k.accuracy))}); salvar();
      }
    }, err => { $('#gpsInfo').textContent = 'GPS indisponível: ' + err.message; }, {enableHighAccuracy: true, maximumAge: 0, timeout: 20000});
  };
  $('#trIni').onclick = () => {
    if (!navigator.geolocation) { $('#trInfo').textContent = 'Sem GPS neste aparelho. Use a simulação.'; return; }
    trilha = []; $('#trIni').disabled = true; $('#trFim').disabled = false;
    watch = navigator.geolocation.watchPosition(pos => { trilha.push([pos.coords.longitude, pos.coords.latitude, pos.coords.accuracy]); lyTr.setLatLngs(trilha.map(p => [p[1], p[0]]));
      $('#trInfo').textContent = `${trilha.length} pontos · precisão atual ±${pos.coords.accuracy.toFixed(0)} m`; }, err => { $('#trInfo').textContent = 'GPS: ' + err.message; }, {enableHighAccuracy: true});
  };
  const fimTrilha = sim => {
    if (watch !== null) navigator.geolocation.clearWatch(watch); watch = null; $('#trIni').disabled = false; $('#trFim').disabled = true;
    if (trilha.length > 1) { e.evid.push({tipo: sim ? 'trilha GPS (simulada)' : 'trilha GPS', data: agora(), pontos: trilha.length, precisao_media_m: +(trilha.reduce((s, p) => s + p[2], 0) / trilha.length).toFixed(1), linha: trilha.map(p => [p[0], p[1]])}); salvar();
      $('#trInfo').textContent = `Caminhada salva como prova: ${trilha.length} pontos, ${n(turf.length(turf.lineString(trilha.map(p => [p[0], p[1]])), {units: 'meters'}), 0)} m.`; }
  };
  $('#trFim').onclick = () => fimTrilha(false);
  // Simulação: anda pela divisa do vizinho dentro da área em conflito, com erro de ±4 m como um celular comum
  $('#trSim').onclick = () => {
    const borda = turf.polygonToLine(feat(c.geom_sobrep)); const lin = borda.type === 'FeatureCollection' ? borda.features[0] : borda;
    const L_ = turf.length(lin, {units: 'meters'}); trilha = [];
    for (let d = 0; d <= L_; d += 5) { const p = turf.along(lin, d, {units: 'meters'}).geometry.coordinates;
      const r = () => (Math.random() - .5) * 8; trilha.push([p[0] + r() / 111000, p[1] + r() / 110540, 3 + Math.random() * 5]); }
    lyTr.setLatLngs(trilha.map(p => [p[1], p[0]])); fimTrilha(true);
  };
  redesenhar();
}
function p3Contestar(c, e) {
  main.innerHTML = `${barraPassos(3)}<h2>Mostrar que o seu desenho está certo</h2>
  <p>Junte o que tiver. Cada prova recebe data, hora, local e uma impressão digital para mostrar que não foi trocada.</p>
  <div class="cartao"><label for="foto"><b>📷 Foto da cerca, do marco ou de um documento</b></label>
  <input id="foto" type="file" accept="image/*" capture="environment" style="margin:.5rem 0">
  <p class="pequeno">Documento pode ser escritura, recibo de compra e venda, formal de partilha, termo de posse ou CCIR. A leitura automática do documento (IA) entra na próxima versão, sempre mostrando de onde tirou cada informação.</p></div>
  <div class="cartao"><label for="desc"><b>✍ Conte com suas palavras</b></label><textarea id="desc" rows="3" placeholder="Ex.: a cerca de arame está aqui desde 1998, quando meu pai comprou do Seu Raimundo."></textarea>
  <button class="btn sec" id="addTexto" style="margin-top:.5rem">Guardar relato</button></div>
  <div class="cartao"><b>Provas juntadas</b><div id="ev" aria-live="polite"></div></div>
  <a class="btn grande" href="#caso/${c.id}/4">Continuar →</a>`;
  const lista = () => { $('#ev').innerHTML = e.evid.length ? e.evid.map(v => `<p>${v.thumb ? `<img class="miniatura" src="${v.thumb}" alt="Foto juntada">` : ''} <b>${v.tipo}</b> · ${dataBR(v.data)}${v.lat ? ` · ${v.lat.toFixed(5)}, ${v.lon.toFixed(5)}` : ''}<br><span class="pequeno">SHA-256: ${(v.hash || '').slice(0, 16)}…</span>${v.texto ? '<br>“' + v.texto + '”' : ''}</p>`).join('') : '<p class="pequeno">Nenhuma ainda.</p>'; };
  $('#foto').onchange = async ev => {
    const f = ev.target.files[0]; if (!f) return;
    const buf = await f.arrayBuffer(), hash = await sha256(buf);
    const thumb = await miniatura(f);
    const reg = {tipo: 'foto', data: agora(), hash, arquivo: f.name, bytes: f.size, thumb};
    const salvarReg = () => { e.evid.push(reg); salvar(); lista(); };
    if (navigator.geolocation) navigator.geolocation.getCurrentPosition(p => { reg.lat = p.coords.latitude; reg.lon = p.coords.longitude; reg.precisao_m = p.coords.accuracy; salvarReg(); }, salvarReg, {enableHighAccuracy: true, timeout: 8000});
    else salvarReg();
  };
  $('#addTexto').onclick = async () => { const t = $('#desc').value.trim(); if (!t) return; e.evid.push({tipo: 'relato', data: agora(), texto: t, hash: await sha256(new TextEncoder().encode(t))}); salvar(); $('#desc').value = ''; lista(); };
  lista();
}
function miniatura(f) { return new Promise(r => { const im = new Image(); im.onload = () => { const cv = document.createElement('canvas'), k = 160 / Math.max(im.width, im.height); cv.width = im.width * k; cv.height = im.height * k; cv.getContext('2d').drawImage(im, 0, 0, cv.width, cv.height); r(cv.toDataURL('image/jpeg', .6)); }; im.onerror = () => r(null); im.src = URL.createObjectURL(f); }); }

/* Passo 4: vizinho */
function passo4(c, e) {
  const contest = e.decisao === 'contestar';
  const minha = e.geomNova || c.geom_a, dele = e.geomVizNova || c.geom_b, resta = areaHa(intersec(minha, dele));
  const hoje = new Date().toLocaleDateString('pt-BR');
  main.innerHTML = `${barraPassos(4)}<h2>Acertar com o vizinho, ${c.vizinho}</h2>
  <p>${contest ? 'Você contestou. Se o vizinho concordar com o seu desenho, a pendência se resolve mais rápido. Se não, a analista decide olhando as provas.' : resta < .05 ? 'Com o novo desenho, os dois terrenos não se sobrepõem mais. Combine com o vizinho para os dois enviarem juntos.' : `Ainda sobram ${n(resta)} ha em comum. O vizinho precisa ajustar o desenho dele também.`}</p>
  <div id="m4" class="mapa" role="group" aria-label="Mapa com os dois desenhos propostos."></div>${legendaMapa(`<span><i style="background:${COR.novo}"></i>Seu desenho proposto</span>`)}
  <h3>Declaração conjunta para fins do CAR</h3>
  <div class="doc" id="doc"><p style="text-align:center"><b>DECLARAÇÃO CONJUNTA DE DIVISA PARA FINS DO CADASTRO AMBIENTAL RURAL</b></p>
  <p>Nós, <b>${c.produtor}</b>, responsável pelo imóvel do CAR ${mascara(c.cod_a)}, e <b>${c.vizinho}</b>, responsável pelo imóvel do CAR ${mascara(c.cod_b)}, ambos em ${c.municipio}/${c.uf}, declaramos que ${contest ? 'reconhecemos como divisa entre os imóveis a linha desenhada por ' + c.produtor : 'concordamos com a linha de divisa entre os nossos imóveis mostrada no mapa anexo'}, e que cada um vai retificar o próprio cadastro no CAR para que os desenhos não se sobreponham.</p>
  <p>Esta declaração serve apenas como prova para o CAR, que é um cadastro declaratório (Lei 12.651/2012, art. 29). Ela não transfere propriedade nem substitui escritura, registro em cartório ou georreferenciamento certificado.</p>
  <p>${c.municipio}/${c.uf}, ${hoje}.</p>
  <p>_____________________________ ${c.produtor}<br><br>_____________________________ ${c.vizinho}</p></div>
  <div class="cartao naoimprime"><label class="cx"><input type="checkbox" id="da" ${e.decl.a ? 'checked' : ''}><span>${c.produtor} assinou (na versão final: assinatura gov.br ou no papel, com foto)</span></label>
  <label class="cx"><input type="checkbox" id="db" ${e.decl.b ? 'checked' : ''}><span>${c.vizinho} assinou</span></label>
  <button class="btn sec" onclick="window.print()">🖨 Imprimir declaração</button></div>
  <a class="btn grande naoimprime" href="#caso/${c.id}/5">Continuar →</a>`;
  criarMapa('m4', c, {geomNova: e.geomNova, geomViz: e.geomVizNova, app: false, sobrep: !e.geomNova && !e.geomVizNova});
  $('#da').onchange = ev => { e.decl.a = ev.target.checked; e.decl.data = agora(); salvar(); };
  $('#db').onchange = ev => { e.decl.b = ev.target.checked; e.decl.data = agora(); salvar(); };
}
/* Passo 5: enviar */
function passo5(c, e) {
  main.innerHTML = `${barraPassos(5)}<h2>Conferir e enviar</h2>
  <div class="cartao"><table><tbody>
  <tr><th>Produtor</th><td>${c.produtor} · CAR ${mascara(c.cod_a)}</td></tr>
  <tr><th>Decisão</th><td>${({concordar: 'Concordou com a correção', ajustar: 'Ajustou a divisa no campo', contestar: 'Não concordou e apresentou provas'})[e.decisao]}</td></tr>
  <tr><th>Área</th><td>${n(c.area_a_ha)} ha → ${n(areaHa(e.geomNova || c.geom_a))} ha</td></tr>
  <tr><th>Provas</th><td>${e.evid.length}</td></tr>
  <tr><th>Declaração com o vizinho</th><td>${e.decl.a && e.decl.b ? 'Assinada pelos dois' : e.decl.a || e.decl.b ? 'Assinada por um lado' : 'Não assinada'}</td></tr>
  </tbody></table></div>
  <h3>Conferência sem internet</h3>
  <p class="pequeno">O celular confere o desenho com os mesmos tipos de filtro do CAR pré-preenchido, antes de enviar. Assim o cadastro não volta com pendência nova.</p>
  <div id="m5" class="mapa" role="group" aria-label="Mapa com o desenho final, a APP de 30 metros e a faixa mínima a recompor. A lista abaixo descreve o mesmo."></div>
  <div class="legenda" aria-hidden="true"><span><i style="background:${COR.novo}"></i>Desenho final</span><span><i style="background:${COR.app}"></i>APP 30 m</span><span><i style="background:${COR.trilha}"></i>Faixa mínima a recompor</span></div>
  <div id="conf" class="cartao" aria-live="polite"></div>
  <p>O pacote fica guardado no aparelho e segue para o sistema oficial quando houver internet. ${navigator.onLine ? '' : '<b>Agora está sem internet: ele vai esperar na fila.</b>'}</p>
  <button class="btn grande verde" id="env">📤 Enviar retificação</button>
  <button class="btn sec" style="margin-top:.6rem" onclick="baixarPacote('${c.id}')">⬇ Baixar o pacote (GeoJSON, SIRGAS 2000)</button>
  <div id="ok" aria-live="polite"></div>`;
  // Conferência: roda no aparelho, mede o tempo e trava o envio se houver erro
  const r = conferirSemInternet(c, e);
  e.conf = {data: agora(), ms: +r.num.ms.toFixed(0), itens: r.itens.map(x => ({tipo: x.t, texto: x.m})), app_ha: r.num.app, recompor_ha: r.num.recompor, sobreposicao_ha: r.num.sobrep}; salvar();
  $('#conf').innerHTML = htmlMsgs(r.itens) + `<p class="pequeno">⏱ Conferido em ${n(r.num.ms / 1000, 2)} s neste aparelho, sem internet.</p>` +
    (r.num.bloqueia ? '<p class="erro"><b>Corrija o erro acima antes de enviar.</b></p>' : '');
  const mm = criarMapa('m5', c, {geomNova: e.geomNova || c.geom_a, geomViz: e.geomVizNova, app: false, sobrep: false});
  if (r.num.geomApp) L.geoJSON(r.num.geomApp, {style: {color: COR.app, weight: 1, fillColor: COR.app, fillOpacity: .3}}).addTo(mm.m);
  if (r.num.geomRec) L.geoJSON(r.num.geomRec, {style: {color: COR.trilha, weight: 1, fillColor: COR.trilha, fillOpacity: .5}}).addTo(mm.m);
  if (c.rios) L.geoJSON(c.rios, {style: {color: '#1e88e5', weight: 2}}).addTo(mm.m);
  if (r.num.bloqueia) $('#env').disabled = true;
  $('#env').onclick = () => {
    e.envio = {fila: agora(), status: 'fila'}; e.fim = agora(); salvar();
    $('#ok').innerHTML = `<div class="cartao ok" role="status">✔ Retificação guardada na fila de envio. ${navigator.onLine ? 'Enviando…' : 'Será enviada quando houver sinal.'}</div><a class="btn" href="#lista">Voltar aos produtores</a>`;
    processarFila();
  };
}
window.baixarPacote = id => {
  const c = caso(id), e = est(id);
  const fc = {type: 'FeatureCollection', name: 'solum_retificacao_' + id, crs: {type: 'name', properties: {name: 'urn:ogc:def:crs:EPSG::4674'}},
    metadados: {gerado_por: 'Solum Retifica (protótipo InovaCAR)', data: agora(), cod_imovel: c.cod_a, cod_imovel_vizinho: c.cod_b, decisao: e.decisao, opcao: e.sub,
      declaracao_conjunta: e.decl, evidencias: e.evid.map(v => ({...v, thumb: undefined})), conferencia_sem_internet: e.conf,
      aviso_ao_produtor: e.aviso, origem_do_acesso: e.origem, aviso: 'Pacote de retificação para o sistema oficial. Não grava no SICAR.'},
    features: [{type: 'Feature', properties: {papel: 'imovel_original', cod_imovel: c.cod_a, area_ha: c.area_a_ha}, geometry: c.geom_a},
      {type: 'Feature', properties: {papel: 'imovel_proposto', cod_imovel: c.cod_a, area_ha: +areaHa(e.geomNova || c.geom_a).toFixed(4)}, geometry: e.geomNova || c.geom_a},
      ...(e.geomVizNova ? [{type: 'Feature', properties: {papel: 'vizinho_proposto', cod_imovel: c.cod_b, area_ha: +areaHa(e.geomVizNova).toFixed(4)}, geometry: e.geomVizNova}] : []),
      ...e.evid.filter(v => v.lat).map(v => ({type: 'Feature', properties: {papel: 'evidencia', tipo: v.tipo, data: v.data, sha256: v.hash || null}, geometry: {type: 'Point', coordinates: [v.lon, v.lat]}})),
      ...e.evid.filter(v => v.linha).map(v => ({type: 'Feature', properties: {papel: 'trilha_gps', data: v.data, precisao_media_m: v.precisao_media_m}, geometry: {type: 'LineString', coordinates: v.linha}}))]};
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(fc, null, 1)], {type: 'application/geo+json'}));
  a.download = `retificacao_${id}.geojson`; a.click();
};
/* Fila de envio: simula a entrega ao sistema oficial quando há internet */
function processarFila() {
  if (!navigator.onLine) return;
  CASOS.forEach(c => { const e = est(c.id); if (e.envio && e.envio.status === 'fila') setTimeout(() => { e.envio.status = 'recebido'; e.envio.recebido = agora(); salvar(); if (location.hash.startsWith('#fila') || location.hash.startsWith('#painel')) rota(); }, 1500); });
}

/* ---------- Bloco 7. Navegação, rede e funcionamento sem internet ---------- */
function rota() {
  if (window.speechSynthesis) speechSynthesis.cancel();
  const [t, a, b, o] = (location.hash.slice(1) || 'lista').split('/');
  (telas[t] || telas.lista)(a, b, o);
  document.querySelectorAll('.nav').forEach(x => x.setAttribute('aria-current', x.dataset.ir === t || (t === 'caso' && x.dataset.ir === 'lista') ? 'page' : 'false'));
  main.focus({preventScroll: true}); window.scrollTo(0, 0);
}
Object.assign(telas, window.TELAS_AVISOS || (typeof TELAS_AVISOS !== 'undefined' ? TELAS_AVISOS : {}));
document.querySelectorAll('.nav').forEach(b => b.onclick = () => location.hash = '#' + b.dataset.ir);
function rede() { const r = $('#rede'); r.textContent = navigator.onLine ? '● Com internet' : '○ Sem internet'; r.className = 'etiqueta ' + (navigator.onLine ? 'ok' : 'alerta'); if (navigator.onLine) processarFila(); }
addEventListener('online', rede); addEventListener('offline', rede); addEventListener('hashchange', rota);
if ('serviceWorker' in navigator && location.protocol.startsWith('http')) navigator.serviceWorker.register('sw.js').catch(() => {});
rede(); rota();
