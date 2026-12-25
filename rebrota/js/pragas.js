"use strict";
/* ---------- 1.12: pragas, doenças e mato que aparecem de vez em quando, com controle natural e biológico ----------
   Viveiro: cada espaço com mudas pode ganhar UM problema (G.slots[a][i].praga={k,d,sev}); à noite ele tira uma fração das mudas
   (dano × gravidade, que sobe a cada noite sem tratamento). O sinal aparece no canteiro/bancada; a ficha do espaço mostra o que é
   e os tratamentos. A chance depende da época, do clima, da água, da diversidade de espécies e da prevenção (tela antiafídeo,
   hotel de insetos, flores nativas, piso de brita, Trichoderma no substrato).
   Campo: lagarta e cupim nos projetos de restauração (P.praga), tratados no painel do projeto, estando na área.
   Produtos biológicos e caldas são itens da mochila vendidos na Agropecuária (aba "Controle natural").
   Fontes: Embrapa (manejo integrado de pragas e doenças em viveiros florestais; controle biológico com Bacillus thuringiensis,
   Beauveria bassiana, Metarhizium anisopliae e Trichoderma; caldas bordalesa e sulfocálcica). ⚠️ doses do jogo simplificadas. */

const BIO={// itens da mochila
 bio_joaninha:{n:'Joaninhas (pote)',c:45,t:'Inimigo natural: cada joaninha come dezenas de pulgões por dia. Solte perto das mudas atacadas.'},
 bio_bt:{n:'Bacillus thuringiensis (Bt)',c:38,t:'Bactéria que só faz mal às lagartas: elas comem a folha pulverizada e param de comer.'},
 bio_beauveria:{n:'Fungo Beauveria bassiana',c:42,t:'Fungo que ataca insetos como mosca-branca e cochonilha. Não faz mal às plantas nem às abelhas na dose certa.'},
 bio_metarhizium:{n:'Fungo Metarhizium anisopliae',c:42,t:'Fungo de solo que controla cupins e cigarrinhas.'},
 bio_trichoderma:{n:'Fungo Trichoderma',c:30,t:'Fungo "do bem" que protege a raiz contra fungos que causam o tombamento.'},
 cal_bordalesa:{n:'Calda bordalesa (kit)',c:16,t:'Sulfato de cobre e cal: protege contra oídio e manchas nas folhas. Permitida na agricultura orgânica.'},
 cal_sulfo:{n:'Calda sulfocálcica',c:18,t:'Enxofre e cal: controla ácaros, cochonilhas e oídio.'},
 bio_sabao:{n:'Sabão neutro e óleo vegetal',c:6,t:'Calda caseira contra pulgão, cochonilha e mosca-branca. Funciona em ataques leves.'},
 bio_armadilha:{n:'Armadilhas amarelas (10)',c:20,t:'Placas adesivas amarelas: atraem e prendem mosca-branca e pulgões com asa.'}};
for(const [k,B] of Object.entries(BIO))BOLSA[k]={n:B.n,pilha:10,c:B.c,t:B.t};
const PRAGA={
 pulgao:{n:'Pulgão',areas:'bancada sol grande arvore',meses:[7,8,9,10,11],cond:'seco',dano:.05,cor:'#9AD040',
  t:'Insetinhos verdes que sugam a seiva das folhas novas, que enrolam e amarelam.',trat:['bio_joaninha','bio_sabao','bio_armadilha']},
 cochonilha:{n:'Cochonilha',areas:'bancada grande arvore',meses:null,cond:'sombra',dano:.035,cor:'#F4F0E0',
  t:'Pontinhos brancos de cera grudados no caule e nas folhas. Sugam a planta e atraem formigas.',trat:['cal_sulfo','bio_sabao','bio_beauveria','catar']},
 moscabranca:{n:'Mosca-branca',areas:'sol bancada grande',meses:[10,11,0,1,2],cond:'calor',dano:.04,cor:'#FFFFFF',
  t:'Mosquinhas brancas que levantam voo quando você mexe nas mudas. Sugam a seiva e espalham doenças.',trat:['bio_beauveria','bio_armadilha','bio_sabao']},
 lagarta:{n:'Lagarta',areas:'bancada sol grande arvore',meses:[10,11,0,1,2,3],cond:'chuva',dano:.06,cor:'#7A9A30',
  t:'Lagartas de mariposas comem as folhas: aparecem furos e folhas roídas pela borda.',trat:['bio_bt','catar']},
 acaro:{n:'Ácaro',areas:'sol grande',meses:[6,7,8,9],cond:'seco',dano:.04,cor:'#D86A3A',
  t:'Bichinhos quase invisíveis que deixam a folha pontilhada e amarelada, com teias finas. Adoram tempo seco.',trat:['cal_sulfo','molhar']},
 oidio:{n:'Oídio',areas:'bancada canteiro',meses:[4,5,6,7],cond:'umido',dano:.04,cor:'#E8E8E0',
  t:'Fungo que forma um pó branco nas folhas. Aparece com umidade alta e pouca ventilação.',trat:['cal_bordalesa','cal_sulfo','arejar']},
 mancha:{n:'Manchas nas folhas',areas:'bancada sol grande arvore',meses:[11,0,1,2,3],cond:'chuva',dano:.04,cor:'#4A3A2A',
  t:'Fungos (como a antracnose) fazem manchas escuras e secas nas folhas nos meses de chuva.',trat:['cal_bordalesa','arejar']},
 fungosolo:{n:'Fungo de solo',areas:'canteiro bancada',meses:null,cond:'encharcado',dano:.1,cor:'#8A7A6A',
  t:'Fungos do substrato encharcado apodrecem o colo das plântulas, que tombam.',trat:['bio_trichoderma','secar']},
 mato:{n:'Mato',areas:'canteiro sol grande',meses:[10,11,0,1,2,3,4],cond:'',dano:.02,cor:'#5AAE3E',
  t:'Tiririca e capim nascem no meio das mudas e roubam água, luz e adubo.',trat:['capinar','cobertura']}};
