"use strict";
/* ---------- plantar andando: clareiras para recuperar, árvore que muda de lugar e exóticas que saem (1.16.0) ----------
   Pedidos do Paulo (27/12/2026): áreas degradadas dentro dos cenários; levar a muda na mochila, plantar ali e ver crescer; e poder tirar
   uma árvore de um lugar e pôr em outro, sem o jogo virar jogo de cortar árvore.
   - Árvore plantada pelo jogador: G.arv.l=[{id,c:cena,x,y,sp,a:altura,d:dia,rg:último dia regado,lp:capim 0..1,mu:dias de murcha,nat:1 se nasceu sozinha}].
   - Clareira: zona fixa de cada cenário (CLAR). O chão começa degradado (letra 'd') e volta quadradinho por quadradinho embaixo das copas.
     Fecha com 70% de cobertura e 4 espécies nativas do lugar. Estado: G.clar[id]={ok:dia,pol,gal}.
   - Ninguém corta nativa. Quem está no caminho muda de lugar (torrão). Só saem exóticas invasoras: jaqueira, leucena e nim.
   - Nada morre por falta de visita: sem cuidado cresce mais devagar. As mortes do projeto de verdade ficam no PRAD.
   - Poleiro e galharia são técnicas reais de nucleação: atraem aves e bichos que trazem semente. */
const CL_DIA=.055,CL_META=70,CL_MINSP=4;
const CLAR={// id:[cena, nome, o que houve, solo, bioma, raio x, raio y, efeito]
 mata_a:['mata','Clareira do Fogo','Uma queimada fugiu do controle e abriu este buraco na mata.','c','Mata Atlântica',5.5,3.6],
 mata_b:['mata','Olho-d’água Seco','Aqui nascia um fio de água. Tiraram as árvores em volta e ele secou.','e','Mata Atlântica',4.6,3.4,'agua'],
 mata2_a:['mata2','Pasto Velho','Foi pasto por trinta anos. O gado saiu, a mata ainda não voltou.','c','Mata Atlântica',5.6,3.8],
 riacho_a:['riacho','Barranco Caído','Sem raiz para segurar, a chuva levou o barranco.','f','Mata Atlântica',6,4],
 riacho_b:['riacho','Roça Cansada','Plantaram a mesma coisa todo ano até a terra desistir.','r','Mata Atlântica',6,3.8],
 restinga_a:['restinga','Trilha dos Carros','Carro passando na areia mata o que segura a duna.','a','Mata Atlântica',4.6,3],
 primaria_a:['primaria','Clareira do Raio','Um raio derrubou um gigante, e ele levou os vizinhos junto.','f','Mata Atlântica',4.6,3.2],
 primaria2_a:['primaria2','Picada Antiga','Por aqui passava caminhão de madeira.','c','Mata Atlântica',4.6,3.2],
 cerrado_a:['cerrado','Cascalheira','Tiraram o cascalho para a estrada e deixaram o buraco.','r','Cerrado',5.6,3.8],
 cerrado2_a:['cerrado2','Vereda Pisoteada','O gado bebeu, pisou e a água parou de brotar.','e','Cerrado',5,3.4,'agua'],
 cerrado3_a:['cerrado3','Carvoaria Velha','Os fornos viraram montinhos de terra. As árvores viraram carvão.','c','Cerrado',5,3.6],
 caatinga_a:['caatinga','Chão Rachado','A terra ficou nua e o sol fez o resto.','r','Caatinga',5.6,3.8],
 caatinga2_a:['caatinga2','Lenha de Olaria','A caatinga daqui foi para o forno, tijolo por tijolo.','c','Caatinga',5,3.4],
 caatinga3_a:['caatinga3','Curral das Cabras','Cabra solta come toda mudinha que nasce.','r','Caatinga',4.6,3.4],
 lagoa_a:['lagoa','Beira Pelada','Sem árvore na beira, a lagoa vai se enchendo de terra.','r','Caatinga',6,4],
 lagoa_b:['lagoa','Roçado Abandonado','Uma seca comprida e o dono foi embora.','c','Caatinga',5.6,3.8],
 pampa_a:['pampa','Areal','O campo virou areia de tanto pisar e arar.','a','Pampa',5.4,3.6],
 pampa2_a:['pampa2','Beira do Banhado','Drenaram o banhado e a sombra foi junto.','e','Pampa',4.8,3.2,'agua'],
 pampa3_a:['pampa3','Mato do Arroio','A mata do arroio foi cortada para fazer cerca.','f','Pampa',4.8,3.4],
 pantanal_a:['pantanal','Capão Queimado','O fogo de um ano muito seco pegou até as ilhas de mata.','f','Pantanal',5.2,3.4],
 pantanal2_a:['pantanal2','Estrada de Boiada','Milhares de cascos, todo ano, no mesmo lugar.','c','Pantanal',4.8,3.2],
 pantanal3_a:['pantanal3','Pouso Antigo','Era acampamento. Ficaram as cinzas.','f','Pantanal',4.8,3.2],
 amazonia_a:['amazonia','Derrubada','Derrubaram para fazer pasto. O capim não gostou da terra.','c','Amazônia',5,3.4],
 amazonia2_a:['amazonia2','Beira de Igarapé','Cortaram a beira e a água esquentou.','e','Amazônia',4.8,3.2],
 amazonia3_a:['amazonia3','Garimpo Velho','Lavaram a terra atrás de ouro e foram embora.','a','Amazônia',5,3.4]};
const EXO16={jaqueira:{n:'Jaqueira',ci:'Artocarpus heterophyllus',w:56,t:'Jaca é uma delícia e no quintal tudo bem. Dentro da mata, ela veio da Ásia, nasce aos montes e não deixa a mata nativa voltar.'},
 leucena:{n:'Leucena',ci:'Leucaena leucocephala',w:44,t:'Veio da América Central para alimentar o gado. Solta tanta semente que fecha tudo e nada mais nasce embaixo.'},
 nim:{n:'Nim',ci:'Azadirachta indica',w:52,t:'Veio da Ásia para dar sombra. No sertão escapou das cidades e toma o lugar das plantas da caatinga.'}};
const EXO_ONDE={mata:['jaqueira','jaqueira'],mata2:['jaqueira','leucena'],riacho:['jaqueira','jaqueira','leucena'],restinga:['leucena'],cerrado2:['leucena'],caatinga:['nim','leucena'],caatinga2:['nim'],caatinga3:['nim'],lagoa:['nim','leucena','leucena'],praia:['leucena','nim']};

