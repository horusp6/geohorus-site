// Parte financeira do projeto (aba Projeto): estimativa de custo por ano a partir do projeto desenhado.
// Custos unitários = os mesmos do PRAD completo (valores de referência dos PRADs da GEO HORUS em 2026; cotar na região).
const brlF = v => 'R$ ' + Number(v).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
function itensFinanceiro(r, anos) {
  const P = r.projeto, res = P.resumo || {}, q = P.q || {};
  const mudas = Object.values(res).reduce((s, v) => s + (v.mudas || 0), 0), mProd = Math.ceil(mudas * 1.1);
  const ha = Object.entries(res).filter(([k]) => k !== 'conservar' && k !== 'nada').reduce((s, [, v]) => s + v.ha, 0) || r.areaHa;
  const per = P.cerca_m || P.aceiro_m || 0, pes = (x, por) => Math.max(1, Math.ceil(x / por)), ano1 = v => [v], todo = v => Array(anos).fill(v), depois = v => [0, ...Array(anos - 1).fill(v)];
  const c = typeof cercaPRAD === 'function' ? cercaPRAD() : null;
  return { mudas, mProd, ha, itens: [
    ...(mudas ? [['Produção de mudas'], ['Substrato (1,5 kg por muda)', 'kg', .31, ano1(mProd * 1.5)], ['Sacos plásticos 15 × 25 cm', 'un.', .06, ano1(mProd)], ['Tela de sombreamento', 'un.', 200, ano1(Math.max(1, Math.ceil(mProd / 5000)))],
      ['Reservatório de água 3.000 L', 'un.', 1000, ano1(1)], ['Mão de obra do viveiro (550 mudas por pessoa·mês)', 'pessoa·mês', 1000, ano1(pes(mProd, 550))]] : []),
    ['Implantação'], ['Placas de sinalização', 'un.', 100, ano1(Math.max(2, Math.ceil(ha / 5)))], ['Ferramentas e EPI da equipe (3 pessoas)', 'vb.', 1300, ano1(1)], ['Isca formicida (combate prévio)', 'kg', 3.5, ano1(Math.max(1, Math.ceil(ha * 1.6)))],
    ...(mudas ? [['Calcário e adubo de plantio (0,2 kg por cova)', 't', 800, ano1(Math.max(.1, +(mudas * .2 / 1000).toFixed(2)))], ['Covas, plantio e coroamento (680 mudas por pessoa·mês)', 'pessoa·mês', 1000, ano1(pes(mudas, 680))]] : []),
    ...(P.cerca_m ? [[c ? c.desc : 'Cerca no perímetro (arame liso, 4 fios)', 'm', c && c.rm != null ? +c.rm.toFixed(2) : null, ano1(P.cerca_m)]] : []),
    ...((S => S ? S.itens.map(s => [`Semente de ${s.n} para as entrelinhas`, 'kg', null, ano1(s.kg)]) : [])(typeof entreSementes === 'function' ? entreSementes(r) : null)),
    ...(P.aceiro_m ? [['Aceiro de 3 m no perímetro (abertura e manutenção)', 'pessoa·mês', 1000, [pes(per, 1500), ...Array(anos - 1).fill(pes(per, 3000))]]] : []),
    ['Manutenção'], ...(mudas ? [[`Replantio de ${Math.ceil(mudas * .1).toLocaleString('pt-BR')} mudas (10%, já produzidas)`, 'pessoa·mês', 1000, [0, pes(mudas * .1, 680)]]] : []),
    ['Isca formicida (manutenção)', 'kg', 3.5, depois(Math.max(2, Math.ceil(ha * 1.1)))], ['Tratos culturais (coroamento, roçada, adubação de cobertura)', 'pessoa·mês', 1000, depois(Math.max(2, Math.ceil(ha * .85)))],
    ['Acompanhamento técnico'], ['Responsável técnico (implantação, manutenção e monitoramento)', 'pessoa·mês', 3000, todo(1).map((v, i) => i ? 1 : 2)], ['Relatórios semestrais de monitoramento', 'relatório', 1500, todo(2)],
  ] };
}
function financeiroProjeto(r) {
  const el = $('proj-fin'); if (!el || !r.projeto || !r.projeto.resumo) return;
  const anos = +(el.dataset.anos || 3), F = itensFinanceiro(r, anos), totAno = Array(anos).fill(0); let aviso = false;
  const lin = F.itens.map(l => { if (l.length === 1) return `<tr class="grupo"><td colspan="${anos + 4}">${l[0]}</td></tr>`;
    const [at, un, cu, qs] = l; let tot = 0;
    if (cu == null) { aviso = true; const qt = qs.reduce((a, b) => a + (b || 0), 0);   // sem preço oficial: quantidade e "a cotar"
      return `<tr><td>${at} <small>(${qt.toLocaleString('pt-BR', { maximumFractionDigits: 1 })} ${un})</small></td><td class="c">${un}</td><td class="c">a cotar</td>${Array.from({ length: anos }, (_, i) => qs[i] ? '<td class="c">a cotar</td>' : '<td class="c">—</td>').join('')}<td class="c">a cotar</td></tr>`; }
    const cel = Array.from({ length: anos }, (_, i) => { const v = (qs[i] || 0) * cu; totAno[i] += v; tot += v; return v ? `<td class="n">${brlF(v).slice(3)}</td>` : '<td class="c">—</td>'; }).join('');
    return `<tr><td>${at}</td><td class="c">${un}</td><td class="n">${brlF(cu).slice(3)}</td>${cel}<td class="n"><b>${brlF(tot).slice(3)}</b></td></tr>`; }).join('');
  const total = totAno.reduce((a, b) => a + b, 0);
  el.innerHTML = `<h2>Parte financeira (estimativa)</h2>
    <div class="campo q so-tela"><label for="fin-anos">Duração (implantação + manutenção)</label><select id="fin-anos">${[2, 3, 4, 5].map(a => `<option value="${a}" ${a === anos ? 'selected' : ''}>${a} anos</option>`).join('')}</select></div>
    <p class="sub">Custo total estimado${aviso ? ' (sem os itens a cotar)' : ''}: <b>${brlF(total)}</b>, ou <b>${brlF(total / F.ha)} por hectare</b> com intervenção${F.mudas ? ` e <b>${brlF(total / F.mudas)} por muda plantada</b>` : ''}. Ano 1: ${brlF(totAno[0])}.</p>
    <div class="fin-rol"><table class="fin"><tr><th>Item</th><th class="c">Unid.</th><th class="c">R$ unit.</th>${totAno.map((_, i) => `<th class="c">Ano ${i + 1}</th>`).join('')}<th class="c">Total</th></tr>${lin}
      <tr><td><b>Total (R$)</b></td><td></td><td></td>${totAno.map(v => `<td class="n"><b>${brlF(v).slice(3)}</b></td>`).join('')}<td class="n"><b>${brlF(total).slice(3)}</b></td></tr></table></div>
    <p class="fonte">${F.mudas ? `${F.mudas.toLocaleString('pt-BR')} mudas mais 10% de replantio = ${F.mProd.toLocaleString('pt-BR')} mudas produzidas em viveiro próprio. ` : ''}Custos unitários de referência dos PRADs da GEO HORUS (2026), os mesmos do PRAD completo; cotar na região antes de orçar. Não inclui frete, impostos nem compra de terra.${aviso ? ' Itens "a cotar" não entram no total: não há preço oficial de referência. Para a cerca, ponha os preços da região na calculadora de cerca (aba Relatório).' : ''}</p>`;
  $('fin-anos').onchange = e => { el.dataset.anos = e.target.value; financeiroProjeto(r); };
}
