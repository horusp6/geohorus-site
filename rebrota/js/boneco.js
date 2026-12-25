"use strict";
/* ---------- boneco em "pixel fino" (1.10; veio da amostra de 05/12/2026) ----------
   Desenhado por código, ponto a ponto, com o dobro de pontos do jogo (40×64 pontos finos = 20×32 do jogo, pé no centro de baixo).
   As mesmas medidas valem nas 4 direções (cabeça, tronco, pernas), e o andar tem 4 quadros: parado, passo, parado, outro passo,
   com o corpo subindo 1 ponto no passo e os braços balançando ao contrário das pernas. Lê o LOOK (pele, cabelo, cor do cabelo,
   camisa, roupa, chapéu, sapato, barba, rosto, óculos), então o jogador e os moradores mudam juntos.
   Dois estilos: 'cabecudo' (cabeça grande, estilo fazendinha) e 'proporcional'. Contorno por fora com a cor vizinha escurecida. */
const BONECO={estilo:'cabecudo',cache:new Map(),get on(){return typeof PXF!=='undefined'&&PXF.on&&BONECO.estilo!=='ia'}};
// estilo salvo no aparelho: 'cabecudo' (padrão), 'proporcional' ou 'ia' (os bonecos em camadas da 1.8.6). No desenho clássico vale sempre o antigo.
try{const e=localStorage.getItem('viveiro-boneco');if(e==='proporcional'||e==='ia')BONECO.estilo=e}catch(e){}
const BON_FASE=[0,.7,1,.7,0,-.7,-1,-.7];// fase de cada quadro do andar em 8 quadros
const BON_W=40,BON_H=64,BON_PE=61;// linha de baixo do sapato
const BON_EST={cabecudo:{hw:18,hh:17,tw:14,th:13,lh:11,sh:3,braco:3},proporcional:{hw:14,hh:14,tw:14,th:16,lh:16,sh:3,braco:3}};
const BON_CAM={xadrez:'#C83A2A',viveiro:'#3E8A44',listrada:'#3A6AC8',floral:'#E87AA0',regata:'#E8E0D0',social:'#F2F2EE',jaqueta:'#4A6A9A'};
const BON_CHAP={palha:['#E8C878','#B8904A','#C83A2A'],lenco:['#C8402A','#8A2A1A'],bone:['#C8302A','#8A1E1A'],explorador:['#B8A070','#7A6A40','#5A4A2A'],
 guarda:['#6A7A3A','#4A5A2A','#3A2A1A'],bucket:['#D8C8A0','#A89870'],couro:['#8A5A2A','#5A3A1A','#3A2A1A'],tiara:['#F070A0','#F2C230'],viseira:['#3A78C8','#24508A']};
const bonHex=h=>{if(!h||h[0]!=='#'){const m=/rgb\((\d+),(\d+),(\d+)\)/.exec(h||'');return m?[+m[1],+m[2],+m[3]]:[255,0,255]}const n=h.length===4?h.slice(1).split('').map(c=>c+c).join(''):h.slice(1);return[parseInt(n.slice(0,2),16),parseInt(n.slice(2,4),16),parseInt(n.slice(4,6),16)]};
const bonTom=(h,f,s=0)=>{const [r,g,b]=bonHex(h);const k=v=>Math.max(0,Math.min(255,Math.round(v*f+s)));return '#'+[k(r),k(g),k(b)].map(v=>v.toString(16).padStart(2,'0')).join('')};

