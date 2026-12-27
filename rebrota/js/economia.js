"use strict";
/* ---------- 1.12: dinheiro mais gostoso de ver, extrato da manhã, gastar na vila e na natureza, doações e legado ----------
   1) Animação: no ganho, moedinhas voam da cabeça do jogador até o contador de R$ (e ganhos grandes tocam caixa registradora);
      no gasto, o contador pisca em vermelho, sobe um "−R$" e um som de moedas descendo. Extrato do dia (G.ext) por categoria:
      DIN_TAG diz de onde veio/para onde foi (padrão: "vendas e serviços" / "compras"); a noite separa vendas da noite e custos fixos.
   2) Mural da prefeitura (vila) e escritório: Obras na vila (mudam o desenho da vila, dão reputação e legado), Natureza
      (ações pagas pelo jogador), Doações em dinheiro (recibo, reputação limitada por semana) e Legado (títulos acima da reputação).
   3) Renda nova pequena: visitas guiadas (depois do centro de educação ambiental) e pagamento por serviços ambientais (PSA)
      pelas áreas restauradas. Valores em docs/compras.md e docs/avaliacao-progressao.md (seção 1.12). */

/* ===== 1. dinheiro ===== */
let DIN_TAG=null;
const comTag=(tag,f)=>{const t0=DIN_TAG;DIN_TAG=tag;try{return f()}finally{DIN_TAG=t0}};
function extAdd(tipo,v){if(!G||!(v>0))return;G.ext=G.ext||{ent:{},sai:{}};const tg=Array.isArray(DIN_TAG)?DIN_TAG[tipo==='ent'?0:1]:DIN_TAG;const k=tg||(tipo==='ent'?'Vendas e serviços':'Compras');G.ext[tipo][k]=(G.ext[tipo][k]||0)+v}
{const g0=ganhouDin;ganhouDin=function(d){extAdd('ent',d);return g0(d)}}
const DINS={acum:0,timer:0};
function gastouDin(d){if(!G||d<.005)return;extAdd('sai',d);if(DINJ.mudo)return;DINS.acum+=d;clearTimeout(DINS.timer);DINS.timer=setTimeout(()=>{const v=DINS.acum;DINS.acum=0;mostraGasto(v)},150)}
{const g0=garantirExtra;garantirExtra=function(){g0();if(!G)return;const d=Object.getOwnPropertyDescriptor(G,'din');if(!d||!d.set||d.set._gasto)return;const s0=d.set,g1=d.get;
 const set=n=>{const antes=g1();s0(n);const dif=g1()-antes;if(dif<0)gastouDin(-dif)};set._gasto=1;set._juice=1;Object.defineProperty(G,'din',{enumerable:true,configurable:true,get:g1,set})}}
function telaDoJogador(){const cv=document.getElementById('game');if(!cv||!G)return null;const r=cv.getBoundingClientRect();return [r.left+(G.px*TS-camX)/VW*r.width,r.top+(G.py*TS-14-camY)/VH*r.height]}
function moedasVoam(n,de,para,cor){if(!de||!para)return;for(let i=0;i<n;i++){const m=document.createElement('i');m.className='moedav';m.style.cssText=`left:${de[0]}px;top:${de[1]}px;background:${cor||'#F2C230'}`;document.body.appendChild(m);
 setTimeout(()=>{m.style.transform=`translate(${para[0]-de[0]+(Math.random()-.5)*10}px,${para[1]-de[1]}px) scale(.7)`;m.style.opacity='.2'},30+i*70);setTimeout(()=>m.remove(),900+i*70)}}
function centroDin(){const el=document.getElementById('hDin');if(!el)return null;const r=el.getBoundingClientRect();return r.width?[r.left+r.width/2,r.top+r.height/2]:null}
{const m0=mostraGanho;mostraGanho=function(v){m0(v);try{moedasVoam(Math.min(9,2+Math.round(Math.log10(Math.max(1,v))*2)),telaDoJogador(),centroDin());if(v>=500)setTimeout(()=>sfx('caixa'),500)}catch(e){}}}
function mostraGasto(v){if(!G)return;try{sfx('gasto')}catch(e){}const el=document.getElementById('hDin');if(el){el.classList.remove('gasto');void el.offsetWidth;el.classList.add('gasto');clearTimeout(el._tgs);el._tgs=setTimeout(()=>el.classList.remove('gasto'),900)}
 const c=centroDin();if(c&&v>=1){const t=document.createElement('b');t.className='menosdin';t.textContent='−'+brl(v);t.style.left=c[0]+'px';t.style.top=(c[1]+12)+'px';document.body.appendChild(t);setTimeout(()=>t.remove(),1300);if(v>=50)moedasVoam(Math.min(6,1+Math.round(Math.log10(v))),c,[c[0]+(Math.random()-.5)*60,c[1]+70],'#C8A040')}}
{const s0=sfx;sfx=function(k){if(k!=='caixa'&&k!=='gasto')return s0(k);const c=AU.ctx;if(!c||!AU.on)return;if(typeof somToca==='function'&&somToca(k))return;const t=c.currentTime+.01;
 if(k==='caixa'){nota(n2f(96),t,.05,'square',.04);nota(n2f(91),t+.05,.05,'square',.04);ruido(t+.1,.08,.08,5200);nota(n2f(100),t+.18,.35,'triangle',.08)}
 else{nota(n2f(79),t,.06,'triangle',.07);nota(n2f(74),t+.06,.06,'triangle',.06);nota(n2f(67),t+.12,.12,'triangle',.05)}}}
