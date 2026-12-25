"use strict";
/* ---------- sprites em PNG de construções, objetos de cenário, móveis, culturas e enfeites (1.8.5) ----------
   Listados em imagens/manifesto.js (predios, moveis, culturas, enfeites) e carregados das folhas imagens/atlas/<cat>.png.
   Todos os quadros têm o pé no centro de baixo (âncora "base"): o jogo encosta a base do sprite na base da área que o objeto ocupa.
   Sem o PNG (ou enquanto a folha carrega), vale o desenho por código, como antes.
   IMPORTANTE (file://): um canvas que recebe pixels de uma imagem local fica "contaminado" e getImageData passa a falhar
   (SecurityError). Os caches do jogo (outlined, com contorno e relevo) leem pixels; por isso outlined é embrulhada aqui: se a leitura
   falhar, devolve o canvas desenhado sem contorno (os sprites já têm o seu). As funções que usam cache no mapa (drawSpot, drawAgro,
   DESENHO_OBJ.cult) também são embrulhadas para desenhar o sprite direto, sem passar pelo cache.
   Gerados por ferramentas/pacote-arte/gemini-gerar.js a partir de prompts-gemini-predios|moveis|culturas|enfeites.md e recortados por
   integrar-sprites.py <categoria> pasta. Pessoas (jogador e moradores) e a casa continuam por código, porque são personalizáveis. */
for(const cat of ['predios','moveis','culturas','enfeites']){SPRITES[cat]={};carregarAtlas(cat,(k,cv)=>{const i=k.lastIndexOf('-'),id=k.slice(0,i),v=k.slice(i+1);(SPRITES[cat][id]=SPRITES[cat][id]||{})[v]=cv})}
const spr3=(cat,id,v='a')=>{if(!id)return null;const S=SPRITES[cat]&&SPRITES[cat][id];const im=S&&S[v];return spriteOk(im)?im:null};
// outlined/relevo leem pixels: com sprite de imagem local (file://) isso falha; nesse caso devolve o desenho sem contorno
{const o0=outlined;outlined=function(w,h,fn,col){try{return o0(w,h,fn,col)}catch(e){const cv2=document.createElement('canvas');cv2.width=w;cv2.height=h;const c=cv2.getContext('2d');c.imageSmoothingEnabled=false;fn(c);return cv2}}}
// quando uma folha chega depois do fundo pronto, refaz o fundo (os prédios do viveiro ficam no fundo pré-desenhado)
for(const cat of ['predios','moveis','culturas','enfeites'])if(ATLAS_IMG[cat])ATLAS_IMG[cat].addEventListener('load',()=>{if(typeof buildBg==='function'&&typeof scene!=='undefined'&&scene)setTimeout(buildBg,0)});
// desenha o quadro com o centro de baixo em (bx,by)
function drawBase3(c,im,bx,by){c.drawImage(im,Math.round(bx-im.width/2),Math.round(by-im.height))}

/* ===== construções e objetos de cenário (DESENHO_OBJ) ===== */
const PRED3={
 predio:o=>o.tipo==='casinha'?'casinha'+((o.v||0)%5):o.tipo,
 agropec:()=>'agropec',maloca:o=>'maloca'+((o.v||0)%3),chafariz:()=>'chafarizpraca',banco:()=>'bancopraca',poste:()=>'poste',canoa:()=>'canoa',
 galinheiro:()=>'galinheiro',galinheirono:()=>'galinheirono',bancadanpc:()=>'bancadanpc',caixavendas:()=>'caixavendas',
 portao:()=>typeof portaoAberto==='function'&&portaoAberto()?'portao_aberto':'portao_fechado',
 colmeianat:o=>o.isca?null:'colmeianat',sauveiro:()=>'sauveiro',formig:()=>'sauveiro',
 camarafria:()=>'camarafria',prateleira:()=>'prateleira',sacaria:()=>'sacaria',
 sist:o=>'sist_'+o.m,eqgalpao:o=>'eq_'+o.e};
for(const k in PRED3){const d0=DESENHO_OBJ[k];if(!d0)continue;DESENHO_OBJ[k]=(c,o,t)=>{const im=spr3('predios',PRED3[k](o));if(!im)return d0(c,o,t);
 const X=o.x*TS,Y=o.y*TS,W=o.w*TS,Hh=o.h*TS;if(o.h>1||W>=32)R(c,'rgba(0,0,0,.18)',X+1,Y+Hh-1,W-2,3);drawBase3(c,im,X+W/2,Y+Hh)}}
