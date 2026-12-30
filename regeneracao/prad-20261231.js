// prad.js · Gera um PRAD Completo (IN Ibama nº 14/2024, Anexo II) a partir do que a plataforma mede e do que o usuário preenche.
// Modelo de capítulos e quadros: PRADs da GEO HORUS (2026). Tudo é montado no navegador; nada é enviado a servidor.
// Usa as funções globais de app.js e ferramentas.js (mapa, classes, camadas, relatório).
'use strict';

// ---------- coordenadas: SIRGAS 2000 (elipsoide GRS80) ↔ UTM ----------
const GRS = { a: 6378137, f: 1 / 298.257222101 }, K0 = 0.9996;
GRS.e2 = GRS.f * (2 - GRS.f); GRS.ep2 = GRS.e2 / (1 - GRS.e2);
const fusoUTM = lon => Math.floor((lon + 180) / 6) + 1;
function paraUTM(lat, lon, fuso) {
  const { a, e2, ep2 } = GRS, l0 = rad(fuso * 6 - 183), p = rad(lat), l = rad(lon);
  const N_ = a / Math.sqrt(1 - e2 * Math.sin(p) ** 2), T = Math.tan(p) ** 2, C = ep2 * Math.cos(p) ** 2, A = Math.cos(p) * (l - l0);
  const Mm = a * ((1 - e2 / 4 - 3 * e2 ** 2 / 64 - 5 * e2 ** 3 / 256) * p - (3 * e2 / 8 + 3 * e2 ** 2 / 32 + 45 * e2 ** 3 / 1024) * Math.sin(2 * p) + (15 * e2 ** 2 / 256 + 45 * e2 ** 3 / 1024) * Math.sin(4 * p) - (35 * e2 ** 3 / 3072) * Math.sin(6 * p));
  const E = K0 * N_ * (A + (1 - T + C) * A ** 3 / 6 + (5 - 18 * T + T * T + 72 * C - 58 * ep2) * A ** 5 / 120) + 500000;
  let Nn = K0 * (Mm + N_ * Math.tan(p) * (A * A / 2 + (5 - T + 9 * C + 4 * C * C) * A ** 4 / 24 + (61 - 58 * T + T * T + 600 * C - 330 * ep2) * A ** 6 / 720));
  if (lat < 0) Nn += 10000000;
  return [E, Nn];
}
function deUTM(E, Nn, fuso, sul = true) {
  const { a, e2, ep2 } = GRS, l0 = rad(fuso * 6 - 183), x = E - 500000, y = sul ? Nn - 10000000 : Nn;
  const Mm = y / K0, mu = Mm / (a * (1 - e2 / 4 - 3 * e2 ** 2 / 64 - 5 * e2 ** 3 / 256)), e1 = (1 - Math.sqrt(1 - e2)) / (1 + Math.sqrt(1 - e2));
  const p1 = mu + (3 * e1 / 2 - 27 * e1 ** 3 / 32) * Math.sin(2 * mu) + (21 * e1 ** 2 / 16 - 55 * e1 ** 4 / 32) * Math.sin(4 * mu) + (151 * e1 ** 3 / 96) * Math.sin(6 * mu) + (1097 * e1 ** 4 / 512) * Math.sin(8 * mu);
  const N1 = a / Math.sqrt(1 - e2 * Math.sin(p1) ** 2), T1 = Math.tan(p1) ** 2, C1 = ep2 * Math.cos(p1) ** 2, R1 = a * (1 - e2) / (1 - e2 * Math.sin(p1) ** 2) ** 1.5, D = x / (N1 * K0);
  const lat = p1 - (N1 * Math.tan(p1) / R1) * (D * D / 2 - (5 + 3 * T1 + 10 * C1 - 4 * C1 * C1 - 9 * ep2) * D ** 4 / 24 + (61 + 90 * T1 + 298 * C1 + 45 * T1 * T1 - 252 * ep2 - 3 * C1 * C1) * D ** 6 / 720);
  const lon = l0 + (D - (1 + 2 * T1 + C1) * D ** 3 / 6 + (5 - 2 * C1 + 28 * T1 - 3 * C1 * C1 + 8 * ep2 + 24 * T1 * T1) * D ** 5 / 120) / Math.cos(p1);
  return [lat * 180 / Math.PI, lon * 180 / Math.PI];
}
const nf = (v, d = 2) => Number(v).toLocaleString('pt-BR', { minimumFractionDigits: d, maximumFractionDigits: d });
const moeda = v => nf(v, 2);
function gms(v, eixo) {
  const h = eixo === 'lat' ? (v < 0 ? 'S' : 'N') : (v < 0 ? 'W' : 'E'); let x = Math.abs(v), g = Math.floor(x), m = Math.floor((x - g) * 60), s = ((x - g) * 60 - m) * 60;
  if (s >= 59.995) { s = 0; m++; } if (m === 60) { m = 0; g++; }
  return `${g}°${String(m).padStart(2, '0')}'${s.toFixed(2).replace('.', ',').padStart(5, '0')}"${h}`;
}
function azim(dE, dN) { let z = Math.atan2(dE, dN) * 180 / Math.PI; if (z < 0) z += 360; const g = Math.floor(z), m = Math.floor((z - g) * 60), s = Math.round(((z - g) * 60 - m) * 60); return `${g}°${String(m).padStart(2, '0')}'${String(s === 60 ? 59 : s).padStart(2, '0')}"`; }

// ---------- memorial descritivo (vértices em UTM, azimutes e distâncias) ----------
function memorial(r) {
  const anel0 = r.polis[0][0], c = centroide(r.polis), fuso = fusoUTM(c[0]), partes = [];
  let nV = 0, areaT = 0, perT = 0;
  r.polis.forEach((p, ip) => p.forEach((anel, ia) => {
    const pts = anel.slice(0, anel[0][0] === anel.at(-1)[0] && anel[0][1] === anel.at(-1)[1] ? -1 : undefined);
    const v = pts.map(([lon, lat]) => { const [E, Nn] = paraUTM(lat, lon, fuso); nV++; return { id: 'V-' + String(nV).padStart(2, '0'), lat, lon, E, N: Nn }; });
    let area = 0, per = 0;
    v.forEach((a, i) => { const b = v[(i + 1) % v.length]; a.az = azim(b.E - a.E, b.N - a.N); a.d = Math.hypot(b.E - a.E, b.N - a.N); a.prox = b.id; per += a.d; area += a.E * b.N - b.E * a.N; });
    area = Math.abs(area) / 2;
    if (ia === 0) { areaT += area; perT += per; } else areaT -= area;
    partes.push({ nome: r.polis.length > 1 ? `Polígono ${ip + 1}` : 'Área do PRAD', buraco: ia > 0, v, area, per });
  }));
  return { fuso, partes, areaT, perT, nV, anel0 };
}
function centroide(polis) { let x = 0, y = 0, n = 0; for (const p of polis) for (const [a, b] of p[0]) { x += a; y += b; n++; } return [x / n, y / n]; }

// ---------- dados externos: clima (NASA POWER) e bacias (IBGE ottobacias) ----------
async function comTempo(p, ms) { return Promise.race([p, new Promise((_, no) => setTimeout(() => no(new Error('o serviço não respondeu a tempo')), ms))]); }
async function climaPOWER(lat, lon) {
  const u = `https://power.larc.nasa.gov/api/temporal/climatology/point?parameters=PRECTOTCORR,T2M,RH2M&community=AG&longitude=${lon.toFixed(3)}&latitude=${lat.toFixed(3)}&format=JSON`;
  const j = await comTempo(fetch(u).then(r => { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); }), 30000);
  const P = j.properties.parameter, MES = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'], DIAS = [31, 28.25, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  const chuva = MES.map((m, i) => P.PRECTOTCORR[m] * DIAS[i]), temp = MES.map(m => P.T2M[m]), ur = MES.map(m => P.RH2M ? P.RH2M[m] : NaN);
  return { chuva, temp, ur, anual: chuva.reduce((s, v) => s + v, 0), tmed: P.T2M.ANN, periodo: (j.header && j.header.range) || '' };
}
function estacaoChuvosa(cl) {   // meses com chuva acima da média mensal, em sequência contínua mais longa (circular)
  const lim = cl.anual / 12, ok = cl.chuva.map(v => v >= lim); let melhor = [0, 0];
  for (let i = 0; i < 12; i++) { if (!ok[i] || ok[(i + 11) % 12]) continue; let n = 0; while (n < 12 && ok[(i + n) % 12]) n++; if (n > melhor[1]) melhor = [i, n]; }
  return melhor[1] ? melhor : [cl.chuva.indexOf(Math.max(...cl.chuva)), 1];
}
const MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
async function baciasIBGE(lat, lon) {
  const d = .002, bb = [lon - d, lat - d, lon + d, lat + d].map(v => v.toFixed(5)).join(','), out = {};
  for (const n of [4, 5, 6]) {
    const q = new URLSearchParams({ service: 'WFS', version: '1.0.0', request: 'GetFeature', typeName: `CREN:bacias_nivel_${n}`, outputFormat: 'application/json', srsName: 'EPSG:4326', bbox: bb + ',EPSG:4326', maxFeatures: '20' });
    try {
      const g = await comTempo(fetch('https://geoservicos.ibge.gov.br/geoserver/ows?' + q).then(r => r.json()), 30000);
      const f = (g.features || []).find(f => { const P = f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates; return P.some(p => dentroAnel(lon, lat, p)); });
      if (f) out[n] = { nome: f.properties.nome_bacia, curso: f.properties.curso_prin, cod: f.properties.cod_otto, supra: f.properties.suprabacia };
    } catch (e) { out.erro = e.message; }
  }
  return out;
}
function dentroAnel(x, y, aneis) { let ins = false; for (const r of aneis) for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const [xi, yi] = r[i], [xj, yj] = r[j]; if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) ins = !ins; } return ins; }

// ---------- cenário ambiental (art. 7º) e Termo de Referência (art. 9º a 13 e Anexo I) ----------
function cenarioAmbiental(r) {
  const cls = r.classes || {}, ha = c => (cls[c] || {}).ha || 0, tot = [3, 4, 5, 6, 7, 8].reduce((s, c) => s + ha(c), 0) || 1;
  const regen = (ha(6) + ha(7) + ha(8)) / tot, aberto = (ha(3) + ha(4) + ha(5)) / tot, solo = ha(3) / tot;
  const s = r.campo && r.campo.sintese || {}, reg = s.reg, inv = s.inv;
  const perto = r.dMed <= 200, longe = !(r.dMed <= 600);
  const por = [];
  por.push(`${pct(regen)} da área com regeneração ou mata e ${pct(aberto)} aberta (pasto, lavoura ou solo exposto), pelas classes de satélite`);
  por.push(Number.isFinite(r.dMin) ? `mata remanescente: ${distMataTxt(r)}; ${pct(r.mata200)} do entorno de 200 m é mata` : 'nenhuma mata remanescente até 650 m');
  if (Number.isFinite(reg)) por.push(`${reg.toLocaleString('pt-BR')} regenerantes nativos/ha medidos em campo`);
  if (Number.isFinite(inv)) por.push(`${inv}% de cobertura de invasoras medida em campo`);
  if (solo >= .1) por.push(`${pct(solo)} com solo exposto no período seco`);
  let c = 'B';
  if ((regen >= .6 && perto && !(inv > 40)) || (reg >= REGEN.alto && perto)) c = 'A';
  if ((aberto >= .7 && (longe || r.mata600 < .1)) || solo >= .3 || inv > 70 || (Number.isFinite(reg) && reg < 300 && longe)) c = 'C';
  // mesmo potencial do Diagnóstico (motor único): Alto → cenário A, Médio → B, Baixo → C
  if (r.idx && typeof criterios === 'function' && $('c-reg')) { const kk = criterios(r); if (kk.geral) { c = { A: 'A', M: 'B', B: 'C' }[kk.geral]; if (kk.conf !== 'alta') por.push('potencial estimado por sensoriamento remoto' + (kk.nCampo ? ' com parte dos dados de campo' : '') + ', a confirmar em campo'); } }
  return { c, por, regen, aberto, solo };
}
const CEN_TXT = {
  A: 'alto potencial de regeneração natural: regeneração abundante ou vizinhança de vegetação nativa diversa e densa, solo pouco compactado e pouca competição de invasoras (art. 7º, I)',
  B: 'médio potencial de regeneração natural: alguma regeneração, vegetação nativa próxima, solo pouco compactado e possível presença de invasoras, demandando plantio de mudas, semeadura direta ou enriquecimento (art. 7º, II)',
  C: 'baixo potencial de regeneração natural: sem regenerantes nem vegetação nativa próxima, com possível solo degradado ou domínio de invasoras, demandando plantio em área total e técnicas de correção e conservação do solo (art. 7º, III)',
};
function termoRef(c, porte, ate1mf) {
  if (c === 'A' && porte === 'pequeno') return ate1mf ? { tr: 'Execução imediata (sem PRAD)', anexo: 'Anexo VI', art: 'art. 13, II' } : { tr: 'PRAD Simplificado', anexo: 'Anexo III', art: 'art. 12' };
  if (c === 'A' && ate1mf) return { tr: 'PRAD Simplificado (excepcionalmente) ou PRAD Completo', anexo: 'Anexo III ou II', art: 'art. 13, I, e art. 11, I' };
  if (c === 'B' && porte === 'pequeno') return { tr: 'PRAD Simplificado', anexo: 'Anexo III', art: 'art. 12' };
  return { tr: 'PRAD Completo', anexo: 'Anexo II', art: c === 'C' ? 'art. 11, III' : c === 'B' ? 'art. 11, II' : 'art. 11, I' };
}

