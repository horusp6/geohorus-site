-- Banco D1 "geohorus-alertas" (alerta de editais do mapa).
-- Guarda só o necessário (LGPD): e-mail, filtros, plano e datas. Nada de nome, telefone ou dado de pagamento.
CREATE TABLE IF NOT EXISTS inscritos (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  email         TEXT NOT NULL UNIQUE,
  ufs           TEXT NOT NULL DEFAULT '',      -- "AL,PE" ou "" = Brasil todo
  tipos         TEXT NOT NULL DEFAULT '',      -- "restauracao,cultura" ou "" = todos
  quem          TEXT NOT NULL DEFAULT '',      -- org|com|pref|pub|prod|pesq|emp ou "" = qualquer um
  plano         TEXT NOT NULL DEFAULT 'gratis',-- gratis | pro | inst (fase 2, liberado pelo webhook do Asaas)
  token         TEXT NOT NULL UNIQUE,          -- aleatório, usado nos links de confirmar e sair
  confirmado    INTEGER NOT NULL DEFAULT 0,
  criado_em     TEXT NOT NULL,
  confirmado_em TEXT,
  ultimo_envio  TEXT,
  aceite_versao TEXT NOT NULL,                 -- versão do texto de privacidade aceito
  -- Troca de filtros pedida por quem já é inscrito: só vale depois de confirmar pelo novo_token.
  novo_ufs      TEXT,
  novo_tipos    TEXT,
  novo_quem     TEXT,
  novo_aceite   TEXT,
  novo_token    TEXT,
  novo_em       TEXT                           -- vazio = nada pendente (ou já aplicado)
);
CREATE UNIQUE INDEX IF NOT EXISTS idx_inscritos_novo_token ON inscritos (novo_token);
CREATE INDEX IF NOT EXISTS idx_inscritos_envio ON inscritos (confirmado, ultimo_envio);

-- Primeira vez que cada edital apareceu no editais.json (para saber o que é "novo" para cada pessoa).
CREATE TABLE IF NOT EXISTS editais_vistos (
  id             TEXT PRIMARY KEY,
  primeiro_visto TEXT NOT NULL
);

-- Contagem simples de pedidos por IP (só o hash, apagado depois de 1 dia) para frear abuso.
CREATE TABLE IF NOT EXISTS limites (
  chave  TEXT NOT NULL,
  quando TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_limites ON limites (chave, quando);

-- Contagem de uso do mapa (26/12/2026): só totais por dia. Sem IP, cookie ou e-mail.
CREATE TABLE IF NOT EXISTS uso (
  dia     TEXT NOT NULL,             -- AAAA-MM-DD, dia de Brasília
  evento  TEXT NOT NULL,             -- abrir | lista | whats | link | mapa | oficial | moldura | alerta_form | alerta_ok
  origem  TEXT NOT NULL,             -- de onde veio a visita: whatsapp, linkedin, instagram, google, direto, site...
  uf      TEXT NOT NULL DEFAULT '',
  quem    TEXT NOT NULL DEFAULT '',
  lingua  TEXT NOT NULL DEFAULT 'pt',
  n       INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (dia, evento, origem, uf, quem, lingua)
);
