"use strict";
/* ---------- regiões da mata (versão 1.2.0) ----------
   Além da Mata Atlântica (mata secundária, a original), o jogador descobre:
     Restinga (a pé, saindo do viveiro para oeste) · Mata primária (a pé, depois da mata, para leste)
     Cerrado e Caatinga (de ônibus, pelo ponto do viveiro).
   Cada região tem chão, perigos, bichos e espécies próprias. */
// Registros para objetos novos dos mapas: desenho, ação (botão A) e rótulo.
const DESENHO_OBJ={},ACAO_OBJ={},ROTULO_OBJ={};
// Objetos que vêm e vão (missões, projetos de restauração): cada função devolve os objetos da cena atual.
const OBJ_DIN=[];const objsDinamicos=()=>G&&scene?OBJ_DIN.flatMap(f=>f()):[];
const ZONAS={
 mata:{nome:'Mata Atlântica',sub:'Mata secundária',nv:1,cor:'#3E8A34',esp:null,txt:'A mata ao lado do viveiro: capoeira e mata em regeneração, com rio e muitas matrizes.'},
 restinga:{nome:'Restinga',sub:'Areia, dunas e brejo',nv:2,cor:'#E8D8A8',esp:['araca','guanandi','jeriva','caju','caixeta','pitanga','aroeira'],txt:'Vegetação sobre a areia, entre o mar e a mata. Sol forte, areia fofa e brejos.'},
 primaria:{nome:'Mata primária',sub:'Mata fechada e antiga',nv:4,cor:'#1E4A26',esp:['sapucaia','bicuiba','canelapreta','cabreuva','jequitibabranco','jucara','cedro'],txt:'Floresta que nunca foi derrubada: escura, úmida, com árvores gigantes e sub-bosque fechado.'},
 cerrado:{nome:'Cerrado',sub:'Chapada e vereda',nv:6,cor:'#C8B060',onibus:30,esp:['pequi','cagaita','mangaba','barbatimao','buriti','baru','jatoba'],txt:'Savana de árvores tortas, capim dourado e veredas de buriti. Calor e sol forte.'},
 caatinga:{nome:'Caatinga',sub:'Sertão e lajedos',nv:9,cor:'#D8C49A',onibus:50,esp:['umbu','aroeirasertao','juazeiro','catingueira','imburana','angico'],txt:'Mata seca do semiárido: perde as folhas na seca e fica verde quando chove.'}
};
const ZONA_ORDEM=['mata','restinga','primaria','cerrado','caatinga'];
const zonaDe=s=>SP[s].zona||'mata';
// Espécies novas só entram no calendário, no guia e nos pedidos depois que a região é visitada.
const novasLiberadas=()=>G&&G.zonas?NOVAS.filter(s=>G.zonas[zonaDe(s)]):[];
const zonaAberta=z=>G&&G.nivel>=ZONAS[z].nv;

// Completa as tabelas de desenho (folha, semente, flor) com os dados das espécies novas.
for(const s of NOVAS){const d=SP[s];FOLHA[s]=d.folha;SEMCOR[s]=d.sem;if(d.flor)FLOR[s]=d.flor}

