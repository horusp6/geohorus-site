/* Rebrota 1.7 — atributos do jogador (fome, sede, alegria, descanso, sorte), cozinha brasileira com receitas,
   skill de cozinhar e livro de receitas, descartar lotes, visão geral do viveiro em primeira pessoa.
   Tudo aqui é leve de propósito: os atributos dão coisas para fazer, não pressão. */

/* ===== atributos ===== */
const ATR={fome:{n:'Fome',ico:'🍽',t:'Baixa quando passa o tempo e quando você trabalha. Comer recupera. Com fome, tudo cansa 15% mais.'},
 sede:{n:'Sede',ico:'💧',t:'Baixa com o calor e o trabalho. Beba água na torneira (de graça), suco ou café. Com sede, a energia recupera mais devagar.'},
 alegria:{n:'Alegria',ico:'☺',t:'Sobe com conversas, pets, quests, comida boa, música e vendas; cai aos poucos com rotina e desmaios. Alegre, você ganha 10% mais XP.'},
 descanso:{n:'Descanso',ico:'🌙',t:'Cai com o trabalho pesado e as viagens; dormir recupera tudo. Cansado, as tarefas rendem menos XP.'},
 sorte:{n:'Sorte',ico:'🍀',t:'Muda todo dia (de 35 a 65) e com comidas e rituais. Mais sorte: mais sementes nas coletas e mais chance de achar coisas raras.'}};
const atr=()=>G&&G.atr;
function atrAdd(k,n,motivo){if(!atr()||!(k in ATR))return;const a=G.atr,v0=a[k];a[k]=clamp(a[k]+n,0,100);if(motivo&&Math.abs(n)>=5&&Math.round(a[k])!==Math.round(v0))juiceTexto(`${n>0?'+':''}${Math.round(n)} ${ATR[k].n.toLowerCase()}`,n>0?'#4E9A3C':'#B0301E')}
{const g0=garantirExtra;garantirExtra=function(){g0();G.atr=G.atr||{fome:80,sede:80,alegria:65,descanso:90,sorte:50};G.atrHora=G.atrHora??G.hora;G.atrAviso=G.atrAviso||{};G.coz=G.coz||{xp:0,sabe:{},feitas:{}};G.agua=G.agua??1}}
// passagem do tempo: a cada hora do jogo
{const u0=updateGente;updateGente=function(dt){u0(dt);if(!atr()||paused)return;const h=G.hora;if(G.atrHora==null||h<G.atrHora){G.atrHora=h;return}const dh=(h-G.atrHora)/60;if(dh<=0)return;G.atrHora=h;
 const a=G.atr,calor=G.clima==='calor',dentro=scene&&/casa|galpaoint/.test(scene.nome);
 a.fome=clamp(a.fome-2.2*dh,0,100);a.sede=clamp(a.sede-(calor&&!dentro?4.5:2.8)*dh,0,100);a.descanso=clamp(a.descanso-1.3*dh,0,100);a.alegria=clamp(a.alegria+(a.alegria>50?-.6:.4)*dh,0,100);
 for(const k of ['fome','sede','descanso'])if(a[k]<20&&G.atrAviso[k]!==G.dia){G.atrAviso[k]=G.dia;toast({fome:'Você está com fome: coma algo da mochila ou cozinhe em casa.',sede:'Você está com sede: beba água na torneira do viveiro.',descanso:'Você está cansado: durma cedo hoje.'}[k],4000)}}}
// trabalhar cansa e dá fome; com fome tudo cansa mais
{const c0=cansa;cansa=function(e){const a=atr();const r=c0(a&&a.fome<25?Math.round(e*1.15):e);if(r&&a){a.descanso=clamp(a.descanso-e*.12,0,100);a.fome=clamp(a.fome-e*.08,0,100);a.sede=clamp(a.sede-e*.1,0,100)}return r}}
{const x0=ganhaXP;ganhaXP=function(n){const a=atr();if(a&&n>0)n=n*(a.alegria>=70?1.1:1)*(a.descanso<25?.9:1);return x0(n)}}
{const s0=sorteMult;sorteMult=function(){const a=atr();return s0()+(a?(a.sorte-50)/250:0)}}
{const d0=dormir;dormir=function(){const a=atr();const r=d0();if(a){a.descanso=100;a.fome=clamp(a.fome-12,0,100);a.sede=clamp(a.sede-12,0,100);a.sorte=35+Math.floor(Math.random()*31)+(G.oferenda===G.dia-1?8:0);a.alegria=clamp(a.alegria+(typeof confortoCasa==='function'?Math.round(confortoCasa()/25):0),0,100)}return r}}
{const d0=desmaioEnergia;desmaioEnergia=function(){atrAdd('alegria',-15);return d0()}}
// torneira: beber água (sede)
{const a0=agir;agir=function(){const o=alvoAtual;if(o&&o.k==='torneira'&&atr()&&G.atr.sede<95&&(G.regador>=regMax()||G.equipe.rega)){atrAdd('sede',40,1);G.agua=1;sfx('coleta');toast('Bebeu água fresca da torneira.');return}return a0()}}
{const r0=ROTULO_OBJ.torneira;if(r0)ROTULO_OBJ.torneira=o=>(atr()&&G.atr.sede<95&&(G.regador>=regMax()||G.equipe.rega))?'Beber água na torneira':r0(o)}
// coisas que alegram
{const f0=falarCom;falarCom=function(g){atrAdd('alegria',2);return f0(g)}}
{const d0=dialogoNPC;dialogoNPC=function(n){atrAdd('alegria',2);return d0(n)}}
{const q0=qRecompensa;qRecompensa=function(q){atrAdd('alegria',10,1);const l=q0(q);if(q.rec&&q.rec.receita&&typeof aprenderReceita==='function'){aprenderReceita(q.rec.receita);l.push(`receita: ${COZ[q.rec.receita].n}`)}return l}}
{const af0=abrirFicha;abrirFicha=function(o){atrAdd('alegria',1);return af0(o)}}
// HUD: pastilha com as barras
function hudAtr(){const a=atr();if(!a)return;let el=document.getElementById('hAtr');if(!el){const reg=document.getElementById('hReg');if(!reg)return;el=document.createElement('span');el.className='pill';el.id='hAtr';el.title='Como você está (toque para ver)';reg.insertAdjacentElement('afterend',el);el.onclick=()=>abrirAtributos()}
 const h=['fome','sede','alegria','descanso'].map(k=>`<span class="abar" title="${ATR[k].n}"><i style="height:${Math.round(a[k])}%;background:${a[k]<25?'#B0301E':{fome:'#E8842A',sede:'#3A78C8',alegria:'#F2C230',descanso:'#8A4AB0'}[k]}"></i></span>`).join('')+`<b class="${a.sorte>=60?'g':a.sorte<=40?'r':''}">🍀${Math.round(a.sorte)}</b>`;if(el.dataset.h!==h){el.dataset.h=h;el.innerHTML=h}}
{const h0=hud;hud=function(){h0();hudAtr()}}
function abrirAtributos(){const a=atr();if(!a)return;sheet('Como você está',`<p class="sm dim">Esses atributos mudam aos poucos com o que você faz. Nenhum deles mata nem tranca o jogo: só ajudam ou atrapalham um pouco. Coma, beba, durma, converse e cuide dos bichos.</p>
 <table class="est"><tbody>${Object.entries(ATR).map(([k,A])=>`<tr><td>${A.ico} <b>${A.n}</b></td><td><div class="meter"><i style="width:${Math.round(a[k])}%"></i></div></td><td><b class="px">${Math.round(a[k])}</b></td></tr><tr><td colspan="3" class="sm dim">${A.t}</td></tr>`).join('')}</tbody></table>
 <h3>Efeitos ativos</h3><p class="sm">${[a.fome<25?'Com fome: tarefas cansam 15% mais.':'',a.sede<25?'Com sede: a energia recupera mais devagar.':'',a.alegria>=70?'Alegre: +10% de XP.':'',a.descanso<25?'Cansado: −10% de XP.':'',a.sorte>=60?'Dia de sorte: mais sementes.':a.sorte<=40?'Dia sem sorte: menos sementes.':''].filter(Boolean).join(' ')||'Nenhum: você está bem.'}</p>`)}

