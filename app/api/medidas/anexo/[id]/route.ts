import { NextRequest, NextResponse } from 'next/server';
import { eq } from 'drizzle-orm';
import { db, schema } from '@/db/client';
import { requireSession } from '@/lib/auth/session';
import { sessaoVeFilial } from '@/lib/medidas/buscar';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

/** Abre o documento anexado (para ver e imprimir). Só quem pode ver a solicitação. */
export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  let s;
  try { s = await requireSession(); }
  catch { return NextResponse.json({ erro: 'Sessão expirada' }, { status: 401 }); }

  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) return NextResponse.json({ erro: 'Documento inválido' }, { status: 400 });

  const a = schema.medidasAnexos;
  const [r] = await db
    .select({ nome: a.nome, mime: a.mime, conteudo: a.conteudo, filial: schema.medidasSolicitacoes.filialCodigo })
    .from(a)
    .innerJoin(schema.medidasSolicitacoes, eq(schema.medidasSolicitacoes.id, a.medidaId))
    .where(eq(a.id, id))
    .limit(1);
  // Sem permissão responde igual a "não existe", para não revelar documentos de outras filiais.
  if (!r || !sessaoVeFilial(s, r.filial)) return NextResponse.json({ erro: 'Documento não encontrado' }, { status: 404 });

  return new NextResponse(new Uint8Array(r.conteudo), {
    status: 200,
    headers: {
      'Content-Type': r.mime,
      'Content-Length': String(r.conteudo.length),
      'Content-Disposition': `inline; filename*=UTF-8''${encodeURIComponent(r.nome)}`,
      'X-Content-Type-Options': 'nosniff',
      'Cache-Control': 'private, no-store',
    },
  });
}
