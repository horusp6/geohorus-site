"use strict";
/* ---------- caixa de vendas, doações e reputação (versão 1.6.0) ----------
   - Nada mais é vendido na hora. Mudas e itens vão para a CAIXA DE VENDAS (ao lado da expedição, ou pela
     mochila e pela expedição). A venda acontece de noite, enquanto você dorme, e de manhã aparece o
     resumo "Vendas da noite", item por item. O mercado só absorve uma quantidade por dia (balcão): o que
     sobra fica na caixa para a noite seguinte.
   - Pedidos (encomendas) continuam sendo entregues na expedição, direto ao cliente.
   - Doações: mudas doadas para prefeituras, escolas, órgãos ambientais e associações não dão dinheiro,
     mas dão reputação, XP e, em marcos de mudas doadas, objetos únicos.
   - Reputação: tabela extensa com níveis, efeitos e como ganhar ou perder pontos (Gestão → Reputação). */

/* ===== a caixa ===== */
{const v=SCN.viveiro;const o={k:'caixavendas',x:25,y:4,w:2,h:1,act:1};v.objs.push(o);solidRect(v,o);v.labels.push(['CAIXA DE VENDAS',26,3.2])}
DESENHO_OBJ.caixavendas=(c,o,t)=>{const X=o.x*TS,Y=o.y*TS,n=(G.caixaV||[]).length;R(c,'rgba(0,0,0,.2)',X,Y+14,32,3);R(c,'#5A3414',X,Y-2,32,16);R(c,'#8A5A2A',X+2,Y,28,12);R(c,'#A87A4A',X+2,Y,28,2);R(c,'#5A3414',X+14,Y,4,12);R(c,'#F2C230',X+4,Y+4,6,4);R(c,'#2A1A0C',X+5,Y+5,4,1);
 if(n){R(c,'#3E8A44',X+6,Y-8,4,6);R(c,'#6AB04A',X+4,Y-10,8,4);R(c,'#C8B890',X+18,Y-6,8,6);if(Math.floor(t*2)%2)R(c,'#FFF4B0',X+28,Y-6,3,3)}};
ROTULO_OBJ.caixavendas=()=>`Caixa de vendas (${(G.caixaV||[]).length} itens): vende à noite`;ACAO_OBJ.caixavendas=()=>abrirCaixaVendas();
{const g0=garantirExtra;garantirExtra=function(){g0();G.caixaV=G.caixaV||[];G.doadas=G.doadas||0;G.vendasNoite=G.vendasNoite||null;G.stats.doacoes=G.stats.doacoes||0}}
const valorUnit=l=>precoBalcao(l)*(l.rec&&typeof REC!=='undefined'&&REC[l.rec]?REC[l.rec].prec:1);
function porLoteNaCaixa(id,n){const l=lote(+id);if(!l)return;n=Math.max(0,Math.min(n||l.qtd,l.qtd));if(!n)return;const velho=slotDe(l),nl=split(l,n);if(nl===l&&velho){velho.s.lote=null;velho.s.formiga=false}
 nl.local='caixa';nl.slotOrig=null;const tam=nl.fase==='crescendo'?'mudinha':nl.fase;G.caixaV.push({tipo:'lote',id:nl.id,tam});sfx('pop');juiceTexto(`${fmt(n)} ${SP[nl.sp].nome} → caixa`,'#F2C230');log(`Pôs ${fmt(n)} ${tam==='mudinha'?'mudinhas':'mudas'} de ${SP[nl.sp].nome} na caixa de vendas.`)}
function porNaCaixa(k,n){const B=BOLSA[k];if(!B||!B.venda||!(G.bolsa[k]>0))return;n=Math.min(n||1,G.bolsa[k]);G.bolsa[k]-=n;const e=G.caixaV.find(e=>e.tipo==='item'&&e.k===k);if(e)e.n+=n;else G.caixaV.push({tipo:'item',k,n});sfx('pop');toast(`${B.n} ×${n} na caixa de vendas: vende à noite por ${brl(B.venda*(B.roca?precoMult():1))} cada.`,3000)}
function tirarDaCaixa(i){const e=G.caixaV[i];if(!e)return;if(e.tipo==='item'){if(!cabeItem(e.k,e.n))return toast('Mochila cheia.');G.bolsa[e.k]=(G.bolsa[e.k]||0)+e.n}else{const l=lote(e.id);if(l){const livre=l.fase==='pronta'?G.slots.sol.find(s=>s.on&&s.lote==null):null;if(livre){livre.lote=l.id;l.local='galpao';livre.agua=Math.max(60,livre.agua)}else if(l.fase==='pronta'){return toast('Sem espaço livre no pleno sol para devolver as mudas.')}else l.local='galpao'}}
 G.caixaV.splice(i,1);abrirCaixaVendas()}
