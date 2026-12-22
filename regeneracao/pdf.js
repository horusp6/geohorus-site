// Documentos em PDF com cara de laudo técnico (capa, cabeçalho, rodapé com página, seções numeradas),
// montados no navegador com o pdfmake a partir do mesmo HTML do relatório. Sai como arquivo .pdf, sem a tela de impressão.
// Nada sai do navegador: as bibliotecas vêm do jsDelivr com checagem de integridade (SRI).
const PDF_LIBS = [
  ['https://cdn.jsdelivr.net/npm/pdfmake@0.2.20/build/pdfmake.min.js', 'sha384-G23ofMOEI98f9UnroUBjDi6Ll55Y5E6bOX4VAMJo0nIbuQRIxzn0g4athUOb58zs'],
  ['https://cdn.jsdelivr.net/npm/pdfmake@0.2.20/build/vfs_fonts.js', 'sha384-pv+tpy6KGI5sKXJDf7oGPdvyVNKYXfAmDYpZ3r3PNP0d13PJQ6YMiiAEndd5sU15'],
];
const PDF_COR = { tinta: '#1d2b26', marca: '#0B3439', cinza: '#56706F', linha: '#a9b8b5', fundoTh: '#E3EEEC', lima: '#c3d900' };
const PDF_MARGEM = [48, 72, 48, 58], A4 = { r: [595.28, 841.89], p: [841.89, 595.28] };
let pdfLibs = null;
function carregarPDF() {
  if (window.pdfMake && pdfMake.vfs && pdfMake.vfs['Roboto-Regular.ttf']) return Promise.resolve();
  if (!pdfLibs) pdfLibs = PDF_LIBS.reduce((p, [src, sri]) => p.then(() => new Promise((ok, no) => {
    const s = document.createElement('script'); s.src = src; s.integrity = sri; s.crossOrigin = 'anonymous'; s.onload = ok;
    s.onerror = () => { pdfLibs = null; no(new Error('não consegui carregar o gerador de PDF (sem internet?)')); }; document.head.appendChild(s);
  })), Promise.resolve());
  return pdfLibs;
}

// a fonte (Roboto) não tem setas, emoji e alguns símbolos
const pdfTxt = s => s.replace(/ /g, ' ').replace(/[→⟶]/g, '»').replace(/←/g, '«').replace(/[↑▲]/g, '+').replace(/[↓▼]/g, '−').replace(/[■●◆]/g, 'X').replace(/[✓✔]/g, 'ok').replace(/⚠️?/g, '(!)').replace(/[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}️]/gu, '');

