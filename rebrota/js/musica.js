"use strict";
/* ---------- música e sons de ambiente (versão 1.5.0) ----------
   Músicas: composições originais, montadas na hora a partir de uma sequência de acordes e de um ritmo
   brasileiro (xote, baião, valsa/rasqueado, milonga, marcha ou "floresta", bem lento). Cada faixa tem
   partes A, B e C numa ordem como A A B A C B; as frases são sorteadas com uma semente fixa, então a
   mesma faixa é sempre igual, mas cada lugar e cada hora do dia tem várias faixas diferentes.
   Depois de cada faixa vem um silêncio de 20 a 45 segundos só com os sons do lugar, e então outra.
   Sons de ambiente: vento, chuva, trovão, ondas e bichos brasileiros sintetizados (bem-te-vi,
   sabiá-laranjeira, quero-quero, seriema, araponga, tucano, arara, bugio, urutau, grilos, sapos,
   cigarras, gado, galinhas e gaivotas), cada um no bioma e na hora certos. */
const ESC={maior:[0,2,4,5,7,9,11],menor:[0,2,3,5,7,8,10],dorico:[0,2,3,5,7,9,10],mixo:[0,2,4,5,7,9,10]};
// A/B/C: grau do acorde (0 = I, 3 = IV, 4 = V...) em cada um dos 8 compassos da parte
const FAIXAS={
 viveiro:[
  {n:'Manhã no viveiro',raiz:60,esc:'maior',bpm:100,est:'xote',w:'square',A:[0,0,3,4,0,5,3,4],B:[3,3,0,0,1,4,0,4],C:[5,5,3,3,0,4,0,0],forma:'AABACA'},
  {n:'Regador de lata',raiz:67,esc:'mixo',bpm:116,est:'baiao',w:'square',A:[0,0,6,0,0,0,6,4],B:[3,3,0,0,3,3,4,4],forma:'AABAB'},
  {n:'Tarde de sombrite',raiz:65,esc:'maior',bpm:84,est:'calmo',w:'triangle',A:[0,2,3,4,0,2,1,4],B:[5,3,0,4,5,3,4,4],forma:'ABAB'}],
 noite:[
  {n:'Noite de grilos',raiz:57,esc:'menor',bpm:62,est:'calmo',w:'sine',A:[0,5,3,4,0,5,3,0],B:[2,5,3,0,2,5,4,4],forma:'ABA'},
  {n:'Lua no sombrite',raiz:62,esc:'dorico',bpm:58,est:'floresta',w:'sine',A:[0,0,3,3,0,0,4,4],B:[6,6,3,3,0,0,0,0],forma:'AB'}],
 chuva:[
  {n:'Dia de chuva',raiz:57,esc:'menor',bpm:70,est:'calmo',w:'triangle',A:[0,3,6,2,0,3,4,4],B:[5,6,0,0,5,6,4,4],forma:'AABA'}],
 mata:[
  {n:'Trilha da mata',raiz:62,esc:'dorico',bpm:76,est:'calmo',w:'triangle',A:[0,3,0,3,6,3,0,0],B:[2,3,4,4,2,3,0,0],forma:'AABA'},
  {n:'Sabiá na copa',raiz:67,esc:'maior',bpm:96,est:'valsa',w:'triangle',A:[0,0,4,4,4,4,0,0],B:[3,3,0,0,4,4,0,0],forma:'AABA'}],
 restinga:[
  {n:'Brisa da restinga',raiz:63,esc:'maior',bpm:88,est:'valsa',w:'sine',A:[0,0,3,3,4,4,0,0],B:[5,5,3,3,1,1,4,4],forma:'AABA'}],
 vila:[
  {n:'Feira da vila',raiz:60,esc:'maior',bpm:120,est:'marcha',w:'square',A:[0,0,4,4,4,4,0,0],B:[3,3,0,0,4,4,0,0],C:[5,5,1,1,4,4,0,0],forma:'AABACA'},
  {n:'Forró da Agropecuária',raiz:57,esc:'mixo',bpm:124,est:'baiao',w:'square',A:[0,0,6,6,0,0,6,4],B:[3,3,0,0,3,3,4,0],forma:'AABAB'}],
 casa:[
  {n:'Café com bolo',raiz:65,esc:'maior',bpm:70,est:'calmo',w:'triangle',A:[0,5,1,4,0,5,1,4],B:[3,4,2,5,1,4,0,0],forma:'AABA'},
  {n:'Rede na varanda',raiz:58,esc:'maior',bpm:76,est:'valsa',w:'triangle',A:[0,0,4,4,4,4,0,0],B:[3,3,0,0,1,4,0,0],forma:'ABAB'}],
 agro:[
  {n:'Roça sintrópica',raiz:62,esc:'maior',bpm:104,est:'xote',w:'square',A:[0,0,3,3,4,4,0,0],B:[5,5,3,3,1,1,4,4],forma:'AABA'}],
 prad:[
  {n:'Mutirão',raiz:64,esc:'menor',bpm:112,est:'baiao',w:'square',A:[0,0,6,6,5,5,4,4],B:[2,2,6,6,5,5,4,0],forma:'AABAB'}],
 cerrado:[
  {n:'Vereda',raiz:67,esc:'mixo',bpm:96,est:'xote',w:'triangle',A:[0,0,6,6,3,3,0,0],B:[3,3,0,0,6,6,4,4],forma:'AABA'},
  {n:'Pequi maduro',raiz:69,esc:'maior',bpm:100,est:'valsa',w:'triangle',A:[0,0,4,4,4,4,0,0],B:[3,3,0,0,4,4,0,0],forma:'ABAB'}],
 caatinga:[
  {n:'Asa do vento',raiz:62,esc:'mixo',bpm:118,est:'baiao',w:'square',A:[0,0,6,0,0,0,6,4],B:[3,3,6,6,0,0,4,4],forma:'AABAB'}],
 amazonia:[
  {n:'Rio grande',raiz:64,esc:'dorico',bpm:64,est:'floresta',w:'sine',A:[0,0,3,3,0,0,6,6],B:[2,2,3,3,6,6,0,0],forma:'ABAB'}],
 pantanal:[
  {n:'Comitiva no alagado',raiz:60,esc:'maior',bpm:96,est:'valsa',w:'triangle',A:[0,0,4,4,4,4,0,0],B:[3,3,0,0,4,4,0,0],C:[5,5,1,1,4,4,0,0],forma:'AABACA'}],
 pampa:[
  {n:'Coxilha',raiz:57,esc:'menor',bpm:84,est:'milonga',w:'triangle',A:[0,0,3,3,4,4,0,0],B:[5,5,3,3,4,4,0,0],forma:'AABA'}],
 mini:[
  {n:'Corre-corre',raiz:72,esc:'maior',bpm:150,est:'baiao',w:'square',A:[0,0,3,4,0,0,3,4],B:[3,3,0,0,4,4,0,0],forma:'ABAB'}]};
