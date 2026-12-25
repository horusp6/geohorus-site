"use strict";
/* ---------- a Comadre Florzinha e o comedouro dos bichos (versão 1.4.0) ----------
   Lenda nordestina: a Comadre Florzinha (ou Fulozinha) é um espírito da mata, uma menina de cabelos
   muito longos que protege os bichos, confunde caçadores e faz quem entra sem respeito andar em círculos.
   No jogo: na primeira visita à mata primária o jogador fica perdido (toda saída o traz de volta),
   vê um vulto correndo e precisa desarmar 5 armadilhas de caçador. Então ela aparece, agradece e dá
   sementes raras. Depois disso, um comedouro na entrada da mata aceita frutas e água: com ele abastecido,
   a coleta rende mais sementes naquele dia. Desenho original, inspirado só na lenda. */
const N_ARMADILHAS=5;
const TIPO_ARM=['Arapuca','Laço de arame','Gaiola de alçapão','Laço de corda','Arapuca'];
const florEstado=()=>G&&G.flor?G.flor.estado:null;
function posFlor(i){G.flor.pos=G.flor.pos||{};if(!G.flor.pos[i]){const q=lugarLivre(SCN.primaria,mulberry(9100+(typeof i==='number'?i*53:777)));G.flor.pos[i]={x:Math.floor(q.x),y:Math.floor(q.y)}}return G.flor.pos[i]}
function iniciarFlorzinha(){G.flor={estado:'perdido',arm:{},pos:{}};
 sheet('Mata fechada',`<p>As árvores aqui são tão altas que quase não entra luz. Você anda alguns passos, olha para trás… e já não reconhece o caminho.</p><p class="sm dim">Um assobio fino corta o silêncio, e some.</p>`,[{t:'Seguir em frente',cls:'y',f:()=>{fecharSheet();FZ.relance=1.4;sfx('magia')}}])}
// O vulto correndo no canto da tela
const FZ={relance:0};
OBJ_DIN.push(()=>{if(scene.nome!=='primaria'||!G.flor)return[];const r=[];
 if(FZ.relance>0){FZ.relance-=1/60;const k=1-FZ.relance/1.4;r.push({k:'florzinha',x:(camX+VW*(.75+k*.4))/TS,y:(camY+VH*.28)/TS,w:1,h:1,act:0,corre:1})}
 if(G.flor.estado==='perdido')for(let i=0;i<N_ARMADILHAS;i++){if(G.flor.arm[i])continue;const q=posFlor(i);r.push({k:'armadilha',i,x:q.x,y:q.y,w:1,h:1,act:1})}
 if(G.flor.estado==='chamada'){const q=posFlor('fz');r.push({k:'florzinha',x:q.x,y:q.y,w:1,h:1,act:1})}
 if(G.flor.estado==='fim'){const q=posOferenda();r.push({k:'oferenda',x:q.x,y:q.y,w:1,h:1,act:1})}
 return r});
DESENHO_OBJ.florzinha=(c,o,t)=>{const x=Math.round(o.x*TS)+8,y=Math.round(o.y*TS)+15,p=o.corre?Math.floor(t*14)%2:Math.floor(t*3)%2;
 if(!o.corre){const g=c.createRadialGradient(x,y-12,2,x,y-12,24);g.addColorStop(0,'rgba(200,255,200,.35)');g.addColorStop(1,'rgba(200,255,200,0)');c.fillStyle=g;c.fillRect(x-24,y-36,48,48)}
 R(c,'rgba(0,0,0,.2)',x-5,y-1,10,2);
 R(c,'#2A1A10',x-5,y-22,10,21);R(c,'#3A2418',x-6,y-16,2,15);R(c,'#3A2418',x+4,y-16,2,15); // cabelo até os pés
 R(c,'#6A4A2A',x-2,y-4,2,3+p);R(c,'#6A4A2A',x+1,y-4,2,3-p);
 R(c,'#4E9A3C',x-4,y-14,8,10);R(c,'#6CC24A',x-4,y-14,8,2);for(let i=0;i<4;i++)R(c,'#3A7A30',x-4+i*2,y-5,1,2); // vestido de folhas
 R(c,'#A8754A',x-3,y-20,6,6);R(c,'#2A1A10',x-3,y-21,6,2);R(c,'#1A1A1A',x-2,y-17,1,1);R(c,'#1A1A1A',x+1,y-17,1,1);
 R(c,'#F06A8A',x+2,y-22,3,3);R(c,'#FFF4B0',x+3,y-21,1,1);R(c,'#F2C230',x-4,y-21,2,2)}; // flores no cabelo
