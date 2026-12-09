// protocolo.js · Protocolo de monitoramento por estado, metas, manejo adaptativo e parcelas 25 × 4 m.
// Bases conferidas:
//  - IN Ibama nº 14/2024: arts. 33 (indicadores), 35 (seguir protocolos estaduais), 52–53 (manutenção), 56–60 (monitoramento,
//    relatórios semestrais no PRAD Completo e anuais no Simplificado, mínimo de 3 anos), 64 (manejo adaptativo).
//  - SP: Resolução SMA nº 32/2014, Anexo I (valores intermediários de referência aos 3, 5, 10, 15 e 20 anos; níveis crítico,
//    mínimo e adequado, art. 17) e Portaria CBRN nº 01/2015 (parcelas de 25 × 4 m, nº = ha + 4, máx. 50; ≤ 1 ha = 5;
//    cobertura pela linha central; regenerantes nativos lenhosos com altura ≥ 50 cm e CAP < 15 cm).
//  - AL (busca no site do IMA, 08/12/2026): Termo de Referência de PRAD do IMA (arquivo publicado em 06/2025; texto baseado na
//    IN Ibama 4/2011; licenciamento pela Res. CEPRAM 10/2018), item 12 Monitoramento (amostragem, vistoria, fotos, SR) e item 13
//    cronograma semestral; IN IMA 02/2023 (CAR/PRA) arts. 29 (PRADA; simplificado até 4 MF), 34 (RL em 20 anos), 38 (relatório
//    final), 47 e 48 (vistoria por amostragem, relatórios, imagens de satélite). Sem valores numéricos de indicadores.
//  - Sugestão (não é norma): regra prática do Prof. Ricardo Viani (aula de Métodos de Restauração, 28/11/2026): esperar 1 a 3 anos
//    sem uso e medir; com 3.000 ou mais regenerantes nativos/ha acima de 50 cm, conduzir a regeneração.
'use strict';

// Anexo I da Resolução SMA 32/2014: [anos, cobertura % (mín, adequado), densidade ind/ha (mín, adeq), espécies (mín, adeq)]
// "mín" = início da faixa mínima (abaixo = crítico); "adeq" = acima disso é adequado.
const SMA32 = {
  floresta: { n: 'florestas ombrófilas e estacionais, restinga florestal, mata ciliar', t: [[3, [15, 80], [0, 200], [0, 3]], [5, [30, 80], [200, 1000], [3, 10]], [10, [50, 80], [1000, 2000], [10, 20]], [15, [70, 80], [2000, 2500], [20, 25]], [20, [80, 80], [3000, 3000], [30, 30]]] },
  cerrado: { n: 'cerradão e cerrado stricto sensu', t: [[3, [15, 80], [0, 200], [0, 3]], [5, [30, 80], [200, 500], [3, 10]], [10, [50, 80], [500, 1000], [10, 15]], [15, [70, 80], [1000, 1500], [15, 20]], [20, [80, 80], [2000, 2000], [25, 25]]] },
  aberta: { n: 'manguezal e formações abertas ou campestres (só cobertura)', t: [[3, [15, 80]], [5, [30, 80]], [10, [50, 80]], [15, [70, 80]], [20, [80, 80]]] },
};
const PROTOCOLOS = {
  SP: { nome: 'São Paulo', norma: 'Resolução SMA nº 32/2014 e Portaria CBRN nº 01/2015', valores: true, txt: 'Protocolo oficial: 3 indicadores (cobertura do solo com vegetação nativa, densidade e número de espécies de regenerantes nativos), medidos aos 3, 5, 10, 15 e 20 anos, em parcelas de 25 × 4 m.' },
  AL: { nome: 'Alagoas', norma: 'Termo de Referência de PRAD do IMA/AL e IN IMA nº 02/2023 (CAR e PRA), com a IN Ibama nº 14/2024', valores: false, txt: 'Alagoas tem regras próprias de forma, mas não tem valores de referência. O Termo de Referência de PRAD do IMA pede métodos de monitoramento capazes de mostrar sucesso ou insucesso: amostragem, vistoria no local, fotografias e, se preciso, sensoriamento remoto. Pede também cronograma físico-financeiro por semestre (1º ao 3º ano e anos seguintes), com a entrega dos relatórios. No PRA, a IN IMA nº 02/2023 prevê PRADA (simplificado até 4 módulos fiscais), relatório final e acompanhamento por relatórios, imagens de satélite e vistorias por amostragem (arts. 29, 38, 47 e 48). A IN do PRA está em revisão. Como não há números oficiais, dá para usar os valores de São Paulo como referência técnica.' },
};
const PROT_OUTRO = { nome: '', norma: 'IN Ibama nº 14/2024', valores: false, txt: 'Protocolo deste estado ainda não cadastrado na plataforma (os estados entram aos poucos). Vale a IN Ibama nº 14/2024, que manda seguir o protocolo do órgão estadual quando houver (art. 35). Como referência técnica, dá para usar os valores da norma de São Paulo.' };
const protUF = uf => PROTOCOLOS[uf] || { ...PROT_OUTRO, nome: uf || 'estado não identificado' };

