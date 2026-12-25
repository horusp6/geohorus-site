"use strict";
/* ---------- mover e planejar (versão 1.8, prompt 8) ----------
   1) Planejador com zoom (rolagem do mouse, pinça no celular, botões) e arrasto do mapa.
   2) Modo carregar: o personagem pega um espaço vazio (canteiro, bancada, sol, sacos, vasos), uma decoração, a torneira ou a
      caixa de vendas e leva nas mãos para outro lugar do viveiro ou do terreno. Carregar cansa, dá sede e gasta energia.
      Decorações podem ser largadas em qualquer grama livre (vira um espaço novo, guardado em G.spotX).
   3) Botão do olho: no celular alterna interface completa → limpa → compacta (só energia e caixa); no computador só aparece
      quando o mouse se mexe. */

/* ===== 1. planejador: zoom e arrasto ===== */
Object.assign(PLV,{zoom:1,tx:0,ty:0});
function aplicarZoomPlv(){const box=document.querySelector('.plv.plvz'),cv=box&&box.querySelector('canvas');if(!cv)return;const bw=box.clientWidth,bh=box.clientHeight,z=PLV.zoom,cw=bw*z,ch=bw*z*cv.height/cv.width;
 PLV.tx=cw<=bw?(bw-cw)/2:clamp(PLV.tx,bw-cw,0);PLV.ty=ch<=bh?(bh-ch)/2:clamp(PLV.ty,bh-ch,0);cv.style.transform=`translate(${PLV.tx}px,${PLV.ty}px) scale(${z})`}
function zoomPlv(f,cx,cy){const box=document.querySelector('.plv.plvz');if(!box)return;const z0=PLV.zoom,z=clamp(z0*f,1,4);if(cx==null){cx=box.clientWidth/2;cy=box.clientHeight/2}PLV.tx=cx-(cx-PLV.tx)*z/z0;PLV.ty=cy-(cy-PLV.ty)*z/z0;PLV.zoom=z;aplicarZoomPlv()}
{const ap0=abrirPlanejador;abrirPlanejador=function(){ap0();const cv=document.getElementById('plvc');if(!cv)return;const box=cv.parentElement;if(!box||box.classList.contains('plvz'))return;
 box.classList.add('plvz');const bw=box.clientWidth||600;box.style.height=Math.round(Math.min(innerHeight*.42,bw*cv.height/cv.width))+'px';cv.style.width=bw+'px';
 box.insertAdjacentHTML('beforebegin',`<div class="row plvbar"><button data-z="-" title="Afastar">−</button><button data-z="+" title="Aproximar">+</button><button data-z="0" title="Ver tudo">Ver tudo</button><span class="sm dim">Arraste para mover o mapa · role ou faça pinça para o zoom · toque para escolher</span></div>`);
 const bar=box.previousElementSibling;bar.onclick=ev=>{const b=ev.target.closest('button');if(!b)return;ev.stopPropagation();const k=b.dataset.z;if(k==='+')zoomPlv(1.3);else if(k==='-')zoomPlv(1/1.3);else{PLV.zoom=1;PLV.tx=0;PLV.ty=0;aplicarZoomPlv()}};
 const pts=new Map();let dragged=false,sup=false,d0=0,z0=1;
 box.addEventListener('pointerdown',e=>{pts.set(e.pointerId,{x:e.clientX,y:e.clientY});try{box.setPointerCapture(e.pointerId)}catch(err){}dragged=false;if(pts.size===2){const [a,b]=[...pts.values()];d0=Math.hypot(a.x-b.x,a.y-b.y);z0=PLV.zoom}});
 box.addEventListener('pointermove',e=>{if(!pts.has(e.pointerId))return;const p=pts.get(e.pointerId);const dx=e.clientX-p.x,dy=e.clientY-p.y;
  if(pts.size===1){if(Math.hypot(dx,dy)>4)dragged=true;if(dragged){PLV.tx+=dx;PLV.ty+=dy;p.x=e.clientX;p.y=e.clientY;aplicarZoomPlv()}return}
  p.x=e.clientX;p.y=e.clientY;dragged=true;if(pts.size===2&&d0>0){const [a,b]=[...pts.values()];const d=Math.hypot(a.x-b.x,a.y-b.y),r=box.getBoundingClientRect(),mx=(a.x+b.x)/2-r.left,my=(a.y+b.y)/2-r.top;const z=clamp(z0*d/d0,1,4);zoomPlv(z/PLV.zoom,mx,my)}});
 const fim=e=>{if(!pts.has(e.pointerId))return;const um=pts.size===1&&!dragged;pts.delete(e.pointerId);sup=true;setTimeout(()=>sup=false,250);if(um&&e.type==='pointerup'&&cv.onclick)cv.onclick({clientX:e.clientX,clientY:e.clientY,stopPropagation(){},preventDefault(){}})};
 box.addEventListener('pointerup',fim);box.addEventListener('pointercancel',fim);
 box.addEventListener('click',e=>{if(sup){sup=false;e.stopPropagation();e.preventDefault()}},true);
 box.addEventListener('wheel',e=>{e.preventDefault();e.stopPropagation();const r=box.getBoundingClientRect();zoomPlv(Math.pow(1.15,-e.deltaY/100),e.clientX-r.left,e.clientY-r.top)},{passive:false});
 aplicarZoomPlv()}}

