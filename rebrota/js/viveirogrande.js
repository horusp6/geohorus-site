"use strict";
/* ---------- o viveiro grande e a equipe (versão 1.16.0) ----------
   Pedido do Paulo (27/12/2026): crescer bastante a área, ter mais mudas e contratar mais ajudantes.
   1) A gleba dos fundos (cena `viveirao`, 60×36): passa-se por uma porteira na ponta esquerda do caminho de baixo do
      terreno novo, depois da 2ª etapa dele. Quatro partes, compradas na ordem que o jogador quiser (VG.partes):
      estufas, pátio de sol, pomar de vasos e central de expedição.
      Os espaços usam o sistema de lotes de sempre: VG_SLOTS → G.slots[a][G.vg.base[a]+k], com `vg:1` no espaço.
      Estufa: o que cresce nela cresce 15% mais rápido (VG.estufa). Central: +150 mudas por noite no mercado e contratos grandes.
   2) Equipe: três funções novas (semeador, vendedor, cuidador das clareiras) e mais de uma pessoa por função
      (G.equipeN[k]). Um regador e um viveirista dão conta do viveiro e do terreno; a gleba dos fundos precisa do segundo.
      Quem trabalha aparece trabalhando no viveiro, no terreno e na gleba (TURMA). Funcionário não dá experiência:
      o que ele faz não conta como feito pelo jogador (menos a entrega de pedido, que é a mesma de sempre). */

/* ===== a área ===== */
const VG={W:60,H:36,estufa:.15,partes:{
 estufa:{n:'Estufas',c:15000,nv:10,dia:15,t:`Duas estufas de vidro com 4 canteiros e 16 bancadas. Dentro delas as mudas crescem <b>15% mais rápido</b>.`,xy:[31,14]},
 patio:{n:'Pátio de sol',c:18000,nv:11,dia:18,t:'Um terreiro aberto com 30 espaços de pleno sol, para rustificar milhares de mudas de uma vez.',xy:[31,20]},
 pomar:{n:'Pomar de vasos',c:24000,nv:13,dia:22,t:'Lugar para 20 espaços de mudas grandes em saco e 8 de árvores em vaso.',xy:[28,14]},
 central:{n:'Central de expedição',c:30000,nv:15,dia:20,t:'Barracão e caminhão próprios. O mercado passa a comprar <b>mais 150 mudas por noite</b> e aparecem <b>contratos grandes</b>, de 600 a 1.500 mudas, para restaurar fazendas inteiras.',xy:[28,20]}}};
const VG_SLOTS=[];// {a,k,x,y,w,h,p}
{const n={};const poe=(a,p,x,y,w,h)=>{n[a]=n[a]||0;VG_SLOTS.push({a,k:n[a]++,x,y,w,h,p})};
 for(const x0 of [33,46])for(const y of [4,6,8,10,12])for(const x of [x0+1,x0+6])poe(y===4?'canteiro':'bancada','estufa',x,y,4,1);
 for(const y of [22,24,26,28,30])for(const x of [33,37,41,45,49,53])poe('sol','patio',x,y,3,1);
 for(const y of [4,6,8,10,12])for(const x of [2,6,10,14])poe('grande','pomar',x,y,3,1);
 for(const y of [4,7,10,12.0])for(const x of [19,23])poe('arvore','pomar',x,y===12?13:y,3,2)}
const VG_AREAS=['canteiro','bancada','sol','grande','arvore'],vgIdx=s=>G.vg.base[s.a]+s.k,vgTem=p=>!!(G&&G.vg&&G.vg.p[p]);
function buildViveirao(){const W=VG.W,H=VG.H,sc=novaCena('viveirao',W,H,'g'),t=sc.t,ret=(x0,y0,x1,y1,c)=>{for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++)t[y*W+x]=c};
 for(const x0 of [33,46])ret(x0,3,x0+10,13,'S');ret(32,21,56,31,'D');ret(2,3,26,14,'Z');
 ret(6,17,W-1,18,'p');ret(5,20,13,21,'w');ret(6,22,12,22,'w');ret(6,19,11,19,'w');ret(29,2,30,33,'p');ret(44,14,45,16,'p');ret(38,14,39,16,'p');ret(51,14,52,16,'p');ret(12,15,13,16,'p');ret(44,19,45,20,'p');ret(5,30,28,31,'p');ret(9,29,10,30,'p');
 VG_SLOTS.forEach((s,tk)=>sc.objs.push({k:'slot',a:s.a,i:s.k,tk,x:s.x,y:s.y,w:s.w,h:s.h,act:1,vg:s.p}));
 for(const p in VG.partes){const [x,y]=VG.partes[p].xy;sc.objs.push({k:'placaVG',p,x,y,w:1,h:1,act:1,dyn:1,solid:false})}
 sc.objs.push({k:'casaeq',x:20,y:22,w:5,h:3,act:1},{k:'barracao16',x:7,y:26,w:6,h:3,act:1},{k:'caminhao16',x:18,y:28,w:6,h:2,act:1},{k:'torneira',x:31,y:16,w:1,h:1,act:1},{k:'torneira',x:28,y:16,w:1,h:1,act:1});
 sc.labels=[['TERRENO NOVO ►',W-6,16.6]];
 sc.recalc=()=>{sc.solid.fill(0);sc.t.forEach((c,i)=>{if(c==='T'||c==='w')sc.solid[i]=1});for(const o of sc.objs){if(o.solid===false||((o.k==='barracao16'||o.k==='caminhao16')&&!vgTem('central')))continue;solidRect(sc,o)}};
 sc.saidas=[{teste:(x,y)=>x>W-.55&&y>16.4&&y<19.6,ir:()=>{entrarCena('terreno',1.4,23.6);G.dir='right'}}];return sc}
