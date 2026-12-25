"use strict";
/* ---------- início ---------- */
// Coloca um jogo salvo (do navegador, de arquivo ou da cópia de segurança) para rodar.
function retomarJogo(dados){
 G=dados;G.equipe=G.equipe||{};OUT.clear();COM=[];garantir();
 if(G.cena==='mata')entrarCena('mata',1.2,14.6);else entrarCena(SCN[G.cena]?G.cena:'viveiro',G.px,G.py);
 fecharSheet();
}
// Título, criação de personagem, créditos e salvamento abrem sem jogo carregado (G vazio): a classe "semjogo" esconde
// os botões do jogo atrás do cartão (css/estilo.css). Eles voltam assim que um jogo começa ou continua.
let jogoNaTela=null;
function marcaJogo(){const v=!!G;if(v!==jogoNaTela){jogoNaTela=v;document.body.classList.toggle('semjogo',!v)}}
function telaInicio(){
 marcaJogo();paused=true;const sv=carregar();const s=document.getElementById('sheet');s.hidden=false;
 const temSave=sv&&!sv.fim;
 s.innerHTML=`<div class="box"><div class="bb telatit"><h1 class="title">Rebrota</h1><p class="sm dim lema">da semente à muda, da muda à mata</p>${TESTE?'<p class="aviso"><b>MODO TESTE</b>: dinheiro infinito, nível máximo e todas as áreas abertas. O save é separado do jogo normal.</p>':''}<p>Toque um viveiro de mudas nativas brasileiras: colete sementes na mata, beneficie, quebre a dormência, semeie, regue, repique, rustifique e venda. Comece sozinho e cresça até ter equipe e irrigação automática.</p>
 ${SV.recuperado?'<p class="aviso">O save principal estava danificado. Recuperamos a cópia de segurança.</p>':''}
 ${temSave?`<button class="big y" id="cont">Continuar (${fmt(sv.din)} reais, dia ${sv.dia+1})</button>`:''}
 <div class="modes"><button id="mN"><b>Novo jogo · Normal</b><span>R$ 500 para começar</span></button><button id="mD"><b>Novo jogo · Difícil</b><span>R$ 250, mais pragas, preços menores</span></button></div>
 <div class="row menu2"><button id="mSave">Salvamento</button><button id="mCred">Créditos</button><button id="mInst" ${PWA.prompt?'':'hidden'}>Instalar no aparelho</button></div>
 <p class="sm dim comotoque">Ande com o círculo à esquerda e use o botão A, à direita, para agir.</p><p class="sm dim comoteclas">Setas ou WASD para andar, Espaço para agir e G para a gestão.</p>
 <p class="sm dim rodape">Criado por Paulo Santos Neto, 2026 · versão ${VERSAO_JOGO}</p></div></div>`;
 s.onclick=e=>{const b=e.target.closest('button');if(!b)return;
  if(b.id==='cont')retomarJogo(sv);
  if(b.id==='mN'||b.id==='mD'){const modo=b.id==='mN'?'normal':'dificil';if(temSave)confirmarNovo(sv,modo);else if(TESTE)comecarNovo(modo);else telaCriacao(modo)}
  if(b.id==='mSave')telaSave(telaInicio);
  if(b.id==='mCred')telaCreditos(telaInicio);
  if(b.id==='mInst')instalarPWA();
 };
}
function comecarNovo(modo,perfil){novo(modo);if(perfil){G.nome=perfil.nome;G.viveiro=perfil.viveiro;G.look=Object.assign(G.look||{},perfil.look);G.logo=perfil.logo;OUT.clear()}if(TESTE){aplicarModoTeste();salvar();fecharSheet();toast('Modo teste: tudo aberto. Botões extras em Gestão → Jogo.',5000);return}salvar();intro(false)}
function confirmarNovo(sv,modo){
 painel('Novo jogo',`<p>Você já tem um viveiro salvo: <b>${resumoTxt(sv)}</b>.</p><p>Começar um novo jogo substitui esse save. Ele fica guardado como <b>cópia de segurança</b> (dá para restaurar em Salvamento), mas só uma cópia é mantida. Se quiser guardar para sempre, baixe o arquivo antes.</p>
 <div class="row"><button class="y" data-p="novo">Começar novo jogo</button><button data-p="baixar">Baixar o save antigo antes</button></div>`,
  a=>{if(a==='novo'){guardarComoBackup(sv);if(TESTE)comecarNovo(modo);else telaCriacao(modo)}
   if(a==='baixar'){const atual=G;G=sv;const ok=baixarSave();G=atual;toast(ok?'Save antigo baixado.':'Não deu para baixar aqui. Use Salvamento → Copiar como texto.',4000)}},telaInicio);
}

