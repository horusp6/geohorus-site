// Monitor de Regeneração · simulação das mudas no projeto desenhado
// Cada muda vira um ponto no mapa, com espécie sorteada da lista do local (Flora e Funga do Brasil + GBIF, especies.js)
// ou, na falta dela, da lista-base dos PRADs de Mata Atlântica do Nordeste (prad.js).
// Arranjo: linhas alternadas de preenchimento (pioneiras e secundárias iniciais, copa rápida) e de diversidade (demais),
// como no referencial do Pacto pela Restauração da Mata Atlântica (Rodrigues, Brancalion e Isernhagen, org., 2009).
// Adensamento = preenchimento; enriquecimento = diversidade; nucleação = núcleo de 5 mudas (1 de diversidade no centro e 4 de preenchimento em volta).
// Copas por ano: valores ilustrativos para visualizar o fechamento do dossel, não medição.
const gSim = L.layerGroup();
const SIM_ANOS = [1, 2, 3, 5, 8, 10];
const SIM_COPA = { P: [0.6, 1.3, 2.0, 3.0, 3.8, 4.2], D: [0.3, 0.6, 1.0, 1.7, 2.6, 3.2] };   // raio da copa (m) por ano
const SIM_COR = { P: '#c6e05a', D: '#00695c' }, SIM_BORDA = { P: '#33691e', D: '#003d33' };
const SIM_MAX_MAPA = 25000;
let simAno = 3;
function limparSimulacao() { gSim.clearLayers(); if (window.regeneracao && regeneracao.mapa.hasLayer(gSim)) regeneracao.mapa.removeLayer(gSim); if ($('sim-res')) $('sim-res').innerHTML = ''; if (atual && atual.projeto) atual.projeto.plantas = null; }

async function especiesSim(r, metodos) {
  if (r.espSim) return r.espSim;
  let lista = null, fonte = 'lista-base dos PRADs de Mata Atlântica do Nordeste da GEO HORUS';
  try {
    const a = typeof lerPerguntas === 'function' ? lerPerguntas() : {};
    const e = await Promise.race([sugerirEspecies(r, a, metodos), new Promise((_, n) => setTimeout(() => n(new Error('tempo')), 25000))]);
    if (e && e.lista && e.lista.length >= 8) { lista = e.lista.map(x => ({ sp: x.sp, pop: x.pop, fam: x.fam, g: /pioneira|inicial/i.test(x.grupo || '') ? 'P' : 'D' })); fonte = 'lista do local (Flora e Funga do Brasil + GBIF)'; }
  } catch (e) { /* segue com a lista-base */ }
  const base = ESPECIES_MA_NE.map(x => ({ sp: x.sp, pop: x.pop, fam: x.fam, g: x.g === 'P' || x.g === 'SI' ? 'P' : 'D' }));
  lista = lista || base;
  const P = lista.filter(x => x.g === 'P'), D = lista.filter(x => x.g === 'D'), tem = new Set(lista.map(x => x.sp));
  if (P.length < 4) base.filter(x => x.g === 'P' && !tem.has(x.sp)).slice(0, 8 - P.length).forEach(x => { P.push(x); fonte += ' (preenchimento completado com a lista-base)'; });
  if (D.length < 8) base.filter(x => x.g === 'D' && !tem.has(x.sp)).slice(0, 12 - D.length).forEach(x => D.push(x));
  r.espSim = { P, D, fonte: fonte.replace(/( \(preenchimento completado com a lista-base\))+/, ' (preenchimento completado com a lista-base)') };
  return r.espSim;
}

