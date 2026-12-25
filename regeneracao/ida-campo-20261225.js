// ida-campo.js · Ir a campo com o celular: monta o roteiro a partir do que o satélite não sabe responder, manda para a
// página campo.html, recebe a coleta, mostra o que muda e só então preenche o diagnóstico, o projeto e o PRAD.
// Regras das fichas e das contas: campo-comum. Nada passa por servidor: vai por link (depois do #), arquivo ou no próprio aparelho.
'use strict';

const IDA_FORA_PERG = ['p_reg', 'p_inv', 'p_textura', 'p_erosao', 'p_rec', 'p_mudas'];   // saem das medidas ou são de escritório
const gIda = L.layerGroup();
let idaRot = null, idaPend = null;   // roteiro da área aberta; coleta recebida esperando a conferência
const idaMsg = (t, ruim) => { const el = $('ida-msg'); if (el) { el.textContent = t || ''; el.className = ruim ? 'sub g-erro' : 'sub'; } };
const idaK = r => Math.cos(rad(centroide(r.polis)[1]));   // metros por metro de Mercator, vale dentro e fora do município-base
function idaDentro(polis, lng, lat) {   // regra par-ímpar com buracos
  let d = false; for (const p of polis) for (const a of p) for (let i = 0, j = a.length - 1; i < a.length; j = i++) { const [xi, yi] = a[i], [xj, yj] = a[j]; if ((yi > lat) !== (yj > lat) && lng < (xj - xi) * (lat - yi) / (yj - yi) + xi) d = !d; }
  return d;
}

// ---------- parcelas fora do município-base: sem classes de satélite, distribuídas ao acaso dentro do contorno ----------
function idaSortear(r, n, w, l) {
  const K = idaK(r), P = r.polis.flatMap(p => p[0]).map(([x, y]) => L.CRS.EPSG3857.project(L.latLng(y, x))), X = P.map(p => p.x), Y = P.map(p => p.y), x0 = Math.min(...X), x1 = Math.max(...X), y0 = Math.min(...Y), y1 = Math.max(...Y), R = rng(semente), out = [], dmin = Math.max(30, Math.sqrt(r.areaHa * 1e4 / n) * .5);
  const cabe = (cx, cy) => { for (let a = -1; a <= 1; a++) for (let b = -2; b <= 2; b++) { const q = mercLL([cx + a * w / 2 / K, cy + b * l / 4 / K]); if (!idaDentro(r.polis, q.lng, q.lat)) return false; } return true; };
  for (let t = 0; t < 4000 && out.length < n; t++) { const cx = x0 + R() * (x1 - x0), cy = y0 + R() * (y1 - y0); if (!cabe(cx, cy) || out.some(p => Math.hypot(p.cx - cx, p.cy - cy) * K < dmin)) continue; out.push({ cx, cy, classe: 0, elev: 0 }); }
  out.sort((a, b) => a.cx - b.cx).forEach((p, i) => { const q = mercLL([p.cx, p.cy]); p.id = 'P' + (i + 1); p.lat = q.lat; p.lng = q.lng; }); return out;
}

