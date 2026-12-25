"use strict";
/* ---------- interiores e cenas em primeira pessoa (versão 1.5.0) ----------
   - Casa com cômodos: a casa começa só com o quarto-sala. Cozinha e escritório são comprados no catálogo
     (aba Cômodos) e só depois dá para comprar os móveis de cada um.
   - Galpão por dentro: bancada de beneficiamento, prateleira de sementes e câmara fria.
   - Prateleira de sementes (1ª pessoa): potes rotulados que enchem com a cor e o formato das sementes guardadas.
   - Aquário de lambaris (1ª pessoa): peixes nadando, bolhas, plantas; dá para alimentar uma vez por dia.
   - Pets com mais vida: andam pelo viveiro todo, brincam de correr atrás um do outro, latem e miam,
     e às vezes seguem o jogador por um tempo. */

/* ---------- casa com cômodos ---------- */
LOJA.comodos=[['comodo_cozinha','Cômodo: cozinha',1200,2,'Abre a parede leste da casa: um cômodo com piso de azulejo para pia, geladeira e fogão a gás.'],
 ['comodo_escritorio','Cômodo: escritório',2000,4,'Um escritório para planejar o viveiro: computador com previsão do tempo e prancheta para o logo.']];
LOJA.movel.push(['escrivaninha','Escrivaninha com computador',650,4,'Previsão do tempo de amanhã e relatório do mês. Fica no escritório.'],['prancheta','Prancheta de desenho',300,4,'Mude o logo e o nome do viveiro. Fica no escritório.']);
for(const cat of ['comodos','movel'])for(const [id,n,c,nv,t] of LOJA[cat])ITEM[id]=ITEM[id]||{id,n,c,nv,t,cat:'movel'};
const PRECISA_COMODO={cozinha:'comodo_cozinha',geladeira:'comodo_cozinha',fogaogas:'comodo_cozinha',escrivaninha:'comodo_escritorio',prancheta:'comodo_escritorio'};
(function(){const sc=SCN.casa,W=24,H=9,t=[];for(let y=0;y<H;y++)for(let x=0;x<W;x++){let c=x>=12&&x<=16?'Q':'F';if(y<2)c='H';if(x===0||x===11||x===17||x===W-1)c='K';if(y===H-1)c=(x===5||x===6)?'X':'K';t.push(c)}
 sc.W=W;sc.H=H;sc.t=t;sc.solid=new Uint8Array(W*H);
 const pos={cozinha:[13,2],geladeira:[16,1],fogaogas:[15,2]};for(const o of sc.todos)if(pos[o.m]){o.x=pos[o.m][0];o.y=pos[o.m][1]}
 sc.todos.push({k:'movel',m:'escrivaninha',item:'escrivaninha',x:18,y:2,w:2,h:1,act:1},{k:'movel',m:'prancheta',item:'prancheta',x:21,y:2,w:1,h:1,act:1});
 sc.recalc=()=>{const portas={11:'comodo_cozinha',17:'comodo_escritorio'};for(const x in portas){const i=6*W+ +x;sc.t[i]=tem(portas[x])?(x==11?'Q':'F'):'K'}
  sc.solid.fill(0);sc.t.forEach((c,i)=>{if(c==='H'||c==='K')sc.solid[i]=1});for(const o of sc.objs)if(o.solid!==false)solidRect(sc,o)};
 Object.assign(MOV,{escrivaninha:{w:2,h:1},prancheta:{w:1,h:1}})})();
