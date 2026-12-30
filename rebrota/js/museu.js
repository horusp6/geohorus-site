"use strict";
/* ---------- pazinha, escavação e museu da vila (1.16.0) ----------
   Pedido do Paulo (27/12/2026): uma pazinha, ganha de um personagem, para cavar e achar coisas arqueológicas brasileiras.
   Como é na vida: sítio arqueológico é protegido (Lei 3.924/1961) e fóssil é bem da União (Decreto-Lei 4.146/1942). Por isso só se cava
   onde a Jurema, arqueóloga do museu, marcou com bandeirinha e tem autorização; nada vai para a mochila nem se vende. A peça é limpa com o
   pincel, anotada, e na manhã seguinte está na vitrine. Urnas e sepultamentos ficam de fora do jogo de propósito.
   Estado: G.museu={paz:dia que ganhou, fila:[ids], ach:{id:dia}}; G.col.cav={cena:[pontos cavados hoje]}. */

const SALA={pedra:'Pedra e osso',barro:'Barro e roça',amaz:'Amazônia antiga',vila:'Coisas da vila velha',fossil:'Bichos e plantas de pedra'};
const ACH16={// id:[nome, sala, peça, lugares, texto]
 ponta:['Ponta de flecha','pedra','r1c1',['caatinga','cerrado','pampa'],'Lascada com paciência, batida por batida. Quem fez sabia exatamente onde a pedra ia quebrar.'],
 lesma:['Lesma de pedra','pedra','r1c2',['cerrado','cerrado2','caatinga','pedrapintada'],'Os arqueólogos chamam assim por causa do formato. Servia para raspar couro e madeira.'],
 percutor:['Batedor','pedra','r1c3',['cerrado','lagoa','caatinga'],'Seixo com as pontas gastas de tanto bater em outra pedra. Ferramenta de fazer ferramenta.'],
 machado:['Machado polido','pedra','r1c4',['mata','mata2','riacho','cerrado3'],'Esfregado em pedra molhada até ficar liso. Ia amarrado num cabo de madeira.'],
 covinhas:['Quebra-coco','pedra','r1c5',['restinga','mata2','riacho'],'As covinhas seguravam o coquinho na hora de quebrar.'],
 pingente:['Pingente de concha','pedra','r1c6',['praia','restinga'],'Alguém furou esta concha para usar no pescoço. Vaidade é coisa antiga.'],
 osso:['Ponta de osso','pedra','r1c7',['restinga','praia','lagoa'],'Osso afinado para pescar ou costurar couro.'],
 pesorede:['Peso de rede','pedra','r1c8',['praia','restinga','riacho'],'Pedra com cintura, para amarrar na rede e levar a rede ao fundo.'],
 tupi:['Caco pintado','barro','r2c1',['praia','restinga','mata'],'Linhas vermelhas e pretas sobre branco: pintura da cerâmica Tupiguarani.'],
 aratu:['Caco Aratu','barro','r2c2',['mata','mata2','riacho'],'Cerâmica lisa e bem alisada. Em Alagoas, foi achada na Serra da Barriga e em Limoeiro de Anadia.'],
 cachimbo:['Cachimbo de barro','barro','r2c3',['mata','caatinga','lagoa'],'Pequeno, feito à mão. Aparece em muitos sítios do Nordeste.'],
 fuso:['Roda de fuso','barro','r2c4',['mata2','cerrado3','riacho'],'Girava como pião para torcer o algodão em fio. Com o fio, rede de dormir.'],
 tigela:['Tigela inteira','barro','r2c5',['riacho','mata','restinga'],'Quase nunca se acha uma inteira. Esta teve sorte de cair em terra fofa.'],
 bichobarro:['Bichinho de barro','barro','r2c6',['caatinga','mata2'],'Brinquedo, enfeite ou outra coisa? Ninguém sabe. Museu também guarda pergunta.'],
 pilao:['Mão de pilão de pedra','barro','r2c7',['cerrado2','caatinga','pampa2'],'Moía grão, raiz e tinta. Repare como a mão de quem usava deixou a pedra lisa.'],
 espiga:['Espiga queimada','barro','r2c8',['mata2','cerrado3','riacho'],'O fogo que queimou o milho foi o que o guardou: carvão não apodrece. Pelo carvão se descobre a idade do lugar.'],
 marajo:['Caco marajoara','amaz','r3c1',['amazonia','amazonia2'],'Desenhos em baixo-relevo, feitos na Ilha do Marajó por um povo de grandes artistas do barro.'],
 muira:['Muiraquitã','amaz','r3c2',['amazonia2','amazonia3'],'Sapinho de pedra verde do Baixo Amazonas. Até hoje é símbolo de sorte.'],
 vasobicho:['Vaso de bichos','amaz','r3c3',['amazonia','amazonia3'],'Cheio de figurinhas de animais em volta, no estilo da região de Santarém.'],
 carimbo:['Carimbo de barro','amaz','r3c4',['amazonia2'],'Molhado na tinta, imprimia desenhos na pele e no tecido.'],
 colar:['Contas de colar','amaz','r3c5',['amazonia','amazonia3'],'Cada conta foi furada à mão, uma por uma.'],
 terrapreta:['Terra preta','amaz','r3c8',['amazonia','amazonia2','amazonia3'],'Terra escura e muito fértil, feita por gente: séculos de cinza, carvão e restos de comida. A roça ainda agradece.'],
 moeda:['Moeda antiga','vila','r4c1',['mata','restinga','pampa'],'De cobre, já verde. Caiu de um bolso há muito, muito tempo.'],
 gres:['Garrafa de grés','vila','r4c2',['praia','restinga','mata2'],'Garrafa de barro duro que vinha de navio. Dava para usar de novo por anos.'],
 louca:['Louça azul','vila','r4c3',['praia','mata','pampa2'],'Caco de prato fino. Dá para imaginar a bronca quando quebrou.'],
 cravo:['Cravo de ferreiro','vila','r4c4',['mata2','mata','pampa'],'Prego quadrado, feito um por um na bigorna.'],
 contas:['Contas de vidro','vila','r4c5',['mata2','riacho','praia'],'Vieram de longe, trocadas de mão em mão.'],
 telha:['Telha de barro','vila','r4c6',['mata2','pampa3','restinga'],'Tem a marca dos dedos de quem fez. Coloque a mão em cima: é quase do mesmo tamanho.'],
 ferradura:['Ferradura','vila','r4c7',['pampa','pampa3','caatinga'],'Da tropa que levava carga antes de haver estrada.'],
 botao:['Botão de osso','vila','r4c8',['riacho','pampa2','mata'],'Quem perdeu deve ter procurado bastante.'],
 amonite:['Amonite','fossil','r5c1',['praia','restinga'],'Parente do polvo com concha em espiral. Em Sergipe há muitos, do tempo em que ali era fundo de mar.'],
 peixef:['Peixe de pedra','fossil','r5c2',['caatinga','lagoa'],'A Chapada do Araripe guarda peixes assim, com escama e tudo, de mais de cem milhões de anos.'],
 madeira:['Madeira petrificada','fossil','r5c3',['pampa','pampa2','cerrado'],'Era tronco. A água com minerais trocou a madeira por pedra, bem devagar, e deixou até os anéis.'],
 preguica:['Dente de preguiça-gigante','fossil','r5c4',['lagoa','caatinga'],'Ela pesava como um elefante e vivia no chão. No sertão de Alagoas já acharam muitos ossos dela.'],
 folhaf:['Folha de pedra','fossil','r5c5',['caatinga','cerrado2'],'Uma folha comum que caiu na lama certa, na hora certa.'],
 glipto:['Casca de gliptodonte','fossil','r5c6',['lagoa','pampa3'],'Pedacinho da couraça de um primo do tatu, do tamanho de um carro.'],
 pegada:['Pegada de dinossauro','fossil','r5c8',['pedrapintada','caatinga'],'Molde de uma pegada. Em Sousa, na Paraíba, dá para andar ao lado de trilhas inteiras.']};
