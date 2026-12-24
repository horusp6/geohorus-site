/* Rebrota 1.7 — PRAD: cenários gerados (tipos novos, condições sorteadas), propostas que trocam a cada 30 dias,
   espécies adequadas ao bioma de cada projeto e OBJETOS DE CAMPO que mostram cada condição descrita nas placas
   (gado e trilhas, cerca quebrada, troncos queimados, lixo e entulho, sulcos de erosão, solo exposto, poças,
   rastros de máquina, regenerantes). */

/* ===== tipos novos ===== */
TIPOS_PRAD.queimada={n:'Área queimada',nv:4,orc:2600,cor:'c',txt:'O fogo passou pelo pasto e pela borda da mata: troncos carbonizados, cinzas e capim rebrotando. Sem aceiro, queima de novo na próxima seca.',
 f:()=>({compact:'média',fert:'baixa',acido:false,umid:'seco',mato:ri(40,60),form:ri(30,50),gado:Math.random()<.5,regen:'média',erosao:'laminar',frag:'perto',fogo:true}),boas:['embauba','angico','aroeira','guapuruvu','mulungu','ipe','cedro','inga','jatoba','barbatimao'],gM:2.5,gF:1};
TIPOS_PRAD.talude={n:'Talude de estrada',nv:6,orc:4800,cor:'e',txt:'Barranco cortado para a estrada: solo exposto, sem matéria orgânica, que desbarranca a cada chuva. Precisa de cobertura rápida e de espécies rústicas.',
 f:()=>({compact:'alta',fert:'muito baixa',acido:true,umid:'seco',mato:ri(10,30),form:ri(10,25),gado:false,regen:'baixa',erosao:'sulcos',frag:'longe',talude:true}),boas:['angico','mulungu','guapuruvu','embauba','aroeira','inga','barbatimao','catingueira','paujacare','sumauma'],gM:1.5,gF:.7};
TIPOS_PRAD.reserva={n:'Reserva Legal da fazenda',nv:5,orc:5200,cor:'g',txt:'A fazenda precisa recompor a Reserva Legal (20% da área, pelo Código Florestal) para regularizar o CAR. Terreno plano de pasto, com gado e braquiária.',
 f:()=>({compact:'média',fert:'média',acido:Math.random()<.5,umid:'normal',mato:ri(60,85),form:ri(30,60),gado:true,regen:'baixa',erosao:'laminar',frag:Math.random()<.5?'perto':'longe'}),boas:['angico','ipe','cedro','jatoba','aroeira','embauba','guapuruvu','inga','pauferro','copaiba','jequitiba','peroba'],gM:3,gF:1.1};
TIPOS_PRAD.lixao={n:'Terreno baldio com entulho',nv:4,orc:3000,cor:'c',txt:'Área na beira da cidade usada como depósito de lixo e entulho. Antes de plantar é preciso recolher tudo; depois, vira um bosque urbano.',
 f:()=>({compact:'alta',fert:'baixa',acido:false,umid:'normal',mato:ri(30,60),form:ri(20,40),gado:false,regen:'baixa',erosao:'laminar',frag:'longe',lixo:true}),boas:['ipe','aroeira','embauba','angico','pitanga','jatoba','pauferro','ipebranco','cedro','inga'],gM:2,gF:.9};
Object.assign(CLIENTES,{queimada:['Fazenda Boa Vista','Sítio do Seu Lauro','Brigada de incêndio (compensação)'],talude:['DER (departamento de estradas)','Concessionária da rodovia','Prefeitura (obra da estrada)'],reserva:['Fazenda Santa Clara','Fazenda Três Barras','Cooperativa dos produtores'],lixao:['Prefeitura (parque urbano)','Associação de moradores','Escola municipal']});