OBJ_DIN.push(()=>{if(scene.nome!=='casa')return[];const r=[];if(!tem('comodo_cozinha'))r.push({k:'trancado',x:12,y:2,w:5,h:6,yo:-1,txt:'Cozinha'});if(!tem('comodo_escritorio'))r.push({k:'trancado',x:18,y:2,w:5,h:6,yo:-1,txt:'Escritório'});return r});
DESENHO_OBJ.trancado=(c,o)=>{const X=o.x*TS,Y=o.y*TS;c.fillStyle='rgba(20,12,6,.82)';c.fillRect(X,Y-TS*2,o.w*TS,(o.h+2)*TS);R(c,'#C8884A',X+12,Y+30,56,22);R(c,'#5A3414',X+12,Y+30,56,2);c.font='8px Silkscreen, monospace';c.textAlign='center';c.fillStyle='#3A2412';c.fillText(o.txt.toUpperCase(),X+40,Y+40);c.fillText('À VENDA',X+40,Y+49)};
{const dm0=drawMovelRaw;drawMovelRaw=function(c,m,X,Y){
 if(m==='escrivaninha'){R(c,'#6A4A2A',X,Y+4,32,10);R(c,'#8A6A3A',X,Y+4,32,2);R(c,'#2A2A2A',X+10,Y-6,12,9);R(c,'#3A78C8',X+11,Y-5,10,6);R(c,'#7AE0A0',X+12,Y-4,3,1);R(c,'#2A2A2A',X+15,Y+3,2,2);R(c,'#E8E0C0',X+2,Y+1,6,4);return}
 if(m==='prancheta'){R(c,'#6A4A2A',X+3,Y+6,2,10);R(c,'#6A4A2A',X+11,Y+6,2,10);R(c,'#E8D8B0',X+1,Y-2,14,9);R(c,'#3E8A44',X+4,Y,4,3);R(c,'#F2C230',X+9,Y+1,3,3);return}
 if(m==='comodo_cozinha'||m==='comodo_escritorio'){R(c,'#C8884A',X,Y,48,40);R(c,m==='comodo_cozinha'?'#E8F0F8':'#C8884A',X+6,Y+6,36,28);R(c,'#5A3414',X+20,Y+14,8,20);return}
 dm0(c,m,X,Y)}}
{const al0=abrirLoja;abrirLoja=function(tab){al0(tab);const s=document.getElementById('sheet'),row=s.querySelector('.bb .row');
 if(row&&!row.querySelector('[data-t=comodos]'))row.insertAdjacentHTML('beforeend',`<button data-fn="ltab" data-t="comodos" class="${lTab==='comodos'?'y':''}">Cômodos</button>`);
 const b0=SHEETFN.buy;SHEETFN.buy=ds=>{const p=PRECISA_COMODO[ds.id];if(p&&!tem(p))return toast(`Primeiro compre o ${ITEM[p].n.toLowerCase()} (aba Cômodos).`,3500);b0(ds);if(ds.id.startsWith('comodo_')){aplicarCasa();toast('Reforma pronta! O cômodo novo já está aberto.')}}}}
{const am0=acaoMovel;acaoMovel=function(o){if(o.m==='escrivaninha')return abrirEscrivaninha();if(o.m==='prancheta')return abrirPrancheta();if(o.m==='aquario')return abrirAquario();return am0(o)}}
{const ro0=rotulo;rotulo=function(o){if(o.k==='movel'&&o.m==='escrivaninha')return 'Computador do escritório';if(o.k==='movel'&&o.m==='prancheta')return 'Prancheta: logo e nome';if(o.k==='movel'&&o.m==='aquario')return 'Aquário de lambaris';return ro0(o)}}
function abrirEscrivaninha(){const m=mes(),pc=[9,10,11,0,1,2].includes((m+(G.dia%DPM===DPM-1?1:0))%12)?40:12,pcal=[10,11,0,1,2].includes(m)?45:0;
 sheet('Computador do escritório',`<h3>Previsão para amanhã</h3><p>Chance de chuva: <b>${pc}%</b>${pcal?` · chance de calor forte: <b>${pcal}%</b>`:''}. ${[5,6,7].includes(m)?'Inverno: risco de geada à noite, cubra as mudas do sol.':''}</p>
 <h3>Relatório</h3><div class="grid">${[['Receita total',brl(G.stats.receita)],['Gasto total',brl((G.est||{}).gasto||0)],['Custo fixo por dia',brl(custoFixo())],['Pedidos abertos',G.pedidos.length]].map(([k,v])=>`<div class="card"><span class="sm dim">${k}</span><b class="px">${v}</b></div>`).join('')}</div>`)}
