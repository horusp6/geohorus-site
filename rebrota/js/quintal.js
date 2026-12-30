"use strict";
/* ---------- 1.12: Quintal produtivo (montável), apiário de Apis e abelhas nativas novas ----------
   Peças soltas, compradas em qualquer ordem e montadas onde o jogador quiser no terreno (perto da casa) ou na agrofloresta:
   galinheiro, tanque de tilápia, horta, minhocário, composteira, pomar e apiário (só na agrofloresta, longe das pessoas).
   Cada peça tem 3 tamanhos (pequeno, médio, grande) e pode ser ampliada e mudada de lugar. Peças vizinhas (até 8 passos)
   se ajudam, como no Sisteminha da Embrapa: a água do tanque aduba a horta, o esterco das galinhas vai para a composteira etc.
   A produção vai para um cesto em cada peça (no máximo 7 dias de produção: é preciso voltar para colher).
   Estado: G.quintal={pecas:[{id,tipo,s,cena,x,y,cesto,fora}],kits:[tipo],eq:{},poli:null,n}. Valores em docs/compras.md. */
const QT={
 horta:{n:'Horta',nv:[2,4,6],c:[400,900,2000],tam:[[3,2],[4,2],[5,3]],cap:['3 canteiros','5 canteiros','8 canteiros'],
  t:'Canteiros de tomate, cebola e verduras de folha. Rende mais com a água do tanque, o composto e as abelhas por perto.'},
 minhocario:{n:'Minhocário',nv:[2,4,6],c:[300,700,1500],tam:[[2,2],[3,2],[4,2]],cap:['2 caixas','4 caixas','8 caixas'],
  t:'Caixas de minhocas californianas que comem os restos da horta e da cozinha e devolvem húmus. As minhocas que sobram viram ração dos peixes.'},
 composteira:{n:'Composteira',nv:[2,4,6],c:[250,600,1300],tam:[[2,2],[3,2],[4,2]],cap:['1 baia','2 baias','3 baias'],
  t:'Baias de madeira onde folhas, palha e esterco viram composto. Com o galinheiro por perto, rende o dobro.'},
 pomar:{n:'Pomar de quintal',nv:[3,5,7],c:[350,800,1800],tam:[[3,3],[4,3],[5,4]],cap:['4 pés','8 pés','15 pés'],
  t:'Bananeiras e mamoeiros. Fruta o ano todo, sombra para as galinhas e flores para as abelhas.'},
 galinheiro:{n:'Galinheiro caipira',nv:[3,5,7],c:[900,1600,3000],tam:[[3,2],[4,3],[5,3]],cap:['5 galinhas','12 galinhas','25 galinhas'],
  t:'Abrigo de madeira com piquete cercado. Ovos todo dia e esterco para a composteira. As galinhas comem as sobras da horta (ração mais barata).'},
 tanque:{n:'Tanque de tilápia',nv:[4,6,8],c:[1200,2400,5000],tam:[[3,2],[4,3],[5,3]],cap:['2 mil litros','6 mil litros','15 mil litros'],
  t:'Tanque de lona com tilápias. A água rica em nutrientes rega a horta; as minhocas do minhocário barateiam a ração.'},
 apiario:{n:'Apiário (abelha africanizada)',nv:[5,7,9],c:[1500,2500,5000],tam:[[3,1],[4,2],[5,2]],cap:['2 colmeias','5 colmeias','10 colmeias'],so:'agro',
  t:'Colmeias Langstroth de Apis mellifera. Mel, cera, própolis e pólen. A abelha africanizada defende a colmeia com força: o apiário fica na agrofloresta, longe da casa e das pessoas, e só se mexe nele com macacão e fumigador.'}};
const QT_ORD=['horta','minhocario','composteira','pomar','galinheiro','tanque','apiario'];
const QT_TAM=['pequeno','médio','grande'];
const QEQ={macacao:{n:'Macacão de apicultor',c:350,nv:5,t:'Macacão, máscara com tela e luvas. Sem ele, ninguém chega perto da colmeia.'},
 fumigador:{n:'Fumigador',c:120,nv:5,t:'Solta fumaça fria de serragem: as abelhas se acalmam e dá para abrir a colmeia.'},
 centrifuga:{n:'Centrífuga de mel',c:2200,nv:6,t:'Tira o mel dos quadros girando, sem quebrar os favos: as abelhas reusam a cera e o mel colhido dobra.'}};
Object.assign(BOLSA,{
 folhas:{n:'Verduras de folha',pilha:20,c:0,venda:1.5,en:5,t:'Couve, alface e cheiro-verde da horta do quintal. +5 de energia ou venda.'},
 mamao:{n:'Mamão',pilha:12,c:0,venda:3,en:9,t:'Mamão do pomar do quintal. +9 de energia ou venda.'},
 mel_apis:{n:'Mel de abelha africanizada',pilha:12,c:0,venda:18,en:18,atr:{alegria:3},t:'Mel de florada silvestre do apiário. Coma (+18 de energia) ou venda.'},
 cera:{n:'Cera de abelha',pilha:12,c:0,venda:12,t:'Cera do apiário: vela, pomada, encerar madeira. Venda.'},
 propolis:{n:'Própolis',pilha:12,c:0,venda:30,t:'Resina que as abelhas juntam das plantas para vedar a colmeia. Vale muito. Venda.'},
 polen:{n:'Pólen apícola',pilha:12,c:0,venda:20,t:'Bolinhas de pólen recolhidas no coletor da entrada da colmeia. Venda.'}});
