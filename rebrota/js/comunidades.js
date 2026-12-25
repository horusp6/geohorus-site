"use strict";
/* ---------- 1.12: comunidades tradicionais e viveiros comunitários ----------
   Uma comunidade em cada bioma (Mata Atlântica, Cerrado, Caatinga, Amazônia, Pantanal e Pampa). O viveiro comunitário é DA
   COMUNIDADE: o jogador ajuda a montar e a melhorar, leva os pedidos da semana e, com a confiança, recebe sementes das espécies
   raras que ela guarda (especies3.js). Quem vende mudas dessas espécies reparte 10% com a comunidade (ideia da Lei 13.123/2015:
   consentimento e repartição de benefícios). Nomes de pessoas e lugares são inventados. Estado: G.com[k]. */
const COMUN={
 caicara:{n:'Comunidade caiçara da Enseada',bioma:'Mata Atlântica',cena:'restinga',lider:'Dona Arlete',papel:'pescadora e artesã',look:{pele:2,cabelo:2,corcab:3,camisa:4,baixo:2,chapeu:2},rara:['cambuca','manguevermelho'],
  t:'Famílias de pescadores do litoral que vivem da pesca artesanal, da roça de mandioca com pousio e do artesanato. Conhecem a maré, o mangue e as frutas antigas dos quintais.',
  melh:[['sombra','Cobertura de palha e bancadas de bambu',2500],['agua','Cisterna de placas',3000],['sementes','Casa de sementes',4000]]},
 quilombola:{n:'Quilombo do Buritizal',bioma:'Cerrado',cena:'cerrado2',lider:'Seu Benedito',papel:'raizeiro e mestre de roça',look:{pele:5,cabelo:0,corcab:0,camisa:1,baixo:1,chapeu:1},rara:['mamacadela','sucupirabranca'],
  t:'Comunidade quilombola que guarda há gerações as roças de toco, as sementes crioulas e o saber das plantas de remédio do Cerrado.',
  melh:[['sombra','Telhado de buriti e canteiros elevados',2500],['agua','Poço e irrigação por gotejo',3000],['sementes','Casa de sementes crioulas',4000]]},
 fundopasto:{n:'Fundo de pasto Lagoa do Boi',bioma:'Caatinga',cena:'caatinga2',lider:'Dona Zefa',papel:'criadora de cabras',look:{pele:3,cabelo:3,corcab:0,camisa:5,baixo:2,chapeu:3},rara:['licuri','oiticica'],
  t:'Famílias que criam cabras e ovelhas soltas na Caatinga de uso comum, o fundo de pasto. Guardam água de chuva e conhecem cada planta que alimenta o rebanho na seca.',
  melh:[['sombra','Latada de caibros com sombrite',2500],['agua','Cisterna-calçadão',3000],['sementes','Banco de sementes da Caatinga',4000]]},
 ribeirinha:{n:'Comunidade ribeirinha do Paraná-mirim',bioma:'Amazônia',cena:'amazonia2',lider:'Seu Raimundo',papel:'manejador de açaizal',look:{pele:3,cabelo:1,corcab:0,camisa:3,baixo:1,chapeu:0},rara:['paurosa','bacuri'],
  t:'Famílias que vivem na beira do rio, manejam açaizais e roças de várzea e trocam sementes com a aldeia vizinha do Alto Igarapé. O viveiro é tocado pelas duas comunidades juntas.',
  melh:[['sombra','Casa de palha sobre palafitas',2500],['agua','Bomba solar do rio',3000],['sementes','Casa de sementes da várzea',4000]]},
 pantaneira:{n:'Comunidade pantaneira do Corixo Fundo',bioma:'Pantanal',cena:'pantanal2',lider:'Dona Benedita',papel:'pescadora e isqueira',look:{pele:4,cabelo:2,corcab:0,camisa:2,baixo:2,chapeu:2},rara:['taruma','pateiro'],
  t:'Ribeirinhos do Pantanal que vivem da pesca, das iscas vivas e do turismo de pesca. Acompanham a cheia e a vazante como ninguém.',
  melh:[['sombra','Barracão de acuri com sombrite',2500],['agua','Caixa d\'água no aterro',3000],['sementes','Casa de sementes da cheia',4000]]},
 pampa:{n:'Pecuária familiar do Capão Redondo',bioma:'Pampa',cena:'pampa3',lider:'Seu Ataíde',papel:'pecuarista familiar',look:{pele:1,cabelo:1,corcab:2,camisa:0,baixo:1,chapeu:1},rara:['guabiju','coronilha'],
  t:'Pequenos criadores que mantêm o gado no campo nativo, sem trocar o campo por lavoura. Cuidam dos capões de mato e das sangas.',
  melh:[['sombra','Galpão de madeira com sombrite',2500],['agua','Açude com cerca e bebedouro',3000],['sementes','Casa de sementes do Pampa',4000]]}};
