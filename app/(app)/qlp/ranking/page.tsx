import { requireSession } from '@/lib/auth/session';
import { TopBar } from '@/components/layout/TopBar';
import { RankingGestores } from '@/components/qlp/RankingGestores';
import { getRankingGestores } from '@/db/queries/qlp-ranking';

export const dynamic = 'force-dynamic';

export default async function RankingGestoresPage() {
  const s = await requireSession();
  const gestores = await getRankingGestores(s.perfil === 'filial' ? s.filialId : null);
  const badge =
    s.perfil === 'filial' ? `Filial ${s.filialCodigo}` :
    s.perfil === 'admin' ? 'ADMIN' :
    s.escopo === 'nacional' ? 'NACIONAL' : 'REGIONAL';

  return (
    <>
      <TopBar titulo="Ranking de Gestores" subtitulo="Corrida das pendências do time · inconsistências, banco de horas, cursos e feriados" badge={badge} />
      <div className="p-4 lg:p-6">
        <RankingGestores gestores={gestores} />
      </div>
    </>
  );
}