(()=>{const st=document.createElement('style');st.textContent=`.moedav{position:fixed;z-index:30;width:7px;height:7px;border-radius:50%;border:1px solid #8A5A10;pointer-events:none;transition:transform .75s cubic-bezier(.3,.6,.4,1),opacity .75s ease-in}
 .menosdin{position:fixed;z-index:30;transform:translateX(-50%);color:#FFD0C0;text-shadow:0 1px 0 #6A1A10,1px 0 0 #6A1A10,-1px 0 0 #6A1A10,0 -1px 0 #6A1A10;font:12px Silkscreen,monospace;pointer-events:none;animation:menosdin 1.2s ease-out forwards}
 @keyframes menosdin{from{opacity:1;margin-top:0}to{opacity:0;margin-top:22px}}#hDin.gasto{animation:gastoDin .7s ease-out;background:#FFD8CC}@keyframes gastoDin{0%{transform:scale(1)}30%{transform:scale(.92)}100%{transform:scale(1)}}
 .extrato td{padding:1px 6px}.extrato .v{text-align:right;font-family:var(--px)}.legadobar{height:8px;background:#E8E0C8;border:1px solid #C8B898}.legadobar i{display:block;height:100%;background:#3E8A44}`;document.head.appendChild(st)})();
// a noite: entradas são "vendas e produção da noite", saídas são "custos fixos e equipe"
{const d0=dormir;dormir=function(){const r=comTag(['Vendas e produção da noite','Custos fixos e equipe'],()=>d0.apply(this,arguments));if(G){G.extOntem=G.ext||{ent:{},sai:{}};G.ext={ent:{},sai:{}}}return r}}
function htmlExtrato(E){if(!E)return '';const lin=(o,s)=>Object.entries(o).filter(([,v])=>v>=.01).sort((a,b)=>b[1]-a[1]).map(([k,v])=>`<tr><td>${k}</td><td class="v" style="color:${s>0?'#2E7A2A':'#B0301E'}">${s>0?'+':'−'}${brl(v)}</td></tr>`).join('');
 const te=Object.values(E.ent).reduce((a,b)=>a+b,0),ts=Object.values(E.sai).reduce((a,b)=>a+b,0);if(te<.01&&ts<.01)return '';
 return `<details class="card"><summary class="sm"><b>Extrato de ontem:</b> entrou <b style="color:#2E7A2A">${brl(te)}</b>, saiu <b style="color:#B0301E">${brl(ts)}</b> (saldo ${te-ts>=0?'+':'−'}${brl(Math.abs(te-ts))})</summary><table class="extrato sm">${lin(E.ent,1)}${lin(E.sai,-1)}</table></details>`}
{const s0=sheet;sheet=function(t,body,btns){if(/^Bom dia!/.test(t)&&G&&G.extOntem)body=htmlExtrato(G.extOntem)+body;return s0(t,body,btns)}}

/* ===== 2. legado ===== */
const LEGADO_T=[[0,'Começando a retribuir'],[10,'Vizinho do bem'],[30,'Amigo da vila'],[60,'Guardião da natureza'],[100,'Benfeitor regional'],[160,'Patrono da restauração'],[250,'Lenda verde do Brasil']];
const legNome=(v=G.legado||0)=>LEGADO_T.filter(x=>v>=x[0]).pop()[1];
function ganhaLegado(n,motivo){const a=legNome();G.legado=(G.legado||0)+n;const b=legNome();if(motivo)log(`Legado +${n}: ${motivo}.`,'good');juiceTexto(`+${n} legado`,'#9CE0FF');if(a!==b){setTimeout(()=>{toast(`Novo título de legado: "${b}"!`,4500);sfx('nivel')},700)}}
{const g0=garantirExtra;garantirExtra=function(){g0();G.legado=G.legado||0;G.obras=G.obras||{};G.natu=G.natu||{};G.doac=G.doac||{sem:-1,rep:0,total:0,lista:[]};G.ext=G.ext||{ent:{},sai:{}};G.psaHa=G.psaHa||0;aplicarObras()}}

