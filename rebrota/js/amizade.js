"use strict";
/* ---------- amizade com os vizinhos (1.13.0) ----------
   O que mais faltava perto dos jogos de fazendinha que prendem: gente que lembra de você. Cada morador com nome tem até 5 corações.
   Conversar (uma vez por dia), presentear (um por dia, três por mês do jogo), cumprir pedidos e ir às festas aproximam.
   2 corações: uma cena. 3: uma carta com um agrado. 5: outra cena e um "dom", uma ajuda pequena e permanente.
   É amizade, nunca namoro. O fio que liga as histórias é a Dona Aurora, a avó que deixou o viveiro para você.
   Estado: G.amz={id:{p:pontos,c:dia da última conversa,g:dia do último presente,gm:[mês,quantos],ev:{2:dia,3:dia,5:dia},sabe:{item:1|2}}}
   Falas e cenas são texto original deste jogo. Aniversário: [mês 0-11, dia 1-6]. */
const AMZ_PT=100,AMZ_MAX=500;
const AMIGO={
 cida:{aniv:[7,3],ama:['c_bolofuba','cafe','c_cafecoado'],amo:'Bolo de fubá é o cheiro da casa da sua avó. Senta que eu passo o café!',amo2:'Você lembrou! Agora vai ter que provar comigo.',
  chuva:'Recolhe a roupa, {nome}! A sua eu já recolhi.',
  f0:['Sua avó Aurora abria este viveiro às cinco da manhã, cantando. Eu acordava com raiva e dormia com saudade.','Se precisar de qualquer coisa, grita. Eu escuto até o que não é da minha conta.','Meu neto plantou um ipê na escola e agora mede todo dia, de régua.'],
  f2:['Comeu hoje? Mas comeu direito ou beliscou?','Fiz bolo e saiu torto. Bolo torto é mais gostoso, pode reparar.','A Aurora também esquecia do almoço quando alguma coisa germinava. Está no sangue.'],
  f4:['Ontem vi a luz do viveiro acesa e dormi tranquila. Fazia anos.','Você já me chama de vizinha ou ainda sou "a senhora"?','Deixei uma cadeira a mais na varanda. É sua, não discute.'],
  c2:[{t:'Espera, tenho uma coisa pra te mostrar. Achei limpando a gaveta.'},{t:'Olha a foto: 1987. Eu, a Aurora e o primeiro canteiro. Não tinha nem cerca.',e:'feliz'},{t:'E aquela árvore ali atrás, qual é?',quem:'eu',e:'pensa'},{t:'O ipê da curva, menos de um metro! Sua avó dizia que ia dar sombra pra quem ela nem ia conhecer.'},{t:'Acho que ela falava de você.',e:'feliz'}],r2:{xp:30,item:['c_bolofuba',1]},
  carta:['{nome}, fiz pão de queijo e a mão errou a conta. Leva antes que eu coma tudo. Cida','paoqueijo',4],
  c5:[{t:'Senta. Hoje quem trouxe presente fui eu.'},{t:'É o caderno da Aurora. Ela me pediu pra só entregar quando o viveiro tivesse gente de verdade cuidando.',e:'pensa'},{t:'Por que a senhora não me deu antes?',quem:'eu',e:'surpresa'},{t:'Porque antes você estava trabalhando. Agora você está morando.',e:'feliz'},{t:'Na última página ela escreveu: "Semente não tem pressa. Tem hora." Vai, lê com calma.'},{t:'E de três em três dias vou deixar pão de queijo na sua porta. Isso não está no caderno, é invenção minha.',e:'feliz'}],dom:['Porta com pão de queijo','A cada 3 dias, dois pães de queijo aparecem na mochila.']},
 tiao:{aniv:[10,2],ama:['c_pedemoleque','rapadura','c_cafecoado'],amo:'Isto aqui merecia a primeira página!',
  chuva:'O jornal disse "sol com nuvens". Vou escrever uma carta educada para eles.',
  f0:['Fui carteiro 34 anos. Hoje só entrego opinião.','Diz aqui que vai chover no fim de semana. Diz isso toda semana.','No meu tempo a mata chegava até a praça. Sua avó tinha foto.'],
  f2:['Página 4: "choveu ontem". Obrigado pela informação, página 4.','Leio o horóscopo só para discordar.','O bem-te-vi do poste fez ninho novo. Isso sim é manchete.'],
  f4:['Mandei uma carta ao jornal falando do viveiro. Se publicarem, eu emolduro.','Eu conhecia cada cachorro desta vila pelo nome. E pela mordida.','Com você por aqui, parei de dizer "no meu tempo". Este também é meu tempo.'],
  c2:[{t:'Sabe quantas cartas a sua avó mandou? Eu contei: seiscentas e doze.'},{t:'Para quem?',quem:'eu',e:'surpresa'},{t:'Gente do Brasil inteiro. Ela mandava semente de aroeira num envelope e recebia semente de baru no outro.'},{t:'Eu carregava uma floresta na bolsa e achava que era papel.',e:'feliz'},{t:'Chegou uma carta atrasada para ela. Vinte anos de atraso. Acho que agora é sua.',e:'pensa'}],r2:{xp:30,sem:['baru',30]},
  carta:['{nome}, recortei uma notícia sobre viveiros e enrolei um pé de moleque dentro. A notícia é ruim, o doce é bom. Tião','c_pedemoleque',3],
  c5:[{t:'Saiu! Página 1! Olha a manchete!',e:'surpresa'},{t:'"Viveiro de Dona Aurora volta a verdejar e devolve sombra à vila."',e:'feliz'},{t:'O senhor que escreveu?',quem:'eu',e:'pensa'},{t:'Escrevi. Trinta e quatro anos entregando notícia dos outros. Essa foi a primeira minha.',e:'feliz'},{t:'Agora todo mundo quer dar serviço para você. E vão pagar melhor, que eu pus isso na matéria.'}],dom:['Primeira página','O prêmio da tarefa do dia fica 30% maior.']},
 ze:{aniv:[10,4],ama:['c_canjica','f_jatoba','c_cafecoado'],amo:'Olha só... desse jeito eu choro na frente da meninada.',
  chuva:'Chuva boa é a que chega devagar e fica. Essa aí está conversando com a terra.',
  f2:['Sabe como se conhece madeira? Bate e escuta. A árvore responde.','Minha neta quer tocar o tambor grande. Falei: primeiro aprende a ouvir.','Passei na sua cerca cedinho. As mudas estão levantando bonito.'],
  f4:['Tem gente que chega e tem gente que fica. Você ficou, {nome}.','Guardei uma tábua de cedro para você. Ainda não sei para quê, mas é sua.','Quando eu não subir mais o morro, já sei quem vai mostrar as árvores para a meninada.'],
  c2:[{t:'Chega mais, {nome}. Põe a mão aqui e sente.'},{t:'Este tambor foi do meu bisavô. O couro é novo, mas a madeira passou dos cem anos.'},{t:'É uma árvore só?',quem:'eu',e:'pensa'},{t:'Um tronco cavado por dentro. Árvore que caiu sozinha, de velha. Aqui ninguém derruba para fazer tambor.'},{t:'No coco, um puxa o verso e a roda responde. Planta é igual: você pergunta com água, ela responde com folha.',e:'feliz'}],r2:{xp:30,sem:['jatoba',20]},
  carta:['{nome}, a panela grande estava no fogo e fiz canjica para um batalhão. Esta parte é sua. O pote volta quando der. Zé','c_canjica',2],
  c5:[{t:'Hoje não é conversa de madeira. É recado da comunidade.'},{t:'O terreiro ganhou sombra outra vez. Metade das árvores saiu do seu viveiro.',e:'feliz'},{t:'Eu só cuidei das mudas, Mestre.',quem:'eu'},{t:'"Só." Escuta essa, gente! Só!',e:'feliz'},{t:'Então vou te passar uma coisa que era do meu avô: trabalhar no compasso. Quem acha o ritmo da enxada não briga com ela.'},{t:'Bate o pé. De novo. Isso. Agora leva para o canteiro.',e:'feliz'}],dom:['No compasso','Fica mais fácil acertar o ponto ao semear, repicar, coletar e dançar.']},
 benedita:{aniv:[6,2],ama:['mel','f_pitanga','c_bolomilho'],amo:'Deus te pague em dobro. Isso eu vou guardar para depois da reza.',
  chuva:'Deixa molhar. Depois da chuva a cidreira fica mais cheirosa.',
  f2:['Dormiu pouco. Cara de sono eu conheço de longe.','O guaco floriu. O quintal inteiro cheira a mel.','Folha de remédio se colhe de manhã, quando o orvalho seca.'],
  f4:['Quando rezo pelos meus, seu nome já entra na conta.','Aprendi as folhas com minha mãe, que aprendeu com a dela. Agora você também sabe um pouco.','Você escuta os mais velhos. Isso é raro e faz bem para os dois lados.'],
  c2:[{t:'Segura esta folha. Amassa e cheira. O que vem?'},{t:'Parece limão... é erva-cidreira?',quem:'eu',e:'pensa'},{t:'Isso! Folha se conhece com o nariz primeiro e com o olho depois.',e:'feliz'},{t:'E guarda o resto da lição: chá acalma, reza conforta, mas doença séria é no posto de saúde. Eu mesma pego pelo braço e levo.'}],r2:{xp:30,item:['garrafada',1]},
  carta:['{nome}, deixei chá na sua porta. Cidreira com capim-santo. Toma no fim da tarde e vai dormir cedo. Benedita','garrafada',2],
  c5:[{t:'Sessenta anos de folha e eu nunca tinha escrito nada.'},{t:'A Lúcia me deu este caderno e a turma desenhou. Olha a primeira página.',e:'feliz'},{t:'É... uma muda do viveiro?',quem:'eu',e:'surpresa'},{t:'A aroeira que você me mostrou. Agora, quando eu for, as folhas ficam.',e:'feliz'},{t:'Vou deixar sempre um chá na sua janela. Quem cuida dos outros precisa acordar bem.'}],dom:['Chá na janela','Você acorda com 8 de energia a mais.']},
 lucia:{aniv:[9,4],ama:['c_brigadeiro','c_paodequeijo','c_saladafrutas'],amo:'Vou esconder da turma, senão não sobra! Obrigada!',
  chuva:'Em dia de chuva a turma mede a água no pote da janela. Ciência de graça!',
  f2:['Hoje perguntaram se árvore sente saudade. Eu disse que ia pesquisar.','Tenho 23 alunos e 23 jeitos de plantar feijão no algodão.','Ninguém mais na minha sala confunde semente com fruto. Vitória!'],
  f4:['Quase fui embora daqui no primeiro mês. Que bom que fiquei.','As crianças brincam de viveiro no recreio. Adivinha quem elas imitam?','O pomar da escola já tem fila para regar.'],
  c2:[{t:'Me salva, {nome}! Por que a semente de guapuruvu não nasce se a gente só enterra?',e:'surpresa'},{t:'A casca é dura e a água não entra. Tem que lixar do lado oposto ao embrião.',quem:'eu'},{t:'Viu? Isso não está no livro deles. Está com você.',e:'feliz'},{t:'Vou levar lixa para a aula. Vinte e três crianças lixando semente... torce por mim.',e:'pensa'}],r2:{xp:50},
  carta:['A turma fez um cartão para {nome}: "Obrigado pela aula da lixa. Nasceram 17!" E vai brigadeiro junto. Prof. Lúcia','c_brigadeiro',3],
  c5:[{t:'Você lembra da Duda? A que não falava com ninguém?'},{t:'A do caderno de capim?',quem:'eu',e:'pensa'},{t:'Hoje ela subiu num banquinho e explicou para a escola inteira como se quebra dormência. Sem papel!',e:'feliz'},{t:'Eu ensino há onze anos. Foi o dia mais bonito.',e:'feliz'},{t:'Então a turma decidiu: você vira tema fixo do caderno de ciências. Se prepare, que ensinar faz a gente aprender em dobro.'}],dom:['Quem ensina aprende','Você ganha 10% mais XP.']},
 lauro:{aniv:[4,5],ama:['c_docefruta','cafe','c_arrozdoce'],amo:'A Nair fazia igualzinho. Senta aqui um minuto comigo.',
  chuva:'Madeira incha com a chuva. Joelho também.',
  f2:['Fiz 212 portas nesta vila. A da sua casa é a de número 9.','A Nair dizia que eu falava mais com a plaina do que com ela. Tinha razão.','Cheiro de cedro me leva para 1970 em um segundo.'],
  f4:['Abri a oficina hoje de manhã. Era só para varrer. Fiz um passarinho.','O banco ficou pequeno, mas eu chego para lá. Senta.','Eu achava que já tinha feito tudo. Aí você me deu muda para cuidar.'],
  c2:[{t:'Está vendo este serrote? Com ele cortei a peroba do salão. Trezentos anos de árvore, uma tarde de serviço.',e:'triste'},{t:'Naquele tempo ninguém perguntava quem ia plantar a próxima.'},{t:'Mas o senhor está plantando agora.',quem:'eu'},{t:'Estou. Uma por uma, devagar. A conta é comprida, mas eu comecei a pagar.'},{t:'Toma estas. Juntei do cedro da pracinha.',e:'feliz'}],r2:{xp:30,sem:['cedro',40]},
  carta:['{nome}, é a receita de arroz-doce da Nair. Errei três vezes antes de acertar. Me diz se ficou igual. Lauro','c_arrozdoce',2],
  c5:[{t:'Entra, entra! Cuidado com a serragem.',e:'feliz'},{t:'A oficina está cheia de gente!',quem:'eu',e:'surpresa'},{t:'Dois meninos e uma menina, toda quarta. Regra número um da oficina: antes de cortar, planta.',e:'feliz'},{t:'E isto é seu. Uma caixa de cedro caído, com repartição para fruto, semente e merenda. Encaixe sem um prego.'},{t:'A Nair ia gostar de você.',e:'feliz'}],dom:['Caixa de cedro','Dois espaços a mais na mochila.']},
 kawa:{aniv:[8,2],ama:['f_jucara','c_acaitigela','c_tapioca'],amo:'Aí sim! Vou dividir com a minha tia, senão ela sente o cheiro e vem atrás.',
  chuva:'Chuva hoje, semente caída amanhã. O cesto já está pronto.',
  f2:['Marquei uma copaíba nova no mapa. Só conto para quem coleta direito.','Minha tia pesa cada saquinho e anota quem coletou. Semente tem nome e tem lugar.','Semente de ipê voa. Se você chega tarde, ela já foi embora.'],
  f4:['Falei de você na reunião da rede. Querem conhecer o viveiro.','Tem trilha que eu só faço com quem pisa leve. Você pisa leve.','Antes eu queria ir para a cidade. Agora quero que a cidade venha buscar semente aqui.'],
  c2:[{t:'Olha o caderno da rede. Cada linha é uma árvore-mãe.'},{t:'Desta aqui a gente coleta faz doze anos. E nunca leva tudo: o resto é dos bichos e do chão.'},{t:'E como vocês sabem a hora de parar?',quem:'eu',e:'pensa'},{t:'É combinado. Quem tira tudo colhe uma vez. Quem deixa, colhe a vida inteira.',e:'feliz'}],r2:{xp:30,sem:['ipe',40]},
  carta:['{nome}, sobrou angico da coleta de sábado. Árvore boa, doze matrizes diferentes. Faz nascer bonito. Kawã','sem:angico',60],
  c5:[{t:'{nome}! Votaram! Foi todo mundo, até a tia Rute, que nunca vota em nada!',e:'surpresa'},{t:'Votaram no quê?',quem:'eu',e:'surpresa'},{t:'Em você. Agora o viveiro é ponto da rede de sementes. Tem página no caderno e tudo.',e:'feliz'},{t:'Quem é da rede avisa quando a árvore está no ponto. Você nunca mais coleta no escuro.',e:'feliz'}],dom:['Página no caderno','8% mais sementes em toda coleta.']},
 maria:{aniv:[8,5],ama:['m_heliconia','m_acucena','m_begonia'],amo:'Flor! As meninas vão fazer festa. E eu também.',
  chuva:'Abelha não sai na chuva. Hoje é dia de encostar o ouvido e escutar a caixa.',
  f2:['A jataí faz uma portinha de cera, feito um canudinho. Ela mesma constrói.','Cada mel tem o gosto da flor da semana.','Meu avô chamava as abelhas de "as meninas". Eu também chamo.'],
  f4:['Dividi um enxame hoje. Chorei um pouquinho, de alegria.','As meninas já conhecem seu cheiro. Nem vêm mais conferir.','Se um dia eu viajar, é com você que deixo as caixas.'],
  c2:[{t:'Vem devagar e encosta o ouvido aqui.'},{t:'Parece um motorzinho, bem longe.',quem:'eu',e:'surpresa'},{t:'São milhares de asas trabalhando.',e:'feliz'},{t:'Um ano, passaram veneno na lavoura do lado. No dia seguinte a caixa estava muda. Foi o silêncio mais alto que já ouvi.',e:'triste'},{t:'Por isso eu planto flor. Caixa barulhenta é mata viva.',e:'feliz'}],r2:{xp:30,item:['mel',2]},
  carta:['{nome}, primeiro mel da florada nova. Provei e lembrei de você: doce, com um pouquinho de terra. Maria','mel',3],
  c5:[{t:'Adivinha quem ganhou a feira regional de mel?',e:'feliz'},{t:'Você!',quem:'eu',e:'feliz'},{t:'Nós! Eu contei para os jurados de onde vem a florada: das suas mudas. Um deles foi até ver.',e:'feliz'},{t:'O rótulo novo tem o nome do seu viveiro bem embaixo do meu.'},{t:'Então metade de cada safra é sua. E não adianta recusar: as meninas já assinaram.',e:'feliz'}],dom:['Sócia das abelhas','Dois potes de mel de jataí todo mês.']},
 marlene:{aniv:[2,3],ama:['c_paodequeijo','c_cafecoado','c_cocada'],amo:'Hoje foi dia de quatro reuniões. Você salvou a quinta.',
  chuva:'Chuva assim me faz ligar três vezes para a Defesa Civil. Quando a encosta tiver mata, eu durmo.',
  f2:['Assinei 41 papéis hoje. O seu foi o único que cheirava a terra.','Prefeita boa anda a pé. Só assim a gente vê o buraco.','Me pediram mais vaga de carro. Ofereci sombra. Estamos negociando.'],
  f4:['Tem dia que o cargo pesa. Aí eu venho ver as mudas e passa.','Minha filha perguntou se você trabalha na prefeitura. Eu disse: quem dera.','Obrigada por me falar a verdade. Nem todo mundo fala assim com prefeita.'],
  c2:[{t:'Quando eu era criança, a gente nadava no ribeirão. Meu pai pescava lambari bem ali.'},{t:'Depois cortaram a mata da beira, um pedaço por ano. Ninguém viu acontecer.',e:'triste'},{t:'Dá para trazer de volta. Começa pela margem.',quem:'eu'},{t:'Então me diz quanto custa e quanto demora. De verdade, sem enfeite. De enfeite eu estou cheia.',e:'pensa'},{t:'...Anotei tudo. É mais barato do que eu gastei com caminhão-pipa.',e:'surpresa'}],r2:{xp:30,rep:2},
  carta:['A Prefeitura Municipal convida {nome} para um café sem pauta. Enquanto isso, segue um pouco do pão de queijo. Marlene','c_paodequeijo',4],
  c5:[{t:'Aprovado! Nove votos a zero!',e:'surpresa'},{t:'O que foi aprovado?',quem:'eu',e:'pensa'},{t:'A lei "Uma Vida, Uma Árvore". Para cada criança que nascer na cidade, o município planta uma muda nativa.',e:'feliz'},{t:'A primeira foi a neta da Cida. Uma aroeira do seu viveiro, com o nome dela na plaquinha.',e:'feliz'},{t:'Vou precisar de muda todo mês. Pode separar, que a prefeitura busca.'}],dom:['Uma vida, uma árvore','A caixa de vendas aceita 10 mudas a mais por noite.']},
 zefa:{aniv:[1,2],ama:['c_pirao','c_cocada','c_moqueca'],amo:'Eita, que cheiro de casa! Isso foi feito com calma, dá para ver.',
  chuva:'Mar com chuva fica liso. Meu pai dizia que é o céu passando ferro.',
  f2:['Lua cheia puxa maré e puxa conversa.','A salsa-da-praia segura a duna sem fazer força. Só abraça.','Trouxe peixe. A espinha é de graça.'],
  f4:['Quando você for à praia, minha porta é a azul.','Meu neto fez o primeiro nó da rede. Ficou feio e eu guardei.','Gente de terra que entende de maré é raridade. Você está chegando lá.'],
  c2:[{t:'A canoa do meu pai tem nome: Paciência.'},{t:'É um guapuruvu só. Caiu no temporal e ele levou sete meses para cavar.'},{t:'Sete meses para uma canoa?',quem:'eu',e:'surpresa'},{t:'E quarenta anos pescando nela. Faz a conta: foi rápido.',e:'feliz'},{t:'Coisa boa não atrasa. Ela está vindo.'}],r2:{xp:30,item:['peixe',2]},
  carta:['{nome}, a maré foi boa. Vai peixe assado na folha de bananeira. Come hoje, que amanhã já é outro peixe. Zefa','peixe',3],
  c5:[{t:'Meu neto queria pôr motor na Paciência.'},{t:'E a senhora deixou?',quem:'eu',e:'pensa'},{t:'Falei que ela não gosta de pressa. Aí ele sumiu dois dias.',e:'pensa'},{t:'Voltou com uma muda de guapuruvu sua e plantou do lado do rancho. Disse: "Essa é a canoa do meu neto, vó."',e:'feliz'},{t:'Chorei tanto que quase subiu a maré. Todo mês vai ter peixe para você, enquanto tiver mar.',e:'feliz'}],dom:['Peixe da maré','Três peixes assados todo mês.']},
 luan:{aniv:[0,3],ama:['f_araca','c_vitamina','c_brigadeiro'],amo:'CARACA! Valeu! Vou comer na descida.',
  chuva:'Lama! O melhor dia de trilha que existe. Minha mãe discorda.',
  f2:['Contei 14 passarinhos antes da aula. Cheguei atrasado, mas contei.','Meu freio canta igual araponga.','Quero pôr uma placa: "Trilha do Luan. Devagar, tucano na pista."'],
  f4:['Decidi: vou estudar biologia. Ou mecânica de bike. Ou os dois.','A turma quer fazer a trilha no sábado. Vou ser o guia, acredita?','Valeu por não rir da minha ideia. No começo todo mundo riu.'],
  c2:[{t:'Fiz o mapa da trilha! Onde tem caveira é formigueiro.'},{t:'E essas carinhas?',quem:'eu',e:'pensa'},{t:'É onde dá para ver bicho. A galera passa devagar nesses pedaços.'},{t:'Fiz até conta: com a visita da escola dá para pagar a cerca da nascente.',e:'feliz'},{t:'Quando quiser correr comigo, é só falar. Aposto que você come poeira.',e:'feliz'}],r2:{xp:30},
  carta:['{nome}!!! Achei um pé de araçá carregado depois da pinguela. Deixei um pouco para os sanhaços. Este é seu. Luan','f_araca',6],
  c5:[{t:'Trinta e uma pessoas na trilha! E ninguém jogou lixo no chão, eu voltei para olhar!',e:'surpresa'},{t:'Trinta e uma?!',quem:'eu',e:'surpresa'},{t:'Até a prefeita foi. De sandália. Durou dois minutos.',e:'feliz'},{t:'A cerca da nascente começa segunda. Eu que vou bater o primeiro mourão.',e:'feliz'},{t:'Ah, e ajeitei suas botinas enquanto você falava com o pessoal. Agora você corre quase igual a mim. Quase.',e:'feliz'}],dom:['Botina ajeitada','Você anda 10% mais rápido.']},
 seuno:{aniv:[5,4],ama:['c_caldofeijao','c_mandiocamanteiga','rapadura'],amo:'Comida de roça, feita com mão de roça. Aprendeu direitinho.',
  chuva:'Olha a palha bebendo. Terra coberta não desperdiça uma gota.',
  f2:['Hoje podei a bananeira e ela agradeceu. Do jeito dela.','A Aurora vinha aqui trocar muda por café. Saía sempre com os dois.','Formiga não é inimiga. É fiscal: mostra onde a terra está cansada.'],
  f4:['Plantei um jatobá hoje. Tenho 78 anos. Faz a conta e ri comigo.','Quando eu descansar, quero ser cobertura morta.','Você olha para o chão antes de olhar para a planta. Isso não se ensina.'],
  c2:[{t:'Isto aqui era pasto rachado. Dava para enfiar a mão na fenda.'},{t:'O senhor nunca pensou em desistir?',quem:'eu'},{t:'No segundo ano. Morreu tudo. Aí a Aurora chegou com um balaio de feijão-de-porco e falou: "Planta comida para a terra primeiro."',e:'pensa'},{t:'Quem me ensinou não foi doutor. Foi sua avó.',e:'feliz'}],r2:{xp:30,item:['adverde',2]},
  carta:['{nome}, as galinhas capricharam. Vai esterco curtido, o ouro do sítio. Tampa bem, que é ouro mas cheira. Nô','ad_esterco',2],
  c5:[{t:'Vem ver. Anda, vem ver!',e:'surpresa'},{t:'Uma nascente? Aqui?!',quem:'eu',e:'surpresa'},{t:'Secou quando eu era moço. Trinta anos de árvore e a água lembrou o caminho.',e:'feliz'},{t:'Eu queria que a Aurora visse isso.',e:'triste'},{t:'Acho que viu.',quem:'eu',e:'feliz'},{t:'É. Acho que viu. Toma: todo mês separo esterco para você. É para continuar o serviço dela.',e:'feliz'}],dom:['Ouro do sítio','Dois sacos de esterco curtido todo mês.']}};
