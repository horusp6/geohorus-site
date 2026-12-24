"use strict";
/* ---------- projetos de restauração ecológica — PRAD (versão 1.3.0) ----------
   Inspirado na IN Ibama nº 14/2024 (diagnóstico, métodos, cronograma, monitoramento com indicadores)
   e nos indicadores da Resolução SMA-SP nº 32/2014 (cobertura do solo com nativas, densidade e riqueza
   de regenerantes, classificados como crítico, mínimo ou adequado). Tudo simplificado e em escala de jogo:
   cada projeto é uma área de 0,2 ha, com 10 semanas de acompanhamento (1 semana = 7 dias do jogo).
   Etapas: 1) aceitar o contrato  2) diagnóstico em campo  3) planejar dentro do orçamento
           4) implantar  5) manutenção semanal (capina, formigas, replantio)  6) monitorar e receber. */
const AREA_HA=.2,SEMANAS_PRAD=10;
const TIPOS_PRAD={
 borda:{n:'Pasto vizinho à mata',nv:3,orc:1800,cor:'g',txt:'Pasto abandonado encostado num fragmento de mata. Muitas plantinhas nativas já nascem sozinhas.',
  f:()=>({compact:'média',fert:'média',acido:false,umid:'normal',mato:ri(50,70),form:ri(20,45),gado:Math.random()<.8,regen:'alta',erosao:'nenhuma',frag:'perto'}),boas:['embauba','aroeira','angico','ipe','cedro','jucara','jatoba','paubrasil'],gM:2,gF:.8},
 ciliar:{n:'Mata ciliar do ribeirão',nv:3,orc:3600,cor:'g',rio:1,txt:'Margem de rio sem mata (APP). Parte do terreno encharca, a margem desbarranca e o gado desce para beber.',
  f:()=>({compact:'média',fert:'média',acido:false,umid:'encharcado na margem',mato:ri(55,75),form:ri(20,40),gado:Math.random()<.75,regen:'média',erosao:'sulcos na margem',frag:Math.random()<.5?'perto':'longe'}),boas:['inga','guanandi','embauba','aroeira','caixeta','jeriva','cedro','pitanga'],gM:2.5,gF:.7},
 enriq:{n:'Capoeira para enriquecer',nv:4,orc:2000,cor:'m',txt:'Mata nova (capoeira) com poucas espécies. A ideia é plantar árvores da mata madura à sombra.',
  f:()=>({compact:'baixa',fert:'média',acido:false,umid:'normal',mato:ri(15,30),form:ri(15,35),gado:false,regen:'média',erosao:'nenhuma',frag:'perto',sombra:true}),boas:['jequitiba','jequitibabranco','jucara','jatoba','paubrasil','cedro','peroba','canelapreta','sapucaia','bicuiba','grumixama','brauna','imbuia','sassafras'],np:1,gM:1,gF:.6},
 pasto:{n:'Pasto degradado',nv:5,orc:4200,cor:'c',txt:'Anos de gado e fogo: solo duro, braquiária alta e muito formigueiro. Quase nada nasce sozinho.',
  f:()=>({compact:'alta',fert:'baixa',acido:true,umid:'normal',mato:ri(80,95),form:ri(55,80),gado:Math.random()<.4,regen:'baixa',erosao:'laminar',frag:'longe'}),boas:['embauba','angico','guapuruvu','mulungu','inga','aroeira','ipe','cedro','barbatimao','baru'],gM:3,gF:1.4},
 mina:{n:'Antiga cascalheira',nv:7,orc:5500,cor:'e',txt:'Área de mineração abandonada: solo exposto, sem matéria orgânica, com voçorocas. O desafio mais difícil.',
  f:()=>({compact:'alta',fert:'muito baixa',acido:true,umid:'seco',mato:ri(10,20),form:ri(10,30),gado:false,regen:'muito baixa',erosao:'voçorocas',frag:'longe'}),boas:['angico','mulungu','inga','guapuruvu','catingueira','barbatimao','embauba','aroeirasertao'],gM:1,gF:.5}
};
const CUSTO={cerca:500,rocada:150,subsolagem:350,calcario:150,adQuim:.8,adOrg:1.5,verde:150,topsoil:450,isca:100,galharia:180,irrig:250,plantio:.6,muda:6};
const METODO={total:{n:'Plantio total',t:'Mudas na área toda, em linhas.'},conducao:{n:'Condução da regeneração',t:'Proteger e ajudar o que nasce sozinho, com poucas mudas de enriquecimento.'},linhas:{n:'Enriquecimento em linhas',t:'Mudas de árvores da mata madura, em linhas abertas na capoeira.'},nucleacao:{n:'Nucleação',t:'Ilhas de mudas, galharia e poleiros que atraem bichos e sementes.'}};
const ESPAC={'2x2':2500,'3x2':1667,'3x3':1111};
const POT={'muito baixa':.2,baixa:.6,'média':2,alta:6};
const CHECK=[{sem:3,cob:[10,25],reg:[50,150],esp:[2,4]},{sem:6,cob:[25,45],reg:[200,450],esp:[4,8]},{sem:10,cob:[45,70],reg:[500,1000],esp:[8,12]}];
// Em áreas muito degradadas a regeneração natural é mais lenta: as metas de regenerantes e espécies são proporcionais.
const FATOR_REG={borda:1,ciliar:.7,enriq:.6,pasto:.3,mina:.2},FATOR_ESP={borda:1,ciliar:.8,enriq:.8,pasto:.6,mina:.5},COB_BASE={enriq:.55,borda:.1};
const metaDe=c=>{const t=G.prad.tipo,fr=FATOR_REG[t],fe=FATOR_ESP[t];return{sem:c.sem,cob:c.cob,reg:c.reg.map(v=>Math.round(v*fr)),esp:c.esp.map(v=>Math.max(1,Math.round(v*fe)))}};
const ehP=s=>SP[s].g==='P';

/* ---------- contratos ---------- */
function ofertasPrad(){if(!G.pradOfertas||G.pradOfertas.dia!==Math.floor(G.dia/7)){const tipos=Object.keys(TIPOS_PRAD).filter(k=>G.nivel>=TIPOS_PRAD[k].nv);G.pradOfertas={dia:Math.floor(G.dia/7),lista:tipos.sort(()=>Math.random()-.5).slice(0,3).map(k=>({tipo:k,bioma:sorteiaBioma(k),cliente:pick(['Fazenda Santa Clara','Prefeitura (APP urbana)','Comitê da bacia','Mineradora (PRAD exigido pelo Ibama)','Sítio do Seu Lauro','Usina (compensação ambiental)','Parque estadual']),orc:Math.round(TIPOS_PRAD[k].orc*rnd(.9,1.15)/10)*10}))}}return G.pradOfertas.lista}
function aceitarPrad(o){const T=TIPOS_PRAD[o.tipo];G.prad={tipo:o.tipo,bioma:o.bioma||'Mata Atlântica',fimSem:SEMANAS_PRAD,prorrog:0,orient:[],erradas:0,cliente:o.cliente,orc:o.orc,seed:ri(1,99999),f:T.f(),diag:{},fase:'diagnostico',ini:G.dia,sem:0,checks:[],gasto:0,
  vivas:0,plantadas:0,alt:0,mato:0,form:0,regen:0,riq:0,fauna:0,mortas:0,S:1,plano:null,capinaSem:{}};
 G.prad.mato=G.prad.f.mato;G.prad.form=G.prad.f.form;SCN.prad=buildPrad();G.din+=o.orc;log(`Contrato de restauração: ${T.n} (${o.cliente}). Orçamento recebido: ${brl(o.orc)}.`,'good');sfx('venda');
 if(G.pradOfertas)G.pradOfertas.lista=G.pradOfertas.lista.filter(x=>x!==o)}
