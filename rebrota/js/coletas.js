"use strict";
/* ---------- coisas para achar pelo caminho (1.16.0) ----------
   Pedido do Paulo (27/12/2026): mais coisas para mexer e colecionar nos cenários, não só sementes.
   1. COLETA: 38 achados, cada um no seu lugar (concha na praia, galho na mata, cristal no cerrado...). Aparecem todo dia no chão.
      Vão para a sacola de achados, que não ocupa espaço da mochila. Valem pouco: servem para cozinhar, presentear e completar o caderno.
   2. Moitas, pedras, troncos e coqueiros que se mexem: um punhado por dia, com surpresa dentro.
   3. CADERNO: o álbum de tudo (outros arquivos registram páginas em CADERNO[k]). O que falta aparece em sombra, com dica do lugar.
   Estado: G.cad={v:{'pagina:id':dia}, pr:{prêmios}}, G.col={dia, pego:{cena:[...]}, mex:{cena:[...]}}. */

/* ===== os achados: n nome, ci nome científico, f peça, cen lugares, ch chão, v valor de venda, p peso no sorteio, t texto ===== */
const COLETA={
 concha:{n:'Concha rosada',f:'r1c1',cen:['praia','restinga'],ch:'sz',v:2,p:3,t:'Casa vazia de um molusco. Leve uma ou outra: concha vazia vira casa de caranguejo-ermitão.'},
 buzio:{n:'Búzio',f:'r1c2',cen:['praia'],ch:'szx',v:3,p:2,t:'Concha em espiral de um caramujo do mar. Encoste no ouvido: o som é do ar em volta batendo lá dentro.'},
 bolacha:{n:'Bolacha-da-praia',f:'r1c3',cen:['praia'],ch:'s',v:3,p:2,t:'Esqueleto seco de um parente achatado do ouriço. Viva, ela é marrom e coberta de espinhos curtinhos; assim, fica no mar.'},
 alga:{n:'Alga de arribada',f:'r1c4',cen:['praia','restinga'],ch:'sz',v:1,p:3,t:'Alga que o mar soltou e jogou na areia. Serve de abrigo para bichinhos e vira adubo.'},
 pauseco:{n:'Madeira do mar',f:'r1c5',cen:['praia','mangue'],ch:'szy',v:2,p:2,t:'Galho lixado pela água e pelo sal até ficar liso e claro.'},
 cocoseco:{n:'Coco seco',ci:'Cocos nucifera',f:'r1c6',cen:['praia','restinga'],ch:'su',v:4,p:2,t:'O coqueiro não nasceu aqui: veio de fora há séculos e tomou conta das praias. O coco flutua e viaja pelo mar.',uso:'cozinha'},
 vidromar:{n:'Vidro do mar',f:'r1c7',cen:['praia'],ch:'s',v:4,p:1,t:'Caco de garrafa que o mar levou anos para arredondar. É lixo que virou enfeite: pode catar à vontade.'},
 sururu:{n:'Sururu',ci:'Mytella',f:'r2c2',cen:['mangue'],ch:'yz',v:5,p:3,t:'Marisco que vive na lama das lagoas e mangues. É comida de todo dia em Alagoas e sustento de muita gente.',uso:'cozinha'},
 ostra:{n:'Casca de ostra',f:'r2c3',cen:['mangue','praia'],ch:'yzx',v:1,p:2,t:'A ostra gruda na raiz do mangue e filtra a água o dia inteiro. Esta já estava vazia.'},
 folhamangue:{n:'Folha de mangue',ci:'Rhizophora mangle',f:'r2c4',cen:['mangue'],ch:'yz',v:1,p:2,t:'Folha amarela que cai na maré. Ela apodrece na lama e alimenta caranguejo, camarão e peixe.'},
 propagulo:{n:'Propágulo de mangue',ci:'Rhizophora mangle',f:'bichinhos:r8c8',cen:['mangue'],ch:'yz',v:3,p:2,t:'O mangue-vermelho não solta semente: solta um filho já brotado, em forma de lápis, que cai em pé na lama e cria raiz.'},
 junco:{n:'Palha de junco',f:'r2c8',cen:['mangue','lagoa','pantanal','pantanal2'],ch:'BzyvmgP',v:2,p:2,t:'Seca à sombra, vira esteira, cesto e chapéu nas mãos de quem sabe trançar.'},
 galho:{n:'Galhos secos',f:'r3c1',cen:['mata','mata2','primaria','primaria2','cachoeira','riacho','amazonia','amazonia2','cerrado','caatinga','restinga','lagoa','aldeia'],ch:'',v:1,p:4,t:'Galho que já caiu. Serve de lenha e para consertar pinguela e cerca, sem cortar árvore nenhuma.'},
 resina:{n:'Resina cheirosa',f:'r3c2',cen:['primaria','primaria2','amazonia','amazonia2','riacho'],ch:'',v:6,p:1,t:'A árvore solta resina para fechar uma ferida. Seca, tem cheiro bom quando esquenta.'},
 cascacigarra:{n:'Casca de cigarra',f:'r3c3',cen:['mata','mata2','riacho','cerrado','cachoeira'],ch:'',v:2,p:2,t:'A cigarra passa anos debaixo da terra. Um dia sobe na árvore, racha a pele velha e sai voando. Isto é a pele.'},
 casulo:{n:'Casulo vazio',f:'r3c4',cen:['mata','mata2','primaria','riacho','restinga'],ch:'',v:2,p:2,t:'A mariposa já saiu: repare no furo. Se estiver fechado e pesado, deixe onde está.'},
 folharenda:{n:'Folha de renda',f:'r3c5',cen:['mata','primaria','primaria2','cachoeira','riacho','amazonia'],ch:'',v:2,p:2,t:'Os bichinhos do chão comeram a parte mole e deixaram só as nervuras. É por ali que a água andava.'},
 olhodecabra:{n:'Olho-de-cabra',ci:'Ormosia arborea',f:'r3c6',cen:['mata','mata2','primaria','riacho'],ch:'',v:4,p:1,t:'Semente dura, vermelha e preta, usada em colar. Não é de comer: é tóxica.'},
 cumbuca:{n:'Cumbuca de sapucaia',ci:'Lecythis pisonis',f:'r3c7',cen:['primaria','primaria2','cachoeira','mata2'],ch:'',v:5,p:1,t:'Fruto de madeira com tampa. Quando amadurece, a tampa cai e os morcegos vêm buscar as castanhas.'},
 taioba:{n:'Taioba',ci:'Xanthosoma sagittifolium',f:'r3c8',cen:['mata','mata2','riacho','cachoeira'],ch:'',v:3,p:2,t:'Folha grande que se come refogada, como couve, sempre cozida. Só colha com quem conhece: há plantas parecidas que fazem mal.',uso:'cozinha'},
 quartzo:{n:'Cristal de quartzo',f:'r4c1',cen:['cerrado','cerrado2','cerrado3','pedrapintada'],ch:'',v:7,p:1,t:'Mineral muito comum no Brasil. As pontas de seis lados crescem sozinhas, devagar, dentro da rocha.'},
 sempreviva:{n:'Sempre-viva caída',f:'r4c2',cen:['cerrado','cerrado2','cerrado3'],ch:'',v:3,p:1,t:'Flor que seca sem perder a cor. Só junte a que já caiu: a colheita sem cuidado fez várias espécies sumirem dos campos.'},
 lobeira:{n:'Fruta-do-lobo',ci:'Solanum lycocarpum',f:'r4c3',cen:['cerrado','cerrado2','cerrado3'],ch:'',v:3,p:2,t:'A lobeira alimenta o lobo-guará, e o lobo devolve o favor: espalha as sementes pelo Cerrado.'},
 mandacaru:{n:'Fruto de mandacaru',ci:'Cereus jamacaru',f:'r4c4',cen:['caatinga','lagoa','pedrapintada'],ch:'',v:4,p:2,t:'Rosa por fora, branco com pontinhos pretos por dentro. Dizem no sertão: mandacaru em flor é sinal de chuva.',uso:'cozinha'},
 casca:{n:'Casca caída',f:'r4c5',cen:['caatinga','cerrado','cerrado2','restinga','lagoa'],ch:'',v:1,p:2,t:'Casca grossa protege a árvore do fogo e do sol. Esta se soltou sozinha.'},
 seixo:{n:'Seixo rolado',f:'r4c6',cen:['riacho','cachoeira','mata','lagoa','pedrapintada'],ch:'',v:1,p:3,t:'A água rolou esta pedra por tanto tempo que ela perdeu todas as quinas.'},
 bocaiuva:{n:'Bocaiuva',ci:'Acrocomia aculeata',f:'r4c7',cen:['pantanal','pantanal2','pantanal3','cerrado2'],ch:'',v:4,p:2,t:'Coquinho da macaúba. A polpa amarela vira farinha, sorvete e vitamina.',uso:'cozinha'},
 beldroega:{n:'Beldroega',ci:'Portulaca oleracea',f:'r4c8',cen:['caatinga','lagoa','pedrapintada','restinga','sitio'],ch:'',v:3,p:2,t:'Matinho de folha gorda que nasce em qualquer canto. Vai bem na salada.',uso:'cozinha'},
 castanha:{n:'Ouriço de castanha',ci:'Bertholletia excelsa',f:'r5c1',cen:['amazonia','amazonia2','amazonia3','aldeia'],ch:'',v:8,p:1,t:'Cai lá do alto com as castanhas dentro. A cutia é quem consegue abrir, e as que ela esquece enterradas viram castanheiras.',uso:'cozinha'},
 tucuma:{n:'Tucumã',ci:'Astrocaryum aculeatum',f:'r5c2',cen:['amazonia','amazonia2','amazonia3','aldeia'],ch:'',v:4,p:2,t:'Coquinho laranja de palmeira espinhenta. Em Manaus, vai no pão com queijo.',uso:'cozinha'},
 butia:{n:'Butiá',ci:'Butia odorata',f:'r5c3',cen:['pampa','pampa2','pampa3'],ch:'',v:4,p:2,t:'Fruto azedinho da palmeira dos campos do sul. As folhas já encheram muito colchão.',uso:'cozinha'},
 agata:{n:'Ágata',f:'r5c4',cen:['pampa','pampa2','pampa3'],ch:'',v:9,p:1,t:'Por fora, pedra comum. Por dentro, anéis coloridos. O Rio Grande do Sul é famoso por elas.'},
 macela:{n:'Macela',ci:'Achyrocline satureioides',f:'r5c5',cen:['pampa','pampa2','pampa3','cerrado3'],ch:'',v:3,p:2,t:'Florzinha amarela de chá. No sul, há quem colha na madrugada da Sexta-Feira Santa.',uso:'cozinha'},
 la:{n:'Tufo de lã',f:'r5c6',cen:['pampa','pampa3'],ch:'',v:2,p:2,t:'Ficou presa na cerca quando a ovelha passou.'},
 pena:{n:'Pena caída',f:'r5c7',cen:['amazonia','amazonia2','amazonia3','pantanal','pantanal2','pantanal3','aldeia'],ch:'',v:0,p:1,t:'As aves trocam as penas todo ano. Esta caiu sozinha: olhe, desenhe e guarde como lembrança. Vender pena de bicho silvestre é proibido.'},
 aguape:{n:'Flor de aguapé',ci:'Pontederia crassipes',f:'r5c8',cen:['pantanal','pantanal2','pantanal3','lagoa'],ch:'',v:2,p:2,t:'Flutua porque o talo é cheio de ar. Peixinhos se escondem nas raízes.'},
 caramujo:{n:'Casca de caramujo',f:'r2c7',cen:['lagoa','mangue','pantanal','riacho','mata2'],ch:'',v:1,p:2,t:'Casa vazia de caramujo de água doce. O gavião-caramujeiro tira o bicho e deixa a casca limpinha.'},
 cascacoco:{n:'Coco verde caído',ci:'Cocos nucifera',f:'r5c3',cen:[],ch:'',v:0,p:0,t:''}};
