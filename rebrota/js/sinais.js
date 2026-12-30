"use strict";
/* ---------- sinais na mata e a cena da Comadre Florzinha (1.16.1) ----------
   Pedidos do Paulo: as armadilhas eram difíceis de achar, e a Comadre Florzinha não apareceu quando ele entrou na mata primária.
   1) SINAL: um "!" pula em cima do que precisa ser desarmado ou solto quando você está perto, com um círculo no chão. Fora da tela, um "!" com seta
      na beirada aponta para o mais próximo (na mata fechada, sempre; nas outras matas, a menos de 14 passos).
   2) A cena: antes era um vulto de menos de um segundo, metade fora da tela, que dependia de apertar "Seguir em frente" e, na volta, de sorte.
      Agora ela entra correndo, para na sua frente, pede silêncio e some na mata. Acontece sempre: na primeira entrada (e em jogos já começados que
      não viram), depois da quinta armadilha (ela vem até você) e, com a história completa, ela passa acenando uma vez por dia na mata primária.
   G.flor.viu / G.flor.veio / G.flor.oi (dia+1) guardam o que já aconteceu. */

/* ===== 1. exclamação ===== */
const SINAL={armadilha:'#D8402A',preso:'#D8402A',florzinha:'#3E9A3A',maeq:'#2F78B8',boiq:'#E07A1A'};
function sinalAlvos(){if(!scene||!G)return[];return objsDinamicos().filter(o=>o.act&&SINAL[o.k]).map(o=>({o,x:(o.x+o.w/2)*TS,y:o.y*TS,d:Math.hypot(o.x+o.w/2-G.px,o.y+o.h-G.py)}))}
function balaoSinal(c,x,y,cor){x=Math.round(x*2)/2;y=Math.round(y*2)/2;R(c,'#2A1A0C',x-6,y-15,12,14);R(c,'#2A1A0C',x-7,y-14,14,12);R(c,'#2A1A0C',x-2,y-2,4,3);R(c,'#FFF8E4',x-5,y-14,10,12);R(c,'#FFF8E4',x-6,y-13,12,10);R(c,'#FFF8E4',x-1,y-3,2,3);R(c,'#E8D4A4',x-5,y-3.5,10,1);R(c,cor,x-1.5,y-12,3,5.5);R(c,cor,x-1,y-6.5,2,1);R(c,cor,x-1.5,y-5,3,2.5)}
{const p0=drawPradArea;drawPradArea=function(c,t){p0(c,t);if(c!==ctx||!G||!scene)return;for(const a of sinalAlvos()){if(a.d>8)continue;const f=(t*.9)%1,r=7+f*9;c.save();c.globalAlpha=(1-f)*.8;c.strokeStyle='#FFE27A';c.lineWidth=1.5;c.beginPath();c.ellipse(a.x,a.y+13,r,r*.5,0,0,7);c.stroke();c.restore()}}}
// depois da luz e do clima, para o sinal ficar sempre claro
{const p0=draw;draw=function(t){p0(t);if(!G||!scene||FZC.on)return;ctx.save();ctx.translate(-camX,-camY);sinalPinta(ctx,t);ctx.restore()}}
function sinalPinta(c,t){const L=sinalAlvos();if(!L.length)return;let perto=null;const cima=hudModo()?20:telaAlta()?78:44;
 for(const a of L){const sx=a.x-camX,sy=a.y-camY;a.tela=sx>4&&sx<VW-4&&sy>6&&sy<VH-2;if(a.tela&&a.d<11){const y=a.y-(a.o.k==='florzinha'?16:3)+Math.round(Math.abs(Math.sin(t*4+a.o.x))*-8)/2;c.save();if(a.d>8)c.globalAlpha=.75;balaoSinal(c,a.x,Math.max(y,camY+17),SINAL[a.o.k]);c.restore()}
  if(!perto||a.d<perto.d)perto=a}
 if(!perto||perto.tela)return;if(scene.nome!=='primaria'&&perto.d>14)return;
 // fora da tela: "!" na beirada, com uma setinha para o lado certo
 const x=clamp(perto.x,camX+15,camX+VW-15),y=clamp(perto.y,camY+cima,camY+VH-(COM_TOQUE?(VH>VW?96:22):46)),ang=Math.atan2(perto.y+8-(G.py*TS),perto.x-G.px*TS);
 c.save();c.translate(Math.round(x),Math.round(y-8));c.rotate(ang);c.fillStyle='#2A1A0C';c.beginPath();c.moveTo(16,0);c.lineTo(8,-6);c.lineTo(8,6);c.fill();c.fillStyle=SINAL[perto.o.k];c.beginPath();c.moveTo(14,0);c.lineTo(8,-3.8);c.lineTo(8,3.8);c.fill();c.restore();
 balaoSinal(c,x,y+Math.round(Math.sin(t*5)*2)/2,SINAL[perto.o.k])}
