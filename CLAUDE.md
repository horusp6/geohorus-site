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