// ---------- imagens ----------
function imgParaDataURL(im, tipo = 'image/png') {
  try { const cv = document.createElement('canvas'); cv.width = im.naturalWidth; cv.height = im.naturalHeight; cv.getContext('2d').drawImage(im, 0, 0); return cv.toDataURL(tipo); } catch (e) { return null; }
}
async function svgParaPNG(svg) {   // estilos computados vão para atributos, para o SVG desenhar igual fora da página
  const r = svg.getBoundingClientRect(), vb = svg.viewBox && svg.viewBox.baseVal, W = Math.round(r.width || (vb && vb.width) || 500), H = Math.round(r.height || (vb && vb.height) || 200);
  const cl = svg.cloneNode(true), orig = [svg, ...svg.querySelectorAll('*')], copia = [cl, ...cl.querySelectorAll('*')];
  orig.forEach((el, i) => { const cs = getComputedStyle(el), c = copia[i]; for (const p of ['fill', 'stroke', 'stroke-width', 'stroke-dasharray', 'opacity', 'font-size', 'font-weight']) { const v = cs.getPropertyValue(p); if (v && !c.getAttribute(p)) c.setAttribute(p, v); } });
  cl.setAttribute('xmlns', 'http://www.w3.org/2000/svg'); cl.setAttribute('width', W); cl.setAttribute('height', H); cl.style.fontFamily = 'Arial, sans-serif';
  const url = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(new XMLSerializer().serializeToString(cl));
  const im = await new Promise(ok => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = url; });
  if (!im) return null;
  const cv = document.createElement('canvas'); cv.width = W * 2; cv.height = H * 2; const c = cv.getContext('2d'); c.fillStyle = '#fff'; c.fillRect(0, 0, cv.width, cv.height); c.drawImage(im, 0, 0, cv.width, cv.height);
  return { src: cv.toDataURL('image/png'), w: W, h: H };
}
async function prepararImagens(raiz) {   // tudo vira data URL antes de converter (o pdfmake não busca na rede)
  for (const svg of [...raiz.querySelectorAll('svg')]) { const p = await svgParaPNG(svg); if (!p) { svg.remove(); continue; } const im = new Image(); im.src = p.src; im.dataset.w = p.w; im.dataset.h = p.h; im.className = svg.getAttribute('class') || 'graf-img'; svg.replaceWith(im); }
  for (const im of [...raiz.querySelectorAll('img')]) {
    if (!im.complete || !im.naturalWidth) await new Promise(ok => { im.onload = im.onerror = ok; setTimeout(ok, 8000); });
    if (!im.naturalWidth) { im.remove(); continue; }
    if (!/^data:image\/(png|jpe?g)/.test(im.src)) { const d = imgParaDataURL(im); if (d) im.src = d; else { im.remove(); continue; } }
    im.dataset.w = im.dataset.w || im.naturalWidth; im.dataset.h = im.dataset.h || im.naturalHeight;
  }
}

// ---------- HTML → pdfmake ----------
const PDF_BLOCO = new Set(['P', 'DIV', 'SECTION', 'H1', 'H2', 'H3', 'H4', 'UL', 'OL', 'LI', 'TABLE', 'FIGURE', 'FIGCAPTION', 'IMG', 'DETAILS', 'SUMMARY', 'HR', 'BLOCKQUOTE']);
const PDF_PULA = new Set(['SCRIPT', 'STYLE', 'BUTTON', 'INPUT', 'SELECT', 'TEXTAREA', 'NOSCRIPT', 'TEMPLATE']);
const ehBloco = n => n.nodeType === 1 && (PDF_BLOCO.has(n.tagName) || n.matches('.leg,.leg-barra,.leg-ext,.graf,.assin,.nota-ed'));
const corCSS = v => { const m = v && v.match(/rgba?\(([^)]+)\)/); if (!m) return null; const [r, g, b, a = 1] = m[1].split(',').map(Number); return a < .05 ? null : '#' + [r, g, b].map(x => Math.round(x).toString(16).padStart(2, '0')).join(''); };

function linhas(el, st = {}, tx = pdfTxt) {   // trechos de texto (negrito, itálico, etiquetas coloridas, links)
  const out = [];
  for (const n of el.childNodes) {
    if (n.nodeType === 3) { const t = tx(n.textContent.replace(/\s+/g, ' ')); if (t) out.push({ text: t, ...st }); continue; }
    if (n.nodeType !== 1 || PDF_PULA.has(n.tagName) || n.hidden || n.classList.contains('so-tela')) continue;
    const tg = n.tagName, c = n.classList;
    if (tg === 'BR') { out.push({ text: '\n', ...st }); continue; }
    if (tg === 'IMG' || tg === 'SVG' || tg === 'I' && !n.textContent.trim()) continue;
    if (c.contains('tag') || c.contains('selo')) {   // etiqueta colorida: cor de fundo da página
      const cs = getComputedStyle(n); out.push({ text: '\u00a0' + tx(n.textContent.trim()) + '\u00a0', bold: true, fontSize: 7, color: corCSS(cs.color) || '#fff', background: corCSS(cs.backgroundColor) || '#888' }); continue;
    }
    const s = { ...st };
    if (tg === 'B' || tg === 'STRONG' || tg === 'TH') s.bold = true;
    if (tg === 'I' || tg === 'EM') s.italics = true;
    if (tg === 'SMALL' || c.contains('fonte')) { s.fontSize = 7.5; s.color = '#555'; }
    if (tg === 'SUP') s.sup = true;
    if (tg === 'SUB') s.sub = true;
    if (c.contains('branco')) s.color = '#999';
    if (tg === 'A' && /^https?:/.test(n.getAttribute('href') || '')) { s.link = n.href; s.color = '#1f5f8b'; }
    out.push(...linhas(n, s, tx));
  }
  return out;
}
const aparar = rs => { while (rs.length && !rs[0].text.trim() && rs[0].text !== '\n') rs.shift(); while (rs.length && !rs[rs.length - 1].text.trim()) rs.pop(); if (rs.length) { rs[0] = { ...rs[0], text: rs[0].text.replace(/^ +/, '') }; const u = rs.length - 1; rs[u] = { ...rs[u], text: rs[u].text.replace(/ +$/, '') }; } return rs; };

