"use strict";
/* ---------- Rebrota 1.9.0: modo Escritório ----------
   Telas fixas para administrar o viveiro sem andar: painel do dia, viveiro, galpão, vendas, compras,
   projetos, equipe e livro do saber. A qualquer hora o jogador volta para o campo ("Ir para o campo").
   Regra: "no escritório você manda, no campo você faz". Do escritório você não gasta energia, mas
   o serviço é feito por diaristas, que custam dinheiro (ESCR_PRECO, por lote) e só trabalham das 6h às 17h.
   Fazer você mesmo no campo continua de graça (gasta energia) e dá XP; ordem do escritório não dá XP.
   As telas que já existiam (galpão, catálogo, caixa de vendas, projetos, livro do saber) abrem por cima
   do escritório; quando fecham, o escritório volta. Estado: G.escr={auto,ordens,gasto}. Abre pelo botão
   "Escritório" do HUD ou pela tecla O. */

const ESCR_PRECO={regar:3,repicar:12,sol:6,formiga:10};// R$ por lote (diária do diarista)
const ESCR_HORA=[6*60,17*60];// diaristas: das 6h às 17h
const ESCR_ABAS=[['hoje','Hoje'],['viveiro','Viveiro'],['galpao','Galpão'],['vendas','Vendas'],['compras','Compras'],['projetos','Projetos'],['equipe','Equipe'],['saber','Saber']];
let escrTab='hoje',escrRaf=0,escrSujo=false;

{const g0=garantirExtra;garantirExtra=function(...a){const r=g0(...a);if(G&&!G.escr)G.escr={auto:0,ordens:0,gasto:0};return r}}
function escrAberto(){const e=document.getElementById('escr');return !!(e&&!e.hidden)}
const escrDiaristas=()=>G&&G.hora>=ESCR_HORA[0]&&G.hora<ESCR_HORA[1];
const escrPorCima=()=>!document.getElementById('sheet').hidden||!document.getElementById('mg').hidden||!document.getElementById('info').hidden||!!document.getElementById('fp');

/* ===== o que precisa ser feito hoje ===== */
function escrSlots(){const out=[];for(const a in G.slots)G.slots[a].forEach((s,i)=>{if(!s.on)return;const l=s.lote!=null&&lote(s.lote);out.push({a,i,s,l:l||null})});return out}
function escrPend(){const L=escrSlots().filter(x=>x.l);
 return{seco:L.filter(x=>x.s.agua<60),repic:L.filter(x=>x.l.fase==='plantulas'),sol:L.filter(x=>x.l.fase==='formada'),
  form:L.filter(x=>x.s.formiga),prontas:prontos().filter(l=>l.local!=='caixa'),
  livresSol:G.slots.sol.filter(s=>s.on&&s.lote==null).length,livresBanc:G.slots.bancada.filter(s=>s.on&&s.lote==null).length}}

