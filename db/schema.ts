import { sql } from 'drizzle-orm';
import {
  customType, pgTable, uuid, text, boolean, timestamp, integer, numeric, jsonb, date,
  bigserial, primaryKey, index, uniqueIndex, unique, check, smallint,
} from 'drizzle-orm/pg-core';

/** Conteúdo binário (arquivos anexados). */
const bytea = customType<{ data: Buffer; default: false }>({
  dataType() { return 'bytea'; },
});

export const filiais = pgTable('filiais', {
  id: uuid('id').primaryKey().default(sql`gen_random_uuid()`),
  codigo: text('codigo').notNull().unique(),
  nome: text('nome').notNull(),
  senhaHash: text('senha_hash').notNull(),
  ativa: boolean('ativa').notNull().default(true),
  regional: text('regional'),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
});

export const admins = pgTable('admins', {
  id: uuid('id').primaryKey().default(sql`gen_random_uuid()`),
  usuario: text('usuario').notNull().unique(),
  senhaHash: text('senha_hash').notNull(),
  nome: text('nome'),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
});

export const usuariosAcesso = pgTable('usuarios_acesso', {
  id: uuid('id').primaryKey().default(sql`gen_random_uuid()`),
  usuario: text('usuario').notNull().unique(),
  nome: text('nome').notNull(),
  senhaHash: text('senha_hash').notNull(),
  escopo: text('escopo').notNull(), // 'lista' | 'nacional'
  ativo: boolean('ativo').notNull().default(true),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  createdBy: uuid('created_by').references(() => admins.id, { onDelete: 'set null' }),
});

export const usuariosAcessoFiliais = pgTable('usuarios_acesso_filiais', {
  usuarioAcessoId: uuid('usuario_acesso_id').notNull().references(() => usuariosAcesso.id, { onDelete: 'cascade' }),
  filialId: uuid('filial_id').notNull().references(() => filiais.id, { onDelete: 'cascade' }),
}, (t) => ({
  pk: primaryKey({ columns: [t.usuarioAcessoId, t.filialId] }),
}));

export const sessoes = pgTable('sessoes', {
  token: text('token').primaryKey(),
  perfil: text('perfil').notNull(),
  filialId: uuid('filial_id').references(() => filiais.id, { onDelete: 'cascade' }),
  adminId: uuid('admin_id').references(() => admins.id, { onDelete: 'cascade' }),
  usuarioAcessoId: uuid('usuario_acesso_id').references(() => usuariosAcesso.id, { onDelete: 'cascade' }),
  ip: text('ip'),
  userAgent: text('user_agent'),
  expiraEm: timestamp('expira_em', { withTimezone: true }).notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
}, (t) => ({ expIdx: index('sessoes_expira_idx').on(t.expiraEm) }));

export const cargos = pgTable('cargos', {
  id: uuid('id').primaryKey().default(sql`gen_random_uuid()`),
  nome: text('nome').notNull().unique(),
  ativo: boolean('ativo').notNull().default(true),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
});

export const roteiro = pgTable('roteiro', {
  id: uuid('id').primaryKey().default(sql`gen_random_uuid()`),
  cargo: text('cargo').notNull().default('TODOS'),
  ordem: integer('ordem').notNull(),
  pergunta: text('pergunta').notNull(),
  tipo: text('tipo').notNull(),
  opcoes: text('opcoes').array(),
  ativo: boolean('ativo').notNull().default(true),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
});

export const opcoes = pgTable('opcoes', {
  chave: text('chave').primaryKey(),
  valores: text('valores').array().notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
});

export const entrevistas = pgTable('entrevistas', {
  id: uuid('id').primaryKey().default(sql`gen_random_uuid()`),
  filialId: uuid('filial_id').notNull().references(() => filiais.id, { onDelete: 'restrict' }),
  dataHora: timestamp('data_hora', { withTimezone: true }).notNull().defaultNow(),
  cpf: text('cpf').notNull(),
  nome: text('nome').notNull(),
  dataNasc: date('data_nasc'),
  rg: text('rg'),
  cargoPretendido: text('cargo_pretendido'),
  parecer: text('parecer'),
  experiencias: text('experiencias'),
  linkedin: text('linkedin'),
  estadoCivil: text('estado_civil'),
  temFilhos: boolean('tem_filhos'),
  veiculoProprio: boolean('veiculo_proprio'),
  disponibilidadeTurnos: text('disponibilidade_turnos').array(),
  disponibilidadeInicio: date('disponibilidade_inicio'),
  disponibilidadeViagem: boolean('disponibilidade_viagem'),
  pcd: boolean('pcd'),
  pcdTipo: text('pcd_tipo'),
  pcdLaudoUrl: text('pcd_laudo_url'),
  indicacao: boolean('indicacao'),
  indicadoPorNome: text('indicado_por_nome'),
  indicadoPorCargo: text('indicado_por_cargo'),
  fumante: boolean('fumante'),
  jaTrabalhouGrupo: boolean('ja_trabalhou_grupo'),
  jaTrabalhouQuando: text('ja_trabalhou_quando'),
  curriculoUrl: text('curriculo_url'),
  respostasRoteiro: jsonb('respostas_roteiro').notNull().default(sql`'{}'::jsonb`),
  // notasCriterios agora armazena { [comportamentoSlug]: 'sim'|'parcial'|'nao' } — 9 comportamentos fixos do modelo G&G.
  notasCriterios: jsonb('notas_criterios').notNull().default(sql`'{}'::jsonb`),
  observacoes: text('observacoes'),
  notaGeral: numeric('nota_geral', { precision: 3, scale: 2 }),
  status: text('status').notNull().default('Em análise'),
  motivoDecisao: text('motivo_decisao'),
  proximaEtapa: text('proxima_etapa'),
  dataRetorno: date('data_retorno'),
  recrutador: text('recrutador'),
  gestorAprovador: text('gestor_aprovador'),
  aprovadoPeloGg: boolean('aprovado_pelo_gg').default(false),
  decisaoEm: timestamp('decisao_em', { withTimezone: true }),
  decisaoPor: text('decisao_por'),
  consentimentoLgpdEm: timestamp('consentimento_lgpd_em', { withTimezone: true }),
  atualizadoEm: timestamp('atualizado_em', { withTimezone: true }).notNull().defaultNow(),
  atualizadoPor: text('atualizado_por'),
}, (t) => ({
  filialStatusIdx: index('entrevistas_filial_status_idx').on(t.filialId, t.status),
  cpfIdx: index('entrevistas_cpf_idx').on(t.cpf),
  dataIdx: index('entrevistas_data_idx').on(t.dataHora),
  // Suporta a query do painel: filial fixa, ordenação por data desc.
  filialDataIdx: index('entrevistas_filial_data_idx').on(t.filialId, t.dataHora.desc()),
}));

