"use strict";
/* ---------- projetos de restauração, parte 3 (versão 1.6.0): cada muda no seu lugar ----------
   - Ao implantar, cada cova guarda a própria muda: espécie (a que você escolheu no plano cova por cova),
     altura, saúde, dia do plantio. Clique numa árvore do projeto para ver a ficha dela e acompanhar.
   - As mortes e o crescimento do dia são distribuídos cova por cova: quem tem vizinhas boas cresce mais
     e morre menos; quem está isolada ou em vizinhança ruim sofre primeiro.
   - Conforme a cobertura sobe, aparecem mais bichos na área e nascem plantas novas por conta própria
     (regenerantes de várias espécies). Projeto concluído "adequado" vira mata fechada.
   - No plano, dá para completar o orçamento com dinheiro do próprio bolso. */
function iniciarCovas(P){const sc=cenaDe(P);if(!sc||!sc.covas)return;const N=sc.covas.length;P.cv=sc.covas.map((c,i)=>({sp:especieCova(P,i),viva:1,alt:.35,sa:1,dia:G.dia}));P.unid=Math.max(1,P.plantadas/N)}
{const im0=implantar;implantar=function(){const P=G.prad,f0=P.fase;im0();if(P.fase==='acomp'&&f0!=='acomp')iniciarCovas(P)}}
{const g0=garantirExtra;garantirExtra=function(){g0();for(const P of (G.prads||[]))if(P.fase==='acomp'&&!P.cv){G.prad=P;iniciarCovas(P)}if(G.prads&&G.prads.length)G.prad=G.prads[Math.min(G.pradSel||0,G.prads.length-1)]}}
const covasVivas=P=>P.cv?P.cv.filter(c=>c.viva).length:0;
vivasCovas=function(P,sc){if(P.cv)return 0;return Math.round(P.vivas/Math.max(1,P.plantadas)*sc.covas.length*(P.plantadas>0?1:0))};
// o dia: mortes e crescimento distribuídos por cova
{const dp0=diaPrad;diaPrad=function(msgs){const lista=(G.prads||[]).filter(p=>p.fase==='acomp'&&p.cv),snap=lista.map(p=>[p,p.vivas,p.alt]);dp0(msgs);
 for(const [P,v0,a0] of snap){if(P.fase!=='acomp')continue;const sc=cenaDe(P),h=P.harmLoc||[],mortes=Math.max(0,v0-P.vivas),nMort=Math.floor(mortes/P.unid)+(Math.random()<(mortes/P.unid)%1?1:0),dAlt=P.alt-a0;
  const vivas=P.cv.map((c,i)=>i).filter(i=>P.cv[i].viva);
  for(let k=0;k<nMort&&vivas.length;k++){const pesos=vivas.map(i=>Math.max(.2,1.2-.3*(h[i]||0))*(2-P.cv[i].sa));let r=Math.random()*pesos.reduce((a,b)=>a+b,0),j=0;for(;j<pesos.length-1;j++){r-=pesos[j];if(r<=0)break}const i=vivas.splice(j,1)[0];P.cv[i].viva=0;P.cv[i].morreuEm=G.dia}
  for(const i of vivas){const c=P.cv[i],hh=H(i*17+P.seed,i*5)%100/100;c.alt=Math.min(9,c.alt+Math.max(0,dAlt)*(ehP(c.sp)?1.15:.85)*(1+.1*(h[i]||0))*(.85+.3*hh));
   c.sa=clamp(c.sa+((P.mato>55&&c.alt<2)||P.form>40||(P.f.gado&&!P.plano.cerca)?-.04:.03),.2,1)}}
 // fauna cresce com a cobertura do projeto selecionado
 const P=G.prad;if(P&&P.fase==='acomp'){const s0=G.prad;const cob=indicadores().cob/100;for(const k in BICHOS){const b=BICHOS[k];if(b.cenas.prad==null&&!b._prad0)continue;b._prad0=b._prad0||b.cenas.prad||0;b.cenas.prad=b._prad0+Math.round(cob*4)}G.prad=s0}}}
{const rp0=replantar;replantar=function(){const P=G.prad,v0=P.vivas;rp0();if(!P.cv)return;const n=Math.round((P.vivas-v0)/P.unid);const mortas=P.cv.map((c,i)=>i).filter(i=>!P.cv[i].viva).sort(()=>Math.random()-.5).slice(0,Math.max(0,n));for(const i of mortas)Object.assign(P.cv[i],{viva:1,alt:.35,sa:1,dia:G.dia,replantada:1})}}
// desenho: mudas pequenas, árvores grandes (clicáveis), covas mortas, regenerantes variados, mata fechada no fim
function regenerantesPrad(P,sc){const nr=Math.min(60,Math.round(P.regen/25)),lista=boasDe(P),out=[];for(let i=0;i<nr;i++){const h2=H(i*13,P.seed+i),x=(5+h2%24)*TS+((h2>>4)%14),y=(3+(h2>>9)%17)*TS+((h2>>13)%14);const sp=lista[(h2>>3)%Math.max(1,lista.length)]||'embauba';out.push({x,y,sp,st:2+((h2>>7)%3),i})}return out}
drawPlantioPrad=function(c,t){const P=G.prad,sc=SCN.prad;if(!P||!sc||!sc.covas)return;
 if(!P.cv){const n=Math.round(P.vivas/Math.max(1,P.plantadas)*sc.covas.length);sc.covas.forEach((cv,i)=>{const X=Math.round(cv.x*TS),Y=Math.round(cv.y*TS);if(i>=n){R(c,'#6A4A2A',X-2,Y-1,4,2);return}const sp=especieCova(P,i),a=altCova(P,i,sp);if(a>=.9)return;R(c,'rgba(0,0,0,.2)',X-3,Y,6,2);drawMuda(c,X,Y,sp,Math.max(2,Math.min(7,2+Math.round(a*6))))})}
 else sc.covas.forEach((cv,i)=>{const X=Math.round(cv.x*TS),Y=Math.round(cv.y*TS),k=P.cv[i];if(!k)return;if(!k.viva){R(c,'#6A4A2A',X-2,Y-1,4,2);R(c,'#8A7A5A',X,Y-6,1,6);return}if(k.alt>=.9)return;R(c,'rgba(0,0,0,.2)',X-3,Y,6,2);drawMuda(c,X,Y,k.sp,Math.max(2,Math.min(7,2+Math.round(k.alt*6))))});
 for(const r of regenerantesPrad(P,sc))drawMuda(c,r.x,r.y,r.sp,r.st);
 if(P.fase==='fim'&&P.notaFinal>=2){const rr=mulberry(P.seed);for(let i=0;i<26;i++){const x=(2+Math.floor(rr()*28))*TS,y=(2+Math.floor(rr()*19))*TS;if(Math.abs(y/TS-10.5)<1.6&&x/TS<7)continue;copa(c,x+8,y-6,11,7,'#2E6A2E','#1E4A22','#4A8A3A');R(c,'#4A3020',x+7,y-2,3,8)}}};
