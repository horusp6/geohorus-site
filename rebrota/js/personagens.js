"use strict";
/* ---------- personagens que aparecem pelo caminho (versão 1.2.0) ----------
   Todo dia surgem de 2 a 4 pessoas no viveiro e nas regiões abertas. Cada uma tem um jeito de falar e
   pode trazer um presente, uma pergunta, uma encomenda, uma troca ou uma dica. Os visitantes antigos
   (professora, mateiro, raizeira etc.) continuam iguais. */
const PESSOAS={
 pescador:{t:'Pescador',nomes:['Seu Jair','Seu Dito','Dona Rosa'],onde:['restinga'],falas:['O mar tá manso hoje. Bom pra jogar a rede cedinho.','A restinga segura a areia. Sem ela, a duna anda e engole tudo.','Caranguejo-maria-farinha corre de lado e some no buraco num piscar de olho.'],acao:'presente',item:'peixe',n:1,txtPres:'Sobrou um peixe assado do almoço. Leva pra você!'},
 surfista:{t:'Surfista',nomes:['Luana','Caíque','Bia'],onde:['restinga'],falas:['Esse araçá aqui é o melhor lanche depois do surfe!','Toda vez que eu venho, a duna está num lugar diferente.'],acao:'quiz'},
 catadora:{t:'Catadora de mangaba',nomes:['Dona Lia','Dona Zefa','Maria das Graças'],onde:['cerrado'],falas:['Mangaba boa é a que cai sozinha. Do pé, fica amarga e cheia de leite.','A gente cata no chão, com cuidado, e deixa a planta em paz.'],acao:'sementes'},
 vaqueiro:{t:'Vaqueiro',nomes:['Seu Raimundo','Seu Chico','Zé Vaqueiro'],onde:['caatinga'],falas:['Na seca o gado come a rama do juazeiro, que fica verde quando tudo seca.','Quando chove, a caatinga acorda: em uma semana fica tudo verde.','O umbuzeiro guarda água nas batatas da raiz. É árvore sagrada aqui.'],acao:'presente',item:'rapadura',n:2,txtPres:'Toma umas rapaduras pra estrada. Dá sustança!'},
 artesa:{t:'Artesã de capim-dourado',nomes:['Dona Edite','Jucélia','Dona Nita'],onde:['cerrado'],falas:['O capim-dourado só pode ser colhido depois de soltar as sementes, pra brotar de novo.','Quem planta árvore e quem faz artesanato aprende a mesma coisa: paciência.'],acao:'dica'},
 aves:{t:'Observadora de aves',nomes:['Fernanda','Prof. Hélio','Marina'],onde:['mata','primaria','restinga'],falas:['Escutou? É um surucuá cantando lá no alto.','Ave que come fruto é jardineira: planta árvore sem saber.','Hoje já anotei 23 espécies de aves. Dia bom!'],acao:'quiz'},
 guia:{t:'Guia de trilha',nomes:['Tiago','Dona Sônia','Beto'],onde:['primaria','mata'],falas:['Na mata fechada, olhe sempre onde pisa: a jararaca se esconde nas folhas secas.','Bota de cano alto salva o dia na trilha.','Essa mata nunca foi derrubada. Tem árvore aqui com mais de 300 anos.'],acao:'presente',item:'rapadura',n:1,txtPres:'Leva uma rapadura. Trilha longa pede energia.'},
 estudante:{t:'Estudante de agronomia',nomes:['Pedro','Ana Clara','Júlia'],onde:['viveiro'],falas:['Estou fazendo meu estágio sobre produção de mudas nativas!','Na faculdade a gente estuda tudo isso, mas aqui é na prática.'],acao:'ajuda'},
 aposentado:{t:'Aposentado que planta árvores',nomes:['Seu Antônio','Seu Lauro','Dona Cecília'],onde:['viveiro'],falas:['Já plantei mais de mil árvores na beira do córrego. Quero plantar mais!','No meu tempo, essa região era só pasto. Hoje tem mata de novo.'],acao:'encomenda'},
 crianca:{t:'Criança curiosa',nomes:['Joãozinho','Lara','Miguel'],onde:['viveiro','mata'],falas:['Por que a semente do guapuruvu precisa de lixa? É porque ela é dura?','Árvore também respira? E dorme de noite?','Quando eu crescer quero ter um viveiro igual ao seu!'],acao:'curiosa'},
 youtuber:{t:'Criadora de vídeos de natureza',nomes:['Carol do Mato','Rafa Verde','Duda Trilheira'],onde:['viveiro'],falas:['Oi, gente! Hoje estou num viveiro de mudas nativas!','Meu canal mostra quem cuida da natureza no dia a dia.'],acao:'video'},
 coletora:{t:'Coletora da rede de sementes',nomes:['Dona Maria','Rosinei','Kawã'],onde:['mata','restinga','primaria'],falas:['Na rede de sementes, cada família coleta perto de casa e vende junto.','Semente boa vem de muitas matrizes diferentes, longe uma da outra.'],acao:'sementes'},
 biologa:{t:'Bióloga de anfíbios',nomes:['Dra. Paula','Léo','Dra. Iara'],onde:['primaria'],falas:['Essa mata é cheia de pererecas. Algumas só existem neste vale!','Anfíbio respira pela pele: se a água fica suja, eles somem primeiro.'],acao:'quiz'},
 agricultora:{t:'Agricultora familiar',nomes:['Dona Neide','Dona Joana','Seu Valdir'],onde:['viveiro','agro'],falas:['Planto árvore junto com a roça: dá sombra, segura a água e ainda dá fruta.','Minha avó dizia: quem planta árvore planta pros netos.'],acao:'troca'},
 caminhoneiro:{t:'Caminhoneiro',nomes:['Seu Valter','Nilton','Dona Célia'],onde:['viveiro'],falas:['Tô levando uma carga pra uma fazenda que vai restaurar a mata ciliar.','Na estrada a gente vê muita área que precisa de árvore.'],acao:'grandes'}
};

