"use strict";
/* ---------- tela mais leve (1.13.0) ----------
   1. Um botão "Menu" reúne Escritório, Visão, Gestão, Mapa, som e o resto; ficam à vista só dia, dinheiro, energia, Mochila e Menu.
   2. Os "+" de espaços à venda e as plaquinhas "?" só aparecem perto de você (o botão azul ? continua explicando o que está na frente).
   3. A manhã nasce clara e dourada, não escura; em volta do mapa há mata, não um vazio preto; o chão repete menos.
   4. O começo do jogo é uma conversa com a Dona Cida, não um muro de texto.
   5. PRAD_MODULO: o lugar onde o jogo de gestão (viveiro e PRAD), feito à parte, pode abrir por dentro do Rebrota.
   "Tela completa" (Gestão → Jogo) volta aos botões da 1.12 (localStorage 'viveiro-botoes'='completo'). */
const LEVE={on:true};try{if(localStorage.getItem('viveiro-botoes')==='completo')LEVE.on=false}catch(e){}

/* ===== lugar do jogo de gestão ===== */
// quem tiver o módulo chama PRAD_MODULO.registrar({nome,abrir(contexto)}); contexto leva o que os dois jogos usam em comum
const PRAD_MODULO={mod:null,registrar(m){if(m&&typeof m.abrir==='function')this.mod=m},contexto(){return {origem:'rebrota',versao:VERSAO_JOGO,nome:G.nome,viveiro:G.viveiro,nivel:G.nivel,dinheiro:G.din,mudas:prontos().map(l=>({sp:l.sp,qtd:l.qtd,matrizes:l.matrizes,recipiente:l.rec||'tubete'})),voltar:r=>{if(r&&r.xp)ganhaXP(Math.min(200,r.xp));hud();salvar()}}},abrir(){if(this.mod)return this.mod.abrir(this.contexto());gTab='prad';abrirGestao()}};

