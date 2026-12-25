"use strict";
/* ---------- mochila (inventário) — versão 1.2.0 ----------
   Cada espaço guarda: os frutos de UMA espécie coletados na mata (até levar ao galpão) ou uma pilha de um item.
   Espaços: 6 no começo, +1 a cada 3 níveis, e mais com Bornal, Cesto, Mochila de campo, Caixa térmica e Caminhonete. */
const BOLSA={
 marmita:{n:'Marmita',pilha:5,c:12,t:'Arroz, feijão e farofa: +35 de energia.',en:35},
 rapadura:{n:'Rapadura',pilha:10,c:4,t:'Docinho de cana: +12 de energia.',en:12},
 mel:{n:'Mel de jataí',pilha:10,c:0,venda:25,t:'Mel das abelhas sem ferrão do viveiro. Coma (+20 de energia) ou venda por R$ 25.',en:20},
 isca:{n:'Isca formicida',pilha:10,c:10,t:'Use num lote com formigas para acabar com elas sem o mini-jogo.'},
 peixe:{n:'Peixe assado',pilha:5,c:0,t:'Presente dos pescadores: +30 de energia.',en:30}
};
LOJA.ferr.push(
 ['bornal','Bornal de lona',90,1,'Bolsa de ombro: +1 espaço na mochila.'],
 ['cesto','Cesto de taquara',220,2,'Cesto trançado de bambu: +2 espaços na mochila.'],
 ['caixatermica','Caixa térmica',650,4,'+2 espaços na mochila. Frutos de sementes que não podem secar (recalcitrantes) não perdem força enquanto estão nela.']);
for(const [id,n,c,nv,t] of LOJA.ferr.slice(-3))ITEM[id]={id,n,c,nv,t,cat:'ferr'};
{const m=LOJA.ferr.find(x=>x[0]==='mochila');if(m){m[4]='+20 de energia máxima e +3 espaços na mochila.';ITEM.mochila.t=m[4]}}

function capMochila(){return 6+Math.floor((G.nivel-1)/3)+(tem('bornal')?1:0)+(tem('cesto')?2:0)+(tem('mochila')?3:0)+(tem('caixatermica')?2:0)+(tem('caminhonete')?4:0)}
const frutosNaMochila=()=>G.lotes.filter(l=>l.local==='mochila');
const usoMochila=()=>frutosNaMochila().length+Object.entries(G.bolsa).reduce((a,[k,n])=>a+(n>0?Math.ceil(n/BOLSA[k].pilha):0),0);
const livresMochila=()=>capMochila()-usoMochila();
function cabeNaMochila(sp){return G.lotes.some(l=>l.local==='mochila'&&l.fase==='frutos'&&l.sp===sp&&l.inicio===G.dia)||livresMochila()>0}
function cabeItem(k,n=1){const tem0=G.bolsa[k]||0,P=BOLSA[k].pilha;return Math.ceil((tem0+n)/P)-Math.ceil(tem0/P)<=livresMochila()}
function guardarItem(k,n=1){if(!cabeItem(k,n))return false;G.bolsa[k]=(G.bolsa[k]||0)+n;return true}
function descarregarMochila(){const f=frutosNaMochila();if(!f.length)return;f.forEach(l=>l.local='galpao');toast(`Você guardou ${f.length===1?'os frutos':`frutos de ${f.length} espécies`} da mochila no galpão.`,3500)}

