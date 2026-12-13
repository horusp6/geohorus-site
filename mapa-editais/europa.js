/* GEO HORUS · Europa: área protegida por país (Eurostat) + chamadas de restauração (../radar/internacional.json).
   Lê europa.json ao lado. Texto vindo de arquivo entra só por textContent. ?lang=pt|en, ?embed=1 (dentro do Radar). */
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
    ind_nota: 'Natura 2000 somada às áreas protegidas de cada país. A meta da UE para 2030 é 30%. Fonte: Eurostat (SDG_15_20).',
    clique: 'Toque num país para ver o número dele.',
    media: (v) => `Média da UE: ${v}%`, falta: (v) => `Faltam ${v} pontos para a meta de 30%`, meta: 'Já passou da meta de 30% em área protegida',
    lei_tit: 'A lei europeia de restauração',
    lei: 'O Regulamento (UE) 2024/1991 obriga cada país a restaurar ecossistemas degradados e a entregar um plano nacional de restauração. Os rascunhos venceram em 1º de setembro de 2026; a Comissão Europeia comenta e cada país fecha a versão final depois. É nesses planos que vão aparecer as áreas e as verbas de restauração de cada país.',
    cham_tit: 'Chamadas de financiamento', cham_nota: (d) => `Lista curta, conferida na fonte oficial em ${d}. Valem para entidades dos 27 países (e, em alguns casos, de fora).`,
    st: { aberto: 'Aberta', em_breve: 'Abre em breve', continuo: 'Contínua', acompanhar: 'Para acompanhar' },
    prazo: 'Prazo', ler: 'Chamada oficial', sem: 'Nenhuma chamada aberta agora.', erro: 'Não deu para carregar as chamadas agora.',
    links_tit: 'Para ir mais fundo',
    links: [['Natura 2000 Viewer (mapa de cada sítio)', 'https://natura2000.eea.europa.eu/'],
      ['Situação dos habitats por país (EEA)', 'https://www.eea.europa.eu/en/topics/at-a-glance/nature/state-of-nature-in-europe-a-health-check/explore-nature-reporting-data/national-summary-dashboards-habitats-directive-art17/'],
      ['Lei de restauração da natureza (Comissão Europeia)', 'https://environment.ec.europa.eu/topics/nature-and-biodiversity/nature-restoration-regulation_en']],
    fontes: 'Contorno dos países: Eurostat/GISCO (NUTS 2021, 1:20 milhões). Área protegida: Eurostat SDG_15_20, 2024. Chamadas: portais oficiais de cada programa.',
    cta: 'Precisa de mapa por satélite, análise de restauração ou dado do Brasil para um projeto?',
    resp: 'Resp. técnico: Paulo Santos Neto, geógrafo', fora: 'Fora da UE',
  },
  en: {
    titulo: 'Europe: protected land and restoration funding · GEO HORUS',
    h1: 'Europe: protected land and restoration funding',
    lede: 'How much of each EU country is already protected, and which restoration funding calls are open. A simple version, official data only.',
    ind: '% of land area protected (2024)',
    ind_nota: 'Natura 2000 plus each country’s own protected areas. The EU target for 2030 is 30%. Source: Eurostat (SDG_15_20).',
    clique: 'Tap a country to see its figure.',
    media: (v) => `EU average: ${v}%`, falta: (v) => `${v} points short of the 30% target`, meta: 'Already above the 30% protected-area target',
    lei_tit: 'The EU Nature Restoration Law',
    lei: 'Regulation (EU) 2024/1991 requires every member state to restore degraded ecosystems and to write a national restoration plan. Draft plans were due on 1 September 2026; the European Commission comments and each country then finalises its plan. Those plans are where each country’s restoration areas and budgets will show up.',
    cham_tit: 'Funding calls', cham_nota: (d) => `A short list, checked at the official source on ${d}. Open to organisations in all 27 member states (some also to partners outside the EU).`,
    st: { aberto: 'Open', em_breve: 'Opening soon', continuo: 'Rolling', acompanhar: 'Watch list' },
    prazo: 'Deadline', ler: 'Official call', sem: 'No open calls right now.', erro: 'The calls could not load right now.',
    links_tit: 'Go deeper',
    links: [['Natura 2000 Viewer (every site on a map)', 'https://natura2000.eea.europa.eu/'],
      ['Habitat conservation status by country (EEA)', 'https://www.eea.europa.eu/en/topics/at-a-glance/nature/state-of-nature-in-europe-a-health-check/explore-nature-reporting-data/national-summary-dashboards-habitats-directive-art17/'],
      ['Nature Restoration Law (European Commission)', 'https://environment.ec.europa.eu/topics/nature-and-biodiversity/nature-restoration-regulation_en']],
    fontes: 'Country outlines: Eurostat/GISCO (NUTS 2021, 1:20 million). Protected land: Eurostat SDG_15_20, 2024. Calls: each programme’s official portal.',
    cta: 'Need satellite mapping, restoration analysis or data from Brazil for a project?',
    resp: 'Lead: Paulo Santos Neto, geographer', fora: 'Outside the EU',
  },
};
const t = (k) => T[lang][k];
const tx = (v) => v && typeof v === 'object' ? (v[lang] || v.pt || v.en || '') : (v || '');
const num = (v) => Number(v).toLocaleString(lang === 'pt' ? 'pt-BR' : 'en-GB', { maximumFractionDigits: 1 });
const MES = { pt: ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'], en: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'] };
const data = (iso) => { if (!iso) return ''; const [a, m, d] = iso.split('-'); return `${+d} ${MES[lang][+m - 1]} ${a}`; };
function el(tag, attrs, ...kids) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) if (v != null) { if (k === 'class') e.className = v; else e.setAttribute(k, v); }
  for (const k of kids) if (k != null && k !== '') e.append(k instanceof Node ? k : String(k));
  return e;
}
const okLink = (u) => { try { const p = new URL(u); return p.protocol === 'https:' ? p.href : null; } catch { return null; } };
const aExt = (u, txt, cls) => { const h = okLink(u); return h ? el('a', { href: h, target: '_blank', rel: 'noopener noreferrer', class: cls }, txt) : el('span', {}, txt); };

