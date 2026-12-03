import { notFound } from 'next/navigation';
import { requireSession } from '@/lib/auth/session';
import { PerlogLogo } from '@/components/brand/PerlogLogo';
import { obterMedida } from '@/lib/medidas/buscar';
import { resumoMedida, rotuloStatusMedida, rotuloTipo } from '@/lib/medidas/tipos';
import { PrintBar } from './PrintBar';

export const dynamic = 'force-dynamic';

const TZ = 'America/Sao_Paulo';
const dataBr = (d: string | null) => (d ? d.split('-').reverse().join('/') : '—');
const dataHora = (iso: string) => new Date(iso).toLocaleString('pt-BR', { timeZone: TZ, dateStyle: 'short', timeStyle: 'short' });

/** Ficha da medida (advertência ou suspensão) pronta para imprimir: dados, orientações e linhas de assinatura. */
export default async function MedidaImprimirPage({ params }: { params: Promise<{ id: string }> }) {
  const s = await requireSession();
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const m = await obterMedida(s, id);
  if (!m) notFound();

  return (
    <>
      <PrintBar />
      <div className="print-doc mx-auto my-4 max-w-[820px] bg-white shadow-elev sm:my-6 print:my-0 print:max-w-none print:shadow-none">
        <header className="border-b-2 border-perlog-orange px-5 pb-5 pt-6 sm:px-12 sm:pt-10 print:px-8">
          <div className="flex items-start justify-between gap-4 sm:gap-6">
            <PerlogLogo className="h-8 w-auto sm:h-10" />
            <div className="text-right">
              <div className="text-[10px] uppercase tracking-[0.2em] text-perlog-slate">Gente &amp; Gestão</div>
              <div className="text-sm font-semibold text-perlog-navy sm:text-base">{rotuloTipo(m.tipo)}</div>
              {m.tipo === 'suspensao' && <div className="text-[11px] text-perlog-slate">{resumoMedida(m)}</div>}
            </div>
          </div>
        </header>

        <main className="space-y-6 px-5 py-6 text-[12px] leading-relaxed text-perlog-navy sm:px-12 sm:py-7 print:px-8">
          <section>
            <Titulo t="Colaborador" />
            <table className="w-full border-collapse">
              <tbody>
                <Linha l="Nome" v={m.colaboradorNome} bold />
                <Linha l="Matrícula / Filial" v={`${m.chapa} · filial ${m.filial}`} />
                <Linha l="Função / Seção" v={`${m.funcao ?? '—'} · ${m.secao ?? '—'}`} />
              </tbody>
            </table>
          </section>

          <section>
            <Titulo t="Medida" />
            <table className="w-full border-collapse">
              <tbody>
                <Linha l="Tipo" v={resumoMedida(m)} bold />
                <Linha l="Motivo" v={m.motivo} />
                <Linha l="Data da ocorrência" v={dataBr(m.dataOcorrencia)} />
                <Linha l="Situação" v={`${rotuloStatusMedida(m.status)}${m.dataAplicacao ? ` em ${dataBr(m.dataAplicacao)}` : ''}`} />
                <Linha l="Solicitado por" v={`${m.solicitanteNome} em ${dataHora(m.criadoEm)}`} />
                <Linha l="Descrição dos fatos" v={m.descricao} pre />
              </tbody>
            </table>
          </section>

          {m.orientacoes && (
            <section>
              <Titulo t="Observações · orientações de aplicação" />
              <p className="whitespace-pre-wrap rounded-sm border border-slate-300 px-3 py-2">{m.orientacoes}</p>
              {m.orientacoesPor && <p className="mt-1 text-[10px] text-perlog-slate">{m.orientacoesPor}{m.orientacoesEm ? ` · ${dataHora(m.orientacoesEm)}` : ''}</p>}
            </section>
          )}

          {m.anexos.length > 0 && (
            <section>
              <Titulo t="Documentos anexados" />
              <ul className="list-disc pl-5">{m.anexos.map((a) => <li key={a.id}>{a.nome}</li>)}</ul>
            </section>
          )}

          <section className="break-inside-avoid pt-10">
            <p className="mb-8 text-[11px] text-perlog-slate">Data: ____ / ____ / ________</p>
            <div className="grid grid-cols-1 gap-10 sm:grid-cols-3 sm:gap-6 print:grid-cols-3 print:gap-6">
              {['Colaborador', 'Gestor / Solicitante', 'Gente e Gestão'].map((r) => (
                <div key={r} className="text-center">
                  <div className="border-t border-perlog-navy pt-1 text-[11px]">{r}</div>
                </div>
              ))}
            </div>
          </section>
        </main>
      </div>

      <style>{`
        @media print {
          @page { size: A4; margin: 12mm 12mm 16mm 12mm; }
          body { background: white !important; }
          .print-doc { box-shadow: none !important; }
        }
      `}</style>
    </>
  );
}

function Titulo({ t }: { t: string }) {
  return <h2 className="mb-2 rounded-sm bg-perlog-navy px-3 py-1.5 text-[13px] font-semibold text-white">{t}</h2>;
}

function Linha({ l, v, pre, bold }: { l: string; v: string; pre?: boolean; bold?: boolean }) {
  return (
    <tr>
      <td className="w-[34%] border border-slate-300 bg-slate-50 px-3 py-1.5 align-top font-medium sm:w-[28%]">{l}</td>
      <td className={`break-words border border-slate-300 px-3 py-1.5 ${bold ? 'font-semibold' : ''} ${pre ? 'whitespace-pre-wrap' : ''}`}>{v}</td>
    </tr>
  );
}
