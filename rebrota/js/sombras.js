"use strict";
/* ---------- sombras projetadas pela hora do dia (1.8.8) ----------
   Em vez da elipse fixa no pé de cada objeto, o jogo projeta no chão a silhueta do próprio sprite: achatada e inclinada
   conforme o sol (de manhã comprida para a esquerda/oeste, ao meio-dia curta embaixo, à tarde comprida para a direita; à noite nada;
   nublado e chuva deixam a sombra fraca). Como funciona:
   - `sol(h)` dá a inclinação (kx), o comprimento (len) e a força (al) da sombra para a hora h.
   - `passoSombras(t)` roda logo depois de drawPerigos (antes de todos os sprites): chama de novo as mesmas funções de desenho da cena
     com o contexto principal "mudo" (fillRect, fillText, fill... não pintam) e `drawImage` trocado por `sombraImg`, que desenha a
     silhueta da imagem (cache `SIL`, feita com source-in, sem ler pixels: funciona em file://) numa camada do tamanho da tela
     (`SOMBRA.lc`), com a base do sprite como ponto de apoio e a transformação [1 0 kx -len]. A camada é pintada uma vez só, com a
     força do sol, então sombras que se cruzam não escurecem duas vezes. O balanço das árvores (desenhaBalancando desenha 4 fatias)
     entra de graça na sombra.
   - Pessoas: as camadas (cabelo, chapéu, barba) usam a base do corpo (`SOMBRA.base`, ligada no embrulho de drawChar).
   - Prédios desenhados por código (a casa) ganham um retângulo inclinado quando nenhuma imagem foi desenhada.
   - `SEM_SOMBRA` lista objetos rasos (canteiro, cova, lixo, tanque do Sisteminha...) que não projetam sombra.
   Desligar para testes: SOMBRA.on=false. */
const SOMBRA={on:true,layer:null,lc:null,pular:false,base:null,n:0,sol:null,ultimo:null,cont:0,somaDx:0};// cont/somaDx: silhuetas desenhadas no último quadro e soma do deslocamento horizontal (testes)
const SEM_SOMBRA=new Set(['agrotile','amp','cova','diag','errada','lixo','marco','mato','planmark','regenat','tronco','canoirr','oferenda','armadilha','inseto','fungo','formig','sist','sistplaca','florsil','maeq','boiq','trancado','agropec_chao','galho']);
const PREDIOS=new Set(['casa','galpao','exped','caixa','torneira']);
const CENAS_DENTRO=new Set(['casa','galpaoint','_casa','museu']);
function sol(h){if(h==null)h=G?G.hora/60:12;if(h<5.75||h>18.25)return null;const a=Math.PI*(h-6)/12,e=Math.max(0,Math.sin(a));
 const len=Math.min(1.15,.2/(e+.12)+.02),kx=Math.cos(a);let al=.3*Math.min(1,.35+e);const cl=G&&G.clima;if(cl==='nublado'||cl==='chuva')al*=.45;else if(cl==='tempestade')al*=.25;
 return {kx,len,al,e}}
const SIL=new WeakMap();
function silhueta(im){let s=SIL.get(im);if(s)return s;s=document.createElement('canvas');s.width=im.width;s.height=im.height;const c=s.getContext('2d');c.drawImage(im,0,0);c.globalCompositeOperation='source-in';c.fillStyle='#000';c.fillRect(0,0,s.width,s.height);SIL.set(im,s);return s}
// drawImage no modo sombra: desenha a silhueta na camada, apoiada na base da imagem inteira (ou em SOMBRA.base)
function sombraImg(im,a){SOMBRA.n++;if(SOMBRA.pular||!im||!im.width||im===bgCanvas||im.width>400||im.height>400)return;
 let sx=0,sy=0,sw=im.width,sh=im.height,dx,dy,dw,dh;if(a.length>=8){[sx,sy,sw,sh,dx,dy,dw,dh]=a}else if(a.length>=4){[dx,dy,dw,dh]=a}else{[dx,dy]=a;dw=sw;dh=sh}
 const esc=dh/sh,fx=dx-sx*esc,fy=dy-sy*esc,fw=im.width*esc,fh=im.height*esc;if(fh<10)return;
 const S=SOMBRA.sol,m=ctx.getTransform(),esp=m.a<0?-1:1,B=SOMBRA.base;const bx=B?B[0]:fx+fw/2,by=B?B[1]:fy+fh,f=Math.min(1,96/fh);
 SOMBRA.cont++;SOMBRA.somaDx+=S.kx*f*esp*(-fh/2)*(m.a<0?-1:1);
 const lc=SOMBRA.lc;lc.setTransform(m);lc.translate(bx,by);lc.transform(1,0,S.kx*f*esp,-S.len*f,0,0);lc.drawImage(silhueta(im),sx,sy,sw,sh,dx-bx,dy-by,dw,dh)}
