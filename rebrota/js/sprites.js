"use strict";
/* ---------- sprites em PNG (arte redesenhada) ----------
   Carrega as imagens listadas em imagens/manifesto.js e usa no lugar do desenho por código quando existirem.
   Enquanto a imagem não carrega (ou não existe), o desenho antigo continua. Funciona com file:// (sem fetch: só <img>). */
const SPRITES={arvores:{},grandes:{}};const ATLAS_IMG={};
// carrega uma folha (atlas) e recorta cada quadro num canvas próprio; cb(chave 'id-quadro', canvas)
function carregarAtlas(chave,cb){const A=typeof MANIFESTO!=='undefined'&&MANIFESTO.atlas&&MANIFESTO.atlas[chave];if(!A)return;const im=new Image();im.src=A.arq;
 im.onload=()=>{for(const k in A.pos){const i=A.pos[k],cv=document.createElement('canvas');cv.width=A.w;cv.height=A.h;cv.getContext('2d').drawImage(im,(i%A.cols)*A.w,Math.floor(i/A.cols)*A.h,A.w,A.h,0,0,A.w,A.h);cb(k,cv)}OUT.clear()};ATLAS_IMG[chave]=im}
carregarAtlas('arvores',(k,cv)=>{const i=k.lastIndexOf('-'),sp=k.slice(0,i),v=k.slice(i+1);(SPRITES.arvores[sp]=SPRITES.arvores[sp]||{})[v]=cv});
const spriteOk=im=>!!(im&&(im.tagName==='CANVAS'||(im.complete&&im.naturalWidth>0)));
// 1.8.3: a copa fica transparente quando o jogador está atrás/embaixo dela (a árvore é desenhada depois dele e o esconderia)
function atrasDaCopa(X,Y,pe){if(!G||!scene)return false;const px=G.px*TS,py=G.py*TS;if(py>=pe)return false;return px>X-22&&px<X+54&&py>Y-30&&py<pe+6}
function balancaCopa(c,im,x,y,w,h,t,sem,pe){const a=atrasDaCopa(x+20,y+46,pe);if(a){c.save();c.globalAlpha=.4}desenhaBalancando(c,im,x,y,w,h,t,sem);if(a)c.restore()}
// 1.8.3: árvores da borda do mapa em 3/4 do tamanho (54×63, pé em 27,58)
const BORDA_IM=new Map();function spriteBorda(sp,v,im){const k=sp+'|'+v;let cv=BORDA_IM.get(k);if(!cv){cv=document.createElement('canvas');cv.width=54;cv.height=63;const c=cv.getContext('2d');c.imageSmoothingEnabled=false;c.drawImage(im,0,0,54,63);BORDA_IM.set(k,cv)}return cv}
function spriteArvore(o){const S=SPRITES.arvores[o.sp];if(!S||!G)return null;const m=mes();
 const est=floresce(o.sp,m)&&spriteOk(S.flor)?'flor':(temFruto(o.sp)&&!(G.coletados||{})[o.id]&&spriteOk(S.fruto))?'fruto':'folhas';const im=S[est]||S.folhas;return spriteOk(im)?im:null}
{const dt0=drawTree;drawTree=function(c,o,t){const im=spriteArvore(o);if(!im)return dt0(c,o,t);const X=Math.round(o.x*TS),Y=Math.round(o.y*TS);R(c,'rgba(0,0,0,.18)',X+5,Y+28,22,4);balancaCopa(c,im,X-20,Y-46,72,84,t,o.x,Y+32);
 if(SP[o.sp].raro&&o.id!=='_'&&Math.floor(t*3+o.x)%4<2){const sx=X+16,sy=Y-22;R(c,'#FFF4B0',sx-1,sy-3,2,7);R(c,'#FFF4B0',sx-3,sy-1,7,2);R(c,'#F2C230',sx,sy,1,1)}}}

/* ---------- 1.8.2: zoom da ficha em alta resolução e árvores genéricas com espécie ----------
   grandes: imagens/arvores-g/<sp>.png (3 quadros de 288×336 lado a lado, pé em 144,312), listados em MANIFESTO.grandes.
   Só carregam quando a ficha da espécie abre. */
// imagens/arvores-g/<sp>.png: as versões lado a lado (288×336 cada), recortadas em canvases quando carregam
function spriteGrande(sp,v){const M=typeof MANIFESTO!=='undefined'&&MANIFESTO.grandes;if(!M||!M[sp]||!M[sp].includes(v))return null;let S=SPRITES.grandes[sp];
 if(!S){S=SPRITES.grandes[sp]={};const im=new Image();im.src=`imagens/arvores-g/${sp}.png`;im.onload=()=>{M[sp].forEach((vv,i)=>{const cv=document.createElement('canvas');cv.width=288;cv.height=336;cv.getContext('2d').drawImage(im,i*288,0,288,336,0,0,288,336);S[vv]=cv})}}
 return S[v]||null}
