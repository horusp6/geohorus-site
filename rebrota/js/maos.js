"use strict";
/* ---------- mãos na terra (1.13.0) ----------
   Pedido do Paulo (23/12/2026): o jogo precisa ficar muito melhor de jogar. O que mais atrapalhava era a janela: regar, semear, repicar e
   coletar abriam, cada um, uma janela com mini-jogo e um "Continuar". Agora o trabalho acontece no próprio canteiro, sem parar o jogo:
   - Regar: segure A e solte no verde (no dourado, "Perfeito!"). Um toque só também rega (até 78%), sem bônus.
   - Semear, repicar e coletar: o serviço anda sozinho; tocar A no compasso (as marquinhas) rende mais. Sem tocar, sai um resultado mediano.
   - Regas certas em seguida somam uma sequência, que dá um pouco mais de XP.
   - A mesma semente segue na mão: escolheu uma vez, os próximos canteiros já semeiam direto.
   "Mini-jogos em janela" (Gestão → Jogo) volta ao jeito antigo; é também o que os testes antigos usam (localStorage 'viveiro-maos'='janela').
   Equilíbrio (docs/ideias.md, 1.13): os números ficam dentro do que os mini-jogos davam. */
const MAOS={janela:false,seq:0,seqAte:0,semSp:null,semAte:0};
try{if(localStorage.getItem('viveiro-maos')==='janela')MAOS.janela=true}catch(e){}
let MAO=null;const QUEDA=[];// frutos caindo da árvore
const maosNota=(i,v=.09,w='triangle')=>{const c=AU.ctx;if(!c||!AU.on)return;const m=67+[0,2,4,7,9,12,14,16][Math.min(7,i)];if(!somNota(m,v*4))nota(n2f(m),c.currentTime+.005,.13,w,v)};
const maosTorto=()=>{const c=AU.ctx;if(c&&AU.on&&!somNota(50,.35,'marimba'))nota(n2f(45),c.currentTime+.005,.07,'triangle',.07)};
function maosOlha(o){const cx=o.x+o.w/2,cy=o.y+o.h/2,dx=cx-G.px,dy=cy-(G.py-.3);G.dir=Math.abs(dx)>Math.abs(dy)+o.w/2?(dx>0?'right':'left'):(dy>0?'down':'up')}

/* ===== regar ===== */
{const r0=regar;regar=function(o,s){if(MAOS.janela)return r0(o,s);if(MAO)return;
  if(G.regador<=0)return toast('Regador vazio. Encha na torneira.');
  maosOlha(o);MAO={k:'regar',o,s,v:s.agua,ini:s.agua,zona:tem('medidor')?[55,98]:[60,95],t:0,jato:0,auto:false}}}
function regarFim(m){MAO=null;const v=m.v,z=m.zona,certo=!m.auto&&v>=z[0]&&v<=z[1],perf=certo&&v>=76&&v<=88;
  if(!cansa(certo?1:2))return;if(G.hoje)G.hoje.regas++;G.regador--;m.s.agua=v;G.q.regou=1;const T=agora();
  if(certo){MAOS.seq=T<MAOS.seqAte?MAOS.seq+1:1;MAOS.seqAte=T+25;const n=MAOS.seq;ganhaXP(2+(perf?2:1)+Math.min(4,n-1));maosNota(n+(perf?1:0),.1,'square');
   const x=(m.o.x+m.o.w/2)*TS,y=m.o.y*TS;juiceTexto((perf?'Perfeito!':'No ponto!')+(n>1?` ×${n}`:''),perf?'#FFE680':'#B8F08A',x,y+14);burst(x,y+6,perf?12:6,perf?['#FFE680','#FFF8C8','#8AC8F0']:['#8AC8F0','#D8F0FF'],{v0:15,v1:45,up:30,g:120,vida:.6,tipo:perf?'brilho':undefined});if(n===5||n===10)ganhaSeq(n)}
  else{MAOS.seq=0;ganhaXP(2);if(v>100)toast('Encharcou! Mudas novas podem tombar.');else if(v<z[0])toast('Ainda ficou seco.')}
  if(typeof hotbar==='function')hotbar();hud();salvar()}
function ganhaSeq(n){juiceTexto(n===5?'Mão boa! +2 energia':'Mão de viveirista! +4 energia','#F2C230');G.energia=Math.min(enMax(),G.energia+(n===5?2:4));sfx('brilho')}