function abrirPrancheta(){CRIA={modo:G.modo,nome:G.nome||'',viveiro:G.viveiro||'',look:Object.assign({},G.look),logo:G.logo||{tipo:'animal',k:'tucano'},px:(G.logo&&G.logo.px)||new Array(144).fill(0),cor:3};
 painel('Prancheta',`<div class="cria"><label class="sm"><b>Nome do viveiro</b><input id="prViv" maxlength="24" value="${esc(G.viveiro||'')}"></label><h3>Logo</h3><div class="row">${Object.entries(ANIMAIS_LOGO).map(([k,a])=>`<button data-p="an" data-k="${k}" class="logob ${G.logo&&G.logo.k===k?'y':''}" title="${a.n}"><canvas width="24" height="24" data-logo="${k}"></canvas></button>`).join('')}</div><button class="y" data-p="salvar">Salvar</button></div>`,
  (a,b)=>{if(a==='an'){G.logo={tipo:'animal',k:b.dataset.k};abrirPrancheta()}if(a==='salvar'){const v=document.getElementById('prViv').value.trim();if(v)G.viveiro=v;fecharSheet();toast('Logo e nome atualizados.')}},null);
 document.querySelectorAll('canvas[data-logo]').forEach(cv=>{const c=cv.getContext('2d');c.imageSmoothingEnabled=false;desenhaLogo(c,{tipo:'animal',k:cv.dataset.logo},0,0,2)})}
{const g0=garantirExtra;garantirExtra=function(){g0();if(tem('cozinha')||tem('geladeira')||tem('fogaogas'))G.tem.comodo_cozinha=1}}

/* ---------- galpão por dentro ---------- */
function buildGalpaoInt(){const W=14,H=9,t=[];for(let y=0;y<H;y++)for(let x=0;x<W;x++){let c='F';if(y<2)c='H';if(x===0||x===W-1)c='K';if(y===H-1)c=(x===6||x===7)?'X':'K';t.push(c)}
 const sc={W,H,t,solid:new Uint8Array(W*H),objs:[],nome:'galpaoint',labels:[]};
 sc.base=[{k:'prateleira',x:2,y:1,w:4,h:2,act:1},{k:'bancadabenef',x:8,y:2,w:3,h:1,act:1},{k:'camarafria',x:12,y:1,w:1,h:2,act:1},{k:'sacaria',x:1,y:6,w:1,h:1},{k:'sacaria',x:12,y:6,w:1,h:1}];
 sc.recalc=()=>{sc.objs=sc.base.filter(o=>o.k!=='camarafria'||(G&&G.up.camara));sc.solid.fill(0);t.forEach((c,i)=>{if(c==='H'||c==='K')sc.solid[i]=1});for(const o of sc.objs)solidRect(sc,o)};sc.recalc();
 sc.saidas=[{teste:(x,y)=>y>H-.45,ir:()=>{entrarCena('viveiro',13.5,5.8);G.dir='down'}}];return sc}
SCN.galpaoint=buildGalpaoInt();
function entrarGalpao(){SCN.galpaoint.recalc();entrarCena('galpaoint',6.95,7.3);G.dir='up';descarregarMochila()}
DESENHO_OBJ.prateleira=(c,o,t)=>{const X=o.x*TS,Y=o.y*TS;R(c,'#5A3414',X,Y-6,64,38);R(c,'#8A5A2A',X+2,Y-4,60,34);for(const yy of [Y+4,Y+16,Y+28])R(c,'#5A3414',X+2,yy,60,3);
 const sp=Object.keys(G.colecao||{}).filter(s=>G.colecao[s]).slice(0,15);sp.forEach((s,i)=>{const jx=X+5+(i%5)*12,jy=Y-3+Math.floor(i/5)*12,q=estoqueSem(s),f=Math.min(1,q/capPote(s));R(c,'#D8E8F0',jx,jy,8,7);if(f>0)R(c,SEMCOR[s]||'#6A4A2A',jx+1,jy+7-Math.max(1,Math.round(f*6)),6,Math.max(1,Math.round(f*6)));R(c,'#B8542A',jx,jy-1,8,2);R(c,'#F4EFD6',jx+2,jy+3,4,2)})};