/* ===== 2. modo carregar: pegar objetos do viveiro com as mãos ===== */
let CARRY=null;
{const g0=garantirExtra;garantirExtra=function(){g0();G.spotX=G.spotX||[];G.objPos=G.objPos||{};G.terMov=G.terMov||{};G.arrumandoV=!!G.arrumandoV;
 for(const s of G.spotX){const sc=SCN[s.cena];if(sc&&!sc.objs.some(o=>o.k==='spot'&&o.i===s.i))sc.objs.push({k:'spot',i:s.i,x:s.x,y:s.y,w:1,h:1,act:1,solid:false,xtra:1})}
 const v=SCN.viveiro;for(const k in G.objPos){const o=v.objs.find(o=>o.k===k);if(o){o.x=G.objPos[k][0];o.y=G.objPos[k][1];if(k==='caixavendas'){const l=v.labels.find(l=>l[0]==='CAIXA DE VENDAS');if(l){l[1]=o.x+1;l[2]=o.y-.8}}}}
 const t=SCN.terreno;if(t)for(const o of t.objs)if(o.k==='slot'&&o.ter){const m=G.terMov[o.a+':'+o.i];if(m){o.x=m[0];o.y=m[1]}}
 if(typeof recalcViveiro==='function')recalcViveiro();if(t&&t.recalc)t.recalc();aplicarDeco();
 if(typeof salvar==='function'&&!salvar._mv){const s0=salvar;salvar=function(...a){if(CARRY)devolverV();return s0(...a)};salvar._mv=1}}}
const CARREGAVEIS=['torneira','caixavendas'];
function pegavel(o){if(!o||!G||!scene||!['viveiro','terreno'].includes(scene.nome))return null;
 if(o.k==='slot')return slotTravado(o)?null:{t:'slot',n:`${AREA[o.a]} ${o.i+1}`,custo:o.a==='grande'||o.a==='arvore'?6:3};
 if(o.k==='spot')return G.spot[o.i]?{t:'deco',n:ITEM[G.spot[o.i]]?ITEM[G.spot[o.i]].n:G.spot[o.i],custo:2}:null;
 if(CARREGAVEIS.includes(o.k))return {t:'obj',n:o.k==='torneira'?'torneira':'caixa de vendas',custo:4};
 if(['casa','galpao','exped','caixa','ponto','arvore','amp'].includes(o.k))return {t:'pesado',n:o.k};return null}