/* ===== ordens para os diaristas ===== */
function escrOrdem(tipo,lista){
 if(!escrDiaristas())return toast('Os diaristas trabalham das 6h às 17h. Mande o serviço amanhã cedo.',3500);
 lista=lista.filter(x=>x.l&&lote(x.l.id));if(!lista.length)return toast('Nada para fazer nesse serviço agora.');
 const preco=ESCR_PRECO[tipo];if(G.din<preco)return toast('Dinheiro insuficiente para pagar a diária.');
 let feitos=0;
 for(const x of lista){if(G.din<preco)break;let ok=false;
  if(tipo==='regar'){if(x.s.agua<60){x.s.agua=Math.max(x.s.agua,80);ok=true}}
  else if(tipo==='formiga'){if(x.s.formiga){x.s.formiga=false;ok=true}}
  else if(tipo==='repicar'){if(x.l.fase==='plantulas'&&G.slots.bancada.some(b=>b.on&&b.lote==null))ok=!!fazerRepicagem(x.l,.7,0)}
  else if(tipo==='sol'){const livre=G.slots.sol.find(z=>z.on&&z.lote==null);if(livre&&x.l.fase==='formada'){x.s.lote=null;x.s.formiga=false;livre.lote=x.l.id;livre.agua=Math.max(70,livre.agua);x.l.fase='rustificando';x.l.rust=0;ok=true}}
  if(ok){feitos++;gastar(preco)}}
 if(!feitos){const m={repicar:'Sem bancada livre na casa de sombra para repicar.',sol:'A área de pleno sol está cheia.'};return toast(m[tipo]||'Nada foi feito.',3500)}
 const tot=feitos*preco,nome={regar:'regou',repicar:'repicou',sol:'levou ao sol',formiga:'tirou as formigas de'}[tipo];
 G.escr.ordens+=feitos;G.escr.gasto+=tot;passaTempo(10);sfx('compra');
 log(`Escritório: o diarista ${nome} ${feitos} lote(s) por ${brl(tot)}.`);toast(`O diarista ${nome} ${feitos} lote(s). Diária: ${brl(tot)}.`,3500);
 escrRender();
}
function escrTudoNaCaixa(){const ls=prontos().filter(l=>l.local!=='caixa');if(!ls.length)return toast('Nenhuma muda pronta fora da caixa.');let n=0;for(const l of ls){n+=l.qtd;porLoteNaCaixa(l.id)}passaTempo(5);toast(`${fmt(n)} mudas na caixa de vendas. Vendem à noite.`,3500);escrRender()}

/* ===== abrir telas antigas por cima do escritório ===== */
function escrAbre(fn){try{fn()}catch(e){console.error(e);toast('Não deu para abrir essa tela.')}}
// voltar para o campo perto de um lote (para fazer você mesmo)
function escrIrSlot(a,i){for(const n of ['viveiro','terreno']){const sc=SCN[n];if(!sc)continue;const o=sc.objs.find(o=>o.k==='slot'&&o.a===a&&o.i===i);if(!o)continue;
  escrFechar();if(scene.nome!==n){if(!cansa(1))return;passaTempo(5)}entrarCena(n,o.x+o.w/2,o.y+o.h+.55);G.dir='up';toast(`Você está no ${AREA[a].toLowerCase()} ${i+1}. Aperte A para cuidar.`);return}
 toast('Não achei esse lote no mapa.')}

