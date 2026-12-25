"use strict";
/* ---------- 1.8.3: juice ao ganhar dinheiro e modo arrumar "estilo The Sims" ----------
   1) Dinheiro: G.din vira uma propriedade com setter (ligado em garantirExtra). Todo ganho, venha de onde vier
      (venda, prêmio, quest, contrato), toca moedinhas, sobe um "+R$" verde, solta moedas douradas e faz o valor do HUD
      piscar; ganhos grandes (≥ R$ 100) brilham mais e os enormes (≥ R$ 1.000) fazem chover moedas e tremer de leve.
   2) Arrumar: na casa (G.arrumando) e no viveiro/terreno (G.arrumandoV) dá para tocar num móvel ou objeto para pegar,
      arrastar com o dedo/mouse e soltar; o fantasma verde/vermelho segue o ponteiro; toque num lugar livre coloca;
      barra com "Desfazer" e "Concluir"; grade no chão e objetos móveis destacados. Os botões A/teclado continuam valendo. */

/* ===== 1. dinheiro ===== */
const DINJ={acum:0,timer:0,mudo:false};
function ganhouDin(d){if(!G||d<0.005||DINJ.mudo)return;DINJ.acum+=d;clearTimeout(DINJ.timer);DINJ.timer=setTimeout(()=>{const v=DINJ.acum;DINJ.acum=0;mostraGanho(v)},150)}
function mostraGanho(v){if(!G)return;const p=px(),grande=v>=100,enorme=v>=1000;
 try{sfx('moeda');if(grande)setTimeout(()=>sfx('brilho'),120)}catch(e){}
 juiceTexto(`+${brl(v)}`,grande?'#FFE680':'#9CFF8C',p.x,p.y-8);
 burst(p.x,p.y-14,grande?18:8,['#F2C230','#FFE680','#E0A020'],{tipo:'moeda',up:grande?70:45,v0:15,v1:55,g:170,vida:1.1});
 if(enorme){tremer(1,.2);for(let i=0;i<28;i++)PART.push({x:camX+Math.random()*VW,y:camY-8-Math.random()*60,vx:(Math.random()-.5)*16,vy:30+Math.random()*40,g:50,vida:1.6+Math.random(),max:1,cor:['#F2C230','#FFE680','#E0A020'][i%3],tam:2,tipo:'moeda'})}
 const el=document.getElementById('hDin');if(el){el.classList.remove('ganho','grande');void el.offsetWidth;el.classList.add('ganho');if(grande)el.classList.add('grande');clearTimeout(el._tg);el._tg=setTimeout(()=>el.classList.remove('ganho','grande'),1300)}}
{const g0=garantirExtra;garantirExtra=function(){g0();if(!G)return;const d=Object.getOwnPropertyDescriptor(G,'din');if(d&&d.set&&d.set._juice)return;
 let v=+G.din||0;const set=n=>{n=+n||0;const dif=n-v;v=n;if(dif>0)ganhouDin(dif)};set._juice=1;Object.defineProperty(G,'din',{enumerable:true,configurable:true,get:()=>v,set})}}

/* ===== 2. arrumar estilo The Sims ===== */
const ARR={hover:null,undo:[],down:null,pend:null,bar:null};
const emArrumar=()=>!!(G&&scene&&((scene.nome==='casa'&&G.arrumando)||(['viveiro','terreno'].includes(scene.nome)&&(G.arrumandoV||CARRY))));
const carregandoAlgo=()=>!!(G&&(G.carregando||CARRY));
function tileDoEvento(e){const wx=e.clientX*VW/innerWidth+camX,wy=e.clientY*VH/innerHeight+camY;return [Math.floor(wx/TS),Math.floor(wy/TS)]}
// o lugar de colocar (e o fantasma verde/vermelho) seguem o ponteiro enquanto houver um toque/mouse recente
{const p0=posColocar;posColocar=function(o){if(ARR.hover&&G&&G.arrumando&&scene&&scene.nome==='casa')return [ARR.hover[0]-Math.floor(((o.w||1)-1)/2),ARR.hover[1]-Math.floor(((o.h||1)-1)/2)];return p0(o)}}
{const p0=posColocarV;posColocarV=function(){if(ARR.hover&&CARRY){const [w,h]=tamCarry();return [ARR.hover[0]-Math.floor((w-1)/2),ARR.hover[1]-Math.floor((h-1)/2)]}return p0()}}
function objetoEm(tx,ty){if(!scene)return null;if(scene.nome==='casa')return movelEm(tx,ty)||null;
 return scene.objs.find(o=>tx>=o.x&&tx<o.x+(o.w||1)&&ty>=o.y&&ty<o.y+(o.h||1)&&(()=>{const p=pegavel(o);return p&&p.t!=='pesado'})())||null}
