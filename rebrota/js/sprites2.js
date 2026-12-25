"use strict";
/* ---------- sprites em PNG de bichos, insetos, flores, plantas de enfeite, fungos e peixes (1.8.2) ----------
   Listados em imagens/manifesto.js (bichos, insetos, flores, decos, fungos, peixes) e carregados das folhas imagens/atlas/<cat>.png e <cat>-g.png (funciona em file://).
   Quadros: bichos/insetos/decos/fungos/peixes 'a' e 'b' (parado/andando, asas, variação), flores 'folha' e 'flor';
   'g' é a versão 4x para as fichas em 1ª pessoa. Sem o PNG, vale o desenho por código, como antes. */
for(const cat of ['bichos','insetos','flores','decos','fungos','peixes']){SPRITES[cat]={};const poe=(k,cv)=>{const i=k.lastIndexOf('-'),id=k.slice(0,i),v=k.slice(i+1);(SPRITES[cat][id]=SPRITES[cat][id]||{})[v]=cv};carregarAtlas(cat,poe);carregarAtlas(cat+'-g',poe)}
const spr2=(cat,id,v)=>{const S=SPRITES[cat]&&SPRITES[cat][id];const im=S&&S[v];return spriteOk(im)?im:null};
// desenha um quadro com o pé (ancora 'base') ou o centro em (x,y); dir<0 espelha. esc = fator (1/4 para a versão g em contextos 4x)
function drawSpr(c,im,x,y,dir,ancora,esc=1){const w=im.width*esc,h=im.height*esc;c.save();if(dir<0){c.translate(x,0);c.scale(-1,1);c.translate(-x,0)}
 c.imageSmoothingEnabled=false;c.drawImage(im,pxR(x-w/2),pxR(ancora==='base'?y-h+1:y-h/2),w,h);c.restore()}
const quadroAB=(t,fase,vel)=>Math.floor(t*vel+(fase||0))%2?'b':'a';
// 1.11: quadro e sobe-desce de quem anda ou está parado; [quadro, dy em pixels do jogo]. O suave.js troca por um passo em 4 tempos
// (meio ponto para cima entre os passos) e uma respiração leve parado.
function passoBicho(t,fase,vel,andando){return [andando?quadroAB(t,fase,vel):'a',0]}

/* 1.12.1: proporção dos bichos e insetos no mapa. Tamanho-alvo da maior medida (pontos do jogo) ≈ 20 × (comprimento em metros)^0,6,
   no mínimo 8: bicho pequeno fica um pouco maior que o real para dar para ver. Só no mapa; fichas, gaiolas e prévias não mudam. */
const ESC_BICHO={anta:1.25,asabranca:.62,bemtevi:.72,cabrita:1.2,cachorro:1.15,coral:.6,cutia:.72,jacare:1.22,jacu:.8,micoleao:.7,morpho:.5,prea:.78,queroquero:.68,sabia:.62,sagui:.66,saira:.62,sanhaco:.58,tamandua:1.25,tartaruga:.8,tatubola:.8,teiu:.72,tucano:.55};
const ESC_INSETO={borboleta88:.6,mariposabruxa:.6,libelula:.7,mamangava:.8,serrapau:.8,cigarra:.8};
function escB(cat,k){return (cat==='insetos'?ESC_INSETO:ESC_BICHO)[k]||1}
/* bichos: no mapa, drawBicho; nas fichas e gaiolas, drawBichoRaw (versão g quando há) */
{const db0=drawBicho;drawBicho=function(c,a,t){const B=BICHOS[a.k];const andando=B.voa||a.pausa<=0;const [q,dy]=B.voa?[quadroAB(t,a.fase,8),0]:passoBicho(t,a.fase,6,andando);const im=spr2('bichos',a.k,q)||spr2('bichos',a.k,'a');
 if(!im)return db0(c,a,t);const x=Math.round(a.x),y=Math.round(a.y);const es=escB('bichos',a.k);if(!B.voa)R(c,'rgba(0,0,0,.2)',x-Math.round(im.width*es*.2),y-1,Math.max(2,Math.round(im.width*es*.4)),2);drawSpr(c,im,pxR(a.x),pxR(a.y)+dy,a.dir,'base',es)}}
{const dr0=drawBichoRaw;drawBichoRaw=function(c,a,t,semSombra){const andando=a.pausa<=0;const [q,dy]=passoBicho(t,a.fase,6,andando);
 // 1.11: andando (sagui descendo do comedouro, bicho da lenda) usa os quadros do passo; a versão g (parada) só quando está parado
 const g=andando&&spr2('bichos',a.k,q)?null:spr2('bichos',a.k,'g');const im=g||spr2('bichos',a.k,q)||spr2('bichos',a.k,'a');
 if(!im)return dr0(c,a,t,semSombra);drawSpr(c,im,Math.round(a.x),Math.round(a.y)+dy,a.dir,'base',g?.25:1)}}
