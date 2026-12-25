"use strict";
/* ---------- ferramentas e a lenda do Curupira (versão 1.3.0) ----------
   Ferramentas aparecem no cinto da mochila (não ocupam espaço) e algumas têm uso ativo:
     Enxada (capina nos projetos de restauração) · Facão (corta cipós na mata primária e solta bichos presos)
     Trado de solo (diagnóstico do solo nos projetos) · Enxada de aço (capina gasta metade).
   Lenda: depois de ajudar cinco bichos em várias regiões, o Curupira aparece à noite na mata primária
   e dá presentes especiais. O Curupira é uma lenda do folclore brasileiro; o desenho é original. */
LOJA.ferr.push(
 ['enxada','Enxada',60,1,'Capina o mato que sufoca as mudas. Essencial nos projetos de restauração.'],
 ['trado','Trado de solo',180,2,'Tira amostras do solo: mostra textura, compactação e fertilidade no diagnóstico dos projetos.'],
 ['facao','Facão',120,3,'Corta os cipós que fecham a trilha na mata primária e solta bichos presos em armadilhas.'],
 ['enxadaaco','Enxada de aço',450,6,'Mais leve e afiada: capinar gasta metade da energia.']);
for(const [id,n,c,nv,t] of LOJA.ferr.slice(-4))ITEM[id]={id,n,c,nv,t,cat:'ferr'};
// Decorações especiais, liberadas pelo Curupira (6º campo = especial)
LOJA.deco.push(['estatuacurupira','Estátua do Curupira',600,1,'Uma escultura de madeira do guardião da mata, com os pés virados para trás.',1],
 ['arvoreninhos','Árvore dos ninhos',900,1,'Tronco antigo cheio de ninhos e um bebedouro: os pássaros adoram.',1]);
for(const [id,n,c,nv,t] of LOJA.deco.slice(-2))ITEM[id]={id,n,c,nv,t,cat:'deco'};
const lendaFim=()=>!!(G&&G.lenda&&G.lenda.fim);

/* ---------- ícones das ferramentas novas ---------- */
const FERR_ICO={
 enxada:c=>{R(c,'#7A4A22',14,10,3,30);R(c,'#9A6A3A',14,10,1,30);R(c,'#8A8A8A',8,8,16,6);R(c,'#B8B8B8',8,8,16,2)},
 enxadaaco:c=>{R(c,'#5A3414',14,10,3,30);R(c,'#7A4A22',14,10,1,30);R(c,'#5A7AA8',8,8,16,6);R(c,'#A8C8F0',8,8,16,2)},
 facao:c=>{R(c,'#3A2412',10,30,10,6);R(c,'#5A3414',10,30,10,2);R(c,'#A8A8A8',18,10,6,24);R(c,'#E8E8E8',18,10,2,24);R(c,'#A8A8A8',20,8,4,3)},
 trado:c=>{R(c,'#5A3414',8,8,30,4);R(c,'#8A8A8A',21,12,4,24);for(let i=14;i<36;i+=4)R(c,'#C8C8C8',19,i,8,2);R(c,'#6A6A6A',22,36,2,4)},
 colar:c=>{for(let i=0;i<12;i++){const a=i/12*Math.PI*2;R(c,['#8A3A1A','#F2C230','#3A2A1A'][i%3],22+Math.round(Math.cos(a)*12),20+Math.round(Math.sin(a)*12),4,4)}},
 apito:c=>{R(c,'#C8A060',8,20,26,7);R(c,'#E8C880',8,20,26,2);R(c,'#3A2412',14,22,3,3);R(c,'#3A2412',22,22,3,3)},
 cajado:c=>{R(c,'#5A3A1A',20,4,4,40);for(let i=6;i<40;i+=6)R(c,'#3E8A34',16+(i%12?0:8),i,6,3);R(c,'#7AE0A0',19,2,6,4)}
};
{const df0=drawFerr;drawFerr=function(c,id){if(FERR_ICO[id]){c.save();FERR_ICO[id](c);c.restore();return}df0(c,id)}}
ITEM.colar={id:'colar',n:'Colar de sementes do Curupira',c:0,nv:1,t:'+20 de energia máxima.',cat:'ferr'};
ITEM.apito={id:'apito',n:'Apito de taquara',c:0,nv:1,t:'Os bichos da mata te protegem: os perigos cansam metade.',cat:'ferr'};
ITEM.cajado={id:'cajado',n:'Cajado de cipó',c:0,nv:1,t:'O mato fechado da mata primária não te deixa mais lento.',cat:'ferr'};

