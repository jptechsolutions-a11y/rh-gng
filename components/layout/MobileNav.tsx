'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Menu, X, LogOut } from 'lucide-react';
import { ConectaLogo } from '@/components/brand/ConectaLogo';
import { cn } from '@/lib/cn';
import { logoutAction } from '@/actions/auth';
import {
  FILIAL_NAV, ADMIN_NAV, VISUALIZADOR_NAV, ENTREVISTAS_VISUALIZADOR_NAV,
  AVALIACAO_NAV_BASE, AVALIACAO_NAV_ADMIN_EXTRAS,
  ESCUTA_NAV_BASE, ESCUTA_NAV_ADMIN_EXTRAS,
  INDICADORES_NAV_BASE,
  QLP_NAV_BASE, QLP_NAV_ADMIN_EXTRAS,
  TRANSPORTE_NAV_BASE, TRANSPORTE_NAV_ADMIN_EXTRAS,
  VAGAS_NAV_BASE, VAGAS_NAV_ADMIN_EXTRAS,
  PESQUISAS_NAV,
  EPI_NAV_BASE, EPI_NAV_ADMIN_EXTRAS,
  IC_NAV_BASE, IC_NAV_ADMIN_EXTRAS,
  EXPERIENCIA_NAV_BASE, EXPERIENCIA_NAV_ADMIN_EXTRAS,
  COMITE_NAV,
  UNIFORMES_NAV_ADMIN, UNIFORMES_NAV_BASE, UNIFORMES_NAV_GESTAO,
  MEDIDAS_NAV_ADMIN, MEDIDAS_NAV_GESTAO, MEDIDAS_NAV_BASE,
  ANIVERSARIANTES_NAV,
} from './nav-config';

