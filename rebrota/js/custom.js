"use strict";
/* ---------- customização (versão 1.8, prompt 7) ----------
   Casa por dentro: pisos e paredes (aba Reformas), 20 móveis novos (cortinas, luminárias, tapetes, quadros, vasos, baú,
   cadeira de balanço...), cor de cada móvel (aba Estilo). Casa por fora: cor das paredes e 8 espaços de decoração em volta
   da casa, mais 10 no quintal do terreno novo; decorações novas (cercas, caminhos, bancos, pergolado, vasos, luminárias).
   Personagem em camadas: rosto, barba, sapatos, acessórios, cabelos, camisas, roupas de baixo e chapéus novos. */

/* ===== 1. pisos e paredes (aba Reformas do computador) ===== */
Object.assign(REF,{
 parede:{n:'Paredes da casa (por fora)',op:[['cal','Caiada',0],['azul','Azul colonial',250,2],['amarelo','Amarelo ocre',250,2],['rosa','Rosa antigo',250,3],['verde','Verde folha',250,3],['terra','Terracota',300,4]]},
 piso:{n:'Piso da casa (por dentro)',op:[['tabua','Tábua corrida',0],['cimento','Cimento queimado',250,2],['taco','Taco de madeira',300,3],['ladrilho','Ladrilho hidráulico',450,4],['pedra','Pedra',500,5],['bambu','Piso de bambu',400,5]]},
 paredeint:{n:'Paredes por dentro',op:[['cal','Cal branca',0],['azul','Azul claro',200,2],['amarelo','Amarelo manga',200,2],['verde','Verde água',200,3],['tijolo','Tijolo à vista',350,4],['taipa','Taipa com barro',300,4],['lambri','Lambri de madeira',380,5]]}
});
PAL.parede={cal:['#F6F0E0','#EDE4CC'],azul:['#7AB0E0','#6AA0D0'],amarelo:['#F0C860','#E0B850'],rosa:['#E8A8A0','#D89890'],verde:['#8AC08A','#7AB07A'],terra:['#D08858','#C07848']};
PAL.piso={tabua:['#C8884A'],cimento:['#9A9A92'],taco:['#B07A3A'],ladrilho:['#E8E0D0'],pedra:['#A8A098'],bambu:['#D8C070']};
PAL.paredeint={cal:['#F0DCA8'],azul:['#BCD8EC'],amarelo:['#F4DC90'],verde:['#BCE0CC'],tijolo:['#C86A48'],taipa:['#D8B080'],lambri:['#B8824A']};
{const g0=garantirExtra;garantirExtra=function(){g0();G.pinta=Object.assign({parede:'cal',piso:'tabua',paredeint:'cal'},G.pinta||{});G.movCor=G.movCor||{};if(!G.spot)G.spot={}}}
// paredes por fora: troca o branco caiado pela cor escolhida enquanto a casa é desenhada
{const db0=drawBuilding;drawBuilding=function(c,o){const k=G&&G.pinta&&G.pinta.parede;if(o.k!=='casa'||!k||k==='cal'||(typeof temArq==='function'&&temArq('taipa')))return db0(c,o);const [a,b]=PAL.parede[k]||PAL.parede.cal;const R0=R;R=function(cc,col,x,y,w,h){if(col==='#F6F0E0')col=a;else if(col==='#EDE4CC')col=b;return R0(cc,col,x,y,w,h)};try{return db0(c,o)}finally{R=R0}}}
// piso e paredes por dentro
function drawPiso(c,k,x,y){const X=x*TS,Y=y*TS,h=H(x,y);
 if(k==='cimento'){R(c,'#9A9A92',X,Y,TS,TS);R(c,'#8A8A82',X+(h%9),Y+(h>>3)%12,3,1);R(c,'#A8A8A0',X+(h>>5)%13,Y+(h>>2)%14,2,1);if(x%3===0)R(c,'#8A8A82',X,Y,1,TS);if(y%3===0)R(c,'#8A8A82',X,Y,TS,1);return}
 if(k==='taco'){R(c,'#B07A3A',X,Y,TS,TS);for(let j=0;j<TS;j+=4){const d=((x+j/4)%2);for(let i=0;i<TS;i+=8)R(c,d?'#9A6A2A':'#C08A48',X+i+(d?4:0)-4,Y+j,7,3);R(c,'#7A4A1A',X,Y+j+3,TS,1)}return}
 if(k==='ladrilho'){const par=(x+y)%2;R(c,par?'#E8E0D0':'#D8D0C0',X,Y,TS,TS);R(c,'#B8B0A0',X,Y,TS,1);R(c,'#B8B0A0',X,Y,1,TS);const co=par?'#C85A4A':'#3A78A8';R(c,co,X+6,Y+2,4,4);R(c,co,X+2,Y+6,4,4);R(c,co,X+10,Y+6,4,4);R(c,co,X+6,Y+10,4,4);R(c,'#F0E8D8',X+7,Y+7,2,2);return}
 if(k==='pedra'){R(c,'#A8A098',X,Y,TS,TS);R(c,'#8A827A',X,Y,TS,1);R(c,'#8A827A',X,Y,1,TS);R(c,'#B8B0A8',X+2+(h%5),Y+2+(h>>3)%5,5,4);R(c,'#98908A',X+9,Y+8+(h>>5)%4,5,4);R(c,'#8A827A',X+(h>>7)%12,Y+13,3,1);return}
 if(k==='bambu'){R(c,'#D8C070',X,Y,TS,TS);for(let i=0;i<TS;i+=3)R(c,'#C0A858',X+i,Y,1,TS);R(c,'#A89048',X,Y+((x*5+y*3)%6)*2,TS,1);return}
 drawTile0(c,'F',x,y)}
function drawTile0(c,ch,x,y){return DT_BASE(c,ch,x,y)}
let DT_BASE=null;
{const dt0=drawTile;DT_BASE=dt0;drawTile=function(c,ch,x,y){if(scene&&scene.nome==='casa'&&G&&G.pinta){if(ch==='F'&&G.pinta.piso&&G.pinta.piso!=='tabua')return drawPiso(c,G.pinta.piso,x,y);
  if(ch==='H'&&G.pinta.paredeint&&G.pinta.paredeint!=='cal'){dt0(c,ch,x,y);return pintaParede(c,G.pinta.paredeint,x,y)}}return dt0(c,ch,x,y)}}
function pintaParede(c,k,x,y){const X=x*TS,Y=y*TS,col=(PAL.paredeint[k]||PAL.paredeint.cal)[0],y0=y===0?4:0,hh=y===0?12:8;R(c,col,X,Y+y0,TS,hh);
 if(k==='tijolo'){for(let j=0;j<hh;j+=3){R(c,'#A85838',X,Y+y0+j+2,TS,1);for(let i=((j/3)%2)*4;i<TS;i+=8)R(c,'#A85838',X+i,Y+y0+j,1,2)}}
 else if(k==='taipa'){for(let i=0;i<5;i++)R(c,'#C09860',X+(i*5+x*3)%14,Y+y0+(i*3+y*2)%(hh-1),2,1)}
 else if(k==='lambri'){for(let i=0;i<TS;i+=4)R(c,'#9A6A3A',X+i,Y+y0,1,hh);R(c,'#D8A060',X+1,Y+y0,1,hh)}
 else{for(let i=2;i<TS;i+=6)R(c,tom(col,.95),X+i,Y+y0,2,hh)}}