function lookAleatorio(r){const p=k=>Math.floor(r()*LOOK[k].op.filter(o=>!o[3]).length);return{pele:p('pele'),cabelo:p('cabelo'),corcab:p('corcab'),camisa:p('camisa'),baixo:p('baixo'),chapeu:p('chapeu')}}
function lugarLivre(sc,r){const ok='gmnlpPsuhfcekvjSZa';for(let k=0;k<400;k++){const x=1+Math.floor(r()*(sc.W-2)),y=1+Math.floor(r()*(sc.H-2)),i=y*sc.W+x;
  if(!ok.includes(sc.t[i])||sc.solid[i]||sc.solid[i+1]||sc.solid[i-1])continue;if(sc.nome==='viveiro'&&(y<5||y>8||x>30))continue;if(sc.nome==='agro'&&(x<10||x>13))continue;
  if(sc.objs.some(o=>x>=o.x-1&&x<=o.x+o.w&&y>=o.y-1&&y<=o.y+o.h))continue;return{x:x+.5,y:y+.8}}return{x:4,y:7.4}}
function gerarGente(){
 const r=mulberry(G.dia*7919+13),cenas=['viveiro','mata'].concat(ZONA_ORDEM.filter(z=>z!=='mata'&&zonaAberta(z))).concat(G.agro.comprado?['agro']:[]);
 const tipos=Object.keys(PESSOAS).filter(k=>PESSOAS[k].onde.some(c=>cenas.includes(c)));
 const n=Math.min(tipos.length,2+(cenas.length>3?1:0)+(r()<.4?1:0));G.gente=[];
 for(let i=0;i<n;i++){const k=tipos.splice(Math.floor(r()*tipos.length),1)[0],P=PESSOAS[k],cena=pick(P.onde.filter(c=>cenas.includes(c))),pos=lugarLivre(SCN[cena],r);
  G.gente.push({id:G.dia+'-'+i,tipo:k,nome:P.nomes[Math.floor(r()*P.nomes.length)],cena,x:pos.x,y:pos.y,hx:pos.x,hy:pos.y,look:lookAleatorio(r),feito:false,fala:Math.floor(r()*P.falas.length)})}
}
const gentesNaCena=()=>G&&G.gente&&scene?G.gente.filter(g=>g.cena===scene.nome):[];
const gentesObjs=()=>gentesNaCena().map(g=>({k:'pessoa',g,x:g.x-.45,y:g.y-.7,w:.9,h:.75,act:1}));
const GMOV={};
function updateGente(dt){for(const g of gentesNaCena()){let m=GMOV[g.id];if(!m)m=GMOV[g.id]={t:rnd(1,4),alvo:null,mov:0,dir:'down'};
 const perto=Math.hypot(G.px-g.x,G.py-g.y)<2.2;if(perto){m.mov=0;m.dir=Math.abs(G.px-g.x)>Math.abs(G.py-g.y)?(G.px>g.x?'right':'left'):(G.py<g.y?'up':'down');continue}
 m.t-=dt;if(m.t<=0){m.t=rnd(2,5);m.alvo=Math.random()<.4?null:[g.hx+rnd(-3,3),g.hy+rnd(-1.5,1.5)]}
 if(m.alvo){const dx=m.alvo[0]-g.x,dy=m.alvo[1]-g.y,d=Math.hypot(dx,dy);if(d<.1){m.alvo=null;m.mov=0}else{const st=Math.min(d,1.2*dt),nx=g.x+dx/d*st,ny=g.y+dy/d*st;
   if(!solidAt(nx,ny-.1)){g.x=nx;g.y=ny;m.mov=1;m.dir=Math.abs(dx)>Math.abs(dy)?(dx>0?'right':'left'):(dy>0?'down':'up')}else{m.alvo=null;m.mov=0}}}else m.mov=0}}
