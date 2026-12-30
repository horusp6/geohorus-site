"use strict";
/* ---------- 1.12: recompensas de longo prazo ("Descobertas", aba nova da Gestão) ----------
   Missões da semana (3 por semana, metas que crescem com o nível), coleções de espécies e criações (prêmio: enfeite único),
   atlas da biodiversidade por bioma, segredos escondidos (lugar + hora + clima), marcos de longo prazo e achados raros no mapa.
   Prêmios são itens, enfeites, reputação e legado; dinheiro quase nunca (para não virar fonte de renda). */
const BIOMAS6=['Mata Atlântica','Cerrado','Caatinga','Amazônia','Pantanal','Pampa'];
{const g0=garantirExtra;garantirExtra=function(){g0();if(!G)return;G.desc=G.desc||{col:{},atlas:{},seg:{},marco:{},mis:null,cult:{}};G.desc.cult=G.desc.cult||{}}}
const cultivou=sp=>!!(G.desc.cult[sp]||(G.stats.esp&&G.stats.esp[sp]>0));
{const nd0=novoDiaExtra;novoDiaExtra=function(msgs){nd0(msgs);if(!G||!G.desc)return;for(const l of G.lotes)if(['pronta','rustificando'].includes(l.fase))G.desc.cult[l.sp]=1;descChecar(msgs)}}
const ganhaLeg=(n,m)=>{if(typeof ganhaLegado==='function')ganhaLegado(n,m)};
function darEnfeite(id){G.dec=G.dec||{};G.dec[id]=(G.dec[id]||0)+1}
// ---- coleções ----
const fruteira=s=>/doce|comest|polpa|azedinha|suco/i.test(SP[s].fruto||'');
const COLEC={
 pioneiras:{n:'Pioneiras de primeira',t:'Produza mudas de 10 espécies pioneiras (as que abrem caminho no PRAD).',lista:()=>Object.keys(SP).filter(s=>SP[s].g==='P'),meta:10,cor:'#5AAE44',rep:2,leg:2},
 palmeiras:{n:'Palmeiras do Brasil',t:'Produza mudas de 6 palmeiras nativas.',lista:()=>Object.keys(SP).filter(s=>(FOLHA[s]||[])[0]==='palmeira'),meta:6,cor:'#3E8A3A',rep:2,leg:3},
 frutas:{n:'Pomar nativo',t:'Produza mudas de 12 frutíferas nativas.',lista:()=>Object.keys(SP).filter(fruteira),meta:12,cor:'#E8862A',rep:2,leg:3},
 biomas:{n:'Seis biomas',t:'Produza mudas de 2 espécies de cada bioma.',lista:()=>[],prog:()=>BIOMAS6.reduce((a,B)=>a+Math.min(2,Object.keys(SP).filter(s=>(SP[s].bioma||'').includes(B)&&cultivou(s)).length),0),meta:12,cor:'#4F8FD0',rep:3,leg:5},
 ameacadas:{n:'Guardião das madeiras de lei',t:'Produza mudas de todas as espécies raras da mata (as que aparecem com o nível).',lista:()=>RARAS,meta:()=>RARAS.length,cor:'#8A3A1A',rep:4,leg:6},
 raras:{n:'Herança das comunidades',t:'Produza mudas das 12 espécies raras guardadas pelas comunidades tradicionais.',lista:()=>Object.keys(SP_RARAS),meta:12,cor:'#B8742E',rep:6,leg:12},
 abelhas:{n:'Meliponário completo',t:'Tenha caixas das 6 abelhas sem ferrão (jataí, mandaçaia, uruçu, jandaíra, tiúba e mandaguari).',lista:()=>[],prog:()=>new Set(Object.values(G.abelhas||{}).filter(a=>a&&a.esp).map(a=>a.esp)).size,meta:6,cor:'#F2C230',rep:3,leg:4},
 quintal:{n:'Quintal completo',t:'Monte as 7 peças do quintal produtivo.',lista:()=>[],prog:()=>new Set(((G.quintal&&G.quintal.pecas)||[]).map(p=>p.tipo)).size,meta:7,cor:'#C8884A',rep:2,leg:3}};
