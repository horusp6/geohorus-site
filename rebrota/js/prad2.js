"use strict";
/* ---------- projetos de restauração, parte 2 (versão 1.5.0) ----------
   - Novo tipo: recuperação de NASCENTE (o raio de 50 m em volta do olho d'água é APP, Lei 12.651/2012, art. 4º, IV).
   - Mata ciliar plantada de verdade na beira do rio (rio sinuoso no mapa; covas na faixa da margem).
   - Cada projeto tem um mapa diferente (forma do rio, erosões, cupinzeiros, árvores isoladas, lado do fragmento...).
   - Vários projetos ao mesmo tempo. As ofertas chegam uma vez por ano (4 a 6 propostas) e valem até o fim do ano.
   - Árvores plantadas desenhadas por estágio (muda → arvoreta → árvore), com limite de tamanho, vento e estação.
   - Planejamento avançado (opcional): vista de cima com todas as covas; você escolhe a espécie de cada cova.
     Grupos ecológicos e a MATRIZ DE HARMONIA dizem quem cresce bem ao lado de quem; diversidade melhora a nota.
     Um consultor (pago) pode montar o plano ideal. */
const DIAS_ANO=DPM*12;

/* ===== tipos ===== */
TIPOS_PRAD.nascente={n:'Nascente desprotegida',nv:4,orc:3200,cor:'g',nasc:1,txt:'Olho d\'água no meio do pasto, pisoteado pelo gado. O raio de 50 m em volta da nascente é APP: tem que virar mata para a água não secar.',
 f:()=>({compact:'média',fert:'média',acido:false,umid:'encharcado perto do olho d\'água',mato:ri(55,75),form:ri(15,35),gado:Math.random()<.85,regen:'média',erosao:'pisoteio na nascente',frag:Math.random()<.5?'perto':'longe'}),
 boas:['inga','guanandi','embauba','jeriva','jucara','caixeta','pitanga','aroeira','cedro','mulungu'],gM:2.4,gF:.7};
TIPOS_PRAD.ciliar.n='Mata ciliar na beira do rio';TIPOS_PRAD.ciliar.txt='Margem de rio sem mata (APP). As covas ficam na faixa da beira do rio: parte encharca, a margem desbarranca e o gado desce para beber.';
Object.assign(FATOR_REG,{nascente:.7});Object.assign(FATOR_ESP,{nascente:.8});

/* ===== vários projetos ===== */
const maxPrads=()=>G.nivel>=12?4:G.nivel>=9?3:G.nivel>=6?2:1;
const pradsAtivos=()=>(G.prads||[]).filter(p=>p.fase!=='fim');
{const g0=garantirExtra;garantirExtra=function(){g0();if(!G.prads){G.prads=G.prad&&G.prad.fase!=='fim'?[G.prad]:[];G.pradSel=0}
 // depois de carregar o save, G.prad tem que ser o mesmo objeto da lista
 if(G.prads.length){const i=Math.min(G.pradSel||0,G.prads.length-1);if(G.prad!==G.prads[i]){G.prad=G.prads[i];SCN.prad=G.prad.fase!=='fim'?buildPrad():SCN.prad}}G.pradHist=G.pradHist||[]}}
function selecionarPrad(p){const i=G.prads.indexOf(p);if(i<0)return;const mudou=G.prad!==p;G.prad=p;G.pradSel=i;if(mudou||!SCN.prad||SCN.prad._seed!==p.seed){SCN.prad=buildPrad();if(typeof EQ!=='undefined')EQ.length=0;if(scene&&scene.nome==='prad'){entrarCena('prad',1.4,11.6);G.dir='right'}}}
function cenaDe(P){if(SCN.prad&&SCN.prad._seed===P.seed)return SCN.prad;if(P._cena&&P._cena._seed===P.seed)return P._cena;const s=G.prad;G.prad=P;const sc=buildPrad();G.prad=s;if(SCN.prad)aplicaDiag(SCN.prad);Object.defineProperty(P,'_cena',{value:sc,writable:true,enumerable:false,configurable:true});return sc}
function aplicaDiag(sc){if(!sc||!sc._diag)return;for(const k in sc._diag){DIAG[k].x=sc._diag[k].x;DIAG[k].y=sc._diag[k].y}}
const CLIENTES={borda:['Sítio do Seu Lauro','Fazenda Santa Clara','Reserva particular (RPPN)'],ciliar:['Comitê da bacia','Fazenda Boa Vista','Prefeitura (APP do ribeirão)','Usina (compensação ambiental)'],
 nascente:['Sítio Água Limpa','Associação de produtores','Serviço de água da cidade','Fazenda Três Barras'],enriq:['Parque estadual','Reserva particular (RPPN)','Comunidade quilombola'],
 pasto:['Fazenda Santa Clara','Assentamento rural','Fazenda do Retiro'],mina:['Mineradora (PRAD exigido pelo Ibama)','Pedreira desativada','Cascalheira da prefeitura']};
ofertasPrad=function(){const ano=Math.floor(G.dia/DIAS_ANO);
 if(!G.pradOfertas||G.pradOfertas.ano!==ano){const tipos=Object.keys(TIPOS_PRAD).filter(k=>G.nivel>=TIPOS_PRAD[k].nv),n=Math.min(6,4+(G.nivel>=8?1:0)+(Math.random()<.4?1:0)),lista=[];
  const emb=tipos.sort(()=>Math.random()-.5);for(let i=0;i<n;i++){const k=emb[i%emb.length];lista.push({tipo:k,bioma:sorteiaBioma(k),cliente:pick(CLIENTES[k]||['Fazenda Santa Clara']),orc:Math.round(TIPOS_PRAD[k].orc*rnd(.85,1.2)/50)*50})}
  G.pradOfertas={ano,lista,dia:Math.floor(G.dia/7)}}
 return G.pradOfertas.lista};
{const ac0=aceitarPrad;aceitarPrad=function(o){if(pradsAtivos().length>=maxPrads()){toast(`Você já tem ${maxPrads()} projeto(s) em andamento. Mais vagas nos níveis 6, 9 e 12.`,4000);return}
 G.prads=G.prads||[];ac0(o);if(!G.prads.includes(G.prad))G.prads.push(G.prad);G.pradSel=G.prads.indexOf(G.prad);SCN.prad._seed=G.prad.seed}}
