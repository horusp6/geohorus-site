// Monitor de Regeneração · solo do MapBiomas Solo (30 m) no município-base
// Camadas da parte "o" dos tiles (scripts/09 e 09b): 0 carbono t/ha 0–30 cm, 1 argila %, 2 areia %, 3 silte %,
// 4 subgrupamento textural 0–30 cm, 5 profundidade até 50 % de pedras (cm). 255 = sem dado.
let SOLO = null, SOLO_BXY = null;
const SOLO_TEX = { 1: 'rocha', 2: 'muito argilosa', 3: 'argilosa', 4: 'média-argilosa', 5: 'siltosa', 6: 'média-siltosa', 7: 'média-arenosa', 8: 'arenosa-média', 9: 'muito arenosa' };
// cores do módulo de paletas da Coleção 4 (mapbiomas/brazil-soil, soil_palettes, L2)
const SOLO_TEX_COR = { 1: [112, 112, 112], 2: [168, 56, 0], 3: [170, 134, 134], 4: [244, 165, 130], 5: [41, 130, 137], 6: [215, 197, 165], 7: [248, 212, 136], 8: [228, 176, 116], 9: [255, 254, 115] };
const RAMPA_CARB = [[255, 255, 229], [254, 227, 145], [254, 153, 41], [204, 76, 2], [102, 37, 6]];
const temSolo = () => !!(MUN && IDX && IDX.partes && IDX.partes.o);
const soloInfo = () => (IDX && IDX.solo) || {};
const soloFonte = () => { const s = soloInfo(); return `MapBiomas Solo, Coleção ${s.colecao || '?'} (30 m${s.ano_carbono ? `; carbono de ${s.ano_carbono}` : ''}). Estimativa por modelo: confirmar com análise de solo.`; };
async function carregarSolo() {
  if (!temSolo() || !BXY) return null;
  const k = BXY.join('_'); if (SOLO && SOLO_BXY === k) return SOLO;
  SOLO = await lerParte('o', ...BXY); SOLO_BXY = k; return SOLO;
}
const soloV = (c, i) => { const v = SOLO[c * NN + i]; return v === 255 ? NaN : v; };

// resumo do solo dentro de uma lista de pixels (área ou mata vizinha)
function resumoSolo(ids) {
  const col = c => ids.map(i => soloV(c, i)).filter(Number.isFinite);
  const carb = col(0); if (!carb.length) return null;
  const tex = {}; let nt = 0; for (const i of ids) { const t = soloV(4, i); if (t >= 1 && t <= 9) { tex[t] = (tex[t] || 0) + 1; nt++; } }
  const texOrd = Object.entries(tex).map(([t, n]) => [+t, n / nt]).sort((a, b) => b[1] - a[1]);
  const pedra = col(5);
  return { n: carb.length, carbono: mediana(carb), argila: mediana(col(1)), areia: mediana(col(2)), silte: mediana(col(3)),
           textura: texOrd, pedraMed: pedra.length ? mediana(pedra) : NaN, pedraRasa: pedra.length ? pedra.filter(v => v < 50).length / pedra.length : NaN };
}
async function soloDaArea(r) {
  if (!temSolo() || !r || !r.idx || !r.idx.length) return null;
  await carregarSolo(); if (!SOLO) return null;
  const A = resumoSolo(r.idx); if (!A) return null;
  const M = r.ref && r.ref.length ? resumoSolo(r.ref) : null;
  A.carbMata = M ? M.carbono : NaN;
  A.carbTotal = A.carbono * r.areaHa;
  A.notas = leituraSolo(A); A.fonte = soloFonte(); A.colecao = soloInfo().colecao; A.ano = soloInfo().ano_carbono;
  return A;
}
// o que o solo muda no método de restauração (regras simples e conservadoras)
function leituraSolo(s) {
  const n = [], tex = s.textura[0] ? s.textura[0][0] : 0;
  if (s.areia >= 70 || tex === 8 || tex === 9) n.push('solo arenoso, segura pouca água: plantar no início das chuvas, usar cobertura morta e hidrogel ou irrigação de salvamento, e preferir espécies tolerantes à seca');
  else if (s.argila >= 60 || tex === 2) n.push('solo muito argiloso: atenção à compactação e ao encharcamento; covas bem abertas e subsolagem na linha onde houver compactação');
  else if (s.argila >= 35 || tex === 3) n.push('solo argiloso: boa retenção de água; conferir compactação antes do plantio');
  else if (s.areia >= 55 || tex === 7) n.push('textura média-arenosa: drena rápido; plantar no início das chuvas e manter cobertura morta nas covas');
  else n.push('textura média: sem restrição de textura para o plantio');
  if (Number.isFinite(s.pedraRasa) && s.pedraRasa >= .2) n.push(`${pct(s.pedraRasa)} da área com pedras a menos de 50 cm: coveamento manual ou com broca, mudas menores e mecanização limitada`);
  if (Number.isFinite(s.carbMata) && s.carbMata > 0) {
    const q = s.carbono / s.carbMata;
    if (q < .8) n.push(`carbono no solo ${pct(1 - q)} abaixo da mata vizinha: sinal de perda de matéria orgânica; adubação verde e manutenção da serapilheira ajudam`);
  }
  return n;
}
const fmtT = v => Number.isFinite(v) ? Math.round(v).toLocaleString('pt-BR') : '–';