/* ===== ingredientes (mercadinho) ===== */
const ING={cafepo:['Café em pó',6,'Café torrado e moído. Base do café coado.'],pao:['Pão francês',1.5,'Pãozinho de padaria. Com manteiga, queijo ou mortadela.'],queijo:['Queijo minas',12,'Queijo fresco de leite de vaca. Vai em pão, tapioca e pão de queijo.'],leite:['Leite',5,'Garrafa de leite. Para vitaminas, bolos e canjica.'],
 arroz:['Arroz',6,'Um quilo de arroz. Base do prato brasileiro.'],feijao:['Feijão',7,'Feijão-carioca ou preto. Com arroz é o prato de todo dia.'],farinha:['Farinha de mandioca',5,'Farinha torrada. Farofa, pirão, paçoca.'],fuba:['Fubá',4,'Milho moído. Angu, cuscuz, bolo e broa.'],acucar:['Açúcar',4,'Açúcar cristal. Doces e bolos.'],manteiga:['Manteiga',8,'Manteiga de garrafa ou de tablete.'],
 carneseca:['Carne-seca',22,'Carne salgada e seca ao sol: a carne do sertão.'],frango:['Frango caipira',18,'Frango criado solto.'],peixecru:['Peixe fresco',16,'Peixe do rio ou do mar, trazido pela Dona Zefa.'],polvilho:['Polvilho',6,'Fécula da mandioca, azeda ou doce. Pão de queijo e biscoito.'],coco:['Coco',5,'Coco seco ralado ou leite de coco.'],goma:['Goma de tapioca',6,'Goma hidratada: vira tapioca na frigideira.'],
 amendoim:['Amendoim',6,'Amendoim torrado. Paçoca e pé de moleque.'],leitecond:['Leite condensado',7,'Latinha de leite condensado. Brigadeiro e pudim.'],tomate:['Tomate',4,'Tomate maduro.'],cebola:['Cebola e alho',3,'Tempero de toda panela.'],linguica:['Linguiça caipira',14,'Linguiça de porco defumada.'],goiabada:['Goiabada',9,'Doce de goiaba em barra. Com queijo é Romeu e Julieta.'],trigo:['Farinha de trigo',5,'Para pães e bolos no forno.'],dende:['Azeite de dendê',12,'Óleo da palma africana: a cor da cozinha baiana.'],
 camarao:['Camarão seco',20,'Camarão salgado e seco. Vatapá, bobó e acarajé.'],milhoverde:['Milho verde',5,'Espigas frescas. Pamonha, curau e bolo.'],mandiocafresca:['Mandioca',4,'Raiz fresca descascada.'],bananap:['Banana',3,'Penca de banana-prata.']};
for(const [k,[n,c,t]] of Object.entries(ING))BOLSA[k]=BOLSA[k]||{n,pilha:12,c,t,ing:1};
// mercadinho vende os ingredientes (a lista já pega todo item com preço); ovo e peixe vêm também das galinhas e da Dona Zefa

