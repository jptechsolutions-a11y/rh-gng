import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { getSession } from '@/lib/auth/session';
import { gestorPodeAcessar } from '@/lib/modules/gestor';
import { Sidebar } from '@/components/layout/Sidebar';
import { MobileNav } from '@/components/layout/MobileNav';
import { ConectaLogo } from '@/components/brand/ConectaLogo';

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const s = await getSession();
  if (!s) {
    // Guarda o endereço pedido: depois do login a pessoa volta para ele (link direto, ex.: Uniformes).
    const caminho = (await headers()).get('x-pathname') ?? '';
    redirect(caminho ? `/login?next=${encodeURIComponent(caminho)}` : '/login');
  }

  // Usuário gestor: só os módulos liberados (qualquer outro caminho volta para o início).
  if (s.perfil === 'visualizador' && s.gestor) {
    const caminho = (await headers()).get('x-pathname') ?? '';
    if (caminho && !gestorPodeAcessar(caminho)) redirect('/inicio');
  }

  const nome = s.perfil === 'filial' ? s.filialNome : (s.nome ?? 'Administrador');
  const sub  = s.perfil === 'filial' ? `Filial ${s.filialCodigo}` : `@${s.usuario}`;

  return (
    <div className="flex min-h-screen">
      <Sidebar perfil={s.perfil} nome={nome} subtitulo={sub} />
      <main className="flex-1 min-w-0 flex flex-col">
        <div
          className="sm:hidden print:hidden flex items-center gap-3 border-b border-slate-100 bg-white px-4 py-3"
          suppressHydrationWarning
        >
          <MobileNav perfil={s.perfil} nome={nome} subtitulo={sub} />
          <ConectaLogo withSubtitle={false} className="scale-90 origin-left" />
        </div>
        {children}
      </main>
    </div>
  );
}