/* ---------- decorações especiais ---------- */
{const dd0=drawDecoViv;drawDecoViv=function(c,id,X,Y){const cx=X+8,gy=Y+15;
 if(id==='estatuacurupira'){R(c,'rgba(0,0,0,.2)',cx-7,gy-1,14,2);R(c,'#7A5A3A',cx-6,gy-4,12,4);R(c,'#9A7A50',cx-3,gy-16,6,12);R(c,'#7A5A3A',cx-3,gy-6,2,2);R(c,'#7A5A3A',cx+1,gy-6,2,2);
  R(c,'#B8542A',cx-4,gy-24,8,8);R(c,'#E8642A',cx-5,gy-27,3,4);R(c,'#F2C230',cx-1,gy-28,2,4);R(c,'#E8642A',cx+2,gy-27,3,4);R(c,'#3A2412',cx-2,gy-21,1,1);R(c,'#3A2412',cx+1,gy-21,1,1);R(c,'#4E9A3C',cx-4,gy-13,8,3);return}
 if(id==='arvoreninhos'){R(c,'rgba(0,0,0,.2)',cx-8,gy-1,16,2);R(c,'#6B4A32',cx-3,gy-26,6,26);R(c,'#4A3020',cx-3,gy-26,1,26);copa(c,cx,gy-30,9,5,'#4E8A3E','#2E6A30','#6FB04F');
  for(const [dx,dy] of [[-6,-28],[4,-31],[0,-24]]){R(c,'#8A6A3A',cx+dx,gy+dy,5,3);R(c,'#5A3A1A',cx+dx+1,gy+dy,3,1)}R(c,'#3A78C8',cx+4,gy-12,5,2);R(c,'#6A6A6A',cx+6,gy-10,1,10);return}
 dd0(c,id,X,Y)}}

/* ---------- cipós da mata primária ---------- */
function aplicarCipos(){const sc=SCN.primaria;if(!sc||!G)return;G.cipo=G.cipo||{};for(const k in G.cipo)if(G.dia-G.cipo[k]>10)delete G.cipo[k];
 sc.base=sc.baseOrig||(sc.baseOrig=sc.base);sc.base=sc.baseOrig.filter(o=>!(o.cid&&G.cipo[o.cid]!=null));sc.recalc()}
ACAO_OBJ.deco=o=>{if(o.tipo!=='cipo')return;if(!tem('facao'))return toast('Cipós fechando a passagem. Com um facão (Agropecuária, nível 3) dá para abrir caminho.',4000);
 if(!cansa(4))return;usar('facao');sfx('capina');burst(o.x*TS+8,o.y*TS,18,['#3A7A30','#4E9A3A','#4A3A20'],{tipo:'folha',up:40});G.cipo[o.cid]=G.dia;aplicarCipos();ganhaXP(2);toast('Caminho aberto. Os cipós voltam a crescer em uns 10 dias.')};
