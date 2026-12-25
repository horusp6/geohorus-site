"use strict";
/* ---------- frutas, efeitos e cozinha (versão 1.4.0) ----------
   - Árvores frutíferas: na época, dá para "colher frutas" (rápido) em vez de coletar sementes (mini-jogo).
   - Cada fruta tem energia e às vezes um efeito até o fim do dia: sorte (mais sementes na coleta),
     fôlego (tarefas cansam menos), frescor (o calor não pesa) ou pressa (anda mais rápido).
   - Depois de comer, sobram as sementes, que vão para a mochila (e depois para o galpão).
   - Na mochila a fruta passa do ponto em poucos dias: não dá mais para comer, mas dá para tirar as sementes.
   - Na geladeira ela não estraga. Cozinha (pia), geladeira e fogão a gás são comprados no catálogo. */
// Frutíferas novas da Mata Atlântica (dados aproximados, para revisão)
const SP_FRUTAS={
 jenipapo:{nome:'Jenipapo',ci:'Genipa americana',bioma:'Mata Atlântica, Amazônia, Cerrado',g:'NP',frut:[10,11,0,1],fruto:'Fruto grande e pardo, de polpa aromática',benef:{despolpa:1},comp:'intermediaria',dorm:null,germ:[3,6],gb:.7,semeio:'ambas',cresc:24,porM:300,preco:7,kg:'≈ 14 mil',cor:'#3E7A3A',fr:'#8A6A3A',zona:'mata',forma:'alta',folha:['simples','#3E7A3A'],sem:'#5A3A22',folhaTxt:'Simples e grande',dica:'Os povos indígenas usam o suco do fruto verde para pintar o corpo: a tinta fica azul-escura e some em alguns dias.'},
 oiti:{nome:'Oiti',ci:'Moquilea tomentosa',bioma:'Mata Atlântica (Nordeste ao Rio)',g:'NP',frut:[0,1,2],fruto:'Fruto amarelo de polpa doce e pegajosa',benef:{despolpa:1},comp:'recalcitrante',dorm:null,germ:[3,5],gb:.7,semeio:'direta',cresc:26,porM:120,preco:6,kg:'≈ 100',cor:'#2F6E3A',fr:'#E8C040',zona:'mata',forma:'copa',folha:['simples','#2F6E3A'],sem:'#8A6A3A',folhaTxt:'Simples, verde-escura e firme',dica:'Muito plantado nas ruas do Nordeste e do Rio pela sombra fechada. O fruto maduro tem cheiro forte.'},
 jabuticaba:{nome:'Jabuticabeira',ci:'Plinia peruviana',bioma:'Mata Atlântica',g:'NP',frut:[8,9,10],fruto:'Frutinhas pretas grudadas no tronco',benef:{despolpa:1},comp:'recalcitrante',dorm:null,germ:[3,5],gb:.8,semeio:'ambas',cresc:40,porM:300,preco:12,kg:'≈ 3 mil',cor:'#3A7A3A',fr:'#2A1030',zona:'mata',forma:'arbusto',folha:['simples','#3A7A3A'],sem:'#8A7A50',folhaTxt:'Simples, pequena e brilhante',dica:'As flores e os frutos nascem direto no tronco (caulifloria). Cresce muito devagar, mas vive mais de cem anos.'},
 uvaia:{nome:'Uvaia',ci:'Eugenia pyriformis',bioma:'Mata Atlântica',g:'NP',frut:[9,10,11],fruto:'Fruta amarela aveludada e azedinha',benef:{despolpa:1},comp:'recalcitrante',dorm:null,germ:[3,5],gb:.7,semeio:'direta',cresc:24,porM:200,preco:8,kg:'≈ 1 mil',cor:'#3E8A44',fr:'#F2B030',zona:'mata',forma:'copa',folha:['simples','#3E8A44'],sem:'#A08A60',folhaTxt:'Simples e aveludada',dica:'Fruta perfumada e ácida, ótima para sucos. Atrai muitas aves para o pomar.'},
 cambuci:{nome:'Cambuci',ci:'Campomanesia phaea',bioma:'Mata Atlântica (Serra do Mar)',g:'NP',frut:[0,1,2],fruto:'Fruto verde em forma de pião',benef:{despolpa:1},comp:'recalcitrante',dorm:null,germ:[3,6],gb:.6,semeio:'direta',cresc:26,porM:200,preco:10,kg:'≈ 15 mil',cor:'#3A7A3A',fr:'#8AB84A',zona:'mata',forma:'copa',folha:['simples','#3A7A3A'],sem:'#8A7A50',status:'Vulnerável',folhaTxt:'Simples, com nervuras marcadas',dica:'O fruto lembra uma moringa de barro e deu nome a um bairro de São Paulo. Hoje é raro na mata.'}
};
Object.assign(SP,SP_FRUTAS);for(const s in SP_FRUTAS){NOVAS.push(s);FOLHA[s]=SP[s].folha;SEMCOR[s]=SP[s].sem}
// Na mata, as frutíferas ficam em lugares livres sorteados uma vez (não muda o mapa original).
(function(){const sc=SCN.mata,r=mulberry(4040);
 for(const s of Object.keys(SP_FRUTAS))for(let g=1;g<=2;g++){for(let k=0;k<2000;k++){const x=2+Math.floor(r()*(sc.W-5)),y=2+Math.floor(r()*(sc.H-5));if(y>=10&&y<=16)continue;
  let ok=true;for(let yy=y-1;yy<y+3&&ok;yy++)for(let xx=x-1;xx<x+3;xx++){const ch=sc.t[yy*sc.W+xx];if('Twpr'.includes(ch)){ok=false;break}}
  if(!ok||sc.base.some(o=>o.k==='arvore'&&Math.abs(o.x-x)<3&&Math.abs(o.y-y)<3)||sc.raras.some(o=>Math.abs(o.x-x)<3&&Math.abs(o.y-y)<3))continue;
  sc.base=sc.base.filter(o=>!(o.k==='deco'&&o.x<x+3&&o.x+o.w>x-1&&o.y<y+3&&o.y+o.h>y-1)); // abre espaço tirando pedras e troncos
  sc.base.push({k:'arvore',sp:s,grupo:g,id:'mata:'+s+g,x,y,w:2,h:2,act:1});break}}
 sc.objs=sc.base.concat(sc.raras.filter(o=>G&&G.nivel>=SP[o.sp].raro)).concat(sc.extra||[]);sc.recalc()})();