/* ===== serviço no compasso ===== */
// marcas em fração do tempo; cb(acertos,n) no fim
function ritmo(o,cfg,cb){if(MAO)return;maosOlha(o);const n=cfg.n;MAO={k:'ritmo',o,t:0,dur:cfg.dur,n,marcas:Array.from({length:n},(_,i)=>({p:(i+1)/(n+.45),ok:0})),jan:(cfg.jan||.115)/cfg.dur,nome:cfg.nome,passo:cfg.passo,batida:cfg.batida,certos:0,cb}}
function maosToque(){const m=MAO;if(!m||m.k!=='ritmo')return;const p=m.t/m.dur;let b=null,bd=9;for(const x of m.marcas){if(x.ok)continue;const d=Math.abs(x.p-p);if(d<bd){bd=d;b=x}}
 if(b&&bd<=m.jan){b.ok=1;m.certos++;maosNota(m.certos,.1);m.pulo=.18;m.passo&&m.passo(m,true)}else if(b&&bd<m.jan*2.2){b.ok=-1;maosTorto()}}
function maosTick(dt){const m=MAO;if(!m)return;m.t+=dt;if(m.pulo>0)m.pulo-=dt;
 if(m.k==='regar'){m.jato-=dt;const seg=A_BTN.segura&&!m.auto;if(!seg&&!m.auto){if(m.t<.24)m.auto=true;else return regarFim(m)}
  if(m.jato<=0){m.jato=.24;if(typeof regaNova==='function'&&EFEITOS.on){usar('regador');regaNova();const c=AU.ctx;if(c&&AU.on&&!somToca('regar',{v:.55}))ruido(c.currentTime+.005,.26,.09,2600)}else juiceSfx('regar')}
  if(m.auto){m.v=Math.min(Math.max(78,m.ini),m.v+95*dt);if(m.v>=78)return regarFim(m)}else{m.v+=62*dt;if(m.v>=130){m.v=130;A_BTN.segura=false;return regarFim(m)}}
  return}
 // marcas que passaram sem toque: o serviço anda mesmo assim, só sem o capricho
 const p=m.t/m.dur;for(const x of m.marcas)if(!x.b&&p>=x.p){x.b=1;m.batida&&m.batida(m.marcas.indexOf(x))}
 for(const x of m.marcas)if(!x.ok&&p>x.p+m.jan){x.ok=-1;m.passo&&m.passo(m,false)}
 if(m.t>=m.dur){const c=m.certos,n=m.n;MAO=null;if(c===n){sfx('brilho');juiceTexto('Capricho!','#FFE680',(m.o.x+m.o.w/2)*TS,m.o.y*TS+10)}m.cb(c,n);hud();salvar()}}
{const u0=update;update=function(dt){if(!G||paused||!MAO)return u0(dt);if(MAO.cena&&MAO.cena!==scene){MAO=null;return u0(dt)}MAO.cena=scene;const x=G.px,y=G.py,d=G.dir;u0(dt);if(!MAO)return;G.px=x;G.py=y;G.dir=d;moving=false;if(!paused)maosTick(dt);
  const p=document.getElementById('prompt'),tx=MAO?(MAO.k==='regar'?'Solte no verde':'Toque A no compasso'):'';if(MAO&&p.textContent!==tx)p.textContent=tx}}
{const a0=agir;agir=function(){if(MAO)return maosToque();return a0()}}
{const e0=entrarCena;entrarCena=function(...a){MAO=null;QUEDA.length=0;return e0(...a)}}

/* ===== semear ===== */
function semearDireto(o,s,l){const cap=CAP[o.a],custo=o.a==='bancada'?Math.min(l.qtd,cap)*.3:10;if(!pode(custo))return toast('Dinheiro insuficiente para os insumos.');
 MAOS.semSp=l.sp;MAOS.semAte=agora()+90;const X=o.x*TS,W=o.w*TS,Y=o.y*TS;
 ritmo(o,{n:3,dur:1.5,nome:'semear',passo:(m,ok)=>{const i=m.marcas.filter(x=>x.ok).length-1,cx=X+W*(i+.5)/3;usar('cesto');burst(cx,Y+4,ok?9:5,['#C9A86B','#8A5A30','#E8D8A8'],{v0:6,v1:22,up:18,g:160,vida:.45});if(!ok)maosNota(0,.04)}},c=>{if(!cansa(6))return;semear(o,s,l,.88+.04*c);MAOS.semAte=agora()+90})}
{const ms0=menuSemear;menuSemear=function(o,s){if(MAOS.janela)return ms0(o,s);
  const ls=G.lotes.filter(l=>l.fase==='sementes');if(!ls.length||o.a==='sol')return ms0(o,s);
  const risco=l=>(SP[l.sp].dorm&&!l.trat)||(SP[l.sp].semeio==='sementeira'&&o.a!=='canteiro');
  const mao=MAOS.semSp&&agora()<MAOS.semAte&&ls.find(l=>l.sp===MAOS.semSp),um=ls.length===1&&ls[0];
  const l=mao||(um&&!risco(um)?um:null);if(!MAOS.abre&&l&&(mao||!risco(l)))return semearDireto(o,s,l);
  const bom=ls.slice().sort((a,b)=>risco(a)-risco(b));
  SHEETFN.semear=ds=>{const l=lote(+ds.id);fecharSheet();if(l)semearDireto(o,s,l)};
  sheet(`Semear: ${AREA[o.a]} ${o.i+1}`+qb(o.a),`<p class="sm dim">${o.a==='canteiro'?'Canteiro de areia: bom para sementes miúdas, que depois são repicadas.':'Bancada de tubetes: uma semente em cada, boa para sementes grandes (R$ 0,30 por tubete).'} A semente escolhida fica na mão para os próximos espaços.</p>
  ${bom.map(l=>`${infoLote(l)}${SP[l.sp].dorm&&!l.trat?'<p class="sm" style="color:#B0301E;margin:0">Casca dura: quebre a dormência no galpão antes, senão quase nada nasce.</p>':SP[l.sp].semeio==='sementeira'&&o.a!=='canteiro'?'<p class="sm" style="color:#B0301E;margin:0">Semente miúda: vai melhor no canteiro de areia.</p>':''}<button class="${risco(l)?'':'y'}" data-fn="semear" data-id="${l.id}">Semear ${SP[l.sp].nome}</button>`).join('')}`)}}

