"use strict";
/* ---------- relógio do dia, energia e comida (versão 1.3.0) ----------
   Relógio: o dia começa às 6h. O tempo corre sem pressa (1 minuto do jogo por segundo, ≈18 min reais
   até a meia-noite) e para em menus e mini-jogos. Tarefas e viagens também gastam tempo.
   À meia-noite o jogador desmaia de cansaço: acorda em casa com metade da energia e paga a ajuda.
   Energia: começa baixa (60) e cresce com o nível, as habilidades e os itens. Comer recupera. */
const VEL_HORA=1.7; // versão 1.5: ≈10,5 min reais por dia (1.4: 1,2; 1.3: 1,0; Stardew Valley ≈ 1,4)
const HORA_INI=6*60,HORA_FIM=24*60;
const horaTxt=(m=G.hora)=>`${Math.floor(m/60)}:${String(Math.floor(m%60)).padStart(2,'0')}`;
function passaTempo(min){if(!G||G.hora==null)return;G.hora=Math.min(HORA_FIM,G.hora+min)}
function relogio(dt){
 if(!G||G.fim||G.hora==null)return;const antes=G.hora;G.hora+=dt*VEL_HORA;
 if(antes<18*60&&G.hora>=18*60)toast('Fim de tarde: o sol está se pondo.',3000);
 if(antes<22*60&&G.hora>=22*60)toast('Já são 22h. Hora de ir para casa dormir.',4000);
 if(antes<23.5*60&&G.hora>=23.5*60){sfx('erro');toast('23h30! Se não dormir até a meia-noite, você desmaia de cansaço.',5000)}
 if(G.hora>=HORA_FIM)desmaiar();
}
function desmaiar(){
 if(paused)return;const multa=G.din>0?Math.min(100,Math.round(G.din*.1)):0;gastar(multa);G.desmaiou=1;
 log(`Desmaiou de cansaço à meia-noite.${multa?` Pagou ${brl(multa)} pela ajuda.`:''}`,'bad');
 entrarCena('casa',5.95,7.3);
 sheet('Você desmaiou de cansaço',`<p>Passou da meia-noite e o corpo não aguentou. Dona Cida, a vizinha, te achou e te levou para casa${multa?` (você pagou ${brl(multa)} pelo remédio e pela carona)`:''}.</p><p class="sm dim">Amanhã você acorda com <b>metade da energia</b>. Durma antes da meia-noite para acordar descansado.</p>`,[{t:'Dormir',cls:'y',f:()=>{fecharSheet();dormir()}}]);
}
// Energia máxima: 60 no começo, +3 por nível, +15 por nível de Fôlego, +10 da mochila de campo, +10 da cama nova e itens especiais.
const energiaExtra=()=>(G.tem&&G.tem.colar?20:0);

/* ---------- comida ---------- */
Object.assign(BOLSA,{
 paoqueijo:{n:'Pão de queijo',pilha:10,c:6,t:'Quentinho: +15 de energia.',en:15},
 cafe:{n:'Garrafa de café',pilha:5,c:8,t:'Café passado na hora: +20 de energia.',en:20},
 fruta:{n:'Frutas do mato',pilha:20,c:0,venda:3,t:'Frutas colhidas na coleta: +8 de energia cada.',en:8},
 almoco:{n:'Almoço da roça',pilha:5,c:0,venda:30,t:'Feito no fogão com o que veio da agrofloresta: +60 de energia.',en:60},
 suco:{n:'Suco de fruta nativa',pilha:5,c:0,venda:12,t:'Feito com frutas do mato: +28 de energia.',en:28}
});
BOLSA.marmita.c=18;BOLSA.rapadura.c=5;
// Colheita da agrofloresta vira item na mochila: dá para comer, cozinhar ou vender.
for(const [k,cu] of Object.entries(CULT))BOLSA['r_'+k]={n:cu.n,pilha:10,c:0,venda:cu.venda,t:`Colheita da agrofloresta. ${['abacaxi','banana','mamao'].includes(k)?'Coma (+15 de energia), ':''}cozinhe no fogão ou venda.`,en:['abacaxi','banana','mamao'].includes(k)?15:0,roca:1};
const FRUTA_COMIVEL=['pitanga','grumixama','araca','caju','cagaita','mangaba','umbu','juazeiro','jatoba','inga','pequi','jeriva','buriti'];

