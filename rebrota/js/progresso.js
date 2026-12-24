"use strict";
/* ---------- progressão (versão 1.2.0) ----------
   - Coleção de sementes: a primeira coleta de cada espécie entra na coleção (XP extra). Completar uma região dá prêmio.
   - Metas em capítulos: objetivos de médio prazo que aparecem no topo da tela, cada um com recompensa.
   - Valores padrão para saves antigos e o que acontece toda manhã. */

// Bandejas de alta densidade: bancadas e pleno sol passam de 150 para 200 mudas.
UPG.bandejas={n:'Bandejas de alta densidade',c:1200,t:'Bancadas e vagas ao sol passam a caber 200 mudas em vez de 150. Melhor aproveitamento do espaço.'};
for(const a of ['bancada','sol'])Object.defineProperty(CAP,a,{get:()=>G&&G.up&&G.up.bandejas?200:150,enumerable:true});

function garantirExtra(){
 G.zonas=G.zonas||{mata:1};G.ampl=G.ampl||{};G.estoque=Object.assign({saco:0,vaso:0},G.estoque||{});G.bolsa=G.bolsa||{};
 G.colecao=G.colecao||{};G.meta=G.meta||0;G.premios=G.premios||{};G.balcaoG=G.balcaoG||0;G.balcaoA=G.balcaoA||0;
 if(!G.gente)gerarGente();
 G.lenda=G.lenda||{passo:0,ativo:false,fim:false};G.est=G.est||{};if(G.prad&&G.prad.fase!=='fim'&&!SCN.prad)SCN.prad=buildPrad();if(G.tem.enxada===undefined)G.tem.enxada=1;G.cipo=G.cipo||{};aplicarCipos();if(G.hora==null)G.hora=HORA_INI;
 // espaços das ampliações (saves antigos tinham menos)
 const quer={canteiro:5,bancada:18,sol:10,grande:5,arvore:4};
 for(const a in quer){G.slots[a]=G.slots[a]||[];while(G.slots[a].length<quer[a])G.slots[a].push({lote:null,agua:0,formiga:false,on:false})}
 // quem já coletou na versão antiga ganha a coleção das espécies que já passaram pelo viveiro
 if(!G.colecaoIni){G.colecaoIni=1;for(const l of G.lotes)if(!G.colecao[l.sp])G.colecao[l.sp]=-1;for(const s in G.stats.esp)if(SP[s]&&!G.colecao[s])G.colecao[s]=-1}
}

/* ---------- coleção ---------- */
function registrarColeta(sp,comprada){
 if(G.colecao[sp])return;G.colecao[sp]=G.dia+1;const z=zonaDe(sp);
 if(!comprada){ganhaXP(SP[sp].raro||NOVAS.includes(sp)?30:15);toast(`Nova espécie na coleção: ${SP[sp].nome}!`,3500)}
 log(`Coleção de sementes: ${SP[sp].nome}.`,'good');
 const lista=especiesDaZona(z);if(lista.every(s=>G.colecao[s])&&!G.premios['zona:'+z]){G.premios['zona:'+z]=1;const v=PREMIO_ZONA[z]||800;G.din+=v;mudaRep(3,`coleção completa: ${ZONAS[z].nome}`);ganhaXP(60);
  log(`Coleção completa da região ${ZONAS[z].nome}! Prêmio de ${brl(v)}.`,'good');setTimeout(()=>sheet('Coleção completa!',`<p>Você coletou todas as espécies da região <b>${ZONAS[z].nome}</b>.</p><div class="card"><b>Prêmio: ${brl(v)} e reputação +3</b><span class="sm">Um herbário completo vale ouro para pesquisadores e restauradores.</span></div>`,[{t:'Que bom!',cls:'y',f:()=>fecharSheet()}]),400)}
}
const PREMIO_ZONA={mata:1500,restinga:1200,primaria:2500,cerrado:2500,caatinga:3000};
const especiesDaZona=z=>z==='mata'?IDS.concat(RARAS):ZONAS[z].esp.filter(s=>zonaDe(s)===z);
GT.colecao=()=>`<p class="sm">Cada espécie coletada (ou comprada como semente) entra na sua coleção. Complete uma região inteira para ganhar um prêmio.</p>
 ${ZONA_ORDEM.map(z=>{const l=especiesDaZona(z),n=l.filter(s=>G.colecao[s]).length,ab=zonaAberta(z);
  return `<h3>${ZONAS[z].nome} · ${n}/${l.length}${G.premios['zona:'+z]?' <span class="tag g">completa</span>':` <span class="tag">prêmio ${brl(PREMIO_ZONA[z])}</span>`}</h3>
  <div class="grid">${l.map(s=>{const tem=G.colecao[s],d=SP[s];return tem?`<div class="card"><b>${ico('muda',s)}${d.nome}</b><span class="ci">${d.ci}</span></div>`:`<div class="card" style="opacity:.6"><b>? ? ?</b><span class="sm dim">${ab?`Frutifica em ${d.frut.map(i=>MES[i]).join(', ')}${d.raro?` · rara (nível ${d.raro})`:''}`:`Região abre no nível ${ZONAS[z].nv}`}</span></div>`}).join('')}</div>`}).join('')}`;