function pegarV(o){const p=pegavel(o);if(!p)return false;if(p.t==='pesado'){toast('Pesado demais para carregar. Prédios e árvores ficam onde estão.');sfx('erro');return false}
 if(!cansa(p.custo))return false;const sc=scene;
 if(p.t==='slot'){sc.objs=sc.objs.filter(x=>x!==o);CARRY={t:'slot',o,from:[o.x,o.y],cena:sc.nome};if(sc.nome==='viveiro')recalcViveiro();else sc.recalc()}
 else if(p.t==='deco'){const id=G.spot[o.i];delete G.spot[o.i];CARRY={t:'deco',id,from:o.i,cena:sc.nome};aplicarDeco()}
 else{sc.objs=sc.objs.filter(x=>x!==o);CARRY={t:'obj',o,from:[o.x,o.y],cena:sc.nome};recalcViveiro();buildBg()}
 usar('cesto');sfx('pop');atrAdd('descanso',-2);toast(`Pegou: ${p.n}. Ande até o lugar novo e aperte A para colocar.`,3500);return true}
function tamCarry(){if(!CARRY)return [1,1];if(CARRY.t==='deco')return [1,1];return [CARRY.o.w,CARRY.o.h]}
function posColocarV(){const [fx,fy]=tileFrente(),[w,h]=tamCarry(),d=G.dir;if(d==='up')return [fx-Math.floor((w-1)/2),fy-h+1];if(d==='down')return [fx-Math.floor((w-1)/2),fy];if(d==='left')return [fx-w+1,fy-Math.floor((h-1)/2)];return [fx,fy-Math.floor((h-1)/2)]}
function spotLivreEm(x,y){return scene.objs.find(o=>o.k==='spot'&&o.x===x&&o.y===y&&!G.spot[o.i])}
function cabeV(x,y){if(!CARRY||!scene)return false;const sc=scene,W=sc.W,[w,h]=tamCarry();if(x<1||y<1||x+w>W-1||y+h>sc.H-1)return false;
 if(CARRY.t==='slot'&&sc.nome==='viveiro')return livreRect(x,y,w,h,null);
 const okT=CARRY.t==='slot'?'gSDaZ':CARRY.t==='deco'?'g':'gp';
 for(let yy=y;yy<y+h;yy++)for(let xx=x;xx<x+w;xx++){const ch=sc.t[yy*W+xx];if(!okT.includes(ch))return false;if(Math.floor(G.px)===xx&&Math.floor(G.py-.3)===yy)return false}
 if(CARRY.t==='deco'&&spotLivreEm(x,y))return true;
 for(const o of sc.objs){if(o.k==='spot'){if(G.spot[o.i]&&x<=o.x&&o.x<x+w&&y<=o.y&&o.y<y+h)return false;continue}if(o.solid===false||o.dyn||o.k==='npc')continue;if(x<o.x+o.w&&x+w>o.x&&y<o.y+o.h&&y+h>o.y)return false}
 if(sc.nome==='viveiro'&&G.planoV)for(const ch of G.planoV){const [cw,chh]=ch.t==='remover'?[0,0]:(PLAN_W[ch.a]||[1,1]);if(ch.x!=null&&x<ch.x+cw&&x+w>ch.x&&y<ch.y+chh&&y+h>ch.y)return false}
 return true}
function colocarV(x,y){if(!CARRY)return false;if(!cabeV(x,y)){toast('Não cabe aqui: precisa de chão livre.');sfx('erro');return false}const sc=scene,C=CARRY;
 if(C.t==='slot'){const o=C.o;o.x=x;o.y=y;sc.objs.push(o);if(sc.nome==='viveiro'){G.layout.mov[o.a+':'+o.i]=[x,y];recalcViveiro()}else{G.terMov[o.a+':'+o.i]=[x,y];sc.recalc()}log(`Carregou ${AREA[o.a]} ${o.i+1} para (${x},${y}).`)}
 else if(C.t==='deco'){let s=spotLivreEm(x,y);if(!s){const i=100+G.spotX.length;G.spotX.push({i,x,y,cena:sc.nome});s={k:'spot',i,x,y,w:1,h:1,act:1,solid:false,xtra:1};sc.objs.push(s)}G.spot[s.i]=C.id;aplicarDeco()}
 else{const o=C.o;o.x=x;o.y=y;sc.objs.push(o);G.objPos[o.k]=[x,y];if(o.k==='caixavendas'){const l=sc.labels.find(l=>l[0]==='CAIXA DE VENDAS');if(l){l[1]=x+1;l[2]=y-.8}}recalcViveiro();buildBg()}
 CARRY=null;passaTempo(5);sfx('compra');burst(x*TS+8,y*TS+8,8,['#F2C230','#F4EFE0'],{up:20});if(scene===sc)buildBg();return true}
