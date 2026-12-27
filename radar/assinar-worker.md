> **APOSENTADO em 27/12/2026.** A caixa quinzenal virou a newsletter semanal (`boletim.html` e `newsletter.html`), com confirmação
> e envio pelo Worker `geohorus-alertas`. Ver `../alertas/README.md`. A rota `/api/assinar` e o KV podem ser apagados depois de conferir que o KV segue vazio.

# Caixa "Receba a lista no e-mail" (19/12/2026)

A caixa fica em `radar/cursos.html` (e pode ir para outras páginas). Ela manda um POST para
`/api/assinar` no próprio geohorus.com. Quem responde é o Worker `geohorus-site` da Cloudflare,
que **não está neste repositório**. Por isso o passo a passo abaixo é feito no painel da Cloudflare,
só depois do "pode publicar" do Paulo.

## 1. Criar o lugar onde os e-mails ficam (KV)
Painel da Cloudflare > Storage & Databases > KV > Create namespace: `geohorus-assinantes`.
Depois: Workers & Pages > geohorus-site > Settings > Bindings > Add > KV namespace,
nome da variável `ASSINANTES`, namespace `geohorus-assinantes`. Plano grátis basta
(1.000 gravações por dia).

## 2. Código para colar no worker.js
No começo do `fetch(request, env)`, antes das outras rotas:

```js
if (url.pathname === '/api/assinar') return assinar(request, env);
```

E a função, no fim do arquivo:

```js
// Lista de e-mail da GEO HORUS. Guarda só e-mail, áreas, origem, data e país (do cabeçalho da Cloudflare).
const AREAS_OK = ['agronomia','zootecnia','florestal','ambiental','biologia','agua','civil','geo','riscos','clima','dados','gestao'];
async function assinar(request, env) {
  const json = (o, status = 200) => new Response(JSON.stringify(o), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });
  if (request.method !== 'POST') return json({ ok: false }, 405);
  const origem = request.headers.get('origin') || '';
  if (origem && !/^https:\/\/(www\.)?geohorus\.com$/.test(origem)) return json({ ok: false }, 403);
  if (!env.ASSINANTES) return json({ ok: false }, 503);
  let d;
  try { d = await request.json(); } catch (e) { return json({ ok: false }, 400); }
  if (d && d.site) return json({ ok: true }); // armadilha de robô: campo escondido preenchido
  const email = String((d && d.email) || '').trim().toLowerCase();
  if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return json({ ok: false }, 400);
  // no máximo 5 pedidos por hora do mesmo IP (guarda só um resumo do IP, por 1 hora)
  const ip = request.headers.get('cf-connecting-ip') || '';
  const h = Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(ip)))).slice(0, 8).map((b) => b.toString(16).padStart(2, '0')).join('');
  const n = Number(await env.ASSINANTES.get('ip:' + h)) || 0;
  if (n >= 5) return json({ ok: false }, 429);
  await env.ASSINANTES.put('ip:' + h, String(n + 1), { expirationTtl: 3600 });
  const areas = Array.isArray(d.areas) ? d.areas.filter((a) => AREAS_OK.includes(a)).slice(0, 12) : [];
  const chave = 'e:' + email;
  const antes = JSON.parse((await env.ASSINANTES.get(chave)) || 'null');
  const reg = {
    email,
    areas: Array.from(new Set([...(antes ? antes.areas : []), ...areas])),
    origem: String(d.origem || '').slice(0, 30),
    desde: antes ? antes.desde : new Date().toISOString(),
    atualizado: new Date().toISOString(),
    pais: (request.cf && request.cf.country) || '',
  };
  await env.ASSINANTES.put(chave, JSON.stringify(reg));
  return json({ ok: true });
}
```

## 3. Conferir
Em geohorus.com/radar/cursos.html, mandar um e-mail de teste. No painel: KV > geohorus-assinantes
deve mostrar a chave `e:<email>`. Apagar a chave de teste depois.

## 4. Ver a lista e mandar a edição
- Os e-mails ficam nas chaves que começam com `e:`. Para exportar, abrir o KV no painel (ou pela API
  com o mesmo método do contador do Radar) e juntar num CSV. Nunca pôr a lista neste repositório (é público).
- Envio da edição quinzenal: enquanto a lista for pequena, mandar de paulo@geohorus.com com os
  destinatários em **Cco**. Quando passar de ~50 pessoas, usar um serviço de envio com link de
  descadastro automático (ex.: Brevo grátis, 300 e-mails por dia) e atualizar a página de privacidade.
- Pedido de saída: apagar a chave `e:<email>` em até 5 dias úteis (prometido na política).

## Para voltar
Apagar a rota `/api/assinar` do worker. A caixa da página mostra "Não deu para gravar agora".