// 1.8.3: pontos de interesse do sprite grande (caixa, copa, flor, fruto, tronco), calculados uma vez por espécie
// (o jogo em file:// não pode ler pixels: os pontos vêm prontos de MANIFESTO.anal.grandes, calculados por manifesto.py)
function analiseSp(sp){const A=typeof MANIFESTO!=='undefined'&&MANIFESTO.anal&&MANIFESTO.anal.grandes&&MANIFESTO.anal.grandes[sp];return A||null}
// desenha um recorte ampliado do sprite grande dentro de um círculo (centro cx,cy e raio r no canvas 640×400)
function closeSp(c,im,p,cx,cy,r,src,fundo){c.save();c.beginPath();c.arc(cx,cy,r-2,0,Math.PI*2);c.clip();c.fillStyle=fundo;c.fillRect(cx-r,cy-r,2*r,2*r);c.imageSmoothingEnabled=false;
 const z=(2*r)/src,sx=Math.max(0,Math.min(288-src,p[0]-src/2|0)),sy=Math.max(0,Math.min(336-src,p[1]-src/2|0));c.drawImage(im,sx,sy,src,src,cx-r,cy-r,src*z,src*z);c.restore()}
// ficha da espécie: o canvas passa a 640×400 (o painel da direita é desenhado em 2×) e a árvore da esquerda é o sprite grande.
// Tocar na árvore troca folhas / florida / com frutos.
{const fs0=fichaSp;fichaSp=function(sp){const M=typeof MANIFESTO!=='undefined'&&MANIFESTO.grandes;if(!M||!M[sp])return fs0(sp);
 const vers=M[sp];vers.forEach(v=>spriteGrande(sp,v));const m=G?mes():7;
 let vi=Math.max(0,vers.indexOf(floresce(sp,m)&&vers.includes('flor')?'flor':(G&&temFruto(sp)&&vers.includes('fruto'))?'fruto':'folhas'));
 const NOME_V={folhas:'folhas',flor:'florida',fruto:'com frutos'};
 const fp0=abrirFP;abrirFP=function(tit,draw,acoes,click){
  const r=fp0(tit,(c,t,st)=>{c.imageSmoothingEnabled=false;c.save();c.scale(2,2);draw(c,t,st);c.restore();
   const g=c.createLinearGradient(0,0,0,364);g.addColorStop(0,'#9ACFEA');g.addColorStop(1,'#D8ECF4');c.fillStyle=g;c.fillRect(0,0,380,364);R(c,'#5A8A3A',0,364,380,36);R(c,'#4A7A2A',0,364,380,4);
   const im=spriteGrande(sp,vers[vi]);
   if(spriteOk(im)){R(c,'rgba(0,0,0,.18)',120,354,140,16);c.drawImage(im,46,364-312,288,336)}else{c.save();c.scale(2,2);arvoreGrande(c,sp,t);c.restore()}
   const A=spriteOk(im)?analiseSp(sp):null;
   if(A){// closes dos círculos (folha, flor, fruto, casca) recortados do sprite grande
    const F=spriteGrande(sp,'folhas'),FL=spriteGrande(sp,'flor'),FR=spriteGrande(sp,'fruto');
    closeSp(c,F,A.folha,444,68,48,40,'#E0EAD0');if(spriteOk(FL))closeSp(c,FL,A.flor,564,68,48,40,'#F8F0E0');if(spriteOk(FR))closeSp(c,FR,A.fruto,444,192,48,40,'#E8E0C8');closeSp(c,F,A.casca,504,316,60,48,'#8A6A4A')}
   c.save();c.scale(2,2);
   if(A){const a1=[(46+A.folha[0])/2,(52+A.folha[1])/2],a7=[(46+A.casca[0])/2,(52+A.casca[1])/2];etiqueta(c,1,a1[0]<95?150:30,14,a1[0],a1[1]);etiqueta(c,7,a7[0]<95?150:40,150,a7[0],a7[1])}
   else{etiqueta(c,1,30,14,70,40);etiqueta(c,7,150,150,106,166)}
   c.font='8px Silkscreen, monospace';c.textAlign='center';c.fillStyle='#F4EFD6';c.fillText(NOME_V[vers[vi]]+(vers.length>1?' · toque para trocar':''),95,195);c.restore()},
   acoes,(x,y,st)=>{if(x<190&&vers.length>1){vi=(vi+1)%vers.length;return}click&&click(x,y,st)});
  const cv=document.getElementById('fpc');if(cv){cv.width=640;cv.height=400;cv.getContext('2d').imageSmoothingEnabled=false}return r};
 try{return fs0(sp)}finally{abrirFP=fp0}}}