if(typeof BOLSA_ICO!=='undefined')Object.assign(BOLSA_ICO,{
 folhas:c=>{R(c,'#2E7A2A',3,4,8,7);R(c,'#5AAE44',4,3,3,6);R(c,'#7AC850',8,5,3,5)},mamao:c=>{R(c,'#E8962A',4,3,6,9);R(c,'#F2B64A',5,4,2,6);R(c,'#3E8A3A',6,2,2,1)},
 mel_apis:c=>{R(c,'#E8D8B0',4,3,6,1);R(c,'#E8A62A',3,4,8,8);R(c,'#F2C860',4,5,2,5)},cera:c=>{R(c,'#F2E08A',3,5,8,6);R(c,'#D8C060',3,10,8,1)},
 propolis:c=>{R(c,'#6A3A1A',4,6,6,5);R(c,'#8A5A2A',5,5,3,2)},polen:c=>{for(const [x,y,k] of [[4,6,0],[7,5,1],[6,8,2],[9,8,0],[4,9,1]])R(c,['#E8A62A','#C8842A','#F2C230'][k],x,y,2,2)}});
// abelhas nativas novas (mesmo sistema das caixas do viveiro): cada uma ocupa as áreas onde vive
if(typeof ABELHAS!=='undefined'){
 Object.assign(ABELHAS,{jandaira:{n:'Jandaíra',ci:'Melipona subnitida',mel:2,dias:9,onde:['caatinga','caatinga2','caatinga3'],cor:'#6A4A2A',t:'Abelha da Caatinga, resistente à seca: aguenta meses sem florada e volta com as primeiras chuvas. Mel claro, fino e muito procurado no sertão.'},
  tiuba:{n:'Tiúba',ci:'Melipona fasciculata',mel:3,dias:10,onde:['amazonia2','amazonia3'],cor:'#3A3A3A',t:'Abelha grande e escura do Maranhão e do Pará, criada há gerações em cortiços. Uma das nativas que mais dão mel.'},
  mandaguari:{n:'Mandaguari',ci:'Scaptotrigona postica',mel:2,dias:8,onde:['cerrado2','cerrado3'],cor:'#2A2A2A',t:'Abelha preta e brava (morde e enrola no cabelo), muito trabalhadora. Ótima polinizadora de pomares; mel um pouco ácido.'}});
 const tira=(e,l)=>{ABELHAS[e].onde=ABELHAS[e].onde.filter(x=>!l.includes(x))};tira('urucu',['caatinga','caatinga2','caatinga3','amazonia2','amazonia3']);tira('mandacaia',['cerrado2','cerrado3']);
 for(const e of ['jandaira','tiuba','mandaguari']){const E=ABELHAS[e];BOLSA['rainha_'+e]={n:`Rainha de ${E.n.toLowerCase()} (com enxame)`,pilha:3,c:0,t:'Enxame novo pego na caixa-isca. Instale numa caixa vazia do viveiro.'};
  BOLSA['mel_'+e]={n:'Mel de '+E.n.toLowerCase(),pilha:10,c:0,venda:{jandaira:34,tiuba:40,mandaguari:28}[e],en:22,atr:{alegria:5},t:`Mel de ${E.n.toLowerCase()}. Coma (+22 de energia) ou venda.`};
  if(typeof BOLSA_ICO!=='undefined'){BOLSA_ICO['rainha_'+e]=c=>{R(c,E.cor,5,5,4,4);R(c,'#F2C230',5,7,4,1);R(c,'rgba(255,255,255,.6)',3,4,3,2);R(c,'rgba(255,255,255,.6)',8,4,3,2)};BOLSA_ICO['mel_'+e]=c=>{R(c,'#E8D8B0',4,3,6,1);R(c,'#D8962A',3,4,8,8);R(c,E.cor,4,9,6,1)}}}
 // receitas que aceitam qualquer mel
 for(const k in COZ){const I=COZ[k].ing;if(!I)continue;for(const ik of Object.keys(I))if(ik.split('|').includes('mel')&&!ik.includes('mel_apis')){const v=I[ik];delete I[ik];I[ik+'|mel_apis|mel_jandaira|mel_tiuba|mel_mandaguari']=v}}}
{const g0=garantirExtra;garantirExtra=function(){g0();if(!G)return;const Q=G.quintal=G.quintal||{pecas:[],kits:[],eq:{},poli:null,n:0};Q.pecas=Q.pecas||[];Q.kits=Q.kits||[];Q.eq=Q.eq||{};aplicarQuintal()}}
const qCenaOk=n=>n==='terreno'?!!(G.terreno&&G.terreno.achou):n==='agro'?!!(G.agro&&G.agro.comprado):false;
const qDim=p=>{const T=QT[p.tipo].tam[p.s];return {w:T[0],h:T[1]}};
const qCentro=p=>{const d=qDim(p);return [p.x+d.w/2,p.y+d.h/2]};
function qViz(p,tipo){const [cx,cy]=qCentro(p);return G.quintal.pecas.some(o=>o!==p&&o.tipo===tipo&&o.cena===p.cena&&Math.hypot(qCentro(o)[0]-cx,qCentro(o)[1]-cy)<=8)}
const qAbelhaPerto=p=>qViz(p,'apiario')||(p.cena==='terreno'&&Object.values(G.spot||{}).includes('abelhas'));
// sinergias de cada peça: [tipo vizinho, efeito, texto]
const QSIN={horta:[['tanque',1.35,'água do tanque: +35%'],['composteira',1.2,'composto: +20%'],['galinheiro',1.1,'esterco das galinhas: +10%'],['apiario',1.1,'polinização das abelhas: +10%']],
 minhocario:[['horta',1.3,'restos da horta: +30%'],['composteira',1.15,'composto: +15%']],composteira:[['galinheiro',2,'esterco das galinhas: dobra'],['horta',1.15,'palha e restos da horta: +15%']],
 pomar:[['composteira',1.2,'composto: +20%'],['apiario',1.25,'polinização das abelhas: +25%']],galinheiro:[['horta',.7,'sobras da horta: ração 30% mais barata'],['pomar',.85,'frutas caídas: ração 15% mais barata']],
 tanque:[['minhocario',.6,'minhocas: ração 40% mais barata']],apiario:[['pomar',1.15,'flores do pomar: +15%'],['horta',1.05,'flores da horta: +5%']]};
