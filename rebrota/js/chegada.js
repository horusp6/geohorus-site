"use strict";
/* ---------- o bicho que chega pelo que você plantou (1.14.0) ----------
   Cada árvore atrai os bichos que comem o fruto dela. Os 57 pares vêm de literatura lida (tabela comum aos dois jogos, em
   docs/bichos-e-frutos.md); D = a fonte diz que dispersa a semente, C = só diz que come (nesse caso o jogo não promete semente).
   Regra: o bicho vem quando a espécie plantada tem idade de fruto, está em safra e a mata já oferece o abrigo de que ele precisa
   (CHG_BICHO: sombra mínima, altura e idade; esses limites são decisão de jogo, a ordem segue a exigência de cada um).
   Uma novidade por área a cada 5 a 8 dias. A visita espera até você aparecer: nada se perde. A primeira visita de cada bicho é uma
   cena curta; dias depois, se ele dispersa, nasce uma muda da semente que trouxe. Estado em cada área (projeto P ou mata M):
   b={bicho:{d:dia,sp}}, prox={k,sp,dia}, bult=dia da última novidade, brota={k,sp,dia}, trz=[[x,y,sp,quem,dia]] (só projeto). */
const CHG_FONTE=[["Carvalho (2003), Espécies Arbóreas Brasileiras, Embrapa, v. 1: Jatobá","https://www.alice.cnptia.embrapa.br/alice/bitstream/doc/1140090/1/Especies-Arboreas-Brasileiras-vol-1-Jatoba.pdf"],
 ["Carvalho (2006), Espécies Arbóreas Brasileiras, Embrapa, v. 2: Embaúba","https://ainfo.cnptia.embrapa.br/digital/bitstream/item/232390/1/Especies-Arboreas-Brasileiras-vol-2-Embauba.pdf"],
 ["Rodrigues (2013), macaco-prego-galego na Paraíba, dissertação, UFPB","https://repositorio.ufpb.br/jspui/bitstream/tede/7631/2/arquivototal.pdf"],
 ["Carvalho (2003), Espécies Arbóreas Brasileiras, Embrapa, v. 1: Pinheiro-do-paraná","https://www.alice.cnptia.embrapa.br/alice/bitstream/doc/1140113/1/Especies-Arboreas-Brasileiras-vol-1-Pinheiro-do-Parana.pdf"],
 ["Embrapa (2000), A viagem das sementes","https://www.infoteca.cnptia.embrapa.br/infoteca/bitstream/doc/297377/1/Embrapa-2000-ViagemDasSementes.pdf"],
 ["Carvalho (2003), Espécies Arbóreas Brasileiras, Embrapa, v. 1: Copaíba","https://www.alice.cnptia.embrapa.br/alice/bitstream/doc/1139732/1/Especies-Arboreas-Brasileiras-vol-1-Copaiba.pdf"],
 ["Carvalho (2003), Espécies Arbóreas Brasileiras, Embrapa, v. 1: Guanandi","https://www.alice.cnptia.embrapa.br/alice/bitstream/doc/1140130/1/Especies-Arboreas-Brasileiras-vol-1-Guanandi.pdf"],
 ["Bezerra e colegas (s. d.), araçá, Plantas para o Futuro: Centro-Oeste","https://www.infoteca.cnptia.embrapa.br/infoteca/bitstream/doc/1073409/1/Araca.pdf"],
 ["Carvalho (2003), Espécies Arbóreas Brasileiras, Embrapa, v. 1: Palmiteiro","https://www.alice.cnptia.embrapa.br/alice/bitstream/doc/1140101/1/Especies-Arboreas-Brasileiras-vol-1-Palmiteiro.pdf"],
 ["Ribeiro (2012), dispersão do palmito-juçara, TCC, Unesp","https://repositorio.unesp.br/server/api/core/bitstreams/0c55ff18-690c-4307-bc4b-429047a777af/content"],
 ["Carvalho (2006), Espécies Arbóreas Brasileiras, Embrapa, v. 2: Jerivá","https://www.alice.cnptia.embrapa.br/alice/bitstream/doc/1140835/1/Especies-Arboreas-Brasileiras-vol-2-Jeriva.pdf"],
 ["Carvalho (2003), Espécies Arbóreas Brasileiras, Embrapa, v. 1: Jenipapeiro","https://www.alice.cnptia.embrapa.br/alice/bitstream/doc/1140091/1/Especies-Arboreas-Brasileiras-vol-1-Jenipapeiro.pdf"],
 ["Carvalho (2003), Espécies Arbóreas Brasileiras, Embrapa, v. 1: Timbaúva","https://www.alice.cnptia.embrapa.br/alice/bitstream/doc/1140123/1/Especies-Arboreas-Brasileiras-vol-1-Timbauva.pdf"],
 ["Carvalho (2006), Espécies Arbóreas Brasileiras, Embrapa, v. 2: Guaviroveira","https://www.alice.cnptia.embrapa.br/alice/bitstream/doc/1140787/1/Especies-Arboreas-Brasileiras-vol-2-Guaviroveira.pdf"],
 ["D’Avila e colegas (2010), aves e a aroeira-pimenteira, Biota Neotropica 10(3)","https://www.redalyc.org/pdf/1991/199115792004.pdf"],
 ["Carvalho (2003), Espécies Arbóreas Brasileiras, Embrapa, v. 1: Erva-mate","https://www.alice.cnptia.embrapa.br/alice/bitstream/doc/1139739/1/Especies-Arboreas-Brasileiras-vol-1-Erva-Mate.pdf"],
 ["Sano e colegas (s. d.), baru, Plantas para o Futuro: Centro-Oeste","https://www.alice.cnptia.embrapa.br/bitstream/doc/1074669/1/baru.pdf"],
 ["Mertens e colegas (2017), umbuzeiro, Brazilian Journal of Biology 77(3)","https://scielo.br/j/bjb/a/VVJztxLxR45sYbGqkfYYSPG/?lang=en"],
 ["Galetti e colegas (s. d.), Frutos e frugívoros do Pantanal, Unesp","https://www.imasul.ms.gov.br/wp-content/uploads/2015/06/27-Frutos_e_Frug%C3%ADvoros_do_Pantanal.pdf"],
 ["Lima e colegas (2014), arara-azul-de-lear e licuri, Atualidades Ornitológicas 178","https://repositorio.icmbio.gov.br/bitstream/cecav/2145/1/Atualidadesornitologicas-DietadeAraraAzuldeLear.pdf"],
 ["Silva e colegas (2015), maracanã-do-buriti, Ambiência 11(3)","https://core.ac.uk/download/230458632.pdf"]];