export const logHistorico = pgTable('log_historico', {
  id: bigserial('id', { mode: 'number' }).primaryKey(),
  entrevistaId: uuid('entrevista_id').notNull().references(() => entrevistas.id, { onDelete: 'cascade' }),
  dataHora: timestamp('data_hora', { withTimezone: true }).notNull().defaultNow(),
  deStatus: text('de_status'),
  paraStatus: text('para_status').notNull(),
  usuario: text('usuario').notNull(),
  motivo: text('motivo'),
});

export const logAcessos = pgTable('log_acessos', {
  id: bigserial('id', { mode: 'number' }).primaryKey(),
  dataHora: timestamp('data_hora', { withTimezone: true }).notNull().defaultNow(),
  usuario: text('usuario').notNull(),
  acao: text('acao').notNull(),
  detalhe: text('detalhe'),
  ip: text('ip'),
  userAgent: text('user_agent'),
});

export const rateLimits = pgTable('rate_limits', {
  chave: text('chave').notNull(),
  janelaIni: timestamp('janela_ini', { withTimezone: true }).notNull(),
  contagem: integer('contagem').notNull().default(1),
}, (t) => ({ pk: primaryKey({ columns: [t.chave, t.janelaIni] }) }));

// ==================== AVALIAÇÃO DE DESEMPENHO ====================

export const pessoas = pgTable('pessoas', {
  id: uuid('id').primaryKey().default(sql`gen_random_uuid()`),
  matricula: text('matricula').notNull().unique(),
  nome: text('nome').notNull(),
  funcao: text('funcao'),
  filialId: uuid('filial_id').references(() => filiais.id, { onDelete: 'set null' }),
  regional: text('regional'),
  isColaborador: boolean('is_colaborador').notNull().default(true),
  isGestor: boolean('is_gestor').notNull().default(false),
  ativo: boolean('ativo').notNull().default(true),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
}, (t) => ({
  filialIdx: index('pessoas_filial_idx').on(t.filialId),
  matriculaIdx: index('pessoas_matricula_idx').on(t.matricula),
}));

export const competencias = pgTable('competencias', {
  id: uuid('id').primaryKey().default(sql`gen_random_uuid()`),
  nome: text('nome').notNull().unique(),
  descricao: text('descricao'),
  ordem: integer('ordem').notNull().default(0),
  peso: numeric('peso', { precision: 4, scale: 2 }).notNull().default('1'),
  ativo: boolean('ativo').notNull().default(true),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
});

export const fatoresAvaliacao = pgTable('fatores_avaliacao', {
  id: uuid('id').primaryKey().default(sql`gen_random_uuid()`),
  competenciaId: uuid('competencia_id').notNull().references(() => competencias.id, { onDelete: 'cascade' }),
  ordem: integer('ordem').notNull(),
  texto: text('texto').notNull(),
  escalaMax: integer('escala_max').notNull().default(5),
  ativo: boolean('ativo').notNull().default(true),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
}, (t) => ({
  competenciaOrdemIdx: index('fatores_competencia_ordem_idx').on(t.competenciaId, t.ordem),
}));

export const avaliacoesDesempenho = pgTable('avaliacoes_desempenho', {
  id: uuid('id').primaryKey().default(sql`gen_random_uuid()`),
  filialId: uuid('filial_id').notNull().references(() => filiais.id, { onDelete: 'restrict' }),
  avaliadoId: uuid('avaliado_id').notNull().references(() => pessoas.id, { onDelete: 'restrict' }),
  gestorId: uuid('gestor_id').notNull().references(() => pessoas.id, { onDelete: 'restrict' }),
  dataAvaliacao: date('data_avaliacao').notNull().default(sql`current_date`),
  pontuacaoFinal: numeric('pontuacao_final', { precision: 4, scale: 2 }),
  classificacao: text('classificacao'),
  pontosFortes: text('pontos_fortes'),
  oportunidades: text('oportunidades'),
  comentarios: text('comentarios'),
  planoDesenvolvimento: text('plano_desenvolvimento'),
  criadaPor: text('criada_por'),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
}, (t) => ({
  filialDataIdx: index('avaliacoes_desempenho_filial_data_idx').on(t.filialId, t.dataAvaliacao),
  avaliadoDataIdx: index('avaliacoes_desempenho_avaliado_data_idx').on(t.avaliadoId, t.dataAvaliacao),
  uniqDia: index('avaliacoes_desempenho_uniq_dia').on(t.avaliadoId, t.gestorId, t.dataAvaliacao),
}));

export const avaliacoesDetalhes = pgTable('avaliacoes_detalhes', {
  id: uuid('id').primaryKey().default(sql`gen_random_uuid()`),
  avaliacaoId: uuid('avaliacao_id').notNull().references(() => avaliacoesDesempenho.id, { onDelete: 'cascade' }),
  fatorId: uuid('fator_id').notNull().references(() => fatoresAvaliacao.id, { onDelete: 'restrict' }),
  competenciaId: uuid('competencia_id').notNull().references(() => competencias.id, { onDelete: 'restrict' }),
  nota: integer('nota').notNull(),
}, (t) => ({
  avaliacaoIdx: index('avaliacoes_detalhes_avaliacao_idx').on(t.avaliacaoId),
  uniqFator: index('avaliacoes_detalhes_uniq_fator').on(t.avaliacaoId, t.fatorId),
  notaCheck: check('avaliacoes_detalhes_nota_check', sql`nota BETWEEN 1 AND 5`),
}));

// ============================================================
// Escuta G&G
// ============================================================

export type EscutaEtapa = { ordem: number; titulo: string; descricao: string };
export type EscutaPergunta = string;
export type EscutaFoto = { path: string; size: number };
export type EscutaPresencaItem = { nome: string; funcao: string; presente: boolean };
export type EscutaPercepcoes = Record<string, string>;

export const escutaRoteiro = pgTable('escuta_roteiro', {
  id:            smallint('id').primaryKey().default(1),
  heroTitulo:    text('hero_titulo').notNull().default('Gente e Gestão'),
  heroSubtitulo: text('hero_subtitulo').notNull().default('SUA ORGANIZAÇÃO FAZ TODA A DIFERENÇA'),
  heroFrase:     text('hero_frase').notNull(),
  bannerTexto:   text('banner_texto').notNull(),
  etapas:        jsonb('etapas').$type<EscutaEtapa[]>().notNull().default([]),
  diasSugeridos: jsonb('dias_sugeridos').$type<string[]>().notNull().default(['Quinta','Sexta']),
  atualizadoEm:  timestamp('atualizado_em', { withTimezone: true }).notNull().defaultNow(),
  atualizadoPor: text('atualizado_por'),
});

