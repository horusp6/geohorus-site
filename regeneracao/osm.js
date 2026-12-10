// osm.js: estradas, carreadores e ferrovias no entorno da área (OpenStreetMap, via Overpass API)
// Roda no navegador do usuário (o Overpass aceita CORS). Opcional: se nenhum servidor responder, o painel só avisa.
// Dados © colaboradores do OpenStreetMap (ODbL). No campo o OSM costuma ser incompleto: estrada que não aparece aqui pode existir.
const OSM_URLS = ['https://overpass-api.de/api/interpreter', 'https://maps.mail.ru/osm/tools/overpass/api/interpreter', 'https://overpass.private.coffee/api/interpreter'];
const OSM_RAIO = 300;   // m em volta da área
const OSM_TIPO = {
  motorway: 'rodovia', trunk: 'rodovia', primary: 'rodovia', secondary: 'rodovia', tertiary: 'rodovia',
  motorway_link: 'rodovia', trunk_link: 'rodovia', primary_link: 'rodovia', secondary_link: 'rodovia', tertiary_link: 'rodovia',
  unclassified: 'estrada vicinal', residential: 'rua', living_street: 'rua', service: 'acesso ou rua de serviço',
  track: 'estrada de terra ou carreador', path: 'trilha', footway: 'trilha', bridleway: 'trilha', cycleway: 'ciclovia',
};
let OSM_PEDIDO = 0;

async function osmConsulta(q) {
  // Os servidores do Overpass às vezes respondem uma página HTML (fila cheia, limite de uso) em vez de JSON:
  // isso não é erro do usuário. Lê como texto, confere se é JSON e tenta o próximo servidor; faz 2 rodadas.
  let ult = null;
  for (let rodada = 0; rodada < 2; rodada++) {
    if (rodada) await new Promise(ok => setTimeout(ok, 4000));
    for (const u of OSM_URLS) {
      const ac = new AbortController(), t = setTimeout(() => ac.abort(), 25000);
      try {
        const r = await fetch(u, { method: 'POST', body: 'data=' + encodeURIComponent(q), headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, signal: ac.signal });
        const txt = await r.text(); clearTimeout(t);
        if (!r.ok) throw new Error(r.status === 429 ? 'servidor ocupado' : 'HTTP ' + r.status);
        if (!/^\s*\{/.test(txt)) throw new Error('servidor ocupado');
        const j = JSON.parse(txt); if (j.remark && /runtime error|timeout/i.test(j.remark) && !(j.elements || []).length) throw new Error('servidor ocupado');
        return j;
      } catch (e) { ult = e; clearTimeout(t); }
    }
  }
  throw ult || new Error('sem resposta');
}

// distância (m) de um ponto a um segmento, em plano local (equiretangular; serve para algumas centenas de metros)
function osmDistSeg(p, a, b, kx, ky) {
  const px = p[0] * kx, py = p[1] * ky, ax = a[0] * kx, ay = a[1] * ky, bx = b[0] * kx, by = b[1] * ky;
  const dx = bx - ax, dy = by - ay, L2 = dx * dx + dy * dy, t = L2 ? Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / L2)) : 0;
  return Math.hypot(px - ax - t * dx, py - ay - t * dy);
}

