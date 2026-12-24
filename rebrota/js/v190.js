"use strict";
/* ---------- Rebrota 1.9.0: PRAD-escola (tutorial de restauração no início do jogo) ----------
   Um projeto pequeno pedido pela Professora Lúcia, liberado no dia 1, para aprender PRAD rápido:
   convite → diagnóstico (3 placas) → plano em 3 escolhas (método, cerca, mudas) → plantio (5 covas à mão,
   o resto com a turma da escola) → 10 dias acelerados (1 dia do jogo = 1 semana do projeto), com capina
   guiada e vistorias nas semanas 3, 6 e 10 → certificado e "mata da escola".
   Fica separado dos projetos de verdade: não conta no limite de projetos, não tem orçamento e nunca
   termina como "crítico" (o erro vira explicação). Estado: G.escola. Cena: SCN.escolaprad.
   As mudas vêm do viveiro (o angico que o jogo já dá) e de uma doação da Secretaria de Meio Ambiente,
   que só pode ser usada neste projeto (não entra no viveiro nem pode ser vendida). */

const ESCOLA={W:22,H:15,COLS:[6,8,10,12,14,16],ROWS:[5,7,9,11,13],N:30,
 DOA:{aroeira:8,inga:6,pitanga:6,ipe:6},// doação da Secretaria (só para este projeto)
 VOLTA:[26,8.1],// onde o jogador aparece na vila ao voltar
 METAS:{3:{cob:[8,15],reg:[20,60],esp:[2,3]},6:{cob:[20,35],reg:[80,200],esp:[3,5]},10:{cob:[40,60],reg:[200,450],esp:[5,7]}},
 FIM:10};
const ESC_DIAG={
 solo:{t:'Solo',x:4,y:11,txt:'Você cava um pouquinho com a mão: a terra é firme, mas não é dura como pedra, e tem bichinhos. <b>Dá para plantar sem preparo pesado</b>: basta abrir as covas e coroar (tirar o capim em volta).'},
 mato:{t:'Mato',x:18.5,y:6,txt:'Braquiária na altura da canela, cobrindo tudo. Ela é africana, cresce rápido e <b>sufoca as mudas pequenas</b>. Vai ser preciso capinar nas primeiras semanas.'},
 gado:{t:'Gado',x:18.5,y:12,txt:'Tem cocô de vaca e trilha no barranco: a vaca do vizinho desce para beber no córrego. <b>Gado come e pisoteia as mudas</b> e derruba a margem. Uma cerca resolve.'}};

/* ===== estado ===== */
{const g0=garantirExtra;garantirExtra=function(){g0();if(!G.escola)G.escola={fase:'novo',diag:{},usar:{},cerca:null,cv:[],plantadas:0,checks:[],mato:55,regen:0,sem:0,capinas:0}}}
const escAtivo=()=>G&&G.escola&&G.escola.fase!=='novo'&&G.escola.fase!=='fim';
// espécies que dá para usar: doação + mudas prontas do viveiro
function escPool(){const E=G.escola,p={};const doa=E.doa||ESCOLA.DOA;for(const s in doa)if(SP[s])p[s]=(p[s]||0)+doa[s];
 for(const l of prontos())if(l.local!=='caixa')p[l.sp]=(p[l.sp]||0)+l.qtd;return p}
function escComp(usar){let tot=0,pio=0;const sp=[];for(const s in usar){const n=usar[s]||0;if(!n)continue;tot+=n;sp.push(s);if(ehP(s))pio+=n}return{tot,p:tot?pio/tot:0,n:sp.length,sp}}

/* ===== cena: margem do córrego atrás da escola ===== */
function buildEscola(){const {W,H}=ESCOLA,sc=novaCena('escolaprad',W,H,'g'),t=sc.t;
 for(let x=1;x<W-1;x++){t[1*W+x]='w';t[2*W+x]='w'}
 for(const y of [7,8])for(let x=0;x<4;x++)t[y*W+x]='p';
 sc.labels=[['◄ VILA',2.6,6.6]];
 prepararCena(sc,mulberry(1909),{especies:[],inicio:[[0,7],[0,8]],aberturas:[7*W,8*W],decos:[['arbusto',1,1,3,(ch,x,y)=>x>18&&(y<4||y>12)]],perigos:[]});
 sc.saidas=[{teste:(x,y)=>x<.45,ir:()=>{entrarCena('vila',ESCOLA.VOLTA[0],ESCOLA.VOLTA[1]);G.dir='down'}}];
 return sc}
SCN.escolaprad=buildEscola();NOME_CENA.escolaprad='Córrego da escola';

// covas: 6 colunas × 5 linhas, espécies em linhas alternadas (pioneira ao lado de não pioneira)
function escMontarCovas(){const E=G.escola,lista=[];for(const s in E.usar)for(let i=0;i<E.usar[s];i++)lista.push(s);
 const pio=lista.filter(s=>ehP(s)),np=lista.filter(s=>!ehP(s));const ord=[];
 // espalha: alterna os grupos e evita a mesma espécie lado a lado
 while(pio.length||np.length){const a=(ord.length%2===0?pio:np).length?(ord.length%2===0?pio:np):(pio.length?pio:np);let k=a.findIndex(s=>s!==ord[ord.length-1]&&s!==ord[ord.length-ESCOLA.COLS.length]);if(k<0)k=0;ord.push(a.splice(k,1)[0])}
 E.cv=[];let i=0;for(const y of ESCOLA.ROWS)for(const x of ESCOLA.COLS){E.cv.push({x,y,sp:ord[i]||'angico',feita:false,viva:true,alt:.4});i++}}

