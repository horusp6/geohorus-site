# Rebrota no site (geohorus.com/rebrota/)

Jogo **Rebrota** (viveiro de mudas nativas e restauração ecológica), versão **1.15.0**.

- Origem: pacote `dist/rebrota-v1.15.0-itch.zip` do repositório `horusp6/jogo-viveiro-de-mudas`,
  branch `claude/project-thread-lw9tey` (PR #10), commit `f5e9aff` (25/12/2026). Copiado **sem nenhuma mudança** (268 arquivos).
- As músicas (`musicas/*.mp3`) precisam da rota nova do Worker, com `audio/mpeg` e resposta em partes (Range).
  Sem ela o jogo funciona, mas toca a música antiga.
- **Não edite o jogo aqui.** O jogo é feito no repositório dele. Para atualizar: gerar o zip novo lá
  (`python3 ferramentas/empacotar.py`), apagar esta pasta (menos este arquivo) e descompactar o zip aqui.
- O jogo não usa servidor, não pede cadastro e não manda dados: o progresso fica no navegador (localStorage).
  Só há links (texto) para as referências científicas citadas no jogo.
- Quem serve a pasta é o Worker `geohorus-site` da Cloudflare (não está neste repositório): rota `/rebrota/*`
  lendo `raw.githubusercontent.com/horusp6/geohorus-site/main/rebrota/`. Código da rota em `rebrota-worker.md`.
