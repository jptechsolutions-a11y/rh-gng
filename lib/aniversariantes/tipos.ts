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

// ---------------------------------------------------------------------------
// Período do mural: mês inteiro, hoje, esta semana ou próximos 7 dias
// ---------------------------------------------------------------------------

export type Periodo = 'mes' | 'hoje' | 'semana' | '7dias';

export const PERIODOS: { valor: Periodo; rotulo: string }[] = [
  { valor: 'mes', rotulo: 'Mês inteiro' },
  { valor: 'hoje', rotulo: 'Hoje' },
  { valor: 'semana', rotulo: 'Esta semana (seg a dom)' },
  { valor: '7dias', rotulo: 'Próximos 7 dias' },
];

export const periodoValido = (v: string | undefined | null): Periodo =>
  v === 'hoje' || v === 'semana' || v === '7dias' ? v : 'mes';

export interface DiaDoPeriodo {
  mes: number;
  dia: number;
  /** yyyy-mm-dd (ano de hoje) — só para mostrar o dia da semana */
  data: string;
}

export const DIAS_SEMANA = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'] as const;
export const DIAS_SEMANA_CURTO = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'] as const;

/** Hoje (ano, mês e dia) no horário de Brasília. */
export function hojeBrasilCompleto(agora: Date = new Date()): { ano: number; mes: number; dia: number } {
  const [ano, mes, dia] = agora.toLocaleDateString('en-CA', { timeZone: 'America/Sao_Paulo' }).split('-').map(Number);
  return { ano: ano!, mes: mes!, dia: dia! };
}

const iso = (d: Date) => d.toISOString().slice(0, 10);

/**
 * Dias que o período cobre, em ordem. "Esta semana" vai de segunda a domingo (e pode virar o mês);
 * "próximos 7 dias" começa hoje. "mes" não tem lista de dias (usa o mês escolhido).
 */
export function diasDoPeriodo(periodo: Periodo, hoje: { ano: number; mes: number; dia: number }): DiaDoPeriodo[] {
  if (periodo === 'mes') return [];
  const base = Date.UTC(hoje.ano, hoje.mes - 1, hoje.dia);
  const dow = new Date(base).getUTCDay(); // 0 = domingo
  const inicio = periodo === 'semana' ? base - ((dow + 6) % 7) * 86400000 : base; // segunda-feira
  const qtd = periodo === 'hoje' ? 1 : 7;
  return Array.from({ length: qtd }, (_, i) => {
    const d = new Date(inicio + i * 86400000);
    return { mes: d.getUTCMonth() + 1, dia: d.getUTCDate(), data: iso(d) };
  });
}

/** Dia da semana de uma data yyyy-mm-dd ("terça"). */
export const diaDaSemana = (data: string): string => DIAS_SEMANA[new Date(`${data}T00:00:00Z`).getUTCDay()]!;

const dm = (d: DiaDoPeriodo) => `${String(d.dia).padStart(2, '0')}/${String(d.mes).padStart(2, '0')}`;

/** Título e subtítulo do banner conforme o período. */
export function rotuloDoPeriodo(periodo: Periodo, dias: DiaDoPeriodo[], mes: number): { titulo: string; subtitulo: string } {
  if (periodo === 'mes') return { titulo: nomeDoMes(mes), subtitulo: 'Mural de aniversariantes' };
  const a = dias[0]!;
  const z = dias[dias.length - 1]!;
  if (periodo === 'hoje') return { titulo: 'Hoje', subtitulo: `${diaDaSemana(a.data)}, ${a.dia} de ${nomeDoMes(a.mes).toLowerCase()}` };
  return {
    titulo: periodo === 'semana' ? 'Esta semana' : 'Próximos 7 dias',
    subtitulo: `${diaDaSemana(a.data)} ${dm(a)} a ${diaDaSemana(z.data)} ${dm(z)}`,
  };
}

// ---------------------------------------------------------------------------
// Cartaz para imprimir
// ---------------------------------------------------------------------------

/** Quantas colunas o cartaz usa conforme o número de aniversariantes (para caber numa folha A4). */
export function colunasDoCartaz(qtd: number): 2 | 3 | 4 {
  return qtd <= 12 ? 2 : qtd <= 36 ? 3 : 4;
}

/** Agrupa por filial (ordem numérica), mantendo a ordem de cada lista. */
export function agruparPorFilial(itens: Aniversariante[]): { filial: string; filialNome: string; lista: Aniversariante[] }[] {
  const m = new Map<string, { filial: string; filialNome: string; lista: Aniversariante[] }>();
  for (const i of itens) {
    const g = m.get(i.filial) ?? { filial: i.filial, filialNome: i.filialNome, lista: [] };
    g.lista.push(i);
    m.set(i.filial, g);
  }
  return Array.from(m.values()).sort((a, b) => Number(a.filial) - Number(b.filial));
}