const CHG_PAR='jatoba:anta:D:0 jatoba:cutia:D:0 jatoba:macacoprego:D:0 embauba:morcego:D:1 embauba:sagui:C:1 embauba:macacoprego:C:2 araucaria:cutia:D:3 araucaria:gralha:C:4 araucaria:tucano:D:3 araucaria:macacoprego:D:3 copaiba:tucano:D:5 copaiba:sabia:D:5 copaiba:macacoprego:D:5 guanandi:morcego:D:6 guanandi:bugio:D:6 guanandi:gralha:D:6 inga:macacoprego:C:2 araca:morcego:D:7 jucara:morcego:D:8 jucara:anta:D:8 jucara:veado:D:8 jucara:gralha:D:8 jucara:jacu:D:8 jucara:sabia:D:8 jucara:tucano:D:8 jucara:teiu:D:8 jucara:bemtevi:D:9 jucara:cutia:C:4 jeriva:sanhaco:C:10 jeriva:micoleao:C:10 jeriva:graxaim:C:10 jeriva:macacoprego:C:10 jeriva:bugio:C:10 jeriva:anta:C:10 jeriva:teiu:D:10 jenipapo:morcego:D:11 jenipapo:macacoprego:D:11 timbauva:cutia:D:12 gabiroba:teiu:D:13 gabiroba:micoleao:D:13 aroeira:sabia:D:14 aroeira:bemtevi:D:14 aroeira:sanhaco:D:14 ervamate:sabia:D:15 baru:morcego:D:16 baru:cutia:D:16 baru:arara:C:16 umbu:veado:D:17 umbu:cutia:D:17 umbu:graxaim:D:17 umbu:tatu:D:17 umbu:teiu:D:17 umbu:ema:D:17 acuri:arara:C:18 licuri:arara:C:19 castanha:cutia:C:4 buriti:arara:C:20'.split(' ').map(x=>{const [sp,b,p,f]=x.split(':');return {sp,b,p,f:+f}});
// [sombra mínima %, altura da maior árvore (m), idade da mata (anos), biomas, rastro (bicho da noite: de dia você acha o sinal dele)]
const CHG_BICHO={bemtevi:[0,1,0,'*'],sanhaco:[8,1.5,0,'*'],sabia:[12,2,0,'*'],teiu:[15,2,0,'*'],graxaim:[15,2,0,'Pampa|Mata Atlântica|Caatinga|Cerrado','pegadas pequenas, de quatro dedos com unha'],morcego:[10,2.5,0,'*','frutos mordidos e sementes espalhadas no chão'],
 tatu:[10,2,0,'*','um buraquinho novo e terra revirada'],ema:[0,1.5,3,'Cerrado|Caatinga|Pampa|Pantanal'],sagui:[40,4,0,'Mata Atlântica|Caatinga|Cerrado'],cutia:[45,5,0,'*'],macacoprego:[45,5,0,'*'],gralha:[40,5,0,'Mata Atlântica|Pampa'],
 tucano:[50,7,0,'*'],jacu:[60,7,4,'Mata Atlântica|Pampa|Cerrado|Amazônia'],veado:[35,5,5,'*','pegadas de casco partido, em forma de coração'],arara:[45,8,8,'Cerrado|Pantanal|Caatinga|Amazônia'],micoleao:[70,8,8,'Mata Atlântica'],bugio:[70,9,8,'Mata Atlântica|Pampa'],anta:[70,9,10,'*','pegadas grandes, de três dedos']};
