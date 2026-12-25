"use strict";
/* ---------- a mata que fica (1.14.0) ----------
   O projeto de restauração concluído não some mais: vira um lugar seu, com nome, placa e as árvores que você plantou, e segue crescendo.
   - G.matas=[{id,n,tipo,bioma,cliente,seed,f,nota,dia,mes,s:[espécies],c:[cova → s*1000+altura×10, ou -1],r:[[x,y,s,alt×10,quem]],v:{},g}]
     (guarda compacta: ~1,5 KB por mata). quem = bicho que trouxe a semente, 'v' vento ou 'b' banco de sementes do solo.
   - Um passo por mês do jogo. Quatro meses do jogo valem cerca de um ano de mata; as alturas adultas são as de crescimento.js.
   - Nada estraga por falta de visita: sem manutenção obrigatória. As pioneiras morrem de velhas e dão lugar às da mata madura
     (sucessão), e isso aparece como história, não como perda.
   - Projetos concluídos em jogos salvos antes da 1.14 só guardavam o resultado: a mata deles é recriada com as espécies indicadas
     para o lugar, e a placa diz isso. */
const MT_ANO=4,MT_MAXREG=44;// meses do jogo por ano de mata; máximo de árvores nascidas sozinhas
// idade (anos) da primeira frutificação, das fontes de especie-bicho.json; quem não está aqui frutifica com 45% da altura adulta
const MT_FRUTO={aroeira:1,embauba:2,ervamate:5,guanandi:6,copaiba:6,jenipapo:9,jucara:6,gabiroba:6,timbauva:8,jatoba:10,araucaria:12,buriti:8};
// pioneiras de vida curta: a partir desta idade vão saindo (Lorenzi; Budowski 1965: pioneiras vivem ~10 a 25 anos)
const MT_VIDA=15;
const MT_MASC=new Set('ipe guapuruvu jatoba jucara angico paubrasil cedro mulungu inga baru jacaranda jequitiba araca guanandi jeriva caju jequitibabranco pequi barbatimao buriti umbu juazeiro jenipapo oiti cambuci acai cupuacu novateiro cambara butia cumaru paumulato pauferro ipebranco araticum paujacare cambuca manguevermelho licuri paurosa bacuri taruma pateiro guabiju caranda acuri'.split(' '));
const mtNm=s=>SP[s].nome.toLowerCase(),mtUm=s=>(MT_MASC.has(s)?'um ':'uma ')+mtNm(s),mtO=s=>(MT_MASC.has(s)?'o ':'a ')+mtNm(s),mtDo=s=>(MT_MASC.has(s)?'do ':'da ')+mtNm(s);
let mtRet=null;
const mtDe=id=>(G.matas||[]).find(m=>m.id===+id),mtAtual=()=>scene&&scene.nome==='bosque'?mtDe(G.mataSel):null;
const mtAnos=M=>3+M.mes/MT_ANO,mtAnosTxt=a=>{const n=Math.max(1,Math.round(a));return `${n} ano${n>1?'s':''}`};
const mtSp=(M,v)=>M.s[Math.floor(v/1000)],mtAlt=v=>v%1000/10;
const mtArvs=M=>{const o=[];M.c.forEach((v,i)=>{if(v>=0)o.push({i,sp:mtSp(M,v),a:mtAlt(v)})});return o};
const mtIdx=(M,sp)=>{let i=M.s.indexOf(sp);if(i<0){i=M.s.length;M.s.push(sp)}return i};
const mtCopa=a=>Math.min(2.2,.35+a*.17);
function mtCob(M){let s=0;for(const v of M.c)if(v>=0){const r=mtCopa(mtAlt(v));s+=r*r*3.14}for(const r of M.r){const q=mtCopa(r[3]/10);s+=q*q*3.14}return Math.round(100*(1-Math.exp(-s/(Math.max(40,M.c.length)*3.15))))}
function mtEsp(M){return [...new Set(mtArvs(M).map(x=>x.sp).concat(M.r.map(r=>M.s[r[2]])))]}
function mtMaior(M){let b=null;for(const x of mtArvs(M))if(!b||x.a>b.a)b=x;return b}
const mtFrutifica=(M,sp,a)=>MT_FRUTO[sp]!=null?mtAnos(M)>=MT_FRUTO[sp]&&a>=1.5:a>=Math.max(1.5,altMaxDe(sp)*.45);
// espécies da mata que já dão fruto; {sp:altura da maior}
function mtFruteiras(M){const o={};for(const x of mtArvs(M))if(mtFrutifica(M,x.sp,x.a)&&!(o[x.sp]>x.a))o[x.sp]=x.a;return o}
const mtNomePadrao=P=>{const c=String(P.cliente||'').replace(/\s*\(.*\)/,'').replace(/^Sua RPPN.*/,'Minha RPPN').trim();return `Mata ${/^(Fazenda|Reserva|Usina|Associação|Pedreira|Cascalheira|Prefeitura|Escola|Comunidade|Mineradora|Minha)/.test(c)?'da':'do'} ${c}`.replace('da Minha RPPN','da minha RPPN').slice(0,34)};

