import { requireSession } from '@/lib/auth/session';
import { TopBar } from '@/components/layout/TopBar';
import { filiaisPermitidas, nomeUsuario } from '@/lib/comite/acesso';
import { listarMotivosMedida } from '@/lib/medidas/itens';
import { MedidaForm } from '@/components/medidas/MedidaForm';

export const dynamic = 'force-dynamic';

export default async function MedidaSolicitarPage() {
  const s = await requireSession();
  const [filiais, motivos] = await Promise.all([filiaisPermitidas(s), listarMotivosMedida()]);
  return (
    <>
      <TopBar titulo="Medidas — Solicitar" subtitulo="Informe a matrícula, o tipo da medida, o motivo e o que aconteceu" />
      <div className="p-3 sm:p-4 lg:p-6">
        {filiais.length === 0 ? (
          <p className="text-sm text-conecta-muted">Seu acesso não tem nenhuma filial habilitada.</p>
        ) : (
          <MedidaForm filiais={filiais} solicitante={nomeUsuario(s)} motivos={motivos} />
        )}
      </div>
    </>
  );
}
