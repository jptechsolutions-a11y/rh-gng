'use client';

import { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { AlertTriangle, BellRing, Building2, CalendarClock, ClipboardCheck, Search, UserCog, X } from 'lucide-react';
import { ConectaCard, SectionHeader } from '@/components/ui/conecta-card';
import { CartaoFiltro } from '@/components/ui/cartao-filtro';
import { SubTabs } from '@/components/ui/sub-tabs';
import { ExpBars, COR_SIT, LABEL_SIT, type ExpBarItem } from './ExpBars';
import { ExpAgenda } from './ExpGraficos';
import { DIAS_ALERTA, type ExpEtapa, type ExpPendencia, type ExpResumoImport, type ExpSituacao } from '@/lib/experiencia/tipos';

type Dim = 'filial' | 'gestor' | 'situacao' | 'prazo';
const DIM_LABEL: Record<Dim, string> = { filial: 'Filial', gestor: 'Gestor', situacao: 'Situação', prazo: 'Prazo' };
const valor: Record<Dim, (p: ExpPendencia) => string> = {
  filial: (p) => p.filial,
  gestor: (p) => p.gestor,
  situacao: (p) => LABEL_SIT[p.situacao],
  prazo: (p) => p.prazo,
};

const fmtData = (iso: string | null) => (iso ? iso.split('-').reverse().join('/') : '—');
const TOP_GESTORES = 12;

function agrupar(rows: ExpPendencia[], dim: 'filial' | 'gestor', limite?: number): ExpBarItem[] {
  const m = new Map<string, ExpBarItem>();
  for (const p of rows) {
    const k = valor[dim](p);
    const it = m.get(k) ?? { label: k, atrasada: 0, alerta: 0, prazo: 0 };
    it[p.situacao]++;
    m.set(k, it);
  }
  const arr = Array.from(m.values()).sort(
    (a, b) => b.atrasada + b.alerta + b.prazo - (a.atrasada + a.alerta + a.prazo) || b.atrasada - a.atrasada || a.label.localeCompare(b.label, undefined, { numeric: true }),
  );
  return limite ? arr.slice(0, limite) : arr;
}

function Badge({ p }: { p: ExpPendencia }) {
  const cor = COR_SIT[p.situacao];
  const txt = p.situacao === 'atrasada' ? `Atrasada ${Math.abs(p.dias)}d` : p.dias === 0 ? 'Vence hoje' : `Vence em ${p.dias}d`;
  return (
    <span className="inline-block rounded-full px-2 py-0.5 text-[11px] font-display font-bold whitespace-nowrap" style={{ background: cor + '1f', color: p.situacao === 'alerta' ? '#8A5A00' : cor }}>
      {txt}
    </span>
  );
}

export function ExpDashboard({
  etapa, pendencias, contagem, hoje, dataRef, imports, atualId,
}: {
  etapa: ExpEtapa;
  pendencias: ExpPendencia[];
  contagem: Record<ExpEtapa, number>;
  hoje: string;
  dataRef: string | null;
  imports: ExpResumoImport[];
  atualId: string | null;
}) {
  const router = useRouter();
  const [filtros, setFiltros] = useState<Partial<Record<Dim, string>>>({});
  const [busca, setBusca] = useState('');
  const [limite, setLimite] = useState(60);

  // Ao trocar a filial, descarta o gestor escolhido se ele não atua nela (e vice-versa).
  const limparIncompativel = (n: Partial<Record<Dim, string>>, mudou: Dim) => {
    const outro: Dim | null = mudou === 'filial' ? 'gestor' : mudou === 'gestor' ? 'filial' : null;
    if (outro && n[outro] && !pendencias.some((p) => valor[mudou](p) === n[mudou] && valor[outro](p) === n[outro])) delete n[outro];
    return n;
  };
  const alternar = (d: Dim, v: string) =>
    setFiltros((f) => {
      const n = { ...f };
      if (n[d] === v) delete n[d]; else n[d] = v;
      return limparIncompativel(n, d);
    });

  const casa = (p: ExpPendencia, ignorar?: Dim) =>
    (Object.keys(filtros) as Dim[]).every((d) => d === ignorar || !filtros[d] || valor[d](p) === filtros[d]);
  const para = (ignorar?: Dim) => pendencias.filter((p) => casa(p, ignorar));
  const filtradas = useMemo(() => para(), [pendencias, filtros]); // eslint-disable-line react-hooks/exhaustive-deps

  const opcoes = useMemo(() => {
    // Cada lista considera o filtro da outra: filial escolhida → só os gestores dela (e vice-versa).
    const o = (d: Dim) => Array.from(new Set(para(d).map(valor[d]))).sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
    return { filial: o('filial'), gestor: o('gestor') };
  }, [pendencias, filtros]); // eslint-disable-line react-hooks/exhaustive-deps

  const kpi = useMemo(() => {
    // Os cartões de situação ignoram o filtro de situação, para dar para ver os outros números ao clicar em um.
    const k: Record<ExpSituacao, number> = { atrasada: 0, alerta: 0, prazo: 0 };
    for (const p of para('situacao')) k[p.situacao]++;
    return { ...k, total: k.atrasada + k.alerta + k.prazo };
  }, [pendencias, filtros]); // eslint-disable-line react-hooks/exhaustive-deps

  const g = useMemo(() => {
    // Agenda: vencimentos dos próximos 14 dias (a partir de hoje)
    const basePrazo = para('prazo');
    const dias = Array.from({ length: 14 }, (_, i) => {
      const iso = new Date(Date.parse(hoje + 'T00:00:00Z') + i * 86400000).toISOString().slice(0, 10);
      return { iso, n: basePrazo.filter((p) => p.prazo === iso).length, alerta: i <= DIAS_ALERTA };
    });
    const atrasadas = basePrazo.filter((p) => p.situacao === 'atrasada').length;
    const todosGestores = agrupar(para('gestor'), 'gestor');
    return { filial: agrupar(para('filial'), 'filial'), gestor: todosGestores.slice(0, TOP_GESTORES), gestoresTotal: todosGestores.length, dias, atrasadas };
  }, [pendencias, filtros, hoje]); // eslint-disable-line react-hooks/exhaustive-deps

  const lista = useMemo(() => {
    const q = busca.trim().toLowerCase();
    return filtradas
      .filter((p) => !q || p.nome.toLowerCase().includes(q) || p.gestor.toLowerCase().includes(q))
      .sort((a, b) => a.dias - b.dias || a.nome.localeCompare(b.nome));
  }, [filtradas, busca]);

  const filtrosAtivos = (Object.keys(filtros) as Dim[]).filter((d) => filtros[d]);
  const selCls = 'rounded-lg border border-conecta-primary/15 bg-white px-3 py-1.5 text-sm font-display font-semibold text-conecta-primary max-w-[240px]';
  const trocarEtapa = (e: ExpEtapa) => router.push(`/experiencia?etapa=${e}`);

  const abas = (
    <SubTabs
      value={etapa}
      onChange={trocarEtapa}
      items={[
        { id: '35' as const, label: `35 dias · ${contagem['35']}` },
        { id: '70' as const, label: `70 dias · ${contagem['70']}` },
      ]}
    />
  );

  if (!atualId) {
    return (
      <div className="space-y-5">
        {abas}
        <ConectaCard>
          <p className="text-center text-sm text-conecta-muted py-10">
            Ainda não há base de {etapa} dias. O admin precisa importar o arquivo APE de {etapa} dias em &ldquo;Importar planilha&rdquo;.
          </p>
        </ConectaCard>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {abas}

      {/* Base e filtros */}
      <div className="flex flex-wrap items-center gap-2">
        {(['filial', 'gestor'] as const).map((d) => (
          <label key={d} className="flex items-center gap-2">
            <span className="font-display text-[10px] uppercase tracking-[0.22em] text-conecta-muted font-semibold">{DIM_LABEL[d]}</span>
            <select
              value={filtros[d] ?? ''}
              onChange={(e) => setFiltros((f) => { const n = { ...f }; if (e.target.value) n[d] = e.target.value; else delete n[d]; return limparIncompativel(n, d); })}
              className={selCls}
            >
              <option value="">Todos</option>
              {opcoes[d].map((o) => <option key={o} value={o}>{o}</option>)}
            </select>
          </label>
        ))}
        <span className="sm:ml-auto flex flex-wrap items-center gap-2 text-[11px] text-conecta-muted">
          {imports.length > 1 ? (
            <label className="flex items-center gap-2">
              Base de
              <select value={atualId} onChange={(e) => router.push(`/experiencia?etapa=${etapa}&base=${e.target.value}`)} className={selCls}>
                {imports.map((i) => <option key={i.id} value={i.id}>{fmtData(i.dataRef)}</option>)}
              </select>
            </label>
          ) : (
            <span>Base de {fmtData(dataRef)}</span>
          )}
          <span>· prazos conferidos em {fmtData(hoje)}</span>
        </span>
      </div>
      {filtrosAtivos.length > 0 && (
        <div className="flex flex-wrap items-center gap-2">
          {filtrosAtivos.map((d) => (
            <button
              key={d}
              type="button"
              onClick={() => alternar(d, filtros[d]!)}
              title="Remover filtro"
              className="inline-flex items-center gap-1.5 rounded-full bg-conecta-accent/10 border border-conecta-accent/30 text-conecta-accent px-2.5 py-1 text-[11px] font-display font-semibold hover:bg-conecta-accent/20"
            >
              {DIM_LABEL[d]}: {d === 'prazo' ? fmtData(filtros[d]!) : filtros[d]}
              <X className="h-3 w-3" />
            </button>
          ))}
          <button type="button" onClick={() => setFiltros({})} className="text-[11px] font-display font-semibold text-conecta-muted hover:text-conecta-accent underline underline-offset-2">
            Limpar tudo
          </button>
        </div>
      )}

      {/* Números principais (clicáveis) */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        {[
          { l: 'Pendentes', v: kpi.total, sub: `avaliações de ${etapa} dias em aberto`, c: '#0D2B6B', icon: ClipboardCheck, sit: null },
          { l: 'Atrasadas', v: kpi.atrasada, sub: 'passaram do prazo', c: COR_SIT.atrasada, icon: AlertTriangle, sit: 'atrasada' as const },
          { l: `Vencem em ≤ ${DIAS_ALERTA} dias`, v: kpi.alerta, sub: 'em alerta', c: '#C98A0E', icon: BellRing, sit: 'alerta' as const },
          { l: 'No prazo', v: kpi.prazo, sub: `mais de ${DIAS_ALERTA} dias`, c: '#0D2B6B', icon: CalendarClock, sit: 'prazo' as const },
        ].map((k) => (
          <CartaoFiltro
            key={k.l}
            cor={k.c}
            ativo={k.sit != null && filtros.situacao === LABEL_SIT[k.sit]}
            onClick={k.sit ? () => alternar('situacao', LABEL_SIT[k.sit]) : undefined}
          >
            <ConectaCard className="h-full">
              <div className="flex items-center gap-2 text-[10px] font-display uppercase tracking-[0.18em] text-conecta-muted font-semibold">
                <k.icon className="h-3.5 w-3.5 shrink-0" style={{ color: k.c }} /> {k.l}
              </div>
              <div className="mt-1 font-display text-3xl font-extrabold tabular-nums" style={{ color: k.c }}>{k.v}</div>
              <div className="text-[11px] text-conecta-muted">{k.sub}</div>
            </ConectaCard>
          </CartaoFiltro>
        ))}
      </div>

      {/* Gráficos */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <ExpBars titulo="Pendências por CD" icon={Building2} labelWidthClass="w-14" data={g.filial} selected={filtros.filial ?? null} onSelect={(v) => alternar('filial', v)} />
        <ExpBars
          titulo={g.gestoresTotal > TOP_GESTORES ? `Pendências por gestor (top ${TOP_GESTORES} de ${g.gestoresTotal})` : 'Pendências por gestor'}
          icon={UserCog}
          labelWidthClass="w-28 sm:w-44"
          data={g.gestor}
          selected={filtros.gestor ?? null}
          onSelect={(v) => alternar('gestor', v)}
        />
      </div>
      <ExpAgenda titulo="Vencimentos nos próximos 14 dias" icon={CalendarClock} dias={g.dias} atrasadas={g.atrasadas} selected={filtros.prazo ?? null} onSelect={(v) => alternar('prazo', v)} />

      {/* Detalhe */}
      <ConectaCard noPadding>
        <div className="p-4 sm:p-5 pb-3 space-y-3">
          <SectionHeader label={`Quem avaliar (${lista.length})`} icon={ClipboardCheck} />
          <div className="relative max-w-sm">
            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-conecta-muted" />
            <input
              value={busca}
              onChange={(e) => { setBusca(e.target.value); setLimite(60); }}
              placeholder="Buscar colaborador ou gestor…"
              className="w-full rounded-lg border border-conecta-primary/15 pl-8 pr-3 py-1.5 text-sm"
            />
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm min-w-[760px]">
            <thead>
              <tr className="text-left text-[10px] font-display uppercase tracking-[0.18em] text-conecta-muted border-y border-conecta-primary/10 bg-slate-50">
                <th className="px-4 sm:px-5 py-2">Colaborador</th>
                <th className="px-3 py-2">CD</th>
                <th className="px-3 py-2">Gestor</th>
                <th className="px-3 py-2">Admissão</th>
                <th className="px-3 py-2">Prazo</th>
                <th className="px-3 py-2">Situação</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-conecta-primary/8">
              {lista.slice(0, limite).map((p) => (
                <tr key={p.filial + p.nome} className="hover:bg-slate-50/70">
                  <td className="px-4 sm:px-5 py-2">
                    <div className="font-semibold text-conecta-primary">{p.nome}</div>
                    <div className="text-[11px] text-conecta-muted">{p.funcao}{p.secao !== '—' ? ` · ${p.secao}` : ''}</div>
                  </td>
                  <td className="px-3 py-2 tabular-nums">{p.filial}</td>
                  <td className="px-3 py-2">{p.gestor}</td>
                  <td className="px-3 py-2 tabular-nums">{fmtData(p.admissao)}</td>
                  <td className="px-3 py-2 tabular-nums">{fmtData(p.prazo)}</td>
                  <td className="px-3 py-2"><Badge p={p} /></td>
                </tr>
              ))}
              {lista.length === 0 && (
                <tr><td colSpan={6} className="px-5 py-10 text-center text-conecta-muted">Nenhuma pendência com esses filtros.</td></tr>
              )}
            </tbody>
          </table>
        </div>
        {lista.length > limite && (
          <div className="p-4 text-center">
            <button type="button" onClick={() => setLimite((l) => l + 100)} className="text-[12px] font-display font-semibold text-conecta-accent hover:underline">
              Mostrar mais ({lista.length - limite} restantes)
            </button>
          </div>
        )}
      </ConectaCard>
    </div>
  );
}
