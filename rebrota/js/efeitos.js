"use strict";
/* ---------- efeitos animados (1.9.1, escolhidos pelo Paulo na amostra de 05/12/2026) ----------
   1) rega: jato de água em arco saindo do bico, respingos em coroa e terra molhada que seca devagar (juiceSfx 'regar');
   2) muda brotando: o chão estufa e racha, o caule sobe, a casca da semente salta e as duas primeiras folhas abrem.
      Toca quando um lote germina durante a noite: na primeira vez que o canteiro aparece na tela depois de acordar (BROTOU);
   3) chuva: duas camadas de gotas inclinadas pelo vento (a de longe anda metade com a câmera), respingos no chão, rajadas e,
      na tempestade, relâmpago duplo (drawClima).
   Tudo em pixels inteiros, com paleta curta, quadro a quadro. EFEITOS.on=false volta aos efeitos antigos (usado pela amostra). */
const EFEITOS={on:true};
const EFX=[],POCA=[];// partículas dos efeitos novos (mundo) e manchas de terra molhada
const AZ=['#D8F0FF','#9FD4F4','#5FAEE4','#3C86C8'];

/* ===== 1. rega ===== */
function regaNova(){const p=px(),d={right:[1,0],left:[-1,0],up:[0,-1],down:[0,1]}[G.dir]||[1,0];
 const nv=typeof BONECO!=='undefined'&&BONECO.on&&BONECO.estilo==='novo',up=nv&&d[1]<0,sx=p.x+d[0]*(nv?12:8)-(nv&&d[1]>0?5:0)+(up?10:0),sy=p.y-(up?19:nv?9:13)+d[1]*2,tx=p.x+d[0]*20+(up?15:0),ty=p.y+1+d[1]*(up?17:12);
 POCA.push({x:Math.round(tx),y:Math.round(ty),t:0});
 for(let i=0;i<26;i++){const atraso=i*.02,T=.32+Math.random()*.06,ax=tx+(Math.random()-.5)*7,ay=ty+(Math.random()-.5)*3,g=300;
  EFX.push({k:'gota',t:-atraso,T,x0:sx+(Math.random()-.5)*2,y0:sy,vx:(ax-sx)/T,vy:(ay-sy)/T-.5*g*T,g,ax,ay,cor:AZ[1+i%3]})}
 for(let i=0;i<4;i++)EFX.push({k:'nevoa',t:-i*.08,x:sx+d[0]*2,y:sy-1,vx:d[0]*8+(Math.random()-.5)*10,vy:-8-Math.random()*8})}
// o regador usa o jato novo
{const j0=juiceSfx;juiceSfx=function(k){if(k==='regar'&&EFEITOS.on&&G){usar('regador');return regaNova()}return j0(k)}}

/* ===== 2. muda brotando ===== */
function brotar(x,y,texto=true){EFX.push({k:'broto',t:0,x:Math.round(x),y:Math.round(y)});if(texto)setTimeout(()=>{if(G)juiceTexto('Brotou!','#B8F08A',x,y+8)},700)}
const BROTO_FPS=12;
function desenhaBroto(c,e){const f=Math.floor(e.t*BROTO_FPS),x=e.x,y=e.y,T='#6A4220',T2='#4A2C14',T3='#8A5A30',C='#A6DC6E',C2='#5E9E3A',F='#6CC24A',F2='#3E8A34',FL='#B8F08A';
 const a=e.t>4.2?Math.max(0,1-(e.t-4.2)/.8):1;c.globalAlpha=a;
 // monte de terra
 const m=Math.min(f,2);R(c,T2,x-3-m,y,7+2*m,1);R(c,T,x-2-m,y-1,5+2*m,1);if(m>=1)R(c,T3,x-1-m+1,y-2,3+2*(m-1),1);if(f>=2){R(c,T2,x,y-2,1,1);R(c,T2,x+1,y-1,1,1)}
 if(f<3){c.globalAlpha=1;return}
 // caule (estica e encolhe no fim: f8 alto, f9 baixo)
 const h=f===3?2:f===4?3:f===5?4:f===6||f===7?4:f===8?6:f===9?4:5;const top=y-2-h;
 R(c,C2,x+1,top+1,1,h);R(c,C,x,top+1,1,h);
 if(f<6){const ox=f===5?1:0;R(c,'#5A3A1A',x-1+ox,top-1,3,2);R(c,'#C8A060',x-1+ox,top-1,2,1);c.globalAlpha=1;return}
 // folhas: abrem em 3 quadros
 const L=f===6?1:f===7?2:f===9?4:3;
 for(let i=1;i<=L;i++){const yy=top+(i>=3?1:0)-(i===1?0:0);R(c,F,x-i,yy,1,1);R(c,F,x+i,yy,1,1)}
 if(L>=2){R(c,F,x-1,top-1,1,1);R(c,F,x+1,top-1,1,1);R(c,FL,x-1,top-1,1,1)}
 for(let i=1;i<=L;i++){R(c,F2,x-i,top+1+(i>=3?1:0),1,1);R(c,F2,x+i,top+1+(i>=3?1:0),1,1)}
 // brilhos em cruz piscando
 if(f>=8&&f<26){const pts=[[-6,-8],[7,-6],[-5,-1],[6,-11]];pts.forEach(([dx,dy],i)=>{if((f+i)%3===0)return;const s=(f+i)%2;R(c,'#FFF8C8',x+dx,y+dy-s,1,1+2*s);R(c,'#FFF8C8',x+dx-s,y+dy,1+2*s,1)})}
 c.globalAlpha=1}

