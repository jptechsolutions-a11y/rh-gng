import type { LucideIcon } from 'lucide-react';
import {
  LayoutDashboard, Users, FileText, FileBarChart, Settings, ShieldCheck, ClipboardList, History,
  CalendarClock, Plus, BarChart3, UserCog, Target, BookOpen, Printer, ClipboardCheck,
  GalleryHorizontal, Cloud, Clock, AlertTriangle, Trophy, GraduationCap, CalendarOff,
  Network, Upload, IdCard, ListTree, UsersRound, CalendarDays,
  Bus, Route, Briefcase, ListChecks, ClipboardPen, HardHat, GitCompare, Shirt, ShieldAlert, Cake, Layers,
} from 'lucide-react';

// Fonte ÚNICA de navegação — consumida pela Sidebar (desktop) e pela MobileNav.
// Antes a MobileNav tinha listas próprias e desatualizadas (faltavam Histórico,
// Agenda etc. no mobile).
export type NavItem = { href: string; label: string; icon: LucideIcon };

export const FILIAL_NAV: NavItem[] = [
  { href: '/painel',          label: 'Painel',            icon: LayoutDashboard },
  { href: '/guia-rapido',     label: 'Guia Rápido',       icon: BookOpen },
  { href: '/entrevista/nova', label: 'Nova entrevista',   icon: ClipboardList },
  { href: '/historico',       label: 'Histórico',         icon: History },
  { href: '/agenda',          label: 'Agenda',            icon: CalendarClock },
  { href: '/banco-talentos',  label: 'Banco de talentos', icon: Users },
];

export const ADMIN_NAV: NavItem[] = [
  { href: '/admin',            label: 'Dashboard',    icon: LayoutDashboard },
  { href: '/admin/busca',      label: 'Busca global', icon: Users },
  { href: '/admin/relatorios', label: 'Relatórios',   icon: FileText },
  { href: '/relatorio-completo', label: 'Relatório Completo', icon: FileBarChart },
  { href: '/admin/config',     label: 'Configuração', icon: Settings },
  { href: '/admin/seguranca',  label: 'Segurança',    icon: ShieldCheck },
];

// Nav para usuários "visualizadores" (regional/nacional): só leitura, acesso a
// indicadores cobrindo as filiais permitidas. Sem rotas de admin nem de filial.
export const VISUALIZADOR_NAV: NavItem[] = [
  { href: '/inicio',                          label: 'Início',      icon: LayoutDashboard },
  { href: '/indicadores?tab=inicio',          label: 'Indicadores', icon: BarChart3 },
];

// Sidebar contextual quando o visualizador navega dentro do módulo Entrevistas
// (/historico, /entrevista/[id], /candidato/[cpf]). Evita oferecer "Indicadores"
// no menu lateral — que apontaria para o módulo errado.
export const ENTREVISTAS_VISUALIZADOR_NAV: NavItem[] = [
  { href: '/inicio',    label: 'Início',    icon: LayoutDashboard },
  { href: '/historico', label: 'Histórico', icon: History },
];

export const AVALIACAO_NAV_BASE: NavItem[] = [
  { href: '/avaliacao',            label: 'Visão geral',    icon: LayoutDashboard },
  { href: '/avaliacao/nova',       label: 'Nova avaliação', icon: Plus },
  { href: '/avaliacao/historico',  label: 'Histórico',      icon: History },
  { href: '/avaliacao/relatorios', label: 'Relatórios',     icon: BarChart3 },
];
export const AVALIACAO_NAV_ADMIN_EXTRAS: NavItem[] = [
  { href: '/admin/config/pessoas',      label: 'Pessoas',                icon: UserCog },
  { href: '/admin/config/competencias', label: 'Competências e fatores', icon: Target },
];

export const INDICADORES_NAV_BASE: NavItem[] = [
  { href: '/indicadores?tab=inicio',          label: 'Início',          icon: Trophy },
  { href: '/indicadores?tab=banco-horas',     label: 'Banco de Horas',  icon: Clock },
  { href: '/indicadores?tab=inconsistencias', label: 'Inconsistências', icon: AlertTriangle },
  { href: '/indicadores?tab=cursos',          label: 'Cursos Obrigatórios', icon: GraduationCap },
  { href: '/indicadores?tab=feriados',        label: 'Feriados Pendentes',  icon: CalendarOff },
];

export const ESCUTA_NAV_BASE: NavItem[] = [
  { href: '/escuta?tab=roteiro',    label: 'Roteiro',    icon: BookOpen },
  { href: '/escuta?tab=formulario', label: 'Formulário', icon: Printer },
  { href: '/escuta?tab=percepcao',  label: 'Percepção',  icon: ClipboardCheck },
  { href: '/escuta?tab=reunioes',   label: 'Reuniões',   icon: GalleryHorizontal },
  { href: '/escuta?tab=nuvem',      label: 'Nuvem',      icon: Cloud },
  { href: '/escuta/historico',      label: 'Histórico',  icon: History },
];
export const ESCUTA_NAV_ADMIN_EXTRAS: NavItem[] = [
  { href: '/admin/config/escuta', label: 'Configuração', icon: Settings },
];