function abrirPrad(){
 if(G.nivel<3)return sheet('Projetos de restauração',`<p>Projetos de restauração ecológica (PRAD) abrem no <b>nível 3</b>. Neles você diagnostica uma área degradada, planeja e planta as mudas, cuida da área toda semana e acompanha os indicadores até a mata voltar.</p>`);
 const P=G.prad;
 if(P&&P.fase!=='fim')return painelPrad();
 SHEETFN.aceitar=ds=>{const o=ofertasPrad()[+ds.i];if(!o)return;aceitarPrad(o);painelPrad()};
 sheet('Projetos de restauração',`<p class="sm">Clientes contratam o viveiro para recuperar áreas degradadas. Você recebe o <b>orçamento</b> na hora, gasta com o que achar necessário e fica com o que sobrar. No fim do acompanhamento, ganha um <b>bônus de até 50%</b> conforme o resultado dos indicadores.</p>
 ${P&&P.fase==='fim'?`<div class="card"><b>Último projeto: ${TIPOS_PRAD[P.tipo].n}</b><span class="sm">${P.resultado}</span></div>`:''}
 <div class="grid">${ofertasPrad().map((o,i)=>{const T=TIPOS_PRAD[o.tipo];return `<div class="card"><h3>${T.n}</h3><span class="sm dim">${esc(o.cliente)}</span><p class="sm">${T.txt}</p><div><b class="px">${brl(o.orc)}</b> de orçamento · ${AREA_HA.toLocaleString('pt-BR')} ha · ${SEMANAS_PRAD} semanas</div><button class="y" data-fn="aceitar" data-i="${i}" ${!tem('enxada')?'disabled':''}>Aceitar contrato</button></div>`}).join('')||'<p class="dim sm">Nenhum projeto nesta semana.</p>'}</div>
 ${tem('enxada')?'':'<p class="aviso">Você precisa de uma enxada (catálogo) para cuidar das áreas.</p>'}<p class="sm dim">Novas ofertas toda semana. Um projeto por vez.</p>`);
}

/* ---------- a área do projeto ---------- */
const DIAG={solo:{n:'Solo',x:8,y:9},agua:{n:'Umidade',x:5,y:15},mato:{n:'Mato e capim',x:15,y:5},form:{n:'Formigas',x:22,y:13},gado:{n:'Gado e cerca',x:27,y:6},regen:{n:'Regeneração natural',x:24,y:17},erosao:{n:'Erosão',x:12,y:17}};
function buildPrad(){const P=G.prad,T=TIPOS_PRAD[P.tipo],W=32,Hh=22,sc=novaCena('prad',W,Hh,T.cor==='m'?'m':T.cor==='e'?'e':T.cor==='c'?'c':'g'),t=sc.t,r=mulberry(P.seed);
 for(let y=1;y<Hh-1;y++)for(let x=1;x<W-1;x++){const h=r();if(P.tipo==='mina'&&h<.25)t[y*W+x]='j';if(P.tipo==='pasto'&&h<.18)t[y*W+x]='e';if(P.tipo==='borda'&&x>26)t[y*W+x]='n';if(P.tipo==='enriq'&&h<.3)t[y*W+x]='n'}
 if(T.rio)for(let y=1;y<Hh-1;y++){for(let x=W-5;x<W-1;x++)t[y*W+x]=x>=W-3?'w':'B'}
 if(P.tipo==='borda')for(let y=1;y<Hh-1;y++)t[y*W+W-2]='T';
 for(const y of [10,11])t[y*W]='p';for(let x=1;x<6;x++){t[10*W+x]='p';t[11*W+x]='p'}
 sc.labels=[['◄ VIVEIRO',3,9.6]];sc.saidas=[{teste:x=>x<.45,ir:()=>{irZona('viveiro',1.4,7.6,'right')}}];
 const decos=P.tipo==='enriq'?[['grande',2,2,26]]:P.tipo==='mina'?[['pedra',1,1,30]]:P.tipo==='borda'?[['grande',2,2,6,(ch,x)=>x>24],['arbusto',1,1,10]]:[['arbusto',1,1,8]];
 const s=prepararCena(sc,r,{especies:[],inicio:[[0,10],[0,11]],aberturas:[10*W,11*W],decos,perigos:[]});
 s.covas=[];for(let j=0;j<7;j++)for(let i=0;i<14;i++)s.covas.push({x:7+i*1.4+(j%2)*.7,y:3.6+j*2.3,o:H(i*7+P.seed,j*13)%1000});s.covas.sort((a,b)=>a.o-b.o);
 return s}
OBJ_DIN.push(()=>{const P=G.prad;if(!P||scene.nome!=='prad'||!SCN.prad)return[];const r=[];
 if(P.fase==='diagnostico'||P.fase==='plano')for(const k in DIAG){if(k==='erosao'&&P.f.erosao==='nenhuma')continue;r.push({k:'diag',d:k,x:DIAG[k].x,y:DIAG[k].y,w:1,h:1,act:1})}
 if(P.fase==='acomp'){const nM=Math.round(P.mato/100*20),nF=Math.round(P.form/100*7);
  for(let i=0;i<nM;i++){const h=H(i*31+P.seed,i*7);const q=posLivrePrad(6+h%22,3+(h>>>6)%15);r.push({k:'mato',i,x:q[0],y:q[1],w:1,h:1,act:1})}
  for(let i=0;i<nF;i++){const h=H(i*17+P.seed,i*29+5);const q=posLivrePrad(5+h%24,3+(h>>>5)%16);r.push({k:'formig',i,x:q[0],y:q[1],w:1,h:1,act:1})}
  if(P.f.gado&&!P.plano.cerca)r.push({k:'vaca',x:20+Math.round(Math.sin(G.dia+G.hora/120)*5),y:8+Math.round(Math.cos(G.hora/90)*3),w:1,h:1,act:1})}
 r.push({k:'placaprad',x:4,y:8,w:1,h:1,act:1});return r});