/* ===== atualizar e desenhar efeitos (no mundo) ===== */
{const dp0=drawParticulas;let ult=0;drawParticulas=function(c,t){dp0(c,t);const dt=Math.min(.05,ult?t-ult:0);ult=t;
 // terra molhada (embaixo de tudo o que é efeito)
 for(let i=POCA.length-1;i>=0;i--){const P=POCA[i];P.t+=dt;if(P.t>6){POCA.splice(i,1);continue}
  const r=Math.min(1,P.t/.5),a=P.t<4?.38:.38*(1-(P.t-4)/2),w=Math.round(4+6*r),h=Math.round(1+2*r);c.globalAlpha=a;
  for(let j=0;j<h;j++){const ww=Math.round(w*(1-Math.abs(j-(h-1)/2)/(h)));R(c,'#2E1C0C',P.x-ww,P.y-Math.floor(h/2)+j,ww*2+1,1)}
  if(P.t<3&&Math.floor(t*4)%2){c.globalAlpha=.7;R(c,'#BFE6FF',P.x-2,P.y-1,1,1)}c.globalAlpha=1}
 for(let i=EFX.length-1;i>=0;i--){const e=EFX[i];e.t+=dt;if(e.t<0)continue;
  if(e.k==='gota'){if(e.t>=e.T){EFX[i]={k:'resp',t:0,x:Math.round(e.ax),y:Math.round(e.ay)};continue}
   const x=Math.round(e.x0+e.vx*e.t),y=Math.round(e.y0+e.vy*e.t+.5*e.g*e.t*e.t);R(c,e.cor,x,y,1,2);R(c,AZ[0],x,y,1,1)}
  else if(e.k==='resp'){const f=Math.floor(e.t*16);if(f>2){EFX.splice(i,1);continue}const x=e.x,y=e.y;c.globalAlpha=f===2?.5:1;
   if(f===0){R(c,AZ[1],x-1,y-1,1,1);R(c,AZ[1],x+1,y-1,1,1)}else if(f===1){R(c,AZ[0],x-2,y-2,1,1);R(c,AZ[0],x+2,y-2,1,1);R(c,AZ[1],x,y-3,1,1)}else{R(c,AZ[2],x-3,y-1,1,1);R(c,AZ[2],x+3,y-1,1,1)}c.globalAlpha=1}
  else if(e.k==='nevoa'){if(e.t>.5){EFX.splice(i,1);continue}c.globalAlpha=.6*(1-e.t/.5);R(c,'#F4FBFF',Math.round(e.x+e.vx*e.t),Math.round(e.y+e.vy*e.t),1,1);c.globalAlpha=1}
  else if(e.k==='broto'){if(e.t>5){EFX.splice(i,1);continue}desenhaBroto(c,e);
   const f=Math.floor(e.t*BROTO_FPS);if(f===2&&!e.p1){e.p1=1;burst(e.x,e.y-1,5,['#6A4220','#8A5A30'],{v0:10,v1:25,up:25,g:200,vida:.4})}
   if(f===6&&!e.p2){e.p2=1;EFX.push({k:'casca',t:0,x:e.x,y:e.y-8,vx:(Math.random()<.5?-1:1)*18,vy:-55})}}
  else if(e.k==='casca'){if(e.t>.7){EFX.splice(i,1);continue}const x=Math.round(e.x+e.vx*e.t),y=Math.round(e.y+e.vy*e.t+150*e.t*e.t);R(c,'#5A3A1A',x,y,2,1);R(c,'#C8A060',x,y-1,1,1)}}
}}

