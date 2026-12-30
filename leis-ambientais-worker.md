# Rota /leis-ambientais/ no Worker geohorus-site (Cloudflare)

Mapa mental e estudo das leis ambientais (`/leis-ambientais/`). Desde 30/12/2026 liberado para o Google (Paulo autorizou): sem `noindex` no HTML, no sitemap. No Worker, tirar `'x-robots-tag': 'noindex', ` da resposta.
Colar no painel (Workers & Pages > geohorus-site > Edit code), **partindo sempre da versão "Latest"**. Anote a versão anterior (Deployments > Rollback).
Só publicar a rota depois que a pasta estiver na `main` (o site guarda 404 por um tempo). A URL do pedido se chama `u` no Worker.

## 1. No começo do `fetch`, junto das outras rotas de pasta
```js
if (u.pathname === '/leis-ambientais') return Response.redirect(u.origin + '/leis-ambientais/', 301);
if (u.pathname.startsWith('/leis-ambientais/')) return leisAmbientais(u);
```

## 2. No fim do arquivo
```js
// Leis ambientais: serve a pasta leis-ambientais/ da main (index.html, app-AAAAMMDD.js, normas.json, conama.json, textos/*.json).
// _bruto/ e README.md não são servidos. O .js muda de nome a cada versão, então pode ficar 1 dia em cache.
const LEIS_TIPOS = { html: 'text/html; charset=utf-8', js: 'text/javascript; charset=utf-8', json: 'application/json; charset=utf-8' };
async function leisAmbientais(url) {
  let p = url.pathname.slice('/leis-ambientais/'.length);
  if (p === '') p = 'index.html';
  const ext = (p.split('.').pop() || '').toLowerCase(), tipo = LEIS_TIPOS[ext];
  if (!tipo || !/^(textos\/)?[A-Za-z0-9._\-]+$/.test(p) || p.includes('..') || p.length > 80) return new Response('Não encontrado', { status: 404 });
  const ttl = ext === 'js' ? 86400 : 300;
  const r = await fetch('https://raw.githubusercontent.com/horusp6/geohorus-site/main/leis-ambientais/' + p + '?c=1',
    { cf: { cacheTtlByStatus: { '200-299': ttl, '404': 0, '500-599': 0 }, cacheEverything: true } });
  if (!r.ok) return new Response('Não encontrado', { status: 404, headers: { 'cache-control': 'no-store' } });
  return new Response(r.body, { status: 200, headers: { 'content-type': tipo, 'cache-control': 'public, max-age=' + ttl,
    'x-content-type-options': 'nosniff', 'referrer-policy': 'strict-origin-when-cross-origin',
    'strict-transport-security': 'max-age=31536000', 'permissions-policy': 'camera=(), microphone=(), geolocation=()',
    'content-security-policy': "frame-ancestors 'self'" } });
}
```
Se `leisAmbientais` ou `LEIS_TIPOS` já existirem no Worker, pare: a rota já foi feita.

## Conferência depois de publicar
- `/leis-ambientais/` abre com a janela "Seu foco"; "Pular" mostra o mapa.
- Abrir a Lei 12.651/2012 na Árvore: o texto aparece artigo por artigo, com selos e "Ouvir".
- `/leis-ambientais/textos/F-052.json` abre (JSON). `/leis-ambientais/README.md` e `/leis-ambientais/_bruto/...` dão 404.
- `/`, `/radar/`, `/mapa-editais/`, `/baixar-dados/` continuam iguais.

Para voltar: apagar a pasta `leis-ambientais/` e a rota do Worker (ou Rollback).
