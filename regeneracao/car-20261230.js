// car.js · CAR do imóvel e comentários do Código Florestal (Lei 12.651/2012) para a área desenhada.
// 1) Imóvel principal: vem da consulta pública ao vivo do SICAR (bases.js): código, área, módulos fiscais, condição.
// 2) APP, Reserva Legal, área consolidada etc. declaradas: não são públicas no WFS do SICAR; entram pelo arquivo
//    .zip que o usuário baixa no SICAR (do imóvel ou da base do município). O arquivo é lido só no navegador.
// 3) Comentários: regras da Lei 12.651/2012 conferidas no texto da lei (arts. 3º, 4º, 7º, 12, 17, 61-A, 61-B, 66, 67).
// Nada aqui é guardado no repositório nem enviado a servidor.
'use strict';

const CF = { declarado: null, mfManual: null, camada: null };
const AMZ_LEGAL = ['AC', 'AM', 'AP', 'PA', 'RO', 'RR', 'MT', 'TO', 'MA'];
// temas do .zip do SICAR (nome do arquivo → tema)
const TEMAS_CAR = [
  [/RESERVA[_ ]?LEGAL|(^|[^A-Z])ARL([^A-Z]|$)/i, 'rl', 'Reserva Legal', '#2e7d32'],
  [/APP|PRESERVACAO[_ ]?PERMANENTE/i, 'app', 'APP', '#1e88e5'],
  [/CONSOLIDADA/i, 'cons', 'Área consolidada', '#ff9800'],
  [/VEGETACAO[_ ]?NATIVA|REMANESCENTE/i, 'veg', 'Vegetação nativa', '#66bb6a'],
  [/USO[_ ]?RESTRITO/i, 'restrito', 'Uso restrito', '#8e24aa'],
  [/SERVIDAO/i, 'serv', 'Servidão administrativa', '#757575'],
  [/POUSIO/i, 'pousio', 'Pousio', '#a1887f'],
  [/AREA[_ ]?IMOVEL|IMOVEL/i, 'imovel', 'Imóvel', '#ffd54f'],
];
const NOME_TEMA = Object.fromEntries(TEMAS_CAR.map(([, k, n]) => [k, n]));
const COR_TEMA = Object.fromEntries(TEMAS_CAR.map(([, k, , c]) => [k, c]));

// ---------- geometria simples (graus, ~400 pontos dentro da área) ----------
function cfPontos(polis, alvo = 500) {
  let a = 180, b = 90, c = -180, d = -90; for (const p of polis) for (const [x, y] of p[0]) { a = Math.min(a, x); b = Math.min(b, y); c = Math.max(c, x); d = Math.max(d, y); }
  const kx = Math.cos((b + d) / 2 * Math.PI / 180); let passo = Math.sqrt((c - a) * kx * (d - b) / alvo) || 1e-4, pts = [];
  for (let t = 0; t < 5 && pts.length < alvo * .5; t++, passo /= 1.5) { pts = []; for (let y = b + passo / 2; y < d; y += passo) for (let x = a + passo / kx / 2; x < c; x += passo / kx) if (cfDentro(x, y, polis)) pts.push([x, y]); }
  if (!pts.length) pts.push(polis[0][0][0]);
  return { pts, bbox: [a, b, c, d], kx };
}
function cfAnel(x, y, aneis) { let ins = false; for (const r of aneis) for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const [xi, yi] = r[i], [xj, yj] = r[j]; if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) ins = !ins; } return ins; }
const cfDentro = (x, y, polis) => polis.some(p => cfAnel(x, y, p));
function cfPolis(g) { if (!g) return []; if (g.type === 'Polygon') return [g.coordinates]; if (g.type === 'MultiPolygon') return g.coordinates; if (g.type === 'GeometryCollection') return g.geometries.flatMap(cfPolis); return []; }
function cfBbox(polis) { let a = 180, b = 90, c = -180, d = -90; for (const p of polis) for (const [x, y] of p[0]) { a = Math.min(a, x); b = Math.min(b, y); c = Math.max(c, x); d = Math.max(d, y); } return [a, b, c, d]; }
const cfToca = (u, v) => !(u[2] < v[0] || v[2] < u[0] || u[3] < v[1] || v[3] < u[1]);