ROTULO_OBJ.deco=o=>o.tipo==='cipo'?(tem('facao')?'Cortar cipós com o facão':'Cipós fechando a passagem'):'';
{const du0=drawUso;drawUso=function(c,t){if(USO.tipo==='facao'){const p=px(),lado=G.dir==='left'?-1:1,k=1-USO.t/.6;c.save();c.translate(p.x,p.y-12);c.scale(lado,1);c.rotate(-1+k*2.4);R(c,'#3A2412',0,-1,4,2);R(c,'#D8D8D8',4,-1,10,2);c.restore();return}
 if(USO.tipo==='trado'){const p=px();R(c,'#5A3414',p.x+6,p.y-18,8,2);R(c,'#8A8A8A',p.x+9,p.y-16,2,12+Math.round(Math.sin(t*20))*1);return}du0(c,t)}}

/* ---------- a lenda do Curupira ---------- */
const LENDA=[
 {cena:'mata',x:14,y:16,b:'tatu',dir:1,t:'Tatu preso num laço',pede:'facao',txt:'Um tatu-galinha está preso num laço de caçador. Ele se debate, assustado.',ok:'Você corta o laço com o facão. O tatu corre para a toca e olha para trás antes de sumir.'},
 {cena:'restinga',x:30,y:8,b:'sabia',dir:-1,t:'Filhote fora do ninho',pede:null,txt:'Um filhote de sabiá caiu do ninho na moita. A mãe chama aflita do galho de cima.',ok:'Com cuidado, você devolve o filhote ao ninho. A mãe se acalma e começa a cantar.'},
 {cena:'primaria',x:12,y:9,b:'quati',dir:1,t:'Quati enroscado no cipó',pede:'facao',txt:'Um quati jovem enroscou a pata num emaranhado de cipó e não consegue sair.',ok:'Você corta o cipó devagar. O quati sobe numa árvore e solta um chiado, como quem agradece.'},
 {cena:'cerrado',x:24,y:16,b:'capivara',dir:-1,t:'Capivara com sede',pede:'agua',txt:'A seca baixou a vereda e uma capivara fraca não consegue chegar à água.',ok:'Você enche uma poça com o regador. A capivara bebe devagar e recupera o fôlego.'},
 {cena:'caatinga',x:20,y:18,b:'sagui',dir:1,t:'Sagui com fome',pede:'frutas',txt:'Um sagui-de-tufo-branco magrinho procura comida no galho seco.',ok:'Você deixa 3 frutas no galho. O sagui come tudo e some pelos lajedos, saltitando.'}
];
function lendaAtual(){const L=G&&G.lenda;if(!L||!L.ativo||L.fim)return null;return L.passo<LENDA.length?LENDA[L.passo]:'curupira'}
// Lugar livre (sem árvore nem pedra) para o bicho de cada passo, sorteado uma vez e guardado no save.
function lendaPos(i,cena){G.lenda.pos=G.lenda.pos||{};if(!G.lenda.pos[i]){const q=lugarLivre(SCN[cena],mulberry(777+i*31));G.lenda.pos[i]={x:Math.floor(q.x),y:Math.floor(q.y)}}return G.lenda.pos[i]}
OBJ_DIN.push(()=>{const p=lendaAtual();if(!p)return[];
 if(p==='curupira'){if(scene.nome!=='primaria'||G.hora<19*60)return[];const q=lendaPos('c','primaria');return[{k:'curupira',x:q.x,y:q.y,w:1,h:1,act:1}]}
 if(p.cena!==scene.nome)return[];const q=lendaPos(G.lenda.passo,p.cena);return[{k:'lenda',p,x:q.x,y:q.y,w:1,h:1,act:1}]});
DESENHO_OBJ.lenda=(c,o,t)=>{const p=o.p,x=o.x*TS+8,y=o.y*TS+14;drawBichoRaw(c,{k:p.b,x,y,dir:p.dir,pausa:1,fase:0},t);
 const by=y-26+Math.round(Math.sin(t*5)*1.5);R(c,'#6b4e08',x-4,by-1,9,12);R(c,'#F2C230',x-3,by,7,10);R(c,'#3A2412',x-1,by+1,2,5);R(c,'#3A2412',x-1,by+7,2,2)};