const COM_ORD=Object.keys(COMUN);
const COM_REQ={nv:6,rep:30,leg:10,c:6000,mudas:60,dias:5};
{const g0=garantirExtra;garantirExtra=function(){g0();if(!G)return;G.com=G.com||{};for(const k of COM_ORD)G.com[k]=G.com[k]||{fase:0,conf:0,melh:{},fundo:0,premios:{}}}}
// pedidos da semana: mudas de uma espécie do bioma da comunidade
const comPool=k=>Object.keys(SP).filter(s=>!SP[s].com&&(SP[s].bioma||'').includes(COMUN[k].bioma));
function comPedido(k){const C=G.com[k],pool=comPool(k);if(!pool.length)return;const r=mulberry(G.dia*31+k.length*7);const sp=pool[Math.floor(r()*pool.length)];C.pedido={sp,n:20+5*Math.min(6,C.conf),ate:G.dia+14}}
{const nd0=novoDiaExtra;novoDiaExtra=function(msgs){nd0(msgs);if(!G||!G.com)return;for(const k of COM_ORD){const C=G.com[k],M=COMUN[k];
  if(C.fase===2&&C.fim<=G.dia){C.fase=3;mudaRep(4,'viveiro comunitário com '+M.n);if(typeof ganhaLegado==='function')ganhaLegado(10,'viveiro comunitário com '+M.n);comPremio(k,msgs);comPedido(k);msgs.push(`${M.n}: o viveiro comunitário está pronto! ${M.lider} mandou um presente.`);G.est.comunidades=(G.est.comunidades||0)+1}
  if(C.fase===3){if(!C.pedido||C.pedido.ate<G.dia||C.pedido.ok&&G.dia%7===0)comPedido(k);
   if(C.fundo>=1000){C.fundo-=1000;C.obrasFundo=(C.obrasFundo||0)+1;if(typeof ganhaLegado==='function')ganhaLegado(3,'repartição de benefícios');msgs.push(`${M.n} usou R$ 1.000 do fundo da repartição: ${pick(['consertou o barco coletivo','comprou sementes e ferramentas','reformou a escolinha','fez uma festa da colheita','pagou o transporte dos jovens para a escola técnica'])}.`)}}}}}
// presentes por confiança (sementes raras são limitadas: chegam em lotes, nunca sem fim)
function comPremio(k,msgs){const C=G.com[k],M=COMUN[k],extra=Object.keys(C.melh).length*10;const sem=(sp,n)=>{addLote({sp,fase:'sementes',qtd:n,viab:.85,matrizes:4});(msgs?msgs.push.bind(msgs):toast)(`${M.lider} deu ${n} sementes de ${SP[sp].nome.toLowerCase()}! (lote no galpão)`)};
 if(C.fase===3&&!C.premios.p1){C.premios.p1=1;sem(M.rara[0],20+extra)}
 if(C.conf>=2&&!C.premios.p2){C.premios.p2=1;sem(M.rara[1],20+extra)}
 if(C.conf>=4&&!C.premios.p4){C.premios.p4=1;mudaRep(2,'confiança de '+M.n);toast(`${M.n} agora troca sementes com você a cada 14 dias.`,4500)}
 if(C.conf>=6&&!C.premios.p6){C.premios.p6=1;mudaRep(3,'parceiro de '+M.n);if(typeof ganhaLegado==='function')ganhaLegado(8,'parceiro de '+M.n);toast(`Título: "Parceiro de ${M.n}". As mudas das raras dessa comunidade valem 10% mais.`,5000)}}
// repartição: 10% da venda de mudas das espécies raras vão para o fundo da comunidade que as guarda
{const r0=receber;receber=function(v,n,sp){const com=sp&&SP[sp]&&SP[sp].com;if(!com||!G.com||!G.com[com])return r0(v,n,sp);const C=G.com[com];if(C.premios&&C.premios.p6)v*=1.1;const parte=Math.round(v*.1*100)/100;r0(v-parte,n,sp);C.fundo=(C.fundo||0)+parte;C.fundoTotal=(C.fundoTotal||0)+parte;
 if(typeof extAdd==='function'){const t0=DIN_TAG;DIN_TAG=[null,'Repartição com comunidades'];extAdd('sai',parte);DIN_TAG=t0}}}