/* ===== nasce quando o projeto termina ===== */
function mtCria(P,nota){const M={id:G.nMata=(G.nMata||0)+1,n:mtNomePadrao(P),tipo:P.tipo,bioma:P.bioma||'Mata Atlântica',cliente:P.cliente,seed:P.seed,f:Object.assign({},P.f),nota,dia:G.dia,mes:0,cob0:0,plantadas:P.plantadas,s:[],c:[],r:[],v:{},b:{}};
 if(P.proprio)M.pro=1;
 M.c=(P.cv||[]).map(k=>k&&k.viva?mtIdx(M,k.sp)*1000+Math.round(Math.min(99,k.alt)*10):-1);
 let sc=null;try{sc=cenaDe(P)}catch(e){}
 if(sc)for(const r of regenerantesPrad(P,sc).slice(0,8+nota*8)){const x=+(r.x/TS).toFixed(1),y=+(r.y/TS).toFixed(1);if(!'wTjp'.includes(sc.t[Math.floor(y)*sc.W+Math.floor(x)]))M.r.push([x,y,mtIdx(M,r.sp),5+(r.i*3)%8,r.i%3?'v':'b'])}
 G.matas.push(M);return M}
// recria a mata de um projeto concluído antes da 1.14 (o jogo só guardava tipo, cliente, resultado e dia)
function mtRecria(h,k){const T=TIPOS_PRAD[h.tipo];if(!T)return;const seed=H(h.dia*31+k,k*7+11)%99991,nota=/adequado/.test(h.resultado)?2:/mínimo/.test(h.resultado)?1:0,bioma='Mata Atlântica',l=boasBioma(h.tipo,bioma).slice(0,12);
 const M={id:G.nMata=(G.nMata||0)+1,n:mtNomePadrao(h),tipo:h.tipo,bioma,cliente:h.cliente,seed,f:{erosao:'',umid:'normal'},nota,dia:h.dia,mes:0,s:l.slice(),c:[],r:[],v:{},b:{},g:1};const r=mulberry(seed);
 for(let i=0;i<98;i++){const s=Math.floor(r()*l.length);M.c.push(r()<[.45,.65,.88][nota]?s*1000+Math.round((1.4+r()*2.2*ritmoSp(l[s]))*10):-1)}
 for(let i=0;i<6+nota*6;i++)M.r.push([+(5+r()*23).toFixed(1),+(3+r()*16).toFixed(1),Math.floor(r()*l.length),5+Math.floor(r()*8),i%3?'v':'b']);
 G.matas.push(M);for(let m=0,n=Math.min(120,Math.max(0,Math.floor((G.dia-h.dia)/DPM)));m<n;m++)mtPasso(M)}
{const g0=garantirExtra;garantirExtra=function(){g0();if(!G.matas){G.matas=[];(G.pradHist||[]).forEach((h,k)=>{try{mtRecria(h,k)}catch(e){console.error(e)}})}
 if(G.cena==='bosque'){if(mtDe(G.mataSel))mtMonta(mtDe(G.mataSel));else{G.cena='viveiro';G.px=10;G.py=8}}}}
{const c0=concluirPrad;concluirPrad=function(nota){const P=G.prad;c0(nota);try{P.mata=mtCria(P,nota).id}catch(e){console.error(e)}}}

