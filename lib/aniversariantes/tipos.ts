/** Mural de aniversariantes: tipos e regras puras (sem acesso ao banco). */

export interface Aniversariante {
  chapa: string;
  nome: string;
  funcao: string;
  secao: string | null;
  filial: string; // código da filial
  filialNome: string;
  dia: number;
  mes: number;
}

export const MESES = [
  'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
  'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro',
] as const;

export const nomeDoMes = (m: number): string => MESES[m - 1] ?? '';

/** Mês pedido na tela (1 a 12); qualquer coisa fora disso cai no mês atual. */
export function mesValido(v: string | number | undefined | null, atual: number): number {
  const n = Number(v);
  return Number.isInteger(n) && n >= 1 && n <= 12 ? n : atual;
}

/** Situações que não entram no mural (saindo da empresa, afastamentos sensíveis). */
export const SITUACOES_FORA_DO_MURAL = ['Aviso Prévio', 'Prisão / Cárcere', 'Apos. por Incapacidade Permanente'] as const;

/** Dia e mês de hoje no horário de Brasília. */
export function hojeBrasil(agora: Date = new Date()): { dia: number; mes: number } {
  const [, mes, dia] = agora.toLocaleDateString('en-CA', { timeZone: 'America/Sao_Paulo' }).split('-').map(Number);
  return { dia: dia!, mes: mes! };
}

/** Primeiro e último nome, para o cartão não ficar enorme ("MARIA APARECIDA DE SOUZA" → "Maria Souza"). */
export function nomeCurto(nome: string): string {
  const p = nome.trim().split(/\s+/).filter(Boolean);
  const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1).toLowerCase();
  if (p.length <= 1) return cap(p[0] ?? '');
  const part = new Set(['de', 'da', 'do', 'das', 'dos', 'e']);
  const ultimo = [...p.slice(1)].reverse().find((x) => !part.has(x.toLowerCase())) ?? p[p.length - 1]!;
  return `${cap(p[0]!)} ${cap(ultimo)}`;
}

/** Iniciais para o avatar ("Maria Souza" → "MS"). */
export function iniciais(nome: string): string {
  const p = nomeCurto(nome).split(' ');
  return ((p[0]?.[0] ?? '') + (p.length > 1 ? p[p.length - 1]![0] ?? '' : '')).toUpperCase();
}

/** Ordena por dia e depois por nome. */
export const porDiaENome = (a: Aniversariante, b: Aniversariante): number =>
  a.dia - b.dia || a.nome.localeCompare(b.nome, 'pt-BR');