DESENHO_OBJ.bancadabenef=(c,o)=>{const X=o.x*TS,Y=o.y*TS;R(c,'#5A3414',X,Y+2,48,12);R(c,'#8A6A3A',X,Y,48,4);R(c,'#9A9A9A',X+4,Y-4,10,4);R(c,'#C8A060',X+20,Y-2,8,3);R(c,'#E8402A',X+32,Y-2,3,2);R(c,'#7AA040',X+36,Y-2,3,2)};
DESENHO_OBJ.camarafria=(c,o)=>{const X=o.x*TS,Y=o.y*TS;R(c,'#D8DDE0',X,Y-4,16,36);R(c,'#F4F6F8',X+2,Y-2,12,32);R(c,'#8A9098',X+11,Y+10,2,6);R(c,'#3A78C8',X+4,Y,8,3)};
DESENHO_OBJ.sacaria=(c,o)=>{const X=o.x*TS,Y=o.y*TS;blob(c,X+8,Y+10,6,5,'#C8B080');blob(c,X+8,Y+6,4,3,'#D8C090');R(c,'#8A6A3A',X+6,Y+2,4,2)};
ROTULO_OBJ.prateleira=()=>'Prateleira de sementes';ACAO_OBJ.prateleira=()=>abrirPrateleira();
ROTULO_OBJ.bancadabenef=()=>'Bancada: beneficiar e tratar sementes';ACAO_OBJ.bancadabenef=()=>abrirGalpao();
ROTULO_OBJ.camarafria=()=>'Câmara fria';ACAO_OBJ.camarafria=()=>abrirGalpao();

/* ---------- cenas em primeira pessoa ---------- */
let FP=null;
function abrirFP(titulo,draw,acoes,click){paused=true;const ov=document.createElement('div');ov.className='ov';ov.id='fp';ov.style.zIndex=11;
 ov.innerHTML=`<div class="box wide fpbox"><div class="bh"><h2>${titulo}</h2><button data-fp="fechar">Fechar</button></div><div class="bb"><canvas id="fpc" width="320" height="200"></canvas><div id="fpinfo" class="sm"></div><div class="row">${acoes.map(([k,t])=>`<button data-fp="${k}">${t}</button>`).join('')}</div></div></div>`;
 document.body.appendChild(ov);const cv=document.getElementById('fpc'),c=cv.getContext('2d');c.imageSmoothingEnabled=false;FP={raf:0,st:{}};
 const loop=now=>{if(!document.getElementById('fpc'))return;draw(c,now/1000,FP.st);FP.raf=requestAnimationFrame(loop)};FP.raf=requestAnimationFrame(loop);
 cv.onpointerdown=e=>{const r=cv.getBoundingClientRect();click&&click((e.clientX-r.left)/r.width*320,(e.clientY-r.top)/r.height*200,FP.st)};
 ov.onclick=e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.fp==='fechar')return fecharFP();FP.acao&&FP.acao(b.dataset.fp,FP.st)};return FP}
