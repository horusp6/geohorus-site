"use strict";
/* ---------- viveiro maior e mudas de vários tamanhos (versão 1.2.0) ----------
   Tamanhos de venda:
     Mudinha   (ainda crescendo, metade do caminho, sem rustificar) .... 40% do preço, só no balcão
     Muda      (pronta, depois da rustificação no sol) .................. preço base
     Grande    (≈1 m, em saco de 5 L, área de mudas grandes) ............ 5 × o preço
     Árvore    (2–3 m, em vaso de 50 L, área de árvores) ................ 25 × o preço
   Mudas grandes e árvores precisam de sacos/vasos (comprados) e de espaço nas ampliações do viveiro. */
const TAM={mudinha:{n:'Mudinha',f:.4},pronta:{n:'Muda',f:1},grande:{n:'Muda grande',f:5},arvore:{n:'Árvore',f:25}};
const TAM_TXT={grande:'mudas grandes',arvore:'árvores'};
const INSUMO={saco:{n:'Saco de 5 L com substrato',c:2,pac:30},vaso:{n:'Vaso de 50 L com substrato',c:25,pac:1}};
const AMPL={
 sombra2:{n:'Casa de sombra 2',nv:3,c:1500,dia:6,area:'bancada',ini:8,t:'Mais 10 bancadas de tubetes com sombrite. Cada bancada ainda precisa ser montada.'},
 vasos:{n:'Área de mudas grandes',nv:5,c:2500,dia:5,area:'grande',ini:0,t:'Chão de brita para mudas em sacos de 5 L. Mudas grandes (≈1 m) valem 5 vezes mais, para paisagismo e arborização.'},
 arvores:{n:'Área de árvores em vaso',nv:8,c:5000,dia:8,area:'arvore',ini:0,t:'Vasos de 50 L para árvores de 2 a 3 metros. Demoram, mas valem 25 vezes o preço da muda.'}
};
const fatorTamanho=l=>l.fase==='crescendo'?TAM.mudinha.f:l.fase==='formada'?.5:l.fase==='grande'?TAM.grande.f:l.fase==='arvore'?TAM.arvore.f:(l.fase==='pronta'&&l.idade>20?.6:1);
function slotTravado(o){return (o.a==='bancada'&&o.i>=8&&!G.ampl.sombra2)||(o.a==='grande'&&!G.ampl.vasos)||(o.a==='arvore'&&!G.ampl.arvores)}
const ampDoSlot=o=>o.a==='bancada'?'sombra2':o.a==='grande'?'vasos':'arvores';
const custoAmpl=()=>Object.keys(AMPL).reduce((a,k)=>a+(G.ampl&&G.ampl[k]?AMPL[k].dia:0),0);

function abrirAmpliacao(k){const A=AMPL[k];
 if(G.ampl[k])return toast(`${A.n}: já é sua. Monte os espaços tracejados para usar.`,3500);
 const lock=G.nivel<A.nv;
 sheet(A.n,`<p>${A.t}</p><p class="sm">Custo do terreno e da estrutura: <b>${brl(A.c)}</b>. Manutenção: <b>${brl(A.dia)} por dia</b> (água, luz e reparos).</p>${lock?`<p class="aviso">Abre no nível ${A.nv}.</p>`:''}`,
  [{t:`Comprar · ${brl(A.c)}`,cls:'y',dis:lock||G.din<A.c,f:()=>{gastar(A.c);G.ampl[k]=true;const s=G.slots[A.area][A.ini];if(s)s.on=true;log(`Ampliou o viveiro: ${A.n}.`,'good');sfx('compra');ganhaXP(30);buildBg();fecharSheet();toast(`${A.n} pronta! O primeiro espaço já está montado.`,4500)}}]);
}

