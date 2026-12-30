"use strict";
/* ---------- plaquinhas de sinalização (1.16.1) ----------
   Pedido do Paulo: as placas estavam feias. Agora a tábua é desenhada (folha 'placas' de imagens/tileset2.js), em quatro estilos:
   mata (madeira com broto), sertão (tábua clara amarrada), praia (azul com corda e concha) e vila (verde pintada).
   - Quem aponta caminho (◄ ►) vira tábua em forma de seta; ▲ ▼ ganham a seta pintada; o resto é tábua reta. Cada placa leva um desenhinho.
   - sc.labels continua igual: [texto, x, y], com y na base da tábua. Nada precisa mudar nas cenas.
   - As placas agora são objetos (`placacena`), desenhados na ordem certa: dá para passar por trás e pela frente, e elas têm sombra.
     Mato e moita na frente de uma placa não são desenhados, e a copa que a cobre fica transparente quando você chega perto.
   - Plaquinhas de ler (área, agrofloresta, mata, quintal, Sisteminha) usam a peça 'leitura_1'. */
// tema: [ponta esquerda, ponta direita (reta), ponta direita (seta)] que não esticam; margem do texto; base da letra; cor da letra e da sombra
const PLC={mata:{c:[34,16,30],m:[17,17,24],b:27,t:'#43200C',s:'#F0B050'},sertao:{c:[24,24,34],m:[22,20,30],b:20,t:'#5A2E14',s:'#FFF0CC'},praia:{c:[20,18,28],m:[19,17,24],b:21,t:'#FFF8E4',s:'#1E4A66'},vila:{c:[12,12,24],m:[13,13,20],b:19,t:'#FFF2C8',s:'#16351F'}};
const PLC_PE=17,PLC_CENA={praia:'praia',mangue:'praia',restinga:'praia',vila:'vila',esperanca:'vila',escolaprad:'vila'};
const plcTema=n=>PLC_CENA[n]||(/^(cerrado|caatinga|pedrapintada|lagoa|pampa)/.test(n)?'sertao':'mata');
// desenhinhos de 7×7: cada letra é uma cor
const PLC_COR={v:'#2E7A2E',V:'#57B544',m:'#6A3A18',a:'#2F78B8',A:'#8FD0F0',b:'#FFF8E4',r:'#C83A2A',y:'#F2C230',p:'#2A1A12',c:'#9A9A90',o:'#E08A2A',l:'#F06A8A'};
const PLC_ICO={
 folha:['....VV.','..VVVV.','.VVvVv.','.VvVVv.','.vVVv..','.mvv...','m......'],arvore:['..VVV..','.VVVVV.','VVvVVvV','.vVVVv.','...m...','...m...','..mmm..'],
 casa:['...r...','..rrr..','.rrrrr.','rrrrrrr','.bbbbb.','.bambb.','.bbmbb.'],onda:['.......','..AA...','.Aaa...','Aaa..AA','aaaaAaa','abaabaa','aaaaaaa'],
 onibus:['.rrrrr.','rrrrrrr','rArArAr','rArArAr','rrrrrrr','ryrrryr','.p...p.'],cesto:['..mmm..','.m...m.','orlVrlo','mmmmmmm','omomomo','momomom','.mmmmm.'],
 livro:['.......','bbb.bbb','bcb.bcb','bbb.bbb','bcb.bcb','bbb.bbb','rrrrrrr'],bandeira:['mVVVV..','mVyyVV.','mVyyVV.','mVVVVV.','m......','m......','m......'],
 gota:['...a...','...a...','..aAa..','.aAaaa.','.aAaaa.','.aaaaa.','..aaa..'],cacto:['...V...','.V.V...','.V.V.V.','.VVV.V.','...VVV.','...V...','...V...'],
 pedra:['.......','...cc..','..cbcc.','.cbccc.','.cccccp','cccccpp','ppppppp'],pote:['..ooo..','...o...','..ooo..','.oboro.','.orobo.','..ooo..','.......'],
 flor:['..l.l..','.lllll.','..lyl..','.lllll.','..lVl..','...V...','...V...'],caixa:['.......','mmmmmmm','ooooooo','moyyyom','ooooooo','mooooom','mmmmmmm'],
 muda:['..V.V..','.VV.VV.','..VvV..','...v...','.mmmmm.','.ooooo.','..ooo..'],caranguejo:['r.....r','rr...rr','.r.r.r.','..rrr..','.rprpr.','r.rrr.r','.r...r.'],
 sol:['...y...','.y...y.','..yyy..','yyyyyyy','..yyy..','.y...y.','...y...'],coracao:['.......','.ll.ll.','lllllll','lllllll','.lllll.','..lll..','...l...']};
