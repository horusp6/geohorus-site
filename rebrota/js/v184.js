"use strict";
/* ---------- 1.8.4: Sisteminha (sistema integrado de produção de alimentos) na agrofloresta ----------
   Inspirado no "Sisteminha Embrapa" (Embrapa Meio-Norte + UFU, 2011): módulos pequenos ligados em cadeia, em que a sobra de um
   alimenta o seguinte. No jogo: placa no canto de baixo (esquerda) da agrofloresta; 6 módulos montados em ordem
   (tanque de peixes → minhocário → horta → codornas → quintal de frutas; horta circular PAIS como "similar", precisa do galinheiro).
   Produção diária vai para um cesto (G.sist.cesto) e o jogador pega na placa ou em qualquer módulo. Página no livro do saber.
   Estado: G.sist={tem:{},cesto:{},total:0}. Equilíbrio (preços, rendimentos) documentado em docs/compras.md. */
const SIST_ORD=['tanque','minhocario','horta','codornas','quintal','pais'];
const SIST={
 tanque:{n:'Tanque de peixes',preco:900,nv:4,x:3,y:22,w:3,h:2,
  t:'Tanque elevado de lona, raso e pequeno. Cria lambaris e tilápias para a mesa. A água fica rica em nutrientes e serve para regar a horta e os canteiros perto dele.',
  rende:'1 peixe fresco por dia (2 com o minhocário, que dá minhocas de ração)'},
 minhocario:{n:'Minhocário',preco:250,nv:4,dep:'tanque',x:7,y:22,w:2,h:2,
  t:'Caixas empilhadas com minhocas californianas. Comem restos da horta e da cozinha e devolvem húmus, o melhor adubo do viveiro. As minhocas que sobram viram comida dos peixes.',
  rende:'1 saco de húmus a cada 3 dias (a cada 2 com o esterco das codornas)'},
 horta:{n:'Horta em canteiros',preco:400,nv:5,dep:'minhocario',x:3,y:25,w:7,h:2,
  t:'Canteiros de tomate, cebola e cheiro-verde regados com a água do tanque e adubados com o húmus. É a parte que mais rende no prato.',
  rende:'2 hortaliças por dia (+1 com a água do tanque; o dobro com a horta circular PAIS)'},
 codornas:{n:'Codornas',preco:550,nv:5,dep:'horta',x:10,y:22,w:3,h:2,
  t:'Gaiola de codornas: pouco espaço, ovos todo dia e esterco que vai para o minhocário. As aves comem sobras da horta.',
  rende:'3 ovos de codorna por dia'},
 quintal:{n:'Quintal de frutas',preco:350,nv:6,dep:'codornas',x:11,y:25,w:3,h:3,
  t:'Bananeiras e mamoeiros em volta do sistema, regados com a sobra de água. Fruta o ano todo e sombra para as codornas.',
  rende:'2 bananas por dia'},
 pais:{n:'Horta circular (PAIS)',preco:700,nv:7,dep:'horta',galinheiro:1,x:15,y:21,w:5,h:5,
  t:'Produção Agroecológica Integrada e Sustentável: canteiros em círculo em volta de um galinheiro pequeno, com irrigação por gotejamento. As galinhas adubam o centro e a horta rende o dobro.',
  rende:'dobra as hortaliças da horta'}};
BOLSA.ovocod={n:'Ovo de codorna',pilha:24,c:0,venda:1,en:4,t:'Ovinho das codornas do Sisteminha: +4 de energia ou venda.'};
// os ingredientes produzidos no Sisteminha passam a poder ser vendidos (antes só se comprava no mercadinho)
for(const [k,v] of [['peixecru',10],['tomate',2],['cebola',1.5],['bananap',2]])if(BOLSA[k]&&!BOLSA[k].venda)BOLSA[k].venda=v;
const sistTem=m=>!!(G&&G.sist&&G.sist.tem[m]);
function sistProximo(){return SIST_ORD.find(m=>!sistTem(m))}
function sistPode(m){const M=SIST[m];if(!M||sistTem(m))return{ok:false,motivo:'Já montado.'};
 if(M.dep&&!sistTem(M.dep))return{ok:false,motivo:`Monte antes: ${SIST[M.dep].n}.`};
 if(M.galinheiro&&!G.agro.galinheiro)return{ok:false,motivo:'Precisa do galinheiro da agrofloresta.'};
 if(G.nivel<M.nv)return{ok:false,motivo:`Nível ${M.nv}.`};if(G.din<M.preco)return{ok:false,motivo:'Falta dinheiro.'};return{ok:true}}