/* ===== 2. móveis novos ===== */
const MOVEIS_NOVOS=[
 ['cortina','Cortina de chita',120,1,'Tecido de chita florida na janela: alegria barata e tradicional do interior.',{w:2,h:1,parede:1,x:7,y:0}],
 ['lustre','Lustre de bambu',260,2,'Luminária pendente trançada em bambu.',{w:1,h:1,parede:1,x:5,y:0}],
 ['luminaria','Luminária de pé',180,1,'Luz quente de leitura ao lado da poltrona.',{w:1,h:1,x:9,y:7}],
 ['abajur','Abajur de cerâmica',90,1,'Abajur pequeno de barro pintado.',{w:1,h:1,x:3,y:7}],
 ['tapete2','Tapete redondo',110,1,'Tapete redondo de retalhos.',{w:2,h:2,chao:1,solid:false,x:2,y:5}],
 ['tapete3','Esteira de taboa',140,2,'Esteira trançada com taboa, planta de brejo.',{w:3,h:2,chao:1,solid:false,x:7,y:3}],
 ['quadro2','Quadro do Pantanal',180,2,'Pintura com tuiuiús no pôr do sol do Pantanal.',{w:1,h:1,parede:1,x:3,y:0}],
 ['quadro3','Retrato da família',150,1,'Foto antiga da família na varanda.',{w:1,h:1,parede:1,x:6,y:0}],
 ['relogio','Relógio de parede',130,1,'Relógio de pêndulo com madeira de demolição.',{w:1,h:1,parede:1,x:9,y:0}],
 ['vasochao','Costela-de-adão no vaso',160,2,'Planta de interior nativa da Mata Atlântica (Monstera deliciosa é mexicana; esta é a Thaumatophyllum, o imbé).',{w:1,h:1,x:3,y:4}],
 ['jarra','Jarra de barro',70,1,'Moringa de barro para água fresca.',{w:1,h:1,x:6,y:7}],
 ['balanco','Cadeira de balanço',320,3,'Cadeira de balanço de madeira e palhinha.',{w:1,h:1,x:2,y:7}],
 ['banquinho','Banquinho de madeira',45,1,'Banquinho de três pernas.',{w:1,h:1,x:6,y:4}],
 ['bau','Baú de madeira',200,2,'Baú com ferragens para guardar lembranças.',{w:1,h:1,x:9,y:4}],
 ['mesacentro','Mesa de centro',220,2,'Mesa baixa de madeira maciça com uma cuia de frutas.',{w:2,h:1,x:5,y:7}],
 ['cabideiro','Cabideiro com chapéus',95,1,'Cabideiro de madeira na entrada com chapéus pendurados.',{w:1,h:1,x:8,y:7}],
 ['cristaleira','Cristaleira',650,4,'Armário envidraçado com louças da vovó. Fica na cozinha.',{w:1,h:2,x:16,y:6,com:'comodo_cozinha'}],
 ['temperos','Prateleira de temperos',80,2,'Vidros de tempero e ervas penduradas. Fica na cozinha.',{w:1,h:1,parede:1,x:14,y:0,com:'comodo_cozinha'}],
 ['mapabrasil','Mapa do Brasil',160,4,'Mapa com os seis biomas pintados. Fica no escritório.',{w:1,h:1,parede:1,x:20,y:0,com:'comodo_escritorio'}],
 ['globo','Globo terrestre',240,4,'Globo antigo sobre um pedestal. Fica no escritório.',{w:1,h:1,x:19,y:4,com:'comodo_escritorio'}]
];
for(const [id,n,c,nv,t,d] of MOVEIS_NOVOS){LOJA.movel.push([id,n,c,nv,t]);ITEM[id]={id,n,c,nv,t,cat:'movel'};MOV[id]={w:d.w,h:d.h};if(d.com)PRECISA_COMODO[id]=d.com;
 const o={k:'movel',m:id,item:id,x:d.x,y:d.y,w:d.w,h:d.h};if(d.chao){o.chao=1;o.solid=false}if(d.parede){o.parede=1;o.solid=false}SCN.casa.todos.push(o)}
{const q=SCN.casa.todos.find(o=>o.m==='quadro');if(q)q.parede=1}
// desenho dos móveis novos
{const dm0=drawMovelRaw;drawMovelRaw=function(c,m,X,Y){
 switch(m){
  case 'cortina':R(c,'#5A3414',X-1,Y+3,34,2);for(let i=0;i<2;i++){const x0=X+1+i*17;R(c,'#F4EFE0',x0,Y+5,14,20);for(let j=0;j<5;j++)for(let k=0;k<3;k++)R(c,['#E8402A','#F2C230','#3E8A44'][(j+k)%3],x0+1+k*5,Y+6+j*4,3,2);R(c,'#D8402A',x0+2,Y+14,10,2)}return;
  case 'lustre':R(c,'#2A2A2A',X+7,Y+2,2,6);R(c,'#C8A050',X+1,Y+8,14,7);for(let i=0;i<14;i+=2)R(c,'#A88030',X+1+i,Y+8,1,7);R(c,'#F8E890',X+4,Y+15,8,2);return;
  case 'luminaria':R(c,'#2A2A2A',X+5,Y+12,6,2);R(c,'#2A2A2A',X+7,Y-6,2,18);R(c,'#F0D8A0',X+2,Y-14,12,9);R(c,'#E8C080',X+2,Y-14,12,1);R(c,'#F8F0D0',X+3,Y-5,10,1);return;
  case 'abajur':R(c,'#5A3414',X+3,Y+10,10,6);R(c,'#B8643A',X+6,Y+4,4,6);R(c,'#F4EFE0',X+2,Y-2,12,7);R(c,'#E8D0A0',X+2,Y+4,12,1);R(c,'#F2C230',X+6,Y+1,2,1);return;
  case 'tapete2':{for(let j=0;j<32;j++){const dy=j-16,w=Math.round(Math.sqrt(Math.max(0,256-dy*dy)));R(c,j%4<2?'#C85A4A':'#F2C230',X+16-w,Y+j,w*2,1)}for(let j=6;j<26;j+=6)R(c,'#3E8A44',X+10,Y+j,12,1);return}
  case 'tapete3':R(c,'#C8B070',X+2,Y+2,44,28);for(let j=4;j<30;j+=3)R(c,'#B09858',X+2,Y+j,44,1);for(let i=6;i<46;i+=6)R(c,'#D8C088',X+i,Y+2,1,28);R(c,'#8A7A48',X+2,Y+2,44,1);R(c,'#8A7A48',X+2,Y+29,44,1);return;
  case 'quadro2':R(c,'#5A3414',X+1,Y+5,14,11);R(c,'#F09A4A',X+2,Y+6,12,5);R(c,'#E8642A',X+4,Y+7,4,3);R(c,'#5AA8E0',X+2,Y+11,12,4);R(c,'#F4EFE0',X+6,Y+9,2,4);R(c,'#2A2A2A',X+6,Y+9,2,1);R(c,'#3E8A44',X+2,Y+14,12,1);return;
  case 'quadro3':R(c,'#8A6A3A',X+2,Y+4,12,12);R(c,'#E8D8B0',X+3,Y+5,10,10);R(c,'#8A5A2A',X+5,Y+7,2,2);R(c,'#5A3414',X+9,Y+7,2,2);R(c,'#3A78C8',X+5,Y+9,2,4);R(c,'#D8402A',X+9,Y+9,2,4);R(c,'#5A3414',X+7,Y+12,2,2);return;
  case 'relogio':R(c,'#5A3414',X+3,Y+2,10,14);R(c,'#F4EFE0',X+4,Y+3,8,7);R(c,'#2A2A2A',X+7,Y+5,1,2);R(c,'#2A2A2A',X+8,Y+6,2,1);R(c,'#C8A050',X+7,Y+11,2,4);R(c,'#F2C230',X+6,Y+14,4,2);return;
  case 'vasochao':R(c,'#B8643A',X+4,Y+8,8,8);R(c,'#8A4A2A',X+3,Y+7,10,2);R(c,'#2E7A2A',X+1,Y-6,7,7);R(c,'#2E7A2A',X+8,Y-3,7,7);R(c,'#3E8A3A',X+2,Y-5,2,2);R(c,'#3E8A3A',X+10,Y-1,2,2);R(c,'#8A5A2A',X+7,Y+1,2,7);R(c,'#1E5A1E',X+4,Y-3,1,3);R(c,'#1E5A1E',X+11,Y+1,1,3);return;
  case 'jarra':R(c,'#B8643A',X+5,Y+2,6,3);R(c,'#C8784A',X+3,Y+5,10,9);R(c,'#8A4A2A',X+3,Y+13,10,2);R(c,'#E8A070',X+5,Y+6,2,5);R(c,'#8A4A2A',X+12,Y+7,2,4);return;
  case 'balanco':R(c,'#7A4A22',X+1,Y+12,14,2);R(c,'#8A5A2A',X+3,Y+2,2,10);R(c,'#8A5A2A',X+11,Y+6,2,6);R(c,'#C8A060',X+3,Y+2,10,2);R(c,'#C8A060',X+3,Y+5,10,2);R(c,'#A86A34',X+3,Y+8,10,3);R(c,'#5A3414',X+1,Y+11,14,1);return;
  case 'banquinho':R(c,'#A86A34',X+3,Y+6,10,3);R(c,'#7A4A22',X+4,Y+9,2,6);R(c,'#7A4A22',X+10,Y+9,2,6);R(c,'#7A4A22',X+7,Y+9,2,6);return;
  case 'bau':R(c,'#7A4A22',X+1,Y+3,14,12);R(c,'#8A5A2A',X+2,Y+4,12,4);R(c,'#2A2A2A',X+1,Y+8,14,1);R(c,'#C8A050',X+7,Y+8,2,3);R(c,'#2A2A2A',X+1,Y+3,2,12);R(c,'#2A2A2A',X+13,Y+3,2,12);return;
  case 'mesacentro':R(c,'#8A5A2A',X+2,Y+6,28,5);R(c,'#A86A34',X+2,Y+6,28,1);R(c,'#5A3414',X+3,Y+11,2,5);R(c,'#5A3414',X+27,Y+11,2,5);R(c,'#B8643A',X+12,Y+3,8,3);R(c,'#F2C230',X+13,Y+1,2,2);R(c,'#E8402A',X+16,Y+1,2,2);return;
  case 'cabideiro':R(c,'#7A4A22',X+7,Y-4,2,20);R(c,'#7A4A22',X+4,Y+14,8,2);R(c,'#7A4A22',X+3,Y-2,10,1);R(c,'#E8B030',X+1,Y-6,6,3);R(c,'#D8402A',X+9,Y-7,6,3);R(c,'#3A78C8',X+2,Y+2,4,5);return;
  case 'cristaleira':R(c,'#5A3414',X,Y-6,16,38);R(c,'#8A5228',X+1,Y-5,14,36);R(c,'#C8E4F0',X+2,Y-4,12,16);R(c,'#5A3414',X+2,Y+4,12,1);for(let i=0;i<3;i++){R(c,'#F4EFE0',X+3+i*4,Y-2,3,3);R(c,'#3A78C8',X+3+i*4,Y+6,3,4)}R(c,'#7A4A22',X+2,Y+14,12,16);R(c,'#F2C230',X+7,Y+20,2,2);return;
  case 'temperos':R(c,'#8A5A2A',X+1,Y+8,14,2);for(let i=0;i<4;i++)R(c,['#E8642A','#F2C230','#3E8A44','#8A4A2A'][i],X+2+i*3,Y+3,2,5);R(c,'#3E8A44',X+3,Y+11,2,5);R(c,'#3E8A44',X+11,Y+11,2,4);R(c,'#8A5A2A',X+2,Y+10,12,1);return;
  case 'mapabrasil':R(c,'#5A3414',X+1,Y+4,14,12);R(c,'#F4EFE0',X+2,Y+5,12,10);R(c,'#3E8A44',X+4,Y+6,7,3);R(c,'#F2C230',X+5,Y+9,5,3);R(c,'#C8A050',X+9,Y+9,3,2);R(c,'#8AC8A0',X+5,Y+12,4,2);R(c,'#A8D080',X+9,Y+12,2,1);return;
  case 'globo':R(c,'#5A3414',X+5,Y+11,6,4);R(c,'#8A5A2A',X+7,Y+6,2,6);R(c,'#5AA8E0',X+3,Y-3,10,10);R(c,'#3E8A44',X+5,Y-1,3,4);R(c,'#3E8A44',X+9,Y,2,3);R(c,'#3E8A44',X+6,Y+4,2,2);R(c,'#8A5A2A',X+2,Y-4,2,13);return;
 }
 dm0(c,m,X,Y)}}
