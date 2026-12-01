import 'server-only';
import { and, eq, inArray, sql } from 'drizzle-orm';
import { db, schema } from '@/db/client';
import { getFiliaisCodigosVisiveis, type Session } from '@/lib/auth/session';
import { temGestaoDeSolicitacoes } from '@/lib/auth/gestao-filial';
import { listarAniversariantes } from '@/lib/aniversariantes/buscar';
import { diasDoPeriodo, hojeBrasilCompleto } from '@/lib/aniversariantes/tipos';
import { normalizarCodigoFilial } from '@/lib/vagas/normalizar-codigo-filial';

/** Aviso do dia na tela inicial: um número que leva direto ao que importa. */
export interface ChipInicio {
  id: string;
  texto: string;
  href: string;
  icone: 'aniversariantes' | 'uniformes' | 'medidas';
}

const plural = (n: number, um: string, varios: string) => `${n} ${n === 1 ? um : varios}`;

async function pendentes(s: Session, tabela: 'uniformes' | 'medidas'): Promise<number> {
  const t = tabela === 'uniformes' ? schema.uniformesSolicitacoes : schema.medidasSolicitacoes;
  const escopo = getFiliaisCodigosVisiveis(s);
  if (escopo && escopo.length === 0) return 0;
  const [r] = await db
    .select({ n: sql<number>`count(*)::int` })
    .from(t)
    .where(and(eq(t.status, 'solicitado'), escopo ? inArray(t.filialCodigo, Array.from(new Set(escopo.map(normalizarCodigoFilial)))) : sql`true`));
  return r?.n ?? 0;
}

/**
 * Avisos da tela inicial, só dos módulos que o perfil enxerga:
 * aniversariantes de hoje (todos) e pedidos aguardando análise (quem altera o andamento: admin e filial).
 * Qualquer falha (ex.: tabela ainda não criada) só tira o aviso da tela; a página abre normal.
 */
export async function chipsDoInicio(s: Session, slugs: Set<string>): Promise<ChipInicio[]> {
  const tarefas: Promise<ChipInicio | null>[] = [];

  if (slugs.has('aniversariantes')) {
    tarefas.push(
      (async () => {
        const { itens } = await listarAniversariantes(s, { dias: diasDoPeriodo('hoje', hojeBrasilCompleto()) });
        return itens.length > 0
          ? { id: 'aniv', texto: `${plural(itens.length, 'aniversariante', 'aniversariantes')} hoje`, href: '/aniversariantes?periodo=hoje', icone: 'aniversariantes' as const }
          : null;
      })().catch(() => null),
    );
  }
  if (temGestaoDeSolicitacoes(s)) {
    if (slugs.has('uniformes')) {
      tarefas.push(
        pendentes(s, 'uniformes')
          .then((n) => (n > 0 ? { id: 'uni', texto: `${plural(n, 'pedido de uniforme aguardando', 'pedidos de uniforme aguardando')}`, href: '/uniformes', icone: 'uniformes' as const } : null))
          .catch(() => null),
      );
    }
    if (slugs.has('medidas')) {
      tarefas.push(
        pendentes(s, 'medidas')
          .then((n) => (n > 0 ? { id: 'med', texto: `${plural(n, 'medida aguardando análise', 'medidas aguardando análise')}`, href: '/medidas', icone: 'medidas' as const } : null))
          .catch(() => null),
      );
    }
  }
  return (await Promise.all(tarefas)).filter((c): c is ChipInicio => c !== null);
}