ROTULO_OBJ.florzinha=()=>'Falar com a menina da mata';
ACAO_OBJ.florzinha=o=>{if(o.corre)return;sfx('magia');
 const raras=['sassafras','imbuia','brauna','peroba','jacaranda','jequitiba','grumixama'].filter(s=>!G.colecao[s]).concat(['jequitiba','peroba']).slice(0,3);
 sheet('Comadre Florzinha',`<p>Uma menina pequena, de cabelos tão compridos que arrastam no chão, sai de trás de uma samambaia. Tem flores presas nos cabelos e os pés sujos de terra.</p>
 <p>"Eu vi você desarmar as armadilhas. Os caçadores botam essas coisas para pegar meus bichos. Quem cuida deles não se perde mais aqui."</p>
 <div class="card"><b>Presentes da Comadre Florzinha</b><span class="sm">• Sementes raras: ${raras.map(s=>SP[s].nome).join(', ')} (40 de cada, no galpão)<br>• Fita de cipó: a coleta na mata primária rende 10% mais<br>• Comedouro dos bichos na entrada da mata primária</span></div>
 <p class="sm dim">Lenda do Nordeste: a Comadre Florzinha (ou Fulozinha) protege a mata e os animais, assobia, trança a crina dos cavalos e faz os caçadores andarem em círculos.</p>`,
 [{t:'Agradecer',cls:'y',f:()=>{for(const s of raras)addLote({sp:s,fase:'sementes',qtd:40,viab:.92,matrizes:6});raras.forEach(s=>registrarColeta(s,true));G.tem.fita=1;G.flor.estado='fim';ganhaXP(120);mudaRep(4,'ajudou a Comadre Florzinha');log('A Comadre Florzinha agradeceu e mostrou o caminho de volta.','good');fecharSheet();toast('A mata clareia: o caminho de volta apareceu.',4500);sfx('nivel')}}])};
DESENHO_OBJ.armadilha=(c,o,t)=>{const X=o.x*TS,Y=o.y*TS,tp=o.i%3;
 if(tp===0){for(let i=0;i<5;i++){R(c,'#8A6A3A',X+2+i,Y+14-i*2,12-i*2,1)}R(c,'#5A3A1A',X+7,Y+4,1,10);R(c,'#C8A060',X+5,Y+13,6,1)}
 else if(tp===1){c.strokeStyle='#9A9A9A';c.lineWidth=1;c.beginPath();c.ellipse(X+8,Y+12,5,2,0,0,Math.PI*2);c.stroke();R(c,'#7A5A3A',X+13,Y+3,1,10);R(c,'#9A9A9A',X+8,Y+3,6,1)}
 else{R(c,'#6A4A2A',X+2,Y+6,12,9);for(let i=0;i<5;i++)R(c,'#2A1A0C',X+3+i*2,Y+7,1,7);R(c,'#8A6A3A',X+2,Y+5,12,1)}
 if(Math.floor(t*2)%2)R(c,'#E8402A',X+13,Y+1,2,2)};
ROTULO_OBJ.armadilha=o=>`Desarmar: ${TIPO_ARM[o.i].toLowerCase()}`;
ACAO_OBJ.armadilha=o=>{mgTiming({titulo:`Desarmar ${TIPO_ARM[o.i].toLowerCase()}`,info:'mata',instr:'Toque quando o marcador estiver na faixa verde para soltar a trava sem se machucar. 3 tentativas.',n:3,btn:'Soltar!'},hits=>{
  if(!cansa(3))return;if(hits<2){G.energia=Math.max(0,G.energia-6);sfx('machuca');toast('A trava fechou no seu dedo! −6 de energia. Tente de novo.',3000);return}
  G.flor.arm[o.i]=1;sfx('brilho');ganhaXP(10);const n=Object.keys(G.flor.arm).length;burst(o.x*TS+8,o.y*TS+8,14,['#C8A060','#FFFFFF'],{tipo:'brilho',up:30});
  if(n>=N_ARMADILHAS){G.flor.estado='chamada';const q=posFlor('fz');setTimeout(()=>{toast('Um assobio vem de perto… alguém está esperando por você.',5000);sfx('magia')},400)}else toast(`Armadilha desarmada (${n} de ${N_ARMADILHAS}).`)})};