const PLC_QUAL=[[/ÔNIBUS/,'onibus'],[/MERCADINHO|SEMEAR/,'cesto'],[/ESCOLA/,'livro'],[/PREFEITURA/,'bandeira'],[/MUSEU/,'pote'],[/CAIXA DE VENDAS|EXPEDI/,'caixa'],[/GALP/,'casa'],[/MANGUEZAL/,'caranguejo'],[/PRAIA|ARRECIFE|RESTINGA|BAÍA/,'onda'],
 [/RIACHO|POÇO|LAGOA|RIO|NASCENTE|IGARAP|IGAPÓ|VÁRZEA|BANHADO|BREJO|ALAGÁVEL|CACHOEIRA/,'gota'],[/SERTÃO|CAATINGA/,'cacto'],[/PEDRA|LAJEDO|SERROTE|CHAPADA|RUPESTRE|GROT|CORDILHEIRA|TALUDE|ESTRADA|RUA/,'pedra'],[/PRAÇA|VEREDA|CAMPO/,'flor'],[/PLENO SOL/,'sol'],
 [/VIVEIRO|SEMENTEIRA|MUDAS|VASOS/,'muda'],[/VILA|ALDEIA|TERRENO|SÍTIO/,'casa'],[/MATA|CAPOEIRA|AGROFLORESTA|TERRA FIRME|BUTIAZAL|CAP[ÃO]O|FRAGMENTO|ÁRVORES/,'arvore'],[/./,'folha']];