/* ===== receitas ===== */
// eq: lenha (fogão a lenha, sempre), nada (sem fogo), cozinha (pia e bancada), gas (fogão a gás), gel (geladeira), liq (liquidificador), forno (forno de barro)
// ing aceita alternativas com "|" (ex.: 'feijao|r_feijao') e grupos especiais: 'fruta:3' (3 frutas do mato), 'roca:2'
const COZ={
 cafecoado:{n:'Café coado',eq:'lenha',sk:1,ing:{cafepo:1},en:18,atr:{sede:15,alegria:4},t:'Água quase fervendo passada no coador de pano. O café do Brasil é o maior do mundo; aqui é sombreado, à moda da agrofloresta.',base:1},
 paomanteiga:{n:'Pão com manteiga',eq:'nada',sk:1,ing:{pao:1,manteiga:1},en:14,atr:{fome:14},t:'Pão na chapa com manteiga: o café da manhã da padaria.',base:1},
 paoqueijo2:{n:'Pão com queijo minas',eq:'nada',sk:1,ing:{pao:1,queijo:1},en:18,atr:{fome:18,alegria:2},t:'Queijo minas no pãozinho. Simples e bom.',base:1},
 romeujulieta:{n:'Romeu e Julieta',eq:'nada',sk:1,ing:{goiabada:1,queijo:1},en:16,atr:{fome:10,alegria:8},t:'Goiabada com queijo: o doce mais mineiro que existe.',base:1},
 ovofarofa:{n:'Ovo frito com farofa',eq:'lenha',sk:1,ing:{'ovo':2,farinha:1},en:26,atr:{fome:28},t:'Ovo caipira frito na manteiga e farofa de farinha de mandioca.',base:1},
 arrozfeijao:{n:'Arroz com feijão',eq:'lenha',sk:1,ing:{arroz:1,'feijao|r_feijao':1,cebola:1},en:40,atr:{fome:45,alegria:3},t:'A dupla brasileira: arroz e feijão juntos formam proteína completa.',base:1},
 mandiocamanteiga:{n:'Mandioca cozida com manteiga',eq:'lenha',sk:1,ing:{'mandiocafresca|r_mandioca':1,manteiga:1},en:30,atr:{fome:30},t:'Macaxeira, aipim ou mandioca: a raiz domesticada pelos povos indígenas há mais de 7 mil anos.',base:1},
 milhocozido:{n:'Milho cozido',eq:'lenha',sk:1,ing:{'milhoverde|r_milho':1},en:16,atr:{fome:16},t:'Espiga cozida na água com sal. Comida de festa junina.',base:1},
 cuscuz:{n:'Cuscuz de milho',eq:'lenha',sk:1,ing:{fuba:1,manteiga:1},en:28,atr:{fome:30},t:'Flocos de milho no vapor da cuscuzeira. Café da manhã do Nordeste.',base:1},
 saladafrutas:{n:'Salada de frutas do mato',eq:'nada',sk:1,ing:{'fruta:3':1},en:22,atr:{fome:12,sede:12,alegria:5},t:'Frutas nativas picadas. Cada uma tem um efeito (veja a mochila).',base:1},
 aguaFresca:{n:'Água com limão',eq:'nada',sk:1,ing:{},en:0,atr:{sede:25},t:'Água fresca com uma rodela de limão. De graça, sempre.',base:1},
 angu:{n:'Angu',eq:'lenha',sk:2,ing:{fuba:1},en:24,atr:{fome:26},t:'Fubá cozido na água até engrossar. Acompanha frango, couve e ovo.',lvl:2},
 caldofeijao:{n:'Caldo de feijão',eq:'lenha',sk:2,ing:{'feijao|r_feijao':1,cebola:1,linguica:1},en:34,atr:{fome:32,descanso:6},t:'Feijão batido com tempero e linguiça. Esquenta a noite fria.'},
 pirao:{n:'Pirão de peixe',eq:'lenha',sk:2,ing:{peixecru:1,farinha:1,tomate:1},en:36,atr:{fome:36},t:'Caldo do peixe engrossado com farinha. Comida caiçara e ribeirinha.'},
 tapioca:{n:'Tapioca com queijo',eq:'gas',sk:2,ing:{goma:1,queijo:1},en:26,atr:{fome:24,alegria:3},t:'A goma da mandioca vira um disco na frigideira. Beiju é a versão indígena.',lvl:2},
 farofabanana:{n:'Farofa de banana',eq:'cozinha',sk:2,ing:{farinha:1,'bananap|r_banana':1,manteiga:1},en:28,atr:{fome:26,alegria:3},t:'Farinha torrada com banana e manteiga.',lvl:2},
 pacocacarne:{n:'Paçoca de carne-seca',eq:'cozinha',sk:2,ing:{carneseca:1,farinha:1,cebola:1},en:40,atr:{fome:40},t:'Carne-seca desfiada e socada no pilão com farinha. Comida de tropeiro e de vaqueiro.'},
 cocada:{n:'Cocada',eq:'lenha',sk:1,ing:{coco:1,acucar:1},en:16,atr:{alegria:8,fome:6},t:'Coco ralado com açúcar queimado. Doce de tabuleiro.',lvl:2},
 pedemoleque:{n:'Pé de moleque',eq:'lenha',sk:2,ing:{amendoim:1,rapadura:1},en:18,atr:{alegria:8,fome:8},t:'Amendoim com rapadura derretida. Doce junino.',lvl:2},
 pacocadoce:{n:'Paçoca doce',eq:'cozinha',sk:2,ing:{amendoim:1,farinha:1,acucar:1},en:16,atr:{alegria:7,fome:8},t:'Amendoim socado com farinha e açúcar.',lvl:3},
 canjica:{n:'Canjica',eq:'lenha',sk:2,ing:{'milhoverde|r_milho':1,leite:1,acucar:1,coco:1},en:30,atr:{fome:24,alegria:8},t:'Milho branco cozido no leite com coco e canela. No Nordeste chama mungunzá.',lvl:3},
 arrozdoce:{n:'Arroz doce',eq:'lenha',sk:2,ing:{arroz:1,leite:1,acucar:1},en:26,atr:{fome:20,alegria:7},t:'Arroz cozido no leite com açúcar e canela.',lvl:3},
 brigadeiro:{n:'Brigadeiro',eq:'gas',sk:2,ing:{leitecond:1,manteiga:1},en:14,atr:{alegria:12},t:'Leite condensado, manteiga e chocolate: o doce de toda festa brasileira.',lvl:3},
 paodequeijo:{n:'Pão de queijo',eq:'forno',sk:3,ing:{polvilho:1,queijo:1,ovo:1,leite:1},en:24,atr:{fome:20,alegria:8},t:'Polvilho e queijo assados. Receita mineira do século XVIII.',lvl:3},
 bolofuba:{n:'Bolo de fubá',eq:'forno',sk:3,ing:{fuba:1,ovo:2,leite:1,acucar:1},en:30,atr:{fome:24,alegria:10},t:'Bolo de fubá com erva-doce. Vai bem com café.'},
 bolomilho:{n:'Bolo de milho verde',eq:'forno',sk:3,ing:{'milhoverde|r_milho':2,leite:1,acucar:1,ovo:1},en:30,atr:{fome:24,alegria:10},t:'Milho verde batido com leite e assado.',lvl:4},
 pamonha:{n:'Pamonha',eq:'lenha',sk:3,ing:{'milhoverde|r_milho':2,acucar:1,leite:1},en:28,atr:{fome:26,alegria:8},t:'Milho ralado cozido na própria palha. De Goiás ao Nordeste.'},
 baiao:{n:'Baião de dois',eq:'cozinha',sk:3,ing:{arroz:1,'feijao|r_feijao':1,queijo:1,carneseca:1},en:52,atr:{fome:55,alegria:6},t:'Arroz e feijão-de-corda cozidos juntos com queijo coalho e carne-seca. Prato do sertão.'},
 tropeiro:{n:'Feijão tropeiro',eq:'cozinha',sk:3,ing:{'feijao|r_feijao':1,farinha:1,linguica:1,ovo:1},en:52,atr:{fome:55,descanso:5},t:'Feijão com farinha, linguiça, ovo e couve. Comida dos tropeiros que cruzavam Minas.'},
 galinhada:{n:'Galinhada',eq:'cozinha',sk:3,ing:{arroz:1,frango:1,cebola:1,tomate:1},en:52,atr:{fome:55,alegria:6},t:'Arroz cozido junto com o frango e açafrão-da-terra. Goiás e Minas.'},
 carnesol:{n:'Carne de sol com macaxeira',eq:'cozinha',sk:3,ing:{carneseca:1,'mandiocafresca|r_mandioca':1,manteiga:1},en:50,atr:{fome:52},t:'Carne de sol na manteiga de garrafa com macaxeira frita.'},
 escondidinho:{n:'Escondidinho de carne-seca',eq:'forno',sk:4,ing:{'mandiocafresca|r_mandioca':2,carneseca:1,queijo:1},en:56,atr:{fome:58,alegria:8},t:'Purê de mandioca cobrindo carne-seca desfiada, gratinado.'},
 moqueca:{n:'Moqueca',eq:'cozinha',sk:4,ing:{peixecru:2,coco:1,tomate:1,cebola:1,dende:1},en:60,atr:{fome:60,alegria:12},t:'Peixe cozido na panela de barro com leite de coco e dendê (baiana) ou só com urucum (capixaba).'},
 vatapa:{n:'Vatapá',eq:'cozinha',sk:4,ing:{pao:2,camarao:1,coco:1,dende:1,amendoim:1},en:48,atr:{fome:46,alegria:10},t:'Creme de pão, camarão seco, leite de coco, amendoim e dendê. Herança africana na Bahia.'},
 acarajesimples:{n:'Acarajé',eq:'gas',sk:5,ing:{'feijao|r_feijao':2,cebola:1,dende:1,camarao:1},en:40,atr:{fome:38,alegria:14},t:'Bolinho de feijão-fradinho frito no dendê, recheado com vatapá e camarão. Patrimônio cultural do Brasil.'},
 frangoassado:{n:'Frango caipira assado',eq:'forno',sk:4,ing:{frango:1,cebola:1,manteiga:1},en:56,atr:{fome:58,alegria:8},t:'Frango inteiro assado no forno de barro com alho e limão.'},
 paocaseiro:{n:'Pão caseiro',eq:'forno',sk:3,ing:{trigo:2,ovo:1,leite:1,acucar:1},en:28,atr:{fome:28,alegria:5},t:'Pão de forma caseiro assado no forno de barro. Rende vários pedaços.',lvl:4},
 vitamina:{n:'Vitamina de banana',eq:'liq',sk:1,ing:{'bananap|r_banana':1,leite:1},en:24,atr:{fome:16,sede:20,alegria:4},t:'Banana batida com leite e aveia.',lvl:2},
 sucofrutas:{n:'Suco de frutas nativas',eq:'liq',sk:1,ing:{'fruta:3':1,acucar:1},en:28,atr:{sede:35,alegria:5},t:'Frutas do mato batidas com água e açúcar.',lvl:2},
 acaitigela:{n:'Açaí na tigela',eq:'liq',sk:2,ing:{'f_acai':2,'bananap|r_banana':1},en:34,atr:{fome:26,sede:15,alegria:12},t:'Polpa de açaí batida e gelada com banana. No Pará, come-se com farinha e peixe, sem açúcar.',lvl:3},
 docefruta:{n:'Doce de fruta do mato',eq:'gas',sk:2,ing:{'fruta:3':1,acucar:1},en:45,atr:{alegria:10,fome:20},t:'Três frutas iguais cozidas com açúcar no fogão a gás. O efeito da fruta dura hoje e amanhã.',lvl:2},
 almocoroca:{n:'Almoço da roça',eq:'lenha',sk:1,ing:{'roca:2':1},en:60,atr:{fome:60,alegria:4},t:'O que veio da agrofloresta, cozido no fogão a lenha.',base:1},
 tacaca:{n:'Tacacá',eq:'lenha',sk:4,ing:{goma:1,camarao:1,'mandiocafresca|r_mandioca':1},en:36,atr:{fome:30,sede:10,alegria:12},t:'Caldo de tucupi com goma, jambu e camarão. Vendido na cuia pelas tacacazeiras de Belém.'},
 doceleite:{n:'Doce de leite caseiro',eq:'gas',sk:2,ing:{leite:2,acucar:1},en:16,atr:{alegria:9,fome:8},t:'Leite com açúcar mexido por uma hora. Minas e Rio Grande do Sul discutem quem faz melhor.',lvl:4},
 curau:{n:'Curau',eq:'lenha',sk:2,ing:{'milhoverde|r_milho':1,leite:1,acucar:1},en:24,atr:{fome:18,alegria:8},t:'Creme de milho verde com canela por cima.',lvl:3},
 chimarrao:{n:'Chimarrão',eq:'nada',sk:1,ing:{},en:8,atr:{sede:18,alegria:6,descanso:4},t:'Erva-mate na cuia com água quente, passada de mão em mão. Precisa de erva-mate colhida no viveiro ou comprada.',req:'ervamate'}};
