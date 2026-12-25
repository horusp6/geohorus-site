/* Rebrota 1.8 (prompt 5) — o terreno novo: um portão velho escondido entre as árvores do canto sudoeste do viveiro leva a
   uma área grande, comprada em três etapas (sementeira e sombra; pleno sol; vasos e árvores), com um quintal
   reservado para a casa maior e o laguinho (prompt 6). Os espaços novos usam o mesmo sistema de lotes do viveiro. */

const TERRENO={W:44,H:26,etapas:[
 {n:'Sementeira e casa de sombra nova',c:6000,nv:5,dia:6,t:'A parte norte do terreno: 6 canteiros de sementeira e 12 bancadas de sombra. Dobra a produção de mudinhas.'},
 {n:'Pleno sol grande',c:9000,nv:7,dia:9,t:'A faixa do meio: 16 espaços de pleno sol para rustificar muito mais mudas ao mesmo tempo.'},
 {n:'Vasos e árvores',c:14000,nv:9,dia:12,t:'A parte sul: 10 espaços para mudas grandes e 6 para árvores em vaso. É o viveiro de uma empresa de restauração.'}]};
const TER_SLOTS=[];// {a,k,x,y,w,h,et}: o índice real é G.terreno.base[a]+k (depois dos espaços do viveiro e do planejador)
{let ci=0,bi=0,si=0,gi=0,ai=0;
 [[2,3],[2,5],[2,7],[7,3],[7,5],[7,7]].forEach(([x,y])=>TER_SLOTS.push({a:'canteiro',k:ci++,x,y,w:4,h:1,et:1}));
 for(const y of [3,5,7])for(const x of [14,19,24,29])TER_SLOTS.push({a:'bancada',k:bi++,x,y,w:4,h:1,et:1});
 for(const y of [11,13,15,17])for(const x of [16,20,24,28])TER_SLOTS.push({a:'sol',k:si++,x,y,w:3,h:1,et:2});
 for(const y of [19,21])for(const x of [16,20,24,28,32])TER_SLOTS.push({a:'grande',k:gi++,x,y,w:3,h:1,et:3});
 for(const x of [36,40])for(const y of [11,14,17])TER_SLOTS.push({a:'arvore',k:ai++,x,y,w:3,h:2,et:3})}
const terIdx=s=>G.terreno.base[s.a]+s.k;
{const g0=garantirExtra;garantirExtra=function(){g0();G.terreno=G.terreno||{achou:0,etapa:0};if(!G.terreno.base){G.terreno.base={};for(const a of ['canteiro','bancada','sol','grande','arvore'])G.terreno.base[a]=G.slots[a].length}
 for(const s of TER_SLOTS){const i=terIdx(s);while(G.slots[s.a].length<=i)G.slots[s.a].push({lote:null,agua:0,formiga:false,on:false})}
 for(const o of SCN.terreno.objs)if(o.k==='slot'&&o.ter)o.i=terIdx(TER_SLOTS[o.tk])}}