abrirPrad=function(){
 if(G.nivel<3)return sheet('Projetos de restauração',`<p>Projetos de restauração ecológica (PRAD) abrem no <b>nível 3</b>. Neles você diagnostica uma área degradada, planeja e planta as mudas, cuida da área toda semana e acompanha os indicadores até a mata voltar.</p>`);
 const at=pradsAtivos(),of=ofertasPrad(),cheio=at.length>=maxPrads(),faltam=DIAS_ANO-G.dia%DIAS_ANO;
 SHEETFN.aceitar=ds=>{const o=ofertasPrad()[+ds.i];if(!o)return;aceitarPrad(o);if(G.prad&&G.prad.cliente===o.cliente&&G.prad.fase==='diagnostico')painelPrad();else abrirPrad()};
 SHEETFN.pradPainel=ds=>{selecionarPrad(at[+ds.i]);painelPrad()};
 SHEETFN.pradIr=ds=>{selecionarPrad(at[+ds.i]);fecharSheet();viajar('prad')};
 sheet('Projetos de restauração',`<p class="sm">Clientes contratam o viveiro para recuperar áreas degradadas. Você recebe o <b>orçamento</b> na hora, gasta com o que achar necessário e fica com o que sobrar. No fim do acompanhamento, ganha um <b>bônus de até 50%</b> conforme os indicadores.</p>
 <h3>Em andamento (${at.length} de ${maxPrads()})</h3>${at.length?`<div class="grid">${at.map((P,i)=>`<div class="card"><h3>${TIPOS_PRAD[P.tipo].n}${P===G.prad?' <span class="tag g">selecionado</span>':''}</h3><span class="sm dim">${esc(P.cliente)} · ${P.bioma}</span>
  <span class="sm">${P.fase==='acomp'?`Semana ${P.sem} de ${P.fimSem} · ${fmt(P.vivas)} árvores vivas`:P.fase==='plano'?'Planejando':'Diagnóstico'}</span><div class="row"><button data-fn="pradPainel" data-i="${i}">Painel</button><button class="y" data-fn="pradIr" data-i="${i}" ${scene.nome==='casa'?'disabled':''}>Ir para a área</button></div></div>`).join('')}</div>`:'<p class="sm dim">Nenhum projeto agora.</p>'}
 <h3>Propostas deste ano</h3>${of.length?`<div class="grid">${of.map((o,i)=>{const T=TIPOS_PRAD[o.tipo];return `<div class="card"><h3>${T.n}</h3><span class="sm dim">${esc(o.cliente)} · bioma ${o.bioma}</span><p class="sm">${T.txt}</p><div><b class="px">${brl(o.orc)}</b> de orçamento · ${AREA_HA.toLocaleString('pt-BR')} ha · ${SEMANAS_PRAD} semanas</div><button class="y" data-fn="aceitar" data-i="${i}" ${!tem('enxada')||cheio?'disabled':''}>Aceitar</button></div>`}).join('')}</div>`:'<p class="sm dim">Você já aceitou todas as propostas deste ano.</p>'}
 ${tem('enxada')?'':'<p class="aviso">Você precisa de uma enxada (Agropecuária) para cuidar das áreas.</p>'}${cheio?`<p class="aviso">Limite de projetos ao mesmo tempo: ${maxPrads()}. Termine um ou suba de nível (6, 9 e 12) para pegar mais.</p>`:''}
 <p class="sm dim">Novas propostas chegam uma vez por ano: faltam ${faltam} dias. Propostas não aceitas vencem no fim do ano.</p>
 ${G.pradHist&&G.pradHist.length?`<h3>Concluídos</h3>${G.pradHist.slice(-4).reverse().map(h=>`<p class="sm"><b>${TIPOS_PRAD[h.tipo].n}</b> (${esc(h.cliente)}): ${h.resultado}</p>`).join('')}`:''}`)};
// todo dia: simula todos os projetos ativos
{const dp0=diaPrad;diaPrad=function(msgs){const sel=G.prad,lista=pradsAtivos();if(!G.prads||!G.prads.length){dp0(msgs);return}
 for(const p of lista){G.prad=p;try{if(typeof equipeNoite==='function')equipeNoite(msgs);dp0(msgs)}catch(e){console.error(e)}}
 G.prad=sel;
 // concluídos saem da lista (ficam no histórico)
 for(const p of G.prads.filter(p=>p.fase==='fim'&&p.resultado)){G.pradHist.push({tipo:p.tipo,cliente:p.cliente,resultado:p.resultado,dia:G.dia});if(G.pradHist.length>12)G.pradHist.shift()}
 const resto=G.prads.filter(p=>p.fase!=='fim');if(resto.length!==G.prads.length){G.prads=resto;if(!resto.includes(G.prad)){if(resto.length){G.prad=resto[0];SCN.prad=buildPrad()}G.pradSel=0}else G.pradSel=resto.indexOf(G.prad)}
 // ano novo: avisa das propostas
 if(G.dia%DIAS_ANO===0&&G.nivel>=3)msgs.push('Chegaram as propostas de projetos de restauração deste ano (Gestão → Projetos).')}}
// a equipe de campo é diária por projeto; contratar vale para o projeto selecionado

