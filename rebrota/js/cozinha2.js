"use strict";
/* ---------- cozinha de verdade (1.16.0) ----------
   Pedido do Paulo (27/12/2026): a cozinha estava fraca. Agora:
   - Caprichar: três gestos no tempo certo (picar, mexer, tirar do fogo). Três acertos rendem uma porção a mais. "Rápido" faz do jeito antigo.
   - 20 pratos novos, quase todos com o que se acha pelo caminho. Achou o ingrediente, aprendeu a receita.
   - Vontade do dia: todo dia um vizinho está com vontade de um prato que você já sabe fazer. Levar rende dinheiro e amizade.
   - Os pratos têm página no Caderno, com prêmios. Nada com álcool. */
const PRATO16={// id:[nome, eq, nível, ingredientes, energia, atributos, texto, peça, como aprende ('base', número = nível, 'col_x' = achado)]
 sururu:['Caldinho de sururu','lenha',2,{col_sururu:3,coco:1,tomate:1},38,{fome:32,alegria:10},'Sururu no leite de coco, com coentro. Cheiro de beira de lagoa em Maceió.','r6c4','col_sururu'],
 peixefrito:['Peixe frito com limão','lenha',1,{peixecru:1,farinha:1},34,{fome:34,alegria:3},'Passado na farinha e frito até a pele estalar.','r6c5','base'],
 peixefolha:['Peixe na folha de bananeira','lenha',2,{peixecru:1,'col_taioba|cebola':1},40,{fome:38,descanso:4},'A folha segura o caldo e dá perfume. Jeito antigo e muito bom de assar peixe.','r6c6',2],
 moquecacaju:['Moqueca de caju','cozinha',3,{f_caju:2,coco:1,tomate:1,cebola:1},44,{fome:38,alegria:12},'O caju faz o papel do peixe. Ninguém sente falta.','r6c7',3],
 umbuzada:['Umbuzada','lenha',1,{f_umbu:2,leite:1,acucar:1},28,{fome:18,alegria:8,sede:10},'Umbu cozido com leite. No sertão, é janta em dia de calor.','r6c8',2],
 cuscuzovo:['Cuscuz com ovo','lenha',1,{fuba:1,ovo:1},36,{fome:36,alegria:3},'Amarelinho, fofo, com o ovo por cima. Resolve qualquer manhã.','r7c1','base'],
 beijucoco:['Beiju de coco','gas',2,{goma:1,'coco|col_cocoseco':1},24,{fome:20,alegria:7},'A goma vira renda na frigideira. Herança indígena de todo dia.','r7c2',2],
 bolomacaxeira:['Bolo de macaxeira','forno',3,{'mandiocafresca|r_mandioca':2,'coco|col_cocoseco':1,acucar:1,ovo:1},34,{fome:28,alegria:11},'Molhadinho por dentro, casquinha por cima.','r7c3',3],
 taioba:['Taioba refogada','lenha',1,{col_taioba:2,cebola:1},24,{fome:20,descanso:6},'Como couve, só que mais macia. Sempre bem cozida: crua, ela pinica a garganta.','r7c4','col_taioba'],
 saladabeldroega:['Salada de beldroega','nada',1,{col_beldroega:2,tomate:1},16,{fome:12,sede:12},'O matinho do canteiro vira salada crocante e azedinha.','r7c5','col_beldroega'],
 geleiamandacaru:['Geleia de mandacaru','gas',2,{col_mandacaru:2,acucar:1},22,{alegria:11,fome:8},'Cor de rosa e cheia de pontinhos pretos.','r7c6','col_mandacaru'],
 chamacela:['Chá de macela','lenha',1,{col_macela:1},8,{sede:18,descanso:12},'Amarguinho e cheiroso, para o fim da tarde.','r7c7','col_macela'],
 vitaminabocaiuva:['Vitamina de bocaiuva','liq',1,{col_bocaiuva:3,leite:1},28,{fome:18,sede:16,alegria:6},'Gosto de coco com caramelo. No Pantanal, até o sorvete é de bocaiuva.','r7c8','col_bocaiuva'],
 farofacastanha:['Farofa de castanha','cozinha',2,{col_castanha:1,farinha:1,manteiga:1},34,{fome:30,alegria:7},'Castanha-do-pará picada e farinha torrada na manteiga.','r8c1','col_castanha'],
 arrozpequi:['Arroz com pequi','cozinha',3,{arroz:1,f_pequi:2,cebola:1},46,{fome:44,alegria:8},'Roer com cuidado: dentro do pequi há espinhos! O cheiro avisa a vizinhança.','r8c2',3],
 quebraqueixo:['Quebra-queixo','lenha',2,{'col_cocoseco|coco':1,acucar:2},18,{alegria:12},'Coco e açúcar queimado, puxa-puxa. O nome é um aviso.','r8c3','col_cocoseco'],
 queijomelado:['Queijo coalho com melado','lenha',1,{queijo:1,rapadura:1},26,{fome:18,alegria:9},'Tostado por fora, com rapadura derretida escorrendo.','r8c4',2],
 caldeirada:['Caldeirada da maré','cozinha',4,{peixecru:2,col_sururu:2,'coco':1,tomate:1,cebola:1},66,{fome:64,alegria:14},'Peixe, sururu e ovo cozido na mesma panela. Prato de chamar visita.','r8c5',4],
 paotucuma:['Pão com tucumã e queijo','nada',1,{pao:1,col_tucuma:2,queijo:1},26,{fome:24,alegria:7},'Em Manaus é o café da manhã de muita gente. Lá se chama x-caboquinho.',null,'col_tucuma'],
 sucobutia:['Suco de butiá','liq',1,{col_butia:3,acucar:1},18,{sede:30,alegria:7},'Laranja, azedo e gelado, para o calor do sul.',null,'col_butia']};