/* ===== chão degradado ===== */
CHAO_NOVO.d=[['ld0']];PRIO_CHAO.d=1.8;COR_TILE.d='#BF8F5C';
function chaoDegradado(){const F=TSF['chao-mata'];if(!F||F.ld0||!F.r2c1)return;const base=['#BF8F5C','#B58452','#8E6238','#D0A472'];for(let v=0;v<8;v++){const q=document.createElement('canvas');q.width=q.height=32;const x=q.getContext('2d'),r=mulberry(77+v*13);R(x,base[0],0,0,32,32);
  for(let i=0;i<9;i++)R(x,base[i%3===0?3:1],Math.floor(r()*30),Math.floor(r()*31),2+Math.floor(r()*3),1);
  if(v===2||v===5){let a=4+Math.floor(r()*10),b=6;for(let i=0;i<20;i++){R(x,base[2],a,b,2,1);R(x,base[3],a,b+1,1,1);a+=r()<.7?1:0;b+=r()<.75?1:0}}
  if(v===3||v===6)for(const [a,b] of [[8,20],[20,10]].slice(0,v===3?2:1))for(const [dx,h,co] of [[-3,5,'#C89A48'],[-1,8,'#E0B860'],[1,7,'#C89A48'],[3,5,'#E0B860'],[0,4,'#A87C38']])R(x,co,a+dx,b-h,1,h);
  if(v===7){R(x,'#8A7A68',18,20,4,2);R(x,'#A89A86',18,19,3,1);R(x,'#8A7A68',7,9,2,2)}F['ld'+v]=q}
 CHAO_NOVO.d=[['ld0','ld1','ld4','ld0','ld1','ld4','ld0','ld2','ld3','ld5','ld6','ld7']]}
{const f0=pxfFundo;pxfFundo=function(b){chaoDegradado();return f0(b)}}
{const dt0=drawTile;drawTile=function(c,ch,x,y){if(ch!=='d'||(PXF.dentro&&CHAO_NOVO.d))return dt0(c,ch,x,y);R(c,'#BF8F5C',x*TS,y*TS,TS,TS);const h=H(x*5+1,y*9+4);R(c,'#8E6238',x*TS+h%12,y*TS+(h>>3)%13,4,1);if(h%4===0){R(c,'#E0B860',x*TS+(h>>4)%12,y*TS+6,1,5);R(c,'#C89A48',x*TS+(h>>4)%12+2,y*TS+7,1,4)}}}

/* ===== onde fica cada clareira ===== */
const CL_CHAO=ch=>!'Twopexyzr SDZRHKFXQbY'.includes(ch);
(()=>{for(const id in CLAR){const [cena,,,,,rx,ry,ef]=CLAR[id],sc=SCN[cena];if(!sc){delete CLAR[id];continue}const W=sc.W,Hh=sc.H,outras=Object.values(CLAR).filter(z=>z.zona&&z[0]===cena).map(z=>z.zona);
  const arv=sc.objs.filter(o=>o.k!=='deco'||!['moita','arbusto','capim','flor','seixo'].includes(o.tipo));let best=null;
  for(let cy=Math.ceil(ry)+2;cy<Hh-ry-2;cy++)for(let cx=Math.ceil(rx)+2;cx<W-rx-2;cx++){if(outras.some(o=>Math.hypot((o.cx-cx)/1.4,o.cy-cy)<rx+4))continue;let n=0,m=0;for(let y=Math.floor(cy-ry);y<=cy+ry;y++)for(let x=Math.floor(cx-rx);x<=cx+rx;x++){if(((x-cx)/rx)**2+((y-cy)/ry)**2>1)continue;m++;if(CL_CHAO(sc.t[y*W+x]))n++}
   let s=n/m*10;for(const o of arv)if(((o.x+o.w/2-cx)/(rx+.6))**2+((o.y+o.h/2-cy)/(ry+.6))**2<1)s-=o.k==='arvore'?3:o.k==='deco'?.35:6;s+=(H(cx*7,cy*13)%100)/220;if(!best||s>best.s)best={s,cx,cy}}
  const Z={cx:best.cx,cy:best.cy,rx,ry,t:[],s:best.s},ondula=(x,y)=>.86+.22*Math.sin(x*1.3+y*.7+id.length)*Math.cos(y*1.1-x*.4);
  for(let y=Math.floor(Z.cy-ry-1);y<=Z.cy+ry+1;y++)for(let x=Math.floor(Z.cx-rx-1);x<=Z.cx+rx+1;x++){if(x<2||y<2||x>W-3||y>Hh-3)continue;if(((x+.5-Z.cx)/rx)**2+((y+.5-Z.cy)/ry)**2<=ondula(x,y)*1.05&&CL_CHAO(sc.t[y*W+x])&&!(sc._trilha&&sc._trilha.has(y*W+x)))Z.t.push([y*W+x,sc.t[y*W+x]])}
  const S=new Set(Z.t.map(q=>q[0])),dentro=o=>{const x=Math.floor(o.x+o.w/2),y=Math.floor(o.y+o.h-.3);return S.has(y*W+x)};for(const l of [sc.base,sc.extra])if(l)for(let i=l.length-1;i>=0;i--)if(l[i].k==='deco'&&dentro(l[i]))l.splice(i,1);sc.objs=sc.objs.filter(o=>!(o.k==='deco'&&dentro(o)));
  // a plaquinha fica no quadrado da clareira mais perto do pé do mapa e sem objeto
  const livre=([i])=>!sc.objs.some(o=>{const x=i%W,y=(i-x)/W;return x>=o.x-.5&&x<=o.x+o.w&&y>=o.y-.5&&y<=o.y+o.h});const cand=Z.t.filter(livre).sort((a,b)=>Math.floor(b[0]/W)-Math.floor(a[0]/W)||Math.abs(a[0]%W-Z.cx)-Math.abs(b[0]%W-Z.cx));const pl=(cand[0]||Z.t[0])[0];Z.pl=[pl%W,Math.floor(pl/W)];Z.set=S;
  // troncos cortados que contam a história
  const r=mulberry(hashTxt(id));Z.tocos=[];for(let k=0;k<60&&Z.tocos.length<3;k++){const q=Z.t[Math.floor(r()*Z.t.length)][0],x=q%W,y=(q-x)/W;if(Math.hypot(x-Z.pl[0],y-Z.pl[1])>2&&Z.tocos.every(o=>Math.hypot(o[0]-x,o[1]-y)>3))Z.tocos.push([x,y])}
  if(ef==='agua'){const m=[Math.round(Z.cx),Math.round(Z.cy)];Z.agua=[];for(let y=-1;y<=1;y++)for(let x=-1;x<=1;x++)if((Math.abs(x)+Math.abs(y)<2||(x===1&&y===1))&&S.has((m[1]+y)*W+m[0]+x))Z.agua.push((m[1]+y)*W+m[0]+x);Z.tocos=Z.tocos.filter(([x,y])=>Math.hypot(x-m[0],y-m[1])>2)}
  CLAR[id].zona=Z}
 // exóticas: num canto livre, longe de porta e de clareira
 for(const cena in EXO_ONDE){const sc=SCN[cena],L=[];if(!sc)continue;const r=mulberry(hashTxt(cena)*3);EXO_ONDE[cena].forEach((k,i)=>{for(let q=0;q<900;q++){const x=4+Math.floor(r()*(sc.W-8)),y=5+Math.floor(r()*(sc.H-9)),ix=y*sc.W+x;if(!CL_CHAO(sc.t[ix])||sc.solid[ix]||(sc._trilha&&sc._trilha.has(ix))||L.some(o=>Math.hypot(o.x-x,o.y-y)<7)||sc.objs.some(o=>x>=o.x-2&&x<=o.x+o.w+1&&y>=o.y-1&&y<=o.y+o.h+1)||Object.values(CLAR).some(z=>z[0]===cena&&z.zona.set.has(ix)))continue;L.push({k,i,x,y});break}});EXO_ONDE[cena]=L}})();
