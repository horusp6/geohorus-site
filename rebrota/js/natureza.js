"use strict";
/* ---------- plantas vivas: vento, chuva e estações do ano (versão 1.5.0) ----------
   - Vento: força conforme o clima e o lugar (Pampa e Caatinga ventam mais; mata fechada, menos), com rajadas
     que atravessam o mapa da esquerda para a direita. Árvores, mudas e capim balançam juntos.
   - Estações (Sudeste/Sul do Brasil): no inverno seco (junho a agosto) as árvores que perdem folhas
     (ipê, guapuruvu, angico, cedro, mulungu, jacarandá, peroba, piúva, timbaúva...) ficam com folhas
     amareladas e alaranjadas e soltam folhas; na primavera (setembro a novembro) brotam folhas verde-claras;
     no verão a copa fica mais escura e cheia. Árvores floridas soltam pétalas.
   - Chuva: gotas pingando das copas, respingos brilhando nas folhas, pocinhas e círculos na água. */
const DECIDUAS=new Set(['ipe','guapuruvu','angico','cedro','mulungu','jacaranda','paubrasil','peroba','brauna','cabreuva','jatoba','piuva','timbauva','corticeira',
 'pequi','barbatimao','baru','seringueira','castanha','cambara','novateiro','caixeta','embauba_','imburana','umbu','aroeirasertao','catingueira']);
// estação visual: 'seca' (folhas secas), 'amarela' (começo da queda), 'broto' (folhas novas), 'verao' (copa cheia), 'normal'
function estacaoDe(sp){const m=G?mes():7;if(SP[sp]&&SP[sp].forma==='seca')return 'normal';const dec=DECIDUAS.has(sp);
 if(dec){if(m===6||m===7)return 'seca';if(m===5)return 'amarela';if(m===8||m===9)return 'broto'}else if(m===8||m===9||m===10)return 'broto';
 if(m===11||m<=2)return 'verao';return 'normal'}
function tingeEstacao(cv,est,seed){if(est==='normal')return;const c=cv.getContext('2d'),w=cv.width,h=cv.height,im=c.getImageData(0,0,w,h),d=im.data;
 const secas=[[200,150,60],[214,120,48],[170,130,60],[190,170,80],[150,96,40]];
 for(let i=0;i<d.length;i+=4){if(d[i+3]<200)continue;const r=d[i],g=d[i+1],b=d[i+2];if(!(g>r+8&&g>b))continue;const p=i>>2,x=p%w,y=(p-x)/w,hh=((x*73856093)^(y*19349663)^seed)>>>0,lum=(r+g+b)/3/120;
  if(est==='seca'||est==='amarela'){if(est==='amarela'&&hh%3)continue;const k=secas[hh%secas.length];d[i]=Math.min(255,k[0]*lum);d[i+1]=Math.min(255,k[1]*lum);d[i+2]=Math.min(255,k[2]*lum)}
  else if(est==='broto'){if(hh%3===0){d[i]=Math.min(255,r*1.25+20);d[i+1]=Math.min(255,g*1.18+18);d[i+2]=Math.max(0,b*.8)}}
  else if(est==='verao'){d[i]=r*.9;d[i+1]=Math.min(255,g*1.03);d[i+2]=b*.92}}
 c.putImageData(im,0,0)}
// árvore com estação no desenho guardado
drawTree=function(c,o,t){
 const X=Math.round(o.x*TS),Y=Math.round(o.y*TS),m=G?mes():7,col=G&&(G.coletados||{})[o.id],est=estacaoDe(o.sp);
 const k=['T',o.sp,o.x,o.y,o.id,floresce(o.sp,m),G&&temFruto(o.sp),col,est].join('|');let im=OUT.get(k);
 if(!im){im=outlined(72,84,cc=>{cc.translate(-(X-20),-(Y-46));drawTreeRaw(cc,o,t)},'#1C2A14');detalharArvore(im);tingeEstacao(im,est,o.x*31+o.y);OUT.set(k,im)}
 desenhaBalancando(c,im,X-20,Y-46,72,84,t,o.x);
 if(SP[o.sp].raro&&o.id!=='_'&&Math.floor(t*3+o.x)%4<2){const sx=X+16,sy=Y-(o.sp==='jequitiba'?34:22);R(c,'#FFF4B0',sx-1,sy-3,2,7);R(c,'#FFF4B0',sx-3,sy-1,7,2);R(c,'#F2C230',sx,sy,1,1)}
 // chuva: brilhos de água nas folhas
 if(G&&(G.clima==='chuva'||G.clima==='tempestade')&&scene.nome!=='casa')for(let i=0;i<3;i++){const hh=H(o.x*13+i,o.y*7+Math.floor(t*2+i*.7));if(hh%3)continue;R(c,'rgba(220,240,255,.8)',X-2+hh%36,Y-28+((hh>>6)%26),1,1)}};

