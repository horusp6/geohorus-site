"use strict";
/* ---------- Agropecuária Semear, adubos na mochila e irrigação montável (versão 1.5.0) ----------
   - A Agropecuária fica na vila, ao norte do viveiro. Vende adubos e insumos (que vão para a mochila),
     ferramentas e as peças da irrigação. O catálogo do computador fica só com móveis, decoração, pets e reformas.
   - Para adubar um lote é preciso levar o adubo na mochila até o canteiro ou a bancada.
   - Irrigação automática (meio e fim de jogo): bomba na caixa-d'água + controlador; depois o jogador
     instala os canos, um trecho de cada vez, andando da caixa-d'água até cada área, e põe um aspersor
     em cada canteiro/bancada. Com tudo ligado, a área é regada sozinha toda manhã. */
const ADUBOS={
 esterco:{n:'Esterco curtido (saco)',c:8,f:1.2,d:8,t:'Barato e de efeito lento: +20% de crescimento por 8 dias.'},
 humus:{n:'Húmus de minhoca (saco)',c:14,f:1.25,d:7,t:'Melhora o substrato: +25% de crescimento por 7 dias.'},
 npk:{n:'Adubo NPK (1 kg)',c:18,f:1.3,d:6,t:'Adubo químico de cobertura: +30% de crescimento por 6 dias.'},
 bokashi:{n:'Bokashi (saco)',c:24,f:1.35,d:5,t:'Composto fermentado: +35% de crescimento por 5 dias.'},
 lento:{n:'Adubo de liberação lenta',c:35,f:1.22,d:16,t:'Solta nutrientes aos poucos: +22% de crescimento por 16 dias.'}};
for(const [k,A] of Object.entries(ADUBOS))BOLSA['ad_'+k]={n:A.n,pilha:10,c:A.c,t:A.t,adubo:k};
BOLSA.isca.c=10;BOLSA.adverde={n:'Sementes de feijão-de-porco',pilha:20,c:5,t:'Adubação verde para a agrofloresta: cobre o solo e fixa nitrogênio.'};
const IRR={bomba:{n:'Bomba-d’água',c:2500,nv:6,t:'Instalada na caixa-d’água. Sem ela, a irrigação não funciona.'},timer:{n:'Controlador com timer',c:700,nv:6,t:'Liga a irrigação sozinho toda manhã.'},cano:{n:'Cano PVC (1 trecho)',c:12,nv:6,t:'Um trecho de cano: instale andando da caixa-d’água até a área.',bolsa:1},aspersor:{n:'Aspersor',c:90,nv:6,t:'Um por canteiro ou bancada. Instale chegando perto e apertando A.',bolsa:1}};
BOLSA.cano={n:'Canos PVC',pilha:30,c:12,t:IRR.cano.t};BOLSA.aspersor={n:'Aspersores',pilha:10,c:90,t:IRR.aspersor.t};
LOJA.ferr.push(['rocadeira','Roçadeira a motor',1500,5,'Nos projetos de restauração, capina gasta 1 de energia e corta uma área maior.'],['motocoveadora','Motocoveadora',2800,6,'Cava as covas dos projetos de restauração muito mais rápido.']);
for(const [id,n,c,nv,t] of LOJA.ferr.slice(-2))ITEM[id]={id,n,c,nv,t,cat:'ferr'};

