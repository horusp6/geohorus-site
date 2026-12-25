"use strict";
/* ---------- mapa (versão 1.2.0) ----------
   Aba "Região": todas as regiões, o que está em época de coleta em cada uma, e viagem rápida.
   Aba "Aqui": minimapa do lugar atual, com as árvores carregadas de frutos, pessoas, saídas e o jogador. */
const MAPA_POS={caatinga:[30,22],cerrado:[226,22],restinga:[22,108],viveiro:[128,108],agro:[62,150],mata:[226,108],primaria:[298,108]};
const NOME_CENA={viveiro:'Viveiro',agro:'Agrofloresta',casa:'Casa'};
let mapaTab='regiao',mapaRaf=0;
const nomeCena=n=>ZONAS[n]?ZONAS[n].nome:NOME_CENA[n]||n;
function emSafraNaZona(z){const objs=(SCN[z].base||SCN[z].objs).filter(o=>o.k==='arvore');const sp=[...new Set(objs.map(o=>o.sp))];return sp.filter(s=>temFruto(s)&&(!SP[s].raro||G.nivel>=SP[s].raro))}
function podeViajar(z){
 if(z===scene.nome)return{ok:false,motivo:'Você está aqui.'};
 if(scene.nome==='casa')return{ok:false,motivo:'Saia de casa para viajar.'};
 if(z==='agro'&&!G.agro.comprado)return{ok:false,motivo:'Terreno ainda não comprado.'};
 if(ZONAS[z]&&!zonaAberta(z))return{ok:false,motivo:`Abre no nível ${ZONAS[z].nv}.`};
 const Z=ZONAS[z];if(Z&&Z.onibus){if(ZONAS[scene.nome]&&ZONAS[scene.nome].onibus)return{ok:false,motivo:'Volte pelo ônibus antes.'};return{ok:G.din>=Z.onibus,motivo:G.din>=Z.onibus?'':'Sem dinheiro para a passagem.',custo:Z.onibus,en:10}}
 if(ZONAS[scene.nome]&&ZONAS[scene.nome].onibus&&z!=='viveiro')return{ok:false,motivo:'Volte pelo ônibus antes.'};
 return{ok:true,en:3};
}
function viajar(z){const p=podeViajar(z);if(!p.ok)return toast(p.motivo);if(!cansa(p.en))return;if(p.custo){gastar(p.custo);log(`Viajou de ônibus para: ${ZONAS[z].nome} (${brl(p.custo)}).`)}
 cancelAnimationFrame(mapaRaf);fecharSheet();
 const dest={viveiro:[16,7.6,'down'],agro:[AW-1.6,3.9,'left'],mata:[1.2,14.6,'right'],restinga:[SCN.restinga.W-1.5,13.6,'left'],primaria:[1.4,15.6,'right']}[z];
 if(dest)irZona(z,dest[0],dest[1],dest[2]);else{const o=SCN[z].objs.find(o=>o.k==='ponto');irZona(z,o.x+1.6,o.y+1.6,'right')}
 toast(`Chegou: ${nomeCena(z)}.`)}

