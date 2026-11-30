import { redirect } from 'next/navigation';
import { getSession } from '@/lib/auth/session';
import { destinoSeguro } from '@/lib/auth/destino';
import { LoginExperience } from './LoginExperience';

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { next } = await searchParams;
  const s = await getSession();
  if (s) redirect(destinoSeguro(next));

  return <LoginExperience />;
}