async function osmEntorno(r) {
  const el = $('osm-risco'); if (!el || !r || !r.polis) return;
  const meu = ++OSM_PEDIDO;
  el.innerHTML = '<p class="fonte">Procurando estradas no entorno (OpenStreetMap)…</p>';
  const caixa = cfBbox(r.polis), lat0 = (caixa[1] + caixa[3]) / 2, ky = 111320, kx = 111320 * Math.cos(lat0 * Math.PI / 180);
  const dLon = OSM_RAIO / kx, dLat = OSM_RAIO / ky;
  const bb = [caixa[1] - dLat, caixa[0] - dLon, caixa[3] + dLat, caixa[2] + dLon].map(v => v.toFixed(5)).join(',');
  const q = `[out:json][timeout:20];(way["highway"](${bb});way["railway"~"^(rail|light_rail|narrow_gauge)$"](${bb}););out tags geom;`;
  try {
    const j = await osmConsulta(q);
    if (meu !== OSM_PEDIDO || atual !== r) return;
    // pontos do contorno (bordas densificadas) e teste de "dentro"
    const borda = []; for (const p of r.polis) for (const anel of p) for (let i = 1; i < anel.length; i++) { const [a, b] = [anel[i - 1], anel[i]], n = Math.max(1, Math.ceil(Math.hypot((b[0] - a[0]) * kx, (b[1] - a[1]) * ky) / 10)); for (let k = 0; k < n; k++) borda.push([a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n]); }
    const P = r.polis, vias = [];
    for (const w of j.elements || []) {
      const g = (w.geometry || []).map(c => [c.lon, c.lat]); if (g.length < 2) continue;
      const tipo = w.tags.railway ? 'ferrovia' : OSM_TIPO[w.tags.highway]; if (!tipo) continue;
      let d = Infinity; if (g.some(([x, y]) => cfDentro(x, y, P))) d = 0;
      else for (let i = 1; i < g.length && d > 0; i++) for (const p of borda) { const v = osmDistSeg(p, g[i - 1], g[i], kx, ky); if (v < d) d = v; }
      if (d <= OSM_RAIO) vias.push({ tipo, d, nome: w.tags.name || w.tags.ref || '', sup: w.tags.surface || '' });
    }
    vias.sort((a, b) => a.d - b.d);
    // a mais próxima de cada tipo
    const porTipo = []; for (const v of vias) if (!porTipo.some(x => x.tipo === v.tipo)) porTipo.push(v);
    r.osm = { vias: porTipo, min: vias.length ? vias[0].d : null };
    osmMostrar(r);
  } catch (e) {
    if (meu !== OSM_PEDIDO || atual !== r) return;
    r.osm = { erro: e.message };
    const auto = !r.osmTentou; r.osmTentou = true;   // uma nova tentativa automática em 30 s
    el.innerHTML = `<p class="fonte">Os servidores gratuitos do OpenStreetMap estão ocupados agora e não mandaram as estradas do entorno. Isso não afeta o resto do diagnóstico.${auto ? ' Vou tentar de novo sozinho em 30 segundos.' : ''} <button id="osm-de-novo">Tentar agora</button></p>`;
    if ($('osm-de-novo')) $('osm-de-novo').onclick = () => osmEntorno(r);
    if (auto) setTimeout(() => { if (atual === r && r.osm && r.osm.erro) osmEntorno(r); }, 30000);
  }
}

function osmMostrar(r) {
  const el = $('osm-risco'), o = r.osm; if (!el || !o || o.erro) return;
  const m = v => v.d === 0 ? 'passa dentro da área' : 'a ' + Math.round(v.d) + ' m';
  if (!o.vias.length) { el.innerHTML = `<h3>Estradas no entorno</h3><p class="sub">Nenhuma estrada ou ferrovia mapeada até ${OSM_RAIO} m da área.</p><p class="fonte">Fonte: OpenStreetMap (ODbL). No campo o mapa costuma ser incompleto: confira carreadores e trilhas.</p>`; return; }
  const perto = o.min <= 50, medio = o.min <= 150;
  el.innerHTML = `<h3>Estradas no entorno</h3>
    <table class="bases-t"><tr><th>Via (OpenStreetMap)</th><th>Distância da área</th></tr>${o.vias.map(v => `<tr><td>${esc(v.tipo)}${v.nome ? ' · ' + esc(v.nome) : ''}${v.sup === 'unpaved' || v.sup === 'dirt' || v.sup === 'ground' ? ' (terra)' : ''}</td><td>${m(v)}</td></tr>`).join('')}</table>
    <p class="sub">${perto ? '<b>Estrada colada na área:</b> é por onde costumam entrar fogo (bituca, queima de lixo, fogo de canavial), gado solto, lixo e corte. Vale aceiro na divisa com a estrada, cerca e placa.' : medio ? 'Há estrada a menos de 150 m: fique atento a fogo e entrada de gado ou gente; aceiro no lado da estrada ajuda.' : 'As estradas ficam a mais de 150 m: risco baixo por esse lado.'}</p>
    <p class="fonte">Fonte: OpenStreetMap (ODbL), consultado agora pelo Overpass. No campo o mapa costuma ser incompleto: confira carreadores e trilhas.</p>`;
}

// PRAD: frase para a lista de ameaças
function osmAmeaca(r) {
  const o = r && r.osm; if (!o || o.erro || o.min == null || o.min > 150) return '';
  const v = o.vias[0]; return `${v.tipo} ${v.d === 0 ? 'passando dentro da área' : 'a ' + Math.round(v.d) + ' m da área'} (OpenStreetMap)`;
}