const clarDaCena=n=>Object.keys(CLAR).filter(id=>CLAR[id][0]===n);
const clarEm=(n,x,y)=>clarDaCena(n).find(id=>CLAR[id].zona.set.has(Math.floor(y)*SCN[n].W+Math.floor(x)));
const mudasCena=n=>((G&&G.arv)||{l:[]}).l.filter(a=>a.c===n);
const copaR=a=>Math.min(2.7,.55+a*.32);
function clarInfo(id){const [cena]=CLAR[id],Z=CLAR[id].zona,W=SCN[cena].W,L=mudasCena(cena).filter(a=>Z.set.has(Math.floor(a.y)*W+Math.floor(a.x)));let n=0;const verde=new Set();for(const [i] of Z.t){const x=i%W+.5,y=Math.floor(i/W)+.5;if(L.some(a=>a.a>=.8&&Math.hypot(a.x-x,(a.y-y)*1.15)<=copaR(a.a))){n++;verde.add(i)}}
 return {L,cob:Math.min(100,Math.round(n/Z.t.length*100)),sp:[...new Set(L.map(a=>a.sp))],verde}}
// pinta o chão conforme as copas; devolve true se mudou
function clPinta(n){if(!G||!G.arv)return false;const sc=SCN[n];let mudou=false;for(const id of clarDaCena(n)){const Z=CLAR[id].zona,I=clarInfo(id),ok=G.clar[id]&&G.clar[id].ok;for(const [i,ch] of Z.t){let v=ok||I.verde.has(i)?ch:'d';if(ok&&Z.agua&&Z.agua.includes(i)&&!I.L.some(a=>Math.hypot(a.x-i%sc.W-.5,a.y-Math.floor(i/sc.W)-.5)<1))v='w';if(sc.t[i]!==v){sc.t[i]=v;mudou=true}sc.solid[i]=v==='w'?1:sc.solid[i]&&ch!=='w'&&!sc.objs.some(o=>solidoAqui(sc,o,i))?0:sc.solid[i]}}return mudou}
const solidoAqui=(sc,o,i)=>{const x=i%sc.W,y=Math.floor(i/sc.W);return x>=Math.floor(o.x)&&x<o.x+o.w&&y>=Math.floor(o.y)&&y<o.y+o.h};
{const e0=entrarCena;entrarCena=function(n,...r){if(SCN[n]&&G&&G.arv)clPinta(n);return e0(n,...r)}}
{const g0=garantirExtra;garantirExtra=function(){g0();G.arv=G.arv||{n:0,l:[]};G.clar=G.clar||{};G.exo=G.exo||{};for(const n of new Set(Object.values(CLAR).map(z=>z[0])))clPinta(n)}}

/* ===== mudas na mochila ===== */
for(const s in SP)BOLSA['mu_'+s]={n:`Muda de ${SP[s].nome.toLowerCase()}`,pilha:12,c:0,venda:0,t:'Pronta para plantar numa clareira ou no seu terreno.',muda:s};
{const p0=pintaBolsa;pintaBolsa=function(cn){const B=BOLSA[cn.dataset.bi];if(!B||!B.muda)return p0(cn);const c=cn.getContext('2d');cn.width=cn.height=32;c.imageSmoothingEnabled=false;c.scale(2,2);drawMudaRaw(c,8,14,B.muda,4)}}
const mudasBolsa=()=>Object.keys(G.bolsa).filter(k=>k.startsWith('mu_')&&G.bolsa[k]>0).map(k=>k.slice(3));
const nMudasB=()=>mudasBolsa().reduce((a,s)=>a+G.bolsa['mu_'+s],0);
function levarMudas(sp,n){const tem1=prontos(sp).reduce((a,l)=>a+l.qtd,0);n=Math.min(n,tem1);while(n>0&&!cabeItem('mu_'+sp,n))n--;if(n<=0){toast(tem1?'A mochila está cheia.':'Não há muda pronta dessa espécie.');return 0}tiraMudas(sp,n);G.bolsa['mu_'+sp]=(G.bolsa['mu_'+sp]||0)+n;sfx('pop');return n}
{const am0=abrirMochila;abrirMochila=function(){am0();const sh=document.getElementById('sheet');if(sh.hidden||!G)return;const bb=sh.querySelector('.bb'),na=mudasBolsa(),casa=['viveiro','casa','galpaoint','terreno'].includes(scene.nome),pr=casa?[...new Set(prontos().map(l=>l.sp))]:[];if(!bb||(!na.length&&!pr.length))return;
  SHEETFN.levaMuda=ds=>{if(levarMudas(ds.s,+ds.n))abrirMochila()};SHEETFN.devolveMuda=ds=>{const q=G.bolsa['mu_'+ds.s];if(!q)return;G.bolsa['mu_'+ds.s]=0;const l=prontos(ds.s)[0];if(l)l.qtd+=q;else addLote({sp:ds.s,fase:'pronta',qtd:q,idade:9,viab:1,matrizes:4});abrirMochila()};SHEETFN.plantaMuda=ds=>{fecharSheet();mpComeca({sp:ds.s})};
  bb.insertAdjacentHTML('beforeend',`<h3>Mudas para plantar por aí</h3><p class="sm dim">Leve para as clareiras (procure a plaquinha com folha) ou plante no seu terreno.</p><div class="mochila">${na.map(s=>`<div class="slotm cheio">${bico('mu_'+s)}<b>${SP[s].nome} ×${G.bolsa['mu_'+s]}</b><div class="row"><button class="y" data-fn="plantaMuda" data-s="${s}">Plantar</button>${casa?`<button data-fn="devolveMuda" data-s="${s}">Devolver</button>`:''}</div></div>`).join('')}${pr.map(s=>`<div class="slotm cheio">${bico('mu_'+s)}<b>${SP[s].nome}</b><span class="sm">${prontos(s).reduce((a,l)=>a+l.qtd,0)} prontas no viveiro</span><div class="row"><button data-fn="levaMuda" data-s="${s}" data-n="3">Levar 3</button><button data-fn="levaMuda" data-s="${s}" data-n="12">Levar 12</button></div></div>`).join('')}</div>`);bb.querySelectorAll('canvas.bic').forEach(pintaBolsa)}}