/* ===== menu ===== */
const MENU_ICO={plano:['#C8501E',['1111...','11111..','1111...','1......','1......','1......']],amigos:['#C8342A',['.11.11.','1111111','1111111','.11111.','..111..','...1...']],almanaque:['#3A6AC8',['1.1.1.1','1111111','1.....1','1.1.1.1','1.....1','1111111']],quests:['#C88A10',['..111..','..111..','..111..','...1...','.......','...1...']],mapa:['#2E7A2A',['11.111.','1.11..1','1.1.1.1','1.1.1.1','1..11.1','.111.11']],viveiro:['#3E8A34',['..1.1..','.11111.','...1...','.11111.','.11111.','..111..']],escritorio:['#7A4A22',['1111111','1.....1','1.....1','1111111','..111..','.11111.']],visao:['#2F7FC8',['.......','.11111.','11.1.11','11...11','.11111.','.......']],prad:['#2E6A2A',['..11...','.1111..','.11111.','...1.1.','...11..','.11111.']],saber:['#8A3A4A',['.11.11.','1..1..1','1..1..1','1..1..1','1111111','...1...']],conq:['#C89A10',['1111111','1.111.1','.11111.','..111..','...1...','.11111.']],nivel:['#8A4AB0',['...1...','..111..','.11111.','...1...','...1...','...1...']],som:['#3A2412',['..1111.','..1..1.','..1..1.','..1..1.','.11.11.','.11.11.']],jogo:['#5A5A5A',['.1.1.1.','1111111','.11.11.','.11.11.','1111111','.1.1.1.']],olho:['#5A3414',['1.....1','.1...1.','..111..','..111..','.1...1.','1.....1']]};
function abrirMenu(){if(!G||G.fim||paused)return;const q=Object.values(G.q2||{}).filter(v=>v==='aceita').length;
 const L=[...(RUMO.on?[['plano','Meu plano']]:[]),['amigos','Vizinhos'],['almanaque','Almanaque'],['quests','Pedidos dos vizinhos'+(q?` (${q})`:'')],['mapa','Mapa'],['viveiro','Gestão'],['prad',PRAD_MODULO.mod?PRAD_MODULO.mod.nome||'Jogo de gestão':'Restauração'],['nivel','Nível'+(G.pts?` (+${G.pts})`:'')],['saber','Livro do saber'],['conq',RUMO.on?'Álbum':'Conquistas'],['visao','Visão geral'],['escritorio','Escritório'],['som',AU.on?'Som ligado':'Som desligado'],['olho','Esconder tela'],['jogo','Salvar e opções']];
 SHEETFN.menu=ds=>{const k=ds.k;fecharSheet();if(k==='plano')return abrirPlano();if(k==='mapa')return abrirMapa();if(k==='escritorio')return abrirEscritorio();if(k==='visao')return abrirVisaoGeral();if(k==='som'){alternaSom();return abrirMenu()}if(k==='olho'){toast('Toque no olho para mostrar tudo de novo.',3000);return document.getElementById('bOlho').click()}if(k==='prad')return PRAD_MODULO.abrir();gTab=k;abrirGestao()};
 sheet('Menu',`<div class="menug">${L.map(([k,t])=>`<button data-fn="menu" data-k="${k}"><canvas width="7" height="6" data-mi="${k}"></canvas><span>${t}</span></button>`).join('')}</div>`);
 document.querySelectorAll('#sheet canvas[data-mi]').forEach(c=>{const [cor,D]=MENU_ICO[c.dataset.mi],x=c.getContext('2d');x.fillStyle=cor;D.forEach((l,j)=>[...l].forEach((v,i)=>{if(v==='1')x.fillRect(i,j,1,1)}))})}
{const bm=document.createElement('button');bm.id='bMenu';bm.className='hb';bm.textContent='Menu';bm.onclick=()=>abrirMenu();const ref=document.getElementById('bMoc');ref.insertAdjacentElement('beforebegin',bm);
 const st=document.createElement('style');st.textContent=`body:not(.hud13) #bMenu{display:none}#bMenu{margin-left:auto;pointer-events:auto}body.hud13 #bEscr,body.hud13 #bVisao,body.hud13 #bGest,body.hud13 #bMapa,body.hud13 #bSom,body.hud13 #hReg{display:none}body.hud13:not(.limpo) #bOlho{display:none}body.hud13 #bMenu,body.hud13 #bMoc{min-height:38px;padding:5px 13px;font-size:16px}
 .menug{display:grid;grid-template-columns:repeat(auto-fill,minmax(104px,1fr));gap:8px}.menug button{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:7px;min-height:78px;padding:8px 4px;font-size:14px;line-height:1.15}.menug canvas{width:35px;height:30px;image-rendering:pixelated}
 body.hud13 #obj small{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}body.hud13 #obj{max-width:min(430px,100%)}`;document.head.appendChild(st)}
function aplicaLeve(){document.body.classList.toggle('hud13',LEVE.on)}aplicaLeve();
addEventListener('keydown',e=>{if((e.key==='Tab')&&G&&!paused){e.preventDefault();abrirMenu()}});
{const j0=GT.jogo;GT.jogo=()=>j0()+`<h3>Botões na tela</h3><p class="sm">Leve: só o essencial, o resto no Menu. Completa: todos os botões da 1.12.</p><div class="row"><button data-jogo="hud:1" class="${LEVE.on?'y':''}">Leve</button><button data-jogo="hud:0" class="${LEVE.on?'':'y'}">Completa</button></div>`}
{const a0=acaoJogo;acaoJogo=function(a){if(typeof a==='string'&&a.startsWith('hud:')){LEVE.on=a.slice(4)==='1';try{if(LEVE.on)localStorage.removeItem('viveiro-botoes');else localStorage.setItem('viveiro-botoes','completo')}catch(e){}aplicaLeve();return abrirGestao()}return a0(a)}}

/* ===== menos sinais no mundo ===== */
{const ds0=drawSlot;drawSlot=function(c,o,t){if(LEVE.on&&G&&!G.arrumandoV){const s=G.slots[o.a]&&G.slots[o.a][o.i];if(s&&!s.on&&Math.hypot(o.x+o.w/2-G.px,o.y+.5-G.py)>3.2)return}return ds0(c,o,t)}}

