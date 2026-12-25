"use strict";
/* ---------- recompensas frequentes (versão 1.4.0) ----------
   Inspirado no ritmo de Stardew Valley e Harvest Moon, onde algo bom acontece a cada poucos minutos:
   - Resumo do dia: toda manhã, um quadro com o que você ganhou ontem (vendas, pedidos, XP, novidades).
   - Tarefa do dia: um pedido pequeno e rápido (regar, vender, colher, capinar…) com prêmio em dinheiro.
   - Conquistas: marcos pequenos ao longo do jogo, cada um com um prêmio (R$ 20 a R$ 300).
   - Prêmio de nível: cada nível novo dá dinheiro (R$ 40 × nível) além do ponto de habilidade. */
function zeraHoje(){G.hoje={ganhos:0,mudas:0,xp:0,regas:0,coletas:0,frutas:0,capinas:0,flores:0,novas:[],conq:[]}}
{const rec0=receber;receber=function(v,n,sp){rec0(v,n,sp);if(G.hoje){G.hoje.ganhos+=v;G.hoje.mudas+=n||0}}}
{const xp0=ganhaXP;ganhaXP=function(n){const nv=G?G.nivel:0;xp0(n);if(G&&G.hoje)G.hoje.xp+=Math.round(n);if(G&&G.nivel>nv){const pr=40*G.nivel;G.din+=pr;if(G.hoje)G.hoje.ganhos+=pr;log(`Prêmio de nível ${G.nivel}: ${brl(pr)}.`,'good');juiceTexto('+'+brl(pr),'#F2C230')}}}
{const sx0=sfx;sfx=function(k){sx0(k);if(!G||!G.hoje)return;if(k==='regar')G.hoje.regas++;if(k==='capina')G.hoje.capinas++}}
{const gf0=guardarFruta;guardarFruta=function(s,n){const ok=gf0(s,n);if(ok&&G.hoje)G.hoje.frutas+=n;return ok}}
{const ac0=aposColeta;aposColeta=function(sp,r){ac0(sp,r);if(G.hoje)G.hoje.coletas++}}
{const rc0=registrarColeta;registrarColeta=function(sp,c){const novo=!G.colecao[sp];rc0(sp,c);if(novo&&G.hoje)G.hoje.novas.push(SP[sp].nome)}}
{const fa=ACAO_OBJ.florsil;ACAO_OBJ.florsil=o=>{const n0=Object.values(G.bolsa).reduce((a,b)=>a+b,0);fa(o);if(G.hoje&&Object.values(G.bolsa).reduce((a,b)=>a+b,0)>n0)G.hoje.flores++}}

/* ---------- tarefa do dia ---------- */
const TAREFAS=[
 {k:'regas',t:n=>`Regar ${n} vezes`,n:[3,5],r:[30,45]},
 {k:'mudas',t:n=>`Vender ${n} mudas`,n:[15,40],r:[40,70]},
 {k:'coletas',t:n=>`Coletar sementes em ${n} árvores`,n:[1,3],r:[40,80]},
 {k:'frutas',t:n=>`Colher ${n} frutas`,n:[3,8],r:[30,60]},
 {k:'flores',t:n=>`Tirar ${n} muda(s) de flor nativa`,n:[1,2],r:[30,50]},
 {k:'capinas',t:n=>`Capinar ${n} touceiras num projeto`,n:[4,8],r:[50,90],prad:1}];
function novaTarefa(){const ops=TAREFAS.filter(x=>!x.prad||(G.prad&&G.prad.fase==='acomp'));const T=pick(ops),n=ri(T.n[0],T.n[1]);G.tarefa={k:T.k,n,txt:T.t(n),r:Math.round(ri(T.r[0],T.r[1])/5)*5,feita:false}}
function checaTarefa(){const t=G.tarefa;if(!t||t.feita||!G.hoje)return;if((G.hoje[t.k]||0)>=t.n){t.feita=true;G.din+=t.r;G.hoje.ganhos+=t.r;ganhaXP(10);sfx('venda');juiceTexto(`Tarefa do dia! +${brl(t.r)}`,'#F2C230');toast(`Tarefa do dia cumprida: ${t.txt}. +${brl(t.r)}`,4000);log(`Tarefa do dia: ${t.txt} (+${brl(t.r)}).`,'good')}}
{const hm0=htmlMeta;htmlMeta=function(){const h=hm0(),t=G.tarefa;if(!t)return h;return h.replace('</small>',` <br>Tarefa do dia: ${t.txt} ${t.feita?'✓':`(${Math.min(G.hoje?G.hoje[t.k]||0:0,t.n)}/${t.n})`} · ${brl(t.r)}</small>`)}}

