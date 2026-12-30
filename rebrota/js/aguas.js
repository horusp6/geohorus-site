"use strict";
/* ---------- áreas novas com água e margens arredondadas (1.16.0) ----------
   Pedido do Paulo (27/12/2026): áreas maiores e mais lugares com água para explorar.
   1. Quatro lugares novos: Praia dos Arrecifes (sul da restinga), Manguezal (depois da praia, volta pela restinga),
      Riacho das Piabas (leste da capoeira) e Lagoa do Sertão (leste da Pedra Pintada).
   2. Chãos novos: 'z' água rasa (dá para andar), 'x' arrecife, 'y' lama do mangue.
   3. Margens arredondadas: pxfBorda passa a misturar os chãos vizinhos ponto a ponto (curva suave em vez do degrau do quadrado),
      com faixa rasa na beira da água. Chão feito por gente (canteiro, piso, brita) continua reto.
   4. Maré: baixa por seis horas, em hora que muda com o dia; é quando as poças dos arrecifes aparecem. */

/* ===== chãos novos ===== */
Object.assign(CHAO_NOVO,{z:[['zr0','zr0','zr1','zr2','zr3']],x:[['xr0','xr0','xr1','xr2','xr3']],y:[['yl0','yl0','yl1','yl2','yl3']]});
// praia: um galhinho aqui e ali, não um a cada passo
{const f0=pxfTileCh;pxfTileCh=function(ch,x,y){const r=f0(ch,x,y);const la=TSF['chao-mata']&&TSF['chao-mata'].la0;return la&&(r==='r6c1'||r==='r6c2'&&H2(x+3,y*5)%4)?'la'+H2(y,x*3)%4:r}}
Object.assign(PRIO_CHAO,{z:1.1,x:2.1,y:2.2});Object.assign(LENTO,{z:.72,y:.72});Object.assign(COR_TILE,{z:'#8CDCD8',x:'#C09A6A',y:'#75675A'});
{const dte=drawTileExtra;drawTileExtra=function(c,ch,x,y,X,Y,h,a,b){if(!'zxy'.includes(ch))return dte(c,ch,x,y,X,Y,h,a,b);
 const [f,cs]={z:['#7FD6D2',['#A8ECE4','#6CC8C8']],x:['#B98F62',['#8A6844','#D0AA7C','#6A8A4A']],y:['#6E6156',['#574B42','#85776A']]}[ch];R(c,f,X,Y,TS,TS);for(let k=0;k<5;k++){const q=H(x*9+k,y*5+k*3);R(c,cs[k%cs.length],X+q%13,Y+(q>>5)%15,ch==='z'?4:2,1)}}}
let AGUA_TILES=false;
function aguaTiles(){if(AGUA_TILES||!TSF_OK)return;AGUA_TILES=true;const P=TSF['chao-mata'],r=mulberry(1616),q=n=>Math.floor(r()*n);
 const faz=(nome,base,f)=>{for(let v=0;v<4;v++){const c=document.createElement('canvas');c.width=c.height=32;const x=c.getContext('2d');R(x,base,0,0,32,32);f(x,v);P[nome+v]=c}};
 faz('zr','#7FD6D2',(x,v)=>{for(let i=0;i<4;i++)R(x,'#8EDFDA',q(26),q(31),5,1);for(let i=0;i<v;i++){const X=2+q(22),Y=3+q(26);R(x,'#C4F4EE',X,Y,4,1);R(x,'#C4F4EE',X-1,Y+1,1,1);R(x,'#C4F4EE',X+4,Y+1,1,1)}if(v===3)for(let i=0;i<3;i++)R(x,'#D8C890',q(30),q(30),2,1)});
 faz('xr','#B98F62',(x,v)=>{for(let i=0;i<9;i++)R(x,i%2?'#C59C6E':'#AC8357',q(28),q(31),3,1);for(let i=0;i<v+1;i++){const X=3+q(24),Y=3+q(24);R(x,'#8A6844',X,Y,4,2);R(x,'#75563A',X+1,Y,2,1);R(x,'#D0AA7C',X,Y+2,4,1)}if(v>1)for(let i=0;i<4;i++){const X=q(28),Y=q(29);R(x,'#7A9A4E',X,Y,3,2);R(x,'#95B25E',X+1,Y,1,1)}});
 faz('yl','#6E6156',(x,v)=>{for(let i=0;i<9;i++)R(x,i%2?'#766A5E':'#665A50',q(26),q(31),4,1);for(let i=0;i<v;i++){const X=3+q(25),Y=4+q(24);R(x,'#443A34',X,Y,3,2);R(x,'#857767',X-1,Y+2,1,1);R(x,'#857767',X+3,Y+1,1,1)}if(v===3){R(x,'#8FA3A0',8,20,9,1);R(x,'#8FA3A0',10,21,5,1)}})}
{const f0=pxfFundo;pxfFundo=function(b){aguaTiles();return f0(b)}}

