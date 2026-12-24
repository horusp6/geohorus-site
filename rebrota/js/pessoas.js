"use strict";
/* ---------- pessoas em camadas (1.8.6) ----------
   O jogador e os moradores passam a usar sprites gerados por IA, montados em camadas e recoloridos no jogo:
   corpo (4 roupas de baixo × frente/costas/lado × 3 quadros), cabelo (8 estilos), chapéu (9), barba (3).
   As cores-chave do desenho (pele, camisa vermelha, calça azul, sapato marrom, cabelo verde) são trocadas pixel a pixel pelas
   cores escolhidas (LOOK): por isso a imagem vem embutida em imagens/pessoas.js (data URI não contamina o canvas em file://).
   Acessórios (óculos, brinco, colar, lenço, relógio), sardas e o regador continuam por código, posicionados pela cabeça do corpo.
   Sem a imagem (ou enquanto carrega), vale o desenho antigo por código. */
const PES={ok:false,data:null,W:0,H:0,cache:new Map(),mask:new Map()};
{if(typeof PES_ATLAS!=='undefined'){const im=new Image();im.onload=()=>{try{const cv=document.createElement('canvas');cv.width=im.width;cv.height=im.height;const c=cv.getContext('2d');c.drawImage(im,0,0);PES.data=c.getImageData(0,0,im.width,im.height).data;PES.W=im.width;PES.H=im.height;PES.ok=true;OUT.clear()}catch(e){console.warn('pessoas: sem leitura de pixels',e)}};im.src=PES_ATLAS.img}}
const DIR_PES={down:'frente',up:'costas',right:'lado',left:'lado'};
const BASE_PES={pele:[242,201,160],camisa:[224,64,64],calca:[62,100,210],sapato:[90,58,26],cabelo:[60,192,60]};
const lum=(r,g,b)=>(r*.3+g*.59+b*.11);
function hsvP(r,g,b){const mx=Math.max(r,g,b),mn=Math.min(r,g,b),d=mx-mn;let h=0;if(d){if(mx===r)h=60*(((g-b)/d)%6);else if(mx===g)h=60*((b-r)/d+2);else h=60*((r-g)/d+4);if(h<0)h+=360}return [h,mx?d/mx:0,mx/255]}
// família de cada pixel das camadas: 0 outro (fica), 1 pele, 2 camisa, 3 calça, 4 sapato, 5 cabelo
// 1.8.10: as sombras escuras da camisa e da calça (v entre .13 e .3) também são recoloridas; antes ficavam vermelhas/azuis por baixo
// da cor nova e a roupa parecia suja/distorcida. Só o contorno quase preto (v<.13) e os cinzas (olhos, dentes) ficam como estão.
function familiaPes(r,g,b){const [h,s,v]=hsvP(r,g,b);if(h>=85&&h<175&&s>=.35&&v>=.1)return 5;if(v<.13||s<.15)return 0;
 if((h>=330||h<22)&&s>=.45)return 2;if(h>=22&&h<52&&v<.47&&s>=.45)return 4;if(h>=5&&h<52&&v>=.47)return 1;if(h>=195&&h<290&&s>=.3)return 3;if(h>=290&&h<330&&s>=.4&&v<.32)return 3;return 0}
const hexP=h=>{if(!h||h[0]!=='#')return null;const n=parseInt(h.slice(1),16);return [n>>16&255,n>>8&255,n&255]};
function mascaraPes(id,q){const k=id+'|'+q;let m=PES.mask.get(k);if(m)return m;const Q=PES_ATLAS.q[id]&&PES_ATLAS.q[id][q];if(!Q)return null;const [ax,ay,w,h]=Q;const fam=new Uint8Array(w*h),rat=new Float32Array(w*h),src=new Uint8ClampedArray(w*h*4);
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=((ay+y)*PES.W+ax+x)*4,j=y*w+x;const r=PES.data[i],g=PES.data[i+1],b=PES.data[i+2],a=PES.data[i+3];src[j*4]=r;src[j*4+1]=g;src[j*4+2]=b;src[j*4+3]=a;if(a<40)continue;const f=familiaPes(r,g,b);fam[j]=f;if(f){const B=BASE_PES[['','pele','camisa','calca','sapato','cabelo'][f]];rat[j]=lum(r,g,b)/lum(B[0],B[1],B[2])}}
 m={w,h,fam,rat,src,ox:Q[4],oy:Q[5]};PES.mask.set(k,m);return m}
