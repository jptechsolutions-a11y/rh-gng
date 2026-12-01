'use client';

import { Filter, Search } from 'lucide-react';

/** Um seletor do painel: "Filial: todas" quando nada está escolhido. */
export interface CampoFiltro {
  id: string;
  /** Texto antes dos dois-pontos: "Filial", "Função"… */
  rotulo: string;
  valor: string;
  opcoes: { valor: string; rotulo?: string }[];
  /** "todas" (padrão) ou "todos" */
  generoMasculino?: boolean;
  /** Sem a opção "todas": o seletor sempre tem um valor (ex.: mês de referência). Cada opção aparece como "Rótulo: opção". */
  semTodos?: boolean;
  /** Mostra o valor mas não deixa mudar (ex.: o mês quando o período é "hoje"). */
  desabilitado?: boolean;
  onChange: (valor: string) => void;
}

const selectClass =
  'w-full min-w-0 rounded-lg border border-conecta-primary/15 bg-white px-3 py-2 text-sm font-display text-conecta-primary focus:outline-none focus:border-conecta-accent focus:ring-2 focus:ring-conecta-accent/25';

/**
 * Painel de filtros no padrão do módulo Indicadores: título "Filtros", seletores "Campo: todas",
 * busca com ícone laranja e botão "Limpar". Uma coluna no celular, duas no tablet e três no computador.
 */
export function PainelFiltros({
  campos, busca, onBusca, placeholderBusca = 'Buscar por nome ou matrícula', onLimpar,
}: {
  campos: CampoFiltro[];
  busca?: string;
  onBusca?: (v: string) => void;
  placeholderBusca?: string;
  onLimpar?: () => void;
}) {
  return (
    <div>
      <div className="mb-2 flex items-center gap-2">
        <Filter className="h-3.5 w-3.5 text-conecta-accent" />
        <span className="font-display text-[10px] uppercase tracking-[0.18em] text-conecta-muted">Filtros</span>
        {onLimpar && (
          <button
            type="button"
            onClick={onLimpar}
            className="ml-auto text-[11px] font-display font-semibold uppercase tracking-[0.18em] text-conecta-muted transition-colors hover:text-conecta-accent"
          >
            Limpar
          </button>
        )}
      </div>
      <div className="grid gap-2 md:grid-cols-2 lg:grid-cols-3">
        {campos.map((c) => (
          <select key={c.id} className={`${selectClass} disabled:cursor-not-allowed disabled:bg-slate-50 disabled:opacity-60`} disabled={c.desabilitado} value={c.valor} onChange={(e) => c.onChange(e.target.value)} aria-label={c.rotulo}>
            {!c.semTodos && <option value="">{c.rotulo}: {c.generoMasculino ? 'todos' : 'todas'}</option>}
            {c.opcoes.map((o) => (
              <option key={o.valor} value={o.valor}>{c.semTodos ? `${c.rotulo}: ${o.rotulo ?? o.valor}` : o.rotulo ?? o.valor}</option>
            ))}
          </select>
        ))}
        {onBusca && (
          <div className="relative md:col-span-2 lg:col-span-3">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-conecta-accent" />
            <input
              placeholder={placeholderBusca}
              value={busca ?? ''}
              onChange={(e) => onBusca(e.target.value)}
              className="flex h-10 w-full rounded-md border border-conecta-primary/15 bg-white py-2 pl-9 pr-3 text-sm shadow-sm placeholder:text-slate-400 focus-visible:border-conecta-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-conecta-accent/30"
            />
          </div>
        )}
      </div>
    </div>
  );
}