SCN.viveirao=buildViveirao();NOME_CENA.viveirao='Viveiro grande';
MAPA_POS.viveirao=[88,74];RG_TRI.push(['terreno','viveirao']);RG_NOME.viveirao='VIV. GRANDE';
RG_ICO.viveirao=(c,x,y)=>{R(c,'#6AA84A',x,y,32,24);R(c,'#B85A3A',x,y+11,32,3);for(const a of [3,17]){R(c,'#D6F0F6',x+a,y+2,12,8);for(let i=0;i<4;i++)R(c,'#FFFFFF',x+a+i*4-(i===3?1:0),y+2,1,8);R(c,'#3E8A44',x+a+2,y+6,8,1)}for(let i=0;i<3;i++){R(c,'#5A3A22',x+17,y+16+i*3,13,2);R(c,'#4E9A3C',x+18,y+15+i*3,11,1)}R(c,'#C8503A',x+3,y+16,10,4);R(c,'#F0E8D8',x+4,y+20,8,3)};
// atalhos no mapa para os lugares que você já achou a pé
const ATALHO16={praia:[39.5,1.6,'down'],mangue:[1.6,21.6,'right'],riacho:[1.6,21.6,'right'],terreno:[42.6,9.6,'left'],viveirao:[58.4,18,'left']};
const atalhoTem=z=>z==='terreno'?!!(G.terreno&&G.terreno.achou):z==='viveirao'?!!(G.vg&&G.vg.achou):!!(G.etapas&&G.etapas[z]!=null);
{const p0=podeViajar;podeViajar=function(z){if(!ATALHO16[z])return p0(z);if(z===scene.nome)return{ok:false,motivo:'Você está aqui.'};if(!atalhoTem(z))return{ok:false,motivo:'Ache esse lugar a pé primeiro.'};if(CENAS_DENTRO.has(scene.nome))return{ok:false,motivo:'Saia para viajar.'};const q=p0('viveiro');return scene.nome==='viveiro'?{ok:true,en:3}:q}}
{const v0=viajar;viajar=function(z){const D=ATALHO16[z];if(!D)return v0(z);const p=podeViajar(z);if(!p.ok)return toast(p.motivo);if(!cansa(p.en))return;cancelAnimationFrame(mapaRaf);fecharSheet();if(ZONAS[z]||ETAPAS[z])irZona(z,D[0],D[1],D[2]);else{entrarCena(z,D[0],D[1]);G.dir=D[2];passaTempo(15)}toast(`Chegou: ${nomeCena(z)}.`)}}
{const a0=abrirMapa;abrirMapa=function(...a){a0(...a);const g=mapaTab==='regiao'&&document.querySelector('#sheet:not([hidden]) .bb .grid'),L=Object.keys(ATALHO16).filter(atalhoTem);if(!g||!L.length)return;
 g.insertAdjacentHTML('beforebegin',`<div class="card"><h3>Lugares que você já achou</h3><div class="row">${L.map(z=>`<button data-fn="ir" data-z="${z}" ${podeViajar(z).ok?'':'disabled'}>${nomeCena(z)}</button>`).join('')}</div><p class="sm dim">Cada viagem gasta 3 de energia.</p></div>`)}}
if(typeof BORDA_RETA!=='undefined')BORDA_RETA.add('viveirao');
if(typeof AMB!=='undefined'&&AMB.viveiro)AMB.viveirao=AMB.viveiro;if(typeof FAIXAS!=='undefined'&&FAIXAS.viveiro)FAIXAS.viveirao=FAIXAS.viveiro;
{const g0=garantirExtra;garantirExtra=function(){g0();G.vg=G.vg||{achou:0,p:{}};G.equipeN=G.equipeN||{};G.vend=Object.assign({guarda:50},G.vend||{});
 if(!G.vg.base){G.vg.base={};for(const a of VG_AREAS)G.vg.base[a]=G.slots[a].length}
 for(const s of VG_SLOTS){const i=vgIdx(s);while(G.slots[s.a].length<=i)G.slots[s.a].push({lote:null,agua:0,formiga:false,on:false});G.slots[s.a][i].vg=1}
 const sc=SCN.viveirao;for(const o of sc.objs)if(o.k==='slot')o.i=vgIdx(VG_SLOTS[o.tk]);sc.recalc();if(G.vg.achou)abrirPorteira()}}
{const st0=slotTravado;slotTravado=function(o){return o&&o.vg?!vgTem(o.vg):st0(o)}}
{const as0=agirSlot;agirSlot=function(o){return o&&o.vg&&!vgTem(o.vg)?abrirParteVG(o.vg):as0(o)}}
{const cf0=custoFixo;custoFixo=function(){let c=cf0();if(!G||!G.vg)return c;for(const p in VG.partes)if(G.vg.p[p])c+=VG.partes[p].dia;for(const k in G.equipe)if(G.equipe[k]&&EQUIPE[k])c+=EQUIPE[k].c*(eqN(k)-1);return c}}
function abrirParteVG(p){const E=VG.partes[p];if(vgTem(p))return toast(`${E.n}: já é sua. Toque nos espaços tracejados para montar.`,3200);const lock=G.nivel<E.nv;
 sheet(E.n,`<p>${E.t}</p><p class="sm">Obra e terreno: <b>${brl(E.c)}</b>. Manutenção: <b>${brl(E.dia)} por dia</b>.</p>${lock?`<p class="aviso">Abre no nível ${E.nv}.</p>`:''}${p==='central'?'':'<p class="sm dim">Dois espaços já vêm montados. Os outros você monta quando quiser, tocando no espaço tracejado.</p>'}<p class="sm dim">As quatro partes são independentes: comece pela que fizer mais falta.</p>`,
  [{t:`Comprar · ${brl(E.c)}`,cls:'y',dis:lock||G.din<E.c,f:()=>{gastar(E.c);G.vg.p[p]=G.dia+1;let n=0;for(const s of VG_SLOTS)if(s.p===p&&n<2){const sl=G.slots[s.a][vgIdx(s)];if(!sl.on){sl.on=true;n++}}
   log(`Viveiro grande: ${E.n}.`,'good');sfx('compra');ganhaXP(60);mudaRep(2,'viveiro ampliado');SCN.viveirao.recalc();buildBg();fecharSheet();toast(`${E.n}: pronto para usar!`,3600)}}])}