/* ===== obras na vila ===== */
const OBRAS={
 coleta:{n:'Ponto de coleta seletiva',c:2500,mudas:0,nv:2,rep:2,leg:4,dias:2,t:'Contêineres coloridos para papel, plástico, metal e vidro, perto do mercadinho. O lixo para de ir parar no rio.',efeito:'Moradores mais contentes: +2 clientes no balcão por dia.'},
 horta:{n:'Horta comunitária',c:4000,mudas:0,nv:3,rep:3,leg:6,dias:3,t:'Canteiros de verduras cuidados pelos moradores, atrás das casas.',efeito:'Ingredientes do mercadinho 10% mais baratos.'},
 feira:{n:'Feira de sábado',c:6000,mudas:0,nv:4,rep:3,leg:6,dias:3,t:'Barracas em frente à escola. Todo sábado a vila inteira passa por lá.',efeito:'Aos sábados (a cada 7 dias) o balcão atende 30 clientes a mais.'},
 arboriza:{n:'Arborização da rua de baixo',c:8000,mudas:30,nv:4,rep:4,leg:10,dias:4,t:'Árvores nativas plantadas ao longo da rua das casas, com bancos na sombra.',efeito:'+1 de reputação a cada 30 dias (a vila lembra de você).'},
 ciclovia:{n:'Ciclovia',c:15000,mudas:20,nv:6,rep:5,leg:12,dias:5,t:'Faixa vermelha para bicicletas na rua principal, com canteiros de flores nativas.',efeito:'Você anda 10% mais rápido na vila.'},
 centro:{n:'Centro de educação ambiental',c:30000,mudas:50,nv:8,repMin:45,rep:8,leg:20,dias:7,t:'Casa de madeira com biblioteca, sala de aula e viveiro-escola, no canto norte da vila.',efeito:'Libera visitas guiadas e oficinas no viveiro (renda extra).'}};
const OBRA_ORD=['coleta','horta','feira','arboriza','ciclovia','centro'];
const obraPronta=k=>G&&G.obras&&G.obras[k]&&G.obras[k].fim<=G.dia;
function mudasProntas(){return G.lotes.filter(l=>l.fase==='pronta'&&l.local!=='caixa').reduce((a,l)=>a+l.qtd,0)}
function usaMudas(n){const ls=G.lotes.filter(l=>l.fase==='pronta'&&l.local!=='caixa').sort((a,b)=>SP[a.sp].preco-SP[b.sp].preco);for(const l of ls){if(n<=0)break;const u=Math.min(n,l.qtd);l.qtd-=u;n-=u;if(l.qtd<=0)remover(l)}}
function iniciarObra(k){const O=OBRAS[k];if(G.obras[k])return;if(G.nivel<O.nv)return toast(`Abre no nível ${O.nv}.`);if(O.repMin&&G.rep<O.repMin)return toast(`Precisa de reputação ${O.repMin}.`);
 if(G.din<O.c)return toast('Dinheiro insuficiente.');if(O.mudas&&mudasProntas()<O.mudas)return toast(`Precisa de ${O.mudas} mudas prontas no viveiro (doadas para a obra).`);
 comTag([null,'Obras e doações'],()=>gastar(O.c));if(O.mudas)usaMudas(O.mudas);G.obras[k]={ini:G.dia,fim:G.dia+O.dias};sfx('compra');log(`Obra na vila: ${O.n} (${brl(O.c)}${O.mudas?` e ${O.mudas} mudas`:''}). Fica pronta em ${O.dias} dias.`,'good');
 toast(`${O.n}: obra começou! Pronta em ${O.dias} dias.`,3500);aplicarObras();abrirMural('obras')}