// ---------- leitura do .zip do SICAR (JSZip + shpjs, carregados só quando usados) ----------
function cfScript(src, sri) { return new Promise((ok, no) => { if (document.querySelector(`script[src="${src}"]`)) return ok(); const s = document.createElement('script'); s.src = src; s.integrity = sri; s.crossOrigin = 'anonymous'; s.onload = ok; s.onerror = () => no(new Error('não consegui carregar o leitor de shapefile')); document.head.appendChild(s); }); }
async function cfLibs() {
  if (!window.JSZip) await cfScript('https://cdnjs.cloudflare.com/ajax/libs/jszip/3.10.1/jszip.min.js', 'sha384-+mbV2IY1Zk/X1p/nWllGySJSUN8uMs+gUAN10Or95UBH0fpj6GfKgPmgC5EXieXG');
  if (!window.shp) await cfScript('https://cdn.jsdelivr.net/npm/shpjs@4.0.4/dist/shp.min.js', 'sha384-All+uTLkqRBeyGd6OkVGJGbq2ChIKDWUrewcZ+uQDZzF11/b9sgw5p714836LTKO');
}
const temaDe = nome => { const t = TEMAS_CAR.find(([re]) => re.test(nome)); return t ? t[1] : null; };
async function cfLerArquivo(file, polis) {
  await cfLibs();
  const buf = await file.arrayBuffer(), colecoes = [];   // [{nome, fc}]
  const juntar = (nome, res) => { for (const fc of [].concat(res)) colecoes.push({ nome: fc.fileName || nome, fc }); };
  if (/\.(geo)?json$/i.test(file.name)) juntar(file.name, JSON.parse(new TextDecoder().decode(buf)));
  else {
    const z = await JSZip.loadAsync(buf), internos = Object.values(z.files).filter(e => !e.dir && /\.zip$/i.test(e.name));
    for (const e of internos) { try { juntar(e.name, await shp.parseZip(await e.async('arraybuffer'))); } catch (er) { /* zip interno sem shapefile */ } }
    if (Object.values(z.files).some(e => /\.shp$/i.test(e.name))) juntar(file.name, await shp.parseZip(buf));
  }
  if (!colecoes.length) throw new Error('não achei shapefile no arquivo');
  const caixa = cfBbox(polis), temas = {};
  for (const { nome, fc } of colecoes) {
    const t = temaDe(nome.split('/').pop()) || temaDe(nome); if (!t) continue;
    const feats = (fc.features || []).filter(f => { const P = cfPolis(f.geometry); return P.length && cfToca(cfBbox(P), caixa); });
    if (feats.length) (temas[t] = temas[t] || []).push(...feats);
  }
  if (!Object.keys(temas).length) throw new Error('o arquivo não tem temas do CAR (APP, Reserva Legal, área consolidada…) sobre esta área');
  const A = cfPontos(polis), frac = {};
  for (const [t, fs] of Object.entries(temas)) { const P = fs.flatMap(f => cfPolis(f.geometry)); frac[t] = A.pts.filter(([x, y]) => cfDentro(x, y, P)).length / A.pts.length; }
  return { arquivo: file.name, temas, frac };
}

// vários arquivos (as bases do município vêm um tema por arquivo): junta os temas e recalcula
async function cfLerVarios(files, polis) {
  if (files.length === 1) return cfLerArquivo(files[0], polis);
  const temas = {}, lidos = [], falhas = [];
  for (const f of files) { try { const d = await cfLerArquivo(f, polis); lidos.push(f.name); for (const [t, fs] of Object.entries(d.temas)) (temas[t] = temas[t] || []).push(...fs); } catch (e) { falhas.push(f.name); } }
  if (!Object.keys(temas).length) throw new Error('nenhum dos arquivos tem temas do CAR sobre esta área');
  const A = cfPontos(polis), frac = {};
  for (const [t, fs] of Object.entries(temas)) { const P = fs.flatMap(f => cfPolis(f.geometry)); frac[t] = A.pts.filter(([x, y]) => cfDentro(x, y, P)).length / A.pts.length; }
  return { arquivo: lidos.length > 2 ? lidos.length + ' arquivos' : lidos.join(' + '), temas, frac };
}

