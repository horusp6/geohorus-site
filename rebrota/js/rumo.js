"use strict";
/* ---------- um rumo só: "Meu plano" (1.14.0) ----------
   Três metas no lugar dos muitos contadores: HOJE (o que mais ajuda agora, sem prêmio), ESTA ESTAÇÃO (você escolhe 1 de 3 e ela tem
   prêmio) e GRANDE SONHO (os capítulos de sempre). A tarefa do dia e as missões da semana ficam escondidas, não apagadas; as
   conquistas viram lembranças com data, sem dinheiro, e moram no Álbum junto com marcos, coleções, atlas e segredos.
   Quem preferir volta em Gestão → Jogo → Metas (localStorage 'viveiro-metas'='antigas'). Meta de estação não cumprida não tira nada:
   dá para continuar na estação seguinte. Estado: G.rumo={est,k,base,n,ok,ini,op:[k,k,k]}. */
const RUMO={on:true};try{RUMO.on=localStorage.getItem('viveiro-metas')!=='antigas'}catch(e){}
const RUMO_EST=['inverno','primavera','verão','outono'],RUMO_ART=['o','a','o','o'],RUMO_DIAS=DPM*3;
// o jogo começa em agosto: 6 dias de fim de inverno e depois estações de 18 dias (set-nov, dez-fev, mar-mai, jun-ago)
const rumoIdx=(d=G.dia)=>Math.floor((d+RUMO_DIAS-DPM)/RUMO_DIAS),rumoNome=(i=rumoIdx())=>RUMO_EST[i%4],rumoFim=(d=G.dia)=>(rumoIdx(d)+1)*RUMO_DIAS-(RUMO_DIAS-DPM)-d;
const rumoSoma=o=>Object.values(o||{}).reduce((a,b)=>a+(+b||0),0),rumoCor=()=>Object.keys(G.amz||{}).reduce((a,id)=>a+(amzDef(id)?amzCor(id):0),0);
/* g: jeito de jogar (trabalho, natureza, gente); a escolha sempre traz um de cada */
const RUMO_META={
 pedidos:{g:'t',t:n=>`Entregar ${n} pedidos`,pq:'Pedido paga melhor que a caixa de vendas.',v:()=>G.est.pedidosEnt||0,n:()=>2+Math.floor(G.nivel/5)},
 vender:{g:'t',t:n=>`Vender ${fmt(n)} mudas`,pq:'Para quem quer ver o viveiro cheio e girando.',v:()=>G.stats.vendidas||0,n:()=>Math.round((120+G.nivel*35)/10)*10,se:()=>G.meta>0},
 plantar:{g:'t',t:()=>'Implantar um projeto de restauração',pq:'Um projeto pronto vira uma mata sua no mapa.',v:()=>G.est.rumoProj||0,n:()=>1,se:()=>G.nivel>=3&&pradsAtivos().length<maxPrads()},
 mata:{g:'n',t:()=>'Concluir um projeto e batizar a mata',pq:'Ela fica no seu mapa e continua crescendo.',v:()=>(G.matas||[]).length,n:()=>1,se:()=>pradsAtivos().some(P=>P.fase==='acomp'&&P.fimSem-P.sem<=3)},
 especies:{g:'n',t:n=>`Coletar ${n} espécies que você ainda não tem`,pq:'Mais espécies, mais pedidos e mais bichos.',v:()=>nCol(),n:()=>G.nivel<5?3:4,se:()=>nCol()<todas().length*.8},
 coletar:{g:'n',t:n=>`Coletar frutos em ${n} árvores`,pq:'É o começo de tudo: semente boa, de muitas mães.',v:()=>G.est.coletas||0,n:()=>7+Math.floor(G.nivel/3)},
 bichos:{g:'n',t:n=>`Ver ${n} bichos novos chegarem às suas matas`,pq:'Eles vêm pelo fruto do que você plantou.',v:()=>G.est.vieram||0,n:()=>2,se:()=>chgAreas().some(A=>CHG_PAR.some(p=>!(A.b||{})[p.b]&&chgFruta(A)[p.sp]))},
 mel:{g:'n',t:n=>`Colher ${n} potes de mel nativo`,pq:'Abelha sem ferrão perto do viveiro poliniza tudo.',v:()=>G.melTotal||0,n:()=>6,se:()=>Object.values(G.abelhas||{}).some(a=>a&&a.esp)},
 quintal:{g:'n',t:n=>`Colher ${n} produtos do quintal`,pq:'Comida de casa dá energia o ano todo.',v:()=>G.est.qColheu||0,n:()=>45,se:()=>G.quintal&&G.quintal.pecas.length>0},
 amigos:{g:'g',t:n=>`Ganhar ${n} corações com os vizinhos`,pq:'Conversa todo dia e um presente que a pessoa ama.',v:()=>rumoCor(),n:()=>4},
 fitas:{g:'g',t:n=>`Ganhar ${n} fitas nas festas`,pq:'Há uma festa por mês, e cada atividade dá fita.',v:()=>rumoSoma(G.fitas),n:()=>4},
 comunidade:{g:'g',t:n=>`Atender ${n} pedidos de uma comunidade tradicional`,pq:'Parceria que abre plantas que só elas guardam.',v:()=>G.est.comPedidos||0,n:()=>2,se:()=>G.com&&Object.values(G.com).some(c=>c.fase===3)},
 cozinhar:{g:'g',t:n=>`Cozinhar ${n} receitas`,pq:'Dá energia para você e presente para os amigos.',v:()=>(G.coz&&G.coz.feitas)||0,n:()=>8,se:()=>tem('cozinha')||tem('fogao')||(G.coz&&G.coz.feitas>0)}};
