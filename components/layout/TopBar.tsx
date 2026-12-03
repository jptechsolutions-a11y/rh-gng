import { Building2 } from 'lucide-react';
import { LogoutButton } from './LogoutButton';
import { HomeButton } from './HomeButton';

export function TopBar({
  titulo,
  subtitulo,
  badge,
}: {
  titulo: string;
  subtitulo?: string;
  badge?: string;
}) {
  return (
    <header
      className="print:hidden relative sm:sticky sm:top-0 z-10 bg-white/85 backdrop-blur px-4 py-3 sm:px-6 sm:py-4 flex flex-col items-stretch gap-2 sm:flex-row sm:items-center sm:justify-between sm:gap-3"
      style={{
        borderBottom: '1px solid rgba(13, 43, 107, 0.08)',
        boxShadow: '0 1px 12px -4px rgba(13, 43, 107, 0.08)',
      }}
    >
      <div className="min-w-0">
        <h1 className="font-display text-[19px] lg:text-[22px] font-extrabold text-conecta-primary tracking-tight leading-tight sm:truncate">
          {titulo}
        </h1>
        {subtitulo && (
          <p className="text-[13px] text-conecta-muted mt-0.5 sm:truncate">{subtitulo}</p>
        )}
      </div>

      {/* Faixa decorativa fininha azul→laranja */}
      <span
        aria-hidden
        className="hidden md:block absolute bottom-0 left-0 right-0 h-[2px] opacity-70"
        style={{
          background:
            'linear-gradient(90deg, rgba(13,43,107,0) 0%, rgba(13,43,107,0.25) 30%, rgba(232,98,26,0.35) 70%, rgba(232,98,26,0) 100%)',
        }}
      />

      <div className="flex items-center gap-2 sm:shrink-0">
        {badge && (
          <div
            className="inline-flex items-center gap-2 text-[11px] font-display font-semibold uppercase tracking-[0.12em] text-conecta-primary px-3 py-1.5 rounded-full"
            style={{
              background: 'rgba(13, 43, 107, 0.06)',
              border: '1px solid rgba(13, 43, 107, 0.14)',
            }}
          >
            <Building2 className="h-3.5 w-3.5 text-conecta-accent" />
            {badge}
          </div>
        )}
        {/* No celular, Início e Sair ficam na barra fixa do topo. */}
        <div className="hidden sm:flex items-center gap-2">
          <HomeButton />
          <LogoutButton />
        </div>
      </div>
    </header>
  );
}
