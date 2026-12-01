'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowDown, ArrowUp, CheckCircle2, Loader2, Plus, RotateCcw, Save, ShieldAlert, Trash2 } from 'lucide-react';
import { ConectaCard, SectionHeader } from '@/components/ui/conecta-card';
import { salvarMotivosMedida } from '@/actions/medidas-motivos';
import { MOTIVOS_PADRAO } from '@/lib/medidas/tipos';

const inputCls = 'w-full min-w-0 rounded-lg border border-conecta-primary/15 bg-white px-3 py-2.5 text-sm';
const iconBtn = 'grid h-10 w-10 shrink-0 place-items-center rounded-lg border border-conecta-primary/15 text-conecta-primary hover:border-conecta-accent hover:text-conecta-accent disabled:opacity-40 disabled:hover:border-conecta-primary/15 disabled:hover:text-conecta-primary';

/** Admin: edita a lista de motivos da solicitação de medida. Solicitações antigas guardam o texto do motivo e não mudam. */
export function MotivosEditor({ motivosIniciais, usandoPadrao }: { motivosIniciais: string[]; usandoPadrao: boolean }) {
  const router = useRouter();
  const [motivos, setMotivos] = useState<string[]>(motivosIniciais);
  const [novo, setNovo] = useState('');
  const [pendente, iniciar] = useTransition();
  const [msg, setMsg] = useState<{ tipo: 'ok' | 'erro'; texto: string } | null>(null);
  const [padrao, setPadrao] = useState(usandoPadrao);

  const mudou = JSON.stringify(motivos) !== JSON.stringify(motivosIniciais);

  const mover = (i: number, d: -1 | 1) =>
    setMotivos((l) => { const n = [...l]; const j = i + d; if (j < 0 || j >= n.length) return l; [n[i], n[j]] = [n[j]!, n[i]!]; return n; });
  const editar = (i: number, v: string) => setMotivos((l) => l.map((x, k) => (k === i ? v : x)));
  const remover = (i: number) => setMotivos((l) => l.filter((_, k) => k !== i));
  const adicionar = () => {
    const v = novo.trim();
    if (!v) return;
    setMotivos((l) => [...l, v]);
    setNovo('');
  };

  function salvar() {
    setMsg(null);
    const lista = novo.trim() ? [...motivos, novo.trim()] : motivos;
    iniciar(async () => {
      const r = await salvarMotivosMedida(lista);
      if (!r.ok) return setMsg({ tipo: 'erro', texto: r.erro });
      setMotivos(lista.map((i) => i.trim()));
      setNovo('');
      setPadrao(false);
      setMsg({ tipo: 'ok', texto: 'Motivos salvos. Já valem para as próximas solicitações.' });
      router.refresh();
    });
  }

  function restaurar() {
    if (!confirm('Voltar para a lista padrão de motivos? As solicitações já feitas não mudam.')) return;
    setMsg(null);
    iniciar(async () => {
      const r = await salvarMotivosMedida(null);
      if (!r.ok) return setMsg({ tipo: 'erro', texto: r.erro });
      setMotivos([...MOTIVOS_PADRAO]);
      setPadrao(true);
      setMsg({ tipo: 'ok', texto: 'Lista padrão restaurada.' });
      router.refresh();
    });
  }

  return (
    <ConectaCard>
      <SectionHeader label="Motivos da medida" icon={ShieldAlert} />
      <p className="mt-3 text-sm text-conecta-muted">
        Estes são os motivos que aparecem na solicitação de medida (além de “Outro”, que o solicitante escreve). Mudar o texto ou tirar um motivo não altera as solicitações já feitas.
        {padrao && <> Hoje está usando a <strong>lista padrão</strong>.</>}
      </p>

      <ul className="mt-4 space-y-2">
        {motivos.map((it, i) => (
          <li key={i} className="flex items-center gap-2">
            <span className="hidden w-6 shrink-0 text-right text-[12px] tabular-nums text-conecta-muted sm:block">{i + 1}</span>
            <input value={it} onChange={(e) => editar(i, e.target.value)} maxLength={80} aria-label={`Motivo ${i + 1}`} className={inputCls} />
            <button type="button" onClick={() => mover(i, -1)} disabled={i === 0} aria-label="Subir" className={iconBtn}><ArrowUp className="h-4 w-4" /></button>
            <button type="button" onClick={() => mover(i, 1)} disabled={i === motivos.length - 1} aria-label="Descer" className={iconBtn}><ArrowDown className="h-4 w-4" /></button>
            <button type="button" onClick={() => remover(i)} disabled={motivos.length <= 1} aria-label="Remover" className={`${iconBtn} hover:!border-rose-400 hover:!text-rose-600`}><Trash2 className="h-4 w-4" /></button>
          </li>
        ))}
      </ul>

      <div className="mt-4 flex items-center gap-2">
        <input
          value={novo}
          onChange={(e) => setNovo(e.target.value)}
          onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); adicionar(); } }}
          maxLength={80}
          placeholder="Novo motivo (ex.: Uso de crachá de outra pessoa)"
          className={inputCls}
        />
        <button type="button" onClick={adicionar} disabled={!novo.trim()} className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-lg border border-conecta-accent px-3.5 text-[11px] font-display font-semibold uppercase tracking-[0.12em] text-conecta-accent hover:bg-conecta-accent/5 disabled:opacity-40">
          <Plus className="h-4 w-4" /> Adicionar
        </button>
      </div>

      {msg && (
        <div role="alert" className={`mt-4 flex items-start gap-2 rounded-lg border p-3 text-sm ${msg.tipo === 'ok' ? 'border-emerald-200 bg-emerald-50 text-emerald-900' : 'border-rose-200 bg-rose-50 text-rose-900'}`}>
          {msg.tipo === 'ok' && <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />} {msg.texto}
        </div>
      )}

      <div className="mt-5 flex flex-wrap items-center gap-3">
        <button type="button" onClick={salvar} disabled={pendente || (!mudou && !novo.trim())} className="inline-flex items-center gap-2 rounded-lg bg-conecta-accent px-5 py-2.5 text-[12px] font-display font-semibold uppercase tracking-[0.14em] text-white hover:brightness-110 disabled:opacity-50">
          {pendente ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />} Salvar motivos
        </button>
        {!padrao && (
          <button type="button" onClick={restaurar} disabled={pendente} className="inline-flex items-center gap-1.5 text-sm text-conecta-muted underline underline-offset-2 hover:text-conecta-accent disabled:opacity-50">
            <RotateCcw className="h-3.5 w-3.5" /> Restaurar lista padrão
          </button>
        )}
      </div>
    </ConectaCard>
  );
}
