"use strict";
/* ---------- água viva: puçá, poças de maré e bichos do mangue (1.16.0) ----------
   Pedido do Paulo (27/12/2026): lugares para pegar peixinhos brasileiros para o aquário, e mais vida perto da água.
   1. CARDUMES: sombras de peixe na beira de todo rio, brejo e lagoa. Com o puçá, três toques no compasso. O peixe vai vivo para o balde:
      aquário, soltar de volta ou (os de comer) cozinha.
   2. POÇAS DE MARÉ: na maré baixa, na Praia dos Arrecifes. Só olhar: tocar no bicho anota no caderno.
   3. BICHOS DA LAMA E DA ÁGUA: caranguejos que se escondem se você corre e voltam se você fica parado; garça, tartaruga e peixe-boi.
   Peixe-das-nuvens, corais e bichos da maré nunca vão para o balde: no jogo, como na vida, é ver e deixar. */

/* ===== peixes novos ===== */
const PEIXE16={// k:[nome, científico, peça, lugares, peso, texto, extras]
 cara:['Cará','Geophagus brasiliensis','r1c1',['mata','mata2','riacho','primaria'],3,'Cava a areia com a boca para achar comida e carrega os filhotes na boca quando há perigo.',{comer:1}],
 tamboata:['Tamboatá','Callichthys callichthys','r1c2',['riacho','pantanal','pantanal2','amazonia2','mata2'],2,'Bagrinho de armadura. Se a lagoa seca, ele sai rastejando pela terra úmida até achar outra.',{fundo:1}],
 traira:['Traíra','Hoplias malabaricus','r1c3',['riacho','lagoa','pantanal','pantanal3','mata2'],1,'Caçadora de tocaia: fica parada no mato da beira e dá o bote. Tem dentes de verdade, cuidado com o dedo.',{comer:1,fundo:1}],
 mussum:['Muçum','Synbranchus marmoratus','r1c4',['lagoa','pantanal2','mangue','riacho'],1,'Parece cobra, mas é peixe. Respira ar e passa a seca enterrado na lama.',{fundo:1}],
 sarapo:['Sarapó','Gymnotus carapo','r1c5',['riacho','mata2','lagoa'],1,'Faz um choque elétrico fraquinho, que nem se sente, e com ele enxerga no escuro e na água barrenta.',{fundo:1}],
 tetraamarelo:['Tetra-amarelo','Hyphessobrycon bifasciatus','r1c6',['mata','restinga','riacho'],3,'Vive nos riachos e brejos perto do litoral, em grupo.',{}],
 canivete:['Canivete','Characidium','r1c7',['cachoeira','riacho','cerrado2','primaria2'],2,'Fininho e ligeiro. Descansa apoiado nas nadadeiras em cima das pedras da correnteza.',{fundo:1}],
 cangati:['Cangati','Trachelyopterus galeatus','r1c8',['lagoa','riacho'],2,'Bagre de hábito noturno, comum nos açudes do Nordeste.',{comer:1,fundo:1}],
 matogrosso:['Mato-grosso','Hyphessobrycon eques','r2c1',['pantanal','pantanal2','pantanal3'],3,'Vermelho com uma mancha preta no ombro. É famoso em aquários do mundo inteiro.',{}],
 peixeborboleta:['Peixe-borboleta','Carnegiella strigata','r2c2',['amazonia','amazonia2','amazonia3','aldeia'],2,'Peito fundo e nadadeiras que parecem asas: salta fora da água para fugir.',{}],
 peixelapis:['Peixe-lápis','Nannostomus','r2c3',['amazonia','amazonia2','aldeia'],2,'Nada inclinado, com a boca para cima, beliscando o que cai na água.',{}],
 barrigudinho:['Barrigudinho-do-sul','Cnesterodon decemmaculatus','r2c4',['pampa','pampa2','pampa3'],3,'Menor que um dedo mindinho. Os filhotes já nascem nadando.',{}]};
