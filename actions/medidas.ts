'use server';

import { revalidatePath } from 'next/cache';
import { eq } from 'drizzle-orm';
import { db, schema } from '@/db/client';
import { requireSession, type Session } from '@/lib/auth/session';
import { podeGerirFilial } from '@/lib/auth/gestao-filial';
import { filiaisPermitidas, nomeUsuario } from '@/lib/comite/acesso';
import { resolverColaborador } from '@/lib/comite/resolver';
import { listarMotivosMedida } from '@/lib/medidas/itens';
import { medidasDoColaborador } from '@/lib/medidas/buscar';
import {
  DIAS_SUSPENSAO_MAX, DIAS_SUSPENSAO_MIN, MOTIVO_OUTRO, ORIENTACOES_MAX, TIPOS_MEDIDA,
  type ColaboradorMedida, type SolicitacaoMedida,
} from '@/lib/medidas/tipos';

type Res<T = unknown> = ({ ok: true } & T) | { ok: false; erro: string };

const REGEX_DATA = /^\d{4}-\d{2}-\d{2}$/;
const dataValida = (d: string) => REGEX_DATA.test(d) && !Number.isNaN(new Date(`${d}T00:00:00Z`).getTime());
const hojeBrasil = () => new Date().toLocaleDateString('en-CA', { timeZone: 'America/Sao_Paulo' });
const caminhos = () => { revalidatePath('/medidas'); revalidatePath('/medidas/solicitar'); };
const SEM_PERMISSAO_TXT = 'só o Gente e Gestão ou a própria filial pode alterar o andamento da medida';

export interface NovaSolicitacaoMedida {
  filialCodigo: string;
  chapa: string;
  tipo: string;
  diasSuspensao?: number | null;
  motivo: string;
  motivoOutro?: string;
  descricao: string;
  dataOcorrencia: string;
}

/** Preenche o formulário: dados do colaborador pela matrícula + medidas que ele já teve. */
export async function buscarColaboradorMedida(
  filialCodigo: string,
  chapa: string,
): Promise<Res<{ colaborador: ColaboradorMedida; historico: SolicitacaoMedida[] }>> {
  try {
    const s = await requireSession();
    const permitidas = await filiaisPermitidas(s);
    const r = await resolverColaborador(filialCodigo, chapa, permitidas);
    if (!r.ok) return r;
    const filialNome = permitidas.find((f) => f.codigo === r.c.filialCodigo)?.nome ?? '';
    return {
      ok: true,
      colaborador: { chapa: r.c.chapa, nome: r.c.nome, funcao: r.c.funcao, secao: r.c.secao, filialCodigo: r.c.filialCodigo, filialNome },
      historico: await medidasDoColaborador(r.c.chapa),
    };
  } catch (e) {
    return { ok: false, erro: e instanceof Error ? e.message : 'erro ao buscar' };
  }
}