/* ===== mapa de cada projeto ===== */
function posLivrePrad(x,y){const sc=SCN.prad;if(!sc)return[x,y];for(let k=0;k<12;k++){const xx=Math.max(2,Math.min(sc.W-3,x-k)),i=y*sc.W+xx;if(!sc.solid[i]&&!'wB'.includes(sc.t[i]))return[xx,y]}return[x,y]}
const DIAG_PADRAO=JSON.parse(JSON.stringify(DIAG));
buildPrad=function(){const P=G.prad,T=TIPOS_PRAD[P.tipo],W=32,Hh=22,base=T.cor==='m'?'m':T.cor==='e'?'e':T.cor==='c'?'c':'g',sc=novaCena('prad',W,Hh,base),t=sc.t,r=mulberry(P.seed),ph=r()*6.28;
 const set=(x,y,c)=>{x=Math.round(x);y=Math.round(y);if(x>0&&y>0&&x<W-1&&y<Hh-1)t[y*W+x]=c},noise=(x,y)=>Math.sin(x*.31+ph)+Math.sin(y*.37+ph*1.7)+(H(x*7+P.seed%97,y*11)%100)/120;
 const labels=[['◄ VIVEIRO',3,9.6]];let decos=[['arbusto',1,1,8]];
 if(P.tipo==='mina'){for(let y=1;y<Hh-1;y++)for(let x=1;x<W-1;x++){const v=noise(x,y);if(v>1)t[y*W+x]='j';else if(v<-1.2)t[y*W+x]='c'}
  for(let k=0;k<2+(P.seed%2);k++){let x=8+r()*18,y=1;while(y<Hh-1){set(x,y,'e');set(x+1,y,'e');if(r()<.5)set(x-1,y,'e');x+=(r()-.5)*1.6;y++}}decos=[['pedra',1,1,30]]}
 else if(P.tipo==='pasto'){for(let y=1;y<Hh-1;y++)for(let x=1;x<W-1;x++){const v=noise(x,y);if(v>1.25)t[y*W+x]='e';else if(v<-1.3)t[y*W+x]='c'}
  for(let k=0;k<2;k++){let x=4+r()*24,y=2+r()*4;for(let s=0;s<14;s++){set(x,y,'e');x+=r()*1.4-.4;y+=.8+r()*.6}}decos=[['cupim',1,1,8+(P.seed%6)],['grande',2,2,1+(P.seed%3),(ch,x)=>x>8],['arbusto',1,1,6]]}
 else if(P.tipo==='borda'){const norte=P.seed%2===0;for(let y=1;y<Hh-1;y++)for(let x=1;x<W-1;x++){if(norte?y<4+Math.round(Math.sin(x*.5+ph)):x>W-6+Math.round(Math.sin(y*.5+ph)))t[y*W+x]='n'}
  if(norte)for(let x=1;x<W-1;x++)t[1*W+x]='T';else for(let y=1;y<Hh-1;y++)t[y*W+W-2]='T';
  decos=[['grande',2,2,7,(ch)=>ch==='n'],['arbusto',1,1,10]];labels.push(norte?['FRAGMENTO DE MATA',16,1.6]:['MATA ►',W-4,3])}
 else if(P.tipo==='enriq'){for(let y=1;y<Hh-1;y++)for(let x=1;x<W-1;x++)if(noise(x,y)>.2)t[y*W+x]='n';decos=[['grande',2,2,26],['cipo',1,1,6]]}
 else if(P.tipo==='ciliar'){const xr=22+r()*4,amp=1.6+r()*1.6,f=.22+r()*.18;P.rio={xr,amp,f};
  for(let y=1;y<Hh-1;y++){const c=xr+amp*Math.sin(y*f+ph);for(let x=1;x<W-1;x++){const d=Math.abs(x-c);if(d<=1.1)t[y*W+x]='w';else if(d<=2.4+((H(x,y)%3)?0:1))t[y*W+x]='B';else if(x>c)t[y*W+x]=noise(x,y)>.6?'n':base}}
  decos=[['grande',2,2,6,(ch,x)=>x>xr+amp+3],['taboa',1,1,16,ch=>ch==='B'],['arbusto',1,1,6,(ch,x)=>x<xr-4]];labels.push(['RIO',xr+.5,1.6],['APP: faixa da margem',Math.max(9,xr-7),20.6])}
 else if(P.tipo==='nascente'){const cx=16+Math.floor(r()*7),cy=8+Math.floor(r()*6);P.nasc={x:cx,y:cy};
  for(let y=1;y<Hh-1;y++)for(let x=1;x<W-1;x++){const d=Math.hypot(x-cx,(y-cy)*1.15);if(d<1.6)t[y*W+x]='w';else if(d<3.2)t[y*W+x]='B'}
  // córrego que nasce ali e sai do mapa
  const leste=P.seed%3!==0;let x=cx,y=cy;for(let s=0;s<40;s++){if(leste){x+=1;y+=Math.round(Math.sin(s*.6+ph)*.7)}else{y+=1;x+=Math.round(Math.sin(s*.6+ph)*.7)}y=Math.max(2,Math.min(Hh-2,y));x=Math.max(2,Math.min(W-1,x));set(x,y,'w');if(leste){set(x,y-1,'B');set(x,y+1,'B')}else{set(x-1,y,'B');set(x+1,y,'B')}if(x>=W-2||y>=Hh-2)break}
  decos=[['taboa',1,1,18,ch=>ch==='B'],['arbusto',1,1,6]];labels.push(['NASCENTE',cx+.5,cy-3.3],['APP: 50 m em volta',cx+.5,cy+5.2])}
 // diagnóstico em lugar seco perto do ponto de sempre
 const seco=(x,y)=>x>1&&y>1&&x<W-2&&y<Hh-2&&!'wBTj'.includes(t[y*W+x]);
 const dpos={};for(const k in DIAG){const d0=DIAG_PADRAO[k];let ok=null;for(let rr=0;rr<8&&!ok;rr++)for(let dy=-rr;dy<=rr&&!ok;dy++)for(let dx=-rr;dx<=rr&&!ok;dx++)if(seco(d0.x+dx,d0.y+dy)&&!(d0.y+dy>=9&&d0.y+dy<=12&&d0.x+dx<6))ok=[d0.x+dx,d0.y+dy];dpos[k]={x:ok?ok[0]:d0.x,y:ok?ok[1]:d0.y}}sc._diag=dpos;aplicaDiag(sc);
 for(const y of [10,11])t[y*W]='p';for(let x=1;x<6;x++){t[10*W+x]='p';t[11*W+x]='p'}
 sc.labels=labels;sc.saidas=[{teste:x=>x<.45,ir:()=>{irZona('viveiro',1.4,7.6,'right')}}];
 const s=prepararCena(sc,r,{especies:[],inicio:[[0,10],[0,11]],aberturas:[10*W,11*W],decos,perigos:[]});
 // distância até a água (para as covas da beira do rio e da nascente)
 const dist=new Int16Array(W*Hh).fill(99),q=[];t.forEach((c,i)=>{if(c==='w'){dist[i]=0;q.push(i)}});while(q.length){const i=q.shift(),x=i%W,y=(i-x)/W;for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){const nx=x+dx,ny=y+dy;if(nx<0||ny<0||nx>=W||ny>=Hh)continue;const j=ny*W+nx;if(dist[j]>dist[i]+1){dist[j]=dist[i]+1;q.push(j)}}}
 const cand=[];for(let j=0;j<8;j++)for(let i=0;i<19;i++){const x=5.5+i*1.4+(j%2)*.7,y=3.3+j*2.25;if(y>Hh-2.6||x>W-2.4)continue;const tx=Math.floor(x),ty=Math.floor(y),ii=ty*W+tx;
  if('wTjpP'.includes(t[ii])||s.solid[ii]||s.solid[ii+W])continue;if(Object.values(dpos).some(d=>Math.abs(d.x+.5-x)<1.2&&Math.abs(d.y+.5-y)<1.2))continue;if(ty>=9&&ty<=12&&tx<7)continue;cand.push({x,y,d:dist[ii]})}
 let escol=cand;if(T.rio||T.nasc)escol=cand.filter(c=>c.d>=1&&c.d<=9).sort((a,b)=>a.d-b.d);escol=escol.slice(0,98);
 s.covas=escol.map((c,i)=>({x:c.x,y:c.y,o:H(i*7+P.seed,i*13)%1000}));s.covas.sort((a,b)=>a.o-b.o);s._seed=P.seed;
 return s};
