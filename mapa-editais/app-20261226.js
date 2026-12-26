/* GEO HORUS · mapa de comunidades e editais. Lê base.json, editais.json e uf/<UF>.json ao lado da página. */
const css=n=>getComputedStyle(document.documentElement).getPropertyValue(n).trim();
const fmt=(n,d=0)=>n==null||isNaN(n)?'—':Number(n).toLocaleString('pt-BR',{maximumFractionDigits:d,minimumFractionDigits:d});
const esc=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const dbr=iso=>iso?iso.split('-').reverse().join('/'):'';
const norm=s=>String(s).normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase().replace(/[^a-z ]/g,'').replace(/(.)\1/g,'$1');
/* busca: acento, maiúscula, hífen e letra dobrada não importam; cada palavra precisa aparecer, em qualquer ordem */
const sNorm=s=>String(s??'').normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').replace(/([a-z])\1+/g,'$1').trim();
const STOP=new Set(['de','da','do','das','dos','e','em','na','no','nas','nos','a','o','as','os']);
const toks=q=>sNorm(q).split(' ').filter(w=>w&&!STOP.has(w));
const SYN={I:'terra indigena ti indio indios indigenas aldeia aldeias tribo tribos povo povos etnia comunidade',
  Q:'quilombo quilombos quilombola quilombolas comunidade remanescente',
  A:'assentamento assentamentos reforma agraria pa incra comunidade',
  T:'territorio tradicional tradicionais reserva extrativista resex rds pescadores ribeirinhos comunidade'};
/* ?embed=1: mapa dentro do Radar (moldura). Esconde a barra da marca e mostra o botão de tela cheia. */
const EN=document.documentElement.lang==='en'; // en.html: mesma página, textos em inglês
const PAGE_UF=((window.GH_PAGE&&window.GH_PAGE.uf)||'').toUpperCase(); // al.html, pe.html...: página do estado
const EMBED=(()=>{try{return new URLSearchParams(location.search).get('embed')==='1'}catch(e){return false}})();
if(EMBED){document.documentElement.classList.add('embed');const f=document.getElementById('btn-full');if(f)f.hidden=false;}
const hint=document.getElementById('zhint');
function say(t){hint.textContent=t;hint.hidden=!t;}

Promise.all([fetch('base.json').then(r=>{if(!r.ok)throw r.status;return r.json()}),fetch('editais.json',{cache:'no-cache'}).then(r=>{if(!r.ok)throw r.status;return r.json()})])
  .then(([B,E])=>start(B,E))
  .catch(e=>{say('Não consegui carregar os dados do mapa. Recarregue a página.');const g=document.getElementById('w-go');if(g)g.textContent='Erro ao carregar. Recarregue a página.';console.error(e);});

function start(B,E){
/* ---------- editais ---------- */
const hoje=new Date(Date.now()-3*36e5).toISOString().slice(0,10); // dia em Brasília: edital que vence hoje fica até meia-noite daqui
const NOMAP=e=>e.mapa===false; // prêmio ou chamada sem recorte de território: só na aba Editais do Radar
const ED=E.editais.filter(e=>!NOMAP(e)&&!(e.status==='aberto'&&e.prazo&&e.prazo<hoje)); // prazo vencido some sozinho
const EDL=E.editais.filter(e=>!(e.status==='aberto'&&e.prazo&&e.prazo<hoje)); // a lista do resultado também leva os prêmios e chamadas nacionais que não têm lugar no mapa
const EDB=Object.fromEntries(ED.map(e=>[e.id,e]));
const STL={aberto:'Aberto',continuo:'Fluxo contínuo',acompanhar:'Acompanhar'};
const isOpen=e=>e.status==='aberto'||e.status==='continuo';
/* ---------- dinheiro, empréstimo ou certificado (campo "modo" do editais.json; sem o campo = dinheiro que não se devolve) ---------- */
const MODO=e=>e.modo==='credito'?'credito':e.modo==='certificado'?'certificado':'dinheiro';
const modoTag=e=>MODO(e)==='credito'?'<span class="md md-credito">Empréstimo: precisa pagar de volta</span>':MODO(e)==='certificado'?'<span class="md md-certificado">Não é dinheiro: é um certificado</span>':'';
/* quem pode propor (campo "publico" do editais.json); lista vazia = o edital ainda não definiu, aparece sempre */
const PUB=[['org','Associação, ONG ou cooperativa'],['com','Grupo comunitário ou família'],['pref','Prefeitura ou consórcio de municípios'],['pub','Órgão público estadual ou federal'],['prod','Produtor rural'],['pesq','Universidade ou pesquisador'],['emp','Empresa']];
const PUBN=Object.fromEntries(PUB);
/* tipo de edital (campo "tipos"; sem o campo = restauração). Pedido do Paulo, 15/12: escolher restauração x cultura, social, renda na tela inicial */
const TIP=[['restauracao','Restauração e meio ambiente'],['cultura','Cultura'],['social','Direitos e social'],['renda','Renda e produção'],['cidade','Cidade e gestão pública']];
const TIPN=Object.fromEntries(TIP);
const tiposDe=e=>(e.tipos&&e.tipos.length?e.tipos:['restauracao']).filter(k=>TIPN[k]);
const okTipo=e=>tiposDe(e).some(k=>st.tt.has(k));
const okQuem=e=>okTipo(e)&&(!st.quem||!(e.publico&&e.publico.length)||e.publico.includes(st.quem));
/* edital só para poder público (prefeitura, estado, União): fica fora do pop-up das comunidades, a não ser que a pessoa escolha prefeitura ou órgão público (Paulo, 15/12) */
const soGov=e=>!!(e.publico&&e.publico.length&&e.publico.every(k=>k==='pref'||k==='pub'));
/* o edital pode servir para algum lugar deste estado? (lista de municípios, estados ou biomas do edital). Sem recorte conhecido, aparece sempre. */
const serveUF=(e,uf)=>{const o=e.onde||{}; if(uf==='ALL') return true; if(o.ufs) return o.ufs.includes(uf); if(o.so_lista) return true;
  if(o.municipios_csv) return !!LIST[o.municipios_csv]&&[...LIST[o.municipios_csv]].some(k=>k.startsWith(uf+'|'));
  if(o.biomas) return o.biomas.some(b=>(BIOUF[uf]||new Set()).has(b)); return true;};
const okLista=e=>okQuem(e)&&serveUF(e,st.uf);
/* edital que comunidade não pode pedir (só prefeitura, órgão público ou empresa) fica fora do pop-up das comunidades, a não ser que a pessoa escolha um desses.
   Antes só prefeitura e órgão público saíam, e uma terra indígena mostrava empréstimo do BNDES a partir de R$ 20 milhões (estudo de 26/12). */
const soInst=e=>!!(e.publico&&e.publico.length&&e.publico.every(k=>k==='pref'||k==='pub'||k==='emp'));
const okCom=e=>okQuem(e)&&(st.quem==='pref'||st.quem==='pub'||st.quem==='emp'||!soInst(e));
const openOk=r=>r.open.filter(id=>okCom(EDB[id]));
/* editais para a prefeitura de um município (pop-up do município e busca) */
function edPref(uf,m,b){return ED.filter(e=>okTipo(e)&&e.publico&&e.publico.includes('pref')&&serve(e,uf,m,b||(e.onde&&e.onde.biomas?e.onde.biomas[0]:'')))
  .sort((a,c)=>ORD[a.status]-ORD[c.status]||(a.prazo||'9').localeCompare(c.prazo||'9'));}
function prefHtml(uf,m,b){const L3=edPref(uf,m,b), ab=L3.filter(isOpen), ac=L3.filter(e=>!isOpen(e));
  const it=e=>`<div class="oe"><span class="tag ${e.status==='aberto'?'open':e.status==='continuo'?'cont':''}">${esc(e.curto)}${e.prazo&&e.status==='aberto'?' · até '+dbr(e.prazo):e.status==='continuo'?' · contínuo':''}</span> ${diasTag(e)}${e.onde&&e.onde.biomas&&!b?`<div class="why">Vale só para ${esc(e.onde.biomas.join(', '))}: confira se o município está nesse bioma.</div>`:''}</div>`;
  return `<div class="k">Editais para a prefeitura${st.tt.size<TIP.length?' · '+esc(TIP.filter(([k])=>st.tt.has(k)).map(([,t])=>t.toLowerCase()).join(', ')):''}</div><div class="v">${ab.length?ab.map(it).join(''):'Nenhum aberto agora para a prefeitura.'}</div>${ac.length?`<div class="k">Para a prefeitura acompanhar</div><div class="v">${ac.map(e=>`<span class="tag">${esc(e.curto)}</span>`).join(' ')}</div>`:''}<div class="why">Veja tudo na aba Editais, com "Quem vai propor?" em Prefeitura.</div>`;}
/* bioma do município: o mais comum entre as comunidades dele no mapa (sem comunidade = não sabemos) */
function biomaMun(uf,m){const c={}; R.forEach(r=>{if(r.uf===uf&&r.m===m&&r.b)c[r.b]=(c[r.b]||0)+1;}); return Object.keys(c).sort((a,b)=>c[b]-c[a])[0]||'';}
/* dias de calendário, com as mesmas palavras do Radar (antes o último dia aparecia como "falta 1 dia") */
const dias=e=>(!e.prazo||e.status!=='aberto')?null:Math.round((Date.parse(e.prazo)-Date.parse(hoje))/864e5);
const falta=e=>{const d=dias(e);return d==null?'':d<=0?'termina hoje':d===1?'termina amanhã':'faltam '+d+' dias';};
/* por que o edital aparece para este lugar (mesma regra de serve()) */
function porque(e,r){const o=e.onde||{}, ufn=UFI[r.uf]?UFI[r.uf].nome:r.uf;
  if(o.municipios_csv) return r.m+' está na lista oficial de municípios do edital';
  if(o.ufs&&o.ufs.length===1) return 'o edital vale para '+ufn;
  if(o.ufs) return 'o edital vale para '+o.ufs.length+' estados, entre eles '+ufn;
  if(o.biomas) return 'o edital vale para '+(o.biomas.length===1?'o bioma ':'os biomas ')+o.biomas.join(', ')+(r.b?', e o lugar fica na '+r.b:'');
  return 'o edital vale para todo o Brasil';}
/* prazo na agenda: link do Google Agenda e arquivo .ics (Outlook, celular) */
const ymd=(iso,plus=0)=>{const d=new Date(iso+'T12:00:00Z');d.setUTCDate(d.getUTCDate()+plus);return d.toISOString().slice(0,10).replace(/-/g,'');};
const edURL=e=>'https://geohorus.com/mapa-editais/?edital='+encodeURIComponent(e.id);
function gcal(e){const u=new URL('https://calendar.google.com/calendar/render');u.searchParams.set('action','TEMPLATE');
  u.searchParams.set('text','Prazo: '+e.curto);u.searchParams.set('dates',ymd(e.prazo)+'/'+ymd(e.prazo,1));
  u.searchParams.set('details',e.nome+'\n'+e.prazo_txt+'\nEdital oficial: '+e.link+'\nNo mapa: '+edURL(e));return u.toString();}
function ics(e){const t=x=>String(x).replace(/[\\;,]/g,c=>'\\'+c).replace(/\n/g,'\\n');
  const now=new Date().toISOString().replace(/[-:]/g,'').slice(0,15)+'Z';
  const txt=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//GEO HORUS//Mapa de editais//PT','BEGIN:VEVENT','UID:'+e.id+'-'+e.prazo+'@geohorus.com','DTSTAMP:'+now,
    'DTSTART;VALUE=DATE:'+ymd(e.prazo),'DTEND;VALUE=DATE:'+ymd(e.prazo,1),'SUMMARY:'+t('Prazo: '+e.curto),
    'DESCRIPTION:'+t(e.nome+'\n'+e.prazo_txt+'\nEdital oficial: '+e.link+'\nNo mapa: '+edURL(e)),'URL:'+e.link,
    'BEGIN:VALARM','ACTION:DISPLAY','DESCRIPTION:'+t('Falta 1 semana: '+e.curto),'TRIGGER:-P7D','END:VALARM',
    'BEGIN:VALARM','ACTION:DISPLAY','DESCRIPTION:'+t('Amanhã: '+e.curto),'TRIGGER:-P1D','END:VALARM','END:VEVENT','END:VCALENDAR'].join('\r\n');
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([txt],{type:'text/calendar'}));a.download='prazo-'+e.id+'.ics';
  document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove();},500);}
const agenda=e=>e.status==='aberto'&&e.prazo?`<a class="btn" href="${esc(gcal(e))}" target="_blank" rel="noopener">Pôr no Google Agenda</a><button class="btn ics" type="button">Baixar .ics</button>`:'';
/* ajuda: abre o WhatsApp da GEO HORUS já com o nome do edital (só para edital aberto ou contínuo) */
const ajuda=e=>isOpen(e)?`<a class="btn wa" href="https://wa.me/5582988537763?text=${encodeURIComponent('Olá! Vi no mapa da GEO HORUS o edital "'+(e.nome||e.curto||'')+'" e quero ajuda para participar.')}" target="_blank" rel="noopener">Quero ajuda com este edital</a>`:'';
const diasTag=e=>{const f=falta(e);return f?`<span class="dl${dias(e)<=7?' hot':''}">${f}</span>`:'';};
const LIST={}; Object.entries(E.listas||{}).forEach(([k,byUf])=>{LIST[k]=new Set();Object.entries(byUf).forEach(([u,ms])=>ms.forEach(m=>LIST[k].add(u+'|'+norm(m))));});
const inList=(k,uf,m)=>LIST[k]&&LIST[k].has(uf+'|'+norm(m));
function serve(e,uf,m,b){const o=e.onde||{};
  if(o.so_lista) return false; if(o.ufs&&!o.ufs.includes(uf)) return false; if(o.biomas&&!o.biomas.includes(b)) return false;
  if(o.municipios_csv&&!inList(o.municipios_csv,uf,m)) return false; return true;}
const atual=E.atualizado;
document.getElementById('upd').textContent='Editais conferidos em '+dbr(atual);
const ultima=[atual,B.atualizado_base].filter(Boolean).sort().pop();
['upd2','w-upd'].forEach(id=>document.getElementById(id).textContent=dbr(ultima));
document.getElementById('updbadge').title='Editais conferidos em '+dbr(atual)+(B.atualizado_base?' · comunidades e camadas de '+dbr(B.atualizado_base):'');

