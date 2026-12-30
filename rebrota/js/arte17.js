"use strict";
/* ---------- arte no mesmo estilo em todo lugar (1.17) ----------
   Pedido do Paulo (27/12/2026): móveis, plantas e bichos que destoavam. As imagens vêm de folhas-grade.py e folhas-tiras.py.
   1. Perigos do caminho (espinho, urtiga, xique-xique, formigueiro, jararaca) passam a ter imagem.
   2. Enfeites que ainda eram desenhados por código usam a imagem, onde quer que o desenho antigo tenha sido registrado.
   3. A borda do mapa não sorteia árvore de mangue fora do mangue. */
SPRITES.perigos={};carregarAtlas('perigos',(k,cv)=>{const i=k.lastIndexOf('-');(SPRITES.perigos[k.slice(0,i)]={a:cv})});
const PERIGO17={cacto:'xique'};
{const d0=drawPerigos;drawPerigos=function(c,t){const sc=scene;if(!sc||!sc.perigo||!sc.perigo.length)return d0(c,t);const im=p=>spr3('perigos',PERIGO17[p.tipo]||p.tipo),l=sc.perigo,com=l.filter(im);if(!com.length)return d0(c,t);
  for(const p of com){const s=im(p),X=p.x*TS+8,Y=p.y*TS+15,b=p.tipo==='jararaca'?Math.round(Math.sin(t*2+p.x)*1)/2:0;c.drawImage(s,Math.round(X-s.width/2)+b,Math.round(Y-s.height));
   if(p.tipo==='lavape')for(let k=0;k<4;k++)R(c,'#C8301A',X-7+((t*9+k*7+p.x)%14),Y-3+(k%3),1,1)}
  sc.perigo=l.filter(p=>!im(p));try{return d0(c,t)}finally{sc.perigo=l}}}
// ficha antiga da jararaca e do formigueiro também usam a imagem nova
{const d0=drawPerigoExtra;drawPerigoExtra=function(c,p,X,Y,t){const s=spr3('perigos',PERIGO17[p.tipo]||p.tipo);if(!s)return d0(c,p,X,Y,t);c.drawImage(s,X+8-s.width/2,Y+15-s.height)}}
{const d0=drawDecoViv;drawDecoViv=function(c,id,X,Y){const im=spr3('enfeites',id);if(!im)return d0(c,id,X,Y);drawBase3(c,im,X+8,Y+16)}}
if(ATLAS_IMG.enfeites)ATLAS_IMG.enfeites.addEventListener('load',()=>{for(const k of [...OUT.keys()])if(/^(DV|D\||deco)/.test(k))OUT.delete(k)});
{const s0=spDecoGrande;spDecoGrande=function(o){let s=s0(o);if(s&&s.startsWith('mangue')&&scene.nome!=='mangue'){scene._spDeco=scene._spDeco.filter(k=>!k.startsWith('mangue'));s=s0(o)}return s}}
// 4. Borda dos campos (restinga, cerrado, caatinga, pantanal, pampa): saem as arvorezinhas antigas desenhadas no chão e entra o chão da
//    cena com moitas, cactos e cupins em pixel fino entre as árvores.
const BORDA17={restinga:['moita','bromelia','moita','cacto'],cerrado:['arbusto','moita','cupim','capimdourado'],caatinga:['macambira','cacto','arbusto','macambira'],pantanal:['moita','arbusto','moita','taboa'],pampa:['arbusto','moita','moita','arbusto']};
const borda17=()=>{const e=scene&&typeof ESTILO_BORDA!=='undefined'?ESTILO_BORDA[scene.nome]:null;return e&&!/primaria|amazonia|vereda/.test(e)?e:null};
function chaoPerto17(sc,x,y){const {W,H}=sc;for(let d=1;d<5;d++)for(const [a,b] of [[0,d],[0,-d],[d,0],[-d,0],[d,d],[-d,-d],[d,-d],[-d,d]]){const X=x+a,Y=y+b;if(X<0||Y<0||X>=W||Y>=H)continue;const ch=sc.t[Y*W+X];if(PRIO_CHAO[ch]>1&&CHAO_NOVO[ch]&&!'pPrR'.includes(ch))return ch}return PXF.base}
{const dt0=drawTile;drawTile=function(c,ch,x,y){if(ch==='T'&&PXF.dentro&&borda17()&&pxfDesenhaTile(c,chaoPerto17(scene,x,y),x,y))return;return dt0(c,ch,x,y)}}
const MOITA17={};
OBJ_DIN.push(()=>{const e=PXF.on&&borda17(),sc=scene;if(!e||!PXF.base)return[];const L=MOITA17[sc.nome];if(L&&L.t===sc.t)return L.l;const D=BORDA17[e]||BORDA17.pampa,l=[];
 for(let y=0;y<sc.H;y++)for(let x=0;x<sc.W;x++){if(sc.t[y*sc.W+x]!=='T')continue;const h=H2(x*3+1,y*5+2);if(h%100<30||(H(x+7,y+3)>>>7)%4===0)continue;l.push({k:'moitaborda',tipo:D[h%D.length],x,y,w:1,h:1,v:h%4,solid:false})}
 MOITA17[sc.nome]={t:sc.t,l};return l});
DESENHO_OBJ.moitaborda=(c,o,t)=>{const X=o.x*TS,Y=o.y*TS;if(X+40<camX||X-24>camX+VW||Y+24<camY||Y-40>camY+VH)return;drawDeco(c,o,t)};
// 5. Viveiro das comunidades e obra em andamento: eram retângulos lisos no meio do cenário. As peças vêm de tileset/avulsos.py.
{const d0=DESENHO_OBJ.obraand;DESENHO_OBJ.obraand=(c,o,t)=>{if(!pxfObj(c,'avulsos','cavalete',o.x*TS+8,o.y*TS+16))d0(c,o,t)}}
{const d0=DESENHO_OBJ.comviv;DESENHO_OBJ.comviv=(c,o,t)=>{const C=G.com[o.c],cx=(o.x+o.w/2)*TS,by=(o.y+o.h)*TS;
 if(!pxfPeca('avulsos','cavalete')||!pxfPeca('avulsos','vivcom'))return d0(c,o,t);
 if(C.fase===2)return void DESENHO_OBJ.obraand(c,{x:o.x+1.5,y:o.y+.5},t);
 if(C.fase<2)return void pxfObj(c,'placas','leitura_1',cx,by-6);// projeto: só a plaquinha
 const m=C.melh;if(m.sementes)pxfObj(c,'avulsos','casasementes',o.x*TS-14,by-10);if(m.agua)pxfObj(c,'avulsos','tanquecom',(o.x+o.w)*TS+13,by-18);
 pxfObj(c,'avulsos',m.sombra?'vivcomtela':'vivcom',cx,by)}}