// posição do viveiro comunitário e da liderança em cada cena (procura um espaço livre, sempre o mesmo)
const COM_POS={};
function comPos(k){if(COM_POS[k])return COM_POS[k];const M=COMUN[k],sc=SCN[M.cena];if(!sc)return null;const r=mulberry(k.length*911+77),ok='gmnlpPsuhfcekvjSZad';
 for(let tr=0;tr<3000;tr++){const x=3+Math.floor(r()*(sc.W-10)),y=3+Math.floor(r()*(sc.H-8));let bom=true;for(let j=y-1;j<y+4&&bom;j++)for(let i=x-1;i<x+5&&bom;i++){const id=j*sc.W+i;if(!ok.includes(sc.t[id])||sc.solid[id])bom=false}
  if(bom&&!sc.objs.some(o=>x-1<o.x+(o.w||1)&&x+5>o.x&&y-1<o.y+(o.h||1)&&y+4>o.y))return COM_POS[k]=[x,y]}return COM_POS[k]=[4,4]}
OBJ_DIN.push(()=>{if(!scene||!G||!G.com)return[];const k=COM_ORD.find(k=>COMUN[k].cena===scene.nome);if(!k||G.nivel<COM_REQ.nv-2)return[];const p=comPos(k);if(!p)return[];
 return [{k:'comviv',c:k,x:p[0],y:p[1],w:4,h:2,act:1,solid:false},{k:'comlid',c:k,x:p[0]+4.2,y:p[1]+1.4,w:1,h:1,act:1,solid:false}]});
DESENHO_OBJ.comviv=(c,o,t)=>{const C=G.com[o.c],X=o.x*TS,Y=o.y*TS,W=o.w*TS,Hh=o.h*TS;R(c,'rgba(0,0,0,.15)',X,Y+Hh-2,W,3);
 if(C.fase<2){R(c,'#8A6A3A',X+W/2-1,Y+4,2,Hh-4);R(c,'#C8884A',X+W/2-10,Y-4,20,10);R(c,'#FFF4D6',X+W/2-8,Y-2,16,1);R(c,'#FFF4D6',X+W/2-8,Y+1,11,1);for(let i=0;i<6;i++)R(c,'#7AAE4A',X+4+i*10,Y+Hh-6+(i%2),2,4);return}
 if(C.fase===2){if(typeof DESENHO_OBJ.obraand==='function')DESENHO_OBJ.obraand(c,{x:o.x+1,y:o.y},t);R(c,'#C8A86A',X+4,Y+Hh-8,W-8,4);return}
 const m=C.melh;// canteiros com mudinhas
 for(let j=0;j<2;j++){R(c,m.sombra?'#8A5A2A':'#6A4A2A',X+3,Y+6+j*12,W-6,7);for(let i=X+5;i<X+W-5;i+=3)R(c,['#3E9A3A','#5AAE44','#2E7A2A'][H(i,j)%3],i,Y+4+j*12+(H(i,j)%2),2,4)}
 // cobertura: palha (sem melhoria) ou a do jeito da comunidade
 for(const x of [X+1,X+W-3])R(c,'#5A3414',x,Y-8,2,Hh+6);if(m.sombra){R(c,'rgba(30,60,30,.55)',X,Y-10,W,4);R(c,'#5A3414',X,Y-10,W,1)}else{R(c,'#C8A040',X-2,Y-12,W+4,5);for(let i=0;i<W+4;i+=3)R(c,'#A88030',X-2+i,Y-8,2,2)}
 if(m.agua){R(c,'#B8B8B0',X+W+2,Y+4,10,12);R(c,'#8A8A80',X+W+2,Y+4,10,2);R(c,'#5A9AD8',X+W+4,Y+6,6,1)}
 if(m.sementes){R(c,'#C88A5A',X-14,Y+2,12,14);R(c,'#8A3A1A',X-16,Y-1,16,4);R(c,'#4A2A1A',X-10,Y+9,4,7)}};
ROTULO_OBJ.comviv=o=>{const C=G.com[o.c],M=COMUN[o.c];return C.fase<2?`Viveiro comunitário (projeto) · ${M.n}`:C.fase===2?`Viveiro comunitário em obra (pronto no dia ${C.fim})`:`Viveiro comunitário · ${M.n}`};
DESENHO_OBJ.comlid=(c,o,t)=>{const M=COMUN[o.c],C=G.com[o.c];desenhaTrabalhador(c,{x:o.x,y:o.y,look:M.look,ferr:'none',dir:'down'},t);
 const tem=C.fase===0||(C.fase===3&&C.pedido&&!C.pedido.ok);if(tem){const x=Math.round(o.x*TS),y=Math.round(o.y*TS)-40+Math.round(Math.sin(t*5)*1.5);R(c,'#2A1A0C',x-3,y-1,7,10);R(c,'#F2C230',x-2,y,5,8);R(c,'#2A1A0C',x-1,y+1,3,4);R(c,'#2A1A0C',x-1,y+6,3,1)}};
