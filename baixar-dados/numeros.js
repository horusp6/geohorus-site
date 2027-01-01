/* "Números da área": o que cada dado baixado diz sobre a área, igual ao quadro do plugin 0.6 (numeros.py).
   - polígonos: hectares dentro da área, por classe quando o dado tem classes (solo, uso, geologia...);
   - linhas: quilômetros dentro da área, por tipo;
   - pontos: quantos há, por tipo;
   - imagens: hectares por classe (mapas de cobertura, declividade, NDVI em faixas) ou mínimo, média e máximo (altitude).
   Se a pessoa escolheu um pacote por profissão, as perguntas daquele trabalho vêm primeiro.
   Tudo é contado aqui no navegador, com os dados que acabaram de chegar: nada é enviado. */
'use strict';
{
const GH = window.GH, T = GH.T, num = GH.num;
const MAX_FEICOES = 50000, MAX_UNIAO = 1500, MAX_LINHAS = 12;

/* Campos que dão o "tipo" de cada feição (mesma lista do plugin), além dos campos dos temas de estilos-mapa.js */
const CLASSE = {
  osm_vias: ['class'], osm_rios: ['class'], osm_agua: ['class'], osm_ferrovias: ['class'], osm_servicos: ['class'], osm_uso_solo: ['class'], osm_protegidas: ['class'],
  car_imoveis: ['ind_status_imovel'], minfra_transportes: ['tipo', 'situacao'], anp_pocos: ['situacao', 'categoria'],
  sgb_recursos_minerais: ['substancias', 'status_economico'], iphan_sitios_arqueologicos: ['ds_natureza'], iphan_bens_materiais: ['ds_classificacao', 'ds_tipo_bem'],
  embrapa_erodibilidade: ['erod_um'], embrapa_aptidao_agricola: ['apt_comp1'], embrapa_zae_cana: ['aptd_edafo'], embrapa_agua_disponivel: ['c1_ord'],
  sgb_geodiversidade: ['nome_unida', 'unigeo'], sgb_hidrogeologia: ['potenc', 'dom'], sgb_litoestratigrafia_250k: ['nome', 'sigla'],
  anm_processos: ['fase', 'substancia'], inpe_focos: ['satelite'], ibge_rodovias: ['tipotrecho', 'jurisdicao'], dnit_snv: ['sg_tipo_tr', 'ds_superfi', 'tipo_pnv'],
  ibge_drenagem: ['regime', 'tipotrechodrenagem']
};
const chave = id => /^car_imoveis_/.test(id) ? 'car_imoveis' : id;
const vazio = v => v == null || !String(v).trim() || /^(none|null|-)$/i.test(String(v).trim());

/* ---------- medidas na esfera (as mesmas do resto da página) ---------- */
const haPol = p => p.reduce((s, a, i) => s + (i ? -1 : 1) * GH.areaAnelHa(a), 0);
const R = 6371008.8, rad = Math.PI / 180;
const kmLinha = l => { let s = 0; for (let i = 1; i < l.length; i++) { const [x0, y0] = l[i - 1], [x1, y1] = l[i], a = Math.sin((y1 - y0) * rad / 2) ** 2 + Math.cos(y0 * rad) * Math.cos(y1 * rad) * Math.sin((x1 - x0) * rad / 2) ** 2; s += 2 * R * Math.asin(Math.min(1, Math.sqrt(a))); } return s / 1000; };
const dentroCaixa = (ps, b) => ps.every(p => p[0].every(([x, y]) => x >= b[0] - 1e-9 && x <= b[2] + 1e-9 && y >= b[1] - 1e-9 && y <= b[3] + 1e-9));
const poligonos = g => g.type === 'Polygon' ? [g.coordinates] : g.type === 'MultiPolygon' ? g.coordinates : [];
const linhas = g => g.type === 'LineString' ? [g.coordinates] : g.type === 'MultiLineString' ? g.coordinates : [];
const pontos = g => g.type === 'Point' ? [g.coordinates] : g.type === 'MultiPoint' ? g.coordinates : [];

/* ---------- Aviso de escala (regra de Tobler, igual ao plugin) ----------
   O menor detalhe de um mapa 1:N tem cerca de N/2000 metros. Se a área tem menos de 20 desses detalhes
   de lado, o dado só dá uma ideia geral dela. */
GH.denominador = f => { const e = /1\s*:\s*([\d.\s]+)/.exec(String((f && f.escala) || '')); return e ? +e[1].replace(/[^\d]/g, '') || 0 : GH.escalaDoDado ? GH.escalaDoDado(f) : 0; };
GH.avisoEscala = function (f, ha) {
  const n = GH.denominador(f); if (!n || !(ha > 0)) return '';
  const detalhe = n / 2000, lado = Math.sqrt(ha * 1e4); if (lado >= 20 * detalhe) return '';
  return T`escala 1:${num(n)}: o menor detalhe tem uns ${num(detalhe)} m e a área tem uns ${num(lado)} m de lado. Serve como ideia geral; para laudo ou projeto, confirme em campo ou com dado mais detalhado`;
};

/* ---------- Vetores ---------- */
GH.numerosVetor = function (f, camadas, area) {
  const t = GH.temaVetor(f.id), campos = [...new Set([...(CLASSE[chave(f.id)] || []), ...((t && t.campos) || [])])];
  const inteiras = !!f.manter_inteiras, partes = { ha: new Map(), km: new Map(), pontos: new Map() }, total = { ha: 0, km: 0, pontos: 0 }, n = { ha: 0, km: 0, pontos: 0 }, pecas = [], pecasClasse = new Map(); // pecasClasse: polígonos de cada classe (0.9.1)
  const classe = p => { for (const c of campos) if (!vazio(p[c])) { const s = String(p[c]).trim(); return s[0].toUpperCase() + s.slice(1); } return campos.length ? T('Sem classe') : ''; };
  const soma = (k, c, v) => { total[k] += v; n[k]++; if (c) partes[k].set(c, (partes[k].get(c) || 0) + v); };
  let lidas = 0;
  for (const cam of camadas) for (const x of cam.feats) {
    if (++lidas > MAX_FEICOES) break; const g = x.geometry; if (!g) continue; const c = classe(x.properties || {});
    if (/Polygon/.test(g.type)) {
      let ps = poligonos(g);
      // inteiro (bacias, UCs) ou sem recorte (defeito na origem): mede só o pedaço dentro da área
      if (inteiras || x.semRecorte || !dentroCaixa(ps, area.bbox)) { try { ps = polygonClipping.intersection(ps, area.multi); } catch { ps = []; } }
      const v = ps.reduce((s, p) => s + haPol(p), 0); if (v <= 0) continue; soma('ha', c, v); if (pecas.length < MAX_UNIAO) pecas.push(...ps.map(p => [p])); if (c) { const l = pecasClasse.get(c) || []; if (l.length < MAX_UNIAO) l.push(...ps.map(p => [p])); pecasClasse.set(c, l); }
    } else if (/LineString/.test(g.type)) {
      const ls = inteiras && GH.cortarLinha ? linhas(g).flatMap(l => GH.cortarLinha(area, l)) : linhas(g), v = ls.reduce((s, l) => s + kmLinha(l), 0); if (v > 0) soma('km', c, v);
    } else if (/Point/.test(g.type)) { for (const p of pontos(g)) if (!inteiras || GH.dentro(area, p[0], p[1])) soma('pontos', c, 1); }
  }
  // área coberta de verdade (sobreposições contadas uma vez só): o CAR e outros dados declarados se sobrepõem
  let coberta = total.ha; if (n.ha > 1 && n.ha <= MAX_UNIAO && pecas.length > 1) { try { coberta = polygonClipping.union(...pecas).reduce((s, p) => s + haPol(p), 0); } catch { coberta = total.ha; } }
  // 0.9.1 (igual ao plugin): com sobreposição, cada classe também é medida pela união (no CAR, "AT" passava do tamanho da área)
  if (total.ha > coberta * 1.001) for (const [c, l] of pecasClasse) if (l.length > 1 && l.length <= MAX_UNIAO) { try { partes.ha.set(c, Math.min(partes.ha.get(c), polygonClipping.union(...l).reduce((s, p) => s + haPol(p), 0))); } catch { /* fica a soma */ } }
  const r = []; for (const k of ['ha', 'km', 'pontos']) if (n[k]) r.push({ tipo: k, total: total[k], n: n[k], coberta: k === 'ha' ? Math.min(coberta, total[k]) : null, pct: k === 'ha' ? 100 * Math.min(coberta, area.ha) / area.ha : null, classes: [...partes[k]].sort((a, b) => b[1] - a[1]) });
  return r;
};

/* ---------- Imagens ---------- */
GH.numerosImagem = function (x, est, area) {
  if (!est || est.tipo === 'foto') return null;
  const { bandas, grade: g, nodata: nd } = x, b = bandas[0]; let dentro; try { dentro = GH.mascaraArea(g, area, proj4(GH.defCrs(4326), g.def)); } catch { return null; }
  const geogr = g.epsg === 4326 || g.epsg === 4674, inteiro = b instanceof Int16Array && est.tipo === 'faixas' && /NDVI|EVI/.test(est.titulo) ? 1e-4 : 1;
  const tab = new Map(); if (est.tipo === 'classes') est.classes.forEach((c, i) => c.v.forEach(v => tab.set(v, i)));
  const nc = (est.classes || []).length, cont = new Float64Array(nc); let sem = 0, mn = Infinity, mx = -Infinity, sv = 0, sp = 0;
  const conta = est.tipo === 'classes' || est.tipo === 'faixas';
  for (let l = 0; l < g.h; l++) {
    const ha = (geogr ? g.rx * 111320 * Math.cos((g.y1 - (l + .5) * g.ry) * rad) * g.ry * 110574 : g.rx * g.ry) / 1e4;
    for (let c = 0, o = l * g.w; c < g.w; c++, o++) {
      if (!dentro[o]) continue; const v = b[o]; if (v === nd || !isFinite(v)) { sem += ha; continue; }
      if (conta) { let k = -1; if (est.tipo === 'classes') k = tab.has(v) ? tab.get(v) : -1; else { const q = v * inteiro; for (let i = 0; i < nc; i++) if (q < est.classes[i].ate) { k = i; break; } if (k < 0) k = nc - 1; } if (k < 0) sem += ha; else cont[k] += ha; }
      else { const q = v * (est.fator || 1); if (q < mn) mn = q; if (q > mx) mx = q; sv += q * ha; sp += ha; }
    }
  }
  if (conta) { const tot = cont.reduce((a, v) => a + v, 0); if (!tot) return null; return { tipo: 'classesImagem', total: tot, sem, classes: est.classes.map((c, i) => [T(c.nome), cont[i]]).filter(c => c[1] > 0).sort((a, b) => b[1] - a[1]) }; }
  return sp ? { tipo: 'faixa', min: mn, max: mx, media: sv / sp, unidade: est.tipo === 'relevo' ? 'm' : '' } : null;
};

/* ---------- Frases ---------- */
const casas = v => v >= 100 ? 0 : v >= 10 ? 1 : 2;
const ha = v => GH.unidade === 'us' ? num(v * 2.4710538, casas(v)) + ' ac' : num(v, casas(v)) + ' ha';
const km = v => GH.unidade === 'us' ? num(v / 1.609344, 2) + ' mi' : num(v, 2) + ' km';
const pct = (v, t) => t ? ' (' + (v / t < .001 ? '<' + num(.1, 1) : num(100 * v / t, 1)) + '%)' : '';
function frase(r, area) {
  if (r.tipo === 'ha') return T`cobre ${ha(r.coberta)}, ${num(r.pct, 1)}% da área, em ${num(r.n)} ${T(r.n === 1 ? 'feição' : 'feições')}` + (r.total > r.coberta * 1.01 + .01 ? T` (somadas dão ${ha(r.total)}: há sobreposição entre elas)` : '');
  if (r.tipo === 'km') return T`${km(r.total)} dentro da área, em ${num(r.n)} ${T(r.n === 1 ? 'trecho' : 'trechos')}`;
  if (r.tipo === 'pontos') return r.total === 1 ? T('1 ponto na área') : T`${num(r.total)} pontos na área`;
  if (r.tipo === 'faixa') return T`mínimo ${num(r.min, 1)}${r.unidade}, média ${num(r.media, 1)}${r.unidade}, máximo ${num(r.max, 1)}${r.unidade}`;
  return T`${ha(r.total)} com dado` + (r.sem > .01 * (r.total + r.sem) ? T`, ${ha(r.sem)} sem dado` : '');
}
// % da área (vetor) ou % do que tem dado (imagem)
const itemClasse = (r, [c, v], area) => r.tipo === 'pontos' ? `${c}: ${num(v)}` : r.tipo === 'km' ? `${c}: ${km(v)}` : `${c}: ${ha(v)}${pct(v, r.tipo === 'ha' ? area.ha : r.total)}`;

/* Junta tudo: um bloco por dado baixado; as perguntas da profissão escolhida vêm antes. */
GH.montarNumeros = function (prontos, area, pacote) {
  const blocos = [];
  for (const p of prontos) {
    if (p.erro || p.vazio || !p.numeros || !p.numeros.length) continue;
    for (const r of p.numeros) { const nome = r.rotulo ? `${p.f.nome}: ${r.rotulo}` : p.f.nome; blocos.push({ id: p.f.id, nome, orgao: p.f.orgao, frase: frase(r, area), classes: (r.classes || []).slice(0, MAX_LINHAS).map(c => itemClasse(r, c, area)), resto: Math.max(0, (r.classes || []).length - MAX_LINHAS), r, aviso: GH.avisoEscala(p.f, area.ha) }); }
  }
  const perguntas = pacote && pacote.perguntas ? pacote.perguntas.map(q => ({ texto: T(q.texto), blocos: blocos.filter(b => GH.idsDaqui(q.ids).includes(b.id)) })) : [];
  return { blocos, perguntas };
};

/* Tela: perguntas primeiro, depois um item por dado */
GH.desenharNumeros = function (alvo, N, el) {
  const bloco = b => el('li', {}, el('b', { textContent: b.nome }), ': ' + b.frase + '.', ...(b.classes.length ? [el('ul', {}, ...b.classes.map(c => el('li', { textContent: c })), ...(b.resto ? [el('li', { textContent: T`e mais ${b.resto} classes (lista inteira no .csv)` })] : []))] : []), ...(b.aviso ? [el('small', { className: 'av', textContent: '⚠ ' + b.aviso[0].toUpperCase() + b.aviso.slice(1) + '.' })] : []));
  const partes = [];
  if (N.perguntas.length) partes.push(el('h4', { textContent: T('Perguntas do seu trabalho') }), el('ol', { className: 'perg' }, ...N.perguntas.map(q => el('li', {}, el('b', { textContent: q.texto }), q.blocos.length ? el('ul', {}, ...q.blocos.map(bloco)) : el('p', { className: 'dica', textContent: T('Nenhum dado desta pergunta chegou: marque os dados dela ou tente de novo.') })))));
  partes.push(el('h4', { textContent: T('Tudo o que foi baixado') }), el('ul', { className: 'nums' }, ...N.blocos.map(bloco)));
  alvo.replaceChildren(...partes);
};

/* Arquivos para o .zip: NUMEROS_DA_AREA.html (para ler) e .csv (para planilha) */
GH.arquivosNumeros = function (N, area, pacote) {
  const e = GH.escapar, data = GH.data(new Date());
  const li = b => `<li><b>${e(b.nome)}</b> <small>(${e(b.orgao)})</small>: ${e(b.frase)}.${b.classes.length ? '<ul>' + b.classes.map(c => '<li>' + e(c) + '</li>').join('') + (b.resto ? '<li>' + e(T`e mais ${b.resto} classes (lista inteira no .csv)`) + '</li>' : '') + '</ul>' : ''}${b.aviso ? '<br><small>⚠ ' + e(b.aviso) + '.</small>' : ''}</li>`;
  const html = `<!doctype html><html lang="${GH.EN ? 'en' : 'pt-BR'}"><meta charset="utf-8"><title>${e(T('Números da área'))}: ${e(area.nome)}</title><style>body{font:15px/1.5 Arial,sans-serif;margin:2em auto;max-width:900px;padding:0 1em;color:#0B3439}li{margin:.35em 0}small{color:#4F6968}h2{margin-top:1.6em}</style>`
    + `<h1>${e(T('Números da área'))}: ${e(area.nome)}</h1><p>${e(GH.areaTxt(area.ha))}. ${e(T`Contado em ${data}, no navegador, com os dados baixados.`)} ${e(T('Áreas e comprimentos medidos na esfera; imagens contadas pixel a pixel dentro da área.'))}</p>`
    + (N.perguntas.length ? `<h2>${e(T('Perguntas do seu trabalho'))}${pacote ? ': ' + e(T(pacote.nome)) : ''}</h2><ol>${N.perguntas.map(q => `<li><b>${e(q.texto)}</b><ul>${q.blocos.map(li).join('') || '<li>' + e(T('Nenhum dado desta pergunta chegou: marque os dados dela ou tente de novo.')) + '</li>'}</ul></li>`).join('')}</ol>` : '')
    + `<h2>${e(T('Tudo o que foi baixado'))}</h2><ul>${N.blocos.map(li).join('')}</ul><p><small>${e(T('Números automáticos: servem para conhecer a área. Para laudo, use a escala certa e confira em campo.'))}</small></p><p><a href="https://geohorus.com/">geohorus.com</a></p></html>`;
  const q = v => '"' + String(v).replace(/"/g, '""') + '"', n = v => GH.EN ? String(+v.toFixed(4)) : String(+v.toFixed(4)).replace('.', ',');
  const linhas = [[T('dado'), T('órgão'), T('item'), T('valor'), T('unidade'), T('% da área')].map(q).join(';')];
  for (const b of N.blocos) {
    const r = b.r, un = r.tipo === 'km' ? 'km' : r.tipo === 'pontos' ? T('pontos') : r.tipo === 'faixa' ? r.unidade : 'ha';
    if (r.tipo === 'faixa') for (const [k, v] of [[T('mínimo'), r.min], [T('média'), r.media], [T('máximo'), r.max]]) linhas.push([b.nome, b.orgao, k, n(v), un, ''].map(q).join(';'));
    else { linhas.push([b.nome, b.orgao, T('total'), n(r.tipo === 'ha' ? r.coberta : r.total), un, r.tipo === 'ha' ? n(r.pct) : ''].map(q).join(';')); for (const [c, v] of r.classes || []) linhas.push([b.nome, b.orgao, c, n(v), un, un === 'ha' ? n(100 * v / area.ha) : ''].map(q).join(';')); }
  }
  return { html, csv: '\uFEFF' + linhas.join('\r\n') + '\r\n' };
};
}