/* ===== propostas: trocam a cada 30 dias ===== */
const CEN_TXT=f=>{const l=[];if(f.gado)l.push('gado entrando');if(f.fogo)l.push('queimou na última seca');if(f.lixo)l.push('lixo e entulho');if(f.talude)l.push('barranco íngreme');if(f.erosao&&f.erosao!=='nenhuma')l.push(`erosão: ${f.erosao}`);l.push(`${f.mato}% de capim`);if(f.form>50)l.push('muito formigueiro');else if(f.form>30)l.push('formigueiros');if(f.compact==='alta')l.push('solo compactado');if(f.umid==='seco')l.push('solo seco');else if(String(f.umid).includes('encharcado'))l.push('margem encharcada');l.push(`regeneração ${f.regen}`);l.push(`mata ${f.frag}`);return l.join(' · ')};
ofertasPrad=function(){const lote=Math.floor(G.dia/30);
 if(!G.pradOfertas||G.pradOfertas.lote==null||G.pradOfertas.lote!==lote){const tipos=Object.keys(TIPOS_PRAD).filter(k=>G.nivel>=TIPOS_PRAD[k].nv),n=Math.min(5,3+(G.nivel>=6?1:0)+(Math.random()<.5?1:0)),lista=[];
  const emb=tipos.sort(()=>Math.random()-.5);for(let i=0;i<n;i++){const k=emb[i%emb.length],T=TIPOS_PRAD[k],f=T.f(),dif=(f.gado?.08:0)+(f.fogo?.06:0)+(f.lixo?.1:0)+(f.erosao==='voçorocas'?.15:f.erosao&&f.erosao!=='nenhuma'?.05:0)+(f.form>50?.05:0)+(f.compact==='alta'?.05:0);
   lista.push({tipo:k,ft:k,bioma:sorteiaBioma(k),cliente:pick(CLIENTES[k]||['Fazenda Santa Clara']),orc:Math.round(T.orc*(1+dif)*rnd(.9,1.15)/50)*50,f,seed:ri(1,99999)})}
  G.pradOfertas={lote,lista,dia:Math.floor(G.dia/7),ano:Math.floor(G.dia/DIAS_ANO)}}
 return G.pradOfertas.lista};
const diasTroca=()=>30-G.dia%30;
// ao aceitar, o cenário sorteado na proposta vira o diagnóstico do projeto, e as espécies boas são as do bioma
{const ac0=aceitarPrad;aceitarPrad=function(o){const antes=G.prad;ac0(o);const P=G.prad;if(!P||P===antes||P.cliente!==o.cliente||P.fase!=='diagnostico')return;
 if(o.f&&o.ft===o.tipo){P.f=Object.assign({},o.f);P.mato=P.f.mato;P.form=P.f.form}if(o.seed)P.seed=o.seed;P.boas=boasBioma(P.tipo,P.bioma);P.lixo=P.f.lixo?12:0;SCN.prad=buildPrad();
 G.pradOfertas.lista=G.pradOfertas.lista.filter(x=>x!==o)}}