delete COLETA.cascacoco;
for(const k in COLETA){const C=COLETA[k];BOLSA['col_'+k]={n:C.n,pilha:Infinity,c:0,venda:C.v,t:C.t,col:1,px:C.f.includes(':')?C.f.split(':'):['coletas',C.f]}}
// ícone: qualquer item com px=[folha,peça] usa a peça do tileset
{const pb0=pintaBolsa;pintaBolsa=function(cn){const B=BOLSA[cn.dataset.bi],g=B&&B.px&&TSF[B.px[0]]&&TSF[B.px[0]][B.px[1]];if(!g)return pb0(cn);cn.width=cn.height=32;const c=cn.getContext('2d');c.imageSmoothingEnabled=false;c.clearRect(0,0,32,32);c.drawImage(g,(32-g.width)/2,32-g.height)}}

/* ===== caderno (álbum) ===== */
const CADERNO={};// k → {n, itens:[{id,n,ci,px,t,dica}], pr:[[quantos, texto, fn]]}
{const g0=garantirExtra;garantirExtra=function(){g0();G.cad=G.cad||{v:{},pr:{}};G.cad.v=G.cad.v||{};G.cad.pr=G.cad.pr||{};if(!G.col||G.col.dia!==G.dia)G.col={dia:G.dia,pego:{},mex:{}}}}
const cadTem=(p,id)=>!!(G&&(CADERNO[p]&&CADERNO[p].tem?CADERNO[p].tem(id):G.cad&&G.cad.v[p+':'+id])),cadPr=(p,m)=>CADERNO[p].temPr?CADERNO[p].temPr(m):G.cad.pr[p+m],cadN=p=>CADERNO[p].itens.filter(i=>cadTem(p,i.id)).length;
const pxImg=(px,cl='')=>`<canvas class="pxi ${cl}" width="32" height="32" data-px="${px.join(':')}"></canvas>`;
function pintaPx(root){(root||document).querySelectorAll('canvas.pxi').forEach(cn=>{const [f,rc]=cn.dataset.px.split(':'),g=TSF[f]&&TSF[f][rc];if(!g)return;const c=cn.getContext('2d');cn.width=Math.max(32,g.width);cn.height=Math.max(32,g.height);c.imageSmoothingEnabled=false;c.drawImage(g,(cn.width-g.width)/2,cn.height-g.height);if(cn.classList.contains('escuro')){c.globalCompositeOperation='source-in';c.fillStyle='#3A3226';c.fillRect(0,0,cn.width,cn.height)}})}
{const pi0=paintIcons;paintIcons=function(root){pi0(root);pintaPx(root)}}
{const st=document.createElement('style');st.textContent=`.pxi{width:64px;height:64px;image-rendering:pixelated;object-fit:contain;flex:none}.pxi.escuro{opacity:.42}.pxi.gr{width:128px;height:128px}
.cadg{display:grid;grid-template-columns:repeat(auto-fill,minmax(104px,1fr));gap:6px}.cadg button{display:flex;flex-direction:column;align-items:center;gap:2px;padding:6px 4px;min-height:104px;font-size:13px;line-height:1.15;text-align:center}.cadg button.novo{outline:2px solid #F2C230}.achn{display:flex;gap:14px;align-items:center;flex-wrap:wrap}.achn>div{flex:1 1 200px}`;document.head.appendChild(st)}
// registra no caderno; na primeira vez mostra o cartão. Devolve true se era novo
function cadRegistra(p,id,cartao=true){const P=CADERNO[p],I=P&&P.itens.find(i=>i.id===id);if(!I||cadTem(p,id))return false;G.cad.v[p+':'+id]=G.dia+1;const n=cadN(p),pr=(P.pr||[]).find(([m])=>n===m&&!G.cad.pr[p+m]);if(pr){G.cad.pr[p+pr[0]]=1;pr[2]()}ganhaXP(P.xp||6);
 if(cartao){sfx('brilho');sheet('Novo no caderno!',`<div class="achn">${pxImg(I.px,'gr')}<div><h3>${I.n}</h3>${I.ci?`<p class="sm dim"><i>${I.ci}</i></p>`:''}<p>${I.t}</p><p class="sm dim">${P.n}: ${n} de ${P.itens.length}${pr?`. <b>Prêmio: ${pr[1]}</b>`:''}</p></div></div>`,[{t:'Legal!',cls:'y',f:()=>fecharSheet()}]);pintaPx(document.getElementById('sheet'))}
 else if(pr)toast(`${P.n}: ${n} descobertas! Prêmio: ${pr[1]}.`,4500);salvar();return true}