/* --- vento --- */
function forcaVento(){if(!G)return .8;const cl={sol:.75,calor:.5,nublado:1,chuva:1.5,tempestade:2.6}[G.clima]??.8,A=typeof AMB!=='undefined'&&scene&&AMB[scene.nome];
 return cl*(A?.55+A.vento*1.6:1)*(scene&&scene.nome==='casa'?0:1)}
function rajada(t,x){const v=Math.sin(t*.45-x*.09);return v>0?v*v*v:0}
// balanço em 8 fatias: a copa inclina mais que o tronco; rajadas passam pelo mapa
desenhaBalancando=function(c,im,x,y,w,h,t,sem){const F=forcaVento(),g=rajada(t,sem),off=(Math.sin(t*1.1+sem*.7)*.8+Math.sin(t*2.3+sem)*.25)*F+g*F*2.2,tremor=g*F>1?Math.sin(t*14+sem)*.4:0,cortes=8;
 for(let k=0;k<cortes;k++){const y0=Math.floor(h*k/cortes),y1=Math.floor(h*(k+1)/cortes),f=1-(k+.5)/cortes,dx=Math.round((off+tremor*f)*f*f*2);c.drawImage(im,0,y0,w,y1-y0,x+dx,y+y0,w,y1-y0)}};
// mudas balançando
{const dm0=drawMuda;drawMuda=function(c,x,y,sp,stage){if(stage<2||!G||!scene)return dm0(c,x,y,sp,stage);const k='M|'+sp+'|'+stage;let im=OUT.get(k);if(!im){dm0(c,x,y,sp,stage);return}
 const t=performance.now()/1000,F=forcaVento(),off=(Math.sin(t*2+x*.21)*.6+rajada(t,x/TS)*1.6)*F;for(let s=0;s<3;s++){const y0=s*8,dx=Math.round(off*(1-s/3)*(1-s/3));c.drawImage(im,0,y0,16,8,x-8+dx,y-20+y0,16,8)}}}

/* --- capim, flores do chão e chuva no chão --- */
{const da0=drawAnimTiles;drawAnimTiles=function(c,t){da0(c,t);if(!scene||!G||scene.nome==='casa'||scene.nome==='galpaoint'||scene.nome==='museu')return;
 const x0=Math.max(0,Math.floor(camX/TS)),x1=Math.min(scene.W-1,Math.ceil((camX+VW)/TS)),y0=Math.max(0,Math.floor(camY/TS)),y1=Math.min(scene.H-1,Math.ceil((camY+VH)/TS)),F=forcaVento(),m=mes(),chuva=G.clima==='chuva'||G.clima==='tempestade';
 const flores=m>=8&&m<=11?['#F2C230','#F06A8A','#FFFFFF','#B88AE0']:m<=2?['#F2C230','#FFFFFF']:[];
 for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){const ch=scene.t[y*scene.W+x],h=H(x*3+1,y*5+2),X=x*TS,Y=y*TS;
  if(GRAMA[ch]&&!scene.solid[y*scene.W+x]){
   if(h%4===0){const b=Math.round((Math.sin(t*2.2+x*.6+y*.4)*.7+rajada(t,x)*1.8)*F),bx=X+(h>>4)%12,by=Y+(h>>8)%8+7;c.fillStyle=GRAMA[ch][1];
    c.fillRect(bx,by-2,1,3);c.fillRect(bx+b,by-4,1,2);c.fillRect(bx+2,by-1,1,2);c.fillRect(bx+2+b,by-3,1,2);c.fillRect(bx+4,by-2,1,3);c.fillRect(bx+4+Math.round(b*.6),by-4,1,2);
    if(GRAMA[ch][2]){c.fillStyle=GRAMA[ch][2];c.fillRect(bx+b,by-4,1,1)}}
   if(flores.length&&h%23===0){const bx=X+(h>>5)%12,by=Y+(h>>9)%10+4,b=Math.round(Math.sin(t*2+x)*.5*F);c.fillStyle='#3E7A30';c.fillRect(bx,by,1,3);c.fillStyle=flores[h%flores.length];c.fillRect(bx-1+b,by-2,3,2);c.fillStyle='#F2E070';c.fillRect(bx+b,by-2,1,1)}}
  if(chuva){if(ch==='w'||ch==='o'||ch==='B'){const k=(t*1.6+(h%100)/37)%1;if(h%3===0){const r=Math.round(k*4);c.strokeStyle=`rgba(230,245,255,${.6*(1-k)})`;c.strokeRect(X+(h>>4)%10-r+.5,Y+(h>>7)%10-r/2+.5,r*2+1,r+1)}}
   else if(CHAO.includes(ch)&&h%6===0){c.fillStyle='rgba(120,150,190,.35)';c.fillRect(X+(h>>4)%9,Y+(h>>7)%10+3,6,2);const k=(t*2+(h%50)/17)%1;if(k<.3){c.fillStyle='rgba(230,245,255,.7)';c.fillRect(X+(h>>4)%9+2,Y+(h>>7)%10+3,2,1)}}}}}}

