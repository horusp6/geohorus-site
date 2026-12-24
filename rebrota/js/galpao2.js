"use strict";
/* ---------- galpão de sementes, parte 2 (versão 1.6.0) ----------
   - Beneficiamento mais claro e educativo: cada método tem uma ficha com a ferramenta, o passo a passo e um
     mini-jogo próprio: DESPOLPA (esfregar na peneira com água), SECAGEM (lona ao sol, virar no ponto),
     QUEBRA (martelo nos frutos lenhosos) e DEBULHA (abrir as vagens com as mãos).
   - Equipamentos do galpão (Agropecuária): lona, martelo, mesa grande, kit de coleta, sílica, geladeira,
     prensa. Alguns ajudam a conservar as sementes (geladeira para recalcitrantes, sílica para ortodoxas).
   - Recipientes na semeadura: tubete, saquinho pequeno ou saquinho médio. Cada um muda o tipo de raiz,
     a velocidade, a água e o valor da muda. */
LOJA.galpao=[
 ['lona','Lona de secagem',120,1,'Lona limpa para espalhar frutos e sementes ao sol. A secagem fica mais fácil (faixa certa maior).'],
 ['martelo','Martelo de beneficiamento',45,1,'Para quebrar frutos lenhosos (jatobá, baru, cumaru). Sem ele a quebra rende menos.'],
 ['mesagrande','Mesa de beneficiamento grande',450,2,'O galpão passa a guardar 20 lotes de frutos e sementes (em vez de 10).'],
 ['kitcoleta','Kit de coleta de campo',380,3,'Podão telescópico, lona, sacos de papel e etiquetas: +15% de sementes em cada coleta.'],
 ['silica','Dessecador com sílica-gel',380,3,'Sementes ortodoxas e intermediárias secam no ponto certo e perdem viabilidade pela metade no galpão.'],
 ['geladeirasem','Geladeira de sementes',1300,4,'Guarda as sementes que não podem secar (recalcitrantes) a 10 °C e úmidas: perdem viabilidade 60% mais devagar.'],
 ['prensa','Prensa de quebra',650,4,'Quebra frutos lenhosos sem ferir as sementes: a quebra rende sempre o máximo.']];
for(const [id,n,c,nv,t] of LOJA.galpao)ITEM[id]={id,n,c,nv,t,cat:'galpao'};
Object.assign(FERR_ICO,{lona:c=>{R(c,'#3A78C8',6,14,36,22);R(c,'#5A98E8',6,14,36,4);for(let i=0;i<8;i++)R(c,'#C8A060',10+(i*9)%30,20+(i*5)%12,3,2)},martelo:c=>{R(c,'#7A4A22',22,14,4,28);R(c,'#5A5A5A',12,8,24,10);R(c,'#8A8A8A',12,8,24,3)},
 mesagrande:c=>{R(c,'#5A3414',6,18,36,6);R(c,'#8A6A3A',6,18,36,2);R(c,'#5A3414',8,24,3,16);R(c,'#5A3414',37,24,3,16);R(c,'#C8A060',12,14,8,4);R(c,'#E8402A',24,15,4,3)},
 kitcoleta:c=>{R(c,'#C8B890',10,12,28,26);R(c,'#8A6A3A',10,12,28,4);R(c,'#7A4A22',14,4,2,34);R(c,'#9A9A9A',12,2,6,4);R(c,'#F4EFE0',22,20,12,8);R(c,'#3A2412',24,22,8,1)},
 silica:c=>{R(c,'#C8E8F8',12,10,24,30);R(c,'#8AB8D8',12,10,24,3);for(let i=0;i<12;i++)R(c,i%3?'#3A78C8':'#F4EFE0',15+(i*7)%18,16+(i*5)%20,3,3)},
 geladeirasem:c=>{R(c,'#D8DDE0',12,4,24,40);R(c,'#F4F6F8',14,6,20,36);R(c,'#8A9098',31,18,2,8);R(c,'#3A78C8',16,8,16,3);R(c,'#3E8A44',18,26,12,6)},
 prensa:c=>{R(c,'#5A5A5A',10,36,28,6);R(c,'#5A5A5A',12,6,4,30);R(c,'#5A5A5A',32,6,4,30);R(c,'#7A7A7A',10,6,28,4);R(c,'#8A8A8A',18,14,12,8);R(c,'#C8A060',20,28,8,6)}});
