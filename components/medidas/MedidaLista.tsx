'use client';

import { useMemo, useState, useTransition } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Check, ChevronDown, ChevronRight, Gavel, Loader2, Plus, ShieldAlert, Undo2, X } from 'lucide-react';
import { ConectaCard, SectionHeader } from '@/components/ui/conecta-card';
import { PainelFiltros } from '@/components/ui/painel-filtros';
import { RetornoMedida } from '@/components/medidas/RetornoMedida';
import { aplicarMedida, aprovarMedida, recusarMedida, voltarEtapaMedida } from '@/actions/medidas';
import {
  COR_STATUS_MEDIDA, STATUS_MEDIDA, TIPOS_MEDIDA, resumoMedida, rotuloStatusMedida, rotuloTipo,
  type SolicitacaoMedida, type StatusMedida,
} from '@/lib/medidas/tipos';

const TZ = 'America/Sao_Paulo';
const dataHora = (iso: string) => new Date(iso).toLocaleString('pt-BR', { timeZone: TZ, dateStyle: 'short', timeStyle: 'short' });
const dataBr = (d: string | null) => (d ? d.split('-').reverse().join('/') : '—');
const hoje = () => new Date().toLocaleDateString('en-CA', { timeZone: TZ });

const ETAPAS: StatusMedida[] = ['solicitado', 'aprovado', 'aplicado'];
const COR_KPI: Record<StatusMedida, string> = { solicitado: '#d97706', aprovado: '#0284c7', aplicado: '#16a34a', recusado: '#dc2626' };

/** Linha do tempo: Solicitada → Aprovada → Aplicada. */
function Etapas({ m }: { m: SolicitacaoMedida }) {
  if (m.status === 'recusado') {
    return (
      <div className="rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm text-rose-900">
        <span className="font-semibold">Recusada</span>
        {m.decididoPor && <> por {m.decididoPor}</>}
        {m.decididoEm && <> em {dataHora(m.decididoEm)}</>}
        {m.motivoRecusa && <p className="mt-1 whitespace-pre-wrap"><span className="font-semibold">Motivo:</span> {m.motivoRecusa}</p>}
      </div>
    );
  }
  const atual = ETAPAS.indexOf(m.status);
  const quando: Record<string, string | null> = {
    solicitado: dataHora(m.criadoEm),
    aprovado: m.decididoEm ? dataHora(m.decididoEm) : null,
    aplicado: m.dataAplicacao ? dataBr(m.dataAplicacao) : null,
  };
  return (
    <ol className="grid grid-cols-1 gap-2 sm:grid-cols-3">
      {ETAPAS.map((e, i) => {
        const feito = i <= atual;
        return (
          <li key={e} className={`flex items-center justify-between gap-2 rounded-lg border px-3 py-2 sm:block ${feito ? 'border-emerald-200 bg-emerald-50' : 'border-conecta-primary/10 bg-slate-50'}`}>
            <div className={`flex items-center gap-1.5 text-[12px] font-display font-semibold ${feito ? 'text-emerald-800' : 'text-conecta-muted'}`}>
              {feito ? <Check className="h-3.5 w-3.5" /> : <span className="h-3.5 w-3.5 rounded-full border border-conecta-muted/50" />}
              {rotuloStatusMedida(e)}
            </div>
            <div className="text-[11px] text-conecta-muted sm:mt-0.5">{feito ? quando[e] ?? '—' : 'aguardando'}</div>
          </li>
        );
      })}
    </ol>
  );
}

