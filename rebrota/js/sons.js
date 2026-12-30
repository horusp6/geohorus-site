"use strict";
/* sons.js (1.15.0): efeitos sonoros gravados e músicas instrumentais.
   Efeitos: SONS_DADOS (sons/dados.js, gerado por ferramentas/sons/gerar-sons.py) vira AudioBuffer na primeira vez que toca.
   Músicas: musicas/<id>.mp3, uma por vez, num <audio> (funciona com dois cliques no index.html e só baixa a que vai tocar).
   Cada lugar tem a sua lista (MUS_LUGAR); a mesma música só volta depois que as outras da lista tocaram.
   Se o arquivo não abrir (sem internet, por exemplo), entra a música antiga do musica.js no lugar.
   Preferências no aparelho (não vão no save): viveiro-volume, viveiro-musica='antiga', viveiro-mus-fora (músicas que a pessoa não quer ouvir). */

/* ===== preferências ===== */
const SOM={vm:.7,vs:.8,novo:true,fora:[],buf:{}};
try{const v=JSON.parse(localStorage.getItem('viveiro-volume')||'null');if(v){if(v.m>=0&&v.m<=1)SOM.vm=+v.m;if(v.s>=0&&v.s<=1)SOM.vs=+v.s}
 SOM.novo=localStorage.getItem('viveiro-musica')!=='antiga';const f=JSON.parse(localStorage.getItem('viveiro-mus-fora')||'[]');if(Array.isArray(f))SOM.fora=f.filter(x=>typeof x==='string')}catch(e){}
function somGuarda(){try{localStorage.setItem('viveiro-volume',JSON.stringify({m:SOM.vm,s:SOM.vs}));localStorage.setItem('viveiro-mus-fora',JSON.stringify(SOM.fora));if(SOM.novo)localStorage.removeItem('viveiro-musica');else localStorage.setItem('viveiro-musica','antiga')}catch(e){}}

/* ===== efeitos ===== */
// mu-law de 8 bits → som
function somBuf(k,i){const id=k+i;if(SOM.buf[id])return SOM.buf[id];const c=AU.ctx,s=atob(SONS_DADOS[k][i]),b=c.createBuffer(1,s.length,22050),d=b.getChannelData(0);
 for(let j=0;j<s.length;j++){const y=s.charCodeAt(j)/127.5-1;d[j]=Math.sign(y)*(Math.pow(256,Math.abs(y))-1)/255}return SOM.buf[id]=b}
// toca um efeito; devolve false quando não há som novo para ele (aí quem chamou usa o antigo). o={v:volume, vel:velocidade, t:atraso, dest}
const SOM_ULT={};
function somToca(k,o={}){const c=AU.ctx;if(!SOM.novo||!c||!AU.on||typeof SONS_DADOS==='undefined'||!SONS_DADOS[k])return false;
 try{const n=SONS_DADOS[k].length;let i=Math.floor(Math.random()*n);if(n>1&&i===SOM_ULT[k])i=(i+1)%n;SOM_ULT[k]=i;// não repete a mesma gravação duas vezes seguidas
  const s=c.createBufferSource(),g=c.createGain();s.buffer=somBuf(k,i);s.playbackRate.value=o.vel||(SOM_AFINADO[k]?1:.95+Math.random()*.1);g.gain.value=(o.v??1)*1.5;s.connect(g);g.connect(o.dest||AU.master);s.start(c.currentTime+(o.t||0))}catch(e){return false}
 return true}
const SOM_AFINADO={compra:1,venda:1,nivel:1,brilho:1,magia:1,erro:1,pop:1,coleta:1,gasto:1};// têm nota musical: a velocidade não varia
// nota afinada de kalimba ou marimba (m = nota MIDI); a gravada é a 72
const somNota=(m,v=1,ins='kalimba',t=0)=>somToca(ins,{v,vel:Math.pow(2,(m-72)/12),t});