const telaAlta=()=>VH>VW;
// o objetivo da tela acompanha a mata fechada
{const h0=htmlMeta;htmlMeta=function(){const e=florEstado();if(scene&&scene.nome==='primaria'&&e==='perdido'){const n=Object.keys(G.flor.arm).length;return `Mata fechada: desarme as armadilhas (${n} de ${N_ARMADILHAS})<small>Siga o sinal de ! na tela</small>`}if(scene&&scene.nome==='primaria'&&e==='chamada')return 'Mata fechada: fale com a menina da mata<small>Ela está esperando perto de você</small>';return h0()}}

/* ===== 2. a Comadre Florzinha ===== */
const FZC={on:'',t0:0,quer:'',esp:0};
// "FZ.relance=1.4" (florzinha.js) agora pede a passagem rápida
Object.defineProperty(FZ,'relance',{get:()=>0,set(v){if(v>0&&G&&G.flor&&G.flor.viu)FZC.quer='passa'}});
const FZ_POSE={corre:1,corre2:2,quieta:3,acena:4};
function fzDesenha(c,pose,x,y,dir){const b=TSF_OK&&pxfPeca('placas','florzinha_'+FZ_POSE[pose]);if(!b)return false;x=Math.round(x*2)/2;y=Math.round(y*2)/2;if(dir<0){c.save();c.translate(x,0);c.scale(-1,1);c.drawImage(b,-b.width/2,y-b.height);c.restore()}else c.drawImage(b,x-b.width/2,y-b.height);return true}
{const d0=DESENHO_OBJ.florzinha;DESENHO_OBJ.florzinha=(c,o,t)=>{if(!TSF_OK)return d0(c,o,t);const x=o.x*TS+8,y=o.y*TS+15;if(c.drawImage===CanvasRenderingContext2D.prototype.drawImage||c===ctx){const g=c.createRadialGradient(x,y-13,3,x,y-13,30);g.addColorStop(0,'rgba(210,255,200,.42)');g.addColorStop(1,'rgba(210,255,200,0)');c.fillStyle=g;c.fillRect(x-30,y-43,60,60)}
 fzDesenha(c,Math.floor(t/1.6)%2?'acena':'quieta',x,y+Math.round(Math.sin(t*2.5))/2-.5,1)}}
const fzLivre=()=>!paused&&!FALA.on&&!MAO&&!(typeof MANHA!=='undefined'&&MANHA.aberta)&&!document.body.classList.contains('escritorio')&&['sheet','info','mg'].every(i=>document.getElementById(i).hidden)&&!document.getElementById('fp');
function fzLugarPerto(){const W=scene.W,ok=(x,y)=>x>0&&y>0&&x<W-1&&y<scene.H-1&&!scene.solid[y*W+x]&&!'wT'.includes(scene.t[y*W+x]);const px=Math.floor(G.px),py=Math.floor(G.py-.2);
 for(const [dx,dy] of [[2,0],[-2,0],[3,0],[-3,0],[2,1],[-2,1],[2,-1],[-2,-1],[0,2],[0,-2],[1,2],[-1,2],[3,1],[-3,1]])if(ok(px+dx,py+dy)&&ok(px+Math.sign(dx),py+Math.sign(dy)))return {x:px+dx,y:py+dy};return posFlor('fz')}
