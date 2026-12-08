// Fotos georreferenciadas da área: do celular (câmera) ou do computador (arquivo com GPS no EXIF).
// Guarda coordenada, azimute (direção da foto) e data. Tudo fica só neste navegador (IndexedDB): nada sobe para servidor.
// No mapa: ponto com cone na direção da foto; clique mostra a foto e a data.
const FOTO_DB = 'geohorus-fotos', FOTO_ST = 'fotos';
let FOTO_CAMADA = null, FOTO_PEND = null, FOTO_RUMO = null, FOTO_URLS = {}, FOTO_CLIQUE = null;

// ---------- EXIF (JPEG): GPS, direção e data ----------
function lerExif(buf) {
  const dv = new DataView(buf); if (dv.byteLength < 4 || dv.getUint16(0) !== 0xFFD8) return {};
  let o = 2;
  while (o + 4 < dv.byteLength) {
    const m = dv.getUint16(o), len = dv.getUint16(o + 2);
    if (m === 0xFFE1 && dv.getUint32(o + 4) === 0x45786966) return tiff(dv, o + 10);
    if ((m & 0xFF00) !== 0xFF00 || m === 0xFFDA) break;
    o += 2 + len;
  }
  return {};
}
function tiff(dv, t) {
  const le = dv.getUint16(t) === 0x4949, u16 = p => dv.getUint16(p, le), u32 = p => dv.getUint32(p, le);
  const tam = { 1: 1, 2: 1, 3: 2, 4: 4, 5: 8, 7: 1, 9: 4, 10: 8 };
  function ifd(p) {
    const out = {}; if (p < 0 || p + 2 > dv.byteLength) return out;
    const n = u16(p);
    for (let i = 0; i < n; i++) {
      const e = p + 2 + i * 12; if (e + 12 > dv.byteLength) break;
      const tag = u16(e), tipo = u16(e + 2), cnt = u32(e + 4), sz = (tam[tipo] || 1) * cnt, vp = sz > 4 ? t + u32(e + 8) : e + 8;
      if (vp + sz > dv.byteLength) continue;
      let v;
      if (tipo === 2) { v = ''; for (let k = 0; k < cnt; k++) { const c = dv.getUint8(vp + k); if (!c) break; v += String.fromCharCode(c); } }
      else if (tipo === 5 || tipo === 10) { v = []; for (let k = 0; k < cnt; k++) { const a = tipo === 5 ? u32(vp + k * 8) : dv.getInt32(vp + k * 8, le), b = tipo === 5 ? u32(vp + k * 8 + 4) : dv.getInt32(vp + k * 8 + 4, le); v.push(b ? a / b : 0); } if (cnt === 1) v = v[0]; }
      else if (tipo === 3) v = cnt === 1 ? u16(vp) : null;
      else if (tipo === 4 || tipo === 9) v = cnt === 1 ? u32(vp) : null;
      else if (tipo === 1 || tipo === 7) v = cnt === 1 ? dv.getUint8(vp) : null;
      out[tag] = v;
    }
    return out;
  }
  const z = ifd(t + u32(t + 4)), ex = z[0x8769] ? ifd(t + z[0x8769]) : {}, g = z[0x8825] ? ifd(t + z[0x8825]) : {};
  const r = {};
  const gms = a => Array.isArray(a) && a.length === 3 ? a[0] + a[1] / 60 + a[2] / 3600 : null;
  const la = gms(g[2]), lo = gms(g[4]);
  if (la != null && lo != null && (la || lo)) { r.lat = (g[1] === 'S' ? -1 : 1) * la; r.lon = (g[3] === 'W' ? -1 : 1) * lo; }
  if (typeof g[0x11] === 'number') { r.az = (g[0x11] % 360 + 360) % 360; r.azRef = g[0x10] === 'M' ? 'magnético' : 'verdadeiro'; }
  const d = ex[0x9003] || ex[0x9004] || z[0x132];
  if (d && /^\d{4}:\d{2}:\d{2} \d{2}:\d{2}/.test(d)) r.data = d.replace(/^(\d{4}):(\d{2}):(\d{2}) /, '$1-$2-$3T');
  else if (g[0x1D] && Array.isArray(g[7])) r.data = g[0x1D].replace(/:/g, '-') + 'T' + g[7].map(x => String(Math.floor(x)).padStart(2, '0')).join(':');
  return r;
}