function legendaPDF(el) {   // legenda dos mapas: quadradinhos de cor + texto
  const itens = [...el.querySelectorAll(':scope > span')].map(sp => { const i = sp.querySelector('i'), cor = i ? corCSS(i.style.backgroundColor) || corCSS(getComputedStyle(i).backgroundColor) || '#999' : '#999';
    return { columns: [{ width: 8, canvas: [{ type: 'rect', x: 0, y: 1.5, w: 6.5, h: 6.5, color: cor, lineColor: '#555', lineWidth: .3 }] }, { text: pdfTxt(sp.textContent.trim()), fontSize: 7 }], columnGap: 2, margin: [0, 0, 0, 1] }; });
  return { stack: itens, margin: [0, 2, 0, 2] };
}
function barraPDF(el, larg) {
  const cores = (el.style.background || getComputedStyle(el).backgroundImage).match(/rgb\([^)]+\)/g) || [];
  return { canvas: [{ type: 'rect', x: 0, y: 0, w: Math.min(larg, 160), h: 6, linearGradient: cores.map(corCSS) }], margin: [0, 3, 0, 1] };
}
function tamanhoImg(im, larg) {
  const w = +im.dataset.w || 400, h = +im.dataset.h || 300; let pw = w * .75;
  if (im.classList.contains('climo')) pw = Math.min(pw, 400);
  if (im.classList.contains('leg-img')) pw = Math.min(pw, 120);
  pw = Math.min(pw, larg); return { width: pw, height: pw * h / w };
}

