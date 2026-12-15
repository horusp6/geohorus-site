/* GEO HORUS · Europa: área protegida por país (Eurostat) + chamadas de restauração (../radar/internacional.json).
   Lê europa.json ao lado. Texto vindo de arquivo entra só por textContent. ?lang=pt|en, ?embed=1 (dentro do Radar), ?pais=PT.
   Projeção: Lambert de áreas iguais (ETRS89-LAEA, EPSG:3035, fórmulas elipsoidais de Snyder), a mesma da Agência Europeia do Ambiente.
   Açores, Madeira e Canárias num quadro à parte, cada um na sua própria LAEA. Renomear o arquivo sempre que mudar (o Worker guarda o .js por 1 dia). */
'use strict';
{
const $ = (id) => document.getElementById(id);
const P = new URLSearchParams(location.search);
if (P.get('embed') === '1') document.documentElement.classList.add('embed');
let lang = ['pt', 'en'].includes(P.get('lang')) ? P.get('lang') : ((navigator.language || 'pt').toLowerCase().startsWith('pt') ? 'pt' : 'en');
const hoje = new Date().toISOString().slice(0, 10);

const T = {
  pt: {
    titulo: 'Europa: áreas protegidas e chamadas de restauração · GEO HORUS',
    h1: 'Europa: áreas protegidas e chamadas de restauração',
    lede: 'Quanto de cada país da União Europeia já é área protegida e quais chamadas de financiamento para restauração estão abertas. Versão simples, só com dado oficial.',
    ind: '% da área terrestre protegida (2024)',
    ind_nota: 'Natura 2000 somada às áreas protegidas de cada país. A meta da UE para 2030 é 30%: tons de laranja ficam abaixo, tons de verde já passaram. Fonte: Eurostat (SDG_15_20). O mapa usa projeção de áreas iguais, então o tamanho de cada país na tela é proporcional ao real.',
    meta30: 'meta 30%', assoc_leg: 'Fora da UE, associado ao Horizonte Europa',
    clique: 'Toque num país para ver o número, os programas e os contatos dele.',
    media: (v) => `Média da UE: ${v}%`, falta: (v) => `Faltam ${v} pontos para a meta de 30%`, meta: 'Já passou da meta de 30% em área protegida',
    assoc: 'Não é da União Europeia, mas é país associado ao Horizonte Europa: instituições daqui participam nas mesmas condições das da UE na maior parte do programa.',
    assoc_fonte: 'Fonte: Comissão Europeia, lista de países participantes do Horizonte Europa, versão 4.2 (07/10/2026).',
    p_cham: 'Chamadas só para este país', p_inter: 'Programas Interreg (cooperação entre regiões)', p_inter_nota: 'Programas 2021-2027 com regiões deste país. Interreg Europe e URBACT valem para todos.',
    tipo: { A: 'fronteira', B: 'transnacional', D: 'ultraperiferia' },
    p_cont: 'Contatos oficiais', life: 'LIFE: página e contato nacional de cada país', ncp: 'Horizonte Europa: pontos de contato nacionais', todos_int: 'Todos os programas Interreg ↗',
    compartilhar: 'Compartilhar este país', copiado: 'Link copiado', ilhas: 'Açores, Madeira e Canárias',
    lei_tit: 'A lei europeia de restauração',
    lei: 'O Regulamento (UE) 2024/1991 obriga cada país a restaurar ecossistemas degradados e a entregar um plano nacional de restauração. Os rascunhos venceram em 1º de setembro de 2026; a Comissão Europeia comenta e cada país fecha a versão final depois. É nesses planos que vão aparecer as áreas e as verbas de restauração de cada país.',
    cham_tit: 'Chamadas de financiamento', cham_nota: (d) => `Lista curta, conferida na fonte oficial em ${d}. Quase todas valem para entidades dos 27 países (e, em alguns casos, de fora); as que valem para um país só dizem qual.`,
    st: { aberto: 'Aberta', em_breve: 'Abre em breve', continuo: 'Contínua', acompanhar: 'Para acompanhar' },
    rot: { prazo: 'Prazo', valor: 'Valor', quem: 'Quem pode', fin: 'Financia' },
    so: (n) => 'Só ' + n, abriu: (d) => `abriu em ${d}`, abre_em: (d) => `abre em ${d}`,
    faltam: (n) => n === 0 ? 'termina hoje' : n === 1 ? 'termina amanhã' : `faltam ${n} dias`,
    ler: 'Chamada oficial', gcal: 'Pôr no Google Agenda', ics: 'Baixar .ics', ics_pre: 'Prazo: ',
    sem: 'Nenhuma chamada aberta agora.', erro: 'Não deu para carregar as chamadas agora.',
    links_tit: 'Para ir mais fundo',
    links: [['Natura 2000 Viewer (mapa de cada sítio)', 'https://natura2000.eea.europa.eu/'],
      ['Situação dos habitats por país (EEA)', 'https://www.eea.europa.eu/en/topics/at-a-glance/nature/state-of-nature-in-europe-a-health-check/explore-nature-reporting-data/national-summary-dashboards-habitats-directive-art17/'],
      ['Lei de restauração da natureza (Comissão Europeia)', 'https://environment.ec.europa.eu/topics/nature-and-biodiversity/nature-restoration-regulation_en']],
    fontes: 'Contorno dos países: Eurostat/GISCO (NUTS 2021, 1:20 milhões). Ilhas atlânticas: GISCO 1:10 milhões. Área protegida: Eurostat SDG_15_20, 2024. Interreg: Comissão Europeia, Cohesion Open Data. Chamadas: portais oficiais de cada programa. Projeção ETRS89-LAEA (EPSG:3035).',
    cta: 'Precisa de mapa por satélite, análise de restauração ou dado do Brasil para um projeto?',
    resp: 'Resp. técnico: Paulo Santos Neto, geógrafo', fora: 'Fora da UE',
  },
  en: {
    titulo: 'Europe: protected land and restoration funding · GEO HORUS',
    h1: 'Europe: protected land and restoration funding',
    lede: 'How much of each EU country is already protected, and which restoration funding calls are open. A simple version, official data only.',
    ind: '% of land area protected (2024)',
    ind_nota: 'Natura 2000 plus each country’s own protected areas. The EU target for 2030 is 30%: orange shades are below it, green shades are past it. Source: Eurostat (SDG_15_20). The map uses an equal-area projection, so each country’s size on screen matches its real size.',
    meta30: '30% target', assoc_leg: 'Outside the EU, associated to Horizon Europe',
    clique: 'Tap a country to see its figure, programmes and contacts.',
    media: (v) => `EU average: ${v}%`, falta: (v) => `${v} points short of the 30% target`, meta: 'Already above the 30% protected-area target',
    assoc: 'Not an EU member, but associated to Horizon Europe: organisations here take part on the same terms as EU ones in most of the programme.',
    assoc_fonte: 'Source: European Commission, list of participating countries in Horizon Europe, version 4.2 (7 Oct 2026).',
    p_cham: 'Calls for this country only', p_inter: 'Interreg programmes (cooperation between regions)', p_inter_nota: '2021-2027 programmes that include regions of this country. Interreg Europe and URBACT cover every country.',
    tipo: { A: 'cross-border', B: 'transnational', D: 'outermost regions' },
    p_cont: 'Official contacts', life: 'LIFE: page and national contact for each country', ncp: 'Horizon Europe: national contact points', todos_int: 'All Interreg programmes ↗',
    compartilhar: 'Share this country', copiado: 'Link copied', ilhas: 'Azores, Madeira and Canary Islands',
    lei_tit: 'The EU Nature Restoration Law',
    lei: 'Regulation (EU) 2024/1991 requires every member state to restore degraded ecosystems and to write a national restoration plan. Draft plans were due on 1 September 2026; the European Commission comments and each country then finalises its plan. Those plans are where each country’s restoration areas and budgets will show up.',
    cham_tit: 'Funding calls', cham_nota: (d) => `A short list, checked at the official source on ${d}. Most are open to organisations in all 27 member states (some also to partners outside the EU); calls for a single country say which.`,
    st: { aberto: 'Open', em_breve: 'Opening soon', continuo: 'Rolling', acompanhar: 'Watch list' },
    rot: { prazo: 'Deadline', valor: 'Funding', quem: 'Who can apply', fin: 'Funder' },
    so: (n) => n + ' only', abriu: (d) => `opened ${d}`, abre_em: (d) => `opens ${d}`,
    faltam: (n) => n === 0 ? 'closes today' : n === 1 ? 'closes tomorrow' : `${n} days left`,
    ler: 'Official call', gcal: 'Add to Google Calendar', ics: 'Download .ics', ics_pre: 'Deadline: ',
    sem: 'No open calls right now.', erro: 'The calls could not load right now.',
    links_tit: 'Go deeper',
    links: [['Natura 2000 Viewer (every site on a map)', 'https://natura2000.eea.europa.eu/'],
      ['Habitat conservation status by country (EEA)', 'https://www.eea.europa.eu/en/topics/at-a-glance/nature/state-of-nature-in-europe-a-health-check/explore-nature-reporting-data/national-summary-dashboards-habitats-directive-art17/'],
      ['Nature Restoration Law (European Commission)', 'https://environment.ec.europa.eu/topics/nature-and-biodiversity/nature-restoration-regulation_en']],
    fontes: 'Country outlines: Eurostat/GISCO (NUTS 2021, 1:20 million). Atlantic islands: GISCO 1:10 million. Protected land: Eurostat SDG_15_20, 2024. Interreg: European Commission, Cohesion Open Data. Calls: each programme’s official portal. Projection: ETRS89-LAEA (EPSG:3035).',
    cta: 'Need satellite mapping, restoration analysis or data from Brazil for a project?',
    resp: 'Lead: Paulo Santos Neto, geographer', fora: 'Outside the EU',
  },
};
const LINK = {
  life: 'https://cinea.ec.europa.eu/programmes/life/life-european-countries_en',
  ncp: 'https://ec.europa.eu/info/funding-tenders/opportunities/portal/screen/support/ncp',
  interreg: 'https://interreg.eu/programmes/',
  geral: [['Interreg Europe', 'https://www.interregeurope.eu/'], ['URBACT', 'https://urbact.eu/']],
};
const t = (k) => T[lang][k];
const tx = (v) => v && typeof v === 'object' ? (v[lang] || v.pt || v.en || '') : (v || '');
const num = (v) => Number(v).toLocaleString(lang === 'pt' ? 'pt-BR' : 'en-GB', { maximumFractionDigits: 1 });
const MES = { pt: ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'], en: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'] };
const data = (iso) => { if (!iso) return ''; const [a, m, d] = iso.split('-'); return `${+d} ${MES[lang][+m - 1]} ${a}`; };
const ISO = /^\d{4}-\d{2}-\d{2}$/;
function el(tag, attrs, ...kids) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) if (v != null) { if (k === 'class') e.className = v; else e.setAttribute(k, v); }
  for (const k of kids) if (k != null && k !== '') e.append(k instanceof Node ? k : String(k));
  return e;
}
const okLink = (u) => { try { const p = new URL(u); return p.protocol === 'https:' ? p.href : null; } catch { return null; } };
const aExt = (u, txt, cls) => { const h = okLink(u); return h ? el('a', { href: h, target: '_blank', rel: 'noopener noreferrer', class: cls }, txt) : el('span', {}, txt); };

