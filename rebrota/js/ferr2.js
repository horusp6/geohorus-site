/* Rebrota 1.7 — ferramentas: toda ferramenta tem animação ao ser usada, mesmo sem nada na frente (gasta um pouco de
   energia); o regador tem água limitada, com medidor na barra, e gasta água até quando se rega o nada. */
const FERR_ANIM={regador:'regador',enxada:'enxada',enxadaaco:'enxada',trator:'enxada',rocadeira:'rocadeira',cavadeira:'cavadeira',motocoveadora:'cavadeira',facao:'facao',tesoura:'tesoura',tesouracampo:'tesoura',rede:'rede',lupa:'lupa',trado:'trado',peneira:'peneira',kitcoleta:'cesto',martelo:'martelo'};
const FERR_SOM={regador:'coleta',enxada:'pop',rocadeira:'pop',cavadeira:'pop',facao:'pop',tesoura:'pop',rede:'pop',lupa:'pop',trado:'pop',peneira:'pop',cesto:'pop'};
{const uf0=usarFerramenta;usarFerramenta=function(){if(paused||!G||G.fim)return;const id=ferrEquipada();const t0=USO.t;const r=uf0();if(!id)return r;
 const livre=document.getElementById('sheet').hidden&&!document.getElementById('fp')&&document.getElementById('mg').hidden;
 if(USO.t<=t0&&livre){// nada aconteceu na frente: mesmo assim a ferramenta é usada (anima e cansa um pouco)
  if(id==='regador'&&G.regador<=0)return r;if(!cansa(1))return r;usar(FERR_ANIM[id]||id);sfx(FERR_SOM[FERR_ANIM[id]]||'pop');
  const p=px(),lado=G.dir==='left'?-1:G.dir==='right'?1:0,fy=G.dir==='up'?-1:G.dir==='down'?1:0;
  if(id==='regador'){G.regador--;burst(p.x+lado*12,p.y+fy*10-4,8,['#8AC8F0','#4F8FD0'],{tipo:'gota',up:10});hotbar();hud()}
  else if(/enxada|cavadeira|motocoveadora|trator|trado/.test(id))burst(p.x+lado*12,p.y+fy*10,6,['#8A6A3A','#6A4A2A'],{tipo:'terra',up:20});
  else if(/facao|rocadeira|tesoura/.test(id))burst(p.x+lado*12,p.y+fy*10-6,6,['#6AB04A','#4E9A3C'],{tipo:'folha',up:25});
  else if(id==='rede')burst(p.x+lado*12,p.y-10,4,['#F4EFE0'],{up:20})}
 return r}}
// desenhos das ferramentas na mão
{const du0=drawUso;drawUso=function(c,t){const T=USO.tipo;if(!['rocadeira','cavadeira','tesoura','rede','trado','peneira','martelo'].includes(T))return du0(c,t);
 const p=px(),lado=G.dir==='left'?-1:1,k=1-USO.t/.6,x=Math.round(p.x+lado*9),y=Math.round(p.y-14);
 if(T==='cavadeira'){const dy=Math.round(Math.sin(k*Math.PI)*6);R(c,'#7A4A22',x-1,y-10+dy,2,16);R(c,'#7A4A22',x+2,y-10+dy,2,16);R(c,'#9A9A9A',x-3,y+5+dy,4,6);R(c,'#9A9A9A',x+2,y+5+dy,4,6);if(k>.5)R(c,'#6A4A2A',x-4,y+10,10,2);return}
 if(T==='rocadeira'){const ang=Math.sin(k*Math.PI*2)*.6;c.save();c.translate(p.x+lado*4,p.y-10);c.scale(lado,1);c.rotate(ang);R(c,'#E8842A',0,-1,16,2);R(c,'#5A5A5A',14,-4,6,8);R(c,'#2A2A2A',16,-6,2,12);c.restore();return}
 if(T==='tesoura'){const ab=Math.abs(Math.sin(k*Math.PI*3))*3;R(c,'#9A9A9A',x-1,y-2-ab,2,8);R(c,'#9A9A9A',x+2+ab,y-2,2,8);R(c,'#E8402A',x-2,y+6,3,4);R(c,'#E8402A',x+2,y+6,3,4);return}
 if(T==='rede'){const ang=-1.4+k*2.4;c.save();c.translate(p.x,p.y-10);c.scale(lado,1);c.rotate(ang);R(c,'#8A6A3A',0,-1,14,2);c.strokeStyle='#F4EFE0';c.lineWidth=1;c.beginPath();c.arc(18,0,5,0,Math.PI*2);c.stroke();c.fillStyle='rgba(244,239,224,.35)';c.fill();c.restore();return}
 if(T==='trado'){const dy=Math.round(k*8);R(c,'#9A9A9A',x,y-8+dy,2,18);R(c,'#7A4A22',x-5,y-9+dy,12,2);for(let i=0;i<4;i++)R(c,'#C8C8C8',x-1+(i%2),y+2+i*3+dy,4,1);return}
 if(T==='peneira'){const dx=Math.round(Math.sin(k*Math.PI*4)*2);R(c,'#C8A060',x-6+dx,y+2,12,3);R(c,'#8A6A3A',x-6+dx,y+1,12,1);for(let i=0;i<4;i++)R(c,'#2A1A0C',x-4+i*3+dx,y+3,1,1);return}
 if(T==='martelo'){const ang=-1+k*1.6;c.save();c.translate(p.x+lado*3,p.y-12);c.scale(lado,1);c.rotate(ang);R(c,'#7A4A22',0,-1,10,2);R(c,'#5A5A5A',9,-4,5,8);c.restore();return}}}
// medidor de água do regador na barra de ferramentas
{const hb0=hotbar;hotbar=function(){hb0();const b=document.querySelector('#hotbar button[data-eq=regador]');if(!b||!G)return;const i=b.querySelector('i');if(i){i.className='wb';i.innerHTML=`<b style="height:${Math.round(G.regador/regMax()*100)}%"></b>`;i.title=`Água: ${G.regador} de ${regMax()}`}}}
{const r0=regar;regar=function(o,s){const r=r0(o,s);hotbar();return r}}
{const a0=agir;agir=function(){const r=a0();if(alvoAtual&&alvoAtual.k==='torneira')hotbar();return r}}