const CHG_ART={anta:'a',cutia:'a',gralha:'a',arara:'a',ema:'a',garca:'a'},chgNome=k=>(BICHOS[k].curto||BICHOS[k].nome).toLowerCase(),chgUm=k=>(CHG_ART[k]?'uma ':'um ')+chgNome(k),chgO=k=>(CHG_ART[k]?'a ':'o ')+chgNome(k),chgEle=k=>CHG_ART[k]?'ela':'ele';
/* ===== três bichos que faltavam no jogo e aparecem nas fontes ===== */
Object.assign(BICHOS,{macacoprego:{nome:'Macaco-prego',fato:'Muito esperto: usa pedra para quebrar coco e abre folhas e galhos atrás de comida.',vel:28,cenas:{mata2:1,primaria2:2,caatinga2:1}},
 gralha:{nome:'Gralha-azul',fato:'Ave azul da mata com araucária. Leva pinhões no bico e deixa cair alguns pelo caminho.',vel:34,voa:1,cenas:{primaria:1}},
 morcego:{nome:'Morcego-das-frutas',fato:'Não chupa sangue: come fruta. Voa longe à noite e solta sementes em pleno voo, até em área aberta.',vel:44,voa:1,cenas:{}}});
if(typeof FICHA_BICHO!=='undefined')Object.assign(FICHA_BICHO,{macacoprego:{ci:'Sapajus spp.',partes:[['Topete','Pelos escuros no alto da cabeça, como um gorro.'],['Mãos','Usa pedras e galhos como ferramenta.'],['Cauda','Ajuda no equilíbrio entre os galhos.']],curio:['Vive em bandos e conhece de cor onde cada árvore dá fruto.','Solta e espalha muita semente enquanto come.'],onde:'Quase todo o Brasil com mata'},
 gralha:{ci:'Cyanocorax caeruleus',partes:[['Plumagem','Azul forte com cabeça e peito pretos.'],['Bico','Forte, abre pinhões e frutos.'],['Voz','Grita alto e em bando.']],curio:['Diz a lenda que ela planta araucárias. O que os estudos mostram é que ela come e deixa cair pinhões; quem costuma esconder é a gralha-picaça.','Também come o fruto da juçara e do guanandi.'],onde:'Mata Atlântica do Sul e Sudeste'},
 morcego:{ci:'Artibeus lituratus e outros',partes:[['Asas','São mãos: a pele se estica entre os dedos.'],['Nariz','Uma "folha" que ajuda a mirar o som.'],['Dentes','Feitos para morder e carregar fruta.']],curio:['É um dos maiores semeadores de áreas abertas, porque atravessa pasto que pássaro da mata não cruza.','A maioria dos morcegos brasileiros come insetos, frutas ou néctar.'],onde:'Todo o Brasil'}});
{const d0=drawBichoRaw;drawBichoRaw=function(c,a,t,semSombra){if(!['macacoprego','gralha','morcego'].includes(a.k))return d0(c,a,t,semSombra);
 const x=Math.round(a.x),y=Math.round(a.y),d=a.dir,P=(dx,dy,w,h,col)=>R(c,col,d>0?x+dx:x-dx-w,y+dy,w,h),andando=!(a.pausa>0),pe=andando?Math.floor(t*8+a.fase)%2:0,up=Math.floor(t*(a.k==='morcego'?9:6)+a.fase)%2;
 if(!semSombra&&!BICHOS[a.k].voa)R(c,'rgba(0,0,0,.2)',x-6,y-1,12,2);
 if(a.k==='macacoprego'){P(-9,-10,2,6,'#3A2A1A');P(-8,-11,4,2,'#3A2A1A');P(-7,-5,3,2,'#3A2A1A');P(-5,-8,9,5,'#6A4A2C');P(-4,-8,7,1,'#8A6A44');P(-5,-3,2,3-pe,'#3A2A1A');P(2,-3,2,2+pe,'#3A2A1A');P(2,-13,6,6,'#A8845A');P(2,-14,6,3,'#1E1610');P(3,-15,1,1,'#1E1610');P(6,-15,1,1,'#1E1610');P(5,-10,2,1,'#111');P(7,-9,2,2,'#D8B890')}
 else if(a.k==='gralha'){P(-9,-3,5,2,'#1E4AA8');P(-5,-5,9,4,'#2E6AD8');P(-4,-5,6,1,'#6A9AF0');P(2,-8,5,5,'#14141C');P(7,-6,3,2,'#14141C');P(5,-7,1,1,'#F4F4F0');P(-3,up?-10:-2,6,up?5:4,'#1E50B8');P(-3,up?-10:1,6,1,'#14141C')}
 else{P(-2,-6,4,5,'#5A4434');P(-1,-9,3,3,'#6E5440');P(-2,-10,1,2,'#5A4434');P(2,-10,1,2,'#5A4434');P(1,-8,1,1,'#F2C230');for(const s of [-1,1]){const w=up?8:7,yy=up?-10:-4;R(c,'#3A2C24',s>0?x+2:x-2-w,y+yy,w,2);R(c,'#4A382E',s>0?x+2:x-2-w,y+yy+2,w-2,2);R(c,'#4A382E',s>0?x+2:x-2-w+3,y+yy+4,w-5,1)}}}}