/* ---------- projeção de áreas iguais (LAEA elipsoidal, GRS80) ---------- */
function laea(lat0, lon0, fe, fn) {
  const a = 6378137, f = 1 / 298.257222101, e2 = f * (2 - f), e = Math.sqrt(e2), r = Math.PI / 180;
  const q = (s) => (1 - e2) * (s / (1 - e2 * s * s) - Math.log((1 - e * s) / (1 + e * s)) / (2 * e));
  const qp = q(1), Rq = a * Math.sqrt(qp / 2);
  const s1 = Math.sin(lat0 * r), b1 = Math.asin(q(s1) / qp), sb1 = Math.sin(b1), cb1 = Math.cos(b1);
  const D = a * Math.cos(lat0 * r) / Math.sqrt(1 - e2 * s1 * s1) / (Rq * cb1);
  return {
    project(ll) {
      const b = Math.asin(Math.max(-1, Math.min(1, q(Math.sin(ll.lat * r)) / qp))), dl = (ll.lng - lon0) * r;
      const B = Rq * Math.sqrt(2 / (1 + sb1 * Math.sin(b) + cb1 * Math.cos(b) * Math.cos(dl)));
      return L.point(fe + B * D * Math.cos(b) * Math.sin(dl), fn + (B / D) * (cb1 * Math.sin(b) - sb1 * Math.cos(b) * Math.cos(dl)));
    },
    unproject(p) {
      const x = p.x - fe, y = p.y - fn, rho = Math.hypot(x / D, D * y);
      if (rho < 1e-6) return L.latLng(lat0, lon0);
      const ce = 2 * Math.asin(Math.min(1, rho / (2 * Rq))), sc = Math.sin(ce), cc = Math.cos(ce);
      const qq = qp * (cc * sb1 + D * y * sc * cb1 / rho);
      const lng = lon0 + Math.atan2(x * sc, D * rho * cb1 * cc - D * D * y * sb1 * sc) / r;
      let ph = Math.asin(Math.max(-1, Math.min(1, qq / 2)));
      for (let i = 0; i < 10; i++) {
        const s = Math.sin(ph), c = Math.cos(ph), w = 1 - e2 * s * s;
        ph += w * w / (2 * c) * (qq / (1 - e2) - s / w + Math.log((1 - e * s) / (1 + e * s)) / (2 * e));
      }
      return L.latLng(ph / r, lng);
    },
    bounds: L.bounds([fe - 8e6, fn - 8e6], [fe + 8e6, fn + 8e6]),
  };
}
const S = 1.6e7; // no zoom 0, 256 px = 16 000 km
const crs = (lat0, lon0, fe, fn, code) => L.extend({}, L.CRS.Earth, {
  code, projection: laea(lat0, lon0, fe, fn), transformation: L.transformation(1 / S, 0.5 - fe / S, -1 / S, 0.5 + fn / S), wrapLng: undefined, infinite: true });
