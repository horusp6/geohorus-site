"use strict";
/* ---------- a noite e a manhã numa tela só (1.13.0) ----------
   Antes, acordar abria até quatro janelas em fila (vendas, extrato, resumo, avisos) e mais mensagens rápidas. Agora é uma tela:
   o dia nasce, as vendas entram uma a uma com o total subindo, vêm as novidades que importam, a carta do dia e o que há hoje.
   Um toque adianta a contagem; outro começa o dia. Com os mini-jogos em janela (js/maos.js) ou o Escritório automático, fica como na 1.12. */
const MANHA={aberta:false,usa:()=>!MAOS.janela&&!(G&&G.escr&&G.escr.auto)};
{const d0=dormir;dormir=function(...a){if(!G||!MANHA.usa())return d0(...a);const dia=G.dia,ontem=G.hoje?JSON.parse(JSON.stringify(G.hoje)):{ganhos:0,xp:0},velhos=new Set(G.log);const r=d0(...a);
  if(!G||G.fim||G.dia===dia)return r;abrirManha({ontem,novas:G.log.filter(x=>!velhos.has(x)).reverse(),vn:G.vendasNoite});G.vendasNoite=null;return r}}
{const t0=toast;toast=function(t,ms){if(MANHA.aberta)return;return t0(t,ms)}}
const MANHA_FORA=/^(Vendas da noite|Prêmio de nível|Subiu para o nível|Amizade com|Reputação)/;
function manhaPeso(x){const t=x.t;if(/^Hoje tem|aniversário/i.test(t))return 0;if(/nível/i.test(t))return 1;if(/tombamento|geada|perdeu|perdas|formigas|problema|seco|falta de água|estiol|prazo/i.test(t)||x.c==='bad')return 2;if(/prontas|formadas|germinaram|Inaugura|Anexo|Herbário|deixou/i.test(t))return 3;if(/^Começou|safra|pedido/i.test(t))return 4;if(/^Dica/.test(t))return 9;return 6}
const MANHA_ICO=x=>{const t=x.t;return /aniversário|Amizade|deixou|carta/i.test(t)?['♥','#C8342A']:x.c==='bad'||/formigas|problema|geada/i.test(t)?['!','#B0301E']:/germinaram|formadas|prontas/i.test(t)?['✿','#2E7A2A']:/^Dica/.test(t)?['?','#2F6FA8']:['•','#8A5A2A']};
function manhaCeu(c,k,cl){const W=160,H=56,L=(a,b,t)=>{const A=bonHex(a),B=bonHex(b);return `rgb(${A.map((v,i)=>Math.round(v+(B[i]-v)*t)).join(',')})`};const ch=cl==='chuva'||cl==='tempestade',nb=cl==='nublado';
 for(let y=0;y<40;y+=4){const f=y/40;R(c,L(L('#141A3E','#3A3A6E',f),L(ch?'#6A7A90':nb?'#9AB0C4':'#7AC0F0',ch?'#A8B0B8':nb?'#D8D8D0':'#FFE0A8',f),k),0,y,W,4)}
 if(k<.7)for(let i=0;i<18;i++){c.globalAlpha=Math.max(0,.9-k*1.5);R(c,'#F4F0D8',(i*47)%W,(i*13)%26,1,1)}c.globalAlpha=1;
 if(!ch){const sy=Math.round(44-k*26);for(const [r,cc,al] of [[13,'#FFE9A0',.25],[9,'#FFD860',.5],[7,'#FFF0B0',1]]){c.globalAlpha=al*(nb?.6:1);for(let j=-r;j<=r;j++){const w=Math.round(Math.sqrt(r*r-j*j));R(c,cc,118-w,sy+j,w*2,1)}}c.globalAlpha=1}
 for(let x=0;x<W;x++){const h=Math.round(6+Math.sin(x*.05)*4+Math.sin(x*.13+1)*2);R(c,L('#1A2A3A','#6AA068',k),x,38-h,1,h+4)}
 R(c,L('#142214','#5A9A3E',k),0,40,W,16);for(let x=0;x<W;x+=3)R(c,L('#1A2C18','#74B44E',k),x,40+(x*7)%5,1,2);
 // casa e canteiros
 R(c,L('#3A1E1A','#C84030',k),14,28,28,7);R(c,L('#2A2A34','#F4EDDC',k),16,35,24,11);R(c,k<.5?'#FFD860':L('#FFD860','#8AD0F0',k),20,38,4,4);R(c,k<.5?'#FFD860':'#8AD0F0',32,38,4,4);R(c,L('#2A1A10','#7A4A22',k),26,38,4,8);
 for(let i=0;i<4;i++){R(c,L('#1E140C','#8A5A2E',k),56+i*20,47,16,4);for(let j=0;j<4;j++){const h=2+((i*3+j*5)%4);R(c,L('#1E3A20','#4EA03C',k),58+i*20+j*4,47-h,1,h);R(c,L('#1E3A20','#7CCC5A',k),57+i*20+j*4,47-h,3,1)}}
 if(ch)for(let i=0;i<40;i++)R(c,'rgba(200,225,250,.6)',(i*37+k*60)%W,(i*23+k*200)%H,1,3)}
