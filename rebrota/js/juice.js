"use strict";
/* ---------- "juice" e acabamento gráfico (versão 1.3.0) ----------
   Resposta visual e sonora para cada ação: partículas (água, folhas, moedas, poeira, confete),
   números flutuantes (+R$, +XP, −energia), tremor de tela nos perigos, ferramenta aparecendo na mão,
   pulinho do personagem. Gráficos: luz do dia ao anoitecer, vagalumes, bordas de grama nos caminhos,
   variação de cor no chão, água e capim animados e vinheta. */
const PART=[],TXTF=[],USO={tipo:null,t:0},SHAKE={t:0,f:0};let ultT=0;
const rr=(a,b)=>a+Math.random()*(b-a);
function px(){return{x:G.px*TS,y:G.py*TS}}
function burst(x,y,n,cores,o={}){for(let i=0;i<n;i++){const a=rr(o.a0??0,o.a1??Math.PI*2),v=rr(o.v0??20,o.v1??60);PART.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v-(o.up??30),g:o.g??140,vida:rr(.5,o.vida??1),max:1,cor:cores[i%cores.length],tam:o.tam??(1+Math.round(Math.random())),tipo:o.tipo||'q'})}}
function juiceTexto(txt,cor='#FFF4D6',x,y){if(!G)return;const p=px();TXTF.push({x:x??p.x,y:(y??p.y)-26-TXTF.filter(t=>t.vida>0.5).length*11,txt,cor,vida:1.3})}
function juiceEnergia(e){if(e>=3)juiceTexto(`−${e}⚡`,'#F2A030')}
function tremer(f=2,t=.25){SHAKE.t=t;SHAKE.f=f}
function tremor(){if(SHAKE.t<=0)return[0,0];return[Math.round(rr(-SHAKE.f,SHAKE.f)),Math.round(rr(-SHAKE.f,SHAKE.f))]}
function usar(tipo){USO.tipo=tipo;USO.t=.6}

// sons novos
function sfxExtra(k,c,t){if(typeof somToca==='function'&&SOM.novo&&SONS_DADOS[k])return;// já tocou em sfx() (sons.js)
 if(k==='comer'){for(let i=0;i<3;i++)ruido(t+i*.11,.06,.12,900)}
 else if(k==='moeda'){nota(n2f(95),t,.06,'square',.04);nota(n2f(100),t+.05,.12,'square',.04)}
 else if(k==='capina'){ruido(t,.12,.18,1800);ruido(t+.14,.1,.12,1500)}
 else if(k==='pop'){nota(n2f(84),t,.05,'sine',.08)}
 else if(k==='passo'){ruido(t,.03,.03,500)}
 else if(k==='brilho')[88,91,96].forEach((n,i)=>nota(n2f(n),t+i*.06,.1,'sine',.05));
 else if(k==='machuca'){nota(n2f(45),t,.12,'sawtooth',.05);ruido(t,.1,.1,700)}
 else if(k==='magia')[72,79,84,88,91].forEach((n,i)=>nota(n2f(n),t+i*.08,.3,'triangle',.05));
}
{const sfx0=sfx;sfx=function(k){sfx0(k);const c=AU.ctx;if(c&&AU.on)try{sfxExtra(k,c,c.currentTime+.01)}catch(e){}juiceSfx(k)}}
function juiceSfx(k){if(!G)return;const p=px();
 if(k==='regar'){usar('regador');burst(p.x+(G.dir==='left'?-12:12),p.y-6,14,['#4FA3E0','#8AC8F0','#D8F0FF'],{v0:10,v1:40,up:10,g:200,vida:.7})}
 else if(k==='coleta'){usar('cesto');burst(p.x,p.y-20,16,['#3E9A3E','#6CC24A','#F2C230','#E8402A'],{v0:30,v1:70,up:50,tipo:'folha'})}
 else if(k==='venda'){usar('moeda');burst(p.x,p.y-24,12,['#F2C230','#FFE680','#C99212'],{v0:30,v1:70,up:70,tipo:'moeda',g:220})}
 else if(k==='compra'){burst(p.x,p.y-20,10,['#FFFFFF','#F2C230'],{v0:15,v1:40,up:20,g:40,tipo:'brilho'})}
 else if(k==='nivel'){tremer(2,.3);burst(p.x,p.y-30,40,['#F2C230','#E8402A','#4FA3E0','#6CC24A','#C878C8'],{v0:40,v1:110,up:90,g:120,vida:1.6})}
 else if(k==='erro'){tremer(1.5,.18)}
 else if(k==='machuca'){tremer(3,.3);burst(p.x,p.y-12,8,['#E8402A','#FFFFFF'],{v0:20,v1:50,up:30})}
 else if(k==='capina'){usar('enxada');burst(p.x+(G.dir==='left'?-12:12),p.y-2,14,['#6A9A3A','#8AB858','#7A5030'],{v0:25,v1:60,up:40,tipo:'folha'})}
 else if(k==='comer'){burst(p.x,p.y-18,6,['#F4E4C0','#C8A060'],{v0:10,v1:30,up:20})}
 else if(k==='magia'){burst(p.x,p.y-20,30,['#7AE0A0','#F2C230','#FFFFFF'],{v0:20,v1:80,up:40,g:-20,vida:2,tipo:'brilho'})}
}
// dinheiro e XP com número flutuante
{const rec0=receber;receber=function(v,n,sp){rec0(v,n,sp);juiceTexto('+'+brl(v),'#F2C230')}}
{const xp0=ganhaXP;ganhaXP=function(n){const nv=G?G.nivel:0;xp0(n);if(G&&n>=4&&G.nivel===nv)juiceTexto(`+${Math.round(n)} XP`,'#C8A0F0')}}
// Entrar numa mata ou região cansa (a caminhada até lá); casa, viveiro e agrofloresta não.
const CUSTO_ENTRAR={mata:6,restinga:5,primaria:9,cerrado:4,caatinga:4,amazonia:4,pantanal:4,pampa:4};
{const e0=entrarCena;entrarCena=function(n,x,y){const de=scene&&scene.nome;e0(n,x,y);PART.length=0;TXTF.length=0;if(G&&G.hora!=null&&de!==n){passaTempo(n==='casa'||de==='casa'?3:10);const ce=CUSTO_ENTRAR[n];if(ce&&de&&!CUSTO_ENTRAR[de]&&!G.teste){G.energia=Math.max(0,G.energia-ce);juiceTexto(`−${ce}⚡ caminhada`,'#F2A030')}}}}

