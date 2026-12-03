import { NextRequest, NextResponse } from 'next/server';
import { count, eq } from 'drizzle-orm';
import { db, schema } from '@/db/client';
import { requireSession } from '@/lib/auth/session';
import { podeGerirFilial } from '@/lib/auth/gestao-filial';
import { nomeUsuario } from '@/lib/comite/acesso';
import { nomeSeguro, tipoPeloConteudo } from '@/lib/medidas/anexo';
import { ANEXO_MAX_BYTES, ANEXOS_MAX_POR_MEDIDA } from '@/lib/medidas/tipos';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

/** Anexa o documento da advertência/suspensão (PDF, JPG ou PNG). Só o Gente e Gestão e a filial dona da solicitação. */
export async function POST(req: NextRequest) {
  let s;
  try { s = await requireSession(); }
  catch { return NextResponse.json({ erro: 'Sessão expirada. Entre de novo.' }, { status: 401 }); }

  const form = await req.formData().catch(() => null);
  const medidaId = form?.get('medidaId');
  const file = form?.get('file');
  if (typeof medidaId !== 'string' || !/^[0-9a-f-]{36}$/i.test(medidaId)) return NextResponse.json({ erro: 'Solicitação inválida' }, { status: 400 });
  if (!(file instanceof File)) return NextResponse.json({ erro: 'Escolha um arquivo' }, { status: 400 });
  if (file.size === 0) return NextResponse.json({ erro: 'O arquivo está vazio' }, { status: 400 });
  if (file.size > ANEXO_MAX_BYTES) return NextResponse.json({ erro: 'Arquivo grande demais (máximo de 4 MB)' }, { status: 400 });

  const [m] = await db.select().from(schema.medidasSolicitacoes).where(eq(schema.medidasSolicitacoes.id, medidaId)).limit(1);
  if (!m) return NextResponse.json({ erro: 'Solicitação não encontrada' }, { status: 404 });
  if (!podeGerirFilial(s, m.filialCodigo)) {
    return NextResponse.json({ erro: 'Só o Gente e Gestão ou a própria filial pode anexar documentos' }, { status: 403 });
  }
  if (m.status === 'recusado') return NextResponse.json({ erro: 'Esta solicitação foi recusada' }, { status: 400 });

  const [contagem] = await db.select({ n: count() }).from(schema.medidasAnexos).where(eq(schema.medidasAnexos.medidaId, medidaId));
  if ((contagem?.n ?? 0) >= ANEXOS_MAX_POR_MEDIDA) return NextResponse.json({ erro: `Máximo de ${ANEXOS_MAX_POR_MEDIDA} documentos por solicitação` }, { status: 400 });

  const buf = Buffer.from(await file.arrayBuffer());
  const mime = tipoPeloConteudo(buf);
  if (!mime) return NextResponse.json({ erro: 'Envie um PDF, JPG ou PNG' }, { status: 400 });

  const [novo] = await db
    .insert(schema.medidasAnexos)
    .values({ medidaId, nome: nomeSeguro(file.name, mime), mime, tamanho: buf.length, enviadoPor: nomeUsuario(s), conteudo: buf })
    .returning({ id: schema.medidasAnexos.id });
  return NextResponse.json({ ok: true, id: novo!.id });
}
