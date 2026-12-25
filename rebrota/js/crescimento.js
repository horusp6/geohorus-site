"use strict";
/* ---------- 1.12: crescimento real das árvores no campo, manchas de solo e fases com desenho próprio ----------
   - CRESC[sp] = [altura adulta (m), estrato, ritmo, solos bons, solos ruins]. Fontes: Lorenzi, "Árvores Brasileiras" (vol. 1–3) e
     Carvalho, "Espécies Arbóreas Brasileiras" (Embrapa). Valores arredondados; os marcados em CRESC_CONF=false são estimativa
     (docs/crescimento.md lista cada um).
   - Ritmo: rápido 1,6 · moderado 1,0 · lento 0,65 · muito lento 0,45 (relativo). No projeto, cada cova cresce
     dAlt × (ritmo da espécie ÷ ritmo médio das vivas) × fatores × freio perto da altura adulta. dAlt é o ritmo do projeto
     calculado em prad.js (o mesmo de antes), então a duração média dos projetos continua igual; o que muda é que a embaúba
     dispara e o pau-brasil vai devagar, e que o lugar certo (solo, adubo, água, muda boa) faz diferença. P.alt vira a média das covas.
   - Fatores (0,5 a 1,3), mostrados com carinha na ficha da cova: solo da mancha × adubação × qualidade da muda × água.
   - Manchas de solo: argiloso fértil (f), arenoso (a), raso com cascalho (r), encharcado (e) e compactado (c), sorteadas por
     projeto conforme o diagnóstico (umidade, compactação, fertilidade). Desenhadas no chão; o trado mostra o nome.
   - Fases no campo: muda (desenho por código) → arvoreta (a) → jovem (b) → média (c) → adulta (sprite de 72×84).
     Sprites das fases: imagens/atlas/fases.png (56×68, pé no centro de baixo), gerados por prompts-gemini-fases.md. */

const CRESC={// altMax, estrato (sub=sub-bosque, dossel, emer=emergente), ritmo, solos bons, solos ruins
 ipe:[10,'dossel','mod','fr','e'],aroeira:[10,'sub','rap','afce',''],guapuruvu:[30,'emer','rap','f','re'],jatoba:[20,'dossel','len','fra','e'],
 jucara:[15,'sub','len','fe','rc'],pitanga:[12,'sub','mod','fa','r'],embauba:[7,'sub','rap','efa','r'],angico:[15,'dossel','rap','rfc','e'],
 paubrasil:[12,'dossel','len','fa','e'],araucaria:[30,'emer','len','f','ea'],cedro:[30,'emer','mod','f','ea'],mulungu:[5,'sub','rap','ef','r'],
 inga:[10,'sub','rap','ef','r'],baru:[25,'dossel','mod','raf','e'],grumixama:[15,'sub','len','f','rc'],jacaranda:[25,'dossel','len','f','e'],
 brauna:[25,'dossel','len','fr','e'],jequitiba:[45,'emer','len','f','rae'],peroba:[30,'emer','mlen','f','ea'],sassafras:[25,'dossel','len','f','rc'],
 imbuia:[20,'dossel','len','f','ra'],araca:[6,'sub','mod','aef',''],guanandi:[30,'dossel','mod','ea','r'],jeriva:[20,'dossel','mod','face',''],
 caju:[10,'sub','mod','ar','e'],caixeta:[12,'dossel','mod','e','rc'],sapucaia:[30,'emer','mod','f','e'],bicuiba:[30,'dossel','len','fe','r'],
 canelapreta:[30,'dossel','len','f','rc'],cabreuva:[30,'dossel','len','f','e'],jequitibabranco:[40,'emer','len','f','re'],pequi:[10,'sub','len','ra','e'],
 cagaita:[10,'sub','len','ra','e'],mangaba:[10,'sub','len','ar','ec'],barbatimao:[5,'sub','len','rac','e'],buriti:[30,'dossel','len','e','rc'],
 umbu:[6,'sub','len','ra','e'],aroeirasertao:[20,'dossel','mod','rf','e'],juazeiro:[10,'sub','len','rc','e'],catingueira:[6,'sub','rap','rc','e'],
 imburana:[20,'dossel','mod','r','e'],jenipapo:[14,'dossel','mod','ef','r'],oiti:[15,'dossel','mod','fa','e'],jabuticaba:[9,'sub','mlen','f','rc'],
 uvaia:[13,'sub','len','fe','r'],cambuci:[5,'sub','len','f','rc'],acai:[20,'dossel','mod','e','r'],cupuacu:[10,'sub','mod','f','rc'],
 castanha:[50,'emer','mod','f','e'],andiroba:[30,'dossel','mod','ef','r'],seringueira:[30,'dossel','mod','fe','r'],piuva:[20,'dossel','mod','fr','e'],
 caranda:[20,'dossel','len','ec','r'],acuri:[20,'dossel','len','ef','r'],novateiro:[20,'dossel','rap','ef','r'],cambara:[20,'dossel','rap','e','r'],
 butia:[8,'sub','mlen','ar','e'],goiabaserrana:[5,'sub','mod','fr','e'],corticeira:[10,'sub','rap','e','r'],timbauva:[35,'emer','rap','fce',''],
 cumaru:[30,'emer','len','f','e'],sumauma:[50,'emer','rap','ef','r'],paumulato:[30,'dossel','rap','e','r'],pauferro:[20,'dossel','mod','rf','e'],
 copaiba:[15,'dossel','len','fra','e'],ipebranco:[16,'dossel','mod','rf','e'],ervamate:[15,'sub','len','f','ra'],araticum:[8,'sub','len','ra','e'],
 gabiroba:[20,'dossel','mod','f','e'],paujacare:[18,'dossel','rap','fc','e']};
