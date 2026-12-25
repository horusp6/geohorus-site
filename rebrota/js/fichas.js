"use strict";
/* ---------- "Olhar com detalhe": fichas em primeira pessoa (versão 1.6.0) ----------
   Toda planta, flor, fungo, bicho, inseto e pet tem uma ficha: uma cena estilizada em primeira pessoa com
   etiquetas numeradas apontando cada característica (copa, folha, flor, fruto, semente, casca; cabeça,
   corpo, rastro...) e curiosidades. Abre pelo botão "?" / tecla I perto do ser vivo, pela lupa equipada
   ou pelo botão "Olhar com detalhe" nas informações da espécie. */
const PORTE={arbusto:'Arbusto ou arvoreta de 2 a 5 m',copa:'Árvore de 6 a 15 m, copa arredondada',alta:'Árvore alta, de 15 a 25 m',emergente:'Árvore emergente, de 30 a 50 m, acima das outras copas',palmeira:'Palmeira de 8 a 25 m',torta:'Árvore baixa e tortuosa do Cerrado, de 4 a 8 m',seca:'Árvore de 5 a 10 m que perde as folhas na seca',orig:'Árvore de 10 a 25 m'};
const FOLHA_TXT={simples:'Folha simples: uma lâmina só, com um pecíolo',pinada:'Composta pinada: folíolos em pares ao longo de um eixo, como uma pena',bipinada:'Bipinada: o eixo se divide duas vezes, com folíolos miudinhos',palmada:'Composta palmada: folíolos saindo de um ponto, como os dedos da mão',trifoliolada:'Trifoliolada: três folíolos',bifoliolada:'Bifoliolada: só dois folíolos, como um par de asas',lobada:'Grande, redonda e lobada, como um guarda-chuva',acicular:'Acicular: folhas duras e pontudas como agulhas',palmeira:'Folha de palmeira: enorme, em pena ou em leque'};
const FLOR_TIPO={ipe:'tubo',piuva:'tubo',ipebranco:'tubo',caixeta:'tubo',jacaranda:'tubo',jenipapo:'tubo',mulungu:'legume',corticeira:'legume',paubrasil:'legume',guapuruvu:'legume',pauferro:'legume',catingueira:'legume',cumaru:'legume',sumauma:'estrela',sapucaia:'estrela',pequi:'pincel',
 pitanga:'pincel',grumixama:'pincel',araca:'pincel',cagaita:'pincel',uvaia:'pincel',cambuci:'pincel',jabuticaba:'pincel',gabiroba:'pincel',goiabaserrana:'pincel',inga:'pincel',timbauva:'pincel',angico:'pincel',barbatimao:'espiga',paujacare:'espiga',mangaba:'estrela',caju:'estrela',cedro:'estrela',araucaria:'cone',jucara:'cacho',jeriva:'cacho',buriti:'cacho',acai:'cacho',caranda:'cacho',acuri:'cacho',butia:'cacho',novateiro:'espiga',cambara:'espiga',castanha:'estrela',seringueira:'estrela'};
const TRONCO_COR={embauba:'#D8D8CC',guapuruvu:'#B8AE98',jucara:'#8A8A78',jeriva:'#8A8A78',acai:'#6A5A48',buriti:'#8A8A78',caranda:'#7A7468',acuri:'#7A6A58',butia:'#6A6050',paumulato:'#8A9A5A',imburana:'#B87A50',pauferro:'#9A9A8A',mulungu:'#8A7A5A',umbu:'#9A9A8A',catingueira:'#A8A898',sumauma:'#8A9A80',jequitiba:'#9A6A4A',bicuiba:'#8A4A3A',pequi:'#6A6A60',cagaita:'#6A5A4A',castanha:'#5A4A3A'};
const casca=s=>CASCA[s]||'Marrom, rugosa';
const ESTILO_CASCA=s=>{const t=casca(s).toLowerCase();if(/anel/.test(t))return 'anel';if(/crista/.test(t))return 'crista';if(/espinho/.test(t))return 'espinho';if(/lisa|polid|brilh/.test(t))return 'lisa';if(/placa|descam|lâmina|malhad|tiras/.test(t))return 'placa';return 'fissura'};

/* ===== desenhos grandes ===== */
function folhaGrande(c,x,y,tipo,cor,s=24,t=0){const dk=tom(cor,.7),lt=tom(cor,1.3),ell=(cx,cy,rw,rh,col)=>blob(c,cx,cy,rw,rh,col);
 if(tipo==='simples'||tipo==='lobada'){ell(x,y,Math.round(s*.4),Math.round(s*.6),dk);ell(x-1,y-1,Math.round(s*.36),Math.round(s*.56),cor);R(c,dk,x,y-Math.round(s*.55),1,Math.round(s*1.1));for(let k=-3;k<=3;k++){const yy=y+k*Math.round(s*.14);R(c,dk,x,yy,Math.round(s*.3),1);R(c,dk,x-Math.round(s*.3),yy+1,Math.round(s*.3),1)}R(c,'#6B4A32',x,y+Math.round(s*.55),1,Math.round(s*.3));if(tipo==='lobada'){for(let k=0;k<7;k++){const a=-Math.PI+k*Math.PI/6;R(c,'#F4EFE0',x+Math.round(Math.cos(a)*s*.42),y+Math.round(Math.sin(a)*s*.6),2,2)}}return}
 if(tipo==='pinada'||tipo==='bipinada'){R(c,'#6B4A32',x,y-s/2|0,1,s);const n=tipo==='bipinada'?7:5,st=s/n;for(let k=0;k<n;k++){const yy=Math.round(y-s/2+k*st+2);if(tipo==='bipinada'){R(c,dk,x-Math.round(s*.4),yy,Math.round(s*.4),1);R(c,dk,x+1,yy+2,Math.round(s*.4),1);for(let j=0;j<6;j++){R(c,cor,x-Math.round(s*.4)+j*2,yy-1,1,1);R(c,cor,x+2+j*2,yy+1,1,1)}}else{ell(x-Math.round(s*.22),yy,Math.round(s*.2),2,cor);ell(x+Math.round(s*.22),yy+2,Math.round(s*.2),2,cor);R(c,lt,x-Math.round(s*.3),yy,2,1)}}return}
 if(tipo==='palmada'||tipo==='trifoliolada'){const n=tipo==='palmada'?5:3;for(let k=0;k<n;k++){const a=-Math.PI/2+(k-(n-1)/2)*(tipo==='palmada'?.55:.7),ex=x+Math.round(Math.cos(a)*s*.45),ey=y+Math.round(Math.sin(a)*s*.45);ell(ex,ey,Math.round(s*.14),Math.round(s*.3),dk);ell(ex,ey-1,Math.round(s*.12),Math.round(s*.27),cor);R(c,dk,ex,ey-Math.round(s*.25),1,Math.round(s*.5))}R(c,'#6B4A32',x,y,1,Math.round(s*.45));return}
 if(tipo==='bifoliolada'){for(const dx of [-1,1]){ell(x+dx*Math.round(s*.24),y,Math.round(s*.2),Math.round(s*.4),dk);ell(x+dx*Math.round(s*.24),y-1,Math.round(s*.17),Math.round(s*.36),cor)}R(c,'#6B4A32',x,y+Math.round(s*.4),1,Math.round(s*.3));return}
 if(tipo==='acicular'){R(c,'#6B4A32',x,y-s/2|0,2,s);for(let k=0;k<8;k++){const yy=y-s/2+k*s/8|0;R(c,k%2?cor:dk,x-Math.round(s*.3),yy,Math.round(s*.3),2);R(c,k%2?dk:cor,x+2,yy+2,Math.round(s*.3),2)}return}
 if(tipo==='palmeira'){R(c,'#8A8A78',x-Math.round(s*.5),y+Math.round(s*.4),s,2);for(let k=0;k<9;k++){const xx=x-Math.round(s*.5)+k*Math.round(s/8);R(c,k%2?cor:dk,xx,y-Math.round(s*.4)+(k%3),1,Math.round(s*.8))}}}