OBJ_DIN.push(()=>{const P=G.prad,sc=SCN.prad;if(!P||!P.cv||!sc||!sc.covas||scene!==sc||!(P.fase==='acomp'||P.fase==='fim'))return[];const out=[];
 for(let i=0;i<sc.covas.length;i++){const k=P.cv[i];if(!k||!k.viva||k.alt<.9)continue;const cv=sc.covas[i];out.push({k:'arvprad',i,sp:k.sp,a:k.alt,cx:cv.x,cy:cv.y,x:cv.x-.5,y:cv.y-1,w:1,h:1,act:1,solid:false})}return out});
ROTULO_OBJ.arvprad=o=>`${SP[o.sp].nome} plantada (${o.a.toFixed(1).replace('.',',')} m)`;
ACAO_OBJ.arvprad=o=>{const P=G.prad,k=P.cv[o.i],sc=SCN.prad,viz=vizPrad(sc)[o.i].filter(j=>P.cv[j]&&P.cv[j].viva).map(j=>P.cv[j].sp),h=(P.harmLoc&&P.harmLoc[o.i])||0,sem=Math.floor((G.dia-k.dia)/7);
 SHEETFN.fichaArv=()=>{fecharSheet();fichaSp(k.sp)};
 sheet(`${SP[k.sp].nome} · cova ${o.i+1}`,`<p class="sm dim"><i>${SP[k.sp].ci}</i> · ${GRUPOS[grupoDe(k.sp)].n}</p><div class="grid"><div class="card"><span class="sm dim">Altura</span><b class="px">${k.alt.toFixed(1).replace('.',',')} m</b></div><div class="card"><span class="sm dim">Idade</span><b class="px">${sem} semana(s)</b>${k.replantada?'<span class="sm">replantada</span>':''}</div><div class="card"><span class="sm dim">Saúde</span><div class="meter"><i style="width:${Math.round(k.sa*100)}%;background:${k.sa>.6?'#2E7A2A':k.sa>.35?'#D8A010':'#B0301E'}"></i></div></div><div class="card"><span class="sm dim">Harmonia com as vizinhas</span><b class="px" style="color:${h>=1?'#2E7A2A':h>=0?'#A07A10':'#B0301E'}">${harmPct(h)}%</b></div></div>
 <p class="sm"><b>Mudas neste ponto:</b> cerca de ${fmt(Math.round(P.unid))}. <b>Vizinhas vivas:</b> ${viz.length?[...new Set(viz)].map(s=>SP[s].nome).join(', '):'nenhuma'}.</p><p class="sm dim">${k.sa<.5?'Está sofrendo: capim alto, formigas ou gado. Cuide da área.':k.alt>3?'Já faz sombra e segura o solo: as regenerantes chegam.':'Crescendo. Capine em volta e controle as formigas.'}</p><div class="row"><button class="y" data-fn="fichaArv">Ficha da espécie</button></div>`)};