// equipamentos à venda na Agropecuária (aba nova)
{const aa0=abrirAgropecuaria;abrirAgropecuaria=function(tab){aa0(tab);const sh=document.getElementById('sheet');if(sh.hidden)return;const row=sh.querySelector('.bb .row');if(!row||row.querySelector('[data-t=galpao]'))return;
 row.insertAdjacentHTML('beforeend',`<button data-fn="agtab" data-t="galpao" class="${agTab==='galpao'?'y':''}">Galpão</button>`);
 if(agTab==='galpao'){SHEETFN.aggalpao=ds=>{const it=ITEM[ds.id];if(G.nivel<it.nv||G.din<it.c||G.tem[it.id])return;gastar(it.c);G.tem[it.id]=1;sfx('compra');log(`Comprou: ${it.n}.`,'good');SCN.galpaoint.recalc();abrirAgropecuaria('galpao')};
  const bb=sh.querySelector('.bb');[...bb.children].slice(2).forEach(e=>e.remove());
  bb.insertAdjacentHTML('beforeend',`<p class="sm dim">Equipamentos para o galpão de sementes: beneficiamento, conservação e coleta.</p><div class="grid">${LOJA.galpao.map(([id,n,c,nv,t])=>`<div class="card"><canvas class="itc" width="48" height="48" data-it="${id}"></canvas><h3>${n}</h3><p class="sm">${t}</p><div><b class="px">${brl(c)}</b>${nv>1?` · nível ${nv}`:''}</div>${G.tem[id]?'<span class="tag g">Comprado</span>':`<button class="y" data-fn="aggalpao" data-id="${id}" ${G.nivel<nv||G.din<c?'disabled':''}>Comprar</button>`}</div>`).join('')}</div>`);paintIcons(bb)}}}
// efeitos: conservação, coleta e capacidade
{const dm0=dormir;dormir=function(){const orig={};for(const s in SP){const d=SP[s];if(d.decay)orig[s]=d.decay;const base=d.decay||DECAY[d.comp];let g=base.galpao;if(d.comp==='recalcitrante'&&tem('geladeirasem'))g*=.4;if(d.comp!=='recalcitrante'&&tem('silica'))g*=.5;if(g!==base.galpao)d.decay={galpao:g,camara:base.camara}}
 try{dm0()}finally{for(const s in SP){if(orig[s])SP[s].decay=orig[s];else delete SP[s].decay}}
 // recipientes: velocidade de crescimento
 for(const l of G.lotes){if(l.fase==='crescendo'&&l.rec&&REC[l.rec]&&REC[l.rec].vel!==1)l.prog+=(REC[l.rec].vel-1)/cDias(l.sp)}}}
{const sm0=sorteMult;sorteMult=function(){return sm0()*(tem('kitcoleta')?1.15:1)}}
const capGalpao=()=>10+(tem('mesagrande')?10:0);
descarregarMochila=function(){const f=frutosNaMochila();if(!f.length)return;const no=G.lotes.filter(l=>l.local==='galpao'&&(l.fase==='frutos'||l.fase==='sementes')).length,cab=Math.max(0,capGalpao()-no);
 const vai=f.slice(0,cab);vai.forEach(l=>l.local='galpao');if(vai.length)toast(`Você guardou ${vai.length===1?'os frutos':`frutos de ${vai.length} espécies`} da mochila no galpão.`,3500);
 if(vai.length<f.length)toast(`O galpão está cheio (${capGalpao()} lotes). Beneficie ou descarte lotes, ou compre a mesa grande.`,4500)};