// a nascente: olho d'água borbulhando e estacas marcando a APP
{const dpa=drawPradArea;drawPradArea=function(c,t){dpa(c,t);if(scene.nome!=='prad'||!G.prad)return;const P=G.prad;
 if(P.nasc){const X=(P.nasc.x+.5)*TS,Y=(P.nasc.y+.5)*TS;for(let i=0;i<3;i++){const k=(t*.8+i/3)%1;c.strokeStyle=`rgba(230,245,255,${.7*(1-k)})`;c.beginPath();c.ellipse(X,Y,2+k*9,1+k*5,0,0,Math.PI*2);c.stroke()}
  for(let a=0;a<16;a++){const ang=a/16*Math.PI*2,x=X+Math.cos(ang)*8.5*TS,y=Y+Math.sin(ang)*7.4*TS;if(x<TS||y<TS||x>(SCN.prad.W-1)*TS||y>(SCN.prad.H-1)*TS)continue;R(c,'#E8E0C0',x,y-8,2,9);R(c,'#D8402A',x,y-8,2,2)}}}}

/* ===== árvores plantadas, por estágio ===== */
function especieCova(P,i){if(P.mapa&&P.mapa[i])return P.mapa[i];const l=P.especies||[];return l.length?l[i%l.length]:'embauba'}
function altCova(P,i,sp){const h=H(i*17+P.seed,i*5)%100/100;return Math.min(9,P.alt*(ehP(sp)?1.15:.85)*(1+.1*((P.harmLoc&&P.harmLoc[i])||0))*(.85+.3*h))}
function vivasCovas(P,sc){return Math.round(P.vivas/Math.max(1,P.plantadas)*sc.covas.length*(P.plantadas>0?1:0))}
function drawArvPrad(c,X,Y,sp,a,t,i){const tipo=(FOLHA[sp]||['simples'])[0];let f=(FOLHA[sp]||['','#3E8A44'])[1];const est=typeof estacaoDe==='function'?estacaoDe(sp):'normal';
 if(est==='seca')f=['#C8963C','#B8823A','#A8742E'][i%3];else if(est==='amarela'&&i%2)f='#B8A040';else if(est==='broto')f=tom(f,1.2);
 const dk=tom(f,.68),lt=tom(f,1.3),F=typeof forcaVento==='function'?forcaVento():1,sw=Math.round((Math.sin(t*1.3+i)*.7+(typeof rajada==='function'?rajada(t,X/TS)*1.5:0))*F*Math.min(1,a/3));
 R(c,'rgba(0,0,0,.2)',X-3-Math.round(a),Y,6+Math.round(a*2),2);
 if(tipo==='palmeira'){const h=Math.min(26,6+a*5)|0,L=Math.min(9,3+a*1.4)|0;R(c,'#8A8A78',X,Y-h,2,h);for(let k=0;k<L;k++){const dy=Math.floor(k*k/(L+1));R(c,f,X-1-k+sw,Y-h+dy,1,2);R(c,f,X+2+k+sw,Y-h+dy,1,2);if(k%2){R(c,lt,X-1-k+sw,Y-h+dy,1,1);R(c,lt,X+2+k+sw,Y-h+dy,1,1)}}R(c,f,X+sw,Y-h-4,2,5);return}
 if(a<2.5){const h=Math.round(6+a*4),rw=Math.round(3+a*1.1),rh=Math.round(2+a*.6);R(c,'#6B4A32',X,Y-h,1,h);copa(c,X+sw,Y-h,rw,rh,f,dk,lt)}
 else{const h=Math.round(Math.min(30,14+a*2.2)),rw=Math.round(Math.min(11,5+a*.9)),rh=Math.round(Math.min(8,3+a*.6));R(c,'#5A3E2A',X-1,Y-h,2,h);R(c,'#7A5A40',X-1,Y-h,1,h);R(c,'#5A3E2A',X-4,Y-h+4,4,1);R(c,'#5A3E2A',X+1,Y-h+3,4,1);
  copa(c,X+sw-Math.round(rw*.55),Y-h+2,Math.round(rw*.55),Math.round(rh*.7),f,dk,lt);copa(c,X+sw+Math.round(rw*.55),Y-h+2,Math.round(rw*.55),Math.round(rh*.7),f,dk,lt);copa(c,X+sw,Y-h-2,rw,rh,f,dk,lt)}
 if(typeof floresce==='function'&&floresce(sp,mes())&&a>=1.5){const fc=(FLOR[sp]&&FLOR[sp].cor)||'#F4F0E0';for(let k=0;k<5;k++){const hh=H(i*9+k,k*3);R(c,fc,X+sw-4+hh%9,Y-Math.round(Math.min(30,6+a*3))-2+((hh>>4)%5),2,1)}}}