const PESCA_LUGAR={lambari:[['mata','mata2','riacho','primaria','cachoeira','cerrado2','lagoa'],4],guaru:[['restinga','mangue','praia'],4]};
for(const [k,[n,ci,rc,cen,p,t,ex]] of Object.entries(PEIXE16)){PEIXES[k]=Object.assign({n,ci,c:0,cor:'#A89878',t,px:['bichinhos',rc],solto:1},ex);PESCA_LUGAR[k]=[cen,p];FICHA_BICHO[k]={ci,partes:[['Corpo',t],['Nadadeiras','Dorsal, caudal, peitorais e anal: cada uma ajuda no equilíbrio e na direção.'],['Brânquias','Tiram o oxigênio da água.']],curio:['Nunca solte peixe de aquário em outro rio: ele pode virar invasor.','Peixe pequeno também come larva de mosquito.'],onde:lugaresTxt(cen)}}
PEIXES.lambari.comer=1;
for(const k in PESCA_LUGAR){const P=PEIXES[k];BOLSA['px_'+k]={n:`${P.n} (no balde)`,pilha:Infinity,c:0,t:'Vivo, no balde com água.',px:P.px||['spr','peixes/'+k]}}
// desenho: as peças olham para a esquerda; aqui viram para a direita, como os outros peixes do jogo
const PXF_VIRA=new Map();
function pecaVira(f,rc){const id=f+rc;let r=PXF_VIRA.get(id);if(r)return r;const g=TSF[f]&&TSF[f][rc];if(!g)return null;r=document.createElement('canvas');r.width=g.width;r.height=g.height;const x=r.getContext('2d');x.translate(g.width,0);x.scale(-1,1);x.drawImage(g,0,0);PXF_VIRA.set(id,r);return r}
{const dp0=desenhaPeixe;desenhaPeixe=function(c,k,x,y){const P=PEIXES[k],g=P&&P.px&&P.solto&&pecaVira(P.px[0],P.px[1]);if(!g)return dp0(c,k,x,y);c.imageSmoothingEnabled=false;c.drawImage(g,x-12,y-12,24,24)}}
{const aq0=abrirAquario;abrirAquario=function(){for(const k in PEIXE16)if(!(SPRITES.peixes=SPRITES.peixes||{})[k]){const g=pecaVira('bichinhos',PEIXE16[k][2]);if(g)SPRITES.peixes[k]={a:g}}return aq0()}}
// ícone de item que usa sprite de atlas (px=['spr','categoria/id'])
const pxSpr=rc=>{const [a,b]=rc.split('/'),S=SPRITES[a]&&SPRITES[a][b];return S&&spriteOk(S.g)?S.g:S&&spriteOk(S.a)?S.a:null};
{const pb0=pintaBolsa;pintaBolsa=function(cn){const B=BOLSA[cn.dataset.bi];if(!B||!B.px||B.px[0]!=='spr')return pb0(cn);const g=pxSpr(B.px[1]);if(!g)return;cn.width=cn.height=32;const c=cn.getContext('2d'),e=Math.min(32/g.width,32/g.height);c.imageSmoothingEnabled=false;c.drawImage(g,16-g.width*e/2,16-g.height*e/2,g.width*e,g.height*e)}}
{const pp0=pintaPx;pintaPx=function(root){pp0(root);(root||document).querySelectorAll('canvas.pxi[data-px^="spr:"]').forEach(cn=>{const g=pxSpr(cn.dataset.px.slice(4));if(!g)return;cn.width=cn.height=Math.max(g.width,g.height,32);const c=cn.getContext('2d');c.imageSmoothingEnabled=false;c.drawImage(g,(cn.width-g.width)/2,(cn.height-g.height)/2);if(cn.classList.contains('escuro')){c.globalCompositeOperation='source-in';c.fillStyle='#3A3226';c.fillRect(0,0,cn.width,cn.height)}})}}

/* ===== puçá ===== */
LOJA.ferr.push(['puca','Puçá',60,1,'Redinha de cabo para pegar peixinho na beira da água. A barraca da Praia dos Arrecifes empresta uma de graça.']);
ITEM.puca={id:'puca',n:'Puçá',c:60,nv:1,t:'Redinha de cabo para pegar peixinho na beira da água.',cat:'ferr'};
FERR_ICO.puca=c=>{R(c,'#8A5A2E',24,22,4,24);R(c,'#5A3A1A',28,22,1,24);c.strokeStyle='#5A3A1A';c.lineWidth=3;c.beginPath();c.ellipse(24,14,14,9,0,0,Math.PI*2);c.stroke();c.strokeStyle='#E8F0F0';c.lineWidth=1;for(let i=-3;i<4;i++){c.beginPath();c.moveTo(24+i*4,7);c.lineTo(24+i*3,25);c.stroke()}};
ITEM.aquariog={id:'aquariog',n:'Aquário grande',c:900,nv:5,t:'Cabem 30 peixes.',cat:'movel',unico:1};// trocado no próprio aquário
const aqMax=()=>tem('aquariog')?30:12,aqN=()=>Object.values(G.peixes||{}).reduce((a,b)=>a+b,0),baldeN=()=>Object.keys(PESCA_LUGAR).reduce((a,k)=>a+(G.bolsa['px_'+k]||0),0),BALDE=8;

/* ===== cardumes na beira da água ===== */
let CARD={ch:''};
const temBeira=(sc,A,x,y)=>{const W=sc.W;for(const [a,b] of [[1,0],[-1,0],[0,1],[0,-1]]){const i=(y+b)*W+x+a;if(A[i]&&!'zwo'.includes(sc.t[i]))return true}return false};
function cardumes(){const n=scene.nome,ch=n+':'+G.dia;if(CARD.ch===ch)return CARD.l;CARD={ch,l:[]};const ks=Object.keys(PESCA_LUGAR).filter(k=>PESCA_LUGAR[k][0].includes(n));if(!ks.length)return CARD.l;
 const sc=scene,W=sc.W,A=alcance(sc,G.px,G.py),L=[],r=mulberry(hashTxt(n)*3+G.dia*131);for(let y=1;y<sc.H-1;y++)for(let x=1;x<W-1;x++)if('wzo'.includes(sc.t[y*W+x])&&temBeira(sc,A,x,y)&&!(n==='praia'&&x<46))L.push([x,y]);
 const pool=ks.flatMap(k=>Array(PESCA_LUGAR[k][1]).fill(k)),N=Math.max(2,Math.min(6,Math.round(L.length/22)));for(let q=0;q<N*20&&CARD.l.length<N&&L.length;q++){const [x,y]=L[Math.floor(r()*L.length)];if(CARD.l.some(o=>Math.hypot(o.x-x,o.y-y)<5))continue;CARD.l.push({k:'cardume',i:CARD.l.length,p:pool[Math.floor(r()*pool.length)],x,y,w:1,h:1,act:1,solid:false,s:r()*6})}return CARD.l}
