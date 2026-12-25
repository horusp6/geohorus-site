"use strict";
/* ---------- três áreas em cada bioma e bordas com a vegetação de cada lugar (versão 1.5.0) ----------
   Cada bioma que se visita de ônibus ganhou mais duas áreas, a pé, saindo pela direita do mapa:
     Cerrado: chapada → vereda dos buritis → campo rupestre
     Caatinga: sertão → riacho temporário → lajedo e serrote
     Amazônia: várzea → igapó → terra firme
     Pantanal: campo alagável → cordilheira → baía e corixo
     Pampa: campo e capão → banhado → butiazal
   A Mata Atlântica já tinha três: mata secundária, mata primária e restinga.
   As árvores da borda de cada mapa agora são as do próprio bioma. */
const ETAPAS={
 cerrado2:{mae:'cerrado',n:'Vereda dos buritis',txt:'Veredas são brejos com fileiras de buriti, nas nascentes do Cerrado. O solo encharcado guarda a água que alimenta os rios, por isso as veredas são Áreas de Preservação Permanente (Código Florestal). Nos campos úmidos em volta cresce o capim-dourado.'},
 cerrado3:{mae:'cerrado',n:'Campo rupestre',txt:'Campos sobre afloramentos de rocha, nas serras do Cerrado. Muitas plantas só existem ali, como as canelas-de-ema e as sempre-vivas. O solo é raso: as árvores ficam baixas e tortas.'},
 caatinga2:{mae:'caatinga',n:'Riacho temporário',txt:'Na Caatinga muitos rios só correm na época das chuvas. Na beira ficam árvores que não perdem as folhas na seca, como o juazeiro, cujas raízes alcançam a água funda.'},
 caatinga3:{mae:'caatinga',n:'Lajedo e serrote',txt:'Lajedos são grandes rochas lisas. Nas cavidades (caldeirões) a água da chuva fica guardada por meses e mata a sede de bichos e pessoas. Em volta crescem cactos e macambiras.'},
 amazonia2:{mae:'amazonia',n:'Igapó',txt:'Floresta alagada por rios de água preta durante meses. As árvores e palmeiras aguentam o tronco dentro da água, e muitos peixes comem os frutos que caem e espalham as sementes rio abaixo.'},
 amazonia3:{mae:'amazonia',n:'Terra firme',txt:'Floresta que nunca alaga, com árvores emergentes de mais de 50 metros, como a castanheira. A castanha depende da cutia, que enterra as sementes e esquece algumas: assim nascem árvores novas.'},
 pantanal2:{mae:'pantanal',n:'Cordilheira',txt:'Faixas de terra um pouco mais altas que não alagam na cheia. Têm mata com piúvas e acuris e servem de abrigo para o gado e os bichos durante a enchente.'},
 pantanal3:{mae:'pantanal',n:'Baía e corixo',txt:'Baías são lagoas; corixos são canais que ligam as baías aos rios. Na beira, o carandá forma palmeirais e o cambará se espalha pelos campos, formando os cambarazais.'},
 pampa2:{mae:'pampa',n:'Banhado',txt:'Áreas úmidas do Pampa, com juncos, aves aquáticas e capivaras. A corticeira-do-banhado, de flores vermelhas, aguenta raízes alagadas e é a flor nacional da Argentina e do Uruguai.'},
 pampa3:{mae:'pampa',n:'Butiazal e capão',txt:'Butiazais são campos com palmeiras de butiá; capões são ilhas de mato no meio do campo. As cercas de pedra (taipas) foram erguidas por tropeiros há mais de um século. Muitos butiazais estão ameaçados por lavouras.'}};
for(const k in ETAPAS)NOME_CENA[k]=ETAPAS[k].n;
// trilha de 2 de largura; atravessa a água com pontezinha
function trilhaEt(sc,pts,ch='e'){const {W,H,t}=sc,tr=sc._trilha=sc._trilha||new Set(),put=(x,y)=>{if(x<0||y<0||x>=W||y>=H)return;const i=y*W+x;t[i]='wo'.includes(t[i])?'r':ch;tr.add(i)};
 for(let k=0;k<pts.length-1;k++){let [x,y]=pts[k];const [x2,y2]=pts[k+1];for(;;){put(x,y);put(x+1,y);put(x,y+1);put(x+1,y+1);if(x===x2&&y===y2)break;if(x!==x2)x+=Math.sign(x2-x);else y+=Math.sign(y2-y)}}}