for(const id in PRATO16){const [n,eq,sk,ing,en,atrs,t,rc,ap]=PRATO16[id];COZ[id]={n,eq,sk,ing,en,atr:atrs,t};if(ap==='base')COZ[id].base=1;else if(typeof ap==='number')COZ[id].lvl=ap;BOLSA['c_'+id]={n,pilha:5,c:0,venda:Math.round(en*.6),t:`${t} +${en} de energia.`,en,atr:atrs,coz:id};if(rc)BOLSA['c_'+id].px=['bichinhos',rc]}
// achou o ingrediente: a receita vem junto
const APRENDE16=Object.fromEntries(Object.entries(PRATO16).filter(([,P])=>String(P[8]).startsWith('col_')).map(([id,P])=>[P[8],id]));
{const g0=ganhaAchado;ganhaAchado=function(k,...r){const v=g0(k,...r),id=APRENDE16['col_'+k];if(id&&!sabeReceita(id))setTimeout(()=>aprenderReceita(id),1800);return v}}
{const g0=garantirExtra;garantirExtra=function(){g0();if(G.coz)for(const k in APRENDE16)if(G.cad&&G.cad.v['chao:'+k.slice(4)]&&!G.coz.sabe[APRENDE16[k]])G.coz.sabe[APRENDE16[k]]=G.dia+1}}