// ---------- dados do caso ----------
function cfContexto(r) {
  const B = r.bases || {}, uf = B.uf || null, imv = (B.carImoveis || [])[0] || null;
  const bioma = ((B.temas || []).find(t => t.id === 'bioma') || { itens: [] }).itens.slice().sort((a, b) => (b.frac || 0) - (a.frac || 0))[0];
  const mf = Number.isFinite(CF.mfManual) ? CF.mfManual : imv && Number.isFinite(imv.mf) ? imv.mf : null;
  const D = CF.declarado && CF.declarado.r === r ? CF.declarado : null;
  const pos2008 = Object.entries(r.perdaAno || {}).filter(([a]) => +a >= 2009).reduce((s, [, v]) => s + v, 0);
  // APP: declarada (arquivo) > modelada (satélite) > rio oficial do IBGE a até 30 m
  const appFonte = D && D.frac.app != null ? ['declarada no CAR', D.frac.app] : Number.isFinite(r.fApp) ? ['modelada pelo relevo', r.fApp] : Number.isFinite(B.app30) ? ['a até 30 m de rio oficial do IBGE', B.app30] : null;
  return { uf, imv, mf, bioma: bioma ? bioma.rotulo : '', D, pos2008, appFonte, nascente: !!(r.appHa && r.appHa.nas > 0), amz: uf && AMZ_LEGAL.includes(uf), outros: (B.carImoveis || []).length };
}
const fx = v => v.toLocaleString('pt-BR', { maximumFractionDigits: 1 });
function faixa61A(mf) { return mf <= 1 ? [5, '§ 1º'] : mf <= 2 ? [8, '§ 2º'] : mf <= 4 ? [15, '§ 3º'] : [null, '§ 4º, II']; }

// ---------- comentários do Código Florestal ----------
function cfComentarios(r) {
  const c = cfContexto(r), out = [], add = (t, art, nivel = 0) => out.push({ t, art, nivel });
  const app = c.appFonte && c.appFonte[1] >= .01, rl = c.D && c.D.frac.rl >= .01, cons = c.D && c.D.frac.cons >= .01, peq = c.mf != null && c.mf <= 4;
  if (c.mf != null) add(`Imóvel com ${fx(c.mf)} módulo(s) fiscal(is): ${peq ? 'até 4 módulos, faixa das regras mais brandas para pequenos imóveis' : 'acima de 4 módulos'}.${c.imv && !Number.isFinite(CF.mfManual) ? ' Dado do SICAR.' : ' Valor informado à mão.'}`, 'Lei 12.651/2012, art. 3º, V; arts. 61-A e 67');
  else add('Módulos fiscais do imóvel desconhecidos: as faixas mínimas de recomposição da APP consolidada e a regra da Reserva Legal de pequenos imóveis dependem disso. Informe abaixo, se souber.', 'Lei 12.651/2012, arts. 61-A e 67', 1);
  if (app) {
    add(`${Math.round(c.appFonte[1] * 100)}% da área está em APP (${c.appFonte[0]}). A vegetação da APP deve ser mantida; se foi suprimida, o dono deve recompor, e a obrigação passa a quem comprar o imóvel.`, 'art. 7º, caput e §§ 1º e 2º', 1);
    if (c.mf != null) {
      const [m, par] = faixa61A(c.mf);
      add(`Se o uso na APP começou antes de 22/07/2008 (área rural consolidada), a recomposição mínima ao longo de rio é de ${m ? m + ' m' : '20 a 100 m, conforme o PRA do estado'}, contados da borda da calha, qualquer que seja a largura do rio${c.nascente ? '; em volta de nascente, raio mínimo de 15 m' : ''}. Se o uso é posterior, vale a APP inteira: 30 m para rio de até 10 m de largura e 50 m em volta de nascente.`, `art. 3º, IV; art. 61-A, ${par}${c.nascente ? ' e § 5º' : ''}; art. 4º, I, a, e IV`);
      if (peq) add(`Para imóvel de até ${c.mf <= 2 ? '2' : '4'} módulos fiscais em 22/07/2008, a soma das APPs a recompor não passa de ${c.mf <= 2 ? '10%' : '20%'} da área total do imóvel.`, `art. 61-B, ${c.mf <= 2 ? 'I' : 'II'}`);
    } else add('Se o uso na APP é anterior a 22/07/2008 (área consolidada), a faixa mínima a recompor depende dos módulos fiscais (5, 8, 15 m ou 20 a 100 m ao longo de rios; 15 m em nascentes). Se é posterior, vale a APP inteira do art. 4º.', 'art. 61-A, §§ 1º a 5º; art. 4º');
    add(`Métodos aceitos na APP: condução da regeneração natural, plantio de nativas, ou os dois juntos${peq ? '; em pequena propriedade ou posse rural familiar, também nativas intercaladas com exóticas lenhosas, perenes ou de ciclo longo em até 50% da área (SAF)' : ''}.`, 'art. 61-A, § 13, I a IV');
  }
  if (c.pos2008 > 0) add(`O satélite mostra ${fx(c.pos2008)} ha de mata perdida depois de 22/07/2008 dentro da área: nessa parte não há área consolidada, e a recomposição segue a regra integral.${rl ? ' Em Reserva Legal desmatada sem autorização depois dessa data, a atividade deve ser suspensa e a recomposição, iniciada.' : ''} Confira em campo e nas imagens.`, `art. 3º, IV${rl ? '; art. 17, §§ 3º e 4º' : ''}`, 2);
  if (rl) {
    add(`${Math.round(c.D.frac.rl * 100)}% da área está na Reserva Legal declarada no CAR. ${c.amz ? 'Na Amazônia Legal, o percentual da RL depende da vegetação (art. 12, I).' : 'Fora da Amazônia Legal, a RL é de 20% do imóvel.'}`, c.amz ? 'art. 12, I' : 'art. 12, II', 1);
    add('Se a RL era menor que o exigido em 22/07/2008, o dono pode recompor, deixar regenerar ou compensar. A recomposição termina em até 20 anos, com pelo menos 1/10 da área a cada 2 anos, e pode usar SAF com exóticas ou frutíferas combinadas com nativas regionais, em até 50% da área a recuperar, com direito à exploração econômica.', 'art. 66, I a III e §§ 2º a 4º');
    if (peq) add('Imóvel de até 4 módulos fiscais em 22/07/2008: a RL pode ser a vegetação nativa que existia nessa data, sem novas conversões.', 'art. 67');
  }
  if (cons) add(`${Math.round(c.D.frac.cons * 100)}% da área está declarada como área consolidada no CAR. Em APP consolidada, além da faixa a recompor, o CAR exige técnicas de conservação do solo e da água, e não pode haver novas conversões.`, 'art. 61-A, §§ 9º e 11');
  if (c.D && !app && !rl) add('Pelo CAR enviado, a área não está em APP nem em Reserva Legal. A recuperação vem de outro título (licença, PRAD exigido em processo, TAC ou compensação), que define as metas.', 'IN Ibama 14/2024; Lei 12.651/2012');
  if (!c.D) add('APP e Reserva Legal declaradas não são públicas no serviço do SICAR. Para os comentários sobre RL e área consolidada, abra o arquivo do CAR do imóvel (botão acima).', 'SICAR');
  if (/atl[aâ]ntica/i.test(c.bioma)) add('Bioma Mata Atlântica: vale também a Lei da Mata Atlântica. Quando a vegetação em recuperação atingir estágio médio ou avançado, a supressão passa a ter regras próprias. O estágio segue a resolução Conama do estado.', 'Lei 11.428/2006; Decreto 6.660/2008');
  if (c.outros > 1) add(`${c.outros} imóveis do CAR tocam a área: confira divisas e sobreposições antes de assumir obrigações de um só imóvel.`, 'SICAR', 1);
  return { c, itens: out };
}