/* ===== mão com muda: anda, escolhe o lugar e planta ===== */
const MPLIVRE=['viveiro','terreno','viveirao','agro','sitio'];let MP=null;// {sp} plantando da mochila · {arv} mudando de lugar
{const st=document.createElement('style');st.textContent='#mpbar{position:fixed;left:50%;transform:translateX(-50%);top:calc(64px + env(safe-area-inset-top,0px));display:flex;gap:6px;align-items:center;z-index:6;background:rgba(58,36,18,.9);border:2px solid var(--edge,#5A3414);border-radius:6px;padding:4px 8px;pointer-events:auto;max-width:94vw}#mpbar[hidden]{display:none}#mpbar span{color:#F6E4B8;font-size:13px}#mpbar button{padding:4px 10px}';document.head.appendChild(st)}
function mpBarra(){let b=document.getElementById('mpbar');if(!b){b=document.createElement('div');b.id='mpbar';b.hidden=true;document.body.appendChild(b);b.addEventListener('click',e=>{const t=e.target.closest('button');if(!t)return;e.stopPropagation();if(t.dataset.m==='ok')mpPlanta();else if(t.dataset.m==='x')mpPara();else if(t.dataset.m==='troca'){const L=mudasBolsa();MP.sp=L[(L.indexOf(MP.sp)+1)%L.length];mpBarra()}})}
 if(!MP){b.hidden=true;return}b.hidden=false;b.innerHTML=MP.arv?`<span>${SP[MP.arv.sp].nome}: escolha o lugar novo</span><button class="y" data-m="ok">Plantar aqui</button><button data-m="x">Deixar onde estava</button>`:`<span>${SP[MP.sp].nome} ×${G.bolsa['mu_'+MP.sp]||0}</span><button class="y" data-m="ok">Plantar aqui</button>${mudasBolsa().length>1?'<button data-m="troca">Outra</button>':''}<button data-m="x">Parar</button>`}
function mpComeca(o){MP=o;mpBarra();if(!mpOnde().ok)toast(MPLIVRE.includes(scene.nome)?'Ande até um pedaço de grama livre.':'Procure a clareira: chão de terra, com uma plaquinha de folha.',3600)}
function mpPara(){MP=null;mpBarra()}
function mpOnde(){const d=DIRV[G.dir],x=Math.floor(G.px+d[0]*1.05)+.5,y=Math.floor(G.py-.25+d[1]*1.05)+.8,sc=scene,W=sc.W,i=Math.floor(y)*W+Math.floor(x),n=sc.nome,cl=clarEm(n,x,y);let m='';
 if(x<1.5||y<1.5||x>W-1.5||y>sc.H-1.5||sc.solid[i])m='Aí não cabe uma árvore.';else if(!cl&&!MPLIVRE.includes(n))m=clarDaCena(n).length?'Aqui a mata já está de pé. Plante na clareira.':'Aqui não é lugar de plantar.';else if(!cl&&!CL_CHAO(sc.t[i]))m='Deixe o caminho e a água livres.';
 else if(mudasCena(n).some(a=>a!==(MP&&MP.arv)&&Math.hypot(a.x-x,a.y-y)<1.35))m='Muito perto de outra árvore: dê um passo de distância.';else if(sc.objs.some(o=>o.k!=='agro'&&x>o.x-.25&&x<o.x+o.w+.25&&y>o.y-.1&&y<o.y+o.h+.6))m='Está ocupado.';else if(n==='agro'&&sc.objs.some(o=>o.k==='agro'&&x>o.x&&x<o.x+o.w&&y>o.y&&y<o.y+o.h))m='Esse lugar é de canteiro.';
 else if(cl&&MP&&(CLAR[cl].zona.agua||[]).includes(i))m='Deixe o meio livre: é por aí que a água pode voltar.';else if(cl&&MP){const sp=MP.arv?MP.arv.sp:MP.sp;if(!nativa(sp,CLAR[cl][4]))m=`${SP[sp].nome} não é daqui. Esta clareira pede plantas de ${CLAR[cl][4]}.`}
 return {x,y,ok:!m,m,cl}}
function mpPlanta(){if(!MP||paused)return;const w=mpOnde();if(!w.ok){sfx('erro');return toast(w.m,2600)}
 if(MP.arv){const a=MP.arv,de=a.c;if(!cansa(a.a<1.2?3:5))return;a.c=scene.nome;a.x=w.x;a.y=w.y;a.mu=Math.round(2+a.a*1.5);a.lp=0;G.est.transplantes=(G.est.transplantes||0)+1;passaTempo(a.a<1.2?15:40);if(typeof ator==='function')ator('plantar',1.4);sfx('pop');burst(w.x*TS,w.y*TS,10,['#8A5A32','#6A4226'],{up:16});toast(`${SP[a.sp].nome} no lugar novo! As folhas vão murchar por uns ${a.mu} dias. Regar ajuda.`,4200);ganhaXP(6);mpPara();if(clPinta(de)|clPinta(scene.nome))buildBg();aprendeu('transplante');return salvar()}
 if(!(G.bolsa['mu_'+MP.sp]>0))return mpPara();if(!cansa(2))return;passaTempo(10);if(typeof ator==='function')ator('plantar',1);G.bolsa['mu_'+MP.sp]--;const cl=w.cl;
 G.arv.l.push({id:++G.arv.n,c:scene.nome,x:w.x,y:w.y,sp:MP.sp,a:.4,d:G.dia,rg:-9,lp:.1,mu:0});G.est.plantadasPeloMapa=(G.est.plantadasPeloMapa||0)+1;sfx('pop');burst(w.x*TS,w.y*TS,9,['#8A5A32','#6A4226','#7AC850'],{up:18});ganhaXP(5);
 if(cl){const I=clarInfo(cl);juiceTexto(I.sp.length>=CL_MINSP?`${I.L.length}ª árvore em ${CLAR[cl][1]}`:`${I.sp.length} de ${CL_MINSP} espécies`,'#B8F08A');aprendeu('clareira')}
 if(!(G.bolsa['mu_'+MP.sp]>0)){const L=mudasBolsa();if(L.length)MP.sp=L[0];else return mpPara()}mpBarra()}
{const a0=agir;agir=function(){if(MP&&G&&scene)return mpPlanta();return a0()}}
{const e0=entrarCena;entrarCena=function(n,...r){const v=e0(n,...r);if(MP&&MP.arv&&MP.arv.c!==n&&CENAS_DENTRO.has(n))mpPara();return v}}
addEventListener('keydown',e=>{if(e.key==='Escape'&&MP)mpPara()});
{const dp0=drawPradArea;drawPradArea=function(c,t){dp0(c,t);if(!MP||!scene||!G||CENAS_DENTRO.has(scene.nome))return;const w=mpOnde(),X=Math.floor(w.x)*TS,Y=Math.floor(w.y)*TS;c.save();c.globalAlpha=.35;R(c,w.ok?'#7AF07A':'#E04040',X,Y,TS,TS);c.globalAlpha=.8;R(c,w.ok?'#D8FFD0':'#FFC0B0',X,Y,TS,1);R(c,w.ok?'#D8FFD0':'#FFC0B0',X,Y+15,TS,1);R(c,w.ok?'#D8FFD0':'#FFC0B0',X,Y,1,TS);R(c,w.ok?'#D8FFD0':'#FFC0B0',X+15,Y,1,TS);c.restore();
  if(MP.arv)pxfObj(c,'coletas','r7c3',X+8,Y+14);else drawMuda(c,X+8,Y+13,MP.sp,4)}}