/* a porteira, na ponta do caminho de baixo do terreno */
function abrirPorteira(){const sc=SCN.terreno,W=sc.W;for(const y of [22,23]){sc.t[y*W]='p';sc.solid[y*W]=0}for(let x=1;x<5;x++)if('gd'.includes(sc.t[22*W+x]))sc.t[22*W+x]='p'}
const porteiraPode=()=>G.terreno&&G.terreno.etapa>=2;
SCN.terreno.saidas.unshift({teste:(x,y)=>!!(G.vg&&G.vg.achou)&&x<.45&&y>21.6&&y<24.2,ir:()=>{entrarCena('viveirao',VG.W-1.4,18);G.dir='left'}});
OBJ_DIN.push(()=>scene&&scene.nome==='terreno'&&G&&G.vg?[{k:'porteira16',x:0,y:22,w:1,h:2,act:1,solid:false}]:[]);
if(typeof SEM_SOMBRA!=='undefined')SEM_SOMBRA.add('porteira16');
DESENHO_OBJ.porteira16=(c,o)=>{const X=o.x*TS,Y=o.y*TS,ab=G.vg.achou;R(c,'#5A3414',X+1,Y-4,3,34);R(c,'#8A5A2A',X+1,Y-4,2,34);if(!ab){for(const y of [2,10,18,26])R(c,'#9A6A3A',X+4,Y+y,10,3);R(c,'#5A3414',X+13,Y-2,2,32)}else{R(c,'#9A6A3A',X+4,Y-2,11,2);R(c,'#9A6A3A',X+4,Y+3,11,2)}};
ROTULO_OBJ.porteira16=()=>G.vg.achou?'Porteira do viveiro grande (◄)':'Porteira fechada';
ACAO_OBJ.porteira16=()=>{if(G.vg.achou)return toast('O viveiro grande fica à esquerda, passando a porteira.');
 if(!porteiraPode())return abrirInfo('Porteira fechada','<p>Do outro lado tem uma gleba enorme. Dá para arrendar, mas só quando o terreno novo estiver funcionando.</p><p class="sm dim">Compre a etapa 2 do terreno novo (pleno sol grande).</p>');
 G.vg.achou=1;abrirPorteira();buildBg();sfx('nivel');ganhaXP(30);sheet('A gleba dos fundos',`<p>A porteira range e abre. São quase três campos de futebol de chão limpo, do lado do viveiro.</p><p>Dá para montar ali <b>quatro partes</b>, na ordem que você quiser: estufas, pátio de sol, pomar de vasos e uma central de expedição com caminhão.</p><p class="sm dim">Área grande pede mais gente. Veja a casa da equipe, lá dentro.</p>`,[{t:'Vamos ver!',cls:'y',f:()=>fecharSheet()}])};

/* ===== desenho ===== */
{const dpa=drawPradArea;drawPradArea=function(c,t){dpa(c,t);if(!scene||scene.nome!=='viveirao'||!G||!G.vg)return;
 const mato=(x0,y0,x1,y1,sem)=>{R(c,'rgba(122,186,84,.62)',x0*TS,y0*TS,(x1-x0+1)*TS,(y1-y0+1)*TS);for(let k=0;k<90;k++){const h=H(k*7+sem,k*3+sem),x=x0*TS+h%((x1-x0+1)*TS),y=y0*TS+(h>>>6)%((y1-y0+1)*TS),v=Math.sin(t*1.6+x*.05)*.8;R(c,k%4?'#5A8A3A':'#7AAE4A',x+Math.round(v),y,1,3+h%3)}
  for(let x=x0;x<=x1;x+=2){for(const y of [y0,y1+1]){R(c,'#7A4A22',x*TS+7,y*TS-9,2,10)}}R(c,'#A8A8A0',x0*TS+7,y0*TS-6,(x1-x0)*TS,1);R(c,'#A8A8A0',x0*TS+7,(y1+1)*TS-6,(x1-x0)*TS,1)};
 if(!vgTem('estufa')){mato(33,3,43,13,1);mato(46,3,56,13,2)}else for(const x0 of [33,46]){R(c,'#B8B0A0',x0*TS-3,14*TS-4,11*TS+6,5);R(c,'#8A8478',x0*TS-3,14*TS,11*TS+6,1);R(c,'#B8B0A0',x0*TS-3,3*TS-4,4,11*TS+4);R(c,'#B8B0A0',(x0+11)*TS-1,3*TS-4,4,11*TS+4);const q=x0===33?38:51;R(c,'#E8DCC0',q*TS,14*TS-4,2*TS,5)}
 if(!vgTem('patio'))mato(32,21,56,31,3);if(!vgTem('pomar'))mato(2,3,26,14,4);if(!vgTem('central'))mato(3,24,16,28,5)}}
