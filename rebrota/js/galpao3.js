/* Rebrota 1.8 — galpão de sementes a longo prazo: ampliações por etapas (10 → 20 → 50 → 100 lotes), banco de sementes,
   herbário e insetário dentro do galpão (saem da casa), cogumelos colhidos com a mão e guardados no cesto do galpão. */

/* ===== ampliações e banco de sementes ===== */
LOJA.galpao.push(['prateleiras2','Prateleiras altas',1200,5,'Estantes até o teto, com escada: o galpão passa a guardar 50 lotes de frutos e sementes.'],
 ['galpaoamplo','Ampliação do galpão',3000,7,'Puxado nos fundos com mais prateleiras e mesa: 100 lotes. É o galpão de uma rede de sementes.'],
 ['bancosementes','Banco de sementes',2500,8,'Sala fria e seca, com potes lacrados e etiquetas: sementes ortodoxas guardadas aqui não perdem viabilidade. Como o banco da Embrapa, só que pequeno.']);
for(const [id,n,c,nv,t] of LOJA.galpao.slice(-3))ITEM[id]={id,n,c,nv,t,cat:'galpao'};
function capGalpao2(){return 10+(tem('mesagrande')?10:0)+(tem('prateleiras2')?30:0)+(tem('galpaoamplo')?50:0)}
descarregarMochila=function(){const f=frutosNaMochila();if(!f.length)return;const no=G.lotes.filter(l=>l.local==='galpao'&&(l.fase==='frutos'||l.fase==='sementes')).length,cab=Math.max(0,capGalpao2()-no);
 const vai=f.slice(0,cab);vai.forEach(l=>l.local='galpao');if(vai.length)toast(`Você guardou ${vai.length===1?'os frutos':`frutos de ${vai.length} espécies`} da mochila no galpão (${no+vai.length} de ${capGalpao2()} lotes).`,3500);
 if(vai.length<f.length){const prox=!tem('mesagrande')?'a mesa grande':!tem('prateleiras2')?'as prateleiras altas':!tem('galpaoamplo')?'a ampliação do galpão':null;toast(`O galpão está cheio (${capGalpao2()} lotes). Beneficie ou descarte lotes${prox?`, ou compre ${prox} na Agropecuária`:''}.`,4500)}};
// banco de sementes: ortodoxas não perdem viabilidade no galpão nem na câmara
{const dm0=dormir;dormir=function(){const orig={};if(G&&tem('bancosementes'))for(const s in SP){const d=SP[s];if(d.comp!=='ortodoxa')continue;orig[s]=d.decay;const base=d.decay||DECAY[d.comp];d.decay=Object.assign({},base,{galpao:0,camara:0})}
 try{return dm0()}finally{for(const s in orig){if(orig[s])SP[s].decay=orig[s];else delete SP[s].decay}}}}
{const ag0=abrirGalpao;abrirGalpao=function(){ag0();const sh=document.getElementById('sheet');if(sh.hidden)return;const no=G.lotes.filter(l=>l.local==='galpao'&&(l.fase==='frutos'||l.fase==='sementes')).length;const p=sh.querySelector('.bb p');if(p)p.insertAdjacentHTML('afterbegin',`<b>${no} de ${capGalpao2()} lotes guardados.</b> ${tem('bancosementes')?'Banco de sementes: as ortodoxas não perdem viabilidade. ':''}`)}}
{const sc=SCN.galpaoint;sc.base.push({k:'eqgalpao',e:'prateleiras2',x:1,y:3,w:1,h:2,act:1},{k:'eqgalpao',e:'galpaoamplo',x:12,y:3,w:1,h:2,act:1},{k:'eqgalpao',e:'bancosementes',x:5,y:5,w:2,h:1,act:1})}