function montarSist(m){const p=sistPode(m);if(!p.ok)return toast(p.motivo);const M=SIST[m];gastar(M.preco);G.sist.tem[m]=G.dia+1;
 // tira canteiros feitos com a enxada embaixo do módulo
 for(let y=M.y;y<M.y+M.h;y++)for(let x=M.x;x<M.x+M.w;x++){const k=x+','+y;delete G.agro.bed[k];delete G.agro.p[k];delete G.agro.cam[k]}
 aplicarAgro();sfx('compra');ganhaXP(20);log(`Sisteminha: montou ${M.n}.`,'good');toast(`${M.n} pronto!`);
 burst(M.x*TS+M.w*8,M.y*TS+M.h*8,14,['#F2C230','#9CFF8C'],{up:40});
 abrirSist()}
function sistCesto(k,n,max){const c=G.sist.cesto;c[k]=Math.min(max,(c[k]||0)+n);G.sist.total+=n}
// produção da noite
{const nd0=novoDiaExtra;novoDiaExtra=function(msgs){nd0(msgs);if(!G||!G.agro||!G.agro.comprado||!G.sist)return;const T=G.sist.tem,d=G.dia;let n0=Object.values(G.sist.cesto).reduce((a,b)=>a+b,0);
 if(T.tanque)sistCesto('peixecru',T.minhocario?2:1,8);
 if(T.minhocario&&d%(T.codornas?2:3)===0)sistCesto('ad_humus',1,4);
 if(T.horta){let n=2+(T.tanque?1:0);if(T.pais)n*=2;sistCesto(d%2?'tomate':'cebola',n,12)}
 if(T.codornas)sistCesto('ovocod',3,24);
 if(T.quintal)sistCesto('bananap',2,12);
 // a água do tanque aduba os canteiros perto dele
 if(T.tanque){const M=SIST.tanque;for(const k in G.agro.bed){const [x,y]=k.split(',').map(Number);if(Math.abs(x-M.x-1)<=6&&Math.abs(y-M.y)<=6)G.agro.fert[k]=Math.min(100,(G.agro.fert[k]??40)+2)}}
 const n1=Object.values(G.sist.cesto).reduce((a,b)=>a+b,0);if(n1>n0)msgs.push(`Sisteminha: ${n1-n0} itens novos no cesto (${n1} no total).`)}}
{const g0=garantirExtra;garantirExtra=function(){g0();if(!G)return;G.sist=G.sist||{tem:{},cesto:{},total:0};G.sist.tem=G.sist.tem||{};G.sist.cesto=G.sist.cesto||{}}}
// objetos na cena da agrofloresta
{const aa0=aplicarAgro;aplicarAgro=function(){aa0();if(!G||!G.sist)return;const sc=SCN.agro;sc.objs.push({k:'sistplaca',x:2,y:20,w:1,h:1,act:1});
 for(const m of SIST_ORD)if(G.sist.tem[m]){const M=SIST[m];sc.objs.push({k:'sist',m,x:M.x,y:M.y,w:M.w,h:M.h,act:1})}
 sc.recalc();if(scene===sc)buildBg()}}
function pegarSist(){const c=G.sist.cesto;let pegou=0,faltou=0;for(const k in c){while(c[k]>0){if(!guardarItem(k,1)){faltou+=c[k];break}c[k]--;pegou++}if(!c[k])delete c[k]}
 if(pegou){sfx('coleta');juiceTexto(`+${pegou} itens`,'#9CFF8C')}if(faltou)toast(`Mochila cheia: ${faltou} itens ficaram no cesto.`);abrirSist()}