const CAVA_CENAS=[...new Set(Object.values(ACH16).flatMap(a=>a[3]))];
CADERNO.museu={n:'Do museu',xp:18,txt:'Peças que você ajudou a achar. Elas moram no museu da vila.',itens:Object.entries(ACH16).map(([id,[n,s,rc,cen,t]])=>({id,n,ci:'',t:`${t} (Sala: ${SALA[s]}.)`,px:['achados',rc],dica:`a Jurema marcou bandeirinhas em ${lugaresTxt(cen)}.`})),
 pr:[[3,'R$ 100 de ajuda de custo',()=>{G.din+=100}],[8,'R$ 250 e +2 de reputação',()=>{G.din+=250;mudaRep(2,'peças para o museu')}],[16,'pincel fino: a limpeza fica bem mais rápida',()=>{G.tem.pincelfino=1}],[26,'R$ 600 e +4 de legado',()=>{G.din+=600;ganhaLeg(4,'museu da vila')}],[37,'a réplica do machado polido, enfeite para o viveiro, e +8 de legado',()=>{darEnfeite('replica');ganhaLeg(8,'museu completo')}]]};
ITEM.pincelfino={id:'pincelfino',n:'Pincel fino',c:0,nv:1,t:'Prêmio do museu: limpa as peças mais rápido.',cat:'ferr'};ITEM.pazinha={id:'pazinha',n:'Pazinha da Jurema',c:0,nv:1,t:'Para cavar com cuidado onde houver bandeirinha.',cat:'ferr'};
LOJA.deco.push(['replica','Réplica do machado polido',0,1,'Prêmio por completar o museu.',2]);ITEM.replica={id:'replica',n:'Réplica do machado polido',c:0,nv:1,t:'Prêmio do museu.',cat:'deco',unico:1};
{const dv0=drawDecoViv;drawDecoViv=function(c,id,X,Y){if(id!=='replica')return dv0(c,id,X,Y);const cx=X+8,gy=Y+15;R(c,'#6A6A62',cx-7,gy-5,14,5);R(c,'#9A9A90',cx-7,gy-6,14,2);R(c,'#3A4A40',cx-4,gy-17,8,11);R(c,'#6A8A74',cx-3,gy-16,6,9);R(c,'#A8C8B0',cx-2,gy-15,2,6)}}
{const g0=garantirExtra;garantirExtra=function(){g0();G.museu=G.museu||{paz:0,fila:[],ach:{}};if(G.museu.paz)G.tem.pazinha=1}}