/* ===== um mês de crescimento (sem sorteio: a mesma mata sempre cresce igual) ===== */
function mtPasso(M){M.mes++;const anos=mtAnos(M),N=M.c.length;let clar=null;
 for(let i=0;i<N;i++){const v=M.c[i];if(v<0)continue;const k=Math.floor(v/1000),sp=M.s[k],mx=altMaxDe(sp),a=mtAlt(v),hh=.8+.4*(H(i*17+M.seed,i*5)%100/100);
  M.c[i]=k*1000+Math.min(990,Math.round(Math.min(mx,a+.36*ritmoSp(sp)*Math.max(.04,1-Math.pow(a/mx,2))*hh)*10));
  // sucessão: a pioneira cumpre o papel e sai; e o adensado vai raleando sozinho até ficar com cerca de metade das árvores
  const vivas=M.c.reduce((n,x)=>n+(x>=0),0),h=H(i*29+M.mes,M.seed+i)%1000;
  if(vivas>N*.42&&((ehP(sp)&&mx<=15&&anos>MT_VIDA&&h<18)||(anos>6&&a<mx*.5&&vivas>N*.55&&h<9))){M.c[i]=-1;clar=[i,sp]}}
 for(const r of M.r){const sp=M.s[r[2]],mx=altMaxDe(sp),a=r[3]/10;r[3]=Math.round(Math.min(mx,a+.3*ritmoSp(sp)*Math.max(.04,1-Math.pow(a/mx,2)))*10)}
 // a regeneração natural continua: mais semente chega quanto mais fechada a mata
 const cob=mtCob(M),h=H(M.mes*37+M.seed,M.mes*11);if(M.r.length<MT_MAXREG&&h%100<12+cob*.45){const l=M.s.length?M.s.filter(s=>!ehP(s)||cob<50):['embauba'],sp=(l.length?l:M.s)[(h>>>7)%(l.length||M.s.length)];M.r.push([+(5+(h>>>3)%23+.5).toFixed(1),+(3+(h>>>9)%16+.5).toFixed(1),mtIdx(M,sp),3,h%4?'v':'b'])}
 return {clar,cob}}
/* novidades do mês, cada uma uma vez só na vida da mata */
function mtMarcos(M,p){const o=[],cob=mtCob(M),mm=mtMaior(M),v=M.v;
 for(const c of [60,85])if(cob>=c&&!v['c'+c]){v['c'+c]=1;o.push(c===60?'as copas começaram a se encostar. O capim perde força na sombra.':'o sol quase não chega mais ao chão. A mata fechou.')}
 for(const a of [5,10,15,20,30])if(mm&&mm.a>=a&&!v['a'+a]){v['a'+a]=1;o.push(`${mtUm(mm.sp)} passou dos ${a} metros.`)}
 for(const s in mtFruteiras(M))if(!v['f_'+s]){v['f_'+s]=1;if(emSafra(s))o.push(`primeira safra ${mtDo(s)} que você plantou.`);else o.push(`${mtO(s)} chegou à idade de dar fruto (${(SP[s].frut||[]).slice(0,2).map(i=>MESL[i]).join(' e ')}).`)}
 if(p&&p.clar&&!v.clar){v.clar=1;o.push(`${mtUm(p.clar[1])} caiu e abriu uma clareira. É assim que a mata se renova: a luz acorda as mudas que esperavam na sombra.`)}
 return o}
const mtCopia=M=>JSON.parse(JSON.stringify(M));
{const nd0=novoDiaExtra;novoDiaExtra=function(msgs){nd0(msgs);if(!G.matas||!G.matas.length||G.dia%DPM)return;const nov=[];for(const M of G.matas){try{const p=mtPasso(M);for(const t of mtMarcos(M,p))nov.push(`${M.n}: ${t}`)}catch(e){console.error(e)}}
 // no máximo duas por mês na tela da manhã, e a segunda só se for de outra mata
 const um=nov[0];if(um)msgs.push(um);const dois=nov.find(t=>t.split(':')[0]!==um.split(':')[0]);if(dois)msgs.push(dois);if(scene&&scene.nome==='bosque')mtMonta(mtAtual())}}
// véspera do mês: se já se sabe que vai haver novidade numa mata, "Amanhã" conta que vale olhar (sem entregar qual)
AMANHA_EXTRA.push(d=>{if(d%DPM||!G.matas)return null;for(const M of G.matas){const C=mtCopia(M),p=mtPasso(C);if(mtMarcos(C,p).length)return {p:3.5,k:'mata',i:'♣',c:'#2E7A2A',t:`Tem novidade chegando na ${M.n}.`}}return null});

{const p0=manhaPeso;manhaPeso=function(x){return G.matas&&G.matas.some(M=>x.t.startsWith(M.n+': '))?2.5:p0(x)}}

