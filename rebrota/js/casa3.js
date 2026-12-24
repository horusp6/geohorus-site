/* Rebrota 1.8 (prompt 6) — casa média e casa grande (cômodos novos com móveis próprios), laguinho natural no quintal
   reservado do terreno, e mais bioconstrução/construção verde na aba Arquitetura (bambu, superadobe, círculo de
   bananeiras, composteira, aquecedor solar de garrafa PET), com explicação e pontos de conforto. */

/* ===== casa média e casa grande ===== */
LOJA.comodos.push(['comodo_quarto2','Casa média: quarto de hóspedes e sala de jantar',8000,6,'Puxado nos fundos: um quarto para as visitas (ou para os bichos dormirem) e uma sala de jantar ligada à cozinha. A casa fica com dois andares de cômodos.'],
 ['comodo_grande','Casa grande: biblioteca e ateliê',15000,8,'Ala nova à direita do escritório: biblioteca com estante grande e ateliê com rede de descanso. Precisa da casa média e do escritório.']);
for(const [id,n,c,nv,t] of LOJA.comodos.slice(-2))ITEM[id]={id,n,c,nv,t,cat:'movel'};
LOJA.movel.push(['camahospede','Cama de hóspedes',600,6,'Quem dorme em casa com visita dorme mais tranquilo: +5 de descanso ao acordar. Fica no quarto de hóspedes.'],['mesajantar','Mesa de jantar',450,6,'Comer sentado à mesa dá +3 de alegria por refeição feita em casa. Fica na sala de jantar.'],['estantegrande','Estante grande',900,8,'Biblioteca de verdade: cada página nova do livro do saber dá +5 XP. Fica na biblioteca.'],['redecasa','Rede de descanso',250,8,'Deitar na rede depois do almoço: +15 de descanso, uma vez por dia. Fica no ateliê.']);
for(const id of ['camahospede','mesajantar','estantegrande','redecasa']){const x=LOJA.movel.find(x=>x[0]===id);ITEM[id]={id,n:x[1],c:x[2],nv:x[3],t:x[4],cat:'movel'}}
Object.assign(PRECISA_COMODO,{camahospede:'comodo_quarto2',mesajantar:'comodo_quarto2',estantegrande:'comodo_grande',redecasa:'comodo_grande'});
Object.assign(MOV,{camahospede:{w:2,h:3},mesajantar:{w:3,h:1},estantegrande:{w:3,h:2},redecasa:{w:3,h:1}});
SCN.casa.todos.push({k:'movel',m:'camahospede',item:'camahospede',x:2,y:9,w:2,h:3,act:1},{k:'movel',m:'mesajantar',item:'mesajantar',x:13,y:10,w:3,h:1,act:1},{k:'movel',m:'estantegrande',item:'estantegrande',x:26,y:1,w:3,h:2,act:1},{k:'movel',m:'redecasa',item:'redecasa',x:27,y:11,w:3,h:1,act:1});
// a casa cresce: 24×9 → 24×15 (média) → 36×15 (grande). As paredes e portas são refeitas em recalc.
function casaDims(){const media=tem('comodo_quarto2'),grande=media&&tem('comodo_grande');return {W:grande?36:24,H:media?15:9,media,grande}}
{const sc=SCN.casa;const r0=sc.recalc;sc.recalc=()=>{const {W,H,media,grande}=casaDims();if(sc.W!==W||sc.H!==H||!sc._dims){sc.W=W;sc.H=H;sc._dims=1;sc.solid=new Uint8Array(W*H)}
 const t=new Array(W*H);for(let y=0;y<H;y++)for(let x=0;x<W;x++){let c='F';if(x>=12&&x<=16&&y<8)c='Q';if(y<2)c='H';if(x===0||x===11||x===17||x===23||x===W-1)c='K';if(y===8&&media)c='H';/* parede interna com cara de parede (1.8.3) */if(y===H-1)c=(x===5||x===6)?'X':'K';if(media&&y>8&&y<H-1){if(x>=12&&x<=16)c='F';}t[y*W+x]=c}
 // portas entre cômodos
 if(tem('comodo_cozinha'))t[6*W+11]='Q';if(tem('comodo_escritorio'))t[6*W+17]='F';
 if(media){t[8*W+5]='F';t[8*W+6]='F';if(tem('comodo_cozinha')){t[8*W+14]='F'}t[11*W+11]='F';t[11*W+17]='F'/* 1.8.3: a sala dos fundos à direita não tinha porta */}
 if(grande){t[5*W+23]='F';if(media)t[11*W+23]='F';for(let y=9;y<H-1;y++)for(let x=24;x<W-1;x++)t[y*W+x]='F';t[8*W+29]='F';t[8*W+30]='F'/* 1.8.3: porta entre a biblioteca e o ateliê */}
 sc.t=t;sc.solid.fill(0);t.forEach((c,i)=>{if(c==='H'||c==='K')sc.solid[i]=1});for(const o of sc.objs)if(o.solid!==false)solidRect(sc,o)}}
{const ec0=entrarCasa;entrarCasa=function(){SCN.casa.recalc();ec0();G.py=SCN.casa.H-1.7;G.px=5.95}}
// cômodos à venda aparecem escuros, com placa
{const old=OBJ_DIN.length;}
OBJ_DIN.push(()=>{if(!scene||scene.nome!=='casa'||!G)return[];const r=[];const {media,grande}=casaDims();if(!media&&tem('comodo_escritorio'))r.push({k:'trancado',x:1,y:7,w:10,h:1,yo:-1,txt:'Casa média',so:1});return r});
{const dt0=DESENHO_OBJ.trancado;DESENHO_OBJ.trancado=(c,o)=>{if(!o.so)return dt0(c,o);const X=o.x*TS,Y=o.y*TS;R(c,'#C8884A',X+40,Y+2,76,12);R(c,'#5A3414',X+40,Y+2,76,1);c.font='7px Silkscreen, monospace';c.textAlign='center';c.fillStyle='#3A2412';c.fillText(o.txt.toUpperCase()+' À VENDA',X+78,Y+11)}}
// móveis novos: desenho e ações
{const dm0=drawMovelRaw;drawMovelRaw=function(c,m,X,Y){if(m==='camahospede'){R(c,'#7A4A22',X+1,Y+2,30,44);R(c,'#F4EFE0',X+3,Y+4,26,14);R(c,'#4E9A3C',X+3,Y+18,26,26);R(c,'#3E7A3A',X+3,Y+18,26,2);R(c,'#F4EFE0',X+6,Y+7,8,6);R(c,'#F4EFE0',X+18,Y+7,8,6);return}
 if(m==='mesajantar'){R(c,'#8A5A2A',X+2,Y+3,44,10);R(c,'#A86A34',X+2,Y+3,44,2);R(c,'#5A3414',X+4,Y+13,2,3);R(c,'#5A3414',X+42,Y+13,2,3);R(c,'#F4EFE0',X+8,Y+5,8,5);R(c,'#F4EFE0',X+32,Y+5,8,5);R(c,'#E8402A',X+22,Y+4,4,3);return}
 if(m==='estantegrande'){R(c,'#5A3414',X,Y-14,48,46);R(c,'#8A5A2A',X+2,Y-12,44,42);for(const yy of [Y-4,Y+8,Y+20]){R(c,'#5A3414',X+2,yy,44,3);for(let i=0;i<9;i++)R(c,['#C8302A','#3A78C8','#F2C230','#4E9A3C','#8A4AB0'][(i+yy)%5],X+4+i*5,yy-9,4,9)}return}
 if(m==='redecasa'){R(c,'#7A4A22',X+1,Y-8,2,24);R(c,'#7A4A22',X+45,Y-8,2,24);for(let i=0;i<40;i++){const yy=Y+4+Math.round(Math.sin(i/40*Math.PI)*6);R(c,i%6<3?'#E8842A':'#F2C230',X+4+i,yy,1,3)}R(c,'#F4EFE0',X+16,Y+6,16,2);return}
 return dm0(c,m,X,Y)}}
{const am0=acaoMovel;acaoMovel=function(o){if(o.m==='redecasa'){G.redeDia=G.redeDia??-1;if(G.redeDia===G.dia)return toast('Já descansou na rede hoje.');if(G.atr)atrAdd('descanso',15,1);G.redeDia=G.dia;passaTempo(30);sfx('coleta');toast('Meia hora na rede, ouvindo os passarinhos. +15 de descanso.',3500);return}
 if(o.m==='camahospede')return toast('Cama de hóspedes: dá +5 de descanso quando você acorda. Os pets dormem aqui.');if(o.m==='mesajantar')return toast('Mesa de jantar: +3 de alegria em cada refeição feita em casa.');if(o.m==='estantegrande')return abrirSaber();return am0(o)}}
{const d0=dormir;dormir=function(){const r=d0();if(G&&tem('camahospede')&&G.atr)G.atr.descanso=Math.min(100,G.atr.descanso+5);if(G&&temArq('aquecedorsolar'))G.energia=Math.min(enMax(),G.energia+3);return r}}
{const c0=cozinhar;cozinhar=function(id){const r=c0(id);if(G&&G.tem&&G.tem.mesajantar&&G.atr&&G.coz&&G.coz.feitas&&G.coz.feitas[id])atrAdd('alegria',3);return r}}
{const a0=aprendeu;aprendeu=function(k){const novo=G&&G.saber&&!G.saber[k]&&SABER[k];a0(k);if(novo&&tem('estantegrande'))ganhaXP(5)}}
// casa maior por fora: sobrado com janelas de cima
{const db0=drawBuilding;drawBuilding=function(c,o){db0(c,o);if(o.k!=='casa'||!G||!tem('comodo_quarto2'))return;const X=o.x*TS,Y=o.y*TS,W=o.w*TS,P=paleta(),barra=P.tel[0];
 R(c,'#F6F0E0',X+8,Y-10,W-16,12);R(c,'#8A6A3A',X+8,Y-10,1,12);R(c,'#8A6A3A',X+W-9,Y-10,1,12);R(c,barra,X+8,Y-11,W-16,1);for(const jx of [X+14,X+W/2-5,X+W-24]){R(c,barra,jx-1,Y-8,9,8);R(c,'#9AD8F0',jx,Y-7,7,6);R(c,barra,jx+3,Y-7,1,6)}
 const tel=temArq('telhacer')||((G.pinta||{}).telhado==='colonial')?['#C8783A','#A85A28']:P.tel;R(c,tel[0],X+4,Y-16,W-8,7);R(c,tel[1],X+4,Y-10,W-8,1);for(let i=X+6;i<X+W-6;i+=8)R(c,tel[1],i,Y-13,5,1);
 if(tem('comodo_grande')){R(c,'#F2C230',X+W-6,Y-6,3,3);R(c,'#F4EFE0',X+2,Y-4,4,6);R(c,'#F4EFE0',X+W-6,Y-2,4,4)}}}

