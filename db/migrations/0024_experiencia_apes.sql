-- Avaliação de Experiência: nova base = arquivos APE (um de 35 e outro de 70 dias).
-- Aditiva e idempotente. Importações antigas (etapa NULL, arquivo AVALIAÇÕES) ficam guardadas, mas deixam de ser usadas.
ALTER TABLE exp_imports ADD COLUMN IF NOT EXISTS etapa text;  -- '35' | '70'

-- Uma linha por colaborador com avaliação pendente naquela etapa (o arquivo APE não traz chapa).
CREATE TABLE IF NOT EXISTS exp_ape (
  id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  import_id       uuid NOT NULL REFERENCES exp_imports(id) ON DELETE CASCADE,
  filial_codigo   text NOT NULL,
  nome            text NOT NULL,
  funcao          text,
  secao           text,
  gestor          text,             -- NOME_GESTOR do arquivo
  avaliador_final text,             -- NOME_AVALIADOR_FINAL do arquivo
  dt_admissao     date,
  prazo           date NOT NULL     -- DATA_LIMITE30 / DATA_LIMITE70
);
CREATE INDEX IF NOT EXISTS exp_ape_import_idx ON exp_ape(import_id);
CREATE INDEX IF NOT EXISTS exp_ape_filial_idx ON exp_ape(filial_codigo);
CREATE INDEX IF NOT EXISTS exp_imports_etapa_idx ON exp_imports(etapa, data_ref);

ALTER TABLE exp_ape ENABLE ROW LEVEL SECURITY;