function blocos(el, ctx) {
  const out = []; let run = [];
  const fecha = () => { const t = aparar(run); run = []; if (t.length) out.push({ text: t, margin: [0, 0, 0, 4] }); };
  for (const n of el.childNodes) {
    if (n.nodeType === 1 && (PDF_PULA.has(n.tagName) || n.hidden || n.matches('.capa,.prancha,.so-tela,[data-pranchas]'))) { if (n.nodeType === 1 && n.matches('[data-pranchas]')) { fecha(); out.push({ pranchas: true }); } continue; }
    if (!ehBloco(n)) { if (n.nodeType === 3 || n.nodeType === 1) run.push(...linhas({ childNodes: [n] })); continue; }
    fecha(); out.push(...bloco(n, ctx));
  }
  fecha(); return out;
}
function bloco(n, ctx) {
  const tg = n.tagName, c = n.classList, L = ctx.larg;
  if (c.contains('leg')) return [legendaPDF(n)];
  if (c.contains('leg-barra')) return [barraPDF(n, L)];
  if (c.contains('leg-ext')) { const s = [...n.children].map(x => pdfTxt(x.textContent)); return [{ columns: [{ text: s[0] || '', fontSize: 6.5 }, { text: s[1] || '', fontSize: 6.5, alignment: 'right' }], width: Math.min(L, 160), margin: [0, 0, 0, 2] }]; }
  if (c.contains('assin')) return [{ columns: [...n.children].map(d => ({ stack: [{ canvas: [{ type: 'line', x1: 0, y1: 0, x2: 140, y2: 0, lineWidth: .7 }] }, { text: aparar(linhas(d)), fontSize: 8, margin: [0, 3, 0, 0] }], alignment: 'center' })), columnGap: 14, margin: [0, 40, 0, 10], unbreakable: true }];
  if (c.contains('nota-ed')) return [{ table: { widths: ['*'], body: [[{ text: aparar(linhas(n)), fontSize: 8.5 }]] }, layout: { fillColor: () => '#fff8d6', hLineWidth: () => 0, vLineWidth: i => i === 0 ? 2.5 : 0, vLineColor: () => '#d4a800', paddingLeft: () => 7, paddingTop: () => 4, paddingBottom: () => 4 }, margin: [0, 2, 0, 8] }];
  if (c.contains('mapas-rel') || c.contains('pr-fotos')) return [grade([...n.querySelectorAll(':scope > figure')], ctx)];
  if (tg === 'H1') return [{ text: aparar(linhas(n)), style: 'h1' }];
  if (tg === 'H2') {
    const t = aparar(linhas(n)); if (ctx.numerar && !c.contains('semnum')) t.unshift({ text: ++ctx.sec + '. ' }); ctx.sub = 0;
    return [{ text: t, style: 'h2', margin: [0, 12, 0, 2], headlineLevel: 1 }, { canvas: [{ type: 'line', x1: 0, y1: 1, x2: L, y2: 1, lineWidth: 1.2, lineColor: PDF_COR.marca }], margin: [0, 0, 0, 6] }];
  }
  if (tg === 'H3' || tg === 'H4' || tg === 'SUMMARY') return [{ text: aparar(linhas(n)), style: 'h3', headlineLevel: 2 }];
  if (tg === 'HR') return [{ canvas: [{ type: 'line', x1: 0, y1: 0, x2: L, y2: 0, lineWidth: .5, lineColor: PDF_COR.linha }], margin: [0, 4, 0, 6] }];
  if (tg === 'P') {
    const t = aparar(linhas(n)); if (!t.length) return [];
    const st = c.contains('fonte') ? 'fonte' : c.contains('cap') ? 'cap' : c.contains('sub') ? 'sub' : 'p';
    return [{ text: t, style: st, ...(st === 'cap' ? { headlineLevel: 2 } : {}) }];
  }
  if (tg === 'UL' || tg === 'OL') { const itens = [...n.children].filter(li => li.tagName === 'LI').map(li => { const b = blocos(li, { ...ctx, larg: L - 12 }); b.forEach(x => { if (x.margin) x.margin = [x.margin[0], x.margin[1], x.margin[2], 1]; }); return b.length === 1 ? b[0] : { stack: b }; }); return itens.length ? [{ [tg === 'UL' ? 'ul' : 'ol']: itens, margin: [4, 0, 0, 6], markerColor: PDF_COR.marca }] : []; }
  if (tg === 'TABLE') return tabela(n, ctx);
  if (tg === 'IMG') { const t = tamanhoImg(n, L); return [{ image: n.src, ...t, margin: [0, 2, 0, 4], alignment: n.classList.contains('climo') ? 'center' : 'left' }]; }
  if (tg === 'FIGURE') { const im = n.querySelector('img'), cap = n.querySelector('figcaption'); const s = []; if (im) s.push({ image: im.src, ...tamanhoImg(im, L), alignment: 'center' }); if (cap) s.push({ text: aparar(linhas(cap)), style: 'legenda', alignment: 'center', margin: [20, 3, 20, 0] }); return [{ stack: s, unbreakable: true, margin: [0, 4, 0, 8] }]; }
  const filhos = blocos(n, ctx);
  if (c.contains('anexo') && filhos.length) filhos[0] = { ...filhos[0], pageBreak: 'before' };
  return filhos;
}
function grade(figs, ctx) {   // mapas e fotos em duas colunas
  const W = (ctx.larg - 14) / 2, cel = f => { const im = f.querySelector('img'), cap = f.querySelector('figcaption'), s = [];
    if (im) { const w = +im.dataset.w || 4, h = +im.dataset.h || 3; s.push({ image: im.src, width: W, height: W * h / w }); }
    if (cap) { const b = cap.querySelector(':scope > b'), resto = cap.cloneNode(true); const rb = resto.querySelector(':scope > b'); if (rb) rb.remove();
      if (b) s.push({ text: pdfTxt(b.textContent), bold: true, fontSize: 8.5, margin: [0, 3, 0, 1] });
      s.push(...blocos(resto, { ...ctx, larg: W }).map(x => (x.text && !x.style ? { ...x, fontSize: 7, color: '#444' } : x))); }
    return { stack: s, margin: [0, 0, 0, 8] }; };
  const body = []; for (let i = 0; i < figs.length; i += 2) body.push([cel(figs[i]), figs[i + 1] ? cel(figs[i + 1]) : '']);
  return { table: { widths: [W, W], body, dontBreakRows: true }, layout: { hLineWidth: () => 0, vLineWidth: () => 0, paddingLeft: i => i ? 7 : 0, paddingRight: i => i ? 0 : 7, paddingTop: () => 0, paddingBottom: () => 0 }, margin: [0, 2, 0, 6] };
}
// linhas com células, nº de colunas, corpo da letra e largura de cada coluna em pontos (também usado no Word, docx.js)
function medirTabela(t, largTotal) {
  const rows = [...t.rows].filter(r => r.cells.length); if (!rows.length) return null;
  const nc = Math.max(...rows.map(r => [...r.cells].reduce((s, c) => s + (c.colSpan || 1), 0)));
  const fs = t.classList.contains('cron') || t.classList.contains('vert') || t.classList.contains('fin') ? 6.8 : nc > 5 ? 7.5 : 8;
  const pesos = new Array(nc).fill(3), minPt = new Array(nc).fill(nc > 9 ? 9 : 18);
  rows.forEach(r => { let j = 0; for (const c of r.cells) { const sp = c.colSpan || 1; if (sp === 1) { const tx = c.textContent.trim(), lg = Math.max(...tx.split(/\s+/).map(w => w.length), 1);
    pesos[j] = Math.max(pesos[j], Math.min(tx.length, 70)); minPt[j] = Math.max(minPt[j], Math.min(lg * fs * (c.tagName === 'TH' ? .6 : .56) + 1, 120)); } j += sp; } });
  const L = largTotal - nc * 8.6 - 1, base = minPt.reduce((a, b) => a + b, 0);   // larguras sem o recuo interno das células
  let wid;
  if (base >= L) wid = minPt.map(m => m * L / base);
  else { const extra = pesos.map((p, i) => Math.max(0, p - minPt[i] / fs)), te = extra.reduce((a, b) => a + b, 0) || 1; wid = minPt.map((m, i) => m + (L - base) * extra[i] / te); }
  let cab = 0; for (const r of rows) { if ([...r.cells].every(c => c.tagName === 'TH')) cab++; else break; }
  return { rows, nc, fs, wid, cab };
}
function tabela(t, ctx) {
  const med = medirTabela(t, ctx.larg); if (!med) return [];
  const { rows, nc, fs, wid, cab } = med;
  const body = rows.map(r => { const lin = []; let j = 0; const grupo = r.classList.contains('grupo');
    for (const c of r.cells) { const sp = c.colSpan || 1, wc = wid.slice(j, j + sp).reduce((a, b) => a + b, 0) + (sp - 1) * 8.6;
      let b = blocos(c, { ...ctx, larg: wc, numerar: false }); b = b.map(x => x.text && !x.style ? { ...x, margin: [0, 0, 0, 0] } : x);
      const cel = b.length === 1 && b[0].text ? { ...b[0] } : { stack: b };
      if (c.tagName === 'TH') { cel.bold = true; cel.fillColor = PDF_COR.fundoTh; cel.color = PDF_COR.marca; }
      if (grupo) { cel.fillColor = '#f1f5f4'; cel.bold = true; }
      if (c.classList.contains('n')) cel.alignment = 'right'; if (c.classList.contains('c')) cel.alignment = 'center';
      if (sp > 1) cel.colSpan = sp; lin.push(cel); for (let k = 1; k < sp; k++) lin.push({}); j += sp; }
    while (lin.length < nc) lin.push(''); return lin; });
  const hr = Math.min(cab, rows.length - 1);
  return [{ table: { headerRows: hr, ...(hr ? { keepWithHeaderRows: 1 } : {}), dontBreakRows: true, widths: wid, body }, layout: 'laudo', fontSize: fs, margin: [0, 2, 0, 9] }];
}

