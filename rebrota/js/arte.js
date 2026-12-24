"use strict";
/* ---------- arte mais detalhada (versão 1.8, prompt 11, lotes 1 a 4) ----------
   Uma passada de "relevo" em cima de todos os sprites, sem mudar nenhum dado nem nenhum desenho original:
   luz do alto e da esquerda (bordas mais claras), sombra embaixo e à direita (bordas mais escuras) e uma faixa de
   sombra suave acima do chão. Só usa as cores do próprio sprite, mais claras ou mais escuras, para continuar pixel art.
   Lote 1: árvores (as 70 espécies): casca com listras e luz, copa com luz do alto à esquerda, mais o relevo.
   Lote 2: bichos, pets e insetos no comedouro (passam por comContorno) e os bichos das gaiolas.
   Lote 3: fungos (ganham cache e relevo), flores, plantas da agrofloresta, mudas, decorações e móveis (passam por outlined).
   Lote 4: jogador, moradores, visitantes e trabalhadores (comContorno), com brilho no cabelo.
   ARTE.on=false desliga tudo (serve para comparar antes/depois nos testes). */
const ARTE={on:true};
function relevo(c,w,h,opt){const im=c.getImageData(0,0,w,h),d=im.data,o=opt||{},oc=o.out?hex(o.out):null;
 const corpo=i=>{if(d[i+3]<200)return false;const r=d[i],g=d[i+1],b=d[i+2];if(oc&&r===oc[0]&&g===oc[1]&&b===oc[2])return false;if(r<52&&g<62&&b<52)return false;return true};
 const C=new Uint8Array(w*h);for(let i=0;i<w*h;i++)C[i]=corpo(i*4)?1:0;
 const mul=(i,f)=>{d[i]=Math.min(255,Math.round(d[i]*f));d[i+1]=Math.min(255,Math.round(d[i+1]*f));d[i+2]=Math.min(255,Math.round(d[i+2]*f))};
 const fundo=new Int16Array(w).fill(-1);for(let x=0;x<w;x++)for(let y=h-1;y>=0;y--)if(C[y*w+x]){fundo[x]=y;break}
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){const p=y*w+x;if(!C[p])continue;const i=p*4;
  const up=y>0&&C[p-w],lf=x>0&&C[p-1],dn=y<h-1&&C[p+w],rt=x<w-1&&C[p+1];
  if(!up&&!dn)continue;
  if(!up&&!lf)mul(i,1.32);else if(!up)mul(i,1.24);else if(!lf)mul(i,1.16);
  else if(!dn)mul(i,.62);else if(!rt)mul(i,.76);
  else if(y<h-1&&!(y<h-2&&C[p+2*w]))mul(i,.8);
  else if(o.interior&&fundo[x]-y>=2&&fundo[x]-y<=4)mul(i,.9)}
 c.putImageData(im,0,0)}
// lote 2 e 4: tudo o que passa pelo contorno (jogador, moradores, bichos, pets)
comContorno=function(c,ax,ay,fn,col){SCX.clearRect(0,0,48,40);SCX.save();SCX.translate(24-ax,32-ay);fn(SCX);SCX.restore();addOutline(SCX,48,40,col);if(ARTE.on)relevo(SCX,48,40,{out:col});c.drawImage(SCR,ax-24,ay-32)};
// lote 3 (e tudo o que é guardado em cache com contorno): mudas, decorações, móveis, plantas da agrofloresta, prédios
{const o0=outlined;outlined=function(w,h,fn,col){const cv=o0(w,h,fn,col);if(ARTE.on&&w*h<=24000)relevo(cv.getContext('2d'),w,h,{out:col,interior:true});return cv}}
// lote 1: árvores (depois da textura de folhas da 1.6): casca com listras e luz, copa com luz do alto à esquerda
function arteArvore(cv){const c=cv.getContext('2d'),w=cv.width,h=cv.height,im=c.getImageData(0,0,w,h),d=im.data;
 const verde=i=>d[i+3]>200&&d[i+1]>d[i]+8&&d[i+1]>d[i+2]&&!(d[i]<52&&d[i+1]<62&&d[i+2]<52),marrom=i=>d[i+3]>200&&d[i]>d[i+1]&&d[i+1]>=d[i+2]&&d[i]-d[i+2]>25&&d[i]<205&&!(d[i]<52&&d[i+1]<62&&d[i+2]<52);
 const mul=(i,f)=>{d[i]=Math.min(255,Math.round(d[i]*f));d[i+1]=Math.min(255,Math.round(d[i+1]*f));d[i+2]=Math.min(255,Math.round(d[i+2]*f))};
 let x0=w,x1=0,y0=h,y1=0;for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=(y*w+x)*4;if(verde(i)){if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y}}
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=(y*w+x)*4;
  if(marrom(i)){const lf=x>0&&marrom(i-4),rt=x<w-1&&marrom(i+4);if(!lf)mul(i,1.28);else if(!rt)mul(i,.7);else if(x%3===0)mul(i,.8);else if((x*7+y*3)%11===0)mul(i,1.14)}
  else if(verde(i)&&x1>x0&&y1>y0){const fx=(x-x0)/(x1-x0),fy=(y-y0)/(y1-y0);mul(i,clamp(1+.2*(.45-fx)+.24*(.4-fy),.78,1.24))}}
 c.putImageData(im,0,0)}
{const da0=detalharArvore;detalharArvore=function(cv){da0(cv);if(ARTE.on)arteArvore(cv)}}
// lote 4: brilho no cabelo e na pele do rosto (depois do desenho base, antes do contorno)
{const cf0=drawCharFrente;drawCharFrente=function(c,x,y,fr,K,carry,costas){cf0(c,x,y,fr,K,carry,costas);if(!ARTE.on)return;if(K.cab!=='careca'&&K.ch==='nenhum'){R(c,tom(K.hc,1.3),x-4,y-23,3,1)}if(!costas)R(c,tom(K.sk,1.12),x-4,y-21,2,2)}}
{const cl0=drawCharLado;drawCharLado=function(c,x,y,fr,K,carry){cl0(c,x,y,fr,K,carry);if(!ARTE.on)return;if(K.cab!=='careca'&&K.ch==='nenhum')R(c,tom(K.hc,1.3),x-3,y-23,3,1);R(c,tom(K.sk,1.12),x,y-21,2,2)}}
// lote 3: fungos ganham cache com contorno e relevo (o desenho original é o mesmo)
{const f0=DESENHO_OBJ.fungo;if(f0)DESENHO_OBJ.fungo=(c,o,t)=>{if(!ARTE.on)return f0(c,o,t);const X=o.x*TS,Y=o.y*TS,k='FG|'+o.f+'|'+o.x+'|'+o.y;let im=OUT.get(k);if(!im){im=outlined(32,36,cc=>{cc.translate(-(X-8),-(Y-16));f0(cc,o,0)},'#1C2A14');OUT.set(k,im)}c.drawImage(im,X-8,Y-16)}}
function arteLigar(v){ARTE.on=!!v;OUT.clear();if(scene)buildBg()}
