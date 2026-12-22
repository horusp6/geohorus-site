// Monitor de Regeneração · exportar o diagnóstico e o projeto em KMZ (Google Earth, QGIS, celular)
// Vetores viram Placemarks; camadas de pixel viram GroundOverlay (PNG recortado na área) dentro do mesmo KMZ.
// O arquivo é montado no próprio navegador (zip sem compressão); nada sai do aparelho.
const kmlEsc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const kmlCor = (rgb, a = 255) => [a, rgb[2], rgb[1], rgb[0]].map(v => Math.round(v).toString(16).padStart(2, '0')).join('');   // aabbggrr
const kmlCoords = pts => pts.map(([x, y]) => `${(+x).toFixed(7)},${(+y).toFixed(7)},0`).join(' ');
const kmlPoligono = (nome, polis, cor, desc = '') => polis.map((p, j) => `<Placemark><name>${kmlEsc(nome)}${polis.length > 1 ? ' ' + (j + 1) : ''}</name>${desc ? `<description>${kmlEsc(desc)}</description>` : ''}<Style><LineStyle><color>${cor}</color><width>3</width></LineStyle><PolyStyle><fill>0</fill></PolyStyle></Style><Polygon>${p.map((anel, k) => `<${k ? 'innerBoundaryIs' : 'outerBoundaryIs'}><LinearRing><coordinates>${kmlCoords(anel)}</coordinates></LinearRing></${k ? 'innerBoundaryIs' : 'outerBoundaryIs'}>`).join('')}</Polygon></Placemark>`).join('');
const kmlPasta = (nome, corpo, aberta = false) => corpo ? `<Folder><name>${kmlEsc(nome)}</name><open>${aberta ? 1 : 0}</open>${corpo}</Folder>` : '';

// ---- zip (método "store") ----
const CRC_T = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
function crc32(b) { let c = 0xFFFFFFFF; for (let i = 0; i < b.length; i++) c = CRC_T[(c ^ b[i]) & 0xFF] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; }
function zipStore(arqs, tipo = 'application/vnd.google-earth.kmz') {   // arqs: [[nome, Uint8Array]]
  const enc = new TextEncoder(), partes = [], central = []; let pos = 0;
  for (const [nome, dados] of arqs) {
    const n = enc.encode(nome), crc = crc32(dados), h = new DataView(new ArrayBuffer(30));
    h.setUint32(0, 0x04034b50, true); h.setUint16(4, 20, true); h.setUint16(6, 0x0800, true); h.setUint16(8, 0, true); h.setUint16(12, 0x21, true); h.setUint32(14, crc, true); h.setUint32(18, dados.length, true); h.setUint32(22, dados.length, true); h.setUint16(26, n.length, true);
    partes.push(new Uint8Array(h.buffer), n, dados);
    const c = new DataView(new ArrayBuffer(46)); c.setUint32(0, 0x02014b50, true); c.setUint16(4, 20, true); c.setUint16(6, 20, true); c.setUint16(8, 0x0800, true); c.setUint16(14, 0x21, true); c.setUint32(16, crc, true); c.setUint32(20, dados.length, true); c.setUint32(24, dados.length, true); c.setUint16(28, n.length, true); c.setUint32(42, pos, true);
    central.push(new Uint8Array(c.buffer), n); pos += 30 + n.length + dados.length;
  }
  const tamC = central.reduce((s, x) => s + x.length, 0), f = new DataView(new ArrayBuffer(22));
  f.setUint32(0, 0x06054b50, true); f.setUint16(8, arqs.length, true); f.setUint16(10, arqs.length, true); f.setUint32(12, tamC, true); f.setUint32(16, pos, true);
  return new Blob([...partes, ...central, new Uint8Array(f.buffer)], { type: tipo });
}
const dataURLbytes = u => { const b = atob(u.split(',')[1]); const a = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) a[i] = b.charCodeAt(i); return a; };