// mudas pequenas e covas vazias no chão; árvores maiores vão para a lista de desenho (ficam na frente ou atrás do jogador)
function drawPlantioPrad(c,t){const P=G.prad,sc=SCN.prad;if(!P||!sc||!sc.covas)return;const n=vivasCovas(P,sc);
 sc.covas.forEach((cv,i)=>{const X=Math.round(cv.x*TS),Y=Math.round(cv.y*TS);if(i>=n){R(c,'#6A4A2A',X-2,Y-1,4,2);return}const sp=especieCova(P,i),a=altCova(P,i,sp);if(a>=.9)return;
  R(c,'rgba(0,0,0,.2)',X-3,Y,6,2);drawMuda(c,X,Y,sp,Math.max(2,Math.min(7,2+Math.round(a*6))))});
 const nr=Math.min(40,Math.round(P.regen/30));for(let i=0;i<nr;i++){const h2=H(i*13,P.seed+i),X=(6+h2%22)*TS+((h2>>4)%14),Y=(3+(h2>>9)%16)*TS+((h2>>13)%14);R(c,'#5A7A3A',X,Y-4,1,4);R(c,'#7CC85A',X-1,Y-5,3,2)}}
OBJ_DIN.push(()=>{const P=G.prad,sc=SCN.prad;if(!P||!sc||!sc.covas||scene!==sc||!(P.fase==='acomp'||P.fase==='fim'))return[];const n=vivasCovas(P,sc),out=[];
 for(let i=0;i<n&&i<sc.covas.length;i++){const cv=sc.covas[i],sp=especieCova(P,i),a=altCova(P,i,sp);if(a<.9)continue;out.push({k:'arvprad',i,sp,a,cx:cv.x,cy:cv.y,x:cv.x-.5,y:cv.y-1,w:1,h:1})}return out});
DESENHO_OBJ.arvprad=(c,o,t)=>drawArvPrad(c,Math.round(o.cx*TS),Math.round(o.cy*TS),o.sp,o.a,t,o.i);

/* ===== grupos ecológicos e matriz de harmonia ===== */
const GRUPOS={pio:{n:'Pioneira',c:'#E8C040',t:'Cresce rápido a pleno sol e faz sombra para as outras.'},
 pfix:{n:'Pioneira fixadora',c:'#9AD050',t:'Pioneira leguminosa: cresce rápido e aduba o solo com nitrogênio do ar.'},
 np:{n:'Não pioneira',c:'#3E7A3E',t:'Árvore da mata madura: cresce devagar e precisa de sombra no começo.'},
 npfix:{n:'Não pioneira fixadora',c:'#2E8A8A',t:'Leguminosa da mata madura: cresce devagar e enriquece o solo.'},
 fruta:{n:'Frutífera para a fauna',c:'#D8402A',t:'Frutos carnosos que atraem aves e mamíferos, que trazem sementes de outras espécies.'},
 palm:{n:'Palmeira',c:'#A86A34',t:'Ocupa pouco espaço, dá frutos para a fauna e não compete muito por luz.'}};
const LEGUM=new Set(['guapuruvu','angico','paubrasil','mulungu','inga','baru','jacaranda','brauna','cabreuva','jatoba','barbatimao','catingueira','imburana','timbauva','corticeira']);
const FRUTA_FAUNA=new Set(['pitanga','grumixama','araca','caju','cagaita','mangaba','umbu','juazeiro','jenipapo','oiti','jabuticaba','uvaia','cambuci','cupuacu','goiabaserrana','bicuiba','canelapreta','sassafras','imbuia','guanandi','pequi','andiroba']);
const PALMS=new Set(['jucara','jeriva','buriti','acai','caranda','acuri','butia']);
function grupoDe(s){if(PALMS.has(s))return 'palm';const p=SP[s]&&SP[s].g==='P';if(LEGUM.has(s))return p?'pfix':'npfix';if(p)return 'pio';return FRUTA_FAUNA.has(s)?'fruta':'np'}
// de -2 (atrapalham) a +3 (ótima dupla). A mesma espécie lado a lado vale -2 (competem pelo mesmo recurso e pragas se espalham).
const HARM={pio:{pio:0,pfix:1,np:2,npfix:2,fruta:2,palm:1},pfix:{pio:1,pfix:0,np:3,npfix:2,fruta:3,palm:2},np:{pio:2,pfix:3,np:-1,npfix:0,fruta:0,palm:0},
 npfix:{pio:2,pfix:2,np:0,npfix:-1,fruta:1,palm:1},fruta:{pio:2,pfix:3,np:0,npfix:1,fruta:0,palm:1},palm:{pio:1,pfix:2,np:0,npfix:1,fruta:1,palm:-1}};
const harmPar=(a,b)=>a===b?-2:HARM[grupoDe(a)][grupoDe(b)];
function vizPrad(sc){if(sc._viz&&sc._viz.length===sc.covas.length)return sc._viz;const v=sc.covas.map(()=>[]);for(let i=0;i<sc.covas.length;i++)for(let j=i+1;j<sc.covas.length;j++){const a=sc.covas[i],b=sc.covas[j];if(Math.hypot(a.x-b.x,a.y-b.y)<2.6){v[i].push(j);v[j].push(i)}}sc._viz=v;return v}
function harmonia(mapa,sc){const v=vizPrad(sc),loc=mapa.map(()=>0);let soma=0,n=0;
 for(let i=0;i<mapa.length;i++){if(!mapa[i])continue;let s=0,k=0;for(const j of v[i]){if(!mapa[j])continue;const h=harmPar(mapa[i],mapa[j]);s+=h;k++;if(j>i){soma+=h;n++}}loc[i]=k?s/k:0}
 return{media:n?soma/n:0,loc,pares:n}}