/* ---------- desenho: árvore genérica para as espécies novas ---------- */
function drawTreeGen(c,o,cx,gy,fl,fr,pts){
 const d=SP[o.sp],f=d.cor,dk=tom(f,.68),lt=tom(f,1.32),forma=d.forma||'copa';
 const flor=()=>{if(fl)pts(14,cx-12,gy-36,24,16,(x,y)=>{R(c,d.flor.cor,x,y,2,2);R(c,'#FFFFFF',x,y,1,1)})};
 const frutos=(n,x0,y0,w,h,fw=2,fh=2)=>{if(fr)pts(n,x0,y0,w,h,(x,y)=>{R(c,d.fr,x,y,fw,fh);R(c,'rgba(255,255,255,.35)',x,y,1,1)})};
 switch(forma){
  case 'arbusto':R(c,'#6B4A32',cx-4,gy-8,2,8);R(c,'#6B4A32',cx+2,gy-9,2,9);copa(c,cx,gy-13,13,7,f,dk,lt);flor();frutos(8,cx-11,gy-18,22,9);break;
  case 'alta':R(c,'#6B5040',cx-1,gy-28,3,28);R(c,'#8A6A50',cx-1,gy-28,1,28);R(c,'#6B5040',cx-7,gy-30,6,2);R(c,'#6B5040',cx+2,gy-31,6,2);copa(c,cx,gy-35,13,8,f,dk,lt);flor();frutos(6,cx-10,gy-36,20,8,3,4);break;
  case 'emergente':R(c,'#A08A70',cx-2,gy-46,5,46);R(c,'#C0AA90',cx-2,gy-46,1,46);R(c,'#7A6A50',cx-4,gy-3,9,3);R(c,'#A08A70',cx-9,gy-49,8,3);R(c,'#A08A70',cx+3,gy-51,8,3);
   copa(c,cx,gy-54,18,8,f,dk,lt);copa(c,cx-11,gy-50,7,4,f,dk,lt);copa(c,cx+12,gy-51,7,4,f,dk,lt);flor();frutos(5,cx-12,gy-52,24,6,3,4);break;
  case 'palmeira':{const tr='#8A8A78';R(c,tr,cx,gy-32,2,32);for(let i=gy-30;i<gy;i+=4)R(c,'#6A6A5A',cx,i,2,1);
   if(o.sp==='buriti'){for(let i=0;i<7;i++){const a=-Math.PI+i*Math.PI/6;for(let r=3;r<13;r++)R(c,r>9?lt:f,cx+1+Math.round(Math.cos(a)*r),gy-36+Math.round(Math.sin(a)*r*.7),1,2)}blob(c,cx+1,gy-35,4,3,dk)}
   else{for(let i=0;i<11;i++){const dy=Math.floor(i*i/11);R(c,f,cx-1-i,gy-36+dy,1,2);R(c,f,cx+2+i,gy-36+dy,1,2);if(i%2===0){R(c,lt,cx-1-i,gy-35+dy,1,2);R(c,lt,cx+2+i,gy-35+dy,1,2)}}R(c,f,cx,gy-42,2,7)}
   if(fr){R(c,'#6A4A2A',cx-4,gy-31,10,1);pts(12,cx-5,gy-31,12,5,(x,y)=>R(c,d.fr,x,y,2,2))}break}
  case 'torta':{const tr='#4A3426';R(c,tr,cx-1,gy-6,3,6);R(c,tr,cx+1,gy-10,3,5);R(c,tr,cx-2,gy-14,3,5);R(c,tr,cx-6,gy-17,5,2);R(c,tr,cx+2,gy-16,6,2);
   for(let i=0;i<4;i++)R(c,'#2A1E16',cx-1+(i%2)*2,gy-3-i*3,1,1);
   copa(c,cx-5,gy-21,8,5,f,dk,lt);copa(c,cx+6,gy-20,8,5,f,dk,lt);copa(c,cx,gy-23,7,4,f,dk,lt);flor();frutos(6,cx-12,gy-24,24,8,3,3);break}
  case 'seca':{const verde=[0,1,2,3,4].includes(G?mes():0),tr='#8A8070';R(c,tr,cx-1,gy-14,3,14);R(c,tr,cx-7,gy-20,2,8);R(c,tr,cx-6,gy-13,6,2);R(c,tr,cx+5,gy-22,2,10);R(c,tr,cx+1,gy-14,5,2);R(c,tr,cx-1,gy-24,2,10);
   if(verde)copa(c,cx,gy-23,13,7,f,dk,lt);else{pts(10,cx-11,gy-28,22,10,(x,y)=>R(c,'#6A6050',x,y,1,3));pts(6,cx-10,gy-26,20,6,(x,y)=>R(c,'#A89A70',x,y,1,1))}
   flor();frutos(6,cx-10,gy-26,20,8,2,3);break}
  default:R(c,'#6B4A32',cx-1,gy-14,3,14);R(c,'#5A3A22',cx-1,gy-14,1,14);R(c,'#6B4A32',cx-6,gy-18,5,2);copa(c,cx,gy-22,14,9,f,dk,lt);flor();frutos(7,cx-11,gy-26,22,10);
 }
}
function drawSementeGen(c,x,y,sp){const k=SEMCOR[sp]||'#6A4A2A';R(c,k,x+2,y+2,6,6);R(c,k,x+3,y+1,4,8);R(c,'rgba(255,255,255,.35)',x+3,y+2,2,1)}