// enquadra uma lista de [lon, lat] no mapa, medindo na projeção (fitBounds em lat/lon corta as pontas na LAEA)
function enquadrar(m, pts, pad) {
  const c = m.options.crs, ps = pts.map(([lo, la]) => c.projection.project(L.latLng(la, lo)));
  const xs = ps.map((p) => p.x), ys = ps.map((p) => p.y), w = Math.max(...xs) - Math.min(...xs), h = Math.max(...ys) - Math.min(...ys);
  const sz = m.getSize(), z = Math.log2(Math.min((sz.x - 2 * pad) / (w / S * 256), (sz.y - 2 * pad) / (h / S * 256)));
  const snap = m.options.zoomSnap || 1;
  m.setView(c.projection.unproject(L.point((Math.max(...xs) + Math.min(...xs)) / 2, (Math.max(...ys) + Math.min(...ys)) / 2)), Math.floor(z / snap) * snap, { animate: false });
}
const EUROPA = [[-10.6, 36], [-10.6, 55.4], [-8, 58.6], [5, 71.2], [31, 70.2], [34.7, 34.6], [26, 34.8], [32, 35]];
const ILHAS = [[-31.3, 39.8], [-24.9, 36.9], [-13.4, 29.5], [-18.2, 27.6]];

/* ---------- cores: escala divergente com corte na meta de 30% ---------- */
const css = (n) => getComputedStyle(document.documentElement).getPropertyValue(n).trim();
const BRK = [20, 25, 30, 35], LAB = ['< 20%', '20–25%', '25–30%', '30–35%', '> 35%'], RAMP = ['--c1', '--c2', '--c3', '--c4', '--c5'];
const cls = (v) => { const i = BRK.findIndex((b) => v < b); return i === -1 ? 4 : i; };

