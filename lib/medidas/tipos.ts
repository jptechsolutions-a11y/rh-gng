/** Regras e tipos do módulo Solicitação de Medidas (advertência e suspensão). */

export const TIPOS_MEDIDA = [
  { valor: 'advertencia', rotulo: 'Advertência', descricao: 'Registro formal por escrito' },
  { valor: 'suspensao', rotulo: 'Suspensão', descricao: 'Afastamento sem remuneração por alguns dias' },
] as const;
export type TipoMedida = (typeof TIPOS_MEDIDA)[number]['valor'];

export const rotuloTipo = (t: string): string => TIPOS_MEDIDA.find((x) => x.valor === t)?.rotulo ?? t;

/** Suspensão: de 1 a 30 dias (a CLT limita a 30 dias consecutivos). */
export const DIAS_SUSPENSAO_MIN = 1;
export const DIAS_SUSPENSAO_MAX = 30;

/** Motivos oferecidos por padrão; o admin pode editar a lista. */
export const MOTIVOS_PADRAO = [
  'Faltas injustificadas',
  'Atrasos reiterados',
  'Descumprimento de normas de segurança / não uso de EPI',
  'Desobediência a ordem do gestor',
  'Comportamento inadequado ou desrespeito',
  'Abandono do posto de trabalho',
  'Uso indevido de celular ou equipamentos',
  'Erro operacional reincidente',
  'Desacato às regras da empresa',
] as const;

/** Valor do seletor para o motivo escrito à mão. */
export const MOTIVO_OUTRO = 'Outro';

export type StatusMedida = 'solicitado' | 'aprovado' | 'aplicado' | 'recusado';

export const STATUS_MEDIDA: { valor: StatusMedida; rotulo: string }[] = [
  { valor: 'solicitado', rotulo: 'Solicitada' },
  { valor: 'aprovado', rotulo: 'Aprovada' },
  { valor: 'aplicado', rotulo: 'Aplicada' },
  { valor: 'recusado', rotulo: 'Recusada' },
];

export const rotuloStatusMedida = (s: string): string => STATUS_MEDIDA.find((x) => x.valor === s)?.rotulo ?? s;

export const COR_STATUS_MEDIDA: Record<StatusMedida, string> = {
  solicitado: 'bg-amber-50 text-amber-800 ring-amber-200',
  aprovado: 'bg-sky-50 text-sky-800 ring-sky-200',
  aplicado: 'bg-emerald-50 text-emerald-800 ring-emerald-200',
  recusado: 'bg-rose-50 text-rose-800 ring-rose-200',
};

export interface SolicitacaoMedida {
  id: string;
  criadoEm: string;
  solicitanteNome: string;
  solicitanteUsuario: string;
  filial: string;
  chapa: string;
  colaboradorNome: string;
  funcao: string | null;
  secao: string | null;
  tipo: TipoMedida;
  diasSuspensao: number | null;
  motivo: string;
  descricao: string;
  dataOcorrencia: string; // yyyy-mm-dd
  status: StatusMedida;
  motivoRecusa: string | null;
  decididoPor: string | null;
  decididoEm: string | null;
  dataAplicacao: string | null; // yyyy-mm-dd
  aplicadoPor: string | null;
  /** Observações de quem deu o retorno: orientações para aplicar a medida. */
  orientacoes: string | null;
  orientacoesPor: string | null;
  orientacoesEm: string | null;
  /** Documentos anexados (advertência/suspensão) para abrir e imprimir. */
  anexos: AnexoMedida[];
}

export interface AnexoMedida {
  id: string;
  nome: string;
  mime: string;
  tamanho: number;
  enviadoPor: string;
  criadoEm: string;
}

/** Anexos aceitos no retorno da medida. O limite fica abaixo dos 4,5 MB que a hospedagem aceita por envio. */
export const ANEXO_MIMES = ['application/pdf', 'image/jpeg', 'image/png'] as const;
export const ANEXO_MAX_BYTES = 4 * 1024 * 1024;
export const ANEXOS_MAX_POR_MEDIDA = 5;
export const ORIENTACOES_MAX = 2000;

export const tamanhoLegivel = (b: number): string =>
  b >= 1024 * 1024 ? `${(b / 1024 / 1024).toFixed(1).replace('.', ',')} MB` : `${Math.max(1, Math.round(b / 1024))} KB`;

/** Texto curto da medida: "Advertência" ou "Suspensão de 3 dias". */
export const resumoMedida = (m: Pick<SolicitacaoMedida, 'tipo' | 'diasSuspensao'>): string =>
  m.tipo === 'suspensao' ? `Suspensão de ${m.diasSuspensao ?? '?'} ${m.diasSuspensao === 1 ? 'dia' : 'dias'}` : 'Advertência';

/** Medidas que contam no histórico do colaborador: as que ainda valem (não foram recusadas). */
export const contaNoHistorico = (m: Pick<SolicitacaoMedida, 'status'>): boolean => m.status !== 'recusado';

export interface ColaboradorMedida {
  chapa: string;
  nome: string;
  funcao: string;
  secao: string | null;
  filialCodigo: string;
  filialNome: string;
}
