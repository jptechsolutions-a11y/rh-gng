import { requireSession } from '@/lib/auth/session';
import { TopBar } from '@/components/layout/TopBar';
import { temGestaoDeSolicitacoes } from '@/lib/auth/gestao-filial';
import { listarSolicitacoesMedida } from '@/lib/medidas/buscar';
import { MedidaLista } from '@/components/medidas/MedidaLista';

export const dynamic = 'force-dynamic';

export default async function MedidasPage() {
  const s = await requireSession();
  // Admin (Gente e Gestão) e usuário de filial alteram o andamento; a filial só vê e altera as solicitações dela.
  const podeGerir = temGestaoDeSolicitacoes(s);
  const solicitacoes = await listarSolicitacoesMedida(s);
  return (
    <>
      <TopBar
        titulo={podeGerir ? 'Medidas — Solicitações' : 'Medidas — Acompanhar'}
        subtitulo={podeGerir ? 'Aprove ou recuse e registre a aplicação de advertências e suspensões' : 'Acompanhe o andamento das solicitações de advertência e suspensão'}
        badge={s.perfil === 'admin' ? 'ADMIN' : s.perfil === 'filial' ? `Filial ${s.filialCodigo}` : undefined}
      />
      <div className="p-3 sm:p-4 lg:p-6">
        <MedidaLista solicitacoes={solicitacoes} podeGerir={podeGerir} />
      </div>
    </>
  );
}