const cardFeito=i=>((G.col&&G.col.pes&&G.col.pes[scene.nome])||[]).includes(i);
OBJ_DIN.push(()=>{if(!scene||!G||!G.cad)return[];return cardumes().filter(o=>!cardFeito(o.i))});
for(const k of ['cardume','pocamar','lama16'])SEM_SOMBRA.add(k);
DESENHO_OBJ.cardume=(c,o,t)=>{const X=o.x*TS+8,Y=o.y*TS+8,gr=PEIXES[o.p].comer?1:0,p=PXF.on?.5:1,n=gr?2:4;c.globalAlpha=.42;for(let k=0;k<n;k++){const a=t*(gr?.7:1.1)+o.s+k*Math.PI*2/n,rx=gr?5:6,x=X+Math.cos(a)*rx,y=Y+Math.sin(a)*3.2,d=Math.sin(a)>0?-1:1,L=gr?9:5,ab=Math.sin(t*9+k)*1;
  R(c,'#0E3A5A',Math.round((x-L/2)/p)*p,Math.round(y/p)*p,L,gr?2.5:1.5);R(c,'#0E3A5A',Math.round((x-L/2+1)/p)*p,Math.round((y-p)/p)*p,L-2,gr?3.5:2.5);R(c,'#0E3A5A',Math.round((x-d*(L/2+1)-(d>0?1:0))/p)*p,Math.round((y+ab*.5-.5)/p)*p,1.5,gr?3:2)}c.globalAlpha=1;
 const f=(t*.4+o.s)%1;if(f<.3){c.strokeStyle=`rgba(255,255,255,${.6*(1-f/.3)})`;c.lineWidth=p;c.beginPath();c.ellipse(X+2,Y-1,2+f*18,1+f*9,0,0,Math.PI*2);c.stroke()}};
ROTULO_OBJ.cardume=()=>tem('puca')?'Passar o puçá':'Peixinhos! (falta um puçá)';
ACAO_OBJ.cardume=o=>{if(!tem('puca'))return falar({id:'_eu',nome:G.nome||'Você',look:G.look},[{t:'Olha quantos peixinhos! Com a mão eles fogem.',quem:'eu',e:'surpresa'},{t:'Preciso de um puçá. A Agropecuária vende, e a barraca lá da Praia dos Arrecifes empresta.',quem:'eu',e:'pensa'}]);
 if(baldeN()>=BALDE)return toast('O balde está cheio (8 peixes). Solte alguns ou leve para o aquário.',3200);if(!cansa(2))return;passaTempo(8);sfx('regar');
 ritmo(o,{n:3,dur:2.1,nome:'pescar',passo:(m,ok)=>{const X=o.x*TS+8,Y=o.y*TS+8;burst(X,Y,ok?7:3,['#E8F8FF','#8ACAE8'],{up:ok?26:10})}},(c,n)=>{if(c===0){sfx('erro');toast('Escaparam todos! Eles ainda estão por aqui, tente de novo.',2600);return}
  (G.col.pes=G.col.pes||{});(G.col.pes[scene.nome]=G.col.pes[scene.nome]||[]).push(o.i);let k=o.p;const outros=Object.keys(PESCA_LUGAR).filter(q=>PESCA_LUGAR[q][0].includes(scene.nome)&&!cadTem('agua',q));if(c===n&&outros.length&&Math.random()<.5)k=pick(outros);
  pegouPeixe(k)})};
function pegouPeixe(k){const P=PEIXES[k];G.bolsa['px_'+k]=(G.bolsa['px_'+k]||0)+1;G.est.pescados=(G.est.pescados||0)+1;ganhaXP(4);sfx('coleta');subir(BOLSA['px_'+k].px,G.px*TS,G.py*TS-14);if(!cadRegistra('agua',k))juiceTexto(P.n,'#BEE8FF');hud();salvar()}
{const pxo=pxfObj;pxfObj=function(c,f,rc,cx,by){if(f==='spr'){const g=pxSpr(rc);if(!g)return false;const e=16/Math.max(g.width,g.height);c.drawImage(g,Math.round(cx-g.width*e/2),Math.round(by-g.height*e),g.width*e,g.height*e);return true}return pxo(c,f,rc,cx,by)}}
// balde na mochila
{const am0=abrirMochila;abrirMochila=function(){am0();const sh=document.getElementById('sheet');if(sh.hidden||!G||!baldeN())return;const bb=sh.querySelector('.bb');if(!bb)return;const tira=k=>{G.bolsa['px_'+k]--};
  SHEETFN.pxAq=ds=>{if(!tem('aquario'))return toast('Compre o aquário no computador de casa primeiro.',3000);if(aqN()>=aqMax())return toast('O aquário está cheio.');tira(ds.k);G.peixes[ds.k]=(G.peixes[ds.k]||0)+1;sfx('pop');toast(`${PEIXES[ds.k].n} foi para o aquário.`);abrirMochila()};
  SHEETFN.pxSolta=ds=>{tira(ds.k);ganhaXP(3);G.est.soltos=(G.est.soltos||0)+1;sfx('regar');toast('Você devolveu o peixinho para a água dele.');abrirMochila()};SHEETFN.pxCome=ds=>{if(!guardarItem('peixecru',1))return toast('Mochila cheia.');tira(ds.k);sfx('pop');toast('Peixe fresco limpo, pronto para a cozinha.');abrirMochila()};
  bb.querySelector('.mochila')?.insertAdjacentHTML('afterend',`<h3>Balde (${baldeN()}/${BALDE})</h3><div class="mochila">${Object.keys(PESCA_LUGAR).filter(k=>G.bolsa['px_'+k]>0).map(k=>`<div class="slotm cheio">${bico('px_'+k)}<b>${PEIXES[k].n} ×${G.bolsa['px_'+k]}</b><div class="row"><button data-fn="pxAq" data-k="${k}">Aquário</button><button data-fn="pxSolta" data-k="${k}">Soltar</button>${PEIXES[k].comer?`<button data-fn="pxCome" data-k="${k}">Para a cozinha</button>`:''}</div></div>`).join('')}</div>`);bb.querySelectorAll('canvas.bic').forEach(pintaBolsa)}}
