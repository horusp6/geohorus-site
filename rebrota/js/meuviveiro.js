"use strict";
/* ---------- 1.12: "Meu viveiro": comprar e aplicar estrutura, chão, cerca, substrato e equipamentos ----------
   Loja com cartões (desenho, descrição, efeito, preço e botões Comprar / Usar no viveiro), aberta pelo computador de casa
   (aba "Meu viveiro" do catálogo), pelo escritório (Compras) e pela Agropecuária Semear (aba "Meu viveiro").
   - Estilos (G.mv.est[grupo] = id): um por grupo; compra uma vez e troca quando quiser (o viveiro muda de desenho na hora).
   - Equipamentos (G.mv.tem[id] = 1): valem todos juntos.
   - mvEfeito(chave) = produto dos efeitos ativos: cresc (crescimento no viveiro), agua (perda de água das bancadas e canteiros),
     qmuda (qualidade da muda no campo), afideo, inimigos, mato, fungosolo, fungofolha (chance de pragas), fixo (custo por dia, em R$).
   Mudança de equilíbrio (nova): ver docs/compras.md, seção "Meu viveiro (1.12)". */

const MV={
 // grupo sombrite (casa de sombra): s50 é o de fábrica
 s50:{g:'sombrite',n:'Sombrite 50% preto',c:0,nv:1,ef:{},t:'O sombrite de fábrica: barra metade do sol. Bom para a maioria das nativas.'},
 s30:{g:'sombrite',n:'Sombrite 30%',c:900,nv:2,ef:{cresc:1.06,agua:1.1},t:'Deixa passar mais luz: as mudas crescem um pouco mais, mas secam mais rápido.'},
 s70:{g:'sombrite',n:'Sombrite 70%',c:900,nv:2,ef:{cresc:.94,agua:.8,fungofolha:1.2},t:'Sombra forte: economiza água, mas as mudas crescem mais devagar e a umidade favorece fungos.'},
 alu:{g:'sombrite',n:'Tela termorrefletora 50%',c:2800,nv:5,ef:{cresc:1.1,agua:.9},t:'Tela aluminizada que reflete o calor: mais luz difusa e menos calor embaixo. Cresce mais e gasta menos água.'},
 // cobertura
 semteto:{g:'cobertura',n:'Sem cobertura',c:0,nv:1,ef:{},t:'A chuva cai direto nas mudas.'},
 plastico:{g:'cobertura',n:'Filme plástico difusor',c:2200,nv:4,ef:{fungofolha:.6,cresc:1.03},t:'Teto de plástico agrícola sobre a casa de sombra: folha seca na chuva tem menos fungo, e a luz fica difusa.'},
 // laterais
 aberta:{g:'lateral',n:'Laterais abertas',c:0,nv:1,ef:{},t:'Sem tela nas laterais.'},
 antiafideo:{g:'lateral',n:'Tela antiafídeo nas laterais',c:1600,nv:3,ef:{afideo:.35},t:'Tela de malha fina que barra pulgão e mosca-branca.'},
 quebravento:{g:'lateral',n:'Quebra-vento de bambu',c:700,nv:2,ef:{agua:.92},t:'Esteira de bambu no lado do vento: o substrato seca menos.'},
 // piso das áreas de produção
 terra:{g:'piso',n:'Chão de terra',c:0,nv:1,ef:{},t:'O chão de fábrica: barato, mas nasce mato.'},
 rafia:{g:'piso',n:'Manta antierva (ráfia)',c:800,nv:1,ef:{mato:.45},t:'Lona trançada preta no chão: deixa a água passar e o mato não nasce.'},
 brita:{g:'piso',n:'Piso de brita',c:1200,nv:2,ef:{mato:.3,fungosolo:.8},t:'Pedra britada: drena a água e quase não dá mato.'},
 concreto:{g:'piso',n:'Piso de concreto com ralos',c:3500,nv:5,ef:{mato:.12,fungosolo:.7},t:'Limpo e firme para o carrinho de mão. Mato só nas frestas.'},
 // caminhos
 c_terra:{g:'caminho',n:'Caminhos de terra',c:0,nv:1,ef:{},t:'Trilhas de terra batida.'},
 c_brita:{g:'caminho',n:'Caminhos de brita',c:400,nv:1,ef:{},t:'Pedrisco: sem lama na chuva.'},
 c_tijolo:{g:'caminho',n:'Caminhos de tijolo',c:900,nv:2,ef:{},t:'Tijolinho maciço assentado em espinha de peixe.'},
 c_madeira:{g:'caminho',n:'Caminhos de deque',c:1100,nv:3,ef:{},t:'Tábuas de madeira de reflorestamento.'},
 // cerca da área de produção
 arame:{g:'cerca',n:'Cerca de arame',c:0,nv:1,ef:{},t:'Mourões e arame liso.'},
 bambu:{g:'cerca',n:'Cerca de bambu',c:500,nv:1,ef:{},t:'Varas de bambu amarradas com sisal.'},
 madeira:{g:'cerca',n:'Cerca de madeira pintada',c:900,nv:2,ef:{},t:'Ripas brancas, cara de sítio.'},
 viva:{g:'cerca',n:'Cerca viva de sansão-do-campo',c:400,nv:2,ef:{inimigos:.9},t:'Sansão-do-campo (Mimosa caesalpiniifolia), nativa do Nordeste: cerca que floresce, dá abrigo a inimigos naturais e alimenta abelhas.'},
 alambrado:{g:'cerca',n:'Alambrado',c:1800,nv:4,ef:{},t:'Tela de aço com mourões de concreto.'},
 // substrato das mudas
 sub_comum:{g:'substrato',n:'Substrato comum',c:0,nv:1,ef:{},t:'Terra, areia e esterco: o de fábrica.'},
 sub_coco:{g:'substrato',n:'Substrato com fibra de coco',c:1500,nv:3,ef:{qmuda:1.06,agua:.9},t:'Fibra de coco segura água e deixa a raiz arejada: muda mais bem formada.'},
 sub_composto:{g:'substrato',n:'Substrato com composto e vermiculita',c:3000,nv:5,ef:{qmuda:1.12,cresc:1.05},t:'Composto orgânico peneirado com vermiculita: nutrição e arejamento. Muda de primeira no campo.'},
 // equipamentos
 misturador:{n:'Misturador de substrato',c:1400,nv:3,ef:{qmuda:1.04},t:'Mistura o substrato por igual: todas as mudas recebem a mesma nutrição.'},
 trichoderma:{n:'Dosador de Trichoderma no substrato',c:700,nv:2,ef:{fungosolo:.3},t:'Põe o fungo "do bem" em todo substrato novo: protege a raiz contra o tombamento.'},
 hotel:{n:'Hotel de insetos e casinhas de joaninha',c:350,nv:1,ef:{inimigos:.7},t:'Abrigos de bambu e madeira furada para joaninhas, crisopídeos e vespinhas que comem pragas.'},
 composteira:{n:'Composteira',c:900,nv:2,ef:{},t:'Restos de poda e capina viram adubo: 2 sacos de esterco curtido a cada 5 dias, na mochila.'},
 minhocario:{n:'Minhocário',c:1200,nv:3,ef:{},t:'Minhocas transformam restos em húmus: 1 saco de húmus a cada 4 dias, na mochila.'},
 cisterna:{n:'Cisterna de captação de chuva',c:3000,nv:4,ef:{fixo:-2},t:'Guarda a água do telhado do galpão. Conta de água R$ 2 menor por dia.'},
 solar:{n:'Painéis solares',c:6000,nv:6,ef:{fixo:-5},t:'Energia do sol para bomba, luz e câmara fria. Conta de luz R$ 5 menor por dia.'},
 estacao:{n:'Estação meteorológica',c:2400,nv:5,ef:{},t:'Mostra de manhã se vai chover amanhã: dá para planejar a rega e o plantio.'}};
