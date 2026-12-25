"use strict";
/* ---------- 1.8.6: placas de cena refeitas e arrumação dos cenários ----------
   1) Placas (sc.labels) deixam de ser tabuletas flutuantes desenhadas em buildBg: aqui o fundo é feito sem elas e depois
      desenhaPlacas() pinta cada uma como PLACA DE MADEIRA COM POSTE (setas em pixel para ◄ ► ▲ ▼) ou, para nomes de áreas
      dentro de uma área de trabalho (sementeira, casa de sombra…), como TEXTO PINTADO NO CHÃO (sem tabuleta, não tapa nada).
      A posição [t,x,y] continua a mesma convenção: y é a base da tabuleta (ou a linha do texto pintado).
   2) Posições novas no viveiro, na vila e na agrofloresta: placas de prédio ficam na frente do prédio (na grama, antes do caminho),
      não em cima do telhado; nomes de áreas do viveiro viram texto no chão, no pé de cada área.
   3) As etiquetas "?" (informação) foram refeitas em jogo.js: pequenas, ao pé da árvore / na porta, só quando perto. */
const PLACA_CHAO=new Set(['SEMENTEIRA','CASA DE SOMBRA','PLENO SOL','SOMBRA 2','MUDAS GRANDES','SEMENTEIRA 2','SOMBRA NOVA','PLENO SOL 2','VASOS 2','ÁRVORES 2','QUINTAL (reservado)','CAFÉ SOMBREADO','BANANA E MANDIOCA','ROÇA DE MANDIOCA']);
const SETAS={'◄':[[2,0],[1,1],[0,2],[1,3],[2,4],[2,2],[3,2],[4,2]],'►':[[2,0],[3,1],[4,2],[3,3],[2,4],[0,2],[1,2],[2,2]],'▲':[[2,0],[1,1],[3,1],[0,2],[4,2],[2,1],[2,2],[2,3],[2,4]],'▼':[[2,4],[1,3],[3,3],[0,2],[4,2],[2,0],[2,1],[2,2],[2,3]]};
function setaPx(c,k,x,y,cor){const base=SETAS[k];if(!base)return;for(const [dx,dy] of base)R(c,cor,x+dx,y+dy,1,1)}
function desenhaPlacas(c,sc){const labels=sc.labels||[];c.font='8px Silkscreen, monospace';c.textAlign='left';
 for(const [t0,x,y] of labels){let t=t0,seta=null;const m=t.match(/^([◄►▲▼])\s*(.*)$/)||t.match(/^(.*?)\s*([◄►▲▼])$/);
  if(m){if(SETAS[m[1]]){seta={k:m[1],antes:true};t=m[2]}else{seta={k:m[2],antes:false};t=m[1]}}
  const tw=Math.ceil(c.measureText(t).width);
  if(PLACA_CHAO.has(t0)){// texto pintado no chão
   const tx=Math.round(x*TS-tw/2),ty=Math.round(y*TS);c.fillStyle='rgba(255,244,214,.28)';c.fillText(t,tx,ty+1);c.fillStyle='rgba(42,26,12,.62)';c.fillText(t,tx,ty);continue}
  const sw=seta?7:0,w=tw+sw+10,h=11,bx=Math.round(x*TS-w/2),by=Math.round(y*TS)-9;
  // sombra no chão e poste
  R(c,'rgba(0,0,0,.18)',bx+w/2-5|0,by+h+5,10,2);R(c,'#3A2412',bx+w/2-2|0,by+h,4,6);R(c,'#5A3414',bx+w/2-1|0,by+h,2,6);R(c,'#8A5A2A',bx+w/2-1|0,by+h,1,6);
  // tabuleta
  R(c,'#3A2412',bx-1,by-1,w+2,h+2);R(c,'#C8884A',bx,by,w,h);R(c,'#E0A868',bx,by,w,1);R(c,'#E0A868',bx,by,1,h);R(c,'#8A5228',bx,by+h-1,w,1);R(c,'#8A5228',bx+w-1,by,1,h);
  R(c,'#4A2A10',bx+1,by+1,1,1);R(c,'#4A2A10',bx+w-2,by+1,1,1);R(c,'#4A2A10',bx+1,by+h-2,1,1);R(c,'#4A2A10',bx+w-2,by+h-2,1,1);
  let tx=bx+5;if(seta&&seta.antes){setaPx(c,seta.k,tx,by+3,'#4A2A10');setaPx(c,seta.k,tx,by+2,'#FFF4D6');tx+=sw}
  c.fillStyle='#4A2A10';c.fillText(t,tx+1,by+9);c.fillStyle='#FFF4D6';c.fillText(t,tx,by+8);
  if(seta&&!seta.antes){const sx=tx+tw+2;setaPx(c,seta.k,sx,by+3,'#4A2A10');setaPx(c,seta.k,sx,by+2,'#FFF4D6')}}
 c.textAlign='center'}
{const bb0=buildBg;buildBg=function(){const sc=scene;if(!sc)return bb0();const l=sc.labels;sc.labels=[];try{bb0()}finally{sc.labels=l}
 if(bgCanvas&&l&&l.length&&!(typeof telaLimpa==='function'&&telaLimpa()))desenhaPlacas(bgCanvas.getContext('2d'),sc)}}

/* ===== posições novas ===== */
function arrumaPlacas(){const V=SCN.viveiro;if(V){const W=V.W;for(let x=1;x<=7;x++)if(V.t[9*W+x]==='g')V.t[9*W+x]='p';// trilha de terra até a saída da agrofloresta (1.8.6)
 V.labels=[['GALPÃO',13.5,5.9],['EXPEDIÇÃO',22.5,5.9],['ÔNIBUS',36.3,5.9],['▲ VILA',17.9,1.5],['MATA ►',W-2.6,5.7],['◄ AGROFLORESTA',3.6,8.0],
  ['SEMENTEIRA',4,20.9],['CASA DE SOMBRA',16,20.7],['PLENO SOL',27,20.7],['SOMBRA 2',36,20.7],['MUDAS GRANDES',43.6,20.7]]}
 const VL=SCN.vila;if(VL){const H=VL.H;for(const o of VL.base||VL.objs)if(o.k==='poste')o.x=o.x===15?11:o.x===30?31:o.x;if(VL.recalc)VL.recalc();VL.labels=[['AGROPECUÁRIA SEMEAR',8.5,6.9],['MERCADINHO',16.5,6.9],['ESCOLA MUNICIPAL',26,6.9],['PREFEITURA',35.5,6.9],['PRAÇA',40,12.6],['▼ VIVEIRO',17.9,H-1.4]]}
 const A=SCN.agro;if(A){const l=A.labels.find(l=>l[0]==='AGROFLORESTA');if(l){l[1]=21.9;l[2]=6.4}}
 const T=SCN.terreno;if(T){const l=T.labels.find(l=>l[0]==='TERRENO NOVO');if(l)l[2]=1.5}}
arrumaPlacas();
// a caixa de vendas pode ser movida pelo jogador (mover.js troca a posição do rótulo "CAIXA DE VENDAS"); sem o rótulo, nada a fazer
