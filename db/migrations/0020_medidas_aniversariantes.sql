-- Solicitação de medidas (advertência e suspensão) + data de nascimento no QLP (mural de aniversariantes).
-- Aditiva e idempotente: só adiciona uma coluna nula e cria uma tabela nova.

-- Data de nascimento completa (Quadro 1.12: DT_COMPL_NASC). Nula até o próximo import do quadro.
ALTER TABLE qlp_colaboradores ADD COLUMN IF NOT EXISTS dt_nascimento date;

CREATE TABLE IF NOT EXISTS medidas_solicitacoes (
  id                  uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at          timestamptz NOT NULL DEFAULT now(),
  updated_at          timestamptz NOT NULL DEFAULT now(),

  -- quem pediu
  solicitante_nome    text NOT NULL,
  solicitante_usuario text NOT NULL,
  solicitante_perfil  text NOT NULL,

  -- para quem
  filial_codigo       text NOT NULL,
  chapa               text NOT NULL,
  colaborador_nome    text NOT NULL,
  funcao              text,
  secao               text,

  -- a medida
  tipo                text NOT NULL,            -- 'advertencia' | 'suspensao'
  dias_suspensao      smallint,                 -- só para suspensão
  motivo              text NOT NULL,
  descricao           text NOT NULL,            -- descrição dos fatos
  data_ocorrencia     date NOT NULL,

  -- andamento
  status              text NOT NULL DEFAULT 'solicitado', -- solicitado | aprovado | aplicado | recusado
  motivo_recusa       text,
  decidido_por        text,
  decidido_em         timestamptz,
  data_aplicacao      date,
  aplicado_por        text
);

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'medidas_status_chk') THEN
    ALTER TABLE medidas_solicitacoes
      ADD CONSTRAINT medidas_status_chk CHECK (status IN ('solicitado', 'aprovado', 'aplicado', 'recusado'));
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'medidas_tipo_chk') THEN
    ALTER TABLE medidas_solicitacoes
      ADD CONSTRAINT medidas_tipo_chk CHECK (tipo IN ('advertencia', 'suspensao'));
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'medidas_dias_chk') THEN
    ALTER TABLE medidas_solicitacoes
      ADD CONSTRAINT medidas_dias_chk CHECK (
        (tipo = 'suspensao' AND dias_suspensao BETWEEN 1 AND 30) OR (tipo = 'advertencia' AND dias_suspensao IS NULL)
      );
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS medidas_status_idx ON medidas_solicitacoes(status, created_at DESC);
CREATE INDEX IF NOT EXISTS medidas_filial_idx ON medidas_solicitacoes(filial_codigo);
CREATE INDEX IF NOT EXISTS medidas_chapa_idx  ON medidas_solicitacoes(chapa);

ALTER TABLE medidas_solicitacoes ENABLE ROW LEVEL SECURITY;