// resumo das covas no painel
{const pp0=painelPrad;painelPrad=function(){pp0();const P=G.prad;if(!P||!P.cv||P.fase==='diagnostico'||P.fase==='plano')return;const sh=document.getElementById('sheet');if(sh.hidden)return;const n=covasVivas(P),tot=P.cv.length,esp={};for(const c of P.cv)if(c.viva)esp[c.sp]=(esp[c.sp]||0)+1;
 sh.querySelector('.bb')?.insertAdjacentHTML('afterbegin',`<p class="sm">Covas com muda viva: <b>${n}</b> de ${tot} · ${Object.keys(esp).length} espécies plantadas · clique numa árvore na área para acompanhar cada uma.</p>`)}}
// mata fechada: a área do projeto concluído vira mata
{const cp0=concluirPrad;concluirPrad=function(nota){const P=G.prad;cp0(nota);P.notaFinal=nota;if(P._cena)delete P._cena;if(SCN.prad&&SCN.prad._seed===P.seed){const sc=buildPrad();SCN.prad=sc;if(scene&&scene.nome==='prad')entrarCena('prad',G.px,G.py)}}}
{const bp0=buildPrad;buildPrad=function(){const sc=bp0(),P=G.prad;if(!P||P.fase!=='fim'||!(P.notaFinal>=2))return sc;const W=sc.W,t=sc.t;for(let i=0;i<t.length;i++){const x=i%W,y=(i-x)/W;if('gce'.includes(t[i])&&!(y>=9&&y<=12&&x<7)&&H(x,y)%4!==0)t[i]='n'}sc.recalc();if(scene===sc)buildBg();return sc}}
// dinheiro do próprio bolso no plano
{const tp0=telaPlano;telaPlano=function(){tp0();const P=G.prad,pl=P.plano,sh=document.getElementById('sheet');if(!pl||sh.hidden)return;const b=sh.querySelector('[data-fn=implantar]');if(!b)return;const custo=custoPlano(pl),tot=Object.values(pl.usar).reduce((a,b)=>a+b,0)+pl.compra,nec=mudasNec(pl);
 if(custo>P.orc&&G.din>=custo&&tot>=nec*.9&&scene.nome==='prad'&&(P.covasOk||!P.covasTot)){const dif=custo-P.orc;b.disabled=false;b.textContent=`${P.covasTot?'Implantar':'Aprovar o plano'} pagando ${brl(dif)} do próprio bolso`;b.dataset.fn='implantarBolso';
  SHEETFN.implantarBolso=()=>{P.bolso=(P.bolso||0)+dif;P.orc=custo;log(`Projeto: você completou o orçamento com ${brl(dif)} do próprio bolso.`);implantar()}}}}
// modo teste: "+1 etapa" também faz cada muda do projeto crescer na sua cova
{const ae0=avancaEtapa;avancaEtapa=function(){ae0();for(const P of (G.prads&&G.prads.length?G.prads:[G.prad]))if(P&&P.fase==='acomp'&&P.cv)for(let i=0;i<P.cv.length;i++){const c=P.cv[i];if(!c||!c.viva)continue;const hh=H(i*17+P.seed,i*5)%100/100;c.alt=Math.min(9,c.alt+.5*(ehP(c.sp)?1.15:.85)*(.85+.3*hh))}}}