function buildTerreno(){const W=TERRENO.W,H=TERRENO.H,sc=novaCena('terreno',W,H,'g'),t=sc.t,set=(x,y,c)=>{t[y*W+x]=c};
 for(let y=1;y<H-1;y++)for(let x=1;x<W-1;x++)if(x<13&&y>9)set(x,y,'g');
 for(let y=2;y<=8;y++){for(let x=1;x<=11;x++)set(x,y,'a');for(let x=13;x<=33;x++)set(x,y,'S')}
 for(let y=10;y<=18;y++)for(let x=15;x<=31;x++)set(x,y,'D');for(let y=18;y<=22;y++)for(let x=15;x<=35;x++)set(x,y,'Z');for(let y=10;y<=19;y++)for(let x=35;x<=42;x++)set(x,y,'Z');
 for(let x=12;x<W;x++){set(x,9,'p')}for(let y=1;y<H-1;y++){set(12,y,'p');set(34,y,'p')}for(let x=1;x<W;x++)set(x,23,'p');
 set(W-1,9,'p');t[9*W+W-1]='p';
 TER_SLOTS.forEach((s,tk)=>sc.objs.push({k:'slot',a:s.a,i:s.k,tk,x:s.x,y:s.y,w:s.w,h:s.h,act:1,ter:1,et:s.et}));
 sc.objs.push({k:'placaT',et:1,x:12,y:2,w:1,h:1,act:1,dyn:1},{k:'placaT',et:2,x:14,y:10,w:1,h:1,act:1,dyn:1},{k:'placaT',et:3,x:14,y:19,w:1,h:1,act:1,dyn:1},{k:'placaQ',x:6,y:12,w:1,h:1,act:1,dyn:1},{k:'torneira',x:13,y:11,w:1,h:1,act:1});
 sc.labels=[['TERRENO NOVO',22,1.6],['SEMENTEIRA 2',6,1.8],['SOMBRA NOVA',23,1.8],['PLENO SOL 2',23,9.8],['VASOS 2',25,17.8],['ÁRVORES 2',39,9.8],['QUINTAL (reservado)',6,10.8],['VIVEIRO ►',W-3,8.6]];
 sc.solid=new Uint8Array(W*H);sc.recalc=()=>{sc.solid.fill(0);sc.t.forEach((c,i)=>{if(c==='T')sc.solid[i]=1});for(const o of sc.objs)if(o.solid!==false&&o.k!=='placaT'&&o.k!=='placaQ')solidRect(sc,o)};sc.recalc();
 sc.saidas=[{teste:(x,y)=>x>W-.55&&y>8&&y<10.6,ir:()=>{entrarCena('viveiro',1.3,18.6);G.dir='right'}}];return sc}