/* ===== mata em volta do mapa ===== */
const FORA={cena:null,sup:[],inf:[],lad:[]};
function foraMonta(sc){FORA.cena=sc;FORA.sup=[];FORA.inf=[];const sps=[...new Set(arvoresBorda().map(o=>o.sp))];if(!sps.length)return;const r=mulberry(sc.W*131+sc.H);
 for(let l=1;l<=5;l++)for(let x=-6;x<sc.W+6;x+=1.7)FORA.sup.push({k:'arvborda',x:x+r()*1.1+(l%2?.8:0),y:-l*1.55+r()*.7,w:2,h:2,sp:sps[Math.floor(r()*sps.length)]});
 for(let l=0;l<5;l++)for(let x=-6;x<sc.W+6;x+=1.7){const X=x+r()*1.1+(l%2?.8:0),cx=Math.round(X+1);if([cx-1,cx,cx+1].some(q=>q>=0&&q<sc.W&&!sc.solid[(sc.H-1)*sc.W+q]))continue;FORA.inf.push({k:'arvborda',x:X,y:sc.H+.4+l*1.55+r()*.6,w:2,h:2,sp:sps[Math.floor(r()*sps.length)]})}
 FORA.sup.sort((a,b)=>a.y-b.y);FORA.inf.sort((a,b)=>a.y-b.y)}
let FORA_CH=null;
function desenhaFora(c,sc){if(CENAS_DENTRO.has(sc.nome)){return}const W=sc.W*TS,Hh=sc.H*TS;if(camY>=0&&camY+VH<=Hh&&camX>=0&&camX+VW<=W)return;if(FORA.cena!==sc)foraMonta(sc);
 if(!FORA_CH&&typeof TSF!=='undefined'&&TSF_OK){FORA_CH=document.createElement('canvas');FORA_CH.width=FORA_CH.height=128;const x=FORA_CH.getContext('2d'),P=TSF['chao-mata'];for(let j=0;j<4;j++)for(let i=0;i<4;i++)x.drawImage(P[['r1c1','r1c5','r1c1','r1c1'][(i*3+j)%4]],i*32,j*32);x.fillStyle='rgba(0,26,6,.42)';x.fillRect(0,0,128,128)}
 const quente=/caatinga|cerrado|pedra/.test(sc.nome);if(FORA_CH&&!quente){const x0=Math.floor(camX/64)*64,y0=Math.floor(camY/64)*64;for(let y=y0;y<camY+VH;y+=64)for(let x=x0;x<camX+VW;x+=64)if(y<0||x<0||y+64>Hh||x+64>W)c.drawImage(FORA_CH,x,y,64,64)}else R(c,quente?'#6A4A28':'#24401E',camX,camY,VW,VH);
 if(camY<0)for(const o of FORA.sup)DESENHO_OBJ.arvborda(c,o,0)}
{const dp0=drawParticulas;drawParticulas=function(c,t){if(LEVE.on&&scene&&!CENAS_DENTRO.has(scene.nome)&&camY+VH>scene.H*TS&&FORA.cena===scene)for(const o of FORA.inf)DESENHO_OBJ.arvborda(c,o,t);dp0(c,t)}}

/* ===== luz da manhã ===== */
{const n0=nivelEscuro;nivelEscuro=function(){const h=G&&G.hora!=null?G.hora/60:12;return h<7?Math.max(0,(7-h)*.09):n0()}}
{const l0=drawLuz;drawLuz=function(t){l0(t);if(!G||!scene||CENAS_DENTRO.has(scene.nome))return;const h=G.hora/60;if(h<6||h>9||['chuva','tempestade','nublado'].includes(G.clima))return;const k=h<7?1:(9-h)/2;ctx.save();ctx.globalCompositeOperation='soft-light';ctx.fillStyle=`rgba(255,176,72,${(.5*k).toFixed(3)})`;ctx.fillRect(0,0,VW,VH);ctx.restore();
  for(let i=0;i<4;i++){const x=((i*97-camX*.3)%(VW+120)+VW+120)%(VW+120)-60,a=.05*k*(.7+.3*Math.sin(t*.4+i));ctx.fillStyle=`rgba(255,240,190,${a.toFixed(3)})`;ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x+22,0);ctx.lineTo(x+22+VH*.35,VH);ctx.lineTo(x-10+VH*.35,VH);ctx.fill()}}}