FAIXAS.vivnpc=FAIXAS.viveiro;FAIXAS.primaria=FAIXAS.mata;FAIXAS.galpaoint=FAIXAS.casa;
// ritmos da melodia (posição e duração em semicolcheias) e do baixo (posição, nota, duração)
const RIT={
 xote:[[[0,4],[4,2],[6,2],[8,4],[12,4]],[[0,2],[2,2],[4,4],[8,2],[10,2],[12,4]],[[0,6],[6,2],[8,8]],[[2,2],[4,2],[6,2],[8,4],[12,2],[14,2]]],
 baiao:[[[0,3],[3,3],[6,2],[8,4],[12,4]],[[0,2],[2,2],[4,2],[6,2],[8,3],[11,5]],[[0,3],[3,5],[8,2],[10,2],[12,4]],[[2,2],[4,2],[6,2],[8,3],[11,3],[14,2]]],
 calmo:[[[0,8],[8,8]],[[0,4],[4,4],[8,8]],[[0,6],[6,2],[8,8]],[[0,12],[12,4]]],
 marcha:[[[0,4],[4,4],[8,4],[12,4]],[[0,2],[2,2],[4,4],[8,2],[10,2],[12,4]],[[0,4],[4,2],[6,2],[8,8]]],
 valsa:[[[0,4],[4,4],[8,4]],[[0,8],[8,4]],[[0,4],[4,2],[6,2],[8,4]],[[0,6],[6,2],[8,4]]],
 milonga:[[[0,3],[3,3],[6,2],[8,8]],[[0,3],[3,3],[6,2],[8,3],[11,3],[14,2]],[[0,8],[8,3],[11,5]]],
 floresta:[[[0,12],[12,4]],[[0,16]],[[4,4],[8,8]],[[0,6],[6,10]]]};
