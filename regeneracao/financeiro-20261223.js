// Parte financeira do projeto (aba Projeto): estimativa de custo por ano a partir do projeto desenhado.
// Custos unitários de referência dos PRADs da GEO HORUS em 2026 (cotar na região); mão de obra pelo salário mínimo de 2026.
const brlF = v => 'R$ ' + Number(v).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
// ===== conta única de custos: a aba Projeto e o PRAD usam esta mesma função (mesmos itens, quantidades e preços) =====
// Mão de obra: salário mínimo de 2026, R$ 1.621 por mês (Decreto nº 12.797/2025), sem encargos; o usuário pode trocar.
const SALARIO_MIN_2026 = 1621;
const custoPM = r => (r && Number.isFinite(r.custoPM) && r.custoPM > 0 ? r.custoPM : SALARIO_MIN_2026);
const anosProjeto = r => Math.max(3, Math.min(5, (r && r.anosProj) || 4));
// área com intervenção (sem os trechos de "conservar" e "não intervir"), a partir dos métodos por parte
function haIntervencao(r, partes) { const h = partes.filter(([k]) => k !== 'conservar' && k !== 'nada').reduce((s, [, ha]) => s + ha, 0); return h || r.areaHa; }
function perimetroArea(r) { return r.polis.reduce((s, p) => s + p[0].slice(1).reduce((t, b, j) => t + mapa.distance(L.latLng(p[0][j][1], p[0][j][0]), L.latLng(b[1], b[0])), 0), 0); }
// o = { anos, mudas, ha, perim, cerca, aceiro }
function itensCusto(r, o) {
  const { anos, mudas, ha, perim, cerca, aceiro } = o, PM = custoPM(r), mProd = Math.ceil(mudas * 1.1);
  const pes = (x, por) => Math.max(1, Math.ceil(x / por)), ano1 = v => [v], depois = v => [0, ...Array(anos - 1).fill(v)];
  const rel = Array.from({ length: anos }, (_, i) => i < anos - 1 ? 2 : 1);   // semestrais; o último semestre vira o relatório de conclusão
  const c = typeof cercaPRAD === 'function' ? cercaPRAD() : null, S = typeof entreSementes === 'function' ? entreSementes(r) : null;
  return { mudas, mProd, ha, anos, PM, itens: [
    ...(mudas ? [['Produção de mudas'], ['Substrato (1,5 kg por muda)', 'kg', .31, ano1(mProd * 1.5)], ['Sacos plásticos 15 × 25 cm', 'un.', .06, ano1(mProd)], ['Tela de sombreamento (sombrite)', 'un.', 200, ano1(Math.max(1, Math.ceil(mProd / 5000)))],
      ['Reservatório de água 3.000 L', 'un.', 1000, ano1(1)], ['Mão de obra do viveiro (550 mudas por pessoa·mês)', 'pessoa·mês', PM, ano1(pes(mProd, 550))]] : []),
    ['Implantação'], ['Placas de sinalização', 'un.', 100, ano1(Math.max(2, Math.ceil(ha / 5)))], ['Ferramentas e EPI da equipe (3 pessoas)', 'vb.', 1300, ano1(1)], ['Isca formicida (combate prévio)', 'kg', 3.5, ano1(Math.max(1, Math.ceil(ha * 1.6)))],
    ...(mudas ? [['Calcário e adubo de plantio (0,2 kg por cova)', 't', 800, ano1(Math.max(.1, +(mudas * .2 / 1000).toFixed(2)))], ['Covas, plantio e coroamento (680 mudas por pessoa·mês)', 'pessoa·mês', PM, ano1(pes(mudas, 680))]] : []),
    ...(S ? S.itens.map(x => [`Semente de ${x.n} para as entrelinhas`, 'kg', null, ano1(x.kg)]) : []),
    ['Reserva para controle erosivo contingencial', 'vb.', Math.max(1000, Math.round(ha * 360)), [1, .3, .15, 0, 0].slice(0, anos)],
    ...(cerca ? [[c ? c.desc : 'Cerca no perímetro (arame liso, 4 fios)', 'm', c && c.rm != null ? +c.rm.toFixed(2) : null, ano1(Math.round(perim))]] : []),
    ...(aceiro ? [['Aceiro de 3 m no perímetro (abertura e manutenção)', 'pessoa·mês', PM, [pes(perim, 1500), ...Array(anos - 1).fill(pes(perim, 3000))]]] : []),
    ['Manutenção e monitoramento'], ...(mudas ? [[`Replantio de ${Math.ceil(mudas * .1).toLocaleString('pt-BR')} mudas (10%, já produzidas no viveiro)`, 'pessoa·mês', PM, [0, pes(mudas * .1, 680)]]] : []),
    ['Isca formicida (manutenção)', 'kg', 3.5, depois(Math.max(2, Math.ceil(ha * 1.1)))], ['Tratos culturais (coroamento, roçada, adubação de cobertura)', 'pessoa·mês', PM, depois(Math.max(2, Math.ceil(ha * .85)))],
    ['Responsável técnico (implantação, manutenção e monitoramento)', 'pessoa·mês', 3000, Array.from({ length: anos }, (_, i) => i ? 1 : 2)],
    ['Relatórios semestrais de monitoramento', 'relatório', 1500, rel], ['Relatório de conclusão', 'relatório', 3000, [...Array(anos - 1).fill(0), 1]],
  ] };
}
// totais por ano (itens sem preço, "a cotar", ficam fora)
function totaisCusto(F) { const t = Array(F.anos).fill(0); F.itens.forEach(l => { if (l.length > 1 && l[2] != null) l[3].forEach((q, i) => { t[i] += (q || 0) * l[2]; }); }); return t; }
// entradas da aba Projeto para a conta única
function custoProjetoArgs(r) {
  const P = r.projeto, res = P.resumo || {}, q = P.q || {};
  const mudas = Object.values(res).reduce((s, v) => s + (v.mudas || 0), 0);
  return { anos: anosProjeto(r), mudas, ha: haIntervencao(r, Object.entries(res).map(([k, v]) => [k, v.ha])), perim: perimetroArea(r), cerca: !!q.gado, aceiro: !!q.fogo };
}
function itensFinanceiro(r) { return itensCusto(r, custoProjetoArgs(r)); }
function financeiroProjeto(r) {
  const el = $('proj-fin'); if (!el || !r.projeto || !r.projeto.resumo) return;
  const F = itensFinanceiro(r), anos = F.anos, totAno = Array(anos).fill(0); let aviso = false;
  const lin = F.itens.map(l => { if (l.length === 1) return `<tr class="grupo"><td colspan="${anos + 4}">${l[0]}</td></tr>`;
    const [at, un, cu, qs] = l; let tot = 0;
    if (cu == null) { aviso = true; const qt = qs.reduce((a, b) => a + (b || 0), 0);   // sem preço oficial: quantidade e "a cotar"
      return `<tr><td>${at} <small>(${qt.toLocaleString('pt-BR', { maximumFractionDigits: 1 })} ${un})</small></td><td class="c">${un}</td><td class="c">a cotar</td>${Array.from({ length: anos }, (_, i) => qs[i] ? '<td class="c">a cotar</td>' : '<td class="c">—</td>').join('')}<td class="c">a cotar</td></tr>`; }
    const cel = Array.from({ length: anos }, (_, i) => { const v = (qs[i] || 0) * cu; totAno[i] += v; tot += v; return v ? `<td class="n">${brlF(v).slice(3)}</td>` : '<td class="c">—</td>'; }).join('');
    return `<tr><td>${at}</td><td class="c">${un}</td><td class="n">${brlF(cu).slice(3)}</td>${cel}<td class="n"><b>${brlF(tot).slice(3)}</b></td></tr>`; }).join('');
  const total = totAno.reduce((a, b) => a + b, 0);
  el.innerHTML = `<h2>Parte financeira (estimativa)</h2>
    <div class="campo q so-tela"><label for="fin-anos">Duração (implantação + manutenção)</label><select id="fin-anos">${[3, 4, 5].map(a => `<option value="${a}" ${a === anos ? 'selected' : ''}>${a} anos</option>`).join('')}</select>
      <label for="fin-pm">Custo de uma pessoa·mês (R$)</label><input id="fin-pm" type="number" inputmode="decimal" min="0" step="50" value="${F.PM}"></div>
    <p class="sub">Custo total estimado${aviso ? ' (sem os itens a cotar)' : ''}: <b>${brlF(total)}</b>, ou <b>${brlF(total / F.ha)} por hectare</b> com intervenção${F.mudas ? ` e <b>${brlF(total / F.mudas)} por muda plantada</b>` : ''}. Ano 1: ${brlF(totAno[0])}.</p>
    <div class="fin-rol" tabindex="0" role="region" aria-label="Tabela de custos"><table class="fin"><tr><th>Item</th><th class="c">Unid.</th><th class="c">R$ unit.</th>${totAno.map((_, i) => `<th class="c">Ano ${i + 1}</th>`).join('')}<th class="c">Total</th></tr>${lin}
      <tr><td><b>Total (R$)</b></td><td></td><td></td>${totAno.map(v => `<td class="n"><b>${brlF(v).slice(3)}</b></td>`).join('')}<td class="n"><b>${brlF(total).slice(3)}</b></td></tr></table></div>
    <p class="fonte">${F.mudas ? `${F.mudas.toLocaleString('pt-BR')} mudas mais 10% de replantio = ${F.mProd.toLocaleString('pt-BR')} mudas produzidas em viveiro próprio. ` : ''}Mesma conta do PRAD completo (mesmos itens e preços). Mão de obra a ${brlF(F.PM)} por pessoa·mês${F.PM === SALARIO_MIN_2026 ? ' (salário mínimo de 2026, Decreto nº 12.797/2025, sem encargos sociais: ajuste ao custo real da equipe)' : ''}; demais custos unitários de referência dos PRADs da GEO HORUS (2026), a cotar na região. Não inclui frete, impostos nem compra de terra.${aviso ? ' Itens "a cotar" não entram no total: não há preço oficial de referência. Para a cerca, ponha os preços da região na calculadora de cerca (aba Relatório).' : ''}</p>`;
  $('fin-anos').onchange = e => { r.anosProj = +e.target.value; if ($('pr-anos')) $('pr-anos').value = e.target.value; financeiroProjeto(r); };
  $('fin-pm').onchange = e => { const v = parseFloat(e.target.value); r.custoPM = v > 0 ? v : null; financeiroProjeto(r); };
}