function bonDesenha(K,dir,fr,estilo){
 const E=BON_EST[estilo]||BON_EST.cabecudo,g=new Array(BON_W*BON_H).fill(null);
 const P=(x,y,c)=>{x=Math.round(x);y=Math.round(y);if(x>=0&&y>=0&&x<BON_W&&y<BON_H&&c)g[y*BON_W+x]=c};
 const Rf=(x,y,w,h,c)=>{for(let j=0;j<h;j++)for(let i=0;i<w;i++)P(x+i,y+j,c)};
 const lado=dir==='right'||dir==='left',costas=dir==='up',frente=dir==='down';
 // F: fase do passo de -1 a 1 (quadros 0–3: parado, passo, parado, outro passo; 1.11: quadros 8–15 = andar em 8 quadros, com meio passo)
 const F=fr>=8?BON_FASE[(fr-8)&7]:(fr&1?((fr&3)===1?1:-1):0);
 const passo=Math.abs(F)>.5?1:0,qual=F>0?0:1;// 0: perna esquerda/da frente vai, 1: a outra
 // 1.11: no andar em 8 quadros o corpo sobe na passagem (pernas juntas) e desce no apoio (pernas abertas), como num passo de verdade
 const bob=fr>=8?(Math.abs(F)<.3?-1:0):(Math.abs(F)>.85?-1:0),cx=20;
 // cores
 const sk=K.sk,skd=bonTom(sk,.84),skl=bonTom(sk,1.06,6),sh=K.sap||'#5A3418',shd=bonTom(sh,.7);
 const camK=BON_CAM[K.cam]||K.cam,cam=camK,camd=bonTom(cam,.78),caml=bonTom(cam,1.1,8);
 const bc=K.bc||'#3A6AC8',bcd=bonTom(bc,.75),bcl=bonTom(bc,1.12,6),hc=K.hc||'#7A4A22',hcd=bonTom(hc,.72),hcl=bonTom(hc,1.25,14);
 const tipo=K.tipo||'calca';
 // alturas (de baixo para cima)
 const pe=BON_PE,yQuadril=pe-E.sh-E.lh+1+bob,yOmbro=yQuadril-E.th,yCabTopo=yOmbro-E.hh+2,hx=cx;// cabeça encosta 2 pontos no ombro (sem pescoço)
 const camisaPx=(x,y,base)=>{// estampas
  if(K.cam==='xadrez')return ((x>>1)+(y>>1))%3===0?camd:(x%3===0||y%3===0)?bonTom(cam,.88):base;
  if(K.cam==='listrada')return y%3===0?'#F2EEE4':base;
  if(K.cam==='floral')return (x*7+y*13)%11===0?'#F8E870':(x*5+y*3)%13===0?'#FFFFFF':base;
  return base};
 // ---------- pernas ----------
 const perna=(x0,dx,cor,corD,levanta,larg=5)=>{const h=E.lh-levanta;for(let j=0;j<h;j++){const off=Math.round(dx*j/Math.max(1,h-1));
   const xx=x0+off;let c=cor;if(tipo==='bermuda'&&j>=Math.floor(h*.5))c=sk;if(tipo==='saia'&&j>=Math.floor(h*.35))c=sk;
   Rf(xx,yQuadril+j,larg,1,c);P(xx+larg-1,yQuadril+j,c===sk?skd:corD)}
  const fx=x0+dx,fy=yQuadril+h;return[fx,fy]};
 const sapato=(x,y,w,frenteDir)=>{Rf(x,y,w,E.sh,sh);Rf(x,y+E.sh-1,w,1,shd);if(frenteDir>0)P(x+w-1,y,bonTom(sh,1.3,20));else if(frenteDir<0)P(x,y,bonTom(sh,1.3,20));else P(x+1,y,bonTom(sh,1.3,20))};
 // ---------- braços ----------
 const braco=(x,y0,comp,dx,corM,mao,regata)=>{for(let j=0;j<comp;j++){const off=Math.round(dx*j/Math.max(1,comp-1));const manga=!regata&&j<Math.ceil(comp*.45);
   Rf(x+off,y0+j,E.braco,1,manga?corM:sk);P(x+off+E.braco-1,y0+j,manga?camd:skd)}
  const off=Math.round(dx);Rf(x+off,y0+comp,E.braco,2,mao);P(x+off+E.braco-1,y0+comp+1,skd)};
 // ---------- cabelo atrás (comprido, trança, rabo) ----------
 const cab=K.cab||'curto',hw=E.hw,hh=E.hh,hx0=hx-Math.floor(hw/2);
 if(!lado&&(cab==='comprido'||(cab==='tranca'&&costas))){const w=hw+(cab==='comprido'?2:0),x0=hx-Math.floor(w/2);Rf(x0,yCabTopo+hh-4,w,cab==='comprido'?8:2,hcd)}
 if(frente&&cab==='black'){}
 // ---------- corpo por direção ----------
 // perna que vai à frente estica 1 ponto (o pé desce), a de trás levanta até 2 (só no andar em 8 quadros; o de 4 quadros fica como era)
 const levA=fr>=8?(F>0?-Math.round(F):Math.round(-2*F)):(F>0?Math.round(2*F):0),levB=fr>=8?(F<0?-Math.round(-F):Math.round(2*F)):(F<0?Math.round(-2*F):0);
 if(!lado){
  // pernas: esquerda e direita, a levantada fica mais curta (pé sobe)
  const [fxA,fyA]=perna(cx-6,0,bc,bcd,levA),[fxB,fyB]=perna(cx+1,0,bc,bcd,levB);
  sapato(cx-6-(frente?0:0),fyA,6,0);sapato(cx+1,fyB,6,0);
  // tronco
  const tx=cx-Math.floor(E.tw/2);
  for(let j=0;j<E.th;j++)for(let i=0;i<E.tw;i++){if((j===0)&&(i===0||i===E.tw-1))continue;let c=camisaPx(tx+i,yOmbro+j,cam);if(i>=E.tw-2)c=camd;if(j===0)c=caml;P(tx+i,yOmbro+j,c)}
  if(tipo==='macacao'){const yb=yOmbro+Math.floor(E.th*.4);Rf(cx-4,yb,8,yQuadril-yb,bc);Rf(tx,yQuadril-3,E.tw,3,bc);Rf(tx+E.tw-2,yQuadril-3,2,3,bcd);
   Rf(cx-5,yOmbro+1,2,yb-yOmbro-1,bc);Rf(cx+3,yOmbro+1,2,yb-yOmbro-1,bc);if(!costas){P(cx-4,yb+1,'#F2C230');P(cx+3,yb+1,'#F2C230');Rf(cx-2,yb+2,4,2,bcd)}else Rf(cx-1,yb-2,2,2,bcd)}
  else if(tipo==='saia'){Rf(tx-1,yQuadril-2,E.tw+2,2,bc);Rf(tx-2,yQuadril,E.tw+4,Math.ceil(E.lh*.35),bc);Rf(tx+E.tw,yQuadril,2,Math.ceil(E.lh*.35),bcd)}
  else{Rf(tx,yQuadril-2,E.tw,1,'#3A2414');Rf(tx,yQuadril-1,E.tw,1,bc);if(!costas)P(cx,yQuadril-2,'#C8A040')}
  if(K.cam==='viveiro'&&!costas){Rf(cx-2,yOmbro+3,3,3,'#F2C230');P(cx-1,yOmbro+4,'#3E8A44')}
  if(K.cam==='social'&&!costas){P(cx-1,yOmbro+1,camd);P(cx,yOmbro+1,camd);for(let j=3;j<E.th-3;j+=3)P(cx,yOmbro+j,'#B8B8B0')}
  if(K.cam==='jaqueta'&&!costas){Rf(cx-1,yOmbro+1,2,E.th-3,camd)}
  // braços: o da frente desce 1, o de trás sobe 1
  const ab=fr>=8?Math.round(2*F):Math.round(F),comp=E.th-4,reg=K.cam==='regata';// braços balançam ao contrário das pernas
  braco(tx-E.braco,yOmbro+1+(ab<0?-1:0),comp+(ab>0?ab:0),0,cam,sk,reg);
  braco(tx+E.tw,yOmbro+1+(ab>0?-1:0),comp+(ab<0?-ab:0),0,cam,sk,reg);
 }else{
  // de lado (desenhado para a direita; a esquerda é espelhada)
  const s=Math.round(4*F);
  // perna de trás (mais escura) e da frente
  const [fxB,fyB]=perna(cx-3,-s,bcd,bonTom(bc,.6),0,5),[fxA,fyA]=perna(cx-2,s,bc,bcd,passo?1:0,5);
  sapato(fxB-3+2,fyB,7,1);sapato(fxA-3+2,fyA,7,1);
  // braço de trás (atrás do tronco)
  const comp=E.th-4,tx=cx-6,tw=12;// 1.11: tronco de lado mais largo (era 10), para não parecer outro boneco ao virar
  braco(cx-2,yOmbro+1,comp,s*.8,camd,skd,K.cam==='regata');
  for(let j=0;j<E.th;j++)for(let i=0;i<tw;i++){if(j===0&&(i===0||i===tw-1))continue;let c=camisaPx(tx+i,yOmbro+j,cam);if(i<=1)c=camd;if(j===0)c=caml;P(tx+i,yOmbro+j,c)}
  if(tipo==='macacao'){const yb=yOmbro+Math.floor(E.th*.4);Rf(tx+3,yb,tw-3,yQuadril-yb,bc);Rf(tx,yQuadril-3,tw,3,bc);Rf(tx+5,yOmbro+1,2,yb-yOmbro,bc);P(tx+6,yb+1,'#F2C230');Rf(tx,yQuadril-3,1,3,bcd)}
  else if(tipo==='saia'){Rf(tx-1,yQuadril-2,tw+2,2,bc);Rf(tx-2,yQuadril,tw+4,Math.ceil(E.lh*.35),bc)}
  else{Rf(tx,yQuadril-2,tw,1,'#3A2414');Rf(tx,yQuadril-1,tw,1,bc)}
  if(K.cam==='viveiro')Rf(tx+6,yOmbro+3,2,2,'#F2C230');
  // braço da frente, balança ao contrário da perna da frente
  braco(cx-1,yOmbro+1,comp,-s*.8,cam,sk,K.cam==='regata');
 }
 // ---------- cabeça ----------
 const yC=yCabTopo,hwL=hw,x0=hx-Math.floor(hwL/2)+(lado?1:0);
 for(let j=0;j<hh;j++)for(let i=0;i<hwL;i++){const canto=(j<2||j>=hh-2)&&(i===0||i===hwL-1)||(j===0||j===hh-1)&&(i===1||i===hwL-2);if(canto)continue;
  let c=sk;if(!lado&&i>=hwL-2)c=skd;if(lado&&i<=1)c=skd;if(j===hh-1||(j===hh-2&&!lado))c=skd;if(j===1&&i>2&&i<hwL-3)c=skl;P(x0+i,yC+j,c)}
 const olhoY=yC+Math.round(hh*.52);
 if(frente){// orelhas, olhos, boca, bochechas
  Rf(x0-1,olhoY,1,3,skd);Rf(x0+hwL,olhoY,1,3,skd);
  const ex1=hx-Math.round(hwL*.25)-1,ex2=hx+Math.round(hwL*.25)-1;
  const sono=K.rosto==='sono';
  for(const ex of [ex1,ex2]){if(sono){Rf(ex,olhoY+1,2,1,'#2A1A10')}else{Rf(ex,olhoY,2,3,'#2A1A10');P(ex,olhoY,'#FFFFFF')}}
  Rf(ex1-1,olhoY+3,2,1,'#F09A80');Rf(ex2+1,olhoY+3,2,1,'#F09A80');
  if(K.rosto==='sorriso'){P(hx-2,olhoY+4,'#8A3A2A');Rf(hx-1,olhoY+5,2,1,'#8A3A2A');P(hx+1,olhoY+4,'#8A3A2A')}else Rf(hx-1,olhoY+4,2,1,'#B86A4A');
  if(K.rosto==='sardas'){const sd=bonTom(sk,.72);P(ex1,olhoY+3,sd);P(ex1+2,olhoY+4,sd);P(ex2,olhoY+4,sd);P(ex2+2,olhoY+3,sd)}
  if(K.barba&&K.barba!=='nenhuma'){const b=hc;if(K.barba==='cheia'){Rf(x0+1,olhoY+3,hwL-2,hh-(olhoY-yC)-3,b);Rf(hx-1,olhoY+4,2,1,'#8A4A3A')}
   else if(K.barba==='cavanhaque'){Rf(hx-2,olhoY+5,4,hh-(olhoY-yC)-5,b);Rf(hx-2,olhoY+3,4,1,b)}else Rf(hx-3,olhoY+3,6,1,b)}
  if(K.aces==='oculos'){Rf(ex1-1,olhoY-1,4,4,'#2A2A2A');Rf(ex2-1,olhoY-1,4,4,'#2A2A2A');Rf(ex1,olhoY,2,2,'#9AD8F0');Rf(ex2,olhoY,2,2,'#9AD8F0');Rf(ex1+3,olhoY,ex2-ex1-3,1,'#2A2A2A')}
 }else if(lado){
  Rf(hx-2,olhoY,2,3,skd);// orelha
  const ex=x0+hwL-4;if(K.rosto==='sono')Rf(ex,olhoY+1,2,1,'#2A1A10');else{Rf(ex,olhoY,2,3,'#2A1A10');P(ex+1,olhoY,'#FFFFFF')}
  P(x0+hwL,olhoY+2,sk);P(x0+hwL,olhoY+3,skd);// nariz
  Rf(ex-1,olhoY+3,2,1,'#F09A80');P(x0+hwL-2,olhoY+5,'#B86A4A');
  if(K.barba&&K.barba!=='nenhuma'){if(K.barba==='cheia')Rf(x0+3,olhoY+3,hwL-3,hh-(olhoY-yC)-3,hc);else if(K.barba==='cavanhaque')Rf(x0+hwL-4,olhoY+5,4,hh-(olhoY-yC)-5,hc);else Rf(x0+hwL-4,olhoY+4,4,1,hc)}
  if(K.aces==='oculos'){Rf(ex-1,olhoY-1,4,4,'#2A2A2A');Rf(ex,olhoY,2,2,'#9AD8F0');Rf(x0+2,olhoY,ex-x0-2,1,'#2A2A2A')}
 }
 // ---------- cabelo ----------
 const topo=yC,cabFr=(rows)=>{for(let j=0;j<rows;j++)for(let i=0;i<hwL;i++){const canto=j===0&&(i<2||i>hwL-3);if(canto)continue;P(x0+i,topo+j,j===1&&i>2&&i<hwL/2?hcl:(i>=hwL-2&&!lado)?hcd:hc)}};
 if(cab!=='careca'){
  if(cab==='black'){const w=hwL+6,h=hh-3,xx=hx-Math.floor(w/2)+(lado?-1:0);for(let j=0;j<h;j++)for(let i=0;i<w;i++){const dxn=(i-(w-1)/2)/(w/2),dyn=(j-(h-1)/2)/(h/2);if(dxn*dxn+dyn*dyn>1.05)continue;
    if(frente&&j>=h*.55&&i>2&&i<w-3)continue;if(lado&&j>=h*.55&&i>w*.45)continue;P(xx+i,topo-5+j,(i+j*3)%7===0?hcl:(i>w*.7?hcd:hc))}}
  else{
   const f=cab==='franja'?6:4;cabFr(costas?hh-3:f);
   if(frente||costas){// laterais
    const side=cab==='comprido'||cab==='tranca'?hh-2:cab==='cacheado'?hh-4:Math.round(hh*.55);Rf(x0-1,topo+1,2,side,hc);Rf(x0+hwL-1,topo+1,2,side,hcd);
    if(frente){for(let i=2;i<hwL-2;i+=3)P(x0+i,topo+f,hc)}}
   if(lado){const lw=Math.round(hwL*.5),lh=cab==='comprido'?hh+2:cab==='franja'||cab==='cacheado'?hh-3:hh-5;for(let j=0;j<lh;j++){const enc=j>=lh-2?(j-lh+3):0;Rf(x0-1+enc,topo+1+j,lw-enc,1,hc);P(x0-1+enc,topo+1+j,hcd)}
    for(let i=lw;i<hwL-1;i+=3)P(x0+i,topo+4,hc);Rf(x0+lw-2,olhoY-2,2,3,hc);Rf(hx-3,olhoY,2,3,sk);P(hx-3,olhoY+1,skd);P(hx-3,olhoY+2,skd)}
   if(cab==='cacheado'){for(let k=0;k<hwL+2;k+=2){P(x0-1+k,topo-1,hc);if(k%4===0)P(x0-1+k,topo-2,hcl)}if(!lado){P(x0-2,topo+3,hc);P(x0+hwL+1,topo+3,hcd);P(x0-2,topo+6,hc);P(x0+hwL+1,topo+6,hcd)}}
   if(cab==='coque'){const bx=lado?x0+1:hx-3;Rf(bx,topo-4,6,5,hc);Rf(bx+1,topo-5,4,1,hc);P(bx+1,topo-3,hcl);Rf(bx+5,topo-3,1,3,hcd)}
   if(cab==='rabo'){if(costas){Rf(hx-1,topo+hh-6,3,9,hc);Rf(hx+1,topo+hh-6,1,9,hcd)}else if(lado){Rf(x0-3,topo+5,3,8,hc);P(x0-3,topo+12,hcd)}}
   if(cab==='tranca'){if(costas){for(let j=0;j<12;j++)Rf(hx-1+(j%2),topo+hh-4+j,3,1,j%2?hcd:hc)}else if(lado){for(let j=0;j<10;j++)Rf(x0-2+(j%2),topo+hh-3+j,2,1,j%2?hcd:hc)}}
  }
 }
 // ---------- chapéu ----------
 const ch=K.ch||'nenhum',C=BON_CHAP[ch];
 if(ch!=='nenhum'&&C){
  if(ch==='palha'||ch==='explorador'||ch==='guarda'||ch==='couro'){const aba=hwL+(ch==='guarda'?6:8),ax=hx-Math.floor(aba/2)+(lado?1:0),cw=hwL-4,cxh=hx-Math.floor(cw/2)+(lado?1:0),cy=topo-4,ay=topo+1;
   Rf(cxh,cy,cw,6,C[0]);Rf(cxh+cw-2,cy,2,6,C[1]);Rf(cxh+1,cy-1,cw-2,1,C[0]);if(ch==='couro'){P(hx,cy-1,C[1]);P(hx-1,cy,C[1])}
   if(C[2])Rf(cxh,cy+4,cw,2,C[2]);
   Rf(ax,ay,aba,2,C[0]);Rf(ax,ay+1,aba,1,C[1]);if(ch==='couro'){P(ax,ay-1,C[0]);P(ax+aba-1,ay-1,C[0])}
   if(ch==='palha')for(let i=1;i<aba;i+=3)P(ax+i,ay,bonTom(C[0],.88))}
  else if(ch==='bone'){const cw=hwL+2,xx=hx-Math.floor(cw/2)+(lado?1:0);Rf(xx+1,topo-2,cw-2,1,C[0]);Rf(xx,topo-1,cw,5,C[0]);Rf(xx,topo+3,cw,1,C[1]);P(hx,topo-2,C[1]);
   if(frente)Rf(xx+1,topo+4,cw-2,2,C[1]);else if(lado)Rf(xx+cw-1,topo+3,6,2,C[1])}
  else if(ch==='bucket'){const cw=hwL+2,xx=hx-Math.floor(cw/2)+(lado?1:0);Rf(xx+1,topo-3,cw-2,5,C[0]);Rf(xx-2,topo+2,cw+4,2,C[0]);Rf(xx-2,topo+3,cw+4,1,C[1]);Rf(xx+cw-3,topo-3,2,5,C[1])}
  else if(ch==='lenco'){const cw=hwL+2,xx=hx-Math.floor(cw/2)+(lado?1:0);Rf(xx,topo-1,cw,5,C[0]);for(let i=1;i<cw;i+=3)P(xx+i,topo+1,'#F4E4C0');if(!frente)Rf(lado?xx-2:hx-1,topo+3,3,4,C[1])}
  else if(ch==='tiara'){for(let i=0;i<hwL;i+=3){P(x0+i,topo+1,C[i%2?1:0]);P(x0+i+1,topo+1,'#FFFFFF')}}
  else if(ch==='viseira'){Rf(x0,topo+2,hwL,2,C[0]);if(frente)Rf(x0+1,topo+4,hwL-2,2,C[1]);else if(lado)Rf(x0+hwL,topo+3,5,2,C[1])}
 }
 if(K.aces==='lenco'&&!costas)Rf(hx-4,yOmbro,8,2,'#D8402A');
 // ---------- contorno: ponto vazio encostado no desenho vira a cor vizinha bem escura ----------
 const out=g.slice();for(let y=0;y<BON_H;y++)for(let x=0;x<BON_W;x++){if(g[y*BON_W+x])continue;let viz=null;
  for(const [dx,dy] of [[0,1],[0,-1],[1,0],[-1,0]]){const X=x+dx,Y=y+dy;if(X<0||Y<0||X>=BON_W||Y>=BON_H)continue;const c=g[Y*BON_W+X];if(c){viz=c;if(dy===-1)break}}
  if(viz)out[y*BON_W+x]=bonTom(viz,.34)}
 const cv=document.createElement('canvas');cv.width=BON_W;cv.height=BON_H;const c2=cv.getContext('2d'),im=c2.createImageData(BON_W,BON_H);
 for(let i=0;i<out.length;i++){const c=out[i];if(!c)continue;const [r,gg,b]=bonHex(c);im.data[i*4]=r;im.data[i*4+1]=gg;im.data[i*4+2]=b;im.data[i*4+3]=255}
 c2.putImageData(im,0,0);return cv}
