"use strict";
/* ---------- pixel fino e chão novo (1.10.0) ----------
   O Paulo escolheu (05/12) o "pixel fino" para o jogo todo e aprovou (09/12) o tileset novo gerado pelo Vertex AI.
   Como funciona:
   1. A tela passa a ter o tamanho real do monitor (VW·k × VH·k, k par) e a escala k vai na transformação do ctx: tudo que é desenhado
      por código fica igual (cada pixel do jogo vira k×k), mas uma imagem que tem "gêmea" 2× (PXF_G) entra com o dobro de pontos.
   2. Gêmeas 2×: árvores (cada espécie com folhas, flor e fruto, de imagens/px2), bichos, insetos, fungos e peixes (de imagens/px2),
      o fundo da cena (chão novo de imagens/tileset.js, montado numa segunda passada do buildBg em 2×) e peças do PRAD.
   3. Bordas de transição (grama sobre terra, margem de água) são feitas aqui, por código, com os próprios tiles novos.
   4. A ficha de detalhe (abrirFP, canvas próprio) não muda.
   "Desenho: clássico" na aba Jogo volta ao jogo como era na 1.9.1 (escolha guardada no aparelho, localStorage 'viveiro-desenho').
   Este arquivo carrega por último (depois de tela.js), porque embrulha resize, draw, buildBg, drawTile e bgDetalhes. */
const PXF={on:true,k:1,cru:false,dentro:false,base:null};
try{if(localStorage.getItem('viveiro-desenho')==='classico')PXF.on=false}catch(e){}
const PXF_G=new WeakMap();
function pxfGemea(baixa,alta){if(!baixa||!alta||PXF_G.has(baixa))return;const s=alta.width/baixa.width;if(Math.abs(alta.height/baixa.height-s)>.01)return;PXF_G.set(baixa,{im:alta,s})}

// ---- 1. ctx com escala k e troca pela gêmea (vindo da amostra hd.js, só o modo pixel fino) ----
{const st0=ctx.setTransform.bind(ctx);ctx.setTransform=function(a,b,c,d,e,f){if(typeof a==='object'||a===undefined)return st0(a);const k=PXF.cru?1:PXF.k;return st0(a*k,b*k,c*k,d*k,e*k,f*k)};
 const di0=ctx.drawImage;ctx.drawImage=function(im,...a){const g=PXF.on&&im&&PXF_G.get(im);if(!g)return di0.call(ctx,im,...a);const s=g.s,j=g.im,sm=ctx.imageSmoothingEnabled;ctx.imageSmoothingEnabled=false;
  try{if(a.length===2)di0.call(ctx,j,a[0],a[1],im.width,im.height);else if(a.length===4)di0.call(ctx,j,a[0],a[1],a[2],a[3]);else di0.call(ctx,j,a[0]*s,a[1]*s,a[2]*s,a[3]*s,a[4],a[5],a[6],a[7])}
  finally{ctx.imageSmoothingEnabled=sm}}}
// resize: com o pixel fino, k é PAR (cada ponto da arte 2× vira um quadrado inteiro de pixels da tela; com k ímpar sairiam colunas desiguais)
{const r0=resize;removeEventListener('resize',r0);resize=function(){if(!PXF.on){PXF.k=1;r0();ctx.setTransform(1,0,0,1,0,0);return}
  const w=innerWidth,h=innerHeight,dpr=Math.min(4,devicePixelRatio||1),cabe=Math.max(2,Math.min(w/(10*TS),h/(8*TS)));const pref=typeof TELA!=='undefined'?TELA.pref:null;
  const par=x=>Math.max(2,2*Math.round(x*dpr/2)),kAuto=par(clamp(cabe,2,3));// pequenos: sempre um passo abaixo do automático (no celular o par mais perto de 2 dava o mesmo k); grandes: nunca abaixo do automático
  const k=pref===2?Math.max(2,Math.min(par(Math.min(2,cabe)),kAuto-2)):pref===3?Math.max(kAuto,par(Math.min(3,cabe))):kAuto;SC=k/dpr;PXF.k=k;
  VW=Math.ceil(w*dpr/k);VH=Math.ceil(h*dpr/k);cv.width=VW*k;cv.height=VH*k;cv.style.width=(VW*k/dpr)+'px';cv.style.height=(VH*k/dpr)+'px';ctx.imageSmoothingEnabled=false;ctx.setTransform(1,0,0,1,0,0)};
 addEventListener('resize',resize)}
