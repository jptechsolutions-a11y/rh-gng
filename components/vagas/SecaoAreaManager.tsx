'use client';

import { useMemo, useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { RotateCcw, Search } from 'lucide-react';
import { useConfirm } from '@/components/ui/confirm-dialog';
import {
  salvarMapeamento,
  excluirMapeamento,
  type MapeamentoSecao,
} from '@/actions/vagas/classificacao-secao';

const selectClass =
  'h-11 sm:h-9 w-full rounded-md border border-conecta-primary/15 bg-white text-base sm:text-sm px-2 focus:outline-none focus:ring-2 focus:ring-conecta-accent/30 disabled:opacity-60';

const PADRAO = 'Área de Apoio';
const rotulo = (c: string) => c.replace(/^Área de /, '');

type Linha = {
  secao: string;
  classificacao: string;
  mapeada: boolean;
  id?: string;
  atualizadoPorNome?: string | null;
};

/**
 * Define em qual ÁREA (Apoio / Expansão / Operação / Transporte) cada SEÇÃO do
 * Quadro de Vagas entra. Lista todas as seções do sistema (mapeadas ou não).
 */
export function SecaoAreaManager({
  mapeamentos,
  naoMapeadas,
  classificacoes,
}: {
  mapeamentos: MapeamentoSecao[];
  naoMapeadas: string[];
  classificacoes: readonly string[];
}) {
  const router = useRouter();
  const confirmar = useConfirm();
  const [pending, start] = useTransition();
  const [busca, setBusca] = useState('');
  const [filtroArea, setFiltroArea] = useState<string>('');

  const linhas = useMemo<Linha[]>(() => {
    const l: Linha[] = [
      ...mapeamentos.map((m) => ({
        secao: m.secao,
        classificacao: m.classificacao,
        mapeada: true,
        id: m.id,
        atualizadoPorNome: m.atualizadoPorNome,
      })),
      ...naoMapeadas.map((s) => ({ secao: s, classificacao: PADRAO, mapeada: false })),
    ];
    return l.sort((a, b) => a.secao.localeCompare(b.secao));
  }, [mapeamentos, naoMapeadas]);

  const contagem = useMemo(() => {
    const m = new Map<string, number>();
    for (const l of linhas) m.set(l.classificacao, (m.get(l.classificacao) ?? 0) + 1);
    return m;
  }, [linhas]);

  const visiveis = linhas.filter(
    (l) =>
      (!filtroArea || l.classificacao === filtroArea) &&
      (!busca || l.secao.toLowerCase().includes(busca.toLowerCase())),
  );

  const alterar = (secao: string, classificacao: string) => {
    start(async () => {
      try {
        await salvarMapeamento(secao, classificacao);
        toast.success(`${secao} → ${rotulo(classificacao)}`);
        router.refresh();
      } catch (e) {
        toast.error(e instanceof Error ? e.message : 'Erro');
      }
    });
  };

  const restaurarPadrao = async (l: Linha) => {
    if (!l.id) return;
    if (
      !(await confirmar({
        titulo: 'Voltar ao padrão',
        descricao: `A seção "${l.secao}" volta a cair em "${rotulo(PADRAO)}" (padrão).`,
        perigo: true,
        confirmLabel: 'Remover',
      }))
    )
      return;
    start(async () => {
      try {
        await excluirMapeamento(l.id!);
        toast.success('Seção voltou ao padrão');
        router.refresh();
      } catch (e) {
        toast.error(e instanceof Error ? e.message : 'Erro');
      }
    });
  };

  return (
    <div className="space-y-4">
      <div className="space-y-1">
        <p className="text-sm text-conecta-primary font-medium">Em qual área cada seção entra</p>
        <p className="text-[13px] text-conecta-muted leading-snug">
          Escolha a área de cada seção — o Quadro de Vagas agrupa por esta configuração. Seções sem
          definição ficam em <strong>{rotulo(PADRAO)}</strong>.
        </p>
      </div>

      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setFiltroArea('')}
          className={`min-h-9 rounded-full border px-3 text-xs font-medium ${
            filtroArea === '' ? 'bg-conecta-primary text-white border-conecta-primary' : 'bg-white border-conecta-primary/20 text-conecta-primary'
          }`}
        >
          Todas ({linhas.length})
        </button>
        {classificacoes.map((c) => (
          <button
            key={c}
            type="button"
            onClick={() => setFiltroArea(filtroArea === c ? '' : c)}
            className={`min-h-9 rounded-full border px-3 text-xs font-medium ${
              filtroArea === c ? 'bg-conecta-primary text-white border-conecta-primary' : 'bg-white border-conecta-primary/20 text-conecta-primary'
            }`}
          >
            {rotulo(c)} ({contagem.get(c) ?? 0})
          </button>
        ))}
      </div>

      <div className="relative">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-conecta-muted" />
        <input
          value={busca}
          onChange={(e) => setBusca(e.target.value)}
          placeholder="Buscar seção…"
          className="h-11 sm:h-9 w-full rounded-md border border-conecta-primary/15 bg-white pl-9 pr-3 text-base sm:text-sm focus:outline-none focus:ring-2 focus:ring-conecta-accent/30"
        />
      </div>

      <ul className="divide-y divide-slate-100 rounded-lg border border-conecta-primary/10 bg-white">
        {visiveis.map((l) => (
          <li
            key={l.secao}
            className="flex flex-col gap-2 p-3 sm:flex-row sm:items-center sm:gap-3 hover:bg-slate-50/60"
          >
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium text-conecta-primary" title={l.secao}>
                {l.secao}
              </p>
              <p className="text-[11px] text-conecta-muted">
                {l.mapeada
                  ? l.atualizadoPorNome
                    ? `Definida por ${l.atualizadoPorNome}`
                    : 'Definida'
                  : 'Sem definição (padrão)'}
              </p>
            </div>
            <div className="flex items-center gap-2 sm:w-64">
              <select
                aria-label={`Área da seção ${l.secao}`}
                value={l.classificacao}
                disabled={pending}
                onChange={(e) => alterar(l.secao, e.target.value)}
                className={selectClass}
              >
                {classificacoes.map((c) => (
                  <option key={c} value={c}>
                    {rotulo(c)}
                  </option>
                ))}
              </select>
              {l.mapeada && (
                <button
                  type="button"
                  onClick={() => restaurarPadrao(l)}
                  disabled={pending}
                  title="Voltar ao padrão"
                  aria-label={`Voltar ${l.secao} ao padrão`}
                  className="inline-flex h-11 w-11 sm:h-9 sm:w-9 shrink-0 items-center justify-center rounded-md border border-slate-200 text-conecta-muted hover:bg-slate-50 disabled:opacity-50"
                >
                  <RotateCcw className="h-4 w-4" />
                </button>
              )}
            </div>
          </li>
        ))}
        {visiveis.length === 0 && (
          <li className="py-8 text-center text-sm text-conecta-muted">Nenhuma seção encontrada.</li>
        )}
      </ul>
    </div>
  );
}