DESENHO_OBJ.diag=(c,o,t)=>{const X=o.x*TS,Y=o.y*TS,f=G.prad.diag[o.d];R(c,'#5A3414',X+7,Y,2,15);R(c,f?'#3E8A44':'#F2C230',X+2,Y-6,12,7);R(c,'#FFF4D6',X+4,Y-4,8,1);if(!f&&Math.floor(t*3)%2)R(c,'#E8402A',X+12,Y-8,3,3)};
ROTULO_OBJ.diag=o=>`Avaliar: ${DIAG[o.d].n.toLowerCase()}${G.prad.diag[o.d]?' ✓':''}`;
ACAO_OBJ.diag=o=>{const P=G.prad,f=P.f,k=o.d;if(!cansa(3))return;passaTempo(20);usar(k==='solo'&&tem('trado')?'trado':'lupa');sfx('pop');P.diag[k]=1;ganhaXP(3);
 const txt={solo:tem('trado')?`Com o trado você tira amostras: compactação <b>${f.compact}</b>, fertilidade <b>${f.fert}</b>${f.acido?', solo <b>ácido</b> (pede calcário)':''}.`:`O solo parece ${f.compact==='alta'?'muito duro':f.compact==='média'?'firme':'fofo'}. Sem um <b>trado de solo</b> não dá para saber a fertilidade.`,
  agua:`Umidade: <b>${f.umid}</b>.${f.umid==='seco'?' Mudas vão sofrer na seca: pense em irrigação de salvamento.':f.umid.includes('encharcado')?' Na margem, só espécies que aguentam encharcamento.':''}`,
  mato:`Mato e capim cobrem cerca de <b>${f.mato}%</b> da área${f.mato>60?' (braquiária fechada: precisa roçar e capinar sempre)':''}.`,
  form:`Formigueiros: infestação <b>${f.form>55?'alta':f.form>30?'média':'baixa'}</b>.${f.form>30?' Faça o controle antes de plantar.':''}`,
  gado:f.gado?'Rastros, esterco e capim pisoteado: <b>tem gado</b> entrando na área. Sem cerca, ele come e pisoteia as mudas.':'Nenhum sinal de gado. <b>Cerca não é necessária.</b>',
  regen:`Plantinhas nativas nascendo sozinhas: potencial de regeneração <b>${f.regen}</b>. Fragmento de mata <b>${f.frag}</b>.`,
  erosao:`Erosão: <b>${f.erosao}</b>.${f.erosao==='voçorocas'?' Sem matéria orgânica e cobertura do solo, quase nada pega.':''}`}[k];
 sheet(`Diagnóstico: ${DIAG[k].n}`,`<p>${txt}</p><p class="sm dim">Itens avaliados: ${Object.keys(P.diag).length} de ${Object.keys(DIAG).filter(d=>d!=='erosao'||f.erosao!=='nenhuma').length}.</p>`,[{t:'Anotar',cls:'y',f:()=>fecharSheet()}])};
DESENHO_OBJ.mato=(c,o,t)=>{const X=o.x*TS,Y=o.y*TS;for(let i=0;i<6;i++){const b=Math.round(Math.sin(t*2+i+o.i)*1);R(c,i%2?'#8AA040':'#6A8A30',X+2+i*2+b,Y+2+(i%3),1,13-(i%3))}R(c,'#C8C070',X+4,Y+1,2,2)};
ROTULO_OBJ.mato=()=>tem('enxada')||tem('enxadaaco')?'Capinar (enxada)':'Capim alto (precisa de enxada)';
ACAO_OBJ.mato=o=>{if(!tem('enxada')&&!tem('enxadaaco'))return toast('Compre uma enxada na Agropecuária.');if(!cansa(tem('enxadaaco')?1.5:3))return;passaTempo(8);sfx('capina');const P=G.prad;P.mato=Math.max(0,P.mato-100/20);P.capinaSem[P.sem]=(P.capinaSem[P.sem]||0)+1;G.est.capinas=(G.est.capinas||0)+1;ganhaXP(1)};
DESENHO_OBJ.formig=(c,o,t)=>{const X=o.x*TS,Y=o.y*TS;blob(c,X+8,Y+12,6,3,'#A8683A');blob(c,X+8,Y+11,4,2,'#C8884A');for(let k=0;k<4;k++){R(c,'#3A1A0A',X+3+((t*10+k*5)%10),Y+13+(k%2),2,1)}};
ROTULO_OBJ.formig=()=>`Formigueiro: aplicar isca (${G.bolsa.isca||0} na mochila)`;
ACAO_OBJ.formig=()=>{if(!(G.bolsa.isca>0))return toast('Sem isca formicida na mochila. Compre no mercadinho (mochila).',3500);if(!cansa(2))return;G.bolsa.isca--;passaTempo(6);sfx('pop');burst(G.px*TS,G.py*TS,8,['#C8884A','#3A1A0A'],{up:20});G.prad.form=Math.max(0,G.prad.form-100/7);ganhaXP(2);toast('Isca aplicada no formigueiro.')};
DESENHO_OBJ.vaca=(c,o,t)=>{const x=o.x*TS,y=o.y*TS+12,p=Math.floor(t*2)%2;R(c,'rgba(0,0,0,.2)',x-2,y,18,3);R(c,'#F0ECE0',x,y-10,14,8);R(c,'#3A2A1A',x+3,y-9,4,4);R(c,'#3A2A1A',x+9,y-8,3,3);R(c,'#F0ECE0',x+12,y-13,5,5);R(c,'#E8A0A0',x+15,y-10,2,2);R(c,'#3A2A1A',x+1,y-2,2,3+p);R(c,'#3A2A1A',x+11,y-2,2,3-p)};
ROTULO_OBJ.vaca=()=>'Gado dentro da área!';ACAO_OBJ.vaca=()=>toast('O gado come e pisoteia as mudas. Só uma cerca resolve.',3500);
DESENHO_OBJ.placaprad=(c,o)=>{const X=o.x*TS,Y=o.y*TS;comContorno(c,X+8,Y+15,cc=>{R(cc,'#5A3414',X+7,Y-6,2,21);R(cc,'#3E8A44',X-2,Y-14,20,10);R(cc,'#FFF4D6',X,Y-12,16,1);R(cc,'#FFF4D6',X,Y-9,10,1);R(cc,'#F2C230',X+12,Y-9,3,3)},'#2A1A0C')};
ROTULO_OBJ.placaprad=()=>'Placa do projeto: plano e indicadores';ACAO_OBJ.placaprad=()=>painelPrad();
// mudas plantadas, regenerantes, cerca e poleiros (desenhados por cima do chão)
function drawPradArea(c,t){if(scene.nome!=='prad'||!G.prad||!SCN.prad)return;const P=G.prad,sc=SCN.prad;
 if(P.plano&&P.plano.cerca){c.fillStyle='#7A5A3A';for(let x=5;x<29;x++){c.fillRect(x*TS,2*TS,TS,1);c.fillRect(x*TS,20*TS,TS,1);if(x%2===0){c.fillRect(x*TS,2*TS-4,2,8);c.fillRect(x*TS,20*TS-4,2,8)}}for(let y=2;y<20;y++){c.fillRect(5*TS,y*TS,1,TS);c.fillRect(29*TS,y*TS,1,TS)}}
 if(P.plano&&P.plano.galharia)for(let i=0;i<5;i++){const x=(9+i*4)*TS,y=(5+(i%3)*5)*TS;R(c,'#6A4A2A',x,y+8,14,3);R(c,'#8A6A3A',x+2,y+6,10,2);R(c,'#5A3A1A',x+6,y-14,2,22);R(c,'#5A3A1A',x+2,y-14,10,2)}
 if(P.fase==='acomp'||P.fase==='fim')drawPlantioPrad(c,t); // versão 1.5.0: árvores desenhadas por estágio (prad2.js)
}