/* ---------- chão das regiões novas ---------- */
const LENTO={s:.8,u:.85,B:.6,q:.65,v:.85};
function lentidao(){if(!G||!scene)return 1;const ch=scene.t[Math.floor(G.py-.1)*scene.W+Math.floor(G.px)];if(ch==='q'&&tem('cajado'))return 1;return LENTO[ch]||1}
function drawTileExtra(c,ch,x,y,X,Y,h,a,b){
 const pinta=(base,cores,n)=>{R(c,base,X,Y,TS,TS);for(let k=0;k<n;k++){const hh=H(x*9+k,y*5+k*3);R(c,cores[k%cores.length],X+hh%15,Y+(hh>>5)%15,1+(k%2),1)}};
 const tufo=(dk)=>{R(c,dk,X+a,Y+b,1,2);R(c,dk,X+a+2,Y+b-1,1,3);R(c,dk,X+a+4,Y+b,1,2)};
 switch(ch){
  case 's':pinta('#F0E4C0',['#D8C8A0','#FFF8E0','#E0D0A8'],7);break;
  case 'u':pinta('#E8D8A8',['#D0C090','#F8ECC8'],5);if(h%2===0)tufo('#7A9A48');if(h%5===1){R(c,'#5A8A3A',X+(h>>3)%12,Y+(h>>6)%12,3,1);R(c,'#C85AA0',X+(h>>3)%12+1,Y+(h>>6)%12-1,1,1)}break;
  case 'o':{R(c,'#3A86C8',X,Y,TS,TS);const ond=Math.floor((x+y*2+((h>>4)%3))%4);R(c,'#7AC0E8',X+(h%8),Y+3+ond*3,6,1);R(c,'#5AA0D8',X+((h>>3)%10),Y+(h>>6)%14,4,1);
   if(scene&&scene.t[y*scene.W+x+1]&&'su'.includes(scene.t[y*scene.W+x+1])){R(c,'#FFFFFF',X+TS-4,Y,3,TS);R(c,'#D8F0FF',X+TS-6,Y+(h%10),2,4)}break}
  case 'B':pinta('#6A7A40',['#4E5E30','#8A9A58'],6);if(h%3===0){R(c,'#4A7AA0',X+(h>>2)%9,Y+(h>>5)%10,5,2);R(c,'#8AC0E0',X+(h>>2)%9+1,Y+(h>>5)%10,2,1)}if(h%4===1){R(c,'#3A5A2A',X+a,Y+b-4,1,7);R(c,'#7A4A2A',X+a,Y+b-6,1,2)}break;
  case 'h':pinta('#C8BC88',['#9A7A48','#7A9A4A','#B0A070'],8);if(h%4===0)tufo('#5A8A3A');break;
  case 'f':pinta('#3A7230',['#5A4A2A','#7A5A30','#2A5A24','#4A8A3A'],9);if(h%7===0){R(c,'#C8B888',X+5,Y+8,3,2);R(c,'#E8E0C0',X+5,Y+8,1,1)}break;
  case 'q':pinta('#2E6428',['#1E4A1E','#4A8A3A','#3A7A30'],8);tufo('#1A421A');if(h%2===0)tufo('#4A8A3A');break;
  case 'c':pinta('#C0B068',['#A09048','#D8CC88','#8A8A40'],7);if(h%2===0)tufo('#8A7A30');if(h%9===0){R(c,'#E8C040',X+(h>>3)%12,Y+(h>>6)%10,2,2)}break;
  case 'e':pinta('#C07A50',['#A8603A','#D08A5A','#B06A40'],7);break;
  case 'v':pinta('#6AA048',['#4A8A3A','#8AC060'],6);if(h%3===0)tufo('#3A7A30');if(h%5===0)R(c,'#5A9AC8',X+(h>>2)%10,Y+(h>>5)%11,4,2);break;
  case 'k':pinta('#D8C49A',['#A89878','#8A7A60','#E8D8B0','#B8A07A'],8);if(h%6===0){R(c,'#8A7050',X+a,Y+b,4,1);R(c,'#8A7050',X+a+2,Y+b-1,1,1)}break;
  case 'j':R(c,'#9A9488',X,Y,TS,TS);R(c,'#B8B2A6',X,Y,TS,2);for(let k=0;k<3;k++){const hh=H(x*7+k,y*13+k);R(c,'#7A7468',X+hh%12,Y+3+(hh>>5)%10,4,1)}if(h%5===0)R(c,'#6A8A4A',X+a,Y+b,2,1);break;
  case 'P':pinta('#E4D0A0',['#C8B080','#F4E4C0'],5);break;
  case 'Q':R(c,(x+y)%2?'#E8F0F4':'#C8D8E4',X,Y,TS,TS);R(c,'#B0C0CC',X,Y+TS-1,TS,1);R(c,'#B0C0CC',X+TS-1,Y,1,TS);break;
  case 'Z':pinta('#B8B4A8',['#8A8678','#D8D4C8','#9A968A'],12);break;
  default:R(c,'#78C850',X,Y,TS,TS);
 }
}