const BAIXO={xote:[[0,'r',4],[6,'r',2],[8,'f',4],[12,'r',2],[14,'f',2]],baiao:[[0,'r',3],[3,'r',3],[8,'f',4],[12,'r',2]],calmo:[[0,'r',8],[8,'f',8]],
 marcha:[[0,'r',4],[4,'f',4],[8,'r',4],[12,'f',4]],valsa:[[0,'r',4]],milonga:[[0,'r',3],[3,'f',3],[6,'o',2],[8,'r',3],[11,'f',3],[14,'o',2]],floresta:[[0,'r',16]]};
const PERC={xote:[[0,'k'],[8,'k'],[2,'t'],[6,'t'],[10,'t'],[14,'t']],baiao:[[0,'k'],[3,'k'],[8,'k2'],...[...Array(16).keys()].map(i=>[i,i%2?'t':'t2'])],
 marcha:[[0,'k'],[8,'k'],[4,'s'],[12,'s']],valsa:[[0,'k2']],milonga:[[0,'k2'],[3,'k2'],[6,'k2']]};
const strHash=s=>{let h=2166136261;for(const ch of s)h=Math.imul(h^ch.charCodeAt(0),16777619);return h>>>0};
function compor(tr){const r=mulberry(strHash(tr.n)),es=ESC[tr.esc],L=tr.est==='valsa'?12:16,rits=RIT[tr.est],pk=a=>a[Math.floor(r()*a.length)];
 const midi=i=>tr.raiz+12*Math.floor(i/7)+es[((i%7)+7)%7];
 const partes={};for(const s of ['A','B','C'])if(tr[s]){const rA=pk(rits),rB=pk(rits);let p=7+tr[s][0];
  partes[s]=tr[s].map((deg,b)=>{const ult=b===tr[s].length-1,rit=ult?[[0,L]]:(b%2?rB:rA),ct=[deg,deg+2,deg+4].flatMap(d=>[d,d+7,d+14]).filter(i=>i>=4&&i<=16);
   return rit.map(([pos,dur],j)=>{if(ult){p=ct.filter(i=>(i-deg)%7===0).sort((a,b)=>Math.abs(a-p)-Math.abs(b-p))[0]??p}
    else if(j===0||pos%8===0){const o=ct.slice().sort((a,b)=>Math.abs(a-p)-Math.abs(b-p));p=o[r()<.7?0:1]??p}else p=Math.max(4,Math.min(16,p+pk([-1,1,1,-1,2,-2,0,-1])));
    const pausa=j>0&&!ult&&r()<(tr.est==='floresta'?.3:.07);return pausa?null:[pos,dur,midi(p)]}).filter(Boolean)})}
 const ev=[],vistas={};let base=0;const stepDur=60/tr.bpm/4;
 for(const s of tr.forma){const rep=vistas[s]=(vistas[s]||0)+1;const degs=tr[s];
  degs.forEach((deg,b)=>{const b0=base+b*L,raizA=tr.raiz-24+es[deg%7]+(deg>=7?12:0),quinta=tr.raiz-24+es[(deg+4)%7]+((deg+4)>=7?12:0),acorde=[deg,deg+2,deg+4].map(i=>tr.raiz-12+12*Math.floor(i/7)+es[i%7]);
   for(const [pos,dur,m] of partes[s][b])ev.push([b0+pos,'m',m,dur]);
   for(const [pos,q,dur] of BAIXO[tr.est])ev.push([b0+pos,'b',q==='r'?raizA:q==='f'?quinta:raizA+12,dur]);
   if(tr.est==='valsa')for(const pos of [4,8])for(const m of acorde)ev.push([b0+pos,'c',m,3]);
   if(s!=='A'||tr.est==='calmo'||tr.est==='floresta')for(const m of acorde)ev.push([b0,'pad',m,L]);
   if(rep>1&&tr.est!=='floresta')for(let i=0;i<L;i+=4)ev.push([b0+i+2,'arp',acorde[(i/4+b)%3]+24,2]);
   for(const [pos,k] of (PERC[tr.est]||[]))if(pos<L)ev.push([b0+pos,'p',k,1])});
  base+=degs.length*L}
 ev.sort((a,b)=>a[0]-b[0]);return{ev,len:base,stepDur}}
const COMPOSTAS={};
function faixaDe(pool){const l=FAIXAS[pool]||FAIXAS.viveiro;let tr=l[Math.floor(Math.random()*l.length)];if(l.length>1&&AU.ultFaixa===tr.n)tr=l[(l.indexOf(tr)+1)%l.length];AU.ultFaixa=tr.n;
 return {tr,sc:COMPOSTAS[tr.n]||(COMPOSTAS[tr.n]=compor(tr)),i:0}}
