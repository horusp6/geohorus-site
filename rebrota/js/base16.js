"use strict";
/* ---------- base da versão 1.6.0 ----------
   1) Ferramentas no estilo Stardew Valley: uma ferramenta fica EQUIPADA (barra de ferramentas embaixo da tela,
      teclas 1 a 9 ou toque). O botão A continua sendo "agir/conversar"; o botão F (tecla X ou F) USA a ferramenta
      equipada no que está na sua frente: regador rega, enxada capina/abre canteiro, cavadeira cava, facão corta,
      tesoura de campo coleta espécime, rede pega inseto, lupa abre a ficha.
      Outros arquivos registram usos novos em FERR_USO[id]=(alvo)=>true|false.
   2) Ícones desenhados para todos os itens da mochila (sementes, frutas, flores, adubos, comida, espécimes...).
   3) Botão 👁 no celular: esconde objetivo, rótulos do mapa, balões "?" e a barra de dicas.
   4) Compras só no computador de casa ou com vendedores: o mercadinho saiu da mochila (foi para a vila),
      as melhorias saíram da Gestão (foram para o computador) e as decorações precisam ser compradas antes de colocar. */

/* ===== ferramenta equipada ===== */
const FERR_USO={};
const FERR_EQUIP=['regador','enxada','enxadaaco','cavadeira','motocoveadora','facao','rocadeira','tesoura','tesouracampo','rede','lupa','trado','peneira','trator'];
const ferrPossui=()=>FERR_EQUIP.filter(id=>id==='regador'||tem(id));
function ferrEquipada(){if(!G)return null;if(G.ferrEq&&(G.ferrEq==='regador'||tem(G.ferrEq)))return G.ferrEq;return null}
function equipar(id){if(!G)return;if(id&&id!=='regador'&&!tem(id))return;G.ferrEq=id;hotbar();if(id){const n=id==='regador'?'Regador':ITEM[id]?ITEM[id].n:id;toast(`Equipou: ${n}. Aperte F (ou X) para usar.`,2000);sfx('pop')}}
function alvoFrente(){const v=DIRV[G.dir],fx=Math.floor(G.px+v[0]*.9),fy=Math.floor(G.py-.3+v[1]*.9);return{x:fx,y:fy}}
// algumas ferramentas preferem um tipo de alvo (a rede pega o inseto mesmo com uma bancada ao lado)
const FERR_ALVO={rede:['inseto']};
function alvoPara(kinds){const fx=G.px+DIRV[G.dir][0]*.7,fy=G.py-.3+DIRV[G.dir][1]*.7;let best=null,bd=1e9;
 for(const o of objsDinamicos()){if(!o.act||!kinds.includes(o.k))continue;for(const [px,py,w] of [[fx,fy,1],[G.px,G.py-.3,1.4]]){const dx=Math.max(o.x-px,0,px-(o.x+o.w)),dy=Math.max(o.y-py,0,py-(o.y+o.h));const d=Math.hypot(dx,dy)*w;if(d<1&&d<bd){bd=d;best=o}}}return best}