function aplicarObras(){const sc=SCN.vila;if(!sc||!G)return;sc.extra=(sc.extra||[]).filter(o=>!o._obra);
 const add=o=>{o._obra=1;sc.extra.push(o)};for(const k of OBRA_ORD){const ob=G.obras[k];if(!ob)continue;const pronta=ob.fim<=G.dia;
  if(!pronta){const P={coleta:[13,13],horta:[9,16],feira:[24,9],arboriza:[26,16],ciclovia:[6,9],centro:[40,2]}[k];add({k:'obraand',ob:k,x:P[0],y:P[1],w:1,h:1,act:1,solid:false});continue}
  if(k==='coleta')add({k:'obra',ob:k,x:13,y:13,w:3,h:1,act:1});
  if(k==='horta')add({k:'obra',ob:k,x:6,y:16,w:8,h:2,act:1,solid:false});
  if(k==='feira')for(const x of [21,24,28])add({k:'obra',ob:k,v:x,x,y:9,w:2,h:1,act:1});
  if(k==='arboriza'){for(const [x,v] of [[19,0],[25,1],[31,2]])add({k:'deco',tipo:'grande',x,y:16,w:2,h:2,v});add({k:'obra',ob:k,x:22,y:17,w:2,h:1,act:1})}
  if(k==='ciclovia')add({k:'obra',ob:k,x:1,y:11,w:1,h:1,act:1,solid:false});
  if(k==='centro')add({k:'obra',ob:k,x:39,y:1,w:4,h:3,act:1})}
 if(sc.recalc)sc.recalc();if(scene===sc)buildBg()}
// desenho das obras
DESENHO_OBJ.obraand=(c,o,t)=>{const X=o.x*TS,Y=o.y*TS;R(c,'#F2C230',X+2,Y+2,12,10);R(c,'#2A2A2A',X+3,Y+3,2,8);R(c,'#2A2A2A',X+7,Y+3,2,8);R(c,'#2A2A2A',X+11,Y+3,2,8);R(c,'#8A6A40',X+4,Y+12,2,4);R(c,'#8A6A40',X+10,Y+12,2,4);if(Math.floor(t*3)%2)R(c,'#E8642A',X+7,Y-2,2,2)};
ROTULO_OBJ.obraand=o=>`Obra: ${OBRAS[o.ob].n} (pronta no dia ${G.obras[o.ob].fim})`;ACAO_OBJ.obraand=o=>toast(`Os trabalhadores estão erguendo: ${OBRAS[o.ob].n}. Pronta no dia ${G.obras[o.ob].fim}.`,3000);
function placaObra(c,X,Y){R(c,'#5A3414',X+3,Y-1,1,5);R(c,'#3A2412',X-1,Y-6,9,6);R(c,'#C8884A',X,Y-5,7,4);R(c,'#FFF4D6',X+1,Y-4,5,1);R(c,'#FFF4D6',X+1,Y-2,3,1)}
DESENHO_OBJ.obra=(c,o,t)=>{const X=o.x*TS,Y=o.y*TS;switch(o.ob){
 case 'coleta':[['#3A78C8','PAPEL'],['#D8402A','PLÁST'],['#F2C230','METAL']].forEach(([cor],i)=>{const x=X+i*16+2;R(c,'rgba(0,0,0,.2)',x,Y+14,12,2);R(c,tom(cor,.7),x,Y+2,12,13);R(c,cor,x+1,Y+3,10,11);R(c,tom(cor,1.25),x,Y,12,3);R(c,'#F4EFE0',x+3,Y+7,6,2)});placaObra(c,X+46,Y+14);break;
 case 'horta':break;
 case 'feira':{const cor=['#D8402A','#3A78C8','#3E9A3A'][[21,28,33].indexOf(o.v)%3];R(c,'rgba(0,0,0,.2)',X,Y+14,32,2);R(c,'#8A5A2A',X+1,Y-8,2,22);R(c,'#8A5A2A',X+29,Y-8,2,22);for(let i=0;i<32;i+=4)R(c,i%8?cor:'#F4EFE0',X+i,Y-12,4,6);R(c,'#A87A4A',X+2,Y+4,28,5);R(c,'#7A5432',X+2,Y+9,28,1);
  for(let i=0;i<5;i++)R(c,['#E8642A','#F2C230','#9AD040','#C83A5A','#7A4A9A'][(i+o.v)%5],X+5+i*5,Y+2,3,3);break}
 case 'arboriza':R(c,'rgba(0,0,0,.2)',X+2,Y+13,28,2);R(c,'#8A5A2A',X+2,Y+6,28,3);R(c,'#A87A4A',X+2,Y+6,28,1);R(c,'#5A3414',X+5,Y+9,2,5);R(c,'#5A3414',X+25,Y+9,2,5);placaObra(c,X+14,Y+6);break;
 case 'ciclovia':break;
 case 'centro':{const W=o.w*TS,Hh=o.h*TS;R(c,'rgba(0,0,0,.2)',X-2,Y+Hh-2,W+4,4);R(c,'#A87A4A',X,Y+10,W,Hh-10);for(let i=0;i<W;i+=4)R(c,'#8A5A2A',X+i,Y+10,1,Hh-10);R(c,'#2E6A30',X-4,Y,W+8,12);R(c,'#3E8A44',X-4,Y,W+8,3);for(let i=0;i<W+8;i+=6)R(c,'#24561E',X-4+i,Y+6,3,6);
  R(c,'#5A3414',X+W/2-5,Y+Hh-16,10,16);R(c,'#9AD8F0',X+6,Y+18,10,8);R(c,'#9AD8F0',X+W-16,Y+18,10,8);R(c,'#F4EFE0',X+W/2-14,Y+12,28,5);R(c,'#3E8A44',X+W/2-12,Y+13,24,3);placaObra(c,X+W+2,Y+Hh)}}};