function florGrande(c,x,y,tipo,cor,t=0){const lt=tom(cor,1.3),dk=tom(cor,.75);
 if(tipo==='tubo'){for(let k=0;k<3;k++){const a=-.9+k*.9,ex=x+Math.round(Math.cos(a)*10),ey=y+Math.round(Math.sin(a)*6);R(c,dk,x,y+2,1,1);c.save();c.translate(ex,ey);c.rotate(a);R(c,dk,-2,-3,12,6);R(c,cor,-2,-2,11,4);R(c,lt,0,-2,8,1);blob(c,9,0,3,4,cor);R(c,'#F2C230',8,-1,2,2);c.restore()}R(c,'#5A3414',x-1,y+6,2,8);return}
 if(tipo==='pincel'){R(c,'#5A3414',x,y+6,1,8);blob(c,x,y+5,4,2,'#8AB040');for(let k=0;k<16;k++){const a=-Math.PI*1.1+k*Math.PI*1.2/15,L=9+(k%3)*2;R(c,k%2?lt:cor,x+Math.round(Math.cos(a)*L*.3),y+Math.round(Math.sin(a)*L*.3),1,1);R(c,k%2?lt:cor,x+Math.round(Math.cos(a)*L),y+Math.round(Math.sin(a)*L),2,2);R(c,'#F2C230',x+Math.round(Math.cos(a)*L)+1,y+Math.round(Math.sin(a)*L),1,1)}return}
 if(tipo==='legume'){blob(c,x,y-5,7,5,cor);blob(c,x-1,y-6,5,3,lt);blob(c,x-5,y+1,4,3,dk);blob(c,x+5,y+1,4,3,dk);blob(c,x,y+3,3,4,cor);R(c,'#F2C230',x-1,y+1,2,2);R(c,'#5A3414',x,y+7,1,7);return}
 if(tipo==='espiga'){R(c,'#5A3414',x,y-8,1,20);for(let k=0;k<12;k++){const yy=y-8+k*1.5|0,w=4+(k%3);R(c,k%2?cor:lt,x-w,yy,w,1);R(c,k%2?lt:cor,x+1,yy+1,w,1)}return}
 if(tipo==='cacho'){R(c,'#8A6A3A',x,y-10,1,10);for(let k=0;k<5;k++){R(c,'#8A6A3A',x,y-2+k*2,1,1);for(let j=0;j<7;j++){R(c,j%2?cor:lt,x-6+j*2+(k%2),y+k*3-(j%2),2,2)}}return}
 if(tipo==='cone'){for(let k=0;k<9;k++){const yy=y-10+k*2,w=3+Math.min(k,8-k);for(let j=-w;j<=w;j+=2)R(c,(j+k)%4?'#7A5A2A':'#A87A3A',x+j,yy,2,2)}R(c,'#4A3A1A',x,y+8,1,4);return}
 // estrela (5 pétalas)
 for(let k=0;k<5;k++){const a=-Math.PI/2+k*Math.PI*2/5;blob(c,x+Math.round(Math.cos(a)*6),y+Math.round(Math.sin(a)*6),4,3,dk);blob(c,x+Math.round(Math.cos(a)*6),y+Math.round(Math.sin(a)*6)-1,3,2,cor)}R(c,'#F2C230',x-1,y-1,3,3);R(c,'#5A3414',x,y+8,1,7)}
function cascaGrande(c,x,y,w,h,s){const est=ESTILO_CASCA(s),base=TRONCO_COR[s]||'#6B4A32',dk=tom(base,.7),lt=tom(base,1.25),hh=(a,b)=>H(a*7+s.length,b*3);
 R(c,base,x,y,w,h);
 if(est==='fissura'){for(let i=0;i<w;i+=4+hh(i,1)%3){let xx=x+i;for(let j=0;j<h;j++){if(hh(i,j)%5===0)xx+=hh(j,i)%3-1;R(c,dk,Math.max(x,Math.min(x+w-1,xx)),y+j,1,1)}}for(let k=0;k<w*h/18;k++){const a=hh(k,9)%w,b=hh(k,4)%h;R(c,lt,x+a,y+b,1,2)}}
 else if(est==='placa'){for(let j=0;j<h;j+=6)for(let i=(j/6%2)*4;i<w;i+=9){R(c,hh(i,j)%3?lt:dk,x+i,y+j,8,5);R(c,dk,x+i,y+j+5,8,1);R(c,dk,x+i+8,y+j,1,6)}}
 else if(est==='anel'){for(let j=0;j<h;j+=5){R(c,dk,x,y+j,w,1);R(c,lt,x,y+j+1,w,1)}}
 else if(est==='lisa'){R(c,lt,x+2,y,2,h);for(let k=0;k<w*h/40;k++)R(c,dk,x+hh(k,3)%w,y+hh(k,8)%h,2,1)}
 else if(est==='espinho'){for(let k=0;k<w*h/30;k++){const a=x+hh(k,5)%(w-3),b=y+hh(k,2)%(h-4);R(c,dk,a,b,3,2);R(c,'#E8E0C0',a+1,b-2,1,2)}}
 else if(est==='crista'){for(let i=2;i<w;i+=7){R(c,lt,x+i,y,2,h);R(c,dk,x+i+2,y,1,h);R(c,dk,x+i-1,y,1,h)}}}
