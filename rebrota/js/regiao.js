"use strict";
/* ---------- mapa da região redesenhado (1.14.0) ----------
   Cada lugar tem um quadrinho com a cara dele, sem nomes por cima uns dos outros, e as matas que você plantou crescem na faixa de baixo.
   Tocar num lugar leva ao cartão dele na lista. */
const RG_W=360,RG_H=306,RG_FX=256;// RG_FX: onde começa a faixa das matas plantadas
Object.assign(MAPA_POS,{amazonia:[14,14],caatinga:[88,14],cerrado:[162,14],pantanal:[236,14],pampa:[310,14],
 vila:[162,74],vivnpc:[236,74],primaria2:[310,74],terreno:[88,120],agro:[14,120],viveiro:[162,120],mata:[236,120],primaria:[310,120],sitio:[14,166],restinga:[88,166],mata2:[236,166],prad:[310,166]});
const RG_NOME={mata:'MATA',primaria:'PRIMÁRIA',agro:'AGROFLOR.',vila:'VILA',vivnpc:'ESPERANÇA',mata2:'CAPOEIRA',sitio:'SÍTIO',terreno:'TERRENO',prad:'PROJETO'};
const rgArv=(c,x,y,h,cor)=>{R(c,'#5A3E2A',x,y-3,1,3);R(c,tom(cor,.7),x-2,y-3-h,5,h);R(c,cor,x-2,y-3-h,4,h-1);R(c,tom(cor,1.35),x-1,y-3-h,2,1)};
const rgCasa=(c,x,y,tel)=>{R(c,tel,x-1,y-9,9,3);R(c,'#F4EDDC',x,y-6,7,6);R(c,'#6A4A2A',x+3,y-4,2,4)};
const RG_ICO={amazonia:(c,x,y)=>{R(c,'#1E5A2A',x,y,32,24);R(c,'#3A7AA8',x,y+15,32,4);R(c,'#6AAAD0',x+5,y+16,8,1);for(let i=0;i<8;i++)rgArv(c,x+3+i*4,y+13+(i%2)*2,6+(i%3)*2,i%2?'#2E7A34':'#3E8A3A');rgArv(c,x+9,y+24,3,'#3E8A3A');rgArv(c,x+24,y+24,4,'#2E7A34')},
 caatinga:(c,x,y)=>{R(c,'#D8B888',x,y,32,24);R(c,'#C8A470',x,y+15,32,9);for(const [a,b] of [[6,17],[22,21]]){R(c,'#4E8A44',x+a,y+b-11,3,11);R(c,'#4E8A44',x+a-3,y+b-8,2,4);R(c,'#4E8A44',x+a-3,y+b-5,4,2);R(c,'#4E8A44',x+a+4,y+b-9,2,4);R(c,'#4E8A44',x+a+2,y+b-6,3,2)}R(c,'#8A8078',x+13,y+16,5,3);R(c,'#F2C230',x+25,y+3,4,4)},
 cerrado:(c,x,y)=>{R(c,'#D0B860',x,y,32,24);for(let i=0;i<9;i++)R(c,'#B09840',x+2+i*3+(i%2),y+8+(i*5)%14,1,3);for(const [a,b] of [[8,15],[21,20]]){R(c,'#6A4A2A',x+a,y+b-6,2,6);R(c,'#6A4A2A',x+a+1,y+b-6,3,1);R(c,'#5A8A34',x+a-3,y+b-10,8,4);R(c,'#7AA84A',x+a-2,y+b-10,5,1)}},
 pantanal:(c,x,y)=>{R(c,'#7AB06A',x,y,32,24);R(c,'#4A9AC8',x+3,y+10,26,9);R(c,'#8ACAE8',x+7,y+12,9,1);R(c,'#8ACAE8',x+17,y+16,8,1);R(c,'#F4F4F0',x+20,y+6,3,4);R(c,'#F4F4F0',x+22,y+3,1,4);R(c,'#E88A2A',x+23,y+3,2,1);rgArv(c,x+7,y+9,5,'#4E9A3C')},
 pampa:(c,x,y)=>{R(c,'#B8D4E8',x,y,32,9);R(c,'#A8C878',x,y+8,32,16);R(c,'#8AB05E',x,y+15,32,9);R(c,'#C8DC98',x+4,y+9,12,1);for(let i=0;i<7;i++)R(c,'#D8D49A',x+2+i*4,y+17+(i%3)*2,1,2);R(c,'#6A4A2A',x+22,y+11,4,3);R(c,'#6A4A2A',x+25,y+9,2,2)},
 vila:(c,x,y)=>{R(c,'#7AB850',x,y,32,24);R(c,'#E4D0A0',x,y+18,32,4);rgCasa(c,x+3,y+17,'#C84030');rgCasa(c,x+13,y+15,'#3A78C8');rgCasa(c,x+23,y+17,'#D8A030')},
 vivnpc:(c,x,y)=>{R(c,'#7AB850',x,y,32,24);R(c,'#D8E8F0',x+4,y+4,24,7);R(c,'#A8C8D8',x+4,y+10,24,1);for(let j=0;j<3;j++)for(let i=0;i<6;i++)R(c,i%2?'#4E9A3C':'#3E8A34',x+4+i*4,y+13+j*3,3,2)},
 primaria2:(c,x,y)=>{R(c,'#24561E',x,y,32,24);R(c,'#6A6A62',x+10,y,12,13);R(c,'#BEE4F4',x+14,y+1,4,13);R(c,'#F4FAFF',x+15,y+3,1,10);R(c,'#4A9AC8',x+9,y+14,14,5);rgArv(c,x+4,y+20,8,'#2E7A34');rgArv(c,x+27,y+20,9,'#2E7A34')},
 terreno:(c,x,y)=>{R(c,'#A8C060',x,y,32,24);for(let i=0;i<5;i++)R(c,'#7A4A22',x+3+i*6,y+13,1,6);R(c,'#7A4A22',x+2,y+15,27,1);R(c,'#C8A868',x+8,y+5,14,5)},
 agro:(c,x,y)=>{R(c,'#9A7040',x,y,32,24);for(let j=0;j<3;j++){R(c,'#7A5430',x,y+7+j*8,32,2);for(let i=0;i<5;i++)rgArv(c,x+4+i*6,y+7+j*8,2+((i+j)%3),j%2?'#7AC04A':'#4E9A3C')}},
 viveiro:(c,x,y)=>{R(c,'#7AB850',x,y,32,24);rgCasa(c,x+4,y+12,'#C84030');R(c,'#2E3A2E',x+14,y+3,15,5);R(c,'#4A5A4A',x+14,y+3,15,1);for(let j=0;j<3;j++){R(c,'#8A5A2E',x+4,y+16+j*3-1,24,1);for(let i=0;i<8;i++)R(c,'#6CC24A',x+5+i*3,y+14+j*3,1,2)}},
 mata:(c,x,y)=>{R(c,'#3E8A34',x,y,32,24);for(let i=0;i<9;i++)rgArv(c,x+4+(i*7)%27,y+9+i*1.6|0,5+(i%2)*2,i%3?'#4E9A3C':'#6CB04A');R(c,'#E070A8',x+12,y+6,3,2)},
 primaria:(c,x,y)=>{R(c,'#1E4A26',x,y,32,24);for(let i=0;i<9;i++)rgArv(c,x+3+(i*11)%27,y+11+i*1.5|0,7+(i%3)*2,i%2?'#2E6A2E':'#24561E')},
 sitio:(c,x,y)=>{R(c,'#8AB850',x,y,32,24);rgCasa(c,x+5,y+14,'#8A5A2E');rgArv(c,x+21,y+13,6,'#4E9A3C');R(c,'#C8963C',x+15,y+17,13,4);R(c,'#8A6A2A',x+15,y+20,13,1)},
 restinga:(c,x,y)=>{R(c,'#F0E4C0',x,y,32,24);R(c,'#3A86C8',x,y,32,9);R(c,'#F4FAFF',x,y+9,32,1);R(c,'#6AAAD8',x+4,y+4,8,1);R(c,'#6AAAD8',x+18,y+6,9,1);rgArv(c,x+8,y+19,3,'#5A9A44');rgArv(c,x+23,y+21,4,'#5A9A44');R(c,'#E070A8',x+15,y+18,2,2)},
 mata2:(c,x,y)=>{R(c,'#5A9A3E',x,y,32,24);R(c,'#4A9AC8',x+13,y,4,12);R(c,'#4A9AC8',x+15,y+11,4,13);for(const [a,b,h] of [[5,11,4],[24,10,5],[7,22,5],[26,22,4]])rgArv(c,x+a,y+b,h,'#6CB04A')},
 prad:(c,x,y)=>{R(c,'#B8A860',x,y,32,24);R(c,'#B8643A',x+20,y+2,3,20);for(let j=0;j<3;j++)for(let i=0;i<4;i++){R(c,'#6A4A2A',x+3+i*4,y+7+j*7,2,1);R(c,'#5AA83E',x+3+i*4,y+4+j*7,2,3)}}};
