'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Medal, Search, Trophy, Users } from 'lucide-react';
import { ConectaCard, SectionHeader } from '@/components/ui/conecta-card';
import { IcCorrida, pctQuadro, type MetricaIc, type Raia } from '@/components/ic/IcCorrida';
import type { GestorRanking } from '@/db/queries/qlp-ranking';

const TIER_LABEL: Record<string, string> = {
  gerente: 'Gerente', subgerente: 'Subgerente', coord: 'Coordenador', supervisor: 'Supervisor', encarregado: 'Encarregado',
};
const TIER_COR: Record<string, string> = {
  gerente: '#0D2B6B', subgerente: '#1F4FA8', coord: '#E8621A', supervisor: '#C2410C', encarregado: '#6B7280',
};
const TIER_ORDEM = ['gerente', 'subgerente', 'coord', 'supervisor', 'encarregado'];
const UFS = ['SC', 'SP', 'RS', 'MT', 'MS', 'DF'];
const ufDe = (regional: string | null) => {
  const m = (regional ?? '').toUpperCase().match(/(?:^|[\s-])(SC|SP|RS|MT|MS|DF)(?=$|[\s-])/);
  return m && UFS.includes(m[1]!) ? m[1]! : null;
};

const selCls = 'rounded-lg border border-conecta-primary/15 bg-white px-3 py-1.5 text-sm font-display font-semibold text-conecta-primary max-w-[240px]';
const fmtPct = (p: number) => `${p < 10 && p > 0 ? p.toFixed(1).replace('.', ',') : Math.round(p)}%`;
const PASSO = 12;