function limpaTrilha(sc){const {W,t}=sc,tr=sc._trilha||new Set(),naTrilha=o=>{for(let y=o.y;y<o.y+o.h;y++)for(let x=o.x;x<o.x+o.w;x++)if(tr.has(y*W+x))return true;return false};
 const r=mulberry(W*31+sc.H);
 for(const o of sc.base.slice()){if(!naTrilha(o))continue;if(o.k!=='arvore'){sc.base.splice(sc.base.indexOf(o),1);continue}
  for(let k=0;k<600;k++){const x=2+Math.floor(r()*(W-5)),y=2+Math.floor(r()*(sc.H-5));let ok=true;for(let yy=y-1;yy<y+3;yy++)for(let xx=x-1;xx<x+3;xx++)if('Twr'.includes(t[yy*W+xx])||tr.has(yy*W+xx)||sc.base.some(a=>a!==o&&xx>=a.x&&xx<a.x+a.w&&yy>=a.y&&yy<a.y+a.h))ok=false;if(ok){o.x=x;o.y=y;break}}}
 sc.perigo=sc.perigo.filter(p=>!tr.has(p.y*W+p.x));sc.recalc()}
// abre a saída leste da área principal do bioma
function abrirLeste(sc,x0,y){trilhaEt(sc,[[x0,y],[sc.W-1,y]]);limpaTrilha(sc)}
function novaEtapa(nome,W,H,base,seed,o){const sc=novaCena(nome,W,H,base),t=sc.t,rng=mulberry(seed);o.terreno(t,W,H);
 const y0=o.y0,y1=o.y1??o.y0;sc._trilha=new Set();trilhaEt(sc,[[0,y0],...(o.pts||[]),[o.leste?W-1:Math.floor(W/2),y1]]);
 sc.objs.push({k:'marco',e:nome,x:3,y:y0-2,w:1,h:1,act:1});
 sc.labels=o.labels||[];sc.quente=o.quente;sc.sombra=o.sombra;
 prepararCena(sc,rng,{especies:o.esp,qtd:o.qtd,inicio:[[1,y0],[1,y0+1]],lugar:o.lugar,decos:o.decos,perigos:o.perigos});
 limpaTrilha(sc);return sc}
const ondula=(x,y,a,b,c)=>Math.sin(x*a)+Math.sin(y*b+c)+(H2(x,y)%100)/120;
/* --- Cerrado --- */
SCN.cerrado2=novaEtapa('cerrado2',40,24,'v',31001,{y0:11,y1:11,leste:1,pts:[[10,11],[14,16],[26,16],[29,11]],labels:[['◄ CHAPADA',3,9.8],['CAMPO RUPESTRE ►',35,9.8]],quente:1,
 terreno:(t,W,H)=>{for(let y=1;y<H-1;y++){const x0=Math.round(20+5*Math.sin(y*.3));for(let x=1;x<W-1;x++){const d=Math.abs(x-x0);if(d===0)t[y*W+x]='w';else if(d<4)t[y*W+x]='B';else if(ondula(x,y,.3,.4,1)>1.3)t[y*W+x]='c'}}},
 esp:['buriti','jatoba','barbatimao'],qtd:sp=>sp==='buriti'?5:2,lugar:(sp,x,y)=>sp==='buriti'?Math.abs(x-Math.round(20+5*Math.sin(y*.3)))<5:true,
 decos:[['taboa',1,1,40,ch=>ch==='B'],['capimdourado',1,1,40,ch=>ch==='v'],['arbusto',1,1,20,ch=>ch==='c'],['cupim',1,1,8,ch=>ch==='c']],perigos:[['lavape',4,ch=>ch==='c']]});
SCN.cerrado3=novaEtapa('cerrado3',38,24,'c',31002,{y0:11,pts:[[12,11],[12,6],[24,6]],labels:[['◄ VEREDA',3,9.8]],quente:1,
 terreno:(t,W,H)=>{for(let y=1;y<H-1;y++)for(let x=1;x<W-1;x++){const v=ondula(x,y,.35,.33,2);if(v>.9)t[y*W+x]='j';else if(H2(x*3,y*5)%23===0)t[y*W+x]='e'}},
 esp:['pequi','cagaita','mangaba','baru','barbatimao'], decos:[['canelaema',1,1,45],['sempreviva',1,1,40,ch=>ch==='c'],['pedra',1,1,30],['arbusto',1,1,20,ch=>ch==='c']],perigos:[['lavape',5,ch=>ch==='c'],['espinho',4,ch=>ch==='c']]});
/* --- Caatinga --- */
SCN.caatinga2=novaEtapa('caatinga2',40,24,'k',31003,{y0:12,y1:12,leste:1,pts:[[10,12],[10,18],[30,18],[30,12]],labels:[['◄ SERTÃO',3,10.8],['LAJEDO ►',36,10.8]],quente:1,
 terreno:(t,W,H)=>{for(let x=1;x<W-1;x++){const y0=Math.round(9+3*Math.sin(x*.25));for(let y=y0-1;y<=y0+1;y++)t[y*W+x]=(y===y0&&H2(x,7)%5===0)?'w':'s'}},
 esp:['juazeiro','umbu','imburana','angico'],qtd:sp=>sp==='juazeiro'?4:2,lugar:(sp,x,y)=>sp==='juazeiro'?Math.abs(y-(9+3*Math.sin(x*.25)))<4:true,
 decos:[['cacto',1,1,25,ch=>ch==='k'],['macambira',1,1,30,ch=>ch==='k'],['arbusto',1,1,30,ch=>ch==='k'],['pedra',1,1,15]],perigos:[['xique',8,ch=>ch==='k']]});