// a sombra é desenhada numa camada do tamanho real da tela
{const p0=passoSombras;passoSombras=function(t){if(!PXF.on||PXF.k===1)return p0(t);const vw=VW,vh=VH;VW=vw*PXF.k;VH=vh*PXF.k;PXF.cru=true;try{return p0(t)}finally{VW=vw;VH=vh;PXF.cru=false}}}
{const d0=draw;draw=function(t){ctx.setTransform(1,0,0,1,0,0);return d0(t)}}

// ---- 2a. árvores (cada espécie com as suas folhas, flor e fruto), bichos, insetos, fungos e peixes em 2× ----
const PX2={};if(typeof HD_PX2!=='undefined')for(const cat in HD_PX2){const A=HD_PX2[cat],im=new Image();PX2[cat]={};im.onload=()=>{for(const k in A.pos){const i=A.pos[k],c=document.createElement('canvas');c.width=A.w;c.height=A.h;
 c.getContext('2d').drawImage(im,(i%A.cols)*A.w,Math.floor(i/A.cols)*A.h,A.w,A.h,0,0,A.w,A.h);PX2[cat][k]=c}pxfLigaSprites()};im.src=A.arq}
function pxfLigaSprites(){if(typeof SPRITES==='undefined')return;const P=PX2.arvores||{};
 for(const sp in SPRITES.arvores||{}){const S=SPRITES.arvores[sp];for(const v in S){const g=P[sp+'-'+v];if(!g||!spriteOk(S[v])||PXF_G.has(S[v]))continue;pxfGemea(S[v],g);
   const b=typeof BORDA_IM!=='undefined'&&BORDA_IM.get(sp+'|'+v);if(b&&!PXF_G.has(b)){const c2=document.createElement('canvas');c2.width=b.width*2;c2.height=b.height*2;const x=c2.getContext('2d');x.imageSmoothingEnabled=false;x.drawImage(g,0,0,c2.width,c2.height);pxfGemea(b,c2)}}}
 for(const cat of ['bichos','insetos','fungos','peixes']){const C=SPRITES[cat]||{},Q=PX2[cat]||{};for(const id in C){const g=Q[id];if(!g)continue;// 1.11: o quadro 'b' tem gêmea própria ('<id>-b', px2-quadro-b.py); sem ela, o 'b' usa a do 'a' (bicho parado no pixel fino)
  for(const q of ['a','b']){const gq=q==='b'&&Q[id+'-b']||g;const im=C[id][q],cur=spriteOk(im)&&PXF_G.get(im);if(spriteOk(im)&&(!cur||cur.im!==gq)){PXF_G.delete(im);pxfGemea(im,gq)}}}}
 // prédios, móveis, culturas e enfeites (px2-juntar.py): chave '<id>-<quadro>'
 for(const cat of ['predios','moveis','culturas','enfeites','fases','flores','decos','perigos']){const C=SPRITES[cat]||{},Q=PX2[cat];if(!Q)continue;for(const id in C)for(const q in C[id]){const g=Q[id+'-'+q];if(g&&spriteOk(C[id][q]))pxfGemea(C[id][q],g)}}}
// os sprites carregam aos poucos (atlas por categoria, borda reduzida sob demanda): liga de novo por um tempo
{let n=0;const it=setInterval(()=>{pxfLigaSprites();if(++n>90)clearInterval(it)},700)}
{const sb0=typeof spriteBorda==='function'?spriteBorda:null;if(sb0)spriteBorda=function(sp,v,im){const r=sb0(sp,v,im);if(PXF.on&&r&&!PXF_G.has(r)){const g=(PX2.arvores||{})[sp+'-'+v];if(g){const c2=document.createElement('canvas');c2.width=r.width*2;c2.height=r.height*2;const x=c2.getContext('2d');x.imageSmoothingEnabled=false;x.drawImage(g,0,0,c2.width,c2.height);pxfGemea(r,c2)}}return r}}

// ---- 2b. peças do tileset (32 pontos por tile) ----
const TSF={};let TSF_OK=false;
if(typeof TILESET!=='undefined'){let falta=Object.keys(TILESET).length;for(const f in TILESET){const T=TILESET[f],im=new Image();TSF[f]={};im.onload=()=>{for(const rc in T.pos){const [x,y,w,h]=T.pos[rc],c=document.createElement('canvas');c.width=w;c.height=h;
  const g=c.getContext('2d');g.drawImage(im,x,y,w,h,0,0,w,h);TSF[f][rc]=c}if(--falta===0){TSF_OK=true;if(PXF.on&&scene&&G)buildBg()}};im.src=T.img}}