const noiteAgora=()=>G&&(G.hora>=18.5*60||G.hora<5*60);
function musicaAlvo(){if(!G)return 'casa';if(!document.getElementById('mg').hidden)return 'mini';const n=scene.nome;if(n==='casa'||n==='galpaoint'||n==='museu')return 'casa';
 if(noiteAgora())return 'noite';if(G.clima==='chuva'||G.clima==='tempestade')return 'chuva';return FAIXAS[n]?n:'viveiro'}
function tocaEvento(e,t,sd,tr){const [,v,m,dur]=e,d=dur*sd;
 if(v==='m')nota(n2f(m),t,Math.max(.12,d*1.05),tr.w,tr.w==='square'?.04:tr.w==='sine'?.1:.085);
 else if(v==='b')nota(n2f(m),t,Math.max(.15,d*.95),'triangle',.12);
 else if(v==='c')nota(n2f(m),t,d,'triangle',.035);
 else if(v==='pad')nota(n2f(m),t,d*.98,'sine',.03);
 else if(v==='arp')nota(n2f(m),t,d*1.2,'sine',.035);
 else if(v==='p'){if(m==='k')ruido(t,.09,.12,220);else if(m==='k2')ruido(t,.07,.07,180);else if(m==='t')ruido(t,.04,.05,6000);else if(m==='t2')ruido(t,.02,.025,6000);else if(m==='s')ruido(t,.08,.07,1800)}}
function tickMusica(){const c=AU.ctx;if(!c||c.state!=='running')return;tickAmb();if(!AU.on)return;const alvo=musicaAlvo();
 if(alvo!==AU.cur){AU.cur=alvo;AU.fx=null;AU.silAte=c.currentTime+.4}
 if(!AU.fx){if(c.currentTime<AU.silAte)return;AU.fx=faixaDe(AU.cur);AU.next=c.currentTime+.1;AU.fx.i=0;AU.fx.t0=AU.next}
 const F=AU.fx,S=F.sc;
 while(F.i<S.ev.length){const e=S.ev[F.i],t=F.t0+e[0]*S.stepDur;if(t>c.currentTime+.3)break;if(t>=c.currentTime-.05)tocaEvento(e,t,S.stepDur,F.tr);F.i++}
 if(F.i>=S.ev.length&&c.currentTime>F.t0+S.len*S.stepDur){AU.fx=null;AU.silAte=c.currentTime+(AU.cur==='mini'?1:20+Math.random()*25)}}

/* ---------- sons de ambiente ---------- */
const AMB={
 viveiro:{vento:.22,dia:{bemtevi:2,sabia:2,queroquero:.7,cigarra:.6},noite:{grilo:20,urutau:.3,sapo:1}},
 vila:{vento:.18,dia:{bemtevi:2,sabia:.6,queroquero:.4},noite:{grilo:12}},
 agro:{vento:.22,dia:{bemtevi:1.5,sabia:2,cigarra:.8,galinha:3},noite:{grilo:20,sapo:1}},
 mata:{vento:.1,dia:{sabia:3,araponga:.6,tucano:.6,bugio:.25,cigarra:.8},noite:{grilo:15,sapo:4,urutau:.8}},
 primaria:{vento:.08,dia:{araponga:1.5,sabia:2,tucano:1,bugio:.5},noite:{grilo:12,sapo:3,urutau:1}},
 restinga:{vento:.35,ondas:.5,dia:{gaivota:1.5,bemtevi:1,sabia:.8},noite:{sapo:3,grilo:10}},
 prad:{vento:.3,dia:{queroquero:1.2,bemtevi:1,seriema:.3,cigarra:.8},noite:{grilo:20}},
 cerrado:{vento:.35,dia:{seriema:1,arara:.5,cigarra:2,bemtevi:.6},noite:{grilo:20,urutau:1}},
 caatinga:{vento:.5,dia:{seriema:.5,cigarra:2.5,bemtevi:.5},noite:{grilo:12,urutau:.5}},
 amazonia:{vento:.06,dia:{arara:1.2,tucano:1.5,bugio:.5,sabia:.5,cigarra:1},noite:{sapo:6,grilo:25,urutau:1}},
 pantanal:{vento:.22,ondas:.15,dia:{arara:1,tucano:.4,bemtevi:1,gado:.5,queroquero:.5},noite:{sapo:8,grilo:20,urutau:.8}},
 pampa:{vento:.6,dia:{queroquero:2,gado:.8,bemtevi:.6},noite:{grilo:15}},
 casa:{vento:.04,dentro:1,dia:{sabia:.6,bemtevi:.4},noite:{grilo:6}}};