function abrirManha({ontem,novas,vn}){MANHA.aberta=true;paused=true;document.getElementById('toast').classList.add('hide');
 let el=document.getElementById('manha');if(!el){el=document.createElement('div');el.id='manha';document.body.appendChild(el)}el.hidden=false;el.className='';
 const vend=vn?vn.vend.slice().sort((a,b)=>b.v-a.v):[],tot=vn?vn.total:0,mv=vend.slice(0,6),rv=vend.slice(6),custo=G.custoDia||0;
 const nov=novas.filter(x=>!MANHA_FORA.test(x.t)&&!/^Chegou uma carta/.test(x.t)&&!/^(Tarefa do dia|Lembrança)/.test(x.t)).map(x=>[manhaPeso(x),x]).sort((a,b)=>a[0]-b[0]).map(x=>x[1]),tem1=nov.slice(0,4),resto=nov.length-tem1.length;
 let prox='';for(let i=0;i<=DPM;i++){const f=festaDia(G.dia+i);if(f){prox=i===0?`<b>${f.n} hoje</b>, das 16h às 22h na vila.`:i===1?`<b>${f.n}</b> é amanhã. ${f.dica}`:`${f.n} em ${i} dias.`;break}}
 const lin=(h,i)=>`<div class="ml" style="animation-delay:${.35+i*.16}s">${h}</div>`;let n=0;
 el.innerHTML=`<div class="mcx" role="dialog" aria-label="Resumo da noite"><canvas id="mceu" width="160" height="56"></canvas>
 <div class="mtit"><h2>${G.dia%DPM+1} de ${MESL[mes()]}</h2><span class="px">${CLIMA[G.clima||'sol'][0]} ${CLIMA[G.clima||'sol'][1]}</span></div>
 <div class="mbb">${mv.length?`<div class="msec">${mv.map(x=>lin(`<span class="mi">${x.ico}</span><span class="mn">${x.n} <small>×${fmt(x.q)}</small></span><b>${brl(x.v)}</b>`,n++)).join('')}${rv.length?lin(`<span class="mi"></span><span class="mn">e mais ${rv.length} vendas</span><b>${brl(rv.reduce((a,x)=>a+x.v,0))}</b>`,n++):''}
  <div class="mtot"><span>Vendas da noite</span><b id="mTot">${brl(0)}</b></div></div>`:lin('<span class="mi">☾</span><span class="mn">Noite tranquila. A caixa de vendas estava vazia.</span>',n++)}
 ${G.cartaHoje?`<div class="mcarta ml" style="animation-delay:${.5+n++*.16}s"><canvas class="amzret" data-id="${G.cartaHoje.id}" width="64" height="64"></canvas><p>${esc(G.cartaHoje.t)}<br><b>Veio junto: ${G.cartaHoje.ganho}.</b></p></div>`:''}
 ${tem1.length?`<div class="msec">${tem1.map(x=>{const [i,c]=MANHA_ICO(x);return lin(`<span class="mi" style="color:${c}">${i}</span><span class="mn">${esc(x.t)}</span>`,n++)}).join('')}${resto>0?lin(`<span class="mi"></span><span class="mn dim">e mais ${resto} no diário</span>`,n++):''}</div>`:''}
 <div class="mhoje ml" style="animation-delay:${.45+n++*.16}s">${prox?`<div>${prox}</div>`:''}<div>${RUMO.on?`Hoje: <b>${esc(rumoHoje())}</b>.`:`Tarefa do dia: <b>${G.tarefa?G.tarefa.txt:''}</b> <span class="dim">(${G.tarefa?brl(G.tarefa.r):''})</span>`}</div>${tot||custo?`<div class="sm dim">Custos do viveiro: ${brl(custo)} · ontem você ganhou ${fmt(Math.round(ontem.xp||0))} XP</div>`:''}</div></div>
 <div class="mpe"><button class="y big" id="mOk">Começar o dia</button></div></div>`;
 paintIcons(el);if(typeof pintaBic==='function')pintaBic(el);amzPinta();el.querySelectorAll('canvas.bic').forEach(c=>{try{if(typeof pintaBolsaIco==='function')pintaBolsaIco(c)}catch(e){}});
 const cv=document.getElementById('mceu').getContext('2d'),t0=performance.now(),dur=1.6,fimV=.4+mv.length*.16+.5;MANHA.pular=false;let som=0;
 const passo=now=>{if(!MANHA.aberta)return;const t=(now-t0)/1000,k=MANHA.pular?1:Math.min(1,t/dur);manhaCeu(cv,k*k*(3-2*k),G.clima);const q=MANHA.pular?1:clamp((t-.35)/fimV,0,1),e=document.getElementById('mTot');if(e)e.textContent=brl(tot*(1-Math.pow(1-q,2)));
  if(mv.length&&!MANHA.pular){const i=Math.floor((t-.4)/.16);if(i>som&&som<mv.length){som=Math.max(som+1,i);maosNota(Math.min(7,som),.06)}else if(som<900&&q>=1){som=999;sfx(tot>=200?'caixa':'venda')}}
  if(k<1||q<1||(G.clima==='chuva'))requestAnimationFrame(passo)};requestAnimationFrame(passo);MANHA.t0=t0;MANHA.fimV=fimV+n*.1;
 document.getElementById('mOk').onclick=e=>{e.stopPropagation();fecharManha()};el.onclick=()=>manhaPula()}