const harmPct=m=>Math.round((m+2)/5*100);
function abrirMatriz(){const gs=Object.keys(GRUPOS),cor=v=>v>=3?'#2E7A2A':v>=2?'#5A9A3A':v>=1?'#9AC060':v===0?'#D8C890':'#C0503A';
 abrirInfo('Matriz de harmonia entre as espécies',`<p class="sm">Cada espécie pertence a um <b>grupo ecológico</b>. Plantas de grupos que se ajudam, lado a lado, crescem mais e morrem menos: a pioneira faz sombra para a não pioneira, a leguminosa aduba o solo, a frutífera atrai bichos que trazem sementes. Duas mudas da <b>mesma espécie</b> lado a lado valem −2.</p>
 <table class="est matriz"><tr><th></th>${gs.map(g=>`<th style="color:${GRUPOS[g].c}">${GRUPOS[g].n}</th>`).join('')}</tr>${gs.map(a=>`<tr><th style="color:${GRUPOS[a].c}">${GRUPOS[a].n}</th>${gs.map(b=>`<td style="background:${cor(HARM[a][b])};color:#1A1A10;text-align:center"><b>${HARM[a][b]>0?'+':''}${HARM[a][b]}</b></td>`).join('')}</tr>`).join('')}</table>
 <ul class="sm">${gs.map(g=>`<li><b style="color:${GRUPOS[g].c}">${GRUPOS[g].n}:</b> ${GRUPOS[g].t}</li>`).join('')}</ul>
 <p class="sm dim">Na prática dos viveiristas: alternar linhas de "preenchimento" (pioneiras, que fecham a copa rápido) com linhas de "diversidade" (não pioneiras, frutíferas e palmeiras).</p>`)}

/* ===== efeito no projeto: diversidade sempre conta; harmonia conta no plano avançado ===== */
{const ad0=adequacao;adequacao=function(pl){let S=ad0(pl);const c=composicao(pl);S+=Math.min(.12,Math.max(0,(c.n-8)*.012));
 if(pl.mapa){const sc=cenaDe(G.prad);if(sc.covas.length===pl.mapa.length)S+=.1*harmonia(pl.mapa,sc).media}return clamp(S,.4,1.5)}}
{const cp0=custoPlano;custoPlano=function(pl){return cp0(pl)+Object.values(pl.compraSp||{}).reduce((a,b)=>a+b,0)*CUSTO.muda}}
{const im0=implantar;implantar=function(){const P=G.prad,f0=P.fase;im0();if(P.fase==='acomp'&&f0!=='acomp'&&P.plano.mapa){const sc=cenaDe(P);P.mapa=P.plano.mapa.slice();P.harmLoc=harmonia(P.mapa,sc).loc.map(v=>Math.round(v*10)/10)}}}

/* ===== planejamento avançado ===== */
const PLAV={sel:null};
const custoConsultor=()=>Math.max(200,Math.round(G.prad.orc*.06/10)*10);
function paletaPrad(P){const est={};prontos().forEach(l=>est[l.sp]=(est[l.sp]||0)+l.qtd);const T=TIPOS_PRAD[P.tipo],boas=boasDe(P);
 const nat=Object.keys(SP).filter(s=>nativa(s,P.bioma)&&!SP[s].raro);const l=[...new Set([...Object.keys(est),...nat])];
 return{est,boas,lista:l.map(s=>({s,est:est[s]||0,compra:nat.includes(s),boa:boas.includes(s),fora:!nativa(s,P.bioma),g:grupoDe(s)})).sort((a,b)=>(b.boa-a.boa)||(Object.keys(GRUPOS).indexOf(a.g)-Object.keys(GRUPOS).indexOf(b.g))||SP[a.s].nome.localeCompare(SP[b.s].nome)),np:T.np}}
function sincPlano(pl,est,k){const cont={};pl.mapa.forEach(s=>{if(s)cont[s]=(cont[s]||0)+1});pl.usar={};pl.compraSp={};pl.compra=0;for(const s in cont){const n=cont[s]*k;pl.usar[s]=n;const c=Math.max(0,n-(est[s]||0));if(c)pl.compraSp[s]=c}}
function fundoPrad(sc){if(sc._fundo)return sc._fundo;const cv=document.createElement('canvas');cv.width=sc.W*TS;cv.height=sc.H*TS;const c=cv.getContext('2d'),s0=scene;scene=sc;
 try{for(let y=0;y<sc.H;y++)for(let x=0;x<sc.W;x++)drawTile(c,sc.t[y*sc.W+x],x,y);for(const o of sc.objs)if(o.k==='deco'){const X=o.x*TS,Y=o.y*TS;if(o.tipo==='grande'){blob(c,X+16,Y+14,14,11,'#1E4A22');blob(c,X+15,Y+12,12,9,'#2E6A2E')}else if(o.tipo==='taboa')R(c,'#5A8A3A',X+5,Y+3,5,9);else blob(c,X+8,Y+9,5,4,o.tipo==='pedra'?'#8A8678':o.tipo==='cupim'?'#A85A30':'#4A7A30')}}finally{scene=s0}
 sc._fundo=cv;return cv}