export const escutaPilares = pgTable('escuta_pilares', {
  id:        smallint('id').primaryKey(),
  ordem:     smallint('ordem').notNull(),
  nome:      text('nome').notNull(),
  icone:     text('icone').notNull(),
  perguntas: jsonb('perguntas').$type<EscutaPergunta[]>().notNull().default([]),
});

export const escutaReunioes = pgTable('escuta_reunioes', {
  id:              uuid('id').primaryKey().default(sql`gen_random_uuid()`),
  filialCodigo:    text('filial_codigo').notNull(),
  filialNome:      text('filial_nome'),
  turma:           text('turma').notNull(),
  dataReuniao:     date('data_reuniao').notNull(),
  responsavel:     text('responsavel').notNull(),
  percepcoes:      jsonb('percepcoes').$type<EscutaPercepcoes>().notNull().default({}),
  percepcaoFinal:  text('percepcao_final').notNull(),
  fotos:           jsonb('fotos').$type<EscutaFoto[]>().notNull().default([]),
  presenca:        jsonb('presenca').$type<EscutaPresencaItem[]>().notNull().default([]),
  criadoEm:        timestamp('criado_em', { withTimezone: true }).notNull().defaultNow(),
  criadoPor:       text('criado_por'),
}, (t) => ({
  filialDataIdx: index('escuta_reunioes_filial_data_idx').on(t.filialCodigo, t.dataReuniao),
}));

// =====================================================
// Indicadores — Banco de Horas
// =====================================================

const bhSnapshotColumns = {
  id: uuid('id').primaryKey().default(sql`gen_random_uuid()`),
  filialId: uuid('filial_id').references(() => filiais.id, { onDelete: 'restrict' }),
  codfilialOrigem: text('codfilial_origem').notNull(),
  chapa: text('chapa').notNull(),
  nome: text('nome').notNull(),
  funcao: text('funcao'),
  secao: text('secao'),
  regional: text('regional'),
  bandeira: text('bandeira'),
  horasDecimal: numeric('horas_decimal', { precision: 10, scale: 2 }).notNull(),
  // Saldo negativo (TOTAL_NEGATIVO da planilha), guardado como valor <= 0.
  horasNegativo: numeric('horas_negativo', { precision: 10, scale: 2 }).notNull().default('0'),
  valorPgto: numeric('valor_pgto', { precision: 12, scale: 2 }).notNull().default('0'),
  situacao: text('situacao'),
} as const;

export const bhSnapshotAtual = pgTable('bh_snapshot_atual', bhSnapshotColumns, (t) => ({
  filialIdx: index('bh_atual_filial_idx').on(t.filialId),
  chapaIdx:  index('bh_atual_chapa_idx').on(t.chapa),
  secaoIdx:  index('bh_atual_secao_idx').on(t.secao),
  funcaoIdx: index('bh_atual_funcao_idx').on(t.funcao),
}));

export const bhSnapshotAnterior = pgTable('bh_snapshot_anterior', bhSnapshotColumns, (t) => ({
  chapaIdx: index('bh_anterior_chapa_idx').on(t.chapa),
}));

export const bhMeta = pgTable('bh_meta', {
  id: text('id').primaryKey(),
  ultimaAtualizacao: timestamp('ultima_atualizacao', { withTimezone: true }).notNull().defaultNow(),
  atualizadoPor: uuid('atualizado_por').references(() => admins.id, { onDelete: 'set null' }),
  totalLinhas: integer('total_linhas').notNull().default(0),
  totalFiliais: integer('total_filiais').notNull().default(0),
}, (t) => ({
  singleton: check('bh_meta_singleton', sql`${t.id} = 'singleton'`),
}));

// =====================================================
// Indicadores — Inconsistências (substitui a cada import; sem anterior)
// =====================================================

export const inconsistSnapshot = pgTable('inconsist_snapshot', {
  id: uuid('id').primaryKey().default(sql`gen_random_uuid()`),
  filialId: uuid('filial_id').references(() => filiais.id, { onDelete: 'restrict' }),
  codfilialOrigem: text('codfilial_origem').notNull(),
  chapa: text('chapa').notNull(),
  nome: text('nome').notNull(),
  funcao: text('funcao'),
  secao: text('secao'),
  regional: text('regional'),
  bandeira: text('bandeira'),
  tipo: text('tipo').notNull(),
  dataOcorrencia: date('data_ocorrencia'),
  codsituacao: text('codsituacao'),
}, (t) => ({
  filialIdx: index('inconsist_filial_idx').on(t.filialId),
  chapaIdx:  index('inconsist_chapa_idx').on(t.chapa),
  secaoIdx:  index('inconsist_secao_idx').on(t.secao),
  funcaoIdx: index('inconsist_funcao_idx').on(t.funcao),
}));

export const inconsistMeta = pgTable('inconsist_meta', {
  id: text('id').primaryKey(),
  ultimaAtualizacao: timestamp('ultima_atualizacao', { withTimezone: true }).notNull().defaultNow(),
  atualizadoPor: uuid('atualizado_por').references(() => admins.id, { onDelete: 'set null' }),
  totalLinhas: integer('total_linhas').notNull().default(0),
  totalFiliais: integer('total_filiais').notNull().default(0),
}, (t) => ({
  singleton: check('inconsist_meta_singleton', sql`${t.id} = 'singleton'`),
}));

// =====================================================
// Indicadores — Cursos Obrigatórios (atual + anterior + meta)
// =====================================================

const cursosSnapshotColumns = {
  id: uuid('id').primaryKey().default(sql`gen_random_uuid()`),
  filialId: uuid('filial_id').references(() => filiais.id, { onDelete: 'restrict' }),
  codfilialOrigem: text('codfilial_origem').notNull(),
  chapa: text('chapa').notNull(),
  nome: text('nome').notNull(),
  funcao: text('funcao'),
  secao: text('secao'),
  regional: text('regional'),
  bandeira: text('bandeira'),
  codsituacao: text('codsituacao'),
  tipo: text('tipo'),
  dataTreinamento: date('data_treinamento'),
  contagem: integer('contagem').notNull().default(0),
  pendencia: text('pendencia'),
  bpNacional: text('bp_nacional'),
  bpRegional: text('bp_regional'),
} as const;

export const cursosSnapshotAtual = pgTable('cursos_snapshot_atual', cursosSnapshotColumns, (t) => ({
  filialIdx: index('cursos_atual_filial_idx').on(t.filialId),
  chapaIdx:  index('cursos_atual_chapa_idx').on(t.chapa),
  funcaoIdx: index('cursos_atual_funcao_idx').on(t.funcao),
  secaoIdx:  index('cursos_atual_secao_idx').on(t.secao),
}));

export const cursosSnapshotAnterior = pgTable('cursos_snapshot_anterior', cursosSnapshotColumns, (t) => ({
  chapaIdx: index('cursos_anterior_chapa_idx').on(t.chapa),
}));

