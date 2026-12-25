"use strict";
/* ---------- folclore e quests por bioma (versão 1.8, prompt 9) ----------
   1) Mãe-d'água (Iara): rios e baías da Amazônia e do Pantanal. Quest "Água limpa": recolher lixo da beira do rio,
      desfazer uma rede de arrasto e plantar mata ciliar. Ela aparece à noite na água.
   2) Boitatá / fogo-corredor: Cerrado e Pampa. Quest "Aceiro": apagar focos de fogo com o regador e abrir aceiros
      com a enxada. A serpente de fogo aparece à noite no campo.
   3) Animais presos: toda semana aparecem gaiolas e armadilhas de caçador nas matas e biomas; soltar é um mini-jogo.
   As lendas são contadas com respeito e registradas no livro do saber. Desenhos originais. */

const CENAS_AGUA=['amazonia','amazonia2','pantanal','pantanal3'];
const CENAS_FOGO=['cerrado','cerrado3','pampa','pampa3'];
// acha um chão livre; com `perto` exige vizinho do tipo dado (ex.: água)
function lugarCom(sc,rng,perto,prop){const W=sc.W,H=sc.H,viz=(x,y)=>[[1,0],[-1,0],[0,1],[0,-1]].some(([a,b])=>perto.includes(sc.t[(y+b)*W+x+a]));
 for(let k=0;k<600;k++){const x=1+Math.floor(rng()*(W-2)),y=1+Math.floor(rng()*(H-2)),i=y*W+x;const ch=sc.t[i];if(prop?!prop(ch):!'gfvmnBSZaelh'.includes(ch))continue;if(!prop&&sc.solid[i])continue;if(perto&&!viz(x,y))continue;if(sc.objs.some(o=>x>=o.x&&x<o.x+o.w&&y>=o.y&&y<o.y+o.h))continue;return {x,y}}return {x:3,y:3}}
function posQuest(st,k,cena,perto,prop){st.pos=st.pos||{};if(!st.pos[k]){const sc=SCN[cena];if(!sc)return {x:2,y:2};st.pos[k]=lugarCom(sc,mulberry(4242+k.length*131+[...k].reduce((a,c)=>a+c.charCodeAt(0),0)),perto,prop)}return st.pos[k]}
{const g0=garantirExtra;garantirExtra=function(){g0();G.mae=G.mae||null;G.boi=G.boi||null;G.presos=G.presos||{sem:-1,lista:[]};G.soltos=G.soltos||0}}

/* ===== 1. Mãe-d'água ===== */
const MAE_TAREFAS=[
 {k:'lixo1',cena:'amazonia',t:'Saco plástico na beira do rio',tipo:'lixo'},{k:'lixo2',cena:'amazonia',t:'Garrafas na margem',tipo:'lixo'},{k:'lixo3',cena:'amazonia',t:'Pneu velho no barranco',tipo:'lixo'},
 {k:'rede',cena:'amazonia',t:'Rede de arrasto abandonada',tipo:'rede'},
 {k:'lixo4',cena:'pantanal',t:'Latas na beira da baía',tipo:'lixo'},{k:'lixo5',cena:'pantanal',t:'Linha de pesca enroscada',tipo:'lixo'},
 {k:'muda1',cena:'pantanal',t:'Cova na beira da baía',tipo:'cova'},{k:'muda2',cena:'pantanal',t:'Cova na beira da baía',tipo:'cova'},{k:'muda3',cena:'pantanal',t:'Cova na beira da baía',tipo:'cova'}
];
function maeFeitas(){return G.mae?MAE_TAREFAS.filter(t=>G.mae.feito[t.k]).length:0}
function iniciarMae(){if(G.mae)return;G.mae={estado:'ativa',feito:{},pos:Object.assign({},G._mp||{})};
 sheet('Uma história da beira do rio',`<p>Na beira da água, uma pescadora conserta a rede. Ela aponta o rio com o queixo.</p><p>"Antigamente dizia-se que a <b>Mãe-d'água</b> morava aí, cantando nas noites de lua. Hoje ela não canta mais: o rio está cheio de lixo, tem rede de arrasto que leva até os peixes pequenos, e a mata da beira foi derrubada. Quem limpar o rio e replantar a beirada, dizem, ouve o canto de novo."</p><div class="card"><b>Quest: Água limpa</b><span class="sm">Na <b>Amazônia</b>: recolha 3 lixos da beira do rio e desfaça a rede de arrasto. No <b>Pantanal</b>: recolha 2 lixos e plante 3 mudas prontas nas covas da beira da baía (mata ciliar). Tudo marcado com <b>!</b>. Depois, procure a água à noite.</span></div>`,[{t:'Vou cuidar do rio',cls:'y',f:()=>fecharSheet()}])}