// na mochila antiga os itens de balde e achados não viram espaço (a pilha é infinita): nada a fazer aqui

/* ===== barraca da praia (empresta o puçá) ===== */
(()=>{const sc=SCN.praia;limpaArea(sc,43,7,49,11);sc.objs.push({k:'barracap',x:45,y:9,w:4,h:1,act:1});sc.recalc()})();
DESENHO_OBJ.barracap=(c,o,t)=>{if(!pxfObj(c,'avulsos','quiosque',o.x*TS+32,o.y*TS+16)){R(c,'#C8A050',o.x*TS,o.y*TS-30,64,16);R(c,'#8A5A2E',o.x*TS+4,o.y*TS-14,56,28)}};
ROTULO_OBJ.barracap=()=>'Barraca da Dona Zefa';
ACAO_OBJ.barracap=()=>{if(!tem('puca')){G.tem.puca=1;sfx('nivel');hud();return falar('zefa',[{t:'Chegou na hora boa! A maré anda generosa.',e:'feliz'},{t:'Leva este puçá. Era do meu menino, que agora só quer saber de prancha.'},{t:'Peixinho miúdo gosta da beira, onde a água faz sombra. Quando ele rodar, três toques: põe, espera, puxa.',e:'pensa'},{t:'E bicho de poça não se leva pra casa. Poça é berço.',e:'feliz'}],null,{cb:()=>toast('Você ganhou um puçá! Procure sombras de peixe na beira da água.',4500)})}
 falar('zefa',[{t:mareTxt()},{t:pick(['Sururu a gente cata com a mão e com respeito: o miúdo fica.','Dizem que tem um peixe-boi que sobe o rio do mangue de vez em quando. Eu vi duas vezes.','Se o caranguejo sumir, fica quieto e espera. Ele é mais curioso do que medroso.','Na andada o caranguejo sai todo da toca para namorar. Nesses dias ninguém pega: é lei, e é bom senso.'])}])};

/* ===== maré: água por cima do arrecife e espuma na areia ===== */
const mareNivel=()=>{const h=G.hora/60,a=mareIni(G.dia),b=a+6;return h<a-1||h>b+1?1:h<a?a-h:h>b?h-b:0};
{const da0=drawPradArea;drawPradArea=function(c,t){da0(c,t);if(!scene||scene.nome!=='praia'||!G)return;const sc=scene,W=sc.W,x0=Math.max(0,Math.floor(camX/TS)),x1=Math.min(W-1,Math.ceil((camX+VW)/TS)),y0=Math.max(0,Math.floor(camY/TS)),y1=Math.min(sc.H-1,Math.ceil((camY+VH)/TS)),n=mareNivel();
  if(n>0)for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++)if(sc.t[y*W+x]==='x'){c.fillStyle=`rgba(96,196,206,${(.5*n).toFixed(2)})`;c.fillRect(x*TS,y*TS,TS,TS);if((x*3+y*5)%7===Math.floor(t*1.2+x*.3)%7)R(c,`rgba(235,252,255,${.55*n})`,x*TS+3,y*TS+7,8,.5)}
  // espuma: uma linha que vai e volta na areia e outra vindo do fundo, desenhadas de meio em meio pixel
  for(let j=Math.max(16,y0*TS);j<y1*TS+TS&&j<(sc.H-9)*TS;j++){const yy=j/TS,b=praiaCosta(yy)-.12,k=Math.sin(t*.9+yy*.35),h=H2(j>>1,7)%5,px=Math.round((b-.35+k*.42+.1*Math.sin(yy*2.3))*TS*2)/2,p2=Math.round((b-2.6+((t*.2+Math.sin(yy*.5)*.12)%1+1)%1*2.1)*TS*2)/2;
   R(c,'rgba(190,240,240,.3)',px-7,j,7,1);R(c,'rgba(255,255,255,.85)',px,j,1+h*.5,1);if(h===0)R(c,'rgba(255,255,255,.6)',px-4,j,1.5,1);if(Math.sin(yy*1.1+t*.2)>-.3)R(c,'rgba(255,255,255,.4)',p2,j,1,1)}}}