export async function criarSolicitacaoMedida(i: NovaSolicitacaoMedida): Promise<Res<{ id: string }>> {
  try {
    const s = await requireSession();
    if (!TIPOS_MEDIDA.some((t) => t.valor === i.tipo)) return { ok: false, erro: 'escolha o tipo da medida' };
    const suspensao = i.tipo === 'suspensao';
    let dias: number | null = null;
    if (suspensao) {
      dias = Number(i.diasSuspensao);
      if (!Number.isInteger(dias) || dias < DIAS_SUSPENSAO_MIN || dias > DIAS_SUSPENSAO_MAX) {
        return { ok: false, erro: `informe os dias de suspensão (de ${DIAS_SUSPENSAO_MIN} a ${DIAS_SUSPENSAO_MAX})` };
      }
    }

    // Motivo: da lista ou escrito à mão.
    let motivo = (i.motivo ?? '').trim();
    if (motivo === MOTIVO_OUTRO) {
      const outro = (i.motivoOutro ?? '').trim();
      if (outro.length < 3) return { ok: false, erro: 'descreva o motivo' };
      if (outro.length > 200) return { ok: false, erro: 'motivo longo demais (máx. 200 caracteres)' };
      motivo = `${MOTIVO_OUTRO}: ${outro}`;
    } else if (!(await listarMotivosMedida()).includes(motivo)) {
      return { ok: false, erro: 'escolha o motivo' };
    }

    const descricao = (i.descricao ?? '').trim();
    if (descricao.length < 10) return { ok: false, erro: 'descreva o que aconteceu (mínimo de 10 caracteres)' };
    if (descricao.length > 1500) return { ok: false, erro: 'descrição longa demais (máx. 1500 caracteres)' };

    if (!dataValida(i.dataOcorrencia)) return { ok: false, erro: 'informe a data da ocorrência' };
    if (i.dataOcorrencia > hojeBrasil()) return { ok: false, erro: 'a data da ocorrência não pode ser no futuro' };
    if (i.dataOcorrencia < '2020-01-01') return { ok: false, erro: 'data da ocorrência muito antiga' };

    const r = await resolverColaborador(i.filialCodigo, i.chapa, await filiaisPermitidas(s));
    if (!r.ok) return r;

    // Evita pedido em duplicidade (mesmo colaborador, tipo e dia ainda em andamento).
    const repetido = (await medidasDoColaborador(r.c.chapa)).find(
      (m) => m.tipo === i.tipo && m.dataOcorrencia === i.dataOcorrencia && (m.status === 'solicitado' || m.status === 'aprovado'),
    );
    if (repetido) return { ok: false, erro: 'já existe uma solicitação igual (mesmo colaborador, tipo e data) em andamento' };

    const [nova] = await db
      .insert(schema.medidasSolicitacoes)
      .values({
        solicitanteNome: nomeUsuario(s),
        solicitanteUsuario: s.perfil === 'filial' ? `filial.${s.filialCodigo}` : s.usuario,
        solicitantePerfil: s.perfil,
        filialCodigo: r.c.filialCodigo,
        chapa: r.c.chapa,
        colaboradorNome: r.c.nome,
        funcao: r.c.funcao,
        secao: r.c.secao,
        tipo: i.tipo,
        diasSuspensao: dias,
        motivo,
        descricao,
        dataOcorrencia: i.dataOcorrencia,
      })
      .returning({ id: schema.medidasSolicitacoes.id });
    caminhos();
    return { ok: true, id: nova!.id };
  } catch (e) {
    return { ok: false, erro: e instanceof Error ? e.message : 'erro ao salvar' };
  }
}

// ---------------------------------------------------------------------------
// Gestão: o admin (Gente e Gestão) em qualquer filial e o usuário de filial só na própria
// ---------------------------------------------------------------------------

type LinhaMedida = typeof schema.medidasSolicitacoes.$inferSelect;

async function carregar(id: string) {
  const [l] = await db.select().from(schema.medidasSolicitacoes).where(eq(schema.medidasSolicitacoes.id, id)).limit(1);
  return l ?? null;
}

async function autorizar(id: string): Promise<{ ok: true; s: Session; l: LinhaMedida } | { ok: false; erro: string }> {
  const s = await requireSession();
  const l = await carregar(id);
  if (!l) return { ok: false, erro: 'solicitação não encontrada' };
  if (!podeGerirFilial(s, l.filialCodigo)) return { ok: false, erro: SEM_PERMISSAO_TXT };
  return { ok: true, s, l };
}

async function atualizar(id: string, set: Partial<typeof schema.medidasSolicitacoes.$inferInsert>) {
  await db.update(schema.medidasSolicitacoes).set({ ...set, updatedAt: new Date() }).where(eq(schema.medidasSolicitacoes.id, id));
  caminhos();
}

const falha = (e: unknown): Res => ({ ok: false, erro: e instanceof Error ? e.message : 'erro' });

export async function aprovarMedida(id: string): Promise<Res> {
  try {
    const a = await autorizar(id);
    if (!a.ok) return a;
    if (a.l.status !== 'solicitado') return { ok: false, erro: 'só dá para aprovar uma medida que está como “Solicitada”' };
    await atualizar(id, { status: 'aprovado', decididoPor: nomeUsuario(a.s), decididoEm: new Date(), motivoRecusa: null });
    return { ok: true };
  } catch (e) { return falha(e); }
}