// números que não achei com segurança na fonte (ficam com ⚠️ na documentação)
const CRESC_EST=['caixeta','novateiro','cambara','paumulato','bicuiba','canelapreta','cabreuva','cambuci','goiabaserrana','imburana','caranda','acuri','cambuca','manguevermelho','mamacadela','sucupirabranca','licuri','oiticica','paurosa','bacuri','taruma','pateiro','guabiju','coronilha'];;
// espécies raras da 1.12 (especies3.js), estimativas
if(typeof SP_RARAS!=='undefined')Object.assign(CRESC,{cambuca:[12,'sub','len','fa','e'],manguevermelho:[10,'dossel','mod','e','arc'],mamacadela:[6,'sub','mod','ar','e'],sucupirabranca:[15,'dossel','mod','ar','e'],
 licuri:[10,'dossel','len','ar','e'],oiticica:[15,'dossel','mod','fe','r'],paurosa:[30,'emer','len','f','e'],bacuri:[25,'dossel','len','fa','e'],taruma:[15,'dossel','mod','e','r'],pateiro:[10,'sub','mod','e','r'],guabiju:[10,'sub','len','fa','e'],coronilha:[8,'sub','len','r','e']});
const RITMO={rap:1.6,mod:1,len:.65,mlen:.45},RITMO_N={rap:'rápido',mod:'moderado',len:'lento',mlen:'muito lento'};
const ESTRATO={sub:{n:'Sub-bosque',cor:'#7AB850',t:'Árvores baixas que vivem na sombra das maiores.'},dossel:{n:'Dossel',cor:'#3E8A44',t:'O "teto" da mata, onde as copas se encostam.'},emer:{n:'Emergente',cor:'#24561E',t:'Gigantes que passam acima do dossel.'}};
const SOLOS={f:{n:'Argiloso fértil',cor:'#5A3A22',t:'Terra escura, funda e com matéria orgânica.'},a:{n:'Arenoso',cor:'#D8C080',t:'Areia solta: a água escorre e os nutrientes vão junto.'},
 r:{n:'Raso com cascalho',cor:'#9A8A78',t:'Pouca terra sobre pedra e cascalho; seca rápido.'},e:{n:'Encharcado',cor:'#3A5A5A',t:'Fica com água parada boa parte do ano; falta ar para a raiz.'},
 c:{n:'Compactado',cor:'#A8583A',t:'Terra dura, pisoteada pelo gado ou por máquinas; a raiz não entra.'}};