/* ===== margens arredondadas ===== */
// chão feito por gente e cenas construídas continuam com a borda reta de antes
const BORDA_RETA=new Set(['viveiro','terreno','agro','sitio','vila','vivnpc','escolaprad','casa','galpaoint','museu']),RETO='SDaZRFHKXQYb';
const BS={im:null,ov:null,ox:null,cv2:null},BM=new Map(),B1=new Float32Array(33*8),B2=new Float32Array(33*8),BW=new Float32Array(8);
// ondulação contínua no mundo: a curva de um quadrado emenda na do vizinho. sen(a+b) é montado por linha e coluna, para não calcular seno ponto a ponto
const ONDAS=[[.17,.11,0],[.41,-.23,1.7],[-.09,.19,.8],[.29,.37,0]];
function bordaMascara(x,y,rk,agua,N){const M=new Uint8Array(33*33),S=new Uint8Array(33*33),w=BW;
 for(let i=0;i<33;i++)for(let k=0;k<4;k++){const [a,b,f]=ONDAS[k],A=(x*32+i)*a+f,B=(y*32+i)*b;B1[i*8+k]=Math.sin(A);B1[i*8+k+4]=Math.cos(A);B2[i*8+k]=Math.sin(B);B2[i*8+k+4]=Math.cos(B)}
 for(let j=0;j<33;j++)for(let i=0;i<33;i++){const p=i*8,q=j*8,o=k=>B1[p+k]*B2[q+k+4]+B1[p+k+4]*B2[q+k];
  const u=(i+.5)/32-.5+.11*o(0)+.06*o(1),v=(j+.5)/32-.5+.11*o(2)+.06*o(3);
  const sx=u<0?-1:1,sy=v<0?-1:1,au=Math.min(1,Math.abs(u)),av=Math.min(1,Math.abs(v));for(let k=0;k<N;k++)w[k]=0;
  w[rk[4]]+=(1-au)*(1-av);w[rk[4+sx]]+=au*(1-av);w[rk[4+3*sy]]+=(1-au)*av;w[rk[4+3*sy+sx]]+=au*av;
  let ac=0,r=0;for(let k=N-1;k>=0;k--){ac+=w[k];if(ac>.5||k===0){r=k;break}}
  let ag=0;for(let k=0;k<N;k++)if(agua[k])ag+=w[k];M[j*33+i]=r;S[j*33+i]=ag*200}
 return [M,S]}
{const pb0=pxfBorda;pxfBorda=function(c,sc,x,y){const W=sc.W,Hh=sc.H,t=sc.t,ch=t[y*W+x];
 if(BORDA_RETA.has(sc.nome))return pb0(c,sc,x,y);if(!CHAO_NOVO[ch])return;
 // vizinhança 3×3 (ponte, árvore da borda e fora do mapa contam como o próprio chão)
 const L=[];let igual=true;for(let dy=-1;dy<2;dy++)for(let dx=-1;dx<2;dx++){const nx=x+dx,ny=y+dy;let n=nx<0||ny<0||nx>=W||ny>=Hh?ch:t[ny*W+nx];if(!CHAO_NOVO[n]||PRIO_CHAO[n]==null)n=ch;if(n!==ch){igual=false;if(RETO.includes(n))return pb0(c,sc,x,y)}L.push(n)}
 if(igual)return;
 const ord=[...new Set(L)].sort((a,b)=>PRIO_CHAO[a]-PRIO_CHAO[b]||(a<b?-1:1)),N=ord.length,rk=L.map(n=>ord.indexOf(n)),agua=ord.map(n=>'wo'.includes(n)?2:n==='z'?1:0);
 if(!BS.cv2){BS.cv2=document.createElement('canvas');BS.cv2.width=BS.cv2.height=32;BS.ox=BS.cv2.getContext('2d');BS.im=BS.ox.createImageData(32,32);BS.ov=BS.ox.createImageData(32,32)}
 // a máscara (dono de cada ponto e quanto há de água) só depende do lugar e dos vizinhos: fica guardada para a próxima visita
 const ck=x+','+y+','+L.join('');let G0=BM.get(ck);if(!G0){if(BM.size>6000)BM.clear();G0=bordaMascara(x,y,rk,agua,N);BM.set(ck,G0)}const [M,S]=G0;
 const fundo=rk[4]===0;if(!fundo)pxfDesenhaTile(c,ord[0],x,y);
 const im=BS.im.data;
 for(let k=1;k<N;k++){let tem=0;for(let j=0;j<32;j++)for(let i=0;i<32;i++){const o=(j*32+i)*4,q=M[j*33+i]>=k?255:0;im[o]=im[o+1]=im[o+2]=0;im[o+3]=q;if(q)tem=1}if(!tem)continue;
  // a peça do chão é montada num canvas à parte (com véu e espelhamento) e só então recortada pela máscara
  BS.ox.setTransform(2,0,0,2,-x*32,-y*32);pxfDesenhaTile(BS.ox,ord[k],x,y);BS.ox.setTransform(1,0,0,1,0,0);
  PXF_TX.globalCompositeOperation='source-over';PXF_TX.clearRect(0,0,32,32);PXF_TX.putImageData(BS.im,0,0);PXF_TX.globalCompositeOperation='source-in';PXF_TX.drawImage(BS.cv2,0,0);PXF_TX.globalCompositeOperation='source-over';c.drawImage(PXF_TMP,x*TS,y*TS,TS,TS)}
 // contorno fino, faixa rasa na água e areia molhada
 const ov=BS.ov.data;ov.fill(0);const poe=(o,r,g,b,a)=>{ov[o]=r;ov[o+1]=g;ov[o+2]=b;ov[o+3]=a};
 for(let j=0;j<32;j++)for(let i=0;i<32;i++){const m=M[j*33+i],o=(j*32+i)*4,s=S[j*33+i],a=agua[m],d=M[j*33+i+1],b=M[(j+1)*33+i],n=ord[m];
  if(a===2&&s<172&&s>80)poe(o,150,226,226,s<124?120:s<148?70:34);else if(!a&&s>60)poe(o,60,38,16,n==='x'?60:s>84?64:30);
  if(d!==m||b!==m){const q=d!==m?d:b;if(agua[q]&&!a||a&&!agua[q])poe(o,236,252,255,190);else if(!a&&PRIO_CHAO[ord[q]]!==PRIO_CHAO[n])poe(o,40,30,10,58)}}
 BS.ox.clearRect(0,0,32,32);BS.ox.putImageData(BS.ov,0,0);c.drawImage(BS.cv2,x*TS,y*TS,TS,TS)}}

