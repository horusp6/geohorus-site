/* Rebrota 1.7 — a casa: elementos tradicionais de adaptação ao clima tropical (varanda, beiral, cobogó, veneziana,
   pé-direito alto, taipa, muxarabi, pátio, cisterna, brise, quintal, telhado verde) com explicação e pontos de
   conforto térmico; tabela de conforto; modo "arrumar a casa" (pegar e pôr móveis onde quiser); casa e galpão
   com cara de Brasil (paredes caiadas, barrado colorido, telha de barro, madeira). */

/* ===== elementos de arquitetura ===== */
const ARQ={
 beiral:{n:'Beiral largo',c:500,nv:1,pts:10,t:'O telhado avança além da parede e faz sombra nela. A parede sombreada esquenta menos e a chuva não bate nela: é a proteção mais simples e antiga da casa tropical.'},
 varanda:{n:'Varanda (alpendre)',c:900,nv:2,pts:15,t:'Espaço coberto e aberto na frente da casa. Sombreia a parede, recebe a brisa e é onde se conversa, se descansa e se recebe visita. Nas casas de fazenda e nas casas caiçaras, a vida acontece na varanda.'},
 telhacer:{n:'Telha de barro',c:700,nv:2,pts:10,t:'A telha cerâmica é porosa: absorve a umidade da noite e a evapora de dia, esfriando o telhado. Dura décadas e é feita de argila local, queimada em olarias.'},
 cobogo:{n:'Cobogó',c:650,nv:2,pts:12,t:'Elemento vazado de cerâmica ou cimento inventado em Recife, em 1929, por Coimbra, Boeckmann e Góis (co-bo-gó). Deixa o ar e a luz passarem, barra o sol e dá privacidade. É o tijolo que respira.'},
 veneziana:{n:'Janelas venezianas',c:550,nv:2,pts:10,t:'Folhas de madeira com palhetas inclinadas: o ar entra, o sol e a chuva ficam de fora. Com janelas em paredes opostas, a casa tem ventilação cruzada.'},
 pedireito:{n:'Pé-direito alto',c:1500,nv:4,pts:15,t:'Teto alto, de 3 m ou mais, como nos casarões coloniais: o ar quente sobe e fica longe das pessoas, e as aberturas altas (bandeiras) deixam ele sair.'},
 taipa:{n:'Paredes de taipa e adobe',c:1200,nv:3,pts:12,t:'Terra crua socada (taipa de pilão) ou em tijolos secos ao sol (adobe). A parede grossa de terra demora a esquentar e a esfriar: de dia a casa fica fresca, de noite, morna. Tradição indígena, africana e portuguesa, sem cimento.'},
 muxarabi:{n:'Muxarabi',c:800,nv:3,pts:8,t:'Treliça de madeira que fecha a janela ou a varanda, herança árabe trazida pelos portugueses. Quem está dentro vê, quem está fora não; o ar passa, o sol não.'},
 patio:{n:'Pátio com jardim de chuva',c:1100,nv:3,pts:10,t:'Pátio interno com plantas e um canteiro rebaixado que recebe a água do telhado. Esfria o ar que entra na casa e devolve a água para o solo em vez de mandar para a rua.'},
 cisterna:{n:'Cisterna de água de chuva',c:1300,nv:3,pts:8,t:'Calha e tanque guardam a água do telhado para regar e lavar. No Semiárido, o programa Um Milhão de Cisternas levou água a milhões de famílias. Aqui, enche o regador de graça toda manhã.'},
 brise:{n:'Brise-soleil',c:700,nv:4,pts:8,t:'Quebra-sol: lâminas fixas ou móveis na frente das janelas, que barram o sol alto do meio-dia e deixam a luz baixa da manhã entrar. Marca da arquitetura moderna brasileira (Lúcio Costa, Niemeyer).'},
 quintal:{n:'Quintal com árvore de sombra',c:400,nv:1,pts:10,t:'Uma árvore nativa de copa larga ao lado da casa baixa a temperatura em volta em vários graus, dá fruta, flor e passarinho. Jabuticabeira, ipê, pitangueira: o quintal brasileiro.'},
 telhadoverde:{n:'Telhado verde',c:1800,nv:5,pts:12,t:'Camada de terra e plantas sobre a laje: isola o calor, segura a chuva e vira jardim para abelhas. Funciona melhor com plantas rústicas, como as da restinga e do Cerrado.'}};
