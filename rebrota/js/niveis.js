"use strict";
/* ---------- níveis e habilidades (versão 1.8, prompt 10) ----------
   O nível máximo subiu de 15 para 20 (NVMAX em jogo.js): 19 pontos por nível + 2 pontos das metas = 21, o bastante para as
   8 habilidades (18 pontos) com 3 de sobra. A aba Nível mostra a tabela do que falta. */
function contaPontos(){const nec=Object.values(HAB).reduce((a,h)=>a+h.max,0),usados=Object.entries(HAB).reduce((a,[k,h])=>a+Math.min(h.max,G.hab[k]||0),0);
 const porNivel=Math.max(0,NVMAX-G.nivel);const metasPend=(typeof METAS!=='undefined'?METAS:[]).filter(m=>m.premio&&m.premio.pts&&!(G.metas&&G.metas[m.t])).reduce((a,m)=>a+m.premio.pts,0);
 return {nec,usados,falta:nec-usados,disp:G.pts||0,porNivel,metasPend,virao:porNivel+metasPend}}
{const gn0=GT.nivel;GT.nivel=()=>{const c=contaPontos(),ok=c.disp+c.virao>=c.falta;
 const tab=`<div class="card"><h3>O que falta para todas as habilidades</h3><table class="est"><tbody>
 <tr><td>Pontos que as 8 habilidades pedem</td><td><b>${c.nec}</b></td></tr><tr><td>Já usados</td><td><b>${c.usados}</b></td></tr><tr><td>Faltam</td><td><b>${c.falta}</b></td></tr>
 <tr><td>Pontos na mão</td><td><b>${c.disp}</b></td></tr><tr><td>Ainda virão por nível (até o ${NVMAX})</td><td><b>${c.porNivel}</b></td></tr><tr><td>Ainda virão de metas</td><td><b>${c.metasPend}</b></td></tr></tbody></table>
 <p class="sm ${ok?'':'aviso'}">${ok?`Dá para completar tudo: ${c.disp+c.virao} pontos disponíveis ou por vir para ${c.falta} que faltam${c.disp+c.virao-c.falta>0?` (sobram ${c.disp+c.virao-c.falta})`:''}.`:`Não dá para completar tudo: faltariam ${c.falta-c.disp-c.virao} pontos.`}</p>
 <table class="est"><tbody>${Object.entries(HAB).map(([k,h])=>{const n=Math.min(h.max,G.hab[k]||0);return `<tr><td>${h.n}${h.nv&&G.nivel<h.nv?` <span class="dim">(nível ${h.nv})</span>`:''}</td><td>${n}/${h.max}</td><td>${n>=h.max?'<span class="tag g">completa</span>':`falta${h.max-n>1?'m':''} ${h.max-n}`}</td></tr>`}).join('')}</tbody></table></div>`;
 return gn0().replace('<h3>Habilidades',tab+'<h3>Habilidades')}}
// níveis 16 a 20: o que cada um libera (só o ponto de habilidade e uma mensagem)
{const d0=desbloqueios;desbloqueios=function(n){const r=d0(n);if(n>15&&n<=NVMAX&&!r.length)r.push('1 ponto de habilidade');return r}}
