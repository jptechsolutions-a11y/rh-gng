import { requireSession } from '@/lib/auth/session';
import { TopBar } from '@/components/layout/TopBar';
import { listarAniversariantes } from '@/lib/aniversariantes/buscar';
import { hojeBrasil, mesValido } from '@/lib/aniversariantes/tipos';
import { MuralAniversariantes } from '@/components/aniversariantes/MuralAniversariantes';

export const dynamic = 'force-dynamic';

export default async function AniversariantesPage({ searchParams }: { searchParams: Promise<{ mes?: string }> }) {
  const s = await requireSession();
  const { mes: mesParam } = await searchParams;
  const hoje = hojeBrasil();
  const mes = mesValido(mesParam, hoje.mes);
  const { itens, semData } = await listarAniversariantes(s, mes);
  const badge =
    s.perfil === 'admin' ? 'ADMIN' :
    s.perfil === 'filial' ? `Filial ${s.filialCodigo}` :
    s.escopo === 'nacional' ? 'NACIONAL' : undefined;
  return (
    <>
      <TopBar titulo="Aniversariantes do mês" subtitulo="Quem faz aniversário em cada filial" badge={badge} />
      <div className="p-3 sm:p-4 lg:p-6">
        <MuralAniversariantes
          itens={itens}
          mes={mes}
          mesAtual={hoje.mes}
          diaHoje={hoje.dia}
          semData={semData}
          mostrarSemData={s.perfil === 'admin'}
        />
      </div>
    </>
  );
}