/* ===== laguinho natural e bioconstrução (aba Arquitetura) ===== */
Object.assign(ARQ,{
 lago:{n:'Laguinho natural',c:2500,nv:5,pts:10,t:'Lago de água de chuva no quintal reservado do terreno, com margem de plantas aquáticas (taboa, aguapé, ninfeia) e sem cloro: sapos, libélulas e garças aparecem sozinhos. Esfria o ar em volta e vira berçário de bichos. Precisa do terreno novo.'},
 bambu:{n:'Estrutura de bambu',c:900,nv:4,pts:10,t:'Bambu (guadua, bambu-gigante) tratado cresce em 3 anos, é leve, forte e sequestra carbono. Pergolado e varanda de bambu sombreiam e ventilam. Bioconstrução que vem da Ásia e da América Latina.'},
 superadobe:{n:'Paredes de superadobe',c:1400,nv:5,pts:12,t:'Sacos longos cheios de terra, empilhados em espiral e socados: paredes grossas, redondas, fresquinhas, que o arquiteto Nader Khalili criou para abrigos. Terra do próprio lugar, quase sem cimento.'},
 fossabananeira:{n:'Círculo de bananeiras',c:500,nv:3,pts:6,t:'A água cinza (pia, chuveiro, tanque) vai para uma vala com galhos e bananeiras em volta: as raízes bebem e filtram tudo. Sem esgoto no rio, com banana de brinde. A cada 5 dias rende um húmus para o viveiro.'},
 composteira:{n:'Composteira',c:350,nv:2,pts:5,t:'Restos de comida e folhas viram húmus em 60 dias com minhocas. Metade do lixo de uma casa é orgânico; na composteira ele vira adubo para as mudas. A cada 4 dias rende um húmus.'},
 aquecedorsolar:{n:'Aquecedor solar de garrafa PET',c:400,nv:3,pts:8,t:'Garrafas PET e caixinhas de leite viram um coletor que esquenta a água do banho com o sol, sem energia elétrica. Invenção do brasileiro José Alano, do Paraná, de domínio público. Banho quente de manhã: +3 de energia ao acordar.'}});