function arvoreGrande(c,sp,t,x0=0,W=190,gy=182){const d=SP[sp],forma=d.forma||'orig',tipo=(FOLHA[sp]||['simples'])[0],cor=(FOLHA[sp]||['','#3E8A44'])[1],dk=tom(cor,.68),lt=tom(cor,1.3),tr=TRONCO_COR[sp]||'#6B4A32',trd=tom(tr,.7),trl=tom(tr,1.25);
 const cx=x0+Math.round(W*.5),F=Math.sin(t*1.2)*1.5,est='normal',nua=false,temFl=!!FLOR[sp],temFr=true;
 // céu, chão, raízes
 const g=c.createLinearGradient(0,0,0,gy);g.addColorStop(0,'#9ACFEA');g.addColorStop(1,'#D8ECF4');c.fillStyle=g;c.fillRect(x0,0,W,gy);R(c,'#5A8A3A',x0,gy,W,200-gy);R(c,'#4A7A2A',x0,gy,W,2);
 for(let k=0;k<7;k++){const r=k-3;R(c,'#7A5A3A',cx+r*5-1,gy-2+Math.abs(r),3,4-Math.abs(r)>0?4-Math.abs(r):1)}
 if(forma==='palmeira'){const h=100,leque=['buriti','caranda'].includes(sp);R(c,trd,cx-5,gy-h,10,h);R(c,tr,cx-4,gy-h,7,h);R(c,trl,cx-3,gy-h,2,h);for(let j=gy-h+6;j<gy;j+=7)R(c,trd,cx-5,j,10,1);
  const n=leque?9:11;for(let k=0;k<n;k++){const a=-Math.PI*1.1+k*Math.PI*1.2/(n-1),L=leque?34:52;c.save();c.translate(cx,gy-h+2);c.rotate(a+F*.02);if(leque){for(let r=0;r<L;r++)R(c,r%4?cor:lt,r,-1,1,2)}else{R(c,trd,0,-1,L,2);for(let r=4;r<L;r+=3){R(c,r%6?cor:dk,r,-9+(r%2),1,8);R(c,r%6?dk:cor,r,1,1,8)}}c.restore()}
  if(temFr){R(c,'#8A6A3A',cx-2,gy-h+4,3,22);for(let k=0;k<30;k++)R(c,d.fr,cx-8+(k*7)%16,gy-h+8+(k*5)%22,3,3)}}
 else{const alto=forma==='emergente'||forma==='alta',h=forma==='arbusto'?30:forma==='torta'?48:alto?110:forma==='seca'?62:86,tw=forma==='emergente'?16:alto?11:forma==='arbusto'?4:8;
  // tronco
  if(forma==='torta'){let x=cx,y=gy;for(let s=0;s<h;s+=6){const dx=Math.round(Math.sin(s*.5+sp.length)*4);R(c,trd,x+dx-tw/2|0,y-s-6,tw,7);R(c,tr,x+dx-tw/2+1|0,y-s-6,tw-2,7);x+=dx*.3}}
  else{R(c,trd,cx-tw/2|0,gy-h,tw,h);R(c,tr,cx-tw/2+1|0,gy-h,tw-2,h);R(c,trl,cx-tw/2+1|0,gy-h,2,h);if(forma==='emergente')for(const s of [-1,1]){c.fillStyle=trd;c.beginPath();c.moveTo(cx+s*tw/2,gy);c.lineTo(cx+s*(tw/2+22),gy);c.lineTo(cx+s*tw/2,gy-40);c.fill()}}
  const estC=ESTILO_CASCA(sp);for(let j=gy-h+4;j<gy-2;j+=estC==='anel'?5:6){if(estC==='anel'||estC==='placa')R(c,trd,cx-tw/2+1|0,j,tw-2,1);else if(estC==='fissura'){R(c,trd,cx-tw/2+2+(j%4)|0,j,1,5)}else if(estC==='crista'){R(c,trl,cx-1,j,1,4);R(c,trd,cx+2,j,1,4)}else if(estC==='espinho'&&j%12<6)R(c,'#E8E0C0',cx+tw/2-1,j,2,1)}
  // galhos
  const topo=gy-h,galhos=[];const ng=forma==='arbusto'?3:5;for(let k=0;k<ng;k++){const a=-Math.PI*.3-k*Math.PI*.45/(ng-1)-(k%2?.15:0),ya=topo+(forma==='arbusto'?4:10+k*9),L=forma==='arbusto'?14:alto?34:26,lado=k%2?1:-1;
   let x=cx,y=ya;c.fillStyle=trd;for(let s=0;s<L;s++){x+=Math.cos(a)*lado;y+=Math.sin(a)*.8;R(c,s%7===0?trl:trd,Math.round(x)-1,Math.round(y),Math.max(1,3-s/12|0),2)}galhos.push([Math.round(x),Math.round(y)])}
  // copa: tufos por galho + copa central
  if(!nua){const tufos=galhos.concat([[cx,topo-6],[cx-10,topo+2],[cx+10,topo+2]]);const rw=forma==='arbusto'?14:alto?28:22,rh=forma==='arbusto'?10:alto?18:14;
   if(forma!=='arbusto')copa(c,cx,topo-4,rw,rh,cor,dk,lt);
   for(const [gx,gy2] of tufos){const s=forma==='arbusto'?8:12;copa(c,gx+Math.round(F*.4),gy2-4,s,Math.round(s*.65),cor,dk,lt);
    // textura de folha nos tufos
    for(let k=0;k<5;k++){const hh=H(gx*3+k,gy2+k*7);const lx=gx-s+hh%(s*2),ly=gy2-4-Math.round(s*.6)+(hh>>4)%Math.round(s*1.2);folhaGrande(c,lx,ly,tipo==='palmeira'?'simples':tipo,k%2?lt:cor,tipo==='bipinada'?7:5)}}
   if(temFl){const fc=FLOR[sp].cor,ft=FLOR_TIPO[sp]||'estrela';for(const [gx,gy2] of tufos.slice(0,6)){if(ft==='tubo'||ft==='legume'||ft==='pincel')florGrande(c,gx+4,gy2-10,ft,fc);else for(let k=0;k<6;k++)R(c,k%2?tom(fc,1.2):fc,gx-8+(k*5)%17,gy2-12+(k*3)%9,2,2)}}
   if(temFr)for(const [gx,gy2] of tufos.slice(0,5)){c.save();c.translate(gx-6,gy2-2);c.scale(1.5,1.5);drawFruto(c,0,0,sp,d.fr);c.restore()}}
  else{for(const [gx,gy2] of galhos){for(let k=0;k<4;k++)R(c,trd,gx+k*2-3,gy2-k*2,1,2)}if(est==='seca')for(let k=0;k<12;k++)R(c,['#C8963C','#D6782E'][k%2],cx-30+(k*11)%60,topo+(k*7)%40,2,1)}}
 // vento: folhas caindo
 for(let k=0;k<4;k++){const ph=(t*.4+k*.25)%1;R(c,'rgba(120,160,80,.7)',x0+20+(k*45)%(W-40)+Math.sin(t*2+k)*6|0,20+ph*(gy-30)|0,2,1)}}