const crescDe=sp=>CRESC[sp]||[SP[sp]&&SP[sp].g==='P'?10:20,SP[sp]&&SP[sp].g==='P'?'sub':'dossel',SP[sp]&&SP[sp].g==='P'?'rap':'mod','f',''];
const altMaxDe=sp=>crescDe(sp)[0],estratoSp=sp=>crescDe(sp)[1],ritmoSp=sp=>RITMO[crescDe(sp)[2]]||1;
function afinidade(sp,solo){const C=crescDe(sp);if(!solo)return 1;if(C[3].includes(solo))return 1.25;if(C[4].includes(solo))return .65;return solo==='f'?1.1:.95}

/* ===== manchas de solo ===== */
// pesos das manchas pelo diagnóstico do projeto
function pesosSolo(f){const w={f:2,a:1,r:1,e:.5,c:1};if(!f)return w;
 if(/encharc/.test(f.umid))w.e+=3;else if(f.umid==='seco'){w.r+=1.5;w.a+=1;w.e=.2}
 if(f.compact==='alta')w.c+=2.5;else if(f.compact==='baixa'){w.c=.3;w.f+=1}
 if(/baixa/.test(f.fert||'')){w.f=Math.max(.6,w.f-1.2);w.a+=1;w.r+=1}if(f.sombra)w.f+=2;return w}
function soloEm(sc,x,y,P){if(!sc)return 'f';sc._solo=sc._solo||{};const cx=Math.floor(x/4),cy=Math.floor(y/4),k=cx+','+cy;if(sc._solo[k])return sc._solo[k];
 const seed=(sc._seed||7)+((P&&P.seed)||0),w=pesosSolo(P&&P.f),tot=Object.values(w).reduce((a,b)=>a+b,0);let r=(H(cx*31+seed,cy*17+seed*3)%1000)/1000*tot;
 for(const s of 'farec'){r-=w[s];if(r<=0)return sc._solo[k]=s}return sc._solo[k]='f'}
// a mancha muda de forma nas bordas da célula (para não parecer xadrez)
function soloTile(sc,x,y,P){const j=(H(x*7+3,y*11+5)%5)-2,i=(H(x*13+1,y*5+9)%5)-2;return soloEm(sc,x+(Math.abs(j)>1?Math.sign(j):0),y+(Math.abs(i)>1?Math.sign(i):0),P)}
const soloCova=(P,i)=>{const sc=cenaDe(P);const cv=sc&&sc.covas&&sc.covas[i];return cv?soloTile(sc,Math.floor(cv.x),Math.floor(cv.y),P):'f'};
// chão: manchas leves (cache por cena, só retângulos: não contamina o canvas)
const SOLO_CV=new Map();
function desenhaManchas(c,sc,P){let cv=SOLO_CV.get(sc);if(!cv||cv._seed!==sc._seed){cv=document.createElement('canvas');cv.width=sc.W*TS;cv.height=sc.H*TS;cv._seed=sc._seed;const g=cv.getContext('2d');
  for(let y=1;y<sc.H-1;y++)for(let x=1;x<sc.W-1;x++){const ch=sc.t[y*sc.W+x];if('Twrp'.includes(ch))continue;const s=soloTile(sc,x,y,P);if(s==='f')continue;const S=SOLOS[s];
   for(let k=0;k<10;k++){const hh=H(x*9+k,y*7+k*3);g.globalAlpha=s==='e'?.32:.24;g.fillStyle=S.cor;g.fillRect(x*TS+hh%14,y*TS+(hh>>4)%14,2+(hh>>8)%3,1+(hh>>10)%2)}
   if(s==='r'){const hh=H(x*3,y*5);g.globalAlpha=.6;g.fillStyle='#B8B0A0';g.fillRect(x*TS+hh%12,y*TS+(hh>>5)%12,2,2);g.fillStyle='#6A625A';g.fillRect(x*TS+hh%12+1,y*TS+(hh>>5)%12+1,1,1)}
   if(s==='e'&&H(x,y)%3===0){g.globalAlpha=.45;g.fillStyle='#5A8AA0';g.fillRect(x*TS+3,y*TS+6,6,2);g.fillStyle='#8ABAD0';g.fillRect(x*TS+4,y*TS+6,3,1)}
   if(s==='c'&&H(x,y)%2===0){g.globalAlpha=.4;g.fillStyle='#6A3A22';g.fillRect(x*TS+4,y*TS+5,5,1);g.fillRect(x*TS+8,y*TS+6,1,4)}}
  g.globalAlpha=1;SOLO_CV.set(sc,cv)}
 c.drawImage(cv,0,0)}