// objetos do galpão por dentro
{const sc=SCN.galpaoint;sc.base.push({k:'eqgalpao',e:'mesagrande',x:8,y:5,w:4,h:1,act:1},{k:'eqgalpao',e:'geladeirasem',x:11,y:1,w:1,h:2,act:1},{k:'eqgalpao',e:'silica',x:2,y:5,w:1,h:1,act:1},{k:'eqgalpao',e:'prensa',x:4,y:5,w:1,h:1,act:1},{k:'eqgalpao',e:'lona',x:6,y:3,w:2,h:1,act:1,solid:false});
 const r0=sc.recalc;sc.recalc=()=>{r0();sc.objs=sc.objs.filter(o=>o.k!=='eqgalpao'||(G&&tem(o.e)));sc.solid.fill(0);sc.t.forEach((c,i)=>{if(c==='H'||c==='K')sc.solid[i]=1});for(const o of sc.objs)if(o.solid!==false)solidRect(sc,o)}}
DESENHO_OBJ.eqgalpao=(c,o)=>{const X=o.x*TS,Y=o.y*TS;
 if(o.e==='mesagrande'){R(c,'#5A3414',X,Y+2,64,12);R(c,'#8A6A3A',X,Y,64,4);R(c,'#C8A060',X+6,Y-3,10,4);R(c,'#3A78C8',X+24,Y-4,12,5);R(c,'#E8402A',X+44,Y-2,4,3);R(c,'#F4EFE0',X+52,Y-3,8,4)}
 else if(o.e==='geladeirasem'){R(c,'#D8DDE0',X,Y-4,16,36);R(c,'#F4F6F8',X+2,Y-2,12,32);R(c,'#8A9098',X+11,Y+12,2,6);R(c,'#3E8A44',X+4,Y+2,8,4);R(c,'#3E8A44',X+4,Y+18,8,4)}
 else if(o.e==='silica'){R(c,'#C8E8F8',X+2,Y+2,12,12);R(c,'#8AB8D8',X+2,Y+2,12,2);for(let i=0;i<6;i++)R(c,i%2?'#3A78C8':'#F4EFE0',X+4+(i*5)%9,Y+6+(i*3)%6,2,2)}
 else if(o.e==='prensa'){R(c,'#5A5A5A',X+2,Y+12,12,3);R(c,'#5A5A5A',X+3,Y-2,2,14);R(c,'#5A5A5A',X+11,Y-2,2,14);R(c,'#7A7A7A',X+2,Y-3,12,2);R(c,'#8A8A8A',X+5,Y+2,6,4)}
 else if(o.e==='lona'){R(c,'#3A78C8',X,Y+4,32,10);R(c,'#5A98E8',X,Y+4,32,2);for(let i=0;i<10;i++)R(c,'#C8A060',X+3+(i*7)%26,Y+7+(i*3)%6,2,2)}};
ROTULO_OBJ.eqgalpao=o=>ITEM[o.e].n;ACAO_OBJ.eqgalpao=o=>abrirInfo(ITEM[o.e].n,`<p>${ITEM[o.e].t}</p>`);

/* ===== beneficiamento: fichas dos métodos e mini-jogos ===== */
const METODO_BENEF={
 despolpa:{ferr:'Peneira e balde com água',passos:['Deixe os frutos de molho por algumas horas.','Esfregue na peneira, debaixo d\'água, até a polpa sair.','Lave as sementes limpas e deixe secar à sombra, sobre papel.'],para:'Frutos carnosos: pitanga, juçara, aroeira, ingá, araçá, umbu...',por:'A polpa tem açúcar e substâncias que inibem a germinação; úmida, fermenta e cria fungos.'},
 secagem:{ferr:'Lona de secagem',passos:['Espalhe os frutos na lona, em camada fina.','Deixe ao sol fraco ou à sombra ventilada, virando algumas vezes por dia.','Quando os frutos abrirem, bata e peneire para separar as sementes.'],para:'Frutos secos que se abrem sozinhos: ipê, angico, cedro, pau-brasil, embaúba...',por:'A secagem faz o fruto abrir e tira a umidade que estragaria a semente guardada. Nunca seque sementes recalcitrantes.'},
 quebra:{ferr:'Martelo (ou prensa)',passos:['Ponha o fruto sobre uma superfície firme.','Bata com o martelo nas bordas, sem acertar o meio, onde está a semente.','Separe as sementes dos pedaços de casca.'],para:'Frutos lenhosos que não se abrem: jatobá, baru, cumaru, sapucaia...',por:'A casca é dura demais para abrir à mão; ferir a semente mata o embrião.'},
 debulha:{ferr:'Só as mãos',passos:['Abra as vagens ou pinhas à mão.','Solte as sementes uma a uma.','Não lave nem seque demais: semeie ou guarde logo.'],para:'Vagens e pinhas que soltam a semente fácil: guapuruvu, araucária, copaíba, mulungu...',por:'Essas sementes já saem limpas; lavar ou secar demais só faria mal.'}};