// poeira dos passos, folhas caindo e vagalumes
let tPasso=0;
function poeira(dt){if(!G||paused||!scene)return;if(moving&&G.est)G.est.metros=(G.est.metros||0)+velo()*dt;tPasso-=dt;if(!moving||tPasso>0)return;tPasso=.24;const ch=scene.t[Math.floor(G.py-.1)*scene.W+Math.floor(G.px)];
 const cor={p:'#D8BC80',P:'#D8C090',s:'#F0E4C0',u:'#E0D0A0',e:'#C07A50',k:'#D0BC90',Z:'#B0ACA0',a:'#C09860',D:'#A87040'}[ch];
 if(cor){burst(G.px*TS+rr(-3,3),G.py*TS,2,[cor],{v0:5,v1:15,up:8,g:20,vida:.45});if(Math.random()<.4)sfx('passo')}
 else if('wBv'.includes(ch||'')){burst(G.px*TS,G.py*TS,3,['#8AC8F0','#D8F0FF'],{v0:8,v1:20,up:20,g:120,vida:.4})}
}
function atualizaParticulas(dt){
 for(const p of PART){p.vida-=dt;p.vy+=p.g*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;if(p.tipo==='folha'){p.vx*=.96;p.vy=Math.min(p.vy,25)}}
 for(let i=PART.length-1;i>=0;i--)if(PART[i].vida<=0)PART.splice(i,1);
 for(const t of TXTF){t.vida-=dt;t.y-=18*dt}for(let i=TXTF.length-1;i>=0;i--)if(TXTF[i].vida<=0)TXTF.splice(i,1);
 if(USO.t>0)USO.t-=dt;if(SHAKE.t>0)SHAKE.t-=dt;
 // folhas caindo nas matas, de dia
 if(G&&scene&&['mata','primaria'].includes(scene.nome)&&Math.random()<dt*1.2&&PART.length<160){PART.push({x:camX+rr(0,VW),y:camY-4,vx:rr(-8,8),vy:rr(8,16),g:0,vida:rr(5,9),max:1,cor:pick(['#6A9A3A','#C8A040','#8A6A30','#4E8A34']),tam:2,tipo:'folha'})}
 if(PART.length>400)PART.splice(0,PART.length-400);
}
function drawParticulas(c,t){
 const dt=Math.min(.05,ultT?t-ultT:0);ultT=t;atualizaParticulas(dt);
 for(const p of PART){const a=Math.min(1,p.vida*2);c.globalAlpha=a;c.fillStyle=p.cor;
  if(p.tipo==='moeda'){c.fillRect(Math.round(p.x)-1,Math.round(p.y)-1,3,3);c.fillStyle='#FFF4B0';c.fillRect(Math.round(p.x)-1,Math.round(p.y)-1,1,1)}
  else if(p.tipo==='brilho'){const s=Math.floor(t*10+p.x)%2;c.fillRect(Math.round(p.x),Math.round(p.y)-s,1,1+2*s);c.fillRect(Math.round(p.x)-s,Math.round(p.y),1+2*s,1)}
  else if(p.tipo==='folha'){const w=Math.sin(t*6+p.x)>0?2:1;c.fillRect(Math.round(p.x),Math.round(p.y),w,1)}
  else c.fillRect(Math.round(p.x),Math.round(p.y),p.tam,p.tam)}
 c.globalAlpha=1;
 if(G&&USO.t>0)drawUso(c,t);
 c.font='8px Silkscreen, monospace';c.textAlign='center';
 for(const tx of TXTF){c.globalAlpha=Math.min(1,tx.vida*1.6);c.fillStyle='#2A1A0C';c.fillText(tx.txt,Math.round(tx.x)+1,Math.round(tx.y)+1);c.fillStyle=tx.cor;c.fillText(tx.txt,Math.round(tx.x),Math.round(tx.y))}
 c.globalAlpha=1;
}
// ferramenta na mão durante a ação
function drawUso(c,t){const p=px(),lado=G.dir==='left'?-1:1,k=1-USO.t/.6,x=Math.round(p.x+lado*9),y=Math.round(p.y-14);
 if(USO.tipo==='regador'){R(c,'#3A78C8',x-4,y,8,5);R(c,'#5A98E0',x-4,y,8,1);R(c,'#3A78C8',x+lado*4,y-2,lado*4||1,2);if(Math.floor(t*12)%2)R(c,'#8AC8F0',x+lado*8,y+1,1,3)}
 else if(USO.tipo==='enxada'){const ang=-1.2+k*2.2;c.save();c.translate(p.x,p.y-12);c.scale(lado,1);c.rotate(ang);R(c,'#7A4A22',0,-1,12,2);R(c,'#9A9A9A',10,-4,3,6);c.restore()}
 else if(USO.tipo==='cesto'){R(c,'#A87A3A',x-4,y+2,8,5);R(c,'#C89A5A',x-4,y+2,8,1);R(c,'#E8402A',x-2,y,2,2);R(c,'#F2C230',x+1,y+1,2,2)}
 else if(USO.tipo==='moeda'){const yy=y-14-Math.round(k*6);R(c,'#C99212',p.x-3,yy,6,6);R(c,'#F2C230',p.x-2,yy+1,4,4);R(c,'#FFF4B0',p.x-2,yy+1,1,1)}
 else if(USO.tipo==='lupa'){R(c,'#5A3414',x,y+3,2,5);R(c,'#2A2A2A',x-3,y-3,7,7);R(c,'#BFE8FF',x-2,y-2,5,5)}
}
{const dp0=drawPlayer;drawPlayer=function(c,t){if(USO.t>0){const h=Math.round(Math.sin((1-USO.t/.6)*Math.PI)*2);c.save();c.translate(0,-h);dp0(c,t);c.restore()}else dp0(c,t)}}

