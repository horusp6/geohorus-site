"use strict";
/* ---------- novo mapa do mundo (versão 1.5.0) ----------
   Viveiro ── norte ──> Vila (Agropecuária)
   Viveiro ── leste ──> Mata Atlântica ── norte ──> Viveiro Esperança (viveiro de uma vizinha)
                                        ── sul ────> Restinga
                                        ── leste ──> Mata primária
   A saída oeste do viveiro foi fechada (a restinga agora fica abaixo da mata). */

/* ---------- viveiro: fecha o oeste, abre o norte ---------- */
(function(){const sc=SCN.viveiro,W=sc.W;
 for(const y of [6,7]){sc.t[y*W]='T';sc.solid[y*W]=1}
 for(let y=0;y<=5;y++)for(const x of [17,18]){sc.t[y*W+x]='p';sc.solid[y*W+x]=0}
 sc.labels=sc.labels.filter(l=>!/RESTINGA/.test(l[0]));sc.labels.push(['▲ VILA',17.9,1.0]);
 sc.saidas=[{teste:(x,y)=>y<.45&&x>16.5&&x<19.5,ir:()=>{irZona('vila',17.9,14.4,'up')}}]})();

/* ---------- mata: caminhos para norte (viveiro da vizinha) e sul (restinga) ---------- */
function abrirTrilha(sc,x0,y0,y1){const W=sc.W,ys=Math.min(y0,y1),ye=Math.max(y0,y1);
 for(let y=ys;y<=ye;y++)for(const x of [x0,x0+1]){if('wr'.includes(sc.t[y*W+x]))sc.t[y*W+x]='r';else sc.t[y*W+x]='p'}
 const toca=o=>o.x<x0+3&&o.x+o.w>x0-1&&o.y<=ye&&o.y+o.h>=ys;
 const mover=[];for(const lista of [sc.base,sc.raras]){for(let i=lista.length-1;i>=0;i--){const o=lista[i];if(!toca(o))continue;if(o.k==='arvore')mover.push(o);else lista.splice(i,1)}}
 const r=mulberry(x0*97+ys);for(const o of mover){for(let k=0;k<800;k++){const x=2+Math.floor(r()*(W-5)),y=2+Math.floor(r()*(sc.H-5));if(y>=10&&y<=16||Math.abs(x-x0)<4)continue;
   if([...sc.base,...sc.raras].some(a=>a!==o&&a.k==='arvore'&&Math.abs(a.x-x)<3&&Math.abs(a.y-y)<3))continue;let ok=true;for(let yy=y;yy<y+2;yy++)for(let xx=x;xx<x+2;xx++)if('Twpr'.includes(sc.t[yy*W+xx]))ok=false;if(!ok)continue;
   sc.base=sc.base.filter(d=>!(d.k==='deco'&&d.x<x+2&&d.x+d.w>x&&d.y<y+2&&d.y+d.h>y));o.x=x;o.y=y;break}}}
(function(){const m=SCN.mata;abrirTrilha(m,9,0,12);abrirTrilha(m,13,15,m.H-1);m.objs=m.base.concat(m.raras.filter(o=>G&&G.nivel>=SP[o.sp].raro)).concat(m.extra||[]);m.recalc();
 m.labels.push(['▲ VIVEIRO ESPERANÇA',9.9,1.0],['▼ RESTINGA',13.9,m.H-1.4]);
 m.saidas.push({teste:(x,y)=>y<.45,ir:()=>{irZona('vivnpc',14.4,13.4,'up')}},{teste:(x,y)=>y>m.H-.5&&x<20,ir:()=>{if(bloqueada('restinga',()=>{G.py=m.H-1.3;G.dir='up'}))return;irZona('restinga',SCN.restinga.W-1.5,13.6,'left')}})})();
SCN.restinga.saidas=[{teste:(x)=>x>SCN.restinga.W-.55,ir:()=>{irZona('mata',13.9,SCN.mata.H-1.6,'up')}}];
{const r=SCN.restinga;r.labels=r.labels.map(l=>/VIVEIRO/.test(l[0])?['MATA ►',l[1],l[2]]:l)}

