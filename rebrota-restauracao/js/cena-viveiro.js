/* Cena do viveiro, em isométrica, desenhada por código com as peças do Rebrota (mudas, bancadas, ferramentas). */
(function (raiz) {
'use strict';
raiz.PradViveiro = function (tela, folha) {
  const g = tela.getContext('2d'), A = PRAD_ARTE, V = {z: 1, areas: []};
  const p = (x, y, h) => [(x - y) * 20, (x + y) * 10 - (h || 0) * 20];
  const spr = (k, X, Y, w, flip) => { const q = A[k]; if (!q) return; const h = w * q[3] / q[2]; if (flip) { g.save(); g.translate(X, Y); g.scale(-1, 1); g.drawImage(folha, q[0], q[1], q[2], q[3], -w / 2, -h, w, h); g.restore(); } else g.drawImage(folha, q[0], q[1], q[2], q[3], X - w / 2, Y - h, w, h); };
  const quad = (pts, cor) => { g.fillStyle = cor; g.beginPath(); pts.forEach((a, i) => i ? g.lineTo(a[0], a[1]) : g.moveTo(a[0], a[1])); g.closePath(); g.fill(); };
  const tile = (k, x, y, s) => { const q = A['c-' + k], a = p(x, y), b = p(x + s, y), c = p(x, y + s); g.save(); g.transform((b[0] - a[0]) / 31, (b[1] - a[1]) / 31, (c[0] - a[0]) / 31, (c[1] - a[1]) / 31, a[0], a[1]); g.drawImage(folha, q[0], q[1], 32, 32, 0, 0, 32, 32); g.restore(); };
  V.quadro = function (G, t, sel) {
    const D = Math.min(raiz.devicePixelRatio || 1, 2.5), w = Math.round(tela.clientWidth * D), h = Math.round(tela.clientHeight * D); if (!w || !h) return; if (tela.width !== w || tela.height !== h) { tela.width = w; tela.height = h; }
    g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#cfe3d4'; g.fillRect(0, 0, w, h); const vis = V.altUtil || 1, lado = V.lado || 1, s = Math.min(w * lado / 470, h * vis / 330); V.s = s; V.ox = w * lado / 2 + 14 * s; V.oy = h * vis * .5 - 116 * s + 34 * D; g.setTransform(s, 0, 0, s, V.ox, V.oy); g.imageSmoothingEnabled = true; V.D = D; V.areas = [];
    const X1 = 11.4, Y1 = 11.4; quad([p(0, Y1), p(X1, Y1), [p(X1, Y1)[0], p(X1, Y1)[1] + 18], [p(0, Y1)[0], p(0, Y1)[1] + 18]], '#8c4630'); quad([p(X1, 0), p(X1, Y1), [p(X1, Y1)[0], p(X1, Y1)[1] + 18], [p(X1, 0)[0], p(X1, 0)[1] + 18]], '#a4553a');
    for (let y = 0; y < 11.4; y += 1.9) for (let x = 0; x < 11.4; x += 1.9) tile(x > 1.8 && x < 9.4 && y > 1.8 ? 'brita' : 'grama' + (1 + (x * 7 + y * 3 | 0) % 3), x, y, 1.9);
    // fundo: casinha, caixa d'água, bancada
    let q = p(1.2, 1.3); spr('p-casinha3', q[0] - 4, q[1] + 16, 92); q = p(5.2, .7); spr('t-caixadagua', q[0], q[1] + 8, 30); q = p(7.4, .9); spr('t-bancada', q[0], q[1] + 10, 52); q = p(9.6, .9); spr('t-composto', q[0], q[1] + 8, 32); q = p(10.6, 2); spr('t-areia', q[0], q[1] + 8, 30); q = p(.8, 5); spr('t-bananeira', q[0], q[1], 34); q = p(.6, 8.2); spr('t-vaso', q[0], q[1], 18); q = p(10.7, 5); spr('t-carrinho', q[0], q[1], 28);
    // canteiros: 4 x 4
    for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) { const n = 15 - (j * 4 + i), l = G.lotes[n], // o primeiro lote fica no canteiro da frente
        x = 2.2 + i * 1.8, y = 2.3 + j * 2.15, bw = 1.4, bh = 1.8, z = .32;
      const a = p(x, y, z), b = p(x + bw, y, z), c = p(x + bw, y + bh, z), d = p(x, y + bh, z), b0 = p(x + bw, y), c0 = p(x + bw, y + bh), d0 = p(x, y + bh);
      quad([d, c, c0, d0], '#6d4527'); quad([b, c, c0, b0], '#8a5a34'); quad([a, b, c, d], l ? '#4a3425' : '#7d6a52'); V.areas.push({l: l ? l.id : 0, pts: [a, b, c0, d0]});
      if (l && sel === l.id) { g.strokeStyle = '#ffe45c'; g.lineWidth = 2; g.beginPath(); [a, b, c, d].forEach((k, m) => m ? g.lineTo(k[0], k[1]) : g.moveTo(k[0], k[1])); g.closePath(); g.stroke(); }
      if (l) { const nx = 3, ny = 4, cheio = Math.min(1, l.n / 90), tub = l.rec !== 'saco'; for (let v = 0; v < ny; v++) for (let u = 0; u < nx; u++) { if ((v * nx + u) / (nx * ny) > cheio + .08) continue; const o = p(x + .25 + u * .44, y + .28 + v * .43, z); const f = l.h < 6 ? 't-tub1' : l.h < 14 ? 't-saco2' : 't-saco3';
          if (l.h < 6) { spr(tub ? 't-tub1' : 't-saco1', o[0], o[1] + 5, 13); if (l.h > 1.5) spr('t-plantula1', o[0], o[1] - 3, 7); } else { spr(tub ? 't-tub2' : f, o[0], o[1] + 5, 14); const k = A[l.sp + '-a'] ? l.sp + '-a' : 't-plantula3'; const H = 8 + Math.min(l.h, 70) * .42, r = A[k]; g.drawImage(folha, r[0], r[1], r[2], r[3], o[0] - H * r[2] / r[3] / 2 * .8, o[1] - 3 - H, H * r[2] / r[3] * .8, H); } }
        const tela_ = l.sombra === 'sempre' || (l.sombra === 'inicio' && !l.pronta && !l.rt); if (tela_) { const hh = 1.9, A1 = p(x - .1, y - .1, hh), B1 = p(x + bw + .1, y - .1, hh), C1 = p(x + bw + .1, y + bh + .1, hh), D1 = p(x - .1, y + bh + .1, hh); g.strokeStyle = '#5b4028'; g.lineWidth = 1.4; g.beginPath(); for (const [u, v0] of [[A1, p(x - .1, y - .1)], [B1, p(x + bw + .1, y - .1)], [C1, p(x + bw + .1, y + bh + .1)], [D1, p(x - .1, y + bh + .1)]]) { g.moveTo(u[0], u[1]); g.lineTo(v0[0], v0[1]); } g.stroke(); quad([A1, B1, C1, D1], 'rgba(24,46,30,.5)'); }
        if (l.pronta) { const o = p(x + bw / 2, y + bh / 2, 2.2 + Math.min(l.h, 70) / 60 + Math.sin(t * 3 + n) * .06); g.fillStyle = l.rust ? '#3f9a4a' : '#e2a52b'; g.beginPath(); g.arc(o[0], o[1], 6, 0, 7); g.fill(); g.fillStyle = '#fff'; g.font = 'bold 9px sans-serif'; g.textAlign = 'center'; g.fillText(l.rust ? '✓' : '!', o[0], o[1] + 3.2); } } }
  };
  V.achar = (px, py) => { const X = (px * V.D - V.ox) / V.s, Y = (py * V.D - V.oy) / V.s; let r = 0; for (const a of V.areas) { let d = false; const q = a.pts; for (let i = 0, j = q.length - 1; i < q.length; j = i++) if ((q[i][1] > Y - 0) !== (q[j][1] > Y) && X < (q[j][0] - q[i][0]) * (Y - q[i][1]) / (q[j][1] - q[i][1]) + q[i][0]) d = !d; if (d) r = a.l || -1; } return r; };
  return V;
};
})(typeof self !== 'undefined' ? self : this);