LOJA.arquitetura=[];
for(const [id,a] of Object.entries(ARQ))ITEM['arq_'+id]={id:'arq_'+id,n:a.n,c:a.c,nv:a.nv,t:a.t,cat:'arq'};
const temArq=id=>!!(G&&G.tem&&G.tem['arq_'+id]);
function confortoCasa(){if(!G)return 0;let p=0;for(const [id,a] of Object.entries(ARQ))if(temArq(id))p+=a.pts;return Math.min(100,p)}
const SENSACAO=p=>p>=90?'Perfeita':p>=65?'Fresca':p>=40?'Agradável':p>=20?'Quente':'Abafada';
{const g0=garantirExtra;garantirExtra=function(){g0();G.casaPos=G.casaPos||{}}}
function htmlConforto(){const p=confortoCasa();return `<p class="sm">Conforto térmico da casa: <b class="px">${p}</b> de 100 · sensação <b>${SENSACAO(p)}</b></p><div class="meter"><i style="width:${p}%"></i></div>
 <p class="sm dim">Efeitos: ao dormir, +${Math.round(p/25)} de alegria e +${Math.round(p/10)} de energia ao acordar${p>=50?'; em dia de calor você sai de casa fresco (as tarefas não cansam a mais)':''}${temArq('cisterna')?'; o regador amanhece cheio':''}${temArq('quintal')?'; a árvore do quintal dá +1 de sorte por dia':''}.</p>
 <table class="est"><tbody>${Object.entries(ARQ).map(([id,a])=>`<tr class="${temArq(id)?'':'dim'}"><td>${temArq(id)?'✔':'·'} ${a.n}</td><td>+${a.pts}</td></tr>`).join('')}</tbody></table>`}
// aba "Arquitetura" no computador de casa
let arqSel=null;
{const al0=abrirLoja;abrirLoja=function(tab){al0(tab);const sh=document.getElementById('sheet');if(sh.hidden)return;const row=sh.querySelector('.bb .row');if(!row||row.querySelector('[data-t=arquitetura]'))return;
 row.insertAdjacentHTML('beforeend',`<button data-fn="ltab" data-t="arquitetura" class="${lTab==='arquitetura'?'y':''}">Arquitetura</button><button data-fn="arrumar">Arrumar os móveis</button>`);
 SHEETFN.arrumar=()=>{fecharSheet();G.arrumando=true;toast('Modo arrumar: aperte A num móvel para pegar e A num lugar livre para colocar. Aperte A no computador (ou Esc duas vezes) para terminar.',6000)};
 if(lTab==='arquitetura'){aprendeu('arquitetura');SHEETFN.arq=ds=>{const a=ARQ[ds.k];if(!a||temArq(ds.k)||G.din<a.c||G.nivel<a.nv)return;gastar(a.c);G.tem['arq_'+ds.k]=1;sfx('compra');log(`Reforma: ${a.n}.`,'good');buildBg();OUT.clear();G.conq=G.conq||{};if(confortoCasa()>=50&&!G.conq.casafresca){G.conq.casafresca=1;setTimeout(()=>sheet('Casa fresca!',`<p>Com <b>${confortoCasa()} pontos</b> de conforto, sua casa virou um refúgio do calor. Nos dias quentes você sai de casa fresco.</p>`,[{t:'Que bom!',cls:'y',f:()=>fecharSheet()}]),300)}abrirLoja('arquitetura')};
  SHEETFN.arqInfo=ds=>abrirInfo(ARQ[ds.k].n,`<p>${ARQ[ds.k].t}</p>`);
  const bb=sh.querySelector('.bb');bb.querySelectorAll('.grid,h3,p.sm.dim,.fundo').forEach(e=>{if(!e.closest('.row'))e.remove()});
  bb.insertAdjacentHTML('beforeend',`<p class="sm dim">Elementos tradicionais de adaptação ao clima tropical. Cada um explica uma solução antiga (ou moderna) para morar bem no calor, e soma pontos de conforto. Mudanças aparecem na casa vista de fora.</p>${htmlConforto()}<div class="grid">${Object.entries(ARQ).map(([k,a])=>`<div class="card"><canvas class="itc" width="48" height="48" data-arq="${k}"></canvas><h3>${a.n} <button class="q" data-fn="arqInfo" data-k="${k}">?</button></h3><p class="sm">${a.t.split('.')[0]}.</p><div><b class="px">${brl(a.c)}</b> · +${a.pts} conforto${a.nv>1?` · nível ${a.nv}`:''}</div>${temArq(k)?'<span class="tag g">Feito</span>':`<button class="y" data-fn="arq" data-k="${k}" ${G.din<a.c||G.nivel<a.nv?'disabled':''}>Reformar</button>`}</div>`).join('')}</div>`);
  bb.querySelectorAll('canvas[data-arq]').forEach(cn=>{const c=cn.getContext('2d');c.imageSmoothingEnabled=false;desenhaArqIcone(c,cn.dataset.arq)})}}}