/* ===== bichos da maré: caderno ===== */
const MARE={// k:[nome, científico, peça, onde ('poca','lama','agua','ave'), texto]
 sargentinho:['Sargentinho','Abudefduf saxatilis','r2c6','poca','Listrado como uniforme. O macho cuida dos ovos e enfrenta até mergulhador.'],
 donzelinha:['Donzela-escura','Stegastes fuscus','r2c7','poca','Peixe jardineiro: cuida de um pedacinho de alga e expulsa quem chega perto.'],
 mariadatoca:['Maria-da-toca','Labrisomus nuchipinnis','r2c8','poca','Fica parada na fresta, da cor da pedra, só com os olhos se mexendo.'],
 moreia:['Moreia-verde','Gymnothorax funebris','r3c1','toca','Abre e fecha a boca para respirar, não para ameaçar. Mesmo assim, mão longe da toca.'],
 polvo:['Polvo','Octopus insularis','r3c2','toca','Muda de cor e de textura num piscar. Tem três corações e oito braços que decidem quase sozinhos.'],
 ourico:['Ouriço-do-mar','Echinometra lucunter','r3c3','poca','Cava a própria casa na pedra, raspando com os dentes, ano após ano.'],
 estrela:['Estrela-do-mar','Oreaster reticulatus','r3c4','poca','Anda sobre centenas de pezinhos de água. Fora do mar ela sufoca: foto só com ela dentro.'],
 anemona:['Anêmona','','r3c5','poca','Parece flor, mas é bicho. Os tentáculos paralisam bichinhos pequenos.'],
 coral:['Coral-vela','Mussismilia harttii','r3c6','poca','Coral que só existe no Brasil. Cresce muito devagar: um passo descuidado quebra anos.'],
 ermitao:['Caranguejo-ermitão','','r3c7','poca','Mora em concha emprestada e troca de casa quando cresce. Por isso a gente deixa concha na praia.'],
 cavalomarinho:['Cavalo-marinho','Hippocampus reidi','r4c3','toca','Quem fica grávido é o pai. Segura-se nas algas com o rabo para a maré não levar.'],
 siri:['Siri','Callinectes','r4c7','poca','As patas de trás são remos: ele nada de lado.'],
 camarao:['Camarão','','r4c8','poca','Quase transparente. Passa a infância no mangue antes de ir para o mar.'],
 aratu:['Aratu','Goniopsis cruentata','r3c8','lama','O caranguejo alpinista: sobe nas raízes do mangue quando a maré enche.'],
 uca:['Caranguejo-uçá','Ucides cordatus','r4c1','lama','Come folha caída e leva para a toca. Sem ele, o mangue ficaria coberto de folha. Na andada e no defeso, é proibido pegar.'],
 chamamare:['Chama-maré','','r4c2','lama','O macho tem uma pinça enorme e abana com ela, como quem chama a maré.'],
 garca:['Garça-azul','Egretta caerulea','r4c6','lama','Quando filhote é branca; fica azul depois de grande. Pesca andando devagar, com muita paciência.'],
 tartaruga:['Tartaruga-verde','Chelonia mydas','r4c4','agua','Vem comer alga perto dos arrecifes. Sobe para respirar, olha em volta e some.'],
 peixeboi:['Peixe-boi-marinho','Trichechus manatus','r4c5','agua','Manso, enorme e comedor de capim do mar. Está ameaçado de extinção: ver um é sorte grande.'],
 nuvem:['Peixe-das-nuvens','Hypsolebias','r2c5','nuvem','Vive em poça que seca. Põe os ovos na lama, morre com a seca, e os filhotes nascem quando a chuva volta. Muitos estão ameaçados: só olhar.']};
CADERNO.agua={n:'Do rio',xp:12,txt:'Peixinhos brasileiros. Procure sombras na beira de rios, brejos e lagoas e passe o puçá.',itens:Object.keys(PESCA_LUGAR).map(k=>({id:k,n:PEIXES[k].n,ci:PEIXES[k].ci,t:PEIXES[k].t,px:BOLSA['px_'+k].px,dica:`tem sombra de peixe em ${lugaresTxt(PESCA_LUGAR[k][0])}.`})),
 pr:[[4,'R$ 100',()=>{G.din+=100}],[8,'R$ 250 e +1 de reputação',()=>{G.din+=250;mudaRep(1,'peixes brasileiros no caderno')}],[14,'a fonte dos peixes, enfeite para o viveiro',()=>darEnfeite('fontepeixe')]]};
const DICA_MARE={poca:'olhe as poças da Praia dos Arrecifes na maré baixa.',toca:'está escondido debaixo de uma pedra, nas poças da praia.',lama:'fique bem parado no Manguezal e espere.',agua:'aparece de vez em quando na água, no mangue ou na praia.',nuvem:'procure as poças que secam, na Lagoa do Sertão.'};
CADERNO.mare={n:'Da maré',xp:14,txt:'Bichos de poça, de lama e de mar. Estes não vão para casa: a gente olha, anota e deixa.',itens:Object.entries(MARE).map(([id,[n,ci,rc,on,t]])=>({id,n,ci,t,px:['bichinhos',rc],dica:DICA_MARE[on]})),
 pr:[[5,'R$ 120',()=>{G.din+=120}],[10,'R$ 300 e +2 de reputação',()=>{G.din+=300;mudaRep(2,'guia da maré')}],[20,'+5 de legado e a boia de guardião do mar',()=>{ganhaLeg(5,'guardião do mar');darEnfeite('boia')}]]};
LOJA.deco.push(['fontepeixe','Fonte dos peixes',0,1,'Prêmio pelos 14 peixes do caderno.',2],['boia','Boia de guardião do mar',0,1,'Prêmio pelos bichos da maré.',2]);ITEM.fontepeixe={id:'fontepeixe',n:'Fonte dos peixes',c:0,nv:1,t:'Prêmio do caderno.',cat:'deco',unico:1};ITEM.boia={id:'boia',n:'Boia de guardião do mar',c:0,nv:1,t:'Prêmio do caderno.',cat:'deco',unico:1};
{const dv0=drawDecoViv;drawDecoViv=function(c,id,X,Y){const cx=X+8,gy=Y+15;if(id==='boia'){for(let a=0;a<20;a++){const q=a/20*Math.PI*2;R(c,Math.floor(a/2.5)%2?'#F4F4F0':'#D8402A',cx-2+Math.round(Math.cos(q)*6),gy-9+Math.round(Math.sin(q)*6),3,3)}return}
 if(id==='fontepeixe'){R(c,'#6A6A62',cx-9,gy-6,18,6);R(c,'#9A9A90',cx-9,gy-7,18,2);R(c,'#6CC8E0',cx-7,gy-6,14,2);R(c,'#8A8A80',cx-2,gy-14,4,8);R(c,'#E8A030',cx-4,gy-18,7,4);R(c,'#E8A030',cx+3,gy-19,2,6);const k=Math.floor(performance.now()/120)%3;R(c,'#BEE8FF',cx-6,gy-15+k*2,1,3);R(c,'#BEE8FF',cx-5,gy-17,1,2);return}return dv0(c,id,X,Y)}}