// o vidro da estufa fica por cima de tudo; fica quase invisível quando você está dentro
let vgVidro=0;
{const dp0=drawParticulas;drawParticulas=function(c,...r){if(scene&&scene.nome==='viveirao'&&vgTem('estufa')){const t=agora();for(const x0 of [33,46]){const den=G.px>x0-.3&&G.px<x0+11.3&&G.py>2.6&&G.py<14.6,a=den?.10:.30,X=x0*TS-2,Y=2*TS,W=11*TS+4,Hh=11*TS+10;
  c.fillStyle=`rgba(214,240,246,${a*.62})`;c.fillRect(X,Y,W,Hh);c.fillStyle=`rgba(255,255,255,${a*1.5})`;for(let k=0;k<=5;k++)c.fillRect(X+Math.round(k*(W-2)/5),Y,2,Hh);for(let k=0;k<=3;k++)c.fillRect(X,Y+Math.round(k*(Hh-2)/3),W,k===0||k===3?2:1);
  c.fillStyle=`rgba(255,255,255,${a*.9})`;const b=((t*9+x0*7)%(W+60))-30;for(let k=0;k<14;k++){const x=X+b-k*2,y=Y+k*4+6;if(x>X&&x<X+W-6)c.fillRect(Math.round(x),y,5,4)}}}
 return dp0(c,...r)}}
DESENHO_OBJ.placaVG=(c,o)=>{const X=o.x*TS,Y=o.y*TS,ok=vgTem(o.p);comContorno(c,X+8,Y+15,cc=>{R(cc,'#5A3414',X+7,Y-2,2,17);R(cc,ok?'#3E8A44':'#B8742E',X+1,Y-9,14,9);R(cc,'#FFF4D6',X+3,Y-7,10,1);R(cc,'#FFF4D6',X+3,Y-4,7,1);if(!ok)R(cc,'#D8402A',X+11,Y-5,3,3)},'#2A1A0C')};
ROTULO_OBJ.placaVG=o=>vgTem(o.p)?VG.partes[o.p].n:`À venda: ${VG.partes[o.p].n.toLowerCase()} · ${brl(VG.partes[o.p].c)}`;ACAO_OBJ.placaVG=o=>abrirParteVG(o.p);
const pecaVG=(c,id,o,reserva)=>{if(!pxfObj(c,'avulsos',id,(o.x+o.w/2)*TS,(o.y+o.h)*TS))reserva()};
DESENHO_OBJ.barracao16=(c,o)=>{if(!vgTem('central'))return;pecaVG(c,'barracao',o,()=>{R(c,'#B0503A',o.x*TS,o.y*TS-40,o.w*TS,60);R(c,'#F0E8D8',o.x*TS+4,o.y*TS+20,o.w*TS-8,60)})};
ROTULO_OBJ.barracao16=()=>vgTem('central')?'Barracão da expedição':'Espaço da central de expedição';ACAO_OBJ.barracao16=()=>vgTem('central')?abrirExped():abrirParteVG('central');
DESENHO_OBJ.caminhao16=(c,o,t)=>{if(!vgTem('central')||caminhaoFora())return;const v=(G.caixaV||[]).length&&G.hora>17*60?Math.floor(t*12)%2*.5:0;c.save();c.translate(0,v);pecaVG(c,'caminhao',o,()=>{R(c,'#3E8A44',o.x*TS,o.y*TS-10,o.w*TS,34)});c.restore()};
const caminhaoFora=()=>G.hora<8*60&&G.vendasNoite!=null;// de manhã cedo ele ainda está voltando da entrega
ROTULO_OBJ.caminhao16=()=>!vgTem('central')?'Vaga do caminhão':caminhaoFora()?'O caminhão volta às 8h':`Caminhão: caixa de vendas (${(G.caixaV||[]).length} itens)`;ACAO_OBJ.caminhao16=()=>!vgTem('central')?abrirParteVG('central'):caminhaoFora()?toast('O caminhão saiu para entregar as vendas da noite. Volta às 8h.'):abrirCaixaVendas();
DESENHO_OBJ.casaeq=(c,o)=>pecaVG(c,'casaequipe',o,()=>{R(c,'#B0503A',o.x*TS,o.y*TS-30,o.w*TS,40);R(c,'#4E9A3C',o.x*TS+4,o.y*TS+10,o.w*TS-8,38)});
ROTULO_OBJ.casaeq=()=>'Casa da equipe';ACAO_OBJ.casaeq=()=>abrirEquipe();