function etiqueta(c,n,x,y,ax,ay){R(c,'#2A1A0C',x,y,1,1);c.strokeStyle='#F2C230';c.lineWidth=1;c.beginPath();c.moveTo(ax+.5,ay+.5);c.lineTo(x+.5,y+.5);c.stroke();R(c,'#2A1A0C',x-5,y-5,11,11);R(c,'#F2C230',x-4,y-4,9,9);c.font='8px Silkscreen, monospace';c.textAlign='center';c.fillStyle='#2A1A0C';c.fillText(String(n),x+.5,y+3)}
function circulo(c,x,y,r,fn,fundo='#F4EFD6'){c.save();c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.closePath();c.fillStyle=fundo;c.fill();c.clip();fn();c.restore();c.strokeStyle='#2A1A0C';c.lineWidth=2;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.stroke()}

/* ===== ficha de espécie de árvore ===== */
function fichaSp(sp){const d=SP[sp];if(!d)return;const tipo=(FOLHA[sp]||['simples'])[0],cor=(FOLHA[sp]||['','#3E8A44'])[1],ft=FLOR_TIPO[sp]||'estrela',fc=FLOR[sp]?FLOR[sp].cor:'#F4EFE0';
 const partes=[['Porte e copa',PORTE[d.forma||'orig']+(d.g==='P'?'. Pioneira: cresce rápido e gosta de sol.':'. Não pioneira: cresce devagar, à sombra quando jovem.')],
  ['Folha',d.folhaTxt||FOLHA_TXT[tipo]],
  ['Flor',FLOR[sp]?`Floresce em ${FLOR[sp].m.map(i=>MESL[i]).join(', ')}.`:(ft==='cone'?'A araucária não tem flor: tem pinhas (estróbilos) masculinas e femininas em árvores diferentes.':'Flores pequenas e discretas'+(ft==='pincel'?', brancas, cheias de estames como um pincel.':ft==='cacho'?', em cachos (inflorescência) entre as folhas.':'.'))],
  ['Fruto',`${d.fruto}. Maduro em ${d.frut.map(i=>MESL[i]).join(', ')}.`],
  ['Semente',`${COMP[d.comp]} ${d.dorm?'Dormência: '+d.dormTxt.toLowerCase()+'.':'Sem dormência.'} ${d.kg} por quilo.`],
  ['Casca',casca(sp)+'.']];
 const curio=(CURIO[sp]||[d.dica]);
 abrirFP(`${d.nome} (${d.ci})`,(c,t)=>{R(c,'#F4EFD6',0,0,320,200);arvoreGrande(c,sp,t);
  R(c,'#E8D8B0',190,0,130,200);R(c,'#2A1A0C',190,0,2,200);
  circulo(c,222,34,24,()=>folhaGrande(c,222,34,tipo,cor,30,t),'#E0EAD0');
  circulo(c,282,34,24,()=>{if(ft==='cacho'||ft==='cone'||FLOR[sp]||['pincel','tubo','legume','espiga','estrela'].includes(ft))florGrande(c,282,32,ft,fc,t);else R(c,'#C8C8B0',270,30,24,8)},'#F8F0E0');
  circulo(c,222,96,24,()=>{c.save();c.translate(207,81);c.scale(3,3);drawFruto(c,0,0,sp,d.fr);c.restore()},'#E8E0C8');
  circulo(c,282,96,24,()=>{c.save();c.translate(265,78);c.scale(3,3);drawSemente(c,0,0,sp);c.restore()},'#E8E0C8');
  circulo(c,252,158,30,()=>cascaGrande(c,222,128,60,60,sp),'#8A6A4A');
  const gy=182,h=d.forma==='palmeira'?100:d.forma==='arbusto'?30:d.forma==='torta'?48:['alta','emergente'].includes(d.forma)?110:86;
  etiqueta(c,1,95,Math.max(14,gy-h-16),95,gy-h+6);etiqueta(c,2,222,8,222,12);etiqueta(c,3,282,8,282,12);etiqueta(c,4,222,70,222,74);etiqueta(c,5,282,70,282,74);etiqueta(c,6,252,122,252,130);etiqueta(c,7,95,gy-30,95,gy-h*.45|0);
  c.font='8px Silkscreen, monospace';c.textAlign='center';c.fillStyle='#2A1A0C';c.fillText('folha',222,66);c.fillText('flor',282,66);c.fillText('fruto',222,126);c.fillText('semente',282,126);c.fillText('casca',252,196)},
 [['curio','Curiosidades'],['mais','Dados do viveiro']]);
 const info=document.getElementById('fpinfo');const lista=`<ol class="fich">${partes.map(([n,t])=>`<li><b>${n}:</b> ${t}</li>`).join('')}<li><b>Tronco:</b> ${casca(sp).toLowerCase()}.</li></ol>`;info.innerHTML=lista;
 FP.acao=k=>{if(k==='curio')info.innerHTML=`<h3>Curiosidades</h3><ul class="fich">${curio.map(x=>`<li>${x}</li>`).join('')}<li>${d.dica}</li></ul>`;else if(k==='mais'){fecharFP();infoSp(sp)}};
 G.fichasVistas=G.fichasVistas||{};if(!G.fichasVistas['sp:'+sp]){G.fichasVistas['sp:'+sp]=1;ganhaXP(2)}}