/* ---------- metas por capítulo ---------- */
const nVend=()=>G.stats.vendidas,nCol=()=>Object.values(G.colecao).filter(Boolean).length;
const colZona=z=>especiesDaZona(z).filter(s=>G.colecao[s]).length;
const METAS=[
 {t:'Primeiras vendas',d:'Venda 200 mudas',p:()=>[nVend(),200],premio:{din:300}},
 {t:'Mão na massa',d:'Monte 4 bancadas na casa de sombra',p:()=>[G.slots.bancada.filter(s=>s.on).length,4],premio:{din:400}},
 {t:'Colecionador',d:'Tenha 6 espécies na coleção de sementes',p:()=>[nCol(),6],premio:{pts:1}},
 {t:'Rumo ao mar',d:'Colete 2 espécies na restinga (abre no nível 2)',p:()=>[colZona('restinga'),2],premio:{item:'cesto'}},
 {t:'Mais espaço',d:'Compre a casa de sombra 2 (nível 3)',p:()=>[G.ampl.sombra2?1:0,1],premio:{saco:30}},
 {t:'Nome na praça',d:'Chegue a 25 de reputação',p:()=>[G.rep,25],premio:{din:800}},
 {t:'Mata fechada',d:'Colete 3 espécies na mata primária (nível 4)',p:()=>[colZona('primaria'),3],premio:{din:1200}},
 {t:'Mudas de respeito',d:'Venda 20 mudas grandes (área de mudas grandes, nível 5)',p:()=>[G.stats.grandes||0,20],premio:{din:1000}},
 {t:'Pé na estrada',d:'Colete 3 espécies no cerrado (nível 6)',p:()=>[colZona('cerrado'),3],premio:{pts:1}},
 {t:'Herbário',d:'Tenha 30 espécies na coleção',p:()=>[nCol(),30],premio:{din:3000}},
 {t:'Sombra para a cidade',d:'Venda 5 árvores em vaso (nível 8)',p:()=>[G.stats.arvores||0,5],premio:{din:2500}},
 {t:'Sertão',d:'Colete 3 espécies na caatinga (nível 9)',p:()=>[colZona('caatinga'),3],premio:{din:3000}},
 {t:'Viveiro modelo',d:'Fature R$ 30.000 e venda 20 espécies diferentes',p:()=>[Math.min(G.stats.receita/30000,Object.keys(G.stats.esp).length/20),1],premio:{din:5000},fmt:()=>`${brl(G.stats.receita)} · ${Object.keys(G.stats.esp).length} espécies`}
];
function premioTxt(p){return [p.din?brl(p.din):'',p.pts?`${p.pts} ponto de habilidade`:'',p.item?ITEM[p.item].n:'',p.saco?`${p.saco} sacos de 5 L`:''].filter(Boolean).join(' + ')}
function htmlMeta(){
 const m=METAS[G.meta];if(!m)return `Viveiro modelo! Todas as metas cumpridas.<small>${brl(G.stats.receita)} · ${Object.keys(G.stats.esp).length} espécies · ${repNome()} (reputação ${G.rep})</small>`;
 const [v,alvo]=m.p();return `Capítulo ${G.meta+1}: ${m.t}<small>${m.d} · ${m.fmt?m.fmt():`${fmt(Math.min(v,alvo))}/${fmt(alvo)}`} · prêmio: ${premioTxt(m.premio)}</small>`;
}
function checaMeta(){if(!G||G.fim||paused)return;const m=METAS[G.meta];if(!m)return;const [v,alvo]=m.p();if(v<alvo)return;
 const p=m.premio;if(p.din){G.din+=p.din}if(p.pts)G.pts+=p.pts;if(p.item)G.tem[p.item]=1;if(p.saco)G.estoque.saco+=p.saco;
 log(`Meta cumprida: ${m.t}. Prêmio: ${premioTxt(p)}.`,'good');G.meta++;sfx('nivel');ganhaXP(25);
 sheet(`Capítulo ${G.meta} concluído!`,`<p><b>${m.t}</b>: ${m.d}.</p><div class="card"><b>Prêmio: ${premioTxt(p)}</b></div>${METAS[G.meta]?`<p class="sm">Próximo: <b>${METAS[G.meta].t}</b>. ${METAS[G.meta].d}.</p>`:''}`,[{t:'Continuar',cls:'y',f:()=>fecharSheet()}])}
setInterval(()=>{try{if(G&&G.meta!=null)checaMeta()}catch(e){}},1500);
function contaTamanho(fase,n){if(fase==='grande')G.stats.grandes=(G.stats.grandes||0)+n;if(fase==='arvore')G.stats.arvores=(G.stats.arvores||0)+n}

/* ---------- desbloqueios por nível ---------- */
function desbloqueiosExtra(L,r){
 for(const z of ZONA_ORDEM)if(ZONAS[z].nv===L&&L>1)r.push(`Nova região: ${ZONAS[z].nome}${ZONAS[z].onibus?' (de ônibus, pelo ponto do viveiro)':''}`);
 for(const k in AMPL)if(AMPL[k].nv===L)r.push(`Ampliação à venda: ${AMPL[k].n}`);
 if(L%3===1&&L>1)r.push('Mochila: +1 espaço');
}

/* ---------- toda manhã ---------- */
function novoDiaExtra(msgs){
 G.balcaoG=0;G.balcaoA=0;aplicarCipos();
 if(!tem('caixatermica'))for(const l of G.lotes)if(l.local==='mochila'&&SP[l.sp].comp==='recalcitrante'){l.viab*=.9;msgs.push(`Frutos de ${SP[l.sp].nome} passaram a noite na mochila e perderam força.`)}
 if(Object.values(G.spot).includes('abelhas')&&G.dia%4===0){if(guardarItem('mel'))msgs.push('As abelhas jataí deram um pote de mel. Está na mochila.')}
 gerarGente();Object.keys(GMOV).forEach(k=>delete GMOV[k]);
 const n=G.gente.length;if(n)msgs.push(`Hoje ${n===1?'apareceu 1 pessoa':`apareceram ${n} pessoas`} pela região: ${G.gente.map(g=>`${g.nome} (${nomeCena(g.cena).toLowerCase()})`).join(', ')}.`);
}