function abrirSist(){const S=G.sist,c=S.cesto,itens=Object.keys(c).filter(k=>c[k]>0),prox=sistProximo();aprendeu('sisteminha');
 const feitos=SIST_ORD.filter(m=>S.tem[m]);
 let html=`<p class="sm">Sistema integrado de produção de alimentos, inspirado no <b>Sisteminha Embrapa</b>: módulos pequenos em cadeia, em que a sobra de um alimenta o outro. Pensado para o quintal de uma família.</p>`;
 html+=feitos.length?`<div class="tags">${feitos.map(m=>`<span class="tag g">✓ ${SIST[m].n}</span>`).join('')}</div>`:'';
 html+=`<p><b>Cesto:</b> ${itens.length?itens.map(k=>`${typeof bico==='function'?bico(k):''} ${BOLSA[k].n} ×${c[k]}`).join(' · '):'vazio'}${S.total?` <span class="sm dim">(já produziu ${S.total} itens)</span>`:''}</p>`;
 if(prox){const M=SIST[prox],p=sistPode(prox);html+=`<div class="card"><h3>Próximo módulo: ${M.n}</h3><p class="sm">${M.t}</p><p class="sm"><b>Rende:</b> ${M.rende}.</p>${p.ok?'':`<p class="sm dim">${p.motivo}</p>`}</div>`}
 else html+=`<p class="sm">Todos os módulos montados. ${S.tem.pais?'A horta circular dobra as hortaliças.':''}</p>`;
 const btns=[{t:`Pegar a produção${itens.length?` (${itens.reduce((a,k)=>a+c[k],0)})`:''}`,cls:'y',dis:!itens.length,f:pegarSist}];
 if(prox){const M=SIST[prox];btns.push({t:`Montar ${M.n} · ${brl(M.preco)}${G.nivel<M.nv?` (nível ${M.nv})`:''}`,dis:!sistPode(prox).ok,f:()=>montarSist(prox)})}
 btns.push({t:'Como funciona',f:()=>{fecharSheet();abrirPaginas('sisteminha')}});
 sheet('Sisteminha'+(typeof qb==='function'?qb('agro'):''),html,btns)}
ROTULO_OBJ.sistplaca=()=>{const n=Object.values(G.sist.cesto).reduce((a,b)=>a+b,0);return `Sisteminha${n?` (${n} no cesto)`:Object.keys(G.sist.tem).length?'':' (montar)'}`};
ACAO_OBJ.sistplaca=abrirSist;
ROTULO_OBJ.sist=o=>SIST[o.m].n;ACAO_OBJ.sist=abrirSist;
/* ---------- desenho ---------- */
DESENHO_OBJ.sistplaca=(c,o,t)=>{const X=o.x*TS,Y=o.y*TS;R(c,'#5A3A1A',X+7,Y+4,2,12);R(c,'#B87A40',X+1,Y+1,14,9);R(c,'#D8944A',X+1,Y+1,14,1);R(c,'#4A2A10',X+3,Y+3,10,1);R(c,'#4A2A10',X+3,Y+5,7,1);R(c,'#4A2A10',X+3,Y+7,9,1);
 if(!Object.keys(G.sist.tem).length&&Math.floor(t*2)%2)R(c,'#F2C230',X+12,Y-2,3,3)};