const MV_GRUPO={sombrite:'Sombrite da casa de sombra',cobertura:'Cobertura',lateral:'Laterais',piso:'Piso das áreas de produção',caminho:'Caminhos',cerca:'Cerca da área de produção',substrato:'Substrato das mudas'};
const MV_PADRAO={sombrite:'s50',cobertura:'semteto',lateral:'aberta',piso:'terra',caminho:'c_terra',cerca:'arame',substrato:'sub_comum'};
const MV_ABAS=[['estrutura','Estrutura',['sombrite','cobertura','lateral']],['chao','Chão e cerca',['piso','caminho','cerca']],['producao','Produção',['substrato','misturador','trichoderma','hotel','composteira','minhocario']],['agua','Água e energia',['cisterna','solar','estacao']],['enfeites','Vasos e enfeites',[]]];
{const g0=garantirExtra;garantirExtra=function(){g0();G.mv=G.mv||{};G.mv.est=Object.assign({},MV_PADRAO,G.mv.est||{});G.mv.tem=G.mv.tem||{};G.mv.comprou=G.mv.comprou||{}}}
const mvEstilo=g=>(G&&G.mv&&G.mv.est[g])||MV_PADRAO[g];
const mvTem=id=>{const M=MV[id];if(!M||!G||!G.mv)return false;return M.g?(M.c===0||!!G.mv.comprou[id]):!!G.mv.tem[id]};
function mvEfeito(k){if(!G||!G.mv)return k==='fixo'?0:1;let v=k==='fixo'?0:1;const ativos=Object.values(G.mv.est).concat(Object.keys(G.mv.tem).filter(i=>G.mv.tem[i]));
 for(const id of ativos){const e=MV[id]&&MV[id].ef[k];if(e==null)continue;if(k==='fixo')v+=e;else v*=e}return v}