/* ===== poças: na praia (maré baixa) e na lagoa (peixe-das-nuvens) ===== */
const POCAS={praia:(()=>{const sc=SCN.praia,W=sc.W,L=[],r=mulberry(55);for(let y=3;y<33;y++)for(let x=6;x<30;x++)if(sc.t[y*W+x]==='x'&&!sc.solid[y*W+x]&&!sc.solid[y*W+x+1]&&r()<.3&&!L.some(([a,b])=>Math.hypot(a-x,b-y)<4.2))L.push([x,y]);return L.slice(0,11)})(),lagoa:[[5,30],[21,10],[58,34]]};
OBJ_DIN.push(()=>{if(!scene||!G||!G.cad||!POCAS[scene.nome])return[];if(scene.nome==='praia'&&!mareBaixa())return[];return POCAS[scene.nome].map(([x,y],i)=>({k:'pocamar',i,x,y,w:1,h:1,act:1,solid:false}))});
DESENHO_OBJ.pocamar=(c,o,t)=>{const X=o.x*TS+8,Y=o.y*TS+9;if(scene.nome==='praia'){blob(c,X,Y,9,5,'#7A5A3A');blob(c,X,Y,8,4,'#3E9AA8');blob(c,X-1,Y-1,6,2,'#74CCD0')}const f=(t*.5+o.i*.3)%1;R(c,'#E8FCFF',X-4+Math.floor(f*6),Y-1,3,.5);if(!((G.col&&G.col.poc)||[]).includes(scene.nome+o.i)&&f<.2){R(c,'#FFFFFF',X+3,Y-7,1,3);R(c,'#FFFFFF',X+2,Y-6,3,1)}};
ROTULO_OBJ.pocamar=()=>scene.nome==='praia'?'Olhar a poça':'Olhar a poça que seca';
ACAO_OBJ.pocamar=o=>{const id=scene.nome+o.i;G.col.poc=G.col.poc||[];if(!G.col.poc.includes(id)){G.col.poc.push(id);passaTempo(10)}abrirPoca(scene.nome,o.i)};
function abrirPoca(cena,idx){const r=mulberry(hashTxt(cena)+idx*77+G.dia*13),nuv=cena==='lagoa',C=[],P=[],cor=nuv?['#8A7A5A','#6A5A40']:['#D8C48A','#B89A62'];
 for(let i=0;i<(nuv?3:5);i++)P.push({x:40+i*(240/(nuv?2:4))+r()*20-10,y:105+r()*60,r:15+r()*8,up:0});
 if(nuv)for(let i=0;i<3;i++)C.push({k:'nuvem',x:70+r()*180,y:60+r()*70,v:r()<.5?-1:1,m:'nada'});
 else{const po=Object.keys(MARE).filter(k=>MARE[k][3]==='poca'),to=Object.keys(MARE).filter(k=>MARE[k][3]==='toca'),falta=po.filter(k=>!cadTem('mare',k));
  for(let i=0;i<3;i++){const L=i===0&&falta.length?falta:po,k=L[Math.floor(r()*L.length)];if(C.some(q=>q.k===k))continue;C.push({k,x:50+i*90+r()*30,y:55+r()*90,v:r()<.5?-1:1,m:['sargentinho','donzelinha','camarao'].includes(k)?'nada':['ermitao','siri'].includes(k)?'anda':'fixo'})}
  if(r()<.55){const p=P[Math.floor(r()*P.length)];const ft=to.filter(k=>!cadTem('mare',k)),L=ft.length?ft:to;C.push({k:L[Math.floor(r()*L.length)],x:p.x,y:p.y-4,v:1,m:'fixo',sob:p})}}
 const onda=[];let aviso='Toque nos bichos para anotar. Toque nas pedras para levantar e olhar embaixo.';
 abrirFP(nuv?'Poça que seca':'Poça de maré',(c,t,st)=>{const dt=Math.min(.05,t-(st.t0||t));st.t0=t;R(c,cor[0],0,0,320,200);for(let i=0;i<90;i++)R(c,i%3?cor[1]:tom(cor[0],1.12),(i*53)%320,(i*37)%200,3+(i%3),1);
  for(let i=0;i<30;i++){const a=i/30*Math.PI*2;blob(c,160+Math.cos(a)*172,100+Math.sin(a)*108,30,20,i%2?(nuv?'#4A3E2E':'#8A6844'):(nuv?'#5A4C38':'#A07C52'))}
  for(let i=0;i<9;i++){const x=(nuv?30:40)+i*32,h=10+(i*7)%16;for(let k=0;k<h;k+=3)R(c,nuv?'#5A7A3A':['#7A9A4E','#A85A5A','#4E8A5A'][i%3],x+Math.round(Math.sin(t*1.4+i+k*.2)*2),(i%2?46:186)-k,3,3)}
  for(const q of C){if(q.sob&&q.sob.up<1)continue;const im=pecaVira('bichinhos',MARE[q.k][2]);if(!im)continue;if(q.m==='nada'){q.x+=q.v*(14+(q.foge||0))*dt;q.y+=Math.sin(t*1.7+q.x*.05)*5*dt;if(q.foge>0)q.foge-=40*dt}else if(q.m==='anda'&&Math.floor(t*.5+q.y)%3===0)q.x+=q.v*7*dt;if(q.x<52){q.x=52;q.v=1}if(q.x>268){q.x=268;q.v=-1}q.y=clamp(q.y,42,160);
   const x=Math.round(q.x),y=Math.round(q.y+(q.m==='fixo'?Math.sin(t*1.5+q.x)*.6:0));c.globalAlpha=.22;blob(c,x,y+15,12,3,'#1E3A3A');c.globalAlpha=1;c.save();if(q.v<0&&q.m!=='fixo'){c.translate(x,0);c.scale(-1,1);c.translate(-x,0)}c.imageSmoothingEnabled=false;c.drawImage(im,x-20,y-20,40,40);c.restore();if(cadTem('mare',q.k)){c.font='8px Silkscreen, monospace';c.textAlign='center';c.fillStyle='rgba(20,40,40,.8)';const n=MARE[q.k][0].toUpperCase(),w=c.measureText(n).width;c.fillRect(x-w/2-2,y+18,w+4,9);c.fillStyle='#F4FFF8';c.fillText(n,x,y+25)}}
  for(const p of P){const y=p.y-p.up*24;c.globalAlpha=p.up?.85:1;blob(c,p.x,y+3,p.r,p.r*.62,'#4A3A2C');blob(c,p.x,y,p.r-1,p.r*.55,'#8A7458');blob(c,p.x-3,y-3,p.r*.6,p.r*.28,'#A89070');c.globalAlpha=1;if(p.up>0&&p.sobe){p.up=Math.min(1,p.up+dt*4)}}
  c.fillStyle=nuv?'rgba(110,120,70,.28)':'rgba(70,190,210,.13)';c.fillRect(0,0,320,200);for(let i=0;i<7;i++){const x=(i*61+t*7)%340-20,y=30+(i*29)%150;R(c,'rgba(255,255,255,.35)',x,y,14,1);R(c,'rgba(255,255,255,.35)',x+3,y+2,8,1)}
  for(let i=onda.length-1;i>=0;i--){const o=onda[i];o.r+=60*dt;if(o.r>40){onda.splice(i,1);continue}c.strokeStyle=`rgba(255,255,255,${.7*(1-o.r/40)})`;c.lineWidth=1;c.beginPath();c.ellipse(o.x,o.y,o.r,o.r*.6,0,0,Math.PI*2);c.stroke()}},[],
  (x,y)=>{onda.push({x,y,r:2});const inf=document.getElementById('fpinfo');for(const q of C){if(q.sob&&q.sob.up<1||Math.hypot(q.x-x,q.y-y)>21)continue;const M=MARE[q.k],novo=!cadTem('mare',q.k);q.foge=60;sfx(novo?'nivel':'pop');if(novo)cadRegistra('mare',q.k,false);inf.innerHTML=`<b>${M[0]}</b>${M[1]?` (<i>${M[1]}</i>)`:''}: ${M[4]}${novo?' <b>Anotado no caderno!</b>':''}`;return}
   for(const p of P)if(Math.hypot(p.x-x,p.y-y)<p.r+4&&!p.up){p.up=.01;p.sobe=1;sfx('pop');const q=C.find(q=>q.sob===p);inf.textContent=q?'Tem alguém aqui embaixo!':'Só areia e uns caramujinhos. Pedra levantada volta para o lugar depois.';return}inf.textContent=aviso});
 document.getElementById('fpinfo').textContent=nuv?'Uma poça de nada, e cheia de vida. Toque para ver de perto.':aviso}