// camada de pixel recortada em volta da área (fn(i) -> [r,g,b,a] ou null), como GroundOverlay
function kmlRaster(r, nome, arquivo, fn, arqs, desc = '') {
  let r0 = N, r1 = -1, c0 = N, c1 = -1; for (const i of r.idx) { const c = i % N, rr = (i / N) | 0; r0 = Math.min(r0, rr); r1 = Math.max(r1, rr); c0 = Math.min(c0, c); c1 = Math.max(c1, c); }
  if (r1 < 0) return '';
  const m = 12; r0 = Math.max(0, r0 - m); r1 = Math.min(N - 1, r1 + m); c0 = Math.max(0, c0 - m); c1 = Math.min(N - 1, c1 + m);
  const w = c1 - c0 + 1, h = r1 - r0 + 1, cv = document.createElement('canvas'); cv.width = w; cv.height = h;
  const cx = cv.getContext('2d'), im = cx.createImageData(w, h); let algum = false;
  for (let rr = r0; rr <= r1; rr++) for (let c = c0; c <= c1; c++) { const v = fn(rr * N + c); if (!v) continue; const o = ((rr - r0) * w + c - c0) * 4; im.data[o] = v[0]; im.data[o + 1] = v[1]; im.data[o + 2] = v[2]; im.data[o + 3] = v[3] ?? 200; algum = true; }
  if (!algum) return '';
  cx.putImageData(im, 0, 0); arqs.push(['camadas/' + arquivo + '.png', dataURLbytes(cv.toDataURL('image/png'))]);
  const [x0, , , y1] = M.b3857, px = (M.b3857[2] - x0) / N, un = (x, y) => L.CRS.EPSG3857.unproject(L.point(x, y));
  const no = un(x0 + c0 * px, y1 - r0 * px), se = un(x0 + (c1 + 1) * px, y1 - (r1 + 1) * px);
  return `<GroundOverlay><name>${kmlEsc(nome)}</name>${desc ? `<description>${kmlEsc(desc)}</description>` : ''}<Icon><href>camadas/${arquivo}.png</href></Icon><LatLonBox><north>${no.lat.toFixed(7)}</north><south>${se.lat.toFixed(7)}</south><east>${se.lng.toFixed(7)}</east><west>${no.lng.toFixed(7)}</west></LatLonBox></GroundOverlay>`;
}
const legendaTxt = itens => 'Legenda: ' + itens.map(([cor, t]) => `${t} (RGB ${cor.join(',')})`).join('; ');
function baixarKMZ(arqs, kmlTexto, nomeArq) {
  arqs.unshift(['doc.kml', new TextEncoder().encode(kmlTexto)]);
  const a = document.createElement('a'); a.href = URL.createObjectURL(zipStore(arqs)); a.download = nomeArq; document.body.appendChild(a); a.click(); setTimeout(() => a.remove(), 500);
}
const kmlDoc = (nome, corpo) => `<?xml version="1.0" encoding="UTF-8"?><kml xmlns="http://www.opengis.net/kml/2.2"><Document><name>${kmlEsc(nome)}</name><description>Gerado pelo Monitor de Regeneração (GEO HORUS). Camadas de pixel em ~9,4 m (Sentinel-2) ou ~19 m; desenho esquemático, a locação final é feita em campo.</description>${corpo}</Document></kml>`;
const nomeArquivo = (r, tipo) => `${tipo}-${String(r.nome || 'area').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^A-Za-z0-9]+/g, '-').replace(/^-|-$/g, '').toLowerCase() || 'area'}.kmz`;