ROTULO_OBJ.obra=o=>`${OBRAS[o.ob].n} · obra sua`;ACAO_OBJ.obra=o=>{const O=OBRAS[o.ob];abrirInfo(O.n,`<p>${O.t}</p><p class="sm"><b>Efeito:</b> ${O.efeito}</p><p class="sm dim">Na placa: "Obra feita com a ajuda de ${G.viveiro?esc(G.viveiro):'um viveiro da região'}". Inaugurada no dia ${G.obras[o.ob].fim}.</p>${o.ob==='centro'?'<p class="sm">Agora escolas e turistas marcam visitas guiadas no seu viveiro.</p>':''}`)};
// chão: horta e ciclovia (embaixo de tudo)
{const dp0=drawPradArea;drawPradArea=function(c,t){if(scene&&scene.nome==='vila'&&G&&G.obras){
 if(obraPronta('ciclovia')){for(let x=1;x<SCN.vila.W-1;x++){if(x===17||x===18)continue;R(c,'#B8503A',x*TS,11*TS+7,TS,7);R(c,'#D8705A',x*TS,11*TS+7,TS,1);if(x%3===0)R(c,'#F4EFE0',x*TS+4,11*TS+10,6,1)}}
 if(obraPronta('horta')){const X=6*TS,Y=16*TS;R(c,'#6A4A2A',X-2,Y-2,8*TS+4,2*TS+4);for(let j=0;j<3;j++){R(c,'#4A3020',X,Y+j*10,8*TS,7);for(let i=0;i<8*TS;i+=5){const h=H(i,j);R(c,['#3E9A3A','#5AAE44','#9AD040','#2E7A2A'][h%4],X+i+1,Y+j*10+1+(h%2),3,3);if(h%7===0)R(c,'#E8402A',X+i+2,Y+j*10+2,1,1)}}placaObra(c,X+8*TS+6,Y+10)}}
 return dp0(c,t)}}
// efeitos das obras
{const nd0=novoDiaExtra;novoDiaExtra=function(msgs){nd0(msgs);if(!G.obras)return;let mudou=false;for(const k of OBRA_ORD){const ob=G.obras[k];if(ob&&ob.fim===G.dia&&!ob.inaug){ob.inaug=1;mudou=true;const O=OBRAS[k];msgs.push(`Inauguração na vila: ${O.n}! ${O.efeito}`);mudaRep(O.rep,`obra na vila (${O.n.toLowerCase()})`);ganhaLegado(O.leg,O.n.toLowerCase());G.est.obras=(G.est.obras||0)+1}}
 if(mudou||Object.values(G.obras).some(o=>o.fim===G.dia))aplicarObras();
 if(obraPronta('arboriza')&&G.dia%30===0)mudaRep(1,'a arborização da rua de baixo');
 if(obraPronta('feira')&&G.dia%7===6)msgs.push('Hoje é dia de feira na vila: o balcão recebe mais gente.');
 // visitas guiadas
 if(obraPronta('centro')&&Math.random()<.35){const n=ri(8,30),v=Math.round(n*(12+G.rep/10));comTag(['Visitas guiadas',null],()=>{G.din+=v;G.stats.receita+=v});msgs.push(`Visita guiada: uma turma de ${n} pessoas conheceu o viveiro e pagou ${brl(v)}.`)}
 // pagamento por serviços ambientais pelas áreas restauradas (a cada 7 dias)
 const ha=(G.est&&G.est.haRestaurados)||0;if(ha>0&&G.dia%7===0){const v=Math.round(ha*35+(G.natu.nascente?40:0)+(G.natu.rio?30:0));comTag(['Serviços ambientais (PSA)',null],()=>{G.din+=v;G.stats.receita+=v});msgs.push(`Pagamento por serviços ambientais: ${brl(v)} pelas áreas que você restaurou (${ha.toLocaleString('pt-BR')} ha) e protege.`)}
 // custos das ações de natureza
 let cn=0;for(const k in NATU)if(G.natu[k]&&NATU[k].dia)cn+=NATU[k].dia;if(cn)comTag([null,'Natureza (custos)'],()=>gastar(cn))}}
