"use strict";
/* ---------- criação do personagem e espelho (1.13.1) ----------
   Uma tela só, com o boneco grande se mexendo, abas e miniaturas do próprio boneco em cada opção (em vez de botões de texto).
   "Jeitos do Brasil" veste o boneco de uma vez com roupa de trabalho ou de festa de cada região; dá para misturar tudo depois.
   O mesmo quadro serve para o espelho de casa (lá as peças com preço continuam sendo compradas). */
const JEITOS_BR=[
 ['Roça','Zona da Mata: aba larga, xadrez e jeans dobrado',{chapeu:10,camisa:5,baixo:14,sapato:0,aces:7}],
 ['Sertão','Caatinga: chapéu e gibão de couro de vaqueiro',{chapeu:11,camisa:15,baixo:1,sapato:3,aces:0}],
 ['Litoral','Praia e restinga: palha de pescador, listrada e chinelo',{chapeu:15,camisa:7,baixo:5,sapato:4,aces:0}],
 ['São João','Festa junina: blusa de chita, saia rodada e flor',{chapeu:1,camisa:12,baixo:9,sapato:3,aces:6}],
 ['Pantanal','Chapéu de carandá e camisa de lida',{chapeu:12,camisa:14,baixo:1,sapato:0,aces:4}],
 ['Beira de rio','Amazônia: regata, bermuda e colar de sementes',{chapeu:0,camisa:9,baixo:5,sapato:3,aces:3}],
 ['Pampa','Boina, pala e bombacha',{chapeu:13,camisa:16,baixo:11,sapato:0,aces:0}],
 ['Serra','Mata com araucária: gorro de lã e jaqueta',{chapeu:16,camisa:18,baixo:1,sapato:2,aces:4}],
 ['Feira','Turbante de chita, vestido e bolsa de palha',{chapeu:14,camisa:13,baixo:12,sapato:3,aces:7}]];
const CRIA_ABAS=[['jeitos','Jeitos'],['corpo','Corpo',['pele','corpo','jeito']],['rosto','Rosto',['rosto','olhos','barba']],['cabelo','Cabelo',['cabelo','corcab']],['roupa','Roupa',['camisa','baixo','sapato']],['chapeu','Chapéu',['chapeu','aces']]];
const CRIA_COR=new Set(['pele','corcab','olhos']),CRIA_EM=new Set(['camisa','baixo','sapato','corpo','jeito']);
const CR={aba:'jeitos',an:'acenar',t0:0,ate:0,ordem:0};
const criaLivre=op=>!(op[3]>2);
function criaSorteio(){const L={};for(const k in LOOK){const n=LOOK[k].op.map((op,i)=>[op,i]).filter(([op])=>criaLivre(op));L[k]=pick(n)[1]}
 Object.assign(L,pick(JEITOS_BR)[2]);if(Math.random()<.35)L.chapeu=1;if(Math.random()<.6)L.barba=0;if(Math.random()<.85)L.corcab=pick([0,1,1,5,5,2,3,7]);return L}
