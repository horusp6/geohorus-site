"use strict";
/* ---------- gente mais viva e trabalhadores trabalhando de verdade (versão 1.5.0) ----------
   - Pessoas do dia: respiram, olham em volta, andam mais longe, mostram balõezinhos (nota musical, folha,
     coração, sol, exclamação) e acenam quando você chega perto.
   - Visitantes do viveiro respiram e reagem.
   - Iara (Viveiro Esperança) anda pelas bancadas regando as mudas dela.
   - Vila: balconista varrendo a frente da Agropecuária, Dona Cida passeando com a sacola, Seu Tião lendo
     o jornal e um cachorro da vila.
   - Funcionários do viveiro aparecem trabalhando durante o dia: o ajudante de rega vai até os lotes mais
     secos e rega (o lote fica com água); o viveirista se agacha e cuida dos lotes (e tira formigas);
     o coletor sai de manhã com o cesto vazio e volta à tarde com o cesto cheio.
   - Equipe do projeto de restauração: enxada subindo e descendo, cavadeira abrindo a cova com monte de
     terra ao lado, isca no formigueiro. */
const agora=()=>performance.now()/1000;

/* --- desenho de um trabalhador com ferramenta --- */
function desenhaTrabalhador(c,w,t){const x=Math.round(w.x*TS),y=Math.round(w.y*TS),trab=w.trab>0,dir=w.dir||'down',lado=dir==='left'?-1:1;
 const p=trab?((w.tempo||2.4)-w.trab)%.8/.8:0,golpe=trab&&p>.6;
 R(c,'rgba(0,0,0,.25)',x-6,y-2,12,3);
 const agacha=trab&&['tesoura','isca'].includes(w.ferr);
 c.save();if(agacha){c.beginPath();c.rect(x-14,y-44,28,44);c.clip();c.translate(0,3)}else if(golpe)c.translate(0,1);
 comContorno(c,x,y,cc=>drawChar(cc,x,y,dir,w.mov?Math.floor(t*7)%4:0,w.look,w.ferr==='regador'&&!trab&&dir!=='up'),'#2A1A0C');c.restore();
 const hx=x+(dir==='left'?-3:dir==='right'?3:4),hy=y-11;
 if(w.ferr==='enxada'){if(trab){const a=p<.6?-.3-p/.6*1.9:-2.2+(p-.6)/.4*2.6;c.save();c.translate(hx,hy);c.scale(lado,1);c.rotate(a);R(c,'#7A4A22',0,-1,13,2);R(c,'#5A3414',0,0,13,1);R(c,'#9A9A9A',12,-1,2,6);R(c,'#C8C8C8',12,-1,1,6);c.restore()}
  else{c.save();c.translate(x+(lado>0?-2:2),y-17);c.rotate(lado*.9);R(c,'#7A4A22',-1,-8,2,14);R(c,'#9A9A9A',-3,-9,6,2);c.restore()}}
 else if(w.ferr==='cavadeira'){const dy=trab?Math.round(p<.5?-7*p*2:-7*(1-(p-.5)*2)):-4;const bx=hx+lado*3;R(c,'#7A4A22',bx-2,y-20+dy,2,20);R(c,'#7A4A22',bx+1,y-20+dy,2,20);R(c,'#9A9A9A',bx-3,y-1+dy,3,4);R(c,'#9A9A9A',bx+1,y-1+dy,3,4);
  if(w.monte){const n=Math.min(6,w.monte);blob(c,x+lado*12,y-1,2+n,1+Math.ceil(n/2),'#6A4A2A');blob(c,x+lado*12,y-2,1+n,Math.ceil(n/2),'#8A6A3A')}}
 else if(w.ferr==='regador'&&(trab||dir==='up')){const tilt=trab?.6:0;c.save();c.translate(hx+lado*2,hy+1);c.scale(lado,1);c.rotate(tilt);R(c,'#4F8FD0',0,-3,7,6);R(c,'#7AB0E8',0,-3,7,1);R(c,'#4F8FD0',6,-4,5,1);c.restore();
  if(trab)for(let i=0;i<5;i++){const k=(t*3+i/5)%1;R(c,'rgba(150,200,255,.9)',hx+lado*(12+k*6),hy-2+k*k*14,1,2)}}
 else if(w.ferr==='tesoura'&&trab){const ab=Math.floor(t*8)%2;R(c,'#C8C8C8',hx+lado*3,hy+4,3,1);R(c,'#C8C8C8',hx+lado*3,hy+4+ab*2-1,3,1);if(Math.floor(t*4)%3===0)R(c,'#6AB04A',hx+lado*7,hy+6+Math.floor(t*10)%4,2,1)}
 else if(w.ferr==='isca'&&trab){if(Math.floor(t*6)%2)R(c,'#C8884A',hx+lado*5,hy+8,1,1)}
 else if(w.ferr==='vassoura'){const a=Math.sin(t*5)*.45;c.save();c.translate(hx,hy);c.rotate(.5*lado+a);R(c,'#A8743A',-1,0,2,14);R(c,'#D8B860',-3,13,6,4);R(c,'#B89840',-3,16,6,1);c.restore();
  if(Math.floor(t*5)%4===0)R(c,'rgba(200,180,140,.6)',x+lado*6+Math.round(Math.sin(t*5)*6),y-1,2,1)}
 else if(w.ferr==='cesto'){const bx=hx+lado*2;R(c,'#8A5A2A',bx-3,hy+1,7,6);R(c,'#B07A40',bx-3,hy+1,7,1);R(c,'#6A4020',bx-3,hy+4,7,1);if(w.cheio){R(c,'#D8402A',bx-2,hy-1,2,2);R(c,'#F2C230',bx,hy-1,2,2);R(c,'#6A3A8A',bx+2,hy,2,1)}}
 else if(w.ferr==='jornal'){const vira=Math.floor(t*.5)%7===0;R(c,'#E8E4D8',x-6,y-17,12,9);R(c,'#B8B4A8',x-6,y-17,12,1);for(let i=0;i<3;i++)R(c,'#8A8678',x-5,y-15+i*2,vira?5:10,1);R(c,'#5A5A5A',x-1,y-17,1,9)}
 else if(w.ferr==='sacola'){R(c,'#D8402A',hx+lado*2-2,hy+2,6,6);R(c,'#E8644A',hx+lado*2-2,hy+2,6,1);R(c,'#6AB04A',hx+lado*2-1,hy,2,2)}
 if(w.emo&&w.emo.ate>agora())emote(c,x,y-(agacha?27:30),w.emo.k,t)}
