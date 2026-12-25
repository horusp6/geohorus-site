"use strict";
/* ---------- trabalho de campo nos projetos de restauração (versão 1.5.0) ----------
   - O capim (braquiária) cresce alto, da altura do jogador. Capina: enxada (cansa mais), roçadeira a motor
     (corta 3 touceiras de uma vez) ou mini trator (corta 6). Ou contrate a equipe de campo.
   - Antes de plantar é preciso cavar as covas: cavadeira manual (uma por vez) ou motocoveadora (3 de uma vez).
   - Equipe de campo: 3 trabalhadores que vão até o capim e as covas e fazem o serviço na sua frente
     (R$ 120 por dia). Se você não estiver na área, eles trabalham do mesmo jeito. */
LOJA.ferr.push(['cavadeira','Cavadeira manual',70,1,'Cava as covas dos projetos de restauração, uma de cada vez.']);ITEM.cavadeira={id:'cavadeira',n:'Cavadeira manual',c:70,nv:1,t:'Cava as covas dos projetos de restauração, uma de cada vez.',cat:'ferr'};
FERR_ICO.cavadeira=c=>{R(c,'#7A4A22',14,6,3,30);R(c,'#7A4A22',22,6,3,30);R(c,'#9A9A9A',12,34,8,8);R(c,'#9A9A9A',21,34,8,8)};
FERR_ICO.rocadeira=c=>{R(c,'#C83A2A',8,10,12,8);R(c,'#7A7A7A',18,14,4,22);R(c,'#5A5A5A',14,36,14,3);R(c,'#E8E8E8',12,39,18,2)};
FERR_ICO.motocoveadora=c=>{R(c,'#E8A030',10,10,14,10);R(c,'#5A5A5A',16,20,4,18);for(let i=24;i<40;i+=3)R(c,'#9A9A9A',14,i,8,2)};
const CUSTO_EQUIPE=120;
// capim alto, da altura do jogador
DESENHO_OBJ.mato=(c,o,t)=>{const X=o.x*TS,Y=o.y*TS+14;R(c,'rgba(0,0,0,.18)',X,Y,16,3);
 for(let i=0;i<9;i++){const b=Math.round(Math.sin(t*2.2+i*.7+o.i)*1.5),h=14+((i*7+o.i*3)%10),x=X+1+i*1.7;
  c.fillStyle=i%3===0?'#6A8A30':i%3===1?'#8AA040':'#A8B850';c.beginPath();c.moveTo(x,Y);c.lineTo(x+2,Y);c.lineTo(x+1+b,Y-h);c.fill()}
 R(c,'#C8C070',X+4+Math.round(Math.sin(t*2+o.i)),Y-22,2,4);R(c,'#C8C070',X+10+Math.round(Math.sin(t*2.4+o.i)),Y-20,2,3)};
{const am0=ACAO_OBJ.mato;ACAO_OBJ.mato=o=>{const trator=tem('trator'),roc=tem('rocadeira');if(!trator&&!roc)return am0(o);
 const n=trator?6:3,P=G.prad,todos=objsDinamicos().filter(m=>m.k==='mato').sort((a,b)=>Math.hypot(a.x-o.x,a.y-o.y)-Math.hypot(b.x-o.x,b.y-o.y)).slice(0,n);
 if(!cansa(1))return;P.mato=Math.max(0,P.mato-100/20*todos.length);P.capinaSem[P.sem]=(P.capinaSem[P.sem]||0)+todos.length;G.est.capinas=(G.est.capinas||0)+todos.length;if(G.hoje)G.hoje.capinas+=todos.length;
 passaTempo(trator?4:6);sfx('capina');usar('enxada');for(const m of todos)burst(m.x*TS+8,m.y*TS+8,8,['#8AA040','#6A8A30'],{tipo:'folha',up:30});tremer(trator?1.5:.8,.2);ganhaXP(1)}}
ROTULO_OBJ.mato=()=>tem('trator')?'Capinar com o mini trator':tem('rocadeira')?'Roçar com a roçadeira':tem('enxada')||tem('enxadaaco')?'Capinar com a enxada':'Capim alto (precisa de enxada)';

/* ---------- covas ---------- */
{const im0=implantar;implantar=function(){const P=G.prad;if(P.covasOk)return im0();if(custoPlano(P.plano)>P.orc)return;
 if(!P.covasTot){const nec=Object.values(P.plano.usar).reduce((a,b)=>a+b,0)+P.plano.compra;P.covasTot=Math.min(24,Math.max(6,Math.ceil(nec/20)));P.covas={};fecharSheet();sfx('pop');
  toast(`Plano aprovado! Agora cave as ${P.covasTot} linhas de covas marcadas no chão (cavadeira, motocoveadora ou equipe de campo).`,5500);return}
 toast(`Ainda faltam ${P.covasTot-Object.keys(P.covas).length} covas para cavar.`)}}