// ---------- roteiro ----------
const idaPx = i => { const q = pxParaLatLng((i / N) | 0, i % N); return { lat: q.lat, lng: q.lng }; };
const idaLonge = (L_, p, m) => L_.every(q => Campo.ate(q, p).m >= m);
function idaAgua(r, dentro) {   // onde conferir água: começo da drenagem modelada (nascente) e trechos do riacho; fora do município-base, hidrografia do IBGE
  const out = [];
  if (dentro) {
    const D = new Uint8Array(NN); for (const i of r.idx) for (let a = -3; a <= 3; a++) for (let b = -3; b <= 3; b++) { const c = i % N + a, l = ((i / N) | 0) + b; if (c >= 0 && l >= 0 && c < N && l < N) D[l * N + c] = 1; }
    const rio = []; for (let i = 0; i < NN; i++) if (D[i] && camada.rios[i]) rio.push(i);
    const viz = i => { let n = 0; for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) if (a || b) { const c = i % N + a, l = ((i / N) | 0) + b; if (c >= 0 && l >= 0 && c < N && l < N && camada.rios[l * N + c]) n++; } return n; };
    for (const i of rio.filter(i => camada.app[i] & 2 && viz(i) <= 1)) { const p = idaPx(i); if (out.length < 2 && idaLonge(out, p, 80)) out.push({ ...p, titulo: 'Nascente a confirmar', porque: 'O relevo indica que a água começa aqui. Existe nascente? Ela gera 50 m de APP em volta.' }); }
    const c0 = r.idx[r.idx.length >> 1], ao = i => Math.hypot(i % N - c0 % N, ((i / N) | 0) - ((c0 / N) | 0));
    for (const i of rio.sort((a, b) => ao(a) - ao(b))) { if (out.length >= 3) break; const p = idaPx(i); if (idaLonge(out, p, 150)) out.push({ ...p, titulo: 'Riacho a confirmar', porque: 'O relevo indica um riacho aqui. Existe? Meça a largura do leito: ela define a faixa de APP.' }); }
    return out;
  }
  const H = r.bases && r.bases.camadas && r.bases.camadas.hidro ? r.bases.camadas.hidro.feats : [];
  for (const f of H) for (const l of f.geometry.type === 'MultiLineString' ? f.geometry.coordinates : f.geometry.type === 'LineString' ? [f.geometry.coordinates] : []) for (const [lng, lat] of l) { const p = { lat, lng }; if (out.length < 3 && idaDentro(r.polis, lng, lat) && idaLonge(out, p, 150)) out.push({ ...p, titulo: 'Riacho a confirmar', porque: 'O mapa do IBGE mostra um curso d’água aqui. Existe? Meça a largura do leito: ela define a faixa de APP.' }); }
  return out;
}
const idaNSolo = ha => ha <= 10 ? 3 : ha <= 50 ? 6 : ha <= 100 ? 11 : 15;   // pontos por área do DRES (Embrapa Soja, Documentos 390)
function idaPontos(r, dentro, parcelas) {
  const out = [], n = {}, por = (letra, tipo, p, titulo, porque, classe) => out.push({ id: letra + (n[letra] = (n[letra] || 0) + 1), tipo, lat: +p.lat.toFixed(6), lng: +p.lng.toFixed(6), titulo, porque, ...(classe ? { classe } : {}) });
  const cls = p => { if (!dentro) return 0; const [c, l] = paraGrade(p.lng, p.lat).map(Math.floor); return c >= 0 && l >= 0 && c < N && l < N ? CLS[l * N + c] : 0; };
  for (const p of parcelas) out.push({ id: p.id, tipo: 'parcela', lat: +p.lat.toFixed(6), lng: +p.lng.toFixed(6), titulo: 'Parcela de vegetação', porque: p.classe ? `Trecho que o satélite leu como ${CLASSES[p.classe].n.toLowerCase()}.` : 'Sorteada dentro da área.', ...(p.classe ? { classe: +p.classe } : {}) });
  // solo ao lado das parcelas, revezando as classes, para não aumentar a caminhada
  const g = {}; parcelas.forEach(p => (g[p.classe] = g[p.classe] || []).push(p)); const fila = []; for (let i = 0; fila.length < parcelas.length; i++) for (const k of Object.keys(g)) if (g[k][i]) fila.push(g[k][i]);
  const lado = NIVEIS[0].w / 2 + 5; for (const p of fila.slice(0, idaNSolo(r.areaHa))) { const d = lado / (111320 * Math.cos(rad(p.lat))), q = [d, -d, 0].map(x => ({ lat: p.lat, lng: p.lng + x })).find(x => idaDentro(r.polis, x.lng, x.lat)) || p; por('S', 'solo', q, 'Ponto de solo', `Ao lado da parcela ${p.id}. Textura, profundidade, estrutura e amostra para o laboratório.`); }
  for (const p of idaAgua(r, dentro)) por('H', 'agua', p, p.titulo, p.porque);
  if (dentro) {
    const nu = r.idx.filter(i => CLS[i] >= 3 && CLS[i] <= 5), ing = nu.reduce((m, i) => camada.declive[i] > (camada.declive[m] ?? -1) ? i : m, -1);
    if (ing >= 0 && camada.declive[ing] >= 11) por('E', 'erosao', idaPx(ing), 'Trecho inclinado e com pouca cobertura', `Declive de uns ${camada.declive[ing]}°. Procure terra lavada, sulcos e ravinas.`);
    const pd = r.idx.filter(i => camada.perda[i]); if (pd.length >= 3) { const mx = pd.reduce((s, i) => s + i % N, 0) / pd.length, my = pd.reduce((s, i) => s + ((i / N) | 0), 0) / pd.length, i = pd.reduce((m, x) => Math.hypot(x % N - mx, ((x / N) | 0) - my) < Math.hypot(m % N - mx, ((m / N) | 0) - my) ? x : m), q = idaPx(i); por('C', 'conferir', q, 'Conferir perda de mata', `O satélite viu árvores sumirem aqui em ${2000 + camada.perda[i]}. O que existe hoje?`, cls(q)); }
    const den = new Uint8Array(NN); r.idx.forEach(i => den[i] = 1); let bom = -1, bd = Infinity; const am = r.idx.filter((_, k) => k % Math.max(1, Math.floor(r.idx.length / 200)) === 0), lim = 1500 / M.pixel_m;
    for (let i = 0; i < NN; i++) { const c = i % N, l = (i / N) | 0; if (den[i] || !camada.mata[i] || c < 2 || l < 2 || c > N - 3 || l > N - 3 || ![1, -1, N, -N, 2, -2, 2 * N, -2 * N].every(d => camada.mata[i + d])) continue; for (const j of am) { const d = Math.hypot(j % N - c, ((j / N) | 0) - l); if (d < bd) { bd = d; bom = i; } } }
    if (bom >= 0 && bd <= lim) { const q = idaPx(bom); por('R', 'mata', q, 'Mata de referência', 'É a mata mais próxima fora da área: mostra como o lugar pode ficar. Pode ser terra de outra pessoa, peça licença para entrar.'); }
    const alto = r.idx.reduce((m, i) => camada.elev[i] > camada.elev[m] ? i : m, r.idx[0]); por('F', 'foto', idaPx(alto), 'Foto de ponto fixo', 'Parte mais alta da área, com vista para o resto.');
  } else { const p = parcelas[parcelas.length >> 1] || (([lng, lat]) => ({ lat, lng }))(centroide(r.polis)); por('F', 'foto', p, 'Foto de ponto fixo', 'Se houver um lugar com vista melhor, tire as fotos de lá.'); }
  return out;
}
function idaFundo(r) {   // o mapa que o celular mostra sem internet: as nossas próprias classes, drenagem e mata (a foto de satélite não pode ser guardada)
  let l0 = N, l1 = 0, c0 = N, c1 = 0; const den = new Uint8Array(NN); for (const i of r.idx) { den[i] = 1; const c = i % N, l = (i / N) | 0; l0 = Math.min(l0, l); l1 = Math.max(l1, l); c0 = Math.min(c0, c); c1 = Math.max(c1, c); }
  const m = Math.round(400 / M.pixel_m); l0 = Math.max(0, l0 - m); l1 = Math.min(N, l1 + m + 1); c0 = Math.max(0, c0 - m); c1 = Math.min(N, c1 + m + 1);
  const p = Math.max(1, Math.ceil(Math.max(l1 - l0, c1 - c0) / 120)), w = Math.floor((c1 - c0) / p), h = Math.floor((l1 - l0) / p), usa = new Set(); let px = '';
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let rio = false; for (let a = 0; a < p; a++) for (let b = 0; b < p; b++) if (camada.rios[(l0 + y * p + a) * N + c0 + x * p + b]) rio = true; const i = (l0 + y * p + (p >> 1)) * N + c0 + x * p + (p >> 1), k = rio ? 'r' : den[i] && CLS[i] ? String(CLS[i]) : camada.mata[i] ? 'm' : '.'; if (k !== '.') usa.add(k); px += k; }
  const hex = (c, f) => '#' + c.map(v => Math.round(v + (255 - v) * f).toString(16).padStart(2, '0')).join(''), leg = [...usa].sort().map(k => k === 'r' ? ['r', '#2F8FE0', 'riacho modelado'] : k === 'm' ? ['m', '#A9C9A4', 'mata em volta'] : [k, hex(CLASSES[k].cor, .35), CLASSES[k].n]);
  const un = (c, l) => { const [x0, , x1, y1] = M.b3857, s = (x1 - x0) / N; return mercLL([x0 + c * s, y1 - l * s]); }, no = un(c0, l0), se = un(c0 + w * p, l0 + h * p);
  return { w, h, lim: [no.lat, se.lat, se.lng, no.lng].map(v => +v.toFixed(6)), px, leg };
}
async function idaMontar(r) {
  const dentro = !r.fora && !!M.b3857, cbrn = r.campoModo === 'cbrn'; if (dentro) { await garantirClasses(); if (!r.classes) r.classes = classesNaArea(r); }
  for (let t = 0; t < 40 && !r.bases && atual === r; t++) await new Promise(ok => setTimeout(ok, 500));   // hidrografia e estado
  if (!r.campo || !r.campo.parcelas || !r.campo.parcelas.length) {
    const n = cbrn ? nCBRN(r.areaHa) : r.campo && r.campo.n || Math.max(3, Math.min(20, Math.round(Math.sqrt(r.areaHa) * 3))), sort = () => dentro ? sortearParcelas(r, n) : idaSortear(r, n, NIVEIS[0].w, NIVEIS[0].l);
    let P = cbrn ? comNiveis(PARC_CBRN, sort) : sort();
    if (!P.length && !cbrn && NIVEIS[0].w === 10 && NIVEIS[0].l === 50) { NIVEIS[0].l = 20; NIVEIS[0].w = 5; P = sort(); }   // faixa estreita (APP de riacho): parcela menor
    r.campo = { ...(r.campo || {}), n, parcelas: P, dados: {} };
  }
  const uf = dentro ? 'AL' : r.bases && r.bases.uf || '', reg = r.reg; let especies = [];
  if (uf) try { especies = (await (await fetch(`dados/flora/${uf}.json`)).json()).esp.map(e => [e[4] || '', e[2]]); } catch (e) { /* sem a lista, a pessoa escreve o nome */ }
  const R = Campo.limparRoteiro({ tipo: Campo.TIPO_R, versao: Campo.VERSAO, id: 'ida' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), areaId: reg ? reg.id : null, uf, nome: r.nome, areaHa: r.areaHa, criado: new Date().toISOString(), modo: cbrn ? 'cbrn' : 'aninhada', parcela: cbrn ? { w: 4, l: 25 } : { w: NIVEIS[0].w, l: NIVEIS[0].l },
    pontos: cbrn ? comNiveis(PARC_CBRN, () => idaPontos(r, dentro, r.campo.parcelas)) : idaPontos(r, dentro, r.campo.parcelas), polis: r.polis.map(p => p.map(a => a.map(([x, y]) => [+x.toFixed(6), +y.toFixed(6)]))), ...(dentro ? { fundo: idaFundo(r) } : {}), especies,
    perguntas: PERGUNTAS.filter(([g]) => g !== 'Lista de espécies').flatMap(([, q]) => q).filter(([id]) => !IDA_FORA_PERG.includes(id)).map(([id, t, ops]) => [id, t, ops]) });
  await Campo.por('roteiros', R).catch(() => { });
  if (reg && !reg.guardada) { reg.guardada = true; guardarAgora(); maEstado(); }   // a coleta precisa achar a área na volta
  return R;
}
async function idaDaArea(r) { const f = maForma(r.polis.map(p => p.map(a => a.map(([x, y]) => [+x.toFixed(6), +y.toFixed(6)])))), L_ = await Campo.todos('roteiros').catch(() => []); return L_.filter(x => (r.reg && x.areaId === r.reg.id) || (() => { try { return maForma(x.polis) === f; } catch (e) { return false; } })()).sort((a, b) => String(b.criado).localeCompare(String(a.criado)))[0] || null; }
function idaCaminho(P) { const F_ = P.slice(1); let a = P[0], s = 0; while (F_.length) { let k = 0; F_.forEach((p, i) => { if (Campo.ate(a, p).m < Campo.ate(a, F_[k]).m) k = i; }); s += Campo.ate(a, F_[k]).m; a = F_.splice(k, 1)[0]; } return s; }

