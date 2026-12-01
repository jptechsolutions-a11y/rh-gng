'use client';

import { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Building2, Cake, Gift, PartyPopper, Printer, Sparkles } from 'lucide-react';
import { ConectaCard, SectionHeader } from '@/components/ui/conecta-card';
import { PainelFiltros } from '@/components/ui/painel-filtros';
import {
  DIAS_SEMANA_CURTO, MESES, PERIODOS, iniciais, nomeCurto, nomeDoMes, type Aniversariante, type Periodo,
} from '@/lib/aniversariantes/tipos';

const CORES = ['#0D2B6B', '#E8621A', '#1D4ED8', '#0F766E', '#7C3AED', '#BE185D'];
const corDe = (chapa: string) => CORES[chapa.split('').reduce((s, c) => s + c.charCodeAt(0), 0) % CORES.length]!;
const CONFETES = ['#E8621A', '#FF8C42', '#0D2B6B', '#3B82F6', '#FACC15', '#22C55E', '#EC4899'];

/** Confete e balões do banner. Posições fixas (sem aleatório) para o servidor e o navegador desenharem igual. */
function Enfeites() {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
      {Array.from({ length: 28 }).map((_, i) => (
        <span
          key={i}
          className="anv-confete"
          style={{
            left: `${(i * 37 + 7) % 100}%`,
            background: CONFETES[i % CONFETES.length],
            width: i % 3 === 0 ? 6 : 9,
            height: i % 3 === 0 ? 10 : 15,
            borderRadius: i % 4 === 0 ? '50%' : 2,
            ['--anv-d' as string]: `${5 + ((i * 7) % 30) / 10}s`,
            ['--anv-atraso' as string]: `${((i * 13) % 50) / 10}s`,
            ['--anv-dx' as string]: `${((i % 5) - 2) * 18}px`,
          }}
        />
      ))}
      {/* Balões só no espaço livre do meio do banner (no celular ficam escondidos), longe do título e dos números. */}
      {[
        { l: '36%', c: '#E8621A', t: 58, d: 6.5, a: 0 },
        { l: '45%', c: '#60A5FA', t: 46, d: 7.5, a: 1.2 },
        { l: '54%', c: '#FACC15', t: 52, d: 7, a: 0.6 },
        { l: '62%', c: '#FF8C42', t: 42, d: 6, a: 1.8 },
      ].map((b, i) => (
        <span key={i} className="anv-balao hidden lg:block" style={{ left: b.l, ['--anv-d' as string]: `${b.d}s`, ['--anv-atraso' as string]: `${b.a}s` }}>
          <svg width={b.t * 0.78} height={b.t * 1.6} viewBox="0 0 40 82" fill="none">
            <ellipse cx="20" cy="26" rx="18" ry="24" fill={b.c} opacity="0.92" />
            <ellipse cx="13" cy="16" rx="5" ry="8" fill="#fff" opacity="0.35" />
            <path d="M20 50 L16 56 L24 56 Z" fill={b.c} opacity="0.92" />
            <path d="M20 56 C 14 64, 26 70, 20 80" stroke="#ffffff" strokeOpacity="0.7" strokeWidth="1.4" fill="none" />
          </svg>
        </span>
      ))}
    </div>
  );
}

function Cartao({ a, hoje, indice, quando }: { a: Aniversariante; hoje: boolean; indice: number; quando?: string }) {
  return (
    <li
      className={`anv-card relative flex items-center gap-3 rounded-2xl border bg-white p-3 ${hoje ? 'anv-hoje border-conecta-accent bg-gradient-to-br from-orange-50 to-white' : 'border-conecta-primary/10'}`}
      style={{ animationDelay: `${Math.min(indice, 14) * 45}ms` }}
    >
      <div className="relative shrink-0">
        <div className="grid h-14 w-14 place-items-center rounded-full font-display text-lg font-extrabold text-white" style={{ background: corDe(a.chapa) }}>
          {iniciais(a.nome)}
        </div>
        <div className={`absolute -bottom-1 -right-1 grid min-w-[26px] place-items-center rounded-full border-2 border-white px-1 py-0.5 text-[11px] font-display font-extrabold tabular-nums text-white ${hoje ? 'bg-conecta-accent' : 'bg-conecta-primary'}`}>
          {a.dia}
        </div>
      </div>
      <div className="min-w-0 flex-1">
        <div className="truncate font-display text-[15px] font-extrabold text-conecta-primary" title={a.nome}>{nomeCurto(a.nome)}</div>
        <div className="truncate text-[12px] text-conecta-muted" title={a.funcao}>{a.funcao}</div>
        {a.secao && <div className="truncate text-[11px] text-conecta-muted/80" title={a.secao}>{a.secao}</div>}
        {quando && <div className="mt-0.5 text-[11px] font-display font-semibold text-conecta-accent">{quando}</div>}
      </div>
      {hoje && (
        <div className="shrink-0 text-center text-conecta-accent">
          <Cake className="mx-auto h-5 w-5" />
          <div className="mt-0.5 text-[9px] font-display font-bold uppercase tracking-[0.12em]">Hoje!</div>
        </div>
      )}
    </li>
  );
}

