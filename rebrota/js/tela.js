"use strict";
/* ---------- tamanho dos pixels na tela (1.8.10) ----------
   O zoom do jogo era só automático (2 a 3 px de CSS por pixel do jogo, inteiro em pixels físicos). Agora o jogador escolhe na aba
   Jogo da Gestão: automático, pixels grandes (3) ou pixels pequenos (2: mais campo de visão, desenho mais fino). A escolha fica no
   aparelho (localStorage 'viveiro-zoom'), não no save. resize() de jogo.js é substituída (o ouvinte antigo é removido antes). */
const TELA={pref:null};
try{const z=+localStorage.getItem('viveiro-zoom');if(z===2||z===3)TELA.pref=z}catch(e){}
removeEventListener('resize',resize);
resize=function(){const w=innerWidth,h=innerHeight,dpr=Math.min(4,devicePixelRatio||1),cabe=Math.max(2,Math.min(w/(10*TS),h/(8*TS)));const scCss=TELA.pref?Math.min(TELA.pref,cabe):clamp(cabe,2,3);const k=Math.max(2,Math.round(scCss*dpr));SC=k/dpr;
 VW=Math.ceil(w*dpr/k);VH=Math.ceil(h*dpr/k);cv.width=VW;cv.height=VH;cv.style.width=(VW*k/dpr)+'px';cv.style.height=(VH*k/dpr)+'px';ctx.imageSmoothingEnabled=false};
addEventListener('resize',resize);resize();
function mudarZoom(z){TELA.pref=(z===2||z===3)?z:null;try{if(TELA.pref)localStorage.setItem('viveiro-zoom',TELA.pref);else localStorage.removeItem('viveiro-zoom')}catch(e){}resize()}
{const j0=GT.jogo;GT.jogo=()=>j0()+`<h3>Tela</h3><p class="sm">Tamanho dos pixels na tela. Pixels pequenos mostram mais do mapa e deixam o desenho mais fino; pixels grandes são melhores para telas pequenas.</p>
 <div class="row">${[[0,'Automático'],[3,'Pixels grandes'],[2,'Pixels pequenos']].map(([z,t])=>`<button data-jogo="zoom:${z}" class="${(TELA.pref||0)===z?'y':''}">${t}</button>`).join('')}</div>`}
{const a0=acaoJogo;acaoJogo=function(a){if(typeof a==='string'&&a.startsWith('zoom:')){mudarZoom(+a.slice(5));toast('Tamanho dos pixels: '+({0:'automático',2:'pequenos',3:'grandes'})[+a.slice(5)],2000);return abrirGestao()}return a0(a)}}