let agTab='insumos';
function abrirAgropecuaria(tab){if(tab)agTab=tab;
 SHEETFN.agtab=ds=>abrirAgropecuaria(ds.t);
 SHEETFN.agcompra=ds=>{const k=ds.k,n=+ds.n,B=BOLSA[k],c=B.c*n;if(G.din<c)return toast('Dinheiro insuficiente.');if(!guardarItem(k,n))return toast('Mochila cheia.');gastar(c);sfx('compra');juiceTexto(`+${n} ${B.n.toLowerCase()}`,'#F2C230');abrirAgropecuaria()};
 SHEETFN.agferr=ds=>{const it=ITEM[ds.id];if(G.nivel<it.nv||G.din<it.c||G.tem[it.id])return;gastar(it.c);G.tem[it.id]=1;sfx('compra');log(`Comprou: ${it.n}.`,'good');abrirAgropecuaria()};
 SHEETFN.agirr=ds=>{const k=ds.k,P=IRR[k];if(G.nivel<P.nv||G.din<P.c)return;G.irr=G.irr||{};if(G.irr[k])return;gastar(P.c);G.irr[k]=true;sfx('compra');log(`Comprou: ${P.n}.`,'good');abrirAgropecuaria()};
 SHEETFN.agsaco=ds=>{comprarInsumo(ds.k,+ds.n);abrirAgropecuaria()};
 const tabs=[['insumos','Adubos e insumos'],['ferr','Ferramentas'],['irr','Irrigação']];
 const linhaB=k=>{const B=BOLSA[k];return `<div class="card"><b>${B.n}</b><span class="sm">${B.t}</span><span class="sm dim">Na mochila: ${G.bolsa[k]||0}</span><div class="row"><button data-fn="agcompra" data-k="${k}" data-n="1" ${G.din<B.c?'disabled':''}>1 · ${brl(B.c)}</button><button data-fn="agcompra" data-k="${k}" data-n="5" ${G.din<B.c*5?'disabled':''}>5 · ${brl(B.c*5)}</button></div></div>`};
 let corpo=`<div class="row">${tabs.map(([k,t])=>`<button data-fn="agtab" data-t="${k}" class="${agTab===k?'y':''}">${t}</button>`).join('')}</div><p class="sm">Seu Raul, o dono: "Pode escolher à vontade!" · Caixa: <b class="px">${brl(G.din)}</b> · mochila ${usoMochila()}/${capMochila()}</p>`;
 if(agTab==='insumos')corpo+=`<h3>Adubos (vão na mochila; aplique no lote)</h3><div class="grid">${Object.keys(ADUBOS).map(k=>linhaB('ad_'+k)).join('')}</div>
  <h3>Outros</h3><div class="grid">${['isca','adverde'].map(linhaB).join('')}
  <div class="card"><b>Sacos de 5 L (30 un.)</b><span class="sm">Para mudas grandes. Vão para o galpão.</span><button data-fn="agsaco" data-k="saco" data-n="30" ${G.din<INSUMO.saco.c*30?'disabled':''}>${brl(INSUMO.saco.c*30)}</button></div>
  <div class="card"><b>Vaso de 50 L</b><span class="sm">Para árvores. Vai para o galpão.</span><button data-fn="agsaco" data-k="vaso" data-n="1" ${G.din<INSUMO.vaso.c?'disabled':''}>${brl(INSUMO.vaso.c)}</button></div></div>`;
 if(agTab==='ferr')corpo+=`<div class="grid">${LOJA.ferr.map(([id])=>ITEM[id]).sort((a,b)=>a.c-b.c).map(it=>{const own=G.tem[it.id],lock=G.nivel<it.nv;return `<div class="card"><div class="row" style="flex-wrap:nowrap;align-items:flex-start"><canvas class="itc" width="48" height="48" data-it="${it.id}"></canvas><div><h3>${it.n}</h3><p class="sm">${it.t}</p></div></div>${own?'<span class="tag g">Comprado</span>':lock?`<span class="tag">Nível ${it.nv}</span>`:`<button class="y" data-fn="agferr" data-id="${it.id}" ${G.din<it.c?'disabled':''}>${brl(it.c)}</button>`}</div>`}).join('')}</div>`;
 if(agTab==='irr'){G.irr=G.irr||{};corpo+=`<p class="sm">A irrigação automática é montada por você: compre a bomba e o controlador, depois os canos e aspersores. Na caixa-d'água do viveiro, escolha as áreas e vá instalando os trechos de cano marcados no chão.</p><div class="grid">
  ${['bomba','timer'].map(k=>{const P=IRR[k];return `<div class="card"><b>${P.n}</b><span class="sm">${P.t}</span>${G.irr[k]?'<span class="tag g">Comprado</span>':G.nivel<P.nv?`<span class="tag">Nível ${P.nv}</span>`:`<button class="y" data-fn="agirr" data-k="${k}" ${G.din<P.c?'disabled':''}>${brl(P.c)}</button>`}</div>`}).join('')}
  ${G.nivel>=6?['cano','aspersor'].map(linhaB).join(''):'<p class="sm dim">Canos e aspersores a partir do nível 6.</p>'}</div>`}
 sheet('Agropecuária Semear',corpo);paintIcons(document.getElementById('sheet'));
}
// O catálogo do computador não vende mais ferramentas
{const al0=abrirLoja;abrirLoja=function(tab){if(tab==='ferr'||(!tab&&lTab==='ferr'))tab='deco';al0(tab);const s=document.getElementById('sheet');s.querySelector('[data-t=ferr]')?.remove();
 s.querySelector('.bb')?.insertAdjacentHTML('afterbegin','<p class="sm dim">Ferramentas, adubos e peças de irrigação: <b>Agropecuária Semear</b>, na vila (caminho ao norte do viveiro).</p>')}}

