"use strict";
/* ---------- casa do jogador vista de fora (1.17.2) ----------
   Era a única construção do jogo ainda feita de retângulos. As peças vêm de imagens/tileset2.js, folha 'casafora' (geradas por
   ferramentas/pacote-arte/tileset/casa-fora.py), 2 pontos por pixel do jogo. A casa é montada aqui, num desenho só por combinação de
   reformas (cache CF_CACHE), então nada do que o jogador já comprou some: cor do telhado e da parede, sobrado, varanda, janelas...
   Nenhum preço, ponto de conforto ou regra muda. O desenho antigo (casa2.js, casa3.js) vale enquanto a folha não carrega e no
   "Desenho: clássico". O galpão, a expedição, a caixa-d'água e a torneira também passam a usar a versão fina no fundo do viveiro. */
const CF_W=360,CF_H=240,CF_BASE=212;// tela da casa em pontos finos; CF_BASE = linha do chão (pé da porta)
const CF_CACHE=new Map();
const cfHex=h=>{const n=parseInt(h.slice(1),16);return[n>>16,n>>8&255,n&255]};
// tons do material, do mais escuro (contorno) ao mais claro; t = [base, escuro, claro, contorno] como em PAL.telhado
function cfRampa(t){const [b,e,c,k]=t.map(cfHex),esc=k.map(v=>v*.5);return v=>v<.3?esc:v<.5?k:v<.68?e:v<.9?b:c}
function cfPinta(im,f){const c=document.createElement('canvas');c.width=im.width;c.height=im.height;const g=c.getContext('2d',{willReadFrequently:true});g.drawImage(im,0,0);const D=g.getImageData(0,0,c.width,c.height),d=D.data;
 for(let i=0;i<d.length;i+=4){if(d[i+3]<128)continue;const r=d[i],gg=d[i+1],b=d[i+2],mx=Math.max(r,gg,b),mn=Math.min(r,gg,b),s=mx?(mx-mn)/mx:0,v=mx/255;
  const verm=s>.5&&r===mx&&gg<r*.48&&Math.abs(gg-b)<r*.22,creme=s<.32&&v>.78&&r>=gg&&gg>=b;const n=f(verm?'v':creme?'c':'',v,(i/4)%c.width,(i/4/c.width)|0,[r,gg,b]);if(n){d[i]=n[0];d[i+1]=n[1];d[i+2]=n[2]}}
 g.putImageData(D,0,0);return c}
// tira linhas do desenho: lista de [de, até) que ficam; repete = [linha, quantas vezes]
function cfLinhas(im,partes){const h=partes.reduce((a,[x,y])=>a+y-x,0),c=document.createElement('canvas');c.width=im.width;c.height=h;const g=c.getContext('2d');let y=0;for(const [a,b] of partes){g.drawImage(im,0,a,im.width,b-a,0,y,im.width,b-a);y+=b-a}return c}
function cfEstado(){const A=k=>temArq(k)?1:0,p=G.pinta||{},s={tel:A('telhacer')?'colonial':(PAL.telhado[p.telhado]?p.telhado:'vermelho'),bar:PAL.telhado[p.telhado]?p.telhado:'vermelho',par:PAL.parede[p.parede]?p.parede:'cal',sob:tem('comodo_quarto2')?1:0,gr:tem('comodo_grande')?1:0};
 for(const k of ['beiral','varanda','cobogo','veneziana','pedireito','taipa','muxarabi','patio','cisterna','brise','quintal','telhadoverde','bambu','superadobe','fossabananeira','composteira','aquecedorsolar'])s[k]=A(k);return s}