/* ===== o prédio na vila ===== */
(()=>{const v=SCN.vila;for(const l of [v.base,v.extra,v.objs])if(l)for(let i=l.length-1;i>=0;i--){const o=l[i];if(o.k==='deco'&&o.x+o.w>39&&o.x<43&&o.y<7)l.splice(i,1)}
 const o={k:'museu16',x:39,y:3,w:4,h:3,act:1};if(v.base)v.base.push(o);v.objs.includes(o)||v.objs.push(o);for(let y=2;y<6;y++)for(let x=39;x<43;x++)if(v.t[y*v.W+x]!=='T')v.t[y*v.W+x]='g';if(v.recalc)v.recalc();v.labels=v.labels.filter(l=>l[0]!=='MUSEU');v.labels.push(['MUSEU',41,7.9])})();
DESENHO_OBJ.museu16=(c,o)=>{if(!pxfObj(c,'avulsos','museu',o.x*TS+o.w*8,(o.y+o.h)*TS)){R(c,'#F4EFE0',o.x*TS,o.y*TS,o.w*TS,o.h*TS);R(c,'#C8602A',o.x*TS-2,o.y*TS-20,o.w*TS+4,24)}if(G&&G.museu&&!G.museu.paz){const X=o.x*TS+o.w*8,Y=o.y*TS-36+Math.round(Math.sin(performance.now()/220)*1.5);R(c,'#5A3414',X-3,Y-1,7,12);R(c,'#F2C230',X-2,Y,5,10);R(c,'#5A3414',X,Y+1,1,5);R(c,'#5A3414',X,Y+7,1,2)}};
ROTULO_OBJ.museu16=()=>'Museu da vila: entrar';ACAO_OBJ.museu16=()=>{SCN.museu.recalc();entrarCena('museu',11.5,12.2);G.dir='up'};

