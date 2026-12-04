import { requireSession } from '@/lib/auth/session';
import { TopBar } from '@/components/layout/TopBar';
import { SecaoAreaManager } from '@/components/vagas/SecaoAreaManager';
import { listarMapeamentos, listarSecoesNaoMapeadas } from '@/actions/vagas/classificacao-secao';
import { CLASSIFICACOES } from '@/lib/relatorio-completo/classificacao-secao';

export const dynamic = 'force-dynamic';

export default async function VagasAreasPage() {
  await requireSession('admin');
  const [mapeamentos, naoMapeadas] = await Promise.all([listarMapeamentos(), listarSecoesNaoMapeadas()]);
  return (
    <>
      <TopBar titulo="Quadro de Vagas — Seções e Áreas" subtitulo="Em qual área cada seção entra" badge="ADMIN" />
      <div className="space-y-5 p-4 lg:p-6">
        <div className="rounded-xl border border-conecta-primary/10 bg-white p-4 lg:p-5">
          <SecaoAreaManager
            mapeamentos={mapeamentos}
            naoMapeadas={naoMapeadas}
            classificacoes={CLASSIFICACOES}
          />
        </div>
      </div>
    </>
  );
}
