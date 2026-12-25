"use strict";
/* ---------- animações mais suaves e animações novas (1.11.0) ----------
   Pedido do Paulo (13/12/2026): "melhorar as animações, colocar mais animações, deixar mais smooth".
   Vale só no pixel fino (no desenho clássico tudo fica como era). "Animações: simples" na aba Jogo desliga (localStorage 'viveiro-suave').
   Mais suave:
   1. Meio pixel: o jogador, os moradores e a câmera andam em pontos finos (meio pixel do jogo), não mais de pixel em pixel.
   2. Câmera que acompanha macio (aproxima do jogador com amortecimento) em vez de grudar nele.
   3. Andar do boneco em 8 quadros (meio passo entre parado e passo) no lugar de 4.
   4. Balanço das árvores em mais fatias e com meio pixel (a copa ondula em vez de pular).
   5. Troca de cena com escurecer e clarear.
   Animações novas: borboletas de dia, vaga-lumes à noite, bando de pássaros com a sombra passando no chão, poeira dos passos,
   brilho na água e piscar de olhos do boneco. Nada disso mexe em dados, preços ou equilíbrio do jogo.
   Carrega por último (depois de pixelfino.js). */
const SUAVE={on:true,cam:null,cena:null,fade:0,ultT:0,borb:[],vaga:[],passaros:[],poeira:[],proxBando:8,quadro:-1};
try{if(localStorage.getItem('viveiro-suave')==='simples')SUAVE.on=false}catch(e){}
function suaveLig(){return SUAVE.on&&typeof PXF!=='undefined'&&PXF.on}
function suaveFora(){return !!(scene&&!CENAS_DENTRO.has(scene.nome))}

// ---- 1. meio pixel e 3. andar em 8 quadros ----
{const r0=pxR;pxR=function(v){return suaveLig()?Math.round(v*2)/2:r0(v)}}
{const q0=quadroAndar;quadroAndar=function(t,v=9){return suaveLig()&&BONECO.on?8+Math.floor(t*v*2)%8:q0(t,v)}}
// bichos e pets: passo em 4 tempos (a, a meio ponto acima, b, b meio ponto acima) com os dois quadros de caminhada; parado, respira de leve
{const p0=passoBicho;passoBicho=function(t,fase,vel,andando){if(!suaveLig())return p0(t,fase,vel,andando);
 if(andando){const i=Math.floor(t*vel*2+(fase||0)*2)%4;return [i<2?'a':'b',i%2?-.5:0]}
 return ['a',Math.sin(t*2.2+(fase||0)*3)>.75?-.5:0]}}
// piscar: cada boneco (pelo objeto do visual) tem o seu ritmo; fecha os olhos por 0,13 s a cada 3 a 5 s
const PISCA=new WeakMap();let PISCA_AGORA=false;
{const dc0=drawChar;drawChar=function(c,x,y,dir,fr,L,carry){if(!suaveLig()||!BONECO.on||!L||typeof L!=='object'||dir==='up')return dc0(c,x,y,dir,fr,L,carry);
  let p=PISCA.get(L);if(!p){p={per:3+Math.random()*2,fase:Math.random()*5};PISCA.set(L,p)}const t=performance.now()/1000;
  PISCA_AGORA=((t+p.fase)%p.per)<.13;try{return dc0(c,x,y,dir,fr,L,carry)}finally{PISCA_AGORA=false}}}
{const bq1=bonQuadro;bonQuadro=function(K,dir,fr,estilo){if(PISCA_AGORA&&K.rosto!=='sono'){K=Object.assign({},K,{rosto:'sono'})}return bq1(K,dir,fr,estilo)}}

// ---- 2. câmera macia ----
{const c0=camAjusta;let ult=0;camAjusta=function(x,y,sc){if(!suaveLig())return c0(x,y,sc);
  const agora=performance.now()/1000,dt=Math.min(.1,ult?agora-ult:0);ult=agora;const C=SUAVE.cam;
  if(!C||C.cena!==sc||Math.hypot(x-C.x,y-C.y)>TS*6)SUAVE.cam={x,y,cena:sc};else{const a=1-Math.exp(-dt*9);C.x+=(x-C.x)*a;C.y+=(y-C.y)*a;if(Math.abs(x-C.x)<.25)C.x=x;if(Math.abs(y-C.y)<.25)C.y=y}
  return [Math.round(SUAVE.cam.x*2)/2,Math.round(SUAVE.cam.y*2)/2]}}