const colMeta=C=>typeof C.meta==='function'?C.meta():C.meta;
const colProg=C=>C.prog?C.prog():C.lista().filter(cultivou).length;
for(const k in COLEC){const id='col_'+k,C=COLEC[k];LOJA.deco.push([id,'Troféu: '+C.n,0,1,'Prêmio da coleção "'+C.n+'". Não se compra: se ganha.',2]);ITEM[id]={id,n:'Troféu: '+C.n,c:0,nv:1,t:'Prêmio de coleção.',cat:'deco',unico:1}}
// ---- marcos de longo prazo ----
const MARCOS=[
 ['vend','Mudas vendidas',()=>G.stats.vendidas||0,[1000,10000,50000,100000]],
 ['ha','Hectares restaurados',()=>(G.est&&G.est.haRestaurados)||0,[1,5,20,50]],
 ['esp','Espécies produzidas',()=>Object.keys(SP).filter(cultivou).length,[20,40,60,80]],
 ['dias','Dias de viveiro',()=>G.dia||0,[100,365,730,1500]],
 ['leg','Legado',()=>G.legado||0,[30,100,250,500]],
 ['plant','Mudas plantadas em projetos',()=>(G.est&&G.est.pradPlantadas)||0,[500,3000,15000,50000]]];
for(let i=0;i<4;i++){const id='marco_'+i;LOJA.deco.push([id,['Placa de bronze','Placa de prata','Placa de ouro','Estátua do viveiro'][i],0,1,'Prêmio de um marco de longo prazo.',2]);ITEM[id]={id,n:['Placa de bronze','Placa de prata','Placa de ouro','Estátua do viveiro'][i],c:0,nv:1,t:'Prêmio de marco.',cat:'deco',unico:1}}
// ---- segredos (lugar + hora + clima) ----
const SEGREDOS={
 pordosol:{n:'Pôr do sol na restinga',dica:'Dizem que o fim da tarde na praia é bonito demais...',ok:()=>G.cena==='restinga'&&G.hora>=17*60&&G.hora<=18.5*60},
 vagalumes:{n:'Noite dos vaga-lumes',dica:'Alguma mata acende à noite.',ok:()=>['mata','mata2','primaria'].includes(G.cena)&&G.hora>=19.5*60},
 chuvamata:{n:'Chuva na mata primária',dica:'A floresta velha tem um cheiro diferente quando chove.',ok:()=>['primaria','primaria2'].includes(G.cena)&&['chuva','tempestade'].includes(G.clima)},
 madrugada:{n:'Madrugador',dica:'Quem chega cedo ao viveiro vê o orvalho.',ok:()=>G.cena==='viveiro'&&G.hora<6.25*60},
 cachoeira:{n:'Lua na cachoeira',dica:'A cachoeira escondida guarda um segredo à noite.',ok:()=>G.cena==='cachoeira'&&G.hora>=19*60},
 lajedo:{n:'Sol a pino no lajedo',dica:'Na Caatinga, a pedra esquenta ao meio-dia.',ok:()=>G.cena==='caatinga3'&&G.hora>=11.5*60&&G.hora<=13*60},
 vereda:{n:'Buritis ao entardecer',dica:'As araras voltam para os buritis no fim do dia.',ok:()=>G.cena==='cerrado2'&&G.hora>=17*60&&G.hora<=18.5*60},
 banhado:{n:'Banhado na chuva',dica:'O banhado do Pampa canta quando chove.',ok:()=>G.cena==='pampa2'&&['chuva','tempestade'].includes(G.clima)},
 igapo:{n:'Manhã no igapó',dica:'O igapó acorda cedo, cheio de névoa.',ok:()=>G.cena==='amazonia2'&&G.hora<8*60},
 baia:{n:'Tuiuiús na baía',dica:'No Pantanal, a baía fica cheia de aves no fim da tarde.',ok:()=>G.cena==='pantanal3'&&G.hora>=16*60&&G.hora<=18*60}};
