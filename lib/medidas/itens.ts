import 'server-only';
import { eq } from 'drizzle-orm';
import { db, schema } from '@/db/client';
import { MOTIVOS_PADRAO } from './tipos';

/** Chave da lista de motivos na tabela `opcoes` (a mesma das outras listas editáveis; não precisa de migration). */
export const CHAVE_MOTIVOS_MEDIDA = 'medidas_motivos';

/** Motivos que podem ser escolhidos: a lista salva pelo admin ou, se ainda não houver, a lista padrão. */
export async function listarMotivosMedida(): Promise<string[]> {
  try {
    const [r] = await db.select().from(schema.opcoes).where(eq(schema.opcoes.chave, CHAVE_MOTIVOS_MEDIDA)).limit(1);
    const salvos = (r?.valores ?? []).map((v) => v.trim()).filter(Boolean);
    return salvos.length > 0 ? salvos : [...MOTIVOS_PADRAO];
  } catch {
    return [...MOTIVOS_PADRAO];
  }
}
