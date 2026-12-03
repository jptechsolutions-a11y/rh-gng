'use client';

import { useState, useTransition } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { AlertTriangle, CheckCircle2, History, Loader2, Search, ShieldAlert } from 'lucide-react';
import { ConectaCard, SectionHeader } from '@/components/ui/conecta-card';
import { buscarColaboradorMedida, criarSolicitacaoMedida } from '@/actions/medidas';
import type { FilialOpcao } from '@/lib/comite/tipos';
import {
  COR_STATUS_MEDIDA, DIAS_SUSPENSAO_MAX, DIAS_SUSPENSAO_MIN, MOTIVO_OUTRO, TIPOS_MEDIDA,
  contaNoHistorico, resumoMedida, rotuloStatusMedida,
  type ColaboradorMedida, type SolicitacaoMedida,
} from '@/lib/medidas/tipos';

const inputCls = 'w-full min-h-11 rounded-lg border border-conecta-primary/15 bg-white px-3 py-2.5 text-sm';
const labelCls = 'font-display text-[10px] uppercase tracking-[0.22em] text-conecta-muted font-semibold';
const DIAS_RAPIDOS = [1, 2, 3, 5, 7, 10, 15, 30];
const dataBr = (d: string) => d.split('-').reverse().join('/');
const hojeBrasil = () => new Date().toLocaleDateString('en-CA', { timeZone: 'America/Sao_Paulo' });

function Info({ l, v }: { l: string; v: React.ReactNode }) {
  return (
    <div className="min-w-0">
      <div className={labelCls}>{l}</div>
      <div className="text-sm font-semibold text-conecta-primary break-words">{v}</div>
    </div>
  );
}