const ACAO_PRAGA={catar:{n:'Catar à mão',en:6,ef:.6,t:'Funciona em ataques pequenos.'},molhar:{n:'Molhar as folhas',en:3,ef:.65,t:'Ácaros detestam umidade.'},
 arejar:{n:'Arejar e espaçar as mudas',en:5,ef:.55,t:'Menos umidade parada nas folhas.'},secar:{n:'Parar de regar até secar',en:1,ef:.6,t:'Sem água parada, o fungo perde força.'},
 capinar:{n:'Capinar',en:5,ef:.95,t:'Arranca o mato pela raiz.'},cobertura:{n:'Cobrir com palha (casca de arroz)',en:4,ef:.9,t:'A cobertura morta abafa o mato por um tempo.',custo:8}};
const nomeTrat=k=>BIO[k]?BIO[k].n:ACAO_PRAGA[k].n;

/* ===== chance ===== */
function prevPraga(k){let m=1;const mv=typeof mvEfeito==='function'?mvEfeito:()=>1;
 if(['pulgao','moscabranca'].includes(k))m*=mv('afideo');if(['pulgao','cochonilha','moscabranca','lagarta','acaro'].includes(k))m*=mv('inimigos');
 if(G.dec&&Object.values(G.spot||{}).includes('flores')&&['pulgao','cochonilha','moscabranca','lagarta'].includes(k))m*=.8;
 if(k==='mato')m*=mv('mato');if(k==='fungosolo')m*=mv('fungosolo');if(['oidio','mancha'].includes(k))m*=mv('fungofolha');return m}
function diversidadeViveiro(){const n={};let t=0;for(const l of G.lotes)if(slotDe(l)){n[l.sp]=(n[l.sp]||0)+1;t++}if(t<3)return 1;const mx=Math.max(...Object.values(n))/t;return mx>.5?1.5:Object.keys(n).length>=6?.75:1}
function chancePraga(k,a,s,l){const P=PRAGA[k],m=mes();if(!P.areas.split(' ').includes(a))return 0;let c=.007;
 if(P.meses&&!P.meses.includes(m))c*=.25;const ch=G.clima==='chuva'||G.clima==='tempestade';
 if(P.cond==='seco'&&(ch||[0,1,2].includes(m)))c*=.4;if(P.cond==='chuva'&&ch)c*=2;if(P.cond==='calor'&&G.clima==='calor')c*=2;
 if(P.cond==='umido'&&s.agua>85)c*=2;if(P.cond==='encharcado')c=s.agua>95&&['germinando','plantulas'].includes(l.fase)?.08:s.agua>90?.01:0;
 if(P.cond==='sombra'&&a==='bancada')c*=1.4;if(k==='mato'&&a==='canteiro'&&l.fase==='germinando')c*=1.5;
 if(G.dia<6)c*=.2;return c*prevPraga(k)*diversidadeViveiro()*(s.protegido>0?.2:1)}