DESENHO_OBJ.trab=(c,o,t)=>desenhaTrabalhador(c,o.tr,t);

/* --- balõezinhos --- */
const EMO_ICO={
 nota:c=>{R(c,'#3A3A3A',3,0,1,5);R(c,'#3A3A3A',3,0,3,1);R(c,'#3A3A3A',1,4,3,2)},
 folha:c=>{R(c,'#4E9A3C',1,2,4,3);R(c,'#6AB04A',2,1,3,2);R(c,'#3A6A2A',0,5,2,1)},
 coracao:c=>{R(c,'#E8402A',0,1,2,2);R(c,'#E8402A',3,1,2,2);R(c,'#E8402A',1,2,3,2);R(c,'#E8402A',2,4,1,1)},
 sol:c=>{R(c,'#F2C230',1,1,3,3);R(c,'#F2C230',2,0,1,5);R(c,'#F2C230',0,2,5,1)},
 exclama:c=>{R(c,'#D8402A',2,0,1,3);R(c,'#D8402A',2,4,1,1)},
 pensa:c=>{R(c,'#5A5A5A',0,3,1,1);R(c,'#5A5A5A',2,3,1,1);R(c,'#5A5A5A',4,3,1,1)},
 oi:c=>{R(c,'#F0C8A0',1,1,3,4);R(c,'#F0C8A0',0,0,1,2);R(c,'#F0C8A0',2,0,1,1);R(c,'#F0C8A0',4,1,1,2)},
 agua:c=>{R(c,'#4F8FD0',2,0,1,1);R(c,'#4F8FD0',1,1,3,3);R(c,'#9AD0F0',1,1,1,1)}};