/* ---------- painel do projeto: diagnóstico, plano, indicadores ---------- */
function painelPrad(){const P=G.prad,T=TIPOS_PRAD[P.tipo];
 if(P.fase==='diagnostico'||P.fase==='plano')return telaPlano();
 const ind=indicadores(),prox0=CHECK.find(c=>c.sem>P.sem),prox=prox0&&metaDe(prox0),fim=metaDe(CHECK[2]);
 const linha=(n,v,lim,un)=>{const cl=v>=lim[1]?'g':v>=lim[0]?'y':'r';return `<span>${n}</span><div class="meter"><i style="width:${Math.min(100,v/lim[1]*100)}%;background:${cl==='g'?'#2E7A2A':cl==='y'?'#D8A010':'#B0301E'}"></i></div><span class="tag ${cl}">${fmt(v)}${un} · ${cl==='g'?'adequado':cl==='y'?'mínimo':'crítico'}</span>`};
 SHEETFN.ir=()=>{fecharSheet();viajar('prad')};SHEETFN.replantar=()=>replantar();SHEETFN.cercaJa=()=>{if(P.plano.cerca||G.din<CUSTO.cerca)return;gastar(CUSTO.cerca);P.plano.cerca=true;sfx('compra');log('Projeto: cerca construída depois do plantio.');painelPrad()};
 sheet(`${T.n}`,`<p class="sm">${esc(P.cliente)} · bioma <b>${P.bioma}</b> · semana <b>${Math.min(P.sem,P.fimSem)} de ${P.fimSem}</b>${P.prorrog?` <span class="tag r">prorrogado ${P.prorrog}×</span>`:''} · ${METODO[P.plano.metodo].n}${P.fase==='fim'?' · <b>concluído</b>':''}</p>
 <h3>Indicadores${prox?` (próxima vistoria na semana ${prox.sem})`:''}</h3><div class="ind">${linha('Cobertura do solo',ind.cob,(prox||fim).cob,'%')}${linha('Regenerantes',ind.reg,(prox||fim).reg,'/ha')}${linha('Espécies regenerantes',ind.esp,(prox||fim).esp,'')}</div>
 <p class="sm dim">Metas da vistoria${prox?` da semana ${prox.sem}`:' final'}: cobertura ${(prox||fim).cob[1]}%, ${fmt((prox||fim).reg[1])} regenerantes/ha e ${(prox||fim).esp[1]} espécies para "adequado".</p>
 <div class="grid"><div class="card"><span class="sm dim">Mudas vivas</span><b class="px">${fmt(P.vivas)} de ${fmt(P.plantadas)}</b><span class="sm">altura média ${P.alt.toFixed(1).replace('.',',')} m</span></div>
 <div class="card"><span class="sm dim">Mato</span><div class="meter"><i style="width:${P.mato}%;background:${P.mato>55?'#B0301E':'#6A9A3A'}"></i></div><span class="sm">${P.mato>55?'Alto! Capine logo: as mudas pequenas morrem sufocadas.':'Sob controle.'}</span></div>
 <div class="card"><span class="sm dim">Formigas</span><div class="meter"><i style="width:${P.form}%;background:${P.form>40?'#B0301E':'#6A9A3A'}"></i></div><span class="sm">${P.form>40?'Muitos formigueiros: use isca.':'Sob controle.'}</span></div>
 <div class="card"><span class="sm dim">Bichos vistos</span><b class="px">${fmt(P.fauna)}</b><span class="sm">aves e outros dispersores que trazem sementes.</span></div></div>
 ${P.erradas>0?`<p class="aviso"><b>Advertência do órgão ambiental:</b> ${fmt(P.erradas)} mudas de espécies que não são do bioma ${P.bioma}. Retire-as com a enxada (marcadas com X vermelho na área).</p>`:''}${P.orient&&P.orient.length?`<h3>Orientações do órgão ambiental</h3><ul class="sm">${P.orient.map(o=>`<li>${o.feito?'✓ ':''}${ORIENT[o.k].t}</li>`).join('')}</ul>`:''}${P.fase==='acomp'&&!P.plano.cerca?`<div class="row"><button data-fn="cercaJa" ${G.din<CUSTO.cerca?'disabled':''}>Construir cerca agora · ${brl(CUSTO.cerca)}</button></div>`:''}
 ${P.checks.length?`<h3>Vistorias</h3>${P.checks.map(c=>`<p class="sm">Semana ${c.sem}: cobertura ${c.cob}% · ${fmt(c.reg)} regenerantes/ha · ${c.esp} espécies → <b>${c.res}</b></p>`).join('')}`:''}
 ${P.fase==='acomp'?`<div class="row">${scene.nome!=='prad'?'<button class="y" data-fn="ir">Ir para a área (−5 energia)</button>':''}<button data-fn="replantar" ${P.vivas>=P.plantadas*.97?'disabled':''}>Replantar mortas (usa mudas prontas do viveiro)</button></div>
 <p class="sm dim">Toda semana: vá à área, capine o mato (enxada) e ponha isca nos formigueiros. Nas primeiras semanas, mato alto mata as mudas pequenas.</p>`:`<p>${P.resultado}</p>`}`);
}
function indicadores(){const P=G.prad,dens=P.vivas/AREA_HA,r=.5*P.alt,cobP=1-Math.exp(-dens*Math.PI*r*r/10000),cobR=Math.min(.4,P.regen/2500),base=COB_BASE[P.tipo]||0;
 return{cob:Math.round((1-(1-base)*(1-cobP)*(1-cobR))*100),reg:Math.round(P.regen),esp:Math.round(P.riq)}}