SCN.caatinga3=novaEtapa('caatinga3',38,24,'k',31004,{y0:12,pts:[[14,12],[14,7],[22,7]],labels:[['◄ RIACHO',3,10.8]],quente:1,
 terreno:(t,W,H)=>{for(let y=1;y<H-1;y++)for(let x=1;x<W-1;x++){const v=ondula(x,y,.25,.3,.5);if(v>1.05)t[y*W+x]=(v>1.75&&H2(x,y)%3===0)?'w':'j'}},
 esp:['catingueira','aroeirasertao','umbu','angico'],lugar:(sp,x,y)=>true,
 decos:[['cacto',1,1,45],['macambira',1,1,45],['bromelia',1,1,15],['pedra',1,1,25]],perigos:[['xique',10,ch=>ch==='k'],['cacto',5,ch=>ch==='k']]});
/* --- Amazônia --- */
SCN.amazonia2=novaEtapa('amazonia2',42,26,'f',31005,{y0:12,y1:12,leste:1,pts:[[12,12],[12,6],[28,6],[30,12]],labels:[['◄ VÁRZEA',3,10.8],['TERRA FIRME ►',37,10.8]],sombra:1,quente:1,
 terreno:(t,W,H)=>{for(let y=1;y<H-1;y++)for(let x=1;x<W-1;x++){const v=ondula(x,y,.32,.28,1.5);if(v>.75)t[y*W+x]='w';else if(v>.35)t[y*W+x]='B'}},
 esp:['acai','andiroba','seringueira','inga'],qtd:sp=>sp==='acai'?4:2,lugar:(sp,x,y,tr)=>true,
 decos:[['grande',2,2,50,ch=>ch==='f'],['taboa',1,1,25,ch=>ch==='B'],['cipo',1,1,25,ch=>ch==='f'],['tronco',2,1,8,ch=>ch==='f']],perigos:[['jacare',5,ch=>ch==='B'],['jararaca',3,ch=>ch==='f']]});
SCN.amazonia3=novaEtapa('amazonia3',40,26,'q',31006,{y0:12,pts:[[14,12],[14,18],[26,18]],labels:[['◄ IGAPÓ',3,10.8]],sombra:1,quente:1,
 terreno:(t,W,H)=>{for(let y=1;y<H-1;y++)for(let x=1;x<W-1;x++)if(ondula(x,y,.4,.45,0)<-1)t[y*W+x]='f'},
 esp:['castanha','cupuacu','seringueira','andiroba'],qtd:sp=>sp==='castanha'?4:2,lugar:()=>true,
 decos:[['grande',2,2,90],['cipo',1,1,50],['xaxim',1,1,20],['tronco',2,1,12]],perigos:[['jararaca',5],['lavape',4]]});
/* --- Pantanal --- */
SCN.pantanal2=novaEtapa('pantanal2',40,24,'g',31007,{y0:12,y1:12,leste:1,pts:[[12,12],[12,17],[28,17],[28,12]],labels:[['◄ CAMPO ALAGÁVEL',4.5,10.8],['BAÍA ►',37,10.8]],quente:1,
 terreno:(t,W,H)=>{for(let y=1;y<H-1;y++)for(let x=1;x<W-1;x++){const v=ondula(x,y,.3,.35,2);if(v<-1.1)t[y*W+x]='v';else if(v>1.2)t[y*W+x]='f'}},
 esp:['piuva','acuri','jenipapo','inga'],qtd:sp=>sp==='acuri'?3:2,lugar:()=>true,
 decos:[['grande',2,2,40,ch=>ch!=='v'],['cupim',1,1,15,ch=>ch==='g'],['arbusto',1,1,25],['taboa',1,1,10,ch=>ch==='v']],perigos:[['lavape',6,ch=>ch==='g']]});
SCN.pantanal3=novaEtapa('pantanal3',40,24,'v',31008,{y0:12,pts:[[10,12],[10,5],[24,5]],labels:[['◄ CORDILHEIRA',4,10.8]],quente:1,
 terreno:(t,W,H)=>{for(let y=1;y<H-1;y++)for(let x=1;x<W-1;x++){const dx=(x-26)/9,dy=(y-15)/5.5,d=dx*dx+dy*dy;if(d<1)t[y*W+x]='w';else if(d<1.6)t[y*W+x]='B';else if(ondula(x,y,.3,.3,1)>1.4)t[y*W+x]='g'}},
 esp:['caranda','cambara','novateiro','inga'],qtd:sp=>sp==='caranda'?5:sp==='cambara'?3:2,lugar:(sp,x,y)=>true,
 decos:[['taboa',1,1,45,ch=>ch==='B'],['aguape',1,1,30,ch=>ch==='w'],['arbusto',1,1,20,ch=>ch!=='B'],['cupim',1,1,10,ch=>ch==='g']],perigos:[['jacare',7,ch=>ch==='B']]});