const css = (n) => getComputedStyle(document.documentElement).getPropertyValue(n).trim();
const BRK = [15, 20, 25, 35], LAB = ['< 15%', '15–20%', '20–25%', '25–35%', '> 35%'], RAMP = ['--g1', '--g2', '--g3', '--g4', '--g5'];
const cls = (v) => BRK.findIndex((b) => v < b) === -1 ? 4 : BRK.findIndex((b) => v < b);

let D = null, CH = null, map = null, layer = null, sel = null;

function textos() {
  document.documentElement.lang = lang === 'pt' ? 'pt-BR' : 'en';
  document.title = t('titulo');
  for (const n of document.querySelectorAll('[data-t]')) { const v = t(n.dataset.t); if (typeof v === 'string') n.textContent = v; }
  for (const b of document.querySelectorAll('[data-l]')) b.setAttribute('aria-pressed', String(b.dataset.l === lang));
  $('ramp').replaceChildren(...LAB.map((l, i) => el('span', {}, el('i', { style: `background:var(${RAMP[i]})` }), l)));
  $('links').replaceChildren(...t('links').map(([n, u]) => aExt(u, n + ' ↗')));
  $('fontes').textContent = t('fontes');
  $('cta').href = lang === 'pt' ? 'https://wa.me/5582988537763?text=' + encodeURIComponent('Olá! Vim pelo mapa da Europa da GEO HORUS.') : 'mailto:paulo@geohorus.com?subject=' + encodeURIComponent('GEO HORUS · Europe map');
  $('cta').textContent = lang === 'pt' ? 'WhatsApp (82) 98853-7763' : 'paulo@geohorus.com';
  if (lang === 'pt') $('cta').setAttribute('target', '_blank'); else $('cta').removeAttribute('target');
  pais(sel); chamadas();
  if (layer) layer.eachLayer((l) => l.setTooltipContent(tip(l.feature.properties)));
}
function tip(p) { return p.ue ? `${lang === 'pt' ? p.pt : p.en}: ${num(p.prot)}%` : t('fora'); }
function pais(p) {
  const box = $('pais');
  if (!p) { box.replaceChildren(el('span', {}, t('clique'))); return; }
  const media = D.ue27_prot, diff = 30 - p.prot;
  const bar = el('div', { class: 'bar' }, el('i', { style: `width:${Math.min(100, p.prot / 50 * 100)}%` }), el('u', { style: `left:${30 / 50 * 100}%`, title: '30%' }));
  box.replaceChildren(el('div', { class: 'note' }, lang === 'pt' ? p.pt : p.en), el('b', { class: 'n' }, num(p.prot) + '%'), bar,
    el('div', { class: 'note' }, (diff > 0 ? t('falta')(num(diff)) : t('meta')) + ' · ' + t('media')(num(media))));
}
async function chamadas() {
  const alvo = $('chamadas');
  try {
    if (!CH) CH = await fetch('../radar/internacional.json', { cache: 'no-cache' }).then((r) => { if (!r.ok) throw r.status; return r.json(); });
    $('cham-nota').textContent = t('cham_nota')(data(CH.atualizado));
    const ORD = { aberto: 0, em_breve: 1, continuo: 2, acompanhar: 3 };
    const l = (CH.chamadas || []).filter((c) => (c.area === 'eu' || c.area === 'int') && !(c.status === 'aberto' && c.prazo && c.prazo < hoje))
      .sort((a, b) => (ORD[a.status] ?? 9) - (ORD[b.status] ?? 9) || (a.prazo || '9').localeCompare(b.prazo || '9'));
    if (!l.length) { alvo.replaceChildren(el('p', { class: 'note' }, t('sem'))); return; }
    alvo.replaceChildren(...l.map((c) => el('article', { class: 'card' },
      el('span', { class: 'tag ' + c.status }, t('st')[c.status] || c.status), el('h3', {}, tx(c.nome)),
      c.prazo_txt ? el('div', { class: 'm' }, t('prazo') + ': ' + tx(c.prazo_txt)) : null,
      c.texto ? el('div', { class: 'm' }, tx(c.texto)) : null,
      el('div', {}, aExt(c.link, t('ler') + ' ↗', 'btn')))));
  } catch (e) { alvo.replaceChildren(el('p', { class: 'note' }, t('erro'))); }
}
function desenhar() {
  map = L.map('map', { zoomControl: false, attributionControl: false, minZoom: 3, maxZoom: 8, zoomSnap: 0.25 });
  L.control.zoom({ position: 'topright' }).addTo(map);
  L.control.scale({ imperial: false, position: 'bottomleft' }).addTo(map);
  const est = (f) => { const p = f.properties; const on = sel && sel.id === p.id;
    return p.ue ? { fillColor: css(RAMP[cls(p.prot)]), fillOpacity: 1, color: on ? css('--red') : css('--panel'), weight: on ? 2.5 : 0.8 }
      : { fillColor: css('--other'), fillOpacity: 1, color: css('--line'), weight: 0.6, interactive: false }; };
  layer = L.geoJSON(D.geo, { style: est, onEachFeature: (f, l) => {
    l.bindTooltip(tip(f.properties), { sticky: true });
    if (f.properties.ue) l.on('click', () => { sel = f.properties; layer.setStyle(est); pais(sel); });
  } }).addTo(map);
  // ilhas atlânticas (Açores, Madeira, Canárias) e ultramar ficam fora do enquadramento inicial
  map.fitBounds([[35, -11], [70, 32]]);
}
document.querySelector('.lang').addEventListener('click', (e) => {
  const b = e.target.closest('[data-l]'); if (!b || b.dataset.l === lang) return;
  lang = b.dataset.l; textos();
});
fetch('europa.json').then((r) => { if (!r.ok) throw r.status; return r.json(); }).then((d) => { D = d; textos(); desenhar(); })
  .catch(() => { textos(); $('pais').textContent = t('erro'); });
textos();
}
