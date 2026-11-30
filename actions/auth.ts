'use server';

import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { and, eq, sql } from 'drizzle-orm';
import { db, schema } from '@/db/client';
import { verifyPassword } from '@/lib/auth/password';
import { createSession, destroySession } from '@/lib/auth/session';
import { contarTentativas, registrarTentativa } from '@/lib/auth/rate-limit';
import { loginSchema } from '@/lib/validators';
import { destinoSeguro } from '@/lib/auth/destino';

export type LoginState = { erro?: string } | undefined;

const MAX_FALHAS_POR_USUARIO = 5; // por usuário/código e por endereço, a cada 15 min
const MAX_FALHAS_POR_IP = 30; // soma de falhas de um mesmo endereço, a cada 15 min

// Hash argon2id fixo (de senha aleatória descartada) usado para rodar UM verify
// em tempo ~constante quando o usuário/código não existe — assim a latência não
// revela se um código é válido. Não corresponde a nenhuma senha real.
const DUMMY_HASH =
  '$argon2id$v=19$m=65536,t=3,p=1$bJ5Znh+3ky5ydUTDH4e8IQ$vbEP6XD9+pucFaqqEG459kKqor6ocxrRpyyn+dbOnkU';

/** Acha o admin pelo usuário; aceita maiúscula/minúscula diferente se só houver um cadastro assim. */
async function buscarAdmin(id: string) {
  const [exato] = await db.select().from(schema.admins).where(eq(schema.admins.usuario, id)).limit(1);
  if (exato) return exato;
  const alt = await db.select().from(schema.admins).where(sql`lower(${schema.admins.usuario}) = ${id.toLowerCase()}`).limit(2);
  return alt.length === 1 ? alt[0] : undefined;
}

/** Acha o usuário de acesso (regional, nacional ou gestor) pelo usuário, ignorando maiúsculas quando não há ambiguidade. */
async function buscarUsuarioAcesso(id: string) {
  const t = schema.usuariosAcesso;
  const [exato] = await db.select().from(t).where(and(eq(t.usuario, id), eq(t.ativo, true))).limit(1);
  if (exato) return exato;
  const alt = await db.select().from(t).where(and(sql`lower(${t.usuario}) = ${id.toLowerCase()}`, eq(t.ativo, true))).limit(2);
  return alt.length === 1 ? alt[0] : undefined;
}

async function buscarFilial(codigo: string) {
  const [f] = await db.select().from(schema.filiais).where(and(eq(schema.filiais.codigo, codigo), eq(schema.filiais.ativa, true))).limit(1);
  return f;
}

/**
 * Login automático: um campo só ("usuário ou código da filial"). O sistema descobre sozinho se é
 * administrador, usuário de acesso (regional, nacional ou gestor) ou filial, e confere a senha no cadastro certo.
 * Os campos antigos (`usuario` e `filial`) continuam aceitos.
 */
export async function loginAction(_prev: LoginState, formData: FormData): Promise<LoginState> {
  const parsed = loginSchema.safeParse({
    usuario: formData.get('usuario')?.toString(),
    filial: formData.get('filial')?.toString(),
    senha: formData.get('senha')?.toString(),
  });
  if (!parsed.success) return { erro: 'Dados inválidos' };

  const h = await headers();
  const ip = h.get('x-forwarded-for')?.split(',')[0]?.trim() ?? 'unknown';

  const { senha } = parsed.data;
  const ident = (parsed.data.usuario || parsed.data.filial || '').trim();
  if (!ident) return { erro: 'Informe o usuário ou o código da filial' };

  // Proteção contra tentativa de adivinhar senha: só as tentativas que FALHAM contam, por usuário e por endereço.
  // (Antes cada login contava, e num CD, onde todos saem pelo mesmo endereço, o 6º a entrar era bloqueado.)
  const chaveIp = `login:ip:${ip}`;
  const chaveUsuario = `login:u:${ip}:${ident.toLowerCase().slice(0, 80)}`;
  const [falhasIp, falhasUsuario] = await Promise.all([contarTentativas(chaveIp), contarTentativas(chaveUsuario)]);
  if (falhasIp >= MAX_FALHAS_POR_IP || falhasUsuario >= MAX_FALHAS_POR_USUARIO) {
    return { erro: 'Muitas tentativas. Tente novamente em alguns minutos.' };
  }
  const lembrar = formData.get('lembrar') === 'on' || formData.get('lembrar') === 'true';
  // Link direto (ex.: /uniformes/solicitar): depois de entrar, volta para onde a pessoa queria ir.
  const destino = destinoSeguro(formData.get('next')?.toString());
  const userAgent = h.get('user-agent') ?? null;

  const [adm, ua, filial] = await Promise.all([buscarAdmin(ident), buscarUsuarioAcesso(ident), buscarFilial(ident)]);

  // Normalmente só um cadastro combina com o que foi digitado; se mais de um combinar, vale o da senha certa.
  if (adm && (await verifyPassword(adm.senhaHash, senha))) {
    await createSession({ perfil: 'admin', adminId: adm.id, lembrar });
    await db.insert(schema.logAcessos).values({ usuario: `admin:${adm.usuario}`, acao: 'login', ip, userAgent });
    redirect(destino);
  }
  if (ua && (await verifyPassword(ua.senhaHash, senha))) {
    await createSession({ perfil: 'visualizador', usuarioAcessoId: ua.id, lembrar });
    await db.insert(schema.logAcessos).values({ usuario: `visualizador:${ua.usuario}`, acao: 'login', ip, userAgent });
    redirect(destino);
  }
  if (filial && (await verifyPassword(filial.senhaHash, senha))) {
    await createSession({ perfil: 'filial', filialId: filial.id, lembrar });
    await db.insert(schema.logAcessos).values({ usuario: `filial:${filial.codigo}`, acao: 'login', ip, userAgent });
    redirect(destino);
  }

  // Nada encontrado: roda 1 verify "dummy" para manter o tempo ~constante e não revelar o que existe.
  if (!adm && !ua && !filial) await verifyPassword(DUMMY_HASH, senha);
  await Promise.all([registrarTentativa(chaveIp), registrarTentativa(chaveUsuario)]);
  return { erro: 'Usuário, filial ou senha inválidos' };
}

export async function logoutAction() {
  await destroySession();
  redirect('/login');
}