AMB.vivnpc=AMB.viveiro;AMB.galpaoint=AMB.casa;
function ambIni(){const c=AU.ctx;if(AU.amb)return;AU.amb=c.createGain();AU.amb.gain.value=.7;AU.amb.connect(AU.master);
 const len=c.sampleRate*3,buf=c.createBuffer(1,len,c.sampleRate),a=buf.getChannelData(0);let last=0;for(let i=0;i<len;i++){const w=Math.random()*2-1;last=(last+.02*w)/1.02;a[i]=w*.6+last*3}
 const fonte=c.createBufferSource();fonte.buffer=buf;fonte.loop=true;fonte.start();AU.camadas={};
 for(const [k,tipo,f,q] of [['vento','bandpass',500,.7],['chuva','highpass',1800,.5],['ondas','lowpass',500,.7]]){const fl=c.createBiquadFilter();fl.type=tipo;fl.frequency.value=f;fl.Q.value=q;const g=c.createGain();g.gain.value=0;fonte.connect(fl);fl.connect(g);g.connect(AU.amb);AU.camadas[k]={fl,g}}}
function osc(t,d,w,f0,f1,v,dest){const c=AU.ctx,o=c.createOscillator(),g=c.createGain();o.type=w;o.frequency.setValueAtTime(f0,t);if(f1&&f1!==f0)o.frequency.exponentialRampToValueAtTime(f1,t+d);
 g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(v,t+Math.min(.02,d/4));g.gain.exponentialRampToValueAtTime(.0001,t+d);o.connect(g);g.connect(dest||AU.amb);o.start(t);o.stop(t+d+.05);return{o,g}}
function ruidoAmb(t,d,v,f,tipo='lowpass'){const c=AU.ctx;if(!AU.nb)ruido(t,.001,.0001,100);const s=c.createBufferSource(),fl=c.createBiquadFilter(),g=c.createGain();s.buffer=AU.nb;s.loop=true;fl.type=tipo;fl.frequency.value=f;
 g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(v,t+Math.min(.3,d/5));g.gain.exponentialRampToValueAtTime(.0001,t+d);s.connect(fl);fl.connect(g);g.connect(AU.amb);s.start(t);s.stop(t+d+.05)}