DESENHO_OBJ.sist=(c,o,t)=>{const X=o.x*TS,Y=o.y*TS,W=o.w*TS,H=o.h*TS,ph=Math.floor(t*2);
 switch(o.m){
  case 'tanque':{R(c,'rgba(0,0,0,.18)',X+2,Y+H-4,W-4,4);R(c,'#6A4A2A',X,Y-6,W,H+4);R(c,'#8A6A3A',X,Y-6,W,2);for(let i=0;i<W;i+=8)R(c,'#5A3A1A',X+i,Y-6,1,H+4);
   R(c,'#2E6AA8',X+3,Y-3,W-6,H-2);R(c,'#4F8FD0',X+3,Y-3,W-6,2);for(let i=0;i<3;i++){const fx=X+6+((i*13+ph*3)%(W-14)),fy=Y+((i*5)%(H-6));R(c,'#C8C8D8',fx,fy,4,2);R(c,'#C8C8D8',fx+4,fy-1+(ph%2),1,1)}
   R(c,'#3A3A3A',X+W-5,Y-10,2,8);R(c,'#7AB8E8',X+W-6,Y-11,4,2);break}
  case 'minhocario':{R(c,'rgba(0,0,0,.18)',X+1,Y+H-3,W-2,3);for(let i=0;i<3;i++){R(c,'#3A3A3A',X+1,Y+H-6-i*8,W-2,7);R(c,'#5A5A5A',X+1,Y+H-6-i*8,W-2,1)}R(c,'#3A2412',X+3,Y+H-27,W-6,3);
   for(let i=0;i<4;i++)R(c,'#D88A8A',X+3+i*6,Y+H-26+(i%2),3,1);break}
  case 'codornas':{R(c,'rgba(0,0,0,.18)',X+1,Y+H-3,W-2,3);R(c,'#8A6A3A',X,Y+2,W,H-4);R(c,'#F0E8D0',X+2,Y+4,W-4,H-9);for(let i=2;i<W-2;i+=4)R(c,'#A0A0A0',X+i,Y+4,1,H-9);for(let j=4;j<H-5;j+=4)R(c,'#A0A0A0',X+2,Y+j,W-4,1);
   for(let i=0;i<4;i++){const bx=X+5+i*10+(ph%2?1:0),by=Y+H-10;R(c,'#8A6A4A',bx,by,5,4);R(c,'#5A3A2A',bx+1,by+1,1,1);R(c,'#E8E0C0',bx+5,by+2,1,1)}R(c,'#5A3A1A',X,Y,W,3);break}
  case 'horta':{for(let i=0;i<o.w;i++)for(let j=0;j<o.h;j++){const x=X+i*TS,y=Y+j*TS;R(c,'#4A3220',x,y,TS,TS);R(c,'#5A3C28',x,y,TS,2);for(let k=0;k<3;k++){const px=x+2+k*5,py=y+4+((i+j+k)%3)*3;R(c,'#3E9A3E',px,py,3,4);R(c,'#6CC24A',px+1,py-1,1,2);if((i*3+j+k)%4===0)R(c,j?'#E84A3A':'#E8E8A0',px+1,py+1,2,2)}}
   R(c,'#2A4A6A',X-1,Y+o.h*TS/2-1,W+2,1);break}
  case 'quintal':{R(c,'rgba(0,0,0,.14)',X+2,Y+H-6,W-4,5);for(const [dx,dy,k] of [[10,30,'banana'],[36,34,'mamao'],[24,48,'banana']]){if(typeof drawCultRaw==='function'){c.save();c.translate(X+dx,Y+dy);c.scale(2,2);drawCultRaw(c,0,0,k,3);c.restore()}}break}
  case 'pais':{const cx=X+W/2,cy=Y+H/2;c.save();for(let r=36;r>=20;r-=8){c.fillStyle=r%16?'#4A3220':'#6A5030';c.beginPath();c.arc(cx,cy,r,0,Math.PI*2);c.fill()}
   c.fillStyle='#3E9A3E';for(let a=0;a<24;a++){const r=a%2?32:24,ax=cx+Math.cos(a/24*Math.PI*2)*r,ay=cy+Math.sin(a/24*Math.PI*2)*r;R(c,'#3E9A3E',Math.round(ax)-1,Math.round(ay)-2,3,3);if(a%3===0)R(c,'#E84A3A',Math.round(ax),Math.round(ay)-3,1,1)}
   R(c,'#8A5A2A',cx-9,cy-9,18,16);R(c,'#7A2A1A',cx-11,cy-13,22,6);R(c,'#3A2412',cx-3,cy-2,6,9);if(typeof drawPetRaw==='function')drawPetRaw(c,'galinha',cx+10,cy+6,ph%2?1:-1,ph%2,t);c.restore();break}}};
