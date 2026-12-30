"use strict";
/* ---------- fichas de detalhe que faltavam (1.17) ----------
   Os bichos da maré e do mangue (MARE, pesca.js) só tinham uma linha no caderno. Agora têm ficha com closes, aberta pelo caderno, pela
   poça ou tocando no caranguejo parado na lama. As partes vêm de MARE_PARTES (bichos17.js); os closes, de detalhes-mare. */
// versão de 96 pontos de cada bichinho da folha da 1.16 (peixes, maré e insetos); carrega na primeira ficha
const GDE17={};function grande17(rc){if(!grande17.on){grande17.on=1;carregarAtlas('bichinhosg',(k,cv)=>{GDE17[k.slice(0,-2)]=cv})}return GDE17[rc]||null}
function fichaMare(k){const M=MARE[k];if(!M||!M.partes)return false;detCarrega('detalhes-mare');grande17(M[2]);const [n,ci,rc,on,txt]=M,qs=(typeof MANIFESTO!=='undefined'&&MANIFESTO['detalhes-mare']||{})[k]||[];
 const cel=M.partes.map((p,i)=>[qs[i]||null,`${i+1} ${p[0].toLowerCase()}`,'#F4EFD6']),lama=on==='lama';
 detEmbrulha(()=>abrirFP(ci?`${n} (${ci})`:n,(c,t)=>{const g=c.createLinearGradient(0,0,0,400);if(lama){g.addColorStop(0,'#A8D8E0');g.addColorStop(.55,'#7AB088');g.addColorStop(.56,'#8A7862');g.addColorStop(1,'#5E5044')}else{g.addColorStop(0,'#6AC8D8');g.addColorStop(1,'#1E6A90')}c.fillStyle=g;c.fillRect(0,0,380,400);
   if(lama)for(let i=0;i<9;i++){R(c,'#4E4238',20+i*42,262+(i*37)%110,26,6);R(c,'#A8947A',22+i*42,260+(i*37)%110,16,2)}
   else{R(c,'#D8C08A',0,340,380,60);for(let i=0;i<10;i++)R(c,'#C0A470',(i*47)%370,350+(i*23)%44,14,3);for(let i=0;i<6;i++)R(c,'rgba(255,255,255,.45)',40+i*58,Math.round(330-((t*26+i*61)%320)),5,5)}
   const im=grande17(rc)||TSF.bichinhos&&TSF.bichinhos[rc];if(!im)return;const e=Math.max(2,Math.floor(300/Math.max(im.width,im.height))),w=im.width*e,h=im.height*e,dy=lama||M.fixo?0:Math.round(Math.sin(t*1.4)*4)*2;
   c.fillStyle='rgba(0,0,0,.2)';c.beginPath();c.ellipse(190,lama?300:352,w*.36,14,0,0,Math.PI*2);c.fill();c.imageSmoothingEnabled=false;c.drawImage(im,Math.round(190-w/2),Math.round((lama?306:200+h/2)-h+dy),w,h)},[]),[],'detalhes-mare',k,cel,null,false);
 const inf=document.getElementById('fpinfo');if(inf)inf.innerHTML=`<p>${txt}</p><ol class="fich">${M.partes.map(([a,b])=>`<li><b>${a}:</b> ${b}</li>`).join('')}</ol>`;
 G.fichasVistas=G.fichasVistas||{};if(!G.fichasVistas['m:'+k]){G.fichasVistas['m:'+k]=1;ganhaXP(2)}return true}

// no caderno: "Olhar com detalhe" para quem já foi achado
const FICHA_CAD={mare:k=>fichaMare(k),agua:k=>fichaBicho(k)};
{const g0=GT.caderno;GT.caderno=()=>{const h=g0(),v0=SHEETFN.cadVer;SHEETFN.cadVer=ds=>{v0(ds);const [p,id]=ds.i.split(':'),f=FICHA_CAD[p];if(!f||!cadTem(p,id))return;const a=document.querySelector('#sheet .achn');if(!a)return;
  a.insertAdjacentHTML('afterend','<div class="row"><button class="y" data-ver17>Olhar com detalhe</button></div>');document.querySelector('#sheet [data-ver17]').onclick=e=>{e.stopPropagation();fecharSheet();f(id)}};return h}}
// caranguejo fora da toca, com você parado perto: dá para abrir a ficha
OBJ_DIN.push(()=>{if(!scene||!G||!G.cad||!LAMA_K[scene.nome])return[];return lamaCena().l.filter(o=>o.f>.8&&Math.hypot(o.x-G.px,o.y-G.py)<2.2).slice(0,1).map(o=>({k:'verlama',b:o.b,x:o.x-.5,y:o.y-.7,w:1,h:1,act:1,solid:false}))});
DESENHO_OBJ.verlama=()=>{};SEM_SOMBRA.add('verlama');ROTULO_OBJ.verlama=o=>`Observar: ${MARE[o.b][0]}`;ACAO_OBJ.verlama=o=>fichaMare(o.b);
{const af0=abrirFicha;abrirFicha=function(o){if(o&&o.k==='verlama')return fichaMare(o.b);return af0(o)}}
// peixes da 1.16 na ficha: a versão grande, virada para a direita como os outros
const VIRA17=new Map();
{const dp0=desenhaPeixe;desenhaPeixe=function(c,k,x,y){const P=PEIXES[k],rc=c!==ctx&&P&&P.solto&&P.px&&P.px[0]==='bichinhos'&&P.px[1],g=rc&&grande17(rc);if(!g)return dp0(c,k,x,y);
 let v=VIRA17.get(rc);if(!v){v=document.createElement('canvas');v.width=g.width;v.height=g.height;const q=v.getContext('2d');q.translate(g.width,0);q.scale(-1,1);q.drawImage(g,0,0);VIRA17.set(rc,v)}
 c.imageSmoothingEnabled=false;c.drawImage(v,x-12,y-15,24,24)}}
// os 10 insetos raros da 1.16 também ganham os closes ao lado
{const f0=fichaBicho;fichaBicho=function(k,tipo){const I=INS16[k];if(!I||!detTem('detalhes-insetos',k))return f0(k,tipo);detCarrega('detalhes-insetos');grande17(I.rc);const qs=MANIFESTO['detalhes-insetos'][k];
 return detEmbrulha(f0,[k,tipo],'detalhes-insetos',k,I.partes.map((p,i)=>[qs[i]||null,`${i+1} ${p[0].toLowerCase()}`,'#F4EFD6']),null,true)}}