function sombraRet(x,y,w,h){const S=SOMBRA.sol,f=Math.min(1,96/h),lc=SOMBRA.lc;lc.setTransform(ctx.getTransform());lc.translate(x+w/2,y+h);lc.transform(1,0,S.kx*f,-S.len*f,0,0);lc.fillStyle='#000';lc.fillRect(-w/2,-h,w,h)}
const MUDOS=['fillRect','strokeRect','clearRect','fillText','strokeText','fill','stroke','putImageData'];
function passoSombras(t){SOMBRA.cont=0;SOMBRA.somaDx=0;if(!SOMBRA.on||!G||!scene||CENAS_DENTRO.has(scene.nome)){SOMBRA.sol=null;return}const S=sol();SOMBRA.sol=S;if(!S)return;const sc=scene;
 if(!SOMBRA.layer){SOMBRA.layer=document.createElement('canvas');SOMBRA.lc=SOMBRA.layer.getContext('2d')}
 const L=SOMBRA.layer,lc=SOMBRA.lc;if(L.width!==VW||L.height!==VH){L.width=VW;L.height=VH}lc.setTransform(1,0,0,1,0,0);lc.clearRect(0,0,VW,VH);lc.imageSmoothingEnabled=false;
 const orig={};for(const k of MUDOS){orig[k]=ctx[k];ctx[k]=function(){}}const di=ctx.drawImage;ctx.drawImage=function(im,...a){sombraImg(im,a)};
 const vis=o=>{const X=o.x*TS,Y=o.y*TS;return X+o.w*TS+120>camX&&X-120<camX+VW&&Y+o.h*TS+40>camY&&Y-140<camY+VH};
 try{
  for(const o of sc.objs){if(!vis(o))continue;SOMBRA.pular=SEM_SOMBRA.has(o.k)||(o.k==='deco'&&SEM_SOMBRA.has(o.tipo));
   if(o.k==='slot')drawSlot(ctx,o,t);else if(o.k==='arvore')drawTree(ctx,o,t);else if(o.k==='deco')drawDeco(ctx,o,t);else if(o.k==='movel')drawMovel(ctx,o,t);else if(o.k==='spot')drawSpot(ctx,o,t);
   else if(o.k==='galho'||o.k==='placaagro'||o.k==='npc')continue;else if(o.k==='agro')drawAgro(ctx,o,t);else if(o.k==='ponto')drawPonto(ctx,o);
   else if(DESENHO_OBJ[o.k])DESENHO_OBJ[o.k](ctx,o,t);
   else if(PREDIOS.has(o.k)&&!o.dyn){SOMBRA.n=0;drawBuilding(ctx,o);if(!SOMBRA.n)sombraRet(o.x*TS-2,o.y*TS-8,o.w*TS+4,o.h*TS+8)}}
  SOMBRA.pular=false;
  for(const id of petsNaCena()){const p=PETR[id];if(p)drawPet(ctx,id,p,t)}
  for(const g of gentesNaCena())drawGente(ctx,g,t);
  for(const o of objsDinamicos())if(DESENHO_OBJ[o.k]&&vis(o)){SOMBRA.pular=SEM_SOMBRA.has(o.k);DESENHO_OBJ[o.k](ctx,o,t)}
  SOMBRA.pular=false;drawPlayer(ctx,t);
  for(const a of BICHO)if(!BICHOS[a.k].voa)drawBicho(ctx,a,t);
 }catch(e){if(SOMBRA.ultimo!==String(e)){SOMBRA.ultimo=String(e);console.warn('sombras:',e)}}
 finally{for(const k of MUDOS)ctx[k]=orig[k];ctx.drawImage=di;SOMBRA.pular=false;SOMBRA.base=null}
 ctx.save();ctx.setTransform(1,0,0,1,0,0);ctx.globalAlpha=S.al;ctx.drawImage(L,0,0);ctx.restore()}
{const dp0=drawPerigos;drawPerigos=function(c,t){const r=dp0(c,t);if(c===ctx)passoSombras(t);return r}}
// pessoas: todas as camadas (corpo, cabelo, chapéu, barba) apoiam a sombra na base do corpo
{const dc0=drawChar;drawChar=function(c,x,y,dir,fr,L,carry){if(SOMBRA.sol&&c===ctx&&ctx.drawImage!==CanvasRenderingContext2D.prototype.drawImage){const b0=SOMBRA.base;SOMBRA.base=[x,y];try{return dc0(c,x,y,dir,fr,L,carry)}finally{SOMBRA.base=b0}}return dc0(c,x,y,dir,fr,L,carry)}}
// as elipses antigas no pé das árvores e dos bichos somem de dia (a sombra projetada já faz o papel); à noite e em casa continuam
{const R0=R;const elipse=col=>typeof col==='string'&&col.startsWith('rgba(0,0,0,.')&&(col.endsWith(',.18)')||col.endsWith(',.2)')||col.endsWith(',.22)')||col.endsWith(',.25)'));
 R=function(c,col,x,y,w,h){if(c===ctx&&SOMBRA.sol&&h<=4&&w>=8&&elipse(col)&&!CENAS_DENTRO.has(scene&&scene.nome))return;return R0(c,col,x,y,w,h)}}