function abrirMochila(){
 if(!G||G.fim||!document.getElementById('mg').hidden)return;
 const cap=capMochila(),uso=usoMochila(),fr=frutosNaMochila(),its=Object.entries(G.bolsa).filter(([k,n])=>n>0);
 SHEETFN.usar=ds=>{const k=ds.k,B=BOLSA[k];if(!(G.bolsa[k]>0))return;
  if(B.en){G.bolsa[k]--;G.energia=Math.min(enMax(),G.energia+B.en);sfx('comer');juiceTexto(`+${B.en} energia`,'#6CC24A');toast(`${B.n}: +${B.en} de energia.`);hud();return abrirMochila()}
  if(k==='isca'){const s=Object.values(G.slots).flat().find(s=>s.formiga);if(!s)return toast('Nenhum lote com formigas agora.');s.formiga=false;G.bolsa.isca--;ganhaXP(3);toast('Isca aplicada: o formigueiro foi controlado.');return abrirMochila()}};
 SHEETFN.vendermel=()=>{if(!(G.bolsa.mel>0))return;G.bolsa.mel--;G.din+=BOLSA.mel.venda;G.stats.receita+=BOLSA.mel.venda;sfx('venda');toast(`Vendeu um pote de mel: +${brl(BOLSA.mel.venda)}`);abrirMochila()};
 SHEETFN.venderB=ds=>{const k=ds.k,B=BOLSA[k];if(!(G.bolsa[k]>0)||!B.venda)return;const v=B.venda*(B.roca?precoMult():1);G.bolsa[k]--;G.din+=v;G.stats.receita+=v;sfx('venda');juiceTexto('+'+brl(v),'#F2C230');abrirMochila()};
 SHEETFN.jogar=ds=>{const k=ds.k;if(G.bolsa[k]>0){G.bolsa[k]--;abrirMochila()}};
 SHEETFN.comprarB=ds=>{const k=ds.k,B=BOLSA[k];if(G.din<B.c)return;if(!guardarItem(k))return toast('Mochila cheia.');gastar(B.c);sfx('compra');abrirMochila()};
 const cel=[];
 for(const l of fr)cel.push(`<div class="slotm cheio">${ico('fruto',l.sp)}<b>${SP[l.sp].nome}</b><span class="sm">frutos · ${fmt(l.qtd)} sementes</span></div>`);
 for(const [k,n] of its){const B=BOLSA[k];for(let i=0;i<Math.ceil(n/B.pilha);i++){const q=Math.min(B.pilha,n-i*B.pilha);cel.push(`<div class="slotm cheio"><b>${B.n} ×${q}</b><span class="sm">${B.t}</span><div class="row">${B.en||k==='isca'?`<button data-fn="usar" data-k="${k}">${k==='isca'?'Usar':'Comer'}</button>`:''}${B.venda?`<button data-fn="venderB" data-k="${k}">Vender · ${brl(B.venda*(B.roca?precoMult():1))}</button>`:''}</div></div>`)}}
 while(cel.length<cap)cel.push('<div class="slotm"><span class="dim sm">vazio</span></div>');
 const prox=[[Math.ceil(G.nivel/3)*3+1,'nível']].filter(([n])=>n<=NVMAX);
 sheet(`Mochila · ${uso}/${cap}`,`<p class="sm dim">Frutos coletados ficam na mochila até você abrir o galpão. Cada espécie ocupa um espaço. ${tem('caixatermica')?'A caixa térmica protege as sementes que não podem secar.':'Sementes que não podem secar perdem força se passarem a noite na mochila.'}</p>
 ${htmlCinto()}
 <h3>Bolsa (${uso}/${cap} espaços)</h3><div class="mochila">${cel.join('')}</div>
 <p class="sm">Mais espaço: +1 a cada 3 níveis${prox.length?` (próximo no nível ${prox[0][0]})`:''}, e no catálogo: Bornal (+1), Cesto de taquara (+2), Mochila de campo (+3), Caixa térmica (+2). A Caminhonete dá +4.</p>
 <h3>Mercadinho (entrega no viveiro)</h3><div class="grid">${Object.entries(BOLSA).filter(([k,B])=>B.c).map(([k,B])=>`<div class="card"><b>${B.n}</b><span class="sm">${B.t}</span><button data-fn="comprarB" data-k="${k}" ${G.din<B.c?'disabled':''}>Comprar · ${brl(B.c)}</button></div>`).join('')}</div>
 <p class="sm dim">No galpão: ${fmt(G.estoque.saco||0)} sacos de 5 L e ${fmt(G.estoque.vaso||0)} vasos de 50 L.</p>`);
 paintIcons(document.getElementById('sheet'));
}