function manhaPula(){if(MANHA.pular)return;MANHA.pular=true;document.getElementById('manha').className='tudo';const e=document.getElementById('mceu');if(e)manhaCeu(e.getContext('2d'),1,G.clima)}
function fecharManha(){if(!MANHA.aberta)return;MANHA.aberta=false;const el=document.getElementById('manha');el.hidden=true;el.innerHTML='';paused=!document.getElementById('sheet').hidden;G.cartaHoje=null;hud();salvar()}
addEventListener('keydown',e=>{if(!MANHA.aberta)return;if([' ','Enter','e','E','Escape'].includes(e.key)){e.preventDefault();e.stopImmediatePropagation();if(e.repeat)return;if(!MANHA.pular&&(performance.now()-MANHA.t0)/1000<MANHA.fimV)manhaPula();else fecharManha()}else if(e.key.length===1)e.stopImmediatePropagation()},true);
{const st=document.createElement('style');st.textContent=`#manha{position:fixed;inset:0;z-index:12;background:rgba(14,16,36,.82);display:flex;align-items:center;justify-content:center;padding:calc(8px + env(safe-area-inset-top,0px)) max(8px,env(safe-area-inset-right,0px)) calc(8px + env(safe-area-inset-bottom,0px)) max(8px,env(safe-area-inset-left,0px))}
#manha .mcx{width:min(460px,100%);max-height:100%;display:flex;flex-direction:column;background:var(--panel);border:4px solid var(--edge);box-shadow:inset 0 0 0 3px var(--hi);border-radius:6px;overflow:hidden}
#mceu{width:100%;height:auto;image-rendering:pixelated;display:block;border-bottom:3px solid var(--edge);flex:none}#manha .mtit{display:flex;justify-content:space-between;align-items:center;gap:8px;padding:8px 14px 2px}#manha .mtit h2{margin:0;font-size:22px}#manha .mtit .px{font-size:13px;color:var(--dim)}
#manha .mbb{padding:4px 14px 10px;overflow:auto;display:flex;flex-direction:column;gap:10px;min-height:0}#manha .msec{display:flex;flex-direction:column;gap:3px}
#manha .ml{animation:mEntra .22s ease-out backwards}#manha .msec .ml,#manha .mbb>.ml:not(.mcarta):not(.mhoje){display:grid;grid-template-columns:22px minmax(0,1fr) auto;gap:6px;align-items:center}@keyframes mEntra{from{opacity:0;transform:translateX(-8px)}to{opacity:1;transform:none}}#manha.tudo .ml{animation:none}
#manha .mi{text-align:center;font-weight:700}#manha .mi canvas{margin:0;width:20px;height:20px;border:0;background:none}#manha .mn{font-size:15px;line-height:1.25}#manha .mn small{color:var(--dim)}#manha .msec b{font-family:var(--px);font-weight:400;font-size:13px}
#manha .mtot{display:flex;justify-content:space-between;align-items:center;border-top:2px solid #C8A068;margin-top:4px;padding-top:5px;font-weight:700}#manha .mtot b{font-size:20px;color:#2E7A2A}
#manha .mcarta{display:grid;grid-template-columns:60px 1fr;gap:10px;background:#FFF9E8;border:2px solid #C8A068;padding:8px;transform-origin:center}#manha .mcarta canvas{width:60px;height:60px;image-rendering:pixelated;border:2px solid var(--edge)}#manha .mcarta p{margin:0;font-size:15px;line-height:1.35}
#manha .mhoje{background:rgba(255,250,235,.65);border:2px solid #C8A068;border-radius:4px;padding:7px 10px;font-size:15px;line-height:1.35;display:flex;flex-direction:column;gap:3px}#manha .mpe{padding:8px 14px 12px;display:flex;justify-content:center;flex:none}#manha .mpe button{width:100%;max-width:280px}
@media (max-height:540px){#manha .mcx{width:min(720px,100%)}#mceu{display:none}#manha .mtit{padding-top:6px}#manha .big{padding:7px 12px;font-size:17px}}@media (prefers-reduced-motion:reduce){#manha .ml{animation:none}}`;document.head.appendChild(st)}
