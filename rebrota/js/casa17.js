/* Rebrota 1.17: a casa cheia de móveis.
   Pedido do Paulo (27/12/2026): com todos os móveis o personagem ficava preso e um móvel tapava a saída.
   1. O personagem atravessa os móveis dentro de casa (só parede é sólida); o móvel que cobre o personagem fica transparente.
   2. O lugar de fábrica de cada móvel foi refeito: nada em cima da porta nem um por cima do outro. Quem já arrumou a casa
      continua com o seu arranjo (G.casaPos); "Arrumar sozinho", na barra do modo arrumar, volta ao lugar de fábrica.
   3. Móvel de cômodo que ainda não foi comprado não aparece fora da casa.
   4. Com móveis perto uns dos outros, o botão A escolhe o que está na frente do personagem.
   5. Piso, parede e vigas da casa desenhados em pixel fino. */

/* ===== 1 e 3: nada de móvel sólido, nem de móvel fora da casa ===== */
function comodoPronto(o){const c=PRECISA_COMODO[o.item||o.m];if(!c)return true;if(c==='comodo_quarto2')return casaDims().media;if(c==='comodo_grande')return casaDims().grande;return tem(c)}
{const sc=SCN.casa,r0=sc.recalc;sc.recalc=()=>{r0();for(let i=0;i<sc.t.length;i++)if(sc.t[i]!=='H'&&sc.t[i]!=='K')sc.solid[i]=0}}

/* ===== 2: lugar de fábrica ===== */
const CASA_FABRICA={
 // sala e quarto: a coluna 5 e 6 é o caminho da porta, a linha 6 é o caminho da cozinha
 cama:[1,2],abajur:[3,2],espelho:[4,1],mesa:[7,2],radio:[9,2],estante:[10,1],fogao:[10,3],filtro:[10,5],jarra:[9,3],
 bau:[1,5],viola:[2,5],banquinho:[3,5],aquario:[1,6],vasochao:[1,7],tapete2:[2,6],balanco:[3,7],
 tapete:[4,4],mesacentro:[5,4],poltrona:[7,4],luminaria:[8,4],tapete3:[7,6],cabideiro:[7,7],samambaia:[10,7],
 quadro:[1,0],quadro3:[3,0],lustre:[4,0],cortina:[5,0],relogio:[8,0],quadro2:[9,0],
 // cozinha e escritório
 cozinha:[13,2],liquidificador:[12,2],fogaogas:[15,2],geladeira:[16,1],fornobarro:[12,4],cristaleira:[16,4],temperos:[13,0],
 escrivaninha:[18,2],globo:[20,2],prancheta:[21,2],formicario:[22,4],mapabrasil:[20,0],
 // casa média e casa grande
 camahospede:[2,9],mesajantar:[13,10],estantegrande:[26,1],redecasa:[27,11]};
function casaDeFabrica(){for(const o of SCN.casa.todos){const p=CASA_FABRICA[o.m];if(p){o.x=p[0];o.y=p[1]}if(o.m==='tapete')o.w=3}}
MOV.tapete={w:3,h:2};casaDeFabrica();
{const ac0=aplicarCasa;aplicarCasa=function(){casaDeFabrica();ac0();const sc=SCN.casa,n=sc.objs.length;sc.objs=sc.objs.filter(comodoPronto);if(sc.objs.length!==n)sc.recalc()}}
function arrumarSozinho(){if(!G)return;if(G.carregando)concluirArr();G.casaPos={};aplicarCasa();G.arrumando=true;ARR.undo.length=0;sfx('pop');toast('Cada móvel voltou para o seu lugar.')}
{const b0=barraArr;barraArr=function(){const novo=!ARR.bar,d=b0();if(novo){const b=document.createElement('button');b.dataset.a='sozinho';b.textContent='Arrumar sozinho';d.insertBefore(b,d.lastChild);
 const c0=d.onclick;d.onclick=e=>{if(e.target.closest('[data-a=sozinho]'))return arrumarSozinho();c0(e)}}
 const s=d.querySelector('[data-a=sozinho]');if(s)s.hidden=!(scene&&scene.nome==='casa');return d}}

/* ===== 4: o alvo do botão A é o móvel da frente ===== */
{const aa0=acharAlvo;acharAlvo=function(){if(!scene||scene.nome!=='casa'||!G)return aa0();const [fx,fy]=[G.px+DIRV[G.dir][0]*.7,G.py-.3+DIRV[G.dir][1]*.7];let best=null,bd=1e9;
 for(const o of scene.objs.concat(petObjs(),gentesObjs(),objsDinamicos())){if(!o.act)continue;const dist=(px,py)=>Math.hypot(Math.max(o.x-px,0,px-(o.x+o.w)),Math.max(o.y-py,0,py-(o.y+o.h)));
  const f=dist(fx,fy),p=dist(G.px,G.py-.3)*1.6;if(Math.min(f,p)>=.75)continue;
  const d=f+p*.2+Math.hypot(o.x+o.w/2-fx,o.y+o.h/2-fy)*.05;if(d<bd){bd=d;best=o}}
 return best}}

/* ===== desenho dos móveis: transparência, altura na parede e gêmea 2x nos ícones ===== */
const MOVEL_BASE={quadro:8,quadro2:8,quadro3:8,mapabrasil:8,temperos:9,relogio:10,lustre:4,cortina:14};// quanto desce na parede (pixels do jogo)
function movelCobre(o,im){if(!G||!im||o.chao&&!o.parede||scene.nome!=='casa')return false;if(o.parede||o.m.startsWith('tapete'))return false;
 const cx=(o.x+o.w/2)*TS,base=(o.y+o.h)*TS,b=im._cx||(im._cx=movelLargura(im)),px=G.px*TS,py=G.py*TS;return Math.abs(px-cx)<b/2+5&&py<base&&py>base-im.height+6}