// peça 2× e a "baixa" (metade, para o modo clássico e para a sombra); desenhar a baixa no ctx troca pela 2×
const PXF_BAIXA=new Map();
function pxfPeca(f,rc){const k=f+'|'+rc;let b=PXF_BAIXA.get(k);if(b)return b;const g=TSF[f]&&TSF[f][rc];if(!g)return null;
 b=document.createElement('canvas');b.width=Math.ceil(g.width/2);b.height=Math.ceil(g.height/2);const x=b.getContext('2d');x.imageSmoothingEnabled=false;x.drawImage(g,0,0,b.width,b.height);pxfGemea(b,g);PXF_BAIXA.set(k,b);return b}
// desenha a peça com a base (centro de baixo) em (cx, by), em pixels do jogo
function pxfObj(c,f,rc,cx,by){const b=pxfPeca(f,rc);if(!b)return false;c.drawImage(b,Math.round(cx-b.width/2),Math.round(by-b.height));return true}

// ---- 3. chão novo: qual tile do tileset para cada letra de chão ----
// [lista de peças (repetir = mais frequente), véu de cor opcional por cima (sombra de mata, água mais funda)]
const CHAO_NOVO={
 g:[['r1c1','r1c1','r1c1','r1c1','r1c1','r1c1','r1c1','r1c1','r1c5','r1c5','r1c2','r1c3']],
 m:[['r1c1','r1c1','r1c1','r1c1','r1c1','r1c5','r1c5','r1c3'],'rgba(10,50,10,.16)'],
 n:[['r1c1','r1c1','r1c1','r1c1','r1c5','r1c3'],'rgba(10,45,10,.26)'],
 v:[['r1c1','r1c1','r1c1','r1c1','r1c5','r1c3'],'rgba(0,50,60,.04)'],
 B:[['r1c1','r1c1','r1c5'],'rgba(20,70,60,.12)'],
 q:[['r1c1','r1c1','r1c1','r1c5','r1c3'],'rgba(0,30,0,.34)'],
 p:[['r2c1','r2c1','r2c1','r2c1','r2c1','r2c1','r2c2','r2c2','r2c4']],
 e:[['r2c1','r2c1','r2c1','r2c1','r2c2']],
 D:[['r3c1']],
 S:[['r8c8']],
 Z:[['r8c8'],'rgba(120,90,60,.10)'],
 a:[['r6c1']],
 s:[['r6c1','r6c1','r6c1','r6c1','r6c1','r6c1','r6c1','r6c2']],
 u:[['r6c1','r6c1','r6c1','r6c1','r6c1','r6c1','r6c2'],'rgba(90,130,40,.10)'],
 P:[['r6c1']],
 h:[['r7c3']],
 c:[['r7c1','r7c1','r7c1','r7c1','r7c2']],
 k:[['r7c5','r7c5','r7c5','r7c6']],
 j:[['r7c7']],
 f:[['r3c7','r3c7','r3c7','r3c7','r3c7','r3c6']],
 l:[['r3c6','r3c7']],
 R:[['r3c8']],
 w:[['r5c1','r5c2']],
 o:[['r5c1','r5c2'],'rgba(0,40,120,.16)'],
};
// prioridade de borda: o chão de prioridade maior avança um pouco por cima do vizinho de prioridade menor
const PRIO_CHAO={g:3,m:3,n:3,v:3,q:3,h:3,c:2.5,B:2.5,p:2,e:2,D:2,S:2,Z:2,a:2,s:2.5,u:2.5,P:2,k:2.5,j:2,f:2,l:2,R:2,w:1,o:1};
// chão por baixo das árvores da borda ('T'): o chão mais comum da cena, com sombra
function pxfBaseCena(sc){const n={};for(const ch of sc.t)if(CHAO_NOVO[ch])n[ch]=(n[ch]||0)+1;let m=null;for(const ch in n)if(!m||n[ch]>n[m])m=ch;return m}
function pxfTileCh(ch,x,y){const d=CHAO_NOVO[ch];if(!d)return null;const L=d[0];return L[H(x*7+3,y*11+5)%L.length]}
// desenha o tile novo (32 pontos) na célula; c está na escala 2×, então o tile ocupa TS×TS do jogo
function pxfDesenhaTile(c,ch,x,y,veu){const rc=pxfTileCh(ch,x,y),g=rc&&TSF['chao-mata'][rc];if(!g)return false;c.drawImage(g,x*TS,y*TS,TS,TS);
 const v=veu||CHAO_NOVO[ch][1];if(v){c.fillStyle=v;c.fillRect(x*TS,y*TS,TS,TS)}return true}