/* ===== repicar ===== */
{const rp0=mgRepicar;mgRepicar=function(cb){if(MAOS.janela||!alvoAtual||alvoAtual.k!=='slot')return rp0(cb);const o=alvoAtual,X=o.x*TS,W=o.w*TS,Y=o.y*TS;
  ritmo(o,{n:4,dur:2.1,nome:'repicar',passo:(m,ok)=>{const i=m.marcas.filter(x=>x.ok).length-1,cx=X+W*(i+.5)/4;usar('cesto');burst(cx,Y+6,ok?8:4,['#6CC24A','#3E8A34','#6A4220'],{v0:8,v1:26,up:26,g:170,vida:.5})}},c=>cb({ratio:Math.min(1,.72+.07*c),erros:0,ok:c,tot:4}))}}

/* ===== coletar ===== */
{const mc0=mgColeta;mgColeta=function(sp,cb){const o=alvoAtual;if(MAOS.janela||!o||o.k!=='arvore')return mc0(sp,cb);
  const ph=safraFase(sp),pM=.66+.07*hab('mateiro')-(ph===1||ph===3?.14:0),cx=(o.x+o.w/2)*TS,pe=(o.y+o.h)*TS;
  ritmo(o,{n:5,dur:2.6,nome:'coletar',passo:(m,ok)=>{m.chacoalha=.28;const n=ok?4:2;for(let i=0;i<n;i++)QUEDA.push({x:cx+rnd(-14,14),y:pe-rnd(28,44),vy:rnd(0,20),chao:pe+rnd(-2,7),sp,t:0,at:rnd(0,.12)});burst(cx+rnd(-10,10),pe-34,ok?6:3,['#4E9A3C','#7AB84A','#C8A040'],{v0:5,v1:20,up:0,g:30,vida:.9,tipo:'folha'});const c=AU.ctx;if(c&&AU.on&&!somToca('folhas'))ruido(c.currentTime+.005,.16,.07,1900)}},
   c=>{const bonus=(1+.1*hab('mateiro'))*(tem('podao')?1.12:1),ripe=Math.max(3,Math.round((8.5+2*c)*bonus*pM/.66)),r={ripe,verde:Math.max(0,Math.round((4-.7*c)*(ph===1?1.5:1))),podre:c>=3?0:1};for(const f of QUEDA)f.vai=1;cb(r)})}}
{const dt0=drawTree;drawTree=function(c,o,t){const m=MAO;if(!m||m.o!==o||!(m.chacoalha>0))return dt0(c,o,t);m.chacoalha-=1/60;const dx=Math.round(Math.sin(t*46)*2*Math.min(1,m.chacoalha*6))/2;c.save();c.translate(dx,0);try{return dt0(c,o,t)}finally{c.restore()}}}

/* ===== um toque resolve o que é óbvio no canteiro ===== */
{const as0=agirSlot;agirSlot=function(o){if(MAOS.janela||slotTravado(o)||(o.ter&&G.terreno&&G.terreno.etapa<o.et))return as0(o);
  const s=G.slots[o.a]&&G.slots[o.a][o.i],l=s&&s.on&&s.lote!=null&&lote(s.lote);if(!l||s.formiga||s.praga)return as0(o);
  if(s.agua<60&&G.regador>0&&!G.equipe.rega)return regar(o,s);
  if(l.fase==='plantulas'&&G.slots.bancada.some(b=>b.on&&b.lote==null))return repicar(o,s,l);
  if(l.fase==='formada'&&G.slots.sol.some(x=>x.on&&x.lote==null)){const de={x:(o.x+o.w/2)*TS,y:o.y*TS};if(levarSol(s,l)){burst(de.x,de.y+8,8,['#6CC24A','#B8F08A'],{v0:10,v1:30,up:30,vida:.6});sfx('coleta')}return}
  const r=as0(o);if(l.fase==='pronta'&&l.local!=='caixa'&&typeof porLoteNaCaixa==='function'){const sh=document.getElementById('sheet'),bb=sh.querySelector('.bb');if(bb&&!sh.hidden){SHEETFN.caixaJa=()=>{porLoteNaCaixa(l.id,l.qtd);fecharSheet()};bb.insertAdjacentHTML('afterbegin',`<div class="row"><button class="y" data-fn="caixaJa">Pôr na caixa de vendas</button></div>`)}}return r}}