/* ===== desenho da faixa (escritório em pixel art) ===== */
function escrDesenha(c,t){const W=320,H=64,h=G.hora/60,noite=h<6||h>=18.5,tarde=h>=16.5&&h<18.5;
 R(c,'#B88A5A',0,0,W,H);for(let x=0;x<W;x+=8)R(c,'#AE8050',x,0,1,40);R(c,'#7A5030',0,40,W,2);R(c,'#8A5E38',0,42,W,22);
 // janela com o viveiro lá fora
 const jx=14,jy=6,jw=86,jh=30,g=c.createLinearGradient(0,jy,0,jy+jh);g.addColorStop(0,noite?'#10223C':tarde?'#E89A4A':'#78C0F0');g.addColorStop(1,noite?'#2A3A58':tarde?'#F2C890':'#C8E8F8');
 c.fillStyle=g;c.fillRect(jx,jy,jw,jh);if(!noite){blob(c,jx+70,jy+7,5,5,'#FFF4B0');blob(c,jx+20+Math.sin(t*.2)*6,jy+7,9,3,'rgba(255,255,255,.85)')}else for(let i=0;i<9;i++)R(c,'#FFFFFF',jx+(i*29)%jw,jy+(i*7)%14+2,1,1);
 R(c,noite?'#1E3A2A':'#3E7A3A',jx,jy+18,jw,12);for(let i=0;i<9;i++)blob(c,jx+5+i*10,jy+18,5,4,noite?'#1E4A2A':['#2E7A2A','#4E9A44'][i%2]);
 for(let r=0;r<2;r++)for(let i=0;i<14;i++)R(c,noite?'#2E5A2E':'#6AB04A',jx+4+i*6,jy+24+r*3,3,2);
 R(c,'#5A3414',jx-2,jy-2,jw+4,2);R(c,'#5A3414',jx-2,jy+jh,jw+4,3);R(c,'#5A3414',jx-2,jy,2,jh);R(c,'#5A3414',jx+jw,jy,2,jh);R(c,'#5A3414',jx+jw/2-1,jy,2,jh);R(c,'#5A3414',jx,jy+jh/2-1,jw,2);
 // quadro de avisos com papéis e calendário
 R(c,'#5A3414',228,6,78,32);R(c,'#C89860',230,8,74,28);
 const pend=escrPend(),pap=[pend.seco.length,pend.repic.length+pend.sol.length,pend.form.length,(G.pedidos||[]).length];
 pap.forEach((n,i)=>{const x=234+i*13,y=11+(i%2)*3;R(c,n?'#FFF4E0':'#E8D8B8',x,y,10,12);R(c,n?'#B0301E':'#9A8A6A',x+4,y-1,2,2);for(let k=0;k<Math.min(3,n);k++)R(c,'#7A6A5A',x+2,y+4+k*2,6,1)});
 R(c,'#FFF4E0',287,11,14,16);R(c,'#B0301E',287,11,14,4);c.fillStyle='#2A1A0C';c.font='8px Silkscreen, monospace';c.textAlign='center';c.fillText(String((G.dia%DPM)+1),294,25);
 // mesa, computador, caneca e muda
 R(c,'#6A4220',110,44,150,4);R(c,'#4A2C14',112,48,4,16);R(c,'#4A2C14',254,48,4,16);
 R(c,'#D8D0B8',160,22,40,22);R(c,'#2A2A2A',163,25,34,16);const tela=noite?'#3A8A5A':'#4AA86A';R(c,tela,164,26,32,14);
 for(let i=0;i<5;i++){const hh=3+Math.round((Math.sin(t*.8+i)*.5+.5)*6)+i;R(c,'#E8F4C8',167+i*6,39-Math.min(12,hh),4,Math.min(12,hh))}
 R(c,'#B8B0A0',174,44,12,2);R(c,'#D8D0B8',206,40,22,4);for(let i=0;i<6;i++)R(c,'#A8A090',208+i*3,41,2,1);
 R(c,'#F4EFE0',236,36,7,8);R(c,'#D8D0B8',243,38,2,4);if(!noite&&Math.floor(t*2)%2===0)R(c,'rgba(255,255,255,.6)',238,32-Math.floor(t*3)%3,1,2);
 R(c,'#A0522D',122,36,10,8);R(c,'#7A3A1A',122,36,10,2);blob(c,127,32,6,5,'#3E8A3A');blob(c,124,30,3,3,'#5AAA4A');
 // você, de costas, na cadeira
 R(c,'#5A3414',172,52,16,3);if(typeof drawChar==='function')drawChar(c,180,66,'up',0,G.look,false);
}