/* ===== por dentro ===== */
SCN.museu=(()=>{const W=23,H=14,t=[];for(let y=0;y<H;y++)for(let x=0;x<W;x++){let c='F';if(y<2)c='H';if(x===0||x===W-1)c='K';if(y===H-1)c=(x===11||x===12)?'X':'K';t.push(c)}
 const sc={W,H,t,solid:new Uint8Array(W*H),objs:[],nome:'museu',labels:[]},pos={pedra:[2,3],barro:[13,3],amaz:[2,6],vila:[13,6],fossil:[2,9]};sc.base=[];
 for(const s in pos){const ks=Object.keys(ACH16).filter(k=>ACH16[k][1]===s),[x0,y0]=pos[s];ks.forEach((k,i)=>sc.base.push({k:'vitrine16',id:k,x:x0+i,y:y0,w:1,h:1,act:1,i,n:ks.length}))}
 sc.base.push({k:'mural16',x:10,y:1,w:3,h:1,act:1},{k:'peca16',rc:'r6c8',x:1,y:2,w:1,h:1},{k:'peca16',rc:'r6c8',x:21,y:2,w:1,h:1},{k:'peca16',rc:'r7c8',x:21,y:12,w:1,h:1},{k:'peca16',rc:'r8c1',x:1,y:12,w:1,h:1},{k:'peca16',rc:'r8c2',x:20,y:9,w:1,h:1},{k:'mesa16',x:15,y:10,w:3,h:1},{k:'jurema16',x:16,y:9,w:1,h:1,act:1});
 sc.recalc=()=>{sc.objs=sc.base.slice();sc.solid.fill(0);t.forEach((c,i)=>{if(c==='H'||c==='K')sc.solid[i]=1});for(const o of sc.objs)solidRect(sc,o)};sc.recalc();sc.saidas=[{teste:(x,y)=>y>H-.45,ir:()=>{entrarCena('vila',41,6.9);G.dir='down'}}];return sc})();