function criaMini(cv,L,em){const q=bnQuadro(lookCores(L),'down','parado',0,false,false),c=cv.getContext('2d');c.imageSmoothingEnabled=false;c.clearRect(0,0,40,40);if(em)c.drawImage(q,12,36,40,40,0,0,40,40);else c.drawImage(q,12,15,40,40,0,0,40,40)}
function criaPalco(L){const cv=document.getElementById('crPalco');if(!cv)return;const c=cv.getContext('2d'),W=cv.width,Hh=cv.height;c.imageSmoothingEnabled=false;const t=performance.now()/1000;
 // cenário: manhã no viveiro
 const faixa=['#BFE6F4','#D4EEF2','#EAF4E2','#FBF0CC'];faixa.forEach((k,i)=>R(c,k,0,i*22,W,22));R(c,'#FFE9A8',206,16,20,20);R(c,'#FFF6D6',209,19,14,14);
 for(let x=0;x<W;x+=4){const a=Math.round(Math.sin(x*.03)*9+Math.sin(x*.011+1)*8);R(c,'#9CC88A',x,70+a,4,60);R(c,'#7DB568',x,86+Math.round(Math.sin(x*.045+2)*5),4,60)}
 R(c,'#6CA848',0,112,W,Hh-112);for(let i=0;i<40;i++)R(c,i%3?'#5E9A3C':'#82BC58',(i*53)%W,116+(i*29)%50,3,2);
 for(let i=0;i<4;i++){const x=12+i*17;R(c,'#5A3414',x,118,13,8);R(c,'#7A4A22',x+1,118,11,3);R(c,'#4E9A3C',x+4,109,2,9);R(c,'#7CC85A',x+1,108+(i%2),4,3);R(c,'#7CC85A',x+7,107,4,3)}
 for(let i=0;i<4;i++){const x=206+i*17;R(c,'#5A3414',x,118,13,8);R(c,'#7A4A22',x+1,118,11,3);R(c,'#4E9A3C',x+5,111,2,7);R(c,'#A6DC6E',x+2,109+(i%2),4,3);R(c,'#A6DC6E',x+7,110,4,3)}
 const K=lookCores(L);if(t>CR.ate){const f=['andar','acenar','regar','parado','dancar','assobiar','semear','comemorar'];CR.ordem=(CR.ordem+1)%f.length;CR.an=f[CR.ordem];CR.t0=t;CR.ate=t+(CR.an==='parado'?1.6:2.3)}
 const an=CR.an,fr=bnFr(an,t,CR.t0),mv=an==='andar',som=(x,y,w)=>{c.globalAlpha=.22;R(c,'#12240C',x-w/2,y-3,w,6);c.globalAlpha=1};
 som(140,162,58);c.drawImage(bnQuadro(K,'down',an,fr,mv,(t%3.4)<.13),140-64,162-146,128,160);
 const fa=Math.floor(t*13)%8;som(62,160,26);c.drawImage(bnQuadro(K,'right','andar',fa,true,false),62-32,160-73,64,80);som(218,160,26);c.drawImage(bnQuadro(K,'up','andar',fa,true,false),218-32,160-73,64,80)}
function criaOpcoes(L,k,casa){return LOOK[k].op.map((op,i)=>[op,i]).filter(([op])=>casa||criaLivre(op)).map(([op,i])=>{const on=(L[k]||0)===i,own=!casa||!op[2]||G.tem['look:'+k+':'+i],lock=!own&&G.nivel<(op[3]||1);
 const pre=own?'':lock?`nível ${op[3]}`:brl(op[2]);
 return CRIA_COR.has(k)?`<button class="crcor ${on?'on':''}" data-c="look" data-k="${k}" data-i="${i}" aria-label="${op[1]}" title="${op[1]}" style="background:${op[0]}"></button>`:
  `<button class="crop ${on?'y':''}" data-c="look" data-k="${k}" data-i="${i}" ${casa&&(lock||(!own&&G.din<op[2]))?'disabled':''}><canvas width="40" height="40" data-mk="${k}" data-mi="${i}"></canvas><span>${op[1].split(':')[0]}</span>${pre?`<small>${pre}</small>`:''}</button>`}).join('')}
function criaCorpo(L,casa){const A=CRIA_ABAS.find(a=>a[0]===CR.aba);
 return `<div class="crabas" role="tablist">${CRIA_ABAS.concat(casa?[]:[['viveiro','Viveiro']]).map(([k,n])=>`<button role="tab" aria-selected="${CR.aba===k}" class="${CR.aba===k?'y':''}" data-c="aba" data-k="${k}">${n}</button>`).join('')}</div>
 <div class="crcx">${CR.aba==='jeitos'?`<p class="sm">Toque num jeito para vestir o boneco inteiro. Depois troque o que quiser nas outras abas.</p><div class="crg crj">${JEITOS_BR.map(([n,t],i)=>`<button class="crop" data-c="jeito" data-i="${i}"><canvas width="40" height="60" data-mj="${i}"></canvas><span>${n}</span></button>`).join('')}</div>`:
  A?A[2].map(k=>`<h3>${LOOK[k].n}</h3><div class="${CRIA_COR.has(k)?'crcores':'crg'}">${criaOpcoes(L,k,casa)}</div>`).join(''):''}</div>`}