function abrirCaixaVendas(){const lista=G.caixaV;SHEETFN.tirarC=ds=>tirarDaCaixa(+ds.i);SHEETFN.bal=ds=>{porLoteNaCaixa(ds.id,+ds.n||undefined);abrirCaixaVendas()};
 const linhas=lista.map((e,i)=>{if(e.tipo==='item'){const B=BOLSA[e.k];return `<div class="card"><b>${bico(e.k)} ${B.n} ×${e.n}</b><span class="sm">${brl(B.venda*(B.roca?precoMult():1))} cada · ${brl(B.venda*(B.roca?precoMult():1)*e.n)}</span><button data-fn="tirarC" data-i="${i}">Tirar</button></div>`}
  const l=lote(e.id);if(!l)return '';return `<div class="card"><b>${ico('muda',l.sp)} ${fmt(l.qtd)} × ${SP[l.sp].nome}</b><span class="sm">${TAM[e.tam]?TAM[e.tam].n:e.tam} · ${brl(valorUnit(l))} cada · ${brl(valorUnit(l)*l.qtd)}</span><button data-fn="tirarC" data-i="${i}">Tirar</button></div>`}).join('');
 const total=lista.reduce((a,e)=>{if(e.tipo==='item'){const B=BOLSA[e.k];return a+B.venda*(B.roca?precoMult():1)*e.n}const l=lote(e.id);return a+(l?valorUnit(l)*l.qtd:0)},0);
 sheet('Caixa de vendas'+qb('exped'),`<p class="sm">Tudo o que estiver na caixa é vendido <b>de noite, enquanto você dorme</b>. De manhã você recebe o resumo. O mercado compra até <b>${fmt(balcaoMax())}</b> mudas, <b>${fmt(cotaG())}</b> mudas grandes e <b>${fmt(cotaA())}</b> árvores por dia (sobe com a reputação); o que sobrar espera a próxima noite.</p>
 <h3>Na caixa (${lista.length}) · previsão ${brl(total)}</h3>${lista.length?`<div class="grid">${linhas}</div>`:'<p class="sm dim">Vazia. Ponha mudas pelo balcão abaixo, ou itens pela mochila.</p>'}
 ${htmlBalcao()}`);paintIcons(document.getElementById('sheet'))}
// o balcão passa a "pôr na caixa"
htmlBalcao=function(){const vend=G.lotes.filter(l=>l.local!=='caixa'&&(l.fase==='pronta'||l.fase==='grande'||l.fase==='arvore'||(l.fase==='crescendo'&&l.prog>=.5&&slotDe(l))));
 const ord={arvore:0,grande:1,pronta:2,crescendo:3};vend.sort((a,b)=>ord[a.fase]-ord[b.fase]);
 return `<h3>Pôr mudas na caixa</h3><p class="sm dim">Mudinhas (na bancada, da metade do crescimento em diante) saem mais cedo, mas por ${pct(TAM.mudinha.f)} do preço e não servem para os pedidos de restauração.</p>
 ${vend.length?vend.map(l=>`${infoLote(l)}<div class="row"><span class="tag ${l.fase==='arvore'||l.fase==='grande'?'g':''}">${TAM[l.fase==='crescendo'?'mudinha':l.fase].n}</span><button data-fn="bal" data-id="${l.id}" data-n="${Math.min(l.qtd,50)}">Pôr ${fmt(Math.min(l.qtd,50))} · ${brl(valorUnit(l))}/un</button>${l.qtd>50?`<button data-fn="bal" data-id="${l.id}" data-n="${l.qtd}">Pôr todas (${fmt(l.qtd)})</button>`:''}</div>`).join(''):'<p class="dim sm">Nada para vender ainda. Mudas na bancada já passando da metade do crescimento podem ir como mudinhas.</p>'}`};
{const ae0=abrirExped;abrirExped=function(){ae0();const sh=document.getElementById('sheet');if(sh.hidden)return;SHEETFN.bal=ds=>{porLoteNaCaixa(ds.id,+ds.n||undefined);abrirExped()};SHEETFN.caixa=()=>abrirCaixaVendas();SHEETFN.doar=()=>abrirDoacao();
 sh.querySelector('.bb')?.insertAdjacentHTML('afterbegin',`<div class="row"><button class="y" data-fn="caixa">Caixa de vendas (${G.caixaV.length} itens)</button><button data-fn="doar">Doar mudas</button></div>`)}}