// padrões de camisa (xadrez, listrada, floral, social, viveiro...) pintados sobre a máscara da camisa
function corCamisa(cam,x,y,sombra){switch(cam){
 case 'xadrez':return (((x>>1)+(y>>1))&1)?[150,36,28]:[204,64,48];
 case 'listrada':return (y%4<2)?[244,240,232]:[58,100,190];
 case 'floral':return ((x*7+y*13)%17===0)?[242,194,48]:((x*5+y*3)%19===0)?[240,120,160]:[60,140,80];
 case 'regata':return [244,240,232];
 case 'social':return (x===0&&y%4===1)?[60,60,70]:[236,236,228];
 case 'jaqueta':return (y%5===0)?[92,120,176]:[74,106,168];
 case 'viveiro':return [62,138,68];
 default:return hexP(cam)||[216,64,42]}}
function quadroPessoa(id,q,K){const key=id+'|'+q+'|'+K.sk+'|'+K.cam+'|'+K.bc+'|'+(K.sap||'')+'|'+K.hc;let cv=PES.cache.get(key);if(cv)return cv;const m=mascaraPes(id,q);if(!m)return null;
 cv=document.createElement('canvas');cv.width=m.w;cv.height=m.h;const c=cv.getContext('2d'),im=c.createImageData(m.w,m.h),d=im.data;const pele=hexP(K.sk)||BASE_PES.pele,calca=hexP(K.bc)||BASE_PES.calca,sap=hexP(K.sap)||BASE_PES.sapato,cab=hexP(K.hc)||[122,74,34];
 for(let j=0;j<m.w*m.h;j++){const a=m.src[j*4+3];if(!a)continue;let r=m.src[j*4],g=m.src[j*4+1],b=m.src[j*4+2];const f=m.fam[j];
  if(f){const x=j%m.w,y=(j-x)/m.w;let T;if(f===1)T=pele;else if(f===2)T=corCamisa(K.cam,x,y);else if(f===3)T=calca;else if(f===4)T=sap;else T=cab;const k=m.rat[j];
   r=Math.min(255,Math.round(T[0]*k));g=Math.min(255,Math.round(T[1]*k));b=Math.min(255,Math.round(T[2]*k));
   if(f===2&&K.cam==='viveiro'&&id.indexOf('_frente')>0&&x>=Math.floor(m.w/2)-1&&x<=Math.floor(m.w/2)&&y>=9&&y<=11){r=242;g=194;b=48}}
  d[j*4]=r;d[j*4+1]=g;d[j*4+2]=b;d[j*4+3]=a}
 c.putImageData(im,0,0);PES.cache.set(key,cv);return cv}
const temCamada=(id,q='a')=>!!(PES_ATLAS.q[id]&&PES_ATLAS.q[id][q]);
function desenhaCamada(c,id,q,K,x,y,dx,dy){const Q=PES_ATLAS.q[id]&&PES_ATLAS.q[id][q];if(!Q)return;const cv=quadroPessoa(id,q,K);if(!cv)return;c.drawImage(cv,Math.round(x+Q[4]+(dx||0)),Math.round(y+Q[5]+(dy||0)))}
// desenha uma camada solta (cabelo, chapéu, barba) encaixada na cabeça: ancora='topo' (cabelo), 'chapeu' (aba na testa), 'queixo' (barba)
function desenhaNaCabeca(c,id,K,x,y,cab,ancora,lado){const Q=PES_ATLAS.q[id]&&PES_ATLAS.q[id].a;if(!Q||!cab)return;const cv=quadroPessoa(id,'a',K);if(!cv)return;const [topo,cx,larg,base]=cab;const w=Q[2],h=Q[3];
 let px=x+cx-Math.floor(w/2)+(lado?1:0),py;if(ancora==='topo')py=y+topo-2-(id.indexOf('cacheado')>0||id.indexOf('black')>0?1:0);else if(ancora==='chapeu')py=y+topo+4-h;else py=y+base-h+2;
 if(ancora!=='chapeu'&&py+h<y+topo+3)py=y+topo+3-h;c.drawImage(cv,Math.round(px),Math.round(py))}