/* ===== maré ===== */
const mareIni=d=>[7,9,11][((d%3)+3)%3],mareBaixa=()=>!!G&&G.hora>=mareIni(G.dia)*60&&G.hora<(mareIni(G.dia)+6)*60;
const mareTxt=()=>{const a=mareIni(G.dia);return mareBaixa()?`Maré baixa até as ${a+6}h: as poças estão abertas.`:G.hora<a*60?`Maré alta. Ela baixa às ${a}h.`:`Maré alta. Amanhã ela baixa às ${mareIni(G.dia+1)}h.`};

/* ===== peças de cenário (pxfObj desenha a peça 2× e a baixa no modo clássico) ===== */
const pecaDeco=(folha,ids,dy=0)=>(c,o,X,Y,cx,gy,v)=>pxfObj(c,folha,ids[(v||0)%ids.length],cx,gy+dy);
Object.assign(DECO_EXTRA,{
 seixo:pecaDeco('chao-agua',['r5c1','r5c4','r5c1','r6c8']),pedrarrecife:pecaDeco('chao-agua',['r5c2','r5c7','r5c8','r5c2']),pedrario:pecaDeco('chao-agua',['r5c5','r5c6','r5c3','r5c8']),
 ninfeia:pecaDeco('chao-agua',['r6c1']),junco:pecaDeco('chao-agua',['r6c2']),samamb:pecaDeco('chao-agua',['r6c3']),salsapraia:pecaDeco('chao-agua',['r6c4']),
 coqueiro:pecaDeco('avulsos',['coqueiro','coqueiro2','coqueiro','coqueiro2']),jangada:pecaDeco('avulsos',['jangada']),canoam:pecaDeco('avulsos',['canoamangue'])});
SEM_SOMBRA.add('seixo');SEM_SOMBRA.add('ninfeia');SEM_SOMBRA.add('salsapraia');SEM_SOMBRA.add('samamb');
// estas peças desenham direto na tela (sem o cache com contorno do drawDeco): têm contorno próprio e a versão 2×
const DECO_PECA=new Set(['seixo','pedrarrecife','pedrario','ninfeia','junco','samamb','salsapraia','coqueiro','jangada','canoam']);
{const dd0=drawDeco;drawDeco=function(c,o,t){if(!DECO_PECA.has(o.tipo)&&!(o.tipo==='pedra'&&PXF.on&&TSF_OK))return dd0(c,o,t);const X=o.x*TS,Y=o.y*TS,cx=X+o.w*8,gy=Y+o.h*TS;
  if(o.tipo==='pedra'){const q=scene.nome,seco=/caatinga|cerrado|pedra|lagoa|restinga/.test(q);return pxfObj(c,'chao-agua',seco?['r5c1','r6c7','r6c8','r5c1'][(o.v||0)%4]:['r5c3','r5c5','r5c6','r5c3'][(o.v||0)%4],cx,gy)}
  const dx=o.tipo==='coqueiro'&&typeof forcaVento==='function'?Math.round(Math.sin(t*1.1+o.x)*forcaVento()*1)/2:0;DECO_EXTRA[o.tipo](c,o,X,Y,cx+dx,gy,o.v)}}

/* ===== os quatro lugares ===== */
Object.assign(ETAPAS,{
 praia:{mae:'restinga',n:'Praia dos Arrecifes',txt:'Arrecifes de arenito são faixas de areia que viraram pedra na beira do mar do Nordeste. Quando a maré baixa, a água fica presa nos buracos e forma poças cheias de vida: peixinhos, ouriços, polvos e corais. Olhe sem tirar nada do lugar.'},
 mangue:{mae:'restinga',n:'Manguezal',txt:'O manguezal fica onde o rio encontra o mar. As raízes altas do mangue-vermelho seguram a lama e escondem filhotes de peixe, caranguejo e camarão. É berçário do mar e Área de Preservação Permanente em toda a sua extensão (Lei 12.651/2012).'},
 riacho:{mae:'mata',n:'Riacho das Piabas',txt:'Um riacho limpo que desce entre pedras. A mata na beira (mata ciliar) dá sombra, segura o barranco e derruba frutos e insetos que alimentam os peixes. Onde ela sumiu, o barranco desaba e a água fica barrenta.'},
 lagoa:{mae:'caatinga',n:'Lagoa do Sertão',txt:'Lagoa rasa que enche nas chuvas e encolhe na seca. No sertão, água parada junta bicho de longe: garça, sapo, abelha, gado. Nas poças que secam vivem os peixes-das-nuvens, que passam a seca dentro do ovo, enterrados na lama.'}});