/** Solicitação de medida (advertência ou suspensão): a matrícula puxa o colaborador e o resto segue o formato de Uniformes. */
export function MedidaForm({ filiais, solicitante, motivos }: { filiais: FilialOpcao[]; solicitante: string; motivos: string[] }) {
  const router = useRouter();
  const [pendente, iniciar] = useTransition();
  const filialFixa = filiais.length === 1;
  const [filial, setFilial] = useState(filialFixa ? filiais[0]!.codigo : '');
  const [chapa, setChapa] = useState('');
  const [colab, setColab] = useState<ColaboradorMedida | null>(null);
  const [historico, setHistorico] = useState<SolicitacaoMedida[]>([]);
  const [buscando, setBuscando] = useState(false);
  const [tipo, setTipo] = useState('');
  const [dias, setDias] = useState('1');
  const [motivo, setMotivo] = useState('');
  const [motivoOutro, setMotivoOutro] = useState('');
  const [data, setData] = useState(hojeBrasil());
  const [descricao, setDescricao] = useState('');
  const [erro, setErro] = useState<string | null>(null);
  const [enviado, setEnviado] = useState(false);

  const filialValida = filiais.some((f) => f.codigo === filial.trim());
  const validas = historico.filter(contaNoHistorico);
  const nAdv = validas.filter((m) => m.tipo === 'advertencia').length;
  const nSusp = validas.filter((m) => m.tipo === 'suspensao').length;

  async function buscar() {
    setErro(null); setColab(null); setHistorico([]);
    if (!filialValida) return setErro('escolha uma filial da lista');
    if (!chapa.trim()) return setErro('digite a matrícula');
    setBuscando(true);
    const r = await buscarColaboradorMedida(filial.trim(), chapa);
    setBuscando(false);
    if (!r.ok) return setErro(r.erro);
    setColab(r.colaborador);
    setHistorico(r.historico);
  }

  function enviar() {
    setErro(null);
    if (!colab) return setErro('busque o colaborador pela matrícula');
    if (!tipo) return setErro('escolha o tipo da medida');
    if (tipo === 'suspensao') {
      const n = Number(dias);
      if (!Number.isInteger(n) || n < DIAS_SUSPENSAO_MIN || n > DIAS_SUSPENSAO_MAX) {
        return setErro(`informe os dias de suspensão (de ${DIAS_SUSPENSAO_MIN} a ${DIAS_SUSPENSAO_MAX})`);
      }
    }
    if (!motivo) return setErro('escolha o motivo');
    iniciar(async () => {
      const r = await criarSolicitacaoMedida({
        filialCodigo: colab.filialCodigo, chapa: colab.chapa, tipo,
        diasSuspensao: tipo === 'suspensao' ? Number(dias) : null,
        motivo, motivoOutro, descricao, dataOcorrencia: data,
      });
      if (!r.ok) return setErro(r.erro);
      setEnviado(true);
      router.refresh();
    });
  }

  function novaSolicitacao() {
    setColab(null); setChapa(''); setTipo(''); setDias('1'); setMotivo(''); setMotivoOutro(''); setData(hojeBrasil());
    setDescricao(''); setHistorico([]); setEnviado(false); setErro(null);
  }

  if (enviado) {
    return (
      <ConectaCard>
        <div className="py-6 text-center space-y-3">
          <CheckCircle2 className="mx-auto h-12 w-12 text-emerald-600" />
          <h2 className="font-display text-xl font-extrabold text-conecta-primary">Solicitação enviada</h2>
          <p className="text-sm text-conecta-muted max-w-md mx-auto">
            O Gente e Gestão e a filial vão analisar o pedido. Acompanhe o andamento em “Acompanhar”.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <Link href="/medidas" className="inline-flex items-center rounded-lg bg-conecta-primary text-white px-4 py-2.5 text-[12px] font-display font-semibold uppercase tracking-[0.12em] hover:brightness-110">
              Acompanhar solicitações
            </Link>
            <button type="button" onClick={novaSolicitacao} className="inline-flex items-center rounded-lg bg-conecta-accent text-white px-4 py-2.5 text-[12px] font-display font-semibold uppercase tracking-[0.12em] hover:brightness-110">
              Nova solicitação
            </button>
          </div>
        </div>
      </ConectaCard>
    );
  }

  return (
    <div className="space-y-5">
      <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
        <div className="space-y-5">
          <ConectaCard>
            <SectionHeader label="1. Identificar o colaborador" icon={Search} />
            <div className="mt-4 grid gap-3 sm:grid-cols-[1fr_1fr_auto] items-end">
              <label className="block">
                <span className={labelCls}>Filial</span>
                {filialFixa ? (
                  <div className="mt-1 rounded-lg bg-slate-50 border border-conecta-primary/10 px-3 py-2.5 text-sm font-semibold text-conecta-primary">
                    {filiais[0]!.codigo} — {filiais[0]!.nome}
                  </div>
                ) : (
                  <>
                    <input
                      list="medida-filiais"
                      value={filial}
                      onChange={(e) => { setFilial(e.target.value); setColab(null); }}
                      placeholder="Digite ou selecione"
                      className={`${inputCls} mt-1`}
                    />
                    <datalist id="medida-filiais">
                      {filiais.map((f) => <option key={f.codigo} value={f.codigo}>{f.nome}</option>)}
                    </datalist>
                  </>
                )}
              </label>
              <label className="block">
                <span className={labelCls}>Matrícula (chapa)</span>
                <input
                  value={chapa}
                  onChange={(e) => { setChapa(e.target.value); setColab(null); }}
                  onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); void buscar(); } }}
                  inputMode="numeric"
                  placeholder="Ex.: 26401140"
                  className={`${inputCls} mt-1`}
                />
              </label>
              <button
                type="button"
                onClick={() => void buscar()}
                disabled={buscando}
                className="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg bg-conecta-primary text-white px-4 py-2.5 text-[12px] font-display font-semibold uppercase tracking-[0.14em] hover:brightness-110 disabled:opacity-60"
              >
                {buscando ? <Loader2 className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4" />} Buscar
              </button>
            </div>
            {!colab && erro && <div role="alert" className="mt-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-900 p-3 text-sm">{erro}</div>}
          </ConectaCard>

          {colab && (
            <ConectaCard variant="navy">
              <SectionHeader label="Colaborador encontrado" />
              <div className="mt-4 grid grid-cols-2 sm:grid-cols-3 gap-4">
                <div className="col-span-2 sm:col-span-3"><Info l="Nome do colaborador" v={colab.nome} /></div>
                <Info l="Matrícula" v={colab.chapa} />
                <Info l="Filial" v={`${colab.filialCodigo}${colab.filialNome ? ` — ${colab.filialNome}` : ''}`} />
                <Info l="Seção" v={colab.secao ?? '—'} />
                <Info l="Função" v={colab.funcao} />
                <Info l="Solicitante" v={solicitante} />
              </div>
              <div className="mt-4 rounded-lg border border-conecta-primary/10 bg-white/60 p-3 text-sm">
                <div className="flex items-center gap-1.5 font-display text-[10px] uppercase tracking-[0.2em] text-conecta-muted font-semibold">
                  <History className="h-3.5 w-3.5" /> Medidas anteriores deste colaborador
                </div>
                {validas.length === 0 ? (
                  <p className="mt-1 text-conecta-muted">Nenhuma medida registrada no sistema.</p>
                ) : (
                  <>
                    <p className="mt-1 font-semibold text-conecta-primary">
                      {nAdv} {nAdv === 1 ? 'advertência' : 'advertências'} · {nSusp} {nSusp === 1 ? 'suspensão' : 'suspensões'}
                    </p>
                    <ul className="mt-2 space-y-1.5">
                      {validas.slice(0, 5).map((m) => (
                        <li key={m.id} className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[13px]">
                          <span className="font-semibold text-conecta-primary">{resumoMedida(m)}</span>
                          <span className="text-conecta-muted">em {dataBr(m.dataOcorrencia)}</span>
                          <span className={`rounded-full px-2 py-0.5 text-[10px] font-display font-semibold ring-1 ${COR_STATUS_MEDIDA[m.status]}`}>{rotuloStatusMedida(m.status)}</span>
                        </li>
                      ))}
                    </ul>
                  </>
                )}
              </div>
            </ConectaCard>
          )}
        </div>

        <div>
          {!colab && (
            <ConectaCard>
              <SectionHeader label="2. A medida" icon={ShieldAlert} />
              <p className="mt-3 text-sm text-conecta-muted">Informe a filial e a matrícula e clique em Buscar. Depois escolha aqui o tipo, o motivo e descreva o que aconteceu.</p>
            </ConectaCard>
          )}
          {colab && (
            <ConectaCard>
              <SectionHeader label="2. A medida" icon={ShieldAlert} />
              <div className="mt-4 space-y-5">
                <div>
                  <span className={labelCls}>Tipo da medida</span>
                  <div className="mt-2 grid gap-2 sm:grid-cols-2">
                    {TIPOS_MEDIDA.map((t) => (
                      <button
                        key={t.valor}
                        type="button"
                        onClick={() => setTipo(t.valor)}
                        aria-pressed={tipo === t.valor}
                        className={`rounded-lg border px-4 py-3 text-left transition-colors ${tipo === t.valor ? 'border-conecta-accent bg-conecta-accent/5 ring-1 ring-conecta-accent' : 'border-conecta-primary/15 bg-white hover:border-conecta-accent/50'}`}
                      >
                        <div className="font-display text-sm font-extrabold text-conecta-primary">{t.rotulo}</div>
                        <div className="text-[12px] text-conecta-muted">{t.descricao}</div>
                      </button>
                    ))}
                  </div>
                </div>

                {tipo === 'suspensao' && (
                  <div>
                    <span className={labelCls}>Dias de suspensão ({DIAS_SUSPENSAO_MIN} a {DIAS_SUSPENSAO_MAX})</span>
                    <div className="mt-2 flex flex-wrap items-center gap-2">
                      {DIAS_RAPIDOS.map((d) => (
                        <button
                          key={d}
                          type="button"
                          onClick={() => setDias(String(d))}
                          aria-pressed={dias === String(d)}
                          className={`min-h-11 min-w-12 rounded-lg border px-3 py-2 text-sm font-display font-semibold transition-colors ${dias === String(d) ? 'border-conecta-accent bg-conecta-accent text-white' : 'border-conecta-primary/15 bg-white text-conecta-primary hover:border-conecta-accent/50'}`}
                        >
                          {d}
                        </button>
                      ))}
                      <input
                        type="number"
                        min={DIAS_SUSPENSAO_MIN}
                        max={DIAS_SUSPENSAO_MAX}
                        value={dias}
                        onChange={(e) => setDias(e.target.value)}
                        aria-label="Dias de suspensão"
                        className="min-h-11 w-24 rounded-lg border border-conecta-primary/15 bg-white px-3 py-2 text-sm"
                      />
                    </div>
                  </div>
                )}

                <div className="grid gap-5 sm:grid-cols-2">
                  <label className="block">
                    <span className={labelCls}>Motivo</span>
                    <select value={motivo} onChange={(e) => setMotivo(e.target.value)} className={`${inputCls} mt-1`}>
                      <option value="">Selecione…</option>
                      {motivos.map((m) => <option key={m} value={m}>{m}</option>)}
                      <option value={MOTIVO_OUTRO}>Outro motivo (descrever)</option>
                    </select>
                    {motivo === MOTIVO_OUTRO && (
                      <>
                        <textarea
                          value={motivoOutro}
                          onChange={(e) => setMotivoOutro(e.target.value)}
                          maxLength={200}
                          rows={2}
                          placeholder="Descreva o motivo (ex.: uso de crachá de outra pessoa)"
                          className={`${inputCls} mt-2 resize-y`}
                        />
                        <span className="text-[11px] text-conecta-muted">{motivoOutro.length}/200</span>
                      </>
                    )}
                  </label>
                  <label className="block">
                    <span className={labelCls}>Data da ocorrência</span>
                    <input type="date" value={data} max={hojeBrasil()} onChange={(e) => setData(e.target.value)} className={`${inputCls} mt-1`} />
                  </label>
                </div>

                <label className="block">
                  <span className={labelCls}>Descrição do que aconteceu</span>
                  <textarea
                    value={descricao}
                    onChange={(e) => setDescricao(e.target.value)}
                    rows={5}
                    maxLength={1500}
                    placeholder="Descreva os fatos: o que ocorreu, quando, onde e se o colaborador já foi orientado antes."
                    className={`${inputCls} mt-1 resize-y`}
                  />
                  <span className="text-[11px] text-conecta-muted">{descricao.length}/1500</span>
                </label>
              </div>

              {erro && <div role="alert" className="mt-4 flex items-start gap-2 rounded-lg bg-rose-50 border border-rose-200 text-rose-900 p-3 text-sm"><AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" /> {erro}</div>}

              <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
                <button
                  type="button"
                  onClick={enviar}
                  disabled={pendente}
                  className="inline-flex min-h-12 w-full items-center justify-center gap-2 sm:w-auto rounded-lg bg-conecta-accent text-white px-5 py-3 text-[12px] font-display font-semibold uppercase tracking-[0.14em] hover:brightness-110 disabled:opacity-60"
                >
                  {pendente && <Loader2 className="h-4 w-4 animate-spin" />} Enviar solicitação
                </button>
                <Link href="/medidas" className="py-2 text-center text-sm text-conecta-muted hover:text-conecta-accent underline underline-offset-2 sm:text-left">Cancelar</Link>
              </div>
            </ConectaCard>
          )}
        </div>
      </div>
    </div>
  );
}