let D = null, CH = null, map = null, mini = null, layers = [], sel = null;
const ASSOC = () => new Set((D && D.associados && D.associados.ids) || []);
const clicavel = (p) => p.ue || ASSOC().has(p.id);

/* ---------- chamadas: status do dia, agenda ---------- */
function status(c) {
  if (c.status === 'em_breve' && c.abre && ISO.test(c.abre) && c.abre <= hoje) return 'aberto';
  return c.status;
}
const vivas = () => (CH && CH.chamadas || []).filter((c) => (c.area === 'eu' || c.area === 'int') && !(status(c) === 'aberto' && c.prazo && c.prazo < hoje));
const dias = (iso) => Math.round((Date.parse(iso + 'T00:00:00Z') - Date.parse(hoje + 'T00:00:00Z')) / 864e5);
const ymd = (iso, plus = 0) => { const d = new Date(iso + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + plus); return d.toISOString().slice(0, 10).replace(/-/g, ''); };
const aqui = () => 'https://geohorus.com/mapa-editais/europa.html';
function gcal(c) {
  const u = new URL('https://calendar.google.com/calendar/render'); u.searchParams.set('action', 'TEMPLATE');
  u.searchParams.set('text', t('ics_pre') + tx(c.nome)); u.searchParams.set('dates', ymd(c.prazo) + '/' + ymd(c.prazo, 1));
  u.searchParams.set('details', tx(c.prazo_txt) + '\n' + c.link + '\n' + aqui()); return u.toString();
}
function ics(c) {
  const e = (x) => String(x).replace(/[\\;,]/g, (m) => '\\' + m).replace(/\n/g, '\\n');
  const now = new Date().toISOString().replace(/[-:]/g, '').slice(0, 15) + 'Z';
  const txt = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//GEO HORUS//Mapa da Europa//PT', 'BEGIN:VEVENT', 'UID:' + c.id + '-' + c.prazo + '@geohorus.com', 'DTSTAMP:' + now,
    'DTSTART;VALUE=DATE:' + ymd(c.prazo), 'DTEND;VALUE=DATE:' + ymd(c.prazo, 1), 'SUMMARY:' + e(t('ics_pre') + tx(c.nome)),
    'DESCRIPTION:' + e(tx(c.prazo_txt) + '\n' + c.link + '\n' + aqui()), 'URL:' + (okLink(c.link) || aqui()),
    'BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:' + e(tx(c.nome)), 'TRIGGER:-P7D', 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([txt], { type: 'text/calendar' })); a.download = 'prazo-' + c.id + '.ics';
  document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
}
function nomePais(id) {
  const f = D && D.geo.features.find((x) => x.properties.id === id);
  return f ? (lang === 'pt' ? f.properties.pt : f.properties.en) : id;
}
function cartao(c) {
  const s = status(c), meta = el('div', { class: 'meta' }, el('span', { class: 'tag ' + s }, t('st')[s] || s));
  if (Array.isArray(c.paises) && c.paises.length) meta.append(el('span', { class: 'tag pais-tag' }, t('so')(c.paises.map(nomePais).join(', '))));
  if (s === 'aberto' && c.prazo && ISO.test(c.prazo)) meta.append(el('span', { class: 'quando' }, t('faltam')(dias(c.prazo))));
  else if (s === 'em_breve' && c.abre && ISO.test(c.abre)) meta.append(el('span', { class: 'quando' }, t('abre_em')(data(c.abre))));
  if (c.status === 'em_breve' && s === 'aberto' && c.abre) meta.append(el('span', { class: 'quando' }, t('abriu')(data(c.abre))));
  const R = t('rot'), dl = el('dl', {});
  for (const [k, v] of [['prazo', c.prazo_txt], ['valor', c.valor], ['quem', c.quem], ['fin', c.financiador]]) {
    const s2 = tx(v); if (s2) dl.append(el('dt', {}, R[k]), el('dd', {}, s2));
  }
  const acoes = el('div', { class: 'acoes' }, aExt(c.link, t('ler') + ' ↗', 'btn s'));
  if (s === 'aberto' && c.prazo && ISO.test(c.prazo)) {
    acoes.append(aExt(gcal(c), t('gcal'), 'btn'));
    const b = el('button', { type: 'button', class: 'btn' }, t('ics')); b.addEventListener('click', () => ics(c)); acoes.append(b);
  }
  return el('article', { class: 'card' }, meta, el('h3', {}, tx(c.nome)), c.texto ? el('div', { class: 'm' }, tx(c.texto)) : null, dl, acoes);
}