const pradDaCena=sc=>{for(const P of (G&&G.prads)||[])if(P&&P.fase!=='fim'&&cenaDe(P)===sc)return P;return null};
{const dp0=drawPradArea;drawPradArea=function(c,t){if(scene&&scene.covas&&G){const P=pradDaCena(scene);if(P&&P.fase==='acomp')desenhaManchas(c,scene,P)}return dp0(c,t)}}

/* ===== fatores do crescimento ===== */
const carinha=v=>v>=1.08?['bom','g']:v>=.92?['ok','']:['ruim','r'];
function aguaFator(P,sp,solo){const m=mes(),seca=[5,6,7,8].includes(m),umido=G.clima==='chuva'||G.clima==='tempestade';let v=1;
 if(P&&P.plano&&P.plano.irrig)v=1.1;else if(umido)v=1.1;else if(seca||(P&&P.f&&P.f.umid==='seco'))v=solo==='e'?1:.75;
 if(solo==='e'&&umido&&!crescDe(sp)[3].includes('e'))v=Math.min(v,.8);return v}
function fatoresCova(P,i){const c=P.cv[i],sp=c.sp,solo=soloCova(P,i);
 return {solo:[afinidade(sp,solo),SOLOS[solo].n],adubo:[c.ad>0?(c.adF||1.2):1,c.ad>0?`adubada (${c.ad} dia${c.ad>1?'s':''})`:'sem adubo'],
  muda:[P.qMuda||1,(P.qMuda||1)>1.02?'muda de primeira':(P.qMuda||1)<.98?'muda fraca':'muda comum'],agua:[aguaFator(P,sp,solo),G.clima==='chuva'?'chuva':(P.plano&&P.plano.irrig)?'irrigação':[5,6,7,8].includes(mes())?'época seca':'normal']}}
const fatorTotal=F=>F.solo[0]*F.adubo[0]*F.muda[0]*F.agua[0];
// qualidade da muda que sai do viveiro agora (substrato, recipiente, equipamento do "Meu viveiro")
function qualidadeMuda(){let q=1;if(typeof mvEfeito==='function')q*=mvEfeito('qmuda');return Math.round(q*100)/100}
function faseArv(sp,alt){if(alt<.9)return 'muda';const fr=alt/altMaxDe(sp);if(alt<2||fr<.18)return 'a';if(fr<.45)return 'b';if(fr<.75)return 'c';return 'adulta'}
const FASE_N={muda:'Muda',a:'Arvoreta',b:'Árvore jovem',c:'Árvore média',adulta:'Adulta'};