function emote(c,x,y,k,t){const by=Math.round(y+Math.sin(t*4)*1);R(c,'#2A1A0C',x+2,by-1,11,10);R(c,'#FFF8E8',x+3,by,9,8);R(c,'#FFF8E8',x+4,by+8,2,2);R(c,'#2A1A0C',x+3,by+9,1,1);
 c.save();c.translate(x+5,by+1);(EMO_ICO[k]||EMO_ICO.pensa)(c);c.restore()}

/* --- pessoas do dia --- */
const EMO_TIPO={pescador:['agua','sol','nota'],surfista:['sol','coracao','nota'],catadora:['folha','sol'],ribeirinha:['agua','folha'],seringueiro:['folha','pensa'],peao:['sol','nota'],pescadora:['agua','sol'],gaucho:['sol','nota'],doceira:['coracao','folha']};
drawGente=function(c,g,t){const m=GMOV[g.id]||{mov:0,dir:'down'},x=Math.round(g.x*TS),y=Math.round(g.y*TS),resp=!m.mov&&Math.floor(t*1.5+(H(x,7)%5))%3===0;
 R(c,'rgba(0,0,0,.25)',x-6,y-2,12,3);c.save();if(resp)c.translate(0,-1);comContorno(c,x,y,cc=>drawChar(cc,x,y,m.dir,m.mov?Math.floor(t*7)%4:0,g.look,false),'#2A1A0C');
 if(m.aceno&&m.aceno>agora()){const k=Math.floor(t*8)%2;R(c,'#2A1A0C',x+5,y-21-k,3,4);R(c,'#F0C8A0',x+6,y-20-k,1,3)}c.restore();
 if(!g.feito){const by=y-38+Math.round(Math.sin(t*5)*1.5);R(c,'#1d4e78',x-4,by-1,9,12);R(c,'#E8F4FF',x-3,by,7,10);R(c,'#2F7FC8',x-1,by+1,2,5);R(c,'#2F7FC8',x-1,by+7,2,2)}
 else if(m.emo&&m.emo.ate>agora())emote(c,x,y-32,m.emo.k,t)};
{const ug0=updateGente;updateGente=function(dt){ug0(dt);if(!G)return;const T=agora();
 for(const g of gentesNaCena()){const m=GMOV[g.id];if(!m)continue;const perto=Math.hypot(G.px-g.x,G.py-g.y)<2.2;
  if(perto){if(!m.acenou){m.acenou=1;m.aceno=T+1.2;if(g.feito)m.emo={k:'oi',ate:T+1.5}}continue}if(Math.hypot(G.px-g.x,G.py-g.y)>4)m.acenou=0;
  if(m.alvo)continue;m.idle=(m.idle??Math.random()*4)-dt;if(m.idle>0)continue;m.idle=4+Math.random()*6;const r=Math.random();
  if(r<.4)m.emo={k:pick(EMO_TIPO[g.tipo]||['nota','folha','sol','pensa','coracao']),ate:T+2.2};else if(r<.8)m.dir=pick(['left','right','down','up'])}}}
// visitantes do viveiro respiram
{const dn0=drawNPC;drawNPC=function(c,o,t){const b=Math.floor(t*1.5+o.x)%3===0;c.save();if(b)c.translate(0,-1);dn0(c,o,t);c.restore()}}

/* --- andar com caminho simples --- */
function anda(w,dt,vel=2){if(!w.fila||!w.fila.length){w.mov=0;return true}const [tx,ty]=w.fila[0],dx=tx-w.x,dy=ty-w.y,d=Math.hypot(dx,dy);
 if(d<.08){w.x=tx;w.y=ty;w.fila.shift();if(!w.fila.length){w.mov=0;return true}return false}const st=Math.min(d,vel*dt);w.x+=dx/d*st;w.y+=dy/d*st;w.mov=1;w.dir=Math.abs(dx)>Math.abs(dy)?(dx>0?'right':'left'):(dy>0?'down':'up');return false}
