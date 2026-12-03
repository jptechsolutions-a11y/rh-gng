import 'server-only';
import { desc, eq, inArray } from 'drizzle-orm';
import { db, schema } from '@/db/client';
import { getFiliaisCodigosVisiveis, type Session } from '@/lib/auth/session';
import { normalizarCodigoFilial } from '@/lib/vagas/normalizar-codigo-filial';
import type { AnexoMedida, SolicitacaoMedida, StatusMedida, TipoMedida } from './tipos';

type Linha = typeof schema.medidasSolicitacoes.$inferSelect;

const iso = (d: Date | null) => (d ? d.toISOString() : null);

export function paraMedida(r: Linha, anexos: AnexoMedida[] = []): SolicitacaoMedida {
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
    orientacoes: r.orientacoes,
    orientacoesPor: r.orientacoesPor,
    orientacoesEm: iso(r.orientacoesEm),
    anexos,
  };
}

/** Anexos (só os dados, sem o arquivo) das medidas informadas, agrupados por medida. */
async function anexosDasMedidas(ids: string[]): Promise<Map<string, AnexoMedida[]>> {
  const mapa = new Map<string, AnexoMedida[]>();
  if (ids.length === 0) return mapa;
  const a = schema.medidasAnexos;
  const rows = await db
    .select({ id: a.id, medidaId: a.medidaId, nome: a.nome, mime: a.mime, tamanho: a.tamanho, enviadoPor: a.enviadoPor, createdAt: a.createdAt })
    .from(a)
    .where(inArray(a.medidaId, ids))
    .orderBy(a.createdAt);
  for (const r of rows) {
    const lista = mapa.get(r.medidaId) ?? [];
    lista.push({ id: r.id, nome: r.nome, mime: r.mime, tamanho: r.tamanho, enviadoPor: r.enviadoPor, criadoEm: r.createdAt.toISOString() });
    mapa.set(r.medidaId, lista);
  }
  return mapa;
}

/** A sessão pode ver esta medida? (mesma regra da lista: admin/nacional todas; filial a dela; regional/gestor as dele) */
export function sessaoVeFilial(s: Session, filialCodigo: string): boolean {
  const escopo = getFiliaisCodigosVisiveis(s);
  if (!escopo) return true;
  const alvo = normalizarCodigoFilial(filialCodigo);
  return escopo.some((c) => normalizarCodigoFilial(c) === alvo);
}

/** Uma medida com seus anexos, se a sessão puder vê-la. */
export async function obterMedida(s: Session, id: string): Promise<SolicitacaoMedida | null> {
  const t = schema.medidasSolicitacoes;
  const [r] = await db.select().from(t).where(eq(t.id, id)).limit(1);
  if (!r || !sessaoVeFilial(s, r.filialCodigo)) return null;
  const anexos = await anexosDasMedidas([r.id]);
  return paraMedida(r, anexos.get(r.id) ?? []);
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
  const anexos = await anexosDasMedidas(rows.map((r) => r.id));
  return rows.map((r) => paraMedida(r, anexos.get(r.id) ?? []));
}

/** Medidas já pedidas para um colaborador (mais recentes primeiro): mostra o histórico na hora de solicitar. */
export async function medidasDoColaborador(chapa: string): Promise<SolicitacaoMedida[]> {
  const t = schema.medidasSolicitacoes;
  const rows = await db.select().from(t).where(eq(t.chapa, chapa)).orderBy(desc(t.createdAt)).limit(30);
  return rows.map((r) => paraMedida(r));
}