function desenhaArqIcone(c,k){R(c,'#E8D0A0',0,0,48,48);R(c,'#F4EFE0',8,20,32,22);R(c,'#C8783A',4,12,40,9);
 if(k==='beiral'){R(c,'#C8783A',0,18,48,4)}else if(k==='varanda'){R(c,'#7A4A22',6,42,2,6);R(c,'#7A4A22',40,42,2,6);R(c,'#C8783A',2,38,44,4)}else if(k==='telhacer'){for(let i=4;i<44;i+=5)R(c,'#A85A28',i,13,2,8)}else if(k==='cobogo'){for(let y=22;y<40;y+=6)for(let x=10;x<38;x+=6){R(c,'#B8C8D0',x,y,5,5);R(c,'#5A8AA0',x+1,y+1,3,3)}}else if(k==='veneziana'){R(c,'#3A78C8',14,24,20,14);for(let y=26;y<38;y+=3)R(c,'#8AB8E8',16,y,16,1)}else if(k==='pedireito'){R(c,'#F4EFE0',8,8,32,34);R(c,'#C8783A',4,2,40,8);R(c,'#5A3414',18,30,12,12)}else if(k==='taipa'){R(c,'#C8A070',8,20,32,22);for(let i=0;i<12;i++)R(c,'#A88050',10+(i*7)%30,22+(i*5)%18,2,1)}else if(k==='muxarabi'){R(c,'#7A4A22',14,22,20,16);for(let i=0;i<5;i++){R(c,'#C8A060',14+i*4,22,1,16);R(c,'#C8A060',14,22+i*4,20,1)}}else if(k==='patio'){R(c,'#6AB04A',16,26,16,12);R(c,'#4F8FD0',20,30,8,4);R(c,'#4E9A3C',18,22,4,6)}else if(k==='cisterna'){R(c,'#4F8FD0',30,24,14,18);R(c,'#7AB0E8',30,24,14,3);R(c,'#8A8A8A',18,12,14,2)}else if(k==='brise'){for(let y=22;y<40;y+=4)R(c,'#E8842A',12,y,24,2)}else if(k==='quintal'){blob(c,14,22,10,8,'#3E8A44');R(c,'#5A3414',13,28,2,12);R(c,'#F06A8A',10,20,2,2)}else if(k==='telhadoverde'){R(c,'#4E9A3C',4,8,40,8);for(let i=6;i<42;i+=5)R(c,'#6AB04A',i,5,2,4)}}

