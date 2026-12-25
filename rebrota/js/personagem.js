"use strict";
/* ---------- criação do personagem e do viveiro (versão 1.4.0) ----------
   Ao começar um jogo novo: nome, aparência (pele, cabelo, roupa, chapéu), nome do viveiro e logo.
   O logo pode ser um animal-símbolo (desenhos em pixel feitos para o jogo) ou desenhado numa grade 12×12.
   O logo aparece na placa do viveiro, na Gestão e na tela de resumo do dia. */
const LOGO_COR=['#00000000','#2A1A0C','#F4EFD6','#3E9A3E','#2E6A28','#F2C230','#E8642A','#D8402A','#3A78C8','#8A5A2A','#C878C8','#7A7A7A'];
const ANIMAIS_LOGO={
 tucano:{n:'Tucano',m:['............','....11111...','...1222221..','..12221111..','..12215555..','..1121555556','..11111556..','..1111111...','...11111....','....111.....','....1.1.....','............']},
 onca:{n:'Onça-pintada',m:['............','..55....55..','.5555555555.','.5515555155.','.5555115555.','.5515555155.','.5552222555.','..55211255..','..55522555..','...555555...','....5555....','............']},
 arara:{n:'Arara-azul',m:['............','.....888....','....88888...','...8822888..','...821288...','...888855...','....88885...','....8888....','...888888...','...88.888...','..88...88...','............']},
 mico:{n:'Mico-leão-dourado',m:['............','...555555...','..55666655..','.5566996655.','.5569229655.','.5569999655.','.5566996655.','..55666655..','...556655...','....5555....','.....55.....','............']},
 beijaflor:{n:'Beija-flor',m:['............','..........77','.........7..','....33.11...','...3333311..','..33333311..','.3333333....','..333.33....','....3..3....','...3........','............','............']},
 capivara:{n:'Capivara',m:['............','............','...9999.....','..999999999.','.99199999999','.99999999999','..999999999.','..99999999..','..99.99.99..','..99.99.99..','............','............']},
 ipe:{n:'Flor de ipê',m:['............','.....55.....','....5555....','..55.55.55..','.5555..5555.','..55.11.55..','.....11.....','..55.11.55..','.5555..5555.','..55.55.55..','....5555....','.....55.....']},
 folha:{n:'Folha',m:['............','........333.','......33334.','.....333344.','....333444..','...33344....','..33344.....','..3344......','..344.......','.44.........','4...........','............']}
};
function desenhaLogo(c,logo,x,y,esc=1){const m=logo&&logo.tipo==='desenho'?logo.px:null;
 if(m){for(let i=0;i<144;i++){const k=m[i];if(k)R(c,LOGO_COR[k],x+(i%12)*esc,y+Math.floor(i/12)*esc,esc,esc)}return}
 const a=ANIMAIS_LOGO[(logo&&logo.k)||'tucano'];a.m.forEach((l,j)=>[...l].forEach((ch,i)=>{if(ch!=='.')R(c,LOGO_COR[+ch]||'#000',x+i*esc,y+j*esc,esc,esc)}));}
const nomeViveiro=()=>G&&G.viveiro?G.viveiro:'Viveiro';

