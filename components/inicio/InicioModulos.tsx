'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  BarChart3, Bus, Briefcase, Cake, ClipboardCheck, ClipboardList, ClipboardPen, FileBarChart, FileText, Gavel, HardHat,
  LineChart, MessagesSquare, Network, Search, Settings, ShieldAlert, ShieldCheck, Shirt, Trophy, X, History,
  type LucideIcon,
} from 'lucide-react';
import { GRUPOS, filtrarModulos, type GrupoId, type ModuloInicio } from '@/lib/inicio/modulos';
import type { ChipInicio } from '@/lib/inicio/chips';

const ICONES: Record<string, LucideIcon> = {
  entrevistas: ClipboardList, avaliacao: BarChart3, escuta: MessagesSquare, indicadores: LineChart, qlp: Network,
  pesquisas: ClipboardPen, vagas: Briefcase, epi: HardHat, ic: Trophy, transporte: Bus, experiencia: ClipboardCheck,
  comite: Gavel, uniformes: Shirt, medidas: ShieldAlert, aniversariantes: Cake, configuracoes: Settings,
  relatorios: FileText, 'relatorio-completo': FileBarChart, seguranca: ShieldCheck,
};
const ICONES_CHIP: Record<ChipInicio['icone'], LucideIcon> = { aniversariantes: Cake, uniformes: Shirt, medidas: ShieldAlert };
const CHAVE_RECENTES = 'inicio:recentes';

function Atalho({ m, cor, aoAbrir }: { m: ModuloInicio; cor: string; aoAbrir: (slug: string) => void }) {
  const Icone = ICONES[m.icone] ?? ClipboardList;
  return (
    <Link
      href={m.href}
      onClick={() => aoAbrir(m.slug)}
      className="group flex items-center gap-3 rounded-xl border border-conecta-primary/10 bg-white/90 p-3 shadow-sm transition-all hover:-translate-y-0.5 hover:border-conecta-accent/40 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-conecta-accent/40"
    >
      <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl text-white" style={{ background: cor }}>
        <Icone className="h-5 w-5" />
      </span>
      <span className="min-w-0">
        <span className="block font-display text-[14px] font-extrabold leading-tight text-conecta-primary group-hover:text-conecta-accent">{m.titulo}</span>
        <span className="mt-0.5 line-clamp-2 block text-[12px] leading-snug text-conecta-muted">{m.descricao}</span>
      </span>
    </Link>
  );
}