// valores esperados para a idade: a linha do Anexo I com prazo igual ou logo abaixo da idade (antes de 3 anos, usa a de 3)
function esperadoSMA(veg, idade) { const T = SMA32[veg].t; let l = T[0]; for (const x of T) if (idade >= x[0]) l = x; return l; }
function nivelSMA(v, faixa) { if (!Number.isFinite(v) || !faixa) return null; const [mn, ad] = faixa; return v > ad ? 'adequado' : mn === ad || (mn > 0 && v < mn) ? 'crítico' : 'mínimo'; }
const ACAO = {
  'crítico': 'readequar o projeto: adensamento ou enriquecimento (mudas ou semeadura), controle de capim e formigas, e achar a causa (fogo, gado, solo).',
  'mínimo': 'ações corretivas pontuais (replantio, enriquecimento, controle de invasoras) e nova medição no próximo relatório.',
  'adequado': 'seguir a manutenção prevista.',
};

// ---------- Diagnóstico: protocolo do estado, metas, manejo adaptativo e regra de decisão ----------
function protDiag(r) {
  const el = $('prot-diag'); if (!el || !r || atual !== r) return;
  const uf = r.bases && r.bases.uf, P = protUF(uf), num = id => { const v = $(id) && $(id).value; return v === '' || v == null ? NaN : +v; };
  const reg = num('c-reg'), esp = num('c-esp'), cob = num('c-cob'), idade = num('c-idade'), veg = ($('c-veg') || {}).value || 'floresta', usarRef = P.valores || ($('c-ref') && $('c-ref').checked);
  let tabela = '';
  if (usarRef && Number.isFinite(idade) && [reg, esp, cob].some(Number.isFinite)) {
    const l = esperadoSMA(veg, idade), linhas = [['Cobertura do solo com vegetação nativa', cob, l[1], '%'], ['Regenerantes nativos', reg, l[2], '/ha'], ['Espécies nativas regenerantes', esp, l[3], '']].filter(x => x[2] && Number.isFinite(x[1]));
    const niveis = linhas.map(([, v, f]) => nivelSMA(v, f)), pior = ['crítico', 'mínimo', 'adequado'].find(n => niveis.includes(n));
    tabela = `<table class="bases-t"><tr><th>Indicador (${l[0]} anos)</th><th>Medido</th><th>Esperado</th><th>Nível</th></tr>${linhas.map(([n, v, f, u], j) => `<tr><td>${n}</td><td>${v.toLocaleString('pt-BR')}${u}</td><td>${f[0] ? 'crítico < ' + f[0].toLocaleString('pt-BR') + ' · ' : ''}adequado > ${f[1].toLocaleString('pt-BR')}${u}</td><td><span class="selo ${{ 'adequado': 'f', 'mínimo': 'a', 'crítico': 'r' }[niveis[j]]}">${niveis[j]}</span></td></tr>`).join('')}</table>
      ${pior ? `<p class="nota"><b>Manejo adaptativo:</b> ${ACAO[pior]}</p>` : ''}
      <p class="fonte">Valores intermediários de referência da Resolução SMA nº 32/2014 (SP), Anexo I, para ${SMA32[veg].n}${P.valores ? '' : ', usados aqui como referência técnica'}. Níveis: art. 17. Manejo adaptativo: IN Ibama nº 14/2024, art. 64.</p>`;
  }
  // regra de decisão (sugestão do professor, não é norma)
  let regra = '';
  if (Number.isFinite(reg)) regra = `<p class="nota"><b>Sugestão de método:</b> ${reg >= 3000 ? 'há regenerantes suficientes para <b>conduzir a regeneração natural</b> (cercar, tirar o fator de degradação, controlar o capim).' : reg >= 1000 ? 'regeneração parcial: <b>conduzir e adensar</b> onde falta, ou enriquecer com espécies que não chegam sozinhas.' : 'pouca regeneração: <b>plantio ou semeadura</b>. Se a área parou de ser usada há menos de 1 a 3 anos, vale esperar esse tempo e medir de novo antes de decidir.'} <span class="fonte">Limiar prático de 3.000 regenerantes nativos/ha acima de 50 cm, citado pelo Prof. Ricardo Viani (UFSCar) na aula de Métodos de Restauração (2026). É sugestão, não norma; os critérios da Embrapa (tabela acima) continuam valendo.</span></p>`;
  const bioma = ((r.bases && r.bases.temas || []).find(t => t.id === 'bioma') || { itens: [] }).itens.map(i => i.rotulo).join(' ');
  const avisoBioma = /caatinga/i.test(bioma) ? '<p class="fonte">Caatinga: os valores de referência de São Paulo são de floresta e cerrado e não servem bem aqui. Na região, mudas de raiz longa (tubos maiores) e plantio no início das chuvas costumam pesar mais que a densidade.</p>' : /pampa|pantanal/i.test(bioma) ? '<p class="fonte">Este bioma tem formações abertas: use a opção “formação aberta” e confira com o órgão estadual.</p>' : '';
  el.innerHTML = `<p class="sub"><b>Protocolo de ${esc(P.nome)}</b> · ${esc(P.norma)}. ${esc(P.txt)}</p>
    ${P.valores ? '' : `<label class="chk"><input type="checkbox" id="c-ref"${$('c-ref') && $('c-ref').checked ? ' checked' : ''}> comparar com os valores de referência de São Paulo (SMA 32/2014)</label>`}
    ${tabela}${regra}${avisoBioma}`;
  if ($('c-ref')) $('c-ref').onchange = () => protDiag(r);
}