function cardMetodo(k){const M=METODO_BENEF[k];return `<div class="card"><h3>${BENEF[k]} ${qb('benef:'+k)}</h3><p class="sm"><b>Ferramenta:</b> ${M.ferr}</p><ol class="sm fich">${M.passos.map(p=>`<li>${p}</li>`).join('')}</ol><p class="sm dim"><b>Para:</b> ${M.para}</p></div>`}
escolherMetodo=function(l){const d=SP[l.sp];
 SHEETFN.met=ds=>{fecharSheet();const met=ds.m;
  const fim=hits=>{if(!cansa(8))return;let f=d.benef[met]??.4;if(d.comp==='recalcitrante'&&met==='secagem')f=.15;
   let eff=Math.min(1,.65+.35*hits+(tem('peneira')&&met==='despolpa'?.1:0));if(met==='quebra'){if(tem('prensa'))eff=1;else if(!tem('martelo'))eff=Math.min(eff,.6)}
   l.viab*=f;l.qtd=Math.max(1,Math.round(l.qtd*eff));l.fase='sementes';l.inicio=G.dia;G.q.benef=1;ganhaXP(f>=1?8:3);
   if(f>=1){log(`${d.nome}: ${BENEF[met].toLowerCase()} foi o método certo.`,'good');toast(`Método certo! ${pct(hits)} de aproveitamento: ${fmt(l.qtd)} sementes limpas.`,4000)}
   else{log(`${d.nome}: ${BENEF[met].toLowerCase()} não é o ideal. Viabilidade caiu ${pct(1-f)}.`,'bad');toast(`Método inadequado para ${d.nome}: perdeu ${pct(1-f)} da viabilidade. Veja a ficha da espécie (?) para o método certo.`,5000)}};
  if(met==='despolpa')mgDespolpa(l.sp,fim);else if(met==='secagem')mgSecagem(l.sp,fim);else if(met==='quebra')mgQuebra(l.sp,fim);else mgDebulha(l.sp,fim)};
 sheet(`Beneficiar ${d.nome}`,`<div class="infohead">${ico('fruto',l.sp)}<div><p><b>Fruto:</b> ${d.fruto}.</p><p class="sm dim">Olhe o fruto e escolha o método. Cada método tem sua ferramenta e seu passo a passo. Na dúvida, abra a ficha da espécie pelo ? e veja "Beneficiamento".</p></div></div>
 <div class="grid">${Object.keys(METODO_BENEF).map(k=>cardMetodo(k).replace('</div>',`<button class="y" data-fn="met" data-m="${k}">Usar ${BENEF[k].toLowerCase().split(' ')[0]}</button></div>`)).join('')}</div>`);paintIcons(document.getElementById('sheet'))};