/* ===== equipe ===== */
Object.assign(EQUIPE,{
 semeador:{n:'Semeador',c:70,nv:6,max:2,t:'Toda noite limpa os frutos do galpão, quebra a dormência e semeia até 6 espaços livres. Também junta as sobras da mesma espécie. Começa pelo que falta nos pedidos. Não mexe nas sementes da câmara fria.'},
 vendedor:{n:'Vendedor',c:80,nv:7,max:1,t:'No fim do dia entrega os pedidos que já dá para entregar e enche a caixa de vendas com as mudas prontas, até o que o mercado compra. Muda com mais de 14 dias de pronta sai primeiro.'},
 sanidade:{n:'Cuidador das pragas',c:65,nv:7,max:2,t:'Todo dia olha as mudas e trata até 6 espaços com praga, doença ou mato, sempre com controle natural. O produto sai por R$ 15,00 cada vez.'},
 zelador:{n:'Cuidador das clareiras',c:50,nv:5,max:2,t:'Todo dia vai a duas clareiras que você plantou, rega as mudas e tira o capim em volta.'}});
Object.assign(EQUIPE.rega,{max:2,mais:'O segundo cuida do viveiro grande.'});Object.assign(EQUIPE.viveirista,{max:2,mais:'O segundo cuida do viveiro grande.'});Object.assign(EQUIPE.coletor,{max:3,mais:'Cada um a mais traz outra espécie, também das regiões que você já conhece.'});
const eqN=k=>G&&G.equipe&&G.equipe[k]?Math.max(1,(G.equipeN&&G.equipeN[k])||1):0;
eqCobre=function(k,s){return !s.vg||eqN(k)>1};
mudaEquipe=function(k){const [id,op]=k.split(':'),E=EQUIPE[id];if(!E)return;const n=eqN(id),mx=E.max||1;if(op==='menos'){if(!n)return;if(n===1){G.equipe[id]=false;G.equipeN[id]=0}else G.equipeN[id]=n-1;log(`Dispensou: ${E.n}.`)}
 else if(op==='mais'||!n){if(n>=mx||(E.nv&&G.nivel<E.nv))return;G.equipe[id]=true;G.equipeN[id]=n+1;log(`Contratou: ${E.n}${n?` (${n+1})`:''}.`);sfx('compra');turmaZera()}
 else{G.equipe[id]=false;G.equipeN[id]=0;log(`Dispensou: ${E.n}.`)}};
GT.equipe=()=>{const tot=Object.keys(EQUIPE).reduce((a,k)=>a+EQUIPE[k].c*eqN(k),0),np=Object.keys(EQUIPE).reduce((a,k)=>a+eqN(k),0);
 return `<p class="sm">${np?`Sua equipe: <b>${np} ${np===1?'pessoa':'pessoas'}</b>, <b>${brl(tot)} por dia</b>.`:'Você faz tudo sozinho. Quando o serviço apertar, contrate.'} <span class="dim">O trabalho da equipe não dá experiência a você.</span></p>
 <div class="grid">${Object.entries(EQUIPE).map(([k,e])=>{const n=eqN(k),mx=e.max||1,lock=e.nv&&G.nivel<e.nv;return `<div class="card"><h3>${e.n}${n?` <span class="tag g">${mx>1?'×'+n:'contratado'}</span>`:''}</h3><p class="sm">${e.t}${mx>1&&e.mais?` ${e.mais}`:''}</p><div><b class="px">${brl(e.c)}</b>/dia${mx>1?' cada':''}</div><div class="row">${n?`<button class="r" data-eq="${k}:menos">Dispensar</button>`:''}${n<mx?`<button class="y" data-eq="${k}:mais" ${lock?'disabled':''}>${lock?`Nível ${e.nv}`:n?'Contratar mais um':'Contratar'}</button>`:''}</div>
  ${k==='vendedor'&&n?`<div class="row sm"><span>Guardar de cada espécie:</span>${[0,50,150].map(v=>`<button class="${G.vend.guarda===v?'y':''}" data-eqop="guarda:${v}">${v?v+' mudas':'nada'}</button>`).join('')}</div>`:''}</div>`}).join('')}</div>`};
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-eqop]');if(!b||!G)return;const [k,v]=b.dataset.eqop.split(':');G.vend[k]=+v;b.parentElement.querySelectorAll('[data-eqop]').forEach(x=>x.classList.toggle('y',x===b))});
function abrirEquipe(){gTab='equipe';abrirGestao()}

/* --- o que a equipe faz à noite --- */
const faltaPed=()=>{const f={};for(const p of G.pedidos||[])if(p.itens)for(const i of p.itens)f[i.sp]=(f[i.sp]||0)+i.qtd;return f};
// junta lotes iguais: sobras pequenas não ocupam espaço (matrizes e viabilidade viram a média; nada se perde)
function juntaLotes(L,cap){const por={};for(const l of L){const k=l.sp+'|'+l.fase+'|'+(l.trat||'')+'|'+(l.adubo>0?1:0)+'|'+Math.floor((l.prog||0)*4),a=(por[k]=por[k]||[]).find(o=>o.qtd+l.qtd<=cap);if(!a){por[k].push(l);continue}
  const q=a.qtd+l.qtd,m=p=>((a[p]||0)*a.qtd+(l[p]||0)*l.qtd)/q;a.viab=m('viab');a.matrizes=Math.floor(m('matrizes'));a.idade=Math.round(m('idade'));a.prog=m('prog');a.rust=Math.min(a.rust||0,l.rust||0);a.qtd=q;l.qtd=0;remover(l)}}