function desenhaPlano(cv,P,sc,pl){const c=cv.getContext('2d'),h=harmonia(pl.mapa,sc);c.imageSmoothingEnabled=false;c.drawImage(fundoPrad(sc),0,0);c.fillStyle='rgba(20,30,10,.18)';c.fillRect(0,0,cv.width,cv.height);
 sc.covas.forEach((cv2,i)=>{const X=Math.round(cv2.x*TS),Y=Math.round(cv2.y*TS),s=pl.mapa[i];
  if(!s){blob(c,X,Y,4,3,'#2A1608');blob(c,X,Y-1,3,2,'#4A2A12');return}
  const l=h.loc[i],anel=l>=1?'#6CE04A':l>=0?'#F2D040':'#F0503A';blob(c,X,Y-3,7,6,anel);const f=(FOLHA[s]||['','#3E8A44'])[1];blob(c,X,Y-3,6,5,tom(f,.7));blob(c,X,Y-4,5,4,f);R(c,GRUPOS[grupoDe(s)].c,X-1,Y-4,3,3);R(c,'#1A1A10',X-1,Y-4,3,1)});
}
function abrirPlanoAvancado(){const P=G.prad,pl=P.plano,sc=cenaDe(P),N=sc.covas.length,nec=mudasNec(pl),k=Math.max(1,Math.ceil(nec/N)),pal=paletaPrad(P);
 if(!pl.mapa||pl.mapa.length!==N)pl.mapa=Array(N).fill(null);if(!PLAV.sel||!pal.lista.some(x=>x.s===PLAV.sel))PLAV.sel=(pal.lista.find(x=>!x.fora)||{}).s||null;
 const conta=s=>pl.mapa.filter(x=>x===s).length,pode=(s,mais=1)=>{const it=pal.lista.find(x=>x.s===s);if(!it||it.fora)return false;return it.compra||(conta(s)+mais)*k<=it.est};
 const stats=()=>{const h=harmonia(pl.mapa,sc),ch=pl.mapa.filter(Boolean),sp=new Set(ch),pio=ch.filter(s=>['pio','pfix'].includes(grupoDe(s))).length;sincPlano(pl,pal.est,k);const custo=custoPlano(pl),compra=Object.values(pl.compraSp).reduce((a,b)=>a+b,0);
  return `<b>${ch.length}/${N}</b> covas · <b>${fmt(ch.length*k)}</b> de ${fmt(nec)} mudas (${k} por cova) · <b>${sp.size}</b> espécies · pioneiras <b>${ch.length?pct(pio/ch.length):'0%'}</b> · harmonia <b style="color:${h.media>=1?'#2E7A2A':h.media>=0?'#A07A10':'#B0301E'}">${ch.length?harmPct(h.media)+'%':'—'}</b><br>Compra de mudas: ${fmt(compra)} (${brl(compra*CUSTO.muda)}) · custo do plano <b>${brl(custo)}</b> de ${brl(P.orc)}${custo>P.orc?' <b style="color:#B0301E">passou do orçamento!</b>':''}`};
 SHEETFN.plvSel=ds=>{PLAV.sel=ds.s==='_apagar'?'_apagar':ds.s;abrirPlanoAvancado()};
 SHEETFN.plvLimpar=()=>{pl.mapa=Array(N).fill(null);abrirPlanoAvancado()};
 SHEETFN.plvMatriz=()=>abrirMatriz();
 SHEETFN.plvConsultor=()=>{const cc=custoConsultor();if(G.din<cc)return toast('Dinheiro insuficiente para o consultor.');gastar(cc);P.consultor=(P.consultor||0)+1;consultorPlano(P,pl,sc,pal,k);sfx('compra');log(`Contratou consultor para o plano do projeto (${brl(cc)}).`);abrirPlanoAvancado();toast('O consultor montou o plano: pioneiras e leguminosas alternadas com espécies da mata madura e frutíferas.',5000)};
 SHEETFN.plvUsar=()=>{sincPlano(pl,pal.est,k);fecharSheet();telaPlano()};
 sheet(`Planejamento avançado: ${TIPOS_PRAD[P.tipo].n}`,`<p class="sm">Vista de cima da área. Escolha uma espécie embaixo e toque nas covas. Cada cova representa <b>${k} mudas</b>. O anel mostra a harmonia com as vizinhas: <b style="color:#3A9A2A">verde</b> boa, <b style="color:#A07A10">amarelo</b> neutra, <b style="color:#B0301E">vermelho</b> ruim.</p>
 <div class="plv"><canvas id="plvc" width="${sc.W*TS}" height="${sc.H*TS}"></canvas></div><p class="sm" id="plvst">${stats()}</p>
 <div class="row"><button class="y" data-fn="plvUsar">Usar este plano</button><button data-fn="plvConsultor" ${G.din<custoConsultor()?'disabled':''}>Contratar consultor · ${brl(custoConsultor())}</button><button data-fn="plvMatriz">Matriz de harmonia</button><button data-fn="plvLimpar">Limpar</button></div>
 <div class="plpal">${[{s:'_apagar'}].concat(pal.lista).map(it=>it.s==='_apagar'?`<button data-fn="plvSel" data-s="_apagar" class="${PLAV.sel==='_apagar'?'y':''}">✕ Tirar muda</button>`:
  `<button data-fn="plvSel" data-s="${it.s}" class="${PLAV.sel===it.s?'y':''}" ${it.fora?'disabled':''}>${ico('muda',it.s)} ${SP[it.s].nome}<span class="sm" style="color:${GRUPOS[it.g].c}"> ● ${GRUPOS[it.g].n}</span><span class="sm dim">${it.est?`${fmt(it.est)} no viveiro`:''}${it.est&&it.compra?' · ':''}${it.compra?'compra':''}${it.boa?' · boa aqui':''}${it.fora?' · outro bioma':''} · ${conta(it.s)} covas</span></button>`).join('')}</div>`);
 const cv=document.getElementById('plvc');desenhaPlano(cv,P,sc,pl);
 cv.onclick=ev=>{ev.stopPropagation();const r=cv.getBoundingClientRect(),x=(ev.clientX-r.left)/r.width*cv.width,y=(ev.clientY-r.top)/r.height*cv.height;let best=-1,bd=14*14;
  sc.covas.forEach((c2,i)=>{const d=(c2.x*TS-x)**2+(c2.y*TS-4-y)**2;if(d<bd){bd=d;best=i}});if(best<0)return;
  if(PLAV.sel==='_apagar'||pl.mapa[best]===PLAV.sel)pl.mapa[best]=null;else if(PLAV.sel){if(!pode(PLAV.sel))return toast(`Não há mudas prontas de ${SP[PLAV.sel].nome} suficientes no viveiro.`,3000);pl.mapa[best]=PLAV.sel}
  sfx('pop');desenhaPlano(cv,P,sc,pl);document.getElementById('plvst').innerHTML=stats();
  const b=document.querySelector(`#sheet [data-s="${PLAV.sel}"] .dim`);if(b&&PLAV.sel!=='_apagar'){const it=pal.lista.find(x=>x.s===PLAV.sel);b.textContent=`${it.est?`${fmt(it.est)} no viveiro`:''}${it.est&&it.compra?' · ':''}${it.compra?'compra':''}${it.boa?' · boa aqui':''} · ${conta(PLAV.sel)} covas`}}}