// a venda acontece de noite
// vaga extra no balcão (1.12: coleta seletiva e feira da vila embrulham esta função)
function balcaoExtra(){return 0}
{const dm0=dormir;dormir=function(){const antes=G.caixaV?G.caixaV.slice():[];dm0();if(!G||G.fim||!G.caixaV)return;
 const vend=[],sobra=[];let total=0,q={pronta:balcaoMax()+G.balcao+balcaoExtra(),mudinha:0,grande:cotaG()+(G.balcaoG||0),arvore:cotaA()+(G.balcaoA||0)};q.mudinha=q.pronta;
 for(const e of G.caixaV.slice()){if(e.tipo==='item'){const B=BOLSA[e.k],v=B.venda*(B.roca?precoMult():1)*e.n;G.din+=v;G.stats.receita+=v;total+=v;vend.push({ico:bico(e.k),n:B.n,q:e.n,v});G.caixaV.splice(G.caixaV.indexOf(e),1);continue}
  const l=lote(e.id);if(!l){G.caixaV.splice(G.caixaV.indexOf(e),1);continue}const tam=e.tam==='mudinha'||e.tam==='pronta'?'pronta':e.tam,n=Math.min(l.qtd,Math.max(0,q[tam]));if(n<=0){sobra.push(e);continue}
  const v=n*valorUnit(l);q[tam]-=n;total+=v;receber(v,n,l.sp);contaTamanho(e.tam==='mudinha'?'mudinha':l.fase,n);vend.push({ico:ico('muda',l.sp),n:SP[l.sp].nome+(e.tam==='mudinha'?' (mudinha)':e.tam==='grande'?' (grande)':e.tam==='arvore'?' (árvore)':''),q:n,v});
  l.qtd-=n;if(l.qtd<=0){remover(l);G.caixaV.splice(G.caixaV.indexOf(e),1)}else sobra.push(e)}
 G.balcao=0;G.balcaoG=0;G.balcaoA=0;
 if(vend.length){G.hoje=G.hoje||{};G.vendasNoite={vend,total,sobra:sobra.length};log(`Vendas da noite: ${brl(total)}.`,'good');
  if(typeof MANHA!=='undefined'&&MANHA.usa())return;// 1.13: a manhã numa tela só (js/manha.js)
  setTimeout(()=>{if(!G||G.fim)return;const vn=G.vendasNoite;if(!vn)return;sheet('Vendas da noite',`<p class="sm">Enquanto você dormia, a caixa de vendas foi recolhida:</p><table class="est vendas"><tbody>${vn.vend.map(x=>`<tr><td>${x.ico}</td><td>${x.n}</td><td>×${fmt(x.q)}</td><td style="text-align:right"><b>${brl(x.v)}</b></td></tr>`).join('')}<tr><td></td><td><b>Total</b></td><td></td><td style="text-align:right"><b class="px">${brl(vn.total)}</b></td></tr></tbody></table>${vn.sobra?`<p class="sm dim">${vn.sobra} lote(s) ficaram na caixa: o mercado já tinha comprado o máximo do dia.</p>`:''}`,[{t:'Ótimo!',cls:'y',f:()=>{fecharSheet();G.vendasNoite=null}}]);paintIcons(document.getElementById('sheet'))},200)}
 else if(sobra.length)log('Nada foi vendido à noite: o mercado já estava cheio.','bad')}}
// vendas pela mochila agora vão para a caixa (base16 chama porNaCaixa)

