"use strict";
/* ---------- botão do olhinho (1.16.1) ----------
   Pedido do Paulo: no celular os itens da tela atrapalham de ver o jogo. O olho existia, mas a tela leve da 1.13 o escondia dentro do Menu,
   e ele só tirava uma parte. Agora ele fica sempre à vista e um toque tira tudo (data, dinheiro, energia, objetivo, Menu, Mochila, ferramentas,
   ? e F). Sobram o próprio olho e, no celular, o direcional e o A bem transparentes, para dar para continuar andando. Outro toque devolve tudo.
   Com pouca energia, a barrinha de energia aparece mesmo assim (para ninguém desmaiar sem ver). Tecla H no computador. A escolha fica guardada. */
{const b=document.getElementById('bOlho'),st=document.createElement('style');
 const OLHO=[['..kkkkk..','.k.www.k.','k.wkkkw.k','k.wkkkw.k','.k.www.k.','..kkkkk..'],['.........','k.......k','.k.....k.','..kkkkk..','.k..k..k.','....k....']];
 // Menu, Mochila e olho andam juntos, para o olho não pular de linha quando o relógio muda de largura
 const gr=document.createElement('span');gr.id='hBots';const moc=document.getElementById('bMoc');moc.insertAdjacentElement('beforebegin',gr);for(const i of ['bMenu','bMoc'])gr.appendChild(document.getElementById(i));gr.appendChild(b);
 b.textContent='';const c=document.createElement('canvas');c.width=9;c.height=6;b.appendChild(c);
 const pinta=f=>{const x=c.getContext('2d');x.clearRect(0,0,9,6);OLHO[f?1:0].forEach((l,j)=>[...l].forEach((v,i)=>{if(v!=='.'){x.fillStyle=v==='k'?'#3A2412':'#5FA8DC';x.fillRect(i,j,1,1)}}));b.setAttribute('aria-label',f?'Mostrar os botões da tela':'Esconder os botões da tela');b.setAttribute('aria-pressed',f?'true':'false');b.title=(f?'Mostrar':'Esconder')+' tudo da tela (H)'};
 st.textContent=`#hBots{display:inline-flex;gap:6px;margin-left:auto}#hBots #bMenu{margin-left:0}
 #hud #bOlho,body.hud13:not(.limpo) #hud #bOlho{display:inline-flex;align-items:center;justify-content:center;min-width:46px;min-height:38px;padding:4px 8px;opacity:1;position:relative;pointer-events:auto}
 #bOlho::after{content:"";position:absolute;inset:-5px}#bOlho canvas{width:27px;height:18px;image-rendering:pixelated}
 body.limpo #hud .hrow{opacity:1}body.limpo #hud .hrow>*,body.limpo #hBots>*{visibility:hidden}body.limpo #hud #bOlho{visibility:visible;opacity:.6}
 body.limpo.fraco #hud #hEnPill{visibility:visible;opacity:.85}
 body.limpo #obj,body.limpo #hotbar,body.limpo #prompt{display:none!important}body.limpo #keys,body.limpo #bInfo,body.limpo #bFerr{visibility:hidden}
 body.limpo #joy{opacity:.28}body.limpo #bAct{opacity:.38}@media (pointer:fine){body.limpo #bAct{visibility:hidden}}`;document.head.appendChild(st);
 const poe=(f,guarda)=>{document.body.classList.remove('compacto');document.body.classList.toggle('limpo',f);pinta(f);if(guarda)try{localStorage.setItem('viveiro-hud',f?'1':'0');localStorage.setItem('viveiro-limpo',f?'1':'')}catch(e){}};
 window.hudModo=()=>document.body.classList.contains('limpo')?1:0;
 window.cicloHud=()=>{const f=!hudModo();poe(f,true);if(f)toast('Tela limpa. Toque no olho para mostrar tudo de novo.',2200)};
 b.onclick=()=>{cicloHud();b.blur()};
 poe(document.body.classList.contains('limpo'),false);
 addEventListener('keydown',e=>{if((e.key==='h'||e.key==='H')&&!e.repeat&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&G&&!paused&&!/INPUT|TEXTAREA/.test((document.activeElement||{}).tagName||''))cicloHud()});
 const h0=hud;hud=function(){const r=h0();if(G)document.body.classList.toggle('fraco',G.energia<enMax()*.25);return r}}