// ---------- lista-base de espécies (Mata Atlântica do Nordeste) ----------
// Lista da Tabela 3 dos PRADs da GEO HORUS de Mata Atlântica do Nordeste (2026), com base em Dantas et al. (2017); sem Conocarpus erectus (excluída a pedido do órgão).
const ESPECIES_MA_NE = `Anacardiaceae|Tapirira guianensis Aubl.|Cupiúba|SI
Anacardiaceae|Spondias mombin L.|Cajá|SI
Anacardiaceae|Thyrsodium spruceanum Benth.|Caboatã-de-leite|ST
Annonaceae|Annona glabra L.|Araticum-do-brejo|P
Annonaceae|Annona sp.|Araticum-da-mata|SI
Annonaceae|Xylopia frutescens Aubl.|Embira-preta|P
Annonaceae|Annona montana Macfad.|Araticum|SI
Annonaceae|Xylopia brasiliensis Spreng.|Pindaíba|ST
Apocynaceae|Hancornia speciosa Gomes|Mangabeira|SI
Araliaceae|Schefflera morototoni (Aubl.)|Sambacuim|P
Bignoniaceae|Tabebuia sp.|Pau-d'arco|ST
Bignoniaceae|Tabebuia impetiginosa (Mart. ex DC.) Standl.|Pau-d'arco-roxo|ST
Burseraceae|Protium heptaphyllum (Aubl.) Marchand|Amescla|ST
Cecropiaceae|Cecropia sp.|Embaúba|P
Chrysobalanaceae|Licania tomentosa (Benth.) Fritsch|Oiti-da-praia|ST
Lecythidaceae|Lecythis sp.|Sapucaia|ST
Fabaceae|Albizia pedicellaris (DC.) L. Rico|Jaguarana|SI
Fabaceae|Andira fraxinifolia Benth.|Angelim-do-mato|ST
Fabaceae|Andira nitida Mart. ex Benth.|Angelim|ST
Fabaceae|Bauhinia glabra Jacq.|Pata-de-vaca|P
Fabaceae|Bowdichia virgilioides Kunth|Sucupira|ST
Fabaceae|Dialium guianense (Aubl.) Sandwith|Pau-ferro-da-mata|ST
Fabaceae|Mimosa bimucronata (DC.) Kuntze|Maricá|P
Fabaceae|Senna spectabilis (DC.) H.S.Irwin & Barneby|São-João|P
Fabaceae|Senna multijuga (Rich.) H.S.Irwin & Barneby|Aleluia|P
Fabaceae|Sclerolobium densiflorum Benth.|Ingá-porco|P
Fabaceae|Stryphnodendron pulcherrimum (Willd.) Hochr.|Favinha|SI
Fabaceae|Hymenaea sp.|Jatobá|ST
Fabaceae|Caesalpinia echinata Lam.|Pau-brasil|ST
Fabaceae|Piptadenia stipulacea (Benth.) Ducke|Amorosa|P
Fabaceae|Stryphnodendron adstringens (Mart.) Coville|Barbatimão|SI
Fabaceae|Inga sp.|Ingá|P
Melastomataceae|Miconia affinis DC.||P
Melastomataceae|Miconia albicans (Sw.) Steud.||P
Melastomataceae|Miconia hypoleuca (Benth.) Triana||P
Melastomataceae|Miconia multiflora Cogn. ex Britton|Camudé|P
Melastomataceae|Miconia prasina (Sw.) DC.|Camudé|P
Melastomataceae|Miconia pyrifolia Naudin||P
Myrtaceae|Myrcia sylvatica (G.Mey.) DC.|Araçá|ST
Myrtaceae|Psidium guajava L.|Goiabeira|P
Myrtaceae|Eugenia aff. uniflora L.|Pitanga|ST
Myrtaceae|Eugenia speciosa Cambess.|Ubaia-doce|ST
Rubiaceae|Genipa americana L.|Jenipapo|SI
Sapindaceae|Cupania racemosa Radlk.|Caboatã-de-rego|SI
Sapindaceae|Cupania sp.|Cabuatã|SI`.split('\n').map(l => { const [fam, sp, pop, g] = l.split('|'); return { fam, sp, pop, g }; });
const GRUPO = { P: 'Pioneira', SI: 'Secundária inicial', ST: 'Secundária tardia' };
// respostas do questionário da aba Projeto; se ela não foi aberta, usa as ameaças marcadas no formulário do PRAD
function respPRAD(f = {}) {
  const base = $('q-obj') ? respostas() : { obj: f.uso === 'saf' ? 'saf' : 'prad', maq: !!f.amea_maq, rec: 'm' };
  return { ...base, gado: !!f.amea_gado, fogo: !!f.amea_fogo, capim: !!f.amea_capim };
}
// método da classe: motor único (o mesmo da aba Projeto e do Diagnóstico); se o técnico trocou à mão na aba Projeto, vale a escolha dele
function metodoPRAD(r, c, q, a = {}, f = {}) {
  const P = r.projeto, auto = regraMetodo(r, c, { ...respostasMetodo(r), ...a }, f);
  if (P && P.manual && P.manual[c] && P.zonas[c] && P.zonas[c] !== auto.m) return { m: P.zonas[c], por: 'método escolhido pelo técnico na aba Projeto', ref: [] };
  return auto;
}

// ---------- formulário ----------
const CAMPOS_PRAD = ['adm', 'adm_doc', 'adm_end', 'imovel', 'municipio', 'imovel_ha', 'porte', 'ate1mf', 'car', 'matricula', 'processo', 'auto', 'embargo',
  'rt1', 'rt1_form', 'rt1_reg', 'rt1_ctf', 'rt1_art', 'rt2', 'rt2_form', 'rt2_reg', 'causa', 'descricao', 'uso', 'inicio', 'anos', 'amea_gado', 'amea_fogo', 'amea_capim', 'amea_formiga', 'amea_maq', 'amea_erosao',
  'amea_cana', 'amea_montante', 'protocolo', 'veg_ref', 'rastreio', 'carbono'];
function lerForm() {
  const f = {}; for (const k of CAMPOS_PRAD) { const el = $('pr-' + k); if (!el) continue; f[k] = el.type === 'checkbox' ? el.checked : el.value.trim(); }
  PRAD_AREA.f = f;   // fica com a área aberta (minhas.js)
  if (pradTemImovel(f)) try { localStorage.setItem('geohorus-prad', JSON.stringify(f)); } catch (e) { /* navegador sem armazenamento */ }
  return f;
}
const pradTemImovel = f => !!(f && (f.adm || f.imovel || f.car || f.processo));
function pradUltimo() { try { const f = JSON.parse(localStorage.getItem('geohorus-prad') || '{}'); return f && typeof f === 'object' ? f : {}; } catch (e) { return {}; } }
// cada área tem o seu formulário: de um PRAD para o próximo só passa o responsável técnico. usar = trazer tudo do último, a pedido
function preencherForm(usar) {
  const ult = pradUltimo(), novo = !PRAD_AREA.f || usar;
  let f = usar ? ult : PRAD_AREA.f ? { ...PRAD_AREA.f } : Object.fromEntries(MA_TECNICO.filter(k => ult[k]).map(k => [k, ult[k]]));
  $('pr-ult').hidden = !novo || usar || !pradTemImovel(ult); $('pr-ult-t').textContent = String(ult.imovel || ult.adm || 'sem nome');
  if (f.rt1 === 'Paulo Santos Neto' && f.rt1_form === 'Geógrafo' && !f.rt1_reg) { delete f.rt1; delete f.rt1_form; }   // valor antigo pré-preenchido: o responsável técnico é quem digita
  const q = $('q-obj') ? respostas() : {};
  const pad = { anos: '4', porte: 'medio', uso: 'conservacao', causa: 'supressao', amea_formiga: true, amea_gado: !!q.gado, amea_fogo: !!q.fogo, amea_capim: !!q.capim, amea_maq: !!q.maq };
  if (!f.inicio) { const d = new Date(); f.inicio = `${d.getFullYear() + (d.getMonth() >= 2 ? 1 : 0)}-03`; }
  for (const k of CAMPOS_PRAD) { const el = $('pr-' + k); if (!el) continue; const v = k in f ? f[k] : pad[k]; if (el.type === 'checkbox') el.checked = !!v; else if (v != null) el.value = v; else if (el.tagName === 'SELECT') el.selectedIndex = 0; else el.value = ''; }
  if (typeof cfPreencher === 'function') cfPreencher();   // CAR público do imóvel (car.js), só onde estiver vazio
}
const CAUSAS = { supressao: 'supressão (corte raso) de vegetação nativa', pecuaria: 'pecuária (pastoreio e pisoteio)', agricultura: 'cultivo agrícola', fogo: 'incêndio ou queimada', mineracao: 'extração mineral', obra: 'obra civil ou terraplenagem', outro: 'outra causa (descrever)' };
const USOS = {
  conservacao: 'manutenção permanente da cobertura vegetal nativa, com finalidade exclusivamente conservacionista',
  rl: 'composição da Reserva Legal do imóvel, com vegetação nativa e eventual manejo sustentável autorizado (Lei nº 12.651/2012)',
  app: 'Área de Preservação Permanente recomposta, com as restrições de uso do art. 7º e seguintes da Lei nº 12.651/2012',
  saf: 'sistema agroflorestal com espécies nativas, onde a legislação permitir manejo sustentável',
};

// ---------- pranchas A4 (mapa + grade UTM + norte + escala gráfica; carimbo e legenda em HTML) ----------
const PW = 1240, PH = 650;   // pixels da área do mapa na prancha (impressa com ~277 mm de largura)
function quadroCentro(lat, lon, larguraM, W, H) {
  const q = L.CRS.EPSG3857.project(L.latLng(lat, lon)), K = Math.cos(rad(lat)), w = larguraM / K, h = w * H / W;
  return { x0: q.x - w / 2, x1: q.x + w / 2, y0: q.y - h / 2, y1: q.y + h / 2, W, H, K };
}
async function tilesRel(c, Q, url, zmax = 18) {
  const R = 20037508.342789244, span = Q.x1 - Q.x0, z = Math.min(zmax, Math.ceil(Math.log2(Q.W * 2 * R / (256 * span)))), n = 2 ** z, ts = 2 * R / n;
  const tx0 = Math.floor((Q.x0 + R) / ts), tx1 = Math.floor((Q.x1 + R) / ts), ty0 = Math.floor((R - Q.y1) / ts), ty1 = Math.floor((R - Q.y0) / ts), tar = [];
  for (let tx = tx0; tx <= tx1; tx++) for (let ty = ty0; ty <= ty1; ty++) tar.push(new Promise(ok => { const im = new Image(); im.crossOrigin = 'anonymous';
    im.onload = () => { const X = -R + tx * ts, Y = R - ty * ts, [a, b] = qPx(Q, X, Y), [e, f] = qPx(Q, X + ts, Y - ts); c.drawImage(im, a, b, e - a, f - b); ok(); };
    im.onerror = ok; setTimeout(ok, 9000); im.src = url(z, tx, ty); }));
  await Promise.all(tar);
}
const ESRI_REF = 'https://server.arcgisonline.com/ArcGIS/rest/services/';
const VIAS = (z, x, y) => `${ESRI_REF}Reference/World_Transportation/MapServer/tile/${z}/${y}/${x}`, NOMES = (z, x, y) => `${ESRI_REF}Reference/World_Boundaries_and_Places/MapServer/tile/${z}/${y}/${x}`;
const llPx = (Q, lat, lon) => { const q = L.CRS.EPSG3857.project(L.latLng(lat, lon)); return qPx(Q, q.x, q.y); };
function gradeUTM(c, Q, fuso) {
  const cant = [[Q.x0, Q.y0], [Q.x1, Q.y0], [Q.x0, Q.y1], [Q.x1, Q.y1]].map(([x, y]) => { const ll = L.CRS.EPSG3857.unproject(L.point(x, y)); return paraUTM(ll.lat, ll.lng, fuso); });
  const Es = cant.map(p => p[0]), Ns = cant.map(p => p[1]), lado = Math.max(...Es) - Math.min(...Es);
  const passo = [10, 20, 50, 100, 200, 250, 500, 1000, 2000, 2500, 5000, 10000, 20000].find(p => lado / p <= 6) || 50000;
  c.save(); c.lineWidth = 1; c.strokeStyle = 'rgba(255,255,255,.55)'; c.setLineDash([6, 4]); c.font = '600 11px Inter, Arial, sans-serif';
  const rotulo = (t, x, y, rot) => { c.save(); c.translate(x, y); if (rot) c.rotate(-Math.PI / 2); c.setLineDash([]); c.lineWidth = 3; c.strokeStyle = 'rgba(255,255,255,.9)'; c.strokeText(t, 0, 0); c.fillStyle = '#111'; c.fillText(t, 0, 0); c.restore(); };
  const fmt = v => Math.round(v).toLocaleString('pt-BR');
  for (let E = Math.ceil(Math.min(...Es) / passo) * passo; E <= Math.max(...Es); E += passo) {
    c.beginPath(); let ini = null, fim = null;
    for (let k = 0; k <= 12; k++) { const Nn = Math.min(...Ns) + (Math.max(...Ns) - Math.min(...Ns)) * k / 12, [la, lo] = deUTM(E, Nn, fuso), [px, py] = llPx(Q, la, lo); k ? c.lineTo(px, py) : c.moveTo(px, py); if (!ini || py > ini[1]) ini = [px, py]; if (!fim || py < fim[1]) fim = [px, py]; }
    c.stroke(); const xb = fim[0] + 3; if (xb > 30 && xb < Q.W - 130) rotulo('E ' + fmt(E), xb, 18, false);
  }
  for (let Nn = Math.ceil(Math.min(...Ns) / passo) * passo; Nn <= Math.max(...Ns); Nn += passo) {
    c.beginPath(); let esq = null;
    for (let k = 0; k <= 12; k++) { const E = Math.min(...Es) + (Math.max(...Es) - Math.min(...Es)) * k / 12, [la, lo] = deUTM(E, Nn, fuso), [px, py] = llPx(Q, la, lo); k ? c.lineTo(px, py) : c.moveTo(px, py); if (!esq || px < esq[0]) esq = [px, py]; }
    c.stroke(); const yb = esq[1] - 3; if (yb > 110 && yb < Q.H - 20) rotulo('N ' + fmt(Nn), 16, yb, true);
  }
  c.restore();
}
function molduraPrancha(c, Q, polis, fuso, opc = {}) {
  if (polis) { c.lineJoin = 'round'; for (const [cor, w] of [['#ffffff', 5], [opc.corArea || '#e6ff3b', 2.4]]) { c.beginPath(); polis.forEach(p => p.forEach(a => { caminho(c, Q, a); c.closePath(); })); c.strokeStyle = cor; c.lineWidth = w; c.stroke(); } }
  gradeUTM(c, Q, fuso);
  const mPx = (Q.x1 - Q.x0) * Q.K / Q.W, alvo = mPx * Q.W / 5, pot = 10 ** Math.floor(Math.log10(alvo)), m = [1, 2, 5].map(v => v * pot).filter(v => v <= alvo).pop() || pot, len = m / mPx;
  c.fillStyle = 'rgba(255,255,255,.9)'; c.fillRect(Q.W - len - 54, Q.H - 34, len + 46, 28);
  for (let k = 0; k < 4; k++) { c.fillStyle = k % 2 ? '#fff' : '#111'; c.fillRect(Q.W - len - 46 + k * len / 4, Q.H - 22, len / 4, 6); } c.strokeStyle = '#111'; c.lineWidth = 1; c.strokeRect(Q.W - len - 46, Q.H - 22, len, 6);
  c.fillStyle = '#111'; c.font = '600 11px Inter, Arial, sans-serif'; c.fillText('0', Q.W - len - 49, Q.H - 25); c.fillText(m >= 1000 ? m / 1000 + ' km' : m + ' m', Q.W - 40, Q.H - 25);
  c.fillStyle = 'rgba(255,255,255,.9)'; c.fillRect(Q.W - 44, 8, 36, 48); c.fillStyle = '#111'; c.beginPath(); c.moveTo(Q.W - 26, 13); c.lineTo(Q.W - 35, 38); c.lineTo(Q.W - 26, 32); c.closePath(); c.fill();
  c.fillStyle = '#777'; c.beginPath(); c.moveTo(Q.W - 26, 13); c.lineTo(Q.W - 17, 38); c.lineTo(Q.W - 26, 32); c.closePath(); c.fill(); c.fillStyle = '#111'; c.font = '700 12px Inter, Arial'; c.fillText('N', Q.W - 30, 52);
  c.strokeStyle = '#111'; c.lineWidth = 2; c.strokeRect(1, 1, Q.W - 2, Q.H - 2);
  return Math.round(mPx * 1000 * Q.W / 277);   // denominador da escala na impressão (imagem com ~277 mm de largura)
}
const escalaBonita = d => { const p = 10 ** Math.floor(Math.log10(d)); return Math.round(d / (p / 4)) * (p / 4); };

