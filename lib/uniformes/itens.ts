import 'server-only';
import { eq } from 'drizzle-orm';
import { db, schema } from '@/db/client';
import { ITENS_UNIFORME } from './tipos';

/** Chave da lista de itens na tabela `opcoes` (a mesma das outras listas editáveis; não precisa de migration). */
export const CHAVE_ITENS_UNIFORME = 'uniformes_itens';

/** Itens que podem ser pedidos: a lista salva pelo admin ou, se ainda não houver, a lista padrão do antigo formulário. */
export async function listarItensUniforme(): Promise<string[]> {
  try {
    const [r] = await db.select().from(schema.opcoes).where(eq(schema.opcoes.chave, CHAVE_ITENS_UNIFORME)).limit(1);
    const salvos = (r?.valores ?? []).map((v) => v.trim()).filter(Boolean);
    return salvos.length > 0 ? salvos : [...ITENS_UNIFORME];
  } catch {
    return [...ITENS_UNIFORME];
  }
}