/* ===== a cena ===== */
const MT_PLACA=[6,8];
function mtMonta(M){const s0=G.prad,sc0=SCN.prad,P={tipo:M.tipo,seed:M.seed,bioma:M.bioma,cliente:M.cliente,f:M.f||{},fase:'fim',notaFinal:0,cv:[],regen:0,vivas:0,plantadas:1};let sc;
 G.prad=P;try{sc=buildPrad()}finally{G.prad=s0;SCN.prad=sc0;if(sc0)aplicaDiag(sc0)}
 const cob=mtCob(M),W=sc.W,t=sc.t;sc.nome='bosque';sc.mata=M.id;sc.nasc=P.nasc;
 for(let i=0;i<t.length;i++){const x=i%W,y=(i-x)/W;if('gcej'.includes(t[i])&&!(y>=9&&y<=12&&x<6)&&cob>=70)t[i]='n'}
 const px=MT_PLACA[0],py=MT_PLACA[1],perto=o=>o.x<px+2&&o.x+o.w>px-1&&o.y<py+2&&o.y+o.h>py-1;
 sc.base=sc.base.filter(o=>!perto(o)&&!(o.k==='deco'&&(o.tipo==='cupim'||o.tipo==='pedra')&&H(o.x,o.y)%100<cob));t[py*W+px]='p';
 sc.base.push({k:'placamata',x:px,y:py,w:1,h:1,act:1});
 sc.labels=[['◄ VIVEIRO',3,9.6]];sc.saidas=[{teste:x=>x<.45,ir:()=>{const r=mtRet||['viveiro',1.4,7.6,'right'];irZona(r[0],r[1],r[2],r[3])}}];
 sc.recalc();SCN.bosque=sc;G.mataSel=M.id;NOME_CENA.bosque=M.n;if(scene&&scene.nome==='bosque'){scene=sc;buildBg()}return sc}
function mtIr(id){const M=mtDe(id);if(!M)return;const z=ZONAS[scene.nome];if(scene.nome==='casa')return toast('Saia de casa para viajar.');if(z&&z.onibus)return toast('Volte pelo ônibus antes.');
 if(!cansa(3))return;cancelAnimationFrame(mapaRaf);mtMonta(M);fecharSheet();entrarCena('bosque',1.6,11);G.dir='right';passaTempo(20);if(!M.vis){M.vis=1;setTimeout(()=>{if(scene.nome==='bosque'&&document.getElementById('sheet').hidden)mtPlaca(M)},900)}else toast(`${M.n}: ${mtAnosTxt(mtAnos(M))} de mata.`);
 M.uv=G.dia}
OBJ_DIN.push(()=>{const M=mtAtual(),sc=SCN.bosque;if(!M||!sc||!sc.covas||scene!==sc)return[];const o=[];
 for(let i=0;i<sc.covas.length&&i<M.c.length;i++){const v=M.c[i];if(v<0)continue;const a=mtAlt(v),cv=sc.covas[i];o.push({k:'arvmata',i,sp:mtSp(M,v),a,cx:cv.x,cy:cv.y,x:cv.x-.5,y:cv.y-1,w:1,h:1,act:1,solid:false})}
 M.r.forEach((r,i)=>o.push({k:'arvmata',i:200+i,r:i,sp:M.s[r[2]],a:r[3]/10,cx:r[0],cy:r[1],x:r[0]-.5,y:r[1]-1,w:1,h:1,act:1,solid:false}));return o});
const mtIdArv=(M,o)=>`bosque${M.id}:${o.sp}${o.i}`,mtTemFruto=(M,o)=>o.r==null&&mtFrutifica(M,o.sp,o.a)&&emSafra(o.sp)&&temFruto(o.sp);
DESENHO_OBJ.arvmata=(c,o,t)=>{const X=Math.round(o.cx*TS),Y=Math.round(o.cy*TS),M=mtAtual();if(o.a<.9){R(c,'rgba(0,0,0,.2)',X-3,Y,6,2);drawMuda(c,X,Y,o.sp,Math.max(2,Math.min(7,2+Math.round(o.a*6))));return}drawArvPrad(c,X,Y,o.sp,o.a,t,o.i);
 if(M&&mtTemFruto(M,o)&&!G.coletados[mtIdArv(M,o)]){const h=Math.min(46,12+o.a*3.4),cor=SP[o.sp].fr||'#D8302A';for(let k=0;k<5;k++){const q=H(o.i*7+k,k*5);R(c,cor,X-9+q%19,Y-Math.round(h)+((q>>>5)%14),2,2)}}};