// ---- 4. balanço das árvores em fatias finas ----
{const b0=desenhaBalancando;desenhaBalancando=function(c,im,x,y,w,h,t,sem){if(!suaveLig()||c!==ctx)return b0(c,im,x,y,w,h,t,sem);
  const v=G&&G.clima==='tempestade'?2.2:G&&G.clima==='chuva'?1.4:1,off=Math.sin(t*1.1+sem*.7)*.9*v+Math.sin(t*2.3+sem)*.3*v,cortes=Math.max(4,Math.min(14,Math.round(h/6)));
  for(let k=0;k<cortes;k++){const y0=Math.floor(h*k/cortes),y1=Math.floor(h*(k+1)/cortes);if(y1<=y0)continue;const dx=Math.round(off*(1-(k+.5)/cortes)*1.6*2)/2;c.drawImage(im,0,y0,w,y1-y0,x+dx,y+y0,w,y1-y0)}}}

// ---- 5. troca de cena com escurecer ----
{const d0=draw;draw=function(t){const r=d0(t);if(!suaveLig()||!G||!scene)return r;
  const dt=Math.min(.05,SUAVE.ultT?t-SUAVE.ultT:0);SUAVE.ultT=t;
  if(SUAVE.cena!==scene){if(SUAVE.cena)SUAVE.fade=1;SUAVE.cena=scene;SUAVE.borb.length=0;SUAVE.vaga.length=0;SUAVE.passaros.length=0;SUAVE.poeira.length=0}
  if(SUAVE.fade>0){SUAVE.fade=Math.max(0,SUAVE.fade-dt/.35);ctx.save();ctx.setTransform(1,0,0,1,0,0);ctx.fillStyle=`rgba(10,14,12,${(SUAVE.fade*SUAVE.fade).toFixed(3)})`;ctx.fillRect(0,0,VW,VH);ctx.restore()}
  return r}}

// ---- animações novas ----
const svRnd=(a,b)=>a+Math.random()*(b-a);
const BORB_COR=[['#F2D04A','#B8902A'],['#F08A30','#A85018'],['#3A8AE8','#1E4E9A'],['#F4F4E8','#A8A898'],['#E870A8','#A03A6A']];
function suaveDia(){return typeof sol==='function'&&!!sol()}
function suaveChove(){return G&&['chuva','tempestade'].includes(G.clima)}
// chão de grama visível (para nascer borboleta e vaga-lume)
function suaveLugar(){for(let i=0;i<12;i++){const X=camX+svRnd(8,VW-8),Y=camY+svRnd(20,VH-10),tx=Math.floor(X/TS),ty=Math.floor(Y/TS);if(tx<0||ty<0||tx>=scene.W||ty>=scene.H)continue;
  const ch=scene.t[ty*scene.W+tx];if(typeof GRAMA!=='undefined'&&GRAMA[ch])return [X,Y]}return null}