/* ===== doações ===== */
const DOAR_PARA=[['prefeitura','Prefeitura (arborização urbana)',3],['escola','Escola municipal (pomar e horta)',4],['orgao','Órgão ambiental (viveiro público)',3],['associacao','Associação de moradores / quilombo',4],['igreja','Mutirão de plantio da comunidade',3]];
const MARCOS_DOACAO=[[100,'placahonra','Placa de honra ao mérito'],[300,'trofeusemeador','Troféu Semeador'],[600,'medalhamata','Medalha da Mata'],[1200,'bandeiraverde','Bandeira do viveiro parceiro'],[2500,'bustoviveirista','Busto do viveirista']];
LOJA.deco.push(['placahonra','Placa de honra ao mérito',0,1,'Doou 100 mudas. Presente da prefeitura: não se compra, se merece.',2],['trofeusemeador','Troféu Semeador',0,1,'Doou 300 mudas para escolas e comunidades.',2],['medalhamata','Medalha da Mata',0,1,'Doou 600 mudas. Entregue pelo órgão ambiental.',2],['bandeiraverde','Bandeira do viveiro parceiro',0,1,'Doou 1.200 mudas: o viveiro é parceiro oficial da restauração da região.',2],['bustoviveirista','Busto do viveirista',0,1,'Doou 2.500 mudas. A praça da vila tem um busto seu.',2]);
for(const [id,n,c,nv,t] of LOJA.deco.slice(-5))ITEM[id]={id,n,c,nv,t,cat:'deco',unico:1};
{const dd0=drawDecoViv;drawDecoViv=function(c,id,X,Y){const cx=X+8,gy=Y+15;
 if(id==='placahonra'){R(c,'#5A3414',cx-1,gy-12,2,12);R(c,'#F2C230',cx-7,gy-20,14,9);R(c,'#8A5A00',cx-5,gy-18,10,1);R(c,'#8A5A00',cx-5,gy-15,7,1);return}
 if(id==='trofeusemeador'){R(c,'#5A3414',cx-4,gy-3,8,3);R(c,'#F2C230',cx-1,gy-9,2,6);R(c,'#F2C230',cx-5,gy-17,10,8);R(c,'#FFE680',cx-3,gy-16,3,3);R(c,'#4E9A3C',cx-1,gy-20,2,3);return}
 if(id==='medalhamata'){R(c,'#5A3414',cx-1,gy-14,2,14);R(c,'#D8402A',cx-3,gy-20,6,6);blob(c,cx,gy-10,5,5,'#F2C230');R(c,'#4E9A3C',cx-2,gy-12,4,4);return}
 if(id==='bandeiraverde'){R(c,'#8A8A8A',cx-1,gy-26,2,26);R(c,'#3E8A44',cx+1,gy-25,12,8);R(c,'#F2C230',cx+4,gy-23,4,4);return}
 if(id==='bustoviveirista'){R(c,'#8A8A8A',cx-5,gy-4,10,4);R(c,'#A8A8A8',cx-3,gy-10,6,6);blob(c,cx,gy-14,3,4,'#C8C8C8');R(c,'#F2C230',cx-3,gy-18,6,2);return}
 dd0(c,id,X,Y)}}
function abrirDoacao(){const pr=G.lotes.filter(l=>l.fase==='pronta'&&l.local!=='caixa');const prox=MARCOS_DOACAO.find(m=>G.doadas<m[0]);
 SHEETFN.doarL=ds=>{const l=lote(+ds.id),[k,nome,repG]=DOAR_PARA.find(d=>d[0]===ds.p);if(!l)return;const n=Math.min(l.qtd,+ds.n||l.qtd);if(n<=0)return;
  const velho=slotDe(l);l.qtd-=n;if(l.qtd<=0){remover(l)}G.doadas+=n;G.stats.doacoes+=n;const rep=Math.min(6,Math.max(1,Math.round(n/25)))*(repG>3?1.2:1);mudaRep(Math.round(rep),`doação de ${fmt(n)} mudas: ${nome.toLowerCase()}`);ganhaXP(10+n/4);G.stats.vendidas+=0;
  for(const [m,id,nm] of MARCOS_DOACAO)if(G.doadas>=m&&!G.dec[id]){G.dec[id]=1;sfx('nivel');setTimeout(()=>sheet('Reconhecimento!',`<p>Pelas <b>${fmt(m)} mudas doadas</b>, você recebeu: <b>${nm}</b>.</p><p class="sm dim">${ITEM[id].t} Coloque num espaço livre do viveiro.</p>`,[{t:'Que honra!',cls:'y',f:()=>fecharSheet()}]),300)}
  sfx('coleta');log(`Doou ${fmt(n)} mudas de ${SP[l.sp].nome} para: ${nome}.`,'good');toast(`Doação feita! Reputação +${Math.round(rep)}.`);abrirDoacao()};
 sheet('Doar mudas',`<p class="sm">Doar não dá dinheiro, mas dá <b>reputação</b> (+1 a +6 por doação, conforme a quantidade), <b>XP</b> e, em marcos de mudas doadas, <b>objetos únicos</b> que não se compram.</p>
 <p class="sm">Mudas doadas até hoje: <b>${fmt(G.doadas)}</b>${prox?` · próximo marco: ${fmt(prox[0])} (${prox[2]})`:' · todos os marcos alcançados!'}</p>
 ${pr.length?pr.map(l=>`${infoLote(l)}<div class="row">${DOAR_PARA.map(([k,nome])=>`<button data-fn="doarL" data-id="${l.id}" data-p="${k}" data-n="${Math.min(l.qtd,50)}">${nome.split(' (')[0]} · ${fmt(Math.min(l.qtd,50))}</button>`).join('')}</div>`).join(''):'<p class="dim sm">Nenhuma muda pronta para doar.</p>'}`)}