export const QLP_NAV_BASE: NavItem[] = [
  { href: '/qlp',             label: 'Visão geral', icon: LayoutDashboard },
  { href: '/qlp/quadro',      label: 'Quadro',      icon: Users },
  { href: '/qlp/gestores',    label: 'Gestores',    icon: UsersRound },
  { href: '/qlp/ranking',     label: 'Ranking',     icon: Trophy },
  { href: '/qlp/organograma', label: 'Organograma', icon: Network },
  { href: '/qlp/indicadores', label: 'Indicadores', icon: BarChart3 },
];
export const QLP_NAV_ADMIN_EXTRAS: NavItem[] = [
  { href: '/qlp/historico', label: 'Histórico',    icon: History },
  { href: '/qlp/lideres',   label: 'Líderes',      icon: ListTree },
  { href: '/qlp/cargos',    label: 'Cargos',       icon: IdCard },
  { href: '/qlp/escalas',   label: 'Escalas',      icon: CalendarDays },
  { href: '/qlp/importar',  label: 'Importar XLS', icon: Upload },
];

export const TRANSPORTE_NAV_BASE: NavItem[] = [
  { href: '/transporte',              label: 'Visão geral',   icon: Bus },
  { href: '/transporte/passageiros',  label: 'Passageiros',   icon: Users },
  { href: '/transporte/informacoes',  label: 'Informações',   icon: IdCard },
  { href: '/transporte/chamada',      label: 'Chamada',       icon: ClipboardCheck },
];
export const TRANSPORTE_NAV_ADMIN_EXTRAS: NavItem[] = [
  { href: '/admin/config/transporte', label: 'Rotas', icon: Route },
];

export const VAGAS_NAV_BASE: NavItem[] = [
  { href: '/vagas',            label: 'Quadro de Vagas', icon: Briefcase },
  { href: '/vagas/excedentes', label: 'Excedentes',      icon: AlertTriangle },
];
export const VAGAS_NAV_ADMIN_EXTRAS: NavItem[] = [
  { href: '/vagas/importar', label: 'Importar planilha', icon: Upload },
  { href: '/vagas/status',   label: 'Status',            icon: ListChecks },
  { href: '/vagas/areas',    label: 'Seções → Área',     icon: Layers },
];

// Pesquisas: só admin acessa o módulo (os colaboradores respondem pelo link público /p/[slug]).
export const PESQUISAS_NAV: NavItem[] = [
  { href: '/pesquisas',      label: 'Pesquisas',     icon: ClipboardPen },
  { href: '/pesquisas/nova', label: 'Nova pesquisa', icon: Plus },
];

export const EPI_NAV_BASE: NavItem[] = [
  { href: '/epi',             label: 'Dashboard EPI', icon: HardHat },
  { href: '/epi/comparativo', label: 'Comparativo',   icon: GitCompare },
];
export const EPI_NAV_ADMIN_EXTRAS: NavItem[] = [
  { href: '/epi/importar', label: 'Importar planilha', icon: Upload },
];

export const COMITE_NAV: NavItem[] = [
  { href: '/comite',             label: 'Apresentação', icon: LayoutDashboard },
  { href: '/comite/lancar',      label: 'Lançar',       icon: Plus },
  { href: '/comite/lancamentos', label: 'Lançamentos',  icon: ListChecks },
];

export const EXPERIENCIA_NAV_BASE: NavItem[] = [
  { href: '/experiencia', label: 'Pendências', icon: ClipboardCheck },
];
export const EXPERIENCIA_NAV_ADMIN_EXTRAS: NavItem[] = [
  { href: '/experiencia/importar', label: 'Importar planilha', icon: Upload },
];

export const IC_NAV_BASE: NavItem[] = [
  { href: '/ic', label: 'Ranking IC', icon: Trophy },
];
export const IC_NAV_ADMIN_EXTRAS: NavItem[] = [
  { href: '/ic/importar',      label: 'Importar semana', icon: Upload },
  { href: '/ic/responsaveis',  label: 'Responsáveis',    icon: UsersRound },
];

// Uniformes: o admin (Gente e Gestão) gerencia as solicitações; os demais solicitam e acompanham.
export const UNIFORMES_NAV_ADMIN: NavItem[] = [
  { href: '/uniformes',           label: 'Solicitações', icon: Shirt },
  { href: '/uniformes/solicitar', label: 'Solicitar',    icon: Plus },
  { href: '/uniformes/itens',     label: 'Itens',        icon: ListChecks },
];
// Usuário de filial: altera o andamento dos pedidos da própria filial (sem editar os itens).
export const UNIFORMES_NAV_GESTAO: NavItem[] = [
  { href: '/uniformes',           label: 'Solicitações', icon: Shirt },
  { href: '/uniformes/solicitar', label: 'Solicitar',    icon: Plus },
];
export const UNIFORMES_NAV_BASE: NavItem[] = [
  { href: '/uniformes',           label: 'Acompanhar', icon: Shirt },
  { href: '/uniformes/solicitar', label: 'Solicitar',  icon: Plus },
];

// Solicitação de medidas (advertência e suspensão): mesmo formato de Uniformes.
export const MEDIDAS_NAV_ADMIN: NavItem[] = [
  { href: '/medidas',           label: 'Solicitações', icon: ShieldAlert },
  { href: '/medidas/solicitar', label: 'Solicitar',    icon: Plus },
  { href: '/medidas/motivos',   label: 'Motivos',      icon: ListChecks },
];
export const MEDIDAS_NAV_GESTAO: NavItem[] = [
  { href: '/medidas',           label: 'Solicitações', icon: ShieldAlert },
  { href: '/medidas/solicitar', label: 'Solicitar',    icon: Plus },
];
export const MEDIDAS_NAV_BASE: NavItem[] = [
  { href: '/medidas',           label: 'Acompanhar', icon: ShieldAlert },
  { href: '/medidas/solicitar', label: 'Solicitar',  icon: Plus },
];

export const ANIVERSARIANTES_NAV: NavItem[] = [
  { href: '/aniversariantes',        label: 'Mural',                icon: Cake },
  { href: '/aniversariantes/cartaz', label: 'Cartaz para imprimir', icon: Printer },
];