function boasBioma(tipo,bioma){const T=TIPOS_PRAD[tipo],base=T.boas.filter(s=>nativa(s,bioma));if(bioma==='Mata Atlântica'||base.length>=8)return base.length?base:T.boas;
 const z=BIOMA_ZONA[bioma],todas=Object.keys(SP).filter(s=>nativa(s,bioma)||(z&&ZONAS[z]&&ZONAS[z].esp&&ZONAS[z].esp.includes(s)));const P=todas.filter(s=>SP[s].g==='P'),NP=todas.filter(s=>SP[s].g!=='P');
 const out=[...base];for(const s of P)if(!out.includes(s)&&out.filter(x=>SP[x].g==='P').length<4)out.push(s);for(const s of NP)if(!out.includes(s)&&out.length<10)out.push(s);return out.length>=4?out:T.boas}
{const b0=boasDe;boasDe=function(P){if(P&&P.boas&&P.boas.length>=4)return P.boas;return b0(P)}}
// cartões das propostas: cenário, espécies indicadas e prazo da troca
{const ap0=abrirPrad;abrirPrad=function(){ap0();const sh=document.getElementById('sheet');if(sh.hidden)return;const of=ofertasPrad();
 sh.querySelectorAll('[data-fn=aceitar]').forEach(b=>{const o=of[+b.dataset.i];if(!o||b.parentElement.querySelector('.cen'))return;const boas=boasBioma(o.tipo,o.bioma).slice(0,6).map(s=>SP[s].nome).join(', ');b.insertAdjacentHTML('beforebegin',`<p class="sm cen"><b>Cenário:</b> ${CEN_TXT(o.f||{})}.</p><p class="sm dim cen">Espécies indicadas (${o.bioma}): ${boas}.</p>`)});
 sh.querySelectorAll('h3').forEach(h=>{if(/Propostas deste ano/.test(h.textContent))h.textContent=`Propostas (trocam em ${diasTroca()} dia${diasTroca()>1?'s':''})`});
 sh.querySelectorAll('p').forEach(p=>{if(/valem até o fim do ano|chegam uma vez por ano/i.test(p.textContent))p.textContent='As propostas são renovadas a cada 30 dias: o que não for aceito até lá é substituído por outros projetos. Cada projeto é num bioma, e só espécies nativas dele contam no plano.'})}}

/* ===== mapa dos tipos novos ===== */
{const bp0=buildPrad;buildPrad=function(){const sc=bp0();const P=G.prad;if(!P||!sc)return sc;const W=sc.W,Hh=sc.H,t=sc.t,r=mulberry(P.seed+7),ph=r()*6.28;const set=(x,y,c)=>{x=Math.round(x);y=Math.round(y);if(x>0&&y>0&&x<W-1&&y<Hh-1&&!'wBTjpP'.includes(t[y*W+x])&&!sc.solid[y*W+x])t[y*W+x]=c};
 if(P.tipo==='talude'){for(let y=1;y<Hh-1;y++)for(let x=1;x<W-1;x++){const d=x-(8+y*.9+Math.sin(y*.5+ph)*1.5);if(d>-1&&d<7)set(x,y,'e');else if(d>=7&&d<10)set(x,y,'j')}sc.labels.push(['ESTRADA ►',W-5,2.6],['TALUDE',10,1.6])}
 else if(P.tipo==='queimada'){for(let y=1;y<Hh-1;y++)for(let x=1;x<W-1;x++){const v=Math.sin(x*.4+ph)+Math.sin(y*.5+ph*1.3)+(H(x*5+P.seed,y*3)%100)/90;if(v>1.2)set(x,y,'e');else if(v>.3)set(x,y,'c')}sc.labels.push(['ÁREA QUEIMADA',16,1.6])}
 else if(P.tipo==='lixao'){for(let k=0;k<5;k++){const cx=6+r()*20,cy=3+r()*14;for(let y=-2;y<=2;y++)for(let x=-3;x<=3;x++)if(Math.hypot(x,y*1.4)<2.6)set(cx+x,cy+y,'e')}for(let x=1;x<W-1;x++)set(x,Hh-2,'c');sc.labels.push(['RUA ▼',16,Hh-.4])}
 else if(P.tipo==='reserva'){for(let y=1;y<Hh-1;y++)for(let x=1;x<W-1;x++)if(((H(x*3+P.seed,y*7)%100)<35))set(x,y,'c')}
 return sc}}