ROTULO_OBJ.arvmata=o=>{const M=mtAtual();return M&&mtTemFruto(M,o)&&!G.coletados[mtIdArv(M,o)]?`Coletar: ${SP[o.sp].nome} que você plantou`:`${SP[o.sp].nome} (${o.a.toFixed(1).replace('.',',')} m)`};
const MT_QUEM={v:'A semente veio com o vento.',b:'Nasceu de semente que estava guardada no solo.'};
ACAO_OBJ.arvmata=o=>{const M=mtAtual();if(!M)return;if(mtTemFruto(M,o)&&!G.coletados[mtIdArv(M,o)]){const w={k:'arvore',sp:o.sp,id:mtIdArv(M,o),x:o.x,y:o.y,w:1,h:1,act:1};alvoAtual=w;return coletarArvore(w)}
 const C=crescDe(o.sp),mx=C[0],fr=SP[o.sp].frut||[],frut=mtFrutifica(M,o.sp,o.a);SHEETFN.fichaArv=()=>{fecharSheet();fichaSp(o.sp)};
 sheet(SP[o.sp].nome,`<p class="sm dim"><i>${SP[o.sp].ci}</i></p><p><b>${o.r==null?`Você plantou esta árvore. Ela tem ${o.a.toFixed(1).replace('.',',')} metros e uns ${mtAnosTxt(mtAnos(M))}.`:`Esta ninguém plantou. ${MT_QUEM[M.r[o.r][4]]||mtTrouxe(M.r[o.r][4])}`}</b></p>
 <div class="meter"><i style="width:${Math.round(o.a/mx*100)}%;background:#2E7A2A"></i></div><p class="sm">Adulta chega a uns ${mx} metros (${ESTRATO[C[1]].n.toLowerCase()}).${o.r==null?frut?` Já dá fruto, em ${fr.map(i=>MES[i]).join(', ')}: dá para coletar semente dela.`:' Ainda não chegou à idade de dar fruto.':''}</p>`,[{t:'Ficha da espécie',cls:'y',f:()=>{fecharSheet();fichaSp(o.sp)}},{t:'Fechar',f:()=>fecharSheet()}])};
const mtTrouxe=k=>BICHOS[k]?`Quem trouxe a semente foi: ${BICHOS[k].nome.toLowerCase()}.`:'A semente veio de fora.';
// folhiço: a camada de folhas secas que cada copa vai deixando no chão (desenhada uma vez por visita ou por mês)
function mtFolhico(c,sc){const M=mtAtual();if(!M)return;if(!sc._fol){const cv=document.createElement('canvas');cv.width=sc.W*TS;cv.height=sc.H*TS;const g=cv.getContext('2d');
  const poe=(X,Y,a,q)=>{const rx=Math.round(5+a*1.7),ry=Math.round(3+a*1.05),n=Math.round(rx*ry*.5);for(let k=0;k<n;k++){const h=H(q*31+k*7,k*13+q),an=(h%628)/100,r=Math.sqrt((h>>>10)%1000/1000),x=Math.round(X+Math.cos(an)*rx*r),y=Math.round(Y+Math.sin(an)*ry*r);const ch=sc.t[Math.floor(y/TS)*sc.W+Math.floor(x/TS)];if(!ch||'wBTp'.includes(ch))continue;g.globalAlpha=.55;g.fillStyle=['#5A4A24','#6E5A2A','#4A5A28','#7A5A2A'][(h>>>20)%4];g.fillRect(x,y,2,1)}};
  M.c.forEach((v,i)=>{const cv2=sc.covas[i];if(v>=0&&cv2&&mtAlt(v)>2)poe(cv2.x*TS,cv2.y*TS,Math.min(14,mtAlt(v)),i)});g.globalAlpha=1;sc._fol=cv}c.drawImage(sc._fol,0,0)}
DESENHO_OBJ.placamata=(c,o)=>{const X=o.x*TS,Y=o.y*TS;R(c,'rgba(0,0,0,.2)',X,Y+14,16,2);R(c,'#5A3414',X+2,Y+2,2,13);R(c,'#5A3414',X+12,Y+2,2,13);R(c,'#4A2A10',X-2,Y-7,20,12);R(c,'#B8742E',X-1,Y-6,18,10);R(c,'#D8944A',X-1,Y-6,18,1);R(c,'#FFF4D6',X+1,Y-4,9,1);R(c,'#FFF4D6',X+1,Y-2,7,1);R(c,'#FFF4D6',X+1,Y,8,1);R(c,'#2E6A2E',X+11,Y-5,5,4);R(c,'#5A9A3E',X+12,Y-5,3,2);R(c,'#5A3414',X+13,Y-1,1,3)};
ROTULO_OBJ.placamata=()=>'Ler a placa da mata';ACAO_OBJ.placamata=()=>mtPlaca(mtAtual());
{const dpa=drawPradArea;drawPradArea=function(c,t){dpa(c,t);if(!scene||scene.nome!=='bosque')return;mtFolhico(c,scene);if(!scene.nasc)return;const X=(scene.nasc.x+.5)*TS,Y=(scene.nasc.y+.5)*TS;c.lineWidth=1;for(let i=0;i<3;i++){const k=(t*.8+i/3)%1;c.strokeStyle=`rgba(230,245,255,${.7*(1-k)})`;c.beginPath();c.ellipse(X,Y,2+k*9,1+k*5,0,0,Math.PI*2);c.stroke()}}}