// frutas comestíveis: energia, efeito e validade na mochila (dias)
const FRUTAS={
 pitanga:[5,'folego',2],grumixama:[6,'pressa',2],araca:[6,'sorte',3],caju:[10,'fresco',2],cagaita:[-5,null,2],mangaba:[8,null,2],umbu:[8,'fresco',4],juazeiro:[4,null,4],jatoba:[6,'folego',8],
 inga:[5,null,2],pequi:[12,'folego',4],jeriva:[4,null,5],buriti:[10,'fresco',4],jucara:[10,'folego',2],jenipapo:[8,'folego',4],oiti:[10,null,3],jabuticaba:[6,'sorte',2],uvaia:[6,'fresco',2],cambuci:[6,'pressa',3]};
const EFEITO={sorte:['Sorte','+20% de sementes nas coletas'],folego:['Fôlego','tarefas cansam 15% menos'],fresco:['Frescor','o calor não cansa mais'],pressa:['Pressa','anda 10% mais rápido']};
for(const [s,[en,ef,d]] of Object.entries(FRUTAS)){BOLSA['f_'+s]={n:`${SP[s].nome} (fruta)`,pilha:10,c:0,venda:Math.max(2,Math.round(SP[s].preco/2)),t:`${en<0?`Cuidado: ${en} de energia (solta o intestino!)`:`+${en} de energia`}${ef?`. Efeito: ${EFEITO[ef][1]}`:''}. Estraga em ${d} dia(s) fora da geladeira. Depois de comer, sobram as sementes.`,en,fruta:s,ef,dias:d};
 BOLSA['p_'+s]={n:`${SP[s].nome} (passada)`,pilha:10,c:0,t:'Passou do ponto: não dá mais para comer, mas as sementes ainda servem.',podre:s}}
const buff=k=>!!(G&&G.buffs&&G.buffs[k]===G.dia);
function sorteMult(){return 1+(buff('sorte')?.2:0)+(G&&G.oferenda===G.dia?.15:0)}
function darSementes(sp,n){if(n<=0)return false;const ex=G.lotes.find(l=>l.local==='mochila'&&l.fase==='sementes'&&l.sp===sp&&l.inicio===G.dia);
 if(ex){ex.qtd+=n;return true}if(livresMochila()<=0){toast('Mochila cheia: as sementes ficaram para trás.');return false}addLote({sp,fase:'sementes',qtd:n,viab:.8,matrizes:1,local:'mochila'});registrarColeta(sp,true);return true}