// cresce cada cova pela espécie e pelos fatores; o ritmo médio do projeto continua o de antes
function cresceCovas(P,dAlt,antes){const vivas=[];for(let i=0;i<P.cv.length;i++)if(P.cv[i]&&P.cv[i].viva)vivas.push(i);if(!vivas.length||dAlt<=0)return;
 const rm=vivas.reduce((a,i)=>a+ritmoSp(P.cv[i].sp),0)/vivas.length;
 for(const i of vivas){const c=P.cv[i],a0=antes&&antes[i]!=null?antes[i]:c.alt,mx=altMaxDe(c.sp),F=fatoresCova(P,i),freio=Math.max(.12,1-Math.pow(a0/mx,2)),hh=.9+.2*(H(i*17+(P.seed||1),i*5)%100/100);
  c.alt=Math.min(mx,a0+dAlt*ritmoSp(c.sp)/rm*fatorTotal(F)*freio*hh);if(c.ad>0)c.ad--;
  if(F.solo[0]<.7)c.sa=clamp(c.sa-.01,.2,1)}
 P.alt=vivas.reduce((a,i)=>a+P.cv[i].alt,0)/vivas.length}
function guardaHist(P){if(!P.cv)return;const sem=Math.floor((G.dia-(P.diaImpl||0))/7);for(const c of P.cv){if(!c||!c.viva)continue;c.h=c.h||[];if(c.h.length<=sem){while(c.h.length<sem)c.h.push(c.h.length?c.h[c.h.length-1]:.35);c.h.push(+c.alt.toFixed(2))}if(c.h.length>60)c.h=c.h.slice(-60)}}
{const dp0=diaPrad;diaPrad=function(msgs){const lista=(G.prads||[]).filter(p=>p&&p.fase==='acomp'&&p.cv),snap=lista.map(p=>[p,p.alt,p.cv.map(c=>c?c.alt:null)]);dp0(msgs);
 for(const [P,a0,antes] of snap){if(P.fase!=='acomp'||!P.cv)continue;
  const dAlt=Math.max(0,P.alt-a0);cresceCovas(P,dAlt,antes);guardaHist(P)}}}
{const ae0=avancaEtapa;avancaEtapa=function(){const lista=((G.prads&&G.prads.length)?G.prads:[G.prad]).filter(p=>p&&p.fase==='acomp'&&p.cv),snap=lista.map(p=>p.cv.map(c=>c?c.alt:null));ae0();
 lista.forEach((P,k)=>{cresceCovas(P,.5,snap[k]);guardaHist(P)})}}
{const im0=implantar;implantar=function(){const P=G.prad,f0=P&&P.fase;im0();if(P&&P.fase==='acomp'&&f0!=='acomp'){P.qMuda=qualidadeMuda();guardaHist(P)}}}

/* ===== desenho das fases (sprites) ===== */
SPRITES.fases={};carregarAtlas('fases',(k,cv)=>{const i=k.lastIndexOf('-'),id=k.slice(0,i),v=k.slice(i+1);(SPRITES.fases[id]=SPRITES.fases[id]||{})[v]=cv});
function spriteFase(sp,f){if(f==='adulta'){const S=SPRITES.arvores&&SPRITES.arvores[sp];const im=S&&S.folhas;return spriteOk(im)?[im,72,84,36,78]:null}
 const S=SPRITES.fases[sp];const im=S&&S[f];return spriteOk(im)?[im,56,68,28,67]:null}
{const da0=drawArvPrad;drawArvPrad=function(c,X,Y,sp,a,t,i){const f=faseArv(sp,a),s=f!=='muda'&&spriteFase(sp,f);if(!s)return da0(c,X,Y,sp,a,t,i);
 const [im,w,h,ax,ay]=s;R(c,'rgba(0,0,0,.18)',X-Math.round(w/6),Y-1,Math.round(w/3),3);
 if(typeof balancaCopa==='function')balancaCopa(c,im,X-ax,Y-ay,w,h,t,i+X/TS,Y);else desenhaBalancando(c,im,X-ax,Y-ay,w,h,t,i)}}