/* ---------- desenho ---------- */
function bgViveiroExtra(c){
 c.fillStyle='rgba(30,40,20,.16)';for(let x=32*TS;x<40*TS;x+=4)c.fillRect(x,9*TS,1,12*TS);for(let y=9*TS;y<21*TS;y+=4)c.fillRect(32*TS,y,8*TS,1);
 [[31.8,8.8],[39.6,8.8],[31.8,20.6],[39.6,20.6]].forEach(([x,y])=>{R(c,'#2A1A0C',x*TS-1,y*TS-1,5,12);R(c,'#8A5A2A',x*TS,y*TS,3,10);R(c,'#A87A4A',x*TS,y*TS,1,10)});
 if(!G)return;
 const cerca=(x0,x1)=>{for(let x=x0;x<=x1;x++){R(c,'#6A4A2A',x*TS,9*TS-2,TS,2);R(c,'#6A4A2A',x*TS,21*TS-4,TS,2);if(x%2===0){R(c,'#4A2A10',x*TS+7,9*TS-6,2,7)}}for(let y=9;y<21;y++){R(c,'#6A4A2A',x0*TS,y*TS,2,TS);R(c,'#6A4A2A',(x1+1)*TS-2,y*TS,2,TS)}};
 if(!G.ampl.sombra2){R(c,'rgba(120,200,80,.55)',32*TS,9*TS,8*TS,12*TS);cerca(32,39)}
 if(!G.ampl.vasos){R(c,'rgba(120,200,80,.55)',41*TS,9*TS,4*TS,12*TS);cerca(41,44)}
 if(!G.ampl.arvores){R(c,'rgba(120,200,80,.55)',45*TS,9*TS,4*TS,12*TS);cerca(45,48)}
}
DESENHO_OBJ.amp=(c,o,t)=>{const X=o.x*TS,Y=o.y*TS,ok=G.ampl[o.amp];comContorno(c,X+8,Y+15,cc=>{R(cc,'#5A3414',X+7,Y-4,2,19);R(cc,ok?'#3E8A44':'#B8742E',X+1,Y-11,14,9);R(cc,'#FFF4D6',X+3,Y-9,10,1);R(cc,'#FFF4D6',X+3,Y-6,7,1);if(!ok){R(cc,'#D8402A',X+11,Y-7,3,3)}},'#2A1A0C')};
ACAO_OBJ.amp=o=>abrirAmpliacao(o.amp);
ROTULO_OBJ.amp=o=>G.ampl[o.amp]?AMPL[o.amp].n:`À venda: ${AMPL[o.amp].n.toLowerCase()}`;

function mudaMini(c,x,gy,sp,h,copaW){const f=(FOLHA[sp]||['simples','#3E8A44'])[1],tipo=(FOLHA[sp]||[])[0];
 if(tipo==='palmeira'){R(c,'#8A8A78',x,gy-h,1,h);for(let i=1;i<=copaW;i++){R(c,f,x-i,gy-h+Math.floor(i/2),1,2);R(c,f,x+i,gy-h+Math.floor(i/2),1,2)}return}
 if(tipo==='acicular'){R(c,'#6B4A32',x,gy-h,1,h);for(let j=2;j<h;j+=2){const w=Math.min(copaW,1+Math.floor(j/3));R(c,f,x-w,gy-h+j,w*2+1,1)}return}
 R(c,'#6B4A32',x,gy-h,1,h);blob(c,x,gy-h,copaW,Math.max(2,Math.round(copaW*.7)),f);R(c,tom(f,1.3),x-1,gy-h-1,2,1)}