// ---------- diagnóstico ----------
async function kmzDiagnostico(r) {
  if (!r || !r.idx || !r.idx.length || r.fora) { alertaKML('O KMZ com as camadas de pixel sai só para áreas dentro do município-base.'); return; }
  const arqs = [], dentro = new Uint8Array(NN); r.idx.forEach(i => dentro[i] = 1);
  const area = kmlPoligono(r.nome || 'Área', r.polis, 'ff3bffe6', `${fmtHa(r.areaHa)}`);
  const ras = [];
  if (CLS) ras.push(kmlRaster(r, 'Estágio estimado (classes)', 'classes', i => dentro[i] && CLS[i] && CLASSES[CLS[i]] ? [...CLASSES[CLS[i]].cor, 220] : null, arqs, legendaTxt(Object.values(CLASSES).map(c => [c.cor, c.n]))));
  ras.push(kmlRaster(r, 'APP modelada e córregos', 'app', i => camada.rios[i] ? [120, 200, 255, 255] : camada.app[i] ? [31, 111, 208, 170] : null, arqs, 'Córrego modelado (azul-claro) e faixa de 30 m do córrego, 50 m da nascente e declive > 45° (azul). Modelada pelo relevo, não é a hidrografia oficial.'));
  ras.push(kmlRaster(r, 'Mata de referência', 'mata', i => camada.mata[i] ? [30, 160, 80, 170] : null, arqs, 'Árvore que fica verde no seco, manchas de 1 ha ou mais.'));
  ras.push(kmlRaster(r, 'Mata perdida 2001–2024 (Hansen/UMD)', 'perda', i => { const y = camada.perda[i]; if (!y) return null; const t = (y - 1) / 23; return [255, Math.round(230 - 200 * t), 0, 230]; }, arqs, 'Amarelo = perda mais antiga; vermelho = mais recente.'));
  if (typeof temSolo === 'function' && temSolo()) { await carregarSolo(); if (SOLO) ras.push(kmlRaster(r, 'Textura do solo 0–30 cm (MapBiomas Solo)', 'solo_textura', i => { const t = soloV(4, i); return SOLO_TEX_COR[t] ? [...SOLO_TEX_COR[t], 200] : null; }, arqs, soloFonte())); }
  let parc = '';
  if (r.campo && r.campo.parcelas && r.campo.parcelas.length) parc = r.campo.parcelas.map(p => `<Placemark><name>${kmlEsc(p.id)}</name><description>${kmlEsc(p.classe ? CLASSES[p.classe].n : '')}</description><Point><coordinates>${p.lng.toFixed(7)},${p.lat.toFixed(7)},0</coordinates></Point></Placemark>`).join('');
  let fotos = '';
  if (typeof fotosDaArea === 'function') { const fs = await fotosDaArea(r).catch(() => []); fs.forEach((f, j) => { arqs.push([`fotos/foto${j + 1}.jpg`, dataURLbytes(f.url)]); fotos += `<Placemark><name>Foto ${j + 1}</name><description><![CDATA[<img src="fotos/foto${j + 1}.jpg" width="400"><br>${kmlEsc(f.data ? new Date(f.data).toLocaleString('pt-BR') : '')}${f.az != null ? ` · azimute ${Math.round(f.az)}°` : ''}]]></description><Point><coordinates>${(+f.lon).toFixed(7)},${(+f.lat).toFixed(7)},0</coordinates></Point></Placemark>`; }); }
  const corpo = kmlPasta('Área', area, true) + kmlPasta('Camadas do diagnóstico', ras.join('')) + kmlPasta('Parcelas de campo (centro)', parc) + kmlPasta('Fotos da área', fotos);
  baixarKMZ(arqs, kmlDoc(`Diagnóstico · ${r.nome || 'Área'}`, corpo), nomeArquivo(r, 'diagnostico'));
}