// ---------- borda: % da área a menos de 35 m do limite (parâmetro da plataforma) ----------
function cfBorda(polis, lim = 35) {
  const A = cfPontos(polis, 600), k = A.kx * 111320, m = 110540, seg = [];
  for (const p of polis) for (const r of p) for (let i = 0; i < r.length - 1; i++) seg.push([r[i], r[i + 1]]);
  let perto = 0;
  for (const [x, y] of A.pts) { let d = Infinity; for (const [[x0, y0], [x1, y1]] of seg) { const ax = (x0 - x) * k, ay = (y0 - y) * m, bx = (x1 - x) * k, by = (y1 - y) * m, dx = bx - ax, dy = by - ay, t = Math.max(0, Math.min(1, -(ax * dx + ay * dy) / ((dx * dx + dy * dy) || 1e-12))); d = Math.min(d, Math.hypot(ax + t * dx, ay + t * dy)); if (d <= lim) break; } if (d <= lim) perto++; }
  return perto / A.pts.length;
}

// ---------- painel na aba Diagnóstico ----------
function mostrarLegal(r) {
  const el = $('legal-cf'); if (!el || !r || atual !== r) return;
  const B = r.bases, { c, itens } = cfComentarios(r), imv = c.imv;
  const imovelH = !B ? '<p class="fonte">Consultando o SICAR…</p>' : imv
    ? `<table class="bases-t"><tr><th>Imóvel no CAR</th><th>Dado público (SICAR)</th></tr>
        <tr><td>Código</td><td>${esc(imv.cod)}</td></tr><tr><td>Área declarada</td><td>${fmtHa(imv.ha)}</td></tr>
        <tr><td>Módulos fiscais</td><td>${fx(imv.mf)}</td></tr><tr><td>Situação</td><td>${esc(imv.cond || imv.status || '')}</td></tr>
        <tr><td>Parte da área desenhada</td><td>${Math.round(imv.frac * 100)}%${c.outros > 1 ? ` · ${c.outros} imóveis tocam a área` : ''}</td></tr></table>
       <div class="botoes"><button id="cf-ver">${CF.camada ? 'Esconder' : 'Mostrar'} o contorno do imóvel</button></div>`
    : B.erros.some(e => /^CAR:/.test(e)) ? '<p class="fonte">O SICAR não respondeu agora, então não dá para dizer se há imóvel no CAR aqui. Tente de novo em alguns minutos ou abra o arquivo do CAR abaixo.</p>'
    : '<p class="fonte">Nenhum imóvel do CAR sobre a área.</p>';
  const D = c.D, decl = D ? `<table class="bases-t"><tr><th>Declarado no CAR (${esc(D.arquivo)})</th><th>% da área</th></tr>${Object.entries(D.frac).filter(([t]) => t !== 'imovel').map(([t, f]) => `<tr><td><i class="sw" style="background:${COR_TEMA[t]}"></i>${NOME_TEMA[t]}</td><td>${Math.round(f * 100)}%</td></tr>`).join('')}</table>` : '';
  el.innerHTML = `${imovelH}
    <details class="cf-op"><summary>Abrir o CAR do imóvel (APP, Reserva Legal, área consolidada) · opcional</summary>
      <p class="sub">Baixe no SICAR o arquivo do imóvel, ou, na consulta pública do SICAR, as bases do município (APP, Reserva Legal, área consolidada…), e abra aqui. Dá para escolher vários arquivos de uma vez. Eles são lidos só neste navegador e não vão para nenhum servidor.</p>
      <div class="botoes"><label class="bt">Escolher arquivo .zip<input id="cf-arq" type="file" accept=".zip,.geojson,.json" multiple hidden></label></div>
      <div class="campo"><label for="cf-mf">Módulos fiscais (se o SICAR não trouxe ou for outro imóvel)</label><input id="cf-mf" type="number" inputmode="decimal" min="0" step="0.1" value="${Number.isFinite(CF.mfManual) ? CF.mfManual : ''}" placeholder="ex.: 3,5"></div>
      <p class="fonte" id="cf-msg" role="status"></p>
    </details>
    ${decl}
    <h3>O que o Código Florestal diz para esta área</h3>
    <ul class="cf-lista">${itens.map(i => `<li class="n${i.nivel}">${esc(i.t)} <span class="fonte">(${esc(i.art)})</span></li>`).join('')}</ul>
    <p class="fonte">Leitura automática da Lei 12.651/2012 a partir das bases e do que foi informado. Não substitui a análise do CAR pelo órgão ambiental nem o PRA do estado.</p>
    <h3>Borda da área</h3><p class="sub">${(() => { const b = Math.round((r.borda = r.borda ?? cfBorda(r.polis)) * 100);
      return `<b>${b}% da área</b> fica a menos de 35 m da divisa. Essa faixa perto da divisa é a borda: ali entra mais sol, vento, capim e fogo vindos de fora, e as mudas que gostam de sombra sofrem mais. ${b >= 60 ? 'Quase toda a área é borda (faixas estreitas, como APP de rio, são assim): comece fechando a divisa com pioneiras, que crescem rápido e fazem sombra, e capriche no aceiro e no controle do capim.' : b >= 30 ? 'Comece o plantio pela divisa, com pioneiras, para criar sombra para o miolo, e mantenha o aceiro limpo.' : 'A maior parte da área fica longe da divisa, o que ajuda as espécies de sombra.'}`; })()}</p>
    <p class="fonte">A faixa de 35 m é um parâmetro da plataforma para medir a borda, não uma regra de lei.</p>`;
  r.cf = { itens, ctx: c };
  if (typeof protDiag === 'function') protDiag(r);
  if ($('cf-ver')) $('cf-ver').onclick = () => { if (CF.camada) { mapa.removeLayer(CF.camada); CF.camada = null; } else if (imv && imv.geom) { CF.camada = L.geoJSON(imv.geom, { pmIgnore: true, interactive: false, style: { color: '#ffd54f', weight: 2.5, dashArray: '6 4', fillOpacity: 0 } }).addTo(mapa); } mostrarLegal(r); };
  $('cf-mf').onchange = () => { const v = parseFloat(String($('cf-mf').value).replace(',', '.')); CF.mfManual = Number.isFinite(v) && v > 0 ? v : null; mostrarLegal(r); };
  $('cf-arq').onchange = async e => {
    const fs = [...e.target.files]; if (!fs.length) return; $('cf-msg').textContent = fs.length > 1 ? `Lendo ${fs.length} arquivos…` : 'Lendo o arquivo…';
    try {
      const d = await cfLerVarios(fs, r.polis); CF.declarado = { ...d, r };
      if (CF.decl) mapa.removeLayer(CF.decl);
      CF.decl = L.layerGroup(Object.entries(d.temas).filter(([t]) => t !== 'imovel').map(([t, fs]) => L.geoJSON({ type: 'FeatureCollection', features: fs }, { pmIgnore: true, style: { color: COR_TEMA[t], weight: 1.5, fillColor: COR_TEMA[t], fillOpacity: .25 } }).bindTooltip(NOME_TEMA[t] + ' (CAR)', { sticky: true }))).addTo(mapa);
      gArea.eachLayer(l => l.bringToFront && l.bringToFront());
      mostrarLegal(r); if ($('cf-msg')) $('cf-msg').textContent = `Lido: ${Object.keys(d.temas).map(t => NOME_TEMA[t]).join(', ')}.`;
    } catch (er) { $('cf-msg').textContent = 'Não consegui ler: ' + er.message + '.'; }
  };
}
// nova área (ou área editada): o arquivo do CAR já lido continua valendo; recalcula as porcentagens
function cfNovaArea(r) {
  if (CF.declarado) { const A = cfPontos(r.polis), frac = {}; for (const [t, fs] of Object.entries(CF.declarado.temas)) { const P = fs.flatMap(f => cfPolis(f.geometry)); frac[t] = A.pts.filter(([x, y]) => cfDentro(x, y, P)).length / A.pts.length; } CF.declarado = { ...CF.declarado, frac, r }; }
  if (CF.camada) { mapa.removeLayer(CF.camada); CF.camada = null; }
  if ($('legal-cf')) $('legal-cf').innerHTML = '<p class="fonte">Consultando o SICAR…</p>';
  if ($('det-cerca') && $('det-cerca').open && typeof abrirCerca === 'function') abrirCerca(r);
  if (typeof osmEntorno === 'function') osmEntorno(r);
}
function limparLegal() { if ($('osm-risco')) $('osm-risco').innerHTML = ''; if (CF.camada) { mapa.removeLayer(CF.camada); CF.camada = null; } if (CF.decl) { mapa.removeLayer(CF.decl); CF.decl = null; } CF.declarado = null; }