// despolpa: esfregar na peneira (arrastar para um lado e para o outro)
function mgDespolpa(sp,cb){const d=SP[sp];
 runMG({titulo:'Despolpa na peneira',info:'benef:despolpa',instr:'Arraste o dedo (ou use as setas) para a esquerda e para a direita, esfregando os frutos na peneira debaixo d\'água. 14 esfregadas limpam tudo.',dur:12,holdCanvas:true,
  init:()=>({n:0,last:null,mx:80,polpa:1,gotas:[]}),
  update:(s,dt)=>{let x=s.px!=null&&s.hold?s.px:null;if(s.kx){s.mx=clamp(s.mx+s.kx*120*dt,20,140);x=s.mx}if(x!=null){if(s.last!=null){const dir=Math.sign(x-s.last);if(dir&&dir!==s.dir&&Math.abs(x-s.last)>1){if(s.dir)s.n++;s.dir=dir}}s.last=x;s.mx=x}else s.last=null;
   s.polpa=Math.max(0,1-s.n/14);if(s.n>=14&&!s.done)setTimeout(()=>s.done=true,300);s.gotas=s.gotas.filter(g=>(g.y+=60*dt)<110);if(x!=null&&Math.random()<.5)s.gotas.push({x:x+rnd(-12,12),y:70})},
  draw:(x,s)=>{R(x,'#3A6A9A',0,0,160,110);R(x,'#5A8AC8',0,70,160,40);R(x,'#C8C8C8',20,40,120,34);for(let i=22;i<140;i+=4)for(let j=42;j<74;j+=4)R(x,'#8A8A8A',i,j,1,1);
   for(let k=0;k<10;k++){const fx=35+(k*11)%90+Math.round(Math.sin(k)*3),fy=46+(k*7)%20;if(s.polpa>k/10)drawFruto(x,fx,fy,sp,d.fr);else{R(x,SEMCOR[sp],fx,fy,2,2)}}
   R(x,'#F0C8A0',s.mx-6,30,12,10);R(x,'#F0C8A0',s.mx-4,38,8,6);for(const g of s.gotas)R(x,'rgba(200,230,255,.8)',g.x|0,g.y|0,1,2);
   txt(x,`${Math.min(14,s.n)}/14 esfregadas`,80,100,'#F4EFD6')},
  result:s=>({txt:`${Math.min(14,s.n)} esfregadas: ${pct(Math.min(1,s.n/14))} da polpa saiu.`,val:Math.min(1,s.n/14)})},cb)}
// secagem: a lona ao sol; virar quando a umidade entra na faixa
function mgSecagem(sp,cb){const d=SP[sp],larg=tem('lona')?.26:.16;
 runMG({titulo:'Secagem na lona',info:'benef:secagem',instr:`Os frutos secam ao sol. Toque em "Virar" quando o marcador de umidade estiver na faixa verde. 4 viradas. ${tem('lona')?'Com a lona, a faixa é maior.':''}`,btn:'Virar os frutos',
  init:()=>({c:0,v:1,z:rnd(.3,.6),hits:0,tries:0,flash:0,last:''}),
  update:(s,dt)=>{s.c+=s.v*dt*(.8+s.tries*.15);if(s.c>1){s.c=1;s.v=-1}if(s.c<0){s.c=0;s.v=1}s.flash=Math.max(0,s.flash-dt)},
  press:s=>{if(s.done)return;const ok=s.c>=s.z&&s.c<=s.z+larg;s.hits+=ok?1:0;s.tries++;s.last=ok?'NO PONTO!':s.c<s.z?'AINDA ÚMIDO':'SECOU DEMAIS';s.flash=.5;s.z=rnd(.15,.7);if(s.tries>=4)setTimeout(()=>s.done=true,300)},
  tap:s=>MG.cfg.press(s),
  draw:(x,s)=>{R(x,'#8FD0F0',0,0,160,110);R(x,'#F2C230',130,12,16,16);R(x,'#FFE680',133,15,10,10);R(x,'#5A8A3A',0,80,160,30);R(x,'#3A78C8',16,56,128,24);R(x,'#5A98E8',16,56,128,3);
   for(let k=0;k<16;k++){const fx=24+(k*8)%116,fy=62+(k*5)%12;if(s.tries%2===0)drawFruto(x,fx,fy,sp,d.fr);else R(x,k%2?SEMCOR[sp]:tom(d.fr,.8),fx,fy,2,2)}
   R(x,'#0D1A12',10,36,140,10);R(x,'#6CC24A',10+s.z*140,36,larg*140,10);R(x,'#F2C230',10+s.c*140-1,33,3,16);txt(x,'seco',20,30,'#F4EFE0','left');txt(x,'úmido',140,30,'#F4EFE0','right');
   txt(x,`${s.hits}/4 viradas no ponto`,80,100);if(s.flash>0)txt(x,s.last,80,20,s.last==='NO PONTO!'?'#6CC24A':'#E25B45')},
  result:s=>({txt:`${s.hits} de 4 viradas no ponto.`,val:s.hits/4})},cb)}
