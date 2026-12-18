// Barra de acessibilidade comum: aumentar/diminuir texto e alto contraste (guarda a escolha no navegador)
(function(){
  function get(k,d){try{return localStorage.getItem(k)||d}catch(e){return d}}
  function set(k,v){try{localStorage.setItem(k,v)}catch(e){}}
  var fs=parseInt(get('solum_fs','18'),10);
  function aplicar(){document.documentElement.style.setProperty('--fs',fs+'px');
    if(get('solum_contraste','0')==='1')document.body.classList.add('contraste');else document.body.classList.remove('contraste');}
  window.SolumAcess={
    mais:function(){fs=Math.min(28,fs+2);set('solum_fs',fs);aplicar();},
    menos:function(){fs=Math.max(14,fs-2);set('solum_fs',fs);aplicar();},
    contraste:function(){set('solum_contraste',get('solum_contraste','0')==='1'?'0':'1');aplicar();}
  };
  document.addEventListener('DOMContentLoaded',aplicar);
})();