// móveis de parede: ficam na parede do fundo (linha 0), podem ser pegos e movidos no modo arrumar
{const cm0=cabeMovel;cabeMovel=function(o,x,y){if(!o.parede)return cm0(o,x,y);const sc=SCN.casa,W=sc.W;if(y!==0)return false;const com=PRECISA_COMODO[o.item||o.m];
 for(let xx=x;xx<x+o.w;xx++){if(xx<1||xx>=W-1)return false;if(sc.t[xx]!=='H'||sc.t[W+xx]!=='H')return false;if(com==='comodo_cozinha'&&(xx<12||xx>16))return false;if(com==='comodo_escritorio'&&(xx<18||xx>22))return false;if(!com&&xx>=11&&xx<=17)return false;if(!com&&xx>22&&xx<W-1&&false)return false;
  if(sc.objs.some(p=>p!==o&&p.k==='movel'&&p.parede&&p.y===0&&xx>=p.x&&xx<p.x+p.w))return false}return true}}
{const pc0=posColocar;posColocar=function(o){if(!o.parede)return pc0(o);const [fx]=tileFrente();return [fx-Math.floor((o.w-1)/2),0]}}
{const me0=movelEm;movelEm=function(x,y){const m=me0(x,y);if(m)return m;if(y===1||y===0)return SCN.casa.objs.find(o=>o.k==='movel'&&o.parede&&x>=o.x&&x<o.x+o.w)||null;return null}}
{const r0=rotulo;rotulo=function(o){if(o&&o.k==='movel'&&MOVEIS_NOVOS.some(m=>m[0]===o.m)&&!(G&&G.arrumando))return ITEM[o.m].n;return r0(o)}}
// cor dos móveis: tinta por cima do desenho (guardada em G.movCor[m])
const CORES_MOVEL=[['natural','Natural',null],['branco','Branco','#F4F0E8'],['azul','Azul','#4A8AD8'],['verde','Verde','#4E9A50'],['vermelho','Vermelho','#D8402A'],['amarelo','Amarelo','#F2C230'],['rosa','Rosa','#E88AB0'],['roxo','Roxo','#8A4AB0'],['preto','Preto','#3A3A3A']];
const SEM_COR=['fogao','aquario','mesa','espelho','escrivaninha','prancheta','samambaia','vasochao','jarra','lustre','globo','mapabrasil','quadro','quadro2','quadro3','relogio'];
const PRECO_TINTA=10;
function tinge(im,cor){const c2=im.getContext('2d');c2.globalCompositeOperation='source-atop';c2.fillStyle=hexA(cor,.5);c2.fillRect(0,0,im.width,im.height);c2.globalCompositeOperation='source-over';return im}
{const dm0=drawMovel;drawMovel=function(c,o,t){const ci=G&&G.movCor&&G.movCor[o.m];const cor=ci&&CORES_MOVEL[ci]&&CORES_MOVEL[ci][2];if(!cor||SEM_COR.includes(o.m))return dm0(c,o,t);
 const X=o.x*TS,Y=o.y*TS,m=o.m==='cama'&&tem('camacasal')?'cama2':o.m,k='C|'+m+'|cor'+ci;let im=OUT.get(k);
 if(!im){if(o.chao){im=document.createElement('canvas');im.width=o.w*TS+8;im.height=o.h*TS+8;const cc=im.getContext('2d');cc.imageSmoothingEnabled=false;cc.translate(4,4);drawMovelRaw(cc,m,0,0)}
  else im=outlined(o.w*TS+16,o.h*TS+32,cc=>{cc.translate(-(X-8),-(Y-24));drawMovelRaw(cc,m,X,Y)},'#2A1A0C');tinge(im,cor);OUT.set(k,im)}
 if(o.chao)c.drawImage(im,X-4,Y-4);else c.drawImage(im,X-8,Y-24)}}