// outros moradores: conversa, presente e corações; ainda sem cenas próprias
const AMIGO2={chico:{aniv:[3,2],ama:['c_carnesol','cafe']},paje:{aniv:[3,5],ama:['f_acai','mel']},artesa:{aniv:[11,3],ama:['f_cupuacu','m_heliconia']},iaka:{aniv:[7,5],ama:['c_acaitigela','f_castanha']},curumim:{aniv:[9,2],ama:['f_cupuacu','c_cocada']},pescador:{aniv:[2,5],ama:['c_tacaca','f_acai']}};
const amzDef=id=>AMIGO[id]||AMIGO2[id],amzPes=id=>NPCS2[id]||VILA.find(v=>v.id===id),amzNome=id=>{const n=amzPes(id).nome.split(',')[0];return n};
const amz=id=>{G.amz=G.amz||{};return G.amz[id]=G.amz[id]||{p:0,c:-9,g:-9,gm:[-1,0],ev:{},sabe:{}}};
const amzCor=id=>Math.min(5,Math.floor((G.amz&&G.amz[id]?G.amz[id].p:0)/AMZ_PT));
const amzDom=id=>!!(G&&G.amz&&G.amz[id]&&G.amz[id].ev[5]!=null);
const amzMes=()=>Math.floor(G.dia/DPM);
const amzAniv=(id,d=G.dia)=>{const a=amzDef(id);return !!a&&a.aniv[0]===mes(d)&&a.aniv[1]===d%DPM+1};
{const g0=garantirExtra;garantirExtra=function(){g0();G.amz=G.amz||{}}}
// visual um pouco mais variado (só chapéu e lenço)
NPCS2.luan.look.chapeu=3;NPCS2.marlene.look.chapeu=1;NPCS2.kawa.look.chapeu=1;VILA.find(v=>v.id==='balconista').look.chapeu=1;NPCS2.lauro.look.corcab=4;VILA.find(v=>v.id==='tiao').look.corcab=4;
function amzGanha(id,n){const a=amz(id),c0=amzCor(id);a.p=clamp(a.p+n,0,AMZ_MAX+40);const c=amzCor(id);if(c>c0){sfx('nivel');const N=amzPes(id);if(N&&N.x!=null&&scene&&N.cena===scene.nome)burst(N.x*TS,N.y*TS-24,10,['#E8402A','#F06A8A','#FFC0C8'],{v0:15,v1:40,up:30,g:60,vida:1,tipo:'brilho'});setTimeout(()=>toast(`${amzNome(id)}: ${c} ${c>1?'corações':'coração'} de amizade.${c===2||c===5?' Volte a conversar: tem história nova.':''}`,3800),300);log(`Amizade com ${amzNome(id)}: ${c} de 5 corações.`,'good')}}