const RG_TRI=[];// trilhas a mais (outros arquivos acrescentam)
const rgFora=z=>ZONAS[z]&&ZONAS[z].onibus;
desenhaRegiao=function(c,t){c.imageSmoothingEnabled=false;R(c,'#33582E',0,0,RG_W,RG_H);for(let i=0;i<150;i++)R(c,i%3?'#3A6234':'#2C4E28',(i*67)%RG_W,56+(i*43)%(RG_H-56),2,1);
 R(c,'#4A5A48',0,0,RG_W,58);R(c,'#5A6A54',0,56,RG_W,2);// estrada do ônibus
 const cen=z=>[MAPA_POS[z][0]+16,MAPA_POS[z][1]+12],tri=(a,b,w=4,cor='#D8B878')=>{const [x0,y0]=cen(a),[x1,y1]=cen(b);R(c,cor,Math.min(x0,x1),y0-w/2,Math.abs(x1-x0),w);R(c,cor,x1-w/2,Math.min(y0,y1),w,Math.abs(y1-y0)+w/2)};
 tri('viveiro','agro');tri('viveiro','primaria');tri('viveiro','vila');tri('vila','vivnpc');tri('mata','mata2');tri('primaria','primaria2');tri('terreno','restinga');tri('agro','sitio');for(const [a,b] of RG_TRI)tri(a,b);if(G.prad&&G.prad.fase!=='fim')tri('mata2','prad',3,'#B89A60');
 for(let y=64;y<78;y+=6)R(c,'#E8D8A0',177,y,2,3);
 c.font='8px Silkscreen, monospace';c.textAlign='center';
 for(const [z,[x,y]] of Object.entries(MAPA_POS)){if(z==='prad'&&!(G.prad&&G.prad.fase!=='fim'))continue;const ab=(!ZONAS[z]||zonaAberta(z))&&!(z==='agro'&&!G.agro.comprado),aqui=z===scene.nome||((scene.nome==='casa'||scene.nome==='galpaoint')&&z==='viveiro');
  R(c,'#1E1A12',x-2,y-2,36,28);RG_ICO[z]?RG_ICO[z](c,x,y):R(c,'#7AB050',x,y,32,24);
  if(!ab){c.fillStyle='rgba(40,44,40,.72)';c.fillRect(x,y,32,24);R(c,'#E8E0C0',x+12,y+10,8,7);R(c,'#E8E0C0',x+13,y+6,1,4);R(c,'#E8E0C0',x+18,y+6,1,4);R(c,'#E8E0C0',x+13,y+5,6,1)}
  else if(ZONAS[z]&&SCN[z]&&emSafraNaZona(z).length){R(c,'#1E1A12',x+24,y-4,11,9);R(c,'#F2C230',x+25,y-3,9,7);R(c,'#C8342A',x+27,y-1,2,3);R(c,'#C8342A',x+30,y-1,2,3);R(c,'#3E8A34',x+28,y-2,3,1)}
  if((G.gente||[]).some(g=>g.cena===z)){R(c,'#1E1A12',x-3,y+17,8,10);R(c,'#F0C8A0',x-1,y+18,4,3);R(c,'#4FA3E0',x-2,y+21,6,5)}
  if(aqui){c.strokeStyle=Math.floor(t*3)%2?'#FFFFFF':'#F2C230';c.lineWidth=2;c.strokeRect(x-3,y-3,38,30)}
  const n=(RG_NOME[z]||nomeCena(z)).toUpperCase(),w=Math.ceil(c.measureText(n).width),lx=Math.max(1,Math.min(RG_W-w-2,Math.round(x+16-w/2)));c.textAlign='left';c.fillStyle='rgba(26,42,24,.72)';c.fillRect(lx-2,y+28,w+4,9);c.fillStyle=ab?'#FFF4D6':'#A8B0A0';c.fillText(n,lx,y+35)}
 // a faixa das matas que você plantou
 const y0=RG_H-4;R(c,'#264A24',0,RG_FX,RG_W,RG_H-RG_FX);for(let x=0;x<RG_W;x+=2)R(c,'#264A24',x,RG_FX-2+Math.round(Math.sin(x*.05)*2),2,4);
 const L=(G.matas||[]).slice(-8);c.textAlign='left';
 if(!L.length){c.fillStyle='#A8C090';c.fillText('AS MATAS QUE VOCÊ PLANTAR VÃO CRESCER AQUI',58,RG_FX+28);return}
 c.fillStyle='#FFF4D6';c.fillText(L.length>1?'SUAS MATAS':'SUA MATA',6,RG_FX+10);
 L.forEach((M,i)=>{const x=6+i*44,A=mtArvs(M).sort((a,b)=>b.a-a.a),aq=scene.nome==='bosque'&&G.mataSel===M.id;for(let k=0;k<7;k++){const a=A[Math.floor(k*A.length/7)];if(!a)continue;const h=Math.max(2,Math.min(17,Math.round(a.a*.95)));rgArv(c,x+3+((k*15)%35),y0-8+(k%3)*2,h,(FOLHA[a.sp]||['','#4E9A3C'])[1])}
  if(typeof chgTem==='function'&&chgTem(M)){const b=Math.floor(t*3)%2;R(c,'#F2C230',x+32,y0-32-b,2,5);R(c,'#F2C230',x+32,y0-26-b,2,2)}
  if(aq){c.strokeStyle='#FFFFFF';c.lineWidth=1;c.strokeRect(x-1.5,y0-29.5,42,32)}})};
{const a0=abrirMapa;abrirMapa=function(...a){a0(...a);const cv=document.getElementById('mapc');if(!cv||mapaTab!=='regiao')return;cv.height=RG_H;cv.getContext('2d').imageSmoothingEnabled=false;cv.style.cursor='pointer';
 cv.onclick=e=>{const b=cv.getBoundingClientRect(),x=(e.clientX-b.left)/b.width*RG_W,y=(e.clientY-b.top)/b.height*RG_H;let alvo=null;
  if(y>RG_FX-4){const L=(G.matas||[]).slice(-8),M=L[Math.floor((x-6)/44)];if(M)alvo=document.querySelector(`#sheet [data-mt="${M.id}"]`)}
  else for(const z in MAPA_POS){const [a,d]=MAPA_POS[z];if(x>a-4&&x<a+36&&y>d-4&&y<d+38)alvo=document.querySelector(`#sheet [data-fn=ir][data-z="${z}"]`)}
  alvo=alvo&&(alvo.closest('.card,.mtit2'));if(alvo){alvo.scrollIntoView({block:'center',behavior:'smooth'});alvo.classList.add('rgbrilha');setTimeout(()=>alvo.classList.remove('rgbrilha'),1600)}}}}
{const st=document.createElement('style');st.textContent='.rgbrilha{outline:3px solid #F2C230;outline-offset:1px}';document.head.appendChild(st)}
