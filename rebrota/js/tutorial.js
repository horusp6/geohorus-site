"use strict";
/* ---------- tutorial ---------- */
/* Tela de boas-vindas + 5 passos guiados pela seta amarela (lista QUESTS em js/jogo.js).
   Dá para pular aqui, a qualquer momento pelo botão no topo da tela, e rever pela Gestão. */
const BOAS_VINDAS='Você herdou um viveiro de mudas de árvores nativas do Brasil. Colete sementes na mata, cuide delas até virarem mudas e venda para os clientes.';
function desenhaSlide(c,k,t){
 c.imageSmoothingEnabled=false;R(c,'#62B24B',0,0,96,56);for(let i=0;i<20;i++)R(c,'#4E9A3C',(i*29)%96,(i*17)%56,2,3);
 const pl=(x,y)=>{R(c,'#4A3626',x-4,y-5,3,4);R(c,'#4A3626',x+1,y-5,3,4);R(c,'#5A4636',x-4,y-8,8,4);R(c,'#3A78C2',x-5,y-14,10,7);R(c,'#F0C090',x-4,y-20,8,6);R(c,'#222',x-2,y-17,1,1);R(c,'#222',x+1,y-17,1,1);R(c,'#E0C060',x-6,y-21,12,2);R(c,'#D0A840',x-4,y-24,8,3)};
 const tray=(x,y,st)=>{R(c,'#2A2A2A',x,y,30,8);for(let i=0;i<5;i++)drawPlant(c,x+4+i*6,y+5,st,'aroeira',0)};
 if(k==='ola'){drawTree(c,{sp:'ipe',x:.2,y:1,id:'_'},0);drawTree(c,{sp:'araucaria',x:3.8,y:1,id:'_'},0);pl(48,50)}
 if(k==='andar'){pl(48,44);const d=Math.floor(t*3)%4;const v=[[1,0],[0,1],[-1,0],[0,-1]][d];R(c,'#F2C230',48+v[0]*16-2,30+v[1]*12-2,4,4)}
 if(k==='ciclo'){const st=[0,1,3,5,7];st.forEach((s,i)=>{R(c,'#2A2A2A',4+i*18,30,14,8);drawPlant(c,11+i*18,35,s,'angico',0)});R(c,'#F2C230',4+(Math.floor(t*2)%5)*18,42,14,2)}
 if(k==='agua'){tray(14,32,5);if(Math.floor(t*3)%2===0){R(c,'#4FA3E0',27,18,4,5);R(c,'#4FA3E0',28,16,2,2)}pl(66,48);R(c,'#4F8FD0',71,36,5,4)}
 if(k==='info'){drawTree(c,{sp:'jucara',x:1.6,y:1,id:'_'},0);const bx=44,by=4;R(c,'#1d4e78',bx-1,by-1,11,11);R(c,'#4FA3E0',bx,by,9,9);R(c,'#F4EFD6',bx+3,by+2,3,1);R(c,'#F4EFD6',bx+5,by+3,1,2);R(c,'#F4EFD6',bx+4,by+5,1,1);R(c,'#F4EFD6',bx+4,by+7,1,1)}
 if(k==='dormir'){R(c,'#B5452F',22,8,52,14);R(c,'#E8D2A0',24,22,48,22);R(c,'#7A4A2A',44,30,9,14);R(c,'#0D1A12',0,0,96,6);for(let i=0;i<3;i++)R(c,'#F4EFD6',70+i*6,4+((Math.floor(t*2)+i)%3)*2,3,2)}
}
let slideRaf=0;
// rever=true quando aberto pela Gestão (o jogo já está em andamento).
function intro(rever){
 paused=true;cancelAnimationFrame(slideRaf);const s=document.getElementById('sheet');s.hidden=false;
 const toque=matchMedia('(pointer:coarse)').matches;
 s.innerHTML=`<div class="box"><div class="bb slide"><canvas id="slc" width="96" height="56"></canvas><h2 style="margin:0">Bem-vindo${G&&G.nome?', '+esc(G.nome):''}!</h2><p>${BOAS_VINDAS}</p>
 <p class="sm">${toque?'Ande com o círculo à esquerda e use o botão amarelo <b>A</b> para agir.':'Ande com as setas ou WASD e aperte <b>Espaço</b> para agir.'} Os balões azuis <b>?</b> explicam cada planta e cada lugar.</p>
 <p class="sm">O dia vai das 6h à meia-noite. Tarefas gastam energia: coma (mochila) para recuperar e durma antes da meia-noite.</p>
 <ol class="passos">${QUESTS.map(([,t])=>`<li>${textoObjetivo(t).replace(/ \(.*\)$/,'')}</li>`).join('')}</ol>
 <div class="row" style="justify-content:center"><button class="y big" data-s="ok">${rever?'Refazer o tutorial':'Começar o tutorial'}</button><button data-s="skip">${rever?'Fechar':'Pular tutorial'}</button></div></div></div>`;
 const c=document.getElementById('slc').getContext('2d');const anim=now=>{if(!document.getElementById('slc'))return;desenhaSlide(c,'ola',now/1000);slideRaf=requestAnimationFrame(anim)};slideRaf=requestAnimationFrame(anim);
 s.onclick=e=>{const b=e.target.closest('button');if(!b)return;const a=b.dataset.s;cancelAnimationFrame(slideRaf);
  if(a==='ok'){if(rever)QUESTS.forEach(([k])=>delete G.q[k]);G.tut='on';fecharSheet();toast('Siga a seta amarela.');return}
  if(a==='skip'){fecharSheet();if(!rever)pularTutorial()}};
}
function pularTutorial(){G.tut='off';QUESTS.forEach(([k])=>G.q[k]=1);hud();toast('Tutorial pulado. O botão ? e a Gestão explicam tudo.')}
function questAlvo(){
 const q=QUESTS.find(([k])=>!G.q[k]);if(!q)return null;const k=q[0],sc=scene,ob=f=>sc.objs.find(f),c=o=>o&&{x:o.x+o.w/2,y:o.y};
 const gate=sc.nome==='mata'?{x:.6,y:13.2}:{x:31.2,y:6.2};
 if(sc.nome==='casa'){if(k==='dormiu')return c(ob(o=>o.m==='cama'));return {x:6,y:8.6}}
 if(k==='coletou'){if(sc.nome==='viveiro')return gate;const tr=ob(o=>o.k==='arvore'&&temFruto(o.sp)&&!G.coletados[o.id]);return c(tr)}
 if(sc.nome==='mata')return gate;
 if(k==='encheu')return c(ob(o=>o.k==='torneira'));
 if(k==='regou'){const o=ob(o=>o.k==='slot'&&G.slots[o.a][o.i].lote!=null&&G.slots[o.a][o.i].agua<60)||ob(o=>o.k==='slot'&&o.a==='bancada'&&o.i===0);return G.regador>0||G.equipe.rega?c(o):c(ob(o=>o.k==='torneira'))}
 if(k==='vendeu')return c(ob(o=>o.k==='exped'));
 if(k==='tratou'||k==='benef')return c(ob(o=>o.k==='galpao'));
 if(k==='semeou')return c(ob(o=>o.k==='slot'&&o.a==='bancada'&&G.slots[o.a][o.i].on&&G.slots[o.a][o.i].lote==null)||ob(o=>o.k==='slot'&&o.a!=='sol'&&G.slots[o.a][o.i].on&&G.slots[o.a][o.i].lote==null));
 if(k==='dormiu')return c(ob(o=>o.k==='casa'));
 return null;
}