function fecharFP(){if(FP)cancelAnimationFrame(FP.raf);FP=null;document.getElementById('fp')?.remove();paused=!(document.getElementById('sheet').hidden&&document.getElementById('mg').hidden);hud()}
const estoqueSem=s=>G.lotes.filter(l=>l.sp===s&&(l.fase==='sementes'||l.fase==='frutos')).reduce((a,l)=>a+l.qtd,0);
const capPote=s=>Math.max(40,SP[s].porM*4);
// Prateleira de sementes
function abrirPrateleira(){const lista=[...new Set(Object.keys(G.colecao||{}).filter(s=>G.colecao[s]&&SP[s]).concat(G.lotes.filter(l=>l.fase==='sementes'||l.fase==='frutos').map(l=>l.sp)))];let pag=0;const POR=12;
 const fp=abrirFP('Prateleira de sementes',(c,t,st)=>{
  // parede e prateleiras de madeira
  R(c,'#6A4428',0,0,320,200);for(let x=0;x<320;x+=20){R(c,'#5A3820',x,0,1,200);R(c,'#7A5030',x+1,0,1,200)}
  for(let y=0;y<200;y+=37){R(c,'rgba(0,0,0,.08)',0,y,320,1)}
  const g=c.createRadialGradient(160,40,10,160,40,220);g.addColorStop(0,'rgba(255,220,150,.22)');g.addColorStop(1,'rgba(0,0,0,.25)');c.fillStyle=g;c.fillRect(0,0,320,200);
  const itens=lista.slice(pag*POR,pag*POR+POR);
  for(let r=0;r<3;r++){const sy=62+r*62;R(c,'#3A2412',10,sy,300,6);R(c,'#9A6A3A',10,sy-2,300,3);R(c,'#5A3414',10,sy+6,300,2)}
  itens.forEach((s,i)=>{const col=i%4,row=Math.floor(i/4),x=22+col*74,y=12+row*62,q=estoqueSem(s),f=Math.min(1,q/capPote(s)),cor=SEMCOR[s]||'#6A4A2A',sel=st.sel===s;
   // pote de vidro
   R(c,'rgba(220,240,250,.25)',x,y+8,44,40);R(c,'#A8C8D8',x,y+8,1,40);R(c,'#A8C8D8',x+43,y+8,1,40);R(c,'#A8C8D8',x,y+47,44,1);
   const h=Math.round(f*36);if(h>0){R(c,cor,x+1,y+47-h,42,h);const pm=SP[s].porM,tam=pm<150?4:pm<800?3:pm<5000?2:1;
    for(let k=0;k<h*3;k++){const hh=H(k*7+s.length,k*13+i),sx=x+2+hh%40,sy2=y+47-h+((hh>>6)%Math.max(1,h-1));R(c,tom(cor,(hh%3)?1.25:.75),sx,sy2,tam,Math.max(1,tam-1))}}
   R(c,'rgba(255,255,255,.25)',x+4,y+12,3,30);
   R(c,['#B8542A','#3E8A44','#3A78C8','#C8A030'][i%4],x-2,y+3,48,6);R(c,'rgba(255,255,255,.2)',x-2,y+3,48,1);
   // rótulo de papel
   R(c,'#F4EFD6',x+5,y+22,34,14);R(c,'#C8B890',x+5,y+35,34,1);c.font='6px Silkscreen, monospace';c.textAlign='center';c.fillStyle='#3A2412';c.fillText(SP[s].nome.split(/[ -]/)[0].slice(0,9).toUpperCase(),x+22,y+29);c.fillText(q?fmt(q):'vazio',x+22,y+35);
   if(sel){c.strokeStyle='#F2C230';c.lineWidth=2;c.strokeRect(x-3,y+1,50,50)}});
  c.font='7px Silkscreen, monospace';c.fillStyle='#F4EFD6';c.textAlign='right';c.fillText(`página ${pag+1}/${Math.max(1,Math.ceil(lista.length/POR))}`,314,196);
 },[['ant','◄ Anterior'],['prox','Próxima ►']],(x,y,st)=>{const col=Math.floor((x-20)/74),row=Math.floor((y-10)/62);if(col<0||col>3||row<0||row>2)return;const s=lista[pag*POR+row*4+col];if(!s)return;st.sel=s;sfx('pop');
  const ls=G.lotes.filter(l=>l.sp===s&&(l.fase==='sementes'||l.fase==='frutos'));document.getElementById('fpinfo').innerHTML=`<b>${SP[s].nome}</b> <i>${SP[s].ci}</i> · ${ls.length?ls.map(l=>`${fmt(l.qtd)} ${l.fase==='frutos'?'em frutos':'sementes'} (viab. ${pct(l.viab)}, ${l.local==='camara'?'câmara fria':'galpão'})`).join(' · '):'pote vazio: colete mais na mata.'} · ${COMP[SP[s].comp]}`});
 fp.acao=k=>{if(k==='ant'&&pag>0)pag--;if(k==='prox'&&(pag+1)*POR<lista.length)pag++};
 document.getElementById('fpinfo').textContent=lista.length?'Toque num pote para ver as sementes guardadas.':'A prateleira está vazia: colete sementes na mata.'}