/* ===== fichas de flores e fungos ===== */
function fichaFlor(k){const F=FLORES[k];if(!F)return;
 abrirFP(`${F.n} (${F.ci})`,(c,t)=>{const g=c.createLinearGradient(0,0,0,200);g.addColorStop(0,'#A8D8E8');g.addColorStop(1,'#5A8A3A');c.fillStyle=g;c.fillRect(0,0,320,200);R(c,'#4A7A2A',0,170,320,30);
  c.save();c.translate(60,80);c.scale(4,4);desenhaFlor(c,k,0,0,t,true);c.restore();
  R(c,'#E8D8B0',190,0,130,200);R(c,'#2A1A0C',190,0,2,200);circulo(c,252,50,30,()=>{for(let i=0;i<6;i++){const a=i/6*Math.PI*2;blob(c,252+Math.round(Math.cos(a)*12),50+Math.round(Math.sin(a)*12),8,5,tom(F.cor,.8));blob(c,252+Math.round(Math.cos(a)*12),49+Math.round(Math.sin(a)*12),6,4,F.cor)}R(c,'#F2C230',249,47,6,6)},'#F8F0E0');
  circulo(c,252,130,30,()=>{R(c,'#6A4A2A',222,120,60,40);for(let i=0;i<5;i++){R(c,'#C8B890',232+i*8,118,1,16);R(c,'#4E9A3C',240,100,2,22);R(c,'#4E9A3C',236,104,4,2)}},'#8A6A4A');
  etiqueta(c,1,80,36,80,56);etiqueta(c,2,252,10,252,20);etiqueta(c,3,252,94,252,100);etiqueta(c,4,120,150,96,130);
  c.font='8px Silkscreen, monospace';c.textAlign='center';c.fillStyle='#2A1A0C';c.fillText('flor de perto',252,88);c.fillText('raiz e touceira',252,168)},[['curio','Curiosidades']]);
 const info=document.getElementById('fpinfo');info.innerHTML=`<ol class="fich"><li><b>Planta:</b> ${F.t}</li><li><b>Flor:</b> pétalas ${F.cor==='#FFFFFF'?'brancas':'coloridas'} que atraem polinizadores (abelhas, borboletas e beija-flores).</li><li><b>Raiz e touceira:</b> a planta cresce em touceira; dividir a touceira é o jeito de fazer mudas novas.</li><li><b>Folhas:</b> ${k==='avenca'||k==='xaxim'?'frondes de samambaia, que soltam esporos por baixo (sem flor de verdade).':'saem da base, em roseta ou ao longo da haste.'}</li></ol>${F.protegida?'<p class="aviso">Espécie protegida: não pode ser coletada para venda, só observada e registrada no herbário.</p>':''}`;
 FP.acao=()=>{info.innerHTML=`<ul class="fich"><li>${F.t}</li><li>Nome científico: <i>${F.ci}</i>.</li><li>Onde vive: ${F.zonas.map(z=>nomeCena(z)).join(', ')}.</li></ul>`}}
function fungoGrande(c,k,x,y,s,t){const Fg=FUNGOS[k],cor=Fg.cor,dk=tom(cor,.7),lt=tom(cor,1.3);
 if(Fg.forma==='prato'){R(c,'#6A4A2A',x-s,y,s*2,Math.round(s*.6));for(let k2=0;k2<4;k2++){const yy=y-k2*6;blob(c,x,yy,s-k2*3,Math.round(s*.35),dk);blob(c,x-1,yy-1,s-k2*3-2,Math.round(s*.3),k2%2?cor:lt)}}
 else if(Fg.forma==='chapeu'){R(c,'#E8E0C0',x-3,y-s*.2|0,6,s*1.2|0);R(c,'#C8C0A0',x+1,y-s*.2|0,2,s*1.2|0);blob(c,x,y-s*.3|0,s,Math.round(s*.55),dk);blob(c,x,y-s*.35|0,s-2,Math.round(s*.5),cor);blob(c,x-s*.3|0,y-s*.5|0,Math.round(s*.3),Math.round(s*.2),lt);for(let i=-s+3;i<s-2;i+=4)R(c,dk,x+i,y-s*.05|0,1,3);if(Fg.noite){c.fillStyle='rgba(180,255,200,.25)';c.beginPath();c.arc(x,y,s*1.6+Math.sin(t*3)*3,0,Math.PI*2);c.fill()}}
 else if(Fg.forma==='estrela'){for(let i=0;i<7;i++){const a=i/7*Math.PI*2;c.fillStyle=dk;c.beginPath();c.moveTo(x,y);c.lineTo(x+Math.cos(a-.3)*s,y+Math.sin(a-.3)*s*.6);c.lineTo(x+Math.cos(a+.3)*s,y+Math.sin(a+.3)*s*.6);c.fill()}blob(c,x,y-2,Math.round(s*.45),Math.round(s*.35),'#B8A880');blob(c,x,y-4,Math.round(s*.4),Math.round(s*.3),'#D8C8A0');R(c,'#5A4A3A',x-1,y-7,2,2)}
 else if(Fg.forma==='orelha'){R(c,'#6A4A2A',x-s,y,s*2,Math.round(s*.6));for(let i=0;i<3;i++){blob(c,x-s*.5+i*s*.5|0,y-6-i*3,Math.round(s*.5),Math.round(s*.4),dk);blob(c,x-s*.5+i*s*.5+1|0,y-7-i*3,Math.round(s*.4),Math.round(s*.3),cor);R(c,'rgba(255,255,255,.3)',x-s*.5+i*s*.5-2|0,y-9-i*3,3,2)}}
 else{R(c,'#6A4A2A',x-s,y,s*2,Math.round(s*.6));for(let i=0;i<5;i++){const xx=x-s+i*s*.5|0;c.fillStyle=i%2?cor:lt;c.beginPath();c.moveTo(xx,y);c.lineTo(xx-8,y-s*.8);c.lineTo(xx+8,y-s*.8);c.fill();for(let j=0;j<5;j++)R(c,dk,xx-6+j*3,y-s*.8|0,1,s*.7|0)}}}
function fichaFungo(k){const Fg=FUNGOS[k];if(!Fg)return;
 abrirFP(`${Fg.n} (${Fg.ci})`,(c,t)=>{R(c,Fg.noite?'#0A1A10':'#2A4A2A',0,0,320,200);for(let i=0;i<30;i++)R(c,Fg.noite?'#142A18':'#3A5A3A',(i*47)%320,(i*31)%200,3,2);R(c,'#4A3A2A',0,150,320,50);
  fungoGrande(c,k,95,140,44,t);
  R(c,'#E8D8B0',190,0,130,200);R(c,'#2A1A0C',190,0,2,200);
  circulo(c,252,50,30,()=>{R(c,'#F4EFE0',222,20,60,60);for(let i=0;i<9;i++)R(c,tom(Fg.cor,.7),226+i*6,24,2,52);if(Fg.forma==='prato'||Fg.forma==='leque')for(let i=0;i<40;i++)R(c,'#2A1A0C',224+(i*7)%56,22+(i*11)%56,2,2)},'#F8F0E0');
  circulo(c,252,130,30,()=>{R(c,'#5A4A3A',222,100,60,60);for(let i=0;i<14;i++){R(c,'#E8E0D0',226+i*4,104+(i%3)*2,1,52-(i%4)*6)}for(let i=0;i<20;i++)R(c,'#F8F0E0',224+(i*9)%56,104+(i*13)%52,2,1)},'#5A4A3A');
  etiqueta(c,1,95,70,95,96);etiqueta(c,2,252,10,252,20);etiqueta(c,3,252,92,252,100);etiqueta(c,4,150,170,120,152);
  c.font='8px Silkscreen, monospace';c.textAlign='center';c.fillStyle='#2A1A0C';c.fillText(Fg.forma==='chapeu'?'lâminas':'poros/esporos',252,88);c.fillText('micélio',252,168)},[['curio','Curiosidades']]);
 const info=document.getElementById('fpinfo');info.innerHTML=`<ol class="fich"><li><b>Corpo de frutificação:</b> ${Fg.t}</li><li><b>${Fg.forma==='chapeu'?'Lâminas':'Poros e esporos'}:</b> embaixo do chapéu ficam milhões de esporos, as "sementes" do fungo, levadas pelo vento e pela chuva.</li><li><b>Micélio:</b> a parte principal do fungo fica escondida na madeira ou no solo: uma rede de fios finíssimos que digere a matéria morta.</li><li><b>Onde:</b> ${Fg.onde.map(z=>nomeCena(z)).join(', ')}${Fg.noite?' (brilha à noite)':''}.</li></ol>`;
 FP.acao=()=>{info.innerHTML=`<ul class="fich"><li>${Fg.curio}</li><li>Fungos não são plantas nem animais: formam um reino próprio. Sem eles, nenhuma floresta se sustenta.</li></ul>`}}

