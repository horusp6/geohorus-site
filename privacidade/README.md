# Privacidade e cookies (geohorus.com/privacidade/)

- `index.html`: política de privacidade do site (LGPD), versão de 15/12/2026.
- `cookies.js`: banner de cookies. A tag do Google Ads (`AW-18598076208`) só é carregada depois do "Aceitar". Escolha guardada por 12 meses no `localStorage` (`gh_cookies`). Qualquer elemento com `data-gh-cookies` reabre o banner.

## O que muda no Worker da Cloudflare (a página inicial fica dentro dele, não neste repositório)

1. **Rota nova:** servir `/privacidade/` deste repositório, igual a `/radar/` e `/mapa-editais/` (html com cache curto, js com `?v=`).
2. **Cabeça da página inicial:** trocar

   ```html
   <script async src="https://www.googletagmanager.com/gtag/js?id=AW-18598076208"></script>
   <script>
   window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}
   gtag('js',new Date());gtag('config','AW-18598076208');
   ```

   por

   ```html
   <script src="/privacidade/cookies.js?v=1"></script>
   <script>
   ```

   O resto do script (origem da visita e conversão no clique de WhatsApp, e-mail ou telefone) fica igual: sem aceite, `gtag()` só enfileira e nada sai do navegador.
3. **Rodapé da página inicial:** acrescentar os links
   `<a href="/privacidade/">Privacidade e cookies</a>` e `<a href="#" data-gh-cookies>Preferências de cookies</a>`.

Para voltar: restaurar a versão anterior do Worker no painel da Cloudflare (Deployments) e apagar a rota `/privacidade/`.

## Pendente
- CNPJ e nome empresarial no rodapé e nesta página quando a GEO HORUS virar ME (Decreto 7.962/2013, art. 2º, para quando houver venda pelo site).