/* ===== caprichar: três gestos no tempo ===== */
const GESTOS={nada:['Cortar','Juntar','Arrumar no prato'],lenha:['Picar','Mexer','Tirar do fogo'],cozinha:['Picar','Refogar','Tirar do fogo'],gas:['Medir','Mexer','Tirar no ponto'],gel:['Cortar','Juntar','Gelar'],liq:['Cortar','Bater','Servir'],forno:['Bater a massa','Untar a forma','Tirar do forno']};
// folha "pratos" (8×8): os pratos da cozinha antiga, as comidas de festa e os ingredientes ganham desenho próprio
'cafecoado paomanteiga paoqueijo2 romeujulieta ovofarofa arrozfeijao mandiocamanteiga milhocozido cuscuz saladafrutas aguaFresca angu caldofeijao pirao tapioca farofabanana pacocacarne cocada pedemoleque pacocadoce canjica arrozdoce brigadeiro paodequeijo bolofuba bolomilho pamonha baiao tropeiro galinhada carnesol escondidinho moqueca vatapa acarajesimples frangoassado paocaseiro vitamina sucofrutas acaitigela docefruta almocoroca tacaca doceleite curau chimarrao paotucuma sucobutia'.split(' ').forEach((id,i)=>{if(BOLSA['c_'+id])BOLSA['c_'+id].px=['pratos',`r${(i>>3)+1}c${i%8+1}`]});
Object.entries({c_cogumelos:'r3c1',c_bolomel:'r4c2',c_chamel:'r1c1',x_munguza:'r7c1',x_caldopeixe:'r7c2',x_carreteiro:'r7c3',coco:'r7c4',leite:'r7c5',queijo:'r7c6',manteiga:'r7c7',farinha:'r7c8',ovo:'r8c1',tomate:'r8c2',cebola:'r8c3',arroz:'r8c4',feijao:'r8c5',linguica:'r8c6',mandiocafresca:'r8c7',bananap:'r8c8'}).forEach(([id,rc])=>{if(BOLSA[id])BOLSA[id].px=['pratos',rc]});
Object.entries({x_beiju:'r7c2',x_macaxeira:'r7c3',x_sururu:'r6c4',x_quebraqueixo:'r8c3',x_umbuzada:'r6c8',x_tainha:'r6c6'}).forEach(([id,rc])=>{if(BOLSA[id])BOLSA[id].px=['bichinhos',rc]});
let pratoPeca={};
function pecaPrato(id){const B=BOLSA['c_'+id];if(B&&B.px&&TSF[B.px[0]]&&TSF[B.px[0]][B.px[1]])return TSF[B.px[0]][B.px[1]];if(pratoPeca[id])return pratoPeca[id];const cv=document.createElement('canvas');cv.width=cv.height=14;cv.dataset.bi='c_'+id;pintaBolsa(cv);const q=document.createElement('canvas');q.width=q.height=32;const x=q.getContext('2d');x.imageSmoothingEnabled=false;x.drawImage(cv,2,2,28*cv.width/14,28*cv.height/14);return pratoPeca[id]=q}
function icIng(k){const id=k.startsWith('fruta:')?(chavesFruta()[0]||'f_pitanga'):k.startsWith('roca:')?'r_milho':k.split('|').find(x=>G.bolsa[x]>0)||k.split('|')[0],cv=document.createElement('canvas');cv.width=cv.height=14;cv.dataset.bi=id;try{pintaBolsa(cv)}catch(e){}return cv}
function prepararPrato(id){const R=COZ[id];if(!podeCozinhar(id))return toast('Faltam ingredientes, equipamento ou prática.');if(id==='aguaFresca'||id==='chimarrao')return cozinhar(id);
 const gs=GESTOS[R.eq]||GESTOS.lenha,ics=Object.keys(R.ing).map(icIng),fogo=['lenha','gas','cozinha','forno'].includes(R.eq);let et=0,ok=0,m=0,dir=1,vel=1.05,alvo=.62,larg=.2,flash=0,certo=false,fim=0,pula=[],ult=performance.now();fecharSheet();
 const novo=()=>{alvo=.28+Math.random()*.5;larg=Math.max(.15,.23-et*.025);vel=.85+et*.22+R.sk*.05;m=0;dir=1};novo();
 const bate=()=>{if(fim||performance.now()-flash<420)return;certo=Math.abs(m-alvo)<=larg/2;flash=performance.now();if(certo)ok++;sfx(certo?'pop':'erro');pula=ics.map((_,i)=>({t:flash+i*60}));et++;if(et>=3){fim=performance.now();setTimeout(fecha,1500)}else setTimeout(novo,400)};
 const fecha=()=>{if(!FP)return;fecharFP();const antes=G.bolsa['c_'+id]||0;cozinhar(id);if(ok===3&&(G.bolsa['c_'+id]||0)>antes&&guardarItem('c_'+id))toast(`${R.n} no capricho! Rendeu duas porções.`,3200);G.coz.cap=(G.coz.cap||0)+(ok===3?1:0)};
 abrirFP(R.n,(c,t)=>{const now=performance.now(),dt=Math.min(.05,(now-ult)/1000);ult=now;if(!fim&&now-flash>400){m+=dir*vel*dt;if(m>1){m=1;dir=-1}if(m<0){m=0;dir=1}}
  // parede de azulejo, prateleira e bancada
  R2(c,'#E9DFC4',0,0,320,120);for(let y=0;y<120;y+=20)for(let x=(y/20%2)*10-10;x<320;x+=20){R2(c,'#DCCFAE',x,y,19,1);R2(c,'#DCCFAE',x,y,1,19);if((x+y*3)%80===0){R2(c,'#6A9AC0',x+7,y+7,6,6);R2(c,'#E9DFC4',x+9,y+9,2,2)}}
  R2(c,'#6A4226',18,34,88,5);R2(c,'#8A5A34',18,34,88,2);for(let i=0;i<5;i++){R2(c,['#C8602A','#4E8A3A','#E0B040','#8A4A6A','#6A9AC0'][i],24+i*16,20,10,14);R2(c,'#F4EFE0',26+i*16,25,6,4)}
  R2(c,'#8A5A34',0,120,320,80);R2(c,'#B07A48',0,120,320,6);for(let x=0;x<320;x+=40)R2(c,'#7A4C2A',x,126,1,74);
  const cx=160,mex=et===1&&!fim?Math.sin(t*9)*8:0;
  if(R.eq==='forno'){R2(c,'#A8623A',104,52,112,72);blob(c,160,54,56,26,'#B87248');R2(c,'#2A1A10',130,74,60,40);if(fogo)for(let i=0;i<7;i++){const h=6+Math.abs(Math.sin(t*6+i))*10;R2(c,i%2?'#F2A030':'#E8602A',134+i*8,114-h,6,h)}}
  else if(R.eq==='liq'){R2(c,'#B8C4C8',140,96,40,24);R2(c,'#CFE8F0',138,50,44,48);R2(c,'#E8B848',141,66+(et===1?Math.sin(t*30)*2:0),38,31);R2(c,'#3A3A40',138,46,44,5)}
  else if(R.eq==='nada'||R.eq==='gel'){R2(c,'#C89858',100,96,120,26);R2(c,'#E0B878',100,96,120,4)}
  else{R2(c,'#4A3A34',96,104,128,18);if(fogo)for(let i=0;i<8;i++){const h=5+Math.abs(Math.sin(t*7+i*1.7))*8;R2(c,i%2?'#F2A030':'#E8602A',118+i*11,106-h,7,h)}R2(c,'#3A3032',112,60,96,42);R2(c,'#5A4A4C',112,60,96,5);R2(c,'#241C1E',104,66,8,8);R2(c,'#241C1E',208,66,8,8);R2(c,'#C8703A',118,58,84,4);R2(c,'#8A5A34',cx+mex+14,18,5,44)}
  // ingredientes pulam para dentro
  c.imageSmoothingEnabled=false;ics.forEach((ic,i)=>{const bx=30+i*34,by=138,p=et>0||fim?1:0;if(!p){R2(c,'#F4EFE0',bx-3,by-3,34,34);R2(c,'#D8C8A0',bx-3,by+29,34,2);c.drawImage(ic,bx,by,28,28)}else{const k=(now-flash)/500;if(et===1&&k<1&&pula[i]){const u=Math.max(0,k);c.drawImage(ic,bx+(150-bx)*u,by+(60-by)*u-Math.sin(u*3.14)*50,28,28)}}});
  if(fogo||R.eq==='liq')for(let i=0;i<4;i++){const u=(t*.4+i*.25)%1;c.globalAlpha=.5*(1-u);blob(c,146+i*11+Math.sin(t*2+i)*4,56-u*44,5+u*4,3+u*3,'#FFFFFF')}c.globalAlpha=1;
  if(fim){const u=Math.min(1,(now-fim)/350),g=pecaPrato(id),s=96*u;blob(c,160,150,60*u,16*u,'rgba(255,244,200,.8)');c.drawImage(g,160-s/2,150-s*.8,s,s);if(ok===3)for(let i=0;i<8;i++){const a=i/8*6.28+t*2;R2(c,'#FFF4B0',160+Math.cos(a)*70,112+Math.sin(a)*40,4,4)}}
  else{R2(c,'#3A2412',58,172,204,18);R2(c,'#E8D8B0',60,174,200,14);R2(c,'#7AC24A',60+(alvo-larg/2)*200,174,larg*200,14);R2(c,'#B8E88A',60+(alvo-larg/2)*200,174,larg*200,4);R2(c,'#C8302A',60+m*200-2,170,4,22);if(now-flash<400){c.font='16px Silkscreen, monospace';c.textAlign='center';c.fillStyle=certo?'#2E7A2A':'#A83A2A';c.fillText(certo?'BOM!':'QUASE',160,166)}}
  for(let i=0;i<3;i++)R2(c,i<et?(i<ok?'#7AC24A':'#C8A888'):'#6A4A30',276+i*13,8,10,10)},[['agora',gs[0]]],bate);
 FP.acao=k=>{if(k==='agora')bate()};const inf=()=>{const e=document.getElementById('fpinfo'),b=document.querySelector('#fp [data-fp=agora]');if(!e)return;e.innerHTML=fim?(ok===3?'<b>No capricho!</b> Rendeu mais uma porção.':ok?'Ficou gostoso.':'Meio torto, mas dá para comer.'):`Toque em <b>${gs[et]}</b> quando a marca passar no verde. Três acertos rendem mais uma porção.`;if(b){b.textContent=gs[Math.min(2,et)];b.classList.add('y');b.style.minWidth='160px'}setTimeout(inf,120)};inf();
 const tecla=e=>{if(!document.getElementById('fpc'))return removeEventListener('keydown',tecla,true);if([' ','Enter','e'].includes(e.key)){e.preventDefault();e.stopPropagation();if(!e.repeat)bate()}};addEventListener('keydown',tecla,true)}