// árvores de enfeite ("deco grande", sem espécie) viram espécies do lugar: as da própria cena ou, se faltar, as do bioma.
// Nunca mostram frutos (não dá para colher nelas).
function spDecoGrande(o){const sc=scene;if(!sc)return null;
 if(!sc._spDeco){let l=[...new Set(sc.objs.filter(a=>a.k==='arvore'&&a.sp&&SPRITES.arvores[a.sp]).map(a=>a.sp))];
  if(l.length<3){const n=sc.nome,e=typeof ETAPAS!=='undefined'&&ETAPAS[n],mae=e?e.mae:n;
   const bio=({cerrado:'cerrado',caatinga:'caatinga',amazonia:'amaz',pantanal:'pantanal',pampa:'pampa',restinga:'restinga'})[mae]||'mata atl';
   l=l.concat(Object.keys(SPRITES.arvores).filter(s=>SP[s]&&(SP[s].bioma||'').toLowerCase().includes(bio)&&!l.includes(s)))}
  sc._spDeco=l}
 const l=sc._spDeco;return l.length?l[H(o.x*13+(o.v||0)*7,o.y*17+(o.v||0))%l.length]:null}
{const dd0=drawDeco;drawDeco=function(c,o,t){if(o.tipo!=='grande')return dd0(c,o,t);const sp=spDecoGrande(o),S=sp&&SPRITES.arvores[sp];if(!S)return dd0(c,o,t);
 const m=G?mes():7,im=(floresce(sp,m)&&spriteOk(S.flor))?S.flor:S.folhas;if(!spriteOk(im))return dd0(c,o,t);
 const X=Math.round(o.x*TS),Y=Math.round(o.y*TS);R(c,'rgba(0,0,0,.18)',X+5,Y+28,22,4);balancaCopa(c,im,X-20,Y-46,72,84,t,o.x+o.y,Y+32)}}

// árvores da borda do mapa (tiles 'T'): por cima da textura do tile entram sprites das espécies do lugar,
// como objetos dinâmicos (ordem de profundidade certa). Bioma de mata: uma a cada 2 tiles; campos: uma a cada 4.
const BORDA_SPR={};
function arvoresBorda(){const sc=scene;if(!sc||!G)return [];const L=BORDA_SPR[sc.nome];if(L&&L.t===sc.t&&L.n===Object.keys(SPRITES.arvores).length)return L.lista;
 const est=typeof ESTILO_BORDA!=='undefined'?ESTILO_BORDA[sc.nome]:null,denso=!est||/primaria|amazonia|vereda/.test(est),mod=denso?2:4,lista=[];
 for(let y=0;y<sc.H;y++)for(let x=0;x<sc.W;x++){if(sc.t[y*sc.W+x]!=='T')continue;const h=H(x+7,y+3)>>>7;if(h%mod)continue;const sp=spDecoGrande({x,y,v:h%4});if(!sp)continue;
  lista.push({k:'arvborda',x:x-.5+(((h>>3)%5)-2)/8,y:y-1,w:2,h:2,sp})}
 BORDA_SPR[sc.nome]={t:sc.t,n:Object.keys(SPRITES.arvores).length,lista};return lista}
OBJ_DIN.push(arvoresBorda);
DESENHO_OBJ.arvborda=(c,o,t)=>{const S=SPRITES.arvores[o.sp];if(!S)return;const X=Math.round(o.x*TS),Y=Math.round(o.y*TS);if(X+52<camX||X-20>camX+VW||Y+40<camY||Y-46>camY+VH)return;
 const m=mes(),im=(floresce(o.sp,m)&&spriteOk(S.flor))?S.flor:S.folhas;if(spriteOk(im))balancaCopa(c,spriteBorda(o.sp,im===S.flor?'flor':'folhas',im),X-11,Y-26,54,63,t,o.x+o.y,Y+32)};
// chão por baixo das árvores da borda: nos biomas de mata o tile 'T' deixa de desenhar arvorezinhas (ficariam aparecendo entre os sprites)
{const dt0=drawTile;drawTile=function(c,ch,x,y){if(ch==='T'&&scene&&Object.keys(SPRITES.arvores).length){const est=typeof ESTILO_BORDA!=='undefined'?ESTILO_BORDA[scene.nome]:null;
  if(!est||/primaria|amazonia|vereda/.test(est)){const X=x*TS,Y=y*TS,h=H(x,y),esc=est==='primaria'||est==='amazonia';R(c,esc?'#2A5A28':scene.nome==='mata'?'#3E8A34':'#4E9A3C',X,Y,TS,TS);
   for(let i=0;i<4;i++)R(c,esc?'#1E4A22':'#2E6A2E',X+(h>>(i*3))%14,Y+(h>>(i*3+5))%14,2,1);R(c,esc?'#3A6A30':'#5AAE44',X+(h>>2)%12,Y+(h>>9)%12,2,2);return}}
 dt0(c,ch,x,y)}}