// ---------- montagem ----------
let PRAD_DADOS = null;
async function gerarPRAD(formato = 'pdf') {   // formato: pdf ou docx (Word). O conteúdo é o mesmo: textoPRAD
  const r = atual; if (!r) return;
  alertaPRAD(''); const outro = $(formato === 'docx' ? 'pr-gerar' : 'pr-word'); outro.disabled = true;
  const f = lerForm(), bt = $(formato === 'docx' ? 'pr-word' : 'pr-gerar'), txt = bt.textContent; bt.disabled = true;
  const passo = t => { bt.textContent = t; };
  try {
    const dentro = !r.fora && M && M.b3857;
    if (dentro) { passo('Calculando classes…'); await garantirClasses(); if (!r.classes) r.classes = classesNaArea(r); }
    if (!r.bases) { passo('Esperando as bases oficiais…'); for (let t = 0; t < 120 && !r.bases && atual === r; t++) await new Promise(ok => setTimeout(ok, 500)); }
    const [lon0, lat0] = centroide(r.polis), mem = memorial(r), fuso = mem.fuso;
    passo('Consultando clima e bacias…');
    const [cl, bac] = await Promise.all([climaPOWER(lat0, lon0).catch(e => ({ erro: e.message })), baciasIBGE(lat0, lon0).catch(e => ({ erro: e.message }))]);
    const cen = dentro ? cenarioAmbiental(r) : { c: 'B', por: ['área fora do município-base: cenário a confirmar em campo'], regen: NaN, aberto: NaN, solo: NaN };
    const tr = termoRef(cen.c, f.porte, f.ate1mf);
    // unidades de projeto: classe de satélite → método (aba Projeto, se usada; senão sugestão automática)
    const q = respPRAD(f), a = lerPerguntas(), uni = {};
    // uma só conta: duração, cerca e aceiro do formulário passam para a aba Projeto, e os métodos são os mesmos
    r.anosProj = Math.max(3, Math.min(5, +f.anos || 4));
    if (r.projeto && r.projeto.q) { const pq = r.projeto.q; pq.gado = !!f.amea_gado; pq.fogo = !!(f.amea_fogo || f.amea_cana);
      if ($('q-gado')) $('q-gado').value = pq.gado ? 's' : 'n'; if ($('q-fogo')) $('q-fogo').value = pq.fogo ? 's' : 'n'; }
    if (dentro && typeof sincronizarProjeto === 'function') sincronizarProjeto(r);
    if (dentro && r.classes) for (const [c, v] of Object.entries(r.classes)) { const x = metodoPRAD(r, c, q, a, f), m = x.m; (uni[m] = uni[m] || { ha: 0, cls: [], por: [], ref: new Set() }).ha += v.ha; uni[m].cls.push(CLASSES[c].n); if (!uni[m].por.includes(x.por)) uni[m].por.push(x.por); x.ref.forEach(k => uni[m].ref.add(k)); }
    else { const x = regraMetodo(r, 5, a, f); uni[x.m] = { ha: r.areaHa, cls: ['área total'], por: [x.por], ref: new Set(x.ref) }; }
    const UNI = Object.entries(uni).filter(([m, v]) => v.ha > 0.005).sort((a, b) => b[1].ha - a[1].ha).map(([m, v], i) => ({ id: 'UP-' + (i + 1), m, ...v, mudas: mudasGrupo(m, v.ha).n }));
    const mudas = UNI.reduce((s, u) => s + u.mudas, 0);
    // parcelas de monitoramento: as da aba Campo ou sorteadas agora
    let parc = r.campo && r.campo.parcelas;
    if (dentro && (!parc || !parc.length)) { const n = Math.max(3, Math.min(30, Math.ceil(r.areaHa))); parc = sortearParcelas(r, n); }
    passo('Escolhendo as espécies (Flora e Funga do Brasil + GBIF)…');
    const esp = await sugerirEspecies(r, a, UNI.map(u => u.m)).catch(e => ({ erro: e.message }));
    passo('Procurando viveiros credenciados (RENASEM)…');
    const viv = typeof viveirosPRAD === 'function' ? await viveirosPRAD(r).catch(() => null) : null;
    const fotosT = typeof fotosDaArea === 'function' ? await fotosDaArea(r).catch(() => []) : [], fotosA = fotosT.slice(0, 40); fotosA.total = fotosT.length;   // muitas fotos travam a geração: o texto avisa quantas ficaram de fora
    const soloA = dentro && typeof soloDaArea === 'function' ? (r.soloMB !== undefined ? r.soloMB : await soloDaArea(r).catch(() => null)) : null;
    const mbA = dentro && typeof mbDaArea === 'function' ? await mbDaArea(r, 2008).catch(() => null) : null;   // histórico de uso pelo MapBiomas
    passo('Desenhando as pranchas…');
    const pr = await pranchasPRAD(r, f, mem, UNI, parc || [], dentro, a);
    PRAD_DADOS = { r, f, mem, cl, bac, cen, tr, UNI, mudas, parc: parc || [], a, esp, viv, fotosA, soloA, mbA };
    passo('Escrevendo o PRAD…');
    if (formato !== 'docx') $('relatorio').className = 'prad';
    if (formato !== 'docx') $('relatorio').innerHTML = textoPRAD(PRAD_DADOS, pr);   // fica pronto para a impressão, se o PDF falhar
    const [lo, la] = centroide(r.polis), nomeArq = String(f.imovel || r.nome || 'area').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^\w]+/g, '-').replace(/^-|-$/g, '').slice(0, 40).toLowerCase();
    const doc = { html: textoPRAD(PRAD_DADOS, { ...pr, html: pr.indice + '<div data-pranchas></div>' }), titulo: 'PRAD Completo', numerar: false, folhas: pr.folhas, passo,
        ident: [['Área do PRAD', fmtHa(mem.areaT / 1e4) + ' · perímetro ' + nf(mem.perT, 1) + ' m'], ['Coordenada central', gms(la, 'lat') + ' · ' + gms(lo, 'lon') + ' (SIRGAS 2000)'], ...(f.rt1 ? [['Responsável técnico', f.rt1 + (f.rt1_reg ? ' · ' + f.rt1_reg : '')]] : []), ['Data', new Date().toLocaleDateString('pt-BR')]], autor: f.rt1 ? f.rt1 + (f.rt1_form ? ', ' + f.rt1_form.toLowerCase() : '') : '',
        arquivo: `Regenera-PRAD-${nomeArq}-${new Date().toISOString().slice(0, 10)}.${formato}` };
    if (formato === 'docx') { await baixarWord(doc); alertaPRAD('Pronto: o Word foi baixado (' + doc.arquivo + '). Abra, complete e confira antes de protocolar.'); return; }
    try { await baixarLaudo(doc); $('dlg-prad').close(); }
    catch (e) { console.error(e); $('dlg-prad').close(); setTimeout(() => print(), 150); }
  } catch (e) { alertaPRAD('Não consegui gerar o PRAD: ' + e.message); console.error(e); }
  finally { bt.disabled = outro.disabled = false; bt.textContent = txt; }
}
function alertaPRAD(t) { $('pr-msg').textContent = t; }
window.addEventListener('afterprint', () => { $('relatorio').className = ''; });

async function pranchasPRAD(r, f, mem, UNI, parc, dentro, a = {}) {
  const q = respPRAD(f), out = [], polis = r.polis, fuso = mem.fuso, [lon0, lat0] = centroide(polis);
  const Q = quadroRel(polis, PW, PH, 300), total = [];
  const nova = Qx => { const cv = document.createElement('canvas'); cv.width = Qx.W; cv.height = Qx.H; const c = cv.getContext('2d'); c.fillStyle = '#eef1f1'; c.fillRect(0, 0, Qx.W, Qx.H); return [cv, c]; };
  const add = async (titulo, desenha, leg, fonte, Qx = Q, extra) => {
    const [cv, c] = nova(Qx); await desenha(c, Qx); if (extra) extra(c, Qx);
    const esc_ = escalaBonita(molduraPrancha(c, Qx, polis, fuso));
    total.push({ titulo, img: cv.toDataURL('image/jpeg', .9), leg, fonte, escala: esc_ });
  };
  // 1. situação e acesso
  await add('Situação e acesso', async (c, Qx) => { await satRel(c, Qx); await tilesRel(c, Qx, VIAS, 16); await tilesRel(c, Qx, NOMES, 16); }, legItens([['#e6ff3b', 'área do PRAD'], ['#ffd54f', 'rodovias e estradas'], ['#ffffff', 'grade UTM']]) + '<p>Vias e localidades para o acesso à área (art. 17, II). Confirmar o trajeto em campo.</p>', 'Esri World Imagery, World Transportation e World Boundaries and Places', quadroCentro(lat0, lon0, 9000, PW, PH),
    (c, Qx) => { const [x, y] = llPx(Qx, lat0, lon0); c.fillStyle = '#e6ff3b'; c.strokeStyle = '#111'; c.lineWidth = 2.5; c.beginPath(); c.arc(x, y, 11, 0, 7); c.fill(); c.stroke();
      c.font = '800 15px Inter, Arial'; c.lineWidth = 4; c.strokeStyle = '#000'; c.strokeText('ÁREA DO PRAD', x + 16, y + 5); c.fillStyle = '#e6ff3b'; c.fillText('ÁREA DO PRAD', x + 16, y + 5); });
  // 2. planta com vértices
  await add('Planta da área e vértices', c => satRel(c, Q), legItens([['#e6ff3b', 'perímetro da área do PRAD'], ['#ff5252', 'vértice (ver memorial descritivo)']]) + `<p>${fmtHa(mem.areaT / 1e4)} · perímetro ${nf(mem.perT, 1)} m · ${mem.nV} vértices.</p>`, 'Imagem Esri World Imagery; vértices calculados em SIRGAS 2000 / UTM', Q,
    (c, Qx) => { const passo = Math.max(1, Math.ceil(mem.nV / 40)); let k = 0; for (const p of mem.partes) for (const v of p.v) { const [x, y] = llPx(Qx, v.lat, v.lon); c.fillStyle = '#ff5252'; c.strokeStyle = '#fff'; c.lineWidth = 1.5; c.beginPath(); c.arc(x, y, 4, 0, 7); c.fill(); c.stroke(); if (k++ % passo === 0) { c.font = '700 11px Inter, Arial'; c.lineWidth = 3; c.strokeStyle = '#000'; c.strokeText(v.id, x + 6, y - 5); c.fillStyle = '#fff'; c.fillText(v.id, x + 6, y - 5); } } });
  if (dentro) {
    await add('Uso e cobertura atual do solo', (c, Qx) => satRel(c, Qx).then(() => rasterRel(c, Qx, i => CLS[i] ? [...CLASSES[CLS[i]].cor, 215] : null)), legItens(Object.entries(r.classes).filter(([, v]) => v.ha > 0).map(([k]) => [CLASSES[k].cor, CLASSES[k].n])), 'Classes estimadas: Sentinel-2 (seco 2024–2025 e série desde 2017) e altura do dossel GLAD 2019; conferir em campo');
    const ev = r.idx.map(i => camada.elev[i] * 2), lo = Math.min(...ev) - 10, hi = Math.max(...ev) + 10;
    await add('Hipsometria', (c, Qx) => rasterRel(c, Qx, i => { const t = (camada.elev[i] * 2 - lo) / (hi - lo), s = sombra(i); return rampa(t, RAMPA_ELEV).map(v => Math.min(255, v * s)); }), legBarra(RAMPA_ELEV, Math.round(lo + 10) + ' m', Math.round(hi - 10) + ' m'), 'Copernicus DEM GLO-30, com relevo sombreado');
    await add('Declividade', (c, Qx) => rasterRel(c, Qx, i => DECL_CL.find(([lim]) => Math.tan(rad(camada.declive[i])) * 100 < lim)[2]), legItens(DECL_CL.map(([, n, cor]) => [cor, n])), 'Copernicus DEM GLO-30; classes de relevo da Embrapa (Santos et al., 2018)');
    const hid = r.bases && r.bases.camadas.hidro ? r.bases.camadas.hidro.feats : [];
    await add('APP e hidrografia', (c, Qx) => satRel(c, Qx).then(() => rasterRel(c, Qx, i => camada.rios[i] ? [120, 200, 255, 255] : camada.app[i] ? [31, 111, 208, 150] : null)), legItens([[[120, 200, 255], 'drenagem modelada'], [[31, 111, 208], 'APP modelada (30 m do córrego, 50 m da nascente, declive > 45°)']].concat(hid.length ? [['#00e5ff', 'curso d’água (IBGE)']] : [])), 'Copernicus DEM; IBGE BC100. APP modelada: conferir com a hidrografia do CAR e em campo', Q, c => vetorRel(c, Q, hid, () => ({ stroke: '#00e5ff', w: 2 })));
    await add('Histórico de supressão da vegetação', (c, Qx) => satRel(c, Qx).then(() => rasterRel(c, Qx, i => { const y = camada.perda[i]; if (!y) return null; const t = (y - 1) / 23; return [255, Math.round(230 - 200 * t), 0, 235]; })), legBarra([[255, 230, 0], [255, 30, 0]], 'perda em 2001', 'perda em 2024'), 'Hansen/UMD Global Forest Change v1.12');
  }
  const vet = r.bases ? r.bases.camadas : {};
  for (const [k, titulo] of [['solos', 'Solos'], ['geologia', 'Geologia'], ['vegetacao', 'Vegetação original (fitofisionomia)']]) {
    const cm = vet[k]; if (!cm || !cm.feats.length) continue;
    const rot = [...new Set(cm.feats.map(ft => cm.rotulo(ft.properties)).filter(Boolean))].slice(0, 8);
    const Qr = quadroRel(polis, PW, PH, 2500);
    await add(titulo, async (c, Qx) => { await satRel(c, Qx); c.globalAlpha = .62; vetorRel(c, Qx, cm.feats, p => ({ fill: corClasse(cm.rotulo(p)), stroke: '#ffffff', w: 1 })); c.globalAlpha = 1; }, `<div class="leg">${rot.map(t => `<span><i style="background:${corClasse(t)}"></i>${esc(t)}</span>`).join('')}</div>`, cm.titulo, Qr);
  }
  if (dentro) {
    const chaves = Object.keys(METODOS), met = new Uint8Array(NN);
    for (const i of r.idx) { const m = metodoPRAD(r, CLS[i], q, a, f).m; met[i] = chaves.indexOf(m) + 1; }
    await add('Projeto de recuperação: unidades de projeto', (c, Qx) => satRel(c, Qx).then(() => rasterRel(c, Qx, i => met[i] ? [...METODOS[chaves[met[i] - 1]].cor, 200] : null)), legItens(UNI.map(u => [METODOS[u.m].cor, `${u.id} · ${METODOS[u.m].n} · ${fmtHa(u.ha)}`])), 'Unidades de projeto definidas pela condição atual (classes) e pelo método indicado (art. 3º, XXXII, e art. 50 da IN Ibama nº 14/2024)');
    if (parc.length) await add('Monitoramento: parcelas e pontos fotográficos', (c, Qx) => satRel(c, Qx), legItens([['#c3d900', 'parcela permanente de monitoramento'], ['#ff9800', 'ponto fotográfico (mesma visada em todas as campanhas)']]), 'Parcelas sorteadas por classe dentro da área (aba Campo)', Q,
      (c, Qx) => { const K = fatorK(); for (const p of parc) { const P = retMerc(p.cx, p.cy, NIVEIS[0].w, NIVEIS[0].l, K); c.beginPath(); P.forEach(([x, y], j) => { const [a, b] = qPx(Qx, x, y); j ? c.lineTo(a, b) : c.moveTo(a, b); }); c.closePath(); c.fillStyle = 'rgba(195,217,0,.55)'; c.fill(); c.strokeStyle = '#fff'; c.lineWidth = 1.5; c.stroke();
        const [a, b] = qPx(Qx, p.cx, p.cy); c.fillStyle = '#ff9800'; c.beginPath(); c.arc(a, b + 4, 5, 0, 7); c.fill(); c.font = '700 12px Inter, Arial'; c.lineWidth = 3; c.strokeStyle = '#000'; c.strokeText(p.id, a + 8, b); c.fillStyle = '#fff'; c.fillText(p.id, a + 8, b); } });
  }
  const n = total.length, hoje = new Date().toLocaleDateString('pt-BR');
  total.forEach((p, k) => out.push(`<section class="prancha"><img src="${p.img}" alt="${esc(p.titulo)}">
    <div class="pr-rodape">
      <div class="pr-leg"><b>Legenda</b>${p.leg}</div>
      <div class="pr-info"><b>Referência</b><p>SIRGAS 2000 · Projeção UTM, fuso ${fuso}S (EPSG:${31960 + fuso}) · grade em metros</p><p>Escala aproximada 1:${p.escala.toLocaleString('pt-BR')} (impressão em A4)</p><p class="fonte">Fonte: ${esc(p.fonte)}</p></div>
      <div class="pr-carimbo"><div class="pr-logo">GEO HORUS</div><div class="pr-tit">MAPA ${k + 1}: ${esc(p.titulo.toUpperCase())}</div>
        <table><tr><td>Imóvel</td><td>${esc(f.imovel || '—')}</td></tr><tr><td>Município/UF</td><td>${esc(f.municipio || '—')}</td></tr><tr><td>Área do PRAD</td><td>${fmtHa(mem.areaT / 1e4)}</td></tr><tr><td>Resp. técnico</td><td>${esc(f.rt1 || '')}${f.rt1_reg ? ' · ' + esc(f.rt1_reg) : ''}</td></tr><tr><td>Data · Folha</td><td>${hoje} · ${k + 1}/${n}</td></tr></table></div>
    </div></section>`));
  const indice = `<section class="pr-indice"><h2 class="semnum">Anexo B. Pranchas cartográficas</h2><p>Mapas em folha A4, sistema SIRGAS 2000, projeção UTM, fuso ${fuso} Sul, com grade de coordenadas, norte, escala gráfica e numérica, legenda e carimbo. Os arquivos vetoriais da área, dos vértices e das parcelas acompanham o projeto em KML (art. 17, I).</p>
    <table><tr><th>Folha</th><th>Mapa</th><th>Fonte</th><th class="c">Escala aprox.</th></tr>${total.map((p, k) => `<tr><td class="c">${k + 1}/${n}</td><td>${esc(p.titulo)}</td><td>${esc(p.fonte)}</td><td class="c">1:${p.escala.toLocaleString('pt-BR')}</td></tr>`).join('')}</table></section>`;
  const folhas = total.map((p, k) => ({ img: p.img, w: PW, h: PH, titulo: p.titulo, leg: p.leg, fonte: p.fonte, escala: p.escala, ref: `SIRGAS 2000 · Projeção UTM, fuso ${fuso}S (EPSG:${31960 + fuso}) · grade em metros`,
    carimbo: [['Imóvel', f.imovel || '—'], ['Município/UF', f.municipio || '—'], ['Área do PRAD', fmtHa(mem.areaT / 1e4)], ['Resp. técnico', (f.rt1 || '') + (f.rt1_reg ? ' · ' + f.rt1_reg : '')], ['Data · Folha', `${hoje} · ${k + 1}/${n}`]] }));
  return { html: indice + out.join(''), indice, folhas, lista: total.map((p, k) => `Mapa ${k + 1}. ${p.titulo}`) };
}