/* ===== áreas ===== */
const chgEhP=A=>!!A&&A.fase!=null,chgNomeA=A=>chgEhP(A)?`projeto de ${String(A.cliente||'').replace(/\s*\(.*\)/,'')}`:A.n;
function chgAreas(){return [...(G.prads||[]).filter(p=>p&&p.fase==='acomp'&&p.cv),...(G.matas||[])]}
const chgAnos=A=>chgEhP(A)?A.sem*.3:mtAnos(A);
function chgCob(A){if(!chgEhP(A))return mtCob(A);const s=G.prad;G.prad=A;try{return indicadores().cob}catch(e){return 0}finally{G.prad=s}}
// {espécie: altura da maior árvore viva com idade de fruto}
function chgFruta(A){if(!chgEhP(A))return mtFruteiras(A);const o={};for(const k of A.cv)if(k&&k.viva&&MT_FRUTO[k.sp]!=null&&chgAnos(A)>=MT_FRUTO[k.sp]&&k.alt>=1.5&&!(o[k.sp]>k.alt))o[k.sp]=k.alt;return o}
const chgMaior=A=>chgEhP(A)?A.cv.reduce((m,k)=>k&&k.viva?Math.max(m,k.alt):m,0):((mtMaior(A)||{}).a||0);
const chgBioma=(k,b)=>CHG_BICHO[k]&&(CHG_BICHO[k][3]==='*'||CHG_BICHO[k][3].split('|').includes(b));
function chgPode(k,A,cob,alt,anos){const R0=CHG_BICHO[k];return !!R0&&chgBioma(k,A.bioma)&&cob>=R0[0]&&alt>=R0[1]&&anos>=R0[2]}
function chgSorteia(A,dia){const fr=chgFruta(A),cob=chgCob(A),alt=chgMaior(A),anos=chgAnos(A),b=A.b||{},m=mes(dia);
 const l=CHG_PAR.filter(p=>!b[p.b]&&fr[p.sp]&&emSafra(p.sp,m)&&chgPode(p.b,A,cob,alt,anos));if(!l.length)return null;
 // primeiro os menos exigentes; empate decidido pela semente da área
 l.sort((x,y)=>CHG_BICHO[x.b][0]-CHG_BICHO[y.b][0]||(H(A.seed+dia,x.sp.length*7+x.b.length)-H(A.seed+dia,y.sp.length*7+y.b.length)));return l[0]}
const chgTem=A=>!!(A&&A.prox&&A.prox.dia<=G.dia);
/* a semente que o dispersor traz: de preferência uma espécie do bioma que ainda não está ali e que, pela fonte, ele dispersa */
function chgSemente(A,k,sp){const tem=new Set(chgEhP(A)?A.cv.filter(c=>c&&c.viva).map(c=>c.sp):mtEsp(A)),l=CHG_PAR.filter(p=>p.b===k&&p.p==='D'&&nativa(p.sp,A.bioma)&&!SP[p.sp].raro),n=l.filter(p=>!tem.has(p.sp));return (n[H(A.seed,G.dia)%Math.max(1,n.length)]||l.find(p=>p.sp===sp)||{sp}).sp}
function chgBrota(A){const B=A.brota;if(!B||G.dia<B.dia)return null;A.brota=null;const h=H(A.seed+B.dia*13,B.dia*7),x=+(7+(h%200)/10).toFixed(1),y=+(4+((h>>>9)%140)/10).toFixed(1);
 if(chgEhP(A)){(A.trz=A.trz||[]).push([x,y,B.sp,B.k,G.dia]);if(A.trz.length>16)A.trz.shift()}else{if(A.r.length>=MT_MAXREG+16)return null;A.r.push([x,y,mtIdx(A,B.sp),4,B.k])}
 return `${chgNomeA(A)[0].toUpperCase()+chgNomeA(A).slice(1)}: nasceu ${mtUm(B.sp)} da semente que ${chgO(B.k)} trouxe.`}
{const nd0=novoDiaExtra;novoDiaExtra=function(msgs){nd0(msgs);let falou=0;for(const A of chgAreas()){try{A.b=A.b||{};const t=chgBrota(A);if(t&&falou++<2)msgs.push(t);
   if(!A.prox&&G.dia+1>=(A.bult==null?0:A.bult+5+H(A.seed+(A.bult||0),3)%4)){const p=chgSorteia(A,G.dia+1);if(p)A.prox={k:p.b,sp:p.sp,p:p.p,dia:G.dia+1}}}catch(e){console.error(e)}}
  chgCenas()}}