// quebra: martelo segue o dedo; bater quando o fruto passa embaixo
function mgQuebra(sp,cb){const d=SP[sp];
 runMG({titulo:'Quebra com martelo',info:'benef:quebra',instr:'Arraste (ou setas) para levar o martelo até o fruto que passa e toque em "Bater" com ele em cima. Bater fora do fruto, ou no meio, fere as sementes.',btn:'Bater!',dur:14,
  init:()=>({mx:80,fr:[],hits:0,tries:0,sp:0,flash:0,last:''}),
  update:(s,dt)=>{if(s.px!=null)s.mx+=clamp(s.px-s.mx,-200*dt,200*dt);s.mx=clamp(s.mx+s.kx*140*dt,12,148);s.sp-=dt;if(s.sp<=0&&s.fr.length<3){s.sp=1.4;s.fr.push({x:-10,y:72,vx:rnd(28,42)})}for(const f of s.fr)f.x+=f.vx*dt;s.fr=s.fr.filter(f=>f.x<170&&!f.q);s.flash=Math.max(0,s.flash-dt);if(s.hits>=6)s.done=true},
  press:s=>{if(s.done)return;s.tries++;const f=s.fr.find(f=>Math.abs(f.x-s.mx)<9);if(f){f.q=1;s.hits++;s.last='QUEBROU!';if(typeof sfx==='function')sfx('capina')}else s.last='ERROU';s.flash=.4},
  tap:s=>MG.cfg.press(s),
  draw:(x,s)=>{R(x,'#5A4A3A',0,0,160,110);R(x,'#8A6A4A',0,78,160,32);R(x,'#6A4A2A',0,78,160,3);for(const f of s.fr){x.save();x.translate(f.x,f.y);x.scale(2,2);drawFruto(x,0,0,sp,d.fr);x.restore()}
   const up=s.flash>.25?-10:0;R(x,'#7A4A22',s.mx-1,34+up,3,30);R(x,'#5A5A5A',s.mx-9,30+up,18,10);R(x,'#8A8A8A',s.mx-9,30+up,18,3);
   txt(x,`${s.hits}/6 frutos quebrados`,80,100);if(s.flash>0)txt(x,s.last,80,18,s.last==='ERROU'?'#E25B45':'#6CC24A')},
  result:s=>({txt:`${s.hits} frutos quebrados em ${s.tries} batidas.`,val:Math.min(1,s.hits/6)*(s.tries>s.hits+3?.85:1)})},cb)}
