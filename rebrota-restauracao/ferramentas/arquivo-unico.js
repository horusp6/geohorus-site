/* Junta o jogo num HTML só (para testar no computador com dois cliques, sem servidor).
   Uso: node ferramentas/arquivo-unico.js saida.html [previa]
   "previa" é para página que não pode acessar outros sites: avisa que só os exemplos abrem. */
'use strict';
const fs = require('fs'), path = require('path'), R = path.join(__dirname, '..'), le = f => fs.readFileSync(path.join(R, f)), b64 = f => le(f).toString('base64');
let h = le('index.html').toString(); const css = le('css/prad.css').toString().replace('../fontes/RebrotaPlaca.ttf', 'data:font/ttf;base64,' + b64('fontes/RebrotaPlaca.ttf'));
h = h.replace(/<link rel="(canonical|icon|apple-touch-icon)"[^>]*>\n/g, '').replace(/<meta property="og:[^>]*>\n/g, '').replace(/<link rel="stylesheet"[^>]*>/, () => `<style>${css}</style>`);
h = h.replace(/<script src="(js\/[^"]+)"><\/script>/g, (_, f) => f === 'js/iniciar.js' ? `<script>PradGestao.abrir({el: document.getElementById('jogo'), imagens: {'atlas.webp': 'data:image/webp;base64,${b64('img/atlas.webp')}', ${['partes', 'banco', 'pote', 'maos', 'zuza'].map(n => `'${n}.webp': 'data:image/webp;base64,${b64(`img/${n}.webp`)}'`).join(', ')}}});</script>` : `<script>${le(f).toString().replace(/<\/script/gi, '<\\/script')}</script>`);
if (process.argv[3] === 'previa') h = h.replace('<div id="jogo"></div>', '<div id="jogo"></div>\n<script>window.PRAD_PREVIA = 1;</script>')
  .replace('</title>', ' (prévia com área real)</title>\n<meta name="claude:search" content="Jogo de restauração ecológica em português, visto de cima, em que se traz uma área real de satélite, lê o diagnóstico (mata, capim, córrego, relevo) e se planta um hectare. Prévia com três exemplos prontos. Simulador de PRAD e reflorestamento.">');
fs.writeFileSync(process.argv[2], h); console.log(process.argv[2], (h.length / 1e6).toFixed(1) + ' MB');