/* ---------- adubar levando o adubo na mochila ---------- */
function botoesAdubo(l,btns){const tem0=Object.keys(ADUBOS).filter(k=>G.bolsa['ad_'+k]>0);
 if(!tem0.length){btns.push({t:'Adubar (sem adubo na mochila)',dis:true,f:()=>{}});return}
 for(const k of tem0){const A=ADUBOS[k];btns.push({t:`Adubar: ${A.n.split(' (')[0]} (${G.bolsa['ad_'+k]})`,f:()=>{if(!cansa(2))return;G.bolsa['ad_'+k]--;l.adubo=A.d;l.aduboF=A.f;sfx('pop');usar('cesto');burst(G.px*TS,G.py*TS-8,10,['#6A4A2A','#8A6A3A'],{up:20});log(`Adubou ${l.code} com ${A.n.toLowerCase()}.`);fecharSheet();toast(`Adubado: +${Math.round((A.f-1)*100)}% de crescimento por ${A.d} dias.`)}})}}

/* ---------- irrigação: rotas de cano da caixa-d'água até cada área ---------- */
const ROTAS_IRR={
 sol:{n:'Pleno sol',a:'sol',p:[[28,5],[28,8],[27,8],[27,10]]},
 bancada:{n:'Casa de sombra',a:'bancada',p:[[28,5],[28,8],[16,8],[16,9]],f:i=>i<8},
 canteiro:{n:'Sementeira',a:'canteiro',p:[[28,5],[28,8],[6,8],[6,9]]},
 sombra2:{n:'Casa de sombra 2',a:'bancada',p:[[28,5],[28,8],[35,8],[35,9]],f:i=>i>=8,amp:'sombra2'},
 grande:{n:'Mudas grandes',a:'grande',p:[[28,5],[28,8],[41,8],[41,9]],amp:'vasos'},
 arvore:{n:'Árvores em vaso',a:'arvore',p:[[28,5],[28,8],[45,8],[45,9]],amp:'arvores'}};
