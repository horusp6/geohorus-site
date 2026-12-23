// docx.js · O mesmo documento do PDF, em Word (.docx) editável: títulos com estilo do Word (entram no sumário e no painel de
// navegação), parágrafos, listas, tabelas e mapas. Montado no navegador a partir do mesmo HTML do relatório; nada é enviado.
// Um .docx é um zip com arquivos XML: o zip sai do gravador de kml.js (zipStore) e o XML é escrito aqui. Sem biblioteca.
'use strict';

const DX = { marca: '0B3439', cinza: '56706F', linha: 'A9B8B5', th: 'E3EEEC', lima: 'C3D900', larg: 9638, largP: 15138 };   // larguras úteis em 1/20 de ponto (A4 retrato e paisagem)
const dxEsc = s => String(s ?? '').replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\ufffe\uffff]/g, '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const dxTxt = s => s.replace(/\ufe0f/g, '');
const dxCor = c => { const h = String(c || '').replace('#', ''); return /^[0-9a-f]{3}$/i.test(h) ? [...h].map(x => x + x).join('').toUpperCase() : /^[0-9a-f]{6}$/i.test(h) ? h.toUpperCase() : null; };
const dxEMU = pt => Math.round(pt * 12700);

// ---------- trechos, parágrafos e tabelas ----------
function dxRun(t, s = {}) {
  const cor = dxCor(s.color), fundo = dxCor(s.background), sz = s.fontSize ? Math.round(s.fontSize * 2) : 0;
  const pr = (s.link ? '<w:rStyle w:val="Hyperlink"/>' : '') + (s.bold ? '<w:b/>' : '') + (s.italics ? '<w:i/>' : '') + (cor && !s.link ? `<w:color w:val="${cor}"/>` : '') + (sz ? `<w:sz w:val="${sz}"/><w:szCs w:val="${sz}"/>` : '') + (fundo ? `<w:shd w:val="clear" w:color="auto" w:fill="${fundo}"/>` : '') + (s.sup || s.sub ? `<w:vertAlign w:val="${s.sup ? 'superscript' : 'subscript'}"/>` : '');
  return `<w:r>${pr ? `<w:rPr>${pr}</w:rPr>` : ''}${String(t).split('\n').map(x => x ? `<w:t xml:space="preserve">${dxEsc(x)}</w:t>` : '').join('<w:br/>')}</w:r>`;
}
function dxRuns(rs, ctx, base = {}) {
  return rs.map(r => { const x = dxRun(r.text, { ...base, ...r }); if (!r.link) return x;
    const id = 'rId' + (ctx.rels.push(['hyperlink', r.link, true]) + 100); return `<w:hyperlink r:id="${id}">${x}</w:hyperlink>`; }).join('');
}
// o = { estilo, num: [numId, nível], pPr extras já na ordem do Word: junto, quebra, borda, fundo, esp, rec, alin }
function dxP(corpo, o = {}) {
  const pr = (o.estilo ? `<w:pStyle w:val="${o.estilo}"/>` : '') + (o.junto ? '<w:keepNext/>' : '') + (o.quebra ? '<w:pageBreakBefore/>' : '') + (o.num ? `<w:numPr><w:ilvl w:val="${o.num[1] || 0}"/><w:numId w:val="${o.num[0]}"/></w:numPr>` : '') + (o.borda || '') + (o.fundo ? `<w:shd w:val="clear" w:color="auto" w:fill="${o.fundo}"/>` : '') + (o.esp ? `<w:spacing w:before="${o.esp[0]}" w:after="${o.esp[1]}"/>` : '') + (o.rec ? `<w:ind w:left="${o.rec}"/>` : '') + (o.alin ? `<w:jc w:val="${o.alin}"/>` : '') + (o.secao || '');
  return `<w:p>${pr ? `<w:pPr>${pr}</w:pPr>` : ''}${corpo}</w:p>`;
}
const dxVazio = (pt = 4) => `<w:p><w:pPr><w:spacing w:before="0" w:after="0" w:line="${pt * 20}" w:lineRule="exact"/></w:pPr></w:p>`;
const dxBordas = (tag, lados) => `<w:${tag}>${lados.map(([l, sz, cor]) => `<w:${l} w:val="${sz ? 'single' : 'nil'}"${sz ? ` w:sz="${sz}" w:space="0" w:color="${cor || DX.linha}"` : ''}/>`).join('')}</w:${tag}>`;
const DX_TODAS = ['top', 'left', 'bottom', 'right', 'insideH', 'insideV'];
// linhas = [{ cel: [{ xml, w, vao, fundo, borda }], cab, alt }]
function dxTabela(cols, linhas, { borda = 4, margem = 80, fixo = true } = {}) {
  return `<w:tbl><w:tblPr><w:tblW w:w="${cols.reduce((a, b) => a + b, 0)}" w:type="dxa"/>${dxBordas('tblBorders', DX_TODAS.map(l => [l, borda]))}${fixo ? '<w:tblLayout w:type="fixed"/>' : ''}<w:tblCellMar><w:top w:w="40" w:type="dxa"/><w:left w:w="${margem}" w:type="dxa"/><w:bottom w:w="40" w:type="dxa"/><w:right w:w="${margem}" w:type="dxa"/></w:tblCellMar></w:tblPr><w:tblGrid>${cols.map(w => `<w:gridCol w:w="${w}"/>`).join('')}</w:tblGrid>${linhas.map(l => `<w:tr><w:trPr><w:cantSplit/>${l.alt ? `<w:trHeight w:val="${l.alt}" w:hRule="atLeast"/>` : ''}${l.cab ? '<w:tblHeader/>' : ''}</w:trPr>${l.cel.map(c => `<w:tc><w:tcPr><w:tcW w:w="${c.w}" w:type="dxa"/>${c.vao > 1 ? `<w:gridSpan w:val="${c.vao}"/>` : ''}${c.borda || ''}${c.fundo ? `<w:shd w:val="clear" w:color="auto" w:fill="${c.fundo}"/>` : ''}</w:tcPr>${c.xml || '<w:p/>'}</w:tc>`).join('')}</w:tr>`).join('')}</w:tbl>`;
}
function dxImagem(src, wPt, hPt, alt, ctx) {
  const m = /^data:image\/(png|jpe?g);base64,/i.exec(src || ''); if (!m) return '';
  const n = ctx.midia.length + 1, arq = `imagem${n}.${/png/i.test(m[1]) ? 'png' : 'jpeg'}`; ctx.midia.push(['word/media/' + arq, dataURLbytes(src)]);
  const id = 'rId' + (ctx.rels.push(['image', 'media/' + arq]) + 100), cx = dxEMU(wPt), cy = dxEMU(hPt), a = dxEsc(alt || 'Figura');
  return `<w:r><w:drawing><wp:inline distT="0" distB="0" distL="0" distR="0"><wp:extent cx="${cx}" cy="${cy}"/><wp:docPr id="${n}" name="Figura ${n}" descr="${a}"/><a:graphic xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main"><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:pic xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:nvPicPr><pic:cNvPr id="${n}" name="${arq}" descr="${a}"/><pic:cNvPicPr/></pic:nvPicPr><pic:blipFill><a:blip r:embed="${id}"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill><pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="${cx}" cy="${cy}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr></pic:pic></a:graphicData></a:graphic></wp:inline></w:drawing></w:r>`;
}