/* --- Pampa --- */
SCN.pampa2=novaEtapa('pampa2',40,24,'v',31009,{y0:10,y1:10,leste:1,pts:[[10,10],[10,15],[28,15],[28,10]],labels:[['◄ CAMPO',3,8.8],['BUTIAZAL ►',36,8.8]],
 terreno:(t,W,H)=>{for(let y=1;y<H-1;y++)for(let x=1;x<W-1;x++){const v=ondula(x,y,.33,.38,.7);if(v>1)t[y*W+x]='w';else if(v>-.2)t[y*W+x]='B'}},
 esp:['corticeira','timbauva','pitanga'],qtd:sp=>sp==='corticeira'?4:2,lugar:(sp,x,y)=>true,
 decos:[['taboa',1,1,60,ch=>ch==='B'],['aguape',1,1,20,ch=>ch==='w'],['arbusto',1,1,15,ch=>ch==='v']],perigos:[['espinho',4,ch=>ch==='v']]});
SCN.pampa3=novaEtapa('pampa3',38,24,'g',31010,{y0:10,pts:[[12,10],[12,16],[24,16]],labels:[['◄ BANHADO',3,8.8]],
 terreno:(t,W,H)=>{for(let y=1;y<H-1;y++)for(let x=1;x<W-1;x++){const v=ondula(x,y,.28,.3,2.5);if(v>1.35)t[y*W+x]='j'}},
 esp:['butia','goiabaserrana','aroeira','pitanga'],qtd:sp=>sp==='butia'?6:2,lugar:()=>true,
 decos:[['pedra',1,1,40],['arbusto',1,1,30,ch=>ch==='g'],['grande',2,2,14,(ch,x)=>x>24]],perigos:[['espinho',6,ch=>ch==='g']]});

/* --- ligações entre as áreas --- */
const LIGA=[['cerrado','cerrado2','cerrado3',12],['caatinga','caatinga2','caatinga3',10],['amazonia','amazonia2','amazonia3',10],['pantanal','pantanal2','pantanal3',12],['pampa','pampa2','pampa3',9]];
const X_TRILHA={cerrado:26,caatinga:34,amazonia:27,pantanal:40,pampa:38};
const entraEtapa=(k,x,y,dir)=>{irZona(k,x,y,dir);const E=ETAPAS[k];if(E){G.etapas=G.etapas||{};if(G.etapas[k]==null){G.etapas[k]=G.dia+1;ganhaXP(15);sfx('nivel');log(`Descobriu: ${E.n} (${ZONAS[E.mae].nome}).`,'good');toast(`Nova área: ${E.n}! Leia a placa para saber mais.`,5000)}}};
for(const [m,a2,a3,ym] of LIGA){const M=SCN[m],S2=SCN[a2],S3=SCN[a3];
 abrirLeste(M,X_TRILHA[m],ym);M.labels.push([`${ETAPAS[a2].n.toUpperCase()} ►`,M.W-ETAPAS[a2].n.length*.32-1.5,ym-1.2]);
 M.saidas.push({teste:x=>x>M.W-.55,ir:()=>entraEtapa(a2,1.4,S2._y0+1.6,'right')});
 S2.saidas.push({teste:x=>x<.45,ir:()=>irZona(m,M.W-1.5,ym+1.6,'left')},{teste:x=>x>S2.W-.55,ir:()=>entraEtapa(a3,1.4,S3._y0+1.6,'right')});
 S3.saidas.push({teste:x=>x<.45,ir:()=>irZona(a2,S2.W-1.5,S2._y1+1.6,'left')})}
// o mapa e o ônibus tratam a área como parte do bioma
{const comoMae=f=>function(...a){const e=scene&&ETAPAS[scene.nome];if(!e)return f(...a);const s=scene;scene=Object.assign({},s,{nome:e.mae});try{return f(...a)}finally{scene=s}};
 podeViajar=comoMae(podeViajar);desenhaRegiao=comoMae(desenhaRegiao)}