// ---------- aba Campo ----------
function idaCampo(r) {
  const el = $('ida'); if (!el) return; if (!r) { el.innerHTML = ''; return; } idaRot = null;
  el.innerHTML = `<h2 style="margin-top:4px">Ir a campo com o celular</h2>
    <p class="sub">O Regenera escolhe os pontos em que o satélite não tem certeza e monta o roteiro. No celular, mesmo sem internet, você preenche as fichas e tira as fotos. Na volta, a coleta completa o diagnóstico, o projeto e o PRAD.</p>
    <div class="botoes"><button type="button" class="forte" id="ida-montar">Montar o roteiro de campo</button><label class="bt" id="ida-rec">Receber a coleta<input type="file" id="ida-arq" accept=".zip,.json,application/zip"></label></div>
    <p class="sub" id="ida-msg" role="status"></p><div id="ida-conf"></div><div id="ida-rot"></div><div id="ida-vis"></div>`;
  $('ida-montar').onclick = async e => { const b = e.currentTarget; b.disabled = true; idaMsg('Escolhendo os pontos…'); try { const R = await idaMontar(r); if (atual !== r) return; if (!r.fora) abrirCampo(r); else idaCampo(r); idaMostrarRoteiro(r, R); idaMsg(r.reg ? 'Roteiro pronto. A área ficou guardada em Minhas áreas.' : 'Roteiro pronto.'); } catch (x) { idaMsg('Não consegui montar o roteiro: ' + x.message + '.', true); } if (b.isConnected) b.disabled = false; };
  $('ida-arq').onchange = e => { const f = e.target.files[0]; e.target.value = ''; idaArquivo(f); };
  if (idaPend && idaPend.r === r) idaConferir(r); idaVisitas(r); idaMapa(r);
  idaDaArea(r).then(R => { if (R && atual === r && !idaRot) idaMostrarRoteiro(r, R); });
}
function idaMostrarRoteiro(r, R) {
  const el = $('ida-rot'); if (!el) return; idaRot = R; $('ida-montar').textContent = 'Montar outro roteiro'; $('ida-montar').className = '';
  const c = {}; R.pontos.forEach(p => c[p.tipo] = (c[p.tipo] || 0) + 1); const cel = matchMedia('(pointer:coarse)').matches, nm = { parcela: ['parcela de vegetação', 'parcelas de vegetação'], solo: ['ponto de solo', 'pontos de solo'], agua: ['ponto de água para confirmar', 'pontos de água para confirmar'], erosao: ['trecho para olhar erosão', 'trechos para olhar erosão'], conferir: ['lugar em que o satélite viu perda de mata', 'lugares em que o satélite viu perda de mata'], mata: ['mata de referência', 'matas de referência'], foto: ['ponto fixo de foto', 'pontos fixos de foto'] };
  el.innerHTML = `<div class="nota"><b>Roteiro com ${R.pontos.length} pontos</b>, de ${new Date(R.criado).toLocaleDateString('pt-BR')}: ${Object.entries(c).map(([k, n]) => n + ' ' + nm[k][+(n > 1)]).join(', ')}. São uns ${(idaCaminho(R.pontos) / 1000).toLocaleString('pt-BR', { maximumFractionDigits: 1, minimumFractionDigits: 1 })} km de um ponto ao outro, em linha reta.${r.fora ? ' Aqui não há leitura de satélite para dizer onde está a dúvida: registre a água e a erosão que encontrar no caminho.' : ''}</div>
    <div class="botoes">${cel ? '<a class="bt forte" id="ida-abrir" target="_blank" rel="noopener">Abrir neste celular</a><button type="button" id="ida-link">Copiar link</button>' : '<button type="button" class="forte" id="ida-link">Copiar link para o celular</button><a class="bt" id="ida-abrir" target="_blank" rel="noopener">Ver como fica</a>'}<button type="button" id="ida-baixar">Baixar em arquivo</button></div>
    <p class="fonte" id="ida-como">${cel ? 'Abra uma vez com internet antes de sair.' : 'Mande o link para você mesmo no WhatsApp e toque nele no celular, ainda com internet.'} Quem tiver o link vê o contorno da área.</p><input id="ida-url" readonly hidden aria-label="Link do roteiro">`;
  const base = new URL('campo.html', location.href); base.search = base.hash = ''; $('ida-abrir').href = base.href + '#ida=' + R.id;
  $('ida-link').onclick = async () => { try { const u = base.href + '#r=' + await Campo.paraLink(R); if (u.length > 30000) return idaMsg('O contorno tem cantos demais para caber num link. Use “Baixar em arquivo” e abra o arquivo na página do celular.', true); let ok = false; try { await navigator.clipboard.writeText(u); ok = true; } catch (x) { /* sem permissão: mostra para copiar à mão */ } const i = $('ida-url'); i.value = u; i.hidden = ok; if (!ok) i.select(); idaMsg(ok ? 'Link copiado. Cole no WhatsApp ou no e-mail e abra no celular.' : 'Copie o link abaixo e mande para o celular.'); } catch (x) { idaMsg('Este navegador não consegue montar o link. Use “Baixar em arquivo”.', true); } };
  $('ida-baixar').onclick = () => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(R)], { type: 'application/json' })); a.download = 'roteiro-de-campo-' + (idaArqNome(R.nome)) + '.json'; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 2000); idaMsg('Arquivo baixado. No celular, abra ' + base.host + base.pathname + ' e toque em “Ou abra o arquivo do roteiro”.'); };
  idaMapa(r);
}
const idaArqNome = s => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^\w]+/g, '-').replace(/^-|-$/g, '').slice(0, 40).toLowerCase() || 'area';
function idaMapa(r) {   // pontos do roteiro (vazados) e da última visita (cheios)
  gIda.clearLayers(); const V = r.visitas && r.visitas.length ? r.visitas.at(-1) : null, P = V ? V.pontos : idaRot ? idaRot.pontos : []; if (!P.length) return; gIda.addTo(mapa);
  for (const p of P) { const f = Campo.FICHAS[p.tipo], q = p.medido || p, L_ = V ? Campo.linhas(p, V.modo) : []; if (p.tipo === 'parcela' && !L_.length && !r.fora) continue;   // no município-base a parcela já aparece desenhada
    if (V && p.tipo === 'agua' && p.d.oque === 'nascente') gIda.addLayer(L.circle(q, { radius: 50, color: '#4fc3ff', weight: 2, dashArray: '5 5', fill: false, interactive: false, pmIgnore: true }));
    gIda.addLayer(L.marker(q, { pmIgnore: true, title: p.id + ', ' + f.n, icon: L.divIcon({ className: 'ida-ic' + (V && p.feito ? ' ok' : ''), html: `<b style="background:${f.cor}">${p.id}</b>`, iconSize: [34, 24], iconAnchor: [p.tipo === 'parcela' ? 32 : p.tipo === 'solo' ? 2 : 17, 12] }) }).bindPopup(`<b>${p.id}: ${esc(p.titulo || f.n)}</b><br>${L_.length ? L_.map(([a, b]) => `${esc(a)}: <b>${esc(b)}</b>`).join('<br>') : esc(p.porque)}`, { maxHeight: 260 })); }
}

