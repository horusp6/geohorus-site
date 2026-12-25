"use strict";
/* ---------- flores nativas (versão 1.4.0) ----------
   Flores nativas espalhadas pelas regiões. O jogador tira uma muda pequena (nunca a planta inteira),
   leva na mochila, planta num vaso de flores (decoração colocada nos espaços do viveiro),
   e depois de florir pode dividir a touceira para ter mais mudas. Há pedidos de flores, mais raros. */
const FLORES={
 neomarica:{n:'Falsa-íris',ci:'Neomarica caerulea',cor:'#5A6AD8',zonas:['mata','restinga'],preco:9,t:'Flor azul de vida curta: cada flor dura um dia, mas a touceira floresce muito.'},
 fucsia:{n:'Brinco-de-princesa',ci:'Fuchsia regia',cor:'#D83A6A',zonas:['primaria','mata'],preco:12,t:'Flor nativa da Serra do Mar, adorada pelos beija-flores.'},
 heliconia:{n:'Helicônia',ci:'Heliconia velloziana',cor:'#E8502A',zonas:['primaria','amazonia'],preco:14,t:'Brácteas vermelhas em forma de bico. Gosta de sombra e umidade.'},
 begonia:{n:'Begônia-nativa',ci:'Begonia sp.',cor:'#F08AA8',zonas:['primaria','mata'],preco:8,t:'O Brasil tem centenas de begônias nativas, muitas só na Mata Atlântica.'},
 bromelia:{n:'Bromélia',ci:'Aechmea sp.',cor:'#E8508A',zonas:['restinga','primaria'],preco:15,t:'A água que junta no centro vira casa de pererecas e insetos. Tire só um filhote lateral.'},
 salsapraia:{n:'Salsa-da-praia',ci:'Ipomoea pes-caprae',cor:'#C858B8',zonas:['restinga'],preco:7,t:'Trepadeira rasteira que segura a areia das dunas.'},
 acucena:{n:'Açucena',ci:'Hippeastrum sp.',cor:'#D8402A',zonas:['cerrado','caatinga','pampa'],preco:12,t:'Bulbo nativo que floresce depois das primeiras chuvas.'},
 petunia:{n:'Petúnia-nativa',ci:'Petunia integrifolia',cor:'#B83A9A',zonas:['pampa'],preco:9,t:'Ancestral selvagem das petúnias de jardim, nativa dos campos do Sul.'},
 aguape:{n:'Aguapé-de-baraço',ci:'Eichhornia azurea',cor:'#8A7AE0',zonas:['pantanal'],preco:9,t:'Planta aquática nativa do Pantanal, com flores lilases.'}
};
for(const [k,F] of Object.entries(FLORES))BOLSA['m_'+k]={n:`Muda de ${F.n.toLowerCase()}`,pilha:5,c:0,venda:F.preco,t:`${F.ci}. ${F.t} Plante num vaso de flores.`,flor:k};
LOJA.deco.push(['vasoflor','Vaso de flores',25,1,'Vaso vazio para plantar as flores nativas que você coletar.']);ITEM.vasoflor={id:'vasoflor',n:'Vaso de flores',c:25,nv:1,t:'Vaso vazio para plantar as flores nativas que você coletar.',cat:'deco'};
const DIAS_FLOR=6,DIAS_DIVIDIR=5;

/* ---------- flores silvestres nas regiões ---------- */
const FPOS={};
function floresDaCena(n){if(!SCN[n])return[];if(FPOS[n])return FPOS[n];const ks=Object.keys(FLORES).filter(k=>FLORES[k].zonas.includes(n));if(!ks.length)return FPOS[n]=[];
 const r=mulberry(5150+n.length*97),lst=[];for(let i=0;i<7;i++){const q=lugarLivre(SCN[n],r);lst.push({id:n+':'+i,f:ks[i%ks.length],x:Math.floor(q.x),y:Math.floor(q.y)})}return FPOS[n]=lst}