// gente dos biomas aparece também nas outras áreas
{const gg=gerarGente;gerarGente=function(){gg();const r=mulberry(G.dia*31+7);for(const g of G.gente){const subs=Object.keys(ETAPAS).filter(k=>ETAPAS[k].mae===g.cena);if(!subs.length||r()<.4)continue;const k=subs[Math.floor(r()*subs.length)],p=lugarLivre(SCN[k],r);Object.assign(g,{cena:k,x:p.x,y:p.y,hx:p.x,hy:p.y})}}}
// bichos
for(const [b,l] of Object.entries({capivara:{cerrado2:3,pantanal3:4,pampa2:4,amazonia2:1},tucano:{amazonia2:2,amazonia3:3,pantanal2:2},morpho:{amazonia3:3,amazonia2:2},tatu:{cerrado3:2,caatinga2:2,pampa3:2},
 queroquero:{pampa3:3,pampa2:2,cerrado2:1},bemtevi:{caatinga2:2,pantanal2:2,cerrado3:1,pampa3:1},sagui:{caatinga2:1,caatinga3:2},quati:{pantanal2:2,amazonia3:1},saira:{amazonia3:2}}))if(BICHOS[b])Object.assign(BICHOS[b].cenas,l);

/* --- placa de cada área --- */
DESENHO_OBJ.marco=(c,o)=>{const X=o.x*TS,Y=o.y*TS;comContorno(c,X+8,Y+15,cc=>{R(cc,'#5A3414',X+7,Y-6,2,21);R(cc,'#8A5A2A',X-3,Y-14,22,11);R(cc,'#B07A40',X-3,Y-14,22,2);R(cc,'#FFF4D6',X-1,Y-10,18,1);R(cc,'#FFF4D6',X-1,Y-7,12,1);
 if(!(G.etapasLidas||{})[o.e]&&Math.floor(performance.now()/400)%2)R(cc,'#F2C230',X+15,Y-18,3,3)},'#2A1A0C')};
ROTULO_OBJ.marco=o=>`Placa: ${ETAPAS[o.e].n}`;
ACAO_OBJ.marco=o=>{const E=ETAPAS[o.e];G.etapasLidas=G.etapasLidas||{};const nova=!G.etapasLidas[o.e];G.etapasLidas[o.e]=1;if(nova){ganhaXP(10);juiceTexto('+10 XP','#F2C230')}
 const sc=SCN[o.e],esp=[...new Set(sc.base.filter(a=>a.k==='arvore').map(a=>a.sp))];
 sheet(E.n,`<p class="sm dim">${ZONAS[E.mae].nome}</p><p>${E.txt}</p><p class="sm">Matrizes nesta área: <b>${esp.map(s=>SP[s].nome).join(', ')}</b>.</p>`,[{t:'Continuar',cls:'y',f:()=>fecharSheet()}])};
// guarda as linhas das trilhas para as ligações
for(const [k,y0,y1] of [['cerrado2',11,11],['cerrado3',11],['caatinga2',12,12],['caatinga3',12],['amazonia2',12,12],['amazonia3',12],['pantanal2',12,12],['pantanal3',12],['pampa2',10,10],['pampa3',10]]){SCN[k]._y0=y0;SCN[k]._y1=y1??y0}

/* --- decorações novas --- */
Object.assign(DECO_EXTRA,{
 capimdourado:(c,o,X,Y,cx,gy)=>{for(let i=0;i<6;i++){const xx=cx-6+i*2+(i%2);R(c,'#8A8A40',xx,gy-9+(i%3),1,9-(i%3));R(c,'#E8C040',xx,gy-11+(i%3),2,2);R(c,'#FFE070',xx,gy-11+(i%3),1,1)}},
 canelaema:(c,o,X,Y,cx,gy,v)=>{R(c,'rgba(0,0,0,.2)',cx-5,gy-2,10,3);R(c,'#3A3430',cx-1,gy-14,3,14);R(c,'#3A3430',cx-5,gy-12,4,2);R(c,'#3A3430',cx+2,gy-16,4,2);
  for(const [dx,dy] of [[-5,-14],[3,-18],[0,-17]]){for(let i=0;i<5;i++)R(c,'#7A9A58',cx+dx-2+i,gy+dy-Math.abs(i-2),1,3)}if(v%2===0){R(c,'#B88AE0',cx+3,gy-21,3,2);R(c,'#E8D8F8',cx+4,gy-21,1,1)}},
 sempreviva:(c,o,X,Y,cx,gy)=>{for(let i=0;i<5;i++){const xx=cx-5+i*2+(i%2),h=8+(i*3)%5;R(c,'#9A9A70',xx,gy-h,1,h);R(c,'#F4F0E0',xx-1,gy-h-2,3,2);R(c,'#FFFFFF',xx,gy-h-2,1,1)}},
 aguape:(c,o,X,Y,cx,gy)=>{blob(c,cx-3,gy-5,4,2,'#3E8A3A');blob(c,cx+3,gy-4,4,2,'#4E9A3C');R(c,'#B898E8',cx-1,gy-9,3,3);R(c,'#F2C230',cx,gy-8,1,1)}});