/* ===== fichas de bichos, pets e perigos ===== */
const FICHA_BICHO={
 sagui:{ci:'Callithrix penicillata',partes:[['Tufos pretos','Os tufos de pelo nas orelhas dão o nome. Pesam só 300 g.'],['Dentes','Os incisivos longos roem a casca das árvores para beber a goma.'],['Cauda','Comprida e anelada, usada para equilíbrio: não é preênsil.'],['Mãos','Unhas em forma de garra para subir em troncos lisos.']],curio:['Vive em grupos familiares em que só uma fêmea tem filhotes e todos ajudam a cuidar.','Fora da área original, virou invasor e compete com outros saguis.'],onde:'Mata e viveiro'},
 coral:{ci:'Micrurus corallinus',partes:[['Anéis','Preto, branco e vermelho: cores de aviso (aposematismo). Na falsa-coral a ordem dos anéis é diferente.'],['Cabeça','Pequena, pouco distinta do corpo, com presas curtas e fixas na frente.'],['Veneno','Neurotóxico, muito potente, mas a cobra é tímida e morde pouco: fique longe e chame ajuda.']],curio:['Vive debaixo das folhas e da terra, comendo outras cobras e lagartos.','Acidente com coral é raro: a maioria acontece quando alguém pega a cobra.'],onde:'Mata',perigo:1},
 tucano:{ci:'Ramphastos toco',partes:[['Bico','Enorme, mas leve e oco por dentro; serve para alcançar frutos e para esfriar o corpo.'],['Olho','Com um anel de pele azul em volta.'],['Pés','Dois dedos para a frente e dois para trás, para se agarrar aos galhos.'],['Cauda','Rabo que dobra sobre as costas na hora de dormir.']],curio:['Engole o fruto inteiro e solta a semente longe: planta a floresta.','Come também ovos e filhotes de outras aves.'],onde:'Mata, Pantanal e Amazônia'},
 capivara:{ci:'Hydrochoerus hydrochaeris',partes:[['Olhos e narinas','No alto da cabeça, para ficar quase toda submersa.'],['Dentes','Roedor: os incisivos crescem a vida toda.'],['Patas','Dedos com membranas para nadar.'],['Pelo','Áspero e ralo; a pele seca rápido ao sair da água.']],curio:['O maior roedor do mundo: até 65 kg.','Vive em grupos à beira de rios e lagoas e come capim.'],onde:'Beira de rios'},
 tatu:{ci:'Dasypus novemcinctus',partes:[['Carapaça','Placas ósseas cobertas de pele: nove cintas móveis no meio.'],['Garras','Fortes, para cavar tocas e fuçar atrás de insetos.'],['Focinho','Comprido, com ótimo olfato; enxerga mal.'],['Rabo','Longo e com anéis.']],curio:['Sempre tem quatro filhotes gêmeos idênticos.','Revira o solo e espalha sementes e fungos.'],onde:'Mata e viveiro'},
 quati:{ci:'Nasua nasua',partes:[['Focinho','Alongado e flexível, para fuçar o chão.'],['Cauda','Anelada e levantada: sinal para o bando se achar no mato.'],['Garras','Sobe em árvores com facilidade.']],curio:['Fêmeas e filhotes andam em bandos de até 30; machos adultos ficam sozinhos.','Parente do guaxinim.'],onde:'Mata'},
 queroquero:{ci:'Vanellus chilensis',partes:[['Esporão','Um espinho na dobra da asa, usado para brigar.'],['Topete','Penas longas na nuca.'],['Pernas','Longas, para andar em campo aberto.'],['Grito','"Quero-quero!": alarme que avisa todos os bichos.']],curio:['Faz o ninho no chão e finge estar ferido para afastar quem chega perto.','Ave-símbolo do Rio Grande do Sul.'],onde:'Campos e viveiro'},
 bemtevi:{ci:'Pitangus sulphuratus',partes:[['Peito amarelo','Amarelo-vivo, com a cabeça listrada de preto e branco.'],['Bico','Forte, para caçar insetos no ar e até peixinhos.'],['Canto','Canta o próprio nome.']],curio:['Uma das aves mais comuns do Brasil: vive em cidade, campo e mata.','Come insetos, frutos e pequenos vertebrados.'],onde:'Em todo lugar'},
 sanhaco:{ci:'Thraupis sayaca',partes:[['Plumagem','Cinza-azulada, discreta.'],['Bico','Curto, de quem come frutos.']],curio:['Adora mamão e banana: aparece em comedouros.','Espalha sementes de muitas árvores nativas.'],onde:'Viveiro e comedouro'},
 saira:{ci:'Tangara seledon',partes:[['Cores','Sete cores: verde, azul, laranja, amarelo, preto...'],['Bico','Pequeno, para frutinhas e insetos.']],curio:['Vive no alto das árvores da Mata Atlântica.','Anda em bandos mistos com outras aves.'],onde:'Mata e comedouro'},
 sabia:{ci:'Turdus rufiventris',partes:[['Barriga laranja','Ferrugem, que dá o nome.'],['Canto','Melodioso, forte no fim do inverno e na primavera.'],['Pés','Caminha pelo chão atrás de minhocas.']],curio:['Ave-símbolo do Brasil.','Cantado por Gonçalves Dias na "Canção do Exílio".'],onde:'Viveiro, agrofloresta e mata'},
 morpho:{ci:'Morpho helenor',partes:[['Asas azuis','O azul não é pigmento: são escamas microscópicas que refletem a luz.'],['Asas por baixo','Marrons com "olhos", para se esconder quando pousa.'],['Probóscide','Tromba enrolada para sugar suco de frutas podres.']],curio:['Uma das maiores borboletas do Brasil: 12 cm.','Voa no meio da mata, raramente para em flores.'],onde:'Mata e viveiro',inseto:1},
 jararaca:{ci:'Bothrops jararaca',partes:[['Cabeça','Triangular, com a fosseta loreal (buraco que "vê" calor) entre o olho e a narina.'],['Escamas','Marrom com desenhos em V: camuflagem perfeita nas folhas secas.'],['Presas','Grandes e retráteis; o veneno destrói tecidos e atrapalha a coagulação.'],['Rabo','Vibra o rabo nas folhas quando se sente ameaçada.']],curio:['Causa a maioria dos acidentes com cobra no Brasil, mas só morde se pisarem nela.','Bota de cano alto e olhar onde pisa evitam quase tudo. Acidente: soro no hospital, sem torniquete.'],onde:'Mata',perigo:1},
 lavape:{ci:'Solenopsis saevissima',partes:[['Ferrão','Injeta veneno que arde como fogo (daí "lava-pés" e "formiga-de-fogo").'],['Formigueiro','Monte de terra solta, sem entrada visível.'],['Rainha','Pode viver 7 anos; o ninho tem centenas de milhares de operárias.']],curio:['Formiga nativa que se tornou praga nos Estados Unidos.','Sobe no pé e todas ferroam juntas, ao mesmo tempo.'],onde:'Campos, Cerrado e áreas abertas',perigo:1,inseto:1},
 jacare:{ci:'Caiman yacare',partes:[['Olhos','No alto da cabeça: fica quase todo debaixo da água.'],['Mandíbula','Dentes que aparecem mesmo com a boca fechada.'],['Cauda','Forte, para nadar; na terra anda devagar.']],curio:['O jacaré-do-pantanal esquenta o corpo no sol.','A temperatura do ninho decide o sexo dos filhotes.'],onde:'Pantanal e Amazônia',perigo:1},
 cachorro:{ci:'Canis familiaris',partes:[['Faro','Até 10 mil vezes melhor que o nosso.'],['Rabo','Abanar é sinal de alegria.'],['Patas','Suam pelas almofadas.']],curio:['O vira-lata caramelo é o cão mais brasileiro que existe.','Um cachorro no viveiro afasta bichos que comem mudas.'],onde:'Viveiro',pet:1},
 gato:{ci:'Felis catus',partes:[['Bigodes','Sentem o espaço no escuro.'],['Olhos','Enxergam com pouquíssima luz.'],['Garras','Retráteis, afiadas para subir e caçar.']],curio:['Gatos soltos caçam aves nativas: dentro de casa, todo mundo ganha.','Dormem até 16 horas por dia.'],onde:'Casa',pet:1},
 galinha:{ci:'Numida meleagris',partes:[['Pintas','Plumagem cinza cheia de bolinhas brancas.'],['Capacete','Crista óssea no alto da cabeça.'],['Grito','"Tô-fraco! Tô-fraco!"']],curio:['Veio da África; no Brasil é a galinha-d\'angola ou "capote".','Dá o alarme para o quintal inteiro quando vê um gavião.'],onde:'Viveiro',pet:1},
 pato:{ci:'Cairina moschata',partes:[['Carúnculas','Pele vermelha e enrugada na cara.'],['Pés','Membranas para nadar.'],['Penas','Oleosas, a água escorre.']],curio:['O pato-do-mato é a única ave doméstica domesticada na América do Sul.','Os indígenas já o criavam antes de 1500.'],onde:'Viveiro',pet:1},
 coelho:{ci:'Oryctolagus cuniculus',partes:[['Orelhas','Grandes: ouvem tudo e esfriam o corpo.'],['Dentes','Crescem a vida toda; precisam roer.'],['Patas','Traseiras longas para saltar.']],curio:['Não é roedor: é lagomorfo.','Come o próprio cocô mole para aproveitar melhor as fibras.'],onde:'Viveiro',pet:1},
 tartaruga:{ci:'Chelonoidis carbonarius',partes:[['Casco','Osso fundido às costelas; não dá para sair dele.'],['Patas','Fortes e sem membranas: é jabuti, de terra, não tartaruga.'],['Pescoço','Recolhe para dentro do casco.']],curio:['O jabuti-piranga pode viver mais de 50 anos.','Espalha sementes de frutos do Cerrado e da mata.'],onde:'Viveiro',pet:1},
 cabrita:{ci:'Capra hircus',partes:[['Chifres','Crescem a vida toda, nas fêmeas também.'],['Olhos','Pupila horizontal: enxerga quase tudo em volta.'],['Cascos','Sobe em pedra e cerca com facilidade.']],curio:['Come mato e capim: "roçadeira viva".','No sertão, a cabra sobrevive onde o boi não aguenta.'],onde:'Viveiro',pet:1},
 porquinho:{ci:'Cavia porcellus',partes:[['Dentes','De roedor, crescem sempre.'],['Vocalização','Assobia quando vê comida.']],curio:['Foi domesticado nos Andes há 7 mil anos.','Parente do preá, que vive solto no Brasil.'],onde:'Viveiro',pet:1}};