/* ===== músicas ===== */
const MUS_NOME={tema:'Rebrota',xote:'Xote do viveiro',baiao:'Baião da enxada',tarde:'Tarde na rede',regador:'Regador de lata',ipe:'Flor de ipê',sanfona:'Sanfona de cartucho',primavera:'Primavera na roça',forro:'Forró de videogame',
 lua:'Lua no sombrite',vagalume:'Vaga-lumes',garoa:'Garoa fina',telhado:'Pingo no telhado',trilha:'Trilha da mata',copa:'Sabiá na copa',antigas:'Debaixo das árvores velhas',ciranda:'Ciranda da maré',
 feira:'Feira da vila',praca:'Banco da praça',cafe:'Café com bolo',roca:'Roça nova',mutirao:'Mutirão',vereda:'Vereda',sertao:'Depois da chuva no sertão',carimbo:'Carimbó do rio',chamame:'Comitiva no alagado',milonga:'Coxilha',corre:'Corre-corre',arraial:'Arraial'};
const MUS_LUGAR={titulo:['tema'],viveiro:['xote','tarde','baiao','regador','primavera','sanfona','ipe','forro'],noite:['lua','vagalume','tarde'],chuva:['garoa','telhado','cafe'],mata:['trilha','copa','antigas'],restinga:['ciranda','copa'],
 vila:['feira','praca','sanfona'],casa:['cafe','tarde','ipe'],agro:['roca','baiao','primavera'],prad:['mutirao','roca','copa'],cerrado:['vereda','copa'],caatinga:['sertao','baiao'],amazonia:['carimbo','antigas','trilha'],pantanal:['chamame','vereda'],pampa:['milonga','ipe'],mini:['corre'],festa:['arraial','forro','feira']};
const MUS_CENA={vivnpc:'viveiro',terreno:'viveiro',sitio:'agro',galpaoint:'casa',primaria:'mata',cachoeira:'mata',bosque:'mata',aldeia:'amazonia',pedrapintada:'caatinga',escolaprad:'prad'};
// lugares de casa: entrar e sair não corta a música que está tocando (só troca na próxima)
const MUS_PERTO=new Set(['viveiro','casa','agro','noite','chuva']);
const MUS={el:null,id:null,lugar:null,sil:0,saco:{},ult:[],fade:1,alvo:1,troca:null,volta:null,ganho:null,erro:{},quer:false,antiga:false};
function musLugar(){if(!G)return 'titulo';if(!document.getElementById('mg').hidden)return 'mini';if(typeof festaCa==='function'&&scene&&festaCa())return 'festa';
 const n=scene.nome,l=MUS_CENA[n]||MUS_CENA[n.replace(/\d+$/,'')]||n.replace(/\d+$/,'');if(l==='casa')return 'casa';if(noiteAgora())return 'noite';if(G.clima==='chuva'||G.clima==='tempestade')return 'chuva';return MUS_LUGAR[l]?l:'viveiro'}
// próxima da lista: sorteia sem repetir até a lista acabar; pula as que a pessoa tirou e as que não abriram
function musEscolhe(l){const lista=MUS_LUGAR[l].filter(i=>!SOM.fora.includes(i)&&!(MUS.erro[i]>1));if(!lista.length)return null;
 let s=(MUS.saco[l]||[]).filter(i=>lista.includes(i));if(!s.length){s=lista.slice();for(let i=s.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[s[i],s[j]]=[s[j],s[i]]}
  if(!MUS.saco[l]&&s.includes(MUS_LUGAR[l][0]))s.push(s.splice(s.indexOf(MUS_LUGAR[l][0]),1)[0]);// na primeira visita toca o tema do lugar
  if(s.length>1&&s[s.length-1]===MUS.ult[0])s.unshift(s.pop())}
 // evita o que acabou de tocar em outro lugar, se houver opção
 let k=s.length-1;for(let i=s.length-1;i>=0;i--)if(!MUS.ult.slice(0,3).includes(s[i])){k=i;break}
 const id=s.splice(k,1)[0];MUS.saco[l]=s;return id}
