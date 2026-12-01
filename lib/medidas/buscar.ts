import 'server-only';
import { desc, eq, inArray } from 'drizzle-orm';
import { db, schema } from '@/db/client';
import { getFiliaisCodigosVisiveis, type Session } from '@/lib/auth/session';
import { normalizarCodigoFilial } from '@/lib/vagas/normalizar-codigo-filial';
import type { SolicitacaoMedida, StatusMedida, TipoMedida } from './tipos';

type Linha = typeof schema.medidasSolicitacoes.$inferSelect;

const iso = (d: Date | null) => (d ? d.toISOString() : null);

export function paraMedida(r: Linha): SolicitacaoMedida {
  return {
    id: r.id,
    criadoEm: r.createdAt.toISOString(),
    solicitanteNome: r.solicitanteNome,
    solicitanteUsuario: r.solicitanteUsuario,
    filial: r.filialCodigo,
    chapa: r.chapa,
    colaboradorNome: r.colaboradorNome,
    funcao: r.funcao,
    secao: r.secao,
    tipo: r.tipo as TipoMedida,
    diasSuspensao: r.diasSuspensao,
    motivo: r.motivo,
    descricao: r.descricao,
    dataOcorrencia: r.dataOcorrencia,
    status: r.status as StatusMedida,
    motivoRecusa: r.motivoRecusa,
    decididoPor: r.decididoPor,
    decididoEm: iso(r.decididoEm),
    dataAplicacao: r.dataAplicacao,
    aplicadoPor: r.aplicadoPor,
  };
}

/** Solicitações que a sessão pode ver: admin/nacional → todas; filial → a dela; regional/gestor → as filiais dele. */
export async function listarSolicitacoesMedida(s: Session): Promise<SolicitacaoMedida[]> {
  const escopo = getFiliaisCodigosVisiveis(s);
  if (escopo && escopo.length === 0) return [];
  const t = schema.medidasSolicitacoes;
  const base = db.select().from(t);
  const rows = await (escopo
    ? base.where(inArray(t.filialCodigo, Array.from(new Set(escopo.map(normalizarCodigoFilial)))))
    : base
  )
    .orderBy(desc(t.createdAt))
    .limit(1000);
  return rows.map(paraMedida);
}

/** Medidas já pedidas para um colaborador (mais recentes primeiro): mostra o histórico na hora de solicitar. */
export async function medidasDoColaborador(chapa: string): Promise<SolicitacaoMedida[]> {
  const t = schema.medidasSolicitacoes;
  const rows = await db.select().from(t).where(eq(t.chapa, chapa)).orderBy(desc(t.createdAt)).limit(30);
  return rows.map(paraMedida);
}