// cena: entra, para, pede silêncio, some | vem: entra e fica | passa: cruza a tela | oi: entra, acena, some
const FZ_T={cena:[1.1,3,4.3],vem:[1.3,2,2],passa:[0,0,1.7],oi:[1,2.5,3.6]};
function fzComeca(modo){const px=G.px*TS,py=G.py*TS,lado=px-camX>VW/2?-1:1;const F=FZC;let pre=modo==='vem'?G.flor.pos.fz:null;
 Object.assign(F,{on:modo,t0:performance.now(),lado,xi:lado>0?camX+VW+22:camX-22,xf:lado>0?camX-24:camX+VW+24,xp:pre?pre.x*TS+8:px+lado*Math.min(46,VW*.26),y:pre?pre.y*TS+15:py-3,quer:'',cam:[camX,camY],pausou:false});
 if(pre)F.lado=F.xp>px?1:-1,F.xi=F.lado>0?camX+VW+22:camX-22;
 if(modo==='cena'||modo==='vem'){paused=true;F.pausou=true;document.body.classList.add('cenafz')}
 sfx('magia');if(modo!=='passa')setTimeout(()=>{if(FZC.on)sfx('magia')},1300)}
function fzAcaba(){const m=FZC.on;FZC.on='';document.body.classList.remove('cenafz');if(FZC.pausou){FZC.pausou=false;if(['sheet','info','mg'].every(i=>document.getElementById(i).hidden)&&!FALA.on)paused=false}
 burst(FZC.x,FZC.y-12,12,['#6CC24A','#3E8A34','#F06A8A','#F2C230'],{tipo:'brilho',up:24});
 if(m==='cena'){G.flor.viu=1;toast('Quem era aquela menina? Tem armadilha de caçador por aqui: siga o sinal de !',5200);salvar()}
 else if(m==='vem'){G.flor.veio=1;G.flor.viu=1;toast('A menina da mata veio até você. Fale com ela!',4500);salvar()}
 else if(m==='oi'){G.flor.oi=G.dia+1;toast('A Comadre Florzinha passou para dar um oi.',2600)}hud()}
// decide quando a cena começa: jogo livre, sem painel aberto e com a tela já clara
{const u0=updateGente;updateGente=function(dt){u0(dt);if(!G||!scene||scene.nome!=='primaria'||!G.flor){FZC.esp=0;if(FZC.on){FZC.on='';FZC.pausou=false;document.body.classList.remove('cenafz')}return}if(FZC.on||!TSF_OK)return;if(!fzLivre()){FZC.esp=Math.min(FZC.esp,.6);return}FZC.esp+=dt;if(FZC.esp<1.1)return;
 const e=G.flor.estado;if(e==='perdido'&&!G.flor.viu)fzComeca('cena');else if(e==='chamada'&&!G.flor.veio){G.flor.pos=G.flor.pos||{};G.flor.pos.fz=fzLugarPerto();fzComeca('vem')}else if(e==='fim'&&G.flor.oi!==G.dia+1&&!(G.lenda&&G.lenda.ativo))fzComeca('oi');else if(FZC.quer)fzComeca(FZC.quer)}}
{const g0=garantirExtra;garantirExtra=function(){g0();if(G.flor&&G.flor.estado==='fim')G.flor.viu=G.flor.veio=1}}
function fzEstado(){const F=FZC,s=(performance.now()-F.t0)/1000,[a,b,f]=FZ_T[F.on],e=v=>1-Math.pow(1-v,2);let x,pose='corre',dir=-F.lado;const passo=Math.floor(s*9)%2?'corre2':'corre';
 if(F.on==='passa'){x=F.xi+(F.xf-F.xi)*Math.min(1,s/f);pose=passo}
 else if(s<a){x=F.xi+(F.xp-F.xi)*e(s/a);pose=passo}
 else if(s<b||F.on==='vem'){x=F.xp;pose=F.on==='oi'||F.on==='vem'?'acena':'quieta';dir=1}
 else{x=F.xp+(F.xf-F.xp)*Math.pow(Math.min(1,(s-b)/(f-b)),1.4);pose=passo}
 return {s,f,x,y:F.y-(pose===passo?Math.abs(Math.sin(s*14))*2.5:0),pose,dir,corre:pose===passo}}
