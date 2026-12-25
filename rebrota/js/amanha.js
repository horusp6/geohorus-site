"use strict";
/* ---------- amanhã no viveiro (1.14.0) ----------
   Antes de dormir, até três linhas do que já está certo para o dia seguinte. Regra: só entra o que o jogo já sabe que vai acontecer
   (a conta é a mesma da noite); se não há nada certo, não inventa. Outros arquivos põem linhas em AMANHA_EXTRA: função que devolve
   {p:peso (menor vem antes), t:texto, i:ícone, c:cor, k:tipo} ou lista delas. O teste amanha.js dorme 30 noites e confere cada linha. */
const AMANHA_EXTRA=[];
// quanto a muda cresce nesta noite, igual ao case 'crescendo' de dormir()
function amanhaCresce(l,m=mes()){let r=1/cDias(l.sp);if([5,6,7].includes(m))r*=.7;if(l.adubo>0)r*=(l.aduboF||1.3);return r}
const amanhaJunta=a=>a.length<2?a.join(''):a.slice(0,-1).join(', ')+' e '+a[a.length-1];
function amanhaLinhas(max=3){const A=[],d=G.dia+1,ger=[],form=[],pron=[],nm=l=>SP[l.sp].nome;
 for(const a in G.slots)for(const s of G.slots[a]){const l=s.lote!=null&&lote(s.lote);if(!l||s.agua<15||s.formiga)continue;
  if(l.fase==='germinando'&&d>=l.germEm&&Math.round(l.qtd*l.germF*.8)>0)ger.push(nm(l));
  else if(l.fase==='crescendo'&&l.prog+amanhaCresce(l)>=1)form.push(nm(l));
  else if(l.fase==='rustificando'&&l.rust>=3)pron.push([nm(l),l.qtd])}
 const un=a=>[...new Set(a)],lis=a=>{const u=un(a);return u.length>2?`${u[0]}, ${u[1]} e mais ${u.length-2}`:amanhaJunta(u)};
 const f=festaDia(d);if(f)A.push({p:1,k:'festa',i:'★',c:'#B8741E',t:`${f.n} amanhã, das 16h às 22h na vila.`});
 for(const f of festasComDia(d)){const C=COMUN[f.com];A.push({p:1.5,k:'festa',i:'★',c:'#B8741E',t:`${f.n} amanhã${NOME_CENA[C.cena]?` (${NOME_CENA[C.cena]})`:''}.`})}
 for(const id of [...Object.keys(AMIGO),...Object.keys(AMIGO2)])if(G.amz&&G.amz[id]&&amzAniv(id,d))A.push({p:2,k:'aniv',i:'♥',c:'#C8342A',t:`Amanhã é aniversário de ${amzNome(id)}.`});
 if(pron.length)A.push({p:3,k:'pronta',i:'✿',c:'#2E7A2A',t:pron.length===1?`${pron[0][0]}: ${fmt(pron[0][1])} mudas ficam prontas para sair.`:`Ficam prontas para sair: ${lis(pron.map(x=>x[0]))}.`});
 const P=G.prad;if(P&&P.fase==='acomp'&&(d-P.diaImpl)%7===0){const s=P.sem+1;if(s>=P.fimSem)A.push({p:0,k:'vistoria',i:'⚑',c:'#2F6FA8',t:'Amanhã é a vistoria final do seu projeto.'});else if(CHECK.some(c=>c.sem===s))A.push({p:2.5,k:'vistoria',i:'⚑',c:'#2F6FA8',t:`Amanhã tem vistoria no projeto (semana ${s}).`})}
 for(const [lista,cat,vb] of [[G.obras,typeof OBRAS!=='undefined'&&OBRAS,'fica pronta'],[G.natu,typeof NATU!=='undefined'&&NATU,'fica pronto']])for(const k in lista||{})if(cat&&cat[k]&&lista[k].fim===d)A.push({p:2.2,k:'obra',i:'⌂',c:'#8A5A2A',t:`${cat[k].n}: ${vb} amanhã.`});
 if(ger.length)A.push({p:4,k:'germina',i:'❧',c:'#2E7A2A',t:`${un(ger).length>1?'Vão romper a terra':'Vai romper a terra'}: ${lis(ger)}.`});
 if(d%DPM===0){const m=mes(d),ini=todas().filter(s=>emSafra(s,m)&&!emSafra(s,(m+11)%12)).map(s=>SP[s].nome);A.push({p:4.5,k:'mes',i:'☀',c:'#B8741E',t:`Amanhã começa ${MESL[m]}.${ini.length?` Entram em safra: ${ini.length>3?`${ini.slice(0,3).join(', ')} e mais ${ini.length-3}`:amanhaJunta(ini)}.`:''}`})}
 if(form.length)A.push({p:5,k:'formada',i:'✿',c:'#5A8A2A',t:`${un(form).length>1?'Ficam no ponto de ir':'Fica no ponto de ir'} para o sol: ${lis(form)}.`});
 for(const f of AMANHA_EXTRA){const r=f(d);if(r)A.push(...[].concat(r))}
 return A.sort((a,b)=>a.p-b.p).slice(0,max)}
sheetDormir=function(){
 const secos=G.lotes.filter(l=>{const s=slotDe(l);return s&&s.s.agua<15}).length,form=Object.values(G.slots).flat().filter(s=>s.formiga).length,L=amanhaLinhas();
 const cuida=[secos?`${secos} ${secos>1?'lotes estão com a terra seca. Regar agora ainda ajuda.':'lote está com a terra seca. Regar agora ainda ajuda.'}`:'',form?`${form} ${form>1?'lotes têm':'lote tem'} formigas. Dá para tirar antes de dormir.`:''].filter(Boolean);
 sheet('Dormir',`<canvas id="amCeu" width="160" height="40"></canvas>${cuida.length?`<div class="amcuida">${cuida.map(x=>`<div>${x}</div>`).join('')}</div>`:''}
 ${L.length?`<div class="amcx"><b class="amt">Amanhã</b>${L.map((x,i)=>`<div class="aml" style="animation-delay:${.15+i*.14}s"><span style="color:${x.c}">${x.i}</span><span>${esc(x.t)}</span></div>`).join('')}</div>`:'<p>As plantas crescem durante a noite.</p>'}
 <p class="sm dim">Ao dormir o jogo fica salvo; dá para parar por aqui e voltar quando quiser. Custos do dia: ${brl(custoFixo())}.</p>`,[{t:'Dormir',cls:'y',f:()=>{fecharSheet();dormir()}}]);
 const c=document.getElementById('amCeu');if(c)manhaCeu(c.getContext('2d'),.12,'sol')};
{const st=document.createElement('style');st.textContent=`#amCeu{width:100%;height:auto;max-height:110px;object-fit:cover;image-rendering:pixelated;display:block;border:2px solid var(--edge);margin:0 0 8px;background:#141A3E}
.amcx{background:rgba(255,250,235,.7);border:2px solid #C8A068;border-radius:4px;padding:8px 10px;margin:6px 0;display:flex;flex-direction:column;gap:5px}.amt{font-family:var(--px);font-weight:400;font-size:14px;color:var(--dim)}
.aml{display:grid;grid-template-columns:20px minmax(0,1fr);gap:6px;font-size:16px;line-height:1.3;animation:mEntra .22s ease-out backwards}.aml span:first-child{text-align:center;font-weight:700}
.amcuida{color:#B0301E;font-size:15px;line-height:1.35;margin:4px 0}@media (max-height:540px){#amCeu{display:none}}@media (prefers-reduced-motion:reduce){.aml{animation:none}}`;document.head.appendChild(st)}