/* ===== árvores no mapa ===== */
OBJ_DIN.push(()=>{if(!scene||!G||!G.arv)return[];const n=scene.nome,o=[];for(const a of G.arv.l)if(a.c===n&&!(MP&&MP.arv===a))o.push({k:'arv16',arv:a,sp:a.sp,x:a.x-.5,y:a.y-.6,w:1,h:.7,act:1,solid:false});
 for(const id of clarDaCena(n)){const Z=CLAR[id].zona,S=G.clar[id]||{};o.push({k:'clplaca',id,x:Z.pl[0],y:Z.pl[1],w:1,h:1,act:1,solid:false});if(!S.ok)Z.tocos.forEach(([x,y])=>{if(!mudasCena(n).some(a=>Math.hypot(a.x-x-.5,a.y-y-.5)<1.2))o.push({k:'cltoco',x,y,w:1,h:1,solid:false})});if(S.pol)o.push({k:'clpol',x:Z.pl[0]+1.3,y:Z.pl[1]-1.4,w:.8,h:1,solid:false});if(S.gal)o.push({k:'clgal',x:Z.pl[0]-1.6,y:Z.pl[1]-.6,w:1,h:1,solid:false})}
 for(const e of EXO_ONDE[n]||[])if(!G.exo[n+e.i])o.push({k:'exo16',e,x:e.x,y:e.y,w:1,h:1,act:1,solid:false});
 const tr=troncoHoje(n);if(tr)o.push({k:'troncocaido',x:tr[0],y:tr[1],w:2,h:1,act:1,solid:false});return o});SEM_SOMBRA.add('clgal');
DESENHO_OBJ.arv16=(c,o,t)=>{const a=o.arv,X=Math.round(a.x*TS),Y=Math.round(a.y*TS);if(a.mu>0){c.save();c.globalAlpha=.78}if(a.a<.9){R(c,'#7A4A2A',X-4,Y-1,8,3);R(c,'#9A6238',X-3,Y-1,6,1);drawMuda(c,X,Y,a.sp,Math.max(3,Math.min(7,2+Math.round(a.a*6))))}else drawArvPrad(c,X,Y,a.sp,a.a,t,a.id);if(a.mu>0){c.restore();R(c,'#8A5A32',X-6,Y-8,1,9);R(c,'#8A5A32',X+6,Y-8,1,9);R(c,'#E8D8B0',X-5,Y-7,11,1);for(let i=0;i<2;i++)R(c,'#C8A048',X-4+i*7,Y-10+Math.floor((t*4+i*3)%7),2,1)}
 if(a.lp>.5&&a.a<1.6)for(let i=0;i<5;i++){const x=X-8+i*4;R(c,i%2?'#8AA848':'#6E9238',x,Y-4-(i*3)%4,1,5+(i*3)%4);R(c,'#A8C060',x+1,Y-3,1,3)}
 if(a.rg===G.dia){R(c,'rgba(60,30,14,.35)',X-6,Y,12,2)}};
DESENHO_OBJ.clplaca=(c,o)=>{pxfObj(c,'coletas','r7c7',o.x*TS+8,o.y*TS+15);if(G.clar[o.id]&&G.clar[o.id].ok){R(c,'#F2C230',o.x*TS+11,o.y*TS-2,3,3);R(c,'#FFF4B0',o.x*TS+12,o.y*TS-2,1,1)}};
DESENHO_OBJ.cltoco=(c,o)=>pxfObj(c,'coletas','r7c4',o.x*TS+8,o.y*TS+15);
DESENHO_OBJ.clpol=(c,o,t)=>{const X=Math.round(o.x*TS+6),Y=Math.round(o.y*TS+16);R(c,'#5A3A1E',X,Y-30,2,30);R(c,'#7A5230',X,Y-30,1,30);R(c,'#5A3A1E',X-6,Y-27,14,2);R(c,'#5A3A1E',X-4,Y-20,10,1);if(Math.floor(t/7)%3){const b=Math.floor(t*2)%5===0?1:0;R(c,'#3A2A1A',X-4,Y-32+b,5,4);R(c,'#C8682A',X-3,Y-30+b,3,2);R(c,'#F2C230',X-6,Y-31+b,2,1);R(c,'#3A2A1A',X+1,Y-29+b,3,1)}};
DESENHO_OBJ.clgal=(c,o)=>{pxfObj(c,'coletas','r7c1',o.x*TS+8,o.y*TS+15);pxfObj(c,'coletas','r7c1',o.x*TS+13,o.y*TS+18)};
DESENHO_OBJ.exo16=(c,o,t)=>{const X=o.x*TS+8,Y=o.y*TS+15,k=o.e.k,g=pxfPeca('avulsos',k);if(!g)return blob(c,X,Y-24,18,14,'#3E7A3A');desenhaBalancando(c,g,X-g.width/2,Y-g.height,g.width,g.height,t,o.x)};
DESENHO_OBJ.troncocaido=(c,o)=>{if(!pxfObj(c,'coletas','r7c2',o.x*TS+16,o.y*TS+15))R(c,'#6A4226',o.x*TS,o.y*TS+6,30,8)};

/* ===== cuidar, ver e mudar de lugar ===== */
const temAgua16=()=>G.equipe.rega||G.regador>0;
const estadoArv=a=>a.mu>0?'murcha':a.lp>.5&&a.a<1.6?'capim':a.rg!==G.dia&&a.a<1.6&&temAgua16()?'seca':'bem';
ROTULO_OBJ.arv16=o=>{const a=o.arv,e=estadoArv(a),n=SP[a.sp].nome;return e==='capim'?`${n}: tirar o capim em volta`:(e==='murcha'||e==='seca')&&a.rg!==G.dia&&temAgua16()?`${n}: regar`:`${n} (${a.a.toFixed(1).replace('.',',')} m)`};
ACAO_OBJ.arv16=o=>{const a=o.arv,e=estadoArv(a);
 if(e==='capim'){if(!cansa(2))return;a.lp=0;usar('enxada');if(typeof ator==='function')ator('cavar',.9);sfx('folhas');burst(a.x*TS,a.y*TS,8,['#8AA848','#A8C060'],{up:16});ganhaXP(2);passaTempo(5);return}
 if((e==='murcha'||e==='seca')&&a.rg!==G.dia&&temAgua16()){if(!cansa(1))return;if(!G.equipe.rega)G.regador--;a.rg=G.dia;usar('regador');sfx('regar');if(typeof ator==='function')ator('regar',.9);burst(a.x*TS,a.y*TS-6,8,['#8AC8F0','#4F8FD0'],{tipo:'gota',up:10});ganhaXP(1);hotbar();hud();return}
 fichaArv(a)};