/* ===== objetos da cena ===== */
OBJ_DIN.push(()=>{if(!scene||scene.nome!=='escolaprad'||!G||!G.escola)return [];const E=G.escola,r=[];
 if(E.fase==='diag'||E.fase==='plano')for(const k in ESC_DIAG){const d=ESC_DIAG[k];r.push({k:'escdiag',d:k,x:d.x,y:d.y,w:1,h:1,act:1,solid:false})}
 r.push({k:'escplaca',x:3,y:4,w:1,h:1,act:1});
 (E.cv||[]).forEach((c,i)=>r.push({k:'esccova',i,x:c.x-.5,y:c.y-.5,w:1,h:1,act:1,solid:false}));
 if((E.fase==='acomp')&&E.mato>45){const n=Math.min(8,Math.round(E.mato/11));for(let i=0;i<n;i++)r.push({k:'esccapim',i,x:5+((i*7)%12)+.2,y:5.6+(i*3%5)*1.8,w:1,h:1,act:1,solid:false})}
 if(!E.cerca&&E.fase!=='fim'&&E.fase!=='novo')r.push({k:'escvaca',x:17+Math.round(Math.sin(G.dia+G.hora/150)*2),y:8+Math.round(Math.cos(G.hora/110)*2),w:1,h:1,act:1,solid:false});
 if(E.fase==='acomp'&&G.dia===E.d0&&G.hora<17*60)ALUNOS_ESC.forEach(a=>r.push({k:'escaluno',a,x:a.x-.45,y:a.y-.7,w:.9,h:.75,solid:false}));
 return r});
const ALUNOS_ESC=[[7,6.2,1],[11,8.2,2],[15,10.2,3],[9,12.2,4]].map(([x,y,k])=>({x,y,dir:'down',trab:1,tempo:2.4,ferr:k%2?'cavadeira':'regador',look:{pele:k%5,cabelo:k%4,corcab:k%3,camisa:(k+2)%6,baixo:k%3,chapeu:0}}));
DESENHO_OBJ.escaluno=(c,o,t)=>{const a=o.a;a.trab=2.4-((t*.7+a.x)%2.4);c.save();c.translate(Math.round(a.x*TS),Math.round(a.y*TS));c.scale(.8,.8);c.translate(-Math.round(a.x*TS),-Math.round(a.y*TS));desenhaTrabalhador(c,a,t);c.restore()};
DESENHO_OBJ.escdiag=(c,o)=>{const X=o.x*TS,Y=o.y*TS,lido=G.escola.diag[o.d];R(c,'#5A3414',X+7,Y,2,14);R(c,'#2A1A0C',X+1,Y-9,14,11);R(c,lido?'#9AC86A':'#F2C230',X+2,Y-8,12,9);
 if(lido){R(c,'#2A5A1A',X+4,Y-4,2,2);R(c,'#2A5A1A',X+6,Y-3,2,2);R(c,'#2A5A1A',X+8,Y-6,2,3);R(c,'#2A5A1A',X+10,Y-7,1,2)}else{R(c,'#2A1A0C',X+6,Y-7,4,2);R(c,'#2A1A0C',X+9,Y-6,2,2);R(c,'#2A1A0C',X+7,Y-4,2,2);R(c,'#2A1A0C',X+7,Y-1,2,1)}};
ROTULO_OBJ.escdiag=o=>`Diagnóstico: ${ESC_DIAG[o.d].t}${G.escola.diag[o.d]?' (visto)':''}`;
ACAO_OBJ.escdiag=o=>escDiag(o.d);
DESENHO_OBJ.escplaca=(c,o)=>{const X=o.x*TS,Y=o.y*TS;R(c,'#5A3414',X+3,Y-2,2,16);R(c,'#5A3414',X+19,Y-2,2,16);R(c,'#2A1A0C',X-2,Y-14,28,14);R(c,'#F8F0E0',X-1,Y-13,26,12);R(c,'#D8402A',X-1,Y-13,26,3);for(let i=0;i<3;i++)R(c,'#7A5A3A',X+2,Y-8+i*3,18-i*4,1)};
ROTULO_OBJ.escplaca=()=>'Projeto da escola';ACAO_OBJ.escplaca=()=>escPainel();
DESENHO_OBJ.escvaca=(c,o,t)=>DESENHO_OBJ.vaca(c,o,t);ROTULO_OBJ.escvaca=()=>'A vaca do vizinho';
ACAO_OBJ.escvaca=()=>toast(G.escola.fase==='acomp'?'Sem cerca, a vaca come e pisoteia as mudas. Peça a cerca no painel do projeto.':'A vaca desce para beber no córrego e pisa no barranco. Pense nisso no plano.',4000);
DESENHO_OBJ.esccapim=(c,o,t)=>{const X=o.x*TS,Y=o.y*TS+14;for(let k=0;k<7;k++){const h=10+(k*5)%8,sw=Math.round(Math.sin(t*2+k+o.i)*1.5);R(c,k%2?'#8AAE3A':'#A8C04A',X+k*2,Y-h,1,h);R(c,'#C8D070',X+k*2+sw,Y-h-2,1,3)}};
ROTULO_OBJ.esccapim=()=>'Capim alto: capinar';ACAO_OBJ.esccapim=()=>escCapinar();
DESENHO_OBJ.esccova=(c,o,t)=>{const E=G.escola,cv=E.cv[o.i];if(!cv)return;const X=Math.round(cv.x*TS),Y=Math.round(cv.y*TS);
 if(!cv.feita){R(c,'#6A4A2A',X-5,Y-2,10,4);R(c,'#3A2412',X-3,Y-1,6,2);R(c,'#C8A060',X-5,Y-3,10,1);if(E.fase==='plantio'){R(c,'#E8E0C8',X+5,Y-10,2,9);R(c,'#F2C230',X+5,Y-12,4,3)}return}
 R(c,'#8A6A3A',X-5,Y-1,10,3);// coroamento
 if(!cv.viva){R(c,'#8A6A4A',X,Y-9,2,9);R(c,'#6A4A2A',X-2,Y-7,2,1);return}
 drawArvPrad(c,X,Y,cv.sp,cv.alt,t,o.i)};
