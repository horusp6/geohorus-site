"use strict";
/* Rebrota (antes Da Semente à Muda) — lógica do jogo */
const TS=16,DPM=6;
const MES=['jan','fev','mar','abr','mai','jun','jul','ago','set','out','nov','dez'];
const MESL=['janeiro','fevereiro','março','abril','maio','junho','julho','agosto','setembro','outubro','novembro','dezembro'];
const gDias=s=>[Math.max(1,Math.round(SP[s].germ[0]*1.2)),Math.max(1,Math.round(SP[s].germ[1]*1.2))];
const cDias=s=>Math.round(SP[s].cresc*1.0); // versão 1.2: era 1,2 (mudas crescem cerca de 17% mais rápido)
const CAP={canteiro:600,bancada:150,sol:150,grande:30,arvore:6};
const AREA={canteiro:'Canteiro',bancada:'Bancada',sol:'Sol',grande:'Sacos',arvore:'Vasos'};
const UPG={
 renasem:{n:'Inscrição no RENASEM',c:300,t:'Registro obrigatório no Ministério da Agricultura para vender mudas (Lei 10.711/2003). Libera pedidos de prefeituras e restauração.'},
 regador:{n:'Regador grande',c:120,t:'Rega 10 lotes por viagem até a torneira, em vez de 4.'},
 iscas:{n:'Porta-iscas para formigas',c:250,t:'Monitoramento de saúvas ao redor do viveiro. Ataques ficam raros.'},
 manta:{n:'Manta térmica',c:200,t:'Cobre as mudas do pleno sol nas noites de geada (junho a agosto).'},
 camara:{n:'Câmara fria',c:1800,t:'Guarda sementes a 5–10 °C. Ortodoxas duram anos. Custa R$ 8 por dia de energia.'},
 asp_sombra:{n:'Microaspersão na casa de sombra',c:1500,t:'Rega automática de todas as bancadas toda manhã.'},
 asp_sol:{n:'Aspersão no pleno sol',c:900,t:'Rega automática da área de rustificação toda manhã.'},
 asp_cant:{n:'Nebulização na sementeira',c:600,t:'Rega automática dos canteiros toda manhã.'}
};
const SLOT_C={canteiro:150,bancada:350,sol:150,grande:400,arvore:900};
const EQUIPE={
 rega:{n:'Ajudante de rega',c:35,t:'Toda manhã rega os lotes que estão secos. Não precisa de regador.'},
 viveirista:{n:'Viveirista',c:60,t:'Toda manhã repica plântulas, leva mudas formadas ao sol e combate formigas.'},
 coletor:{n:'Coletor de sementes',c:45,t:'Duas vezes por semana traz frutos de uma espécie em época de coleta, de 6 matrizes.'}
};

/* ---------- estado ---------- */
// O salvamento (salvar, carregar, exportar e importar) fica em js/salvamento.js
let G=null,paused=true,scene=null,bgCanvas=null;
const rnd=(a,b)=>a+Math.random()*(b-a), ri=(a,b)=>Math.floor(rnd(a,b+1)), pick=a=>a[Math.floor(Math.random()*a.length)];
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const fmt=n=>Math.round(n).toLocaleString('pt-BR');
const brl=n=>(n<0?'-':'')+'R$ '+Math.abs(n).toLocaleString('pt-BR',{minimumFractionDigits:2,maximumFractionDigits:2});
const pct=x=>Math.round(x*100)+'%';
const mes=(d=G.dia)=>(7+Math.floor(d/DPM))%12;
const ano=(d=G.dia)=>2026+Math.floor((7+Math.floor(d/DPM))/12);
const dataTxt=(d=G.dia)=>`dia ${d%DPM+1} de ${MES[mes(d)]}/${String(ano(d)).slice(2)}`;
const emSafra=(s,m=mes())=>!!(G&&G.testeFrutos)||SP[s].frut.includes(m);
const hard=()=>G.modo==='dificil';
const precoMult=()=>(hard()?.85:1)*(1+.05*hab('prosa'))*(1+(G?G.rep:0)/1000);
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));

function log(t,c=''){G.log.unshift({d:G.dia,t,c});if(G.log.length>100)G.log.length=100}
function addLote(o){const l=Object.assign({id:G.nL,code:'LT-'+String(G.nL).padStart(3,'0'),viab:1,matrizes:1,local:'galpao',trat:null,prog:0,adubo:0,rust:0,idade:0,espera:0,inicio:G.dia},o);G.nL++;G.lotes.push(l);return l}
const lote=id=>G.lotes.find(l=>l.id===id);
function slotDe(l){for(const a in G.slots){const i=G.slots[a].findIndex(s=>s.lote===l.id);if(i>=0)return{a,i,s:G.slots[a][i]}}return null}
function remover(l){const s=slotDe(l);if(s){s.s.lote=null;s.s.formiga=false}G.lotes=G.lotes.filter(x=>x!==l)}
function perde(l,f,motivo){const n=Math.min(l.qtd,Math.round(l.qtd*f));if(n<=0)return 0;l.qtd-=n;if(motivo)log(`${SP[l.sp].nome} (${l.code}): perdeu ${fmt(n)} por ${motivo}.`,'bad');if(l.qtd<=0){remover(l);if(motivo)log(`${l.code} foi perdido.`,'bad')}return n}
function split(l,n){if(n>=l.qtd)return l;const o=Object.assign({},l);delete o.id;delete o.code;o.qtd=n;const c=addLote(o);l.qtd-=n;return c}
const mkSlots=(n,u)=>Array.from({length:n},(_,i)=>({lote:null,agua:0,formiga:false,on:i<u}));
const gastar=(v)=>{G.din-=v;if(G.est&&v>0)G.est.gasto=(G.est.gasto||0)+v;if(G.teste&&G.din<500000)G.din=999999};
const pode=(v)=>G.din-v>=-300;
function cansa(e){const fr=typeof buff==='function'&&buff('fresco');e=Math.max(1,Math.round(e*1.5*(typeof buff==='function'&&buff('folego')?.85:1)*(!fr&&G.clima==='calor'&&!protegeSol()&&scene&&scene.nome!=='casa'?1.3:1)*(!fr&&scene&&scene.quente&&!protegeSol()?1.15:1)*(tem('trator')?.7:1)));if(G.energia<e){sfx('erro');toast('Sem energia. Coma alguma coisa (mochila) ou vá dormir.');return false}G.energia-=e;passaTempo(e*2);juiceEnergia(e);return true}


/* ---------- nível, habilidades, loja e visual ---------- */
const NVMAX=20,xpPara=L=>60+L*50;
const hab=k=>(G&&G.hab&&G.hab[k])||0, tem=k=>!!(G&&G.tem&&G.tem[k]);
const enMax=()=>60+3*((G&&G.nivel||1)-1)+15*hab('folego')+(tem('mochila')?10:0)+(tem('camacasal')?10:0)+energiaExtra(); // versão 1.3: era 100 fixo + extras
const velo=()=>4.6*(1+.08*hab('pernas'))*(tem('bicicleta')?1.35:tem('botas')?1.15:1)*(typeof buff==='function'&&buff('pressa')?1.1:1)*(typeof velExtra==='function'?velExtra():1);
const regMax=()=>(G.up.regador?10:4)+2*hab('regador');
const custoColeta=()=>Math.max(4,(tem('luvas')?8:12)-(tem('drone')?4:0));
const custoRepic=()=>Math.max(2,(tem('carrinho')?5:10)-2*hab('repique'));
const zEsc=()=>tem('escarificador')?[48,88]:[55,82];
const chanceRara=()=>hab('faro')?1:.5;
const liberadas=()=>RARAS.filter(s=>G&&G.nivel>=SP[s].raro);
const todas=()=>IDS.concat(liberadas()).concat(novasLiberadas());
const temFruto=s=>emSafra(s)&&(!SP[s].raro||!!(G&&G.rfrut&&G.rfrut[s]));
const HAB={
 folego:{n:'Fôlego',max:3,t:'+15 de energia máxima por nível.'},
 regador:{n:'Braço forte',max:2,t:'O regador leva +2 cargas por nível.'},
 pernas:{n:'Pernas de trilha',max:2,t:'Anda 8% mais rápido por nível.'},
 mateiro:{n:'Olho de mateiro',max:2,t:'Na coleta caem mais frutos maduros e o tempo aumenta.'},
 dedo:{n:'Dedo verde',max:3,t:'+4% de germinação em tudo o que você semear, por nível.'},
 repique:{n:'Mão firme',max:2,t:'Repicagem com mais pegamento e menos cansaço.'},
 prosa:{n:'Bom de prosa',max:3,t:'+5% no preço das mudas por nível.'},
 faro:{n:'Faro de mateiro',max:1,nv:5,t:'Matrizes raras sempre têm frutos maduros na época certa.'}
};
// [id, nome, preço, nível mínimo, descrição]
const LOJA={
 ferr:[
  ['luvas','Luvas de couro',60,1,'Protegem as mãos na coleta: colher frutos gasta 8 de energia, não 12.'],
  ['botas','Botas de borracha',90,1,'Andar no barro fica mais fácil: você anda 15% mais rápido.'],
  ['peneira','Peneira de inox',150,1,'No beneficiamento, aproveita 10% mais sementes.'],
  ['podao','Podão e lona grande',280,2,'Na coleta, a lona fica maior e é mais fácil pegar os frutos.'],
  ['mochila','Mochila de campo',350,3,'+20 de energia máxima.'],
  ['carrinho','Carrinho de mão',450,4,'Repicar e levar mudas ao sol cansa bem menos.'],
  ['escarificador','Escarificador elétrico',800,5,'Na quebra de dormência com lixa, a faixa certa fica mais larga.'],
  ['bicicleta','Bicicleta',1200,6,'Anda 35% mais rápido (não soma com as botas).'],
  ['germinador','Câmara de germinação',2000,8,'Tudo o que você semeia germina 1 dia antes e 5% a mais.']],
 deco:[
  ['vaso','Vaso de flores',40,1,'Um vaso de barro com flores coloridas.'],
  ['placa','Placa do viveiro',60,1,'Uma placa de madeira para receber os clientes.'],
  ['banco','Banco de madeira',90,1,'Para descansar na sombra.'],
  ['espantalho','Espantalho',110,1,'Enfeite clássico do campo, com chapéu de palha.'],
  ['bebedouro','Bebedouro de beija-flor',140,2,'Atrai beija-flores, que polinizam muitas flores nativas.'],
  ['cerca','Cerquinha branca',160,1,'Um trecho de cerca de madeira pintada.'],
  ['abelhas','Caixa de abelhas jataí',320,2,'A jataí é uma abelha nativa sem ferrão. Poliniza plantas da mata e faz um mel muito apreciado.'],
  ['lampiao','Poste de lampião',380,3,'Ilumina o viveiro no fim do dia.'],
  ['poco','Poço de pedra',750,3,'Um poço antigo com telhadinho.'],
  ['lago','Laguinho com aguapé',1100,4,'Um pequeno lago com aguapés floridos e taboa.'],
  ['pergolado','Pergolado com maracujá',1600,5,'Estrutura de madeira coberta de maracujá, uma trepadeira nativa.'],
  ['onca','Estátua de onça-pintada',2800,7,'A onça-pintada é o maior felino das Américas. Na Mata Atlântica, está ameaçada.'],
  ['chafariz','Chafariz',4000,9,'Uma fonte de pedra com água corrente.']],
 movel:[
  ['samambaia','Vaso de samambaia',50,1,'Samambaias gostam de sombra e umidade.'],
  ['tapete','Tapete',70,1,'Um tapete colorido para a sala.'],
  ['quadro','Quadro do ipê',120,1,'Uma pintura de ipê-amarelo florido.'],
  ['radio','Rádio',150,1,'Toque para ouvir o programa do campo, com curiosidades da natureza.'],
  ['poltrona','Poltrona',300,2,'Confortável para ler depois do trabalho.'],
  ['fogao','Fogão a lenha',650,2,'Toque para passar um café: +25 de energia, uma vez por dia.'],
  ['aquario','Aquário de lambaris',520,3,'Lambaris são peixinhos nativos de rios e riachos brasileiros.'],
  ['camacasal','Cama nova',900,4,'Dorme melhor: +10 de energia máxima.']]
};
LOJA.ferr.push(
  ['tesoura','Tesoura de poda',180,2,'Repicagem mais caprichada: +5% de pegamento.'],
  ['medidor','Medidor de umidade',600,4,'Na rega, a faixa certa fica mais larga.'],
  ['secador','Secador de sementes',3500,7,'Sementes guardadas no galpão perdem viabilidade mais devagar.'],
  ['drone','Drone de mapeamento',15000,10,'Mostra de longe os ninhos de marimbondo e a coleta cansa 4 a menos.'],
  ['laboratorio','Laboratório de sementes',22000,11,'Umidade e temperatura controladas: sementes guardadas perdem metade da viabilidade.'],
  ['caminhonete','Caminhonete',35000,12,'Leva mudas para a feira da cidade: o balcão atende 40 clientes a mais por dia.'],
  ['trator','Mini trator',48000,14,'Todas as tarefas cansam 30% menos.']);
LOJA.deco.push(
  ['casinhapassaro','Casinha de passarinho',90,1,'Abrigo para aves que fazem ninho em buracos, como a corruíra.'],
  ['comedouro','Comedouro de frutas',120,1,'Bandeja pendurada num poste. Coloque frutas para atrair aves e saguis.'],
  ['flores','Canteiro de flores nativas',220,2,'Flores nativas alimentam abelhas, borboletas e beija-flores.'],
  ['rede','Rede de descanso',250,2,'A rede foi criada pelos povos indígenas e virou tradição em todo o Brasil.'],
  ['carroca','Carroça antiga',1900,5,'Uma carroça de madeira, como as que levavam a colheita para a cidade.'],
  ['monjolo','Monjolo',3200,6,'Máquina movida a água que pila grãos. Foi muito usada no interior do Brasil.'],
  ['moinho','Moinho de vento',6500,8,'Um moinho de madeira com pás que giram com o vento.'],
  ['mirante','Mirante de madeira',9000,10,'Uma torre para ver o viveiro e a mata do alto.'],
  ['arara','Estátua de arara-azul',12000,11,'A arara-azul-grande quase sumiu e voltou a crescer graças a projetos de conservação.'],
  ['cascata','Cascata de pedra',25000,13,'Uma pequena cachoeira de pedra, com samambaias e musgo.'],
  ['ipeouro','Ipê de ouro',50000,15,'Escultura dourada de um ipê florido: o troféu de quem chegou ao topo.']);
LOJA.movel.push(
  ['filtro','Filtro de barro',120,1,'O filtro de barro brasileiro é famoso por deixar a água limpa e fresquinha.'],
  ['viola','Viola caipira',450,2,'A viola de dez cordas é a alma da música caipira.']);
LOJA.pets=[
  ['cachorro','Cachorro vira-lata',350,1,'Companheiro fiel. Feliz, ele late e espanta parte das formigas cortadeiras.'],
  ['gato','Gato',250,1,'Feliz, ele afasta os ratos do galpão e as sementes duram mais.'],
  ['coelho','Coelho',150,1,'Gosta de capim e folhas. Precisa de espaço para pular.'],
  ['tartaruga','Tartaruga',300,2,'De criadouro autorizado, com nota fiscal. Bichos silvestres tirados da natureza não podem ser pets.'],
  ['galinha',"Galinha-d'angola",120,1,'Cisca o dia todo e come insetos e carrapatos.'],
  ['pato','Pato',140,1,'Adora água e anda em fila.'],
  ['cabrita','Cabrita',600,3,'Curiosa e brincalhona. Come de tudo, cuidado com as mudas!'],
  ['porquinho','Porquinho-da-índia',120,1,'Pequeno e falante: faz barulhinhos quando está feliz.'],
  ['bolinha','Bolinha de brinquedo',25,1,'Para brincar com cachorro e gato.'],
  ['caminha','Caminha para os pets',120,1,'Pets que dormem bem acordam mais felizes.'],
  ['coleira','Coleira colorida',40,1,'Uma coleira vermelha para o seu companheiro.']];
const PETS=['cachorro','gato','coelho','tartaruga','galinha','pato','cabrita','porquinho'];
const ITEM={};for(const cat in LOJA)for(const [id,n,c,nv,t] of LOJA[cat])ITEM[id]={id,n,c,nv,t,cat};
const REF={
 telhado:{n:'Telhado da casa',op:[['vermelho','Vermelho',0],['azul','Azul',220],['verde','Verde',220],['colonial','Telha colonial',350,2]]},
 galpao:{n:'Pintura do galpão',op:[['vermelho','Vermelho',0],['azul','Azul',260],['verde','Verde',260],['amarelo','Amarelo',260,2]]},
 toldo:{n:'Toldo da expedição',op:[['verde','Verde',0],['laranja','Laranja',160],['azul','Azul',160],['roxo','Roxo',160,2]]},
 caminho:{n:'Caminhos do viveiro',op:[['terra','Terra batida',0],['cascalho','Cascalho',480,2],['pedra','Pedra portuguesa',1300,4]]}
};
const PAL={
 telhado:{vermelho:['#C8452F','#A8321F','#E8644A','#8A2A18'],azul:['#3A6AB8','#2A5098','#5A8AD8','#1E3A78'],verde:['#3E8A44','#2E6A34','#5AAA5A','#1E5A28'],colonial:['#C8783A','#A85A28','#E0985A','#7A4018']},
 galpao:{vermelho:['#B8432E','#9A3422'],azul:['#3A6AA8','#2A5088'],verde:['#3E8A4A','#2E6A38'],amarelo:['#D8A830','#B88A20']},
 toldo:{verde:['#2E6A38','#4E9A50','#3E8A44'],laranja:['#B85A1A','#F09A4A','#E07A2A'],azul:['#2A5A98','#5A98E0','#3A78C8'],roxo:['#6A3A8A','#A86AC8','#8A4AB0']}
};
function paleta(){const p=(G&&G.pinta)||{};return{tel:PAL.telhado[p.telhado]||PAL.telhado.vermelho,gal:PAL.galpao[p.galpao]||PAL.galpao.vermelho,tol:PAL.toldo[p.toldo]||PAL.toldo.verde}}
const refCor=(g,k)=>g==='caminho'?{terra:'#E8CC90',cascalho:'#B8B4A8',pedra:'#F0ECE0'}[k]:g==='toldo'?PAL.toldo[k][2]:PAL[g][k][0];
// visual do personagem: [valor, nome, preço, nível mínimo]
const LOOK={
 pele:{n:'Tom de pele',op:[['#F4C890','Clara',0],['#E0A878','Média',0],['#C08050','Morena',0],['#9A6038','Marrom',0],['#6A4024','Escura',0]]},
 cabelo:{n:'Cabelo',op:[['curto','Curto',0],['comprido','Comprido',0],['cacheado','Cacheado',0],['rabo','Rabo de cavalo',0],['careca','Raspado',0]]},
 corcab:{n:'Cor do cabelo',op:[['#7A4A22','Castanho',0],['#2A1A10','Preto',0],['#C8902A','Loiro',0],['#A83A1A','Ruivo',0],['#D8D0C0','Grisalho',0]]},
 camisa:{n:'Camisa',op:[['#D8402A','Vermelha',0],['#F4EFE0','Branca',0],['#F2C230','Amarela',30],['#3E9A44','Verde',30],['#4A7AD0','Azul',30],['xadrez','Xadrez',80,2],['viveiro','Camiseta do viveiro',120,3]]},
 baixo:{n:'Roupa',op:[['macacao:#3A6AC8','Macacão azul',0],['calca:#3A5A98','Calça jeans',0],['calca:#B8A070','Calça cáqui',50],['macacao:#4E7A3A','Macacão verde',60],['macacao:#8A4A2A','Macacão marrom',90,2]]},
 chapeu:{n:'Chapéu',op:[['palha','Chapéu de palha',0],['nenhum','Sem chapéu',0],['lenco','Lenço',35],['bone','Boné vermelho',45],['explorador','Chapéu de explorador',140,3],['guarda','Chapéu de guarda-parque',220,6]]}
};
const swatch=(k,op)=>k==='baixo'?op[0].split(':')[1]:op[0]==='xadrez'?'#C83A2A':op[0]==='viveiro'?'#3E8A44':op[0];
const RADIO=['O sabiá-laranjeira é a ave-símbolo do Brasil e canta muito no começo da primavera.','Restam pouco mais de 12% da Mata Atlântica original, espalhados em pedaços de mata.','O muriqui, o maior macaco das Américas, só vive na Mata Atlântica.','Muitos morcegos comem frutos e espalham sementes longe, voando durante a noite.','A mata ciliar segura as margens dos rios e ajuda a manter a água limpa.','A araucária depende da gralha-azul, que enterra pinhões e esquece alguns, que viram árvores.'];

/* ---------- safra, clima, desafios ---------- */
function safraFase(s,m=mes()){const f=SP[s].frut;if(!f.includes(m))return 0;if(f.length<=2)return 2;if(!f.includes((m+11)%12))return 1;if(!f.includes((m+1)%12))return 3;return 2}
const safraFator=s=>({1:.6,2:1,3:.5})[safraFase(s)]||1;
const SAFRA_TXT={1:'começo de safra',3:'fim de safra'};
const CLIMA={sol:['☀','Sol'],nublado:['☁','Nublado'],calor:['☀','Calor forte'],chuva:['☂','Chuva'],tempestade:['⛈','Tempestade']};
const protegeSol=()=>['palha','explorador','guarda'].includes(lookCores(G.look).ch);
const marimbondo=o=>o.k==='arvore'&&G&&(H(o.x*31+G.dia*7,o.y*17+G.dia)%100)<14;
/* ---------- agrofloresta ---------- */
const ESTR={emergente:'Emergente',alto:'Alto',medio:'Médio',baixo:'Baixo',rasteiro:'Rasteiro'};
const CULT={
 feijao:{n:'Feijão',e:'baixo',dias:6,custo:5,venda:28,t:'Leguminosa: as raízes guardam bactérias que fixam nitrogênio no solo.'},
 milho:{n:'Milho',e:'medio',dias:8,custo:6,venda:40,t:'Planta-mãe das roças indígenas, plantada junto com feijão e abóbora.'},
 abobora:{n:'Abóbora',e:'rasteiro',dias:9,custo:6,venda:38,t:'As folhas largas cobrem o chão, seguram a umidade e abafam o mato.'},
 mandioca:{n:'Mandioca',e:'medio',dias:14,custo:5,venda:60,t:'Domesticada há milhares de anos pelos povos indígenas da Amazônia.'},
 abacaxi:{n:'Abacaxi',e:'baixo',dias:16,custo:10,venda:70,t:'Fruta nativa da América do Sul, aguenta bem o calor.'},
 mamao:{n:'Mamoeiro',e:'alto',dias:12,custo:12,venda:45,perene:6,t:'Cresce rápido e faz sombra para as plantas mais lentas.'},
 banana:{n:'Bananeira',e:'alto',dias:16,custo:20,venda:55,perene:8,t:'Acumula água e matéria orgânica; na agrofloresta é podada para adubar o solo.'},
 cafe:{n:'Café sombreado',e:'medio',dias:20,custo:25,venda:95,perene:12,nv:4,t:'Café plantado à sombra de árvores fica mais saboroso e protege o solo.'}};
const FRUTA_NAT={pitanga:45,jucara:60,inga:35,jatoba:50,baru:70,grumixama:55,araucaria:65};
function agroEstratos(){const e=new Set();for(const i in G.agro.p){const p=G.agro.p[i];if(!p)continue;e.add(p.c==='nat'?(SP[p.sp].g==='P'?'alto':'emergente'):CULT[p.c].e)}return e}
const temIngaAgro=()=>Object.values(G.agro.p).some(p=>p&&p.c==='nat'&&SP[p.sp].benef.despolpa&&p.sp==='inga');
function agroMult(){const n=agroEstratos().size;return 1+(skl('manejo')?.15:.1)*Math.max(0,n-1)+(temIngaAgro()?.1:0)}
/* ---------- pets ---------- */
const PETR={};
/* ---------- habilidades ensinadas por pessoas ---------- */
const SKL={
 leitura:{de:'Seu Tião, o mateiro',n:'Leitura da mata',t:'Você aprende a desviar de urtigas e espinhos e a chegar perto de marimbondos com calma: perde bem menos energia.'},
 ervas:{de:'Dona Benedita, a raizeira',n:'Chás da raizeira',t:'Toda manhã você toma um chá de erva-cidreira: acorda com +10 de energia.'},
 crioulas:{de:'a liderança guarani',n:'Sementes crioulas',t:'Milho, feijão e mandioca crioulos rendem 25% mais na agrofloresta.'},
 manejo:{de:'Mestre Zé, do quilombo',n:'Manejo tradicional',t:'O bônus de consórcio da agrofloresta fica maior.'},
 teste:{de:'a Dra. Ana, da universidade',n:'Teste de germinação',t:'Sementes guardadas perdem 25% menos viabilidade e germinam 3% mais.'}};
const skl=k=>!!(G&&G.skl&&G.skl[k]);
/* ---------- reputação ---------- */
const REPN=[[0,'Desconhecido'],[10,'Conhecido no bairro'],[25,'Respeitado na região'],[45,'Referência regional'],[70,'Viveiro modelo']];
const repNome=(r=G.rep)=>REPN.filter(x=>r>=x[0]).pop()[1];
function mudaRep(n,motivo){const a=repNome();G.rep=clamp(G.rep+n,0,100);const b=repNome();if(motivo)log(`Reputação ${n>0?'+':''}${n}: ${motivo}.`,n>0?'good':'bad');if(a!==b&&n>0){toast(`Reputação: agora você é "${b}"! Mais clientes e preços melhores.`,4500);sfx('nivel')}}
/* ---------- visitantes ---------- */
const QUIZ=[
 ['O que é uma árvore matriz?',['Uma árvore adulta de onde se colhem sementes','A árvore mais alta da mata','Uma muda pronta para venda'],0,'Matrizes são árvores adultas e saudáveis escolhidas para fornecer sementes.'],
 ['Por que colher sementes de muitas matrizes diferentes?',['Para manter a diversidade genética','Porque é mais rápido','Porque as sementes ficam maiores'],0,'Com mais diversidade genética, as mudas resistem melhor a pragas e às mudanças do clima.'],
 ['Qual destas sementes NÃO pode secar?',['Juçara (recalcitrante)','Ipê (ortodoxa)','Angico'],0,'Sementes recalcitrantes, como juçara, pitanga e araucária, morrem quando perdem água.'],
 ['Para que serve lixar a casca do guapuruvu?',['Para a água entrar e a semente germinar','Para deixar a semente bonita','Para matar fungos'],0,'É a quebra de dormência: a casca dura impede a entrada de água.'],
 ['Qual é a árvore nacional do Brasil?',['Pau-brasil','Ipê-amarelo','Araucária'],0,'O pau-brasil deu nome ao país e hoje é uma espécie ameaçada.'],
 ['O que são espécies pioneiras?',['Crescem rápido a pleno sol e abrem caminho para outras','São as árvores mais antigas','Só crescem na sombra'],0,'Pioneiras cobrem o solo depressa e fazem sombra para as não pioneiras.'],
 ['Para que serve a rustificação das mudas?',['Deixar a muda mais forte para o plantio','Fazer a muda crescer mais rápido','Matar as formigas'],0,'Ao sol e com menos água, caule e folhas endurecem e a muda aguenta melhor o campo.'],
 ['Qual animal espalha muitas sementes de palmeiras e árvores com frutos?',['Tucano','Formiga-cortadeira','Minhoca'],0,'Tucanos engolem frutos inteiros e soltam as sementes longe da árvore-mãe.'],
 ['O que é mata ciliar?',['A floresta na beira de rios e nascentes','A mata no alto dos morros','Uma plantação de eucalipto'],0,'Ela protege as margens contra a erosão e ajuda a manter a água limpa.'],
 ['O que é repicagem?',['Passar a plântula da sementeira para o tubete','Cortar galhos da árvore','Regar duas vezes ao dia'],0,'O melhor momento é quando a plântula tem de 2 a 4 folhas.'],
 ['Qual destas é uma abelha nativa sem ferrão?',['Jataí','Abelha-europeia','Marimbondo'],0,'Abelhas sem ferrão polinizam muitas plantas da Mata Atlântica.'],
 ['Quanto resta da Mata Atlântica original?',['Pouco mais de 12%','Cerca de 80%','Metade'],0,'Restam pedaços espalhados, e por isso restaurar é tão importante.'],
 ['O que a agrofloresta mistura?',['Árvores, frutas e roça no mesmo lugar','Só eucalipto','Só capim para o gado'],0,'Como na mata, plantas de vários tamanhos (estratos) crescem juntas e se ajudam.'],
 ['Qual destas plantas foi domesticada pelos povos indígenas?',['Mandioca','Trigo','Soja'],0,'A mandioca foi domesticada há milhares de anos na Amazônia.'],
 ['Por que o ingá é bom na agrofloresta?',['Fixa nitrogênio e aduba o solo','Tem espinhos que protegem a roça','Não precisa de luz'],0,'Leguminosas como o ingá têm bactérias nas raízes que fixam nitrogênio do ar.'],
 ['O que é o RENASEM?',['O registro obrigatório para vender sementes e mudas','Uma praga do viveiro','Um tipo de adubo'],0,'É o Registro Nacional de Sementes e Mudas, do Ministério da Agricultura.'],
 ['Qual destas é uma espécie ameaçada da Mata Atlântica?',['Jequitibá-rosa','Capim-colonião','Eucalipto'],0,'A exploração da madeira deixou poucas matrizes de jequitibá-rosa.'],
 ['O que faz uma muda tombar logo depois de germinar?',['Fungos no substrato encharcado','Sol de manhã','Vento fraco'],0,'O tombamento é causado por fungos que gostam de excesso de água.'],
 ['O que é nucleação na restauração?',['Criar pequenas ilhas de vegetação que atraem a natureza','Plantar uma só espécie','Cortar as árvores velhas'],0,'Ilhas de mudas, galhos e poleiros atraem bichos que trazem novas sementes.'],
 ['Qual ave é símbolo do Brasil?',['Sabiá-laranjeira','Pardal','Pombo'],0,'O sabiá-laranjeira canta muito no começo da primavera.']];
const RAIZ=['A casca da aroeira-pimenteira é usada tradicionalmente em banhos e chás para inflamações.','O chá das folhas da pitangueira é usado tradicionalmente contra diarreia.','A resina e a casca do jatobá são usadas tradicionalmente para tosse e cansaço.','O mulungu é usado tradicionalmente como calmante.'];
const VIS={
 escola:{nome:'Professora Lúcia e a turma',w:3,onde:'viveiro',look:{pele:2,cabelo:3,corcab:1,camisa:4,baixo:2,chapeu:1}},
 mateiro:{nome:'Seu Tião, mateiro',w:2,onde:'mata',look:{pele:3,cabelo:4,corcab:4,camisa:5,baixo:3,chapeu:0}},
 raizeira:{nome:'Dona Benedita, raizeira',w:1,onde:'viveiro',look:{pele:4,cabelo:2,corcab:4,camisa:1,baixo:2,chapeu:2}},
 indigena:{nome:'Liderança guarani da aldeia vizinha',w:1,onde:'viveiro',look:{pele:2,cabelo:1,corcab:1,camisa:2,baixo:2,chapeu:1}},
 quilombola:{nome:'Mestre Zé, do quilombo',w:1,onde:'viveiro',look:{pele:4,cabelo:0,corcab:4,camisa:1,baixo:3,chapeu:0}},
 pesquisadora:{nome:'Dra. Ana, da universidade',w:2,onde:'viveiro',look:{pele:1,cabelo:1,corcab:3,camisa:1,baixo:1,chapeu:1}},
 fiscal:{nome:'Fiscal do órgão ambiental',w:1,onde:'viveiro',look:{pele:0,cabelo:0,corcab:1,camisa:3,baixo:2,chapeu:3}},
 apressado:{nome:'Cliente apressado',w:2,onde:'viveiro',look:{pele:1,cabelo:4,corcab:1,camisa:4,baixo:1,chapeu:1}},
 vizinha:{nome:'Dona Cida, vizinha',w:2,onde:'viveiro',look:{pele:0,cabelo:2,corcab:4,camisa:6,baixo:2,chapeu:2}},
 guarda:{nome:'Guarda-parque',w:1,onde:'mata',look:{pele:2,cabelo:0,corcab:0,camisa:3,baixo:3,chapeu:5}},
 fotografo:{nome:'Fotógrafo de aves',w:1,onde:'viveiro',look:{pele:3,cabelo:0,corcab:1,camisa:1,baixo:2,chapeu:4}},
 mascate:{nome:'Mascate com a carroça',w:1,onde:'viveiro',look:{pele:2,cabelo:0,corcab:0,camisa:5,baixo:4,chapeu:0}}};

/* ---------- dia: galhos, visitante, perigos ---------- */
const petFeliz=id=>!!(G.pets&&G.pets[id]&&G.pets[id].alegria>=50&&G.pets[id].fome>=30);
const decayMult=()=>(tem('secador')?.7:1)*(tem('laboratorio')?.5:1)*(skl('teste')?.75:1)*(petFeliz('gato')?.8:1);
function aplicarDia(){
 const v=SCN.viveiro;for(const o of v.objs)if(o.k==='galho')v.solid[o.y*v.W+o.x]=0;
 v.objs=v.objs.filter(o=>o.k!=='galho'&&o.k!=='npc');
 for(const [x,y] of G.galhos){v.objs.push({k:'galho',x,y,w:1,h:1,act:1});v.solid[y*v.W+x]=1}
 const m=SCN.mata;m.extra=[];
 if(G.visita){const V=VIS[G.visita.tipo],o=V.onde==='mata'?{k:'npc',x:5,y:12,w:1,h:1,act:1,solid:false}:{k:'npc',x:10,y:6,w:1,h:1,act:1,solid:false};(V.onde==='mata'?m.extra:v.objs).push(o)}
 if(!m.perigo){const rng=mulberry(4242);m.perigo=[];let n=0;while(m.perigo.length<16&&n++<3000){const x=1+Math.floor(rng()*(m.W-2)),y=[10,11,12,15,16,17][Math.floor(rng()*6)],i=y*m.W+x;
  if(m.solid[i]||'mnl'.indexOf(m.t[i])<0||(x<8&&y===12)||m.perigo.some(p=>Math.abs(p.x-x)<3&&Math.abs(p.y-y)<2))continue;m.perigo.push({x,y,tipo:rng()<.5?'urtiga':'espinho'})}}
 m.lama=[];if(['chuva','tempestade'].includes(G.clima))for(let i=0;i<5;i++){const x=3+H(G.dia,i)%34;if(Math.abs(x-rioX(13))<3)continue;m.lama.push([x,13+(H(i,G.dia)%2)])}
 aplicarRaras();
}
let perigoUlt=null;
const lamaAqui=()=>scene.lama&&scene.lama.some(l=>Math.abs(G.px-(l[0]+.5))<1.1&&Math.floor(G.py-.1)===l[1]);
function checaPerigo(){
 if(!scene.perigo){perigoUlt=null;return}
 const tx=Math.floor(G.px),ty=Math.floor(G.py-.1),pg=scene.perigo.find(p=>p.x===tx&&p.y===ty),la=!pg&&lamaAqui(),key=pg?'p'+tx+','+ty:la?'lama':null;
 if(key&&key!==perigoUlt){if(pg){const px=PERIGO_TXT[pg.tipo],c=px?Math.max(1,px[1]-(skl('leitura')?2:0)-(pg.tipo==='jararaca'&&tem('botas')?2:0)):skl('leitura')?1:3;G.energia=Math.max(0,G.energia-c*(tem('apito')?1:2));sfx('machuca');juiceEnergia(c*2);toast(px?`${px[0]} −${c*2} de energia.`:pg.tipo==='urtiga'?`Urtiga! Os pelinhos das folhas ardem na pele. −${c*2} de energia.`:`Espinhos de joá-bravo! Olhe onde pisa. −${c*2} de energia.`,3000)}else toast('Lama da chuva: você anda mais devagar aqui.',2200)}
 perigoUlt=key}
function itemMascate(){const c=[...LOJA.ferr,...LOJA.deco,...LOJA.movel].map(x=>ITEM[x[0]]).filter(it=>it.nv<=G.nivel+1&&(it.cat==='deco'||!G.tem[it.id]));return c.length?pick(c).id:null}

/* ---------- agrofloresta ---------- */
function buildAgro(){
 const W=24,H=16,t=[];
 for(let y=0;y<H;y++)for(let x=0;x<W;x++){let c='g';if(x===0||y===0||x===W-1||y===H-1)c='T';t.push(c)}
 const sc={W,H,t,solid:new Uint8Array(W*H),objs:[],nome:'agro',labels:[['▲ VIVEIRO',11.9,1.75],['AGROFLORESTA',6.5,3.75]]},set=(x,y,c)=>{t[y*W+x]=c};
 for(let y=0;y<H-1;y++){set(11,y,'p');set(12,y,'p')}for(let x=2;x<W-2;x++)set(x,8,'p');
 let i=0;for(const y of [5,7,10,12])for(const x of [3,4,5,6,7,8,9,14,15,16,17,18,19,20]){set(x,y,'R');sc.objs.push({k:'agro',i:i++,x,y,w:1,h:1,act:1,solid:false})}
 sc.objs.push({k:'placaagro',x:14,y:2,w:1,h:1,act:1});
 t.forEach((c,j)=>{if(c==='T')sc.solid[j]=1});solidRect(sc,{x:14,y:2,w:1,h:1});
 return sc;
}
function comprarAgro(){
 sheet('Área de agrofloresta'+qb('agro'),`<p>Logo ao lado do viveiro, à esquerda da sementeira, há um terreno à venda. Ali você pode fazer uma agrofloresta: roça, frutas e as árvores nativas do seu viveiro, tudo junto, como numa floresta.</p><p class="sm dim">Quanto mais estratos (rasteiro, baixo, médio, alto e emergente) você misturar, mais rápido tudo cresce. A colheita vira dinheiro.</p>`,
  [{t:'Comprar o terreno · R$ 4.000,00',cls:'y',dis:G.din<4000,f:()=>{gastar(4000);G.agro.comprado=true;log('Comprou a área de agrofloresta.','good');sfx('compra');fecharSheet();entrarCena('agro',AW-1.6,3.9);G.dir='left';toast('Sua agrofloresta! Chegue perto de um canteiro de palha e aperte A.',4500)}}]);
}
function agroInfo(){const e=agroEstratos();
 abrirInfo('Agrofloresta',`<p>Agrofloresta é plantar como a floresta cresce: plantas de vários tamanhos juntas, cada uma no seu andar (estrato). Uma faz sombra, outra cobre o chão, outra aduba o solo. Esse jeito de plantar vem das roças dos povos indígenas e do manejo de quilombolas e agricultores familiares.</p>
 <div class="tags">${Object.entries(ESTR).map(([k,n])=>`<span class="tag ${e.has(k)?'g':''}">${e.has(k)?'✓':'·'} ${n}</span>`).join('')}</div>
 <p class="sm">Velocidade de crescimento agora: <b>${pct(agroMult())}</b>${temIngaAgro()?' (com bônus do ingá, que fixa nitrogênio)':''}. Em dias de calor, sem árvores altas a roça cresce mais devagar.</p>`)}
function abrirAgro(o){const i=o.i,p=G.agro.p[i],crio=k=>skl('crioulas')&&['milho','feijao','mandioca'].includes(k);
 if(!p){
  SHEETFN.plc=ds=>{const k=ds.k,cu=CULT[k];if(G.din<cu.custo||!cansa(3))return;gastar(cu.custo);G.agro.p[i]={c:k,prog:0};ganhaXP(3);fecharSheet();toast(`${cu.n} plantado.`)};
  SHEETFN.pln=ds=>{const l=lote(+ds.id);if(!l||!cansa(3))return;l.qtd--;if(l.qtd<=0)remover(l);G.agro.p[i]={c:'nat',sp:l.sp,prog:0};ganhaXP(5);fecharSheet();toast(`Muda de ${SP[l.sp].nome} plantada.`)};
  const nat=[],vis={};for(const l of prontos())if(!vis[l.sp]){vis[l.sp]=1;nat.push(l)}
  sheet('Plantar na agrofloresta'+qb('agro'),`<p class="sm dim">Misture estratos diferentes: cada estrato a mais faz tudo crescer mais rápido. Não precisa regar: a palha segura a umidade do solo.</p><h3>Roça e frutas</h3><div class="grid">${Object.entries(CULT).map(([k,cu])=>{const lock=cu.nv&&G.nivel<cu.nv;
   return `<div class="card"><h3>${cu.n} <span class="tag">${ESTR[cu.e]}</span>${crio(k)?' <span class="tag g">crioulo</span>':''}</h3><p class="sm">${cu.t}</p><p class="sm dim">Colhe em ${cu.dias} dias${cu.perene?`, depois a cada ${cu.perene}`:''} · vende por ${brl(cu.venda*(crio(k)?1.25:1)*precoMult())}</p>${lock?`<span class="tag">Nível ${cu.nv}</span>`:`<button class="y" data-fn="plc" data-k="${k}" ${G.din<cu.custo?'disabled':''}>Plantar · ${brl(cu.custo)}</button>`}</div>`}).join('')}</div>
  <h3>Mudas nativas do seu viveiro</h3>${nat.length?`<div class="grid">${nat.map(l=>`<div class="card"><h3>${SP[l.sp].nome} <span class="tag">${SP[l.sp].g==='P'?'Alto':'Emergente'}</span></h3><p class="sm dim">${SP[l.sp].g==='P'?'Pioneira: cresce rápido e dá sombra.':'Não pioneira: vira o andar mais alto da floresta.'}${FRUTA_NAT[l.sp]?' Dá frutos para colher.':''}${l.sp==='inga'?' Fixa nitrogênio e aduba o solo.':''}</p><button class="y" data-fn="pln" data-id="${l.id}">Plantar 1 muda</button></div>`).join('')}</div>`:'<p class="sm dim">Sem mudas prontas no viveiro agora. Mudas prontas também podem vir para cá.</p>'}`);return}
 const nome=p.c==='nat'?SP[p.sp].nome:CULT[p.c].n,pronto=p.prog>=1,colhe=p.c==='nat'?!!FRUTA_NAT[p.sp]:true,btns=[];
 if(pronto&&colhe)btns.push({t:'Colher',cls:'y',f:()=>{if(!cansa(2))return;const val=(p.c==='nat'?FRUTA_NAT[p.sp]:CULT[p.c].venda*(crio(p.c)?1.25:1))*precoMult();colheitaAgro(p,val);ganhaXP(6);sfx('venda');
  const per=p.c==='nat'?10:CULT[p.c].perene;if(per){const dias=p.c==='nat'?30:CULT[p.c].dias;p.prog=1-per/dias}else delete G.agro.p[i];log(`Agrofloresta: colheu ${nome} por ${brl(val)}.`,'good');fecharSheet();toast(`Colheu ${nome}: +${brl(val)}`)}});
 btns.push({t:'Arrancar',cls:'r',f:()=>{delete G.agro.p[i];fecharSheet();toast('Canteiro livre.')}});
 sheet(nome,`<p>Estrato: <b>${p.c==='nat'?(SP[p.sp].g==='P'?'Alto':'Emergente'):ESTR[CULT[p.c].e]}</b></p><div class="meter"><i style="width:${Math.round(p.prog*100)}%"></i></div><p class="sm dim">${pronto?(colhe?'Pronto para colher.':'Árvore adulta: dá sombra, segura a umidade e protege o solo.'):'Crescendo. Cresce mais rápido com mais estratos na área.'}</p><p class="sm">${p.c==='nat'?SP[p.sp].dica:CULT[p.c].t}</p>`,btns)}

/* ---------- pets ---------- */
function petsNaCena(){if(!G||!G.pets)return[];const r=[];for(const id in G.pets)if(G.petSeg===id||scene.nome==='viveiro')r.push(id);return r}
function updatePets(dt){for(const id of petsNaCena()){let p=PETR[id];const seg=G.petSeg===id;
  if(!p||p.cena!==scene.nome){p=PETR[id]={x:seg?G.px+.8:rnd(2,9),y:seg?G.py+.3:rnd(5.6,8.6),dir:1,mov:0,alvo:null,t:0,cena:scene.nome,cor:0}}
  p.cor=Math.max(0,p.cor-dt);const vel=id==='tartaruga'?.9:id==='coelho'?3.2:2.6;let tx=null,ty=null;
  if(seg){const d=Math.hypot(G.px-p.x,G.py-p.y);if(d>8){p.x=G.px;p.y=G.py+.4}else if(d>1.4){tx=G.px-(G.px>p.x?.9:-.9);ty=G.py}}
  else{p.t-=dt;if(p.t<=0){p.t=rnd(2,5);p.alvo=Math.random()<.45?null:[clamp(p.x+rnd(-3,3),1.5,10),clamp(p.y+rnd(-1.5,1.5),5.6,8.8)]}if(p.alvo)[tx,ty]=p.alvo}
  if(tx!=null){const dx=tx-p.x,dy=ty-p.y,d=Math.hypot(dx,dy);if(d>.15){const st=Math.min(d,vel*dt*(seg&&d>3?2:1));p.x+=dx/d*st;p.y+=dy/d*st;p.mov=1;if(Math.abs(dx)>.05)p.dir=dx>0?1:-1}else{p.mov=0;p.alvo=null}}else p.mov=0}}
function petObjs(){const r=[];for(const id of petsNaCena()){const p=PETR[id];if(p)r.push({k:'pet',id,x:p.x-.45,y:p.y-.7,w:.9,h:.75,act:1})}return r}
function abrirPet(id){const p=G.pets[id],it=ITEM[id],pr=PETR[id];
 const m=(n,v,c)=>`<div class="row sm" style="flex-wrap:nowrap"><span style="width:64px">${n}</span><div class="meter" style="flex:1"><i style="width:${Math.round(v)}%;background:${c}"></i></div></div>`;
 const humor=p.fome<30?'Está com fome.':p.alegria<40?'Está meio tristinho: brinque e faça carinho.':p.alegria>=75?'Está muito feliz!':'Está bem.';
 const bonus=id==='cachorro'?'Feliz, espanta parte das formigas cortadeiras.':id==='gato'?'Feliz, afasta os ratos e as sementes duram mais no galpão.':'';
 sheet(it.n,`<p class="sm">${it.t}</p>${m('Barriga',p.fome,'#C8843A')}${m('Alegria',p.alegria,'#D8402A')}<p class="sm"><b>${humor}</b> ${bonus}</p>`,[
  {t:'Dar comida · R$ 4',cls:'y',dis:G.din<4,f:()=>{gastar(4);p.fome=Math.min(100,p.fome+45);p.alegria=Math.min(100,p.alegria+5);ganhaXP(2);abrirPet(id)}},
  {t:'Brincar',f:()=>{if(['cachorro','gato'].includes(id)&&!tem('bolinha'))return toast('Compre uma bolinha no catálogo para brincar.');if(!cansa(2))return;p.alegria=Math.min(100,p.alegria+30);ganhaXP(3);if(pr)pr.cor=2.5;abrirPet(id)}},
  {t:'Fazer carinho',f:()=>{if(p.carinho===G.dia)return toast(`${it.n} já ganhou carinho hoje.`);p.carinho=G.dia;p.alegria=Math.min(100,p.alegria+12);if(pr)pr.cor=2.5;fecharSheet();toast(`${it.n} adorou o carinho!`)}},
  {t:G.petSeg===id?'Ficar no viveiro':'Vir comigo',f:()=>{G.petSeg=G.petSeg===id?null:id;fecharSheet()}}])}

/* ---------- visitantes ---------- */
function quizVis(i,ac){const v=G.visita,q=QUIZ[v.q[i]],ord=[0,1,2].sort(()=>Math.random()-.5);
 SHEETFN.resp=ds=>{const ok=+ds.o===q[2],ac2=ac+(ok?1:0),ult=i===2;sfx(ok?'coleta':'erro');
  sheet(ok?'Resposta certa!':'Quase!',`<p>${ok?'Isso mesmo!':`A resposta certa é: <b>${q[1][q[2]]}</b>.`}</p><p>${q[3]}</p>`,[{t:ult?'Terminar':'Próxima pergunta',cls:'y',f:()=>{if(!ult)return quizVis(i+1,ac2);
   v.feito=true;ganhaXP(10*ac2);if(ac2)mudaRep(ac2,'aula para a turma da escola');sheet('Fim da visita',`<p>Você acertou ${ac2} de 3 perguntas.${ac2?` Reputação +${ac2}.`:''}</p><p class="sm dim">Ensinar sobre a natureza também é trabalho do viveiro.</p>`,[{t:'Até logo!',cls:'y',f:()=>fecharSheet()}])}}])};
 sheet(`Pergunta ${i+1} de 3`,`<p class="sm dim">A turma da Professora Lúcia quer saber:</p><p><b>${q[0]}</b></p><div class="grid">${ord.map(o=>`<button data-fn="resp" data-o="${o}">${q[1][o]}</button>`).join('')}</div>`)}
function abrirVisita(){const v=G.visita;if(!v)return;const V=VIS[v.tipo];
 const fala=(html,btns)=>sheet(V.nome,html,btns||[{t:'Até logo!',cls:'y',f:()=>fecharSheet()}]);
 const ensina=(k,txt)=>{G.skl[k]=1;v.feito=true;ganhaXP(15);log(`Aprendeu com ${SKL[k].de}: ${SKL[k].n}.`,'good');sfx('nivel');fala(`${txt}<div class="card"><b>Nova habilidade: ${SKL[k].n}</b><span class="sm">${SKL[k].t}</span></div>`)};
 switch(v.tipo){
  case 'escola':if(v.feito)return fala('<p>"Obrigada! A turma adorou conhecer o viveiro."</p>');
   return fala('<p>"Bom dia! Trouxe a turma do 5º ano para conhecer o viveiro. Você responde umas perguntas das crianças?"</p>',[{t:'Vamos lá!',cls:'y',f:()=>quizVis(0,0)},{t:'Agora não',f:()=>fecharSheet()}]);
  case 'mateiro':if(v.feito)return fala('<p>"A mata ensina quem tem paciência."</p>');
   if(!skl('leitura'))return ensina('leitura','<p>"Ô, moço! Quem anda na mata tem que olhar onde pisa. Urtiga a gente conhece pela folha serrilhada, e marimbondo pelo ninho cinza no galho. Chega devagar, sem abanar a mão, que eles não se assustam."</p>');
   {if(!v.sp)v.sp=pick(IDS.filter(s=>!emSafra(s)&&SP[s].comp!=='recalcitrante'))||'cedro';const sp=v.sp,q=Math.min(400,SP[sp].porM*3);
    return fala(`<p>"Colhi umas sementes de ${SP[sp].nome} lá na serra, onde a safra é noutra época. São ${fmt(q)} sementes, de 8 matrizes. Faço por R$ 90."</p>`,[{t:'Comprar · R$ 90,00',cls:'y',dis:G.din<90,f:()=>{gastar(90);addLote({sp,fase:'sementes',qtd:q,viab:.85,matrizes:8});v.feito=true;log(`Comprou sementes de ${SP[sp].nome} do mateiro.`,'good');fecharSheet();toast('Sementes guardadas no galpão.')}},{t:'Agora não',f:()=>fecharSheet()}])}
  case 'raizeira':{if(!v.f)v.f=pick(RAIZ);const txt=`<p>"Cada planta tem seu uso. ${v.f}"</p><p class="sm dim">Conhecimento tradicional: não substitui orientação médica.</p>`;
   if(v.feito)return fala(txt);if(!skl('ervas'))return ensina('ervas',txt+'<p>"Toma aqui um maço de erva-cidreira. Um chazinho de manhã dá ânimo pro dia."</p>');v.feito=true;ganhaXP(8);return fala(txt)}
  case 'indigena':if(v.feito)return fala('<p>"Que a terra continue dando fruto."</p>');
   if(!skl('crioulas'))return ensina('crioulas','<p>"Nossas roças sempre misturaram muitas plantas: milho, feijão, mandioca, abóbora e árvores, como a própria mata. Estas sementes crioulas passaram de mão em mão por muitas gerações. Plante, guarde e passe adiante."</p>');
   {v.feito=true;const sp=pick(['araucaria','jucara']),q=sp==='araucaria'?60:200;addLote({sp,fase:'sementes',qtd:q,viab:.9,matrizes:10});mudaRep(1,'troca de sementes com a aldeia');
    return fala(`<p>"Trouxe ${sp==='araucaria'?'pinhões da araucária, que alimentam gente e bicho no inverno':'sementes de juçara, palmeira que a mata precisa'}. Ficam de presente."</p><p class="sm">${fmt(q)} sementes guardadas no galpão.</p>`)}
  case 'quilombola':if(v.feito)return fala('<p>"Até a próxima, viveirista."</p>');
   if(!skl('manejo'))return ensina('manejo','<p>"No quilombo a gente planta a roça no meio das árvores há muito tempo. A árvore segura a água, dá sombra e aduba com as folhas que caem. É saber dos mais velhos."</p>');
   v.feito=true;mudaRep(1,'visita do Mestre Zé');ganhaXP(8);return fala('<p>"Os quilombos guardam muitas sementes e muito saber sobre a mata. Conte com a gente quando for restaurar uma área."</p>');
  case 'pesquisadora':if(v.feito)return fala('<p>"Boa pesquisa para nós dois!"</p>');
   if(!skl('teste'))return ensina('teste','<p>"Antes de semear, faça um teste: ponha 100 sementes em papel úmido e conte quantas germinam. Assim você sabe a viabilidade do lote. E guarde as sementes secas e no frio, que duram mais."</p>');
   {v.feito=true;const r=liberadas().filter(s=>!G.rfrut[s]&&emSafra(s));if(r.length){const sp=pick(r);G.rfrut[sp]=true;return fala(`<p>"Passei pela mata hoje cedo e vi a matriz de ${SP[sp].nome} carregada de frutos maduros! Corre lá."</p>`)}
    ganhaXP(8);return fala('<p>"Estamos estudando como as aves espalham sementes. Cada fruto comido pode virar uma árvore bem longe daqui."</p>')}
  case 'fiscal':if(v.feito)return fala('<p>"Até a próxima fiscalização."</p>');v.feito=true;
   if(G.up.renasem){mudaRep(3,'fiscalização aprovada');return fala('<p>"Registro no RENASEM em dia e lotes identificados. Parabéns, está tudo em ordem!"</p>')}
   mudaRep(-2,'viveiro sem registro');return fala('<p>"Para vender mudas, o viveiro precisa estar inscrito no RENASEM, o Registro Nacional de Sementes e Mudas. Regularize na aba Melhorias da Gestão."</p>');
  case 'apressado':{if(v.feito)return fala('<p>"Valeu, até mais!"</p>');const l=prontos()[0];if(!l)return fala('<p>"Não tem muda pronta? Que pena, volto outro dia."</p>');const n=Math.min(30,l.qtd),val=n*precoBalcao(l)*1.5;
   return fala(`<p>"Preciso de ${n} mudas de ${SP[l.sp].nome} agora! Pago a mais pela pressa."</p>`,[{t:`Vender ${n} por ${brl(val)}`,cls:'y',f:()=>{receber(val,n,l.sp);l.qtd-=n;if(l.qtd<=0)remover(l);v.feito=true;ganhaXP(10);mudaRep(1,'cliente apressado atendido');fecharSheet();toast(`+${brl(val)}`)}},{t:'Não posso',f:()=>fecharSheet()}])}
  case 'vizinha':{if(v.feito)return fala('<p>"Passa lá em casa pra um café!"</p>');v.feito=true;const sp=pick(IDS.filter(x=>SP[x].comp!=='recalcitrante')),q=Math.min(300,Math.round(SP[sp].porM*1.5));addLote({sp,fase:'sementes',qtd:q,viab:.8,matrizes:3});mudaRep(1,'boa vizinhança');
   return fala(`<p>"O ${SP[sp].nome} lá do quintal soltou um monte de sementes. Trouxe pra você!"</p><p class="sm">${fmt(q)} sementes guardadas no galpão. Só 3 matrizes: pouca diversidade genética.</p>`)}
  case 'guarda':if(v.feito)return fala('<p>"Cuide bem da mata!"</p>');v.feito=true;ganhaXP(15);mudaRep(1,'conversa com o guarda-parque');
   return fala('<p>"Na época seca, uma fagulha vira incêndio e queima anos de floresta. Nada de fogo perto da mata! E se vir alguém caçando ou tirando filhote de ninho, denuncie: é crime, e esses bichos são os que plantam a floresta."</p>');
  case 'fotografo':if(v.feito)return fala('<p>"Que fotos lindas! Obrigado."</p>');
   if(G.comedouro>0){v.feito=true;G.din+=120;mudaRep(1,'fotos de aves no comedouro');sfx('venda');return fala('<p>"Que comedouro movimentado! Consegui fotografar um sanhaço e uma saíra-sete-cores. Tome R$ 120 pelo lugar."</p>')}
   return fala('<p>"Vim fotografar aves, mas o comedouro está vazio. Coloque frutas e eu volto outro dia."</p>');
  case 'mascate':{if(v.feito)return fala('<p>"Boa sorte com o viveiro!"</p>');const it=ITEM[v.item];if(!it)return fala('<p>"Hoje a carroça está vazia."</p>');const pr=Math.round(it.c*.7);
   return fala(`<p>"Olha só o que eu tenho na carroça: ${it.n}! Na loja sai por ${brl(it.c)}, comigo é ${brl(pr)}. Só hoje!"</p><p class="sm">${it.t}</p>`,[{t:`Comprar · ${brl(pr)}`,cls:'y',dis:G.din<pr,f:()=>{gastar(pr);if(it.cat==='deco')G.dec[it.id]=(G.dec[it.id]||0)+1;else G.tem[it.id]=1;if(it.cat==='movel')aplicarCasa();v.feito=true;sfx('compra');log(`Comprou do mascate: ${it.n}.`,'good');fecharSheet();toast(`${it.n} comprado!`)}},{t:'Agora não',f:()=>fecharSheet()}])}
 }}

/* ---------- música e sons (composições originais, sintetizadas) ---------- */
const AU={ctx:null,on:true,cur:'',step:0,next:0};
try{AU.on=localStorage.getItem('viveiro-som')!=='off'}catch(e){}
const SONGS={
 viveiro:{bpm:112,w:'square',mel:[72,0,72,74,76,0,74,72,74,0,74,76,77,0,76,74,76,0,79,0,77,76,74,72,74,0,71,0,72,0,0,0],bass:[48,43,41,43],pat:[1,0,0,1,0,0,2,0],perc:[1,0,0,1,0,0,1,0]},
 mata:{bpm:78,w:'triangle',mel:[67,0,69,0,72,0,0,0,74,0,72,0,69,0,0,0,67,0,64,0,67,0,69,0,62,0,0,0,0,0,0,0],bass:[43,48,45,43],pat:[1,0,0,0,2,0,0,0],aves:1},
 casa:{bpm:72,w:'triangle',mel:[64,0,67,0,72,0,71,0,69,0,0,0,67,0,0,0,65,0,69,0,72,0,71,0,67,0,0,0,0,0,0,0],bass:[48,45,41,43],pat:[1,0,2,0,1,0,2,0]},
 mini:{bpm:150,w:'square',mel:[72,74,76,72,79,0,76,0,77,76,74,72,74,0,0,0,72,74,76,79,81,0,79,76,74,72,71,74,72,0,0,0],bass:[48,41,43,48],pat:[1,0,0,1,0,0,2,0],perc:[1,0,1,1,0,1,1,0]}};
const n2f=n=>440*Math.pow(2,(n-69)/12);
function nota(f,t,d,w,v){const c=AU.ctx,o=c.createOscillator(),g=c.createGain();o.type=w;o.frequency.value=f;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+.01);g.gain.exponentialRampToValueAtTime(.001,t+d);o.connect(g);g.connect(AU.master);o.start(t);o.stop(t+d+.02)}
function ruido(t,d,v,f){const c=AU.ctx;if(!AU.nb){AU.nb=c.createBuffer(1,Math.floor(c.sampleRate*.5),c.sampleRate);const a=AU.nb.getChannelData(0);for(let i=0;i<a.length;i++)a[i]=Math.random()*2-1}
 const s=c.createBufferSource(),fl=c.createBiquadFilter(),g=c.createGain();s.buffer=AU.nb;fl.type='lowpass';fl.frequency.value=f;g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.001,t+d);s.connect(fl);fl.connect(g);g.connect(AU.master);s.start(t);s.stop(t+d)}
function audioIni(){if(AU.ctx){if(AU.ctx.state==='suspended')AU.ctx.resume();return}try{AU.ctx=new (window.AudioContext||window.webkitAudioContext)();AU.master=AU.ctx.createGain();AU.master.gain.value=AU.on?.5:0;AU.master.connect(AU.ctx.destination);setInterval(tickMusica,60)}catch(e){AU.ctx=null}}
function musicaAlvo(){if(!G)return 'casa';if(!document.getElementById('mg').hidden)return 'mini';return({mata:'mata',casa:'casa'})[scene.nome]||'viveiro'}
function tickMusica(){const c=AU.ctx;if(!c||!AU.on||c.state!=='running')return;const alvo=musicaAlvo();if(alvo!==AU.cur){AU.cur=alvo;AU.step=0;AU.next=c.currentTime+.1}
 const S=SONGS[AU.cur],dur=60/S.bpm/2;if(AU.next<c.currentTime)AU.next=c.currentTime+.05;
 while(AU.next<c.currentTime+.25){const i=AU.step%32,t=AU.next,n=S.mel[i];
  if(n)nota(n2f(n),t,dur*1.6,S.w,S.w==='square'?.045:.09);
  const p=S.pat[i%8];if(p)nota(n2f(S.bass[Math.floor(i/8)]+(p===2?7:0)),t,dur*1.8,'triangle',.13);
  if(S.perc&&S.perc[i%8])ruido(t,.07,.1,i%8===0?300:1600);
  if(S.aves&&Math.random()<.035){const f=2300+Math.random()*1500;nota(f,t,.05,'sine',.025);nota(f*1.26,t+.07,.05,'sine',.025)}
  AU.next+=dur;AU.step++}}
function sfx(k){const c=AU.ctx;if(!c||!AU.on)return;if(typeof somToca==='function'&&somToca(k))return;const t=c.currentTime+.01;
 if(k==='regar')ruido(t,.45,.14,2600);
 else if(k==='coleta'){nota(n2f(76),t,.08,'square',.06);nota(n2f(83),t+.07,.12,'square',.06)}
 else if(k==='venda'){nota(n2f(88),t,.08,'square',.05);nota(n2f(93),t+.08,.22,'square',.05)}
 else if(k==='compra'){nota(n2f(72),t,.08,'triangle',.12);nota(n2f(79),t+.08,.16,'triangle',.12)}
 else if(k==='nivel')[72,76,79,84].forEach((n,i)=>nota(n2f(n),t+i*.09,.18,'square',.06));
 else if(k==='erro')nota(n2f(50),t,.15,'square',.05)}
function alternaSom(){AU.on=!AU.on;try{localStorage.setItem('viveiro-som',AU.on?'on':'off')}catch(e){}audioIni();if(AU.master)AU.master.gain.value=AU.on?.5:0;marcaSom()}
function marcaSom(){const b=document.getElementById('bSom');b.classList.toggle('off',!AU.on);b.setAttribute('aria-label',AU.on?'Desligar som':'Ligar som')}
addEventListener('pointerdown',()=>{if(AU.on)audioIni()},true);addEventListener('keydown',()=>{if(AU.on)audioIni()},true);

function garantir(){
 G.xp=G.xp||0;G.nivel=G.nivel||1;G.pts=G.pts||0;G.hab=G.hab||{};G.tem=G.tem||{};G.dec=G.dec||{};G.spot=G.spot||{};G.rfrut=G.rfrut||{};G.pets=G.pets||{};G.skl=G.skl||{};G.agro=G.agro||{comprado:false,p:{}};G.clima=G.clima||'sol';G.galhos=G.galhos||[];G.comedouro=G.comedouro||0;G.feitos=G.feitos||{};
 G.look=Object.assign({pele:0,cabelo:0,corcab:0,camisa:0,baixo:0,chapeu:0},G.look||{});
 G.pinta=Object.assign({telhado:'vermelho',galpao:'vermelho',toldo:'verde',caminho:'terra'},G.pinta||{});
 garantirExtra();
 aplicarRaras();aplicarCasa();aplicarDeco();aplicarDia();
}
function ganhaXP(n){if(!G||n<=0||G.nivel>=NVMAX)return;G.xp+=Math.round(n);
 while(G.nivel<NVMAX&&G.xp>=xpPara(G.nivel)){G.xp-=xpPara(G.nivel);G.nivel++;G.pts++;G.nivelPend=1;sfx('nivel');log(`Subiu para o nível ${G.nivel}!`,'good');aplicarRaras()}
 if(G.nivel>=NVMAX)G.xp=0}
function desbloqueios(L){const r=[];
 RARAS.filter(s=>SP[s].raro===L).forEach(s=>r.push(`Matriz rara na mata: ${SP[s].nome} (${SP[s].status.toLowerCase()})`));
 for(const cat in LOJA)LOJA[cat].forEach(([id,n,c,nv])=>{if(nv===L)r.push(`${cat==='ferr'?'Na Agropecuária':'No catálogo'}: ${n}`)});
 for(const k in LOOK)LOOK[k].op.forEach(op=>{if(op[3]===L)r.push(`No espelho: ${op[1]}`)});
 for(const g in REF)REF[g].op.forEach(op=>{if(op[3]===L)r.push(`Reforma: ${REF[g].n.toLowerCase()}, ${op[1].toLowerCase()}`)});
 for(const k in HAB)if(HAB[k].nv===L)r.push(`Habilidade: ${HAB[k].n}`);
 desbloqueiosExtra(L,r);
 return r}
function mostrarNivel(){const L=G.nivel;G.nivelPend=0;const d=desbloqueios(L);
 sheet(`Nível ${L}!`,`<p>Você ganhou 1 ponto de habilidade${G.pts>1?` (agora tem ${G.pts})`:''}.</p>${d.length?`<p><b>Desbloqueado agora:</b></p><ul>${d.map(x=>`<li>${x}</li>`).join('')}</ul>`:''}`,[{t:'Escolher habilidade',cls:'y',f:()=>{gTab='nivel';abrirGestao()}},{t:'Depois',f:()=>fecharSheet()}])}
function aplicarRaras(){const sc=SCN.mata;sc.objs=sc.base.concat(sc.raras.filter(o=>G&&G.nivel>=SP[o.sp].raro)).concat(sc.extra||[]);sc.recalc();
 if(G){G.rfrut=G.rfrut||{};for(const s of liberadas())if(G.rfrut[s]==null)G.rfrut[s]=Math.random()<chanceRara()}if(scene===sc)desencalhar()}
function aplicarCasa(){const sc=SCN.casa;sc.objs=sc.todos.filter(o=>!o.item||tem(o.item));sc.recalc();if(scene===sc)desencalhar()}
function aplicarDeco(){const sc=SCN.viveiro;for(const o of sc.objs)if(o.k==='spot')sc.solid[o.y*sc.W+o.x]=G&&G.spot[o.i]?1:0;if(scene===sc)desencalhar()}
function desencalhar(){if(!G||!blocked(G.px,G.py))return;for(const [dx,dy] of [[0,.6],[0,-.6],[.6,0],[-.6,0],[0,1.2],[1.2,0],[-1.2,0],[0,-1.2],[1,1],[-1,1]])if(!blocked(G.px+dx,G.py+dy)){G.px+=dx;G.py+=dy;return}}
const usados=id=>Object.values(G.spot).filter(x=>x===id).length;

/* ---------- casa ---------- */
function entrarCasa(){entrarCena('casa',5.95,7.3);G.dir='up';if(!G.q.casa){G.q.casa=1;toast('Sua casa: cama, espelho e o catálogo de compras no computador.',4000)}}
function acaoMovel(o){
 if(o.m==='cama')return sheetDormir();
 if(o.m==='espelho')return abrirEspelho();
 if(o.m==='mesa')return abrirLoja();
 if(o.m==='estante')return abrirEstante();
 if(o.m==='radio')return toast('Rádio: '+pick(RADIO),6500);
 if(o.m==='filtro')return toast('Água fresquinha do filtro de barro. O barro deixa a água mais fria porque ela evapora pelos poros da talha.',5500);
 if(o.m==='viola'){if(AU.ctx&&AU.on)[67,71,74,79,74,71,67].forEach((n,i)=>nota(n2f(n),AU.ctx.currentTime+i*.16,.4,'triangle',.12));return toast('Você tocou um ponteado na viola caipira. A moda de viola conta a vida no campo.',5000)}
 if(o.m==='aquario')return toast('Lambaris são peixinhos nativos de rios e riachos. Comem insetos, sementes e restos de plantas.',5500);
 if(o.m==='fogao')return abrirCozinha();
 if(o.m==='fogao_antigo'){if(G.cafe)return toast('Você já tomou café hoje.');G.cafe=1;G.energia=Math.min(enMax(),G.energia+25);hud();return toast('Café passado no coador de pano: +25 de energia.')}
}
let lTab='ferr';
function abrirLoja(tab){
 if(tab)lTab=tab;
 SHEETFN.ltab=ds=>abrirLoja(ds.t);
 SHEETFN.buy=ds=>{const it=ITEM[ds.id];if(G.nivel<it.nv||G.din<it.c||(it.cat!=='deco'&&G.tem[it.id]))return;gastar(it.c);
  if(it.cat==='deco'){G.dec[it.id]=(G.dec[it.id]||0)+1;toast(`${it.n} comprado. Coloque num espaço livre do viveiro.`,4000)}else{G.tem[it.id]=1;toast(`${it.n}: comprado!`)}
  if(it.cat==='pets'&&PETS.includes(it.id)){G.pets[it.id]={fome:80,alegria:80};if(!G.petSeg)G.petSeg=it.id;toast(`Seu novo pet chegou: ${it.n}! Mora no viveiro. Chegue perto e aperte A para cuidar.`,4500)}sfx('compra');
  if(it.cat==='movel')aplicarCasa();log(`Comprou: ${it.n} por ${brl(it.c)}.`,'good');hud();abrirLoja()};
 SHEETFN.ref=ds=>{const g=ds.g,k=ds.k,op=REF[g].op.find(o=>o[0]===k),key='ref:'+g+':'+k;
  if(op[2]&&!G.tem[key]){if(G.nivel<(op[3]||1)||G.din<op[2])return;gastar(op[2]);G.tem[key]=1;log(`Reforma: ${REF[g].n.toLowerCase()}, ${op[1].toLowerCase()}.`,'good')}
  G.pinta[g]=k;buildBg();hud();abrirLoja()};
 const tabs=[['ferr','Ferramentas'],['deco','Decoração'],['movel','Móveis'],['pets','Pets'],['ref','Reformas']];
 let body=`<div class="row">${tabs.map(([k,t])=>`<button data-fn="ltab" data-t="${k}" class="${lTab===k?'y':''}">${t}</button>`).join('')}</div><p class="sm">Caixa: <b class="px">${brl(G.din)}</b> · nível ${G.nivel}. Itens mais caros desbloqueiam em níveis mais altos.</p>`;
 if(lTab==='ref')body+=Object.entries(REF).map(([g,r])=>`<h3>${r.n}</h3><div class="row">${r.op.map(([k,nome,c,nv])=>{const own=!c||G.tem['ref:'+g+':'+k],on=G.pinta[g]===k,lock=!own&&G.nivel<(nv||1);
  return `<button class="${on?'y':''}" data-fn="ref" data-g="${g}" data-k="${k}" ${lock||(!own&&G.din<c)?'disabled':''}><i class="sw" style="background:${refCor(g,k)}"></i>${nome}${own?'':lock?` · nível ${nv}`:` · ${brl(c)}`}</button>`}).join('')}</div>`).join('')+'<p class="sm dim">Cada opção é paga uma vez. Depois dá para trocar de graça.</p>';
 else{body+=`<div class="grid">${LOJA[lTab].filter(x=>x[5]===2?(G.dec[x[0]]>0):(!x[5]||lendaFim())).map(([id])=>ITEM[id]).map(it=>{const own=it.cat==='deco'?(G.dec[it.id]||0):G.tem[it.id],lock=G.nivel<it.nv;
  return `<div class="card"><div class="row" style="flex-wrap:nowrap;align-items:flex-start"><canvas class="itc" width="48" height="48" data-it="${it.id}"></canvas><div><h3>${it.n}</h3><p class="sm">${it.t}</p></div></div>${it.cat!=='deco'&&own?'<span class="tag g">Comprado</span>':lock?`<span class="tag">Desbloqueia no nível ${it.nv}</span>`:`<div class="row"><button class="y" data-fn="buy" data-id="${it.id}" ${G.din<it.c?'disabled':''}>Comprar · ${brl(it.c)}</button>${own?`<span class="tag g">${own} comprado${own>1?'s':''}</span>`:''}</div>`}</div>`}).join('')}</div>`;
  if(lTab==='pets')body+='<p class="sm dim">Pets ficam no viveiro. Dê comida, brinque e faça carinho: pet feliz ajuda no trabalho. Animais silvestres, como saguis, papagaios e jabutis, não são pets: eles aparecem sozinhos no comedouro e na mata.</p>';
  if(lTab==='deco')body+='<p class="sm dim">As decorações ficam guardadas até você colocá-las. No viveiro, chegue perto de um + na grama e aperte A.</p>'}
 sheet('Catálogo de compras',body);
}
function abrirEspelho(){
 SHEETFN.look=ds=>{const k=ds.k,i=+ds.i,op=LOOK[k].op[i],key='look:'+k+':'+i;
  if(op[2]&&!G.tem[key]){if(G.nivel<(op[3]||1)||G.din<op[2]){toast('Ainda não dá para comprar.');return}gastar(op[2]);G.tem[key]=1;log(`Comprou: ${op[1]}.`,'good');hud()}
  G.look[k]=i;abrirEspelho()};
 const sec=k=>{const L=LOOK[k];return `<h3>${L.n}</h3><div class="row">${L.op.map((op,i)=>{const own=!op[2]||G.tem['look:'+k+':'+i],lock=!own&&G.nivel<(op[3]||1),on=G.look[k]===i;
  const sw=(k==='cabelo'||k==='chapeu')?'':`<i class="sw" style="background:${swatch(k,op)}"></i>`;
  return `<button class="${on?'y':''}" data-fn="look" data-k="${k}" data-i="${i}" ${lock||(!own&&G.din<op[2])?'disabled':''}>${sw}${op[1]}${own?'':lock?` · nível ${op[3]}`:` · ${brl(op[2])}`}</button>`}).join('')}</div>`};
 sheet('Espelho',`<canvas id="prev" class="prev" width="112" height="36"></canvas><p class="sm dim">Peças com preço são compradas uma vez e ficam no guarda-roupa. Caixa: ${brl(G.din)}.</p>${Object.keys(LOOK).map(sec).join('')}`);
 const cvp=document.getElementById('prev'),c=cvp.getContext('2d');c.imageSmoothingEnabled=false;
 const anim=now=>{if(!document.getElementById('prev'))return;const t=now/1000;R(c,'#C88A4A',0,0,112,36);for(let j=3;j<36;j+=4)R(c,'#A86A34',0,j,112,1);
  ['down','left','right','up'].forEach((d,i)=>{const x=14+i*28,y=32;R(c,'rgba(0,0,0,.25)',x-6,y-2,12,3);comContorno(c,x,y,cc=>drawChar(cc,x,y,d,Math.floor(t*6)%4,G.look,false),'#2A1A0C')});requestAnimationFrame(anim)};
 requestAnimationFrame(anim);
}
function abrirSpot(o){
 const i=o.i,cur=G.spot[i];
 SHEETFN.por=ds=>{const id=ds.id,it=ITEM[id];if((G.dec[id]||0)-usados(id)<=0){if(G.nivel<it.nv||G.din<it.c)return;gastar(it.c);G.dec[id]=(G.dec[id]||0)+1;log(`Comprou: ${it.n}.`,'good')}
  G.spot[i]=id;aplicarDeco();fecharSheet();toast(`${it.n} no lugar!`)};
 SHEETFN.tirar=()=>{delete G.spot[i];aplicarDeco();fecharSheet();toast('Guardado. Dá para colocar em outro lugar.')};
 const lst=LOJA.deco.filter(x=>x[5]===2?(G.dec[x[0]]>0):(!x[5]||lendaFim())).map(([id])=>ITEM[id]).map(it=>{const livre=(G.dec[it.id]||0)-usados(it.id),lock=G.nivel<it.nv;
  return `<div class="card"><div class="row" style="flex-wrap:nowrap;align-items:flex-start"><canvas class="itc" width="48" height="48" data-it="${it.id}"></canvas><div><h3>${it.n}</h3><p class="sm">${it.t}</p></div></div>${livre>0?`<button class="y" data-fn="por" data-id="${it.id}">Colocar aqui (${livre} guardado${livre>1?'s':''})</button>`:lock?`<span class="tag">Desbloqueia no nível ${it.nv}</span>`:`<button data-fn="por" data-id="${it.id}" ${G.din<it.c?'disabled':''}>Comprar e colocar · ${brl(it.c)}</button>`}</div>`}).join('');
 SHEETFN.frutas=()=>{if(G.din<8)return;gastar(8);G.comedouro=3;fecharSheet();toast('Frutas no comedouro por 3 dias: mamão, banana e laranja. Nada de pão ou doce, que faz mal aos bichos.',5500)};
 sheet(cur?ITEM[cur].n:'Espaço livre',`${cur?`<div class="row">${cur==='comedouro'?`<button class="y" data-fn="frutas" ${G.din<8?'disabled':''}>${G.comedouro>0?`Tem frutas por ${G.comedouro} dia(s). Repor`:'Colocar frutas'} · R$ 8</button>`:''}<button data-fn="tirar">Guardar ${ITEM[cur].n.toLowerCase()}</button></div><p class="sm dim">Ou troque por outra decoração:</p>`:'<p class="sm dim">Escolha uma decoração para este espaço. As que você tira ficam guardadas e podem ir para outro lugar.</p>'}<div class="grid">${lst}</div>`);
}

function novo(modo){
 G={v:1,modo,dia:0,din:modo==='dificil'?250:500,energia:60,hora:HORA_INI,rep:5,cena:'viveiro',px:4.5,py:6.6,dir:'down',regador:0,regMax:4,
  lotes:[],nL:1,slots:{canteiro:mkSlots(5,2),bancada:mkSlots(8,3),sol:mkSlots(10,3)},equipe:{},up:{},pedidos:[],nP:1,log:[],coletados:{},balcao:0,q:{},stats:{vendidas:0,receita:0,esp:{}},fim:false,custoDia:0};
 const e=addLote({sp:'embauba',fase:'crescendo',qtd:140,matrizes:14,prog:.6,modo:'sementeira'});G.slots.bancada[0].lote=e.id;G.slots.bancada[0].agua=22;
 const a=addLote({sp:'angico',fase:'pronta',qtd:120,matrizes:13,idade:1});G.slots.sol[0].lote=a.id;G.slots.sol[0].agua=50;
 addLote({sp:'aroeira',fase:'sementes',qtd:900,viab:.86,matrizes:12});
 addLote({sp:'guapuruvu',fase:'sementes',qtd:220,viab:.95,matrizes:12});
 G.pedidos.push({id:G.nP++,cliente:'Paisagista do bairro',itens:[{sp:'angico',qtd:60}],preco:5.2,vence:10});
 G.pedidos.push({id:G.nP++,cliente:'Sítio Boa Vista (CAR)',total:300,minEsp:3,minP:.5,preco:3.6,vence:48});
 log(modo==='dificil'?'Modo difícil: pouco dinheiro e mais pragas. Cada real conta.':'Você herdou um pequeno viveiro de mudas nativas. É agosto, época de coleta de muitas espécies.');
 garantir();
 entrarCena('viveiro',4.5,6.6);
}

/* ---------- mapas ---------- */
const SCN={};
function solidRect(sc,o){for(let y=o.y;y<o.y+o.h;y++)for(let x=o.x;x<o.x+o.w;x++)sc.solid[y*sc.W+x]=1}
const PONTO_VIV={x:34,y:4};
function buildViveiro(){
 const W=50,H=22,t=[],solid=new Uint8Array(W*H);
 for(let y=0;y<H;y++)for(let x=0;x<W;x++){let c='g';if(x===0||y===0||x===W-1||y===H-1)c='T';t.push(c)}
 const set=(x,y,c)=>{t[y*W+x]=c};
 for(let x=1;x<W;x++){set(x,6,'p');set(x,7,'p')}
 for(let y=4;y<6;y++){set(4,y,'p');set(13,y,'p');set(22,y,'p')}
 for(let y=8;y<=20;y++)set(8,y,'p'),set(9,y,'p');
 for(let y=9;y<=20;y++)for(let x=11;x<=21;x++)set(x,y,'S');
 for(let y=9;y<=20;y++)for(let x=23;x<=30;x++)set(x,y,'D');
 for(let y=10;y<=20;y++)for(let x=1;x<=7;x++)set(x,y,'a');
 for(let y=9;y<=20;y++){for(let x=32;x<=39;x++)set(x,y,'S');for(let x=41;x<=48;x++)set(x,y,'Z')} // ampliações (versão 1.2)
 const sc={W,H,t,solid,objs:[],nome:'viveiro'};
 t.forEach((c,i)=>{if(c==='T')solid[i]=1});
 set(W-1,6,'p');set(W-1,7,'p');solid[6*W+W-1]=0;solid[7*W+W-1]=0;
 set(0,8,'p');set(1,8,'p');set(0,9,'p');set(1,9,'p');solid[8*W]=0;solid[9*W]=0; // saída oeste: agrofloresta (1.8.4; antes era pelo sul)
 set(0,6,'p');set(0,7,'p');solid[6*W]=0;solid[7*W]=0; // saída oeste: restinga
 const O=o=>{sc.objs.push(o);if(o.solid!==false)solidRect(sc,o)};
 O({k:'casa',x:2,y:2,w:5,h:3,act:1});
 O({k:'galpao',x:10,y:2,w:7,h:3,act:1});
 O({k:'exped',x:19,y:2,w:7,h:3,act:1});
 O({k:'caixa',x:28,y:2,w:2,h:3});
 O({k:'torneira',x:7,y:9,w:1,h:1,act:1});
 [11,13,15,17,19].forEach((y,i)=>O({k:'slot',a:'canteiro',i,x:2,y,w:4,h:1,act:1}));
 [11,13,15,17].forEach((y,j)=>{O({k:'slot',a:'bancada',i:j*2,x:12,y,w:4,h:1,act:1});O({k:'slot',a:'bancada',i:j*2+1,x:17,y,w:4,h:1,act:1})});
 [11,13,15,17,19].forEach((y,j)=>{O({k:'slot',a:'sol',i:j*2,x:24,y,w:3,h:1,act:1});O({k:'slot',a:'sol',i:j*2+1,x:28,y,w:3,h:1,act:1})});
 [[1,5],[3,5],[6,5],[8,5],[11,5],[16,5],[18,5],[20,5],[24,5],[27,5],[2,8],[4,8],[5,8],[10,8],[22,8],[30,8]].forEach(([x,y],i)=>O({k:'spot',i,x,y,w:1,h:1,act:1,solid:false}));
 // versão 1.2: casa de sombra 2, área de mudas grandes e de árvores em vaso, ponto de ônibus
 [11,13,15,17,19].forEach((y,j)=>{O({k:'slot',a:'bancada',i:8+j*2,x:33,y,w:3,h:1,act:1});O({k:'slot',a:'bancada',i:9+j*2,x:36,y,w:3,h:1,act:1})});
 [10,12,14,16,18].forEach((y,i)=>O({k:'slot',a:'grande',i,x:42,y,w:3,h:1,act:1}));
 [10,13,16,19].forEach((y,i)=>O({k:'slot',a:'arvore',i,x:46,y,w:3,h:2,act:1}));
 O({k:'ponto',x:PONTO_VIV.x,y:PONTO_VIV.y,w:1,h:1,act:1,dyn:1});
 O({k:'amp',amp:'sombra2',x:32,y:10,w:1,h:1,act:1,dyn:1});O({k:'amp',amp:'vasos',x:41,y:10,w:1,h:1,act:1,dyn:1});O({k:'amp',amp:'arvores',x:45,y:10,w:1,h:1,act:1,dyn:1});
 sc.labels=[['CASA',4.5,1.7],['GALPÃO',13.5,1.7],['EXPEDIÇÃO',22.5,1.7],['SEMENTEIRA',4,9.8],['CASA DE SOMBRA',16,8.8],['PLENO SOL',27,8.8],['MATA ►',W-2.6,5.6],['◄ RESTINGA',3.2,5.6],['◄ AGROFLORESTA',4.8,7.7],['SOMBRA 2',36,8.6],['MUDAS GRANDES',45,8.6],['ÔNIBUS',PONTO_VIV.x+.5,2.6]];
 return sc;
}
function mulberry(a){return()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
const rioX=y=>Math.round(25+2.2*Math.sin(y*.42)+Math.sin(y*1.3));
function buildMata(){
 const W=40,H=28,t=[],rng=mulberry(20261030),rint=(a,b)=>a+Math.floor(rng()*(b-a+1));
 for(let y=0;y<H;y++)for(let x=0;x<W;x++){let c='m';const v=Math.sin(x*.37)+Math.sin(y*.41+1.3)+Math.sin((x*.6-y*.5)*.5+2)+(H2(x,y)%100)/180;if(v>.9)c='n';else if(v<-1.2)c='l';if(x===0||y===0||x===W-1||y===H-1)c='T';t.push(c)}
 for(let x=0;x<W-1;x++){t[13*W+x]='p';t[14*W+x]='p'}
 let px0=rioX(1);for(let y=1;y<H-1;y++){const x0=(y===14)?rioX(13):rioX(y);const ponte=y===13||y===14;for(let xx=ponte?x0:Math.min(x0,px0);xx<=(ponte?x0:Math.max(x0,px0))+1;xx++)t[y*W+xx]=(y===13||y===14)?'r':'w';px0=x0}
 const sc={W,H,t,solid:new Uint8Array(W*H),objs:[],nome:'mata'},occ=new Uint8Array(W*H);
 const livre=(x,y,w,h,pad)=>{for(let yy=y-pad;yy<y+h+pad;yy++)for(let xx=x-pad;xx<x+w+pad;xx++){if(xx<1||yy<1||xx>W-2||yy>H-2)return false;const ch=t[yy*W+xx];if(ch==='T'||ch==='p'||ch==='w'||ch==='r'||occ[yy*W+xx])return false}return true};
 const marca=(x,y,w,h,pad)=>{for(let yy=y-pad;yy<y+h+pad;yy++)for(let xx=x-pad;xx<x+w+pad;xx++)if(xx>=0&&yy>=0&&xx<W&&yy<H)occ[yy*W+xx]=1};
 const order=[...IDS,...IDS];
 RARAS.forEach(sp=>{for(let tr=0;tr<900;tr++){const x=rint(15,W-4),y=rint(2,H-4);if(y>=11&&y<=14)continue;if(livre(x,y,2,2,1)){sc.objs.push({k:'arvore',sp,grupo:1,id:sp+'1',rara:1,x,y,w:2,h:2,act:1});marca(x,y,2,2,1);break}}});
 order.forEach((sp,k)=>{const grupo=k<14?1:2;for(let tr=0;tr<900;tr++){let x=rint(2,W-4),y=rint(2,H-4);if(sp==='inga'&&tr<300){y=rint(2,H-4);x=rioX(y)+(rng()<.5?-3:3)}
  if(y>=11&&y<=14)continue;if(livre(x,y,2,2,1)){sc.objs.push({k:'arvore',sp,grupo,id:sp+grupo,x,y,w:2,h:2,act:1});marca(x,y,2,2,1);break}}});
 const tipos=[['grande',2,2,5],['xaxim',1,1,3],['tronco',2,1,2],['pedra',1,1,2]],tot=tipos.reduce((a,x)=>a+x[3],0);
 for(let i=0;i<260;i++){const x=rint(1,W-3),y=rint(1,H-3);const borda=x<=2||x>=W-5||y<=2||y>=H-5;if(!borda||(y>=11&&y<=15))continue;if(livre(x,y,2,2,0)){sc.objs.push({k:'deco',tipo:'grande',x,y,w:2,h:2,v:rint(0,3)});marca(x,y,2,2,0)}}
 for(let i=0;i<500;i++){let r=rng()*tot,tp=tipos[0];for(const x of tipos){r-=x[3];if(r<=0){tp=x;break}}
  const [tipo,w,h]=tp,x=rint(1,W-3),y=rint(1,H-3);if(y+h-1>=12&&y<=15)continue;
  if(livre(x,y,w,h,0)){sc.objs.push({k:'deco',tipo,x,y,w,h,v:rint(0,3)});marca(x,y,w,h,0)}}
 const solidos=()=>{sc.solid.fill(0);t.forEach((c,i)=>{if(c==='T'||c==='w')sc.solid[i]=1});sc.solid[13*W]=0;sc.solid[14*W]=0;for(const o of sc.objs)solidRect(sc,o)};
 for(let it=0;it<20;it++){solidos();const vis=new Uint8Array(W*H),q=[13*W,14*W];q.forEach(i=>vis[i]=1);
  while(q.length){const i=q.pop(),x=i%W,y=(i-x)/W;for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){const nx=x+dx,ny=y+dy;if(nx<0||ny<0||nx>=W||ny>=H)continue;const j=ny*W+nx;if(!vis[j]&&!sc.solid[j]){vis[j]=1;q.push(j)}}}
  const presas=sc.objs.filter(o=>o.k==='arvore'&&![...Array(o.w+2).keys()].some(i=>[o.y-1,o.y+o.h].some(yy=>vis[yy*W+o.x-1+i]))&&![o.x-1,o.x+o.w].some(xx=>[...Array(o.h).keys()].some(j=>vis[(o.y+j)*W+xx])));
  if(!presas.length)break;
  sc.objs=sc.objs.filter(o=>o.k!=='deco'||!presas.some(a=>Math.abs(o.x-a.x)<4&&Math.abs(o.y-a.y)<4))}
 sc.raras=sc.objs.filter(o=>o.rara);sc.base=sc.objs.filter(o=>!o.rara);sc.objs=sc.base;sc.recalc=solidos;solidos();
 sc.labels=[['◄ VIVEIRO',2.4,12.6]];
 return sc;
}
const H2=(x,y)=>((x*73856093)^(y*19349663)^(x*y*83492791))>>>0;

function buildCasa(){
 const W=12,H=9,t=[];
 for(let y=0;y<H;y++)for(let x=0;x<W;x++){let c='F';if(y<2)c='H';if(x===0||x===W-1)c='K';if(y===H-1)c=(x===5||x===6)?'X':'K';t.push(c)}
 const sc={W,H,t,solid:new Uint8Array(W*H),objs:[],nome:'casa',labels:[]};
 sc.todos=[
  {k:'movel',m:'tapete',item:'tapete',x:4,y:5,w:4,h:2,solid:false,chao:1},
  {k:'movel',m:'quadro',item:'quadro',x:2,y:0,w:1,h:1,solid:false},
  {k:'movel',m:'cama',x:1,y:2,w:2,h:3,act:1},
  {k:'movel',m:'espelho',x:4,y:1,w:1,h:2,act:1},
  {k:'movel',m:'mesa',x:7,y:2,w:2,h:1,act:1},
  {k:'movel',m:'radio',item:'radio',x:9,y:2,w:1,h:1,act:1},
  {k:'movel',m:'estante',x:10,y:1,w:1,h:2,act:1}, // versão 1.2: a estante já vem com a casa
  {k:'movel',m:'fogao',item:'fogao',x:10,y:4,w:1,h:2,act:1},
  {k:'movel',m:'poltrona',item:'poltrona',x:8,y:5,w:1,h:1},
  {k:'movel',m:'aquario',item:'aquario',x:1,y:6,w:1,h:1,act:1},
  {k:'movel',m:'samambaia',item:'samambaia',x:10,y:7,w:1,h:1},
  {k:'movel',m:'filtro',item:'filtro',x:3,y:2,w:1,h:1,act:1},
  {k:'movel',m:'viola',item:'viola',x:6,y:1,w:1,h:1,solid:false,act:1}];
 sc.recalc=()=>{sc.solid.fill(0);t.forEach((c,i)=>{if(c==='H'||c==='K')sc.solid[i]=1});for(const o of sc.objs)if(o.solid!==false)solidRect(sc,o)};
 sc.objs=sc.todos.filter(o=>!o.item);sc.recalc();return sc;
}
SCN.viveiro=buildViveiro();SCN.mata=buildMata();SCN.casa=buildCasa();SCN.agro=buildAgro();

/* ---------- desenho ---------- */
const cv=document.getElementById('game'),ctx=cv.getContext('2d');
let SC=2,VW=200,VH=300;
// 1.8.3: cada pixel do jogo vira um número INTEIRO de pixels da tela (k), senão a ampliação sai desigual e os sprites parecem borrados.
// k = zoom em pixels de tela (CSS × devicePixelRatio); o canvas ganha o tamanho exato e é esticado só por esse fator.
function resize(){const w=innerWidth,h=innerHeight,dpr=Math.min(4,devicePixelRatio||1);const scCss=clamp(Math.min(w/(10*TS),h/(8*TS)),2,3);const k=Math.max(2,Math.round(scCss*dpr));SC=k/dpr;
 VW=Math.ceil(w*dpr/k);VH=Math.ceil(h*dpr/k);cv.width=VW;cv.height=VH;cv.style.width=(VW*k/dpr)+'px';cv.style.height=(VH*k/dpr)+'px';ctx.imageSmoothingEnabled=false}
addEventListener('resize',resize);resize();
const H=(x,y)=>((x*73856093)^(y*19349663)^(x*y*83492791))>>>0;
function R(c,col,x,y,w,h){c.fillStyle=col;c.fillRect(x,y,w,h)}
function chaoMata(c,X,Y,h){
 if(h%23===1){for(let i=0;i<4;i++){R(c,'#2E7A2A',X+3+i,Y+12-i,1,1);R(c,'#2E7A2A',X+11-i,Y+12-i,1,1)}R(c,'#3E9A34',X+7,Y+7,1,6);R(c,'#3E9A34',X+5,Y+9,5,1)}
 else if(h%29===2){R(c,'#3E8A3A',X+4,Y+8,1,5);R(c,'#3E8A3A',X+10,Y+8,1,5);R(c,'#4E9A44',X+6,Y+6,1,6);R(c,'#4E9A44',X+8,Y+6,1,6);R(c,'#4E9A44',X+5,Y+11,6,2);R(c,'#D8402A',X+7,Y+10,2,2)}
 else if(h%31===3){R(c,'#F4EFE0',X+9,Y+12,1,2);R(c,'#C8402A',X+8,Y+11,3,1);R(c,'#F4EFE0',X+12,Y+13,1,1);R(c,'#E8A040',X+11,Y+12,3,1)}
}
function drawTile(c,ch,x,y){
 const X=x*TS,Y=y*TS,h=H(x,y),a=h%11+1,b=(h>>4)%11+2;
 const tufo=(dk)=>{R(c,dk,X+a,Y+b,1,2);R(c,dk,X+a+2,Y+b-1,1,3);R(c,dk,X+a+4,Y+b,1,2)};
 switch(ch){
  case 'g':R(c,'#78C850',X,Y,TS,TS);if(h%3===0)tufo('#4E9A34');if(h%4===1)R(c,'#A8E070',X+(h>>3)%14,Y+(h>>7)%14,1,1);if(h%5===2)R(c,'#5AAE3E',X+(h>>2)%13,Y+(h>>9)%13,2,1);if(h%37===0){R(c,'#FFFFFF',X+6,Y+6,3,3);R(c,'#F2C230',X+7,Y+7,1,1)}if(h%53===0){R(c,'#F06A8A',X+9,Y+4,2,2);R(c,'#FFF4D6',X+9,Y+4,1,1)}break;
  case 'm':R(c,'#5AAE44',X,Y,TS,TS);chaoMata(c,X,Y,h);if(h%3===0)tufo('#3A8030');if(h%4===1)R(c,'#7CC85A',X+(h>>3)%14,Y+(h>>7)%14,1,1);if(h%19===0){R(c,'#9A6A3A',X+(h>>2)%12,Y+(h>>5)%12,3,2);R(c,'#B8844A',X+(h>>2)%12,Y+(h>>5)%12,1,1)}if(h%71===0){R(c,'#F4EFE0',X+5,Y+9,3,1);R(c,'#D8402A',X+5,Y+8,3,1);R(c,'#F4EFE0',X+6,Y+10,1,2)}break;
  case 'p':{const cam=scene&&scene.nome==='viveiro'&&G&&G.pinta?G.pinta.caminho:'terra';
   if(cam==='cascalho'){R(c,'#B8B4A8',X,Y,TS,TS);for(let k=0;k<12;k++){const hh=H(x*9+k,y*5+k);R(c,['#8A8678','#D8D4C8','#9A968A'][k%3],X+hh%15,Y+(hh>>5)%15,2,1)}break}
   if(cam==='pedra'){R(c,'#F0ECE0',X,Y,TS,TS);for(let i=0;i<TS;i++){const yy=Math.round(5+2*Math.sin((x*TS+i)/16*Math.PI*2));R(c,'#4A4A48',X+i,Y+yy,1,1);R(c,'#4A4A48',X+i,Y+yy+8,1,1)}for(let k=0;k<6;k++){const hh=H(x*3+k,y*11+k);R(c,'#D0CCC0',X+hh%15,Y+(hh>>5)%15,1,1)}break}}
   R(c,'#E8CC90',X,Y,TS,TS);if(h%2===0){R(c,'#B8945C',X+a,Y+b,3,2);R(c,'#F8E4B8',X+a,Y+b,1,1)}if(h%5===0)R(c,'#D4B47A',X+(h>>3)%13,Y+(h>>6)%13,2,1);if(h%7===0)R(c,'#C8A468',X+(h>>5)%14,Y+(h>>8)%14,1,1);break;
  case 'S':R(c,'#98A484',X,Y,TS,TS);for(let k=0;k<4;k++){const hh=H(x*4+k,y*3+k);R(c,hh%2?'#7A8668':'#B8C2A2',X+hh%15,Y+(hh>>5)%15,1,1)}break;
  case 'D':R(c,'#B87A40',X,Y,TS,TS);for(let j=1;j<16;j+=4){R(c,'#8E5428',X,Y+j,TS,1);R(c,'#D09460',X,Y+j+1,TS,1)}if(h%3===0)R(c,'#7A4A22',X+a,Y+b,2,1);break;
  case 'a':R(c,'#CCA468',X,Y,TS,TS);if(h%2===0)R(c,'#A88048',X+a,Y+b,2,1);if(h%3===0)R(c,'#E4C48A',X+(h>>3)%14,Y+(h>>6)%14,1,1);break;
  case 'n':R(c,'#4A9A3A',X,Y,TS,TS);if(h%3===0)tufo('#2E6A26');if(h%5===1)R(c,'#62B04A',X+(h>>3)%14,Y+(h>>7)%14,1,1);chaoMata(c,X,Y,h);break;
  case 'l':R(c,'#5AA442',X,Y,TS,TS);for(let k=0;k<5;k++){const hh=H(x*5+k,y*7+k);R(c,['#9A6A3A','#B8844A','#7A5030','#C8A050'][k%4],X+hh%14,Y+(hh>>5)%14,2+(k%2),1)}chaoMata(c,X,Y,h);break;
  case 'w':{R(c,'#3A7AC8',X,Y,TS,TS);const sc2=scene,W2=sc2.W,ti=y*W2+x,agua=i=>'wr'.includes(sc2.t[i]);if(!agua(ti-1)){R(c,'#2A5A3A',X,Y,2,TS);R(c,'#8A6A3A',X+2,Y,1,TS)}if(!agua(ti+1)){R(c,'#2A5A3A',X+TS-2,Y,2,TS);R(c,'#8A6A3A',X+TS-3,Y,1,TS)}
   for(let k=0;k<3;k++){const hh=H(x+k,y*3+k);R(c,'#8AC8F0',X+3+hh%8,Y+(hh>>4)%14,4,1)}if(h%4===0)R(c,'#D8F0FF',X+6,Y+5,2,1);break}
  case 'r':R(c,'#3A7AC8',X,Y,TS,TS);R(c,'#5A3414',X,Y,TS,TS);for(let j=0;j<TS;j+=4){R(c,'#A86A34',X,Y+j,TS,3);R(c,'#C8884A',X,Y+j,TS,1)}R(c,'#3A2412',X,Y,TS,1);break;
  case 'F':R(c,'#C8884A',X,Y,TS,TS);for(let j=3;j<TS;j+=4){R(c,'#A86A34',X,Y+j,TS,1);R(c,'#8A5228',X+((x*7+j*5+y*3)%14),Y+j-3,1,3)}R(c,'#D89A5A',X+(h%12),Y+1+(h>>3)%2*4,3,1);break;
  case 'H':if(y===0){R(c,'#F0DCA8',X,Y,TS,TS);R(c,'#4A2A10',X,Y,TS,3);R(c,'#7A4A22',X,Y+3,TS,1);for(let i=2;i<TS;i+=6)R(c,'#E4CC94',X+i,Y+4,2,12)}else{R(c,'#F0DCA8',X,Y,TS,8);for(let i=2;i<TS;i+=6)R(c,'#E4CC94',X+i,Y,2,8);R(c,'#7A4A22',X,Y+8,TS,2);R(c,'#A86A34',X,Y+10,TS,6);for(let i=3;i<TS;i+=5)R(c,'#8A5228',X+i,Y+10,1,6);R(c,'#5A3414',X,Y+15,TS,1)}break;
  case 'K':R(c,'#3A2412',X,Y,TS,TS);R(c,'#5A3414',X+2,Y,TS-4,TS);R(c,'#7A4A22',X+3,Y,1,TS);break;
  case 'X':R(c,'#C8884A',X,Y,TS,TS);R(c,'#8A3A2A',X,Y+1,TS,11);R(c,'#B8542A',X,Y+3,TS,7);for(let i=1;i<TS;i+=4)R(c,'#E8C060',X+i,Y+6,2,1);R(c,'#3A2412',X,Y+13,TS,3);break;
  case 'R':R(c,'#7A5A34',X,Y,TS,TS);R(c,'#5A3E22',X,Y+14,TS,2);R(c,'#5A3E22',X,Y,1,TS);for(let k=0;k<9;k++){const hh=H(x*7+k,y*3+k);R(c,['#C8A050','#E8C870','#9A7440'][k%3],X+1+hh%12,Y+(hh>>5)%13,3+(k%2),1)}break;
  case 'b':R(c,'#5AAE44',X,Y,TS,TS);R(c,'rgba(0,0,0,.18)',X+2,Y+13,12,3);R(c,'#1C3A14',X+2,Y+2,12,12);R(c,'#1C3A14',X+1,Y+4,14,8);R(c,'#3A8030',X+3,Y+3,10,10);R(c,'#3A8030',X+2,Y+5,12,6);R(c,'#5AAE44',X+4,Y+4,6,4);R(c,'#8AD068',X+5,Y+4,2,1);R(c,'#2E6A28',X+3,Y+11,10,1);break;
  case 'T':{R(c,scene&&scene.nome==='mata'?'#5AAE44':'#78C850',X,Y,TS,TS);R(c,'#1C3A14',X+6,Y+10,5,6);R(c,'#7A4A22',X+7,Y+10,3,6);R(c,'#5A3414',X+7,Y+10,1,6);
   R(c,'#1C3A14',X+1,Y,14,12);R(c,'#1C3A14',X,Y+2,16,8);R(c,'#3E8A34',X+2,Y+1,12,10);R(c,'#3E8A34',X+1,Y+3,14,6);R(c,'#2E6A28',X+2,Y+8,12,2);R(c,'#6CBF4A',X+4,Y+2,5,2);R(c,'#6CBF4A',X+3,Y+4,2,2);R(c,'#A0E070',X+5,Y+2,2,1);break}
  default:drawTileExtra(c,ch,x,y,X,Y,h,a,b);
 }
}
function drawBuilding(c,o){
 const X=o.x*TS,Y=o.y*TS,W=o.w*TS,Hh=o.h*TS,P=paleta();
 const janela=(x,y)=>{R(c,'#4E9A3C',x-3,y,3,11);R(c,'#4E9A3C',x+14,y,3,11);R(c,'#7A4A22',x,y,14,11);R(c,'#9AD8F0',x+1,y+1,12,9);R(c,'#D8F4FF',x+2,y+2,3,2);R(c,'#7A4A22',x+6,y+1,2,9);R(c,'#7A4A22',x+1,y+5,12,1);R(c,'#7A4A22',x-1,y+11,16,3);R(c,'#D8402A',x+1,y+10,2,2);R(c,'#F2C230',x+5,y+10,2,2);R(c,'#F06A8A',x+9,y+10,2,2)};
 if(o.k==='casa'){R(c,'#F0D8A8',X+3,Y+18,W-6,Hh-18);for(let j=Y+21;j<Y+Hh;j+=4)R(c,'#D8BC88',X+3,j,W-6,1);
  R(c,'#9A8A80',X+W-20,Y-6,8,12);R(c,'#6A5A50',X+W-21,Y-7,10,2);
  R(c,P.tel[0],X,Y+2,W,17);for(let r=0;r<4;r++)for(let i=(r%2)*4;i<W;i+=8)R(c,P.tel[1],X+i,Y+5+r*4,5,1);R(c,P.tel[2],X+2,Y+3,W-4,1);R(c,P.tel[3],X,Y+18,W,2);
  janela(X+10,Y+24);janela(X+W-24,Y+24);
  R(c,'#8A5228',X+W/2-7,Y+Hh-19,14,19);R(c,'#6A3A1A',X+W/2-5,Y+Hh-17,4,7);R(c,'#6A3A1A',X+W/2+1,Y+Hh-17,4,7);R(c,'#6A3A1A',X+W/2-5,Y+Hh-8,10,6);R(c,'#F2C230',X+W/2+4,Y+Hh-10,2,2)}
 else if(o.k==='galpao'){R(c,P.gal[0],X+3,Y+16,W-6,Hh-16);for(let i=X+6;i<X+W-4;i+=6)R(c,P.gal[1],i,Y+18,1,Hh-18);
  R(c,'#F4EFE0',X+3,Y+16,W-6,2);R(c,'#F4EFE0',X+3,Y+16,2,Hh-16);R(c,'#F4EFE0',X+W-5,Y+16,2,Hh-16);
  R(c,'#5A4A44',X,Y,W,17);for(let r=0;r<3;r++)R(c,'#7A6A60',X,Y+3+r*5,W,1);R(c,'#8A7A70',X+2,Y+1,W-4,1);
  const dx=X+W/2-15,dy=Y+Hh-24;R(c,'#F4EFE0',dx,dy,30,24);R(c,P.gal[1],dx+2,dy+2,12,22);R(c,P.gal[1],dx+16,dy+2,12,22);
  for(let i=0;i<22;i++){const k=Math.floor(i*12/22);R(c,'#F4EFE0',dx+2+k,dy+2+i,2,1);R(c,'#F4EFE0',dx+12-k,dy+2+i,2,1);R(c,'#F4EFE0',dx+16+k,dy+2+i,2,1);R(c,'#F4EFE0',dx+26-k,dy+2+i,2,1)}
  R(c,'#F4EFE0',X+W/2-6,Y+18,12,4);R(c,'#3A2A1A',X+W/2-4,Y+19,8,2);
  for(const sx of [X+8,X+18,X+W-26]){R(c,'#D8C08A',sx,Y+Hh-9,8,9);R(c,'#B89A60',sx,Y+Hh-9,8,1);R(c,'#7A5A30',sx+3,Y+Hh-10,2,2);R(c,'#7A5A30',sx+2,Y+Hh-5,4,1)}}
 else if(o.k==='exped'){R(c,'#E8C48A',X+2,Y+16,60,Hh-16);for(let j=Y+19;j<Y+Hh;j+=4)R(c,'#D0A86E',X+2,j,60,1);
  R(c,P.tol[0],X,Y,64,9);R(c,P.tol[1],X+1,Y+1,62,1);for(let i=0;i<64;i+=8){R(c,(i/8)%2?'#F4EFE0':P.tol[2],X+i,Y+9,8,7);R(c,(i/8)%2?'#F4EFE0':P.tol[2],X+i+1,Y+16,6,2)}
  R(c,'#F2C230',X+12,Y+20,40,8);c.fillStyle='#4A2A10';c.font='7px Silkscreen, monospace';c.textAlign='left';c.fillText('MUDAS',X+19,Y+27);
  R(c,'#C8873E',X+4,Y+Hh-16,56,2);R(c,'#9A6230',X+4,Y+Hh-14,56,6);
  for(const bx of [X+6,X+20,X+42]){R(c,'#B8742E',bx,Y+Hh-8,12,8);R(c,'#8A5228',bx,Y+Hh-5,12,1);for(let i=0;i<3;i++){R(c,'#3E8A34',bx+1+i*4,Y+Hh-12,3,4);R(c,'#6CBF4A',bx+2+i*4,Y+Hh-12,1,1)}}
  const tx=X+68,ty=Y+12;R(c,'#2B5FA8',tx,ty+8,40,20);R(c,'#4A8AD8',tx,ty+8,40,2);R(c,'#3A77C8',tx+26,ty+2,15,18);R(c,'#9AD0F5',tx+29,ty+5,9,7);R(c,'#D8F4FF',tx+30,ty+6,3,2);R(c,'#F2C230',tx+39,ty+18,2,2);
  R(c,'#222',tx+4,ty+26,9,8);R(c,'#222',tx+28,ty+26,9,8);R(c,'#999',tx+7,ty+29,3,3);R(c,'#999',tx+31,ty+29,3,3);
  for(let i=0;i<5;i++){R(c,'#2E6A28',tx+2+i*5,ty+2,4,6);R(c,'#6CBF4A',tx+3+i*5,ty+2,2,2)}}
 else if(o.k==='caixa'){R(c,'#7A4A22',X+3,Y+20,3,28);R(c,'#7A4A22',X+W-6,Y+20,3,28);R(c,'#7A4A22',X+3,Y+34,W-6,2);
  R(c,'#5A3414',X+1,Y+2,W-2,2);R(c,'#9A6230',X,Y+4,W,18);for(let i=X+3;i<X+W;i+=4)R(c,'#86522A',i,Y+4,1,18);R(c,'#5A3A1A',X,Y+8,W,2);R(c,'#5A3A1A',X,Y+17,W,2)}
 else if(o.k==='torneira'){R(c,'#7A4A22',X+6,Y+3,4,13);R(c,'#9A9A9A',X+2,Y+3,8,3);R(c,'#C8C8C8',X+2,Y+3,8,1);R(c,'#D8402A',X+7,Y+1,3,2);R(c,'#4FA3E0',X+2,Y+7,2,4);R(c,'#4FA3E0',X,Y+13,7,2);R(c,'#9AD8F0',X+1,Y+13,2,1)}
}
const OUT=new Map();
function hex(h){const n=parseInt(h.slice(1),16);return[n>>16&255,n>>8&255,n&255]}
function addOutline(c,w,h,col){const im=c.getImageData(0,0,w,h),d=im.data,S=i=>d[i*4+3]>=200,add=[];
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=y*w+x;if(S(i))continue;if((x>0&&S(i-1))||(x<w-1&&S(i+1))||(y>0&&S(i-w))||(y<h-1&&S(i+w)))add.push(i)}
 const [r,g,b]=hex(col);for(const i of add){d[i*4]=r;d[i*4+1]=g;d[i*4+2]=b;d[i*4+3]=255}c.putImageData(im,0,0)}
function outlined(w,h,fn,col){const cv2=document.createElement('canvas');cv2.width=w;cv2.height=h;const c=cv2.getContext('2d',{willReadFrequently:true});c.imageSmoothingEnabled=false;fn(c);addOutline(c,w,h,col);return cv2}
const SCR=document.createElement('canvas');SCR.width=48;SCR.height=40;const SCX=SCR.getContext('2d',{willReadFrequently:true});
function comContorno(c,ax,ay,fn,col){SCX.clearRect(0,0,48,40);SCX.save();SCX.translate(24-ax,32-ay);fn(SCX);SCX.restore();addOutline(SCX,48,40,col);c.drawImage(SCR,ax-24,ay-32)}
const FOLHA={grumixama:['simples','#2A6A36'],jacaranda:['bipinada','#3E8A44'],brauna:['pinada','#3A7A3A'],jequitiba:['simples','#2F6E3A'],peroba:['simples','#3A7040'],sassafras:['simples','#2E6A38'],imbuia:['simples','#2C5E3A'],ipe:['palmada','#4E9A3E'],aroeira:['pinada','#3F8A3A'],guapuruvu:['bipinada','#7CC45A'],jatoba:['bifoliolada','#2F7A3A'],jucara:['palmeira','#4C8A3C'],pitanga:['simples','#3A8A44'],embauba:['lobada','#8FB38A'],angico:['bipinada','#5AA048'],paubrasil:['bipinada','#3E8A3A'],araucaria:['acicular','#2F6B3A'],cedro:['pinada','#4A9A48'],mulungu:['trifoliolada','#5B9A42'],inga:['pinada','#3F9A4A'],baru:['pinada','#44903E']};
const FLOR={ipe:{m:[6,7,8],cor:'#F2C230'},guapuruvu:{m:[8,9,10],cor:'#F2C230'},paubrasil:{m:[8,9,10],cor:'#F5D02E'},mulungu:{m:[5,6,7,8],cor:'#E8402A'}};
const SEMCOR={grumixama:'#6A4A2A',jacaranda:'#4A2A1A',brauna:'#5A3A22',jequitiba:'#7A4A2A',peroba:'#8A6A40',sassafras:'#3A2A1A',imbuia:'#3A2418',ipe:'#8A6A3A',aroeira:'#7A2A20',guapuruvu:'#8A6A40',jatoba:'#6A2A1A',jucara:'#5A3A2A',pitanga:'#D8D0A0',embauba:'#5A3A22',angico:'#6A4A2A',paubrasil:'#8A5A30',araucaria:'#8A3A1A',cedro:'#7B5A3A',mulungu:'#8A2A1A',inga:'#7AA040',baru:'#7A4A2A'};
function drawPlant(c,x,y,stage,sp,t){drawMuda(c,x,y,sp,stage)}
function drawMuda(c,x,y,sp,stage){
 if(stage<2)return drawMudaRaw(c,x,y,sp,stage);
 const k='M|'+sp+'|'+stage;let im=OUT.get(k);if(!im){im=outlined(16,24,cc=>drawMudaRaw(cc,8,20,sp,stage),'#24461A');OUT.set(k,im)}c.drawImage(im,x-8,y-20)}
function drawMudaRaw(c,x,y,sp,stage){
 const [tipo,f]=FOLHA[sp],lt='rgba(255,255,255,.28)';
 if(stage===0){R(c,SEMCOR[sp],x,y,2,1);return}
 if(stage===1){if(tipo==='palmeira'||tipo==='acicular'){R(c,f,x,y-3,1,3)}else{R(c,'#8A9A5A',x,y-1,1,2);R(c,'#7CCB5A',x-2,y-2,2,1);R(c,'#7CCB5A',x+1,y-2,2,1)}return}
 const h=Math.round(stage*1.5),top=y-h,big=stage>=5;
 if(tipo==='palmeira'){R(c,'#6F8A4A',x,y-2,1,2);const n=big?3:2;for(let i=0;i<n;i++){const yy=y-2-i*2;R(c,f,x-1-i,yy-2-i,1,3+i);R(c,f,x+1+i,yy-2-i,1,3+i)}R(c,f,x,y-h,1,h-2);return}
 if(tipo==='acicular'){R(c,'#6B4A32',x,top,1,h);for(let i=1;i<h;i+=2){const w=Math.min(3,1+Math.floor((h-i)/3));R(c,f,x-w,top+i,w,1);R(c,f,x+1,top+i,w,1)}R(c,f,x,top-1,1,1);return}
 R(c,'#5A7A3A',x,top,1,h);
 if(tipo==='pinada'){const n=Math.min(4,Math.floor(stage/2)+1);for(let i=0;i<n;i++){R(c,f,x-2,top+1+i*2,2,1);R(c,f,x+1,top+1+i*2,2,1)}R(c,f,x,top-1,1,2);if(sp==='aroeira'&&big)R(c,'#7A3A2A',x,top-1,1,1)}
 else if(tipo==='bipinada'){const w=big?3:2;for(let j=0;j<Math.min(h,6);j++)for(let i=-w;i<=w;i++)if((i+j)%2===0&&i!==0)R(c,f,x+i,top+j,1,1);R(c,lt,x-1,top,1,1);if(sp==='paubrasil')R(c,'#3A2414',x+1,top+h-2,1,1)}
 else if(tipo==='bifoliolada'){R(c,f,x-3,top,3,2);R(c,f,x+1,top,3,2);if(big){R(c,f,x-3,top+3,3,2);R(c,f,x+1,top+3,3,2)}R(c,lt,x-3,top,1,1)}
 else if(tipo==='trifoliolada'){R(c,f,x-1,top-2,3,2);R(c,f,x-3,top,2,2);R(c,f,x+2,top,2,2);if(big){R(c,f,x-3,top+3,2,1);R(c,f,x+2,top+3,2,1)}}
 else if(tipo==='palmada'){R(c,f,x,top-2,1,2);R(c,f,x-2,top-1,1,2);R(c,f,x+2,top-1,1,2);R(c,f,x-3,top+1,2,1);R(c,f,x+2,top+1,2,1);if(big){R(c,f,x-2,top+3,2,1);R(c,f,x+1,top+4,2,1)}}
 else if(tipo==='lobada'){const w=big?4:3;R(c,f,x-w,top,w*2+1,2);R(c,'#D5E3D0',x-w,top+2,w*2+1,1);R(c,f,x-w+1,top-1,1,1);R(c,f,x+w-1,top-1,1,1);R(c,f,x,top-1,1,1)}
 else{R(c,f,x-2,top,2,1);R(c,f,x+1,top,2,1);R(c,big?'#B0432C':f,x,top-1,1,1);if(big){R(c,f,x-2,top+3,2,1);R(c,f,x+1,top+3,2,1)}}
}
function drawSemente(c,x,y,sp){
 const k=SEMCOR[sp],hl='rgba(255,255,255,.35)';
 switch(sp){
  case 'ipe':R(c,'#E8DCC0',x,y+3,10,4);R(c,'#CFC0A0',x,y+5,10,1);R(c,k,x+3,y+3,4,4);break;
  case 'cedro':R(c,'#C9A878',x+2,y+4,8,3);R(c,k,x,y+3,3,4);break;
  case 'guapuruvu':R(c,'#E0D2B0',x+5,y+1,4,8);R(c,k,x+1,y+2,5,7);R(c,hl,x+2,y+3,1,2);break;
  case 'aroeira':R(c,k,x+1,y+2,3,3);R(c,k,x+5,y+4,3,3);R(c,k,x+2,y+6,3,3);break;
  case 'jatoba':R(c,k,x+2,y,6,9);R(c,k,x+1,y+1,8,7);R(c,hl,x+3,y+2,2,2);break;
  case 'jucara':R(c,k,x+2,y+2,6,6);R(c,'#7A5A3A',x+3,y+3,1,1);R(c,'#7A5A3A',x+6,y+5,1,1);R(c,hl,x+3,y+2,2,1);break;
  case 'pitanga':R(c,k,x+2,y+2,6,6);R(c,'#B8B080',x+5,y+2,1,6);break;
  case 'embauba':for(let i=0;i<9;i++)R(c,k,x+1+(i*7)%8,y+1+(i*5)%8,1,1);break;
  case 'angico':R(c,'#8A6A4A',x+1,y+1,8,8);R(c,k,x+2,y+2,6,6);R(c,hl,x+3,y+3,1,1);break;
  case 'paubrasil':R(c,k,x+2,y+2,6,7);R(c,hl,x+3,y+3,2,1);break;
  case 'araucaria':R(c,k,x+3,y+1,4,8);R(c,'#C9A070',x+4,y,2,2);R(c,hl,x+4,y+3,1,3);break;
  case 'mulungu':R(c,k,x+2,y+3,6,4);R(c,k,x+3,y+2,4,6);R(c,'#111',x+2,y+5,2,1);break;
  case 'inga':R(c,k,x+2,y+1,6,8);R(c,'#5A8030',x+5,y+1,1,8);break;
  case 'baru':R(c,k,x+3,y,4,10);R(c,k,x+2,y+2,6,6);R(c,hl,x+3,y+2,1,3);break;
  case 'grumixama':R(c,k,x+2,y+2,6,6);R(c,hl,x+3,y+3,2,1);break;
  case 'jacaranda':R(c,'#C8A870',x,y+2,10,5);R(c,k,x+3,y+3,4,3);break;
  case 'brauna':R(c,'#D8C098',x,y+3,10,4);R(c,k,x+1,y+3,4,4);break;
  case 'jequitiba':R(c,'#D8C098',x+3,y,4,10);R(c,k,x+3,y+6,4,3);break;
  case 'peroba':blob(c,x+5,y+5,5,4,'#E0D0A8');R(c,k,x+4,y+4,3,3);break;
  case 'sassafras':case 'imbuia':R(c,k,x+2,y+2,6,7);R(c,hl,x+3,y+3,1,2);break;
  default:drawSementeGen(c,x,y,sp);
 }
}
function drawFruto(c,x,y,sp,col){
 switch(sp){
  case 'ipe':case 'embauba':R(c,col,x-1,y-4,2,8);break;
  case 'aroeira':case 'jucara':R(c,col,x-1,y-1,3,3);break;
  case 'guapuruvu':R(c,col,x-2,y-3,4,6);R(c,'rgba(255,255,255,.3)',x-2,y-3,1,6);break;
  case 'jatoba':R(c,col,x-2,y-4,4,8);break;
  case 'pitanga':R(c,col,x-2,y-1,4,3);R(c,'rgba(0,0,0,.25)',x,y-1,1,3);break;
  case 'angico':R(c,col,x-1,y-4,3,8);R(c,'rgba(0,0,0,.25)',x,y-4,1,8);break;
  case 'paubrasil':R(c,col,x-2,y-2,4,5);R(c,'#3A2414',x-3,y,1,1);R(c,'#3A2414',x+2,y-1,1,1);break;
  case 'araucaria':R(c,col,x-1,y-3,2,6);R(c,'#C9A070',x-1,y-3,2,1);break;
  case 'cedro':R(c,col,x-1,y-2,3,5);R(c,col,x-2,y,5,2);break;
  case 'mulungu':R(c,col,x-1,y-4,3,7);break;
  case 'inga':R(c,col,x-1,y-5,3,10);break;
  case 'baru':R(c,col,x-2,y-2,4,5);break;
  default:R(c,col,x-2,y-2,4,4);
 }
}
function blob(c,cx,cy,rw,rh,col){for(let dy=-rh;dy<=rh;dy++){const hw=Math.round(rw*Math.sqrt(Math.max(0,1-(dy/rh)**2)));if(hw>0)R(c,col,cx-hw,cy+dy,hw*2,1)}}
function copa(c,cx,cy,rw,rh,b,dk,lt){blob(c,cx+1,cy+2,rw,rh,dk);blob(c,cx,cy,rw,rh,b);blob(c,cx-Math.round(rw/3),cy-Math.round(rh/3),Math.max(2,Math.round(rw/2.5)),Math.max(1,Math.round(rh/2.5)),lt)}
const floresce=(s,m)=>FLOR[s]&&FLOR[s].m.includes(m);
function drawTree(c,o,t){
 const X=Math.round(o.x*TS),Y=Math.round(o.y*TS),m=G?mes():7,col=G&&(G.coletados||{})[o.id];
 const k=['T',o.sp,o.x,o.y,o.id,floresce(o.sp,m),G&&temFruto(o.sp),col].join('|');let im=OUT.get(k);
 if(!im){im=outlined(72,84,cc=>{cc.translate(-(X-20),-(Y-46));drawTreeRaw(cc,o,t)},'#1C2A14');detalharArvore(im);OUT.set(k,im)}
 desenhaBalancando(c,im,X-20,Y-46,72,84,t,o.x);
 if(SP[o.sp].raro&&o.id!=='_'&&Math.floor(t*3+o.x)%4<2){const sx=X+16,sy=Y-(o.sp==='jequitiba'?34:22);R(c,'#FFF4B0',sx-1,sy-3,2,7);R(c,'#FFF4B0',sx-3,sy-1,7,2);R(c,'#F2C230',sx,sy,1,1)}}
function drawTreeRaw(c,o,t){
 const s=o.sp,d=SP[s],X=Math.round(o.x*TS),Y=Math.round(o.y*TS),cx=X+16,gy=Y+31,m=G?mes():7,fl=floresce(s,m),fr=G&&temFruto(s)&&!(G.coletados||{})[o.id];
 const pts=(n,x0,y0,w,h,fn)=>{for(let k=0;k<n;k++){const hh=H(o.x*7+k*3,o.y*5+k);fn(x0+(hh%w),y0+((hh>>5)%h))}};
 R(c,'rgba(0,0,0,.22)',cx-12,gy-2,24,4);
 switch(s){
  case 'ipe':R(c,'#6B4A32',cx-1,gy-16,3,16);R(c,'#6B4A32',cx-5,gy-22,2,7);R(c,'#6B4A32',cx-4,gy-16,4,2);R(c,'#6B4A32',cx+3,gy-21,2,6);
   copa(c,cx,gy-25,14,7,fl?'#F2C230':'#4E8F3E',fl?'#C99212':'#2E6A30',fl?'#FFE680':'#6FB04F');
   if(fr)pts(7,cx-12,gy-20,24,3,(x,y)=>R(c,d.fr,x,y,1,7));break;
  case 'aroeira':R(c,'#5A3A22',cx-1,gy-10,3,10);R(c,'#5A3A22',cx-4,gy-12,3,3);
   copa(c,cx,gy-17,13,9,'#3F7F3A','#245A26','#5FA64F');
   if(fr)pts(6,cx-11,gy-24,20,13,(x,y)=>{R(c,d.fr,x,y,2,2);R(c,d.fr,x+2,y+1,2,2);R(c,d.fr,x+1,y+2,1,1)});break;
  case 'guapuruvu':R(c,'#B8AE98',cx-1,gy-30,3,30);R(c,'#D4CCB8',cx-1,gy-30,1,30);R(c,'#B8AE98',cx-7,gy-33,7,2);R(c,'#B8AE98',cx+2,gy-34,6,2);
   copa(c,cx,gy-36,17,4,fl?'#F2C230':'#7CC45A',fl?'#C9A020':'#4E8F3E',fl?'#FFE680':'#A5DD7A');
   for(let i=-15;i<15;i+=3)R(c,fl?'#E0B020':'#9AD070',cx+i,gy-41+((i&2)?1:0),1,2);
   if(fr)pts(6,cx-13,gy-33,26,3,(x,y)=>{R(c,d.fr,x,y,3,6);R(c,'#E8DCC0',x,y,1,6)});break;
  case 'jatoba':R(c,'#5A3A22',cx-3,gy-15,6,15);R(c,'#4A2E1A',cx-3,gy-15,2,15);R(c,'#5A3A22',cx-8,gy-19,6,3);R(c,'#5A3A22',cx+3,gy-20,6,3);
   copa(c,cx,gy-24,16,10,'#2F6E3A','#1B4A24','#4C8F4A');
   if(fr)pts(5,cx-12,gy-18,24,4,(x,y)=>R(c,d.fr,x,y,3,7));break;
  case 'jucara':R(c,'#8A8A78',cx,gy-34,2,34);for(let i=gy-32;i<gy;i+=4)R(c,'#6A6A5A',cx,i,2,1);R(c,'#6FA05A',cx-1,gy-37,4,6);
   for(let i=0;i<11;i++){const dy=Math.floor(i*i/12);R(c,'#3D7A3A',cx-1-i,gy-38+dy,1,1);R(c,'#3D7A3A',cx+2+i,gy-38+dy,1,1);if(i%2===0){R(c,'#4F9A48',cx-1-i,gy-37+dy,1,3);R(c,'#4F9A48',cx+2+i,gy-37+dy,1,3)}}
   R(c,'#3D7A3A',cx,gy-44,2,7);R(c,'#4F9A48',cx-3,gy-42,2,3);R(c,'#4F9A48',cx+3,gy-42,2,3);
   if(fr){R(c,'#6A4A2A',cx-4,gy-31,10,1);pts(14,cx-5,gy-31,12,4,(x,y)=>R(c,d.fr,x,y,1,1))}break;
  case 'pitanga':R(c,'#6B4A32',cx-1,gy-8,2,8);R(c,'#6B4A32',cx+2,gy-9,2,4);
   copa(c,cx,gy-13,12,8,'#2F6E3A','#1E4E26','#4C9A45');pts(5,cx-9,gy-20,18,6,(x,y)=>R(c,'#B0432C',x,y,2,1));
   if(fr)pts(7,cx-10,gy-18,20,10,(x,y)=>{R(c,d.fr,x,y,2,2);R(c,'#A82A1A',x+1,y,1,2)});break;
  case 'embauba':R(c,'#D8D8CC',cx-1,gy-30,3,30);for(let i=gy-28;i<gy;i+=3)R(c,'#A8A898',cx-1,i,3,1);
   R(c,'#D8D8CC',cx-9,gy-25,9,2);R(c,'#D8D8CC',cx-9,gy-31,2,7);R(c,'#D8D8CC',cx+2,gy-28,8,2);R(c,'#D8D8CC',cx+8,gy-34,2,7);
   for(const [lx,ly] of [[cx-8,gy-33],[cx+9,gy-36],[cx,gy-34]]){blob(c,lx,ly,6,2,'#8FB38A');R(c,'#D5E3D0',lx-6,ly+2,12,1);R(c,'#8FB38A',lx-6,ly-2,1,1);R(c,'#8FB38A',lx+5,ly-2,1,1)}
   if(fr)pts(6,cx-8,gy-31,18,3,(x,y)=>R(c,d.fr,x,y,1,5));break;
  case 'angico':R(c,'#4A3426',cx-2,gy-16,4,16);pts(4,cx-2,gy-15,4,14,(x,y)=>R(c,'#2E2018',x,y,1,1));R(c,'#4A3426',cx-7,gy-20,6,2);R(c,'#4A3426',cx+2,gy-21,6,2);
   copa(c,cx,gy-25,16,6,'#5A9A44','#3A7030','#88C468');pts(18,cx-14,gy-30,28,10,(x,y)=>R(c,'#78B85A',x,y,1,1));
   if(fr)pts(6,cx-12,gy-21,24,4,(x,y)=>R(c,d.fr,x,y,2,7));break;
  case 'paubrasil':R(c,'#7A4A2A',cx-1,gy-16,3,16);pts(6,cx-2,gy-15,5,14,(x,y)=>R(c,'#3A2414',x,y,1,1));
   copa(c,cx,gy-23,13,8,'#3E7F3A','#265A28','#5FA64F');
   if(fl)pts(10,cx-11,gy-30,22,12,(x,y)=>{R(c,'#F5D02E',x,y,2,2);R(c,'#C8202A',x,y,1,1)});
   if(fr)pts(5,cx-10,gy-19,20,4,(x,y)=>{R(c,d.fr,x,y,3,5);R(c,'#3A2414',x-1,y+2,1,1);R(c,'#3A2414',x+3,y+1,1,1)});break;
  case 'araucaria':R(c,'#6B4A32',cx-1,gy-34,3,34);R(c,'#8A6A4A',cx-1,gy-34,1,34);
   for(const [yy,w] of [[gy-38,13],[gy-34,11],[gy-30,8]]){R(c,'#5A3A22',cx-w,yy+1,w*2+2,1);R(c,'#2C5E3A',cx-w-1,yy-2,4,3);R(c,'#2C5E3A',cx+w-1,yy-2,4,3);for(let i=-w+3;i<w;i+=4)R(c,'#2C5E3A',cx+i,yy-1,3,2);R(c,'#3E7A4A',cx-w-1,yy-2,2,1);R(c,'#3E7A4A',cx+w,yy-2,2,1)}
   if(fr)pts(3,cx-9,gy-36,18,6,(x,y)=>{R(c,d.fr,x,y,3,3);R(c,'#9A6A3A',x,y,1,1)});break;
  case 'cedro':R(c,'#6B4A32',cx-1,gy-20,3,20);R(c,'#5A3A22',cx-1,gy-20,1,20);
   copa(c,cx,gy-28,11,10,'#4A8A48','#2E6A30','#6FB06A');
   if(fr)pts(6,cx-9,gy-30,18,12,(x,y)=>{R(c,d.fr,x,y,2,3);R(c,d.fr,x-1,y+1,4,1)});break;
  case 'mulungu':R(c,'#8A7A5A',cx-1,gy-14,3,14);
   if(fl){R(c,'#8A7A5A',cx-8,gy-22,2,9);R(c,'#8A7A5A',cx-7,gy-14,7,2);R(c,'#8A7A5A',cx+6,gy-24,2,11);R(c,'#8A7A5A',cx+1,gy-15,6,2);R(c,'#8A7A5A',cx,gy-26,2,12);
    pts(16,cx-11,gy-30,22,14,(x,y)=>{R(c,FLOR.mulungu.cor,x,y,2,2);R(c,'#FF8060',x,y,1,1)})}
   else copa(c,cx,gy-21,13,8,'#5B8F42','#3A6A2E','#80B060');
   if(fr)pts(5,cx-10,gy-18,20,5,(x,y)=>R(c,d.fr,x,y,2,7));break;
  case 'inga':R(c,'#5A3A22',cx-2,gy-10,3,10);R(c,'#5A3A22',cx-6,gy-14,5,2);
   copa(c,cx,gy-16,17,7,'#3F8F4A','#266A30','#66B06A');
   if(fr)pts(6,cx-14,gy-12,28,3,(x,y)=>{R(c,d.fr,x,y,2,9);R(c,'#7A9A3A',x+1,y,1,9)});break;
  case 'grumixama':R(c,'#6B4A32',cx-1,gy-9,3,9);copa(c,cx,gy-15,12,9,'#2A6A36','#1A4A24','#4A8A48');pts(6,cx-9,gy-22,18,6,(x,y)=>R(c,'#B0432C',x,y,2,1));if(fr)pts(8,cx-10,gy-20,20,11,(x,y)=>{R(c,d.fr,x,y,2,2);R(c,'#8A3A6A',x,y,1,1)});break;
  case 'jacaranda':R(c,'#3A2418',cx-1,gy-18,3,18);R(c,'#3A2418',cx-7,gy-22,6,2);R(c,'#3A2418',cx+2,gy-24,6,2);copa(c,cx,gy-27,15,8,'#3E8A44','#245A2A','#6AB05A');pts(20,cx-14,gy-34,28,14,(x,y)=>R(c,'#2E6A30',x,y,1,1));if(fr)pts(6,cx-12,gy-24,24,6,(x,y)=>{R(c,d.fr,x,y,4,2);R(c,'#C8A870',x,y,1,2)});break;
  case 'brauna':R(c,'#2A1E16',cx-2,gy-22,4,22);R(c,'#4A3A2E',cx-2,gy-22,1,22);copa(c,cx,gy-30,13,9,'#3A7A3A','#22522A','#5A9A50');if(fr)pts(6,cx-11,gy-30,22,10,(x,y)=>{R(c,d.fr,x,y,3,5);R(c,'#C8A870',x,y,3,1)});break;
  case 'jequitiba':R(c,'#A08A70',cx-2,gy-44,5,44);R(c,'#C0AA90',cx-2,gy-44,1,44);R(c,'#A08A70',cx-9,gy-48,8,3);R(c,'#A08A70',cx+3,gy-50,8,3);R(c,'#7A6A50',cx-4,gy-3,9,3);copa(c,cx,gy-53,18,8,'#2F6E3A','#1E4A26','#4E9A4A');copa(c,cx-11,gy-49,7,4,'#2F6E3A','#1E4A26','#4E9A4A');copa(c,cx+12,gy-50,7,4,'#2F6E3A','#1E4A26','#4E9A4A');if(fr)pts(5,cx-12,gy-50,24,6,(x,y)=>{R(c,d.fr,x,y,3,4);R(c,'#5A4020',x,y,3,1)});break;
  case 'peroba':R(c,'#7A5A44',cx-2,gy-38,4,38);for(let i=gy-36;i<gy;i+=3)R(c,'#5A4030',cx-2,i,4,1);copa(c,cx,gy-44,10,9,'#3A7040','#22502A','#5A9050');if(fr)pts(5,cx-8,gy-44,16,10,(x,y)=>R(c,d.fr,x,y,2,5));break;
  case 'sassafras':R(c,'#5A4030',cx-2,gy-16,4,16);copa(c,cx,gy-25,15,11,'#2E6A38','#1A4424','#4A8A50');if(fr)pts(8,cx-12,gy-30,24,12,(x,y)=>{R(c,'#8A2A1A',x,y+1,2,1);R(c,d.fr,x,y-1,2,2)});break;
  case 'imbuia':R(c,'#4A3020',cx-2,gy-18,4,18);R(c,'#4A3020',cx-8,gy-22,6,2);copa(c,cx,gy-27,16,9,'#2C5E3A','#1A3E24','#467A50');if(fr)pts(8,cx-12,gy-31,24,10,(x,y)=>{R(c,'#5A3A1A',x,y+1,2,1);R(c,d.fr,x,y-1,2,2)});break;
  case 'baru':R(c,'#6B4A32',cx-2,gy-12,4,12);R(c,'#4A3020',cx-2,gy-12,1,12);
   copa(c,cx,gy-21,14,9,'#44803E','#2A5E2A','#62A050');
   if(fr)pts(6,cx-11,gy-27,22,12,(x,y)=>{R(c,d.fr,x,y,3,4);R(c,'#C89060',x,y,1,1)});break;
  default:drawTreeGen(c,o,cx,gy,fl,fr,pts);
 }
 if(G&&(G.coletados||{})[o.id]){R(c,'#fff',X+24,Y-14,7,7);R(c,'#3E9A3E',X+25,Y-11,2,2);R(c,'#3E9A3E',X+27,Y-13,2,4)}
}

function drawDeco(c,o,t){const X=o.x*TS,Y=o.y*TS,k='D|'+o.tipo+'|'+o.v+'|'+o.x+'|'+o.y;let im=OUT.get(k);
 if(!im){im=outlined(80,90,cc=>{cc.translate(-(X-24),-(Y-56));drawDecoRaw(cc,o)},'#16220F');if(o.tipo==='grande')detalharArvore(im);OUT.set(k,im)}if(o.tipo==='grande')desenhaBalancando(c,im,X-24,Y-56,80,90,t,o.x+o.y);else c.drawImage(im,X-24,Y-56)}
function drawDecoRaw(c,o){
 const X=o.x*TS,Y=o.y*TS,cx=X+o.w*8,gy=Y+o.h*TS-1,v=o.v,hh=k=>H(o.x*11+k,o.y*7+k);
 if(DECO_EXTRA[o.tipo])return DECO_EXTRA[o.tipo](c,o,X,Y,cx,gy,v,hh);
 if(o.tipo==='grande'){const cs=[['#2E6A2E','#1E4A22','#4A8A3A'],['#3A7A34','#245A26','#5AA048'],['#2A5E36','#1A4026','#3E7A4A'],['#3E7A30','#265A22','#62A04A']][v];
  R(c,'rgba(0,0,0,.22)',cx-14,gy-2,28,4);R(c,'#5A4030',cx-2,gy-24,5,24);R(c,'#7A5A40',cx-2,gy-24,1,24);R(c,'#5A4030',cx-9,gy-28,8,3);R(c,'#5A4030',cx+3,gy-30,8,3);
  const rw=17+(v%2)*4,rh=11+(v>>1)*2;copa(c,cx,gy-34,rw,rh,cs[0],cs[1],cs[2]);copa(c,cx-9,gy-40,9,6,cs[0],cs[1],cs[2]);copa(c,cx+10,gy-38,8,6,cs[0],cs[1],cs[2]);
  for(let i=0;i<3;i++){const lx=cx-12+(hh(i)%24),ly=gy-28;R(c,'#3A6A2A',lx,ly,1,6+hh(i+5)%8)}
  R(c,'#3E8A34',cx-3,gy-16,4,2);R(c,'#D8402A',cx-2,gy-17,2,1);
  if(v===3)for(let i=0;i<14;i++)R(c,'#9A4AC0',cx-16+hh(i)%32,gy-44+(hh(i+9)%16),2,2)}
 else if(o.tipo==='xaxim'){R(c,'rgba(0,0,0,.2)',cx-6,gy-2,12,3);R(c,'#4A3020',cx-2,gy-16,4,16);for(let j=gy-15;j<gy;j+=3)R(c,'#6A4A30',cx-2,j,4,1);
  const fr='#3E8A34';for(let i=0;i<10;i++){const dy=Math.floor(i*i/10);R(c,fr,cx-1-i,gy-18+dy,1,2);R(c,fr,cx+1+i,gy-18+dy,1,2);if(i%2===0){R(c,'#5AAE44',cx-1-i,gy-20+dy,1,2);R(c,'#5AAE44',cx+1+i,gy-20+dy,1,2)}}
  for(let i=0;i<5;i++){R(c,fr,cx-i,gy-19-i,1,1);R(c,fr,cx+i,gy-19-i,1,1)}R(c,'#7CC85A',cx-1,gy-20,2,2)}
 else if(o.tipo==='tronco'){R(c,'rgba(0,0,0,.2)',X+1,gy-2,30,3);R(c,'#7A5030',X+2,gy-9,27,8);R(c,'#9A6A40',X+2,gy-9,27,2);R(c,'#5A3820',X+2,gy-3,27,2);R(c,'#C8A070',X+26,gy-9,4,8);R(c,'#9A7448',X+27,gy-7,2,4);
  R(c,'#5AAE44',X+6,gy-10,5,2);R(c,'#5AAE44',X+16,gy-10,4,1);R(c,'#E8A040',X+12,gy-12,3,2);R(c,'#F4EFE0',X+13,gy-10,1,1)}
 else{R(c,'rgba(0,0,0,.2)',X+1,gy-2,14,3);R(c,'#7A7A70',X+2,gy-9,12,8);R(c,'#9A9A90',X+3,gy-10,9,3);R(c,'#B8B8AE',X+4,gy-10,3,1);R(c,'#5AAE44',X+2,gy-10,4,2);R(c,'#4A9A3A',X+9,gy-4,5,2)}
}
function drawSlot(c,o,t){
 if(slotTravado(o))return;
 if(o.a==='grande'||o.a==='arvore')return drawSlotGrande(c,o,t);
 const s=G.slots[o.a][o.i],X=o.x*TS,Y=o.y*TS,W=o.w*TS;
 if(!s.on){c.strokeStyle='rgba(255,244,214,.6)';c.setLineDash([2,2]);c.strokeRect(X+1.5,Y+1.5,W-3,TS-3);c.setLineDash([]);R(c,'rgba(255,244,214,.75)',X+W/2-1,Y+4,2,8);R(c,'rgba(255,244,214,.75)',X+W/2-4,Y+7,8,2);return}
 const l=s.lote!=null?lote(s.lote):null;const wet=s.agua>40;
 if(o.a==='canteiro'){R(c,'#3A2412',X,Y,W,TS);R(c,'#A86A34',X+1,Y+1,W-2,TS-2);R(c,'#C8884A',X+1,Y+1,W-2,1);R(c,'#3A2412',X+2,Y+2,W-4,TS-4);R(c,wet?'#5E3618':'#9A6A3A',X+3,Y+3,W-6,TS-6);R(c,wet?'#4A2810':'#86582E',X+3,Y+7,W-6,1);R(c,wet?'#4A2810':'#86582E',X+3,Y+10,W-6,1)}
 else{for(const lx of [X+2,X+W-6]){R(c,'#3A2412',lx,Y+11,4,5);R(c,'#7A4A22',lx+1,Y+11,2,5)}R(c,'#3A2412',X,Y+1,W,13);R(c,'#A86A34',X+1,Y+2,W-2,11);R(c,'#C8884A',X+1,Y+2,W-2,1);R(c,'#2A2A2A',X+2,Y+4,W-4,8);for(let i=X+3;i<X+W-2;i+=3)for(let j=Y+5;j<Y+12;j+=3)R(c,wet?'#3A2A1A':'#6A5A48',i,j,2,2)}
 if(l){
  const cap=CAP[o.a],n=Math.max(1,Math.round(clamp(l.qtd/cap,0,1)*(o.w*3)));
  let st=0;if(l.fase==='plantulas')st=1;else if(l.fase==='crescendo')st=2+Math.round(clamp(l.prog,0,1)*4);else if(['formada','rustificando','pronta'].includes(l.fase))st=7;
  if(l.fase==='germinando')st=0;
  for(let k=0;k<n;k++){const px=X+4+Math.floor(k*(W-8)/Math.max(1,o.w*3-1));drawPlant(c,px,Y+8,st,l.sp,t);if(o.a==='canteiro'||st<2)drawPlant(c,px+1,Y+12,st,l.sp,t)}
  if(l.fase==='pronta'&&Math.floor(t*2+o.i)%4===0){R(c,'#FFF4B0',X+W-6,Y-4,4,4);R(c,'#F2C230',X+W-5,Y-5,2,6);R(c,'#F2C230',X+W-7,Y-3,6,2)}
 }
 if(l&&s.agua<25&&Math.floor(t*3)%2===0){R(c,'#1D4E78',X+W/2-3,Y-9,6,7);R(c,'#1D4E78',X+W/2-2,Y-11,4,3);R(c,'#4FA3E0',X+W/2-2,Y-8,4,5);R(c,'#4FA3E0',X+W/2-1,Y-10,2,2);R(c,'#fff',X+W/2-1,Y-7,1,2)}
 if(s.formiga){for(let k=0;k<5;k++){const ax=X+((t*20+k*13)%W),ay=Y+4+((k*5)%8);R(c,'#111',ax,ay,2,1);R(c,'#111',ax+2,ay,1,1)}}
}
// 1.11: arredondamento da posição na tela e quadro do andar ficam em funções (suave.js usa meio pixel e 8 quadros no pixel fino)
function pxR(v){return Math.round(v)}
function quadroAndar(t,v=9){return Math.floor(t*v)%4}
function camAjusta(x,y){return [Math.round(x),Math.round(y)]}
function drawPlayer(c,t){
 const x=pxR(G.px*TS),y=pxR(G.py*TS);
 R(c,'rgba(0,0,0,.25)',x-6,y-2,12,3);
 const fr=moving?quadroAndar(t):0;
 comContorno(c,x,y,cc=>drawChar(cc,x,y,G.dir,fr,G.look,mostraRegador()),'#2A1A0C');
}
function drawPlayerRaw(c,x,y,t){drawChar(c,x,y,G.dir,moving?quadroAndar(t):0,G.look,mostraRegador())}
// o regador só aparece na mão quando é a ferramenta equipada (1.7.1)
function mostraRegador(){if(!G||!(G.regador>0)||G.equipe.rega)return false;if(typeof ferrEquipada==='function')return ferrEquipada()==='regador';return true}
function tom(h,f){const [r,g,b]=hex(h);const k=v=>Math.max(0,Math.min(255,Math.round(v*f)));return `rgb(${k(r)},${k(g)},${k(b)})`}
function lookCores(L){const g=k=>(LOOK[k].op[L?L[k]:0]||LOOK[k].op[0])[0];const [tipo,bc]=g('baixo').split(':');return{sk:g('pele'),cab:g('cabelo'),hc:g('corcab'),cam:g('camisa'),tipo,bc,ch:g('chapeu')}}
function camisaR(c,v,x,y,w,h){if(v==='xadrez'){R(c,'#C83A2A',x,y,w,h);for(let i=1;i<w;i+=3)R(c,'#7A1A14',x+i,y,1,h);for(let j=1;j<h;j+=3)R(c,'#E8644A',x,y+j,w,1)}else R(c,v==='viveiro'?'#3E8A44':v,x,y,w,h)}
function chapeuR(c,K,x,y,lado,costas){
 const ch=K.ch;
 if(ch==='palha'){R(c,'#E8B030',x-5,y-27,10,5);R(c,'#F6D060',x-4,y-27,4,1);R(c,'#D8402A',x-5,y-23,10,1);R(c,'#E8B030',x-7,y-23,14,1);R(c,'#D89A20',x-8,y-22,16,1)}
 else if(ch==='explorador'){R(c,'#C8B078',x-5,y-27,10,5);R(c,'#DCC890',x-4,y-27,4,1);R(c,'#6A4A2A',x-5,y-23,10,1);R(c,'#C8B078',x-7,y-23,14,1);R(c,'#A08A58',x-8,y-22,16,1)}
 else if(ch==='guarda'){R(c,'#6A7A44',x-5,y-27,10,5);R(c,'#4A5A2E',x-1,y-27,2,2);R(c,'#3A2A1A',x-5,y-23,10,1);R(c,'#5A6A3A',x-7,y-23,14,1);R(c,'#4A5A2E',x-8,y-22,16,1)}
 else if(ch==='bone'){R(c,'#D8402A',x-5,y-25,10,4);R(c,'#F06A50',x-4,y-25,3,1);if(lado)R(c,'#A8301E',x+3,y-21,6,1);else if(!costas)R(c,'#A8301E',x-5,y-21,10,1);else R(c,'#F4EFE0',x-1,y-22,2,1)}
 else if(ch==='lenco'){R(c,'#3A78C8',x-5,y-23,10,3);R(c,'#F4EFE0',x-3,y-22,1,1);R(c,'#F4EFE0',x+1,y-22,1,1);if(lado)R(c,'#3A78C8',x-7,y-21,2,3);else if(costas)R(c,'#3A78C8',x-1,y-20,2,3)}
}
function cabeloR(c,K,x,y,modo){
 const hc=K.hc,hd=tom(hc,.75),s=K.cab;
 if(s==='careca'){if(modo!=='f')R(c,hd,x-4,y-22,8,1);return}
 if(modo==='f'){
  if(s==='cacheado'){R(c,hc,x-6,y-24,12,4);R(c,hc,x-7,y-22,2,6);R(c,hc,x+5,y-22,2,6);for(let i=0;i<6;i++)R(c,hd,x-6+i*2,y-24+(i%2),1,1);R(c,hc,x-4,y-20,3,1);return}
  R(c,hc,x-5,y-23,10,3);R(c,hd,x-5,y-21,10,1);R(c,hc,x-6,y-22,1,5);R(c,hc,x+5,y-22,1,5);R(c,hc,x-3,y-20,3,1);
  if(s==='comprido'){R(c,hc,x-6,y-19,2,8);R(c,hc,x+4,y-19,2,8)}
  if(s==='rabo')R(c,hc,x+5,y-19,2,3);
 }else if(modo==='c'){
  const big=s==='cacheado';R(c,hc,big?x-6:x-5,big?y-24:y-23,big?12:10,big?10:9);R(c,hd,x-5,y-16,10,1);
  if(s==='comprido')R(c,hc,x-5,y-15,10,4);
  if(s==='rabo'){R(c,hd,x-1,y-17,2,1);R(c,hc,x-1,y-16,2,5)}
  if(big)for(let i=0;i<6;i++)R(c,hd,x-5+i*2,y-22+(i%2)*3,1,1);
 }else{
  if(s==='cacheado'){R(c,hc,x-6,y-24,10,4);R(c,hc,x-6,y-21,5,7);for(let i=0;i<4;i++)R(c,hd,x-5+i*2,y-23+(i%2),1,1);return}
  R(c,hc,x-5,y-23,9,2);R(c,hc,x-5,y-21,4,5);R(c,hc,x+2,y-21,3,1);R(c,hd,x-5,y-17,4,1);
  if(s==='comprido')R(c,hc,x-5,y-17,4,6);
  if(s==='rabo'){R(c,hc,x-7,y-21,2,2);R(c,hc,x-8,y-19,2,4)}
 }
}
// fr: 0 a 3 (parado, passo, parado, outro passo). dir 'left' é o 'right' espelhado.
function drawChar(c,x,y,dir,fr,L,carry){const K=lookCores(L);
 if(dir==='left'){c.save();c.translate(x*2+1,0);c.scale(-1,1);drawCharLado(c,x,y,fr,K,carry);c.restore()}
 else if(dir==='right')drawCharLado(c,x,y,fr,K,carry);
 else drawCharFrente(c,x,y,fr,K,carry,dir==='up')}
function drawCharFrente(c,x,y,fr,K,carry,costas){
 const st=[0,1,0,2][fr],sk=K.sk,skd=tom(sk,.85),bc=K.bc,bcd=tom(bc,.72),sh='#5A3418';
 const perna=(lx,up)=>{R(c,bc,lx,y-7,3,5-up);R(c,bcd,lx+(costas?0:2),y-7,1,5-up);R(c,sh,lx,y-2-up,3,2)};
 perna(x-4,st===1?1:0);perna(x+1,st===2?1:0);
 camisaR(c,K.cam,x-5,y-14,10,K.tipo==='macacao'?5:7);
 if(K.tipo==='macacao'){R(c,bc,x-4,y-9,8,3);if(costas){R(c,bc,x-4,y-11,8,2);R(c,bc,x-3,y-14,1,3);R(c,bc,x+2,y-14,1,3);R(c,bcd,x-1,y-12,2,1)}
  else{R(c,bc,x-3,y-12,6,3);R(c,bc,x-4,y-14,1,2);R(c,bc,x+3,y-14,1,2);R(c,'#F2C230',x-3,y-12,1,1);R(c,'#F2C230',x+2,y-12,1,1);R(c,bcd,x-1,y-10,2,1)}}
 else{R(c,'#3A2010',x-5,y-8,10,1);R(c,bc,x-4,y-7,8,1)}
 if(K.cam==='viveiro'&&!costas){R(c,'#F2C230',x-1,y-14,2,1);if(K.tipo!=='macacao')R(c,'#F2C230',x-1,y-12,2,2)}
 const a1=st===1?1:st===2?-1:0;
 camisaR(c,K.cam,x-7,y-14,2,3);camisaR(c,K.cam,x+5,y-14,2,3);R(c,sk,x-7,y-11+a1,2,3);R(c,sk,x+5,y-11-a1,2,3);
 R(c,sk,x-5,y-22,10,8);R(c,skd,x+4,y-21,1,6);
 if(costas)cabeloR(c,K,x,y,'c');
 else{R(c,'#2A1A10',x-3,y-19,1,2);R(c,'#2A1A10',x+2,y-19,1,2);R(c,'#F09A80',x-4,y-16,1,1);R(c,'#F09A80',x+3,y-16,1,1);R(c,'#B86A4A',x-1,y-16,2,1);cabeloR(c,K,x,y,'f')}
 chapeuR(c,K,x,y,false,costas);
 if(carry&&!costas){R(c,'#4F8FD0',x+6,y-12,6,5);R(c,'#7AB0E8',x+6,y-12,6,1);R(c,'#4F8FD0',x+12,y-13,2,1)}
}
function drawCharLado(c,x,y,fr,K,carry){
 const st=[0,1,0,2][fr],sk=K.sk,skd=tom(sk,.85),bc=K.bc,bcd=tom(bc,.72),sh='#5A3418';
 const perna=(px,col,up)=>{R(c,col,px,y-7,3,5-up);R(c,sh,px,y-2-up,4,2)};
 if(st===0){perna(x-2,bcd,0);perna(x-1,bc,0)}
 else if(st===1){perna(x-3,bcd,1);perna(x,bc,0)}
 else{perna(x,bcd,0);perna(x-3,bc,1)}
 camisaR(c,K.cam,x-3,y-14,7,K.tipo==='macacao'?5:7);
 if(K.tipo==='macacao'){R(c,bc,x-3,y-9,7,3);R(c,bc,x+1,y-12,3,3);R(c,bc,x-1,y-14,1,3);R(c,bcd,x-3,y-9,1,3)}else{R(c,'#3A2010',x-3,y-8,7,1);R(c,bc,x-3,y-7,7,1)}
 if(st===0){camisaR(c,K.cam,x-1,y-14,2,3);R(c,sk,x-1,y-11,2,3)}
 else if(st===1){camisaR(c,K.cam,x-2,y-14,2,3);R(c,sk,x-3,y-11,2,2)}
 else{camisaR(c,K.cam,x,y-14,2,3);R(c,sk,x+1,y-11,2,2)}
 R(c,sk,x-4,y-22,9,8);R(c,sk,x+5,y-18,1,2);
 R(c,'#2A1A10',x+2,y-19,1,2);R(c,'#F09A80',x+2,y-16,1,1);R(c,'#B86A4A',x+3,y-15,1,1);
 cabeloR(c,K,x,y,'l');R(c,skd,x-1,y-19,1,2);
 chapeuR(c,K,x,y,true,false);
 if(carry){R(c,'#4F8FD0',x+3,y-12,6,5);R(c,'#7AB0E8',x+3,y-12,6,1);R(c,'#4F8FD0',x+9,y-13,2,1)}
}

/* ---------- decorações e móveis ---------- */
function drawDecoViv(c,id,X,Y){const cx=X+8,gy=Y+15;
 switch(id){
  case 'vaso':R(c,'rgba(0,0,0,.2)',cx-6,gy-1,12,2);R(c,'#3A7A2A',cx-5,gy-13,3,5);R(c,'#3A7A2A',cx+2,gy-12,3,4);R(c,'#4E9A3C',cx-2,gy-15,4,7);
   for(const [dx,dy,col] of [[-5,-14,'#E8402A'],[2,-15,'#F2C230'],[-1,-17,'#F06A8A'],[4,-12,'#E8402A'],[-4,-11,'#F4EFE0']])R(c,col,cx+dx,gy+dy,2,2);
   R(c,'#A8482A',cx-5,gy-8,10,8);R(c,'#C8603A',cx-6,gy-9,12,2);R(c,'#8A3A20',cx-5,gy-2,10,1);R(c,'#D8784A',cx-4,gy-7,1,4);break;
  case 'banco':R(c,'rgba(0,0,0,.2)',X,gy-1,16,2);R(c,'#5A3414',X+1,gy-6,2,6);R(c,'#5A3414',X+13,gy-6,2,6);R(c,'#A86A34',X,gy-8,16,3);R(c,'#C8884A',X,gy-8,16,1);R(c,'#5A3414',X+1,gy-15,2,7);R(c,'#5A3414',X+13,gy-15,2,7);R(c,'#A86A34',X,gy-15,16,2);R(c,'#A86A34',X,gy-12,16,2);R(c,'#C8884A',X,gy-15,16,1);break;
  case 'placa':R(c,'#5A3414',cx-1,gy-8,2,8);R(c,'#7A4A22',X,gy-20,16,12);R(c,'#E8D8A8',X+1,gy-19,14,10);R(c,'#3E8A44',X+2,gy-17,12,1);R(c,'#3A2412',X+3,gy-15,10,1);R(c,'#3A2412',X+4,gy-13,8,1);R(c,'#3E8A44',X+6,gy-11,1,2);R(c,'#5AAE44',X+7,gy-12,3,1);break;
  case 'espantalho':R(c,'#6A4A22',cx,gy-20,2,20);R(c,'#6A4A22',X+1,gy-15,14,2);R(c,'#3A78C8',cx-4,gy-16,10,8);R(c,'#E8C060',cx-6,gy-15,2,3);R(c,'#E8C060',cx+6,gy-15,2,3);R(c,'#E8D8A8',cx-3,gy-23,7,7);R(c,'#2A1A10',cx-1,gy-21,1,1);R(c,'#2A1A10',cx+2,gy-21,1,1);R(c,'#D8402A',cx-1,gy-19,4,1);R(c,'#E8B030',cx-6,gy-24,14,1);R(c,'#E8B030',cx-3,gy-27,8,3);R(c,'#E8C060',cx-3,gy-9,2,3);R(c,'#E8C060',cx+3,gy-9,2,3);break;
  case 'bebedouro':R(c,'#4A3020',cx,gy-22,1,22);R(c,'#4A3020',cx-4,gy-22,5,1);R(c,'#4A3020',cx-4,gy-22,1,4);R(c,'#D8402A',cx-6,gy-18,5,3);R(c,'#F08A80',cx-6,gy-18,5,1);R(c,'#E8F4FF',cx-5,gy-15,3,3);R(c,'#F2C230',cx-7,gy-16,1,1);R(c,'#F2C230',cx-1,gy-16,1,1);break;
  case 'cerca':for(let i=0;i<4;i++){R(c,'#F4EFE0',X+1+i*4,gy-11,3,11);R(c,'#F4EFE0',X+2+i*4,gy-12,1,1);R(c,'#C8C0B0',X+3+i*4,gy-10,1,10)}R(c,'#E8E0D0',X,gy-8,16,2);R(c,'#E8E0D0',X,gy-4,16,2);break;
  case 'abelhas':R(c,'#5A3414',X+3,gy-6,2,6);R(c,'#5A3414',X+11,gy-6,2,6);R(c,'#C8884A',X+1,gy-15,14,9);R(c,'#A86A34',X+1,gy-11,14,1);R(c,'#E0A060',X+1,gy-15,14,1);R(c,'#7A4A22',X,gy-17,16,2);R(c,'#E8C060',cx-1,gy-10,3,2);R(c,'#5A3A1A',cx,gy-9,1,1);break;
  case 'lampiao':R(c,'#2A2A2A',cx-1,gy-24,2,24);R(c,'#2A2A2A',cx-3,gy-1,6,1);R(c,'#2A2A2A',cx-4,gy-30,8,2);R(c,'#F8E080',cx-3,gy-28,6,5);R(c,'#FFF4C0',cx-2,gy-27,2,2);R(c,'#2A2A2A',cx-4,gy-23,8,1);R(c,'#2A2A2A',cx-1,gy-32,2,2);break;
  case 'poco':R(c,'#5A3414',X+1,gy-24,2,18);R(c,'#5A3414',X+13,gy-24,2,18);R(c,'#A8321F',X-1,gy-28,18,3);R(c,'#C8452F',X+1,gy-30,14,2);R(c,'#7A4A22',X+3,gy-20,10,1);R(c,'#9A9A90',cx-1,gy-19,2,5);R(c,'#7A7A70',X,gy-8,16,8);R(c,'#9A9A90',X+1,gy-9,14,2);for(let i=0;i<4;i++)R(c,'#5A5A50',X+2+i*4,gy-5,1,4);R(c,'#1E3A5A',X+2,gy-9,12,1);break;
  case 'lago':blob(c,cx,gy-4,10,5,'#5A4A30');blob(c,cx,gy-4,9,4,'#3A7AC8');R(c,'#8AC8F0',cx-5,gy-6,4,1);R(c,'#8AC8F0',cx+2,gy-3,3,1);blob(c,cx-4,gy-3,2,1,'#3E9A44');blob(c,cx+4,gy-6,2,1,'#3E9A44');R(c,'#B87AD8',cx+4,gy-8,2,2);R(c,'#B87AD8',cx-4,gy-5,2,2);R(c,'#F2C230',cx+4,gy-8,1,1);R(c,'#4E9A3C',cx-10,gy-9,1,5);R(c,'#4E9A3C',cx-9,gy-11,1,6);R(c,'#7A4A22',cx-9,gy-12,1,2);break;
  case 'pergolado':R(c,'#7A4A22',X,gy-26,2,26);R(c,'#7A4A22',X+14,gy-26,2,26);R(c,'#7A4A22',X-2,gy-28,20,2);for(let i=0;i<5;i++)R(c,'#9A6A3A',X-1+i*4,gy-30,2,3);
   for(let i=0;i<9;i++){const hh=H(i,7);R(c,i%2?'#3E8A34':'#5AAE44',X-2+(hh%18),gy-32+(hh>>4)%7,3,2)}R(c,'#3E8A34',X,gy-24,2,12);R(c,'#3E8A34',X+14,gy-22,2,10);R(c,'#8A4AB0',X+3,gy-29,2,2);R(c,'#8A4AB0',X+11,gy-31,2,2);R(c,'#F4EFE0',X+3,gy-29,1,1);R(c,'#F2C230',X+8,gy-26,3,3);break;

  case 'casinhapassaro':R(c,'#5A3414',cx-1,gy-18,2,18);R(c,'#A86A34',cx-5,gy-26,10,9);R(c,'#C8452F',cx-7,gy-28,14,2);R(c,'#C8452F',cx-5,gy-30,10,2);R(c,'#2A1A0C',cx-1,gy-23,2,2);R(c,'#5A3414',cx-1,gy-20,2,1);break;
  case 'comedouro':R(c,'#5A3414',cx-1,gy-30,2,30);R(c,'#5A3414',cx-7,gy-30,14,2);R(c,'#7A4A22',cx-6,gy-28,1,10);R(c,'#7A4A22',cx+5,gy-28,1,10);R(c,'#7A4A22',cx-8,gy-18,16,2);R(c,'#A86A34',cx-8,gy-19,16,1);
   if(G&&G.comedouro>0){R(c,'#E8A030',cx-7,gy-21,4,2);R(c,'#F2D040',cx-2,gy-21,4,2);R(c,'#E8862A',cx+3,gy-22,3,3);R(c,'#7AA040',cx+4,gy-23,1,1)}break;
  case 'flores':R(c,'#7A4A22',X,gy-4,16,4);R(c,'#5A3414',X,gy-1,16,1);for(let i=0;i<6;i++){const fx=X+1+i*2.6|0,fy=gy-8-(i%3)*2;R(c,'#3E8A34',fx+1,fy+2,1,5-(i%3));R(c,['#F2C230','#E8402A','#B87AD8','#F4EFE0','#F06A8A','#F2C230'][i],fx,fy,3,2)}break;
  case 'rede':R(c,'#5A3414',X,gy-18,2,18);R(c,'#5A3414',X+14,gy-18,2,18);for(let i=0;i<14;i++){const yy=Math.round(4*Math.sin(i/13*Math.PI));R(c,i%4<2?'#D8402A':'#F2C230',X+1+i,gy-15+yy,1,3)}R(c,'#3E8A44',X+3,gy-14,10,1);break;
  case 'carroca':R(c,'#5A3414',X-6,gy-10,4,1);R(c,'#7A4A22',X-2,gy-14,20,7);R(c,'#A86A34',X-2,gy-14,20,2);for(let i=0;i<4;i++)R(c,'#5A3414',X+2+i*4,gy-12,1,5);blob(c,cx+2,gy-5,5,5,'#3A2412');blob(c,cx+2,gy-5,3,3,'#A86A34');R(c,'#3A2412',cx+2,gy-5,1,1);R(c,'#E8C060',X+1,gy-17,5,3);R(c,'#7AA040',X+8,gy-17,5,3);break;
  case 'monjolo':R(c,'#3A7AC8',X-4,gy-3,24,3);R(c,'#8AC8F0',X-2,gy-3,4,1);R(c,'#5A3414',cx-1,gy-12,2,10);R(c,'#7A4A22',X-6,gy-15,28,3);R(c,'#A86A34',X-6,gy-15,28,1);R(c,'#7A4A22',X+18,gy-12,3,7);R(c,'#8A8A80',X-6,gy-6,7,6);R(c,'#5A5A50',X-5,gy-6,5,2);R(c,'#5A3414',X-7,gy-18,4,4);break;
  case 'moinho':R(c,'#E8E0D0',cx-4,gy-26,8,26);R(c,'#C8C0B0',cx+2,gy-26,2,26);R(c,'#A8321F',cx-6,gy-30,12,4);R(c,'#5A3414',cx-2,gy-6,4,6);R(c,'#5A3414',cx-1,gy-34,2,6);
   for(const [dx,dy,w,h] of [[-1,-48,2,14],[-1,-34,2,14],[-14,-35,14,2],[0,-35,14,2]])R(c,'#F4EFE0',cx+dx,gy+dy,w,h);R(c,'#7A4A22',cx-2,gy-36,4,4);break;
  case 'mirante':for(const dx of [-7,6])R(c,'#5A3414',cx+dx,gy-34,2,34);R(c,'#7A4A22',cx-8,gy-36,17,3);R(c,'#A86A34',cx-8,gy-36,17,1);for(let j=0;j<5;j++)R(c,'#7A4A22',cx-6,gy-30+j*6,12,1);R(c,'#5A3414',cx-8,gy-44,1,8);R(c,'#5A3414',cx+8,gy-44,1,8);R(c,'#A8321F',cx-10,gy-48,21,4);R(c,'#C8452F',cx-7,gy-51,15,3);break;
  case 'arara':R(c,'#9A9A90',X+1,gy-8,14,8);R(c,'#B8B8AE',X+1,gy-8,14,1);R(c,'#7A7A70',X+1,gy-1,14,1);R(c,'#2A5AC8',cx-3,gy-24,7,14);R(c,'#2A5AC8',cx-2,gy-30,6,6);R(c,'#1A3A98',cx-4,gy-20,3,10);R(c,'#2A5AC8',cx-1,gy-10,3,6);R(c,'#F2C230',cx+1,gy-28,2,2);R(c,'#2A2A2A',cx+3,gy-27,3,3);R(c,'#F2C230',cx+3,gy-25,2,1);break;
  case 'cascata':blob(c,cx,gy-3,11,4,'#3A7AC8');R(c,'#7A7A70',X-3,gy-24,22,18);R(c,'#9A9A90',X-2,gy-24,8,8);R(c,'#5A5A50',X+10,gy-16,9,10);R(c,'#8AC8F0',cx-2,gy-24,5,21);R(c,'#D8F0FF',cx-1,gy-24,1,21);R(c,'#3E8A34',X-3,gy-27,6,4);R(c,'#5AAE44',X+13,gy-26,6,3);R(c,'#4E9A3C',X-4,gy-10,3,4);break;
  case 'ipeouro':R(c,'#B88A20',X+1,gy-6,14,6);R(c,'#E8C040',X+1,gy-6,14,1);R(c,'#C89A20',cx-1,gy-22,3,16);R(c,'#C89A20',cx-6,gy-26,6,2);R(c,'#C89A20',cx+2,gy-28,6,2);blob(c,cx,gy-32,10,7,'#E8B820');blob(c,cx-2,gy-34,6,4,'#F8E060');R(c,'#FFF8C0',cx-4,gy-37,2,2);R(c,'#FFF8C0',cx+4,gy-33,2,2);break;
  case 'onca':R(c,'#9A9A90',X,gy-6,16,6);R(c,'#B8B8AE',X,gy-6,16,1);R(c,'#7A7A70',X,gy-1,16,1);
   R(c,'#E8A830',X+3,gy-16,9,10);R(c,'#E8A830',X+9,gy-22,6,7);R(c,'#E8A830',X+9,gy-24,2,2);R(c,'#E8A830',X+13,gy-24,2,2);R(c,'#F4E0B0',X+11,gy-18,3,2);R(c,'#2A1A10',X+11,gy-20,1,1);R(c,'#2A1A10',X+13,gy-20,1,1);
   for(const [dx,dy] of [[4,-14],[7,-12],[5,-10],[9,-9],[10,-14]])R(c,'#3A2410',X+dx,gy+dy,2,2);R(c,'#E8A830',X+1,gy-9,3,2);R(c,'#E8A830',X,gy-12,2,3);break;
  case 'chafariz':blob(c,cx,gy-4,9,4,'#8A8A80');blob(c,cx,gy-5,7,3,'#4A8AD8');R(c,'#9A9A90',cx-2,gy-16,4,11);R(c,'#B8B8AE',cx-4,gy-17,8,2);R(c,'#4A8AD8',cx-3,gy-18,6,1);break;
 }
}
function decoAnim(c,id,X,Y,t){const cx=X+8,gy=Y+15;
 if(id==='cascata')for(let i=0;i<3;i++){const p=(t*1.2+i/3)%1;R(c,'#FFFFFF',cx-2+i*2,gy-24+Math.round(p*20),1,2)}
 if(id==='monjolo'&&Math.floor(t)%3===0)R(c,'#D8F0FF',X-3,gy-5,2,1);
 if(id==='bebedouro'&&Math.sin(t*.7+X)>-.2){const bx=cx-12+Math.round(Math.sin(t*1.7)*2),by=gy-18+Math.round(Math.sin(t*5));R(c,'#2E8A5A',bx,by,4,2);R(c,'#4AC08A',bx+1,by-1,2,1);R(c,'#2A2A2A',bx+4,by,3,1);if(Math.floor(t*20)%2)R(c,'#B8E0D0',bx,by-2,2,2)}
 if(id==='abelhas')for(let i=0;i<3;i++){const a=t*2+i*2.1;R(c,'#F2C230',cx+Math.round(Math.cos(a)*7),gy-14+Math.round(Math.sin(a*1.3)*4),1,1)}
 if(id==='lampiao'){c.fillStyle='rgba(255,240,150,.18)';c.beginPath();c.arc(cx,gy-25,9+Math.sin(t*3),0,7);c.fill()}
 if(id==='chafariz')for(let i=0;i<4;i++){const p=(t*1.5+i/4)%1;R(c,'#AEE0FF',cx-1+(i%2?-1:1)*Math.round(p*6),gy-18+Math.round(p*p*12-p*4),1,2)}
 if(id==='lago'&&Math.floor(t)%3===0)R(c,'#D8F0FF',cx-2+Math.floor(t*4)%4,gy-4,3,1);
}
function drawSpot(c,o,t){const id=G.spot[o.i],X=o.x*TS,Y=o.y*TS;
 if(!id){if(Math.hypot(o.x+.5-G.px,o.y+.5-G.py)<2.6){c.globalAlpha=Math.floor(t*3)%2?.85:.5;c.strokeStyle='#FFF4D6';c.setLineDash([2,2]);c.strokeRect(X+1.5,Y+1.5,13,13);c.setLineDash([]);R(c,'#FFF4D6',X+7,Y+4,2,8);R(c,'#FFF4D6',X+4,Y+7,8,2);c.globalAlpha=1}return}
 const k='V|'+id+(id==='comedouro'&&G.comedouro>0?'f':'');let im=OUT.get(k);if(!im){im=outlined(48,56,cc=>drawDecoViv(cc,id,16,40),'#2A1A0C');OUT.set(k,im)}c.drawImage(im,X-16,Y-40);
 decoAnim(c,id,X,Y,t)}
const MOV={filtro:{w:1,h:1},viola:{w:1,h:1},tapete:{w:4,h:2},cama:{w:2,h:3},cama2:{w:2,h:3},camacasal:{w:2,h:3},estante:{w:1,h:2},fogao:{w:1,h:2},espelho:{w:1,h:2},mesa:{w:2,h:1}};
function drawMovelRaw(c,m,X,Y){
 switch(m){
  case 'cama':case 'cama2':{const casal=m==='cama2';R(c,'#5A3414',X,Y,32,48);R(c,'#8A5228',X+1,Y+1,30,8);R(c,'#A86A34',X+2,Y+2,28,2);R(c,'#F4EFE0',X+3,Y+9,casal?12:26,7);if(casal)R(c,'#F4EFE0',X+17,Y+9,12,7);R(c,'#D8D0C0',X+3,Y+14,26,2);
   const q=casal?['#D8402A','#F2C230','#3E8A44','#3A78C8']:['#3A78C8','#2A5A98'];for(let j=0;j<5;j++)for(let i=0;i<4;i++)R(c,q[(i+j)%q.length],X+2+i*7,Y+16+j*5,7,5);R(c,'#F4EFE0',X+2,Y+16,28,2);R(c,'#8A5228',X,Y+42,32,6);R(c,'#A86A34',X+1,Y+42,30,1);break}
  case 'espelho':R(c,'#5A3414',X,Y-2,16,34);R(c,'#8A5228',X+1,Y-1,14,32);R(c,'#C8E4F0',X+3,Y+2,10,18);R(c,'#E8F8FF',X+4,Y+3,3,6);R(c,'#5A3414',X+2,Y+22,12,1);R(c,'#A86A34',X+2,Y+24,12,6);R(c,'#F2C230',X+7,Y+26,2,1);break;
  case 'mesa':R(c,'#5A3414',X+2,Y+4,2,12);R(c,'#5A3414',X+28,Y+4,2,12);R(c,'#A86A34',X,Y,32,5);R(c,'#C8884A',X,Y,32,1);R(c,'#7A4A22',X,Y+5,32,1);
   R(c,'#2A2A2A',X+6,Y-11,14,10);R(c,'#5AB0E8',X+7,Y-10,12,8);R(c,'#8AD8A0',X+8,Y-8,5,2);R(c,'#F4EFE0',X+8,Y-5,8,1);R(c,'#3A3A3A',X+5,Y-1,16,2);R(c,'#E8D0A0',X+23,Y-3,6,3);R(c,'#3E8A44',X+23,Y-3,6,1);break;
  case 'radio':R(c,'#5A3414',X+3,Y+8,10,8);R(c,'#7A4A22',X+4,Y+9,8,6);R(c,'#8A3A2A',X+2,Y-2,12,10);R(c,'#D8C8A0',X+3,Y-1,6,7);for(let j=0;j<3;j++)R(c,'#8A7A5A',X+4,Y+j*2,4,1);R(c,'#F2C230',X+10,Y,2,2);R(c,'#F2C230',X+10,Y+4,2,2);R(c,'#2A2A2A',X+11,Y-6,1,4);break;
  case 'estante':{R(c,'#5A3414',X,Y-4,16,36);R(c,'#8A5228',X+1,Y-3,14,34);const lv=['#D8402A','#3A78C8','#F2C230','#3E8A44','#8A4AB0','#E8E0D0'];for(let k=0;k<3;k++){R(c,'#5A3414',X+1,Y+5+k*9,14,2);for(let i=0;i<4;i++)R(c,lv[(i+k*2)%6],X+2+i*3,Y-2+k*9+((i+k)%2),2,7-((i+k)%2))}break}
  case 'fogao':R(c,'#2A2A2A',X+10,Y-14,3,16);R(c,'#7A5A4A',X,Y+2,16,28);R(c,'#9A7A6A',X,Y+2,16,2);for(let j=6;j<30;j+=4)R(c,'#6A4A3A',X,Y+j,16,1);R(c,'#2A2A2A',X+1,Y,14,3);R(c,'#3A2A2A',X+3,Y+14,10,8);R(c,'#5A5A5A',X+2,Y+13,12,1);R(c,'#7A7A7A',X+3,Y-3,5,3);R(c,'#5A5A5A',X+3,Y-3,5,1);R(c,'#7A7A7A',X+8,Y-2,2,1);break;
  case 'poltrona':R(c,'#2E6A38',X+1,Y-6,14,8);R(c,'#3E8A44',X+2,Y-5,12,6);R(c,'#2E6A38',X,Y,16,10);R(c,'#4E9A50',X+2,Y+1,12,5);R(c,'#5A3414',X+1,Y+10,2,4);R(c,'#5A3414',X+13,Y+10,2,4);break;
  case 'samambaia':R(c,'#A8482A',X+4,Y+8,8,8);R(c,'#C8603A',X+3,Y+7,10,2);for(let i=0;i<7;i++){const dy=Math.floor(i*i/6);R(c,'#3E8A34',X+7-i,Y+dy,1,2);R(c,'#3E8A34',X+8+i,Y+dy,1,2);R(c,'#5AAE44',X+7-i,Y-2+dy,1,1);R(c,'#5AAE44',X+8+i,Y-2+dy,1,1)}R(c,'#3E8A34',X+7,Y-4,2,11);break;
  case 'aquario':R(c,'#5A3414',X+1,Y+8,14,8);R(c,'#7A4A22',X+2,Y+9,12,1);R(c,'#2A2A2A',X,Y-4,16,12);R(c,'#5AA8E0',X+1,Y-3,14,10);R(c,'#8AD0F0',X+1,Y-3,14,2);R(c,'#C8B078',X+1,Y+5,14,2);R(c,'#3E9A44',X+3,Y+1,1,4);R(c,'#3E9A44',X+12,Y,1,5);break;
  case 'quadro':R(c,'#7A4A22',X+1,Y+5,14,11);R(c,'#8FD0F0',X+2,Y+6,12,9);R(c,'#5AAE44',X+2,Y+12,12,3);R(c,'#6B4A32',X+7,Y+9,2,4);blob(c,X+8,Y+8,4,2,'#F2C230');break;

  case 'filtro':R(c,'#5A3414',X+2,Y+10,12,6);R(c,'#B8643A',X+3,Y-6,10,16);R(c,'#D8844A',X+4,Y-5,2,14);R(c,'#8A4A2A',X+3,Y+2,10,1);R(c,'#B8643A',X+5,Y-9,6,3);R(c,'#9A9A9A',X+12,Y+5,3,2);break;
  case 'viola':R(c,'#7A4A22',X+7,Y-10,2,14);R(c,'#5A3414',X+6,Y-13,4,3);R(c,'#C8884A',X+3,Y+3,10,6);R(c,'#C8884A',X+4,Y+8,8,5);R(c,'#A86A34',X+3,Y+8,10,1);R(c,'#3A2412',X+7,Y+5,2,2);R(c,'#F4EFE0',X+8,Y-10,1,18);break;
  case 'tapete':R(c,'#8A2A2A',X+2,Y+3,60,26);R(c,'#C8402A',X+4,Y+5,56,22);R(c,'#F2C230',X+8,Y+9,48,14);R(c,'#C8402A',X+12,Y+12,40,8);for(let i=0;i<6;i++)R(c,'#3E8A44',X+14+i*7,Y+15,3,2);for(let i=0;i<15;i++){R(c,'#E8D8A8',X+2+i*4,Y+1,1,2);R(c,'#E8D8A8',X+2+i*4,Y+29,1,2)}break;
 }
}
function drawMovel(c,o,t){const X=o.x*TS,Y=o.y*TS;
 if(o.chao)return drawMovelRaw(c,o.m,X,Y);
 const m=o.m==='cama'&&tem('camacasal')?'cama2':o.m,k='C|'+m;let im=OUT.get(k);
 if(!im){im=outlined(o.w*TS+16,o.h*TS+32,cc=>{cc.translate(-(X-8),-(Y-24));drawMovelRaw(cc,m,X,Y)},'#2A1A0C');OUT.set(k,im)}
 c.drawImage(im,X-8,Y-24);
 if(o.m==='fogao'){const f=Math.floor(t*8)%3;R(c,['#F2C230','#E8642A','#F8E080'][f],X+5,Y+17,6,3);R(c,'#E8402A',X+6,Y+19,4,2);if(G.cafe&&Math.floor(t*2)%2)R(c,'#E8E8E8',X+4,Y-6,1,2)}
 if(o.m==='aquario'){const p=(t*4)%22,fx=p<11?X+2+p:X+24-p;R(c,'#F08A30',Math.round(fx),Y+1,3,2);R(c,'#C0C0C0',X+3+Math.round((t*3)%10),Y+3,2,1)}
}
function drawFerr(c,id){const x=24,y=24;
 switch(id){

  case 'tesoura':R(c,'#9A9A9A',x-10,y-12,4,16);R(c,'#C8C8C8',x-9,y-12,1,14);R(c,'#9A9A9A',x+6,y-12,4,16);R(c,'#C8C8C8',x+7,y-12,1,14);R(c,'#5A5A5A',x-2,y+2,4,4);R(c,'#D8402A',x-12,y+5,8,9);R(c,'#D8402A',x+4,y+5,8,9);break;
  case 'medidor':R(c,'#2A2A2A',x-8,y-12,14,20);R(c,'#8AD8A0',x-6,y-10,10,7);R(c,'#2A6A3A',x-5,y-8,6,1);R(c,'#2A6A3A',x-5,y-6,4,1);R(c,'#E8B030',x-6,y,4,3);R(c,'#9A9A9A',x+6,y-4,2,22);R(c,'#5A5A5A',x+6,y+14,2,4);break;
  case 'secador':R(c,'#9AA8A0',x-14,y-8,28,18);R(c,'#5A6A60',x-14,y+8,28,3);for(let j=0;j<3;j++){R(c,'#E8D0A0',x-12,y-6+j*5,24,3);for(let i=0;i<6;i++)R(c,'#7A4A22',x-10+i*4,y-6+j*5,2,2)}R(c,'#F2C230',x+10,y-12,4,4);break;
  case 'drone':R(c,'#3A3A3A',x-4,y-3,8,6);R(c,'#5A5A5A',x-3,y-3,6,1);R(c,'#4FA3E0',x-1,y+1,2,2);for(const [dx,dy] of [[-12,-8],[8,-8],[-12,6],[8,6]]){R(c,'#3A3A3A',x+(dx<0?-8:4),y+(dy<0?-5:3),4,1);R(c,'#9A9A9A',x+dx,y+dy,6,1);R(c,'#5A5A5A',x+dx+2,y+dy,2,2)}break;
  case 'laboratorio':R(c,'#E8E8E0',x-14,y-4,28,16);R(c,'#9A9A90',x-14,y+10,28,2);R(c,'#C8E4F0',x-10,y-16,6,13);R(c,'#5AAE44',x-10,y-8,6,5);R(c,'#C8E4F0',x+2,y-14,8,11);R(c,'#F2C230',x+2,y-8,8,5);R(c,'#5A5A5A',x-11,y-17,8,2);R(c,'#5A5A5A',x+1,y-15,10,2);break;
  case 'caminhonete':R(c,'#2A2A2A',x-12,y+4,7,7);R(c,'#2A2A2A',x+6,y+4,7,7);R(c,'#C8402A',x-16,y-4,32,9);R(c,'#C8402A',x-2,y-12,13,9);R(c,'#9AD8F0',x,y-10,9,5);R(c,'#E8644A',x-16,y-4,32,1);R(c,'#F2C230',x+14,y-2,2,2);break;
  case 'trator':blob(c,x-8,y+5,8,8,'#2A2A2A');blob(c,x-8,y+5,4,4,'#E8B030');blob(c,x+10,y+8,5,5,'#2A2A2A');blob(c,x+10,y+8,2,2,'#E8B030');R(c,'#3E8A44',x-6,y-6,20,8);R(c,'#3E8A44',x-10,y-16,10,12);R(c,'#9AD8F0',x-8,y-14,6,6);R(c,'#5A5A5A',x+8,y-14,2,8);break;
  case 'luvas':R(c,'#8A5228',x-8,y+6,12,6);R(c,'#C8884A',x-8,y-6,12,12);for(let i=0;i<4;i++)R(c,'#C8884A',x-8+i*3,y-12+(i===0?4:i===3?2:0),2,7);R(c,'#C8884A',x+4,y-4,4,3);R(c,'#E0A060',x-7,y-5,2,8);R(c,'#5A3414',x-8,y+5,12,1);break;
  case 'botas':R(c,'#3A3A3A',x-9,y-10,7,16);R(c,'#3A3A3A',x-9,y+4,11,5);R(c,'#5A5A5A',x-8,y-9,2,12);R(c,'#E8B030',x-9,y-11,7,2);R(c,'#3A3A3A',x+2,y-8,7,14);R(c,'#3A3A3A',x+2,y+4,11,5);R(c,'#E8B030',x+2,y-9,7,2);break;
  case 'peneira':blob(c,x,y,14,7,'#7A7A70');blob(c,x,y,12,5,'#C8C8C0');for(let i=-10;i<11;i+=3)R(c,'#9A9A90',x+i,y-5,1,10);for(let j=-4;j<5;j+=3)R(c,'#9A9A90',x-11,y+j,22,1);R(c,'#7A4A22',x-3,y-1,3,2);break;
  case 'podao':R(c,'#3A78C2',x-14,y+10,24,3);R(c,'#E8E0C8',x-14,y+8,24,2);R(c,'#7A4A22',x+4,y-14,2,26);R(c,'#9A9A9A',x+4,y-18,8,3);R(c,'#C8C8C8',x+10,y-17,3,6);break;
  case 'mochila':R(c,'#4E7A3A',x-9,y-10,18,22);R(c,'#3E6A2E',x-9,y-10,18,4);R(c,'#5E8A4A',x-6,y-1,12,8);R(c,'#3E6A2E',x-6,y-1,12,1);R(c,'#E8B030',x-1,y-7,2,3);R(c,'#3E6A2E',x-6,y-14,2,5);R(c,'#3E6A2E',x+4,y-14,2,5);break;
  case 'carrinho':R(c,'#2A2A2A',x+6,y+4,7,7);R(c,'#7A7A7A',x+8,y+6,3,3);R(c,'#C8402A',x-12,y-6,20,10);R(c,'#E8644A',x-12,y-6,20,2);R(c,'#7A4A22',x-18,y+2,10,2);R(c,'#5A5A5A',x-8,y+4,2,6);break;
  case 'escarificador':R(c,'#E8B030',x-10,y-6,18,10);R(c,'#C89020',x-10,y+2,18,2);R(c,'#2A2A2A',x+8,y-3,6,4);R(c,'#7A7A7A',x-12,y-4,2,6);R(c,'#2A2A2A',x-4,y-10,6,4);R(c,'#3A3A3A',x+14,y-2,6,1);break;
  case 'bicicleta':for(const wx of [x-10,x+10]){blob(c,wx,y+6,7,7,'#2A2A2A');blob(c,wx,y+6,5,5,'#E8D0A0');R(c,'#7A7A7A',wx,y+6,1,1)}R(c,'#3A78C8',x-10,y+5,11,2);R(c,'#3A78C8',x,y-3,2,10);R(c,'#3A78C8',x,y-3,10,2);R(c,'#3A78C8',x+9,y-5,2,12);R(c,'#5A3414',x-3,y-5,6,2);R(c,'#2A2A2A',x+7,y-7,6,2);break;
  case 'germinador':R(c,'#9AA8A0',x-12,y-12,24,24);R(c,'#C8E4F0',x-10,y-10,20,14);R(c,'#7A5A3A',x-10,y+1,20,3);for(let i=0;i<5;i++){R(c,'#5AAE44',x-8+i*4,y-3,1,4);R(c,'#7CC85A',x-9+i*4,y-4,3,1)}R(c,'#E8F8FF',x-9,y-9,4,2);R(c,'#5A6A60',x-12,y+8,24,4);R(c,'#F2C230',x+7,y+9,2,2);break;
 }
}

function drawPetRaw(c,id,x,y,d,mov,t){const P=(dx,dy,w,h,col)=>R(c,col,d>0?x+dx:x-dx-w,y+dy,w,h),pe=mov?Math.floor(t*8)%2:0;
 switch(id){
  case 'cachorro':P(-7,-9+(Math.floor(t*6)%2),2,3,'#C8843A');P(-5,-7,9,4,'#C8843A');P(-4,-4,7,1,'#E8B070');P(-5,-3,2,3-pe,'#A8642A');P(2,-3,2,2+pe,'#A8642A');P(3,-11,5,5,'#C8843A');P(3,-12,2,3,'#8A5228');P(7,-9,2,2,'#E8B070');P(8,-9,1,1,'#111');P(5,-10,1,1,'#111');if(tem('coleira'))P(3,-7,4,1,'#D8402A');break;
  case 'gato':P(-6,-11,1,5,'#E8943A');P(-4,-6,8,3,'#E8943A');P(-2,-6,1,3,'#B8642A');P(1,-6,1,3,'#B8642A');P(-4,-3,1,3-pe,'#C8742A');P(2,-3,1,2+pe,'#C8742A');P(3,-9,4,4,'#E8943A');P(3,-10,1,1,'#E8943A');P(6,-10,1,1,'#E8943A');P(5,-8,1,1,'#3A8A3A');P(6,-7,1,1,'#F0A0A0');if(tem('coleira'))P(3,-5,4,1,'#D8402A');break;
  case 'coelho':{const hp=mov?(Math.floor(t*6)%2)*2:0;P(-3,-6-hp,6,4,'#F4F0E8');P(-4,-5-hp,1,2,'#FFFFFF');P(2,-8-hp,4,4,'#F4F0E8');P(2,-13-hp,1,5,'#F4F0E8');P(4,-13-hp,1,5,'#F4F0E8');P(4,-12-hp,1,3,'#F0B0B0');P(5,-7-hp,1,1,'#C8302A');P(-2,-2-hp,2,2,'#E8E0D8');break}
  case 'tartaruga':P(-4,-5,8,4,'#4E7A3A');P(-3,-6,6,1,'#5E8A4A');P(-2,-5,2,2,'#6A9A4A');P(1,-4,2,2,'#6A9A4A');P(4,-3+pe,3,2,'#8AA060');P(6,-3+pe,1,1,'#111');P(-4,-1,2,1,'#8AA060');P(2,-1,2,1,'#8AA060');break;
  case 'galinha':P(-4,-7,7,5,'#5A5A6A');for(const [a,b] of [[-3,-6],[-1,-5],[1,-6],[-2,-4],[0,-3]])P(a,b,1,1,'#F4F4F4');P(3,-10,2,4,'#3A6AC8');P(3,-11,1,1,'#C8A060');P(4,-7,1,1,'#D8402A');P(5,-9,1,1,'#E8A040');P(-2,-2,1,2+pe,'#8A8A8A');P(1,-2,1,3-pe,'#8A8A8A');break;
  case 'pato':P(-4,-6,7,4,'#F4F4F0');P(-5,-7,2,2,'#F4F4F0');P(2,-10,3,4,'#F4F4F0');P(5,-9,2,1,'#F2A030');P(3,-9,1,1,'#111');P(-2,-2,2,2,'#F2A030');P(1,-2,2,2-pe,'#F2A030');break;
  case 'cabrita':P(-5,-9,9,5,'#F0EAE0');P(-3,-9,3,3,'#8A5A3A');P(-5,-4,1,4-pe,'#E0D8C8');P(-2,-4,1,4,'#E0D8C8');P(1,-4,1,4,'#E0D8C8');P(3,-4,1,4-pe,'#E0D8C8');P(4,-12,3,4,'#F0EAE0');P(4,-14,1,2,'#8A8070');P(6,-14,1,2,'#8A8070');P(6,-11,1,1,'#111');P(5,-8,2,2,'#D8D0C0');P(-6,-9,1,2,'#F0EAE0');break;
  case 'porquinho':P(-3,-5,7,4,'#E8D8C0');P(-3,-5,3,2,'#C8843A');P(1,-4,2,2,'#3A2A1A');P(3,-6,2,1,'#E8D8C0');P(4,-4,1,1,'#111');P(-2,-1,1,1,'#C8A890');P(2,-1,1,1,'#C8A890');break;
 }}
function drawPet(c,id,p,t){const x=Math.round(p.x*TS),y=Math.round(p.y*TS);R(c,'rgba(0,0,0,.22)',x-5,y-1,10,2);comContorno(c,x,y,cc=>drawPetRaw(cc,id,x,y,p.dir,p.mov,t),'#1A140C');
 if(p.cor>0){const hy=y-18-Math.round((2.5-p.cor)*4);R(c,'#E8402A',x-2,hy,2,2);R(c,'#E8402A',x+1,hy,2,2);R(c,'#E8402A',x-1,hy+2,3,1);R(c,'#E8402A',x,hy+3,1,1)}
 else if(G.pets[id].fome<30&&Math.floor(t*2)%2){R(c,'#FFF4D6',x-1,y-20,3,7);R(c,'#B0301E',x,y-19,1,3);R(c,'#B0301E',x,y-15,1,1)}}
function drawCultRaw(c,cx,gy,k,st,sp){const v='#3E9A3E',vd='#2E7A2E',vl='#6CC24A';
 if(k==='nat'){if(st<3)return drawMudaRaw(c,cx,gy,sp,[3,5,7][st]);const f=FOLHA[sp][1];R(c,'#6B4A32',cx-1,gy-12,2,12);copa(c,cx,gy-17,8,6,f,tom(f,.7),tom(f,1.3));if(FRUTA_NAT[sp])for(let i=0;i<4;i++)R(c,SP[sp].fr,cx-5+((i*7)%10),gy-19+((i*5)%7),2,2);return}
 switch(k){
  case 'feijao':{const h=[3,5,7,7][st];R(c,vd,cx,gy-h,1,h);for(let i=0;i<h;i+=2){R(c,v,cx-3,gy-h+i,3,2);R(c,vl,cx+1,gy-h+i+1,3,2)}if(st===3){R(c,'#C8C060',cx-4,gy-4,1,4);R(c,'#C8C060',cx+4,gy-5,1,4)}break}
  case 'milho':{const h=[4,9,14,15][st];R(c,'#7AA040',cx,gy-h,1,h);for(let i=2;i<h;i+=3){R(c,v,cx-3,gy-i-1,3,1);R(c,v,cx+1,gy-i,3,1)}if(st>=2)R(c,'#E8D8A0',cx,gy-h-2,1,2);if(st===3){R(c,'#E8C030',cx+1,gy-9,2,4);R(c,'#C8D070',cx+1,gy-10,2,1)}break}
  case 'abobora':{const w=[2,4,6,6][st];R(c,v,cx-w,gy-3,w*2,2);R(c,vl,cx-w+1,gy-4,3,1);R(c,vd,cx+w-3,gy-4,3,1);if(st===3){R(c,'#E8862A',cx-3,gy-6,6,4);R(c,'#F0A84A',cx-2,gy-6,2,1);R(c,'#6A8A2A',cx,gy-7,1,1)}break}
  case 'mandioca':{const h=[4,8,11,12][st];R(c,'#9A6A4A',cx,gy-h,1,h);const lf=(x,y)=>{R(c,v,x-2,y,5,1);R(c,v,x,y-2,1,5);R(c,vl,x-1,y-1,1,1)};lf(cx,gy-h);if(st>0)lf(cx-3,gy-h+4);if(st>1)lf(cx+3,gy-h+6);if(st===3)R(c,'#C8945A',cx-2,gy-1,5,2);break}
  case 'abacaxi':{const n=[2,3,4,4][st];for(let i=0;i<n;i++){R(c,'#5A8A5A',cx-1-i,gy-2-i*2,1,3);R(c,'#5A8A5A',cx+1+i,gy-2-i*2,1,3)}R(c,'#6A9A6A',cx,gy-n*2-1,1,n*2);if(st===3){R(c,'#E8B030',cx-2,gy-9,4,5);R(c,'#C88A20',cx-1,gy-8,1,1);R(c,'#3A7A3A',cx-1,gy-11,3,2)}break}
  case 'mamao':{const h=[4,9,14,14][st];R(c,'#A8A890',cx,gy-h,2,h);for(let i=-1;i<2;i++)R(c,v,cx-4+i*4,gy-h-1+Math.abs(i),5,2);R(c,vl,cx-1,gy-h-2,4,1);if(st===3){R(c,'#E8A030',cx-1,gy-h+3,2,3);R(c,'#7AA040',cx+2,gy-h+3,2,3)}break}
  case 'banana':{const h=[4,8,13,13][st];R(c,'#7A9A50',cx-1,gy-h,3,h);R(c,v,cx-7,gy-h-1,6,2);R(c,v,cx+2,gy-h-2,6,2);R(c,vl,cx-6,gy-h+3,5,1);R(c,vl,cx+2,gy-h+3,5,1);R(c,'#4E9A3C',cx-1,gy-h-5,2,5);if(st===3){R(c,'#E8D030',cx+2,gy-h+4,3,4);R(c,'#8A3A6A',cx+3,gy-h+8,1,2)}break}
  case 'cafe':{const r=[2,3,5,5][st];blob(c,cx,gy-r-1,r,r,'#2E6A2E');R(c,'#4E8A3E',cx-1,gy-r*2,2,1);if(st===3)for(let i=0;i<5;i++)R(c,'#C8302A',cx-3+((i*3)%7),gy-6+((i*2)%5),1,1);break}
 }}
function drawAgro(c,o,t){const p=G.agro.p[o.i],X=o.x*TS,Y=o.y*TS;
 if(!p){if(Math.hypot(o.x+.5-G.px,o.y+.5-G.py)<1.8){c.globalAlpha=.6;R(c,'#FFF4D6',X+7,Y+4,2,8);R(c,'#FFF4D6',X+4,Y+7,8,2);c.globalAlpha=1}return}
 const st=p.prog>=1?3:Math.min(2,Math.floor(p.prog*3)),k='A|'+p.c+'|'+(p.sp||'')+'|'+st;let im=OUT.get(k);
 if(!im){im=outlined(32,40,cc=>drawCultRaw(cc,16,36,p.c,st,p.sp),'#24461A');OUT.set(k,im)}c.drawImage(im,X-8,Y-21);
 if(st===3&&(p.c!=='nat'||FRUTA_NAT[p.sp])&&Math.floor(t*2+o.i)%4===0){R(c,'#FFF4B0',X+12,Y-6,3,3);R(c,'#F2C230',X+13,Y-7,1,5);R(c,'#F2C230',X+11,Y-5,5,1)}}
function drawPlacaAgro(c,o){const X=o.x*TS,Y=o.y*TS;R(c,'#5A3414',X+7,Y+4,2,12);R(c,'#3A2412',X-1,Y-7,18,12);R(c,'#C8884A',X,Y-6,16,10);R(c,'#3E8A44',X+2,Y-4,3,4);R(c,'#5AAE44',X+6,Y-5,3,5);R(c,'#E8C030',X+10,Y-3,2,3);R(c,'#2E6A30',X+12,Y-6,3,6)}
function drawGalho(c,o){const X=o.x*TS,Y=o.y*TS;comContorno(c,X+8,Y+14,cc=>{R(cc,'rgba(0,0,0,.2)',X,Y+12,16,3);R(cc,'#6A4A2A',X,Y+7,16,4);R(cc,'#8A6A40',X,Y+7,16,1);R(cc,'#6A4A2A',X+4,Y+3,2,5);R(cc,'#6A4A2A',X+11,Y+4,2,4);R(cc,'#3E8A34',X+2,Y+1,5,3);R(cc,'#5AAE44',X+10,Y+2,5,3);R(cc,'#3E8A34',X+13,Y+5,3,2)},'#1A140C')}
function drawNPC(c,o,t){const v=G.visita;if(!v)return;const V=VIS[v.tipo],x=Math.round((o.x+.5)*TS),y=Math.round((o.y+.9)*TS),dir=Math.abs(G.px-(o.x+.5))>Math.abs(G.py-(o.y+.9))?(G.px>o.x+.5?'right':'left'):(G.py<o.y?'up':'down');
 const um=(xx,yy,L,d)=>{R(c,'rgba(0,0,0,.25)',xx-6,yy-2,12,3);comContorno(c,xx,yy,cc=>drawChar(cc,xx,yy,d,0,L,false),'#2A1A0C')};
 if(v.tipo==='escola'){um(x-13,y+3,{pele:1,cabelo:3,corcab:2,camisa:1,baixo:1,chapeu:1},'down');um(x+13,y+3,{pele:3,cabelo:0,corcab:1,camisa:3,baixo:1,chapeu:3},'down')}
 if(v.tipo==='mascate'){R(c,'#3A2412',x+9,y-14,20,12);R(c,'#A86A34',x+10,y-13,18,10);R(c,'#C8884A',x+10,y-13,18,2);R(c,'#D8402A',x+12,y-17,4,4);R(c,'#3A78C8',x+18,y-16,5,3);R(c,'#2A2A2A',x+11,y-3,5,5);R(c,'#2A2A2A',x+22,y-3,5,5)}
 um(x,y,V.look,dir);
 if(!v.feito){const by=y-38+Math.round(Math.sin(t*5)*1.5);R(c,'#5A3414',x-4,by-1,9,12);R(c,'#FFF4D6',x-3,by,7,10);R(c,'#D8402A',x-1,by+1,2,5);R(c,'#D8402A',x-1,by+7,2,2)}}
function drawPerigos(c,t){const sc=scene;if(!sc.perigo)return;
 for(const l of sc.lama||[]){const X=l[0]*TS,Y=l[1]*TS;blob(c,X+8,Y+9,13,5,'#6A4A28');blob(c,X+7,Y+8,10,3,'#8A6438');R(c,'#A88050',X+3,Y+7,3,1);R(c,'#5A3A1A',X+12,Y+10,2,1)}
 for(const p of sc.perigo||[]){const X=p.x*TS,Y=p.y*TS;
  if(p.tipo==='urtiga'){for(const [dx,h] of [[3,9],[7,12],[11,8]]){R(c,'#3A6A2A',X+dx,Y+16-h,1,h);for(let j=0;j<h-2;j+=3){R(c,'#4E8A34',X+dx-3,Y+16-h+j,3,2);R(c,'#4E8A34',X+dx+1,Y+17-h+j,3,2);R(c,'#E8F4D8',X+dx-3,Y+16-h+j,1,1)}}}
  else if(p.tipo!=='espinho')drawPerigoExtra(c,p,X,Y,t);
  else{R(c,'#6A4A2A',X+2,Y+11,12,2);R(c,'#6A4A2A',X+6,Y+6,2,6);for(const [a,b] of [[3,10],[6,13],[9,10],[12,13],[5,5],[8,7]])R(c,'#D8D0B0',X+a,Y+b,1,1);R(c,'#E8C030',X+10,Y+7,3,3);R(c,'#3E7A2A',X+11,Y+5,2,2)}}}
function drawClima(t){if(!G||scene.nome==='casa')return;const cl=G.clima;
 if(cl==='chuva'||cl==='tempestade'){ctx.fillStyle=cl==='tempestade'?'rgba(20,30,50,.28)':'rgba(30,40,60,.15)';ctx.fillRect(0,0,VW,VH);ctx.fillStyle='rgba(180,210,255,.55)';const n=cl==='tempestade'?90:50;for(let i=0;i<n;i++){const x=(i*97+Math.floor(t*60)*(3+i%3))%VW,y=(i*53+Math.floor(t*300)*(1+i%2))%VH;ctx.fillRect(x,y,1,4)}if(cl==='tempestade'&&Math.floor(t*10)%97===0){ctx.fillStyle='rgba(255,255,255,.35)';ctx.fillRect(0,0,VW,VH)}}
 else if(cl==='calor'){ctx.fillStyle='rgba(255,170,60,.08)';ctx.fillRect(0,0,VW,VH)}
 else if(cl==='nublado'){ctx.fillStyle='rgba(60,70,80,.08)';ctx.fillRect(0,0,VW,VH)}}

function drawAcess(c,id){
 if(id==='bolinha'){blob(c,12,15,4,4,'#D8402A');R(c,'#F4F4F0',9,13,6,1);R(c,'#F08A80',10,12,2,1)}
 if(id==='caminha'){R(c,'#7A4A22',3,12,18,7);R(c,'#3A78C8',4,11,16,6);R(c,'#F4EFE0',6,12,12,3);R(c,'#5A98E0',4,11,16,1)}
 if(id==='coleira'){R(c,'#B0301E',6,10,12,2);R(c,'#B0301E',6,10,2,7);R(c,'#B0301E',16,10,2,7);R(c,'#B0301E',6,16,12,2);R(c,'#F2C230',11,17,2,3)}}
function pintaItem(cn){const it=ITEM[cn.dataset.it],c=cn.getContext('2d');c.imageSmoothingEnabled=false;c.clearRect(0,0,48,48);if(!it)return;
 if(it.cat==='deco'){R(c,'#78C850',0,0,48,48);R(c,'#5AAE3E',0,40,48,8);const im=outlined(48,56,cc=>drawDecoViv(cc,it.id,16,40),'#2A1A0C');c.drawImage(im,0,-12)}
 else if(it.cat==='pets'){R(c,'#C8E8A0',0,0,48,48);R(c,'#A8D080',0,38,48,10);c.save();c.scale(2,2);if(PETS.includes(it.id))drawPetRaw(c,it.id,12,21,1,0,0);else drawAcess(c,it.id);c.restore()}
 else if(it.cat==='movel'){R(c,'#E8D0A0',0,0,48,48);const m=it.id==='camacasal'?'cama2':it.id,d=MOV[m]||{w:1,h:1},sc=Math.min(1,40/(d.w*16),34/(d.h*16));c.save();c.scale(sc,sc);drawMovelRaw(c,m,Math.round((48/sc-d.w*16)/2),Math.round((48/sc-d.h*16)/2)+6);c.restore()}
 else{R(c,'#E8D0A0',0,0,48,48);drawFerr(c,it.id)}}
function buildBg(){
 const sc=scene;bgCanvas=document.createElement('canvas');bgCanvas.width=sc.W*TS;bgCanvas.height=sc.H*TS;const c=bgCanvas.getContext('2d');
 for(let y=0;y<sc.H;y++)for(let x=0;x<sc.W;x++)drawTile(c,sc.t[y*sc.W+x],x,y);
 bgDetalhes(c,sc);
 if(sc.nome==='viveiro'){
  c.fillStyle='rgba(30,40,20,.16)';for(let x=11*TS;x<22*TS;x+=4)c.fillRect(x,9*TS,1,12*TS);for(let y=9*TS;y<21*TS;y+=4)c.fillRect(11*TS,y,11*TS,1);
  [[10.8,8.8],[21.6,8.8],[10.8,20.6],[21.6,20.6]].forEach(([x,y])=>{R(c,'#2A1A0C',x*TS-1,y*TS-1,5,12);R(c,'#8A5A2A',x*TS,y*TS,3,10);R(c,'#A87A4A',x*TS,y*TS,1,10)});
  R(c,'#5A3A22',0,0,0,0);
  bgViveiroExtra(c);
  for(let x=1;x<=7;x++){R(c,'#3A2412',x*TS,10*TS-3,TS,4);R(c,'#A86A34',x*TS,10*TS-2,TS,2)}for(let x=1;x<=7;x+=2){R(c,'#3A2412',x*TS+6,10*TS-7,4,8);R(c,'#A86A34',x*TS+7,10*TS-6,2,7)}
  for(const o of sc.objs)if(o.k!=='slot'&&o.k!=='spot'&&!o.dyn){const X=o.x*TS,Y=o.y*TS;const im=outlined(o.w*TS+16,o.h*TS+24,cc=>{cc.translate(-(X-8),-(Y-12));drawBuilding(cc,o)},'#2A1A0C');c.drawImage(im,X-8,Y-12)}
 }
 if(sc.nome==='casa'){const wx=5*TS+6,wy=3;R(c,'#5A3414',wx-1,wy-1,22,20);R(c,'#9AD8F0',wx+1,wy+1,18,16);R(c,'#D8F4FF',wx+2,wy+2,4,3);R(c,'#5A3414',wx+10,wy+1,1,16);R(c,'#5A3414',wx+1,wy+9,18,1);R(c,'#78C850',wx+1,wy+12,18,5);R(c,'#3E8A34',wx+12,wy+6,5,6);
  R(c,'#D8402A',wx-3,wy-1,3,20);R(c,'#D8402A',wx+21,wy-1,3,20);R(c,'#F06A50',wx-3,wy-1,1,20);R(c,'#7A4A22',wx-4,wy-2,30,2)}
 c.font='8px Silkscreen, monospace';c.textAlign='center';
 for(const [t,x,y] of sc.labels){const w=Math.ceil(c.measureText(t).width),bx=Math.round(x*TS-w/2-4),by=Math.round(y*TS-9);R(c,'#4A2A10',bx-1,by-1,w+10,13);R(c,'#B8742E',bx,by,w+8,11);R(c,'#D8944A',bx,by,w+8,1);R(c,'#8A5228',bx,by+10,w+8,1);c.fillStyle='#4A2A10';c.fillText(t,x*TS+1,y*TS+1);c.fillStyle='#FFF4D6';c.fillText(t,x*TS,y*TS)}
}
let camX=0,camY=0,QB=[];
function draw(t){
 if(!G||!scene)return;
 const sc=scene;
 camX=clamp(G.px*TS-VW/2,0,Math.max(0,sc.W*TS-VW));camY=clamp(G.py*TS-VH/2,0,Math.max(0,sc.H*TS-VH));
 if(sc.W*TS<VW)camX=(sc.W*TS-VW)/2;if(sc.H*TS<VH)camY=(sc.H*TS-VH)/2;
 [camX,camY]=camAjusta(camX,camY,sc);{const sh=tremor();camX+=sh[0];camY+=sh[1]}
 R(ctx,'#16241A',0,0,VW,VH);
 ctx.save();ctx.translate(-camX,-camY);
 if(typeof desenhaFora==='function')desenhaFora(ctx,sc);
 ctx.drawImage(bgCanvas,0,0);
 drawAnimTiles(ctx,t);
 drawPradArea(ctx,t);
 drawPerigos(ctx,t);
 const list=[];
 for(const o of sc.objs){if(o.k==='slot')list.push({y:o.y+o.h,f:()=>drawSlot(ctx,o,t)});else if(o.k==='arvore')list.push({y:o.y+o.h,f:()=>drawTree(ctx,o,t)});else if(o.k==='deco')list.push({y:o.y+o.h,f:()=>drawDeco(ctx,o,t)});else if(o.k==='movel')list.push({y:o.chao?-1:o.y+o.h,f:()=>drawMovel(ctx,o,t)});else if(o.k==='spot')list.push({y:o.y+o.h-.01,f:()=>drawSpot(ctx,o,t)});else if(o.k==='galho')list.push({y:o.y+o.h,f:()=>drawGalho(ctx,o)});else if(o.k==='npc')list.push({y:o.y+.9,f:()=>drawNPC(ctx,o,t)});else if(o.k==='agro')list.push({y:o.y+o.h,f:()=>drawAgro(ctx,o,t)});else if(o.k==='placaagro')list.push({y:o.y+o.h,f:()=>drawPlacaAgro(ctx,o)});else if(o.k==='ponto')list.push({y:o.y+o.h,f:()=>drawPonto(ctx,o)});else if(DESENHO_OBJ[o.k])list.push({y:o.y+(o.yo!=null?o.yo:o.h),f:()=>DESENHO_OBJ[o.k](ctx,o,t)})}
 for(const id of petsNaCena()){const p=PETR[id];if(p)list.push({y:p.y,f:()=>drawPet(ctx,id,p,t)})}
 for(const g of gentesNaCena())list.push({y:g.y,f:()=>drawGente(ctx,g,t)});
 for(const o of objsDinamicos())if(DESENHO_OBJ[o.k])list.push({y:o.y+o.h,f:()=>DESENHO_OBJ[o.k](ctx,o,t)});
 list.push({y:G.py,f:()=>drawPlayer(ctx,t)});
 for(const a of BICHO)if(!BICHOS[a.k].voa)list.push({y:a.y/TS,f:()=>drawBicho(ctx,a,t)});
 list.sort((a,b)=>a.y-b.y).forEach(e=>e.f());
 drawParticulas(ctx,t);
 drawComedouro(ctx,t);
 for(const a of BICHO)if(BICHOS[a.k].voa)drawBicho(ctx,a,t);
 for(const o of sc.objs)if(o.k==='arvore'&&marimbondo(o)&&(tem('drone')||Math.hypot(o.x+o.w/2-G.px,o.y+o.h-G.py)<3.5)){const nx=Math.round((o.x+o.w/2)*TS)+7,ny=Math.round(o.y*TS)+2;R(ctx,'#3A3A30',nx,ny-3,1,3);R(ctx,'#5A5448',nx-3,ny,7,8);R(ctx,'#8A8474',nx-2,ny+1,5,6);R(ctx,'#6A6458',nx-2,ny+3,5,1);R(ctx,'#2A2A20',nx,ny+6,1,1);for(let i=0;i<3;i++){const a=t*5+i*2.1;R(ctx,i%2?'#F2C230':'#2A2A20',nx+Math.round(Math.cos(a)*8),ny+3+Math.round(Math.sin(a*1.4)*5),2,1)}}
 QB=[];
 // 1.8.6: etiqueta de informação pequena, ao pé da árvore (lado direito do tronco) ou na porta do prédio, só quando o jogador está perto
 for(const o of (typeof telaLimpa==='function'&&telaLimpa()?[]:sc.objs)){let show=false;const dist=Math.hypot(o.x+o.w/2-G.px,o.y+o.h-G.py);if(o.k==='arvore')show=dist<5.5;else if(['casa','galpao','exped','torneira'].includes(o.k))show=dist<7;else if(o.k==='slot'){const s=G.slots[o.a][o.i];show=s.on&&dist<4}
  if(!show||(typeof LEVE!=='undefined'&&LEVE.on&&o!==alvoAtual))continue;const bw=9,bh=8;let bx,by;if(o.k==='arvore'){bx=Math.round((o.x+o.w/2)*TS)+5;by=Math.round((o.y+o.h)*TS)-13}else if(o.k==='slot'){bx=Math.round((o.x+o.w)*TS)-bw-2;by=Math.round(o.y*TS)-6}else{bx=Math.round((o.x+o.w)*TS)-bw-3;by=Math.round((o.y+o.h)*TS)-bh-3}QB.push({x:bx,y:by,w:bw,h:bh,o});
  if(o.k!=='slot')R(ctx,'#5A3414',bx+4,by+bh,1,4);R(ctx,'#2A3A14',bx-1,by-1,bw+2,bh+2);R(ctx,'#F4EFD6',bx,by,bw,bh);R(ctx,'#8CC46A',bx,by,bw,1);R(ctx,'#2A5A2A',bx+3,by+2,3,1);R(ctx,'#2A5A2A',bx+5,by+3,1,1);R(ctx,'#2A5A2A',bx+4,by+4,1,1);R(ctx,'#2A5A2A',bx+4,by+6,1,1)}
 const qt=G.tut==='off'?null:questAlvo();
 if(qt){const ax=qt.x*TS,ay=qt.y*TS-14+Math.sin(t*6)*2;const sx=ax-camX,sy=ay-camY;
  if(sx>8&&sx<VW-8&&sy>30&&sy<VH-8){R(ctx,'#6b4e08',ax-5,ay-7,11,6);R(ctx,'#F2C230',ax-4,ay-6,9,4);for(let i=0;i<5;i++)R(ctx,i===4?'#6b4e08':'#F2C230',ax-4+i,ay-2+i,9-i*2,1)}
  else{const cx=clamp(sx,12,VW-12)+camX,cy=clamp(sy,40,VH-60)+camY;const ang=Math.atan2(sy-(cy-camY),sx-(cx-camX));ctx.save();ctx.translate(cx,cy);ctx.rotate(ang);R(ctx,'#6b4e08',-6,-5,13,10);ctx.fillStyle='#F2C230';ctx.beginPath();ctx.moveTo(6,0);ctx.lineTo(-5,-4);ctx.lineTo(-5,4);ctx.closePath();ctx.fill();ctx.restore()}}
 if(alvoAtual){const o=alvoAtual;ctx.strokeStyle='#F2C230';ctx.lineWidth=1;const b=Math.floor(t*4)%2;ctx.strokeRect(o.x*TS-1.5-b,o.y*TS-1.5-b,o.w*TS+3+b*2,o.h*TS+3+b*2)}
 ctx.restore();
 drawSombra(t);
 drawClima(t);
 drawLuz(t);
 const m=mes();if(G.energia<20){ctx.fillStyle='rgba(20,10,40,.25)';ctx.fillRect(0,0,VW,VH)}
}


/* ---------- bichos (só ambientação) ---------- */
const BICHOS={
 sagui:{nome:'Sagui-de-tufo-preto',fato:'Come frutos, insetos e a goma das árvores, e ajuda a espalhar sementes pela mata.',vel:22,cenas:{mata:3,viveiro:1}},
 coral:{nome:'Coral-verdadeira',fato:'Muito venenosa, mas tímida. Os anéis coloridos são um aviso: não mexa e deixe passar.',vel:9,cenas:{mata:2}},
 tucano:{nome:'Tucano-toco',fato:'Engole frutos inteiros e solta as sementes longe dali. É um grande plantador de florestas.',vel:38,voa:1,cenas:{mata:2,viveiro:1}},
 capivara:{nome:'Capivara',fato:'O maior roedor do mundo. Vive perto de rios e das matas ciliares.',vel:9,cenas:{mata:2}},
 tatu:{nome:'Tatu-galinha',fato:'Cava tocas e revira o solo atrás de insetos e minhocas.',vel:26,cenas:{mata:2,viveiro:1}},
 quati:{nome:'Quati',fato:'Anda em bando com a cauda listrada levantada e come frutos caídos e bichinhos.',vel:18,cenas:{mata:2}},
 queroquero:{nome:'Quero-quero',fato:'Faz ninho no chão e defende os filhotes com gritos e voos rasantes.',vel:8,cenas:{viveiro:3}},
 bemtevi:{nome:'Bem-te-vi',fato:'Canta o próprio nome e caça os insetos que aparecem no viveiro.',vel:34,voa:1,cenas:{viveiro:3,mata:1}},
 sanhaco:{nome:'Sanhaço-cinzento',fato:'Adora frutas maduras e espalha as sementes de muitas árvores nativas.',vel:34,voa:1,cenas:{}},
 saira:{nome:'Saíra-sete-cores',fato:'Uma das aves mais coloridas da Mata Atlântica. Come frutinhas e insetos no alto das árvores.',vel:30,voa:1,cenas:{}},
 sabia:{nome:'Sabiá-laranjeira',fato:'Ave-símbolo do Brasil. Come frutos e minhocas e canta forte no começo da primavera.',vel:30,voa:1,cenas:{agro:1}},
 morpho:{nome:'Borboleta-azul (Morpho)',fato:'O azul das asas não vem de tinta: é a luz refletindo em escamas microscópicas.',vel:16,voa:1,cenas:{mata:2,viveiro:2}}
};
let BICHO=[],proxBicho=6;
for(const [k,n] of [['bemtevi',2],['queroquero',2],['morpho',2],['tatu',1]])BICHOS[k].cenas.agro=n;
let COM=[],proxCom=3;
function comedouroObj(){return scene.nome==='viveiro'&&G.comedouro>0?scene.objs.find(o=>o.k==='spot'&&G.spot[o.i]==='comedouro'):null}
function updateComedouro(dt){const o=comedouroObj();if(!o){COM=[];return}
 const cx=o.x*TS+8,ty=o.y*TS-1;proxCom-=dt;
 if(proxCom<=0&&COM.length<2){proxCom=rnd(5,12);const k=pick(['sagui','sagui','sanhaco','saira','sabia','tucano','bemtevi']);
  if(!COM.some(a=>a.k===k)){const lado=COM.length?-COM[0].lado:(Math.random()<.5?-1:1),px=k==='sagui'?cx:cx+lado*5;
   COM.push(k==='sagui'?{k,lado,x:cx,y:ty-48,tx:px,ty:ty,st:'vai',t:0,dir:1,fase:0,pausa:0,dur:rnd(6,10)}:{k,lado,x:px+lado*140,y:ty-60,tx:px,ty:ty,st:'vai',t:0,dir:-lado,fase:Math.random()*6,pausa:0,dur:rnd(4,8)})}}
 for(const a of COM){a.t+=dt;a.age=a.t;
  if(a.st==='come'){a.pausa=1;if(a.t>a.dur){a.st='sai';a.t=0;a.tx=a.k==='sagui'?a.x:a.x+a.lado*150;a.ty=a.k==='sagui'?a.y-60:a.y-70;a.dir=a.k==='sagui'?a.dir:a.lado}continue}
  a.pausa=0;const dx=a.tx-a.x,dy=a.ty-a.y,d=Math.hypot(dx,dy),v=a.k==='sagui'?18:60;
  if(d<1.2){if(a.st==='vai'){a.st='come';a.t=0;a.x=a.tx;a.y=a.ty;if(a.k!=='sagui')a.dir=-a.lado}else a.fim=1}else{a.x+=dx/d*Math.min(d,v*dt);a.y+=dy/d*Math.min(d,v*dt)}}
 COM=COM.filter(a=>!a.fim)}
function drawComedouro(c,t){for(const a of COM){const tt=a.st==='come'&&BICHOS[a.k].voa?(Math.floor(t*3)%2?0:.13):t,yy=a.st==='come'&&BICHOS[a.k].voa?Math.floor(t*4+a.fase)%2:0,b=Object.assign({},a,{x:Math.round(a.x),y:Math.round(a.y)+yy});
 comContorno(c,b.x,b.y,cc=>drawBichoRaw(cc,b,tt,1),'#1A140C')}}
function updateBichos(dt){
 if(scene.nome==='casa'){BICHO=[];return}
 proxBicho-=dt;if(!Object.values(BICHOS).some(b=>b.cenas[scene.nome]))return;
 if(proxBicho<=0){proxBicho=rnd(12,26);if(BICHO.length<2){
  const op=Object.entries(BICHOS).filter(([k,b])=>b.cenas[scene.nome]);const tot=op.reduce((a,[k,b])=>a+b.cenas[scene.nome],0);let r=Math.random()*tot,k=op[0][0];for(const [kk,b] of op){r-=b.cenas[scene.nome];if(r<=0){k=kk;break}}
  const b=BICHOS[k],dir=Math.random()<.5?1:-1;
  const y=b.voa?camY+rnd(40,VH*.55):camY+rnd(50,VH-40);
  BICHO.push({k,dir,x:dir>0?camX-14:camX+VW+14,y,y0:y,age:0,pausa:0,fase:Math.random()*6})}}
 for(const a of BICHO){const b=BICHOS[a.k];a.age+=dt;
  if(a.pausa>0){a.pausa-=dt;continue}
  if(!b.voa&&Math.random()<dt*.25)a.pausa=rnd(.6,1.8);
  a.x+=a.dir*b.vel*dt;if(b.voa)a.y=a.y0+Math.sin(a.age*(a.k==='morpho'?4:2)+a.fase)*(a.k==='morpho'?6:3)}
 BICHO=BICHO.filter(a=>a.age<60&&a.x>camX-40&&a.x<camX+VW+40);
}
function drawBicho(c,a,t){if(BICHOS[a.k].voa||a.k==='coral'||true){const ax=Math.round(a.x),ay=Math.round(a.y);if(!BICHOS[a.k].voa)R(c,'rgba(0,0,0,.2)',ax-5,ay-1,10,2);comContorno(c,ax,ay,cc=>drawBichoRaw(cc,a,t,1),'#1A140C')}}
function drawBichoRaw(c,a,t,semSombra){
 const x=Math.round(a.x),y=Math.round(a.y),d=a.dir,P=(dx,dy,w,h,col)=>R(c,col,d>0?x+dx:x-dx-w,y+dy,w,h);
 const andando=a.pausa<=0,pe=andando?Math.floor(t*8+a.fase)%2:0;
 if(!semSombra&&!BICHOS[a.k].voa)R(c,'rgba(0,0,0,.2)',x-5,y-1,10,2);
 switch(a.k){
  case 'sagui':for(let i=0;i<7;i++)P(-4-i,-4+(i>3?i-3:0)-(i===6?1:0),1,1,i%2?'#2A2A2A':'#A8A8A0');
   P(-3,-6,6,3,'#8A8A80');P(-3,-3,1,2+pe,'#555');P(2,-3,1,3-pe,'#555');P(2,-9,4,4,'#4A3A30');P(4,-8,2,2,'#D8C8A8');P(5,-8,1,1,'#000');P(1,-10,1,3,'#F4F4F0');P(5,-11,1,2,'#F4F4F0');break;
  case 'coral':{const band=['#D8342C','#111','#F2E8C8','#111'];for(let i=13;i>=0;i--)P(-Math.round(i*1.4),-2+Math.round(Math.sin(t*7-i*.8)*1.5),2,2,band[i%4]);P(1,-2+Math.round(Math.sin(t*7)*1.5),3,2,'#111');P(2,-2+Math.round(Math.sin(t*7)*1.5),1,1,'#F2E8C8');break}
  case 'tucano':{const up=Math.floor(t*6+a.fase)%2;P(-6,-3,3,2,'#111');P(-3,-4,6,4,'#111');P(1,-4,2,2,'#F4EFD6');P(2,-5,1,1,'#3A8AE0');P(3,-5,5,2,'#F28A1E');P(7,-5,1,2,'#111');P(-2,up?-8:-1,4,up?4:3,'#262626');P(-2,0,3,1,'#D8342C');break}
  case 'capivara':P(-6,-7,12,6,'#8A6038');P(-6,-7,12,1,'#9A7048');P(4,-9,5,5,'#7A5230');P(8,-7,2,3,'#5A3A20');P(5,-10,1,1,'#5A3A20');P(7,-8,1,1,'#111');P(-5,-1,2,1+pe,'#5A3A20');P(3,-1,2,2-pe,'#5A3A20');break;
  case 'tatu':P(-7,-2,3,1,'#8A7A60');P(-4,-5,8,4,'#9A8A70');P(-2,-5,1,4,'#6A5A48');P(1,-5,1,4,'#6A5A48');P(4,-3,3,2,'#A89878');P(4,-5,1,2,'#A89878');P(6,-3,1,1,'#111');P(-3,-1,1,1+pe,'#6A5A48');P(2,-1,1,2-pe,'#6A5A48');break;
  case 'quati':for(let i=0;i<7;i++)P(-5,-12+i,2,1,i%2?'#3A2414':'#C89A60');P(-4,-6,8,4,'#8A5A30');P(4,-7,3,3,'#7A4A28');P(7,-6,2,1,'#3A2414');P(5,-6,1,1,'#F4EFD6');P(-3,-2,1,2+pe,'#3A2414');P(2,-2,1,2-pe,'#3A2414');break;
  case 'queroquero':{const bica=!andando&&Math.floor(t*3)%2;P(-3,-7,6,3,'#9A9A90');P(-4,-6,2,2,'#111');P(1,-7,2,2,'#111');P(-2,-4,4,1,'#F4F4F0');P(2,bica?-6:-10,3,3,'#9A9A90');P(4,bica?-5:-9,1,2,'#111');P(1,bica?-7:-11,2,1,'#111');P(5,bica?-5:-9,1,1,'#D84030');P(-1,-4,1,4,'#D84030');P(1,-4,1,4,'#D84030');break}
  case 'bemtevi':{const up=Math.floor(t*8+a.fase)%2;P(-5,-4,2,2,'#7A5A3A');P(-3,-5,6,4,'#F2D020');P(-3,up?-8:-5,5,up?3:2,'#7A5A3A');P(2,-8,4,3,'#111');P(2,-7,4,1,'#F4F4F0');P(6,-7,2,1,'#111');break}
  case 'sanhaco':{const up=Math.floor(t*8+a.fase)%2;P(-5,-4,2,2,'#6A80A0');P(-3,-5,6,4,'#9AB0C8');P(-3,up?-8:-5,5,up?3:2,'#5A8AC0');P(2,-8,4,3,'#9AB0C8');P(4,-7,1,1,'#111');P(6,-7,2,1,'#3A3A3A');break}
  case 'saira':{const up=Math.floor(t*8+a.fase)%2;P(-5,-4,2,2,'#111');P(-3,-5,6,4,'#111');P(-3,-2,6,1,'#40B8E0');P(-4,-4,1,2,'#F28A1E');P(-3,up?-8:-5,5,up?3:2,'#2A6AC8');P(2,-8,4,3,'#3ADCA0');P(4,-7,1,1,'#111');P(6,-7,1,1,'#222');break}
  case 'sabia':{const up=Math.floor(t*8+a.fase)%2;P(-5,-4,2,2,'#7A5A3A');P(-3,-5,6,4,'#8A6A4A');P(-2,-3,5,2,'#E8862A');P(-3,up?-8:-5,5,up?3:2,'#6A4A2A');P(2,-8,4,3,'#8A6A4A');P(4,-7,1,1,'#111');P(6,-7,2,1,'#D8B030');break}
  case 'morpho':{const w=Math.floor(t*10+a.fase)%2?3:1;R(c,'#2E7BE8',x-w,y-4,w,4);R(c,'#2E7BE8',x+1,y-4,w,4);R(c,'#7FC0FF',x-w,y-4,1,1);R(c,'#7FC0FF',x+w,y-4,1,1);R(c,'#111',x,y-4,1,4);break}
 }
}

/* ---------- movimento e entrada ---------- */
const keys={};let joy={x:0,y:0},moving=false,alvoAtual=null;
const DIRV={up:[0,-1],down:[0,1],left:[-1,0],right:[1,0]};
function solidAt(x,y){const tx=Math.floor(x),ty=Math.floor(y);if(tx<0||ty<0||tx>=scene.W||ty>=scene.H)return false;return scene.solid[ty*scene.W+tx]===1}
function blocked(x,y){return solidAt(x-.3,y-.25)||solidAt(x+.3,y-.25)||solidAt(x-.3,y-.02)||solidAt(x+.3,y-.02)}
function update(dt){
 if(paused||!G)return;
 let vx=(keys.ArrowRight||keys.d?1:0)-(keys.ArrowLeft||keys.a?1:0),vy=(keys.ArrowDown||keys.s?1:0)-(keys.ArrowUp||keys.w?1:0);
 if(!vx&&!vy){vx=joy.x;vy=joy.y}
 const m=Math.hypot(vx,vy);moving=m>.15;
 if(moving){if(m>1){vx/=m;vy/=m}const sp=velo()*dt*(lamaAqui()?.5:1)*lentidao();
  if(Math.abs(vx)>Math.abs(vy))G.dir=vx>0?'right':'left';else G.dir=vy>0?'down':'up';
  const nx=G.px+vx*sp;if(!blocked(nx,G.py))G.px=nx;const ny=G.py+vy*sp;if(!blocked(G.px,ny))G.py=ny;
  if(scene.nome==='viveiro'&&G.px>scene.W-.6){G.px=scene.W-1.3;G.dir='left';irParaMata(r=>{if(r){G.energia=clamp(G.energia+r.seeds*2-r.hits*3,0,enMax());ganhaXP(r.seeds*2)}entrarCena('mata',1.2,14.6);toast('Mata ciliar: procure árvores com frutos.')})}
  else if(scene.nome==='mata'&&G.px<.5){entrarCena('viveiro',SCN.viveiro.W-1.7,7.6)}
  else if(scene.nome==='casa'&&G.py>scene.H-.45){entrarCena('viveiro',4.5,5.8);G.dir='down'}
  else if(scene.nome==='viveiro'&&G.px<.45&&G.py>7.5&&G.py<10.5){G.px=1.2;G.dir='left';if(G.agro.comprado){entrarCena('agro',AW-1.6,3.9);G.dir='left'}else comprarAgro()}
  else if(scene.nome==='agro'&&G.px>scene.W-.55&&G.py>2.5&&G.py<5.5){entrarCena('viveiro',1.3,8.9);G.dir='right'}
  else if(scene.saidas){for(const s of scene.saidas)if(s.teste(G.px,G.py)){s.ir();break}}
 }
 relogio(dt);poeira(dt);checaPerigo();updatePets(dt);updateGente(dt);updateComedouro(dt);
 updateBichos(dt);
 alvoAtual=acharAlvo();
 const p=document.getElementById('prompt');const tx=alvoAtual?rotulo(alvoAtual):'';if(p.textContent!==tx)p.textContent=tx;const bi=document.getElementById('bInfo');const hi=!alvoAtual;if(bi.hidden!==hi)bi.hidden=hi;
}
function entrarCena(n,x,y){BICHO=[];proxBicho=rnd(5,12);G.cena=n;scene=SCN[n];G.px=x;G.py=y;buildBg()}
function acharAlvo(){
 const fx=G.px+DIRV[G.dir][0]*.7,fy=G.py-.3+DIRV[G.dir][1]*.7;let best=null,bd=1e9;
 for(const o of scene.objs.concat(petObjs(),gentesObjs(),objsDinamicos())){if(!o.act)continue;for(const [px,py,w] of [[fx,fy,1],[G.px,G.py-.3,1.6]]){const dx=Math.max(o.x-px,0,px-(o.x+o.w)),dy=Math.max(o.y-py,0,py-(o.y+o.h));const d=Math.hypot(dx,dy)*w;if(d<.75&&d<bd){bd=d;best=o}}}
 return best;
}
addEventListener('keydown',e=>{
 if(!document.getElementById('info').hidden){if(e.key==='Escape'||e.key==='i')fecharInfo();return}
 if(!document.getElementById('mg').hidden){mgKey(e,true);return}
 if(e.key==='Escape'){fecharSheet();return}
 if(!document.getElementById('sheet').hidden)return;
 const k=e.key.length===1?e.key.toLowerCase():e.key;keys[k]=true;
 if(k===' '||k==='e'||k==='Enter'){e.preventDefault();if(!e.repeat){A_BTN.segura=true;agir()}}
 if(k==='g')abrirGestao();
 if(k==='m')abrirMapa();
 if(k==='b')abrirMochila();
 if(k==='i')infoObj(alvoAtual);
 if(k.startsWith('Arrow'))e.preventDefault();
});
addEventListener('keyup',e=>{if(e.key===' '||e.key==='e'||e.key==='E'||e.key==='Enter')A_BTN.segura=false;if(!document.getElementById('mg').hidden){mgKey(e,false)}const k=e.key.length===1?e.key.toLowerCase():e.key;keys[k]=false});
(function(){const j=document.getElementById('joy'),kn=document.getElementById('knob');let id=null;
 const mv=e=>{const r=j.getBoundingClientRect();let dx=e.clientX-(r.left+r.width/2),dy=e.clientY-(r.top+r.height/2);const d=Math.hypot(dx,dy),mx=r.width/2-12;if(d>mx){dx*=mx/d;dy*=mx/d}kn.style.transform=`translate(${dx}px,${dy}px)`;joy={x:dx/mx,y:dy/mx}};
 j.addEventListener('pointerdown',e=>{id=e.pointerId;j.setPointerCapture(id);mv(e)});
 j.addEventListener('pointermove',e=>{if(e.pointerId===id)mv(e)});
 const end=()=>{id=null;joy={x:0,y:0};kn.style.transform=''};j.addEventListener('pointerup',end);j.addEventListener('pointercancel',end);
})();
// 1.13: o botão A age ao encostar o dedo (e sabe quando está sendo segurado: regar, js/maos.js); o clique sem toque (teclado, leitor de tela) continua valendo
const A_BTN={segura:false,ult:-1e9};
{const b=document.getElementById('bAct');b.addEventListener('pointerdown',e=>{if(e.button)return;A_BTN.ult=performance.now();A_BTN.segura=true;try{b.setPointerCapture(e.pointerId)}catch(err){}agir()});
 for(const ev of ['pointerup','pointercancel','lostpointercapture'])b.addEventListener(ev,()=>{A_BTN.segura=false});addEventListener('blur',()=>{A_BTN.segura=false});
 b.addEventListener('click',()=>{if(performance.now()-A_BTN.ult<900)return;agir()});b.addEventListener('contextmenu',e=>e.preventDefault())}
document.getElementById('bGest').addEventListener('click',()=>abrirGestao());
document.getElementById('bMapa').addEventListener('click',()=>{if(!paused)abrirMapa()});
document.getElementById('bMoc').addEventListener('click',()=>{if(!paused)abrirMochila()});
document.getElementById('bSom').addEventListener('click',e=>{e.stopPropagation();alternaSom()});marcaSom();
document.getElementById('hNv').addEventListener('click',()=>{if(G&&!paused){gTab='nivel';abrirGestao()}});
document.getElementById('bInfo').addEventListener('click',()=>{if(!paused)infoObj(alvoAtual)});
document.getElementById('obj').addEventListener('click',e=>{if(e.target.closest('[data-skip]')){pularTutorial()}});
cv.addEventListener('pointerdown',e=>{if(paused||!G)return;const wx=e.clientX*VW/innerWidth+camX,wy=e.clientY*VH/innerHeight+camY;for(const a of COM)if(Math.abs(wx-a.x)<11&&wy>a.y-15&&wy<a.y+4){const b=BICHOS[a.k];return toast(`${b.nome}: ${b.fato} Bicho silvestre a gente só admira de longe.`,6000)}for(const a of BICHO)if(Math.abs(wx-a.x)<11&&wy>a.y-15&&wy<a.y+4){const b=BICHOS[a.k];a.pausa=2;return toast(`${b.nome}: ${b.fato}`,5500)}for(const b of QB)if(wx>=b.x-3&&wx<=b.x+b.w+3&&wy>=b.y-3&&wy<=b.y+b.h+3)return infoObj(b.o)});

/* ---------- HUD ---------- */
let toastT=0;
function toast(t,ms=2600){const el=document.getElementById('toast');el.textContent=t;el.classList.remove('hide');clearTimeout(toastT);toastT=setTimeout(()=>el.classList.add('hide'),ms)}
// Tutorial guiado: no máximo 5 passos, com seta amarela. Pode ser pulado a qualquer momento (js/tutorial.js).
const QUESTS=[
 ['encheu','Ande até a torneira (siga a seta amarela) e aperte A ou Espaço para encher o regador.'],
 ['regou','Regue a bancada de embaúba: segure A e solte no verde.'],
 ['vendeu','Ponha as mudas de angico prontas na caixa de vendas (expedição). Elas são vendidas à noite, enquanto você dorme.'],
 ['semeou','Semeie a aroeira numa bancada vazia. (O guapuruvu tem casca dura: antes, passe a lixa no galpão.)'],
 ['dormiu','Entre em casa e durma na cama. É à noite que as sementes germinam e as mudas crescem.']
];
// no celular o texto fala só do botão A, e a linha de baixo já manda seguir a seta
const COM_TOQUE=matchMedia('(pointer:coarse)').matches;
const textoObjetivo=t=>COM_TOQUE?t.replace(' (siga a seta amarela)','').replace(' ou Espaço',''):t;
function hud(){
 if(!G)return;
 document.getElementById('hDia').innerHTML=`<b>${dataTxt()}</b> <b style="color:${G.hora>=22*60?'#B0301E':'#3A2412'}">${horaTxt()}</b> <span title="${CLIMA[G.clima||'sol'][1]}">${CLIMA[G.clima||'sol'][0]}</span>${typeof EFEITO!=='undefined'?Object.keys(EFEITO).filter(buff).map(e=>` <span class="tag g" title="${EFEITO[e][1]}">${EFEITO[e][0]}</span>`).join(''):''}`;
 const din=document.getElementById('hDin');din.innerHTML=`<b style="color:${G.din<0?'#B0301E':'#8A5A00'}">${brl(G.din)}</b>`;
 const en=document.getElementById('hEn');en.style.width=Math.min(100,G.energia/enMax()*100)+'%';en.className=G.energia<enMax()*.25?'low':'';{const n=document.getElementById('hEnN'),tx=`${Math.round(G.energia)}/${enMax()}`;if(n&&n.textContent!==tx)n.textContent=tx}
 const nv=document.getElementById('hNv'),nvh=`<b>Nv ${G.nivel}</b><span class="en xp"><i style="width:${G.nivel>=NVMAX?100:Math.round(G.xp/xpPara(G.nivel)*100)}%"></i></span>${G.pts?'<b style="color:#2E7A2A">+1</b>':''}`;if(nv.dataset.h!==nvh){nv.dataset.h=nvh;nv.innerHTML=nvh}
 document.getElementById('hReg').innerHTML=`Regador <b style="color:#2F7FC8">${G.equipe.rega?'ajudante':G.regador+'/'+regMax()}</b>`;
 const q=QUESTS.find(([k])=>!G.q[k]);const el=document.getElementById('obj');
 if(!q&&G.tut==='on'){G.tut='fim';if(G.dia<8)toast('Tutorial concluído! Agora colete frutos na mata (saída à direita), use o ? para aprender e a Gestão para planejar.',6500)}
 const esp=Object.keys(G.stats.esp).length;
 const html=q&&G.tut!=='off'?`Objetivo: ${textoObjetivo(q[1])}<div class="tutl"><small>Tutorial ${QUESTS.indexOf(q)+1} de ${QUESTS.length} · siga a seta amarela</small><button class="skip" data-skip="1">Pular tutorial</button></div>`:htmlMeta();
 if(el.innerHTML!==html)el.innerHTML=html;
 // o painel do objetivo fica transparente quando o personagem passa por baixo dele
 const r=el.getBoundingClientRect(),x=(G.px*TS-camX)*innerWidth/VW,y=(G.py*TS-camY)*innerHeight/VH,k=innerWidth/VW;
 el.classList.toggle('sobre',!paused&&r.width>0&&x>r.left-8*k&&x<r.right+8*k&&y>r.top&&y-14*k<r.bottom);
}
function rotulo(o){
 if(o.k==='casa')return 'Entrar em casa';
 if(o.k==='movel')return ({cama:'Dormir',espelho:'Espelho: mudar o visual',mesa:'Catálogo de compras',radio:'Ligar o rádio',estante:'Estante: guia das espécies',fogao:G.cafe?'Fogão (café já tomado)':'Passar um café',filtro:'Beber água do filtro',viola:'Tocar viola',aquario:'Aquário de lambaris'})[o.m]||'';
 if(o.k==='spot'){const id=G.spot[o.i];return id==='comedouro'?`Comedouro (${G.comedouro>0?'com frutas':'vazio'})`:id?ITEM[id].n:'Espaço livre: decorar'}
 if(o.k==='galho')return 'Tirar galho caído';
 if(o.k==='npc')return G.visita?`Conversar: ${VIS[G.visita.tipo].nome}`:'';
 if(o.k==='placaagro')return 'Placa: como funciona a agrofloresta';
 if(o.k==='pet'){const p=G.pets[o.id];return `${ITEM[o.id].n}${p.fome<30?' (com fome)':p.alegria>=75?' (feliz)':p.alegria<40?' (tristinho)':''}`}
 if(o.k==='agro'){const p=G.agro.p[o.i];if(!p)return 'Canteiro livre: plantar';const n=p.c==='nat'?SP[p.sp].nome:CULT[p.c].n;return p.prog>=1?(p.c!=='nat'||FRUTA_NAT[p.sp]?`Colher ${n}`:`${n} (árvore adulta)`):`${n} · ${Math.round(p.prog*100)}%`}
 if(o.k==='ponto')return 'Ponto de ônibus';
 if(ROTULO_OBJ[o.k])return ROTULO_OBJ[o.k](o);
 if(o.k==='galpao')return 'Entrar no galpão de sementes';
 if(o.k==='exped')return 'Expedição e vendas';
 if(o.k==='torneira')return G.equipe.rega?'Torneira':'Encher regador';
 if(o.k==='arvore'){const d=SP[o.sp];if(G.coletados[o.id])return `${d.nome}: já coletada hoje`;return temFruto(o.sp)?`Coletar ${d.nome}${d.raro?' (rara!)':''}${SAFRA_TXT[safraFase(o.sp)]?' · '+SAFRA_TXT[safraFase(o.sp)]:''}`:`${d.nome} (sem frutos agora)`}
 if(o.k==='slot'){const s=G.slots[o.a][o.i],nm=`${AREA[o.a]} ${o.i+1}`;if(!s.on)return `Comprar ${nm.toLowerCase()} · ${brl(SLOT_C[o.a])}`;if(s.lote==null)return `${nm}: semear`;const l=lote(s.lote);
  if(s.formiga)return `${nm}: formigas!`;return `${nm}: ${SP[l.sp].nome} · água ${Math.round(s.agua)}%`}
 return '';
}

/* ---------- interações ---------- */
function agir(){
 if(paused||!G||G.fim)return;const o=alvoAtual;if(!o)return;
 if(o.k==='casa')return entrarCasa();
 if(o.k==='movel')return acaoMovel(o);
 if(o.k==='spot')return abrirSpot(o);
 if(o.k==='galpao')return entrarGalpao();
 if(o.k==='exped')return abrirExped();
 if(o.k==='torneira'){if(G.equipe.rega){toast('O ajudante cuida da rega.');return}if(G.regador>=regMax()){toast('O regador já está cheio.');return}if(!cansa(1))return;G.regador=regMax();G.q.encheu=1;toast(`Regador cheio: dá para regar ${regMax()} lotes.`);return}
 if(o.k==='arvore')return coletarArvore(o);
 if(o.k==='slot')return agirSlot(o);
 if(o.k==='galho'){if(!cansa(4))return;G.galhos=G.galhos.filter(([x,y])=>x!==o.x||y!==o.y);aplicarDia();ganhaXP(4);return toast('Galho tirado do caminho. Ele vira cobertura morta nos canteiros.')}
 if(o.k==='npc')return abrirVisita();
 if(o.k==='pet')return abrirPet(o.id);
 if(o.k==='agro')return abrirAgro(o);
 if(o.k==='placaagro')return agroInfo();
 if(o.k==='ponto')return abrirOnibus();
 if(ACAO_OBJ[o.k])return ACAO_OBJ[o.k](o);
}
function sheet(title,body,btns=[]){
 paused=true;const s=document.getElementById('sheet');s.hidden=false;
 s.innerHTML=`<div class="box"><div class="bh"><h2>${title}</h2><button data-x="close">Fechar</button></div><div class="bb">${body}${btns.length?`<div class="row">${btns.map((b,i)=>`<button class="${b.cls||''}" data-b="${i}" ${b.dis?'disabled':''}>${b.t}</button>`).join('')}</div>`:''}</div></div>`;
 paintIcons(s);
 s.onclick=e=>{const b=e.target.closest('button');if(!b){if(e.target===s)fecharSheet();return}if(b.dataset.x==='close')return fecharSheet();if(b.dataset.info)return info(b.dataset.info);if(b.dataset.b!=null){const f=btns[+b.dataset.b].f;f&&f()}else if(b.dataset.fn){(SHEETFN[b.dataset.fn]||(()=>{}))(b.dataset)}};
}
const SHEETFN={};
function fecharSheet(){if(!G||G.fim)return;const s=document.getElementById('sheet');s.hidden=true;s.innerHTML='';paused=false;hud();salvar()}
function tagsLote(l){
 const d=SP[l.sp],t=[];t.push(`<span class="tag ${d.g==='P'?'y':''}">${d.g==='P'?'Pioneira':'Não pioneira'}</span>`);
 t.push(l.matrizes>=12?`<span class="tag g">${l.matrizes} matrizes · diversidade</span>`:`<span class="tag">${l.matrizes} matrizes</span>`);
 if(['frutos','sementes'].includes(l.fase))t.push(`<span class="tag ${l.viab<.5?'r':l.viab>.8?'g':''}">viabilidade ${pct(l.viab)}</span>`);
 if(l.fase==='sementes'){t.push(`<span class="tag">${d.comp}</span>`);if(l.local==='camara')t.push('<span class="tag b">câmara fria</span>');if(l.trat)t.push('<span class="tag g">tratada</span>')}
 if(l.adubo>0)t.push('<span class="tag g">adubada</span>');
 if(l.fase==='pronta'&&l.idade>20)t.push('<span class="tag r">passou do ponto</span>');
 return `<div class="tags">${t.join('')}</div>`;
}
const FASE_TXT={grandecresc:'Crescendo no saco grande',grande:'Muda grande pronta',arvcresc:'Crescendo no vaso',arvore:'Árvore pronta para venda',frutos:'Frutos',sementes:'Sementes',germinando:'Germinando',plantulas:'Plântulas para repicar',crescendo:'Crescendo',formada:'Formada, pronta para o sol',rustificando:'Rustificando',pronta:'Pronta para venda'};
function infoLote(l){
 const d=SP[l.sp];let x='';
 if(l.fase==='germinando')x=`Germinação prevista em cerca de ${Math.max(0,l.germEm-G.dia)} dia(s).`;
 if(l.fase==='plantulas')x=`Repique em até 4 dias (estágio de 2 a 4 folhas). Já são ${l.espera}.`;
 if(l.fase==='crescendo')x=`Crescimento ${pct(clamp(l.prog,0,1))}. Faltam cerca de ${Math.max(1,Math.ceil((1-l.prog)*cDias(l.sp)))} dias.`;
 if(l.fase==='formada')x=`Formada há ${l.espera} dia(s). Depois de 8 dias na sombra começa a estiolar.`;
 if(l.fase==='rustificando')x=`Rustificação: dia ${l.rust} de 4 a pleno sol.`;
 if(l.fase==='pronta')x=`Pronta há ${l.idade} dia(s). Venda em até 20 dias.`;
 if(l.fase==='grandecresc'||l.fase==='arvcresc')x=`Crescendo no ${l.fase==='grandecresc'?'saco de 5 L':'vaso de 50 L'}: ${pct(clamp(l.prog,0,1))}. Faltam cerca de ${Math.max(1,Math.ceil((1-l.prog)*diasTam(l.sp,l.fase==='grandecresc'?'grande':'arvore')))} dias.`;
 if(l.fase==='grande'||l.fase==='arvore')x=`${l.fase==='grande'?'Muda grande':'Árvore'} pronta há ${l.idade} dia(s). Vale ${l.fase==='grande'?5:25} vezes o preço da muda.`;
 if(l.fase==='crescendo'&&l.prog>=.5)x+=' Já pode ser vendida como mudinha no balcão.';
 const ik=l.fase==='frutos'?'fruto':['sementes','germinando'].includes(l.fase)?'semente':'muda';
 return `<div class="card"><h3>${ico(ik,l.sp)}${d.nome} <span class="dim sm">${l.code}</span>${qb('sp:'+l.sp)}</h3><div class="ci">${d.ci}</div><div><b class="px">${fmt(l.qtd)}</b> ${['frutos','sementes','germinando'].includes(l.fase)?'sementes':'mudas'} · ${FASE_TXT[l.fase]}${INFO_FASE[l.fase]?qb(INFO_FASE[l.fase]):''}</div>${tagsLote(l)}${x?`<div class="sm dim">${x}</div>`:''}</div>`;
}
function agirSlot(o){
 if(slotTravado(o))return abrirAmpliacao(ampDoSlot(o));
 const s=G.slots[o.a][o.i],nm=`${AREA[o.a]} ${o.i+1}`;
 if(!s.on){const c=SLOT_C[o.a];sheet(`Comprar ${nm.toLowerCase()}`,`<p>Ampliar ${o.a==='canteiro'?'a sementeira':o.a==='bancada'?'a casa de sombra':'a área de pleno sol'} custa ${brl(c)}.</p>`,[{t:`Comprar · ${brl(c)}`,cls:'y',dis:G.din<c,f:()=>{gastar(c);s.on=true;log(`Comprou ${nm.toLowerCase()}.`,'good');fecharSheet()}}]);return}
 if(s.lote==null)return (o.a==='grande'||o.a==='arvore')?menuEnvasar(o,s):menuSemear(o,s);
 const l=lote(s.lote);
 if(s.formiga)return mgFormigas(r=>{if(!cansa(4))return;s.formiga=false;ganhaXP(5);const f=clamp(r*0.05,0,.4);perde(l,f,'formigas');toast(r?`Formigas afastadas. ${r} chegaram às mudas.`:'Formigueiro controlado sem perdas!')});
 if(s.agua<60&&(G.regador>0)&&!G.equipe.rega)return regar(o,s);
 const btns=[];
 if(!G.equipe.rega)btns.push({t:`Regar (${G.regador}/${regMax()})`,dis:G.regador<=0,f:()=>{fecharSheet();regar(o,s)}});
 if(l.fase==='plantulas')btns.push({t:'Repicar para tubetes',cls:'y',f:()=>{fecharSheet();repicar(o,s,l)}});
 if(l.fase==='crescendo'&&!l.adubo)btns.push({t:'Adubar · R$ 15,00',f:()=>{if(!pode(15)||!cansa(2))return;gastar(15);l.adubo=6;log(`Adubação de cobertura em ${l.code}.`);fecharSheet();toast('Adubo aplicado: cresce mais rápido por 6 dias.')}});
 if(l.fase==='formada')btns.push({t:'Levar ao pleno sol',cls:'y',f:()=>{fecharSheet();levarSol(s,l)}});
 btnsExtra(l,s,o,btns);
 btns.push({t:'Descartar',cls:'r',f:()=>{sheet('Descartar lote?',`<p>As ${fmt(l.qtd)} unidades de ${SP[l.sp].nome} vão para a composteira.</p>`,[{t:'Descartar',cls:'r',f:()=>{remover(l);log(`${l.code} descartado.`);fecharSheet()}}])}});
 sheet(nm+qb(o.a),`${infoLote(l)}<div class="row sm"><span>Água</span><div class="meter b" style="flex:1"><i style="width:${clamp(s.agua,0,100)}%"></i></div><span class="px">${Math.round(s.agua)}%</span></div><p class="sm dim">Ideal entre 60% e 95%. Abaixo de 15% as mudas sofrem; acima de 100% o substrato encharca e dá tombamento.</p>`,btns);
}
function regar(o,s){
 if(G.regador<=0){toast('Regador vazio. Encha na torneira.');return}
 mgHold({titulo:'Regar',info:'torneira',instr:'Segure o botão para regar e solte na faixa verde (60% a 95%).',ini:s.agua,max:130,zona:tem('medidor')?[55,98]:[60,95],vel:55,btn:'Segurar para regar',un:'%',cor:'#4FA3E0'},v=>{
  if(!cansa(2))return;sfx('regar');G.regador--;s.agua=v;G.q.regou=1;ganhaXP(2);
  toast(v>100?'Encharcou! Risco de tombamento.':v>=60?'Rega no ponto.':'Ainda ficou seco.');
 });
}
function menuSemear(o,s){
 const ls=G.lotes.filter(l=>l.fase==='sementes');
 if(!ls.length){toast('Sem sementes no galpão. Colete na mata.');return}
 const nm=`${AREA[o.a]} ${o.i+1}`;
 if(o.a==='sol'){toast('O pleno sol é para rustificar. Semeie em canteiros ou bancadas.');return}
 const cap=CAP[o.a];
 SHEETFN.semear=ds=>{const l=lote(+ds.id);fecharSheet();
  const custo=o.a==='bancada'?Math.min(l.qtd,cap)*.3:10;if(!pode(custo)){toast('Dinheiro insuficiente para os insumos.');return}
  mgSemear(o.a,f=>{if(!cansa(6))return;semear(o,s,l,f)})};
 sheet(`Semear: ${nm}`+qb(o.a),`<p class="sm dim">${o.a==='canteiro'?`Canteiro de areia: até ${cap} sementes a lanço. Bom para sementes miúdas, que depois são repicadas.`:`Bancada: ${cap} tubetes, uma semente em cada. Bom para sementes grandes. Custa R$ 0,30 por tubete com substrato.`}</p>
 ${ls.map(l=>`${infoLote(l)}<button class="y" data-fn="semear" data-id="${l.id}">Semear ${SP[l.sp].nome}</button>`).join('')}`);
}
function semear(o,s,l,f){
 const d=SP[l.sp],cap=CAP[o.a];let n=Math.min(l.qtd,Math.max(1,Math.round(cap*f)));
 gastar(o.a==='bancada'?n*.3:10);
 const nl=split(l,n);s.lote=nl.id;s.agua=Math.max(s.agua,50);
 const dormF=nl.trat?nl.dormF:(d.dorm?.25:1),dormT=nl.trat?nl.dormT:(d.dorm?3:1);
 const modo=o.a==='canteiro'?'sementeira':'direta';
 const modoF=(d.semeio==='sementeira'&&modo==='direta')?.6:1;
 const g=gDias(nl.sp);
 nl.germF=Math.min(.98,nl.viab*d.gb*dormF*modoF*rnd(.85,1.1)*(1+.04*hab('dedo'))*(tem('germinador')?1.05:1)*(skl('teste')?1.03:1));nl.germEm=G.dia+Math.max(1,Math.round(rnd(g[0],g[1]+.99)*dormT)-(tem('germinador')?1:0));
 nl.fase='germinando';nl.modo=modo;nl.inicio=G.dia;G.q.semeou=1;ganhaXP(8);
 log(`Semeou ${fmt(n)} sementes de ${d.nome} ${modo==='sementeira'?'no canteiro':'na bancada'}.${modoF<1?' Sementes miúdas demais para tubete: muitas vão se perder.':''}${!nl.trat&&d.dorm?' Sem quebra de dormência: germinação lenta e baixa.':''}`);
 toast(`${fmt(n)} sementes semeadas. Mantenha regado!`);
}
function repicar(o,s,l){
 const livres=G.slots.bancada.filter(b=>b.on&&b.lote==null);
 if(!livres.length){toast('Nenhuma bancada livre na casa de sombra.');return}
 mgRepicar(r=>{if(!cansa(custoRepic()))return;fazerRepicagem(l,r.ratio,r.erros);ganhaXP(12)});
}
function fazerRepicagem(l,ratio,erros){
 const livres=G.slots.bancada.filter(b=>b.on&&b.lote==null);const d=SP[l.sp];
 const n=Math.min(l.qtd,livres.length*CAP.bancada);if(n<=0)return 0;
 const custo=n*.3;gastar(custo);
 let surv=clamp(.55+.4*ratio-.04*erros+.05*hab('repique')+(tem('tesoura')?.05:0),.3,.98)*(d.semeio==='direta'?.8:1);
 let resto=Math.round(n*surv);l.qtd-=n;const base=Object.assign({},l);
 for(const b of livres){if(resto<=0)break;const k=Math.min(CAP.bancada,resto);resto-=k;const nl=addLote(Object.assign({},base,{id:undefined,code:undefined,qtd:k,fase:'crescendo',prog:0,espera:0,inicio:G.dia}));nl.id=G.nL-1;nl.code='LT-'+String(nl.id).padStart(3,'0');b.lote=nl.id;b.agua=Math.max(b.agua,60)}
 if(l.qtd<=0)remover(l);
 log(`Repicou ${fmt(n)} plântulas de ${d.nome}; ${pct(surv)} pegaram.`,'good');toast(`Repicagem feita: ${pct(surv)} de pegamento.`);return n;
}
function levarSol(s,l){
 const livre=G.slots.sol.find(x=>x.on&&x.lote==null);if(!livre){toast('Área de pleno sol cheia. Venda mudas ou compre mais vagas.');return false}
 if(!cansa(tem('carrinho')?2:5))return false;ganhaXP(3);s.lote=null;s.formiga=false;livre.lote=l.id;livre.agua=Math.max(60,livre.agua);l.fase='rustificando';l.rust=0;log(`${SP[l.sp].nome} (${l.code}) foi para o pleno sol rustificar.`);toast('Mudas no sol: 4 dias de rustificação.');return true;
}
function coletarArvore(o){
 const d=SP[o.sp];if(o.k!=='arvore')return;
 if(!emSafra(o.sp)){toast(`${d.nome} frutifica em ${d.frut.map(i=>MES[i]).join(', ')}.`);return}
 if(!temFruto(o.sp)){toast('Esta matriz rara não tem frutos maduros hoje. Volte outro dia.');return}
 if(G.coletados[o.id]){toast('Esta árvore já foi coletada hoje.');return}
 if(!cabeNaMochila(o.sp)){toast('Mochila cheia! Guarde os frutos no galpão ou use uma mochila maior.',4000);return}
 if(G.energia<custoColeta()){toast('Sem energia. Vá dormir em casa.');return}
 if(marimbondo(o)&&o.ok!==G.dia){const c=skl('leitura')?3:8;return sheet('Ninho de marimbondo!',`<p>Tem um ninho de marimbondo no galho desta matriz. Marimbondos só picam quando se sentem ameaçados.</p><p class="sm dim">Eles também ajudam a mata: comem lagartas e polinizam flores. Não destrua o ninho.</p>${skl('leitura')?'<p class="sm">Você aprendeu com o mateiro a chegar devagar, sem abanar a mão.</p>':''}`,[{t:`Coletar com cuidado (−${c} de energia)`,cls:'y',f:()=>{if(!cansa(c))return;fecharSheet();o.ok=G.dia;toast(skl('leitura')?'Você chegou devagar e levou só uma picada.':'Ai! Levou umas picadas.');coletarArvore(o)}},{t:'Deixar para outro dia',f:()=>fecharSheet()}])}
 mgColeta(o.sp,r=>{
  cansa(custoColeta());G.coletados[o.id]=1;
  if(r.ripe<=0){toast('Nenhum fruto maduro coletado.');return}
  const mat=clamp(1+Math.floor(r.ripe/5),1,6),q=Math.round(r.ripe*d.porM*.15*safraFator(o.sp)*sorteMult()),viab=clamp(.62+.38*r.ripe/Math.max(1,r.ripe+r.verde)-r.podre*.02,.3,1);
  const ex=G.lotes.find(l=>l.fase==='frutos'&&l.sp===o.sp&&l.inicio===G.dia);
  if(ex){ex.viab=(ex.viab*ex.qtd+viab*q)/(ex.qtd+q);ex.qtd+=q;ex.matrizes=Math.min(25,ex.matrizes+mat)}
  else addLote({sp:o.sp,fase:'frutos',qtd:q,viab,matrizes:mat,local:'mochila'});
  G.q.coletou=1;registrarColeta(o.sp);aposColeta(o.sp,r);sfx('coleta');ganhaXP((8+r.ripe)*(d.raro?2:1));log(`Coletou frutos de ${d.nome} em ${mat} matrizes (cerca de ${fmt(q)} sementes).`,'good');
  toast(`${mat} matrizes, ~${fmt(q)} sementes na mochila. Leve ao galpão.`);
 });
}

/* ---------- galpão ---------- */
function abrirGalpao(){
 descarregarMochila();
 const fr=G.lotes.filter(l=>l.fase==='frutos'),se=G.lotes.filter(l=>l.fase==='sementes');
 SHEETFN.benef=ds=>{const l=lote(+ds.id);escolherMetodo(l)};
 SHEETFN.tratar=ds=>{const l=lote(+ds.id);escolherTrat(l)};
 SHEETFN.camara=ds=>{const l=lote(+ds.id);l.local=l.local==='camara'?'galpao':'camara';abrirGalpao()};
 SHEETFN.desc=ds=>{const l=lote(+ds.id);remover(l);log(`${l.code} descartado.`);abrirGalpao()};
 const card=(l,acts)=>`${infoLote(l)}<div class="row">${acts}</div>`;
 sheet('Galpão de sementes'+qb('galpao'),`
 <p class="sm dim">${G.up.camara?'Câmara fria instalada.':'Sem câmara fria: as sementes ficam no galpão e perdem viabilidade mais rápido.'} Consulte o Guia na Gestão para saber o método certo de cada espécie.</p>
 <h3>Frutos para beneficiar</h3>${fr.length?fr.map(l=>card(l,`<button class="y" data-fn="benef" data-id="${l.id}">Beneficiar</button>`)).join(''):'<p class="dim sm">Nenhum fruto. Colete na mata.</p>'}
 <h3>Sementes</h3>${se.length?se.map(l=>card(l,`${l.trat?'':`<button data-fn="tratar" data-id="${l.id}">Quebrar dormência</button>`}${G.up.camara?`<button data-fn="camara" data-id="${l.id}">${l.local==='camara'?'Tirar da câmara':'Pôr na câmara fria'}</button>`:''}<button class="r" data-fn="desc" data-id="${l.id}">Descartar</button>`)).join(''):'<p class="dim sm">Nenhuma semente armazenada.</p>'}
 <p class="sm dim">Para semear, vá até um canteiro ou bancada vazia.</p>`);
}
function escolherMetodo(l){
 const d=SP[l.sp];
 SHEETFN.met=ds=>{fecharSheet();const met=ds.m;
  mgTiming({titulo:BENEF[met],info:'benef:'+met,instr:'Toque quando o marcador estiver na faixa verde. 5 tentativas.',n:5,btn:met==='quebra'?'Martelar!':met==='despolpa'?'Esfregar!':met==='secagem'?'Virar!':'Bater!'},hits=>{
   if(!cansa(8))return;let f=d.benef[met]??.4;if(d.comp==='recalcitrante'&&met==='secagem')f=.15;
   const eff=Math.min(1,.65+.35*hits/5+(tem('peneira')?.1:0));l.viab*=f;l.qtd=Math.max(1,Math.round(l.qtd*eff));l.fase='sementes';l.inicio=G.dia;G.q.benef=1;ganhaXP(f>=1?8:3);
   if(f>=1){log(`${d.nome}: ${BENEF[met].toLowerCase()} foi o método certo.`,'good');toast(`Método certo! ${hits}/5 acertos, ${fmt(l.qtd)} sementes limpas.`)}
   else{log(`${d.nome}: ${BENEF[met].toLowerCase()} não é o ideal. Viabilidade caiu ${pct(1-f)}.`,'bad');toast(`Método inadequado para ${d.nome}: perdeu ${pct(1-f)} da viabilidade.`)}
  })};
 sheet(`Beneficiar ${d.nome}`,`<p>${d.fruto}. Qual método usar? Toque no ? para entender cada um.</p><div class="grid">${Object.entries(BENEF).map(([k,v])=>`<div class="row" style="flex-wrap:nowrap"><button data-fn="met" data-m="${k}" style="flex:1">${v}</button>${qb('benef:'+k)}</div>`).join('')}</div>`);
}
function escolherTrat(l){
 const d=SP[l.sp];
 const aplicar=(t,v)=>{if(!cansa(5))return;l.trat=t;ganhaXP(4);
  if(d.dorm){const base=d.dorm[t];
   if(!base){l.dormF=.4;l.dormT=2;toast('A embebição não rompe a casca dura. Germinação continuará baixa.');log(`${d.nome}: embebição não quebrou a dormência.`,'bad');return}
   let q=1;if(t==='escarificacao'){const z=zEsc();q=v<z[0]?.6:v>z[1]?.55:1}if(t==='agua_quente')q=v<72?.6:v>88?.5:1;
   l.dormF=base*q;l.dormT=q<1&&v<60?1.8:1;
   toast(q>=1?'Dormência quebrada no ponto certo!':v<60?'Tratamento fraco: parte das sementes segue dormente.':'Exagerou: alguns embriões foram danificados.');
   log(`${d.nome}: ${TRAT[t].toLowerCase()} (${q>=1?'no ponto':'fora do ponto'}).`,q>=1?'good':'bad');
  }else{
   if(t==='agua_fria'){l.dormF=1.05;l.dormT=.9;toast('Sementes hidratadas: germinação um pouco mais uniforme.')}
   else if(t==='agua_quente'){l.dormF=d.comp==='recalcitrante'?.2:.5;l.dormT=1;toast(`${d.nome} não tem dormência: a água quente matou embriões.`);log(`${d.nome}: água quente sem necessidade.`,'bad')}
   else{l.dormF=.85;l.dormT=1;toast(`${d.nome} não tem dormência: a lixa só estragou sementes.`);log(`${d.nome}: escarificação sem necessidade.`,'bad')}
  }
  G.q.tratou=G.q.tratou||l.sp==='guapuruvu'};
 SHEETFN.trat=ds=>{fecharSheet();const t=ds.t;
  if(t==='escarificacao')mgHold({titulo:'Escarificação',info:'trat:escarificacao',instr:'Segure para lixar a casca. Solte quando aparecer o branco do tegumento (faixa verde). Lixar demais fere o embrião.',ini:0,max:100,zona:zEsc(),vel:45,btn:'Segurar para lixar',un:'%',cor:'#C08E55'},v=>aplicar(t,v));
  else if(t==='agua_quente')mgHold({titulo:'Água quente',info:'trat:agua_quente',instr:'Segure para aquecer a água. Solte entre 72 °C e 88 °C, mergulhe as sementes e deixe esfriar por 24 horas.',ini:25,max:100,zona:[72,88],vel:30,btn:'Segurar para aquecer',un:' °C',cor:'#E25B45'},v=>aplicar(t,v));
  else aplicar(t,0)};
 sheet(`Quebrar dormência: ${d.nome}`,`<p class="sm dim">Algumas espécies têm casca dura e impermeável, que impede a entrada de água. Outras não têm dormência e só perdem com tratamentos agressivos.</p><div class="grid">${Object.entries(TRAT).map(([k,v])=>`<div class="row" style="flex-wrap:nowrap"><button data-fn="trat" data-t="${k}" style="flex:1">${v}</button>${qb('trat:'+k)}</div>`).join('')}</div>`);
}

/* ---------- expedição e pedidos ---------- */
function prontos(sp,div,tam){const fase=tam||'pronta';return G.lotes.filter(l=>l.fase===fase&&(!sp||l.sp===sp)&&(!div||l.matrizes>=12)).sort((a,b)=>b.idade-a.idade)}
function alocar(p){
 if(p.renasem&&!G.up.renasem)return{ok:false,motivo:'Exige inscrição no RENASEM.'};
 const pool=prontos(null,p.div,p.tam),disp={};pool.forEach(l=>disp[l.sp]=(disp[l.sp]||0)+l.qtd);const conta={};
 if(p.itens){for(const it of p.itens){const t=disp[it.sp]||0;if(t<it.qtd)return{ok:false,motivo:`Faltam ${fmt(it.qtd-t)} ${p.tam?TAM_TXT[p.tam]:'mudas prontas'} de ${SP[it.sp].nome}.`};conta[it.sp]=it.qtd}}
 else{const N=p.total,all=Object.keys(disp),tot=all.reduce((a,s)=>a+disp[s],0);
  if(tot<N)return{ok:false,motivo:`Faltam ${fmt(N-tot)} mudas prontas${p.div?' com selo de diversidade':''}.`};
  const minE=Math.ceil(N*.05),elig=all.filter(s=>disp[s]>=minE).sort((a,b)=>disp[b]-disp[a]);
  if(elig.length<p.minEsp)return{ok:false,motivo:`Precisa de ${p.minEsp} espécies com ${minE}+ mudas cada. Você tem ${elig.length}.`};
  const rest={...disp},add=(s,k)=>{rest[s]-=k;conta[s]=(conta[s]||0)+k};
  elig.slice(0,p.minEsp).forEach(s=>add(s,minE));
  const soma=f=>Object.keys(conta).filter(f).reduce((a,s)=>a+conta[s],0);
  const rr=(list,target)=>{let got=0,act=list.filter(s=>rest[s]>0);while(got<target&&act.length){for(const s of act){if(got>=target)break;if(rest[s]>0){add(s,1);got++}}act=act.filter(s=>rest[s]>0)}return got};
  const TP=Math.ceil(N*p.minP),jaP=soma(s=>SP[s].g==='P');
  if(jaP<TP&&rr(all.filter(s=>SP[s].g==='P'),TP-jaP)<TP-jaP)return{ok:false,motivo:`Faltam pioneiras: o pedido exige ${pct(p.minP)}.`};
  const falta=N-soma(()=>true);if(falta>0&&rr(all,falta)<falta)return{ok:false,motivo:'Estoque insuficiente.'}}
 const plano=[];let valor=0;
 for(const s in conta){let need=conta[s];for(const l of pool.filter(l=>l.sp===s)){if(need<=0)break;const k=Math.min(need,l.qtd);plano.push({id:l.id,k});valor+=k*p.preco*(l.fase==='pronta'&&l.idade>20?.6:1);need-=k}}
 return{ok:true,plano,valor,conta};
}
function receber(v,n,sp){sfx('venda');G.din+=v;G.stats.receita+=v;G.stats.vendidas+=n;G.stats.esp[sp]=(G.stats.esp[sp]||0)+n;G.q.vendeu=1}
function entregar(p){
 const a=alocar(p);if(!a.ok)return;
 for(const {id,k} of a.plano){const l=lote(id);l.qtd-=k;if(l.qtd<=0)remover(l)}
 let n=0;for(const s in a.conta){n+=a.conta[s];G.stats.esp[s]=(G.stats.esp[s]||0)+a.conta[s]}
 sfx('venda');G.din+=a.valor;G.stats.receita+=a.valor;G.stats.vendidas+=n;G.q.vendeu=1;if(p.tam)contaTamanho(p.tam,n);ganhaXP(25+n/20);
 const g=p.total?3:p.renasem?2:1;G.rep=Math.min(100,G.rep+g);G.pedidos=G.pedidos.filter(x=>x!==p);
 log(`Pedido entregue para ${p.cliente}: ${fmt(n)} mudas por ${brl(a.valor)}.`,'good');toast(`Entregue! +${brl(a.valor)}, reputação +${g}`);
}
const balcaoMax=()=>Math.max(0,25+G.rep*2+(tem('caminhonete')?40:0)-G.balcao);
const precoBalcao=l=>SP[l.sp].preco*precoMult()*fatorTamanho(l);
function abrirExped(){
 SHEETFN.ent=ds=>{const p=G.pedidos.find(x=>x.id===+ds.id);entregar(p);abrirExped()};
 SHEETFN.rec=ds=>{G.pedidos=G.pedidos.filter(x=>x.id!==+ds.id);abrirExped()};
 SHEETFN.bal=ds=>venderBalcao(ds.id);
 const pr=prontos();
 sheet('Expedição e vendas'+qb('exped'),`
 <div class="row"><button class="y" data-fn="prads">Projetos de restauração (PRAD)${G.prad&&G.prad.fase==='acomp'?` · semana ${G.prad.sem}`:''}</button></div>
 <h3>Pedidos</h3>${G.pedidos.length?`<div class="grid">${G.pedidos.map(p=>{const a=alocar(p);const q=p.itens?p.itens.reduce((x,i)=>x+i.qtd,0):p.total;
  return `<div class="card"><h3>${esc(p.cliente)}</h3>${p.flor?`<div>${fmt(p.flor.n)} × ${FLORES[p.flor.k].n} <span class="tag">muda de flor</span></div>`:p.itens?p.itens.map(i=>`<div>${fmt(i.qtd)} × ${SP[i.sp].nome}${p.tam?` <span class="tag g">${TAM[p.tam].n}</span>`:''}</div>`).join(''):`<div>${fmt(p.total)} mudas, ${p.minEsp}+ espécies, ${pct(p.minP)} pioneiras</div>`}
  <div class="tags">${p.renasem?`<span class="tag ${G.up.renasem?'g':'r'}">RENASEM</span>`:''}${p.div?'<span class="tag">só lotes de 12+ matrizes</span>':''}<span class="tag">vence em ${p.vence-G.dia} dias</span></div>
  <div><b class="px">${brl(p.preco)}</b>/muda · até ${brl(q*p.preco)}</div>${a.ok?'':`<div class="sm" style="color:#B0301E">${a.motivo}</div>`}
  <div class="row"><button class="y" data-fn="ent" data-id="${p.id}" ${a.ok?'':'disabled'}>Entregar${a.ok?' · '+brl(a.valor):''}</button><button data-fn="rec" data-id="${p.id}">Recusar</button></div></div>`}).join('')}</div>`:'<p class="dim sm">Nenhum pedido agora. Eles chegam com o tempo e com a reputação.</p>'}
 ${htmlBalcao()}`);
}
function gerarPedido(){
 {const pg=pedidoNovo();if(pg){pg.id=G.nP++;G.pedidos.push(pg);log(`Novo pedido: ${pg.cliente}.`);return}}
 const r=Math.random();let p;const pm=precoMult(),lib=liberadas();
 if(lib.length&&Math.random()<.18){const sp=pick(lib);p={cliente:pick(['Programa estadual de conservação','Parque estadual (enriquecimento)','ONG de restauração']),itens:[{sp,qtd:ri(2,4)*10}],vence:G.dia+ri(24,40)};p.preco=+(SP[sp].preco*1.5*pm).toFixed(2)}
 else if(r<.25)p={cliente:pick(['Restauração da mata ciliar do Ribeirão','Consórcio de bacias','Compensação ambiental da rodovia']),total:ri(3,8)*50,minEsp:ri(4,6),minP:pick([.4,.5,.6]),preco:+(rnd(3.8,4.8)*pm).toFixed(2),renasem:true,div:Math.random()<.5,vence:G.dia+ri(18,36)};
 else if(r<.45){const e=['ipe','paubrasil','aroeira','cedro','mulungu','jatoba'].sort(()=>Math.random()-.5).slice(0,2);p={cliente:'Prefeitura (arborização)',itens:e.map(s=>({sp:s,qtd:ri(3,10)*10})),renasem:true,vence:G.dia+ri(18,30)};p.preco=+(e.reduce((a,s)=>a+SP[s].preco,0)/e.length*1.3*pm).toFixed(2)}
 else if(r<.65)p={cliente:pick(['Sítio São José (Reserva Legal)','Fazenda Água Limpa (PRA)','Chácara do Morro (nascente)']),total:ri(2,6)*50,minEsp:3,minP:.5,preco:+(rnd(3.2,4)*pm).toFixed(2),vence:G.dia+ri(20,40)};
 else if(r<.85){const e=[...IDS].sort(()=>Math.random()-.5).slice(0,ri(1,2));p={cliente:pick(['Paisagista do bairro','Escritório de paisagismo','Condomínio Jardim']),itens:e.map(s=>({sp:s,qtd:ri(2,6)*10})),vence:G.dia+ri(12,24)};p.preco=+(e.reduce((a,s)=>a+SP[s].preco,0)/e.length*1.6*pm).toFixed(2)}
 else{const e=['pitanga','jucara','inga','baru','jatoba','araucaria'].sort(()=>Math.random()-.5).slice(0,2);p={cliente:pick(['Escola (pomar educativo)','Agricultores agroflorestais']),itens:e.map(s=>({sp:s,qtd:ri(2,4)*10})),vence:G.dia+ri(18,30)};p.preco=+(e.reduce((a,s)=>a+SP[s].preco,0)/e.length*1.4*pm).toFixed(2)}
 p.id=G.nP++;G.pedidos.push(p);log(`Novo pedido: ${p.cliente}.`);
}

/* ---------- noite ---------- */
function sheetDormir(){
 const secos=G.lotes.filter(l=>{const s=slotDe(l);return s&&s.s.agua<15}).length,form=Object.values(G.slots).flat().filter(s=>s.formiga).length;
 sheet('Dormir',`<p>Passar para o próximo dia? As plantas crescem durante a noite.</p>${secos?`<p style="color:#B0301E">${secos} lote(s) estão secos e vão sofrer.</p>`:''}${form?`<p style="color:#B0301E">Há formigas em ${form} lote(s).</p>`:''}<p class="sm dim">Custos fixos do dia: ${brl(custoFixo())}.</p>`,[{t:'Dormir',cls:'y',f:()=>{fecharSheet();dormir()}}]);
}
// a versão 1.16 (viveirogrande.js) troca estas duas: mais de uma pessoa por função e quem cuida de qual área
function mudaEquipe(k){G.equipe[k]=!G.equipe[k];log(G.equipe[k]?`Contratou: ${EQUIPE[k].n}.`:`Dispensou: ${EQUIPE[k].n}.`)}
function eqCobre(){return true}
function custoFixo(){let c=hard()?10:6;if(G.up.camara)c+=8;c+=custoAmpl();for(const k in G.equipe)if(G.equipe[k])c+=EQUIPE[k].c;return c}
function dormir(){
 const m=mes(),young=l=>['germinando','plantulas'].includes(l.fase)||(l.fase==='crescendo'&&l.prog<.3);
 for(const a in G.slots)G.slots[a].forEach((s,i)=>{if(s.lote==null)return;const l=lote(s.lote);if(!l){s.lote=null;return}const d=SP[l.sp];
  const seco=s.agua<15,ench=s.agua>100;
  if(seco)perde(l,.1,'falta de água');
  if(lote(l.id)&&ench&&young(l)&&Math.random()<.4)perde(l,.15,'tombamento (substrato encharcado)');
  if(lote(l.id)&&s.formiga){perde(l,.2,'formigas cortadeiras');s.formiga=false}
  if(!lote(l.id))return;
  switch(l.fase){
   case 'germinando':if(seco){l.germEm++;break}if(G.dia+1>=l.germEm){const n=Math.round(l.qtd*l.germF),t=l.qtd;if(n<=0){log(`${d.nome}: nada germinou.`,'bad');remover(l);break}log(`${d.nome}: germinaram ${fmt(n)} de ${fmt(t)} (${pct(n/t)}).`,n/t>.5?'good':'bad');l.qtd=n;l.inicio=G.dia;if(l.modo==='sementeira'){l.fase='plantulas';l.espera=0}else{l.fase='crescendo';l.prog=0}}break;
   case 'plantulas':l.espera++;if(l.espera>4)perde(l,.15,'plântulas passando do ponto de repicagem');break;
   case 'crescendo':if(seco)break;{let r=1/cDias(l.sp);if([5,6,7].includes(m))r*=.7;if(l.adubo>0){r*=(l.aduboF||1.3);l.adubo--}l.prog+=r;if(l.prog>=1){l.fase='formada';l.espera=0;log(`${d.nome} (${l.code}): mudas formadas! Leve ao pleno sol.`,'good')}}break;
   case 'formada':l.espera++;if(l.espera>8)perde(l,.03,'estiolamento na sombra');break;
   case 'rustificando':if(!seco)l.rust++;if(l.rust>=4){l.fase='pronta';l.idade=0;if(G.est)G.est.prontas=(G.est.prontas||0)+l.qtd;log(`${d.nome} (${l.code}): ${fmt(l.qtd)} mudas prontas para venda!`,'good')}break;
   case 'pronta':l.idade++;if(l.idade===21)log(`${d.nome} (${l.code}): passou do ponto e perdeu valor.`,'bad');break;
   default:cresceTamanho(l,seco,m);
  }
  const quente=([11,0,1,2].includes(m)?10:0)+(G.clima==='calor'?10:0);s.agua=Math.max(0,s.agua-(a==='sol'?40:a==='canteiro'?32:a==='grande'?22:a==='arvore'?16:28)-quente);
 });
 for(const l of [...G.lotes]){if(l.fase==='sementes')l.viab*=1-(SP[l.sp].decay||DECAY[SP[l.sp].comp])[l.local]*.7*decayMult();if(l.fase==='frutos'){l.viab*=1-(SP[l.sp].decay||DECAY[SP[l.sp].comp]).galpao*1.2-(SP[l.sp].comp==='recalcitrante'?.05:.01)}}
 if([5,6,7].includes(m)&&Math.random()<.15){if(G.up.manta)log('Geada à noite. A manta térmica protegeu as mudas.','good');else{log('Geada forte à noite!','bad');['sol','grande','arvore'].forEach(a=>G.slots[a].forEach(s=>{const l=s.lote!=null&&lote(s.lote);if(l)perde(l,a==='sol'?.15:.08,'geada')}))}}
 G.dia++;G.energia=Math.round(enMax()*(G.desmaiou?.5:1))+(skl('ervas')?10:0);G.desmaiou=0;G.hora=HORA_INI;G.cafe=0;G.coletados={};G.rfrut={};for(const s of liberadas())G.rfrut[s]=Math.random()<chanceRara();G.balcao=0;G.q.dormiu=1;
 const nm=mes();const msgs=[];
 if(G.dia%DPM===0){const pm=(nm+11)%12,ini=todas().filter(s=>emSafra(s,nm)&&!emSafra(s,pm)),fim=todas().filter(s=>emSafra(s,pm)&&!emSafra(s,nm));if(fim.length)msgs.push(`Acabou a safra de: ${fim.map(s=>SP[s].nome).join(', ')}.`);if(ini.length)msgs.push(`Começou a safra de: ${ini.map(s=>SP[s].nome).join(', ')}. No começo muitos frutos ainda estão verdes.`)}
 if(G.dia%DPM===0)msgs.unshift(`Começou ${MESL[nm]}. Em época: ${todas().filter(s=>emSafra(s,nm)).map(s=>SP[s].nome).join(', ')||'nenhuma espécie'}.`);
 const chuva=Math.random()<([9,10,11,0,1,2].includes(nm)?.4:.12);
 if(chuva){for(const a in G.slots)G.slots[a].forEach(s=>{if(s.lote!=null)s.agua=Math.min(100,s.agua+55)});msgs.push('Choveu durante a noite.')}
 G.clima=chuva?(Math.random()<.3?'tempestade':'chuva'):([10,11,0,1,2].includes(nm)&&Math.random()<.45?'calor':Math.random()<.3?'nublado':'sol');G.galhos=[];
 if(G.clima==='tempestade'){G.galhos=[[12,6],[16,7],[20,6],[26,7],[9,12],[8,16],[6,7]].sort(()=>Math.random()-.5).slice(0,3);msgs.unshift('Tempestade à noite! Caíram galhos no viveiro: tire do caminho.')}
 else if(G.clima==='calor')msgs.push('Dia de calor forte: as mudas secam mais e você cansa mais. Chapéu de aba larga ajuda.');
 const regaAuto=(a,eq)=>G.slots[a].forEach(s=>{if(s.lote!=null&&s.agua<70&&(!eq||eqCobre('rega',s)))s.agua=75});
 if(G.up.asp_sombra)regaAuto('bancada');if(G.up.asp_sol)regaAuto('sol');if(G.up.asp_cant)regaAuto('canteiro');
 if(G.equipe.rega)for(const a in G.slots)regaAuto(a,1);
 if(G.equipe.viveirista){
  for(const a in G.slots)G.slots[a].forEach(s=>{if(s.formiga&&eqCobre('viveirista',s)){s.formiga=false;gastar(5)}});
  for(const s of G.slots.canteiro){const l=s.lote!=null&&eqCobre('viveirista',s)&&lote(s.lote);if(l&&l.fase==='plantulas')fazerRepicagem(l,.8,0)}
  for(const s of G.slots.bancada){const l=s.lote!=null&&eqCobre('viveirista',s)&&lote(s.lote);if(l&&l.fase==='formada'){const livre=G.slots.sol.find(x=>x.on&&x.lote==null);if(livre){s.lote=null;livre.lote=l.id;livre.agua=Math.max(70,livre.agua);l.fase='rustificando';l.rust=0}}}
 }
 if(G.equipe.coletor&&G.dia%3===0){const ss=IDS.filter(s=>emSafra(s));if(ss.length){const s=pick(ss),q=Math.round(SP[s].porM*6*.6);addLote({sp:s,fase:'frutos',qtd:q,viab:rnd(.75,.92),matrizes:6});msgs.push(`O coletor trouxe frutos de ${SP[s].nome}.`)}}
 const cand=[];for(const a in G.slots)G.slots[a].forEach(s=>{const l=s.lote!=null&&lote(s.lote);if(l&&['crescendo','formada','rustificando','pronta','grandecresc','grande','arvcresc','arvore'].includes(l.fase))cand.push(s)});
 if(cand.length&&Math.random()<(hard()?.35:.25)*(G.up.iscas?.3:1)*(petFeliz('cachorro')?.7:1)){const s=pick(cand);s.formiga=true;msgs.push('Formigas cortadeiras apareceram em um lote!')}
 const c=custoFixo();gastar(c);G.custoDia=c;if(G.din<0)gastar(Math.round(-G.din*.01));
 G.pedidos=G.pedidos.filter(p=>{if(p.vence<G.dia){log(`O prazo do pedido de ${p.cliente} acabou.`);mudaRep(-2,'pedido não entregue');return false}return true});
 if(G.pedidos.length<4&&Math.random()<.22+G.rep*.01)gerarPedido();
 for(const id in G.pets){const p=G.pets[id];p.fome=Math.max(0,p.fome-25);p.alegria=clamp(p.alegria-15+(tem('caminha')?6:0)-(p.fome<30?10:0),0,100);if(p.fome<30)msgs.push(`${ITEM[id].n} está com fome!`)}
 if(G.comedouro>0)G.comedouro--;
 if(G.agro.comprado)agroNoite(msgs);
 G.visita=null;
 if(Math.random()<.45){const op=Object.entries(VIS).filter(([k])=>(k!=='fiscal'||G.dia>=8)&&(k!=='fotografo'||Object.values(G.spot).includes('comedouro')));let r=Math.random()*op.reduce((a,[,v])=>a+v.w,0),tipo=op[0][0];for(const [k,v] of op){r-=v.w;if(r<=0){tipo=k;break}}
  const v={tipo};if(tipo==='escola')v.q=[...QUIZ.keys()].sort(()=>Math.random()-.5).slice(0,3);if(tipo==='mascate')v.item=itemMascate();G.visita=v;msgs.push(`Visita: ${VIS[tipo].nome} ${VIS[tipo].onde==='mata'?'está na mata':'está no viveiro'} hoje.`)}
 novoDiaExtra(msgs);
 msgs.forEach(x=>log(x));
 if(G.din<-1500){G.fim=true}
 aplicarDia();buildBg();salvar();
 toast(msgs[0]||`Bom dia! ${dataTxt()}.`);
 if(G.fim)telaFim();
}
function telaFim(){paused=true;sheet('O viveiro faliu',`<p>As dívidas passaram de R$ 1.500. Você vendeu ${fmt(G.stats.vendidas)} mudas de ${Object.keys(G.stats.esp).length} espécies.</p>`,[{t:'Voltar ao início',cls:'y',f:()=>telaInicio()}])}

/* ---------- gestão ---------- */
let gTab='viveiro';
function abrirGestao(){
 if(!G||G.fim||!document.getElementById('mg').hidden)return;
 paused=true;const s=document.getElementById('sheet');s.hidden=false;
 const tabs=[['viveiro','Viveiro'],['nivel','Nível'],['pedidos','Pedidos'],['equipe','Equipe'],['loja','Melhorias'],['calendario','Calendário'],['guia','Guia'],['colecao','Coleção'],['prad','Projetos'],['conq','Conquistas'],['estat','Estatísticas'],['diario','Diário'],['jogo','Jogo']];
 s.innerHTML=`<div class="box wide"><div class="bh"><h2>${G.viveiro?esc(G.viveiro):'Gestão do viveiro'}</h2><button data-x="close">Fechar</button></div><div class="tabs">${tabs.map(([k,t])=>`<button data-tab="${k}" class="${gTab===k?'on':''}">${t}</button>`).join('')}</div><div class="bb">${GT[gTab]()}</div></div>`;
 paintIcons(s);
 s.onclick=e=>{const b=e.target.closest('button');if(!b){if(e.target===s)fecharSheet();return}
  if(b.dataset.x)return fecharSheet();if(b.dataset.info)return info(b.dataset.info);if(b.dataset.fn)return (SHEETFN[b.dataset.fn]||(()=>{}))(b.dataset);if(b.dataset.tut){fecharSheet();return intro(true)}if(b.dataset.jogo)return acaoJogo(b.dataset.jogo);if(b.dataset.tab){gTab=b.dataset.tab;return abrirGestao()}
  if(b.dataset.up){const k=b.dataset.up,u=UPG[k];if(G.din<u.c)return;gastar(u.c);G.up[k]=true;log(`Investimento: ${u.n}.`,'good');return abrirGestao()}
  if(b.dataset.hab){const k=b.dataset.hab,hb=HAB[k],n=G.hab[k]||0;if(G.pts>0&&n<hb.max&&!(hb.nv&&G.nivel<hb.nv)){G.pts--;G.hab[k]=n+1;if(k==='folego')G.energia=Math.min(enMax(),G.energia+15);if(k==='faro')for(const s of liberadas())G.rfrut[s]=true;log(`Aprendeu: ${hb.n}.`,'good');OUT.clear()}return abrirGestao()}
  if(b.dataset.eq){mudaEquipe(b.dataset.eq);return abrirGestao()}
  if(b.dataset.ent){const p=G.pedidos.find(x=>x.id===+b.dataset.ent);entregar(p);return abrirGestao()}
 };
}
const GT={
 viveiro(){
  const cont=f=>G.lotes.filter(l=>f.includes(l.fase)).reduce((a,l)=>a+l.qtd,0);
  const etapas=[['Frutos',['frutos']],['Sementes',['sementes']],['Germinando',['germinando']],['Plântulas',['plantulas']],['Crescendo',['crescendo','formada']],['Rustificando',['rustificando']],['Prontas',['pronta']]];
  const slotsHtml=a=>G.slots[a].map((s,i)=>{if(!s.on)return '';const l=s.lote!=null&&lote(s.lote);return `<div class="card"><div class="row" style="justify-content:space-between"><b>${AREA[a]} ${i+1}</b>${s.formiga?'<span class="tag r">formigas</span>':''}</div>${l?`<div>${SP[l.sp].nome} · ${fmt(l.qtd)}</div><div class="sm dim">${FASE_TXT[l.fase]}${['crescendo','grandecresc','arvcresc'].includes(l.fase)?' '+pct(clamp(l.prog,0,1)):''}</div>`:'<div class="dim sm">Vazio</div>'}<div class="meter b"><i style="width:${clamp(s.agua,0,100)}%"></i></div></div>`}).join('');
  return `<div class="grid">${[['Caixa',brl(G.din)],['Custo fixo por dia',brl(custoFixo())],['Receita total',brl(G.stats.receita)],['Mudas vendidas',fmt(G.stats.vendidas)],['Espécies vendidas',Object.keys(G.stats.esp).length+' de '+todas().length],['Reputação',G.rep+' · '+repNome()]].map(([k,v])=>`<div class="card"><span class="sm dim">${k}</span><b class="px">${v}</b></div>`).join('')}</div>
  <button data-tut="1">Ver o tutorial de novo</button><h3>Ciclo de produção</h3><div class="grid">${etapas.map(([t,f])=>`<div class="card"><span class="sm dim">${t}</span><b class="px">${fmt(cont(f))}</b></div>`).join('')}</div>
  <h3>Sementeira</h3><div class="grid">${slotsHtml('canteiro')}</div><h3>Casa de sombra</h3><div class="grid">${slotsHtml('bancada')}</div><h3>Pleno sol</h3><div class="grid">${slotsHtml('sol')}</div>${G.ampl.vasos?`<h3>Mudas grandes (sacos de 5 L)</h3><div class="grid">${slotsHtml('grande')}</div>`:''}${G.ampl.arvores?`<h3>Árvores (vasos de 50 L)</h3><div class="grid">${slotsHtml('arvore')}</div>`:''}<p class="sm dim">Sacos no galpão: ${fmt(G.estoque.saco||0)} · vasos: ${fmt(G.estoque.vaso||0)}</p>`;
 },
 pedidos(){return G.pedidos.length?`<div class="grid">${G.pedidos.map(p=>{const a=alocar(p);return `<div class="card"><h3>${esc(p.cliente)}</h3>${p.flor?`<div>${fmt(p.flor.n)} × ${FLORES[p.flor.k].n} <span class="tag">muda de flor</span></div>`:p.itens?p.itens.map(i=>`<div>${fmt(i.qtd)} × ${SP[i.sp].nome}${p.tam?` <span class="tag g">${TAM[p.tam].n}</span>`:''}</div>`).join(''):`<div>${fmt(p.total)} mudas, ${p.minEsp}+ espécies, ${pct(p.minP)} pioneiras</div>`}<div class="tags">${p.renasem?`<span class="tag ${G.up.renasem?'g':'r'}">RENASEM</span>`:''}${p.div?'<span class="tag">12+ matrizes</span>':''}<span class="tag">vence em ${p.vence-G.dia} dias</span></div><div><b class="px">${brl(p.preco)}</b>/muda</div>${a.ok?`<button class="y" data-ent="${p.id}">Entregar · ${brl(a.valor)}</button>`:`<div class="sm" style="color:#B0301E">${a.motivo}</div>`}</div>`}).join('')}</div>`:'<p class="dim">Nenhum pedido aberto.</p>'},
 equipe(){return `<p class="sm dim">No começo você faz tudo sozinho. Funcionários trabalham toda manhã e recebem por dia.</p><div class="grid">${Object.entries(EQUIPE).map(([k,e])=>`<div class="card"><h3>${e.n}</h3><p class="sm">${e.t}</p><div><b class="px">${brl(e.c)}</b>/dia</div><button class="${G.equipe[k]?'r':'y'}" data-eq="${k}">${G.equipe[k]?'Dispensar':'Contratar'}</button></div>`).join('')}</div>`},
 loja(){return `<p class="sm dim">Decorações, móveis, cômodos e pets ficam no catálogo, no computador dentro de casa. Ferramentas, adubos e irrigação ficam na Agropecuária Semear, na vila (caminho ao norte do viveiro).</p><p class="sm dim">Para ampliar canteiros, bancadas e vagas ao sol, vá até os espaços tracejados no viveiro.</p><div class="grid">${Object.entries(UPG).map(([k,u])=>`<div class="card"><h3>${u.n}</h3><p class="sm">${u.t}</p>${G.up[k]?'<span class="tag g">Instalado</span>':`<button class="y" data-up="${k}" ${G.din<u.c?'disabled':''}>Comprar · ${brl(u.c)}</button>`}</div>`).join('')}</div>`},
 calendario(){const m=mes();return `<p class="sm dim">Meses de frutificação de cada espécie (época de coleta).</p><div class="scroll"><table><thead><tr><th>Espécie</th>${MES.map((x,i)=>`<th class="${i===m?'cur':''}">${x}</th>`).join('')}</tr></thead><tbody>${todas().map(s=>`<tr><td>${SP[s].nome}${qb('sp:'+s)}</td>${MES.map((x,i)=>`<td class="m ${i===m?'cur':''}"><span class="${SP[s].frut.includes(i)?'f':''}"></span></td>`).join('')}</tr>`).join('')}</tbody></table></div>`},
 guia(){return `<p class="sm">Ciclo: coleta → beneficiamento → armazenamento → quebra de dormência → semeadura → germinação → repicagem → crescimento na sombra → rustificação ao sol → venda.</p><p class="sm dim">Dados aproximados de literatura técnica (Lorenzi, Embrapa), simplificados para o jogo. 1 dia de jogo equivale a cerca de 5 dias reais.</p><div class="grid">${todas().map(s=>{const d=SP[s],g=gDias(s);return `<div class="card"><h3>${ico('muda',s)}${d.nome}${qb('sp:'+s)}</h3><div class="ci">${d.ci}</div><div class="sm"><b>Bioma:</b> ${d.bioma}<br><b>Grupo:</b> ${d.g==='P'?'Pioneira':'Não pioneira'}<br><b>Fruto:</b> ${d.fruto}<br><b>Beneficiamento:</b> ${Object.entries(d.benef).filter(([k,v])=>v>=1).map(([k])=>BENEF[k]).join(', ')}<br><b>Sementes/kg:</b> ${d.kg}<br><b>Armazenamento:</b> ${COMP[d.comp]}<br><b>Dormência:</b> ${d.dorm?d.dormTxt+'. Use '+Object.entries(d.dorm).sort((a,b)=>b[1]-a[1]).map(([k])=>TRAT[k].toLowerCase()).join(' ou '):'não tem'}<br><b>Germinação:</b> ${d.germ[0]*7}–${d.germ[1]*7+6} dias reais (${g[0]}–${g[1]} no jogo)<br><b>Semeadura:</b> ${d.semeio==='ambas'?'canteiro ou bancada':d.semeio==='sementeira'?'canteiro e repicagem':'direto na bancada'}<br><b>Preço base:</b> ${brl(d.preco)}</div><p class="sm dim">${d.dica}</p></div>`}).join('')}</div>`},
 diario(){return `<div class="log">${G.log.map(x=>`<div class="${x.c}"><span class="d">${dataTxt(x.d)}</span>${esc(x.t)}</div>`).join('')}</div>`}
};

GT.nivel=()=>{const L=G.nivel,max=L>=NVMAX;
 let h=`<div class="card"><h3>Nível ${L}${max?' (máximo)':''}</h3>${max?'':`<div class="meter"><i style="width:${Math.round(G.xp/xpPara(L)*100)}%;background:#8A4AB0"></i></div><span class="sm dim">${fmt(G.xp)} de ${fmt(xpPara(L))} XP para o nível ${L+1}</span>`}<p class="sm">Você ganha XP coletando, beneficiando, semeando, regando, repicando, combatendo formigas e vendendo. Matrizes raras dão o dobro.</p></div>`;
 h+=`<h3>Habilidades <span class="tag ${G.pts?'g':''}">${G.pts} ponto${G.pts===1?'':'s'} para usar</span></h3><p class="sm dim">Cada nível novo dá 1 ponto.</p><div class="grid">${Object.entries(HAB).map(([k,hb])=>{const n=G.hab[k]||0,lock=hb.nv&&L<hb.nv;
  return `<div class="card"><h3>${hb.n} <span class="px sm">${n}/${hb.max}</span></h3><p class="sm">${hb.t}</p>${n>=hb.max?'<span class="tag g">Completa</span>':lock?`<span class="tag">Nível ${hb.nv}</span>`:`<button class="y" data-hab="${k}" ${G.pts?'':'disabled'}>Aprender</button>`}</div>`}).join('')}</div>`;
 h+=`<h3>Aprendido com as pessoas</h3><p class="sm dim">Converse com quem visita o viveiro e a mata para aprender.</p><div class="grid">${Object.entries(SKL).map(([k,v])=>`<div class="card"><h3>${skl(k)?v.n:'???'} ${skl(k)?'<span class="tag g">Aprendido</span>':''}</h3><p class="sm">${skl(k)?v.t:'Quem ensina: '+v.de+'.'}</p></div>`).join('')}</div>`;
 const prox=[];for(let n=L+1;n<=NVMAX;n++){const d=desbloqueios(n);if(d.length)prox.push(`<div class="card"><b>Nível ${n}</b><ul class="sm">${d.map(x=>`<li>${x}</li>`).join('')}</ul></div>`)}
 if(prox.length)h+=`<h3>Próximos desbloqueios</h3><div class="grid">${prox.join('')}</div>`;
 return h};
GT.guia0=GT.guia;GT.guia=()=>{const bl=RARAS.filter(s=>G.nivel<SP[s].raro);return GT.guia0()+(bl.length?`<h3>Espécies raras ainda escondidas</h3><div class="grid">${bl.map(s=>`<div class="card"><h3>???</h3><p class="sm dim">Matriz rara ou ameaçada. Aparece na mata no nível ${SP[s].raro}.</p></div>`).join('')}</div>`:'')};


/* ---------- saiba mais ---------- */
const ico=(k,s)=>`<canvas class="ico" width="14" height="14" data-ico="${k}:${s}"></canvas>`;
function paintIcons(root){(root||document).querySelectorAll('canvas.itc').forEach(pintaItem);(root||document).querySelectorAll('canvas.ico').forEach(cn=>{const [k,s]=cn.dataset.ico.split(':');const c=cn.getContext('2d');c.imageSmoothingEnabled=false;c.clearRect(0,0,14,14);
 if(k==='semente')drawSemente(c,2,2,s);else if(k==='fruto')drawFruto(c,7,7,s,SP[s].fr);else{R(c,'#4A3A2A',3,11,8,3);drawMuda(c,7,11,s,6)}})}

const INFO_BENEF={
 despolpa:'Para frutos carnosos, como pitanga, juçara, aroeira e ingá. Deixe os frutos de molho e esfregue numa peneira com água até soltar a polpa. A polpa fermenta, atrai fungos e, em algumas espécies, tem substâncias que atrapalham a germinação.',
 secagem:'Para frutos secos que se abrem sozinhos, como ipê, angico, cedro e pau-brasil. Espalhe os frutos à sombra ou em sol fraco até abrirem e recolha as sementes. Nunca seque sementes recalcitrantes: elas morrem quando perdem água.',
 quebra:'Para frutos lenhosos que não se abrem, como jatobá e baru. Quebre com martelo ou prensa, com cuidado para não ferir a semente lá dentro.',
 debulha:'Separar as sementes à mão, sem lavar e sem secar muito. É o caso dos pinhões soltos da pinha da araucária e das sementes de guapuruvu tiradas da vagem.'};
const INFO_TRAT={
 escarificacao:'Muitas leguminosas têm a casca (tegumento) dura e impermeável: a água não entra e a semente não germina, mesmo viva. Isso é a dormência tegumentar. Lixar a casca do lado oposto ao embrião, até aparecer a parte clara, deixa a água entrar. Usada em guapuruvu, jatobá e mulungu.',
 agua_quente:'As sementes vão em água a cerca de 80 °C, que depois esfria por 24 horas. O choque de temperatura amolece e racha a casca dura. Água quente demais cozinha o embrião, e em sementes sem dormência só causa estrago.',
 agua_fria:'Deixar as sementes de molho em água comum por 24 horas. Hidrata e deixa a germinação mais rápida e uniforme em sementes sem dormência, mas não abre cascas duras.'};
const INFO_LUGAR={
 casa:['Casa','Sua casa. Dentro dela tem a cama para dormir, o espelho para mudar o visual e o computador com o catálogo de decorações, móveis, cômodos e pets (ferramentas e adubos ficam na Agropecuária, na vila). Cada ação gasta energia, e dormir passa para o dia seguinte. É à noite que as sementes germinam e as mudas crescem.'],
 galpao:['Galpão de sementes','Onde os frutos são beneficiados (limpos) e as sementes são tratadas e guardadas. A câmara fria, a 5–10 °C e com pouca umidade, faz sementes ortodoxas durarem anos.'],
 exped:['Expedição','Daqui as mudas saem para os clientes. Projetos de restauração pedem muitas espécies e uma parte de pioneiras. Por lei, todo viveiro que vende mudas precisa de registro no RENASEM, do Ministério da Agricultura.'],
 torneira:['Rega','Mudas em tubete têm pouco substrato e secam rápido, ainda mais no sol e no calor. Rega de menos mata por seca. Rega demais encharca o substrato e favorece fungos que causam o tombamento das plântulas.'],
 canteiro:['Sementeira','Canteiros com areia ou substrato fino. Recebem sementes muito pequenas, como a da embaúba, ou de germinação desigual. Depois de germinar, as plântulas são repicadas para tubetes.'],
 bancada:['Casa de sombra','Estrutura coberta com sombrite, uma tela que barra cerca de metade do sol. As bancadas suspensas seguram os tubetes, e a raiz que sai pelo fundo seca no ar e para de crescer (poda aérea), o que deixa o sistema de raízes mais bem formado.'],
 sol:['Pleno sol','Área aberta onde as mudas são rustificadas: ficam ao sol e com menos água por algumas semanas. O caule e as folhas endurecem, e a muda aguenta melhor o plantio no campo.'],
 mata:['Mata e matrizes','Matrizes são as árvores adultas de onde vêm as sementes. Coletar de muitas matrizes diferentes, 12 ou mais e distantes entre si, mantém a diversidade genética. Assim as mudas resistem melhor a pragas e mudanças do clima.'],
 grupo:['Pioneiras e não pioneiras','Pioneiras crescem rápido a pleno sol e cobrem o solo depressa, fazendo sombra para as outras. Não pioneiras crescem mais devagar, vivem mais e preferem alguma sombra quando jovens. Uma floresta restaurada precisa das duas.'],
 armaz:['Ortodoxas e recalcitrantes','Sementes ortodoxas aguentam secar e ficar no frio, por isso duram anos guardadas. Recalcitrantes, como juçara, pitanga, araucária e ingá, morrem se secarem: precisam ser semeadas logo. Intermediárias ficam no meio do caminho.'],
 formiga:['Formigas cortadeiras','Saúvas e quenquéns cortam folhas para cultivar o fungo que comem. Em viveiro, podem desfolhar um lote em uma noite. O controle usa iscas formicidas e monitoramento constante.'],
 semeadura:['Semeadura','Sementes grandes vão direto ao tubete, uma por recipiente. Sementes miúdas são espalhadas a lanço na sementeira e cobertas com uma camada fina de substrato.'],
 repicagem:['Repicagem','É transplantar a plântula da sementeira para o tubete. O melhor momento é com 2 a 4 folhas. Muito cedo, a plântula é frágil. Muito tarde, a raiz já se enrolou e quebra.'],
 agro:['Agrofloresta','Agrofloresta é plantar como a floresta cresce: plantas de vários tamanhos, cada uma no seu andar (estrato), juntas no mesmo lugar. A roça dá renda logo, as frutíferas em poucos anos e as árvores nativas no longo prazo, enquanto o solo fica coberto e cheio de vida. É uma técnica que vem dos povos indígenas e de agricultores tradicionais.'],
 pets:['Pets e bichos silvestres','Cachorro, gato, coelho, galinha e os outros pets do jogo são animais domésticos: vivem bem com gente. Bichos silvestres, como saguis, papagaios, tucanos e jabutis, não são pets. Tirá-los da natureza é crime, faz o bicho sofrer e tira da mata quem espalha as sementes. Silvestre a gente admira de longe.'],
 visita:['Visitantes','Gente de todo canto passa pelo viveiro: escolas, mateiros, raizeiras, lideranças indígenas e quilombolas, pesquisadores, fiscais e clientes. Cada um traz um saber diferente. Converse com eles para ganhar reputação e aprender habilidades.'],
 tempestade:['Tempestades','Ventos fortes derrubam galhos e podem quebrar estruturas. Galhos caídos viram cobertura morta: picados, protegem o solo e viram adubo.'],
 germinacao:['Germinação','A semente absorve água, o embrião acorda e sai a raiz, depois o caule e as primeiras folhas. Precisa de água, oxigênio e temperatura certa. Algumas sementes, como a da embaúba, também precisam de luz.']};
const INFO_FASE={grandecresc:'exped',grande:'exped',arvcresc:'exped',arvore:'exped',germinando:'germinacao',plantulas:'repicagem',crescendo:'bancada',formada:'sol',rustificando:'sol',pronta:'exped',sementes:'armaz',frutos:'mata'};
const qb=k=>`<button class="q" data-info="${k}" aria-label="Saiba mais">?</button>`;
function abrirInfo(titulo,html,after){
 const el=document.getElementById('info');el.hidden=false;paused=true;
 el.innerHTML=`<div class="box"><div class="bh"><h2>${titulo}</h2><button data-x="1">Fechar</button></div><div class="bb">${html}</div></div>`;
 el.onclick=e=>{const b=e.target.closest('button');if(e.target===el||(b&&b.dataset.x))return fecharInfo();if(b&&b.dataset.info)info(b.dataset.info)};
 paintIcons(el);after&&after();
}
function fecharInfo(){const el=document.getElementById('info');el.hidden=true;el.innerHTML='';paused=!(document.getElementById('sheet').hidden&&document.getElementById('mg').hidden)}
function info(key){
 const [k,v]=key.split(':');
 if(k==='sp')return infoSp(v);
 if(k==='benef')return abrirInfo(BENEF[v],`<p>${INFO_BENEF[v]}</p><p class="sm dim">Espécies que usam este método: ${IDS.filter(s=>SP[s].benef[v]>=1).map(s=>SP[s].nome).join(', ')||'nenhuma'}.</p>`);
 if(k==='trat')return abrirInfo(TRAT[v],`<p>${INFO_TRAT[v]}</p><p class="sm dim">Espécies com dormência no jogo: ${IDS.filter(s=>SP[s].dorm).map(s=>SP[s].nome).join(', ')}.</p>`);
 const L=INFO_LUGAR[k];if(L)return abrirInfo(L[0],`<p>${L[1]}</p>`);
}
function infoSp(s){
 const d=SP[s],g=gDias(s),prod=Math.round((g[0]+cDias(s)+4)/DPM*5/30*10)/10;
 abrirInfo(d.nome,`<div class="infohead"><canvas id="infoTree" width="40" height="56"></canvas><div><div class="ci" style="font-style:italic">${d.ci}</div><div class="sm">${d.bioma}</div><div class="icons"><figure>${ico('fruto',s)}fruto</figure><figure>${ico('semente',s)}semente</figure><figure>${ico('muda',s)}muda</figure></div><div class="tags" style="margin-top:4px"><span class="tag ${d.g==='P'?'y':''}">${d.g==='P'?'Pioneira':'Não pioneira'}</span>${d.raro?`<span class="tag r">${d.status}</span>`:''}${emSafra(s)?'<span class="tag g">em época de coleta</span>':''}</div></div></div>
 <p>${d.dica}</p>${d.raro?'<p class="sm">Matriz rara: nem todo dia tem fruto, mesmo na época. Produzir mudas de espécies ameaçadas, a partir de várias matrizes, ajuda a conservá-las.</p>':''}
 <dl class="inf">
 <dt>Grupo ${qb('grupo')}</dt><dd>${d.g==='P'?'Pioneira: cresce rápido a pleno sol.':'Não pioneira: cresce devagar e gosta de sombra quando jovem.'}</dd>
 <dt>Folha</dt><dd>${d.folhaTxt||{palmada:'Composta palmada: 5 folíolos saindo de um ponto, como uma mão',pinada:'Composta pinada: folíolos em pares ao longo de um eixo',bipinada:'Bipinada: folhas divididas duas vezes, bem miudinhas e delicadas',bifoliolada:'Bifoliolada: só dois folíolos, como asas de borboleta',trifoliolada:'Trifoliolada: três folíolos, como um trevo',lobada:'Simples e grande, recortada como uma mão aberta, prateada por baixo',simples:'Simples e pequena; as folhas novas são avermelhadas',palmeira:'De palmeira: a muda começa com folhas divididas em V',acicular:'Acículas: folhas duras e pontudas, em espiral'}[FOLHA[s][0]]}</dd>
 <dt>Frutificação</dt><dd>${d.frut.map(i=>MESL[i]).join(', ')}</dd>${FLOR[s]?`<dt>Floração</dt><dd>${FLOR[s].m.map(i=>MESL[i]).join(', ')}</dd>`:''}
 <dt>Fruto</dt><dd>${d.fruto}</dd>
 <dt>Beneficiamento</dt><dd>${Object.entries(d.benef).filter(([k,v])=>v>=1).map(([k])=>BENEF[k]+qb('benef:'+k)).join(' ')}</dd>
 <dt>Sementes por kg</dt><dd>${d.kg}</dd>
 <dt>Armazenamento ${qb('armaz')}</dt><dd>${COMP[d.comp]}</dd>
 <dt>Dormência</dt><dd>${d.dorm?d.dormTxt+'. '+Object.entries(d.dorm).sort((a,b)=>b[1]-a[1]).map(([k])=>TRAT[k]+qb('trat:'+k)).join(' ou '):'Não tem: semeie sem tratamento.'}</dd>
 <dt>Germinação ${qb('germinacao')}</dt><dd>${d.germ[0]*7} a ${d.germ[1]*7+6} dias, cerca de ${pct(d.gb)} das sementes</dd>
 <dt>Semeadura ${qb('semeadura')}</dt><dd>${d.semeio==='ambas'?'Na sementeira ou direto no tubete':d.semeio==='sementeira'?'Na sementeira, depois repicar':'Direto no tubete'}</dd>
 <dt>Tempo de viveiro</dt><dd>cerca de ${Math.max(2,Math.round((d.germ[0]+d.cresc+4)/4.3))} meses até a muda ficar pronta</dd>
 <dt>Preço da muda</dt><dd>${brl(d.preco*precoMult())}</dd></dl>
 <p class="sm dim">Dados aproximados de literatura técnica (Lorenzi, Árvores Brasileiras; Embrapa). Variam com a região.</p>`,
 ()=>{const c=document.getElementById('infoTree').getContext('2d');c.imageSmoothingEnabled=false;R(c,'#62B24B',0,30,40,10);R(c,'#62B24B',0,46,40,10);drawTree(c,{sp:s,x:.25,y:1,id:'_'},0)});
}
function infoObj(o){
 if(!o)return;
 if(o.k==='arvore')return infoSp(o.sp);
 if(o.k==='slot'){const sl=G.slots[o.a][o.i];if(sl.lote!=null){const l=lote(sl.lote);if(l)return infoSp(l.sp)}return info(o.a)}
 if(o.k==='caixa')return info('torneira');
 if(o.k==='spot'){const id=G.spot[o.i];return id?abrirInfo(ITEM[id].n,`<p>${ITEM[id].t}</p>`):abrirInfo('Espaço livre','<p>Compre decorações no catálogo, dentro de casa, ou direto aqui, e deixe o viveiro com a sua cara.</p>')}
 if(o.k==='movel'){const it=ITEM[o.m];return it?abrirInfo(it.n,`<p>${it.t}</p>`):info('casa')}
 if(o.k==='pet')return info('pets');
 if(o.k==='placaagro')return agroInfo();
 if(o.k==='npc')return info('visita');
 if(o.k==='galho')return info('tempestade');
 return info(o.k);
}

/* ---------- mini-jogos ---------- */
let MG=null;
function runMG(cfg,cb){
 paused=true;const ov=document.getElementById('mg');ov.hidden=false;
 ov.innerHTML=`<div class="box"><div class="bh"><h2>${cfg.titulo}${cfg.info?qb(cfg.info):''}</h2><span class="px" id="mgt"></span></div><div class="bb"><p class="sm">${cfg.instr}</p><canvas id="mgc" width="${cfg.w||160}" height="${cfg.h||110}"></canvas>${cfg.setas?'<div class="row mgsetas"><button id="mgL" aria-label="Esquerda">◄</button><button id="mgR" aria-label="Direita">►</button></div>':''}${cfg.btn?`<button id="mgb" class="big y">${cfg.btn}</button>`:''}${cfg.pular?`<button id="mgskip">${cfg.pular}</button>`:''}<div id="mgr"></div></div></div>`;
 const c=document.getElementById('mgc'),x=c.getContext('2d');x.imageSmoothingEnabled=false;ov.onclick=e=>{const b=e.target.closest('button');if(b&&b.dataset.info)info(b.dataset.info)};
 const st=Object.assign({t:0,hold:false,done:false,kx:0},cfg.init?cfg.init():{});MG={cfg,st};
 const pos=e=>{const r=c.getBoundingClientRect();return[(e.clientX-r.left)/r.width*c.width,(e.clientY-r.top)/r.height*c.height]};
 c.addEventListener('pointerdown',e=>{const [px,py]=pos(e);st.px=px;st.py=py;cfg.tap&&cfg.tap(st,px,py);if(cfg.holdCanvas){st.hold=true}});
 c.addEventListener('pointermove',e=>{const [px,py]=pos(e);st.px=px;st.py=py});
 c.addEventListener('pointerup',()=>{if(cfg.holdCanvas)st.hold=false});
 for(const [id,d] of [['mgL',-1],['mgR',1]]){const el=document.getElementById(id);if(el)el.addEventListener('pointerdown',e=>{e.preventDefault();if(!st.done)cfg.mover(st,d)})}
 const b=document.getElementById('mgb'),bs=document.getElementById('mgskip');if(bs)bs.onclick=()=>{st.pulou=1;st.done=true};
 if(b){b.addEventListener('pointerdown',e=>{e.preventDefault();if(cfg.hold){st.hold=true;st.held=true}else cfg.press&&cfg.press(st)});
  const up=()=>{if(cfg.hold&&st.hold){st.hold=false;cfg.release&&cfg.release(st)}};b.addEventListener('pointerup',up);b.addEventListener('pointerleave',up);b.addEventListener('pointercancel',up)}
 let last=performance.now(),raf;
 const loop=now=>{const dt=Math.min(.05,(now-last)/1000);last=now;if(!st.done&&document.getElementById('info').hidden){st.t+=dt;cfg.update&&cfg.update(st,dt);if(cfg.dur&&st.t>=cfg.dur)st.done=true}
  cfg.draw(x,st);const tt=document.getElementById('mgt');if(tt&&cfg.dur)tt.textContent=Math.max(0,Math.ceil(cfg.dur-st.t))+'s';
  if(st.done){const res=cfg.result(st);MG.fim=true;const r=document.getElementById('mgr');if(b)b.remove();if(bs)bs.remove();ov.querySelector('.mgsetas')?.remove();r.innerHTML=`<p class="mgres">${res.txt}</p><button class="big y" id="mgok">Continuar</button>`;
   document.getElementById('mgok').onclick=()=>{ov.hidden=true;ov.innerHTML='';MG=null;paused=false;cb(res.val);hud();salvar()};return}
  raf=requestAnimationFrame(loop)};
 raf=requestAnimationFrame(loop);
}
function mgKey(e,down){
 if(!MG)return;const {cfg,st}=MG;
 if(MG.fim){if(down&&(e.key==='Enter'||e.key===' '||e.key==='e')){e.preventDefault();document.getElementById('mgok')?.click()}return}
 if(cfg.mover){if(down&&!e.repeat){const d=(e.key==='ArrowLeft'||e.key==='a')?-1:(e.key==='ArrowRight'||e.key==='d')?1:0;if(d){e.preventDefault();cfg.mover(st,d)}}return}
 if(e.key==='ArrowLeft'||e.key==='a')st.kx=down?-1:(st.kx===-1?0:st.kx);
 if(e.key==='ArrowRight'||e.key==='d')st.kx=down?1:(st.kx===1?0:st.kx);
 if(e.key===' '||e.key==='e'||e.key==='Enter'){e.preventDefault();if(e.repeat)return;
  if(cfg.hold){if(down){st.hold=true;st.held=true}else if(st.hold){st.hold=false;cfg.release&&cfg.release(st)}}
  else if(down&&cfg.press)cfg.press(st)}
}
function txt(x,s,X,Y,col='#F4EFD6',al='center'){x.font='8px Silkscreen, monospace';x.textAlign=al;x.fillStyle='#0D1A12';x.fillText(s,X+1,Y+1);x.fillStyle=col;x.fillText(s,X,Y)}

// 1.13: a corrida da trilha aparece só na primeira ida à mata; depois, quem quiser corre com o Luan (js/amizade.js)
function irParaMata(cb){if(G.q.trilha&&!(typeof MAOS!=='undefined'&&MAOS.janela))return cb(null);G.q.trilha=1;mgTrilha(cb)}
function mgTrilha(cb){
 const pl=(x,px,py,t)=>drawChar(x,px,py,'up',Math.floor(t*10)%4,G.look,false);
 runMG({titulo:'Trilha até a mata',info:'mata',pular:'Pular a trilha',instr:'Use os botões ◄ ► (ou toque no lado esquerdo ou direito da trilha, ou as setas do teclado) para trocar de faixa. Desvie de galhos, lama, formigueiros e cobras, e pegue as sementes caídas.',dur:15,setas:1,
  init:()=>({lane:1,px:80,obj:[],sp:.6,dist:0,seeds:0,hits:0,inv:0,msg:'Prepare-se!',msgT:1.2,vis:{}}),
  mover:(s,d)=>{s.lane=clamp(s.lane+d,0,2)},
  tap:(s,px)=>MG.cfg.mover(s,px<80?-1:1),
  update:(s,dt)=>{
   s.px+=(40+s.lane*40-s.px)*Math.min(1,dt*14);const v=55+s.t*3;s.dist+=v*dt;s.sp-=dt;s.inv-=dt;s.msgT-=dt;
   if(s.sp<=0&&s.t>1.2&&s.t<13.5){s.sp=rnd(.42,.75);const r=Math.random(),k=r<.36?'semente':r<.58?'galho':r<(G.clima==='chuva'||G.clima==='tempestade'?.86:.78)?'lama':r<.9?'formigueiro':'cobra';s.obj.push({lane:ri(0,2),y:-10,k,sp:pick(IDS)})}
   for(const o of s.obj){o.y+=v*dt;
    if(!o.hit&&o.lane===Math.round((s.px-40)/40)&&o.y>84&&o.y<100){o.hit=1;
     if(o.k==='semente'){s.seeds++;s.vis[o.sp]=1;s.msg='Semente de '+SP[o.sp].nome+'!';s.msgT=1.2}
     else if(s.inv<=0){s.hits++;s.inv=.8;s.msg={lama:'Escorregou na lama!',cobra:'Ui! Uma coral! Melhor desviar.',formigueiro:'Pisou no formigueiro!',galho:'Tropeçou no galho!'}[o.k];s.msgT=1.1}}}
   s.obj=s.obj.filter(o=>o.y<124&&!(o.hit&&o.k==='semente'))},
  draw:(x,s)=>{const t=s.t;R(x,'#4A9A3A',0,0,160,110);R(x,'#D8B878',18,0,124,110);
   for(let i=0;i<14;i++){const yy=Math.floor((i*23+s.dist*.9)%140)-20;R(x,'#C0A060',30+(i*37)%100,yy,3,2);R(x,'#E8CC90',60+(i*53)%70,(yy+40)%140-20,2,1)}
   for(let i=0;i<6;i++){const yy=Math.floor((i*28+s.dist)%168)-28;for(const sx of [0,142]){R(x,'#1C3A14',sx-2,yy,22,16);R(x,'#3E8A34',sx-1,yy+1,20,13);R(x,'#6CBF4A',sx+2,yy+2,6,3);R(x,'#5A3414',sx+8,yy+14,4,6)}
    R(x,'#2E6A28',14+(i%2)*2,yy+24,4,6);R(x,'#2E6A28',142-(i%2)*2,yy+30,4,6)}
   for(let l=1;l<3;l++)for(let yy=Math.floor(s.dist%12)-12;yy<110;yy+=12)R(x,'rgba(120,80,30,.25)',20+l*40,yy,1,6);
   for(const o of s.obj){const ox=40+o.lane*40,oy=Math.round(o.y);
    if(o.k==='semente'){R(x,'#F2E8A0',ox-7,oy-7,14,14);R(x,'#D8B878',ox-6,oy-6,12,12);drawSemente(x,ox-5,oy-5,o.sp);if(Math.floor(t*6)%2)R(x,'#FFFFFF',ox+5,oy-7,2,2)}
    else if(o.k==='galho'){R(x,'#3A2412',ox-13,oy-3,26,6);R(x,'#7A5030',ox-12,oy-2,24,4);R(x,'#9A6A40',ox-12,oy-2,24,1);R(x,'#7A5030',ox+4,oy-6,2,4);R(x,'#3E8A34',ox+4,oy-8,4,2)}
    else if(o.k==='lama'){blob(x,ox,oy,12,4,'#5A3A1A');blob(x,ox-1,oy-1,10,3,'#7A5228');R(x,'#9A7448',ox-4,oy-2,4,1)}
    else if(o.k==='formigueiro'){blob(x,ox,oy,9,5,'#8A5A2A');blob(x,ox,oy-2,6,3,'#A87038');R(x,'#3A1A0A',ox-1,oy-4,2,2);for(let i=0;i<4;i++)R(x,'#2A1208',ox-8+((t*20+i*5)%16),oy+3,2,1)}
    else{const band=['#D8342C','#111','#F2E8C8','#111'];for(let i=0;i<14;i++)R(x,band[i%4],ox-12+i*2,oy+Math.round(Math.sin(t*8-i*.7)*2),2,2);R(x,'#111',ox+16,oy+Math.round(Math.sin(t*8)*2),3,2)}}
   if(!(s.inv>0&&Math.floor(t*12)%2))pl(x,Math.round(s.px),100,t);
   R(x,'rgba(246,228,184,.9)',2,2,62,9);txt(x,`${s.seeds} sementes`,4,9,'#8A5A00','left');R(x,'rgba(246,228,184,.9)',96,2,62,9);txt(x,`${s.hits} tropeços`,156,9,s.hits?'#B0301E':'#3A2412','right');
   if(s.msgT>0){const w=s.msg.length*5+8;R(x,'rgba(58,36,18,.85)',80-w/2,40,w,12);txt(x,s.msg,80,49,'#FFF4D6')}},
  result:s=>{if(s.pulou)return{txt:'Você pegou o atalho e chegou à mata.',val:null};const nomes=Object.keys(s.vis).map(k=>SP[k].nome);
   return{txt:`Chegou à mata! ${s.seeds} sementes encontradas${nomes.length?' ('+nomes.slice(0,4).join(', ')+(nomes.length>4?'...':'')+')':''} e ${s.hits} tropeço(s). Energia ${s.seeds*2-s.hits*3>=0?'+':''}${s.seeds*2-s.hits*3}.`,val:{seeds:s.seeds,hits:s.hits}}}},cb);
}
function mgColeta(sp,cb){
 const d=SP[sp];
 const ph=safraFase(sp),pM=.66+.07*hab('mateiro')-(ph===1||ph===3?.14:0),LW=tem('podao')?21:15;
 runMG({titulo:`Coleta: ${d.nome}${SAFRA_TXT[ph]?' ('+SAFRA_TXT[ph]+')':''}`,info:'sp:'+sp,instr:'Arraste o dedo (ou use as setas) para pegar os frutos maduros na lona. Evite os verdes e os brocados.',dur:15+2*hab('mateiro'),
  init:()=>({bx:80,fr:[],sp:0,ripe:0,verde:0,podre:0}),
  update:(s,dt)=>{s.sp-=dt;if(s.sp<=0){s.sp=.3;const r=Math.random();s.fr.push({x:rnd(12,148),y:24,vy:rnd(40,70),k:r<pM?0:r<pM+(1-pM)*(ph===3?.25:ph===1?.85:.6)?1:2})}
   if(s.px!=null)s.bx+=clamp(s.px-s.bx,-180*dt,180*dt);s.bx=clamp(s.bx+s.kx*130*dt,14,146);
   for(const f of s.fr){f.y+=f.vy*dt;if(!f.c&&f.y>=92&&f.y<=100&&Math.abs(f.x-s.bx)<LW){f.c=1;if(f.k===0)s.ripe++;else if(f.k===1)s.verde++;else s.podre++}}
   s.fr=s.fr.filter(f=>!f.c&&f.y<112)},
  draw:(x,s)=>{R(x,'#8FD0F0',0,0,160,110);R(x,'#3F8A3A',0,96,160,14);R(x,'#5A3A22',76,20,8,76);R(x,'#1F4A26',0,0,160,24);R(x,FOLHA[sp][1],0,0,160,20);if(floresce(sp,mes()))for(let i=3;i<160;i+=11)R(x,FLOR[sp].cor,i,4+(i%4)*3,2,2);for(let i=0;i<160;i+=9)R(x,'rgba(0,0,0,.15)',i,14+(i%3)*2,5,4);
   for(const f of s.fr){const col=f.k===0?d.fr:f.k===1?(sp==='inga'?'#4E8A2A':'#7CC444'):'#3A2A1A';drawFruto(x,Math.round(f.x),Math.round(f.y),sp,col);if(f.k===2){R(x,'#C9B07A',f.x,f.y-1,1,1);R(x,'#111',f.x+1,f.y+1,1,1)}}
   R(x,'#E8E0C8',s.bx-LW,96,LW*2,3);R(x,'#3A78C2',s.bx-LW,99,LW*2,2);
   txt(x,`${s.ripe} maduros`,4,108,'#F2C230','left');txt(x,`${s.verde} verdes ${s.podre} brocados`,156,108,'#F4EFD6','right')},
  result:s=>({txt:`Você pegou ${s.ripe} frutos maduros, ${s.verde} verdes e ${s.podre} brocados.`,val:s})},cb);
}
function mgTiming(o,cb){
 runMG({titulo:o.titulo,info:o.info,instr:o.instr,btn:o.btn,
  init:()=>({c:0,v:1,z:rnd(.25,.65),hits:0,tries:0,flash:0,last:''}),
  update:(s,dt)=>{s.c+=s.v*dt*(1.1+s.tries*.15);if(s.c>1){s.c=1;s.v=-1}if(s.c<0){s.c=0;s.v=1}s.flash=Math.max(0,s.flash-dt)},
  press:s=>{if(s.done)return;const ok=s.c>=s.z&&s.c<=s.z+.18;s.hits+=ok?1:0;s.tries++;s.last=ok?'ACERTOU!':'ERROU';s.flash=.4;s.z=rnd(.1,.72);if(s.tries>=o.n)setTimeout(()=>s.done=true,300)},
  tap:s=>MG.cfg.press(s),
  draw:(x,s)=>{R(x,'#2A4532',0,0,160,110);R(x,'#0D1A12',10,48,140,14);R(x,'#6CC24A',10+s.z*140,48,.18*140,14);R(x,'#F2C230',10+s.c*140-1,44,3,22);
   txt(x,`${s.hits}/${o.n} acertos`,80,30);if(s.flash>0)txt(x,s.last,80,84,s.last==='ERROU'?'#E25B45':'#6CC24A')},
  result:s=>({txt:`${s.hits} de ${o.n} acertos.`,val:s.hits})},cb);
}
function mgHold(o,cb){
 runMG({titulo:o.titulo,info:o.info,instr:o.instr,btn:o.btn,hold:true,
  init:()=>({v:o.ini}),
  update:(s,dt)=>{if(s.hold){s.v+=o.vel*dt;if(s.v>=o.max){s.v=o.max;s.hold=false;s.done=true}}},
  release:s=>{if(s.held)s.done=true},
  draw:(x,s)=>{R(x,'#2A4532',0,0,160,110);const y0=96,hh=80,sx=v=>y0-v/o.max*hh;R(x,'#0D1A12',66,16,28,82);
   R(x,'rgba(108,194,74,.55)',66,sx(o.zona[1]),28,sx(o.zona[0])-sx(o.zona[1]));R(x,o.cor,69,sx(s.v),22,y0-sx(s.v));
   R(x,'#F4EFD6',62,sx(o.zona[0]),36,1);R(x,'#F4EFD6',62,sx(o.zona[1]),36,1);
   txt(x,Math.round(s.v)+o.un,128,58,s.v>=o.zona[0]&&s.v<=o.zona[1]?'#6CC24A':'#F4EFD6');
   if(s.hold&&o.titulo==='Regar'){for(let i=0;i<5;i++)R(x,'#4FA3E0',70+((s.t*90+i*17)%20),10+((s.t*120+i*9)%10),1,3)}},
  result:s=>{const ok=s.v>=o.zona[0]&&s.v<=o.zona[1];return{txt:ok?`No ponto: ${Math.round(s.v)}${o.un}.`:`Fora do ponto: ${Math.round(s.v)}${o.un} (ideal ${o.zona[0]}–${o.zona[1]}${o.un}).`,val:s.v}}},cb);
}
function mgSemear(area,cb){
 const cols=8,rows=5;
 runMG({titulo:area==='canteiro'?'Semear a lanço':'Semear nos tubetes',info:'semeadura',instr:area==='canteiro'?'Toque nos quadrados de areia para espalhar as sementes por igual.':'Toque em cada tubete para pôr uma semente.',dur:7,
  init:()=>({g:new Array(cols*rows).fill(0),n:0}),
  tap:(s,px,py)=>{const cx=Math.floor((px-12)/17),cy=Math.floor((py-12)/17);if(cx<0||cy<0||cx>=cols||cy>=rows)return;const i=cy*cols+cx;if(!s.g[i]){s.g[i]=1;s.n++;if(s.n>=cols*rows)s.done=true}},
  update:(s)=>{if(s.px!=null&&s.drag){}},
  draw:(x,s)=>{R(x,area==='canteiro'?'#7A4A2A':'#2A2A2A',0,0,160,110);
   for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){const X=12+i*17,Y=12+j*17,f=s.g[j*cols+i];if(area==='canteiro'){R(x,f?'#B39466':'#E3CF98',X,Y,15,15);if(f){R(x,'#4A2A1A',X+3,Y+4,2,2);R(x,'#4A2A1A',X+9,Y+9,2,2);R(x,'#4A2A1A',X+10,Y+3,2,2)}}else{R(x,'#555',X+2,Y+2,11,11);R(x,'#3A2A1A',X+4,Y+4,7,7);if(f)R(x,'#C9A86B',X+6,Y+6,3,3)}}
   txt(x,`${s.n}/${cols*rows}`,148,104,'#F2C230','right')},
  result:s=>({txt:`${pct(s.n/(cols*rows))} da área semeada.`,val:Math.max(.05,s.n/(cols*rows))})},cb);
}
function mgRepicar(cb){
 runMG({titulo:'Repicagem',info:'repicagem',instr:'Toque só nas plântulas saudáveis, com 2 a 4 folhas verdes. Deixe as miúdas e as amareladas.',dur:9,
  init:()=>{const g=[];for(let i=0;i<12;i++){const r=Math.random();g.push(r<.6?'boa':r<.8?'mini':'ruim')}if(!g.includes('boa'))g[0]='boa';return{g,ok:0,erros:0,tot:g.filter(k=>k==='boa').length}},
  tap:(s,px,py)=>{const i=Math.floor((px-14)/34),j=Math.floor((py-8)/34);if(i<0||j<0||i>3||j>2)return;const k=j*4+i;const v=s.g[k];if(!v)return;if(v==='boa')s.ok++;else s.erros++;s.g[k]=null;if(s.ok>=s.tot)s.done=true},
  draw:(x,s)=>{R(x,'#B39466',0,0,160,110);
   s.g.forEach((v,k)=>{const X=14+(k%4)*34,Y=8+Math.floor(k/4)*34;R(x,'#9A7A50',X,Y,30,30);if(!v){R(x,'#2A2A2A',X+11,Y+10,8,14);return}
    const stem=v==='mini'?6:14,col=v==='ruim'?'#D8C04A':'#3E9A3E';R(x,'#5A7A3A',X+14,Y+26-stem,2,stem);
    if(v==='mini'){R(x,col,X+12,Y+19,3,2);R(x,col,X+16,Y+19,3,2)}else{R(x,col,X+8,Y+26-stem,6,3);R(x,col,X+17,Y+26-stem,6,3);R(x,col,X+9,Y+30-stem,5,2);R(x,col,X+17,Y+30-stem,5,2)}
    R(x,'#E8D8B8',X+15,Y+26,1,3)});
   txt(x,`${s.ok}/${s.tot}`,152,106,'#F2C230','right')},
  result:s=>({txt:`${s.ok} de ${s.tot} plântulas boas repicadas${s.erros?`, ${s.erros} erradas`:''}.`,val:{ratio:s.ok/s.tot,erros:s.erros}})},cb);
}
function mgFormigas(cb){
 runMG({titulo:'Formigas cortadeiras!',info:'formiga',instr:'Toque nas saúvas antes que cheguem à muda.',dur:10,
  init:()=>({a:[],sp:0,chegou:0,mortas:0}),
  update:(s,dt)=>{s.sp-=dt;if(s.sp<=0){s.sp=hard()?.42:.55;const ang=Math.random()*Math.PI*2;s.a.push({x:80+Math.cos(ang)*90,y:55+Math.sin(ang)*70})}
   for(const a of s.a){const dx=80-a.x,dy=55-a.y,d=Math.hypot(dx,dy);if(d<8){a.c=1;s.chegou++}else{a.x+=dx/d*22*dt;a.y+=dy/d*22*dt}}s.a=s.a.filter(a=>!a.c&&!a.m)},
  tap:(s,px,py)=>{for(const a of s.a)if(Math.hypot(a.x-px,a.y-py)<10){a.m=1;s.mortas++;break}},
  draw:(x,s)=>{R(x,'#C08E55',0,0,160,110);for(let i=0;i<30;i++)R(x,'#A87843',(i*37)%160,(i*53)%110,2,2);
   R(x,'#2A2A2A',74,48,12,14);R(x,'#5A7A3A',79,36,2,14);R(x,'#3E9A3E',72,34,8,4);R(x,'#3E9A3E',80,38,8,4);
   for(const a of s.a){R(x,'#3A1A0A',a.x-3,a.y-1,6,3);R(x,'#3A1A0A',a.x-1,a.y-2,2,1);R(x,'#3E9A3E',a.x-1,a.y-5,3,3)}
   txt(x,`${s.mortas} afastadas · ${s.chegou} chegaram`,80,106)},
  result:s=>({txt:`${s.mortas} formigas afastadas e ${s.chegou} chegaram à muda.`,val:s.chegou})},cb);
}