const R2=(c,k,x,y,w,h)=>{c.fillStyle=k;c.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h))};
{const a0=abrirCozinha;abrirCozinha=function(){const r=a0();SHEETFN.coz=ds=>prepararPrato(ds.id);SHEETFN.cozJa=ds=>cozinhar(ds.id);const sh=document.getElementById('sheet');sh.querySelectorAll('[data-fn=coz]').forEach(b=>{if(['aguaFresca','chimarrao'].includes(b.dataset.id))return;b.textContent='Caprichar';b.insertAdjacentHTML('afterend',`<button data-fn="cozJa" data-id="${b.dataset.id}" ${b.disabled?'disabled':''}>Rápido</button>`)});
  const V=vontadeHoje();if(V){const t=sh.querySelector('.bb');t&&t.insertAdjacentHTML('afterbegin',`<p class="aviso" style="border-color:#B8742E;background:#FFF4D6;color:#4A2A10"><b>Vontade do dia:</b> ${amzNome(V.id)} está com vontade de <b>${COZ[V.r].n.toLowerCase()}</b>. Leve um e ganhe ${brl(V.v)}.</p>`)}
  sh.querySelectorAll('canvas.bic').forEach(pintaBolsa);return r}}
// avental da avó: cozinhar não cansa
{const c0=cozinhar;cozinhar=function(id){const e=G.energia,r=c0(id);if(tem('avental')&&G.energia<e){G.energia=e;hud()}return r}}
ITEM.avental={id:'avental',n:'Avental da avó',c:0,nv:1,t:'Prêmio do caderno: cozinhar não cansa.',cat:'ferr'};