NOME_CENA.museu='Museu da vila';MUS_CENA.museu='casa';
const JUREMA={id:'jurema',nome:'Jurema, arqueóloga',look:{pele:3,cabelo:3,corcab:0,camisa:2,baixo:1,chapeu:2}};
DESENHO_OBJ.peca16=(c,o)=>pxfObj(c,'achados',o.rc,o.x*TS+8,o.y*TS+16);
DESENHO_OBJ.mesa16=(c,o)=>{const X=o.x*TS,Y=o.y*TS;R(c,'#5A3414',X,Y+1,48,15);R(c,'#A8703C',X+1,Y+2,46,6);R(c,'#8A5A2E',X+1,Y+8,46,7);R(c,'#C8925A',X+1,Y+2,46,1);pxfObj(c,'achados','r8c3',X+9,Y+7);pxfObj(c,'coletas','r6c7',X+38,Y+8)};
DESENHO_OBJ.mural16=(c,o)=>{const X=o.x*TS,Y=o.y*TS;if(!pxfObj(c,'achados','r7c1',X+24,Y+12))R(c,'#C8A070',X,Y,48,12)};
ROTULO_OBJ.mural16=()=>'Cópia de pintura na pedra';ACAO_OBJ.mural16=()=>abrirInfo('Pinturas na pedra',`<p>Em muitos paredões do Brasil há desenhos de gente dançando, caçando e de bichos, alguns com milhares de anos. O Parque Nacional Serra da Capivara, no Piauí, tem centenas de lugares assim.</p><p class="sm">Esta é uma cópia feita para o museu. No paredão de verdade não se encosta: a gordura da mão apaga a tinta. O jogo tem uma dessas na Pedra Pintada.</p>`);
DESENHO_OBJ.vitrine16=(c,o)=>{const X=o.x*TS,Y=o.y*TS,A=ACH16[o.id],tem1=G&&G.museu&&G.museu.ach[o.id];R(c,'#4A2A14',X,Y+4,TS,12);R(c,'#8A5A32',X,Y+5,TS,10);R(c,'#A8703C',X,Y+5,TS,2);R(c,'#4A2A14',X+(o.i?0:0),Y+15,TS,1);R(c,'#7A1E2A',X,Y+1,TS,5);R(c,'#9A2E3A',X,Y+1,TS,1);if(!o.i)R(c,'#4A2A14',X-1,Y,1,16);if(o.i===o.n-1)R(c,'#4A2A14',X+TS,Y,1,16);
 if(tem1)pxfObj(c,'achados',A[2],X+8,Y+5);else{c.font='8px Silkscreen, monospace';c.textAlign='center';c.fillStyle='rgba(255,240,210,.35)';c.fillText('?',X+8,Y+2)}R(c,tem1?'#F4EFE0':'#B89A78',X+4,Y+9,8,3);if(tem1)R(c,'#8A7A60',X+5,Y+10,5,1);if(!o.i){const n=SALA[A[1]].toUpperCase();c.font='8px Silkscreen, monospace';c.textAlign='left';const w=Math.ceil(c.measureText(n).width);R(c,'rgba(30,16,8,.72)',X,Y+18,w+4,9);c.fillStyle='#FFF4D6';c.fillText(n,X+2,Y+25)}};
ROTULO_OBJ.vitrine16=o=>G.museu.ach[o.id]?ACH16[o.id][0]:'Lugar vazio na vitrine';
ACAO_OBJ.vitrine16=o=>{const I=CADERNO.museu.itens.find(i=>i.id===o.id),v=G.museu.ach[o.id];sheet(v?I.n:'Ainda falta esta peça',`<div class="achn">${pxImg(I.px,'gr '+(v?'':'escuro'))}<div><p>${v?I.t:'Dica: '+I.dica}</p>${v?`<p class="sm dim">Achada por ${esc(G.nome||'você')} no dia ${v}.</p>`:''}</div></div>`,[{t:'Continuar a visita',cls:'y',f:()=>fecharSheet()}]);pintaPx(document.getElementById('sheet'))};
DESENHO_OBJ.jurema16=(c,o,t)=>{const x=o.x*TS+8,y=o.y*TS+14,p=Math.hypot(G.px-o.x-.5,G.py-o.y)<4;comContorno(c,x,y,cc=>drawChar(cc,x,y,'down',0,JUREMA.look,false),'#2A1A0C');if(!G.museu.paz){const Y=y-46+Math.round(Math.sin(t*5)*1.5);R(c,'#5A3414',x-3,Y-1,7,12);R(c,'#F2C230',x-2,Y,5,10);R(c,'#5A3414',x,Y+1,1,5);R(c,'#5A3414',x,Y+7,1,2)}};
ROTULO_OBJ.jurema16=()=>'Conversar com a Jurema';
ACAO_OBJ.jurema16=()=>{const M=G.museu,n=Object.keys(M.ach).length,tot=Object.keys(ACH16).length;
 if(!M.paz)return falar(JUREMA,[{t:'Oi! Cuidado com o degrau, ele também é peça antiga.',e:'feliz'},{t:'Sou a Jurema, arqueóloga. Este museu é da vila, só falta uma coisa: o que pôr nas vitrines.',e:'pensa'},{t:'E onde se acha isso?',quem:'eu',e:'surpresa'},{t:'Debaixo do pé da gente. Já marquei com bandeirinha os lugares onde o Iphan deixou pesquisar. Me falta é braço.'},{t:'Toma esta pazinha. Cava de leve, limpa com o pincel, anota. A peça vem para cá, porque é de todo mundo.',e:'feliz'},{t:'E fora da bandeirinha?',quem:'eu',e:'pensa'},{t:'Fora da bandeirinha a gente não cava: marca o lugar e avisa. Uma peça arrancada do chão perde metade da história.',e:'pensa'}],null,{cb:()=>{M.paz=G.dia+1;G.tem.pazinha=1;sfx('nivel');hud();toast('Você ganhou a pazinha! Procure bandeirinhas vermelhas pelos lugares.',4800);salvar()}});
 const falta=Object.keys(ACH16).filter(k=>!M.ach[k]&&!M.fila.includes(k)),d=falta.length?ACH16[falta[(G.dia*7)%falta.length]]:null;
 falar(JUREMA,[{t:M.fila.length?`Já recebi o que você achou. Amanhã cedo está na vitrine!`:pick(['O chão é um livro. A página de baixo é sempre a mais velha.','Um caco sozinho diz pouco. O caco e o lugar dele, juntos, contam a história.','Sabe a diferença entre arqueólogo e quem estuda fóssil? Eu procuro gente. O paleontólogo procura bicho e planta.']),e:'feliz'},d?{t:`Estamos com ${n} de ${tot} peças. Tenho um palpite: ${d[0].toLowerCase()} costuma aparecer em ${lugaresTxt(d[3])}.`,e:'pensa'}:{t:'Vitrine cheia! Vem escola de três cidades visitar. Obrigada, de coração.',e:'feliz'}])};