/* pets (cachorro, gato...): mesma pasta de bichos */
{const dp0=drawPetRaw;drawPetRaw=function(c,id,x,y,d,mov,t){const [q,dy]=passoBicho(t,0,8,mov);const g=mov&&spr2('bichos',id,q)?null:spr2('bichos',id,'g');const im=g||spr2('bichos',id,q)||spr2('bichos',id,'a');if(!im)return dp0(c,id,x,y,d,mov,t);drawSpr(c,im,x,y+dy,d,'base',g?.25:1)}}
{const dp0=drawPet;drawPet=function(c,id,p,t){const [q,dy]=passoBicho(t,p.fase||0,8,p.mov);const im=spr2('bichos',id,q)||spr2('bichos',id,'a');if(!im)return dp0(c,id,p,t);const x=Math.round(p.x*TS),y=Math.round(p.y*TS);
 R(c,'rgba(0,0,0,.22)',x-5,y-1,10,2);drawSpr(c,im,x,y+dy,p.dir,'base',escB('bichos',id));
 if(p.cor>0){const hy=y-18-Math.round((2.5-p.cor)*4);R(c,'#E8402A',x-2,hy,2,2);R(c,'#E8402A',x+1,hy,2,2);R(c,'#E8402A',x-1,hy+2,3,1);R(c,'#E8402A',x,hy+3,1,1)}}}

/* insetos: no mapa (DESENHO_OBJ.inseto) e nas fichas/insetário (I.draw) */
if(typeof INSETOS!=='undefined'){
 for(const k in INSETOS){const I=INSETOS[k];if(!I.draw)continue;const d0=I.draw;I.draw=(c,x,y,t,s)=>{const g=spr2('insetos',k,'g');const im=g||spr2('insetos',k,quadroAB(t,0,I.voa?10:3));if(!im)return d0(c,x,y,t,s);drawSpr(c,im,x,y,1,'centro',g?.25:1)}}
 if(DESENHO_OBJ.inseto){const di0=DESENHO_OBJ.inseto;DESENHO_OBJ.inseto=(c,o,t)=>{const i=o.ins,I=INSETOS[i.k];const im=spr2('insetos',i.k,quadroAB(t,i.fase,I.voa?10:3));if(!im)return di0(c,o,t);
  const x=Math.round(i.x*TS),y=Math.round(i.y*TS)-(I.voa?6+Math.round(Math.sin(t*3+i.fase)*3):0);if(!I.voa)R(c,'rgba(0,0,0,.15)',x-3,y+2,7,1);drawSpr(c,im,x,y,(i.vx||0)<0?-1:1,'centro',escB('insetos',i.k))}}}

/* flores: planta no mato (tile X,Y), vaso e fichas (grande, em contexto 3x ou 4x) */
if(typeof desenhaFlor==='function'){const df0=desenhaFlor;desenhaFlor=function(c,f,X,Y,t,grande){const g=grande&&spr2('flores',f,'g');const im=g||spr2('flores',f,'flor')||spr2('flores',f,'folha');if(!im)return df0(c,f,X,Y,t,grande);
 if(g&&(X===0&&Y===0)){c.imageSmoothingEnabled=false;c.drawImage(g,-4,-12,24,28);return}// fichas: contexto já ampliado (3x/4x), planta no tile 0,0 como no mapa
 const im2=g?spr2('flores',f,'flor')||spr2('flores',f,'folha'):im;if(!im2)return df0(c,f,X,Y,t,grande);
 if(typeof desenhaBalancando==='function')desenhaBalancando(c,im2,X+8-im2.width/2|0,Y+16-im2.height,im2.width,im2.height,t,X/16|0);else drawSpr(c,im2,X+8,Y+15,1,'base')}}