/* ===== caranguejos na lama: somem se você corre, voltam se você fica parado ===== */
let LAMA={ch:''},QUIETO=0,LX=0,LY=0;
const LAMA_K={mangue:['uca','uca','chamamare','chamamare','chamamare','aratu','aratu'],praia:['chamamare'],lagoa:[]};
function lamaCena(){const n=scene.nome,ch=n+':'+G.dia;if(LAMA.ch===ch)return LAMA;LAMA={ch,l:[],ave:null,agua:null};const ks=LAMA_K[n];if(!ks)return LAMA;const sc=scene,W=sc.W,r=mulberry(hashTxt(n)*7+G.dia*17);
 if(n==='mangue')for(let q=0;q<900&&LAMA.l.length<20;q++){const x=2+Math.floor(r()*(W-4)),y=2+Math.floor(r()*(sc.H-4)),i=y*W+x;if(sc.t[i]!=='y'||sc.solid[i]||LAMA.l.some(o=>Math.hypot(o.x-x,o.y-y)<3))continue;LAMA.l.push({b:ks[Math.floor(r()*ks.length)],x:x+.5,y:y+.7,s:r()*6,f:1,dx:0})}
 if(n!=='praia'||r()<.7)for(let q=0;q<900&&!LAMA.ave;q++){const x=2+Math.floor(r()*(W-4)),y=2+Math.floor(r()*(sc.H-4)),i=y*W+x;if(sc.t[i]==='z'&&!sc.solid[i]&&(n!=='praia'||x>19))LAMA.ave={x:x+.5,y:y+.7,s:r()*6,voo:0}}
 if(n!=='lagoa'&&(r()<.4||!cadTem('mare','tartaruga')&&G.dia%2===0)){const k=n==='praia'?'tartaruga':r()<.5?'peixeboi':'tartaruga';for(let q=0;q<900&&!LAMA.agua;q++){const x=3+Math.floor(r()*(W-6)),y=3+Math.floor(r()*(sc.H-6)),i=y*W+x;if(n==='praia'?sc.t[i]==='z'&&x>14&&x<27:sc.t[i]==='w'&&sc.t[i+1]==='w'&&sc.t[i-1]==='w')LAMA.agua={k,x:x+.5,y:y+.5,s:r()*6}}}return LAMA}
{const ug0=updateGente;updateGente=function(dt){ug0(dt);if(!G||!scene||!G.cad||!LAMA_K[scene.nome])return;const L=lamaCena();if(Math.hypot(G.px-LX,G.py-LY)>.004)QUIETO=0;else QUIETO+=dt;LX=G.px;LY=G.py;
  for(const o of L.l){const d=Math.hypot(o.x-G.px,o.y-G.py),medo=QUIETO<.7&&d<3.4||d<.9;o.f=clamp(o.f+(medo?-5:QUIETO>1.2||d>4?.9:0)*dt,0,1);o.dx=Math.sin(performance.now()/900+o.s)*.35*o.f;if(o.f>.9&&d<3.6&&QUIETO>1.6&&!paused&&!cadTem('mare',o.b)){cadRegistra('mare',o.b);return}}
  if(L.ave){const a=L.ave,d=Math.hypot(a.x-G.px,a.y-G.py);if(!a.voo&&d<2.4&&QUIETO<.4){a.voo=.01;sfx('folhas')}if(a.voo)a.voo+=dt;else if(d<5&&QUIETO>1&&!paused&&!cadTem('mare','garca'))cadRegistra('mare','garca')}
  if(L.agua&&!paused){const a=L.agua,d=Math.hypot(a.x-G.px,a.y-G.py);if(d<6.5&&QUIETO>.8&&Math.sin(performance.now()/1000*.8+a.s)>.2&&!cadTem('mare',a.k))cadRegistra('mare',a.k)}}}