// ---------- receber ----------
async function idaArquivo(f) {
  if (!f) return; const diz = (t, ruim) => atual ? idaMsg(t, ruim) : $('minhas-msg').textContent = t; diz('Lendo a coleta…');
  try {
    if (f.size > Campo.LIM.zip) throw new Error('o arquivo passa de 250 MB'); const buf = await f.arrayBuffer(), u = new Uint8Array(buf, 0, Math.min(4, buf.byteLength)); let j, Z = null;
    if (u[0] === 0x50 && u[1] === 0x4b) { Z = Campo.unzip(buf); j = Z.get('coleta.json'); if (!j) throw new Error('não achei a coleta dentro do arquivo'); } else j = new Uint8Array(buf);
    try { j = JSON.parse(new TextDecoder().decode(j)); } catch (e) { throw new Error('este arquivo não é uma coleta de campo do Regenera'); }
    if (j && j.tipo === Campo.TIPO_R) throw new Error('este é o roteiro. Abra ele no celular e traga aqui a coleta');
    const c = Campo.limparColeta(j), fotos = []; for (const m of c.fotos) { const b = Z && Z.get(m.arq); if (b && b.length < Campo.LIM.foto && b[0] === 0xff && b[1] === 0xd8) fotos.push({ ...m, blob: new Blob([b], { type: 'image/jpeg' }) }); }
    await idaChegou(c, fotos, c.fotos.length - fotos.length);
  } catch (e) { diz('Não consegui receber: ' + e.message + '.', true); }
}
async function idaPorEndereco(id) {   // veio da página de campo, no mesmo navegador
  const c = await Campo.ler('coletas', id).catch(() => null); if (!c) { maLista('Não achei esta coleta neste navegador. Gere o arquivo no celular e use “Receber coleta do campo”.'); return; }
  const a = maLer().find(x => x.id === c.areaId); if (a && (a.jan === 'prad' ? 'prad' : 'murici') !== JAN) { location.href = location.pathname + (a.jan === 'prad' ? '?janela=prad' : '') + '#coleta=' + encodeURIComponent(id); return; }
  try { await idaChegou(Campo.limparColeta(c), await Campo.fotosDe(id), 0); } catch (e) { maLista('Não consegui abrir a coleta: ' + e.message + '.'); }
}
async function idaChegou(c, fotos, perdidas) {
  let r = atual; const mesma = r && ((r.reg && r.reg.id === c.areaId) || maForma(r.polis.map(p => p.map(a => a.map(([x, y]) => [+x.toFixed(6), +y.toFixed(6)])))) === maForma(c.polis));
  if (!mesma) {   // abre a área da coleta; se ela não está neste navegador, nasce do contorno que veio junto
    const x = maLer().find(a => a.id === c.areaId); let g = null; try { g = x && maLimpar(x); } catch (e) { g = null; }
    if (g && g.jan !== JAN) throw new Error(`a coleta é da área “${g.nome}”, que usa outra janela de dados. Abra essa área e receba o arquivo na aba Campo`);
    if (g) await abrirArea(g.polis, g.nome, '', { guardada: g }); else await abrirArea(c.polis, c.nome, ''); r = atual;
  }
  if (r.reg && !r.reg.guardada) { r.reg.guardada = true; }
  const V = r.visitas = r.visitas || [], nova = Campo.limparColeta(c, true), i = V.findIndex(v => v.id === c.id); let trocas = {};
  if (i >= 0) { const j = Campo.juntar(V[i], nova); trocas = j.trocas; V.splice(i, 1); V.push({ ...j.coleta, aplicada: null }); } else V.push(nova); if (V.length > 12) V.shift();
  const nomeP = Object.fromEntries(c.pontos.map(p => [p.id, p.titulo])), hora = d => { const x = new Date(d); return isNaN(x) ? null : x.toLocaleString('sv-SE').replace(' ', 'T'); }; let nf = 0;
  for (const f of fotos) { try { const k = trocas[f.ponto] || f.ponto; await fotoSalvar({ id: 'campo-' + f.id, nome: `${k} ${nomeP[f.ponto] || ''}${f.leg ? ', ' + f.leg.toLowerCase() : ''}`.trim(), blob: f.blob, mini: f.mini || await reduzir(f.blob, 360), data: hora(f.data), dataFonte: 'hora do celular', lat: f.lat ?? null, lon: f.lng ?? null, posFonte: f.prec != null ? `GPS do celular (±${Math.round(f.prec)} m)` : 'posição do ponto no roteiro', az: f.az ?? null, azFonte: f.azFonte || null, criada: new Date().toISOString(), campo: true }); nf++; } catch (e) { perdidas++; } }
  if (nf) await desenharFotos(); guardarAgora(); maEstado(); 
  idaPend = { r, c: V.at(-1), aviso: `Coleta recebida${nf ? ` com ${nf} foto${nf > 1 ? 's' : ''}` : ''}.${perdidas > 0 ? ` ${perdidas} foto(s) não vieram inteiras: peça o arquivo de novo.` : ''} ` };
  aba('campo'); idaMsg('');
  const k = $('ida-conf'); if (k && k.firstElementChild) k.scrollIntoView({ block: 'start', behavior: 'smooth' });
}