// o consultor: linhas de preenchimento (pioneiras) alternadas com linhas de diversidade, espécies variadas, sem repetir vizinha,
// prefere o que você já tem no viveiro e as espécies boas para a área; depois troca covas de lugar enquanto a harmonia melhorar.
function consultorPlano(P,pl,sc,pal,k){const N=sc.covas.length,v=vizPrad(sc),usa={},ok=pal.lista.filter(it=>!it.fora&&(!pal.np||!['pio','pfix'].includes(it.g)));if(!ok.length)return;
 const ordem=sc.covas.map((c,i)=>i).sort((a,b)=>sc.covas[a].y-sc.covas[b].y||sc.covas[a].x-sc.covas[b].x),linhas=[...new Set(sc.covas.map(c=>c.y.toFixed(1)))].sort((a,b)=>a-b);
 const papel=i=>{if(pal.np)return 'div';const c=sc.covas[i],li=linhas.indexOf(c.y.toFixed(1)),col=Math.round((c.x-5.5)/1.4);return (li+col)%2?'div':'pre'};
 const mapa=Array(N).fill(null),cap=it=>it.compra?1e9:Math.floor(it.est/k);
 for(const i of ordem){let best=null,bs=-1e9;for(const it of ok){if((usa[it.s]||0)>=cap(it))continue;const pre=['pio','pfix'].includes(it.g);let s=(papel(i)==='pre')===pre?2.5:-1;
   for(const j of v[i])if(mapa[j])s+=harmPar(it.s,mapa[j]);s+=it.boa?1.2:0;s+=3.5/(1+(usa[it.s]||0))-((usa[it.s]||0)>N/6?2:0);s-=(it.est<((usa[it.s]||0)+1)*k)?.5:0;s+=Math.random()*.2;if(s>bs){bs=s;best=it}}
  if(best){mapa[i]=best.s;usa[best.s]=(usa[best.s]||0)+1}}
 let h=harmonia(mapa,sc).media;for(let it=0;it<600;it++){const a=Math.floor(Math.random()*N),b=Math.floor(Math.random()*N);if(mapa[a]===mapa[b])continue;[mapa[a],mapa[b]]=[mapa[b],mapa[a]];const h2=harmonia(mapa,sc).media;if(h2>=h)h=h2;else[mapa[a],mapa[b]]=[mapa[b],mapa[a]]}
 pl.mapa=mapa;sincPlano(pl,pal.est,k)}
// botão no plano normal; mexer nas quantidades à mão desfaz o mapa
{const tp0=telaPlano;telaPlano=function(){tp0();const P=G.prad,pl=P.plano,sh=document.getElementById('sheet');if(!pl||sh.hidden)return;
 SHEETFN.planAv=()=>abrirPlanoAvancado();SHEETFN.matriz=()=>abrirMatriz();
 const a0=SHEETFN.auto;if(a0&&!a0._v15){SHEETFN.auto=()=>{delete pl.mapa;delete pl.compraSp;a0()};SHEETFN.auto._v15=1}
 sh.querySelectorAll('input.qtdm').forEach(inp=>{const o=inp.onchange;inp.onchange=e=>{delete pl.mapa;delete pl.compraSp;o&&o.call(inp,e)}});
 const alvo=sh.querySelector('[data-fn="auto"]');if(!alvo)return;const sc=cenaDe(P),ch=pl.mapa?pl.mapa.filter(Boolean).length:0;
 alvo.closest('.row').insertAdjacentHTML('afterend',`<div class="card"><b>Planejamento avançado (opcional)</b><span class="sm">Veja a área de cima e escolha a espécie de cada uma das ${sc.covas.length} covas. A combinação entre vizinhas (matriz de harmonia) e a variedade de espécies melhoram o resultado. Um consultor pode montar o plano por ${brl(custoConsultor())}.</span>
  ${ch?`<span class="sm">Plano avançado ativo: <b>${ch}</b> covas · harmonia <b>${harmPct(harmonia(pl.mapa,sc).media)}%</b>${pl.compraSp&&Object.keys(pl.compraSp).length?` · compra ${fmt(Object.values(pl.compraSp).reduce((a,b)=>a+b,0))} mudas`:''}</span>`:''}
  <div class="row"><button class="y" data-fn="planAv">${ch?'Editar o plano cova por cova':'Planejar cova por cova'}</button><button data-fn="matriz">Ver a matriz de harmonia</button></div></div>`)}}
// painel do projeto: mostra a harmonia do plantio
{const pp0=painelPrad;painelPrad=function(){pp0();const P=G.prad;if(!P||!P.mapa||P.fase==='diagnostico'||P.fase==='plano')return;const sh=document.getElementById('sheet');if(sh.hidden)return;const sc=cenaDe(P);
 sh.querySelector('.bb')?.insertAdjacentHTML('afterbegin',`<p class="sm">Plantio planejado cova por cova: <b>${new Set(P.mapa.filter(Boolean)).size}</b> espécies · harmonia <b>${harmPct(harmonia(P.mapa,sc).media)}%</b>${P.consultor?' (com consultor)':''}</p>`)}}