ROTULO_OBJ.lenda=o=>`Ajudar: ${o.p.t.toLowerCase()}`;
ACAO_OBJ.lenda=o=>{const p=o.p;
 const feito=()=>{G.lenda.passo++;ganhaXP(30);mudaRep(1,'cuidou de um bicho da mata');sfx('brilho');burst(o.x*TS+8,o.y*TS,20,['#F2C230','#FFFFFF','#7AE0A0'],{tipo:'brilho',g:-20,up:30,vida:1.4});
  const resta=LENDA.length-G.lenda.passo;sheet(p.t,`<p>${p.ok}</p><p class="sm dim">${resta>0?`Dizem que a mata observa quem cuida dos bichos. (${G.lenda.passo} de ${LENDA.length})`:'Um assobio fino corta a mata primária, vindo da clareira grande. Talvez à noite…'}</p>`,[{t:'Continuar',cls:'y',f:()=>fecharSheet()}])};
 let req='',pode=true;
 if(p.pede==='facao'){pode=tem('facao');req=pode?'':'Você precisa de um facão (Agropecuária, nível 3).'}
 if(p.pede==='agua'){pode=G.regador>0||G.equipe.rega;req=pode?'':'Você precisa trazer o regador com água.'}
 if(p.pede==='frutas'){pode=totalFrutas()>=3;req=pode?'':`Você precisa de 3 frutas na mochila (tem ${totalFrutas()}). Colha frutas de árvores frutíferas.`}
 sheet(p.t,`<p>${p.txt}</p>${req?`<p class="aviso">${req}</p>`:''}`,[{t:'Ajudar',cls:'y',dis:!pode,f:()=>{if(!cansa(4))return;if(p.pede==='agua'&&!G.equipe.rega)G.regador--;if(p.pede==='frutas')consumirFrutas(3);if(p.pede==='facao')usar('facao');feito()}},{t:'Agora não',f:()=>fecharSheet()}]);
};
// O Curupira: cabelo de fogo, corpo pequeno, pés virados para trás
DESENHO_OBJ.curupira=(c,o,t)=>{const x=o.x*TS+8,y=o.y*TS+15,f=Math.floor(t*8)%3;
 const g=c.createRadialGradient(x,y-12,2,x,y-12,26);g.addColorStop(0,'rgba(255,170,60,.35)');g.addColorStop(1,'rgba(255,170,60,0)');c.fillStyle=g;c.fillRect(x-26,y-38,52,52);
 R(c,'rgba(0,0,0,.25)',x-5,y-1,10,2);
 R(c,'#8A5A3A',x-3,y-5,2,4);R(c,'#8A5A3A',x+1,y-5,2,4);R(c,'#8A5A3A',x-1,y-2,3,2);R(c,'#8A5A3A',x+3,y-2,2,2); // pés para trás
 R(c,'#3E8A34',x-4,y-12,8,7);R(c,'#5AAE44',x-4,y-12,8,2);for(let i=0;i<4;i++)R(c,'#2E6A28',x-4+i*2,y-6,1,2); // saia de folhas
 R(c,'#9A6A44',x-3,y-16,6,4);R(c,'#9A6A44',x-5,y-15,2,5);R(c,'#9A6A44',x+3,y-15,2,5);
 R(c,'#A8754A',x-3,y-22,6,6);R(c,'#F2F2A0',x-2,y-20,1,1);R(c,'#F2F2A0',x+1,y-20,1,1);
 const fogo=[['#E8402A','#F2A030','#F8E080'],['#F2A030','#E8402A','#F8E080'],['#F8E080','#F2A030','#E8402A']][f];
 R(c,fogo[0],x-4,y-25,8,4);R(c,fogo[1],x-3,y-28,2,4);R(c,fogo[2],x,y-30,2,5);R(c,fogo[1],x+2,y-27,2,3);R(c,fogo[0],x-5,y-23,1,3);R(c,fogo[0],x+4,y-23,1,3);
 if(f===0)burst(x+rr(-4,4),y-28,1,['#F8E080','#F2A030'],{v0:4,v1:10,up:20,g:-30,vida:.6,tipo:'brilho'})};