/* ===== 3. chuva ===== */
const CHV={perto:[],longe:[],resp:[],cx:null,cy:null,raj:0,prox:6,rel:0,proxRel:5};
function gotaNova(perto,topo){return{x:Math.random()*(VW+60)-30,y:topo?-Math.random()*20:Math.random()*VH,v:perto?rnd(210,260):rnd(120,150),chao:perto?rnd(VH*.25,VH):0,L:perto?(Math.random()<.5?6:8):3}}
function chuvaNova(t,dt,forte){if(CHV.cx===null){CHV.cx=camX;CHV.cy=camY}
 const dcx=camX-CHV.cx,dcy=camY-CHV.cy;CHV.cx=camX;CHV.cy=camY;
 const vento=(typeof forcaVento==='function'?forcaVento():1)*.32;
 const nP=forte?230:150,nL=forte?160:110;while(CHV.perto.length<nP)CHV.perto.push(gotaNova(1));while(CHV.longe.length<nL)CHV.longe.push(gotaNova(0));
 CHV.prox-=dt;if(CHV.prox<=0){CHV.raj=.9;CHV.prox=rnd(5,9)}CHV.raj=Math.max(0,CHV.raj-dt);const raj=CHV.raj>0?Math.sin(CHV.raj/.9*Math.PI):0;
 ctx.fillStyle=forte?'rgba(20,30,52,.40)':'rgba(34,50,80,.27)';ctx.fillRect(0,0,VW,VH);
 if(raj>0){ctx.fillStyle=`rgba(200,220,255,${.05*raj})`;ctx.fillRect(0,0,VW,VH)}
 // longe: curtas, fracas, metade do movimento da câmera (parece mais fundo)
 ctx.fillStyle='rgba(180,210,245,.45)';
 for(const g of CHV.longe){g.y+=g.v*dt-dcy*.5;g.x+=g.v*vento*.6*dt-dcx*.5;if(g.y>VH){Object.assign(g,gotaNova(0,1))}if(g.x<-30)g.x+=VW+60;if(g.x>VW+30)g.x-=VW+60;
  ctx.fillRect(Math.round(g.x),Math.round(g.y),1,g.L)}
 // perto: riscos inclinados, cada uma cai num ponto diferente do chão e respinga
 const vis=Math.floor(CHV.perto.length*(.7+.3*raj));
 for(let i=0;i<CHV.perto.length;i++){const g=CHV.perto[i];g.y+=g.v*dt-dcy;g.x+=g.v*(vento+raj*.25)*dt-dcx;if(g.x<-30)g.x+=VW+60;if(g.x>VW+30)g.x-=VW+60;
  if(g.y>=g.chao){if(CHV.resp.length<140)CHV.resp.push({x:Math.round(g.x),y:Math.round(g.chao),t:0});Object.assign(g,gotaNova(1,1));continue}
  if(i>=vis)continue;const x=Math.round(g.x),y=Math.round(g.y),k=vento+raj*.25;
  for(let j=0;j<g.L;j++){ctx.fillStyle=j===0?'rgba(235,245,255,.95)':`rgba(195,222,255,${.75-j*.07})`;ctx.fillRect(Math.round(x-k*j),y-j,1,1)}}
 for(let i=CHV.resp.length-1;i>=0;i--){const r=CHV.resp[i];r.t+=dt;r.x-=dcx;r.y-=dcy;const f=Math.floor(r.t*18);if(f>2){CHV.resp.splice(i,1);continue}
  ctx.fillStyle=f===2?'rgba(200,225,255,.35)':'rgba(220,238,255,.75)';
  if(f===0){ctx.fillRect(r.x-1,r.y,1,1);ctx.fillRect(r.x+1,r.y,1,1)}else if(f===1){ctx.fillRect(r.x-2,r.y-1,1,1);ctx.fillRect(r.x+2,r.y-1,1,1);ctx.fillRect(r.x,r.y-2,1,1)}else{ctx.fillRect(r.x-3,r.y,1,1);ctx.fillRect(r.x+3,r.y,1,1)}}
 // relâmpago: clarão duplo
 if(forte){CHV.proxRel-=dt;if(CHV.proxRel<=0){CHV.rel=.32;CHV.proxRel=rnd(6,12)}if(CHV.rel>0){CHV.rel-=dt;const k=CHV.rel>.24?.55:CHV.rel>.16?0:CHV.rel>.1?.3:0;if(k){ctx.fillStyle=`rgba(255,255,255,${k})`;ctx.fillRect(0,0,VW,VH)}}}}
{const c0=drawClima;let ult=0;drawClima=function(t){const dt=Math.min(.05,ult?t-ult:0);ult=t;
 if(EFEITOS.on&&G&&scene&&!CENAS_DENTRO.has(scene.nome)&&(G.clima==='chuva'||G.clima==='tempestade'))return chuvaNova(t,dt,G.clima==='tempestade');CHV.cx=null;return c0(t)}}