// Perdido: toda saída da mata primária traz de volta para o mesmo lugar
{const sd=SCN.primaria.saidas[0],ir0=sd.ir;sd.ir=()=>{if(florEstado()==='perdido'||florEstado()==='chamada'){const n=Object.keys(G.flor.arm).length;G.px=8;G.py=15.6;G.dir='right';tremer(1.5,.3);
  toast(n<N_ARMADILHAS?`Você anda, anda… e volta para o mesmo lugar. Está perdido! (armadilhas desarmadas: ${n} de ${N_ARMADILHAS})`:'O caminho ainda não aparece. Procure quem assobiou.',4500);if(Math.random()<.5)FZ.relance=1.4;return}ir0()}}
{const pv0=podeViajar;podeViajar=function(z){if(scene&&scene.nome==='primaria'&&(florEstado()==='perdido'||florEstado()==='chamada'))return{ok:false,motivo:'Você está perdido na mata fechada: o mapa não ajuda aqui.'};return pv0(z)}}
// Primeira entrada na mata primária: a Florzinha vem antes da lenda do Curupira
{const iz0=irZona;irZona=function(z,x,y,d){if(z==='primaria'&&G&&!G.flor){iz0(z,x,y,d);setTimeout(iniciarFlorzinha,500);return}iz0(z,x,y,d)}}

/* ---------- comedouro dos bichos ---------- */
function posOferenda(){return{x:3,y:12}}
DESENHO_OBJ.oferenda=(c,o,t)=>{const X=o.x*TS,Y=o.y*TS,ok=G.oferenda===G.dia;R(c,'rgba(0,0,0,.2)',X,Y+14,18,3);R(c,'#6A4A2A',X+1,Y+8,14,6);R(c,'#8A6A3A',X+1,Y+8,14,2);
 if(ok){R(c,'#E8402A',X+3,Y+6,3,3);R(c,'#F2C230',X+7,Y+6,3,3);R(c,'#3A78C8',X+11,Y+7,3,2)}R(c,'#5A3A1A',X+7,Y-6,2,14);R(c,'#3E8A44',X+3,Y-9,10,4);if(ok&&Math.floor(t*2)%2)R(c,'#FFF4B0',X+15,Y,2,2)};
ROTULO_OBJ.oferenda=()=>G.oferenda===G.dia?'Comedouro dos bichos (abastecido hoje)':'Comedouro dos bichos: deixar frutas e água';
ACAO_OBJ.oferenda=()=>{if(G.oferenda===G.dia)return toast('Já tem frutas e água hoje. Os bichos agradecem.');
 const temAgua=G.regador>0||G.equipe.rega,temFr=totalFrutas()>=1;
 sheet('Comedouro dos bichos',`<p class="sm">Deixe 1 fruta e um pouco de água para os bichos antes de entrar. Dizem que a mata retribui: <b>a coleta de sementes rende 15% mais hoje</b>.</p>${!temFr?'<p class="aviso">Você precisa de uma fruta na mochila.</p>':''}${!temAgua?'<p class="aviso">Você precisa de água no regador.</p>':''}`,
  [{t:'Deixar fruta e água',cls:'y',dis:!temFr||!temAgua,f:()=>{consumirFrutas(1);if(!G.equipe.rega)G.regador--;G.oferenda=G.dia;sfx('brilho');burst(G.px*TS,G.py*TS-16,14,['#F2C230','#7AE0A0'],{tipo:'brilho',up:20,g:-10});ganhaXP(4);fecharSheet();toast('Um sabiá desce para beber. Sorte na coleta hoje!',4000)}}])};
{const cf=()=>tem('fita')&&scene&&scene.nome==='primaria'?1.1:1,sm0=sorteMult;sorteMult=function(){return sm0()*cf()}}