function qMult(p){let m=1;for(const [t,f] of QSIN[p.tipo]||[])if(t==='apiario'?qAbelhaPerto(p):qViz(p,t))m*=f;return m}
// produção diária: {itens:{id:n}, custo}
function qProd(p){const s=p.s,m=qMult(p),mes0=mes(),r={itens:{},custo:0};
 switch(p.tipo){
  case 'horta':{const n=[2,5,10][s]*Math.min(1.8,m);r.itens={tomate:n*.4,cebola:n*.3,folhas:n*.3};break}
  case 'minhocario':r.itens={ad_humus:[.4,1,2][s]*Math.min(1.6,m)};break;
  case 'composteira':r.itens={ad_esterco:[.5,1,2][s]*Math.min(2.3,m)};break;
  case 'pomar':{const n=[1.2,2.5,5][s]*Math.min(1.5,m);r.itens={bananap:n*.6,mamao:n*.4};break}
  case 'galinheiro':{const A=[5,12,25][s];r.itens={ovo:A*.7,ad_esterco:A/15};r.custo=A*.3*m;break}
  case 'tanque':r.itens={peixecru:[1,2.5,6][s]};r.custo=[3,6,14][s]*m;break;
  case 'apiario':{if(p.fora&&p.fora>G.dia)break;const C=[2,5,10][s],fl=(mes0>=8&&mes0<=11)||mes0===0?1.3:mes0>=4&&mes0<=6?.5:1,ag=p.cena==='agro'?1.2:1;
   r.itens={mel_apis:C*.12*fl*ag*m*(G.quintal.eq.centrifuga?1:.5),cera:C/40,propolis:C/50,polen:C/30*fl};break}}
 return r}
const qColmeias=p=>[2,5,10][p.s];
// produção de cada noite (o cesto guarda no máximo 7 dias)
{const nd0=novoDiaExtra;novoDiaExtra=function(msgs){nd0(msgs);if(!G||!G.quintal)return;const Q=G.quintal;let custo=0,cheio=0;
 for(const p of Q.pecas){const r=qProd(p);p.cesto=p.cesto||{};let lot=false;for(const k in r.itens){const mx=Math.max(1,(qProd(p).itens[k]||0)*7);const a=p.cesto[k]||0;if(a>=mx){lot=true;continue}p.cesto[k]=Math.min(mx,a+r.itens[k])}if(lot)cheio++;custo+=r.custo}
 if(custo>0)comTag([null,'Quintal (ração)'],()=>gastar(Math.round(custo*100)/100));
 if(cheio)msgs.push(`Quintal: ${cheio} peça(s) com o cesto cheio. Colha, senão a produção se perde.`);
 // polinização: pedido de aluguel de colmeias (apiário médio ou grande, um por vez)
 const ap=Q.pecas.find(p=>p.tipo==='apiario'&&p.s>=1&&!(p.fora>G.dia));
 for(const p of Q.pecas)if(p.tipo==='apiario'&&p.poliV&&p.fora<=G.dia){const v=p.poliV||0;p.poliV=0;comTag(['Polinização (aluguel de colmeias)',null],()=>{G.din+=v;G.stats.receita+=v});msgs.push(`As colmeias voltaram da polinização: ${brl(v)} recebidos.`);ganhaXP(20);mudaRep(1,'polinização de lavoura vizinha');G.est.poli=(G.est.poli||0)+1}
 if(Q.poli&&Q.poli.ate<G.dia)Q.poli=null;
 if(ap&&!Q.poli&&Math.random()<.07){const cl=pick([['Sítio do Seu Nô','melão'],['Fazenda Boa Vista','café'],['Cooperativa de fruticultores','caju'],['Sítio Lagoa Seca','melancia'],['Sítio das Laranjeiras','laranja']]);const C=qColmeias(ap);
  Q.poli={cli:cl[0],cult:cl[1],n:C,v:C*80,dias:5,ate:G.dia+3};msgs.push(`Pedido de polinização: ${cl[0]} quer alugar ${C} colmeias para a florada do ${cl[1]} (5 dias, ${brl(C*80)}). Responda no apiário até o dia ${G.dia+4}.`)}}}