function comerFruta(k){const B=BOLSA[k],s=B.fruta;if(!(G.bolsa[k]>0))return;G.bolsa[k]--;G.energia=clamp(G.energia+B.en,0,enMax());sfx('comer');
 juiceTexto(`${B.en>0?'+':''}${B.en} energia`,B.en>0?'#6CC24A':'#E8402A');if(B.ef){G.buffs=G.buffs||{};G.buffs[B.ef]=G.dia;juiceTexto(EFEITO[B.ef][0]+'!','#F2C230');toast(`${EFEITO[B.ef][0]}: ${EFEITO[B.ef][1]} até o fim do dia.`,3500)}
 if(B.en<0)toast('A cagaita solta o intestino… −5 de energia!',3500);const n=Math.max(1,Math.round(SP[s].porM/40));darSementes(s,n);hud()}
function tirarSementes(k){const s=BOLSA[k].podre;if(!(G.bolsa[k]>0))return;G.bolsa[k]--;sfx('pop');darSementes(s,Math.max(1,Math.round(SP[s].porM/40)))}
// guardar frutas na mochila com data, para saber quando estragam
function guardarFruta(s,n){const k='f_'+s;if(!(G.bolsa[k]>0)){G.fresco=G.fresco||{};G.fresco[k]=G.dia}return guardarItem(k,n)}
function estragarFrutas(msgs){G.fresco=G.fresco||{};for(const k in G.bolsa){const B=BOLSA[k];if(!B||!B.fruta||!(G.bolsa[k]>0))continue;if(G.dia-(G.fresco[k]??G.dia)>=B.dias){const n=G.bolsa[k];G.bolsa[k]=0;G.bolsa['p_'+B.fruta]=(G.bolsa['p_'+B.fruta]||0)+n;msgs.push(`${n} fruta(s) de ${SP[B.fruta].nome} passaram do ponto na mochila.`)}}}
// colher frutas na árvore (em vez do mini-jogo de sementes)
{const ca0=coletarArvore;coletarArvore=function(o){
 if(o.k!=='arvore'||!FRUTAS[o.sp]||!emSafra(o.sp)||!temFruto(o.sp)||G.coletados[o.id])return ca0(o);
 sheet(`${SP[o.sp].nome}`,`<p>A árvore está carregada. O que você quer fazer?</p><p class="sm dim">Frutas: ${BOLSA['f_'+o.sp].t}</p>`,[
  {t:'Colher frutas para comer',cls:'y',f:()=>{if(!cansa(3))return;const n=ri(3,5);if(!guardarFruta(o.sp,n))return toast('Mochila cheia.');G.coletados[o.id]=1;OUT.clear();fecharSheet();usar('cesto');sfx('coleta');burst(G.px*TS,G.py*TS-20,12,[SP[o.sp].fr,'#3E9A3E'],{tipo:'folha',up:50});juiceTexto(`+${n} ${SP[o.sp].nome.toLowerCase()}`,'#F2C230');ganhaXP(3);if(G.est)G.est.frutas=(G.est.frutas||0)+n}},
  {t:'Coletar sementes (mini-jogo)',f:()=>{fecharSheet();ca0(o)}}])}}
{const ac0=aposColeta;aposColeta=function(sp,r){if(G.est)G.est.coletas=(G.est.coletas||0)+1;if(!FRUTAS[sp]||!r||r.ripe<4)return;const n=Math.min(3,Math.floor(r.ripe/4));if(guardarFruta(sp,n))juiceTexto(`+${n} frutas`,'#F2C230')}}
{const nd0=novoDiaExtra;novoDiaExtra=function(msgs){nd0(msgs);estragarFrutas(msgs)}}

/* ---------- cozinha, geladeira e fogão a gás ---------- */
LOJA.movel.push(['cozinha','Cozinha (pia e bancada)',350,1,'Reforma com pia e bancada: libera receitas com frutas e a compra da geladeira e do fogão a gás.'],
 ['geladeira','Geladeira',900,2,'Guarda até 40 frutas sem estragar. Precisa da cozinha.'],
 ['fogaogas','Fogão a gás',500,2,'Cozinha mais rápido e faz doces de fruta, que dão energia e efeito por 2 dias. Precisa da cozinha.']);