/* ---------- decorações das regiões novas ---------- */
const DECO_EXTRA={
 moita:(c,o,X,Y,cx,gy,v)=>{R(c,'rgba(0,0,0,.2)',cx-7,gy-2,14,3);copa(c,cx,gy-6,8,5,['#4A8A3A','#5A9A40','#3E7A3A','#6A9A48'][v],'#2A5A2A','#7AB858');if(v===1)for(let i=0;i<4;i++)R(c,'#E8402A',cx-5+i*3,gy-8+(i%2)*3,2,2)},
 bromelia:(c,o,X,Y,cx,gy,v)=>{R(c,'rgba(0,0,0,.2)',cx-6,gy-2,12,3);const f=['#6A9A3A','#8AA040','#5A8A4A','#A08A3A'][v];for(let i=0;i<5;i++){R(c,f,cx-5+i*2,gy-9+Math.abs(i-2)*2,2,9-Math.abs(i-2)*2)}R(c,'#E8402A',cx-1,gy-11,2,4);R(c,'#F2C230',cx-1,gy-12,2,1)},
 cacto:(c,o,X,Y,cx,gy)=>{R(c,'rgba(0,0,0,.2)',cx-6,gy-2,12,3);const v='#4A8A50',l='#6AB070';R(c,v,cx-2,gy-26,4,26);R(c,l,cx-2,gy-26,1,26);R(c,v,cx-8,gy-18,3,9);R(c,v,cx-8,gy-11,6,3);R(c,v,cx+5,gy-22,3,10);R(c,v,cx+2,gy-14,6,3);
  for(let i=gy-24;i<gy;i+=4){R(c,'#F4EFD6',cx-3,i,1,1);R(c,'#F4EFD6',cx+2,i+2,1,1)}R(c,'#F4F0E0',cx-1,gy-28,3,2)},
 macambira:(c,o,X,Y,cx,gy)=>{R(c,'rgba(0,0,0,.2)',cx-7,gy-2,14,3);for(let i=0;i<7;i++){const a=-Math.PI+i*Math.PI/6;for(let r=1;r<8;r++)R(c,r>5?'#A8B060':'#7A9A48',cx+Math.round(Math.cos(a)*r),gy-2+Math.round(Math.sin(a)*r*.8),1,1)}},
 cupim:(c,o,X,Y,cx,gy)=>{R(c,'rgba(0,0,0,.2)',cx-6,gy-2,12,3);blob(c,cx,gy-6,5,6,'#A85A30');blob(c,cx,gy-12,3,5,'#B8683A');R(c,'#D07A4A',cx-2,gy-15,2,6);R(c,'#7A3A1A',cx+1,gy-6,2,2)},
 arbusto:(c,o,X,Y,cx,gy,v)=>{R(c,'rgba(0,0,0,.2)',cx-6,gy-2,12,3);R(c,'#4A3426',cx,gy-8,2,8);R(c,'#4A3426',cx-3,gy-10,3,2);copa(c,cx-2,gy-12,5,3,'#6A9A40','#4A7A30','#8AB858');copa(c,cx+3,gy-11,4,3,'#6A9A40','#4A7A30','#8AB858');if(v===2)R(c,'#E8E0C0',cx,gy-14,2,2)},
 cipo:(c,o,X,Y,cx,gy)=>{R(c,'rgba(0,0,0,.25)',cx-7,gy-2,14,3);for(let i=0;i<5;i++){const xx=cx-6+i*3;R(c,'#4A3A20',xx,gy-22+(i%2)*3,1,22-(i%2)*3)}for(let i=0;i<10;i++){const hh=H(o.x*3+i,o.y*5+i);R(c,i%2?'#3A7A30':'#4E9A3A',cx-7+hh%14,gy-24+(hh>>4)%22,3,2)}},
 taboa:(c,o,X,Y,cx,gy)=>{for(let i=0;i<5;i++){const xx=cx-5+i*2+(i%2);R(c,'#5A8A3A',xx,gy-14+(i%3),1,14);if(i%2===0){R(c,'#6A3A1A',xx,gy-17+(i%3),2,4)}}}
};

/* ---------- perigos ---------- */
const PERIGO_TXT={
 cacto:['Espinhos do cacto! Olhe onde pisa.',3],
 lavape:['Formigas lava-pés! A picada arde muito.',3],
 jararaca:['Uma jararaca! Você se afastou devagar e com cuidado. Cobra a gente não mexe.',6],
 areia:['Areia quente do meio-dia: os pés ardem.',2],
 xique:['Xique-xique: espinhos por todo lado!',3]
};
function drawPerigoExtra(c,p,X,Y,t){
 if(p.tipo==='cacto'||p.tipo==='xique'){R(c,'#4A8A50',X+5,Y+6,3,9);R(c,'#4A8A50',X+9,Y+9,3,6);R(c,'#4A8A50',X+2,Y+10,3,5);for(const [a,b] of [[4,7],[8,9],[6,12],[11,10],[1,11]])R(c,'#F4EFD6',X+a,Y+b,1,1)}
 else if(p.tipo==='lavape'){blob(c,X+8,Y+11,6,3,'#B8683A');for(let k=0;k<5;k++){const ax=X+3+((t*12+k*7)%11),ay=Y+9+(k%3);R(c,'#C8301A',ax,ay,2,1)}}
 else if(p.tipo==='jararaca'){const o=Math.floor(t*2)%2;for(let i=0;i<10;i++)R(c,i%3===0?'#3A2A1A':'#8A7048',X+3+i,Y+10+Math.round(Math.sin(i*.9+o)*1.5),1,2);R(c,'#5A4028',X+12,Y+9,3,2)}
 else if(p.tipo==='areia'){if(Math.floor(t*3+X)%3===0)R(c,'rgba(255,240,200,.5)',X+3,Y+4,9,1)}
}