function noiteSemeador(msgs){const N=eqN('semeador');if(!N)return;let esp=0,limpos=0;
 for(const l of G.lotes.filter(l=>l.fase==='frutos').slice(0,4*N)){const [m,f]=Object.entries(SP[l.sp].benef).sort((a,b)=>b[1]-a[1])[0]||['debulha',1];l.viab*=Math.min(1,f);l.qtd=Math.max(1,Math.round(l.qtd*.88));l.fase='sementes';l.inicio=G.dia;limpos++}
 juntaLotes(G.lotes.filter(l=>l.fase==='sementes'&&l.local==='galpao'&&!l.cod),1e9);
 const falta=faltaPed(),emProd={};for(const l of G.lotes)if(['germinando','plantulas','crescendo','formada','rustificando','pronta'].includes(l.fase))emProd[l.sp]=(emProd[l.sp]||0)+l.qtd;
 const feitos={},nb=G.slots.bancada.filter(s=>s.on).length;
 // plântula precisa de bancada depois: não semeia no canteiro mais do que as bancadas conseguem receber
 let plant=G.lotes.reduce((a,l)=>a+(l.fase==='plantulas'?l.qtd:l.fase==='germinando'&&l.modo==='sementeira'?l.qtd*l.germF:0),0)/CAP.bancada;
 for(let q=0;q<6*N;q++){if(G.din<150)break;const cant=plant<nb*.35&&G.slots.canteiro.find(s=>s.on&&s.lote==null),banc=G.slots.bancada.filter(s=>s.on&&s.lote==null);
  const c=G.lotes.filter(l=>l.fase==='sementes'&&l.local!=='camara'&&l.qtd>0&&l.viab>.2&&((falta[l.sp]||0)>0||(emProd[l.sp]||0)<nb*CAP.bancada*.3)&&(SP[l.sp].semeio==='sementeira'?cant:SP[l.sp].semeio==='direta'?banc.length:cant||banc.length));if(!c.length)break;
  const nota=l=>(l.qtd*l.viab<40?-4:0)+((falta[l.sp]||0)>(emProd[l.sp]||0)?6:0)+(SP[l.sp].comp==='recalcitrante'?2:0)-(feitos[l.sp]||0)*2.5-Math.min(6,(emProd[l.sp]||0)/300);
  const l=c.sort((a,b)=>nota(b)-nota(a)||a.inicio-b.inicio)[0],d=SP[l.sp],a=d.semeio==='direta'||!cant?'bancada':'canteiro',s=a==='canteiro'?cant:banc[0];
  if(a==='bancada'&&banc.length<=Math.ceil(plant*.6))break;// deixa bancada livre para a repicagem
  const n=Math.min(l.qtd,CAP[a]),nl=split(l,n);gastar(a==='bancada'?n*.3:10);s.lote=nl.id;s.agua=Math.max(s.agua,70);
  let dF=nl.trat?nl.dormF:1,dT=nl.trat?nl.dormT:1;if(d.dorm&&!nl.trat){const [t,b]=Object.entries(d.dorm).sort((x,y)=>y[1]-x[1])[0];nl.trat=t;nl.dormF=dF=b*.9;nl.dormT=1}
  const g=gDias(nl.sp);nl.germF=Math.min(.95,nl.viab*d.gb*dF*rnd(.8,1));nl.germEm=G.dia+Math.max(1,Math.round(rnd(g[0],g[1]+.99)*dT));nl.fase='germinando';nl.modo=a==='canteiro'?'sementeira':'direta';nl.inicio=G.dia;if(a==='canteiro')plant+=n*nl.germF/CAP.bancada;
  feitos[l.sp]=(feitos[l.sp]||0)+1;emProd[l.sp]=(emProd[l.sp]||0)+n;esp++}
 if(esp)msgs.push(`O semeador semeou ${esp} ${esp===1?'espaço':'espaços'}: ${Object.keys(feitos).map(s=>SP[s].nome).slice(0,4).join(', ')}${Object.keys(feitos).length>4?'…':''}.`);else if(limpos)msgs.push(`O semeador limpou ${limpos} ${limpos===1?'lote':'lotes'} de frutos.`)}
// o viveirista também junta sobras da mesma espécie que estão lado a lado (bancada e sol)
function noiteJunta(){if(!eqN('viveirista'))return;for(const [a,f] of [['bancada',['crescendo','formada']],['sol',['rustificando','pronta']]])juntaLotes(G.slots[a].filter(s=>s.lote!=null&&eqCobre('viveirista',s)).map(s=>lote(s.lote)).filter(l=>l&&f.includes(l.fase)),CAP[a])}
function noiteColetores(msgs){const n=eqN('coletor')-1;if(n<1||G.dia%3)return;const ja=new Set(G.lotes.filter(l=>l.fase==='frutos'&&l.inicio===G.dia).map(l=>l.sp)),ss=todas().filter(s=>emSafra(s)&&!ja.has(s)&&!SP[s].raro).sort(()=>Math.random()-.5).slice(0,n);
 for(const s of ss)addLote({sp:s,fase:'frutos',qtd:Math.round(SP[s].porM*6*.6),viab:rnd(.75,.92),matrizes:6});if(ss.length)msgs.push(`A turma de coleta trouxe também ${ss.map(s=>SP[s].nome).join(' e ')}.`)}
