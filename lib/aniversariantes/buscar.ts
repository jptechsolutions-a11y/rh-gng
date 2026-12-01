import 'server-only';
import { and, asc, eq, inArray, sql } from 'drizzle-orm';
import { db, schema } from '@/db/client';
import { getFiliaisCodigosVisiveis, type Session } from '@/lib/auth/session';
import { normalizarCodigoFilial } from '@/lib/vagas/normalizar-codigo-filial';
import { SITUACOES_FORA_DO_MURAL, porDiaENome, type Aniversariante } from './tipos';

/**
 * Aniversariantes do mês nas filiais que a sessão pode ver (admin/nacional → todas; filial → a dela;
 * regional/gestor → as dele). A data vem do QLP (coluna dt_nascimento, do Quadro 1.12).
 * `semData` = colaboradores ativos do escopo sem data de nascimento no QLP.
 */
export async function listarAniversariantes(
  s: Session,
  mes: number,
): Promise<{ itens: Aniversariante[]; semData: number }> {
  const c = schema.qlpColaboradores;
  const escopo = getFiliaisCodigosVisiveis(s);
  if (escopo && escopo.length === 0) return { itens: [], semData: 0 };

  const codigos = escopo
    ? Array.from(new Set(escopo.map((x) => Number(normalizarCodigoFilial(x))).filter((n) => Number.isFinite(n))))
    : null;
  const noEscopo = codigos ? inArray(c.codfilial, codigos) : sql`true`;
  const naoSaindo = sql`coalesce(${c.situacao}, '') not in (${sql.join(SITUACOES_FORA_DO_MURAL.map((x) => sql`${x}`), sql`, `)})`;

  const [rows, filiais, semDataRow] = await Promise.all([
    db
      .select({
        chapa: c.chapa, nome: c.nome, funcao: c.funcao, secao: c.secao, codfilial: c.codfilial, nasc: c.dtNascimento,
      })
      .from(c)
      .where(and(eq(c.ativo, true), noEscopo, naoSaindo, sql`extract(month from ${c.dtNascimento}) = ${mes}`))
      .orderBy(asc(c.codfilial), asc(c.nome)),
    db.select({ codigo: schema.filiais.codigo, nome: schema.filiais.nome }).from(schema.filiais),
    db
      .select({ n: sql<number>`count(*)::int` })
      .from(c)
      .where(and(eq(c.ativo, true), noEscopo, sql`${c.dtNascimento} is null`)),
  ]);

  const nomePorCodigo = new Map(filiais.map((f) => [Number(normalizarCodigoFilial(f.codigo)), f.nome]));
  const itens: Aniversariante[] = rows
    .filter((r) => r.nasc)
    .map((r) => ({
      chapa: r.chapa,
      nome: r.nome,
      funcao: r.funcao,
      secao: r.secao,
      filial: String(r.codfilial),
      filialNome: nomePorCodigo.get(r.codfilial) ?? `Filial ${r.codfilial}`,
      dia: Number(r.nasc!.slice(8, 10)),
      mes: Number(r.nasc!.slice(5, 7)),
    }))
    .sort((a, b) => Number(a.filial) - Number(b.filial) || porDiaENome(a, b));

  return { itens, semData: semDataRow[0]?.n ?? 0 };
}