function fichaArv(a){const cl=clarEm(a.c,a.x,a.y),mx=altMaxDe(a.sp),solo=cl?CLAR[cl][3]:'f',f=afinidade(a.sp,solo),tr=custoTransp(a);
 sheet(SP[a.sp].nome,`<div class="achn"><canvas id="arvcv" width="160" height="190" style="width:120px;image-rendering:pixelated;flex:none"></canvas><div><p><b>${FASE_N[faseArv(a.sp,a.a)]}</b>, ${a.a.toFixed(1).replace('.',',')} m. Adulta, chega a uns ${mx} m.</p><p class="sm">${a.nat?'Nasceu sozinha: um passarinho trouxe a semente':'Plantada por você'} no dia ${a.d+1}. ${a.mu>0?`Está se acostumando ao lugar novo: mais ${a.mu} dia${a.mu>1?'s':''}.`:f>1.1?'Gosta muito desta terra.':f<.8?'Esta terra não é a preferida dela: cresce devagar.':'Vai bem.'}</p><p class="sm dim">${tr.txt}</p></div></div>`,
  [{t:'Ótimo',cls:'y',f:()=>fecharSheet()},{t:'Conhecer a espécie',f:()=>{fecharSheet();fichaSp(a.sp)}},...(tr.pode?[{t:tr.c?`Mudar de lugar (${brl(tr.c)})`:'Mudar de lugar',dis:G.din<tr.c,f:()=>{fecharSheet();transplantar(a,tr)}}]:[])]);
 const cv=document.getElementById('arvcv'),c=cv&&cv.getContext('2d');if(c){c.imageSmoothingEnabled=false;c.scale(2,2);R(c,'#CFE6C0',0,0,80,95);R(c,'#7AA850',0,84,80,11);if(a.a<.9)drawMudaRaw(c,40,86,a.sp,5);else{if(a.a<5){c.translate(-40,-87);c.scale(2,2)}drawArvPrad(c,40,87,a.sp,a.a,0,1)}}}
function custoTransp(a){if(a.mu>0)return {pode:0,txt:'Acabou de mudar de lugar. Espere ela firmar.'};if(a.a<1.2)return {pode:1,c:0,txt:'Ainda é pequena: dá para mudar de lugar sozinho, com um torrão de terra.'};if(a.a<4)return {pode:1,c:tem('patransplante')?40:80,txt:'Já tem raiz funda: a equipe ajuda a tirar com torrão.'};if(a.a<8)return {pode:1,c:tem('patransplante')?140:280,txt:'Grande: precisa de equipe, torrão amarrado e carrinho.'};return {pode:0,txt:'Já é casa de muita gente: ninho, bromélia, formiga. Esta fica onde está.'}}
function transplantar(a,tr){if(tr.c&&G.din<tr.c)return;const vai=()=>{if(tr.c)G.din-=tr.c;MP={arv:a};mpBarra();burst(a.x*TS,a.y*TS,12,['#8A5A32','#6A4226'],{up:20});sfx('pedra');toast('Raiz com torrão, folhas amarradas. Escolha o lugar novo.',3200)};if(typeof ator==='function')ator('cavar',1.6);ritmo({x:a.x-.5,y:a.y-.5,w:1,h:1},{n:3,dur:2,nome:'torrao16',passo:(m,ok)=>{sfx(ok?'pop':'pedra');burst(a.x*TS,a.y*TS,6,['#8A5A32'],{up:14})}},vai)}
ITEM.patransplante={id:'patransplante',n:'Pá de transplante',c:0,nv:1,t:'Prêmio: a equipe muda árvores de lugar pela metade do preço.',cat:'ferr'};

/* ===== painel da clareira ===== */
ROTULO_OBJ.clplaca=o=>G.clar[o.id]&&G.clar[o.id].ok?`${CLAR[o.id][1]}: recuperada!`:`${CLAR[o.id][1]}: ler a plaquinha`;
ACAO_OBJ.clplaca=o=>painelClareira(o.id);
function painelClareira(id){const [cena,n,h,solo,bio]=CLAR[id],I=clarInfo(id),S=G.clar[id]=G.clar[id]||{},mad=G.bolsa.col_madeira||0,gal=G.bolsa.col_galho||0,na=mudasBolsa(),boas=Object.keys(SP).filter(s=>nativa(s,bio)&&afinidade(s,solo)>1.1&&!(typeof SP_RARAS!=='undefined'&&SP_RARAS[s])).sort((a,b)=>ritmoSp(b)-ritmoSp(a)).slice(0,6);aprendeu('clareira');
 SHEETFN.clPol=()=>{if(mad<3)return;G.bolsa.col_madeira-=3;S.pol=1;sfx('pop');ganhaXP(10);painelClareira(id)};SHEETFN.clGal=()=>{if(gal<5)return;G.bolsa.col_galho-=5;S.gal=1;sfx('folhas');ganhaXP(10);painelClareira(id)};
 const barra=(v,m)=>`<div style="height:12px;background:#D8C8A0;border:1px solid #8A6A3A;position:relative"><i style="display:block;height:100%;width:${Math.min(100,v)}%;background:#5AA040"></i><i style="position:absolute;top:-2px;bottom:-2px;left:${m}%;width:2px;background:#8A2A1A"></i></div>`;
 sheet(n,`<p>${h}</p>${S.ok?`<p><b>Recuperada no dia ${S.ok}.</b> ${I.L.length} árvores, ${I.sp.length} espécies. Agora ela se cuida sozinha.</p>`:`<p class="sm"><b>Sombra: ${I.cob}%</b> (fecha com ${CL_META}%)</p>${barra(I.cob,CL_META)}<p class="sm"><b>Espécies: ${I.sp.length}</b> de ${CL_MINSP}${I.sp.length?': '+I.sp.map(s=>SP[s].nome).join(', '):''}</p>
  <p class="sm">Terra: <b>${SOLOS[solo].n.toLowerCase()}</b>. Vão bem aqui: ${boas.map(s=>SP[s].nome).join(', ')}.</p>`}
  <div class="grid"><div class="card"><b>Poleiro</b><span class="sm">Passarinho pousa, descansa e deixa semente. De vez em quando nasce uma árvore de graça.</span>${S.pol?'<span class="tag g">pronto</span>':`<button data-fn="clPol" ${mad<3?'disabled':''}>Fazer (${mad}/3 madeira)</button>`}</div>
  <div class="card"><b>Galharia</b><span class="sm">Um monte de galhos guarda umidade e vira casa de lagarto. As mudas crescem 12% mais.</span>${S.gal?'<span class="tag g">pronta</span>':`<button data-fn="clGal" ${gal<5?'disabled':''}>Fazer (${gal}/5 galhos)</button>`}</div></div>`,
  [na.length?{t:`Plantar (${nMudasB()} na mochila)`,cls:'y',f:()=>{fecharSheet();const s=na.find(k=>nativa(k,bio))||na[0];mpComeca({sp:s})}}:{t:'Entendi',cls:'y',f:()=>{fecharSheet();if(!S.ok)toast('Pegue mudas prontas no viveiro: Mochila, “Mudas para plantar por aí”.',4200)}},{t:'Fechar',f:()=>fecharSheet()}])}

