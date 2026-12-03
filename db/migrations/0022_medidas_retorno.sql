-- Medidas: retorno da solicitação (observações de aplicação + documento anexado da advertência/suspensão).
-- Aditiva e idempotente: só adiciona colunas nulas e cria uma tabela nova.

ALTER TABLE medidas_solicitacoes ADD COLUMN IF NOT EXISTS orientacoes     text;
ALTER TABLE medidas_solicitacoes ADD COLUMN IF NOT EXISTS orientacoes_por text;
ALTER TABLE medidas_solicitacoes ADD COLUMN IF NOT EXISTS orientacoes_em  timestamptz;

CREATE TABLE IF NOT EXISTS medidas_anexos (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  medida_id   uuid NOT NULL REFERENCES medidas_solicitacoes(id) ON DELETE CASCADE,
  created_at  timestamptz NOT NULL DEFAULT now(),
  nome        text NOT NULL,
  mime        text NOT NULL,
  tamanho     integer NOT NULL,
  enviado_por text NOT NULL,
  conteudo    bytea NOT NULL
);

CREATE INDEX IF NOT EXISTS medidas_anexos_medida_idx ON medidas_anexos (medida_id);

-- Mesmo padrão das demais tabelas: o app acessa pelo servidor; sem acesso direto pela API pública.
ALTER TABLE medidas_anexos ENABLE ROW LEVEL SECURITY;