// Aquário de lambaris
function abrirAquario(){const peixes=Array.from({length:7},(_,i)=>({x:40+i*35,y:50+(i*23)%110,vx:(i%2?1:-1)*rnd(12,22),vy:0,cor:i%3===0?'#C8D0D8':'#B8C4CC'})),racao=[],bolhas=[];
 const fp=abrirFP('Aquário de lambaris',(c,t,st)=>{const dt=Math.min(.05,t-(st.t0||t));st.t0=t;
  const g=c.createLinearGradient(0,0,0,200);g.addColorStop(0,'#5AA8D8');g.addColorStop(1,'#1E5A88');c.fillStyle=g;c.fillRect(0,0,320,200);
  for(let i=0;i<6;i++){c.fillStyle='rgba(255,255,255,.06)';c.beginPath();c.moveTo(40+i*55+Math.sin(t+i)*8,0);c.lineTo(60+i*55,0);c.lineTo(20+i*55,200);c.lineTo(5+i*55,200);c.fill()}
  R(c,'#C8B080',0,178,320,22);for(let i=0;i<60;i++)R(c,['#A89060','#E0D0A0','#8A7A5A'][i%3],(i*37)%320,180+(i*13)%18,2,2);
  for(const [px,hh,cor] of [[30,70,'#3E8A44'],[52,50,'#5AAE44'],[250,80,'#3E8A44'],[275,55,'#6AB050'],[290,65,'#2E7A3A']])for(let k=0;k<hh;k+=4){R(c,cor,px+Math.round(Math.sin(t*1.5+k*.08+px)*3),178-k,3,4)}
  blob(c,140,180,18,8,'#7A7468');blob(c,140,178,14,6,'#9A9488');blob(c,200,182,10,5,'#8A8478');
  if(Math.random()<.08)bolhas.push({x:142+rnd(-4,4),y:170});for(const b of bolhas){b.y-=30*dt;b.x+=Math.sin(t*4+b.y)*.3}for(let i=bolhas.length-1;i>=0;i--)if(bolhas[i].y<4)bolhas.splice(i,1);for(const b of bolhas){c.strokeStyle='rgba(255,255,255,.7)';c.strokeRect(Math.round(b.x),Math.round(b.y),2,2)}
  for(const r of racao){if(r.y<170)r.y+=14*dt;r.x+=Math.sin(t*2+r.y)*.15}for(const r of racao)R(c,'#C88A3A',Math.round(r.x),Math.round(r.y),2,1);
  for(const p of peixes){const alvo=racao.reduce((m,r)=>!m||Math.hypot(r.x-p.x,r.y-p.y)<Math.hypot(m.x-p.x,m.y-p.y)?r:m,null);
   if(alvo){const dx=alvo.x-p.x,dy=alvo.y-p.y,d=Math.hypot(dx,dy);p.vx+=(dx/d*40-p.vx)*dt*2;p.vy+=(dy/d*40-p.vy)*dt*2;if(d<4){racao.splice(racao.indexOf(alvo),1);sfx('pop')}}
   else{p.vy+=(Math.sin(t+p.x*.05)*6-p.vy)*dt;if(p.x<20||p.x>300)p.vx=-p.vx*.9;if(Math.abs(p.vx)<10)p.vx=(p.vx<0?-1:1)*rnd(12,22)}
   p.x=clamp(p.x+p.vx*dt,12,308);p.y=clamp(p.y+p.vy*dt,20,168);const d=p.vx<0?-1:1,x=Math.round(p.x),y=Math.round(p.y),P=(dx,dy,w,h,col)=>R(c,col,d>0?x+dx:x-dx-w,y+dy,w,h);
   P(-6,-2,11,4,p.cor);P(-5,-3,8,1,'#E8EEF2');P(-5,1,9,1,'#9AA4AC');P(-9,-3,3,7,'#E8C030');P(-8,-1,2,3,'#F2D860');P(2,-1,1,1,'#1A1A1A');P(-1,-1,2,2,'#D8402A');P(-3,2,3,1,'#E8C030')}
  c.font='7px Silkscreen, monospace';c.fillStyle='rgba(255,255,255,.8)';c.textAlign='left';c.fillText(G.aquario===G.dia?'Já comeram hoje':'Com fome',6,10);
 },[['racao','Dar ração']],(x,y)=>{for(const p of peixes){const a=Math.atan2(p.y-y,p.x-x);p.vx=Math.cos(a)*45;p.vy=Math.sin(a)*45}});
 fp.acao=k=>{if(k!=='racao')return;for(let i=0;i<14;i++)racao.push({x:rnd(60,260),y:rnd(2,14)});sfx('pop');if(G.aquario!==G.dia){G.aquario=G.dia;ganhaXP(3);document.getElementById('fpinfo').textContent='Os lambaris adoram! Lambari come insetos, sementes e restos de plantas que caem na água.'}};
 document.getElementById('fpinfo').textContent='Lambaris são peixinhos nativos dos rios e riachos brasileiros. Toque no vidro e veja eles se espalharem.'}