function pegarArr(o){if(scene.nome==='casa'){if(G.carregando)return false;ARR.pend={o,x:o.x,y:o.y};G.carregando=o;SCN.casa.objs=SCN.casa.objs.filter(p=>p!==o);SCN.casa.recalc();sfx('pop');return true}
 return pegarV(o)}
function colocarNoHover(){if(!G)return false;
 if(scene.nome==='casa'&&G.carregando){const o=G.carregando,[x,y]=posColocar(o);if(!cabeMovel(o,x,y)){toast('Não cabe aqui: precisa de chão livre do cômodo certo.');sfx('erro');return false}
  o.x=x;o.y=y;G.casaPos[o.m]=[x,y];G.carregando=null;SCN.casa.objs.push(o);SCN.casa.recalc();sfx('pop');burst(x*TS+o.w*8,y*TS+o.h*8,6,['#F2C230'],{up:20});
  if(ARR.pend&&ARR.pend.o===o)ARR.undo.push({tipo:'casa',o,x:ARR.pend.x,y:ARR.pend.y});ARR.pend=null;return true}
 if(CARRY){const [x,y]=posColocarV();const C=CARRY,snap={t:C.t,o:C.o,id:C.id,from:C.from,cena:C.cena};if(colocarV(x,y)){ARR.undo.push({tipo:'V',snap,x,y});return true}}
 return false}
function desfazerArr(){const r=ARR.undo.pop();if(!r)return toast('Nada para desfazer.');
 if(r.tipo==='casa'){const o=r.o,sc=SCN.casa;if(G.carregando===o){G.carregando=null;ARR.pend=null}else sc.objs=sc.objs.filter(p=>p!==o);o.x=r.x;o.y=r.y;G.casaPos[o.m]=[r.x,r.y];if(!sc.objs.includes(o))sc.objs.push(o);sc.recalc();sfx('pop');toast('Desfeito.');return}
 const C=r.snap,sc=SCN[C.cena]||scene;if(C.t==='deco'){const s=sc.objs.find(o=>o.k==='spot'&&o.x===r.x&&o.y===r.y&&G.spot[o.i]===C.id);if(s)delete G.spot[s.i]}
 if(CARRY)devolverV();CARRY=C;devolverV();if(C.t==='obj')G.objPos[C.o.k]=C.from.slice();sfx('pop')}
function concluirArr(){if(!G)return;if(scene&&scene.nome==='casa'){if(G.carregando){const o=G.carregando;if(ARR.pend&&ARR.pend.o===o){o.x=ARR.pend.x;o.y=ARR.pend.y}G.carregando=null;SCN.casa.objs.push(o);SCN.casa.recalc()}G.arrumando=false;toast('Casa arrumada!');sfx('compra')}
 else{if(CARRY)devolverV();G.arrumandoV=false;toast('Modo carregar desligado.')}ARR.hover=null;ARR.pend=null;ARR.undo.length=0}