/* ---------- conquistas ---------- */
const CONQ=[
 ['rega1','Primeira rega',()=>G.est.regas>=1||G.q.regou,20],['venda1','Primeira venda',()=>G.stats.vendidas>=1,20],['semente1','Mãos na terra',()=>G.q.semeou,20],
 ['coleta1','Primeira coleta na mata',()=>(G.est.coletas||0)>=1,30],['coleta10','Coletor dedicado (10 coletas)',()=>(G.est.coletas||0)>=10,80],
 ['vend50','50 mudas vendidas',()=>G.stats.vendidas>=50,40],['vend200','200 mudas vendidas',()=>G.stats.vendidas>=200,80],['vend1000','1.000 mudas vendidas',()=>G.stats.vendidas>=1000,250],
 ['col5','Coleção: 5 espécies',()=>nCol()>=5,40],['col10','Coleção: 10 espécies',()=>nCol()>=10,80],['col20','Coleção: 20 espécies',()=>nCol()>=20,150],['col40','Coleção: 40 espécies',()=>nCol()>=40,300],
 ['ped1','Primeiro pedido entregue',()=>(G.log||[]).some(l=>/Pedido entregue|entregue para/.test(l.t)),40],['fruta1','Fruta do pé',()=>(G.est.frutas||0)>=1,20],
 ['flor1','Primeira flor nativa',()=>Object.keys(G.floresVistas||{}).length>=1,25],['flor4','Jardim de nativas (4 flores)',()=>Object.keys(G.floresVistas||{}).length>=4,90],
 ['caixa1k','R$ 1.000 em caixa',()=>G.din>=1000,50],['caixa5k','R$ 5.000 em caixa',()=>G.din>=5000,120],
 ['deco3','Viveiro enfeitado (3 decorações)',()=>Object.values(G.spot).filter(Boolean).length>=3,40],['pet1','Um amigo no viveiro',()=>Object.keys(G.pets||{}).length>=1,40],
 ['grande1','Primeira muda grande',()=>(G.est.grandesProd||0)>=1,60],['arvore1','Primeira árvore em vaso',()=>(G.est.arvoresProd||0)>=1,120],
 ['regiao3','Viajante (3 regiões)',()=>Object.keys(G.zonas||{}).length>=3,60],['regiao6','Conhece o Brasil (6 regiões)',()=>Object.keys(G.zonas||{}).length>=6,200],
 ['prad1','Primeiro projeto implantado',()=>(G.est.pradPlantadas||0)>0,80],['prad2','Restaurador (projeto concluído)',()=>(G.est.pradConcluidos||0)>=1,150],
 ['flor','Amigo da Comadre Florzinha',()=>G.flor&&G.flor.estado==='fim',100],['curupira','Guardião da mata',()=>lendaFim(),150],['nivel5','Nível 5',()=>G.nivel>=5,60],['nivel10','Nível 10',()=>G.nivel>=10,150]];
function checaConquistas(){if(!G||G.fim||paused||!G.est)return;G.conq=G.conq||{};for(const [k,n,f,r] of CONQ){if(G.conq[k])continue;let ok=false;try{ok=f()}catch(e){}
 if(ok){G.conq[k]=G.dia+1;if(typeof RUMO!=='undefined'&&RUMO.on){if(G.hoje)G.hoje.conq.push(n);sfx('brilho');toast(`Guardado no álbum: ${n}.`,3000);log(`Lembrança: ${n}.`,'good');return}G.din+=r;if(G.hoje){G.hoje.ganhos+=r;G.hoje.conq.push(n)}sfx('brilho');juiceTexto(`🏆 ${n}`,'#F2C230');toast(`Conquista: ${n}! +${brl(r)}`,3500);log(`Conquista: ${n} (+${brl(r)}).`,'good');return}}}