SCN.terreno=buildTerreno();NOME_CENA.terreno='Terreno novo';if(typeof MAPA_POS!=='undefined')MAPA_POS.terreno=[60,128];
if(typeof AMB!=='undefined'&&AMB.viveiro)AMB.terreno=AMB.viveiro;if(typeof FAIXAS!=='undefined'&&FAIXAS.viveiro)FAIXAS.terreno=FAIXAS.viveiro;
// os espaços do terreno só abrem com a etapa comprada
{const st0=slotTravado;slotTravado=function(o){if(o&&o.ter)return G.terreno.etapa<o.et;return st0(o)}}
{const as0=agirSlot;agirSlot=function(o){if(o&&o.ter&&G.terreno.etapa<o.et)return abrirEtapaTerreno(o.et);return as0(o)}}
function abrirEtapaTerreno(et){const E=TERRENO.etapas[et-1];if(G.terreno.etapa>=et)return toast(`${E.n}: já é sua. Monte os espaços tracejados para usar.`,3500);if(G.terreno.etapa<et-1)return toast(`Primeiro compre a etapa ${et-1} (${TERRENO.etapas[et-2].n}).`,3500);const lock=G.nivel<E.nv;
 sheet(`Etapa ${et}: ${E.n}`,`<p>${E.t}</p><p class="sm">Custo do terreno e da estrutura: <b>${brl(E.c)}</b>. Manutenção: <b>${brl(E.dia)} por dia</b>.</p>${lock?`<p class="aviso">Abre no nível ${E.nv}.</p>`:''}<p class="sm dim">Depois de comprar a etapa, cada canteiro, bancada ou vaga é montado como no viveiro (toque no espaço tracejado).</p>`,
  [{t:`Comprar · ${brl(E.c)}`,cls:'y',dis:lock||G.din<E.c,f:()=>{gastar(E.c);G.terreno.etapa=et;for(const s of TER_SLOTS)if(s.et===et){const sl=G.slots[s.a][terIdx(s)];if(sl&&!sl.on){sl.on=true;break}}log(`Terreno novo: ${E.n}.`,'good');sfx('compra');ganhaXP(40);mudaRep(2,'viveiro ampliado');buildBg();fecharSheet();toast(`${E.n} pronta! O primeiro espaço já está montado.`,4500)}}])}
{const cf0=custoFixo;custoFixo=function(){let c=cf0();if(G&&G.terreno)for(let i=0;i<G.terreno.etapa;i++)c+=TERRENO.etapas[i].dia;return c}}
DESENHO_OBJ.placaT=(c,o)=>{const X=o.x*TS,Y=o.y*TS,ok=G.terreno.etapa>=o.et;comContorno(c,X+8,Y+15,cc=>{R(cc,'#5A3414',X+7,Y-4,2,19);R(cc,ok?'#3E8A44':'#B8742E',X+1,Y-11,14,9);R(cc,'#FFF4D6',X+3,Y-9,10,1);R(cc,'#FFF4D6',X+3,Y-6,7,1);if(!ok){R(cc,'#D8402A',X+11,Y-7,3,3)}},'#2A1A0C')};
ROTULO_OBJ.placaT=o=>G.terreno.etapa>=o.et?TERRENO.etapas[o.et-1].n:`À venda: etapa ${o.et}, ${TERRENO.etapas[o.et-1].n.toLowerCase()}`;ACAO_OBJ.placaT=o=>abrirEtapaTerreno(o.et);
DESENHO_OBJ.placaQ=(c,o)=>{const X=o.x*TS,Y=o.y*TS;comContorno(c,X+8,Y+15,cc=>{R(cc,'#5A3414',X+7,Y-4,2,19);R(cc,'#F4EFE0',X-2,Y-12,20,10);R(cc,'#8A6A3A',X,Y-10,16,1);R(cc,'#8A6A3A',X,Y-7,10,1);R(cc,'#8A6A3A',X,Y-4,13,1)},'#2A1A0C')};
ROTULO_OBJ.placaQ=()=>'Quintal reservado';ACAO_OBJ.placaQ=()=>abrirInfo('Quintal reservado',`<p>Este pedaço do terreno (à esquerda, do caminho para baixo) fica <b>reservado</b>: é aqui que vai caber a <b>casa maior</b>, com mais cômodos, e o <b>laguinho natural</b>, nas próximas versões. Por enquanto é um gramado para andar e respirar.</p><p class="sm dim">Terreno é como semente: planta-se hoje para colher depois.</p>`);
// mato nas etapas ainda não compradas; grama e cerca viva no quintal
{const dpa=drawPradArea;drawPradArea=function(c,t){dpa(c,t);if(!scene||scene.nome!=='terreno'||!G)return;const cerca=(x0,y0,x1,y1)=>{for(let x=x0;x<=x1;x++){R(c,'#7A4A22',x*TS+7,y0*TS+2,2,12);R(c,'#7A4A22',x*TS+7,y1*TS+2,2,12)}R(c,'#8A8A8A',x0*TS,y0*TS+6,(x1-x0+1)*TS,1);R(c,'#8A8A8A',x0*TS,y1*TS+6,(x1-x0+1)*TS,1)};
 const areas=[[1,2,33,8],[14,10,33,18],[14,19,42,22]];areas.forEach(([x0,y0,x1,y1],i)=>{if(G.terreno.etapa>i)return;R(c,'rgba(120,200,80,.55)',x0*TS,y0*TS,(x1-x0+1)*TS,(y1-y0+1)*TS);for(let k=0;k<60;k++){const h=H(k*7+i,k*3);const x=x0*TS+(h%((x1-x0+1)*TS)),y=y0*TS+((h>>>6)%((y1-y0+1)*TS));R(c,'#5A8A3A',x,y,1,3+(h%3))}cerca(x0,y0,x1,y1)});
 if(G.terreno.etapa<3)for(let y=10;y<=19;y++)for(let x=35;x<=42;x++)if((x+y)%3===0)R(c,'#5A8A3A',x*TS+(x*5)%12,y*TS+(y*7)%12,1,3);
 for(let i=0;i<8;i++){const x=(2+i*1.4)*TS,y=24*TS-4;blob(c,x,y,5,4,'#3E8A3A');R(c,'#F06A8A',x-1,y-2,2,2)}}}