export function RankingGestores({ gestores }: { gestores: GestorRanking[] }) {
  const router = useRouter();
  const [tier, setTier] = useState('');
  const [filial, setFilial] = useState('');
  const [busca, setBusca] = useState('');
  const [metrica, setMetrica] = useState<MetricaIc>('pct');
  const [mostrar, setMostrar] = useState(PASSO);

  const tiers = useMemo(() => TIER_ORDEM.filter((t) => gestores.some((g) => g.tier === t)), [gestores]);
  const filiais = useMemo(
    () => Array.from(new Set(gestores.map((g) => g.filialCodigo).filter(Boolean) as string[])).sort((a, b) => a.localeCompare(b, undefined, { numeric: true })),
    [gestores],
  );

  // Só entra na corrida quem tem time. Menos pendências (no total ou no % do time) = mais perto da chegada.
  const ordenados = useMemo(() => {
    const q = busca.trim().toLowerCase();
    return gestores
      .filter((g) => g.totalTime > 0)
      .filter((g) => (!tier || g.tier === tier) && (!filial || g.filialCodigo === filial))
      .filter((g) => !q || `${g.nome} ${g.funcao}`.toLowerCase().includes(q))
      .map((g) => ({ ...g, pct: pctQuadro(g.pend, g.totalTime) }))
      .sort((a, b) => (metrica === 'pct' ? a.pct - b.pct : a.pend - b.pend) || a.pend - b.pend || a.nome.localeCompare(b.nome));
  }, [gestores, tier, filial, busca, metrica]);

  const raias: Raia[] = useMemo(
    () =>
      ordenados.slice(0, mostrar).map((g) => ({
        chave: g.colaboradorId,
        titulo: g.nome,
        sub: `${TIER_LABEL[g.tier] ?? g.tier}${g.filialCodigo ? ` · Filial ${g.filialCodigo}` : ''}`,
        cor: TIER_COR[g.tier] ?? '#0D2B6B',
        imagem: null,
        uf: ufDe(g.regional)?.toLowerCase() ?? null,
        pend: g.pend,
        quadro: g.totalTime,
        posAnterior: null,
      })),
    [ordenados, mostrar],
  );

  const kpi = useMemo(() => {
    const chegaram = ordenados.filter((g) => g.pend === 0).length;
    const media = ordenados.length ? ordenados.reduce((s, g) => s + g.pct, 0) / ordenados.length : 0;
    return { total: ordenados.length, chegaram, media, lider: ordenados[0] ?? null };
  }, [ordenados]);

  if (gestores.length === 0) {
    return <ConectaCard><p className="py-10 text-center text-sm text-conecta-muted">Nenhum gestor com time vinculado ainda.</p></ConectaCard>;
  }

  return (
    <div className="space-y-5">
      {/* Filtros */}
      <div className="flex flex-wrap items-center gap-2">
        <label className="flex items-center gap-2">
          <span className="font-display text-[10px] uppercase tracking-[0.22em] text-conecta-muted font-semibold">Cargo</span>
          <select value={tier} onChange={(e) => { setTier(e.target.value); setMostrar(PASSO); }} className={selCls}>
            <option value="">Todos</option>
            {tiers.map((t) => <option key={t} value={t}>{TIER_LABEL[t] ?? t}</option>)}
          </select>
        </label>
        <label className="flex items-center gap-2">
          <span className="font-display text-[10px] uppercase tracking-[0.22em] text-conecta-muted font-semibold">Filial</span>
          <select value={filial} onChange={(e) => { setFilial(e.target.value); setMostrar(PASSO); }} className={selCls}>
            <option value="">Todas</option>
            {filiais.map((f) => <option key={f} value={f}>{f}</option>)}
          </select>
        </label>
        <div className="inline-flex rounded-lg border border-conecta-primary/15 bg-white p-0.5 text-[12px] font-display font-semibold">
          {([['pct', '% do time'], ['total', 'Total']] as const).map(([k, l]) => (
            <button
              key={k}
              type="button"
              onClick={() => setMetrica(k)}
              className={`rounded-md px-3 py-1 ${metrica === k ? 'bg-conecta-accent text-white' : 'text-conecta-primary hover:bg-slate-50'}`}
            >
              {l}
            </button>
          ))}
        </div>
        <div className="relative w-full sm:w-64">
          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-conecta-muted" />
          <input
            value={busca}
            onChange={(e) => { setBusca(e.target.value); setMostrar(PASSO); }}
            placeholder="Buscar gestor…"
            className="w-full rounded-lg border border-conecta-primary/15 pl-8 pr-3 py-1.5 text-sm"
          />
        </div>
      </div>

      {/* Números */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <ConectaCard>
          <div className="flex items-center gap-2 text-[10px] font-display uppercase tracking-[0.22em] text-conecta-muted font-semibold"><Users className="h-3.5 w-3.5 text-conecta-primary" /> Gestores</div>
          <div className="mt-1 font-display text-3xl font-extrabold tabular-nums text-conecta-primary">{kpi.total}</div>
          <div className="text-[11px] text-conecta-muted">na corrida</div>
        </ConectaCard>
        <ConectaCard>
          <div className="flex items-center gap-2 text-[10px] font-display uppercase tracking-[0.22em] text-conecta-muted font-semibold"><Trophy className="h-3.5 w-3.5 text-emerald-600" /> Chegaram</div>
          <div className="mt-1 font-display text-3xl font-extrabold tabular-nums text-emerald-600">{kpi.chegaram}</div>
          <div className="text-[11px] text-conecta-muted">time sem nenhuma pendência</div>
        </ConectaCard>
        <ConectaCard>
          <div className="flex items-center gap-2 text-[10px] font-display uppercase tracking-[0.22em] text-conecta-muted font-semibold"><Medal className="h-3.5 w-3.5 text-conecta-accent" /> Média</div>
          <div className="mt-1 font-display text-3xl font-extrabold tabular-nums text-conecta-accent">{fmtPct(kpi.media)}</div>
          <div className="text-[11px] text-conecta-muted">pendências ÷ time</div>
        </ConectaCard>
        <ConectaCard>
          <div className="flex items-center gap-2 text-[10px] font-display uppercase tracking-[0.22em] text-conecta-muted font-semibold"><Medal className="h-3.5 w-3.5 text-amber-500" /> Líder</div>
          <div className="mt-1 font-display text-base font-extrabold leading-tight text-conecta-primary truncate">{kpi.lider?.nome ?? '—'}</div>
          <div className="text-[11px] text-conecta-muted">{kpi.lider ? `${kpi.lider.pend} pend. · time ${kpi.lider.totalTime}` : ''}</div>
        </ConectaCard>
      </div>

      {/* Corrida */}
      <IcCorrida
        raias={raias}
        selecionado={null}
        onSelect={(id) => router.push(`/qlp/${id}`)}
        semanaLabel=""
        metrica={metrica}
        titulo={`Corrida dos gestores${ordenados.length > raias.length ? ` · top ${raias.length} de ${ordenados.length}` : ''}`}
        dica="Menos pendências no time (no total ou no % do time) = mais perto da chegada · clique num gestor para abrir"
        rotuloQuadro="time"
        rotuloPend="pendências do time"
      />
      {ordenados.length > mostrar && (
        <div className="text-center">
          <button type="button" onClick={() => setMostrar((m) => m + PASSO * 2)} className="text-[12px] font-display font-semibold text-conecta-accent hover:underline">
            Mostrar mais gestores ({ordenados.length - mostrar} restantes)
          </button>
        </div>
      )}

      {/* Tabela completa */}
      <ConectaCard noPadding>
        <div className="p-4 sm:p-5 pb-3"><SectionHeader label={`Classificação completa (${ordenados.length})`} icon={Trophy} /></div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm min-w-[820px]">
            <thead>
              <tr className="text-left text-[10px] font-display uppercase tracking-[0.18em] text-conecta-muted border-y border-conecta-primary/10 bg-slate-50">
                <th className="px-4 sm:px-5 py-2 w-12">#</th>
                <th className="px-3 py-2">Gestor</th>
                <th className="px-3 py-2">Filial</th>
                <th className="px-3 py-2 text-right">Time</th>
                <th className="px-3 py-2 text-right">Inconsist.</th>
                <th className="px-3 py-2 text-right">BH</th>
                <th className="px-3 py-2 text-right">Cursos</th>
                <th className="px-3 py-2 text-right">Feriados</th>
                <th className="px-3 py-2 text-right">Total</th>
                <th className="px-3 py-2 text-right">% do time</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-conecta-primary/8">
              {ordenados.map((g, i) => (
                <tr key={g.liderId} className="hover:bg-slate-50/70">
                  <td className="px-4 sm:px-5 py-2 font-display font-bold text-conecta-muted tabular-nums">{i + 1}º</td>
                  <td className="px-3 py-2">
                    <Link href={`/qlp/${g.colaboradorId}`} className="font-display font-semibold text-conecta-primary hover:text-conecta-accent">{g.nome}</Link>
                    <div className="text-[11px] text-conecta-muted">{TIER_LABEL[g.tier] ?? g.tier} · {g.funcao}</div>
                  </td>
                  <td className="px-3 py-2 tabular-nums">{g.filialCodigo ?? '—'}</td>
                  <td className="px-3 py-2 text-right tabular-nums">{g.totalTime}</td>
                  <td className="px-3 py-2 text-right tabular-nums">{g.inconsistencias || '—'}</td>
                  <td className="px-3 py-2 text-right tabular-nums">{g.bh || '—'}</td>
                  <td className="px-3 py-2 text-right tabular-nums">{g.cursos || '—'}</td>
                  <td className="px-3 py-2 text-right tabular-nums">{g.feriados || '—'}</td>
                  <td className="px-3 py-2 text-right tabular-nums font-bold text-conecta-primary">{g.pend}</td>
                  <td className="px-3 py-2 text-right tabular-nums font-bold text-conecta-accent">{fmtPct(g.pct)}</td>
                </tr>
              ))}
              {ordenados.length === 0 && <tr><td colSpan={10} className="px-5 py-10 text-center text-conecta-muted">Nenhum gestor com esses filtros.</td></tr>}
            </tbody>
          </table>
        </div>
      </ConectaCard>
    </div>
  );
}