// agrofloresta: árvore nativa usa as fases (a, b, c) conforme o progresso
{const dg0=drawAgro;drawAgro=function(c,o,t){const p=G&&G.agro&&G.agro.p[o.i];if(!p||p.c!=='nat'||p.prog<.25)return dg0(c,o,t);
 const f=p.prog<.5?'a':p.prog<.85?'b':'c',s=spriteFase(p.sp,f);if(!s)return dg0(c,o,t);const [im,w,h,ax,ay]=s,X=o.x*TS+8,Y=o.y*TS+14;
 R(c,'rgba(0,0,0,.18)',X-8,Y-1,16,3);desenhaBalancando(c,im,X-ax,Y-ay,w,h,t,o.i);
 if(p.prog>=1&&FRUTA_NAT[p.sp]&&Math.floor(t*2+o.i)%4===0){R(c,'#FFF4B0',X+4,Y-20,3,3);R(c,'#F2C230',X+5,Y-21,1,5);R(c,'#F2C230',X+3,Y-19,5,1)}}}

/* ===== agrofloresta: ritmo da espécie, mancha de solo e estrato de verdade ===== */
function soloAgro(i){const sc=SCN.agro;if(!sc)return 'f';sc._seed=sc._seed||911;const o=sc.objs&&sc.objs.find(q=>q.k==='agro'&&q.i==i);return o?soloTile(sc,o.x,o.y,{f:{umid:'normal',compact:'média',fert:'média'},seed:3}):'f'}
{const an0=agroNoite;agroNoite=function(msgs){const A=G.agro,snap={};for(const k in A.p){const p=A.p[k];if(p&&p.c==='nat'&&p.prog<1)snap[k]=p.prog}an0(msgs);
 for(const k in snap){const p=A.p[k];if(!p||p.c!=='nat')continue;const d=p.prog-snap[k];if(d<=0)continue;const f=Math.min(1.8,ritmoSp(p.sp)*afinidade(p.sp,soloAgro(k)));p.prog=Math.min(1,snap[k]+d*f)}}}
{const e0=estratoDe;estratoDe=p=>p&&p.c==='nat'?({sub:'medio',dossel:'alto',emer:'emergente'})[estratoSp(p.sp)]||'alto':e0(p)}

/* ===== fichas: cova, projeto e agrofloresta ===== */
function curvaCanvas(P,i){const c=P.cv[i],mx=altMaxDe(c.sp);return `<canvas class="curva" width="240" height="90" data-p="${(G.prads||[]).indexOf(P)}" data-i="${i}" style="width:100%;max-width:320px;image-rendering:pixelated;background:#F4EFE0;border:1px solid #C8B898"></canvas><p class="sm dim">Linha verde: altura esperada da ${SP[c.sp].nome} em bom lugar. Pontos: a altura desta árvore, semana a semana. Adulta chega a uns ${mx} m.</p>`}
function pintaCurvas(root){root.querySelectorAll('canvas.curva').forEach(cv=>{const P=(G.prads||[])[+cv.dataset.p]||G.prad,i=+cv.dataset.i,c=P&&P.cv&&P.cv[i];if(!c)return;const g=cv.getContext('2d'),W=cv.width,Ht=cv.height;
 const pts=(c.h||[]).concat([c.alt]),n=Math.max(12,pts.length+4),esp=[];let a=.35;for(let s=0;s<n;s++){esp.push(a);a=Math.min(altMaxDe(c.sp),a+7*.042*ritmoSp(c.sp)*1.1*Math.max(.12,1-Math.pow(a/altMaxDe(c.sp),2)))}
 const top=Math.max(2,...esp,...pts)*1.1,xx=s=>6+s*(W-12)/(n-1),yy=v=>Ht-8-v/top*(Ht-16);
 g.fillStyle='#C8B898';for(let m=0;m<=top;m+=Math.max(1,Math.round(top/4))){g.fillRect(4,yy(m),W-8,1);g.fillText&&g.fillText(m+' m',W-28,yy(m)-1)}
 g.fillStyle='#3E8A44';for(let s=0;s<n-1;s++){const steps=8;for(let k=0;k<steps;k++){const v=esp[s]+(esp[s+1]-esp[s])*k/steps;g.fillRect(Math.round(xx(s)+k*(xx(1)-xx(0))/steps),Math.round(yy(v)),1,1)}}
 g.fillStyle='#B8742E';pts.forEach((v,s)=>g.fillRect(Math.round(xx(s))-1,Math.round(yy(v))-1,3,3));g.fillStyle='#4A2A10';g.fillRect(Math.round(xx(pts.length-1))-2,Math.round(yy(pts[pts.length-1]))-2,5,5)})}