/* ===== telas ===== */
const escrCard=(k,v,s='')=>`<div class="card"><span class="sm dim">${k}</span><b class="px">${v}</b>${s?`<span class="sm">${s}</span>`:''}</div>`;
function escrBtnOrdem(tipo,lista,rotulo){const n=lista.length,c=n*ESCR_PRECO[tipo];return `<button class="y" data-ord="${tipo}" ${!n||!escrDiaristas()||G.din<ESCR_PRECO[tipo]?'disabled':''}>${rotulo} (${n}) · ${brl(c)}</button>`}
const ESCR_TELA={
 hoje(){const p=escrPend(),r=typeof resumoViveiro==='function'?resumoViveiro():{mudas:0,cresc:0,caixa:0,esp:0},t=G.tarefa;
  const linhas=[];
  if(p.seco.length)linhas.push(['Lotes com pouca água',p.seco.length,escrBtnOrdem('regar',p.seco,'Mandar regar')]);
  if(p.form.length)linhas.push(['Formigas cortadeiras',p.form.length,escrBtnOrdem('formiga',p.form,'Mandar tirar')]);
  if(p.repic.length)linhas.push(['Plântulas no ponto de repicar',p.repic.length,escrBtnOrdem('repicar',p.repic,'Mandar repicar')+(p.livresBanc?'':' <span class="sm dim">(sem bancada livre)</span>')]);
  if(p.sol.length)linhas.push(['Mudas formadas para o pleno sol',p.sol.length,escrBtnOrdem('sol',p.sol,'Mandar levar')+(p.livresSol?'':' <span class="sm dim">(sol cheio)</span>')]);
  if(p.prontas.length)linhas.push(['Lotes prontos fora da caixa de vendas',p.prontas.length,'<button data-esc="caixa">Pôr tudo na caixa (grátis)</button>']);
  if((G.pedidos||[]).length)linhas.push(['Pedidos de clientes',G.pedidos.length,'<button data-tab2="vendas">Ver pedidos</button>']);
  const E=G.escola;if(E&&E.fase!=='fim')linhas.push(['Projeto-escola (Profa. Lúcia)',E.fase==='novo'?'novo':E.fase==='acomp'?`semana ${E.sem||0}`:'em andamento','<button data-tab2="projetos">Ver projeto</button>']);
  const pa=typeof pradsAtivos==='function'?pradsAtivos():[];if(pa.length)linhas.push(['Projetos de restauração ativos',pa.length,'<button data-tab2="projetos">Ver projetos</button>']);
  if(G.visita&&typeof VIS!=='undefined'&&VIS[G.visita.tipo])linhas.push([`Visita: ${VIS[G.visita.tipo].nome}`,VIS[G.visita.tipo].onde==='mata'?'na mata':'no viveiro','<button data-esc="campo">Ir para o campo</button>']);
  return `<div class="grid">${escrCard('Dinheiro',brl(G.din),`custo fixo ${brl(custoFixo())}/dia`)}${escrCard('Mudas prontas',fmt(r.mudas),`${fmt(r.caixa)} na caixa`)}${escrCard('Crescendo',fmt(r.cresc),`${r.esp} espécies`)}${escrCard('Energia',`${Math.round(G.energia)}/${enMax()}`,'o escritório não gasta')}</div>
  ${t&&!RUMO.on?`<p class="sm"><b>Tarefa do dia:</b> ${esc(t.txt)} ${t.feita?'✓':''}</p>`:''}
  <h3>O que precisa hoje</h3>${linhas.length?`<table class="est escrt"><tbody>${linhas.map(([a,b,c])=>`<tr><td>${a}</td><td><b>${b}</b></td><td>${c}</td></tr>`).join('')}</tbody></table>`:'<p class="sm">Tudo em dia no viveiro. Que tal ir para o campo coletar sementes?</p>'}
  <p class="sm dim">${escrDiaristas()?`Diaristas disponíveis até as 17h. Preço por lote: regar ${brl(ESCR_PRECO.regar)}, tirar formigas ${brl(ESCR_PRECO.formiga)}, repicar ${brl(ESCR_PRECO.repicar)}, levar ao sol ${brl(ESCR_PRECO.sol)}. Fazendo você mesmo no campo sai de graça, gasta energia e dá XP.`:'Os diaristas já foram embora (trabalham das 6h às 17h). Ainda dá para vender, comprar e planejar.'}</p>
  <h3>Diário</h3><div class="log">${G.log.slice(0,6).map(x=>`<div class="${x.c}"><span class="d">${dataTxt(x.d)}</span>${esc(x.t)}</div>`).join('')}</div>`},
 viveiro(){const L=escrSlots();
  const lin=x=>{const nm=`${AREA[x.a]} ${x.i+1}`,l=x.l,acts=[];
   if(l){if(x.s.agua<60)acts.push(`<button data-ord1="regar" data-a="${x.a}" data-i="${x.i}">Regar · ${brl(ESCR_PRECO.regar)}</button>`);
    if(x.s.formiga)acts.push(`<button data-ord1="formiga" data-a="${x.a}" data-i="${x.i}">Formigas · ${brl(ESCR_PRECO.formiga)}</button>`);
    if(l.fase==='plantulas')acts.push(`<button data-ord1="repicar" data-a="${x.a}" data-i="${x.i}">Repicar · ${brl(ESCR_PRECO.repicar)}</button>`);
    if(l.fase==='formada')acts.push(`<button data-ord1="sol" data-a="${x.a}" data-i="${x.i}">Ao sol · ${brl(ESCR_PRECO.sol)}</button>`);
    if(l.fase==='pronta')acts.push(`<button data-caixa="${l.id}">Pôr na caixa</button>`)}
   const vazio={canteiro:'Semear no campo',grande:'Envasar no campo',arvore:'Envasar no campo'}[x.a];
   if(l||vazio)acts.push(`<button data-ir="${x.a}:${x.i}" title="Voltar para o campo ao lado deste lote">${l?'Fazer eu mesmo':vazio}</button>`);
   return `<div class="card escrlote"><div class="row" style="justify-content:space-between"><b>${nm}</b>${x.s.formiga?'<span class="tag r">formigas</span>':''}</div>${l?`<div>${SP[l.sp].nome} · ${fmt(l.qtd)}</div><div class="sm dim">${FASE_TXT[l.fase]||l.fase}${['crescendo','grandecresc','arvcresc'].includes(l.fase)?' '+pct(clamp(l.prog,0,1)):''}</div><div class="meter b"><i style="width:${clamp(x.s.agua,0,100)}%"></i></div>`:'<div class="sm dim">Vazio</div>'}<div class="row">${acts.join('')}</div></div>`};
  const grupos=[['canteiro','Sementeira'],['bancada','Casa de sombra'],['sol','Pleno sol'],['grande','Mudas grandes'],['arvore','Árvores em vaso']];
  return `<p class="sm dim">Cada cartão é um lote. "Mandar" chama o diarista (custa a diária, não gasta energia, não dá XP). "Fazer eu mesmo" te leva para o campo ao lado do lote.</p>`+
   grupos.map(([a,t])=>{const ls=L.filter(x=>x.a===a);return ls.length?`<h3>${t}</h3><div class="grid">${ls.map(lin).join('')}</div>`:''}).join('')},
 galpao(){const fr=G.lotes.filter(l=>l.fase==='frutos'),se=G.lotes.filter(l=>l.fase==='sementes'),mo=fr.filter(l=>l.local==='mochila');
  const lst=ls=>ls.length?`<ul class="sm">${ls.map(l=>`<li>${SP[l.sp].nome}: ${fmt(l.qtd)} · viabilidade ${pct(l.viab)}${l.local==='camara'?' · câmara fria':''}</li>`).join('')}</ul>`:'<p class="sm dim">Nada.</p>';
  return `<div class="grid">${escrCard('Lotes de frutos',fr.length,'para beneficiar')}${escrCard('Lotes de sementes',se.length,'para semear')}${escrCard('Sacos',fmt(G.estoque.saco||0))}${escrCard('Vasos',fmt(G.estoque.vaso||0))}</div>
  <div class="row"><button class="y" data-abre="galpao">Abrir o galpão</button></div>
  ${mo.length?'<p class="sm">Há frutos na mochila: abrir o galpão já guarda tudo.</p>':''}
  <h3>Frutos</h3>${lst(fr)}<h3>Sementes</h3>${lst(se)}
  <p class="sm dim">Beneficiar e tratar sementes você faz no galpão (com os mini-jogos). Semear é no campo: vá até um canteiro vazio.</p>`},
 vendas(){const ps=prontos().filter(l=>l.local!=='caixa'),cx=(G.caixaV||[]);
  return `<div class="grid">${escrCard('Na caixa de vendas',fmt(cx.reduce((a,e)=>a+(e.n||e.qtd||0),0)),'vende à noite')}${escrCard('Prontas fora da caixa',fmt(ps.reduce((a,l)=>a+l.qtd,0)))}${escrCard('Reputação',G.rep,typeof repNome==='function'?repNome():'')}</div>
  <div class="row"><button class="y" data-esc="caixa" ${ps.length?'':'disabled'}>Pôr tudo na caixa</button><button data-abre="caixa">Ver a caixa de vendas</button></div>
  ${ps.length?`<div class="grid">${ps.map(l=>`<div class="card"><b>${SP[l.sp].nome}</b><span class="sm">${fmt(l.qtd)} mudas · ${l.code}</span><button data-caixa="${l.id}">Pôr na caixa</button></div>`).join('')}</div>`:''}
  <h3>Pedidos</h3>${GT.pedidos()}`},
 compras(){return `<p class="sm">O escritório é o computador de casa: aqui você compra decorações, móveis, pets, reformas e as <b>melhorias do viveiro</b>.</p>
  <div class="row"><button class="y" data-abre="loja">Catálogo</button><button data-abre="melhorias">Melhorias do viveiro</button></div>
  <p class="sm dim">Ferramentas, adubos, sacos, vasos e irrigação são vendidos na Agropecuária Semear, na vila: vá até lá pelo campo.</p>`},
 projetos(){const E=G.escola,pa=typeof pradsAtivos==='function'?pradsAtivos():[];
  let h='';
  if(E){const st={novo:'Convite da Professora Lúcia (fale com ela na vila).',diag:'Diagnóstico: veja as 3 placas no córrego.',plano:'Montar o plano.',plantio:'Plantio: abra as 5 primeiras covas.',acomp:`Acompanhamento: semana ${E.sem||0} de ${ESCOLA.FIM}.`,fim:`Concluído${E.nota?': '+E.nota:''}.`}[E.fase]||E.fase;
   h+=`<div class="card"><h3>Projeto-escola · córrego da escola</h3><p class="sm">${st}</p>${E.fase!=='fim'?`<div class="row"><button class="y" data-abre="escola">Painel do projeto</button>${E.fase!=='novo'?'<button data-esc="irescola">Ir até o córrego</button>':''}</div>`:''}</div>`}
  h+=pa.map((P,i)=>`<div class="card"><h3>${TIPOS_PRAD[P.tipo]?TIPOS_PRAD[P.tipo].n:'Projeto'}</h3><p class="sm">${esc(P.cliente||'')} · fase: ${P.fase}</p><button data-prad="${G.prads.indexOf(P)}">Abrir o painel</button></div>`).join('');
  h+=`<div class="row"><button data-abre="prad">Projetos de restauração (ofertas)</button></div><p class="sm dim">Vistoria, capina e plantio são feitos no campo. Use o Mapa para chegar à área do projeto.</p>`;
  return h},
 equipe(){return GT.equipe()+`<p class="sm dim">Funcionários fixos trabalham toda manhã e cobram por dia, mesmo nos dias sem serviço. Diaristas do escritório só cobram o que fazem, mas o lote sai mais caro.</p>`},
 saber(){const n=Object.keys(G.saber||{}).filter(k=>SABER[k]).length;return `<p class="sm">Você já guardou <b>${n}</b> explicações no livro do saber.</p><div class="row"><button class="y" data-abre="saber">Abrir o livro do saber</button><button data-abre="gestao">Gestão completa</button></div>`}
};

