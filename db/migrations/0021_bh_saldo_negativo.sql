-- Banco de Horas: guarda o TOTAL_NEGATIVO da planilha (valor <= 0). Aditiva e idempotente.
ALTER TABLE bh_snapshot_atual    ADD COLUMN IF NOT EXISTS horas_negativo numeric(10,2) NOT NULL DEFAULT 0;
ALTER TABLE bh_snapshot_anterior ADD COLUMN IF NOT EXISTS horas_negativo numeric(10,2) NOT NULL DEFAULT 0;