/* ===== efeitos no dia a dia ===== */
{const cf0=custoFixo;custoFixo=function(){return Math.max(0,cf0()+mvEfeito('fixo'))}}
{const d0=dormir;dormir=function(){const snap=[];for(const a in G.slots)G.slots[a].forEach(s=>{if(!s||s.lote==null)return;const l=lote(s.lote);snap.push([s,a,s.agua,l,l&&l.prog])});
 const r=d0.apply(this,arguments);const fA=mvEfeito('agua'),fC=mvEfeito('cresc');
 for(const [s,a,ag,l,pr] of snap){if(['bancada','canteiro'].includes(a)&&s.agua<ag&&fA!==1)s.agua=Math.max(0,ag-(ag-s.agua)*fA);
  if(l&&G.lotes.includes(l)&&l.fase==='crescendo'&&pr!=null&&l.prog>pr&&fC!==1&&['bancada','canteiro'].includes(a))l.prog=pr+(l.prog-pr)*fC}return r}}
{const nd0=novoDiaExtra;novoDiaExtra=function(msgs){nd0(msgs);if(!G.mv)return;
 if(G.mv.tem.composteira&&G.dia%5===0&&guardarItem('ad_esterco',2))msgs.push('A composteira deu 2 sacos de esterco curtido (na mochila).');
 if(G.mv.tem.minhocario&&G.dia%4===0&&guardarItem('ad_humus',1))msgs.push('O minhocário deu 1 saco de húmus (na mochila).');
 if(G.mv.tem.estacao){const m=mes(),p=[9,10,11,0,1,2].includes(m)?.4:.12;G.mv.prev=Math.random()<p*1.3;msgs.push(G.mv.prev?'Estação meteorológica: deve chover amanhã.':'Estação meteorológica: amanhã sem chuva. Regue bem.')}}}

