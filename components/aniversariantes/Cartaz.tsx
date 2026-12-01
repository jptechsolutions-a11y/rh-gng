import { PartyPopper } from 'lucide-react';
import { colunasDoCartaz, nomeCurto, nomeDoMes, type Aniversariante } from '@/lib/aniversariantes/tipos';

const CONFETES = ['#E8621A', '#FF8C42', '#60A5FA', '#FACC15', '#22C55E', '#EC4899'];
const CORES_DIA = ['#0D2B6B', '#E8621A', '#1D4ED8', '#0F766E', '#7C3AED', '#BE185D'];

/** Confete e balões do topo do cartaz. Posições fixas: o servidor e o navegador desenham igual, e no papel ficam parados. */
function Decoracao() {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
      {Array.from({ length: 26 }).map((_, i) => (
        <span
          key={i}
          className="cartaz-confete"
          style={{
            left: `${(i * 37 + 9) % 98}%`,
            top: `${(i * 53 + 7) % 86}%`,
            width: `${i % 3 === 0 ? 0.7 : 1}cqw`,
            height: `${i % 3 === 0 ? 1.3 : 1.8}cqw`,
            borderRadius: i % 4 === 0 ? '50%' : 2,
            background: CONFETES[i % CONFETES.length],
            opacity: 0.75,
            ['--anv-r' as string]: `${(i * 47) % 180}deg`,
            ['--anv-d' as string]: `${3.5 + ((i * 7) % 25) / 10}s`,
            ['--anv-atraso' as string]: `${((i * 13) % 40) / 10}s`,
            ['--anv-dx' as string]: `${((i % 5) - 2) * 1.2}cqw`,
          }}
        />
      ))}
      {[
        { l: '73%', c: '#E8621A', t: 7.5, d: 6.5, a: 0 },
        { l: '82%', c: '#60A5FA', t: 6, d: 7.5, a: 1.2 },
        { l: '90%', c: '#FACC15', t: 7, d: 7, a: 0.6 },
      ].map((b, i) => (
        <span key={i} className="anv-balao" style={{ left: b.l, bottom: '-3cqw', ['--anv-d' as string]: `${b.d}s`, ['--anv-atraso' as string]: `${b.a}s` }}>
          <svg style={{ width: `${b.t * 0.78}cqw`, height: `${b.t * 1.6}cqw` }} viewBox="0 0 40 82" fill="none">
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

/** Uma folha A4 com os aniversariantes de uma filial no mês. */
export function Cartaz({ mes, filial, filialNome, lista }: { mes: number; filial: string; filialNome: string; lista: Aniversariante[] }) {
  const cols = colunasDoCartaz(lista.length);
  // Tamanhos (em % da largura da folha) conforme as colunas: mais gente → letra menor, para caber numa folha.
  const poucos = lista.length <= 6;
  const t = poucos
    ? { bola: 9, dia: 4.2, nome: 4.2, cargo: 2.3, gap: 3.6 }
    : cols === 2 ? { bola: 6, dia: 2.8, nome: 2.9, cargo: 1.7, gap: 2.2 }
    : cols === 3 ? { bola: 5, dia: 2.4, nome: 2.3, cargo: 1.45, gap: 1.7 }
    : { bola: 4.2, dia: 2, nome: 1.9, cargo: 1.25, gap: 1.3 };
  return (
    <section className="cartaz" aria-label={`Aniversariantes de ${nomeDoMes(mes)} — filial ${filial}`}>
      <div className="relative overflow-hidden text-white" style={{ background: 'linear-gradient(120deg, #0D2B6B 0%, #1a3f94 58%, #E8621A 140%)', padding: '5cqw 6cqw 4.5cqw', borderRadius: 'inherit', borderBottomLeftRadius: 0, borderBottomRightRadius: 0 }}>
        <Decoracao />
        <div className="relative z-10 flex items-center" style={{ gap: '3cqw' }}>
          <div className="grid place-items-center rounded-2xl bg-white/15" style={{ width: '11cqw', height: '11cqw' }}>
            <PartyPopper style={{ width: '6.5cqw', height: '6.5cqw' }} />
          </div>
          <div className="min-w-0">
            <p className="font-display uppercase text-orange-200" style={{ fontSize: '1.5cqw', letterSpacing: '0.4em' }}>Aniversariantes do mês</p>
            <h2 className="font-display font-extrabold leading-none" style={{ fontSize: '10cqw', textShadow: '0 0.3cqw 1cqw rgba(13,43,107,0.45)' }}>{nomeDoMes(mes)}</h2>
          </div>
          <div className="ml-auto rounded-xl bg-white/15 text-center" style={{ padding: '1.5cqw 3cqw' }}>
            <div className="font-display font-extrabold leading-none tabular-nums" style={{ fontSize: '6cqw' }}>{lista.length}</div>
            <div className="font-display uppercase text-white/85" style={{ fontSize: '1.3cqw', letterSpacing: '0.16em', marginTop: '0.6cqw' }}>{lista.length === 1 ? 'aniversariante' : 'aniversariantes'}</div>
          </div>
        </div>
        <p className="relative z-10 font-display font-bold" style={{ marginTop: '2.6cqw', fontSize: '3.2cqw' }}>Filial {filial} — {filialNome}</p>
      </div>

      <div className={`flex-1 ${poucos ? 'flex items-center' : ''}`} style={{ padding: '4cqw 5cqw 2cqw' }}>
        <ul style={{ columnCount: cols, columnGap: '3cqw', listStyle: 'none', margin: 0, padding: 0, width: '100%' }}>
          {lista.map((a, i) => (
            <li key={a.chapa} className="flex items-center" style={{ breakInside: 'avoid', marginBottom: `${t.gap}cqw`, gap: '1.6cqw' }}>
              <span className="grid shrink-0 place-items-center rounded-full font-display font-extrabold text-white" style={{ width: `${t.bola}cqw`, height: `${t.bola}cqw`, fontSize: `${t.dia}cqw`, background: CORES_DIA[i % CORES_DIA.length] }}>
                {a.dia}
              </span>
              <span className="min-w-0">
                <span className="block break-words font-display font-extrabold leading-tight text-conecta-primary" style={{ fontSize: `${t.nome}cqw` }}>{nomeCurto(a.nome)}</span>
                <span className="block truncate text-conecta-muted" style={{ fontSize: `${t.cargo}cqw` }}>{a.funcao}</span>
              </span>
            </li>
          ))}
        </ul>
      </div>

      <footer className="text-center" style={{ padding: '1.5cqw 5cqw 3.2cqw' }}>
        <p className="font-display font-extrabold text-conecta-accent" style={{ fontSize: '2.6cqw' }}>Parabéns e muitas felicidades!</p>
        <p className="font-display uppercase text-conecta-muted" style={{ fontSize: '1.2cqw', letterSpacing: '0.3em', marginTop: '0.8cqw' }}>Conecta G&amp;G · Perlog · Gente e Gestão</p>
      </footer>
    </section>
  );
}