/* ---------- gráficos: luz, vagalumes, água, capim, bordas ---------- */
let LUZC=null;
function nivelEscuro(){if(!G||G.hora==null)return 0;const h=G.hora/60;if(h<6.5)return .35-(h-6)*.5;if(h<17.5)return 0;if(h<19)return (h-17.5)/1.5*.25;if(h<21)return .25+(h-19)/2*.25;return .5}
function douradoTarde(){if(!G||G.hora==null)return 0;const h=G.hora/60;return h>16&&h<19.5?Math.sin((h-16)/3.5*Math.PI)*.16:0}
function drawLuz(t){
 if(!G||!scene)return;const esc=nivelEscuro()*(scene.nome==='casa'?.6:1),dour=douradoTarde();
 if(dour>0&&scene.nome!=='casa'){ctx.fillStyle=`rgba(255,150,60,${dour.toFixed(3)})`;ctx.fillRect(0,0,VW,VH)}
 if(esc>0.01){if(!LUZC||LUZC.width!==VW||LUZC.height!==VH){LUZC=document.createElement('canvas');LUZC.width=VW;LUZC.height=VH}
  const l=LUZC.getContext('2d');l.globalCompositeOperation='source-over';l.clearRect(0,0,VW,VH);l.fillStyle=`rgba(12,18,48,${esc.toFixed(3)})`;l.fillRect(0,0,VW,VH);
  l.globalCompositeOperation='destination-out';
  const furo=(x,y,r,f)=>{const g=l.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,`rgba(0,0,0,${f})`);g.addColorStop(1,'rgba(0,0,0,0)');l.fillStyle=g;l.beginPath();l.arc(x,y,r,0,Math.PI*2);l.fill()};
  furo(G.px*TS-camX,G.py*TS-10-camY,46,.85);
  if(scene.nome==='viveiro'){for(const o of scene.objs){if(o.k==='spot'&&G.spot[o.i]==='lampiao')furo(o.x*TS+8-camX,o.y*TS-20-camY,60+Math.sin(t*3)*2,.9);if(o.k==='casa')furo(o.x*TS+40-camX,o.y*TS+30-camY,30,.6)}}
  if(scene.nome==='casa')furo(VW/2,VH/2,140,.7);
  l.globalCompositeOperation='source-over';ctx.drawImage(LUZC,0,0);
  if(esc>.2&&['mata','primaria','restinga','cerrado','agro','viveiro'].includes(scene.nome)){for(let i=0;i<14;i++){const x=(H(i,11)%997)/997*VW+Math.sin(t*.7+i)*14,y=(H(i,23)%991)/991*VH+Math.cos(t*.9+i*2)*10;if(Math.sin(t*3+i*1.7)>.2){ctx.fillStyle='rgba(220,255,120,.9)';ctx.fillRect(Math.round(x),Math.round(y),1,1);ctx.fillStyle='rgba(220,255,120,.25)';ctx.fillRect(Math.round(x)-1,Math.round(y)-1,3,3)}}}
 }
 // vinheta suave
 const g=ctx.createRadialGradient(VW/2,VH/2,Math.min(VW,VH)*.45,VW/2,VH/2,Math.max(VW,VH)*.75);g.addColorStop(0,'rgba(0,0,0,0)');g.addColorStop(1,'rgba(10,10,20,.28)');ctx.fillStyle=g;ctx.fillRect(0,0,VW,VH);
}
const GRAMA={g:['#78C850','#4E9A34','#A8E070'],m:['#5AAE44','#3A8030','#7CC85A'],n:['#4A9A3A','#2E6A26','#62B04A'],l:['#5AA442','#3A8030','#7CC85A'],c:['#C0B068','#8A8A40','#D8CC88'],h:['#C8BC88','#7A9A4A','#D8D0A0'],f:['#3A7230','#2A5A24','#4A8A3A'],q:['#2E6428','#1E4A1E','#4A8A3A'],v:['#6AA048','#4A8A3A','#8AC060'],u:['#E8D8A8','#A8B060','#F4E8C0']};
const CHAO='pPeSZDak';
function bgDetalhes(c,sc){const {W,H:Hh,t}=sc;
 for(let y=0;y<Hh;y++)for(let x=0;x<W;x++){const ch=t[y*W+x],X=x*TS,Y=y*TS;
  // variação grande de cor na grama (manchas de luz e sombra)
  if(GRAMA[ch]){const n=Math.sin(x*.31+1)+Math.sin(y*.27)+Math.sin((x+y)*.13+2);if(n>1.2){c.fillStyle='rgba(255,255,200,.07)';c.fillRect(X,Y,TS,TS)}else if(n<-1.2){c.fillStyle='rgba(0,30,0,.08)';c.fillRect(X,Y,TS,TS)}}
  // bordas de grama sobre caminhos e pisos
  if(CHAO.includes(ch)){for(const [dx,dy] of [[0,-1],[0,1],[-1,0],[1,0]]){const nx=x+dx,ny=y+dy;if(nx<0||ny<0||nx>=W||ny>=Hh)continue;const nc=t[ny*W+nx],gr=GRAMA[nc];if(!gr)continue;
    for(let i=0;i<TS;i+=2){const hh=H(x*31+i,y*17+dx*3+dy*7),len=1+hh%3;c.fillStyle=hh%3?gr[0]:gr[1];
     if(dy===-1)c.fillRect(X+i,Y,2,len);else if(dy===1)c.fillRect(X+i,Y+TS-len,2,len);else if(dx===-1)c.fillRect(X,Y+i,len,2);else c.fillRect(X+TS-len,Y+i,len,2)}
    c.fillStyle='rgba(0,0,0,.08)';if(dy===-1)c.fillRect(X,Y+3,TS,1);if(dx===-1)c.fillRect(X+3,Y,1,TS)}}
 }
}
function drawAnimTiles(c,t){if(!scene)return;const x0=Math.max(0,Math.floor(camX/TS)),x1=Math.min(scene.W-1,Math.ceil((camX+VW)/TS)),y0=Math.max(0,Math.floor(camY/TS)),y1=Math.min(scene.H-1,Math.ceil((camY+VH)/TS));
 for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){const ch=scene.t[y*scene.W+x],X=x*TS,Y=y*TS,h=H(x,y);
  if(ch==='w'||ch==='o'){const k=(t*(ch==='o'?1.2:2)+(h%7))%4;c.fillStyle='rgba(220,240,255,.45)';c.fillRect(X+((h>>2)%10),Y+Math.floor(k*4),4,1);if(h%3===0){c.fillStyle='rgba(255,255,255,.35)';c.fillRect(X+((h>>5)%12),Y+((Math.floor(t*3)+h)%14),1,1)}}
  else if(GRAMA[ch]&&h%5===0){const b=Math.round(Math.sin(t*2+x*.7+y*.3)*1),bx=X+(h>>3)%12,by=Y+(h>>6)%10+4;c.fillStyle=GRAMA[ch][1];c.fillRect(bx+b,by-3,1,2);c.fillRect(bx,by-1,1,2);c.fillRect(bx+2+b,by-2,1,2)}}
}