function tilesRota(k){const p=ROTAS_IRR[k].p,out=[];for(let i=0;i<p.length-1;i++){let [x,y]=p[i];const [x2,y2]=p[i+1];while(x!==x2||y!==y2){out.push(x+','+y);if(x!==x2)x+=Math.sign(x2-x);else y+=Math.sign(y2-y)}}out.push(p[p.length-1].join(','));return[...new Set(out)]}
const rotaPronta=k=>tilesRota(k).every(t=>G.irr&&G.irr.t&&G.irr.t[t]);
const irrigaSlot=(a,i)=>{if(!G.irr||!G.irr.bomba||!G.irr.timer||!G.irr.asp||!G.irr.asp[a+':'+i])return false;const k=Object.keys(ROTAS_IRR).find(k=>ROTAS_IRR[k].a===a&&(!ROTAS_IRR[k].f||ROTAS_IRR[k].f(i)));return k&&rotaPronta(k)};
{const io0=infoObj;infoObj=function(o){if(o&&o.k==='caixa')return abrirIrrigacao();return io0(o)}}
ACAO_OBJ.caixa=()=>abrirIrrigacao();ROTULO_OBJ.caixa=()=>'Caixa-d’água: irrigação';SCN.viveiro.objs.forEach(o=>{if(o.k==='caixa')o.act=1});
function abrirIrrigacao(){G.irr=G.irr||{};G.irr.t=G.irr.t||{};G.irr.plano=G.irr.plano||{};G.irr.asp=G.irr.asp||{};
 SHEETFN.irrPlano=ds=>{G.irr.plano[ds.k]=!G.irr.plano[ds.k];abrirIrrigacao()};
 if(!G.irr.bomba)return sheet('Caixa-d’água',`<p>A caixa-d'água abastece a torneira do viveiro.</p><p class="sm">Com uma <b>bomba</b> e um <b>controlador com timer</b> (Agropecuária, nível 6), dá para montar uma irrigação automática até cada área do viveiro.</p>`);
 sheet('Irrigação automática',`<p class="sm">Bomba: <b>instalada</b> · Controlador: <b>${G.irr.timer?'instalado':'falta comprar'}</b> · canos na mochila: <b>${G.bolsa.cano||0}</b> · aspersores: <b>${G.bolsa.aspersor||0}</b></p>
 <p class="sm dim">Marque as áreas para ver no chão os trechos de cano a instalar (gotinhas azuis). Ande até cada trecho e aperte A. Depois chegue perto de cada canteiro ou bancada e instale um aspersor.</p>
 <div class="grid">${Object.entries(ROTAS_IRR).filter(([k,R])=>!R.amp||G.ampl[R.amp]).map(([k,R])=>{const tl=tilesRota(k),feito=tl.filter(t=>G.irr.t[t]).length;
  return `<div class="card"><b>${R.n}</b><span class="sm">Canos: ${feito}/${tl.length}${feito===tl.length?' · <b style="color:#2E7A2A">ligado</b>':''}</span><button data-fn="irrPlano" data-k="${k}" class="${G.irr.plano[k]?'y':''}">${G.irr.plano[k]?'Mostrando no chão':'Planejar esta área'}</button></div>`}).join('')}</div>`)}
OBJ_DIN.push(()=>{if(scene.nome!=='viveiro'||!G.irr||!G.irr.bomba)return[];const r=[],vis=new Set();
 for(const k in G.irr.plano||{}){if(!G.irr.plano[k])continue;for(const t of tilesRota(k)){if(G.irr.t[t]||vis.has(t))continue;vis.add(t);const [x,y]=t.split(',').map(Number);r.push({k:'canoirr',x,y,w:1,h:1,act:1,yo:-1})}}
 return r});
DESENHO_OBJ.canoirr=(c,o,t)=>{const X=o.x*TS,Y=o.y*TS;if(Math.floor(t*2+o.x)%2){R(c,'#2F7FC8',X+6,Y+6,4,4);R(c,'#8AC8F0',X+7,Y+6,1,1)}c.strokeStyle='rgba(47,127,200,.6)';c.setLineDash([2,2]);c.strokeRect(X+1.5,Y+1.5,13,13);c.setLineDash([])};
ROTULO_OBJ.canoirr=()=>`Instalar cano (${G.bolsa.cano||0} na mochila)`;
ACAO_OBJ.canoirr=o=>{if(!(G.bolsa.cano>0))return toast('Sem canos na mochila. Compre na Agropecuária.');if(!cansa(2))return;G.bolsa.cano--;G.irr.t[o.x+','+o.y]=1;passaTempo(8);sfx('pop');usar('enxada');burst(o.x*TS+8,o.y*TS+8,8,['#7A5030','#C8C8C8'],{up:20});ganhaXP(1);
 for(const k in ROTAS_IRR)if(G.irr.plano[k]&&rotaPronta(k)&&!G.irr['ok_'+k]){G.irr['ok_'+k]=1;toast(`Canos até ${ROTAS_IRR[k].n.toLowerCase()} prontos! Agora instale os aspersores.`,4000);sfx('nivel')}};