function Cartao({ m, podeGerir, aberto, alternar }: { m: SolicitacaoMedida; podeGerir: boolean; aberto: boolean; alternar: () => void }) {
  const router = useRouter();
  const [pendente, iniciar] = useTransition();
  const [erro, setErro] = useState<string | null>(null);
  const [recusando, setRecusando] = useState(false);
  const [motivo, setMotivo] = useState('');
  const [aplicando, setAplicando] = useState(false);
  const [dataAplicacao, setDataAplicacao] = useState(hoje());

  function rodar(fn: () => Promise<{ ok: true } | { ok: false; erro: string }>, depois?: () => void) {
    setErro(null);
    iniciar(async () => {
      const r = await fn();
      if (!r.ok) return setErro(r.erro);
      depois?.();
      router.refresh();
    });
  }

  const btn = 'inline-flex min-h-11 w-full items-center justify-center gap-1.5 rounded-lg px-3.5 py-2 text-[11px] font-display font-semibold uppercase tracking-[0.12em] disabled:opacity-50 sm:min-h-0 sm:w-auto';

  return (
    <li className="rounded-xl border border-conecta-primary/10 bg-white overflow-hidden">
      <button type="button" onClick={alternar} aria-expanded={aberto} className="flex w-full items-start gap-2 p-3 text-left hover:bg-slate-50/70 sm:gap-3 sm:p-4">
        {aberto ? <ChevronDown className="mt-1 h-4 w-4 shrink-0 text-conecta-accent" /> : <ChevronRight className="mt-1 h-4 w-4 shrink-0 text-conecta-muted" />}
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <span className="font-semibold text-conecta-primary">{m.colaboradorNome}</span>
            <span className="text-[11px] text-conecta-muted tabular-nums">{m.chapa} · Filial {m.filial}</span>
          </div>
          <div className="mt-0.5 text-sm text-conecta-primary">
            <strong>{resumoMedida(m)}</strong> · {m.motivo}
          </div>
          <div className="mt-2 flex flex-wrap items-center gap-1.5">
            <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-display font-semibold ring-1 ${COR_STATUS_MEDIDA[m.status]}`}>{rotuloStatusMedida(m.status)}</span>
            <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-conecta-muted">ocorrência {dataBr(m.dataOcorrencia)}</span>
            {(m.anexos.length > 0 || m.orientacoes) && (
              <span className="inline-flex items-center gap-1 rounded-full bg-orange-50 px-2 py-0.5 text-[10px] font-semibold text-conecta-accent ring-1 ring-orange-200">
                {m.anexos.length > 0 ? `${m.anexos.length} ${m.anexos.length === 1 ? 'documento' : 'documentos'}` : 'com observações'}
              </span>
            )}
          </div>
          <div className="mt-1.5 text-[11px] text-conecta-muted sm:hidden">{dataHora(m.criadoEm)} · por {m.solicitanteNome}</div>
        </div>
        <div className="hidden sm:block shrink-0 text-right text-[11px] text-conecta-muted">
          {dataHora(m.criadoEm)}
          <div>por {m.solicitanteNome}</div>
        </div>
      </button>

      {aberto && (
        <div className="space-y-4 border-t border-conecta-primary/10 bg-slate-50/60 p-3 sm:p-4">
          <Etapas m={m} />

          <div className="grid grid-cols-2 gap-3 text-sm sm:grid-cols-4">
            {[
              ['Função', m.funcao ?? '—'], ['Seção', m.secao ?? '—'],
              ['Tipo', rotuloTipo(m.tipo)], ...(m.tipo === 'suspensao' ? [['Dias de suspensão', String(m.diasSuspensao ?? '—')]] : []),
              ['Motivo', m.motivo], ['Data da ocorrência', dataBr(m.dataOcorrencia)],
              ['Solicitado por', m.solicitanteNome], ['Solicitado em', dataHora(m.criadoEm)],
              ...(m.dataAplicacao ? [['Aplicada em', `${dataBr(m.dataAplicacao)}${m.aplicadoPor ? ` · ${m.aplicadoPor}` : ''}`]] : []),
            ].map(([r, v]) => (
              <div key={r} className="min-w-0">
                <div className="font-display text-[10px] uppercase tracking-[0.2em] text-conecta-muted font-semibold">{r}</div>
                <div className="font-semibold text-conecta-primary break-words">{v}</div>
              </div>
            ))}
          </div>

          <div>
            <div className="font-display text-[10px] uppercase tracking-[0.2em] text-conecta-muted font-semibold mb-1">Descrição dos fatos</div>
            <p className="whitespace-pre-wrap rounded-lg bg-white border border-conecta-primary/10 p-3 text-sm text-conecta-primary">{m.descricao}</p>
          </div>

          <RetornoMedida m={m} podeGerir={podeGerir} />

          {podeGerir && (
            <div className="space-y-3">
              <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center">
                {m.status === 'solicitado' && !recusando && (
                  <>
                    <button type="button" disabled={pendente} onClick={() => rodar(() => aprovarMedida(m.id))} className={`${btn} bg-emerald-600 text-white hover:brightness-110`}>
                      <Check className="h-3.5 w-3.5" /> Aprovar
                    </button>
                    <button type="button" disabled={pendente} onClick={() => setRecusando(true)} className={`${btn} border border-rose-300 text-rose-700 hover:bg-rose-50`}>
                      <X className="h-3.5 w-3.5" /> Recusar
                    </button>
                  </>
                )}
                {m.status === 'aprovado' && !aplicando && (
                  <button type="button" disabled={pendente} onClick={() => setAplicando(true)} className={`${btn} bg-conecta-accent text-white hover:brightness-110`}>
                    <Gavel className="h-3.5 w-3.5" /> Registrar aplicação
                  </button>
                )}
                {m.status !== 'solicitado' && (
                  <button type="button" disabled={pendente} onClick={() => rodar(() => voltarEtapaMedida(m.id))} className="inline-flex items-center gap-1 text-[12px] font-semibold text-conecta-muted underline disabled:opacity-50">
                    <Undo2 className="h-3.5 w-3.5" /> Voltar etapa
                  </button>
                )}
              </div>

              {recusando && (
                <div className="rounded-lg border border-rose-300 bg-white p-3">
                  <label className="block">
                    <span className="font-display text-[10px] uppercase tracking-[0.22em] text-rose-700 font-semibold">Motivo da recusa (obrigatório)</span>
                    <textarea value={motivo} onChange={(e) => setMotivo(e.target.value)} rows={2} maxLength={500} className="mt-1 w-full resize-y rounded-lg border border-conecta-primary/15 px-3 py-2 text-sm" />
                  </label>
                  <div className="mt-2 flex items-center gap-3">
                    <button type="button" disabled={pendente || motivo.trim().length < 3} onClick={() => rodar(() => recusarMedida(m.id, motivo), () => { setRecusando(false); setMotivo(''); })} className={`${btn} bg-rose-600 text-white hover:brightness-110`}>
                      Confirmar recusa
                    </button>
                    <button type="button" onClick={() => setRecusando(false)} className="text-sm text-conecta-muted underline">Cancelar</button>
                  </div>
                </div>
              )}

              {aplicando && (
                <div className="rounded-lg border border-conecta-accent/40 bg-white p-3">
                  <label className="block">
                    <span className="font-display text-[10px] uppercase tracking-[0.22em] text-conecta-muted font-semibold">Data em que a medida foi aplicada</span>
                    <input type="date" value={dataAplicacao} max={hoje()} onChange={(e) => setDataAplicacao(e.target.value)} className="mt-1 block rounded-lg border border-conecta-primary/15 px-3 py-2 text-sm" />
                  </label>
                  <div className="mt-2 flex items-center gap-3">
                    <button type="button" disabled={pendente || !dataAplicacao} onClick={() => rodar(() => aplicarMedida(m.id, dataAplicacao), () => setAplicando(false))} className={`${btn} bg-conecta-accent text-white hover:brightness-110`}>
                      {pendente && <Loader2 className="h-3.5 w-3.5 animate-spin" />} Confirmar aplicação
                    </button>
                    <button type="button" onClick={() => setAplicando(false)} className="text-sm text-conecta-muted underline">Cancelar</button>
                  </div>
                </div>
              )}
            </div>
          )}
          {erro && <div role="alert" className="rounded-lg bg-rose-50 border border-rose-200 text-rose-900 p-2 text-sm">{erro}</div>}
        </div>
      )}
    </li>
  );
}

type Dim = 'filial' | 'status' | 'tipo' | 'solicitante';
const valor: Record<Dim, (m: SolicitacaoMedida) => string> = {
  filial: (m) => m.filial,
  status: (m) => rotuloStatusMedida(m.status),
  tipo: (m) => rotuloTipo(m.tipo),
  solicitante: (m) => m.solicitanteNome,
};

/** Solicitações de medida: filtros no padrão do sistema, cartões por situação e as ações de quem gerencia (admin e filial). */
export function MedidaLista({ solicitacoes, podeGerir }: { solicitacoes: SolicitacaoMedida[]; podeGerir: boolean }) {
  // Quem gerencia abre direto nas novas; os demais veem tudo.
  const [filtros, setFiltros] = useState<Partial<Record<Dim, string>>>(
    () => (podeGerir && solicitacoes.some((m) => m.status === 'solicitado') ? { status: rotuloStatusMedida('solicitado') } : {}),
  );
  const [busca, setBusca] = useState('');
  const [abertos, setAbertos] = useState<Set<string>>(new Set());

  const definir = (d: Dim, v: string) =>
    setFiltros((f) => { const n = { ...f }; if (!v) delete n[d]; else n[d] = v; return n; });
  const alternar = (d: Dim, v: string) => definir(d, filtros[d] === v ? '' : v);
  const casa = (m: SolicitacaoMedida, ignorar?: Dim) =>
    (Object.keys(filtros) as Dim[]).every((d) => d === ignorar || !filtros[d] || valor[d](m) === filtros[d]);

  // Cada seletor lista só o que existe com os OUTROS filtros aplicados (o valor escolhido sempre continua na lista).
  const opcoes = useMemo(() => {
    const unicos = (d: Dim) => {
      const l = Array.from(new Set(solicitacoes.filter((m) => casa(m, d)).map(valor[d])));
      if (filtros[d] && !l.includes(filtros[d]!)) l.push(filtros[d]!);
      return l.sort((a, b) => a.localeCompare(b, 'pt-BR', { numeric: true }));
    };
    const presentes = (d: Dim) => new Set(solicitacoes.filter((m) => casa(m, d)).map(valor[d]));
    const so = (d: Dim, rotulos: string[]) => { const p = presentes(d); return rotulos.filter((r) => p.has(r) || filtros[d] === r); };
    return {
      filial: unicos('filial'), solicitante: unicos('solicitante'),
      status: so('status', STATUS_MEDIDA.map((x) => x.rotulo)),
      tipo: so('tipo', TIPOS_MEDIDA.map((x) => x.rotulo)),
    };
  }, [solicitacoes, filtros]); // eslint-disable-line react-hooks/exhaustive-deps

  const contagem = useMemo(() => {
    const c: Record<string, number> = {};
    for (const m of solicitacoes) if (casa(m, 'status')) c[m.status] = (c[m.status] ?? 0) + 1;
    return c;
  }, [solicitacoes, filtros]); // eslint-disable-line react-hooks/exhaustive-deps

  const lista = useMemo(() => {
    const q = busca.trim().toLowerCase();
    return solicitacoes.filter((m) => casa(m) && (!q || m.colaboradorNome.toLowerCase().includes(q) || m.chapa.includes(q)));
  }, [solicitacoes, filtros, busca]); // eslint-disable-line react-hooks/exhaustive-deps

  const alternarAberto = (id: string) =>
    setAbertos((p) => { const n = new Set(p); if (n.has(id)) n.delete(id); else n.add(id); return n; });

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-end gap-3">
        <Link href="/medidas/solicitar" className="inline-flex min-h-11 w-full items-center justify-center gap-1.5 rounded-lg bg-conecta-accent text-white px-3.5 py-2 sm:min-h-0 sm:w-auto text-[11px] font-display font-semibold uppercase tracking-[0.12em] hover:brightness-110">
          <Plus className="h-3.5 w-3.5" /> Nova solicitação
        </Link>
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {STATUS_MEDIDA.map((st) => {
          const ativo = filtros.status === st.rotulo;
          return (
            <button
              key={st.valor}
              type="button"
              onClick={() => alternar('status', st.rotulo)}
              aria-pressed={ativo}
              className={`rounded-xl border bg-white p-3 text-left transition-shadow hover:shadow-md sm:p-4 ${ativo ? 'ring-2' : 'border-conecta-primary/10'}`}
              style={ativo ? { borderColor: COR_KPI[st.valor], ['--tw-ring-color' as string]: COR_KPI[st.valor] } : undefined}
            >
              <div className="font-display text-[10px] uppercase tracking-[0.18em] text-conecta-muted font-semibold">{st.rotulo}</div>
              <div className="mt-1 font-display text-2xl font-extrabold tabular-nums leading-none sm:mt-1.5 sm:text-3xl" style={{ color: COR_KPI[st.valor] }}>{contagem[st.valor] ?? 0}</div>
            </button>
          );
        })}
      </div>

      <ConectaCard noPadding>
        <div className="space-y-3 p-4 pb-3 sm:p-5 sm:pb-3">
          <SectionHeader label={`${podeGerir ? 'Solicitações de medidas' : 'Acompanhar solicitações'} (${lista.length})`} icon={ShieldAlert} />
          <PainelFiltros
            campos={[
              { id: 'filial', rotulo: 'Filial', valor: filtros.filial ?? '', opcoes: opcoes.filial.map((v) => ({ valor: v })), onChange: (v) => definir('filial', v) },
              { id: 'status', rotulo: 'Situação', valor: filtros.status ?? '', opcoes: opcoes.status.map((v) => ({ valor: v })), onChange: (v) => definir('status', v) },
              { id: 'tipo', rotulo: 'Tipo', valor: filtros.tipo ?? '', opcoes: opcoes.tipo.map((v) => ({ valor: v })), generoMasculino: true, onChange: (v) => definir('tipo', v) },
              { id: 'solicitante', rotulo: 'Solicitante', valor: filtros.solicitante ?? '', opcoes: opcoes.solicitante.map((v) => ({ valor: v })), generoMasculino: true, onChange: (v) => definir('solicitante', v) },
            ]}
            busca={busca}
            onBusca={setBusca}
            onLimpar={() => { setFiltros({}); setBusca(''); }}
          />
        </div>
        <ul className="grid grid-cols-1 gap-3 p-4 pt-1 sm:p-5 sm:pt-1">
          {lista.map((m) => (
            <Cartao key={m.id} m={m} podeGerir={podeGerir} aberto={abertos.has(m.id)} alternar={() => alternarAberto(m.id)} />
          ))}
          {lista.length === 0 && <li className="py-10 text-center text-sm text-conecta-muted">Nenhuma solicitação com esses filtros.</li>}
        </ul>
      </ConectaCard>
    </div>
  );
}