function drawSlotGrande(c,o,t){
 const s=G.slots[o.a][o.i],X=o.x*TS,Y=o.y*TS,W=o.w*TS;
 if(!s.on){c.strokeStyle='rgba(255,244,214,.6)';c.setLineDash([2,2]);c.strokeRect(X+1.5,Y+1.5,W-3,o.h*TS-3);c.setLineDash([]);R(c,'rgba(255,244,214,.75)',X+W/2-1,Y+4,2,8);R(c,'rgba(255,244,214,.75)',X+W/2-4,Y+7,8,2);return}
 const l=s.lote!=null?lote(s.lote):null,wet=s.agua>40;
 if(o.a==='grande'){const n=l?Math.max(1,Math.round(clamp(l.qtd/CAP.grande,0,1)*6)):0;
  for(let k=0;k<6;k++){const px=X+3+k*7;R(c,'#1A1A1A',px-2,Y+9,6,6);R(c,wet?'#3A2A1A':'#6A5A48',px-1,Y+9,4,1);if(l&&k<n){const p=l.fase==='grandecresc'?clamp(l.prog,0,1):1;mudaMini(c,px+1,Y+9,l.sp,8+Math.round(p*8),2+Math.round(p*2))}}}
 else{const n=l?Math.max(1,Math.round(clamp(l.qtd/CAP.arvore,0,1)*3)):0;
  for(let k=0;k<3;k++){const px=X+8+k*15,gy=Y+o.h*TS-2;R(c,'#8A3A1A',px-5,gy-8,11,8);R(c,'#B8542A',px-5,gy-8,11,2);R(c,'#6A2A10',px-4,gy-1,9,1);if(l&&k<n){const p=l.fase==='arvcresc'?clamp(l.prog,0,1):1;mudaMini(c,px,gy-8,l.sp,14+Math.round(p*12),3+Math.round(p*3))}}}
 if(l&&['grande','arvore'].includes(l.fase)&&Math.floor(t*2+o.i)%4===0){R(c,'#FFF4B0',X+W-6,Y-4,4,4);R(c,'#F2C230',X+W-5,Y-5,2,6);R(c,'#F2C230',X+W-7,Y-3,6,2)}
 if(l&&s.agua<25&&Math.floor(t*3)%2===0){R(c,'#1D4E78',X+W/2-3,Y-9,6,7);R(c,'#4FA3E0',X+W/2-2,Y-8,4,5)}
 if(s.formiga){for(let k=0;k<5;k++){const ax=X+((t*20+k*13)%W),ay=Y+4+((k*5)%8);R(c,'#111',ax,ay,2,1)}}
}