// cano instalado aparece no chão do viveiro
function drawCanos(c){if(scene.nome!=='viveiro'||!G.irr||!G.irr.t)return;c.fillStyle='rgba(200,200,200,.75)';for(const t in G.irr.t){const [x,y]=t.split(',').map(Number);c.fillRect(x*TS+6,y*TS+7,4,2);c.fillRect(x*TS+7,y*TS+6,2,4)}
 if(G.irr.bomba){R(c,'#3A78C8',28*TS+4,5*TS-2,10,6);R(c,'#8AC8F0',28*TS+5,5*TS-1,3,1)}}
{const dp0=drawPradArea;drawPradArea=function(c,t){dp0(c,t);drawCanos(c)}}
// botões nos lotes: adubar com o que está na mochila e instalar aspersor
{const be0=btnsExtra;btnsExtra=function(l,s,o,btns){be0(l,s,o,btns);if(['crescendo','grandecresc','arvcresc'].includes(l.fase)&&!l.adubo)botoesAdubo(l,btns);const ix=btns.findIndex(b=>/Adubar · R\$/.test(b.t));if(ix>=0)btns.splice(ix,1)}}
{const as0=agirSlot;agirSlot=function(o){as0(o);if(!G.irr||!G.irr.bomba||o.k!=='slot')return;const s=G.slots[o.a][o.i];if(!s.on)return;const key=o.a+':'+o.i,sh=document.getElementById('sheet');if(sh.hidden)return;
 const ok=G.irr.asp&&G.irr.asp[key];sh.querySelector('.bb')?.insertAdjacentHTML('beforeend',ok?'<p class="sm" style="color:#2E7A2A">💧 Aspersor instalado.</p>':`<div class="row"><button data-asp="1">Instalar aspersor (${G.bolsa.aspersor||0} na mochila)</button></div>`);
 const b=sh.querySelector('[data-asp]');if(b)b.onclick=ev=>{ev.stopPropagation();if(!(G.bolsa.aspersor>0))return toast('Sem aspersores na mochila.');if(!cansa(2))return;G.bolsa.aspersor--;G.irr.asp=G.irr.asp||{};G.irr.asp[key]=1;sfx('pop');fecharSheet();toast(irrigaSlot(o.a,o.i)?'Aspersor ligado: este lote é regado toda manhã.':'Aspersor instalado. Ele liga quando os canos até esta área estiverem prontos.')}}}
// rega automática de manhã nos lotes com aspersor ligado
{const nd0=novoDiaExtra;novoDiaExtra=function(msgs){nd0(msgs);if(!G.irr||!G.irr.bomba)return;let n=0;for(const a in G.slots)G.slots[a].forEach((s,i)=>{if(s.lote!=null&&irrigaSlot(a,i)&&s.agua<75){s.agua=80;n++}});if(n)msgs.push(`A irrigação automática regou ${n} lote(s).`)}}
// as antigas "melhorias" de aspersão instantânea saem da loja (quem já comprou continua com elas)
for(const k of ['asp_sombra','asp_sol','asp_cant'])delete UPG[k];

/* ---------- revisão de preços da versão 1.5.0: do mais barato ao mais caro ----------
   Itens que custavam menos do que outros de nível mais baixo da mesma linha foram ajustados
   (lista completa em docs/compras.md). */
function ajustaPreco(cat,id,c,nv){const l=LOJA[cat].find(x=>x[0]===id);if(!l)return;l[2]=c;if(nv)l[3]=nv;if(ITEM[id]){ITEM[id].c=c;if(nv)ITEM[id].nv=nv}}
ajustaPreco('ferr','facao',300,3);       // era R$ 120: mais barato que ferramentas do nível 1 e 2
ajustaPreco('ferr','enxadaaco',500,4);   // era R$ 450 no nível 6, abaixo da roçadeira (nível 5)
ajustaPreco('ferr','germinador',4500,8); // era R$ 2.000, abaixo do secador (R$ 3.500, nível 7)
ajustaPreco('deco','onca',3600,7);       // era R$ 2.800, abaixo do monjolo (nível 6)
ajustaPreco('deco','chafariz',7500,9);   // era R$ 4.000, abaixo do moinho (nível 8)
ajustaPreco('movel','cozinha',350,2);    // precisa do cômodo da cozinha, que abre no nível 2
ajustaPreco('movel','aquario',950,3);    // era R$ 520, abaixo da geladeira (nível 2)