function movelLargura(im){const id=Object.keys(SPRITES.moveis).find(k=>SPRITES.moveis[k].a===im);const t=id&&MOVEL_LARG[id];return t||im.width*.5}
const MOVEL_LARG={estantegrande:48,mesajantar:36,redecasa:48,cama:28,cama2:36,camahospede:30,mesa:32,escrivaninha:30,cozinha:30,fornobarro:28};
{const dm0=drawMovel;drawMovel=function(c,o,t){const m=o.m==='cama'&&tem('camacasal')?'cama2':o.m,im=typeof spr3==='function'?spr3('moveis',m):null;
 const dy=im&&MOVEL_BASE[o.m]||0,al=c===ctx&&movelCobre(o,im);if(!dy&&!al)return dm0(c,o,t);
 c.save();if(dy)c.translate(0,dy);if(al)c.globalAlpha*=.45;try{dm0(c,o,t)}finally{c.restore()}}}
// ícones da loja, da aba Estilo e o móvel na mão usam o desenho novo
{const dr0=drawMovelRaw;drawMovelRaw=function(c,m,X,Y){const im=typeof spr3==='function'?spr3('moveis',m):null;if(!im)return dr0(c,m,X,Y);const d=MOV[m]||{w:1,h:1},g=typeof PX2!=='undefined'&&PX2.moveis&&PX2.moveis[m+'-a']||im;
 c.drawImage(g,X+d.w*TS/2-im.width/2,Y+d.h*TS-im.height,im.width,im.height)}}

/* ===== 5: piso, parede e vigas em pixel fino (só na passada 2x do fundo) ===== */
function casaTile(c,ch,x,y){const X=x*TS,Y=y*TS,h=H(x,y),P=(G&&G.pinta)||{};
 if(ch==='F'){if(P.piso&&P.piso!=='tabua')return false;// tábua corrida: quatro tábuas por ladrilho, emendas desencontradas e veios finos
  for(let j=0;j<4;j++){const yy=Y+j*4,k=H(x*4+j,y*4+j);R(c,['#C68A4E','#CC9054','#C1854A','#C98C50'][k%4],X,yy,TS,4);R(c,'#D79E63',X,yy,TS,.5);R(c,'#9A622E',X,yy+3.5,TS,.5);
   R(c,'#B57A40',X+(k>>>2)%9,yy+1.5,3+(k>>>5)%4,.5);if((k>>>4)%3===0)R(c,'#B57A40',X+(k>>>6)%10,yy+2.5,2.5,.5);
   if((x*2+j*3+y)%4===0){R(c,'#9A622E',X+(k>>>3)%13+1,yy,.5,4);R(c,'#8A5426',X+(k>>>3)%13+2.5,yy+1.5,.5,.5)}}return true}
 if(ch==='Q'){const par=(x+y)%2;R(c,par?'#E9EEF0':'#CBD8E0',X,Y,TS,TS);R(c,par?'#F6F9FA':'#D9E3E9',X+.5,Y+.5,TS-1,.5);R(c,par?'#F6F9FA':'#D9E3E9',X+.5,Y+.5,.5,TS-1);R(c,'#AFC0CB',X,Y+TS-.5,TS,.5);R(c,'#AFC0CB',X+TS-.5,Y,.5,TS);if(h%5===0)R(c,'#BCCBD4',X+4+h%6,Y+5,3,.5);return true}
 if(ch==='K'){R(c,'#3E2613',X,Y,TS,TS);R(c,'#6A4120',X+1.5,Y,TS-3,TS);R(c,'#7C4E28',X+2.5,Y,2,TS);R(c,'#58351A',X+TS-4,Y,1.5,TS);for(let j=0;j<3;j++){const k=H(x+j*7,y*3+j);R(c,'#58351A',X+6+k%4,Y+(k>>>3)%12,.5,3)}return true}
 if(ch==='H'){const lisa=!P.paredeint||P.paredeint==='cal';if(y%8===0){if(lisa){R(c,'#F2E2B6',X,Y,TS,TS);for(let i=2;i<TS;i+=4)R(c,'#EBD8A6',X+i,Y+4,1,12)}else return false;R(c,'#4A2C14',X,Y,TS,2.5);R(c,'#8A5A2E',X,Y+2.5,TS,1);R(c,'rgba(70,40,10,.18)',X,Y+3.5,TS,1.5);return true}
  if(!lisa)return false;R(c,'#F2E2B6',X,Y,TS,8);for(let i=2;i<TS;i+=4)R(c,'#EBD8A6',X+i,Y,1,8);R(c,'#7C4E28',X,Y+8,TS,.5);R(c,'#B87C42',X,Y+8.5,TS,1);R(c,'#A56C36',X,Y+9.5,TS,6);for(let i=0;i<TS;i+=4){R(c,'#7C4E28',X+i,Y+9.5,.5,5.5);R(c,'#B87C42',X+i+.5,Y+9.5,.5,5.5)}R(c,'#5A3414',X,Y+15,TS,1);return true}
 return false}
{const dt0=drawTile;drawTile=function(c,ch,x,y){if(typeof PXF!=='undefined'&&PXF.dentro&&scene&&scene.nome==='casa'&&casaTile(c,ch,x,y))return;return dt0(c,ch,x,y)}}
if(G){aplicarCasa()}