const pertoJog=w=>Math.hypot(G.px-w.x,G.py-w.y)<1.8;
function olhaJog(w){w.mov=0;w.dir=Math.abs(G.px-w.x)>Math.abs(G.py-w.y)?(G.px>w.x?'right':'left'):(G.py<w.y?'up':'down')}

/* --- Iara no Viveiro Esperança --- */
{const sc=SCN.vivnpc;sc.base=sc.base.filter(o=>o.k!=='iara');sc.recalc()}
const IARA={x:19.5,y:9.9,look:{pele:3,cabelo:1,corcab:4,camisa:3,baixo:3,chapeu:0},ferr:'regador',trab:0,i:0,fila:[],dir:'down'};
const IARA_PONTOS=[[6.5,4.9],[10.5,4.9],[14.5,4.9],[18.5,4.9],[22.5,4.9],[19.5,9.9],[5.5,11.75],[9.5,11.75],[13,9.6]];
OBJ_DIN.push(()=>scene&&scene.nome==='vivnpc'?[{k:'iara',x:IARA.x-.5,y:IARA.y-.94,w:1,h:1,act:1,solid:false}]:[]);
DESENHO_OBJ.iara=(c,o,t)=>desenhaTrabalhador(c,IARA,t);
{const ug0=updateGente;updateGente=function(dt){ug0(dt);if(!G||scene.nome!=='vivnpc')return;const w=IARA;
 if(pertoJog(w)){olhaJog(w);w.trab=0;return}
 if(w.trab>0){w.trab-=dt;if(w.trab<=0){w.i=(w.i+1)%IARA_PONTOS.length;const [tx,ty]=IARA_PONTOS[w.i];w.fila=[[w.x,7.9],[tx,7.9],[tx,ty]]}return}
 if(anda(w,dt,1.6)){const [,ty]=IARA_PONTOS[w.i];w.dir=ty<6||ty>11?'up':'down';w.trab=ty<6||ty>11?3:2;w.tempo=w.trab;if(Math.random()<.3)w.emo={k:pick(['nota','folha','agua']),ate:agora()+2}}}}

/* --- vila: balconista, moradores e cachorro --- */
const VILA=[
 {id:'balconista',nome:'Rosa, da Agropecuária',x:8.4,y:8.4,look:{pele:2,cabelo:3,corcab:1,camisa:4,baixo:2,chapeu:0},ferr:'vassoura',dir:'down',base:[6.9,9.9],
  falas:['Bom dia! Chegou esterco curtido fresquinho.','Quem planta nativa planta futuro, né?','Se precisar de cavadeira, temos aqui.']},
 {id:'cida',nome:'Dona Cida',x:3,y:10.9,look:{pele:4,cabelo:2,corcab:3,camisa:6,baixo:3,chapeu:0},ferr:'sacola',dir:'right',rota:[[3,10.9],[26,10.9]],
  falas:['Fui na feira e trouxe cheiro-verde.','Meu neto plantou um ipê na escola!','Esse calor... ainda bem que a praça tem sombra.']},
 {id:'tiao',nome:'Seu Tião',x:16.4,y:9.4,look:{pele:1,cabelo:4,corcab:2,camisa:2,baixo:1,chapeu:1},ferr:'jornal',dir:'down',
  falas:['Diz aqui no jornal que vai chover no fim de semana.','No meu tempo a mata chegava até a praça.','Já viu o bem-te-vi no poste? Todo dia ele está ali.']}];
