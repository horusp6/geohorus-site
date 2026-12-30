# Rota /rebrota/ no Worker geohorus-site (Cloudflare)

O Worker não está neste repositório: este trecho é colado no painel da Cloudflare (Workers & Pages >
geohorus-site > Edit code), **partindo sempre da versão "Latest"**, só pelo Predator e com o OK do Paulo.
Anote a versão anterior do Worker para poder voltar (Deployments > Rollback).

## 1. No começo do `fetch`, antes das outras rotas e antes da página inicial
No Worker atual a URL do pedido se chama `u` (não `url`). Conferido no Predator em 24/12/2026: com `url` o site inteiro dava erro.
O segundo argumento é o pedido (na 1.15.0 a rota passou a ler o cabeçalho Range): use o nome que o `fetch` do Worker dá a ele (no Worker atual é `req`).
```js
if (u.pathname === '/rebrota') return Response.redirect(u.origin + '/rebrota/', 301);
if (u.pathname.startsWith('/rebrota/')) return rebrota(u, req);
```

## 2. No fim do arquivo
```js
// Rebrota (jogo): serve a pasta rebrota/ da main. Só os tipos de arquivo do jogo; nada de .md.
const REB_TIPOS = { html: 'text/html; charset=utf-8', js: 'text/javascript; charset=utf-8', css: 'text/css; charset=utf-8',
  png: 'image/png', json: 'application/json; charset=utf-8', webmanifest: 'application/manifest+json',
  ttf: 'font/ttf', mp3: 'audio/mpeg', txt: 'text/plain; charset=utf-8' };
const REB_CSP = "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; " +
  "font-src 'self' data:; media-src 'self' data: blob:; connect-src 'self'; worker-src 'self'; manifest-src 'self'; " +
  "frame-ancestors 'self'; base-uri 'self'; form-action 'self'; object-src 'none'";
async function rebrota(url, req) {
  let p = url.pathname.slice('/rebrota/'.length);
  if (p === '' || p.endsWith('/')) p += 'index.html';
  if (!/^[a-z0-9._\-\/]+$/i.test(p) || p.includes('..') || p.length > 120) return new Response('Não encontrado', { status: 404 });
  const ext = (p.split('.').pop() || '').toLowerCase();
  const tipo = REB_TIPOS[ext];
  if (!tipo) return new Response('Não encontrado', { status: 404 });
  const curto = ['html', 'js', 'css', 'webmanifest', 'json'].includes(ext); // muda a cada versão: cache de 5 min
  const r = await fetch('https://raw.githubusercontent.com/horusp6/geohorus-site/main/rebrota/' + p + '?c=1',
    { cf: { cacheTtl: curto ? 300 : 3600, cacheEverything: true } });
  if (!r.ok) return new Response('Não encontrado', { status: 404 });
  const h = new Headers({ 'content-type': tipo, 'cache-control': curto ? 'public, max-age=300' : 'public, max-age=3600',
    'x-content-type-options': 'nosniff', 'referrer-policy': 'strict-origin-when-cross-origin',
    'permissions-policy': 'camera=(), microphone=(), geolocation=()', 'content-security-policy': REB_CSP });
  if (p === 'sw.js') { h.set('cache-control', 'no-cache'); h.set('service-worker-allowed', '/rebrota/'); }
  if (ext !== 'mp3') return new Response(r.body, { status: 200, headers: h });
  // Música: o iPhone só toca se o servidor responder em partes (206). Cada arquivo tem menos de 2 MB.
  h.set('accept-ranges', 'bytes');
  const dados = await r.arrayBuffer(), total = dados.byteLength;
  const m = /^bytes=(\d*)-(\d*)$/.exec((req && req.headers.get('range')) || '');
  if (!m || (m[1] === '' && m[2] === '')) return new Response(dados, { status: 200, headers: h });
  const ini = m[1] === '' ? Math.max(0, total - Number(m[2])) : Number(m[1]);
  const fim = m[1] === '' || m[2] === '' ? total - 1 : Math.min(Number(m[2]), total - 1);
  if (ini > fim || ini >= total) return new Response(null, { status: 416, headers: { 'content-range': 'bytes */' + total } });
  h.set('content-range', 'bytes ' + ini + '-' + fim + '/' + total);
  return new Response(dados.slice(ini, fim + 1), { status: 206, headers: h });
}
```

## Conferência depois de publicar
- `https://geohorus.com/rebrota/` abre o título com "versão 1.17.1" (computador e celular deitado).
- `https://geohorus.com/rebrota/LEIA-ME-site.md` dá 404 (a rota não serve .md).
- `https://geohorus.com/rebrota/js/jogo.js` vem com `content-type: text/javascript`.
- `curl -s -o /dev/null -D - -H 'Range: bytes=0-99' https://geohorus.com/rebrota/musicas/tema.mp3` dá `206`, `audio/mpeg` e `content-range: bytes 0-99/...`.
- Fora do ar de novo: Rollback para a versão anotada.

Testado na nuvem em 24/12/2026 com essa CSP (Chromium, 1280×760): o jogo abre, cria personagem e entra no viveiro sem erro de CSP.

25/12/2026: rota com mp3 e Range testada na nuvem com o jogo 1.15.0 (Chromium, computador e celular).