/* ===== o chão repete menos: peças lisas com poucos detalhes, e cada peça entra espelhada de um jeito ===== */
let CHAO_LIMPO=false;
function chaoLimpo(){if(CHAO_LIMPO||typeof TSF==='undefined'||!TSF_OK)return;CHAO_LIMPO=true;const P=TSF['chao-mata'],r=mulberry(1313);
 const base=rc=>{const d=P[rc].getContext('2d').getImageData(0,0,32,32).data,n={};let m=null;for(let i=0;i<d.length;i+=4){const k=[d[i],d[i+1],d[i+2]].map(v=>v.toString(16).padStart(2,'0')).join('');n[k]=(n[k]||0)+1;if(!m||n[k]>n[m])m=k}return '#'+m};
 const faz=(nome,rc,f)=>{const b=base(rc);for(let v=0;v<4;v++){const c=document.createElement('canvas');c.width=c.height=32;const x=c.getContext('2d');R(x,b,0,0,32,32);f(x,b,v);P[nome+v]=c}};
 const pontos=(x,cor,n,w=2,h=1)=>{for(let i=0;i<n;i++)R(x,cor,Math.floor(r()*30),Math.floor(r()*31),w,h)};
 faz('lg','r1c1',(x,b,v)=>{pontos(x,bonTom(b,.93),7);pontos(x,bonTom(b,1.05,3),6);for(let i=0;i<(v<2?2:4);i++){const X=2+Math.floor(r()*26),Y=4+Math.floor(r()*24);R(x,bonTom(b,.82),X,Y-2,1,3);R(x,bonTom(b,.82),X+2,Y-1,1,2);R(x,bonTom(b,1.12,6),X+1,Y-3,1,3)}});
 faz('lt','r2c1',(x,b,v)=>{pontos(x,bonTom(b,.92),8,3,1);pontos(x,bonTom(b,1.07,4),6);if(v===3){R(x,'#8A8070',9,14,3,2);R(x,'#B8AE98',9,13,2,1);R(x,'#8A8070',22,25,2,1)}});
 faz('la','r6c1',(x,b,v)=>{pontos(x,bonTom(b,.94),9,3,1);pontos(x,bonTom(b,1.03,3),6,2,1);if(v===3){R(x,bonTom(b,.8),7,9,2,1);R(x,bonTom(b,.8),21,22,3,1)}});
 faz('lp','r8c8',(x,b,v)=>{R(x,bonTom(b,.93),0,15,32,1);R(x,bonTom(b,.93),v%2?15:7,0,1,15);R(x,bonTom(b,.93),v%2?7:23,16,1,16);R(x,bonTom(b,.93),0,31,32,1);R(x,bonTom(b,1.05,4),0,0,32,1);R(x,bonTom(b,1.05,4),0,16,32,1);pontos(x,bonTom(b,.95),4)});
 const q=(p,n)=>Array.from({length:n},(_,i)=>p+(i%4)),L=CHAO_NOVO;
 L.g[0]=[...q('lg',22),'r1c2','r1c3'];L.m[0]=[...q('lg',10),'r1c3','r1c3'];L.n[0]=[...q('lg',9),'r1c3','r1c3'];L.v[0]=[...q('lg',9),'r1c3'];L.B[0]=q('lg',8);L.q[0]=[...q('lg',8),'r1c3','r1c3'];
 L.p[0]=[...q('lt',16),'r2c2'];L.e[0]=q('lt',12);L.a[0]=[...q('la',16),'r6c1'];L.s[0]=[...q('la',24),'r6c1','r6c2'];L.u[0]=[...q('la',18),'r6c1','r6c2'];L.P[0]=[...q('la',20),'r6c1'];L.S[0]=q('lp',8);L.Z[0]=q('lp',8)}
{const f0=pxfFundo;pxfFundo=function(b){if(LEVE.on)chaoLimpo();return f0(b)}}
{const p0=pxfDesenhaTile;pxfDesenhaTile=function(c,ch,x,y,veu){if(!LEVE.on||!'gmnvpesuPacB'.includes(ch))return p0(c,ch,x,y,veu);const h=H(x*13+5,y*29+11),fx=h&4,fy=h&8;if(!fx&&!fy)return p0(c,ch,x,y,veu);c.save();c.translate(fx?(2*x+1)*TS:0,fy?(2*y+1)*TS:0);c.scale(fx?-1:1,fy?-1:1);try{return p0(c,ch,x,y,veu)}finally{c.restore()}}}