/* ===== exóticas invasoras e tronco caído ===== */
ROTULO_OBJ.exo16=o=>`${EXO16[o.e.k].n}: planta de fora`;
ACAO_OBJ.exo16=o=>{const E=EXO16[o.e.k],n=scene.nome;aprendeu('invasoras');const tira=()=>{G.exo[n+o.e.i]=G.dia+1;G.bolsa.col_madeira=(G.bolsa.col_madeira||0)+4;G.est.exoticas=(G.est.exoticas||0)+1;subir(BOLSA.col_madeira.px,o.x*TS+8,o.y*TS-6);burst(o.x*TS+8,o.y*TS+4,18,['#8A5A32','#5AA040','#3E7A3A'],{up:26});tremer(2,.25);sfx('pedra');ganhaXP(15);cadRegistra('mapa16','exo_'+o.e.k);toast(`${E.n} fora! A luz voltou para as nativas. +4 de madeira para poleiros.`,3800)};
 sheet(E.n,`<p class="sm dim"><i>${E.ci}</i></p><p>${E.t}</p><p class="sm">Tirar uma invasora ajuda a mata. As árvores nativas ninguém corta: essas, no máximo, mudam de lugar.</p>`,[{t:'Tirar (12 de energia)',cls:'y',f:()=>{fecharSheet();if(!cansa(12))return;passaTempo(40);if(typeof ator==='function')ator('cortar',2.6);ritmo(o,{n:4,dur:2.6,nome:'exo16',passo:(m,ok)=>{sfx(ok?'pop':'pedra');tremer(1,.1);burst(o.x*TS+8,o.y*TS+4,6,['#C8965A','#8A5A32'],{up:16})}},tira)}},{t:'Chamar a equipe (R$ 45)',dis:G.din<45,f:()=>{G.din-=45;fecharSheet();passaTempo(20);tira()}},{t:'Deixar por enquanto',f:()=>fecharSheet()}])};
COLETA.madeira||(BOLSA.col_madeira={n:'Madeira',pilha:Infinity,c:0,venda:0,t:'De árvore caída ou de planta invasora. Serve para poleiros. Não se vende.',px:['coletas','r7c2']});
let TRONCO={ch:''};
function troncoHoje(n){const ch=n+G.dia;if(TRONCO.ch===ch)return TRONCO.v;TRONCO={ch,v:null};const sc=SCN[n];if(!clarDaCena(n).length||(G.col&&G.col.tronco===ch))return null;const chuva=/chuva|tempest/.test(G.clima||''),r=mulberry(hashTxt(n)+G.dia*71);if(r()>(chuva?.7:.28))return null;const A=alcance(sc,G.px,G.py);for(let q=0;q<300;q++){const x=3+Math.floor(r()*(sc.W-7)),y=4+Math.floor(r()*(sc.H-8)),i=y*sc.W+x;if(!A[i]||!A[i+1]||!CL_CHAO(sc.t[i])||!CL_CHAO(sc.t[i+1])||clarEm(n,x,y)||sc.objs.some(o=>x+2>=o.x&&x<=o.x+o.w&&y>=o.y-1&&y<=o.y+o.h))continue;return TRONCO.v=[x,y]}return null}
ROTULO_OBJ.troncocaido=()=>'Árvore que o vento derrubou: aproveitar a madeira';
ACAO_OBJ.troncocaido=o=>{if(!cansa(5))return;passaTempo(20);if(typeof ator==='function')ator('cortar',2);ritmo(o,{n:3,dur:2,nome:'tronco16',passo:(m,ok)=>{sfx(ok?'pop':'pedra');burst(o.x*TS+16,o.y*TS+8,6,['#C8965A','#8A5A32'],{up:14})}},()=>{G.col.tronco=scene.nome+G.dia;TRONCO.ch='';G.bolsa.col_madeira=(G.bolsa.col_madeira||0)+3;G.bolsa.col_galho=(G.bolsa.col_galho||0)+2;subir(BOLSA.col_madeira.px,G.px*TS,G.py*TS-14);ganhaXP(5);toast('+3 de madeira e +2 galhos. Metade ficou no chão: é casa de besouro e cogumelo.',3600)})};
{const am0=abrirMochila;abrirMochila=function(){am0();const bb=document.querySelector('#sheet .bb');if(bb&&G.bolsa.col_madeira>0)bb.insertAdjacentHTML('beforeend',`<p class="sm">Madeira de árvore caída: <b>${G.bolsa.col_madeira}</b> (para poleiros nas clareiras).</p>`)}}

/* ===== a noite: crescer, nascer e fechar ===== */
function cresceArvs(msgs){if(!G.arv)return;const chuva=/chuva|tempest/.test(G.clima||''),gal={};for(const id in CLAR)if(G.clar[id]&&G.clar[id].gal)gal[id]=1;
 for(const a of G.arv.l){const reg=a.rg===G.dia||a.rg===G.dia-1||chuva;if(a.mu>0){a.mu=Math.max(0,a.mu-(reg?2:1));continue}const cl=clarEm(a.c,a.x,a.y),mx=altMaxDe(a.sp),f=ritmoSp(a.sp)*afinidade(a.sp,cl?CLAR[cl][3]:'f')*(reg?1.25:1)*(a.lp>.5&&a.a<1.6?.6:1)*(cl&&gal[cl]?1.12:1)*Math.max(.1,1-(a.a/mx)**2);const fa=faseArv(a.sp,a.a);a.a=Math.min(mx,a.a+CL_DIA*f);a.lp=a.a<1.6?Math.min(1,(a.lp||0)+.12):0;if(fa==='muda'&&faseArv(a.sp,a.a)!=='muda')a.novo=1}
 for(const id in CLAR){const S=G.clar[id]||{},[cena,n,,solo,bio,,,ef]=CLAR[id];const I=clarInfo(id);if(S.ok)continue;
  if(I.L.length&&Math.random()<(S.pol?.2:.03)&&I.L.filter(a=>a.nat).length<6){const Z=CLAR[id].zona,W=SCN[cena].W,esp=(ZONAS[cena]&&ZONAS[cena].esp||I.sp).filter(s=>SP[s]&&nativa(s,bio)),L=Z.t.filter(([i])=>!(Z.agua||[]).includes(i)&&Math.hypot(i%W-Z.pl[0],Math.floor(i/W)-Z.pl[1])>1.2&&!I.L.some(a=>Math.hypot(a.x-i%W-.5,a.y-Math.floor(i/W)-.8)<1.4));if(L.length&&esp.length){const i=L[Math.floor(Math.random()*L.length)][0],sp=esp[Math.floor(Math.random()*esp.length)];G.arv.l.push({id:++G.arv.n,c:cena,x:i%W+.5,y:Math.floor(i/W)+.8,sp,a:.3,d:G.dia,rg:-9,lp:0,mu:0,nat:1});msgs.push(`${n}: nasceu ${mtUm(sp)} que ninguém plantou. Foi um passarinho!`)}}
  if(I.cob>=CL_META&&I.sp.length>=CL_MINSP){G.clar[id]=Object.assign(S,{ok:G.dia+1,festa:1});mudaRep(1,n);ganhaLeg(3,n);ganhaXP(60);cadRegistra('mapa16',id,false);msgs.push(`<b>${n} fechou!</b> A sombra voltou${ef==='agua'?' e a água também: brotou de novo no meio dela':''}. Vá ver.`);log(`${n}: recuperada!`,'good')}}}
{const nd0=novoDiaExtra;novoDiaExtra=function(msgs){cresceArvs(msgs);return nd0(msgs)}}
// quem entra numa clareira recém-fechada é recebido pelos bichos
{const e0=entrarCena;entrarCena=function(n,...r){const v=e0(n,...r);if(G&&G.clar)for(const id of clarDaCena(n))if(G.clar[id]&&G.clar[id].festa){G.clar[id].festa=0;setTimeout(()=>{if(!scene||scene.nome!==n)return;juiceTexto(`${CLAR[id][1]}: a mata voltou!`,'#B8F08A');sfx('nivel');const Z=CLAR[id].zona,ks=['borboletacoruja','borboleta88','jatai','libelula'].filter(k=>INSETOS[k]);for(const k of ks)INS_ATIVOS.push({k,x:Z.cx+rnd(-3,3),y:Z.cy+rnd(-2,2),vx:0,vy:0,t:0,vida:60,fase:Math.random()*6})},900)}return v}}
// morador de cada clareira recuperada
const CL_BICHO={'Mata Atlântica':['cutia','sagui','tatu','quati','teiu'],Cerrado:['seriema','tamandua','lobo'],Caatinga:['tatubola','teiu'],Pampa:['queroquero','graxaim','ema'],Pantanal:['capivara','quati','veado'],'Amazônia':['cutia','anta','jacu']};
OBJ_DIN.push(()=>{if(!scene||!G||!G.clar)return[];const o=[],T=performance.now()/1000;clarDaCena(scene.nome).forEach((id,q)=>{const S=G.clar[id];if(!S||!S.ok)return;const Z=CLAR[id].zona,ks=(CL_BICHO[CLAR[id][4]]||[]).filter(k=>BICHOS[k]);if(!ks.length)return;const k=ks[hashTxt(id)%ks.length],f=T*.16+q*2,p=Math.sin(f),pp=Math.sin(f-.01),x=Z.cx+p*Z.rx*.55,y=Z.cy+Z.ry*.45+Math.sin(f*.7)*.5;o.push({k:'clbicho',b:k,x:x-.5,y:y-.6,w:1,h:.7,act:1,solid:false,a:{k,x,y,dir:p>pp?1:-1,pausa:Math.abs(Math.cos(f))<.25?1:0,fase:q,age:T,vx:p-pp}})});return o});
DESENHO_OBJ.clbicho=(c,o,t)=>{const a=o.a,e=typeof escB==='function'?escB('bichos',o.b):1;c.save();c.translate(Math.round(a.x*TS),Math.round(a.y*TS));c.scale(e,e);drawBichoRaw(c,{k:a.k,x:0,y:0,dir:a.dir,pausa:a.pausa,fase:a.fase,age:t},t,true);c.restore()};
ROTULO_OBJ.clbicho=o=>`${BICHOS[o.b].nome}: morador da clareira`;ACAO_OBJ.clbicho=o=>fichaBicho(o.b);