/* ---------- envasar (passar para saco ou vaso) ---------- */
function comprarInsumo(k,n){const I=INSUMO[k],c=I.c*n;if(G.din<c)return false;gastar(c);G.estoque[k]=(G.estoque[k]||0)+n;log(`Comprou ${n} ${k==='saco'?'sacos de 5 L':'vasos de 50 L'} por ${brl(c)}.`);sfx('compra');return true}
function menuEnvasar(o,s){
 const grande=o.a==='grande',fonte=grande?'pronta':'grande',k=grande?'saco':'vaso',cap=CAP[o.a];
 const ls=G.lotes.filter(l=>l.fase===fonte);
 SHEETFN.insumo=ds=>{comprarInsumo(ds.k,+ds.n);menuEnvasar(o,s)};
 SHEETFN.envasar=ds=>{const l=lote(+ds.id);if(!l)return;const n=Math.min(l.qtd,cap,G.estoque[k]||0);if(n<=0)return toast(`Compre ${grande?'sacos':'vasos'} primeiro.`);if(!cansa(grande?6:8))return;
  const velho=slotDe(l),nl=split(l,n);if(nl===l&&velho)velho.s.lote=null;
  G.estoque[k]-=n;nl.fase=grande?'grandecresc':'arvcresc';nl.prog=0;nl.adubo=0;nl.inicio=G.dia;s.lote=nl.id;s.agua=Math.max(s.agua,70);ganhaXP(grande?10:16);
  log(`${SP[nl.sp].nome}: ${fmt(n)} ${grande?'mudas passaram para sacos de 5 L':'mudas grandes passaram para vasos de 50 L'}.`,'good');fecharSheet();
  toast(grande?`Envasado! Em ~${diasTam(nl.sp,'grande')} dias viram mudas grandes.`:`Plantado nos vasos! Em ~${diasTam(nl.sp,'arvore')} dias viram árvores.`,4500)};
 const est=G.estoque[k]||0,I=INSUMO[k];
 sheet(`${grande?'Sacos grandes':'Vasos de árvore'} ${o.i+1}`,`<p class="sm">${grande?`Passe mudas <b>prontas</b> para sacos de 5 L (até ${cap} por espaço). Elas crescem até ≈1 m e valem <b>5 vezes</b> mais.`:`Passe <b>mudas grandes</b> para vasos de 50 L (até ${cap} por espaço). Viram árvores de 2 a 3 m e valem <b>25 vezes</b> o preço da muda.`}</p>
 <div class="card"><b>No galpão: ${fmt(est)} ${grande?'sacos':'vasos'}</b><span class="sm dim">${I.n}: ${brl(I.c)} cada.</span><div class="row"><button data-fn="insumo" data-k="${k}" data-n="${grande?30:1}" ${G.din<I.c*(grande?30:1)?'disabled':''}>Comprar ${grande?'30 sacos':'1 vaso'} · ${brl(I.c*(grande?30:1))}</button>${grande?'':`<button data-fn="insumo" data-k="vaso" data-n="${cap}" ${G.din<I.c*cap?'disabled':''}>Comprar ${cap} vasos · ${brl(I.c*cap)}</button>`}</div></div>
 ${ls.length?ls.map(l=>`${infoLote(l)}<button class="y" data-fn="envasar" data-id="${l.id}" ${est<=0?'disabled':''}>Envasar ${fmt(Math.min(l.qtd,cap,est))} de ${SP[l.sp].nome}</button>`).join(''):`<p class="dim sm">${grande?'Nenhuma muda pronta. Elas ficam prontas depois da rustificação no pleno sol.':'Nenhuma muda grande ainda. Primeiro passe mudas prontas para os sacos.'}</p>`}`);
}
const diasTam=(sp,tam)=>Math.round(cDias(sp)*(tam==='arvore'?1.5:1));
function btnsExtra(l,s,o,btns){
 if(['grandecresc','arvcresc'].includes(l.fase)&&!l.adubo)btns.push({t:'Adubar · R$ 15,00',f:()=>{if(!pode(15)||!cansa(2))return;gastar(15);l.adubo=6;fecharSheet();toast('Adubo aplicado: cresce mais rápido por 6 dias.')}});
 if(l.fase==='pronta'&&G.ampl.vasos)btns.push({t:'Passar para sacos (muda grande)',f:()=>{const o2=SCN.viveiro.objs.find(x=>x.k==='slot'&&x.a==='grande'&&G.slots.grande[x.i].on&&G.slots.grande[x.i].lote==null);fecharSheet();if(!o2)return toast('Nenhum espaço livre na área de mudas grandes.');menuEnvasar(o2,G.slots.grande[o2.i])}});
 if(l.fase==='grande'&&G.ampl.arvores)btns.push({t:'Passar para vasos (árvore)',f:()=>{const o2=SCN.viveiro.objs.find(x=>x.k==='slot'&&x.a==='arvore'&&G.slots.arvore[x.i].on&&G.slots.arvore[x.i].lote==null);fecharSheet();if(!o2)return toast('Nenhum espaço livre na área de árvores.');menuEnvasar(o2,G.slots.arvore[o2.i])}});
}
// Crescimento noturno das fases novas (chamado em dormir)
function cresceTamanho(l,seco,m){
 const d=SP[l.sp];
 if(l.fase==='grandecresc'||l.fase==='arvcresc'){if(seco)return;let r=1/diasTam(l.sp,l.fase==='grandecresc'?'grande':'arvore');if([5,6,7].includes(m))r*=.7;if(l.adubo>0){r*=(l.aduboF||1.3);l.adubo--}l.prog+=r;
  if(l.prog>=1){l.fase=l.fase==='grandecresc'?'grande':'arvore';l.idade=0;if(G.est){const k=l.fase==='grande'?'grandesProd':'arvoresProd';G.est[k]=(G.est[k]||0)+l.qtd}log(`${d.nome} (${l.code}): ${fmt(l.qtd)} ${l.fase==='grande'?'mudas grandes prontas!':'árvores prontas para venda!'}`,'good')}}
 else if(l.fase==='grande'||l.fase==='arvore')l.idade++;
}

/* ---------- vendas por tamanho ---------- */
const cotaG=()=>Math.max(0,2+Math.floor(G.rep/10)+(tem('caminhonete')?2:0)-(G.balcaoG||0));
const cotaA=()=>Math.max(0,1+Math.floor(G.rep/30)+(tem('caminhonete')?1:0)-(G.balcaoA||0));
const cotaDe=l=>l.fase==='grande'?cotaG():l.fase==='arvore'?cotaA():balcaoMax();
function venderBalcao(id){const l=lote(+id);if(!l)return;const n=Math.min(l.qtd,cotaDe(l));if(n<=0)return;const v=n*precoBalcao(l);receber(v,n,l.sp);contaTamanho(l.fase,n);
 ganhaXP(Math.max(3,l.fase==='arvore'?n*8:l.fase==='grande'?n*2:n/8));
 if(l.fase==='grande')G.balcaoG=(G.balcaoG||0)+n;else if(l.fase==='arvore')G.balcaoA=(G.balcaoA||0)+n;else G.balcao+=n;
 l.qtd-=n;if(l.qtd<=0)remover(l);log(`Balcão: ${fmt(n)} ${nomeTam(l)} de ${SP[l.sp].nome} por ${brl(v)}.`,'good');toast(`Vendeu ${fmt(n)}: +${brl(v)}`);abrirExped()}