/* ===== pontos marcados com bandeirinha ===== */
let CAV={ch:''};
function pontosCava(){const n=scene.nome,ch=n+':'+G.dia;if(CAV.ch===ch)return CAV.l;CAV={ch,l:[]};if(!CAVA_CENAS.includes(n))return CAV.l;const sc=scene,W=sc.W,A=alcance(sc,G.px,G.py),r=mulberry(hashTxt(n)*5+G.dia*313),N=W*sc.H>2200?4:W*sc.H>1100?3:2;
 for(let q=0;q<900&&CAV.l.length<N;q++){const x=2+Math.floor(r()*(W-4)),y=3+Math.floor(r()*(sc.H-6)),i=y*W+x;if(!A[i]||sc.solid[i]||'zworxB'.includes(sc.t[i])||(sc._trilha&&sc._trilha.has(i))||CAV.l.some(o=>Math.hypot(o.x-x,o.y-y)<8)||sc.objs.some(o=>x>=o.x-1&&x<=o.x+o.w&&y>=o.y-1&&y<=o.y+o.h))continue;CAV.l.push({k:'cava16',i:CAV.l.length,x,y,w:1,h:1,act:1,solid:false})}return CAV.l}
const cavado=i=>((G.col&&G.col.cav&&G.col.cav[scene.nome])||[]).includes(i);
OBJ_DIN.push(()=>{if(!scene||!G||!G.museu)return[];return pontosCava().map(o=>cavado(o.i)?{k:'buraco16',x:o.x,y:o.y,w:1,h:1,solid:false}:o)});SEM_SOMBRA.add('buraco16');
DESENHO_OBJ.cava16=(c,o,t)=>{const X=o.x*TS+8,Y=o.y*TS+16;pxfObj(c,'coletas','r6c1',X,Y);const b=Math.floor(t*3+o.i)%2;R(c,'#5A3A1A',X+6,Y-19,1,16);R(c,'#2A1A0C',X+5,Y-20,1,1);R(c,'#D8302A',X+7,Y-19,7-b,2);R(c,'#D8302A',X+7,Y-17,6,2);R(c,'#A81E1E',X+7,Y-15,5+b,1)};
DESENHO_OBJ.buraco16=(c,o)=>pxfObj(c,'coletas','r6c2',o.x*TS+8,o.y*TS+16);
ROTULO_OBJ.cava16=()=>G.museu.paz?'Cavar com a pazinha':'Bandeirinha: alguém marcou este lugar';
const TERRA16=[['r6c3','Barro bom de fazer panela.'],['r6c4','Minhocas! Terra viva. Você cobriu de volta.'],['r6c5','Só uma raiz atravessada. Ela passou primeiro.']];
ACAO_OBJ.cava16=o=>{if(!G.museu.paz)return falar({id:'_eu',nome:G.nome||'Você',look:G.look},[{t:'Uma bandeirinha com um desenho de vaso... Parece coisa do museu da vila.',quem:'eu',e:'pensa'},{t:'Melhor não mexer. Vou lá perguntar.',quem:'eu'}]);
 if(!cansa(3))return;passaTempo(15);if(typeof ator==='function')ator('cavar',2.4);ritmo(o,{n:4,dur:2.6,nome:'cavar16',passo:(m,ok)=>{sfx(ok?'pop':'pedra');burst(o.x*TS+8,o.y*TS+10,ok?7:3,['#8A5A32','#6A4226'],{up:18})}},(a,n)=>{
  (G.col.cav=G.col.cav||{});(G.col.cav[scene.nome]=G.col.cav[scene.nome]||[]).push(o.i);G.est.cavadas=(G.est.cavadas||0)+1;
  const nova=Object.keys(ACH16).filter(k=>ACH16[k][3].includes(scene.nome)&&!G.museu.ach[k]&&!G.museu.fila.includes(k)),sorte=.42+a/n*.4;
  if(nova.length&&Math.random()<sorte)return limparPeca(nova[Math.floor(Math.random()*nova.length)]);
  const T=TERRA16[Math.floor(Math.random()*TERRA16.length)];subir(['coletas',T[0]],G.px*TS,G.py*TS-14);ganhaXP(3);toast(nova.length?T[1]:`${T[1]} Neste lugar a Jurema já achou tudo o que procurava.`,3200)})};