function noiteEstufa(){if(!vgTem('estufa'))return;for(const s of VG_SLOTS){if(s.p!=='estufa')continue;const sl=G.slots[s.a][vgIdx(s)],l=sl.lote!=null&&lote(sl.lote);if(l&&l.fase==='crescendo'&&sl.agua>=15)l.prog+=VG.estufa/cDias(l.sp)}}
function noiteZelador(msgs){const n=eqN('zelador')*2;if(!n||!G.arv)return;const ids=Object.keys(CLAR).filter(id=>!(G.clar[id]&&G.clar[id].ok)).map(id=>[id,clarInfo(id).L]).filter(([,L])=>L.length).map(([id,L])=>[id,L,L.reduce((a,x)=>a+(x.lp||0)+(x.rg<G.dia-1?.5:0),0)]).sort((a,b)=>b[2]-a[2]).slice(0,n);
 for(const [,L] of ids)for(const a of L){a.rg=G.dia;a.lp=0}if(ids.length)msgs.push(`O cuidador passou por ${ids.map(([id])=>`“${CLAR[id][1]}”`).join(' e ')}.`)}
{const n0=novoDiaExtra;novoDiaExtra=function(msgs){noiteZelador(msgs);const r=n0(msgs);if(G.vg){noiteEstufa();noiteJunta();noiteColetores(msgs);noiteSemeador(msgs)}return r}}
// o vendedor trabalha antes de o dia virar: a caixa que ele encheu já vende nesta noite
function tardeVendedor(){if(!eqN('vendedor'))return;for(const p of G.pedidos.slice()){if(p.flor)continue;let a=null;try{a=alocar(p)}catch(e){}if(a&&a.ok)entregar(p)}
 const res=faltaPed(),na=G.caixaV.reduce((a,e)=>{const l=e.tipo==='lote'&&lote(e.id);return a+(l&&(e.tam==='pronta'||e.tam==='mudinha')?l.qtd:0)},0);let vaga=balcaoMax()+G.balcao+balcaoExtra()-na;
 const L=G.lotes.filter(l=>l.fase==='pronta'&&l.local!=='caixa'),tot={};for(const l of L)tot[l.sp]=(tot[l.sp]||0)+l.qtd;let n=0;const s0=sfx,j0=juiceTexto;sfx=()=>{};juiceTexto=()=>{};
 try{for(const l of L.sort((a,b)=>b.idade-a.idade||tot[b.sp]-tot[a.sp])){if(vaga<=0)break;const livre=tot[l.sp]-Math.max(l.idade>=14?0:G.vend.guarda,res[l.sp]||0),k=Math.floor(Math.min(vaga,livre,l.qtd));if(k<=0)continue;tot[l.sp]-=k;vaga-=k;n+=k;porLoteNaCaixa(l.id,k)}}finally{sfx=s0;juiceTexto=j0}
 if(n)log(`O vendedor pôs ${fmt(n)} mudas na caixa de vendas.`)}
function tardeSanidade(){let n=eqN('sanidade')*6,f=0;if(!n)return;for(const a of VG_AREAS)for(const s of G.slots[a]){if(n<=0||G.din<100)break;if(!s.praga||s.lote==null)continue;n--;f++;gastar(15);if(Math.random()<.92){s.praga=null;s.protegido=6}else s.praga.sev=Math.max(1,s.praga.sev-1)}if(f)log(`O cuidador das pragas tratou ${f} ${f===1?'espaço':'espaços'}.`)}
{const d0=dormir;dormir=function(...a){if(G&&!G.fim){tardeVendedor();tardeSanidade()};return d0.apply(this,a)}}

/* --- central de expedição: mercado maior e contratos grandes --- */
{const b0=balcaoExtra;balcaoExtra=function(){return b0()+(vgTem('central')?150:0)}}
{const p0=pedidoNovo;pedidoNovo=function(){if(!vgTem('central')||G.pedidos.some(p=>p.grande)||Math.random()>.3)return p0();const q=ri(6,15)*100;
 return{cliente:pick(['Restauração da fazenda Boa Água','Corredor de mata entre duas reservas','Recuperação das margens da represa','Programa municipal de nascentes','Restauração de uma antiga área de mineração']),total:q,minEsp:ri(8,12),minP:pick([.4,.5]),preco:+(rnd(3.4,4.1)*precoMult()).toFixed(2),renasem:true,div:false,grande:1,vence:G.dia+ri(40,60)}}}

/* ===== a turma trabalhando à vista ===== */
const TURMA_LOOK={rega:[{pele:1,cabelo:0,corcab:0,camisa:4,baixo:1,chapeu:1},{pele:4,cabelo:2,corcab:0,camisa:2,baixo:0,chapeu:1}],viveirista:[{pele:3,cabelo:2,corcab:1,camisa:6,baixo:2,chapeu:0},{pele:2,cabelo:1,corcab:0,camisa:3,baixo:1,chapeu:1}],semeador:[{pele:4,cabelo:1,corcab:0,camisa:1,baixo:0,chapeu:1},{pele:0,cabelo:2,corcab:2,camisa:5,baixo:1,chapeu:1}],sanidade:[{pele:1,cabelo:1,corcab:1,camisa:2,baixo:1,chapeu:0},{pele:3,cabelo:0,corcab:0,camisa:6,baixo:0,chapeu:1}],vendedor:[{pele:2,cabelo:0,corcab:1,camisa:0,baixo:0,chapeu:0}]};
const TURMA_FERR={rega:'regador',viveirista:'tesoura',semeador:'cesto',vendedor:'cesto',sanidade:'tesoura'},TURMA_FALA={
 rega:['Aqui a água vai cedo, antes do sol esquentar.','Essa bancada seca primeiro que as outras.'],viveirista:['Muda boa tem raiz branca. Olhe por baixo do tubete.','Já levei as formadas para o sol.'],
 semeador:['Semente miúda vai rasinha, quase na superfície.','Casca dura eu lixo antes. Senão ela dorme o ano inteiro.','Deixei as da câmara fria quietas, viu?'],sanidade:['Olho sempre embaixo da folha. É lá que o pulgão se esconde.','Joaninha aqui é colega de trabalho.'],vendedor:['Separei as mais velhas para vender primeiro.','Pedido pronto, eu mesmo levo.']};