// taipa de pedra no butiazal
SOLIDOS_EXTRA_Y();function SOLIDOS_EXTRA_Y(){const sc=SCN.pampa3,W=sc.W;for(let x=4;x<W-4;x++)if(sc.t[4*W+x]==='g'&&!sc.base.some(o=>x>=o.x&&x<o.x+o.w&&4>=o.y&&4<o.y+o.h))sc.t[4*W+x]='Y';const r0=sc.recalc;sc.recalc=()=>{r0();for(let x=0;x<W;x++)if(sc.t[4*W+x]==='Y')sc.solid[4*W+x]=1};sc.recalc()}
{const dte=drawTileExtra;drawTileExtra=function(c,ch,x,y,X,Y,h,a,b){if(ch!=='Y')return dte(c,ch,x,y,X,Y,h,a,b);R(c,'#A8C878',X,Y,TS,TS);for(let i=0;i<3;i++)for(let j=0;j<3;j++){const hh=H(x*5+i,y*3+j);R(c,['#8A8678','#A8A494','#787468'][hh%3],X+i*5+(j%2)*2,Y+4+j*4,5,4);R(c,'#C8C4B4',X+i*5+(j%2)*2,Y+4+j*4,4,1)}R(c,'rgba(0,0,0,.2)',X,Y+15,TS,1)}}

/* ---------- árvores da borda: vegetação de cada bioma ---------- */
const ESTILO_BORDA={primaria:'primaria',restinga:'restinga',cerrado:'cerrado',cerrado3:'cerrado',cerrado2:'vereda',caatinga:'caatinga',caatinga2:'caatinga',caatinga3:'caatinga',
 amazonia:'amazonia',amazonia2:'amazonia',amazonia3:'amazonia',pantanal:'pantanal',pantanal2:'pantanal',pantanal3:'pantanal',pampa:'pampa',pampa2:'pampa',pampa3:'pampa'};
