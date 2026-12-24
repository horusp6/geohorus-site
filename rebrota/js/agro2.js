"use strict";
/* ---------- agrofloresta sintrópica editável (versão 1.5.0) ----------
   Princípios da agricultura sintrópica (Ernst Götsch), simplificados para o jogo:
   - Sucessão: plantas de ciclo curto (placenta: feijão, milho, abóbora) abrem caminho para as secundárias
     (mandioca, mamão, abacaxi, banana, café) e para as árvores de clímax (nativas). Consórcio com várias
     fases da sucessão por perto faz tudo crescer mais.
   - Estratos: misturar plantas de alturas diferentes (rasteiro, baixo, médio, alto, emergente) por perto.
   - Poda e cobertura ("chop and drop"): podar bananeiras, mamoeiros, árvores e a adubação verde
     joga matéria orgânica no chão e aumenta a fertilidade dos canteiros vizinhos.
   - Solo vivo: cada canteiro tem fertilidade. Colher gasta; poda, adubação verde, esterco e galinhas devolvem.
   O jogador faz os canteiros e os caminhos com a enxada, do jeito que quiser. */
const SUCESSAO={feijao:'placenta',milho:'placenta',abobora:'placenta',adverde:'placenta',mandioca:'secundaria',abacaxi:'secundaria',mamao:'secundaria',banana:'secundaria',cafe:'secundaria',nat:'climax'};
CULT.adverde={n:'Feijão-de-porco (adubação verde)',e:'baixo',dias:8,custo:0,venda:0,t:'Leguminosa que fixa nitrogênio. Quando pronta, pode no lugar: vira adubo para os canteiros em volta.',semente:'adverde'};
const AW=44,AH=30,AX=21; // tamanho da área e coluna da entrada
function buildAgro2(){const t=[];for(let y=0;y<AH;y++)for(let x=0;x<AW;x++){let c='g';if(x===0||y===0||x===AW-1||y===AH-1)c='T';t.push(c)}
 for(const y of [3,4])for(let x=AW-7;x<AW;x++)t[y*AW+x]='p'; // entrada pela direita (1.8.4): o viveiro fica a leste
 const sc={W:AW,H:AH,t,solid:new Uint8Array(AW*AH),objs:[],nome:'agro',labels:[['VIVEIRO ►',AW-4.2,2.6],['AGROFLORESTA',AX+.9,3.75]]};
 sc.recalc=()=>{sc.solid.fill(0);sc.t.forEach((c,i)=>{if(c==='T')sc.solid[i]=1});for(const o of sc.objs)if(o.solid!==false)solidRect(sc,o)};return sc}
SCN.agro=buildAgro2();
// converte o save antigo (canteiros fixos numerados) para o novo (canteiros por posição)
function migrarAgro(){const A=G.agro;if(A.v2)return;A.bed={};A.cam={};A.fert={};const np={};let i=0;
 for(const y of [5,7,10,12])for(const x of [3,4,5,6,7,8,9,14,15,16,17,18,19,20]){const k=(x+10)+','+(y+6);A.bed[k]=1;if(A.p&&A.p[i])np[k]=A.p[i];i++}
 if(!A.comprado){A.bed={};for(let x=18;x<26;x++)A.bed[x+',8']=1}A.p=np;A.v2=1;A.galinhas=A.galinhas||0}
function aplicarAgro(){const sc=SCN.agro,A=G.agro;sc.t=sc.t.map((c,i)=>{const x=i%AW,y=(i-x)/AW;if(c==='T'||((y===3||y===4)&&x>=AW-7))return c;const k=x+','+y;return A.bed[k]?'R':A.cam[k]?'p':'g'});
 sc.objs=Object.keys(A.bed).map(k=>{const [x,y]=k.split(',').map(Number);return{k:'agro',i:k,x,y,w:1,h:1,act:1,solid:false}});
 sc.objs.push({k:'placaagro',x:AX+3,y:2,w:1,h:1,act:1});if(A.galinheiro)sc.objs.push({k:'galinheiro',x:AX-5,y:3,w:3,h:2,act:1});sc.recalc();if(scene===sc)buildBg()}
{const g0=garantirExtra;garantirExtra=function(){g0();G.agro=G.agro||{comprado:false,p:{}};migrarAgro();G.agro.fert=G.agro.fert||{};G.agro.cam=G.agro.cam||{};aplicarAgro()}}
const fertDe=k=>G.agro.fert[k]??40;
const vizinhos=(k,r=2,canteiros)=>{const [x,y]=k.split(',').map(Number),out=[];for(let dy=-r;dy<=r;dy++)for(let dx=-r;dx<=r;dx++){const kk=(x+dx)+','+(y+dy);if(kk!==k&&(canteiros?G.agro.bed[kk]:G.agro.p[kk]))out.push(kk)}return out};
function estratoDe(p){return p.c==='nat'?(SP[p.sp].g==='P'?'alto':'emergente'):CULT[p.c].e}
function multLocal(k){const p=G.agro.p[k],viz=vizinhos(k).map(kk=>G.agro.p[kk]),est=new Set(viz.map(estratoDe).concat(p?[estratoDe(p)]:[])),suc=new Set(viz.map(q=>SUCESSAO[q.c]).concat(p?[SUCESSAO[p.c]]:[]));
 return (1+.1*Math.max(0,est.size-1))*(suc.size>=3?1.15:suc.size===2?1.05:1)*(.7+fertDe(k)/100*.6)*(skl('manejo')?1.05:1)}
