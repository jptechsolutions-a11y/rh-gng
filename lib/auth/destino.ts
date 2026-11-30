/**
 * Destino depois do login (parâmetro `next`): só aceita caminhos internos do sistema,
 * para o link não virar um redirecionamento para outro site. Qualquer coisa estranha volta ao início.
 */
export const DESTINO_PADRAO = '/inicio';

export function destinoSeguro(next: string | null | undefined): string {
  if (!next) return DESTINO_PADRAO;
  const n = next.trim();
  if (n.length === 0 || n.length > 200) return DESTINO_PADRAO;
  if (!n.startsWith('/') || n.startsWith('//')) return DESTINO_PADRAO; // precisa ser caminho interno
  if (/[\\\s\u0000-\u001f]/.test(n)) return DESTINO_PADRAO; // sem barra invertida, espaços ou caracteres de controle
  if (n === '/login' || n.startsWith('/login/') || n.startsWith('/login?') || n.startsWith('/api/')) return DESTINO_PADRAO;
  return n;
}