/* ===== desenho ===== */
function maosBarra(c,t){const m=MAO;if(!m)return;const W=m.nome==='danca'?92:52,X=Math.round((m.o.x+m.o.w/2)*TS-W/2),Y=Math.round((m.k==='ritmo'&&m.o.k==='arvore'?(m.o.y+m.o.h)*TS-62:m.o.y*TS-14));
 const x0=Math.max(camX+3,Math.min(X,camX+VW-W-3)),y0=Math.max(camY+34,Y);
 R(c,'#2A1A0C',x0-2,y0-2,W+4,11);R(c,'#F6E4B8',x0-1,y0-1,W+2,9);R(c,'#5A3414',x0,y0,W,7);
 if(m.k==='regar'){const px=v=>x0+Math.round(Math.min(130,v)/130*W);R(c,'#4E8A34',px(m.zona[0]),y0,px(m.zona[1])-px(m.zona[0]),7);R(c,'#F2C230',px(76),y0,px(88)-px(76),7);R(c,'#4FA3E0',x0,y0+2,px(m.v)-x0,3);R(c,'#BFE6FF',x0,y0+2,px(m.v)-x0,1);R(c,'#FFFFFF',px(m.v)-1,y0-1,2,9);return}
 for(const k of m.marcas){const x=x0+Math.round(k.p*W),w=Math.max(4,Math.round(m.jan*2*W));if(k.ok===1){R(c,'#6CC24A',x-w/2,y0,w,7);R(c,'#B8F08A',x-1,y0+2,2,3)}else if(k.ok===-1)R(c,'#7A5A3A',x-w/2,y0+2,w,3);else{R(c,'#F2C230',x-w/2,y0,w,7);R(c,'#FFF0A0',x-w/2,y0,w,1)}}
 const p=x0+Math.round(Math.min(1,m.t/m.dur)*W);R(c,'#2A1A0C',p-1,y0-3,3,13);R(c,'#FFFFFF',p,y0-2,1,11)}
{const dp0=drawParticulas;let ult=0;drawParticulas=function(c,t){dp0(c,t);const dt=Math.min(.05,ult?t-ult:0);ult=t;if(!G||!scene)return;
  for(let i=QUEDA.length-1;i>=0;i--){const f=QUEDA[i];f.t+=dt;if(f.t<f.at)continue;
   if(f.vai&&f.t>.5){const a=Math.min(1,dt*9),tx=G.px*TS,ty=G.py*TS-10;f.x+=(tx-f.x)*a;f.y+=(ty-f.y)*a;if(Math.hypot(tx-f.x,ty-f.y)<5){QUEDA.splice(i,1);continue}}
   else if(f.y<f.chao){f.vy+=260*dt;f.y+=f.vy*dt;if(f.y>=f.chao){f.y=f.chao;if(f.vy>50){f.vy*=-.3;f.y-=.5}else f.vy=0}}
   if(f.t>6){QUEDA.splice(i,1);continue}drawFruto(c,Math.round(f.x),Math.round(f.y),f.sp,SP[f.sp].fr)}
  maosBarra(c,t)}}

/* ===== opção na aba Jogo ===== */
{const j0=GT.jogo;GT.jogo=()=>j0()+`<h3>Trabalho no viveiro</h3><p class="sm">Direto no canteiro: regar, semear, repicar e coletar sem abrir janela. Em janela: os mini-jogos da 1.12.</p>
 <div class="row"><button data-jogo="maos:1" class="${MAOS.janela?'':'y'}">Direto no canteiro</button><button data-jogo="maos:0" class="${MAOS.janela?'y':''}">Em janela</button></div>`}
{const a0=acaoJogo;acaoJogo=function(a){if(typeof a==='string'&&a.startsWith('maos:')){MAOS.janela=a.slice(5)==='0';try{if(MAOS.janela)localStorage.setItem('viveiro-maos','janela');else localStorage.removeItem('viveiro-maos')}catch(e){}toast('Trabalho: '+(MAOS.janela?'mini-jogos em janela':'direto no canteiro'),2000);return abrirGestao()}return a0(a)}}
