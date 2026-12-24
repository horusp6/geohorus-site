"use strict";
/* ---------- modo planejador do viveiro (versão 1.6.0) ----------
   Gestão → Planejar: vista de cima do viveiro. Dá para MOVER qualquer canteiro, bancada, espaço de sol,
   de sacos ou de vasos para onde quiser, AMPLIAR com espaços novos, REMOVER espaços vazios e PLANEJAR a
   instalação da irrigação. Tudo custa dinheiro. Depois de planejar, há dois jeitos de concretizar:
     1) "Eu mesmo": as mudanças ficam MARCADAS no viveiro com cores (amarelo = mover, verde = novo,
        vermelho = remover, azul = cano). Vá até cada marcação e aperte A para fazer.
     2) "Contratar equipe" (R$ 150): dois trabalhadores vão até cada marcação e fazem o serviço. */
const PLAN_W={canteiro:[4,1],bancada:[3,1],sol:[3,1],grande:[3,1],arvore:[3,2]};
const PLAN_CUSTO={mover:40,moverGrande:80,equipe:150};
const PLAN_COR={mover:'#F2C230',novo:'#6CC24A',remover:'#E8402A',cano:'#4FA3E0'};
{const g0=garantirExtra;garantirExtra=function(){g0();G.layout=G.layout||{mov:{},extra:[],rem:{}};G.planoV=G.planoV||[];aplicarLayout()}}
function recalcViveiro(){const sc=SCN.viveiro;sc.solid.fill(0);sc.t.forEach((c,i)=>{if(c==='T')sc.solid[i]=1});for(const o of sc.objs)if(o.solid!==false&&o.k!=='npc')solidRect(sc,o)}
function aplicarLayout(){const sc=SCN.viveiro,L=G.layout;if(!sc||!L)return;
 for(const o of sc.objs){if(o.k!=='slot')continue;const key=o.a+':'+o.i;const m=L.mov[key];if(m){o.x=m[0];o.y=m[1]}}
 for(const e of L.extra){if(!G.slots[e.a][e.i])G.slots[e.a][e.i]={lote:null,agua:40,formiga:false,on:true};if(!sc.objs.some(o=>o.k==='slot'&&o.a===e.a&&o.i===e.i))sc.objs.push({k:'slot',a:e.a,i:e.i,x:e.x,y:e.y,w:e.w,h:e.h,act:1,extra:1})}
 sc.objs=sc.objs.filter(o=>!(o.k==='slot'&&L.rem[o.a+':'+o.i]));
 recalcViveiro();if(scene===sc)buildBg()}
// ampliações antigas destravam os slots originais; slots extras nunca ficam travados
{const st0=slotTravado;slotTravado=o=>o.extra?false:st0(o)}
function livreRect(x,y,w,h,ignora){const sc=SCN.viveiro,W=sc.W;if(x<1||y<9||x+w>W-1||y+h>sc.H-1)return false;
 for(let yy=y;yy<y+h;yy++)for(let xx=x;xx<x+w;xx++){const ch=sc.t[yy*W+xx];if(!'SDaZgm'.includes(ch))return false}
 for(const o of sc.objs){if(o===ignora||o.solid===false||o.k==='spot')continue;if(x<o.x+o.w&&x+w>o.x&&y<o.y+o.h&&y+h>o.y)return false}
 for(const ch of G.planoV){if(ch===ignora)continue;const [cw,chh]=ch.t==='remover'?[0,0]:(PLAN_W[ch.a]||[1,1]);if(ch.x!=null&&x<ch.x+cw&&x+w>ch.x&&y<ch.y+chh&&y+h>ch.y)return false}
 return true}