// ---------- HTML → Word (mesmas regras de leitura do pdf.js) ----------
const dxLinhas = (n, st) => aparar(linhas(n, st, dxTxt));
function dxBlocos(el, ctx) {
  const out = []; let run = [];
  const fecha = () => { const t = aparar(run); run = []; if (t.length) out.push(dxP(dxRuns(t, ctx), { ...ctx.par })); };
  for (const n of el.childNodes) {
    if (n.nodeType === 1 && (PDF_PULA.has(n.tagName) || n.hidden || n.matches('.capa,.prancha,.so-tela,[data-pranchas]'))) continue;
    if (!ehBloco(n)) { if (n.nodeType === 3 || n.nodeType === 1) run.push(...linhas({ childNodes: [n] }, ctx.st, dxTxt)); continue; }
    fecha(); out.push(...dxBloco(n, ctx));
  }
  fecha(); return out;
}
function dxTitulo(n, nivel, ctx, o = {}) {
  const t = dxLinhas(n), txt = t.map(x => x.text).join(''); if (!t.length) return '';
  if (nivel > 1) return dxP(dxRuns(t, ctx), { estilo: 'Heading' + nivel, ...o });
  const b = ctx.sumario.push(txt); return dxP(`<w:bookmarkStart w:id="${b}" w:name="_Toc${1000 + b}"/>${dxRuns(t, ctx)}<w:bookmarkEnd w:id="${b}"/>`, { estilo: 'Heading1', ...o });
}
function dxLegenda(n, ctx) {   // quadradinho colorido + texto
  return [...n.querySelectorAll(':scope > span')].map(sp => { const i = sp.querySelector('i'), cor = i ? corCSS(i.style.backgroundColor) || corCSS(getComputedStyle(i).backgroundColor) || '#999999' : '#999999';
    return dxP(dxRun('■ ', { color: cor, fontSize: 9 }) + dxRun(sp.textContent.trim(), { fontSize: 7.5 }), { esp: [0, 0] }); });
}
function dxBarra(n) {   // rampa de cores: blocos coloridos lado a lado
  const cs = ((n.style.background || getComputedStyle(n).backgroundImage).match(/rgb\([^)]+\)/g) || []).map(c => c.match(/\d+/g).map(Number)); if (!cs.length) return [];
  const K = 24; return [dxP(Array.from({ length: K }, (_, k) => { const x = k / (K - 1) * (cs.length - 1), i = Math.min(cs.length - 2, Math.floor(x)), a = cs[Math.max(0, i)], b = cs[Math.max(0, i) + 1] || a, f = x - Math.max(0, i); return dxRun('█', { color: a.map((v, j) => Math.round(v + (b[j] - v) * f).toString(16).padStart(2, '0')).join(''), fontSize: 7 }); }).join(''), { esp: [20, 0] })];
}
function dxGrade(figs, ctx) {   // fotos e mapas em duas colunas
  const W = Math.floor(ctx.larg / 2), cel = f => { if (!f) return { w: W, xml: '<w:p/>' }; const im = f.querySelector('img'), cap = f.querySelector('figcaption'); let x = '';
    if (im) { const w = W / 20 - 10, h = w * (+im.dataset.h || 3) / (+im.dataset.w || 4), k = Math.min(1, 230 / h); x += dxP(dxImagem(im.src, w * k, h * k, im.alt || (cap ? cap.textContent.trim() : ''), ctx), { junto: !!cap, esp: [0, 40] }); }
    if (cap) x += dxP(dxRuns(dxLinhas(cap), ctx), { estilo: 'Legenda' }); return { w: W, xml: x || '<w:p/>' }; };
  const L_ = []; for (let i = 0; i < figs.length; i += 2) L_.push({ cel: [cel(figs[i]), cel(figs[i + 1])] });
  return L_.length ? [dxTabela([W, W], L_, { borda: 0 }), dxVazio(8)] : [];
}
function dxBloco(n, ctx) {
  const tg = n.tagName, c = n.classList;
  if (c.contains('leg')) return dxLegenda(n, ctx);
  if (c.contains('leg-barra')) return dxBarra(n);
  if (c.contains('leg-ext')) return [dxP(dxRun([...n.children].map(x => x.textContent).join('  a  '), { fontSize: 7.5 }), { esp: [0, 40] })];
  if (c.contains('assin')) { const k = n.children.length || 1, w = Math.floor(ctx.larg / k);
    return [dxVazio(40), dxTabela(Array(k).fill(w), [{ cel: [...n.children].map(d => ({ w, xml: dxP(dxRuns(dxLinhas(d, { fontSize: 9 }), ctx), { alin: 'center', borda: `<w:pBdr><w:top w:val="single" w:sz="6" w:space="4" w:color="000000"/></w:pBdr>` }) })) }], { borda: 0, margem: 160 }), dxVazio(10)]; }
  if (c.contains('nota-ed')) return [dxP(dxRuns(dxLinhas(n), ctx), { estilo: 'NotaEdicao' })];
  if (c.contains('mapas-rel') || c.contains('pr-fotos')) return dxGrade([...n.querySelectorAll(':scope > figure')], ctx);
  if (tg === 'H1' || tg === 'H2') return [dxTitulo(n, 1, ctx, ctx.quebra ? { quebra: !(ctx.quebra = false) } : {})];
  if (tg === 'H3' || tg === 'H4' || tg === 'SUMMARY') return [dxTitulo(n, 2, ctx)];
  if (tg === 'HR') return [];
  if (tg === 'P') { const t = dxLinhas(n, ctx.st); if (!t.length) return []; const st = c.contains('fonte') ? 'Fonte' : c.contains('cap') ? 'Caption' : ''; return [dxP(dxRuns(t, ctx), st && !ctx.cel ? { estilo: st, junto: st === 'Caption' } : { ...ctx.par })]; }
  if (tg === 'UL' || tg === 'OL') {
    const num = tg === 'OL' ? ++ctx.cont.ols + 1 : 1, nv = Math.min(2, ctx.nivel || 0), out = [];
    for (const li of n.children) { if (li.tagName !== 'LI') continue; const sub = [...li.children].filter(x => /^(UL|OL|TABLE)$/.test(x.tagName)), t = aparar(linhas({ childNodes: [...li.childNodes].filter(x => !sub.includes(x)) }, ctx.st, dxTxt));
      if (t.length) out.push(dxP(dxRuns(t, ctx), { estilo: ctx.cel ? '' : 'ListParagraph', num: [num, nv], ...(ctx.cel ? { esp: [0, 0] } : {}) })); for (const s of sub) out.push(...dxBloco(s, { ...ctx, nivel: nv + 1 })); }
    return out;
  }
  if (tg === 'TABLE') return dxTabelaHTML(n, ctx);
  if (tg === 'IMG' || tg === 'FIGURE') {
    const im = tg === 'IMG' ? n : n.querySelector('img'), cap = tg === 'FIGURE' && n.querySelector('figcaption'), out = [];
    if (im) { const t = tamanhoImg(im, ctx.larg / 20), leg = cap ? cap.textContent.trim() : ''; out.push(dxP(dxImagem(im.src, t.width, t.height, im.alt || leg, ctx), { alin: 'center', junto: !!cap, esp: [80, 40] })); }
    if (cap) out.push(dxP(dxRuns(dxLinhas(cap), ctx), { estilo: 'Legenda', alin: 'center' })); return out;
  }
  if (c.contains('anexo') || c.contains('pr-indice')) ctx.quebra = true;   // anexos começam em página nova
  return dxBlocos(n, ctx);
}
function dxTabelaHTML(t, ctx) {
  const med = medirTabela(t, ctx.larg / 20); if (!med) return [];
  const { rows, nc, fs, wid, cab } = med, soma = wid.reduce((a, b) => a + b, 0), cols = wid.map(w => Math.max(120, Math.round(w / soma * ctx.larg)));
  const L_ = rows.map((r, i) => { const grupo = r.classList.contains('grupo'), cel = []; let j = 0;
    for (const c of r.cells) { const vao = Math.min(c.colSpan || 1, nc - j), w = cols.slice(j, j + vao).reduce((a, b) => a + b, 0), th = c.tagName === 'TH';
      const alin = c.classList.contains('n') ? 'right' : c.classList.contains('c') ? 'center' : '', st = { fontSize: fs, ...(th || grupo ? { bold: true } : {}), ...(th ? { color: DX.marca } : {}) };
      const xml = dxBlocos(c, { ...ctx, larg: w, cel: true, st, par: { esp: [0, 0], ...(alin ? { alin } : {}), ...(i < cab ? { junto: true } : {}) } });
      cel.push({ w, vao, xml: xml.length ? xml.join('') + (xml.at(-1).startsWith('<w:tbl') ? '<w:p/>' : '') : '', fundo: th ? DX.th : grupo ? 'F1F5F4' : '' }); j += vao; }
    if (j < nc) cel.push({ w: cols.slice(j).reduce((a, b) => a + b, 0), vao: nc - j, xml: '' });
    return { cel, cab: i < cab && cab < rows.length }; });
  return [dxTabela(cols, L_), dxVazio(8)];
}