/* ===== montar, abrir e fechar ===== */
function escrRender(){const el=document.getElementById('escr');if(!el||el.hidden||!G)return;escrSujo=false;
 const tela=ESCR_TELA[escrTab]||ESCR_TELA.hoje;let corpo='';try{corpo=tela()}catch(e){console.error(e);corpo='<p>Não deu para montar esta tela.</p>'}
 el.querySelector('.escrhd .px').textContent=`${dataTxt()} · ${horaTxt()} · ${brl(G.din)}`;
 el.querySelector('.escrnav').innerHTML=ESCR_ABAS.map(([k,t])=>`<button data-tab="${k}" class="${escrTab===k?'y':''}">${t}</button>`).join('');
 const bb=el.querySelector('.escrbb'),y=bb.dataset.tab===escrTab?bb.scrollTop:0;bb.innerHTML=corpo;bb.dataset.tab=escrTab;bb.scrollTop=y;
 el.querySelector('#escrAuto').checked=!!G.escr.auto;
 if(typeof paintIcons==='function')paintIcons(bb)}
function abrirEscritorio(tab){if(!G||G.fim)return;if(typeof emArrumar==='function'&&emArrumar())return toast('Termine de arrumar primeiro.');
 if(tab)escrTab=tab;let el=document.getElementById('escr');
 if(!el){el=document.createElement('div');el.id='escr';el.innerHTML=`<div class="escrbox"><div class="escrhd"><canvas id="escrCv" width="320" height="64"></canvas><div class="escrtit"><h2>Escritório${G.viveiro?' · '+esc(G.viveiro):''}</h2><span class="px"></span></div></div><div class="escrnav"></div><div class="escrbb bb"></div><div class="escrft"><label class="sm"><input type="checkbox" id="escrAuto"> Abrir ao acordar</label><span class="esp"></span><button data-esc="dormir">Encerrar o dia</button><button class="y" data-esc="campo">Ir para o campo</button></div></div>`;
  document.body.appendChild(el);el.addEventListener('click',escrClique);el.querySelector('#escrAuto').addEventListener('change',e=>{G.escr.auto=e.target.checked?1:0;salvar()})}
 el.querySelector('.escrtit h2').textContent='Escritório'+(G.viveiro?' · '+G.viveiro:'');
 el.hidden=false;paused=true;document.body.classList.add('escritorio');escrRender();
 const cv=el.querySelector('#escrCv'),c=cv.getContext('2d');c.imageSmoothingEnabled=false;cancelAnimationFrame(escrRaf);
 const anim=now=>{if(!escrAberto())return;
  if(!escrPorCima()){paused=true;if(escrSujo)escrRender()}// telas antigas soltam o pause quando fecham
  try{escrDesenha(c,now/1000)}catch(e){}escrRaf=requestAnimationFrame(anim)};
 escrRaf=requestAnimationFrame(anim)}