for(const k of ['praia','mangue','riacho','lagoa'])NOME_CENA[k]=ETAPAS[k].n;
Object.assign(ESTILO_BORDA,{praia:'restinga',lagoa:'caatinga'});
const AG_ENTRADA={praia:[38.9,1.3,'down'],mangue:[1.4,21.6,'right'],riacho:[1.4,20.6,'right'],lagoa:[1.4,17.6,'right']};
const agIr=(z,x,y,d)=>{irZona(z,x,y,d);const E=ETAPAS[z];if(!E||z in ZONAS)return;G.etapas=G.etapas||{};if(G.etapas[z]==null){G.etapas[z]=G.dia+1;ganhaXP(30);sfx('nivel');log(`Descobriu: ${E.n}.`,'good');toast(`Lugar novo: ${E.n}! Leia a placa para saber mais.`,5000)}};
const agRec=(sc,ab=[])=>{const r0=sc.recalc;sc.recalc=()=>{r0();for(const [x,y] of ab)sc.solid[y*sc.W+x]=0;if(sc.mais)sc.mais()};sc.recalc()};
// limpa um retângulo de objetos e põe um chão (para portas de saída e clareiras)
const agAbre=(sc,x0,y0,x1,y1,ch)=>{for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++)sc.t[y*sc.W+x]=ch;limpaArea(sc,x0-1,y0-1,x1+1,y1+1)};

// trilha em curva (passa pelos pontos, sem canto de escada); sobre a água vira ponte
function trilhaCurva(sc,pts,ch='e',raio=1.05,ponte=true){const {W,H,t}=sc,tr=sc._trilha=sc._trilha||new Set(),P=[pts[0],...pts,pts[pts.length-1]],era=t.slice();
 for(let k=1;k<P.length-2;k++){const [a,b,c,d]=[P[k-1],P[k],P[k+1],P[k+2]],n=Math.ceil(Math.hypot(c[0]-b[0],c[1]-b[1])*4);
  for(let i=0;i<=n;i++){const u=i/n,f=j=>.5*(2*b[j]+(c[j]-a[j])*u+(2*a[j]-5*b[j]+4*c[j]-d[j])*u*u+(3*b[j]-a[j]-3*c[j]+d[j])*u*u*u),px=f(0),py=f(1);
   for(let y=Math.floor(py-raio);y<=py+raio;y++)for(let x=Math.floor(px-raio);x<=px+raio;x++){if(x<0||y<0||x>=W||y>=H||Math.hypot(x+.5-px,y+.5-py)>raio)continue;const q=y*W+x;t[q]=ponte&&'woz'.includes(era[q])?'r':ch;tr.add(q)}}}}
// passarela de madeira com as tábuas atravessadas no sentido de quem anda
const PASSARELA=new Set(['praia','mangue','riacho','lagoa']);
{const dt0=drawTile;drawTile=function(c,ch,x,y){if(ch!=='r'||!PASSARELA.has(scene.nome))return dt0(c,ch,x,y);const X=x*TS,Y=y*TS,e=(a,b)=>scene.t[(y+b)*scene.W+x+a]==='r',L=e(-1,0),D=e(1,0),A=e(0,-1),B=e(0,1);
  let n=0,m=0;for(let k=-3;k<4;k++){if(e(k,0))n++;if(e(0,k))m++}const hz=n>m,p=PXF.dentro?.5:1;R(c,'#4A2E16',X,Y,TS,TS);
  for(let k=0;k<4;k++){const h=H(x*5+(hz?k:0)*3+(hz?0:x),y*7+(hz?0:k)*3),cor=['#B07A42','#A87038','#BC884E','#A0693A'][h%4];if(hz){R(c,cor,X+k*4,Y,3.5,TS);R(c,tom(cor,1.18),X+k*4,Y,p,TS);if(h%3===0)R(c,tom(cor,.8),X+k*4+1.5,Y+h%11,p,3)}else{R(c,cor,X,Y+k*4,TS,3.5);R(c,tom(cor,1.18),X,Y+k*4,TS,p);if(h%3===0)R(c,tom(cor,.8),X+h%11,Y+k*4+1.5,3,p)}}
  const v='#6E4420',w='#C89458';if(!A&&hz){R(c,v,X,Y,TS,2);R(c,w,X,Y,TS,p)}if(!B&&hz){R(c,v,X,Y+14,TS,2);R(c,w,X,Y+14,TS,p)}if(!L&&!hz){R(c,v,X,Y,2,TS);R(c,w,X,Y,p,TS)}if(!D&&!hz){R(c,v,X+14,Y,2,TS);R(c,w,X+14,Y,p,TS)}}}