export const cursosMeta = pgTable('cursos_meta', {
  id: text('id').primaryKey(),
  ultimaAtualizacao: timestamp('ultima_atualizacao', { withTimezone: true }).notNull().defaultNow(),
  atualizadoPor: uuid('atualizado_por').references(() => admins.id, { onDelete: 'set null' }),
  totalLinhas: integer('total_linhas').notNull().default(0),
  totalFiliais: integer('total_filiais').notNull().default(0),
}, (t) => ({
  singleton: check('cursos_meta_singleton', sql`${t.id} = 'singleton'`),
}));

// =====================================================
// Indicadores — Feriados Pendentes (substitui a cada import; sem anterior)
// =====================================================

export const feriadosSnapshot = pgTable('feriados_snapshot', {
  id: uuid('id').primaryKey().default(sql`gen_random_uuid()`),
  filialId: uuid('filial_id').references(() => filiais.id, { onDelete: 'restrict' }),
  codfilialOrigem: text('codfilial_origem').notNull(),
  chapa: text('chapa').notNull(),
  nome: text('nome').notNull(),
  funcao: text('funcao'),
  secao: text('secao'),
  codsecao: text('codsecao'),
  regional: text('regional'),
  bandeira: text('bandeira'),
  pendencia: text('pendencia'),
  dataFeriado: date('data_feriado'),
  valor: numeric('valor', { precision: 12, scale: 2 }).notNull().default('0'),
  dsr: numeric('dsr', { precision: 12, scale: 2 }).notNull().default('0'),
  encargos: numeric('encargos', { precision: 12, scale: 2 }).notNull().default('0'),
  total: numeric('total', { precision: 12, scale: 2 }).notNull().default('0'),
  abaOrigem: text('aba_origem'),
}, (t) => ({
  filialIdx: index('feriados_filial_idx').on(t.filialId),
  chapaIdx:  index('feriados_chapa_idx').on(t.chapa),
  funcaoIdx: index('feriados_funcao_idx').on(t.funcao),
  secaoIdx:  index('feriados_secao_idx').on(t.secao),
}));

export const feriadosMeta = pgTable('feriados_meta', {
  id: text('id').primaryKey(),
  ultimaAtualizacao: timestamp('ultima_atualizacao', { withTimezone: true }).notNull().defaultNow(),
  atualizadoPor: uuid('atualizado_por').references(() => admins.id, { onDelete: 'set null' }),
  totalLinhas: integer('total_linhas').notNull().default(0),
  totalFiliais: integer('total_filiais').notNull().default(0),
}, (t) => ({
  singleton: check('feriados_meta_singleton', sql`${t.id} = 'singleton'`),
}));

// ============================================================
// QLP & Liderança
// ============================================================

// Escalas de trabalho (dias da semana) — catálogo gerenciado pelo admin.
// `dias`: lista de 0..6 (0 = domingo).
export const qlpEscalas = pgTable('qlp_escalas', {
  id: uuid('id').primaryKey().default(sql`gen_random_uuid()`),
  nome: text('nome').notNull(),
  dias: jsonb('dias').notNull().default(sql`'[]'::jsonb`),
  ativo: boolean('ativo').notNull().default(true),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
});

export const qlpColaboradores = pgTable('qlp_colaboradores', {
  id: uuid('id').primaryKey().default(sql`gen_random_uuid()`),
  chapa: text('chapa').notNull().unique(),
  nome: text('nome').notNull(),
  regional: text('regional'),
  bandeira: text('bandeira'),
  codfilial: integer('codfilial').notNull(),
  filialId: uuid('filial_id').references(() => filiais.id),
  funcao: text('funcao').notNull(),
  secao: text('secao'),
  horario: text('horario'),
  nacionalidade: text('nacionalidade'),
  dtAdmissao: date('dt_admissao'),
  mesNasc: smallint('mes_nasc'),
  // Data de nascimento completa (coluna DT_COMPL_NASC do Quadro 1.12). Usada no mural de aniversariantes.
  dtNascimento: date('dt_nascimento'),
  idade: smallint('idade'),
  situacao: text('situacao'),
  ativo: boolean('ativo').notNull().default(true),
  tierResolvido: text('tier_resolvido'),
  nivelResolvido: text('nivel_resolvido'),
  trilhaResolvida: text('trilha_resolvida'),
  // Definida à mão (não vem do XLS): o import nunca grava nem apaga esta coluna.
  escalaId: uuid('escala_id').references(() => qlpEscalas.id, { onDelete: 'set null' }),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
}, (t) => ({
  escalaIdx: index('qlp_colab_escala_idx').on(t.escalaId),
  filialIdx: index('qlp_colab_filial_idx').on(t.filialId),
  tierIdx: index('qlp_colab_tier_idx').on(t.tierResolvido),
  funcaoIdx: index('qlp_colab_funcao_idx').on(t.funcao),
}));

export const qlpFuncoesCargo = pgTable('qlp_funcoes_cargo', {
  funcao: text('funcao').primaryKey(),
  tier: text('tier').notNull(),
  nivel: text('nivel'),
  trilha: text('trilha'),
  classificadaEm: timestamp('classificada_em', { withTimezone: true }).notNull().defaultNow(),
  confirmadaPorAdmin: boolean('confirmada_por_admin').notNull().default(false),
});

export const qlpLideres = pgTable('qlp_lideres', {
  id: uuid('id').primaryKey().default(sql`gen_random_uuid()`),
  colaboradorId: uuid('colaborador_id').notNull().unique().references(() => qlpColaboradores.id, { onDelete: 'cascade' }),
  tier: text('tier').notNull(),
  nivel: text('nivel'),
  escopoNacional: boolean('escopo_nacional').notNull().default(false),
  filiaisEscopo: jsonb('filiais_escopo').notNull().default(sql`'[]'::jsonb`),
  ativo: boolean('ativo').notNull().default(true),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
});

export const qlpVinculos = pgTable('qlp_vinculos', {
  colaboradorId: uuid('colaborador_id').primaryKey().references(() => qlpColaboradores.id, { onDelete: 'cascade' }),
  liderId: uuid('lider_id').notNull().references(() => qlpLideres.id, { onDelete: 'cascade' }),
  origem: text('origem').notNull(),
  criadoPor: text('criado_por'),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
}, (t) => ({
  liderIdx: index('qlp_vinc_lider_idx').on(t.liderId),
}));

export const qlpImports = pgTable('qlp_imports', {
  id: uuid('id').primaryKey().default(sql`gen_random_uuid()`),
  arquivo: text('arquivo'),
  executadoPor: text('executado_por').notNull(),
  executadoEm: timestamp('executado_em', { withTimezone: true }).notNull().defaultNow(),
  totalLinhas: integer('total_linhas'),
  novos: integer('novos'),
  atualizados: integer('atualizados'),
  desligados: integer('desligados'),
  mudancaTier: jsonb('mudanca_tier'),
  pendencias: jsonb('pendencias'),
});

