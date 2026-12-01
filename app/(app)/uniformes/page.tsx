import { requireSession } from '@/lib/auth/session';
import { TopBar } from '@/components/layout/TopBar';
import { temGestaoDeSolicitacoes } from '@/lib/auth/gestao-filial';
import { listarSolicitacoesUniforme } from '@/lib/uniformes/buscar';
import { UniformeLista } from '@/components/uniformes/UniformeLista';

export const dynamic = 'force-dynamic';

export default async function UniformesPage() {
  const s = await requireSession();
  // Admin (Gente e Gestão) e usuário de filial alteram o andamento; a filial só vê e altera os pedidos dela.
  const admin = temGestaoDeSolicitacoes(s);
  const solicitacoes = await listarSolicitacoesUniforme(s);
  return (
    <>
      <TopBar
        titulo={admin ? 'Uniformes — Solicitações' : 'Uniformes — Acompanhar'}
        subtitulo={admin ? 'Aprove, avise que está pronto, registre a entrega e a devolução dos pedidos' : 'Acompanhe o andamento dos pedidos de uniforme'}
        badge={s.perfil === 'admin' ? 'ADMIN' : s.perfil === 'filial' ? `Filial ${s.filialCodigo}` : undefined}
      />
      <div className="p-3 sm:p-4 lg:p-6">
        <UniformeLista solicitacoes={solicitacoes} admin={admin} />
      </div>
    </>
  );
}