const covasPend=()=>{const P=G.prad,sc=SCN.prad;if(!P||!P.covasTot||P.covasOk||!sc)return[];const out=[];for(let i=0;i<P.covasTot;i++){if(P.covas[i])continue;const cv=sc.covas[i*Math.floor(sc.covas.length/P.covasTot)];out.push({k:'cova',i,x:Math.floor(cv.x),y:Math.floor(cv.y),w:1,h:1,act:1})}return out};
OBJ_DIN.push(()=>scene.nome==='prad'?covasPend():[]);
// as covas já cavadas aparecem como buracos
{const dpa=drawPradArea;drawPradArea=function(c,t){dpa(c,t);const P=G.prad;if(scene.nome!=='prad'||!P||!P.covas||P.covasOk)return;const sc=SCN.prad;for(const i in P.covas){const cv=sc.covas[i*Math.floor(sc.covas.length/P.covasTot)];const X=Math.floor(cv.x)*TS,Y=Math.floor(cv.y)*TS;blob(c,X+8,Y+10,5,3,'#4A2A12');blob(c,X+8,Y+9,4,2,'#2A1608');R(c,'#8A5A2A',X+2,Y+12,4,2)}}}
DESENHO_OBJ.cova=(c,o,t)=>{const X=o.x*TS,Y=o.y*TS;R(c,'#E8D8A0',X+7,Y,2,12);R(c,'#D8402A',X+7,Y,6,4);if(Math.floor(t*2+o.i)%2)R(c,'#FFF4B0',X+3,Y+12,10,1)};
ROTULO_OBJ.cova=()=>tem('motocoveadora')?'Cavar covas (motocoveadora)':tem('cavadeira')?'Cavar cova (cavadeira)':'Precisa de uma cavadeira';
ACAO_OBJ.cova=o=>{const moto=tem('motocoveadora');if(!moto&&!tem('cavadeira'))return toast('Compre uma cavadeira na Agropecuária (ou contrate a equipe de campo).',3500);if(!cansa(moto?1:3))return;
 const lista=moto?covasPend().sort((a,b)=>Math.hypot(a.x-o.x,a.y-o.y)-Math.hypot(b.x-o.x,b.y-o.y)).slice(0,3):[o];for(const cv of lista)cavarCova(cv.i);passaTempo(moto?5:10);sfx('capina');usar('enxada');tremer(moto?1.2:.5,.2)};
function cavarCova(i){const P=G.prad;if(!P||!P.covasTot||P.covas[i])return;P.covas[i]=1;burst(G.px*TS,G.py*TS,6,['#6A4A2A','#8A6A3A'],{up:20});
 if(Object.keys(P.covas).length>=P.covasTot){P.covasOk=true;sfx('nivel');setTimeout(()=>{toast('Todas as covas cavadas! Plantando as mudas…',3500);implantar()},300)}}

/* ---------- equipe de campo ---------- */
const EQ=[];
function equipeHoje(){return G.prad&&G.prad.equipeDia===G.dia}
function contratarEquipe(){if(equipeHoje())return;if(G.din<CUSTO_EQUIPE)return toast('Dinheiro insuficiente.');gastar(CUSTO_EQUIPE);G.prad.equipeDia=G.dia;EQ.length=0;sfx('compra');log(`Contratou a equipe de campo por ${brl(CUSTO_EQUIPE)}.`);toast('A equipe de campo chegou: eles vão capinar e cavar as covas.',4000)}
{const pp0=painelPrad;painelPrad=function(){pp0();const P=G.prad;if(!P||P.fase==='fim')return;const sh=document.getElementById('sheet');if(sh.hidden)return;
 sh.querySelector('.bb')?.insertAdjacentHTML('beforeend',`<div class="row"><button data-eq="1" ${equipeHoje()||G.din<CUSTO_EQUIPE?'disabled':''}>${equipeHoje()?'Equipe de campo trabalhando hoje':`Contratar equipe de campo hoje · ${brl(CUSTO_EQUIPE)}`}</button></div>${P.covasTot&&!P.covasOk?`<p class="sm">Covas cavadas: <b>${Object.keys(P.covas).length}/${P.covasTot}</b></p>`:''}`);
 const b=sh.querySelector('[data-eq]');if(b)b.onclick=ev=>{ev.stopPropagation();contratarEquipe();painelPrad()}}}