/* ---------- comunidades ---------- */
const TYPES=[{k:'A',label:'Assentamentos (Incra)',cls:'a'},{k:'Q',label:'Quilombos certificados',cls:'q'},{k:'T',label:'Territórios tradicionais',cls:'t'},{k:'I',label:'Terras indígenas',cls:'i'}];
const TNAME={A:'Assentamento da reforma agrária',Q:'Comunidade quilombola certificada',T:'Território tradicional reconhecido',I:'Terra indígena'};
const UFI=B.ufs, UFL=Object.keys(UFI).sort((a,b)=>UFI[a].nome.localeCompare(UFI[b].nome,'pt'));
const ETN={}; (B.ti.features||[]).forEach(f=>{const p=f.properties; if(p.e) ETN[sNorm(p.n)]=p.e;});
const R=B.rows.map((r,i)=>({i,t:r[0],uf:r[1],n:r[2],m:r[3],s:r[4],fam:r[5],area:r[6],b:r[7],sa:r[8],lon:r[9],lat:r[10],ap:r[11],pg:r[12]||''}));
R.forEach(r=>{ r.e=r.t==='I'?ETN[sNorm(r.n.replace(/^TI /,''))]||null:null;
  r.kn=sNorm(r.n); r.knc=r.kn.replace(/ /g,'');
  r.key=[r.kn,sNorm(r.m),r.uf.toLowerCase(),sNorm(UFI[r.uf]?UFI[r.uf].nome:''),sNorm(r.e||''),sNorm(r.s),SYN[r.t]].join(' ');
  r.keyc=r.key.replace(/ /g,''); });
const BIOUF={}; R.forEach(r=>{if(r.b)(BIOUF[r.uf]=BIOUF[r.uf]||new Set()).add(r.b);}); // biomas de cada estado, pelas comunidades do mapa
const hit=(r,T)=>T.every(w=>r.key.includes(w)||r.keyc.includes(w));
/* municípios, para "ir até o município" pela busca */
const MUNS={}; R.forEach(r=>{const k=r.uf+'|'+r.m; (MUNS[k]=MUNS[k]||{m:r.m,uf:r.uf,k:sNorm(r.m),rows:[]}).rows.push(r);});
const MUNL=Object.values(MUNS);
R.forEach(r=>{r.ed=ED.filter(e=>serve(e,r.uf,r.m,r.b)).map(e=>e.id);r.open=r.ed.filter(id=>isOpen(EDB[id]));});
/* ---------- mesmo nome, dois registros da FUNAI (ex.: área regularizada e ampliação em estudo): avisa em vez de parecer erro ---------- */
{ const kn=s=>String(s).normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
  const G={}; R.forEach(r=>{ if(r.t!=='I') return; const k=r.uf+'|'+kn(r.n); (G[k]=G[k]||[]).push(r); });
  Object.values(G).filter(g=>g.length>1).forEach(g=>{ const nome=(g.find(r=>/-/.test(r.n))||g[0]).n;
    g.forEach(r=>{ const sit=(String(r.s).split('·')[0]||'').trim().toLowerCase(); r.n0=r.n; r.n=nome+(sit?' · área '+sit:''); r.dup=g.length; }); }); }
document.getElementById('eyebrow').textContent=UFL.length+' estados · editais conferidos em '+dbr(atual);
const st={uf:'ALL',types:new Set(['I','T']),tt:new Set(['restauracao']),q:'',ed:'',quem:'',ind:'none',chosen:false,fundo:'sat',lyr:{veg:false,rios:false,nasc:false,apcb:false,uc:false,ti:true,semi:false,rec:false,pasto:false,emb:false,estr:false,nomes:true}};
if(PAGE_UF&&UFI[PAGE_UF]) st.uf=PAGE_UF;
window.GH_ST=st; // o alerta por e-mail (fim do arquivo) lê estado, tipos e público escolhidos
/* chave nova (15/12): o mapa abre leve para todo mundo, só com as comunidades (pedido do Paulo) */
const KEY='gh-mapa-editais5';
try{const s=JSON.parse(localStorage.getItem(KEY)||'null'); if(s){st.ind=s.ind||'none'; if(s.types&&s.types.length) st.types=new Set(s.types); if(s.lyr) Object.assign(st.lyr,s.lyr); if(s.uf&&(s.uf==='ALL'||UFI[s.uf])) st.uf=s.uf; if(s.ed==='*') st.ed='*'; if(s.fundo==='sat'||s.fundo==='mapa') st.fundo=s.fundo; if(Array.isArray(s.tt)){const t=s.tt.filter(k=>TIPN[k]); if(t.length) st.tt=new Set(t);}}}catch(e){}
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify({types:[...st.types],ind:st.ind,lyr:st.lyr,fundo:st.fundo,uf:st.uf,ed:st.ed==='*'?'*':'',tt:[...st.tt]}))}catch(e){}};

/* ---------- mapa ---------- */
const map=L.map('map',{zoomControl:false,attributionControl:false,minZoom:3,maxZoom:14,zoomSnap:.25,zoomDelta:.5});
L.control.zoom({position:'topright'}).addTo(map);
L.control.scale({imperial:false,position:'bottomleft'}).addTo(map);
const REN={};
[['base',300],['veg',310],['choro',320],['rios',330],['lines',340]].forEach(([n,z])=>{const p=map.createPane(n);p.style.zIndex=z;p.style.pointerEvents='none';REN[n]=L.canvas({pane:n,padding:.3});});
const MAIN=L.canvas({padding:.3});
/* fundo: satélite (Esri World Imagery) com nomes de lugares e estradas por cima, ou o mapa simples de biomas */
map.createPane('sat').style.zIndex=200; const pl=map.createPane('rotulos'); pl.style.zIndex=640; pl.style.pointerEvents='none';
const ESRI='https://server.arcgisonline.com/ArcGIS/rest/services/';
const SAT=L.tileLayer(ESRI+'World_Imagery/MapServer/tile/{z}/{y}/{x}',{pane:'sat',maxZoom:19,maxNativeZoom:18,attribution:'Imagem: Esri, Maxar, Earthstar Geographics e comunidade de usuários do GIS'});
const ROT=L.tileLayer(ESRI+'Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}',{pane:'rotulos',maxZoom:19,maxNativeZoom:18,attribution:'Rótulos: Esri, HERE, Garmin, OpenStreetMap'});
const ESTR=L.tileLayer(ESRI+'Reference/World_Transportation/MapServer/tile/{z}/{y}/{x}',{pane:'rotulos',maxZoom:19,maxNativeZoom:18,opacity:.75});
/* camadas de fora, servidas pelos órgãos (só imagem, sem dado pessoal): pasto degradado e embargos */
map.createPane('ext').style.zIndex=315; map.getPane('ext').style.pointerEvents='none';
const PASTO=L.tileLayer.wms('https://ows.lapig.iesa.ufg.br/ows',{pane:'ext',layers:'pasture_vigor_col9_s100',format:'image/png',transparent:true,MSFILTER:'year=2023',opacity:.75,minZoom:5,attribution:'Pastagem: MapBiomas/LAPIG-UFG (vigor 2023)'});
const ArcExp=L.TileLayer.extend({getTileUrl(c){const t=this.getTileSize(), m=this._map, a=L.CRS.EPSG3857.project(m.unproject(c.scaleBy(t),c.z)), b=L.CRS.EPSG3857.project(m.unproject(c.add([1,1]).scaleBy(t),c.z));
  return this._url+'/export?bbox='+[a.x,b.y,b.x,a.y].map(v=>v.toFixed(1)).join(',')+'&bboxSR=3857&imageSR=3857&size='+t.x+','+t.y+'&format=png32&transparent=true&f=image&dynamicLayers='+encodeURIComponent(this.options.dl);}});
const dlCor=(f,o)=>JSON.stringify([{id:0,source:{type:'mapLayer',mapLayerId:0},drawingInfo:{renderer:{type:'simple',symbol:{type:'esriSFS',style:'esriSFSSolid',color:f,outline:{type:'esriSLS',style:'esriSLSSolid',color:o,width:.8}}}}}]);
const IBAMA='https://pamgia.ibama.gov.br/server/rest/services/01_Publicacoes_Bases/';
/* rios e vegetação do Brasil todo pelo serviço do IBGE (só imagem). Nos estados com camada própria (AL, PB, PE, SE, PA) a nossa fica por cima. Paulo, 15/12 */
const IBGEW='https://geoservicos.ibge.gov.br/geoserver/wms';
map.createPane('extveg').style.zIndex=305; map.getPane('extveg').style.pointerEvents='none';
map.createPane('extrio').style.zIndex=325; map.getPane('extrio').style.pointerEvents='none';
const VEGW=L.tileLayer.wms(IBGEW,{pane:'extveg',layers:'BDIA:gpc_vege',format:'image/png',transparent:true,opacity:.6,minZoom:7,attribution:'Vegetação: IBGE (Base Contínua de Vegetação)'});
const RIOW=L.tileLayer.wms(IBGEW,{pane:'extrio',layers:'CCAR:BC250_2025_hid_trecho_drenagem_l',format:'image/png',transparent:true,opacity:.7,minZoom:8,attribution:'Rios: IBGE BC250 (2025)'});
const VEGLEG=IBGEW+'?service=WMS&version=1.1.1&request=GetLegendGraphic&format=image/png&layer=BDIA:gpc_vege';
const EMB=L.layerGroup([new ArcExp(IBAMA+'adm_embargos_ibama_a/MapServer',{pane:'ext',minZoom:7,dl:dlCor([235,90,20,170],[150,30,0,255]),attribution:'Embargos: Ibama e ICMBio (PAMGIA)'}),
  new ArcExp(IBAMA+'adm_embargo_icmbio_a/MapServer',{pane:'ext',minZoom:7,dl:dlCor([170,60,200,170],[100,20,130,255])})]);
L.control.attribution({position:'bottomright',prefix:false}).addTo(map);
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
  document.documentElement.classList.toggle('fundo-sat',st.fundo==='sat'); // cores de linha mais claras em cima do satélite
  [L_bio,L_states,L_semi,I_ti].forEach(l=>l&&map.removeLayer(l));
  const BC={'Amazônia':css('--b-am'),'Caatinga':css('--b-ca'),'Mata Atlântica':css('--b-ma'),'Cerrado':css('--b-ce'),'Pampa':css('--b-ce'),'Pantanal':css('--b-am')};
  L_bio=L.geoJSON(B.biomes,{renderer:REN.base,pane:'base',interactive:false,style:f=>({stroke:false,fillColor:BC[f.properties.name_biome]||css('--land'),fillOpacity:1})});
  fundo();
  L_states=L.geoJSON(B.states,{renderer:REN.lines,pane:'lines',interactive:false,style:f=>{const on=!!UFI[f.properties.abbrev_state];return{color:on?css('--stroke-strong'):css('--stroke'),weight:on?1.2:.6,fill:false}}}).addTo(map);
  L_semi=L.geoJSON(B.semi,{renderer:REN.lines,pane:'lines',interactive:false,style:{color:css('--semi'),weight:1.3,dashArray:'5 4',fill:false}});
  I_ti=L.geoJSON(B.ti,{renderer:MAIN,style:{color:css('--ti-line'),weight:.9,fillColor:css('--ti-fill'),fillOpacity:.45},onEachFeature:(f,l)=>{const e=f.properties.e;l.bindTooltip('TI '+f.properties.n+(e?' · '+e:''),{sticky:true});l.bindPopup(`<div class="pp"><h3>TI ${esc(f.properties.n)}</h3>${e?`<div class="v">Povo ${esc(e)}</div>`:''}<div class="warn">Limite da FUNAI (25/06/2025).</div></div>`)}});
}

