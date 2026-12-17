import 'server-only';
import { sql } from 'drizzle-orm';
import { db } from '@/db/client';

export interface GestorRanking {
  liderId: string;
  colaboradorId: string;
  nome: string;
  funcao: string;
  tier: string;
  filialCodigo: string | null;
  regional: string | null;
  diretos: number;
  /** time completo (diretos + indiretos) */
  totalTime: number;
  inconsistencias: number;
  /** colaboradores do time com banco de horas de 30h ou mais (mesmo corte do IC) */
  bh: number;
  cursos: number;
  feriados: number;
  pend: number;
}

/**
 * Uma linha por líder ativo com time: pendências das 4 ocorrências do QLP (inconsistências, banco de horas,
 * cursos obrigatórios e feriados) somadas sobre o time completo. É a mesma conta do card de QLP › Gestores.
 */
export async function getRankingGestores(filialId: string | null): Promise<GestorRanking[]> {
  const rows = (await db.execute(sql`
    WITH RECURSIVE team AS (
      SELECT v.lider_id AS root, c.chapa
      FROM qlp_vinculos v
      JOIN qlp_colaboradores c ON c.id = v.colaborador_id
      UNION ALL
      SELECT t.root, c2.chapa
      FROM team t
      JOIN qlp_colaboradores cx ON cx.chapa = t.chapa
      JOIN qlp_lideres l2 ON l2.colaborador_id = cx.id
      JOIN qlp_vinculos v2 ON v2.lider_id = l2.id
      JOIN qlp_colaboradores c2 ON c2.id = v2.colaborador_id
    ),
    membros AS (SELECT DISTINCT root, chapa FROM team),
    agg AS (
      SELECT
        m.root AS lider_id,
        count(*)::int AS total_time,
        coalesce(sum((SELECT count(*) FROM inconsist_snapshot s WHERE s.chapa = m.chapa)), 0)::int AS inconsistencias,
        count(*) FILTER (WHERE EXISTS (SELECT 1 FROM bh_snapshot_atual s WHERE s.chapa = m.chapa AND s.horas_decimal >= 30))::int AS bh,
        coalesce(sum((SELECT count(*) FROM cursos_snapshot_atual s WHERE s.chapa = m.chapa AND s.pendencia IS NOT NULL)), 0)::int AS cursos,
        coalesce(sum((SELECT count(*) FROM feriados_snapshot s WHERE s.chapa = m.chapa AND s.pendencia IS NOT NULL)), 0)::int AS feriados
      FROM membros m
      GROUP BY m.root
    )
    SELECT
      l.id AS lider_id, c.id AS colaborador_id, c.nome, c.funcao, l.tier,
      f.codigo AS filial_codigo, c.regional,
      (SELECT count(*) FROM qlp_vinculos v WHERE v.lider_id = l.id)::int AS diretos,
      a.total_time, a.inconsistencias, a.bh, a.cursos, a.feriados
    FROM qlp_lideres l
    JOIN qlp_colaboradores c ON c.id = l.colaborador_id
    LEFT JOIN filiais f ON f.id = c.filial_id
    JOIN agg a ON a.lider_id = l.id
    WHERE l.ativo AND (${filialId}::uuid IS NULL OR c.filial_id = ${filialId}::uuid)
  `)) as unknown as Array<{
    lider_id: string; colaborador_id: string; nome: string; funcao: string; tier: string;
    filial_codigo: string | null; regional: string | null; diretos: number; total_time: number;
    inconsistencias: number; bh: number; cursos: number; feriados: number;
  }>;
  return rows.map((r) => {
    const inconsistencias = Number(r.inconsistencias), bh = Number(r.bh), cursos = Number(r.cursos), feriados = Number(r.feriados);
    return {
      liderId: r.lider_id, colaboradorId: r.colaborador_id, nome: r.nome, funcao: r.funcao, tier: r.tier,
      filialCodigo: r.filial_codigo, regional: r.regional, diretos: Number(r.diretos), totalTime: Number(r.total_time),
      inconsistencias, bh, cursos, feriados, pend: inconsistencias + bh + cursos + feriados,
    };
  });
}