const nomeTam=l=>l.fase==='crescendo'?'mudinhas':l.fase==='grande'?'mudas grandes':l.fase==='arvore'?'árvores':'mudas';
function htmlBalcao(){
 const vend=G.lotes.filter(l=>l.fase==='pronta'||l.fase==='grande'||l.fase==='arvore'||(l.fase==='crescendo'&&l.prog>=.5&&slotDe(l)));
 const ord={arvore:0,grande:1,pronta:2,crescendo:3};vend.sort((a,b)=>ord[a.fase]-ord[b.fase]);
 return `<h3>Balcão</h3><p class="sm dim">Hoje: até ${fmt(balcaoMax())} mudas e mudinhas · ${fmt(cotaG())} mudas grandes · ${fmt(cotaA())} árvores. Clientes aumentam com a reputação.</p>
 <p class="sm dim">Mudinhas (na bancada, da metade do crescimento em diante) saem mais cedo, mas por ${pct(TAM.mudinha.f)} do preço e não servem para os pedidos de restauração.</p>
 ${vend.length?vend.map(l=>{const q=Math.min(l.qtd,cotaDe(l));return `${infoLote(l)}<div class="row"><span class="tag ${l.fase==='arvore'||l.fase==='grande'?'g':''}">${TAM[l.fase==='crescendo'?'mudinha':l.fase].n}</span><button data-fn="bal" data-id="${l.id}" ${q<=0?'disabled':''}>Vender ${fmt(q)} · ${brl(precoBalcao(l))}/un</button></div>`}).join(''):'<p class="dim sm">Nada para vender ainda. Mudas na bancada já podem sair como mudinhas da metade do crescimento em diante.</p>'}`;
}

/* ---------- pedidos de mudas grandes e de espécies das regiões novas ---------- */
function pedidoNovo(){
 const pm=precoMult(),r=Math.random(),conhecidas=novasLiberadas();
 if(G.ampl.arvores&&r<.12){const e=pick(['ipe','paubrasil','jequitiba','pitanga','jatoba','araucaria','sapucaia','pequi','umbu'].filter(s=>todas().includes(s))||['ipe']);
  return{cliente:pick(['Praça nova da prefeitura','Condomínio de alto padrão','Paisagismo de parque urbano']),itens:[{sp:e,qtd:ri(2,5)}],tam:'arvore',preco:+(SP[e].preco*TAM.arvore.f*1.25*pm).toFixed(2),vence:G.dia+ri(30,50)}}
 if(G.ampl.vasos&&r<.3){const e=[...todas()].sort(()=>Math.random()-.5).slice(0,ri(1,2));
  return{cliente:pick(['Arborização de avenida','Escritório de paisagismo','Loteamento (calçadas)']),itens:e.map(s=>({sp:s,qtd:ri(1,4)*10})),tam:'grande',preco:+(e.reduce((a,s)=>a+SP[s].preco,0)/e.length*TAM.grande.f*1.2*pm).toFixed(2),vence:G.dia+ri(25,40)}}
 if(conhecidas.length&&r<.48){const e=[...conhecidas].sort(()=>Math.random()-.5).slice(0,ri(1,2)),z=ZONAS[zonaDe(e[0])].nome;
  return{cliente:pick([`Restauração na região: ${z}`,`Coleção de botânica (${z})`,`Pomar de nativas (${z})`]),itens:e.map(s=>({sp:s,qtd:ri(2,6)*10})),preco:+(e.reduce((a,s)=>a+SP[s].preco,0)/e.length*1.5*pm).toFixed(2),vence:G.dia+ri(24,44)}}
 return null;
}