const COZ_EQ={nada:'sem fogo',lenha:'fogão a lenha',cozinha:'pia e bancada',gas:'fogão a gás',gel:'geladeira',liq:'liquidificador',forno:'forno de barro'};
const COZ_NV=[0,40,110,220,380];
function cozNivel(){const x=G.coz?G.coz.xp:0;let n=1;for(let i=1;i<COZ_NV.length;i++)if(x>=COZ_NV[i])n=i+1;return n}
function temEquip(eq){if(eq==='nada'||eq==='lenha')return true;if(eq==='cozinha')return tem('cozinha');if(eq==='gas')return tem('fogaogas');if(eq==='gel')return tem('geladeira');if(eq==='liq')return tem('liquidificador');if(eq==='forno')return tem('fornobarro');return true}
function sabeReceita(id){const R=COZ[id];if(!R)return false;if(R.base)return true;if(G.coz.sabe[id])return true;if(R.lvl&&cozNivel()>=R.lvl)return true;return false}
function aprenderReceita(id){if(!COZ[id]||sabeReceita(id))return false;G.coz.sabe[id]=G.dia+1;sfx('nivel');toast(`Nova receita: ${COZ[id].n}! Veja no livro de receitas da cozinha.`,4000);log(`Aprendeu a receita: ${COZ[id].n}.`,'good');return true}
// ingredientes: quantos de cada o jogador tem (aceita alternativas)
function ingTem(k){if(k.startsWith('fruta:'))return typeof totalFrutas==='function'?totalFrutas():0;if(k.startsWith('roca:'))return Object.keys(G.bolsa).filter(x=>BOLSA[x]&&BOLSA[x].roca&&G.bolsa[x]>0).reduce((a,x)=>a+G.bolsa[x],0);return k.split('|').reduce((a,x)=>a+(G.bolsa[x]||0),0)}
function ingNome(k){if(k.startsWith('fruta:'))return `${k.split(':')[1]} frutas do mato`;if(k.startsWith('roca:'))return `${k.split(':')[1]} itens da roça`;return k.split('|').map(x=>BOLSA[x]?BOLSA[x].n:x).join(' ou ')}
function ingGasta(k,n){if(k.startsWith('fruta:')){consumirFrutas(+k.split(':')[1]*n);return}if(k.startsWith('roca:')){let q=+k.split(':')[1]*n;for(const x of Object.keys(G.bolsa).filter(x=>BOLSA[x]&&BOLSA[x].roca))while(q>0&&G.bolsa[x]>0){G.bolsa[x]--;q--}return}let q=n;for(const x of k.split('|'))while(q>0&&G.bolsa[x]>0){G.bolsa[x]--;q--}}
function ingNecessario(k,n){if(k.startsWith('fruta:')||k.startsWith('roca:'))return +k.split(':')[1]*n;return n}
function podeCozinhar(id){const R=COZ[id];if(!sabeReceita(id)||!temEquip(R.eq)||cozNivel()<R.sk)return false;if(R.req&&!(G.bolsa[R.req]>0||G.lotes.some(l=>l.sp===R.req&&(l.fase==='pronta'||l.fase==='grande'))))return false;for(const k in R.ing)if(ingTem(k)<ingNecessario(k,R.ing[k]))return false;return true}
// comidas prontas viram itens da mochila (c_<id>)
for(const [id,R] of Object.entries(COZ)){if(R.en||R.atr)BOLSA['c_'+id]={n:R.n,pilha:5,c:0,venda:Math.round((R.en||8)*.6),t:`${R.t} +${R.en} de energia.`,en:R.en||1,atr:R.atr,coz:id}}
{const am0=abrirMochila;abrirMochila=function(){am0();const sh=document.getElementById('sheet');if(sh.hidden)return;const u0=SHEETFN.usar;SHEETFN.usar=ds=>{const B=BOLSA[ds.k];if(B&&B.atr&&G.bolsa[ds.k]>0){comerAtr(ds.k);return abrirMochila()}return u0(ds)}}}
function comerAtr(k){const B=BOLSA[k];if(!(G.bolsa[k]>0))return;G.bolsa[k]--;if(B.en)G.energia=Math.min(enMax(),G.energia+B.en);for(const a in (B.atr||{}))atrAdd(a,B.atr[a]);sfx('comer');juiceTexto(`+${B.en} energia`,'#6CC24A');toast(`${B.n}: ${Object.entries(B.atr||{}).map(([a,v])=>`${v>0?'+':''}${v} ${ATR[a].n.toLowerCase()}`).join(', ')}.`,3000);hud()}
function cozinhar(id){const R=COZ[id];if(!podeCozinhar(id))return toast('Faltam ingredientes, equipamento ou prática.');const min=R.eq==='nada'?5:R.eq==='forno'?50:R.sk>=3?35:20;
 let efs=[];if(id==='saladafrutas'||id==='sucofrutas'){const fr=chavesFruta().filter(k=>G.bolsa[k]>0);efs=[...new Set(fr.slice(0,2).map(k=>BOLSA[k].ef).filter(Boolean))]}
 if(id==='docefruta'){const k3=chavesFruta().find(k=>G.bolsa[k]>=3);if(!k3)return toast('Precisa de 3 frutas iguais.');if(!cansa(2))return;G.bolsa[k3]-=3;ingGasta('acucar',1);const ef=BOLSA[k3].ef;if(ef){G.buffs=G.buffs||{};G.buffs[ef]=G.dia;G.buffDoce={k:ef,ate:G.dia+1};juiceTexto(EFEITO[ef][0]+'!','#F2C230')}}
 else{if(!cansa(R.eq==='nada'?1:2))return;for(const k in R.ing)ingGasta(k,R.ing[k]);if(efs.length){G.buffs=G.buffs||{};efs.forEach(e=>{G.buffs[e]=G.dia;juiceTexto(EFEITO[e][0]+'!','#F2C230')})}}passaTempo(min);G.coz.xp+=R.sk*6+2;G.coz.feitas[id]=(G.coz.feitas[id]||0)+1;const nv0=cozNivel();
 const item='c_'+id;if(id==='aguaFresca'||id==='chimarrao'||!guardarItem(item)){comerAtr0(R);toast(`${R.n}: comeu na hora.`)}else{sfx('compra');toast(`${R.n} pronto e guardado na mochila.`)}
 if(G.coz.feitas[id]===1)ganhaXP(6);const nv1=cozNivel();if(nv1>nv0)setTimeout(()=>sheet('Cozinheiro melhor!',`<p>Sua habilidade de cozinhar subiu para o <b>nível ${nv1}</b>.</p><p class="sm">${Object.values(COZ).filter(r=>r.lvl===nv1).map(r=>r.n).join(', ')||'Novas receitas pedem esse nível.'}</p>`,[{t:'Boa!',cls:'y',f:()=>fecharSheet()}]),300);
 abrirCozinha()}