// objetos nas cenas
function aplicarQuintal(){if(!G||!G.quintal)return;for(const n of ['terreno','agro']){const sc=SCN[n];if(!sc)continue;sc.objs=sc.objs.filter(o=>o.k!=='quint');if(sc._spotsEsc){sc.objs.push(...sc._spotsEsc);sc._spotsEsc=[]}
  G.quintal.pecas.forEach((p,i)=>{if(p.cena!==n||(QP.on&&QP.mover===p))return;const d=qDim(p);sc.objs.push({k:'quint',p,qi:i,x:p.x,y:p.y,w:d.w,h:d.h,act:1})});
  // espaços de enfeite vazios embaixo de uma peça ficam escondidos (voltam se a peça sair)
  const qs=sc.objs.filter(o=>o.k==='quint');sc._spotsEsc=sc.objs.filter(o=>o.k==='spot'&&!G.spot[o.i]&&qs.some(q=>o.x<q.x+q.w&&o.x+1>q.x&&o.y<q.y+q.h&&o.y+1>q.y));if(sc._spotsEsc.length)sc.objs=sc.objs.filter(o=>!sc._spotsEsc.includes(o));
  if(sc.recalc)sc.recalc()}}
{const aa0=aplicarAgro;aplicarAgro=function(){aa0();if(G&&G.quintal)aplicarQuintal()}}
// ---- montar e mover (o fantasma segue o jogador; A ou o botão "Colocar aqui" confirma) ----
const QP={on:false,tipo:null,s:0,mover:null};
const Q_CHAO={terreno:'g',agro:'g'};
function qRetFrente(w,h){const [fx,fy]=tileFrente(),d=G.dir;let x=fx-Math.floor(w/2),y=fy-Math.floor(h/2);if(d==='down')y=fy;else if(d==='up')y=fy-h+1;else if(d==='left')x=fx-w+1;else x=fx;return [x,y]}
function qLivre(sc,x,y,w,h,ignora){if(x<1||y<1||x+w>sc.W-1||y+h>sc.H-1)return false;
 for(let j=y;j<y+h;j++)for(let i=x;i<x+w;i++){const c=sc.t[j*sc.W+i];if(c!==Q_CHAO[sc.nome])return false;if(sc.nome==='agro'&&G.agro.bed[i+','+j])return false}
 for(const o of sc.objs.concat(sc._spotsEsc||[])){if(o===ignora||(ignora&&o.p===ignora)||o.k==='agro'||(o.k==='spot'&&!G.spot[o.i]))continue;const ow=o.w||1,oh=o.h||1;if(x<o.x+ow&&x+w>o.x&&y<o.y+oh&&y+h>o.y)return false}
 const px=Math.floor(G.px),py=Math.floor(G.py-.3);if(sc===scene&&px>=x&&px<x+w&&py>=y&&py<y+h)return false;return true}
function qComecar(tipo,mover){QP.on=true;QP.tipo=tipo;QP.mover=mover||null;QP.s=mover?mover.s:0;if(mover)aplicarQuintal();qBarra();toast(mover?`Movendo: ${QT[tipo].n}. Ande e aperte A (ou "Colocar aqui").`:`Montar: ${QT[tipo].n}. Ande até um lugar livre de grama e aperte A (ou "Colocar aqui").`,4500)}
function qParar(){QP.on=false;QP.mover=null;QP.tipo=null;aplicarQuintal();qBarra()}
function qColocar(){if(!QP.on||!scene)return false;const T=QT[QP.tipo];if(!['terreno','agro'].includes(scene.nome)){toast('Monte no terreno (perto da casa) ou na agrofloresta.');return true}
 if(T.so&&scene.nome!==T.so){toast('O apiário só pode ficar na agrofloresta, longe da casa e das pessoas.',3500);return true}
 const [w,h]=T.tam[QP.s],[x,y]=qRetFrente(w,h);if(!qLivre(scene,x,y,w,h,QP.mover)){sfx('erro');toast('Aqui não cabe: precisa de grama livre, sem canteiros nem construções.',2500);return true}
 const Q=G.quintal;if(QP.mover){const p=QP.mover;if(p.cena!==scene.nome&&Q.pecas.some(o=>o!==p&&o.tipo===p.tipo&&o.cena===scene.nome)){toast('Já há uma peça dessas aqui.');return true}p.x=x;p.y=y;p.cena=scene.nome;log(`Quintal: ${T.n} mudou de lugar.`)}
 else{if(Q.pecas.some(o=>o.tipo===QP.tipo&&o.cena===scene.nome)){toast('Já há uma peça dessas nesta área: amplie a que existe.',3500);return true}const i=Q.kits.indexOf(QP.tipo);if(i<0)return qParar(),true;Q.kits.splice(i,1);
  Q.pecas.push({id:++Q.n,tipo:QP.tipo,s:0,cena:scene.nome,x,y,cesto:{},dia:G.dia});G.est.quintal=(G.est.quintal||0)+1;ganhaXP(25);log(`Quintal: ${T.n} montado.`,'good');aprendeu('quintal')}
 sfx('compra');burst((x+w/2)*TS,(y+h/2)*TS,14,['#C8884A','#F2C230','#5AAE44']);tremer(1.5,.15);qParar();
 if(Q.kits.length)setTimeout(()=>qProximoKit(),600);return true}
function qProximoKit(){const Q=G.quintal;if(!Q||!Q.kits.length||QP.on||!scene)return;const n=scene.nome;const t=Q.kits.find(k=>(!QT[k].so||QT[k].so===n)&&!Q.pecas.some(o=>o.tipo===k&&o.cena===n));if(t&&qCenaOk(n))qComecar(t)}
{const a0=agir;agir=function(){if(QP.on&&G&&scene&&['terreno','agro'].includes(scene.nome))return qColocar();return a0()}}
{const e0=entrarCena;entrarCena=function(n,x,y){const r=e0(n,x,y);if(QP.on&&!['terreno','agro'].includes(n)){if(QP.mover){qParar();toast('Mudança de lugar cancelada.')}else{QP.on=false;qBarra()}}if(G&&G.quintal&&G.quintal.kits.length&&['terreno','agro'].includes(n))setTimeout(qProximoKit,500);return r}}
function qBarra(){let b=document.getElementById('qbar');if(!b){b=document.createElement('div');b.id='qbar';b.setAttribute('hidden','');document.body.appendChild(b);
  b.addEventListener('click',e=>{const t=e.target.closest('button');if(!t)return;e.stopPropagation();if(t.dataset.q==='ok')qColocar();else if(t.dataset.q==='x'){qParar();toast('Montagem adiada: a peça fica guardada até você voltar aqui.')}else if(t.dataset.q==='tam'){QP.s=0}})}
 if(!QP.on){b.hidden=true;return}b.hidden=false;b.innerHTML=`<span>${QP.mover?'Movendo':'Montar'}: ${QT[QP.tipo].n}</span><button class="y" data-q="ok">Colocar aqui</button><button data-q="x">${QP.mover?'Cancelar':'Depois'}</button>`}
{const st=document.createElement('style');st.textContent='#qbar{position:fixed;left:50%;transform:translateX(-50%);top:calc(64px + env(safe-area-inset-top,0px));display:flex;gap:6px;align-items:center;z-index:6;background:rgba(58,36,18,.88);border:2px solid var(--edge,#5A3414);border-radius:6px;padding:4px 8px;pointer-events:auto}#qbar span{color:#F6E4B8;font-size:13px}#qbar button{padding:4px 10px}#qbar[hidden]{display:none}@media (max-width:700px){#qbar{top:auto;bottom:calc(160px + env(safe-area-inset-bottom,0px))}#qbar span{display:none}}';document.head.appendChild(st)}
// fantasma no chão
{const dp0=drawPradArea;drawPradArea=function(c,t){dp0(c,t);if(!QP.on||!scene||!G||!['terreno','agro'].includes(scene.nome))return;const [w,h]=QT[QP.tipo].tam[QP.s],[x,y]=qRetFrente(w,h);
 const ok=qLivre(scene,x,y,w,h,QP.mover)&&(!QT[QP.tipo].so||QT[QP.tipo].so===scene.nome);c.save();c.globalAlpha=.5;qDesenha(c,{tipo:QP.tipo,s:QP.s,cesto:{}},x*TS,y*TS,w*TS,h*TS,t);c.globalAlpha=.35;R(c,ok?'#5AE05A':'#E04040',x*TS,y*TS,w*TS,h*TS);c.restore();
 c.strokeStyle=ok?'#2A8A2A':'#A02020';c.lineWidth=1;c.strokeRect(x*TS+.5,y*TS+.5,w*TS-1,h*TS-1)}}