let SEG_T=0;
{const ug0=updateGente;updateGente=function(dt){ug0(dt);if(!G||!G.desc||G.fim)return;SEG_T+=dt;if(SEG_T<1.2)return;SEG_T=0;
 for(const k in SEGREDOS)if(!G.desc.seg[k]&&SEGREDOS[k].ok()){G.desc.seg[k]=G.dia+1;ganhaXP(40);ganhaLeg(1,'segredo: '+SEGREDOS[k].n.toLowerCase());sfx('nivel');juiceTexto('Segredo: '+SEGREDOS[k].n,'#F2C230');log(`Segredo descoberto: ${SEGREDOS[k].n}.`,'good');
  const n=Object.keys(G.desc.seg).length;if(n===5||n===10){darEnfeite(n===5?'seg_luneta':'seg_mapa');toast(n===5?'5 segredos: ganhou a luneta de explorador (enfeite)!':'Todos os segredos: ganhou o mapa antigo da região (enfeite)!',5000)}}
 achadoChecar()}}
for(const [id,n] of [['seg_luneta','Luneta de explorador'],['seg_mapa','Mapa antigo da região']]){LOJA.deco.push([id,n,0,1,'Prêmio por descobrir segredos.',2]);ITEM[id]={id,n,c:0,nv:1,t:'Prêmio de segredos.',cat:'deco',unico:1}}
// ---- missões da semana ----
const MISSOES={
 vender:{t:n=>`Vender ${n} mudas`,v:()=>G.stats.vendidas||0,n:()=>100+G.nivel*25},
 plantar:{t:n=>`Plantar ${n} mudas em projetos de restauração`,v:()=>(G.est.pradPlantadas)||0,n:()=>40+G.nivel*6,se:()=>G.nivel>=3},
 coletar:{t:n=>`Coletar frutos de ${n} árvores matrizes`,v:()=>G.est.coletas||0,n:()=>6+Math.floor(G.nivel/2)},
 fichas:{t:n=>`Conhecer ${n} fichas novas (árvores ou bichos)`,v:()=>Object.keys(G.fichasVistas||{}).length,n:()=>4},
 quintal:{t:n=>`Colher ${n} produtos do quintal`,v:()=>G.est.qColheu||0,n:()=>25,se:()=>G.quintal&&G.quintal.pecas.length>0},
 pragas:{t:n=>`Controlar ${n} pragas ou doenças de forma natural`,v:()=>G.est.pragasTratadas||0,n:()=>3,se:()=>G.nivel>=2},
 mel:{t:n=>`Colher ${n} potes de mel nativo`,v:()=>G.melTotal||0,n:()=>4,se:()=>Object.values(G.abelhas||{}).some(a=>a&&a.esp)},
 comunidade:{t:n=>`Entregar ${n} pedido de uma comunidade tradicional`,v:()=>G.est.comPedidos||0,n:()=>1,se:()=>G.com&&Object.values(G.com).some(c=>c.fase===3)},
 cozinhar:{t:n=>`Cozinhar ${n} receitas`,v:()=>(G.coz&&G.coz.feitas)||0,n:()=>5}};
const MIS_PREMIO=[['ad_bokashi',4],['bio_joaninha',2],['ad_humus',6],['bio_trichoderma',2],['caixaisca',2],['cal_bordalesa',3],['ad_lento',3]];
function misSemana(){const s=Math.floor(G.dia/7),M=G.desc.mis;if(M&&M.sem===s)return M;const r=mulberry(s*977+13),pool=Object.keys(MISSOES).filter(k=>!MISSOES[k].se||MISSOES[k].se());const esc=[];
 while(esc.length<3&&pool.length)esc.push(pool.splice(Math.floor(r()*pool.length),1)[0]);
 return G.desc.mis={sem:s,l:esc.map((k,i)=>({k,base:MISSOES[k].v(),n:MISSOES[k].n(),ok:0,pr:MIS_PREMIO[(s*3+i)%MIS_PREMIO.length]}))}}
const misProg=m=>Math.max(0,MISSOES[m.k].v()-m.base);
function misReceber(i){const m=G.desc.mis.l[i];if(!m||m.ok||misProg(m)<m.n)return;m.ok=1;const [it,q]=m.pr;guardarItem(it,q)||toast('Mochila cheia: o prêmio foi para o galpão.');ganhaXP(40+G.nivel*4);sfx('nivel');
 G.desc.misFeitas=(G.desc.misFeitas||0)+1;if(G.desc.mis.l.every(x=>x.ok)){mudaRep(1,'missões da semana');ganhaLeg(1,'semana completa');toast('Semana completa! +1 de reputação e de legado.',3500)}}
