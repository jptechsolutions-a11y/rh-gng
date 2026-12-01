'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowLeft, Printer } from 'lucide-react';
import { ConectaCard } from '@/components/ui/conecta-card';
import { PainelFiltros } from '@/components/ui/painel-filtros';
import { MESES } from '@/lib/aniversariantes/tipos';

/** Escolha do mês e da filial do cartaz + botão de imprimir (some na impressão). */
export function CartazBarra({
  mes, filial, filiais, total,
}: {
  mes: number;
  filial: string;
  filiais: { codigo: string; nome: string }[];
  total: number;
}) {
  const router = useRouter();
  const ir = (m: number, f: string) => router.push(`/aniversariantes/cartaz?mes=${m}${f ? `&filial=${f}` : ''}`);
  return (
    <div className="print:hidden space-y-3">
      <ConectaCard>
        <PainelFiltros
          campos={[
            { id: 'mes', rotulo: 'Mês', valor: String(mes), semTodos: true, opcoes: MESES.map((n, i) => ({ valor: String(i + 1), rotulo: n })), onChange: (v) => ir(Number(v), filial) },
            ...(filiais.length > 1
              ? [{ id: 'filial', rotulo: 'Filial', valor: filial, opcoes: filiais.map((f) => ({ valor: f.codigo, rotulo: `${f.codigo} — ${f.nome}` })), onChange: (v: string) => ir(mes, v) }]
              : []),
          ]}
        />
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <Link href="/aniversariantes" className="inline-flex items-center gap-1.5 text-sm text-conecta-muted hover:text-conecta-accent">
            <ArrowLeft className="h-4 w-4" /> Voltar ao mural
          </Link>
          <p className="text-[12px] text-conecta-muted">{total === 0 ? 'Nenhum cartaz neste mês.' : `${total} ${total === 1 ? 'cartaz' : 'cartazes'} — um por folha A4.`}</p>
          <button
            type="button"
            onClick={() => window.print()}
            disabled={total === 0}
            className="ml-auto inline-flex items-center gap-2 rounded-lg bg-conecta-accent px-4 py-2.5 text-[12px] font-display font-semibold uppercase tracking-[0.14em] text-white hover:brightness-110 disabled:opacity-50"
          >
            <Printer className="h-4 w-4" /> Imprimir / salvar como PDF
          </button>
        </div>
        <p className="mt-2 text-[11px] text-conecta-muted">Na janela de impressão, deixe as margens em “Nenhuma” e marque “Gráficos de plano de fundo” para sair com as cores.</p>
      </ConectaCard>
    </div>
  );
}