function comerAtr0(R){if(R.en)G.energia=Math.min(enMax(),G.energia+R.en);for(const a in (R.atr||{}))atrAdd(a,R.atr[a]);sfx('comer');hud()}
let cozTab='fazer';
abrirCozinha=function(){const nv=cozNivel(),ids=Object.keys(COZ);SHEETFN.coz=ds=>cozinhar(ds.id);SHEETFN.cozTab=ds=>{cozTab=ds.t;abrirCozinha()};SHEETFN.cafeGratis=()=>{if(G.cafe)return;G.cafe=1;G.energia=Math.min(enMax(),G.energia+12);atrAdd('sede',8);passaTempo(10);juiceTexto('+12 energia','#6CC24A');sfx('coleta');hud();abrirCozinha()};
 const linha=id=>{const R=COZ[id],ok=podeCozinhar(id),sabe=sabeReceita(id);return `<div class="card ${ok?'':'dim'}"><b>${bico('c_'+id)} ${R.n}</b><span class="sm">${sabe?R.t:'Receita desconhecida: aprenda com alguém da vila ou suba o nível de cozinha.'}</span><span class="sm">${Object.entries(R.ing).map(([k,n])=>`<span class="tag ${ingTem(k)>=ingNecessario(k,n)?'g':'r'}">${ingNome(k)}${n>1?' ×'+n:''}</span>`).join(' ')||'<span class="tag g">sem ingredientes</span>'} · ${COZ_EQ[R.eq]}${temEquip(R.eq)?'':' <span class="tag r">falta</span>'} · nível ${R.sk}${nv<R.sk?' <span class="tag r">falta</span>':''}</span><span class="sm dim">+${R.en} energia${Object.entries(R.atr||{}).map(([a,v])=>`, ${v>0?'+':''}${v} ${ATR[a].n.toLowerCase()}`).join('')}</span>${sabe?`<button class="y" data-fn="coz" data-id="${id}" ${ok?'':'disabled'}>Preparar</button>`:''}</div>`};
 const lista=cozTab==='fazer'?ids.filter(id=>sabeReceita(id)).sort((a,b)=>(podeCozinhar(b)?1:0)-(podeCozinhar(a)?1:0)):ids;
 sheet('Cozinha',`<p class="sm">Habilidade de cozinhar: <b>nível ${nv}</b> (${G.coz.xp} pontos${nv<5?`, próximo nível com ${COZ_NV[nv]}`:''}). Ingredientes vêm do <b>mercadinho da vila</b>, da agrofloresta, das galinhas e da coleta de frutas. Equipamentos: ${['cozinha','fogaogas','geladeira','liquidificador','fornobarro'].filter(tem).map(k=>ITEM[k].n).join(', ')||'só o fogão a lenha'}.</p>
 <div class="row"><button data-fn="cozTab" data-t="fazer" class="${cozTab==='fazer'?'y':''}">Preparar</button><button data-fn="cozTab" data-t="livro" class="${cozTab==='livro'?'y':''}">Livro de receitas (${ids.filter(sabeReceita).length}/${ids.length})</button><button data-fn="cafeGratis" ${G.cafe?'disabled':''}>${G.cafe?'Café da manhã tomado':'Cafezinho da casa (grátis, 1 por dia)'}</button></div>
 <div class="grid">${lista.map(linha).join('')}</div>`);paintIcons(document.getElementById('sheet'))};