export async function recusarMedida(id: string, motivo: string): Promise<Res> {
  try {
    const a = await autorizar(id);
    if (!a.ok) return a;
    const m = motivo.trim();
    if (m.length < 3) return { ok: false, erro: 'informe o motivo da recusa' };
    if (m.length > 500) return { ok: false, erro: 'motivo longo demais (máx. 500 caracteres)' };
    if (a.l.status !== 'solicitado') return { ok: false, erro: 'só dá para recusar uma medida que está como “Solicitada”' };
    await atualizar(id, { status: 'recusado', motivoRecusa: m, decididoPor: nomeUsuario(a.s), decididoEm: new Date() });
    return { ok: true };
  } catch (e) { return falha(e); }
}

/** Registra que a medida foi aplicada ao colaborador (com a data). */
export async function aplicarMedida(id: string, dataAplicacao: string): Promise<Res> {
  try {
    const a = await autorizar(id);
    if (!a.ok) return a;
    if (!dataValida(dataAplicacao)) return { ok: false, erro: 'informe a data da aplicação' };
    if (a.l.status !== 'aprovado') return { ok: false, erro: 'a medida precisa estar aprovada' };
    await atualizar(id, { status: 'aplicado', dataAplicacao, aplicadoPor: nomeUsuario(a.s) });
    return { ok: true };
  } catch (e) { return falha(e); }
}

/** Volta uma etapa (corrige clique errado): aplicada→aprovada, aprovada/recusada→solicitada. */
export async function voltarEtapaMedida(id: string): Promise<Res> {
  try {
    const a = await autorizar(id);
    if (!a.ok) return a;
    switch (a.l.status) {
      case 'aplicado': await atualizar(id, { status: 'aprovado', dataAplicacao: null, aplicadoPor: null }); break;
      case 'aprovado':
      case 'recusado': await atualizar(id, { status: 'solicitado', decididoPor: null, decididoEm: null, motivoRecusa: null }); break;
      default: return { ok: false, erro: 'a medida já está na primeira etapa' };
    }
    return { ok: true };
  } catch (e) { return falha(e); }
}

// ---------------------------------------------------------------------------
// Retorno da solicitação: observações de aplicação e documentos anexados
// ---------------------------------------------------------------------------

/** Grava (ou limpa) as observações de quem deu o retorno: orientações para aplicar a medida. */
export async function salvarOrientacoesMedida(id: string, texto: string): Promise<Res> {
  try {
    const a = await autorizar(id);
    if (!a.ok) return a;
    if (a.l.status === 'recusado') return { ok: false, erro: 'esta solicitação foi recusada' };
    const t = (texto ?? '').trim();
    if (t.length > ORIENTACOES_MAX) return { ok: false, erro: `observações longas demais (máx. ${ORIENTACOES_MAX} caracteres)` };
    await atualizar(id, t
      ? { orientacoes: t, orientacoesPor: nomeUsuario(a.s), orientacoesEm: new Date() }
      : { orientacoes: null, orientacoesPor: null, orientacoesEm: null });
    return { ok: true };
  } catch (e) { return falha(e); }
}

/** Remove um documento anexado. */
export async function removerAnexoMedida(anexoId: string): Promise<Res> {
  try {
    const s = await requireSession();
    const x = schema.medidasAnexos;
    const [r] = await db
      .select({ filial: schema.medidasSolicitacoes.filialCodigo })
      .from(x)
      .innerJoin(schema.medidasSolicitacoes, eq(schema.medidasSolicitacoes.id, x.medidaId))
      .where(eq(x.id, anexoId))
      .limit(1);
    if (!r) return { ok: false, erro: 'documento não encontrado' };
    if (!podeGerirFilial(s, r.filial)) return { ok: false, erro: SEM_PERMISSAO_TXT };
    await db.delete(x).where(eq(x.id, anexoId));
    caminhos();
    return { ok: true };
  } catch (e) { return falha(e); }
}