function agroNoite(msgs){const A=G.agro;for(const k in A.p){const p=A.p[k];if(!p||p.prog>=1)continue;const dias=p.c==='nat'?30:CULT[p.c].dias;const sombra=vizinhos(k).some(kk=>['alto','emergente'].includes(estratoDe(A.p[kk])));
  p.prog=Math.min(1,p.prog+multLocal(k)/dias*(G.clima==='calor'&&!sombra?.7:1));if(p.prog>=1&&p.c!=='nat'&&p.c!=='adverde')msgs.push(`Agrofloresta: ${CULT[p.c].n} pronto para colher.`)}
 // galinhas ciscam: adubam canteiros e põem ovos
 if(A.galinheiro&&A.galinhas>0){const ks=Object.keys(A.bed);for(let i=0;i<A.galinhas;i++){const k=pick(ks);if(k)A.fert[k]=Math.min(100,fertDe(k)+4)}A.ovos=Math.min(20,(A.ovos||0)+[...Array(A.galinhas)].filter(()=>Math.random()<.6).length)}}
// colher gasta um pouco do solo
{const ca0=colheitaAgro;colheitaAgro=function(p,val){ca0(p,val);const k=Object.keys(G.agro.p).find(k=>G.agro.p[k]===p)||null;if(k)G.agro.fert[k]=Math.max(10,fertDe(k)-8)}}

/* ---------- fazer canteiros e caminhos com a enxada ---------- */
OBJ_DIN.push(()=>{if(scene.nome!=='agro'||!G.agro.comprado)return[];const v=DIRV[G.dir],x=Math.floor(G.px+v[0]*.9),y=Math.floor(G.py-.3+v[1]*.9),k=x+','+y;
 if(x<1||y<3||x>AW-2||y>AH-2||G.agro.bed[k]||SCN.agro.solid[y*AW+x])return[];return[{k:'agrotile',key:k,x,y,w:1,h:1,act:1,cam:!!G.agro.cam[k]}]});
DESENHO_OBJ.agrotile=(c,o,t)=>{const X=o.x*TS,Y=o.y*TS;if(Math.floor(t*3)%2){c.strokeStyle='rgba(255,244,214,.7)';c.setLineDash([2,2]);c.strokeRect(X+1.5,Y+1.5,13,13);c.setLineDash([])}};
ROTULO_OBJ.agrotile=o=>tem('enxada')||tem('enxadaaco')?(o.cam?'Caminho: transformar em canteiro':'Enxada: abrir canteiro (ou caminho)'):'Precisa de enxada para abrir canteiros';
ACAO_OBJ.agrotile=o=>{if(!tem('enxada')&&!tem('enxadaaco'))return toast('Compre uma enxada na Agropecuária.');
 const fazer=tipo=>{if(!cansa(tem('enxadaaco')?1.5:3))return;delete G.agro.cam[o.key];if(tipo==='bed'){G.agro.bed[o.key]=1;G.agro.fert[o.key]=G.agro.fert[o.key]??40}else G.agro.cam[o.key]=1;usar('enxada');sfx('capina');passaTempo(6);aplicarAgro();fecharSheet()};
 sheet('Enxada',`<p class="sm">O que fazer neste pedaço de chão?</p><p class="sm dim">Dica sintrópica: linhas de canteiros com árvores entremeadas e caminhos estreitos aproveitam bem a área.</p>`,[{t:'Abrir canteiro',cls:'y',f:()=>fazer('bed')},{t:'Fazer caminho',f:()=>fazer('cam')}])};