// ---------- projeto ----------
function kmzProjeto(r) {
  const P = r && r.projeto, G = P && P.geo; if (!G) { alertaKML('Desenhe o projeto no mapa primeiro.'); return; }
  const arqs = [], area = kmlPoligono(r.nome || 'Área', r.polis, 'ff3bffe6', fmtHa(r.areaHa));
  const usados = Object.keys(P.resumo || {});
  const met = kmlRaster(r, 'Método por parte da área', 'metodos', i => G.met[i] ? [...METODOS[G.chaves[G.met[i] - 1]].cor, 160] : null, arqs, legendaTxt(usados.map(k => [METODOS[k].cor, METODOS[k].n])));
  const linhas = usados.map(k => { const ls = G.linhas.filter(s => s.k === k); return kmlPasta(`Linhas: ${METODOS[k].n}`, ls.map(s => `<Placemark><Style><LineStyle><color>${kmlCor(METODOS[k].cor)}</color><width>1.5</width></LineStyle></Style><LineString><coordinates>${kmlCoords([[s.a.lng, s.a.lat], [s.b.lng, s.b.lat]])}</coordinates></LineString></Placemark>`).join('')); }).join('');
  const pts = usados.map(k => { const ps = G.pontos.filter(p => p[3] === k); return kmlPasta(`${METODOS[k].nucleo ? 'Núcleos' : 'Mudas'}: ${METODOS[k].n}`, ps.map(([p]) => { const q = L.latLng(p); return `<Placemark><styleUrl>#pt-${k}</styleUrl><Point><coordinates>${q.lng.toFixed(7)},${q.lat.toFixed(7)},0</coordinates></Point></Placemark>`; }).join('')); }).join('');
  const estilos = Object.entries(METODOS).map(([k, m]) => `<Style id="pt-${k}"><IconStyle><color>${kmlCor(m.cor)}</color><scale>0.4</scale><Icon><href>http://maps.google.com/mapfiles/kml/shapes/shaded_dot.png</href></Icon></IconStyle><LabelStyle><scale>0</scale></LabelStyle></Style>`).join('')
    + `<Style id="sim-P"><IconStyle><color>${kmlCor([124, 179, 66])}</color><scale>0.35</scale><Icon><href>http://maps.google.com/mapfiles/kml/shapes/shaded_dot.png</href></Icon></IconStyle><LabelStyle><scale>0</scale></LabelStyle></Style><Style id="sim-D"><IconStyle><color>${kmlCor([0, 105, 92])}</color><scale>0.35</scale><Icon><href>http://maps.google.com/mapfiles/kml/shapes/shaded_dot.png</href></Icon></IconStyle><LabelStyle><scale>0</scale></LabelStyle></Style>`;
  const perim = r.polis.map(p => `<LineString><coordinates>${kmlCoords(p[0])}</coordinates></LineString>`).join('');
  const cerca = (P.cerca_m ? `<Placemark><name>Cerca (${P.cerca_m} m)</name><Style><LineStyle><color>ff2e344e</color><width>3</width></LineStyle></Style><MultiGeometry>${perim}</MultiGeometry></Placemark>` : '') + (P.aceiro_m ? `<Placemark><name>Aceiro de 3 m (${P.aceiro_m} m)</name><Style><LineStyle><color>8c006dff</color><width>7</width></LineStyle></Style><MultiGeometry>${perim}</MultiGeometry></Placemark>` : '');
  let sim = '';
  if (P.plantas && P.plantas.length) sim = ['P', 'D'].map(g => kmlPasta(g === 'P' ? 'Preenchimento' : 'Diversidade', P.plantas.filter(p => p.g === g).map(p => `<Placemark><name>${kmlEsc(p.sp)}</name><description>${kmlEsc((p.pop ? p.pop + ' · ' : '') + METODOS[p.k].n)}</description><styleUrl>#sim-${g}</styleUrl><Point><coordinates>${p.lng.toFixed(7)},${p.lat.toFixed(7)},0</coordinates></Point></Placemark>`).join(''))).join('');
  const corpo = estilos + kmlPasta('Área', area, true) + kmlPasta('Métodos (camada)', met) + kmlPasta('Linhas de plantio em nível', linhas) + kmlPasta('Mudas e núcleos', pts) + kmlPasta('Cerca e aceiro', cerca) + kmlPasta('Plantas simuladas', sim);
  baixarKMZ(arqs, kmlDoc(`Projeto · ${r.nome || 'Área'}`, corpo), nomeArquivo(r, 'projeto'));
}
function alertaKML(t) { const el = document.createElement('div'); el.className = 'ft-aviso'; el.setAttribute('role', 'status'); el.textContent = t; document.body.appendChild(el); setTimeout(() => el.remove(), 5000); }

[['b-kmz-diag', kmzDiagnostico], ['b-kmz-diag2', kmzDiagnostico], ['b-kmz-proj2', kmzProjeto]].forEach(([id, fn]) => { const b = $(id); if (b) b.onclick = () => fn(atual); });