/** Mural de aniversariantes do mês, por filial. */
export function MuralAniversariantes({
  itens, mes, mesAtual, diaHoje, semData, mostrarSemData, periodo, titulo, subtitulo, datas,
}: {
  itens: Aniversariante[];
  mes: number;
  mesAtual: number;
  diaHoje: number;
  semData: number;
  mostrarSemData: boolean;
  periodo: Periodo;
  titulo: string;
  subtitulo: string;
  /** "mês-dia" → data yyyy-mm-dd, só nos períodos hoje/semana/7 dias (para mostrar o dia da semana) */
  datas: Record<string, string>;
}) {
  const router = useRouter();
  const [filial, setFilial] = useState('');
  const [secao, setSecao] = useState('');
  const [busca, setBusca] = useState('');

  const filiais = useMemo(
    () => Array.from(new Map(itens.map((i) => [i.filial, i.filialNome])).entries()).sort((a, b) => Number(a[0]) - Number(b[0])),
    [itens],
  );
  const secoes = useMemo(() => Array.from(new Set(itens.map((i) => i.secao).filter((s): s is string => !!s))).sort((a, b) => a.localeCompare(b, 'pt-BR')), [itens]);

  const visiveis = useMemo(() => {
    const q = busca.trim().toLowerCase();
    return itens.filter((i) => (!filial || i.filial === filial) && (!secao || i.secao === secao) && (!q || i.nome.toLowerCase().includes(q)));
  }, [itens, filial, secao, busca]);

  const porFilial = useMemo(() => {
    const m = new Map<string, { nome: string; lista: Aniversariante[] }>();
    for (const i of visiveis) {
      const g = m.get(i.filial) ?? { nome: i.filialNome, lista: [] };
      g.lista.push(i);
      m.set(i.filial, g);
    }
    return Array.from(m.entries()).sort((a, b) => Number(a[0]) - Number(b[0]));
  }, [visiveis]);

  const emMes = periodo === 'mes';
  const ehHoje = (a: Aniversariante) => a.mes === mesAtual && a.dia === diaHoje;
  const doDia = visiveis.filter(ehHoje);
  const proximos = emMes && mes === mesAtual ? visiveis.filter((i) => i.dia > diaHoje).length : 0;
  // Nos períodos curtos o cartão mostra o dia da semana ("ter · 02/12").
  const quandoDe = (a: Aniversariante): string | undefined => {
    const d = datas[`${a.mes}-${a.dia}`];
    if (emMes || !d) return undefined;
    const dia = DIAS_SEMANA_CURTO[new Date(`${d}T00:00:00Z`).getUTCDay()];
    return `${dia} · ${String(a.dia).padStart(2, '0')}/${String(a.mes).padStart(2, '0')}`;
  };
  const linkCartaz = `/aniversariantes/cartaz?mes=${emMes ? mes : mesAtual}${filial ? `&filial=${filial}` : ''}`;

  return (
    <div className="space-y-5">
      {/* Banner */}
      <div className="relative overflow-hidden rounded-2xl p-6 text-white sm:p-8" style={{ background: 'linear-gradient(120deg, #0D2B6B 0%, #1a3f94 55%, #E8621A 130%)' }}>
        <Enfeites />
        <div className="relative z-10 flex flex-wrap items-center gap-4">
          <div className="grid h-14 w-14 place-items-center rounded-2xl bg-white/15 backdrop-blur"><PartyPopper className="h-8 w-8" /></div>
          <div className="min-w-0">
            <p className="font-display text-[10px] uppercase tracking-[0.4em] text-orange-200">{emMes ? 'Mural de aniversariantes' : 'Aniversariantes'}</p>
            <h2 className="font-display text-3xl font-extrabold leading-tight sm:text-4xl">{titulo}</h2>
            {!emMes && <p className="mt-0.5 text-sm text-white/85">{subtitulo}</p>}
          </div>
          <div className="ml-auto flex flex-wrap gap-3">
            <div className="rounded-xl bg-white/15 px-4 py-2 text-center backdrop-blur">
              <div className="font-display text-3xl font-extrabold tabular-nums leading-none">{visiveis.length}</div>
              <div className="mt-1 text-[10px] font-display uppercase tracking-[0.16em] text-white/80">{visiveis.length === 1 ? 'aniversariante' : 'aniversariantes'}</div>
            </div>
            {(emMes ? mes === mesAtual : periodo !== 'hoje') && (
              <div className="rounded-xl bg-white/15 px-4 py-2 text-center backdrop-blur">
                <div className="font-display text-3xl font-extrabold tabular-nums leading-none">{doDia.length}</div>
                <div className="mt-1 text-[10px] font-display uppercase tracking-[0.16em] text-white/80">hoje</div>
              </div>
            )}
            {emMes && mes === mesAtual && (
              <div className="rounded-xl bg-white/15 px-4 py-2 text-center backdrop-blur">
                <div className="font-display text-3xl font-extrabold tabular-nums leading-none">{proximos}</div>
                <div className="mt-1 text-[10px] font-display uppercase tracking-[0.16em] text-white/80">ainda vêm</div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Filtros */}
      <ConectaCard>
        <PainelFiltros
          campos={[
            { id: 'periodo', rotulo: 'Período', valor: periodo, semTodos: true, opcoes: PERIODOS.map((p) => ({ valor: p.valor, rotulo: p.rotulo })), onChange: (v) => router.push(v === 'mes' ? `/aniversariantes?mes=${mes}` : `/aniversariantes?periodo=${v}`) },
            { id: 'mes', rotulo: 'Mês', valor: String(emMes ? mes : mesAtual), semTodos: true, desabilitado: !emMes, opcoes: MESES.map((n, i) => ({ valor: String(i + 1), rotulo: n })), onChange: (v) => router.push(`/aniversariantes?mes=${v}`) },
            { id: 'filial', rotulo: 'Filial', valor: filial, opcoes: filiais.map(([cod, nome]) => ({ valor: cod, rotulo: `${cod} — ${nome}` })), onChange: setFilial },
            { id: 'secao', rotulo: 'Seção', valor: secao, opcoes: secoes.map((s) => ({ valor: s })), onChange: setSecao },
          ]}
          busca={busca}
          onBusca={setBusca}
          placeholderBusca="Buscar por nome"
          onLimpar={() => { setFilial(''); setSecao(''); setBusca(''); }}
        />
      </ConectaCard>

      <div className="flex flex-wrap items-center justify-end gap-3">
        <Link href={linkCartaz} className="inline-flex items-center gap-2 rounded-lg bg-conecta-accent px-4 py-2.5 text-[12px] font-display font-semibold uppercase tracking-[0.12em] text-white hover:brightness-110">
          <Printer className="h-4 w-4" /> Cartaz para imprimir
        </Link>
      </div>

      {/* Hoje */}
      {doDia.length > 0 && periodo !== 'hoje' && (
        <section aria-label="Aniversariantes de hoje" className="rounded-2xl border border-conecta-accent/40 bg-gradient-to-br from-orange-50 via-white to-orange-50 p-4 sm:p-5">
          <div className="mb-3 flex items-center gap-2 font-display text-[12px] font-extrabold uppercase tracking-[0.2em] text-conecta-accent">
            <Sparkles className="anv-cintilar h-4 w-4" /> Parabéns a quem faz aniversário hoje!
          </div>
          <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
            {doDia.map((a, i) => <Cartao key={a.chapa} a={a} hoje indice={i} quando={quandoDe(a)} />)}
          </ul>
        </section>
      )}

      {/* Por filial */}
      {porFilial.length === 0 ? (
        <ConectaCard>
          <div className="py-12 text-center text-conecta-muted">
            <Gift className="mx-auto mb-3 h-10 w-10 text-conecta-accent/60" />
            <p className="text-sm">Nenhum aniversariante {emMes ? `em ${nomeDoMes(mes)}` : periodo === 'hoje' ? 'hoje' : 'neste período'} com esses filtros.</p>
          </div>
        </ConectaCard>
      ) : (
        <div className="space-y-5">
          {porFilial.map(([cod, g]) => (
            <ConectaCard key={cod} noPadding>
              <div className="flex items-center justify-between gap-3 border-b border-conecta-primary/10 bg-conecta-primary/5 px-4 py-3 sm:px-5">
                <SectionHeader label={`Filial ${cod} — ${g.nome}`} icon={Building2} />
                <span className="grid h-9 min-w-[36px] place-items-center rounded-full bg-conecta-accent px-2 font-display text-base font-extrabold tabular-nums text-white">{g.lista.length}</span>
              </div>
              <ul className="grid grid-cols-1 gap-3 p-4 sm:grid-cols-2 sm:p-5 xl:grid-cols-3 2xl:grid-cols-4">
                {g.lista.map((a, i) => <Cartao key={a.chapa} a={a} hoje={ehHoje(a)} indice={i} quando={quandoDe(a)} />)}
              </ul>
            </ConectaCard>
          ))}
        </div>
      )}

      {mostrarSemData && semData > 0 && (
        <p className="text-center text-[12px] text-conecta-muted">
          {semData} {semData === 1 ? 'colaborador ativo está' : 'colaboradores ativos estão'} sem data de nascimento no QLP e não {semData === 1 ? 'aparece' : 'aparecem'} no mural. Importe o Quadro 1.12 em QLP › Importar para completar.
        </p>
      )}
    </div>
  );
}