function telaPlano(){const P=G.prad,T=TIPOS_PRAD[P.tipo],f=P.f,d=P.diag,pl=P.plano||(P.plano={metodo:P.tipo==='enriq'?'linhas':P.tipo==='borda'?'conducao':'total',espac:'3x2',preparo:'rocada',calcario:false,adubo:'quimico',verde:false,topsoil:false,cerca:false,isca:true,galharia:false,irrig:false,compra:0,usar:{}});
 const nec=mudasNec(pl),pr=prontos(),porSp={};pr.forEach(l=>porSp[l.sp]=(porSp[l.sp]||0)+l.qtd);
 const custo=custoPlano(pl),tot=Object.values(pl.usar).reduce((a,b)=>a+b,0)+pl.compra,comp=composicao(pl);
 const ver=k=>d[k]?'':' <span class="tag">?</span>',opt=(k,v,t,c)=>`<button data-fn="pl" data-k="${k}" data-v="${v}" class="${String(pl[k])===String(v)?'y':''}">${t}${c!=null?` · ${brl(c)}`:''}</button>`;
 SHEETFN.pl=ds=>{let v=ds.v;if(v==='true')v=true;else if(v==='false')v=false;pl[ds.k]=v;telaPlano()};
 SHEETFN.ir=()=>{fecharSheet();viajar('prad')};
 SHEETFN.auto=()=>{pl.usar={};let falta=nec;for(const s of Object.keys(porSp).sort((a,b)=>(T.boas.includes(b)?1:0)-(T.boas.includes(a)?1:0))){const k=Math.min(porSp[s],Math.ceil(nec/Math.max(4,Object.keys(porSp).length)),falta);if(k>0){pl.usar[s]=k;falta-=k}}pl.compra=Math.max(0,falta);telaPlano()};
 SHEETFN.implantar=()=>implantar();
 sheet(`Plano: ${T.n}`,`<p class="sm">${esc(P.cliente)} · orçamento <b>${brl(P.orc)}</b> · ${AREA_HA.toLocaleString('pt-BR')} ha. ${scene.nome==='prad'?'':'<button data-fn="ir">Ir para a área fazer o diagnóstico</button>'}</p>
 <h3>Diagnóstico (${Object.keys(d).length} itens avaliados)</h3><p class="sm">Solo: ${d.solo?`compactação ${f.compact}${tem('trado')?`, fertilidade ${f.fert}${f.acido?', ácido':''}`:''}`:'?'} · Umidade: ${d.agua?f.umid:'?'} · Mato: ${d.mato?f.mato+'%':'?'} · Formigas: ${d.form?(f.form>55?'alta':f.form>30?'média':'baixa'):'?'} · Gado: ${d.gado?(f.gado?'sim':'não'):'?'} · Regeneração: ${d.regen?f.regen:'?'}${f.erosao!=='nenhuma'?` · Erosão: ${d.erosao?f.erosao:'?'}`:''}</p>
 <p class="sm dim">Ande pela área e avalie as placas amarelas. Decidir sem diagnóstico é arriscado.</p>
 <h3>Método</h3><div class="row">${Object.entries(METODO).map(([k,m])=>opt('metodo',k,m.n)).join('')}</div><p class="sm dim">${METODO[pl.metodo].t}</p>
 ${pl.metodo==='total'?`<h3>Espaçamento</h3><div class="row">${Object.keys(ESPAC).map(k=>opt('espac',k,`${k.replace('x',' × ')} m (${fmt(ESPAC[k]*AREA_HA)} mudas)`)).join('')}</div>`:''}
 <h3>Preparo do solo${ver('solo')}</h3><div class="row">${opt('preparo','nada','Nada',0)}${opt('preparo','rocada','Roçada',CUSTO.rocada)}${opt('preparo','subsolagem','Roçada + subsolagem',CUSTO.subsolagem)}${opt('calcario',!pl.calcario,pl.calcario?'✓ Calcário':'Calcário',CUSTO.calcario)}</div>
 <h3>Adubação</h3><div class="row">${opt('adubo','nada','Sem adubo',0)}${opt('adubo','quimico',`Química na cova (${brl(CUSTO.adQuim)}/muda)`)}${opt('adubo','organico',`Orgânica na cova (${brl(CUSTO.adOrg)}/muda)`)}${opt('verde',!pl.verde,pl.verde?'✓ Adubação verde':'Adubação verde',CUSTO.verde)}${opt('topsoil',!pl.topsoil,pl.topsoil?'✓ Solo vivo e serapilheira':'Solo vivo e serapilheira',CUSTO.topsoil)}</div>
 <h3>Proteção</h3><div class="row">${opt('cerca',!pl.cerca,pl.cerca?'✓ Cerca':'Cerca',CUSTO.cerca)}${opt('isca',!pl.isca,pl.isca?'✓ Combate inicial às formigas':'Combate inicial às formigas',CUSTO.isca)}${opt('irrig',!pl.irrig,pl.irrig?'✓ Irrigação de salvamento':'Irrigação de salvamento',CUSTO.irrig)}${opt('galharia',!pl.galharia,pl.galharia?'✓ Galharia e poleiros':'Galharia e poleiros',CUSTO.galharia)}</div>
 <h3>Mudas: ${fmt(tot)} de ${fmt(nec)}</h3><p class="sm">Bioma do projeto: <b>${P.bioma}</b>${comp.fora?` · <b style="color:#B0301E">${fmt(comp.fora)} mudas de outro bioma (advertência!)</b>`:''} · Pioneiras: <b>${pct(comp.p)}</b> · espécies: <b>${comp.n}</b> · adequadas a esta área: <b>${pct(comp.boas)}</b></p>
 <div class="grid">${Object.keys(porSp).map(s=>`<div class="card"><b>${SP[s].nome}${!nativa(s,P.bioma)?' <span class="tag r">outro bioma</span>':boasDe(P).includes(s)?' <span class="tag g">boa aqui</span>':''}</b><span class="sm">${ehP(s)?'Pioneira':'Não pioneira'} · ${fmt(porSp[s])} prontas</span><input type="number" min="0" max="${porSp[s]}" step="10" value="${pl.usar[s]||0}" data-sp="${s}" class="qtdm"></div>`).join('')||'<p class="sm dim">Nenhuma muda pronta no viveiro.</p>'}
 <div class="card"><b>Comprar de outro viveiro</b><span class="sm">${brl(CUSTO.muda)} cada, mistura de 10 espécies comuns</span><input type="number" min="0" step="10" value="${pl.compra}" data-sp="_compra" class="qtdm"></div></div>
 <div class="row"><button data-fn="auto">Preencher automático</button></div>
 <div class="card"><b>Custo do plano: ${brl(custo)} de ${brl(P.orc)}</b><span class="sm">Plantio e mão de obra incluídos. ${custo>P.orc?'<b style="color:#B0301E">Passou do orçamento!</b>':`Sobra para você: ${brl(P.orc-custo)} (já recebido).`}</span><button class="y big" data-fn="implantar" ${custo>P.orc||tot<nec*.9||scene.nome!=='prad'?'disabled':''}>Implantar o projeto</button>${scene.nome!=='prad'?'<span class="sm dim">Para implantar, esteja na área do projeto.</span>':tot<nec*.9?'<span class="sm dim">Faltam mudas para o método escolhido.</span>':''}</div>`);
 const sh=document.getElementById('sheet');sh.querySelectorAll('input.qtdm').forEach(inp=>inp.onchange=()=>{const v=Math.max(0,Math.round(+inp.value||0));if(inp.dataset.sp==='_compra')pl.compra=v;else pl.usar[inp.dataset.sp]=Math.min(v,porSp[inp.dataset.sp]||0);const st=sh.querySelector('.bb').scrollTop;telaPlano();sh.querySelector('.bb').scrollTop=st});
}
function mudasNec(pl){return Math.round(pl.metodo==='total'?ESPAC[pl.espac]*AREA_HA:pl.metodo==='linhas'?100:pl.metodo==='nucleacao'?120:40)}
function custoPlano(pl){const tot=Object.values(pl.usar).reduce((a,b)=>a+b,0)+pl.compra;let c=tot*CUSTO.plantio+pl.compra*CUSTO.muda;
 c+=pl.preparo==='rocada'?CUSTO.rocada:pl.preparo==='subsolagem'?CUSTO.subsolagem:0;if(pl.calcario)c+=CUSTO.calcario;c+=pl.adubo==='quimico'?CUSTO.adQuim*tot:pl.adubo==='organico'?CUSTO.adOrg*tot:0;
 for(const k of ['verde','topsoil','cerca','isca','galharia','irrig'])if(pl[k])c+=CUSTO[k];return Math.round(c)}