/* ---------- textos e painel do país ---------- */
function textos() {
  document.documentElement.lang = lang === 'pt' ? 'pt-BR' : 'en';
  document.title = t('titulo');
  for (const n of document.querySelectorAll('[data-t]')) { const v = t(n.dataset.t); if (typeof v === 'string') n.textContent = v; }
  for (const b of document.querySelectorAll('[data-l]')) b.setAttribute('aria-pressed', String(b.dataset.l === lang));
  $('ramp').replaceChildren(...LAB.map((l, i) => el('span', {}, el('i', { style: `background:var(${RAMP[i]})` }), l)));
  $('ramp-extra').replaceChildren(el('span', { class: 'm30' }, '▲ ' + t('meta30')), el('span', { class: 'asl' }, el('i', {}), t('assoc_leg')));
  $('ilhas-rot').textContent = t('ilhas');
  $('links').replaceChildren(...t('links').map(([n, u]) => aExt(u, n + ' ↗')));
  $('fontes').textContent = t('fontes');
  $('cta').href = lang === 'pt' ? 'https://wa.me/5582988537763?text=' + encodeURIComponent('Olá! Vim pelo mapa da Europa da GEO HORUS.') : 'mailto:paulo@geohorus.com?subject=' + encodeURIComponent('GEO HORUS · Europe map');
  $('cta').textContent = lang === 'pt' ? 'WhatsApp (82) 98853-7763' : 'paulo@geohorus.com';
  if (lang === 'pt') $('cta').setAttribute('target', '_blank'); else $('cta').removeAttribute('target');
  pais(sel); chamadas();
  for (const ly of layers) ly.eachLayer((l) => l.setTooltipContent(tip(l.feature.properties)));
}
function tip(p) {
  const n = lang === 'pt' ? p.pt : p.en;
  if (p.ue) return `${n}: ${num(p.prot)}%`;
  return ASSOC().has(p.id) ? `${n} · ${t('assoc_leg')}` : `${n} · ${t('fora')}`;
}
function endereco() {
  const u = new URL(location.href);
  if (sel) u.searchParams.set('pais', sel.id); else u.searchParams.delete('pais');
  history.replaceState(null, '', u.pathname + (u.search ? u.search : '') + u.hash);
}
async function compartilhar(btn) {
  const u = new URL(aqui()); u.searchParams.set('pais', sel.id); if (lang === 'en') u.searchParams.set('lang', 'en');
  const titulo = `${lang === 'pt' ? sel.pt : sel.en} · GEO HORUS`;
  try {
    if (navigator.share && matchMedia('(pointer:coarse)').matches) { await navigator.share({ title: titulo, url: u.href }); return; }
    await navigator.clipboard.writeText(u.href); btn.textContent = t('copiado'); setTimeout(() => { btn.textContent = t('compartilhar'); }, 2500);
  } catch { /* o usuário fechou o menu de compartilhar */ }
}
function pais(p) {
  const box = $('pais');
  if (!p) { box.replaceChildren(el('span', {}, t('clique'))); return; }
  const nome = lang === 'pt' ? p.pt : p.en, kids = [];
  const sh = el('button', { type: 'button', class: 'btn mini' }, t('compartilhar')); sh.addEventListener('click', () => compartilhar(sh));
  kids.push(el('div', { class: 'ph' }, el('h3', {}, nome), sh));
  if (p.ue) {
    const diff = 30 - p.prot;
    kids.push(el('b', { class: 'n' }, num(p.prot) + '%'),
      el('div', { class: 'bar' }, el('i', { style: `width:${Math.min(100, p.prot / 50 * 100)}%;background:var(${RAMP[cls(p.prot)]})` }), el('u', { style: `left:${30 / 50 * 100}%`, title: '30%' })),
      el('div', { class: 'note' }, (diff > 0 ? t('falta')(num(diff)) : t('meta')) + ' · ' + t('media')(num(D.ue27_prot))));
  } else {
    kids.push(el('p', { class: 'note' }, t('assoc')), el('p', { class: 'note f' }, t('assoc_fonte')));
  }
  const ch = vivas().filter((c) => Array.isArray(c.paises) && c.paises.includes(p.id));
  if (ch.length) kids.push(el('h4', {}, t('p_cham')), ...ch.map(cartao));
  const ids = (D.interreg && D.interreg.pais && D.interreg.pais[p.id]) || [];
  if (ids.length) {
    const pr = ids.map((i) => [i, D.interreg.prog[i]]).filter(([, v]) => v).sort((a, b) => a[1].t.localeCompare(b[1].t) || a[1].n.localeCompare(b[1].n));
    const ul = el('ul', { class: 'prog' }, ...pr.map(([, v]) => el('li', {}, v.u ? aExt(v.u, v.n + ' ↗') : el('span', {}, v.n), el('small', {}, ' · ' + (t('tipo')[v.t] || v.t)))));
    kids.push(el('h4', {}, t('p_inter')), el('p', { class: 'note' }, t('p_inter_nota')), ul,
      el('div', { class: 'lk' }, ...LINK.geral.map(([n, u]) => aExt(u, n + ' ↗')), aExt(LINK.interreg, t('todos_int'))));
  }
  kids.push(el('h4', {}, t('p_cont')), el('div', { class: 'lk col' }, p.ue ? aExt(LINK.life, t('life') + ' ↗') : null, aExt(LINK.ncp, t('ncp') + ' ↗')));
  box.replaceChildren(...kids);
}
async function chamadas() {
  const alvo = $('chamadas');
  try {
    if (!CH) { CH = await fetch('../radar/internacional.json', { cache: 'no-cache' }).then((r) => { if (!r.ok) throw r.status; return r.json(); }); pais(sel); }
    $('cham-nota').textContent = t('cham_nota')(data(CH.atualizado));
    const ORD = { aberto: 0, em_breve: 1, continuo: 2, acompanhar: 3 };
    const l = vivas().sort((a, b) => (ORD[status(a)] ?? 9) - (ORD[status(b)] ?? 9) || (a.prazo || '9').localeCompare(b.prazo || '9'));
    if (!l.length) { alvo.replaceChildren(el('p', { class: 'note' }, t('sem'))); return; }
    alvo.replaceChildren(...l.map(cartao));
  } catch (e) { alvo.replaceChildren(el('p', { class: 'note' }, t('erro'))); }
}

