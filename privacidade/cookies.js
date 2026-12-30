/* Banner de cookies da GEO HORUS (LGPD + Guia de cookies da ANPD).
 * Regra única: a tag do Google Ads só é carregada DEPOIS que a pessoa clica em "Aceitar".
 *
 * Como usar numa página: <script src="/privacidade/cookies.js?v=1"></script> no <head>,
 * ANTES de qualquer script que chame gtag(). Enquanto não houver aceite, gtag() só guarda
 * os pedidos numa fila local (dataLayer) e nada sai do navegador.
 *
 * A escolha fica no localStorage ("gh_cookies"), vale 12 meses e pode ser mudada a qualquer
 * hora pelo link "Preferências de cookies" (chama ghCookies.abrir()).
 */
(function () {
  'use strict';

  var TAG_ADS = 'AW-18598076208';           // conta do Google Ads do site
  var CHAVE = 'gh_cookies';                 // onde a escolha fica guardada
  var VALIDADE = 365 * 24 * 3600 * 1000;    // pede de novo depois de 12 meses
  var carregou = false;

  // 1) gtag "de mentira" + consentimento negado por padrão (Consent Mode v2 do Google).
  window.dataLayer = window.dataLayer || [];
  if (typeof window.gtag !== 'function') {
    window.gtag = function () { window.dataLayer.push(arguments); };
  }
  gtag('consent', 'default', {
    ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied',
    analytics_storage: 'denied'
  });

  // 2) Ler e gravar a escolha (se o navegador bloquear o localStorage, trata como "sem escolha").
  function lerEscolha() {
    try {
      var r = JSON.parse(localStorage.getItem(CHAVE) || 'null');
      if (r && (r.v === 'sim' || r.v === 'nao') && Date.now() - r.d < VALIDADE) return r.v;
    } catch (e) {}
    return null;
  }
  function gravar(v) {
    try { localStorage.setItem(CHAVE, JSON.stringify({ v: v, d: Date.now() })); } catch (e) {}
  }

  // 3) Só aqui o script do Google é baixado.
  function ligarAnuncios() {
    gtag('consent', 'update', { ad_storage: 'granted', ad_user_data: 'granted', ad_personalization: 'denied' });
    if (carregou) return;
    carregou = true;
    var s = document.createElement('script');
    s.async = true;
    s.src = 'https://www.googletagmanager.com/gtag/js?id=' + TAG_ADS;
    document.head.appendChild(s);
    gtag('js', new Date());
    gtag('config', TAG_ADS);
  }

  // 4) O banner. Os dois botões têm o mesmo tamanho e destaque (recusar tem que ser tão fácil quanto aceitar).
  var css =
    '#gh-ck{position:fixed;left:16px;right:16px;bottom:16px;z-index:2147483000;max-width:560px;margin:0 auto;' +
    'background:#0f2a30;color:#e9f1ef;border:1px solid rgba(150,225,205,.35);border-radius:14px;' +
    'box-shadow:0 10px 30px rgba(0,0,0,.35);padding:16px 18px;font:14px/1.5 Inter,system-ui,Segoe UI,Arial,sans-serif}' +
    '#gh-ck p{margin:0 0 12px}#gh-ck a{color:#96e1cd;text-decoration:underline}' +
    '#gh-ck .b{display:flex;gap:10px;flex-wrap:wrap}' +
    '#gh-ck button{flex:1 1 140px;font:600 14px Inter,system-ui,Arial,sans-serif;padding:10px 14px;border-radius:10px;cursor:pointer;' +
    'border:1px solid #96e1cd;background:transparent;color:#e9f1ef}' +
    /* no celular o aviso fica no alto: embaixo ele cobria o "Pedir orçamento" e o WhatsApp */
    '@media (max-width:700px){#gh-ck{top:8px;bottom:auto;left:8px;right:8px;padding:12px 14px;font-size:13px;line-height:1.4}#gh-ck p{margin:0 0 10px}#gh-ck button{padding:9px 12px}}' +
    '@media (min-width:1000px){#gh-ck{left:auto;right:100px;margin:0;width:560px}}' +
    '#gh-ck button:hover,#gh-ck button:focus-visible{background:#96e1cd;color:#07161a;outline:none}';

  function abrir() {
    if (document.getElementById('gh-ck')) return;
    if (!document.getElementById('gh-ck-css')) {
      var st = document.createElement('style'); st.id = 'gh-ck-css'; st.textContent = css;
      document.head.appendChild(st);
    }
    var d = document.createElement('div');
    d.id = 'gh-ck';
    d.setAttribute('role', 'dialog');
    d.setAttribute('aria-label', 'Cookies');
    d.innerHTML =
      '<p>Usamos cookies do Google Ads só para saber se nossos anúncios trazem contatos. ' +
      'Nada disso é ligado sem o seu aceite, e o site funciona igual se você recusar. ' +
      '<a href="/privacidade/">Saiba mais</a></p>' +
      '<div class="b"><button type="button" data-v="nao">Recusar</button>' +
      '<button type="button" data-v="sim">Aceitar</button></div>';
    d.addEventListener('click', function (e) {
      var v = e.target && e.target.getAttribute && e.target.getAttribute('data-v');
      if (!v) return;
      var antes = lerEscolha();
      gravar(v);
      d.parentNode.removeChild(d);
      if (v === 'sim') ligarAnuncios();
      // Quem tinha aceitado e agora recusou: recarrega para tirar o script do Google da página.
      else if (antes === 'sim' || carregou) location.reload();
      atualizarStatus();
    });
    (document.body || document.documentElement).appendChild(d);
  }

  // Texto de estado na página de privacidade (elemento com id="gh-ck-status", se existir).
  function atualizarStatus() {
    var el = document.getElementById('gh-ck-status');
    if (!el) return;
    var v = lerEscolha();
    el.textContent = v === 'sim' ? 'Você aceitou os cookies de anúncio.'
      : v === 'nao' ? 'Você recusou os cookies de anúncio.'
      : 'Você ainda não escolheu.';
  }

  window.ghCookies = { abrir: abrir, escolha: lerEscolha };

  // Qualquer link ou botão com o atributo data-gh-cookies reabre o banner (ex.: "Preferências de cookies" no rodapé).
  document.addEventListener('click', function (e) {
    var a = e.target && e.target.closest && e.target.closest('[data-gh-cookies]');
    if (!a) return;
    e.preventDefault();
    abrir();
  });

  // 5) Ao abrir a página: aceitou antes → liga; recusou → nada; sem escolha → mostra o banner.
  var atual = lerEscolha();
  if (atual === 'sim') ligarAnuncios();
  function aoCarregar() {
    if (lerEscolha() === null) abrir();
    atualizarStatus();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', aoCarregar);
  else aoCarregar();
})();