/* ===== muda brotando de verdade: lotes que germinaram na noite ===== */
const BROTOU=new Set(),BROTANDO=new Map();// ids de lote que germinaram e ainda não foram vistos; id -> momento em que a animação começou
{const d0=dormir;dormir=function(...a){const antes=new Set((G&&G.lotes||[]).filter(l=>l.fase==='germinando').map(l=>l.id));const r=d0(...a);
 if(G)for(const l of G.lotes)if(antes.has(l.id)&&l.fase!=='germinando')BROTOU.add(l.id);return r}}
{const e0=entrarCena;entrarCena=function(...a){BROTANDO.clear();return e0(...a)}}
// os pontinhos de cada lote, na mesma conta de drawSlot (até 3 animações por canteiro)
function pontosBroto(o,l){const cap=CAP[o.a]||1,W=o.w*TS,n=Math.max(1,Math.round(clamp(l.qtd/cap,0,1)*(o.w*3))),X=o.x*TS,Y=o.y*TS,q=Math.min(3,n),r=[];
 for(let j=0;j<q;j++){const k=q===1?Math.floor(n/2):Math.round(j*(n-1)/(q-1));r.push([X+4+Math.floor(k*(W-8)/Math.max(1,o.w*3-1)),Y+(o.a==='canteiro'?13:11)])}return r}
// espera a tela ficar livre (resumo da manhã e janelas fechados) por quase um segundo, para o jogador ver
let livreBroto=0;function telaLivre(){if(paused)return false;for(const id of ['sheet','info','fp','escr'])if((document.getElementById(id)||{hidden:true}).hidden===false)return false;return true}
{const u0=updateGente;updateGente=function(dt){u0(dt);if(!EFEITOS.on||!BROTOU.size||!G||!scene||!G.slots)return;livreBroto=telaLivre()?livreBroto+dt:0;if(livreBroto<.8)return;
 for(const o of scene.objs){if(o.k!=='slot'||!G.slots[o.a]||!G.slots[o.a][o.i])continue;const s=G.slots[o.a][o.i],l=s.lote!=null&&lote(s.lote);if(!l||!BROTOU.has(l.id))continue;
  const X=o.x*TS,Y=o.y*TS;if(X+o.w*TS<camX+8||X>camX+VW-8||Y<camY+8||Y>camY+VH-16)continue;
  BROTOU.delete(l.id);BROTANDO.set(l.id,performance.now());pontosBroto(o,l).forEach(([x,y],j)=>setTimeout(()=>brotar(x,y,j===0),j*260));sfx('brilho')}}}
// enquanto a animação sobe, o canteiro mostra a terra com sementes (senão a muda pronta aparece por baixo)
{const s0=drawSlot;drawSlot=function(c,o,t){const s=G&&G.slots&&G.slots[o.a]&&G.slots[o.a][o.i],l=s&&s.lote!=null&&lote(s.lote),t0=l?BROTANDO.get(l.id):undefined;
 if(t0==null)return s0(c,o,t);if(performance.now()-t0>1600){BROTANDO.delete(l.id);return s0(c,o,t)}const f=l.fase;l.fase='germinando';try{return s0(c,o,t)}finally{l.fase=f}}}