// bordas: faixa irregular do vizinho (2 a 5 pontos), linha escura de 1 ponto na frente dela e espuma na água
const PXF_TMP=document.createElement('canvas');PXF_TMP.width=PXF_TMP.height=32;const PXF_TX=PXF_TMP.getContext('2d');
function pxfBorda(c,sc,x,y){const W=sc.W,Hh=sc.H,ch=sc.t[y*W+x],p=PRIO_CHAO[ch];if(!p)return;
 const viz=(dx,dy)=>{const nx=x+dx,ny=y+dy;if(nx<0||ny<0||nx>=W||ny>=Hh)return null;const n=sc.t[ny*W+nx];return PRIO_CHAO[n]>p&&CHAO_NOVO[n]?n:null};
 for(const [dx,dy] of [[0,-1],[0,1],[-1,0],[1,0]]){const n=viz(dx,dy);if(!n)continue;
  const rc=pxfTileCh(n,x+dx,y+dy),g=TSF['chao-mata'][rc];if(!g)continue;
  // máscara: profundidade por coluna (ou linha) com ruído suave
  PXF_TX.clearRect(0,0,32,32);PXF_TX.globalCompositeOperation='source-over';PXF_TX.fillStyle='#000';const fundo=[];
  for(let i=0;i<32;i++){const hh=H(x*131+i+(dx+2)*977,y*71+(dy+2)*313),dd=2+((hh>>3)%3)+(i%8<3?1:0);fundo.push(dd);
   if(dy===-1)PXF_TX.fillRect(i,0,1,dd);else if(dy===1)PXF_TX.fillRect(i,32-dd,1,dd);else if(dx===-1)PXF_TX.fillRect(0,i,dd,1);else PXF_TX.fillRect(32-dd,i,dd,1)}
  PXF_TX.globalCompositeOperation='source-in';PXF_TX.drawImage(g,0,0);const v=CHAO_NOVO[n][1];if(v){PXF_TX.fillStyle=v;PXF_TX.fillRect(0,0,32,32)}PXF_TX.globalCompositeOperation='source-over';
  c.drawImage(PXF_TMP,x*TS,y*TS,TS,TS);
  // linha de contorno (1 ponto = meio pixel do jogo) logo depois da faixa
  const agua=PRIO_CHAO[ch]===1;c.fillStyle=agua?'rgba(230,250,255,.55)':'rgba(40,30,10,.28)';
  for(let i=0;i<32;i++){const dd=fundo[i];const X=x*TS,Y=y*TS;if(dy===-1)c.fillRect(X+i/2,Y+dd/2,.5,.5);else if(dy===1)c.fillRect(X+i/2,Y+TS-dd/2-.5,.5,.5);else if(dx===-1)c.fillRect(X+dd/2,Y+i/2,.5,.5);else c.fillRect(X+TS-dd/2-.5,Y+i/2,.5,.5)}}}

// ---- 4. segunda passada do buildBg, num canvas 2× ----
const PXF_WD=Object.getOwnPropertyDescriptor(HTMLCanvasElement.prototype,'width'),PXF_HD=Object.getOwnPropertyDescriptor(HTMLCanvasElement.prototype,'height');
function pxfCanvas2x(e){Object.defineProperty(e,'width',{configurable:true,get(){return PXF_WD.get.call(this)/2},set(v){PXF_WD.set.call(this,v*2)}});
 Object.defineProperty(e,'height',{configurable:true,get(){return PXF_HD.get.call(this)/2},set(v){PXF_HD.set.call(this,v*2)}});
 const gc=e.getContext.bind(e);e.getContext=function(...a){const c=gc(...a);if(c&&!c._pxf){c._pxf=1;c.setTransform(2,0,0,2,0,0);c.imageSmoothingEnabled=false}return c}}
function pxfFundo(bb0){const um=bgCanvas,sc=scene;if(!um||!sc||!TSF_OK)return;
 const ce=document.createElement;let alvo=null;PXF.base=pxfBaseCena(sc);
 document.createElement=function(t,...o){const e=ce.call(document,t,...o);if(!alvo&&String(t).toLowerCase()==='canvas'){alvo=e;pxfCanvas2x(e)}return e};
 PXF.dentro=true;try{bb0()}catch(err){console.warn('pixel fino: fundo 2×',err)}finally{delete document.createElement;PXF.dentro=false}
 const dois=bgCanvas;bgCanvas=um;if(!alvo||alvo!==dois)return;delete dois.width;delete dois.height;delete dois.getContext;
 if(dois.width===um.width*2)pxfGemea(um,dois)}
{const bb0=buildBg;buildBg=function(...a){const r=bb0(...a);if(PXF.on)pxfFundo(()=>bb0(...a));return r}}
// na passada 2×: letras com tile novo usam o tile; 'T' sem estilo de borda próprio ganha o chão da cena com sombra
{const dt0=drawTile;drawTile=function(c,ch,x,y){if(PXF.dentro&&scene&&!['casa','galpaoint','museu'].includes(scene.nome)){
  if(CHAO_NOVO[ch]&&pxfDesenhaTile(c,ch,x,y))return;
  if(ch==='T'&&PXF.base){const est=typeof ESTILO_BORDA!=='undefined'?ESTILO_BORDA[scene.nome]:null;if(!est||/primaria|amazonia|vereda/.test(est)){if(pxfDesenhaTile(c,PXF.base,x,y,'rgba(0,30,0,.32)'))return}}}
 return dt0(c,ch,x,y)}}
