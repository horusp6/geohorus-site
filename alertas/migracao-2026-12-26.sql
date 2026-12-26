-- Rodar UMA vez no banco já criado, antes de publicar o worker.js com a contagem de uso (26/12/2026).
CREATE TABLE IF NOT EXISTS uso (
  dia     TEXT NOT NULL,
  evento  TEXT NOT NULL,
  origem  TEXT NOT NULL,
  uf      TEXT NOT NULL DEFAULT '',
  quem    TEXT NOT NULL DEFAULT '',
  lingua  TEXT NOT NULL DEFAULT 'pt',
  n       INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (dia, evento, origem, uf, quem, lingua)
);
