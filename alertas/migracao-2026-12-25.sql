-- Rodar UMA vez no banco criado em 25/12/2026, antes de publicar o worker.js novo.
-- Banco novo não precisa: o schema.sql já traz estas colunas.
ALTER TABLE inscritos ADD COLUMN novo_ufs TEXT;
ALTER TABLE inscritos ADD COLUMN novo_tipos TEXT;
ALTER TABLE inscritos ADD COLUMN novo_quem TEXT;
ALTER TABLE inscritos ADD COLUMN novo_aceite TEXT;
ALTER TABLE inscritos ADD COLUMN novo_token TEXT;
ALTER TABLE inscritos ADD COLUMN novo_em TEXT;
CREATE UNIQUE INDEX IF NOT EXISTS idx_inscritos_novo_token ON inscritos (novo_token);