OBJ_DIN.push(()=>{if(scene.nome!=='prad'||!equipeHoje())return[];while(EQ.length<3)EQ.push({x:2+EQ.length,y:11.6,alvo:null,trab:0,look:{pele:EQ.length%5,cabelo:(EQ.length*2)%5,corcab:EQ.length%3,camisa:[3,4,6][EQ.length],baixo:1,chapeu:EQ.length===1?0:1}});return[]});
{const ug0=updateGente;updateGente=function(dt){ug0(dt);if(!G||scene.nome!=='prad'||!equipeHoje())return;
 for(const w of EQ){if(w.trab>0){const antes=w.trab;w.trab-=dt;const fase=t=>Math.floor((2.4-t)/.8);if(w.alvo&&fase(w.trab)!==fase(antes)&&w.trab>0)golpeTrab(w);
   if(w.trab<=0&&w.alvo){const a=w.alvo;golpeTrab(w);if(a.k==='mato'){G.prad.mato=Math.max(0,G.prad.mato-100/20);if(Math.hypot(G.px-w.x,G.py-w.y)<8)sfx('capina')}else if(a.k==='cova')cavarCova(a.i);else if(a.k==='formig'){G.prad.form=Math.max(0,G.prad.form-100/7)}w.alvo=null}continue}
  if(!w.alvo){const ts=objsDinamicos().filter(o=>['mato','cova','formig'].includes(o.k)&&!EQ.some(e=>e!==w&&e.alvo&&e.alvo.k===o.k&&e.alvo.x===o.x&&e.alvo.y===o.y));w.alvo=ts.sort((a,b)=>Math.hypot(a.x-w.x,a.y-w.y)-Math.hypot(b.x-w.x,b.y-w.y))[0]||null;if(!w.alvo){w.mov=0;continue}
   w.ferr=w.alvo.k==='cova'?'cavadeira':w.alvo.k==='formig'?'isca':'enxada'}
  const lado=w.x<w.alvo.x+.5?-.35:1.35,tx=w.alvo.x+lado,ty=w.alvo.y+1.05,dx=tx-w.x,dy=ty-w.y,d=Math.hypot(dx,dy);
  if(d<.15){w.trab=2.4;w.mov=0;w.dir=lado<0?'right':'left';continue}w.mov=1;w.x+=dx/d*Math.min(d,2.4*dt);w.y+=dy/d*Math.min(d,2.4*dt);w.dir=Math.abs(dx)>Math.abs(dy)?(dx>0?'right':'left'):(dy>0?'down':'up')}}}
// cada golpe da ferramenta solta capim, terra ou isca no lugar do serviço
function golpeTrab(w){const a=w.alvo;if(!a)return;const x=a.x*TS+8,y=a.y*TS+12;
 if(w.ferr==='enxada')burst(x,y-4,7,['#8AA040','#6A8A30','#A8B850'],{tipo:'folha',up:34});else if(w.ferr==='cavadeira'){burst(x,y,6,['#6A4A2A','#8A6A3A','#4A2A12'],{up:26});w.monte=(w.monte||0)+1}else burst(x,y,4,['#C8884A','#3A1A0A'],{up:14})}
// se a equipe trabalhou e você não estava lá, o serviço é feito do mesmo jeito
// (chamado para cada projeto ativo, em diaPrad, versão 1.5.0)
function equipeNoite(msgs){const P=G.prad;if(P&&P.equipeDia===G.dia-1){P.mato=Math.max(0,P.mato-55);P.form=Math.max(0,P.form-30);if(P.covasTot&&!P.covasOk){for(let i=0;i<P.covasTot;i++)P.covas[i]=1;P.covasOk=true;setTimeout(()=>{const s=G.prad;G.prad=P;implantar();G.prad=s},800)}msgs.push(`A equipe de campo deixou a área do projeto (${TIPOS_PRAD[P.tipo].n}) capinada.`)}}
// o botão do plano mostra a etapa das covas
{const tp0=telaPlano;telaPlano=function(){tp0();const P=G.prad,b=document.querySelector('#sheet [data-fn=implantar]');if(!b||P.covasOk)return;
 if(!P.covasTot)b.textContent='Aprovar o plano e marcar as covas';else{b.textContent=`Cavar as covas primeiro (${Object.keys(P.covas).length}/${P.covasTot})`;b.disabled=true;
  b.insertAdjacentHTML('afterend',`<div class="row"><button data-eq="1" ${equipeHoje()||G.din<CUSTO_EQUIPE?'disabled':''}>${equipeHoje()?'Equipe de campo trabalhando hoje':`Contratar equipe de campo hoje · ${brl(CUSTO_EQUIPE)}`}</button></div>`);
  const e=document.querySelector('#sheet [data-eq]');if(e)e.onclick=ev=>{ev.stopPropagation();contratarEquipe();telaPlano()}}}}