// noite: dano, gravidade e problemas novos
{const d0=dormir;dormir=function(){const novos=[];
 for(const a in G.slots)G.slots[a].forEach((s,i)=>{if(!s||s.lote==null)return;const l=lote(s.lote);if(!l)return;if(s.protegido>0)s.protegido--;
  if(s.praga){const P=PRAGA[s.praga.k];s.praga.sev=Math.min(4,(s.praga.sev||1)+.5);perde(l,P.dano*s.praga.sev*.5,P.n.toLowerCase());if(!lote(l.id))s.praga=null;return}
  for(const k in PRAGA){if(Math.random()<chancePraga(k,a,s,l)){s.praga={k,d:G.dia,sev:1};novos.push(`${PRAGA[k].n} em ${SP[l.sp].nome} (${AREA[a].toLowerCase()} ${i+1})`);break}}});
 PRAGA_MANHA.length=0;PRAGA_MANHA.push(...novos);return d0.apply(this,arguments)}}
const PRAGA_MANHA=[];
{const nd0=novoDiaExtra;novoDiaExtra=function(msgs){nd0(msgs);if(PRAGA_MANHA.length)msgs.push(`Apareceu problema no viveiro: ${PRAGA_MANHA.join('; ')}. Veja o espaço e trate, de preferência com controle natural.`);PRAGA_MANHA.length=0;diaPragaCampo(msgs)}}
{const r0=remover;remover=function(l){const s=slotDe(l);if(s&&s.s)s.s.praga=null;return r0(l)}}

/* ===== tratar ===== */
function tratarSlot(a,i,k){const s=G.slots[a][i];if(!s||!s.praga)return;const P=PRAGA[s.praga.k];
 if(BIO[k]){if(!(G.bolsa[k]>0))return toast(`Sem ${BIO[k].n.toLowerCase()} na mochila. A Agropecuária vende.`);if(!cansa(3))return;G.bolsa[k]--;passaTempo(20)}
 else{const A=ACAO_PRAGA[k];if(A.custo&&G.din<A.custo)return toast('Dinheiro insuficiente.');if(!cansa(A.en))return;if(A.custo)gastar(A.custo);passaTempo(30);if(k==='secar')s.agua=Math.min(s.agua,60)}
 const ef=BIO[k]?.92:ACAO_PRAGA[k].ef;if(Math.random()<ef){s.praga=null;s.protegido=BIO[k]?6:k==='cobertura'?8:2;sfx('coleta');burst(G.px*TS,G.py*TS-8,10,['#9AD040','#FFF4D6'],{up:24});
  juiceTexto(`${P.n}: resolvido!`,'#9CFF8C');ganhaXP(4);G.est.pragasTratadas=(G.est.pragasTratadas||0)+1;if(BIO[k])G.est.bioUsos=(G.est.bioUsos||0)+1;log(`${P.n} controlado com ${nomeTrat(k).toLowerCase()}.`,'good')}
 else{s.praga.sev=Math.max(1,s.praga.sev-1);toast(`O ataque diminuiu, mas ainda não acabou. Tente de novo ou use outro tratamento.`,3500)}fecharSheet()}
SHEETFN.tratar=ds=>tratarSlot(ds.a,+ds.i,ds.k);
function htmlPraga(a,i){const s=G.slots[a][i];if(!s||!s.praga)return '';const P=PRAGA[s.praga.k],sev=['','leve','leve','médio','forte','muito forte'][Math.round(s.praga.sev)]||'forte';
 return `<div class="card" style="border-color:#B0301E"><h3>⚠ ${P.n} (ataque ${sev})</h3><p class="sm">${P.t}</p><p class="sm dim">Cada noite sem tratar, ele leva uma parte das mudas e fica mais forte.</p><div class="row">${P.trat.map(k=>{const bio=!!BIO[k],tem=bio?(G.bolsa[k]||0):1;
  return `<button class="${bio?'y':''}" data-fn="tratar" data-a="${a}" data-i="${i}" data-k="${k}" ${bio&&!tem?'disabled':''}>${nomeTrat(k)}${bio?` (${tem})`:ACAO_PRAGA[k].custo?` · ${brl(ACAO_PRAGA[k].custo)}`:''}</button>`}).join('')}</div>
  <button data-info="saber:pragas" class="sm">Como funciona o controle natural</button></div>`}
{const as0=agirSlot;agirSlot=function(o){const r=as0(o);if(o&&o.k==='slot'){const sh=document.getElementById('sheet'),h=htmlPraga(o.a,o.i);if(h&&!sh.hidden)sh.querySelector('.bb')?.insertAdjacentHTML('afterbegin',h)}return r}}
// sinal no canteiro/bancada
{const ds0=drawSlot;drawSlot=function(c,o,t){const r=ds0(c,o,t);const s=G&&G.slots&&G.slots[o.a]&&G.slots[o.a][o.i];if(!s||!s.praga||slotTravado(o))return r;const P=PRAGA[s.praga.k],X=o.x*TS,Y=o.y*TS,W=o.w*TS,Hh=o.h*TS;
 const n=4+Math.round(s.praga.sev*3);for(let k=0;k<n;k++){const hh=H(o.i*13+k,k*7+o.x);let x=X+2+hh%(W-4),y=Y+2+(hh>>5)%Math.max(2,Hh-4);
  if(s.praga.k==='moscabranca'){x+=Math.round(Math.sin(t*3+k)*2);y-=2+Math.round((t*6+k*2)%5)}R(c,P.cor,x,y,s.praga.k==='mato'?1:2,s.praga.k==='mato'?3:1)}
 if(Math.floor(t*2)%2===0){R(c,'#B0301E',X+W-6,Y-9,5,7);R(c,'#FFF4D6',X+W-4,Y-8,1,3);R(c,'#FFF4D6',X+W-4,Y-4,1,1)}return r}}