/* ===== perfil da mata (corte de lado): antes, hoje e daqui a 10 anos ===== */
function mtFuturo(M,anos=10){const C=mtCopia(M);for(let i=0;i<anos*MT_ANO;i++)mtPasso(C);return C}
function mtPerfil(c,M,modo){const W=240,Hh=104,ch=88,T=TIPOS_PRAD[M.tipo]||{};c.imageSmoothingEnabled=false;for(let y=0;y<ch+4;y+=4)R(c,`rgb(${Math.round(150+y*.8)},${Math.round(205+y*.35)},${Math.round(238-y*.2)})`,0,y,W,4);
 const seco=T.cor==='e'||T.cor==='c'||/pasto|mina|talude|queimada|lixao/.test(M.tipo);
 if(modo==='antes'){for(let x=0;x<W;x++){const h=Math.round(Math.sin(x*.04)*3);R(c,seco?'#B87A48':'#A8B060',x,ch+h,1,Hh-ch-h);R(c,seco?'#8A5430':'#C8C070',x,ch+h,1,2)}
  for(let i=0;i<26;i++){const x=(i*37)%W;R(c,'#B8A850',x,ch-3+(i%3),1,4);R(c,'#C8B860',x+2,ch-2+(i%3),1,3)}for(const x of [58,150,204]){R(c,'#6A3A20',x,ch,5,9);R(c,'#4A2814',x+2,ch+2,2,9)}
  if(M.f&&M.f.gado){R(c,'#F4F0E4',96,ch-11,18,8);R(c,'#5A4030',99,ch-11,5,5);R(c,'#F4F0E4',112,ch-15,6,6);for(const x of [97,101,109,112])R(c,'#D8D0C0',x,ch-3,2,4)}else{R(c,'#6B4A32',110,ch-16,2,17);R(c,'#6B4A32',106,ch-12,5,1);R(c,'#6B4A32',111,ch-14,6,1)}return}
 for(let x=0;x<W;x++){const h=Math.round(Math.sin(x*.04)*3);R(c,'#4A7A34',x,ch+h,1,Hh-ch-h);R(c,'#6A9A44',x,ch+h,1,2);if(x%5===0)R(c,'#3A5A24',x,ch+h+4+(x%3),3,1)}
 const A=mtArvs(M).sort((a,b)=>b.a-a.a),pick2=[];for(let i=0;i<Math.min(13,A.length);i++)pick2.push(A[Math.floor(i*A.length/Math.min(13,A.length))]);const ord=pick2.map((x,i)=>[x,H(i*13+M.seed,i)%97]).sort((a,b)=>a[1]-b[1]).map(x=>x[0]);
 const n=ord.length;ord.map((x,i)=>({x,X:Math.round(14+(W-28)*(i+.5)/n+(H(i,M.seed)%7)-3),f:i%2})).sort((a,b)=>a.f-b.f).forEach(({x,X,f},i)=>{if(x.a<.9)drawMuda(c,X,ch+2+f*3,x.sp,6);else drawArvPrad(c,X,ch+1+f*4,x.sp,x.a,0,i)});
 M.r.slice(0,modo==='hoje'?10:24).forEach((r,i)=>{const X=(i*41+M.seed)%W;if(r[3]>=15&&i%3===0)drawArvPrad(c,X,ch+8,M.s[r[2]],Math.min(3,r[3]/10),0,i);else drawMuda(c,X,ch+9,M.s[r[2]],4)});
 // gente para comparar o tamanho
 R(c,'#2A2A34',6,ch-6,4,10);R(c,'#E8B890',6,ch-10,4,4);R(c,'#C8342A',5,ch-5,6,5)}
