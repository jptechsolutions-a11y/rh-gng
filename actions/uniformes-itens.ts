'use server';

import { revalidatePath } from 'next/cache';
import { eq } from 'drizzle-orm';
import { db, schema } from '@/db/client';
import { requireSession } from '@/lib/auth/session';
import { CHAVE_ITENS_UNIFORME } from '@/lib/uniformes/itens';

type Res = { ok: true } | { ok: false; erro: string };

const MAX_ITENS = 60;
const MAX_TAMANHO = 80;

/** Salva a lista de itens de uniforme (só admin). `null` volta para a lista padrão. */
export async function salvarItensUniforme(itens: string[] | null): Promise<Res> {
  try {
    const s = await requireSession();
    if (s.perfil !== 'admin') return { ok: false, erro: 'só o administrador pode editar os itens' };

    if (itens === null) {
      await db.delete(schema.opcoes).where(eq(schema.opcoes.chave, CHAVE_ITENS_UNIFORME));
    } else {
      const limpos = itens.map((i) => i.trim().replace(/\s+/g, ' ')).filter(Boolean);
      if (limpos.length === 0) return { ok: false, erro: 'mantenha ao menos um item' };
      if (limpos.length > MAX_ITENS) return { ok: false, erro: `no máximo ${MAX_ITENS} itens` };
      if (limpos.some((i) => i.length > MAX_TAMANHO)) return { ok: false, erro: `cada item pode ter no máximo ${MAX_TAMANHO} caracteres` };
      const vistos = new Set<string>();
      for (const i of limpos) {
        const k = i.toLowerCase();
        if (vistos.has(k)) return { ok: false, erro: `o item “${i}” está repetido` };
        vistos.add(k);
      }
      const [ex] = await db.select({ c: schema.opcoes.chave }).from(schema.opcoes).where(eq(schema.opcoes.chave, CHAVE_ITENS_UNIFORME)).limit(1);
      if (ex) await db.update(schema.opcoes).set({ valores: limpos, updatedAt: new Date() }).where(eq(schema.opcoes.chave, CHAVE_ITENS_UNIFORME));
      else await db.insert(schema.opcoes).values({ chave: CHAVE_ITENS_UNIFORME, valores: limpos });
    }
    revalidatePath('/uniformes');
    revalidatePath('/uniformes/solicitar');
    revalidatePath('/uniformes/itens');
    return { ok: true };
  } catch (e) {
    return { ok: false, erro: e instanceof Error ? e.message : 'erro ao salvar' };
  }
}
