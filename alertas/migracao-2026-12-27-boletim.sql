-- Newsletter semanal do Radar (boletim.js). Mesmo banco do alerta de editais, tabela separada.
-- Guarda só e-mail, língua, assuntos e datas. Nada de nome, telefone ou IP.
CREATE TABLE IF NOT EXISTS boletim (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  email         TEXT NOT NULL,
  lingua        TEXT NOT NULL,              -- 'pt' | 'en' (a mesma pessoa pode estar nas duas)
  temas         TEXT NOT NULL DEFAULT '',   -- "cursos,vagas" ou "" = todos
  token         TEXT NOT NULL UNIQUE,       -- aleatório, usado nos links de confirmar, trocar assuntos e sair
  confirmado    INTEGER NOT NULL DEFAULT 0,
  criado_em     TEXT NOT NULL,
  confirmado_em TEXT,
  aceite_versao TEXT NOT NULL,              -- versão do texto de privacidade aceito
  ultima_edicao TEXT,                       -- id (data) da última edição mandada
  enviado_em    TEXT,
  UNIQUE (email, lingua)
);
CREATE INDEX IF NOT EXISTS idx_boletim_envio ON boletim (confirmado, lingua, ultima_edicao);