export const qlpPendencias = pgTable('qlp_pendencias', {
  id: uuid('id').primaryKey().default(sql`gen_random_uuid()`),
  tipo: text('tipo').notNull(),
  colaboradorId: uuid('colaborador_id').references(() => qlpColaboradores.id, { onDelete: 'cascade' }),
  descricao: text('descricao'),
  criadaEm: timestamp('criada_em', { withTimezone: true }).notNull().defaultNow(),
  resolvida: boolean('resolvida').notNull().default(false),
  resolvidaEm: timestamp('resolvida_em', { withTimezone: true }),
  resolvidaPor: text('resolvida_por'),
});

export const qlpHistorico = pgTable('qlp_historico', {
  id: uuid('id').primaryKey().default(sql`gen_random_uuid()`),
  evento: text('evento').notNull(),
  colaboradorId: uuid('colaborador_id'),
  liderIdAntigo: uuid('lider_id_antigo'),
  liderIdNovo: uuid('lider_id_novo'),
  detalhes: jsonb('detalhes'),
  atorTipo: text('ator_tipo').notNull(),
  atorId: uuid('ator_id'),
  atorNome: text('ator_nome'),
  filialContextoId: uuid('filial_contexto_id'),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
}, (t) => ({
  colabIdx: index('qlp_hist_colab_idx').on(t.colaboradorId, t.createdAt),
  dataIdx: index('qlp_hist_data_idx').on(t.createdAt),
  filialIdx: index('qlp_hist_filial_idx').on(t.filialContextoId),
}));

export type QlpEscala = typeof qlpEscalas.$inferSelect;
export type QlpColaborador = typeof qlpColaboradores.$inferSelect;
export type QlpLider = typeof qlpLideres.$inferSelect;
export type QlpVinculo = typeof qlpVinculos.$inferSelect;
export type QlpHistoricoRow = typeof qlpHistorico.$inferSelect;

// ============================================================
// Permissões de módulos por filial
// ============================================================

export const filiaisModulos = pgTable('filiais_modulos', {
  filialId: uuid('filial_id').notNull().references(() => filiais.id, { onDelete: 'cascade' }),
  moduloSlug: text('modulo_slug').notNull(),
  ativo: boolean('ativo').notNull().default(true),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
}, (t) => ({
  pk: primaryKey({ columns: [t.filialId, t.moduloSlug] }),
  slugIdx: index('filiais_modulos_slug_idx').on(t.moduloSlug),
}));

// ============================================================
// Transporte — Rotas de van, passageiros e chamada diária
// ============================================================

export const transporteRotas = pgTable('transporte_rotas', {
  id: uuid('id').primaryKey().default(sql`gen_random_uuid()`),
  filialId: uuid('filial_id').notNull().references(() => filiais.id, { onDelete: 'restrict' }),
  nome: text('nome').notNull(),
  turno: text('turno').notNull(),
  lugares: integer('lugares').notNull(),
  ordem: integer('ordem').notNull().default(0),
  ativo: boolean('ativo').notNull().default(true),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
}, (t) => ({
  filialIdx: index('transporte_rotas_filial_idx').on(t.filialId),
  filialOrdemIdx: index('transporte_rotas_filial_ordem_idx').on(t.filialId, t.ordem),
}));

export const transportePassageiros = pgTable('transporte_passageiros', {
  id: uuid('id').primaryKey().default(sql`gen_random_uuid()`),
  filialId: uuid('filial_id').notNull().references(() => filiais.id, { onDelete: 'cascade' }),
  rotaId: uuid('rota_id').references(() => transporteRotas.id, { onDelete: 'set null' }),
  nome: text('nome').notNull(),
  chapa: text('chapa'),
  cidade: text('cidade'),
  ativo: boolean('ativo').notNull().default(true),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
}, (t) => ({
  filialIdx: index('transporte_passageiros_filial_idx').on(t.filialId),
  rotaIdx: index('transporte_passageiros_rota_idx').on(t.rotaId),
  chapaIdx: index('transporte_passageiros_chapa_idx').on(t.chapa),
}));

export const transporteCadastro = pgTable('transporte_cadastro', {
  id: uuid('id').primaryKey().default(sql`gen_random_uuid()`),
  filialId: uuid('filial_id').notNull().references(() => filiais.id, { onDelete: 'cascade' }),
  chapa: text('chapa').notNull(),
  nome: text('nome').notNull(),
  cpf: text('cpf'),
  rua: text('rua'),
  bairro: text('bairro'),
  cidade: text('cidade'),
  telefone1: text('telefone1'),
  telefone2: text('telefone2'),
  situacao: text('situacao'),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
}, (t) => ({
  filialChapaUniq: uniqueIndex('transporte_cadastro_filial_chapa_uniq').on(t.filialId, t.chapa),
}));

export const transporteChamada = pgTable('transporte_chamada', {
  id: uuid('id').primaryKey().default(sql`gen_random_uuid()`),
  passageiroId: uuid('passageiro_id').notNull().references(() => transportePassageiros.id, { onDelete: 'cascade' }),
  rotaId: uuid('rota_id').notNull().references(() => transporteRotas.id, { onDelete: 'cascade' }),
  data: date('data').notNull(),
  presente: boolean('presente').notNull().default(true),
  observacao: text('observacao'),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
}, (t) => ({
  rotaDataIdx: index('transporte_chamada_rota_data_idx').on(t.rotaId, t.data),
  passageiroIdx: index('transporte_chamada_passageiro_idx').on(t.passageiroId),
  uniq: index('transporte_chamada_uniq').on(t.passageiroId, t.rotaId, t.data),
}));

// ============================================================
// Quadro de Vagas — import do quadro (limite/potencial/em aberto)
// e status individual por vaga em aberto
// ============================================================

export const vagasStatus = pgTable('vagas_status', {
  id: uuid('id').primaryKey().default(sql`gen_random_uuid()`),
  nome: text('nome').notNull().unique(),
  ordem: integer('ordem').notNull().default(0),
  sistema: boolean('sistema').notNull().default(false), // true só para "Em aberto" — protegido
  ativo: boolean('ativo').notNull().default(true),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
});

export const vagasQuadroImports = pgTable('vagas_quadro_imports', {
  id: uuid('id').primaryKey().default(sql`gen_random_uuid()`),
  arquivoNome: text('arquivo_nome').notNull(),
  importadoPorNome: text('importado_por_nome').notNull(),
  totalLinhas: integer('total_linhas').notNull(),
  vagasCriadas: integer('vagas_criadas').notNull().default(0),
  vagasFechadas: integer('vagas_fechadas').notNull().default(0),
  filiaisDesconhecidas: jsonb('filiais_desconhecidas').$type<string[]>().notNull().default([]),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
});