let cadTab='chao';
GT.caderno=()=>{SHEETFN.cadTab=ds=>{cadTab=ds.t;gTab='caderno';abrirGestao()};SHEETFN.cadVer=ds=>{const [p,id]=ds.i.split(':'),I=CADERNO[p].itens.find(i=>i.id===id),tem1=cadTem(p,id);fecharSheet();
   sheet(tem1?I.n:'Ainda não achou',`<div class="achn">${pxImg(I.px,'gr '+(tem1?'':'escuro'))}<div>${tem1?`${I.ci?`<p class="sm dim"><i>${I.ci}</i></p>`:''}<p>${I.t}</p>${G.cad.v[p+':'+id]?`<p class="sm dim">No caderno desde o dia ${G.cad.v[p+':'+id]}.</p>`:''}`:`<p>Dica: ${I.dica}</p>`}</div></div>`,[{t:'Voltar ao caderno',cls:'y',f:()=>{gTab='caderno';abrirGestao()}}]);pintaPx(document.getElementById('sheet'))};
 const P=CADERNO[cadTab]||CADERNO.chao,n=cadN(cadTab),px=(P.pr||[]).find(([m])=>!cadPr(cadTab,m));
 return `<div class="row">${Object.entries(CADERNO).map(([k,C])=>`<button data-fn="cadTab" data-t="${k}" class="${k===cadTab?'y':''}">${C.n} ${cadN(k)}/${C.itens.length}</button>`).join('')}</div><p class="sm">${P.txt||''}${px?` Próximo prêmio com ${px[0]}: <b>${px[1]}</b>.`:''}</p>
 <div class="cadg">${P.itens.map(I=>{const v=cadTem(cadTab,I.id);return `<button data-fn="cadVer" data-i="${cadTab}:${I.id}" class="${v&&G.cad.v[cadTab+':'+I.id]===G.dia+1?'novo':''}">${pxImg(I.px,v?'':'escuro')}<span>${v?I.n:'?'}</span></button>`}).join('')}</div>`};
{const ag0=abrirGestao;abrirGestao=function(){ag0();const sh=document.getElementById('sheet'),tabs=sh&&sh.querySelector('.tabs');if(tabs&&!tabs.querySelector('[data-tab=caderno]'))tabs.insertAdjacentHTML('afterbegin',`<button data-tab="caderno" class="${gTab==='caderno'?'on':''}">Caderno</button>`);pintaPx(sh)}}
const lugaresTxt=l=>l.slice(0,3).map(nomeCena).join(', ');
CADERNO.chao={n:'Do chão',xp:8,txt:'O que a gente acha andando e olhando para baixo. Aparece coisa nova todo dia, em cada lugar.',itens:Object.entries(COLETA).map(([id,C])=>({id,n:C.n,ci:C.ci,t:C.t,px:BOLSA['col_'+id].px,get dica(){return `procure em ${lugaresTxt(C.cen)}.`}})),
 pr:[[8,'R$ 120',()=>{G.din+=120}],[16,'olho treinado: achados brilham de mais longe',()=>{G.tem.olhotreinado=1}],[26,'R$ 400 e +2 de reputação',()=>{G.din+=400;mudaRep(2,'caderno de achados')}],[36,'o móbile de achados, enfeite para o viveiro',()=>darEnfeite('mobile')]]};