/* prêmio: o dinheiro que antes vinha pingado em tarefa do dia e conquistas, agora junto e escolhido (docs/rumo.md traz a conta) */
const RUMO_ITEM=[['ad_bokashi',4],['bio_joaninha',2],['ad_humus',6],['bio_trichoderma',2],['caixaisca',2],['cal_bordalesa',3],['ad_lento',3]];
const rumoPremio=(i=rumoIdx(),k)=>({din:Math.round((RUMO_BASE+RUMO_NV*G.nivel)/50)*50,xp:60+10*G.nivel,item:RUMO_ITEM[(i*3+(k?k.length:0))%RUMO_ITEM.length]});
const RUMO_BASE=300,RUMO_NV=30,RUMO_VAQUINHA=300,RUMO_PEDIDO=[60,8];// ajuda de começo: R$ 60 em cada um dos 8 primeiros pedidos
function rumoOpcoes(i){const r=mulberry(i*733+(G.nMata||0)*7+29),ok=k=>!RUMO_META[k].se||RUMO_META[k].se(),o=[];for(const g of ['t','n','g']){const l=Object.keys(RUMO_META).filter(k=>RUMO_META[k].g===g&&ok(k)&&k!==(G.rumo&&G.rumo.ult));const novo=l.filter(k=>['bichos','mata','plantar','comunidade'].includes(k)),q=novo.length&&r()<.6?novo:l;if(q.length)o.push(q[Math.floor(r()*q.length)])}return o}
function rumoEst(){const i=rumoIdx();if(i<1)return null;const R0=G.rumo;if(R0&&R0.est===i)return R0;const cont=R0&&R0.k&&!R0.ok&&rumoProg(R0)>0?R0:null;
 G.rumo={est:i,op:[],k:null,ult:R0&&R0.k&&R0.ok?R0.k:null,cont:cont&&{k:cont.k,base:cont.base,n:cont.n}};G.rumo.op=rumoOpcoes(i).filter(k=>!cont||k!==cont.k);return G.rumo}