ROTULO_OBJ.esccova=o=>{const cv=G.escola.cv[o.i];if(!cv)return '';if(!cv.feita)return G.escola.fase==='plantio'?`Cova: plantar ${SP[cv.sp].nome}`:'Cova';return `${SP[cv.sp].nome}${cv.viva?` · ${cv.alt.toFixed(1).replace('.',',')} m`:' (morreu)'}`};
ACAO_OBJ.esccova=o=>escCova(o.i);
// cerca e capim baixo no chão
{const dp0=drawPradArea;drawPradArea=function(c,t){dp0(c,t);if(!scene||scene.nome!=='escolaprad'||!G||!G.escola)return;const E=G.escola;
 // capim rasteiro (mais forte quanto mais mato)
 const k=Math.round((E.mato||0)/20);for(let y=4;y<14;y++)for(let x=5;x<18;x++){const h=H(x*3,y*7);if(h%6<k){R(c,'#A8C04A',x*TS+h%12,y*TS+(h>>4)%10,1,4);R(c,'#8AAE3A',x*TS+h%12+2,y*TS+(h>>4)%10+1,1,3)}}
 // barranco com erosão
 for(let x=1;x<ESCOLA.W-1;x++){R(c,E.fase==='fim'?'#5A8A3A':'#9A7A4A',x*TS,3*TS,TS,3);if(H(x,3)%3===0&&E.fase!=='fim')R(c,'#7A5A34',x*TS+4,3*TS+3,5,3)}
 if(E.cerca){c.fillStyle='#7A5A3A';const x0=4.5*TS,x1=17.5*TS,y0=3.8*TS,y1=14*TS;c.fillRect(x0,y0,x1-x0,1);c.fillRect(x0,y1,x1-x0,1);c.fillRect(x0,y0,1,y1-y0);c.fillRect(x1,y0,1,y1-y0);
  for(let x=x0;x<=x1;x+=2*TS){c.fillRect(x,y0-4,2,8);c.fillRect(x,y1-4,2,8)}for(let y=y0;y<=y1;y+=2*TS){c.fillRect(x0,y-4,2,8);c.fillRect(x1,y-4,2,8)}}}}

/* ===== Professora Lúcia ===== */
{const an0=ACAO_OBJ.npc2;ACAO_OBJ.npc2=o=>{if(o.n==='lucia'&&G.escola&&G.escola.fase!=='fim'){NPCS2.lucia.emo={k:'oi',ate:agora()+1.5};return escLucia()}return an0(o)}}
{const dn0=DESENHO_OBJ.npc2;DESENHO_OBJ.npc2=(c,o,t)=>{dn0(c,o,t);if(o.n!=='lucia'||!G.escola||G.escola.fase!=='novo')return;const N=NPCS2.lucia,x=Math.round(N.x*TS),y=Math.round(N.y*TS)-38+Math.round(Math.sin(t*5)*1.5);R(c,'#2A1A0C',x-4,y-1,9,12);R(c,'#F2C230',x-3,y,7,10);R(c,'#2A1A0C',x-1,y+1,2,5);R(c,'#2A1A0C',x-1,y+7,2,2)}}
{const ro0=ROTULO_OBJ.npc2;ROTULO_OBJ.npc2=o=>{const r=ro0(o);return o.n==='lucia'&&G.escola&&G.escola.fase==='novo'&&!/\(!\)/.test(r)?r+' (!)':r}}
function escIr(){if(scene&&scene.nome==='escolaprad')return fecharSheet();if(scene&&scene.nome==='casa'){fecharSheet();return toast('Saia de casa primeiro.')}if(!cansa(2))return;fecharSheet();passaTempo(15);entrarCena('escolaprad',1.2,7.6);G.dir='right';toast('Córrego atrás da escola.')}
function escLucia(){const E=G.escola,fala=t=>`<p>"${t}"</p>`;
 const outros={t:'Outros assuntos',f:()=>{fecharSheet();dialogoNPC('lucia')}};
 if(E.fase==='novo')return sheet('Professora Lúcia',`${fala('Que bom que você veio! O córrego atrás da escola está perdendo o barranco: tiraram a mata da beira, entrou capim e a vaca do vizinho desce para beber. As crianças perguntaram se dá para trazer a mata de volta.')}
  ${fala('Isso tem nome: <b>PRAD</b>, Projeto de Recuperação de Área Degradada. A margem de rio é <b>APP</b>, área que a lei manda proteger. Você me ajuda a fazer um PRAD pequeno, com a turma? A Secretaria de Meio Ambiente doou umas mudinhas, e você completa com as do seu viveiro.')}
  <p class="sm dim">Projeto-escola: 0,02 ha (200 m²), 30 mudas, 10 semanas que passam rápido (1 dia do jogo = 1 semana). Não tem orçamento nem multa: é para aprender.</p>`,
  [{t:'Topo! Vamos ao córrego',cls:'y',f:()=>{E.fase='diag';aprendeu('esc_prad');aprendeu('esc_app');log('Projeto-escola aceito: recuperar a margem do córrego atrás da escola com a turma da Professora Lúcia.','good');escIr();setTimeout(()=>toast('Avalie as 3 placas amarelas: é o diagnóstico.',4500),400)}},{t:'Agora não',f:()=>fecharSheet()},outros]);
 const msg={diag:'Antes de plantar, a gente olha a área: solo, mato e gado. São as placas amarelas lá no córrego.',plano:'O diagnóstico está pronto. Agora é o plano: o que plantar e como proteger.',plantio:'As covas estão abertas! Plante algumas você mesmo que a turma faz o resto.',acomp:`Estamos na semana ${E.sem} de ${ESCOLA.FIM}. Toda semana a gente confere o mato e as mudas.`}[E.fase]||'';
 sheet('Professora Lúcia',fala(msg),[{t:'Painel do projeto',cls:'y',f:()=>escPainel()},{t:scene.nome==='escolaprad'?'Fechar':'Ir ao córrego',f:()=>escIr()},outros])}
{const ap0=ACAO_OBJ.predio;ACAO_OBJ.predio=o=>{if(o.tipo==='escola'&&G.escola&&G.escola.fase==='novo')return escLucia();return ap0(o)}}