function abrirCozinha(){
 const roca=Object.keys(G.bolsa).filter(k=>BOLSA[k]&&BOLSA[k].roca&&G.bolsa[k]>0),nRoca=roca.reduce((a,k)=>a+G.bolsa[k],0),nFruta=totalFrutas();
 const usa=(lista,n)=>{for(const k of lista){while(n>0&&G.bolsa[k]>0){G.bolsa[k]--;n--}}};
 SHEETFN.cafe=()=>{if(G.cafe)return;G.cafe=1;G.energia=Math.min(enMax(),G.energia+20);passaTempo(15);juiceTexto('+20 energia','#6CC24A');sfx('coleta');hud();abrirCozinha()};
 SHEETFN.almoco=()=>{if(nRoca<2)return;usa(roca,2);if(!guardarItem('almoco')){G.energia=Math.min(enMax(),G.energia+60);toast('Mochila cheia: você comeu o almoço na hora (+60).')}passaTempo(40);sfx('compra');abrirCozinha()};
 SHEETFN.suco=()=>{if(nFruta<3)return;consumirFrutas(3);if(!guardarItem('suco')){G.energia=Math.min(enMax(),G.energia+28);toast('Mochila cheia: você tomou o suco na hora (+28).')}passaTempo(15);sfx('compra');abrirCozinha()};
 sheet('Fogão a lenha',`<p class="sm">Cozinhar recupera muito mais energia do que comer coisas compradas. Os ingredientes vêm da agrofloresta e da coleta de frutos.</p>
 <div class="grid">
 <div class="card"><b>Café coado</b><span class="sm">Uma vez por dia, de graça: +20 de energia.</span><button class="y" data-fn="cafe" ${G.cafe?'disabled':''}>${G.cafe?'Já tomou hoje':'Passar um café'}</button></div>
 <div class="card"><b>Almoço da roça</b><span class="sm">2 itens da roça (feijão, milho, mandioca, abóbora…) → 1 almoço (+60). Você tem ${nRoca}.</span><button data-fn="almoco" ${nRoca<2?'disabled':''}>Cozinhar</button></div>
 <div class="card"><b>Suco de fruta nativa</b><span class="sm">3 frutas do mato → 1 suco (+28). Você tem ${nFruta}.</span><button data-fn="suco" ${nFruta<3?'disabled':''}>Fazer suco</button></div>
 </div>`);
}

// Colher na agrofloresta: o produto vai para a mochila (se couber); senão é vendido na hora, como antes.
function colheitaAgro(p,val){
 const k=p.c==='nat'?'fruta':'r_'+p.c,n=p.c==='nat'?4:(skl('crioulas')&&['milho','feijao','mandioca'].includes(p.c)?2:1);
 if(guardarItem(k,n)){toast(`${BOLSA[k].n} ×${n} na mochila.`);return}
 G.din+=val;G.stats.receita+=val;toast(`Mochila cheia: vendeu a colheita por ${brl(val)}.`);
}
// Coletar frutos comestíveis rende algumas frutas para comer no caminho.
function aposColeta(sp,r){if(G.est)G.est.coletas=(G.est.coletas||0)+1;if(!FRUTA_COMIVEL.includes(sp)||!r||r.ripe<4)return;const n=Math.min(3,Math.floor(r.ripe/4));if(guardarItem('fruta',n))juiceTexto(`+${n} frutas`,'#F2C230')}

// Frutas de qualquer tipo (a antiga 'Frutas do mato' e as frutas por espécie)
const chavesFruta=()=>Object.keys(G.bolsa).filter(k=>(k==='fruta'||(BOLSA[k]&&BOLSA[k].fruta&&BOLSA[k].en>0))&&G.bolsa[k]>0);
const totalFrutas=()=>chavesFruta().reduce((a,k)=>a+G.bolsa[k],0);
function consumirFrutas(n){for(const k of chavesFruta()){while(n>0&&G.bolsa[k]>0){G.bolsa[k]--;n--}}}

/* ---------- versão 1.5.0: energia zerada = desmaio; personagem nunca fica preso ---------- */
// Quando a energia acaba, a ação ainda é feita com o resto das forças, e logo depois você desmaia:
// acorda em casa umas horas depois (ou no dia seguinte, se já for noite) e paga o remédio e a carona.
cansa=function(e){const fr=typeof buff==='function'&&buff('fresco');e=Math.max(1,Math.round(e*1.5*(typeof buff==='function'&&buff('folego')?.85:1)*(!fr&&G.clima==='calor'&&!protegeSol()&&scene&&scene.nome!=='casa'?1.3:1)*(!fr&&scene&&scene.quente&&!protegeSol()?1.15:1)*(tem('trator')?.7:1)));
 if(G.energia<e){if(G.desmaiando)return false;G.desmaiando=1;const tinha=G.energia>0;G.energia=0;passaTempo(e*2);juiceEnergia(e);setTimeout(desmaioEnergia,tinha?700:150);return tinha}
 G.energia-=e;passaTempo(e*2);juiceEnergia(e);return true};