/* ---------- vila com a Agropecuária ---------- */
function buildVila(){const W=30,H=17,sc=novaCena('vila',W,H,'g'),t=sc.t;
 for(let x=1;x<W-1;x++)for(const y of [10,11])t[y*W+x]='P';for(let y=11;y<H;y++)for(const x of [17,18])t[y*W+x]='p';
 for(let y=2;y<=8;y++)for(let x=3;x<=13;x++)t[y*W+x]='Z';
 sc.objs.push({k:'agropec',x:4,y:3,w:9,h:4,act:1},{k:'banco',x:20,y:8,w:2,h:1},{k:'poste',x:15,y:8,w:1,h:1});
 sc.labels=[['AGROPECUÁRIA SEMEAR',8.5,2.2],['▼ VIVEIRO',17.9,15.6]];
 sc.base=sc.objs;sc.extra=[];sc.recalc=()=>{sc.objs=sc.base.concat(sc.extra);sc.solid.fill(0);t.forEach((c,i)=>{if(c==='T')sc.solid[i]=1});for(const o of sc.objs)solidRect(sc,o);for(const x of [17,18])sc.solid[(H-1)*W+x]=0};sc.recalc();
 sc.saidas=[{teste:(x,y)=>y>H-.5,ir:()=>{irZona('viveiro',17.9,1.3,'down')}}];return sc}
SCN.vila=buildVila();
DESENHO_OBJ.agropec=(c,o,t)=>{const X=o.x*TS,Y=o.y*TS;R(c,'rgba(0,0,0,.2)',X,Y+64,144,4);R(c,'#E8D8B0',X,Y+18,144,46);for(let j=Y+22;j<Y+64;j+=4)R(c,'#D8C498',X,j,144,1);
 R(c,'#7A3A1A',X-4,Y,152,20);R(c,'#9A4A22',X-4,Y,152,4);for(let i=0;i<9;i++)R(c,i%2?'#3E8A44':'#F4EFD6',X+i*16,Y+20,16,8);
 R(c,'#5A3414',X+60,Y+36,24,28);R(c,'#7A4A22',X+62,Y+38,20,26);R(c,'#F2C230',X+78,Y+50,2,2);
 for(const wx of [X+10,X+100]){R(c,'#5A3414',wx,Y+34,34,22);R(c,'#9AD8F0',wx+2,Y+36,30,18);R(c,'#5A3414',wx+16,Y+36,2,18)}
 for(let i=0;i<5;i++){R(c,'#6A4A2A',X+12+i*6,Y+50,5,6);R(c,['#C8A060','#8A5A2A','#E8E0C0','#6A8A3A','#B8542A'][i],X+13+i*6,Y+48,3,3)}
 R(c,'#3A2412',X+96,Y+58,40,6);for(let i=0;i<4;i++)R(c,'#3E8A34',X+98+i*10,Y+50,6,8)};
ROTULO_OBJ.agropec=()=>'Agropecuária Semear: adubos, ferramentas e insumos';ACAO_OBJ.agropec=()=>abrirAgropecuaria();
DESENHO_OBJ.banco=(c,o)=>{const X=o.x*TS,Y=o.y*TS;R(c,'#5A3414',X+2,Y+8,28,4);R(c,'#7A4A22',X+2,Y+6,28,3);R(c,'#3A2412',X+4,Y+12,2,4);R(c,'#3A2412',X+26,Y+12,2,4)};
DESENHO_OBJ.poste=(c,o,t)=>{const X=o.x*TS,Y=o.y*TS;R(c,'#3A3A3A',X+7,Y-26,2,40);R(c,'#5A5A5A',X+3,Y-30,10,5);R(c,G&&G.hora>=18*60?'#FFE680':'#D8D8C8',X+5,Y-26,6,3)};

/* ---------- Viveiro Esperança (de uma vizinha) ---------- */
function buildVivNpc(){const W=30,H=16,sc=novaCena('vivnpc',W,H,'g'),t=sc.t;
 for(let x=1;x<W-1;x++)for(const y of [7,8])t[y*W+x]='p';for(let y=8;y<H;y++)for(const x of [14,15])t[y*W+x]='p';
 for(let y=2;y<=5;y++)for(let x=4;x<=24;x++)t[y*W+x]='S';for(let y=10;y<=13;y++)for(let x=3;x<=11;x++)t[y*W+x]='D';
 for(let i=0;i<5;i++)sc.objs.push({k:'bancadanpc',x:5+i*4,y:3,w:3,h:1});for(let i=0;i<4;i++)sc.objs.push({k:'bancadanpc',x:4+(i%2)*4,y:10+Math.floor(i/2)*2,w:3,h:1,sol:1});
 sc.objs.push({k:'iara',x:19,y:9,w:1,h:1,act:1,solid:false},{k:'placaesp',x:17,y:10,w:1,h:1});
 sc.labels=[['VIVEIRO ESPERANÇA',14.5,1.6],['▼ MATA',14.9,15.0]];
 sc.base=sc.objs;sc.extra=[];sc.recalc=()=>{sc.objs=sc.base.concat(sc.extra);sc.solid.fill(0);t.forEach((c,i)=>{if(c==='T')sc.solid[i]=1});for(const o of sc.objs)if(o.solid!==false)solidRect(sc,o);for(const x of [14,15])sc.solid[(H-1)*W+x]=0};sc.recalc();
 sc.saidas=[{teste:(x,y)=>y>H-.5,ir:()=>{irZona('mata',9.9,1.3,'down')}}];return sc}