/* ===== diagnóstico ===== */
function escDiag(k){const E=G.escola,d=ESC_DIAG[k];if(!E.diag[k]){E.diag[k]=1;ganhaXP(3);passaTempo(10)}
 const n=Object.keys(E.diag).length,pronto=n>=3;if(pronto&&E.fase==='diag')E.fase='plano';
 sheet(`Diagnóstico: ${d.t}`,`<p>${d.txt}</p><p class="sm dim">${pronto?'Diagnóstico completo! Agora dá para fazer o plano.':`Faltam ${3-n} placa(s).`}</p><p class="sm dim">No PRAD de verdade, o diagnóstico também olha umidade, formigas, regeneração natural e erosão.</p>`,
  pronto?[{t:'Fazer o plano',cls:'y',f:()=>escPlano()},{t:'Depois',f:()=>fecharSheet()}]:[{t:'Ok',cls:'y',f:()=>fecharSheet()}])}

/* ===== plano em 3 escolhas ===== */
function escPlano(){const E=G.escola;if(E.fase==='diag')return toast('Primeiro o diagnóstico: as placas amarelas.');if(E.fase!=='plano')return escPainel();
 const pool=escPool();// garante mudas suficientes mesmo em saves antigos sem angico
 const totPool=Object.values(pool).reduce((a,b)=>a+b,0);if(totPool<ESCOLA.N){E.doa=Object.assign({},ESCOLA.DOA);E.doa.aroeira+=ESCOLA.N-totPool;return escPlano()}
 for(const s in E.usar)E.usar[s]=Math.min(E.usar[s],pool[s]||0);
 const c=escComp(E.usar),sps=Object.keys(pool).sort((a,b)=>(ehP(b)-ehP(a))||SP[a].nome.localeCompare(SP[b].nome));
 const bar=(v,a,b,max,txt)=>{const ok=v>=a&&v<=b;return `<div class="row sm" style="flex-wrap:nowrap"><span style="min-width:110px">${txt}</span><div class="meter" style="flex:1;position:relative"><i style="width:${Math.min(100,v/max*100)}%;background:${ok?'#2E7A2A':'#D8A010'}"></i><b style="position:absolute;left:${a/max*100}%;width:${(b-a)/max*100}%;top:0;bottom:0;border:2px solid #2E7A2A;opacity:.6"></b></div></div>`};
 const dica=c.tot<ESCOLA.N?`Faltam ${ESCOLA.N-c.tot} mudas para as 30 covas.`:c.tot>ESCOLA.N?`Passou: são só 30 covas.`:c.n<=1?'Uma espécie só não é mata: é plantação! Se vier uma praga, morre tudo junto, e os bichos não têm o que comer o ano todo.':c.n<4?'Pouca variedade. Mata é diversidade: tente pelo menos 4 espécies.':c.p>.7?'Pioneira demais. Elas crescem rápido e fazem sombra, mas vivem pouco: sem as não pioneiras, a mata não continua.':c.p<.5?'Pioneira de menos. As não pioneiras precisam da sombra das pioneiras para crescer.':'Ótimo plano! Metade pioneiras para fazer sombra rápido, metade não pioneiras para a mata durar.';
 SHEETFN.escMais=ds=>{const s=ds.s,n=+ds.n;E.usar[s]=clamp((E.usar[s]||0)+n,0,pool[s]||0);if(!E.usar[s])delete E.usar[s];escPlano()};
 SHEETFN.escCerca=ds=>{E.cerca=ds.v==='1';escPlano()};
 SHEETFN.escSug=()=>{E.usar={};const quer={angico:8,aroeira:6,inga:4,pitanga:6,ipe:6};for(const s in quer)if(pool[s])E.usar[s]=Math.min(quer[s],pool[s]);let tot=escComp(E.usar).tot;for(const s of sps){if(tot>=ESCOLA.N)break;const k=Math.min((pool[s]||0)-(E.usar[s]||0),ESCOLA.N-tot);if(k>0){E.usar[s]=(E.usar[s]||0)+k;tot+=k}}escPlano()};
 SHEETFN.escOk=()=>{if(c.tot!==ESCOLA.N||E.cerca==null)return;escConfirmar()};
 sheet('Plano do projeto-escola',`<p class="sm">Margem do córrego · 0,02 ha · espaçamento 3 × 2 m · 30 covas. ${qb('saber:esc_grupos')}</p>
 <h3>1. Método</h3><p class="sm"><b>Plantio total</b>: mudas na área toda, em linhas. É o certo aqui, porque o capim não deixa a mata voltar sozinha. <span class="dim">(Em área com muita regeneração natural, dá para só proteger e conduzir o que nasce.)</span></p>
 <h3>2. Proteção</h3><div class="row"><button data-fn="escCerca" data-v="1" class="${E.cerca===true?'y':''}">Cercar a área (a prefeitura paga)</button><button data-fn="escCerca" data-v="0" class="${E.cerca===false?'y':''}">Não cercar</button></div>
 ${E.cerca===false?'<p class="sm" style="color:#B0301E">Lembre do diagnóstico: a vaca do vizinho desce até o córrego.</p>':''}
 <h3>3. Mudas: ${c.tot} de 30</h3>
 ${bar(c.p*100,50,60,100,`Pioneiras: ${Math.round(c.p*100)}%`)}${bar(c.n,4,8,8,`Espécies: ${c.n}`)}
 <p class="sm"><b>Professora Lúcia:</b> "${dica}"</p>
 <div class="grid">${sps.map(s=>`<div class="card"><b>${SP[s].nome}</b><span class="sm dim">${ehP(s)?'Pioneira':'Não pioneira'}${typeof grupoDe==='function'&&GRUPOS[grupoDe(s)]?` · ${GRUPOS[grupoDe(s)].n.toLowerCase()}`:''} · ${pool[s]} disponíveis${(E.doa||ESCOLA.DOA)[s]?' (doação)':''}</span>
  <div class="row" style="flex-wrap:nowrap;align-items:center"><button data-fn="escMais" data-s="${s}" data-n="-5">−5</button><button data-fn="escMais" data-s="${s}" data-n="-1">−1</button><b class="px" style="min-width:28px;text-align:center">${E.usar[s]||0}</b><button data-fn="escMais" data-s="${s}" data-n="1">+1</button><button data-fn="escMais" data-s="${s}" data-n="5">+5</button></div></div>`).join('')}</div>
 <div class="row"><button data-fn="escSug">Sugestão da professora</button><button class="y big" data-fn="escOk" ${c.tot!==ESCOLA.N||E.cerca==null?'disabled':''}>Confirmar o plano</button></div>
 ${E.cerca==null?'<p class="sm dim">Escolha se vai cercar ou não.</p>':''}`)}