ITEM.olhotreinado={id:'olhotreinado',n:'Olho treinado',c:0,nv:1,t:'Prêmio do caderno: os achados brilham de mais longe.',cat:'ferr'};
LOJA.deco.push(['mobile','Móbile de achados',0,1,'Prêmio por 36 achados no caderno.',2]);ITEM.mobile={id:'mobile',n:'Móbile de achados',c:0,nv:1,t:'Prêmio do caderno.',cat:'deco',unico:1};
{const dv0=drawDecoViv;drawDecoViv=function(c,id,X,Y){if(id!=='mobile')return dv0(c,id,X,Y);const cx=X+8,gy=Y+15,b=Math.round(Math.sin(performance.now()/900));R(c,'#6A4A2A',cx-7,gy-24,2,24);R(c,'#6A4A2A',cx-7,gy-24,14,2);for(const [a,h,cor] of [[-3,7,'#F0A8B0'],[1,11,'#9AD8D0'],[5,8,'#E8C068']]){R(c,'#D8D0B8',cx+a,gy-22,1,h);R(c,'#3A2412',cx+a-2+b,gy-22+h,5,5);R(c,cor,cx+a-1+b,gy-21+h,3,3)}}}

/* ===== sacola de achados (dentro da mochila, sem ocupar espaço) ===== */
{const am0=abrirMochila;abrirMochila=function(){am0();const sh=document.getElementById('sheet');if(sh.hidden||!G)return;const L=Object.keys(COLETA).filter(k=>G.bolsa['col_'+k]>0),bb=sh.querySelector('.bb');if(!bb)return;
  const casa=['viveiro','casa','galpaoint'].includes(scene.nome);SHEETFN.colCaixa=ds=>{porNaCaixa('col_'+ds.k,G.bolsa['col_'+ds.k]);abrirMochila()};
  bb.insertAdjacentHTML('beforeend',`<h3>Sacola de achados</h3><p class="sm dim">Não ocupa espaço. ${L.length?(casa?'':'Para vender, ponha na caixa de vendas quando estiver no viveiro.'):'Vazia: repare no chão quando andar por aí.'}</p>${L.length?`<div class="mochila">${L.map(k=>`<div class="slotm cheio">${bico('col_'+k)}<b>${COLETA[k].n} ×${G.bolsa['col_'+k]}</b><span class="sm">${COLETA[k].uso==='cozinha'?'Vai na cozinha. ':''}${COLETA[k].v?brl(COLETA[k].v)+' cada':'Lembrança'}</span>${casa&&COLETA[k].v?`<div class="row"><button data-fn="colCaixa" data-k="${k}">Pôr todos na caixa</button></div>`:''}</div>`).join('')}</div>`:''}`);bb.querySelectorAll('canvas.bic').forEach(pintaBolsa)}}

