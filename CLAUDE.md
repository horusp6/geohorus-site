# CLAUDE.md — geohorus-site

## Segurança (regra fixa do Paulo, 07/12/2026; itens 12–27 em 15/12/2026)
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
11. **Servidor de desenvolvimento (Vite, webpack, Next etc.):** só em `localhost`. Nunca rodar com `--host` nem `server.host` aberto, nem deixar a porta aberta na nuvem. Manter as dependências atualizadas (ex.: Vite com a correção da CVE-2026-140097: 6.4.6, 7.3.8, 8.1.7, 8.2.6 ou 8.3.7 em diante). Se um servidor de dev ficou exposto, trocar as chaves do `.env`, de nuvem, SSH e das CLIs de IA e avisar o Paulo.
12. **SQL injection:** consulta ao banco sempre parametrizada (ou pelo ORM). Nunca montar SQL juntando texto que veio do usuário.
13. **Sessão:** expira por inatividade (ex.: 2 h) e tem prazo máximo (ex.: 7 dias). Sair (logout) invalida a sessão no servidor. Cookie de sessão com `HttpOnly`, `Secure` e `SameSite`.
14. **MFA (login em 2 etapas):** obrigatório para administrador; oferecido a quem vê dado de cliente. Usar app autenticador (TOTP), não SMS.
15. **Menor privilégio:** usuário do banco, tokens e chaves de API só com as permissões que precisam. O app não usa o superusuário do banco; convidado só lê.
16. **Backup e plano de recuperação:** backup automático diário do banco, guardado fora do servidor e criptografado. Pelo menos uma cópia que não sincroniza em tempo real (protege contra sequestro de dados/ransomware). Testar a restauração a cada 3 meses. No `STATUS.md`, uma seção "Se cair" com 3 linhas: onde está o backup, como restaurar, quem avisar.
17. **Monitoramento:** alerta quando o app sai do ar ou dá erros em série (verificador de disponibilidade gratuito serve), com aviso ao Paulo.
18. **Dependências:** alertas de dependências (Dependabot) ligados; falha crítica corrigida em até 7 dias.
19. **Criptografia:** https sempre (com HSTS). Dado pessoal sensível (CPF, documento) criptografado no banco ou em disco criptografado.
20. **Pacotes inventados pela IA (slopsquatting) e cadeia de suprimento:** só instalar pacote que exista no registro oficial (PyPI, npm) e tenha histórico (idade, downloads, repositório de código); conferir o nome letra a letra. Versão fixa e arquivo de trava (`requirements.txt` com versão, `package-lock.json`). Nunca `npx -y` nem instalar nome sugerido pela IA sem conferir. Biblioteca por CDN com versão fixa e `integrity` (SRI).
21. **Erro falha fechado:** se a checagem de acesso, login ou pagamento der erro, a resposta é negar. O usuário vê mensagem simples, sem rastro de erro, caminho de arquivo ou SQL. Modo debug desligado em produção.
22. **Arquivos enviados (KML, KMZ, shapefile .zip, GeoJSON, fotos):** limite de tamanho; tipo conferido pelo conteúdo, não só pela extensão; .zip aberto em pasta temporária com limite de tamanho total e de número de arquivos (zip bomb) e recusando caminhos com `../`; KML/XML lido sem entidades externas (XXE); arquivo enviado nunca é servido como página.
23. **Servidor que busca endereço (SSRF):** o servidor só chama endereços de uma lista fixa (órgãos, APIs conhecidas), nunca uma URL qualquer vinda do usuário, e nunca endereço interno (127.0.0.1, 10.x, 192.168.x, 169.254.x).
24. **Configuração do site:** cabeçalhos de segurança (HSTS, CSP, `nosniff`, `frame-ancestors`, Referrer-Policy); sem listagem de pastas; `.env`, `.git` e backups nunca publicados; CORS só para origens conhecidas.
25. **IA embutida, além do item 7:** limite de pedidos e de gasto por usuário; resposta da IA tratada como texto do usuário (escapada, nunca executada como código ou SQL); prompt de sistema sem segredo; dado pessoal de cliente só vai à IA se for necessário.
26. **LGPD:** coletar só o dado necessário, com prazo de guarda, e apagar depois. Incidente com dado pessoal (vazamento, acesso indevido): registrar o que houve e avisar o Paulo na hora; comunicar à ANPD e aos titulares é decisão dele.
27. **Contas de quem desenvolve:** MFA ligado no GitHub, Google, Cloudflare e provedores; nenhuma conta compartilhada; tokens com validade e só as permissões necessárias.

Sites e jogos sem servidor: valem os itens 6, 8, 10, 11, 18, 20, 24 e 27.

Fontes conferidas em 15/12/2026: OWASP Top 10:2025 (top10.owasp.org), OWASP Top 10 para aplicações com LLM 2025 (genai.owasp.org), ANPD, Guia orientativo de segurança da informação para agentes de tratamento de pequeno porte (v1.0, out/2021), Socket (slopsquatting).

**Varredura automática:** `.github/workflows/varredura-segredos.yml` (gitleaks) procura senhas e chaves nos commits novos a cada push e PR, e em todo o histórico toda segunda (ou quando rodado à mão). Se acusar algo, corrigir antes de seguir e anotar no `STATUS.md`. Não desligar nem pular essa verificação.


## Conformidade legal (regra fixa do Paulo, 15/12/2026)
Vale para todo site, app e jogo publicado deste repositório. **Regra única: nada de dado pessoal, cookie de anúncio ou cobrança sem a pessoa saber e concordar.** Base: LGPD (Lei 13.709/2018), Guia de cookies da ANPD, Código de Defesa do Consumidor e Decreto 7.962/2013. Não substitui revisão de advogado antes de vender.

1. **Política de privacidade:** link no rodapé de toda página, para `https://geohorus.com/privacidade/` ou página própria do app. Atualizar a política quando o app passar a coletar dado novo, usar serviço de terceiro novo ou mandar dado para fora do Brasil.
2. **Cookies, pixel e analytics:** Google Ads, Meta Pixel, Analytics e afins só carregam depois do "Aceitar" (usar `/privacidade/cookies.js` do geohorus-site ou o mesmo modelo). "Recusar" tão fácil quanto "Aceitar", e um jeito de mudar a escolha no rodapé.
3. **Cadastro e formulários:** pedir só o dado necessário; caixa de consentimento NÃO marcada por padrão quando o uso não for para prestar o serviço (ex.: receber novidades); dizer para que serve cada dado.
4. **Termos de uso:** obrigatórios antes de ter cadastro, login, área do cliente ou conteúdo enviado pelo usuário.
5. **Venda (curso, plano, assinatura):** preço total, o que inclui, renovação automática (valor e data) e como cancelar visíveis ANTES de pagar. Cancelar tão fácil quanto assinar. Direito de arrependimento de 7 dias na compra pela internet (CDC, art. 49) com devolução do valor; regra de reembolso numa página de perguntas frequentes.
6. **Identificação do vendedor:** quando houver venda pelo site, nome empresarial, CNPJ, endereço e contato em lugar visível (Decreto 7.962/2013). Pendente até a GEO HORUS virar ME.
7. **Promessas:** nada de garantir resultado que depende de órgão público (aprovação de CAR, licença, certificação SIGEF, prazo de análise) nem de renda.
8. **Banco de dados:** RLS (cada usuário só vê o que é dele) ligado em toda tabela com dado pessoal (ver Segurança, item 9).
9. **Direitos do titular:** canal para a pessoa pedir acesso, correção ou exclusão dos seus dados (e-mail na política); responder em até 15 dias.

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