function musEl(){if(MUS.el)return MUS.el;const a=MUS.el=new Audio();a.preload='auto';
 a.addEventListener('ended',()=>{MUS.id=null;MUS.sil=performance.now()+(MUS.lugar==='mini'?800:MUS.lugar==='titulo'?6000:12000+Math.random()*16000)});// respiro só com os sons do lugar
 a.addEventListener('error',()=>{if(!MUS.id)return;MUS.erro[MUS.id]=(MUS.erro[MUS.id]||0)+1;MUS.id=null;MUS.sil=performance.now()+400});
 // iPhone não deixa mudar o volume do <audio>: passa pelo Web Audio (só em http(s), onde o som é "da mesma origem")
 a.volume=.5;if(a.volume!==.5&&AU.ctx&&/^http/.test(location.protocol)&&self.origin!=='null')try{const s=AU.ctx.createMediaElementSource(a);MUS.ganho=AU.ctx.createGain();s.connect(MUS.ganho);MUS.ganho.connect(AU.ctx.destination)}catch(e){MUS.ganho=null}
 return a}
function musVol(){const a=MUS.el;if(!a)return;const danca=typeof MAO!=='undefined'&&MAO&&MAO.nome==='danca'?.2:1,v=Math.max(0,Math.min(1,SOM.vm*SOM.vm*MUS.fade*danca));if(MUS.ganho)MUS.ganho.gain.value=v;else a.volume=v}
function musToca(id,de=0){const a=musEl();MUS.id=id;MUS.quer=true;MUS.ult=[id,...MUS.ult.filter(x=>x!==id)].slice(0,6);MUS.fade=de?0:1;MUS.alvo=1;musVol();a.src='musicas/'+id+'.mp3';if(de)a.addEventListener('loadedmetadata',()=>{try{a.currentTime=de}catch(e){}},{once:true});musPlay()}
function musPlay(){const a=MUS.el;if(!a||!MUS.id)return;const p=a.play();if(p&&p.catch)p.then(()=>{MUS.preso=false}).catch(e=>{if(e&&e.name==='NotAllowedError')MUS.preso=true})}// preso: o navegador espera um toque
function musPara(cb){MUS.alvo=0;MUS.troca=cb||null}
function musPula(){musPara(()=>{MUS.id=null;MUS.sil=0;MUS.volta=null})}
let MUS_T=0;
function tickMus(){const agoraMs=performance.now(),dt=Math.min(.3,(agoraMs-MUS_T)/1000);MUS_T=agoraMs;const l=musLugar(),a=musEl();
 // subir e descer o volume devagar; quando chega a zero, faz a troca combinada
 if(MUS.fade!==MUS.alvo){MUS.fade=MUS.alvo>MUS.fade?Math.min(1,MUS.fade+dt/1.2):Math.max(0,MUS.fade-dt/1);if(MUS.fade===0&&MUS.alvo===0){const f=MUS.troca;MUS.troca=null;a.pause();MUS.alvo=1;MUS.fade=1;if(f)f()}}
 musVol();if(!AU.on||SOM.vm<=0||document.hidden){if(!a.paused)a.pause();return}
 if(MUS.id&&a.paused&&!a.ended&&!MUS.preso&&!MUS.troca&&a.readyState>1)musPlay();
 if(l!==MUS.lugar&&!MUS.troca){const de=MUS.lugar;MUS.lugar=l;
  if(l==='mini'&&MUS.id){const v=[MUS.id,a.currentTime,de];musPara(()=>{MUS.id=null;MUS.volta=v;MUS.sil=0})}// mini-jogo: guarda o ponto da música para voltar depois
  else if(de==='mini')musPara(()=>{MUS.id=null;MUS.sil=0;const v=MUS.volta;MUS.volta=null;if(v&&(v[2]===l||MUS_PERTO.has(l)&&MUS_PERTO.has(v[2])))musToca(v[0],v[1])});
  else if(MUS.id&&!(MUS_PERTO.has(l)&&MUS_PERTO.has(de)))musPara(()=>{MUS.id=null;MUS.sil=0});
  else if(!MUS.id)MUS.sil=Math.min(MUS.sil,agoraMs+1500)}
 if(!MUS.id&&!MUS.troca&&agoraMs>=MUS.sil){const id=musEscolhe(l);MUS.antiga=!id&&MUS_LUGAR[l].some(i=>MUS.erro[i]>1);if(id)musToca(id);else MUS.sil=agoraMs+4000}}