let mtAba='hoje';
function mtPlaca(M,aba){if(!M)return;if(aba)mtAba=aba;const F=mtAba==='futuro'?mtFuturo(M):M,mm=mtMaior(F),esp=mtEsp(F),fru=Object.keys(mtFruteiras(M)).filter(s=>emSafra(s)),viv=mtArvs(M).length;
 SHEETFN.mtAba=ds=>mtPlaca(M,ds.a);SHEETFN.mtNome=()=>mtBatiza(M,()=>mtPlaca(M));
 const T=TIPOS_PRAD[M.tipo]||{n:''},L=mtAba==='antes'?[['Era assim',(T.txt||'').split('. ')[0].replace(/\.$/,'')+'.'],['Chegou aqui',`${M.cliente}, bioma ${M.bioma}.`]]
  :[['Idade',`${mtAnosTxt(mtAnos(F))} de mata`],['Árvore mais alta',mm?`${SP[mm.sp].nome}, ${Math.round(mm.a)} metros`:'ainda nenhuma'],['Sombra',`${mtCob(F)}% do chão`],['Espécies',`${esp.length} de árvores`],mtAba==='hoje'?['Nasceram sozinhas',`${M.r.length} árvores`]:['No meio disso','as pioneiras envelhecem e as de vida longa passam por cima']];
 sheet(M.n,`<div class="row mtabas">${[['antes','Antes'],['hoje','Hoje'],['futuro','Daqui a 10 anos']].map(([k,n])=>`<button class="${mtAba===k?'y':''}" data-fn="mtAba" data-a="${k}">${n}</button>`).join('')}</div>
 <canvas id="mtPerf" width="240" height="104"></canvas><div class="mtl">${L.map(([a,b])=>`<div><span>${a}</span><b>${esc(b)}</b></div>`).join('')}</div>
 ${mtAba==='hoje'?`${fru.length?`<p class="sm">Com fruto agora: <b>${fru.map(s=>SP[s].nome).join(', ')}</b>.</p>`:''}${typeof chgHtml==='function'?chgHtml(M):''}${mtPlacaSp(M)}`:mtAba==='futuro'?'<p class="sm dim">É uma projeção com o ritmo de cada espécie. No jogo, dez anos de mata passam em 40 meses. Quatro meses valem um ano.</p>':''}
 ${M.g?'<p class="sm dim">Este projeto é de antes da versão 1.14 e só tinha o resultado guardado. As árvores foram refeitas com as espécies indicadas para o lugar.</p>':''}`,[{t:'Fechar',cls:'y',f:()=>fecharSheet()},{t:'Mudar o nome',f:()=>mtBatiza(M,()=>mtPlaca(M))}]);
 const cv=document.getElementById('mtPerf');if(cv)mtPerfil(cv.getContext('2d'),F,mtAba)}
function mtPlacaSp(M){const n={};for(const x of mtArvs(M))n[x.sp]=(n[x.sp]||0)+1;const l=Object.entries(n).sort((a,b)=>b[1]-a[1]);return `<p class="sm">Você plantou: ${l.slice(0,8).map(([s,q])=>`${SP[s].nome} (${q})`).join(', ')}${l.length>8?` e mais ${l.length-8}`:''}.</p>`}
function mtBatiza(M,fim){sheet('Que nome esta mata vai ter?',`<label class="sm"><input id="mtNm" maxlength="34" value="${esc(M.n)}" style="width:100%;font-size:18px"></label><p class="sm dim">O nome fica na placa da entrada e no mapa.</p>`,[{t:'Pronto',cls:'y',f:()=>{const v=(document.getElementById('mtNm').value||'').trim().slice(0,34);if(v)M.n=v;if(NOME_CENA.bosque&&G.mataSel===M.id)NOME_CENA.bosque=M.n;salvar();fecharSheet();if(fim)fim()}}])}
/* conclusão do projeto (chamada por prad.js no lugar da janela antiga) */
function mtConcluida(P,nota){if((typeof MANHA!=='undefined'&&MANHA.aberta)||!document.getElementById('sheet').hidden||(typeof FALA!=='undefined'&&FALA.on))return setTimeout(()=>mtConcluida(P,nota),500);const M=mtDe(P.mata);
 if(!M)return sheet('Projeto de restauração concluído',`<p>${P.resultado}</p>`,[{t:'Fechar',cls:'y',f:()=>fecharSheet()}]);
 mtAba='hoje';sheet('Esta mata agora fica',`<canvas id="mtPerf" width="240" height="104"></canvas><p><b>${nota===2?'A área já se sustenta sozinha.':nota===1?'A área está se recuperando, mais devagar.':'Muita muda morreu, mas o que ficou vivo continua.'}</b> Ela vira um lugar no seu mapa e segue crescendo. Não precisa mais de capina.</p>
 <label class="sm"><b>Nome da mata</b><input id="mtNm" maxlength="34" value="${esc(M.n)}" style="width:100%;font-size:18px"></label><p class="sm dim">${P.resultado}</p>`,[{t:'Pôr a placa',cls:'y',f:()=>{const v=(document.getElementById('mtNm').value||'').trim().slice(0,34);if(v)M.n=v;salvar();fecharSheet();sfx('nivel');toast(`${M.n} está no mapa. Dá para visitar quando quiser.`,5000)}}]);
 const cv=document.getElementById('mtPerf');if(cv)mtPerfil(cv.getContext('2d'),M,'hoje')}