/* ===== campo (projetos de restauração) ===== */
const PRAGA_CAMPO={lagarta:{n:'Lagartas desfolhando as mudas',t:'Lagartas comem as folhas das mudas novas. O crescimento cai até você tratar.',trat:['bio_bt','catar'],cresc:.7,mort:0,meses:[10,11,0,1,2,3]},
 cupim:{n:'Cupins nas raízes',t:'Cupins de solo atacam a raiz e o colo das mudas, que murcham de repente.',trat:['bio_metarhizium'],cresc:.9,mort:.003,meses:[5,6,7,8,9]}};
function diaPragaCampo(msgs){for(const P of (G.prads||[])){if(!P||P.fase!=='acomp')continue;if(P.praga){P.praga.d=(P.praga.d||0)+1;const Q=PRAGA_CAMPO[P.praga.k];if(Q.mort&&P.vivas>0){const m=Math.round(P.vivas*Q.mort+Math.random()*.6);P.vivas=Math.max(0,P.vivas-m);P.mortas+=m}continue}
 for(const k in PRAGA_CAMPO){const Q=PRAGA_CAMPO[k];if(Math.random()<(Q.meses.includes(mes())?.03:.006)*(P.semPraga>0?.2:1)){P.praga={k,d:0};msgs.push(`Projeto ${TIPOS_PRAD[P.tipo].n}: ${Q.n.toLowerCase()}! Vá até a área tratar.`);break}}if(P.semPraga>0)P.semPraga--}}
{const cc0=cresceCovas;cresceCovas=function(P,dAlt,antes){return cc0(P,P.praga?dAlt*PRAGA_CAMPO[P.praga.k].cresc:dAlt,antes)}}
SHEETFN.tratarCampo=ds=>{const P=G.prad,k=ds.k;if(!P||!P.praga)return;if(!scene||cenaDe(P)!==scene)return toast('Vá até a área do projeto para tratar.');
 if(BIO[k]){if(!(G.bolsa[k]>=2))return toast(`Precisa de 2 ${BIO[k].n.toLowerCase()} na mochila para a área toda.`);if(!cansa(8))return;G.bolsa[k]-=2}else{if(!cansa(14))return}passaTempo(90);
 const ef=BIO[k]?.95:.55;if(Math.random()<ef){log(`Projeto: ${PRAGA_CAMPO[P.praga.k].n.toLowerCase()} controlado com ${nomeTrat(k).toLowerCase()}.`,'good');P.praga=null;P.semPraga=10;G.est.pragasTratadas=(G.est.pragasTratadas||0)+1;if(BIO[k])G.est.bioUsos=(G.est.bioUsos||0)+1;sfx('coleta');ganhaXP(8);toast('Praga controlada!')}else toast('Ainda tem bastante. Tente de novo amanhã ou use o produto biológico.',3500);fecharSheet()};
{const pp0=painelPrad;painelPrad=function(){const r=pp0.apply(this,arguments);const P=G.prad,sh=document.getElementById('sheet');if(P&&P.praga&&!sh.hidden){const Q=PRAGA_CAMPO[P.praga.k];
 sh.querySelector('.bb')?.insertAdjacentHTML('afterbegin',`<div class="card" style="border-color:#B0301E"><h3>⚠ ${Q.n}</h3><p class="sm">${Q.t}</p><div class="row">${Q.trat.map(k=>`<button class="${BIO[k]?'y':''}" data-fn="tratarCampo" data-k="${k}">${nomeTrat(k)}${BIO[k]?` (${G.bolsa[k]||0}/2)`:''}</button>`).join('')}</div></div>`)}return r}}