setInterval(()=>{try{if(G&&!paused){checaConquistas();checaTarefa()}}catch(e){}},1200);
GT.conq=()=>`<p class="sm">Conquistas dão um prêmio em dinheiro na hora. ${Object.keys(G.conq||{}).length} de ${CONQ.length} conquistadas.</p><div class="grid">${CONQ.map(([k,n,,r])=>`<div class="card" style="${G.conq&&G.conq[k]?'':'opacity:.55'}"><b>${G.conq&&G.conq[k]?'🏆':'·'} ${n}</b><span class="sm dim">${brl(r)}${G.conq&&G.conq[k]?` · dia ${G.conq[k]}`:''}</span></div>`).join('')}</div>`;

/* ---------- resumo do dia (de manhã) ---------- */
const RESUMO_TOK={}; // só o resumo do dia mais recente aparece
{const dm0=dormir;dormir=function(){const ontem=G.hoje?Object.assign({},G.hoje):null,din0=G.din;dm0();if(G.fim)return;zeraHoje();novaTarefa();if(!ontem)return;if(typeof MANHA!=='undefined'&&MANHA.usa())return;
 const custo=G.custoDia||0,linhas=[];if(ontem.mudas)linhas.push(`Mudas vendidas: <b>${fmt(ontem.mudas)}</b>`);if(ontem.coletas)linhas.push(`Coletas: <b>${ontem.coletas}</b>`);if(ontem.frutas)linhas.push(`Frutas colhidas: <b>${ontem.frutas}</b>`);if(ontem.regas)linhas.push(`Regas: <b>${ontem.regas}</b>`);
 const tok=RESUMO_TOK.n=(RESUMO_TOK.n||0)+1;const mostra=(tent)=>{if(!G||G.fim||tok!==RESUMO_TOK.n)return;if(!document.getElementById('sheet').hidden||!document.getElementById('mg').hidden){if(tent<30)setTimeout(()=>mostra(tent+1),1000);return}sheet(`Bom dia! ${dataTxt()}`,`<div class="resumo"><canvas id="rsLogo" width="12" height="12"></canvas><div><p class="sm">Resumo de ontem${G.viveiro?` no <b>${esc(G.viveiro)}</b>`:''}:</p>
  <p class="big" style="margin:0;color:${ontem.ganhos>0?'#2E7A2A':'#7A5A3A'}">+${brl(ontem.ganhos)}</p><p class="sm dim">Custos fixos de hoje: −${brl(custo)} · XP ganho: +${fmt(ontem.xp)}</p></div></div>
  ${linhas.length?`<p class="sm">${linhas.join(' · ')}</p>`:''}${ontem.novas.length?`<p class="sm">Novas na coleção: <b>${ontem.novas.join(', ')}</b></p>`:''}${ontem.conq.length?`<p class="sm">Conquistas: <b>${ontem.conq.join(', ')}</b></p>`:''}
  ${typeof RUMO!=='undefined'&&RUMO.on?`<div class="card"><b>Hoje: ${esc(rumoHoje())}</b></div>`:`<div class="card"><b>Tarefa de hoje: ${G.tarefa.txt}</b><span class="sm">Prêmio: ${brl(G.tarefa.r)}</span></div>`}`,[{t:'Vamos lá!',cls:'y',f:()=>fecharSheet()}]);
  const cv=document.getElementById('rsLogo');if(cv&&G.logo){const c=cv.getContext('2d');c.imageSmoothingEnabled=false;desenhaLogo(c,G.logo,0,0,1)}};setTimeout(()=>mostra(0),700)}}
{const g0=garantirExtra;garantirExtra=function(){g0();G.conq=G.conq||{};if(!G.hoje)zeraHoje();if(!G.tarefa)novaTarefa()}}