/* plantas de enfeite (moita, arbusto, xaxim, bromélia, cacto, taboa, cipó, macambira) */
{const dd0=drawDeco;drawDeco=function(c,o,t){const im=spr2('decos',o.tipo,(o.v||0)%2?'b':'a')||spr2('decos',o.tipo,'a');if(!im)return dd0(c,o,t);
 const X=o.x*TS,Y=o.y*TS,cx=X+o.w*8,gy=Y+o.h*TS-1,w=im.width,h=im.height;R(c,'rgba(0,0,0,.18)',cx-Math.round(w*.25),gy-1,Math.round(w*.5),2);
 if(['cipo','taboa','xaxim','arbusto'].includes(o.tipo))desenhaBalancando(c,im,cx-w/2|0,gy-h+1,w,h,t,o.x+o.y);else c.drawImage(im,cx-w/2|0,gy-h+1)}}

/* fungos: no mapa e na ficha (fungoGrande) */
if(DESENHO_OBJ.fungo){const f0=DESENHO_OBJ.fungo;DESENHO_OBJ.fungo=(c,o,t)=>{const im=spr2('fungos',o.f,H(o.x,o.y)%2?'b':'a')||spr2('fungos',o.f,'a');if(!im)return f0(c,o,t);const X=o.x*TS,Y=o.y*TS;
 if(FUNGOS[o.f].noite){c.save();c.fillStyle='rgba(180,255,200,.18)';c.beginPath();c.arc(X+8,Y+10,10+Math.sin(t*3)*2,0,Math.PI*2);c.fill();c.restore()}drawSpr(c,im,X+8,Y+15,1,'base')}}
if(typeof fungoGrande==='function'){const fg0=fungoGrande;fungoGrande=function(c,k,x,y,s,t){const g=spr2('fungos',k,'g');if(!g)return fg0(c,k,x,y,s,t);
 if(FUNGOS[k].noite){c.fillStyle='rgba(180,255,200,.25)';c.beginPath();c.arc(x,y-s*.4,s*1.6+Math.sin(t*3)*3,0,Math.PI*2);c.fill()}drawSpr(c,g,x,y+Math.round(s*.3),1,'base',1)}}