function composicao(pl){const P=G.prad,boasL=boasDe(P),comp=compraMix(P.bioma);let tot=0,p=0,boas=0,fora=0;const sp=new Set();
 for(const s in pl.usar){const n=pl.usar[s];if(!n)continue;tot+=n;sp.add(s);if(ehP(s))p+=n;if(boasL.includes(s))boas+=n;if(!nativa(s,P.bioma))fora+=n}
 if(pl.compra){tot+=pl.compra;comp.forEach(s=>{sp.add(s);if(ehP(s))p+=pl.compra/comp.length;if(boasL.includes(s))boas+=pl.compra/comp.length})}
 return{p:tot?p/tot:0,n:sp.size,boas:tot?boas/tot:0,fora,lista:[...sp]}}
// Quanto o plano combina com a área (0,4 a 1,4): define crescimento e mortalidade.
function adequacao(pl){const P=G.prad,f=P.f,T=TIPOS_PRAD[P.tipo],c=composicao(pl);let S=1;
 if(f.compact==='alta')S+=pl.preparo==='subsolagem'?0:-.25;else if(f.compact==='média')S+=pl.preparo==='nada'?-.08:0;
 const fert={'muito baixa':-.35,baixa:-.2,'média':0,alta:.05}[f.fert];S+=fert*(pl.adubo==='nada'?1:pl.adubo==='quimico'?.35:.15)*(pl.topsoil?.4:1)+(pl.adubo!=='nada'?.08:0);
 if(f.acido)S+=pl.calcario?.04:-.06;if(P.tipo==='mina')S+=pl.topsoil?.18:-.15;else if(pl.topsoil)S+=.03;
 S+=.25*c.boas-.12;if(T.np)S+=c.p<.3?.08:-.15;else if(pl.metodo==='total'){if(c.p<.4||c.p>.7)S-=.12}
 S+=c.n>=8?.06:c.n<4?-.12:0;if(pl.metodo==='linhas'&&P.tipo!=='enriq')S-=.15;if(pl.metodo==='conducao'&&POT[f.regen]<1)S-=.1;
 const seco=[5,6,7,8].includes(mes());if((seco||f.umid==='seco')&&!pl.irrig)S-=.1;
 return clamp(S,.4,1.4)}
function implantar(){const P=G.prad,pl=P.plano,custo=custoPlano(pl);if(custo>P.orc)return;const tot=Object.values(pl.usar).reduce((a,b)=>a+b,0)+pl.compra;
 if(!cansa(20))return;passaTempo(240);
 for(const s in pl.usar){let n=pl.usar[s];for(const l of prontos(s)){if(n<=0)break;const k=Math.min(n,l.qtd);l.qtd-=k;n-=k;if(l.qtd<=0)remover(l)}}
 gastar(custo);P.gasto=custo;P.plantadas=tot;P.vivas=tot;P.alt=.35;P.S=adequacao(pl);P.especies=composicao(pl).lista;P.riq=Math.round(P.especies.length/3);P.fase='acomp';P.sem=0;P.diaImpl=G.dia;
 if(P.f.form>40&&!pl.isca){const k=Math.round(P.vivas*rnd(.12,.22));P.vivas-=k;log(`Projeto: formigas cortaram ${fmt(k)} mudas logo depois do plantio.`,'bad')}
 if(pl.preparo==='nada')P.mato=Math.min(100,P.mato+5);else P.mato=Math.max(5,P.mato*(pl.preparo==='subsolagem'?.15:.25));if(pl.isca)P.form=Math.min(P.form,8);
 G.est.pradPlantadas=(G.est.pradPlantadas||0)+tot;sfx('nivel');ganhaXP(40);log(`Projeto implantado: ${fmt(tot)} mudas plantadas (${METODO[pl.metodo].n}).`,'good');
 sheet('Projeto implantado!',`<p>A equipe e você plantaram <b>${fmt(tot)} mudas</b>. Gasto: ${brl(custo)} (sobrou ${brl(P.orc-custo)}).</p><p class="sm">Agora venha <b>toda semana</b> capinar e controlar as formigas. Vistorias nas semanas 3, 6 e 10.</p>`,[{t:'Ver indicadores',cls:'y',f:()=>painelPrad()}]);
}
function replantar(){const P=G.prad,falta=P.plantadas-P.vivas;let n=falta,usados=0;for(const l of prontos()){if(n<=0)break;const k=Math.min(n,l.qtd);l.qtd-=k;n-=k;usados+=k;if(l.qtd<=0)remover(l)}
 if(!usados)return toast('Sem mudas prontas no viveiro para replantar.');if(!cansa(Math.min(15,2+usados/20)))return;passaTempo(60);P.vivas+=usados;P.alt=Math.max(.35,P.alt*(P.vivas-usados)/P.vivas+.35*usados/P.vivas);G.est.pradPlantadas+=usados;
 toast(`Replantou ${fmt(usados)} mudas.`);painelPrad()}