function usarFerramenta(){if(paused||!G||G.fim)return;const id=ferrEquipada();if(!id)return toast('Nenhuma ferramenta equipada. Escolha uma na barra embaixo (teclas 1 a 9).',2500);
 const o=(FERR_ALVO[id]&&alvoPara(FERR_ALVO[id]))||alvoAtual;const fn=FERR_USO[id];if(fn&&fn(o)===true)return;
 // usos padrão
 if(id==='regador'){if(o&&o.k==='slot'){const s=G.slots[o.a][o.i];if(!s.on||s.lote==null)return toast('Nada para regar aqui.');if(G.regador<=0)return toast('Regador vazio: encha na torneira.');return regar(o,s)}if(o&&o.k==='torneira')return agir();return toast('Aponte o regador para um lote.')}
 if(id==='enxada'||id==='enxadaaco'||id==='trator'){if(o&&o.k==='mato')return ACAO_OBJ.mato(o);if(o&&o.k==='errada')return ACAO_OBJ.errada(o);if(o&&o.k==='agrotile')return ACAO_OBJ.agrotile(o);if(o&&o.k==='slot'&&G.slots[o.a][o.i].formiga){usar('enxada');return agirSlot(o)}return toast('Nada para capinar na sua frente.')}
 if(id==='rocadeira'){if(o&&o.k==='mato')return ACAO_OBJ.mato(o);return toast('A roçadeira é para o capim alto dos projetos.')}
 if(id==='cavadeira'||id==='motocoveadora'){if(o&&o.k==='cova')return ACAO_OBJ.cova(o);return toast('Nenhuma cova marcada na sua frente.')}
 if(id==='facao'){if(o&&o.k==='deco'&&o.tipo==='cipo')return ACAO_OBJ.deco(o);if(o&&o.k==='agro')return abrirAgro(o);return toast('O facão corta cipós e poda a agrofloresta.')}
 if(id==='trado'){if(o&&o.k==='diag')return ACAO_OBJ.diag(o);return toast('O trado tira amostras de solo nas placas de diagnóstico dos projetos.')}
 if(id==='lupa'){if(o&&typeof abrirFicha==='function')return abrirFicha(o)||toast('Nada para examinar aqui.');return toast('Chegue perto de uma planta ou de um bicho.')}
 if(id==='peneira')return toast('A peneira é usada no galpão, no beneficiamento.');
 toast('Essa ferramenta não serve aqui.')}
// barra de ferramentas
function hotbar(){let hb=document.getElementById('hotbar');if(!hb){hb=document.createElement('div');hb.id='hotbar';document.body.appendChild(hb)}if(!G){hb.hidden=true;return}hb.hidden=false;
 const ids=ferrPossui(),eq=ferrEquipada();
 hb.innerHTML=ids.slice(0,9).map((id,i)=>`<button data-eq="${id}" class="${eq===id?'on':''}" title="${id==='regador'?'Regador':ITEM[id]?ITEM[id].n:id}"><canvas class="itc" width="48" height="48" data-it="${id}"></canvas><span>${i+1}</span>${id==='regador'?`<i>${G.regador}/${regMax()}</i>`:''}</button>`).join('')+`<button data-eq="" class="${eq?'':'on'}" title="Mãos livres">✋<span>0</span></button>`;
 hb.querySelectorAll('canvas.itc').forEach(cn=>{if(cn.dataset.it==='regador'){const c=cn.getContext('2d');c.imageSmoothingEnabled=false;R(c,'#4F8FD0',10,16,22,22);R(c,'#7AB0E8',10,16,22,4);R(c,'#4F8FD0',30,12,10,4);R(c,'#3A6AA0',36,8,6,4);R(c,'#7AB0E8',14,10,14,4)}else pintaItem(cn)});
 hb.onclick=e=>{const b=e.target.closest('button');if(!b)return;equipar(b.dataset.eq||null)}}
{const h0=hud;hud=function(){h0();const hb=document.getElementById('hotbar');if(!hb||hb.hidden!==!G)hotbar();else if(G&&ferrEquipada()==='regador'){const i=hb.querySelector('[data-eq=regador] i');if(i&&i.className!=='wb'&&i.textContent!==`${G.regador}/${regMax()}`)i.textContent=`${G.regador}/${regMax()}`;if(i&&i.className==='wb'){const bb=i.querySelector('b'),h=Math.round(G.regador/regMax()*100)+'%';if(bb&&bb.style.height!==h)bb.style.height=h}}}}
addEventListener('keydown',e=>{if(!G||paused||!document.getElementById('sheet').hidden||!document.getElementById('mg').hidden||!document.getElementById('info').hidden)return;
 const k=e.key;if(k==='x'||k==='X'||k==='f'||k==='F'){e.preventDefault();usarFerramenta()}
 else if(k>='0'&&k<='9'){const n=+k;if(n===0)equipar(null);else{const ids=ferrPossui();if(ids[n-1])equipar(ids[n-1])}}});