OBJ_DIN.push(()=>{G.floresColh=G.floresColh||{};return floresDaCena(scene.nome).filter(p=>G.dia-(G.floresColh[p.id]??-99)>=6).map(p=>({k:'florsil',p,x:p.x,y:p.y,w:1,h:1,act:1}))});
function desenhaFlor(c,f,X,Y,t,grande){const F=FLORES[f],b=Math.round(Math.sin(t*2+X)*.6);R(c,'#3E8A34',X+7,Y+6,2,9);R(c,'#4E9A3C',X+3+b,Y+9,4,2);R(c,'#4E9A3C',X+9+b,Y+8,4,2);
 for(const [dx,dy] of grande?[[-2,0],[3,-2],[0,-4],[5,1]]:[[0,0],[3,-2]]){R(c,F.cor,X+6+dx+b,Y+3+dy,3,3);R(c,'#FFF4B0',X+7+dx+b,Y+4+dy,1,1)}}
DESENHO_OBJ.florsil=(c,o,t)=>desenhaFlor(c,o.p.f,o.x*TS,o.y*TS,t,true);
ROTULO_OBJ.florsil=o=>`${FLORES[o.p.f].n}: tirar uma muda`;
ACAO_OBJ.florsil=o=>{const F=FLORES[o.p.f];if(!cabeItem('m_'+o.p.f))return toast('Mochila cheia.');if(!cansa(2))return;guardarItem('m_'+o.p.f,1);G.floresColh[o.p.id]=G.dia;G.floresVistas=G.floresVistas||{};G.floresVistas[o.p.f]=1;
 sfx('coleta');burst(o.x*TS+8,o.y*TS+6,10,[F.cor,'#3E8A34'],{tipo:'folha',up:30});juiceTexto(`+1 muda de ${F.n.toLowerCase()}`,F.cor);ganhaXP(3);toast(`Muda de ${F.n.toLowerCase()} na mochila. Tire só um pedacinho: a planta continua aqui.`,3500)};

