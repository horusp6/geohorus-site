"use strict";
/* ---------- as 34 árvores da 1.17 no resto do jogo ----------
   especies4.js traz os dados. Aqui entram as tabelas dos outros arquivos (solo, crescimento, família, gênero do nome...) e o lugar de
   cada matriz nas cenas. No mangue, as árvores que eram só enfeite viraram espécie: dá para olhar de perto cada uma.
   Carrega depois de clareiras.js, para não plantar em cima de uma clareira. */
{const P=t=>t.split(' ');
 for(const s of P('macauba carnauba pupunha tucuma'))PALMS.add(s);
 for(const s of P('canafistula sucupira visgueiro jatobadocerrado juremapreta espinilho'))LEGUM.add(s);
 for(const s of P('paupombo amescla lobeira murici mandacaru cacau figueira cerejadorio aroeirasalso'))FRUTA_FAUNA.add(s);
 for(const s of P('manguebranco manguepreto salsocrioulo munguba carnauba paupombo'))SOLO_AGUA.add(s);
 for(const s of P('sucupira pauterra jatobadocerrado lobeira macauba murici mandacaru juremapreta pereiro caraiba goncaloalves espinilho aroeirasalso paineira canafistula'))SOLO_SECO.add(s);
 Object.assign(SOLO_EXC,{acoitacavalo:1,caraiba:1,espinilho:1});
 for(const s of P('paineira canafistula sucupira pauterra jatobadocerrado visgueiro acoitacavalo paudalho juremapreta pereiro caraiba mogno munguba espinilho salsocrioulo goncaloalves'))DECIDUAS.add(s);
 for(const s of P('manguebranco manguepreto paupombo manacadaserra acoitacavalo visgueiro paudalho pauterra jatobadocerrado murici goncaloalves mandacaru pereiro mogno cacau tucuma urucum espinilho salsocrioulo'))MT_MASC.add(s);
 Object.assign(FAMILIA,{manguebranco:'Combretaceae',manguepreto:'Acanthaceae',paineira:'Malvaceae',munguba:'Malvaceae',cacau:'Malvaceae',acoitacavalo:'Malvaceae',canafistula:'Fabaceae',sucupira:'Fabaceae',visgueiro:'Fabaceae',jatobadocerrado:'Fabaceae',juremapreta:'Fabaceae',espinilho:'Fabaceae',
  paupombo:'Anacardiaceae',goncaloalves:'Anacardiaceae',aroeirasalso:'Anacardiaceae',quaresmeira:'Melastomataceae',manacadaserra:'Melastomataceae',amescla:'Burseraceae',paudalho:'Phytolaccaceae',figueira:'Moraceae',pauterra:'Vochysiaceae',lobeira:'Solanaceae',macauba:'Arecaceae',carnauba:'Arecaceae',pupunha:'Arecaceae',tucuma:'Arecaceae',
  murici:'Malpighiaceae',mandacaru:'Cactaceae',pereiro:'Apocynaceae',caraiba:'Bignoniaceae',mogno:'Meliaceae',urucum:'Bixaceae',salsocrioulo:'Salicaceae',cerejadorio:'Myrtaceae'});
 Object.assign(FLOR_TIPO,{caraiba:'tubo',canafistula:'legume',sucupira:'legume',jatobadocerrado:'pincel',munguba:'pincel',cerejadorio:'pincel',visgueiro:'pincel',espinilho:'pincel',juremapreta:'espiga',salsocrioulo:'espiga',macauba:'cacho',carnauba:'cacho',pupunha:'cacho',tucuma:'cacho',paineira:'estrela',quaresmeira:'estrela',manacadaserra:'estrela',lobeira:'estrela',urucum:'estrela',mandacaru:'estrela'})}
// [altura adulta (m), estrato, ritmo, solos bons, solos ruins]; quem está em SP17_CRESC_EST é estimativa (⚠️ em docs/crescimento.md)
Object.assign(CRESC,{manguebranco:[10,'dossel','rap','e','arc'],manguepreto:[12,'dossel','mod','e','arc'],paineira:[15,'dossel','rap','fc','e'],canafistula:[25,'dossel','rap','fc','e'],paupombo:[15,'dossel','rap','ef','r'],quaresmeira:[10,'sub','rap','fr','e'],manacadaserra:[8,'sub','rap','fr','e'],
 acoitacavalo:[15,'dossel','mod','fer',''],amescla:[15,'dossel','len','fa','r'],visgueiro:[40,'emer','mod','f','e'],paudalho:[25,'emer','mod','f','ra'],figueira:[15,'dossel','mod','fe','r'],sucupira:[15,'dossel','len','ra','e'],pauterra:[12,'dossel','mod','rc','e'],jatobadocerrado:[12,'dossel','len','ra','e'],lobeira:[5,'sub','rap','acr','e'],macauba:[15,'dossel','len','fa','e'],murici:[6,'sub','mod','ar','e'],
 goncaloalves:[20,'dossel','mod','rf','e'],mandacaru:[8,'sub','mod','ra','e'],carnauba:[15,'dossel','len','ef','r'],juremapreta:[7,'sub','rap','rc','e'],pereiro:[8,'sub','len','ra','e'],caraiba:[15,'dossel','mod','fe','r'],mogno:[45,'emer','mod','f','e'],cacau:[7,'sub','mod','f','rac'],pupunha:[15,'dossel','rap','f','e'],tucuma:[15,'dossel','mlen','fa','e'],urucum:[5,'sub','rap','fa','e'],munguba:[12,'dossel','rap','e','r'],
 espinilho:[5,'sub','mod','rce',''],salsocrioulo:[15,'dossel','rap','ef','r'],aroeirasalso:[8,'sub','rap','rf','e'],cerejadorio:[12,'sub','len','f','ra']});