// ---------- conferir: o que estava e o que o campo diz ----------
function idaMudancas(r, c) {
  const s = Campo.resumo(c), out = [], nm = v => v === '' || v == null ? '' : Number(v).toLocaleString('pt-BR'), num = (id, n, v, un = '', p) => { if (v == null || !$(id)) return; const a = $(id).value, pv = p && s.respostas[p]; out.push({ g: 'd', id, v: String(v), n, p: pv && [p, pv], antes: a !== '' ? nm(a) + un : pv && A[p] ? rot(Q.get(p), A[p]) : '', depois: nm(v) + un, igual: a !== '' && +a === +v && (!pv || A[p] === pv) }); };
  const A = PRAD_AREA.a, Q = new Map(PERGUNTAS.flatMap(([, q]) => q).map(q => [q[0], q])), rot = (q, v) => (q[2].find(o => o[0] === v) || [])[1];
  num('c-reg', 'Regenerantes nativos por hectare', s.reg, '', 'p_reg'); num('c-esp', 'Espécies nativas regenerantes', s.esp); num('c-inv', 'Capim e outras invasoras', s.inv, '%', 'p_inv'); num('c-cob', 'Chão coberto por nativas', s.cob, '%');
  if (s.respostas.p_solo && $('c-solo') && rot(Q.get('p_solo'), s.respostas.p_solo)) { const o = v => [...$('c-solo').options].find(x => x.value === v), a = $('c-solo').value; out.push({ g: 'd', id: 'c-solo', v: s.respostas.p_solo, n: 'Solo', p: ['p_solo', s.respostas.p_solo], antes: a ? o(a).textContent : A.p_solo ? rot(Q.get('p_solo'), A.p_solo) : '', depois: o(s.respostas.p_solo).textContent, igual: a === s.respostas.p_solo && A.p_solo === a }); }
  for (const [id, v] of Object.entries(s.respostas)) { const q = Q.get(id); if (!q || !rot(q, v) || out.some(x => x.p && x.p[0] === id)) continue;   // já está na linha do número medido
    out.push({ g: 'p', id, v, n: q[1], antes: A[id] ? rot(q, A[id]) || '' : '', depois: rot(q, v), igual: A[id] === v }); }
  const nomes = { amea_gado: 'gado', amea_fogo: 'fogo', amea_formiga: 'formigas', amea_capim: 'capim invasor', amea_erosao: 'erosão' }; for (const [id, v] of Object.entries(s.ameacas)) if (v) { const t = !!(PRAD_AREA.f && PRAD_AREA.f[id]); out.push({ g: 'a', id, v: true, n: 'Ameaça à recuperação: ' + nomes[id], antes: t ? 'marcada' : '', depois: 'marcada', igual: t }); }
  return out;
}
function idaConferir(r) {
  const el = $('ida-conf'); if (!el || !idaPend) return; const c = idaPend.c, X = idaMudancas(r, c), novo = X.filter(x => !x.igual), n = c.pontos.filter(p => p.feito || Object.keys(p.d).length).length, np = c.pontos.filter(p => p.tipo === 'parcela' && Object.keys(p.d).length).length;
  el.innerHTML = `<div class="ida-cx"><h2>Confira antes de usar</h2><p class="sub">${esc(idaPend.aviso || '')}Visita de ${new Date(c.inicio).toLocaleDateString('pt-BR')}${c.quem ? ', por ' + esc(c.quem) : ''}: ${n} de ${c.pontos.length} pontos preenchidos.</p>
    ${novo.length ? `<table class="ida-t"><tr><th>O que muda</th><th>Estava</th><th>Campo</th></tr>${novo.map((x, i) => `<tr><td><label class="chk"><input type="checkbox" data-m="${i}" checked> <span>${esc(x.n)}</span></label></td><td>${esc(x.antes) || '<span class="fonte">vazio</span>'}</td><td><b>${esc(x.depois)}</b></td></tr>`).join('')}</table>` : '<p class="sub">Nenhum valor do diagnóstico muda com esta coleta.</p>'}
    ${np ? `<p class="fonte">As fichas de ${np} parcela${np > 1 ? 's' : ''} também entram ${r.fora ? 'no PRAD' : 'na tabela de parcelas, abaixo'}.</p>` : ''}
    <div class="botoes"><button type="button" class="forte" id="ida-aplicar">Usar no projeto</button><button type="button" id="ida-depois">Agora não</button></div></div>`;
  $('ida-depois').onclick = () => { idaPend = null; el.innerHTML = ''; idaMsg('A coleta ficou guardada com a área. Para usar, toque em “Usar no projeto” na lista de visitas.'); idaVisitas(r); };
  $('ida-aplicar').onclick = async e => { e.currentTarget.disabled = true; const esc_ = novo.filter((x, i) => el.querySelector(`[data-m="${i}"]`).checked); for (let t = 0; t < 60 && !r.fora && !(r.classes && r.projeto) && atual === r; t++) await new Promise(ok => setTimeout(ok, 300)); if (atual === r) idaAplicar(r, c, esc_); };
}
function idaMetodos(r) { if (r.fora) return { 'na área': regraMetodo(r, 5, respostasMetodo(r), PRAD_AREA.f || {}).m }; return r.projeto ? Object.fromEntries(Object.keys(r.classes || {}).map(k => ['em ' + CLASSES[k].n.toLowerCase(), r.projeto.zonas[k]])) : {}; }
function idaAplicar(r, c, X) {
  const antes = idaMetodos(r), pot = r.fora ? null : criterios(r).geral, par = c.pontos.filter(p => p.tipo === 'parcela' && Object.keys(p.d).length);
  if (par.length) {   // as parcelas da coleta mandam: são elas que têm dado
    const cb = c.modo === 'cbrn', dados = {}; r.campoModo = cb ? 'cbrn' : undefined; if (!cb) { NIVEIS[0].w = c.parcela.w; NIVEIS[0].l = c.parcela.l; }
    for (const p of par) { const d = p.d, o = {}; for (const k of cb ? ['cob', 'reg'] : ['r3', 'r2', 'inv']) if (Number.isFinite(d[k])) o[k] = d[k]; if (!cb && d.especies) o.esp = d.especies.length; dados[p.id] = o; }
    const P = c.pontos.filter(p => p.tipo === 'parcela').slice(0, 60).map(p => { const q = p.medido && Campo.ate(p, p.medido).m > 15 + (p.medido.prec || 0) ? p.medido : p, m = L.CRS.EPSG3857.project(L.latLng(q.lat, q.lng)); let elev = 0; if (!r.fora) { const [a, b] = mercParaPx(m.x, m.y); elev = (camada.elev[b * N + a] || 0) * 2; } return { id: p.id, lat: q.lat, lng: q.lng, cx: m.x, cy: m.y, classe: p.classe || 0, elev }; });
    r.campo = { n: P.length, parcelas: P, dados }; const s = Campo.resumo(c); if (s.esp) r.campo.riq = s.esp;
  }
  for (const x of X.filter(x => x.g === 'd')) $(x.id).value = x.v;
  if (X.some(x => x.g === 'd')) $('det-campo').open = true;
  for (const [id, v] of X.flatMap(x => x.g === 'p' ? [[x.id, x.v]] : x.p ? [x.p] : [])) { PRAD_AREA.a[id] = v; if ($(id)) $(id).value = v; }
  const T = X.filter(x => x.g === 'a'); if (T.length) { if (!PRAD_AREA.f) { const u = pradUltimo(); PRAD_AREA.f = Object.fromEntries(MA_TECNICO.filter(k => u[k]).map(k => [k, u[k]])); } T.forEach(x => { PRAD_AREA.f[x.id] = true; const q = $('q-' + x.id.slice(5)); if (q) q.value = 's'; }); }
  c.aplicada = new Date().toISOString(); idaPend = null;
  if (!r.fora) { mostrarDiag(); if (r.projeto && $('q-gado')) sugerir(r); sincronizarProjeto(r); } else protDiag(r);
  const guardou = guardarAgora(), dep = idaMetodos(r), muda = Object.keys(dep).filter(k => antes[k] !== dep[k]), pot2 = r.fora ? null : criterios(r).geral;
  aba('campo'); const el = $('ida-conf'); if (el) el.innerHTML = `<div class="nota"><b>Pronto, a coleta está no projeto.</b> ${pot2 && pot !== pot2 ? `O potencial de regeneração passou de ${CL[pot] ? CL[pot].toLowerCase() : 'indefinido'} para <b>${CL[pot2].toLowerCase()}</b>. ` : ''}${muda.length ? `O método mudou: ${muda.map(k => `${esc(k)}, de ${esc((METODOS[antes[k]] || {}).n || '–')} para <b>${esc(METODOS[dep[k]].n)}</b>`).join('; ')}.` : 'O método recomendado não mudou.'} O PRAD agora traz a seção “Vistoria de campo”.</div>`;
  idaMsg(guardou ? '' : 'A coleta entrou, mas não consegui guardar neste navegador: ' + (maAvisoErro || 'sem espaço') + ' Baixe o PRAD antes de sair.', !guardou);
}

