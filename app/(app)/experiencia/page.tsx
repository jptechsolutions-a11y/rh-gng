import { requireSession } from '@/lib/auth/session';
import { TopBar } from '@/components/layout/TopBar';
import { buscarExperiencia } from '@/lib/experiencia/buscar';
import { ExpDashboard } from '@/components/experiencia/ExpDashboard';

export const dynamic = 'force-dynamic';

export default async function ExperienciaPage({ searchParams }: { searchParams: Promise<{ etapa?: string; base?: string }> }) {
  const s = await requireSession();
  const { etapa: etapaQ, base } = await searchParams;
  const etapa = etapaQ === '70' ? '70' : '35';
  const d = await buscarExperiencia(s, etapa, base);
  const badge =
    s.perfil === 'admin' ? 'ADMIN' :
    s.perfil === 'filial' ? `Filial ${s.filialCodigo}` :
    s.escopo === 'nacional' ? 'NACIONAL' : 'REGIONAL';

  return (
    <>
      <TopBar titulo="Avaliação de Experiência" subtitulo="Avaliações pendentes de 35 e 70 dias por filial e gestor · bandeira PERLOG" badge={badge} />
      <div className="p-4 lg:p-6">
        <ExpDashboard
          key={etapa}
          etapa={etapa}
          pendencias={d.pendencias}
          contagem={d.contagem}
          hoje={d.hoje}
          dataRef={d.dataRef}
          imports={d.imports}
          atualId={d.atualId}
        />
      </div>
    </>
  );
}