function htmlFatores(F,total){const lin=(k,n)=>{const [v,t]=F[k],[cn,cl]=carinha(v);return `<span class="tag ${cl}" title="${t}">${n}: ${cn}</span>`};
 return `<p class="sm"><b>Ritmo agora: ${Math.round(total*100)}%</b> ${lin('solo','Solo')} ${lin('adubo','Adubo')} ${lin('muda','Muda')} ${lin('agua','Água')}</p>`}
{const a0=ACAO_OBJ.arvprad;ACAO_OBJ.arvprad=o=>{a0(o);const P=G.prad,k=P&&P.cv&&P.cv[o.i],sh=document.getElementById('sheet');if(!k||sh.hidden)return;const C=crescDe(k.sp),F=fatoresCova(P,o.i),solo=soloCova(P,o.i),bb=sh.querySelector('.bb');
 const temTrado=typeof tem==='function'&&tem('trado');
 bb.insertAdjacentHTML('afterbegin',`<div class="card"><p class="sm"><b>${FASE_N[faseArv(k.sp,k.alt)]}</b> · estrato <b>${ESTRATO[C[1]].n.toLowerCase()}</b> (adulta com ~${C[0]} m) · crescimento <b>${RITMO_N[C[2]]}</b>${CRESC_EST.includes(k.sp)?' ⚠️':''}</p>
  <p class="sm">Mancha de solo: <b>${temTrado||solo==='e'||solo==='r'?SOLOS[solo].n:'?'}</b>${temTrado?` · ${SOLOS[solo].t}`:' (use o trado para saber)'}. Essa espécie gosta de: ${C[3].split('').map(s=>SOLOS[s].n.toLowerCase()).join(', ')||'quase todos'}.</p>${htmlFatores(F,fatorTotal(F))}${curvaCanvas(P,o.i)}
  <div class="row"><button data-fn="adubaCova" data-i="${o.i}">Adubar esta cova (1 adubo da mochila)</button></div></div>`);pintaCurvas(sh)}}
SHEETFN.adubaCova=ds=>{const P=G.prad,c=P&&P.cv&&P.cv[+ds.i];if(!c)return;const k=Object.keys(G.bolsa).find(x=>x.startsWith('ad_')&&G.bolsa[x]>0);if(!k)return toast('Sem adubo na mochila. A Agropecuária vende.');
 if(!cansa(2))return;G.bolsa[k]--;const A=ADUBOS[BOLSA[k].adubo]||{f:1.2,d:8};c.ad=Math.round(A.d*1.5);c.adF=Math.min(1.3,A.f);sfx('coleta');toast(`Cova adubada com ${BOLSA[k].n.toLowerCase()}: cresce mais por ${c.ad} dias.`);fecharSheet()};