/* ===== limpar a peça com o pincel ===== */
function limparPeca(id){const A=ACH16[id],g=TSF.achados&&TSF.achados[A[2]];const fim=()=>{G.museu.fila.push(id);cadRegistra('museu',id,true);log(`Achou: ${A[0]}. A Jurema levou para o museu.`,'good')};if(!g)return fim();
 const N=40,M=25,terra=new Float32Array(N*M).fill(1),r=mulberry(hashTxt(id)+G.dia);let feito=0,pinc=[-50,-50],msg='Passe o pincel (arraste o dedo ou o mouse) para tirar a terra.';for(let i=0;i<N*M;i++)terra[i]=.75+r()*.25;
 const GX=160-64,GY=100-64,E=4,alvo=[];{const q=document.createElement('canvas');q.width=g.width;q.height=g.height;const x=q.getContext('2d');x.drawImage(g,0,0);const d=x.getImageData(0,0,g.width,g.height).data;for(let j=0;j<M;j++)for(let i=0;i<N;i++){const a=Math.floor((i*8+4-GX)/E),b=Math.floor((j*8+4-GY)/E);if(a>=0&&b>=0&&a<g.width&&b<g.height&&d[(b*g.width+a)*4+3])alvo.push(j*N+i)}}
 const passa=(x,y)=>{pinc=[x,y];const ra=tem('pincelfino')?34:24;for(let j=0;j<M;j++)for(let i=0;i<N;i++){const d=Math.hypot(i*8+4-x,j*8+4-y);if(d<ra)terra[j*N+i]=Math.max(0,terra[j*N+i]-.3*(1-d/ra)-.06)}if(!feito&&alvo.reduce((s,i)=>s+(terra[i]<.12?1:0),0)>=alvo.length*.86){feito=performance.now();sfx('nivel');terra.fill(0);document.getElementById('fpinfo').innerHTML=`<b>${A[0]}</b>`;setTimeout(()=>{if(FP){fecharFP();fim()}},1100)}};
 abrirFP('Tem alguma coisa aqui!',(c,t)=>{R(c,'#6A4226',0,0,320,200);for(let i=0;i<150;i++)R(c,['#5A361E','#7A5030','#8A6040'][i%3],(i*67)%320,(i*41)%200,2+(i%3),1);blob(c,160,104,86,72,'#54321C');c.imageSmoothingEnabled=false;c.drawImage(g,GX,GY,g.width*E,g.height*E);
  for(let j=0;j<M;j++)for(let i=0;i<N;i++){const v=terra[j*N+i];if(v<=.08)continue;const h=H2(i*3+1,j*7+2);c.fillStyle=['#7A4E2E','#6E4428','#865A38'][h%3];if(v>.55)c.fillRect(i*8,j*8,8,8);else{const n=Math.ceil(v*14);for(let k=0;k<n;k++){const q=H2(i+k*13,j+k*7);c.fillRect(i*8+q%7,j*8+(q>>4)%7,2,2)}}}
  if(feito){const k=(performance.now()-feito)/1000;for(let i=0;i<10;i++){const a=i/10*Math.PI*2+k;R(c,'#FFF4B0',160+Math.cos(a)*(60+k*40),100+Math.sin(a)*(50+k*30),3,3)}}
  else{const b=TSF.coletas&&TSF.coletas.r6c7;if(b)c.drawImage(b,pinc[0]-14,pinc[1]-54+Math.sin(t*20)*1,64,64)}},[],passa);
 const cv=document.getElementById('fpc');cv.style.touchAction='none';cv.style.cursor='none';cv.addEventListener('pointermove',e=>{const q=cv.getBoundingClientRect(),x=(e.clientX-q.left)/q.width*320,y=(e.clientY-q.top)/q.height*200;if(e.buttons||e.pointerType==='touch')passa(x,y);else pinc=[x,y]});
 document.getElementById('fpinfo').textContent=msg;const f0=fecharFP,bt=document.querySelector('#fp [data-fp=fechar]');bt.textContent='Limpar sozinho';bt.onclick=e=>{e.stopPropagation();if(feito)return;fecharFP();fim()}}