/* ===== herbário e insetário no galpão ===== */
// saem da casa (e do escritório); viram equipamentos do galpão, vendidos na Agropecuária
SCN.casa.todos=SCN.casa.todos.filter(o=>o.m!=='mesaherbario'&&o.m!=='insetario');
LOJA.movel=LOJA.movel.filter(x=>x[0]!=='mesaherbario'&&x[0]!=='insetario');delete PRECISA_COMODO.mesaherbario;delete PRECISA_COMODO.insetario;
LOJA.galpao.push(['mesaherbario','Mesa de herbário com prensa',420,3,'Prensa espécimes de plantas e monta o livro do herbário. Fica no galpão, perto das sementes.'],['insetario','Insetário de parede',350,3,'Caixa envidraçada para guardar e estudar os insetos capturados. Fica no galpão.']);
for(const id of ['mesaherbario','insetario']){const x=LOJA.galpao.find(x=>x[0]===id);ITEM[id]={id,n:x[1],c:x[2],nv:x[3],t:x[4],cat:'galpao'}}
{const sc=SCN.galpaoint;sc.base.push({k:'eqgalpao',e:'mesaherbario',x:9,y:6,w:2,h:1,act:1},{k:'eqgalpao',e:'insetario',x:3,y:3,w:1,h:1,act:1},{k:'cestofungos',x:12,y:6,w:1,h:1,act:1});if(G)sc.recalc()}
{const de0=DESENHO_OBJ.eqgalpao;DESENHO_OBJ.eqgalpao=(c,o,t)=>{const X=o.x*TS,Y=o.y*TS;
 if(o.e==='mesaherbario'||o.e==='insetario')return drawMovelRaw(c,o.e,X,Y);
 if(o.e==='prateleiras2'||o.e==='galpaoamplo'){R(c,'#5A3414',X-2,Y-14,20,46);R(c,'#8A5A2A',X,Y-12,16,42);for(const yy of [Y-6,Y+4,Y+14,Y+24]){R(c,'#5A3414',X,yy,16,2);for(let i=0;i<3;i++)R(c,['#C8B080','#D8E8F0','#A88A60'][(i+yy)%3],X+2+i*5,yy-5,4,5)}if(o.e==='galpaoamplo'){R(c,'#7A4A22',X+13,Y-16,2,48);R(c,'#7A4A22',X+8,Y-10,7,1);R(c,'#7A4A22',X+8,Y+2,7,1)}return}
 if(o.e==='bancosementes'){R(c,'#C8D8E0',X,Y-10,32,24);R(c,'#E8F0F4',X+2,Y-8,28,20);R(c,'#5A8AA0',X+2,Y-8,28,2);for(let i=0;i<8;i++){R(c,'#D8E8F0',X+4+(i%4)*7,Y-4+Math.floor(i/4)*8,5,6);R(c,'#F2C230',X+5+(i%4)*7,Y-3+Math.floor(i/4)*8,3,1)}R(c,'#3A78C8',X+13,Y+10,6,3);return}
 return de0(c,o,t)}}
{const ae0=ACAO_OBJ.eqgalpao,re0=ROTULO_OBJ.eqgalpao;ACAO_OBJ.eqgalpao=o=>{if(o.e==='mesaherbario')return abrirHerbario();if(o.e==='insetario')return abrirInsetario();return ae0(o)};ROTULO_OBJ.eqgalpao=o=>o.e==='mesaherbario'?'Mesa de herbário (prensa e livro)':o.e==='insetario'?'Insetário':re0(o)}
// quem já tinha herbário/insetário na casa: continua valendo (G.tem não muda). Textos antigos que mandam ao escritório:
{const ah0=abrirHerbario;abrirHerbario=function(){ah0();const sh=document.getElementById('sheet');if(!sh.hidden)sh.querySelectorAll('p').forEach(p=>{p.innerHTML=p.innerHTML.replace(/\(escritório\)/g,'(galpão)')})}}

/* ===== cogumelos: colher com a mão e guardar no cesto do galpão ===== */
Object.assign(FUNGOS.orelhagelatina,{com:1,venda:9});Object.assign(FUNGOS.favo,{com:1,venda:8});Object.assign(FUNGOS.leque,{com:1,venda:6});
for(const k in FUNGOS){const F=FUNGOS[k];if(!F.forma)continue;F.pesq=F.pesq||12;BOLSA['cg_'+k]={n:F.n,pilha:10,c:0,venda:F.com?F.venda:0,t:F.com?`Cogumelo comestível colhido na mata. Guarde no cesto do galpão, cozinhe ou venda (R$ ${F.venda}).`:'Cogumelo não comestível, colhido para estudo. Guarde no cesto do galpão: a universidade paga pelas amostras.',fungo:k}}
{const g0=garantirExtra;garantirExtra=function(){g0();G.fungos=G.fungos||{};G.fungosCol=G.fungosCol||{};G.fungosPesq=G.fungosPesq||0}}
const chaveFungo=o=>`${scene.nome}:${o.x},${o.y}:${o.f}`;
// os cogumelos colhidos hoje somem (objsDinamicos é const: filtra-se cada gerador de OBJ_DIN)
OBJ_DIN.forEach((f,i)=>{OBJ_DIN[i]=()=>{const r=f();return G&&G.fungosCol&&scene&&r.some(o=>o.k==='fungo')?r.filter(o=>o.k!=='fungo'||G.fungosCol[chaveFungo(o)]!==G.dia):r}});
ACAO_OBJ.fungo=o=>{const F=FUNGOS[o.f];SHEETFN.fichaFg=()=>{fecharSheet();fichaFungo(o.f)};SHEETFN.colherFg=()=>{fecharSheet();colherFungo(o)};
 sheet(F.n,`<p class="sm dim"><i>${F.ci}</i></p><p>${F.t}</p><p class="sm">${F.com?'<span class="tag g">comestível</span> Pode ir para a cozinha ou para a caixa de vendas.':'<span class="tag">não comestível</span> Serve para estudo: a universidade paga pelas amostras guardadas no cesto do galpão.'} Colher gasta 2 de energia. Com a tesoura de campo você tira um espécime para o herbário em vez de colher.</p>`,[{t:'Colher',cls:'y',f:()=>SHEETFN.colherFg()},{t:'Ver a ficha',f:()=>SHEETFN.fichaFg()}])};