/* ===== reputação ===== */
REPN.length=0;REPN.push([0,'Desconhecido'],[5,'Novato do bairro'],[10,'Conhecido no bairro'],[18,'Viveirista de confiança'],[25,'Respeitado na região'],[35,'Fornecedor da prefeitura'],[45,'Referência regional'],[55,'Parceiro da restauração'],[70,'Viveiro modelo'],[85,'Guardião das sementes'],[100,'Lenda das mudas nativas']);
const REP_EFEITOS=[['Preço das mudas','+0,1% por ponto (até +10%)'],['Clientes do balcão por dia','25 + 2 por ponto'],['Mudas grandes vendidas por dia','2 + 1 a cada 10 pontos'],['Árvores vendidas por dia','1 + 1 a cada 30 pontos'],['Chance de pedido novo por dia','22% + 1% por ponto'],['Pedidos de prefeitura e restauração','a partir do RENASEM e de 10 pontos'],['Meta "Nome na praça"','25 pontos: prêmio R$ 800']];
const REP_GANHA=[['Entregar pedido comum','+1'],['Entregar pedido com RENASEM','+2'],['Entregar pedido de restauração','+3'],['Projeto de restauração adequado / mínimo / crítico','+6 / +2 / −4'],['Doar mudas (por doação)','+1 a +6'],['Fiscalização aprovada','+3'],['Vídeo sobre o viveiro','+3'],['Aula para a turma da escola','+1 a +3'],['Ajudar a Comadre Florzinha','+4'],['Encontro com o Curupira','+5'],['Coleção completa de uma região','+3'],['Conversas, trocas e bichos ajudados','+1 cada'],['Quests da vila e da aldeia','+1 a +5'],['Pedido não entregue (venceu)','−2'],['Vender sem registro no RENASEM','−2'],['Advertência do órgão ambiental','−2'],['Orientação do órgão não cumprida','−1 cada'],['Projeto de restauração reprovado','−4']];
GT.reputacao=()=>{const r=G.rep,atual=repNome(),prox=REPN.find(x=>x[0]>r);
 return `<p class="sm">Reputação: <b class="px">${r}</b> de 100 · <b>${atual}</b>${prox?` · próximo título: ${prox[1]} (${prox[0]})`:''}</p><div class="meter"><i style="width:${r}%"></i></div>
 <h3>Títulos</h3><table class="est"><tbody>${REPN.map(([v,n])=>`<tr class="${r>=v?'':'dim'}"><td>${v}</td><td>${n}${atual===n?' <span class="tag g">você</span>':''}</td></tr>`).join('')}</tbody></table>
 <h3>O que a reputação muda</h3><table class="est"><tbody>${REP_EFEITOS.map(([a,b])=>`<tr><td>${a}</td><td>${b}</td></tr>`).join('')}</tbody></table>
 <h3>Como ganhar e perder</h3><table class="est"><tbody>${REP_GANHA.map(([a,b])=>`<tr><td>${a}</td><td><b>${b}</b></td></tr>`).join('')}</tbody></table>`};
{const ag0=abrirGestao;abrirGestao=function(){ag0();const sh=document.getElementById('sheet');const tabs=sh.querySelector('.tabs');if(tabs&&!tabs.querySelector('[data-tab=reputacao]'))tabs.insertAdjacentHTML('beforeend',`<button data-tab="reputacao" class="${gTab==='reputacao'?'on':''}">Reputação</button>`);
 if(gTab==='reputacao'){const bb=sh.querySelector('.bb');if(bb)bb.innerHTML=GT.reputacao()}}}
// mudas na caixa não contam como estoque disponível para pedidos e projetos
{const pr0=prontos;prontos=function(sp,div,tam){return pr0(sp,div,tam).filter(l=>l.local!=='caixa')}}
