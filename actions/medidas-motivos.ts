'use server';

import { revalidatePath } from 'next/cache';
import { eq } from 'drizzle-orm';
import { db, schema } from '@/db/client';
import { requireSession } from '@/lib/auth/session';
import { CHAVE_MOTIVOS_MEDIDA } from '@/lib/medidas/itens';
import { MOTIVO_OUTRO } from '@/lib/medidas/tipos';

type Res = { ok: true } | { ok: false; erro: string };

const MAX_MOTIVOS = 40;
const MAX_TAMANHO = 80;

/** Salva a lista de motivos de medida (só admin). `null` volta para a lista padrão. */
export async function salvarMotivosMedida(motivos: string[] | null): Promise<Res> {
  try {
    const s = await requireSession();
    if (s.perfil !== 'admin') return { ok: false, erro: 'só o administrador pode editar os motivos' };

    if (motivos === null) {
      await db.delete(schema.opcoes).where(eq(schema.opcoes.chave, CHAVE_MOTIVOS_MEDIDA));
    } else {
      const limpos = motivos.map((m) => m.trim().replace(/\s+/g, ' ')).filter(Boolean);
      if (limpos.length === 0) return { ok: false, erro: 'mantenha ao menos um motivo' };
      if (limpos.length > MAX_MOTIVOS) return { ok: false, erro: `no máximo ${MAX_MOTIVOS} motivos` };
      if (limpos.some((m) => m.length > MAX_TAMANHO)) return { ok: false, erro: `cada motivo pode ter no máximo ${MAX_TAMANHO} caracteres` };
      if (limpos.some((m) => m.toLowerCase() === MOTIVO_OUTRO.toLowerCase())) return { ok: false, erro: `“${MOTIVO_OUTRO}” já existe como opção automática` };
      const vistos = new Set<string>();
      for (const m of limpos) {
        const k = m.toLowerCase();
        if (vistos.has(k)) return { ok: false, erro: `o motivo “${m}” está repetido` };
        vistos.add(k);
      }
      const [ex] = await db.select({ c: schema.opcoes.chave }).from(schema.opcoes).where(eq(schema.opcoes.chave, CHAVE_MOTIVOS_MEDIDA)).limit(1);
      if (ex) await db.update(schema.opcoes).set({ valores: limpos, updatedAt: new Date() }).where(eq(schema.opcoes.chave, CHAVE_MOTIVOS_MEDIDA));
      else await db.insert(schema.opcoes).values({ chave: CHAVE_MOTIVOS_MEDIDA, valores: limpos });
    }
    revalidatePath('/medidas');
    revalidatePath('/medidas/solicitar');
    revalidatePath('/medidas/motivos');
    return { ok: true };
  } catch (e) {
    return { ok: false, erro: e instanceof Error ? e.message : 'erro ao salvar' };
  }
}
