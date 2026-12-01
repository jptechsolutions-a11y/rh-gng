import type { Session } from '@/lib/auth/session';
import { normalizarCodigoFilial } from '@/lib/vagas/normalizar-codigo-filial';

/**
 * Quem pode mudar o andamento das solicitações (uniformes, medidas): o admin (Gente e Gestão),
 * em qualquer filial, e o usuário de filial, só nas solicitações da própria filial.
 * Gestores, regionais e nacionais só solicitam e acompanham.
 */
export function podeGerirFilial(s: Session, filialCodigo: string): boolean {
  if (s.perfil === 'admin') return true;
  if (s.perfil === 'filial') return normalizarCodigoFilial(s.filialCodigo) === normalizarCodigoFilial(filialCodigo);
  return false;
}

/** A sessão tem alguma tela de gestão das solicitações (admin e filial)? */
export const temGestaoDeSolicitacoes = (s: Session): boolean => s.perfil === 'admin' || s.perfil === 'filial';
