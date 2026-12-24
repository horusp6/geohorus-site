"use strict";
/* ---------- salvamento ----------
   O progresso fica guardado no navegador (localStorage) dentro de um "envelope" com número de versão:
     { formato:'da-semente-a-muda', versao:2, jogoVersao:'1.1.0', salvoEm:'2026-…', resumo:{…}, dados:{…estado G…} }
   - Salva sozinho a cada 5 segundos, ao fechar painéis, ao dormir e quando a página é fechada ou escondida.
   - Guarda uma cópia de segurança: o save do dia anterior, ou o jogo antigo antes de começar outro ou importar.
   - Exporta e importa o save em arquivo .json (ou como texto, para copiar e colar).
   Se um dia mudar o formato do save: aumente SAVE_VERSAO e escreva a conversão em MIGRA. */
const VERSAO_JOGO='1.14.0';
const SAVE_FORMATO='da-semente-a-muda';
const SAVE_VERSAO=3;
// Modo teste (teste.html ou endereço com ?teste): dinheiro infinito e tudo aberto, com save separado.
const TESTE=!!window.MODO_TESTE||/[?&#]teste/.test(location.search+location.hash);
const SAVE_CHAVE=TESTE?'viveiro-teste-save':'viveiro-save';
const SAVE_CHAVE_BACKUP=TESTE?'viveiro-teste-backup':'viveiro-save-backup';
const SAVE_CHAVE_V1='viveiro-pixel-v1'; // save da versão 1.0.0 (sem envelope). É lido, migrado e mantido intacto.

// MIGRA[n] converte um envelope da versão n para a versão n+1.
const MIGRA={
 1:env=>Object.assign({},env,{versao:2}), // 1.0.0 guardava o estado puro; o conteúdo não muda, só ganha o envelope
 2:env=>{const d=Object.assign({},env.dados);d.slots=Object.assign({},d.slots);d.slots.grande=d.slots.grande||[];d.slots.arvore=d.slots.arvore||[];return Object.assign({},env,{versao:3,dados:d})} // 1.2.0: viveiro com áreas novas (o resto é completado ao carregar)
};

const SV={ultimo:0,ultimoTxt:'',avisou:false};

function lerChave(k){try{return localStorage.getItem(k)}catch(e){return null}}
function gravarChave(k,v){localStorage.setItem(k,v)}

function resumoDe(d){return{dia:d.dia,din:d.din,modo:d.modo,nivel:d.nivel||1}}
function envelope(dados){return{formato:SAVE_FORMATO,versao:SAVE_VERSAO,jogoVersao:VERSAO_JOGO,salvoEm:new Date().toISOString(),resumo:resumoDe(dados),dados}}

// Confere se o objeto tem cara de jogo salvo. Lança um erro com mensagem amigável se não tiver.
function validarDados(d){
 const ok=d&&typeof d==='object'&&typeof d.dia==='number'&&isFinite(d.dia)&&d.dia>=0&&typeof d.din==='number'&&isFinite(d.din)
  &&Array.isArray(d.lotes)&&d.slots&&typeof d.slots==='object'&&['canteiro','bancada','sol'].every(a=>Array.isArray(d.slots[a]))
  &&d.stats&&typeof d.stats==='object'&&(d.modo==='normal'||d.modo==='dificil');
 if(!ok)throw new Error('O arquivo não parece ser um save deste jogo, ou está danificado.');
 return d;
}

// Recebe um objeto lido do JSON (envelope novo ou save antigo 1.0.0) e devolve o estado do jogo pronto para usar.
function abrirEnvelope(obj){
 if(!obj||typeof obj!=='object')throw new Error('Save vazio ou danificado.');
 let env;
 if(obj.formato===SAVE_FORMATO)env=obj;
 else if(obj.formato)throw new Error('Este arquivo é de outro jogo.');
 else env={formato:SAVE_FORMATO,versao:1,dados:obj}; // save da versão 1.0.0
 if(typeof env.versao!=='number')throw new Error('Save sem número de versão.');
 if(env.versao>SAVE_VERSAO)throw new Error(`Este save foi feito numa versão mais nova do jogo (${env.jogoVersao||'save v'+env.versao}). Atualize o jogo para carregá-lo.`);
 while(env.versao<SAVE_VERSAO){const m=MIGRA[env.versao];if(!m)throw new Error('Não sei converter este save antigo.');env=m(env)}
 return validarDados(env.dados);
}
function lerTextoSave(txt){
 let obj;try{obj=JSON.parse(String(txt).trim())}catch(e){throw new Error('O texto não é um save válido (não consegui ler o conteúdo).')}
 return abrirEnvelope(obj);
}
function lerSaveGuardado(k){const t=lerChave(k);if(!t)return null;try{return lerTextoSave(t)}catch(e){return null}}

function salvar(){
 if(!G)return false;
 try{
  const anterior=lerChave(SAVE_CHAVE);
  // Virou o dia (ou é outro jogo)? O save anterior vira a cópia de segurança.
  if(anterior){let a=null;try{a=JSON.parse(anterior).resumo}catch(e){}if(!a||a.dia!==G.dia)gravarChave(SAVE_CHAVE_BACKUP,anterior)}
  const txt=JSON.stringify(envelope(G));
  gravarChave(SAVE_CHAVE,txt);
  SV.ultimo=Date.now();SV.ultimoTxt=txt;SV.avisou=false;return true;
 }catch(e){
  if(!SV.avisou){SV.avisou=true;try{toast('Não consegui salvar no navegador. Use Gestão → Jogo → Exportar save para guardar seu progresso.',6000)}catch(_){}}
  return false;
 }
}
// Guarda o jogo atual como cópia de segurança antes de ele ser substituído (novo jogo, importação, restauração).
function guardarComoBackup(dados){if(!dados)return;try{gravarChave(SAVE_CHAVE_BACKUP,JSON.stringify(envelope(dados)))}catch(e){}}

// Carrega o save do navegador. Tenta, nesta ordem: save atual, save da versão 1.0.0, cópia de segurança.
function carregar(){
 const atual=lerChave(SAVE_CHAVE);
 if(atual){const d=lerSaveGuardado(SAVE_CHAVE);if(d)return d;
  const b=lerSaveGuardado(SAVE_CHAVE_BACKUP);if(b){SV.recuperado=true;return b}return null}
 const v1=TESTE?null:lerSaveGuardado(SAVE_CHAVE_V1);if(v1)return v1;
 return null;
}
function backupInfo(){const t=lerChave(SAVE_CHAVE_BACKUP);if(!t)return null;try{const d=lerTextoSave(t);return{dados:d,quando:JSON.parse(t).salvoEm}}catch(e){return null}}

// Salva quando o jogador troca de aba, minimiza o app ou fecha a página (importante no celular).
addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden'&&G&&!G.fim)salvar()});
addEventListener('pagehide',()=>{if(G&&!G.fim)salvar()});

/* ---------- exportar e importar ---------- */
const resumoTxt=d=>`${dataTxt(d.dia)} (${d.dia+1}º dia), ${brl(d.din)}, nível ${d.nivel||1}, modo ${d.modo==='dificil'?'difícil':'normal'}`;
function textoSaveAtual(){return JSON.stringify(envelope(G),null,1)}
function nomeArquivoSave(){const h=new Date(),z=n=>String(n).padStart(2,'0');return `rebrota_save_dia-${G.dia+1}_${h.getFullYear()}-${z(h.getMonth()+1)}-${z(h.getDate())}.json`}
// No link do claude.ai (Artifact) o download de arquivos é bloqueado para quem não é da organização:
// nesse caso o jogo pula direto para "copiar como texto" / "enviar".
const semDownload=()=>/claudeusercontent\.com$|claude\.ai$/.test(location.hostname);
function baixarSave(){
 if(!G)return false;salvar();if(semDownload())return false;
 try{const blob=new Blob([textoSaveAtual()],{type:'application/json'}),url=URL.createObjectURL(blob),a=document.createElement('a');
  a.href=url;a.download=nomeArquivoSave();a.rel='noopener';document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),4000);return true}
 catch(e){return false}
}
// Compartilhar o save pelo celular: primeiro como arquivo .json, se não der, como texto.
async function enviarSave(txt){if(!navigator.share)return false;
 try{const f=new File([txt],nomeArquivoSave(),{type:'application/json'});if(navigator.canShare&&navigator.canShare({files:[f]})){await navigator.share({files:[f],title:'Save do Rebrota'});return true}}catch(e){if(e&&e.name==='AbortError')return true}
 try{await navigator.share({title:'Save do Rebrota',text:txt});return true}catch(e){return e&&e.name==='AbortError'}}