// ---------- capa e pranchas ----------
function dxCapa(capa, info, ctx) {
  const q = s => capa && capa.querySelector(s), tx = s => q(s) ? q(s).textContent.trim() : '', T = (t, s, o) => dxP(dxRun(t, s), o), L_ = ctx.larg;
  const extra = capa ? [...capa.querySelectorAll('p:not([class]), .capa-im, .capa-proc')].flatMap(p => dxLinhas(p).map(x => x.text).join('').split('\n')).map(t => t.trim()).filter(t => t && !/^_+$/.test(t)) : [];
  const topo = T('GEO HORUS', { color: '#ffffff', bold: true, fontSize: 14 }, { esp: [200, 0] }) + T('Geotecnologia e Meio Ambiente', { color: '#cfe0dd', fontSize: 10 }, { esp: [0, 1600] }) + dxP(dxRun(tx('h1') || info.titulo, { color: '#ffffff' }), { estilo: 'Title' }) + dxP(dxRun(tx('.capa-sub'), { color: DX.lima }), { estilo: 'Subtitle', esp: [60, 400] });
  const id = [130 * 20, L_ - 130 * 20];
  return [dxTabela([L_], [{ alt: 4600, cel: [{ w: L_, xml: topo, fundo: DX.marca, borda: dxBordas('tcBorders', [['bottom', 36, DX.lima]]) }] }], { borda: 0, margem: 340 }), dxVazio(60),
    ...extra.map(t => T(t, { bold: true, color: DX.marca, fontSize: 13 }, { esp: [0, 80] })), dxVazio(16),
    dxTabela(id, (info.ident || []).map(([k, v]) => ({ cel: [{ w: id[0], xml: T(k, { color: DX.cinza, fontSize: 9.5 }, { esp: [60, 60] }) }, { w: id[1], xml: T(String(v), { bold: true, fontSize: 10 }, { esp: [60, 60] }) }].map(c => ({ ...c, borda: dxBordas('tcBorders', [['bottom', 4]]) })) })), { borda: 0 }), dxVazio(16),
    tx('.capa-nota') ? T(tx('.capa-nota'), { fontSize: 9, color: '#444444' }, { esp: [0, 80] }) : '',
    T([info.autor ? 'Responsável técnico: ' + info.autor : 'Gerado na plataforma Regenera · GEO HORUS', tx('.capa-data')].filter(Boolean).join(' · '), { fontSize: 9, color: DX.cinza })];
}
function dxPranchas(folhas, ctx) {   // uma página em paisagem por mapa; legenda, referência e carimbo em tabela editável
  const W = ctx.larg, cols = [Math.round(W * .37), Math.round(W * .28)]; cols.push(W - cols[0] - cols[1]);
  return folhas.flatMap((p, k) => {
    const leg = document.createElement('div'); leg.innerHTML = p.leg || ''; leg.style.cssText = 'position:absolute;left:-9999px;top:0'; document.body.appendChild(leg);
    let legX; try { legX = dxBlocos(leg, { ...ctx, larg: cols[0], cel: true, st: { fontSize: 7.5 }, par: { esp: [0, 0] } }).join(''); } finally { leg.remove(); }
    const t = (s, o = {}, e = [0, 0]) => dxP(dxRun(s, { fontSize: 7.5, ...o }), { esp: e }), tit = o => t(o, { bold: true, color: DX.marca });
    const car = t('GEO HORUS', { bold: true, color: DX.marca, fontSize: 9 }) + t(`Mapa ${k + 1}: ${p.titulo}`, { bold: true, fontSize: 8 }) + p.carimbo.map(([a, b]) => dxP(dxRun(a + ': ', { fontSize: 7.5, color: '#555555' }) + dxRun(String(b), { fontSize: 7.5 }), { esp: [0, 0] })).join('');
    const w = Math.min(W / 20, 365 * p.w / p.h), h = w * p.h / p.w;
    return [dxP(dxRun(`Mapa ${k + 1}. ${p.titulo}`), { estilo: 'Heading2', quebra: k > 0, junto: true, esp: [0, 60] }), dxP(dxImagem(p.img, w, h, `Mapa ${k + 1}: ${p.titulo}`, ctx), { alin: 'center', junto: true, esp: [0, 60] }),
      dxTabela(cols, [{ cel: [{ w: cols[0], xml: tit('Legenda') + legX }, { w: cols[1], xml: tit('Referência') + t(p.ref) + t(`Escala aproximada 1:${p.escala.toLocaleString('pt-BR')} com o mapa impresso em 277 mm de largura; em outro tamanho, use a escala gráfica`) + t('Fonte: ' + p.fonte, { color: '#444444' }) }, { w: cols[2], xml: car }] }]), dxVazio(1)];
  });
}
function dxSumario(tit) {   // campo de sumário do Word já com os títulos; as páginas entram em "Atualizar campo"
  const campo = t => `<w:r><w:fldChar w:fldCharType="${t}"/></w:r>`;
  const lin = tit.map((t, i) => `<w:hyperlink w:anchor="_Toc${1001 + i}">${dxRun(t)}</w:hyperlink>`);
  return [dxP(dxRun('Sumário'), { estilo: 'TituloSumario', quebra: true }), dxP(campo('begin') + '<w:r><w:instrText xml:space="preserve"> TOC \\o "1-1" \\h \\z \\u </w:instrText></w:r>' + campo('separate') + dxRun('Para ver o número das páginas no Word: botão direito aqui, Atualizar campo.', { fontSize: 8, color: '#56706F', italics: true }), { estilo: 'TOC1' }), ...lin.map((x, i) => dxP(x + (i === lin.length - 1 ? campo('end') : ''), { estilo: 'TOC1' }))].join('');
}