function escConfirmar(){const E=G.escola,doa=Object.assign({},E.doa||ESCOLA.DOA);
 // tira as mudas: primeiro da doação, depois do viveiro
 for(const s in E.usar){let n=E.usar[s];const d=Math.min(n,doa[s]||0);n-=d;doa[s]=(doa[s]||0)-d;for(const l of prontos(s)){if(n<=0)break;if(l.local==='caixa')continue;const k=Math.min(n,l.qtd);l.qtd-=k;n-=k;if(l.qtd<=0)remover(l)}}
 E.comp=escComp(E.usar);escMontarCovas();E.fase='plantio';E.plantadas=0;aprendeu('esc_grupos');ganhaXP(10);
 log(`Plano do projeto-escola: ${E.comp.n} espécies, ${Math.round(E.comp.p*100)}% pioneiras, ${E.cerca?'com':'sem'} cerca.`,'good');
 sheet('Covas abertas!',`<p>A prefeitura mandou abrir as 30 covas${E.cerca?' e cercar a área':''}. Cada cova tem a sua muda marcada com uma bandeirinha.</p><p class="sm">Plante <b>5 covas</b> você mesmo (fique perto de uma cova e aperte A): abrir, pôr a muda com o torrão, firmar a terra e <b>coroar</b> (tirar o capim num círculo em volta). Depois a turma da escola planta o resto.</p>`,[{t:'Vamos lá',cls:'y',f:()=>{fecharSheet();if(scene.nome!=='escolaprad')escIr()}}])}

/* ===== plantio ===== */
function escCova(i){const E=G.escola,cv=E.cv[i];if(!cv)return;
 if(E.fase==='plantio'&&!cv.feita){if(!cansa(2))return;passaTempo(15);cv.feita=true;cv.viva=true;cv.alt=.4;E.plantadas++;sfx('regar');ganhaXP(4);
  burst&&burst(cv.x*TS,cv.y*TS-4,8,['#8A6A3A','#5AAE44','#C8A060'],{up:1});
  if(E.plantadas>=5)return escTurma();return toast(`${SP[cv.sp].nome} plantada e coroada. ${5-E.plantadas} para a turma chegar.`)}
 if(!cv.feita)return toast('Cova aberta, esperando o plantio.');
 const d=SP[cv.sp];abrirInfo(d.nome,`<p class="sm">${ehP(cv.sp)?'Pioneira: cresce rápido e faz sombra.':'Não pioneira: cresce mais devagar, à sombra das pioneiras, e vive muito.'}</p><p class="sm">${cv.viva?`Altura: <b>${cv.alt.toFixed(1).replace('.',',')} m</b>.`:'<b>Morreu.</b> '+(E.cerca?'O capim alto sufocou esta muda.':'Pode ter sido o capim ou a vaca.')}</p>`)}
function escTurma(){const E=G.escola;for(const cv of E.cv)if(!cv.feita){cv.feita=true;cv.viva=true;cv.alt=.4}E.fase='acomp';E.d0=G.dia;E.sem=0;E.mato=E.mato*.3;passaTempo(60);ganhaXP(15);
 G.est.pradPlantadas=(G.est.pradPlantadas||0)+ESCOLA.N;log('Projeto-escola: as 30 mudas foram plantadas com a turma.','good');sfx('nivel');
 sheet('A turma chegou!',`<p>As crianças plantaram as outras ${ESCOLA.N-5} mudas com você. Agora começa a parte que mais esquece quem planta: <b>cuidar</b>.</p>
 <p class="sm">Daqui em diante, <b>cada dia do jogo vale uma semana do projeto</b>. Volte ao córrego de vez em quando para ver o mato. Vistorias nas semanas 3, 6 e 10 medem três indicadores. ${qb('saber:esc_ind')}</p>`,[{t:'Ver o painel',cls:'y',f:()=>escPainel()},{t:'Ok',f:()=>fecharSheet()}])}

/* ===== manutenção e monitoramento ===== */
function escCapinar(){const E=G.escola;if(E.fase!=='acomp')return;const en=tem('enxada')?4:7;if(!cansa(en))return;passaTempo(tem('enxada')?45:75);E.mato=8;E.capinas++;ganhaXP(6);sfx('regar');aprendeu('esc_capina');
 toast(tem('enxada')?'Área capinada com a enxada. As mudas respiram!':'Capinou na mão (com enxada é mais rápido). As mudas respiram!',4000)}