const TURMA_CENA={viveiro:{vaos:VAOS,meio:8.6,k:['semeador','sanidade','vendedor'],n:1,ini:[13.5,8.6]},terreno:{vaos:[12.5,34.5],meio:9.5,k:['rega','viveirista','semeador'],n:1,ini:[12.5,9.5]},viveirao:{vaos:[30,38.9,44.9,51.9,13,57.4],meio:18,k:['rega','viveirista','semeador','sanidade','vendedor'],n:2,ini:[26,25.6]}};
let TURMA={cena:'',l:[]};function turmaZera(){TURMA.cena=''}
function turmaDaCena(){const n=scene.nome,T=TURMA_CENA[n];if(!T)return[];if(TURMA.cena===n)return TURMA.l;TURMA={cena:n,l:[]};
 for(const k of T.k){const q=eqN(k);for(let i=0;i<q;i++){const seg=['rega','viveirista'].includes(k);if(seg&&(n==='viveirao')!==(i===1))continue;// o segundo fica no viveiro grande
  if(!seg&&n!=='viveirao'&&i>0)continue;if(n==='viveirao'&&!Object.keys(G.vg.p).length)continue;
  TURMA.l.push({k,x:T.ini[0]+TURMA.l.length*.8,y:T.ini[1],look:TURMA_LOOK[k][i%TURMA_LOOK[k].length],ferr:TURMA_FERR[k],fila:[],trab:0,nome:EQUIPE[k].n,falas:TURMA_FALA[k],vel:1.6+i*.2})}}return TURMA.l}
const turmaHora=()=>G.hora>=6.5*60&&G.hora<17.5*60;
OBJ_DIN.push(()=>scene&&G&&G.vg&&TURMA_CENA[scene.nome]&&turmaHora()?turmaDaCena().map(w=>({k:'func',f:w.k,tr:w,x:w.x-.45,y:w.y-.7,w:.9,h:.75,act:1,solid:false})):[]);
{const ug0=updateGente;updateGente=function(dt){ug0(dt);if(!G||!G.vg||!scene||!TURMA_CENA[scene.nome]||!turmaHora())return;const T=TURMA_CENA[scene.nome],L=turmaDaCena();
 for(const w of L){if(pertoJog(w)&&!w.trab){olhaJog(w);continue}
  if(w.trab>0){w.trab-=dt;if(w.trab<=0&&w.slot){const s=G.slots[w.slot.a][w.slot.i];if(w.k==='rega')s.agua=Math.max(s.agua,95);w.slot=null}continue}
  if(!w.slot){const ls=scene.objs.filter(o=>o.k==='slot'&&!slotTravado(o)&&G.slots[o.a][o.i].on&&!L.some(x=>x!==w&&x.slot===o)),st=o=>G.slots[o.a][o.i],lt=o=>st(o).lote!=null&&lote(st(o).lote);
   const pref=w.k==='rega'?ls.filter(o=>lt(o)&&st(o).agua<80):w.k==='semeador'?ls.filter(o=>['canteiro','bancada'].includes(o.a)):w.k==='vendedor'?ls.filter(o=>lt(o)&&lt(o).fase==='pronta'):ls.filter(o=>lt(o));
   const al=pick(pref.length?pref:ls);if(!al){w.mov=0;continue}w.slot=al;const tx=al.x+al.w/2,ty=al.y+al.h+.55,perto=(v,x)=>v.reduce((a,b)=>Math.abs(b-x)<Math.abs(a-x)?b:a),v1=perto(T.vaos,w.x),v2=perto(T.vaos,tx);
   const mesmo=Math.abs(w.y-ty)<.3&&v1===v2;w.fila=mesmo?[[tx,ty]]:v1===v2&&(w.y<T.meio)===(ty<T.meio)?[[v1,w.y],[v1,ty],[tx,ty]]:[[v1,w.y],[v1,T.meio],[v2,T.meio],[v2,ty],[tx,ty]]}
  if(anda(w,dt,w.vel)){w.dir='up';w.trab=w.tempo=w.k==='rega'?2.4:3;if(Math.random()<.2)w.emo={k:w.k==='rega'?'agua':'folha',ate:agora()+2}}}}}

SABER.equipe={cat:'casa',t:'Viveiro grande é trabalho de equipe',pags:[`<p>Um viveiro que produz muito divide o serviço: quem coleta sementes, quem semeia, quem repica, quem rega e quem vende. Cada etapa atrasada segura todas as outras.</p><p>No jogo é igual. Olhe onde as mudas estão paradas e contrate para aquele ponto.</p>`,`<p>Se faltam <b>sementes</b>, falta coletor. Se sobram sementes no galpão, falta semeador. Se os canteiros estão cheios de plântulas, faltam bancadas ou viveirista. Se o pleno sol está lotado de muda pronta, falta vender.</p>`]};
if(typeof AMANHA_EXTRA!=='undefined')AMANHA_EXTRA.push(()=>{if(!G.vg||G.vg.achou||!porteiraPode())return null;return{p:.6,k:'porteira',i:'◄',c:'#8A5A2A',t:'A porteira nos fundos do terreno novo já pode ser aberta.'}});