// os detalhes antigos (manchas de luz e bordas de grama com as cores velhas) dão lugar às bordas novas
{const bd0=bgDetalhes;bgDetalhes=function(c,sc){if(!PXF.dentro||['casa','galpaoint','museu'].includes(sc.nome))return bd0(c,sc);
  for(let y=0;y<sc.H;y++)for(let x=0;x<sc.W;x++)pxfBorda(c,sc,x,y);
  // luz e sombra grandes e suaves na grama (como antes, mas bem leves)
  if(typeof LEVE!=='undefined'&&LEVE.on)return;// 1.13: os quadrados de luz apareciam como remendos; a variação agora vem do próprio chão (js/leve.js)
  for(let y=0;y<sc.H;y++)for(let x=0;x<sc.W;x++){if(PRIO_CHAO[sc.t[y*sc.W+x]]<3)continue;const n=Math.sin(x*.31+1)+Math.sin(y*.27)+Math.sin((x+y)*.13+2);
   if(n>1.3){c.fillStyle='rgba(255,255,200,.05)';c.fillRect(x*TS,y*TS,TS,TS)}else if(n<-1.3){c.fillStyle='rgba(0,30,0,.06)';c.fillRect(x*TS,y*TS,TS,TS)}}}}

// ---- 5. peças novas no PRAD (o desenho por espécie das mudas não muda) ----
{const emb=(k,fn)=>{const d0=DESENHO_OBJ[k];if(!d0)return;DESENHO_OBJ[k]=function(c,o,t){if(PXF.on&&TSF_OK&&c===ctx&&fn(c,o,t))return;return d0(c,o,t)}};
 // capim alto: três touceiras de braquiária, balançando 1 pixel com o vento
 emb('mato',(c,o,t)=>pxfObj(c,'prad',['r3c1','r3c2','r3c3'][o.i%3],o.x*TS+8+(Math.sin(t*2.2+o.i)>.6?1:0),o.y*TS+16));
 emb('formig',(c,o)=>pxfObj(c,'prad','r1c5',o.x*TS+8,o.y*TS+16));
 emb('cercaq',(c,o)=>pxfObj(c,'prad','r4c4',o.x*TS+8,o.y*TS+16));
 emb('lixo',(c,o)=>pxfObj(c,'prad',o.i===0?'r3c8':'r3c5',o.x*TS+8,o.y*TS+16));
 emb('regenat',(c,o)=>pxfObj(c,'prad',['r5c1','r5c2','r5c3'][H(o.x,o.y)%3],o.x*TS+8,o.y*TS+15))}

// ---- 6. opção na aba Jogo ----
function mudarDesenho(on){PXF.on=!!on;try{if(on)localStorage.removeItem('viveiro-desenho');else localStorage.setItem('viveiro-desenho','classico')}catch(e){}resize();if(scene&&G)buildBg()}
{const j0=GT.jogo;GT.jogo=()=>j0()+`<h3>Desenho</h3><p class="sm">Pixel fino: chão, árvores e bichos com o dobro de pontos (arte nova da 1.10). Clássico: o desenho da versão 1.9.1.</p>
 <div class="row">${[[1,'Pixel fino'],[0,'Clássico']].map(([z,t])=>`<button data-jogo="desenho:${z}" class="${(PXF.on?1:0)===z?'y':''}">${t}</button>`).join('')}</div>`}
{const a0=acaoJogo;acaoJogo=function(a){if(typeof a==='string'&&a.startsWith('desenho:')){mudarDesenho(a.slice(8)==='1');toast('Desenho: '+(PXF.on?'pixel fino':'clássico'),2000);return abrirGestao()}return a0(a)}}
// tela.js muda o zoom chamando resize(): como resize foi trocada aqui, o botão de zoom continua valendo
resize();