const BORDA={
 primaria:(c,X,Y,h)=>{R(c,'#3A7230',X,Y,TS,TS);R(c,'#3A2A1A',X+7,Y+8,3,8);R(c,'#5A4030',X+7,Y+8,1,8);blob(c,X+8,Y+4,9,6,'#0E2A14');blob(c,X+8,Y+3,8,5,'#1E4A26');blob(c,X+5,Y+1,3,2,'#2E6A30');R(c,'#3E7A3A',X+4,Y,2,1);
  if(h%3===0)R(c,'#2A4A1A',X+13,Y+4,1,12);if(h%5===0){R(c,'#C83A2A',X+2,Y+11,3,2);R(c,'#4E9A3C',X+1,Y+12,5,2)}},
 restinga:(c,X,Y,h)=>{R(c,'#E8D8A8',X,Y,TS,TS);R(c,'#D0C090',X+(h%9),Y+(h>>4)%12,3,1);
  if(h%3===0){R(c,'#8A8A78',X+7,Y+3,2,13);for(let i=0;i<7;i++){const dy=Math.floor(i*i/8);R(c,'#4E8A3A',X+6-i,Y+2+dy,1,2);R(c,'#5A9A40',X+9+i,Y+2+dy,1,2)}R(c,'#4E8A3A',X+7,Y-3,2,6);R(c,'#E8A030',X+6,Y+5,4,2)}
  else{R(c,'#4A3A2A',X+7,Y+11,2,5);blob(c,X+8,Y+8,8,6,'#2A5A2A');blob(c,X+8,Y+7,7,5,'#3E7A34');R(c,'#6AA048',X+4,Y+4,3,2);if(h%4===1){R(c,'#F4F0E0',X+3,Y+8,2,2);R(c,'#F06A8A',X+11,Y+6,2,2)}}},
 cerrado:(c,X,Y,h)=>{R(c,'#C0B068',X,Y,TS,TS);R(c,'#A09048',X+(h%11),Y+12,1,3);R(c,'#A09048',X+(h%7)+5,Y+13,1,2);
  if(h%4===0){R(c,'#4A3426',X+7,Y+10,2,6);blob(c,X+8,Y+9,6,4,'#6A7A30');blob(c,X+7,Y+8,5,3,'#8A9A48');R(c,'#E8C040',X+3,Y+13,2,2)}
  else{const tr='#4A3426';R(c,tr,X+7,Y+11,2,5);R(c,tr,X+8,Y+8,2,4);R(c,tr,X+6,Y+6,2,3);R(c,tr,X+10,Y+6,2,3);R(c,'#2A1E16',X+7,Y+13,1,1);
   blob(c,X+5,Y+4,5,3,'#4E6A28');blob(c,X+11,Y+4,5,3,'#4E6A28');blob(c,X+5,Y+3,4,2,'#7A8A3A');blob(c,X+11,Y+3,4,2,'#7A8A3A');R(c,'#A0A858',X+3,Y+2,3,1);R(c,'#A0A858',X+10,Y+2,3,1)}},
 vereda:(c,X,Y,h)=>{R(c,'#5A9040',X,Y,TS,TS);if(h%2===0){R(c,'#8A8A78',X+7,Y+2,2,14);for(let i=0;i<9;i++){const a=-Math.PI+i*Math.PI/8;for(let r=2;r<9;r++)R(c,r>6?'#7AB050':'#3E7A30',X+8+Math.round(Math.cos(a)*r),Y+1+Math.round(Math.sin(a)*r*.7),1,1)}R(c,'#A8602A',X+6,Y+3,4,2)}
  else{blob(c,X+8,Y+8,8,7,'#1E4A22');blob(c,X+8,Y+7,7,6,'#2E6A2A');R(c,'#4A8A3A',X+4,Y+3,3,2)}},
 caatinga:(c,X,Y,h)=>{R(c,'#D8C49A',X,Y,TS,TS);R(c,'#B8A07A',X+(h%10),Y+(h>>3)%13,3,1);const chuva=G?mes()<5:false;
  if(h%3===0){const v='#4A8A50';R(c,v,X+7,Y+1,3,15);R(c,'#6AB070',X+7,Y+1,1,15);R(c,v,X+3,Y+5,2,6);R(c,v,X+3,Y+10,5,2);R(c,v,X+12,Y+3,2,7);R(c,v,X+10,Y+9,4,2);R(c,'#F4F0E0',X+8,Y,1,1)}
  else{const tr='#8A8070';R(c,tr,X+7,Y+6,2,10);R(c,tr,X+3,Y+2,2,6);R(c,tr,X+4,Y+6,4,2);R(c,tr,X+11,Y+1,2,7);R(c,tr,X+9,Y+6,3,2);R(c,'#A89A80',X+1,Y+1,3,1);R(c,'#A89A80',X+12,Y,3,1);
   if(chuva){blob(c,X+8,Y+3,7,4,'#6A9A40');R(c,'#8AB858',X+5,Y+1,3,1)}else for(let i=0;i<6;i++){const hh=H(X+i,Y);R(c,'#6A6050',X+2+hh%12,Y+(hh>>4)%6,1,2)}}},
 amazonia:(c,X,Y,h)=>{R(c,'#2E6428',X,Y,TS,TS);if(h%4===0){R(c,'#6A5A48',X+7,Y,2,16);for(let i=0;i<8;i++){const dy=Math.floor(i*i/6);R(c,'#2E6A2A',X+6-i,Y-1+dy,1,2);R(c,'#3E7A34',X+9+i,Y-1+dy,1,2)}R(c,'#5A2A6A',X+6,Y+3,4,3)}
  else{R(c,'#3A2A1A',X+7,Y+10,3,6);blob(c,X+8,Y+6,9,8,'#0A2A10');blob(c,X+8,Y+5,8,7,'#1E5A2A');blob(c,X+5,Y+2,4,3,'#2E7A34');R(c,'#4A9A3A',X+4,Y+1,2,1);if(h%5===1)R(c,'#E8E070',X+11,Y+4,2,2)}},
 pantanal:(c,X,Y,h)=>{R(c,'#6AA048',X,Y,TS,TS);if(h%3===0){R(c,'#7A7468',X+7,Y+3,2,13);for(let j=Y+5;j<Y+16;j+=3)R(c,'#5A5448',X+7,j,2,1);blob(c,X+8,Y+2,6,4,'#5A8A6A');blob(c,X+8,Y+1,5,3,'#7AAA8A');R(c,'#2A3A1A',X+6,Y+4,4,1)}
  else{R(c,'#5A4030',X+7,Y+10,2,6);blob(c,X+8,Y+6,8,6,'#2E6A2A');blob(c,X+8,Y+5,7,5,'#4E8A3A');R(c,'#7AB050',X+4,Y+2,3,2);if(G&&[6,7,8].includes(mes())){R(c,'#F2D040',X+5,Y+4,2,2);R(c,'#F2D040',X+10,Y+6,2,2)}}},
 pampa:(c,X,Y,h)=>{R(c,'#A8C878',X,Y,TS,TS);R(c,'#8AA858',X+(h%12),Y+13,1,3);
  if(h%3===0){for(let i=0;i<3;i++)for(let j=0;j<3;j++){const hh=H(X+i,Y+j);R(c,['#8A8678','#A8A494','#787468'][hh%3],X+i*5+(j%2)*2,Y+5+j*4,5,4);R(c,'#C8C4B4',X+i*5+(j%2)*2,Y+5+j*4,4,1)}}
  else{R(c,'#4A3A2A',X+7,Y+11,2,5);blob(c,X+8,Y+8,8,6,'#2A5A2A');blob(c,X+8,Y+7,7,5,'#3E6A30');R(c,'#6A9A48',X+4,Y+4,3,2);if(h%4===1)R(c,'#E8402A',X+11,Y+6,2,2)}}};
{const dt0=drawTile;drawTile=function(c,ch,x,y){if(ch==='T'&&scene){const e=ESTILO_BORDA[scene.nome];if(e){BORDA[e](c,x*TS,y*TS,H(x,y));return}}dt0(c,ch,x,y)}}