let CRIA=null;
function telaCriacao(modo){
 if(!CRIA)CRIA={modo,nome:'',viveiro:'',look:{pele:0,cabelo:0,corcab:0,camisa:0,baixo:0,chapeu:0},logo:{tipo:'animal',k:'tucano'},px:new Array(144).fill(0),cor:3};
 CRIA.modo=modo;const C=CRIA,livres=k=>LOOK[k].op.map((op,i)=>[op,i]).filter(([op])=>!op[3]);
 const sec=k=>`<div class="row" style="gap:4px"><b class="sm" style="width:84px">${LOOK[k].n}</b>${livres(k).map(([op,i])=>`<button data-c="look" data-k="${k}" data-i="${i}" class="${C.look[k]===i?'y':''}" style="padding:3px 7px;font-size:13px">${(k==='cabelo'||k==='chapeu')?'':`<i class="sw" style="background:${swatch(k,op)}"></i>`}${op[1]}</button>`).join('')}</div>`;
 painel('Seu personagem e seu viveiro',`<div class="cria">
  <canvas id="crPrev" class="prev" width="112" height="36"></canvas>
  <label class="sm"><b>Seu nome</b><input id="crNome" maxlength="16" value="${esc(C.nome)}" placeholder="Ex.: Ana, Seu Zé…"></label>
  <label class="sm"><b>Nome do viveiro</b><input id="crViv" maxlength="24" value="${esc(C.viveiro)}" placeholder="Ex.: Viveiro Flor do Ipê"></label>
  ${Object.keys(LOOK).map(sec).join('')}
  <h3>Logo do viveiro</h3><div class="row">${Object.entries(ANIMAIS_LOGO).map(([k,a])=>`<button data-c="animal" data-k="${k}" class="logob ${C.logo.tipo==='animal'&&C.logo.k===k?'y':''}" title="${a.n}"><canvas width="24" height="24" data-logo="${k}"></canvas></button>`).join('')}<button data-c="desenhar" class="${C.logo.tipo==='desenho'?'y':''}">Desenhar o meu</button></div>
  ${C.logo.tipo==='desenho'?`<div class="logoed"><canvas id="crLogo" width="12" height="12"></canvas><div class="row">${LOGO_COR.map((c,i)=>`<button data-c="cor" data-i="${i}" class="corb ${C.cor===i?'on':''}" style="background:${i?c:'repeating-linear-gradient(45deg,#fff 0 3px,#ddd 3px 6px)'}" aria-label="cor ${i}"></button>`).join('')}<button data-c="limpar">Limpar</button></div><p class="sm dim">Toque ou arraste na grade para pintar. A primeira cor é a borracha.</p></div>`:''}
  <button class="y big" data-c="ok">Começar a jogar</button></div>`,(a,b)=>{},telaInicio);
 const s=document.getElementById('sheet');
 s.querySelectorAll('canvas[data-logo]').forEach(cv=>{const c=cv.getContext('2d');c.imageSmoothingEnabled=false;desenhaLogo(c,{tipo:'animal',k:cv.dataset.logo},0,0,2)});
 const nome=document.getElementById('crNome'),viv=document.getElementById('crViv');nome.oninput=()=>C.nome=nome.value;viv.oninput=()=>C.viveiro=viv.value;
 s.onclick=e=>{const b=e.target.closest('button');if(!b)return;const a=b.dataset.c;
  if(b.dataset.p==='voltar'){CRIA=null;return telaInicio()}
  if(a==='look'){C.look[b.dataset.k]=+b.dataset.i;return telaCriacao(modo)}
  if(a==='animal'){C.logo={tipo:'animal',k:b.dataset.k};return telaCriacao(modo)}
  if(a==='desenhar'){C.logo={tipo:'desenho',px:C.px};return telaCriacao(modo)}
  if(a==='cor'){C.cor=+b.dataset.i;return telaCriacao(modo)}
  if(a==='limpar'){C.px.fill(0);return telaCriacao(modo)}
  if(a==='ok'){const n=C.nome.trim()||'Viveirista',v=C.viveiro.trim()||`Viveiro de ${n}`;comecarNovo(modo,{nome:n,viveiro:v,look:Object.assign({},C.look),logo:C.logo.tipo==='desenho'?{tipo:'desenho',px:C.px.slice()}:C.logo});CRIA=null}};
 // prévia animada do personagem
 const cp=document.getElementById('crPrev'),c=cp.getContext('2d');c.imageSmoothingEnabled=false;
 const anim=now=>{if(!document.getElementById('crPrev'))return;const t=now/1000;R(c,'#78C850',0,0,112,36);for(let j=3;j<36;j+=6)R(c,'#5AAE3E',(j*7)%100,j,6,1);
  ['down','left','right','up'].forEach((d,i)=>{const x=14+i*28,y=32;R(c,'rgba(0,0,0,.25)',x-6,y-2,12,3);comContorno(c,x,y,cc=>drawChar(cc,x,y,d,Math.floor(t*6)%4,C.look,false),'#2A1A0C')});requestAnimationFrame(anim)};requestAnimationFrame(anim);
 // editor do logo
 const ed=document.getElementById('crLogo');if(ed){const c2=ed.getContext('2d');const pinta=()=>{c2.clearRect(0,0,12,12);for(let i=0;i<144;i++){R(c2,(Math.floor(i/12)+i)%2?'#F4EFD6':'#E8DEC0',i%12,Math.floor(i/12),1,1);if(C.px[i])R(c2,LOGO_COR[C.px[i]],i%12,Math.floor(i/12),1,1)}};pinta();
  let dn=false;const pt=e=>{const r=ed.getBoundingClientRect(),x=Math.floor((e.clientX-r.left)/r.width*12),y=Math.floor((e.clientY-r.top)/r.height*12);if(x<0||y<0||x>11||y>11)return;C.px[y*12+x]=C.cor;pinta()};
  ed.onpointerdown=e=>{dn=true;ed.setPointerCapture(e.pointerId);pt(e)};ed.onpointermove=e=>{if(dn)pt(e)};ed.onpointerup=()=>dn=false}
}
// placa do viveiro com nome e logo, perto da entrada
OBJ_DIN.push(()=>scene.nome==='viveiro'&&G.viveiro?[{k:'placaviv',x:31,y:5,w:1,h:1,act:1}]:[]);
DESENHO_OBJ.placaviv=(c,o)=>{const X=o.x*TS,Y=o.y*TS;R(c,'rgba(0,0,0,.2)',X-6,Y+14,28,3);R(c,'#5A3414',X-4,Y-2,2,17);R(c,'#5A3414',X+18,Y-2,2,17);R(c,'#3A2412',X-7,Y-19,34,18);R(c,'#C8884A',X-6,Y-18,32,16);R(c,'#E0A060',X-6,Y-18,32,1);desenhaLogo(c,G.logo,X-4,Y-16,1);R(c,'#7A4A22',X+10,Y-14,14,1);R(c,'#7A4A22',X+10,Y-10,12,1);R(c,'#7A4A22',X+10,Y-6,9,1)};
ROTULO_OBJ.placaviv=()=>G.viveiro;ACAO_OBJ.placaviv=()=>{sheet(esc(G.viveiro),`<div class="row" style="align-items:center"><canvas id="logoG" width="48" height="48" style="width:96px;image-rendering:pixelated;border:2px solid var(--edge);background:#F4EFD6"></canvas><div><p><b>${esc(G.nome)}</b>, viveirista desde ${dataTxt(0)}.</p><p class="sm">${fmt(G.stats.vendidas)} mudas vendidas · reputação: ${repNome()}</p></div></div>`);const c=document.getElementById('logoG').getContext('2d');c.imageSmoothingEnabled=false;desenhaLogo(c,G.logo,0,0,4)};