OBJ_DIN.push(()=>scene&&scene.nome==='vila'?VILA.map(v=>({k:'vilao',v,x:v.x-.45,y:v.y-.7,w:.9,h:.75,act:1,solid:false})):[]);
DESENHO_OBJ.vilao=(c,o,t)=>desenhaTrabalhador(c,o.v,t);ROTULO_OBJ.vilao=o=>o.v.id==='balconista'?'Falar com a Rosa (Agropecuária)':`Conversar: ${o.v.nome}`;
ACAO_OBJ.vilao=o=>{const v=o.v;v.emo={k:'oi',ate:agora()+1.5};if(v.id==='balconista')return abrirAgropecuaria();sheet(v.nome,`<p>"${v.falas[(G.dia+v.x|0)%v.falas.length]}"</p>`,[{t:'Até mais!',cls:'y',f:()=>fecharSheet()}])};
const CAO={x:22,y:13,dir:1,mov:0,alvo:null,t:0};
OBJ_DIN.push(()=>scene&&scene.nome==='vila'?[{k:'caovila',x:CAO.x-.5,y:CAO.y-.6,w:1,h:.6}]:[]);
DESENHO_OBJ.caovila=(c,o,t)=>{const x=Math.round(CAO.x*TS),y=Math.round(CAO.y*TS);R(c,'rgba(0,0,0,.2)',x-5,y-1,10,2);drawPetRaw(c,'cachorro',x,y,CAO.dir,CAO.mov,t)};
{const ug0=updateGente;updateGente=function(dt){ug0(dt);if(!G||scene.nome!=='vila')return;const T=agora();
 for(const v of VILA){if(pertoJog(v)){olhaJog(v);continue}
  if(v.id==='balconista'){v.x=v.base[0]+1.4+Math.sin(T*.35)*1.4;v.y=v.base[1]-1.5;v.dir=Math.cos(T*.35)>0?'right':'left';v.mov=0}
  else if(v.rota){v.pausa=(v.pausa||0)-dt;if(v.pausa>0){v.mov=0;continue}if(!v.fila||!v.fila.length){v.alvoI=((v.alvoI||0)+1)%v.rota.length;v.fila=[v.rota[v.alvoI]]}if(anda(v,dt,1.1)){v.pausa=2+Math.random()*3;v.dir='down';if(Math.random()<.5)v.emo={k:pick(['nota','sol','coracao']),ate:T+2}}else if(Math.random()<.004){v.pausa=1.5;v.dir='down'}}
  else{v.mov=0;v.dir='down';if(Math.random()<.002)v.emo={k:pick(['pensa','exclama','sol']),ate:T+2}}}
 const cA=CAO;cA.t-=dt;const dj=Math.hypot(G.px-cA.x,G.py-cA.y);if(cA.t<=0){cA.t=1.5+Math.random()*3;cA.alvo=dj<6&&Math.random()<.5?[G.px+1,G.py+.3]:[clamp(cA.x+(Math.random()-.5)*6,2,27),clamp(cA.y+(Math.random()-.5)*3,9.5,15.5)]}
 if(cA.alvo){const dx=cA.alvo[0]-cA.x,dy=cA.alvo[1]-cA.y,d=Math.hypot(dx,dy);if(d<.2){cA.alvo=null;cA.mov=0}else{const st=Math.min(d,2.8*dt);cA.x+=dx/d*st;cA.y+=dy/d*st;cA.mov=1;cA.dir=dx>0?1:-1}}}}

/* --- funcionários do viveiro --- */
const STAFF={
 rega:{x:13.5,y:7.2,look:{pele:1,cabelo:0,corcab:0,camisa:4,baixo:1,chapeu:1},ferr:'regador',fila:[],trab:0,nome:'Ajudante de rega',falas:['Tô passando nos lotes que secaram.','Água de manhã cedo é a melhor!']},
 viveirista:{x:13.5,y:7.2,look:{pele:3,cabelo:2,corcab:1,camisa:6,baixo:2,chapeu:0},ferr:'tesoura',fila:[],trab:0,nome:'Viveirista',falas:['Repiquei as plântulas e tirei as formigas.','Essas mudas estão ficando bonitas!']},
 coletor:{x:13.5,y:7.2,look:{pele:4,cabelo:1,corcab:2,camisa:3,baixo:1,chapeu:1},ferr:'cesto',fila:[],trab:0,nome:'Coletor de sementes',falas:['Vou para a mata buscar frutos maduros.','Trouxe frutos de seis matrizes diferentes!']}};