SCN.vivnpc=buildVivNpc();
DESENHO_OBJ.bancadanpc=(c,o,t)=>{const X=o.x*TS,Y=o.y*TS,W=o.w*TS;R(c,'#3A2412',X,Y+1,W,13);R(c,'#A86A34',X+1,Y+2,W-2,11);R(c,'#2A2A2A',X+2,Y+4,W-4,8);
 const sps=['aroeira','ipe','pitanga','angico','cedro','embauba'];for(let k=0;k<6;k++)drawPlant(c,X+5+k*7,Y+9,o.sol?7:5,sps[(k+o.x)%6],t)};
DESENHO_OBJ.iara=(c,o,t)=>{const x=o.x*TS+8,y=o.y*TS+15;R(c,'rgba(0,0,0,.25)',x-6,y-2,12,3);comContorno(c,x,y,cc=>drawChar(cc,x,y,'down',0,{pele:3,cabelo:1,corcab:4,camisa:3,baixo:3,chapeu:0},false),'#2A1A0C')};
DESENHO_OBJ.placaesp=(c,o)=>{const X=o.x*TS,Y=o.y*TS;R(c,'#5A3414',X+7,Y-4,2,18);R(c,'#3E8A44',X-1,Y-12,18,10);R(c,'#FFF4D6',X+1,Y-10,14,1);R(c,'#FFF4D6',X+1,Y-7,10,1)};
ROTULO_OBJ.iara=()=>'Dona Iara: comprar mudas';
ACAO_OBJ.iara=()=>{const conhecidas=Object.keys(G.colecao||{}).filter(s=>G.colecao[s]&&SP[s]&&!SP[s].raro);
 SHEETFN.mudaNpc=ds=>{const s=ds.s,n=10,c=Math.round(SP[s].preco*1.8*n);if(G.din<c)return;gastar(c);addLote({sp:s,fase:'pronta',qtd:n,matrizes:10,idade:0});sfx('compra');log(`Comprou ${n} mudas de ${SP[s].nome} no Viveiro Esperança.`);ACAO_OBJ.iara()};
 sheet('Viveiro Esperança',`<p>"Olá, vizinho! Aqui é o Viveiro Esperança. Vendo mudas prontas, mas só das espécies que você já conhece. Quem não conhece a planta não sabe cuidar, né?"</p>
 <p class="sm dim">Lotes de 10 mudas prontas. Elas vão direto para o seu estoque (servem para pedidos e projetos), por 1,8 vez o preço de venda.</p>
 ${conhecidas.length?`<div class="grid">${conhecidas.map(s=>{const c=Math.round(SP[s].preco*1.8*10);return `<div class="card"><b>${ico('muda',s)}${SP[s].nome}</b><span class="ci">${SP[s].ci}</span><button data-fn="mudaNpc" data-s="${s}" ${G.din<c?'disabled':''}>10 mudas · ${brl(c)}</button></div>`}).join('')}</div>`:'<p class="dim sm">Você ainda não tem espécies na sua coleção. Colete sementes primeiro!</p>'}`)};