// ---------- banco local ----------
function fotoDB() {
  return new Promise((ok, erro) => { const q = indexedDB.open(FOTO_DB, 1); q.onupgradeneeded = () => q.result.createObjectStore(FOTO_ST, { keyPath: 'id' }); q.onsuccess = () => ok(q.result); q.onerror = () => erro(q.error); });
}
async function fotoTx(modo, fn) { const db = await fotoDB(); return new Promise((ok, erro) => { const tx = db.transaction(FOTO_ST, modo), st = tx.objectStore(FOTO_ST), r = fn(st); tx.oncomplete = () => ok(r && r.result); tx.onerror = () => erro(tx.error); }); }
const fotosTodas = () => fotoTx('readonly', st => st.getAll());
const fotoSalvar = f => fotoTx('readwrite', st => st.put(f));
const fotoApagar = id => fotoTx('readwrite', st => st.delete(id));

// reduz para no máximo 2048 px (a orientação do EXIF é aplicada pelo navegador) e gera miniatura
async function reduzir(arq, lado) {
  const bm = await createImageBitmap(arq), k = Math.min(1, lado / Math.max(bm.width, bm.height)), c = document.createElement('canvas');
  c.width = Math.round(bm.width * k); c.height = Math.round(bm.height * k); c.getContext('2d').drawImage(bm, 0, 0, c.width, c.height); bm.close && bm.close();
  return new Promise(ok => c.toBlob(ok, 'image/jpeg', lado > 500 ? 0.85 : 0.75));
}

// ---------- bússola do aparelho ----------
function rumoDeOrientacao(e) {
  if (typeof e.webkitCompassHeading === 'number') return e.webkitCompassHeading;   // iOS
  if (!e.absolute || e.alpha == null) return null;
  const r = Math.PI / 180, a = e.alpha * r, b = (e.beta || 0) * r, g = (e.gamma || 0) * r;
  const leste = -(Math.cos(g) * Math.sin(a) * Math.sin(b) + Math.cos(a) * Math.sin(g)), norte = -(Math.sin(a) * Math.sin(g) - Math.cos(a) * Math.cos(g) * Math.sin(b));
  return (Math.atan2(leste, norte) / r + 360) % 360;   // direção para onde a câmera de trás aponta
}
const ouvirRumo = e => { const h = rumoDeOrientacao(e); if (h != null) { FOTO_RUMO = h; const el = $('ft-rumo-vivo'); if (el) el.textContent = Math.round(h) + '° ' + rumoTxt(h); } };
async function ligarBussola() {
  try { if (window.DeviceOrientationEvent && typeof DeviceOrientationEvent.requestPermission === 'function') await DeviceOrientationEvent.requestPermission(); } catch (e) { }
  addEventListener('deviceorientationabsolute', ouvirRumo); addEventListener('deviceorientation', ouvirRumo);
}
const rumoTxt = h => ['N', 'NE', 'L', 'SE', 'S', 'SO', 'O', 'NO'][Math.round(h / 45) % 8];
const posicaoAparelho = () => new Promise(ok => { if (!navigator.geolocation) return ok(null); navigator.geolocation.getCurrentPosition(p => ok({ lat: p.coords.latitude, lon: p.coords.longitude, prec: p.coords.accuracy }), () => ok(null), { enableHighAccuracy: true, timeout: 15000, maximumAge: 5000 }); });