// ---------- partes fixas do arquivo ----------
const DX_NS = 'xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing"';
const DX_XML = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n', DX_REL = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships/';
function dxEstilos() {
  const e = (id, nome, base, seg, pPr, rPr, extra = '') => `<w:style w:type="paragraph" ${/^(Heading|Title|Subtitle|Caption|TOC|ListP|Header|Footer)/.test(id) ? '' : 'w:customStyle="1" '}w:styleId="${id}"><w:name w:val="${nome}"/><w:basedOn w:val="${base}"/>${seg ? `<w:next w:val="${seg}"/>` : ''}${extra}<w:qFormat/><w:pPr>${pPr}</w:pPr><w:rPr>${rPr}</w:rPr></w:style>`;
  const sz = n => `<w:sz w:val="${n * 2}"/><w:szCs w:val="${n * 2}"/>`, cor = c => `<w:color w:val="${c}"/>`;
  return `${DX_XML}<w:styles ${DX_NS}><w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="Arial" w:hAnsi="Arial" w:eastAsia="Arial" w:cs="Arial"/>${sz(10.5)}<w:lang w:val="pt-BR" w:eastAsia="pt-BR" w:bidi="ar-SA"/></w:rPr></w:rPrDefault><w:pPrDefault><w:pPr><w:spacing w:after="120" w:line="264" w:lineRule="auto"/></w:pPr></w:pPrDefault></w:docDefaults>
  <w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/><w:qFormat/></w:style><w:style w:type="character" w:default="1" w:styleId="DefaultParagraphFont"><w:name w:val="Default Paragraph Font"/><w:uiPriority w:val="1"/><w:semiHidden/></w:style>
  <w:style w:type="table" w:default="1" w:styleId="TableNormal"><w:name w:val="Normal Table"/><w:uiPriority w:val="99"/><w:semiHidden/><w:tblPr><w:tblInd w:w="0" w:type="dxa"/><w:tblCellMar><w:top w:w="0" w:type="dxa"/><w:left w:w="108" w:type="dxa"/><w:bottom w:w="0" w:type="dxa"/><w:right w:w="108" w:type="dxa"/></w:tblCellMar></w:tblPr></w:style>
  <w:style w:type="character" w:styleId="Hyperlink"><w:name w:val="Hyperlink"/><w:rPr><w:color w:val="1F5F8B"/><w:u w:val="single"/></w:rPr></w:style>
  ${e('Title', 'Title', 'Normal', 'Normal', '<w:spacing w:before="0" w:after="60" w:line="240" w:lineRule="auto"/>', `<w:b/>${cor(DX.marca)}${sz(30)}`)}
  ${e('Subtitle', 'Subtitle', 'Normal', 'Normal', '<w:spacing w:before="0" w:after="120"/>', `${cor(DX.cinza)}${sz(13)}`)}
  ${e('Heading1', 'heading 1', 'Normal', 'Normal', `<w:keepNext/><w:keepLines/><w:pBdr><w:bottom w:val="single" w:sz="10" w:space="2" w:color="${DX.marca}"/></w:pBdr><w:spacing w:before="320" w:after="120"/><w:outlineLvl w:val="0"/>`, `<w:b/>${cor(DX.marca)}${sz(14)}`)}
  ${e('Heading2', 'heading 2', 'Normal', 'Normal', '<w:keepNext/><w:keepLines/><w:spacing w:before="200" w:after="80"/><w:outlineLvl w:val="1"/>', `<w:b/>${cor(DX.marca)}${sz(11.5)}`)}
  ${e('Caption', 'caption', 'Normal', 'Normal', '<w:keepNext/><w:spacing w:before="160" w:after="60"/>', `<w:b/>${cor(DX.marca)}${sz(9.5)}`)}
  ${e('Legenda', 'Legenda de figura', 'Normal', 'Normal', '<w:spacing w:before="0" w:after="160"/>', `${cor('333333')}${sz(8.5)}`)}
  ${e('Fonte', 'Fonte e observação', 'Normal', 'Normal', '<w:spacing w:before="0" w:after="120"/>', `${cor('555555')}${sz(8.5)}`)}
  ${e('NotaEdicao', 'Nota para o técnico', 'Normal', 'Normal', '<w:pBdr><w:left w:val="single" w:sz="24" w:space="6" w:color="D4A800"/></w:pBdr><w:shd w:val="clear" w:color="auto" w:fill="FFF8D6"/><w:spacing w:before="60" w:after="160"/><w:ind w:left="160"/>', sz(9))}
  ${e('ListParagraph', 'List Paragraph', 'Normal', '', '<w:spacing w:after="60"/>', '')}
  ${e('TituloSumario', 'Título do sumário', 'Normal', 'Normal', '<w:spacing w:before="0" w:after="160"/>', `<w:b/>${cor(DX.marca)}${sz(14)}`)}
  ${e('TOC1', 'toc 1', 'Normal', 'Normal', `<w:tabs><w:tab w:val="right" w:leader="dot" w:pos="${DX.larg}"/></w:tabs><w:spacing w:after="60"/>`, sz(10))}
  ${e('Header', 'header', 'Normal', '', '<w:spacing w:after="0"/>', `${cor(DX.cinza)}${sz(8)}`)}${e('Footer', 'footer', 'Normal', '', '<w:spacing w:after="0"/>', `${cor(DX.cinza)}${sz(8)}`)}</w:styles>`;
}
function dxNumeracao(ols) {
  const niv = (f, t) => [0, 1, 2].map(k => `<w:lvl w:ilvl="${k}"><w:start w:val="1"/><w:numFmt w:val="${f}"/><w:lvlText w:val="${f === 'bullet' ? ['•', '–', '•'][k] : t.replace('1', k + 1)}"/><w:lvlJc w:val="left"/><w:pPr><w:ind w:left="${360 * (k + 1)}" w:hanging="260"/></w:pPr></w:lvl>`).join('');
  return `${DX_XML}<w:numbering ${DX_NS}><w:abstractNum w:abstractNumId="0"><w:multiLevelType w:val="hybridMultilevel"/>${niv('bullet')}</w:abstractNum><w:abstractNum w:abstractNumId="1"><w:multiLevelType w:val="hybridMultilevel"/>${niv('decimal', '%1.')}</w:abstractNum><w:num w:numId="1"><w:abstractNumId w:val="0"/></w:num>${Array.from({ length: ols }, (_, i) => `<w:num w:numId="${i + 2}"><w:abstractNumId w:val="1"/><w:lvlOverride w:ilvl="0"><w:startOverride w:val="1"/></w:lvlOverride></w:num>`).join('')}</w:numbering>`;
}
function dxCabRod(tag, larg, esq, dir) {
  const linha = tag === 'hdr' ? `<w:pBdr><w:bottom w:val="single" w:sz="6" w:space="4" w:color="${DX.marca}"/></w:pBdr>` : '';
  return `${DX_XML}<w:${tag} ${DX_NS}><w:p><w:pPr><w:pStyle w:val="${tag === 'hdr' ? 'Header' : 'Footer'}"/>${linha}<w:tabs><w:tab w:val="right" w:pos="${larg}"/></w:tabs></w:pPr>${esq}<w:r><w:tab/></w:r>${dir}</w:p></w:${tag}>`;
}
const dxCampo = c => `<w:r><w:fldChar w:fldCharType="begin"/></w:r><w:r><w:instrText xml:space="preserve"> ${c} </w:instrText></w:r><w:r><w:fldChar w:fldCharType="separate"/></w:r><w:r><w:t>1</w:t></w:r><w:r><w:fldChar w:fldCharType="end"/></w:r>`;