async function simularPlantas(r) {
  const G = r.projeto && r.projeto.geo; if (!G) return;
  const bt = $('b-sim'), txt = bt.textContent; bt.disabled = true; bt.textContent = 'Simulando…';
  $('sim-res').innerHTML = '<p class="fonte">Escolhendo as espécies e distribuindo as mudas…</p>';
  try {
    const E = await especiesSim(r, Object.keys(r.projeto.resumo || {}));
    const sorteio = rng(semente * 7919 + 13), pega = g => { const L_ = E[g]; return L_[Math.floor(sorteio() * L_.length)]; };
    const pl = [], add = (lat, lng, g, k) => { const e = pega(g); pl.push({ lat, lng, g, k, sp: e.sp, pop: e.pop }); };
    for (const s of G.linhas) {
      const m = METODOS[s.k]; if (!m.linhas || !m.linhas[1]) continue;      // semeadura: sem muda individual
      const comp = regeneracao.mapa.distance(s.a, s.b), n = Math.floor(comp / m.linhas[1]) + 1, g = s.fila % 2 ? 'D' : 'P';
      for (let j = 0; j < n; j++) { const t = n > 1 ? (j * m.linhas[1]) / comp : 0; add(s.a.lat + (s.b.lat - s.a.lat) * t, s.a.lng + (s.b.lng - s.a.lng) * t, g, s.k); }
    }
    for (const [p, m, nuc, k] of G.pontos) {
      const q = L.latLng(p);
      if (nuc) { const dy = 1 / 111320, dx = dy / Math.cos(q.lat * Math.PI / 180); add(q.lat, q.lng, 'D', k); [[1, 1], [1, -1], [-1, 1], [-1, -1]].forEach(([a, b]) => add(q.lat + a * dy, q.lng + b * dx, 'P', k)); }
      else add(q.lat, q.lng, k === 'adensamento' ? 'P' : 'D', k);
    }
    r.projeto.plantas = pl;
    desenharSimulacao(r);
    if (pl.length) { const c = pl[Math.floor(pl.length / 2)]; regeneracao.mapa.setView([c.lat, c.lng], Math.max(regeneracao.mapa.getZoom(), 19)); }   // perto o bastante para ver cada muda
  } catch (e) { $('sim-res').innerHTML = `<p class="nota">Não consegui simular: ${esc(e.message)}</p>`; }
  bt.disabled = false; bt.textContent = txt;
}

// cobertura de copa estimada: fração dos pixels com plantio que caem sob alguma copa no ano escolhido
function coberturaSim(r, ano) {
  const pl = r.projeto.plantas, G = r.projeto.geo, k = SIM_ANOS.indexOf(ano); if (!pl.length || k < 0) return NaN;
  const lat0 = pl[0].lat, lng0 = pl[0].lng, kx = 111320 * Math.cos(lat0 * Math.PI / 180), ky = 110574, cel = 5, H = new Map();
  for (const p of pl) { const x = (p.lng - lng0) * kx, y = (p.lat - lat0) * ky, key = Math.floor(x / cel) + ',' + Math.floor(y / cel); (H.get(key) || H.set(key, []).get(key)).push([x, y, SIM_COPA[p.g][k]]); }
  const comMuda = new Set(pl.map(p => G.chaves.indexOf(p.k) + 1));
  const [x0, , , y1] = M.b3857, pxM = (M.b3857[2] - x0) / N, ids = r.idx.filter(i => comMuda.has(G.met[i]));
  if (!ids.length) return NaN;
  const passo = Math.max(1, Math.floor(ids.length / 6000)); let n = 0, sob = 0;
  for (let j = 0; j < ids.length; j += passo) {
    const i = ids[j], c = i % N, rr = (i / N) | 0, q = L.CRS.EPSG3857.unproject(L.point(x0 + (c + .5) * pxM, y1 - (rr + .5) * pxM));
    const x = (q.lng - lng0) * kx, y = (q.lat - lat0) * ky, cx = Math.floor(x / cel), cy = Math.floor(y / cel); let achou = false; n++;
    for (let a = -1; a <= 1 && !achou; a++) for (let b = -1; b <= 1 && !achou; b++) for (const [px, py, rc] of H.get((cx + a) + ',' + (cy + b)) || []) if ((px - x) ** 2 + (py - y) ** 2 <= rc * rc) { achou = true; break; }
    if (achou) sob++;
  }
  return sob / n;
}