// o portão escondido no canto sudoeste do viveiro
function portaoAberto(){return !!(G&&G.terreno&&G.terreno.achou)}
function abrirPortao(){const sc=SCN.viveiro,W=sc.W;for(const y of [18,19]){sc.t[y*W]='p';sc.solid[y*W]=0}}
{const g0=garantirExtra;garantirExtra=function(){g0();if(portaoAberto())abrirPortao()}}
SCN.viveiro.saidas.unshift({teste:(x,y)=>portaoAberto()&&x<.45&&y>17.5&&y<20.2,ir:()=>{entrarCena('terreno',TERRENO.W-1.4,9.6);G.dir='left';if(!G.terreno.visitou){G.terreno.visitou=1;ganhaXP(25);sfx('nivel');setTimeout(()=>sheet('O terreno novo',`<p>Atrás do portão há um terreno grande, tomado pelo mato, que sempre foi do viveiro e ninguém usava. Dá para comprar em <b>três etapas</b> (placas) e ter o dobro de sementeira, sombra e sol, mais vasos e árvores. O canto à esquerda fica <b>reservado</b> para a casa maior e o laguinho.</p><p class="sm dim">Quem explora todos os biomas junta sementes demais para o viveiro pequeno. Agora cabe.</p>`,[{t:'Vamos lá!',cls:'y',f:()=>fecharSheet()}]),400)}}});
OBJ_DIN.push(()=>scene&&scene.nome==='viveiro'&&G?[{k:'portao',x:0,y:18,w:1,h:2,act:1,solid:false}]:[]);
DESENHO_OBJ.portao=(c,o,t)=>{const X=o.x*TS,Y=o.y*TS;if(!portaoAberto()){R(c,'#2E5A2A',X+2,Y+4,12,24);R(c,'#3E7A3A',X+4,Y+8,8,16);if(Math.floor(t*2)%2)R(c,'#F2C230',X+8,Y+14,1,1);return}R(c,'#7A4A22',X+2,Y+2,2,28);R(c,'#7A4A22',X+12,Y+2,2,28);R(c,'#8A6A3A',X+4,Y+6,8,2);R(c,'#8A6A3A',X+4,Y+14,8,2);R(c,'#8A6A3A',X+4,Y+22,8,2);R(c,'#5A3414',X+4,Y+4,1,22);R(c,'#5A3414',X+11,Y+4,1,22)};
ROTULO_OBJ.portao=()=>portaoAberto()?'Portão do terreno novo (◄)':'Há algo entre as árvores…';
ACAO_OBJ.portao=()=>{if(portaoAberto())return toast('O terreno novo fica à esquerda, pelo portão.');G.terreno.achou=1;abrirPortao();buildBg();sfx('nivel');ganhaXP(10);aprendeu('terreno');sheet('Um portão velho',`<p>Escondido entre as árvores, um portão de madeira, meio comido de cupim. Atrás dele, um terreno grande que ninguém usa há anos, mas que sempre foi do viveiro.</p>`,[{t:'Abrir o portão',cls:'y',f:()=>{fecharSheet();toast('O portão abriu. Saia pela esquerda, ali embaixo.',4000)}}])};
SABER.terreno={cat:'prad',t:'O terreno novo: crescer sem destruir',pags:[`<p>O terreno atrás do portão é uma <b>capoeira</b> (mato que cresceu num pasto abandonado). Antes de ocupar, vale a pergunta que todo viveiro faz: o que preservar? Aqui, as árvores da borda ficam (são a cerca viva e o quebra-vento), e os canteiros entram no meio.</p><p class="sm">Na vida real, abrir uma área exige <b>autorização de supressão</b> do órgão ambiental quando há vegetação nativa em estágio médio ou avançado (Lei da Mata Atlântica 11.428/2006). Capoeira jovem em propriedade rural pode ser usada, mas a APP e a Reserva Legal continuam intocáveis.</p>`]};