/* peixes: ficha (desenhaPeixe em contexto 4x) e aquário */
if(typeof desenhaPeixe==='function'){const dp0=desenhaPeixe;desenhaPeixe=function(c,k,x,y){const g=spr2('peixes',k,'g');if(!g)return dp0(c,k,x,y);drawSpr(c,g,x,y,1,'centro',.25)}}
if(typeof abrirAquario==='function'){const aq0=abrirAquario;abrirAquario=function(){if(!Object.keys(SPRITES.peixes||{}).length)return aq0();
 // mesma lógica do aquário original (colecoes.js), com os peixes em sprite
 const peixes=[];let i=0;for(const k in G.peixes)for(let j=0;j<G.peixes[k];j++,i++){const P=PEIXES[k];peixes.push({k,x:40+(i*35)%240,y:P.fundo?160:50+(i*23)%100,vx:(i%2?1:-1)*rnd(10,22),vy:0,cor:P.cor,fase:rnd(0,6)})}
 const racao=[],bolhas=[];
 const fp=abrirFP(`Aquário (${peixes.length} peixes)`,(c,t,st)=>{const dt=Math.min(.05,t-(st.t0||t));st.t0=t;
  const g=c.createLinearGradient(0,0,0,200);g.addColorStop(0,'#5AA8D8');g.addColorStop(1,'#1E5A88');c.fillStyle=g;c.fillRect(0,0,320,200);
  for(let i=0;i<6;i++){c.fillStyle='rgba(255,255,255,.06)';c.beginPath();c.moveTo(40+i*55+Math.sin(t+i)*8,0);c.lineTo(60+i*55,0);c.lineTo(20+i*55,200);c.lineTo(5+i*55,200);c.fill()}
  R(c,'#C8B080',0,178,320,22);for(let i=0;i<60;i++)R(c,['#A89060','#E0D0A0','#8A7A5A'][i%3],(i*37)%320,180+(i*13)%18,2,2);
  for(const [px,hh,cor] of [[30,70,'#3E8A44'],[52,50,'#5AAE44'],[250,80,'#3E8A44'],[275,55,'#6AB050'],[290,65,'#2E7A3A']])for(let k=0;k<hh;k+=4)R(c,cor,px+Math.round(Math.sin(t*1.5+k*.08+px)*3),178-k,3,4);
  blob(c,140,180,18,8,'#7A7468');blob(c,140,178,14,6,'#9A9488');blob(c,200,182,10,5,'#8A8478');
  if(Math.random()<.08)bolhas.push({x:142+rnd(-4,4),y:170});for(const b of bolhas){b.y-=30*dt;b.x+=Math.sin(t*4+b.y)*.3}for(let i=bolhas.length-1;i>=0;i--)if(bolhas[i].y<4)bolhas.splice(i,1);for(const b of bolhas){c.strokeStyle='rgba(255,255,255,.7)';c.strokeRect(b.x|0,b.y|0,3,3)}
  for(const r of racao){if(r.y<170)r.y+=14*dt;r.x+=Math.sin(t*2+r.y)*.15}for(const r of racao)R(c,'#C88A3A',Math.round(r.x),Math.round(r.y),2,1);
  for(const p of peixes){const P=PEIXES[p.k];const alvo=racao.reduce((m,r)=>!m||Math.hypot(r.x-p.x,r.y-p.y)<Math.hypot(m.x-p.x,m.y-p.y)?r:m,null);
   if(alvo&&!P.fundo){const dx=alvo.x-p.x,dy=alvo.y-p.y,d=Math.hypot(dx,dy);p.vx+=(dx/d*40-p.vx)*dt*2;p.vy+=(dy/d*40-p.vy)*dt*2;if(d<4){racao.splice(racao.indexOf(alvo),1);sfx('pop')}}
   else{p.vy+=((P.fundo?0:Math.sin(t+p.x*.05)*6)-p.vy)*dt;if(p.x<20||p.x>300)p.vx=-p.vx*.9;if(Math.abs(p.vx)<(P.fundo?4:10))p.vx=(p.vx<0?-1:1)*rnd(P.fundo?4:12,P.fundo?8:22)}
   p.x=clamp(p.x+p.vx*dt,12,308);p.y=clamp(p.y+p.vy*dt,20,P.fundo?172:168);const d=p.vx<0?-1:1,x=Math.round(p.x),y=Math.round(p.y);
   const im=spr2('peixes',p.k,quadroAB(t,p.fase,Math.abs(p.vx)>14?6:3))||spr2('peixes',p.k,'a');
   if(im)drawSpr(c,im,x,y,d,'centro');else{const Q=(dx,dy,w,h,col)=>R(c,col,d>0?x+dx:x-dx-w,y+dy,w,h);Q(-6,-2,11,4,p.cor);Q(-9,-3,3,7,tom(p.cor,.85));Q(2,-1,1,1,'#1A1A1A')}}
  c.font='7px Silkscreen, monospace';c.fillStyle='rgba(255,255,255,.8)';c.textAlign='left';c.fillText(G.aquario===G.dia?'Já comeram hoje':'Com fome',6,10)},
 [['racao','Dar ração'],['peixes','Quem vive aqui']],(x,y)=>{for(const p of peixes){const a=Math.atan2(p.y-y,p.x-x);p.vx=Math.cos(a)*45;p.vy=Math.sin(a)*45}});
 fp.acao=k=>{if(k==='peixes'){document.getElementById('fpinfo').innerHTML=Object.keys(G.peixes).map(k=>`<b>${PEIXES[k].n}</b> (<i>${PEIXES[k].ci}</i>): ${PEIXES[k].t}`).join('<br>');return}for(let i=0;i<14;i++)racao.push({x:rnd(60,260),y:rnd(2,14)});sfx('pop');if(G.aquario!==G.dia){G.aquario=G.dia;ganhaXP(3);document.getElementById('fpinfo').textContent='Os peixes adoram! Na natureza comem insetos, sementes e restos de plantas que caem na água.'}};
 document.getElementById('fpinfo').textContent='Peixes nativos de rios brasileiros. Toque no vidro e veja eles se espalharem. Compre mais na Agropecuária (aba Aquário).'}}