/* ===== começo: a Dona Cida na porta ===== */
{const i0=intro;intro=function(rever){if(rever||MAOS.janela)return i0(rever);const toque=COM_TOQUE,s=document.getElementById('sheet');s.hidden=true;s.innerHTML='';paused=false;
  falar('cida',[{t:'Até que enfim! Achei que a estrada tinha te engolido. Eu sou a Cida, a vizinha.',e:'feliz'},{t:'Este viveiro era da sua avó, a Aurora. Metade das árvores daqui até a serra nasceu nestes canteiros.'},{t:'Ficou fechado uns anos. A vila sentiu, o ribeirão sentiu. Agora é com você.',e:'pensa'},{t:'E por onde eu começo?',quem:'eu',e:'pensa'},{t:`Pela água, como ela fazia! Enche o regador na torneira e molha as mudas, que estão com a língua de fora. (${toque?'Ande com o círculo da esquerda; o botão A faz tudo.':'Ande com as setas ou WASD; Espaço faz tudo.'})`,e:'feliz'}],
   [{t:'Vamos lá!',cls:'y',f:()=>{G.tut='on';amz('cida').p+=10;hud()}},{t:'Já sei jogar',f:()=>pularTutorial()}],{coracoes:0});FALA.trava=true}}

/* a conquista já avisa na faixa do alto: sem repetir o texto em cima da cabeça, onde ele se misturava com os outros */
{const j0=juiceTexto;juiceTexto=function(t,cor,x,y){if(String(t).startsWith('🏆'))return;return j0(t,cor,x,y)}}

/* ---------- a mata fechando (1.13.1): quando a cobertura do PRAD passa de 60%, o lugar muda de cara ----------
   Sombra filtrada com manchas de sol que balançam e chão de folhas. Quanto mais fechada a copa, mais escuro e mais fresco. */
{let fecha=0,de='',t0=-9;const f0=()=>{if(!scene||!SOMBRA_CENA())return 0;const T=agora();if(T-t0>1.5||de!==scene.nome){t0=T;de=scene.nome;let c=0;try{c=scene.nome==='bosque'?mtCob(mtAtual()):indicadores().cob}catch(e){}fecha=Math.max(0,Math.min(1,(c-60)/40))}return fecha};
 const SOMBRA_CENA=()=>G&&G.prad&&(G.prad.fase==='acomp'||G.prad.fase==='fim')&&scene===SCN.prad||(G&&scene&&scene.nome==='bosque'&&!!mtAtual());
 const dp=drawParticulas;drawParticulas=function(c,t){const k=f0();if(k>0){const dia=G.hora>6*60&&G.hora<17.8*60;c.fillStyle=`rgba(16,44,30,${(.1+k*.16).toFixed(3)})`;c.fillRect(camX,camY,VW,VH);
   if(dia){c.save();c.globalCompositeOperation='lighter';const n=Math.round(44-k*14),v=Math.sin(t*.8)*3;for(let i=0;i<n;i++){const gx=(i*97.3)%scene.W,gy=(i*53.7)%scene.H,x=Math.round(gx*TS+v+(i%3)),y=Math.round(gy*TS);if(x<camX-20||x>camX+VW+20||y<camY-20||y>camY+VH+20)continue;const r=3+i%3*2,a=(.07+.05*Math.sin(t*1.3+i)).toFixed(3);blob(c,x,y,r+3,Math.round(r*.6)+1,`rgba(110,96,40,${a})`);blob(c,x,y,r,Math.round(r*.45)+1,`rgba(120,110,50,${a})`)}c.restore()}
   if(Math.random()<.05*k&&PART.length<160)PART.push({x:camX+rnd(0,VW),y:camY-4,vx:rnd(-5,5),vy:rnd(10,18),g:0,vida:rnd(5,8),max:1,cor:pick(['#C8963C','#8A9A3A','#A8642E']),tam:2,tipo:'folha'})}dp(c,t)}}