/* ---------- aba "Jogo" na gestão ---------- */
GT.jogo=()=>`<h3>Salvamento</h3><p class="sm">O jogo salva sozinho neste aparelho. Baixe uma cópia do save para levar o viveiro para outro aparelho ou para não perder o progresso.</p>
 <div class="row"><button class="y" data-jogo="baixar">${typeof semDownload==='function'&&semDownload()?'Exportar save (copiar ou enviar)':'Exportar save (baixar arquivo)'}</button><button data-jogo="save">Importar save e mais opções</button></div>
 <h3>Ajuda</h3><div class="row"><button data-tut="1">Ver o tutorial de novo</button></div>
 <h3>Sobre</h3><div class="row"><button data-jogo="creditos">Créditos</button>${PWA.prompt?'<button data-jogo="instalar">Instalar no aparelho</button>':''}<button data-jogo="inicio">Salvar e voltar à tela inicial</button></div>
 ${G.teste?`<h3>Ferramentas de teste</h3><div class="row">${[['dia','Passar 1 dia'],['semana','Passar 7 dias'],['energia','Encher energia'],['crescer','Mudas crescem'],['frutos',G.testeFrutos?'Frutos: normal':'Frutos em todas as árvores'],['pedidos','Gerar pedidos'],['gente','Trazer pessoas'],['nivel','Subir nível']].map(([k,t])=>`<button data-jogo="teste:${k}">${t}</button>`).join('')}</div>`:''}
 <p class="sm dim">Versão ${VERSAO_JOGO} · formato do save ${SAVE_VERSAO}</p>`;
function acaoJogo(a){
 const volta=()=>{gTab='jogo';abrirGestao()};
 if(a==='baixar'){if(baixarSave())toast('Save baixado. Guarde o arquivo num lugar seguro.',4000);else telaCopiar(volta,typeof semDownload==='function'&&semDownload()?'No link do claude.ai o navegador não deixa baixar arquivos. Copie o texto abaixo (ou use Enviar, no celular) e mande numa mensagem ou guarde num bloco de notas.':'Não deu para baixar o arquivo aqui. Copie o texto abaixo e guarde num bloco de notas.')}
 if(a==='save')telaSave(volta);
 if(a==='creditos')telaCreditos(volta);
 if(a==='prad')abrirPrad();
 if(a==='instalar')instalarPWA();
 if(a==='inicio'){salvar();G=null;telaInicio()}
 if(a.startsWith('teste:')&&G.teste)testeAcao(a.slice(6));
}

/* ---------- app instalável (PWA) ----------
   O service worker só funciona quando o jogo é aberto por um endereço http(s) (itch.io, GitHub Pages…).
   Abrindo o index.html direto do disco, o jogo funciona normalmente, só não fica instalável. */
const PWA={prompt:null};
addEventListener('beforeinstallprompt',e=>{e.preventDefault();PWA.prompt=e;const b=document.getElementById('mInst');if(b)b.hidden=false});
addEventListener('appinstalled',()=>{PWA.prompt=null;const b=document.getElementById('mInst');if(b)b.hidden=true;toast('Jogo instalado! Procure o ícone na tela inicial.')});
function instalarPWA(){if(!PWA.prompt)return toast('Use o menu do navegador: "Adicionar à tela inicial" ou "Instalar app".',5000);PWA.prompt.prompt();PWA.prompt.userChoice.finally(()=>{PWA.prompt=null;const b=document.getElementById('mInst');if(b)b.hidden=true})}
if('serviceWorker' in navigator&&/^https?:$/.test(location.protocol)){
 addEventListener('load',()=>{navigator.serviceWorker.register('sw.js').catch(()=>{})});
}

let lastT=performance.now();
function frame(now){marcaJogo();const dt=Math.min(.05,(now-lastT)/1000);lastT=now;update(dt);if(G&&G.nivelPend&&!paused&&!G.fim)mostrarNivel();draw(now/1000);if(Math.floor(now/250)!==Math.floor((now-dt*1000)/250))hud();requestAnimationFrame(frame)}
scene=SCN.viveiro;G=null;
(document.fonts?document.fonts.ready:Promise.resolve()).then(()=>{if(G)buildBg()});
telaInicio();
requestAnimationFrame(frame);
setInterval(()=>{if(G&&!G.fim)salvar()},5000);