const rumoProg=R0=>R0&&R0.k?Math.max(0,Math.min(R0.n,RUMO_META[R0.k].v()-R0.base)):0;
function rumoEscolhe(k,cont){const R0=rumoEst(),M=RUMO_META[k];if(!R0||!M)return;Object.assign(R0,{k,base:cont?cont.base:M.v(),n:cont?cont.n:M.n(),ok:0,ini:G.dia,cont:null});log(`Plano da estação: ${M.t(R0.n).toLowerCase()}.`,'good');sfx('pop');salvar()}
function rumoCheca(){if(!RUMO.on||!G||G.fim||paused||!G.rumo||!G.rumo.k||G.rumo.ok)return;const R0=G.rumo;if(rumoProg(R0)<R0.n)return;const P=rumoPremio(R0.est,R0.k);R0.ok=G.dia+1;G.din+=P.din;if(G.hoje)G.hoje.ganhos+=P.din;ganhaXP(P.xp);guardarItem(P.item[0],P.item[1]);G.est.rumos=(G.est.rumos||0)+1;sfx('nivel');
 log(`Plano da estação cumprido: ${RUMO_META[R0.k].t(R0.n).toLowerCase()} (+${brl(P.din)}).`,'good');
 sheet('Você conseguiu!',`<p><b>${RUMO_META[R0.k].t(R0.n)}.</b> Era o seu plano para ${rumoNomeArt(R0.est)}.</p><div class="card"><b>+${brl(P.din)}</b><span class="sm">e ${P.item[1]} ${BOLSA[P.item[0]].n.toLowerCase()}</span></div><p class="sm dim">Até ${rumoNomeArt(R0.est+1)}, aproveite do seu jeito.</p>`,[{t:'Que bom',cls:'y',f:()=>fecharSheet()}])}
const rumoNomeArt=i=>`${RUMO_ART[i%4]} ${RUMO_EST[i%4]}`;
setInterval(()=>{try{rumoCheca()}catch(e){}},1300);
{const e0=entregar;entregar=function(p){const n0=G.pedidos.length,r=e0(p);if(G.pedidos.length<n0){const k=G.est.pedidosEnt=(G.est.pedidosEnt||0)+1;if(RUMO.on&&k<=RUMO_PEDIDO[1]){G.din+=RUMO_PEDIDO[0];if(G.hoje)G.hoje.ganhos+=RUMO_PEDIDO[0];ganhaXP(15);log(`Cliente novo: +${brl(RUMO_PEDIDO[0])} pela primeira entrega.`,'good');juiceTexto(`Cliente novo +${brl(RUMO_PEDIDO[0])}`,'#F2C230')}}return r}}
// no começo do jogo, o empurrão que as primeiras conquistas davam vem de uma vez, na primeira manhã
{const nd0=novoDiaExtra;novoDiaExtra=function(msgs){nd0(msgs);if(RUMO.on&&G.dia===1&&!G.vaquinha){G.vaquinha=1;G.din+=RUMO_VAQUINHA;if(G.hoje)G.hoje.ganhos+=RUMO_VAQUINHA;msgs.push(`A vizinhança fez uma vaquinha para o viveiro reabrir: +${brl(RUMO_VAQUINHA)}.`)}}}
{const i0=implantar;implantar=function(...a){const P=G.prad,f0=P&&P.fase,r=i0(...a);if(P&&P.fase==='acomp'&&f0!=='acomp')G.est.rumoProj=(G.est.rumoProj||0)+1;return r}}