// debulha: tocar em cada vagem para abrir
function mgDebulha(sp,cb){const d=SP[sp];
 runMG({titulo:'Debulha à mão',info:'benef:debulha',instr:'Toque em cada vagem (ou pinha) para abrir e soltar as sementes. Sem lavar, sem secar demais.',dur:9,
  init:()=>({v:Array.from({length:8},(_,i)=>({x:22+(i%4)*36,y:30+Math.floor(i/4)*40,ab:0}))}),
  tap:(s,px,py)=>{const v=s.v.find(v=>!v.ab&&Math.abs(px-v.x)<16&&Math.abs(py-v.y)<16);if(v){v.ab=1;if(typeof sfx==='function')sfx('pop');if(s.v.every(v=>v.ab))setTimeout(()=>s.done=true,300)}},
  draw:(x,s)=>{R(x,'#6A5A3A',0,0,160,110);R(x,'#8A7A5A',6,6,148,98);for(const v of s.v){if(!v.ab){R(x,'#7A5A2A',v.x-14,v.y-5,28,10);R(x,'#9A7A3A',v.x-14,v.y-5,28,3);R(x,'#5A3A1A',v.x-14,v.y+3,28,2)}else{R(x,'#9A7A3A',v.x-14,v.y-8,28,5);R(x,'#9A7A3A',v.x-14,v.y+4,28,5);for(let k=0;k<4;k++)R(x,SEMCOR[sp],v.x-10+k*6,v.y-2,4,4)}}
   txt(x,`${s.v.filter(v=>v.ab).length}/8 abertas`,80,104,'#F4EFE0')},
  result:s=>{const n=s.v.filter(v=>v.ab).length;return{txt:`${n} de 8 vagens abertas.`,val:n/8}}},cb)}

/* ===== recipientes: tubete e saquinhos ===== */
const REC={tubete:{n:'Tubete (55 ml)',c:.3,vel:1.1,prec:1,agua:1.15,t:'Pouco substrato, raiz pivotante bem direcionada, muda pequena e leve. Cresce um pouco mais rápido, mas seca mais rápido também.'},
 saqpeq:{n:'Saquinho pequeno (0,5 L)',c:.6,vel:1,prec:1.15,agua:1,t:'Mais substrato: raízes mais ramificadas e muda mais robusta, que vale 15% a mais.'},
 saqmed:{n:'Saquinho médio (2 L)',c:1.2,vel:.85,prec:1.4,agua:.85,t:'Muda grande, com torrão firme: vale 40% a mais e aguenta melhor o plantio. Demora mais e, se ficar tempo demais, a raiz enovela.'}};
{const ms0=menuSemear;menuSemear=function(o,s){ms0(o,s);const sh=document.getElementById('sheet');if(sh.hidden||o.a!=='bancada')return;G.recSel=G.recSel||'tubete';
 SHEETFN.rec=ds=>{G.recSel=ds.r;menuSemear(o,s)};
 const bb=sh.querySelector('.bb');bb.insertAdjacentHTML('afterbegin',`<h3>Recipiente</h3><div class="row">${Object.entries(REC).map(([k,r])=>`<button data-fn="rec" data-r="${k}" class="${G.recSel===k?'y':''}">${r.n} · ${brl(r.c)}</button>`).join('')}</div><p class="sm dim">${REC[G.recSel].t}</p>`)}}
{const se0=semear;semear=function(o,s,l,f){se0(o,s,l,f);if(o.a!=='bancada')return;const rec=G.recSel||'tubete';const nl=lote(s.lote);if(!nl)return;nl.rec=rec;const extra=(REC[rec].c-.3)*nl.qtd;if(extra>0)gastar(extra)}}
{const vb0=venderBalcao;venderBalcao=function(id){const l=lote(+id);const mult=l&&l.rec&&REC[l.rec]?REC[l.rec].prec:1;if(!l||mult===1)return vb0(id);const n=Math.min(l.qtd,cotaDe(l)),v=n*precoBalcao(l)*(mult-1),d0=G.din;vb0(id);if(G.din>d0){G.din+=v;G.stats.receita+=v}}}
{const il0=infoLote;infoLote=function(l){const h=il0(l);if(!l.rec||!REC[l.rec])return h;return h.replace(/<\/div>\s*$/,`<span class="tag">${REC[l.rec].n.split(' (')[0]}</span></div>`)}}
// água: tubete seca mais rápido, saquinho médio menos (ajuste depois da noite)
{const dm1=dormir;dormir=function(){dm1();for(const a in G.slots)for(const s of G.slots[a]){const l=s.lote!=null&&lote(s.lote);if(l&&l.rec&&REC[l.rec]&&REC[l.rec].agua!==1)s.agua=Math.max(0,s.agua-28*(REC[l.rec].agua-1))}}}