/* ===== mapa e lista ===== */
function mtLista(){if(!G.matas||!G.matas.length)return '';const z=ZONAS[scene.nome],no=scene.nome==='casa'||(z&&z.onibus);
 return `<h3>Minhas matas</h3><div class="mtlist">${G.matas.slice().reverse().map(M=>{const mm=mtMaior(M);return `<div class="mtit2"><canvas width="24" height="28" data-mt="${M.id}"></canvas><div><b>${esc(M.n)}</b><span class="sm dim">${mtAnosTxt(mtAnos(M))}${mm?` · até ${Math.round(mm.a)} m`:''} · ${mtEsp(M).length} espécies${typeof chgTem==='function'&&chgTem(M)?' · <b style="color:#2E7A2A">pegada nova</b>':''}</span></div>${scene.nome==='bosque'&&G.mataSel===M.id?'<span class="tag g">Aqui</span>':`<button data-fn="mtIr" data-id="${M.id}" ${no?'disabled':''}>Ir</button>`}</div>`}).join('')}</div>`}
function mtPintaLista(){SHEETFN.mtIr=ds=>mtIr(ds.id);document.querySelectorAll('#sheet canvas[data-mt]').forEach(cv=>{const M=mtDe(cv.dataset.mt),mm=M&&mtMaior(M),c=cv.getContext('2d');c.imageSmoothingEnabled=false;if(!mm)return;const s=typeof spriteFase==='function'&&spriteFase(mm.sp,faseArv(mm.sp,mm.a));if(s){const k=Math.min(24/s[1],28/s[2]);c.drawImage(s[0],Math.round(12-s[1]*k/2),Math.round(28-s[2]*k),Math.round(s[1]*k),Math.round(s[2]*k))}else drawMuda(c,12,26,mm.sp,6)})}
{const a0=abrirMapa;abrirMapa=function(...a){a0(...a);const sh=document.getElementById('sheet'),h=mapaTab==='regiao'&&mtLista();if(!h||sh.hidden)return;const g=sh.querySelector('.bb .grid');if(g){g.insertAdjacentHTML('beforebegin',h);mtPintaLista()}}}
{const a0=abrirPrad;abrirPrad=function(...a){a0(...a);const sh=document.getElementById('sheet'),h=mtLista(),bb=sh.querySelector('.bb');if(!h||sh.hidden||!bb)return;let velho=[...bb.querySelectorAll('h3')].find(x=>x.textContent==='Concluídos');if(velho){while(velho.nextSibling)velho.nextSibling.remove();velho.remove()}bb.insertAdjacentHTML('beforeend',h);mtPintaLista()}}
{const st=document.createElement('style');st.textContent=`#mtPerf{width:100%;height:auto;image-rendering:pixelated;display:block;border:3px solid var(--edge);border-radius:3px;margin:6px 0}.mtabas button{flex:1}
.mtl{display:flex;flex-direction:column;gap:2px;margin:6px 0}.mtl div{display:grid;grid-template-columns:minmax(96px,.8fr) 1.6fr;gap:8px;font-size:15px;line-height:1.3;border-bottom:1px solid rgba(138,90,46,.25);padding:3px 0}.mtl span{color:var(--dim)}.mtl b{font-weight:700}
.mtlist{display:flex;flex-direction:column;gap:6px;margin:6px 0 10px}.mtit2{display:grid;grid-template-columns:36px minmax(0,1fr) auto;gap:8px;align-items:center;background:rgba(255,250,235,.65);border:2px solid #C8A068;border-radius:4px;padding:5px 8px}.mtit2 canvas{width:36px;height:42px;image-rendering:pixelated}.mtit2 div{display:flex;flex-direction:column;min-width:0}`;document.head.appendChild(st)}