// ---------- PRAD: preencher o formulário e o item do Código Florestal ----------
function cfPreencher() {
  const r = atual; if (!r || !r.bases) return; const c = cfContexto(r), imv = c.imv; if (!imv) return;
  const vazio = id => $(id) && !$(id).value.trim();
  if (vazio('pr-car')) $('pr-car').value = imv.cod;
  if (vazio('pr-imovel_ha')) $('pr-imovel_ha').value = fx(imv.ha);
  if (c.mf != null && $('pr-porte')) $('pr-porte').value = c.mf <= 4 ? 'pequeno' : 'medio';
}
function cfPRAD(r) {
  const cf = r.cf || cfComentarios(r);
  // no PDF saem as dicas de tela (botões, campos) e fica só o enquadramento
  const itens = cf.itens.filter(i => i.art !== 'SICAR').map(i => ({ ...i, t: i.t.replace(/\s*Informe abaixo, se souber\./, ' Confirmar no CAR.') }));
  if (!itens.length) return '';
  return `<h3>Enquadramento no Código Florestal (Lei 12.651/2012)</h3><ul>${itens.map(i => `<li>${esc(i.t)} (${esc(i.art)}).</li>`).join('')}</ul>
    <p class="nota-ed">Leitura automática feita pela plataforma a partir do CAR público, do arquivo do CAR (quando enviado) e das bases de satélite. Conferir com o demonstrativo do CAR e o PRA do estado.</p>`;
}