const slotObj=(a,i)=>SCN.viveiro.objs.find(o=>o.k==='slot'&&o.a===a&&o.i===i);
function custoMudanca(ch){if(ch.t==='mover')return ch.a==='grande'||ch.a==='arvore'?PLAN_CUSTO.moverGrande:PLAN_CUSTO.mover;if(ch.t==='novo')return SLOT_C[ch.a];if(ch.t==='remover')return -Math.round(SLOT_C[ch.a]*.5);return 0}
function executarMudanca(ch){const sc=SCN.viveiro;const custo=custoMudanca(ch);if(custo>0&&G.din<custo)return toast(`Faltam ${brl(custo-G.din)} para esta mudança.`)&&false;
 if(ch.t==='mover'){const o=slotObj(ch.a,ch.i);if(!o)return false;G.layout.mov[ch.a+':'+ch.i]=[ch.x,ch.y];o.x=ch.x;o.y=ch.y;log(`Planejador: ${AREA[ch.a]} ${ch.i+1} mudou de lugar.`)}
 else if(ch.t==='novo'){const i=G.slots[ch.a].length,[w,h]=PLAN_W[ch.a];G.slots[ch.a].push({lote:null,agua:40,formiga:false,on:true});G.layout.extra.push({a:ch.a,i,x:ch.x,y:ch.y,w,h});sc.objs.push({k:'slot',a:ch.a,i,x:ch.x,y:ch.y,w,h,act:1,extra:1});log(`Planejador: ${AREA[ch.a]} ${i+1} construído.`,'good');ganhaXP(10)}
 else if(ch.t==='remover'){const s=G.slots[ch.a][ch.i];if(s&&s.lote!=null)return toast('Esse espaço tem mudas: esvazie antes de remover.')&&false;G.layout.rem[ch.a+':'+ch.i]=1;if(s)s.on=false;sc.objs=sc.objs.filter(o=>!(o.k==='slot'&&o.a===ch.a&&o.i===ch.i));log(`Planejador: ${AREA[ch.a]} ${ch.i+1} removido (devolveu ${brl(-custo)}).`)}
 else if(ch.t==='cano'){if(!(G.bolsa.cano>0))return toast('Sem canos na mochila. Compre na Agropecuária.')&&false;G.bolsa.cano--;G.irr=G.irr||{};G.irr.t=G.irr.t||{};G.irr.t[ch.tile]=1}
 if(custo>0)gastar(custo);else if(custo<0)G.din-=custo;G.planoV=G.planoV.filter(c=>c!==ch);recalcViveiro();if(scene===sc)buildBg();sfx('compra');burst(ch.x!=null?(ch.x+1)*TS:G.px*TS,ch.y!=null?ch.y*TS+8:G.py*TS,10,['#F2C230','#F4EFE0'],{up:24});hud();return true}
