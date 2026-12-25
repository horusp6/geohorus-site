"use strict";
/* ---------- closes das fichas (1.8.7) ----------
   Os círculos de detalhe das fichas "Olhar com detalhe" (folha, flor, fruto, semente, casca; partes dos bichos, insetos e peixes;
   flor de perto / raiz das flores; lâminas / micélio dos fungos) deixam de ser recortes do sprite ou desenho por código e passam a ser
   imagens próprias geradas por IA (prompts-gemini-detalhes.md → integrar-detalhes.py → imagens/atlas/detalhes-<cat>.png, 96×96 por close).
   Layout novo do painel direito: grade de painéis quadrados com legenda numerada (o número é o da lista embaixo do quadro), sem as
   linhas apontadoras antigas (etiqueta fica muda enquanto a ficha nova está aberta). As folhas são carregadas só quando a primeira ficha
   da categoria abre. Sem close para a espécie, vale a ficha antiga. */
const DET={mudo:false,carregando:{}};
function detCarrega(cat){if(DET.carregando[cat])return;DET.carregando[cat]=1;SPRITES[cat]=SPRITES[cat]||{};carregarAtlas(cat,(k,cv)=>{const i=k.lastIndexOf('-'),id=k.slice(0,i),v=k.slice(i+1);(SPRITES[cat][id]=SPRITES[cat][id]||{})[v]=cv})}
const detTem=(cat,id)=>!!(typeof MANIFESTO!=='undefined'&&MANIFESTO[cat]&&MANIFESTO[cat][id]);
const detIm=(cat,id,q)=>{const S=SPRITES[cat]&&SPRITES[cat][id];const im=S&&S[q];return spriteOk(im)?im:null};
// um painel: moldura, close (ou "..." enquanto carrega) e legenda
function detPainel(c,x,y,im,legenda,fundo){R(c,'#2A1A0C',x-3,y-3,102,102);R(c,fundo||'#F4EFD6',x-1,y-1,98,98);
 if(im){c.imageSmoothingEnabled=false;c.drawImage(im,x,y)}else{c.fillStyle='#A89A80';c.font='16px Silkscreen, monospace';c.textAlign='center';c.fillText('...',x+48,y+56)}
 c.fillStyle='#2A1A0C';c.textAlign='center';let f=16;c.font=f+'px Silkscreen, monospace';while(f>9&&c.measureText(legenda).width>122){f--;c.font=f+'px Silkscreen, monospace'}c.fillText(legenda,x+48,y+116)}// legenda comprida encolhe até caber no painel
// painel direito (x 380..640 do canvas 640×400) com até 6 células em 2 colunas
function detGrade(c,cat,id,celulas,extra){R(c,'#E8D8B0',380,0,260,400);R(c,'#2A1A0C',380,0,3,400);
 const cols=celulas.length<=2?1:2,xs=cols===1?[472]:[394,522],n=celulas.length,rows=Math.ceil(n/cols),y0=rows>=3?8:rows===2?40:120;
 celulas.forEach(([q,leg,fundo],i)=>{const x=xs[i%cols],y=y0+Math.floor(i/cols)*128;detPainel(c,x,y,q?detIm(cat,id,q):null,leg,fundo)});
 if(extra)extra(xs,y0)}
{const e0=etiqueta;etiqueta=function(...a){if(DET.mudo)return;return e0(...a)}}
// embrulha a abertura da ficha: desenha a ficha antiga (em 2× quando ela ainda é 1×), sem etiquetas, e pinta a grade por cima
function detEmbrulha(fn,args,cat,id,celulas,extra,escala2){const fp0=abrirFP;abrirFP=function(tit,draw,acoes,click){
  const r=fp0(tit,(c,t,st)=>{DET.mudo=true;try{if(escala2){c.save();c.scale(2,2);draw(c,t,st);c.restore()}else draw(c,t,st)}finally{DET.mudo=false}detGrade(c,cat,id,celulas,extra&&(x=>extra(c,t,x)))},acoes,
   (x,y,st)=>{click&&click(x,y,st)});
  const cv=document.getElementById('fpc');if(cv&&(cv.width!==640)){cv.width=640;cv.height=400;cv.getContext('2d').imageSmoothingEnabled=false}return r};
 try{return fn(...args)}finally{abrirFP=fp0}}

/* árvores: 2 folha, 3 flor, 4 fruto, 5 semente, 6 casca + 1 porte (sprite pequeno) */
{const fs0=fichaSp;fichaSp=function(sp){if(!detTem('detalhes-arvores',sp))return fs0(sp);detCarrega('detalhes-arvores');
 const S=SPRITES.arvores&&SPRITES.arvores[sp];
 return detEmbrulha(fs0,[sp],'detalhes-arvores',sp,[['a','2 folha','#E0EAD0'],['b','3 flor','#F8F0E0'],['c','4 fruto','#E8E0C8'],['d','5 semente','#E8E0C8'],['e','6 casca','#D8C8A8'],[null,'1 porte','#CFE3EE']],
  (c,t,xs)=>{const im=S&&spriteOk(S.folhas)?S.folhas:null;const x=xs[1],y=8+2*128;if(im){c.imageSmoothingEnabled=false;c.drawImage(im,x+12,y+6,72,84)}},
  // a ficha de árvore já é desenhada em 2× pelo sprites.js (canvas 640×400); se não há sprite grande, ela ainda é 1×
  !(typeof MANIFESTO!=='undefined'&&MANIFESTO.grandes&&MANIFESTO.grandes[sp]))}}

/* bichos, pets, insetos e peixes: as partes da ficha (2 a 4) */
{const fb0=fichaBicho;fichaBicho=function(k,tipo){const cat=(BICHOS[k]||PETS.includes(k)||FICHA_BICHO[k])&&detTem('detalhes-bichos',k)?'detalhes-bichos':(typeof INSETOS!=='undefined'&&INSETOS[k]&&detTem('detalhes-insetos',k))?'detalhes-insetos':(typeof PEIXES!=='undefined'&&PEIXES[k]&&detTem('detalhes-peixes',k))?'detalhes-peixes':null;
 if(!cat)return fb0(k,tipo);detCarrega(cat);const Fb=FICHA_BICHO[k]||(typeof INSETOS!=='undefined'&&INSETOS[k])||(typeof PEIXES!=='undefined'&&PEIXES[k])||{partes:[]};
 const partes=(Fb.partes||[]).slice(0,4),qs=MANIFESTO[cat][k];const cel=partes.map((p,i)=>[qs[i]||null,`${i+1} ${String(p[0]).toLowerCase()}`,'#F4EFD6']);
 return detEmbrulha(fb0,[k,tipo],cat,k,cel,null,true)}}

/* flores (flor de perto, raiz e touceira) e fungos (lâminas ou poros, micélio) */
{const ff0=fichaFlor;fichaFlor=function(k){if(!detTem('detalhes-flores',k))return ff0(k);detCarrega('detalhes-flores');return detEmbrulha(ff0,[k],'detalhes-flores',k,[['a','2 flor de perto','#F8F0E0'],['b','3 raiz e touceira','#D8C8A8']],null,true)}}
{const fg0=fichaFungo;fichaFungo=function(k){if(!detTem('detalhes-fungos',k))return fg0(k);detCarrega('detalhes-fungos');const Fg=FUNGOS[k]||{};return detEmbrulha(fg0,[k],'detalhes-fungos',k,[['a','2 '+(Fg.forma==='chapeu'?'lâminas':'poros e esporos'),'#F8F0E0'],['b','3 micélio','#D8C8A8']],null,true)}}