export const vagasQuadroLinhas = pgTable('vagas_quadro_linhas', {
  id: uuid('id').primaryKey().default(sql`gen_random_uuid()`),
  filialId: uuid('filial_id').notNull().references(() => filiais.id, { onDelete: 'restrict' }),
  regional: text('regional'),
  bandeira: text('bandeira'),
  funcao: text('funcao').notNull(),
  secao: text('secao'),
  limite: integer('limite').notNull().default(0),
  potencial: integer('potencial').notNull().default(0),
  alocados: integer('alocados').notNull().default(0),
  afastados: integer('afastados').notNull().default(0),
  emAbertoImportado: integer('em_aberto_importado').notNull().default(0),
  ultimaImportId: uuid('ultima_import_id').references(() => vagasQuadroImports.id),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
}, (t) => ({
  unq: uniqueIndex('vagas_quadro_linhas_unq').on(t.filialId, t.funcao, t.secao),
  filialIdx: index('vagas_quadro_linhas_filial_idx').on(t.filialId),
}));

export const vagas = pgTable('vagas', {
  id: uuid('id').primaryKey().default(sql`gen_random_uuid()`),
  linhaId: uuid('linha_id').notNull().references(() => vagasQuadroLinhas.id, { onDelete: 'cascade' }),
  filialId: uuid('filial_id').notNull().references(() => filiais.id, { onDelete: 'restrict' }),
  funcao: text('funcao').notNull(),
  secao: text('secao'),
  statusId: uuid('status_id').notNull().references(() => vagasStatus.id, { onDelete: 'restrict' }),
  statusAtualizadoEm: timestamp('status_atualizado_em', { withTimezone: true }).notNull().defaultNow(),
  statusAtualizadoPorNome: text('status_atualizado_por_nome'),
  ativa: boolean('ativa').notNull().default(true),
  motivoFechamento: text('motivo_fechamento'),
  origemImportId: uuid('origem_import_id').references(() => vagasQuadroImports.id),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
}, (t) => ({
  linhaIdx: index('vagas_linha_idx').on(t.linhaId),
  filialIdx: index('vagas_filial_idx').on(t.filialId),
  statusIdx: index('vagas_status_idx').on(t.statusId),
  ativaIdx: index('vagas_ativa_idx').on(t.ativa),
}));

// DE-PARA: seção (DESC_SECAO do quadro) → classificação, editável no admin.
export const vagasSecaoClassificacao = pgTable('vagas_secao_classificacao', {
  id: uuid('id').primaryKey().default(sql`gen_random_uuid()`),
  secao: text('secao').notNull().unique(),
  classificacao: text('classificacao').notNull(), // 'Área de Apoio' | 'Operação' | 'Transporte' | 'Expansão'
  atualizadoPorNome: text('atualizado_por_nome'),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
});

export type VagaStatus = typeof vagasStatus.$inferSelect;
export type VagaQuadroLinha = typeof vagasQuadroLinhas.$inferSelect;
export type Vaga = typeof vagas.$inferSelect;
export type VagaSecaoClassificacao = typeof vagasSecaoClassificacao.$inferSelect;

// =====================================================
// Pesquisas (admin cria; colaborador responde por link público /p/[slug])
// =====================================================

export const pesquisas = pgTable('pesquisas', {
  id: uuid('id').primaryKey().default(sql`gen_random_uuid()`),
  slug: text('slug').notNull().unique(),
  titulo: text('titulo').notNull(),
  descricao: text('descricao'),
  anonima: boolean('anonima').notNull().default(false),
  status: text('status').notNull().default('aberta'), // 'aberta' | 'encerrada'
  filiaisAlvo: jsonb('filiais_alvo').$type<string[] | null>(), // null = todas as filiais; senão, só estas (códigos normalizados)
  criadaPorNome: text('criada_por_nome').notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  encerradaEm: timestamp('encerrada_em', { withTimezone: true }),
});

export const pesquisaPerguntas = pgTable('pesquisa_perguntas', {
  id: uuid('id').primaryKey().default(sql`gen_random_uuid()`),
  pesquisaId: uuid('pesquisa_id').notNull().references(() => pesquisas.id, { onDelete: 'cascade' }),
  ordem: integer('ordem').notNull(),
  texto: text('texto').notNull(),
  tipo: text('tipo').notNull(), // 'unica' | 'multipla' | 'texto' | 'nota'
  obrigatoria: boolean('obrigatoria').notNull().default(true),
  opcoes: jsonb('opcoes').$type<string[]>().notNull().default([]),
}, (t) => ({
  pesquisaIdx: index('pesquisa_perguntas_pesquisa_idx').on(t.pesquisaId),
}));

export const pesquisaRespostas = pgTable('pesquisa_respostas', {
  id: uuid('id').primaryKey().default(sql`gen_random_uuid()`),
  pesquisaId: uuid('pesquisa_id').notNull().references(() => pesquisas.id, { onDelete: 'cascade' }),
  chapa: text('chapa'), // null em pesquisa anônima
  nome: text('nome'),
  funcao: text('funcao'),
  secao: text('secao'),
  filialId: uuid('filial_id').references(() => filiais.id, { onDelete: 'set null' }),
  filialCodigo: text('filial_codigo'),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
}, (t) => ({
  pesquisaIdx: index('pesquisa_respostas_pesquisa_idx').on(t.pesquisaId),
  // várias linhas com chapa NULL (anônimas) são permitidas; chapa repetida não.
  chapaUnq: uniqueIndex('pesquisa_respostas_chapa_unq').on(t.pesquisaId, t.chapa),
}));

export const pesquisaRespostaItens = pgTable('pesquisa_resposta_itens', {
  id: uuid('id').primaryKey().default(sql`gen_random_uuid()`),
  respostaId: uuid('resposta_id').notNull().references(() => pesquisaRespostas.id, { onDelete: 'cascade' }),
  perguntaId: uuid('pergunta_id').notNull().references(() => pesquisaPerguntas.id, { onDelete: 'cascade' }),
  valor: jsonb('valor').$type<string | string[] | number>().notNull(),
}, (t) => ({
  respostaIdx: index('pesquisa_itens_resposta_idx').on(t.respostaId),
  perguntaIdx: index('pesquisa_itens_pergunta_idx').on(t.perguntaId),
}));

export type Pesquisa = typeof pesquisas.$inferSelect;
export type PesquisaPergunta = typeof pesquisaPerguntas.$inferSelect;

// =====================================================
// EPI — empréstimo de EPI (bandeira PERLOG), vindo do painel do TOTVS
// Cada import grava um lote novo; só vale o último lote concluído (troca atômica).
// =====================================================

