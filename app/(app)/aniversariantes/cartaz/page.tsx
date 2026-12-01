import { requireSession } from '@/lib/auth/session';
import { TopBar } from '@/components/layout/TopBar';
import { listarAniversariantes } from '@/lib/aniversariantes/buscar';
import { agruparPorFilial, hojeBrasilCompleto, mesValido, nomeDoMes } from '@/lib/aniversariantes/tipos';
import { Cartaz } from '@/components/aniversariantes/Cartaz';
import { CartazBarra } from '@/components/aniversariantes/CartazBarra';
import { ConectaCard } from '@/components/ui/conecta-card';

export const dynamic = 'force-dynamic';

/** Cartaz de aniversariantes do mês para imprimir: uma folha por filial; cada um só vê as filiais do seu acesso. */
export default async function CartazPage({ searchParams }: { searchParams: Promise<{ mes?: string; filial?: string }> }) {
  const s = await requireSession();
  const { mes: mesParam, filial: filialParam } = await searchParams;
  const mes = mesValido(mesParam, hojeBrasilCompleto().mes);
  const { itens } = await listarAniversariantes(s, { mes });
  const grupos = agruparPorFilial(itens);
  const filiais = grupos.map((g) => ({ codigo: g.filial, nome: g.filialNome }));
  const filial = grupos.some((g) => g.filial === filialParam) ? filialParam! : '';
  const folhas = filial ? grupos.filter((g) => g.filial === filial) : grupos;

  return (
    <>
      <TopBar titulo="Cartaz de aniversariantes" subtitulo={`${nomeDoMes(mes)} — para imprimir`} badge={s.perfil === 'filial' ? `Filial ${s.filialCodigo}` : s.perfil === 'admin' ? 'ADMIN' : undefined} />
      <div className="space-y-5 p-3 sm:p-4 lg:p-6 print:space-y-0 print:p-0">
        <CartazBarra mes={mes} filial={filial} filiais={filiais} total={folhas.length} />
        {folhas.length === 0 ? (
          <ConectaCard className="print:hidden">
            <p className="py-10 text-center text-sm text-conecta-muted">Nenhum aniversariante em {nomeDoMes(mes)} nas suas filiais.</p>
          </ConectaCard>
        ) : (
          <div className="space-y-8 print:space-y-0">
            {folhas.map((g) => <Cartaz key={g.filial} mes={mes} filial={g.filial} filialNome={g.filialNome} lista={g.lista} />)}
          </div>
        )}
      </div>
      <style>{`@media print { @page { size: A4 portrait; margin: 0; } body { background: #fff !important; } }`}</style>
    </>
  );
}