// de manhã: o que foi achado ontem já está na vitrine
{const nd0=novoDiaExtra;novoDiaExtra=function(msgs){nd0(msgs);const M=G.museu;if(!M||!M.fila.length)return;const L=M.fila.splice(0);for(const k of L)M.ach[k]=G.dia;msgs.push(`Museu da vila: ${L.map(k=>ACH16[k][0].toLowerCase()).join(', ')} já ${L.length>1?'estão':'está'} na vitrine.`);if(Object.keys(M.ach).length>=20&&!G.cad.pr.escola20){G.cad.pr.escola20=1;mudaRep(2,'excursões ao museu');msgs.push('Uma escola veio de longe só para ver o museu. +2 de reputação.')}}}
SABER.arqueologia={cat:'cultura',t:'Arqueologia e fósseis',pags:[`<p><b>Arqueologia</b> estuda gente do passado pelas coisas que ela deixou: pedra lascada, panela, carvão de fogueira. <b>Fóssil</b> é outra ciência, a <b>paleontologia</b>: resto ou marca de bicho e planta muito antigos.</p>`,`<p><b>Achou alguma coisa? Não tire do lugar.</b> Sítio arqueológico é protegido por lei (Lei 3.924/1961) e fóssil é bem da União (Decreto-Lei 4.146/1942).</p><p>Quem acha por acaso tira foto, anota onde foi e avisa: o Iphan, para coisas de gente antiga; a Agência Nacional de Mineração ou um museu, para fósseis.</p>`,`<p><b>O lugar conta metade da história.</b> A posição da peça, o que estava do lado e a cor da terra mostram a idade e o uso. Peça fora do lugar vira só enfeite.</p>`]};
{const p0=ACAO_OBJ.jurema16;ACAO_OBJ.jurema16=o=>{aprendeu('arqueologia');return p0(o)}}