// quem conta a história: a pescadora (beira do rio) e o brigadista (campo); falar com eles começa a quest
OBJ_DIN.push(()=>{if(!G||!scene)return[];const r=[];
 if((scene.nome==='amazonia'||scene.nome==='pantanal')&&(!G.mae||G.mae.estado!=='fim')){const q=posQuest(G.mae||(G._mp=G._mp||{}),'pesc_'+scene.nome,scene.nome,'w');r.push({k:'pescadora',x:q.x,y:q.y,w:1,h:1,act:1,solid:false})}
 if((scene.nome==='cerrado'||scene.nome==='pampa')&&(!G.boi||G.boi.estado!=='fim')){const q=posQuest(G.boi||(G._bp=G._bp||{}),'brig_'+scene.nome,scene.nome,null);r.push({k:'brigadista',x:q.x,y:q.y,w:1,h:1,act:1,solid:false})}
 return r});
const LOOK_PESC={pele:3,cabelo:1,corcab:1,camisa:4,baixo:1,chapeu:0},LOOK_BRIG={pele:2,cabelo:0,corcab:1,camisa:2,baixo:2,chapeu:3};
function drawContador(c,o,t,L,pend){const x=o.x*TS+8,y=o.y*TS+15;R(c,'rgba(0,0,0,.25)',x-6,y-2,12,3);comContorno(c,x,y,cc=>drawChar(cc,x,y,'down',0,L,false),'#2A1A0C');
 if(pend){const by=y-38+Math.round(Math.sin(t*5)*1.5);R(c,'#6b4e08',x-4,by-1,9,12);R(c,'#F2C230',x-3,by,7,10);R(c,'#3A2412',x-1,by+1,2,5);R(c,'#3A2412',x-1,by+7,2,2)}}