export const epiImports = pgTable('epi_imports', {
  id: uuid('id').primaryKey().default(sql`gen_random_uuid()`),
  arquivoNome: text('arquivo_nome').notNull(),
  importadoPorNome: text('importado_por_nome').notNull(),
  totalLinhas: integer('total_linhas').notNull().default(0),
  concluida: boolean('concluida').notNull().default(false),
  dataRef: date('data_ref'), // data do painel (vem do nome do arquivo) — base do comparativo entre atualizações
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
});

export const epiLinhas = pgTable('epi_linhas', {
  id: uuid('id').primaryKey().default(sql`gen_random_uuid()`),
  importId: uuid('import_id').notNull().references(() => epiImports.id, { onDelete: 'cascade' }),
  filialId: uuid('filial_id').references(() => filiais.id, { onDelete: 'set null' }),
  filialCodigo: text('filial_codigo').notNull(),
  regional: text('regional'),
  bandeira: text('bandeira'),
  secao: text('secao'),
  chapa: text('chapa').notNull(),
  nome: text('nome').notNull(),
  funcao: text('funcao'),
  dataAdmissao: date('data_admissao'),
  codsituacao: text('codsituacao'),
  itemRisco: text('item_risco'),
  codEpi: text('cod_epi'),
  epi: text('epi').notNull(),
  durabilidade: integer('durabilidade'),
  diasAVencer: integer('dias_a_vencer'),
  dataEmprestimo: date('data_emprestimo'),
  status: text('status').notNull(), // 'REGULAR' | 'TROCAR' | 'SEM_EMPRESTIMO'
  tst: text('tst'),
}, (t) => ({
  importIdx: index('epi_linhas_import_idx').on(t.importId),
  filialIdx: index('epi_linhas_filial_idx').on(t.filialId),
  chapaIdx: index('epi_linhas_chapa_idx').on(t.chapa),
}));

// =====================================================
// IC — documentos/regularizações pendentes (semanal, bandeira PERLOG)
// Cada semana importada vira uma foto (ic_imports); reimportar a mesma semana substitui.
// =====================================================

export const icImports = pgTable('ic_imports', {
  id: uuid('id').primaryKey().default(sql`gen_random_uuid()`),
  semanaRef: date('semana_ref').notNull(),
  arquivoNome: text('arquivo_nome').notNull(),
  importadoPorNome: text('importado_por_nome').notNull(),
  totalPendencias: integer('total_pendencias').notNull().default(0),
  concluida: boolean('concluida').notNull().default(false),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
});

export const icPendencias = pgTable('ic_pendencias', {
  id: uuid('id').primaryKey().default(sql`gen_random_uuid()`),
  importId: uuid('import_id').notNull().references(() => icImports.id, { onDelete: 'cascade' }),
  filialCodigo: text('filial_codigo').notNull(),
  regional: text('regional'),
  chapa: text('chapa').notNull(),
  nome: text('nome').notNull(),
  funcao: text('funcao'),
  secao: text('secao'),
  codsituacao: text('codsituacao'),
  categoria: text('categoria').notNull(), // coluna PENDENCIA (ex.: CURSOS OBRIGATÓRIOS PENDENTES)
  tipo: text('tipo'),                     // coluna TIPO (detalhe)
  dataPend: date('data_pend'),
}, (t) => ({
  importIdx: index('ic_pendencias_import_idx').on(t.importId),
  filialIdx: index('ic_pendencias_filial_idx').on(t.filialCodigo),
}));

// Funcionários cadastrados por filial na semana (denominador do % — "cadastro não é pendência").
export const icHeadcount = pgTable('ic_headcount', {
  importId: uuid('import_id').notNull().references(() => icImports.id, { onDelete: 'cascade' }),
  filialCodigo: text('filial_codigo').notNull(),
  qtd: integer('qtd').notNull(),
}, (t) => ({
  pk: primaryKey({ columns: [t.importId, t.filialCodigo] }),
}));

// Responsáveis (cada um é um "cavalo" da corrida) e as filiais sob a responsabilidade dele.
export const icResponsaveis = pgTable('ic_responsaveis', {
  id: uuid('id').primaryKey().default(sql`gen_random_uuid()`),
  nome: text('nome').notNull(),
  ordem: integer('ordem').notNull().default(0),
  cor: text('cor').notNull().default('#0D2B6B'),
  imagem: text('imagem'), // caminho em /public (ex.: /ic/personagens/amanda.png)
  filiais: jsonb('filiais').$type<string[]>().notNull().default([]),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
});

export type IcResponsavel = typeof icResponsaveis.$inferSelect;

// =====================================================
// Avaliação de Experiência (35/70 dias) — pendências por filial e gestor
// =====================================================

export const expImports = pgTable('exp_imports', {
  id: uuid('id').primaryKey().default(sql`gen_random_uuid()`),
  dataRef: date('data_ref').notNull(),
  arquivoNome: text('arquivo_nome').notNull(),
  importadoPorNome: text('importado_por_nome').notNull(),
  totalColaboradores: integer('total_colaboradores').notNull().default(0),
  concluida: boolean('concluida').notNull().default(false),
  /** '35' | '70' (arquivos APE). NULL = importação antiga (arquivo AVALIAÇÕES), não usada mais. */
  etapa: text('etapa'),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
});

// =====================================================
// Comitê de Desligamento — lançamentos mensais por filial
// =====================================================

export const comiteDesligamentos = pgTable('comite_desligamentos', {
  id: uuid('id').primaryKey().default(sql`gen_random_uuid()`),
  filialCodigo: text('filial_codigo').notNull(),
  chapa: text('chapa').notNull(),
  nome: text('nome').notNull(),
  funcao: text('funcao'),
  secao: text('secao'),
  dtAdmissao: date('dt_admissao'),
  idade: smallint('idade'),
  horario: text('horario'),
  qtdSuspensoes: integer('qtd_suspensoes').notNull().default(0),
  qtdAdvertencias: integer('qtd_advertencias').notNull().default(0),
  mesReferencia: date('mes_referencia').notNull(),
  justificativa: text('justificativa').notNull(),
  criadoPor: text('criado_por').notNull(),
  atualizadoPor: text('atualizado_por'),
  // Decisão do comitê: nulo = pendente | 'aprovado' | 'nao_aprovado' (com motivo).
  decisao: text('decisao'),
  decisaoMotivo: text('decisao_motivo'),
  decididoPor: text('decidido_por'),
  decididoEm: timestamp('decidido_em', { withTimezone: true }),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
}, (t) => ({
  mesIdx: index('comite_desl_mes_idx').on(t.mesReferencia),
  filialIdx: index('comite_desl_filial_idx').on(t.filialCodigo),
  chapaIdx: index('comite_desl_chapa_idx').on(t.chapa),
  chapaMesUniq: unique('comite_desl_chapa_mes_uniq').on(t.chapa, t.mesReferencia),
}));