/* ===== casa e galpão com cara de Brasil ===== */
{const db0=drawBuilding;drawBuilding=function(c,o){if(o.k!=='casa'&&o.k!=='galpao')return db0(c,o);const X=o.x*TS,Y=o.y*TS,W=o.w*TS,Hh=o.h*TS,P=paleta(),p=(G&&G.pinta)||{};
 const barra=P.tel[0],tel=temArq('telhacer')||p.telhado==='colonial'?['#C8783A','#A85A28','#E0985A','#7A4018']:P.tel;
 if(o.k==='casa'){const alto=temArq('pedireito')?6:0,beiral=temArq('beiral')?4:0,taipa=temArq('taipa'),topo=Y+18-alto;
  // varanda (alpendre) na frente
  if(temArq('varanda')){R(c,'rgba(0,0,0,.2)',X-2,Y+Hh,W+4,6);R(c,'#D8B080',X-2,Y+Hh-2,W+4,8);R(c,'#7A4A22',X-1,Y+Hh-6,2,12);R(c,'#7A4A22',X+W-1,Y+Hh-6,2,12);R(c,'#7A4A22',X+W/2-14,Y+Hh-6,2,12);R(c,'#7A4A22',X+W/2+12,Y+Hh-6,2,12);R(c,tel[0],X-6,Y+Hh-10,W+12,5);R(c,tel[1],X-6,Y+Hh-6,W+12,1);R(c,'#8A6A3A',X+W/2+14,Y+Hh+1,12,3);R(c,'#8A6A3A',X+W/2+15,Y+Hh+4,1,3);R(c,'#8A6A3A',X+W/2+24,Y+Hh+4,1,3)}
  // paredes caiadas (ou taipa) com barrado colorido
  R(c,taipa?'#D8B080':'#F6F0E0',X+1,topo,W-2,Y+Hh-topo);if(taipa)for(let i=0;i<40;i++)R(c,'#C09860',X+2+(i*13)%(W-6),topo+2+(i*7)%(Y+Hh-topo-4),2,1);else for(let j=topo+3;j<Y+Hh;j+=5)R(c,'#EDE4CC',X+1,j,W-2,1);
  R(c,barra,X+1,Y+Hh-6,W-2,6);R(c,tom(barra,.8),X+1,Y+Hh-1,W-2,1);R(c,'#8A6A3A',X+1,topo,1,Y+Hh-topo);R(c,'#8A6A3A',X+W-2,topo,1,Y+Hh-topo);
  // cobogó na parede lateral
  if(temArq('cobogo'))for(let y=topo+8;y<Y+Hh-10;y+=5)for(let x=X+4;x<X+14;x+=5){R(c,'#B8C8D0',x,y,4,4);R(c,'#5A8AA0',x+1,y+1,2,2)}
  // janelas (com veneziana, muxarabi ou brise)
  const jan=(x,y)=>{R(c,barra,x-1,y-1,16,13);if(temArq('veneziana')){R(c,'#3A78C8',x,y,14,11);for(let j=y+1;j<y+11;j+=2)R(c,'#8AB8E8',x+1,j,12,1);R(c,barra,x+6,y,2,11)}else if(temArq('muxarabi')){R(c,'#7A4A22',x,y,14,11);for(let i=0;i<4;i++){R(c,'#C8A060',x+1+i*4,y,1,11);R(c,'#C8A060',x,y+1+i*3,14,1)}}else{R(c,'#9AD8F0',x,y,14,11);R(c,'#D8F4FF',x+1,y+1,3,2);R(c,barra,x+6,y,2,11);R(c,barra,x,y+5,14,1)}
   if(temArq('brise'))for(let j=y-5;j<y-1;j+=2)R(c,'#E8842A',x-2,j,18,1);R(c,'#7A4A22',x-2,y+11,18,2);if(temArq('quintal')){R(c,'#F06A8A',x+1,y+10,2,2);R(c,'#F2C230',x+5,y+10,2,2);R(c,'#E8402A',x+10,y+10,2,2)}};
  jan(X+9,Y+25-alto);jan(X+W-23,Y+25-alto);
  // porta
  R(c,'#7A4A22',X+W/2-7,Y+Hh-19,14,19);R(c,'#5A3414',X+W/2-5,Y+Hh-17,4,7);R(c,'#5A3414',X+W/2+1,Y+Hh-17,4,7);R(c,'#5A3414',X+W/2-5,Y+Hh-8,10,6);R(c,'#F2C230',X+W/2+4,Y+Hh-10,2,2);R(c,barra,X+W/2-8,Y+Hh-20,16,1);
  // telhado de barro em quatro águas, com beiral
  const ry=topo-16,bx=X-beiral,bw=W+beiral*2;R(c,tel[0],bx,ry+2,bw,15);for(let r=0;r<4;r++)for(let i=(r%2)*4;i<bw;i+=8)R(c,tel[1],bx+i,ry+5+r*4,5,1);R(c,tel[2],bx+2,ry+3,bw-4,1);R(c,tel[3],bx,topo,bw,2);R(c,tel[1],bx,ry+2,bw,1);
  for(let i=0;i<6;i++){R(c,tel[1],bx+i,ry+2+i*2,1,2);R(c,tel[1],bx+bw-1-i,ry+2+i*2,1,2)}
  if(temArq('telhadoverde')){R(c,'#4E9A3C',bx+2,ry+2,bw-4,6);for(let i=4;i<bw-4;i+=5)R(c,i%2?'#6AB04A':'#F06A8A',bx+i,ry,2,3)}
  // chaminé do fogão a lenha
  R(c,'#9A8A80',X+W-20,ry-4,8,12);R(c,'#6A5A50',X+W-21,ry-5,10,2);
  // cisterna, pátio e árvore de quintal
  if(temArq('cisterna')){R(c,'#8A8A8A',X+W-4,topo+2,8,2);R(c,'#4F8FD0',X+W+1,topo+4,7,Y+Hh-topo-6);R(c,'#7AB0E8',X+W+1,topo+4,7,2);R(c,'#3A6AA0',X+W+1,Y+Hh-3,7,1)}
  if(temArq('patio')){R(c,'#6AB04A',X-7,Y+Hh-8,7,8);R(c,'#4F8FD0',X-6,Y+Hh-5,5,3);R(c,'#4E9A3C',X-6,Y+Hh-12,3,5)}
  if(temArq('quintal')){blob(c,X-3,topo+2,7,6,'#2E7A2A');blob(c,X-4,topo-1,5,4,'#3E8A3A');R(c,'#5A3414',X-4,topo+6,2,Y+Hh-topo-6)}
  return}
 // galpão de sementes: tábuas verticais pintadas, telha de barro, porta de correr e letreiro
 R(c,P.gal[0],X+2,Y+16,W-4,Hh-16);for(let i=X+5;i<X+W-3;i+=5)R(c,P.gal[1],i,Y+17,1,Hh-17);R(c,'#F4EFE0',X+2,Y+16,W-4,2);R(c,'#F4EFE0',X+2,Y+16,2,Hh-16);R(c,'#F4EFE0',X+W-4,Y+16,2,Hh-16);
 const galtel=temArq('telhacer')?['#C8783A','#A85A28','#E0985A']:['#8A6A5A','#6A4A40','#A88A78'];R(c,galtel[0],X-2,Y+2,W+4,15);for(let r=0;r<3;r++)for(let i=(r%2)*4;i<W+4;i+=8)R(c,galtel[1],X-2+i,Y+5+r*4,5,1);R(c,galtel[2],X,Y+3,W,1);R(c,galtel[1],X-2,Y+16,W+4,2);
 const dx=X+W/2-15,dy=Y+Hh-24;R(c,'#5A3414',dx-2,dy-2,34,2);R(c,'#F4EFE0',dx,dy,30,24);R(c,P.gal[1],dx+2,dy+2,12,22);R(c,P.gal[1],dx+16,dy+2,12,22);R(c,'#F4EFE0',dx+7,dy+2,2,22);R(c,'#F4EFE0',dx+21,dy+2,2,22);R(c,'#F4EFE0',dx+2,dy+12,26,2);
 R(c,'#7A4A22',X+W/2-16,Y+19,32,6);R(c,'#F2C230',X+W/2-14,Y+20,28,4);c.font='5px Silkscreen, monospace';c.textAlign='center';c.fillStyle='#3A2412';c.fillText('SEMENTES',X+W/2,Y+24);
 R(c,'#7A4A22',X+6,Y+22,10,8);R(c,'#9AD8F0',X+7,Y+23,8,6);R(c,'#7A4A22',X+10,Y+23,1,6);R(c,'#7A4A22',X+W-16,Y+22,10,8);R(c,'#9AD8F0',X+W-15,Y+23,8,6);R(c,'#7A4A22',X+W-12,Y+23,1,6);
 for(let i=0;i<3;i++)blob(c,X+4+i*3,Y+Hh-2,2,2,'#4E9A3C');R(c,'#C8B080',X+W-10,Y+Hh-8,6,8);R(c,'#8A6A3A',X+W-9,Y+Hh-9,4,2)}}