// botão F no celular, ao lado do A
{const ctrl=document.querySelector('#ctrl .actb');if(ctrl){const b=document.createElement('button');b.id='bFerr';b.setAttribute('aria-label','Usar ferramenta');b.textContent='F';ctrl.insertBefore(b,document.getElementById('bAct'));b.addEventListener('click',()=>usarFerramenta())}}
// o cinto da mochila deixa equipar
{const hc0=htmlCinto;htmlCinto=function(){const h=hc0();const eq=ferrEquipada();return h.replace('<h3>Cinto de ferramentas</h3>',`<h3>Cinto de ferramentas</h3><p class="sm dim">Ferramenta equipada: <b>${eq?(eq==='regador'?'Regador':ITEM[eq].n):'nenhuma'}</b>. Toque numa ferramenta para equipar; no jogo, aperte F (ou X) para usar no que estiver na sua frente.</p>`).replace(/<div class="ferr"/g,'<div class="ferr eqc"')}}
{const am0=abrirMochila;abrirMochila=function(){am0();const sh=document.getElementById('sheet');sh.querySelectorAll('.cinto .ferr').forEach(d=>{const cn=d.querySelector('canvas');const id=cn?cn.dataset.it:'regador';if(!FERR_EQUIP.includes(id))return;d.style.cursor='pointer';if(ferrEquipada()===id)d.classList.add('on');d.onclick=ev=>{ev.stopPropagation();equipar(id);abrirMochila()}})}}

/* ===== ícones da mochila ===== */
const BOLSA_ICO={
 marmita:c=>{R(c,'#C8C8C8',2,5,10,7);R(c,'#E8E8E8',2,5,10,1);R(c,'#F2C230',4,7,3,3);R(c,'#8A4A2A',8,7,2,3)},
 rapadura:c=>{R(c,'#8A5A2A',3,4,8,6);R(c,'#B07A40',3,4,8,2);R(c,'#6A3A1A',3,9,8,1)},
 mel:c=>{R(c,'#F2A030',4,5,6,7);R(c,'#5A3414',3,3,8,2);R(c,'#FFD070',5,6,2,2)},
 isca:c=>{R(c,'#5A4A3A',3,4,8,7);R(c,'#8A7A6A',3,4,8,1);R(c,'#D8402A',5,6,4,3)},
 peixe:c=>{R(c,'#C8A060',3,6,8,3);R(c,'#A08040',10,5,2,5);R(c,'#F4EFE0',4,7,1,1)},
 paoqueijo:c=>{R(c,'#E8C870',3,4,8,7);R(c,'#F8E0A0',4,4,6,2)},
 cafe:c=>{R(c,'#3A2A1A',4,2,6,10);R(c,'#8A5A2A',4,4,6,2);R(c,'#F4EFE0',4,8,6,1)},
 fruta:c=>{R(c,'#D8402A',3,5,5,5);R(c,'#F2C230',8,6,4,4);R(c,'#4E9A3C',5,3,2,2)},
 almoco:c=>{R(c,'#E8E8E8',2,6,10,5);R(c,'#F4EFE0',3,5,8,2);R(c,'#8A4A2A',4,7,2,2);R(c,'#F2C230',7,7,3,2)},
 suco:c=>{R(c,'#F4EFE0',4,2,6,2);R(c,'#F2A030',4,4,6,8);R(c,'#FFD070',5,5,1,5)},
 ovo:c=>{R(c,'#F4EFE0',5,3,4,7);R(c,'#F4EFE0',4,5,6,4);R(c,'#FFFFFF',6,4,1,2)},
 adverde:c=>{R(c,'#C8B890',3,4,8,8);R(c,'#4E9A3C',5,6,4,3);R(c,'#8A6A3A',5,9,4,1)},
 cano:c=>{R(c,'#E8E8E8',2,6,10,3);R(c,'#B0B0B0',2,8,10,1);R(c,'#E8E8E8',10,4,2,7)},
 aspersor:c=>{R(c,'#5A5A5A',6,6,2,6);R(c,'#8A8A8A',4,5,6,2);R(c,'#9AD0F0',2,2,2,2);R(c,'#9AD0F0',10,2,2,2);R(c,'#9AD0F0',6,1,2,2)},
 racao:c=>{R(c,'#D8402A',3,3,8,9);R(c,'#F4EFE0',4,4,6,3);R(c,'#F2C230',5,8,4,2)},
 ica:c=>{R(c,'#5A3A1A',4,6,6,3);R(c,'#3A2412',9,5,3,2);R(c,'#8A6A4A',2,5,2,3);R(c,'rgba(200,220,255,.6)',6,2,4,4);R(c,'rgba(200,220,255,.6)',10,3,3,3)}};