function suaveAtualiza(t,dt){
  const fora=suaveFora(),dia=suaveDia(),chove=suaveChove();
  // borboletas: até 4 de dia, sem chuva
  const B=SUAVE.borb;if(fora&&dia&&!chove&&B.length<4&&Math.random()<dt*.5){const p=suaveLugar();if(p)B.push({x:p[0],y:p[1],sem:svRnd(0,9),cor:BORB_COR[Math.floor(svRnd(0,BORB_COR.length))],vida:svRnd(12,22),idade:0,pousa:0})}
  for(const b of B){b.idade+=dt;if(b.pousa>0){b.pousa-=dt;continue}const sai=b.idade>b.vida;
   b.x+=(Math.sin(t*.9+b.sem)*14+Math.sin(t*2.7+b.sem*2)*6+(sai?30:0))*dt;b.y+=(Math.cos(t*1.3+b.sem)*9+Math.sin(t*3.1+b.sem)*5-(sai?20:0))*dt;
   if(!sai&&Math.random()<dt*.08)b.pousa=svRnd(1,2.5)}
  SUAVE.borb=B.filter(b=>b.x>camX-30&&b.x<camX+VW+30&&b.y>camY-30&&b.y<camY+VH+30&&b.idade<b.vida+8);
  // vaga-lumes: à noite, fora de casa, sem chuva forte
  const V=SUAVE.vaga,noite=G.hora>=19*60||G.hora<4.5*60;if(fora&&noite&&G.clima!=='tempestade'&&V.length<16&&Math.random()<dt*3){const p=suaveLugar();if(p)V.push({x:p[0],y:p[1]-svRnd(2,10),sem:svRnd(0,9),vida:svRnd(8,16),idade:0})}
  for(const v of V){v.idade+=dt;v.x+=Math.sin(t*.7+v.sem)*6*dt;v.y+=Math.cos(t*.5+v.sem*1.3)*4*dt}
  SUAVE.vaga=V.filter(v=>v.idade<v.vida&&v.x>camX-20&&v.x<camX+VW+20&&v.y>camY-20&&v.y<camY+VH+20);
  // bando de pássaros: de vez em quando, de dia
  SUAVE.proxBando-=dt;if(fora&&dia&&!chove&&SUAVE.proxBando<=0&&!SUAVE.passaros.length){SUAVE.proxBando=svRnd(25,55);const dir=Math.random()<.5?1:-1,n=3+Math.floor(svRnd(0,4)),y0=camY+svRnd(10,VH*.45),x0=dir>0?camX-30:camX+VW+30;
   for(let i=0;i<n;i++){const fila=Math.ceil(i/2),lado=i%2?1:-1;SUAVE.passaros.push({x:x0-dir*fila*9,y:y0+lado*fila*6,vx:dir*svRnd(44,50),vy:svRnd(-3,3),sem:svRnd(0,6),alt:svRnd(34,44)})}}
  for(const p of SUAVE.passaros){p.x+=p.vx*dt;p.y+=p.vy*dt+Math.sin(t*2+p.sem)*3*dt}
  SUAVE.passaros=SUAVE.passaros.filter(p=>p.vx>0?p.x<camX+VW+60:p.x>camX-60);
  // poeira dos passos: nasce quando o pé toca o chão (quadros 0 e 4 do andar de 8)
  if(moving&&fora&&BONECO.on){const q=Math.floor(t*18)%8;if((q===0||q===4)&&q!==SUAVE.quadro){const tx=Math.floor(G.px),ty=Math.floor(G.py),ch=scene.t[ty*scene.W+tx];
    if(ch!=='w'&&ch!=='o'){const molhado=chove;for(let i=0;i<2;i++)SUAVE.poeira.push({x:G.px*TS+svRnd(-3,3),y:G.py*TS-svRnd(0,1),r:svRnd(.8,1.4),vx:svRnd(-6,6),vy:svRnd(-5,-2),idade:0,vida:svRnd(.35,.55),cor:molhado?'150,170,190':'196,170,128'})}}SUAVE.quadro=q}
  else SUAVE.quadro=-1;
  for(const p of SUAVE.poeira){p.idade+=dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.vx*=.92;p.r+=dt*3}
  SUAVE.poeira=SUAVE.poeira.filter(p=>p.idade<p.vida)}
function suaveBorboleta(c,b,t){const bate=b.pousa>0?(Math.sin(t*3+b.sem)>.5?1:0):Math.floor(t*14+b.sem)%3,x=Math.round(b.x*2)/2,y=Math.round((b.y+(b.pousa>0?0:Math.sin(t*8+b.sem)*1.2))*2)/2;
  const [cA,cE]=b.cor,ct='#2A1A10';c.fillStyle='rgba(0,0,0,.16)';c.fillRect(x-1.5,b.y+7,3,.5);// sombrinha no chão
  if(bate===0){// asas abertas: de cima, asa de cima maior, de baixo menor, borda escura
   c.fillStyle=cE;c.fillRect(x-3,y-2,2.5,2.5);c.fillRect(x+1,y-2,2.5,2.5);c.fillRect(x-2.5,y+.5,2,2);c.fillRect(x+1,y+.5,2,2);
   c.fillStyle=cA;c.fillRect(x-2.5,y-1.5,2,1.5);c.fillRect(x+1,y-1.5,2,1.5);c.fillRect(x-2,y+.5,1.5,1);c.fillRect(x+1,y+.5,1.5,1);
   c.fillStyle='#FFFFFF';c.fillRect(x-2.5,y-1.5,.5,.5);c.fillRect(x+2.5,y-1.5,.5,.5)}
  else if(bate===1){// meio batendo
   c.fillStyle=cE;c.fillRect(x-1.5,y-2.5,1.5,3.5);c.fillRect(x+.5,y-2.5,1.5,3.5);c.fillStyle=cA;c.fillRect(x-1,y-2,1,2);c.fillRect(x+.5,y-2,1,2)}
  else{c.fillStyle=cE;c.fillRect(x-.5,y-3,.5,3);c.fillRect(x+.5,y-3,.5,3)}
  c.fillStyle=ct;c.fillRect(x,y-1.5,.5,3);c.fillRect(x-.5,y-2.5,.5,1);c.fillRect(x+.5,y-2.5,.5,1)}
function suaveVagalume(c,v,t){const a=Math.pow(Math.max(0,Math.sin(t*1.8+v.sem)),3)*Math.min(1,v.idade,v.vida-v.idade);if(a<.05)return;const x=Math.round(v.x*2)/2,y=Math.round(v.y*2)/2;
  c.fillStyle=`rgba(210,255,120,${(a*.25).toFixed(3)})`;c.fillRect(x-1.5,y-1.5,3.5,3.5);c.fillStyle=`rgba(230,255,150,${a.toFixed(3)})`;c.fillRect(x-.5,y-.5,1.5,1.5);c.fillStyle=`rgba(255,255,230,${a.toFixed(3)})`;c.fillRect(x,y,.5,.5)}