// ---- atlas ----
function atlasBioma(B){const sps=Object.keys(SP).filter(s=>(SP[s].bioma||'').includes(B));const v=sps.filter(s=>(G.fichasVistas||{})['sp:'+s]).length;return [v,sps.length]}
// ---- checagens diárias (coleções, atlas, marcos) ----
function descChecar(msgs){const D=G.desc,say=t=>msgs?msgs.push(t):toast(t,4500);
 const M=misSemana();const pr=M.l.filter(m=>!m.ok&&misProg(m)>=m.n&&!m.av);if(pr.length&&!(typeof RUMO!=='undefined'&&RUMO.on)){pr.forEach(m=>m.av=1);say(`Missão da semana cumprida: ${pr.map(m=>MISSOES[m.k].t(m.n).toLowerCase()).join('; ')}. Receba o prêmio em Gestão → Descobertas.`)}
 for(const k in COLEC){if(D.col[k])continue;const C=COLEC[k];if(colProg(C)>=colMeta(C)){D.col[k]=G.dia+1;darEnfeite('col_'+k);mudaRep(C.rep,'coleção '+C.n.toLowerCase());ganhaLeg(C.leg,'coleção '+C.n.toLowerCase());say(`Coleção completa: ${C.n}! Ganhou um troféu (enfeite para o viveiro).`);log(`Coleção completa: ${C.n}.`,'good')}}
 for(const B of BIOMAS6){if(D.atlas[B])continue;const [v,t]=atlasBioma(B);if(t&&v/t>=.75){D.atlas[B]=G.dia+1;ganhaLeg(4,'atlas: '+B);mudaRep(1,'atlas: '+B);say(`Atlas da biodiversidade: ${B} com 75% das fichas! +4 de legado.`)}}
 for(const [k,n,f,ts] of MARCOS){const v=f();ts.forEach((tv,i)=>{const id=k+i;if(D.marco[id]||v<tv)return;D.marco[id]=G.dia+1;ganhaXP(60*(i+1));ganhaLeg(2*(i+1),`marco: ${n.toLowerCase()} ${fmt(tv)}`);if(i>=1)darEnfeite('marco_'+Math.min(3,i));say(`Marco alcançado: ${fmt(tv)} — ${n.toLowerCase()}!${i>=1?' Ganhou um enfeite comemorativo.':''}`);log(`Marco: ${fmt(tv)} ${n.toLowerCase()}.`,'good')})}}
// ---- achados raros no mapa (um por dia, às vezes) ----
const ACHADOS={
 semente:{n:'Sementes raras no chão',t:'Algumas sementes de uma espécie rara, levadas por um bicho até aqui.'},
 fossil:{n:'Fóssil de concha',t:'Concha fossilizada na pedra. Fóssil é patrimônio da União: o certo é avisar o museu, que vem buscar.'},
 ceramica:{n:'Caco de cerâmica antiga',t:'Pedaço de cerâmica de povos antigos. Sítio arqueológico é protegido por lei (Lei 3.924/1961): não se mexe, avisa-se o IPHAN.'},
 pena:{n:'Pena colorida',t:'Uma pena caída de arara. Penas soltas no chão podem ser guardadas como lembrança; caçar ou tirar das aves, nunca.'}};
const CENA_SELVA=n=>!['viveiro','vila','casa','terreno','viveirao','agro','galpaoint','museu','escolaprad','sitio','vivnpc','prad'].includes(n)&&!(SCN[n]&&SCN[n].covas);
function achadoChecar(){if(!scene||!G||!CENA_SELVA(scene.nome))return;const A=G.desc.achado;if(A&&A.dia===G.dia)return;if(G.desc.achTent===G.dia+':'+scene.nome)return;G.desc.achTent=G.dia+':'+scene.nome;
 if(Math.random()>.07*(1+((G.atr&&G.atr.sorte)||50)/100))return;const q=lugarLivre(scene,Math.random);const tipo=pick(['semente','semente','fossil','ceramica','pena']);G.desc.achado={dia:G.dia,cena:scene.nome,x:Math.floor(q.x),y:Math.floor(q.y),tipo}}