/* ---------- versão 1.4.0: árvores com mais volume e balanço do vento ---------- */
// Dá luz no lado de cima e da esquerda das copas, sombra embaixo e à direita, textura de folhas e casca riscada.
function detalharArvore(cv){const c=cv.getContext('2d'),w=cv.width,h=cv.height,im=c.getImageData(0,0,w,h),d=im.data;
 const a=(x,y)=>x<0||y<0||x>=w||y>=h?0:d[(y*w+x)*4+3],cor=(x,y)=>{const i=(y*w+x)*4;return[d[i],d[i+1],d[i+2]]},contorno=(r,g,b)=>r<40&&g<60&&b<40;
 const out=new Uint8ClampedArray(d);
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=(y*w+x)*4;if(d[i+3]<200)continue;const [r,g,b]=cor(x,y);if(contorno(r,g,b))continue;
  const verde=g>r+8&&g>b,marrom=r>g&&g>=b&&r-b>25&&r<190,hh=((x*73856093)^(y*19349663))>>>0;let f=1;
  if(verde){const borda=(dx,dy)=>{const ax=x+dx,ay=y+dy;if(a(ax,ay)<200)return true;const [r2,g2,b2]=cor(ax,ay);return contorno(r2,g2,b2)};
   if(borda(-1,-1)||borda(0,-2))f=1.22;else if(borda(1,1)||borda(0,2))f=.78;else if(hh%7===0)f=1.12;else if(hh%11===0)f=.86;
   if((x+y*2)%5===0&&hh%3===0)f*=.9}
  else if(marrom){if(x%3===0)f=.82;else if(hh%9===0)f=1.15}
  if(f!==1){out[i]=Math.min(255,r*f);out[i+1]=Math.min(255,g*f);out[i+2]=Math.min(255,b*f)}}
 im.data.set(out);c.putImageData(im,0,0)}
// Balanço suave: a parte de cima da imagem se inclina um pouco com o vento (mais forte em tempestade).
function desenhaBalancando(c,im,x,y,w,h,t,sem){const v=G&&G.clima==='tempestade'?2.2:G&&G.clima==='chuva'?1.4:1,off=Math.sin(t*1.1+sem*.7)*.9*v+Math.sin(t*2.3+sem)*.3*v,cortes=4;
 for(let k=0;k<cortes;k++){const y0=Math.floor(h*k/cortes),y1=Math.floor(h*(k+1)/cortes),dx=Math.round(off*(1-(k+.5)/cortes)*1.6);c.drawImage(im,0,y0,w,y1-y0,x+dx,y+y0,w,y1-y0)}}
// Respirar parado: o personagem sobe 1 pixel de vez em quando
{const dp1=drawPlayer;drawPlayer=function(c,t){if(!moving&&USO.t<=0&&Math.floor(t*1.6)%3===0){c.save();c.translate(0,typeof suaveLig==='function'&&suaveLig()?-.5:-1);dp1(c,t);c.restore()}else dp1(c,t)}}// 1.11: no suave, meio pixel
