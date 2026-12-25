"use strict";
/* ---------- retratos e caixa de fala (1.13.0) ----------
   Retrato de 64×64 pontos de cada pessoa, desenhado por código a partir do mesmo visual (LOOK) do boneco, com expressões
   (normal, feliz, triste, surpresa, pensa) e piscar de olhos. Nada é copiado de outro jogo.
   falar({id|nome,look,...}, páginas, opções): caixa de fala embaixo da tela, com o texto aparecendo aos poucos. O jogo pausa enquanto isso.
   Página: 'texto' ou {t:'texto',e:'feliz'} ou {t,quem:'eu'} (fala do jogador). Opções: [{t,f,cls}]; sem opções, A fecha. */
const RET={cache:new Map(),W:64,H:64};
// traços de cada pessoa que o LOOK não tem
const RET_EXTRA={ze:{velho:1,barba:'cheia',bg:['#7A4A2A','#A86A3A']},benedita:{velho:1,brinco:'#F2C230',colar:'#C8402A',bg:['#4A6A3A','#7A9A5A']},lucia:{oculos:1,brinco:'#E8402A',bg:['#2F6FA8','#6AA8D8']},lauro:{velho:1,oculos:1,barba:'bigode',bg:['#6A5A3A','#A8905A']},
 kawa:{bg:['#2E6A3A','#5AA05A'],colar:'#E8D8A8'},maria:{flor:'#F2C230',bg:['#A87A1A','#E0B040'],sardas:1},marlene:{brinco:'#F4EFE0',bg:['#5A3A7A','#9A78B8'],colar:'#F4EFE0'},zefa:{velho:1,brinco:'#F2C230',bg:['#2A6A8A','#6AB8C8']},luan:{jovem:1,bg:['#C85A2A','#F0A060']},
 paje:{velho:1,semMac:1,colar:'#F4EFE0',bg:['#3A5A2A','#6A8A4A']},artesa:{colar:'#E8402A',bg:['#7A3A2A','#B86A4A']},iaka:{jovem:1,colar:'#3A78C8',bg:['#2A5A4A','#5A9A7A']},curumim:{jovem:1,semMac:1,bg:['#5A8A3A','#9AC86A']},pescador:{bg:['#2A5A7A','#5A9AB8']},chico:{barba:'bigode',bg:['#A8703A','#E0B070']},seuno:{velho:1,barba:'cheia',bg:['#5A6A2A','#98A850']},
 balconista:{brinco:'#F2C230',bg:['#3A7A6A','#7AB8A0']},cida:{velho:1,flor:'#E8402A',bg:['#A84A5A','#E09098']},tiao:{velho:1,oculos:1,barba:'bigode',bg:['#4A5A7A','#8A9AB8']}};