/* ---------- gerador das regiões ---------- */
function novaCena(nome,W,H,base){const t=new Array(W*H).fill(base);for(let y=0;y<H;y++)for(let x=0;x<W;x++)if(x===0||y===0||x===W-1||y===H-1)t[y*W+x]='T';
 return{W,H,t,solid:new Uint8Array(W*H),objs:[],nome,labels:[],extra:[],perigo:[],lama:[],saidas:[],occ:new Uint8Array(W*H)}}
const SOLIDOS='Two';
function prepararCena(sc,rng,o){
 const {W,H,t}=sc,rint=(a,b)=>a+Math.floor(rng()*(b-a+1));
 const proibido=ch=>ch==='T'||ch==='p'||ch==='P'||SOLIDOS.includes(ch);
 const livre=(x,y,w,h,pad,ok)=>{for(let yy=y-pad;yy<y+h+pad;yy++)for(let xx=x-pad;xx<x+w+pad;xx++){if(xx<1||yy<1||xx>W-2||yy>H-2)return false;const ch=t[yy*W+xx];if(proibido(ch)||sc.occ[yy*W+xx])return false;if(ok&&yy>=y&&yy<y+h&&xx>=x&&xx<x+w&&!ok(ch,xx,yy))return false}return true};
 const marca=(x,y,w,h,pad)=>{for(let yy=y-pad;yy<y+h+pad;yy++)for(let xx=x-pad;xx<x+w+pad;xx++)if(xx>=0&&yy>=0&&xx<W&&yy<H)sc.occ[yy*W+xx]=1};
 // árvores matrizes: 2 de cada espécie (3 das pioneiras comuns)
 for(const [i,sp] of o.especies.entries()){const n=o.qtd?o.qtd(sp):2;for(let g=1;g<=n;g++){for(let tr=0;tr<1500;tr++){const x=rint(2,W-4),y=rint(2,H-4),pref=o.lugar?o.lugar(sp,x,y,tr):true;if(!pref)continue;
   if(livre(x,y,2,2,1)){sc.objs.push({k:'arvore',sp,grupo:g,id:sc.nome+':'+sp+g,x,y,w:2,h:2,act:1});marca(x,y,2,2,1);break}}}}
 for(const [tipo,w,h,n,ok] of o.decos){for(let i=0;i<n;i++){const x=rint(1,W-3),y=rint(1,H-3);if(livre(x,y,w,h,0,ok)){sc.objs.push({k:'deco',tipo,x,y,w,h,v:rint(0,3)});marca(x,y,w,h,0)}}}
 for(const [tipo,n,ok] of o.perigos||[]){let k=0,tent=0;while(k<n&&tent++<3000){const x=rint(1,W-2),y=rint(1,H-2),i=y*W+x;if(proibido(t[i])||sc.occ[i]||(ok&&!ok(t[i],x,y))||sc.perigo.some(p=>Math.abs(p.x-x)<3&&Math.abs(p.y-y)<2))continue;sc.perigo.push({x,y,tipo});sc.occ[i]=1;k++}}
 const solidos=()=>{sc.solid.fill(0);t.forEach((c,i)=>{if(SOLIDOS.includes(c))sc.solid[i]=1});for(const e of o.aberturas||[])sc.solid[e]=0;for(const ob of sc.objs)if(ob.solid!==false)solidRect(sc,ob)};
 // garante que toda matriz dá para alcançar a partir da entrada: tira decorações que estejam fechando o caminho
 for(let it=0;it<25;it++){solidos();const vis=new Uint8Array(W*H),q=o.inicio.map(([x,y])=>y*W+x);q.forEach(i=>vis[i]=1);
  while(q.length){const i=q.pop(),x=i%W,y=(i-x)/W;for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){const nx=x+dx,ny=y+dy;if(nx<0||ny<0||nx>=W||ny>=H)continue;const j=ny*W+nx;if(!vis[j]&&!sc.solid[j]){vis[j]=1;q.push(j)}}}
  const presas=sc.objs.filter(a=>(a.k==='arvore'||a.k==='ponto')&&![...Array(a.w+2).keys()].some(i=>[a.y-1,a.y+a.h].some(yy=>yy>=0&&yy<H&&vis[yy*W+a.x-1+i]))&&![a.x-1,a.x+a.w].some(xx=>[...Array(a.h).keys()].some(j=>vis[(a.y+j)*W+xx])));
  if(!presas.length)break;
  const antes=sc.objs.length;sc.objs=sc.objs.filter(d=>d.k!=='deco'||!presas.some(a=>Math.abs(d.x-a.x)<4+it&&Math.abs(d.y-a.y)<4+it));
  if(sc.objs.length===antes)sc.objs=sc.objs.filter(a=>!presas.includes(a)||a.k==='ponto')}
 sc.base=sc.objs;sc.recalc=()=>{sc.objs=sc.base.concat(sc.extra||[]);solidos()};sc.recalc();delete sc.occ;
 return sc;
}
function caminho(sc,pts,ch='p',larg=2){const {W,t}=sc;for(let k=0;k<pts.length-1;k++){let [x,y]=pts[k];const [x2,y2]=pts[k+1];
 while(x!==x2||y!==y2){for(let d=0;d<larg;d++){const yy=Math.abs(x2-x)>=Math.abs(y2-y)?y+d:y,xx=Math.abs(x2-x)>=Math.abs(y2-y)?x:x+d;if(t[yy*W+xx]!=='T'&&!'wo'.includes(t[yy*W+xx]))t[yy*W+xx]=ch}
  if(x!==x2)x+=Math.sign(x2-x);else y+=Math.sign(y2-y)}
 for(let d=0;d<larg;d++)t[(y+d)*W+x]=ch}}