/* ===== onde aparecem ===== */
// quadrados aonde dá para chegar andando a partir do jogador (para nada nascer em ilha sem ponte)
function alcance(sc,x0,y0){const {W,H,solid}=sc,v=new Uint8Array(W*H),q=[Math.floor(y0)*W+Math.floor(x0)];v[q[0]]=1;while(q.length){const i=q.pop(),x=i%W;for(const j of [x>0?i-1:-1,x<W-1?i+1:-1,i-W,i+W])if(j>=0&&j<W*H&&!v[j]&&!solid[j]){v[j]=1;q.push(j)}}return v}
const hashTxt=s=>{let h=7;for(const c of s)h=(h*31+c.charCodeAt(0))>>>0;return h};
const COL_CENAS=[...new Set(Object.values(COLETA).flatMap(C=>C.cen))];
let COL_HOJE={};// 'cena:dia' → {col:[...], mex:[...]}
function achadosDaCena(sc=scene){const n=sc.nome,ch=n+':'+G.dia;if(COL_HOJE.ch===ch)return COL_HOJE;const r=mulberry(hashTxt(n)+G.dia*977),R1=COL_HOJE={ch,col:[],mex:[]};if(!COL_CENAS.includes(n))return R1;
 const A=alcance(sc,G.px,G.py),W=sc.W,usados=new Set(),pool=Object.keys(COLETA).filter(k=>COLETA[k].cen.includes(n)).flatMap(k=>Array(COLETA[k].p).fill(k)),alvo=Math.max(5,Math.min(16,Math.round(W*sc.H/210)));
 for(const o of sc.objs)for(let y=o.y;y<o.y+(o.h||1);y++)for(let x=o.x;x<o.x+(o.w||1);x++)usados.add(y*W+x);
 for(let t=0;t<alvo*60&&R1.col.length<alvo;t++){const x=2+Math.floor(r()*(W-4)),y=2+Math.floor(r()*(sc.H-4)),i=y*W+x,k=pool[Math.floor(r()*pool.length)],C=COLETA[k];if(!A[i]||usados.has(i)||sc.solid[i])continue;if(C.ch&&!C.ch.includes(sc.t[i]))continue;if(!C.ch&&'zwor'.includes(sc.t[i]))continue;if(n==='praia'&&C.ch.includes('s')&&sc.t[i]==='s'&&x>praiaCosta(y)+7&&r()<.8)continue;
  for(let b=-2;b<3;b++)for(let a=-2;a<3;a++)usados.add(i+b*W+a);R1.col.push({k:'coleta',c:k,i:R1.col.length,x,y,w:1,h:1,act:1,solid:false})}
 const D=sc.objs.filter(o=>o.k==='deco'&&MEXE[o.tipo]&&!o.act);for(let q=Math.min(D.length,Math.max(3,Math.round(D.length*.09)));q>0;q--){const o=D.splice(Math.floor(r()*D.length),1)[0];R1.mex.push({k:'mexe',o,i:R1.mex.length,x:o.x,y:o.y,w:o.w,h:o.h,act:1,solid:false,s:r()})}
 return R1}