function devolverV(){if(!CARRY)return;const C=CARRY,sc=SCN[C.cena]||scene;CARRY=null;
 if(C.t==='slot'){C.o.x=C.from[0];C.o.y=C.from[1];if(!sc.objs.includes(C.o))sc.objs.push(C.o);if(sc.nome==='viveiro'){delete G.layout.mov[C.o.a+':'+C.o.i];recalcViveiro()}else sc.recalc()}
 else if(C.t==='deco'){G.spot[C.from]=C.id;aplicarDeco()}
 else{C.o.x=C.from[0];C.o.y=C.from[1];if(!sc.objs.includes(C.o))sc.objs.push(C.o);recalcViveiro()}
 if(scene===sc)buildBg();toast('Objeto devolvido ao lugar de onde saiu.')}
{const a0=agir;agir=function(){if(!G||!scene||!['viveiro','terreno'].includes(scene.nome)||!(G.arrumandoV||CARRY))return a0();
 if(CARRY){const [x,y]=posColocarV();colocarV(x,y);return}
 const o=alvoAtual||acharAlvo();const p=pegavel(o);if(p){pegarV(o);return}return a0()}}
{const r0=rotulo;rotulo=function(o){if(G&&scene&&['viveiro','terreno'].includes(scene.nome)){if(CARRY){const [x,y]=posColocarV();return cabeV(x,y)?'Colocar aqui':'Não cabe aqui'}if(G.arrumandoV){const p=pegavel(o);if(p)return p.t==='pesado'?`${p.n}: pesado demais`:`Pegar: ${p.n} (−${p.custo} energia)`}}return r0(o)}}
{const dp0=drawPlayer;drawPlayer=function(c,t){dp0(c,t);if(!CARRY||!scene||!G)return;const x=pxR(G.px*TS),y=pxR(G.py*TS),bob=Math.round(Math.sin(t*4)*1.5);
 c.save();c.globalAlpha=.92;
 if(CARRY.t==='deco'){const k='V|'+CARRY.id;let im=OUT.get(k);if(!im){im=outlined(48,56,cc=>drawDecoViv(cc,CARRY.id,16,40),'#2A1A0C');OUT.set(k,im)}c.drawImage(im,x-12,y-54+bob,24,28)}
 else if(CARRY.t==='slot'){const o=CARRY.o,cor={canteiro:'#A86A34',bancada:'#5A4A3A',sol:'#8A6A3A',grande:'#6A5A4A',arvore:'#5A5A4A'}[o.a],w=Math.min(28,o.w*6),h=Math.max(6,o.h*5);R(c,'#2A1A0C',x-w/2-1,y-34+bob,w+2,h+2);R(c,cor,x-w/2,y-33+bob,w,h);R(c,'#F4EFE0',x-w/2+1,y-32+bob,w-2,1)}
 else{const o=CARRY.o;R(c,'#2A1A0C',x-9,y-36+bob,18,12);R(c,o.k==='torneira'?'#9A9A9A':'#8A5A2A',x-8,y-35+bob,16,10);if(o.k==='torneira')R(c,'#4FA3E0',x-2,y-31+bob,4,4);else R(c,'#F2C230',x-5,y-32+bob,10,3)}
 c.restore();const [fx,fy]=posColocarV(),[w,h]=tamCarry();c.fillStyle=cabeV(fx,fy)?'rgba(80,200,80,.35)':'rgba(220,60,40,.35)';c.fillRect(fx*TS,fy*TS,w*TS,h*TS)}}
