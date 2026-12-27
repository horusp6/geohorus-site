#!/usr/bin/env bash
# Roda o gerar_listas.py e grava o resultado na main. Usado pelos robôs radar-listas.yml e radar-atualizar.yml.
set -euo pipefail
python3 -I radar/scripts/gerar_listas.py
git add radar/*.html sitemap.xml
if git diff --cached --quiet; then
  echo "Listas iguais."
  exit 0
fi
# só as páginas do Radar e o mapa do site podem entrar neste commit
if git diff --cached --name-only | grep -vqE '^(radar/[a-z]+\.html|sitemap\.xml)$'; then
  echo "Arquivo inesperado no commit das listas"; exit 1
fi
git config user.name "radar-geohorus[bot]"
git config user.email "41898282+github-actions[bot]@users.noreply.github.com"
git commit -m "Radar: listas dentro das páginas de $(date -u +%Y-%m-%d)"
git pull --rebase --quiet origin "$GITHUB_REF_NAME"
git push