/* ===== hoje: a coisa mais útil agora ===== */
function rumoHoje(){const nm=l=>SP[l.sp].nome,S=[];for(const a in G.slots)for(const s of G.slots[a])if(s.on!==false)S.push([a,s,s.lote!=null?lote(s.lote):null]);
 const com=S.filter(x=>x[2]),seco=com.filter(x=>x[1].agua<30),form=com.filter(x=>x[1].formiga),f=fase=>com.filter(x=>x[2].fase===fase),L=[];
 if(form.length)return `Tirar as formigas ${form.length>1?`de ${form.length} lotes`:`do lote de ${nm(form[0][2])}`}`;
 if(seco.length)return `Regar ${seco.length>1?`${seco.length} lotes`:nm(seco[0][2])}: a terra está seca`;
 const ped=G.pedidos.find(p=>{try{return !p.flor&&alocar(p).ok}catch(e){return false}});if(ped)return `Entregar o pedido de ${ped.cliente}`;
 if(f('plantulas').length&&S.some(x=>x[0]==='bancada'&&!x[2]))return `Repicar ${nm(f('plantulas')[0][2])}: já tem folha`;
 const A=chgAreas().find(chgTem);if(A)return `Ver a pegada nova ${chgEhP(A)?'no '+chgNomeA(A):'na '+A.n}`;
 if(f('formada').length&&S.some(x=>x[0]==='sol'&&!x[2]))return `Levar ${nm(f('formada')[0][2])} para o sol`;
 const fe=festaDia(G.dia);if(fe&&G.hora<22*60)return `Ir à festa: ${fe.n}, das 16h às 22h`;
 for(const id in G.amz||{})if(amzDef(id)&&amzAniv(id)&&amz(id).g!==G.dia)return `Dar um presente para ${amzNome(id)}: é aniversário`;
 if(f('pronta').length)return `Pôr ${nm(f('pronta')[0][2])} na caixa de vendas`;
 const P=(G.prads||[]).find(P=>P.fase==='acomp'&&(P.mato>45||P.form>35));if(P)return `${P.mato>45?'Capinar':'Pôr isca de formiga'} no ${chgNomeA(P)}`;
 const Q=(G.prads||[]).find(P=>P.fase==='diagnostico');if(Q)return `Fazer o diagnóstico do ${chgNomeA(Q)}`;
 if(G.lotes.some(l=>l.fase==='frutos'))return 'Beneficiar os frutos no galpão';
 const vaga=S.some(x=>['bancada','canteiro'].includes(x[0])&&!x[2]),sem=G.lotes.find(l=>l.fase==='sementes');if(sem&&vaga)return `Semear ${nm(sem)}`;
 if(vaga){const s=todas().find(s=>temFruto(s)&&SCN.mata.base.some(o=>o.k==='arvore'&&o.sp===s));if(s)return `Coletar ${SP[s].nome} na mata: está com fruto`}
 const v=Object.keys(AMIGO).find(id=>G.amz&&G.amz[id]&&amz(id).c!==G.dia);return v?`Dia livre. ${amzNome(v)} ia gostar de uma visita`:'Dia livre: passeie, pesque ou visite uma mata'}
let rumoCacheT=0,rumoCacheV='';const rumoHojeC=()=>{const t=performance.now();if(t-rumoCacheT>900||!rumoCacheV){rumoCacheT=t;try{rumoCacheV=rumoHoje()}catch(e){rumoCacheV='Cuidar do viveiro'}}return rumoCacheV};
function rumoLinhaEst(){const R0=rumoEst();if(!R0)return `A primavera começa em ${rumoFim()} dia${rumoFim()>1?'s':''}`;if(!R0.k)return `Escolha o plano d${rumoNomeArt(R0.est)}`;return R0.ok?`Plano d${rumoNomeArt(R0.est)} cumprido`:`${RUMO_META[R0.k].t(R0.n)} · ${fmt(rumoProg(R0))} de ${fmt(R0.n)}`}
{const h0=htmlMeta;htmlMeta=function(){return RUMO.on?`Hoje: ${esc(rumoHojeC())}<small>${esc(rumoLinhaEst())}</small>`:h0()}}
document.getElementById('obj').addEventListener('click',e=>{if(!RUMO.on||!G||paused||G.fim||e.target.closest('[data-skip]')||G.tut!=='off')return;abrirPlano()});