/* 1.8.3: ficha do bicho com rótulos no lugar certo e closes recortados do sprite grande */
function analiseBicho(cat,k){const g=spr2(cat,k,'g'),A=typeof MANIFESTO!=='undefined'&&MANIFESTO.anal&&MANIFESTO.anal[cat]&&MANIFESTO.anal[cat][k];if(!g||!A)return null;return {x0:A[0],y0:A[1],x1:A[2],y1:A[3],w:g.width,h:g.height}}
{const fb0=fichaBicho;fichaBicho=function(k,tipo){const cat=(BICHOS[k]||PETS.includes(k))?'bichos':(typeof INSETOS!=='undefined'&&INSETOS[k])?'insetos':(typeof PEIXES!=='undefined'&&PEIXES[k])?'peixes':null;
 const g=cat&&spr2(cat,k,'g'),A=g&&analiseBicho(cat,k);if(!A)return fb0(k,tipo);
 // onde o sprite grande fica no canvas 320×200 (mesma conta da ficha original: bichos com o pé em 95,150; insetos centro 95,134; peixes centro 95,126)
 const ox=cat==='bichos'?95-A.w/2:95-A.w/2,oy=cat==='bichos'?150-A.h+1:cat==='insetos'?134-A.h/2:126-A.h/2;
 const bw=A.x1-A.x0+1,bh=A.y1-A.y0+1;const Fb=FICHA_BICHO[k]||(typeof INSETOS!=='undefined'&&INSETOS[k])||{partes:[]};const nP=Math.min(4,(Fb.partes||[]).length);
 const pts=[[.3,.28],[.72,.3],[.3,.78],[.72,.76]].slice(0,nP).map(([fx,fy])=>[A.x0+bw*fx,A.y0+bh*fy]);
 const fp0=abrirFP;abrirFP=function(tit,draw,acoes,click){return fp0(tit,(c,t,st)=>{draw(c,t,st);c.imageSmoothingEnabled=false;
   // 1) rótulos: apaga a faixa dos rótulos antigos redesenhando o fundo e o bicho
   const noite=G&&G.hora>=18.5*60,peixe=cat==='peixes';const gr=c.createLinearGradient(0,0,0,200);gr.addColorStop(0,peixe?'#5AA8D8':noite?'#1A2A3A':'#9ACFEA');gr.addColorStop(1,peixe?'#1E5A88':noite?'#2A4A2A':'#8AC870');c.fillStyle=gr;c.fillRect(0,0,190,200);
   if(peixe){R(c,'#C8B080',0,170,190,30)}else{R(c,'#4A7A2A',0,160,190,40);for(let i=0;i<5;i++){blob(c,20+i*44,150-(i%3)*10,18,12,'#2E6A2E');R(c,'#5A3A22',19+i*44,150-(i%3)*10,3,14)}}
   const im=spr2(cat,k,'g');c.drawImage(im,Math.round(ox),Math.round(oy));
   const n=Math.min(4,pts.length);const pos=[[40,20],[150,20],[40,186],[150,186]];
   for(let i=0;i<n;i++){const ax=Math.round(ox+pts[i][0]),ay=Math.round(oy+pts[i][1]);etiqueta(c,i+1,pos[i][0],pos[i][1],ax,ay)}
   // 2) closes: recorte ampliado (2,4×) de cada ponto, dentro dos círculos da direita
   for(let i=0;i<n;i++){const cy=28+i*44;c.save();c.beginPath();c.arc(252,cy,17,0,Math.PI*2);c.clip();c.fillStyle='#F8F0E0';c.fillRect(234,cy-18,36,36);
    const src=16,z=36/src,sx=Math.max(0,Math.min(A.w-src,pts[i][0]-src/2|0)),sy=Math.max(0,Math.min(A.h-src,pts[i][1]-src/2|0));c.drawImage(im,sx,sy,src,src,234,cy-18,src*z,src*z);c.restore()}},acoes,click)};
 try{return fb0(k,tipo)}finally{abrirFP=fp0}}}
/* 1.12.1: vaca do vizinho (PRAD com gado e córrego do projeto-escola) em sprite com dois passos, no lugar do desenho por código */
if(DESENHO_OBJ.vaca){const dv0=DESENHO_OBJ.vaca;DESENHO_OBJ.vaca=(c,o,t)=>{const fase=(o.x*7+o.y*3)%6;const [q,dy]=passoBicho(t,fase,3,true);const im=spr2('bichos','vaca',q)||spr2('bichos','vaca','a');if(!im)return dv0(c,o,t);
 const x=o.x*TS+8,y=o.y*TS+14,dir=Math.cos((G?G.dia:0)+(G?G.hora:0)/120+o.x)>0?1:-1;R(c,'rgba(0,0,0,.2)',x-9,y-1,18,2);drawSpr(c,im,x,y+dy,dir,'base')}}
