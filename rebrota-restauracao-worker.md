# Rota /rebrota-restauracao/ no Worker geohorus-site (Cloudflare)

Colar no painel (Workers & Pages > geohorus-site > Edit code), **partindo sempre da versão "Latest"**, só pelo Predator.
Anote a versão anterior para poder voltar (Deployments > Rollback). A rota usa `REB_TIPOS` e `REB_CSP`, que já existem no Worker
por causa do Rebrota (`rebrota-worker.md`). Não mude nada nelas.

## 1. No começo do `fetch`, logo depois das duas linhas do `/rebrota/`
```js
if (u.pathname === '/rebrota-restauracao') return Response.redirect(u.origin + '/rebrota-restauracao/', 301);
if (u.pathname.startsWith('/rebrota-restauracao/')) return rebrotaRestauracao(u);
```

## 2. No fim do arquivo
```js
// Rebrota Restauração Ecológica (jogo): serve a pasta rebrota-restauracao/ da main. Nada de .md.
async function rebrotaRestauracao(url) {
  let p = url.pathname.slice('/rebrota-restauracao/'.length);
  if (p === '' || p.endsWith('/')) p += 'index.html';
  if (!/^[a-z0-9._\-\/]+$/i.test(p) || p.includes('..') || p.length > 120) return new Response('Não encontrado', { status: 404 });
  const ext = (p.split('.').pop() || '').toLowerCase();
  const tipo = ext === 'webp' ? 'image/webp' : REB_TIPOS[ext];
  if (!tipo) return new Response('Não encontrado', { status: 404 });
  const curto = ['html', 'js', 'css'].includes(ext); // muda a cada versão: cache de 5 min
  const r = await fetch('https://raw.githubusercontent.com/horusp6/geohorus-site/main/rebrota-restauracao/' + p + '?c=1',
    { cf: { cacheTtl: curto ? 300 : 3600, cacheEverything: true } });
  if (!r.ok) return new Response('Não encontrado', { status: 404 });
  return new Response(r.body, { status: 200, headers: { 'content-type': tipo, 'cache-control': curto ? 'public, max-age=300' : 'public, max-age=3600',
    'x-content-type-options': 'nosniff', 'referrer-policy': 'strict-origin-when-cross-origin',
    'permissions-policy': 'camera=(), microphone=(), geolocation=()', 'content-security-policy': REB_CSP } });
}
```

## 3. A partir da versão 0.4.0 (área real)
O jogo lê satélite e mapas direto do navegador. **Hoje não precisa mudar o Worker**: em 27/12/2026 a política que chega ao navegador
(`frame-ancestors 'self'; base-uri 'self'; object-src 'none'; upgrade-insecure-requests`) não limita `connect-src`, e a leitura foi testada com ela.
Se um dia a política voltar a ser a `REB_CSP` do Worker (`connect-src 'self'`), a área real para de carregar. Aí esta rota precisa de:
```js
const RR_CSP = REB_CSP.replace(/connect-src [^;]*/, "connect-src 'self' https://planetarycomputer.microsoft.com https://geoservicos.ibge.gov.br https://power.larc.nasa.gov");
```
E, dentro de `rebrotaRestauracao`, trocar `'content-security-policy': REB_CSP` por `'content-security-policy': RR_CSP`.
Se `REB_CSP` for declarada depois desta linha, o Worker dá erro ao salvar: ponha `RR_CSP` logo abaixo dela.

## Conferência depois de publicar
- `/rebrota-restauracao/` abre com o título "Rebrota Restauração Ecológica", os ícones do menu aparecem e o botão "1 mês" faz o mês andar.
- `/rebrota-restauracao/img/atlas.webp` vem com `content-type: image/webp`; `/rebrota-restauracao/LEIA-ME-site.md` dá 404.
- "Trazer uma área real": um exemplo abre, e um KML de teste termina a leitura em até 1 minuto (confere a CSP).
- `/`, `/rebrota/`, `/radar/` e `/mapa-editais/` continuam iguais. Se algo quebrar: Rollback.