/* ---------- pets com mais vida ---------- */
const PET_FALA={cachorro:['Au!','Au au!'],gato:['Miau','Prrr'],pato:['Quá!'],galinha:['Có-có'],cabrita:['Méé'],porquinho:['Uí uí'],coelho:['…'],tartaruga:['…']};
updatePets=function(dt){const ids=petsNaCena();for(const id of ids){let p=PETR[id];const seg=G.petSeg===id;
 if(!p||p.cena!==scene.nome){p=PETR[id]={x:seg?G.px+.8:rnd(3,28),y:seg?G.py+.3:rnd(5.6,8.6),dir:1,mov:0,alvo:null,t:0,cena:scene.nome,cor:0,modo:'vagar',mt:rnd(4,9),fala:0}}
 p.cor=Math.max(0,p.cor-dt);p.fala=Math.max(0,p.fala-dt);p.mt-=dt;const vel=id==='tartaruga'?.9:id==='coelho'?3.4:id==='galinha'||id==='pato'?2.2:2.8;let tx=null,ty=null;
 if(p.mt<=0){p.mt=rnd(6,14);const r=Math.random(),outros=ids.filter(o=>o!==id&&PETR[o]);p.modo=seg?'seguir':r<.2?'seguir':r<.38&&outros.length?'brincar':'vagar';if(p.modo==='brincar')p.par=pick(outros);
  if(Math.random()<.5&&PET_FALA[id]){p.fala=1.4;p.txt=pick(PET_FALA[id]);if(id==='cachorro'&&AU.ctx&&AU.on){const t0=AU.ctx.currentTime;nota(320,t0,.08,'square',.05);nota(260,t0+.12,.1,'square',.05)}if(id==='gato'&&AU.ctx&&AU.on){const t0=AU.ctx.currentTime;nota(700,t0,.25,'triangle',.03)}}}
 if(p.modo==='seguir'||seg){const d=Math.hypot(G.px-p.x,G.py-p.y);if(d>10){p.x=G.px;p.y=G.py+.4}else if(d>1.4){tx=G.px-(G.px>p.x?.9:-.9);ty=G.py}}
 else if(p.modo==='brincar'&&PETR[p.par]){const o=PETR[p.par];tx=o.x+(Math.sin(p.mt*3)>0?.6:-.6);ty=o.y;if(Math.random()<dt*.6){o.alvo=[clamp(o.x+rnd(-4,4),2,46),clamp(o.y+rnd(-2,2),5.5,9)];o.t=2}}
 else{p.t-=dt;if(p.t<=0){p.t=rnd(2,5);p.alvo=Math.random()<.3?null:[clamp(p.x+rnd(-6,6),2,46),clamp(p.y+rnd(-2,2),5.5,9)]}if(p.alvo)[tx,ty]=p.alvo}
 if(tx!=null){const dx=tx-p.x,dy=ty-p.y,d=Math.hypot(dx,dy);if(d>.15){const st=Math.min(d,vel*dt*((p.modo==='brincar'||seg&&d>3)?1.8:1)),nx=p.x+dx/d*st,ny=p.y+dy/d*st;
  if(!solidAt(nx,ny-.1)){p.x=nx;p.y=ny;p.mov=1}else{p.alvo=null;p.mov=0}if(Math.abs(dx)>.05)p.dir=dx>0?1:-1}else{p.mov=0;p.alvo=null}}else p.mov=0}};
{const dp0=drawPet;drawPet=function(c,id,p,t){dp0(c,id,p,t);if(p.fala>0&&p.txt){const x=Math.round(p.x*TS),y=Math.round(p.y*TS)-20;c.font='7px Silkscreen, monospace';const w=Math.ceil(c.measureText(p.txt).width)+6;R(c,'#2A1A0C',x-w/2-1,y-9,w+2,11);R(c,'#FFF4D6',x-w/2,y-8,w,9);c.fillStyle='#3A2412';c.textAlign='center';c.fillText(p.txt,x,y-1)}}}