// ---------- texto do PRAD ----------
function textoPRAD(D, pr) {
  const { r, f, mem, cl, bac, cen, tr, UNI, mudas, parc, a = {}, esp = {}, viv = null, fotosA = [], soloA = null, mbA = null } = D, B = r.bases || { temas: [], legal: [] };
  const ha = mem.areaT / 1e4, haS = fmtHa(ha), [lon0, lat0] = centroide(r.polis), [E0, N0] = paraUTM(lat0, lon0, mem.fuso);
  const tema = id => (B.temas.find(t => t.id === id) || { itens: [] }).itens, prim = id => tema(id)[0], legal = id => B.legal.find(l => l.id === id);
  const lista = id => tema(id).filter(i => i.frac >= .05).map(i => `${esc(i.rotulo)} (${pct(i.frac)})`).join('; ') || 'não consultado';
  const bioma = (prim('bioma') || {}).rotulo || '', ma = /atl[aâ]ntica/i.test(bioma);
  const bl = v => v ? esc(v) : '<span class="branco">______________________</span>';
  const s = r.campo && r.campo.sintese || {}, k = r.idx ? criterios(r) : null;
  // só diz que houve vistoria quando há dado de campo (critérios preenchidos, coleta aplicada ou perguntas respondidas)
  const temCampo = ['c-reg', 'c-esp', 'c-inv', 'c-solo', 'c-cob'].some(id => $(id) && $(id).value !== '') || (r.visitas || []).some(v => v.aplicada) || Object.values(a).some(Boolean), nUP = UNI.length === 1 ? '1 unidade de projeto' : UNI.length + ' unidades de projeto';
  const ameacas = [f.amea_gado && 'presença ou proximidade de animais de criação', f.amea_fogo && 'risco de incêndio (vizinhança de canavial, pasto ou estradas)', f.amea_capim && 'gramíneas exóticas agressivas (capins)', f.amea_formiga && 'formigas cortadeiras (Atta spp. e Acromyrmex spp.)', f.amea_maq && 'trânsito de máquinas e carreadores no entorno', f.amea_erosao && 'processos erosivos', f.amea_cana && 'canavial ou estrada na divisa (fogo que entra pela borda)', f.amea_montante && 'enxurrada e sedimento vindos de cana ou solo exposto morro acima', typeof osmAmeaca === 'function' && osmAmeaca(r)].filter(Boolean);
  const chuva = cl && !cl.erro ? estacaoChuvosa(cl) : null, mesesChuva = chuva ? Array.from({ length: chuva[1] }, (_, i) => MESES[(chuva[0] + i) % 12]) : [];
  // calendário: semestres civis a partir do ano do plantio
  const [anoI, mesI] = (f.inicio || '').split('-').map(Number), anos = Math.max(3, Math.min(5, +f.anos || 4)), A0 = anoI || new Date().getFullYear() + 1;
  const sem = Array.from({ length: anos * 2 }, (_, i) => ({ ano: Math.floor(i / 2) + 1, s: i % 2 + 1, civil: A0 + Math.floor(i / 2) }));
  const prazoRAS = sm => sm.s === 1 ? `31/07/${sm.civil}` : `31/01/${sm.civil + 1}`;
  // números da área
  const cls = r.classes || {}, decl = r.idx ? DECL_CL.map(([lim, n]) => [n, r.idx.filter(i => { const p = Math.tan(rad(camada.declive[i])) * 100; return p < lim && !DECL_CL.some(([l2]) => l2 < lim && p < l2); }).length / r.idx.length]) : [];
  const declMed = r.idx ? Math.tan(rad(r.decl)) * 100 : NaN, perdaT = Object.values(r.perdaAno || {}).reduce((a, b) => a + b, 0), perdaAnos = Object.keys(r.perdaAno || {}).sort();
  const solosTxt = lista('solo'), geolTxt = lista('geol'), geomTxt = lista('geom'), vegeTxt = lista('vege');
  const hidro = legal('hidro'), uc = legal('uc');
  const n = { s: 0 }, sec = t => `<h2>${++n.s}. ${t}</h2>`, quadro = { n: 0 }, Qd = t => `<p class="cap">Quadro ${++quadro.n}. ${t}</p>`;
  const mapaRef = t => { const i = pr.lista.findIndex(x => x.includes(t)); return i >= 0 ? `Mapa ${i + 1}` : ''; };

  // custos: a mesma conta da aba Projeto (financeiro.js, itensCusto)
  const FC = itensCusto(r, { anos, mudas, ha: haIntervencao(r, UNI.map(u => [u.m, u.ha])), perim: perimetroArea(r), cerca: !!f.amea_gado, aceiro: !!(f.amea_fogo || f.amea_cana) }), mProd = FC.mProd;
  const C = []; { let g = 0, it = 0; for (const l of FC.itens) { if (l.length === 1) { g++; it = 0; C.push([g + '. ' + l[0]]); } else C.push([g + '.' + (++it), ...l]); } }
  const totAno = Array(anos).fill(0);
  const linhasC = C.map(l => { if (l.length === 1) return `<tr class="grupo"><td colspan="${4 + anos}">${l[0]}</td></tr>`;
    const [id, at, un, cu, qs] = l; const cel = Array.from({ length: anos }, (_, i) => { const qd = qs[i] || 0; if (!qd) return '<td class="c">—</td>'; if (cu == null) return `<td class="c">${nf(qd, qd % 1 ? 1 : 0)} ${un} · a cotar</td>`; const v = qd * cu; totAno[i] += v; return `<td class="n">${moeda(v)}</td>`; }).join('');
    return `<tr><td>${id}</td><td>${at}</td><td class="c">${un}</td><td class="n">${cu == null ? 'a cotar' : cu ? moeda(cu) : '—'}</td>${cel}</tr>`; }).join('');
  const totGeral = totAno.reduce((a, b) => a + b, 0);

  // indicadores e metas (valores-meta usados nos PRADs da GEO HORUS; linha de base medida pela plataforma)
  const LISTA = esp.lista && esp.lista.length ? esp.lista : null, nEsp = LISTA ? LISTA.length : ESPECIES_MA_NE.length;
  const refsUsadas = new Set(['doc373', ...UNI.flatMap(u => [...(u.ref || [])])]); if (LISTA) { refsUsadas.add('flora'); refsUsadas.add('gbif'); }
  const respostas = PERGUNTAS.flatMap(([g, qs]) => qs.filter(([id]) => a[id]).map(([id, t, ops]) => [g, t, (ops.find(o => o[0] === a[id]) || [, a[id]])[1]]));
  const IND = [
    ['Eficácia', 'Implantação concluída (área plantada ou conduzida ÷ área prevista)', '—', '100% no 1º semestre do Ano 1', 'relatório de implantação (até 30 dias após o plantio, art. 48)'],
    ['Eficácia', 'Mortalidade das mudas', '—', '≤ 10% (replantio acima disso)', 'contagem nas linhas e parcelas, semestral'],
    ['Efetividade', 'Cobertura de copa nativa', r.idx ? pct(r.lenhosa) + ' com verde de mata no seco (satélite)' : 'medir', '≥ 50% até o fim do projeto; ≥ 80% como referência de conclusão', 'parcelas + imagens de satélite e drone (art. 67, § 1º)'],
    ['Efetividade', 'Gramíneas e plantas invasoras (cobertura do solo)', Number.isFinite(s.inv) ? s.inv + '% (campo)' : (cls[5] ? pct(cls[5].ha / r.areaHa) + ' de pasto/capim (satélite)' : 'medir'), '< 6% ao fim do projeto', 'subparcelas R1, semestral'],
    ['Efetividade', 'Riqueza de espécies nativas (plantadas + regenerantes)', Number.isFinite(s.esp) ? s.esp + ' espécies (campo)' : 'medir', `≥ ${Math.ceil(nEsp / 2)} espécies (50% da lista)`, 'parcelas, anual'],
    ['Efetividade', 'Densidade de regenerantes nativos', Number.isFinite(s.reg) ? s.reg.toLocaleString('pt-BR') + ' ind./ha (campo)' : 'medir', '≥ 400 ind./ha a partir do Ano 2', 'subparcelas R2 e R3, semestral'],
    ['Efetividade', 'Densidade de indivíduos arbóreos vivos', '—', '≥ 1.000 ind./ha no fim do projeto (plantio total)', 'parcelas, anual'],
    ['Efetividade', 'Verde do período seco em relação à mata vizinha (NDVI relativo)', Number.isFinite(r.verde) ? pct(r.verde) + ' (Sentinel-2)' : 'medir', 'tendência de alta a cada ano; ≥ 85% na conclusão', 'Sentinel-2, série anual do período seco (aba Acompanhar)'],
    ...(soloA ? [['Efetividade', 'Carbono orgânico do solo, 0–30 cm', `${fmtT(soloA.carbono)} t/ha (MapBiomas Solo${soloA.ano ? ', ' + soloA.ano : ''})`, Number.isFinite(soloA.carbMata) && soloA.carbono < soloA.carbMata * .95 ? `tendência de alta, rumo aos ${fmtT(soloA.carbMata)} t/ha da mata vizinha` : 'manter ou aumentar', 'análise de solo no início e no fim do projeto; novas coleções do MapBiomas Solo']] : []),
    ['Efetividade', 'Solo exposto e erosão', r.idx ? pct(r.solo) + ' com solo à mostra no seco' : 'medir', 'serapilheira contínua; sem sulcos, ravinas ou voçorocas ativas', 'vistoria semestral e pontos fotográficos'],
    ['Efetividade', 'Ausência de fatores de degradação', ameacas.length ? ameacas.length + ' fator(es) identificado(s)' : '—', 'sem fogo, gado, máquinas ou supressão na área', 'vistoria semestral'],
  ];
  const tabUP = `<table><tr><th>Unidade</th><th>Condição atual (classes)</th><th class="c">Área</th><th>Método e técnica</th><th class="c">Mudas</th></tr>${UNI.map(u => `<tr><td><b>${u.id}</b></td><td>${esc(u.cls.join(', '))}</td><td class="c">${fmtHa(u.ha)}</td><td>${esc(METODOS[u.m].n)}</td><td class="c">${u.mudas ? u.mudas.toLocaleString('pt-BR') : '—'}</td></tr>`).join('')}<tr><td colspan="2"><b>Total</b></td><td class="c"><b>${fmtHa(UNI.reduce((a, u) => a + u.ha, 0))}</b></td><td></td><td class="c"><b>${mudas.toLocaleString('pt-BR')}</b></td></tr></table>`;
  const metJust = { conservar: 'trecho já com mata: só proteção e monitoramento', conducao: 'regeneração presente: isolar, controlar competidoras e conduzir os regenerantes (art. 21, § 2º)', enriquecimento: 'regeneração presente mas pouco diversa: enriquecimento com espécies-alvo (art. 22, § 1º)', adensamento: 'regeneração rala: adensamento e enriquecimento (art. 22, § 3º)', nucleacao: 'área aberta com mata próxima: núcleos que aceleram a chegada de propágulos (art. 22, § 4º)', plantio32: 'área aberta: plantio heterogêneo de mudas em área total (art. 22, § 6º)', plantio33: 'área aberta: plantio heterogêneo de mudas em área total (art. 22, § 6º)', semeadura: 'área aberta mecanizável: semeadura direta (muvuca) em linhas (art. 22, § 5º)', saf: 'sistema agroflorestal, onde o uso futuro permitir', nada: 'água ou construção: sem intervenção' };

  // cronograma físico
  const ATV = [
    ['Preparo', 'Produção ou aquisição de mudas e sementes', [1]], ['Preparo', 'Combate prévio a formigas (60 dias antes do plantio)', [1]], ['Preparo', 'Isolamento: cerca e aceiro, quando indicados', [1]],
    ['Implantação', 'Correção do solo, coveamento e plantio na estação chuvosa', [1]], ['Implantação', 'Relatório de implantação (até 30 dias após o plantio)', [1]],
    ['Manutenção', 'Coroamento, roçada das entrelinhas e adubação de cobertura', sem.map((_, i) => i + 1).slice(0, -1)], ['Manutenção', 'Replantio onde a mortalidade passar de 10%', [2, 3, 4, 5]],
    ['Manutenção', 'Controle de formigas e de invasoras', sem.map((_, i) => i + 1)], ['Manutenção', 'Irrigação de salvamento na estiagem', [1, 2, 3]], ['Manutenção', 'Vistoria erosiva e medidas contingenciais', sem.map((_, i) => i + 1)],
    ['Monitoramento', 'Medição das parcelas permanentes e fotos nos mesmos pontos', sem.map((_, i) => i + 1)], ['Monitoramento', 'Análise do verde por satélite (série do período seco)', sem.map((_, i) => i + 1).filter(i => i % 2 === 0)],
  ];
  const cron = `<table class="cron"><tr><th>Etapa</th><th>Atividade</th>${sem.map(x => `<th class="c">A${x.ano}<br>${x.s}ºS</th>`).join('')}</tr>${ATV.map(([e, a, ss]) => `<tr><td>${e}</td><td>${a}</td>${sem.map((_, i) => `<td class="c">${ss.includes(i + 1) ? '■' : ''}</td>`).join('')}</tr>`).join('')}
    <tr><td>Relatórios</td><td>Relatório de Monitoramento da Execução (semestral, Anexo IV)</td>${sem.map((x, i) => `<td class="c">${i < sem.length - 1 ? 'RM-' + (i + 1) : ''}</td>`).join('')}</tr>
    <tr><td>Conclusão</td><td>Relatório de Conclusão do PRAD (art. 68)</td>${sem.map((x, i) => `<td class="c">${i === sem.length - 1 ? '■' : ''}</td>`).join('')}</tr></table>`;
  const datas = `<table><tr><th>Relatório</th><th>Período</th><th>Protocolo previsto até</th></tr><tr><td>Relatório de implantação</td><td>plantio (${mesesChuva[0] || 'estação chuvosa'} de ${A0})</td><td>30 dias após concluir o plantio</td></tr>${sem.slice(0, -1).map((x, i) => `<tr><td>RM-${i + 1}</td><td>${x.s}º semestre do Ano ${x.ano} (${x.civil})</td><td>${prazoRAS(x)}</td></tr>`).join('')}<tr><td>Relatório de Conclusão</td><td>Anos 1 a ${anos} (consolidado)</td><td>31/12/${A0 + anos - 1}</td></tr></table>`;

  // climograma
  const climo = cl && !cl.erro ? (() => { const W = 520, H = 210, T0 = 34, mx = Math.max(...cl.chuva) * 1.1, tmn = Math.min(...cl.temp) - 2, tmx = Math.max(...cl.temp) + 2, bw = (W - 60) / 12;
    const barras = cl.chuva.map((v, i) => `<rect x="${40 + i * bw + 3}" y="${H - 25 - v / mx * (H - 25 - T0)}" width="${bw - 6}" height="${v / mx * (H - 25 - T0)}" fill="#4a90c2"/><text x="${40 + i * bw + bw / 2}" y="${H - 10}" font-size="9" text-anchor="middle">${MESES[i].slice(0, 3)}</text>`).join('');
    const linha = cl.temp.map((t, i) => `${40 + i * bw + bw / 2},${H - 25 - (t - tmn) / (tmx - tmn) * (H - 25 - T0)}`).join(' ');
    return `<svg viewBox="0 0 ${W} ${H}" class="climo" role="img" aria-label="Climograma"><line x1="40" y1="${H - 25}" x2="${W - 20}" y2="${H - 25}" stroke="#999"/>${barras}<polyline points="${linha}" fill="none" stroke="#d9534f" stroke-width="2.5"/>
      <text x="4" y="12" font-size="9" fill="#4a90c2">chuva (mm/mês)</text><text x="${W - 4}" y="12" font-size="9" fill="#d9534f" text-anchor="end">temperatura (°C)</text>
      <text x="36" y="${H - 25 - (H - 25 - T0)}" font-size="9" text-anchor="end">${Math.round(mx)}</text><text x="${W - 16}" y="${H - 25 - (H - 25 - T0)}" font-size="9">${tmx.toFixed(0)}</text><text x="${W - 16}" y="${H - 25}" font-size="9">${tmn.toFixed(0)}</text></svg>`; })() : '';

  const vert = mem.partes.map(p => `<p><b>${p.buraco ? 'Área interna excluída' : esc(p.nome)}</b> · área ${nf(p.area / 1e4, 4)} ha · perímetro ${nf(p.per, 2)} m</p>
    <table class="vert"><tr><th>Vértice</th><th class="c">E (m)</th><th class="c">N (m)</th><th class="c">Latitude</th><th class="c">Longitude</th><th class="c">Azimute</th><th class="c">Dist. (m)</th></tr>${p.v.map(v => `<tr><td>${v.id}</td><td class="n">${nf(v.E, 3)}</td><td class="n">${nf(v.N, 3)}</td><td class="c">${gms(v.lat, 'lat')}</td><td class="c">${gms(v.lon, 'lon')}</td><td class="c">${v.az}</td><td class="n">${nf(v.d, 2)}</td></tr>`).join('')}</table>`).join('');
  const descr = mem.partes.filter(p => !p.buraco && p.v.length <= 60).map(p => { const v = p.v; return `<p>Inicia-se a descrição deste perímetro no vértice ${v[0].id}, de coordenadas N ${nf(v[0].N, 3)} m e E ${nf(v[0].E, 3)} m (latitude ${gms(v[0].lat, 'lat')} e longitude ${gms(v[0].lon, 'lon')}); ${v.map((a, i) => `deste, segue com azimute de ${a.az} e distância de ${nf(a.d, 2)} m até o vértice ${a.prox}${i === v.length - 1 ? ', ponto inicial da descrição deste perímetro' : `, de coordenadas N ${nf(v[i + 1].N, 3)} m e E ${nf(v[i + 1].E, 3)} m`}`).join('; ')}.</p>`; }).join('');

  const fotos = (parc.length ? parc : [{ id: 'F1', lat: lat0, lng: lon0 }]).map((p, i) => `<tr><td>FT-${String(i + 1).padStart(2, '0')}</td><td>${p.id}</td><td>${gms(p.lat, 'lat')}</td><td>${gms(p.lng, 'lon')}</td><td>norte, sul, leste e oeste, a partir do centro da parcela</td></tr>`).join('');

  const TRmap = [['1. Identificação do PRAD Completo', '1'], ['2. Caracterização do imóvel rural', '4 e Mapas 1 e 2'], ['3. Identificação do administrado', '1'], ['4 e 5. Responsáveis técnicos', '1 e 19'], ['6. Origem da degradação ou alteração', '5'], ['7. Caracterização regional e local', '6'], ['8. Caracterização da área a ser recuperada (original e atual)', '7'], ['9 e 10. Objetivos geral e específicos', '9'], ['11. Metas, etapas e itens de etapa', '11'], ['12. Implantação', '12'], ['13. Manutenção', '13'], ['14. Monitoramento', '15'], ['15. Cronogramas físico e financeiro e memória de cálculo', '16 e 17'], ['16 a 18. Assinaturas e declaração', '19'], ['19. Referências', '20'], ['Art. 17, I. Vértices e arquivos vetoriais', 'Anexo A e arquivos KML'], ['Art. 17, XII. Plano de contingência', '14']];

  return `<section class="capa"><div class="capa-topo">GEO HORUS · Geotecnologia e Meio Ambiente</div>
    <h1>PRAD COMPLETO</h1><p class="capa-sub">Projeto de Recuperação de Área Degradada ou Área Alterada</p>
    <p class="capa-im">${bl(f.imovel)}</p><p>${bl(f.municipio)}</p>
    <p class="capa-proc">${f.processo ? 'Processo SEI-Ibama nº ' + esc(f.processo) : ''}${f.auto ? '<br>Auto de Infração nº ' + esc(f.auto) : ''}${f.embargo ? ' · Termo de Embargo nº ' + esc(f.embargo) : ''}</p>
    <p class="capa-nota">Elaborado conforme a Instrução Normativa Ibama nº 14, de 1º de julho de 2024, Anexo II (TR-PRAD Completo)</p>
    <p class="capa-data">${MESES[new Date().getMonth()].replace(/^./, c => c.toUpperCase())} de ${new Date().getFullYear()}</p></section>

  <section class="corpo">
  <h2 class="semnum">Atendimento ao Termo de Referência</h2>
  ${Qd('Itens do TR-PRAD Completo (Anexo II) e do art. 17 da IN Ibama nº 14/2024 e onde são atendidos neste projeto')}
  <table><tr><th>Item exigido</th><th>Onde está</th></tr>${TRmap.map(([a, b]) => `<tr><td>${a}</td><td>item ${b}</td></tr>`).join('')}</table>

  ${sec('Informações gerais')}
  <h3>A) Identificação do PRAD Completo</h3>
  <table class="pr-ficha"><tr><td>Nome do administrado</td><td>${bl(f.adm)}</td></tr><tr><td>Número do Processo SEI-Ibama</td><td>${bl(f.processo)}</td></tr><tr><td>Auto de Infração / Termo de Embargo</td><td>${f.auto || f.embargo ? esc([f.auto, f.embargo].filter(Boolean).join(' / ')) : 'não se aplica ou ' + bl('')}</td></tr><tr><td>Termo de Compromisso</td><td>a celebrar após a aprovação (art. 44)</td></tr></table>
  <h3>B) Identificação do administrado</h3>
  <table class="pr-ficha"><tr><td>Nome / Razão Social</td><td>${bl(f.adm)}</td></tr><tr><td>CPF / CNPJ</td><td>${bl(f.adm_doc)}</td></tr><tr><td>Endereço completo</td><td>${bl(f.adm_end)}</td></tr><tr><td>Endereço eletrônico · Telefone</td><td>${bl('')}</td></tr></table>
  <h3>C) Responsáveis técnicos</h3>
  <table class="pr-ficha"><tr><th>Elaboração</th><th>Execução</th></tr><tr><td>${bl(f.rt1)}<br>${bl(f.rt1_form)}<br>Registro: ${bl(f.rt1_reg)}<br>CTF/Ibama: ${bl(f.rt1_ctf)}<br>ART: ${bl(f.rt1_art)}</td><td>${bl(f.rt2)}<br>${bl(f.rt2_form)}<br>Registro: ${bl(f.rt2_reg)}<br>CTF/Ibama: ${bl('')}<br>ART: ${bl('')} (se não informado agora, apresentar antes da execução, art. 46)</td></tr></table>

  ${sec('Base legal e normativa')}
  <ul class="leis">
    <li><b>Instrução Normativa Ibama nº 14, de 1º de julho de 2024</b>: procedimentos para elaboração, apresentação, execução e monitoramento de PRAD. Cenário ambiental ${cen.c} (art. 7º), ${tr.tr} (${tr.art}; ${tr.anexo}).</li>
    <li>Constituição Federal, art. 225, § 3º: obrigação de reparar o dano ambiental${ma ? '; § 4º: Mata Atlântica como patrimônio nacional' : ''}.</li>
    <li>Lei nº 6.938/1981 (Política Nacional do Meio Ambiente), art. 14, § 1º: reparação independente de culpa.</li>
    <li>Lei nº 12.651/2012 (proteção da vegetação nativa): Áreas de Preservação Permanente, Reserva Legal e recomposição.</li>
    ${ma ? '<li>Lei nº 11.428/2006 (Mata Atlântica) e Decreto nº 6.660/2008.</li>' : ''}
    <li>Lei nº 9.605/1998 e Decreto nº 6.514/2008: infrações e sanções administrativas ambientais.</li>
    <li>Decreto nº 97.632/1989: plano de recuperação de áreas degradadas.</li>
    <li>Decreto nº 8.972/2017: Política Nacional de Recuperação da Vegetação Nativa (Proveg).</li>
    <li>Lei nº 10.711/2003: Sistema Nacional de Sementes e Mudas.</li>
    <li>Resolução Conama nº 429/2011: metodologia de recuperação de APP.</li>
  </ul>
  <p class="nota-ed">Acrescentar as normas estaduais e as do processo (parecer, notificação, normas de reparação ou de embargo citadas pelo Ibama), conforme o caso.</p>

  ${sec('Introdução')}
  <p>Este Projeto de Recuperação de Área Degradada ou Área Alterada (PRAD) trata da recuperação de ${haS} ${f.imovel ? 'no imóvel rural ' + esc(f.imovel) : 'em imóvel rural'}${f.municipio ? ', ' + esc(f.municipio) : ''}, no bioma ${esc(bioma || '[bioma]')}. A área foi alterada por ${esc(CAUSAS[f.causa] || CAUSAS.supressao)}${f.descricao ? ' (' + esc(f.descricao) + ')' : ''}${f.auto ? ', objeto do Auto de Infração nº ' + esc(f.auto) : ''}${f.embargo ? ' e do Termo de Embargo nº ' + esc(f.embargo) : ''}.</p>
  <p>O diagnóstico ${temCampo ? 'combina vistoria de campo com' : 'usa'} bases públicas medidas sobre o próprio polígono: ${r.fora ? '' : 'imagens Sentinel-2 desde 2017, altura do dossel, modelo digital de elevação, perda de cobertura florestal desde 2001 e '}as bases oficiais de solos, geologia, vegetação e hidrografia.${temCampo ? '' : ' Ainda não há dado de campo registrado: a vistoria deve confirmar esta leitura antes do protocolo.'} Com isso, a área foi enquadrada no <b>cenário ambiental ${cen.c}</b> (${CEN_TXT[cen.c]}), o que leva ao <b>${tr.tr}</b> (${tr.art} e ${tr.anexo} da IN Ibama nº 14/2024), salvo indicação diversa da área técnica do Ibama (art. 9º, § 2º).</p>
  <p>O projeto tem nível executivo (art. 15): define unidades de projeto, métodos, quantitativos, metas, indicadores, cronogramas e relatórios, para que o executor implante sem subsídios complementares.</p>

  ${sec('Caracterização do imóvel rural')}
  ${Qd('Dados do imóvel e da área a recuperar')}
  <table class="pr-ficha"><tr><td>Nome do imóvel</td><td>${bl(f.imovel)}</td></tr><tr><td>Município / UF</td><td>${bl(f.municipio)}</td></tr><tr><td>Documentação fundiária (matrícula, CCIR, ITR)</td><td>${bl(f.matricula)}</td></tr><tr><td>Documentação ambiental (CAR, licenças)</td><td>${bl(f.car)}</td></tr><tr><td>Área do imóvel</td><td>${f.imovel_ha ? esc(f.imovel_ha) + ' ha' : bl('')} · porte ${f.porte === 'pequeno' ? 'pequeno (até 4 módulos fiscais)' : 'médio ou grande'}</td></tr>
    <tr><td>Área total da degradação ou alteração</td><td><b>${nf(ha, 4)} ha</b> (perímetro ${nf(mem.perT, 2)} m)</td></tr><tr><td>Coordenada central da área</td><td>${gms(lat0, 'lat')} · ${gms(lon0, 'lon')} · E ${nf(E0, 0)} m, N ${nf(N0, 0)} m</td></tr>
    <tr><td>Sistema de referência</td><td>SIRGAS 2000, projeção UTM, fuso ${mem.fuso} Sul (EPSG:${31960 + mem.fuso})</td></tr><tr><td>Restrição legal da área</td><td>${r.idx ? `${pct(r.fApp)} em APP modelada (${fmtHa(r.fApp * ha)})` : 'conferir APP e RL no CAR'}${uc ? ' · ' + esc(uc.valor) : ''}</td></tr></table>
  <p>O acesso e a situação da área estão no ${mapaRef('Situação')}; o perímetro e os vértices, no ${mapaRef('Planta')} e no memorial descritivo (Anexo A). Os vértices do imóvel, a APP e a Reserva Legal declaradas no CAR devem ser anexados em arquivo vetorial (art. 17, I).</p>
  ${typeof cfPRAD === 'function' ? cfPRAD(r) : ''}

  ${sec('Origem e caracterização da degradação ou alteração')}
  ${Qd('Caracterização da degradação (TR-PRAD Completo, item 6)')}
  <table><tr><th>Aspecto</th><th>Caracterização</th></tr>
    <tr><td>Identificação da área (restrições legais)</td><td>${r.idx ? `${pct(r.fApp)} da área em APP modelada${r.appHa.rio ? ', ' + fmtHa(r.appHa.rio) + ' na faixa de 30 m de córrego' : ''}${r.appHa.nas ? ', ' + fmtHa(r.appHa.nas) + ' no raio de 50 m de nascente' : ''}. ` : ''}Situação em Reserva Legal e demais áreas protegidas: conferir no CAR. ${hidro ? 'Curso d’água oficial: ' + esc(hidro.valor) + '.' : ''}</td></tr>
    <tr><td>Causa da degradação</td><td>${esc(CAUSAS[f.causa] || CAUSAS.supressao)}${f.descricao ? '. ' + esc(f.descricao) : ''}</td></tr>
    <tr><td>Descrição da atividade (evidência por satélite)</td><td>${r.idx ? (perdaT > .01 ? `Perda de cobertura florestal detectada em ${fmtHa(perdaT)} da área, nos anos ${perdaAnos.join(', ')} (Hansen/UMD). ` : 'Sem perda de cobertura florestal detectada de 2001 a 2024 (Hansen/UMD). ') + `Cobertura arbórea em 2000: ${pct(r.tc2000 / 100)} (média na área).` + (mbA ? ` Vegetação nativa na área pelo MapBiomas, Coleção ${IDX.mapbiomas.colecao}: ${mbA.nativa.filter(([y]) => [1985, 2008, 2017, mbA.fim].includes(y)).map(([y, q]) => `${pct(q)} em ${y}`).join(', ')}. Classe que predomina em ${mbA.fim}: ${(MB_CLS[mbA.cls[0][0]] || ['não observado'])[0].toLowerCase()} (${pct(mbA.cls[0][1])} da área). O mapa tem 30 m e pode mostrar árvore plantada como floresta: conferir em campo.` : '') : 'conferir com o histórico de imagens.'}</td></tr>
    <tr><td>Efeitos ao ambiente</td><td>${['perda de cobertura vegetal nativa e de habitat', r.idx && r.solo >= .05 ? `solo exposto em ${pct(r.solo)} da área no período seco` : '', declMed > 8 ? 'maior risco de erosão pelo relevo ondulado' : '', r.idx && r.fApp > .05 ? 'perda de função de proteção de recursos hídricos (APP)' : ''].filter(Boolean).join('; ')}.</td></tr>
    <tr><td>Fatores de ameaça à recuperação</td><td>${ameacas.length ? esc(ameacas.join('; ')) + '.' : 'nenhum identificado até agora; confirmar em vistoria.'}</td></tr>
    <tr><td>Oportunidades socioeconômicas</td><td>contratação de mão de obra local para plantio e manutenção; compra de mudas e sementes de viveiros e coletores da região; educação ambiental com a comunidade do entorno.</td></tr></table>

  ${sec('Caracterização regional e local')}
  ${Qd('Caracterização regional (TR-PRAD Completo, item 7; dados secundários)')}
  <table><tr><th>Aspecto</th><th>Caracterização</th></tr>
    <tr><td>Clima</td><td>${cl && !cl.erro ? `Chuva média anual de ${nf(cl.anual, 0)} mm e temperatura média de ${nf(cl.tmed, 1)} °C. Estação chuvosa de ${mesesChuva[0]} a ${mesesChuva.at(-1)}; mês mais seco: ${MESES[cl.chuva.indexOf(Math.min(...cl.chuva))]} (${nf(Math.min(...cl.chuva), 0)} mm).` : 'não consultado: ' + esc(cl && cl.erro || '')}</td></tr>
    <tr><td>Bioma</td><td>${lista('bioma')}</td></tr><tr><td>Fitofisionomia (região fitoecológica)</td><td>${vegeTxt}</td></tr>
    <tr><td>Bacia, sub-bacia e microbacia</td><td>${bac && (bac[4] || bac[5] || bac[6]) ? [4, 5, 6].filter(n => bac[n]).map(n => `nível ${n} (ottobacia ${esc(bac[n].cod)}): ${esc(bac[n].nome)}`).join('; ') : 'não consultado'}</td></tr>
    <tr><td>Relevo regional</td><td>${geomTxt}</td></tr><tr><td>Geologia</td><td>${geolTxt}</td></tr></table>
  ${climo ? `<figure class="fig">${climo}<figcaption>Figura 1. Climograma da área: chuva média mensal (barras) e temperatura média (linha). Fonte: NASA POWER, climatologia ${(m => m ? m[1] + '–' + m[2] : '2001–2025')(cl.periodo.match(/(\d{4})\D+(\d{4})/))} (reanálise MERRA-2, resolução regional).</figcaption></figure>` : ''}

  ${sec('Caracterização da área a ser recuperada')}
  ${Qd('Situação original (antes da degradação ou ecossistema de referência) e situação atual (TR-PRAD Completo, item 8)')}
  <table><tr><th>Aspecto</th><th>Situação original</th><th>Situação atual</th></tr>
    <tr><td>Relevo e topografia</td><td colspan="2">${r.idx ? `Altitude de ${r.elev[0]} a ${r.elev[1]} m; declividade média de ${nf(declMed, 1)}% (classes de relevo da Embrapa: ${decl.filter(([, v]) => v >= .01).map(([nm, v]) => `${nm}, ${pct(v)}`).join('; ')}; ${mapaRef('Hipsometria')} e ${mapaRef('Declividade')}).` : 'conferir em campo e no MDE.'}</td></tr>
    <tr><td>Solo e subsolo</td><td>${solosTxt}</td><td>${r.idx ? `${pct(r.solo)} de solo à mostra no período seco. ` : ''}${soloA ? `MapBiomas Solo (0–30 cm): carbono orgânico de ${fmtT(soloA.carbono)} t/ha${Number.isFinite(soloA.carbMata) ? ` (mata vizinha: ${fmtT(soloA.carbMata)} t/ha)` : ''}; argila ${fmtT(soloA.argila)}%, areia ${fmtT(soloA.areia)}%, silte ${fmtT(soloA.silte)}%; textura ${soloA.textura.slice(0, 2).map(([t, fr]) => `${SOLO_TEX[t]} (${pct(fr)})`).join(' e ')}${Number.isFinite(soloA.pedraMed) ? `; pedras a cerca de ${fmtT(soloA.pedraMed)} cm` : ''}. ${soloA.notas.length ? esc(soloA.notas.join('; ')) + '. ' : ''}Estimativas por modelo, a confirmar pela análise de solo. ` : ''}${typeof soloVistoria === 'function' && soloVistoria(r) || 'Estado físico (compactação, erosão, horizontes O e A) e fertilidade: descrever na vistoria e por análise de solo.'}</td></tr>
    <tr><td>Hidrografia</td><td colspan="2">${hidro ? 'Curso d’água oficial (IBGE): ' + esc(hidro.valor) + '. ' : ''}${r.idx ? `Drenagem modelada: ${r.appHa.rio ? 'há córrego na área ou na faixa de 30 m' : 'sem córrego modelado na área'}${r.appHa.nas ? ' e nascente a até 50 m' : ''} (${mapaRef('APP')}).` : ''}</td></tr>
    <tr><td>Cobertura vegetal</td><td>${r.idx ? `Cobertura arbórea média de ${pct(r.tc2000 / 100)} em 2000 (Hansen/UMD). Vegetação de referência: ${vegeTxt}.` : vegeTxt}</td><td>${r.idx ? Object.entries(cls).filter(([, v]) => v.ha > .005).sort((a, b) => b[1].ha - a[1].ha).map(([c, v]) => `${CLASSES[c].n}: ${fmtHa(v.ha)}`).join('; ') + `. Mata remanescente ${Number.isFinite(r.dMin) ? 'a ' + Math.round(r.dMin) + ' m' : 'além de 650 m'}; ${pct(r.mata600)} do entorno de 600 m é mata (${mapaRef('Uso e cobertura')}).` : 'descrever na vistoria.'}</td></tr></table>
  <p>O registro fotográfico, com data e coordenadas em graus, minutos e segundos, deve ser feito antes da implantação nos pontos fixos do Quadro ${quadro.n + 1}, com a mesma visada em todas as campanhas (TR, item 8; Anexo IV, item 11).</p>
  ${Qd('Pontos fotográficos fixos')}
  <table><tr><th>Ponto</th><th>Parcela</th><th>Latitude</th><th>Longitude</th><th>Visadas</th></tr>${fotos}</table>
  ${fotosA.length ? `<h3>Registro fotográfico da área</h3><p>Fotos tiradas na área e no seu entorno de 100 m, com data, coordenadas e azimute da visada.${fotosA.total > fotosA.length ? ` Aqui estão as ${fotosA.length} primeiras de ${fotosA.total}; as demais ficam no arquivo da coleta.` : ''}</p>
  <div class="pr-fotos">${fotosA.map((x, i) => `<figure><img src="${x.url}" alt=""><figcaption><b>Foto ${i + 1}.</b> ${x.campo ? esc(x.nome) + ' · ' : ''}${fmtDataHora(x.data)} · ${gms(x.lat, 'lat')}, ${gms(x.lon, 'lon')}${x.az != null ? ` · azimute ${Math.round(x.az)}° (${rumoTxt(x.az)})` : ''}</figcaption></figure>`).join('')}</div>` : ''}
  ${typeof vistoriaPRAD === 'function' ? vistoriaPRAD(r, Qd, gms) : ''}

  ${sec('Diagnóstico e cenário ambiental')}
  <p>O cenário ambiental orienta o Termo de Referência e a escolha dos métodos (arts. 6º a 8º). Pelos dados da área:</p>
  <ul>${cen.por.map(t => `<li>${esc(t)}</li>`).join('')}</ul>
  <p>Enquadramento sugerido: <b>cenário ambiental ${cen.c}</b>, ${CEN_TXT[cen.c]}. Pela matriz de decisão do Anexo I, com imóvel ${f.porte === 'pequeno' ? 'pequeno' : 'médio ou grande'}, o projeto segue o <b>${tr.tr}</b>. O enquadramento final é da área técnica do Ibama, a partir do relatório de fiscalização (art. 14).</p>
  ${respostas.length ? `${Qd('Respostas da vistoria usadas na escolha do método e das espécies')}<table><tr><th>Tema</th><th>Pergunta</th><th>Resposta</th></tr>${respostas.map(([g, t, v]) => `<tr><td>${esc(g)}</td><td>${esc(t)}</td><td>${esc(v)}</td></tr>`).join('')}</table>` : `<p class="nota-ed">As perguntas da vistoria não foram respondidas: o método saiu só ${r.fora ? 'das bases oficiais, sem leitura de satélite' : 'das medidas de satélite'}${temCampo ? (r.fora ? ' e das medidas de campo' : ' e de campo') : ''}. Responder no formulário do PRAD melhora a escolha.</p>`}
  ${k ? `${Qd('Indicadores de potencial de regeneração (Skorupa et al., 2021, Embrapa Documentos 373)')}<table><tr><th>Indicador</th><th>Valor na área</th><th>Fonte</th></tr>${k.C.map(c => `<tr><td>${esc(c.n)}</td><td>${esc(String(c.v))}</td><td>${c.o}</td></tr>`).join('')}</table>` : ''}

  ${sec('Objetivos')}
  <h3>A) Objetivo geral</h3><p>Recuperar ${haS} de vegetação nativa${bioma ? ' do bioma ' + esc(bioma) : ''}, recompondo a estrutura, a diversidade e as funções ecológicas da área, até a condição não degradada (art. 53), com a destinação de uso futuro do item 10.</p>
  <h3>B) Objetivos específicos</h3><ul>
    <li>Controlar os fatores de degradação${ameacas.length ? ': ' + esc(ameacas.join(', ')) : ''} (art. 18, § 1º).</li>
    <li>Recompor a cobertura do solo e o estrato arbóreo nas unidades de projeto, com espécies nativas regionais dos três grupos sucessionais.</li>
    <li>Conduzir e valorizar a regeneração natural onde ela existe (art. 5º, VIII).</li>
    ${r.idx && r.fApp > .02 ? '<li>Restabelecer a função de proteção dos recursos hídricos na APP (Lei nº 12.651/2012).</li>' : ''}
    <li>Proteger o solo e prevenir processos erosivos (art. 5º, V).</li>
    <li>Atender aos indicadores e metas do item 15 e concluir o projeto com o Relatório de Conclusão (art. 68).</li></ul>

  ${sec('Uso futuro da área recuperada')}
  <p>Uso futuro: ${USOS[f.uso] || USOS.conservacao} (art. 17, IV, e art. 19). Não serão admitidos na área recuperada supressão de vegetação, fogo, pastoreio ou trânsito de máquinas. A destinação deve ser registrada no CAR do imóvel.</p>

  ${sec('Metas, etapas e itens de etapa')}
  ${Qd('Metas do projeto')}
  <table><tr><th>Meta</th><th>Prazo</th></tr>
    <tr><td>Fatores de degradação isolados (cerca, aceiro, combate prévio a formigas)</td><td>antes do plantio, 1º semestre de ${A0}</td></tr>
    <tr><td>${haS} implantados em ${nUP}, com ${mudas.toLocaleString('pt-BR')} mudas</td><td>estação chuvosa de ${A0} (${mesesChuva.join(', ') || 'a definir'})</td></tr>
    <tr><td>Mortalidade ≤ 10% e replantio concluído</td><td>até o 2º semestre do Ano 2</td></tr>
    <tr><td>Cobertura de copa ≥ 50% e invasoras < 6%</td><td>até o fim do Ano ${anos}</td></tr>
    <tr><td>Indicadores do Quadro de monitoramento atingidos e Relatório de Conclusão protocolado</td><td>até 31/12/${A0 + anos - 1}</td></tr></table>
  <p>As etapas (preparo, implantação, manutenção, monitoramento e conclusão) e seus itens estão nos itens 12 a 16 e no cronograma físico.</p>

  ${sec('Implantação')}
  <h3>A) Unidades de projeto e métodos</h3>
  <p>A área foi dividida em unidades de projeto com a mesma condição inicial, a mesma data de implantação e o mesmo tipo de vegetação a restaurar (art. 3º, XXXII, e art. 50). O método de cada unidade segue o cenário, o diagnóstico e o uso futuro (art. 21, § 1º), priorizando a regeneração natural onde ela já existe (${mapaRef('Projeto')}).</p>
  ${Qd('Unidades de projeto, métodos e quantitativos')}${tabUP}
  <ul>${UNI.map(u => `<li><b>${u.id}</b> (${esc(METODOS[u.m].n)}): ${esc((u.por && u.por.length ? u.por.join('; ') : metJust[u.m]) || '')}${u.ref && u.ref.size ? ' (' + [...u.ref].map(k => ({ doc373: 'Skorupa et al., 2021', holl: 'Holl; Aide, 2011', chazdon: 'Chazdon; Guariguata, 2016', crouzeilles: 'Crouzeilles et al., 2017', reis: 'Reis; Bechara; Tres, 2010', durigan: 'Durigan et al., 2011' })[k]).join('; ') + ')' : ''}.</li>`).join('')}</ul>
  <h3>B) Preparo e conservação do solo na área inteira</h3>
  <p>Antes do plantio: combate a formigas cortadeiras em toda a área e no entorno de 50 m; roçada da vegetação competidora, mantendo a palhada sobre o solo; coleta de amostras de solo para análise e correção (calcário) conforme o resultado${/quartz|neossolo/i.test(solosTxt) ? '; uso de hidrorretentor nas covas, pelo solo arenoso' : ''}${/coeso/i.test(solosTxt) ? '; subsolagem na linha de plantio, pela camada coesa' : ''}. ${declMed > 8 ? 'Pelo relevo ondulado, plantio em nível e cordões vegetados nas linhas de maior declive.' : 'O relevo predominantemente plano não exige obras de contenção; as medidas do item 14 ficam como contingência.'}</p>
  <h3>C) Revegetação</h3>
  <p>Plantio em linhas de preenchimento (pioneiras de crescimento rápido, que sombreiam o solo) alternadas com linhas de diversidade (secundárias e tardias), em covas de 0,5 × 0,5 × 0,5 m com composto orgânico e adubo fosfatado. Nas entrelinhas das áreas abertas, no primeiro ano, semeadura de adubos verdes herbáceos e arbustivos não invasores para cobrir o solo e competir com o capim, como pede o TR (gramíneas, herbáceas, arbustivas e arbóreas). Plantio no início da estação chuvosa${mesesChuva.length ? ' (' + mesesChuva.slice(0, 2).join(' e ') + ')' : ''}.</p>
  ${LISTA ? `${Qd(`Espécies nativas indicadas para a área (${LISTA.length} espécies de ${new Set(LISTA.map(e => e.fam)).size} famílias)`)}
  <p>A lista foi montada para este local: parte das ${esp.nUF.toLocaleString('pt-BR')} árvores, arbustos e palmeiras nativas registradas na Flora e Funga do Brasil para ${esc(esp.uf)}, filtradas pelo bioma (${esc(esp.biomas.join(', ') || 'não identificado')}) e pela vegetação de referência (${esc(esp.alvo.join('; ') || 'não identificada')}), e pontua cada espécie pelos registros de herbário e de observação no GBIF a até ~15 km (${esp.total15.toLocaleString('pt-BR')} registros de plantas) e a até ~50 km (${esp.total50.toLocaleString('pt-BR')}), dando preferência às já usadas em PRADs da GEO HORUS. Máximo de 3 espécies por gênero, para manter a diversidade.</p>
  <table class="esp"><tr><th>Família</th><th>Nome científico</th><th>Nome popular</th><th>Forma</th><th>Grupo ecológico</th><th>Função</th><th>Por que entrou</th></tr>${LISTA.map(e => `<tr><td>${esc(e.fam)}</td><td><i>${esc(e.sp)}</i> ${esc(e.aut)}</td><td>${esc(e.pop || '—')}</td><td>${FORMA_TXT(e.forma)}</td><td>${esc(e.grupo || 'conferir')}</td><td>${esc(funcaoEsp(e))}</td><td>${esc(e.motivo.join('; '))}${e.end ? '; endêmica do Brasil' : ''}</td></tr>`).join('')}</table>
  <p class="nota-ed">Sugestão automática para o técnico conferir: função na restauração (recobrimento pelo grupo ecológico; leguminosa e fruto que atrai fauna estimados pela família), grupo ecológico (pioneira, secundária inicial ou tardia) das espécies marcadas "conferir", situação nas listas de espécies ameaçadas, disponibilidade de mudas e sementes na região e proporção de pioneiras nas linhas de preenchimento. Os registros do GBIF não distinguem sempre plantas cultivadas.</p>`
  : ma ? `${Qd(`Lista-base de espécies nativas (${ESPECIES_MA_NE.length} espécies de ${new Set(ESPECIES_MA_NE.map(e => e.fam)).size} famílias)`)}
  <table class="esp"><tr><th>Família</th><th>Nome científico</th><th>Nome popular</th><th>Grupo ecológico</th><th>Função</th></tr>${ESPECIES_MA_NE.map(e => `<tr><td>${e.fam}</td><td><i>${e.sp}</i></td><td>${e.pop || '—'}</td><td>${GRUPO[e.g]}</td><td>${funcaoEsp(e)}</td></tr>`).join('')}</table>
  <p class="nota-ed">A sugestão por local não respondeu${esp.erro ? ' (' + esc(esp.erro) + ')' : ''}; entrou a lista-base da GEO HORUS para Mata Atlântica do Nordeste, adaptada de Dantas et al. (2017). Conferir nomenclatura, ocorrência na região, listas de ameaçadas e disponibilidade de mudas.</p>`
    : `<p class="nota-ed">A sugestão por local não respondeu${esp.erro ? ' (' + esc(esp.erro) + ')' : ''}. Inserir a lista de espécies nativas da fitofisionomia regional (família, nome científico, nome popular e grupo ecológico), conforme o TR, item 12.</p>`}
  ${viv && viv.lista.length ? `${Qd('Viveiros com inscrição válida no RENASEM mais próximos da área')}
  <table class="esp"><tr><th>Distância</th><th>Município</th><th>Produtor</th><th>RENASEM</th><th>Validade</th><th>Telefone</th></tr>${viv.lista.map(v => `<tr><td>${fmtKm(v.km)}</td><td>${esc(v.mun)}/${v.uf}</td><td>${esc(vivNome(v))}${v.cnpj ? '<br><small>CNPJ ' + fmtCNPJ(v.cnpj) + '</small>' : ''}</td><td>${esc(v.ren)}</td><td>${fmtData(v.val)}</td><td>${v.tel && v.tel.tel ? esc(v.tel.tel) : '—'}</td></tr>`).join('')}</table>
  ${viv.privados && viv.privados.length ? `<p>Possíveis viveiros privados na região (usinas com produção de mudas para uso próprio, sem venda ao público): ${viv.privados.map(v => `${esc(v.nome)} (${esc(v.mun)}/${v.uf})`).join('; ')}.</p>` : ''}
  <p>As mudas serão adquiridas de produtores inscritos no Registro Nacional de Sementes e Mudas (Lei nº 10.711/2003, arts. 8º e 19). Há ${viv.noUF ? viv.noUF.toLocaleString('pt-BR') + ' produtores de mudas com inscrição válida no estado, ' : ''}${viv.ate50} a até 50 km e ${viv.ate100} a até 100 km da área${viv.noUF ? '' : ' com inscrição válida'}.</p>
  <p class="nota-ed">Fonte: MAPA, RENASEM, consulta pública (atividade Produtor de Mudas, consultada em ${fmtData(viv.consulta)}); distância em linha reta até a sede do município; telefone das empresas fora do MEI pelos dados públicos do CNPJ. O RENASEM inclui produtores de mudas de qualquer espécie: confirmar com cada viveiro a oferta das espécies nativas da lista e pedir a nota com o nº RENASEM do produtor.</p>` : ''}
  ${typeof rastreioPRAD === 'function' ? rastreioPRAD(f) : ''}
  <p>Prazo de implantação: início em até 180 dias da assinatura do Termo de Compromisso, observada a estação chuvosa (art. 46, § 1º). O relatório de implantação será entregue em até 30 dias após o plantio (art. 48).</p>

  ${sec('Manutenção')}
  <ul><li>Coroamento de 0,7 m de raio em volta de cada muda e roçada das entrelinhas, sem capina total, mantendo a palhada no solo.</li>
    <li>Adubação de cobertura 60 dias após o plantio e no início das chuvas seguintes.</li>
    <li>Controle de formigas cortadeiras com iscas, duas vezes por ano, e vistorias frequentes nos primeiros seis meses.</li>
    <li>Replantio sempre que a mortalidade passar de 10%.</li>
    <li>Irrigação de salvamento em estiagem prolongada no primeiro ano.</li>
    ${f.amea_fogo ? '<li>Manutenção do aceiro de 3 m no perímetro antes de cada estação seca.</li>' : ''}${f.amea_gado ? '<li>Revisão da cerca a cada vistoria.</li>' : ''}
    <li>Controle de invasoras com o menor impacto possível; agrotóxico só com receituário e produto registrado para uso não agrícola (art. 54).</li></ul>

  ${sec('Controle erosivo e plano de contingência')}
  ${Qd('Critérios de acionamento das medidas contingenciais')}
  <table><tr><th>Situação observada</th><th>Medida</th></tr>
    <tr><td>Ponto com declive acima de 5% e arraste de solo</td><td>curvas de nível e cordões vegetados</td></tr>
    <tr><td>Concentração de enxurrada dentro da área</td><td>bacias de infiltração (caixas secas) nos pontos de concentração</td></tr>
    <tr><td>Sulco com mais de 10 cm de profundidade ou 2 m de extensão</td><td>paliçadas de contenção e reforço da cobertura morta</td></tr>
    <tr><td>Enxurrada vinda de estradas ou carreadores</td><td>saídas laterais de água (bigodes) nos carreadores</td></tr>
    ${f.amea_montante ? '<tr><td>Enxurrada ou sedimento vindo de canavial ou solo exposto morro acima (comum na reforma do canavial)</td><td>combinar com o vizinho terraços ou bacias de contenção na divisa, faixa de capim ou cordão vegetado acima da área e vistoria logo após a reforma</td></tr>' : ''}${f.amea_cana ? '<tr><td>Fogo vindo do canavial, do pasto ou da estrada vizinha</td><td>aceiro de 3 m na divisa antes da seca e da colheita, combinado com o vizinho, e brigada avisada</td></tr>' : ''}
    <tr><td>Incêndio na área ou no entorno</td><td>comunicar o Ibama, avaliar a perda, replantar e reforçar o aceiro (art. 65)</td></tr>
    <tr><td>Estiagem prolongada ou evento climático extremo</td><td>irrigação de salvamento e replantio na estação chuvosa seguinte</td></tr>
    <tr><td>Entrada de gado ou máquinas</td><td>reparo imediato do isolamento e avaliação do dano</td></tr>
    <tr><td>Solo exposto em mais de 30% de uma parcela após 12 meses</td><td>reforço da cobertura morta e semeadura adensada de pioneiras</td></tr></table>
  <p>Caso fortuito ou de força maior que comprometa os indicadores será comunicado de imediato ao Ibama, com readequação por manejo adaptativo (arts. 64 e 65).</p>

  ${sec('Monitoramento')}
  <p>O monitoramento começa em até um ano do início da implantação (art. 57) e dura ${anos} anos (art. 58), com Relatórios de Monitoramento da Execução semestrais no modelo do Anexo IV, acompanhados de ART (art. 59, I). Os dados são amostrais e repetidos nos mesmos lugares:</p>
  <ul>${(typeof parcelasPRAD === 'function' && parcelasPRAD(r, parc)) || `<li><b>${parc.length || 'Ao menos 3'} parcelas permanentes</b> de ${NIVEIS[0].w} × ${NIVEIS[0].l} m com subparcelas aninhadas (R3 ${NIVEIS[1].w} × ${NIVEIS[1].l} m, R2 ${NIVEIS[2].w} × ${NIVEIS[2].l} m, R1 ${NIVEIS[3].w} × ${NIVEIS[3].l} m), ${r.fora ? 'distribuídas' : 'sorteadas por classe'} dentro da área${mapaRef('Monitoramento') ? ` (${mapaRef('Monitoramento')})` : ''}.</li>`}
    <li>Fotografias datadas e georreferenciadas nos pontos fixos, com a mesma visada.</li>
    <li>Série anual de imagens Sentinel-2 do período seco, comparando o verde da área com o da mata vizinha, e imagens de drone quando disponíveis (TR, item 14; art. 67, § 1º).</li></ul>
  ${typeof protPRAD === 'function' ? protPRAD(r, f, ha, anos) : ''}
  ${Qd('Indicadores, linha de base e metas')}
  <table><tr><th>Tipo</th><th>Indicador</th><th>Linha de base (hoje)</th><th>Meta</th><th>Como medir</th></tr>${IND.map(l => `<tr>${l.map(x => `<td>${esc(x)}</td>`).join('')}</tr>`).join('')}</table>
  <p>O projeto será concluído quando todos os indicadores atingirem as metas, atestado no Relatório de Conclusão (art. 68, § 3º). Se algum não for atingido, a manutenção e o monitoramento continuam, com novos relatórios, até o atendimento.</p>

  ${sec('Cronograma físico')}
  <p>Ano 1 = ${A0}. Plantio no início da estação chuvosa; se a aprovação inviabilizar essa janela, o cronograma inteiro se desloca para a estação seguinte.</p>
  ${Qd('Cronograma físico semestral (implantação, manutenção, monitoramento e conclusão)')}${cron}
  ${Qd('Datas previstas de protocolo dos relatórios')}${datas}

  ${sec('Cronograma financeiro e memória de cálculo')}
  ${Qd('Orçamento por ano (R$)')}
  <table class="fin"><tr><th>Item</th><th>Atividade</th><th class="c">Unid.</th><th class="c">Custo unit.</th>${Array.from({ length: anos }, (_, i) => `<th class="c">Ano ${i + 1}</th>`).join('')}</tr>${linhasC}
    <tr class="grupo"><td colspan="4">Total por ano</td>${totAno.map(v => `<td class="n">${moeda(v)}</td>`).join('')}</tr><tr class="grupo"><td colspan="4">Total do PRAD</td><td colspan="${anos}" class="n">R$ ${moeda(totGeral)}</td></tr></table>
  <p class="fonte">Memória de cálculo: ${mudas ? '' : 'sem plantio de mudas (condução da regeneração); '}${mudas.toLocaleString('pt-BR')} mudas (soma das unidades de projeto) mais 10% para replantio = ${mProd.toLocaleString('pt-BR')} mudas produzidas; substrato de 1,5 kg por muda; adubo de 0,2 kg por cova; plantio a 680 mudas por pessoa·mês; viveiro a 550 mudas por pessoa·mês; tratos culturais a 0,85 pessoa·mês por hectare por ano; pessoa·mês a R$ ${moeda(FC.PM)}${FC.PM === SALARIO_MIN_2026 ? ' (salário mínimo de 2026, Decreto nº 12.797/2025, sem encargos sociais)' : ''}. É a mesma conta da aba Projeto da plataforma. Demais custos unitários de referência dos PRADs da GEO HORUS em 2026; atualizar com cotação local. Os custos servem ao dimensionamento e não compõem a análise do projeto (TR, item 15).</p>

  ${sec('Considerações finais')}
  <p>O PRAD propõe a recuperação de ${haS} em ${nUP}, com métodos proporcionais ao potencial de regeneração de cada parte da área, ${mudas.toLocaleString('pt-BR')} mudas de espécies nativas, controle dos fatores de degradação e monitoramento semestral por ${anos} anos, com linha de base ${r.fora ? (temCampo ? 'medida em campo' : 'a medir na vistoria de campo') : temCampo ? 'já medida em campo e por satélite' : 'medida por satélite, a completar na vistoria de campo'}. A conclusão será atestada pelo Relatório de Conclusão, previsto para 31/12/${A0 + anos - 1}, condicionada à manifestação do Ibama (art. 69).</p>

  ${sec('Responsáveis técnicos e declaração')}
  <div class="assin"><div><span></span>${bl(f.rt1)}<br>${bl(f.rt1_form)} · ${bl(f.rt1_reg)}<br>Responsável pela elaboração</div><div><span></span>${bl(f.rt2)}<br>${bl(f.rt2_form)} · ${bl(f.rt2_reg)}<br>Responsável pela execução</div><div><span></span>${bl(f.adm)}<br>${bl(f.adm_doc)}<br>Administrado ou representante legal</div></div>
  <p>Local e data: ${bl('')}</p>

  ${sec('Referências')}
  <ul class="ref">
    <li>BRASIL. Instituto Brasileiro do Meio Ambiente e dos Recursos Naturais Renováveis. Instrução Normativa nº 14, de 1º de julho de 2024. <i>Diário Oficial da União</i>, Seção 1, n. 126, 3 jul. 2024.</li>
    <li>BRASIL. Lei nº 12.651, de 25 de maio de 2012. Dispõe sobre a proteção da vegetação nativa. <i>Diário Oficial da União</i>, 28 maio 2012.</li>
    ${ma ? '<li>BRASIL. Lei nº 11.428, de 22 de dezembro de 2006. Dispõe sobre a utilização e proteção da vegetação nativa do Bioma Mata Atlântica. <i>Diário Oficial da União</i>, 26 dez. 2006.</li>' : ''}
    ${[...refsUsadas].map(k => `<li>${REFS_ESP[k]}</li>`).join('')}
    <li>PACTO PELA RESTAURAÇÃO DA MATA ATLÂNTICA. <i>Boas práticas para o monitoramento da restauração na Mata Atlântica</i>. 2026. Disponível em: https://pactomataatlantica.org.br.</li>
    ${r.bases && r.bases.uf === 'AL' ? '<li>ALAGOAS. Instituto do Meio Ambiente. <i>Termo de Referência para elaboração de PRAD</i>. Maceió: IMA, [s.d.]. Disponível em: https://www2.ima.al.gov.br/licenciamento/termos-de-referencia/.</li><li>ALAGOAS. Instituto do Meio Ambiente. Instrução Normativa nº 02, de 30 de agosto de 2023. Dispõe sobre o Cadastro Ambiental Rural e institui o Programa de Regularização Ambiental no Estado de Alagoas. Maceió: IMA, 2023.</li>' : ''}
    ${r.bases && r.bases.uf === 'SP' || f.protocolo === 'sp' || r.campoModo === 'cbrn' ? '<li>SÃO PAULO (Estado). Secretaria do Meio Ambiente. Resolução SMA nº 32, de 3 de abril de 2014. <i>Diário Oficial do Estado de São Paulo</i>, 2014.</li><li>SÃO PAULO (Estado). Coordenadoria de Biodiversidade e Recursos Naturais. Portaria CBRN nº 01/2015: Protocolo de Monitoramento de Projetos de Restauração Ecológica. <i>Diário Oficial do Estado de São Paulo</i>, 17 jan. 2015.</li>' : ''}
    ${f.rastreio ? '<li>BRASIL. Ministério da Agricultura, Pecuária e Abastecimento. Instrução Normativa nº 17, de 26 de abril de 2017. Produção, comercialização e utilização de sementes e mudas de espécies florestais.</li>' : ''}
    
    <li>HANSEN, M. C. et al. High-resolution global maps of 21st-century forest cover change. <i>Science</i>, v. 342, p. 850-853, 2013.</li>
    <li>IBGE. <i>Manual técnico da vegetação brasileira</i>. 2. ed. Rio de Janeiro: IBGE, 2012.</li>
    ${mbA ? `<li>PROJETO MAPBIOMAS. <i>Coleção ${IDX.mapbiomas.colecao} da Série Anual de Mapas de Cobertura e Uso da Terra do Brasil</i>. 2026. Disponível em: https://brasil.mapbiomas.org/.</li>` : ''}
    ${soloA ? `<li>MAPBIOMAS. <i>Coleção ${soloA.colecao || ''} do MapBiomas Solo</i>: estoque de carbono orgânico, granulometria, textura e pedregosidade do solo do Brasil. São Paulo: MapBiomas, ${soloA.colecao === 4 ? 2026 : 2025}. Disponível em: https://brasil.mapbiomas.org/. Licença CC BY 4.0.</li>` : ''}
    <li>POTAPOV, P. et al. Mapping global forest canopy height through integration of GEDI and Landsat data. <i>Remote Sensing of Environment</i>, v. 253, 112165, 2021.</li>
    <li>SANTOS, H. G. et al. <i>Sistema Brasileiro de Classificação de Solos</i>. 5. ed. Brasília: Embrapa, 2018.</li>
    ${!LISTA && ma ? '<li>DANTAS, E. X. et al. Levantamento florístico e fitossociológico de um fragmento de Mata Atlântica no Projeto de Assentamento Vale do Lírio, RN. In: Semana de Aperfeiçoamento em Engenharia Florestal da UFPR, 1., 2017, Curitiba. <i>Anais</i>. Curitiba: UFPR, 2017.</li>' : ''}
    <li>Bases de dados: Copernicus Sentinel-2 (ESA); Copernicus DEM GLO-30; ESA WorldCover 2021; IBGE (BDiA, BC100/BC250, biomas, ottobacias); Serviço Geológico do Brasil; NASA POWER; OpenStreetMap.</li></ul>
  </section>

  <section class="anexo"><h2 class="semnum">Anexo A. Memorial descritivo da área do PRAD</h2>
  <p>Coordenadas no Sistema Geodésico Brasileiro, SIRGAS 2000, projeção UTM, fuso ${mem.fuso} Sul, meridiano central ${mem.fuso * 6 - 183}° WGr; azimutes, distâncias, área e perímetro calculados no plano de projeção UTM. Área total: <b>${nf(ha, 4)} ha</b>; perímetro: <b>${nf(mem.perT, 2)} m</b>.</p>
  ${descr}${vert}
  <p class="nota-ed">Vértices do polígono desenhado ou importado na plataforma. Se a área for a do auto de infração ou do embargo, usar as coordenadas oficiais do Ibama.</p></section>

  ${pr.html}`;
}

// ---------- arquivos vetoriais (art. 17, I) ----------
function baixarVetoresPRAD() {
  const r = atual; if (!r) return;
  const mem = memorial(r), K = typeof fatorK === 'function' && M && M.b3857 ? fatorK() : 1, parc = r.campo && r.campo.parcelas || (PRAD_DADOS && PRAD_DADOS.r === r ? PRAD_DADOS.parc : []);
  const area = r.polis.map((p, j) => `<Placemark><name>Área do PRAD${r.polis.length > 1 ? ' ' + (j + 1) : ''}</name><description>${nf(mem.areaT / 1e4, 4)} ha</description><Style><LineStyle><color>ff3bffe6</color><width>3</width></LineStyle><PolyStyle><fill>0</fill></PolyStyle></Style><Polygon>${p.map((a, k) => `<${k ? 'innerBoundaryIs' : 'outerBoundaryIs'}><LinearRing><coordinates>${a.map(([x, y]) => `${x},${y},0`).join(' ')}</coordinates></LinearRing></${k ? 'innerBoundaryIs' : 'outerBoundaryIs'}>`).join('')}</Polygon></Placemark>`).join('');
  const vs = mem.partes.flatMap(p => p.v).map(v => `<Placemark><name>${v.id}</name><description>E ${nf(v.E, 3)} N ${nf(v.N, 3)} (SIRGAS 2000 UTM ${mem.fuso}S)</description><Point><coordinates>${v.lon.toFixed(8)},${v.lat.toFixed(8)},0</coordinates></Point></Placemark>`).join('');
  const ps = (parc || []).map(p => `<Placemark><name>${p.id}</name><Point><coordinates>${p.lng.toFixed(7)},${p.lat.toFixed(7)},0</coordinates></Point></Placemark>${M && M.b3857 ? kmlRet(`${p.id} parcela ${NIVEIS[0].w}x${NIVEIS[0].l} m`, retMerc(p.cx, p.cy, NIVEIS[0].w, NIVEIS[0].l, K), '#c3d900') : ''}`).join('');
  const kml = `<?xml version="1.0" encoding="UTF-8"?><kml xmlns="http://www.opengis.net/kml/2.2"><Document><name>PRAD · arquivos vetoriais</name><Folder><name>01 Área do PRAD</name>${area}</Folder><Folder><name>02 Vértices</name>${vs}</Folder>${ps ? `<Folder><name>03 Parcelas de monitoramento</name>${ps}</Folder>` : ''}</Document></kml>`;
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([kml], { type: 'application/vnd.google-earth.kml+xml' })); a.download = 'prad-arquivos-vetoriais.kml'; document.body.appendChild(a); a.click(); setTimeout(() => a.remove(), 500);
}

function iniciarPRAD() {
  $('b-prad').onclick = () => { if (!atual) return; preencherForm(); preencherPerguntas(atual); $('pr-esp-res').innerHTML = ''; $('pr-msg').textContent = ''; $('pr-area').textContent = fmtHa(atual.areaHa); $('dlg-prad').showModal(); };
  $('pr-gerar').onclick = e => { e.preventDefault(); gerarPRAD(); };
  $('pr-kml').onclick = e => { e.preventDefault(); lerForm(); baixarVetoresPRAD(); };
  $('pr-word').onclick = e => { e.preventDefault(); gerarPRAD('docx'); };
  $('pr-canc').onclick = e => { e.preventDefault(); $('dlg-prad').close(); };
  $('pr-ult-bt').onclick = () => { preencherForm(true); lerForm(); };
  $('dlg-prad').addEventListener('input', () => { lerForm(); lerPerguntas(); });   // o que foi digitado não se perde ao fechar
  $('pr-esp').onclick = async e => { e.preventDefault(); const r = atual; if (!r) return; const f = lerForm(), a = lerPerguntas(), q = respPRAD(f), el = $('pr-esp-res');
    el.innerHTML = '<p class="fonte">Consultando a Flora e Funga do Brasil e o GBIF…</p>';
    if (!r.fora && M && M.b3857) { await garantirClasses(); if (!r.classes) r.classes = classesNaArea(r); }
    const ms = r.classes && !r.fora ? Object.keys(r.classes).map(c => metodoPRAD(r, c, q, a, f).m) : [regraMetodo(r, 5, a, f).m];
    try { const x = await sugerirEspecies(r, a, ms);
      el.innerHTML = `<p class="sub">${x.lista.length} espécies de ${x.candidatos.toLocaleString('pt-BR')} candidatas (${esc(x.uf)}, ${esc(x.biomas.join(', ') || 'bioma não identificado')}).</p><table class="esp-pv"><tr><th>Espécie</th><th>Nome popular</th><th>Função</th><th>Por que</th></tr>${x.lista.map(e => `<tr><td><i>${esc(e.sp)}</i><br><span class="fonte">${esc(e.fam)}</span></td><td>${esc(e.pop || '—')}</td><td class="fonte">${esc(funcaoEsp(e))}</td><td class="fonte">${esc(e.motivo.join('; '))}</td></tr>`).join('')}</table><p class="fonte">Função: recobrimento pelo grupo ecológico; leguminosa e fruto que atrai fauna estimados pela família (conferir por espécie). Uma boa lista mistura as três.</p>`;
    } catch (er) { el.innerHTML = `<p class="fonte">Não consegui sugerir agora: ${esc(er.message)}</p>`; } };
}

iniciarPRAD();