/* --- folhas, pétalas e pingos caindo das árvores --- */
const NAT=[];let NAT_T=0;
function copasVisiveis(){if(!scene)return[];const out=[];for(const o of scene.objs){if(o.k!=='arvore'&&!(o.k==='deco'&&o.tipo==='grande'))continue;const X=o.x*TS,Y=o.y*TS;if(X<camX-40||X>camX+VW+10||Y<camY-20||Y>camY+VH+60)continue;out.push(o)}return out}
{const dp0=drawParticulas;drawParticulas=function(c,t){dp0(c,t);if(!G||!scene)return;const dt=Math.min(.05,NAT_T?t-NAT_T:0);NAT_T=t;if(!dt)return;
 const chuva=G.clima==='chuva'?1:G.clima==='tempestade'?2:0,F=forcaVento(),m=mes();
 if(NAT.length<90&&scene.nome!=='casa'&&scene.nome!=='galpaoint'&&scene.nome!=='museu')for(const o of copasVisiveis()){const sp=o.sp,X=o.x*TS,Y=o.y*TS,est=sp?estacaoDe(sp):'normal',g=rajada(t,o.x);
  const cx=X+16+(Math.random()-.5)*30,cy=Y-26+Math.random()*26;
  let taxa=.02+g*F*.25;if(est==='seca')taxa+=.5;else if(est==='amarela')taxa+=.2;
  if(Math.random()<taxa*dt){const cor=est==='seca'||est==='amarela'?pick(['#C8963C','#D6782E','#A8823C','#B86A2A']):pick(['#4E9A3C','#6AB04A','#3E7A30']);NAT.push({x:cx,y:cy,vx:F*6,vy:6,cor,tipo:'folha',v:6+Math.random()*3,chao:Y+30+Math.random()*6,fase:Math.random()*6})}
  if(sp&&floresce(sp,m)&&Math.random()<(.25+g*F*.6)*dt){const fc=(FLOR[sp]&&FLOR[sp].cor)||'#F4F0E0';NAT.push({x:cx,y:cy,vx:F*5,vy:5,cor:fc,tipo:'petala',v:7,chao:Y+30+Math.random()*6,fase:Math.random()*6})}
  if(chuva&&Math.random()<chuva*1.4*dt)NAT.push({x:X+6+Math.random()*22,y:Y+2+Math.random()*4,vx:0,vy:20,cor:'rgba(200,225,255,.85)',tipo:'pingo',v:3,chao:Y+30,fase:0})}
 for(let i=NAT.length-1;i>=0;i--){const p=NAT[i];p.v-=dt;
  if(p.tipo==='pingo'){p.vy+=260*dt;p.y+=p.vy*dt;if(p.y>=p.chao){p.tipo='respingo';p.v=.25;p.y=p.chao}}
  else if(p.tipo==='respingo'){}
  else if(p.y<p.chao){p.fase+=dt*4;p.x+=(p.vx+Math.sin(p.fase)*10+rajada(t,p.x/TS)*F*20)*dt;p.y+=(p.vy+Math.cos(p.fase*1.3)*3)*dt}
  else if(p.tipo!=='parada'){p.tipo='parada';p.v=Math.min(p.v,2.5)}
  if(p.v<=0){NAT.splice(i,1);continue}
  const a=Math.min(1,p.v*1.5);c.globalAlpha=a;c.fillStyle=p.cor;const x=Math.round(p.x),y=Math.round(p.y);
  if(p.tipo==='pingo')c.fillRect(x,y,1,2);else if(p.tipo==='respingo'){c.fillRect(x-1,y,1,1);c.fillRect(x+1,y,1,1);c.fillRect(x,y-1,1,1)}
  else if(p.tipo==='parada')c.fillRect(x,y,2,1);else{const w=Math.sin(p.fase*2)>0?2:1;c.fillRect(x,y,w,p.tipo==='petala'?1:(w===2?1:2))}}
 c.globalAlpha=1}}
