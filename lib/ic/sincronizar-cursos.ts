import 'server-only';
import { desc, eq, sql } from 'drizzle-orm';
import { db, schema } from '@/db/client';

/** Categoria do IC que é exatamente a informação da planilha de cursos obrigatórios. */
export const CATEGORIA_CURSOS_IC = 'CURSOS OBRIGATÓRIOS PENDENTES';

/**
 * Mantém os cursos obrigatórios de Indicadores (e tudo que lê deles: ranking, QLP, relatório completo)
 * alinhados ao IC, para não precisar atualizar duas vezes: "atual" = semana mais recente do IC e
 * "anterior" = a semana imediatamente anterior. Idempotente (pode rodar de novo a qualquer hora).
 */
export async function sincronizarCursosComIc(): Promise<{ semana: string | null; linhas: number }> {
  const semanas = await db
    .select({ id: schema.icImports.id, semanaRef: schema.icImports.semanaRef })
    .from(schema.icImports)
    .where(eq(schema.icImports.concluida, true))
    .orderBy(desc(schema.icImports.semanaRef))
    .limit(2);
  const atual = semanas[0];
  if (!atual) return { semana: null, linhas: 0 };
  const anterior = semanas[1];

  return db.transaction(async (tx) => {
    await tx.execute(sql`TRUNCATE TABLE cursos_snapshot_anterior`);
    await tx.execute(sql`TRUNCATE TABLE cursos_snapshot_atual`);

    const copiar = (tabela: 'cursos_snapshot_atual' | 'cursos_snapshot_anterior', importId: string) =>
      tx.execute(sql`
        INSERT INTO ${sql.raw(tabela)}
          (filial_id, codfilial_origem, chapa, nome, funcao, secao, regional, bandeira, codsituacao, tipo, data_treinamento, contagem, pendencia)
        SELECT f.id, p.filial_codigo, p.chapa, p.nome, p.funcao, p.secao, p.regional, 'PERLOG', p.codsituacao, p.tipo, p.data_pend, 1, p.categoria
        FROM ic_pendencias p
        LEFT JOIN filiais f ON f.codigo = p.filial_codigo
        WHERE p.import_id = ${importId} AND p.categoria = ${CATEGORIA_CURSOS_IC}
      `);
    await copiar('cursos_snapshot_atual', atual.id);
    if (anterior) await copiar('cursos_snapshot_anterior', anterior.id);

    const [tot] = (await tx.execute(sql`
      SELECT count(*)::int AS linhas, count(DISTINCT filial_id)::int AS filiais FROM cursos_snapshot_atual
    `)) as unknown as { linhas: number; filiais: number }[];
    await tx
      .insert(schema.cursosMeta)
      .values({ id: 'singleton', ultimaAtualizacao: new Date(), atualizadoPor: null, totalLinhas: tot?.linhas ?? 0, totalFiliais: tot?.filiais ?? 0 })
      .onConflictDoUpdate({
        target: schema.cursosMeta.id,
        set: { ultimaAtualizacao: new Date(), atualizadoPor: null, totalLinhas: tot?.linhas ?? 0, totalFiliais: tot?.filiais ?? 0 },
      });
    return { semana: atual.semanaRef, linhas: tot?.linhas ?? 0 };
  });
}