function cfMonta(s){const P=TSF.casafora;const cv2=document.createElement('canvas');cv2.width=CF_W;cv2.height=CF_H;const g=cv2.getContext('2d');g.imageSmoothingEnabled=false;
 const tel=cfRampa(PAL.telhado[s.tel]),bar=cfRampa(PAL.telhado[s.bar]),cx=CF_W/2,poe=(im,x,base)=>g.drawImage(im,Math.round(x-im.width/2),Math.round(base-im.height));
 const parede=cfHex(s.superadobe?'#C8A070':s.taipa?'#D8B080':PAL.parede[s.par][0]),creme=[250,238,216];
 // 1. casa vazia: linhas do desenho de origem (telhado, parede de cima, parede de baixo)
 const alto=s.pedireito?10:0;let im,L;
 if(s.sob){im=P.sobrado;L=[[0,18],[30,60],[74,102],[102,126],...Array(alto).fill([125,126]),[126,172]]}
 else{im=P.base;L=[[0,79],...Array(alto).fill([78,79]),[79,120]]}
 const yBar=s.sob?150:101;// abaixo desta linha (na origem) o vermelho é o barrado, com a cor escolhida para a casa
 let casa=cfPinta(im,(t,v,x,y)=>{if(t==='v')return(y>yBar?bar:tel)(v);
  if(t==='c'&&y<(s.sob?165:116)){let q=parede.map((a,i)=>Math.min(255,a*(v*255/creme[0])));const h=H(x>>1,y>>1);
   if(s.superadobe){const j=y%7;if(j===6)q=q.map(a=>a*.78);else if(j===0)q=q.map(a=>Math.min(255,a*1.08));else if((x+((y/7|0)%2)*11)%22===0)q=q.map(a=>a*.86)}
   else if(s.taipa){if(h%23===0)q=q.map(a=>a*.86);else if(h%29===0)q=q.map(a=>Math.min(255,a*1.07))}
   return q}return null});
 casa=cfLinhas(casa,L);const topo=CF_BASE-casa.height,x0=cx-casa.width/2,yy=y=>{let o=0;for(const [a,b] of L){if(y>=a&&y<b)return topo+o+y-a;o+=b-a}return topo+o};
 // 2. atrás da casa
 if(s.quintal)poe(P.mangueira,x0-16,CF_BASE-6);
 if(s.cisterna)poe(P.cisterna,x0+casa.width+9,CF_BASE-4);
 g.drawImage(casa,x0,topo);
 // beiral: mais uma fiada de telha avançando para baixo e para os lados
 if(s.beiral){const a=s.sob?42:60,b=s.sob?55:73,h=b-a,y=yy(a);for(const dx of [-5,5])g.drawImage(casa,0,y-topo,casa.width,h,x0+dx,y+4,casa.width,h);g.drawImage(casa,0,y-topo,casa.width,h,x0,y+4,casa.width,h)}
 // 3. telhado: jardim, aquecedor de garrafa
 if(s.telhadoverde){const y=yy(s.sob?48:50);for(let i=0;i<3;i++)poe(P.teto,cx-46+i*46,y)}
 if(s.aquecedorsolar)poe(P.solar,x0+38,yy(s.sob?46:46));
 // 4. janelas, com o que o jogador comprou
 const jan=s.veneziana?P.veneziana:s.muxarabi?P.muxarabi:P.janela,janela=(x,base,flor)=>{poe(jan,x,base);if(s.brise)poe(P.brise,x,base-jan.height+5);if(flor)poe(P.floreira,x,base+5)};
 const yj=s.sob?yy(151):yy(103)-1;janela(x0+38,yj,s.quintal);janela(x0+casa.width-38,yj,s.quintal);
 if(s.sob){const yc=yy(99);for(const x of [38,86,134])janela(x0+x,yc,s.gr)}
 if(s.cobogo){poe(P.cobogo,x0+65,yj+1);poe(P.cobogo,x0+casa.width-65,yj+1)}
 // 5. na frente: varanda (telha da casa) e pergolado de bambu
 if(s.varanda){const k='varanda|'+s.tel+(s.bambu?'|b':'');let v=CF_CACHE.get(k);
  if(!v){v=cfPinta(P.varanda,(t,vv,x,y,c)=>{if(y<33)return t==='v'?tel(vv):null;return s.bambu&&y<82&&vv>.3?[Math.min(255,c[0]*1.55+20),Math.min(255,c[1]*2+40),c[2]*.9]:null});CF_CACHE.set(k,v)}
  poe(v,cx,CF_BASE+13);if(s.bambu)g.drawImage(P.pergola,0,0,P.pergola.width,18,Math.round(cx-P.pergola.width/2),CF_BASE+13-v.height+28,P.pergola.width,18);
  poe(P.banco,x0+casa.width-38,CF_BASE+10)}
 else if(s.bambu)poe(P.pergola,cx,CF_BASE+8);
 if(s.patio)poe(P.patio,x0-14,CF_BASE+4);
 if(s.composteira)poe(P.composteira,x0+casa.width+(s.cisterna?32:14),CF_BASE+2);
 if(s.fossabananeira)poe(P.bananeiras,x0-(s.patio?48:20),CF_BASE+16);
 const b=document.createElement('canvas');b.width=CF_W/2;b.height=CF_H/2;const y=b.getContext('2d');y.imageSmoothingEnabled=false;y.drawImage(cv2,0,0,b.width,b.height);pxfGemea(b,cv2);return {alta:cv2,baixa:b}}