/* ===== a tela do planejador ===== */
const PLV={modo:'mover',sel:null,tipo:'bancada'};
function fundoViveiro(){const sc=SCN.viveiro,cv=document.createElement('canvas');cv.width=sc.W*TS;cv.height=sc.H*TS;const c=cv.getContext('2d'),s0=scene;scene=sc;try{for(let y=0;y<sc.H;y++)for(let x=0;x<sc.W;x++)drawTile(c,sc.t[y*sc.W+x],x,y)}finally{scene=s0}return cv}
function desenhaPlanejador(cv){const sc=SCN.viveiro,c=cv.getContext('2d');c.imageSmoothingEnabled=false;c.drawImage(PLV.fundo||(PLV.fundo=fundoViveiro()),0,0);c.fillStyle='rgba(20,30,10,.12)';c.fillRect(0,0,cv.width,cv.height);
 const nome={casa:'CASA',galpao:'GALPÃO',exped:'EXPEDIÇÃO',caixa:'CAIXA D\'ÁGUA',caixavendas:'VENDAS',torneira:'torneira',ponto:'ônibus'};
 for(const o of sc.objs){const X=o.x*TS,Y=o.y*TS,W=o.w*TS,Hh=o.h*TS;if(o.k==='slot'){const s=G.slots[o.a][o.i],trav=slotTravado(o),sel=PLV.sel&&PLV.sel.a===o.a&&PLV.sel.i===o.i;const cor={canteiro:'#A86A34',bancada:'#5A4A3A',sol:'#8A6A3A',grande:'#6A5A4A',arvore:'#5A5A4A'}[o.a];R(c,trav?'rgba(120,120,120,.5)':cor,X,Y,W,Hh);R(c,s&&s.on?'#F4EFE0':'rgba(244,239,214,.4)',X+1,Y+1,W-2,1);if(s&&s.lote!=null)R(c,'#6AB04A',X+2,Y+4,W-4,Hh-8);if(sel){c.strokeStyle='#F2C230';c.lineWidth=2;c.strokeRect(X+1,Y+1,W-2,Hh-2)}}
  else if(nome[o.k]){R(c,'#8A5A2A',X,Y,W,Hh);R(c,'#A87A4A',X,Y,W,2);c.font='6px Silkscreen, monospace';c.textAlign='center';c.fillStyle='#F4EFE0';c.fillText(nome[o.k],X+W/2,Y+Hh/2+2)}}
 for(const ch of G.planoV){const [w,h]=ch.t==='cano'?[1,1]:PLAN_W[ch.a];const x=ch.x!=null?ch.x:slotObj(ch.a,ch.i)?.x,y=ch.y!=null?ch.y:slotObj(ch.a,ch.i)?.y;if(x==null)continue;c.strokeStyle=PLAN_COR[ch.t];c.lineWidth=2;c.setLineDash([3,2]);c.strokeRect(x*TS+1,y*TS+1,w*TS-2,h*TS-2);c.setLineDash([]);c.fillStyle=hexA(PLAN_COR[ch.t],.3);c.fillRect(x*TS+1,y*TS+1,w*TS-2,h*TS-2);
  if(ch.t==='mover'){const o=slotObj(ch.a,ch.i);if(o){c.strokeStyle=PLAN_COR.mover;c.beginPath();c.moveTo(o.x*TS+o.w*8,o.y*TS+8);c.lineTo(x*TS+w*8,y*TS+8);c.stroke()}}}
 if(PLV.px!=null){const [w,h]=PLAN_W[PLV.modo==='novo'?PLV.tipo:(PLV.sel?PLV.sel.a:'bancada')];const ok=livreRect(PLV.px,PLV.py,w,h,PLV.sel?slotObj(PLV.sel.a,PLV.sel.i):null);if(PLV.modo==='novo'||(PLV.modo==='mover'&&PLV.sel)){c.strokeStyle=ok?'#6CC24A':'#E8402A';c.lineWidth=1;c.strokeRect(PLV.px*TS+.5,PLV.py*TS+.5,w*TS-1,h*TS-1)}}}
