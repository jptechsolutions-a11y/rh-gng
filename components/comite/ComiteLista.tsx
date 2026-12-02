'use client';

import { Fragment, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ChevronDown, ChevronRight, FileText, History, Pencil, Plus, Trash2, Undo2 } from 'lucide-react';
import { ConectaCard, SectionHeader } from '@/components/ui/conecta-card';
import { PainelFiltros } from '@/components/ui/painel-filtros';
import { excluirLancamentoComite } from '@/actions/comite/lancamentos';
import { BotoesDecisao, PainelDecisao, useDecisaoComite } from '@/components/comite/DecisaoPainel';
import { HistoricoPedidos } from '@/components/comite/HistoricoPedidos';
import { fmtTempo, nomeMes, rotuloDecisao, type ComiteLancamento, type Decisao, type GestorOpt } from '@/lib/comite/tipos';

const dataHoraBr = (iso: string | null) =>
  iso ? new Date(iso).toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo', dateStyle: 'short', timeStyle: 'short' }) : null;

const COR_STATUS: Record<'pendente' | Decisao, string> = {
  pendente: 'bg-slate-100 text-conecta-muted',
  aprovado: 'bg-emerald-50 text-emerald-700',
  nao_aprovado: 'bg-rose-50 text-rose-700',
};