/* ===== Caderno, livro do saber e lembretes ===== */
CADERNO.mapa16={n:'Clareiras',xp:0,txt:'Lugares que você ajudou a mata a tomar de volta.',itens:Object.entries(CLAR).map(([id,z])=>({id,n:z[1],ci:'',t:`${z[2]} Hoje tem sombra de novo.`,px:['coletas','r7c7'],dica:`fica em ${lugaresTxt([z[0]])}.`})).concat(Object.entries(EXO16).map(([k,E])=>({id:'exo_'+k,n:`${E.n} retirada`,ci:E.ci,t:E.t,px:['avulsos',k],dica:'uma planta de fora que tomou conta de algum lugar.'}))),
 pr:[[2,'R$ 150',()=>{G.din+=150}],[5,'pá de transplante: mudar árvore grande sai pela metade',()=>{G.tem.patransplante=1}],[12,'R$ 600 e +5 de legado',()=>{G.din+=600;ganhaLeg(5,'clareiras')}],[20,'R$ 1.200 e +8 de legado',()=>{G.din+=1200;ganhaLeg(8,'clareiras')}],[28,'o portal de galhos, enfeite para o viveiro, e +15 de legado',()=>{darEnfeite('portalgalhos');ganhaLeg(15,'todas as clareiras')}]]};
LOJA.deco.push(['portalgalhos','Portal de galhos floridos',0,1,'Prêmio por recuperar todas as clareiras.',2]);ITEM.portalgalhos={id:'portalgalhos',n:'Portal de galhos floridos',c:0,nv:1,t:'Prêmio das clareiras.',cat:'deco',unico:1};
{const dv0=drawDecoViv;drawDecoViv=function(c,id,X,Y){if(id!=='portalgalhos')return dv0(c,id,X,Y);const cx=X+8,gy=Y+15;R(c,'#5A3A1E',cx-9,gy-22,2,22);R(c,'#5A3A1E',cx+7,gy-22,2,22);for(let i=0;i<9;i++){const a=Math.PI*(i/8),x=Math.round(cx-Math.cos(a)*8),y=Math.round(gy-22-Math.sin(a)*8);R(c,'#4E8A3A',x-2,y-1,4,3);if(i%2)R(c,['#F2C230','#E86A8A','#FFFFFF'][i%3],x-1,y-1,2,2)}}}
SABER.clareira={cat:'prad',t:'Como uma clareira vira mata',pags:[`<p>Quando a mata some, o sol bate direto, a terra seca e endurece. Primeiro é preciso <b>sombra</b>: árvores que crescem depressa, as pioneiras, fazem o guarda-sol para as outras.</p><p>Depois vem a <b>variedade</b>. Uma espécie só é plantação; várias juntas é mata.</p>`,`<p><b>Poleiro</b> e <b>galharia</b> são técnicas de verdade. A ave pousa no poleiro e deixa cair as sementes que comeu. O monte de galhos dá abrigo a lagartos e insetos e segura a umidade.</p><p>Chama-se <b>nucleação</b>: criar ilhas de vida e deixar que elas se encontrem.</p>`]};
SABER.transplante={cat:'benef',t:'Mudar uma árvore de lugar',pags:[`<p>Dá para mudar árvore de lugar sem cortar. Cava-se em volta, a certa distância do tronco, para levar as raízes dentro de um <b>torrão</b> de terra.</p><p>Quanto maior a árvore, maior o torrão e o susto: ela perde raízes e murcha por um tempo. Água todo dia ajuda. Árvore muito grande é melhor deixar onde está.</p>`]};
SABER.invasoras={cat:'bicho',t:'Planta de fora que toma conta',pags:[`<p>Nem toda planta que veio de fora faz mal. Vira <b>invasora</b> quando se espalha sozinha e não deixa as nativas nascerem.</p><p>Jaqueira, leucena e nim são exemplos conhecidos. No quintal, com cuidado, tudo bem. Dentro da mata, são retiradas para as nativas voltarem.</p>`]};
if(typeof AMANHA_EXTRA!=='undefined')AMANHA_EXTRA.push(()=>{if(!G.arv)return null;const id=Object.keys(CLAR).filter(k=>!(G.clar[k]&&G.clar[k].ok)).map(k=>[k,clarInfo(k)]).filter(([,I])=>I.L.length>2).sort((a,b)=>b[1].cob-a[1].cob)[0];return id?{p:.9,k:'clareira',i:'♣',c:'#2E7A2A',t:`As árvores de “${CLAR[id[0]][1]}” estão crescendo: sombra em ${id[1].cob}%.`}:null});