function bonQuadro(K,dir,fr,estilo){const d=dir==='left'?'right':dir,key=[estilo,d,fr>=8?fr:fr&3,K.sk,K.cab,K.hc,K.cam,K.tipo,K.bc,K.ch,K.sap,K.barba,K.rosto,K.aces].join('|');
 let cv=BONECO.cache.get(key);if(!cv){cv=bonDesenha(K,d,fr>=8?fr:fr&3,estilo);BONECO.cache.set(key,cv)}return cv}
{const dc0=drawChar;drawChar=function(c,x,y,dir,fr,L,carry){if(!BONECO.on)return dc0(c,x,y,dir,fr,L,carry);const K=lookCores(L),cv=bonQuadro(K,dir,fr,BONECO.estilo);
 c.save();const sm=c.imageSmoothingEnabled;c.imageSmoothingEnabled=false;
 if(dir==='left'){c.translate(x*2,0);c.scale(-1,1)}c.drawImage(cv,x-BON_W/4,y-BON_PE/2-.5,BON_W/2,BON_H/2);c.imageSmoothingEnabled=sm;c.restore();
 if(carry&&dir!=='up'){const lado=dir==='left'?-1:1,rx=dir==='down'?x+6:x+lado*4;c.save();if(dir==='left'){c.translate(x*2,0);c.scale(-1,1)}const xx=dir==='left'?x+4:rx;
  R(c,'#4F8FD0',xx,y-12,6,5);R(c,'#7AB0E8',xx,y-12,6,1);R(c,'#4F8FD0',xx+6,y-13,2,1);c.restore()}}}