/* ---------- simulação diária e vistorias ---------- */
function diaPrad(msgs){const P=G.prad;if(!P||P.fase!=='acomp')return;const pl=P.plano,f=P.f,T=TIPOS_PRAD[P.tipo];
 const ind0=indicadores(),cob=ind0.cob/100,S=P.S;
 P.mato=Math.min(100,P.mato+T.gM*(pl.verde?.7:1)*(1-cob*.9)*(pl.metodo==='conducao'?1.1:1));
 P.form=Math.min(100,P.form+T.gF*(1-cob*.5));
 let m=.0006+(P.mato>50&&P.alt<2?.012*(P.mato-50)/50:0)+(P.form>40?.005*(P.form-40)/60:0)+(f.gado&&!pl.cerca?.004:0);
 if((f.umid==='seco'||[5,6,7,8].includes(mes()))&&!pl.irrig&&G.clima!=='chuva')m+=.0015;m*=1.3-S*.3;
 const mortas=Math.round(P.vivas*m+Math.random()*.5);P.vivas=Math.max(0,P.vivas-mortas);P.mortas+=mortas;
 const fp=composicao(pl).p;P.alt+=.035*S*(fp*1.4+(1-fp)*.75)*(P.mato>50?1-(P.mato-50)/90:1);
 const pot=(POT[f.regen]+(pl.topsoil?1.2:0))*(f.frag==='perto'?1.5:1)*(pl.galharia?1.6:1)*(pl.metodo==='nucleacao'?1.3:1)*(f.gado&&!pl.cerca?.3:1)*(P.mato>60?.5:1);
 P.regen+=3*pot*(.2+cob*1.3)*S;P.riq=Math.min(30,Math.round(P.especies.length/3+P.regen/90*(pl.galharia?1.3:1)+(pl.topsoil?2:0)));
 P.fauna+=Math.round(cob*3+(pl.galharia?2:0)+P.especies.length/6+Math.random()*2);
 if((G.dia-P.diaImpl)%7===0){P.sem++;const ch=CHECK.find(c=>c.sem===P.sem&&c.sem<P.fimSem)||(P.sem===P.fimSem?Object.assign({},CHECK[2],{sem:P.sem}):null);if(P.sem===3&&P.erradas>0)advertencia(msgs);if(P.sem===6||P.sem>SEMANAS_PRAD&&(P.sem-SEMANAS_PRAD)%4===2)vistoriaOrgao(msgs);
  if(P.mato>55)msgs.push(`Projeto ${T.n}: o mato está alto. Vá capinar!`);
  if(ch){const ch2=metaDe(ch),ind=indicadores(),cl=(v,l)=>v>=l[1]?2:v>=l[0]?1:0,nota=Math.min(cl(ind.cob,ch2.cob),cl(ind.reg,ch2.reg),cl(ind.esp,ch2.esp)),res=['crítico','mínimo','adequado'][nota];
   P.checks.push({sem:P.sem,cob:ind.cob,reg:ind.reg,esp:ind.esp,res,nota});msgs.push(`Vistoria do projeto (semana ${P.sem}): resultado ${res}.`);log(`Vistoria do projeto ${T.n}, semana ${P.sem}: ${res}.`,nota?'good':'bad');
   if(P.sem>=P.fimSem)finalPrad(Math.min(nota,P.erradas>0?1:2),msgs)}}
}
function concluirPrad(nota){const P=G.prad,T=TIPOS_PRAD[P.tipo],bonus=Math.round(P.orc*[0,.2,.5][nota]*(1-.1*(P.prorrog||0))),rep=[-4,2,6][nota];
 G.din+=bonus;G.stats.receita+=bonus;mudaRep(rep,`projeto de restauração ${['crítico','mínimo','adequado'][nota]}`);ganhaXP([20,60,120][nota]);P.fase='fim';
 G.est.pradConcluidos=(G.est.pradConcluidos||0)+1;if(nota)G.est.haRestaurados=+((G.est.haRestaurados||0)+AREA_HA).toFixed(1);G.est.pradVivas=(G.est.pradVivas||0)+P.vivas;
 P.resultado=`Resultado final <b>${['crítico','mínimo','adequado'][nota]}</b>: ${fmt(P.vivas)} árvores vivas de ${fmt(P.plantadas)}, ${fmt(Math.round(P.regen))} regenerantes/ha, ${P.riq} espécies regenerantes. Bônus: ${brl(bonus)}.`;
 log(`Projeto concluído: ${T.n}. ${P.resultado.replace(/<[^>]+>/g,'')}`,nota?'good':'bad');
 setTimeout(()=>mtConcluida(P,nota),600)}
// a cada manhã
{const nd0=novoDiaExtra;novoDiaExtra=function(msgs){nd0(msgs);diaPrad(msgs)}}

/* ---------- viagem, mapa e estatísticas ---------- */
{const pv0=podeViajar;podeViajar=function(z){if(z==='prad'){if(!G.prad||G.prad.fase==='fim')return{ok:false,motivo:'Nenhum projeto ativo.'};if(scene.nome==='prad')return{ok:false,motivo:'Você está aqui.'};if(scene.nome==='casa')return{ok:false,motivo:'Saia de casa para viajar.'};return{ok:true,en:5}}return pv0(z)}}
{const vj0=viajar;viajar=function(z){if(z!=='prad')return vj0(z);const p=podeViajar(z);if(!p.ok)return toast(p.motivo);if(!cansa(p.en))return;cancelAnimationFrame(mapaRaf);if(!SCN.prad)SCN.prad=buildPrad();fecharSheet();entrarCena('prad',1.4,11.6);G.dir='right';passaTempo(30);toast(`Área do projeto: ${TIPOS_PRAD[G.prad.tipo].n}.`)}}
MAPA_POS.prad=[298,150];NOME_CENA.prad='Projeto de restauração';
GT.estat=()=>{const e=G.est||{},vivas=(e.pradVivas||0)+(G.prad&&G.prad.fase==='acomp'?G.prad.vivas:0);
 const rows=[['Dias de trabalho',fmt(G.dia+1)],['Mudas produzidas (prontas)',fmt(e.prontas||0)],['Mudas grandes produzidas',fmt(e.grandesProd||0)],['Árvores em vaso produzidas',fmt(e.arvoresProd||0)],['Mudas vendidas',fmt(G.stats.vendidas)],['Mudas grandes vendidas',fmt(G.stats.grandes||0)],['Árvores vendidas',fmt(G.stats.arvores||0)],['Espécies vendidas',fmt(Object.keys(G.stats.esp).length)],['Espécies na coleção',fmt(Object.values(G.colecao).filter(Boolean).length)],
  ['Coletas de frutos',fmt(e.coletas||0)],['Mudas plantadas em projetos',fmt(e.pradPlantadas||0)],['Árvores vivas nos projetos',fmt(vivas)],['Área restaurada',`${(e.haRestaurados||0).toLocaleString('pt-BR')} ha`],['Projetos concluídos',fmt(e.pradConcluidos||0)],['Capinas feitas',fmt(e.capinas||0)],['Bichos ajudados',fmt(G.lenda?G.lenda.passo:0)],['Distância andada',`${(Math.round((e.metros||0)/100)/10).toLocaleString('pt-BR')} km`],['Receita total',brl(G.stats.receita)],['Gasto total',brl(e.gasto||0)],['Reputação',`${G.rep} · ${repNome()}`]];
 return `<table class="est"><tbody>${rows.map(([k,v])=>`<tr><td>${k}</td><td><b class="px">${v}</b></td></tr>`).join('')}</tbody></table>`};
