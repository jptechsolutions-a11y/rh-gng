import { cn } from '@/lib/cn';

/**
 * Envolve um cartão de resumo (KPI) para que o clique aplique o filtro correspondente.
 * Clicar de novo no cartão ativo remove o filtro. Sem `onClick`, só renderiza o cartão.
 */
export function CartaoFiltro({
  children, ativo = false, cor = '#E8621A', onClick, titulo, className,
}: {
  children: React.ReactNode;
  ativo?: boolean;
  cor?: string;
  onClick?: () => void;
  titulo?: string;
  className?: string;
}) {
  if (!onClick) return <div className={cn('h-full', className)}>{children}</div>;
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={ativo}
      title={titulo ?? (ativo ? 'Clique para remover o filtro' : 'Clique para filtrar')}
      className={cn(
        'block h-full w-full cursor-pointer rounded-xl text-left transition hover:-translate-y-0.5 focus:outline-none focus-visible:ring-2',
        ativo && 'ring-2',
        className,
      )}
      style={{ ['--tw-ring-color' as string]: cor }}
    >
      {children}
    </button>
  );
}