function criaPinta(L,raiz){raiz.querySelectorAll('canvas[data-mk]').forEach(cv=>{const k=cv.dataset.mk;criaMini(cv,Object.assign({},L,k==='cabelo'||k==='rosto'||k==='barba'?{chapeu:1}:{},{[k]:+cv.dataset.mi}),CRIA_EM.has(k)&&k!=='jeito')});
 raiz.querySelectorAll('canvas[data-mj]').forEach(cv=>{const q=bnQuadro(lookCores(Object.assign({},L,JEITOS_BR[+cv.dataset.mj][2])),'down','parado',0,false,false),c=cv.getContext('2d');c.imageSmoothingEnabled=false;c.drawImage(q,12,16,40,60,0,0,40,60)})}
function criaRoda(L){const id=CR.roda=(CR.roda||0)+1;const f=()=>{if(CR.roda!==id||!document.getElementById('crPalco'))return;criaPalco(L());requestAnimationFrame(f)};requestAnimationFrame(f)}
const criaReage=an=>{CR.an=an;CR.t0=performance.now()/1000;CR.ate=CR.t0+1.6};
{const t0=telaCriacao;telaCriacao=function(modo){if(!bnLig())return t0(modo);
 if(!CRIA){CRIA={modo,nome:'',viveiro:'',look:Object.assign({pele:2,cabelo:9,corcab:5,rosto:1,barba:0,corpo:0,olhos:0,jeito:0},JEITOS_BR[0][2]),logo:{tipo:'animal',k:'tucano'},px:new Array(144).fill(0),cor:3};CR.aba='jeitos'}
 CRIA.modo=modo;const C=CRIA;
 painel('Seu personagem e seu viveiro',`<div class="cria"><canvas id="crPalco" class="crpalco" width="280" height="172"></canvas>
  <div class="row crbt"><button data-c="sorte">Sortear</button><button data-c="mexe">Ver animação</button></div>
  <div class="crnomes"><label class="sm"><b>Seu nome</b><input id="crNome" maxlength="16" value="${esc(C.nome)}" placeholder="Ex.: Ana, Seu Zé"></label><label class="sm"><b>Nome do viveiro</b><input id="crViv" maxlength="24" value="${esc(C.viveiro)}" placeholder="Ex.: Flor do Ipê"></label></div>
  ${criaCorpo(C.look,false)}
  ${CR.aba==='viveiro'?`<h3>Logo do viveiro</h3><div class="row">${Object.entries(ANIMAIS_LOGO).map(([k,a])=>`<button data-c="animal" data-k="${k}" class="logob ${C.logo.tipo==='animal'&&C.logo.k===k?'y':''}" title="${a.n}"><canvas width="24" height="24" data-logo="${k}"></canvas></button>`).join('')}<button data-c="desenhar" class="${C.logo.tipo==='desenho'?'y':''}">Desenhar o meu</button></div>
  ${C.logo.tipo==='desenho'?`<div class="logoed"><canvas id="crLogo" width="12" height="12"></canvas><div class="row">${LOGO_COR.map((c,i)=>`<button data-c="cor" data-i="${i}" class="corb ${C.cor===i?'on':''}" style="background:${i?c:'repeating-linear-gradient(45deg,#fff 0 3px,#ddd 3px 6px)'}" aria-label="cor ${i}"></button>`).join('')}<button data-c="limpar">Limpar</button></div><p class="sm dim">Toque ou arraste na grade para pintar. A primeira cor é a borracha.</p></div>`:''}`:''}
  <button class="y big" data-c="ok">Começar a jogar</button></div>`,()=>{},telaInicio);
 const s=document.getElementById('sheet'),bb=s.querySelector('.bb');if(bb&&CR.rol!=null){bb.scrollTop=CR.rol;CR.rol=null}
 const refaz=()=>{CR.rol=bb?bb.scrollTop:0;telaCriacao(modo)};
 s.querySelectorAll('canvas[data-logo]').forEach(cv=>{const c=cv.getContext('2d');c.imageSmoothingEnabled=false;desenhaLogo(c,{tipo:'animal',k:cv.dataset.logo},0,0,2)});criaPinta(C.look,s);
 const nome=document.getElementById('crNome'),viv=document.getElementById('crViv');nome.oninput=()=>C.nome=nome.value;viv.oninput=()=>C.viveiro=viv.value;
 s.onclick=e=>{const b=e.target.closest('button');if(!b)return;const a=b.dataset.c;if(b.dataset.p==='voltar'){CRIA=null;return telaInicio()}
  if(a==='aba'){CR.aba=b.dataset.k;return refaz()}if(a==='jeito'){Object.assign(C.look,JEITOS_BR[+b.dataset.i][2]);criaReage('dancar');return refaz()}
  if(a==='sorte'){C.look=criaSorteio();criaReage('comemorar');return refaz()}if(a==='mexe'){CR.ate=0;return}
  if(a==='look'){C.look[b.dataset.k]=+b.dataset.i;criaReage(b.dataset.k==='jeito'?BN_JEITO[LOOK.jeito.op[+b.dataset.i][0]][0]:'acenar');return refaz()}
  if(a==='animal'){C.logo={tipo:'animal',k:b.dataset.k};return refaz()}if(a==='desenhar'){C.logo={tipo:'desenho',px:C.px};return refaz()}if(a==='cor'){C.cor=+b.dataset.i;return refaz()}if(a==='limpar'){C.px.fill(0);return refaz()}
  if(a==='ok'){const n=C.nome.trim()||'Viveirista',v=C.viveiro.trim()||`Viveiro de ${n}`;comecarNovo(modo,{nome:n,viveiro:v,look:Object.assign({},C.look),logo:C.logo.tipo==='desenho'?{tipo:'desenho',px:C.px.slice()}:C.logo});CRIA=null}};
 criaRoda(()=>C.look);
 const ed=document.getElementById('crLogo');if(ed){const c2=ed.getContext('2d');const pinta=()=>{c2.clearRect(0,0,12,12);for(let i=0;i<144;i++){R(c2,(Math.floor(i/12)+i)%2?'#F4EFD6':'#E8DEC0',i%12,Math.floor(i/12),1,1);if(C.px[i])R(c2,LOGO_COR[C.px[i]],i%12,Math.floor(i/12),1,1)}};pinta();
  let dn=false;const pt=e=>{const r=ed.getBoundingClientRect(),x=Math.floor((e.clientX-r.left)/r.width*12),y=Math.floor((e.clientY-r.top)/r.height*12);if(x<0||y<0||x>11||y>11)return;C.px[y*12+x]=C.cor;pinta()};ed.onpointerdown=e=>{dn=true;ed.setPointerCapture(e.pointerId);pt(e)};ed.onpointermove=e=>{if(dn)pt(e)};ed.onpointerup=()=>dn=false}}}