function escInd(){const E=G.escola,vivas=E.cv.filter(c=>c.viva).length,alt=vivas?E.cv.filter(c=>c.viva).reduce((a,c)=>a+c.alt,0)/vivas:0,dens=vivas/.02,r=.5*alt,cobP=1-Math.exp(-dens*Math.PI*r*r/10000),cobR=Math.min(.4,E.regen/2500);
 const plant=new Set(E.cv.filter(c=>c.viva).map(c=>c.sp)).size;return{vivas,alt,cob:Math.round((1-(1-cobP)*(1-cobR))*100),reg:Math.round(E.regen),esp:Math.round(Math.min(20,plant*.8+E.regen/70))}}
function escSemana(msgs){const E=G.escola,c=E.comp||escComp(E.usar),S=1-(c.p<.4||c.p>.7?.15:0)-(c.n<=1?.25:c.n<4?.12:0);
 const ind0=escInd(),cob=ind0.cob/100;E.sem++;
 E.mato=Math.min(95,E.mato+16*(1-cob*.8));
 for(const cv of E.cv){if(!cv.viva)continue;let m=.008+(E.mato>55&&cv.alt<1.5?.07*(E.mato-55)/40:0)+(!E.cerca?.035:0);m*=1.3-.3*S;if(Math.random()<m){cv.viva=false;continue}
  cv.alt+=.245*S*(ehP(cv.sp)?1.25:.8)*(E.mato>50?.6:1)*rnd(.85,1.15)}
 const pot=3*(E.cerca?1:.35)*(E.mato>60?.5:1);E.regen+=7*3*pot*(.2+cob*1.3)*S*rnd(.85,1.1)*1.3;
 if(E.mato>55)msgs.push('Projeto-escola: o capim cresceu no córrego. Vá capinar!');
 const meta=ESCOLA.METAS[E.sem];if(meta){const ind=escInd(),cl=(v,l)=>v>=l[1]?2:v>=l[0]?1:0,notaR=Math.min(cl(ind.cob,meta.cob),cl(ind.reg,meta.reg),cl(ind.esp,meta.esp)),nota=Math.max(1,notaR);
  const porque=[];if(cl(ind.cob,meta.cob)<2)porque.push(E.mato>50?'o capim está segurando as mudas (capine)':'as copas ainda cobrem pouco o chão');if(cl(ind.reg,meta.reg)<2)porque.push(!E.cerca?'a vaca pisoteia o que nasce sozinho (cerca!)':'ainda nasceram poucas plantinhas sozinhas');if(cl(ind.esp,meta.esp)<2)porque.push(c.n<4?'poucas espécies no plantio':'faltam espécies novas chegando');
  E.checks.push({sem:E.sem,cob:ind.cob,reg:ind.reg,esp:ind.esp,nota,notaR,porque});msgs.push(`Vistoria do projeto-escola (semana ${E.sem}): ${['crítico','mínimo','adequado'][notaR]}.`);
  if(E.sem>=ESCOLA.FIM)E.fimPend=1}}
{const nd0=novoDiaExtra;novoDiaExtra=function(msgs){nd0(msgs);try{if(G.escola&&G.escola.fase==='acomp'&&G.dia>E_d0())escSemana(msgs)}catch(e){console.error(e)}}}
const E_d0=()=>G.escola.d0==null?G.dia:G.escola.d0;
// o fim aparece depois do resumo da manhã
{const d0=dormir;dormir=function(...a){const r=d0(...a);if(G.escola&&G.escola.fimPend){G.escola.fimPend=0;setTimeout(()=>escFinal(),1800)}return r}}
function escFinal(){const E=G.escola;if(E.fase==='fim')return;const ult=E.checks[E.checks.length-1]||{notaR:1,nota:1,porque:[]},bom=ult.notaR>=2;E.fase='fim';E.nota=ult.notaR;
 mudaRep(2,'projeto-escola concluído');ganhaXP(bom?60:40);G.dec=G.dec||{};G.dec.certescola=(G.dec.certescola||0)+1;aprendeu('esc_futuro');
 for(const cv of E.cv)if(cv.viva)cv.alt=Math.max(cv.alt,2.5);
 log(`Projeto-escola concluído (${bom?'adequado':'mínimo'}). Certificado da escola no catálogo de decorações.`,'good');sfx('nivel');
 const cv=document.createElement('canvas');cv.width=320;cv.height=120;
 sheet('Mata da escola',`<p>${bom?'A vistoria final deu <b>adequado</b>: as mudas cresceram, o chão está ficando coberto e já nasce planta sozinha, trazida por passarinhos e pelo vento.':'A vistoria final deu <b>mínimo</b>. A área está se recuperando, mas devagar: '+(ult.porque.join('; ')||'faltou cuidado')+'.'}</p>
 <p class="sm"><b>Como fica em 3 anos</b> (se continuar protegida):</p><div style="display:flex;justify-content:center"><canvas id="escFut" width="320" height="120" style="width:100%;max-width:480px;image-rendering:pixelated;border:2px solid var(--edge);background:#8FD0F0"></canvas></div>
 <p class="sm">"Obrigada! As crianças vão cuidar da mata da escola." A turma te deu um <b>certificado</b> (decoração do viveiro, no catálogo). Reputação +2.</p>
 <p class="sm dim">Os projetos de restauração de verdade abrem no nível 3 (Gestão → Projetos): são maiores, têm orçamento, órgão ambiental e 10 semanas de verdade.</p>`,[{t:'Que bom!',cls:'y',f:()=>fecharSheet()}]);
 const c2=document.getElementById('escFut');if(c2){const x=c2.getContext('2d');R(x,'#8FD0F0',0,0,320,120);R(x,'#3A7AC8',0,104,320,16);R(x,'#4A8A3A',0,96,320,10);E.cv.filter(v=>v.viva).forEach((v,i)=>drawArvPrad(x,14+((i*53)%292),96+(i%3),v.sp,Math.min(5,3+(i%4)*.6),0,i))}}

