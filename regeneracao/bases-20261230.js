// bases.js · Diagnóstico por bases oficiais (IBGE, SGB, SICAR), consultadas ao vivo pelo navegador.
// Funciona para qualquer polígono no Brasil: os serviços WFS liberam acesso direto (CORS).
// Nada é guardado: a consulta sai do navegador de quem usa. Na tabela, imóveis do CAR entram só como números
// (quantos tocam a área, situação, sobreposição). O imóvel principal (código, área, módulos fiscais e contorno,
// dados públicos do SICAR) vai para o painel do Código Florestal (car.js), só na tela, nunca no repositório.
'use strict';
// Regenerantes nativos por hectare, contados em campo. ÚNICO lugar para trocar os números: Diagnóstico, Projeto e PRAD leem daqui.
// Origem: roteiro da Embrapa, Documentos 373 (Skorupa et al., 2021), item 4.2: alto "por volta de 2 mil" por hectare, médio de mil a 2 mil,
// baixo menos de mil. São exemplos do roteiro, não limite legal: o próprio texto diz que o tamanho e o vigor das plantas também contam,
// e a seção sobre métodos cita 3 mil/ha como valor geral para talvez não precisar de intervenção.
const REGEN = { alto: 2000, medio: 1000 }; REGEN.ta = REGEN.alto.toLocaleString('pt-BR'); REGEN.tm = REGEN.medio.toLocaleString('pt-BR');
const classeRegen = n => n >= REGEN.alto ? 'A' : n >= REGEN.medio ? 'M' : 'B';
(function () {
  const IBGE = 'https://geoservicos.ibge.gov.br/geoserver/ows', SGB = 'https://geoservicos.sgb.gov.br/geoserver/ows',
    CAR = 'https://geoserver.car.gov.br/geoserver/sicar/wfs';
  const R = 6371008.8, rad = d => d * Math.PI / 180;

  // ---------- geometria (sem bibliotecas) ----------
  function bboxDe(polis) { let a = 180, b = 90, c = -180, d = -90; for (const p of polis) for (const [x, y] of p[0]) { a = Math.min(a, x); b = Math.min(b, y); c = Math.max(c, x); d = Math.max(d, y); } return [a, b, c, d]; }
  function dentroAneis(x, y, aneis) { let ins = false; for (const r of aneis) for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const [xi, yi] = r[i], [xj, yj] = r[j]; if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) ins = !ins; } return ins; }
  const dentroPolis = (x, y, polis) => polis.some(p => dentroAneis(x, y, p));
  function polisDe(g) { if (!g) return []; if (g.type === 'Polygon') return [g.coordinates]; if (g.type === 'MultiPolygon') return g.coordinates; return []; }
  function linhasDe(g) { if (!g) return []; if (g.type === 'LineString') return [g.coordinates]; if (g.type === 'MultiLineString') return g.coordinates; if (g.type === 'Polygon') return g.coordinates; if (g.type === 'MultiPolygon') return g.coordinates.flat(); return []; }
  // pontos de amostra dentro da área (grade regular) e na borda
  function amostrar(polis, alvo = 400) {
    const [a, b, c, d] = bboxDe(polis), kx = Math.cos(rad((b + d) / 2));
    const areaBox = (c - a) * kx * (d - b); let passo = Math.sqrt(areaBox / (alvo * 1.6)) || 1e-4, pts = [];
    for (let t = 0; t < 4 && pts.length < alvo * 0.5; t++, passo /= 1.6) {
      pts = []; const px = passo / kx;
      for (let y = b + passo / 2; y < d; y += passo) for (let x = a + px / 2; x < c; x += px) if (dentroPolis(x, y, polis)) pts.push([x, y]);
    }
    if (!pts.length) { const [x, y] = polis[0][0][0]; pts.push([x, y]); }
    const borda = []; for (const p of polis) for (const r of p) for (let i = 0; i < r.length - 1; i++) { const [x0, y0] = r[i], [x1, y1] = r[i + 1]; for (let s = 0; s < 4; s++) borda.push([x0 + (x1 - x0) * s / 4, y0 + (y1 - y0) * s / 4]); }
    return { pts, borda, kx, lat0: (b + d) / 2, polis, bb: [a, b, c, d] };
  }
  // distância em metros de um ponto a um segmento (projeção local)
  function dSeg(p, a, b, kx) {
    const ax = (a[0] - p[0]) * kx, ay = a[1] - p[1], bx = (b[0] - p[0]) * kx, by = b[1] - p[1], dx = bx - ax, dy = by - ay;
    const t = Math.max(0, Math.min(1, -(ax * dx + ay * dy) / ((dx * dx + dy * dy) || 1e-18)));
    return Math.hypot(ax + t * dx, ay + t * dy) * rad(1) * R;
  }
  // a linha passa por dentro da área? (vértice dentro do polígono ou cruzamento com a borda)
  function atravessa(A, l) {
    const [a, b, c, d] = A.bb, lado = (p, q, r) => (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]);
    for (let i = 0; i < l.length; i++) {
      const p = l[i], q = l[i + 1]; if (p[0] >= a && p[0] <= c && p[1] >= b && p[1] <= d && dentroPolis(p[0], p[1], A.polis)) return true;
      if (!q || Math.max(p[0], q[0]) < a || Math.min(p[0], q[0]) > c || Math.max(p[1], q[1]) < b || Math.min(p[1], q[1]) > d) continue;
      for (const pl of A.polis) for (const r of pl) for (let j = 0; j < r.length - 1; j++) if (lado(p, q, r[j]) * lado(p, q, r[j + 1]) < 0 && lado(r[j], r[j + 1], p) * lado(r[j], r[j + 1], q) < 0) return true;
    }
    return false;
  }
  function distArea(A, linhas) { if (linhas.some(l => atravessa(A, l))) return 0; let m = Infinity; for (const l of linhas) for (let i = 0; i < l.length - 1; i++) for (const p of A.borda.length > 600 ? A.borda.filter((_, k) => k % Math.ceil(A.borda.length / 600) === 0) : A.borda) m = Math.min(m, dSeg(p, l[i], l[i + 1], A.kx)); return m; }

  // ---------- WFS ----------
  async function wfs(url, camada, bbox, extra = {}) {
    const q = new URLSearchParams({ service: 'WFS', version: '1.0.0', request: 'GetFeature', typeName: camada, outputFormat: 'application/json', srsName: 'EPSG:4326', bbox: bbox.map(v => v.toFixed(6)).join(',') + ',EPSG:4326', maxFeatures: '400', ...extra });
    const ct = new AbortController(), to = setTimeout(() => ct.abort(), 40000);
    try { const r = await fetch(url + '?' + q, { signal: ct.signal }); if (!r.ok) throw new Error('HTTP ' + r.status); const g = await r.json(); return g.features || []; }
    finally { clearTimeout(to); }
  }
  const crescer = (bb, m) => { const dy = m / 111320, dx = dy / Math.cos(rad((bb[1] + bb[3]) / 2)); return [bb[0] - dx, bb[1] - dy, bb[2] + dx, bb[3] + dy]; };
  // % da área por classe (amostras dentro de cada polígono)
  function porClasse(A, feats, rotulo) {
    const cont = new Map(); let fora = 0;
    const fp = feats.map(f => ({ f, p: polisDe(f.geometry) }));
    for (const [x, y] of A.pts) { const h = fp.find(o => dentroPolis(x, y, o.p)); if (!h) { fora++; continue; } const k = rotulo(h.f.properties); const c = cont.get(k) || { n: 0, props: h.f.properties }; c.n++; cont.set(k, c); }
    return [...cont.entries()].map(([k, v]) => ({ rotulo: k, frac: v.n / A.pts.length, props: v.props })).sort((a, b) => b.frac - a.frac);
  }
  const limpa = s => String(s ?? '').replace(/\s+/g, ' ').trim();

  // ---------- leitura de cada tema ----------
  function lerSolo(c) {
    const p = c.props, g = (limpa(p.grande_gru) + ' ' + limpa(p.subgrupos)).toLowerCase(), o = limpa(p.ordem).toUpperCase(), rel = limpa(p.relevo).toLowerCase(), notas = []; let nivel = 0;
    if (/distr|álic|alic/.test(g)) { notas.push('baixa fertilidade natural: prever adubação de cova'); nivel = Math.max(nivel, 1); }
    if (/eutr/.test(g)) notas.push('boa fertilidade natural');
    if (/coeso/.test(g)) { notas.push('camada coesa: covas mais fundas ou subsolagem na linha'); nivel = Math.max(nivel, 1); }
    if (/abrúpt|abrupt/.test(g)) { notas.push('mudança brusca de textura: mais risco de erosão'); nivel = Math.max(nivel, 1); }
    if (o === 'GLEISSOLO' || o === 'ORGANOSSOLO') { notas.push('solo encharcado: espécies que toleram alagamento'); nivel = Math.max(nivel, 1); }
    if (o === 'PLANOSSOLO') { notas.push('drenagem ruim no subsolo: escolher espécies tolerantes'); nivel = Math.max(nivel, 1); }
    if (o === 'NEOSSOLO' && /quartz/.test(limpa(p.subordem).toLowerCase())) { notas.push('arenoso, segura pouca água: irrigação de salvamento e hidrogel'); nivel = Math.max(nivel, 1); }
    if (o === 'NEOSSOLO' && /lit/.test(limpa(p.subordem).toLowerCase())) { notas.push('raso, com rocha perto: mudas menores e mais adensadas'); nivel = 2; }
    if (/forte ondulado|montanh|escarp/.test(rel)) { notas.push('relevo forte: controlar erosão (plantio em nível, cobertura do solo)'); nivel = Math.max(nivel, 1); }
    return { notas, nivel };
  }
  function lerGeodiv(c) {
    const p = c.props, notas = []; let nivel = 0;
    if (/alta/i.test(limpa(p.intemp_q)) || /brand/i.test(limpa(p.gr_coer))) notas.push('rocha alterável, solo profundo');
    if (/>30%|alta/i.test(limpa(p.poro_pri))) notas.push('boa infiltração da chuva');
    if (/morros|serras|escarp|montanh/i.test(limpa(p.relevo))) { notas.push('relevo de morros: atenção à erosão'); nivel = 1; }
    return { notas, nivel };
  }
  const NIV = ['favorável', 'atenção', 'restritivo'];

  async function consultar(polis, aviso = () => {}) {
    const A = amostrar(polis), bb = bboxDe(polis), bb3 = crescer(bb, 3000), bb10 = crescer(bb, 10000);
    const out = { temas: [], legal: [], camadas: {}, erros: [], quando: new Date().toISOString() };
    const tarefa = async (nome, fn) => { try { aviso(nome); await fn(); } catch (e) { out.erros.push(`${nome}: ${e.name === 'AbortError' ? 'o serviço não respondeu a tempo' : e instanceof TypeError ? 'o serviço não respondeu' : e.message}`); } };
    let uf = null;
    await Promise.all([
      tarefa('UF e bioma', async () => {
        const [ufs, bio] = await Promise.all([wfs(IBGE, 'CCAR:BC250_2025_lml_unidade_federacao_a', bb), wfs(IBGE, 'CGMAT:qg_2025_240_bioma', bb)]);
        const u = porClasse(A, ufs, p => p.sigla); uf = u[0]?.rotulo || null;
        const b = porClasse(A, bio, p => p.nm_bioma);
        out.temas.push({ id: 'bioma', tema: 'Bioma', itens: b.map(c => ({ rotulo: c.rotulo, frac: c.frac })), fonte: 'IBGE, Biomas (quadro geográfico 2025)' });
      }),
      tarefa('Solos', async () => {
        const f = await wfs(IBGE, 'BDIA:pedo_area', bb), cl = porClasse(A, f, p => limpa(p.legenda) || limpa(p.nom_unidad));
        out.camadas.solos = { feats: f, rotulo: p => limpa(p.legenda), titulo: 'Solos (IBGE 1:250 mil)' };
        out.temas.push({ id: 'solo', tema: 'Solos', itens: cl.map(c => { const l = lerSolo(c); return { rotulo: c.rotulo, frac: c.frac, det: [limpa(c.props.textura) && 'textura ' + limpa(c.props.textura), limpa(c.props.relevo) && 'relevo ' + limpa(c.props.relevo)].filter(Boolean).join(' · '), notas: l.notas, nivel: l.nivel }; }), fonte: 'IBGE, BDiA, Pedologia 1:250.000' });
      }),
      tarefa('Geologia', async () => {
        const f = await wfs(SGB, 'geosgb:litoestratigrafia_1m', bb), cl = porClasse(A, f, p => limpa(p.nome_pai || p.nome));
        out.camadas.geologia = { feats: f, rotulo: p => limpa(p.nome_pai || p.nome), titulo: 'Geologia (SGB 1:1 milhão)' };
        out.temas.push({ id: 'geol', tema: 'Geologia', itens: cl.map(c => ({ rotulo: c.rotulo, frac: c.frac, det: limpa(c.props.litotipos) + (c.props.era_max ? ' · ' + limpa(c.props.era_max) : '') })), fonte: 'SGB/CPRM, Litoestratigrafia 1:1.000.000' });
      }),
      tarefa('Geomorfologia', async () => {
        const f = await wfs(IBGE, 'BDIA:geom_area', bb), cl = porClasse(A, f, p => limpa(p.nm_unidade));
        out.camadas.geomorf = { feats: f, rotulo: p => limpa(p.nm_unidade), titulo: 'Geomorfologia (IBGE 1:250 mil)' };
        out.temas.push({ id: 'geom', tema: 'Relevo (geomorfologia)', itens: cl.map(c => ({ rotulo: c.rotulo, frac: c.frac, det: [limpa(c.props.compartimento), limpa(c.props.categoria), c.props.dens_dren ? 'drenagem ' + limpa(c.props.dens_dren) : ''].filter(Boolean).join(' · ') })), fonte: 'IBGE, BDiA, Geomorfologia 1:250.000' });
      }),
      tarefa('Vegetação original', async () => {
        const f = await wfs(IBGE, 'BDIA:vege_area', bb), cl = porClasse(A, f, p => limpa(p.nm_pretet || p.legenda_1) || limpa(p.legenda));
        out.camadas.vegetacao = { feats: f, rotulo: p => limpa(p.nm_pretet || p.legenda_1), titulo: 'Vegetação original (IBGE 1:250 mil)' };
        out.temas.push({ id: 'vege', tema: 'Vegetação de referência', itens: cl.map(c => ({ rotulo: c.rotulo, frac: c.frac, det: 'hoje: ' + (limpa(c.props.legenda_2) || '–'), notas: ['use espécies desta formação na lista do plantio'] })), fonte: 'IBGE, BDiA, Vegetação 1:250.000 (formação pretérita)' });
      }),
      tarefa('Geodiversidade', async () => {
        const f = await wfs(SGB, 'gestao-territorial:geodiversidade_1m', bb), cl = porClasse(A, f, p => limpa(p.unigeo || p.nome_unida));
        out.temas.push({ id: 'geod', tema: 'Terreno (geodiversidade)', itens: cl.map(c => { const l = lerGeodiv(c); return { rotulo: limpa(c.props.relevo) || c.rotulo, frac: c.frac, det: [limpa(c.props.declividad) && 'declive ' + limpa(c.props.declividad), limpa(c.props.lito_hidro) && 'aquífero ' + limpa(c.props.lito_hidro).toLowerCase()].filter(Boolean).join(' · '), notas: l.notas, nivel: l.nivel }; }), fonte: 'SGB/CPRM, Geodiversidade do Brasil 1:1.000.000' });
      }),
      tarefa('Água subterrânea', async () => {
        const f = await wfs(SGB, 'hidrogeologia:dominios_hidrogeologicos_2_5m', bb), cl = porClasse(A, f, p => limpa(p.dom));
        out.temas.push({ id: 'hidg', tema: 'Água subterrânea', itens: cl.map(c => ({ rotulo: c.rotulo, frac: c.frac, det: c.props.potenc ? 'potencial ' + limpa(c.props.potenc).toLowerCase() : '' })), fonte: 'SGB/CPRM, Domínios hidrogeológicos 1:2.500.000' });
      }),
      tarefa('Suscetibilidade', async () => {
        const [mm, inu] = await Promise.all([wfs(SGB, 'gestao-territorial:suscet_movimento_de_massa', bb), wfs(SGB, 'gestao-territorial:suscet_inundacao', bb)]);
        const a = porClasse(A, mm, p => 'deslizamento ' + limpa(p.classe).toLowerCase()), b = porClasse(A, inu, p => 'inundação ' + limpa(p.classe).toLowerCase());
        const itens = [...a, ...b].map(c => ({ rotulo: c.rotulo, frac: c.frac, nivel: /alta/.test(c.rotulo) ? 1 : 0, notas: /alta/.test(c.rotulo) ? ['suscetibilidade alta: proteger o solo e evitar revolvimento'] : [] }));
        out.temas.push({ id: 'susc', tema: 'Suscetibilidade a desastres', itens: itens.length ? itens : [{ rotulo: mm.length || inu.length ? 'fora das manchas mapeadas' : 'sem carta para este local', frac: null, semDado: !(mm.length || inu.length) }], fonte: 'SGB/CPRM, Cartas de suscetibilidade (municípios mapeados)' });
      }),
    ]);
    // dependem da UF
    const BC100 = { AC: 'CCAR:BC100_AC_2023_Trecho_Drenagem_L', AL: 'CCAR:BC100_AL_2022_Trecho_Drenagem_L', ES: 'CCAR:BC100_ES_2018_EDGV_3.0_Trecho_Drenagem_L', SE: 'CCAR:BC100_SE_2019_Trecho_Drenagem_L', RS: 'CCAR:BC100_RS_2021_Trecho_Drenagem_L' };
    await Promise.all([
      tarefa('Hidrografia oficial', async () => {
        const cam = BC100[uf] || 'CCAR:BC250_2025_hid_trecho_drenagem_l', esc = BC100[uf] ? '1:100.000' : '1:250.000';
        const f = await wfs(IBGE, cam, crescer(bb, 1500)), L = f.flatMap(x => linhasDe(x.geometry));
        out.camadas.hidro = { feats: f, linhas: true, titulo: `Rios oficiais (IBGE ${esc})` };
        const d = L.length ? distArea(A, L) : Infinity;
        let em30 = 0; if (L.length) for (const p of A.pts) { let m = Infinity; for (const l of L) for (let i = 0; i < l.length - 1 && m > 30; i++) m = Math.min(m, dSeg(p, l[i], l[i + 1], A.kx)); if (m <= 30) em30++; }
        out.app30 = L.length ? em30 / A.pts.length : 0; out.hidroDist = d;   // usados pelo painel do Código Florestal (car.js)
        out.legal.push({ id: 'hidro', item: 'Curso d’água oficial', valor: !L.length ? 'nenhum até 1,5 km' : d < 1 ? `atravessa a área · ${Math.round(em30 / A.pts.length * 100)}% da área a até 30 m` : `a ${Math.round(d)} m`, nivel: L.length && d <= 30 ? 1 : 0, nota: L.length && d <= 30 ? 'APP de 30 m no mínimo (Lei 12.651/2012, art. 4º), conforme a largura do rio' : '', fonte: `IBGE, Base Cartográfica ${esc}` });
      }),
      tarefa('Unidades de conservação', async () => {
        const f = await wfs(IBGE, 'CCAR:BC250_2019_Unidade_Protegida_A', bb10); let melhor = null;
        for (const x of f) { const P = polisDe(x.geometry), dentro = A.pts.filter(([a, b]) => dentroPolis(a, b, P)).length / A.pts.length, d = dentro > 0 ? 0 : distArea(A, P.flat()); if (!melhor || d < melhor.d) melhor = { d, dentro, p: x.properties }; }
        out.camadas.ucs = { feats: f, rotulo: p => limpa(p.nome), titulo: 'Unidades de conservação (IBGE)' };
        out.legal.push({ id: 'uc', item: 'Unidade de conservação', valor: !melhor ? 'nenhuma até 10 km' : melhor.d === 0 && melhor.dentro < .005 ? `encosta em ${limpa(melhor.p.nome)}` : melhor.d === 0 ? `${Math.round(melhor.dentro * 100)}% dentro de ${limpa(melhor.p.nome)}` : `${limpa(melhor.p.nome)} a ${(melhor.d / 1000).toLocaleString('pt-BR', { maximumFractionDigits: 1 })} km`, nivel: melhor && melhor.d <= 3000 ? 1 : 0, nota: melhor && melhor.d === 0 ? 'na UC: seguir o plano de manejo e falar com o órgão gestor' : melhor && melhor.d <= 3000 ? 'até 3 km de UC: faixa usada no licenciamento quando não há zona de amortecimento definida (Res. CONAMA 428/2010); boa chance de conectar com a UC' : '', fonte: 'IBGE, BC250 2019, Unidades protegidas' });
      }),
      tarefa('Terras indígenas e quilombolas', async () => {
        const [ti, tq] = await Promise.all([wfs(IBGE, 'CGMAT:qg_2022_610_terraindigena__v02', bb10), wfs(IBGE, 'CGMAT:qg_2022_620_territorioquilombola__v02', bb10)]);
        const perto = (fs, nm) => { let m = null; for (const x of fs) { const P = polisDe(x.geometry), d = A.pts.some(([a, b]) => dentroPolis(a, b, P)) ? 0 : Math.max(1, distArea(A, P.flat())); if (!m || d < m.d) m = { d, n: limpa(x.properties[nm]) }; } return m; };
        const a = perto(ti, 'nm_ti'), b = perto(tq, 'nm_tq'), fmt = (m, t) => !m ? `nenhum ${t} até 10 km` : m.d === 0 ? `dentro de ${t}` : `${t} a ${(m.d / 1000).toLocaleString('pt-BR', { maximumFractionDigits: 1 })} km`;
        out.legal.push({ id: 'tiq', item: 'Terra indígena / território quilombola', valor: fmt(a, 'TI') + ' · ' + fmt(b, 'território quilombola'), nivel: (a && a.d <= 10000) || (b && b.d <= 10000) ? 1 : 0, nota: (a && a.d === 0) || (b && b.d === 0) ? 'exige consulta à comunidade e ao órgão competente' : '', fonte: 'IBGE, quadro geográfico 2022 (Funai e Incra)' });
      }),
      tarefa('CAR', async () => {
        if (!uf) throw new Error('UF não identificada');
        const f = await wfs(CAR, 'sicar:sicar_imoveis_' + uf.toLowerCase(), bb);
        const P = f.map(x => ({ p: polisDe(x.geometry), s: x.properties.status_imovel, c: limpa(x.properties.condicao), t: x.properties.tipo_imovel }));
        let cob = 0, sob = 0; const toca = new Set();
        for (const [x, y] of A.pts) { let k = 0; P.forEach((o, i) => { if (dentroPolis(x, y, o.p)) { k++; toca.add(i); } }); if (k) cob++; if (k > 1) sob++; }
        const st = {}; [...toca].forEach(i => { const s = { AT: 'ativo', PE: 'pendente', SU: 'suspenso', CA: 'cancelado' }[P[i].s] || P[i].s; st[s] = (st[s] || 0) + 1; });
        const cond = {}; [...toca].forEach(i => { if (P[i].c) cond[P[i].c] = (cond[P[i].c] || 0) + 1; });
        // imóvel principal (o que cobre mais pontos da área): área, módulos fiscais e condição, para as regras do Código Florestal.
        // Fica só na memória do navegador (consulta pública ao vivo); não entra no repositório.
        const conta = new Map(); for (const [x, y] of A.pts) P.forEach((o, i) => { if (dentroPolis(x, y, o.p)) conta.set(i, (conta.get(i) || 0) + 1); });
        out.carImoveis = [...conta.entries()].sort((u, v) => v[1] - u[1]).map(([i, k]) => { const pr = f[i].properties; return { cod: pr.cod_imovel, ha: +pr.area, mf: +pr.m_fiscal, cond: limpa(pr.condicao), status: pr.status_imovel, tipo: pr.tipo_imovel, frac: k / A.pts.length, geom: f[i].geometry }; });
        out.legal.push({ id: 'car', item: 'Imóveis no CAR', valor: toca.size ? `${toca.size} imóvel(is) tocam a área (${Object.entries(st).map(([k, v]) => v + ' ' + k).join(', ')}) · ${Math.round(cob / A.pts.length * 100)}% da área coberta por CAR` + (sob ? ` · ${Math.round(sob / A.pts.length * 100)}% com CARs sobrepostos` : '') : 'nenhum imóvel do CAR sobre a área', det: Object.entries(cond).map(([k, v]) => `${v}× ${k}`).join(' · '), nivel: sob ? 1 : 0, nota: sob ? 'sobreposição entre CARs: resolver antes do PRA/PRAD' : toca.size ? 'APP e Reserva Legal declaradas: baixar os shapes do imóvel no SICAR para cruzar' : '', fonte: 'SICAR/SFB, imóveis (sem código nem contorno)' });
      }),
    ]);
    out.pontos = { n: A.pts.length };
    out.uf = uf;
    return out;
  }

  // nota-resumo por tema: favorável / atenção / restritivo / sem dado (pior nível entre classes com ≥ 10% da área)
  function resumo(t) { if (!t.itens.length || t.itens.every(i => i.semDado)) return 'sem dado'; const m = Math.max(0, ...t.itens.filter(i => (i.frac ?? 1) >= 0.1).map(i => i.nivel || 0)); return NIV[m]; }
  window.basesOficiais = { consultar, resumo, NIV };
})();