// ---------- monta e baixa ----------
async function montarWord({ html, titulo, ident, folhas = [], autor = '', passo = () => {} }) {
  passo('Preparando figuras…');
  const box = document.createElement('div'); box.style.cssText = 'position:absolute;left:-12000px;top:0;width:760px;background:#fff'; box.innerHTML = html; document.body.appendChild(box);
  try {
    await prepararImagens(box);
    passo('Montando o Word…');
    const ctx = { larg: DX.larg, rels: [], midia: [], sumario: [], st: {}, par: {}, quebra: true, cont: { ols: 0 } }, hoje = new Date();
    const capa = dxCapa(box.querySelector('section.capa'), { titulo, ident, autor }, ctx), corpo = dxBlocos(box, ctx).join('');
    const pr = folhas.length ? dxPranchas(folhas, { ...ctx, larg: DX.largP }).join('') : '';
    const sec = (h, f, tam, mar, capa_) => `<w:sectPr><w:headerReference w:type="default" r:id="${h}"/><w:footerReference w:type="default" r:id="${f}"/><w:pgSz ${tam}/><w:pgMar ${mar}/>${capa_ ? '<w:titlePg/>' : ''}</w:sectPr>`;
    const retrato = sec('rId3', 'rId4', 'w:w="11906" w:h="16838"', 'w:top="1360" w:right="1134" w:bottom="1134" w:left="1134" w:header="600" w:footer="500" w:gutter="0"', true);
    const paisagem = sec('rId5', 'rId6', 'w:w="16838" w:h="11906" w:orient="landscape"', 'w:top="1000" w:right="850" w:bottom="800" w:left="850" w:header="460" w:footer="380" w:gutter="0"');
    const doc = `${DX_XML}<w:document ${DX_NS}><w:body>${capa.join('')}${dxSumario(ctx.sumario)}${corpo}${pr ? dxP('', { esp: [0, 0], secao: retrato }) + pr + paisagem : retrato}</w:body></w:document>`;
    const esq = dxRun('GEO HORUS', { bold: true, color: DX.marca }) + dxRun('   Regenera'), rod = dxRun((autor ? autor + ' · ' : '') + 'gerado na plataforma Regenera (geohorus.com) em ' + hoje.toLocaleDateString('pt-BR')), pag = dxRun('Página ') + dxCampo('PAGE') + dxRun(' de ') + dxCampo('NUMPAGES');
    const rel = (id, t, alvo, fora) => `<Relationship Id="${id}" Type="${DX_REL}${t}" Target="${dxEsc(alvo)}"${fora ? ' TargetMode="External"' : ''}/>`, RELS = c => `${DX_XML}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${c}</Relationships>`;
    const W = 'application/vnd.openxmlformats-officedocument.wordprocessingml.', enc = new TextEncoder();
    const partes = [
      ['[Content_Types].xml', `${DX_XML}<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Default Extension="png" ContentType="image/png"/><Default Extension="jpeg" ContentType="image/jpeg"/>${[['document', 'document.main'], ['styles', 'styles'], ['numbering', 'numbering'], ['settings', 'settings'], ['header1', 'header'], ['footer1', 'footer'], ['header2', 'header'], ['footer2', 'footer']].map(([a, t]) => `<Override PartName="/word/${a}.xml" ContentType="${W}${t}+xml"/>`).join('')}<Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/></Types>`],
      ['_rels/.rels', RELS(rel('rId1', 'officeDocument', 'word/document.xml') + '<Relationship Id="rId2" Type="http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties" Target="docProps/core.xml"/>')],
      ['docProps/core.xml', `${DX_XML}<cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:dcterms="http://purl.org/dc/terms/" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"><dc:title>${dxEsc(titulo)}</dc:title><dc:creator>${dxEsc(autor || 'Regenera · GEO HORUS')}</dc:creator><dc:language>pt-BR</dc:language><dcterms:created xsi:type="dcterms:W3CDTF">${hoje.toISOString().slice(0, 19)}Z</dcterms:created></cp:coreProperties>`],
      ['word/document.xml', doc], ['word/styles.xml', dxEstilos()], ['word/numbering.xml', dxNumeracao(ctx.cont.ols)],
      ['word/settings.xml', `${DX_XML}<w:settings ${DX_NS}><w:zoom w:percent="100"/><w:defaultTabStop w:val="708"/><w:compat><w:compatSetting w:name="compatibilityMode" w:uri="http://schemas.microsoft.com/office/word" w:val="15"/></w:compat></w:settings>`],
      ['word/header1.xml', dxCabRod('hdr', DX.larg, esq, dxRun(titulo))], ['word/footer1.xml', dxCabRod('ftr', DX.larg, rod, pag)], ['word/header2.xml', dxCabRod('hdr', DX.largP, esq, dxRun(titulo))], ['word/footer2.xml', dxCabRod('ftr', DX.largP, rod, pag)],
      ['word/_rels/document.xml.rels', RELS(rel('rId1', 'styles', 'styles.xml') + rel('rId2', 'numbering', 'numbering.xml') + rel('rId3', 'header', 'header1.xml') + rel('rId4', 'footer', 'footer1.xml') + rel('rId5', 'header', 'header2.xml') + rel('rId6', 'footer', 'footer2.xml') + rel('rId7', 'settings', 'settings.xml') + ctx.rels.map(([t, alvo, fora], i) => rel('rId' + (i + 101), t, alvo, fora)).join(''))],
    ].map(([n, x]) => [n, enc.encode(x)]);
    return zipStore([...partes, ...ctx.midia], W + 'document');
  } finally { box.remove(); }
}
async function baixarWord(o) {
  const blob = await montarWord(o); (o.passo || (() => {}))('Gravando o arquivo…');
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = o.arquivo; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 4000);
}