const PLC_SETA=[['...x...','..xxx..','.xxxxx.','...x...','...x...','...x...'],['...x...','...x...','...x...','.xxxxx.','..xxx..','...x...']];
const PLC_IM=new Map();
function plcImagem(txt,tema){const k=tema+'|'+txt+'|'+(typeof LETRA!=='undefined'&&LETRA.on),j=PLC_IM.get(k);if(j)return j;if(!TSF_OK||!TSF.placas)return null;
 const P=PLC[tema],m=txt.match(/^([◄►▲▼])\s*(.*)$/)||txt.match(/^(.*?)\s*([◄►▲▼])$/);let dir='',t=txt;if(m){dir=/[◄►▲▼]/.test(m[1])?m[1]:m[2];t=dir===m[1]?m[2]:m[1]}
 const lado=dir==='◄'||dir==='►',S=TSF.placas[tema+(lado?'_seta':'_reta')],pe=TSF.placas[tema+'_poste'],q=document.createElement('canvas').getContext('2d');q.font='16px Silkscreen, monospace';
 const tw=Math.ceil(q.measureText(t).width),ico=PLC_ICO[PLC_QUAL.find(([r])=>r.test(t))[1]],vert=dir==='▲'||dir==='▼',[cl,cr,cs]=P.c,cd=lado?cs:cr,mL=P.m[0],mR=lado?P.m[2]:P.m[1];
 let w=mL+18+(vert?18:0)+tw+mR;w=Math.max(w+w%2,cl+cd+8);const h=S.height,H0=h+PLC_PE,c=document.createElement('canvas');c.width=w;c.height=H0;const g=c.getContext('2d');g.imageSmoothingEnabled=false;
 // postes: um no meio, dois nas placas compridas
 for(const x of w>150?[w*.22,w*.78]:[w/2])g.drawImage(pe,Math.round(x-pe.width/2),H0-pe.height);
 // tábua: as pontas ficam como são e o meio é repetido (indo e voltando, para não aparecer emenda)
 const T=document.createElement('canvas');T.width=w;T.height=h;const y=T.getContext('2d');y.imageSmoothingEnabled=false;const mw=S.width-cl-cd;y.drawImage(S,0,0,cl,h,0,0,cl,h);
 for(let x=cl,i=0;x<w-cd;x+=mw,i++){const n=Math.min(mw,w-cd-x);if(i%2){y.save();y.translate(x+n,0);y.scale(-1,1);y.drawImage(S,cl+mw-n,0,n,h,0,0,n,h);y.restore()}else y.drawImage(S,cl,0,n,h,x,0,n,h)}
 y.drawImage(S,S.width-cd,0,cd,h,w-cd,0,cd,h);
 if(dir==='◄'){g.save();g.translate(w,0);g.scale(-1,1);g.drawImage(T,0,0);g.restore()}else g.drawImage(T,0,0);
 // desenhinho num fundo claro, seta e letra
 let x=dir==='◄'?mR:mL;const px=(D,X,Y,cor)=>D.forEach((l,j)=>[...l].forEach((v,i)=>{if(v!=='.')R(g,cor||PLC_COR[v],X+i*2,Y+j*2,2,2)})),iy=P.b-12;
 for(const [dx,dy] of [[-2,0],[2,0],[0,-2],[0,2]])px(ico,x+dx,iy+dy,tema==='mata'||tema==='sertao'?'#FFF0CC':'#16241C');px(ico,x,iy);x+=18;
 if(vert){const D=PLC_SETA[dir==='▲'?0:1];px(D,x,iy+3,P.s);px(D,x,iy+1,P.t);x+=18}
 g.font='16px Silkscreen, monospace';g.textAlign='left';g.fillStyle=P.s;g.fillText(t,x,P.b+(tema==='mata'||tema==='sertao'?1:2));g.fillStyle=P.t;g.fillText(t,x,P.b);
 const b=document.createElement('canvas');b.width=w/2;b.height=Math.ceil(H0/2);const z=b.getContext('2d');z.imageSmoothingEnabled=false;z.drawImage(c,0,0,w,H0,0,0,w/2,H0/2);
 // desenho clássico (sem pixel fino): a letra é escrita de novo na metade do tamanho, para não perder pontos
 pxfGemea(b,c);PLC_IM.set(k,b);return b}
if(document.fonts&&document.fonts.ready)document.fonts.ready.then(()=>PLC_IM.clear());
{const m0=mudarLetra;mudarLetra=function(on){PLC_IM.clear();return m0(on)}}

/* ===== placas como objetos da cena ===== */
const PLC_OBJ=new WeakMap();
function plcObjs(sc){const L=sc.labels||[];let r=PLC_OBJ.get(sc);if(!r||r.n!==L.length||r.o.some((o,i)=>o.l!==L[i]||o.lx!==L[i][1]||o.ly!==L[i][2])){r={n:L.length,o:L.map(l=>({k:'placacena',l,lx:l[1],ly:l[2],x:l[1]-.5,y:l[2]-.4,w:1,h:1,act:0,solid:false}))};PLC_OBJ.set(sc,r)}return r.o}
OBJ_DIN.push(()=>scene&&scene.labels&&!CENAS_DENTRO.has(scene.nome)?plcObjs(scene):[]);
function plcCaixa(o){const im=plcImagem(o.l[0],plcTema(scene.nome));if(!im)return null;if(o.im===im)return o.q;const W=scene.W*TS,w=im.width,y=Math.max(1,Math.round(o.l[2]*TS)+10-im.height);let x=clamp(Math.round(o.l[1]*TS-w/2),2,Math.max(2,W-w-2));
 // plaquinha de ler atrás da tábua: a tábua chega para o lado mais perto que couber
 for(const m of scene.objs){if(!['marco','placaagro','placaQ','placamata','colmeianat'].includes(m.k))continue;const a=m.x*TS-2,b=m.x*TS+18,t=m.y*TS-8,f=m.y*TS+16;if(b<=x||a>=x+w||f<=y||t>=y+im.height)continue;const e=Math.round(a-w),d=Math.round(b),oe=e>=2,od=d+w<=W-2;if(oe||od)x=!od||(oe&&Math.abs(e-x)<=Math.abs(d-x))?e:d}
 o.im=im;return o.q=[im,x,y]}