/* ===== desenho no viveiro ===== */
function mvRetsSombra(){const r=[[11,9,11,12]];if(G&&G.ampl&&G.ampl.sombra2)r.push([32,9,8,12]);return r}
{const be0=bgViveiroExtra;bgViveiroExtra=function(c){be0(c);if(!G||!G.mv)return;const sc=SCN.viveiro,W=sc.W,est=G.mv.est;
 for(const [x0,y0,w,h] of mvRetsSombra()){const X=x0*TS,Y=y0*TS,Wp=w*TS,Hp=h*TS;
  if(est.sombrite==='s30'){c.fillStyle='rgba(255,250,210,.07)';c.fillRect(X,Y,Wp,Hp)}
  if(est.sombrite==='s70'){c.fillStyle='rgba(20,30,15,.12)';c.fillRect(X,Y,Wp,Hp);c.fillStyle='rgba(20,30,15,.14)';for(let x=X+2;x<X+Wp;x+=4)c.fillRect(x,Y,1,Hp)}
  if(est.sombrite==='alu'){c.fillStyle='rgba(210,225,235,.13)';c.fillRect(X,Y,Wp,Hp);c.fillStyle='rgba(240,248,255,.22)';for(let k=0;k<Wp+Hp;k+=24)for(let j=0;j<6;j++){const xx=X+k-j*2,yy=Y+j*2;if(xx>=X&&xx<X+Wp)c.fillRect(xx,yy,2,1)}}
  if(est.cobertura==='plastico'){c.fillStyle='rgba(220,240,255,.10)';c.fillRect(X,Y,Wp,Hp);c.fillStyle='rgba(255,255,255,.16)';for(let y=Y+6;y<Y+Hp;y+=32)c.fillRect(X,y,Wp,2);R(c,'#E8F0F4',X,Y-2,Wp,2)}
  if(est.lateral==='antiafideo'){c.fillStyle='rgba(245,245,240,.45)';for(let y=Y;y<Y+Hp;y+=2){c.fillRect(X,y,2,1);c.fillRect(X+Wp-2,y,2,1)}for(let x=X;x<X+Wp;x+=2)c.fillRect(x,Y+Hp-2,1,2)}
  if(est.lateral==='quebravento'){for(let y=Y;y<Y+Hp;y+=3){R(c,'#C8B060',X-3,y,3,2);R(c,'#A89040',X-3,y+2,3,1)}}}
 // piso das áreas de produção
 if(est.piso!=='terra')for(let y=9;y<=20;y++)for(let x=1;x<W-1;x++){const ch=sc.t[y*W+x];if(!'SDZa'.includes(ch))continue;const X=x*TS,Y=y*TS;
  if(est.piso==='brita'){for(let k=0;k<9;k++){const hh=H(x*5+k,y*3+k);R(c,hh%3?'#B8B4A8':'#8A867A',X+hh%15,Y+(hh>>5)%15,1+(hh>>9)%2,1)}}
  else if(est.piso==='rafia'){c.fillStyle='rgba(30,30,30,.22)';c.fillRect(X,Y,TS,TS);c.fillStyle='rgba(80,80,80,.25)';for(let k=0;k<TS;k+=3)c.fillRect(X,Y+k,TS,1)}
  else if(est.piso==='concreto'){c.fillStyle='rgba(200,200,195,.55)';c.fillRect(X,Y,TS,TS);R(c,'rgba(120,120,115,.5)',X,Y+TS-1,TS,1);R(c,'rgba(120,120,115,.5)',X+TS-1,Y,1,TS)}}
 // caminhos
 if(est.caminho!=='c_terra')for(let y=1;y<sc.H-1;y++)for(let x=1;x<W-1;x++){if(sc.t[y*W+x]!=='p')continue;const X=x*TS,Y=y*TS;
  if(est.caminho==='c_brita'){c.fillStyle='rgba(190,186,176,.55)';c.fillRect(X,Y,TS,TS);for(let k=0;k<10;k++){const hh=H(x*7+k,y*9+k);R(c,hh%2?'#9A968A':'#D8D4C8',X+hh%15,Y+(hh>>5)%15,1,1)}}
  else if(est.caminho==='c_tijolo'){R(c,'#B8643A',X,Y,TS,TS);for(let j=0;j<4;j++)for(let i=0;i<4;i++)R(c,(i+j)%2?'#C8744A':'#A85A34',X+i*4+(j%2?2:0),Y+j*4,3,3)}
  else if(est.caminho==='c_madeira'){R(c,'#A87A4A',X,Y,TS,TS);for(let j=0;j<TS;j+=4){R(c,'#7A5432',X,Y+j+3,TS,1);R(c,'#C89A68',X,Y+j,TS,1)}}}
 // cerca na frente da área de produção (y = 8,6), com passagem no caminho (x 8 e 9)
 const est2=est.cerca;{const y=Math.round(8.55*TS);for(let x=1;x<W-1;x++){if(x===8||x===9)continue;if((x>=32&&!G.ampl.sombra2)||(x>=41&&!G.ampl.vasos)||(x>=45&&!G.ampl.arvores))continue;const X=x*TS;
  if(est2==='arame'){if(x%2===0)R(c,'#6A4A2A',X+7,y-6,2,8);R(c,'#8A8A8A',X,y-4,TS,1);R(c,'#8A8A8A',X,y-1,TS,1)}
  else if(est2==='bambu'){for(let i=0;i<TS;i+=3){R(c,'#C8B060',X+i,y-8,2,9);R(c,'#A89040',X+i,y-5,2,1)}R(c,'#8A7A3A',X,y-6,TS,1)}
  else if(est2==='madeira'){for(let i=1;i<TS;i+=4){R(c,'#F4EFE0',X+i,y-8,2,9);R(c,'#C8C0B0',X+i+1,y-8,1,9)}R(c,'#E8E0D0',X,y-6,TS,1);R(c,'#E8E0D0',X,y-2,TS,1)}
  else if(est2==='viva'){R(c,'rgba(0,0,0,.18)',X,y+1,TS,2);R(c,'#1E4A1A',X,y-9,TS,10);R(c,'#2E6A26',X,y-8,TS,8);for(let i=0;i<TS;i+=4){const hh=H(x*4+i,9);R(c,'#1E4A1A',X+i,y-11-(hh%2),4,2);R(c,'#4A8A3A',X+i+1,y-10-(hh%2),2,2);R(c,'#5AA048',X+i,y-6+(hh%3),2,1)}const hh=H(x,9);R(c,'#F4EFC0',X+hh%12,y-7,2,2);if(hh%2)R(c,'#F4EFC0',X+(hh>>4)%12,y-4,1,1)}
  else if(est2==='alambrado'){if(x%3===0)R(c,'#A8A8A0',X+7,y-9,2,10);c.fillStyle='rgba(160,165,170,.8)';for(let i=0;i<TS;i+=2){c.fillRect(X+i,y-8+(i%4?1:0),1,1);c.fillRect(X+i,y-4+(i%4?0:1),1,1)}R(c,'#9A9A96',X,y-9,TS,1)}}}}}