/* ===== a tela ===== */
const rumoBarra=(v,n)=>`<div class="legadobar"><i style="width:${Math.min(100,Math.round(v/Math.max(1,n)*100))}%"></i></div>`;
function rumoCartaz(k,i,cont){const M=RUMO_META[k],n=cont?cont.n:M.n();return `<button class="rop" data-fn="rumoE" data-k="${k}"${cont?' data-c="1"':''}><small>${cont?'Continuar o de antes':({t:'Trabalho',n:'Natureza',g:'Gente'})[M.g]}</small><b>${M.t(n)}</b><span>${cont?`Você já fez ${fmt(Math.min(n,Math.max(0,M.v()-cont.base)))}.`:M.pq}</span></button>`}
function abrirPlano(){const R0=rumoEst(),m=METAS[G.meta];SHEETFN.rumoE=ds=>{rumoEscolhe(ds.k,ds.c?G.rumo.cont:null);abrirPlano()};
 const P=R0&&rumoPremio(R0.est,R0.k),pt=P&&`${brl(P.din)} e ${P.item[1]} ${BOLSA[P.item[0]].n.toLowerCase()}`;let est;
 if(!R0)est=`<p>A primavera começa em ${rumoFim()} dia${rumoFim()>1?'s':''}. Aí você escolhe um plano para a estação inteira.</p>`;
 else if(!R0.k)est=`<p>O que você quer fazer nesta estação? Escolha um. Vale ${brl(P.din)} e insumos.</p><div class="ropg">${R0.cont?rumoCartaz(R0.cont.k,0,R0.cont):''}${R0.op.slice(0,R0.cont?2:3).map(k=>rumoCartaz(k)).join('')}</div>`;
 else est=`<p><b>${RUMO_META[R0.k].t(R0.n)}</b></p>${rumoBarra(rumoProg(R0),R0.n)}<p class="sm">${R0.ok?'Cumprido. A próxima escolha vem com a próxima estação.':`${fmt(rumoProg(R0))} de ${fmt(R0.n)} · prêmio: ${pt}`}</p>`;
 let son='<p>Todos os capítulos cumpridos. Seu viveiro é modelo na região.</p>';if(m){const [v,a]=m.p();son=`<p><b>${m.t}:</b> ${m.d.charAt(0).toLowerCase()+m.d.slice(1)}.</p>${rumoBarra(v,a)}<p class="sm">${m.fmt?m.fmt():`${fmt(Math.min(v,a))} de ${fmt(a)}`} · capítulo ${G.meta+1} de ${METAS.length} · prêmio: ${premioTxt(m.premio)}</p>`}
 sheet('Meu plano',`<div class="rcx"><h3>Hoje</h3><p><b>${esc(rumoHojeC())}.</b></p></div><div class="rcx"><h3>${R0?`N${rumoNomeArt(R0.est)}`:'Esta estação'}${R0?` <small>faltam ${rumoFim()} dia${rumoFim()>1?'s':''}</small>`:''}</h3>${est}</div><div class="rcx"><h3>Grande sonho</h3>${son}</div>`,[{t:'Fechar',cls:'y',f:()=>fecharSheet()},{t:'Álbum',f:()=>{fecharSheet();gTab='conq';abrirGestao()}}])}
/* a escolha aparece uma vez, na primeira manhã da estação, quando a tela está livre */
{let livre=0;const u0=updateGente;updateGente=function(dt){u0(dt);if(!RUMO.on||!G||G.fim||G.tut!=='off'||rumoIdx()<1)return;const R0=rumoEst();if(!R0||R0.k||R0.viu)return;if(paused||CHG.on||MANHA.aberta||MAO||FALA.on||G.hora>=12*60||!['viveiro','casa'].includes(scene.nome)||!document.getElementById('sheet').hidden){livre=0;return}livre+=dt;if(livre<3)return;livre=0;R0.viu=1;abrirPlano()}}
AMANHA_EXTRA.push(d=>RUMO.on&&rumoIdx(d)!==rumoIdx(d-1)?{p:1.2,k:'estacao',i:'☘',c:'#2E7A2A',t:`Começa ${rumoNomeArt(rumoIdx(d))}: dia de escolher o plano da estação.`}:null);