function marcaCipos(sc){for(const o of sc.base)if(o.tipo==='cipo'){o.act=1;o.cid=o.x+','+o.y}return sc}
function buildRestinga(){
 const W=46,H=26,sc=novaCena('restinga',W,H,'u'),t=sc.t,rng=mulberry(20261201),set=(x,y,c)=>{if(x>0&&y>0&&x<W-1&&y<H-1)t[y*W+x]=c};
 for(let y=0;y<H;y++)for(let x=0;x<W;x++){const borda=Math.round(5+Math.sin(y*.5)*1.2);if(x<borda)t[y*W+x]='o';else if(x<borda+5&&y>0&&y<H-1)t[y*W+x]='s';else if(x>=31&&y>0&&y<H-1&&x<W-1)t[y*W+x]=(H2(x,y)%4===0)?'u':'h'}
 for(let y=16;y<H-2;y++)for(let x=20;x<31;x++){const d=Math.hypot((x-25)/5.5,(y-20)/3.6);if(d<.55)set(x,y,'w');else if(d<1.05)set(x,y,'B')}
 caminho(sc,[[W-1,12],[30,12],[22,9],[11,9]],'P');
 for(const y of [12,13])t[y*W+W-1]='P';
 sc.labels=[['VIVEIRO ►',W-4.2,11.6],['PRAIA',8.5,3.6],['BREJO',25,15.4]];
 const zonaDe=(x,y)=>t[y*W+x];
 return prepararCena(sc,rng,{especies:ZONAS.restinga.esp,inicio:[[W-1,12],[W-1,13]],aberturas:[12*W+W-1,13*W+W-1],
  lugar:(sp,x,y,tr)=>{const ch=zonaDe(x,y);if(tr>1200)return ch!=='s';if(sp==='caixeta'||sp==='guanandi')return ch==='B';if(sp==='caju'||sp==='araca'||sp==='aroeira')return ch==='u'&&x>11;return ch==='h'},
  decos:[['moita',1,1,70,ch=>ch==='u'||ch==='h'],['bromelia',1,1,40,ch=>ch!=='s'&&ch!=='B'],['cacto',1,1,10,ch=>ch==='u'],['taboa',1,1,25,ch=>ch==='B'],['grande',2,2,20,(ch,x)=>ch==='h'&&x>34],['pedra',1,1,8,ch=>ch==='s']],
  perigos:[['cacto',8,ch=>ch==='u'],['areia',6,ch=>ch==='s']]});
}
function buildPrimaria(){
 const W=48,H=30,sc=novaCena('primaria',W,H,'f'),t=sc.t,rng=mulberry(20261202);
 for(let y=1;y<H-1;y++)for(let x=1;x<W-1;x++){const v=Math.sin(x*.45)+Math.sin(y*.5+2)+(H2(x,y)%100)/120;if(v>1.15)t[y*W+x]='q';else if(v<-1.1)t[y*W+x]='n'}
 const rx=y=>Math.round(31+2*Math.sin(y*.35));for(let y=1;y<H-1;y++){const x0=rx(y);for(let x=x0;x<=x0+1;x++)t[y*W+x]=(y===14||y===15)?'r':'w'}
 caminho(sc,[[0,14],[14,14],[20,10],[30,14],[38,14],[40,20]],'p');for(const y of [14,15])t[y*W]='p';
 for(const y of [14,15])for(let x=rx(y);x<=rx(y)+1;x++)t[y*W+x]='r';
 sc.labels=[['◄ MATA',3,13.6]];sc.sombra=1;
 return marcaCipos(prepararCena(sc,rng,{especies:ZONAS.primaria.esp,inicio:[[0,14],[0,15]],aberturas:[14*W,15*W],
  lugar:(sp,x,y)=>sp==='jucara'?t[y*W+x]==='n'||x>34:true,
  decos:[['grande',2,2,90],['cipo',1,1,60],['xaxim',1,1,40],['tronco',2,1,14],['pedra',1,1,10]],
  perigos:[['urtiga',8],['espinho',6],['jararaca',5]]}));
}
function buildCerrado(){
 const W=44,H=28,sc=novaCena('cerrado',W,H,'c'),t=sc.t,rng=mulberry(20261203);
 for(let y=1;y<H-1;y++)for(let x=1;x<W-1;x++){if(H2(x*3,y*7)%41===0)t[y*W+x]='e'}
 const vx=y=>Math.round(30+4*Math.sin(y*.22));for(let y=1;y<H-1;y++){const x0=vx(y);for(let x=x0-3;x<=x0+4;x++)if(x>0&&x<W-1)t[y*W+x]=(x>=x0&&x<=x0)?'w':'v'}
 caminho(sc,[[3,H-3],[12,H-3],[14,12],[24,12],[vx(12)-3,12]],'e');
 for(let x=vx(12);x<=vx(12);x++){t[12*W+x]='r';t[13*W+x]='r'}
 sc.objs.push({k:'ponto',x:2,y:H-4,w:1,h:1,act:1});
 sc.labels=[['VEREDA',30,2.6],['ÔNIBUS',2.5,H-5.9]];sc.quente=1;
 return prepararCena(sc,rng,{especies:ZONAS.cerrado.esp,inicio:[[3,H-3],[4,H-3]],
  lugar:(sp,x,y)=>sp==='buriti'?t[y*W+x]==='v':t[y*W+x]!=='v',
  decos:[['cupim',1,1,26,ch=>ch==='c'],['arbusto',1,1,70,ch=>ch==='c'||ch==='e'],['pedra',1,1,12,ch=>ch!=='v'],['taboa',1,1,10,ch=>ch==='v']],
  perigos:[['lavape',8,ch=>ch==='c'||ch==='e']]});
}
function buildCaatinga(){
 const W=44,H=28,sc=novaCena('caatinga',W,H,'k'),t=sc.t,rng=mulberry(20261204);
 for(let y=1;y<H-1;y++)for(let x=1;x<W-1;x++){const v=Math.sin(x*.3+1)+Math.sin(y*.4)+(H2(x,y)%100)/150;if(v>1.3)t[y*W+x]='j';else if(H2(x*5,y*3)%37===0)t[y*W+x]='e'}
 caminho(sc,[[3,H-3],[14,H-3],[16,10],[34,10],[36,4]],'e');
 sc.objs.push({k:'ponto',x:2,y:H-4,w:1,h:1,act:1});
 sc.labels=[['LAJEDO',30,5.6],['ÔNIBUS',2.5,H-5.9]];sc.quente=1;
 return prepararCena(sc,rng,{especies:ZONAS.caatinga.esp,inicio:[[3,H-3],[4,H-3]],
  lugar:(sp,x,y)=>t[y*W+x]!=='j',
  decos:[['cacto',1,1,40,ch=>ch!=='j'],['macambira',1,1,40],['arbusto',1,1,40,ch=>ch==='k'],['pedra',1,1,30]],
  perigos:[['xique',10,ch=>ch==='k']]});
}
SCN.restinga=buildRestinga();SCN.primaria=buildPrimaria();SCN.cerrado=buildCerrado();SCN.caatinga=buildCaatinga();