/* ---------- mapa da região ---------- */
Object.assign(MAPA_POS,{restinga:[226,160],vila:[128,62],vivnpc:[226,62]});Object.assign(NOME_CENA,{vila:'Vila (Agropecuária)',vivnpc:'Viveiro Esperança'});
{const pv0=podeViajar;podeViajar=function(z){if(z==='vila'||z==='vivnpc'){if(z===scene.nome)return{ok:false,motivo:'Você está aqui.'};if(scene.nome==='casa')return{ok:false,motivo:'Saia de casa para viajar.'};return{ok:true,en:3}}return pv0(z)}}
{const vj0=viajar;viajar=function(z){if(z==='vila'||z==='vivnpc'){const p=podeViajar(z);if(!p.ok)return toast(p.motivo);if(!cansa(p.en))return;cancelAnimationFrame(mapaRaf);fecharSheet();if(z==='vila')irZona('vila',17.9,14.4,'up');else irZona('vivnpc',14.4,13.4,'up');return}return vj0(z)}}

/* ---------- placa do viveiro com estatísticas ---------- */
ACAO_OBJ.placaviv=()=>{const e=G.est||{};sheet(esc(G.viveiro),`<div class="row" style="align-items:center"><canvas id="logoG" width="48" height="48" style="width:96px;image-rendering:pixelated;border:2px solid var(--edge);background:#F4EFD6"></canvas><div><p><b>${esc(G.nome)}</b>, viveirista desde ${dataTxt(0)}.</p><p class="sm">Reputação: ${repNome()}</p></div></div>
 <div class="grid">${[['Mudas produzidas',fmt(e.prontas||0)],['Mudas vendidas',fmt(G.stats.vendidas)],['Espécies na coleção',fmt(Object.values(G.colecao||{}).filter(Boolean).length)],['Árvores plantadas em projetos',fmt(e.pradPlantadas||0)],['Área restaurada',`${(e.haRestaurados||0).toLocaleString('pt-BR')} ha`],['Dias de trabalho',fmt(G.dia+1)]].map(([k,v])=>`<div class="card"><span class="sm dim">${k}</span><b class="px">${v}</b></div>`).join('')}</div>`);
 const c=document.getElementById('logoG').getContext('2d');c.imageSmoothingEnabled=false;desenhaLogo(c,G.logo,0,0,4)};

/* ---------- modo teste: botões rápidos no topo ---------- */
function avancaEtapa(){for(const l of [...G.lotes]){
  if(l.fase==='germinando'){l.germEm=G.dia;const n=Math.max(1,Math.round(l.qtd*(l.germF||.7)));l.qtd=n;l.inicio=G.dia;if(l.modo==='sementeira'){l.fase='plantulas';l.espera=0}else{l.fase='crescendo';l.prog=0}}
  else if(l.fase==='plantulas'){l.fase='crescendo';l.prog=0}
  else if(l.fase==='crescendo'){if(l.prog<.5)l.prog=.5;else{l.fase='formada';l.espera=0}}
  else if(l.fase==='formada'||l.fase==='rustificando'){l.fase='pronta';l.idade=0;if(G.est)G.est.prontas=(G.est.prontas||0)+l.qtd}
  else if(l.fase==='grandecresc'){l.fase='grande';l.idade=0}else if(l.fase==='arvcresc'){l.fase='arvore';l.idade=0}}
 for(const k in (G.agro&&G.agro.p)||{}){const p=G.agro.p[k];if(p)p.prog=Math.min(1,p.prog+.34)}
 for(const pp of (G.prads&&G.prads.length?G.prads:[G.prad]))if(pp&&pp.fase==='acomp'){pp.alt+=.5;pp.regen+=150}
 for(const i in G.vasos||{})G.vasos[i].dia-=3;
 sfx('nivel');burst(G.px*TS,G.py*TS-20,20,['#6CC24A','#F2C230'],{tipo:'folha',up:60});OUT.clear();toast('Tudo cresceu uma etapa (modo teste).')}
function barraTeste(){if(typeof TESTE==='undefined'||!TESTE||document.getElementById('testebar'))return;const d=document.createElement('div');d.id='testebar';
 d.innerHTML='<button data-t="etapa">🌱 +1 etapa</button><button data-t="energia">⚡ Energia</button><button data-t="dia">☀ Passar dia</button>';document.body.appendChild(d);
 d.onclick=e=>{const b=e.target.closest('button');if(!b||!G||!document.getElementById('sheet').hidden)return;const k=b.dataset.t;
  if(k==='etapa')avancaEtapa();if(k==='energia'){G.energia=enMax();hud();toast('Energia cheia.')}if(k==='dia'){for(const a in G.slots)for(const s of G.slots[a])if(s.lote!=null)s.agua=Math.max(s.agua,80);dormir()}}}
addEventListener('load',barraTeste);setTimeout(barraTeste,500);