const cfPronto=()=>typeof PXF!=='undefined'&&PXF.on&&G&&TSF.casafora&&TSF.casafora.base;
function cfCasa(){const s=cfEstado(),k=JSON.stringify(s);let c=CF_CACHE.get(k);if(!c){if(CF_CACHE.size>24)CF_CACHE.clear();c=cfMonta(s);CF_CACHE.set(k,c)}return c}
// desenha a casa com o pé da porta na base da área dela
function cfDesenha(c,o,alta){const im=cfCasa(),x=o.x*TS+o.w*TS/2-CF_W/4,y=(o.y+o.h)*TS-CF_BASE/2;const b0=SOMBRA.base;SOMBRA.base=[o.x*TS+o.w*TS/2,(o.y+o.h)*TS];try{c.drawImage(alta?im.alta:im.baixa,x,y,CF_W/2,CF_H/2)}finally{SOMBRA.base=b0}}
let CF_FUNDO=false,CF_GRAMA=null;
{const db0=drawBuilding;drawBuilding=function(c,o){if(cfPronto()){
  if(o.k==='casa'){if(CF_FUNDO)return;return cfDesenha(c,o,false)}
  if(CF_FUNDO&&PXF.dentro&&cfFino(o))return}
 return db0(c,o)}}
// versão fina das outras construções do viveiro (o cache do contorno só guardava a metade dos pontos)
function cfFino(o){if(!['galpao','exped','caixa','torneira'].includes(o.k)||(o.k==='galpao'&&G.pinta&&G.pinta.galpao&&G.pinta.galpao!=='vermelho'))return null;const im=spr3('predios',o.k),g=im&&PXF_G.get(im);return g?{im,g}:null}
{const bv0=bgViveiroExtra;bgViveiroExtra=function(c){bv0(c);if(!cfPronto())return;for(const o of scene.objs){if(o.k==='casa'){R(c,'rgba(0,0,0,.18)',o.x*TS+1,(o.y+o.h)*TS-1,o.w*TS-2,3);cfDesenha(c,o,PXF.dentro)}
  else if(PXF.dentro){const f=cfFino(o);if(!f)continue;const x=Math.round(o.x*TS+o.w*TS/2-f.im.width/2),y=(o.y+o.h)*TS-f.im.height;if(o.h>1)R(c,'rgba(0,0,0,.18)',o.x*TS+1,(o.y+o.h)*TS-1,o.w*TS-2,3);c.drawImage(f.g.im,x,y,f.im.width,f.im.height)}}}}
{const bb0=buildBg;buildBg=function(...a){CF_FUNDO=true;CF_GRAMA=null;try{return bb0(...a)}finally{CF_FUNDO=false}}}
// o capim que balança era desenhado também por cima dos telhados: some nos ladrilhos cobertos por construção
function cfCobertos(sc){if(CF_GRAMA&&CF_GRAMA.sc===sc&&CF_GRAMA.n===sc.objs.length)return CF_GRAMA.l;const l=[];for(const o of sc.objs)if(o.w>=2&&o.h>=2&&!['slot','spot'].includes(o.k)&&sc.solid[(o.y|0)*sc.W+(o.x|0)])for(let y=(o.y|0)-1;y<o.y+o.h;y++)for(let x=o.x|0;x<o.x+o.w;x++)if(y>=0&&x<sc.W&&GRAMA[sc.t[y*sc.W+x]])l.push(y*sc.W+x);
 CF_GRAMA={sc,n:sc.objs.length,l};return l}
{const d0=drawAnimTiles;drawAnimTiles=function(c,t){const sc=scene;if(!sc||!sc.objs)return d0(c,t);const l=cfCobertos(sc),v=l.map(i=>sc.t[i]);for(const i of l)sc.t[i]=' ';try{return d0(c,t)}finally{l.forEach((i,k)=>{sc.t[i]=v[k]})}}}
// com o sobrado, as árvores da borda que ficariam atrás do telhado não aparecem por cima dele
if(DESENHO_OBJ.arvborda){const d0=DESENHO_OBJ.arvborda;DESENHO_OBJ.arvborda=(c,o,t)=>{if(scene&&scene.nome==='viveiro'&&cfPronto()&&tem('comodo_quarto2')){const h=scene.objs.find(q=>q.k==='casa');if(h&&o.y<h.y&&o.x>h.x-1.2&&o.x<h.x+h.w+.2)return}return d0(c,o,t)}}