// quadro na aba Diagnóstico
async function mostrarSolo(r) {
  const el = $('solo-mb'); if (!el) return;
  if (!MUN || r.fora) { el.innerHTML = ''; return; }
  if (!temSolo()) { el.innerHTML = '<h2>Solo (MapBiomas Solo)</h2><p class="fonte">Carbono, textura e pedregosidade do MapBiomas Solo entram quando o roteiro do Earth Engine for rodado (scripts/09).</p>'; return; }
  if (r.soloMB === undefined) {
    el.innerHTML = '<h2>Solo (MapBiomas Solo)</h2><p class="fonte">Calculando…</p>';
    const v = await soloDaArea(r).catch(() => null); if (atual !== r) return;
    r.soloMB = v;
  }
  const s = r.soloMB;
  if (!s) { el.innerHTML = '<h2>Solo (MapBiomas Solo)</h2><p class="fonte">Sem dado do MapBiomas Solo nesta área.</p>'; return; }
  const tex = s.textura.slice(0, 3).map(([t, f]) => `${SOLO_TEX[t]} ${pct(f)}`).join(' · ');
  el.innerHTML = `<h2>Solo (MapBiomas Solo)</h2>
    <table><tr><th>Item</th><th>Na área</th></tr>
      <tr><td>Carbono orgânico, 0–30 cm${s.ano ? ` (${s.ano})` : ''}</td><td>${fmtT(s.carbono)} t/ha${Number.isFinite(s.carbMata) ? ` · mata vizinha ${fmtT(s.carbMata)} t/ha` : ''}<br><span class="fonte">cerca de ${fmtT(s.carbTotal)} t na área</span></td></tr>
      <tr><td>Argila · areia · silte, 0–30 cm</td><td>${fmtT(s.argila)}% · ${fmtT(s.areia)}% · ${fmtT(s.silte)}%</td></tr>
      <tr><td>Textura</td><td>${tex || '–'}</td></tr>
      <tr><td>Pedras (50 % do volume)</td><td>${Number.isFinite(s.pedraMed) ? `a ${fmtT(s.pedraMed)} cm de profundidade (mediana)` : '–'}</td></tr>
    </table>
    ${s.notas.length ? `<p class="nota">${s.notas.map(esc).join('. ')}.</p>` : ''}
    <p class="fonte">${esc(s.fonte)}</p>`;
}

// camadas do painel de mapas (grupo "Solo")
function registrarSolo() {
  const ind = { get indisponivel() { return temSolo() ? '' : 'Entra quando o roteiro do Earth Engine for rodado (scripts/09).'; } };
  registrar('solo-carb', Object.assign(Object.create(ind), { g: 'solo', n: 'Carbono no solo, 0–30 cm', precisaBloco: true, so: 'mun',
    criar: async () => { await carregarSolo(); return overlayGrade(pintar(i => { const v = soloV(0, i); return Number.isFinite(v) ? [...rampa(v / 90, RAMPA_CARB), 200] : null; }), .85); },
    leg: () => legBarra(RAMPA_CARB, '0 t/ha', '90 t/ha ou mais') + `<p class="fonte">${esc(soloFonte())}</p>` }));
  registrar('solo-tex', Object.assign(Object.create(ind), { g: 'solo', n: 'Textura do solo, 0–30 cm', precisaBloco: true, so: 'mun',
    criar: async () => { await carregarSolo(); return overlayGrade(pintar(i => { const t = soloV(4, i); return SOLO_TEX_COR[t] ? [...SOLO_TEX_COR[t], 190] : null; }), .85); },
    leg: () => legItens(Object.entries(SOLO_TEX).map(([t, n]) => [SOLO_TEX_COR[t], n])) + `<p class="fonte">${esc(soloFonte())}</p>` }));
}