/* ===== objetos de campo por condição ===== */
const CAMPO_POS=(P,n,salt,fn)=>{const out=[];for(let i=0;i<n;i++){const h=H(i*23+P.seed+salt,i*11+salt);const q=posLivrePrad(4+h%25,2+(h>>>7)%17);if(!fn||fn(q))out.push(q)}return out};
OBJ_DIN.push(()=>{const P=G.prad;if(!P||!scene||scene.nome!=='prad'||!SCN.prad||P.fase==='fim')return[];const f=P.f||{},r=[],acomp=P.fase==='acomp';
 if(f.gado&&!(P.plano&&P.plano.cerca)){const n=acomp?1:2;for(let i=1;i<=n;i++)r.push({k:'vaca',x:12+i*6+Math.round(Math.sin(G.dia+G.hora/150+i)*4),y:5+i*3+Math.round(Math.cos(G.hora/110+i)*2),w:1,h:1,act:1});for(const [x,y] of CAMPO_POS(P,3,900))r.push({k:'cercaq',x,y,w:1,h:1,act:1})}
 if(f.fogo)for(const [x,y] of CAMPO_POS(P,7,300))r.push({k:'tronco',x,y,w:1,h:1,act:1});
 if(P.lixo>0)for(const [x,y] of CAMPO_POS(P,P.lixo,500))r.push({k:'lixo',i:H(x*7,y*13)%3,x,y,w:1,h:1,act:1});
 if(!acomp&&f.form>30)for(const [x,y] of CAMPO_POS(P,f.form>50?5:3,700))r.push({k:'formig',x,y,w:1,h:1,act:1});
 if(f.regen==='alta'||f.regen==='média')for(const [x,y] of CAMPO_POS(P,f.regen==='alta'?12:6,1100))r.push({k:'regenat',x,y,w:1,h:1,act:1,solid:false});
 return r});
