/* GEO HORUS · mapa de comunidades e editais. Lê base.json, editais.json e uf/<UF>.json ao lado da página. */
const css=n=>getComputedStyle(document.documentElement).getPropertyValue(n).trim();
const fmt=(n,d=0)=>n==null||isNaN(n)?'—':Number(n).toLocaleString('pt-BR',{maximumFractionDigits:d,minimumFractionDigits:d});
const esc=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const dbr=iso=>iso?iso.split('-').reverse().join('/'):'';
const norm=s=>String(s).normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase().replace(/[^a-z ]/g,'').replace(/(.)\1/g,'$1');
const hint=document.getElementById('zhint');
function say(t){hint.textContent=t;hint.hidden=!t;}

Promise.all([fetch('base.json').then(r=>{if(!r.ok)throw r.status;return r.json()}),fetch('editais.json',{cache:'no-cache'}).then(r=>{if(!r.ok)throw r.status;return r.json()})])
  .then(([B,E])=>start(B,E))
  .catch(e=>{say('Não consegui carregar os dados do mapa. Recarregue a página.');console.error(e);});

function start(B,E){
/* ---------- editais ---------- */
const hoje=new Date().toISOString().slice(0,10);
const ED=E.editais.filter(e=>!(e.status==='aberto'&&e.prazo&&e.prazo<hoje)); // prazo vencido some sozinho
const EDB=Object.fromEntries(ED.map(e=>[e.id,e]));
const STL={aberto:'Aberto',continuo:'Fluxo contínuo',acompanhar:'Acompanhar'};
const isOpen=e=>e.status==='aberto'||e.status==='continuo';
const LIST={}; Object.entries(E.listas||{}).forEach(([k,byUf])=>{LIST[k]=new Set();Object.entries(byUf).forEach(([u,ms])=>ms.forEach(m=>LIST[k].add(u+'|'+norm(m))));});
const inList=(k,uf,m)=>LIST[k]&&LIST[k].has(uf+'|'+norm(m));
function serve(e,uf,m,b){const o=e.onde||{};
  if(o.so_lista) return false; if(o.ufs&&!o.ufs.includes(uf)) return false; if(o.biomas&&!o.biomas.includes(b)) return false;
  if(o.municipios_csv&&!inList(o.municipios_csv,uf,m)) return false; return true;}
const atual=E.atualizado;
document.getElementById('upd').textContent='Editais conferidos em '+dbr(atual);

/* ---------- comunidades ---------- */
const TYPES=[{k:'A',label:'Assentamentos (Incra)',cls:'a'},{k:'Q',label:'Quilombos certificados',cls:'q'},{k:'T',label:'Territórios tradicionais',cls:'t'},{k:'I',label:'Terras indígenas',cls:'i'}];
const TNAME={A:'Assentamento da reforma agrária',Q:'Comunidade quilombola certificada',T:'Território tradicional reconhecido',I:'Terra indígena'};
const UFI=B.ufs, UFL=Object.keys(UFI).sort((a,b)=>UFI[a].nome.localeCompare(UFI[b].nome,'pt'));
const R=B.rows.map((r,i)=>({i,t:r[0],uf:r[1],n:r[2],m:r[3],s:r[4],fam:r[5],area:r[6],b:r[7],sa:r[8],lon:r[9],lat:r[10],ap:r[11],
  key:norm(r[2]+' '+r[3])}));
R.forEach(r=>{r.ed=ED.filter(e=>serve(e,r.uf,r.m,r.b)).map(e=>e.id);r.open=r.ed.filter(id=>isOpen(EDB[id]));});
document.getElementById('eyebrow').textContent=UFL.length+' estados · editais conferidos em '+dbr(atual);
const st={uf:'ALL',types:new Set(['A','Q','T','I']),q:'',ed:'',ind:'none',lyr:{veg:true,rios:true,nasc:true,apcb:false,uc:true,ti:true,semi:true,rec:false}};
try{const s=JSON.parse(localStorage.getItem('gh-mapa-editais2')||'null'); if(s){st.ind=s.ind||'none'; if(s.types) st.types=new Set(s.types); if(s.lyr) Object.assign(st.lyr,s.lyr);}}catch(e){}
const save=()=>{try{localStorage.setItem('gh-mapa-editais2',JSON.stringify({types:[...st.types],ind:st.ind,lyr:st.lyr}))}catch(e){}};

/* ---------- mapa ---------- */
const map=L.map('map',{zoomControl:false,attributionControl:false,minZoom:3,maxZoom:14});
L.control.zoom({position:'topright'}).addTo(map);
L.control.scale({imperial:false,position:'bottomleft'}).addTo(map);
const REN={};
[['base',300],['veg',310],['choro',320],['rios',330],['lines',340]].forEach(([n,z])=>{const p=map.createPane(n);p.style.zIndex=z;p.style.pointerEvents='none';REN[n]=L.canvas({pane:n,padding:.3});});
const MAIN=L.canvas({padding:.3});
const VEG={floresta:['Floresta (ombrófila / estacional)','--v-flo'],caatinga:['Caatinga (savana-estépica)','--v-caa'],cerrado:['Cerrado (savana)','--v-cer'],
  pioneira:['Mangue, restinga, várzea','--v-pio'],outra_nat:['Contato / refúgio','--v-out'],secundaria:['Vegetação secundária (em regeneração)','--v-sec'],
  agropec:['Agropecuária','--v-agr'],urbano:['Área urbana','--v-urb']};
const IND={
  none:{label:'Nada (só o mapa)'},
  pct_nat:{label:'% de vegetação nativa',breaks:[5,15,30,50],ramp:['--g1','--g2','--g3','--g4','--g5'],lab:['< 5%','5–15%','15–30%','30–50%','> 50%'],
    note:'Quanto mais escuro o laranja, menos vegetação nativa resta. MapBiomas Coleção 11, ano 2025, todos os estados.'},
  app_ha:{label:'APP de rio a recompor (ha, mínimo)',breaks:[100,300,600,1000],ramp:['--ch1','--ch2','--ch3','--ch4','--ch5'],lab:['< 100','100–300','300–600','600–1.000','> 1.000'],
    note:'Trechos de rio (IBGE BC250) dentro de agropecuária, com 30 m de cada margem, mais 50 m em volta das nascentes em área agrícola (Lei 12.651/2012). Estimativa mínima, soma o município inteiro. Só nos estados com rios detalhados.'},
  nasc_agro:{label:'Nascentes estimadas em área agrícola',breaks:[1,6,16,31],ramp:['--ch1','--ch2','--ch3','--ch4','--ch5'],lab:['0','1–5','6–15','16–30','> 30'],
    note:'Cabeceiras da rede de drenagem do IBGE (BC250) que caem em agropecuária. Só nos estados com rios detalhados.'},
  pct_sec:{label:'% de vegetação em regeneração',breaks:[1,3,8,15],ramp:['--ch1','--g3','--g4','--g5','--v-flo'],lab:['< 1%','1–3%','3–8%','8–15%','> 15%'],
    note:'Área que já está voltando sozinha (IBGE 1:250.000). Ali, conduzir a regeneração natural costuma sair mais barato que plantar tudo. Por enquanto só nos estados com vegetação detalhada.'}
};

/* camadas nacionais */
let L_bio,L_states,L_semi,I_ti;
function drawBase(){
  [L_bio,L_states,L_semi,I_ti].forEach(l=>l&&map.removeLayer(l));
  const BC={'Amazônia':css('--b-am'),'Caatinga':css('--b-ca'),'Mata Atlântica':css('--b-ma'),'Cerrado':css('--b-ce'),'Pampa':css('--b-ce'),'Pantanal':css('--b-am')};
  L_bio=L.geoJSON(B.biomes,{renderer:REN.base,pane:'base',interactive:false,style:f=>({stroke:false,fillColor:BC[f.properties.name_biome]||css('--land'),fillOpacity:1})}).addTo(map);
  L_states=L.geoJSON(B.states,{renderer:REN.lines,pane:'lines',interactive:false,style:f=>{const on=!!UFI[f.properties.abbrev_state];return{color:on?css('--stroke-strong'):css('--stroke'),weight:on?1.2:.6,fill:false}}}).addTo(map);
  L_semi=L.geoJSON(B.semi,{renderer:REN.lines,pane:'lines',interactive:false,style:{color:css('--semi'),weight:1.3,dashArray:'5 4',fill:false}});
  I_ti=L.geoJSON(B.ti,{renderer:MAIN,style:{color:css('--ti-line'),weight:.9,fillColor:css('--ti-fill'),fillOpacity:.45},onEachFeature:(f,l)=>{const e=f.properties.e;l.bindTooltip('TI '+f.properties.n+(e?' · '+e:''),{sticky:true});l.bindPopup(`<div class="pp"><h3>TI ${esc(f.properties.n)}</h3>${e?`<div class="v">Povo ${esc(e)}</div>`:''}<div class="warn">Limite da FUNAI (25/06/2025).</div></div>`)}});
}

/* camadas por estado, carregadas sob demanda */
const UFD={}, LOADING={};
const G={veg:L.layerGroup(),rios:L.layerGroup(),choro:L.layerGroup(),rec:L.layerGroup(),mun:L.layerGroup(),apcb:L.layerGroup(),uc:L.layerGroup(),nasc:L.layerGroup()};
function rioStyle(f){const z=map.getZoom(),named=!!f.properties.nome;return {color:css('--river'),weight:z<8?(named?.9:.35):(named?1.5:.8),opacity:z<8?(named?.8:.45):.9};}
function choroStyle(f){const I=IND[st.ind]; const v=f.properties[st.ind];
  if(!I.breaks) return {stroke:false,fill:false};
  let c; if(v==null) c=css('--nodata'); else {let k=0; while(k<I.breaks.length&&v>=I.breaks[k]) k++; c=css(I.ramp[k]);}
  return {stroke:true,fill:true,color:css('--panel'),weight:.4,fillColor:c,fillOpacity:.85};}
function munPopup(p){
  const cm=R.filter(r=>r.m===p.name_muni&&r.uf===p.abbrev_state);
  const by=t=>cm.filter(r=>r.t===t).length; const rios=p.rio_km!=null;
  const row=(a,b)=>b==null?'':`<tr><td>${a}</td><td>${b}</td></tr>`;
  return `<div class="pp"><h3>${esc(p.name_muni)} / ${p.abbrev_state}</h3><div class="v">Números do município</div>
  <table>${row('Vegetação nativa (MapBiomas 2025)',p.pct_nat!=null?fmt(p.pct_nat,1)+'%':null)}${row('Agropecuária (MapBiomas 2025)',p.pct_agro!=null?fmt(p.pct_agro,1)+'%':null)}${row('Vegetação em regeneração (IBGE)',p.pct_sec!=null?fmt(p.pct_sec,1)+'%':null)}
  ${rios?row('Rios mapeados',fmt(p.rio_km)+' km')+row('Nascentes estimadas',fmt(p.nasc))+row('… em área agrícola',fmt(p.nasc_agro))+row('APP de rio a recompor (mín.)',fmt(p.app_ha)+' ha'):''}
  ${row('Comunidades no mapa',cm.length)}</table>
  <div class="warn">${by('A')} assentamentos · ${by('Q')} quilombos · ${by('T')} territórios tradicionais · ${by('I')} TIs${p.rec?' · <b>município da lista do Recaatingar</b>':''}</div></div>`;
}
function addUF(u){
  const D=UFD[u]; const out={};
  if(D.veg) out.veg=L.geoJSON(D.veg,{renderer:REN.veg,pane:'veg',interactive:false,style:f=>({stroke:false,fillColor:css((VEG[f.properties.cls]||VEG.outra_nat)[1]),fillOpacity:.85})});
  if(D.rios) out.rios=L.geoJSON(D.rios,{renderer:REN.rios,pane:'rios',interactive:false,style:rioStyle});
  if(D.mun){
    D.mun.features.forEach(f=>{f.properties.rec=E.listas&&Object.keys(E.listas).length&&inList('recaatingar_municipios_elegiveis.csv',f.properties.abbrev_state,f.properties.name_muni)?1:0;});
    out.choro=L.geoJSON(D.mun,{renderer:REN.choro,pane:'choro',interactive:false,style:choroStyle});
    out.rec=L.geoJSON({type:'FeatureCollection',features:D.mun.features.filter(f=>f.properties.rec)},{renderer:REN.lines,pane:'lines',interactive:false,style:{color:css('--rec-line'),weight:1.6,fill:true,fillColor:css('--rec-line'),fillOpacity:.12}});
    out.mun=L.geoJSON(D.mun,{renderer:MAIN,style:{stroke:false,fill:true,fillOpacity:0},onEachFeature:(f,l)=>l.bindPopup(()=>munPopup(f.properties),{maxWidth:320})});
  }
  if(D.apcb) out.apcb=L.geoJSON(D.apcb,{renderer:MAIN,style:f=>({color:f.properties.rec?css('--ap-rec'):css('--ap'),weight:f.properties.rec?1.8:1.1,dashArray:f.properties.rec?null:'3 3',fillColor:f.properties.rec?css('--ap-rec'):css('--ap'),fillOpacity:f.properties.rec?.16:.06}),
    onEachFeature:(f,l)=>{const p=f.properties;l.bindPopup(`<div class="pp"><h3>Área prioritária ${esc(p.cod)}</h3><div class="v">${esc(p.nome||'')} · ${esc(p.bioma)}</div>
      <div class="k">Importância · prioridade</div><div class="v">${esc(p.imp)} · ${esc(p.pri)}</div><div class="k">Ação principal</div><div class="v">${esc(String(p.acao||'').replace(/;/g,'; '))}</div>
      ${p.rec?'<div class="warn">O MMA indica recuperação de áreas degradadas como ação principal aqui.</div>':''}</div>`)}});
  if(D.uc) out.uc=L.geoJSON(D.uc,{renderer:MAIN,style:f=>({color:f.properties.grupo==='PI'?css('--uc-pi'):css('--uc-us'),weight:1.2,fillColor:f.properties.grupo==='PI'?css('--uc-pi'):css('--uc-us'),fillOpacity:.18}),
    onEachFeature:(f,l)=>{const p=f.properties;const nm=String(p.name_conservation_unit||'').toLowerCase().replace(/(^|\s)\S/g,c=>c.toUpperCase());l.bindPopup(`<div class="pp"><h3>${esc(nm)}</h3><div class="v">${esc(p.category)} · ${p.grupo==='PI'?'Proteção integral':'Uso sustentável'}</div><div class="k">Esfera · criação</div><div class="v">${esc(p.government_level)} · ${esc(p.creation_year)}</div></div>`)}});
  if(D.nasc) out.nasc=L.layerGroup(D.nasc.map(([x,y,ag])=>L.circleMarker([y,x],{renderer:MAIN,radius:3.2,weight:1,color:css('--panel'),fillColor:ag?css('--spring-ag'):css('--spring-nat'),fillOpacity:1})
    .bindTooltip(ag?'Nascente estimada em área agrícola':'Nascente estimada em vegetação nativa',{direction:'top'})));
  Object.entries(out).forEach(([k,l])=>G[k].addLayer(l));
}
function ensureUF(u){
  if(UFD[u]||LOADING[u]||!UFI[u]) return Promise.resolve();
  LOADING[u]=fetch('uf/'+u+'.json').then(r=>r.json()).then(d=>{UFD[u]=d;addUF(u);order();syncStatic();if(!Object.keys(LOADING).some(k=>!UFD[k]))updHint();})
    .catch(e=>{console.error(e);delete LOADING[u];});
  say('Carregando camadas de '+UFI[u].nome+'…');
  return LOADING[u];
}
function updHint(){
  if(Object.keys(LOADING).some(k=>!UFD[k])) return;
  const z=map.getZoom();
  if(z<6) say('Aproxime ou escolha um estado para ver vegetação, rios e municípios');
  else if(st.lyr.nasc&&z<9&&Object.values(UFD).some(d=>d.nasc)) say('Aproxime mais para ver as nascentes estimadas');
  else say('');
}
function autoLoad(){
  if(map.getZoom()<6){updHint();return;}
  const b=map.getBounds();
  const vis=UFL.filter(u=>{const [w,s,e,n]=UFI[u].bbox;return b.intersects([[s,w],[n,e]]);});
  if(vis.length<=8) vis.forEach(ensureUF);
  updHint();
}
map.on('moveend',autoLoad);
function syncStatic(){
  const tog=(l,on)=>{on?map.hasLayer(l)||l.addTo(map):map.removeLayer(l)};
  tog(G.veg,st.lyr.veg); tog(G.rios,st.lyr.rios); tog(L_semi,st.lyr.semi); tog(G.rec,st.lyr.rec); tog(G.choro,st.ind!=='none');
  G.choro.eachLayer(l=>l.setStyle(choroStyle));
}
map.on('zoomend',()=>{G.rios.eachLayer(l=>l.setStyle&&l.setStyle(rioStyle)); const want=st.lyr.nasc&&map.getZoom()>=9; if(want!==map.hasLayer(G.nasc)) order();});

let I_pts; const markers=new Map();
function popup(r){
  const open=r.open.map(id=>`<span class="tag ${EDB[id].status==='aberto'?'open':'cont'}">${esc(EDB[id].curto)}${EDB[id].prazo?' · até '+dbr(EDB[id].prazo):''}</span>`).join('');
  const watch=r.ed.filter(id=>!isOpen(EDB[id])).map(id=>`<span class="tag">${esc(EDB[id].curto)}</span>`).join('');
  const size=r.t==='I'?(r.area?fmt(r.area)+' ha':''):(r.fam!=null?fmt(r.fam)+' famílias':'');
  return `<div class="pp"><h3>${esc(r.n)}</h3><div class="v">${TNAME[r.t]} · ${esc(r.m)}/${r.uf}</div>
  <div class="k">Situação oficial</div><div class="v">${esc(r.s)}${size?' · '+size:''}</div>
  <div class="k">Bioma</div><div class="v">${r.b||'—'}${r.sa?' · semiárido':''}</div>
  <div class="k">Editais abertos que podem servir</div><div class="v">${open||'Nenhum aberto agora para este lugar.'}</div>
  ${watch?`<div class="k">Para acompanhar</div><div class="v">${watch}</div>`:''}
  <div class="warn">Cada edital tem regras próprias de quem pode propor e de área. Confira na aba Editais.${r.t==='I'?' Projeto em terra indígena começa pela consulta à organização do povo e passa pela FUNAI.':''}${r.ap?' O ponto está na sede do município; a comunidade fica em outro local.':''}</div></div>`;
}
function order(){
  let op=null; if(I_pts) I_pts.eachLayer(m=>{if(!op&&m.isPopupOpen()) op=m;});
  [G.mun,G.apcb,G.uc,I_ti,G.nasc,I_pts].forEach(l=>l&&map.removeLayer(l));
  G.mun.addTo(map);
  if(st.lyr.apcb) G.apcb.addTo(map);
  if(st.lyr.uc) G.uc.addTo(map);
  if(st.lyr.ti) I_ti.addTo(map);
  if(st.lyr.nasc&&map.getZoom()>=9) G.nasc.addTo(map);
  if(I_pts) I_pts.addTo(map);
  if(op) op.openPopup();
  legend(); updHint();
}
function filtered(){
  const q=norm(st.q).trim();
  return R.filter(r=>(st.uf==='ALL'||r.uf===st.uf)&&st.types.has(r.t)&&(!st.ed||r.ed.includes(st.ed))&&(!q||r.key.includes(q)));
}
function render(fit){
  const C={A:css('--c-a'),Q:css('--c-q'),T:css('--c-t'),I:css('--c-i')};
  if(I_pts) map.removeLayer(I_pts); markers.clear();
  const F=filtered(); I_pts=L.layerGroup();
  const z=map.getZoom(), sm=z<5?.55:z<6?.75:1;
  F.forEach(r=>{ if(r.lat==null) return;
    const m=L.circleMarker([r.lat,r.lon],{renderer:MAIN,radius:(r.t==='A'?3.4:r.t==='I'?4.2:4.6)*sm,color:css('--panel'),weight:.8,fillColor:C[r.t],fillOpacity:.95});
    m.bindPopup(()=>popup(r),{maxWidth:320}); I_pts.addLayer(m); markers.set(r.i,m);
  });
  order();
  document.getElementById('count').textContent=fmt(F.length)+' de '+fmt(R.length);
  const list=document.getElementById('list'); list.innerHTML='';
  const sorted=[...F].sort((a,b)=>b.open.length-a.open.length||a.uf.localeCompare(b.uf)||a.m.localeCompare(b.m,'pt')||a.n.localeCompare(b.n,'pt'));
  sorted.slice(0,200).forEach(r=>{const b=document.createElement('button');b.className='item';b.type='button';
    const tags=r.open.map(id=>`<span class="mini ${EDB[id].status==='aberto'?'open':'cont'}">${esc(EDB[id].curto)}</span>`).join('');
    b.innerHTML=`<div class="t1">${esc(r.n)}</div><div class="t2">${TNAME[r.t]} · ${esc(r.m)}/${r.uf}</div>${tags?`<div class="t3">${tags}</div>`:''}`;
    b.onclick=()=>{if(r.lat==null) return; map.flyTo([r.lat,r.lon],Math.max(map.getZoom(),10),{duration:.6}); setTimeout(()=>{const m=markers.get(r.i); m&&m.openPopup();},800);
      if(matchMedia('(max-width:760px)').matches) document.getElementById('map').scrollIntoView({behavior:'smooth'});};
    list.appendChild(b);});
  if(sorted.length>200){const d=document.createElement('div');d.className='more';d.textContent=`Mostrando 200 de ${fmt(sorted.length)}. Filtre por estado, tipo ou busca para ver o restante.`;list.appendChild(d);}
  if(!sorted.length){const d=document.createElement('div');d.className='more';d.textContent='Nenhuma comunidade com esses filtros. Limpe a busca ou marque mais tipos.';list.appendChild(d);}
  if(fit){ if(st.uf!=='ALL'){const [w,s,e,n]=UFI[st.uf].bbox;map.fitBounds([[s,w],[n,e]],{padding:[20,20]});}
    else {const ll=F.filter(r=>r.lat!=null).map(r=>[r.lat,r.lon]); if(ll.length) map.fitBounds(ll,{padding:[30,30],maxZoom:11});}}
}
let lastZ=null; const zc=z=>z<5?0:z<6?1:2; map.on('zoomend',()=>{const z=map.getZoom(); if(zc(z)!==zc(lastZ)) render(false); lastZ=z;});
document.getElementById('stat').innerHTML=`<b>${fmt(R.length)}</b> comunidades e territórios · <b>${UFL.length}</b> estados · <b>${ED.filter(isOpen).length}</b> editais abertos`;

/* ---------- aba editais ---------- */
const ORD={aberto:0,continuo:1,acompanhar:2};
document.getElementById('ednote').textContent='Editais de restauração que alcançam os estados do mapa. "Para acompanhar" são programas sem chamada aberta hoje. Edital com prazo vencido sai da lista sozinho. Sempre leia o edital oficial antes de montar uma proposta.';
const edlist=document.getElementById('edlist');
[...ED].sort((a,b)=>ORD[a.status]-ORD[b.status]||(a.prazo||'9').localeCompare(b.prazo||'9')).forEach(e=>{
  const n=R.filter(r=>r.ed.includes(e.id)).length;
  const d=document.createElement('article');d.className='ed';
  d.innerHTML=`<span class="st ${e.status}">${STL[e.status]}</span><h3>${esc(e.nome)}</h3>
  <dl><dt>Prazo</dt><dd>${esc(e.prazo_txt)}</dd><dt>Valor</dt><dd>${esc(e.valor)}</dd><dt>Quem pode</dt><dd>${esc(e.quem)}</dd><dt>Onde</dt><dd>${esc(e.onde_txt)}</dd><dt>Financia</dt><dd>${esc(e.financiador)}</dd></dl>
  <div class="acts">${isOpen(e)&&n?`<button class="btn" type="button">Ver ${fmt(n)} comunidades no mapa</button>`:''}<a class="btn" href="${esc(e.link)}" target="_blank" rel="noopener">Fonte oficial</a></div>
  <div class="src">Fonte: ${esc(e.fonte)} · conferido em ${dbr(e.conferido)}</div>`;
  const bt=d.querySelector('button'); if(bt) bt.onclick=()=>{st.ed=e.id;st.uf='ALL';syncUI();setTab('c');render(true);};
  edlist.appendChild(d);
});

/* ---------- aba camadas ---------- */
const DET=UFL.filter(u=>(UFI[u].camadas||[]).includes('rios')).join(', ')||'nenhum';
const LYRDEF=[
 {k:'rec',nm:'Municípios do Recaatingar',ds:'Lista oficial da FBDS: municípios da Caatinga com prioridade C4 ou C5. Só neles a área do projeto pode ficar.',ky:()=>`<span><i class="bx" style="background:var(--rec-line);opacity:.35;border-color:var(--rec-line)"></i>Município elegível</span>`},
 {k:'veg',nm:'Vegetação e uso da terra',ds:'IBGE 1:250.000 (2026). Por enquanto em: '+(UFL.filter(u=>(UFI[u].camadas||[]).includes('veg')).join(', ')||'nenhum')+'.',ky:()=>Object.entries(VEG).map(([k,[n,t]])=>`<span><i class="bx" style="background:var(${t})"></i>${n}</span>`).join('')},
 {k:'rios',nm:'Rios',ds:'Rede de drenagem IBGE BC250 (2023). Por enquanto em: '+DET+'.',ky:()=>`<span><i class="ln" style="border-color:var(--river)"></i>Curso d’água</span>`},
 {k:'nasc',nm:'Nascentes estimadas',ds:'Cabeceiras da rede BC250. Aparecem ao aproximar o mapa. Por enquanto em: '+DET+'.',ky:()=>`<span><i class="dot" style="background:var(--spring-ag)"></i>Em área agrícola</span><span><i class="dot" style="background:var(--spring-nat)"></i>Em vegetação nativa</span>`},
 {k:'apcb',nm:'Áreas prioritárias para a biodiversidade',ds:'MMA, 2ª atualização (2018). Em rosa, onde a ação principal indicada é recuperar áreas degradadas.',ky:()=>`<span><i class="bx" style="background:var(--ap-rec);opacity:.6"></i>Ação: recuperação</span><span><i class="bx" style="border:1.5px dashed var(--ap);background:none"></i>Outras ações</span>`},
 {k:'uc',nm:'Unidades de conservação',ds:'MMA/CNUC, agosto de 2025. Aparecem ao aproximar o mapa ou escolher um estado.',ky:()=>`<span><i class="bx" style="background:var(--uc-pi)"></i>Proteção integral</span><span><i class="bx" style="background:var(--uc-us)"></i>Uso sustentável</span>`},
 {k:'ti',nm:'Terras indígenas (limites)',ds:'FUNAI, 25/06/2025 (redistribuída pelo IPEA).',ky:()=>`<span><i class="bx" style="background:var(--ti-fill)"></i>Terra indígena</span>`},
 {k:'semi',nm:'Limite do semiárido',ds:'Delimitação SUDENE (2017).',ky:()=>`<span><i class="ln" style="border-top:2px dashed var(--semi)"></i>Semiárido</span>`}];
const lyrBox=document.getElementById('lyrs');
LYRDEF.forEach(d=>{const lab=document.createElement('label');lab.className='lyr';
  lab.innerHTML=`<input type="checkbox" id="ly-${d.k}"><span class="nm">${d.nm}</span><span class="ds">${d.ds}</span><span class="ky">${d.ky()}</span>`;
  lab.querySelector('input').onchange=e=>{st.lyr[d.k]=e.target.checked;save();syncStatic();order();};lyrBox.appendChild(lab);});
document.getElementById('fontes').textContent=B.fontes;
const indSel=document.getElementById('ind');
Object.entries(IND).forEach(([k,v])=>{const o=document.createElement('option');o.value=k;o.textContent=v.label;indSel.appendChild(o);});
indSel.onchange=()=>{st.ind=indSel.value;save();syncStatic();drawRamp();legend();};
function drawRamp(){
  const I=IND[st.ind]; const box=document.getElementById('ramp');
  document.getElementById('indnote').textContent=I.note||'Escolha um indicador para colorir os municípios (só nos estados já carregados).';
  box.innerHTML=I.breaks?`<div class="ramp">${I.ramp.map((t,i)=>`<span><i style="background:var(${t})"></i>${I.lab[i]}</span>`).join('')}</div>`:'';
}
function legend(){
  const it=(sw,t)=>`<span class="li">${sw}${t}</span>`;
  const dot=v=>`<span class="dot" style="background:var(${v})"></span>`, box=(v,x='')=>`<i class="bx" style="background:var(${v});${x}"></i>`;
  const rows=[`<div class="row">${it(dot('--c-a'),'Assentamento')}${it(dot('--c-q'),'Quilombo')}${it(dot('--c-t'),'Território trad.')}${it(dot('--c-i'),'Terra indígena')}</div>`];
  if(st.ind!=='none'){const I=IND[st.ind]; rows.push(`<div class="row x" style="font-weight:600">${I.label}</div><div class="ramp x">${I.ramp.map((t,i)=>`<span><i style="background:var(${t})"></i>${I.lab[i]}</span>`).join('')}</div>`);}
  const ex=[]; const any=Object.keys(UFD).length>0;
  if(st.lyr.rec&&any) ex.push(it(box('--rec-line','opacity:.35;border-color:var(--rec-line)'),'Município do Recaatingar'));
  if(st.lyr.veg&&Object.values(UFD).some(d=>d.veg)) ex.push(it(box('--v-flo'),'Mata'),it(box('--v-sec'),'Regeneração'),it(box('--v-agr'),'Agropecuária'));
  if(st.lyr.nasc&&map.getZoom()>=9&&Object.values(UFD).some(d=>d.nasc)) ex.push(it(dot('--spring-ag'),'Nascente em área agrícola'));
  if(st.lyr.uc&&any) ex.push(it(box('--uc-pi'),'UC integral'),it(box('--uc-us'),'UC sustentável'));
  if(st.lyr.ti) ex.push(it(box('--ti-fill'),'Limite de TI'));
  if(ex.length) rows.push(`<div class="row x">${ex.join('')}</div>`);
  document.getElementById('legend').innerHTML=rows.join('');
}

/* ---------- controles ---------- */
const ufSel=document.getElementById('uf');
[['ALL','Brasil (todos os estados)'],...UFL.map(u=>[u,UFI[u].nome+' ('+u+')'])].forEach(([k,l])=>{const o=document.createElement('option');o.value=k;o.textContent=l;ufSel.appendChild(o);});
ufSel.onchange=()=>{st.uf=ufSel.value; if(st.uf!=='ALL') ensureUF(st.uf); render(true);};
const tBox=document.getElementById('types');
TYPES.forEach(t=>{const lab=document.createElement('label');lab.className='type';const n=R.filter(r=>r.t===t.k).length;
  lab.innerHTML=`<input type="checkbox" id="t-${t.k}"><span class="sw" style="background:var(--c-${t.cls})"></span><span>${t.label}</span><span class="n">${fmt(n)}</span>`;
  lab.querySelector('input').onchange=e=>{e.target.checked?st.types.add(t.k):st.types.delete(t.k);save();render(false)};tBox.appendChild(lab);});
const eBox=document.getElementById('edchips');
[['','Qualquer'],...ED.filter(isOpen).filter(e=>R.some(r=>r.ed.includes(e.id))).map(e=>[e.id,e.curto])].forEach(([k,l])=>{const b=document.createElement('button');b.className='chip';b.type='button';b.textContent=l;b.dataset.k=k;b.onclick=()=>{st.ed=k;syncUI();render(false)};eBox.appendChild(b);});
let tmr;document.getElementById('q').oninput=e=>{clearTimeout(tmr);tmr=setTimeout(()=>{st.q=e.target.value;render(false)},180)};
function syncUI(){
  ufSel.value=st.uf;
  eBox.querySelectorAll('.chip').forEach(b=>b.setAttribute('aria-pressed',b.dataset.k===st.ed));
  TYPES.forEach(t=>document.getElementById('t-'+t.k).checked=st.types.has(t.k));
  LYRDEF.forEach(d=>document.getElementById('ly-'+d.k).checked=!!st.lyr[d.k]);
  indSel.value=st.ind;
}
function setTab(t){['c','e','l'].forEach(k=>{document.getElementById('tab-'+k).setAttribute('aria-selected',k===t);document.getElementById('p-'+k).hidden=k!==t;});}
['c','e','l'].forEach(k=>document.getElementById('tab-'+k).onclick=()=>setTab(k));

const labels=L.layerGroup().addTo(map);
UFL.forEach(u=>L.tooltip({permanent:true,direction:'center',className:'uf',interactive:false}).setLatLng([UFI[u].label[1],UFI[u].label[0]]).setContent(u).addTo(labels));

function rebuildAll(){drawBase();Object.values(G).forEach(g=>g.clearLayers());Object.keys(UFD).forEach(addUF);syncStatic();render(false);}
map.fitBounds(B.inicio?[[B.inicio[1],B.inicio[0]],[B.inicio[3],B.inicio[2]]]:[[-33.8,-74],[5.3,-34.8]]);
lastZ=map.getZoom();
syncUI(); drawRamp(); drawBase(); syncStatic(); render(false); autoLoad();
try{matchMedia('(prefers-color-scheme: dark)').addEventListener('change',rebuildAll);}catch(e){}
new MutationObserver(rebuildAll).observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']});
}
