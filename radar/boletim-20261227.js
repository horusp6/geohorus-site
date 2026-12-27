/* Inscrição na newsletter semanal (boletim.html em português, newsletter.html em inglês).
   Manda para /api/boletim/inscrever, no próprio site (Worker geohorus-alertas, alertas/boletim.js). */
'use strict';
(() => {
  const SITEKEY = '0x4AAAAAAHBnPjrpMKTsu2y_'; // chave PÚBLICA do Turnstile, a mesma do alerta de editais
  const en = document.documentElement.lang === 'en';
  const $ = (id) => document.getElementById(id);
  const L = (pt, ing) => (en ? ing : pt);
  const form = $('bo-form');
  let token = ''; let widget = null;
  const diz = (txt, cls = '') => { $('bo-msg').className = cls; $('bo-msg').textContent = txt; };

  const sc = document.createElement('script');
  sc.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
  sc.async = true;
  sc.onload = () => {
    widget = window.turnstile.render('#bo-ts', { sitekey: SITEKEY, language: en ? 'en' : 'pt-br', callback: (v) => { token = v; }, 'expired-callback': () => { token = ''; } });
  };
  sc.onerror = () => diz(L('Não consegui carregar a verificação anti-robô. Confira a internet e recarregue a página.', 'The anti-robot check did not load. Check your connection and reload the page.'), 'ruim');
  document.head.append(sc);

  form.addEventListener('submit', async (ev) => {
    ev.preventDefault();
    const email = $('bo-email').value.trim();
    const temas = [...form.querySelectorAll('input[name="tema"]:checked')].map((c) => c.value);
    if (!temas.length) return diz(L('Marque pelo menos um assunto.', 'Tick at least one topic.'), 'ruim');
    if (!/^[^\s@<>"']+@[^\s@<>"']+\.[a-z]{2,}$/i.test(email)) return diz(L('Confira o e-mail digitado.', 'Please check the email address.'), 'ruim');
    if (!$('bo-ok').checked) return diz(L('Marque a caixa de aceite para receber.', 'Please tick the consent box first.'), 'ruim');
    if (!token) return diz(L('Espere a verificação anti-robô terminar e tente de novo.', 'Wait for the anti-robot check to finish and try again.'), 'ruim');
    $('bo-btn').disabled = true;
    diz(L('Enviando…', 'Sending…'));
    const falhou = L('Não deu certo agora. Tente de novo daqui a pouco ou escreva para paulo@geohorus.com.', 'That did not work. Try again in a moment or write to paulo@geohorus.com.');
    try {
      const r = await fetch('/api/boletim/inscrever', { method: 'POST', credentials: 'omit', headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ email, lingua: en ? 'en' : 'pt', temas, aceite: true, turnstile: token }) });
      const d = await r.json().catch(() => ({}));
      if (r.ok && d.ok) { form.reset(); diz(d.msg, 'bom'); } else diz(d.erro || falhou, 'ruim');
    } catch {
      diz(falhou, 'ruim');
    } finally {
      $('bo-btn').disabled = false;
      token = '';
      if (widget !== null) window.turnstile.reset(widget);
    }
  });
})();