OBJ_DIN.push(()=>{const A=G&&G.desc&&G.desc.achado;if(!A||A.dia!==G.dia||A.pego||!scene||A.cena!==scene.nome)return[];return [{k:'achado',x:A.x,y:A.y,w:1,h:1,act:1,solid:false}]});
DESENHO_OBJ.achado=(c,o,t)=>{const X=o.x*TS+8,Y=o.y*TS+10,f=Math.floor(t*4)%4;R(c,'rgba(0,0,0,.2)',X-3,Y+2,7,2);R(c,'#A88A5A',X-2,Y-1,5,3);R(c,'#FFF4B0',X-1+(f%2),Y-6-(f>>1),1,1);R(c,'#FFF4B0',X+3-(f%2),Y-4,1,1);if(f===0){R(c,'#FFFFFF',X,Y-8,1,3);R(c,'#FFFFFF',X-1,Y-7,3,1)}};
ROTULO_OBJ.achado=()=>'Algo brilhando no chão...';
ACAO_OBJ.achado=()=>{const A=G.desc.achado,K=ACHADOS[A.tipo];A.pego=1;G.desc.achados=(G.desc.achados||0)+1;sfx('coleta');ganhaXP(25);
 if(A.tipo==='semente'){const bio=BIOMAS6.find(B=>(SP_BIOMAS_DE(scene.nome)||'').includes(B))||'Mata Atlântica';const rs=Object.keys(SP_RARAS).filter(s=>SP[s].bioma.includes(bio));const sp=rs.length?pick(rs):pick(Object.keys(SP_RARAS));addLote({sp,fase:'sementes',qtd:6,viab:.8,matrizes:1});
  abrirInfo(K.n,`<p>${K.t}</p><p><b>6 sementes de ${SP[sp].nome}</b> (<i>${SP[sp].ci}</i>) foram para o galpão. Dica: a comunidade tradicional do bioma guarda essa espécie.</p>`)}
 else if(A.tipo==='pena'){darEnfeite('ach_pena');abrirInfo(K.n,`<p>${K.t}</p><p>Virou um enfeite para o viveiro.</p>`)}
 else{mudaRep(1,A.tipo==='fossil'?'fóssil entregue ao museu':'sítio arqueológico avisado ao IPHAN');ganhaLeg(2,A.tipo==='fossil'?'fóssil para o museu':'sítio arqueológico protegido');abrirInfo(K.n,`<p>${K.t}</p><p>Você deixou tudo como estava e avisou: +1 de reputação, +2 de legado.</p>`)}
 log(`Achado: ${K.n.toLowerCase()}.`,'good')};