ROTULO_OBJ.comlid=o=>`${COMUN[o.c].lider}, ${COMUN[o.c].papel}`;
ACAO_OBJ.comlid=o=>abrirComunidade(o.c);ACAO_OBJ.comviv=o=>abrirComunidade(o.c);
function mudasDaEsp(sp){return G.lotes.filter(l=>l.sp===sp&&l.fase==='pronta'&&l.local!=='caixa').reduce((a,l)=>a+l.qtd,0)}
function tiraMudas(sp,n){for(const l of G.lotes.filter(l=>l.sp===sp&&l.fase==='pronta'&&l.local!=='caixa')){if(n<=0)break;const u=Math.min(n,l.qtd);l.qtd-=u;n-=u;if(l.qtd<=0)remover(l)}}
function abrirComunidade(k){const M=COMUN[k],C=G.com[k],R0=COM_REQ;aprendeu('comunidades');
 const pode=G.nivel>=R0.nv&&G.rep>=R0.rep&&(G.legado||0)>=R0.leg;
 SHEETFN.comPropor=()=>{if(!pode||C.fase>0&&C.fase!==1)return;if(G.din<R0.c)return toast('Dinheiro insuficiente.');if(typeof mudasProntas==='function'&&mudasProntas()<R0.mudas)return toast(`Precisa de ${R0.mudas} mudas prontas no viveiro.`);
  comTag([null,'Comunidades'],()=>gastar(R0.c));if(typeof usaMudas==='function')usaMudas(R0.mudas);C.fase=2;C.fim=G.dia+R0.dias;sfx('compra');log(`Viveiro comunitário com ${M.n}: obra começou.`,'good');abrirComunidade(k)};
 SHEETFN.comEntregar=()=>{const P=C.pedido;if(!P||P.ok||mudasDaEsp(P.sp)<P.n)return;tiraMudas(P.sp,P.n);P.ok=1;C.conf++;mudaRep(1,'pedido de '+M.n);if(typeof ganhaLegado==='function')ganhaLegado(2,'mudas para '+M.n);ganhaXP(30);sfx('nivel');comPremio(k);G.est.comPedidos=(G.est.comPedidos||0)+1;abrirComunidade(k)};
 SHEETFN.comMelh=ds=>{const m=M.melh.find(x=>x[0]===ds.m);if(!m||C.melh[m[0]]||G.din<m[2])return;comTag([null,'Comunidades'],()=>gastar(m[2]));C.melh[m[0]]=1;mudaRep(1,'melhoria no viveiro comunitário');if(typeof ganhaLegado==='function')ganhaLegado(3,m[1].toLowerCase());sfx('compra');abrirComunidade(k)};
 SHEETFN.comTroca=()=>{if(C.conf<4||G.dia-(C.troca||-99)<14)return;const sp=M.rara[(C.trocas||0)%2];if(mudasProntas()<30)return toast('Leve 30 mudas prontas para a troca.');usaMudas(30);C.troca=G.dia;C.trocas=(C.trocas||0)+1;addLote({sp,fase:'sementes',qtd:20,viab:.85,matrizes:4});sfx('coleta');toast(`Troca feita: 30 mudas por 20 sementes de ${SP[sp].nome.toLowerCase()}.`,4000);abrirComunidade(k)};
 let h=`<p class="sm"><b>${M.lider}</b>, ${M.papel}. ${M.t}</p>`;
 if(C.fase<2){C.fase=Math.max(C.fase,1);h+=`<p>"${pick(['A gente cuida dessa terra faz muito tempo. Se é para fazer viveiro aqui, a gente decide junto.','Muda boa a gente tem, o que falta é estrutura. O viveiro fica sendo da comunidade, combinado?','Semente rara a gente não vende para qualquer um. Primeiro a gente se conhece.'])}"</p>
  <div class="card"><b>Propor um viveiro comunitário</b><span class="sm">O viveiro é da comunidade: você entra com ${brl(R0.c)} e ${R0.mudas} mudas prontas para começar, e a comunidade decide como usar. Com a confiança, ela divide as sementes das espécies raras que guarda: ${M.rara.map(s=>SP[s].nome).join(' e ')}.</span>
  ${pode?`<button class="y" data-fn="comPropor" ${G.din<R0.c?'disabled':''}>Combinar e pagar · ${brl(R0.c)} + ${R0.mudas} mudas</button>`:`<span class="tag">Precisa de nível ${R0.nv}, reputação ${R0.rep} e legado ${R0.leg} (você: nível ${G.nivel}, reputação ${G.rep}, legado ${G.legado||0})</span>`}</div>`}
 else if(C.fase===2)h+=`<p class="aviso">O mutirão está montando o viveiro. Fica pronto no dia ${C.fim}.</p>`;
 else{const P=C.pedido,tem=P?mudasDaEsp(P.sp):0;
  h+=`<div class="grid"><div class="card"><span class="sm dim">Confiança</span><b class="px">${'★'.repeat(Math.min(6,C.conf))}${'☆'.repeat(Math.max(0,6-C.conf))}</b><span class="sm">${C.conf>=6?'parceiros de verdade':C.conf>=4?'trocam sementes com você':'pedidos entregues: '+C.conf}</span></div><div class="card"><span class="sm dim">Fundo da repartição</span><b class="px">${brl(C.fundo||0)}</b><span class="sm">10% das vendas das raras desta comunidade</span></div></div>`;
  if(P)h+=`<div class="card"><b>Pedido da semana</b><span class="sm">${P.ok?'Entregue! Novo pedido na próxima semana.':`${P.n} mudas de ${SP[P.sp].nome.toLowerCase()} para plantar na beira do rio e nos quintais (até o dia ${P.ate}). Você tem ${tem}.`}</span>${P.ok?'':`<button class="y" data-fn="comEntregar" ${tem<P.n?'disabled':''}>Entregar ${P.n} mudas</button>`}</div>`;
  h+=`<h3>Melhorias no viveiro comunitário</h3><p class="sm dim">Do jeito da comunidade. Cada melhoria aumenta os lotes de sementes que ela divide com você (+10 sementes).</p><div class="grid">${M.melh.map(([id,n,c])=>`<div class="card"><b>${n}</b>${C.melh[id]?'<span class="tag g">Feita</span>':`<button data-fn="comMelh" data-m="${id}" ${G.din<c?'disabled':''}>${brl(c)}</button>`}</div>`).join('')}</div>`;
  if(C.conf>=4){const falta=14-(G.dia-(C.troca||-99));h+=`<div class="card"><b>Troca de sementes</b><span class="sm">30 mudas prontas suas por 20 sementes de ${SP[M.rara[(C.trocas||0)%2]].nome.toLowerCase()}.</span>${falta>0?`<span class="tag">De novo em ${falta} dia(s)</span>`:'<button data-fn="comTroca">Trocar</button>'}</div>`}
  h+=`<p class="sm dim">Próximos presentes: ${!C.premios.p2?`sementes de ${SP[M.rara[1]].nome.toLowerCase()} com 2 pedidos`:!C.premios.p4?'troca de sementes com 4 pedidos':!C.premios.p6?'título de parceiro com 6 pedidos':'todos recebidos'}.</p>`}
 h+=`<p class="sm dim">Combinado com a comunidade, no espírito da Lei 13.123/2015: consentimento antes de usar o que ela guarda e repartição dos benefícios. </p><div class="row"><button data-info="saber:comunidades">Saiba mais</button></div><p class="sm dim" hidden></p>`;
 sheet(M.n,h)}