OBJ_DIN.push(()=>{if(!scene||!G||!G.cad||!LAMA_K[scene.nome])return[];const L=lamaCena(),r=L.l.map(o=>({k:'lama16',o,x:o.x-.5,y:o.y-.7,w:1,h:1,solid:false}));if(L.ave&&L.ave.voo<3)r.push({k:'garca16',a:L.ave,x:L.ave.x-.5,y:L.ave.y-.7,w:1,h:1,solid:false});if(L.agua)r.push({k:'naagua16',a:L.agua,x:L.agua.x-1,y:L.agua.y-.5,w:2,h:1,solid:false});return r});
DESENHO_OBJ.lama16=(c,q,t)=>{const o=q.o,X=Math.round(o.x*TS),Y=Math.round(o.y*TS);blob(c,X,Y,4,2,'#3A302A');R(c,'#8A7C6C',X-4,Y-2,3,1);R(c,'#8A7C6C',X+3,Y,2,1);if(o.f<=.05)return;const rc=MARE[o.b][2],b=pxfPeca('bichinhos',rc);if(!b)return;const e=o.b==='chamamare'?.62:.8,h=Math.max(1,Math.round(b.height*e*o.f)),w=Math.round(b.width*e),x=X+Math.round(o.dx*TS*2)/2-w/2+(o.f>.5?5:0);c.save();c.beginPath();c.rect(X-24,Y-24,48,25);c.clip();c.drawImage(b,x,Y+1-h-(o.b==='chamamare'&&Math.sin(t*5+o.s)>.6?1:0),w,Math.round(b.height*e));c.restore()};
DESENHO_OBJ.garca16=(c,q,t)=>{const a=q.a,b=pxfPeca('bichinhos',MARE.garca[2]);if(!b)return;const v=a.voo,X=a.x*TS+v*70,Y=a.y*TS-v*46+(v?Math.sin(t*12)*2:0);if(v){c.save();c.translate(X,0);c.scale(-1,1);c.translate(-X,0);c.drawImage(b,X-9,Y-18,18,18);R(c,'#5A7A9A',X-8,Y-14-(Math.floor(t*8)%2?5:0),14,3);c.restore()}else c.drawImage(b,Math.round(X-9),Math.round(Y-17+(Math.sin(t*.7+a.s)>.9?1:0)),18,18)};
DESENHO_OBJ.naagua16=(c,q,t)=>{const a=q.a,s=Math.sin(t*.8+a.s),b=pxfPeca('bichinhos',MARE[a.k][2]);if(!b)return;const X=Math.round(a.x*TS+Math.sin(t*.25+a.s)*14),Y=Math.round(a.y*TS),e=a.k==='peixeboi'?28:20;if(s<-.1){c.globalAlpha=.3;blob(c,X,Y+2,e/2,4,'#0E3A5A');c.globalAlpha=1;return}c.save();c.beginPath();c.rect(X-30,Y-30,60,33);c.clip();c.drawImage(b,X-e/2,Y-e*.55+3-s*5,e,e);c.restore();c.strokeStyle='rgba(255,255,255,.7)';c.lineWidth=.5;c.beginPath();c.ellipse(X,Y+2,e*.55+Math.sin(t*3),3,0,0,Math.PI*2);c.stroke()};
SEM_SOMBRA.add('naagua16');SEM_SOMBRA.add('garca16');
// trocar o aquário por um maior: o botão fica no próprio aquário
{const aq0=abrirAquario;abrirAquario=function(){const r=aq0();const row=document.querySelector('#fp .bb .row');if(!row)return r;const N=aqN();row.insertAdjacentHTML('beforeend',tem('aquariog')?`<span class="tag g">Aquário grande · ${N} de 30</span>`:`<span class="tag">${N} de 12 peixes</span><button data-fp="maior" ${G.nivel<5||G.din<900?'disabled':''}>${G.nivel<5?'Aquário grande: nível 5':'Trocar por um grande · '+brl(900)}</button>`);
 const a0=FP.acao;FP.acao=(k,st)=>{if(k!=='maior')return a0&&a0(k,st);if(tem('aquariog')||G.din<900||G.nivel<5)return;gastar(900);G.tem.aquariog=1;sfx('compra');log('Trocou o aquário por um grande.','good');fecharFP();abrirAquario();toast('Aquário grande! Agora cabem 30 peixes.')};return r}}