// clientes extras: coleta (+2 por noite) e feira (+30 na noite de sábado) somam vagas no balcão
{const be0=balcaoExtra;balcaoExtra=function(){let v=be0();if(!G||!G.obras)return v;if(obraPronta('coleta'))v+=2;if(obraPronta('feira')&&G.dia%7===6)v+=30;return v}}
{const lt0=lentidao;lentidao=function(){const v=lt0.apply(this,arguments);return G&&G.cena==='vila'&&obraPronta('ciclovia')?v*1.1:v}}

/* ===== natureza ===== */
const NATU={
 nascente:{n:'Proteger nascentes da região',c:3000,nv:3,rep:3,leg:8,dias:5,dia:0,t:'Cerca, mudas de mata ciliar e placa em três nascentes que abastecem a vila (Código Florestal: raio de 50 m de proteção, Lei 12.651/2012).',ganho:'O PSA semanal ganha +R$ 40.'},
 rio:{n:'Adotar um trecho do rio',c:5000,nv:4,rep:3,leg:8,dias:3,dia:10,t:'Mutirões de limpeza, mudas na margem e monitoramento da água. Custa R$ 10 por dia para manter.',ganho:'O PSA semanal ganha +R$ 30 e aparecem mais peixes no rio.'},
 brigada:{n:'Brigada voluntária contra incêndio',c:8000,nv:5,rep:4,leg:8,dias:4,dia:15,t:'Equipamento, treinamento e aceiros para os voluntários da região. Custa R$ 15 por dia para manter.',ganho:'Os projetos de restauração com risco de fogo deixam de queimar.'},
 soltura:{n:'Centro de soltura de bichos resgatados',c:18000,nv:6,rep:5,leg:12,dias:6,dia:0,t:'Recintos de readaptação e parceria com o órgão ambiental para devolver à mata os animais resgatados do tráfico.',ganho:'Cada bicho preso que você solta vale o dobro de reputação.'},
 corredor:{n:'Corredor ecológico mata–restinga',c:25000,mudas:200,nv:7,rep:6,leg:20,dias:10,dia:0,t:'Faixa de mata plantada ligando a mata à restinga: bichos e sementes passam de um lado para o outro.',ganho:'Mais bichos aparecem nas duas áreas, e as matrizes dão mais sementes.'},
 rppn:{n:'Comprar uma área degradada e criar uma RPPN',c:60000,nv:10,repMin:55,rep:10,leg:40,dias:1,dia:0,t:'Você compra uma área degradada, restaura com o seu dinheiro e ela vira uma Reserva Particular do Patrimônio Natural, protegida para sempre.',ganho:'Abre um projeto de restauração seu (sem cliente). Concluído, vale reputação e legado grandes.'}};
function iniciarNatu(k){const N=NATU[k];if(G.natu[k])return;if(G.nivel<N.nv)return toast(`Abre no nível ${N.nv}.`);if(N.repMin&&G.rep<N.repMin)return toast(`Precisa de reputação ${N.repMin}.`);if(G.din<N.c)return toast('Dinheiro insuficiente.');if(N.mudas&&mudasProntas()<N.mudas)return toast(`Precisa de ${N.mudas} mudas prontas.`);
 comTag([null,'Natureza'],()=>gastar(N.c));if(N.mudas)usaMudas(N.mudas);G.natu[k]={ini:G.dia,fim:G.dia+N.dias};sfx('compra');log(`Natureza: ${N.n} (${brl(N.c)}).`,'good');
 if(k==='rppn')criarProjetoProprio();else toast(`${N.n}: começou! Fica pronto em ${N.dias} dias.`,3500);abrirMural('natureza')}
{const nd0=novoDiaExtra;novoDiaExtra=function(msgs){nd0(msgs);if(!G.natu)return;for(const k in G.natu){const n=G.natu[k];if(n&&n.fim===G.dia&&!n.ok&&k!=='rppn'){n.ok=1;const N=NATU[k];msgs.push(`Natureza: ${N.n} está pronto. ${N.ganho}`);mudaRep(N.rep,N.n.toLowerCase());ganhaLegado(N.leg,N.n.toLowerCase());G.est.natureza=(G.est.natureza||0)+1}}}}
// projeto próprio (RPPN): um projeto de restauração sem cliente, sem bônus em dinheiro, com reputação e legado no fim
function criarProjetoProprio(){let l=[];try{G.pradOfertas=null;l=ofertasPrad()}catch(e){}const o=l&&l[0];if(!o){toast('Abra os projetos de restauração (nível 3) para começar a RPPN.');return}
 o.cliente='Sua RPPN (área própria)';o.orc=0;o.proprio=1;try{aceitarPrad(o)}catch(e){console.error(e)}if(G.prad)G.prad.proprio=1;toast('Área comprada! A RPPN está nos seus projetos: faça o diagnóstico e o plano (pago do seu bolso).',6000)}
{const c0=concluirPrad;concluirPrad=function(nota){const P=G.prad;if(!P||!P.proprio)return c0(nota);const d0=G.din;c0(nota);const bon=G.din-d0;if(bon>0)DINJ.mudo=true,G.din=d0,DINJ.mudo=false;
 if(nota>0){mudaRep(10,'RPPN criada');ganhaLegado(NATU.rppn.leg,'RPPN criada');if(G.natu.rppn)G.natu.rppn.ok=1;G.est.rppn=(G.est.rppn||0)+1;setTimeout(()=>toast('A área virou RPPN: protegida para sempre. Placa com o nome do seu viveiro na entrada!',6000),1500)}}}
{const v0=typeof soltarPreso==='function'?soltarPreso:null;if(v0){soltarPreso=function(){const r0=G.rep;const r=v0.apply(this,arguments);if(G.natu&&G.natu.soltura&&G.natu.soltura.ok&&G.rep>r0)mudaRep(G.rep-r0,'centro de soltura');return r}}}