AMANHA_EXTRA.push(d=>{const A=chgAreas().find(A=>A.prox&&A.prox.dia===d);return A?{p:1.8,k:'bicho',i:'❖',c:'#8A5A2A',t:`Tem pegada nova perto ${chgEhP(A)?'do '+chgNomeA(A):`da ${A.n}`}. Vale passar lá amanhã.`}:null});
{const c0=mtCria;mtCria=function(P,nota){const M=c0(P,nota);M.pl=P.diaImpl;M.b=Object.assign({},P.b);if(P.brota)M.brota=P.brota;if(P.prox)M.prox=P.prox;M.bult=P.bult;for(const [x,y,sp,k] of P.trz||[])M.r.push([x,y,mtIdx(M,sp),9,k]);return M}}
/* quem anda por ali no dia a dia: só quem já chegou, mais os de campo aberto enquanto a mata não fecha */
function chgCenas(){for(const k in BICHOS){delete BICHOS[k].cenas.prad;delete BICHOS[k].cenas.bosque;if(BICHOS[k]._prad0)BICHOS[k]._prad0=0}
 const poe=(cena,A)=>{if(!A)return;const cob=chgCob(A);if(cob<45){BICHOS.queroquero.cenas[cena]=2;BICHOS.bemtevi.cenas[cena]=1}if(cob>30)BICHOS.morpho.cenas[cena]=1;for(const k in A.b||{})if(k!=='morcego')BICHOS[k].cenas[cena]=CHG_BICHO[k][4]?.6:2.4};
 poe('prad',G.prad&&G.prad.fase==='acomp'?G.prad:null);poe('bosque',mtDe(G.mataSel))}

/* ===== a cena da primeira visita ===== */
const CHG={on:false,t0:0,A:null,k:'',sp:'',ent:0};
const chgQuando=A=>{const d=chgEhP(A)?A.diaImpl:A.pl;if(d==null||A.g)return '';const a=ano(G.dia)-ano(d);return a<=0?` em ${MESL[mes(d)]}`:a===1?` em ${MESL[mes(d)]} do ano passado`:` há ${a} anos`};
function chgAlvo(A,sp){const sc=scene,o=objsDinamicos().filter(o=>(o.k==='arvprad'||o.k==='arvmata')&&o.sp===sp&&o.r==null&&o.a>=1.2);if(!o.length)return null;return o.sort((x,y)=>(Math.hypot(x.cx-G.px,x.cy-G.py)-x.a*.5)-(Math.hypot(y.cx-G.px,y.cy-G.py)-y.a*.5))[0]}
function chgAreaCena(){return !scene?null:scene.nome==='prad'?(G.prad&&G.prad.fase==='acomp'?G.prad:null):mtAtual()}
function chgComeca(A){const o=chgAlvo(A,A.prox.sp);if(!o){A.prox=null;return}const k=A.prox.k,B=BICHOS[k],noite=G.hora>=17.5*60||G.hora<6*60,ras=CHG_BICHO[k][4]&&!noite,lado=o.cx>G.px?1:-1;
 Object.assign(CHG,{on:true,t0:performance.now(),A,k,sp:A.prox.sp,p:A.prox.p,o,ras,dir:-lado,x0:(o.cx+lado*9)*TS,y0:(B.voa?o.cy-7:o.cy+1.2)*TS,x1:o.cx*TS+lado*(B.voa?5:9),y1:B.voa?o.cy*TS-Math.min(30,8+o.a*3):o.cy*TS+3,disse:false,cam:[camX,camY]});paused=true;if(typeof sfx==='function')sfx('pop')}
const CHG_COMO={D:{voa:k=>`Engole o fruto inteiro, e a semente sai lá adiante, pronta para nascer.`,chao:k=>`Come aqui e deixa a semente cair em outro canto da mata. Assim ${chgEle(k)} planta sem saber.`},C:()=>'Onde tem comida, bicho fica.'};
function chgFala(){const {A,k,sp,p,ras}=CHG,b=BICHOS[k],alt=MT_MASC.has(sp)?'do':'da',q=chgQuando(A),plant=A.g?'':` que você plantou${q}`;CHG.disse=true;
 const t1=ras?`Olhe o chão: ${CHG_BICHO[k][4]}. ${CHG_ART[k]?'Uma':'Um'} ${chgNome(k)} passou por aqui de madrugada para comer o fruto ${alt} ${mtNm(sp)}${plant}.`:`Veio comer o fruto ${alt} ${mtNm(sp)}${plant}.`;
 const t2=p==='D'?(k==='cutia'?'Ela enterra semente para comer depois e esquece algumas. As esquecidas viram árvore.':k==='morcego'?'Ele leva o fruto para longe e vai soltando semente no voo, até onde passarinho da mata não chega.':k==='gralha'?'Ela carrega o fruto no bico e deixa cair semente pelo caminho.':b.voa?CHG_COMO.D.voa(k):CHG_COMO.D.chao(k)):CHG_COMO.C();
 falar({nome:b.nome,id:'_bicho',bicho:k,look:{}},[t1,t2],null,{cb:chgFim})}