/* ---------- caminhos entre as regiões ---------- */
function visitarZona(z){if(!G.zonas)G.zonas={};if(!G.zonas[z]){G.zonas[z]=G.dia+1;const nv=ZONAS[z].esp?ZONAS[z].esp.filter(s=>NOVAS.includes(s)):[];log(`Descobriu a região: ${ZONAS[z].nome}.`,'good');ganhaXP(20);
  toast(`Nova região: ${ZONAS[z].nome}! ${nv.length?`Espécies novas: ${nv.map(s=>SP[s].nome).join(', ')}.`:''}`,6000);sfx('nivel')}}
function bloqueada(z,volta){if(zonaAberta(z))return false;toast(`${ZONAS[z].nome}: você ainda não conhece o caminho. Abre no nível ${ZONAS[z].nv}.`,3500);volta();return true}
function irZona(z,x,y,dir){entrarCena(z,x,y);if(dir)G.dir=dir;if(ZONAS[z])visitarZona(z)}
SCN.restinga.saidas=[{teste:(x)=>x>SCN.restinga.W-.55,ir:()=>{irZona('viveiro',1.4,7.6,'right')}}];
SCN.primaria.saidas=[{teste:(x)=>x<.5,ir:()=>{irZona('mata',SCN.mata.W-1.5,14.6,'left')}}];
SCN.mata.saidas=[{teste:(x)=>x>SCN.mata.W-.55,ir:()=>{if(bloqueada('primaria',()=>{G.px=SCN.mata.W-1.4;G.dir='left'}))return;irZona('primaria',1.4,15.6,'right')}}];
SCN.viveiro.saidas=[{teste:(x)=>x<.45,ir:()=>{if(bloqueada('restinga',()=>{G.px=1.2;G.dir='right'}))return;irZona('restinga',SCN.restinga.W-1.5,13.6,'left')}}];
// Mata secundária: abre a saída leste para a mata primária
(function(){const m=SCN.mata,W=m.W;for(const y of [13,14])m.t[y*W+W-1]='p';m.labels.push(['MATA PRIMÁRIA ►',W-5.4,12.6]);m.recalc()})();