/* --- praia dos arrecifes: 84 × 42 --- */
const praiaCosta=y=>30+5*Math.sin(y*.17+.6)+2.4*Math.sin(y*.43);
SCN.praia=(()=>{const W=84,H=42,sc=novaCena('praia',W,H,'s'),t=sc.t,rng=mulberry(71601);
 for(let y=0;y<H;y++)for(let x=0;x<W;x++){const d=praiaCosta(y)-x,b=x===0||y===0||x===W-1||y===H-1;if(d>0){
   const n=Math.sin(x*.55+y*.3)+Math.sin(y*.5-x*.21+1)+(H2(x,y)%100)/140;// arrecife: faixa partida em pedaços, com poças no meio
   let ch=d>11?'o':'z';if(d>8.5&&d<19&&n>-.35&&(y%14>1))ch='x';if(ch==='x'&&d>11&&d<17&&n>.95&&n<1.35)ch='z';if(b&&ch!=='o')ch='o';t[y*W+x]=ch;continue}
  if(b)continue;const e=-d+1.4*Math.sin(y*.6)+1.1*Math.sin(x*.4+y*.2);if(e>10&&e<34)t[y*W+x]='u';else if(e>=34)t[y*W+x]='h'}
 // o rio que desce do mangue até o mar, na ponta sul
 for(let x=22;x<W;x++){const y0=35.2+1.5*Math.sin(x*.16);for(let y=1;y<H;y++){const d=Math.abs(y-y0);if(d<1.7)t[y*W+x]=x<30?'z':'w';else if(d<2.7&&t[y*W+x]!=='o')t[y*W+x]=x<46?'z':'B'}}
 for(let x=37;x<=40;x++)for(let y=0;y<4;y++)t[y*W+x]='s';
 sc._trilha=new Set();trilhaCurva(sc,[[39,0],[39,8],[44,15],[53,18],[62,24],[72,25.5],[W,25]],'P');
 sc.labels=[['▲ RESTINGA',38.9,3.6],['MANGUEZAL ►',78,22.8],['ARRECIFES',21,14]];
 sc.objs.push({k:'marco',e:'praia',x:42,y:3,w:1,h:1,act:1},{k:'deco',tipo:'jangada',x:33,y:20,w:3,h:1,v:0},{k:'deco',tipo:'jangada',x:36,y:28,w:3,h:1,v:0});
 for(const o of sc.objs)for(let y=o.y-1;y<o.y+o.h+1;y++)for(let x=o.x-1;x<o.x+o.w+1;x++)sc.occ[y*W+x]=1;
 prepararCena(sc,rng,{especies:['caju','pitanga','araca','aroeira','guanandi'],inicio:[[38,2],[39,2]],lugar:(sp,x,y)=>t[y*W+x]==='u'||t[y*W+x]==='h',
  decos:[['coqueiro',1,1,34,(ch,x,y)=>(ch==='s'&&x>praiaCosta(y)+4)||ch==='u'],['salsapraia',1,1,26,(ch,x,y)=>ch==='s'&&x>praiaCosta(y)+5],['moita',1,1,60,ch=>ch==='u'||ch==='h'],['bromelia',1,1,26,ch=>ch==='u'||ch==='h'],['cacto',1,1,8,ch=>ch==='u'],['grande',2,2,46,ch=>ch==='h'],['pedrarrecife',1,1,16,(ch,x,y)=>ch==='x'||ch==='z'&&praiaCosta(y)-x>5],['seixo',1,1,18,ch=>ch==='s'],['junco',1,1,16,ch=>ch==='B']],
  perigos:[['areia',7,ch=>ch==='u'],['cacto',6,ch=>ch==='u']]});
 limpaTrilha(sc);for(const o of sc.base)if(o.k==='deco'&&(o.tipo==='salsapraia'||o.tipo==='seixo'))o.solid=false;
 agRec(sc,[[37,0],[38,0],[39,0],[40,0]]);sc.costa=praiaCosta;
 sc.saidas=[{teste:(x,y)=>y<.45&&x>36&&x<42,ir:()=>irZona('restinga',8,SCN.restinga.H-1.6,'up')},{teste:(x,y)=>x>W-.55&&y>23&&y<26.5,ir:()=>agIr('mangue',1.4,21.6,'right')}];return sc})();
SCN.praia._y0=2;