function abrirMapa(tab){
 if(!G||G.fim||!document.getElementById('mg').hidden)return;if(tab)mapaTab=tab;cancelAnimationFrame(mapaRaf);
 SHEETFN.mtab=ds=>abrirMapa(ds.t);SHEETFN.ir=ds=>viajar(ds.z);
 const tabs=`<div class="row"><button class="${mapaTab==='regiao'?'y':''}" data-fn="mtab" data-t="regiao">Região</button><button class="${mapaTab==='aqui'?'y':''}" data-fn="mtab" data-t="aqui">Aqui: ${nomeCena(scene.nome)}</button></div>`;
 let corpo;
 if(mapaTab==='regiao'){
  const zs=['viveiro','agro',...ZONA_ORDEM,...(G.prad&&G.prad.fase!=='fim'?['prad']:[])];
  corpo=`<canvas id="mapc" class="mapa" width="360" height="200"></canvas>
  <div class="grid">${zs.map(z=>{const p=podeViajar(z),Z=ZONAS[z],saf=Z?emSafraNaZona(z):[],aberta=!Z||zonaAberta(z);
   return `<div class="card"><h3>${nomeCena(z)}${Z?` <span class="tag">${Z.sub}</span>`:''}</h3>${Z?`<p class="sm">${Z.txt}</p>`:''}
   ${Z?(aberta?`<p class="sm"><b>Em época de coleta:</b> ${saf.length?saf.map(s=>SP[s].nome).join(', '):'nenhuma espécie agora'}</p>`:`<span class="tag r">Abre no nível ${Z.nv}</span>`):''}
   ${(G.gente||[]).filter(g=>g.cena===z).map(g=>`<p class="sm">👤 ${esc(g.nome)} está aqui hoje.</p>`).join('')}
   ${z===scene.nome?'<span class="tag g">Você está aqui</span>':`<button data-fn="ir" data-z="${z}" ${p.ok?'':'disabled'}>Ir${p.custo?` de ônibus · ${brl(p.custo)}`:''} (−${p.en||3} energia)</button>${p.ok?'':`<span class="sm dim">${p.motivo}</span>`}`}</div>`}).join('')}</div>
  <p class="sm dim">A pé: a restinga fica a oeste do viveiro e a mata primária depois da mata, a leste. Cerrado e caatinga só de ônibus (ponto no viveiro).</p>`;
 }else{
  corpo=`<canvas id="mapc" class="mapa" width="${scene.W*4}" height="${scene.H*4}"></canvas>
  <p class="sm"><span class="sw" style="background:#F2C230"></span>árvore com frutos · <span class="sw" style="background:#2E6A30"></span>árvore sem frutos · <span class="sw" style="background:#7A7A7A"></span>já coletada hoje · <span class="sw" style="background:#4FA3E0"></span>pessoa · <span class="sw" style="background:#FFFFFF"></span>você</p>
  ${scene.nome==='casa'?'':`<p class="sm dim">${ZONAS[scene.nome]?`Em época aqui: ${emSafraNaZona(scene.nome).map(s=>SP[s].nome).join(', ')||'nenhuma espécie'}.`:''}</p>`}`;
 }
 sheet('Mapa',tabs+corpo);
 const cv2=document.getElementById('mapc'),c=cv2.getContext('2d');c.imageSmoothingEnabled=false;
 const loop=now=>{if(!document.getElementById('mapc'))return;(mapaTab==='regiao'?desenhaRegiao:desenhaAqui)(c,now/1000);mapaRaf=requestAnimationFrame(loop)};mapaRaf=requestAnimationFrame(loop);
}
const COR_TILE={g:'#78C850',T:'#2E6A28',p:'#E8CC90',P:'#E4D0A0',S:'#98A484',D:'#B87A40',a:'#CCA468',m:'#5AAE44',n:'#4A9A3A',l:'#5AA442',w:'#3A7AC8',r:'#8A5A2A',R:'#7A5A34',F:'#C8884A',H:'#E0C898',K:'#3A2412',X:'#B8542A',b:'#3A8030',
 s:'#F0E4C0',u:'#E8D8A8',o:'#3A86C8',B:'#6A7A40',h:'#C8BC88',f:'#3A7230',q:'#2E6428',c:'#C0B068',e:'#B8643A',v:'#6AA048',k:'#D8C49A',j:'#9A9488',Z:'#B8B4A8'};