// ---------- Campo: modo protocolo oficial 25 × 4 m ----------
const PARC_CBRN = [{ k: 'P', n: 'Parcela', w: 4, l: 25, cor: '#ffffff', o: 'Linha central de 25 m: medir com a trena os trechos cobertos por copa de nativas. Na faixa de 2 m de cada lado: contar regenerantes nativos lenhosos com altura ≥ 50 cm e CAP < 15 cm e anotar as espécies.' }];
function comNiveis(nv, fn) { const guard = NIVEIS.splice(0, NIVEIS.length, ...nv); try { return fn(); } finally { NIVEIS.splice(0, NIVEIS.length, ...guard); } }
async function comNiveisAsync(nv, fn) { const guard = NIVEIS.splice(0, NIVEIS.length, ...nv); try { return await fn(); } finally { NIVEIS.splice(0, NIVEIS.length, ...guard); } }
const nCBRN = ha => ha <= 1 ? 5 : Math.min(50, Math.ceil(ha) + 4);
function seletorCampo(r) { return `<label for="cp-modo">Modelo de parcela</label><select id="cp-modo"><option value="aninhada"${r.campoModo !== 'cbrn' ? ' selected' : ''}>1. Parcela aninhada, com subparcelas (diagnóstico completo)</option><option value="cbrn"${r.campoModo === 'cbrn' ? ' selected' : ''}>2. Parcela 25 × 4 m (protocolo oficial de SP, CBRN 01/2015)</option></select>${explicaProtocolos()}`; }
// os dois modelos de parcela, lado a lado, para escolher
function explicaProtocolos() {
  return `<details class="prot-exp" style="grid-column:1/-1"><summary>Qual modelo usar? Entenda os dois</summary>
  <div class="viv-rol"><table>
    <tr><th></th><th>1. Parcela aninhada</th><th>2. Parcela 25 × 4 m</th></tr>
    <tr><td><b>Para quê</b></td><td>Diagnóstico completo <b>antes</b> do projeto: descreve a estrutura da vegetação que já existe (árvores, regenerantes, plântulas e capim) e mostra se dá para conduzir a regeneração ou se é preciso plantar.</td><td><b>Acompanhamento e monitoramento</b> depois da implantação: mede os 3 indicadores oficiais e compara com valores de referência por idade do projeto.</td></tr>
    <tr><td><b>Desenho</b></td><td>Parcela de 10 × 50 m (ajustável) com 3 subparcelas no canto: 5 × 5 m, 2 × 2 m e 1 × 1 m.</td><td>Faixa de 25 × 4 m (100 m²) com uma linha central de 25 m.</td></tr>
    <tr><td><b>O que medir</b></td><td>Parcela: árvores com DAP ≥ 5 cm (espécie, DAP, altura). 5 × 5 m: regenerantes lenhosos ≥ 1 m. 2 × 2 m: plântulas de 30 cm a 1 m. 1 × 1 m: % de capim, invasoras e solo exposto.</td><td>Linha de 25 m: trechos com copa de nativas (vira % de cobertura). Faixa de 2 m de cada lado: regenerantes nativos lenhosos com altura ≥ 50 cm e CAP < 15 cm, e as espécies.</td></tr>
    <tr><td><b>Quantas parcelas</b></td><td>Você escolhe (a sugestão cresce com a área). A norma não fixa tamanho nem número: justificar no projeto.</td><td>Área em hectares + 4, no máximo 50 (até 1 ha: 5).</td></tr>
    <tr><td><b>Resultado</b></td><td>Regenerantes por hectare, nº de espécies, cobertura de invasoras e estrutura. Alimenta o potencial de regeneração (critérios do roteiro da Embrapa, Documentos 373).</td><td>Cobertura nativa (%), densidade de regenerantes (ind./ha) e riqueza, com nível crítico, mínimo ou adequado aos 3, 5, 10, 15 e 20 anos.</td></tr>
    <tr><td><b>Base</b></td><td>Amostragem com parcelas aninhadas (método usual de inventário e fitossociologia); indicadores do Documentos 373 (Embrapa, 2021).</td><td>Portaria CBRN nº 01/2015 e Resolução SMA nº 32/2014 (São Paulo). Em Alagoas não há protocolo com valores: dá para usar como referência técnica, dizendo isso no PRAD.</td></tr>
  </table></div>
  <p class="fonte">Na prática: use a 1 para decidir o método (diagnóstico) e a 2 para provar ao órgão que a área está se recuperando (relatórios de monitoramento).</p></details>`;
}
function ligarSeletorCampo(r) { if ($('cp-modo')) $('cp-modo').onchange = () => { r.campoModo = $('cp-modo').value; limparCampo(); if (r.campo) { r.campo.parcelas = null; r.campo.dados = {}; } abrirCampo(r); }; }
function abrirCampoCBRN(r) {
  r.campo = r.campo || { n: nCBRN(r.areaHa), parcelas: null, dados: {} }; const n = nCBRN(r.areaHa);
  $('t-campo-corpo').innerHTML = `<p class="sub">Protocolo oficial de São Paulo (Portaria CBRN nº 01/2015): parcelas de <b>25 × 4 m</b> (100 m²) com uma linha central de 25 m, sorteadas na área. Número de parcelas: área em hectares + 4, no máximo 50 (até 1 ha: 5). Aqui: <b>${n}</b>.</p>
    <div class="campo q">${seletorCampo(r)}</div>
    <div class="botoes"><button class="forte" id="cp-sortear">Sortear ${n} parcelas no mapa</button><button id="cp-kml" disabled>Baixar KML</button><button id="cp-ficha" disabled>Ficha de campo (PDF)</button></div>
    <div id="cp-res"></div>
    <p class="fonte">Cobertura (%) = soma dos trechos da linha com copa de nativas ÷ 25 m. Densidade (ind/ha) = regenerantes na parcela × 100. Riqueza = lista única de espécies nativas regenerantes de todas as parcelas. Foto de ponto fixo: no início da linha, olhando para o fim, sempre na mesma direção, e uma do chão.</p>`;
  ligarSeletorCampo(r);
  $('cp-sortear').onclick = () => { r.campo.n = n; if (r.campo.parcelas) semente++; r.campo.parcelas = comNiveis(PARC_CBRN, () => sortearParcelas(r, n)); r.campo.dados = {}; mostrarCBRN(r); };
  $('cp-kml').onclick = () => comNiveis(PARC_CBRN, () => baixarKML(r));
  $('cp-ficha').onclick = () => fichaCBRN(r);
  if (r.campo.parcelas) mostrarCBRN(r);
}
function mostrarCBRN(r) {
  const P = r.campo.parcelas; comNiveis(PARC_CBRN, () => desenharParcelas(r));
  $('cp-kml').disabled = $('cp-ficha').disabled = !P.length; $('cp-sortear').textContent = 'Sortear de novo';
  $('cp-res').innerHTML = `<h2>${P.length} parcelas sorteadas</h2>${r.campo.n - P.length > 0 ? `<p class="fonte">${r.campo.n - P.length} não couberam (área estreita).</p>` : ''}
    <table class="cp-t"><tr><th>Parcela</th><th class="c">Copa nativa na linha (m de 25)</th><th class="c">Regenerantes (nº)</th></tr>
    ${P.map(p => `<tr><td><b>${p.id}</b><br><span class="fonte">${p.lat.toFixed(5)}, ${p.lng.toFixed(5)}</span></td>${['cob', 'reg'].map(c => `<td class="c"><input data-p="${p.id}" data-c="${c}" type="number" inputmode="decimal" min="0" ${c === 'cob' ? 'max="25" step="0.1"' : ''} value="${(r.campo.dados[p.id] || {})[c] ?? ''}" aria-label="${p.id} ${c}"></td>`).join('')}</tr>`).join('')}</table>
    <div class="campo q"><label for="cp-riq">Espécies nativas regenerantes (lista única, todas as parcelas)</label><input id="cp-riq" type="number" inputmode="numeric" min="0" value="${r.campo.riq ?? ''}"></div>
    <div id="cp-sint"></div>`;
  const sint = () => {
    const ds = Object.values(r.campo.dados), cob = ds.map(d => d.cob).filter(Number.isFinite), reg = ds.map(d => d.reg).filter(Number.isFinite);
    const v = { cob: cob.length ? Math.round(media(cob.map(x => Math.min(25, x) / 25 * 100))) : null, reg: reg.length ? Math.round(media(reg) * 100) : null, esp: r.campo.riq ?? null };
    if (v.cob == null && v.reg == null && v.esp == null) { $('cp-sint').innerHTML = ''; return; }
    r.campo.sintese = { reg: v.reg, esp: v.esp, cob: v.cob };
    [['c-reg', v.reg], ['c-esp', v.esp], ['c-cob', v.cob]].forEach(([id, x]) => { if (x != null && $(id)) $(id).value = x; });
    $('det-campo').open = true; mostrarDiag();
    $('cp-sint').innerHTML = `<p class="nota">Até agora: cobertura nativa <b>${v.cob ?? '–'}%</b>, <b>${v.reg != null ? v.reg.toLocaleString('pt-BR') : '–'} regenerantes/ha</b> (média de ${reg.length} parcelas) e <b>${v.esp ?? '–'} espécies</b>. O Diagnóstico já foi preenchido e compara com os valores de referência.</p>`;
  };
  $('cp-res').querySelectorAll('input[data-p]').forEach(inp => inp.oninput = () => { const d = r.campo.dados[inp.dataset.p] = r.campo.dados[inp.dataset.p] || {}; d[inp.dataset.c] = inp.value === '' ? undefined : +inp.value; sint(); });
  $('cp-riq').oninput = () => { r.campo.riq = $('cp-riq').value === '' ? null : +$('cp-riq').value; sint(); };
  sint();
}
async function fichaCBRN(r) {
  await comNiveisAsync(PARC_CBRN, () => fichaCampo(r));
  // troca as tabelas da ficha aninhada pelas do protocolo
  const rel = $('relatorio'); if (!rel) return;
  rel.querySelector('h1').textContent = 'Ficha de campo: protocolo 25 × 4 m (Portaria CBRN nº 01/2015)';
  const hs = rel.querySelectorAll('h2'), oque = hs[0] && hs[0].nextElementSibling;
  if (oque && oque.tagName === 'TABLE') oque.outerHTML = `<table><tr><th>O que</th><th>Como</th></tr><tr><td><b>Linha central (25 m)</b></td><td>Esticar a trena. Somar os trechos sob copa de nativas (m). Cobertura = soma ÷ 25.</td></tr><tr><td><b>Faixa de 2 m de cada lado</b></td><td>Contar regenerantes nativos lenhosos com altura ≥ 50 cm e CAP &lt; 15 cm. Anotar as espécies.</td></tr><tr><td><b>Foto de ponto fixo</b></td><td>No início da linha, olhando para o fim, mesma direção a cada visita; e uma foto do chão.</td></tr></table>`;
  const t = rel.querySelector('table.ficha-t'); if (t) t.outerHTML = `<table class="ficha-t"><tr><th>Parcela</th><th>Lat / Lon</th><th>Copa na linha (m)</th><th>Regenerantes (nº)</th><th>Espécies</th><th>Foto (nº)</th><th>Obs.</th></tr>${r.campo.parcelas.map(p => `<tr><td><b>${p.id}</b></td><td>${p.lat.toFixed(6)}<br>${p.lng.toFixed(6)}</td><td></td><td></td><td></td><td></td><td></td></tr>`).join('')}</table>`;
  rel.querySelectorAll('p.fonte').forEach(p => { if (/Regenerantes\/ha = /.test(p.textContent)) p.textContent = 'Densidade (ind/ha) = regenerantes na parcela × 100. Cobertura (%) = copa na linha ÷ 25 × 100. Protocolo de Monitoramento de Projetos de Restauração Ecológica (Portaria CBRN nº 01/2015, SP). Prévia da GEO HORUS · Paulo Santos Neto, geógrafo · geohorus.com'; if (/Subparcelas aninhadas/.test(p.textContent)) p.textContent = 'Parcelas de 25 × 4 m com a linha central no sentido norte–sul; em plantio em linhas, o protocolo pede a linha na diagonal das linhas de plantio.'; });
}