function desenharSimulacao(r) {
  const pl = r.projeto.plantas, mapa = regeneracao.mapa, k = SIM_ANOS.indexOf(simAno);
  gSim.clearLayers(); gSim.addTo(mapa);
  const rend = L.canvas({ padding: .3 }), mostrar = pl.length > SIM_MAX_MAPA ? pl.filter((_, i) => i % Math.ceil(pl.length / SIM_MAX_MAPA) === 0) : pl;
  for (const p of mostrar) gSim.addLayer(L.circle([p.lat, p.lng], { renderer: rend, radius: SIM_COPA[p.g][k], color: SIM_BORDA[p.g], weight: .8, fillColor: SIM_COR[p.g], fillOpacity: .75, pmIgnore: true })
    .bindPopup(() => `<b><i>${esc(p.sp)}</i></b>${p.pop ? `<br>${esc(p.pop)}` : ''}<br><small>${p.g === 'P' ? 'preenchimento' : 'diversidade'} · ${esc(METODOS[p.k].n)}</small>`));
  if (typeof gArea !== 'undefined') gArea.eachLayer(l => l.bringToFront && l.bringToFront());
  const cont = {}; for (const p of pl) { const c = cont[p.sp] || (cont[p.sp] = { sp: p.sp, pop: p.pop, g: p.g, n: 0 }); c.n++; }
  const lin = Object.values(cont).sort((a, b) => a.g.localeCompare(b.g) || b.n - a.n), nP = pl.filter(p => p.g === 'P').length, cob = coberturaSim(r, simAno);
  r.projeto.simulacao = { ano: simAno, cobertura: Number.isFinite(cob) ? +cob.toFixed(2) : null, mudas: pl.length, preenchimento: nP, diversidade: pl.length - nP, especies: lin.length, fonte: r.espSim.fonte };
  $('sim-res').innerHTML = `<h2>Plantas simuladas</h2>
    <p class="sub"><b>${pl.length.toLocaleString('pt-BR')} mudas</b> de <b>${lin.length} espécies</b>: ${nP.toLocaleString('pt-BR')} de preenchimento e ${(pl.length - nP).toLocaleString('pt-BR')} de diversidade.${mostrar.length < pl.length ? ` No mapa aparece 1 de cada ${Math.ceil(pl.length / SIM_MAX_MAPA)} para não travar; o KMZ leva todas.` : ''} Toque numa muda para ver a espécie.</p>
    <div class="campo q"><label for="sim-ano">Copas no ano</label><select id="sim-ano">${SIM_ANOS.map(a => `<option ${a === simAno ? 'selected' : ''}>${a}</option>`).join('')}</select></div>
    <p class="nota">Cobertura de copa estimada no ano ${simAno}: <b>${pct(cob)}</b> da área com plantio.</p>
    <div class="leg"><span><i style="background:${SIM_COR.P}"></i>preenchimento (pioneiras e secundárias iniciais)</span><span><i style="background:${SIM_COR.D}"></i>diversidade</span></div>
    <details><summary>Lista de mudas por espécie (com 10% de replantio)</summary><div class="viv-rol" tabindex="0" role="region" aria-label="Lista de mudas por espécie"><table><tr><th>Espécie</th><th>Grupo</th><th class="c">Simuladas</th><th class="c">Comprar</th></tr>${lin.map(c => `<tr><td><i>${esc(c.sp)}</i>${c.pop ? `<br><small>${esc(c.pop)}</small>` : ''}</td><td>${c.g === 'P' ? 'preenchimento' : 'diversidade'}</td><td class="c">${c.n.toLocaleString('pt-BR')}</td><td class="c">${Math.ceil(c.n * 1.1).toLocaleString('pt-BR')}</td></tr>`).join('')}</table></div>
    <div class="botoes"><button id="sim-csv">Baixar lista de mudas (CSV)</button></div></details>
    <p class="fonte">Espécies: ${esc(r.espSim.fonte)}, sorteadas dentro de cada grupo. Linhas alternadas de preenchimento e diversidade, como no referencial do Pacto pela Restauração da Mata Atlântica (Rodrigues, Brancalion e Isernhagen, org., 2009). Adensamento usa preenchimento; enriquecimento usa diversidade; nucleação usa núcleos de 5 mudas. O tamanho das copas por ano é ilustrativo, só para visualizar o fechamento do dossel: o crescimento real depende do solo, do clima, da manutenção e da espécie. A locação final é feita em campo.</p>`;
  $('sim-ano').onchange = () => { simAno = +$('sim-ano').value; desenharSimulacao(r); };
  $('sim-csv').onclick = () => {
    const csv = '﻿especie;nome_popular;grupo;mudas_simuladas;mudas_com_replantio_10pct\n' + lin.map(c => [c.sp, c.pop || '', c.g === 'P' ? 'preenchimento' : 'diversidade', c.n, Math.ceil(c.n * 1.1)].join(';')).join('\n');
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' })); a.download = 'lista-de-mudas-geohorus.csv'; document.body.appendChild(a); a.click(); setTimeout(() => a.remove(), 500);
  };
}