const SP17_CRESC_EST=['manguebranco','manguepreto','quaresmeira','manacadaserra','figueira','murici','mandacaru','carnauba','cacau','pupunha','tucuma','urucum','munguba','espinilho','visgueiro','macauba'];
CRESC_EST.push(...SP17_CRESC_EST);

// altura escrita na ficha: a das árvores novas vem da tabela de crescimento, não do formato da copa
PORTE.chapeu='Árvore emergente, de copa larga e chata como um guarda-sol';
{const f0=fichaSp;fichaSp=function(sp){const d=SP[sp];if(!SP_V17[sp])return f0(sp);const k=d.forma||'orig',p0=PORTE[k],h=CRESC[sp][0];
 PORTE[k]=p0.replace(/,? de \d+ a \d+ m\b/,'')+`, de uns ${Math.round(h*.6)} a ${h} m`;try{return f0(sp)}finally{PORTE[k]=p0}}}

/* ===== onde cada matriz cresce ===== */
const MATRIZ17={
 mata:{paineira:1,canafistula:1,paupombo:1,quaresmeira:1},mata2:{paineira:1,canafistula:1,quaresmeira:1,manacadaserra:1,acoitacavalo:1},riacho:{paupombo:2,paudalho:1,figueira:1,acoitacavalo:1},
 primaria:{amescla:2,visgueiro:2,paudalho:1,figueira:1},primaria2:{visgueiro:1,amescla:1,paudalho:1},cachoeira:{manacadaserra:1,quaresmeira:1},
 restinga:{amescla:1,murici:1},mangue:{manguebranco:4,manguepreto:4},
 cerrado:{sucupira:1,pauterra:2,lobeira:2,murici:2,goncaloalves:1},cerrado2:{macauba:2,paupombo:1,goncaloalves:1},cerrado3:{jatobadocerrado:2,pauterra:1,sucupira:1,murici:1,lobeira:1},
 caatinga:{mandacaru:2,juremapreta:2,pereiro:1},caatinga2:{carnauba:3,caraiba:2,juremapreta:1},caatinga3:{mandacaru:2,pereiro:2},lagoa:{carnauba:2,caraiba:1,mandacaru:1},pedrapintada:{mandacaru:1},
 amazonia:{cacau:2,urucum:1,pupunha:2,munguba:1},amazonia2:{munguba:3,urucum:1},amazonia3:{mogno:2,tucuma:2,cacau:1},aldeia:{urucum:1,pupunha:1},
 pantanal:{caraiba:2,macauba:1},pantanal2:{figueira:1,goncaloalves:1,macauba:1},pantanal3:{caraiba:1,salsocrioulo:1},
 pampa:{espinilho:3,aroeirasalso:1},pampa2:{salsocrioulo:3,espinilho:1},pampa3:{cerejadorio:2,aroeirasalso:1,acoitacavalo:1}};