// ponto de ônibus
{const dp0=drawPonto;drawPonto=function(c,o){const im=spr3('predios','ponto');if(!im)return dp0(c,o);drawBase3(c,im,o.x*TS+8,o.y*TS+16)}}
// galpão, expedição, caixa d'água e torneira do viveiro (a casa continua por código: tem reformas e cores)
{const db0=drawBuilding;const COM_SPRITE={galpao:1,exped:1,caixa:1,torneira:1};drawBuilding=function(c,o){if(!COM_SPRITE[o.k])return db0(c,o);
 if(o.k==='galpao'&&G&&G.pinta&&G.pinta.galpao&&G.pinta.galpao!=='vermelho')return db0(c,o);// galpão pintado de outra cor: desenho antigo
 const im=spr3('predios',o.k);if(!im)return db0(c,o);const X=o.x*TS,Y=o.y*TS,W=o.w*TS,Hh=o.h*TS;if(o.h>1)R(c,'rgba(0,0,0,.18)',X+1,Y+Hh-1,W-2,3);drawBase3(c,im,X+W/2,Y+Hh)}}

/* ===== móveis da casa ===== */
{const dm0=drawMovel;drawMovel=function(c,o,t){const m=o.m==='cama'&&typeof tem==='function'&&tem('camacasal')?'cama2':o.m;let im=spr3('moveis',m);if(!im)return dm0(c,o,t);
 const ci=G&&G.movCor&&G.movCor[o.m],cor=ci&&typeof CORES_MOVEL!=='undefined'&&CORES_MOVEL[ci]&&CORES_MOVEL[ci][2];
 if(cor&&typeof SEM_COR!=='undefined'&&!SEM_COR.includes(o.m)){const k='S3|'+m+'|'+ci;let t2=OUT.get(k);if(!t2){t2=document.createElement('canvas');t2.width=im.width;t2.height=im.height;t2.getContext('2d').drawImage(im,0,0);tinge(t2,cor);OUT.set(k,t2)}im=t2}
 const X=o.x*TS,Y=o.y*TS;drawBase3(c,im,X+o.w*TS/2,Y+o.h*TS)}}

/* ===== culturas da agrofloresta (4 fases a-d) ===== */
const sprCult=(k,st)=>k&&k!=='nat'&&k!=='adverde'?spr3('culturas',k,'abcd'[Math.max(0,Math.min(3,st|0))]):null;
{const dc0=drawCultRaw;drawCultRaw=function(c,cx,gy,k,st,sp){const im=sprCult(k,st);if(!im)return dc0(c,cx,gy,k,st,sp);drawBase3(c,im,cx,gy+1)}}
// canteiros da agrofloresta (o original usa cache com outlined)
{const da0=drawAgro;drawAgro=function(c,o,t){const p=G&&G.agro&&G.agro.p[o.i];const st=p?(p.prog>=1?3:Math.min(2,Math.floor(p.prog*3))):0;const im=p&&sprCult(p.c,st);if(!im)return da0(c,o,t);
 const X=o.x*TS,Y=o.y*TS;drawBase3(c,im,X+8,Y+16);if(st===3&&Math.floor(t*2+o.i)%4===0){R(c,'#FFF4B0',X+12,Y-6,3,3);R(c,'#F2C230',X+13,Y-7,1,5);R(c,'#F2C230',X+11,Y-5,5,1)}}}
// fileiras do sítio do Seu Nô
if(DESENHO_OBJ.cult){const dc0=DESENHO_OBJ.cult;DESENHO_OBJ.cult=(c,o,t)=>{const im=sprCult(o.c,o.st);if(!im)return dc0(c,o,t);const X=o.x*TS,Y=o.y*TS;drawBase3(c,im,X+8,Y+16+Math.round(Math.sin(t*1.5+o.x)*(typeof forcaVento==='function'?forcaVento():1)*.6))}}

/* ===== enfeites do viveiro (decorações compráveis) ===== */
{const dd0=drawDecoViv;drawDecoViv=function(c,id,X,Y){const im=spr3('enfeites',id);if(!im)return dd0(c,id,X,Y);drawBase3(c,im,X+8,Y+16)}}
// os spots usam cache com outlined: desenha o sprite direto e mantém a animação por cima (água, luz, abelhas)
{const ds0=drawSpot;drawSpot=function(c,o,t){const id=G&&G.spot&&G.spot[o.i];const im=id&&spr3('enfeites',id);if(!im)return ds0(c,o,t);const X=o.x*TS,Y=o.y*TS;drawBase3(c,im,X+8,Y+16);if(typeof decoAnim==='function')decoAnim(c,id,X,Y,t)}}