// no canteiro vazio: além de plantar, dá para desfazer; nas plantas grandes: podar
{const ab0=abrirAgro;abrirAgro=function(o){ab0(o);const k=o.i,p=G.agro.p[k],sh=document.getElementById('sheet');if(sh.hidden)return;const row=sh.querySelector('.bb');sh.querySelector('[data-k=adverde]')?.closest('.card')?.remove();if(p&&p.c==='adverde')[...sh.querySelectorAll('button')].filter(b=>b.textContent==='Colher').forEach(b=>b.remove());
 row.insertAdjacentHTML('afterbegin',`<p class="sm">Solo do canteiro: <b>${Math.round(fertDe(k))}%</b> de fertilidade · crescimento aqui: <b>${pct(multLocal(k))}</b></p>`);
 if(!p){row.insertAdjacentHTML('beforeend',`<div class="row">${G.bolsa.adverde>0?'<button data-ag="verde">Plantar adubação verde (feijão-de-porco)</button>':''}${G.bolsa.ad_esterco>0?'<button data-ag="esterco">Pôr esterco (+20 de fertilidade)</button>':''}<button data-ag="desfazer">Desfazer canteiro</button></div>`)}
 else if(p.prog>=.6&&['banana','mamao','nat','adverde'].includes(p.c))row.insertAdjacentHTML('beforeend','<div class="row"><button class="y" data-ag="podar">Podar e cobrir o solo (matéria orgânica)</button></div>');
 sh.querySelectorAll('[data-ag]').forEach(b=>b.onclick=ev=>{ev.stopPropagation();const a=b.dataset.ag;
  if(a==='desfazer'){delete G.agro.bed[k];aplicarAgro();fecharSheet();return}
  if(a==='verde'){if(!cansa(2))return;G.bolsa.adverde--;G.agro.p[k]={c:'adverde',prog:0};fecharSheet();toast('Feijão-de-porco plantado: em 8 dias, pode no lugar.');return}
  if(a==='esterco'){G.bolsa.ad_esterco--;G.agro.fert[k]=Math.min(100,fertDe(k)+20);sfx('pop');fecharSheet();return}
  if(a==='podar'){if(!cansa(4))return;const v=vizinhos(k,2,true).concat([k]);for(const kk of v)G.agro.fert[kk]=Math.min(100,fertDe(kk)+(p.c==='adverde'?18:12));
   if(p.c==='adverde')delete G.agro.p[k];else p.prog=Math.max(.35,p.prog-.4);usar('facao');sfx('capina');burst(G.px*TS,G.py*TS-10,18,['#6A9A3A','#8AB858','#7A5030'],{tipo:'folha',up:40});ganhaXP(5);if(G.hoje)G.hoje.capinas++;fecharSheet();toast('Poda feita: a matéria orgânica cobre o solo e alimenta os canteiros em volta.',4000)}})}}

/* ---------- galinhas ---------- */
DESENHO_OBJ.galinheiro=(c,o,t)=>{const X=o.x*TS,Y=o.y*TS;R(c,'rgba(0,0,0,.2)',X,Y+30,48,3);R(c,'#8A5A2A',X+2,Y+8,44,22);R(c,'#B87A40',X+2,Y+8,44,3);R(c,'#7A2A1A',X-2,Y,52,9);R(c,'#9A3A22',X-2,Y,52,2);R(c,'#3A2412',X+18,Y+16,12,14);
 for(let i=0;i<Math.min(6,G.agro.ovos||0);i++)R(c,'#F4EFE0',X+6+i*5,Y+26,3,3)};
ROTULO_OBJ.galinheiro=()=>`Galinheiro (${G.agro.galinhas} galinhas, ${G.agro.ovos||0} ovos)`;
ACAO_OBJ.galinheiro=()=>{const A=G.agro,cG=45;
 SHEETFN.galinha=()=>{if(G.din<cG||A.galinhas>=8)return;gastar(cG);A.galinhas++;sfx('compra');ACAO_OBJ.galinheiro()};
 SHEETFN.ovos=()=>{const n=Math.min(A.ovos||0,10);if(!n)return;if(!guardarItem('ovo',n))return toast('Mochila cheia.');A.ovos-=n;sfx('coleta');juiceTexto(`+${n} ovos`,'#F4EFE0');ACAO_OBJ.galinheiro()};
 sheet('Galinheiro',`<p class="sm">As galinhas ciscam a agrofloresta, comem insetos e adubam o solo. Põem ovos quase todo dia.</p><p>Galinhas: <b>${A.galinhas}</b>/8 · ovos no ninho: <b>${A.ovos||0}</b></p>`,[{t:'Pegar os ovos',cls:'y',dis:!A.ovos,f:SHEETFN.ovos},{t:`Comprar galinha caipira · ${brl(cG)}`,dis:G.din<cG||A.galinhas>=8,f:SHEETFN.galinha}])};
