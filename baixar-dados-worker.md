# Rota /baixar-dados/ no Worker geohorus-site (Cloudflare)

Página de dados e mapas por área, em português (`/baixar-dados/`) e inglês (`/baixar-dados/en.html`). Lançamento (30/12/2026): sem `noindex` no HTML e no sitemap. No Worker, tirar `'x-robots-tag': 'noindex', ` da resposta de `baixarDados` (Edit code, partindo da versão Latest; anote a anterior para Rollback). Antes disso a página estava em teste: `noindex`, fora do sitemap e do menu.
Colar no painel (Workers & Pages > geohorus-site > Edit code), **partindo sempre da versão "Latest"**. Anote a versão anterior (Deployments > Rollback).
Só publicar a rota depois que a pasta estiver na `main` (o site guarda 404 por um tempo). A URL do pedido se chama `u` no Worker.

## 1. No começo do `fetch`, junto das outras rotas de pasta
```js
if (u.pathname === '/baixar-dados') return Response.redirect(u.origin + '/baixar-dados/', 301);
if (u.pathname.startsWith('/baixar-dados/')) return baixarDados(u);
```

## 2. No fim do arquivo
```js
// Dados e mapas por área: serve a pasta baixar-dados/ da main. A CSP completa vai no próprio html.
const BXD_TIPOS = { html: 'text/html; charset=utf-8', js: 'text/javascript; charset=utf-8', css: 'text/css; charset=utf-8', json: 'application/json; charset=utf-8' };
async function baixarDados(url) {
  let p = url.pathname.slice('/baixar-dados/'.length);
  if (p === '') p = 'index.html';
  const ext = (p.split('.').pop() || '').toLowerCase(), tipo = BXD_TIPOS[ext];
  if (!tipo || !/^(lib\/)?[a-z0-9._\-]+$/i.test(p) || p.includes('..') || p.length > 80) return new Response('Não encontrado', { status: 404 });
  // A versão (?v=...) entra na chave do cache, para a página nova nunca pegar arquivo velho.
  const v = (url.searchParams.get('v') || '').replace(/[^a-z0-9\-]/gi, '').slice(0, 24);
  const r = await fetch('https://raw.githubusercontent.com/horusp6/geohorus-site/main/baixar-dados/' + p + '?c=' + (v || '1'),
    { cf: { cacheTtlByStatus: { '200-299': v ? 86400 : 300, '404': 0, '500-599': 0 }, cacheEverything: true } });
  if (!r.ok) return new Response('Não encontrado', { status: 404, headers: { 'cache-control': 'no-store' } });
  return new Response(r.body, { status: 200, headers: { 'content-type': tipo, 'cache-control': v ? 'public, max-age=86400' : 'public, max-age=300',
    'x-content-type-options': 'nosniff', 'x-robots-tag': 'noindex', 'referrer-policy': 'strict-origin-when-cross-origin',
    'strict-transport-security': 'max-age=31536000', 'permissions-policy': 'camera=(), microphone=(), geolocation=()',
    'content-security-policy': "frame-ancestors 'self'" } });
}
```
Se `baixarDados` ou `BXD_TIPOS` já existirem no Worker, pare: a rota já foi feita.

## Conferência depois de publicar
- `/baixar-dados/` e `/baixar-dados/en.html` abrem; o mapa aparece; "Selecione um lugar" acha um município.
- `/baixar-dados/LEIAME.md` dá 404. `/`, `/radar/`, `/mapa-editais/`, `/rebrota/`, `/regeneracao/` e `/privacidade/` continuam iguais.

Para voltar: apagar a pasta `baixar-dados/` e a rota do Worker (ou Rollback).
