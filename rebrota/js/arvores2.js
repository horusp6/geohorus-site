"use strict";
/* ---------- árvores mais detalhadas (versão 1.6.0) ----------
   Depois que a árvore é desenhada e guardada no cache, uma passada extra pinta, só nos pixels da copa:
   galhos escuros que aparecem entre as folhas, a textura de folha de cada espécie (simples, pinada,
   bipinada, palmada, trifoliolada, lobada, acicular) e, na floração, cachos de flores mais visíveis.
   O resultado continua em pixel art: só cores da própria paleta, mais claras ou mais escuras. */
let ARV_SP=null,ARV_FL=false;
function texturaFolhas(cv,sp,fl){const d0=SP[sp];if(!d0)return;const tipo=(FOLHA[sp]||['simples'])[0];if(tipo==='palmeira')return;
 const c=cv.getContext('2d'),w=cv.width,h=cv.height,im=c.getImageData(0,0,w,h),d=im.data,hh=(x,y)=>((x*73856093)^(y*19349663)^(sp.length*977))>>>0;
 const verde=i=>d[i+3]>200&&d[i+1]>d[i]+8&&d[i+1]>d[i+2]&&!(d[i]<40&&d[i+1]<60&&d[i+2]<40);
 let x0=w,x1=0,y0=h,y1=0,n=0;for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=(y*w+x)*4;if(verde(i)){n++;if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y}}
 if(n<40)return;const cx=(x0+x1)/2,cy=(y0+y1)/2,mul=(i,f)=>{d[i]=Math.min(255,d[i]*f);d[i+1]=Math.min(255,d[i+1]*f);d[i+2]=Math.min(255,d[i+2]*f)};
 const put=(x,y,f)=>{if(x<0||y<0||x>=w||y>=h)return;const i=(y*w+x)*4;if(verde(i))mul(i,f)};
 const galho=(x,y)=>{if(x<0||y<0||x>=w||y>=h)return;const i=(y*w+x)*4;if(!verde(i))return;d[i]=Math.round(d[i]*.45+30);d[i+1]=Math.round(d[i+1]*.35+18);d[i+2]=Math.round(d[i+2]*.35+8)};
 // galhos: do centro de baixo da copa para fora, aparecendo entre as folhas
 const ng=3+(hh(1,1)%3);for(let g=0;g<ng;g++){const a=-Math.PI*.15-Math.PI*.7*((g+.5)/ng),len=Math.max(x1-x0,y1-y0)*.45;let x=cx,y=y1-2;const dx=Math.cos(a),dy=Math.sin(a);
  for(let s=0;s<len;s++){x+=dx;y+=dy;const xi=Math.round(x),yi=Math.round(y);if(hh(xi,yi+g)%5<3)galho(xi,yi);if(s>len*.4&&hh(xi+7,yi)%9===0){const r=s%2?1:-1;galho(xi+r,yi-1);galho(xi+r*2,yi-2)}}}
 // textura de folha
 for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){const i=(y*w+x)*4;if(!verde(i))continue;const r=hh(x,y);
  if(tipo==='simples'){if(r%13===0){mul(i,1.25);put(x+1,y,1.2);put(x+2,y,1.1);put(x+1,y+1,.85)}}
  else if(tipo==='pinada'||tipo==='bifoliolada'){if(r%11===0){put(x,y,1.22);put(x+1,y-1,1.18);put(x+2,y-2,1.12);put(x-1,y+1,.84);put(x+1,y+1,.9)}}
  else if(tipo==='bipinada'){if((x+y)%2===0&&r%3===0)mul(i,r%6?1.14:.88)}
  else if(tipo==='palmada'||tipo==='trifoliolada'){if(r%17===0){mul(i,1.28);put(x-1,y-1,1.15);put(x+1,y-1,1.15);put(x,y-2,1.15);put(x,y+1,.8);if(tipo==='palmada'){put(x-2,y,1.1);put(x+2,y,1.1)}}}
  else if(tipo==='lobada'){if(r%19===0){for(let dy=-1;dy<=1;dy++)for(let dx=-2;dx<=2;dx++)put(x+dx,y+dy,1.18);mul(i,.8)}}
  else if(tipo==='acicular'){if(r%5===0){mul(i,x%2?1.2:.8);put(x,y-1,x%2?1.15:.85)}}}
 // flores: cachos no alto e nas bordas da copa
 if(fl&&FLOR[sp]){const fc=FLOR[sp].cor,rgb=[parseInt(fc.slice(1,3),16),parseInt(fc.slice(3,5),16),parseInt(fc.slice(5,7),16)];
  for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){const i=(y*w+x)*4;if(!verde(i))continue;const r=hh(x*3,y*7);const borda=!verde(((y-1)*w+x)*4)||!verde((y*w+x-1)*4)||!verde((y*w+x+1)*4);
   if((borda&&r%3===0)||(y<cy&&r%9===0)){d[i]=rgb[0];d[i+1]=rgb[1];d[i+2]=rgb[2];if(r%2){const j=((y-1)*w+x)*4;if(j>=0){d[j]=Math.min(255,rgb[0]+30);d[j+1]=Math.min(255,rgb[1]+30);d[j+2]=Math.min(255,rgb[2]+30);d[j+3]=255}}}}}
 c.putImageData(im,0,0)}
{const dt0=drawTree;drawTree=function(c,o,t){ARV_SP=o.sp;ARV_FL=G&&floresce(o.sp,mes());try{dt0(c,o,t)}finally{ARV_SP=null}}}
{const da0=detalharArvore;detalharArvore=function(cv){da0(cv);if(ARV_SP)texturaFolhas(cv,ARV_SP,ARV_FL)}}