/* --- manguezal: 64 × 42 --- */
SCN.mangue=(()=>{const W=64,H=42,sc=novaCena('mangue',W,H,'y'),t=sc.t,rng=mulberry(71602);
 const cn=y=>26+6*Math.sin(y*.16)+2*Math.sin(y*.5),cn2=x=>31+3*Math.sin(x*.2+1);
 for(let y=1;y<H-1;y++)for(let x=1;x<W-1;x++){const d=Math.abs(x-cn(y)),e=Math.abs(y-cn2(x));if(d<3||e<1.8&&x>cn(y))t[y*W+x]='w';else if(d<4.4||e<3&&x>cn(y))t[y*W+x]='z';else if(x<21&&y<8+1.6*Math.sin(x*.5)+1.2*Math.sin(x*1.1+1)||x>54+1.7*Math.sin(y*.4)+1.1*Math.sin(y*.9+2))t[y*W+x]=Math.sin(x*.5+y*.4)>.2?'h':'B';else if(Math.sin(x*.35)+Math.sin(y*.4+2)+(H2(x,y)%100)/150>1.35)t[y*W+x]='z'}
 // braço de rio que sai da água também pela borda de baixo
 for(let y=H-2;y<H;y++)for(let x=1;x<W-1;x++)if(Math.abs(x-cn(y))<3)t[y*W+x]='w';
 sc._trilha=new Set();trilhaCurva(sc,[[0,22],[6,22.4],[14,22]],'e');trilhaCurva(sc,[[9,0],[8.4,7],[10,14],[8,22]],'e',1.05,false);trilhaEt(sc,[[13,21],[15,21],[15,14],[40,14],[40,24],[50,24]],'r');
 // a trilha dentro do mangue é uma passarela de madeira, para não pisar nas raízes
 for(const i of sc._trilha){const x=i%W,y=(i-x)/W;if(x>13&&t[i]!=='T')t[i]='r'}
 sc.labels=[['◄ PRAIA',3,19.8],['▲ RESTINGA',8.9,1.4]];sc.sombra=0;
 sc.objs.push({k:'marco',e:'mangue',x:4,y:18,w:1,h:1,act:1},{k:'deco',tipo:'canoam',x:15,y:17,w:3,h:1,v:0});
 for(const o of sc.objs)for(let y=o.y-1;y<o.y+o.h+1;y++)for(let x=o.x-1;x<o.x+o.w+1;x++)sc.occ[y*W+x]=1;
 prepararCena(sc,rng,{especies:['guanandi','caixeta','aroeira'],inicio:[[1,21],[1,22],[8,1]],lugar:(sp,x,y)=>'hB'.includes(t[y*W+x]),
  decos:[['mangueiro',2,1,84,ch=>ch==='y'||ch==='z'],['junco',1,1,30,ch=>ch==='B'||ch==='z'],['taboa',1,1,16,ch=>ch==='B'],['pedrarrecife',1,1,8,ch=>ch==='z'],['tronco',2,1,8,ch=>ch==='y'],['moita',1,1,16,ch=>ch==='h']],perigos:[]});
 limpaTrilha(sc);agRec(sc,[[0,21],[0,22],[8,0],[9,0]]);
 sc.saidas=[{teste:(x,y)=>x<.45,ir:()=>irZona('praia',SCN.praia.W-1.5,25,'left')},{teste:(x,y)=>y<.45,ir:()=>irZona('restinga',26.9,SCN.restinga.H-1.6,'up')}];return sc})();
// mangue-vermelho de pé na lama: o sprite da espécie que já existe no jogo (as raízes altas fazem parte do desenho)
const mangueImg=()=>SPRITES.arvores.manguevermelho;
{const dd0=drawDeco;drawDeco=function(c,o,t){if(o.tipo!=='mangueiro')return dd0(c,o,t);const S=mangueImg(),X=o.x*TS,Y=o.y*TS,im=S&&spriteOk(S.folhas)?S.folhas:null;if(!im||(o.v||0)===3)return pxfObj(c,'chao-agua',['r7c1','r7c2'][o.x%2],X+16,Y+16);
  const e=[1,.86,.94][(o.v||0)%3],w=Math.round(72*e),h=Math.round(84*e);balancaCopa(c,e===1?im:spriteEsc(im,'mv'+e,w,h),X+16-w/2,Y+16-h+6*e,w,h,t,o.x+o.y,Y+16)}}
// cópia reduzida de um sprite, com a gêmea 2× reduzida do mesmo jeito
const SPR_ESC=new Map();
function spriteEsc(im,k,w,h){const id=k+'|'+w;let r=SPR_ESC.get(id);if(r&&(!PXF_G.has(im)||PXF_G.has(r)))return r;const f=(s,W2,H2)=>{const c=document.createElement('canvas');c.width=W2;c.height=H2;const x=c.getContext('2d');x.imageSmoothingEnabled=false;x.drawImage(s,0,0,W2,H2);return c};r=f(im,w,h);const g=PXF_G.get(im);if(g)pxfGemea(r,f(g.im,w*2,h*2));SPR_ESC.set(id,r);return r}

/* --- riacho das piabas: 76 × 42 --- */
const riachoY=x=>21+7*Math.sin(x*.105+.4)+2.2*Math.sin(x*.31);
const riachoL=x=>1.3+(Math.sin(x*.21+2)>.55?2.6:0)+(x>60?1:0);
SCN.riacho=(()=>{const W=76,H=42,sc=novaCena('riacho',W,H,'m'),t=sc.t,rng=mulberry(71603);
 for(let y=1;y<H-1;y++)for(let x=1;x<W-1;x++){const v=Math.sin(x*.33)+Math.sin(y*.37+1)+(H2(x,y)%100)/140,d=Math.abs(y-riachoY(x)),l=riachoL(x);if(d<l)t[y*W+x]='w';else if(d<l+1.1)t[y*W+x]='z';else if(d<l+2&&v>.2)t[y*W+x]='s';else if(v>1.1)t[y*W+x]='n';else if(v>.86&&H2(x*3,y)%7===0)t[y*W+x]='j'}
 sc._trilha=new Set();trilhaCurva(sc,[[0,21],[5,20.4],[8.5,23],[9,27],[9,31],[15,34.4],[23,33],[29.5,27],[30,17],[31,10],[38,7],[47,9],[52,14],[52.5,20],[53,27],[57,33],[66,35],[72,34]],'p');
 sc.labels=[['◄ CAPOEIRA',3.6,18.8],['POÇO FUNDO',38,18]];
 sc.objs.push({k:'marco',e:'riacho',x:4,y:17,w:1,h:1,act:1});for(let y=16;y<20;y++)for(let x=3;x<7;x++)sc.occ[y*W+x]=1;
 prepararCena(sc,rng,{especies:['inga','guanandi','jucara','pitanga','ipe','copaiba','embauba','gabiroba'],inicio:[[1,20],[1,21]],lugar:(sp,x,y)=>'mnl'.includes(t[y*W+x]),
  decos:[['pedrario',1,1,46,(ch,x,y)=>ch==='z'||ch==='s'||ch==='j'],['samamb',1,1,40,(ch,x,y)=>Math.abs(y-riachoY(x))<riachoL(x)+4],['grande',2,2,74,ch=>'mnl'.includes(ch)],['moita',1,1,44,ch=>'mnl'.includes(ch)],['xaxim',1,1,14,ch=>ch==='n'],['tronco',2,1,12,ch=>'mnl'.includes(ch)],['bromelia',1,1,14,ch=>'nl'.includes(ch)],['junco',1,1,14,ch=>ch==='z'],['arbusto',1,1,20,ch=>'mn'.includes(ch)]],perigos:[['urtiga',7,ch=>'mnl'.includes(ch)],['espinho',4,ch=>'mnl'.includes(ch)]]});
 limpaTrilha(sc);for(const o of sc.base)if(o.k==='deco'&&o.tipo==='samamb')o.solid=false;agRec(sc,[[0,20],[0,21]]);
 sc.saidas=[{teste:(x,y)=>x<.45,ir:()=>irZona('mata2',SCN.mata2.W-1.5,23.6,'left')}];return sc})();