// ---- desenho ----
function qDesenha(c,p,X,Y,W,Hh,t){const tp=p.tipo,s=p.s||0;R(c,'rgba(0,0,0,.15)',X+1,Y+Hh-3,W-2,3);
 if(tp==='horta'){R(c,'#6A4A2A',X,Y+1,W,Hh-2);const lin=Math.max(2,Math.floor((Hh-2)/7));for(let j=0;j<lin;j++){const yy=Y+3+j*Math.floor((Hh-4)/lin);R(c,'#4A3020',X+2,yy,W-4,5);for(let i=X+3;i<X+W-3;i+=4){const h=H(i,yy);R(c,['#3E9A3A','#5AAE44','#2E7A2A'][h%3],i,yy-2+(h%2),3,4);if(h%5===0)R(c,'#E8402A',i+1,yy,1,1);if(h%7===1)R(c,'#E8D040',i,yy+1,1,1)}}
  for(let i=0;i<W;i+=4)R(c,'#8A6A3A',X+i,Y,2,2);return}
 if(tp==='minhocario'){const n=[2,4,8][s];for(let k=0;k<n;k++){const col=k%Math.ceil(n/2),row=Math.floor(k/Math.ceil(n/2)),bx=X+3+col*Math.floor((W-6)/Math.ceil(n/2)),by=Y+Hh-14-row*0;R(c,'#5A8AC8',bx,by+row*-5,10,10);R(c,'#3A6AA8',bx,by+row*-5,10,2);R(c,'#4A3020',bx+2,by+2+row*-5,6,3);R(c,'#E88AA0',bx+3+(Math.floor(t*2+k)%3),by+3+row*-5,2,1)}return}
 if(tp==='composteira'){const n=[1,2,3][s],bw=Math.floor((W-2)/n);for(let k=0;k<n;k++){const bx=X+1+k*bw;R(c,'#8A5A2A',bx,Y+Hh-18,bw-1,16);R(c,'#5A3414',bx,Y+Hh-18,bw-1,2);R(c,'#5A3A1A',bx+2,Y+Hh-14,bw-5,10);for(let i=0;i<bw-6;i+=3)R(c,['#7A5A2A','#3E7A2A','#A88A4A'][H(bx+i,k)%3],bx+3+i,Y+Hh-15+(H(i,k)%3),2,2)}
  if(Math.floor(t*1.5)%2)R(c,'rgba(255,255,255,.35)',X+W/2,Y+Hh-22,2,3);return}
 if(tp==='pomar'){const n=[4,8,15][s];R(c,'#5A8A3A',X,Y,W,Hh);for(let k=0;k<n;k++){const h=H(k*13,s),x=X+4+(h%Math.max(1,W-10)),y=Y+8+((h>>>5)%Math.max(1,Hh-12));const ban=k%2===0;
  if(ban){R(c,'#6A8A3A',x+2,y-2,2,8);blob(c,x+3,y-4,6,4,'#3E9A3A');R(c,'#E8D040',x+4,y-1,2,3)}else{R(c,'#8A6A3A',x+2,y-4,1,9);blob(c,x+2,y-6,5,3,'#2E7A2A');R(c,'#E8962A',x+1,y-3,2,3)}}return}
 if(tp==='galinheiro'){R(c,'#C8A86A',X,Y+4,W,Hh-4);for(let i=0;i<W;i+=3)R(c,'#8A6A3A',X+i,Y+4,1,Hh-4);R(c,'#A08A6A',X,Y+4,W,1);R(c,'#A08A6A',X,Y+Hh-1,W,1);
  const cw=Math.min(22,Math.floor(W*.45));R(c,'#8A5A2A',X+2,Y-6,cw,14);R(c,'#B8442A',X,Y-10,cw+4,5);R(c,'#8A2A1A',X,Y-6,cw+4,1);R(c,'#2A1A0C',X+cw/2-1,Y+1,4,7);
  const A=[3,6,10][s];for(let k=0;k<A;k++){const a=t*.6+k*1.7,gx=X+cw+4+((Math.sin(a)*.5+.5)*Math.max(4,W-cw-10))|0,gy=Y+8+((k*5)%Math.max(4,Hh-12))+Math.round(Math.sin(a*2))*1;R(c,k%3?'#F4F0E0':'#C8743A',gx,gy,4,3);R(c,'#D8302A',gx+(Math.sin(a)>0?3:0),gy-1,1,1);if(Math.floor(t*4+k)%5===0)R(c,'#E8A62A',gx+(Math.sin(a)>0?4:-1),gy+1,1,1)}return}
 if(tp==='tanque'){R(c,'#2A3A4A',X+1,Y+2,W-2,Hh-3);R(c,'#3A7AB8',X+3,Y+4,W-6,Hh-7);R(c,'#5A9AD8',X+3,Y+4,W-6,2);const n=[2,4,7][s];for(let k=0;k<n;k++){const a=t*.8+k*2.3,fx=X+6+((Math.sin(a)*.5+.5)*(W-14))|0,fy=Y+7+((k*4)%Math.max(2,Hh-12));R(c,'#8AA8B8',fx,fy,4,2);R(c,'#6A8898',fx+(Math.cos(a)>0?-1:4),fy,1,2)}
  if(Math.floor(t*2)%3===0)R(c,'#CFE8FF',X+W/2,Y+Hh/2,3,1);return}
 if(tp==='apiario'){const n=[2,5,10][s],por=Math.ceil(n/Math.max(1,Math.round(Hh/16)));for(let k=0;k<n;k++){const col=k%por,row=Math.floor(k/por),bx=X+2+col*Math.floor((W-4)/por),by=Y+Hh-14-row*14;
  R(c,'#6A4A2A',bx+1,by+10,1,3);R(c,'#6A4A2A',bx+8,by+10,1,3);R(c,'#F4EFE0',bx,by,10,10);R(c,'#D8D0B8',bx,by+5,10,1);R(c,'#8A8A8A',bx-1,by-1,12,2);R(c,'#2A1A0C',bx+3,by+8,4,1);
  if(!p.fora||p.fora<=G.dia)for(let i=0;i<2;i++){const a=t*4+k+i*2;R(c,'#2A1A0C',bx+5+Math.round(Math.cos(a)*6),by+4+Math.round(Math.sin(a*1.4)*4),1,1)}}return}}