// barra de botões
function barraArr(){if(ARR.bar)return ARR.bar;const d=document.createElement('div');d.id='arrbar';d.hidden=true;
 d.innerHTML='<span>Toque para pegar · arraste e solte · toque de novo para colocar</span><button data-a="desfazer">↶ Desfazer</button><button data-a="fim">✔ Concluir</button>';
 d.onclick=e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.a==='desfazer')desfazerArr();else concluirArr()};document.body.appendChild(d);ARR.bar=d;return d}
{const u0=updateGente;updateGente=function(dt){u0(dt);const on=emArrumar();const b=barraArr();if(b.hidden===on){b.hidden=!on;if(!on)ARR.hover=null}}}
// toque/mouse no mapa
{const cv=document.getElementById('game');
 cv.addEventListener('pointerdown',e=>{if(!emArrumar()||paused)return;e.stopImmediatePropagation();const [tx,ty]=tileDoEvento(e);ARR.hover=[tx,ty];ARR.down={tx,ty,moved:false,pegou:false};
  if(carregandoAlgo())return;const o=objetoEm(tx,ty);if(o&&pegarArr(o)){ARR.down.pegou=true;try{cv.setPointerCapture(e.pointerId)}catch(err){}}},true);
 cv.addEventListener('pointermove',e=>{if(!emArrumar())return;const [tx,ty]=tileDoEvento(e);if(ARR.down&&(tx!==ARR.down.tx||ty!==ARR.down.ty))ARR.down.moved=true;if(carregandoAlgo()||e.pointerType==='mouse')ARR.hover=[tx,ty]},true);
 cv.addEventListener('pointerup',e=>{if(!emArrumar())return;e.stopImmediatePropagation();const d=ARR.down;ARR.down=null;if(!carregandoAlgo())return;ARR.hover=tileDoEvento(e);
  if(d&&d.pegou&&!d.moved)return;// só pegou: fica na mão até o próximo toque
  colocarNoHover()},true);
 cv.addEventListener('pointercancel',()=>{ARR.down=null},true)}
// grade e destaque dos objetos que podem ser movidos (no chão, embaixo de tudo)
{const d0=drawPradArea;drawPradArea=function(c,t){d0(c,t);if(!emArrumar())return;const sc=scene;c.save();c.strokeStyle='rgba(255,255,255,.14)';c.lineWidth=1;c.beginPath();
 const x0=Math.max(0,Math.floor(camX/TS)),x1=Math.min(sc.W,Math.ceil((camX+VW)/TS)+1),y0=Math.max(0,Math.floor(camY/TS)),y1=Math.min(sc.H,Math.ceil((camY+VH)/TS)+1);
 for(let x=x0;x<=x1;x++){c.moveTo(x*TS+.5,y0*TS);c.lineTo(x*TS+.5,y1*TS)}for(let y=y0;y<=y1;y++){c.moveTo(x0*TS,y*TS+.5);c.lineTo(x1*TS,y*TS+.5)}c.stroke();
 c.fillStyle='rgba(255,244,176,.16)';for(const o of sc.objs){const mov=sc.nome==='casa'?(o.k==='movel'):(()=>{const p=pegavel(o);return p&&p.t!=='pesado'})();if(mov)c.fillRect(o.x*TS,o.y*TS,(o.w||1)*TS,(o.h||1)*TS)}c.restore()}}
// avisos de entrada mais curtos e com as novas instruções
{const al0=abrirLoja;abrirLoja=function(tab){const r=al0(tab);const s0=SHEETFN.arrumar;if(s0&&!s0._v183){const f=()=>{s0();toast('Modo arrumar: toque num móvel para pegar, arraste e solte onde quiser (ou A para pegar/colocar). "Concluir" na barra termina.',6000)};f._v183=1;SHEETFN.arrumar=f}return r}}
{const s0=SHEETFN.plcarregar;if(s0)SHEETFN.plcarregar=()=>{s0();if(G&&G.arrumandoV)toast('Modo carregar: toque num espaço, enfeite, torneira ou caixa para pegar, arraste e solte. "Concluir" na barra termina.',6000)}}
