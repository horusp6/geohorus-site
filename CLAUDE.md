# CLAUDE.md — geohorus-site

## Segurança (regra fixa do Paulo, 07/12/2026)
Vale para todo código deste repositório, escrito por qualquer sessão. **Regra única: nunca confie no navegador.** Tudo que vale dinheiro ou dá acesso é decidido e conferido no servidor (ou nas regras do banco).

Conferir antes de cada commit ou PR:
1. **Acesso:** toda página ou rota restrita (ex.: `/admin`) exige login, e o servidor confere o papel do usuário. Trocar o ID na URL não pode mostrar dado de outra pessoa: o servidor confere quem é o dono do registro.
2. **Dinheiro:** preço, quantidade (mínimo 1), desconto, cupom (uso limitado) e plano/premium são calculados e guardados no servidor. O que vem do navegador é só um pedido.
3. **Pagamento (Pix, cartão):** só liberar depois de validar a assinatura do aviso de pagamento (webhook; no Mercado Pago, cabeçalho `x-signature`) e de consultar o pagamento na API do provedor.
4. **Cadastro:** o servidor ignora campos de papel ou permissão (`role`, `admin`, `plano`) enviados pelo usuário.
5. **Login e códigos:** senha com hash forte (argon2 ou bcrypt), limite de tentativas e código de verificação que expira.
6. **Texto do usuário:** sempre escapado antes de ir para a tela (nada de `innerHTML` com texto do usuário sem escapar).
7. **IA embutida:** o que o usuário escreve não dá poder à IA; ela não lê dados de outros usuários; ações sensíveis pedem confirmação.
8. **Segredos:** chaves, senhas e tokens só em variável de ambiente ou `.env` (fora do Git) ou nos Secrets do GitHub. No navegador, só chave pública. Se uma chave vazar, trocar a chave na hora (apagar o commit não basta) e avisar o Paulo.
9. **Supabase/Firebase:** RLS (regras por linha) ligado em toda tabela; chave `service_role`/secret nunca no front.
10. **localStorage:** só para preferências, nunca para permissão, plano ou preço.

**Varredura automática:** `.github/workflows/varredura-segredos.yml` (gitleaks) procura senhas e chaves nos commits novos a cada push e PR, e em todo o histórico toda segunda (ou quando rodado à mão). Se acusar algo, corrigir antes de seguir e anotar no `STATUS.md`. Não desligar nem pular essa verificação.

## Publicar sem quebrar (regra fixa do Paulo, 09/12/2026)
Vale para todo código deste repositório, escrito por qualquer sessão. **Regra única: nada chega ao público sem passar por teste e sem ter caminho de volta.**

1. **Branch e PR:** todo trabalho em branch própria (`claude/...`). Nunca commit direto na `main`; só entra na `main` por PR aprovado pelo Paulo.
2. **Homologação antes:** se o projeto tem ambiente de teste (homologação/staging, ex.: `hml`, prévia do GitHub Pages, link de prévia), a mudança roda lá primeiro e o Paulo vê. Se não tiver, gerar prévia (link ou captura de tela) antes de pedir o merge.
3. **Deploy:** publicar só a partir da `main`, depois do merge. Anotar no `STATUS.md` a versão publicada e a data.
4. **Migration (banco de dados):** toda mudança de estrutura do banco é um arquivo de migration numerado, com o caminho de volta (down/rollback) escrito junto. Nunca apagar coluna ou tabela com dado sem backup e sem avisar o Paulo.
5. **Rollback:** antes de publicar, saber como voltar à versão anterior (tag/release, commit anterior ou zip da versão anterior). Escrever no PR, em uma linha: "Para voltar: ...".
6. **Logs:** erros do servidor ficam registrados (data, rota, mensagem), sem senha, token, CPF, e-mail ou outro dado pessoal no log.
7. **Variáveis de ambiente:** o que muda entre teste e produção (URL, chave, modo) fica em variável de ambiente, nunca fixo no código (ver Segurança, item 8).
8. **Cache:** ao publicar versão nova de site, jogo ou app, garantir que o navegador pegue a versão nova (versão no nome do arquivo ou `?v=` no link; service worker atualizado).
9. **Rate limit:** rotas públicas que gastam recurso (login, busca, formulário, chamada a API paga ou IA) têm limite de pedidos por usuário ou IP.

Sites e jogos sem servidor: valem os itens 1, 2, 3, 5 e 8.