// efeitos do conforto: energia ao acordar, frescor no calor, cisterna, sorte do quintal
{const d0=dormir;dormir=function(){const r=d0();if(!G)return r;const p=confortoCasa();if(p>0)G.energia=Math.min(enMax(),G.energia+Math.round(p/10));if(p>=50){G.buffs=G.buffs||{};G.buffs.fresco=G.dia}if(temArq('cisterna')&&!G.equipe.rega)G.regador=regMax();if(temArq('quintal')&&G.atr)G.atr.sorte=Math.min(100,G.atr.sorte+1);return r}}
SABER.arquitetura={cat:'casa',t:'Casa tropical: elementos tradicionais de adaptação ao clima',pags:[`<p>Antes do ar-condicionado, as casas do Brasil já sabiam se defender do calor. São os <b>elementos tradicionais de adaptação tropical</b>:</p><ul class="sm">${Object.values(ARQ).map(a=>`<li><b>${a.n}:</b> ${a.t.split('.').slice(0,1).join('.')}.</li>`).join('')}</ul><p class="sm dim">No computador de casa, aba Arquitetura, cada reforma soma pontos de conforto e muda a casa vista de fora.</p>`]};
// placa de conforto na Gestão
{const gv0=GT.visao;GT.visao=function(){return gv0()+`<h3>Conforto da casa</h3>${htmlConforto()}`}}