function fichaBicho(k,tipo){const Fb=FICHA_BICHO[k]||(typeof INSETOS!=='undefined'&&INSETOS[k]?{ci:INSETOS[k].ci,partes:INSETOS[k].partes,curio:INSETOS[k].curio,onde:INSETOS[k].onde,inseto:1}:null);if(!Fb)return false;
 const nome=BICHOS[k]?BICHOS[k].nome:ITEM[k]?ITEM[k].n:typeof INSETOS!=='undefined'&&INSETOS[k]?INSETOS[k].n:typeof PEIXES!=='undefined'&&PEIXES[k]?PEIXES[k].n:k==='jararaca'?'Jararaca':k==='lavape'?'Formiga lava-pés':k==='jacare'?'Jacaré-do-pantanal':k;
 abrirFP(`${nome} (${Fb.ci})`,(c,t)=>{const noite=G&&G.hora>=18.5*60;const peixe=typeof PEIXES!=='undefined'&&PEIXES[k];const g=c.createLinearGradient(0,0,0,200);g.addColorStop(0,peixe?'#5AA8D8':noite?'#1A2A3A':'#9ACFEA');g.addColorStop(1,peixe?'#1E5A88':noite?'#2A4A2A':'#8AC870');c.fillStyle=g;c.fillRect(0,0,320,200);if(peixe){R(c,'#C8B080',0,170,320,30)}else{R(c,'#4A7A2A',0,160,320,40);for(let i=0;i<8;i++){blob(c,20+i*44,150-(i%3)*10,18,12,'#2E6A2E');R(c,'#5A3A22',19+i*44,150-(i%3)*10,3,14)}}
  c.save();c.translate(95,150);c.scale(4,4);c.imageSmoothingEnabled=false;
  if(BICHOS[k]){const a={k,x:0,y:0,dir:1,pausa:Math.floor(t*2)%4?1:0,fase:0,age:t};drawBichoRaw(c,a,t,true)}
  else if(PETS.includes(k))drawPetRaw(c,k,0,0,1,Math.floor(t*2)%2,t);
  else if(typeof INSETOS!=='undefined'&&INSETOS[k]&&INSETOS[k].draw)INSETOS[k].draw(c,0,-4,t,1);
  else if(typeof PEIXES!=='undefined'&&PEIXES[k]){R(c,'rgba(90,168,216,.5)',-16,-16,32,20);desenhaPeixe(c,k,0,-6)}
  else{const p={tipo:k,x:0,y:0};if(k==='jacare'&&typeof drawPerigoExtra==='function')drawPerigoExtra(c,p,-8,-14,t);else if(k==='jararaca'){for(let i=0;i<10;i++)R(c,i%3===0?'#3A2A1A':'#8A7048',-5+i,-4+Math.round(Math.sin(i*.9+t*2)*1.5),1,2);R(c,'#5A4028',4,-5,3,2)}else{blob(c,0,-2,6,3,'#B8683A');for(let j=0;j<5;j++)R(c,'#C8301A',-5+((t*10+j*5)%11|0),-1+(j%3),2,1)}}
  c.restore();
  R(c,'#E8D8B0',190,0,130,200);R(c,'#2A1A0C',190,0,2,200);
  const n=Math.min(4,Fb.partes.length);for(let i=0;i<n;i++){const y=28+i*44;circulo(c,252,y,19,()=>{c.save();c.translate(252,y+6);c.scale(2.2,2.2);c.translate(-(i%2?2:-2)*2,-(i<2?1:-1)*3);if(BICHOS[k])drawBichoRaw(c,{k,x:0,y:0,dir:1,pausa:1,fase:0,age:0},0,true);else if(PETS.includes(k))drawPetRaw(c,k,0,0,1,0,0);else if(typeof INSETOS!=='undefined'&&INSETOS[k]&&INSETOS[k].draw)INSETOS[k].draw(c,0,-4,0,1);else if(typeof PEIXES!=='undefined'&&PEIXES[k])desenhaPeixe(c,k,0,-4);c.restore()},'#F8F0E0');etiqueta(c,i+1,214,y-12,232,y-6);c.font='8px Silkscreen, monospace';c.textAlign='left';c.fillStyle='#2A1A0C';c.fillText(Fb.partes[i][0].slice(0,13),274,y+3)}
  const pos=[[60,70,80,118],[150,70,110,128],[60,186,86,150],[150,186,118,146]];for(let i=0;i<n;i++)etiqueta(c,i+1,pos[i][0],pos[i][1],pos[i][2],pos[i][3])},[['curio','Curiosidades']]);
 const info=document.getElementById('fpinfo');info.innerHTML=`<ol class="fich">${Fb.partes.map(([n,t])=>`<li><b>${n}:</b> ${t}</li>`).join('')}<li><b>Onde vive:</b> ${Fb.onde}.</li></ol>${Fb.perigo?'<p class="aviso">Bicho que exige respeito: observe de longe e nunca tente pegar.</p>':''}`;
 FP.acao=()=>{info.innerHTML=`<ul class="fich">${Fb.curio.map(x=>`<li>${x}</li>`).join('')}</ul>`};
 G.fichasVistas=G.fichasVistas||{};if(!G.fichasVistas['b:'+k]){G.fichasVistas['b:'+k]=1;ganhaXP(2)}return true}