// ---------- entrada das fotos ----------
async function receberFotos(arqs, daCamera) {
  const msg = $('ft-msg'); let n = 0, semGPS = [];
  const aqui = daCamera ? posicaoAparelho() : null;
  for (const arq of arqs) {
    if (!/^image\//.test(arq.type) && !/\.(jpe?g|png|heic|webp)$/i.test(arq.name)) continue;
    msg.textContent = `Lendo ${arq.name}…`;
    let ex = {}; try { ex = lerExif(await arq.slice(0, 256 * 1024).arrayBuffer()); } catch (e) { }
    let blob, mini; try { blob = await reduzir(arq, 2048); mini = await reduzir(arq, 360); } catch (e) { msg.textContent = `Não consegui abrir ${arq.name} (formato não suportado por este navegador; tente JPEG).`; continue; }
    const f = { id: Date.now().toString(36) + Math.random().toString(36).slice(2, 7), nome: arq.name, blob, mini, data: ex.data || null, dataFonte: ex.data ? 'EXIF da foto' : null, lat: ex.lat ?? null, lon: ex.lon ?? null, posFonte: ex.lat != null ? 'GPS da foto (EXIF)' : null, az: ex.az ?? null, azFonte: ex.az != null ? `EXIF da foto (norte ${ex.azRef})` : null, criada: new Date().toISOString() };
    if (daCamera) {
      if (!f.data) { f.data = new Date(arq.lastModified || Date.now()).toISOString().slice(0, 19); f.dataFonte = 'hora do aparelho'; }
      if (f.lat == null) { const p = await aqui; if (p) { f.lat = p.lat; f.lon = p.lon; f.posFonte = `GPS do aparelho (±${Math.round(p.prec)} m)`; } }
      if (f.az == null && FOTO_RUMO != null) { f.az = FOTO_RUMO; f.azFonte = 'bússola do aparelho (norte magnético, aproximado)'; }
    } else if (!f.data && arq.lastModified) { f.data = new Date(arq.lastModified).toISOString().slice(0, 19); f.dataFonte = 'data do arquivo (sem EXIF)'; }
    await fotoSalvar(f); n++;
    if (f.lat == null) semGPS.push(f);
  }
  await desenharFotos();
  if (semGPS.length) { FOTO_PEND = semGPS; msg.textContent = `${semGPS.length} foto(s) sem localização: feche esta janela e clique no mapa onde ${semGPS.length > 1 ? 'a primeira foi tirada' : 'ela foi tirada'}.`; $('ft-marcar').hidden = false; }
  else { msg.textContent = n ? `${n} foto(s) no mapa.` : 'Nenhuma foto lida.'; }
  listarFotos();
}

function marcarNoMapa() {
  const mapa = window.regeneracao.mapa; $('dlg-fotos').close();
  const prox = () => {
    if (!FOTO_PEND || !FOTO_PEND.length) { mapa.getContainer().style.cursor = ''; FOTO_PEND = null; return; }
    mapa.getContainer().style.cursor = 'crosshair'; avisoFoto(`Clique no mapa onde foi tirada a foto “${FOTO_PEND[0].nome}”. Esc para cancelar.`);
    FOTO_CLIQUE = async e => { FOTO_CLIQUE = null; const f = FOTO_PEND.shift(); f.lat = e.latlng.lat; f.lon = e.latlng.lng; f.posFonte = 'marcada no mapa'; await fotoSalvar(f); await desenharFotos(); prox(); if (!FOTO_PEND) avisoFoto(''); };
    mapa.once('click', FOTO_CLIQUE);
  };
  prox();
}
function avisoFoto(t) { let el = $('ft-aviso'); if (!el) { el = document.createElement('div'); el.id = 'ft-aviso'; el.className = 'ft-aviso'; document.body.appendChild(el); } el.textContent = t; el.hidden = !t; }
addEventListener('keydown', e => { if (e.key === 'Escape' && FOTO_PEND) { FOTO_PEND = null; if (FOTO_CLIQUE) window.regeneracao.mapa.off('click', FOTO_CLIQUE); FOTO_CLIQUE = null; window.regeneracao.mapa.getContainer().style.cursor = ''; avisoFoto(''); } });

// ---------- mapa ----------
function iconeFoto(az) {
  const cone = az == null ? '' : `<path d="M22 22 L${22 + 20 * Math.sin((az - 25) * Math.PI / 180)} ${22 - 20 * Math.cos((az - 25) * Math.PI / 180)} A20 20 0 0 1 ${22 + 20 * Math.sin((az + 25) * Math.PI / 180)} ${22 - 20 * Math.cos((az + 25) * Math.PI / 180)} Z" fill="#ffb300" fill-opacity=".55" stroke="#ff8f00" stroke-width="1"/>`;
  return L.divIcon({ className: 'ft-ic', iconSize: [44, 44], iconAnchor: [22, 22], popupAnchor: [0, -10], html: `<svg width="44" height="44" viewBox="0 0 44 44">${cone}<circle cx="22" cy="22" r="6" fill="#ff8f00" stroke="#fff" stroke-width="2"/></svg>` });
}
const fmtDataHora = d => { if (!d) return 'sem data'; const [a, h] = d.split('T'); return a.split('-').reverse().join('/') + (h ? ' ' + h.slice(0, 5) : ''); };
const fmtCoord = (la, lo) => `${Math.abs(la).toFixed(6)}° ${la < 0 ? 'S' : 'N'}, ${Math.abs(lo).toFixed(6)}° ${lo < 0 ? 'O' : 'L'}`;
function urlDe(f, k = 'blob') { const id = f.id + k; if (!FOTO_URLS[id]) FOTO_URLS[id] = URL.createObjectURL(f[k]); return FOTO_URLS[id]; }

async function desenharFotos() {
  const mapa = window.regeneracao && window.regeneracao.mapa; if (!mapa) return;
  const fs = (await fotosTodas().catch(() => [])).filter(f => f.lat != null);
  if (!FOTO_CAMADA) { FOTO_CAMADA = L.layerGroup().addTo(mapa); const c = window.regeneracao.ctl && window.regeneracao.ctl(); if (c && c.addOverlay) c.addOverlay(FOTO_CAMADA, 'Fotos da área (deste navegador)'); }
  FOTO_CAMADA.clearLayers();
  fs.forEach(f => {
    const m = L.marker([f.lat, f.lon], { icon: iconeFoto(f.az), draggable: true, pmIgnore: true, title: f.nome });
    m.bindPopup(() => popupFoto(f), { maxWidth: 320, minWidth: 240 });
    m.on('dragend', async () => { const p = m.getLatLng(); f.lat = p.lat; f.lon = p.lng; f.posFonte = 'ajustada no mapa'; await fotoSalvar(f); });
    m.on('popupopen', e => ligarPopup(e.popup.getElement(), f, m));
    m.addTo(FOTO_CAMADA);
  });
  const b = $('ft-bt'); if (b) b.dataset.n = fs.length || '';
}
function popupFoto(f) {
  return `<div class="ft-pop"><a href="${urlDe(f)}" target="_blank" rel="noopener"><img src="${urlDe(f)}" alt="${esc(f.nome)}"></a>
    <b>${fmtDataHora(f.data)}</b>${f.dataFonte ? ` <small>(${esc(f.dataFonte)})</small>` : ''}<br>
    <small>${fmtCoord(f.lat, f.lon)} · ${esc(f.posFonte || '')}</small><br>
    <small>Azimute: ${f.az == null ? 'não informado' : Math.round(f.az) + '° (' + rumoTxt(f.az) + ')'}${f.azFonte ? ' · ' + esc(f.azFonte) : ''}</small>
    <div class="ft-ed"><label>Azimute <input type="number" min="0" max="359" step="1" class="ft-az" value="${f.az == null ? '' : Math.round(f.az)}"></label><button class="ft-azb">ok</button>${FOTO_RUMO != null ? '<button class="ft-agora">usar bússola agora</button>' : ''}</div>
    <div class="ft-ed"><button class="ft-del">Apagar foto</button></div></div>`;
}
function ligarPopup(el, f, m) {
  if (!el) return;
  const salvar = async (az, fonte) => { f.az = az; f.azFonte = fonte; await fotoSalvar(f); m.setIcon(iconeFoto(f.az)); m.setPopupContent(popupFoto(f)); setTimeout(() => ligarPopup(m.getPopup().getElement(), f, m)); };
  const az = el.querySelector('.ft-az'), b = el.querySelector('.ft-azb'), ag = el.querySelector('.ft-agora'), del = el.querySelector('.ft-del');
  if (b) b.onclick = () => { const v = parseFloat(az.value); if (Number.isFinite(v)) salvar(((v % 360) + 360) % 360, 'informado pelo usuário'); };
  if (ag) ag.onclick = () => salvar(FOTO_RUMO, 'bússola do aparelho (norte magnético, aproximado)');
  if (del) del.onclick = async () => { if (del.dataset.ok) { await fotoApagar(f.id); m.closePopup(); await desenharFotos(); listarFotos(); } else { del.dataset.ok = 1; del.textContent = 'Confirmar: apagar deste navegador'; } };
}
async function listarFotos() {
  const el = $('ft-lista'); if (!el) return;
  const fs = (await fotosTodas().catch(() => [])).sort((a, b) => String(b.data).localeCompare(String(a.data)));
  el.innerHTML = fs.length ? fs.map(f => `<button class="ft-it" data-id="${f.id}"><img src="${urlDe(f, 'mini')}" alt=""><span>${fmtDataHora(f.data)}<br><small>${f.lat == null ? 'sem local' : f.az == null ? 'sem azimute' : Math.round(f.az) + '° ' + rumoTxt(f.az)}</small></span></button>`).join('') : '<p class="fonte">Nenhuma foto ainda.</p>';
  el.querySelectorAll('.ft-it').forEach(b => b.onclick = () => { const f = fs.find(x => x.id === b.dataset.id); if (!f || f.lat == null) return; $('dlg-fotos').close(); const mapa = window.regeneracao.mapa; mapa.setView([f.lat, f.lon], Math.max(mapa.getZoom(), 17)); FOTO_CAMADA.eachLayer(l => { const p = l.getLatLng(); if (Math.abs(p.lat - f.lat) < 1e-9 && Math.abs(p.lng - f.lon) < 1e-9) l.openPopup(); }); });
}
async function baixarFotosGeo() {
  const fs = (await fotosTodas()).filter(f => f.lat != null);
  const g = { type: 'FeatureCollection', features: fs.map(f => ({ type: 'Feature', geometry: { type: 'Point', coordinates: [+f.lon.toFixed(7), +f.lat.toFixed(7)] }, properties: { arquivo: f.nome, data: f.data, data_fonte: f.dataFonte, azimute: f.az == null ? null : Math.round(f.az), azimute_fonte: f.azFonte, posicao_fonte: f.posFonte } })) };
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(g, null, 1)], { type: 'application/geo+json' })); a.download = 'fotos-da-area.geojson'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}

