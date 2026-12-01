import { redirect } from 'next/navigation';
import { ConectaLogo } from '@/components/brand/ConectaLogo';
import { ConectaSymbol } from '@/components/brand/ConectaSymbol';
import { LogoutButton } from '@/components/layout/LogoutButton';
import { InicioModulos } from '@/components/inicio/InicioModulos';
import { getSession } from '@/lib/auth/session';
import { chipsDoInicio } from '@/lib/inicio/chips';
import { modulosDoPerfil } from '@/lib/inicio/modulos';
import { hasModuleAccess } from '@/lib/modules/permissions';

export const dynamic = 'force-dynamic';

export default async function InicioPage() {
  // Sessão expirada/inválida: volta ao login em vez de estourar 500 (o middleware só confere a presença do cookie).
  const s = await getSession();
  if (!s) redirect('/login');

  const nome = s.perfil === 'filial' ? s.filialNome : (s.nome ?? 'Administrador');
  const sub = s.perfil === 'filial' ? `Filial ${s.filialCodigo}` : `@${s.usuario}`;
  const primeiroNome = nome.split(' ')[0] ?? nome;

  const modulos = modulosDoPerfil({
    perfil: s.perfil,
    // Usuário gestor (do QLP): só os módulos liberados para ele.
    gestor: s.perfil === 'visualizador' && s.gestor,
    transporte: await hasModuleAccess(s, 'transporte'),
  });
  const chips = await chipsDoInicio(s, new Set(modulos.map((m) => m.slug)));
  const hoje = new Date().toLocaleDateString('pt-BR', { timeZone: 'America/Sao_Paulo', weekday: 'long', day: 'numeric', month: 'long' });

  return (
    <div className="relative flex min-h-screen w-full flex-col bg-white text-conecta-text">
      {/* Fundo suave azul/laranja */}
      <div className="pointer-events-none absolute inset-0 z-0 overflow-hidden" aria-hidden>
        <div className="cg-blob cg-blob-orange-soft absolute -left-32 -top-40 h-[560px] w-[560px] rounded-full" />
        <div className="cg-blob cg-blob-navy-soft absolute -right-32 top-1/4 h-[520px] w-[520px] rounded-full" />
      </div>
      <span aria-hidden className="pointer-events-none absolute bottom-0 left-0 top-0 z-10 w-1" style={{ background: 'linear-gradient(180deg, #E8621A 0%, #FF8C42 100%)' }} />

      <header className="relative z-20 flex shrink-0 items-center justify-between gap-3 px-4 py-4 sm:px-6 lg:px-10">
        <ConectaLogo variant="full" withSubtitle={false} className="origin-left scale-90" />
        <div className="flex items-center gap-3">
          <div className="hidden text-right sm:block">
            <div className="font-display text-sm font-semibold leading-tight text-conecta-primary">{nome}</div>
            <div className="text-[11px] text-conecta-muted">{sub}</div>
          </div>
          <LogoutButton />
        </div>
      </header>

      <main className="relative z-20 mx-auto w-full max-w-[1200px] flex-1 px-4 pb-8 sm:px-6 lg:px-10">
        <div className="mb-6 flex items-center gap-4">
          <ConectaSymbol className="w-12 shrink-0 lg:w-14" />
          <div className="min-w-0">
            <p className="font-display text-[10px] uppercase tracking-[0.35em] text-conecta-accent">{hoje}</p>
            <h1 className="font-display text-2xl font-extrabold leading-tight tracking-tight text-conecta-primary sm:text-[32px]">
              Olá, {primeiroNome}. <span className="text-conecta-accent">Para onde vamos?</span>
            </h1>
          </div>
        </div>
        <InicioModulos modulos={modulos} chips={chips} />
      </main>

      <footer
        className="relative z-20 mx-4 mb-6 mt-4 flex items-center justify-between gap-4 rounded-xl px-6 py-3 text-[11px] backdrop-blur-sm sm:mx-6 lg:mx-12"
        style={{ background: 'rgba(255, 255, 255, 0.75)', border: '1px solid rgba(13, 43, 107, 0.12)' }}
      >
        <span className="font-display uppercase tracking-[0.22em] text-conecta-primary/70">Conexão que gera valor · Pessoas que movem a nossa jornada</span>
        <span className="hidden text-conecta-muted sm:inline">
          © {new Date().getFullYear()} Conecta G&amp;G · Perlog · Desenvolvido por <span className="font-semibold text-conecta-accent">Juliano Patrick</span>
        </span>
      </footer>
    </div>
  );
}