ROTULO_OBJ.fungo=o=>`${FUNGOS[o.f].n}: colher ou ver a ficha`;
function colherFungo(o){const F=FUNGOS[o.f],k='cg_'+o.f;if(!cansa(2))return;if(!guardarItem(k,1))return toast('Mochila cheia.');G.fungosCol[chaveFungo(o)]=G.dia;usar('cesto');sfx('coleta');ganhaXP(2);burst(o.x*TS+8,o.y*TS+8,6,[F.cor,'#F4EFE0'],{up:20});toast(`${F.n} colhido. Guarde no cesto de fungos do galpão.`,3000);aprendeu&&aprendeu('cogumelos')}
// cesto no galpão
DESENHO_OBJ.cestofungos=(c,o,t)=>{const X=o.x*TS,Y=o.y*TS;R(c,'#A87A3A',X+1,Y+4,14,10);R(c,'#C89A5A',X+1,Y+4,14,2);for(let i=0;i<3;i++)R(c,'#8A6A3A',X+3+i*4,Y+7,1,6);const n=Object.values((G&&G.fungos)||{}).reduce((a,b)=>a+b,0);if(n>0){blob(c,X+6,Y+3,3,3,'#8A4A3A');blob(c,X+10,Y+2,3,3,'#F2C230');if(n>5)blob(c,X+8,Y,3,3,'#E8842A')}};
ROTULO_OBJ.cestofungos=()=>'Cesto de fungos';ACAO_OBJ.cestofungos=()=>abrirCestoFungos();
function abrirCestoFungos(){const na=Object.keys(G.bolsa).filter(k=>k.startsWith('cg_')&&G.bolsa[k]>0),tem0=Object.entries(G.fungos).filter(([k,n])=>n>0);
 SHEETFN.guardarFg=()=>{for(const k of na){G.fungos[k]=(G.fungos[k]||0)+G.bolsa[k];G.bolsa[k]=0}sfx('pop');abrirCestoFungos()};
 SHEETFN.caixaFg=ds=>{const k=ds.k,n=G.fungos[k]||0;if(!n)return;G.bolsa[k]=(G.bolsa[k]||0)+n;G.fungos[k]=0;porNaCaixa(k,n);abrirCestoFungos()};
 SHEETFN.pesqFg=()=>{let n=0;for(const [k,q] of tem0){if(FUNGOS[k.slice(3)].com)continue;n+=q;G.fungos[k]=0}if(!n)return;G.fungosPesq+=n;G.din+=n*12;G.stats.receita+=n*12;ganhaXP(n*3);if(G.fungosPesq%5<n)mudaRep(1,'amostras de fungos para a universidade');sfx('venda');log(`A universidade levou ${n} amostra(s) de fungos por ${brl(n*12)}.`,'good');abrirCestoFungos()};
 SHEETFN.pegarFg=ds=>{const k=ds.k,n=G.fungos[k]||0;if(!n)return;const cabe=Math.min(n,10);if(!guardarItem(k,cabe))return toast('Mochila cheia.');G.fungos[k]-=cabe;abrirCestoFungos()};
 const npesq=tem0.filter(([k])=>!FUNGOS[k.slice(3)].com).reduce((a,[,q])=>a+q,0);
 sheet('Cesto de fungos',`<p class="sm">Cogumelos colhidos na mata ficam aqui. Os <b>comestíveis</b> (orelha-de-pau gelatinosa, cogumelo-favo, cogumelo-leque) vão para a cozinha ou para a caixa de vendas; os outros são <b>amostras para pesquisa</b>: a universidade paga R$ 12 por cada uma. Nunca coma cogumelo que você não conhece.</p>
 ${na.length?`<div class="row"><button class="y" data-fn="guardarFg">Guardar os ${na.reduce((a,k)=>a+G.bolsa[k],0)} da mochila</button></div>`:''}
 <h3>No cesto</h3>${tem0.length?`<div class="grid">${tem0.map(([k,n])=>{const F=FUNGOS[k.slice(3)];return `<div class="card"><b>${bico(k)} ${F.n} ×${n}</b><span class="sm dim"><i>${F.ci}</i> · ${F.com?'comestível':'para pesquisa'}</span><div class="row">${F.com?`<button data-fn="caixaFg" data-k="${k}">Pôr na caixa de vendas (R$ ${F.venda} cada)</button>`:''}<button data-fn="pegarFg" data-k="${k}">Levar na mochila</button></div></div>`}).join('')}</div>`:'<p class="dim sm">Vazio. Na mata, aperte A num cogumelo e escolha "Colher".</p>'}
 ${npesq?`<div class="row"><button class="y" data-fn="pesqFg">Entregar ${npesq} amostra(s) para a universidade · ${brl(npesq*12)}</button></div>`:''}`);paintIcons(document.getElementById('sheet'))}