/* ===== loja ===== */
let mvTab='estrutura';
function mvIcone(cv){const id=cv.dataset.mv,M=MV[id],c=cv.getContext('2d');c.imageSmoothingEnabled=false;c.clearRect(0,0,48,48);R(c,'#E8D0A0',0,0,48,48);if(!M)return;const g=M.g||id;
 const casa=(tela,cor)=>{R(c,'#6A4A2A',6,10,2,30);R(c,'#6A4A2A',40,10,2,30);R(c,cor,4,8,40,4);c.fillStyle=tela;c.fillRect(6,12,36,26);R(c,'#5A8A3A',10,30,28,6);for(let i=0;i<6;i++)R(c,'#3E7A2A',11+i*5,27,3,4)};
 if(g==='sombrite'){const d={s50:'rgba(30,40,20,.35)',s30:'rgba(30,40,20,.18)',s70:'rgba(20,25,15,.6)',alu:'rgba(200,215,225,.55)'}[id];casa(d,id==='alu'?'#C8D4DC':'#2A2A2A')}
 else if(g==='cobertura')casa(id==='plastico'?'rgba(220,240,255,.45)':'rgba(30,40,20,.3)',id==='plastico'?'#E8F0F4':'#2A2A2A');
 else if(g==='lateral'){casa('rgba(30,40,20,.3)','#2A2A2A');if(id==='antiafideo'){c.fillStyle='rgba(255,255,250,.7)';for(let y=12;y<38;y+=2){c.fillRect(6,y,4,1);c.fillRect(38,y,4,1)}}if(id==='quebravento')for(let y=12;y<38;y+=3)R(c,'#C8B060',2,y,6,2)}
 else if(g==='piso'){const cor={terra:'#8A6A44',rafia:'#2E2E2E',brita:'#B0AC9E',concreto:'#C8C8C2'}[id];R(c,cor,4,16,40,26);if(id==='brita')for(let k=0;k<60;k++)R(c,k%3?'#8A867A':'#D8D4C8',4+(k*13)%40,16+(k*7)%26,1,1);if(id==='rafia')for(let y=16;y<42;y+=3)R(c,'#4A4A4A',4,y,40,1);if(id==='concreto'){R(c,'#9A9A94',4,28,40,1);R(c,'#9A9A94',24,16,1,26)}}
 else if(g==='caminho'){const cor={c_terra:'#B89A6A',c_brita:'#C8C4B8',c_tijolo:'#B8643A',c_madeira:'#A87A4A'}[id];R(c,'#78C850',0,0,48,48);R(c,cor,14,0,20,48);if(id==='c_tijolo')for(let y=0;y<48;y+=4)for(let x=14;x<34;x+=4)R(c,(x+y)%8?'#C8744A':'#A85A34',x+(y%8?2:0),y,3,3);if(id==='c_madeira')for(let y=0;y<48;y+=4)R(c,'#7A5432',14,y+3,20,1)}
 else if(g==='cerca'){R(c,'#78C850',0,0,48,48);const y=34;for(let x=2;x<46;x+=1){if(id==='arame'){if(x%10===0)R(c,'#6A4A2A',x,y-14,3,16);if(x%2)R(c,'#8A8A8A',x,y-10,1,1),R(c,'#8A8A8A',x,y-4,1,1)}else if(id==='bambu'&&x%4===0)R(c,'#C8B060',x,y-16,3,18);else if(id==='madeira'&&x%5===0)R(c,'#F4EFE0',x,y-16,3,18);else if(id==='viva')R(c,x%7?'#2E6A26':'#4A8A3A',x,y-14,1,16);else if(id==='alambrado'&&x%2)R(c,'#A0A5AA',x,y-14+(x%4),1,12)}if(id==='viva')for(let k=0;k<6;k++)R(c,'#F4EFC0',6+k*7,y-12+(k%2)*4,2,2)}
 else if(g==='substrato'){R(c,'#C8A060',10,14,28,28);R(c,'#A88040',10,14,28,4);const cor={sub_comum:'#5A3A22',sub_coco:'#8A5A30',sub_composto:'#3A2614'}[id];R(c,cor,14,8,20,8);if(id==='sub_composto')for(let k=0;k<6;k++)R(c,'#E8E0D0',15+k*3,9+(k%2)*3,1,1)}
 else{const D={misturador:()=>{R(c,'#C83A2A',10,16,24,18);R(c,'#8A2A1E',10,30,24,4);R(c,'#5A5A5A',34,22,8,3);R(c,'#2A2A2A',14,36,4,6);R(c,'#2A2A2A',28,36,4,6)},
  trichoderma:()=>{R(c,'#F4EFE0',16,10,16,28);R(c,'#3E8A44',16,18,16,8);R(c,'#2A6A2A',20,6,8,4)},
  hotel:()=>{R(c,'#8A5A2A',10,10,28,30);R(c,'#5A3414',8,8,32,4);for(let j=0;j<3;j++)for(let i=0;i<4;i++)R(c,'#C8B060',13+i*6,15+j*8,4,6);R(c,'#E8402A',30,38,4,3)},
  composteira:()=>{R(c,'#6A4A2A',8,18,32,22);for(let i=0;i<4;i++)R(c,'#8A6A40',8,20+i*5,32,2);R(c,'#3E8A34',12,14,24,6)},
  minhocario:()=>{for(let i=0;i<3;i++){R(c,'#3A78C8',10,14+i*9,28,8);R(c,'#2A58A0',10,20+i*9,28,2)}R(c,'#E8A0A0',20,12,6,2)},
  cisterna:()=>{R(c,'#D8D0C0',8,18,32,22);R(c,'#B8B0A0',8,18,32,4);R(c,'#7A7A7A',22,8,4,10);R(c,'#5A8AD0',12,30,24,6)},
  solar:()=>{for(let i=0;i<2;i++){R(c,'#2A3A6A',6+i*19,12,17,20);for(let y=0;y<4;y++)R(c,'#5A7AC8',7+i*19,13+y*5,15,1)}R(c,'#5A5A5A',22,32,4,10)},
  estacao:()=>{R(c,'#7A7A7A',22,10,3,32);R(c,'#F4EFE0',14,18,18,10);R(c,'#5A5A5A',14,8,18,2);for(let i=0;i<3;i++)R(c,'#2A2A2A',12+i*8,6,4,4)}}[id];D&&D()}}