for(const id of ['lago','bambu','superadobe','fossabananeira','composteira','aquecedorsolar'])ITEM['arq_'+id]={id:'arq_'+id,n:ARQ[id].n,c:ARQ[id].c,nv:ARQ[id].nv,t:ARQ[id].t,cat:'arq'};
SABER.arquitetura.pags=[`<p>Antes do ar-condicionado, as casas do Brasil já sabiam se defender do calor. São os <b>elementos tradicionais de adaptação tropical</b> e a <b>bioconstrução</b>:</p><ul class="sm">${Object.values(ARQ).map(a=>`<li><b>${a.n}:</b> ${a.t.split('.').slice(0,1).join('.')}.</li>`).join('')}</ul><p class="sm dim">No computador de casa, aba Arquitetura, cada reforma soma pontos de conforto e muda a casa vista de fora.</p>`];
// o lago só com o terreno
{const al0=abrirLoja;abrirLoja=function(tab){al0(tab);if(lTab!=='arquitetura')return;const sh=document.getElementById('sheet');if(sh.hidden)return;const b=sh.querySelector('[data-fn=arq][data-k=lago]');if(b&&!(G.terreno&&G.terreno.achou)){b.disabled=true;b.textContent='Precisa achar o terreno novo'}const a0=SHEETFN.arq;SHEETFN.arq=ds=>{if(ds.k==='lago'&&!(G.terreno&&G.terreno.achou))return toast('O laguinho fica no quintal do terreno novo. Ache o portão primeiro.');a0(ds);if(ds.k==='lago'&&temArq('lago')){aplicarLago();OUT.clear()}}}}
function aplicarLago(){const sc=SCN.terreno;if(!sc)return;const W=sc.W,ok=temArq('lago');for(let y=11;y<=17;y++)for(let x=2;x<=10;x++){const dx=x-6,dy=(y-14)*1.3,d=Math.hypot(dx,dy);let c='g';if(ok){if(d<2.6)c='w';else if(d<3.8)c='B'}if(sc.t[y*W+x]!==c)sc.t[y*W+x]=c}sc.recalc&&sc.recalc()}
{const g0=garantirExtra;garantirExtra=function(){g0();aplicarLago();G.bioDia=G.bioDia||{}}}
{const dpa=drawPradArea;drawPradArea=function(c,t){dpa(c,t);if(!scene||scene.nome!=='terreno'||!G)return;if(temArq('lago')&&!SCN.terreno.t.includes('w')){aplicarLago();buildBg()}if(!temArq('lago'))return;
 const cx=6*TS+8,cy=14*TS+8;for(let i=0;i<6;i++){const a=i*1.05+t*.2,x=cx+Math.cos(a)*40,y=cy+Math.sin(a)*26;R(c,'#3E8A44',x-3,y-1,6,2);R(c,'#4E9A3C',x-2,y-2,4,1);if(i%2)R(c,'#F06A8A',x-1,y-3,2,2)}
 for(let i=0;i<3;i++){const x=cx-30+i*30,y=cy+34+(i%2)*6;R(c,'#4E9A3C',x,y,5,3);R(c,'#2A2A2A',x+1,y,1,1);R(c,'#2A2A2A',x+3,y,1,1);if(Math.floor(t*2+i)%4===0)R(c,'#4E9A3C',x+1,y-2,3,2)}
 for(let i=0;i<2;i++){const a=t*1.5+i*3,x=cx+Math.cos(a*.7)*36,y=cy-20+Math.sin(a)*10;R(c,'#3A78C8',x-3,y,7,1);R(c,'#8AC8F0',x-2,y-1,2,1);R(c,'#8AC8F0',x+1,y-1,2,1)}
 for(let i=0;i<4;i++){const x=cx-20+i*14,y=cy-4+(i%2)*8;blob(c,x,y,3,2,'#6AB04A');if(i%2)R(c,'#F4EFE0',x-1,y-2,2,2)}}}
{const u0=updateGente;updateGente=function(dt){u0(dt);if(!G||!scene||scene.nome!=='terreno'||!temArq('lago'))return;if(typeof BICHO!=='undefined'&&BICHOS.garca&&!BICHOS.garca.cenas.terreno)BICHOS.garca.cenas.terreno=3}}
{const nd0=novoDiaExtra;novoDiaExtra=function(msgs){nd0(msgs);if(!G)return;G.bioDia=G.bioDia||{};if(temArq('composteira')&&G.dia%4===0){if(guardarItem('ad_humus',1))msgs.push('Composteira: um saco de húmus pronto (na mochila).')}if(temArq('fossabananeira')&&G.dia%5===0){if(guardarItem('ad_humus',1))msgs.push('Círculo de bananeiras: a terra em volta virou húmus (um saco na mochila).')}if(temArq('lago')&&G.atr){G.atr.alegria=Math.min(100,G.atr.alegria+1)}}}
// bioconstrução vista de fora
{const db0=drawBuilding;drawBuilding=function(c,o){db0(c,o);if(o.k!=='casa'||!G)return;const X=o.x*TS,Y=o.y*TS,W=o.w*TS,Hh=o.h*TS;
 if(temArq('bambu')){for(const px of [X-4,X+W+2]){R(c,'#C8B860',px,Y+Hh-18,3,18);R(c,'#A89848',px,Y+Hh-12,3,1);R(c,'#A89848',px,Y+Hh-6,3,1)}R(c,'#C8B860',X-4,Y+Hh-18,W+9,2)}
 if(temArq('superadobe')){R(c,'#C8A070',X+1,Y+18,W-2,Hh-24);for(let j=Y+20;j<Y+Hh-6;j+=4)R(c,'#B89060',X+1,j,W-2,1);blob(c,X+W/2,Y+16,W/2-2,6,'#C8A070')}
 if(temArq('aquecedorsolar')){R(c,'#2A2A2A',X+W-30,Y+4,16,8);for(let i=0;i<4;i++)R(c,'#C8E8F8',X+W-29+i*4,Y+5,3,6);R(c,'#8A8A8A',X+W-22,Y+12,2,6)}
 if(temArq('composteira')){R(c,'#5A3414',X+W+3,Y+Hh-8,8,8);R(c,'#3A2412',X+W+3,Y+Hh-9,8,1);R(c,'#4E9A3C',X+W+5,Y+Hh-11,4,3)}
 if(temArq('fossabananeira')){for(let i=0;i<3;i++){const bx=X-8+i*3,by=Y+Hh+2+(i%2)*2;R(c,'#5AA048',bx,by-8,2,8);R(c,'#6AB050',bx-3,by-9,4,3);R(c,'#6AB050',bx+1,by-10,4,3)}}}}