const VAOS=[8.5,22.4,31.6,40.4];
const staffAtivo=k=>{if(!G||!G.equipe||!G.equipe[k]||scene.nome!=='viveiro')return false;const h=G.hora/60;if(k==='coletor')return (h>=6.5&&h<9)||(h>=15&&h<17.5);return h>=6.5&&h<17.5};
function rotaAte(w,tx,ty){const vao=VAOS.reduce((a,b)=>Math.abs(b-w.x)<Math.abs(a-w.x)?b:a),vao2=VAOS.reduce((a,b)=>Math.abs(b-tx)<Math.abs(a-tx)?b:a);
 w.fila=[[vao,Math.max(w.y,8.6)],[vao,8.6],[vao2,8.6],[vao2,ty],[tx,ty]]}
const slotsViv=()=>SCN.viveiro.objs.filter(o=>o.k==='slot'&&G.slots[o.a]&&G.slots[o.a][o.i]&&G.slots[o.a][o.i].on);
OBJ_DIN.push(()=>scene&&scene.nome==='viveiro'?Object.keys(STAFF).filter(staffAtivo).filter(k=>!(k==='coletor'&&(STAFF.coletor.fora||!STAFF.coletor.ini))).map(k=>({k:'func',f:k,tr:STAFF[k],x:STAFF[k].x-.45,y:STAFF[k].y-.7,w:.9,h:.75,act:1,solid:false})):[]);
DESENHO_OBJ.func=(c,o,t)=>desenhaTrabalhador(c,o.tr,t);ROTULO_OBJ.func=o=>`${o.tr.nome}: conversar`;
ACAO_OBJ.func=o=>{const w=o.tr;w.emo={k:'oi',ate:agora()+1.5};toast(`${w.nome}: "${w.falas[Math.floor(agora()/7)%w.falas.length]}"`,3500)};
{const ug0=updateGente;updateGente=function(dt){ug0(dt);if(!G||scene.nome!=='viveiro')return;const h=G.hora/60;
 for(const k of ['rega','viveirista']){if(!staffAtivo(k))continue;const w=STAFF[k];if(pertoJog(w)&&!w.trab){olhaJog(w);continue}
  if(w.trab>0){w.trab-=dt;if(w.trab<=0&&w.slot){const s=G.slots[w.slot.a][w.slot.i];if(k==='rega'){s.agua=Math.max(s.agua,95)}else if(s.formiga){s.formiga=false;gastar(5)}w.slot=null}continue}
  if(!w.slot){const ls=slotsViv().filter(o=>!Object.values(STAFF).some(x=>x!==w&&x.slot===o));let alvo;
   if(k==='rega')alvo=ls.filter(o=>G.slots[o.a][o.i].agua<80).sort((a,b)=>G.slots[a.a][a.i].agua-G.slots[b.a][b.i].agua)[0];
   else alvo=ls.filter(o=>G.slots[o.a][o.i].formiga)[0]||pick(ls.filter(o=>G.slots[o.a][o.i].lote!=null).concat([null]));
   if(!alvo){alvo=pick(ls)}if(!alvo)continue;w.slot=alvo;rotaAte(w,alvo.x+alvo.w/2,alvo.y+1.6)}
  if(anda(w,dt,1.8)){w.dir='up';w.trab=w.tempo=k==='rega'?2.5:3.2;if(Math.random()<.25)w.emo={k:k==='rega'?'agua':'folha',ate:agora()+2}}}
 // coletor: sai de manhã para a mata com o cesto vazio e volta à tarde com o cesto cheio
 const w=STAFF.coletor,tarde=h>=15;
 if(staffAtivo('coletor')&&!w.fora){if(!w.ini){w.ini=1;w.cheio=tarde;if(tarde){w.x=49.4;w.y=7.6;w.fila=[[13.5,7.6],[13.5,6.4]]}else{w.x=13.5;w.y=6.4;w.fila=[[13.5,7.6],[49.6,7.6]]}}
  else if(anda(w,dt,1.5)){w.fora=1}}
 if(h<6.5||(h>=9&&h<15)||h>=17.5){w.fora=0;w.ini=0}}}
// equipe do projeto de restauração, desenhada na ordem certa (atrás ou na frente do capim)
OBJ_DIN.push(()=>scene&&scene.nome==='prad'&&typeof equipeHoje==='function'&&equipeHoje()?EQ.map(w=>({k:'trab',tr:w,x:w.x-.45,y:w.y-.7,w:.9,h:.75})):[]);