function SP_BIOMAS_DE(cena){const ss=(typeof especiesDaZona==='function'&&ZONAS&&ZONAS[cena])?ZONAS[cena].esp||[]:[];for(const s of ss)if(SP[s]&&SP[s].bioma)return SP[s].bioma;return /cerrado/.test(cena)?'Cerrado':/caatinga/.test(cena)?'Caatinga':/amazonia|aldeia/.test(cena)?'Amazônia':/pantanal/.test(cena)?'Pantanal':/pampa/.test(cena)?'Pampa':'Mata Atlântica'}
LOJA.deco.push(['ach_pena','Pena de arara emoldurada',0,1,'Achado raro: pena caída de arara.',2]);ITEM.ach_pena={id:'ach_pena',n:'Pena de arara emoldurada',c:0,nv:1,t:'Achado raro.',cat:'deco',unico:1};
// ---- desenho dos enfeites de prêmio ----
{const dv0=drawDecoViv;drawDecoViv=function(c,id,X,Y){const cx=X+8,gy=Y+15;
 if(id.startsWith('col_')){const C=COLEC[id.slice(4)],cor=C?C.cor:'#F2C230';R(c,'rgba(0,0,0,.2)',cx-6,gy-1,12,2);R(c,'#6A4A2A',cx-5,gy-4,10,4);R(c,'#F2C230',cx-4,gy-12,8,8);R(c,'#C89A20',cx-4,gy-6,8,2);R(c,cor,cx-2,gy-10,4,3);R(c,'#F2C230',cx-6,gy-11,2,4);R(c,'#F2C230',cx+4,gy-11,2,4);return}
 if(id.startsWith('marco_')){const i=+id.slice(6),cor=['#B8742E','#C8C8D0','#F2C230','#E8E0D0'][i];if(i===3){R(c,'#8A8A80',cx-5,gy-4,10,4);R(c,cor,cx-2,gy-16,4,12);R(c,cor,cx-4,gy-20,8,5);R(c,'#3E8A3A',cx-5,gy-23,10,4);return}R(c,'#5A3414',cx-1,gy-6,2,6);R(c,cor,cx-6,gy-14,12,8);R(c,tom(cor,.7),cx-5,gy-12,10,1);R(c,tom(cor,.7),cx-5,gy-10,7,1);return}
 if(id==='seg_luneta'){R(c,'#5A3414',cx-4,gy-6,1,6);R(c,'#5A3414',cx+3,gy-6,1,6);R(c,'#B8742E',cx-6,gy-12,12,4);R(c,'#F2C230',cx-7,gy-12,2,4);return}
 if(id==='seg_mapa'){R(c,'#6A4A2A',cx-6,gy-12,12,12);R(c,'#E8D8A8',cx-5,gy-11,10,10);R(c,'#8A6A3A',cx-3,gy-8,5,1);R(c,'#3E8A3A',cx-2,gy-6,3,3);R(c,'#4F8FD0',cx+1,gy-10,2,6);return}
 if(id==='ach_pena'){R(c,'#6A4A2A',cx-5,gy-14,10,14);R(c,'#F4EFE0',cx-4,gy-13,8,12);R(c,'#D8302A',cx-1,gy-12,2,8);R(c,'#4F8FD0',cx,gy-10,2,5);R(c,'#F2C230',cx-1,gy-5,2,2);return}
 return dv0(c,id,X,Y)}}
