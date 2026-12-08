// cerca.js · Calculadora de cerca para isolar a área (opcional, aba Relatório).
// Quantidades: perímetro do polígono × nº de fios, estacas pelo espaçamento, mourões esticadores a cada trecho e nos cantos.
// Limites de espaçamento do manual da Belgo (cercas rurais): mourão intermediário a no máximo 6 m (farpado) e 10 m (liso),
// balancim a no máximo 2 m no arame liso. Preços: o usuário põe os da região; sem eles, mostra só a referência de R$ 15/m
// citada na aula de Métodos de Restauração (Prof. Ricardo Viani, UFSCar, 28/11/2026, valor de São Paulo).
'use strict';

const CERCA_REF_M = 15;   // R$/m, referência da aula (SP, 2026)
let CERCA = null;         // último cálculo, usado no PRAD (item 2.7 do orçamento)
const CERCA_PAD = { tipo: 'farpado', fios: 4, esp: 2.5, estic: 50, rolo: 500, bal: 0, p_rolo: '', p_estaca: '', p_mourao: '', p_bal: '', p_mo: '' };

function cercaPerimetro(r) { return r.polis.reduce((s, p) => s + p[0].slice(1).reduce((t, b, j) => t + mapa.distance(L.latLng(p[0][j][1], p[0][j][0]), L.latLng(b[1], b[0])), 0), 0); }
// cantos: vértices onde a cerca muda de direção mais de 30° (cada um leva um mourão esticador)
function cercaCantos(r) {
  let n = 0;
  for (const p of r.polis) { const a = p[0].slice(0, -1), k = a.length; for (let i = 0; i < k; i++) { const [x0, y0] = a[(i - 1 + k) % k], [x1, y1] = a[i], [x2, y2] = a[(i + 1) % k]; const g1 = Math.atan2(y1 - y0, x1 - x0), g2 = Math.atan2(y2 - y1, x2 - x1); let d = Math.abs(g2 - g1) * 180 / Math.PI; if (d > 180) d = 360 - d; if (d > 30) n++; } }
  return n;
}
function cercaCalcular(P, cantos, o) {
  const fio = P * o.fios * 1.05, rolos = Math.ceil(fio / o.rolo);
  const estic = Math.ceil(P / o.estic) + cantos, estacas = Math.max(0, Math.ceil(P / o.esp) - estic);
  const bal = o.bal > 0 && o.bal < o.esp ? Math.max(0, Math.ceil(P / o.bal) - estacas - estic) : 0;
  const preco = k => { const v = parseFloat(String(o[k]).replace(',', '.')); return Number.isFinite(v) ? v : null; };
  const itens = [['Arame ' + (o.tipo === 'liso' ? 'liso' : 'farpado') + ` (rolo de ${o.rolo} m)`, 'rolo', rolos, preco('p_rolo')], ['Estaca ou mourão intermediário', 'un.', estacas, preco('p_estaca')], ['Mourão esticador (a cada ' + o.estic + ' m e nos cantos)', 'un.', estic, preco('p_mourao')]];
  if (bal) itens.push(['Balancim', 'un.', bal, preco('p_bal')]);
  itens.push(['Mão de obra de construção', 'm', Math.round(P), preco('p_mo')]);
  const todos = itens.every(i => i[3] != null), total = todos ? itens.reduce((s, i) => s + i[2] * i[3], 0) : null;
  const avisos = [];
  if (o.tipo === 'farpado' && o.esp > 6) avisos.push('Arame farpado: o manual da Belgo recomenda mourão intermediário a no máximo 6 m.');
  if (o.tipo === 'liso' && o.esp > 10) avisos.push('Arame liso: o manual da Belgo recomenda mourão intermediário a no máximo 10 m.');
  if (o.tipo === 'liso' && o.esp > 2 && !(o.bal > 0 && o.bal <= 2)) avisos.push('Arame liso com estacas a mais de 2 m pede balancim a no máximo 2 m (manual da Belgo).');
  return { P, cantos, fio, itens, total, porM: total != null ? total / P : null, avisos };
}
function cercaLer() { const o = { ...CERCA_PAD }; for (const k of Object.keys(CERCA_PAD)) { const el = $('ce-' + k); if (!el) continue; o[k] = el.type === 'number' ? +el.value || CERCA_PAD[k] : el.value; } return o; }
const brl = v => 'R$ ' + v.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
function abrirCerca(r) {
  const el = $('cerca-corpo'); if (!el) return;
  if (!r) { el.innerHTML = ''; return; }
  const P = cercaPerimetro(r), cantos = cercaCantos(r), o = CERCA && CERCA.o ? CERCA.o : { ...CERCA_PAD };
  const num = (k, rot, min, max, passo = 1) => `<label for="ce-${k}">${rot}</label><input id="ce-${k}" type="number" inputmode="decimal" min="${min}" max="${max}" step="${passo}" value="${o[k]}">`;
  const preco = (k, rot) => `<label for="ce-${k}">${rot}</label><input id="ce-${k}" type="number" inputmode="decimal" min="0" step="0.01" value="${o[k]}" placeholder="preço local">`;
  el.innerHTML = `<p class="sub">Perímetro da área: <b>${Math.round(P).toLocaleString('pt-BR')} m</b>, com ${cantos} cantos. Mude o tipo de arame, os fios e o espaçamento; ponha os preços da sua região para ter o custo.</p>
    <div class="campo"><label for="ce-tipo">Arame</label><select id="ce-tipo"><option value="farpado"${o.tipo === 'farpado' ? ' selected' : ''}>farpado</option><option value="liso"${o.tipo === 'liso' ? ' selected' : ''}>liso</option></select>
    ${num('fios', 'Número de fios', 1, 12)}${num('esp', 'Espaçamento entre estacas (m)', 1, 15, .5)}${num('estic', 'Mourão esticador a cada (m)', 20, 300, 10)}
    <label for="ce-rolo">Rolo de arame (m)</label><select id="ce-rolo">${[100, 250, 400, 500, 1000, 1250].map(v => `<option${+o.rolo === v ? ' selected' : ''}>${v}</option>`).join('')}</select>
    ${num('bal', 'Balancim a cada (m; 0 = sem)', 0, 5, .5)}</div>
    <details class="op"><summary>Preços (opcional)</summary><div class="campo">${preco('p_rolo', 'Rolo de arame (R$)')}${preco('p_estaca', 'Estaca (R$/un.)')}${preco('p_mourao', 'Mourão esticador (R$/un.)')}${preco('p_bal', 'Balancim (R$/un.)')}${preco('p_mo', 'Mão de obra (R$/m)')}</div></details>
    <div id="ce-res"></div>`;
  const refazer = () => {
    const op = cercaLer(), c = cercaCalcular(P, cantos, op); CERCA = { ...c, o: op, desc: `arame ${op.tipo}, ${op.fios} fios, estacas a cada ${String(op.esp).replace('.', ',')} m` };
    $('ce-res').innerHTML = `<table class="cerca-t"><tr><th>Item</th><th class="n">Quant.</th><th class="n">Preço</th><th class="n">Total</th></tr>${c.itens.map(([n, u, q, p]) => `<tr><td>${n}</td><td class="n">${q.toLocaleString('pt-BR')} ${u}</td><td class="n">${p != null ? brl(p) : '–'}</td><td class="n">${p != null ? brl(p * q) : '–'}</td></tr>`).join('')}</table>
      <p class="nota">${c.total != null ? `Custo estimado: <b>${brl(c.total)}</b>, ou <b>${brl(c.porM)} por metro</b>.` : `Arame total: ${Math.round(c.fio).toLocaleString('pt-BR')} m (com 5% de perda). Sem os preços, a referência é de cerca de ${brl(CERCA_REF_M)} por metro (aula de Métodos de Restauração, Prof. Viani, 2026, valor de São Paulo): <b>${brl(CERCA_REF_M * P)}</b> para esta área.`} O valor entra no orçamento do PRAD.</p>
      ${c.avisos.map(a => `<p class="fonte">⚠️ ${a}</p>`).join('')}
      <p class="fonte">Espaçamentos de referência: manual de cercas rurais da Belgo. Cerca elétrica e tela não estão nesta calculadora.</p>`;
  };
  el.querySelectorAll('input,select').forEach(i => i.oninput = refazer);
  refazer();
}
// linha do orçamento do PRAD: [descrição, preço por metro ou null]
function cercaPRAD() { if (!CERCA) return null; return { desc: `Cercamento do perímetro (${CERCA.desc})`, rm: CERCA.porM != null ? CERCA.porM : CERCA_REF_M, ref: CERCA.porM == null }; }