function escrFechar(){const el=document.getElementById('escr');if(!el||el.hidden)return;el.hidden=true;cancelAnimationFrame(escrRaf);document.body.classList.remove('escritorio');paused=escrPorCima();hud();salvar()}
function escrClique(e){const b=e.target.closest('button');if(!b||b.disabled)return;const d=b.dataset;
 if(d.tab){escrTab=d.tab;return escrRender()}
 if(d.tab2){escrTab=d.tab2;return escrRender()}
 if(d.info)return info(d.info);
 if(d.ord){const p=escrPend();return escrOrdem(d.ord,{regar:p.seco,formiga:p.form,repicar:p.repic,sol:p.sol}[d.ord])}
 if(d.ord1){const s=G.slots[d.a][+d.i],l=s&&s.lote!=null&&lote(s.lote);return escrOrdem(d.ord1,[{a:d.a,i:+d.i,s,l}])}
 if(d.caixa){porLoteNaCaixa(+d.caixa);return escrRender()}
 if(d.ir){const [a,i]=d.ir.split(':');return escrIrSlot(a,+i)}
 if(d.eq){const k=d.eq;G.equipe[k]=!G.equipe[k];log(G.equipe[k]?`Contratou: ${EQUIPE[k].n}.`:`Dispensou: ${EQUIPE[k].n}.`);return escrRender()}
 if(d.ent){const p=G.pedidos.find(x=>x.id===+d.ent);if(p)entregar(p);return escrRender()}
 if(d.prad){const P=G.prads[+d.prad];if(P&&typeof selecionarPrad==='function')selecionarPrad(P);escrSujo=true;return escrAbre(()=>abrirPrad())}
 if(d.abre){escrSujo=true;const k=d.abre;return escrAbre({galpao:()=>abrirGalpao(),caixa:()=>abrirCaixaVendas(),loja:()=>abrirLoja('ferr'),melhorias:()=>abrirLoja('melhorias'),prad:()=>abrirPrad(),escola:()=>escPainel(),saber:()=>abrirSaber(),gestao:()=>abrirGestao()}[k]||(()=>{}))}
 if(d.esc==='caixa')return escrTudoNaCaixa();
 if(d.esc==='campo')return escrFechar();
 if(d.esc==='irescola'){escrFechar();if(scene.nome==='casa')entrarCena('viveiro',4.5,5.8);return escIr()}
 if(d.esc==='dormir'){escrSujo=true;const secos=escrPend().seco.length;
  return sheet('Encerrar o dia',`<p>Ir para casa e dormir? As plantas crescem durante a noite e a caixa de vendas vende.</p>${secos?`<p style="color:#B0301E">${secos} lote(s) com pouca água.</p>`:''}<p class="sm dim">Custos fixos do dia: ${brl(custoFixo())}.</p>`,[{t:'Dormir',cls:'y',f:()=>{fecharSheet();entrarCena('casa',5.95,7.3);G.dir='down';const ab=G.escr.auto;escrFechar();dormir();if(ab)setTimeout(()=>abrirEscritorio('hoje'),50)}}])}
}