function chgFim(){const {A,k,sp,p}=CHG;A.b=A.b||{};A.b[k]={d:G.dia,sp};A.prox=null;A.bult=G.dia;if(p==='D')A.brota={k,sp:chgSemente(A,k,sp),dia:G.dia+4+H(A.seed,G.dia)%3};
 G.est.vieram=(G.est.vieram||0)+1;ganhaXP(10);log(`${BICHOS[k].nome} chegou: ${chgEhP(A)?'no '+chgNomeA(A):'na '+A.n}, pelo fruto ${mtDo(sp)}.`,'good');chgCenas();CHG.sai=performance.now();CHG.fala=0;
 if(!CHG.ras)BICHO.push({k,dir:CHG.dir,x:CHG.x1,y:CHG.y1,y0:CHG.y1,age:0,pausa:0,fase:0});setTimeout(()=>{CHG.on=false},500);salvar()}
{const u0=updateBichos;let tcena=0,ult='';updateBichos=function(dt){if(scene.nome!==ult){ult=scene.nome;tcena=0;if(ult==='prad'||ult==='bosque')chgCenas()}tcena+=dt;
 if(!CHG.on&&tcena>1.4&&(ult==='prad'||ult==='bosque')&&document.getElementById('sheet').hidden&&!FALA.on&&!MANHA.aberta&&!MAO){const A=chgAreaCena();if(chgTem(A)){chgComeca(A);return}}return u0(dt)}}
// a câmera vai até a árvore e volta
{const c0=camAjusta;camAjusta=function(x,y,sc){if(!CHG.on)return c0(x,y,sc);const vai=Math.min(1,(performance.now()-CHG.t0)/800),e=vai*vai*(3-2*vai),cl=(v,m)=>Math.max(0,Math.min(m,v)),W=Math.max(0,sc.W*TS-VW),Hh=Math.max(0,sc.H*TS-VH);let tx=cl(CHG.o.cx*TS-VW/2,W),ty=cl(CHG.o.cy*TS-VH*.42,Hh);if(sc.W*TS<VW)tx=x;if(sc.H*TS<VH)ty=y;
 let k=e;if(CHG.sai){const s=Math.min(1,(performance.now()-CHG.sai)/480);k=1-s*s*(3-2*s)}return [Math.round((CHG.cam[0]+(tx-CHG.cam[0])*k)*2)/2,Math.round((CHG.cam[1]+(ty-CHG.cam[1])*k)*2)/2]}}
// aproxima a imagem no bicho e escurece as bordas, e volta no fim
{const d0=draw;draw=function(t){d0(t);if(!CHG.on||!CHG.o)return;const n=performance.now(),e=v=>v*v*(3-2*v);let k=e(Math.min(1,Math.max(0,(n-CHG.t0-150)/900)));if(CHG.sai)k=1-e(Math.min(1,(n-CHG.sai)/420));if(k<=.01)return;
  const z=1+.75*k,w=cv.width/z,h=cv.height/z,fx=cv.width/VW,fy=cv.height/VH,x=(CHG.o.cx*TS-camX)*fx-w/2,y=(CHG.o.cy*TS-20-camY)*fy-h*.4;ctx.save();ctx.setTransform(1,0,0,1,0,0);ctx.imageSmoothingEnabled=false;ctx.drawImage(cv,Math.round(clamp(x,0,cv.width-w)),Math.round(clamp(y,0,cv.height-h)),Math.round(w),Math.round(h),0,0,VW,VH);// depois do setTransform o destino é em pontos do jogo (pixelfino.js)
  const b=Math.round(VH*.06*k);ctx.fillStyle='#14100A';ctx.fillRect(0,0,VW,b);ctx.fillRect(0,VH-b,VW,b);ctx.restore()}}
