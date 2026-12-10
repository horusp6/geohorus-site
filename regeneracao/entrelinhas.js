// Entrelinhas do plantio (aba Projeto): o que fazer no espaço entre as linhas de mudas.
// Só fontes oficiais (Embrapa e Lei 12.651/2012), conferidas em 10/12/2026:
//  - PEREIRA, S. R. et al. Avaliação do uso de leguminosas no estabelecimento de espécies nativas na APA do Guariroba.
//    Campo Grande: Embrapa Gado de Corte, 2019 (Documentos 259): guandu 20 kg/ha e Crotalaria juncea 15 kg/ha a lanço.
//  - WILDNER, L. do P. Adubação verde: conceitos e modalidades de cultivo. In: LIMA FILHO, O. F. et al. (ed.).
//    Adubação verde e plantas de cobertura no Brasil. 2. ed. v. 2. Brasília: Embrapa, 2023. p. 15-40: coquetel de verão
//    (Tabela 2: feijão-de-porco 16, crotalária-júncea 5, guandu 10, mucuna-preta 16 kg/ha); manejo em pleno florescimento.
//  - PADOVAN, M. P. Adubação verde. Dourados: Embrapa Agropecuária Oeste, 2010: espécies de primavera-verão.
//  - Lei 12.651/2012, art. 61-A § 13, IV e art. 66 § 3º (texto da Câmara dos Deputados, norma atualizada).
const ENTRE_REF = {
  pereira: 'PEREIRA, S. R.; LAURA, V. A.; ARAÚJO, A. R. de; SOUZA, A. L. T. de; ZIMMER, A. H.; PIRES, F. de F. <i>Avaliação do uso de leguminosas no estabelecimento de espécies nativas na APA do Guariroba</i>. Campo Grande, MS: Embrapa Gado de Corte, 2019. (Documentos, 259).',
  wildner: 'WILDNER, L. do P. Adubação verde: conceitos e modalidades de cultivo. In: LIMA FILHO, O. F. de et al. (ed. téc.). <i>Adubação verde e plantas de cobertura no Brasil: fundamentos e prática</i>. 2. ed. Brasília, DF: Embrapa, 2023. v. 2, p. 15-40.',
  padovan: 'PADOVAN, M. P. <i>Adubação verde</i>. Dourados, MS: Embrapa Agropecuária Oeste, 2010.',
  lei: 'BRASIL. Lei nº 12.651, de 25 de maio de 2012 (Código Florestal), arts. 61-A, § 13, IV, e 66, § 3º, com redação da Lei nº 12.727/2012.',
};
const ENTRE = {
  coquetel: { n: 'Adubação verde: coquetel de leguminosas', curto: 'coquetel de adubação verde', cor: '#7cb342',
    sp: [['feijão-de-porco', 16], ['crotalária-júncea', 5], ['guandu', 10], ['mucuna-preta', 16]], ref: ['wildner', 'padovan'],
    nota: 'Mistura de verão (Embrapa, Wildner 2023). A mucuna é trepadeira: semeie só no meio da entrelinha e corte as ramas que chegarem nas mudas.' },
  guandu: { n: 'Adubação verde: guandu', curto: 'guandu', cor: '#9e9d24', sp: [['guandu', 20]], ref: ['pereira'],
    nota: 'No teste da Embrapa (Pereira et al. 2019) o guandu segurou o capim, mas as árvores cresceram pouco no 1º ano por competição: pode o guandu quando ele passar da altura das mudas.' },
  crotalaria: { n: 'Adubação verde: crotalária-júncea', curto: 'crotalária', cor: '#c0ca33', sp: [['crotalária-júncea', 15]], ref: ['pereira', 'wildner'],
    nota: 'Ciclo curto: corte em pleno florescimento, por volta de 90 dias (Wildner 2023). No teste da Embrapa (Pereira et al. 2019) o capim voltou depois que a crotalária terminou o ciclo: planeje uma 2ª semeadura ou roçada.' },
  renda: { n: 'Culturas de renda (feijão, milho, mandioca, abóbora)', curto: 'culturas de renda', cor: '#ff8f00', sp: [], ref: ['lei'], renda: true,
    nota: 'Renda nos primeiros anos, enquanto as árvores não fecham a copa. Use variedades da região e deixe a faixa das mudas livre.' },
  palha: { n: 'Só roçar o capim e deixar a palhada', curto: 'roçada com palhada', cor: '#a1887f', sp: [], ref: [],
    nota: 'Sem semente: roçar o capim das entrelinhas antes de ele sombrear as mudas e deixar a palha no chão como cobertura.' },
};
// métodos em linha que aceitam entrelinha (semeadura direta já ocupa a linha toda)
const usaEntre = k => METODOS[k] && METODOS[k].linhas && k !== 'semeadura' && METODOS[k].linhas[0] >= 2;
function entrelinhasUI(r) {
  const el = $('entre-op'); if (!el || !r.projeto) return;
  const ok = Object.values(r.projeto.zonas || {}).some(usaEntre);
  if (!ok) { el.innerHTML = ''; r.projeto.entre = ''; return; }
  if ($('q-entre')) return;   // já desenhado
  const atual = r.projeto.entre || '';
  el.innerHTML = `<div class="campo q"><label for="q-entre">O que fazer nas entrelinhas do plantio</label><select id="q-entre"><option value="">Nada (só coroamento das mudas)</option>${Object.entries(ENTRE).map(([k, o]) => `<option value="${k}" ${k === atual ? 'selected' : ''}>${o.n}</option>`).join('')}</select></div><p class="fonte" id="entre-dica"></p>`;
  const dica = () => { const o = ENTRE[$('q-entre').value]; $('entre-dica').textContent = o ? o.nota + ' Aparece no desenho do projeto como linha tracejada.' : 'Opcional: adubação verde, culturas de renda ou palhada no espaço entre as linhas de mudas.'; };
  $('q-entre').onchange = e => { r.projeto.entre = e.target.value; dica(); if (r.projeto.geo && typeof desenharProjeto === 'function') desenharProjeto(r); };
  dica();
}
// área semeável: entrelinha menos 0,5 m livre de cada lado da linha de mudas (coroamento), ou seja (a − 1)/a da área
function entreArea(r) {
  const res = r.projeto.resumo || {}; let ha = 0;
  for (const [k, v] of Object.entries(res)) if (usaEntre(k)) { const a = METODOS[k].linhas[0]; ha += v.ha * (a - 1) / a; }
  return ha;
}
function entreSementes(r) {   // para a parte financeira: kg de semente por espécie
  const o = ENTRE[r.projeto && r.projeto.entre]; if (!o || !o.sp.length) return null;
  const ha = entreArea(r); if (!ha) return null;
  return { ha, itens: o.sp.map(([n, kg]) => ({ n, kg: Math.ceil(kg * ha * 10) / 10 })), total: Math.ceil(o.sp.reduce((s, [, kg]) => s + kg, 0) * ha * 10) / 10 };
}
const fmtKg = v => v.toLocaleString('pt-BR', { maximumFractionDigits: 1 });
function entrelinhasTexto(r, EL) {
  const S = entreSementes(r), ha = entreArea(r), z = r.projeto.q || {}, obj = z.obj;
  const passos = [
    EL.sp.length ? 'Semeie no começo da estação chuvosa da região, junto com o plantio das mudas ou logo depois (as leguminosas citadas são de primavera-verão e pedem chuva e calor).'
      : EL.renda ? 'Plante no começo da estação chuvosa da região, junto com o plantio das mudas.' : 'Roce o capim das entrelinhas antes de ele alcançar a altura das mudas, sempre na estação de crescimento.',
    'Deixe 0,5 m livre de cada lado da linha de mudas: a coroa da muda não pode ter competição.',
    ...(EL.sp.length ? ['Semeie em sulco raso ou a lanço só no meio da entrelinha e cubra de leve.', 'Corte ou acame a adubação verde no florescimento e deixe a palha no chão, sem queimar e sem levar embora.'] : []),
    ...(EL.renda ? ['Plante a cultura em fileiras no meio da entrelinha, sem adubo que chegue às mudas e sem herbicida perto delas.', 'Colha e devolva a palha ao chão; pare quando as copas das árvores começarem a fechar.'] : []),
    'Trepadeiras (mucuna, abóbora, feijão de rama) ficam longe das mudas: no teste da Embrapa o calopogônio se enrolou nas mudas (Pereira et al. 2019).',
    ...(EL.sp.length ? ['O ganho medido pela Embrapa foi no controle do capim, não na melhora do solo no primeiro ano (Pereira et al. 2019).'] : []),
  ];
  const legal = EL.renda ? `<p class="fonte">⚠ Regra legal: em <b>Reserva Legal</b>, a recomposição pode usar plantio intercalado de nativas com exóticas ou frutíferas em sistema agroflorestal, com as exóticas em no máximo 50% da área a recuperar (Lei 12.651/2012, art. 66, § 3º). Em <b>APP</b>, o plantio intercalado de espécies lenhosas, perenes ou de ciclo longo, exóticas com nativas, em até 50% da área, só vale para pequena propriedade ou posse rural familiar (art. 61-A, § 13, IV). A lei não cita culturas anuais nas entrelinhas: confirme com o órgão ambiental do estado antes de plantar${obj === 'app' || obj === 'rl' ? ', principalmente porque o objetivo marcado é ' + (obj === 'app' ? 'APP' : 'Reserva Legal') : ''}. Para SAF completo, use o módulo de SAF quando ele estiver disponível.</p>` : '';
  const refs = [...new Set([...EL.ref, 'pereira'])];
  return `<h2>Entrelinhas: ${EL.curto}</h2>
    <p class="sub">${EL.nota}${ha ? ` Área útil das entrelinhas: <b>${fmtHa(ha)}</b> (descontada a faixa livre das mudas).` : ''}</p>
    ${S ? `<table><tr><th>Semente</th><th class="c">kg/ha</th><th class="c">kg no projeto</th></tr>${S.itens.map((s, i) => `<tr><td>${s.n}</td><td class="c">${fmtKg(EL.sp[i][1])}</td><td class="c">${fmtKg(s.kg)}</td></tr>`).join('')}<tr><td><b>Total</b></td><td></td><td class="c"><b>${fmtKg(S.total)}</b></td></tr></table>` : ''}
    <p><b>Como implantar</b></p><ol class="fonte">${passos.map(t => `<li>${t}</li>`).join('')}</ol>${legal}
    ${refs.length ? `<p class="fonte">Fontes: ${refs.map(k => ENTRE_REF[k]).join(' ')}</p>` : ''}`;
}