// ---------- resultado das visitas ----------
const idaVal = (q, d = 0) => q.toLocaleString('pt-BR', { maximumFractionDigits: d });
function idaTabela(c) {   // [[item, valor]] da visita, usada na aba Campo e no PRAD
  const s = Campo.resumo(c), L_ = [['Pontos preenchidos', `${s.feitos} de ${s.total}`]], S = s.solo, r = (k, v) => Campo.rotulo('solo', k, v);
  if (s.reg !== null) L_.push(['Regenerantes nativos', `${idaVal(s.reg)} por hectare, média de ${s.nPar} parcela${s.nPar > 1 ? 's' : ''}`]); if (s.esp) L_.push(['Espécies nativas reconhecidas nas parcelas', String(s.esp)]);
  if (s.inv !== null) L_.push(['Capim e outras invasoras', s.inv + '%' + (s.invFonte ? ', pela caminhada' : ', média das parcelas')]); if (s.passos) L_.push(['Caminhada da ponta da bota', `${s.passos} passos: nativa ${s.pc.n}%, invasora ${s.pc.i}%, palha ${s.pc.p}%, solo exposto ${s.pc.e}%`]);
  if (S) { const t = [S.tex && 'textura ' + r('tex', S.tex), S.prof && r('prof', S.prof), S.dren && r('dren', S.dren)].filter(Boolean).join('; '); if (t) L_.push([`Solo (${S.n} ponto${S.n > 1 ? 's' : ''}, o mais comum)`, t]); if (S.dres) L_.push(['Estrutura do solo (DRES)', `${idaVal(S.dres, 1)} de 6, ${Campo.dresNome(S.dres)}, ${S.nDres} ponto${S.nDres > 1 ? 's' : ''}${S.foraDoPonto ? `; ${S.foraDoPonto} com solo seco ou molhado demais, nota menos confiável` : ''}`]); if (S.lab) L_.push(['Amostras para o laboratório', `${S.lab} ponto${S.lab > 1 ? 's' : ''}`]); }
  for (const p of c.pontos.filter(p => p.tipo === 'agua' && p.d.oque)) { const f = Campo.faixaAPP(p.d); L_.push([`Água em ${p.id}`, `${Campo.rotulo('agua', 'oque', p.d.oque)}. ${f ? f.t : ''}`]); }
  if (s.erosao) L_.push(['Erosão, a mais grave', Campo.rotulo('erosao', 'tipo', s.erosao)]);
  if (s.sat) L_.push(['Acerto do satélite', `${s.sat.ok} de ${s.sat.n} pontos (${Math.round(s.sat.ok / s.sat.n * 100)}%)`]); return L_;
}
const idaErros = c => c.pontos.filter(p => p.d.real && p.classe && +p.d.real !== p.classe);
function idaVisitas(r) {
  const el = $('ida-vis'); if (!el) return; const V = [...(r.visitas || [])].reverse(); if (!V.length) { el.innerHTML = ''; return; }
  el.innerHTML = `<h2>Visitas a campo</h2>${V.map((c, i) => { const E = idaErros(c); return `<details class="ida-v"${i ? '' : ' open'}><summary>${new Date(c.inicio).toLocaleDateString('pt-BR')}${c.quem ? ', ' + esc(c.quem) : ''}${c.aplicada ? '' : ' (ainda fora do projeto)'}</summary><table class="ida-t">${idaTabela(c).map(([a, b]) => `<tr><td>${esc(a)}</td><td><b>${esc(b)}</b></td></tr>`).join('')}</table>
    ${E.length ? `<p class="nota">O satélite errou em ${E.map(p => `<b>${p.id}</b> (leu ${esc(Campo.CLASSES[p.classe])}, é ${esc(Campo.CLASSES[p.d.real])})`).join('; ')}. As classes do mapa não mudam sozinhas: na aba Projeto, troque à mão o método dessa parte se for o caso.</p>` : ''}
    ${c.aplicada || (idaPend && idaPend.c === c) ? '' : `<div class="botoes"><button type="button" data-usar="${esc(c.id)}">Usar no projeto</button></div>`}</details>`; }).join('')}<p class="fonte">${esc(Campo.FONTES)} O DRES foi feito para solo agrícola: aqui serve para comparar pontos e visitas da mesma área.</p>`;
  el.querySelectorAll('[data-usar]').forEach(b => b.onclick = () => { idaPend = { r, c: r.visitas.find(v => v.id === b.dataset.usar) }; idaConferir(r); idaVisitas(r); $('ida-conf').scrollIntoView({ block: 'start', behavior: 'smooth' }); });
}