function mvCard(id){const M=MV[id],own=mvTem(id),uso=M.g?mvEstilo(M.g)===id:own,lock=G.nivel<M.nv;
 const ef=Object.entries(M.ef).map(([k,v])=>({cresc:`crescimento no viveiro ${v>1?'+':''}${Math.round((v-1)*100)}%`,agua:`perda de água ${v>1?'+':''}${Math.round((v-1)*100)}%`,qmuda:`muda no campo ${v>1?'+':''}${Math.round((v-1)*100)}%`,afideo:`pulgão e mosca-branca −${Math.round((1-v)*100)}%`,inimigos:`pragas −${Math.round((1-v)*100)}% (inimigos naturais)`,mato:`mato −${Math.round((1-v)*100)}%`,fungosolo:`fungo de solo −${Math.round((1-v)*100)}%`,fungofolha:`fungos nas folhas ${v>1?'+':'−'}${Math.round(Math.abs(1-v)*100)}%`,fixo:`R$ ${-v} a menos por dia`})[k]).filter(Boolean).join(' · ');
 const bt=uso?'<span class="tag g">Em uso</span>':own?(M.g?`<button class="y" data-fn="mvUsar" data-id="${id}">Usar no viveiro</button>`:'<span class="tag g">Instalado</span>'):lock?`<span class="tag">Nível ${M.nv}</span>`:`<button class="y" data-fn="mvComprar" data-id="${id}" ${G.din<M.c?'disabled':''}>Comprar · ${brl(M.c)}</button>`;
 return `<div class="card"><div class="row" style="flex-wrap:nowrap;align-items:flex-start"><canvas class="mvic" width="48" height="48" data-mv="${id}"></canvas><div><h3>${M.n}</h3><p class="sm">${M.t}</p>${ef?`<p class="sm dim">${ef}</p>`:''}</div></div>${bt}</div>`}