// painel do projeto: estratos e fases
function htmlEstratos(P){if(!P.cv)return '';const cont={sub:0,dossel:0,emer:0},fas={muda:0,a:0,b:0,c:0,adulta:0};let n=0;for(const c of P.cv){if(!c||!c.viva)continue;n++;cont[estratoSp(c.sp)]++;fas[faseArv(c.sp,c.alt)]++}if(!n)return '';
 const barra=Object.keys(cont).map(k=>`<i style="display:inline-block;height:10px;width:${Math.round(cont[k]/n*100)}%;background:${ESTRATO[k].cor}"></i>`).join('');
 return `<h3>Estratos e fases das árvores</h3><div style="background:#E8E0C8;border:1px solid #C8B898;line-height:0">${barra}</div><p class="sm">${Object.keys(cont).map(k=>`<b style="color:${ESTRATO[k].cor}">■</b> ${ESTRATO[k].n}: ${Math.round(cont[k]/n*100)}%`).join(' · ')}</p>
  <p class="sm dim">Fases: ${Object.keys(fas).filter(k=>fas[k]).map(k=>`${FASE_N[k].toLowerCase()} ${fas[k]}`).join(' · ')}. Uma mata saudável tem os três estratos: pioneiras de sub-bosque fazem sombra logo, e as de dossel e emergentes passam por cima com os anos.</p>`}
{const pp0=painelPrad;painelPrad=function(){const r=pp0.apply(this,arguments);const P=G.prad,sh=document.getElementById('sheet');if(P&&P.fase==='acomp'&&P.cv&&!sh.hidden){const bb=sh.querySelector('.bb');const h=htmlEstratos(P);if(bb&&h&&!bb.querySelector('.estratos'))bb.insertAdjacentHTML('beforeend',`<div class="estratos">${h}</div>`)}return r}}
// agrofloresta: a ficha do canteiro com árvore nativa mostra fase, estrato e solo
{const ai0=agroInfo;agroInfo=function(i){const r=ai0.apply(this,arguments);const p=G.agro.p[i],sh=document.getElementById('sheet');if(p&&p.c==='nat'&&!sh.hidden){const C=crescDe(p.sp),s=soloAgro(i),af=afinidade(p.sp,s),[cn,cl]=carinha(af);
 sh.querySelector('.bb')?.insertAdjacentHTML('afterbegin',`<p class="sm">Estrato <b>${ESTRATO[C[1]].n.toLowerCase()}</b> · crescimento <b>${RITMO_N[C[2]]}</b> · solo <b>${SOLOS[s].n.toLowerCase()}</b> <span class="tag ${cl}">${cn} para essa espécie</span></p>`)}return r}}
/* ===== planejador de covas: a mancha aparece e entra na sugestão automática ===== */
{const g0=garantirExtra;garantirExtra=function(){g0();for(const P of (G.prads||[]))if(P&&P.fase==='acomp'&&P.qMuda==null)P.qMuda=1}}
// livro do saber
SABER.crescimento={cat:'prad',t:'Por que umas crescem mais rápido',pags:[
 `<p>Cada espécie tem o seu ritmo. Pioneiras como a embaúba, o guapuruvu e a sumaúma crescem rápido, até 2 ou 3 metros por ano, e vivem menos. Espécies de mata madura, como o pau-brasil, a peroba e o jequitibá, crescem devagar, às vezes menos de meio metro por ano, mas vivem séculos.</p>`,
 `<p>O estrato é a "altura" em que a árvore vive na mata: sub-bosque (baixas, na sombra), dossel (o teto das copas) e emergentes (gigantes acima do teto). Um bom plantio de restauração mistura os três: as rápidas fazem sombra logo e as lentas formam a mata do futuro.</p>`,
 `<p>O lugar também conta. Solo encharcado afoga a raiz de quem não está acostumado, mas é a casa do guanandi, do buriti e do ingá. Solo raso e seco é o lar das plantas da Caatinga e do Cerrado. Muda bem formada no viveiro, adubo na cova e água na época seca aceleram tudo.</p>`,
 `<p>Fontes: Lorenzi, Árvores Brasileiras; Carvalho, Espécies Arbóreas Brasileiras (Embrapa). Os números do jogo são arredondados e o tempo é acelerado.</p>`]};