function fundo(){
  const sat=st.fundo==='sat';
  [SAT,ROT].forEach(l=>sat?map.hasLayer(l)||l.addTo(map):map.removeLayer(l));
  if(!sat) map.removeLayer(ESTR); else if(st.lyr.estr) map.hasLayer(ESTR)||ESTR.addTo(map);
  if(L_bio){sat?map.removeLayer(L_bio):map.hasLayer(L_bio)||L_bio.addTo(map);}
  document.documentElement.classList.toggle('fundo-sat',sat);
  document.querySelectorAll('[name=fundo]').forEach(i=>i.checked=i.value===st.fundo);
}
document.querySelectorAll('[name=fundo]').forEach(i=>i.onchange=()=>{st.fundo=i.value;save();rebuildAll();});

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
  <div class="warn">${by('A')} assentamentos · ${by('Q')} quilombos · ${by('T')} territórios tradicionais · ${by('I')} TIs${p.rec?' · <b>município da lista do Recaatingar</b>':''}</div>
  ${prefHtml(p.abbrev_state,p.name_muni,biomaMun(p.abbrev_state,p.name_muni))}</div>`;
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
  const det=st.lyr.veg||st.lyr.rios||st.lyr.nasc||st.lyr.uc||st.lyr.apcb||st.ind!=='none';
  if(z<6&&det) say('Aproxime ou escolha um estado para ver vegetação, rios e municípios');
  else if(st.lyr.pasto&&z<5) say('Aproxime mais para ver as pastagens');
  else if(st.lyr.veg&&z<7) say('Aproxime mais para ver a vegetação');
  else if(st.lyr.rios&&z<8) say('Aproxime mais para ver os rios');
  else if(st.lyr.nasc&&z<9&&Object.values(UFD).some(d=>d.nasc)) say('Aproxime mais para ver as nascentes estimadas');
  else if(st.lyr.emb&&z<7) say('Aproxime mais para ver as áreas embargadas');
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
  tog(G.veg,st.lyr.veg); tog(G.rios,st.lyr.rios); tog(VEGW,st.lyr.veg); tog(RIOW,st.lyr.rios); tog(PASTO,st.lyr.pasto); tog(EMB,st.lyr.emb); tog(ESTR,st.lyr.estr&&st.fundo==='sat'); tog(L_semi,st.lyr.semi); tog(G.rec,st.lyr.rec); tog(G.choro,st.ind!=='none');
  G.choro.eachLayer(l=>l.setStyle(choroStyle));
}
map.on('zoomend',()=>{G.rios.eachLayer(l=>l.setStyle&&l.setStyle(rioStyle)); const want=st.lyr.nasc&&map.getZoom()>=9; if(want!==map.hasLayer(G.nasc)) order();});

/* contorno oficial do território da comunidade (quando existe): TI = FUNAI, RESEX/RDS = MMA/CNUC, quilombo = IBGE Censo 2022 */
map.createPane('terr').style.zIndex=450;
const TERR=L.layerGroup().addTo(map); let TERR_I=null, TQP=null;
const TQS={TITULADO:'titulado',RTID:'RTID publicado',DECRETO:'decreto publicado',PORTARIA:'portaria publicada','ESTUDO TÉCNICO':'em estudo técnico',DELIMITADO:'delimitado'};
const TFONTE={ti:'FUNAI (25/06/2025)',uc:'MMA/CNUC (08/2025)',tq:'IBGE, Censo 2022, territórios quilombolas oficialmente delimitados'};
function geoTerr(r){ const [k,v]=r.pg.split(':');
  if(k==='ti') return Promise.resolve(B.ti.features[+v]?{f:B.ti.features[+v],nome:'TI '+B.ti.features[+v].properties.n}:null);
  if(k==='uc') return ensureUF(r.uf).then(()=>{const f=UFD[r.uf]&&UFD[r.uf].uc&&UFD[r.uf].uc.features[+v]; return f?{f,nome:String(f.properties.name_conservation_unit||'').toLowerCase().replace(/(^|\s)\S/g,c=>c.toUpperCase())}:null;});
  if(k==='tq'){ TQP=TQP||fetch('territorios.json').then(x=>x.json()).then(d=>{const o={};d.features.forEach(f=>o[f.properties.cod]=f);return o;}).catch(e=>{TQP=null;throw e;});
    return TQP.then(o=>o[v]?{f:o[v],nome:'Território quilombola '+o[v].properties.n,st:o[v].properties.s}:null); }
  return Promise.resolve(null); }
function hideTerr(){TERR.clearLayers(); TERR_I=null; document.querySelectorAll('.btn.terr').forEach(b=>{b.classList.remove('on');b.textContent='Mostrar o território no mapa';});}
function showTerr(r,btn){
  if(TERR_I===r.i){hideTerr();return;}
  if(btn){btn.disabled=true;btn.textContent='Carregando…';}
  geoTerr(r).then(g=>{ if(btn) btn.disabled=false;
    if(!g){ if(btn) btn.textContent='Contorno não encontrado'; return; }
    hideTerr(); TERR_I=r.i; const k=r.pg.split(':')[0];
    const lay=L.geoJSON(g.f,{pane:'terr',interactive:false,style:{color:'#ffd23f',weight:3,opacity:1,fillColor:'#ffd23f',fillOpacity:.12}});
    const halo=L.geoJSON(g.f,{pane:'terr',interactive:false,style:{color:'#13262a',weight:6,opacity:.55,fill:false}});
    TERR.addLayer(halo); TERR.addLayer(lay);
    const c=lay.getBounds().getCenter();
    TERR.addLayer(L.tooltip({permanent:true,direction:'top',className:'tl',interactive:false,pane:'terr'}).setLatLng(c).setContent(esc(g.nome)+(g.st?' · '+esc(TQS[g.st]||g.st):'')+'<br><small>Contorno: '+esc(TFONTE[k])+'</small>'));
    map.closePopup(); map.fitBounds(lay.getBounds(),{padding:[50,50],maxZoom:14});
    if(btn){btn.classList.add('on');btn.textContent='Esconder o território';}
  }).catch(e=>{console.error(e); if(btn){btn.disabled=false;btn.textContent='Não deu para carregar agora';}});
}
document.addEventListener('click',ev=>{const b=ev.target.closest&&ev.target.closest('.btn.terr[data-i]'); if(b) showTerr(R[+b.dataset.i],b);});
let I_pts; const markers=new Map();
function popup(r){
  const open=openOk(r).map(id=>{const e=EDB[id];return `<div class="oe"><span class="tag ${e.status==='aberto'?'open':'cont'}">${esc(e.curto)}${e.prazo?' · até '+dbr(e.prazo):''}</span> ${MODO(e)!=='dinheiro'?modoTag(e)+' ':''}${diasTag(e)}<div class="why">Por que aparece: ${esc(porque(e,r))}.</div></div>`;}).join('');
  const watch=r.ed.filter(id=>!isOpen(EDB[id])&&okCom(EDB[id])).map(id=>`<span class="tag">${esc(EDB[id].curto)}</span>`).join('');
  const size=r.t==='I'?(r.area?fmt(r.area)+' ha':''):(r.fam!=null?fmt(r.fam)+' famílias':'');
  return `<div class="pp"><h3>${esc(r.n)}</h3><div class="v">${TNAME[r.t]} · ${esc(r.m)}/${r.uf}</div>
  ${r.e?`<div class="k">Povo</div><div class="v">${esc(r.e)}</div>`:''}
  <div class="k">Situação oficial</div><div class="v">${esc(r.s)}${size?' · '+size:''}</div>
  <div class="k">Bioma</div><div class="v">${r.b||'—'}${r.sa?' · semiárido':''}</div>
  <div class="k">Editais abertos que podem servir${st.quem?' · para '+esc(PUBN[st.quem].toLowerCase()):''}</div><div class="v">${open||'Nenhum aberto agora para este lugar.'}</div>
  ${watch?`<div class="k">Para acompanhar</div><div class="v">${watch}</div>`:''}
  ${r.dup?`<div class="warn">A FUNAI tem ${r.dup} registros para esta terra indígena, com situações diferentes (por exemplo, a área já regularizada e uma ampliação). Por isso ela aparece ${r.dup} vezes no mapa.</div>`:''}<div class="warn">Cada edital tem regras próprias de quem pode propor e de área. Confira na aba Editais.${r.t==='I'?' Projeto em terra indígena começa pela consulta à organização do povo e passa pela FUNAI.':''}${r.ap?' O ponto está na sede do município; a comunidade fica em outro local.':''}</div>
  <div class="pacts">${r.pg?`<button type="button" class="btn terr${TERR_I===r.i?' on':''}" data-i="${r.i}">${TERR_I===r.i?'Esconder o território':'Mostrar o território no mapa'}</button> `:''}<button type="button" class="btn ficha" data-i="${r.i}">Ficha em PDF</button></div></div>`;
}
/* nomes das comunidades: a partir do zoom 7 (estado na tela), só o que está na tela, sem sobrepor (no máximo 250, para não pesar) */
const NOMES=L.layerGroup().addTo(map); let F_now=[];
function curto(n){n=String(n).replace(/^Comunidade (Quilombola |Remanescente de Quilombo )?/i,'').replace(/^Território quilombola /i,'');return n.length>30?n.slice(0,29)+'…':n;}
function rotulos(){NOMES.clearLayers(); if(!st.lyr.nomes||map.getZoom()<7) return; const b=map.getBounds().pad(.05); let n=0;
  /* sem sobreposição: cada nome ocupa a largura do texto (~6 px por letra) x 15 px; se já tem nome ali, este fica só no ponto (aparece ao aproximar) */
  const occ=new Set(), W=12, H=15;
  const pri=[...F_now].sort((a,c)=>(openOk(c).length-openOk(a).length)||(a.t==='A')-(c.t==='A'));
  for(const r of pri){ if(r.lat==null||!b.contains([r.lat,r.lon])) continue;
    const pt=map.latLngToContainerPoint([r.lat,r.lon]), w=curto(r.n).length*6+14, x0=Math.floor((pt.x+3)/W), x1=Math.floor((pt.x+3+w)/W), y0=Math.floor((pt.y-8)/H), y1=Math.floor((pt.y+7)/H);
    const ks=[]; for(let x=x0;x<=x1;x++) for(let y=y0;y<=y1;y++) ks.push(x+':'+y);
    if(ks.some(k=>occ.has(k))) continue; ks.forEach(k=>occ.add(k)); if(++n>250) break;
    L.tooltip({permanent:true,direction:'right',offset:[5,0],className:'cl',interactive:false}).setLatLng([r.lat,r.lon]).setContent(esc(curto(r.n))).addTo(NOMES);} }
/* editais que valem para o que está na tela: junta os editais das comunidades visíveis; muda sozinho ao mover o mapa */
const VIS=document.getElementById('vised'), VISN=document.getElementById('vis-n'), VISL=document.getElementById('vis-list');
if(VIS&&!matchMedia('(max-width:760px)').matches) VIS.open=true;
function visEditais(){ if(!VIS) return; if(!st.chosen||!F_now.length){VIS.hidden=true;return;}
  const b=map.getBounds(), cnt={}; let nv=0;
  for(const r of F_now){ if(r.lat==null||!b.contains([r.lat,r.lon])) continue; nv++; r.ed.forEach(id=>cnt[id]=(cnt[id]||0)+1); }
  const L2=Object.keys(cnt).map(id=>EDB[id]).filter(e=>e&&okCom(e)).sort((a,b)=>ORD[a.status]-ORD[b.status]||(a.prazo||'9').localeCompare(b.prazo||'9'));
  const ab=L2.filter(isOpen);
  VIS.hidden=false; VISN.textContent=ab.length+(ab.length===1?' aberto':' abertos');
  VISL.innerHTML=nv?(L2.length?L2.map(e=>`<button type="button" class="ve ${isOpen(e)?'open':''}" data-id="${esc(e.id)}"><span class="nm">${esc(e.curto)}</span><span class="mt2">${isOpen(e)?(e.prazo?'até '+dbr(e.prazo)+(falta(e)?' · '+falta(e):''):'fluxo contínuo'):'acompanhar'} · ${fmt(cnt[e.id])} lugar${cnt[e.id]===1?'':'es'}</span></button>`).join(''):'<p class="none">Nenhum edital cadastrado para esta área.</p>'):'<p class="none">Nenhuma comunidade na tela. Mova ou afaste o mapa.</p>';
  if(st.ed) VISL.insertAdjacentHTML('afterbegin','<button type="button" class="ve clr" data-id="">← Mostrar comunidades de todos os editais</button>');
  if(L2.length) VISL.insertAdjacentHTML('afterbegin','<button type="button" class="vdet">Ver prazo, valor e link oficial</button>');
  const vd=VISL.querySelector('.vdet'); if(vd) vd.onclick=()=>openEd();
  VISL.querySelectorAll('.ve').forEach(bt=>bt.onclick=()=>{st.ed=bt.dataset.id;save();syncUI();segNow();render(false);});}
let tVis; map.on('moveend zoomend',()=>{clearTimeout(tVis);tVis=setTimeout(()=>{rotulos();visEditais();},120);});
function order(){
  let op=null; if(I_pts) I_pts.eachLayer(m=>{if(!op&&m.isPopupOpen()) op=m;});
  [G.mun,G.apcb,G.uc,I_ti,G.nasc,I_pts].forEach(l=>l&&map.removeLayer(l));
  G.mun.addTo(map);
  if(st.lyr.apcb) G.apcb.addTo(map);
  if(st.lyr.uc) G.uc.addTo(map);
  if(st.lyr.ti&&st.types.has('I')) I_ti.addTo(map);
  if(st.lyr.nasc&&map.getZoom()>=9) G.nasc.addTo(map);
  if(I_pts) I_pts.addTo(map);
  if(op) op.openPopup();
  legend(); updHint();
}
const edOk=r=>!st.ed||(st.ed==='*'?openOk(r).length>0:r.ed.includes(st.ed));
function filtered(){
  const T=toks(st.q);
  return R.filter(r=>(st.uf==='ALL'||r.uf===st.uf)&&st.types.has(r.t)&&edOk(r)&&(!T.length||hit(r,T)));
}
/* nota de relevância: nome que começa com a busca > nome que contém > resto */
const SYNW=new Set(Object.values(SYN).join(' ').split(' '));
function rank(r,T0){ const T=T0.filter(w=>!SYNW.has(w)); const qc=T.join(''); if(!T.length) return 0; if(r.knc.startsWith(qc)||r.knc.replace(/^(ti|pa)/,'').startsWith(qc)) return 3; if(T.every(w=>r.kn.includes(w))) return 2; return 1; }
function render(fit){
  legend();
  const C={A:css('--c-a'),Q:css('--c-q'),T:css('--c-t'),I:css('--c-i')};
  if(I_pts) map.removeLayer(I_pts); markers.clear();
  const F=st.chosen?filtered():[]; F_now=F; I_pts=L.layerGroup();
  const T=toks(st.q), qc=T.join('');
  const z=map.getZoom(), sm=z<5?.55:z<6?.75:1;
  F.forEach(r=>{ if(r.lat==null) return;
    const m=L.circleMarker([r.lat,r.lon],{renderer:MAIN,radius:(r.t==='A'?3.4:r.t==='I'?4.2:4.6)*sm,color:css('--panel'),weight:.8,fillColor:C[r.t],fillOpacity:.95});
    m.bindPopup(()=>popup(r),{maxWidth:320,autoPanPaddingTopLeft:L.point(12,90)}); m._ri=r.i; I_pts.addLayer(m); markers.set(r.i,m);
  });
  order(); rotulos(); visEditais();
  document.getElementById('count').textContent=fmt(F.length)+' de '+fmt(R.length);
  const list=document.getElementById('list'); list.innerHTML='';
  /* sugestões de lugar: estado e qualquer município do Brasil (lista do IBGE carregada só na 1ª busca) */
  let late=[];
  if(T.length&&qc.length>=2){
    const box=document.createElement('div');box.className='sugg'; late=[];
    const add=(t1,t2,go)=>{const b=document.createElement('button');b.className='item';b.type='button';b.innerHTML=`<div class="t1">${t1}</div><div class="t2">${t2}</div>`;b.onclick=go;box.appendChild(b);};
    UFL.filter(u=>u.toLowerCase()===qc||sNorm(UFI[u].nome).replace(/ /g,'').startsWith(qc)).slice(0,2).forEach(u=>{
      const n=R.filter(r=>r.uf===u).length;
      add(`Ir para ${esc(UFI[u].nome)} (${u})`,`Estado · ${fmt(n)} comunidades e territórios no mapa`,()=>{st.uf=u;st.q='';document.getElementById('q').value='';save();syncUI();segNow();ensureUF(u);render(true);});});
    if(qc.length>=3){
      if(GAZ){
        GAZ.filter(x=>(st.uf==='ALL'||x.uf===st.uf)&&(x.kc.includes(qc)||T.every(w=>x.k.includes(w))))
          .sort((a,b)=>(b.kc.startsWith(qc))-(a.kc.startsWith(qc))||((MUNS[b.uf+'|'+b.m]||{rows:[]}).rows.length-(MUNS[a.uf+'|'+a.m]||{rows:[]}).rows.length))
          .slice(0,5).forEach(x=>{const mu=MUNS[x.uf+'|'+x.m]||null;
            if(!mu&&F.length){late.push(x);return;} /* município sem comunidade vai para o fim da lista, quando há comunidades achadas */
            add(`Ir para ${esc(x.m)}/${x.uf}`,`Município · ${mu?fmt(mu.rows.length)+(mu.rows.length===1?' comunidade ou território no mapa':' comunidades e territórios no mapa'):'nenhuma comunidade no mapa; mostra o lugar'}`,()=>goPlace(x,mu));});
      } else carregarGaz();
    }
    if(box.childNodes.length) list.appendChild(box);
  }
  const sorted=[...F].sort((a,b)=>rank(b,T)-rank(a,T)||openOk(b).length-openOk(a).length||a.uf.localeCompare(b.uf)||a.m.localeCompare(b.m,'pt')||a.n.localeCompare(b.n,'pt'));
  sorted.slice(0,200).forEach(r=>{const b=document.createElement('button');b.className='item';b.type='button';
    const tags=openOk(r).map(id=>`<span class="mini ${EDB[id].status==='aberto'?'open':'cont'}">${esc(EDB[id].curto)}</span>`).join('');
    b.innerHTML=`<div class="t1">${esc(r.n)}</div><div class="t2">${TNAME[r.t]} · ${esc(r.m)}/${r.uf}</div>${tags?`<div class="t3">${tags}</div>`:''}`;
    b.onclick=()=>{if(r.lat==null) return; map.flyTo([r.lat,r.lon],Math.max(map.getZoom(),10),{duration:.6}); setTimeout(()=>{const m=markers.get(r.i); m&&m.openPopup();},800);
      if(matchMedia('(max-width:760px)').matches) document.getElementById('map').scrollIntoView({behavior:'smooth'});};
    list.appendChild(b);});
  if(late.length){const lb=document.createElement('div');lb.className='sugg';
    late.forEach(x=>{const b=document.createElement('button');b.className='item';b.type='button';b.innerHTML=`<div class="t1">Ir para ${esc(x.m)}/${x.uf}</div><div class="t2">Município · nenhuma comunidade no mapa; mostra o lugar</div>`;b.onclick=()=>goPlace(x,null);lb.appendChild(b);});
    list.appendChild(lb);}
  if(sorted.length>200){const d=document.createElement('div');d.className='more';d.textContent=`Mostrando 200 de ${fmt(sorted.length)}. Filtre por estado, tipo ou busca para ver o restante.`;list.appendChild(d);}
  if(!sorted.length&&st.chosen){const d=document.createElement('div');d.className='more';
    const wide=T.length?R.filter(r=>hit(r,T)):[];
    if(wide.length){ d.innerHTML=`Nada com os filtros de agora, mas achei <b>${fmt(wide.length)}</b> em outros tipos ou estados. <button class="linkbtn" type="button">Procurar em tudo</button>`;
      d.querySelector('button').onclick=()=>{st.types=new Set(['A','Q','T','I']);st.uf='ALL';st.ed='';syncUI();segNow();render(true);}; }
    else d.textContent=T.length?'Não achei esse nome. Tente só uma parte (ex.: "Wassu" em vez do nome inteiro) ou o nome do município.':'Nenhuma comunidade com esses filtros. Marque mais tipos ou mude o estado.';
    list.appendChild(d);}
  if(!st.chosen){const d=document.createElement('div');d.className='more';d.textContent='Escolha o que quer ver no pop-up para começar.';list.appendChild(d);}
  if(fit===undefined) fit=false;
  if(fit==='q'){ const ll=F.filter(r=>r.lat!=null).map(r=>[r.lat,r.lon]); if(ll.length&&ll.length<=3000) map.fitBounds(ll,{padding:[40,40],maxZoom:11}); }
  else if(fit){ if(st.uf!=='ALL'){const [w,s,e,n]=UFI[st.uf].bbox;map.fitBounds([[s,w],[n,e]],{padding:[20,20]});}
    else fitBR();}
}
let lastZ=null; const zc=z=>z<5?0:z<6?1:2; map.on('zoomend',()=>{const z=map.getZoom(); if(zc(z)!==zc(lastZ)) render(false); lastZ=z;});
let GAZ=null, GAZ_P=null;
function carregarGaz(){ if(GAZ_P) return; GAZ_P=fetch('municipios.json').then(r=>r.json()).then(j=>{
  GAZ=j.m.map(([m,uf,lat,lon])=>{const k=sNorm(m);return{m,uf,lat,lon,k,kc:k.replace(/ /g,'')};}); if(st.q.trim()) render(false);}).catch(()=>{GAZ_P=null;}); }
function goPlace(x,mu){ setTimeout(()=>prefPop(x),700); if(mu&&mu.rows.some(r=>r.lat!=null)) return goMun(mu);
  if(st.uf!=='ALL'&&st.uf!==x.uf){st.uf=x.uf;syncUI();} ensureUF(x.uf);
  map.flyTo([x.lat,x.lon],11,{duration:.6}); say(`${x.m}/${x.uf}: sede do município`); setTimeout(()=>say(''),4000);
  if(matchMedia('(max-width:760px)').matches) document.getElementById('map').scrollIntoView({behavior:'smooth'}); }
function prefPop(x){ if(x.lat==null) return; L.popup({maxWidth:320,autoPan:true,autoPanPaddingTopLeft:[20,80]}).setLatLng([x.lat,x.lon])
  .setContent(`<div class="pp"><h3>Prefeitura de ${esc(x.m)} / ${x.uf}</h3>${prefHtml(x.uf,x.m,biomaMun(x.uf,x.m))}</div>`).openOn(map); }
function goMun(x){ if(st.uf!=='ALL'&&st.uf!==x.uf){st.uf=x.uf;syncUI();}
  ensureUF(x.uf); const ll=x.rows.filter(r=>r.lat!=null).map(r=>[r.lat,r.lon]);
  if(ll.length) map.fitBounds(ll,{padding:[60,60],maxZoom:11});
  if(matchMedia('(max-width:760px)').matches) document.getElementById('map').scrollIntoView({behavior:'smooth'}); }
document.getElementById('stat').innerHTML=`<b>${fmt(R.length)}</b> comunidades e territórios · <b>${UFL.length}</b> estados · <b>${ED.filter(isOpen).length}</b> editais abertos ligados a lugares do mapa`;

/* ---------- quem vai propor (filtro das listas de editais e do pop-up) ---------- */
function pubTxt(e){return e.publico&&e.publico.length?`<span class="pub">${e.publico.map(k=>esc(PUBN[k])).join(' · ')}</span>`:'';}
function tipTxt(e){return `<span class="tipos">${tiposDe(e).map(k=>`<span class="tp tp-${k}">${esc(TIPN[k])}</span>`).join('')}</span>`;}
const QBARS=[];
function quemBar(id,pad){const w=document.createElement('div');w.className='quem'+(pad?' pad':'');
  w.innerHTML=`<label for="${id}u">Estado</label><select id="${id}u" class="qu"></select><label for="${id}t">Tipo</label><select id="${id}t" class="qt"><option value="*">Todos os tipos</option>${TIP.map(([k,t])=>`<option value="${k}">${esc(t)}</option>`).join('')}<option value="+" hidden>Os que escolhi</option></select><label for="${id}">Quem vai propor?</label><select id="${id}" class="qq"><option value="">Qualquer um</option>${PUB.map(([k,t])=>`<option value="${k}">${esc(t)}</option>`).join('')}</select><span class="qn" aria-live="polite"></span>`;
  const us=w.querySelector('.qu'); us.innerHTML='<option value="ALL">Brasil (todos os estados)</option>'+UFL.map(u=>`<option value="${u}">${esc(UFI[u].nome)}</option>`).join('');
  us.onchange=()=>{ufSel.value=us.value;ufSel.onchange();};
  const s=w.querySelector('.qq'); s.value=st.quem; s.onchange=()=>setQuem(s.value);
  const ts=w.querySelector('.qt'); ts.onchange=()=>{ if(ts.value==='+') return; setTipos(ts.value==='*'?TIP.map(x=>x[0]):[ts.value]); };
  QBARS.push(w); return w;}
function tipVal(){return st.tt.size===TIP.length?'*':st.tt.size===1?[...st.tt][0]:'+';}
function setTipos(ks){const t=ks.filter(k=>TIPN[k]); st.tt=new Set(t.length?t:['restauracao']); save(); setQuem(st.quem); if(st.chosen) render(false); segNow();}
function setQuem(v){st.quem=PUBN[v]?v:''; filtraEds();
  if(I_pts) I_pts.eachLayer(m=>{if(m.isPopupOpen()) m.setPopupContent(popup(R[m._ri]));});}
/* as duas listas de editais (aba e janela) mostram só o que serve para o estado, o tipo e quem vai propor */
function filtraEds(){ if(!QBARS.length) return; let ab=0,ac=0; const filtra=st.quem||st.tt.size<TIP.length||st.uf!=='ALL';
  document.querySelectorAll('#edlist .ed,#edm-list .er:not(.old)').forEach(el=>{el.hidden=!okLista(el._e);});
  ED.forEach(e=>{if(okLista(e)) isOpen(e)?ab++:ac++;});
  QBARS.forEach(w=>{w.querySelector('.qq').value=st.quem;w.querySelector('.qt').value=tipVal();w.querySelector('.qu').value=st.uf;
    w.querySelector('.qn').textContent=ab+ac?`${ab} ${ab===1?'aberto':'abertos'} e ${ac} para acompanhar${filtra?' com esses filtros':''}`:'Nenhum edital com esses filtros. Troque o tipo ou quem vai propor.';});
  document.getElementById('ned').textContent=ab;}

/* ---------- aba editais ---------- */
const ORD={aberto:0,continuo:1,acompanhar:2};
const EDFORA=E.editais.filter(e=>NOMAP(e)&&isOpen(e)&&!(e.prazo&&e.prazo<hoje)).length; // abertos sem ligação com um lugar: só na aba Editais do Radar
document.getElementById('ednote').textContent='Editais que alcançam os estados do mapa: restauração e meio ambiente, e também cultura, direitos e renda (escolha o tipo aqui em cima ou no pop-up inicial). "Para acompanhar" são programas sem chamada aberta hoje. Edital com prazo vencido sai da lista sozinho. Sempre leia o edital oficial antes de montar uma proposta.';
if(EDFORA) document.getElementById('ednote').insertAdjacentHTML('beforeend',` ${EDFORA===1?'Mais 1 edital aberto, prêmio ou chamada':`Mais ${EDFORA} editais abertos, prêmios ou chamadas`} sem ligação com um lugar, só na <a href="../radar/#editais" target="_top">aba Editais do Radar</a>.`);
const edlist=document.getElementById('edlist');
[...ED].sort((a,b)=>ORD[a.status]-ORD[b.status]||(a.prazo||'9').localeCompare(b.prazo||'9')).forEach(e=>{
  const n=R.filter(r=>r.ed.includes(e.id)).length;
  const d=document.createElement('article');d.className='ed';d._e=e;
  d.innerHTML=`<span class="st ${e.status}">${STL[e.status]}</span>${diasTag(e)}${modoTag(e)}${tipTxt(e)}<h3>${esc(e.nome)}</h3>
  <dl><dt>Prazo</dt><dd>${esc(e.prazo_txt)}</dd><dt>Valor</dt><dd>${esc(e.valor)}</dd><dt>Quem pode</dt><dd>${esc(e.quem)}${pubTxt(e)}</dd><dt>Onde</dt><dd>${esc(e.onde_txt)}</dd><dt>Financia</dt><dd>${esc(e.financiador)}</dd></dl>
  <div class="acts">${isOpen(e)&&n&&!soGov(e)?`<button class="btn" type="button">Ver ${fmt(n)} comunidades no mapa</button>`:''}<a class="btn" href="${esc(e.link)}" target="_blank" rel="noopener">Fonte oficial</a>${agenda(e)}${ajuda(e)}</div>
  <div class="src">Fonte: ${esc(e.fonte)} · conferido em ${dbr(e.conferido)}</div>`;
  const bt=d.querySelector('button:not(.ics)'); if(bt) bt.onclick=()=>{st.ed=e.id;tiposDe(e).forEach(k=>st.tt.add(k));setQuem(st.quem);st.uf='ALL';syncUI();setTab('c');render(true);};
  const bi=d.querySelector('button.ics'); if(bi) bi.onclick=()=>ics(e);
  edlist.appendChild(d);
});
edlist.before(quemBar('q1',true));
/* ---------- Dinheiro no estado: fontes permanentes (estados.json) ---------- */
let DIN=null, dinLoading=false;
const DINT=[['credito','Crédito (empréstimo)'],['pesquisa','Pesquisa e extensão'],['prefeitura','Para a prefeitura'],['psa','Pagamento por serviços ambientais'],['cultura','Cultura']];
function renderDin(){
  const box=document.getElementById('dinest'); if(!box) return;
  if(st.uf==='ALL'){box.innerHTML='<p class="dinhint">Escolha um estado para ver também os bancos, fundos e programas permanentes dele (crédito, pesquisa, ICMS Ecológico).</p>';return;}
  if(!DIN){ if(!dinLoading){dinLoading=true;fetch('estados.json',{cache:'no-cache'}).then(r=>r.ok?r.json():null).then(j=>{DIN=j||{ufs:{}};renderDin();}).catch(()=>{DIN={ufs:{}};});} box.innerHTML='';return; }
  const L=(DIN.ufs||{})[st.uf]||[]; const nome=UFI[st.uf]?UFI[st.uf].nome:st.uf;
  if(!L.length){box.innerHTML='';return;}
  let h=`<details class="din"><summary>Dinheiro em ${esc(nome)}: fontes permanentes <small>(${L.length})</small></summary>`;
  DINT.forEach(([k,lab])=>{const it=L.filter(x=>x.t===k); if(!it.length) return;
    h+=`<h4>${lab}</h4><ul>`+it.map(x=>`<li>${x.l?`<a href="${esc(x.l)}" target="_blank" rel="noopener">${esc(x.n)}</a>`:`<b>${esc(x.n)}</b>`}<br>${esc(x.d)}${x.fonte?`<br><span class="src2">Fonte: ${esc(x.fonte)}</span>`:''}${x.conferir?(x.l?'<br><span class="warn">⚠️ o site não abriu para nós em 17/12; confira o endereço</span>':'<br><span class="warn">⚠️ não achamos o site oficial; procure pelo nome</span>'):''}</li>`).join('')+'</ul>';});
  h+=`<p class="nt">Não são editais com prazo: são fontes fixas do estado. As regras mudam; confira no site oficial. Atualizado em ${dbr(DIN.atualizado)}.</p></details>`;
  box.innerHTML=h;
}
renderDin();

/* ---------- aba camadas ---------- */
const DET=UFL.filter(u=>(UFI[u].camadas||[]).includes('rios')).join(', ')||'nenhum';
const LYRDEF=[
 {k:'rec',nm:'Municípios do Recaatingar',ds:'Lista oficial da FBDS: municípios da Caatinga com prioridade C4 ou C5. Só neles a área do projeto pode ficar.',ky:()=>`<span><i class="bx" style="background:var(--rec-line);opacity:.35;border-color:var(--rec-line)"></i>Município elegível</span>`},
 {k:'veg',nm:'Vegetação e uso da terra',ds:'IBGE, Base Contínua de Vegetação, em todo o Brasil (aparece ao aproximar; <a href="'+VEGLEG+'" target="_blank" rel="noopener">legenda do IBGE</a>). Em '+(UFL.filter(u=>(UFI[u].camadas||[]).includes('veg')).join(', ')||'nenhum')+' também com a nossa camada simplificada (mata, regeneração, agropecuária).',ky:()=>Object.entries(VEG).map(([k,[n,t]])=>`<span><i class="bx" style="background:var(${t})"></i>${n}</span>`).join('')},
 {k:'rios',nm:'Rios',ds:'Rede de drenagem do IBGE (BC250) em todo o Brasil, ao aproximar o mapa. Em '+DET+' também os trechos em área agrícola e a APP estimada por município.',ky:()=>`<span><i class="ln" style="border-color:var(--river)"></i>Curso d’água</span>`},
 {k:'nasc',nm:'Nascentes estimadas',ds:'Cabeceiras da rede BC250. Aparecem ao aproximar o mapa. Por enquanto em: '+DET+'.',ky:()=>`<span><i class="dot" style="background:var(--spring-ag)"></i>Em área agrícola</span><span><i class="dot" style="background:var(--spring-nat)"></i>Em vegetação nativa</span>`},
 {k:'apcb',nm:'Áreas prioritárias para a biodiversidade',ds:'MMA, 2ª atualização (2018). Em rosa, onde a ação principal indicada é recuperar áreas degradadas.',ky:()=>`<span><i class="bx" style="background:var(--ap-rec);opacity:.6"></i>Ação: recuperação</span><span><i class="bx" style="border:1.5px dashed var(--ap);background:none"></i>Outras ações</span>`},
 {k:'uc',nm:'Unidades de conservação',ds:'MMA/CNUC, agosto de 2025. Aparecem ao aproximar o mapa ou escolher um estado.',ky:()=>`<span><i class="bx" style="background:var(--uc-pi)"></i>Proteção integral</span><span><i class="bx" style="background:var(--uc-us)"></i>Uso sustentável</span>`},
 {k:'pasto',nm:'Pasto degradado',ds:'Vigor das pastagens em 2023 (MapBiomas Coleção 9, LAPIG/UFG). Baixo vigor = pasto degradado. Vem do servidor do LAPIG e aparece ao aproximar o mapa.',ky:()=>`<span><i class="bx" style="background:#f16a6e"></i>Baixo vigor (degradado)</span><span><i class="bx" style="background:#f3b376"></i>Médio</span><span><i class="bx" style="background:#62af56"></i>Alto</span>`},
 {k:'emb',nm:'Áreas embargadas',ds:'Embargos ambientais públicos do Ibama e do ICMBio (PAMGIA/Ibama). Mostra só a área, sem nome de ninguém. Aparece ao aproximar o mapa.',ky:()=>`<span><i class="bx" style="background:rgb(235,90,20)"></i>Ibama</span><span><i class="bx" style="background:rgb(170,60,200)"></i>ICMBio</span>`},
 {k:'nomes',nm:'Nomes das comunidades',ds:'Rótulo pequeno ao lado de cada ponto, quando o mapa está aproximado.',ky:()=>''},
 {k:'estr',nm:'Estradas',ds:'Rodovias e ruas por cima do satélite (Esri).',ky:()=>''},
 {k:'ti',nm:'Terras indígenas (limites)',ds:'FUNAI, 25/06/2025 (redistribuída pelo IPEA).',ky:()=>`<span><i class="bx" style="background:var(--ti-fill)"></i>Terra indígena</span>`},
 {k:'semi',nm:'Limite do semiárido',ds:'Delimitação SUDENE (2017).',ky:()=>`<span><i class="ln" style="border-top:2px dashed var(--semi)"></i>Semiárido</span>`}];
if(!EDB.rec){const i=LYRDEF.findIndex(d=>d.k==='rec'); if(i>=0) LYRDEF.splice(i,1); st.lyr.rec=false;}
const lyrBox=document.getElementById('lyrs');
LYRDEF.forEach(d=>{const lab=document.createElement('label');lab.className='lyr';
  lab.innerHTML=`<input type="checkbox" id="ly-${d.k}"><span class="nm">${d.nm}</span><span class="ds">${d.ds}</span><span class="ky">${d.ky()}</span>`;
  lab.querySelector('input').onchange=e=>{st.lyr[d.k]=e.target.checked;save();syncStatic();order();rotulos();};lyrBox.appendChild(lab);});
document.getElementById('fontes').textContent=B.fontes;
document.getElementById('citar').textContent='GEO HORUS. Mapa de comunidades e editais de restauração. Responsável técnico: Paulo Santos Neto, geógrafo. Editais conferidos em '+dbr(atual)+'. Disponível em: https://geohorus.com/mapa-editais/. Acesso em: '+new Date().toLocaleDateString('pt-BR')+'.';
const indSel=document.getElementById('ind');
{const GR=[['','none'],['Onde falta mata',['pct_nat','app_ha','nasc_agro']],['Onde a mata já está voltando',['pct_sec']]];
 GR.forEach(([g,ks])=>{const par=g?document.createElement('optgroup'):indSel; if(g){par.label=g;indSel.appendChild(par);}
  [].concat(ks).forEach(k=>{if(!IND[k])return;const o=document.createElement('option');o.value=k;o.textContent=IND[k].label;par.appendChild(o);});});}
indSel.onchange=()=>{st.ind=indSel.value;save();syncStatic();drawRamp();legend();};
function drawRamp(){
  const I=IND[st.ind]; const box=document.getElementById('ramp');
  document.getElementById('indnote').textContent=I.note||'Escolha um indicador para colorir os municípios (só nos estados já carregados).';
  box.innerHTML=I.breaks?`<div class="ramp">${I.ramp.map((t,i)=>`<span><i style="background:var(${t})"></i>${I.lab[i]}</span>`).join('')}</div>`:'';
}
function legend(){
  const it=(sw,t)=>`<span class="li">${sw}${t}</span>`;
  const dot=v=>`<span class="dot" style="background:var(${v})"></span>`, box=(v,x='')=>`<i class="bx" style="background:var(${v});${x}"></i>`;
  const TY=[['A','--c-a','Assentamento'],['Q','--c-q','Quilombo'],['T','--c-t','Território trad.'],['I','--c-i','Terra indígena']].filter(([t])=>!st.chosen||st.types.has(t));
  const rows=[`<div class="row">${TY.map(([,v,t])=>it(dot(v),t)).join('')}</div>`];
  if(st.ind!=='none'){const I=IND[st.ind]; rows.push(`<div class="row x" style="font-weight:600">${I.label}</div><div class="ramp x">${I.ramp.map((t,i)=>`<span><i style="background:var(${t})"></i>${I.lab[i]}</span>`).join('')}</div>`);}
  const ex=[]; const any=Object.keys(UFD).length>0;
  if(st.lyr.rec&&any) ex.push(it(box('--rec-line','opacity:.35;border-color:var(--rec-line)'),'Município do Recaatingar'));
  if(st.lyr.veg&&Object.values(UFD).some(d=>d.veg)) ex.push(it(box('--v-flo'),'Mata'),it(box('--v-sec'),'Regeneração'),it(box('--v-agr'),'Agropecuária'));
  if(st.lyr.veg&&map.getZoom()>=7) ex.push(`<span><a href="${VEGLEG}" target="_blank" rel="noopener">Cores da vegetação (IBGE)</a></span>`);
  if(st.lyr.nasc&&map.getZoom()>=9&&Object.values(UFD).some(d=>d.nasc)) ex.push(it(dot('--spring-ag'),'Nascente em área agrícola'));
  if(st.lyr.uc&&any) ex.push(it(box('--uc-pi'),'UC integral'),it(box('--uc-us'),'UC sustentável'));
  if(st.lyr.ti&&st.types.has('I')) ex.push(it(box('--ti-fill'),'Limite de TI'));
  if(st.lyr.pasto) ex.push(it('<i class="bx" style="background:#f16a6e"></i>','Pasto degradado'),it('<i class="bx" style="background:#f3b376"></i>','Pasto médio'),it('<i class="bx" style="background:#62af56"></i>','Pasto bom'));
  if(st.lyr.emb) ex.push(it('<i class="bx" style="background:rgb(235,90,20)"></i>','Embargo Ibama'),it('<i class="bx" style="background:rgb(170,60,200)"></i>','Embargo ICMBio'));
  if(ex.length) rows.push(`<div class="row x">${ex.join('')}</div>`);
  document.getElementById('legend').innerHTML=rows.join('');
}

/* ---------- controles ---------- */
const ufSel=document.getElementById('uf');
[['ALL','Brasil (todos os estados)'],...UFL.map(u=>[u,UFI[u].nome+' ('+u+')'])].forEach(([k,l])=>{const o=document.createElement('option');o.value=k;o.textContent=l;ufSel.appendChild(o);});
ufSel.onchange=()=>{st.uf=ufSel.value; save(); segNow(); filtraEds(); if(st.uf!=='ALL') ensureUF(st.uf); render(true);};
const tBox=document.getElementById('types');
TYPES.forEach(t=>{const lab=document.createElement('label');lab.className='type';const n=R.filter(r=>r.t===t.k).length;
  lab.innerHTML=`<input type="checkbox" id="t-${t.k}"><span class="sw" style="background:var(--c-${t.cls})"></span><span>${t.label}</span><span class="n">${fmt(n)}</span>`;
  lab.querySelector('input').onchange=e=>{e.target.checked?st.types.add(t.k):st.types.delete(t.k);save();segNow();render(false)};tBox.appendChild(lab);});
const eBox=document.getElementById('edchips');
[['','Qualquer'],['*','Algum aberto agora'],...ED.filter(isOpen).filter(e=>R.some(r=>r.ed.includes(e.id))).map(e=>[e.id,e.curto])].forEach(([k,l])=>{const b=document.createElement('button');b.className='chip';b.type='button';b.textContent=l;b.dataset.k=k;b.onclick=()=>{st.ed=k;save();syncUI();segNow();render(false)};eBox.appendChild(b);});
document.getElementById('q').addEventListener('focus',carregarGaz,{once:true});
let tmr;document.getElementById('q').oninput=e=>{clearTimeout(tmr);tmr=setTimeout(()=>{st.q=e.target.value;render(st.q.trim()?'q':false)},250)};
function syncUI(){ try{renderDin();}catch(e){console.error(e);}
  ufSel.value=st.uf;
  eBox.querySelectorAll('.chip').forEach(b=>b.setAttribute('aria-pressed',b.dataset.k===st.ed));
  TYPES.forEach(t=>document.getElementById('t-'+t.k).checked=st.types.has(t.k));
  LYRDEF.forEach(d=>document.getElementById('ly-'+d.k).checked=!!st.lyr[d.k]);
  indSel.value=st.ind; filtraEds();
}
function setTab(t){['c','e','l'].forEach(k=>{document.getElementById('tab-'+k).setAttribute('aria-selected',k===t);document.getElementById('p-'+k).hidden=k!==t;});}
['c','e','l'].forEach(k=>document.getElementById('tab-'+k).onclick=()=>setTab(k));

/* ---------- contagem de uso (sem cookie, sem IP): abrir, lista, WhatsApp, link, alerta. Só no geohorus.com ---------- */
function origemDe(h){ if(!h) return 'direto'; h=h.toLowerCase().replace(/^(www|m|l|lm|mobile)\./,'');
  if(h==='geohorus.com') return 'site';
  for(const [k,v] of [['whatsapp','whatsapp'],['wa.me','whatsapp'],['linkedin','linkedin'],['lnkd.in','linkedin'],['instagram','instagram'],['facebook','facebook'],['fb.com','facebook'],['t.co','x'],['twitter','x'],['x.com','x'],['google','google'],['bing','bing'],['duckduckgo','duckduckgo'],['youtube','youtube'],['tabnews','tabnews'],['ycombinator','hackernews'],['reddit','reddit'],['mail','email'],['outlook','email'],['telegram','telegram']]) if(h.includes(k)) return v;
  return h.replace(/[^a-z0-9.-]/g,'').slice(0,40)||'direto'; }
const MED=(()=>{ let o='';
  try{ o=sessionStorage.getItem('gh_origem')||''; }catch(e){}
  if(!o){ let u=''; try{const P=new URLSearchParams(location.search); u=(P.get('utm_source')||'').toLowerCase().replace(/[^a-z0-9_.-]/g,'').slice(0,40);}catch(e){}
    let h=''; try{h=document.referrer?new URL(document.referrer).hostname:'';}catch(e){}
    o=u||origemDe(h); try{sessionStorage.setItem('gh_origem',o);}catch(e){} }
  // DESLIGADA na 1ª publicação (26/12): o geohorus-alertas com /api/alertas/m ainda não foi publicado. Para ligar: on:location.hostname==='geohorus.com'
  return {o, on:false}; })();
function medir(ev,x){ x=x||{};
  const uf=x.uf!==undefined?x.uf:(st.uf!=='ALL'?st.uf:''), q=x.quem!==undefined?x.quem:st.quem;
  const b=JSON.stringify({e:ev,o:MED.o,uf:uf==='ALL'?'':uf,q:q||'',l:EN?'en':'pt'});
  if(!MED.on){ if(window.GH_DEBUG_MED) (window.GH_MED_LOG=window.GH_MED_LOG||[]).push(JSON.parse(b)); return; }
  try{ if(navigator.sendBeacon&&navigator.sendBeacon('/api/alertas/m',new Blob([b],{type:'text/plain'}))) return;
    fetch('/api/alertas/m',{method:'POST',body:b,keepalive:true,credentials:'omit',headers:{'content-type':'text/plain'}}).catch(()=>{}); }catch(e){} }
window.GH_MEDIR=medir;
try{ const k='gh_aberto:'+location.pathname; if(!sessionStorage.getItem(k)){ sessionStorage.setItem(k,'1'); medir('abrir',{uf:PAGE_UF||'',quem:''}); } }catch(e){}

/* ---------- endereço de cada estado (al.html, pe.html...) e texto pronto para o WhatsApp ---------- */
const ufURL=(uf,quem,extra)=>{const u=new URL('https://geohorus.com/mapa-editais/'+(EN?'en.html':uf&&uf!=='ALL'?uf.toLowerCase()+'.html':''));
  if(EN&&uf&&uf!=='ALL') u.searchParams.set('uf',uf);
  if(quem) u.searchParams.set('quem',quem); if(EN||!uf||uf==='ALL') u.searchParams.set('lista','1');
  Object.entries(extra||{}).forEach(([k,v])=>u.searchParams.set(k,v)); return u.toString();};
const QFRASE={org:'associação, ONG ou cooperativa',com:'grupo comunitário, coletivo ou família',pref:'prefeitura ou consórcio',pub:'órgão público estadual ou federal',prod:'produtor rural',pesq:'universidade ou pesquisador',emp:'empresa'};
const QFRASE_EN={org:'associations, NGOs and co-ops',com:'community groups and families',pref:'city governments',pub:'state and federal agencies',prod:'farmers',pesq:'universities and researchers',emp:'companies'};
const QBOT=[['org','Associação, ONG ou cooperativa','Association, NGO or co-op'],['com','Grupo comunitário, coletivo ou família','Community group or family'],['pref','Prefeitura ou consórcio','City government'],['prod','Produtor rural','Farmer'],['pesq','Universidade ou pesquisador','University or researcher'],['emp','Empresa','Company'],['pub','Órgão público estadual ou federal','State or federal agency'],['','Ainda não sei: mostrar tudo','Not sure: show everything']];
const ufNome=uf=>uf&&uf!=='ALL'&&UFI[uf]?UFI[uf].nome:(EN?'Brazil':'Brasil');
const UF_NO=new Set('AC AP AM CE DF ES MA PA PR PI RJ RN RS TO'.split(' ')), UF_NA=new Set(['BA','PB']);
const deUF=uf=>(UF_NO.has(uf)?'do ':UF_NA.has(uf)?'da ':'de ')+ufNome(uf);
/* a lista do resultado: tudo o que serve ao estado e a quem vai pedir, de todos os tipos (a não ser que a pessoa tenha escolhido tipos em "Mais opções") */
function listaDe(){ const L=EDL.filter(okLista).sort((a,b)=>ORD[a.status]-ORD[b.status]||(a.prazo||'9').localeCompare(b.prazo||'9'));
  const ab=L.filter(isOpen); return {ab, din:ab.filter(e=>MODO(e)==='dinheiro'), cred:ab.filter(e=>MODO(e)==='credito'), cert:ab.filter(e=>MODO(e)==='certificado'), acomp:L.filter(e=>!isOpen(e))}; }
function contaQuem(uf,quem,tt){ const s={uf:st.uf,quem:st.quem,tt:st.tt}; st.uf=uf; st.quem=quem; st.tt=tt||new Set(TIP.map(x=>x[0])); const n=EDL.filter(e=>okLista(e)&&isOpen(e)&&MODO(e)==='dinheiro').length; st.uf=s.uf; st.quem=s.quem; st.tt=s.tt; return n; }
const prazoCurto=e=>e.status==='continuo'?(EN?'rolling':'fluxo contínuo'):e.prazo?(EN?'until '+(+e.prazo.slice(8,10))+' '+['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'][+e.prazo.slice(5,7)-1]:'até '+dbr(e.prazo).slice(0,5)):(EN?'see the call':'ver edital');
function textoWhats(uf,quem){ const X=listaDe(), base=X.din.length?X.din:X.ab, nome=ufNome(uf);
  const tit=EN?`${nome}: ${base.length} open funding ${base.length===1?'call':'calls'}${quem?' for '+QFRASE_EN[quem]:''}`
    :X.din.length?`${nome}: ${X.din.length} ${X.din.length===1?'fonte de dinheiro aberta':'fontes de dinheiro abertas'}${quem?' para '+QFRASE[quem]:''}`
    :`${nome}: ${X.ab.length} ${X.ab.length===1?'edital aberto':'editais abertos'}${quem?' para '+QFRASE[quem]:''}`;
  const lin=base.slice(0,8).map(e=>`• ${e.curto}: ${prazoCurto(e)}`);
  if(base.length>8) lin.push(EN?`…and ${base.length-8} more`:`…e mais ${base.length-8}`);
  const fim=EN?'Each call has its own rules: read the official notice. Full list with amounts and official links:':'Cada um tem regra própria: leia o edital. Lista completa, com valores e links oficiais:';
  return `*${tit}*\n${lin.join('\n')}\n\n${fim}\n${ufURL(uf,quem,{utm_source:'whatsapp'})}`; }

/* ---------- resultado: a lista na hora, depois de escolher estado e quem vai pedir ---------- */
const RES=document.getElementById('res');
let ttCustom=false; // a pessoa mexeu nos tipos em "Mais opções"
function abrirLista(uf,quem,opt){ opt=opt||{};
  st.uf=uf&&UFI[uf]?uf:'ALL'; setQuem(quem||''); if(!ttCustom) st.tt=new Set(TIP.map(x=>x[0]));
  st.types=st.uf==='ALL'?new Set(['I','T']):new Set(['A','Q','T','I']); st.ed=''; st.q=''; document.getElementById('q').value='';
  st.chosen=true; save(); syncUI(); segNow(); syncStatic(); if(st.uf!=='ALL') ensureUF(st.uf);
  document.getElementById('welcome').hidden=true; render(true);
  pintaLista(); RES.hidden=false; RES.querySelector('.sheet').scrollTop=0;
  if(!opt.semURL){ try{ const u=new URL(ufURL(st.uf,st.quem)); if(EMBED) u.searchParams.set('embed','1');
    if(location.hostname==='geohorus.com') history.replaceState(null,'',u.pathname+u.search); }catch(e){} }
  medir('lista'); }
function cartao(e){ const f=falta(e);
  return `<article class="rc"><div class="rt">${modoTag(e)}${tipTxt(e)}</div><h3>${esc(e.curto)}</h3><div class="rf">${esc(e.financiador)}</div>
  <dl><dt>${EN?'Amount':'Valor'}</dt><dd>${esc(e.valor)}</dd><dt>${EN?'Deadline':'Prazo'}</dt><dd>${e.status==='continuo'?(EN?'Rolling (no fixed deadline)':'Fluxo contínuo (sem prazo fixo)'):esc(e.prazo_txt)}${f?` <span class="dl${dias(e)<=7?' hot':''}">${f}</span>`:''}</dd><dt>${EN?'Who':'Quem pode'}</dt><dd>${esc(e.quem)}</dd></dl>
  <div class="acts"><a class="btn solid" href="${esc(e.link)}" target="_blank" rel="noopener" data-med="oficial">${EN?'Official notice':'Edital oficial'}</a>${e.status==='aberto'&&e.prazo?`<a class="btn" href="${esc(gcal(e))}" target="_blank" rel="noopener">${EN?'Add to calendar':'Pôr na agenda'}</a>`:''}${EN?'':ajuda(e)}</div></article>`; }
function pintaLista(){ const X=listaDe(), nome=ufNome(st.uf), q=st.quem, box=document.getElementById('res-body');
  const quemTxt=q?(EN?QFRASE_EN[q]:QFRASE[q]):'';
  document.getElementById('res-eyebrow').textContent=nome+(q?' · '+(EN?QBOT.find(x=>x[0]===q)[2]:PUBN[q]):'');
  document.getElementById('res-t').textContent=EN
    ?(X.din.length?`${X.din.length} open funding ${X.din.length===1?'source':'sources'}${q?' for '+quemTxt:''}`:'No open grants right now')
    :(X.din.length?`${X.din.length} ${X.din.length===1?'fonte de dinheiro aberta':'fontes de dinheiro abertas'}${q?' para '+quemTxt:''}`:`Nenhuma fonte de dinheiro aberta agora${q?' para '+quemTxt:''}`);
  const extra=[]; if(X.cred.length) extra.push(EN?`${X.cred.length} ${X.cred.length===1?'loan':'loans'}`:`${X.cred.length} ${X.cred.length===1?'empréstimo':'empréstimos'}`);
  if(X.cert.length) extra.push(EN?`${X.cert.length} ${X.cert.length===1?'certificate':'certificates'} (no money)`:`${X.cert.length} ${X.cert.length===1?'certificado':'certificados'} sem dinheiro`);
  document.getElementById('res-sub').textContent=(extra.length?(EN?'Plus ':'Mais ')+extra.join(EN?' and ':' e ')+'. ':'')+(EN?'Checked on ':'Conferidos em ')+dbr(atual)+(EN?'. Grants, prizes and subsidies are money you do not pay back.':'. Dinheiro aqui é doação, prêmio ou subvenção: não se devolve.');
  const sec=(t,ds,L)=>L.length?`<section class="rs"><h4>${t} <small>${L.length}</small></h4>${ds?`<p class="rsd">${ds}</p>`:''}${L.map(cartao).join('')}</section>`:'';
  let h=sec(EN?'Money for your project':'Dinheiro para o projeto','',X.din)
   +sec(EN?'Loans':'Empréstimo',EN?'Credit lines: you pay it back, with interest.':'Linhas de crédito: precisa pagar de volta, com juros.',X.cred)
   +sec(EN?'Certificates (no money)':'Certificado (não é dinheiro)',EN?'Official recognition that opens the door to other calls.':'Reconhecimento oficial que abre a porta para outros editais.',X.cert);
  if(!X.ab.length) h+=`<p class="rsd">${EN?'Nothing open for this choice today. Try “Not sure: show everything” or another state.':'Nada aberto para essa escolha hoje. Tente “Ainda não sei: mostrar tudo” ou outro estado. Ou receba os novos por e-mail.'}</p>`;
  if(X.acomp.length) h+=`<details class="rs ra"><summary>${EN?'To watch':'Para acompanhar'}: ${X.acomp.length} ${EN?(X.acomp.length===1?'program with no open call now':'programs with no open call now'):(X.acomp.length===1?'programa sem chamada aberta agora':'programas sem chamada aberta agora')}</summary><ul>${X.acomp.map(e=>`<li><a href="${esc(e.link)}" target="_blank" rel="noopener">${esc(e.curto)}</a>: ${esc(e.prazo_txt)}</li>`).join('')}</ul></details>`;
  h+=`<p class="rnote">${EN?'Each call has its own rules on who can apply and where. Always read the official notice before writing a proposal. Call details are in Portuguese, as published.':'Cada edital tem regras próprias de quem pode pedir e de onde vale. Leia sempre o edital oficial antes de montar a proposta.'}</p>`;
  box.innerHTML=h;
  const n=R.filter(r=>(st.uf==='ALL'||r.uf===st.uf)&&st.types.has(r.t)).length;
  const bm=document.getElementById('res-mapa'); bm.textContent=EN?(st.uf==='ALL'?'See the map':`See the ${fmt(n)} communities of ${nome} on the map`):(st.uf==='ALL'?'Ver o mapa':`Ver no mapa as ${fmt(n)} comunidades ${deUF(st.uf)}`);
  const wa=document.getElementById('res-wa'); wa.href='https://wa.me/?text='+encodeURIComponent(textoWhats(st.uf,q));
  const ba=document.getElementById('res-alerta'); if(ba) ba.hidden=!window.GH_ALERTA;
  const bd=document.getElementById('res-din'); if(bd) bd.hidden=st.uf==='ALL'; }
if(RES){
  RES.querySelector('.x').onclick=()=>{RES.hidden=true;};
  RES.addEventListener('click',e=>{if(e.target===RES) RES.hidden=true; const a=e.target.closest&&e.target.closest('a[data-med]'); if(a) medir(a.dataset.med);});
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!RES.hidden) RES.hidden=true;});
  document.getElementById('res-wa').addEventListener('click',()=>medir('whats'));
  document.getElementById('res-link').onclick=async()=>{ const url=ufURL(st.uf,st.quem,{utm_source:'link'}); medir('link');
    try{ if(navigator.share&&matchMedia('(pointer:coarse)').matches){await navigator.share({title:document.getElementById('res-t').textContent+' · '+ufNome(st.uf),url});return;} }catch(e){if(e&&e.name==='AbortError')return;}
    try{await navigator.clipboard.writeText(url); const b=document.getElementById('res-link'); const t0=b.textContent; b.textContent=EN?'Link copied':'Link copiado'; setTimeout(()=>b.textContent=t0,2500);}catch(e){window.prompt(EN?'Copy the link:':'Copie o link:',url);} };
  document.getElementById('res-mapa').onclick=()=>{RES.hidden=true; medir('mapa'); setTab('c'); if(matchMedia('(max-width:760px)').matches) document.getElementById('map').scrollIntoView({behavior:'smooth'});};
  document.getElementById('res-trocar').onclick=()=>{RES.hidden=true; document.getElementById('btn-ver').click();};
  const ba=document.getElementById('res-alerta'); if(ba) ba.onclick=()=>{RES.hidden=true; if(window.GH_ALERTA) window.GH_ALERTA();};
  const bd=document.getElementById('res-din'); if(bd) bd.onclick=()=>{RES.hidden=true; setTab('e'); const d=document.querySelector('#dinest details'); if(d) d.open=true;};
  document.getElementById('res-embed').onclick=()=>{ const u=ufURL(st.uf,st.quem,{embed:'1',utm_source:'moldura'});
    const code=`<iframe src="${u}" title="${esc(EN?'Open funding calls':'Editais abertos')} · ${esc(ufNome(st.uf))} · GEO HORUS" width="100%" height="680" style="border:0;border-radius:12px;max-width:100%" loading="lazy"></iframe>`;
    const t=document.getElementById('emb-code'); t.value=code; document.getElementById('embmodal').hidden=false; t.focus(); t.select(); medir('moldura'); };
  const EM=document.getElementById('embmodal');
  if(EM){ EM.querySelector('.x').onclick=()=>EM.hidden=true; EM.addEventListener('click',e=>{if(e.target===EM) EM.hidden=true;});
    document.getElementById('emb-copy').onclick=async()=>{const t=document.getElementById('emb-code'); try{await navigator.clipboard.writeText(t.value);}catch(e){t.select();document.execCommand&&document.execCommand('copy');} document.getElementById('emb-copy').textContent=EN?'Copied':'Copiado';}; }
}

const labels=L.layerGroup().addTo(map);
UFL.forEach(u=>L.tooltip({permanent:true,direction:'center',className:'uf',interactive:false}).setLatLng([UFI[u].label[1],UFI[u].label[0]]).setContent(u).addTo(labels));

function rebuildAll(){drawBase();Object.values(G).forEach(g=>g.clearLayers());Object.keys(UFD).forEach(addUF);syncStatic();render(false);}
/* Brasil inteiro: caixa do país (não a nuvem de pontos), com zoom fracionado para o país encher a tela */
function fitBR(){map.invalidateSize();map.fitBounds(B.inicio?[[B.inicio[1],B.inicio[0]],[B.inicio[3],B.inicio[2]]]:[[-33.8,-74],[5.3,-34.8]],{padding:[10,10]});}
fitBR(); addEventListener('load',()=>{if(!st.q&&st.uf==='ALL')fitBR();},{once:true});
lastZ=map.getZoom();
syncUI(); drawRamp(); drawBase(); syncStatic(); render(false); autoLoad();
initWelcome(); initEdModal(); segNow(); fromURL();

/* link direto: ?edital=rec · ?uf=AL · ?tipos=I,Q · ?q=wassu · ?editais=1 (abre a lista). Com qualquer um deles o pop-up não aparece. */
function fromURL(){
  let P; try{P=new URLSearchParams(location.search);}catch(e){return;}
  const ed=P.get('edital'), uf=(P.get('uf')||'').toUpperCase(), tp=(P.get('tipos')||'').toUpperCase().split(',').filter(k=>['A','Q','T','I'].includes(k)), q=P.get('q'), lst=P.get('editais'), qm=P.get('quem'), tip=(P.get('tipo')||'').toLowerCase().split(',').filter(k=>TIPN[k]);
  if(tip.length){st.tt=new Set(tip);save();}
  /* página do estado (al.html) com ?quem= e ?lista=1 abrem direto na lista; ?mapa=1 abre o mapa do estado */
  const lista=P.get('lista'), mapa=P.get('mapa');
  if((PAGE_UF||lista)&&!(ed||q||lst||tp.length)){
    const u=PAGE_UF&&UFI[PAGE_UF]?PAGE_UF:(UFI[uf]?uf:'ALL');
    if(mapa){ abrirLista(u,PUBN[qm]?qm:'',{semURL:true}); document.getElementById('res').hidden=true; return; }
    if(P.has('quem')||lista){ abrirLista(u,PUBN[qm]?qm:'',{semURL:true}); return; }
    return; } // só o estado: o pop-up já abre com ele escolhido e pergunta quem vai pedir
  if(qm&&PUBN[qm]) setQuem(qm); else if(tip.length) setQuem('');
  if(!(ed||uf||tp.length||q||lst)) return;
  if(ed&&EDB[ed]){st.ed=ed;st.types=new Set(['A','Q','T','I']);tiposDe(EDB[ed]).forEach(k=>st.tt.add(k));setQuem(st.quem);}
  if(ed==='abertos'){st.ed='*';st.types=new Set(['I','T']);}
  if(tp.length) st.types=new Set(tp); else if(q) st.types=new Set(['A','Q','T','I']);
  if(uf&&UFI[uf]) st.uf=uf; else if(ed||q) st.uf='ALL';
  if(q){st.q=q.slice(0,80);document.getElementById('q').value=st.q;}
  st.chosen=true; document.getElementById('welcome').hidden=true;
  syncUI(); segNow(); syncStatic(); if(st.uf!=='ALL') ensureUF(st.uf);
  render(st.q?'q':true);
  if(lst) openEd();
  /* link antigo: o edital já encerrou, não é ligado a um lugar ou saiu da lista. Antes o mapa abria sem dizer nada. */
  if(ed&&ed!=='abertos'&&!EDB[ed]){const x=E.editais.find(e=>e.id===ed);
    openEd(!x?'Esse edital não está mais na lista. Veja abaixo os que estão cadastrados agora.'
      :NOMAP(x)&&!(x.prazo&&x.prazo<hoje)?`<b>${esc(x.nome)}</b> não está ligado a um lugar do mapa. <a href="../radar/#edital-${encodeURIComponent(x.id)}" target="_top">Ver esse edital no Radar</a>.`
      :`<b>${esc(x.nome)}</b> já encerrou${x.prazo?' (prazo: '+dbr(x.prazo)+')':''}. Veja abaixo os que estão abertos agora.`);}
}
/* compartilhar o recorte que está na tela (mesmos parâmetros do link direto) */
function shareURL(base){const u=new URL(base||'https://geohorus.com/mapa-editais/'+(EN?'en.html':''));
  if(st.ed) u.searchParams.set('edital',st.ed==='*'?'abertos':st.ed);
  if(st.uf!=='ALL') u.searchParams.set('uf',st.uf);
  if(st.types.size&&st.types.size<4) u.searchParams.set('tipos',[...st.types].join(','));
  if(st.q&&st.q.trim()) u.searchParams.set('q',st.q.trim());
  if(st.quem) u.searchParams.set('quem',st.quem);
  if(!(st.tt.size===1&&st.tt.has('restauracao'))) u.searchParams.set('tipo',[...st.tt].join(','));
  return u.toString();}
document.getElementById('btn-full').onclick=e=>{e.preventDefault(); const u=shareURL(new URL(location.pathname,location.href).toString()); try{window.top.location.href=u;}catch(x){window.open(u,'_blank');}};
document.getElementById('btn-share').onclick=async()=>{const url=shareURL(); medir('link');
  const txt='Mapa de comunidades e editais de restauração (GEO HORUS)';
  try{ if(navigator.share&&matchMedia('(pointer:coarse)').matches){await navigator.share({title:txt,url});return;} }catch(e){if(e&&e.name==='AbortError')return;}
  try{await navigator.clipboard.writeText(url);say('Link copiado: '+url.replace('https://',''));}
  catch(e){window.prompt('Copie o link:',url);}
  setTimeout(()=>say(''),4000);};
try{matchMedia('(prefers-color-scheme: dark)').addEventListener('change',rebuildAll);}catch(e){}
new MutationObserver(rebuildAll).observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']});

/* ---------- resumo do que está na tela ---------- */
function segNow(){
  const SH={I:'terras indígenas',Q:'quilombos',A:'assentamentos',T:'territórios tradicionais'};
  const ts=['I','Q','A','T'].filter(k=>st.types.has(k)).map(k=>SH[k]);
  const ed=st.ed==='*'?' · só com edital aberto':st.ed&&EDB[st.ed]?' · edital '+EDB[st.ed].curto:'';
  const tp=st.tt.size===TIP.length?' · editais de todos os tipos':(st.tt.size===1&&st.tt.has('restauracao'))?'':' · editais: '+TIP.filter(([k])=>st.tt.has(k)).map(([,t])=>t.toLowerCase()).join(', ');
  document.getElementById('segnow').textContent='Mostrando: '+(ts.length===4?'tudo':ts.join(', ')||'nada')+' · '+(st.uf==='ALL'?'Brasil':UFI[st.uf].nome)+ed+tp;
}

/* ---------- pop-up inicial: o que você quer ver ---------- */
function initWelcome(){
  const W=document.getElementById('welcome'), go=document.getElementById('w-go'), wuf=document.getElementById('w-uf');
  const OPT=[{k:'I',nm:'Terras indígenas',ds:'aldeias e povos, com limites da FUNAI'},{k:'Q',nm:'Quilombos',ds:'comunidades certificadas pela Palmares'},
    {k:'A',nm:'Assentamentos',ds:'reforma agrária (Incra) · são muitos pontos'},{k:'T',nm:'Reservas e territórios tradicionais',ds:'RESEX, RDS e territórios quilombolas'}];
  const sel=new Set(st.types); const box=document.getElementById('w-types'); box.innerHTML='';
  OPT.forEach(o=>{const n=R.filter(r=>r.t===o.k).length; const b=document.createElement('button');b.type='button';b.className='opt';b.dataset.k=o.k;
    b.innerHTML=`<span class="sw" style="background:var(--c-${o.k==='A'?'a':o.k==='Q'?'q':o.k==='T'?'t':'i'})"></span><span class="on">${o.nm} <span class="n" style="font-family:var(--f-mono);font-weight:400;color:var(--muted);font-size:12px">${fmt(n)}</span></span><span class="ds">${o.ds}</span>`;
    b.onclick=()=>{sel.has(o.k)?sel.delete(o.k):sel.add(o.k);paint();}; box.appendChild(b);});
  const all=document.createElement('button');all.type='button';all.className='opt wide';all.dataset.k='ALL';
  all.innerHTML=`<span class="sw" style="background:var(--muted)"></span><span class="on">Tudo</span><span class="ds">os quatro grupos juntos, ${fmt(R.length)} pontos (mais pesado)</span>`;
  all.onclick=()=>{if(sel.size===4){sel.clear();sel.add('I');}else ['A','Q','T','I'].forEach(k=>sel.add(k));paint();}; box.appendChild(all);
  function paint(){box.querySelectorAll('.opt').forEach(b=>b.setAttribute('aria-pressed',b.dataset.k==='ALL'?sel.size===4:sel.has(b.dataset.k)));
    go.disabled=!sel.size; go.textContent=sel.size?'Mostrar no mapa':'Escolha pelo menos um grupo';}
  wuf.innerHTML=''; [['ALL',EN?'Brazil (all states)':'Brasil (todos os estados)'],...UFL.map(u=>[u,UFI[u].nome+' ('+u+')'])].forEach(([k,l])=>{const o=document.createElement('option');o.value=k;o.textContent=l;wuf.appendChild(o);});
  const wopen=document.getElementById('w-open'), wamb=document.getElementById('w-amb'), wtip=document.getElementById('w-tip');
  const TIPD={restauracao:'restauração, clima, PSA, água',cultura:'pontos de cultura, patrimônio, festas',social:'direitos, território, mulheres, juventude',renda:'cooperativas, produção, trabalho',cidade:'para prefeituras: iluminação, defesa civil, saneamento'};
  const nTip=k=>ED.filter(e=>tiposDe(e).includes(k)).length;
  wtip.innerHTML=TIP.map(([k,t])=>`<label class="chk"><input type="checkbox" data-k="${k}"><span>${t}<small>${nTip(k)} ${nTip(k)===1?'edital':'editais'} · ${TIPD[k]}</small></span></label>`).join('');
  const wtins=[...wtip.querySelectorAll('input')];
  wtins.forEach(i=>i.onchange=()=>{ if(!wtins.some(x=>x.checked)) i.checked=true; ttCustom=true; pintaQ(); });
  /* informações ambientais: cada uma liga sozinha; todas começam desligadas (Paulo, 15/12) */
  const AMB=[['rios','Rios'],['nasc','Nascentes','aparecem ao aproximar'],['veg','Vegetação e uso da terra'],['pasto','Pasto degradado','MapBiomas/LAPIG 2023'],['emb','Áreas embargadas','Ibama e ICMBio'],['uc','Unidades de conservação'],['apcb','Áreas prioritárias','MMA 2018'],['semi','Limite do semiárido'],['estr','Estradas']];
  wamb.innerHTML=AMB.map(([k,t,d])=>`<label class="chk"><input type="checkbox" data-k="${k}"><span>${t}${d?`<small>${d}</small>`:''}</span></label>`).join('');
  const wins=[...wamb.querySelectorAll('input')];
  const wquem=document.getElementById('w-quem');
  if(wquem) wquem.onchange=()=>{ if(wquem.value==='pref'){const c=wtins.find(i=>i.dataset.k==='cidade'); if(c) c.checked=true;} };
  if(wquem) wquem.innerHTML='<option value="">Qualquer um</option>'+PUB.map(([k,t])=>`<option value="${k}">${esc(t)}</option>`).join('');
  /* as duas perguntas: estado e quem vai pedir. Tocar em quem vai pedir já abre a lista
     (estudo de 26/12: o formulário de umas 20 escolhas abria só com terras indígenas e reservas e escondia 94% dos lugares) */
  const wqb=document.getElementById('w-qb');
  const ttAgora=()=>ttCustom?new Set(wtins.filter(i=>i.checked).map(i=>i.dataset.k)):null;
  function pintaQ(){ if(!wqb) return; const u=wuf.value||'ALL', tt=ttAgora();
    wqb.innerHTML=QBOT.map(([k,pt,en])=>{const n=contaQuem(u,k,tt); return `<button type="button" class="qopt" data-k="${k}"><span class="qn1">${esc(EN?en:pt)}</span><span class="qn2">${n?(EN?`${n} open now`:`${n} ${n===1?'aberto':'abertos'} agora`):(EN?'none open now':'nenhum aberto agora')}</span></button>`;}).join('');
    wqb.querySelectorAll('.qopt').forEach(b=>b.onclick=()=>{ const tt2=ttAgora(); if(tt2&&tt2.size) st.tt=tt2; abrirLista(wuf.value,b.dataset.k); }); }
  wuf.addEventListener('change',pintaQ);
  const wso=document.getElementById('w-so'); if(wso) wso.onclick=()=>apply('');
  function load(){ sel.clear(); st.types.forEach(k=>sel.add(k)); wuf.value=st.uf; wopen.checked=st.ed==='*'; wins.forEach(i=>i.checked=!!st.lyr[i.dataset.k]); wtins.forEach(i=>i.checked=st.tt.has(i.dataset.k)); if(wquem) wquem.value=st.quem; paint(); pintaQ(); }
  function apply(q){
    st.types=new Set(sel); st.uf=wuf.value; st.ed=wopen.checked?'*':(st.ed==='*'?'':st.ed);
    wins.forEach(i=>st.lyr[i.dataset.k]=i.checked);
    st.tt=new Set(wtins.filter(i=>i.checked).map(i=>i.dataset.k)); if(!st.tt.size) st.tt.add('restauracao'); setQuem(wquem?wquem.value:st.quem);
    st.q=q||''; document.getElementById('q').value=st.q; st.chosen=true;
    save(); syncUI(); segNow(); fundo(); syncStatic(); if(st.uf!=='ALL') ensureUF(st.uf);
    close(); render(st.q?'q':true); }
  function open(){ load(); W.hidden=false; setTimeout(()=>{(wqb?wuf:go).focus({preventScroll:true});const sh=W.querySelector('.sheet');if(sh)sh.scrollTop=0;},30); }
  function close(){ W.hidden=true; }
  go.onclick=()=>apply('');
  document.getElementById('w-form').onsubmit=e=>{e.preventDefault(); const q=document.getElementById('w-q').value.trim(); if(!q) return;
    sel.clear(); ['A','Q','T','I'].forEach(k=>sel.add(k)); wuf.value='ALL'; wopen.checked=false; apply(q);
    setTab('c'); if(matchMedia('(max-width:760px)').matches) document.getElementById('list').scrollIntoView({behavior:'smooth'}); };
  document.getElementById('w-eds').onclick=()=>{ if(!st.chosen) apply(''); else close(); openEd(); };
  W.addEventListener('click',e=>{if(e.target===W&&sel.size) apply('');});
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!W.hidden&&sel.size) apply('');});
  ['btn-ver','btn-ver2'].forEach(id=>document.getElementById(id).onclick=open);
  load(); (wqb?wuf:go).focus({preventScroll:true}); {const sh=W.querySelector('.sheet');if(sh)sh.scrollTop=0;}
}

/* ---------- ficha da comunidade (impressão / salvar em PDF pelo navegador) ---------- */
function ficha(r){ if(!r) return;
  let F=document.getElementById('ficha'); if(!F){F=document.createElement('div');F.id='ficha';document.body.appendChild(F);}
  const hojeBR=new Date().toLocaleDateString('pt-BR');
  const size=r.t==='I'?(r.area?fmt(r.area)+' ha':''):(r.fam!=null?fmt(r.fam)+' famílias':'');
  const ab=openOk(r).map(id=>EDB[id]), ac=r.ed.map(id=>EDB[id]).filter(e=>!isOpen(e)&&okCom(e));
  const mapa=new URL('https://geohorus.com/mapa-editais/'); mapa.searchParams.set('q',r.n);
  const linha=(k,v)=>v?`<tr><th>${k}</th><td>${esc(v)}</td></tr>`:'';
  F.innerHTML=`<header><div class="fm">GEO HORUS</div><div class="fd">Ficha da comunidade · gerada em ${hojeBR}</div></header>
  <h1>${esc(r.n)}</h1><p class="fs">${TNAME[r.t]} · ${esc(r.m)}/${r.uf}</p>
  <table>${linha('Povo',r.e)}${linha('Situação oficial',r.s)}${linha(r.t==='I'?'Área':'Famílias',size)}${linha('Bioma',(r.b||'—')+(r.sa?' · semiárido':''))}
  ${linha('Coordenadas',r.lat!=null?fmt(r.lat,5)+', '+fmt(r.lon,5)+(r.ap?' (sede do município; a comunidade fica em outro local)':''):'')}</table>
  <h2>Editais abertos que podem servir${st.quem?' · para '+esc(PUBN[st.quem].toLowerCase()):''}</h2>
  ${ab.length?ab.map(e=>`<div class="fe"><h3>${esc(e.nome)}</h3><dl><dt>Prazo</dt><dd>${esc(e.prazo_txt)}${falta(e)?' ('+falta(e)+')':''}</dd><dt>Valor</dt><dd>${esc(e.valor)}</dd><dt>Quem pode</dt><dd>${esc(e.quem)}</dd><dt>Por que aparece</dt><dd>${esc(porque(e,r))}</dd><dt>Edital oficial</dt><dd class="u">${esc(e.link)}</dd></dl></div>`).join(''):'<p>Nenhum edital aberto agora para este lugar.</p>'}
  ${ac.length?`<h2>Para acompanhar</h2><ul>${ac.map(e=>`<li><b>${esc(e.curto)}</b>: ${esc(e.prazo_txt)}</li>`).join('')}</ul>`:''}
  <p class="fn">Cada edital tem regras próprias de quem pode propor e de área: leia sempre o edital oficial antes de montar uma proposta.${r.t==='I'?' Projeto em terra indígena começa pela consulta à organização do povo e passa pela FUNAI.':''}</p>
  <footer><p>Dados das comunidades: ${esc(String(B.fontes||'').replace(/[.\s]+$/,''))}. Editais conferidos pela GEO HORUS em ${dbr(atual)}.</p>
  <p>Ver no mapa: <span class="u">${esc(mapa.toString())}</span></p>
  <p class="fc"><b>GEO HORUS</b> · mapas, diagnóstico e apoio a propostas de edital · WhatsApp (82) 98853-7763 · geohorus.com</p></footer>`;
  const fim=()=>{document.body.classList.remove('ficha-on');removeEventListener('afterprint',fim);};
  document.body.classList.add('ficha-on'); addEventListener('afterprint',fim);
  const t0=document.title; document.title='Ficha - '+r.n+' - GEO HORUS';
  setTimeout(()=>{window.print(); document.title=t0;},50);
}
document.addEventListener('click',ev=>{const b=ev.target.closest&&ev.target.closest('.ficha[data-i]'); if(b) ficha(R[+b.dataset.i]);});
if(new URLSearchParams(location.search).has('debug')) window.__mapa={map,R,NOMES,TERR,showTerr,get F(){return F_now;},get M(){return markers;}}; // só para teste automático

/* ---------- lista de editais cadastrados ---------- */
var openEd; // sem valor aqui: esta linha roda depois de initEdModal() e antes apagava a função (o link "ver editais cadastrados" da tela inicial não abria nada)
function initEdModal(){
  const M=document.getElementById('edmodal'), lst=document.getElementById('edm-list');
  const old=E.editais.filter(e=>!NOMAP(e)&&!ED.includes(e));
  const c=s=>ED.filter(e=>e.status===s).length;
  const lg=document.querySelector('#btn-eds .lg'); if(lg) lg.textContent=' abertos'; // o número do botão é o de abertos com os filtros de agora (filtraEds)
  document.getElementById('edm-sum').innerHTML=`<span><b>${ED.length}</b> cadastrados</span><span><b>${c('aberto')}</b> abertos com prazo</span><span><b>${c('continuo')}</b> em fluxo contínuo</span><span><b>${c('acompanhar')}</b> para acompanhar</span><span>Conferidos em <b>${dbr(atual)}</b></span>`;
  const row=(e,isOld)=>{const n=R.filter(r=>r.ed.includes(e.id)).length; const d=document.createElement('article');d.className='er'+(isOld?' old':'');d._e=e;
    d.innerHTML=`<h3>${esc(e.nome)}</h3><span class="st ${e.status}">${isOld?'Encerrado':STL[e.status]}</span>${modoTag(e)}${tipTxt(e)}
    <div class="meta"><b>Prazo:</b> ${esc(e.prazo_txt)}${isOld?'':' '+diasTag(e)}<br><b>Valor:</b> ${esc(e.valor)}<br><b>Quem pode:</b> ${esc(e.quem)}${pubTxt(e)||'<br>'}<b>Onde:</b> ${esc(e.onde_txt)}</div>
    <div class="acts">${!isOld&&isOpen(e)&&n?`<button class="btn" type="button">Ver ${fmt(n)} lugares no mapa</button>`:''}<a class="btn" href="${esc(e.link)}" target="_blank" rel="noopener">Fonte oficial</a>${isOld?'':agenda(e)+ajuda(e)}</div>`;
    const bi=d.querySelector('button.ics'); if(bi) bi.onclick=()=>ics(e);
    const bt=d.querySelector('button:not(.ics)'); if(bt) bt.onclick=()=>{st.ed=e.id;tiposDe(e).forEach(k=>st.tt.add(k));st.uf='ALL';st.types=new Set(['A','Q','T','I']);st.chosen=true;save();setQuem(st.quem);syncUI();segNow();setTab('c');M.hidden=true;render(true);};
    return d;};
  lst.before(quemBar('q2'));
  lst.innerHTML=''; [...ED].sort((a,b)=>ORD[a.status]-ORD[b.status]||(a.prazo||'9').localeCompare(b.prazo||'9')).forEach(e=>lst.appendChild(row(e,false)));
  if(old.length){const dt=document.createElement('details');dt.className='old';dt.innerHTML=`<summary>Encerrados recentemente (${old.length})</summary>`;old.forEach(e=>dt.appendChild(row(e,true)));lst.appendChild(dt);}
  const av=document.createElement('p'); av.className='edm-aviso'; av.hidden=true; av.setAttribute('role','status'); document.getElementById('edm-sum').before(av);
  openEd=(aviso)=>{av.hidden=typeof aviso!=='string'; if(!av.hidden) av.innerHTML=aviso; filtraEds(); M.hidden=false; M.querySelector('.sheet').scrollTop=0; setTimeout(()=>document.getElementById('edm-x').focus(),30);};
  document.getElementById('btn-eds').onclick=()=>openEd();
  document.getElementById('edm-x').onclick=()=>M.hidden=true;
  M.addEventListener('click',e=>{if(e.target===M) M.hidden=true;});
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!M.hidden) M.hidden=true;});
}
}

/* ---------- Alerta por e-mail (grátis). Desligado enquanto a chave do Turnstile não for colada. ---------- */
(function(){
  const SITEKEY='0x4AAAAAAHBnPjrpMKTsu2y_'; // chave PÚBLICA do Turnstile (widget "Alerta de editais", geohorus.com); não é segredo
  const API='/api/alertas/inscrever';
  const ON=!/^COLAR/.test(SITEKEY);
  const $=id=>document.getElementById(id);
  const M=$('almodal'); if(!M||EN) return; // o alerta manda e-mail só em português: fica fora da versão em inglês
  const btns=[$('btn-alerta'),$('cta-alerta')].filter(Boolean);
  if(!ON||EMBED){btns.forEach(b=>b.hidden=true);return;}
  btns.forEach(b=>{b.hidden=false;b.addEventListener('click',abrir);});
  window.GH_ALERTA=abrir; // o botão da lista do resultado também abre o formulário
  const conta=ev=>{try{window.GH_MEDIR&&window.GH_MEDIR(ev);}catch(e){}};
  let token='', wid=null, carregando=null;
  function turnstile(){
    if(window.turnstile) return Promise.resolve(window.turnstile);
    if(carregando) return carregando;
    carregando=new Promise((ok,erro)=>{const sc=document.createElement('script');
      sc.src='https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';sc.async=true;
      sc.onload=()=>ok(window.turnstile);sc.onerror=()=>{carregando=null;erro(new Error('turnstile'));};document.head.appendChild(sc);});
    return carregando;
  }
  function msg(t,ok){const m=$('al-msg');m.textContent=t;m.className='almsg'+(ok?' ok':t?' err':'');}
  function abrir(){
    const S=window.GH_ST||{};
    if(S.uf&&S.uf!=='ALL'&&$('al-uf').querySelector('option[value="'+S.uf+'"]')) $('al-uf').value=S.uf;
    if(S.tt) M.querySelectorAll('input[name="al-tipo"]').forEach(c=>c.checked=S.tt.has(c.value));
    if(S.quem!==undefined) $('al-quem').value=S.quem||'';
    msg('');M.hidden=false;$('al-email').focus(); conta('alerta_form');
    turnstile().then(t=>{ if(wid===null) wid=t.render('#al-ts',{sitekey:SITEKEY,language:'pt-br',callback:v=>{token=v;},'expired-callback':()=>{token='';}}); })
      .catch(()=>msg('Não consegui carregar a verificação anti-robô. Confira a internet e tente de novo.'));
  }
  function fechar(){M.hidden=true;}
  $('al-x').addEventListener('click',fechar);
  M.addEventListener('click',ev=>{if(ev.target===M)fechar();});
  document.addEventListener('keydown',ev=>{if(ev.key==='Escape'&&!M.hidden)fechar();});
  $('al-form').addEventListener('submit',async ev=>{
    ev.preventDefault();
    const email=$('al-email').value.trim();
    if(!/^[^\s@<>"']+@[^\s@<>"']+\.[a-z]{2,}$/i.test(email)) return msg('Confira o e-mail.');
    const tipos=[...M.querySelectorAll('input[name="al-tipo"]:checked')].map(c=>c.value);
    if(!tipos.length) return msg('Marque pelo menos um tipo de edital.');
    if(!$('al-ok').checked) return msg('Para receber, marque que leu o aviso de privacidade.');
    if(!token) return msg('Espere a verificação anti-robô terminar (alguns segundos) e tente de novo.');
    const uf=$('al-uf').value, go=$('al-go');
    go.disabled=true;msg('Enviando…');
    try{
      const r=await fetch(API,{method:'POST',headers:{'content-type':'application/json'},credentials:'omit',
        body:JSON.stringify({email,ufs:uf?[uf]:[],tipos,quem:$('al-quem').value,aceite:true,turnstile:token})});
      let d={}; try{d=await r.json();}catch(e){}
      if(r.ok&&d.ok){msg(d.msg||'Pronto! Confira seu e-mail para confirmar.',true);$('al-form').reset(); conta('alerta_ok');}
      else msg(d.erro||'Não deu certo agora. Tente de novo mais tarde.');
    }catch(e){msg('Sem conexão. Tente de novo.');}
    finally{go.disabled=false;token='';if(window.turnstile&&wid!==null)try{window.turnstile.reset(wid);}catch(e){}}
  });
  try{if(new URLSearchParams(location.search).get('alerta')==='1') setTimeout(abrir,600);}catch(e){}
})();