// o boneco já tem contorno: comContorno desenha direto (sem contorno extra nem relevo)
{const cc0=comContorno;comContorno=function(c,ax,ay,fn,col){if(BONECO.on&&/drawChar\(/.test(String(fn)))return fn(c);return cc0(c,ax,ay,fn,col)}}
const BON_NOMES={cabecudo:'cabeçudo',proporcional:'proporcional',ia:'antigo'};
function mudarBoneco(e){BONECO.estilo=BON_NOMES[e]?e:'cabecudo';try{if(BONECO.estilo==='cabecudo')localStorage.removeItem('viveiro-boneco');else localStorage.setItem('viveiro-boneco',BONECO.estilo)}catch(err){}}
{const j0=GT.jogo;GT.jogo=()=>j0()+`<h3>Boneco</h3><p class="sm">Jogador e moradores no pixel fino. Cabeçudo mostra melhor o rosto; proporcional é mais alto; antigo são os bonecos da 1.9.1. No desenho clássico vale o antigo.</p>
 <div class="row">${Object.keys(BON_NOMES).map(e=>`<button data-jogo="boneco:${e}" class="${BONECO.estilo===e?'y':''}">${BON_NOMES[e][0].toUpperCase()+BON_NOMES[e].slice(1)}</button>`).join('')}</div>`}
{const a0=acaoJogo;acaoJogo=function(a){if(typeof a==='string'&&a.startsWith('boneco:')){mudarBoneco(a.slice(7));toast('Boneco: '+BON_NOMES[BONECO.estilo],2000);return abrirGestao()}return a0(a)}}
// prévias do espelho e da criação de personagem (canvas 112×36): no pixel fino viram 224×72 com escala 2, para o boneco aparecer com todos os pontos
setInterval(()=>{if(!BONECO.on)return;for(const id of ['prev','crPrev']){const cv=document.getElementById(id);if(!cv||cv.width!==112||cv.dataset.px2)continue;
 cv.dataset.px2='1';if(!cv.style.width)cv.style.width=(cv.getBoundingClientRect().width||224)+'px';cv.width=224;cv.height=72;const c=cv.getContext('2d');c.setTransform(2,0,0,2,0,0);c.imageSmoothingEnabled=false}},250);