/* ===== vontade do dia ===== */
function vontadeHoje(){if(!G||!G.coz||G.coz.von===G.dia||typeof AMIGO==='undefined'||G.dia<2)return null;const r=mulberry(G.dia*977+13),ids=Object.keys(AMIGO).filter(id=>amz(id).c>-9),rs=Object.keys(COZ).filter(k=>sabeReceita(k)&&temEquip(COZ[k].eq)&&cozNivel()>=COZ[k].sk&&!['aguaFresca','chimarrao','almocoroca'].includes(k));if(!ids.length||!rs.length)return null;const id=ids[Math.floor(r()*ids.length)],k=rs[Math.floor(r()*rs.length)];return {id,r:k,v:Math.round((12+COZ[k].en*1.1)/5)*5}}
{const c0=conversar;conversar=function(id){const V=vontadeHoje();if(!V||V.id!==id||!(G.bolsa['c_'+V.r]>0))return c0(id);const n=COZ[V.r].n.toLowerCase();
 falar(id,[{t:`Espera... esse cheiro é de ${n}? Acordei hoje pensando nisso!`,e:'surpresa'}],[{t:'É seu. Fiz agora!',cls:'y',f:()=>{G.bolsa['c_'+V.r]--;G.coz.von=G.dia;G.din+=V.v;amzGanha(id,20);G.est.vontades=(G.est.vontades||0)+1;sfx('brilho');falar(id,[{t:pick(['Hum... Ficou igual ao de casa. Toma, é justo pagar o trabalho.','Olha, eu fechava os olhos e comia três. Obrigado, viu?','Você cozinha com calma. Dá para sentir.']),e:'feliz'}],null,{coracoes:amzCor(id)})}},{t:'Hoje não',f:()=>{falaFecha();setTimeout(()=>c0(id),60)}}],{coracoes:amzCor(id)})}}