function desmaioEnergia(){if(!G||G.fim){if(G)G.desmaiando=0;return}fecharSheet();G.desmaiando=0;
 if(G.hora>=20*60){paused=false;desmaiar();return}
 const multa=G.din>0?Math.min(100,Math.round(G.din*.1)):0;gastar(multa);const onde=scene&&scene.nome!=='casa';
 log(`Desmaiou sem energia.${multa?` Pagou ${brl(multa)} pela ajuda.`:''}`,'bad');sfx('erro');tremer(2,.4);
 entrarCena('casa',5.95,7.3);G.dir='down';
 sheet('Você desmaiou de cansaço',`<p>A energia acabou e o corpo não aguentou.${onde?' Dona Cida te achou caído e te levou para casa':' Você apagou no sofá'}${multa?` (você pagou ${brl(multa)} pelo remédio e pela carona)`:''}.</p><p class="sm dim">Você acorda 3 horas depois, com pouca energia. Coma alguma coisa e descanse antes de a energia chegar a zero.</p>`,
  [{t:'Levantar',cls:'y',f:()=>{fecharSheet();passaTempo(180);G.energia=Math.max(G.energia,Math.round(enMax()*.35));hud()}}])}
// Se o personagem acabar dentro de algo sólido (árvore que apareceu, objeto novo) ou num cantinho fechado,
// ele é levado para o lugar livre mais perto.
let TRAVA_T=0;
function desatolar(){if(!G||!scene||!scene.solid||paused)return;const sc=scene,W=sc.W,Hh=sc.H,livre=i=>!sc.solid[i];
 const tx=Math.floor(G.px),ty=Math.floor(G.py-.1);if(tx<0||ty<0||tx>=W||ty>=Hh)return;
 let preso=blocked(G.px,G.py);
 if(!preso){// cantinho fechado: a região livre em volta tem poucos tiles e não encosta na saída
  const vis=new Set([ty*W+tx]),q=[ty*W+tx];while(q.length&&vis.size<30){const i=q.pop(),x=i%W,y=(i-x)/W;for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){const nx=x+dx,ny=y+dy;if(nx<0||ny<0||nx>=W||ny>=Hh)continue;const j=ny*W+nx;if(!vis.has(j)&&livre(j)){vis.add(j);q.push(j)}}}
  preso=vis.size<30&&![...vis].some(i=>{const x=i%W,y=(i-x)/W;return x===0||y===0||x===W-1||y===Hh-1})&&sc.nome!=='casa'&&sc.nome!=='galpaoint'}
 if(!preso)return;
 // maior região livre
 const comp=new Int32Array(W*Hh).fill(-1),tam=[];for(let i=0;i<W*Hh;i++){if(!livre(i)||comp[i]>=0)continue;const id=tam.length;let n=0;const q=[i];comp[i]=id;while(q.length){const j=q.pop();n++;const x=j%W,y=(j-x)/W;for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){const nx=x+dx,ny=y+dy;if(nx<0||ny<0||nx>=W||ny>=Hh)continue;const k=ny*W+nx;if(livre(k)&&comp[k]<0){comp[k]=id;q.push(k)}}}tam.push(n)}
 const big=tam.indexOf(Math.max(...tam));let best=-1,bd=1e9;for(let i=0;i<W*Hh;i++){if(comp[i]!==big)continue;const x=i%W,y=(i-x)/W;if(blocked(x+.5,y+.8))continue;const d=(x+.5-G.px)**2+(y+.8-G.py)**2;if(d<bd){bd=d;best=i}}
 if(best<0)return;const x=best%W,y=(best-x)/W;G.px=x+.5;G.py=y+.8;burst(G.px*TS,G.py*TS-8,8,['#F4EFD6','#A8E070'],{up:20});toast('Você se soltou do mato e voltou para a trilha.',2500)}
{const up0=update;update=function(dt){up0(dt);TRAVA_T+=dt;if(TRAVA_T>.4){TRAVA_T=0;desatolar()}}}
{const ec0=entrarCena;entrarCena=function(n,x,y){ec0(n,x,y);setTimeout(()=>{if(G&&scene&&scene.nome===n)desatolar()},50)}}
