import { GESTOR_PREFIXOS } from '@/lib/modules/gestor';

/** Tela inicial: lista dos módulos, em grupos, e quem enxerga cada um. */

export type GrupoId = 'pessoas' | 'solicitacoes' | 'operacao' | 'recrutamento' | 'admin';

export interface GrupoInicio {
  id: GrupoId;
  titulo: string;
  cor: string;
}

/** Ordem em que os grupos aparecem na tela. */
export const GRUPOS: GrupoInicio[] = [
  { id: 'pessoas', titulo: 'Pessoas e gestão', cor: '#0D2B6B' },
  { id: 'solicitacoes', titulo: 'Solicitações', cor: '#E8621A' },
  { id: 'operacao', titulo: 'Operação', cor: '#1D4ED8' },
  { id: 'recrutamento', titulo: 'Recrutamento', cor: '#0F766E' },
  { id: 'admin', titulo: 'Administração', cor: '#475569' },
];

export interface ModuloInicio {
  slug: string;
  titulo: string;
  descricao: string;
  href: string;
  /** nome do ícone (o componente que desenha fica no cliente) */
  icone: string;
  grupo: GrupoId;
}

export interface PerfilInicio {
  perfil: 'admin' | 'filial' | 'visualizador';
  /** usuário gerado a partir de um líder do QLP */
  gestor: boolean;
  /** a filial tem o módulo de transporte liberado */
  transporte: boolean;
}

/** Destino do módulo Entrevistas conforme o perfil (visualizador usa o histórico, só leitura). */
const hrefEntrevistas = (p: PerfilInicio['perfil']) => (p === 'admin' ? '/admin' : p === 'visualizador' ? '/historico' : '/painel');

function todos(p: PerfilInicio): ModuloInicio[] {
  return [
    { slug: 'qlp', titulo: 'QLP & Liderança', descricao: 'Quadro Perlog, líderes e equipes por filial.', href: '/qlp', icone: 'qlp', grupo: 'pessoas' },
    { slug: 'avaliacao', titulo: 'Avaliação de Desempenho', descricao: 'Competências, feedback e PDI.', href: '/avaliacao', icone: 'avaliacao', grupo: 'pessoas' },
    { slug: 'experiencia', titulo: 'Avaliação de Experiência', descricao: 'Pendências de 35 e 70 dias, com alerta de prazo.', href: '/experiencia', icone: 'experiencia', grupo: 'pessoas' },
    { slug: 'comite', titulo: 'Comitê de Desligamento', descricao: 'Indicados ao desligamento, decisão e ata.', href: '/comite', icone: 'comite', grupo: 'pessoas' },
    { slug: 'escuta', titulo: 'Escuta G&G', descricao: 'Escuta de recém-admitidos, formulário e percepção.', href: '/escuta', icone: 'escuta', grupo: 'pessoas' },
    { slug: 'pesquisas', titulo: 'Pesquisas', descricao: 'Pesquisas com link público e respostas.', href: '/pesquisas', icone: 'pesquisas', grupo: 'pessoas' },
    { slug: 'aniversariantes', titulo: 'Aniversariantes', descricao: 'Mural do mês, de hoje e da semana; cartaz para imprimir.', href: '/aniversariantes', icone: 'aniversariantes', grupo: 'pessoas' },

    { slug: 'uniformes', titulo: 'Uniformes', descricao: 'Solicite pela matrícula e acompanhe a entrega.', href: '/uniformes', icone: 'uniformes', grupo: 'solicitacoes' },
    { slug: 'medidas', titulo: 'Solicitação de Medidas', descricao: 'Advertência e suspensão: solicitar e acompanhar.', href: '/medidas', icone: 'medidas', grupo: 'solicitacoes' },

    { slug: 'indicadores', titulo: 'Indicadores', descricao: 'Banco de horas, inconsistências, cursos e feriados.', href: '/indicadores?tab=inicio', icone: 'indicadores', grupo: 'operacao' },
    { slug: 'ic', titulo: 'IC', descricao: 'Regularizações pendentes e corrida semanal.', href: '/ic', icone: 'ic', grupo: 'operacao' },
    { slug: 'epi', titulo: 'EPI', descricao: 'Empréstimo, vencimento e cobertura de EPI.', href: '/epi', icone: 'epi', grupo: 'operacao' },
    { slug: 'transporte', titulo: 'Transporte', descricao: 'Rotas de van, passageiros e chamada diária.', href: '/transporte', icone: 'transporte', grupo: 'operacao' },

    { slug: 'entrevistas', titulo: 'Entrevistas', descricao: 'Entrevistas guiadas, banco de talentos e documentos.', href: hrefEntrevistas(p.perfil), icone: 'entrevistas', grupo: 'recrutamento' },
    { slug: 'vagas', titulo: 'Quadro de Vagas', descricao: 'Vagas em aberto por filial e status de admissão.', href: '/vagas', icone: 'vagas', grupo: 'recrutamento' },

    { slug: 'configuracoes', titulo: 'Configurações', descricao: 'Usuários, filiais, listas e módulos.', href: '/admin/config', icone: 'configuracoes', grupo: 'admin' },
    { slug: 'relatorios', titulo: 'Relatórios', descricao: 'Relatórios das entrevistas.', href: '/admin/relatorios', icone: 'relatorios', grupo: 'admin' },
    { slug: 'relatorio-completo', titulo: 'Relatório Completo', descricao: 'Visão geral consolidada.', href: '/relatorio-completo', icone: 'relatorio-completo', grupo: 'admin' },
    { slug: 'seguranca', titulo: 'Segurança', descricao: 'Acessos e registros de segurança.', href: '/admin/seguranca', icone: 'seguranca', grupo: 'admin' },
  ];
}

/** Módulos que o perfil enxerga (mesmas regras de antes, agora num lugar só). */
export function modulosDoPerfil(p: PerfilInicio): ModuloInicio[] {
  const lista = todos(p);
  if (p.perfil === 'admin') return lista;
  if (p.perfil === 'visualizador' && p.gestor) {
    // Gestor: só os módulos liberados para ele (as rotas começam com o mesmo prefixo).
    return lista.filter((m) => m.grupo !== 'admin' && GESTOR_PREFIXOS.some((g) => m.href === g || m.href.startsWith(`${g}/`) || m.href.startsWith(`${g}?`)));
  }
  return lista.filter((m) => m.grupo !== 'admin' && m.slug !== 'pesquisas' && (m.slug !== 'transporte' || p.transporte));
}

/** Tira acentos e maiúsculas para a busca achar "avaliacao" ao digitar "Avaliação". */
export const normalizarBusca = (t: string): string => t.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();

export function filtrarModulos(lista: ModuloInicio[], busca: string): ModuloInicio[] {
  const q = normalizarBusca(busca);
  if (!q) return lista;
  return lista.filter((m) => normalizarBusca(`${m.titulo} ${m.descricao}`).includes(q));
}
