import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { getSession } from '@/lib/auth/session';
import { gestorPodeAcessar } from '@/lib/modules/gestor';
import { Sidebar } from '@/components/layout/Sidebar';
import { MobileNav } from '@/components/layout/MobileNav';
import { HomeButton } from '@/components/layout/HomeButton';
import { LogoutButton } from '@/components/layout/LogoutButton';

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
        {/* Celular: barra fixa e enxuta (menu + marca em texto + Início e Sair só com ícone). Sem imagem, para sobrar tela. */}
        <div
          className="sm:hidden print:hidden sticky top-0 z-30 flex items-center gap-2 border-b border-slate-100 bg-white px-3 py-2"
          suppressHydrationWarning
        >
          <MobileNav perfil={s.perfil} nome={nome} subtitulo={sub} />
          <span className="min-w-0 flex-1 truncate font-display text-[17px] font-extrabold tracking-tight text-conecta-primary">
            Conecta <span className="text-conecta-accent">G&amp;G+</span>
          </span>
          <HomeButton compact />
          <LogoutButton compact />
        </div>
        {children}
      </main>
    </div>
  );
}