/* ===== ligação com o som antigo ===== */
function somVolumes(){if(!AU.master)return;AU.master.gain.value=AU.on?.5*SOM.vs*1.25:0;if(!AU.mus){AU.mus=AU.ctx.createGain();AU.mus.connect(AU.ctx.destination)}AU.mus.gain.value=AU.on?.5*SOM.vm*1.4:0}
{const a0=audioIni;audioIni=function(){const novo=!AU.ctx;a0();if(novo&&AU.ctx)somVolumes();if(SOM.novo&&AU.on&&typeof Audio==='function'){musEl();if(MUS.preso||(!MUS.id&&novo)){if(MUS.id)musPlay();else tickMusica0()}}}}
// o iPhone só libera o som quando o dedo solta a tela (o jogo ouvia só o começo do toque)
for(const ev of ['pointerup','click'])addEventListener(ev,()=>{if(AU.on&&(!AU.ctx||AU.ctx.state!=='running'||MUS.preso))audioIni()},true);
function tickMusica0(){if(SOM.novo&&typeof Audio==='function')tickMus()}
{const t0=tickMusica;tickMusica=function(){if(!SOM.novo||MUS.antiga){if(MUS.el&&!MUS.el.paused)MUS.el.pause();t0();if(!SOM.novo)return;return tickMus()}if(AU.ctx&&AU.ctx.state==='running')tickAmb();tickMus()}}
// a música antiga (sintetizada) sai pelo volume da música, não pelo dos efeitos
{const e0=tocaEvento;tocaEvento=function(...a){const m=AU.master;if(AU.mus)AU.master=AU.mus;try{return e0(...a)}finally{AU.master=m}}}
alternaSom=function(){AU.on=!AU.on;try{localStorage.setItem('viveiro-som',AU.on?'on':'off')}catch(e){}audioIni();somVolumes();if(!AU.on&&MUS.el)MUS.el.pause();marcaSom()};
document.addEventListener('visibilitychange',()=>{if(document.hidden){if(MUS.el)MUS.el.pause();if(AU.ctx&&AU.ctx.state==='running')AU.ctx.suspend()}else if(AU.ctx&&AU.on){AU.ctx.resume();if(SOM.novo&&MUS.id)musPlay()}});
// chuva e trovão gravados
{const i0=ambIni;ambIni=function(){const novo=!AU.amb;i0();if(novo&&typeof SONS_DADOS!=='undefined'&&SOM.novo){const c=AU.ctx,s=c.createBufferSource(),g=c.createGain();s.buffer=somBuf('chuva',0);s.loop=true;g.gain.value=0;s.connect(g);g.connect(AU.amb);s.start();AU.camadas.chuva={fl:AU.camadas.chuva.fl,g}}}}
{const t0=BICHO_SOM.trovao;BICHO_SOM.trovao=t=>{if(!somToca('trovao',{v:.9,vel:.85+Math.random()*.3,dest:AU.amb}))t0(t)}}
// porta ao entrar e sair de casa e do galpão
{const e0=entrarCena;entrarCena=function(n,...r){const de=scene&&scene.nome,v=e0(n,...r);if(G&&de&&de!==n&&['casa','galpaoint','museu'].some(x=>x===n||x===de))somToca('porta',{v:.8});return v}}

/* ===== painel "Música e sons" ===== */
function somCorpo(){const id=MUS.id,vol=(k,t,v)=>`<label class="somv"><b>${t}</b><input type="range" min="0" max="100" step="5" value="${Math.round(v*100)}" data-somv="${k}" aria-label="Volume: ${t}"><span>${Math.round(v*100)}</span></label>`;
 return `<div class="sompn"><div class="row"><button data-som="liga" class="${AU.on?'y':''}">${AU.on?'Som ligado':'Som desligado'}</button><button data-som="pula" ${SOM.novo&&AU.on?'':'disabled'}>Outra música</button></div>
 ${vol('m','Música',SOM.vm)}${vol('s','Sons',SOM.vs)}
 ${SOM.novo?`<p class="sm" id="somAgora">${somAgora()}</p><details class="card"><summary><b>Todas as músicas</b></summary><p class="sm dim">Toque no nome para ouvir. Desmarque as que você não quer no jogo.</p><div class="somls">${Object.entries(MUS_NOME).map(([k,n])=>`<div><input type="checkbox" data-somf="${k}" ${SOM.fora.includes(k)?'':'checked'} aria-label="Tocar ${n} no jogo"><button data-som="toca:${k}" class="${id===k?'y':''}">${n}</button></div>`).join('')}</div></details>`:''}
 <div class="row"><button data-som="novo:1" class="${SOM.novo?'y':''}">Som novo</button><button data-som="novo:0" class="${SOM.novo?'':'y'}">Som antigo</button></div></div>`}