/* ---------- vasos de flores no viveiro ---------- */
{const ds0=drawSpot;drawSpot=function(c,o,t){if(G.spot[o.i]!=='vasoflor')return ds0(c,o,t);const X=o.x*TS,Y=o.y*TS,v=(G.vasos||{})[o.i];
 R(c,'rgba(0,0,0,.2)',X+2,Y+14,12,2);R(c,'#9A4A2A',X+3,Y+8,10,7);R(c,'#C8642A',X+3,Y+8,10,2);R(c,'#5A3A1A',X+4,Y+8,8,1);
 if(v){const d=G.dia-v.dia;if(d<DIAS_FLOR){R(c,'#3E8A34',X+7,Y+8-Math.min(5,d+1),2,Math.min(5,d+1));R(c,'#4E9A3C',X+5,Y+5,3,2)}else desenhaFlor(c,v.f,X,Y-4,t,true)}}}
{const as0=abrirSpot;abrirSpot=function(o){if(G.spot[o.i]==='vasoflor')return abrirVaso(o);return as0(o)}}
{const ro0=rotulo;rotulo=function(o){if(o.k==='spot'&&G.spot[o.i]==='vasoflor'){const v=(G.vasos||{})[o.i];return v?`Vaso: ${FLORES[v.f].n}${G.dia-v.dia>=DIAS_FLOR?' (florido)':' (crescendo)'}`:'Vaso de flores: plantar'}return ro0(o)}}
function abrirVaso(o){G.vasos=G.vasos||{};const v=G.vasos[o.i],mudas=Object.keys(FLORES).filter(k=>G.bolsa['m_'+k]>0);
 SHEETFN.plantaF=ds=>{const k=ds.k;if(!(G.bolsa['m_'+k]>0)||!cansa(2))return;G.bolsa['m_'+k]--;G.vasos[o.i]={f:k,dia:G.dia,ult:null};sfx('pop');fecharSheet();toast(`${FLORES[k].n} plantada. Floresce em ${DIAS_FLOR} dias.`)};
 SHEETFN.dividir=()=>{if(!cabeItem('m_'+v.f,2))return toast('Mochila cheia.');if(!cansa(3))return;guardarItem('m_'+v.f,2);v.ult=G.dia;sfx('coleta');juiceTexto('+2 mudas',FLORES[v.f].cor);fecharSheet()};
 SHEETFN.tirarV=()=>{delete G.spot[o.i];G.dec.vasoflor=(G.dec.vasoflor||0);aplicarDeco();fecharSheet();toast('Vaso guardado.')};
 if(!v)return sheet('Vaso de flores',`<p class="sm">Plante uma muda de flor nativa que você trouxe na mochila.</p>${mudas.length?`<div class="grid">${mudas.map(k=>`<div class="card"><b>${FLORES[k].n}</b><span class="ci">${FLORES[k].ci}</span><button class="y" data-fn="plantaF" data-k="${k}">Plantar (tem ${G.bolsa['m_'+k]})</button></div>`).join('')}</div>`:'<p class="dim sm">Nenhuma muda de flor na mochila. Procure flores nas matas, na restinga e nos outros biomas.</p>'}<div class="row"><button data-fn="tirarV">Guardar o vaso</button></div>`);
 const d=G.dia-v.dia,F=FLORES[v.f],pode=d>=DIAS_FLOR&&(v.ult==null||G.dia-v.ult>=DIAS_DIVIDIR);
 sheet(F.n,`<p class="ci">${F.ci}</p><p class="sm">${F.t}</p><p>${d<DIAS_FLOR?`Crescendo: floresce em ${DIAS_FLOR-d} dia(s).`:'Florida! Beija-flores e abelhas passam por aqui.'}</p>${d>=DIAS_FLOR?`<p class="sm dim">${pode?'A touceira já pode ser dividida em 2 mudas novas.':`Dá para dividir de novo em ${DIAS_DIVIDIR-(G.dia-v.ult)} dia(s).`}</p>`:''}`,[{t:'Dividir a touceira (+2 mudas)',cls:'y',dis:!pode,f:SHEETFN.dividir}])}

/* ---------- pedidos de flores ---------- */
{const pn0=pedidoNovo;pedidoNovo=function(){const vist=Object.keys(G.floresVistas||{});if(vist.length&&Math.random()<.12){const k=pick(vist),n=ri(2,5);
  return{cliente:pick(['Floricultura do centro','Paisagista de jardins nativos','Escola (jardim de polinizadores)']),flor:{k,n},total:n,preco:+(FLORES[k].preco*1.5*precoMult()).toFixed(2),vence:G.dia+ri(10,18)}}return pn0()}}
{const al0=alocar;alocar=function(p){if(!p.flor)return al0(p);const tem0=G.bolsa['m_'+p.flor.k]||0;return tem0>=p.flor.n?{ok:true,plano:[],valor:p.flor.n*p.preco,conta:{}}:{ok:false,motivo:`Faltam ${p.flor.n-tem0} mudas de ${FLORES[p.flor.k].n.toLowerCase()} na mochila.`}}}
{const en0=entregar;entregar=function(p){if(!p.flor)return en0(p);const a=alocar(p);if(!a.ok)return;G.bolsa['m_'+p.flor.k]-=p.flor.n;sfx('venda');G.din+=a.valor;G.stats.receita+=a.valor;G.rep=Math.min(100,G.rep+1);ganhaXP(15);G.pedidos=G.pedidos.filter(x=>x!==p);juiceTexto('+'+brl(a.valor),'#F2C230');log(`Pedido de flores entregue para ${p.cliente}: ${brl(a.valor)}.`,'good');toast(`Flores entregues! +${brl(a.valor)}`)}}