function copiarTexto(txt,ta){
 const fallback=()=>{try{ta.focus();ta.select();ta.setSelectionRange(0,txt.length);return document.execCommand('copy')}catch(e){return false}};
 if(navigator.clipboard&&window.isSecureContext)return navigator.clipboard.writeText(txt).then(()=>true,fallback);
 return Promise.resolve(fallback());
}

// Painel genérico em #sheet que funciona também na tela inicial (quando ainda não existe jogo).
function painel(titulo,corpo,onBtn,voltar){
 paused=true;const s=document.getElementById('sheet');s.hidden=false;
 s.innerHTML=`<div class="box"><div class="bh"><h2>${titulo}</h2><button data-p="voltar">${voltar?'Voltar':'Fechar'}</button></div><div class="bb">${corpo}</div></div>`;
 s.onclick=e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.p==='voltar'){if(voltar)voltar();else fecharSheet();return}onBtn&&onBtn(b.dataset.p,b)};
 return s;
}

// Tela de salvamento. "voltar" é a função que volta para a tela anterior (início ou gestão).
function telaSave(voltar,msg){
 const bk=backupInfo(),seg=SV.ultimo?Math.round((Date.now()-SV.ultimo)/1000):null;
 const corpo=`${msg?`<p class="aviso">${msg}</p>`:''}
 <p class="sm">O jogo salva sozinho neste navegador a cada poucos segundos, ao dormir e ao fechar a página.${G?` Último salvamento: ${seg==null?'ainda não':seg<5?'agora mesmo':`há ${seg} s`}.`:''}</p>
 <p class="sm dim">Para não perder o viveiro (limpeza do navegador, troca de celular ou de computador), baixe uma cópia do save de vez em quando.</p>
 ${G?`<h3>Guardar o jogo atual</h3><p class="sm">${resumoTxt(G)}</p><div class="row"><button class="y" data-p="baixar">Baixar arquivo do save</button><button data-p="copiar">Copiar como texto</button></div>`:''}
 <h3>Carregar um save</h3><div class="row"><button class="y" data-p="arquivo">Abrir arquivo .json</button><button data-p="colar">Colar texto do save</button></div>
 ${bk?`<h3>Cópia de segurança</h3><p class="sm">${resumoTxt(bk.dados)}${bk.quando?` · salva em ${new Date(bk.quando).toLocaleString('pt-BR')}`:''}</p><div class="row"><button data-p="backup">Restaurar a cópia de segurança</button></div>`:''}
 <p class="sm dim">Formato do save: versão ${SAVE_VERSAO} · jogo ${VERSAO_JOGO}. Saves de versões antigas são convertidos sozinhos.</p>`;
 painel('Salvamento',corpo,(a)=>{
  if(a==='baixar'){if(baixarSave())toast('Save baixado. Guarde o arquivo num lugar seguro.',4000);else telaCopiar(voltar,semDownload()?'No link do claude.ai o navegador não deixa baixar arquivos. Copie o texto abaixo (ou use Enviar, no celular) e guarde numa mensagem ou bloco de notas.':'Não deu para baixar o arquivo aqui. Copie o texto abaixo e guarde num bloco de notas.')}
  if(a==='copiar')telaCopiar(voltar);
  if(a==='arquivo')escolherArquivo(voltar);
  if(a==='colar')telaColar(voltar);
  if(a==='backup')confirmarCarregar(bk.dados,voltar,'Restaurar a cópia de segurança');
 },voltar);
}
function telaCopiar(voltar,msg){
 const txt=textoSaveAtual();
 const s=painel('Copiar save',`${msg?`<p class="aviso">${msg}</p>`:''}<p class="sm">Este texto é o seu save. Copie e guarde (num e-mail para você mesmo, por exemplo). Para carregar, use "Colar texto do save".</p><textarea class="savetxt" readonly>${esc(txt)}</textarea><div class="row"><button class="y" data-p="copiar">Copiar</button>${navigator.share?'<button data-p="enviar">Enviar (WhatsApp, e-mail…)</button>':''}</div><p class="sm dim">Para mandar o save para outra pessoa: copie e cole numa mensagem, ou use "Enviar" no celular. Quem receber usa "Colar texto do save" ou abre o arquivo .json.</p>`,
  (a)=>{if(a==='copiar'){const ta=s.querySelector('textarea');copiarTexto(txt,ta).then(ok=>toast(ok?'Save copiado!':'Selecione o texto e copie manualmente.'))}
   if(a==='enviar')enviarSave(txt).then(ok=>{if(!ok)toast('Não deu para enviar daqui. Copie o texto e cole numa mensagem.',4000)})},()=>telaSave(voltar));
}
function telaColar(voltar,msg){
 const s=painel('Colar save',`${msg?`<p class="aviso">${msg}</p>`:''}<p class="sm">Cole aqui o texto do save:</p><textarea class="savetxt" placeholder="{&quot;formato&quot;:&quot;da-semente-a-muda&quot;, …}"></textarea><div class="row"><button class="y" data-p="ler">Carregar este save</button></div>`,
  (a)=>{if(a!=='ler')return;const t=s.querySelector('textarea').value;if(!t.trim())return toast('Cole o texto do save primeiro.');
   try{confirmarCarregar(lerTextoSave(t),voltar,'Carregar save colado')}catch(e){telaColar(voltar,e.message)}},()=>telaSave(voltar));
 setTimeout(()=>{const ta=s.querySelector('textarea');ta&&ta.focus()},50);
}
function escolherArquivo(voltar){
 const inp=document.createElement('input');inp.type='file';inp.accept='.json,application/json,text/plain';inp.style.display='none';document.body.appendChild(inp);
 inp.onchange=()=>{const f=inp.files&&inp.files[0];inp.remove();if(!f)return;
  if(f.size>5e6)return telaSave(voltar,'Arquivo grande demais para ser um save.');
  const r=new FileReader();r.onload=()=>{try{confirmarCarregar(lerTextoSave(r.result),voltar,'Carregar save do arquivo')}catch(e){telaSave(voltar,e.message)}};
  r.onerror=()=>telaSave(voltar,'Não consegui ler o arquivo.');r.readAsText(f)};
 inp.click();
}
function confirmarCarregar(dados,voltar,titulo){
 if(dados.fim)return telaSave(voltar,'Este save é de um viveiro que já faliu, não dá para continuar.');
 painel(titulo,`<p>Carregar este viveiro?</p><p><b>${resumoTxt(dados)}</b></p>${G?`<p class="sm dim">O jogo atual (${resumoTxt(G)}) vira a cópia de segurança, então dá para voltar atrás.</p>`:''}<div class="row"><button class="y big" data-p="sim">Carregar</button><button data-p="nao">Cancelar</button></div>`,
  (a)=>{if(a==='nao')return telaSave(voltar);if(a==='sim'){if(G)guardarComoBackup(G);retomarJogo(dados);salvar();toast('Save carregado! Bom trabalho no viveiro.',3500)}},()=>telaSave(voltar));
}
