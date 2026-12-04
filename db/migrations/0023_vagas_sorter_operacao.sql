-- Seção SORTER passa para a área OPERAÇÃO (Quadro de Vagas). Idempotente.
-- Cobre a seção cadastrada (qualquer grafia que comece com SORTER) e, se ainda
-- não houver mapeamento, cria o de 'SORTER (OPERACAO)'.
INSERT INTO vagas_secao_classificacao (secao, classificacao, atualizado_por_nome)
VALUES ('SORTER (OPERACAO)', 'Operação', 'Migração 0023')
ON CONFLICT (secao) DO UPDATE
  SET classificacao = 'Operação', atualizado_por_nome = 'Migração 0023', updated_at = now();

UPDATE vagas_secao_classificacao
   SET classificacao = 'Operação', atualizado_por_nome = 'Migração 0023', updated_at = now()
 WHERE upper(secao) LIKE 'SORTER%' AND classificacao <> 'Operação';

-- Qualquer outra grafia de SORTER já usada em vagas/quadro e ainda sem mapeamento.
INSERT INTO vagas_secao_classificacao (secao, classificacao, atualizado_por_nome)
SELECT DISTINCT s.secao, 'Operação', 'Migração 0023'
  FROM (
    SELECT secao FROM vagas_quadro_linhas WHERE secao IS NOT NULL
    UNION
    SELECT secao FROM vagas WHERE secao IS NOT NULL
  ) s
 WHERE upper(s.secao) LIKE 'SORTER%'
ON CONFLICT (secao) DO NOTHING;