const colPego=(t,i)=>((G.col&&G.col[t]&&G.col[t][scene.nome])||[]).includes(i),colMarca=(t,i)=>{if(!G.col||G.col.dia!==G.dia)G.col={dia:G.dia,pego:{},mex:{}};(G.col[t][scene.nome]=G.col[t][scene.nome]||[]).push(i)};
OBJ_DIN.push(()=>{if(!scene||!G||!G.cad||!COL_CENAS.includes(scene.nome))return[];const H0=achadosDaCena();return H0.col.filter(o=>!colPego('pego',o.i)).concat(H0.mex.filter(o=>!colPego('mex',o.i)))});
SEM_SOMBRA.add('coleta');SEM_SOMBRA.add('mexe');
DESENHO_OBJ.coleta=(c,o,t)=>{const px=BOLSA['col_'+o.c].px,X=o.x*TS+8,Y=o.y*TS+15,d=Math.hypot(o.x+.5-G.px,o.y+.5-G.py);R(c,'rgba(0,0,0,.16)',X-5,Y-1,10,2);if(!pxfObj(c,px[0],px[1],X,Y))R(c,'#D8B878',X-3,Y-6,6,5);
 const f=(t*.7+o.i*.37)%1;if(f<.14&&d<(G.tem&&G.tem.olhotreinado?14:7)){const a=Math.floor(f/.047),s=[1,2,1][a];R(c,'#FFFFFF',X+3,Y-13-s,1,s*2+1);R(c,'#FFFFFF',X+3-s,Y-13,s*2+1,1)}};