DESENHO_OBJ.quint=(c,o,t)=>{qDesenha(c,o.p,o.x*TS,o.y*TS,o.w*TS,o.h*TS,t);const tem=Object.values(o.p.cesto||{}).some(v=>v>=1);if(tem&&Math.floor(t*2)%2===0){const X=(o.x+o.w)*TS-6,Y=o.y*TS-6;R(c,'#3A2412',X-1,Y-1,7,7);R(c,'#F2C230',X,Y,5,5)}};
ROTULO_OBJ.quint=o=>{const p=o.p,n=Object.values(p.cesto||{}).reduce((a,v)=>a+Math.floor(v),0);return `${QT[p.tipo].n} ${QT_TAM[p.s]}${n?` · ${n} para colher`:''}${p.fora>G.dia?' · colmeias na polinização':''}`};
ACAO_OBJ.quint=o=>abrirPeca(o.p);
// ---- ficha da peça ----
function abrirPeca(p){const T=QT[p.tipo],r=qProd(p),Q=G.quintal;
 const itens=Object.entries(p.cesto||{}).filter(([,v])=>v>=1),ap=p.tipo==='apiario',podeApi=!ap||(Q.eq.macacao&&Q.eq.fumigador);
 SHEETFN.qColher=()=>{if(!podeApi)return toast('Precisa do macacão e do fumigador (Meu viveiro → Quintal).',3500);if(!cansa(ap?4:2))return;let n=0,falta=0;
  for(const [k,v] of Object.entries(p.cesto)){const q=Math.floor(v);if(q<1)continue;if(guardarItem(k,q)){p.cesto[k]-=q;n+=q}else falta++}
  if(n){usar('cesto');sfx('coleta');ganhaXP(Math.min(30,2+n));G.est.qColheu=(G.est.qColheu||0)+n;juiceTexto(`+${n} do quintal`,'#F2C230')}if(falta)toast('Mochila cheia: parte ficou no cesto.');abrirPeca(p)};
 SHEETFN.qAmpliar=()=>{const s=p.s+1;if(s>2)return;const c=T.c[s];if(G.nivel<T.nv[s])return toast(`Abre no nível ${T.nv[s]}.`);if(G.din<c)return toast('Dinheiro insuficiente.');
  const sc=SCN[p.cena],[w,h]=T.tam[s];let pos=null;for(const [dx,dy] of [[0,0],[-1,0],[0,-1],[-1,-1],[1,0],[0,1],[-2,0],[0,-2],[-2,-1],[-1,-2]])if(qLivre(sc,p.x+dx,p.y+dy,w,h,p)){pos=[p.x+dx,p.y+dy];break}
  if(!pos)return toast('Não cabe aqui: use "Mudar de lugar" para levar a peça a um espaço maior e amplie de novo.',4500);
  comTag([null,'Quintal (obras)'],()=>gastar(c));p.s=s;p.x=pos[0];p.y=pos[1];aplicarQuintal();if(scene===SCN[p.cena])buildBg();sfx('compra');ganhaXP(20);log(`Quintal: ${T.n} ampliado para ${QT_TAM[s]}.`,'good');abrirPeca(p)};
 SHEETFN.qMover=()=>{if(scene!==SCN[p.cena])return toast('Vá até a peça para mudar de lugar.');fecharSheet();qComecar(p.tipo,p)};
 SHEETFN.qPoli=()=>{const P=Q.poli;if(!P||p.fora>G.dia)return;p.fora=G.dia+P.dias;p.poliV=P.v;Q.poli=null;sfx('compra');log(`Polinização: ${P.n} colmeias foram para ${P.cli}.`,'good');toast(`As colmeias foram para o ${P.cult} de ${P.cli}. Voltam no dia ${p.fora+1} com o pagamento.`,4500);abrirPeca(p)};
 const sin=(QSIN[p.tipo]||[]).map(([tp,f,tx])=>`${(tp==='apiario'?qAbelhaPerto(p):qViz(p,tp))?'✓':'○'} ${QT[tp]?QT[tp].n:tp}: ${tx}`).join('<br>');
 const dia=Object.entries(r.itens).filter(([,v])=>v>0).map(([k,v])=>`${BOLSA[k].n.toLowerCase()} ${v<1?'~1 a cada '+Math.round(1/v)+' dias':v.toFixed(1).replace('.',',')+'/dia'}`).join(' · ');
 let h=`<p class="sm">${T.t}</p><div class="grid"><div class="card"><span class="sm dim">Tamanho</span><b class="px">${QT_TAM[p.s]}</b><span class="sm">${T.cap[p.s]}</span></div><div class="card"><span class="sm dim">Produção</span><span class="sm">${dia||'parada'}</span>${r.custo?`<span class="sm dim">ração: ${brl(r.custo)}/dia</span>`:''}</div></div>
  <p class="sm"><b>Vizinhas que ajudam</b> (até 8 passos):<br>${sin}</p>`;
 if(ap){h+=`<p class="sm">${Q.eq.macacao?'✓':'✗'} macacão · ${Q.eq.fumigador?'✓':'✗'} fumigador · ${Q.eq.centrifuga?'✓ centrífuga':'○ sem centrífuga (o mel colhido cai pela metade)'}</p>`;
  if(p.fora>G.dia)h+=`<p class="aviso">As colmeias estão polinizando lavoura vizinha. Voltam no dia ${p.fora+1}.</p>`;
  else if(Q.poli&&p.s>=1)h+=`<div class="card"><b>Pedido de polinização</b><span class="sm">${Q.poli.cli} quer ${Q.poli.n} colmeias para a florada do ${Q.poli.cult} por ${Q.poli.dias} dias e paga ${brl(Q.poli.v)}. Enquanto isso, o apiário não produz mel.</span><button class="y" data-fn="qPoli">Aceitar</button></div>`;
  else if(p.s<1)h+=`<p class="sm dim">Com 5 colmeias ou mais, sítios vizinhos pedem colmeias alugadas para polinizar as lavouras.</p>`}
 h+=`<p class="sm"><b>No cesto:</b> ${itens.length?itens.map(([k,v])=>`${Math.floor(v)} ${BOLSA[k].n.toLowerCase()}`).join(' · '):'nada ainda'} <span class="dim">(guarda até 7 dias)</span></p>`;
 const prox=p.s<2?`Ampliar para ${QT_TAM[p.s+1]} · ${brl(T.c[p.s+1])}${G.nivel<T.nv[p.s+1]?` (nível ${T.nv[p.s+1]})`:''}`:null;
 sheet(`${T.n} (${QT_TAM[p.s]})`,h+`<div class="row"><button class="y" data-fn="qColher" ${itens.length?'':'disabled'}>Colher</button>${prox?`<button data-fn="qAmpliar" ${G.din<T.c[p.s+1]||G.nivel<T.nv[p.s+1]?'disabled':''}>${prox}</button>`:''}<button data-fn="qMover">Mudar de lugar</button></div>`)}