OBJ_DIN.push(()=>CHG.on&&!CHG.sai?[{k:'chgbicho',x:CHG.o.cx-.5,y:CHG.o.cy-.4,w:1,h:.6,solid:false}]:[]);
DESENHO_OBJ.chgbicho=(c,o,t)=>{const s=(performance.now()-CHG.t0)/1000,b=BICHOS[CHG.k],vai=Math.max(0,Math.min(1,(s-.7)/1.5));
 if(CHG.ras){if(s>.9){const X=CHG.o.cx*TS,Y=CHG.o.cy*TS+4;for(let i=0;i<Math.min(7,(s-.9)*6);i++){const x=Math.round(X-20+i*7),y=Math.round(Y+6+(i%2)*4);R(c,'#3A2A18',x,y,3,2);R(c,'#3A2A18',x,y-2,1,1);R(c,'#3A2A18',x+2,y-2,1,1);if(i%3===0)R(c,SP[CHG.sp].fr||'#C8342A',x+4,y+3,2,2)}}}
 else{const e=1-Math.pow(1-vai,2),x=CHG.x0+(CHG.x1-CHG.x0)*e,y=CHG.y0+(CHG.y1-CHG.y0)*e-(b.voa?Math.sin(vai*3.14)*10:0),come=vai>=1;drawBicho(c,{k:CHG.k,x,y:y+(come&&b.voa?Math.floor(t*3)%2:0),dir:CHG.dir,pausa:come?1:0,fase:0,age:0},come&&b.voa?0:t);
  if(come&&Math.floor(t*5)%3===0)R(c,SP[CHG.sp].fr||'#C8342A',Math.round(x+CHG.dir*7),Math.round(y-4+((t*30)%10)),2,2)}
 if(s>(CHG.ras?2.1:2.7)&&!CHG.disse)setTimeout(()=>{if(!CHG.disse)chgFala()},0)};
{const c0=chgComeca;chgComeca=function(A){CHG.sai=0;c0(A)}}
// retrato do bicho na caixa de conversa
{const f0=falaRet;falaRet=function(p){const S=FALA,k=S.q&&S.q.bicho;if(!k||S.eu)return f0(p);const c=document.querySelector('#fala .fret');if(!c)return;const x=c.getContext('2d');x.imageSmoothingEnabled=false;R(x,'#8AC0A0',0,0,64,64);R(x,'#5A9A4A',0,46,64,18);R(x,'#4A8A3E',0,46,64,2);for(let i=0;i<12;i++)R(x,'#6AB04A',(i*17)%62,49+(i*7)%13,2,1);
  const gg=typeof spr2==='function'&&spr2('bichos',k,'g');if(gg){let bb=gg._bb;if(!bb){const q=document.createElement('canvas');q.width=gg.width;q.height=gg.height;const g=q.getContext('2d');g.drawImage(gg,0,0);const im=g.getImageData(0,0,q.width,q.height).data;let a=q.width,b=q.height,e=0,f=0;for(let y=0;y<q.height;y++)for(let i=0;i<q.width;i++)if(im[(y*q.width+i)*4+3]>40){a=Math.min(a,i);e=Math.max(e,i);b=Math.min(b,y);f=Math.max(f,y)}bb=gg._bb=e>=a?[a,b,e-a+1,f-b+1]:[0,0,q.width,q.height]}const z=Math.min(58/bb[2],50/bb[3]);x.imageSmoothingEnabled=true;x.drawImage(gg,...bb,Math.round(32-bb[2]*z/2),Math.round(58-bb[3]*z),Math.round(bb[2]*z),Math.round(bb[3]*z));x.imageSmoothingEnabled=false;return}
  const tmp=document.createElement('canvas');tmp.width=64;tmp.height=48;const g=tmp.getContext('2d');drawBichoRaw(g,{k,x:32,y:40,dir:1,pausa:1,fase:0,age:0},0,1);const im=g.getImageData(0,0,64,48).data;let a=64,b=48,e=0,f=0;for(let y=0;y<48;y++)for(let i=0;i<64;i++)if(im[(y*64+i)*4+3]>40){a=Math.min(a,i);e=Math.max(e,i);b=Math.min(b,y);f=Math.max(f,y)}if(e<a)return;
  const w=e-a+1,h=f-b+1,z=Math.min(54/w,44/h,4),W=Math.round(w*z),Hh=Math.round(h*z);x.drawImage(tmp,a,b,w,h,Math.round(32-W/2),Math.round(56-Hh),W,Hh)}}

/* ===== mudas trazidas, no projeto ===== */
OBJ_DIN.push(()=>{const P=G.prad;if(!P||!P.trz||!scene||scene.nome!=='prad'||P.fase!=='acomp')return[];return P.trz.map((q,i)=>({k:'trazida',i,x:q[0]-.5,y:q[1]-1,w:1,h:1,act:1,solid:false}))});
DESENHO_OBJ.trazida=(c,o,t)=>{const q=G.prad.trz[o.i];if(!q)return;const X=Math.round(q[0]*TS),Y=Math.round(q[1]*TS);R(c,'rgba(0,0,0,.2)',X-3,Y,6,2);drawMuda(c,X,Y,q[2],Math.min(6,3+Math.floor((G.dia-q[4])/5)))};
ROTULO_OBJ.trazida=o=>`${SP[G.prad.trz[o.i][2]].nome} (ninguém plantou)`;ACAO_OBJ.trazida=o=>{const q=G.prad.trz[o.i];sheet(SP[q[2]].nome,`<p><b>${mtTrouxe(q[3])}</b></p><p class="sm">Nasceu sozinha há ${Math.max(1,G.dia-q[4])} dia(s). É a mata trabalhando por você.</p>`,[{t:'Ficha da espécie',cls:'y',f:()=>{fecharSheet();fichaSp(q[2])}},{t:'Fechar',f:()=>fecharSheet()}])};

/* ===== onde se lê: painel do projeto, placa da mata, plano e ficha da espécie ===== */
const chgFonteDe=(k,sp)=>{const p=CHG_PAR.find(p=>p.b===k&&p.sp===sp);return p?CHG_FONTE[p.f]:null};
function chgFalta(A,p){const R0=CHG_BICHO[p.b],anos=chgAnos(A),f=MT_FRUTO[p.sp],fr=chgFruta(A)[p.sp];
 if(!fr)return f!=null&&anos<f?`quando ${mtO(p.sp)} chegar a uns ${f>1?f+' anos':'1 ano'} e der fruto`:`quando ${mtO(p.sp)} crescer e der fruto`;
 if(anos<R0[2])return `quando a mata tiver uns ${R0[2]} anos`;if(chgCob(A)<R0[0]||chgMaior(A)<R0[1])return 'quando a mata fechar mais';
 if(!emSafra(p.sp))return `na safra ${mtDo(p.sp)} (${SP[p.sp].frut.slice(0,2).map(i=>MESL[i]).join(' e ')})`;return 'a qualquer dia'}