/* ===== doações em dinheiro ===== */
const DOAC={associacao:{n:'Fundo da associação de moradores',t:'Ajuda a manter o salão, a horta e os mutirões.'},escola:{n:'Bolsas de estudo da escola',t:'Material escolar e passeios de educação ambiental para os alunos.'},mutirao:{n:'Mutirão de plantio da região',t:'Ferramentas, lanche e transporte para os voluntários.'},fauna:{n:'Projeto de resgate de fauna',t:'Veterinário e alimento para bichos resgatados.'}};
function doarDinheiro(k,v){if(G.din<v)return toast('Dinheiro insuficiente.');const sem=Math.floor(G.dia/7);if(G.doac.sem!==sem){G.doac.sem=sem;G.doac.rep=0}
 comTag([null,'Obras e doações'],()=>gastar(v));G.doac.total+=v;G.doac.lista.unshift({k,v,dia:G.dia});G.doac.lista=G.doac.lista.slice(0,30);
 const rep=Math.max(0,Math.min(5-G.doac.rep,v>=10000?6:v>=2000?3:1));if(rep>0){G.doac.rep+=rep;mudaRep(rep,`doação para ${DOAC[k].n.toLowerCase()}`)}ganhaLegado(Math.max(1,Math.round(v/1000)),`doação de ${brl(v)}`);
 sfx('venda');toast(`Recibo: ${brl(v)} para ${DOAC[k].n}. Obrigado!${rep?'':' (A reputação desta semana já subiu o máximo com doações.)'}`,4500);abrirMural('doacoes')}