const hexA=(h,a)=>`rgba(${parseInt(h.slice(1,3),16)},${parseInt(h.slice(3,5),16)},${parseInt(h.slice(5,7),16)},${a})`;
function abrirPlanejador(){const total=G.planoV.reduce((a,ch)=>a+custoMudanca(ch),0),canosFalta=G.planoV.filter(c=>c.t==='cano').length;
 SHEETFN.plmodo=ds=>{PLV.modo=ds.m;PLV.sel=null;abrirPlanejador()};SHEETFN.pltipo=ds=>{PLV.tipo=ds.a;PLV.modo='novo';abrirPlanejador()};
 SHEETFN.plcancel=()=>{G.planoV=[];abrirPlanejador()};SHEETFN.pldesf=ds=>{G.planoV.splice(+ds.i,1);abrirPlanejador()};
 SHEETFN.pleu=()=>{G.planoModo='eu';fecharSheet();toast('As mudanças estão marcadas no viveiro. Vá até cada uma e aperte A para fazer (cada uma cansa um pouco e é paga na hora).',6000)};
 SHEETFN.plequipe=()=>{if(G.din<PLAN_CUSTO.equipe+Math.max(0,total))return toast('Dinheiro insuficiente para a equipe e as mudanças.');gastar(PLAN_CUSTO.equipe);G.planoModo='equipe';G.planoEquipe=G.dia;EQV.length=0;fecharSheet();log(`Contratou a equipe de obras do viveiro (${brl(PLAN_CUSTO.equipe)}).`);toast('A equipe chegou e vai fazer as mudanças uma por uma. Fique no viveiro para ver.',5000)};
 SHEETFN.plirr=ds=>{const k=ds.k;for(const t of tilesRota(k)){if(G.irr&&G.irr.t&&G.irr.t[t])continue;if(G.planoV.some(c=>c.t==='cano'&&c.tile===t))continue;const [x,y]=t.split(',').map(Number);G.planoV.push({t:'cano',k,tile:t,x,y})}abrirPlanejador()};
 const irrHtml=typeof ROTAS_IRR!=='undefined'?Object.entries(ROTAS_IRR).filter(([k,R])=>!R.amp||G.ampl[R.amp]).map(([k,R])=>{const tl=tilesRota(k),falta=tl.filter(t=>!(G.irr&&G.irr.t&&G.irr.t[t])).length;return `<button data-fn="plirr" data-k="${k}" ${falta?'':'disabled'}>${R.n}: ${falta?`planejar ${falta} trecho(s)`:'pronta'}</button>`}).join(''):'';
 sheet('Planejador do viveiro',`<p class="sm">Vista de cima. Escolha o que fazer e toque no mapa. Mover custa ${brl(PLAN_CUSTO.mover)} (${brl(PLAN_CUSTO.moverGrande)} para sacos e vasos); construir custa o preço do espaço; remover devolve metade. Só vale abaixo do caminho principal, em chão livre.</p>
 <div class="row"><button data-fn="plmodo" data-m="mover" class="${PLV.modo==='mover'?'y':''}">Mover</button>${Object.keys(PLAN_W).map(a=>`<button data-fn="pltipo" data-a="${a}" class="${PLV.modo==='novo'&&PLV.tipo===a?'y':''}">+ ${AREA[a]} (${brl(SLOT_C[a])})</button>`).join('')}<button data-fn="plmodo" data-m="remover" class="${PLV.modo==='remover'?'y':''}">Remover</button></div>
 <p class="sm dim" id="plvdica">${PLV.modo==='mover'?(PLV.sel?`Movendo ${AREA[PLV.sel.a]} ${PLV.sel.i+1}: toque no lugar novo.`:'Toque num espaço para escolher o que mover.'):PLV.modo==='novo'?`Toque onde construir: ${AREA[PLV.tipo]}.`:'Toque num espaço vazio para marcá-lo para remoção.'}</p>
 <div class="plv"><canvas id="plvc" width="${SCN.viveiro.W*TS}" height="${SCN.viveiro.H*TS}"></canvas></div>
 <h3>Irrigação</h3><div class="row">${irrHtml||'<span class="sm dim">Compre a bomba e o timer na Agropecuária para planejar.</span>'}</div>
 <h3>Mudanças planejadas (${G.planoV.length}) · custo ${brl(Math.max(0,total))}${total<0?` (devolve ${brl(-total)})`:''}${canosFalta?` · ${canosFalta} canos da mochila`:''}</h3>
 ${G.planoV.length?`<div class="grid">${G.planoV.map((ch,i)=>`<div class="card" style="border-left:4px solid ${PLAN_COR[ch.t]}"><b>${ch.t==='mover'?`Mover ${AREA[ch.a]} ${ch.i+1} → (${ch.x},${ch.y})`:ch.t==='novo'?`Construir ${AREA[ch.a]} em (${ch.x},${ch.y})`:ch.t==='remover'?`Remover ${AREA[ch.a]} ${ch.i+1}`:`Cano em (${ch.x},${ch.y})`}</b><span class="sm">${custoMudanca(ch)?brl(custoMudanca(ch)):'1 cano'}</span><button data-fn="pldesf" data-i="${i}">Desfazer</button></div>`).join('')}</div>
 <div class="row"><button class="y" data-fn="pleu">Eu mesmo: marcar no viveiro</button><button class="y" data-fn="plequipe" ${G.din<PLAN_CUSTO.equipe?'disabled':''}>Contratar equipe · ${brl(PLAN_CUSTO.equipe)}</button><button data-fn="plcancel">Cancelar tudo</button></div>`:'<p class="sm dim">Nada planejado ainda.</p>'}`);
 const cv=document.getElementById('plvc');desenhaPlanejador(cv);
 const pos=ev=>{const r=cv.getBoundingClientRect();return[Math.floor((ev.clientX-r.left)/r.width*cv.width/TS),Math.floor((ev.clientY-r.top)/r.height*cv.height/TS)]};
 cv.onpointermove=ev=>{[PLV.px,PLV.py]=pos(ev);desenhaPlanejador(cv)};
 cv.onclick=ev=>{ev.stopPropagation();const [x,y]=pos(ev);const o=SCN.viveiro.objs.find(o=>o.k==='slot'&&x>=o.x&&x<o.x+o.w&&y>=o.y&&y<o.y+o.h);
  if(PLV.modo==='mover'){if(!PLV.sel){if(o&&!slotTravado(o)){PLV.sel={a:o.a,i:o.i};sfx('pop');abrirPlanejador()}return}const [w,h]=PLAN_W[PLV.sel.a];if(!livreRect(x,y,w,h,slotObj(PLV.sel.a,PLV.sel.i)))return toast('Não cabe aqui.');G.planoV=G.planoV.filter(c=>!(c.t==='mover'&&c.a===PLV.sel.a&&c.i===PLV.sel.i));G.planoV.push({t:'mover',a:PLV.sel.a,i:PLV.sel.i,x,y});PLV.sel=null;sfx('pop');abrirPlanejador()}
  else if(PLV.modo==='novo'){const [w,h]=PLAN_W[PLV.tipo];if(!livreRect(x,y,w,h))return toast('Não cabe aqui: precisa de chão livre abaixo do caminho.');if(PLV.tipo==='grande'&&!G.ampl.vasos||PLV.tipo==='arvore'&&!G.ampl.arvores)return toast(`Compre primeiro a ampliação "${PLV.tipo==='grande'?'Área de mudas grandes':'Área de árvores em vaso'}" no espaço tracejado do viveiro.`,4000);G.planoV.push({t:'novo',a:PLV.tipo,x,y});sfx('pop');abrirPlanejador()}
  else if(PLV.modo==='remover'){if(!o)return;const s=G.slots[o.a][o.i];if(s&&s.lote!=null)return toast('Esse espaço tem mudas.');if(G.planoV.some(c=>c.t==='remover'&&c.a===o.a&&c.i===o.i))return;G.planoV.push({t:'remover',a:o.a,i:o.i});sfx('pop');abrirPlanejador()}}}