function chgHtml(A){const b=A.b||{},tem=new Set(chgEhP(A)?A.cv.filter(c=>c&&c.viva).map(c=>c.sp):mtArvs(A).map(x=>x.sp)),vist=Object.keys(b);
 const prev=[];for(const p of CHG_PAR)if(tem.has(p.sp)&&!b[p.b]&&chgBioma(p.b,A.bioma)&&!prev.some(q=>q.b===p.b))prev.push(p);const an=p=>Math.max(CHG_BICHO[p.b][2],MT_FRUTO[p.sp]||5)+CHG_BICHO[p.b][0]/100;prev.sort((x,y)=>an(x)-an(y));
 SHEETFN.chgFonte=()=>chgFontes();
 return `<h3>Bichos</h3>${vist.length?`<div class="chgv">${vist.map(k=>`<div><canvas class="chgic" data-k="${k}" width="28" height="24"></canvas><span><b>${BICHOS[k].nome}</b> veio pelo fruto ${mtDo(b[k].sp)}.</span></div>`).join('')}</div>`:''}
 ${prev.length?`<p class="sm">${prev.slice(0,3).map(p=>`<b>${BICHOS[p.b].nome}:</b> pode vir ${chgFalta(A,p)}.`).join('<br>')}</p>`:vist.length?'':'<p class="sm dim">Nenhuma árvore daqui tem bicho conhecido na lista do jogo. Aroeira, embaúba e juçara chamam vários.</p>'}
 <button data-fn="chgFonte">De onde vem isso</button>`}
function chgPinta(){document.querySelectorAll('canvas.chgic').forEach(cv=>{if(cv._ok)return;cv._ok=1;const c=cv.getContext('2d');c.imageSmoothingEnabled=false;drawBichoRaw(c,{k:cv.dataset.k,x:14,y:21,dir:1,pausa:1,fase:0,age:0},0,1)})}
function chgFontes(){const l={};for(const p of CHG_PAR)(l[p.sp]=l[p.sp]||[]).push(p);
 sheet('Quem come o fruto de quem',`<p class="sm">Cada linha foi lida na fonte indicada. <b>Leva a semente</b> quer dizer que a fonte diz que o bicho dispersa; <b>come</b> quer dizer que ela só diz que ele se alimenta do fruto.</p>${Object.keys(l).map(s=>`<div class="card"><b>${SP[s].nome}</b>${['D','C'].map(q=>{const x=l[s].filter(p=>p.p===q);return x.length?`<span class="sm">${q==='D'?'Leva a semente':'Come'}: ${x.map(p=>BICHOS[p.b].nome.toLowerCase()).join(', ')}.</span>`:''}).join('')}<span class="sm dim">${[...new Set(l[s].map(p=>p.f))].map(f=>CHG_FONTE[f][0]).join('; ')}.</span></div>`).join('')}
 <p class="sm dim">A idade do primeiro fruto e o tanto de mata que cada bicho pede foram simplificados para o jogo. Em alguns casos a fonte trata de um parente próximo da espécie do jogo.</p>`,[{t:'Fechar',cls:'y',f:()=>fecharSheet()}])}
{const p0=painelPrad;painelPrad=function(...a){const r=p0(...a),P=G.prad,bb=document.querySelector('#sheet .bb');if(P&&P.fase==='acomp'&&P.cv&&bb&&!document.getElementById('sheet').hidden){bb.insertAdjacentHTML('beforeend',`<div class="chgbx">${chgHtml(P)}</div>`);chgPinta()}return r}}
{const p0=mtPlaca;mtPlaca=function(...a){const r=p0(...a);chgPinta();return r}}
const chgAlimenta=sp=>[...new Set(CHG_PAR.filter(p=>p.sp===sp).map(p=>BICHOS[p.b].nome.toLowerCase()))];
{const t0=telaPlano;telaPlano=function(...a){const r=t0(...a);document.querySelectorAll('#sheet input.qtdm[data-sp]').forEach(i=>{const l=SP[i.dataset.sp]&&chgAlimenta(i.dataset.sp);if(l&&l.length)i.insertAdjacentHTML('beforebegin',`<span class="sm" style="color:#2E6A2A">Dá fruto para: ${l.slice(0,4).join(', ')}${l.length>4?` e mais ${l.length-4}`:''}</span>`)});return r}}
{const st=document.createElement('style');st.textContent=`.chgv{display:flex;flex-direction:column;gap:3px;margin:4px 0}.chgv div{display:grid;grid-template-columns:34px 1fr;gap:8px;align-items:center;font-size:15px;line-height:1.3}.chgv canvas{width:34px;height:29px;image-rendering:pixelated;background:#A8D098;border:1px solid #C8A068}`;document.head.appendChild(st)}