// ---- loja (aba "Quintal" do Meu viveiro: computador, escritório e Agropecuária) ----
function qIcone(cv){const tp=cv.dataset.q,c=cv.getContext('2d');c.imageSmoothingEnabled=false;c.clearRect(0,0,48,48);R(c,'#9AC070',0,0,48,48);if(QT[tp]){const [w,h]=QT[tp].tam[0];const k=Math.min(40/(w*TS),40/(h*TS),1);c.save();c.translate(4,8);c.scale(k,k);qDesenha(c,{tipo:tp,s:0,cesto:{}},0,0,w*TS,h*TS,1);c.restore()}
 else if(tp==='macacao'){R(c,'#F4EFE0',16,12,16,26);R(c,'#2A2A2A',18,6,12,10);R(c,'#4A4A4A',19,7,10,8)}else if(tp==='fumigador'){R(c,'#B8B8B8',18,16,12,20);R(c,'#8A5A2A',30,22,8,10);R(c,'#8A8A8A',20,10,6,6);R(c,'rgba(255,255,255,.6)',22,4,4,4)}else if(tp==='centrifuga'){R(c,'#C8C8C8',12,14,24,26);R(c,'#8A8A8A',12,14,24,3);R(c,'#E8A62A',20,34,8,4)}}
function abrirLojaQuintal(){const Q=G.quintal;SHEETFN.mvTab=ds=>abrirMeuViveiro(ds.t);
 SHEETFN.qCompra=ds=>{const tp=ds.q,T=QT[tp];if(G.nivel<T.nv[0]||G.din<T.c[0])return;const tem=Q.pecas.filter(p=>p.tipo===tp).length+Q.kits.filter(k=>k===tp).length;if(tem>=(T.so?1:2))return toast('Você já tem o máximo dessa peça.');
  comTag([null,'Quintal (obras)'],()=>gastar(T.c[0]));Q.kits.push(tp);sfx('compra');log(`Quintal: comprou ${T.n} (${brl(T.c[0])}).`,'good');
  const n=scene&&scene.nome;if(n&&qCenaOk(n)&&(!T.so||T.so===n)){fecharSheet();setTimeout(()=>{if(!QP.on&&Q.kits.includes(tp))qComecar(tp)},200)}else{toast(`${T.n} comprado! Vá ao ${T.so?'agrofloresta':'terreno (pelo portão perto da casa) ou à agrofloresta'} para montar.`,4500);abrirLojaQuintal()}};
 SHEETFN.qEq=ds=>{const E=QEQ[ds.q];if(Q.eq[ds.q]||G.din<E.c||G.nivel<E.nv)return;comTag([null,'Quintal (obras)'],()=>gastar(E.c));Q.eq[ds.q]=1;sfx('compra');abrirLojaQuintal()};
 const abas=MV_ABAS.map(([k,t])=>`<button data-fn="mvTab" data-t="${k}" class="${k==='quintal'?'y':''}">${t}</button>`).join('');
 const onde=`${qCenaOk('terreno')?'✓':'○'} terreno perto da casa${qCenaOk('terreno')?'':' (ache o portão velho no canto sudoeste do viveiro)'} · ${qCenaOk('agro')?'✓':'○'} agrofloresta${qCenaOk('agro')?'':' (compre na placa da agrofloresta)'}`;
 const card=tp=>{const T=QT[tp],ps=Q.pecas.filter(p=>p.tipo===tp),k=Q.kits.filter(x=>x===tp).length,mx=T.so?1:2,lock=G.nivel<T.nv[0];
  const st=ps.length?`<span class="tag g">${ps.map(p=>`${QT_TAM[p.s]} no ${p.cena==='agro'?'agrofloresta':'terreno'}`).join(', ')}</span>`:'';
  return `<div class="card"><div class="row" style="flex-wrap:nowrap;align-items:flex-start"><canvas class="mvic" data-q="${tp}" width="48" height="48"></canvas><div><h3>${T.n}</h3><p class="sm">${T.t}</p><p class="sm dim">${QT_TAM.map((t,i)=>`${t}: ${T.cap[i]}, ${brl(T.c[i])}${i?' a mais':''} (nível ${T.nv[i]})`).join('<br>')}</p></div></div>${st}${k?`<span class="tag y">${k} para montar</span>`:''}
   ${ps.length+k<mx?(lock?`<span class="tag">Nível ${T.nv[0]}</span>`:`<button class="y" data-fn="qCompra" data-q="${tp}" ${G.din<T.c[0]?'disabled':''}>Comprar pequeno · ${brl(T.c[0])}</button>`):''}</div>`};
 const eq=Object.entries(QEQ).map(([id,E])=>`<div class="card"><div class="row" style="flex-wrap:nowrap;align-items:flex-start"><canvas class="mvic" data-q="${id}" width="48" height="48"></canvas><div><h3>${E.n}</h3><p class="sm">${E.t}</p></div></div>${Q.eq[id]?'<span class="tag g">Comprado</span>':G.nivel<E.nv?`<span class="tag">Nível ${E.nv}</span>`:`<button class="y" data-fn="qEq" data-q="${id}" ${G.din<E.c?'disabled':''}>Comprar · ${brl(E.c)}</button>`}</div>`).join('');
 sheet('Meu viveiro',`<div class="row">${abas}</div><p class="sm">Monte o quintal do seu jeito, peça por peça, em qualquer ordem: no terreno perto da casa ou na agrofloresta. Cada peça tem 3 tamanhos e muda de lugar quando quiser. Peças vizinhas se ajudam (como no Sisteminha da Embrapa). Caixa: <b class="px">${brl(G.din)}</b></p><p class="sm">${onde}</p>
  <div class="grid">${QT_ORD.map(card).join('')}</div><h3>Para o apiário</h3><div class="grid">${eq}</div><p class="sm dim">Comprou? A peça vai junto com você: no terreno ou na agrofloresta aparece o contorno para escolher o lugar.</p>`);
 document.querySelectorAll('#sheet canvas.mvic').forEach(qIcone)}