ROTULO_OBJ.coleta=o=>`Pegar: ${cadTem('chao',o.c)?COLETA[o.c].n.toLowerCase():'o que é isso?'}`;
const SUBINDO=[];// item subindo da mão, com a imagem dele
function subir(px,x,y){SUBINDO.push({px,x,y,t:0})}
{const dp0=drawParticulas;drawParticulas=function(c,...a){const r=dp0(c,...a);for(let i=SUBINDO.length-1;i>=0;i--){const s=SUBINDO[i];s.t+=1/60;if(s.t>.9){SUBINDO.splice(i,1);continue}const k=Math.min(1,s.t/.28),y=s.y-10-22*(1-Math.pow(1-k,3));c.globalAlpha=s.t>.65?Math.max(0,1-(s.t-.65)/.25):1;pxfObj(c,s.px[0],s.px[1],s.x,y);c.globalAlpha=1}return r}}
function ganhaAchado(k,n=1,quieto){G.bolsa['col_'+k]=(G.bolsa['col_'+k]||0)+n;G.est.achadosChao=(G.est.achadosChao||0)+n;subir(BOLSA['col_'+k].px,G.px*TS,G.py*TS-14);if(!cadRegistra('chao',k)&&!quieto)juiceTexto(`${COLETA[k].n}${n>1?' ×'+n:''}`,'#FFF4D6');ganhaXP(1)}
ACAO_OBJ.coleta=o=>{colMarca('pego',o.i);passaTempo(2);sfx('coleta');burst(o.x*TS+8,o.y*TS+10,5,['#FFF4D6','#E8D8A0'],{up:18});if(typeof ator==='function')ator('pegar',.35);ganhaAchado(o.c);hud()};

/* ===== moitas, pedras, troncos e coqueiros que se mexem ===== */
// cada tipo: verbo, som e lista de surpresas [peso, função(o)]
const achaIns=(o,l)=>{const ks=l.filter(k=>INSETOS[k]);if(!ks.length)return false;const k=ks[Math.floor(Math.random()*ks.length)];INS_ATIVOS.push({k,x:clamp(o.x+o.w/2,1.5,scene.W-2),y:clamp(o.y+o.h+.4,1.5,scene.H-2),vx:rnd(-1,1),vy:rnd(.2,.8),t:0,vida:22,fase:0});toast(`Saiu ${INSETOS[k].n.toLowerCase()} daí!`,2200);return true};
const achaIt=(...l)=>()=>{const ks=l.filter(k=>COLETA[k]);ganhaAchado(ks[Math.floor(Math.random()*ks.length)])};
const viu=(...l)=>()=>{toast(l[Math.floor(Math.random()*l.length)],3600);ganhaXP(2)};
const surpresaSemente=()=>{const l=(ZONAS[scene.nome]&&ZONAS[scene.nome].esp||scene.objs.filter(a=>a.k==='arvore').map(a=>a.sp)).filter(s=>SP[s]&&!RARAS.includes(s)&&!(typeof SP_RARAS!=='undefined'&&SP_RARAS[s]));if(!l.length)return achaIt('galho')();const sp=l[Math.floor(Math.random()*l.length)],n=3+Math.floor(Math.random()*5);addLote({sp,fase:'sementes',qtd:n,viab:.8,matrizes:1});sfx('coleta');toast(`Um bicho escondeu ${n} sementes de ${SP[sp].nome} aqui! Foram para o galpão.`,3600)};
const MEXE={
 moita:{v:'Olhar na moita',s:'folhas',l:[[3,achaIt('galho','casulo','folharenda')],[2,surpresaSemente],[2,o=>achaIns(o,['louvadeus','joaninha','bichopau','grilo'])],[2,viu('Um preá saiu correndo por entre as suas pernas!','Um ninho de tico-tico, com dois ovinhos. Melhor sair de mansinho.','Um calango te olhou, balançou a cabeça e sumiu.')]]},
 arbusto:{v:'Olhar no arbusto',s:'folhas',l:[[3,achaIt('galho','casulo','cascacigarra')],[2,surpresaSemente],[2,o=>achaIns(o,['joaninha','louvadeus','mamangava'])],[2,viu('Um beija-flor parou no ar na sua frente, pensou e foi embora.','Teia de aranha com gotinhas de orvalho. Bonita. Deixe quieta.')]]},
 pedra:{v:'Levantar a pedra',s:'pedra',l:[[3,achaIt('seixo','quartzo','caramujo')],[3,o=>achaIns(o,['grilo','besourorolador','tanajura'])||viu('Uma família de tatuzinhos-de-jardim se enrolou toda.')()],[2,viu('Um escorpião! Ainda bem que você levantou com um galho. Pedra no lugar.','Tatuzinhos-de-jardim! Parecem insetos, mas são parentes do camarão.')]]},
 pedrario:{v:'Olhar embaixo da pedra',s:'pedra',l:[[3,achaIt('seixo','caramujo')],[3,viu('Uma larvinha construiu uma casa de pedrinhas coladas com seda. É sinal de água limpa.','Um cascudinho grudado na pedra. Ele nem se mexeu.','Um pitu! Camarão de água doce, com as pinças compridas.')]]},
 pedrarrecife:{v:'Espiar na pedra',s:'pedra',l:[[3,achaIt('buzio','ostra','alga')],[3,viu('Um caranguejinho entrou na fresta mais depressa que você.','Cracas! Parecem pedra, mas são parentes do camarão e abrem quando a maré cobre.')]]},
 seixo:{v:'Virar a pedra',s:'pedra',l:[[3,achaIt('seixo')],[2,viu('Só areia. E a marca redonda da pedra.')]]},
 tronco:{v:'Olhar no tronco',s:'madeira',l:[[3,achaIt('galho','resina','casca')],[3,o=>achaIns(o,['besourometal','serrapau','bichopau','estaladeira'])],[2,viu('O tronco está cheio de túneis. Lá dentro, larvas de besouro viram a madeira em terra.','Um sapo-cururu fez do tronco a casa dele.')]]},
 cupim:{v:'Olhar o cupinzeiro',s:'pedra',l:[[1,viu('Um buraco redondo no cupinzeiro: casal de periquitos fazendo ninho.','À noite, larvas de vaga-lume acendem cupinzeiros inteiros em alguns lugares do Cerrado.','Marcas de unha grande: tamanduá passou por aqui.')]]},
 bromelia:{v:'Olhar dentro da bromélia',s:'agua',l:[[3,viu('No copinho de água mora uma perereca do tamanho de uma unha.','Larvas, uma aranhinha e até um caranguejinho podem morar na mesma bromélia.','Um beija-flor bebeu aqui agora há pouco: a água ainda balança.')],[1,o=>achaIns(o,['libelula','borboleta88','orquidea'])]]},
 xaxim:{v:'Olhar o xaxim',s:'folhas',l:[[2,achaIt('folharenda','cascacigarra')],[2,viu('Musgo, samambaia, orquídea: um xaxim velho segura um jardim inteiro.')]]},
 coqueiro:{v:'Balançar o coqueiro',s:'folhas',l:[[4,achaIt('cocoseco')],[1,viu('Nada caiu. Por sorte, também não caiu na sua cabeça.')]]},
 junco:{v:'Abrir os juncos',s:'folhas',l:[[2,achaIt('junco','caramujo')],[2,o=>achaIns(o,['libelula','donzelinha'])],[2,viu('Ovinhos cor-de-rosa grudados no talo: são de caramujo.','Um socó, parado feito um pau. Ele acha que você não viu.')]]},
 taboa:{v:'Abrir a taboa',s:'folhas',l:[[2,achaIt('junco')],[2,viu('Um ninho pendurado entre os talos, bem trançado.')]]},
 macambira:{v:'Olhar na macambira',s:'folhas',l:[[2,achaIt('beldroega','casca')],[2,viu('Água guardada entre as folhas. No sertão, muito bicho bebe aqui.','Um calango-verde tomando sol no meio dos espinhos.')]]},
 cacto:{v:'Olhar o cacto',s:'folhas',l:[[3,achaIt('mandacaru','casca')],[1,viu('Um ninho de casaca-de-couro bem no meio dos espinhos. Ninguém mexe ali.')]]}};