ROTULO_OBJ.curupira=()=>'Falar com o guardião da mata';
ACAO_OBJ.curupira=()=>{sfx('magia');
 sheet('O Curupira',`<p>Um menino pequeno, de cabelo vermelho como fogo, está sentado numa raiz. Você repara nos pés: virados para trás. As pegadas dele apontam para o caminho oposto.</p>
 <p>"Eu vi você soltar o tatu, devolver o filhote, cuidar do quati, da capivara e do sagui. Quem protege a mata, a mata protege de volta."</p>
 <div class="card"><b>Presentes do Curupira</b><span class="sm">• Colar de sementes: +20 de energia máxima<br>• Apito de taquara: os perigos cansam metade<br>• Cajado de cipó: o mato fechado não te deixa mais lento<br>• No catálogo: Estátua do Curupira e Árvore dos ninhos</span></div>
 <p class="sm dim">Lenda do folclore brasileiro: o Curupira protege as matas e os bichos, e confunde caçadores com seus pés virados para trás.</p>`,
 [{t:'Agradecer',cls:'y',f:()=>{G.lenda.fim=G.dia+1;G.tem.colar=1;G.tem.apito=1;G.tem.cajado=1;G.dec.estatuacurupira=(G.dec.estatuacurupira||0)+1;ganhaXP(150);mudaRep(5,'encontro com o guardião da mata');log('Encontrou o Curupira na mata primária.','good');fecharSheet();toast('Você ganhou uma Estátua do Curupira para colocar no viveiro!',5000)}}])};
// A lenda começa quando o jogador entra pela primeira vez na mata primária.
function iniciarLenda(){if(!G||!G.lenda||G.lenda.ativo)return;G.lenda.ativo=true;
 sheet('Uma lenda da mata',`<p>Na entrada da mata fechada, um senhor de chapéu de palha descansa num tronco.</p><p>"Aqui é terra do Curupira, moço. Ele não aparece pra qualquer um, não. Só pra quem cuida dos bichos dele, em todo canto: na mata, na restinga, no cerrado e lá no sertão."</p><div class="card"><b>Missão: Guardião da mata</b><span class="sm">Ajude 5 bichos em diferentes regiões (marcados com <b>!</b> amarelo). Depois procure a clareira da mata primária à noite.</span></div>`,[{t:'Vou ajudar',cls:'y',f:()=>fecharSheet()}])}

/* ---------- cinto de ferramentas na mochila ---------- */
function htmlCinto(){const ids=['regador'].concat(LOJA.ferr.map(x=>x[0]).filter(id=>tem(id))).concat(['colar','apito','cajado'].filter(id=>tem(id)));
 return `<h3>Cinto de ferramentas</h3><div class="cinto">${ids.map(id=>id==='regador'?`<div class="ferr"><b>Regador</b><span class="sm">${G.regador}/${regMax()} cargas</span></div>`:`<div class="ferr" title="${esc(ITEM[id].t)}"><canvas class="itc" width="48" height="48" data-it="${id}"></canvas><span class="sm">${ITEM[id].n}</span></div>`).join('')}</div>${tem('enxada')?'':'<p class="sm dim">Sem enxada! Compre no catálogo (computador de casa).</p>'}`}

{const iz0=irZona;irZona=function(z,x,y,d){iz0(z,x,y,d);if(z==='primaria'&&G&&G.lenda&&!G.lenda.ativo&&G.flor&&G.flor.estado==='fim')setTimeout(()=>{if(document.getElementById('sheet').hidden)iniciarLenda();else setTimeout(iniciarLenda,2500)},400)}}