SHEETFN.prads=()=>abrirPrad();
GT.prad=()=>{const P=G.prad;return `<p class="sm">Projetos de recuperação de áreas degradadas: diagnóstico em campo, plano dentro do orçamento, plantio, manutenção semanal e indicadores de regeneração.</p>${P&&P.fase!=='fim'?`<div class="card"><b>${TIPOS_PRAD[P.tipo].n}</b><span class="sm">${esc(P.cliente)} · ${P.fase==='acomp'?`semana ${P.sem} de ${SEMANAS_PRAD}, ${fmt(P.vivas)} mudas vivas, mato ${Math.round(P.mato)}%`:'em diagnóstico e planejamento'}</span></div>`:''}<div class="row"><button class="y" data-jogo="prad">Abrir projetos de restauração</button></div>`};
Object.assign(BICHOS.bemtevi.cenas,{prad:2});Object.assign(BICHOS.sabia.cenas,{prad:1});Object.assign(BICHOS.queroquero.cenas,{prad:2});Object.assign(BICHOS.morpho.cenas,{prad:1});

/* ---------- bioma do projeto, advertência e órgão ambiental (versão 1.4.0) ---------- */
const BIOMA_ZONA={'Mata Atlântica':null,'Cerrado':'cerrado','Caatinga':'caatinga','Amazônia':'amazonia','Pantanal':'pantanal','Pampa':'pampa'};
function sorteiaBioma(tipo){const ops=Object.keys(BIOMA_ZONA).filter(b=>!BIOMA_ZONA[b]||zonaAberta(BIOMA_ZONA[b])).filter(b=>tipo!=='enriq'||b==='Mata Atlântica'||b==='Amazônia');return Math.random()<.55?'Mata Atlântica':pick(ops)}
const nativa=(s,b)=>{const t=SP[s].bioma||'';return t.includes(b)||(b==='Mata Atlântica'&&/restinga/i.test(t))};
function boasDe(P){const T=TIPOS_PRAD[P.tipo];let l=T.boas.filter(s=>nativa(s,P.bioma));if(l.length<4)l=l.concat(Object.keys(SP).filter(s=>nativa(s,P.bioma)&&!SP[s].raro&&(T.np?!ehP(s):true))).filter((s,i,a)=>a.indexOf(s)===i);return l}
function compraMix(b){const l=Object.keys(SP).filter(s=>nativa(s,b)&&!SP[s].raro);return l.length?l.slice(0,10):['embauba','angico','aroeira','ipe','cedro','jatoba','inga','pitanga','mulungu','paubrasil']}
// ao implantar, conta as mudas de outro bioma
{const im0=implantar;implantar=function(){const P=G.prad,c=composicao(P.plano);im0();if(P.fase==='acomp'){P.erradas=c.fora;P.erradasIni=c.fora}}}
const blocoErradas=P=>Math.max(10,Math.ceil((P.erradasIni||P.erradas)/8));
function advertencia(msgs){const P=G.prad;mudaRep(-2,'advertência: espécies de outro bioma no projeto');msgs.push(`Advertência do órgão ambiental: o projeto tem ${P.erradas} mudas que não são do bioma ${P.bioma}. Retire-as!`);log(`Advertência no projeto: ${P.erradas} mudas fora do bioma.`,'bad')}
const ORIENT={
 errada:{t:'Retirar as mudas de espécies de fora do bioma',ok:P=>P.erradas<=0},
 mato:{t:'Manter o mato baixo (capina semanal)',ok:P=>P.mato<40},
 form:{t:'Controlar os formigueiros com isca',ok:P=>P.form<30},
 replantio:{t:'Replantar as mudas mortas',ok:P=>P.vivas>=P.plantadas*.9},
 cerca:{t:'Cercar a área: o gado está entrando',ok:P=>!P.f.gado||P.plano.cerca},
 adensar:{t:'Adensar o plantio (replantio e controle do mato) para fechar a cobertura',ok:P=>indicadores().cob>=metaDe(CHECK[2]).cob[0]}};
function vistoriaOrgao(msgs){const P=G.prad,ant=P.orient||[];let falhou=0;for(const o of ant){o.feito=ORIENT[o.k].ok(P);if(!o.feito)falhou++}
 if(falhou)mudaRep(-falhou,'orientações do órgão ambiental não cumpridas');
 const nova=Object.keys(ORIENT).filter(k=>!ORIENT[k].ok(P)).map(k=>({k,feito:false}));P.orient=nova;
 msgs.push(nova.length?`Vistoria do órgão ambiental: ${nova.length} orientação(ões) para cumprir. Veja no painel do projeto.`:'Vistoria do órgão ambiental: o projeto está no caminho certo!');
 log(`Órgão ambiental vistoriou o projeto: ${nova.length?nova.map(o=>ORIENT[o.k].t.toLowerCase()).join('; '):'sem pendências'}.`,nova.length?'bad':'good')}
function finalPrad(nota,msgs){const P=G.prad;
 if(nota<2&&(P.prorrog||0)<2){P.prorrog=(P.prorrog||0)+1;P.fimSem+=4;vistoriaOrgao(msgs);msgs.push('O órgão ambiental não aprovou o projeto ainda: prazo prorrogado por 4 semanas. Siga as orientações.');
  setTimeout(()=>sheet('Vistoria final: ainda não',`<p>O órgão ambiental avaliou o projeto como <b>${['crítico','mínimo'][nota]}</b> e deu mais <b>4 semanas</b> para corrigir.</p>${P.orient.length?`<ul class="sm">${P.orient.map(o=>`<li>${ORIENT[o.k].t}</li>`).join('')}</ul>`:''}<p class="sm dim">Cada prorrogação reduz o bônus final em 10%.</p>`,[{t:'Entendi',cls:'y',f:()=>fecharSheet()}]),600);return}
 concluirPrad(nota)}
// mudas de outro bioma aparecem na área com um X vermelho para serem retiradas
OBJ_DIN.push(()=>{const P=G.prad;if(!P||scene.nome!=='prad'||P.fase!=='acomp'||!(P.erradas>0)||P.sem<3)return[];const n=Math.min(8,Math.ceil(P.erradas/blocoErradas(P)));return Array.from({length:n},(_,i)=>{const h=H(i*41+P.seed,i*3+11);return{k:'errada',i,n,x:7+h%19,y:4+(h>>6)%13,w:1,h:1,act:1}})});
DESENHO_OBJ.errada=(c,o,t)=>{const X=o.x*TS,Y=o.y*TS;R(c,'#6B4A32',X+7,Y+2,2,12);blob(c,X+8,Y+3,4,3,'#8A9A6A');if(Math.floor(t*2)%2){R(c,'#D8302A',X+3,Y-2,10,2);R(c,'#D8302A',X+7,Y-6,2,10)}};
ROTULO_OBJ.errada=()=>'Retirar muda de outro bioma (enxada)';
ACAO_OBJ.errada=o=>{const P=G.prad;if(!tem('enxada')&&!tem('enxadaaco'))return toast('Precisa de uma enxada.');if(!cansa(3))return;const k=Math.min(P.erradas,blocoErradas(P));P.erradas=Math.max(0,P.erradas-k);P.vivas=Math.max(0,P.vivas-k);P.plantadas=Math.max(1,P.plantadas-k);sfx('capina');usar('enxada');passaTempo(10);toast(P.erradas?`Retiradas ${k} mudas. Faltam ${P.erradas}.`:'Pronto: só ficaram espécies do bioma. Replante com espécies nativas daqui.')};
