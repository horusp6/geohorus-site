/* Rebrota 1.7 — ajustes da revisão geral antes do lançamento: dicas dos primeiros dias (os sistemas novos são muitos),
   aba "Visão" na Gestão, HUD mais enxuto no celular e pequenas proteções. */
const DICAS_INICIO=[
 'Dica: aperte V (ou Menu, Visão geral) para ver o viveiro em primeira pessoa com os números do dia.',
 'Dica: as barrinhas coloridas no alto são fome, sede, alegria e descanso. Toque nelas para entender. Beba água na torneira!',
 'Dica: na cozinha de casa dá para preparar 45 receitas brasileiras. Os ingredientes estão no mercadinho da vila.',
 'Dica: aperte F para usar a ferramenta equipada, mesmo sem nada na frente. O regador gasta água: encha na torneira.',
 'Dica: tudo o que você aprende (leis, biomas, espécies, lendas) fica no livro do saber: Gestão → Saber ou a estante de casa.',
 'Dica: a leste da agrofloresta mora o Seu Nô. Ele dá uma dica de agricultura sintrópica por dia.',
 'Dica: no computador de casa, a aba Arquitetura reforma a casa com soluções tropicais e sobe o conforto térmico.',
 'Dica: os moradores da vila almoçam na praça ao meio-dia e dormem à noite. Converse com quem tem "!".',
 'Dica: as propostas de restauração trocam a cada 30 dias. Ande pela área do projeto: cada problema da placa está lá no campo.',
 'Dica: toque num móvel com o modo "Arrumar os móveis" (computador) para mudar a casa de lugar.'];
{const d0=dormir;dormir=function(){const dia0=G?G.dia:-1;const r=d0();if(G&&G.dia!==dia0&&G.dia>=1&&G.dia<=DICAS_INICIO.length){const d=DICAS_INICIO[G.dia-1];log(d);setTimeout(()=>{if(G&&!G.fim)toast(d,8000)},2500)}return r}}
// aba Visão na Gestão (resumo + conforto da casa)
{const ag0=abrirGestao;abrirGestao=function(){ag0();const sh=document.getElementById('sheet');const tabs=sh.querySelector('.tabs');if(tabs&&!tabs.querySelector('[data-tab=visao]'))tabs.insertAdjacentHTML('afterbegin',`<button data-tab="visao" class="${gTab==='visao'?'on':''}">Visão</button>`);if(gTab==='visao'){const bb=sh.querySelector('.bb');if(bb)bb.innerHTML=GT.visao()}}}
// o mapa funciona nas cenas novas (sítio): posição aproximada
if(typeof MAPA_POS!=='undefined'){MAPA_POS.sitio=MAPA_POS.sitio||[170,150]}
// proteção: atributos nunca ficam fora de 0–100 nem viram NaN
{const u0=updateGente;let tk=0;updateGente=function(dt){u0(dt);if(!G||!G.atr)return;tk+=dt;if(tk<3)return;tk=0;for(const k in G.atr){if(!isFinite(G.atr[k]))G.atr[k]=50;G.atr[k]=clamp(G.atr[k],0,100)}}}

/* ===== 1.7.1: correções ===== */
// semeadura: a lista é a dos lotes do galpão, ordenada pela viabilidade, com aviso e botão de descartar
{const ms0=menuSemear;menuSemear=function(o,s){ms0(o,s);const sh=document.getElementById('sheet');if(sh.hidden)return;const bb=sh.querySelector('.bb');if(!bb)return;
 const cards=[...bb.querySelectorAll('button[data-fn=semear]')].map(b=>{const l=lote(+b.dataset.id);const card=b.previousElementSibling;return {b,l,card}}).filter(x=>x.l&&x.card);
 cards.sort((a,b)=>(b.l.viab||0)-(a.l.viab||0));
 for(const {b,l,card} of cards){const row=document.createElement('div');row.className='row';b.replaceWith(row);row.appendChild(b);const d=document.createElement('button');d.className='r';d.dataset.fn='descLote';d.dataset.id=l.id;d.title='Jogar fora este lote';d.textContent='🗑';row.appendChild(d);
  if((l.viab||0)<.4)card.insertAdjacentHTML('beforeend',`<span class="tag r">viabilidade baixa (${pct(l.viab||0)}): poucas vão germinar</span>`);
  bb.appendChild(card);bb.appendChild(row)}
 if(cards.length)bb.insertAdjacentHTML('beforeend','<p class="sm dim">A viabilidade é a mesma mostrada no galpão: ela cai com o tempo guardada (menos na câmara fria, no dessecador e na geladeira de sementes). Lotes fracos podem ser jogados fora com 🗑.</p>')}}
// agrofloresta: quando o espaço na frente está vazio, ele tem prioridade (abrir cova/canteiro sem brigar com as plantas em volta)
{const aa0=acharAlvo;acharAlvo=function(){const r=aa0();if(scene&&scene.nome==='agro'&&G&&G.agro&&G.agro.comprado){const t=objsDinamicos().find(o=>o.k==='agrotile');if(t&&(!r||r.k==='agro'||r.k==='agrotile'))return t}return r}}