// carregar cansa, dá sede e gasta energia enquanto anda
let CARRY_T=0;
{const ug0=updateGente;updateGente=function(dt){ug0(dt);if(!CARRY||!moving||!G)return;CARRY_T+=dt;if(CARRY_T>=2.5){CARRY_T=0;atrAdd('sede',-1);atrAdd('descanso',-1);G.energia=Math.max(0,G.energia-1);hud();if(G.energia<=0){toast('Sem energia: o objeto voltou para o lugar.');devolverV()}}}}
{const l0=lentidao;lentidao=function(){return l0()*(CARRY?.7:1)}}
{const ec0=entrarCena;entrarCena=function(n,x,y){if(CARRY&&(!scene||n!==scene.nome))devolverV();return ec0(n,x,y)}}
{const d0=dormir;dormir=function(){if(CARRY)devolverV();return d0()}}
SHEETFN.plcarregar=()=>{G.arrumandoV=!G.arrumandoV;fecharSheet();if(G.arrumandoV)toast('Modo carregar ligado: perto de um espaço, decoração, torneira ou caixa de vendas, aperte A para pegar. Esc ou o mesmo botão desliga.',6000);else{if(CARRY)devolverV();toast('Modo carregar desligado.')}};
{const gp0=GT.planejador;GT.planejador=()=>gp0()+`<h3>Carregar eu mesmo</h3><p class="sm">Sem planejar: ligue o modo carregar e pegue com as mãos um espaço vazio ou cheio (canteiro, bancada, sol, sacos, vasos), uma decoração, a torneira ou a caixa de vendas. Leve até o lugar novo e aperte A. Decorações podem ser largadas em qualquer grama livre. Pegar gasta energia (2 a 6) e, enquanto carrega, você anda mais devagar, sente sede e cansaço.</p><div class="row"><button class="${G.arrumandoV?'':'y'}" data-fn="plcarregar">${G.arrumandoV?'Desligar o modo carregar':'Ligar o modo carregar'}</button></div>`}
addEventListener('keydown',e=>{if(e.key==='Escape'&&G&&G.arrumandoV&&document.getElementById('sheet').hidden){if(CARRY)devolverV();G.arrumandoV=false;toast('Modo carregar desligado.')}});
// marcação visual: no modo carregar, os objetos que podem ser pegos ganham um brilho
{const dpa=drawPradArea;drawPradArea=function(c,t){dpa(c,t);if(!G||!G.arrumandoV||CARRY||!scene||!['viveiro','terreno'].includes(scene.nome))return;const a=.25+.15*Math.sin(t*4);c.strokeStyle=`rgba(242,194,48,${a+.3})`;c.lineWidth=1;c.setLineDash([3,2]);
 for(const o of scene.objs){const p=pegavel(o);if(!p||p.t==='pesado')continue;if(Math.hypot(o.x+o.w/2-G.px,o.y+o.h/2-G.py)>9)continue;c.strokeRect(o.x*TS+.5,o.y*TS+.5,o.w*TS-1,o.h*TS-1)}c.setLineDash([])}}

/* ===== 3. botão do olho ===== */
{const en=document.getElementById('hEn');if(en){const p=en.closest('.pill');if(p)p.id='hEnPill'}
 const b=document.getElementById('bOlho');const coarse=()=>matchMedia('(pointer:coarse)').matches;
 const MODOS=[['',''],['limpo','Tela limpa: objetivos, rótulos e balões escondidos.'],['limpo compacto','Tela compacta: só energia e caixa. Toque no olho para voltar.']];
 const aplicaHud=m=>{document.body.classList.remove('limpo','compacto');MODOS[m][0].split(' ').filter(Boolean).forEach(k=>document.body.classList.add(k));try{localStorage.setItem('viveiro-hud',String(m));localStorage.setItem('viveiro-limpo',m?'1':'')}catch(e){}};
 window.hudModo=()=>document.body.classList.contains('compacto')?2:document.body.classList.contains('limpo')?1:0;
 window.cicloHud=()=>{const m=hudModo(),n=coarse()?(m+1)%3:(m?0:1);aplicaHud(n);toast(n?MODOS[n][1]:'Interface completa.',2500)};
 if(b)b.onclick=()=>cicloHud();
 try{const m=+localStorage.getItem('viveiro-hud');if(m)aplicaHud(Math.min(2,m))}catch(e){}
 // no computador o olho só aparece quando o mouse se mexe
 let tm=0;addEventListener('mousemove',()=>{if(coarse())return;document.body.classList.add('mouseativo');clearTimeout(tm);tm=setTimeout(()=>document.body.classList.remove('mouseativo'),2500)},{passive:true})}