// móveis novos da cozinha
LOJA.movel.push(['liquidificador','Liquidificador',260,2,'Vitaminas, sucos e açaí na tigela. Precisa da cozinha.'],['fornobarro','Forno de barro',420,3,'Forno a lenha de barro, como nas roças: pão de queijo, bolos, pão caseiro e frango assado. Precisa da cozinha.']);
for(const id of ['liquidificador','fornobarro']){const x=LOJA.movel.find(x=>x[0]===id);ITEM[id]={id,n:x[1],c:x[2],nv:x[3],t:x[4],cat:'movel'};PRECISA_COMODO[id]='comodo_cozinha'}
Object.assign(MOV,{liquidificador:{w:1,h:1},fornobarro:{w:2,h:1}});
SCN.casa.todos.push({k:'movel',m:'liquidificador',item:'liquidificador',x:14,y:2,w:1,h:1,act:1},{k:'movel',m:'fornobarro',item:'fornobarro',x:12,y:4,w:2,h:1,act:1});
{const dm0=drawMovelRaw;drawMovelRaw=function(c,m,X,Y){if(m==='liquidificador'){R(c,'#D8DDE0',X+5,Y+9,6,6);R(c,'#8AC8F0',X+4,Y+2,8,8);R(c,'#F2C230',X+5,Y+4,6,4);R(c,'#2A2A2A',X+5,Y+1,6,1);return}
 if(m==='fornobarro'){R(c,'#A86A3A',X+2,Y+2,28,14);blob(c,X+16,Y+6,15,8,'#B87A4A');R(c,'#2A1A0C',X+11,Y+8,10,6);R(c,'#F2A030',X+13,Y+10,6,3);R(c,'#7A4A22',X+14,Y-4,4,6);return}return dm0(c,m,X,Y)}}
{const am0=acaoMovel;acaoMovel=function(o){if(o.m==='liquidificador'||o.m==='fornobarro')return abrirCozinha();return am0(o)}}
// receitas ensinadas pelas pessoas da vila (quando a primeira quest delas é concluída) e por quests
const COZ_ENSINA={zefa:'moqueca',benedita:'caldofeijao',ze:'pacocacarne',lucia:'bolofuba',maria:'pedemoleque',lauro:'tropeiro',marlene:'galinhada',artesa:'tacaca',iaka:'acaitigela',paje:'chamel',chico:'carnesol',kawa:'baiao',luan:'vitamina'};
{const d0=dialogoNPC;dialogoNPC=function(n){const r=d0(n);const rec=COZ_ENSINA[n];if(rec&&!sabeReceita(rec)){const qs=Object.keys(QUESTS2).filter(id=>QUESTS2[id].npc===n);if(qs.length&&qs.some(id=>qEstado(id)==='feita')){setTimeout(()=>{aprenderReceita(rec)},600)}}return r}}
if(typeof QUESTS2!=='undefined'){if(QUESTS2.benedita_raizes)QUESTS2.benedita_raizes.rec.receita='pirao';if(QUESTS2.marlene_doacao)QUESTS2.marlene_doacao.rec.receita='escondidinho';if(QUESTS2.iaka_bichos)QUESTS2.iaka_bichos.rec.receita='vatapa';if(QUESTS2.maria_flores)QUESTS2.maria_flores.rec.receita='doceleite';if(QUESTS2.ze_jatoba)QUESTS2.ze_jatoba.rec.receita='acarajesimples'}
// a cozinheira do mercadinho também vende folhetos de receita
{const m0=abrirMercadinho;abrirMercadinho=function(){m0();const sh=document.getElementById('sheet');if(sh.hidden)return;const falta=['angu','canjica','pamonha','curau','arrozdoce','paocaseiro'].filter(id=>!sabeReceita(id));if(!falta.length)return;
 SHEETFN.folheto=ds=>{if(G.din<15)return;gastar(15);aprenderReceita(ds.id);abrirMercadinho()};
 sh.querySelector('.bb').insertAdjacentHTML('beforeend',`<h3>Folhetos de receita da Dona Cida (R$ 15)</h3><div class="row">${falta.map(id=>`<button data-fn="folheto" data-id="${id}" ${G.din<15?'disabled':''}>${COZ[id].n}</button>`).join('')}</div>`)}}
