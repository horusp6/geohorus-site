/* letra.js (1.12.1): letras próprias do jogo.
   Rebrota Texto (painéis) e Rebrota Placa (placas, números, HUD e tudo que é escrito no canvas) são desenhadas ponto a ponto
   em ferramentas/fonte/glifos.py e embutidas em css/fontes.css por ferramentas/fonte/gerar-fontes.py.
   "Letra: clássica" na aba Jogo volta para Pixelify Sans e Silkscreen (localStorage viveiro-letra). */
const LETRA={on:true};
try{LETRA.on=localStorage.getItem('viveiro-letra')!=='classica'}catch(e){}
function letraAplica(){document.documentElement.classList.toggle('letraclassica',!LETRA.on)}
// canvas: o código antigo escreve "Npx Silkscreen"; com a letra nova, troca pela Rebrota Placa
(function(){const P=CanvasRenderingContext2D.prototype,d=Object.getOwnPropertyDescriptor(P,'font');if(!d||!d.set)return;
 Object.defineProperty(P,'font',{configurable:true,enumerable:d.enumerable,get:d.get,
  set(v){if(LETRA.on&&typeof v==='string'&&v.indexOf('Silkscreen')>=0)v=v.replace(/Silkscreen/g,'"Rebrota Placa"');d.set.call(this,v)}})})();
(function(){const st=document.createElement('style');
 st.textContent='html.letraclassica{--ui:"Pixelify Sans","Trebuchet MS",system-ui,sans-serif;--px:"Silkscreen","Courier New",monospace}';
 document.head.appendChild(st);letraAplica();
 // o canvas só usa a letra depois que ela carrega: carrega as duas e refaz o fundo (as placas ficam guardadas nele)
 if(document.fonts&&document.fonts.load)Promise.all(['8px "Rebrota Placa"','14px "Rebrota Texto"','bold 14px "Rebrota Texto"','8px Silkscreen'].map(f=>document.fonts.load(f).catch(()=>0)))
  .then(()=>{try{if(G&&scene)buildBg()}catch(e){}})})();
function mudarLetra(on){LETRA.on=!!on;letraAplica();try{if(on)localStorage.removeItem('viveiro-letra');else localStorage.setItem('viveiro-letra','classica')}catch(e){}
 if(typeof OUT==='object'&&OUT)for(const k in OUT)delete OUT[k];// desenhos guardados com texto
 try{if(G&&scene)buildBg()}catch(e){}}
{const j0=GT.jogo;GT.jogo=()=>j0()+`<h3>Letra</h3><p class="sm">Rebrota: letras desenhadas para o jogo, com todos os acentos. Clássica: as letras das versões anteriores.</p>
 <div class="row"><button data-jogo="letra:1" class="${LETRA.on?'y':''}">Rebrota</button><button data-jogo="letra:0" class="${LETRA.on?'':'y'}">Clássica</button></div>`}
{const a0=acaoJogo;acaoJogo=function(a){if(typeof a==='string'&&a.startsWith('letra:')){mudarLetra(a.slice(6)==='1');toast('Letra: '+(LETRA.on?'Rebrota':'clássica'),2000);return abrirGestao()}return a0(a)}}