function moveisDaCasa(){return SCN.casa.todos.filter(o=>(!o.item||G.tem[o.item])&&!SEM_COR.includes(o.m)).map(o=>o.m).filter((m,i,a)=>a.indexOf(m)===i)}
SHEETFN.cormov=ds=>{const m=ds.m,i=+ds.i;if((G.movCor[m]||0)===i)return;if(i&&G.din<PRECO_TINTA)return toast('Falta dinheiro para a lata de tinta.');if(i)gastar(PRECO_TINTA);G.movCor[m]=i;OUT.clear();sfx('pop');abrirLoja('estilo')};
LOJA.estilo=[];
{const al0=abrirLoja;abrirLoja=function(tab){al0(tab);const sh=document.getElementById('sheet');if(sh.hidden)return;const row=sh.querySelector('.bb .row');
 if(row&&!row.querySelector('[data-t=estilo]'))row.insertAdjacentHTML('beforeend',`<button data-fn="ltab" data-t="estilo" class="${lTab==='estilo'?'y':''}">Estilo</button>`);
 if(lTab!=='estilo')return;if(typeof aprendeu==='function')aprendeu('estilo');const bb=sh.querySelector('.bb');const grid=bb.querySelector('.grid');if(grid)grid.remove();
 bb.insertAdjacentHTML('beforeend',`<p class="sm dim">Pinte cada móvel da casa com a cor que quiser: cada lata de tinta custa ${brl(PRECO_TINTA)} (voltar ao natural é de graça). Pisos, paredes por dentro e por fora ficam na aba <b>Reformas</b>; móveis novos, na aba <b>Móveis</b>; decorações de fora, na aba <b>Decoração</b> (há espaços em volta da casa e no quintal do terreno).</p>
 <div class="grid">${moveisDaCasa().map(m=>`<div class="card"><canvas class="itc" width="48" height="48" data-it="${m==='cama'?'camacasal':m}" data-mov="${m}"></canvas><h3>${ITEM[m]?ITEM[m].n:m}</h3><div class="row">${CORES_MOVEL.map(([k,n,cor],i)=>`<button data-fn="cormov" data-m="${m}" data-i="${i}" class="${(G.movCor[m]||0)===i?'y':''}" title="${n}" style="padding:3px 6px">${cor?`<i class="sw" style="background:${cor}"></i>`:''}${n}</button>`).join('')}</div></div>`).join('')}</div>`);
 bb.querySelectorAll('canvas[data-mov]').forEach(cn=>{const m=cn.dataset.mov,c=cn.getContext('2d');c.imageSmoothingEnabled=false;R(c,'#E8D0A0',0,0,48,48);const mm=m==='cama'&&tem('camacasal')?'cama2':m,d=MOV[mm]||{w:1,h:1},sc=Math.min(1,40/(d.w*16),34/(d.h*16));c.save();c.scale(sc,sc);drawMovelRaw(c,mm,Math.round((48/sc-d.w*16)/2),Math.round((48/sc-d.h*16)/2)+6);c.restore();const ci=G.movCor[m];if(ci&&CORES_MOVEL[ci][2])tinge(cn,CORES_MOVEL[ci][2])})}}
// reformas: limpar o cache ao trocar piso/parede
{const al0=abrirLoja;abrirLoja=function(tab){al0(tab);if(lTab!=='ref'||!SHEETFN.ref||SHEETFN.ref._c)return;const r0=SHEETFN.ref;SHEETFN.ref=ds=>{r0(ds);OUT.clear();if(scene)buildBg()};SHEETFN.ref._c=1}}