/* ===== abrir a ficha a partir do que está na frente ===== */
function abrirFicha(o){if(!o)return false;
 if(o.k==='arvore'||o.k==='arvprad'){fichaSp(o.sp);return true}
 if(o.k==='slot'){const s=G.slots[o.a][o.i];if(s&&s.lote!=null){const l=lote(s.lote);if(l){fichaSp(l.sp);return true}}return false}
 if(o.k==='florsil'){fichaFlor(o.p.f);return true}
 if(o.k==='fungo'){fichaFungo(o.f);return true}
 if(o.k==='bicho')return fichaBicho(o.a.k);
 if(o.k==='pet')return fichaBicho(o.id);
 if(o.k==='inseto')return fichaBicho(o.i);
 if(o.k==='agro'){const p=G.agro.p[o.i];if(p&&p.c==='nat'){fichaSp(p.sp);return true}return false}
 if(o.k==='formig')return fichaBicho('lavape');
 return false}
// bichos passando viram alvo quando estão perto
OBJ_DIN.push(()=>{if(!G||!scene||typeof BICHO==='undefined')return[];const out=[];for(const a of BICHO){const x=a.x/TS,y=a.y/TS;if(Math.hypot(G.px-x,G.py-y)<2.2)out.push({k:'bicho',a,x:x-.5,y:y-.6,w:1,h:.8,act:1,solid:false})}return out});
DESENHO_OBJ.bicho=()=>{};ROTULO_OBJ.bicho=o=>`Observar: ${BICHOS[o.a.k].nome}`;ACAO_OBJ.bicho=o=>fichaBicho(o.a.k);
{const io0=infoObj;infoObj=function(o){if(o&&abrirFicha(o))return;io0(o)}}
// botão nas informações da espécie
{const is0=infoSp;infoSp=function(s){is0(s);const el=document.getElementById('info'),bb=el.querySelector('.bb');if(!bb)return;bb.insertAdjacentHTML('afterbegin',`<div class="row"><button class="y" data-ficha="${s}">🔍 Olhar com detalhe</button></div>`);bb.querySelector('[data-ficha]').onclick=ev=>{ev.stopPropagation();fecharInfo();fichaSp(s)}}}
// lupa à venda na Agropecuária
LOJA.ferr.push(['lupa','Lupa de campo',60,1,'Equipe e aperte F perto de qualquer planta ou bicho para abrir a ficha com detalhes e curiosidades.']);ITEM.lupa={id:'lupa',n:'Lupa de campo',c:60,nv:1,t:'Equipe e aperte F perto de qualquer planta ou bicho para abrir a ficha com detalhes e curiosidades.',cat:'ferr'};
FERR_ICO.lupa=c=>{R(c,'#2A2A2A',8,8,22,22);R(c,'#BFE8FF',11,11,16,16);R(c,'#FFFFFF',13,13,4,4);R(c,'#5A3414',26,26,12,5);R(c,'#5A3414',31,26,5,14)};
