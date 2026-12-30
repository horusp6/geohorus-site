# Página 404, termos, obrigado e curso do CAR no Worker (30/12/2026)

O Worker `geohorus-site` da Cloudflare **não está neste repositório**. Este arquivo guarda o que foi
mudado nele para o site usar as páginas das pastas `pagina-404/`, `termos/`, `obrigado/` e `curso-car/`.
Depois disso, para mudar uma dessas páginas basta mudar o arquivo aqui e mesclar na `main`
(entra no ar em cerca de 5 minutos).

São 4 trocas no `worker.js`, com Localizar e substituir.

## 1. Início do Worker
Localizar: `export default { async fetch(req, env) {`

Substituir por:

```js
const PAGINAS = 'https://raw.githubusercontent.com/horusp6/geohorus-site/main/'; async function pagina(pasta, status = 200, reserva = '') { let r = null; try { r = await fetch(PAGINAS + pasta + '/index.html', { cf: { cacheTtl: 300, cacheEverything: true } }); } catch (e) {} const ok = r && r.ok; const corpo = ok ? r.body : reserva; return new Response(corpo || 'Página indisponível no momento.', { status: ok || reserva ? status : 502, headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': status === 200 && ok ? 'public, max-age=300' : 'no-store' } }); } export default { async fetch(req, env) { const resp = await SITE.rotas(req, env); return resp.status === 404 && (req.headers.get('accept') || '').includes('text/html') ? pagina('pagina-404', 404, '<!doctype html><meta charset=utf-8><title>Página não encontrada</title><p>Página não encontrada. <a href=/>Ir para a página inicial</a></p>') : resp; } }; const SITE = { async rotas(req, env) {
```

## 2. Rotas novas, logo antes da linha do `www`
Localizar: `if (u.hostname === 'www.geohorus.com')`

Substituir por:

```js
if (u.hostname !== 'www.geohorus.com') { const pg = u.pathname.replace(/^\/|\/$/g, ''); if (pg === 'curso-car') return pagina('curso-car', 200, CURSO); if (pg === 'termos' || pg === 'obrigado') return u.pathname.endsWith('/') ? pagina(pg) : Response.redirect('https://geohorus.com/' + pg + '/', 301); } if (u.hostname === 'www.geohorus.com')
```

## 3. Endereço que não existe deixa de abrir a página inicial
Localizar: `return new Response(HTML, { headers`

Substituir por:

```js
if (u.pathname !== '/' && u.pathname !== '/index.html') return new Response('Não encontrado', { status: 404 }); return new Response(HTML, { headers
```

## 4. Link dos termos no rodapé da página inicial
Localizar: `Privacidade e cookies</a>`

Substituir por: `Privacidade e cookies</a> · <a href='/termos/'>Termos de uso</a>`

## Para voltar
Cloudflare > Workers & Pages > geohorus-site > Deployments > versão `68a6d928` > Rollback.