OBJ_DIN.push(()=>FZC.on&&scene&&scene.nome==='primaria'?[{k:'fzcena',x:FZC.xp/TS-.5,y:FZC.y/TS-1,w:1,h:1,act:0,solid:false}]:[]);
DESENHO_OBJ.fzcena=(c,o,t)=>{if(!FZC.on)return;const E=fzEstado();FZC.x=E.x;if(!E.corre){const g=c.createRadialGradient(E.x,E.y-13,3,E.x,E.y-13,32);g.addColorStop(0,'rgba(220,255,200,.45)');g.addColorStop(1,'rgba(220,255,200,0)');c.fillStyle=g;c.fillRect(E.x-32,E.y-45,64,64)}
 fzDesenha(c,E.pose,E.x,E.y,E.dir);
 // folhas e pétalas que vêm com ela
 for(let i=0;i<9;i++){const f=(t*1.1+i*.37)%1,k=E.dir<0?1:-1,X=E.corre?E.x+k*(8+f*34):E.x+Math.sin(t*1.7+i*2.1)*(14+i),Y=E.corre?E.y-6-i*2.4+Math.sin(t*6+i)*3:E.y-30+f*32;R(c,['#6CC24A','#3E8A34','#F06A8A','#F2C230'][i%4],Math.round(X*2)/2,Math.round(Y*2)/2,i%3?2:1.5,1.5)}
 // notas do assobio
 if(!E.corre)for(let i=0;i<3;i++){const f=(E.s*.7+i/3)%1,X=Math.round(E.x+13+i*5+Math.sin(f*6)*2),Y=Math.round(E.y-24-f*18);c.globalAlpha=1-f;R(c,'#2A1A0C',X-.5,Y-.5,4,7);R(c,'#FFF4B0',X+2,Y,1,5);R(c,'#FFF4B0',X,Y+4,3,2);R(c,'#FFF4B0',X+3,Y,1.5,1.5);c.globalAlpha=1}};
// durante a cena ela é uma só: a que espera parada só aparece depois
{const i=OBJ_DIN.findIndex(f=>/chamada/.test(String(f))&&/armadilha/.test(String(f)));if(i>=0){const f0=OBJ_DIN[i];OBJ_DIN[i]=()=>{const r=f0();return FZC.on||(G.flor&&!G.flor.veio)?r.filter(o=>o.k!=='florzinha'):r}}}
// faixas escuras em cima e embaixo, e o fim da cena
{const d0=draw;draw=function(t){d0(t);if(!FZC.on)return;const E=fzEstado();if(FZC.pausou){const k=Math.min(1,E.s/.35,Math.max(0,(E.f-E.s)/.35)),b=Math.round(VH*.075*k);ctx.save();ctx.setTransform(1,0,0,1,0,0);ctx.fillStyle='#14100A';ctx.fillRect(0,0,VW,b);ctx.fillRect(0,VH-b,VW,b);ctx.restore()}if(E.s>=E.f)fzAcaba()}}
{const st=document.createElement('style');st.textContent='#hud,#ctrl,#hotbar{transition:opacity .25s}body.cenafz #hud,body.cenafz #ctrl,body.cenafz #hotbar,body.cenafz #toast{opacity:0;pointer-events:none}';document.head.appendChild(st)}