/** Lançamentos do mês: status, decisão do comitê (só admin), detalhes e editar/excluir. */
export function ComiteLista({
  lancamentos, mes, meses, podeDecidir, gestores = [],
}: { lancamentos: ComiteLancamento[]; mes: string; meses: string[]; podeDecidir: boolean; gestores?: GestorOpt[] }) {
  const router = useRouter();
  const [busca, setBusca] = useState('');
  const [fFilial, setFFilial] = useState('');
  const [fDecisao, setFDecisao] = useState('');
  const [abertos, setAbertos] = useState<Set<string>>(new Set());
  const d = useDecisaoComite((id) => setAbertos((prev) => new Set(prev).add(id)));
  const { pendente, iniciar, erro, setErro, decidindo, decidir } = d;

  const lista = useMemo(() => {
    const q = busca.trim().toLowerCase();
    return lancamentos.filter(
      (l) =>
        (!q || l.nome.toLowerCase().includes(q) || l.chapa.includes(q) || l.filial.includes(q)) &&
        (!fFilial || l.filial === fFilial) &&
        (!fDecisao || (l.decisao ?? 'pendente') === fDecisao),
    );
  }, [lancamentos, busca, fFilial, fDecisao]);
  // Cada seletor lista só o que existe com o OUTRO filtro aplicado (o valor escolhido sempre continua na lista).
  const filiaisLista = useMemo(() => {
    const l = Array.from(new Set(lancamentos.filter((x) => !fDecisao || (x.decisao ?? 'pendente') === fDecisao).map((x) => x.filial)));
    if (fFilial && !l.includes(fFilial)) l.push(fFilial);
    return l.sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
  }, [lancamentos, fDecisao, fFilial]);
  const decisoesLista = useMemo(() => {
    const presentes = new Set<string>(lancamentos.filter((x) => !fFilial || x.filial === fFilial).map((x) => x.decisao ?? 'pendente'));
    return [{ valor: 'pendente', rotulo: 'Pendente' }, { valor: 'aprovado', rotulo: 'Aprovado' }, { valor: 'nao_aprovado', rotulo: 'Não aprovado' }]
      .filter((o) => presentes.has(o.valor) || fDecisao === o.valor);
  }, [lancamentos, fFilial, fDecisao]);

  function alternar(id: string) {
    setAbertos((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function excluir(l: ComiteLancamento) {
    if (!confirm(`Excluir o lançamento de ${l.nome}? Essa ação não pode ser desfeita.`)) return;
    iniciar(async () => {
      const r = await excluirLancamentoComite(l.id);
      if (!r.ok) return setErro(r.erro);
      router.refresh();
    });
  }

  const opcoes = meses.includes(mes) ? meses : [mes, ...meses];
  const colunas = 9;

  return (
    <ConectaCard noPadding>
      <div className="p-5 pb-3 space-y-3">
        <div className="flex flex-wrap items-center gap-3">
          <SectionHeader label={`Lançamentos de ${nomeMes(mes)} (${lista.length})`} />
          <div className="ml-auto flex flex-wrap items-center gap-2">
            {podeDecidir && (
              <Link href={`/comite/ata?mes=${mes}`} className="inline-flex items-center gap-1.5 rounded-lg border border-conecta-primary/15 text-conecta-primary px-3 py-1.5 text-[11px] font-display font-semibold uppercase tracking-[0.12em] hover:bg-slate-50">
                <FileText className="h-3.5 w-3.5" /> Gerar ata
              </Link>
            )}
            <Link href="/comite/lancar" className="inline-flex items-center gap-1.5 rounded-lg bg-conecta-accent text-white px-3 py-1.5 text-[11px] font-display font-semibold uppercase tracking-[0.12em] hover:brightness-110">
              <Plus className="h-3.5 w-3.5" /> Novo lançamento
            </Link>
          </div>
        </div>
        <PainelFiltros
          campos={[
            { id: 'mes', rotulo: 'Mês', valor: mes, semTodos: true, opcoes: opcoes.map((m) => ({ valor: m, rotulo: nomeMes(m) })), onChange: (v) => router.push(`/comite/lancamentos?mes=${v}`) },
            { id: 'filial', rotulo: 'Filial', valor: fFilial, opcoes: filiaisLista.map((f) => ({ valor: f })), onChange: setFFilial },
            { id: 'decisao', rotulo: 'Decisão', valor: fDecisao, opcoes: decisoesLista, onChange: setFDecisao },
          ]}
          busca={busca}
          onBusca={setBusca}
          placeholderBusca="Buscar por nome, matrícula ou filial"
          onLimpar={() => { setBusca(''); setFFilial(''); setFDecisao(''); }}
        />
        {erro && <div role="alert" className="rounded-lg bg-rose-50 border border-rose-200 text-rose-900 p-2 text-sm">{erro}</div>}
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-[10px] font-display uppercase tracking-[0.18em] text-conecta-muted border-y border-conecta-primary/10 bg-slate-50">
              <th className="px-5 py-2">Colaborador</th>
              <th className="px-3 py-2 hidden md:table-cell">Filial</th>
              <th className="px-3 py-2 hidden md:table-cell">Função</th>
              <th className="px-3 py-2 text-center hidden lg:table-cell">Susp.</th>
              <th className="px-3 py-2 text-center hidden lg:table-cell">Adv.</th>
              <th className="px-3 py-2 hidden lg:table-cell">Tempo de empresa</th>
              <th className="px-3 py-2">Decisão</th>
              <th className="px-3 py-2 hidden xl:table-cell">Lançado por</th>
              <th className="px-3 py-2 text-right">Ações</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-conecta-primary/8">
            {lista.map((l) => {
              const aberto = abertos.has(l.id);
              const status = l.decisao ?? 'pendente';
              const painel = decidindo?.id === l.id ? decidindo : null;
              return (
                <Fragment key={l.id}>
                  <tr className="hover:bg-slate-50/70">
                    <td className="px-5 py-2">
                      <button type="button" onClick={() => alternar(l.id)} aria-expanded={aberto} className="flex items-start gap-1.5 text-left">
                        {aberto ? <ChevronDown className="mt-0.5 h-3.5 w-3.5 shrink-0 text-conecta-accent" /> : <ChevronRight className="mt-0.5 h-3.5 w-3.5 shrink-0 text-conecta-muted" />}
                        <span>
                          <span className="block font-semibold text-conecta-primary">{l.nome}</span>
                          <span className="block text-[11px] text-conecta-muted tabular-nums">{l.chapa}</span>
                          <span className="block text-[11px] text-conecta-muted md:hidden">Filial {l.filial} · {l.funcao}</span>
                        </span>
                      </button>
                      {l.historico.length > 0 && (
                        <span title="Já foi pedido antes e não aprovado — veja os detalhes" className="ml-5 mt-1 inline-flex items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-semibold text-amber-800">
                          <History className="h-3 w-3" /> já pedido antes ({l.historico.length})
                        </span>
                      )}
                    </td>
                    <td className="px-3 py-2 tabular-nums hidden md:table-cell">{l.filial}</td>
                    <td className="px-3 py-2 hidden md:table-cell">{l.funcao}</td>
                    <td className="px-3 py-2 text-center tabular-nums hidden lg:table-cell">{l.suspensoes}</td>
                    <td className="px-3 py-2 text-center tabular-nums hidden lg:table-cell">{l.advertencias}</td>
                    <td className="px-3 py-2 hidden lg:table-cell">{fmtTempo(l.tempoMeses)}</td>
                    <td className="px-3 py-2">
                      <span className={`inline-block rounded-full px-2.5 py-0.5 text-[11px] font-display font-semibold ${COR_STATUS[status]}`}>
                        {rotuloDecisao(l.decisao)}
                      </span>
                    </td>
                    <td className="px-3 py-2 text-[12px] text-conecta-muted hidden xl:table-cell">{l.criadoPor}</td>
                    <td className="px-3 py-2 text-right">
                      <div className="flex flex-col items-end gap-1.5 md:flex-row md:flex-wrap md:items-center md:justify-end md:gap-x-3">
                      {podeDecidir && (
                        <span className="flex flex-col items-end gap-1.5 md:flex-row md:items-center md:gap-3">
                          <BotoesDecisao l={l} d={d} />
                        </span>
                      )}
                      <Link href={`/comite/${l.id}/editar`} className="inline-flex items-center gap-1 text-conecta-primary hover:text-conecta-accent font-semibold">
                        <Pencil className="h-3.5 w-3.5" /> Editar
                      </Link>
                      <button type="button" onClick={() => excluir(l)} className="inline-flex items-center gap-1 text-rose-700 hover:underline font-semibold">
                        <Trash2 className="h-3.5 w-3.5" /> Excluir
                      </button>
                      </div>
                    </td>
                  </tr>
                  {aberto && (
                    <tr className="bg-slate-50/60">
                      <td colSpan={colunas} className="px-5 py-4">
                        <div className="max-w-4xl space-y-3">
                          <div>
                            <div className="font-display text-[10px] uppercase tracking-[0.22em] text-conecta-muted font-semibold">Justificativa do pedido</div>
                            <p className="mt-1 whitespace-pre-wrap text-sm text-conecta-primary">{l.justificativa}</p>
                          </div>

                          {l.decisao && (
                            <div className={`rounded-lg border p-3 text-sm ${l.decisao === 'aprovado' ? 'border-emerald-200 bg-emerald-50 text-emerald-900' : 'border-rose-200 bg-rose-50 text-rose-900'}`}>
                              <span className="font-semibold">{rotuloDecisao(l.decisao)}</span>
                              {l.decididoPor && <> por {l.decididoPor}</>}
                              {dataHoraBr(l.decididoEm) && <> em {dataHoraBr(l.decididoEm)}</>}
                              {l.decisao === 'nao_aprovado' && l.decisaoMotivo && (
                                <p className="mt-1 whitespace-pre-wrap"><span className="font-semibold">Motivo:</span> {l.decisaoMotivo}</p>
                              )}
                              {podeDecidir && (
                                <button type="button" disabled={pendente} onClick={() => decidir(l.id, null)} className="mt-2 inline-flex items-center gap-1 text-[12px] font-semibold underline disabled:opacity-50">
                                  <Undo2 className="h-3.5 w-3.5" /> Voltar para pendente
                                </button>
                              )}
                            </div>
                          )}

                          {painel && <PainelDecisao painel={painel} gestores={gestores} d={d} />}

                          <HistoricoPedidos historico={l.historico} />
                        </div>
                      </td>
                    </tr>
                  )}
                </Fragment>
              );
            })}
            {lista.length === 0 && (
              <tr><td colSpan={colunas} className="px-5 py-10 text-center text-conecta-muted">Nenhum lançamento neste mês.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </ConectaCard>
  );
}