function abrirMeuViveiro(tab,origem){if(tab)mvTab=tab;if(origem)abrirMeuViveiro._o=origem;
 SHEETFN.mvTab=ds=>abrirMeuViveiro(ds.t);
 SHEETFN.mvComprar=ds=>{const M=MV[ds.id];if(!M||mvTem(ds.id)||G.nivel<M.nv||G.din<M.c)return;gastar(M.c);if(M.g){G.mv.comprou[ds.id]=1;G.mv.est[M.g]=ds.id}else G.mv.tem[ds.id]=1;
  sfx('compra');log(`Meu viveiro: ${M.n} por ${brl(M.c)}.`,'good');ganhaXP(Math.min(40,Math.round(M.c/150)));G.est.mvCompras=(G.est.mvCompras||0)+1;mvAplicou(M);abrirMeuViveiro()};
 SHEETFN.mvUsar=ds=>{const M=MV[ds.id];if(!M||!mvTem(ds.id))return;G.mv.est[M.g]=ds.id;sfx('coleta');mvAplicou(M);abrirMeuViveiro()};
 SHEETFN.mvDeco=()=>{abrirLoja('deco')};
 const aba=MV_ABAS.find(a=>a[0]===mvTab)||MV_ABAS[0];let corpo=`<div class="row">${MV_ABAS.map(([k,t])=>`<button data-fn="mvTab" data-t="${k}" class="${mvTab===k?'y':''}">${t}</button>`).join('')}</div>
  <p class="sm">${abrirMeuViveiro._o==='agro'?'Seu Raul: "Tudo para o seu viveiro. Comprou, a gente instala hoje mesmo."':'Compre uma vez e troque quando quiser: o viveiro muda na hora.'} Caixa: <b class="px">${brl(G.din)}</b> · nível ${G.nivel}</p>`;
 if(mvTab==='enfeites'){corpo+=`<p>Vasos, bancos, cercas, caminhos de pedra, pérgolas e outros enfeites ficam no catálogo de decoração. Depois de comprar, ponha num "+" do viveiro ou use o modo arrumar (Gestão → Arrumar) para levar para onde quiser.</p><div class="row"><button class="y" data-fn="mvDeco">Abrir vasos e enfeites</button></div>`}
 else for(const g of aba[2]){if(MV_GRUPO[g]){const ids=Object.keys(MV).filter(i=>MV[i].g===g);corpo+=`<h3>${MV_GRUPO[g]}</h3><div class="grid">${ids.map(mvCard).join('')}</div>`}else if(MV[g])corpo+=(corpo.includes('data-equip')?'':'<h3 data-equip>Equipamentos</h3>')+`<div class="grid">${mvCard(g)}</div>`}
 corpo+='<p class="sm dim">Os efeitos são pequenos e somam. Pragas e mato: veja também o livro do saber, "Pragas e doenças".</p>';
 sheet('Meu viveiro',corpo);document.querySelectorAll('#sheet canvas.mvic').forEach(mvIcone)}