const rra=(a,b)=>a+Math.random()*(b-a);
const BICHO_SOM={
 bemtevi:t=>{osc(t,.09,'sine',2500,2750,.03);osc(t+.15,.08,'sine',3000,3200,.03);osc(t+.3,.2,'sine',2900,3700,.035)},
 sabia:t=>{const n=3+Math.floor(Math.random()*5);for(let i=0;i<n;i++){const f=rra(1700,3300),d=rra(.07,.18);osc(t,d,'sine',f,f*rra(.9,1.12),.026);osc(t,d,'triangle',f*2,f*2.1,.004);t+=d+rra(.03,.09)}},
 queroquero:t=>{const n=2+Math.floor(Math.random()*3);for(let i=0;i<n;i++){osc(t,.06,'square',3000,2600,.008);osc(t+.08,.09,'square',2800,2300,.008);t+=.28}},
 seriema:t=>{const n=8+Math.floor(Math.random()*6);for(let i=0;i<n;i++){const k=Math.abs(i-n/2)/(n/2);osc(t,.11,'triangle',1500-i*25,950,.03);t+=.12+k*.18}},
 araponga:t=>{const n=2+Math.floor(Math.random()*4);for(let i=0;i<n;i++){osc(t,.14,'triangle',2700,2650,.035);osc(t,.08,'sine',5400,5300,.012);t+=rra(1,1.6)}},
 tucano:t=>{const n=3+Math.floor(Math.random()*3);for(let i=0;i<n;i++){osc(t,.11,'sawtooth',520,420,.012);t+=.22}},
 arara:t=>{const n=1+Math.floor(Math.random()*3);for(let i=0;i<n;i++){const {o}=osc(t,.38,'sawtooth',1100,900,.01);const lfo=AU.ctx.createOscillator(),lg=AU.ctx.createGain();lfo.frequency.value=38;lg.gain.value=180;lfo.connect(lg);lg.connect(o.frequency);lfo.start(t);lfo.stop(t+.4);t+=rra(.5,.9)}},
 bugio:t=>{const n=3+Math.floor(Math.random()*4);for(let i=0;i<n;i++){const d=rra(.9,1.6);ruidoAmb(t,d,.05,380);osc(t,d,'sawtooth',rra(85,110),rra(120,140),.012);t+=d+rra(.1,.4)}},
 urutau:t=>{for(const f of [1000,880,790,700,630]){osc(t,.45,'sine',f,f*.97,.03);t+=.7}},
 grilo:t=>{const f=rra(4200,4700);for(let i=0;i<3;i++)osc(t+i*.055,.03,'sine',f,f,.008)},
 sapo:t=>{const n=3+Math.floor(Math.random()*5),f=rra(150,240);for(let i=0;i<n;i++){osc(t,.07,'square',f,f*.85,.01);t+=rra(.1,.16)}},
 cigarra:t=>{const c=AU.ctx,d=rra(3,7),{o,g}=osc(t,d,'sine',rra(4500,5200),0,.012);const am=c.createOscillator(),ag=c.createGain();am.type='square';am.frequency.value=rra(70,110);ag.gain.value=.006;am.connect(ag);ag.connect(g.gain);am.start(t);am.stop(t+d)},
 gado:t=>{const c=AU.ctx,d=rra(1.1,1.6),o=c.createOscillator(),fl=c.createBiquadFilter(),g=c.createGain();o.type='sawtooth';o.frequency.setValueAtTime(rra(120,140),t);o.frequency.linearRampToValueAtTime(rra(105,115),t+d);
  fl.type='lowpass';fl.frequency.setValueAtTime(300,t);fl.frequency.linearRampToValueAtTime(900,t+d*.4);fl.frequency.linearRampToValueAtTime(350,t+d);g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(.045,t+.2);g.gain.exponentialRampToValueAtTime(.0001,t+d);o.connect(fl);fl.connect(g);g.connect(AU.amb);o.start(t);o.stop(t+d+.05)},
 galinha:t=>{const n=3+Math.floor(Math.random()*4);for(let i=0;i<n;i++){osc(t,.05,'triangle',650,520,.02);t+=rra(.09,.16)}if(Math.random()<.3)osc(t+.1,.35,'triangle',700,950,.02)},
 gaivota:t=>{for(let i=0;i<2;i++){osc(t,.25,'triangle',1900,1300,.02);t+=.32}},
 trovao:t=>{ruidoAmb(t,.18,.12,2500);ruidoAmb(t+.05,rra(2.5,4),.3,140)}};
let AMB_T=0;
function tickAmb(){const c=AU.ctx;if(!G||!AU.master)return;ambIni();const now=performance.now()/1000,dt=Math.min(.5,AMB_T?now-AMB_T:0);AMB_T=now;
 const on=AU.on&&!!scene,A=AMB[scene.nome]||AMB.viveiro,dentro=A.dentro,noite=noiteAgora(),chuva=G.clima==='chuva'?.3:G.clima==='tempestade'?.55:0,t=c.currentTime;
 const alvo={vento:on?A.vento*(G.clima==='tempestade'?2:1)*(.65+.35*Math.sin(t*.23)+.2*Math.sin(t*.71)):0,chuva:on?chuva*(dentro?.35:1):0,ondas:on&&A.ondas?A.ondas*(.55+.45*Math.sin(t*.9)):0};
 for(const k in alvo)AU.camadas[k].g.gain.setTargetAtTime(Math.max(0,alvo[k])*.35,t,.4);AU.camadas.vento.fl.frequency.setTargetAtTime(420+200*Math.sin(t*.37),t,.5);
 if(!on||!dt)return;const tab=noite?A.noite:A.dia,h=G.hora/60;
 for(const k in tab){let r=tab[k];if(k==='bugio'&&h<8)r*=4;if(k==='cigarra'){if(h<10||h>17||chuva)r=0;else if(G.clima==='calor')r*=2}if(k==='galinha'&&!(G.agro&&G.agro.galinheiro))r=0;
  if(chuva&&!['sapo','grilo'].includes(k))r*=.3;if(Math.random()<r*dt/60)BICHO_SOM[k](t+.05+Math.random()*.2)}
 if(G.clima==='tempestade'&&Math.random()<1.5*dt/60)BICHO_SOM.trovao(t+.05)}
