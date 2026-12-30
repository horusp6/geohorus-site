"use strict";
/* ---------- modo teste ----------
   Abra teste.html (ou index.html?teste). Começa com dinheiro infinito, nível máximo, todas as regiões,
   ampliações, melhorias e ferramentas. O save é separado do jogo normal.
   Na Gestão → Jogo aparecem botões para passar dias, encher a energia, fazer as mudas crescerem etc. */
function aplicarModoTeste(){
 G.teste=1;G.din=999999;G.nivel=NVMAX;G.xp=0;G.pts=10;G.rep=60;G.tut='off';QUESTS.forEach(([k])=>G.q[k]=1);
 G.agro.comprado=true;G.zonas=G.zonas||{};for(const z of ZONA_ORDEM)G.zonas[z]=1;
 G.ampl=G.ampl||{};for(const k in AMPL)G.ampl[k]=true;for(const k in UPG)G.up[k]=true;
 for(const cat of ['ferr','movel','comodos'])for(const [id] of LOJA[cat])G.tem[id]=1;
 garantir();for(const a in G.slots)G.slots[a].forEach(s=>s.on=true);
 // 1.16: lugares novos no mapa, terreno e viveiro grande montados, pazinha na mão e mudas prontas para plantar nas clareiras
 G.terreno.achou=1;G.terreno.etapa=3;G.vg.achou=1;for(const k in VG.partes)G.vg.p[k]=1;G.etapas=G.etapas||{};for(const z of ['praia','mangue','riacho','lagoa'])G.etapas[z]=G.etapas[z]||1;
 if(!G.museu.paz)G.museu.paz=1;G.tem.pazinha=1;for(const sp of ['angico','ipe','cedro','inga','jatoba','aroeira'])if(SP[sp]&&!G.lotes.some(l=>l.sp===sp&&l.fase==='pronta'))addLote({sp,fase:'pronta',qtd:60,matrizes:4});
 G.estoque.saco=999;G.estoque.vaso=999;G.energia=enMax();aplicarCasa();buildBg();hud();
 log('Modo teste ligado: dinheiro infinito e tudo aberto.','good');
}
function testeAcao(a){
 const passa=n=>{for(let i=0;i<n;i++){for(const k in G.slots)for(const s of G.slots[k])if(s.lote!=null)s.agua=80;dormir();const sh=document.getElementById('sheet');if(!sh.hidden&&!G.fim)fecharSheet()}};
 if(a==='dia')passa(1);if(a==='semana')passa(7);
 if(a==='energia'){G.energia=enMax();toast('Energia cheia.')}
 if(a==='crescer'){for(const l of G.lotes){if(['crescendo','grandecresc','arvcresc'].includes(l.fase))l.prog=.99;if(l.fase==='germinando')l.germEm=G.dia+1;if(l.fase==='rustificando')l.rust=3}passa(1);toast('Tudo cresceu um passo.')}
 if(a==='frutos'){G.testeFrutos=!G.testeFrutos;OUT.clear();toast(G.testeFrutos?'Todas as árvores com frutos (só no modo teste).':'Frutos voltaram ao calendário normal.')}
 if(a==='pedidos'){for(let i=0;i<3;i++)gerarPedido();toast('3 pedidos novos.')}
 if(a==='gente'){gerarGente();toast('Pessoas novas apareceram.')}
 if(a==='nivel'){ganhaXP(xpPara(G.nivel))}
 gTab='jogo';abrirGestao();
}