// ---------- capa, cabeçalho, rodapé, pranchas ----------
function capaPDF(capa, info) {
  const q = s => capa && capa.querySelector(s), tx = s => q(s) ? pdfTxt(q(s).textContent.trim()) : '';
  const titulo = tx('h1') || info.titulo, sub = tx('.capa-sub') || info.subtitulo || '';
  const ident = [...(info.ident || [])], extra = capa ? [...capa.querySelectorAll('p:not([class]), .capa-im, .capa-proc')].map(p => pdfTxt(p.innerText || p.textContent).trim()).filter(t => t && !/^_+$/.test(t)) : [];
  const nota = tx('.capa-nota') || info.nota || '', data = tx('.capa-data') || info.data || '';
  const s = [
    { text: 'GEO HORUS', color: '#fff', bold: true, fontSize: 13, characterSpacing: 2.5, margin: [0, 10, 0, 0] },
    { text: 'Geotecnologia e Meio Ambiente', color: '#cfe0dd', fontSize: 9, margin: [0, 2, 0, 60] },
    { text: titulo, color: '#fff', bold: true, fontSize: 26, lineHeight: 1.05 },
    { text: sub, color: PDF_COR.lima, fontSize: 12, margin: [0, 8, 0, 0] },
    { text: '', margin: [0, 0, 0, 120] },
  ];
  if (extra.length) s.push({ text: extra.join('\n'), fontSize: 12, bold: true, color: PDF_COR.marca, margin: [0, 0, 0, 14] });
  if (ident.length) s.push({ table: { widths: [130, '*'], body: ident.map(([k, v]) => [{ text: k, color: PDF_COR.cinza, fontSize: 9 }, { text: pdfTxt(String(v)), fontSize: 9.5, bold: true }]) }, layout: { hLineWidth: (i, nd) => i === 0 || i === nd.table.body.length ? 0 : .5, vLineWidth: () => 0, hLineColor: () => PDF_COR.linha, paddingTop: () => 5, paddingBottom: () => 5, paddingLeft: () => 0 }, margin: [0, 0, 0, 18] });
  if (nota) s.push({ text: nota, fontSize: 8.5, color: '#444', margin: [0, 0, 0, 6] });
  if (info.aviso) s.push({ text: info.aviso, fontSize: 8, color: '#666', italics: true });
  s.push({ text: '', pageBreak: 'after' });
  return { stack: s, _rodape: [info.autor, data].filter(Boolean).join(' · ') };
}
function pranchasPDF(folhas) {
  const L = A4.p[0] - PDF_MARGEM[0] - PDF_MARGEM[2], H = A4.p[1] - PDF_MARGEM[1] - PDF_MARGEM[3];
  return folhas.map((p, k) => {
    const leg = document.createElement('div'); leg.innerHTML = p.leg || ''; document.body.appendChild(leg); leg.style.cssText = 'position:absolute;left:-9999px;top:0';
    const legB = blocos(leg, { larg: L * .36, numerar: false }).map(x => x.text && !x.style ? { ...x, fontSize: 7, margin: [0, 1, 0, 0] } : x); leg.remove();
    const car = { stack: [{ text: 'GEO HORUS', color: '#fff', bold: true, fontSize: 8, characterSpacing: 1.5, background: PDF_COR.marca },
      { text: 'MAPA ' + (k + 1) + ': ' + pdfTxt(p.titulo.toUpperCase()), bold: true, fontSize: 7.5, margin: [0, 2, 0, 2] },
      { table: { widths: [52, '*'], body: p.carimbo.map(([a, b]) => [{ text: a, color: '#555', fontSize: 6.3 }, { text: pdfTxt(String(b)), fontSize: 6.3 }]) }, layout: { hLineWidth: (i, nd) => i && i < nd.table.body.length ? .3 : 0, vLineWidth: () => 0, hLineColor: () => '#bbb', paddingTop: () => .6, paddingBottom: () => .6, paddingLeft: () => 0 } }] };
    const info = { stack: [{ text: 'REFERÊNCIA', bold: true, fontSize: 7 }, { text: p.ref, fontSize: 6.8, margin: [0, 1, 0, 0] }, { text: 'Escala aproximada 1:' + p.escala.toLocaleString('pt-BR') + ' (impressão em A4)', fontSize: 6.8 }, { text: 'Fonte: ' + pdfTxt(p.fonte), fontSize: 6.3, color: '#444', margin: [0, 2, 0, 0] }] };
    const alt = H - 92, larg = Math.min(L - 8, alt * p.w / p.h);
    return { pageBreak: 'before', pageOrientation: 'landscape', table: { widths: ['*'], body: [[{ stack: [{ image: p.img, width: larg, alignment: 'center' }] }], [{ table: { widths: ['37%', '28%', '35%'], body: [[{ stack: [{ text: 'LEGENDA', bold: true, fontSize: 7 }, ...legB] }, info, car]] }, layout: { hLineWidth: () => 0, vLineWidth: (i, nd) => i && i < 3 ? .8 : 0, paddingLeft: () => 4, paddingRight: () => 4, paddingTop: () => 3, paddingBottom: () => 2 } }]] },
      layout: { hLineWidth: () => 1.2, vLineWidth: () => 1.2, paddingLeft: () => 0, paddingRight: () => 0, paddingTop: () => 0, paddingBottom: () => 0 }, unbreakable: true };
  });
}

