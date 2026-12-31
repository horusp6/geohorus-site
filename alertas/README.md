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
   (pública) já está no `app-20261226b.js`; a *secret key* fica no painel da Cloudflare e o Paulo cola no passo 3.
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

# Newsletter semanal Radar GEO HORUS (`boletim.js`)

Duas listas separadas, português e inglês, na mesma conta da Brevo e no mesmo banco do alerta. Quem se inscreve
escolhe os assuntos. O alerta de editais continua igual: são cadastros diferentes, e sair de um não tira do outro.

## Como uma edição sai

1. Escrever `../boletim/AAAA-MM-DD.json` (a data é a quinta do envio) com `pt` e `en`. O formato está no comentário de `montar()`.
   Assunto só do Brasil não entra no inglês. Abrir cada link e conferir cada prazo.
2. Mostrar ao Paulo e esperar o "pode publicar".
3. Com o ok, pôr a edição na `main` e trocar o `id` em `../boletim/atual.json`. **Sem essa troca nada é enviado.**
4. O cron roda de 10 em 10 minutos, das 6h às 17h50 de Brasília, de quinta a sábado, e manda 20 por vez, até 200 por dia
   (`LIMITE_DIA_BOLETIM`; a Brevo grátis deixa 300 por dia, somando o alerta). Isso dá até 600 pessoas por semana sem pagar.
5. A edição só sai na data dela ou até 2 dias depois. Edição velha nunca é reenviada.

Quem confirma a inscrição recebe na hora a edição que está no ar. Quem só escolheu assuntos que não vieram na semana não recebe nada.
Ver uma edição no navegador: `https://geohorus.com/api/boletim/ver?l=pt&ed=AAAA-MM-DD`.

## Ligar (uma vez, pelo Predator, com o OK do Paulo)

A ordem importa: banco, Worker e só então o site.

```
npx wrangler d1 execute geohorus-alertas --remote --file=migracao-2026-12-27-boletim.sql
npx wrangler deploy
```

Depois, juntar o site na `main` (páginas, privacidade e `boletim/`) e testar com o próprio e-mail nas duas línguas.
Os *secrets* são os mesmos do alerta e continuam valendo.

## Limite conhecido

O Worker grátis faz no máximo 50 chamadas externas por rodada. Por isso a newsletter manda 20 por vez. O cron do alerta de
editais ainda tenta mandar todos numa rodada só e vai travar perto de 25 a 50 e-mails no mesmo dia: dividir antes de a lista chegar lá.