/* ===== os pratos no Caderno ===== */
{const px0=pintaPx;pintaPx=function(root){(root||document).querySelectorAll('canvas.pxi').forEach(cn=>{const [f,id]=cn.dataset.px.split(':');if(f==='prato'){TSF.prato=TSF.prato||{};if(!TSF.prato[id])TSF.prato[id]=pecaPrato(id)}});return px0(root)}}
CADERNO.pratos={n:'Pratos',xp:0,txt:'Cada prato que você já fez na cozinha de casa.',itens:Object.keys(COZ).filter(k=>!['aguaFresca'].includes(k)).map(k=>({id:k,n:COZ[k].n,ci:'',t:COZ[k].t,px:['prato',k],get dica(){const P=PRATO16[k];return P&&String(P[8]).startsWith('col_')?`a receita vem quando você achar ${BOLSA[P[8]].n.toLowerCase()}.`:sabeReceita(k)?'você já sabe a receita: é só fazer.':COZ[k].lvl?`cozinhe mais: a receita vem no nível ${COZ[k].lvl}.`:'alguém da vila ensina.'}})),
 tem:k=>!!(G.coz&&G.coz.feitas[k]),pr:[[10,'R$ 150',()=>{G.din+=150}],[25,'avental da avó: cozinhar não cansa mais',()=>{G.tem.avental=1}],[45,'R$ 700 e +3 de reputação',()=>{G.din+=700;mudaRep(3,'cozinha de mão cheia')}],[Object.keys(COZ).length-1,'o caldeirão de ferro, enfeite para o viveiro, e +8 de legado',()=>{darEnfeite('caldeirao');ganhaLeg(8,'todas as receitas')}]]};
{const c0=cozinhar;cozinhar=function(id){const n0=G.coz.feitas[id]||0,r=c0(id);if(!n0&&G.coz.feitas[id]){const n=cadN('pratos'),p=CADERNO.pratos.pr.find(([m])=>m===n);if(p&&!G.cad.pr['pratos'+n]){G.cad.pr['pratos'+n]=1;p[2]();setTimeout(()=>toast(`${n} pratos no caderno! Prêmio: ${p[1]}.`,4800),900)}}return r}}
LOJA.deco.push(['caldeirao','Caldeirão de ferro',0,1,'Prêmio por fazer todos os pratos.',2]);ITEM.caldeirao={id:'caldeirao',n:'Caldeirão de ferro',c:0,nv:1,t:'Prêmio da cozinha.',cat:'deco',unico:1};
{const dv0=drawDecoViv;drawDecoViv=function(c,id,X,Y){if(id!=='caldeirao')return dv0(c,id,X,Y);const cx=X+8,gy=Y+15,t=performance.now()/1000;R(c,'#4A2E1A',cx-9,gy-20,1,20);R(c,'#4A2E1A',cx+8,gy-20,1,20);R(c,'#4A2E1A',cx-9,gy-20,18,1);R(c,'#2A2226',cx-6,gy-11,12,8);R(c,'#4A3E44',cx-6,gy-11,12,2);R(c,'#E8602A',cx-4,gy-3,3,3);R(c,'#F2A030',cx+1,gy-2-Math.floor(t*4)%2,2,3);R(c,'#FFFFFF',cx-2+Math.round(Math.sin(t)*2),gy-15-Math.floor(t*3)%4,2,2)}}