/* ---------- livro do saber ---------- */
SABER.sisteminha={cat:'agro',t:'Sisteminha: produção integrada de alimentos no quintal',pags:[
`<p>O <b>Sisteminha Embrapa</b> é um sistema integrado de produção de alimentos criado em 2011 pela Embrapa Meio-Norte, no Piauí, em parceria com a Universidade Federal de Uberlândia. A ideia é simples: numa área pequena, do tamanho de um quintal, montar módulos baratos e ligados em cadeia, em que a sobra de um vira insumo do outro. Começa por um tanque de peixes raso e pequeno; a água do tanque, rica em nutrientes, rega a horta; os restos da horta e da cozinha vão para a compostagem e o minhocário; o húmus volta para os canteiros; as minhocas e as sobras alimentam peixes e aves; o esterco das aves fecha o ciclo.</p>
<p class="sm">O sistema foi pensado para famílias com pouca terra e pouco dinheiro produzirem proteína (peixe e ovos), hortaliças e frutas o ano todo, com pouca água. Foi adotado em programas de segurança alimentar e levado a vários estados e a outros países.</p>`,
`<h3>Como o ciclo se fecha no jogo</h3><ul class="sm"><li><b>Tanque de peixes</b> → peixe fresco todo dia; a água aduba os canteiros perto dele.</li><li><b>Minhocário</b> → húmus para adubar; as minhocas viram ração e o tanque rende o dobro.</li><li><b>Horta em canteiros</b> → tomate e cebola; regada com a água do tanque rende mais.</li><li><b>Codornas</b> → ovos todo dia; o esterco acelera o minhocário.</li><li><b>Quintal de frutas</b> → bananas com a sobra de água.</li></ul>
<p class="sm">Tudo o que o Sisteminha produz vai para o cesto da placa. Serve para cozinhar (a cozinha de casa usa peixe, ovo, tomate, cebola e banana) ou para vender na caixa de vendas.</p>`,
`<h3>Sistemas parecidos</h3><p><b>PAIS (Produção Agroecológica Integrada e Sustentável):</b> horta em canteiros circulares em volta de um galinheiro central, com irrigação por gotejamento e sem veneno. As galinhas adubam o centro e as sobras da horta alimentam as aves. Foi espalhado pelo Brasil pelo Sebrae e pela Fundação Banco do Brasil, sobretudo para a agricultura familiar.</p>
<p><b>Mandala:</b> parecido com o PAIS, com um tanque de água no centro e anéis de canteiros em volta, do mais baixo ao mais alto.</p><p><b>Quintal produtivo e agrofloresta:</b> a mesma lógica de integrar plantas, animais e água no espaço de casa, que você já pratica na agrofloresta sintrópica ao lado.</p>
<p class="sm dim">Fonte: materiais públicos da Embrapa, do Sebrae e da Fundação Banco do Brasil, contados aqui com palavras próprias.</p>`]};
{const ag0=agroInfo;agroInfo=function(){ag0();if(G&&G.agro.comprado&&!Object.keys(G.sist.tem).length)setTimeout(()=>{const bb=document.querySelector('#info .bb');if(bb&&!bb.querySelector('.sist-dica'))bb.insertAdjacentHTML('beforeend','<p class="sm sist-dica">No canto de baixo, à esquerda, há uma placa para montar o <b>Sisteminha</b>: tanque de peixes, minhocário, horta, codornas e frutas num quintal só.</p>')},0)}}
if(typeof CONQ!=='undefined')CONQ.push(['sist1','Primeiro módulo do Sisteminha',()=>G.sist&&Object.keys(G.sist.tem).length>=1,40],['sist6','Sisteminha completo (6 módulos)',()=>G.sist&&Object.keys(G.sist.tem).length>=6,200]);