function corpoId(K,dir){const tipo=['calca','macacao','bermuda','saia'].includes(K.tipo)?K.tipo:'calca';return 'corpo_'+tipo+'_'+DIR_PES[dir]}
// 1.8.9: de frente e de costas o ciclo é parado, passo, parado, passo espelhado (o quadro "c" da IA saía torcido de 3/4 e
// as pernas pareciam girar); os quadros de passo sobem 1 px (balanço). De lado valem os 3 quadros da IA.
function desenhaPessoaSprite(c,x,y,dir,fr,K,carry){const d=DIR_PES[dir],id=corpoId(K,dir),passo=fr&1,q=d==='lado'?['a','b','a','c'][fr&3]:(passo?'b':'a'),espelhaPasso=d!=='lado'&&(fr&3)===3;if(!temCamada(id,q))return false;
 if(passo)y-=1;
 const cab=PES_ATLAS.cab[id]||PES_ATLAS.cab['corpo_calca_'+DIR_PES[dir]]||[-28,0,10,-20];const esp=dir==='left';c.save();if(esp){c.translate(x*2,0);c.scale(-1,1)}
 if(espelhaPasso){c.save();c.translate(x*2,0);c.scale(-1,1);desenhaCamada(c,id,q,K,x,y);c.restore()}else desenhaCamada(c,id,q,K,x,y);
 // barba, cabelo, chapéu
 if(K.barba&&K.barba!=='nenhuma'&&d!=='costas')desenhaNaCabeca(c,'barba_'+K.barba+'_'+d,K,x,y,cab,'queixo',d==='lado');
 if(K.cab&&K.cab!=='careca')desenhaNaCabeca(c,'cabelo_'+K.cab+'_'+d,K,x,y,cab,'topo',d==='lado');
 if(K.ch&&K.ch!=='nenhum')desenhaNaCabeca(c,'chapeu_'+K.ch+'_'+d,K,x,y,cab,'chapeu',d==='lado');
 // acessórios e rosto por código, na posição da cabeça
 const [topo,cx,larg,base]=cab,hx=x+cx,ht=y+topo;
 if(d!=='costas'){if(K.rosto==='sardas'){const sd=typeof tom==='function'?tom(K.sk,.78):'#B8865A';R(c,sd,hx-3,ht+7,1,1);R(c,sd,hx+2,ht+7,1,1);R(c,sd,hx-2,ht+8,1,1)}
  if(K.aces==='oculos'){if(d==='frente'){R(c,'#2A2A2A',hx-4,ht+5,3,2);R(c,'#2A2A2A',hx+2,ht+5,3,2);R(c,'#2A2A2A',hx-1,ht+5,3,1);R(c,'#9AD8F0',hx-3,ht+5,1,1);R(c,'#9AD8F0',hx+3,ht+5,1,1)}else{R(c,'#2A2A2A',hx+1,ht+5,4,2);R(c,'#9AD8F0',hx+2,ht+5,2,1)}}
  if(K.aces==='brinco'){R(c,'#F2C230',hx-5,ht+7,1,2);if(d==='frente')R(c,'#F2C230',hx+5,ht+7,1,2)}
  if(K.aces==='colar'){for(let i=0;i<5;i++)R(c,i%2?'#8A4A2A':'#C8884A',hx-3+i,y+base+2+(i===2?1:0),1,1)}
  if(K.aces==='lenco'){R(c,'#D8402A',hx-4,y+base+1,9,2);R(c,'#F2C230',hx-1,y+base+2,2,1)}
  if(K.aces==='relogio')R(c,'#3A3A3A',d==='frente'?hx-7:hx+3,y-13,2,2)}
 c.restore();
 if(carry&&d!=='costas'){const rx=d==='lado'?x+4:x+7;c.save();if(esp){c.translate(x*2,0);c.scale(-1,1)}R(c,'#4F8FD0',rx,y-13,6,5);R(c,'#7AB0E8',rx,y-13,6,1);R(c,'#4F8FD0',rx+6,y-14,2,1);c.restore()}
 return true}
{const dc0=drawChar;drawChar=function(c,x,y,dir,fr,L,carry){if(PES.ok){const K=lookCores(L);if(desenhaPessoaSprite(c,x,y,dir,fr,K,carry))return}return dc0(c,x,y,dir,fr,L,carry)}}
// os sprites já têm contorno: quando o desenho é de uma pessoa, comContorno desenha direto (sem o contorno extra nem o relevo)
{const cc0=comContorno;comContorno=function(c,ax,ay,fn,col){if(PES.ok&&/drawChar\(/.test(String(fn)))return fn(c);return cc0(c,ax,ay,fn,col)}}
