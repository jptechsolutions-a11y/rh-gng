import { requireSession } from '@/lib/auth/session';
import { TopBar } from '@/components/layout/TopBar';
import { listarAniversariantes } from '@/lib/aniversariantes/buscar';
import { diasDoPeriodo, hojeBrasilCompleto, mesValido, periodoValido, rotuloDoPeriodo } from '@/lib/aniversariantes/tipos';
import { MuralAniversariantes } from '@/components/aniversariantes/MuralAniversariantes';

export const dynamic = 'force-dynamic';

export default async function AniversariantesPage({ searchParams }: { searchParams: Promise<{ mes?: string; periodo?: string }> }) {
  const s = await requireSession();
  const { mes: mesParam, periodo: periodoParam } = await searchParams;
  const hoje = hojeBrasilCompleto();
  const periodo = periodoValido(periodoParam);
  const mes = mesValido(mesParam, hoje.mes);
  const dias = diasDoPeriodo(periodo, hoje);
  const { itens, semData } = await listarAniversariantes(s, periodo === 'mes' ? { mes } : { dias });
  const { titulo, subtitulo } = rotuloDoPeriodo(periodo, dias, mes);
  const badge =
    s.perfil === 'admin' ? 'ADMIN' :
    s.perfil === 'filial' ? `Filial ${s.filialCodigo}` :
    s.escopo === 'nacional' ? 'NACIONAL' : undefined;
  return (
    <>
      <TopBar titulo="Aniversariantes" subtitulo="Quem faz aniversário em cada filial" badge={badge} />
      <div className="p-3 sm:p-4 lg:p-6">
        <MuralAniversariantes
          itens={itens}
          mes={mes}
          mesAtual={hoje.mes}
          diaHoje={hoje.dia}
          semData={semData}
          mostrarSemData={s.perfil === 'admin'}
          periodo={periodo}
          titulo={titulo}
          subtitulo={subtitulo}
          datas={Object.fromEntries(dias.map((d) => [`${d.mes}-${d.dia}`, d.data]))}
        />
      </div>
    </>
  );
}
