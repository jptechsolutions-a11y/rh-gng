import { redirect } from 'next/navigation';
import { requireSession } from '@/lib/auth/session';
import { TopBar } from '@/components/layout/TopBar';
import { listarItensUniforme } from '@/lib/uniformes/itens';
import { ItensEditor } from '@/components/uniformes/ItensEditor';
import { ITENS_UNIFORME } from '@/lib/uniformes/tipos';

export const dynamic = 'force-dynamic';

export default async function UniformeItensPage() {
  const s = await requireSession();
  if (s.perfil !== 'admin') redirect('/uniformes');
  const itens = await listarItensUniforme();
  const usandoPadrao = JSON.stringify(itens) === JSON.stringify([...ITENS_UNIFORME]);
  return (
    <>
      <TopBar titulo="Uniformes — Itens" subtitulo="Edite os itens que podem ser pedidos" badge="ADMIN" />
      <div className="p-3 sm:p-4 lg:p-6">
        <ItensEditor itensIniciais={itens} usandoPadrao={usandoPadrao} />
      </div>
    </>
  );
}
