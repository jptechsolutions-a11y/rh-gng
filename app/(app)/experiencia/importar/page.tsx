import { and, desc, eq, isNotNull } from 'drizzle-orm';
import { db, schema } from '@/db/client';
import { requireSession } from '@/lib/auth/session';
import { TopBar } from '@/components/layout/TopBar';
import { ExpImportar } from '@/components/experiencia/ExpImportar';

export const dynamic = 'force-dynamic';

export default async function ExperienciaImportarPage() {
  await requireSession('admin');
  const ws = await db.select().from(schema.expImports).where(and(eq(schema.expImports.concluida, true), isNotNull(schema.expImports.etapa))).orderBy(desc(schema.expImports.dataRef));
  return (
    <>
      <TopBar titulo="Experiência — Importar" subtitulo="Atualize a base com os arquivos APE de 35 e 70 dias" badge="ADMIN" />
      <div className="p-4 lg:p-6">
        <ExpImportar
          bases={ws.map((w) => ({ etapa: w.etapa ?? '', dataRef: w.dataRef, arquivo: w.arquivoNome, por: w.importadoPorNome, em: w.createdAt.toISOString(), total: w.totalColaboradores }))}
        />
      </div>
    </>
  );
}