/* ===== painel ===== */
function escPainel(){const E=G.escola;if(E.fase==='novo')return escLucia();if(E.fase==='diag')return sheet('Projeto-escola',`<p>Diagnóstico: ${Object.keys(E.diag).length} de 3 placas vistas (solo, mato, gado). As placas amarelas estão na área do córrego.</p>`,[{t:scene.nome==='escolaprad'?'Fechar':'Ir ao córrego',cls:'y',f:()=>escIr()}]);
 if(E.fase==='plano')return escPlano();
 if(E.fase==='plantio')return sheet('Projeto-escola',`<p>Plantio: você plantou ${E.plantadas} de 5 covas. Depois a turma planta o resto.</p>`,[{t:scene.nome==='escolaprad'?'Fechar':'Ir ao córrego',cls:'y',f:()=>escIr()}]);
 const ind=escInd(),prox=[3,6,10].find(s=>s>E.sem)||10,meta=ESCOLA.METAS[prox];
 const linha=(n,v,lim,un)=>{const cl=v>=lim[1]?'g':v>=lim[0]?'y':'r';return `<span>${n}</span><div class="meter"><i style="width:${Math.min(100,v/lim[1]*100)}%;background:${cl==='g'?'#2E7A2A':cl==='y'?'#D8A010':'#B0301E'}"></i></div><span class="tag ${cl}">${fmt(v)}${un} · ${cl==='g'?'adequado':cl==='y'?'mínimo':'crítico'}</span>`};
 SHEETFN.escCercaJa=()=>{E.cerca=true;log('Projeto-escola: a prefeitura cercou a área.');escPainel()};
 sheet(E.fase==='fim'?'Mata da escola':'Projeto-escola',`<p class="sm">Margem do córrego · ${E.comp?E.comp.n:'?'} espécies · ${E.cerca?'cercado':'sem cerca'} · ${E.fase==='fim'?'<b>concluído</b>':`semana <b>${E.sem} de ${ESCOLA.FIM}</b>`}</p>
 <h3>Indicadores${E.fase!=='fim'?` (meta da semana ${prox})`:''} ${qb('saber:esc_ind')}</h3><div class="ind">${linha('Cobertura do solo',ind.cob,meta.cob,'%')}${linha('Regenerantes',ind.reg,meta.reg,'/ha')}${linha('Espécies',ind.esp,meta.esp,'')}</div>
 <div class="grid"><div class="card"><span class="sm dim">Mudas vivas</span><b class="px">${ind.vivas} de ${ESCOLA.N}</b><span class="sm">altura média ${ind.alt.toFixed(1).replace('.',',')} m</span></div>
 <div class="card"><span class="sm dim">Capim</span><div class="meter"><i style="width:${E.mato}%;background:${E.mato>55?'#B0301E':'#6A9A3A'}"></i></div><span class="sm">${E.mato>55?'Alto! Capine logo.':'Sob controle.'}</span></div></div>
 ${E.checks.length?`<h3>Vistorias</h3>${E.checks.map(c=>`<p class="sm">Semana ${c.sem}: cobertura ${c.cob}% · ${fmt(c.reg)} regenerantes/ha · ${c.esp} espécies → <b>${['crítico','mínimo','adequado'][c.notaR]}</b>${c.porque.length?`<br><span class="dim">Professora Lúcia: ${c.notaR<2?'por quê? ':''}${c.porque.join('; ')}.</span>`:''}</p>`).join('')}`:''}
 ${E.fase==='acomp'&&!E.cerca?'<div class="row"><button data-fn="escCercaJa">Pedir a cerca à prefeitura</button></div>':''}
 <p class="sm dim">${E.fase==='fim'?'A área continua crescendo como a "mata da escola".':'Toda semana: capim alto mata muda pequena. Capine (o capim alto aparece na área) e mantenha a vaca fora.'}</p>`,
 [{t:scene.nome==='escolaprad'?'Fechar':'Ir ao córrego',cls:'y',f:()=>escIr()}])}
// Gestão → Projetos mostra o projeto-escola (também antes do nível 3)
{const ap0=abrirPrad;abrirPrad=function(){ap0();const E=G.escola;if(!E)return;const sh=document.getElementById('sheet'),bb=sh&&sh.querySelector('.bb');if(!bb)return;
 const st={novo:'Fale com a Professora Lúcia na vila (perto da escola).',diag:'Diagnóstico no córrego.',plano:'Plano do projeto.',plantio:'Plantio com a turma.',acomp:`Semana ${E.sem} de ${ESCOLA.FIM}.`,fim:'Concluído: virou a mata da escola.'}[E.fase];
 SHEETFN.escPainel=()=>escPainel();const d=document.createElement('div');d.className='card';d.innerHTML=`<h3>Projeto-escola: margem do córrego ${E.fase==='fim'?'<span class="tag g">concluído</span>':'<span class="tag">tutorial</span>'}</h3><span class="sm">${st}</span><div class="row"><button class="y" data-fn="escPainel">${E.fase==='novo'?'Saber mais':'Painel'}</button></div>`;bb.prepend(d)}}
// aviso no primeiro dia
{const nd1=novoDiaExtra;novoDiaExtra=function(msgs){nd1(msgs);if(G.escola&&G.escola.fase==='novo'&&G.dia>=1&&G.dia<=3)msgs.push('A Professora Lúcia, na vila, quer ajuda num projeto de restauração com a turma da escola.')}}