function pintaBolsa(cn){const k=cn.dataset.bi,c=cn.getContext('2d');c.imageSmoothingEnabled=false;c.clearRect(0,0,14,14);
 if(BOLSA_ICO[k])return BOLSA_ICO[k](c);
 if(k.startsWith('ad_')){R(c,'#E8E0C0',3,3,8,9);R(c,'#C8B890',3,3,8,2);R(c,{ad_esterco:'#6A4A2A',ad_humus:'#3A2412',ad_npk:'#4F8FD0',ad_bokashi:'#8A7A40',ad_lento:'#4E9A3C'}[k]||'#8A6A3A',5,6,4,4);return}
 if(k.startsWith('m_')){const F=FLORES[k.slice(2)];R(c,'#4E9A3C',6,7,2,6);R(c,'#3A7A2A',4,9,2,2);R(c,F?F.cor:'#F06A8A',4,3,6,5);R(c,'#F2E070',6,5,2,2);return}
 if(k.startsWith('r_')){const s=k.slice(2),cor={feijao:'#8A3A2A',milho:'#F2C230',abobora:'#E8842A',mandioca:'#C8B080',abacaxi:'#F2C230',mamao:'#F2A030',banana:'#F2D040',cafe:'#C8302A'}[s]||'#6AB04A';R(c,cor,3,4,8,7);R(c,'#4E9A3C',5,2,4,2);return}
 if(k.startsWith('f_')){const s=k.slice(2),d=SP[s];R(c,d?d.fr:'#D8402A',3,4,8,8);R(c,'rgba(255,255,255,.4)',4,5,2,1);R(c,'#4E9A3C',6,2,2,2);return}
 if(k.startsWith('esp_')){R(c,'#F4EFE0',2,1,10,12);R(c,'#C8B890',2,1,10,1);const s=k.slice(4),f=(FOLHA[s]||['','#3E8A44'])[1];R(c,f,4,4,6,5);R(c,'#3A7A2A',6,9,2,3);return}
 if(k.startsWith('ins_')){R(c,'#3A2A1A',5,5,4,6);R(c,'#5A4A3A',3,4,8,2);R(c,'#5A4A3A',2,8,2,1);R(c,'#5A4A3A',10,8,2,1);R(c,'#F2C230',6,3,2,1);return}
 if(k.startsWith('fg_')){R(c,'#E8D0A0',6,7,2,6);R(c,'#C8602A',3,3,8,5);R(c,'#F4EFE0',5,4,2,1);return}
 R(c,'#8A6A4A',4,4,6,6)}