// ícone e receita
Object.assign(BOLSA_ICO,{});
{const pb0=pintaBolsa;pintaBolsa=function(cn){const k=cn.dataset.bi;if(k.startsWith('cg_')){const c=cn.getContext('2d'),F=FUNGOS[k.slice(3)];R(c,'#F4EFE0',6,7,2,6);R(c,F?F.cor:'#C88A40',3,4,8,4);R(c,tom(F?F.cor:'#C88A40',1.3),4,4,2,1);return}return pb0(cn)}}
BOLSA.c_cogumelos={n:'Cogumelos na manteiga',pilha:5,c:0,venda:18,t:'Cogumelos comestíveis refogados. +30 de energia.',en:30,atr:{fome:28,alegria:6},coz:'cogumelos'};
COZ.cogumelos={n:'Cogumelos na manteiga',eq:'lenha',sk:2,ing:{'fungo:2':1,manteiga:1,cebola:1},en:30,atr:{fome:28,alegria:6},t:'Orelha-de-pau gelatinosa, cogumelo-favo ou leque refogados na manteiga com alho. Só os comestíveis, identificados com certeza.',lvl:2};
const cgComestiveis=()=>Object.keys(G.bolsa).filter(k=>k.startsWith('cg_')&&FUNGOS[k.slice(3)]&&FUNGOS[k.slice(3)].com&&G.bolsa[k]>0);
{const t0=ingTem,n0=ingNome,g0=ingGasta,c0=ingNecessario;ingTem=function(k){if(k.startsWith('fungo:'))return cgComestiveis().reduce((a,x)=>a+G.bolsa[x],0);return t0(k)};ingNome=function(k){if(k.startsWith('fungo:'))return `${k.split(':')[1]} cogumelos comestíveis`;return n0(k)};
 ingGasta=function(k,n){if(k.startsWith('fungo:')){let q=+k.split(':')[1]*n;for(const x of cgComestiveis())while(q>0&&G.bolsa[x]>0){G.bolsa[x]--;q--}return}return g0(k,n)};ingNecessario=function(k,n){if(k.startsWith('fungo:'))return +k.split(':')[1]*n;return c0(k,n)}}
SABER.cogumelos={cat:'bicho',t:'Cogumelos: colher, comer e estudar',pags:[`<p>Os cogumelos são o "fruto" de um fungo que vive escondido na madeira ou no chão. Na mata, eles decompõem folhas e troncos e devolvem nutrientes ao solo; muitos vivem em parceria com as raízes das árvores (micorrizas) e ajudam as mudas a pegar água e fósforo.</p><p class="sm"><b>Comer:</b> no jogo só três são comestíveis (orelha-de-pau gelatinosa, cogumelo-favo e cogumelo-leque). Na vida real, <b>nunca coma cogumelo silvestre sem um especialista identificar</b>: espécies parecidas podem ser mortais.</p><p class="sm"><b>Estudar:</b> os outros vão para o cesto do galpão como amostras; a universidade paga por elas, porque os fungos do Brasil ainda são pouco conhecidos: calcula-se que menos de 10% das espécies tenham nome.</p>`]};