DESENHO_OBJ.cercaq=(c,o)=>{const X=o.x*TS,Y=o.y*TS;R(c,'#7A4A22',X+2,Y-6,2,20);R(c,'#7A4A22',X+12,Y-2,2,16);R(c,'#6A4A2A',X+3,Y-2,6,1);R(c,'#6A4A2A',X+6,Y+4,8,1);R(c,'#8A8A8A',X+4,Y+8,9,1);R(c,'#8A8A8A',X+8,Y+10,3,1)};
ROTULO_OBJ.cercaq=()=>'Cerca arrebentada: por aqui o gado entra';ACAO_OBJ.cercaq=()=>abrirInfo('Cerca arrebentada',`<p>Mourões caídos e arame solto: é por aqui que o gado entra e pisoteia as mudas. <b>Cercar a área</b> é a primeira coisa do plano quando há gado.</p><p class="sm dim">Pelo Código Florestal, o dono tem que impedir o acesso do gado às APPs em recuperação.</p>`);
DESENHO_OBJ.tronco=(c,o)=>{const X=o.x*TS,Y=o.y*TS;R(c,'rgba(0,0,0,.2)',X+2,Y+12,12,3);R(c,'#2A2422',X+5,Y-6,5,19);R(c,'#3A3230',X+6,Y-5,2,17);R(c,'#2A2422',X+9,Y-2,5,3);R(c,'#5A5048',X+2,Y+8,12,2);for(let i=0;i<5;i++)R(c,'#8A8280',X+1+i*3,Y+13,2,1)};
ROTULO_OBJ.tronco=()=>'Tronco carbonizado';ACAO_OBJ.tronco=()=>abrirInfo('Tronco carbonizado',`<p>O fogo matou a árvore, mas o tronco em pé ainda serve de poleiro para aves, que trazem sementes nas fezes. Deixe-o: é <b>nucleação</b> de graça.</p><p class="sm dim">Fogo em pasto é a maior causa de incêndio em áreas de restauração. Um <b>aceiro</b> (faixa de terra limpa de 3 a 6 m) em volta da área evita que o fogo entre.</p>`);
DESENHO_OBJ.lixo=(c,o)=>{const X=o.x*TS,Y=o.y*TS;if(o.i===0){R(c,'#2A2A2A',X+2,Y+4,12,10);R(c,'#4A4A4A',X+5,Y+7,6,4);R(c,'#3A3A3A',X+2,Y+4,12,2)}else if(o.i===1){blob(c,X+8,Y+10,6,4,'#8A8A8A');blob(c,X+8,Y+8,5,3,'#A8A8A8');R(c,'#C8302A',X+4,Y+6,3,2);R(c,'#3A78C8',X+9,Y+9,3,2)}else{R(c,'#F4F4F4',X+3,Y+5,9,9);R(c,'#D8D8D8',X+3,Y+5,9,2);R(c,'#8A8A8A',X+6,Y+3,3,2)}};
ROTULO_OBJ.lixo=()=>'Recolher lixo (−2 energia)';ACAO_OBJ.lixo=o=>{const P=G.prad;if(!cansa(2))return;usar('cesto');P.lixo=Math.max(0,(P.lixo||0)-1);ganhaXP(2);sfx('pop');if(P.lixo===0){mudaRep(2,'terreno limpo');toast('Área limpa! Agora dá para plantar com dignidade. +2 de reputação.',4000)}else toast(`Lixo recolhido. Faltam ${P.lixo}.`)};
DESENHO_OBJ.regenat=(c,o,t)=>{const X=o.x*TS,Y=o.y*TS,s=Math.sin(t*2+o.x)*.5;R(c,'#4E9A3C',X+7,Y+6,2,8);R(c,'#6AB04A',X+4+s,Y+5,4,3);R(c,'#6AB04A',X+9-s,Y+4,4,3);R(c,'#4E9A3C',X+6,Y+2,4,3)};
ROTULO_OBJ.regenat=()=>'Regenerante natural';ACAO_OBJ.regenat=()=>abrirInfo('Regeneração natural',`<p>Mudinha nativa que nasceu sozinha, de semente trazida pelo vento, por aves ou guardada no solo (banco de sementes). Onde há muitos regenerantes, o plano pode ser só <b>conduzir a regeneração</b>: capinar em volta e proteger, em vez de plantar tudo.</p><p class="sm dim">É o método mais barato de restauração, e o que a Resolução Conama 429/2011 recomenda quando a área tem potencial.</p>`);
// um trecho de sulco: rasgo torto de terra, com borda clara e fundo escuro (1.13)
const sulcoPx=(c,X,Y,h)=>{for(let q=0;q<17;q+=2){const j=Math.round(Math.sin((Y+q)*.35)*2)+((h>>>(q%7))&1),w=3+((h>>>(q%5))&1);R(c,'#A88A5A',X+j-1,Y+q,w+2,2);R(c,'#6A4A2C',X+j,Y+q,w,2);if(q%4===0)R(c,'#4A3220',X+j+1,Y+q,w-2,2)}};
// chão: sulcos, solo exposto, cinzas, poças, rastros de máquina, trilhas de gado e a cerca pronta
{const dpa=drawPradArea;drawPradArea=function(c,t){dpa(c,t);const P=G.prad;if(!scene||scene.nome!=='prad'||!P||!SCN.prad||P.fase==='fim')return;const f=P.f||{},W=SCN.prad.W,Hh=SCN.prad.H,ok=(x,y)=>!'wBTjpP'.includes(SCN.prad.t[y*W+x])&&!SCN.prad.solid[y*W+x];
 if(f.erosao==='sulcos'||f.erosao==='sulcos na margem')for(let k=0;k<4;k++){const h=H(k*31+P.seed,k);let x=6+h%20,y=2+(h>>>6)%4;for(let s=0;s<9;s++){if(ok(Math.floor(x),Math.floor(y)))sulcoPx(c,Math.round(x*TS),Math.round(y*TS),h>>>s);x+=(((h>>>(s%8))&1)?.4:-.3);y+=1;if(y>Hh-2)break}}
 if(f.erosao==='laminar'&&P.fase!=='acomp')for(let k=0;k<10;k++){const h=H(k*19+P.seed,k*5),x=3+h%26,y=2+(h>>>5)%16;if(ok(x,y)){blob(c,x*TS+8,y*TS+8,7,4,'#B89468');blob(c,x*TS+6,y*TS+7,4,2,'#C8A878')}}
 if(f.fogo&&(P.fase!=='acomp'||P.sem<4))for(let k=0;k<14;k++){const h=H(k*13+P.seed,k*3),x=2+h%28,y=2+(h>>>5)%17;if(ok(x,y)){blob(c,x*TS+8,y*TS+9,6,3,'#5A5048');R(c,'#8A8280',x*TS+5,y*TS+8,2,1)}}
 if(String(f.umid).includes('encharcado')||f.umid==='úmido')for(let k=0;k<5;k++){const h=H(k*41+P.seed,k*7),x=3+h%24,y=3+(h>>>5)%14;if(ok(x,y)){blob(c,x*TS+8,y*TS+10,8,4,'#6A9AC8');blob(c,x*TS+7,y*TS+9,5,2,'#8AC0E8');if(Math.floor(t*2+k)%3===0)R(c,'#FFFFFF',x*TS+9,y*TS+9,2,1)}}
 if(f.compact==='alta'&&P.fase!=='acomp')for(let k=0;k<3;k++){const h=H(k*53+P.seed,k*9);const y=4+(h%12);for(let x=4;x<W-4;x++)if(ok(x,y)){R(c,'#9A7A5A',x*TS,y*TS+4,TS,2);R(c,'#9A7A5A',x*TS,y*TS+10,TS,2);if(x%2)R(c,'#7A5A3A',x*TS+2,y*TS+6,3,1)}}
 if(f.gado&&!(P.plano&&P.plano.cerca))for(let k=0;k<2;k++){const h=H(k*61+P.seed,k*17);let x=W-3,y=5+h%10;for(let s=0;s<20;s++){if(ok(Math.floor(x),Math.floor(y)))R(c,'#A88A60',Math.floor(x)*TS+6,Math.floor(y)*TS+6,5,4);x-=1;y+=Math.sin(s*.7+h)*.5;if(x<4)break}}
 if(P.plano&&P.plano.cerca){for(let x=1;x<W-1;x+=2){for(const y of [1,Hh-2])if(ok(x,y)){R(c,'#7A4A22',x*TS+7,y*TS+2,2,12);R(c,'#8A8A8A',x*TS,y*TS+5,TS*2,1);R(c,'#8A8A8A',x*TS,y*TS+9,TS*2,1)}}for(let y=2;y<Hh-2;y+=2)for(const x of [1,W-2])if(ok(x,y)){R(c,'#7A4A22',x*TS+7,y*TS+2,2,12);R(c,'#8A8A8A',x*TS+8,y*TS,1,TS*2)}}}}