MV_ABAS.splice(MV_ABAS.length-1,0,['quintal','Quintal',[]]);
{const a0=abrirMeuViveiro;abrirMeuViveiro=function(tab,origem){if(tab==='quintal'||(!tab&&mvTab==='quintal')){if(tab)mvTab=tab;if(origem)abrirMeuViveiro._o=origem;return abrirLojaQuintal()}return a0(tab,origem)}}
// livro do saber
SABER.quintal={cat:'agro',t:'Quintal produtivo',pags:[
 `<p>Um <b>quintal produtivo</b> junta pequenas criações e plantios que se ajudam: a sobra de um alimenta o outro. É a ideia do <b>Sisteminha</b>, criado pela Embrapa Meio-Norte para famílias produzirem a própria comida em pouco espaço.</p><p>No jogo, cada peça é montada onde você quiser e tem três tamanhos. Peças vizinhas (até 8 passos) ganham bônus.</p>`,
 `<p><b>Quem ajuda quem:</b></p><p>• Tanque → horta: a água com resto de ração e fezes dos peixes é adubo líquido.<br>• Minhocário → tanque: as minhocas viram ração.<br>• Galinheiro → composteira: esterco rico em nitrogênio acelera o composto.<br>• Horta → galinheiro: sobras viram comida.<br>• Abelhas → horta e pomar: polinização dá mais frutos.</p>`,
 `<p><b>Apiário de abelha africanizada</b> (<i>Apis mellifera</i>): a abelha do Brasil é um híbrido das abelhas europeias com as africanas trazidas em 1956. Produz muito mel, mas defende a colmeia em grupo.</p><p>Por isso o apiário fica <b>longe de casas, estradas e animais presos</b>, e só se trabalha nele de macacão, máscara, luvas e fumigador. A centrífuga tira o mel sem quebrar os favos, que voltam para a colmeia.</p><p>Sítios vizinhos alugam colmeias na florada: a polinização aumenta a colheita de café, caju, melão e melancia. O maracujá é diferente: quem poliniza a flor grande dele é a mamangava, não a abelha do apiário.</p>`]};