/* ===== 3. decoração por fora: espaços em volta da casa e no quintal; decorações novas ===== */
const SPOTS_CASA=[[1,2],[1,3],[1,4],[7,2],[7,3],[8,2],[8,3],[9,4]];
const SPOTS_QUINTAL=[[2,19],[4,19],[6,19],[8,19],[10,19],[2,21],[5,21],[8,21],[2,10],[10,10]];
{const sc=SCN.viveiro;SPOTS_CASA.forEach(([x,y],k)=>{const i=16+k;if(!sc.objs.some(o=>o.k==='spot'&&o.i===i))sc.objs.push({k:'spot',i,x,y,w:1,h:1,act:1,solid:false,casa:1})})}
function spotsTerreno(){const sc=SCN.terreno;if(!sc)return;SPOTS_QUINTAL.forEach(([x,y],k)=>{const i=24+k;if(!sc.objs.some(o=>o.k==='spot'&&o.i===i))sc.objs.push({k:'spot',i,x,y,w:1,h:1,act:1,solid:false,quintal:1})})}
spotsTerreno();
const DECO_CHAO=['caminhopedra','caminhotijolo'];
{const ad0=aplicarDeco;aplicarDeco=function(){ad0();const sc=SCN.viveiro;for(const o of sc.objs)if(o.k==='spot'&&G&&DECO_CHAO.includes(G.spot[o.i]))sc.solid[o.y*sc.W+o.x]=0;
 const t=SCN.terreno;if(t){for(const o of t.objs)if(o.k==='spot')t.solid[o.y*t.W+o.x]=G&&G.spot[o.i]&&!DECO_CHAO.includes(G.spot[o.i])?1:0}}}
{const t=SCN.terreno;if(t&&t.recalc){const r0=t.recalc;t.recalc=()=>{r0();if(G)for(const o of t.objs)if(o.k==='spot')t.solid[o.y*t.W+o.x]=G.spot[o.i]&&!DECO_CHAO.includes(G.spot[o.i])?1:0}}}
const DECOS_NOVAS=[
 ['cercabambu','Cerca de bambu',140,1,'Trecho de cerca feita de varas de bambu amarradas.'],
 ['cercaviva','Cerca viva',180,2,'Arbustos nativos podados em fileira: cerca que floresce e dá abrigo a passarinhos.'],
 ['caminhopedra','Caminho de pedras',120,1,'Pedras chatas assentadas na grama. Dá para andar por cima.'],
 ['caminhotijolo','Caminho de tijolos',150,2,'Tijolos de demolição formando um caminho. Dá para andar por cima.'],
 ['bancotronco','Banco de tronco',70,1,'Tronco caído que virou banco. Madeira de árvore que já tinha morrido.'],
 ['bancopedra','Banco de pedra',160,2,'Banco de pedra lavrada para esfriar a tarde.'],
 ['pergbambu','Pergolado de bambu',900,4,'Pergolado de bambu coberto de maracujá e cipó-de-são-joão.'],
 ['vasogrande','Vaso grande de barro',90,1,'Vaso grande com uma palmeira jovem.'],
 ['jardineira','Jardineira de flores',130,1,'Caixa de madeira com flores nativas.'],
 ['luzsolar','Luminária solar',220,3,'Poste baixo com placa solar: acende sozinho ao anoitecer.'],
 ['piquenique','Mesa de piquenique',340,3,'Mesa com bancos para o lanche ao ar livre.'],
 ['pneuflor','Pneu com flores',40,1,'Pneu velho pintado e cheio de flores: reaproveitar é melhor que jogar fora.'],
 ['bandeirinhas','Varal de bandeirinhas',60,1,'Bandeirinhas coloridas de festa junina.'],
 ['catavento','Cata-vento',150,2,'Cata-vento de lata que gira com o vento.'],
 ['totem','Totem entalhado',480,4,'Tronco entalhado com bichos da mata.'],
 ['fontepedra','Fonte de pedra',700,4,'Fonte pequena com água corrente: os passarinhos vêm beber.']
];
for(const [id,n,c,nv,t] of DECOS_NOVAS){LOJA.deco.push([id,n,c,nv,t]);ITEM[id]={id,n,c,nv,t,cat:'deco'}}
{const dv0=drawDecoViv;drawDecoViv=function(c,id,X,Y){const cx=X+8,gy=Y+15;
 switch(id){
  case 'cercabambu':for(let i=0;i<5;i++){R(c,'#C8B060',X+i*3,gy-12,2,12);R(c,'#A89040',X+i*3,gy-8,2,1);R(c,'#A89040',X+i*3,gy-3,2,1)}R(c,'#8A7A3A',X-1,gy-10,18,1);R(c,'#8A7A3A',X-1,gy-5,18,1);return;
  case 'cercaviva':R(c,'#2E7A2A',X-1,gy-9,18,9);R(c,'#3E9A3A',X,gy-11,16,3);for(let i=0;i<5;i++)R(c,i%2?'#F06A8A':'#F4EFE0',X+1+i*3,gy-8+(i%3),1,1);R(c,'#1E5A1E',X-1,gy-1,18,1);return;
  case 'caminhopedra':R(c,'#B0A898',X+1,gy-3,6,4);R(c,'#A8A090',X+8,gy-5,7,5);R(c,'#B8B0A0',X+2,gy-8,5,4);R(c,'#A09888',X+9,gy-9,5,3);R(c,'#C0B8A8',X+1,gy-3,6,1);return;
  case 'caminhotijolo':for(let j=0;j<4;j++)for(let i=(j%2)*2;i<16;i+=5)R(c,j%2?'#B85A3A':'#C86A4A',X+i,gy-9+j*3,4,2);return;
  case 'bancotronco':R(c,'rgba(0,0,0,.2)',X-1,gy-1,18,2);R(c,'#7A4A22',X-1,gy-7,18,6);R(c,'#9A6A3A',X-1,gy-7,18,2);R(c,'#5A3414',X+1,gy-6,1,4);R(c,'#5A3414',X+14,gy-6,1,4);R(c,'#A87A4A',X+6,gy-6,3,1);return;
  case 'bancopedra':R(c,'rgba(0,0,0,.2)',X-1,gy-1,18,2);R(c,'#8A8A82',X+1,gy-5,3,5);R(c,'#8A8A82',X+12,gy-5,3,5);R(c,'#A8A8A0',X-1,gy-8,18,4);R(c,'#C0C0B8',X-1,gy-8,18,1);return;
  case 'pergbambu':R(c,'#C8B060',X-2,gy-26,2,26);R(c,'#C8B060',X+16,gy-26,2,26);R(c,'#A89040',X-4,gy-28,24,2);for(let i=0;i<5;i++)R(c,'#C8B060',X-3+i*5,gy-30,2,3);blob(c,X+2,gy-30,7,4,'#3E8A3A');blob(c,X+12,gy-29,6,4,'#4E9A44');R(c,'#F2C230',X+6,gy-27,2,2);R(c,'#E8642A',X+13,gy-26,2,2);return;
  case 'vasogrande':R(c,'rgba(0,0,0,.2)',cx-6,gy-1,12,2);R(c,'#B8643A',cx-5,gy-10,10,10);R(c,'#8A4A2A',cx-6,gy-11,12,2);R(c,'#D8844A',cx-3,gy-8,1,6);for(let i=0;i<5;i++){const a=(i-2)*.6;R(c,'#3E8A3A',Math.round(cx+Math.sin(a)*6)-1,gy-16-Math.round(Math.cos(a)*5),2,6)}R(c,'#2E7A2A',cx-1,gy-20,2,10);return;
  case 'jardineira':R(c,'#7A4A22',X-1,gy-6,18,6);R(c,'#8A5A2A',X-1,gy-6,18,1);R(c,'#3E8A3A',X,gy-9,16,3);for(let i=0;i<5;i++)R(c,['#E8402A','#F2C230','#F06A8A','#F4EFE0','#8A4AB0'][i],X+1+i*3,gy-11,2,2);return;
  case 'luzsolar':R(c,'#2A2A2A',cx-1,gy-14,2,14);R(c,'#2A3A5A',cx-4,gy-18,8,3);R(c,'#5A8AD0',cx-3,gy-18,6,1);R(c,'#F8E890',cx-2,gy-15,4,2);R(c,'#2A2A2A',cx-3,gy-1,6,1);return;
  case 'piquenique':R(c,'rgba(0,0,0,.2)',X-3,gy-1,22,2);R(c,'#8A5A2A',X-3,gy-5,22,2);R(c,'#8A5A2A',X-3,gy-11,22,3);R(c,'#A86A34',X-3,gy-11,22,1);R(c,'#5A3414',X,gy-8,2,8);R(c,'#5A3414',X+14,gy-8,2,8);R(c,'#E8402A',X+4,gy-13,4,2);R(c,'#F4EFE0',X+9,gy-13,3,2);return;
  case 'pneuflor':R(c,'#2A2A2A',cx-7,gy-6,14,6);R(c,'#3A78C8',cx-7,gy-6,14,2);R(c,'#5A3414',cx-4,gy-7,8,2);for(const [dx,dy,co] of [[-4,-11,'#E8402A'],[0,-12,'#F2C230'],[3,-10,'#F06A8A'],[-1,-9,'#F4EFE0']])R(c,co,cx+dx,gy+dy,2,2);R(c,'#3E8A3A',cx-5,gy-9,10,2);return;
  case 'bandeirinhas':R(c,'#5A3414',X-1,gy-18,1,18);R(c,'#5A3414',X+16,gy-18,1,18);R(c,'#2A1A0C',X,gy-17,16,1);for(let i=0;i<5;i++)R(c,['#E8402A','#F2C230','#3A78C8','#3E8A44','#F06A8A'][i],X+i*3+1,gy-16,2,3);return;
  case 'catavento':R(c,'#8A8A82',cx-1,gy-16,2,16);R(c,'#D8402A',cx-5,gy-19,4,3);R(c,'#F2C230',cx+1,gy-19,4,3);R(c,'#3A78C8',cx-5,gy-15,4,3);R(c,'#3E8A44',cx+1,gy-15,4,3);R(c,'#2A2A2A',cx-1,gy-17,2,2);return;
  case 'totem':R(c,'rgba(0,0,0,.2)',cx-5,gy-1,10,2);R(c,'#7A4A22',cx-4,gy-24,8,24);R(c,'#F2C230',cx-3,gy-22,6,4);R(c,'#2A2A2A',cx-2,gy-21,1,1);R(c,'#2A2A2A',cx+1,gy-21,1,1);R(c,'#3E8A44',cx-3,gy-16,6,4);R(c,'#E8402A',cx-3,gy-10,6,4);R(c,'#3A78C8',cx-3,gy-5,6,3);return;
  case 'fontepedra':R(c,'#8A8A82',cx-8,gy-5,16,5);R(c,'#5AA8E0',cx-7,gy-4,14,2);R(c,'#8A8A82',cx-2,gy-14,4,10);R(c,'#5AA8E0',cx-1,gy-16,2,3);R(c,'#8AD0F0',cx-3,gy-10,1,6);R(c,'#8AD0F0',cx+2,gy-10,1,6);R(c,'#A8A8A0',cx-8,gy-5,16,1);return;
 }
 return dv0(c,id,X,Y)}}
{const da0=typeof decoAnim==='function'?decoAnim:null;if(da0)decoAnim=function(c,id,X,Y,t){if(id==='luzsolar'&&G&&G.hora>=18*60){const g=Math.floor(t*2)%2?.3:.22;c.fillStyle=`rgba(255,230,140,${g})`;c.beginPath();c.arc(X+8,Y+2,12,0,Math.PI*2);c.fill()}
 if(id==='catavento'){const a=(t*(1.5+forcaVento()*3))%(Math.PI*2),cx=X+8,cy=Y-2;R(c,'#2A2A2A',cx-1,cy-1,2,2);for(let i=0;i<4;i++){const b=a+i*Math.PI/2;R(c,['#D8402A','#F2C230','#3A78C8','#3E8A44'][i],Math.round(cx+Math.cos(b)*3)-1,Math.round(cy+Math.sin(b)*3)-1,2,2)}}
 if(id==='fontepedra'&&Math.floor(t*6)%2)R(c,'#C8E8F8',X+7,Y-3-Math.floor(t*8)%4,2,1);return da0(c,id,X,Y,t)}}