// fotos dentro da área (ou a até 100 m dela), para o PRAD: imagem em data URL
async function fotosDaArea(r, folga = 100) {
  const fs = (await fotosTodas().catch(() => [])).filter(f => f.lat != null), out = [];
  const anel = r.polis.flatMap(p => p[0]); if (!anel.length) return out;
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity; anel.forEach(([x, y]) => { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); });
  const dla = folga / 111320, dlo = folga / (111320 * Math.cos((y0 + y1) / 2 * Math.PI / 180));
  for (const f of fs) {
    if (f.lon < x0 - dlo || f.lon > x1 + dlo || f.lat < y0 - dla || f.lat > y1 + dla) continue;
    const url = await new Promise(ok => { const fr = new FileReader(); fr.onload = () => ok(fr.result); fr.readAsDataURL(f.blob); });
    out.push({ ...f, url });
  }
  return out.sort((a, b) => String(a.data).localeCompare(String(b.data)));
}

// ---------- interface ----------
function iniciarFotos() {
  const mapa = window.regeneracao && window.regeneracao.mapa;
  if (!mapa) { setTimeout(iniciarFotos, 300); return; }
  const C = L.Control.extend({ options: { position: 'topright' }, onAdd() { const b = L.DomUtil.create('button', 'ft-bt'); b.id = 'ft-bt'; b.type = 'button'; b.title = 'Fotos da área'; b.setAttribute('aria-label', 'Fotos da área'); b.innerHTML = '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path fill="currentColor" d="M9 4 7.2 6H4a2 2 0 0 0-2 2v10a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-3.2L15 4H9Zm3 4.5a4.5 4.5 0 1 1 0 9 4.5 4.5 0 0 1 0-9Zm0 2a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5Z"/></svg>'; L.DomEvent.disableClickPropagation(b); b.onclick = abrirFotos; return b; } });
  new C().addTo(mapa);
  const d = document.createElement('dialog'); d.id = 'dlg-fotos'; d.setAttribute('aria-labelledby', 'ft-h');
  d.innerHTML = `<h1 id="ft-h">Fotos da área</h1>
    <p class="sub">Cada foto entra no mapa com coordenada, azimute (para onde a câmera apontava) e data. Clique no ponto para ver a foto. As fotos ficam só neste navegador.</p>
    <div class="botoes">
      <label class="bt forte">Tirar foto agora<input type="file" id="ft-cam" accept="image/*" capture="environment" hidden></label>
      <label class="bt">Enviar fotos do computador<input type="file" id="ft-arq" accept="image/jpeg,image/*" multiple hidden></label>
    </div>
    <p class="fonte">No celular, a foto usa o GPS do aparelho e a bússola (direção em que você aponta o celular ao tocar no botão; dá para corrigir depois). Do computador, use fotos que tenham GPS no EXIF, como as do celular ou do drone; a direção sai do EXIF quando a câmera grava. Foto sem GPS: você marca o ponto no mapa.</p>
    <p class="sub" id="ft-vivo-l" hidden>Bússola: <b id="ft-rumo-vivo">–</b></p>
    <p class="sub" id="ft-msg" role="status"></p>
    <div class="botoes"><button id="ft-marcar" hidden>Marcar no mapa</button></div>
    <div id="ft-lista" class="ft-lista"></div>
    <div class="botoes"><button id="ft-geo">Baixar pontos (GeoJSON)</button><button id="ft-fechar">Fechar</button></div>`;
  document.body.appendChild(d);
  $('ft-cam').onchange = e => { receberFotos([...e.target.files], true); e.target.value = ''; };
  $('ft-arq').onchange = e => { receberFotos([...e.target.files], false); e.target.value = ''; };
  $('ft-marcar').onclick = () => { $('ft-marcar').hidden = true; marcarNoMapa(); };
  $('ft-geo').onclick = baixarFotosGeo;
  $('ft-fechar').onclick = () => d.close();
  desenharFotos();
}
function abrirFotos() {
  $('ft-msg').textContent = ''; listarFotos(); $('dlg-fotos').showModal();
  if (matchMedia('(pointer:coarse)').matches) { ligarBussola(); $('ft-vivo-l').hidden = false; }
}
iniciarFotos();