GT.planejador=()=>`<p class="sm">Mude o viveiro de lugar: canteiros, bancadas, espaços de sol, sacos e vasos podem ser movidos, construídos ou removidos. A irrigação também pode ser planejada aqui. Depois, faça você mesmo (as mudanças ficam marcadas com cores) ou contrate a equipe.</p><p class="sm dim">Mudanças pendentes: <b>${G.planoV.length}</b>${G.planoModo==='equipe'&&G.planoV.length?' · a equipe está trabalhando':''}</p><div class="row"><button class="y" data-fn="planejar">Abrir o planejador</button></div>`;
SHEETFN.planejar=()=>abrirPlanejador();
{const ag0=abrirGestao;abrirGestao=function(){ag0();const sh=document.getElementById('sheet');const tabs=sh.querySelector('.tabs');if(tabs&&!tabs.querySelector('[data-tab=planejador]'))tabs.insertAdjacentHTML('beforeend',`<button data-tab="planejador" class="${gTab==='planejador'?'on':''}">Planejar</button>`);
 const b=sh.querySelector('[data-fn=planejar]');if(b)b.onclick=ev=>{ev.stopPropagation();abrirPlanejador()}}}
/* ===== marcações no viveiro e execução ===== */
OBJ_DIN.push(()=>{if(!G||!scene||scene.nome!=='viveiro'||!G.planoV||!G.planoV.length)return[];return G.planoV.map(ch=>{const o=ch.x==null?slotObj(ch.a,ch.i):null;const x=ch.x!=null?ch.x:o?o.x:0,y=ch.y!=null?ch.y:o?o.y:0,[w,h]=ch.t==='cano'?[1,1]:PLAN_W[ch.a];return{k:'planmark',ch,x,y,w,h,act:1,solid:false}})});
DESENHO_OBJ.planmark=(c,o,t)=>{const X=o.x*TS,Y=o.y*TS,W=o.w*TS,Hh=o.h*TS,cor=PLAN_COR[o.ch.t],b=Math.floor(t*3)%2;c.strokeStyle=cor;c.lineWidth=2;c.setLineDash([4,3]);c.lineDashOffset=-t*8;c.strokeRect(X+1,Y+1,W-2,Hh-2);c.setLineDash([]);c.fillStyle=hexA(cor,b?.22:.14);c.fillRect(X+1,Y+1,W-2,Hh-2);
 if(o.ch.t==='mover'){const s=slotObj(o.ch.a,o.ch.i);if(s){c.strokeStyle=cor;c.setLineDash([2,2]);c.beginPath();c.moveTo(s.x*TS+s.w*8,s.y*TS+8);c.lineTo(X+W/2,Y+Hh/2);c.stroke();c.setLineDash([])}}
 R(c,'#2A1A0C',X+W/2-9,Y-9,18,9);R(c,cor,X+W/2-8,Y-8,16,7);c.font='6px Silkscreen, monospace';c.textAlign='center';c.fillStyle='#1A1A10';c.fillText({mover:'MOVER',novo:'NOVO',remover:'TIRAR',cano:'CANO'}[o.ch.t],X+W/2,Y-2)};