SABER.comunidades={cat:'uc',t:'Comunidades tradicionais',pags:[
 `<p><b>Povos e comunidades tradicionais</b> são grupos que se reconhecem como diferentes, têm forma própria de organização e usam o território e os recursos naturais para manter a cultura, a vida social e a economia (Decreto 6.040/2007).</p><p>Caiçaras, quilombolas, comunidades de fundo de pasto, ribeirinhos, povos indígenas, pantaneiros e muitos outros guardam sementes, roças e saberes que ajudam a conservar os biomas.</p>`,
 `<p>A <b>Lei 13.123/2015</b> (Lei da Biodiversidade) trata do acesso ao patrimônio genético e ao <b>conhecimento tradicional associado</b>. Ela pede <b>consentimento prévio informado</b> da comunidade e <b>repartição de benefícios</b> quando o uso gera ganho econômico.</p><p>No jogo, o viveiro comunitário é da comunidade, as sementes raras chegam pela confiança e 10% das vendas dessas mudas vão para um fundo que a própria comunidade usa.</p>`,
 `<p><b>Viveiros comunitários</b> existem em muitas regiões do Brasil: produzem mudas para restaurar matas ciliares, quintais e roças, geram renda e mantêm vivas espécies que quase ninguém mais planta.</p><p>Respeito é a base: quem chega de fora escuta, combina junto e não decide pela comunidade.</p>`]};