// a placa do quintal sai da água quando o laguinho é cavado
{const al0=typeof aplicarLago==='function'?aplicarLago:null;if(al0)aplicarLago=function(){al0();const sc=SCN.terreno;if(!sc)return;const p=sc.objs.find(o=>o.k==='placaQ');if(p&&temArq('lago')){p.y=9}}}

/* ===== 4. personagem em camadas ===== */
LOOK.cabelo.op.push(['coque','Coque',0],['tranca','Trança',0],['black','Black power',0],['franja','Franja',0]);
LOOK.camisa.op.push(['listrada','Listrada',40,2],['floral','Floral',60,2],['regata','Regata',25,2],['social','Camisa social',90,3],['jaqueta','Jaqueta jeans',120,4]);
LOOK.baixo.op.push(['bermuda:#B8A070','Bermuda cáqui',30,2],['bermuda:#3A5A98','Bermuda jeans',35,2],['saia:#C84A6A','Saia',40,2],['calca:#2A2A2A','Calça preta',45,3]);
LOOK.chapeu.op.push(['bucket','Chapéu bucket',50,2],['couro','Chapéu de couro',120,3],['tiara','Tiara de flores',40,2],['viseira','Viseira',35,2]);
Object.assign(LOOK,{
 rosto:{n:'Rosto',op:[['normal','Sereno',0],['sorriso','Sorridente',0],['sardas','Com sardas',0],['sono','Olhar tranquilo',0]]},
 barba:{n:'Barba',op:[['nenhuma','Sem barba',0],['cavanhaque','Cavanhaque',0],['cheia','Barba cheia',0],['bigode','Bigode',0]]},
 sapato:{n:'Sapatos',op:[['#5A3418','Botina marrom',0],['#F4F0E8','Tênis branco',40,2],['#2A2A2A','Bota de borracha',60,2],['#C8884A','Sandália de couro',50,2],['#3A78C8','Chinelo azul',15,2]]},
 aces:{n:'Acessório',op:[['nenhum','Nenhum',0],['oculos','Óculos',80,2],['brinco','Brincos',60,2],['colar','Colar de sementes',70,2],['lenco','Lenço no pescoço',45,2],['relogio','Relógio',90,3]]}
});
{const lc0=lookCores;lookCores=function(L){const K=lc0(L);const g=k=>(LOOK[k].op[L&&L[k]!=null?L[k]:0]||LOOK[k].op[0])[0];K.rosto=g('rosto');K.barba=g('barba');K.sap=g('sapato');K.aces=g('aces');return K}}
let CUR_SK='#F4C890';
{const cr0=camisaR;camisaR=function(c,v,x,y,w,h){
 if(v==='listrada'){R(c,'#F4EFE0',x,y,w,h);for(let j=1;j<h;j+=3)R(c,'#3A78C8',x,y+j,w,1);return}
 if(v==='floral'){R(c,'#F2C230',x,y,w,h);for(let j=0;j<h;j+=3)for(let i=(j%2);i<w;i+=3)R(c,(i+j)%2?'#E8402A':'#3E8A44',x+i,y+j,1,1);return}
 if(v==='regata'){if(w<=2&&h===3)return R(c,CUR_SK,x,y,w,h);R(c,'#F4EFE0',x,y,w,h);R(c,CUR_SK,x,y,1,2);R(c,CUR_SK,x+w-1,y,1,2);return}
 if(v==='social'){R(c,'#E8F0F8',x,y,w,h);if(w>=7){R(c,'#8A9AB0',x+Math.floor(w/2),y,1,h);R(c,'#B0C0D0',x+Math.floor(w/2)-2,y,2,2);R(c,'#B0C0D0',x+Math.floor(w/2)+1,y,2,2)}return}
 if(v==='jaqueta'){R(c,'#3A5A98',x,y,w,h);if(w>=7){R(c,'#F4EFE0',x+Math.floor(w/2)-1,y,2,h);R(c,'#5A7AB8',x+1,y+1,1,h-2);R(c,'#5A7AB8',x+w-2,y+1,1,h-2)}return}
 return cr0(c,v,x,y,w,h)}}
{const ch0=chapeuR;chapeuR=function(c,K,x,y,lado,costas){const ch=K.ch;
 if(ch==='bucket'){R(c,'#6A8A5A',x-5,y-27,10,5);R(c,'#7A9A6A',x-4,y-27,4,1);R(c,'#5A7A4A',x-7,y-23,14,2);R(c,'#4A6A3A',x-8,y-22,16,1);return}
 if(ch==='couro'){R(c,'#9A6A3A',x-5,y-27,10,5);R(c,'#B08050',x-4,y-27,4,1);R(c,'#5A3A1A',x-5,y-23,10,1);R(c,'#9A6A3A',x-7,y-23,14,1);R(c,'#7A5A2A',x-8,y-22,16,1);R(c,'#F2C230',x+2,y-23,1,1);return}
 if(ch==='tiara'){R(c,'#3E8A44',x-5,y-24,10,1);R(c,'#F06A8A',x-4,y-25,2,2);R(c,'#F2C230',x-1,y-26,2,2);R(c,'#F4EFE0',x+2,y-25,2,2);return}
 if(ch==='viseira'){R(c,'#F4EFE0',x-5,y-23,10,2);if(lado)R(c,'#D8402A',x+3,y-21,6,1);else if(!costas)R(c,'#D8402A',x-5,y-21,10,1);return}
 return ch0(c,K,x,y,lado,costas)}}
{const cb0=cabeloR;cabeloR=function(c,K,x,y,modo){const s=K.cab,hc=K.hc,hd=tom(hc,.75);
 if(s==='coque'){cb0(c,Object.assign({},K,{cab:'curto'}),x,y,modo);if(modo==='l')R(c,hc,x-6,y-26,4,3);else R(c,hc,x-2,y-26,4,3);R(c,hd,x-1+(modo==='l'?-5:0),y-25,1,1);return}
 if(s==='tranca'){cb0(c,Object.assign({},K,{cab:'curto'}),x,y,modo);if(modo==='c'){R(c,hc,x-1,y-16,2,8);R(c,hd,x-1,y-14,2,1);R(c,hd,x-1,y-11,2,1)}else if(modo==='l'){R(c,hc,x-6,y-18,2,7);R(c,hd,x-6,y-15,2,1)}else{R(c,hc,x+5,y-19,2,2)}return}
 if(s==='black'){if(modo==='f'){R(c,hc,x-7,y-25,14,5);R(c,hc,x-8,y-22,2,6);R(c,hc,x+6,y-22,2,6);for(let i=0;i<7;i++)R(c,hd,x-7+i*2,y-25+(i%2),1,1);R(c,hc,x-4,y-20,3,1);return}
  if(modo==='c'){R(c,hc,x-7,y-25,14,11);R(c,hd,x-6,y-15,12,1);for(let i=0;i<7;i++)R(c,hd,x-6+i*2,y-23+(i%2)*3,1,1);return}
  R(c,hc,x-7,y-25,12,5);R(c,hc,x-7,y-21,5,7);for(let i=0;i<5;i++)R(c,hd,x-6+i*2,y-24+(i%2),1,1);return}
 if(s==='franja'){cb0(c,Object.assign({},K,{cab:'curto'}),x,y,modo);if(modo==='f'){R(c,hc,x-5,y-20,10,1);R(c,hd,x-5,y-20,3,1)}else if(modo==='l')R(c,hc,x+1,y-20,4,1);return}
 return cb0(c,K,x,y,modo)}}
