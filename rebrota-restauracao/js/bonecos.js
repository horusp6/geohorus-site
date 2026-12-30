/* Bonecos da equipe: o mesmo corpo com juntas do Rebrota 1.15 (boneco.js e boneco2.js), só a parte que desenha.
   PradBoneco(look, x, dir, anim, quadro) devolve o quadro pronto (64 x 80, sola na linha 72). Se mudar lá, trazer para cá. */
(function(raiz){"use strict";
const BON_CAM={xadrez:'#C83A2A',viveiro:'#3E8A44',listrada:'#3A6AC8',floral:'#E87AA0',regata:'#E8E0D0',social:'#F2F2EE',jaqueta:'#4A6A9A'};
const BON_CHAP={palha:['#E8C878','#B8904A','#C83A2A'],lenco:['#C8402A','#8A2A1A'],bone:['#C8302A','#8A1E1A'],explorador:['#B8A070','#7A6A40','#5A4A2A'],
 guarda:['#6A7A3A','#4A5A2A','#3A2A1A'],bucket:['#D8C8A0','#A89870'],couro:['#8A5A2A','#5A3A1A','#3A2A1A'],tiara:['#F070A0','#F2C230'],viseira:['#3A78C8','#24508A']};
const bonHex=h=>{if(!h||h[0]!=='#'){const m=/rgb\((\d+),(\d+),(\d+)\)/.exec(h||'');return m?[+m[1],+m[2],+m[3]]:[255,0,255]}const n=h.length===4?h.slice(1).split('').map(c=>c+c).join(''):h.slice(1);return[parseInt(n.slice(0,2),16),parseInt(n.slice(2,4),16),parseInt(n.slice(4,6),16)]};
const bonTom=(h,f,s=0)=>{const [r,g,b]=bonHex(h);const k=v=>Math.max(0,Math.min(255,Math.round(v*f+s)));return '#'+[k(r),k(g),k(b)].map(v=>v.toString(16).padStart(2,'0')).join('')};
const BN={W:64,H:80,PE:72,CX:32},ATOR={leva:0},USO_T={t:null};
const bnMix=(a,b,k)=>{const A=bonHex(a),B=bonHex(b);return '#'+A.map((v,i)=>Math.round(v+(B[i]-v)*k).toString(16).padStart(2,'0')).join('')};
const bnRampa=h=>[bnMix(bonTom(h,.72),'#3A2050',.12),h,bnMix(bonTom(h,1.12,8),'#FFF2C8',.14)];
Object.assign(BON_CAM,{chita:'#D83A4A',renda:'#F6F0E4',xadrezazul:'#3A68B8',gibao:'#9A5E2E',pala:'#8A3A32'});
Object.assign(BON_CHAP,{roca:['#E6C470','#B08A44','#3E8A44'],sertanejo:['#A0622E','#6A3C1A','#F0D8A0'],caranda:['#E4D4A8','#A89464','#6A3A1A'],boina:['#7A2A2A','#521A1A'],turbante:['#D83A4A','#8A1E3A','#F2C230'],pescador:['#D8B870','#9A7A3E'],gorro:['#3A7AA8','#24506E','#F4EFE0']});
const S1=(f,n,k=0)=>Math.sin((f/n+k)*Math.PI*2);
// braço: [cotovelo x,y, mão x,y] a partir do ombro (x positivo = para fora do corpo; de lado, positivo = para a frente)
const BRP=[1,4,1,9];
const BN_ANIM={
 parado:{n:4,fps:2,p:(f,l)=>({cy:f===1||f===2?1:0,ty:f===2?1:0,a:[1,4,1,f===1||f===2?10:9],b:[1,4,1,f===1||f===2?10:9]})},
 andar:{n:8,fps:13,p:(f,l)=>{const s=S1(f,8),k=Math.abs(S1(f,8,.25)),bob=-Math.round(k*1.4);
   return l?{ty:bob,cy:bob,chy:f%4===3?-1:0,pa:[s*3+1.2,5-Math.max(0,S1(f,8,.25))*1.5,s*6,Math.max(0,S1(f,8,.25))*-3],pb:[-s*3+1.2,5-Math.max(0,-S1(f,8,.25))*1.5,-s*6,Math.max(0,-S1(f,8,.25))*-3],a:[s*2.6,4,s*5.6+1,8-Math.abs(s)],b:[-s*2.6,4,-s*5.6+1,8-Math.abs(s)]}
    :{ty:bob,cy:bob,cx:Math.round(s*.7),chy:f%4===3?-1:0,pa:[0,5,0,-Math.max(0,s)*3.4],pb:[0,5,0,-Math.max(0,-s)*3.4],a:[1.4,4,.6-s*.6,8.6+s*1.6],b:[1.4,4,.6+s*.6,8.6-s*1.6]}}},
 cansadoanda:{n:8,fps:8,p:(f,l)=>{const s=S1(f,8),b=1+Math.round(Math.abs(S1(f,8,.25)));return{ty:b,cy:b+2,cx:l?2:Math.round(s),incl:l?2:0,pa:l?[s*2,5,s*4,0]:[0,5,0,-Math.max(0,s)*2],pb:l?[-s*2,5,-s*4,0]:[0,5,0,-Math.max(0,-s)*2],a:[l?1:0,5,l?2+s*2:0,10],b:[l?1:0,5,l?2-s*2:0,10],olho:'cansado',boca:'triste',suor:f}}},
 cansado:{n:4,fps:3,p:(f,l)=>({ty:2+(f===1||f===2?1:0),cy:4+(f===1||f===2?1:0),cx:l?3:0,incl:l?3:0,a:l?[1,5,4,8]:[2,5,-1,9],b:l?[2,5,5,8]:[2,5,-1,9],olho:f<2?'cansado':'fechado',boca:'aberta',suor:f*2,pa:l?[2,5,-1,0]:[1,5,1,0],pb:l?[2,5,1,0]:[1,5,1,0]})},
 regar:{n:4,fps:6,p:(f,l,d)=>({ty:0,cy:f%2,incl:l?1:0,a:l?[4,3,8,4]:[1,4,d==='up'?-2:-3,6],b:l?[3,4,8,5]:[2,3,-2,5+(f%2)],prop:{t:'regador',m:'b',ang:l?.5+.1*S1(f,4):.35},olho:'baixo',boca:'sorri',frente:1})},
 semear:{n:6,fps:9,p:(f,l,d)=>{const L=[[0,4,-2,6],[1,4,0,7],[3,2,5,2],[4,1,8,1],[4,3,8,4],[2,4,4,7]][f];return{ty:f===3?1:0,cy:f===3?1:0,incl:l&&f>1&&f<5?1:0,a:l?[1,4,3,6]:[1,4,-3,6],b:l?L:[1+L[0]*.4,L[1],L[2]*.5,L[3]+1],prop:{t:'saquinho',m:'a'},graos:f===3||f===4?f:0,olho:'baixo',boca:'sorri',frente:1}}},
 cavar:{n:6,fps:10,p:(f,l,d)=>{const A=[-1.1,-1.9,-2.2,-.5,.55,.5][f],y=[0,-1,-1,1,3,3][f];return{ty:y>0?y-1:y,cy:y>0?y:y-1,cx:l?[0,-1,-1,1,3,3][f]:0,incl:l?[0,-1,-2,1,3,3][f]:0,pa:[l?1:1,5,l?-4:1.5,0],pb:[l?2:1,5,l?4:1.5,0],a:l?[2,f<3?-1:3,f<3?4:6,f<3?-4:5]:[1,f<3?-1:3,-3,f<3?-4:6],b:l?[3,f<3?0:3,f<3?5:7,f<3?-3:6]:[1,f<3?0:4,-3,f<3?-2:8],prop:{t:'enxada',m:'b',ang:A},olho:f>2?'forca':'normal',boca:f>2?'forca':'normal',frente:1}}},
 furar:{n:4,fps:7,p:(f,l)=>{const y=[-1,0,3,2][f];return{ty:Math.max(0,y-1),cy:y,a:l?[4,2,6,1+y]:[1,3,-3,2+y],b:l?[4,3,6,3+y]:[1,3,-3,2+y],prop:{t:'cavadeira',m:'b',ang:0,dy:y},olho:f>1?'forca':'normal',boca:f>1?'forca':'normal',frente:1}}},
 plantar:{n:4,fps:5,p:(f,l)=>({agacha:6,ty:6+(f%2),cy:7+(f%2),cx:l?3:0,incl:l?3:0,a:l?[4,4,7,8]:[1,4,-3,8+(f%2)],b:l?[4,5,8,8+(f%2)]:[1,4,-3,8+((f+1)%2)],olho:'baixo',boca:'sorri',frente:1})},
 cortar:{n:5,fps:11,p:(f,l)=>{const A=[-1.4,-1.8,-.3,.7,.5][f];return{ty:f>2?1:0,cy:f>2?1:0,incl:l?[0,-1,1,2,1][f]:0,a:l?[-1,4,-2,8]:BRP,b:l?[[1,-1,2,-5],[0,-2,0,-6],[4,0,8,-1],[4,3,8,5],[3,4,7,6]][f]:[[2,-1,2,-5],[2,-2,3,-6],[2,1,-1,2],[1,4,-4,6],[1,4,-3,7]][f],prop:{t:'facao',m:'b',ang:A},boca:'forca',olho:'forca',frente:1}}},
 apontar:{n:4,fps:8,p:(f,l)=>({a:l?[1,4,3,6]:BRP,b:l?[4,3,8,3+(f%2)]:[1,4,-2,5+(f%2)],prop:{t:'mao',m:'b',ang:0},olho:'baixo',boca:'normal',frente:1})},
 colher:{n:6,fps:8,p:(f,l)=>{const y=[-5,-7,-8,-7,-2,4][f];return{ty:f<4?-1:0,cy:f<4?-1:0,ponta:f<4?1:0,a:l?[1,4,3,7]:[1,4,-3,7],b:l?[6,y*.4,11,y]:[5,y*.4,8,y],prop:{t:'cesto',m:'a'},olho:f<4?'cima':'baixo',boca:'sorri',fruto:f===3||f===4,frente:1}}},
 carregar:{n:8,fps:11,p:(f,l,d,mv)=>{const w=mv?BN_ANIM.andar.p(f,l):{};return Object.assign({},w,{a:l?[-5,-4,-9,-15]:[5,-4,5,-16],b:l?[6,-4,10,-15]:[5,-4,5,-16],prop:{t:'caixote',m:'topo',nada:ATOR.leva},boca:mv?'forca':'sorri',olho:'normal'})}},
 comemorar:{n:8,fps:11,p:(f,l)=>{const h=[2,0,-4,-7,-8,-6,-2,1][f],up=f>0&&f<7;return{alt:h<0?h:0,ty:h>0?h:0,cy:h>0?h:-1,agacha:h>0?h:0,a:up?(l?[-5,-1,-10,-7+(f%2)]:[5,-2,8+(f%2),-9]):[2,4,2,8],b:up?(l?[6,0,11,-7-(f%2)]:[5,-2,8+((f+1)%2),-9]):[2,4,2,8],pa:h<-3?[1,4,l?-2:2,-2]:0,pb:h<-3?[1,4,l?3:2,-2]:0,olho:'feliz',boca:'riso'}}},
 acenar:{n:6,fps:8,p:(f,l)=>({cx:l?0:f%3===1?1:0,cy:f%3===1?-1:0,b:l?[6,1,11+[0,1,2,1,0,-1][f],-6]:[5,0,8+[0,1,3,1,0,-1][f],-8],olho:'feliz',boca:'riso'})},
 espreguicar:{n:8,fps:5,p:(f,l)=>{const k=[0,.5,1,1,1,1,.6,0][f];return{ty:-Math.round(k),cy:-Math.round(k*2),ponta:k===1?1:0,a:k?(l?[-5*k,4-6*k,-9*k,9-20*k]:[5*k,4-7*k,1+7*k,9-21*k]):BRP,b:k?(l?[6*k,4-6*k,11*k,9-20*k]:[5*k,4-7*k,1+7*k,9-21*k]):BRP,olho:k>.4?'fechado':'normal',boca:k>.4?'aberta':'normal'}}},
 enxugar:{n:6,fps:5,p:(f,l)=>({cy:1,b:l?[4,1,5-[0,1,2,3,2,1][f],-6]:[4,1,-1-[0,1,3,4,3,1][f],-5],olho:'fechado',boca:f<3?'forca':'sorri',suor:f<3?f*2:0,frente:1})},
 olhar:{n:4,fps:1.4,p:(f,l)=>({cx:l?0:[-2,-2,2,2][f],olhar:l?0:[-1,-1,1,1][f],cy:f%2?0:0,b:f>1?[4,1,l?6:0,-5]:BRP,frente:1})},
 assobiar:{n:4,fps:4,p:(f,l)=>({cy:f%2?-1:0,cx:l?0:[0,1,0,-1][f],a:[2,4,0,8],b:[2,4,0,8],olho:'feliz',boca:'bico',nota:f})},
 bocejar:{n:6,fps:4,p:(f,l)=>({cy:[0,-1,-2,-2,-1,0][f],b:f>0&&f<5?(l?[4,2,6,-3]:[4,2,-3,-3]):BRP,olho:f>0?'fechado':'cansado',boca:f>0&&f<5?'aberta':'normal',frente:1})},
 tremer:{n:2,fps:10,p:(f,l)=>({cx:f?1:0,ty:1,cy:2,a:l?[3,4,5,4]:[1,4,-5,5],b:l?[3,4,6,5]:[1,4,-5,5],olho:'forca',boca:'forca',frente:1})},
 surpreso:{n:4,fps:9,p:(f,l)=>({alt:[-2,-4,-2,0][f],a:[4,2,5,6],b:[4,2,5,6],olho:'grande',boca:'o'})},
 conversar:{n:6,fps:4,p:(f,l)=>({cy:f%3===1?-1:0,b:l?[[3,4,5,5],[4,3,7,2],[4,3,6,1],[3,4,5,5],[2,4,3,7],[2,4,3,7]][f]:[[2,4,2,7],[3,3,5,3],[3,3,6,2],[3,4,4,5],[2,4,2,8],[2,4,2,8]][f],boca:f%2?'riso':'sorri',olho:'normal',frente:l?1:0})},
 dancar:{n:8,fps:8,p:(f,l)=>{const s=S1(f,8),k=Math.abs(s);return{alt:-Math.round(Math.abs(S1(f,4))*2),cx:Math.round(s*2),tx:Math.round(s),cy:0,a:f<4?(l?[-5,0,-10,-5]:[5,0,8,-7]):[3,4,1,6],b:f<4?[3,4,l?4:1,6]:(l?[6,1,11,-5]:[5,0,8,-7]),pa:[0,5,s>0?2:0,s>0?-3:0],pb:[0,5,s<0?2:0,s<0?-3:0],olho:'feliz',boca:'riso'}}},
 palma:{n:4,fps:7,p:(f,l)=>({cy:f%2,a:l?[3,3,6,2]:[3,4,f%2?-5:-1,3],b:l?[3,3,f%2?6:9,2]:[3,4,f%2?-5:-1,3],olho:'feliz',boca:'riso',frente:1})},
 vassoura:{n:4,fps:6,p:(f,l)=>({incl:l?1:0,cx:f<2?0:1,a:l?[3,3,5,3]:[1,4,-3,4],b:l?[3,4,6,7]:[1,4,-2,7],prop:{t:'vassoura',m:'b',ang:[.5,.2,-.1,.2][f]},olho:'baixo',frente:1})},
 jornal:{n:4,fps:1,p:(f,l)=>({a:l?[2,4,6,4]:[2,4,-1,4],b:l?[3,4,7,4]:[2,4,-1,4],prop:{t:'jornal',m:'b'},olho:'baixo',frente:1})}
};

/* ===== desenho ===== */
const BN_CORPO={medio:{tw:13,qw:12,lado:9,bw:3.3,pw:4.5},fino:{tw:11,qw:10,lado:8,bw:2.8,pw:3.9},forte:{tw:16,qw:13,lado:10,bw:4.1,pw:4.9},fofo:{tw:14,qw:16,lado:12,bw:3.8,pw:5.2}};
const BN_CABECA=[12,16,18,20,20,20,20,20,20,20,20,20,20,18,18,16,12];
// o que a pessoa leva na mão enquanto anda ou espera
function bnExtra(p,ex,l,f){if(!ex)return p;const q=Object.assign({},p);if(ex==='ombro'){q.b=l?[3,3,3,-1]:[2,3,1,-1];q.prop={t:'ombro',m:'b'}}else if(ex==='regador'||ex==='sacola'){const b=p.b||BRP;q.b=[b[0],b[1],b[2]*.5,9];q.prop={t:ex==='regador'?'regador':'sacola',m:'b',ang:0,solto:1}}else if(ex==='cesto'||ex==='cestocheio'){q.a=l?[3,4,6,5]:[1,4,-4,6];q.b=l?[3,4,6,5]:[1,4,-4,6];q.prop={t:'cesto',m:'b',vazio:ex==='cesto'};q.frente=1}return q}
function bnDesenha(K,dir,anim,f,mv,pisca){
 const [an0,ex0]=String(anim).split('+'),W=BN.W,H=BN.H,A=BN_ANIM[an0]||BN_ANIM.parado,l=dir==='right',costas=dir==='up',frente=!l&&!costas,p=bnExtra(A.p(f,l,dir,mv),ex0,l,f),C=BN_CORPO[K.corpo]||BN_CORPO.medio,g=new Array(W*H).fill(null);
 const alt=p.alt||0,ag=p.agacha||0,cx=BN.CX,PE=BN.PE+alt,yQ=PE-13+ag+Math.min(0,p.ty||0)*.5,yO=PE-26+(p.ty||0),yT=PE-41+(p.cy||0),tx=(p.tx||0),hx=cx+(p.cx||0)+(l?1:0),inc=p.incl||0;
 // ---------- ferramentas de desenho ----------
 const M=()=>new Set(),id=(x,y)=>y*W+x,dentro=(x,y)=>x>=0&&y>=0&&x<W&&y<H;
 const ret=(m,x,y,w,h)=>{x=Math.round(x);y=Math.round(y);for(let j=0;j<h;j++)for(let i=0;i<w;i++)if(dentro(x+i,y+j))m.add(id(x+i,y+j));return m};
 const eli=(m,x,y,rx,ry)=>{for(let j=Math.floor(y-ry);j<=Math.ceil(y+ry);j++)for(let i=Math.floor(x-rx);i<=Math.ceil(x+rx);i++){const a=(i-x)/(rx+.35),b=(j-y)/(ry+.35);if(a*a+b*b<=1&&dentro(i,j))m.add(id(i,j))}return m};
 const cap=(m,x0,y0,x1,y1,w0,w1=w0)=>{const n=Math.max(1,Math.ceil(Math.hypot(x1-x0,y1-y0)*2));for(let k=0;k<=n;k++){const t=k/n,w=w0+(w1-w0)*t,X=x0+(x1-x0)*t,Y=y0+(y1-y0)*t,a=Math.round(X-w/2),b=Math.round(Y-w/2),q=Math.round(w);for(let j=0;j<q;j++)for(let i=0;i<q;i++){if(q>3&&(i===0||i===q-1)&&(j===0||j===q-1))continue;if(dentro(a+i,b+j))m.add(id(a+i,b+j))}}return m};
 // camada: três tons conforme a borda, padrão opcional e sombra fina em volta, sobre o que já estava desenhado
 const cam=(m,rampa,op={})=>{const R3=Array.isArray(rampa)?rampa:bnRampa(rampa),tem=(x,y)=>dentro(x,y)&&m.has(id(x,y));
  if(op.sep!==0){const s=op.sep||.66,feito=new Set();for(const k of m){const x=k%W,y=(k/W)|0;for(const [a,b] of [[1,0],[-1,0],[0,1],[0,-1]]){const q=id(x+a,y+b);if(dentro(x+a,y+b)&&!m.has(q)&&g[q]&&!feito.has(q)){feito.add(q);g[q]=bonTom(g[q],s)}}}}
  const novo=[];for(const k of m){const x=k%W,y=(k/W)|0;let t=1;if(!tem(x+1,y)||!tem(x,y+1)||(op.gordo&&!tem(x+2,y)))t=0;else if(!tem(x,y-1)||!tem(x-1,y)&&!op.semLuz)t=2;let c=R3[t];if(op.pat)c=op.pat(x,y,t,c)||c;novo.push([k,c])}for(const [k,c] of novo)g[k]=c};
 const P=(x,y,c)=>{x=Math.round(x);y=Math.round(y);if(c&&dentro(x,y))g[id(x,y)]=c},Rf=(x,y,w,h,c)=>{for(let j=0;j<h;j++)for(let i=0;i<w;i++)P(x+i,y+j,c)};
 // ---------- cores ----------
 const sk=bnRampa(K.sk),skE=sk.map(c=>bonTom(c,.84)),hc=K.hc||'#7A4A22',hr=[bonTom(hc,.66),hc,bnMix(bonTom(hc,1.3,16),'#FFE8B0',.12)],bc=K.bc&&K.bc[0]==='#'?K.bc:'#3A6AC8',br=bnRampa(bc),brE=br.map(c=>bonTom(c,.78));
 const camN=K.cam,camC=BON_CAM[camN]||(camN&&camN[0]==='#'?camN:'#D8402A'),cr=bnRampa(camC),crE=cr.map(c=>bonTom(c,.8)),tipo=K.tipo||'calca',saiao=['saia','rodada','vestido'].includes(tipo),sap=K.sap||'#5A3418',chin=sap==='#C8884A'||sap==='#3A78C8',bota=sap==='#2A2A2A'||tipo==='bombacha';
 const F1=(x,y)=>((x*7+y*13)%17+17)%17,pat=(x,y,t,c)=>{switch(camN){
  case 'xadrez':case 'xadrezazul':return (x%4<1)&&(y%4<1)?bonTom(camC,.55):x%4<1||y%4<1?bonTom(camC,.78):c;
  case 'listrada':return y%4<2?(t?'#F4F0E4':'#CFC8B8'):c;
  case 'floral':case 'chita':{const k=F1(x,y);return k===0?'#F8D848':k===4?'#FFFFFF':k===9?'#3E9A4A':k===13&&camN==='chita'?'#F08A30':c}
  case 'renda':return (x+y)%3===0&&y%2===0?'#D8CDB4':c;
  case 'jaqueta':return y%7===0?bonTom(camC,.82):c}return c};
 const manga=['jaqueta','social','gibao','xadrez','xadrezazul'].includes(camN)?.8:camN==='regata'?0:tipo==='vestido'?.3:.45;
 const padB=(x,y,t,c)=>tipo==='rodada'?(y%5===0?bnMix(c,'#FFF2C8',.45):F1(x,y)===0?'#F8E070':F1(x,y)===7?'#FFFFFF':c):tipo==='vestido'?(F1(x,y)===3?'#FFF6DC':c):c;
 // ---------- membros ----------
 const ombro=s=>l?[cx-.5+inc+(s<0?1:-.5),yO+2.5]:[cx+tx+s*(C.tw/2-.3),yO+2.5];
 const braco=(q,s,longe)=>{const [ox,oy]=ombro(s),d=l?1:s,ex=ox+q[0]*d,ey=oy+q[1],mx=ox+q[2]*d,my=oy+q[3],pele=longe?skE:sk,pano=longe?crE:cr;
  const todo=cap(cap(M(),ox,oy,ex,ey,C.bw),ex,ey,mx,my,C.bw,C.bw-.4);cam(todo,pele);
  if(manga>0){const m=M();if(manga<=.5)cap(m,ox,oy,ox+(ex-ox)*manga*2,oy+(ey-oy)*manga*2,C.bw+.7);else{cap(m,ox,oy,ex,ey,C.bw+.5);cap(m,ex,ey,ex+(mx-ex)*(manga-.5)*2,ey+(my-ey)*(manga-.5)*2,C.bw+.3)}cam(m,pano,{pat,sep:.8})}
  const mao=eli(M(),mx,my+.6,1.7,1.7);cam(mao,K.aces==='luvas'?bnRampa('#E8842A'):pele,{sep:.86});return [mx,my+.6]};
 const perna=(q,s,longe)=>{q=q||[ag?(l?4:2):0,5-ag*.3,0,0];const qx=l?cx-.5+(ag?-2:0):cx+tx+s*3,d=l?1:s,kx=qx+q[0]*d,ky=Math.min(yQ+q[1],PE-4),px=(l?cx-1:cx+tx*.4+s*3.4)+q[2]*d,py=PE-2.5+q[3],r=longe?brE:br,pele=longe?skE:sk;
  const nua=saiao,m=cap(cap(M(),qx,yQ-1,kx,ky,C.pw+(tipo==='bombacha'?1.4:0)),kx,ky,px,py-1,C.pw+(tipo==='bombacha'?1.2:0),C.pw-.7);cam(m,nua?pele:r,{sep:.7});
  if(tipo==='bermuda')cam(cap(M(),kx+(px-kx)*.35,ky+(py-ky)*.35,px,py,C.pw-1),pele,{sep:.8});
  if(tipo==='dobrada'){cam(ret(M(),px-2.4,py-3,5,2),bnRampa(bnMix(bc,'#FFFFFF',.45)),{sep:.8});cam(ret(M(),px-1.6,py-1,4,1),pele,{sep:0})}
  // pé
  const sr=bnRampa(sap),w=l?7:6,x0=l?px-2.4:px-3+(s<0?0:.4);
  if(chin){cam(eli(M(),x0+w/2-.5,py+.6,w/2-.2,1.5),pele,{sep:.8});Rf(x0+(l?2:1),py,w-(l?4:2),1,sap);Rf(x0,py+2,w,1,bonTom(sap,.6))}
  else{const b=ret(M(),x0+(l?0:.4),py-(bota?3:1),l?5:5.4,bota?4:2);eli(b,x0+w/2-.3,py+1,w/2,1.6);cam(b,sr,{sep:.72});Rf(x0+.5,py+2.4,w-1,1,bonTom(sap,.45))}};
 const pa=p.pa||null,pb=p.pb||null;
 // ---------- cabelo que fica atrás do corpo ----------
 const cab=K.cab||'curto',tch=K.ch&&K.ch!=='nenhum'&&K.ch!=='tiara',fundo=K.ch&&!['nenhum','tiara','viseira'].includes(K.ch),afro=['black','crespo','pufe'].includes(cab);
 const lag=mv?(f%4<2?0:1):0;
 if(frente){const m=M();if(cab==='comprido')ret(m,hx-11,yT+8,22,15+lag);if(cab==='ondulado')for(let j=0;j<15+lag;j++)ret(m,hx-11+(j%4<2?0:-1),yT+8+j,22+(j%4<2?0:2),1);if(cab==='rabo')eli(m,hx+9,yT+4-lag,4,3);if(cab==='dread')for(let i=-11;i<10;i+=3)ret(m,hx+i,yT+8,2,12+((i*i)%4)+lag);if(m.size)cam(m,hr.map(c=>bonTom(c,.86)),{sep:0})}
 // ---------- pernas ----------
 if(l){perna(pa,-1,true);braco.longe=()=>braco(p.a||BRP,-1,true)}
 // ordem de lado: braço de trás, perna de trás, perna da frente, tronco, cabeça, braço da frente
 let mA=null,mB=null;const atrasA=costas&&p.frente,sobe=q=>q&&q[3]<-3||q&&p.frente&&q[3]<-1;
 if(l&&!sobe(p.a))mA=braco(p.a||BRP,-1,true);
 if(l)perna(pb,1,false);else{perna(pa,-1,false);perna(pb,1,false)}
 const prop=(depois)=>{const q=p.prop;if(!q)return;const h=q.m==='a'?mA:q.m==='b'?mB:null;bnProp(q,h,depois)};
 if(atrasA){mA=braco(p.a||BRP,-1);mB=braco(p.b||BRP,1);prop()}
 // ---------- tronco ----------
 {const m=M(),h=Math.round(yQ-yO),tw=l?C.lado:C.tw,qw=l?(K.corpo==='fofo'?13:C.lado):C.qw;for(let j=0;j<h;j++){const k=j/Math.max(1,h-1),w=Math.round((k<.5?tw+(l?0:-1)*k*2*(K.corpo==='forte'?2:1):(tw-(l?0:1))+(qw-tw+1)*(k-.5)*2)-(j===0?4:j===1?1:0)),x=cx+tx*(1-k)+(l?inc*(1-k):0);ret(m,x-w/2,yO+j,w,1)}
  cam(m,cr,{pat});
  // pescoço
  cam(ret(M(),hx-(l?2:3)+(l?inc*.5:0),yO-2,l?5:6,3),skE,{sep:0});
  const X0=Math.round(cx-(l?C.lado:C.qw)/2+tx*.3),qwR=Math.round(l?qw:C.qw);
  if(tipo==='macacao'){const yb=yO+5,m2=ret(M(),l?cx-1+inc*.6:cx-4+tx*.6,yb,l?C.lado/2+.5:8,yQ-yb);ret(m2,X0,yQ-3,qwR,4);cam(m2,br,{sep:.8});const a=l?[[cx+inc,1.6]]:[[cx-5+tx,2],[cx+3+tx,2]];for(const [x,w] of a){Rf(x,yO+1,w,5,br[1]);P(x+w-1,yO+2,br[0])}if(!costas){if(!l){P(cx-4+tx,yb+1,'#F6D048');P(cx+3+tx,yb+1,'#F6D048');Rf(cx-2+tx*.6,yb+3,4,3,br[0]);Rf(cx-2+tx*.6,yb+3,4,1,br[2])}else P(cx+1+inc,yb+1,'#F6D048')}}
  else if(!saiao){cam(ret(M(),X0,yQ-2,qwR,3),br,{sep:.75});Rf(X0+(l?0:1),yQ-3,qwR-(l?0:2),1,'#4A2C18');if(!costas)P(l?X0+qwR-1:cx-.5+tx*.3,yQ-3,'#E8C050')}
  if(saiao){const m3=M(),hh=tipo==='saia'?7:tipo==='vestido'?8:9,ab=tipo==='rodada'?4.5:tipo==='vestido'?2.6:2,sw=mv||an0==='dancar'?S1(f,8)*1.2:0;for(let j=-2;j<hh-ag*.6;j++){const w=qwR+Math.round(Math.max(0,j)/hh*ab*2);ret(m3,cx-w/2+sw*Math.max(0,j)/hh+tx*.3,yQ+j,w,1)}cam(m3,br,{pat:padB,sep:.72});if(tipo==='rodada')for(const k of m3){const y=(k/W)|0;if(!m3.has(k+W))g[k]=bnMix(bc,'#FFFFFF',.7)}
   if(tipo==='vestido'){const m4=M();for(let j=1;j<yQ-yO;j++)ret(m4,cx+tx*.6-(l?C.lado/2:C.tw/2-1)+(l?inc*.6:0),yO+j,(l?C.lado:C.tw-2),1);cam(m4,br,{pat:padB,sep:0})}else Rf(X0,yQ-3,qwR,1,bonTom(bc,.6))}
  if(camN==='viveiro'&&!costas){const x=l?cx+1+inc:cx-1+tx;P(x,yO+4,'#F6D048');P(x-1,yO+5,'#BFE87A');P(x+1,yO+5,'#BFE87A');P(x,yO+6,'#BFE87A')}
  if(camN==='social'&&frente)for(let j=2;j<yQ-yO-3;j+=3)P(cx+tx,yO+j,'#A8A298');
  if((camN==='jaqueta'||camN==='gibao')&&frente){for(let j=1;j<yQ-yO-2;j++){P(cx-1+tx,yO+j,camN==='gibao'?'#F0E0C0':'#F4F0E4');P(cx+tx,yO+j,camN==='gibao'?'#F0E0C0':'#F4F0E4')}}
  if(camN==='gibao')for(let j=2;j<yQ-yO-2;j+=2){P(cx-4+tx,yO+j,'#E8C890');if(!l)P(cx+3+tx,yO+j,'#E8C890')}
  if(camN==='renda'&&!costas)for(let i=-3;i<4;i+=2)P(cx+i+tx+(l?1:0),yO+1,'#FFFFFF');
  if(K.aces==='avental'&&!costas){const a=ret(M(),l?cx+inc:cx-4+tx,yO+5,l?4:9,yQ-yO);cam(a,bnRampa('#F0E6CC'),{sep:.8});Rf(l?cx:cx-3+tx,yQ,l?3:6,1,'#C8B890')}
  if(K.aces==='colar'&&!costas){const c=['#B02A1A','#2A1A10','#E8C878'];for(let i=-3;i<=3;i++)P(cx+tx+i+(l?1:0),yO+3-Math.abs(i)*.6,c[(i+3)%3])}
  if(K.aces==='lenco'){cam(ret(M(),hx-(l?3:4),yO-1,l?6:8,2),bnRampa('#D8402A'),{sep:.8});if(!costas)cam(ret(M(),hx-(l?-1:1),yO+1,3,3),bnRampa('#D8402A'),{sep:.8})}
  if(K.aces==='capanga'){for(let i=0;i<9;i++)P(cx-5+i*1.1+tx,yO+1+i*1.1,'#8A5A2A');cam(eli(M(),cx+(l?-3:6),yQ,3.4,3),bnRampa('#D8B060'),{pat:(x,y,t,c)=>(x+y)%2?c:bonTom(c,.86)})}}
 if(camN==='pala'){const m=M();for(let j=0;j<11;j++){const w=(l?9:C.tw)+Math.min(8,j*1.3)-(j===0?4:0);ret(m,cx-w/2+tx+(l?inc*.5:0),yO+j,w,1)}cam(m,cr,{pat:(x,y,t,c)=>{const j=y-Math.round(yO);return j===8?'#F0E0C0':j===6?'#D8A030':c}});for(const k of m)if(!m.has(k+W)&&(k%2))P(k%W,((k/W)|0)+1,'#F0E0C0')}
 const depoisA=!atrasA&&sobe(p.a),depoisB=!atrasA&&sobe(p.b);
 if(!l&&!atrasA&&!depoisA)mA=braco(p.a||BRP,-1);
 if(!atrasA&&!depoisB&&!l)mB=braco(p.b||BRP,1);
 if(!atrasA&&!l&&p.prop&&p.prop.m!=='topo'&&!(p.prop.m==='b'?depoisB:depoisA))prop();
 // ---------- cabeça ----------
 const cabeca=M();BN_CABECA.forEach((w,j)=>ret(cabeca,hx-(l?w-1:w)/2,yT+j,l?w-1:w,1));
 const testa=yT+5;
 cam(cabeca,sk,{gordo:1});
 if(frente){for(const s of [-1,1]){ret(M(),0,0,0,0);const x=s<0?hx-12:hx+10;Rf(x,yT+9,2,3,sk[1]);P(x+(s<0?1:0),yT+10,sk[0]);P(x+(s<0?0:1),yT+11,sk[0])}}
 const oy=yT+9,ol=K.olhos||'#5A3218',preto='#22140E',rosto=K.rosto,mir=p.olhar||0;let olho=pisca&&!['feliz','grande'].includes(p.olho)?'fechado':p.olho||'normal';if(rosto==='sono'&&olho==='normal')olho='meio';
 const umOlho=(x,s)=>{// x: canto esquerdo, 3 de largura
  const sb=hr[0],by=oy-3+(olho==='grande'||olho==='cima'?-1:0);
  if(olho==='forca'){P(x,oy+(s<0?0:2),preto);P(x+1,oy+1,preto);P(x+2,oy+(s<0?2:0),preto);P(x,oy+(s<0?4:3),0)}
  else if(olho==='feliz'){P(x,oy+2,preto);P(x+1,oy+1,preto);P(x+2,oy+2,preto)}
  else if(olho==='fechado'){P(x,oy+2,preto);P(x+1,oy+3,preto);P(x+2,oy+2,preto)}
  else if(olho==='cansado'||olho==='meio'){Rf(x,oy+1,3,1,preto);Rf(x,oy+2,3,1,ol);P(x+1,oy+2,preto);Rf(x,oy+3,3,1,sk[0])}
  else if(olho==='baixo'){Rf(x,oy+1,3,1,preto);Rf(x,oy+2,3,2,ol);Rf(x+1,oy+3,1,1,preto)}
  else{const y0=olho==='cima'?oy-1:oy;Rf(x,y0,3,4,preto);P(x+(s<0?2:0)+(mir&&0),y0+2,ol);P(x+1,y0+3,ol);P(x+(s<0?2:0),y0+3,ol);P(x+(mir<0?0:mir>0?2:s<0?0:0),y0+1,'#FFFFFF');P(x+2,y0+3,bnMix(ol,'#FFFFFF',.35));if(olho==='grande'){Rf(x,y0-1,3,1,preto);P(x+1,y0+1,'#FFFFFF')}}
  if(rosto==='cilios'&&!['forca'].includes(olho)){P(s<0?x-1:x+3,oy,preto);P(s<0?x-1:x+3,oy-1,preto)}
  // sobrancelha
  if(cab!=='franja'){const h=rosto==='serio'||olho==='forca'?[1,0,0]:p.boca==='triste'||olho==='cansado'?[0,0,1]:[0,0,0],q=s<0?h.slice().reverse():h;for(let i=0;i<3;i++)P(x+i,by+q[i]+(rosto==='sapeca'&&s>0?-1:0),sb)}};
 const boca=(x,l1)=>{const v='#7A2E28',lb=bnMix(K.sk,'#A83A34',.55),b=p.boca||(rosto==='sorriso'||rosto==='covinha'||rosto==='sapeca'?'sorri':'normal'),y=yT+14;
  if(b==='riso'){Rf(x-2,y-1,4,1,v);Rf(x-2,y,4,1,v);Rf(x-1,y+1,2,1,'#E07A6A');Rf(x-1,y-1,2,1,'#FFFFFF')}
  else if(b==='sorri'){P(x-2,y-1,lb);Rf(x-1,y,2,1,lb);P(x+1,y-1,lb);if(rosto==='sapeca')P(x+2,y-2,lb);if(rosto==='covinha'){P(x-4,y-1,sk[0]);P(x+3,y-1,sk[0])}}
  else if(b==='aberta'){Rf(x-1,y-1,2,3,v);P(x-1,y+1,'#E07A6A')}else if(b==='o'){Rf(x-1,y-1,2,2,v)}else if(b==='bico'){Rf(x-1,y-1,2,2,lb);P(x-1,y,v)}
  else if(b==='forca'){Rf(x-2,y,4,1,v);P(x-1,y,'#FFFFFF');P(x,y,'#FFFFFF')}else if(b==='triste'){Rf(x-1,y-1,2,1,lb);P(x-2,y,lb);P(x+1,y,lb)}else Rf(x-1,y,2,1,lb)};
 const blush=bnMix(K.sk,'#F0604A',.36);
 if(frente){const e1=hx-7+mir*.5,e2=hx+4+mir*.5;Rf(hx-9,yT+13,2,1,blush);Rf(hx-8,yT+12,1,1,blush);Rf(hx+7,yT+13,2,1,blush);
  umOlho(e1,-1);umOlho(e2,1);P(hx-1+mir,yT+12,sk[0]);P(hx+mir,yT+12,sk[0]);
  if(K.barba&&K.barba!=='nenhuma'){const b=M();if(K.barba==='cheia'){for(let j=11;j<18;j++){const w=(BN_CABECA[j]||12);for(let i=0;i<w;i++){const x=Math.round(hx-w/2)+i;if(j<13&&i>2&&i<w-3)continue;b.add(id(x,yT+j))}}ret(b,hx-5,yT+17,10,1)}else if(K.barba==='cavanhaque'){ret(b,hx-3,yT+15,6,3);ret(b,hx-3,yT+13,6,1)}else{ret(b,hx-4,yT+13,8,1);P(0,0,0);ret(b,hx-5,yT+14,2,1);ret(b,hx+3,yT+14,2,1)}cam(b,hr,{sep:0})}
  boca(hx+mir*.6);
  if(rosto==='sardas'){for(const [a,b] of [[-7,13],[-5,14],[-4,12],[4,12],[5,14],[7,13]])P(hx+a,yT+b-(b===13?1:0),bnMix(K.sk,'#8A3A1A',.45))}
  if(rosto==='pinta')P(hx+4,yT+14,'#3A1A10')}
 else if(l){const ex=hx+4;P(hx+9,yT+11,sk[1]);P(hx+9,yT+12,sk[0]);Rf(hx+5,yT+13,2,1,blush);const rs=[ex,1];umOlho(rs[0],1);
  if(K.barba&&K.barba!=='nenhuma'){const b=M();if(K.barba==='cheia'){ret(b,hx-2,yT+11,3,3);ret(b,hx-1,yT+13,9,5);ret(b,hx+5,yT+12,4,1)}else if(K.barba==='cavanhaque'){ret(b,hx+4,yT+15,5,3)}else ret(b,hx+4,yT+13,5,1);cam(b,hr,{sep:0})}
  const v='#7A2E28',bb=p.boca||'normal',y=yT+14;if(bb==='riso'){Rf(hx+5,y-1,3,2,v);P(hx+6,y-1,'#FFFFFF')}else if(bb==='aberta'||bb==='o'){Rf(hx+6,y-1,2,2,v)}else if(bb==='bico'){P(hx+8,y,v);P(hx+9,y,bnMix(K.sk,'#A83A34',.5))}else if(bb==='forca'){Rf(hx+5,y,3,1,v);P(hx+6,y,'#FFFFFF')}else{Rf(hx+6,y,2,1,bnMix(K.sk,'#A83A34',.55));if(bb==='sorri'||rosto==='sorriso')P(hx+5,y-1,bnMix(K.sk,'#A83A34',.55))}
  if(rosto==='sardas'){P(hx+4,yT+13,bnMix(K.sk,'#8A3A1A',.45));P(hx+7,yT+12,bnMix(K.sk,'#8A3A1A',.45))}}
 // ---------- cabelo ----------
 if(cab!=='careca')bnCabelo();else if(!fundo)Rf(hx-(l?4:5),yT+1,4,1,sk[2]);
 function bnCabelo(){const m=M(),tira=(x,y)=>m.delete(id(Math.round(x),Math.round(y))),textura=(x,y,t,c)=>((x*3+y*5)%7===0?hr[2]:(x*5+y*3)%6===0?hr[0]:c);
  const cap0=(linha,lat)=>{// gorro de cabelo: arredondado, com a linha da testa em linha(x) e laterais até lat
   const top=M();eli(top,hx,yT+7,11.4,9.4);for(const k of top){const x=k%W-hx,y=(k/W|0)-yT;if(costas?y<=14:l?(x<-1?y<=Math.min(13,lat+3):x<2?y<=7:y<=linha(x)):(y<=linha(x)||(Math.abs(x)>=9&&y<=lat)))m.add(k)}};
  const reto=()=>4,lado=x=>4+(x>4?1:x<-6?2:x>0?0:-(x%3===0?1:0)),ondas=x=>4+((Math.round(x)%4+4)%4<2?1:0);
  let pt=null;
  switch(cab){
   case 'curto':cap0(lado,8);break;
   case 'franja':cap0(x=>6+((Math.round(x)%5+5)%5===0?0:1),14);break;
   case 'comprido':cap0(x=>Math.abs(x)<2?2:3+Math.abs(x)*.25,16);if(frente){ret(m,hx-11,yT+7,3,14+lag);ret(m,hx+9,yT+7,3,14+lag)}else ret(m,hx-(l?11:11),yT+7,l?11:22,(l?14:16)+lag);break;
   case 'ondulado':cap0(x=>x<-3?5:3+(x>6?2:0),15);for(let j=0;j<14+lag;j++){const o=j%4<2?0:1;if(frente){ret(m,hx-11-o,yT+7+j,4,1);ret(m,hx+8+o,yT+7+j,4,1)}else ret(m,hx-11-o,yT+7+j,(l?10:22)+o*(l?1:2),1)}break;
   case 'cacheado':cap0(ondas,11);for(let i=0;i<9;i++){const a=Math.PI*(1+i/8),x=hx+Math.cos(a)*10.5,y=yT+7+Math.sin(a)*8.6;eli(m,x,y,2.6,2.4)}if(!l)for(const s of [-1,1]){eli(m,hx+s*11,yT+8,2.2,2.4);eli(m,hx+s*11,yT+12,2.2,2.2)}else{eli(m,hx-9,yT+10,3,3);eli(m,hx-7,yT+14,3,2.4)}if(costas)for(let i=-9;i<=9;i+=4)eli(m,hx+i,yT+15,2.6,2.4);pt=textura;break;
   case 'rabo':cap0(x=>3+(x>3?1:0),7);if(l){eli(m,hx-11,yT+5,3,3);cap(m,hx-12,yT+6,hx-13-lag,yT+17,5,3)}else if(costas){eli(m,hx,yT+7,3.4,3);cap(m,hx,yT+8,hx+(lag?1:0),yT+22,6,3)}break;
   case 'coque':cap0(x=>3+(x>5?1:0),7);eli(m,hx-(l?6:0),yT-4,4.4,3.8);break;
   case 'tranca':cap0(x=>Math.abs(x)<1?2:4,9);if(costas)for(let j=0;j<14;j++)ret(m,hx-2+(j%4<2?0:1),yT+13+j,4,1);else for(let j=0;j<13;j++)ret(m,(l?hx-9:hx+8)+(j%4<2?0:1)-(l?lag:0),yT+10+j,4,1);pt=(x,y,t,c)=>y>yT+11&&(y%4===0)?hr[0]:c;break;
   case 'black':{eli(m,hx-(l?1:0),yT+4,14.5,12);for(const k of [...m]){const x=k%W-hx,y=(k/W|0)-yT;if(!costas&&(l?x>0&&y>3+(x<3?2:0):Math.abs(x)<9.5&&y>4-(Math.abs(x)>7?-1:0)))m.delete(k)}pt=textura;break}
   case 'crespo':cap0(x=>3,7);eli(m,hx-(l?1:0),yT+2,10.6,5);for(const k of [...m]){const x=k%W-hx,y=(k/W|0)-yT;if(!costas&&y>3&&(l?x>1:Math.abs(x)<9))m.delete(k)}pt=textura;break;
   case 'pufe':cap0(x=>3,6);for(const s of l?[-1]:[-1,1])eli(m,hx+s*(l?5:9),yT-2,5.2,5);pt=textura;break;
   case 'nago':cap0(x=>3,6);if(costas||l)for(let i=0;i<(l?3:6);i++)ret(m,hx-10+i*(l?3:4),yT+11,2,10+lag);else for(const s of [-1,1])for(let i=0;i<2;i++)ret(m,hx+s*(10+i*0)-(s<0?i*2:-i*2)-1,yT+8,2,11-i*2+lag);pt=(x,y,t,c)=>y<yT+7&&((x-hx+40)%4===0)?skE[1]:y%5===0&&y>yT+8?hr[0]:y===yT+17?'#F2C230':c;break;
   case 'dread':cap0(x=>3+(x%3===0?2:0),8);if(l)for(let i=0;i<4;i++)ret(m,hx-11+i*3,yT+7,2,11+(i%2)*2+lag);else if(costas)for(let i=-11;i<11;i+=3)ret(m,hx+i,yT+7,2,13+((i*i)%3)+lag);else for(const s of [-1,1]){ret(m,hx+(s<0?-12:10),yT+6,2,12+lag);ret(m,hx+(s<0?-9:8),yT+5,2,7)}pt=(x,y,t,c)=>(x-hx+60)%3===2?hr[0]:c;break;
   case 'maria':cap0(x=>4+(Math.abs(x)<1?-2:0),7);for(const s of l?[-1]:[-1,1]){eli(m,hx+s*(l?9:13),yT+8+lag,3.2,4.4);cap(m,hx+s*(l?9:13),yT+10,hx+s*(l?10:14),yT+16+lag,4,2)}break;
   case 'topete':cap0(x=>3,8);cap(m,hx-(l?-1:4),yT-1,hx+(l?7:5),yT-3,5,6);if(!l)eli(m,hx+3,yT-2,6,3);break;
   case 'degrade':eli(m,hx,yT+3,9.6,6);for(const k of [...m]){const x=k%W-hx,y=(k/W|0)-yT;if(costas?y>7:l?(x<-2?y>6:y>3):y>3)m.delete(k)}pt=textura;break;
   default:cap0(lado,8)}
  if(fundo){for(const k of [...m]){const x=k%W-hx,y=(k/W|0)-yT;if(y<3&&!(afro&&Math.abs(x)>9&&y>-1)&&!(cab==='pufe'))m.delete(k);if(cab==='pufe'&&y<3)m.delete(k)}}
  cam(m,hr,{pat:pt,sep:.78});
  if(!pt&&!fundo&&cab!=='degrade'){Rf(hx-(l?6:6),yT,5,1,hr[2]);Rf(hx-(l?7:8),yT+1,3,1,hr[2])}
  if(cab==='degrade'&&!costas&&!l)for(const s of [-1,1])for(let j=4;j<9;j++)for(let i=0;i<2;i++)if((i+j)%2)P(hx+(s<0?-10+i:8+i),yT+j,hr[1]);
  if((cab==='maria')&&!costas)for(const s of l?[-1]:[-1,1])Rf(hx+s*(l?9:12)-1,yT+4,3,2,'#E8405A');if((cab==='rabo'||cab==='tranca')&&(l||costas))Rf(cab==='rabo'?(l?hx-12:hx-2):(l?hx-9:hx-2),cab==='rabo'?yT+(l?5:9):yT+(l?21:25),4,1,'#E8405A');
  if(l&&!['black','comprido','ondulado','dread'].includes(cab)){Rf(hx-1,yT+9,2,3,sk[1]);P(hx-1,yT+10,sk[0]);P(hx,yT+11,sk[0])}}
 // ---------- acessórios do rosto ----------
 if(K.aces==='oculos'&&!costas){const o='#2A2A30',v='rgba',a=l?[[hx+3]]:[[hx-8],[hx+3]];for(const [x] of a){Rf(x,oy-1,5,1,o);Rf(x,oy+4,5,1,o);Rf(x,oy,1,4,o);Rf(x+4,oy,1,4,o);P(x+1,oy,'#D8F0FF')}if(!l)Rf(hx-3,oy+1,6,1,o);else Rf(hx-2,oy+1,5,1,o)}
 if(K.aces==='brinco'&&!costas){if(l)P(hx-1,yT+13,'#F6D048');else{P(hx-11,yT+13,'#F6D048');P(hx+11,yT+13,'#F6D048')}}
 // ---------- chapéu ----------
 if(K.ch&&K.ch!=='nenhum')bnChapeu();
 function bnChapeu(){const c=BON_CHAP[K.ch]||['#C8302A','#8A1E1A'],r=[c[1],c[0],bnMix(bonTom(c[0],1.12,8),'#FFFFFF',.15)],y=yT+(p.chy||0),aba=(rx,ry,yy=y+3)=>{const m=eli(M(),hx,yy,rx,ry);return m},copa=(w,h,yy,arr=1)=>{const m=M();for(let j=0;j<h;j++){const q=j===0?w-4*arr:j===1?w-2*arr:w;ret(m,hx-q/2,yy+j,q,1)}return m},palha=(x,yy,t,q)=>(x+yy*2)%5===0?bonTom(q,.9):q;
  switch(K.ch){
   case 'palha':cam(aba(15,2.6),r,{pat:palha});cam(copa(16,9,y-6),r,{pat:palha,sep:.8});Rf(hx-8,y+1,16,2,c[2]);Rf(hx+6,y+1,2,2,bonTom(c[2],.7));break;
   case 'roca':{const m=aba(18,3,y+3.5);for(let i=-18;i<18;i+=5)m.delete(id(hx+i,y+3));cam(m,r,{pat:palha});cam(copa(16,8,y-5),r,{pat:palha,sep:.8});Rf(hx-8,y+1,16,2,c[2]);P(hx-19,y+4,c[1]);P(hx+19,y+3,c[1]);if(!costas){P(hx+5,y,'#F8E060');P(hx+4,y+1,'#FFFFFF');P(hx+6,y+1,'#FFFFFF');P(hx+5,y+2,'#FFFFFF')}break}
   case 'explorador':case 'guarda':cam(aba(15,2.4),r);cam(copa(15,8,y-5),r,{sep:.8});Rf(hx-7.5,y+1,15,2,c[2]);if(K.ch==='guarda'&&!costas){P(hx,y-1,'#F6D048');P(hx,y-2,'#F6D048')}break;
   case 'couro':cam(aba(15,2.2),r);P(hx-15,y+1,c[0]);P(hx+15,y+1,c[0]);{const m=copa(15,9,y-6);m.delete(id(hx,y-6));cam(m,r,{sep:.8})}Rf(hx-7.5,y+1,15,2,c[2]);break;
   case 'sertanejo':{// chapéu de vaqueiro: copa redonda, aba curta virada, pespontos claros
    cam(copa(18,8,y-4),r);const m=M();for(let i=-13;i<=13;i++)ret(m,hx+i,y+2-Math.round(Math.abs(i)>10?2:Math.abs(i)>7?1:0)+(l&&i>6?-1:0),1,3);cam(m,r,{sep:.72});for(let i=-12;i<=12;i+=3)P(hx+i,y+3-(Math.abs(i)>10?2:Math.abs(i)>7?1:0),c[2]);if(!costas){for(const [a,b] of [[0,-2],[-1,-1],[1,-1],[0,0]])P(hx+a+(l?4:0),y+b,c[2])}for(let i=-7;i<8;i+=3)P(hx+i,y-3,c[2]);if(frente){P(hx-10,yT+15,c[1]);P(hx+9,yT+15,c[1])}break}
   case 'caranda':cam(aba(16.5,2.4),r,{pat:palha});cam(copa(15,7,y-4,.5),r,{pat:palha,sep:.8});Rf(hx-7.5,y+1,15,2,c[2]);break;
   case 'boina':{const m=eli(M(),hx-(l?2:1),y+.5,13,3.6);ret(m,hx-9,y+2,18,2);cam(m,r);P(hx-2,y-3,c[1]);break}
   case 'turbante':{const m=copa(22,9,y-5);eli(m,hx+(l?2:0),y-6,5,3.4);cam(m,r,{pat:(x,yy,t,q)=>{const k=F1(x,yy);return (x-yy+80)%7===0?bonTom(q,.82):k===0?'#F8D848':k===5?'#FFFFFF':k===10?'#3E9A4A':q}});break}
   case 'pescador':{const m=M();for(let j=0;j<11;j++){const w=6+j*2.9;ret(m,hx-w/2,y-7+j,w,1)}cam(m,r,{pat:(x,yy,t,q)=>yy%3===0?bonTom(q,.88):q});break}
   case 'gorro':{const m=copa(21,9,y-5);cam(m,r,{pat:(x,yy,t,q)=>yy===y-1||yy===y-2?((x%3)?c[2]:q):q});cam(ret(M(),hx-11,y+2,22,3),[c[1],bonTom(c[0],.9),c[0]],{pat:(x,yy,t,q)=>x%2?q:bonTom(q,.86),sep:.8});cam(eli(M(),hx,y-7,3,2.6),bnRampa(c[2]));break}
   case 'bone':{const m=copa(21,8,y-4);cam(m,r);if(frente)cam(eli(M(),hx,y+4,9,1.8),[bonTom(c[1],.8),c[1],c[0]]);else if(l)cam(ret(M(),hx+7,y+3,9,2),[bonTom(c[1],.8),c[1],c[0]]);else Rf(hx-3,y+1,6,2,bonTom(c[1],.7));if(frente){Rf(hx-2,y-1,4,3,'#FFFFFF');P(hx,y,'#3E8A44')}break}
   case 'bucket':{const m=copa(19,8,y-4);cam(m,r);const q=M();for(let j=0;j<3;j++)ret(q,hx-11-j,y+2+j,22+j*2,1);cam(q,r,{sep:.8});break}
   case 'lenco':{const m=copa(22,8,y-3);if(l)cap(m,hx-10,y+4,hx-13,y+9,4,2);if(costas)cap(m,hx,y+4,hx,y+11,6,3);cam(m,r,{pat:(x,yy,t,q)=>(x*2+yy*3)%9===0?'#F8E8C8':q});break}
   case 'tiara':for(let i=-9;i<=9;i+=3){const a=y+2+Math.round(Math.abs(i)*.18);Rf(hx+i-1,a,2,2,['#F070A0','#F6D048','#FFFFFF','#E8642A'][((i+9)/3)%4|0]);P(hx+i+1,a+1,'#3E9A4A')}break;
   case 'viseira':Rf(hx-10,y+2,l?19:20,2,c[0]);Rf(hx-10,y+3,l?19:20,1,c[1]);if(frente)cam(eli(M(),hx,y+5,9,1.6),r);else if(l)cam(ret(M(),hx+7,y+3,8,2),r);break;
   default:cam(copa(20,7,y-4),r)}}
 if(K.aces==='flor'){const x=hx+(l?-3:costas?-8:8),y=yT+4;for(const [a,b] of [[0,-2],[0,2],[-2,0],[2,0],[-1,-1],[1,1],[1,-1],[-1,1]])P(x+a,y+b,'#F0508A');P(x,y,'#F6D048');P(x+3,y+2,'#3E9A4A')}
 // ---------- por cima: braço que sobe, braço da frente (de lado) e ferramenta ----------
 if(l){if(sobe(p.a))mA=braco(p.a,-1,true);if(p.prop&&p.prop.m==='a')prop();mB=braco(p.b||BRP,1,false);if(p.prop&&p.prop.m!=='a')prop()}
 else if(!atrasA){if(depoisA)mA=braco(p.a,-1);if(depoisB)mB=braco(p.b,1);if(p.prop&&(p.prop.m==='topo'||(p.prop.m==='b'?depoisB:depoisA)))prop()}
 function bnProp(q,h){const t=q.t,[x,y]=h||[hx,yT],D=l?1:0,linha=(x0,y0,x1,y1,w,cor)=>cam(cap(M(),x0,y0,x1,y1,w),bnRampa(cor),{sep:.75}),av=(a,n)=>l?[Math.cos(a)*n,Math.sin(a)*n]:[-Math.cos(a)*n*.28,Math.sin(a)*n*(a>0?1.35:1)];
  if(t==='regador'){const bx=x+(q.solto?0:l?3:costas?0:1),by=y+(q.solto?4:1),m=ret(M(),bx-4,by-2,8,7);cam(m,bnRampa('#4A8AD0'));Rf(bx-3,by-1,6,1,'#A8D4F4');if(l){linha(bx+4,by+2,bx+10,by-2+q.ang*5,2,'#4A8AD0');cam(ret(M(),bx+9,by-4+q.ang*5,3,4),bnRampa('#C8D4DC'))}else if(!costas){linha(bx-3,by+3,bx-8,by+3+q.ang*8,2,'#4A8AD0');cam(ret(M(),bx-11,by+2+q.ang*8,4,3),bnRampa('#C8D4DC'))}Rf(bx-3,by-4,6,1,'#2E5E98');P(bx-4,by-3,'#2E5E98');P(bx+3,by-3,'#2E5E98')}
  else if(t==='enxada'||t==='facao'){const [vx,vy]=av(q.ang,t==='enxada'?17:12),ca=[-vx*.35,-vy*.35];if(t==='enxada'){linha(x+ca[0],y+ca[1],x+vx,y+vy,2,'#9A6230');const nx=l?-Math.sin(q.ang):0,ny=l?Math.cos(q.ang):1;cam(cap(cap(M(),x+vx,y+vy,x+vx+nx*4,y+vy+ny*4,3.4),x+vx-(l?0:2),y+vy+ny*2,x+vx+nx*5+(l?0:2),y+vy+ny*4,3),bnRampa('#AEB6BE'))}else{linha(x-vx*.1,y-vy*.1,x+vx*.25,y+vy*.25,2.4,'#6A3E1E');linha(x+vx*.3,y+vy*.3,x+vx,y+vy,3,'#C4CCD2')}}
  else if(t==='cavadeira'){const X=x+(l?2:costas?0:1);for(const d of [-1.6,1.6])linha(X+d,y-9,X+d,y+8,2,'#9A6230');cam(cap(cap(M(),X-2,y+8,X-1,y+13,3),X+2,y+8,X+1,y+13,3),bnRampa('#AEB6BE'))}
  else if(t==='saquinho'){const m=ret(M(),x-3,y-1,7,7);ret(m,x-2,y-3,5,1);cam(m,bnRampa('#D8B888'));Rf(x-2,y-2,5,1,'#A8402A');P(x,y+2,'#6A8A3A');P(x+1,y+1,'#6A8A3A')}
  else if(t==='cesto'){const m=eli(M(),x+(l?2:-1),y+3,5,3.4);cam(m,bnRampa('#C08A48'),{pat:(a,b,s,c)=>(a+b)%2?c:bonTom(c,.85)});Rf(x-4+(l?2:-1),y,9,1,'#E0B070');if(!q.vazio)for(const [a,c] of [[-2,'#E8502A'],[0,'#F2C230'],[2,'#8AC040']])Rf(x+a+(l?2:-1),y-1,2,1,c)}
  else if(t==='ombro'){const d=l?-1:1;linha(x+(l?3:-1),y+3,x+(l?-11:3),y-(l?6:13),2,'#9A6230');cam(ret(M(),x+(l?-15:0),y-(l?8:15),l?4:7,l?6:3),bnRampa('#AEB6BE'))}
  else if(t==='sacola'){cam(ret(M(),x-3,y+2,7,7),bnRampa('#D8402A'));Rf(x-2,y,1,2,'#8A1E1A');Rf(x+2,y,1,2,'#8A1E1A');Rf(x-1,y-1,3,3,'#5AA83E')}
  else if(t==='caixote'&&!q.nada){const Y=yT-(K.ch&&K.ch!=='nenhum'?8:3)-(afro&&!fundo?6:0)-7,X=hx-10+(l?1:0);for(let i=0;i<4;i++){const sx=X+3+i*5;Rf(sx,Y-5,1,5,'#5A8A3A');cam(eli(M(),sx-1.5,Y-5+(i%2),1.8,1.2),bnRampa('#4E9A3C'),{sep:.8});cam(eli(M(),sx+2,Y-7+(i%2),1.8,1.2),bnRampa('#6CB848'),{sep:.8})}cam(ret(M(),X,Y,21,7),bnRampa('#B07A40'));Rf(X+1,Y+3,19,1,'#7A4E24');for(const i of [4,10,16])Rf(X+i,Y+1,1,5,'#8A5A2A')}
  else if(t==='vassoura'){const [vx,vy]=l?[Math.sin(q.ang)*6+2,14]:[Math.sin(q.ang)*8,14];linha(x-vx*.5,y-7,x+vx*.8,y+vy*.7,2,'#9A6230');cam(cap(M(),x+vx*.8,y+vy*.7,x+vx,y+vy,4,6),bnRampa('#D8B050'))}
  else if(t==='jornal'){const X=l?x-1:hx-7;cam(ret(M(),X,y-5,l?6:14,9),bnRampa('#F0ECE0'),{pat:(a,b,s,c)=>b%2===0&&a%5?bonTom(c,.82):c});if(!l)Rf(hx,y-5,1,9,'#8A8678')}
  else if(t==='mao'&&USO_T.t){const T=USO_T.t;if(T==='lupa'){linha(x,y,x+(l?2:-1),y+3,2,'#6A3E1E');const m=eli(M(),x+(l?4:-2),y-3,3.6,3.6);cam(m,bnRampa('#BFE8FF'));for(const k of m)if(!m.has(k+1)||!m.has(k-1)||!m.has(k+W)||!m.has(k-W))g[k]='#4A3A2A'}
   else if(T==='rede'){const u=l?1:-1;linha(x-u*2,y+4,x+u*6,y-8,2,'#9A6230');const m=eli(M(),x+u*9,y-12,5,4.4);for(const k of m){const a=k%W,b=k/W|0;if((a+b)%2===0||!m.has(k+1)||!m.has(k-1)||!m.has(k+W)||!m.has(k-W))g[k]=(!m.has(k+1)||!m.has(k-1)||!m.has(k+W)||!m.has(k-W))?'#6A4A2A':'#F4F0E4'}}
   else if(T==='tesoura'){linha(x,y,x+(l?7:-4),y+(f%2?-1:3),2,'#C4CCD2');linha(x,y+1,x+(l?7:-4),y+(f%2?4:3),2,'#AEB6BE');Rf(x-1,y,2,2,'#E8402A')}
   else if(T==='martelo'){linha(x,y,x+(l?6:-1),y-6,2,'#9A6230');cam(ret(M(),x+(l?4:-5),y-9,7,4),bnRampa('#8A929A'))}
   else if(T==='peneira'){cam(eli(M(),x+(l?3:-1)+(f%2?1:-1),y+1,8,2.4),bnRampa('#D0A860'),{pat:(a,b,s,c)=>(a+b)%2?c:bonTom(c,.8)})}
   else if(T==='rocadeira'){linha(x-4,y-4,x+(l?14:-8),y+(l?8:12),2,'#E8742A');cam(eli(M(),x+(l?15:-9),y+(l?9:13),4.6,1.6),bnRampa('#AEB6BE'));cam(ret(M(),x-7,y-7,5,5),bnRampa('#D8402A'))}}}
 // ---------- suor, nota, grãos ----------
 if(p.suor!=null&&p.suor!==false){const k=p.suor%8;for(const [a,b] of l?[[-11,k]]:[[12,k],[-13,(k+4)%8]]){P(hx+a,yT+2+b,'#8AD0F4');P(hx+a,yT+3+b,'#5AAEE0')}}
 if(p.nota!=null){const X=hx+(l?14:14)+p.nota%2,Y=yT+4-p.nota*2;P(X,Y,'#FFF4C8');P(X-1,Y,'#FFF4C8');P(X,Y-1,'#FFF4C8');P(X,Y-2,'#FFF4C8');P(X,Y-3,'#FFF4C8');P(X+1,Y-3,'#FFF4C8')}
 if(p.graos&&mB){for(let i=0;i<6;i++)P(mB[0]+(l?3+i*1.7:(-5+i*2)),mB[1]+1+(p.graos-3)*4+((i*5)%4),i%2?'#C89A50':'#7A4E24')}
 if(p.fruto&&mB){Rf(mB[0]-1,mB[1]-2,3,3,'#E8502A');P(mB[0]-1,mB[1]-2,'#FFB090')}
 // ---------- contorno ----------
 const out=g.slice();for(let y=0;y<H;y++)for(let x=0;x<W;x++){const k=y*W+x;if(g[k])continue;let v=null;for(const [a,b] of [[0,1],[0,-1],[1,0],[-1,0]]){if(!dentro(x+a,y+b))continue;const c=g[id(x+a,y+b)];if(c){v=c;if(b===-1)break}}if(v)out[k]=bnMix(bonTom(v,.32),'#1E0E1A',.25)}
 const cv=document.createElement('canvas');cv.width=W;cv.height=H;const c2=cv.getContext('2d'),im=c2.createImageData(W,H);for(let i=0;i<out.length;i++){const c=out[i];if(!c)continue;const q=bonHex(c);im.data[i*4]=q[0];im.data[i*4+1]=q[1];im.data[i*4+2]=q[2];im.data[i*4+3]=255}c2.putImageData(im,0,0);return cv}
const cache=new Map(),CH={palha:'roca'};
raiz.PradBoneco=function(L,x,dir,anim,f,mv){x=x||{};const an=anim.split('+')[0],n=BN_ANIM[an]?BN_ANIM[an].n:1;f=((f|0)%n+n)%n;const d=dir==='left'?'right':dir,k=[d,anim,f,mv?1:0,L.sk,L.hc,L.cab,L.cam,L.ch,L.tipo,L.bc,L.corpo,x.velho,x.barba,x.oculos].join('|');let c=cache.get(k);
 if(!c){if(cache.size>1500)cache.clear();const K={sk:L.sk,hc:L.hc,cab:L.cab||'curto',cam:L.cam,ch:L.ch||'nenhum',tipo:L.tipo||'calca',bc:L.bc||'#3A5A88',sap:'#5A3418',barba:x.barba||'nenhuma',rosto:'normal',aces:x.oculos?'oculos':'nenhum',corpo:L.corpo||'medio',olhos:'#3a2414'};USO_T.t='tesoura';c=bnDesenha(K,d,anim,f,mv,false);cache.set(k,c)}return c};
raiz.PradBoneco.ANIM=BN_ANIM;raiz.PradBoneco.M=BN;
})(typeof self!=="undefined"?self:this);
