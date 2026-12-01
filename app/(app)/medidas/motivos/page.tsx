import { redirect } from 'next/navigation';
import { requireSession } from '@/lib/auth/session';
import { TopBar } from '@/components/layout/TopBar';
import { listarMotivosMedida } from '@/lib/medidas/itens';
import { MotivosEditor } from '@/components/medidas/MotivosEditor';
import { MOTIVOS_PADRAO } from '@/lib/medidas/tipos';

export const dynamic = 'force-dynamic';

export default async function MedidaMotivosPage() {
  const s = await requireSession();
  if (s.perfil !== 'admin') redirect('/medidas');
  const motivos = await listarMotivosMedida();
  const usandoPadrao = JSON.stringify(motivos) === JSON.stringify([...MOTIVOS_PADRAO]);
  return (
    <>
      <TopBar titulo="Medidas — Motivos" subtitulo="Edite os motivos que podem ser escolhidos na solicitação" badge="ADMIN" />
      <div className="p-3 sm:p-4 lg:p-6">
        <MotivosEditor motivosIniciais={motivos} usandoPadrao={usandoPadrao} />
      </div>
    </>
  );
}