DESENHO_OBJ.placacena=(c,o)=>{const q=plcCaixa(o);if(q)c.drawImage(q[0],q[1],q[2])};
desenhaPlacas=function(){};// antes eram pintadas no fundo
// copa na frente de uma placa: transparente quando o jogador está perto
{const a0=atrasDaCopa;atrasDaCopa=function(X,Y,pe){if(a0(X,Y,pe))return true;if(!scene||!scene.labels||CENAS_DENTRO.has(scene.nome))return false;
 for(const o of plcObjs(scene)){const x=o.l[1]*TS,y=o.l[2]*TS;if(pe<=y+8||pe>y+84||Math.abs(o.l[1]-G.px)>6||Math.abs(o.l[2]-G.py)>6)continue;const q=plcCaixa(o);if(q&&q[1]+q[0].width>X-14&&q[1]<X+46&&q[2]+q[0].height>Y-30)return true}return false}}
// moita, capim alto e afins bem na frente da placa não são desenhados
const PLC_TAPA=new Set(['arbusto','moita','xaxim','taboa','cipo','bromelia','macambira','cacto']);
{const d0=drawDeco;drawDeco=function(c,o,t){if(PLC_TAPA.has(o.tipo)&&scene&&scene.labels&&!o.livreP){const y=(o.y+o.h)*TS;for(const p of plcObjs(scene)){const b=p.l[2]*TS+8;if(y<=b||y>b+22)continue;const q=plcCaixa(p);if(q&&(o.x+o.w)*TS+3>q[1]&&o.x*TS-3<q[1]+q[0].width)return}}return d0(c,o,t)}}

/* ===== posições: na frente de cada área, longe das árvores da borda e sem uma em cima da outra ===== */
{const poe=(cena,P)=>{const L=SCN[cena]&&SCN[cena].labels;if(L)for(const t in P){const l=L.find(l=>l[0]===t);if(l){l[1]=P[t][0];l[2]=P[t][1]}}};
 poe('viveiro',{'SEMENTEIRA':[4,10.2],'CASA DE SOMBRA':[17,8.8],'PLENO SOL':[29.4,8.8],'SOMBRA 2':[36,8.8],'MUDAS GRANDES':[44,8.8]});
 poe('terreno',{'TERRENO NOVO':[30,1.6],'ÁRVORES 2':[37.4,10],'VIVEIRO ►':[41,8.2]})}

/* ===== plaquinhas de ler ===== */
const plcLer=(c,o)=>pxfObj(c,'placas','leitura_1',o.x*TS+8,o.y*TS+16);
for(const k of ['marco','placaQ','sistplaca','placamata']){const d0=DESENHO_OBJ[k];if(d0)DESENHO_OBJ[k]=(c,o,t)=>{if(!TSF_OK||!plcLer(c,o))return d0(c,o,t)}}
{const d0=drawPlacaAgro;drawPlacaAgro=function(c,o){if(!TSF_OK||!plcLer(c,o))return d0(c,o)}}
SEM_SOMBRA.delete('marco');SEM_SOMBRA.delete('sistplaca');