// camadas extras: sapatos, bermuda/saia, rosto, barba e acessórios (desenhados depois do personagem base)
{const cf0=drawCharFrente;drawCharFrente=function(c,x,y,fr,K,carry,costas){CUR_SK=K.sk;cf0(c,x,y,fr,K,carry,costas);const st=[0,1,0,2][fr],sk=K.sk,bc=K.bc;
 const pernas=[[x-4,st===1?1:0],[x+1,st===2?1:0]];
 if(K.tipo==='bermuda'||K.tipo==='saia'){if(K.tipo==='saia'){R(c,bc,x-5,y-8,10,3);R(c,tom(bc,.8),x-5,y-6,10,1)}for(const [lx,up] of pernas)R(c,sk,lx,y-5,3,3-up)}
 if(K.sap!=='#5A3418')for(const [lx,up] of pernas)R(c,K.sap,lx,y-2-up,3,2);
 if(costas)return;
 if(K.rosto==='sorriso'){R(c,'#B86A4A',x-2,y-16,4,1);R(c,'#B86A4A',x-2,y-17,1,1);R(c,'#B86A4A',x+1,y-17,1,1)}
 else if(K.rosto==='sardas'){R(c,tom(sk,.8),x-3,y-17,1,1);R(c,tom(sk,.8),x+2,y-17,1,1);R(c,tom(sk,.8),x-2,y-18,1,1)}
 else if(K.rosto==='sono'){R(c,sk,x-3,y-19,1,1);R(c,sk,x+2,y-19,1,1)}
 const hd=tom(K.hc,.8);if(K.barba==='cavanhaque')R(c,hd,x-1,y-15,2,1);else if(K.barba==='cheia'){R(c,hd,x-4,y-17,1,2);R(c,hd,x+3,y-17,1,2);R(c,hd,x-4,y-15,8,1)}else if(K.barba==='bigode')R(c,hd,x-2,y-17,4,1);
 const a1=st===1?1:st===2?-1:0;
 if(K.aces==='oculos'){const f='#2A2A2A';for(const ox of [x-4,x+1]){R(c,f,ox,y-20,3,1);R(c,f,ox,y-17,3,1);R(c,f,ox,y-19,1,2);R(c,f,ox+2,y-19,1,2)}R(c,f,x-1,y-19,2,1)}
 else if(K.aces==='brinco'){R(c,'#F2C230',x-6,y-17,1,1);R(c,'#F2C230',x+5,y-17,1,1)}
 else if(K.aces==='colar'){R(c,'#8A5A2A',x-3,y-14,6,1);R(c,'#F2C230',x-3,y-14,1,1);R(c,'#F2C230',x-1,y-13,2,1);R(c,'#F2C230',x+2,y-14,1,1)}
 else if(K.aces==='lenco'){R(c,'#D8402A',x-4,y-14,8,2);R(c,'#D8402A',x-1,y-12,2,2)}
 else if(K.aces==='relogio')R(c,'#2A2A2A',x-7,y-9+a1,2,1)}}
{const cl0=drawCharLado;drawCharLado=function(c,x,y,fr,K,carry){CUR_SK=K.sk;cl0(c,x,y,fr,K,carry);const st=[0,1,0,2][fr],sk=K.sk,bc=K.bc;
 const pernas=st===0?[[x-2,0],[x-1,0]]:st===1?[[x-3,1],[x,0]]:[[x,0],[x-3,1]];
 if(K.tipo==='bermuda'||K.tipo==='saia'){if(K.tipo==='saia'){R(c,bc,x-4,y-8,9,3);R(c,tom(bc,.8),x-4,y-6,9,1)}for(const [px,up] of pernas)R(c,sk,px,y-5,3,3-up)}
 if(K.sap!=='#5A3418')for(const [px,up] of pernas)R(c,K.sap,px,y-2-up,4,2);
 if(K.rosto==='sorriso')R(c,'#B86A4A',x+2,y-16,2,1);else if(K.rosto==='sono')R(c,sk,x+2,y-19,1,1);else if(K.rosto==='sardas')R(c,tom(sk,.8),x+1,y-17,1,1);
 const hd=tom(K.hc,.8);if(K.barba==='cavanhaque')R(c,hd,x+2,y-15,2,1);else if(K.barba==='cheia'){R(c,hd,x,y-16,5,2)}else if(K.barba==='bigode')R(c,hd,x+1,y-16,3,1);
 if(K.aces==='oculos'){R(c,'#2A2A2A',x+1,y-20,4,1);R(c,'#2A2A2A',x+1,y-17,4,1);R(c,'#2A2A2A',x+4,y-19,1,2);R(c,'#2A2A2A',x-3,y-19,4,1)}
 else if(K.aces==='brinco')R(c,'#F2C230',x-1,y-17,1,1);
 else if(K.aces==='colar')R(c,'#F2C230',x-1,y-14,4,1);
 else if(K.aces==='lenco'){R(c,'#D8402A',x-3,y-14,7,2)}
 else if(K.aces==='relogio')R(c,'#2A2A2A',x-1,y-9,2,1)}}