/* ===== conversa ===== */
const semAspas=t=>String(t).replace(/^\s*"|"\s*$/g,'').replace(/"\s*$/,'');
function amzFala(id){const N=amzPes(id),A=amzDef(id)||{},c=amzCor(id),r=[];
 if(amzAniv(id))return {t:'Hoje é meu aniversário, sabia? Fiquei feliz que você apareceu.',e:'feliz'};
 const f=typeof festaDia==='function'&&festaDia(G.dia),am=typeof festaDia==='function'&&festaDia(G.dia+1);
 if(f&&G.hora<16*60)return {t:pick([`Hoje tem ${f.n}! Às quatro da tarde, na frente da escola. Vai, hein?`,`Guarda energia para a ${f.curto||'festa'} de hoje à tarde!`]),e:'feliz'};
 if(['chuva','tempestade'].includes(G.clima)&&A.chuva&&Math.random()<.6)return {t:A.chuva};
 if(am&&Math.random()<.5)return {t:`Amanhã é dia de ${am.n}. ${am.dica||'Já escolheu o que vai levar?'}`,e:'feliz'};
 r.push(...(A.f0||N.falas||[]));if(c>=1&&N.falas)r.push(...N.falas);if(c>=2)r.push(...(A.f2||[]),...(A.f2||[]));if(c>=4)r.push(...(A.f4||[]),...(A.f4||[]),...(A.f4||[]));
 const k='u'+id,L=r.filter(x=>x!==MAOS[k]);const t=pick(L.length?L:r);MAOS[k]=t;return {t:semAspas(t),e:c>=2&&Math.random()<.5?'feliz':'normal'}}
function conversar(id){const N=amzPes(id),A=amzDef(id);if(!N)return;N.emo={k:'oi',ate:agora()+1.5};const a=amz(id),antes=amzCor(id);
 if(a.c!==G.dia){a.c=G.dia;amzGanha(id,amzAniv(id)?25:15)}
 const c=amzCor(id),ev=[2,5].find(n=>antes>=n&&a.ev[n]==null&&A&&A['c'+n]);if(ev)return amzCena(id,ev);
 const qs=Object.keys(QUESTS2).filter(q=>QUESTS2[q].npc===id),ativa=qs.find(q=>qEstado(q)==='aceita'),nova=!ativa&&qs.find(q=>qDisponivel(q)&&!qEstado(q));
 const pg=[amzFala(id)],op=[];
 if(ativa&&qCumprida(QUESTS2[ativa])){const q=QUESTS2[ativa];pg.push({t:`Você trouxe ${reqTxt(q)}!`,e:'surpresa'});op.push({t:'Entregar',cls:'y',f:()=>{qConsumir(q);const l=qRecompensa(q);G.q2[ativa]='feita';sfx('nivel');log(`Pedido concluído: ${q.t} (${amzNome(id)}).`,'good');amzGanha(id,45);falar(id,[{t:semAspas(q.fim),e:'feliz'},{t:`(Você recebeu: ${l.join(' · ')}.)`,e:'feliz'}],null,{coracoes:amzCor(id)})}})}
 else if(ativa)pg[0]={t:pg[0].t+` E sobre "${QUESTS2[ativa].t}": falta ${reqTxt(QUESTS2[ativa])}.`};
 else if(nova){const q=QUESTS2[nova];pg.push({t:semAspas(q.pede),e:'pensa'});op.push({t:'Aceitar',cls:'y',f:()=>{G.q2[nova]='aceita';log(`Pedido aceito: ${q.t}.`);toast(`Pedido aceito: ${q.t}. Está em Menu → Pedidos dos vizinhos.`,3500);hud();salvar()}})}
 for(const e of (AMZ_OP[id]||[])){const b=e();if(b)op.push(b)}
 if(A&&a.g!==G.dia&&amzPresentes().length)op.push({t:'Dar um presente',f:()=>amzEscolhe(id)});
 op.push({t:nova?'Agora não':'Até mais',cls:op.length?'':'y',f:()=>{}});falar(id,pg,op.length>1?op:null,{coracoes:c})}
const AMZ_OP={
 lucia:[()=>G.escola&&G.escola.fase!=='fim'&&typeof escLucia==='function'?{t:'Projeto da escola',cls:G.escola.fase==='novo'?'y':'',f:()=>escLucia()}:null],
 seuno:[()=>({t:'Dica do dia e feirinha',cls:'y',f:()=>dialogoNo()})],
 paje:[()=>({t:'Pedir uma história',cls:'y',f:()=>dialogoPaje()})],
 artesa:[()=>({t:'Ver as sementes',cls:'y',f:()=>lojaArtesa()})],
 balconista:[()=>({t:'Ver a loja',cls:'y',f:()=>abrirAgropecuaria()})],
 luan:[()=>amzCor('luan')>=2&&amz('luan').ev[2]!=null&&amz('luan').tr!==G.dia?{t:'Correr a trilha',cls:'y',f:()=>{amz('luan').tr=G.dia;mgTrilha(r=>{if(!r)return;G.energia=clamp(G.energia+r.seeds*2-r.hits*3,1,enMax());ganhaXP(r.seeds*2);amzGanha('luan',8);falar('luan',[{t:r.hits===0?'Nenhum tropeço?! Você andou treinando escondido!':r.hits<3?'Boa! Foi por pouco que eu não te passei.':'Hahaha! Você achou todos os buracos do meu mapa!',e:'feliz'}])})}}:null]};
{ACAO_OBJ.npc2=o=>conversar(o.n);const av0=ACAO_OBJ.vilao;ACAO_OBJ.vilao=o=>{if(o.v.oculto)return;if(AMIGO[o.v.id])return conversar(o.v.id);return av0(o)}}
{const dn0=dialogoNPC;dialogoNPC=function(n){return MAOS.janela?dn0(n):conversar(n)}}
function amzCena(id,n){const A=amzDef(id),a=amz(id);a.ev[n]=G.dia;const fim=()=>{const l=[];if(n===2){const r=A.r2||{};if(r.xp){ganhaXP(r.xp);l.push(`${r.xp} XP`)}if(r.rep){mudaRep(r.rep,`amizade com ${amzNome(id)}`);l.push(`+${r.rep} de reputação`)}
   if(r.item){if(guardarItem(r.item[0],r.item[1]))l.push(`${BOLSA[r.item[0]].n} ×${r.item[1]}`);else amzCorreio(r.item[0],r.item[1],id)}if(r.sem){amzSem(r.sem);l.push(`${r.sem[1]} sementes de ${SP[r.sem[0]].nome}`)}}
  sfx('nivel');log(n===5?`${amzNome(id)} virou grande amizade. ${A.dom[0]}: ${A.dom[1]}`:`Uma conversa para lembrar com ${amzNome(id)}.`,'good');amzGanha(id,10);
  if(n===5)sheet(A.dom[0],`<p style="text-align:center"><canvas class="amzret" data-id="${id}" width="64" height="64" style="width:128px;image-rendering:pixelated;border:3px solid var(--edge)"></canvas></p><p>${A.dom[1]}</p><p class="sm dim">Presente de ${amzNome(id)}, para sempre.</p>`,[{t:'Que bonito!',cls:'y',f:()=>fecharSheet()}]),amzPinta();
  else if(l.length)toast('Você ganhou: '+l.join(', ')+'.',4000)};
 falar(id,A['c'+n],null,{coracoes:amzCor(id),cb:fim});FALA.trava=true}
function amzSem(s){addLote({sp:s[0],fase:'sementes',qtd:s[1],viab:.9,matrizes:12});registrarColeta(s[0],true)}
function amzPinta(){document.querySelectorAll('canvas.amzret').forEach(c=>{const x=c.getContext('2d');x.imageSmoothingEnabled=false;x.drawImage(retrato(c.dataset.id,c.dataset.e||'feliz'),0,0)})}

/* ===== presentes ===== */
const SEM_PRESENTE=/^(esp_|ins_|bio_|cal_|ad_|p_|fg_|rainha|isca|caixaisca|cano$|aspersor|adverde)/;
const amzPresentes=()=>Object.keys(G.bolsa).filter(k=>G.bolsa[k]>0&&BOLSA[k]&&!SEM_PRESENTE.test(k));
function amzGosto(id,k){const A=amzDef(id);if(A.ama.includes(k))return 3;if(/^(c_|pr_|m_|mel)/.test(k)||['paoqueijo','cafe','almoco','suco','peixe','queijo','goiabada','garrafada'].includes(k))return 2;return 1}
function amzEscolhe(id){const L=amzPresentes(),a=amz(id);falar(id,['Para mim? Deixa eu ver...'],[{t:'Deixa para lá',f:()=>{}}],{coracoes:amzCor(id)});falaFimPag();
 const fx=document.querySelector('#fala .fcx');fx.insertAdjacentHTML('beforeend',`<div class="fpres">${L.map(k=>{const g=a.sabe[k];return `<button data-pres="${k}">${bico(k)}<span>${BOLSA[k].n}${g===3?' ♥♥':g===2?' ♥':''}</span></button>`}).join('')}</div>`);if(typeof pintaBic==='function')pintaBic(fx);else paintIcons(fx);
 FALA.presente=k=>{falaFecha();amzDar(id,k)}}
function amzDar(id,k){const A=amzDef(id),a=amz(id);if(a.g===G.dia||!(G.bolsa[k]>0))return;const mm=amzMes();if(a.gm[0]!==mm)a.gm=[mm,0];const niver=amzAniv(id);
 if(a.gm[1]>=3&&!niver)return falar(id,['Você já me deu presente demais este mês! Guarda esse para outra pessoa.'],null,{coracoes:amzCor(id)});
 G.bolsa[k]--;a.g=G.dia;a.gm[1]++;const g=amzGosto(id,k);a.sabe[k]=g;const pts=[0,12,28,55][g]*(niver?2:1);sfx('brilho');if(G.est)G.est.presentes=(G.est.presentes||0)+1;
 const t=g===3?(A.amo||'É o meu preferido! Como você adivinhou?'):g===2?pick(['Que delícia de gentileza. Muito obrigado mesmo!','Ah, eu gosto muito disto!','Olha que capricho! Vou guardar com carinho.']):pick(['Obrigado por lembrar de mim.','Que gentil! Sempre tem serventia.','Agradeço, viu?']);
 const c0=amzCor(id);amzGanha(id,pts);falar(id,[{t:(niver?'De aniversário! ':'')+t,e:g>=2?'feliz':'normal'}],null,{coracoes:Math.max(c0,amzCor(id))})}

/* ===== correio e ajudas dos amigos (de manhã) ===== */
function amzCorreio(k,n,id){G.correio=G.correio||[];G.correio.push([k,n,id])}
{const nd0=novoDiaExtra;novoDiaExtra=function(msgs){nd0(msgs);if(!G)return;G.amz=G.amz||{};G.cartaHoje=null;
 if(G.correio&&G.correio.length)G.correio=G.correio.filter(([k,n,id])=>{if(!guardarItem(k,n))return true;msgs.push(`${amzNome(id)} deixou ${BOLSA[k].n} ×${n} para você.`);return false});
 for(const id in AMIGO){const a=G.amz[id];if(!a||amzCor(id)<3||a.ev[3]!=null)continue;const [t,k,n]=AMIGO[id].carta;if(k.startsWith('sem:'))amzSem([k.slice(4),n]);else if(!guardarItem(k,n))continue;a.ev[3]=G.dia;const tx=t.replace(/\{nome\}/g,G.nome||'viveirista');G.cartaHoje={id,t:tx,ganho:k.startsWith('sem:')?`${n} sementes de ${SP[k.slice(4)].nome}`:`${BOLSA[k].n} ×${n}`};msgs.push(`Chegou uma carta de ${amzNome(id)}.`);break}
 const da=(id,k,n)=>{if(amzDom(id)&&guardarItem(k,n))msgs.push(`${amzNome(id)} deixou ${BOLSA[k].n} ×${n} na sua porta.`)};
 if(G.dia%3===0)da('cida','paoqueijo',2);if(G.dia%DPM===1)da('maria','mel',2);if(G.dia%DPM===2)da('zefa','peixe',3);if(G.dia%DPM===4)da('seuno','ad_esterco',2);
 for(const id in {...AMIGO,...AMIGO2})if(amzAniv(id)&&(G.amz[id]||AMIGO[id]))msgs.push(`Hoje é aniversário de ${amzNome(id)}.`)}}
{const d0=dormir;dormir=function(...a){const r=d0(...a);if(G&&amzDom('benedita'))G.energia=Math.min(enMax()+8,G.energia+8);return r}}
{const x0=ganhaXP;ganhaXP=function(n){return x0(amzDom('lucia')&&n>0?n*1.1:n)}}
{const c0=capMochila;capMochila=function(){return c0()+(amzDom('lauro')?2:0)}}
{const s0=sorteMult;sorteMult=function(){return s0()*(amzDom('kawa')?1.08:1)}}
{const b0=balcaoExtra;balcaoExtra=function(){return b0()+(amzDom('marlene')?10:0)}}
{const t0=novaTarefa;novaTarefa=function(){t0();if(G.tarefa&&amzDom('tiao'))G.tarefa.r=Math.round(G.tarefa.r*1.3/5)*5}}
{const r0=ritmo;ritmo=function(o,cfg,cb){return r0(o,amzDom('ze')?Object.assign({},cfg,{jan:(cfg.jan||.115)*1.4}):cfg,cb)}}
function velExtra(){return G&&amzDom('luan')?1.1:1}

/* ===== página de amigos ===== */
const AMZ_LUGAR={vila:'na vila',sitio:'no sítio, a leste da agrofloresta',aldeia:'na aldeia (Amazônia)',caatinga3:'no lajedo (Caatinga)'};
GT.amigos=()=>{const ids=Object.keys(AMIGO).concat(Object.keys(AMIGO2).filter(id=>G.amz[id]&&G.amz[id].p>0)).sort((a,b)=>(G.amz[b]?G.amz[b].p:0)-(G.amz[a]?G.amz[a].p:0));setTimeout(amzPinta,0);
 return `<p class="sm dim">Conversar todo dia, dar presentes, cumprir pedidos e ir às festas aproximam. Com 5 corações, cada pessoa te ensina ou te dá algo para sempre.</p><div class="grid amzg">${ids.map(id=>{const N=amzPes(id),A=amzDef(id),a=G.amz[id],c=amzCor(id),adora=a?A.ama.filter(k=>a.sabe[k]):[];const cena=N.cena0||(VILA.includes(N)?'vila':N.cena);
  return `<div class="card" style="display:grid;grid-template-columns:72px minmax(0,1fr);gap:4px 10px"><canvas class="amzret" data-id="${id}" data-e="${c>=3?'feliz':'normal'}" width="64" height="64" style="width:72px;height:72px;image-rendering:pixelated;border:2px solid var(--edge)"></canvas><div><b>${amzNome(id)}</b><div style="color:#C8342A;font:14px var(--px)" class="amzc">${falaCor(c)}</div><span class="sm dim">Aniversário: ${A.aniv[1]} de ${MES[A.aniv[0]]} · ${AMZ_LUGAR[cena]||''}</span></div>
  <span class="sm" style="grid-column:1/3">${N.hist||'Mora na vila desde sempre.'}${adora.length?`<br><b>Adora:</b> ${adora.map(k=>BOLSA[k].n).join(', ')}.`:''}${a&&a.ev[5]!=null?`<br><b>${A.dom[0]}:</b> ${A.dom[1]}`:a&&a.g===G.dia?'<br>Já ganhou presente hoje.':''}</span></div>`}).join('')}</div>`};
{const st=document.createElement('style');st.textContent='.amzc i{font-style:normal;color:#CDB183}';document.head.appendChild(st)}
{const ag0=abrirGestao;abrirGestao=function(){ag0();const tabs=document.querySelector('#sheet .tabs');if(tabs&&!tabs.querySelector('[data-tab=amigos]'))tabs.insertAdjacentHTML('beforeend',`<button data-tab="amigos" class="${gTab==='amigos'?'on':''}">Amigos</button>`)}}
CONQ.push(['amigo1','Primeira amizade (2 corações)',()=>Object.keys(G.amz||{}).some(id=>amzCor(id)>=2),40],['amigo5','Amizade para a vida toda (5 corações)',()=>Object.keys(G.amz||{}).some(id=>amzDom(id)),150],['amigotodos','Todo mundo te conhece (12 amizades de 3 corações)',()=>Object.keys(AMIGO).every(id=>amzCor(id)>=3),400]);
// coraçãozinho pequeno sobre quem tem cena para contar
{const enf=(c,id,x,y,t)=>{const a=G&&G.amz&&G.amz[id];if(!a)return;const cc=amzCor(id),A=AMIGO[id];if(!A||![2,5].some(n=>cc>=n&&a.ev[n]==null))return;const yy=Math.round(y-40+Math.sin(t*4)*1.5);x=Math.round(x);R(c,'#2A1A0C',x-5,yy-1,11,9);R(c,'#E8402A',x-4,yy,4,4);R(c,'#E8402A',x+1,yy,4,4);R(c,'#E8402A',x-3,yy+3,7,2);R(c,'#E8402A',x-1,yy+5,3,2);R(c,'#FFC0C8',x-3,yy+1,1,1)};
 const dn0=DESENHO_OBJ.npc2;DESENHO_OBJ.npc2=(c,o,t)=>{dn0(c,o,t);const N=NPCS2[o.n];enf(c,o.n,N.x*TS,N.y*TS,t)};const dv0=DESENHO_OBJ.vilao;DESENHO_OBJ.vilao=(c,o,t)=>{dv0(c,o,t);if(!o.v.oculto)enf(c,o.v.id,o.v.x*TS,o.v.y*TS,t)}}