// a placa de diagnóstico menciona os objetos
{const pp0=painelPrad;painelPrad=function(){pp0();const P=G.prad;const sh=document.getElementById('sheet');if(!P||sh.hidden)return;const f=P.f||{};const l=[];if(f.gado)l.push('vacas e cerca arrebentada');if(f.fogo)l.push('troncos carbonizados e cinzas');if(P.lixo>0)l.push(`${P.lixo} pontos de lixo para recolher`);if(f.erosao==='sulcos'||f.erosao==='sulcos na margem')l.push('sulcos de erosão');if(f.erosao==='laminar')l.push('manchas de solo exposto');if(f.compact==='alta')l.push('rastros de máquina');if(String(f.umid).includes('encharcado'))l.push('poças');if(f.regen!=='baixa'&&f.regen!=='muito baixa')l.push('mudinhas regenerantes');
 if(l.length){const bb=sh.querySelector('.bb');if(bb&&!bb.querySelector('.campo'))bb.insertAdjacentHTML('afterbegin',`<p class="sm campo"><b>Ande pela área e veja de perto:</b> ${l.join(', ')}. Toque em cada coisa para entender o que ela significa.</p>`)}}}
// o lixo precisa ser recolhido antes de implantar
{const im0=implantar;implantar=function(...a){const P=G.prad;if(P&&P.lixo>0){toast(`Ainda há ${P.lixo} pontos de lixo na área. Recolha tudo antes de plantar.`,4000);return}return im0(...a)}}