/* --- lagoa do sertão: 66 × 40 --- */
SCN.lagoa=(()=>{const W=66,H=40,sc=novaCena('lagoa',W,H,'k'),t=sc.t,rng=mulberry(71604);
 for(let y=1;y<H-1;y++)for(let x=1;x<W-1;x++){const a=Math.atan2(y-20,x-37),R0=1+.12*Math.sin(a*3+1)+.09*Math.sin(a*5),dx=(x-37)/17,dy=(y-20)/10.5,d=Math.sqrt(dx*dx+dy*dy)/R0,v=ondula(x,y,.27,.31,.4);
  if(d<.86)t[y*W+x]='w';else if(d<1)t[y*W+x]='z';else if(d<1.13)t[y*W+x]='y';else if(d<1.3)t[y*W+x]='v';else if(v>1.15)t[y*W+x]='j';else if(v<-1.1)t[y*W+x]='e'}
 // poças que secam: casa dos peixes-das-nuvens
 for(const [cx,cy] of [[5,29],[21,9],[58,33]])for(let y=cy-2;y<=cy+2;y++)for(let x=cx-3;x<=cx+3;x++){const d=Math.hypot((x-cx)/2.6,(y-cy)/1.7);if(d<.75)t[y*W+x]='z';else if(d<1.1)t[y*W+x]='y'}
 sc._trilha=new Set();trilhaCurva(sc,[[0,18],[6,18],[10,22],[10,29],[15,34.5],[24,35.5],[34,36],[46,35.6]],'e');trilhaCurva(sc,[[6,18],[10,13],[12.5,7],[20,4.5],[30,4],[42,4.6]],'e');
 sc.labels=[['◄ PEDRA PINTADA',5,15.8]];sc.quente=1;
 sc.objs.push({k:'marco',e:'lagoa',x:5,y:14,w:1,h:1,act:1});for(let y=13;y<17;y++)for(let x=4;x<8;x++)sc.occ[y*W+x]=1;
 prepararCena(sc,rng,{especies:['juazeiro','umbu','angico','aroeirasertao','catingueira'],inicio:[[1,17],[1,18]],lugar:(sp,x,y)=>sp==='juazeiro'?t[y*W+x]==='v'||t[y*W+x]==='k':t[y*W+x]==='k',
  decos:[['ninfeia',1,1,26,(ch,x,y)=>ch==='z'],['junco',1,1,34,ch=>ch==='z'||ch==='y'],['cacto',1,1,46,ch=>'kj'.includes(ch)],['macambira',1,1,46,ch=>'kj'.includes(ch)],['pedra',1,1,34,ch=>'kje'.includes(ch)],['arbusto',1,1,34,ch=>'kv'.includes(ch)],['cupim',1,1,8,ch=>ch==='k']],perigos:[['xique',10,ch=>ch==='k'],['cacto',4,ch=>ch==='k']]});
 limpaTrilha(sc);for(const o of sc.base)if(o.k==='deco'&&o.tipo==='ninfeia')o.solid=false;agRec(sc,[[0,17],[0,18]]);
 sc.saidas=[{teste:(x,y)=>x<.45,ir:()=>irZona('pedrapintada',SCN.pedrapintada.W-1.5,12.6,'left')}];return sc})();