function drawGente(c,g,t){const m=GMOV[g.id]||{mov:0,dir:'down'},x=pxR(g.x*TS),y=pxR(g.y*TS);
 R(c,'rgba(0,0,0,.25)',x-6,y-2,12,3);comContorno(c,x,y,cc=>drawChar(cc,x,y,m.dir,m.mov?quadroAndar(t,7):0,g.look,false),'#2A1A0C');
 if(!g.feito){const by=y-38+Math.round(Math.sin(t*5)*1.5);R(c,'#1d4e78',x-4,by-1,9,12);R(c,'#E8F4FF',x-3,by,7,10);R(c,'#2F7FC8',x-1,by+1,2,5);R(c,'#2F7FC8',x-1,by+7,2,2)}}
ACAO_OBJ.pessoa=o=>falarCom(o.g);
ROTULO_OBJ.pessoa=o=>`Conversar: ${o.g.nome}`;

function falarCom(g){const P=PESSOAS[g.tipo],quem=`${g.nome}, ${P.t.toLowerCase()}`,fala=`<p>"${P.falas[g.fala%P.falas.length]}"</p>`;
 const fim=(html,extra)=>{g.feito=true;sheet(quem,html+(extra||''),[{t:'Até mais!',cls:'y',f:()=>fecharSheet()}])};
 if(g.feito)return sheet(quem,fala+'<p class="sm dim">Já conversaram hoje.</p>',[{t:'Até mais!',cls:'y',f:()=>fecharSheet()}]);
 ganhaXP(3);
 switch(P.acao){
  case 'presente':{const ok=guardarItem(P.item,P.n);return fim(fala+`<p>"${P.txtPres}"</p>`,ok?`<div class="card"><b>Ganhou: ${BOLSA[P.item].n} ×${P.n}</b><span class="sm">Está na mochila.</span></div>`:'<p class="sm dim">Sua mochila estava cheia e você não pôde levar.</p>')}
  case 'quiz':{const qi=Math.floor(Math.random()*QUIZ.length),q=QUIZ[qi],ord=[0,1,2].sort(()=>Math.random()-.5);
   SHEETFN.qz=ds=>{const ok=+ds.o===q[2];sfx(ok?'coleta':'erro');if(ok){ganhaXP(12);mudaRep(1,'conversa sobre a natureza')}fim(`<p>${ok?'"Isso mesmo! Você entende do assunto."':`"Hmm, acho que é: <b>${q[1][q[2]]}</b>."`}</p><p class="sm">${q[3]}</p>`)};
   return sheet(quem,fala+`<p>"Me tira uma dúvida?"</p><p><b>${q[0]}</b></p><div class="grid">${ord.map(o=>`<button data-fn="qz" data-o="${o}">${q[1][o]}</button>`).join('')}</div>`)}
  case 'sementes':{const zona=g.cena,lista=(ZONAS[zona]&&ZONAS[zona].esp||IDS).filter(s=>SP[s].comp!=='recalcitrante'),sp=lista.length?pick(lista):'cedro',q=Math.min(400,SP[sp].porM*3),preco=80;
   return sheet(quem,fala+`<p>"Tenho aqui ${fmt(q)} sementes de <b>${SP[sp].nome}</b>, de 8 matrizes, bem guardadinhas. Faço por ${brl(preco)}."</p>`,[{t:`Comprar · ${brl(preco)}`,cls:'y',dis:G.din<preco,f:()=>{gastar(preco);addLote({sp,fase:'sementes',qtd:q,viab:.85,matrizes:8});registrarColeta(sp,true);log(`Comprou sementes de ${SP[sp].nome} de ${g.nome}.`,'good');fim(`<p>"Bom plantio!"</p><p class="sm dim">As sementes foram para o galpão.</p>`)}},{t:'Agora não',f:()=>fim(fala)}])}
  case 'dica':{const zs=ZONA_ORDEM.filter(z=>zonaAberta(z)),z=pick(zs),saf=emSafraNaZona(z);
   return fim(fala+(saf.length?`<p>"Passei lá pela ${ZONAS[z].nome.toLowerCase()} e vi pé de <b>${SP[pick(saf)].nome}</b> carregadinho de fruto. Vale a pena ir!"</p>`:`<p>"Agora não tem fruto em quase lugar nenhum. Aproveita pra cuidar das mudas."</p>`))}
  case 'ajuda':{return sheet(quem,fala+'<p>"Posso ajudar hoje? Rego tudo pra você, de graça, só pra aprender."</p>',[{t:'Aceitar a ajuda',cls:'y',f:()=>{let n=0;for(const a in G.slots)for(const s of G.slots[a])if(s.lote!=null&&s.agua<75){s.agua=75;n++}ganhaXP(5);fim(`<p>"Pronto! Reguei ${n} lote(s)."</p>`)}},{t:'Não precisa',f:()=>fim(fala)}])}
  case 'encomenda':{const opc=todas().filter(s=>!SP[s].raro),sp=pick(opc),qtd=ri(1,3)*10,preco=+(SP[sp].preco*1.6*precoMult()).toFixed(2);
   return sheet(quem,fala+`<p>"Você me faz <b>${qtd} mudas de ${SP[sp].nome}</b>? Pago ${brl(preco)} cada. Pode entregar na expedição em até 10 dias."</p>`,[{t:'Aceitar encomenda',cls:'y',f:()=>{G.pedidos.push({id:G.nP++,cliente:`${g.nome} (encomenda)`,itens:[{sp,qtd}],preco,vence:G.dia+10});log(`Encomenda de ${g.nome}: ${qtd} mudas de ${SP[sp].nome}.`);fim('<p>"Combinado! Estou esperando."</p>','<p class="sm dim">A encomenda está nos pedidos da expedição.</p>')}},{t:'Não vou conseguir',f:()=>fim(fala)}])}
  case 'curiosa':{const resp=['Isso! A casca dura não deixa a água entrar. A lixa abre um caminho.','Respira sim, de dia e de noite. De dia também faz fotossíntese.','Que legal! Vem aprender aqui sempre que quiser.'];
   return fim(fala+`<p class="sm">Você explica: "${resp[g.fala%resp.length]}"</p>`,'<p class="sm dim">A criança sai feliz, contando para todo mundo. (+XP)</p>')}
  case 'video':{const deco=Object.values(G.spot).filter(Boolean).length,lotes=G.lotes.filter(l=>slotDe(l)).length,bom=deco>=3&&lotes>=4;
   if(bom){mudaRep(3,'vídeo sobre o viveiro');return fim(fala+'<p>"Que viveiro lindo e organizado! Esse vídeo vai fazer sucesso."</p>','<div class="card"><b>Reputação +3</b><span class="sm">Mais gente vai conhecer o viveiro.</span></div>')}
   return fim(fala+`<p>"Volto outro dia, quando tiver mais coisa pra mostrar!"</p>`,`<p class="sm dim">Dica: com 3 ou mais decorações e 4 ou mais lotes plantados, o vídeo dá reputação. Agora: ${deco} decorações, ${lotes} lotes.</p>`)}
  case 'troca':{const l=prontos()[0];
   return sheet(quem,fala+'<p>"Troco uma marmita caprichada por 5 mudas prontas, de qualquer espécie. Topa?"</p>',[{t:'Trocar 5 mudas',cls:'y',dis:!l||l.qtd<5,f:()=>{if(!guardarItem('marmita'))return toast('Mochila cheia.');l.qtd-=5;if(l.qtd<=0)remover(l);mudaRep(1,'troca com agricultora');fim('<p>"Obrigada! Vão pro meu quintal agroflorestal."</p>','<div class="card"><b>Ganhou: Marmita</b><span class="sm">Está na mochila.</span></div>')}},{t:'Agora não',f:()=>fim(fala)}])}
  case 'grandes':{const l=G.lotes.find(x=>x.fase==='grande');const preco=l?+(SP[l.sp].preco*TAM.grande.f*1.15*precoMult()).toFixed(2):0,n=l?Math.min(5,l.qtd):0;
   return sheet(quem,fala+(l?`<p>"Compro até 5 mudas grandes pra fazenda. Pago ${brl(preco)} cada."</p>`:'<p>"Se um dia tiver mudas grandes, de 1 metro, eu compro algumas."</p>'),l?[{t:`Vender ${n} · ${brl(n*preco)}`,cls:'y',f:()=>{receber(n*preco,n,l.sp);contaTamanho('grande',n);l.qtd-=n;if(l.qtd<=0)remover(l);ganhaXP(10);fim('<p>"Negócio fechado!"</p>')}},{t:'Agora não',f:()=>fim(fala)}]:[{t:'Até mais!',cls:'y',f:()=>fim(fala)}])}
 }
 fim(fala);
}