BOLSA.ovo={n:'Ovo caipira',pilha:12,c:0,venda:2,en:8,t:'Ovo das suas galinhas: +8 de energia ou venda.'};
{const pa0=agroInfo;agroInfo=function(){const A=G.agro;
 SHEETFN.galinheiroC=()=>{if(G.din<450||G.nivel<3)return;gastar(450);A.galinheiro=1;A.galinhas=2;aplicarAgro();sfx('compra');fecharInfo();toast('Galinheiro pronto, com 2 galinhas caipiras!')};
 abrirInfo('Agrofloresta sintrópica',`<p>Na agricultura sintrópica a roça imita a floresta: muitas plantas juntas, de alturas e fases diferentes, e poda frequente que devolve matéria orgânica ao solo.</p>
 <ul class="sm"><li><b>Sucessão:</b> feijão, milho e abóbora (curtos) → mandioca, mamão, abacaxi, banana, café → árvores nativas. Três fases por perto: +15%.</li><li><b>Estratos:</b> alturas diferentes por perto: +10% por estrato a mais.</li><li><b>Poda:</b> pode bananeira, mamoeiro, árvores e adubação verde: os canteiros em volta ficam mais férteis.</li><li><b>Solo:</b> colher gasta fertilidade; esterco, poda, feijão-de-porco e galinhas devolvem.</li></ul>
 <p class="sm">Use a <b>enxada</b> no chão para abrir canteiros e caminhos onde quiser.</p>${A.galinheiro?'':`<div class="row"><button data-fn="galinheiroC" class="y" ${G.din<450||G.nivel<3?'disabled':''}>Construir galinheiro com 2 galinhas · R$ 450${G.nivel<3?' (nível 3)':''}</button></div>`}`)}}
// galinhas andando (reaproveitam o desenho da galinha-d'angola dos pets)
const GAL=[];
{const up0=updateGente;updateGente=function(dt){up0(dt);if(!G||scene.nome!=='agro'||!G.agro.galinheiro)return;while(GAL.length<G.agro.galinhas)GAL.push({x:rnd(AX-6,AX+6),y:rnd(5,12),alvo:null,t:0,dir:1,mov:0});GAL.length=Math.min(GAL.length,G.agro.galinhas);
 for(const g of GAL){g.t-=dt;if(g.t<=0){g.t=rnd(1,4);g.alvo=Math.random()<.4?null:[clamp(g.x+rnd(-3,3),2,AW-3),clamp(g.y+rnd(-2,2),4,AH-3)]}if(g.alvo){const dx=g.alvo[0]-g.x,dy=g.alvo[1]-g.y,d=Math.hypot(dx,dy);if(d<.1){g.alvo=null;g.mov=0}else{g.x+=dx/d*Math.min(d,1.6*dt);g.y+=dy/d*Math.min(d,1.6*dt);g.mov=1;g.dir=dx>0?1:-1}}else g.mov=0}}}
{const dpa=drawPradArea;drawPradArea=function(c,t){dpa(c,t);if(scene.nome!=='agro')return;for(const g of GAL){const x=Math.round(g.x*TS),y=Math.round(g.y*TS);R(c,'rgba(0,0,0,.2)',x-4,y-1,8,2);drawPetRaw(c,'galinha',x,y,g.dir,g.mov,t)}}}

{const dc0=drawCultRaw;drawCultRaw=function(c,cx,gy,k,st,sp){if(k!=='adverde')return dc0(c,cx,gy,k,st,sp);const h=4+st*4;R(c,'#5A7A3A',cx,gy-h,1,h);for(let i=0;i<=st;i++){R(c,'#4E9A3C',cx-4,gy-h+2+i*3,4,2);R(c,'#4E9A3C',cx+1,gy-h+3+i*3,4,2)}if(st>=2)R(c,'#C878C8',cx-1,gy-h-1,3,2)}}