DESENHO_OBJ.pescadora=(c,o,t)=>drawContador(c,o,t,LOOK_PESC,!G.mae);DESENHO_OBJ.brigadista=(c,o,t)=>drawContador(c,o,t,LOOK_BRIG,!G.boi);
ROTULO_OBJ.pescadora=()=>G.mae?'Pescadora: como vai a limpeza do rio?':'Falar com a pescadora';ROTULO_OBJ.brigadista=()=>G.boi?'Brigadista: como vai o aceiro?':'Falar com o brigadista';
ACAO_OBJ.pescadora=()=>{if(!G.mae)return iniciarMae();const n=maeFeitas();sheet('A pescadora',`<p>"${G.mae.estado==='chamada'?'Ouvi um canto ontem à noite… Vai até a água depois do escurecer.':`Faltam ${MAE_TAREFAS.length-n} coisas: ${MAE_TAREFAS.filter(t=>!G.mae.feito[t.k]).map(t=>t.t.toLowerCase()+' ('+(ZONAS[t.cena]||{}).nome+')').join(', ')}."`}</p>`,[{t:'Entendi',cls:'y',f:()=>fecharSheet()}])};
ACAO_OBJ.brigadista=()=>{if(!G.boi)return iniciarBoi();const n=boiFeitas();sheet('O brigadista',`<p>"${G.boi.estado==='chamada'?'Vi uma luz correndo no campo à noite. Vai lá depois do pôr do sol.':`Faltam ${BOI_TAREFAS.length-n}: ${BOI_TAREFAS.filter(t=>!G.boi.feito[t.k]).map(t=>t.t.toLowerCase()+' ('+(ZONAS[t.cena]||{}).nome+')').join(', ')}."`}</p>`,[{t:'Entendi',cls:'y',f:()=>fecharSheet()}])};
OBJ_DIN.push(()=>{const M=G&&G.mae;if(!M||!scene)return[];const r=[];
 if(M.estado==='ativa')for(const t of MAE_TAREFAS){if(t.cena!==scene.nome||M.feito[t.k])continue;const q=posQuest(M,t.k,t.cena,'w');r.push({k:'maeq',q:t,x:q.x,y:q.y,w:1,h:1,act:1})}
 if(M.estado==='chamada'&&CENAS_AGUA.includes(scene.nome)&&G.hora>=18*60){const q=posQuest(M,'mae_'+scene.nome,scene.nome,null,ch=>ch==='w');r.push({k:'maedagua',x:q.x,y:q.y,w:1,h:1,act:1,solid:false})}
 return r});
DESENHO_OBJ.maeq=(c,o,t)=>{const X=o.x*TS,Y=o.y*TS,tp=o.q.tipo;
 if(tp==='lixo'){const v=o.q.k.charCodeAt(4)%3;if(v===0){R(c,'#F4EFE0',X+3,Y+6,9,8);R(c,'#D8D0C0',X+4,Y+7,7,2);R(c,'#F4EFE0',X+6,Y+3,3,3)}else if(v===1){R(c,'#5AA8E0',X+3,Y+5,4,10);R(c,'#3E8A44',X+9,Y+6,4,9);R(c,'#8AD0F0',X+4,Y+6,1,8)}else{c.strokeStyle='#2A2A2A';c.lineWidth=3;c.beginPath();c.ellipse(X+8,Y+10,6,3,0,0,Math.PI*2);c.stroke()}}
 else if(tp==='rede'){c.strokeStyle='#8A8A7A';c.lineWidth=1;for(let i=0;i<4;i++){c.beginPath();c.moveTo(X+1,Y+4+i*3);c.lineTo(X+15,Y+6+i*3);c.stroke()}for(let i=0;i<4;i++){c.beginPath();c.moveTo(X+2+i*4,Y+3);c.lineTo(X+4+i*4,Y+15);c.stroke()}R(c,'#E8402A',X+3,Y+2,3,3);R(c,'#E8402A',X+11,Y+13,3,3)}
 else{R(c,'#5A3A1A',X+3,Y+6,10,8);R(c,'#3A2412',X+5,Y+8,6,4)}
 const by=Y-12+Math.round(Math.sin(t*5)*1.5);R(c,'#6b4e08',X+4,by-1,9,12);R(c,'#F2C230',X+5,by,7,10);R(c,'#3A2412',X+7,by+1,2,5);R(c,'#3A2412',X+7,by+7,2,2)};
ROTULO_OBJ.maeq=o=>o.q.tipo==='lixo'?`Recolher: ${o.q.t.toLowerCase()}`:o.q.tipo==='rede'?'Desfazer a rede de arrasto':`Plantar uma muda pronta (tem ${prontos().reduce((a,l)=>a+l.qtd,0)})`;
function maeConcluir(o){G.mae.feito[o.q.k]=1;ganhaXP(o.q.tipo==='cova'?12:6);sfx('brilho');burst(o.x*TS+8,o.y*TS+4,12,['#7AE0A0','#FFFFFF'],{tipo:'brilho',up:24});const n=maeFeitas();
 if(n>=MAE_TAREFAS.length){G.mae.estado='chamada';setTimeout(()=>{toast('De longe, vem um canto baixo da água… Volte à beira do rio à noite.',6000);sfx('magia')},400)}else toast(`Água limpa: ${n} de ${MAE_TAREFAS.length}.`)}
ACAO_OBJ.maeq=o=>{const tp=o.q.tipo;
 if(tp==='lixo'){if(!cansa(2))return;usar('cesto');maeConcluir(o);return}
 if(tp==='rede'){return mgTiming({titulo:'Desfazer a rede de arrasto',info:'rio',instr:'Toque na faixa verde para cortar os nós sem rasgar a mão. 3 tentativas.',n:3,btn:'Cortar!'},hits=>{if(!cansa(3))return;if(hits<2){G.energia=Math.max(0,G.energia-5);sfx('machuca');toast('A linha cortou seu dedo. −5 de energia. Tente de novo.');return}maeConcluir(o)})}
 const l=prontos()[0];if(!l)return toast('Precisa de uma muda pronta no viveiro (qualquer espécie). Volte com a mochila cheia de mudas.',4000);
 sheet(o.q.t,`<p>A beira da baía está pelada: o gado pisoteou e a chuva leva a terra para a água. Uma muda aqui vira mata ciliar.</p><p class="sm">Vai plantar 1 muda de <b>${SP[l.sp].nome}</b> (lote ${l.code}).</p>`,[{t:'Plantar',cls:'y',f:()=>{if(!cansa(3))return;l.qtd--;if(l.qtd<=0)G.lotes=G.lotes.filter(x=>x!==l);usar('cavadeira');fecharSheet();maeConcluir(o)}},{t:'Agora não',f:()=>fecharSheet()}])};
DESENHO_OBJ.maedagua=(c,o,t)=>{const x=o.x*TS+8,y=o.y*TS+12,b=Math.round(Math.sin(t*2)*2);
 const g=c.createRadialGradient(x,y-10,2,x,y-10,28);g.addColorStop(0,'rgba(140,230,255,.4)');g.addColorStop(1,'rgba(140,230,255,0)');c.fillStyle=g;c.fillRect(x-28,y-38,56,56);
 for(let i=0;i<3;i++){c.strokeStyle=`rgba(200,240,255,${.5-i*.15})`;c.lineWidth=1;c.beginPath();c.ellipse(x,y+4,8+i*5+Math.floor(t*6+i)%3,3+i*2,0,0,Math.PI*2);c.stroke()}
 R(c,'#1E6A8A',x-6,y-2+b,12,5);R(c,'#2E8AAA',x-5,y-3+b,10,2);for(let i=0;i<5;i++)R(c,'#3EAACA',x-5+i*2,y-1+b,1,1);
 R(c,'#A8754A',x-3,y-13+b,6,10);R(c,'#8A6A3A',x-5,y-8+b,2,5);R(c,'#8A6A3A',x+3,y-8+b,2,5);
 R(c,'#A8754A',x-3,y-20+b,6,7);R(c,'#1A1A1A',x-2,y-17+b,1,1);R(c,'#1A1A1A',x+1,y-17+b,1,1);
 R(c,'#1A3A2A',x-5,y-23+b,10,4);R(c,'#1A3A2A',x-6,y-20+b,2,16);R(c,'#1A3A2A',x+4,y-20+b,2,16);R(c,'#2A6A5A',x-6,y-6+b,2,4);R(c,'#2A6A5A',x+4,y-6+b,2,4);
 R(c,'#F4EFE0',x-4,y-22+b,2,2);R(c,'#F06A8A',x+2,y-23+b,2,2);if(Math.floor(t*2)%2)R(c,'#FFF4B0',x+7,y-20+b,2,2)};
ROTULO_OBJ.maedagua=()=>'Ouvir o canto da água';
ACAO_OBJ.maedagua=o=>{sfx('magia');const sem=['acai','jenipapo','inga','piuva'].filter(s=>SP[s]).slice(0,2);
 sheet('A Mãe-d\'água',`<p>No meio da água, uma mulher de cabelos verdes como limo olha para você. A parte de baixo do corpo é um peixe de escamas azuis. Ela não sorri, mas o olhar é tranquilo.</p>
 <p>"Eu vi. O rio ficou mais leve sem o lixo, a rede não leva mais os filhotes, e as mudas vão segurar a terra. Quem cuida da água, a água cuida de volta."</p>
 <div class="card"><b>Presentes da Mãe-d'água</b><span class="sm">• Concha do rio: a sede baixa 25% mais devagar<br>• ${sem.map(s=>`40 sementes de ${SP[s].nome}`).join(' e ')} (no galpão)</span></div>
 <p class="sm dim">Lenda: a Mãe-d'água (Iara, para os povos tupi) vive nos rios e lagoas e atrai com o canto quem se aproxima. Em muitas versões ela castiga quem suja ou maltrata o rio e protege os peixes. É contada na Amazônia, no Pantanal e em todo o Brasil, e tem mãe nas lendas indígenas de encantados das águas.</p>`,
 [{t:'Agradecer',cls:'y',f:()=>{G.mae.estado='fim';G.tem.concha=1;for(const s of sem){addLote({sp:s,fase:'sementes',qtd:40,viab:.9,matrizes:6});registrarColeta(s,true)}ganhaXP(150);mudaRep(5,'ouviu a Mãe-d\'água');if(typeof aprendeu==='function')aprendeu('folclore');log('A Mãe-d\'água agradeceu pelo rio limpo.','good');fecharSheet();sfx('nivel')}}])};
ITEM.concha={id:'concha',n:'Concha do rio',c:0,nv:1,t:'Presente da Mãe-d\'água: a sede baixa 25% mais devagar.',cat:'ferr'};
{const aa0=atrAdd;atrAdd=function(k,n,m){if(k==='sede'&&n<0&&G&&G.tem&&G.tem.concha)n*=.75;return aa0(k,n,m)}}
// a queda de sede por hora (vida2) não passa por atrAdd: compensa no embrulho de updateGente
{let acc=0;const ug0=updateGente;updateGente=function(dt){ug0(dt);if(!G||!G.atr||!G.tem||!G.tem.concha)return;acc+=dt;if(acc>=10){acc=0;G.atr.sede=clamp(G.atr.sede+.12,0,100)}}}

/* ===== 2. Boitatá / fogo-corredor ===== */
const BOI_TAREFAS=[
 {k:'fogo1',cena:'cerrado',t:'Foco de fogo no capim',tipo:'fogo'},{k:'fogo2',cena:'cerrado',t:'Foco de fogo perto da vereda',tipo:'fogo'},
 {k:'aceiro1',cena:'cerrado',t:'Aceiro na borda da mata',tipo:'aceiro'},{k:'aceiro2',cena:'cerrado',t:'Aceiro perto do caminho',tipo:'aceiro'},
 {k:'fogo3',cena:'pampa',t:'Foco de fogo no campo',tipo:'fogo'},{k:'fogo4',cena:'pampa',t:'Foco de fogo no capão',tipo:'fogo'},
 {k:'aceiro3',cena:'pampa',t:'Aceiro ao redor do capão',tipo:'aceiro'}
];
function boiFeitas(){return G.boi?BOI_TAREFAS.filter(t=>G.boi.feito[t.k]).length:0}
function iniciarBoi(){if(G.boi)return;G.boi={estado:'ativa',feito:{},pos:Object.assign({},G._bp||{})};
 sheet('Fogo no campo',`<p>Um brigadista de colete laranja descansa à sombra, com o abafador no ombro.</p><p>"Na seca, qualquer fagulha vira incêndio: queimada de pasto, bituca, fogueira. O capim seco corre fogo que nem água morro abaixo. O povo antigo dizia que era o <b>Boitatá</b>, a serpente de fogo, correndo pelo campo. Pois eu digo: o Boitatá de verdade protege o campo de quem bota fogo. Me ajuda aí?"</p><div class="card"><b>Quest: Aceiro</b><span class="sm">No <b>Cerrado</b> e no <b>Pampa</b>: apague 4 focos de fogo com o regador cheio e abra 3 aceiros com a enxada (faixas sem capim que o fogo não atravessa). Tudo marcado com <b>!</b>. Depois, volte ao campo à noite.</span></div>`,[{t:'Vou ajudar',cls:'y',f:()=>fecharSheet()}])}
OBJ_DIN.push(()=>{const B=G&&G.boi;if(!B||!scene)return[];const r=[];
 if(B.estado==='ativa')for(const t of BOI_TAREFAS){if(t.cena!==scene.nome||B.feito[t.k])continue;const q=posQuest(B,t.k,t.cena,null);r.push({k:'boiq',q:t,x:q.x,y:q.y,w:1,h:1,act:1,solid:false})}
 if(B.estado==='chamada'&&CENAS_FOGO.includes(scene.nome)&&G.hora>=18*60){const q=posQuest(B,'boi_'+scene.nome,scene.nome,null);r.push({k:'boitata',x:q.x,y:q.y,w:2,h:1,act:1,solid:false})}
 return r});
DESENHO_OBJ.boiq=(c,o,t)=>{const X=o.x*TS,Y=o.y*TS;
 if(o.q.tipo==='fogo'){const f=Math.floor(t*10)%3;R(c,'#2A2A2A',X+2,Y+12,12,3);for(let i=0;i<4;i++){const h=5+((i+f)%3)*3;R(c,'#E8642A',X+3+i*3,Y+13-h,2,h);R(c,'#F2C230',X+3+i*3,Y+13-h+2,1,h-3)}if(f===1)R(c,'rgba(80,80,80,.5)',X+6,Y-2,4,4)}
 else{c.strokeStyle='#F2C230';c.lineWidth=1;c.setLineDash([2,2]);c.strokeRect(X+1.5,Y+1.5,13,13);c.setLineDash([]);R(c,'#A86A34',X+4,Y+7,8,2)}
 const by=Y-12+Math.round(Math.sin(t*5)*1.5);R(c,'#6b4e08',X+4,by-1,9,12);R(c,'#F2C230',X+5,by,7,10);R(c,'#3A2412',X+7,by+1,2,5);R(c,'#3A2412',X+7,by+7,2,2)};
ROTULO_OBJ.boiq=o=>o.q.tipo==='fogo'?`Apagar o fogo (regador: ${G.regador} cargas)`:'Abrir aceiro com a enxada';
function boiConcluir(o){G.boi.feito[o.q.k]=1;ganhaXP(o.q.tipo==='fogo'?8:10);sfx('brilho');burst(o.x*TS+8,o.y*TS+4,12,['#F2C230','#FFFFFF'],{tipo:'brilho',up:24});const n=boiFeitas();
 if(n>=BOI_TAREFAS.length){G.boi.estado='chamada';setTimeout(()=>{toast('O brigadista agradece. Dizem que, à noite, uma luz corre pelo campo… Volte ao Cerrado ou ao Pampa depois do pôr do sol.',6500);sfx('magia')},400)}else toast(`Aceiro: ${n} de ${BOI_TAREFAS.length}.`)}
ACAO_OBJ.boiq=o=>{if(o.q.tipo==='fogo'){if(!(G.regador>0))return toast('Precisa do regador com água para apagar o fogo. Encha na torneira do viveiro.',3500);if(!cansa(2))return;G.regador--;usar('regador');sfx('regar');boiConcluir(o);return}
 if(!tem('enxada'))return toast('Precisa de uma enxada para abrir o aceiro.');if(!cansa(4))return;usar('enxada');passaTempo(15);boiConcluir(o)};
DESENHO_OBJ.boitata=(c,o,t)=>{const x=o.x*TS+16,y=o.y*TS+12;
 const g=c.createRadialGradient(x,y-6,2,x,y-6,36);g.addColorStop(0,'rgba(255,200,80,.45)');g.addColorStop(1,'rgba(255,120,30,0)');c.fillStyle=g;c.fillRect(x-36,y-42,72,72);
 for(let i=0;i<9;i++){const px=x-16+i*4,py=y-6+Math.round(Math.sin(t*5+i*.8)*4),s=i===8?4:3;R(c,'#E8642A',px-1,py-1,s+2,s+2);R(c,'#F2C230',px,py,s,s);if(i%2)R(c,'#FFF4B0',px+1,py+1,1,1)}
 R(c,'#F4EFE0',x+16,y-8+Math.round(Math.sin(t*5+6.4)*4),2,2);R(c,'#F4EFE0',x+16,y-4+Math.round(Math.sin(t*5+6.4)*4),2,2);
 for(let i=0;i<4;i++){const k=(t*3+i*.7)%1;R(c,`rgba(255,220,120,${1-k})`,x-14+i*9,y-12-Math.round(k*14),2,2)}};
ROTULO_OBJ.boitata=()=>'A luz no campo…';
ACAO_OBJ.boitata=o=>{sfx('magia');const sem=[...(ZONAS.cerrado?ZONAS.cerrado.esp.slice(0,2):[]),...(ZONAS.pampa?ZONAS.pampa.esp.slice(0,1):[])].filter(s=>SP[s]);
 sheet('O Boitatá',`<p>Uma serpente de luz corre pelo capim sem queimar uma folha. Os olhos brilham como brasas. Ela para diante de você e o calor some: só fica a luz.</p>
 <p>"Eu corro onde o fogo ia correr. Quem abre aceiro e apaga a fagulha faz o meu serviço. O campo lembra."</p>
 <div class="card"><b>Presentes do Boitatá</b><span class="sm">• Brasa fria: a sorte nunca acorda abaixo de 60<br>• ${sem.map(s=>`30 sementes de ${SP[s].nome}`).join(', ')} (no galpão)</span></div>
 <p class="sm dim">Lenda: o Boitatá ("cobra de fogo", em tupi) é uma serpente luminosa que, segundo o padre Anchieta já anotava em 1560, aparece nos campos e protege a vegetação de quem põe fogo. No Sul é o fogo-corredor; em algumas versões é a luz de um fogo-fátuo nos banhados. No Cerrado e no Pampa, o fogo natural faz parte do ciclo, mas a queimada fora de época e sem aceiro destrói o campo e as nascentes.</p>`,
 [{t:'Agradecer',cls:'y',f:()=>{G.boi.estado='fim';G.tem.brasa=1;for(const s of sem){addLote({sp:s,fase:'sementes',qtd:30,viab:.9,matrizes:6});registrarColeta(s,true)}ganhaXP(150);mudaRep(5,'encontro com o Boitatá');if(typeof aprendeu==='function')aprendeu('folclore');log('O Boitatá apareceu no campo.','good');fecharSheet();sfx('nivel')}}])};
ITEM.brasa={id:'brasa',n:'Brasa fria do Boitatá',c:0,nv:1,t:'Presente do Boitatá: a sorte do dia nunca acorda abaixo de 60.',cat:'ferr'};
{const d0=dormir;dormir=function(){const r=d0();if(G&&G.atr&&G.tem&&G.tem.brasa)G.atr.sorte=Math.max(60,G.atr.sorte);return r}}

/* ===== 3. animais presos: gaiolas e armadilhas toda semana ===== */
const PRESOS_CENAS=['mata','mata2','restinga','primaria2','cachoeira','cerrado','cerrado2','caatinga','caatinga2','amazonia','amazonia2','pantanal','pantanal2','pampa','pampa2'];
const PRESOS_AVES=['sabia','sanhaco','saira','bemtevi','tucano','arara','jacu','asabranca'],PRESOS_MAM=['tatu','quati','cutia','prea','sagui','tatubola'];
function zonaMaeDe(cena){const E=typeof ETAPAS!=='undefined'&&ETAPAS[cena];return E?E.mae:cena}
function gerarPresos(){const sem=Math.floor(G.dia/7);if(G.presos.sem===sem)return;G.presos.sem=sem;const rng=mulberry(5000+sem*17);
 const cenas=PRESOS_CENAS.filter(c=>SCN[c]&&(!ZONAS[zonaMaeDe(c)]||G.nivel>=ZONAS[zonaMaeDe(c)].nv||(G.zonas&&G.zonas[zonaMaeDe(c)])));const lista=[];
 for(let i=0;i<3&&cenas.length;i++){const cena=cenas[Math.floor(rng()*cenas.length)];const gaiola=rng()<.6;const bk=gaiola?PRESOS_AVES:PRESOS_MAM;const b=bk.filter(k=>BICHOS[k]);const q=lugarCom(SCN[cena],rng,null);lista.push({cena,x:q.x,y:q.y,gaiola,b:b[Math.floor(rng()*b.length)]||'sabia',ok:0})}
 G.presos.lista=lista}
{const d0=dormir;dormir=function(){const r=d0();if(G&&G.presos)gerarPresos();return r}}
{const g0=garantirExtra;garantirExtra=function(){g0();if(G.presos&&G.presos.sem<0)gerarPresos()}}
OBJ_DIN.push(()=>{if(!G||!G.presos||!scene)return[];return G.presos.lista.filter(p=>p.cena===scene.nome&&!p.ok).map(p=>({k:'preso',p,x:p.x,y:p.y,w:1,h:1,act:1}))});
DESENHO_OBJ.preso=(c,o,t)=>{const X=o.x*TS,Y=o.y*TS,p=o.p;
 if(p.gaiola){R(c,'#5A3414',X+2,Y+14,12,2);R(c,'#8A6A3A',X+2,Y+1,12,1);R(c,'#8A6A3A',X+7,Y-2,2,3);c.save();c.beginPath();c.rect(X+3,Y+2,10,12);c.clip();drawBichoRaw(c,{k:p.b,x:X+8,y:Y+13,dir:1,pausa:1,fase:0},t,true);c.restore();for(let i=0;i<6;i++)R(c,'#C8C8C0',X+2+i*2,Y+2,1,12);R(c,'#C8C8C0',X+2,Y+2,12,1)}
 else{R(c,'#6A4A2A',X+1,Y+6,14,9);for(let i=0;i<6;i++)R(c,'#2A1A0C',X+2+i*2,Y+7,1,7);drawBichoRaw(c,{k:p.b,x:X+8,y:Y+13,dir:-1,pausa:1,fase:0},t,true);R(c,'#8A6A3A',X+1,Y+5,14,1)}
 if(Math.floor(t*2)%2)R(c,'#E8402A',X+13,Y-3,2,2)};
ROTULO_OBJ.preso=o=>`${o.p.gaiola?'Abrir a gaiola':'Desarmar a armadilha'}: ${(BICHOS[o.p.b]||{}).nome||o.p.b} preso`;
ACAO_OBJ.preso=o=>{const p=o.p,B=BICHOS[p.b]||{nome:p.b,fato:''};
 mgTiming({titulo:p.gaiola?'Abrir a gaiola':'Desarmar a armadilha',info:'mata',instr:'Toque na faixa verde para abrir sem assustar o bicho. 3 tentativas.',n:3,btn:'Abrir!'},hits=>{if(!cansa(3))return;
  if(hits<2){G.energia=Math.max(0,G.energia-4);sfx('machuca');toast('O bicho se assustou e você se arranhou. −4 de energia. Tente de novo, com calma.',3000);return}
  p.ok=1;G.soltos++;ganhaXP(15);mudaRep(1,'soltou um bicho preso');sfx('brilho');burst(o.x*TS+8,o.y*TS,18,['#F2C230','#FFFFFF','#7AE0A0'],{tipo:'brilho',g:-20,up:30,vida:1.4});
  const n=G.soltos;sheet(`${B.nome} livre!`,`<p>${p.gaiola?`A porta abre e o ${B.nome.toLowerCase()} voa para o galho mais alto.`:`A armadilha solta e o ${B.nome.toLowerCase()} corre para o mato.`} ${B.fato||''}</p><p class="sm dim">Capturar, vender ou manter bicho silvestre em cativeiro sem licença é crime (Lei 9.605/1998, art. 29). Quem encontrar um bicho preso ou ferido chama o Ibama (Linha Verde 0800 61 8080) ou a polícia ambiental, e não leva para casa.</p><p class="sm">Bichos soltos: <b>${n}</b>.${n===5?' <b>Conquista: Mãos que soltam.</b>':n===15?' <b>Conquista: Amigo dos bichos.</b>':n===30?' <b>Conquista: Guarda da fauna.</b>':''}</p>`,[{t:'Boa viagem!',cls:'y',f:()=>fecharSheet()}]);
  if(typeof aprendeu==='function')aprendeu('trafico')})};
if(typeof CONQ!=='undefined')CONQ.push(['soltos5','Mãos que soltam (5 bichos livres)',()=>(G.soltos||0)>=5,60],['soltos15','Amigo dos bichos (15 livres)',()=>(G.soltos||0)>=15,150],['soltos30','Guarda da fauna (30 livres)',()=>(G.soltos||0)>=30,300],
 ['mae','Amiga da Mãe-d\'água',()=>G.mae&&G.mae.estado==='fim',150],['boitata','Vigia do campo (Boitatá)',()=>G.boi&&G.boi.estado==='fim',150]);

/* ===== livro do saber ===== */
SABER.folclore={cat:'cultura',t:'Lendas das águas e do fogo',pags:[
 `<p><b>Mãe-d'água / Iara.</b> Entre os povos tupi, "Iara" (y-îara) quer dizer "senhora das águas". Nas lendas, vive nos rios e lagoas, canta nas noites de lua e protege os peixes; em muitas versões castiga quem suja ou maltrata o rio. É contada na Amazônia, no Pantanal, no Nordeste e no Sul, de jeitos diferentes. No jogo ela só aparece para quem limpa o rio, desfaz a rede de arrasto (malha fina que leva filhotes) e replanta a mata ciliar, a floresta da beira que segura o barranco e sombreia a água.</p>`,
 `<p><b>Boitatá / fogo-corredor.</b> "Mboi-tatá", cobra de fogo em tupi: uma serpente luminosa que corre pelos campos. O padre José de Anchieta a descreveu numa carta de 1560. No Sul é o fogo-corredor ou baitatá, luz que corre nos banhados. Em todas as versões ela protege o campo de quem põe fogo. Fogo natural faz parte do Cerrado e do Pampa, mas a queimada fora de época, sem aceiro, destrói nascentes, bichos e o capim nativo. Aceiro é a faixa sem vegetação que o fogo não atravessa; brigadistas do ICMBio e do Prevfogo (Ibama) fazem o manejo integrado do fogo.</p>`]};
SABER.trafico={cat:'bicho',t:'Tráfico de animais silvestres',pags:[`<p>O Brasil é um dos países mais atingidos pelo tráfico de animais: estima-se que milhões de bichos sejam retirados da natureza por ano, e a maioria morre antes de chegar ao comprador. Pássaros canoros (sabiá, trinca-ferro, curió), papagaios, araras, tartarugas e primatos são os mais procurados.</p><p>Capturar, vender, comprar ou manter bicho silvestre sem licença é crime ambiental (<b>Lei 9.605/1998, art. 29</b>; pena de 6 meses a 1 ano, maior para espécies ameaçadas). Quem acha um bicho preso ou ferido chama o <b>Ibama (0800 61 8080)</b>, a polícia ambiental ou um CETAS (centro de triagem); bicho solto no lugar errado também morre. No jogo, gaiolas e armadilhas aparecem toda semana nas matas e biomas: soltar os bichos rende XP e reputação.</p>`]};