/* ===== certificado (decoração única) ===== */
LOJA.deco.push(['certescola','Certificado do projeto-escola',0,1,'Dado pela turma da Professora Lúcia pelo PRAD da margem do córrego.',2]);ITEM.certescola={id:'certescola',n:'Certificado do projeto-escola',c:0,nv:1,t:'Dado pela turma da Professora Lúcia pelo PRAD da margem do córrego.',cat:'deco',unico:1};
{const dd0=drawDecoViv;drawDecoViv=function(c,id,X,Y){if(id!=='certescola')return dd0(c,id,X,Y);const cx=X+8,gy=Y+15;R(c,'#5A3414',cx-1,gy-8,2,8);R(c,'#5A3414',cx-8,gy-22,16,14);R(c,'#F8F0E0',cx-7,gy-21,14,12);R(c,'#2E7A2A',cx-5,gy-19,10,2);for(let i=0;i<3;i++)R(c,'#7A5A3A',cx-5,gy-15+i*2,10-i*2,1);R(c,'#D8402A',cx+3,gy-12,3,3)}}

/* ===== livro do saber ===== */
Object.assign(SABER,{
 esc_prad:{cat:'prad',t:'O que é um PRAD',pags:[`<p><b>PRAD</b> é o Projeto de Recuperação de Área Degradada: o plano para trazer de volta a vegetação de um lugar estragado (por pasto, mineração, erosão, desmatamento).</p><p>A norma federal que orienta o PRAD hoje é a <b>Instrução Normativa Ibama nº 14/2024</b>. Ela pede quatro partes:</p><ol><li><b>Diagnóstico</b>: como está a área (solo, água, mato, bichos, o que ainda nasce sozinho).</li><li><b>Métodos</b>: o que vai ser feito (plantio, condução da regeneração, cerca, adubação…).</li><li><b>Cronograma</b>: quando cada coisa acontece.</li><li><b>Monitoramento</b>: medir, com indicadores, se a mata está voltando, com relatórios por alguns anos.</li></ol><p class="sm dim">Resumo para o jogo. Confira o texto oficial da norma antes de usar em aula.</p>`]},
 esc_app:{cat:'leis',t:'APP de margem de rio',pags:[`<p>O <b>Código Florestal (Lei 12.651/2012)</b> chama de <b>Área de Preservação Permanente (APP)</b> a faixa de vegetação na beira de rios, nascentes, lagos e encostas muito inclinadas (art. 4º).</p><p>Na beira de um rio, a mata segura o barranco com as raízes, filtra a terra e o veneno que escorrem do pasto e da lavoura, sombreia a água e serve de caminho para os bichos.</p><p>Sem mata, o barranco cai, o rio fica raso e barrento. Por isso a APP desmatada precisa ser recuperada, e um PRAD é o jeito organizado de fazer isso.</p><p class="sm dim">A largura da faixa depende da largura do rio e de outras regras da lei.</p>`]},
 esc_grupos:{cat:'prad',t:'Pioneiras e não pioneiras',pags:[`<p>Numa mata que se regenera, as plantas chegam em turmas:</p><ul><li><b>Pioneiras</b> (embaúba, angico, aroeira, ingá): crescem rápido no sol, fazem sombra e cobrem o chão logo. Vivem menos.</li><li><b>Não pioneiras</b> (ipê, pitanga, jatobá, cedro): crescem devagar, gostam de sombra quando jovens e vivem muito. São a mata do futuro.</li></ul><p>No plantio total, a regra prática é <b>cerca de metade de pioneiras</b>, alternando com não pioneiras, e <b>muitas espécies</b>: diversidade protege contra pragas e dá comida aos bichos o ano todo.</p>`]},
 esc_ind:{cat:'prad',t:'Os 3 indicadores do monitoramento',pags:[`<p>Para saber se a restauração está dando certo, o jogo usa três indicadores (inspirados na <b>Resolução SMA 32/2014</b>, do Estado de São Paulo):</p><ol><li><b>Cobertura do solo</b> com vegetação nativa (%): quanto do chão já está sombreado pelas copas.</li><li><b>Densidade de regenerantes</b> (plantas por hectare que nasceram sozinhas).</li><li><b>Número de espécies</b> regenerantes.</li></ol><p>Cada um é classificado como <b>crítico, mínimo ou adequado</b> conforme a idade do plantio.</p><p class="sm dim">Cada estado pode ter as suas regras; a SMA 32/2014 vale em São Paulo.</p>`]},
 esc_capina:{cat:'prad',t:'Por que capinar',pags:[`<p>Capins africanos, como a braquiária, crescem muito rápido e fecham o chão. Eles roubam água, luz e adubo das mudas pequenas e podem matá-las.</p><p>Nos primeiros anos, a <b>manutenção</b> (capina ou roçada, coroamento em volta da muda e combate às formigas) é tão importante quanto o plantio. Quando as copas se fecham, a sombra controla o capim sozinha.</p>`]},
 esc_futuro:{cat:'prad',t:'Depois do plantio',pags:[`<p>Quando a mata plantada cresce, ela começa a <b>trabalhar sozinha</b>: as copas sombreiam o capim, as folhas caídas viram adubo, e aves e morcegos que vêm comer frutos trazem sementes de outras matas. Isso é a <b>regeneração natural</b>.</p><p>O papel de quem restaura é proteger (cerca, aceiros contra fogo) e acompanhar com os indicadores até a área se sustentar.</p>`]}});
// botão "?" que abre uma página do livro do saber: qb('saber:chave')
{const i0=info;info=function(key){if(typeof key==='string'&&key.startsWith('saber:')){const k=key.slice(6),S=SABER[k];if(S){aprendeu(k);return abrirInfo(S.t,S.pags.join(''))}}return i0(key)}}
// correção: antes do nível 3 não há propostas (abrir "Projetos" no nível 1 ou 2 dava erro em prad4.js)
{const of0=ofertasPrad;ofertasPrad=function(){if(!Object.keys(TIPOS_PRAD).some(k=>G.nivel>=TIPOS_PRAD[k].nv))return [];return of0()}}