/* ---------- ônibus ---------- */
function abrirOnibus(){
 const aqui=ZONAS[scene.nome]&&ZONAS[scene.nome].onibus;
 if(aqui)return sheet('Ponto de ônibus',`<p>O ônibus da tarde volta para a cidade, perto do viveiro. A passagem de volta já está paga.</p>`,[{t:'Voltar para o viveiro',cls:'y',f:()=>{fecharSheet();irZona('viveiro',PONTO_VIV.x+.5,PONTO_VIV.y+1.6,'down');toast('De volta ao viveiro.')}}]);
 const ops=ZONA_ORDEM.filter(z=>ZONAS[z].onibus);
 SHEETFN.bus=ds=>{const z=ds.z,Z=ZONAS[z];if(!zonaAberta(z)||G.din<Z.onibus)return;if(!cansa(10))return;gastar(Z.onibus);log(`Viajou de ônibus para: ${Z.nome} (${brl(Z.onibus)}).`);fecharSheet();const p=SCN[z].objs.find(o=>o.k==='ponto');irZona(z,p.x+1.6,p.y+1.6,'right')};
 sheet('Ponto de ônibus',`<p class="sm">Linhas intermunicipais para outras regiões. A viagem cansa (−10 de energia) e o preço inclui a volta.</p><div class="grid">${ops.map(z=>{const Z=ZONAS[z],ab=zonaAberta(z);
  return `<div class="card"><h3>${Z.nome}</h3><p class="sm">${Z.txt}</p>${ab?`<button class="y" data-fn="bus" data-z="${z}" ${G.din<Z.onibus?'disabled':''}>Viajar · ${brl(Z.onibus)}</button>`:`<span class="tag">Abre no nível ${Z.nv}</span>`}</div>`}).join('')}</div>`);
}
function drawPonto(c,o){const X=o.x*TS,Y=o.y*TS;comContorno(c,X+8,Y+15,cc=>{R(cc,'#5A5A5A',X+7,Y-14,2,29);R(cc,'#2A5AA8',X+1,Y-18,14,9);R(cc,'#FFFFFF',X+3,Y-16,10,1);R(cc,'#FFFFFF',X+3,Y-13,7,1);R(cc,'#F2C230',X+12,Y-13,2,2)},'#1A1A1A')}

/* ---------- bichos das regiões novas (reaproveitam os desenhos existentes) ---------- */
Object.assign(BICHOS.bemtevi.cenas,{restinga:2,cerrado:1,caatinga:1});Object.assign(BICHOS.queroquero.cenas,{restinga:1,cerrado:2});
Object.assign(BICHOS.tucano.cenas,{primaria:3});Object.assign(BICHOS.sagui.cenas,{primaria:2,caatinga:1});Object.assign(BICHOS.quati.cenas,{primaria:2});
Object.assign(BICHOS.capivara.cenas,{restinga:2,cerrado:1});Object.assign(BICHOS.tatu.cenas,{cerrado:2,caatinga:2});Object.assign(BICHOS.morpho.cenas,{primaria:3});
Object.assign(BICHOS.coral.cenas,{primaria:1});Object.assign(BICHOS.saira.cenas,{primaria:2});Object.assign(BICHOS.sanhaco.cenas,{restinga:1});Object.assign(BICHOS.sabia.cenas,{restinga:1});

/* ---------- sombra da mata fechada ---------- */
function drawSombra(t){if(!scene.sombra)return;ctx.fillStyle='rgba(10,30,15,.28)';ctx.fillRect(0,0,VW,VH);
 for(let i=0;i<7;i++){const x=((H(i,3)%997)/997*VW+t*3*(i%2?1:-1))%VW,y=(H(i,7)%991)/991*VH;ctx.fillStyle='rgba(255,250,200,.07)';ctx.beginPath();ctx.ellipse(x,y,26+(i%3)*10,12+(i%2)*6,0,0,Math.PI*2);ctx.fill()}}