/* ---------- árvores com o formato real de cada espécie (palmeiras e copas largas) ----------
   Carandá: palmeira de leque, tronco com a base das folhas velhas. Açaí: touceira de vários
   troncos finos. Acuri: tronco curto e grosso, folhas enormes e arqueadas. Butiá: folhas
   cinza-azuladas bem curvadas. Timbaúva: copa muito larga e baixa, frutos pretos em forma de orelha. */
{const dg0=drawTreeGen;drawTreeGen=function(c,o,cx,gy,fl,fr,pts){const d=SP[o.sp],f=d.cor,dk=tom(f,.68),lt=tom(f,1.32);
 switch(o.sp){
  case 'caranda':{R(c,'#7A7468',cx,gy-30,3,30);for(let j=gy-28;j<gy;j+=3)R(c,'#5A5448',cx-1,j,5,1);
   for(let i=0;i<11;i++){const a=-Math.PI*1.05+i*Math.PI*1.1/10;for(let k=2;k<10;k++)R(c,k>7?lt:f,cx+1+Math.round(Math.cos(a)*k),gy-33+Math.round(Math.sin(a)*k*.8),1,2)}
   blob(c,cx+1,gy-32,3,2,dk);if(fr)pts(10,cx-6,gy-30,14,6,(x,y)=>R(c,d.fr,x,y,1,2));return}
  case 'acai':{for(const [dx,h] of [[-6,26],[0,32],[6,22]]){R(c,'#6A5A48',cx+dx,gy-h,2,h);for(let i=0;i<7;i++){const dy=Math.floor(i*i/5);R(c,f,cx+dx-1-i,gy-h-2+dy,1,1);R(c,f,cx+dx+2+i,gy-h-2+dy,1,1);R(c,lt,cx+dx-1-i,gy-h-1+dy,1,1)}
    R(c,f,cx+dx,gy-h-6,2,5);if(fr)pts(6,cx+dx-2,gy-h+2,6,4,(x,y)=>R(c,d.fr,x,y,2,2))}return}
  case 'acuri':{R(c,'#7A6A58',cx-2,gy-16,6,16);for(let j=gy-15;j<gy;j+=3)R(c,'#5A4A3A',cx-2,j,6,1);
   for(let i=0;i<14;i++){const dy=Math.floor(i*i/10);R(c,f,cx-2-i,gy-20+dy,1,3);R(c,f,cx+3+i,gy-20+dy,1,3);if(i%2){R(c,lt,cx-2-i,gy-21+dy,1,1);R(c,lt,cx+3+i,gy-21+dy,1,1)}}
   for(let i=0;i<8;i++){R(c,f,cx,gy-21-i,2,1);R(c,f,cx-1-Math.floor(i/2),gy-21-i,1,1);R(c,f,cx+2+Math.floor(i/2),gy-21-i,1,1)}if(fr)pts(10,cx-5,gy-17,12,5,(x,y)=>R(c,d.fr,x,y,2,2));return}
  case 'butia':{const az='#7A9A9A',azc='#A8C4C0';R(c,'#6A6050',cx-2,gy-12,6,12);for(let j=gy-11;j<gy;j+=2)R(c,'#4A4030',cx-2,j,6,1);
   for(let i=0;i<10;i++){const dy=Math.floor(i*i/5)-2;R(c,az,cx-2-i,gy-16+dy,1,2);R(c,az,cx+3+i,gy-16+dy,1,2);if(i%2){R(c,azc,cx-2-i,gy-17+dy,1,1);R(c,azc,cx+3+i,gy-17+dy,1,1)}}
   for(let i=0;i<6;i++)R(c,az,cx,gy-17-i,2,1);if(fr){R(c,'#6A4A2A',cx-3,gy-13,8,1);pts(10,cx-5,gy-13,12,5,(x,y)=>R(c,d.fr,x,y,2,2))}return}
  case 'timbauva':{R(c,'#5A4636',cx-2,gy-12,5,12);R(c,'#5A4636',cx-10,gy-15,9,2);R(c,'#5A4636',cx+3,gy-15,9,2);copa(c,cx,gy-19,20,6,f,dk,lt);copa(c,cx-12,gy-17,7,4,f,dk,lt);copa(c,cx+12,gy-17,7,4,f,dk,lt);
   if(fl)pts(14,cx-16,gy-24,32,10,(x,y)=>R(c,'#F4F0E0',x,y,1,1));if(fr)pts(6,cx-14,gy-18,28,6,(x,y)=>{R(c,'#2A1A10',x,y,3,3);R(c,'#4A3020',x,y,2,1)});return}}
 dg0(c,o,cx,gy,fl,fr,pts)}}