// ---------- PRAD ----------
const idaEspecies = r => { const m = new Map(); for (const v of r.visitas || []) for (const p of v.pontos) for (const e of p.d.especies || []) { const k = Campo.chave(e.ci || e.nome), o = m.get(k) || { nome: e.nome, ci: e.ci, n: 0, onde: new Set() }; o.n += e.n; o.onde.add(p.id); m.set(k, o); } return [...m.values()].sort((a, b) => b.n - a.n); };
function vistoriaPRAD(r, Qd, gms) {   // seção "Vistoria de campo": a visita mais recente que entrou no projeto
  const c = [...(r.visitas || [])].reverse().find(v => v.aplicada); if (!c) return '';
  const P = c.pontos.filter(p => Object.keys(p.d).length), E = idaEspecies({ visitas: [c] }), coord = p => { const q = p.medido || p; return `${gms(q.lat, 'lat')}<br>${gms(q.lng, 'lon')}`; }, er = idaErros(c), s = Campo.resumo(c);
  return `<h3>Vistoria de campo</h3><p>Visita iniciada em ${new Date(c.inicio).toLocaleDateString('pt-BR')}${c.quem ? ', por ' + esc(c.quem) : ''}, com fichas preenchidas no local e posição por GPS de celular (precisão típica de alguns metros).</p>
  ${Qd('Resumo da vistoria de campo')}<table><tr><th>Item</th><th>Resultado</th></tr>${idaTabela(c).map(([a, b]) => `<tr><td>${esc(a)}</td><td>${esc(b)}</td></tr>`).join('')}</table>
  ${P.length ? `${Qd('Fichas da vistoria, ponto a ponto')}<table><tr><th>Ponto</th><th>Coordenadas</th><th>O que foi observado</th></tr>${P.map(p => `<tr><td>${p.id}<br>${esc(Campo.FICHAS[p.tipo].s)}</td><td>${coord(p)}</td><td>${Campo.linhas(p, c.modo).filter(([q]) => !/^Espécies nativas/.test(q)).map(([q, v]) => `${esc(q.replace(/\?$/, ''))}: ${esc(v)}`).join('<br>') || 'só fotos'}</td></tr>`).join('')}</table>` : ''}
  ${E.length ? `${Qd('Espécies nativas reconhecidas em campo')}<table><tr><th>Espécie</th><th>Nome popular</th><th>Indivíduos anotados</th><th>Pontos</th></tr>${E.map(e => `<tr><td>${e.ci ? `<i>${esc(e.ci)}</i>` : 'a identificar'}</td><td>${esc(e.nome || '–')}</td><td>${e.n}</td><td>${[...e.onde].join(', ')}</td></tr>`).join('')}</table>` : ''}
  ${s.sat ? `<p>A leitura do satélite bateu com o campo em ${s.sat.ok} de ${s.sat.n} pontos conferidos.${er.length ? ` Diferenças: ${er.map(p => `${p.id}, lido como ${esc(Campo.CLASSES[p.classe])} e visto como ${esc(Campo.CLASSES[p.d.real])}`).join('; ')}.` : ''}</p>` : ''}
  <p class="fonte">Métodos: ${esc(Campo.FONTES)}</p>`;
}
function soloVistoria(r) {   // frase para a linha "Solo e subsolo"
  const c = [...(r.visitas || [])].reverse().find(v => v.aplicada), S = c && Campo.resumo(c).solo; if (!S) return '';
  const t = [S.tex && 'textura ' + Campo.rotulo('solo', 'tex', S.tex), S.prof && 'perfil ' + Campo.rotulo('solo', 'prof', S.prof), S.dren && 'drenagem: ' + Campo.rotulo('solo', 'dren', S.dren), S.dres && `estrutura ${Campo.dresNome(S.dres)} (DRES ${idaVal(S.dres, 1)} de 6)`].filter(Boolean).join('; ');
  return t ? `Vistoria em ${S.n} ponto${S.n > 1 ? 's' : ''}: ${esc(t)}. Fertilidade: conforme análise de laboratório${S.lab ? ' das amostras coletadas' : ', a fazer'}.` : '';
}