// monta e baixa o PDF. html: corpo do documento (pode ter section.capa e div[data-pranchas]); folhas: pranchas em paisagem
async function baixarLaudo({ html, arquivo, titulo, subtitulo, ident, nota, aviso, numerar = true, folhas = [], passo = () => {}, autor = '' }) {
  passo('Carregando o gerador de PDF…'); await carregarPDF();
  if (!pdfMake.tableLayouts || !pdfMake.tableLayouts.laudo) pdfMake.tableLayouts = { ...(pdfMake.tableLayouts || {}), laudo: { hLineWidth: () => .5, vLineWidth: () => .5, hLineColor: () => PDF_COR.linha, vLineColor: () => PDF_COR.linha, paddingLeft: () => 4, paddingRight: () => 4, paddingTop: () => 2.5, paddingBottom: () => 2.5 } };
  passo('Preparando figuras…');
  const box = document.createElement('div'); box.id = 'pdf-tmp'; box.style.cssText = 'position:absolute;left:-12000px;top:0;width:760px;background:#fff'; box.innerHTML = html; document.body.appendChild(box);
  try {
    await prepararImagens(box);
    passo('Montando o PDF…');
    const L = A4.r[0] - PDF_MARGEM[0] - PDF_MARGEM[2], ctx = { larg: L, numerar, sec: 0 };
    const capa = capaPDF(box.querySelector('section.capa'), { titulo, subtitulo, ident, nota, aviso, autor: autor ? 'Responsável técnico: ' + autor : 'Gerado na plataforma Regenera · GEO HORUS', data: new Date().toLocaleDateString('pt-BR') });
    let corpo = blocos(box, ctx); const iP = corpo.findIndex(x => x.pranchas);
    if (iP >= 0) corpo.splice(iP, 1, ...pranchasPDF(folhas)); else corpo.push(...pranchasPDF(folhas));
    const hoje = new Date().toLocaleDateString('pt-BR'), tituloCab = pdfTxt(titulo);
    const dd = {
      pageSize: 'A4', pageMargins: PDF_MARGEM, info: { title: tituloCab, author: autor || 'Regenera · GEO HORUS', creator: 'Regenera · GEO HORUS', producer: 'Regenera · GEO HORUS' },
      defaultStyle: { font: 'Roboto', fontSize: 9.3, lineHeight: 1.22, color: PDF_COR.tinta },
      styles: { h1: { fontSize: 16, bold: true, color: PDF_COR.marca, margin: [0, 0, 0, 8] }, h2: { fontSize: 12.5, bold: true, color: PDF_COR.marca }, h3: { fontSize: 10, bold: true, color: PDF_COR.marca, margin: [0, 7, 0, 3] },
        p: { margin: [0, 0, 0, 5], alignment: 'justify' }, sub: { margin: [0, 0, 0, 6], color: PDF_COR.cinza }, fonte: { fontSize: 7.5, color: '#555', margin: [0, 0, 0, 6] }, cap: { fontSize: 8.3, bold: true, color: PDF_COR.marca, margin: [0, 6, 0, 2] }, legenda: { fontSize: 7.8, color: '#333' } },
      background: (pg, size) => pg === 1 ? { canvas: [{ type: 'rect', x: 0, y: 0, w: size.width, h: 300, color: PDF_COR.marca }, { type: 'rect', x: 0, y: 300, w: size.width, h: 4, color: PDF_COR.lima }] } : null,
      header: (pg, n, size) => pg === 1 ? null : { margin: [PDF_MARGEM[0], 30, PDF_MARGEM[2], 0], stack: [
        { columns: [{ text: [{ text: 'GEO HORUS', bold: true, color: PDF_COR.marca, characterSpacing: 1 }, { text: '   Regenera', color: PDF_COR.cinza }], fontSize: 8 }, { text: tituloCab, alignment: 'right', fontSize: 8, color: PDF_COR.cinza }] },
        { canvas: [{ type: 'line', x1: 0, y1: 5, x2: size.width - PDF_MARGEM[0] - PDF_MARGEM[2], y2: 5, lineWidth: .8, lineColor: PDF_COR.marca }] }] },
      footer: (pg, n, size) => pg === 1 ? { text: capa._rodape, alignment: 'center', fontSize: 8, color: PDF_COR.cinza, margin: [0, 22, 0, 0] } : { margin: [PDF_MARGEM[0], 20, PDF_MARGEM[2], 0], columns: [{ text: (autor ? autor + ' · ' : '') + 'gerado na plataforma Regenera (geohorus.com) em ' + hoje, fontSize: 7, color: PDF_COR.cinza }, { text: 'Página ' + pg + ' de ' + n, alignment: 'right', fontSize: 7.5, color: PDF_COR.cinza }] },
      pageBreakBefore: (no, seguintes) => !!no.headlineLevel && seguintes.filter(x => !x.canvas).length === 0,   // título nunca fica sozinho no pé da página
      content: [capa.stack, ...corpo],
    };
    passo('Gravando o arquivo…');
    await new Promise((ok, no) => { try { pdfMake.createPdf(dd).download(arquivo, ok); } catch (e) { no(e); } });
  } finally { box.remove(); }
}