// chão preferido, quando faz diferença (letras de chão da cena)
const CHAO17={manguebranco:'yhB',manguepreto:'yz',carnauba:'skgv',munguba:'fB',salsocrioulo:'gvB'};
// dá para chegar ao lado do objeto andando a partir da maior área livre da cena?
function alcance17(sc){const {W,H}=sc,z=new Int32Array(W*H),n=[0];let k=0;for(let i=0;i<W*H;i++){if(z[i]||sc.solid[i])continue;z[i]=++k;n[k]=0;const q=[i];while(q.length){const j=q.pop(),x=j%W;n[k]++;for(const d of [x?-1:0,x<W-1?1:0,-W,W]){const u=j+d;if(d&&u>=0&&u<W*H&&!z[u]&&!sc.solid[u]){z[u]=k;q.push(u)}}}}
 const m=n.indexOf(Math.max(...n));return o=>{for(let a=-1;a<=o.w;a++)for(let b=-1;b<=o.h;b++){const x=o.x+a,y=o.y+b;if((a<0||a===o.w)!==(b<0||b===o.h)&&x>=0&&y>=0&&x<W&&y<H&&z[y*W+x]===m)return true}return false}}
{const clara=n=>{const s=new Set();if(typeof CLAR!=='undefined')for(const id in CLAR){const [cena]=CLAR[id],Z=CLAR[id].zona,W=SCN[cena]&&SCN[cena].W;if(cena!==n||!Z)continue;for(const i of Z.set)for(let dy=-1;dy<2;dy++)for(let dx=-1;dx<2;dx++)s.add(i+dy*W+dx)}return s};
 for(const n in MATRIZ17){const sc=SCN[n];if(!sc||!sc.base)continue;const Z=clara(n),W=sc.W;
  // longe da entrada, das saídas e do que já dá para usar na cena
  const perto=sc.base.concat(sc.objs).filter(o=>o.act&&o.k!=='arvore');
  for(const [sp,q] of Object.entries(MATRIZ17[n])){const bom=CHAO17[sp],chega=alcance17(sc);
   plantarMatrizes(sc,sp,q,(x,y)=>{if(x<3||y<3||x>W-6||y>sc.H-6||!chega({x,y,w:2,h:2}))return false;for(let b=0;b<2;b++)for(let a=0;a<2;a++){const i=(y+b)*W+x+a;if(Z.has(i)||bom&&!bom.includes(sc.t[i])||'rebx'.includes(sc.t[i])||!bom&&'zy'.includes(sc.t[i]))return false}
    return !perto.some(o=>x+3>o.x&&x-1<o.x+o.w&&y+3>o.y&&y-1<o.y+o.h)})}
  // cena cheia (a mata da entrada): uma árvore de enfeite, a que não tinha nome, vira a espécie que faltou
  const chega=alcance17(sc);for(const [sp,q] of Object.entries(MATRIZ17[n])){let g=sc.base.filter(o=>o.k==='arvore'&&o.sp===sp).length;
   const cand=sc.base.filter(o=>o.k==='deco'&&o.tipo==='grande'&&o.y>4&&o.y<sc.H-5&&chega(o)).sort((a,b)=>H2(a.x*7+sp.length,a.y*3)-H2(b.x*7+sp.length,b.y*3));
   for(const o of cand){if(g>=q)break;if(sc.base.some(b=>b.k==='arvore'&&b.sp===sp&&Math.abs(b.x-o.x)<8))continue;g++;delete o.tipo;delete o.v;Object.assign(o,{k:'arvore',sp,grupo:g,id:n+':'+sp+g,act:1})}}
  delete sc._spDeco}
 if(typeof aplicarRaras==='function'&&SCN.mata.raras)SCN.mata.objs=SCN.mata.base.concat(SCN.mata.extra||[])}

/* ===== o mangue: cada árvore é uma espécie ===== */
// na água fica o mangue-vermelho (raiz em arco); na lama, o preto (raiz de lápis); perto da terra firme, o branco
{const sc=SCN.mangue,W=sc.W,terra=(x,y)=>{for(let b=-3;b<4;b++)for(let a=-3;a<4;a++)if('hB'.includes(sc.t[(y+b)*W+x+a]||'w'))return true;return false};
 for(const o of new Set(sc.base.concat(sc.objs))){if(o.k!=='deco'||o.tipo!=='mangueiro')continue;const h=H2(o.x*5+1,o.y*3+2)%100;if(o.v===3)o.v=h%3;
  o.k='mangueiro';o.act=1;o.sp=sc.t[o.y*W+o.x]==='z'?'manguevermelho':terra(o.x,o.y)?(h<75?'manguebranco':'manguevermelho'):h<50?'manguepreto':h<85?'manguevermelho':'manguebranco'}}
DESENHO_OBJ.mangueiro=(c,o,t)=>{const S=SPRITES.arvores[o.sp],X=o.x*TS,Y=o.y*TS;if(!S||!spriteOk(S.folhas))return pxfObj(c,'chao-agua','r7c1',X+16,Y+16);
 const m=G?mes():7,v=floresce(o.sp,m)&&spriteOk(S.flor)?'flor':'folhas',e=[1,.86,.94][(o.v||0)%3],w=Math.round(72*e),h=Math.round(84*e),im=S[v];
 balancaCopa(c,e===1?im:spriteEsc(im,'mg'+o.sp+v+e,w,h),X+16-w/2,Y+16-h+6*e,w,h,t,o.x+o.y,Y+16)};
ROTULO_OBJ.mangueiro=o=>`${SP[o.sp].nome}: olhar de perto`;
ACAO_OBJ.mangueiro=o=>{fichaSp(o.sp)};
{const af0=abrirFicha;abrirFicha=function(o){if(o&&o.k==='mangueiro'){fichaSp(o.sp);return true}return af0(o)}}
// muda de mandacaru: colunas verdes com espinho, não folhas
{const dm0=drawMuda;drawMuda=function(c,x,y,sp,stage,...r){if(sp!=='mandacaru'||stage<2)return dm0(c,x,y,sp,stage,...r);const h=Math.round(stage*1.5);R(c,'#2E6A48',x-1,y-h,3,h);R(c,'#5AAA78',x,y-h,1,h);if(stage>=5){R(c,'#2E6A48',x+2,y-h+3,2,1);R(c,'#3E8A5A',x+3,y-h,1,4)}for(let i=1;i<h;i+=3)R(c,'#E8E0C0',x-2+(i%2)*4,y-h+i,1,1)}}