// o que foi escolhido na criação já é seu
{const c0=comecarNovo;comecarNovo=function(modo,perfil){const r=c0(modo,perfil);if(perfil&&G){G.tem=G.tem||{};for(const k in perfil.look){const op=LOOK[k]&&LOOK[k].op[perfil.look[k]];if(op&&op[2])G.tem['look:'+k+':'+perfil.look[k]]=1}salvar()}return r}}
/* ===== espelho de casa ===== */
{const e0=abrirEspelho;abrirEspelho=function(){if(!bnLig())return e0();if(CR.aba==='viveiro')CR.aba='jeitos';const usa=(k,i)=>{const op=LOOK[k].op[i],key='look:'+k+':'+i;if(op[2]&&!G.tem[key]){if(G.nivel<(op[3]||1)||G.din<op[2])return false;gastar(op[2]);G.tem[key]=1;log(`Comprou: ${op[1]}.`,'good');hud()}G.look[k]=i;return true};
 sheet('Espelho',`<div class="cria"><canvas id="crPalco" class="crpalco" width="280" height="172"></canvas><p class="sm dim">Peças com preço são compradas uma vez e ficam no guarda-roupa. Caixa: ${brl(G.din)}.</p>${criaCorpo(G.look,true)}</div>`);
 const s=document.getElementById('sheet'),bb=s.querySelector('.bb');if(bb&&CR.rol!=null){bb.scrollTop=CR.rol;CR.rol=null}criaPinta(G.look,s);criaRoda(()=>G.look);
 s.querySelector('.cria').onclick=e=>{const b=e.target.closest('button');if(!b||b.disabled)return;e.stopPropagation();const a=b.dataset.c,de=()=>{CR.rol=bb.scrollTop;OUT.clear();salvar();abrirEspelho()};
  if(a==='aba'){CR.aba=b.dataset.k;CR.rol=0;return abrirEspelho()}
  if(a==='look'){if(!usa(b.dataset.k,+b.dataset.i))return toast('Ainda não dá para comprar.');sfx('pop');criaReage('acenar');return de()}
  if(a==='jeito'){const J=JEITOS_BR[+b.dataset.i],custo=Object.entries(J[2]).reduce((t,[k,i])=>t+(LOOK[k].op[i][2]&&!G.tem['look:'+k+':'+i]?LOOK[k].op[i][2]:0),0),nv=Math.max(...Object.entries(J[2]).map(([k,i])=>G.tem['look:'+k+':'+i]?0:LOOK[k].op[i][3]||0));if(G.nivel<nv||G.din<custo)return toast(G.nivel<nv?`Este jeito pede o nível ${nv}.`:`Faltam peças: ${brl(custo)}.`);for(const [k,i] of Object.entries(J[2]))usa(k,i);sfx('pop');criaReage('dancar');return de()}}}}
{const st=document.createElement('style');st.textContent=`.crpalco{width:100%;max-width:420px;height:auto;align-self:center;image-rendering:pixelated;border:3px solid var(--edge);border-radius:6px}.crbt{justify-content:center}.crnomes{display:grid;grid-template-columns:1fr 1fr;gap:8px}.crnomes input{min-width:0;width:100%;box-sizing:border-box}
.crabas{display:flex;gap:4px;overflow-x:auto;padding-bottom:2px}.crabas button{flex:1 0 auto;padding:7px 9px;font-size:14px}.crcx{background:rgba(255,250,235,.55);border:2px solid #C8A068;border-radius:4px;padding:8px}.crcx h3{margin:6px 0}.crcx p{margin:0 0 6px}
.crg{display:grid;grid-template-columns:repeat(auto-fill,minmax(76px,1fr));gap:6px}.crop{display:flex;flex-direction:column;align-items:center;justify-content:flex-start;gap:3px;padding:5px 3px;font-size:12px;line-height:1.1;min-width:0}.crop span{overflow-wrap:anywhere;text-align:center}.crop small{font-size:11px;opacity:.8}.crop canvas{width:60px;height:60px;image-rendering:pixelated;background:#A8CC86;border-radius:3px}.crj canvas{width:60px;height:90px}
.crcores{display:flex;flex-wrap:wrap;gap:8px}.crcor{width:42px;height:42px;padding:0;border:3px solid var(--edge);border-radius:50%}.crcor.on{outline:4px solid #F2C230;outline-offset:1px}`;document.head.appendChild(st)}
