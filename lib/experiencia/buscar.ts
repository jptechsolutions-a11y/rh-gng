import 'server-only';
import { and, desc, eq, sql } from 'drizzle-orm';
import { alias } from 'drizzle-orm/pg-core';
import { db, schema } from '@/db/client';
import type { Session } from '@/lib/auth/session';
import { getFiliaisCodigosVisiveis } from '@/lib/auth/session';
import { normalizarCodigoFilial } from '@/lib/vagas/normalizar-codigo-filial';
import { classificar, SEM_GESTOR, type ExpEtapa, type ExpPendencia, type ExpResumoImport } from './tipos';

/** Hoje (yyyy-mm-dd) no fuso de Brasília — o alerta de 5 dias conta a partir daqui, não da data da extração. */
export function hojeBrasilia(): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
}

const norm = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toUpperCase().replace(/\s+/g, ' ').trim();

/** (filial + nome) → nome do líder direto no QLP. Só usado quando o arquivo não traz o gestor. */
async function liderPorNome(): Promise<Map<string, string>> {
  const liderColab = alias(schema.qlpColaboradores, 'lider_colab');
  const rows = await db
    .select({ filial: schema.qlpColaboradores.codfilial, nome: schema.qlpColaboradores.nome, lider: liderColab.nome })
    .from(schema.qlpVinculos)
    .innerJoin(schema.qlpColaboradores, eq(schema.qlpColaboradores.id, schema.qlpVinculos.colaboradorId))
    .innerJoin(schema.qlpLideres, eq(schema.qlpLideres.id, schema.qlpVinculos.liderId))
    .innerJoin(liderColab, eq(liderColab.id, schema.qlpLideres.colaboradorId));
  return new Map(rows.map((r) => [`${normalizarCodigoFilial(String(r.filial))}|${norm(r.nome)}`, r.lider]));
}

/**
 * Pendências de avaliação de experiência de UMA etapa (35 ou 70 dias), a partir do arquivo APE importado.
 * Gestor = NOME_GESTOR do arquivo; se vazio, líder do QLP; senão o avaliador final; senão "Sem gestor".
 * Filial vê só a sua; regional/nacional, o escopo dele; admin vê tudo.
 */
export async function buscarExperiencia(s: Session, etapa: ExpEtapa, importId?: string | null) {
  const hoje = hojeBrasilia();
  const escopoRaw = getFiliaisCodigosVisiveis(s);
  const escopo = escopoRaw ? new Set(escopoRaw.map(normalizarCodigoFilial)) : null;

  const todos = await db
    .select()
    .from(schema.expImports)
    .where(and(eq(schema.expImports.concluida, true), sql`${schema.expImports.etapa} is not null`))
    .orderBy(desc(schema.expImports.dataRef));

  // Contagem de pendências da base mais recente de cada etapa (dentro do escopo), para os números das abas.
  const ultima = (e: ExpEtapa) => todos.find((i) => i.etapa === e) ?? null;
  const contar = async (e: ExpEtapa): Promise<number> => {
    const imp = ultima(e);
    if (!imp) return 0;
    const f = await db.select({ filial: schema.expApe.filialCodigo }).from(schema.expApe).where(eq(schema.expApe.importId, imp.id));
    return escopo ? f.filter((x) => escopo.has(x.filial)).length : f.length;
  };

  const doEtapa = todos.filter((i) => i.etapa === etapa);
  const resumos: ExpResumoImport[] = doEtapa.map((i) => ({ id: i.id, dataRef: i.dataRef, colaboradores: i.totalColaboradores }));
  const atual = doEtapa.find((i) => i.id === importId) ?? doEtapa[0] ?? null;
  const [n35, n70] = await Promise.all([contar('35'), contar('70')]);
  const contagem = { '35': n35, '70': n70 } satisfies Record<ExpEtapa, number>;
  if (!atual) return { hoje, imports: resumos, atualId: null, dataRef: null, pendencias: [] as ExpPendencia[], contagem };

  const [linhas, lideres] = await Promise.all([
    db.select().from(schema.expApe).where(eq(schema.expApe.importId, atual.id)),
    liderPorNome(),
  ]);

  const pendencias: ExpPendencia[] = [];
  for (const l of linhas) {
    if (escopo && !escopo.has(l.filialCodigo)) continue;
    const gestor = l.gestor ?? lideres.get(`${l.filialCodigo}|${norm(l.nome)}`) ?? l.avaliadorFinal ?? SEM_GESTOR;
    pendencias.push({
      filial: l.filialCodigo, nome: l.nome, funcao: l.funcao ?? '—', secao: l.secao ?? '—', admissao: l.dtAdmissao,
      gestor, avaliador: l.avaliadorFinal ?? '—', prazo: l.prazo, ...classificar(l.prazo, hoje),
    });
  }
  return { hoje, imports: resumos, atualId: atual.id, dataRef: atual.dataRef, pendencias, contagem };
}