abrirMochila=function(){
 if(!G||G.fim||!document.getElementById('mg').hidden)return;
 const cap=capMochila(),uso=usoMochila(),fr=frutosNaMochila(),its=Object.entries(G.bolsa).filter(([k,n])=>n>0&&BOLSA[k]);
 SHEETFN.usar=ds=>{const k=ds.k,B=BOLSA[k];if(!(G.bolsa[k]>0))return;
  if(B.usar)return B.usar(k);
  if(B.fruta&&typeof comerFruta==='function'){comerFruta(k);return abrirMochila()}
  if(B.podre&&typeof tirarSementes==='function'){tirarSementes(k);return abrirMochila()}
  if(B.en){G.bolsa[k]--;G.energia=Math.min(enMax(),G.energia+B.en);sfx('comer');juiceTexto(`+${B.en} energia`,'#6CC24A');toast(`${B.n}: +${B.en} de energia.`);hud();return abrirMochila()}
  if(k==='isca'){const s=Object.values(G.slots).flat().find(s=>s.formiga);if(!s)return toast('Nenhum lote com formigas agora.');s.formiga=false;G.bolsa.isca--;ganhaXP(3);toast('Isca aplicada: o formigueiro foi controlado.');return abrirMochila()}};
 SHEETFN.comerF=ds=>{if(typeof comerFruta==='function')comerFruta(ds.k);abrirMochila()};SHEETFN.sementesP=ds=>{if(typeof tirarSementes==='function')tirarSementes(ds.k);abrirMochila()};
 SHEETFN.jogar=ds=>{const k=ds.k;if(G.bolsa[k]>0){G.bolsa[k]--;abrirMochila()}};
 SHEETFN.caixaV=ds=>{if(typeof porNaCaixa==='function')porNaCaixa(ds.k,+ds.n||1);abrirMochila()};
 const cel=[];
 for(const l of fr)cel.push(`<div class="slotm cheio">${ico('fruto',l.sp)}<b>${SP[l.sp].nome}</b><span class="sm">frutos · ${fmt(l.qtd)} sementes</span></div>`);
 for(const [k,n] of its){const B=BOLSA[k];for(let i=0;i<Math.ceil(n/B.pilha);i++){const q=Math.min(B.pilha,n-i*B.pilha);
  cel.push(`<div class="slotm cheio"><canvas class="bic" width="14" height="14" data-bi="${k}"></canvas><b>${B.n} ×${q}</b><span class="sm">${B.t}</span><div class="row">${B.en||k==='isca'||B.usar||B.fruta||B.podre?`<button data-fn="usar" data-k="${k}">${B.usar?(B.btn||'Usar'):k==='isca'?'Usar':B.podre?'Tirar sementes':'Comer'}</button>`:''}${B.venda?`<button data-fn="caixaV" data-k="${k}" data-n="${q}">Pôr na caixa de vendas (${brl(B.venda)} cada)</button>`:''}<button class="r" data-fn="jogar" data-k="${k}">Jogar fora</button></div></div>`)}}
 while(cel.length<cap)cel.push('<div class="slotm"><span class="dim sm">vazio</span></div>');
 const prox=[[Math.ceil(G.nivel/3)*3+1,'nível']].filter(([n])=>n<=NVMAX);
 sheet(`Mochila · ${uso}/${cap}`,`<p class="sm dim">Frutos coletados ficam na mochila até você abrir o galpão. Cada espécie ocupa um espaço. ${tem('caixatermica')?'A caixa térmica protege as sementes que não podem secar.':'Sementes que não podem secar perdem força se passarem a noite na mochila.'}</p>
 ${htmlCinto()}
 <h3>Bolsa (${uso}/${cap} espaços)</h3><div class="mochila">${cel.join('')}</div>
 <p class="sm">Mais espaço: +1 a cada 3 níveis${prox.length?` (próximo no nível ${prox[0][0]})`:''}, e na Agropecuária: Bornal (+1), Cesto de taquara (+2), Mochila de campo (+3), Caixa térmica (+2). A Caminhonete dá +4.</p>
 <p class="sm dim">Comida, isca e insumos: no mercadinho da vila ou na Agropecuária. Sacos e vasos no galpão: ${fmt(G.estoque.saco||0)} sacos de 5 L e ${fmt(G.estoque.vaso||0)} vasos de 50 L.</p>`);
 const sh=document.getElementById('sheet');paintIcons(sh);sh.querySelectorAll('canvas.bic').forEach(pintaBolsa);
 sh.querySelectorAll('.cinto .ferr').forEach(d=>{const cn=d.querySelector('canvas');const id=cn?cn.dataset.it:'regador';if(!FERR_EQUIP.includes(id))return;d.style.cursor='pointer';if(ferrEquipada()===id)d.classList.add('on');d.onclick=ev=>{ev.stopPropagation();equipar(id);abrirMochila()}})};
// ícones também em qualquer painel que use a classe bic
{const pi0=paintIcons;paintIcons=function(root){pi0(root);(root||document).querySelectorAll('canvas.bic').forEach(pintaBolsa)}}
const bico=k=>`<canvas class="bic" width="14" height="14" data-bi="${k}"></canvas>`;