/** Módulos da tela inicial: busca, avisos do dia, "acessados recentemente" e grupos, sem tudo gritando ao mesmo tempo. */
export function InicioModulos({ modulos, chips }: { modulos: ModuloInicio[]; chips: ChipInicio[] }) {
  const [busca, setBusca] = useState('');
  const [grupo, setGrupo] = useState<'todos' | GrupoId>('todos');
  const [recentes, setRecentes] = useState<string[]>([]);

  useEffect(() => {
    try {
      const salvos = JSON.parse(localStorage.getItem(CHAVE_RECENTES) ?? '[]') as unknown;
      if (Array.isArray(salvos)) setRecentes(salvos.filter((x): x is string => typeof x === 'string'));
    } catch { /* sem acesso ao armazenamento do navegador: segue sem "recentes" */ }
  }, []);

  function registrar(slug: string) {
    try {
      const novos = [slug, ...recentes.filter((x) => x !== slug)].slice(0, 6);
      localStorage.setItem(CHAVE_RECENTES, JSON.stringify(novos));
    } catch { /* idem */ }
  }

  const corDe = (g: GrupoId) => GRUPOS.find((x) => x.id === g)!.cor;
  const gruposPresentes = GRUPOS.filter((g) => modulos.some((m) => m.grupo === g.id));
  const buscando = busca.trim().length > 0;
  const achados = useMemo(() => filtrarModulos(modulos, busca), [modulos, busca]);
  const porSlug = useMemo(() => new Map(modulos.map((m) => [m.slug, m])), [modulos]);
  const recentesVisiveis = recentes.map((s) => porSlug.get(s)).filter((m): m is ModuloInicio => !!m).slice(0, 4);

  return (
    <div className="space-y-6">
      {/* Avisos do dia */}
      {chips.length > 0 && (
        <div className="flex flex-wrap gap-2" aria-label="Avisos de hoje">
          {chips.map((c) => {
            const Icone = ICONES_CHIP[c.icone];
            return (
              <Link key={c.id} href={c.href} className="inline-flex items-center gap-2 rounded-full border border-conecta-accent/30 bg-conecta-accent/10 px-3.5 py-1.5 text-[13px] font-display font-semibold text-conecta-accent transition-colors hover:bg-conecta-accent/20">
                <Icone className="h-4 w-4" /> {c.texto}
              </Link>
            );
          })}
        </div>
      )}

      {/* Busca e grupos */}
      <div className="space-y-3">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-conecta-accent" />
          <input
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
            placeholder="Buscar módulo (ex.: uniforme, banco de horas, aniversário)"
            aria-label="Buscar módulo"
            className="h-12 w-full rounded-xl border border-conecta-primary/15 bg-white pl-10 pr-10 text-[15px] shadow-sm placeholder:text-slate-400 focus-visible:border-conecta-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-conecta-accent/30"
          />
          {buscando && (
            <button type="button" onClick={() => setBusca('')} aria-label="Limpar busca" className="absolute right-2.5 top-1/2 grid h-8 w-8 -translate-y-1/2 place-items-center rounded-md text-conecta-muted hover:bg-slate-100">
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
        {!buscando && (
          <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1" role="tablist" aria-label="Grupos de módulos">
            {[{ id: 'todos' as const, titulo: 'Todos', n: modulos.length }, ...gruposPresentes.map((g) => ({ id: g.id, titulo: g.titulo, n: modulos.filter((m) => m.grupo === g.id).length }))].map((g) => (
              <button
                key={g.id}
                type="button"
                role="tab"
                aria-selected={grupo === g.id}
                onClick={() => setGrupo(g.id)}
                className={`shrink-0 rounded-full border px-4 py-1.5 text-[13px] font-display font-semibold transition-colors ${grupo === g.id ? 'border-conecta-primary bg-conecta-primary text-white' : 'border-conecta-primary/15 bg-white text-conecta-primary hover:border-conecta-accent/50'}`}
              >
                {g.titulo} <span className="tabular-nums opacity-70">({g.n})</span>
              </button>
            ))}
          </div>
        )}
      </div>

      {buscando ? (
        <section aria-label="Resultados da busca">
          <p className="mb-3 font-display text-[11px] font-semibold uppercase tracking-[0.2em] text-conecta-muted">
            {achados.length} {achados.length === 1 ? 'resultado' : 'resultados'}
          </p>
          {achados.length === 0 ? (
            <p className="rounded-xl border border-dashed border-conecta-primary/20 bg-white/70 p-8 text-center text-sm text-conecta-muted">Nenhum módulo com “{busca}”.</p>
          ) : (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
              {achados.map((m) => <Atalho key={m.slug} m={m} cor={corDe(m.grupo)} aoAbrir={registrar} />)}
            </div>
          )}
        </section>
      ) : (
        <>
          {grupo === 'todos' && recentesVisiveis.length > 0 && (
            <section aria-label="Acessados recentemente">
              <h2 className="mb-3 flex items-center gap-2 font-display text-[11px] font-semibold uppercase tracking-[0.2em] text-conecta-muted">
                <History className="h-3.5 w-3.5" /> Acessados recentemente
              </h2>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
                {recentesVisiveis.map((m) => <Atalho key={m.slug} m={m} cor={corDe(m.grupo)} aoAbrir={registrar} />)}
              </div>
            </section>
          )}
          {gruposPresentes
            .filter((g) => grupo === 'todos' || grupo === g.id)
            .map((g) => (
              <section key={g.id} aria-label={g.titulo}>
                <h2 className="mb-3 flex items-center gap-2 font-display text-[11px] font-semibold uppercase tracking-[0.2em] text-conecta-muted">
                  <span className="h-[3px] w-6 rounded-full" style={{ background: g.cor }} />
                  {g.titulo}
                </h2>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
                  {modulos.filter((m) => m.grupo === g.id).map((m) => <Atalho key={m.slug} m={m} cor={g.cor} aoAbrir={registrar} />)}
                </div>
              </section>
            ))}
        </>
      )}
    </div>
  );
}