const somAgora=()=>MUS.id?`Tocando: <b>${MUS_NOME[MUS.id]}</b>`:'Um respiro: só os sons do lugar.';
function somMarca(){const p=document.getElementById('somAgora');if(p)p.innerHTML=somAgora();document.querySelectorAll('.somls button').forEach(b=>b.classList.toggle('y',b.dataset.som==='toca:'+MUS.id))}
function somAcao(a){if(a==='liga'){alternaSom();return true}if(a==='pula'){audioIni();musPula();return false}
 if(a.startsWith('toca:')){if(!AU.on)alternaSom();audioIni();const id=a.slice(5);delete MUS.erro[id];MUS.troca=null;MUS.volta=null;MUS.lugar=musLugar();if(SOM.vm<=0)SOM.vm=.5;musToca(id);return false}
 if(a.startsWith('novo:')){SOM.novo=a.slice(5)==='1';AU.fx=null;AU.cur='';AU.silAte=0;MUS.id=null;MUS.sil=0;if(MUS.el)MUS.el.pause();somGuarda();return true}return false}
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-som]');if(!b)return;e.stopPropagation();e.preventDefault();const pn=b.closest('.sompn');if(somAcao(b.dataset.som)){const ab=pn.querySelector('details')&&pn.querySelector('details').open;const d=document.createElement('div');d.innerHTML=somCorpo();pn.replaceWith(d.firstChild);const dt=document.querySelector('.sompn details');if(ab&&dt)dt.open=true}else setTimeout(somMarca,60)},true);
document.addEventListener('input',e=>{const i=e.target;if(i.dataset&&i.dataset.somv){SOM[i.dataset.somv==='m'?'vm':'vs']=+i.value/100;i.nextElementSibling.textContent=i.value;somVolumes();musVol();somGuarda()}});
document.addEventListener('change',e=>{const i=e.target;if(i.dataset&&i.dataset.somv==='s')somToca('coleta');if(i.dataset&&i.dataset.somf){const k=i.dataset.somf;SOM.fora=SOM.fora.filter(x=>x!==k);if(!i.checked){SOM.fora.push(k);if(MUS.id===k)musPula()}somGuarda()}});
setInterval(()=>{if(document.getElementById('somAgora'))somMarca()},1000);
function abrirSom(){sheet('Música e sons',somCorpo())}
{const j0=GT.jogo;GT.jogo=()=>`<h3>Música e sons</h3>${somCorpo()}`+j0()}
// no Menu, o botão de som abre o painel
{const m0=abrirMenu;abrirMenu=function(){m0();const b=document.querySelector('#sheet [data-fn="menu"][data-k="som"] span');if(!b)return;b.textContent='Música e sons';const f0=SHEETFN.menu;SHEETFN.menu=ds=>ds.k==='som'?(fecharSheet(),abrirSom()):f0(ds)}}
// na tela inicial também dá para mexer no som
{const t0=telaInicio;telaInicio=function(){t0();const r=document.querySelector('.telatit .menu2');if(!r)return;const b=document.createElement('button');b.id='mSom';b.textContent='Som';b.onclick=e=>{e.stopPropagation();painel('Música e sons',somCorpo(),null,telaInicio)};r.appendChild(b)}}
{const st=document.createElement('style');st.textContent=`.sompn{display:flex;flex-direction:column;gap:8px}.somv{display:grid;grid-template-columns:64px 1fr 34px;align-items:center;gap:8px;min-height:36px}.somv input{width:100%;min-width:0;accent-color:#3E8A44;height:28px}.somv span{text-align:right;font-family:var(--px)}
 .somls{display:grid;grid-template-columns:repeat(auto-fill,minmax(200px,1fr));gap:6px;margin-top:6px}.somls div{display:flex;align-items:center;gap:6px}.somls input{width:22px;height:22px;flex:none;accent-color:#3E8A44}.somls button{flex:1;text-align:left;min-width:0}`;document.head.appendChild(st)}