for(const [id,n,c,nv,t] of LOJA.movel.slice(-3))ITEM[id]={id,n,c,nv,t,cat:'movel'};
Object.assign(MOV,{cozinha:{w:2,h:1},geladeira:{w:1,h:2},fogaogas:{w:1,h:1}});
SCN.casa.todos.push({k:'movel',m:'cozinha',item:'cozinha',x:7,y:7,w:2,h:1,act:1},{k:'movel',m:'geladeira',item:'geladeira',x:9,y:6,w:1,h:2,act:1},{k:'movel',m:'fogaogas',item:'fogaogas',x:2,y:7,w:1,h:1,act:1});
{const dm0=drawMovelRaw;drawMovelRaw=function(c,m,X,Y){
 if(m==='cozinha'){R(c,'#5A3414',X,Y+2,32,14);R(c,'#E8E0D0',X,Y,32,5);R(c,'#C8C0B0',X,Y+4,32,1);R(c,'#9AB8C8',X+4,Y+1,10,3);R(c,'#7A7A7A',X+8,Y-3,2,4);for(let i=0;i<3;i++)R(c,'#8A5A2A',X+18+i*4,Y+7,3,6);R(c,'#E8402A',X+24,Y-2,3,2);R(c,'#F2C230',X+28,Y-2,3,2);return}
 if(m==='geladeira'){R(c,'#D8DDE0',X+1,Y,14,31);R(c,'#F4F6F8',X+2,Y+1,12,29);R(c,'#B8BEC4',X+2,Y+11,12,1);R(c,'#8A9098',X+11,Y+4,1,5);R(c,'#8A9098',X+11,Y+15,1,8);R(c,'#E8402A',X+4,Y+3,2,2);R(c,'#3E9A3E',X+6,Y+5,2,2);return}
 if(m==='fogaogas'){R(c,'#D8DDE0',X+1,Y+1,14,15);R(c,'#2A2A2A',X+2,Y+2,12,5);R(c,'#5A5A5A',X+3,Y+3,3,3);R(c,'#5A5A5A',X+9,Y+3,3,3);R(c,'#3A3A3A',X+3,Y+9,10,5);R(c,'#8A8A8A',X+4,Y+10,8,1);return}
 dm0(c,m,X,Y)}}
{const am0=acaoMovel;acaoMovel=function(o){if(o.m==='geladeira')return abrirGeladeira();if(o.m==='cozinha'||o.m==='fogaogas')return abrirCozinha();return am0(o)}}
{const ro0=rotulo;rotulo=function(o){if(o.k==='movel'&&o.m==='geladeira')return 'Geladeira';if(o.k==='movel'&&o.m==='cozinha')return 'Cozinha';if(o.k==='movel'&&o.m==='fogaogas')return 'Fogão a gás';return ro0(o)}}
function abrirGeladeira(){G.gel=G.gel||{};G.gelResta=G.gelResta||{};const tot=Object.values(G.gel).reduce((a,b)=>a+b,0);
 SHEETFN.guardar=ds=>{const k=ds.k;if(!(G.bolsa[k]>0)||tot>=40)return;const B=BOLSA[k],resta=B.dias-(G.dia-(G.fresco[k]??G.dia));G.bolsa[k]--;G.gel[k]=(G.gel[k]||0)+1;G.gelResta[k]=Math.min(G.gelResta[k]??99,Math.max(1,resta));abrirGeladeira()};
 SHEETFN.pegar=ds=>{const k=ds.k;if(!(G.gel[k]>0))return;if(!cabeItem(k))return toast('Mochila cheia.');const B=BOLSA[k];if(!(G.bolsa[k]>0)){G.fresco=G.fresco||{};G.fresco[k]=G.dia-(B.dias-(G.gelResta[k]||B.dias))}G.gel[k]--;G.bolsa[k]=(G.bolsa[k]||0)+1;abrirGeladeira()};
 const naMoch=Object.keys(G.bolsa).filter(k=>BOLSA[k]&&BOLSA[k].fruta&&G.bolsa[k]>0),naGel=Object.keys(G.gel).filter(k=>G.gel[k]>0);
 sheet(`Geladeira · ${tot}/40`,`<p class="sm">Na geladeira as frutas não estragam. Leve só o que vai comer.</p>
 <h3>Na geladeira</h3>${naGel.length?`<div class="grid">${naGel.map(k=>`<div class="card"><b>${BOLSA[k].n} ×${G.gel[k]}</b><button data-fn="pegar" data-k="${k}">Pegar 1</button></div>`).join('')}</div>`:'<p class="sm dim">Vazia.</p>'}
 <h3>Na mochila</h3>${naMoch.length?`<div class="grid">${naMoch.map(k=>`<div class="card"><b>${BOLSA[k].n} ×${G.bolsa[k]}</b><span class="sm dim">estraga em ${Math.max(0,BOLSA[k].dias-(G.dia-(G.fresco[k]??G.dia)))} dia(s)</span><button data-fn="guardar" data-k="${k}" ${tot>=40?'disabled':''}>Guardar 1</button></div>`).join('')}</div>`:'<p class="sm dim">Nenhuma fruta na mochila.</p>'}`)}