/** Ata do comitê de um mês: data da reunião e participantes. */
export const comiteAtas = pgTable('comite_atas', {
  mesReferencia: date('mes_referencia').primaryKey(),
  dataComite: date('data_comite'),
  participantes: jsonb('participantes').notNull().default(sql`'[]'::jsonb`),
  atualizadoPor: text('atualizado_por'),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
});

export const expLinhas = pgTable('exp_linhas', {
  id: uuid('id').primaryKey().default(sql`gen_random_uuid()`),
  importId: uuid('import_id').notNull().references(() => expImports.id, { onDelete: 'cascade' }),
  filialCodigo: text('filial_codigo').notNull(),
  chapa: text('chapa').notNull(),
  nome: text('nome').notNull(),
  dtAdmissao: date('dt_admissao'),
  avaliadorArquivo: text('avaliador_arquivo'),
  prev35: date('prev_35'),
  status35: text('status_35'),
  prev70: date('prev_70'),
  status70: text('status_70'),
}, (t) => ({
  importIdx: index('exp_linhas_import_idx').on(t.importId),
  filialIdx: index('exp_linhas_filial_idx').on(t.filialCodigo),
}));

/** Avaliações pendentes (arquivos APE de 35/70 dias): uma linha por colaborador × importação. */
export const expApe = pgTable('exp_ape', {
  id: uuid('id').primaryKey().default(sql`gen_random_uuid()`),
  importId: uuid('import_id').notNull().references(() => expImports.id, { onDelete: 'cascade' }),
  filialCodigo: text('filial_codigo').notNull(),
  nome: text('nome').notNull(),
  funcao: text('funcao'),
  secao: text('secao'),
  gestor: text('gestor'),
  avaliadorFinal: text('avaliador_final'),
  dtAdmissao: date('dt_admissao'),
  prazo: date('prazo').notNull(),
}, (t) => ({
  importIdx: index('exp_ape_import_idx').on(t.importId),
  filialIdx: index('exp_ape_filial_idx').on(t.filialCodigo),
}));

// ============================================================
// Uniformes + usuários gestor (migration 0019)
// ============================================================

export const usuariosGestores = pgTable('usuarios_gestores', {
  usuarioAcessoId: uuid('usuario_acesso_id').primaryKey().references(() => usuariosAcesso.id, { onDelete: 'cascade' }),
  chapa: text('chapa').notNull().unique(),
  colaboradorId: uuid('colaborador_id'),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
});

export const uniformesSolicitacoes = pgTable('uniformes_solicitacoes', {
  id: uuid('id').primaryKey().default(sql`gen_random_uuid()`),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  solicitanteNome: text('solicitante_nome').notNull(),
  solicitanteUsuario: text('solicitante_usuario').notNull(),
  solicitantePerfil: text('solicitante_perfil').notNull(),
  filialCodigo: text('filial_codigo').notNull(),
  chapa: text('chapa').notNull(),
  colaboradorNome: text('colaborador_nome').notNull(),
  funcao: text('funcao'),
  secao: text('secao'),
  item: text('item').notNull(),
  tamanho: text('tamanho').notNull(),
  quantidade: smallint('quantidade').notNull().default(1),
  motivo: text('motivo').notNull(),
  motivoOutro: text('motivo_outro'),
  status: text('status').notNull().default('solicitado'),
  motivoRecusa: text('motivo_recusa'),
  decididoPor: text('decidido_por'),
  decididoEm: timestamp('decidido_em', { withTimezone: true }),
  prontoEm: timestamp('pronto_em', { withTimezone: true }),
  dataEntrega: date('data_entrega'),
  entreguePor: text('entregue_por'),
  exigeDevolucao: boolean('exige_devolucao').notNull().default(true),
  devolvidoEm: date('devolvido_em'),
  devolucaoObs: text('devolucao_obs'),
  observacao: text('observacao'),
}, (t) => ({
  statusIdx: index('uniformes_status_idx').on(t.status, t.createdAt),
  filialIdx: index('uniformes_filial_idx').on(t.filialCodigo),
  chapaIdx: index('uniformes_chapa_idx').on(t.chapa),
}));

// ============================================================
// Solicitação de medidas: advertência e suspensão (migration 0020)
// ============================================================

export const medidasSolicitacoes = pgTable('medidas_solicitacoes', {
  id: uuid('id').primaryKey().default(sql`gen_random_uuid()`),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  solicitanteNome: text('solicitante_nome').notNull(),
  solicitanteUsuario: text('solicitante_usuario').notNull(),
  solicitantePerfil: text('solicitante_perfil').notNull(),
  filialCodigo: text('filial_codigo').notNull(),
  chapa: text('chapa').notNull(),
  colaboradorNome: text('colaborador_nome').notNull(),
  funcao: text('funcao'),
  secao: text('secao'),
  tipo: text('tipo').notNull(), // 'advertencia' | 'suspensao'
  diasSuspensao: smallint('dias_suspensao'),
  motivo: text('motivo').notNull(),
  descricao: text('descricao').notNull(),
  dataOcorrencia: date('data_ocorrencia').notNull(),
  status: text('status').notNull().default('solicitado'), // solicitado | aprovado | aplicado | recusado
  motivoRecusa: text('motivo_recusa'),
  decididoPor: text('decidido_por'),
  decididoEm: timestamp('decidido_em', { withTimezone: true }),
  dataAplicacao: date('data_aplicacao'),
  aplicadoPor: text('aplicado_por'),
  // Observações de quem deu o retorno: orientações para aplicar a medida (migration 0022)
  orientacoes: text('orientacoes'),
  orientacoesPor: text('orientacoes_por'),
  orientacoesEm: timestamp('orientacoes_em', { withTimezone: true }),
}, (t) => ({
  statusIdx: index('medidas_status_idx').on(t.status, t.createdAt),
  filialIdx: index('medidas_filial_idx').on(t.filialCodigo),
  chapaIdx: index('medidas_chapa_idx').on(t.chapa),
}));

// Documento da advertência/suspensão anexado por quem deu o retorno (PDF ou imagem; migration 0022)
export const medidasAnexos = pgTable('medidas_anexos', {
  id: uuid('id').primaryKey().default(sql`gen_random_uuid()`),
  medidaId: uuid('medida_id').notNull().references(() => medidasSolicitacoes.id, { onDelete: 'cascade' }),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  nome: text('nome').notNull(),
  mime: text('mime').notNull(),
  tamanho: integer('tamanho').notNull(),
  enviadoPor: text('enviado_por').notNull(),
  conteudo: bytea('conteudo').notNull(),
}, (t) => ({
  medidaIdx: index('medidas_anexos_medida_idx').on(t.medidaId),
}));