ROTULO_OBJ.planmark=o=>G.planoModo==='equipe'?'Mudança planejada (a equipe vai fazer)':`Fazer: ${{mover:'mover para cá',novo:'construir aqui',remover:'remover este espaço',cano:'instalar o cano'}[o.ch.t]} (${custoMudanca(o.ch)?brl(Math.abs(custoMudanca(o.ch))):'1 cano'})`;
ACAO_OBJ.planmark=o=>{if(G.planoModo==='equipe'&&EQV.length)return toast('A equipe está cuidando disso.');if(!cansa(4))return;usar(o.ch.t==='cano'?'cavadeira':'enxada');passaTempo(20);if(executarMudanca(o.ch))toast('Feito!')};
const EQV=[];
OBJ_DIN.push(()=>{if(!G||!scene||scene.nome!=='viveiro'||G.planoModo!=='equipe'||!G.planoV.length)return[];while(EQV.length<3)EQV.push({x:13.5+EQV.length,y:7.2,alvo:null,trab:0,fila:[],look:{pele:[4,2,1][EQV.length],cabelo:[0,3,1][EQV.length],corcab:1,camisa:[3,6,4][EQV.length],baixo:1,chapeu:1},ferr:'enxada'});return EQV.map(w=>({k:'trab',tr:w,x:w.x-.45,y:w.y-.7,w:.9,h:.75}))});
{const ug0=updateGente;updateGente=function(dt){ug0(dt);if(!G||!scene||scene.nome!=='viveiro'||G.planoModo!=='equipe')return;if(!G.planoV.length){EQV.length=0;return}
 for(const w of EQV){if(w.trab>0){w.trab-=dt;if(w.trab<=0&&w.alvo){const ok=executarMudanca(w.alvo);if(!ok){G.planoV=G.planoV.filter(c=>c!==w.alvo);toast('A equipe pulou uma mudança que não pôde fazer.')}w.alvo=null}continue}
  if(!w.alvo||!G.planoV.includes(w.alvo)){const livres=G.planoV.filter(c=>!EQV.some(e=>e!==w&&e.alvo===c));w.alvo=livres[0]||null;if(!w.alvo){w.mov=0;continue}const o=w.alvo.x==null?slotObj(w.alvo.a,w.alvo.i):null;const tx=(w.alvo.x!=null?w.alvo.x:o?o.x:10)+.5,ty=(w.alvo.y!=null?w.alvo.y:o?o.y:10)+1.6;w.ferr=w.alvo.t==='cano'?'cavadeira':'enxada';rotaAte(w,tx,ty)}
  if(anda(w,dt,3.2)){w.dir='up';w.trab=w.tempo=w.alvo&&w.alvo.t==='cano'?1:2;if(Math.random()<.3)w.emo={k:'exclama',ate:agora()+1.5}}}}}
