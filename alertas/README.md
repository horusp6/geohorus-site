# Alerta de editais por e-mail (grátis)

Serviço separado do site: um Worker da Cloudflare (`geohorus-alertas`) na rota
`geohorus.com/api/alertas/*`, com banco D1, verificação anti-robô Turnstile e envio pela API da Brevo.
Não mexe no Worker do site (`geohorus-site`).

## Como funciona

1. No mapa, a pessoa clica em **Me avise por e-mail**, escolhe estado, tipos de edital e quem vai propor,
   marca o aceite do aviso de privacidade e passa pelo Turnstile.
2. `POST /api/alertas/inscrever` grava o pedido (ainda não confirmado) e manda um e-mail com o link de confirmação.
3. `GET /api/alertas/confirmar?t=...` confirma. Sem confirmação, nada é enviado e o pedido some em 30 dias.
   Quem já é inscrito e pede de novo continua com os filtros atuais até confirmar os novos.
   Se a Brevo falhar, a resposta é 502 e a tela avisa que o e-mail não saiu.
4. Todo dia às 12h17 UTC (9h17 em Brasília) o cron lê `mapa-editais/editais.json` da main e manda, para quem está na vez:
   - plano grátis: no máximo 1 e-mail a cada 6,5 dias, com editais novos + prazos que acabam em até 10 dias;
   - planos pagos (fase 2): até 1 por dia, prazos em até 7 dias.
   Só manda se houver algo que combine com os filtros. Na primeira rodada marca todos os editais atuais como já vistos.
5. Todo e-mail tem link "parar de receber" e cabeçalho `List-Unsubscribe` de um clique. Sair = apagar a linha.

Limite: 280 envios por dia (a Brevo grátis dá 300/dia). Quem não couber fica para o dia seguinte.

## Contagem de uso do mapa (26/12/2026)

`POST /api/alertas/m` recebe do mapa `{e, o, uf, q, l}` e soma +1 na tabela `uso` (dia de Brasília, evento, origem, estado,
quem vai pedir, idioma). Não guarda IP, cookie nem e-mail: só totais. Eventos: `abrir` (1 por visita), `lista` (viu a lista
do resultado), `whats` (tocou em Mandar no WhatsApp), `link` (copiou ou compartilhou o link), `mapa` (foi da lista para o mapa),
`oficial` (abriu um edital oficial pela lista), `moldura` (copiou o código para outro site), `alerta_form` e `alerta_ok`.
A origem vem do `utm_source` do link (os links do botão de WhatsApp já levam `utm_source=whatsapp`) ou do site de onde a
pessoa veio. Para cada divulgação, use um link com `?utm_source=nome` (ex.: `al.html?utm_source=linkedin`).

Antes de publicar o worker.js com a contagem, rodar uma vez: `npx wrangler d1 execute geohorus-alertas --remote --file=migracao-2026-12-26.sql`.

Ver os números:
- pelo painel: `GET /api/alertas/numeros?dias=30` com a chave no cabeçalho `x-painel-chave` (nunca no endereço); só funciona se o segredo `PAINEL_CHAVE` existir.
  10 chaves erradas numa hora bloqueiam aquele IP por 1 hora
  (`npx wrangler secret put PAINEL_CHAVE`, um texto aleatório de 20+ letras; a página `geohorus.com/mapa-editais/numeros.html` pede a chave e mostra o funil, as origens, os estados e os dias; não aparece no Google);
- ou direto no banco: `npx wrangler d1 execute geohorus-alertas --remote --command "SELECT evento, origem, SUM(n) FROM uso WHERE dia >= '2027-01-05' GROUP BY 1,2 ORDER BY 3 DESC"`.

## Dados guardados (LGPD)

Só e-mail, filtros, datas e a versão do aviso aceito (`aceite_versao`). Nada de nome, telefone ou IP
(o limite anti-abuso guarda só o hash do IP e do e-mail por 1 dia). Base legal: consentimento.
O aviso de privacidade em `/privacidade/` precisa ganhar um parágrafo sobre o alerta antes de ligar.

## Publicar (só pelo Predator, com o OK do Paulo)

O Paulo cria as contas e cola as chaves; elas nunca entram no repositório nem no chat.

1. **Brevo** (FEITO 25/12/2026): conta grátis criada; subdomínio de envio `alertas.geohorus.com` autenticado
   (TXT `alertas` com o brevo-code e CNAMEs `brevo1._domainkey.alertas` e `brevo2._domainkey.alertas`, só DNS, no Cloudflare;
   o DMARC vem do `_dmarc.geohorus.com`). Remetente verificado: `editais@alertas.geohorus.com`. O domínio principal fica com o
   Zoho (MX/SPF), por isso o envio usa o subdomínio. Falta só criar a chave de API (SMTP & API → API keys) na hora do passo 3.
2. **Turnstile** (FEITO 25/12/2026): widget "Alerta de editais", domínio `geohorus.com`, modo "Managed". A *site key*
   (pública) já está no `app-20261225.js`; a *secret key* fica no painel da Cloudflare e o Paulo cola no passo 3.
3. No Predator, nesta pasta:
   ```
   npx wrangler login
   npx wrangler d1 create geohorus-alertas        # copiar o database_id para o wrangler.toml
   npx wrangler d1 execute geohorus-alertas --remote --file=schema.sql
   npx wrangler secret put BREVO_KEY              # o Paulo cola a chave da Brevo
   npx wrangler secret put TURNSTILE_SECRET       # o Paulo cola a secret key do Turnstile
   npx wrangler deploy
   ```
4. No mapa, trocar `COLAR_SITEKEY_DO_TURNSTILE` pela *site key* em `mapa-editais/app-AAAAMMDD.js`
   (renomear o JS, como sempre) e publicar. Enquanto a chave não for colada, os botões ficam escondidos.
5. Testar com o próprio e-mail: inscrever, confirmar, rodar o cron uma vez
   (`npx wrangler dev --test-scheduled` ou o botão "Trigger" do painel) e sair.

## Segurança

- Só aceita JSON, até 4 KB, com `Origin` igual ao site; filtros por lista fechada.
- Turnstile obrigatório; limite de 5 pedidos por IP e 3 por e-mail a cada hora.
- Resposta igual para e-mail novo ou já inscrito (não revela quem está na lista).
- Token de 48 caracteres hexadecimais (`crypto.getRandomValues`) para confirmar e sair; sair pede um clique (antivírus de e-mail não descadastra ninguém).
- Páginas com CSP fechada, `noindex`, `X-Frame-Options: DENY`; respostas JSON `no-store`.
- Segredos só como *secrets* do Worker.