/* ===== fechar telas por cima volta ao escritório; abrir ao acordar ===== */
{const f0=fecharSheet;fecharSheet=function(...a){const r=f0(...a);if(escrAberto()){paused=true;escrSujo=true}return r}}
{const f0=fecharInfo;fecharInfo=function(...a){const r=f0(...a);if(escrAberto()){paused=true;escrSujo=true}return r}}
{const f0=fecharFP;fecharFP=function(...a){const r=f0(...a);if(escrAberto()){paused=true;escrSujo=true}return r}}
{const d0=dormir;dormir=function(...a){const dia=G?G.dia:-1;const r=d0(...a);if(G&&!G.fim&&G.dia!==dia&&G.escr&&G.escr.auto&&!escrAberto())setTimeout(()=>{if(G&&!G.fim&&!escrAberto())abrirEscritorio('hoje')},60);return r}}
// saber: o "?" do escritório
SABER.escritorio={cat:'viveiro',t:'Escritório: você manda, o diarista faz',pags:[`<p>No <b>escritório</b> você administra o viveiro sem sair da cadeira: vê o que precisa ser feito, manda os diaristas, põe mudas na caixa de vendas, compra pelo computador e acompanha os projetos.</p><p class="sm">O diarista cobra por lote e não te dá experiência. Fazer você mesmo no campo é de graça, gasta energia e ensina (XP). Contratar um funcionário fixo (aba Equipe) sai mais barato quando o serviço é de todo dia.</p>`]};