/* ---------- mapa ---------- */
function estilo(f) {
  const p = f.properties, on = sel && sel.id === p.id;
  if (p.ue) return { fillColor: css(RAMP[cls(p.prot)]), fillOpacity: 1, color: on ? css('--red') : css('--panel'), weight: on ? 2.5 : 0.8 };
  if (ASSOC().has(p.id)) return { fillColor: css('--assoc'), fillOpacity: 1, color: on ? css('--red') : css('--panel'), weight: on ? 2.5 : 0.8 };
  return { fillColor: css('--other'), fillOpacity: 1, color: css('--line'), weight: 0.6 };
}
function escolher(p) {
  sel = p; restilo();
  pais(sel); endereco();
}
// no quadro das ilhas o contorno tem a cor do país e é mais grosso, senão ilhas pequenas somem
const estiloIlha = (f) => { const o = estilo(f); if (!(sel && sel.id === f.properties.id)) { o.color = o.fillColor; o.weight = 1.6; } return o; };
function restilo() { layers.forEach((ly, i) => ly.setStyle(i ? estiloIlha : estilo)); }
function camada(m, ilha) {
  const ly = L.geoJSON(ilha && D.ilhas ? D.ilhas : D.geo, { style: ilha ? estiloIlha : estilo, onEachFeature: (f, l) => {
    l.bindTooltip(tip(f.properties), { sticky: true });
    if (clicavel(f.properties)) l.on('click', () => escolher(f.properties));
  } }).addTo(m);
  layers.push(ly); return ly;
}
function desenhar() {
  map = L.map('map', { crs: crs(52, 10, 4321000, 3210000, 'EPSG:3035'), zoomControl: false, attributionControl: false, minZoom: 1.5, maxZoom: 8, zoomSnap: 0.25 });
  L.control.zoom({ position: 'topright' }).addTo(map);
  L.control.scale({ imperial: false, position: 'bottomleft' }).addTo(map);
  camada(map);
  enquadrar(map, EUROPA, 14);
  // quadro de Açores, Madeira e Canárias (contorno 1:10 milhões, em europa.json "ilhas": o de 1:20 milhões perde quase todas as ilhas)
  mini = L.map('ilhas', { crs: crs(33, -22, 0, 0, 'LAEA-MAC'), zoomControl: false, attributionControl: false, dragging: false, scrollWheelZoom: false,
    doubleClickZoom: false, boxZoom: false, keyboard: false, touchZoom: false, zoomSnap: 0.25 });
  camada(mini, true);
  enquadrar(mini, ILHAS, 8);
  let tm; addEventListener('resize', () => { clearTimeout(tm); tm = setTimeout(() => { map.invalidateSize(); mini.invalidateSize(); enquadrar(mini, ILHAS, 8); }, 200); });
  const qp = (P.get('pais') || '').toUpperCase();
  const f = qp && D.geo.features.find((x) => x.properties.id === qp && clicavel(x.properties));
  if (f) escolher(f.properties);
  if (P.get('debug') === '1') window.__eu = { map, mini, laea, enquadrar };
}
document.querySelector('.lang').addEventListener('click', (e) => {
  const b = e.target.closest('[data-l]'); if (!b || b.dataset.l === lang) return;
  lang = b.dataset.l; textos();
});
matchMedia('(prefers-color-scheme: dark)').addEventListener('change', restilo);
fetch('europa.json').then((r) => { if (!r.ok) throw r.status; return r.json(); }).then((d) => { D = d; textos(); desenhar(); })
  .catch(() => { textos(); $('pais').textContent = t('erro'); });
textos();
}