// ---- aba "Descobertas" na Gestão ----
let dTab='missoes';
GT.descob=()=>{const D=G.desc;SHEETFN.dTab=ds=>{dTab=ds.t;gTab='descob';abrirGestao()};SHEETFN.misRec=ds=>{misReceber(+ds.i);gTab='descob';abrirGestao()};
 const abas=[['missoes','Missões da semana'],['colecoes','Coleções'],['atlas','Atlas'],['segredos','Segredos'],['marcos','Marcos']];
 let h=`<div class="row">${abas.map(([k,t])=>`<button data-fn="dTab" data-t="${k}" class="${dTab===k?'y':''}">${t}</button>`).join('')}</div>`;
 const barra=(v,n)=>`<div class="legadobar"><i style="width:${Math.min(100,Math.round(v/Math.max(1,n)*100))}%"></i></div>`;
 if(dTab==='missoes'){const M=misSemana(),fim=7-G.dia%7;h+=`<p class="sm">Três missões por semana (renovam em ${fim} dia(s)). Prêmio: insumos e XP; semana completa dá reputação e legado.</p><div class="grid">${M.l.map((m,i)=>{const p=Math.min(m.n,misProg(m));return `<div class="card"><b>${MISSOES[m.k].t(m.n)}</b>${barra(p,m.n)}<span class="sm">${p}/${m.n} · prêmio: ${m.pr[1]} ${BOLSA[m.pr[0]]?BOLSA[m.pr[0]].n.toLowerCase():m.pr[0]}</span>${m.ok?'<span class="tag g">Recebido</span>':p>=m.n?`<button class="y" data-fn="misRec" data-i="${i}">Receber</button>`:''}</div>`}).join('')}</div><p class="sm dim">Missões cumpridas no total: ${D.misFeitas||0}</p>`}
 if(dTab==='colecoes')h+=`<p class="sm">Complete conjuntos para ganhar troféus únicos para o viveiro, reputação e legado.</p><div class="grid">${Object.entries(COLEC).map(([k,C])=>{const v=Math.min(colMeta(C),colProg(C)),n=colMeta(C);return `<div class="card"><b>${C.n}</b><span class="sm">${C.t}</span>${barra(v,n)}<span class="sm">${v}/${n}${D.col[k]?' · <span class="tag g">Completa</span>':''}</span>${C.lista().length&&!D.col[k]?`<span class="sm dim">Faltam: ${C.lista().filter(s=>!cultivou(s)).slice(0,6).map(s=>SP[s].nome).join(', ')}${C.lista().filter(s=>!cultivou(s)).length>6?'…':''}</span>`:''}</div>`}).join('')}</div>`;
 if(dTab==='atlas')h+=`<p class="sm">O atlas se preenche com as fichas das árvores que você abre (toque nas árvores e mudas). Com 75% de um bioma, ganha legado.</p><div class="grid">${BIOMAS6.map(B=>{const [v,t]=atlasBioma(B);return `<div class="card"><b>${B}</b>${barra(v,t)}<span class="sm">${v} de ${t} espécies${D.atlas[B]?' · <span class="tag g">Atlas completo</span>':''}</span></div>`}).join('')}</div><p class="sm dim">Bichos com ficha: ${Object.keys(G.fichasVistas||{}).filter(k=>k.startsWith('b:')).length}</p>`;
 if(dTab==='segredos')h+=`<p class="sm">Lugares, horas e climas especiais. Descubra 5 para ganhar a luneta e todos para ganhar o mapa antigo.</p><div class="grid">${Object.entries(SEGREDOS).map(([k,S])=>`<div class="card">${D.seg[k]?`<b>${S.n}</b><span class="sm dim">Descoberto no dia ${D.seg[k]}</span>`:`<b>???</b><span class="sm dim">${S.dica}</span>`}</div>`).join('')}</div><p class="sm dim">Achados raros no mapa: ${D.achados||0}</p>`;
 if(dTab==='marcos')h+=`<p class="sm">Metas de longo prazo. Cada degrau dá XP e legado; a partir do segundo, um enfeite comemorativo.</p><div class="grid">${MARCOS.map(([k,n,f,ts])=>{const v=f(),i=ts.findIndex((tv,j)=>!D.marco[k+j]);const prox=i<0?null:ts[i];return `<div class="card"><b>${n}</b>${barra(prox?v:1,prox||1)}<span class="sm">${fmt(Math.round(v*10)/10)}${prox?` de ${fmt(prox)}`:' · todos os degraus!'} · ${ts.map((tv,j)=>D.marco[k+j]?'★':'☆').join('')}</span></div>`}).join('')}</div>`;
 return h};
{const ag0=abrirGestao;abrirGestao=function(){ag0();const sh=document.getElementById('sheet');const tabs=sh&&sh.querySelector('.tabs');if(tabs&&!tabs.querySelector('[data-tab=descob]')){tabs.insertAdjacentHTML('afterbegin',`<button data-tab="descob" class="${gTab==='descob'?'on':''}">Descobertas</button>`)}}}

/* ===== carta de boas-vindas da 1.12 para quem já jogava (uma vez só) ===== */
{const g0=garantirExtra;garantirExtra=function(){g0();if(G&&G.v112==null)G.v112=G.dia>2?'mostrar':1}}
{let livre=0;const u0=updateGente;updateGente=function(dt){u0(dt);if(!G||G.v112!=='mostrar')return;
 const sh=document.getElementById('sheet');if(paused||(sh&&!sh.hidden)){livre=0;return}livre+=dt;if(livre<2.5)return;G.v112=1;
 abrirInfo('Novidades da versão 1.12',`<p>Chegou muita coisa nova no Rebrota:</p><ul class="sm">
 <li><b>Meu viveiro</b>: escolha sombrite, cobertura, piso, cerca e equipamentos pelo computador, pelo escritório ou com qualquer vendedor.</li>
 <li><b>Crescimento de verdade</b>: cada espécie tem altura e ritmo próprios, e o solo, o adubo, a água e a muda boa fazem diferença no projeto.</li>
 <li><b>Pragas e doenças</b>, com controle natural e biológico (aba "Controle natural" da Agropecuária).</li>
 <li><b>Quintal produtivo</b> perto de casa ou na agrofloresta, peça por peça, e o apiário.</li>
 <li><b>Obras na vila, natureza e doações</b> no mural da prefeitura; seu <b>legado</b> cresce com elas.</li>
 <li><b>Comunidades tradicionais</b> em cada bioma, com plantas raras que só elas têm (a partir do nível 6).</li>
 <li><b>Descobertas</b>: coleções, segredos, marcos e missões da semana (Gestão → Descobertas).</li></ul>`)}}