function retDesenha(K,X,exp,pisca){const W=64,H=64,g=new Array(W*H).fill(null);const P=(x,y,c)=>{x|=0;y|=0;if(x>=0&&y>=0&&x<W&&y<H&&c)g[y*W+x]=c};
 const Rf=(x,y,w,h,c)=>{for(let j=0;j<h;j++)for(let i=0;i<w;i++)P(x+i,y+j,c)};
 const El=(cx,cy,rx,ry,f)=>{for(let y=Math.floor(cy-ry);y<=cy+ry;y++)for(let x=Math.floor(cx-rx);x<=cx+rx;x++){const dx=(x+.5-cx)/rx,dy=(y+.5-cy)/ry;if(dx*dx+dy*dy<=1){const c=typeof f==='function'?f(dx,dy,x,y):f;if(c)P(x,y,c)}}};
 const sk=K.sk,skd=bonTom(sk,.82),skl=bonTom(sk,1.08,8),skdd=bonTom(sk,.66),hc=K.hc||'#7A4A22',hcd=bonTom(hc,.68),hcl=bonTom(hc,1.25,18);
 const cam=BON_CAM[K.cam]||K.cam||'#D8402A',camd=bonTom(cam,.74),caml=bonTom(cam,1.12,10),bc=K.bc||'#3A6AC8',cab=K.cab||'curto',j=X.jovem?1:0;
 const cx=32,cy=31+j,rx=14.5,ry=j?15:16;
 // cabelo atrás
 if(['comprido','tranca'].includes(cab)){Rf(cx-17,cy-8,34,cab==='comprido'?30:20,hcd);Rf(cx-17,cy-8,3,26,hc)}
 if(cab==='black')El(cx,cy-6,22,20,(a,b,x,y)=>(x*3+y*5)%9===0?hcl:a>.45?hcd:hc);
 if(cab==='cacheado')for(let i=0;i<9;i++)El(cx-18+i*4.5,cy+8-Math.abs(i-4)*-1.2,4,5,i%2?hc:hcd);
 if(cab==='coque')El(cx,cy-19,7,6,(a,b)=>b<-.2?hcl:a>.3?hcd:hc);
 // ombros e pescoço
 El(cx,66,24,18,(a,b,x,y)=>{if(K.cam==='xadrez')return ((x>>2)+(y>>2))%2?camd:cam;if(K.cam==='listrada')return (y>>1)%2?'#F2EEE4':cam;if(K.cam==='floral')return (x*7+y*13)%17===0?'#F8E870':cam;return b<-.82?caml:a>.62?camd:cam});
 Rf(cx-5,cy+12,10,9,skd);Rf(cx-5,cy+12,8,7,sk);Rf(cx-5,cy+14,10,2,skdd);El(cx,cy+20,7,3,sk);
 if((K.tipo||'')==='macacao'&&!X.semMac){Rf(cx-15,cy+21,5,14,bc);Rf(cx+10,cy+21,5,14,bc);Rf(cx-12,cy+29,24,6,bc);Rf(cx-13,cy+28,2,2,'#F2C230');Rf(cx+11,cy+28,2,2,'#F2C230')}
 if(X.colar)for(let i=0;i<9;i++)Rf(cx-8+i*2,cy+20+Math.round(3-Math.abs(i-4)*.7),1,1,i%2?X.colar:bonTom(X.colar,.7));
 // orelhas e rosto
 El(cx-14.5,cy+2,3,4,skd);El(cx+14.5,cy+2,3,4,skd);if(X.brinco){Rf(cx-16,cy+6,2,3,X.brinco);Rf(cx+14,cy+6,2,3,X.brinco)}
 El(cx,cy,rx,ry,(a,b)=>a*.9+b*.35>.78?skd:a<-.55&&b<-.1?skl:sk);
 // expressão
 const ox=6,oy=cy+(j?2:1),T='#2A1A10',feliz=exp==='feliz',tri=exp==='triste',sur=exp==='surpresa',pen=exp==='pensa';
 for(const s of [-1,1]){const ex=cx+s*ox-(s<0?1:0);
  if(pisca){Rf(ex-2,oy+1,5,1,T)}else if(feliz){Rf(ex-2,oy+1,1,2,T);Rf(ex-1,oy,3,1,T);Rf(ex+2,oy+1,1,2,T)}
  else{const h=sur?6:5;Rf(ex-2,oy-1,4,h,'#FFFFFF');Rf(ex-1+(pen?1:0),oy-1+(pen?0:1),3,h-1,T);P(ex+(pen?1:0),oy+(pen?0:1)-0,'#FFFFFF');Rf(ex-2,oy-2,4,1,T)}
  const by=oy-6-(sur?2:0),bcor=cab==='careca'&&!K.hc?skdd:hcd;if(tri)for(let i=0;i<5;i++)P(ex-2+i,by+Math.round((s<0?4-i:i)*.5),bcor);else if(pen)Rf(ex-2,by+(s>0?-1:1),5,1,bcor);else Rf(ex-2,by,5,1,bcor)}
 Rf(cx-1,cy+5,3,1,skdd);P(cx+1,cy+4,skd);
 for(const s of [-1,1])El(cx+s*9.5,cy+7,3,1.8,bonTom(sk,.95,10).replace(/^#(..)(..)(..)$/,(m,r,gg,b)=>'#'+Math.min(255,parseInt(r,16)+18).toString(16).padStart(2,'0')+Math.max(0,parseInt(gg,16)-14).toString(16).padStart(2,'0')+Math.max(0,parseInt(b,16)-10).toString(16).padStart(2,'0')));
 const my=cy+9;if(feliz){Rf(cx-4,my,9,1,'#6A2A1E');Rf(cx-3,my+1,7,2,'#FFFFFF');Rf(cx-2,my+3,5,1,'#C8503E')}else if(tri){Rf(cx-2,my+1,5,1,'#8A3A2A');P(cx-3,my+2,'#8A3A2A');P(cx+3,my+2,'#8A3A2A')}else if(sur){El(cx+.5,my+1.5,2.4,2.8,'#6A2A1E')}else if(pen)Rf(cx-1,my+1,4,1,'#8A3A2A');else{Rf(cx-2,my+1,5,1,'#8A3A2A');P(cx-3,my,'#8A3A2A');P(cx+3,my,'#8A3A2A')}
 if(X.velho){for(const s of [-1,1]){Rf(cx+s*7-(s<0?1:0),oy+6,3,1,skd);P(cx+s*13,oy+2,skdd)}Rf(cx-4,cy-9,8,1,skd);P(cx-6,my+1,skd);P(cx+6,my+1,skd)}
 if(X.sardas)for(const [a,b] of [[-9,5],[-7,6],[-11,6],[8,5],[10,6],[6,6]])P(cx+a,cy+b,skdd);
 const ba=X.barba||(K.barba&&K.barba!=='nenhuma'?K.barba:null);if(ba){if(ba==='cheia')El(cx,cy+2,14.5,17,(a,b,x,y)=>{const d=Math.abs(x-cx);if(y<cy+(d>11?1:8))return null;if(d<4&&y>=my-1&&y<=my+3)return null;return (x*3+y*7)%11===0?hcl:a>.45?hcd:hc});if(ba==='cheia'||ba==='bigode')for(let i=-5;i<=5;i++)Rf(cx+i,my-2+(Math.abs(i)>3?1:0),1,2,i>2?hcd:hc);if(ba==='cavanhaque')Rf(cx-3,my+3,7,4,hc)}
 if(X.oculos||K.aces==='oculos')for(const s of [-1,1]){const ex=cx+s*ox-(s<0?1:0);for(let i=-4;i<=4;i++){P(ex+i,oy-3,'#3A2A20');P(ex+i,oy+5,'#3A2A20')}for(let i=-3;i<=5;i++){P(ex-4,oy+i-0,'#3A2A20');P(ex+4,oy+i,'#3A2A20')}Rf(cx-2,oy,4,1,'#3A2A20')}
 // cabelo da frente
 if(cab!=='careca'){const top=cy-ry-2;
  El(cx,cy-6,16.5,14,(a,b,x,y)=>{const franja=cab==='franja'?-3:cab==='black'?-9:-7;if(y>cy+franja-Math.round(Math.abs(a)*-0)&&Math.abs(a)<.86-(cab==='franja'?0:.0))return null;if(y>cy+2)return null;return b<-.55&&a<.2&&a>-.6?hcl:a>.55?hcd:hc});
  if(cab==='curto'||cab==='rabo'||cab==='comprido'||cab==='tranca'||cab==='coque')for(let i=0;i<11;i++){const h=Math.round(3-Math.abs(i-3)*.45);if(h>0)Rf(cx-12+i*2,cy-7,2,h,i>7?hcd:hc)}
  if(cab==='comprido'){Rf(cx-17,cy-6,4,24,hc);Rf(cx+13,cy-6,4,24,hcd)}if(cab==='tranca'){for(let i=0;i<7;i++)El(cx+14,cy+4+i*4,3.4,2.6,i%2?hc:hcd)}if(cab==='rabo')El(cx+17,cy+6,4,10,(a,b)=>a>0?hcd:hc)
  if(cab==='cacheado')for(let i=0;i<8;i++)El(cx-14+i*4,cy-12+Math.abs(i-3.5)*1.6,4,4,(a,b)=>b<-.3?hcl:i>5?hcd:hc)}
 // chapéu
 const ch=K.ch||'nenhum',C=BON_CHAP[ch],hy=cy-11;
 if(ch!=='nenhum'&&C){if(['palha','explorador','guarda','couro'].includes(ch)){El(cx,hy-5,14,11,(a,b,x,y)=>y>hy+1?null:a>.5?C[1]:a<-.3&&b<-.3?bonTom(C[0],1.1,8):ch==='palha'&&(x+y*2)%5===0?bonTom(C[0],.9):C[0]);Rf(cx-14,hy-2,28,3,C[2]||C[1]);El(cx,hy+3,27,4.5,(a,b,x,y)=>b>.35?C[1]:ch==='palha'&&(x*2+y)%6===0?bonTom(C[0],.88):C[0])}
  else if(ch==='bone'){El(cx,hy,16,11,(a,b,x,y)=>y>hy+2?null:a>.5?C[1]:C[0]);El(cx+3,hy+3,15,3,C[1])}
  else if(ch==='bucket'){El(cx,hy,16,12,(a,b,x,y)=>y>hy+1?null:a>.5?C[1]:C[0]);El(cx,hy+3,21,4,(a,b)=>b>.2?C[1]:C[0])}
  else if(ch==='lenco'){El(cx,cy-7,17,12,(a,b,x,y)=>y>cy-6?null:(x%5===0&&y%4===0)?'#F4E4C0':a>.5?C[1]:C[0]);El(cx+17,cy-4,4,3,C[1])}
  else if(ch==='tiara')for(let i=-13;i<=13;i++)Rf(cx+i,Math.round(cy-13+Math.abs(i)*.28),1,2,C[i&1?1:0]);
  else if(ch==='viseira'){Rf(cx-15,hy,30,3,C[0]);El(cx,hy+4,18,3,C[1])}}
 if(X.flor){const fx=cx-13,fy=cy-9;for(const [a,b] of [[0,-3],[3,0],[0,3],[-3,0]])El(fx+a,fy+b,2,2,X.flor);El(fx,fy,1.6,1.6,'#FFF4B0')}
 if(X.cocar){X.cocar.forEach((c,i,A)=>{const n=A.length,a=(i-(n-1)/2)/(n-1)*2;for(let k=0;k<13-Math.abs(a)*4;k++){const x=cx+a*15+a*k*.5;Rf(x-3,cy-13-k+Math.abs(a)*3,6,1,k>9-Math.abs(a)*4?'#F4EFE0':c)}});Rf(cx-15,cy-13,30,3,'#8A5A2A');for(let i=-14;i<14;i+=4)Rf(cx+i,cy-12,2,1,'#F2C230')}
 if(X.faixa)Rf(cx-15,cy-10,30,3,X.faixa);
 if(X.pint==='urucum'){for(const s of [-1,1])Rf(cx+s*9-(s<0?2:0),cy+4,4,1,'#C8341E')}if(X.pint==='jenipapo'){for(const s of [-1,1]){Rf(cx+s*10-(s<0?2:0),cy+5,4,1,'#1E2A3A');Rf(cx+s*10-(s<0?2:0),cy+7,4,1,'#1E2A3A')}}
 // contorno
 const out=g.slice();for(let y=0;y<H;y++)for(let x=0;x<W;x++){if(g[y*W+x])continue;for(const [dx,dy] of [[0,1],[0,-1],[1,0],[-1,0]]){const a=x+dx,b=y+dy;if(a<0||b<0||a>=W||b>=H)continue;const c=g[b*W+a];if(c){out[y*W+x]=bonTom(c,.34);break}}}
 const cv=document.createElement('canvas');cv.width=W;cv.height=H;const c=cv.getContext('2d'),B=X.bg||['#4A7A4A','#86B878'];
 for(let y=0;y<H;y+=2){const k=y/H;R(c,k<.35?B[1]:k<.7?bonTom(B[1],.92):B[0],0,y,W,2)}for(let i=0;i<14;i++)R(c,'rgba(255,255,255,.12)',(i*37)%W,(i*23)%40,2,2);
 for(let i=0;i<out.length;i++)if(out[i])R(c,out[i],i%W,(i/W)|0,1,1);return cv}
function retrato(q,exp='normal',pisca=false){const N=typeof q==='string'?(NPCS2[q]||VILA.find(v=>v.id===q)):q,id=typeof q==='string'?q:q.id||'x',L=N?N.look:G.look,K=lookCores(L),T=typeof TRAD!=='undefined'&&TRAD[id];
 const X=Object.assign({},RET_EXTRA[id]||{},T?{cocar:T.cocar,pint:T.pintura,faixa:T.faixa||T.tiara}:{});const k=id+'|'+exp+'|'+pisca+'|'+JSON.stringify(L);let c=RET.cache.get(k);if(!c){c=retDesenha(K,X,exp,pisca);RET.cache.set(k,c)}return c}

/* ===== caixa de fala ===== */
const FALA={on:false};
(()=>{const d=document.createElement('div');d.id='fala';d.hidden=true;document.body.appendChild(d);
 const st=document.createElement('style');st.textContent=`#fala{position:fixed;inset:0;z-index:11;display:flex;align-items:flex-end;justify-content:center;padding:0 max(8px,env(safe-area-inset-right,0px)) calc(10px + env(safe-area-inset-bottom,0px)) max(8px,env(safe-area-inset-left,0px));background:linear-gradient(transparent 45%,rgba(20,12,4,.45));touch-action:manipulation}
 #fala .fcx{width:min(720px,100%);display:grid;grid-template-columns:auto minmax(0,1fr);background:var(--panel);border:4px solid var(--edge);box-shadow:inset 0 0 0 3px var(--hi),inset 0 0 0 5px #FBF0D2;border-radius:6px;padding:12px;gap:6px 12px;animation:falaSobe .18s ease-out}
 @keyframes falaSobe{from{transform:translateY(24px);opacity:0}to{transform:none;opacity:1}}
 #fala .fret{grid-row:1/3;width:112px;height:112px;image-rendering:pixelated;border:3px solid var(--edge);border-radius:4px;background:#86B878}
 #fala .fnome{display:flex;justify-content:space-between;align-items:center;gap:8px;font-weight:700;font-size:17px;min-width:0}#fala .fnome span.cor{font:400 15px var(--px);letter-spacing:1px;color:#C8342A;white-space:nowrap}#fala .fnome span.cor i{font-style:normal;color:#CDB183}
 #fala .ftx{min-height:4.1em;font-size:17px;line-height:1.35;user-select:none}#fala .ftx.eu{color:#2F5F8A}
 #fala .fop{grid-column:1/3;display:flex;flex-wrap:wrap;gap:8px;justify-content:flex-end;min-height:38px;align-items:center}#fala .fop button{flex:0 1 auto;min-height:38px}#fala .fseta{font-size:15px;color:var(--dim);animation:pisca 1s steps(2) infinite}@keyframes pisca{50%{opacity:.25}}
 #fala .fpres{grid-column:1/3;display:grid;grid-template-columns:repeat(auto-fill,minmax(128px,1fr));gap:6px;max-height:34vh;overflow:auto}#fala .fpres button{display:flex;gap:6px;align-items:center;text-align:left;font-size:14px;padding:5px 7px;min-height:42px}#fala .fpres .bic{margin:0;flex:none}
 @media (max-width:480px){#fala .fret{width:88px;height:88px}#fala .ftx{font-size:16px}#fala .fcx{padding:10px}}
 @media (max-height:460px){#fala .fret{width:72px;height:72px}#fala .ftx{min-height:2.8em;font-size:15px}}
 @media (prefers-reduced-motion:reduce){#fala .fcx,#fala .fseta{animation:none}}body.falando #ctrl,body.falando #hotbar,body.falando #toast{visibility:hidden}`;document.head.appendChild(st)})();
const falaCor=n=>'♥'.repeat(n)+`<i>${'♥'.repeat(Math.max(0,5-n))}</i>`;
function falar(q,pags,ops,o={}){const el=document.getElementById('fala'),N=typeof q==='string'?(NPCS2[q]||VILA.find(v=>v.id===q)):q;if(!N)return;
 const L=(Array.isArray(pags)?pags:[pags]).map(p=>typeof p==='string'?{t:p}:p);FALA.on=true;FALA.t0=performance.now();paused=true;document.body.classList.add('falando');el.hidden=false;
 el.innerHTML=`<div class="fcx" role="dialog" aria-label="${esc(N.nome)}"><canvas class="fret" width="64" height="64"></canvas><div class="fnome"><b></b><span class="cor"></span></div><div class="ftx" aria-live="polite"></div><div class="fop"></div></div>`;
 const S=Object.assign(FALA,{L,i:0,n:0,ops,q,N,cb:o.cb,cor:o.coracoes});falaPag()}
function falaPag(){const S=FALA,p=S.L[S.i],el=document.getElementById('fala'),eu=p.quem==='eu',id=typeof S.q==='string'?S.q:null;S.txt=p.t.replace(/\{nome\}/g,G.nome||'viveirista');S.n=0;S.ac=0;S.eu=eu;
 el.querySelector('.fnome b').textContent=eu?(G.nome||'Você'):S.N.nome.split(',')[0];el.querySelector('.cor').innerHTML=!eu&&S.cor!=null?falaCor(S.cor):'';el.querySelector('.ftx').className='ftx'+(eu?' eu':'');el.querySelector('.ftx').textContent='';el.querySelector('.fop').innerHTML='';S.exp=p.e||'normal';falaRet()}
function falaRet(pisca){const S=FALA,c=document.querySelector('#fala .fret');if(!c)return;const x=c.getContext('2d');x.imageSmoothingEnabled=false;x.drawImage(S.eu?retrato({id:'_eu',look:G.look},S.exp,!!pisca):retrato(S.q,S.exp,!!pisca),0,0)}
function falaFimPag(){const S=FALA;S.n=S.txt.length;document.querySelector('#fala .ftx').textContent=S.txt;const op=document.querySelector('#fala .fop'),ult=S.i===S.L.length-1;
 if(ult&&S.ops&&S.ops.length){op.innerHTML=S.ops.map((b,i)=>`<button class="${b.cls||''}" data-fo="${i}">${b.t}</button>`).join('')}else op.innerHTML=`<span class="fseta">${ult?'■':'▼'}</span>`;S.pronta=performance.now()}
function falaAvanca(){const S=FALA;if(!S.on)return;if(S.n<S.txt.length)return falaFimPag();if(S.i<S.L.length-1){S.i++;return falaPag()}if(S.ops&&S.ops.length)return;falaFecha();S.cb&&S.cb()}
function falaFecha(){FALA.on=false;const el=document.getElementById('fala');el.hidden=true;el.innerHTML='';document.body.classList.remove('falando');paused=!document.getElementById('sheet').hidden||!document.getElementById('mg').hidden;hud();salvar()}
document.getElementById('fala').addEventListener('click',e=>{if(!FALA.on||performance.now()-FALA.t0<180)return;const b=e.target.closest('button');if(b){if(b.dataset.fo!=null){const o=FALA.ops[+b.dataset.fo];falaFecha();o.f&&o.f()}else if(b.dataset.pres){const f=FALA.presente;f&&f(b.dataset.pres)}return}falaAvanca()});
addEventListener('keydown',e=>{if(!FALA.on)return;const k=e.key;if([' ','Enter','e','E'].includes(k)){if(document.activeElement&&document.activeElement.closest&&document.activeElement.closest('#fala button')&&k!=='e')return;e.preventDefault();e.stopImmediatePropagation();if(e.repeat)return;const S=FALA;if(S.n>=S.txt.length&&S.i===S.L.length-1&&S.ops&&S.ops.length){const b=document.querySelector('#fala .fop button.y')||document.querySelector('#fala .fop button');b&&b.click()}else falaAvanca()}
 else if(k==='Escape'){e.preventDefault();e.stopImmediatePropagation();if(FALA.L[FALA.i]&&!FALA.trava)falaFecha()}else if(/^[1-9]$/.test(k)&&FALA.ops&&FALA.n>=FALA.txt.length&&FALA.i===FALA.L.length-1){const b=document.querySelectorAll('#fala .fop button')[+k-1];b&&b.click()}else if(k.length===1)e.stopImmediatePropagation()},true);
// texto aparecendo e voz (bipes curtos, um tom por pessoa)
{let ult=0,pis=0;const passoFala=now=>{requestAnimationFrame(passoFala);const dt=Math.min(.1,(now-ult)/1000);ult=now;const S=FALA;if(!S.on)return;
  if(S.n<S.txt.length){S.ac+=dt*52;const n0=S.n;while(S.ac>=1&&S.n<S.txt.length){S.ac--;S.n++;if('.!?…'.includes(S.txt[S.n-1]))S.ac-=7;else if(S.txt[S.n-1]===',')S.ac-=3}if(S.n!==n0){const el=document.querySelector('#fala .ftx');if(el)el.textContent=S.txt.slice(0,S.n);if(S.n>>1!==n0>>1&&/[a-zà-ú]/i.test(S.txt[S.n-1])){const c=AU.ctx;if(c&&AU.on){const h=S.eu?64:58+(String(S.N.nome).charCodeAt(0)+String(S.N.nome).length*3)%19;nota(n2f(h+(S.n%3)),c.currentTime+.005,.045,'triangle',.05)}}}if(S.n>=S.txt.length)falaFimPag()}
  const fase=(now/1000)%4;const p=fase<.12;if(p!==pis){pis=p;falaRet(p)}};requestAnimationFrame(passoFala)}