// estante: livro de receitas
{const e0=abrirEstante;abrirEstante=function(){e0();const sh=document.getElementById('sheet');if(sh.hidden)return;SHEETFN.receitas=()=>{cozTab='livro';fecharSheet();abrirCozinha()};sh.querySelector('.row').insertAdjacentHTML('beforeend','<button data-fn="receitas">Livro de receitas</button>')}}
// ícones
Object.assign(BOLSA_ICO,{cafepo:c=>{R(c,'#5A3414',3,3,8,9);R(c,'#F4EFE0',4,5,6,3)},pao:c=>{blob(c,7,8,6,4,'#E8B870');R(c,'#C88A40',4,6,6,1)},queijo:c=>{R(c,'#F2E070',3,5,8,6);R(c,'#F8F0A0',4,6,6,1)},leite:c=>{R(c,'#F4F4F4',4,3,6,9);R(c,'#3A78C8',4,3,6,2)},arroz:c=>{R(c,'#E8E0C0',3,3,8,9);R(c,'#F8F8F8',5,5,4,5)},feijao:c=>{R(c,'#E8E0C0',3,3,8,9);R(c,'#8A3A2A',5,5,4,5)},farinha:c=>{R(c,'#E8D8B0',3,4,8,8);R(c,'#C8B080',4,3,6,2)},fuba:c=>{R(c,'#F2C230',3,4,8,8);R(c,'#E8A020',4,3,6,2)},acucar:c=>{R(c,'#F8F8F8',3,4,8,8);R(c,'#3A78C8',4,3,6,2)},manteiga:c=>{R(c,'#F2D040',3,6,8,5);R(c,'#E8C020',3,5,8,1)},carneseca:c=>{R(c,'#8A3A2A',3,5,8,5);R(c,'#F4F4F4',4,6,2,1)},frango:c=>{blob(c,7,8,5,4,'#E8B080');R(c,'#C88A40',5,4,2,3)},peixecru:c=>{blob(c,7,7,6,3,'#8AA8C0');R(c,'#5A7890',10,6,2,3)},polvilho:c=>{R(c,'#F8F8F8',3,4,8,8);R(c,'#8A6A3A',4,3,6,2)},coco:c=>{blob(c,7,7,5,5,'#6A4A2A');R(c,'#F8F8F8',6,6,2,2)},goma:c=>{R(c,'#F4F4F4',3,4,8,8);R(c,'#D8D8D8',4,5,6,6)},amendoim:c=>{blob(c,5,7,2,3,'#C8A060');blob(c,9,7,2,3,'#C8A060')},leitecond:c=>{R(c,'#3A78C8',4,3,6,9);R(c,'#F4F4F4',5,5,4,4)},tomate:c=>{blob(c,7,8,5,4,'#E8402A');R(c,'#4E9A3C',6,3,2,2)},cebola:c=>{blob(c,7,8,4,4,'#D8B080');R(c,'#4E9A3C',6,3,2,2)},linguica:c=>{R(c,'#8A3A2A',2,6,10,3);R(c,'#A84A3A',2,6,10,1)},goiabada:c=>{R(c,'#C8302A',3,5,8,6);R(c,'#E8402A',3,5,8,1)},trigo:c=>{R(c,'#F8F0D0',3,4,8,8);R(c,'#C8A060',4,3,6,2)},dende:c=>{R(c,'#E8842A',4,4,6,8);R(c,'#F2C230',5,5,4,2)},camarao:c=>{blob(c,7,7,5,3,'#E8842A');R(c,'#F2A030',9,6,2,2)},milhoverde:c=>{R(c,'#F2C230',5,2,4,10);R(c,'#4E9A3C',4,8,2,4);R(c,'#4E9A3C',9,8,2,4)},mandiocafresca:c=>{R(c,'#C8B080',4,2,6,10);R(c,'#8A6A3A',4,2,6,1)},bananap:c=>{R(c,'#F2D040',3,6,8,3);R(c,'#E8C020',4,4,6,2);R(c,'#8A6A3A',10,6,1,2)}});
{const pb0=pintaBolsa;pintaBolsa=function(cn){const k=cn.dataset.bi;if(k.startsWith('c_')){const c=cn.getContext('2d');const R2=COZ[k.slice(2)];R(c,'#F4F4F4',2,5,10,7);R(c,'#D8D8D8',2,5,10,1);R(c,R2&&R2.atr&&R2.atr.sede>=15?'#8AC8F0':R2&&R2.atr&&R2.atr.alegria>=8&&!R2.atr.fome?'#E8842A':'#C88A40',4,7,6,3);return}return pb0(cn)}}

/* ===== descartar qualquer lote ===== */
function descartarLote(l){if(!l)return;remover(l);sfx('pop');log(`Lote ${l.code||''} de ${SP[l.sp].nome} descartado (${fmt(l.qtd)}).`);toast('Lote descartado.');}
SHEETFN.descLote=ds=>{const l=lote(+ds.id);if(!l)return;sheet('Descartar lote?',`<p>${infoLote(l)}</p><p class="sm dim">Isso joga fora o lote inteiro. Não tem volta.</p>`,[{t:'Descartar',cls:'r',f:()=>{descartarLote(l);fecharSheet()}},{t:'Cancelar',f:()=>fecharSheet()}])};
// botão "Descartar" em qualquer painel que mostre um lote (bancadas, canteiros, galpão, expedição)
{const s0=sheet;sheet=function(title,body,btns){s0(title,body,btns);const sh=document.getElementById('sheet');if(sh.hidden||/Descartar lote\?/.test(title))return;
 sh.querySelectorAll('.row').forEach(row=>{const b=row.querySelector('button[data-id]'),prev=row.previousElementSibling;if(!b||!prev||!prev.classList||!prev.classList.contains('card')||!prev.querySelector('.ci')||row.querySelector('[data-fn=descLote]'))return;const l=lote(+b.dataset.id);if(!l||b.dataset.fn==='desc')return;row.insertAdjacentHTML('beforeend',`<button class="r" data-fn="descLote" data-id="${l.id}" title="Jogar fora este lote">🗑</button>`)})}}

/* ===== visão geral do viveiro (1ª pessoa) ===== */
function resumoViveiro(){const mudas=G.lotes.filter(l=>['pronta','grande','arvore'].includes(l.fase)).reduce((a,l)=>a+l.qtd,0),cresc=G.lotes.filter(l=>['germinando','plantulas','crescendo','formada','rustificando','grandecresc','arvcresc'].includes(l.fase)).reduce((a,l)=>a+l.qtd,0),sem=G.lotes.filter(l=>l.fase==='sementes'||l.fase==='frutos').reduce((a,l)=>a+l.qtd,0);
 const esp=new Set(G.lotes.map(l=>l.sp)).size,caixa=(G.caixaV||[]).reduce((a,c)=>a+(c.qtd||c.n||0),0);const ocup=Object.values(G.slots).flat().filter(s=>s.on),usados=ocup.filter(s=>s.lote!=null).length;
 return {mudas,cresc,sem,esp,caixa,slots:ocup.length,usados,secos:ocup.filter(s=>s.lote!=null&&s.agua<30).length,formigas:ocup.filter(s=>s.formiga).length,prads:(G.prads||[]).filter(p=>p.fase==='acomp').length,pedidos:(G.pedidos||[]).length,func:Object.keys(G.equipe||{}).filter(k=>G.equipe[k]).length}}