// o espelho, com grupos e amostras de cor que entendem as peças novas
const swatch2=(k,op)=>{const v=op[0];if(k==='baixo')return v.split(':')[1];if(k==='sapato'||k==='pele'||k==='corcab')return v;if(k==='camisa')return {xadrez:'#C83A2A',viveiro:'#3E8A44',listrada:'#3A78C8',floral:'#F2C230',regata:'#F4EFE0',social:'#E8F0F8',jaqueta:'#3A5A98'}[v]||v;return null};
const GRUPOS_LOOK=[['Corpo',['pele','rosto','barba']],['Cabelo',['cabelo','corcab']],['Roupas',['camisa','baixo','sapato']],['Chapéu e acessórios',['chapeu','aces']]];
abrirEspelho=function(){
 SHEETFN.look=ds=>{const k=ds.k,i=+ds.i,op=LOOK[k].op[i],key='look:'+k+':'+i;
  if(op[2]&&!G.tem[key]){if(G.nivel<(op[3]||1)||G.din<op[2]){toast('Ainda não dá para comprar.');return}gastar(op[2]);G.tem[key]=1;log(`Comprou: ${op[1]}.`,'good');hud()}
  G.look[k]=i;OUT.clear();sfx('pop');abrirEspelho()};
 const sec=k=>{const L=LOOK[k];return `<h3>${L.n}</h3><div class="row">${L.op.map((op,i)=>{const own=!op[2]||G.tem['look:'+k+':'+i],lock=!own&&G.nivel<(op[3]||1),on=(G.look[k]||0)===i;const sw=swatch2(k,op);
  return `<button class="${on?'y':''}" data-fn="look" data-k="${k}" data-i="${i}" ${lock||(!own&&G.din<op[2])?'disabled':''}>${sw?`<i class="sw" style="background:${sw}"></i>`:''}${op[1]}${own?'':lock?` · nível ${op[3]}`:` · ${brl(op[2])}`}</button>`}).join('')}</div>`};
 sheet('Espelho',`<canvas id="prev" class="prev" width="112" height="36"></canvas><p class="sm dim">Monte o visual em camadas: corpo, cabelo, roupas, chapéu e acessórios. Peças com preço são compradas uma vez e ficam no guarda-roupa. Caixa: ${brl(G.din)}.</p>${GRUPOS_LOOK.map(([t,ks])=>`<div class="card"><b>${t}</b>${ks.map(sec).join('')}</div>`).join('')}`);
 const cvp=document.getElementById('prev'),c=cvp.getContext('2d');c.imageSmoothingEnabled=false;
 const anim=now=>{if(!document.getElementById('prev'))return;const t=now/1000;R(c,'#C88A4A',0,0,112,36);for(let j=3;j<36;j+=4)R(c,'#A86A34',0,j,112,1);
  ['down','left','right','up'].forEach((d,i)=>{const x=14+i*28,y=32;R(c,'rgba(0,0,0,.25)',x-6,y-2,12,3);comContorno(c,x,y,cc=>drawChar(cc,x,y,d,Math.floor(t*6)%4,G.look,false),'#2A1A0C')});requestAnimationFrame(anim)};
 requestAnimationFrame(anim)};
// moradores ganham barba, óculos e sapatos variados (só visual)
{const V=typeof NPCS2!=='undefined'?NPCS2:null;if(V){const ex={seuno:{barba:2,sapato:3},pescador:{barba:3,chapeu:0},curumim:{sapato:0}};for(const k in ex)if(V[k]&&V[k].look)Object.assign(V[k].look,ex[k])}}
SABER.estilo={cat:'casa',t:'Casa com a sua cara',pags:[`<p>Na <b>aba Reformas</b> do computador você escolhe o piso (tábua, cimento queimado, taco, ladrilho hidráulico, pedra ou bambu), a cor das paredes por dentro (cal, azul, amarelo, verde-água, tijolo à vista, taipa, lambri) e por fora (caiada, azul colonial, ocre, rosa antigo, verde, terracota).</p><p>O <b>ladrilho hidráulico</b> é feito à mão, com cimento e pigmento, prensado e curado em água, sem forno: tradição das casas antigas do Brasil. A <b>cal</b> deixa a parede respirar e reflete o sol; cores fortes de barrado protegem a base da parede da chuva e da lama.</p>`,
 `<p>Na <b>aba Estilo</b>, cada móvel pode ser pintado (lata de tinta: ${brl(PRECO_TINTA)}). Na <b>aba Móveis</b> há cortinas, luminárias, tapetes, quadros, vasos, baú, cadeira de balanço, cristaleira e mais; no <b>modo arrumar</b> (computador) tudo pode ser pego e colocado em outro lugar, inclusive os quadros na parede do fundo.</p><p>Por fora, há oito espaços em volta da casa e dez no quintal do terreno novo para cercas, caminhos, bancos, pergolado, vasos, jardineira, luminária solar, mesa de piquenique, pneu com flores, bandeirinhas, cata-vento, totem e fonte.</p>`]};