// receitas novas na cozinha (somam às do fogão a lenha)
{const ac0=abrirCozinha;abrirCozinha=function(){
 if(!tem('cozinha'))return ac0();
 const frutas=Object.keys(G.bolsa).filter(k=>BOLSA[k]&&BOLSA[k].fruta&&BOLSA[k].en>0&&G.bolsa[k]>0),difs=frutas.length,tres=frutas.find(k=>G.bolsa[k]>=3);
 SHEETFN.salada=()=>{if(difs<2)return;G.bolsa[frutas[0]]--;G.bolsa[frutas[1]]--;const efs=[BOLSA[frutas[0]].ef,BOLSA[frutas[1]].ef].filter(Boolean);G.energia=Math.min(enMax(),G.energia+30);G.buffs=G.buffs||{};efs.forEach(e=>G.buffs[e]=G.dia);passaTempo(tem('fogaogas')?10:20);sfx('comer');juiceTexto('+30 energia','#6CC24A');efs.forEach(e=>juiceTexto(EFEITO[e][0]+'!','#F2C230'));abrirCozinha()};
 SHEETFN.doce=()=>{if(!tem('fogaogas')||!tres)return;G.bolsa[tres]-=3;const ef=BOLSA[tres].ef;G.energia=Math.min(enMax(),G.energia+45);if(ef){G.buffs=G.buffs||{};G.buffs[ef]=G.dia;G.buffDoce={k:ef,ate:G.dia+1}}passaTempo(20);sfx('comer');juiceTexto('+45 energia','#6CC24A');abrirCozinha()};
 sheet('Cozinha',`<p class="sm">Com a cozinha, as frutas viram receitas que dão mais energia e juntam os efeitos.</p><div class="grid">
 <div class="card"><b>Salada de frutas</b><span class="sm">2 frutas diferentes → +30 de energia e os efeitos das duas. Você tem ${difs} tipo(s).</span><button class="y" data-fn="salada" ${difs<2?'disabled':''}>Preparar</button></div>
 <div class="card"><b>Doce de fruta</b><span class="sm">3 frutas iguais → +45 de energia; o efeito dura até amanhã. ${tem('fogaogas')?'':'Precisa do fogão a gás.'}</span><button data-fn="doce" ${!tem('fogaogas')||!tres?'disabled':''}>Cozinhar</button></div>
 </div><div class="row"><button data-fn="lenha">Fogão a lenha: café, almoço e suco</button></div>`);SHEETFN.lenha=()=>ac0()}}
{const nd0=novoDiaExtra;novoDiaExtra=function(msgs){nd0(msgs);if(G.buffDoce&&G.buffDoce.ate===G.dia){G.buffs=G.buffs||{};G.buffs[G.buffDoce.k]=G.dia;G.buffDoce=null;msgs.push('O doce de ontem ainda faz efeito hoje.')}}}
// mochila: botões de comer fruta e tirar sementes das passadas
{const am0=abrirMochila;abrirMochila=function(){am0();const s=document.getElementById('sheet');
 SHEETFN.comerF=ds=>{comerFruta(ds.k);abrirMochila()};SHEETFN.sementesP=ds=>{tirarSementes(ds.k);abrirMochila()};
 s.querySelectorAll('.slotm').forEach(el=>{const b=el.querySelector('b');if(!b)return;const k=Object.keys(BOLSA).find(k=>(BOLSA[k].fruta||BOLSA[k].podre)&&b.textContent.startsWith(BOLSA[k].n));if(!k)return;const row=el.querySelector('.row')||el.appendChild(Object.assign(document.createElement('div'),{className:'row'}));
  [...row.querySelectorAll('[data-fn=usar]')].forEach(x=>x.remove());row.insertAdjacentHTML('afterbegin',BOLSA[k].fruta?`<button data-fn="comerF" data-k="${k}">Comer</button>`:`<button data-fn="sementesP" data-k="${k}">Tirar sementes</button>`)});
 const ef=Object.keys(EFEITO).filter(buff);if(ef.length)s.querySelector('.bb').insertAdjacentHTML('afterbegin',`<p class="aviso" style="border-color:#2E7A2A;background:#E8F4D8;color:#1E4A1A">Efeitos de hoje: ${ef.map(e=>`<b>${EFEITO[e][0]}</b> (${EFEITO[e][1]})`).join(' · ')}</p>`)}}