/* ===== portas nos mapas antigos ===== */
(()=>{const r=SCN.restinga,W=r.W,H=r.H;// praia, ao sul da areia; mangue, ao sul do brejo
 agAbre(r,6,H-2,9,H-1,'s');agAbre(r,26,H-3,27,H-1,'u');agRec(r,[[6,H-1],[7,H-1],[8,H-1],[9,H-1],[26,H-1],[27,H-1]]);
 r.labels.push(['▼ PRAIA DOS ARRECIFES',9.6,H-1.6],['▼ MANGUEZAL',27,H-1.6]);
 r.saidas.push({teste:(x,y)=>y>H-.5&&x<11,ir:()=>agIr('praia',38.9,1.3,'down')},{teste:(x,y)=>y>H-.5&&x>24&&x<30,ir:()=>agIr('mangue',8.9,1.3,'down')});
 const m=SCN.mata2;agAbre(m,35,22,m.W-1,23,'p');agRec(m,[[m.W-1,22],[m.W-1,23]]);m.labels.push(['RIACHO DAS PIABAS ►',m.W-4.6,20.8]);
 m.saidas.push({teste:(x,y)=>x>m.W-.55&&y>21&&y<25,ir:()=>agIr('riacho',1.4,21.6,'right')});
 const p=SCN.pedrapintada;for(let y=11;y<=12;y++)for(let x=10;x<p.W;x++)p.t[y*p.W+x]='e';limpaArea(p,11,11,p.W-1,12);/* sem folga: há painéis de pintura logo acima e abaixo */agRec(p,[[p.W-1,11],[p.W-1,12]]);p.labels.push(['LAGOA DO SERTÃO ►',p.W-4.4,14.6]);
 p.saidas.push({teste:(x,y)=>x>p.W-.55&&y>10&&y<14,ir:()=>agIr('lagoa',1.4,18.6,'right')})})();
SCN.pedrapintada.saidas[0].teste=(x,y)=>x<.45;

/* ===== bichos, sons, músicas ===== */
for(const [b,l] of Object.entries({capivara:{riacho:3,lagoa:1},sabia:{riacho:3},bemtevi:{riacho:2,praia:2,mangue:3,lagoa:2},tucano:{riacho:1},morpho:{riacho:3},quati:{riacho:2},saira:{riacho:3,praia:2},tatu:{lagoa:2},sagui:{riacho:2,lagoa:1,praia:1},queroquero:{lagoa:3,praia:2}}))if(BICHOS[b])Object.assign(BICHOS[b].cenas,l);
for(const k of ['libelula'])for(const z of ['riacho','lagoa','mangue'])if(!INSETOS[k].cenas.includes(z))INSETOS[k].cenas.push(z);
for(const [k,l] of Object.entries({cigarra:['riacho','lagoa'],vagalume:['riacho','mangue'],louvadeus:['riacho'],bichopau:['riacho'],mamangava:['praia','lagoa'],besourometal:['riacho'],joaninha:['lagoa'],grilo:['lagoa','praia']}))if(INSETOS[k])INSETOS[k].cenas.push(...l.filter(z=>!INSETOS[k].cenas.includes(z)));
Object.assign(MUS_CENA,{praia:'restinga',mangue:'restinga',riacho:'mata',lagoa:'caatinga'});
if(typeof AMB!=='undefined')for(const [a,b] of [['praia','restinga'],['mangue','restinga'],['riacho','mata'],['lagoa','caatinga']])if(AMB[b])AMB[a]=AMB[b];

/* ===== mapa da região: dois lugares a pé a mais (a lagoa fica dentro da Caatinga) ===== */
Object.assign(MAPA_POS,{praia:[88,212],mangue:[162,212],riacho:[236,212]});RG_TRI.push(['restinga','praia'],['praia','mangue'],['mata2','riacho']);Object.assign(RG_NOME,{praia:'ARRECIFES',mangue:'MANGUEZAL',riacho:'RIACHO'});
Object.assign(RG_ICO,{praia:(c,x,y)=>{R(c,'#F0E4C0',x,y,32,24);R(c,'#3A86C8',x,y,14,24);R(c,'#7FD6D2',x+12,y,6,24);R(c,'#F4FAFF',x+18,y,1,24);for(const [a,b] of [[6,4],[9,11],[5,18]]){R(c,'#B98F62',x+a,y+b,7,3);R(c,'#D0AA7C',x+a,y+b,7,1)}R(c,'#7A5A34',x+25,y+8,2,11);R(c,'#4E9A3C',x+21,y+6,10,3);R(c,'#4E9A3C',x+24,y+4,5,3)},
 mangue:(c,x,y)=>{R(c,'#75675A',x,y,32,24);R(c,'#4A9AC8',x+12,y,7,24);R(c,'#8ACAE8',x+14,y+6,3,1);for(const [a,b] of [[5,12],[25,10],[8,22],[26,22]]){R(c,'#8A3A2A',x+a-3,y+b-3,1,3);R(c,'#8A3A2A',x+a,y+b-4,1,4);R(c,'#8A3A2A',x+a+3,y+b-3,1,3);R(c,'#2E7A34',x+a-4,y+b-9,9,5);R(c,'#4E9A3C',x+a-3,y+b-9,6,2)}},
 riacho:(c,x,y)=>{R(c,'#4E9A3C',x,y,32,24);for(let i=0;i<32;i++){const b=11+Math.round(Math.sin(i*.35)*4);R(c,'#4A9AC8',x+i,y+b,1,5);R(c,'#8ACAE8',x+i,y+b,1,1)}for(const [a,b] of [[7,8],[17,20],[26,9]])R(c,'#9A968A',x+a,y+b,4,3);rgArv(c,x+4,y+23,6,'#2E7A34');rgArv(c,x+27,y+22,7,'#3E8A3A');rgArv(c,x+13,y+7,4,'#2E7A34')}});