function abrirVisaoGeral(){const r=resumoViveiro();const rng=mulberry(7);const mudasL=G.lotes.filter(l=>['crescendo','formada','rustificando','pronta'].includes(l.fase));
 const fp=abrirFP('Visão geral do viveiro',(c,t)=>{const hora=G.hora/60,noite=hora<6||hora>=18.5,fim=hora>=16.5&&hora<18.5;
  const g=c.createLinearGradient(0,0,0,120);g.addColorStop(0,noite?'#10223C':fim?'#E89A4A':'#78C0F0');g.addColorStop(1,noite?'#2A3A58':fim?'#F2C890':'#C8E8F8');c.fillStyle=g;c.fillRect(0,0,320,120);
  if(!noite){blob(c,270,28,14,14,'#FFF4B0');blob(c,60+Math.sin(t*.1)*10,30,22,7,'rgba(255,255,255,.85)');blob(c,150,22,16,6,'rgba(255,255,255,.8)')}else for(let i=0;i<30;i++)R(c,'#FFFFFF',(i*53)%320,(i*29)%90,1,1);
  // morro e mata ao fundo
  for(let x=0;x<320;x+=4){const h=70+Math.round(Math.sin(x*.03)*10+Math.sin(x*.11)*4);R(c,noite?'#1E3A2A':'#3E7A3A',x,120-h+40,4,h)}
  for(let i=0;i<40;i++){const x=i*8+(i%3)*2,y=92+(i%4)*2;blob(c,x,y,6,5,noite?'#1E4A2A':['#2E7A2A','#3E8A3A','#4E9A44'][i%3])}
  R(c,noite?'#4A6A3A':'#7AB65A',0,118,320,82);
  // casa de sombra (galpão de bancadas) em perspectiva
  const sx=40,sy=70;R(c,'#5A3414',sx,sy,2,80);R(c,'#5A3414',sx+118,sy,2,80);R(c,'#5A3414',sx+60,sy-6,2,86);R(c,'rgba(20,40,20,.55)',sx,sy,120,20);for(let i=0;i<120;i+=3)R(c,'rgba(0,0,0,.25)',sx+i,sy,1,20);
  // bancadas com mudas
  let k=0;for(let row=0;row<3;row++){const y=sy+32+row*14,x0=sx+6+row*2,w=108-row*4;R(c,'#8A6A3A',x0,y+5,w,3);R(c,'#5A3414',x0,y+8,1,8);R(c,'#5A3414',x0+w-1,y+8,1,8);
   const n=Math.min(Math.floor(w/5),Math.round(r.usados*3/Math.max(1,r.slots)*22)+2);for(let i=0;i<n;i++){const l=mudasL[k%Math.max(1,mudasL.length)];k++;const f=l?(FOLHA[l.sp]||['','#4E9A3C'])[1]:'#4E9A3C';R(c,'#2A2A2A',x0+3+i*5,y+2,2,4);R(c,f,x0+2+i*5,y-2+Math.sin(t*2+i)*.5,4,4)}}
  // galpão de sementes à direita
  const gx=190,gy=78;R(c,'#C8A878',gx,gy+14,90,50);R(c,'#8A3A2A',gx-6,gy,102,16);R(c,'#5A3414',gx+36,gy+34,18,30);R(c,'#F4EFE0',gx+8,gy+24,14,12);R(c,'#8AC8F0',gx+10,gy+26,10,8);R(c,'#F4EFE0',gx+66,gy+24,14,12);R(c,'#8AC8F0',gx+68,gy+26,10,8);
  c.font='8px Silkscreen, monospace';c.fillStyle='#F4EFE0';c.textAlign='center';c.fillText(G.viveiro?G.viveiro.slice(0,15):'VIVEIRO',gx+45,gy+11);
  // caixa de vendas e sacos
  R(c,'#8A5A2A',150,150,24,14);R(c,'#A87A3A',150,150,24,3);for(let i=0;i<Math.min(6,Math.ceil(r.caixa/20));i++)blob(c,120+i*7,165,3,4,'#2A2A2A');
  // jogador de costas
  if(typeof drawChar==='function')drawChar(c,160,195,'up',Math.floor(t*2)%2?0:2,G.look,false);
  // placa com números
  R(c,'#5A3414',8,128,2,30);R(c,'#F4EFE0',4,122,70,20);R(c,'#8A6A3A',4,122,70,1);c.fillStyle='#2A1A0C';c.textAlign='left';c.font='7px Silkscreen, monospace';c.fillText(`${fmt(r.mudas)} mudas`,8,131);c.fillText(`${r.esp} especies`,8,139)},
  [['stats','Estatísticas'],['gestao','Gestão'],['fechar2','Voltar']]);
 const info=document.getElementById('fpinfo');info.innerHTML=`<div class="grid"><div class="card"><span class="sm dim">Dinheiro</span><b class="px">${brl(G.din)}</b></div><div class="card"><span class="sm dim">Mudas prontas</span><b class="px">${fmt(r.mudas)}</b><span class="sm">${fmt(r.cresc)} crescendo · ${fmt(r.caixa)} na caixa</span></div><div class="card"><span class="sm dim">Espécies no viveiro</span><b class="px">${r.esp}</b><span class="sm">${fmt(r.sem)} sementes/frutos no galpão</span></div><div class="card"><span class="sm dim">Espaços</span><b class="px">${r.usados}/${r.slots}</b><span class="sm">${r.secos?`<span class="tag r">${r.secos} com sede</span>`:''} ${r.formigas?`<span class="tag r">${r.formigas} com formiga</span>`:''}</span></div><div class="card"><span class="sm dim">Equipe · projetos · pedidos</span><b class="px">${r.func} · ${r.prads} · ${r.pedidos}</b></div><div class="card"><span class="sm dim">Reputação · nível</span><b class="px">${G.rep} · ${G.nivel}</b><span class="sm">${typeof repNome==='function'?repNome():''}</span></div></div>`;
 FP.acao=k=>{if(k==='stats'){fecharFP();gTab='estat';abrirGestao()}else if(k==='gestao'){fecharFP();abrirGestao()}else fecharFP()}}
// botão no HUD
{const b=document.getElementById('bGest');if(b){const v=document.createElement('button');v.id='bVisao';v.className='hb';v.textContent='Visão';v.title='Visão geral do viveiro';v.onclick=()=>{if(G&&!G.fim&&document.getElementById('sheet').hidden&&!document.getElementById('fp'))abrirVisaoGeral()};b.insertAdjacentElement('beforebegin',v)}}
addEventListener('keydown',e=>{if(!G||G.fim||!document.getElementById('sheet').hidden||!document.getElementById('mg').hidden||document.getElementById('fp'))return;if(e.key==='v'||e.key==='V')abrirVisaoGeral()});
GT.visao=()=>{const r=resumoViveiro();return `<p class="sm">Resumo rápido. O botão <b>Visão</b> (tecla V) mostra o viveiro em primeira pessoa.</p><table class="est"><tbody><tr><td>Mudas prontas</td><td><b>${fmt(r.mudas)}</b></td></tr><tr><td>Crescendo</td><td><b>${fmt(r.cresc)}</b></td></tr><tr><td>Na caixa de vendas</td><td><b>${fmt(r.caixa)}</b></td></tr><tr><td>Espécies</td><td><b>${r.esp}</b></td></tr><tr><td>Sementes e frutos</td><td><b>${fmt(r.sem)}</b></td></tr><tr><td>Espaços usados</td><td><b>${r.usados}/${r.slots}</b></td></tr></tbody></table>`};