DESENHO_OBJ.mexe=(c,o,t)=>{const f=(t*.45+o.s)%1;if(f>.16)return;const X=o.x*TS+o.w*8,Y=o.y*TS+o.h*TS-6,p=Math.floor(f*50)%2,pd=/pedra|seixo|cupim/.test(o.o.tipo),cor=pd?['#E8E0C8','#C8BCA0']:['#9CCB5A','#5E9A3C'];
 for(let k=0;k<5;k++){const a=k/5*Math.PI*2+o.s*6,rr=6+f*34;R(c,cor[k%2],X+Math.round(Math.cos(a)*rr)+(p?1:0),Y-4+Math.round(Math.sin(a)*rr*.6),pd?1:2,1)}};
ROTULO_OBJ.mexe=o=>MEXE[o.o.tipo].v;
ACAO_OBJ.mexe=o=>{if(!cansa(1))return;colMarca('mex',o.i);passaTempo(3);const M=MEXE[o.o.tipo],X=o.x*TS+o.w*8,Y=o.y*TS+8;if(M.s==='pedra'){sfx('pedra');burst(X,Y+4,6,['#C8BCA0','#8A8070'],{up:14})}else{sfx('coleta');burst(X,Y,10,['#5E9A3C','#9CCB5A','#3E7A2C'],{tipo:'folha',up:26})}tremer(1,.12);
 G.est.mexidas=(G.est.mexidas||0)+1;let s=0;for(const [p] of M.l)s+=p;let q=Math.random()*s;for(const [p,f] of M.l){q-=p;if(q<=0){if(f(o)===false)viu('Nada desta vez. Só folha e silêncio.')();break}}hud()};