/* ===== arrumar a casa: pegar e pôr móveis ===== */
{const ac0=aplicarCasa;aplicarCasa=function(){const sc=SCN.casa;for(const o of sc.todos){const p=G&&G.casaPos&&G.casaPos[o.m];if(p){o.x=p[0];o.y=p[1]}}ac0()}}
function tileFrente(){const fx=Math.floor(G.px+DIRV[G.dir][0]*.9),fy=Math.floor(G.py-.3+DIRV[G.dir][1]*.9);return [fx,fy]}
function posColocar(o){const [fx,fy]=tileFrente(),w=o.w||1,h=o.h||1,d=G.dir;if(d==='up')return [fx-Math.floor((w-1)/2),fy-h+1];if(d==='down')return [fx-Math.floor((w-1)/2),fy];if(d==='left')return [fx-w+1,fy-Math.floor((h-1)/2)];return [fx,fy-Math.floor((h-1)/2)]}
function movelEm(x,y){return SCN.casa.objs.find(o=>o.k==='movel'&&x>=o.x&&x<o.x+o.w&&y>=o.y&&y<o.y+o.h)}
function cabeMovel(o,x,y){const sc=SCN.casa,W=sc.W;if(x<1||y<1||x+o.w>W-1||y+o.h>sc.H-1)return false;const com=PRECISA_COMODO[o.item||o.m];
 for(let yy=y;yy<y+o.h;yy++)for(let xx=x;xx<x+o.w;xx++){const c=sc.t[yy*W+xx];if(c!=='F'&&c!=='Q')return false;if(com==='comodo_cozinha'&&c!=='Q')return false;if(com==='comodo_escritorio'&&xx<18)return false;if(!com&&!o.chao&&c==='Q'&&!['cozinha','geladeira','fogaogas','liquidificador','fornobarro'].includes(o.m)){}
  if(o.chao)continue;if(sc.objs.some(p=>p!==o&&p.k==='movel'&&!p.chao&&xx>=p.x&&xx<p.x+p.w&&yy>=p.y&&yy<p.y+p.h))return false;
  if(Math.floor(G.px)===xx&&Math.floor(G.py-.3)===yy)return false}
 if(o.m==='quadro')return y<=1;return true}
{const r0=rotulo;rotulo=function(o){if(G&&G.arrumando&&scene&&scene.nome==='casa'){if(G.carregando){const [x,y]=posColocar(G.carregando);return cabeMovel(G.carregando,x,y)?`Colocar ${ITEM[G.carregando.item||G.carregando.m]?ITEM[G.carregando.item||G.carregando.m].n:G.carregando.m} aqui`:'Não cabe aqui'}const [x,y]=tileFrente();const m=movelEm(x,y)||(o&&o.k==='movel'?o:null);if(m&&m.m==='mesa')return 'Terminar de arrumar (computador)';if(m)return `Pegar: ${ITEM[m.item||m.m]?ITEM[m.item||m.m].n:m.m}`;if(o&&o.k==='movel'&&o.m==='mesa')return 'Terminar de arrumar (computador)'}return o?r0(o):''}}
{const a0=agir;agir=function(){if(!(G&&G.arrumando&&scene&&scene.nome==='casa'))return a0();const sc=SCN.casa,[x,y]=tileFrente();
 if(G.carregando){const o=G.carregando;const [x,y]=posColocar(o);if(!cabeMovel(o,x,y)){toast('Não cabe aqui: precisa de chão livre do cômodo certo.');sfx('erro');return}o.x=x;o.y=y;G.casaPos[o.m]=[x,y];G.carregando=null;sc.objs.push(o);sc.recalc();sfx('pop');burst(G.px*TS,G.py*TS-10,6,['#F2C230'],{up:20});return}
 const m=movelEm(x,y)||(alvoAtual&&alvoAtual.k==='movel'?alvoAtual:null);if(m&&m.m==='mesa'){G.arrumando=false;toast('Casa arrumada!');sfx('compra');return}
 if(m){if(m.m==='cama'||m.m==='estante'){/* pode mover */}G.carregando=m;sc.objs=sc.objs.filter(o=>o!==m);sc.recalc();sfx('pop');toast(`Pegou: ${ITEM[m.item||m.m]?ITEM[m.item||m.m].n:m.m}. Aperte A onde quiser colocar.`,3000);return}
 return a0()}}
{const dp0=drawPlayer;drawPlayer=function(c,t){dp0(c,t);if(!G||!G.carregando||!scene||scene.nome!=='casa')return;const o=G.carregando,x=pxR(G.px*TS),y=pxR(G.py*TS),d=MOV[o.m]||{w:1,h:1};c.save();c.globalAlpha=.9;const sc=Math.min(1,20/(d.w*16));c.translate(x-Math.round(d.w*16*sc/2),y-30-Math.round(d.h*16*sc)+Math.round(Math.sin(t*4)*1.5));c.scale(sc,sc);drawMovelRaw(c,o.m,0,0);c.restore();
 const [fx,fy]=posColocar(o);c.fillStyle=cabeMovel(o,fx,fy)?'rgba(80,200,80,.35)':'rgba(220,60,40,.35)';c.fillRect(fx*TS,fy*TS,o.w*TS,o.h*TS)}}
// sair de casa com móvel na mão devolve ele ao lugar
{const ec0=entrarCena;entrarCena=function(n,x,y){if(G&&G.carregando&&n!=='casa'){const o=G.carregando;SCN.casa.objs.push(o);G.carregando=null;SCN.casa.recalc();G.arrumando=false}return ec0(n,x,y)}}
addEventListener('keydown',e=>{if(e.key==='Escape'&&G&&G.arrumando&&!G.carregando&&document.getElementById('sheet').hidden){G.arrumando=false;toast('Modo arrumar desligado.')}});