// sinal nas covas: folhas roídas ou muda murcha
{const dp0=drawPradArea;drawPradArea=function(c,t){const r=dp0(c,t);if(!scene||!scene.covas||!G)return r;const P=pradDaCena(scene);if(!P||!P.praga||!P.cv)return r;
 for(let i=0;i<scene.covas.length;i+=5){const k=P.cv[i];if(!k||!k.viva)continue;const cv=scene.covas[i],X=Math.round(cv.x*TS),Y=Math.round(cv.y*TS);
  if(P.praga.k==='lagarta'){R(c,'#7A9A30',X+2,Y-3,3,1);R(c,'#4A6A20',X+4,Y-3,1,1)}else{R(c,'#C8B890',X-3,Y+1,2,1);R(c,'#C8B890',X+2,Y+2,2,1)}}return r}}

/* ===== loja: aba de controle natural na Agropecuária ===== */
{const ag0=abrirAgropecuaria;abrirAgropecuaria=function(tab){if(tab==='bio'||(!tab&&agTab==='bio')){ag0('insumos');agTab='bio';const sh=document.getElementById('sheet');const bb=sh.querySelector('.bb');if(!bb)return;
  [...bb.children].slice(2).forEach(el=>el.remove());bb.querySelectorAll('[data-fn=agtab]').forEach(b=>b.classList.toggle('y',b.dataset.t==='bio'));
  bb.insertAdjacentHTML('beforeend',`<p class="sm">Controle natural e biológico: em vez de veneno, use inimigos naturais, fungos e bactérias que só atacam a praga, e caldas permitidas na produção orgânica.</p><div class="grid">${Object.keys(BIO).map(k=>{const B=BOLSA[k];return `<div class="card"><b>${B.n}</b><span class="sm">${B.t}</span><span class="sm dim">Na mochila: ${G.bolsa[k]||0}</span><div class="row"><button data-fn="agcompra" data-k="${k}" data-n="1" ${G.din<B.c?'disabled':''}>1 · ${brl(B.c)}</button><button data-fn="agcompra" data-k="${k}" data-n="5" ${G.din<B.c*5?'disabled':''}>5 · ${brl(B.c*5)}</button></div></div>`}).join('')}</div>`);
  const a0=SHEETFN.agcompra;SHEETFN.agcompra=ds=>{a0(ds);if(BIO[ds.k])abrirAgropecuaria('bio')};return}
 ag0(tab);const row=document.querySelector('#sheet .bb .row');if(row&&!row.querySelector('[data-t=bio]'))row.insertAdjacentHTML('beforeend','<button data-fn="agtab" data-t="bio">Controle natural</button>')}}
SABER.pragas={cat:'viveiro',t:'Pragas e doenças: o manejo integrado',get pags(){return [
 `<p>Todo viveiro tem bichos e fungos. O segredo do <b>manejo integrado de pragas</b> é prevenir antes de combater: mudas bem nutridas, rega na medida, ventilação, viveiro limpo e muitas espécies misturadas. Monocultura chama praga.</p>`,
 `<p><b>Controle biológico</b> é usar um ser vivo contra outro: joaninhas comem pulgões; a bactéria <i>Bacillus thuringiensis</i> só ataca lagartas; os fungos <i>Beauveria</i> e <i>Metarhizium</i> atacam insetos e cupins; o <i>Trichoderma</i> protege a raiz. Eles não envenenam a água nem as abelhas.</p>`,
 `<p>As <b>caldas</b> bordalesa (cobre e cal) e sulfocálcica (enxofre e cal) são permitidas na agricultura orgânica e protegem contra fungos e ácaros. Armadilhas amarelas prendem mosca-branca. Para o mato: capina, palha e piso de brita.</p>`,
 `<p>Por que não usar veneno? Agrotóxico mata também os inimigos naturais, contamina a água e as abelhas e a praga volta mais forte. Em restauração, a ideia é justamente trazer a vida de volta. Fonte: Embrapa (manejo integrado e controle biológico).</p>`]}};