function suavePassaro(c,p,t){const x=Math.round(p.x*2)/2,y=Math.round(p.y*2)/2,f=Math.floor(t*9+p.sem)%4,d=p.vx>0?1:-1;c.fillStyle='#2A2630';
  // asas: 0 em cima, 1 e 3 retas, 2 embaixo (pontos finos, 7 pontos de envergadura)
  const alt=f===0?[-2,-1.5,-1,-.5]:f===2?[1,.5,.5,0]:[0,0,0,0];
  for(let i=0;i<4;i++){const dy=alt[i];c.fillRect(x-3.5+i*.75,y+dy,1,.5);c.fillRect(x+3-i*.75,y+dy,1,.5)}
  c.fillRect(x-.5,y-.5,1.5,1);c.fillRect(x+(d>0?1:-1),y-.5,.5,.5)}
// sombra dos pássaros: no chão, embaixo de tudo
{const pa0=drawPradArea;drawPradArea=function(c,t){pa0(c,t);if(!suaveLig()||!G||!scene||!suaveDia())return;
  c.fillStyle='rgba(0,0,0,.13)';for(const p of SUAVE.passaros){const x=Math.round(p.x*2)/2,y=Math.round((p.y+p.alt)*2)/2;c.fillRect(x-1.5,y,3,1);c.fillRect(x-.5,y-.5,1,.5)}}}
// brilho na água: pontinhos que acendem e apagam, em pontos finos
{const at0=drawAnimTiles;drawAnimTiles=function(c,t){at0(c,t);if(!suaveLig()||!scene)return;
  const x0=Math.max(0,Math.floor(camX/TS)),x1=Math.min(scene.W-1,Math.ceil((camX+VW)/TS)),y0=Math.max(0,Math.floor(camY/TS)),y1=Math.min(scene.H-1,Math.ceil((camY+VH)/TS)),sol0=suaveDia();
  for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){const ch=scene.t[y*scene.W+x];if(ch!=='w'&&ch!=='o')continue;const h=H(x,y);
   for(let i=0;i<2;i++){const hh=(h>>(i*5))&1023,a=Math.sin(t*(1.3+(hh%5)*.25)+hh);if(a<.75)continue;const X=x*TS+(hh%31)/2,Y=y*TS+((hh>>4)%31)/2;
    c.fillStyle=`rgba(255,255,255,${((a-.75)*(sol0?2.4:1.2)).toFixed(3)})`;c.fillRect(X,Y,a>.93?1.5:1,.5)}}}}
// borboletas, vaga-lumes, pássaros e poeira: depois das partículas (por cima das árvores baixas)
{const dp0=drawParticulas;drawParticulas=function(c,t){dp0(c,t);if(!suaveLig()||!G||!scene)return;const dt=Math.min(.05,SUAVE.tP?t-SUAVE.tP:0);SUAVE.tP=t;suaveAtualiza(t,dt);
  for(const p of SUAVE.poeira){const a=(1-p.idade/p.vida)*.5;c.fillStyle=`rgba(${p.cor},${a.toFixed(3)})`;const r=Math.round(p.r*2)/2;c.fillRect(Math.round((p.x-r/2)*2)/2,Math.round((p.y-r/2)*2)/2,r,r)}
  for(const b of SUAVE.borb)suaveBorboleta(c,b,t);
  for(const v of SUAVE.vaga)suaveVagalume(c,v,t);
  for(const p of SUAVE.passaros)suavePassaro(c,p,t)}}

// ---- opção na aba Jogo ----
function mudarSuave(on){SUAVE.on=!!on;SUAVE.cam=null;try{if(on)localStorage.removeItem('viveiro-suave');else localStorage.setItem('viveiro-suave','simples')}catch(e){}}
{const j0=GT.jogo;GT.jogo=()=>j0()+`<h3>Animações</h3><p class="sm">Suaves: câmera macia, meio pixel, andar em 8 quadros, borboletas, vaga-lumes, pássaros e poeira dos passos (só no pixel fino). Simples: como na 1.10.</p>
 <div class="row"><button data-jogo="suave:1" class="${SUAVE.on?'y':''}">Suaves</button><button data-jogo="suave:0" class="${SUAVE.on?'':'y'}">Simples</button></div>`}
{const a0=acaoJogo;acaoJogo=function(a){if(typeof a==='string'&&a.startsWith('suave:')){mudarSuave(a.slice(6)==='1');toast('Animações: '+(SUAVE.on?'suaves':'simples'),2000);return abrirGestao()}return a0(a)}}