function mvAplicou(M){if(scene&&scene.nome==='viveiro'){buildBg();toast(`${M.n}: pronto no viveiro!`,2500)}else toast(`${M.n}: o viveiro já está com ela. Vá ver!`,3000)}
// entradas: catálogo do computador, escritório e Agropecuária
{const al0=abrirLoja;abrirLoja=function(tab){if(tab==='meuviveiro')return abrirMeuViveiro(null,'casa');al0(tab);const row=document.querySelector('#sheet .bb .row');if(row&&!row.querySelector('[data-fn=mvAbreLoja]'))row.insertAdjacentHTML('afterbegin','<button data-fn="mvAbreLoja" class="b">Meu viveiro</button>');SHEETFN.mvAbreLoja=()=>abrirMeuViveiro(null,'casa')}}
{const ag0=abrirAgropecuaria;abrirAgropecuaria=function(tab){if(tab==='mv'){agTab='insumos';return abrirMeuViveiro(null,'agro')}ag0(tab);const row=document.querySelector('#sheet .bb .row');if(row&&!row.querySelector('[data-t=mv]'))row.insertAdjacentHTML('beforeend','<button data-fn="agtab" data-t="mv">Meu viveiro</button>')}}
if(typeof ESCR_TELA!=='undefined'){const c0=ESCR_TELA.compras;ESCR_TELA.compras=function(){return c0.apply(this,arguments).replace('<div class="row">','<div class="row"><button class="y" data-mvabre="1">Meu viveiro (estrutura e equipamentos)</button>')}}
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-mvabre]');if(!b||!G)return;e.stopPropagation();if(typeof escrAbre==='function')escrAbre(()=>abrirMeuViveiro(null,'casa'));else abrirMeuViveiro(null,'casa')},true);
// vasos novos para o viveiro (decorações compráveis)
const DECO_MV=[['trio_vasos','Trio de vasos de barro com mudas',90,1,'Vasos de barro com mudinhas de ipê, pitanga e aroeira: vitrine do viveiro.'],['carrinho_mudas','Carrinho expositor de mudas',260,2,'Carrinho de madeira com mudas à mostra para os clientes.'],
 ['prateleira_vasos','Prateleira de vasinhos',340,2,'Prateleira de três andares cheia de vasinhos de nativas.'],['bacia_regador','Bacia e regador antigo',120,1,'Regador de lata e bacia de alumínio, do jeito da vó.']];
for(const [id,n,c,nv,t] of DECO_MV){LOJA.deco.push([id,n,c,nv,t]);ITEM[id]={id,n,c,nv,t,cat:'deco'}}
{const dv0=drawDecoViv;drawDecoViv=function(c,id,X,Y){const cx=X+8,gy=Y+15;const vaso=(x,y,cor)=>{R(c,'#A85A34',x-2,y-4,5,4);R(c,'#7A3A1E',x-3,y-5,7,1);R(c,'#2E7A2A',x,y-9,1,5);R(c,cor,x-2,y-10,2,2);R(c,cor,x+1,y-11,2,2)};
 switch(id){
  case 'trio_vasos':R(c,'rgba(0,0,0,.2)',X,gy-1,16,2);vaso(X+3,gy,'#E9C13B');vaso(X+8,gy-1,'#3E9A3A');vaso(X+13,gy,'#E0342C');return;
  case 'carrinho_mudas':R(c,'rgba(0,0,0,.2)',X-2,gy-1,20,2);R(c,'#8A5A2A',X-2,gy-8,20,4);R(c,'#A87A4A',X-2,gy-8,20,1);R(c,'#2A2A2A',X,gy-4,4,4);R(c,'#2A2A2A',X+12,gy-4,4,4);for(let i=0;i<5;i++){R(c,'#3E8A3A',X-1+i*4,gy-13,3,5);R(c,'#5AAE44',X+i*4,gy-14,2,2)}R(c,'#5A3414',X+17,gy-12,1,8);return;
  case 'prateleira_vasos':R(c,'#6A4A2A',X,gy-20,1,20);R(c,'#6A4A2A',X+15,gy-20,1,20);for(let j=0;j<3;j++){R(c,'#8A5A2A',X,gy-6-j*7,16,2);for(let i=0;i<3;i++){R(c,'#A85A34',X+2+i*5,gy-9-j*7,3,3);R(c,['#3E8A3A','#5AAE44','#E9C13B'][(i+j)%3],X+2+i*5,gy-11-j*7,3,2)}}return;
  case 'bacia_regador':R(c,'rgba(0,0,0,.2)',X,gy-1,16,2);R(c,'#B8C0C8',X,gy-5,9,4);R(c,'#D8E0E8',X,gy-5,9,1);R(c,'#5A8AD0',X+1,gy-4,7,1);R(c,'#7A8A6A',X+10,gy-8,5,7);R(c,'#5A6A4A',X+14,gy-10,3,2);R(c,'#7A8A6A',X+11,gy-10,1,2);return}
 return dv0(c,id,X,Y)}}