/* ===== mural (prefeitura, escritório) ===== */
let muralTab='obras';
function abrirMural(tab){if(tab)muralTab=tab;SHEETFN.muTab=ds=>abrirMural(ds.t);SHEETFN.muObra=ds=>iniciarObra(ds.k);SHEETFN.muNatu=ds=>iniciarNatu(ds.k);SHEETFN.muDoa=ds=>doarDinheiro(ds.k,+ds.v);
 const abas=[['obras','Obras na vila'],['natureza','Natureza'],['doacoes','Doações'],['legado','Legado']];
 let h=`<div class="row">${abas.map(([k,t])=>`<button data-fn="muTab" data-t="${k}" class="${muralTab===k?'y':''}">${t}</button>`).join('')}</div><p class="sm">Caixa: <b class="px">${brl(G.din)}</b> · mudas prontas: ${fmt(mudasProntas())} · reputação ${G.rep} · legado ${G.legado||0} (${legNome()})</p>`;
 const card=(O,k,fn,est)=>{const lock=G.nivel<O.nv||(O.repMin&&G.rep<O.repMin);const st=est?(est.fim>G.dia?`<span class="tag y">Em obra · pronta no dia ${est.fim}</span>`:'<span class="tag g">Pronta</span>'):lock?`<span class="tag">${G.nivel<O.nv?'Nível '+O.nv:'Reputação '+O.repMin}</span>`:`<button class="y" data-fn="${fn}" data-k="${k}" ${G.din<O.c||(O.mudas&&mudasProntas()<O.mudas)?'disabled':''}>Pagar · ${brl(O.c)}${O.mudas?` + ${O.mudas} mudas`:''}</button>`;
  return `<div class="card"><h3>${O.n}</h3><p class="sm">${O.t}</p><p class="sm dim">${O.efeito||O.ganho} · reputação +${O.rep} · legado +${O.leg}${O.dia?` · manutenção ${brl(O.dia)}/dia`:''}</p>${st}</div>`};
 if(muralTab==='obras')h+=`<p class="sm">A prefeitura e a associação escolhem as obras com os moradores; você entra com o dinheiro e as mudas. Cada obra muda a vila e ganha uma placa com o nome do seu viveiro.</p><div class="grid">${OBRA_ORD.map(k=>card(OBRAS[k],k,'muObra',G.obras[k])).join('')}</div>`;
 if(muralTab==='natureza')h+=`<p class="sm">Ações pagas por você para recuperar e proteger a natureza da região.</p><div class="grid">${Object.keys(NATU).map(k=>card(NATU[k],k,'muNatu',G.natu[k])).join('')}</div>`;
 if(muralTab==='doacoes'){h+=`<p class="sm">Doe dinheiro e receba um recibo. A reputação sobe até 5 pontos por semana com doações; o legado sobe sempre.</p><div class="grid">${Object.entries(DOAC).map(([k,D])=>`<div class="card"><h3>${D.n}</h3><p class="sm">${D.t}</p><div class="row">${[500,2000,10000].map(v=>`<button data-fn="muDoa" data-k="${k}" data-v="${v}" ${G.din<v?'disabled':''}>${brl(v)}</button>`).join('')}</div></div>`).join('')}</div>`;
  if(G.doac.lista.length)h+=`<h3>Recibos</h3><p class="sm">${G.doac.lista.slice(0,8).map(d=>`Dia ${d.dia}: ${brl(d.v)} para ${DOAC[d.k].n}`).join('<br>')}</p><p class="sm dim">Total doado: ${brl(G.doac.total)}</p>`}
 if(muralTab==='legado'){const v=G.legado||0,prox=LEGADO_T.find(x=>x[0]>v);h+=`<p>O <b>legado</b> é o que fica para a região: obras, natureza protegida, doações e projetos próprios. A reputação mede o seu viveiro; o legado mede o bem que ele faz.</p>
  <div class="card"><b>${legNome()}</b><div class="legadobar"><i style="width:${prox?Math.round((v-LEGADO_T.filter(x=>v>=x[0]).pop()[0])/(prox[0]-LEGADO_T.filter(x=>v>=x[0]).pop()[0])*100):100}%"></i></div><span class="sm">${v} pontos${prox?` · próximo: "${prox[1]}" com ${prox[0]}`:' · título máximo!'}</span></div>
  <p class="sm">${LEGADO_T.map(([n,t])=>`${v>=n?'★':'☆'} ${t} (${n})`).join('<br>')}</p><p class="sm dim">Com nível 6, reputação 30 e legado 10, as comunidades tradicionais dos biomas topam montar um viveiro comunitário com você.</p>`}
 sheet('Mural da vila: cidade e natureza',h)}
{const ap0=ACAO_OBJ.predio;ACAO_OBJ.predio=o=>{if(o.tipo==='prefeitura')return abrirMural();return ap0(o)}}
{const r0=ROTULO_OBJ.predio;ROTULO_OBJ.predio=o=>o.tipo==='prefeitura'?'Prefeitura: mural de obras, natureza e doações':r0?r0(o):''}
if(typeof ESCR_TELA!=='undefined'){const c0=ESCR_TELA.projetos;ESCR_TELA.projetos=function(){return `<div class="row"><button class="y" data-mural="1">Mural da vila: obras, natureza e doações</button></div>`+c0.apply(this,arguments)}}
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-mural]');if(!b||!G)return;e.stopPropagation();if(typeof escrAbre==='function')escrAbre(()=>abrirMural());else abrirMural()},true);

// horta comunitária pronta: ingredientes do mercadinho 10% mais baratos (preço trocado só enquanto a tela monta e na compra)
function descontoHorta(fn){if(descontoHorta.on||!(G&&G.obras&&obraPronta('horta')))return fn();descontoHorta.on=1;const old={};for(const k in BOLSA){const B=BOLSA[k];if(B.ing&&B.c>0){old[k]=B.c;B.c=Math.round(B.c*.9*100)/100}}try{return fn()}finally{for(const k in old)BOLSA[k].c=old[k];descontoHorta.on=0}}
{const am0=abrirMercadinho;abrirMercadinho=function(...a){const r=descontoHorta(()=>am0(...a));const cb0=SHEETFN.comprarB;if(cb0&&!cb0._horta){SHEETFN.comprarB=ds=>descontoHorta(()=>cb0(ds));SHEETFN.comprarB._horta=1}return r}}