/* ===== o que sai da frente ===== */
{const c0=checaTarefa;checaTarefa=function(){if(!RUMO.on)return c0()}}
{const m0=misReceber;misReceber=function(i){if(!RUMO.on)return m0(i)}}
/* Álbum: lembranças com data, marcos, coleções, atlas e segredos num lugar só */
let albTab='lemb';
{const c0=GT.conq;GT.conq=()=>{if(!RUMO.on)return c0();SHEETFN.alb=ds=>{albTab=ds.t;gTab='conq';abrirGestao()};const C=G.conq||{},abas=[['lemb','Lembranças'],['matas','Matas'],['colecoes','Coleções'],['atlas','Atlas'],['segredos','Segredos'],['marcos','Marcos']];
  let h=`<div class="row">${abas.map(([k,t])=>`<button data-fn="alb" data-t="${k}" class="${albTab===k?'y':''}">${t}</button>`).join('')}</div>`;
  if(albTab==='lemb'){const l=CONQ.filter(([k])=>C[k]).sort((a,b)=>C[b[0]]-C[a[0]]);h+=l.length?`<div class="albg">${l.map(([k,n])=>`<div><span>${rumoData(C[k]-1)}</span><b>${n}</b></div>`).join('')}</div><p class="sm dim">${CONQ.length-l.length?`Ainda há ${CONQ.length-l.length} para viver.`:'Você viveu todas.'}</p>`:'<p>As primeiras vezes vão ficar guardadas aqui, com a data.</p>'}
  else if(albTab==='matas'){const l=G.matas||[];h+=l.length?mtLista():'<p>Quando um projeto de restauração termina, a mata dele aparece aqui.</p>';setTimeout(mtPintaLista,0)}
  else{const t0=dTab;dTab=albTab;const x=GT.descob();dTab=t0;h+=x.slice(x.indexOf('</div>')+6)}
  return h}}
const rumoData=d=>`${d%DPM+1} de ${MES[mes(d)]}, ano ${ano(d)-2025}`;
{const a0=abrirGestao;abrirGestao=function(...a){a0(...a);if(!RUMO.on)return;const t=document.querySelector('#sheet .tabs');if(!t)return;const d=t.querySelector('[data-tab=descob]');if(d)d.remove();const c=t.querySelector('[data-tab=conq]');if(c)c.textContent='Álbum'}}
{const j0=GT.jogo;GT.jogo=()=>j0()+`<h3>Metas</h3><p class="sm">Meu plano: hoje, estação e grande sonho. Antigas: tarefa do dia, missões da semana e conquistas em dinheiro, como até a 1.13.</p><div class="row"><button data-jogo="metas:1" class="${RUMO.on?'y':''}">Meu plano</button><button data-jogo="metas:0" class="${RUMO.on?'':'y'}">Antigas</button></div>`}
{const a0=acaoJogo;acaoJogo=function(a){if(typeof a==='string'&&a.startsWith('metas:')){RUMO.on=a.slice(6)==='1';try{RUMO.on?localStorage.removeItem('viveiro-metas'):localStorage.setItem('viveiro-metas','antigas')}catch(e){}hud();return abrirGestao()}return a0(a)}}
{const st=document.createElement('style');st.textContent=`.rcx{background:rgba(255,250,235,.65);border:2px solid #C8A068;border-radius:4px;padding:8px 12px;margin:0 0 9px}.rcx h3{margin:0 0 3px}.rcx h3 small{font-size:13px;color:var(--dim);font-weight:400}.rcx p{margin:3px 0}
.ropg{display:flex;flex-direction:column;gap:7px;margin-top:6px}.rop{display:block;width:100%;text-align:left;padding:9px 12px;white-space:normal;line-height:1.25}.rop small,.rop b,.rop span{display:block}.rop small{font-size:13px;color:var(--dim)}.rop b{font-size:17px}.rop span{font-size:15px;font-weight:400}
.albg{display:flex;flex-direction:column;margin:8px 0}.albg div{display:grid;grid-template-columns:130px minmax(0,1fr);gap:8px;padding:5px 2px;border-bottom:1px solid rgba(138,90,46,.25);font-size:16px;line-height:1.3}.albg span{color:var(--dim);font-size:15px}#obj{cursor:pointer}`;document.head.appendChild(st)}