/* ===== botão no HUD e tecla O ===== */
{const b=document.getElementById('bVisao')||document.getElementById('bGest');if(b){const v=document.createElement('button');v.id='bEscr';v.className='hb';v.textContent='Escritório';v.title='Escritório: administrar sem andar (tecla O)';
 v.onclick=()=>{if(G&&!G.fim&&!escrPorCima())abrirEscritorio()};b.insertAdjacentElement('beforebegin',v)}}
addEventListener('keydown',e=>{if(!G||G.fim)return;
 if(escrAberto()){if(escrPorCima())return;if(e.key==='Escape'||e.key==='o'||e.key==='O'){e.preventDefault();escrFechar()}e.stopImmediatePropagation();return}
 if((e.key==='o'||e.key==='O')&&!escrPorCima()&&!e.ctrlKey&&!e.metaKey&&!(e.target&&/INPUT|TEXTAREA/.test(e.target.tagName))){e.preventDefault();abrirEscritorio()}},true);
// primeira vez: avisar que existe
{const g0=garantirExtra;garantirExtra=function(...a){const r=g0(...a);if(G&&G.escr&&!G.escr.visto&&G.dia>=1){G.escr.visto=1;setTimeout(()=>{if(G&&!G.fim)toast('Novo: Escritório (tecla O ou no Menu). Administre o viveiro em telas fixas e volte ao campo quando quiser.',6500)},4000)}return r}}