export function MobileNav({ perfil, nome, subtitulo }: { perfil: 'filial' | 'admin' | 'visualizador'; nome: string; subtitulo: string }) {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();

  const inAvaliacao =
    pathname === '/avaliacao' ||
    pathname.startsWith('/avaliacao/') ||
    pathname.startsWith('/admin/config/pessoas') ||
    pathname.startsWith('/admin/config/competencias');
  const inEscuta =
    pathname === '/escuta' ||
    pathname.startsWith('/escuta/') ||
    pathname.startsWith('/admin/config/escuta');
  const inIndicadores =
    pathname === '/indicadores' ||
    pathname.startsWith('/indicadores/');
  const inQlp =
    pathname === '/qlp' ||
    pathname.startsWith('/qlp/');
  const inTransporte =
    pathname === '/transporte' ||
    pathname.startsWith('/transporte/') ||
    pathname.startsWith('/admin/config/transporte');
  const inVagas =
    pathname === '/vagas' ||
    pathname.startsWith('/vagas/');
  const inComite =
    pathname === '/comite' ||
    pathname.startsWith('/comite/');
  const inExp =
    pathname === '/experiencia' ||
    pathname.startsWith('/experiencia/');
  const inIc =
    pathname === '/ic' ||
    pathname.startsWith('/ic/');
  const inEpi =
    pathname === '/epi' ||
    pathname.startsWith('/epi/');
  const inPesquisas =
    pathname === '/pesquisas' ||
    pathname.startsWith('/pesquisas/');
  const inUniformes =
    pathname === '/uniformes' ||
    pathname.startsWith('/uniformes/');
  const inMedidas =
    pathname === '/medidas' ||
    pathname.startsWith('/medidas/');
  const inAniv =
    pathname === '/aniversariantes' ||
    pathname.startsWith('/aniversariantes/');

  const inEntrevistasVisualizador =
    perfil === 'visualizador' && (
      pathname === '/historico' ||
      pathname.startsWith('/historico/') ||
      pathname.startsWith('/entrevista/') ||
      pathname.startsWith('/candidato/')
    );

  const nav = inMedidas
    ? perfil === 'admin' ? MEDIDAS_NAV_ADMIN : perfil === 'filial' ? MEDIDAS_NAV_GESTAO : MEDIDAS_NAV_BASE
    : inAniv
    ? ANIVERSARIANTES_NAV
    : inUniformes
    ? perfil === 'admin' ? UNIFORMES_NAV_ADMIN : perfil === 'filial' ? UNIFORMES_NAV_GESTAO : UNIFORMES_NAV_BASE
    : inComite
    ? COMITE_NAV
    : inExp
    ? perfil === 'admin'
      ? [...EXPERIENCIA_NAV_BASE, ...EXPERIENCIA_NAV_ADMIN_EXTRAS]
      : EXPERIENCIA_NAV_BASE
    : inIc
    ? perfil === 'admin'
      ? [...IC_NAV_BASE, ...IC_NAV_ADMIN_EXTRAS]
      : IC_NAV_BASE
    : inEpi
    ? perfil === 'admin'
      ? [...EPI_NAV_BASE, ...EPI_NAV_ADMIN_EXTRAS]
      : EPI_NAV_BASE
    : inPesquisas
    ? PESQUISAS_NAV
    : inTransporte
    ? perfil === 'admin'
      ? [...TRANSPORTE_NAV_BASE, ...TRANSPORTE_NAV_ADMIN_EXTRAS]
      : TRANSPORTE_NAV_BASE
    : inVagas
    ? perfil === 'admin'
      ? [...VAGAS_NAV_BASE, ...VAGAS_NAV_ADMIN_EXTRAS]
      : VAGAS_NAV_BASE
    : inQlp
    ? perfil === 'admin'
      ? [...QLP_NAV_BASE, ...QLP_NAV_ADMIN_EXTRAS]
      : QLP_NAV_BASE
    : inIndicadores
      ? INDICADORES_NAV_BASE
      : inEscuta
        ? perfil === 'admin'
          ? [...ESCUTA_NAV_BASE, ...ESCUTA_NAV_ADMIN_EXTRAS]
          : ESCUTA_NAV_BASE
        : inAvaliacao
          ? perfil === 'admin'
            ? [...AVALIACAO_NAV_BASE, ...AVALIACAO_NAV_ADMIN_EXTRAS]
            : AVALIACAO_NAV_BASE
          : inEntrevistasVisualizador
            ? ENTREVISTAS_VISUALIZADOR_NAV
            : perfil === 'admin'
              ? ADMIN_NAV
              : perfil === 'visualizador'
                ? VISUALIZADOR_NAV
                : FILIAL_NAV;

  useEffect(() => setOpen(false), [pathname]);
  useEffect(() => {
    if (!open) return;
    const orig = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = orig; };
  }, [open]);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="Abrir menu"
        className="md:hidden inline-flex items-center justify-center h-10 w-10 rounded-md border border-slate-200 bg-white text-conecta-primary hover:border-conecta-accent/40 hover:text-conecta-accent transition-colors"
      >
        <Menu className="h-5 w-5" />
      </button>

      {open && (
        <div className="md:hidden fixed inset-0 z-50">
          <button
            type="button"
            aria-label="Fechar menu"
            onClick={() => setOpen(false)}
            className="absolute inset-0 bg-conecta-dark/55 backdrop-blur-sm animate-fade-in"
          />
          <aside className="relative flex h-full w-72 max-w-[85%] flex-col text-white shadow-elev animate-fade-in overflow-hidden">
            {/* Azul Conecta forte e sólido */}
            <div
              className="absolute inset-0 -z-10"
              aria-hidden
              style={{ background: '#0D2B6B' }}
            />
            {/* Linha lateral laranja */}
            <span
              aria-hidden
              className="pointer-events-none absolute inset-y-0 right-0 w-[2px] z-10"
              style={{
                background:
                  'linear-gradient(180deg, rgba(232,98,26,0) 0%, #E8621A 18%, #E8621A 82%, rgba(232,98,26,0) 100%)',
              }}
            />
            {/* Dashes topo */}
            <div className="absolute top-4 left-4 z-10 flex flex-col gap-1.5" aria-hidden>
              <span className="block h-[3px] w-10 rounded-full bg-conecta-accent" />
              <span className="block h-[3px] w-6 rounded-full bg-conecta-accent/65" />
              <span className="block h-[3px] w-3 rounded-full bg-conecta-accent/35" />
            </div>

            <div className="relative z-10 px-5 pt-12 pb-5 border-b border-white/10 flex items-start justify-between gap-2">
              <div>
                <ConectaLogo variant="mono" withSubtitle className="scale-90 origin-left" />
                <div className="mt-4 flex items-center gap-2">
                  <span className="h-[2px] w-6 bg-conecta-accent" />
                  <span className="font-display text-[10px] uppercase tracking-[0.32em] text-conecta-accent font-semibold">
                    Conecta G&G
                  </span>
                </div>
                <div className="mt-2 text-sm font-display font-semibold text-white truncate">
                  {nome}
                </div>
                <div className="text-[11px] text-white/55 truncate">{subtitulo}</div>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Fechar"
                className="text-white/65 hover:text-conecta-accent transition-colors"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <nav className="relative z-10 flex-1 px-3 py-4 space-y-0.5 overflow-y-auto">
              {nav.map(({ href, label, icon: Icon }) => {
                const isRoot =
                  href === '/admin' ||
                  href === '/painel' ||
                  href === '/avaliacao' ||
                  href === '/qlp' ||
                  href === '/transporte' ||
                  href === '/vagas' ||
                  href === '/pesquisas' ||
                  href === '/epi' ||
                  href === '/ic';
                const active = isRoot ? pathname === href : (pathname === href || pathname.startsWith(href + '/'));
                return (
                  <Link
                    key={href}
                    href={href}
                    className={cn(
                      'group relative flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-display transition-colors',
                      active
                        ? 'bg-conecta-accent/22 text-white font-semibold shadow-[inset_0_0_0_1px_rgba(232,98,26,0.3)]'
                        : 'text-white/72 hover:bg-white/[0.07] hover:text-white',
                    )}
                  >
                    {active && (
                      <span
                        aria-hidden
                        className="absolute left-0 top-1.5 bottom-1.5 w-[3px] rounded-r"
                        style={{ background: '#E8621A' }}
                      />
                    )}
                    <Icon
                      className={cn(
                        'h-[18px] w-[18px] shrink-0 transition-colors',
                        active ? 'text-conecta-accent' : 'text-white/55 group-hover:text-conecta-accent',
                      )}
                    />
                    <span className="truncate">{label}</span>
                  </Link>
                );
              })}
            </nav>

            <div className="relative z-10 px-5 pb-2">
              <div className="flex items-center gap-2 mb-3 opacity-75">
                <span className="h-[2px] w-5 bg-conecta-accent" />
                <span className="font-display text-[9px] uppercase tracking-[0.3em] text-conecta-muted">
                  Escuta que conecta · Diálogo que transforma
                </span>
              </div>
            </div>

            <form action={logoutAction} className="relative z-10 p-3 border-t border-conecta-primary/10">
              <button
                type="submit"
                className="w-full flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-display text-conecta-muted hover:bg-conecta-accent/10 hover:text-conecta-accent transition-colors"
              >
                <LogOut className="h-4 w-4" />
                Sair
              </button>
            </form>
          </aside>
        </div>
      )}
    </>
  );
}