function desenhaAqui(c,t){const sc=scene,k=4;
 for(let y=0;y<sc.H;y++)for(let x=0;x<sc.W;x++){c.fillStyle=COR_TILE[sc.t[y*sc.W+x]]||'#78C850';c.fillRect(x*k,y*k,k,k)}
 for(const o of sc.objs){let col=null;if(o.k==='arvore'){col=(G.coletados||{})[o.id]?'#7A7A7A':temFruto(o.sp)?(Math.floor(t*3)%2?'#F2C230':'#E8402A'):'#2E6A30'}
  else if(o.k==='deco')col='rgba(30,70,30,.55)';else if(['casa','galpao','exped','caixa'].includes(o.k))col='#A85A30';else if(o.k==='slot')col=G.slots[o.a][o.i].on?'#6A4A2A':null;else if(o.k==='ponto')col='#2A5AA8';else if(o.k==='npc')col='#4FA3E0';
  if(col){c.fillStyle=col;c.fillRect(o.x*k,o.y*k,o.w*k,o.h*k)}}
 for(const g of gentesNaCena()){c.fillStyle='#4FA3E0';c.fillRect(Math.round(g.x*k)-2,Math.round(g.y*k)-4,4,4)}
 if(Math.floor(t*4)%2===0){c.fillStyle='#FFFFFF';c.fillRect(Math.round(G.px*k)-3,Math.round(G.py*k)-5,6,6);c.fillStyle='#000';c.fillRect(Math.round(G.px*k)-1,Math.round(G.py*k)-3,2,2)}}
function desenhaRegiao(c,t){
 c.fillStyle='#2A4A2A';c.fillRect(0,0,360,200);
 const pos=MAPA_POS,linha=(a,b,tracejado)=>{c.strokeStyle=tracejado?'#E8CC90':'#C8A468';c.lineWidth=3;c.setLineDash(tracejado?[4,4]:[]);c.beginPath();c.moveTo(pos[a][0]+16,pos[a][1]+12);c.lineTo(pos[b][0]+16,pos[b][1]+12);c.stroke();c.setLineDash([])};
 linha('restinga','viveiro');linha('viveiro','mata');linha('mata','primaria');linha('viveiro','agro');linha('viveiro','cerrado',1);linha('viveiro','caatinga',1);for(const z of ['amazonia','pantanal','pampa'])if(MAPA_POS[z])linha('viveiro',z,1);
 c.font='8px Silkscreen, monospace';c.textAlign='center';
 for(const [z,[x,y]] of Object.entries(pos)){const Z=ZONAS[z],aberta=!Z||zonaAberta(z),cor=Z?Z.cor:z==='viveiro'?'#B8742E':'#7AB050';
  c.fillStyle='#1A1A10';c.fillRect(x-2,y-2,36,28);c.fillStyle=aberta?cor:'#5A5A50';c.fillRect(x,y,32,24);
  if(Z&&aberta){const n=emSafraNaZona(z).length;for(let i=0;i<Math.min(n,6);i++){c.fillStyle='#F2C230';c.fillRect(x+3+i*5,y+17,3,3)}}
  if(!aberta){c.fillStyle='#E8E0C0';c.fillRect(x+12,y+9,8,7);c.strokeStyle='#E8E0C0';c.lineWidth=1;c.strokeRect(x+13.5,y+5.5,5,5)}
  if(z===scene.nome||(scene.nome==='casa'&&z==='viveiro')){if(Math.floor(t*3)%2){c.strokeStyle='#FFFFFF';c.lineWidth=2;c.strokeRect(x-4,y-4,40,32)}}
  if((G.gente||[]).some(g=>g.cena===z)){c.fillStyle='#4FA3E0';c.fillRect(x+26,y+2,4,6)}
  c.fillStyle='#FFF4D6';c.fillText(({mata:'MATA',primaria:'PRIMÁRIA',agro:'AGROFLOR.'}[z]||nomeCena(z)).toUpperCase(),x+16,y+36)}
 c.fillStyle='#F2C230';c.fillRect(196,190,3,3);c.fillStyle='#FFF4D6';c.textAlign='left';c.fillText('= espécie em época',202,194);
}