/* ===== esconder a interface no celular ===== */
{const hud0=document.querySelector('#hud .hrow');if(hud0){const b=document.createElement('button');b.id='bOlho';b.textContent='👁';b.setAttribute('aria-label','Esconder ou mostrar a interface');b.title='Esconder/mostrar objetivos, rótulos e dicas';hud0.appendChild(b);
 b.onclick=()=>{document.body.classList.toggle('limpo');const on=document.body.classList.contains('limpo');try{localStorage.setItem('viveiro-limpo',on?'1':'')}catch(e){}toast(on?'Tela limpa: objetivos, rótulos e balões escondidos. Toque no olho para voltar.':'Interface completa.',2500)};
 try{if(localStorage.getItem('viveiro-limpo'))document.body.classList.add('limpo')}catch(e){}}}
const telaLimpa=()=>document.body.classList.contains('limpo');
// rótulos do mapa e balões "?" não são desenhados com a tela limpa
{const bb0=buildBg;buildBg=function(){if(!telaLimpa())return bb0();const sc=scene,l=sc.labels;sc.labels=[];try{bb0()}finally{sc.labels=l}}}
{let ultLimpo=null;const up0=update;update=function(dt){up0(dt);const l=telaLimpa();if(ultLimpo!==null&&ultLimpo!==l&&scene)buildBg();ultLimpo=l}}

/* ===== compras só no computador ou com vendedores ===== */
// melhorias do viveiro saem da Gestão e vão para o computador (catálogo)
{const gl0=GT.loja;GT.loja=function(){return `<p class="sm dim">Decorações, móveis, cômodos, pets e <b>melhorias do viveiro</b> são comprados no <b>computador de casa</b>. Ferramentas, adubos, insumos e irrigação, na <b>Agropecuária Semear</b>, na vila. Comida e isca, no <b>mercadinho</b> da vila.</p><h3>Melhorias instaladas</h3><div class="grid">${Object.entries(UPG).map(([k,u])=>`<div class="card"><h3>${u.n}</h3><p class="sm">${u.t}</p>${G.up[k]?'<span class="tag g">Instalada</span>':'<span class="tag">Não comprada</span>'}</div>`).join('')}</div>`}}
{const al0=abrirLoja;abrirLoja=function(tab){al0(tab);const sh=document.getElementById('sheet');if(sh.hidden)return;const row=sh.querySelector('.bb .row');if(!row||row.querySelector('[data-t=melhorias]'))return;
 row.insertAdjacentHTML('beforeend',`<button data-fn="ltab" data-t="melhorias" class="${lTab==='melhorias'?'y':''}">Melhorias</button>`);
 if(lTab==='melhorias'){SHEETFN.upg=ds=>{const k=ds.k,u=UPG[k];if(G.up[k]||G.din<u.c)return;gastar(u.c);G.up[k]=true;sfx('compra');log(`Investimento: ${u.n}.`,'good');hud();abrirLoja('melhorias')};
  const bb=sh.querySelector('.bb');[...bb.children].slice(2).forEach(e=>e.remove());
  bb.insertAdjacentHTML('beforeend',`<p class="sm dim">Melhorias do viveiro: instaladas na hora.</p><div class="grid">${Object.entries(UPG).filter(([k])=>!k.startsWith('asp_')).map(([k,u])=>`<div class="card"><h3>${u.n}</h3><p class="sm">${u.t}</p><div><b class="px">${brl(u.c)}</b></div>${G.up[k]?'<span class="tag g">Instalada</span>':`<button class="y" data-fn="upg" data-k="${k}" ${G.din<u.c?'disabled':''}>Comprar</button>`}</div>`).join('')}</div>`)}}}
// decorações: só coloca o que já foi comprado
{const as0=abrirSpot;abrirSpot=function(o){as0(o);const i=o.i;SHEETFN.por=ds=>{const id=ds.id,it=ITEM[id];if((G.dec[id]||0)-usados(id)<=0)return toast('Compre esta decoração no computador de casa antes de colocar.',3500);G.spot[i]=id;aplicarDeco();fecharSheet();toast(`${it.n} no lugar!`)}}}
// sacos e vasos: na Agropecuária (o galpão mostra o estoque)
{const me0=menuEnvasar;menuEnvasar=function(o,s){me0(o,s);const sh=document.getElementById('sheet');sh.querySelectorAll('[data-fn=insumo]').forEach(b=>{b.disabled=true;b.textContent='Comprar na Agropecuária (vila)'})}}