// ---------- PRAD: acompanhamento × monitoramento, referência, carbono e rastreabilidade ----------
function protPRAD(r, f, ha, anos) {
  const uf = r.bases && r.bases.uf, P = protUF(uf), ref = P.valores || f.protocolo === 'sp';
  const veg = f.veg_ref || 'floresta', T = SMA32[veg].t;
  const tabRef = ref ? `<p class="cap">Valores de referência dos indicadores (Resolução SMA nº 32/2014, Anexo I, ${SMA32[veg].n}${P.valores ? '' : '; referência técnica, sem força normativa neste estado'})</p>
    <table><tr><th>Prazo</th><th>Cobertura nativa (%)</th>${T[0][2] ? '<th>Regenerantes nativos (ind/ha)</th><th>Espécies nativas regenerantes</th>' : ''}</tr>${T.map(l => `<tr><td>${l[0]} anos</td><td>crítico &lt; ${l[1][0]} · adequado &gt; ${l[1][1]}</td>${l[2] ? `<td>${l[2][0] ? 'crítico &lt; ' + l[2][0].toLocaleString('pt-BR') + ' · ' : ''}adequado &gt; ${l[2][1].toLocaleString('pt-BR')}</td><td>${l[3][0] ? 'crítico &lt; ' + l[3][0] + ' · ' : ''}adequado &gt; ${l[3][1]}</td>` : ''}</tr>`).join('')}</table>
    <p>Aos 20 anos, os valores de São Paulo coincidem com as duas fases de metas usadas na prática: dossel com mais de 80% de cobertura e depois regeneração com mais de 3.000 indivíduos/ha e mais de 30 espécies.</p>` : '';
  const carb = f.carbono ? `<p><b>Carbono (estimativa opcional):</b> com a taxa de 4,1 t C/ha/ano citada na aula de Ecologia da Restauração (UFSCar, 2026), a área de ${fmtHa(ha)} acumularia cerca de ${Math.round(4.1 * ha * anos).toLocaleString('pt-BR')} t C nos ${anos} anos do projeto. Isso não é crédito de carbono: em APP e Reserva Legal obrigatórias, a adicionalidade é discutível.</p><p class="nota-ed">⚠️ Conferir a fonte primária da taxa de 4,1 t C/ha/ano antes de usar este número.</p>` : '';
  return `<p><b>Três coisas diferentes:</b> (1) <b>manutenção</b> (controle de capim e formigas, replantio, aceiro) é parte da execução e segue até a área se sustentar sozinha (IN Ibama nº 14/2024, arts. 52 e 53); (2) <b>acompanhamento da técnica</b>, nos dois primeiros anos: sobrevivência das mudas, % da área com capim invasor e, se houver semeadura, % de sementes que viraram plantas; (3) <b>monitoramento</b> do resultado ecológico, a partir do 2º ou 3º ano: cobertura do solo com vegetação nativa, cobertura de copa e densidade e riqueza da regeneração natural (art. 33, § 2º). Fonte da divisão: Pacto pela Restauração da Mata Atlântica, <i>Boas práticas para o monitoramento da restauração na Mata Atlântica</i> (2026).</p>
    <p><b>Protocolo do estado (${esc(P.nome)}):</b> ${esc(P.txt)} A IN Ibama nº 14/2024 manda seguir o protocolo estadual quando houver (art. 35) e corrigir o rumo pelo manejo adaptativo quando os indicadores não chegam (art. 64).</p>
    <p><b>Fauna (opcional, se o projeto tiver objetivo de fauna):</b> gravadores de som com identificação automática de aves e anfíbios (bioacústica) e DNA ambiental de solo ou água. Os indicadores devem acompanhar os objetivos do projeto, também os de fauna, clima e água (Pacto, 2026, prática 9).</p>
    ${tabRef}${carb}`;
}
function rastreioPRAD(f) {
  if (!f.rastreio) return '';
  return `<p><b>Origem das mudas e sementes:</b> comprar de produtor inscrito no RENASEM, com nota fiscal que traga o nome científico, a quantidade e o lote. Para sementes de espécies florestais nativas, pedir a identificação do lote e a declaração da área de coleta e do número de matrizes (Lei nº 10.711/2003; IN MAPA nº 17/2017). A IN 17/2017 está em revisão no Ministério da Agricultura (Nota Técnica nº 4/2026): conferir a regra em vigor na compra. Produtores de sementes por região: sementesflorestais.org.</p>`;
}
function parcelasPRAD(r, parc) {
  if (r.campoModo !== 'cbrn') return null;
  return `<li><b>${parc.length || nCBRN(r.areaHa)} parcelas permanentes de 25 × 4 m</b> (100 m²) com linha central de 25 m, no protocolo da Portaria CBRN nº 01/2015 (SP): cobertura nativa pela linha e regenerantes nativos lenhosos com altura ≥ 50 cm e CAP &lt; 15 cm na faixa de 2 m de cada lado. Número de parcelas: área em hectares + 4, no máximo 50.</li>`;
}
