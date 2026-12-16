'use client';

import { useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Upload, CheckCircle2, Loader2 } from 'lucide-react';
import * as XLSX from 'xlsx';
import { ConectaCard, SectionHeader } from '@/components/ui/conecta-card';
import { dataDoNomeArquivo } from '@/lib/experiencia/parse';
import { parseApe } from '@/lib/experiencia/parse-ape';
import { concluirImportExp, descartarImportExp, enviarLoteExp, iniciarImportExp } from '@/actions/experiencia/importar';

const LOTE = 500;

type Resultado = { arquivo: string; ok: boolean; texto: string };

export function ExpImportar({ bases }: { bases: { etapa: string; dataRef: string; arquivo: string; por: string; em: string; total: number }[] }) {
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const [data, setData] = useState(() => new Date().toISOString().slice(0, 10));
  const [ocupado, setOcupado] = useState(false);
  const [atual, setAtual] = useState<string | null>(null);
  const [prog, setProg] = useState(0);
  const [resultados, setResultados] = useState<Resultado[]>([]);

  async function importarUm(file: File): Promise<Resultado> {
    let importId: string | null = null;
    try {
      const wb = XLSX.read(await file.arrayBuffer(), { type: 'array', cellDates: true });
      const { etapa, linhas, totalArquivo } = parseApe(wb);
      if (totalArquivo === 0) throw new Error('arquivo sem linhas');
      importId = await iniciarImportExp(file.name, data, etapa);
      for (let i = 0; i < linhas.length; i += LOTE) {
        await enviarLoteExp(importId, linhas.slice(i, i + LOTE));
        setProg(Math.min(100, Math.round(((i + LOTE) / linhas.length) * 100)));
      }
      await concluirImportExp(importId, linhas.length);
      return { arquivo: file.name, ok: true, texto: `${etapa} dias: ${linhas.length} colaboradores com avaliação pendente (PERLOG, ativos).` };
    } catch (e) {
      if (importId) await descartarImportExp(importId).catch(() => {});
      return { arquivo: file.name, ok: false, texto: e instanceof Error ? e.message : 'erro na importação' };
    }
  }

  async function processar(files: File[]) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(data)) { setResultados([{ arquivo: '', ok: false, texto: 'informe a data da extração' }]); return; }
    setOcupado(true); setResultados([]);
    const out: Resultado[] = [];
    for (const f of files) {
      setAtual(f.name); setProg(0);
      out.push(await importarUm(f));
      setResultados([...out]);
    }
    setAtual(null); setOcupado(false);
    router.refresh();
  }

  return (
    <div className="space-y-5 max-w-2xl">
      <ConectaCard>
        <SectionHeader label="Importar avaliações de experiência (APE)" icon={Upload} />
        <p className="mt-4 text-sm text-conecta-text">
          Envie o arquivo <strong>APE de 35 dias</strong> e/ou o <strong>APE de 70 dias</strong> (.xls/.xlsx) — pode selecionar os dois de uma vez.
          O sistema reconhece a etapa pelo arquivo, mantém só a bandeira <strong>PERLOG</strong> e colaboradores <strong>ativos</strong>, e guarda cada
          extração no histórico. Reimportar a <em>mesma etapa e data</em> substitui aquela base.
        </p>
        <label className="mt-4 flex items-center gap-2 text-sm">
          <span className="font-display text-[11px] uppercase tracking-wide text-conecta-muted font-semibold">Data da extração</span>
          <input type="date" value={data} onChange={(e) => setData(e.target.value)} className="rounded-lg border border-conecta-primary/15 px-3 py-1.5" />
        </label>
        <input
          ref={input}
          type="file"
          multiple
          accept=".xls,.xlsx,.xlsm"
          className="hidden"
          onChange={(e) => {
            const fs = Array.from(e.target.files ?? []);
            if (fs.length) {
              const sug = dataDoNomeArquivo(fs[0]!.name);
              if (sug && sug !== data) setData(sug);
              void processar(fs);
            }
            e.target.value = '';
          }}
        />
        <button
          type="button"
          disabled={ocupado}
          onClick={() => input.current?.click()}
          className="mt-4 inline-flex items-center gap-2 rounded-lg bg-conecta-accent text-white px-4 py-2.5 text-[12px] font-display font-semibold uppercase tracking-[0.14em] hover:brightness-110 disabled:opacity-60"
        >
          {ocupado ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}
          {ocupado ? 'Importando…' : 'Escolher arquivo(s)'}
        </button>
        <p className="mt-2 text-[11px] text-conecta-muted">
          Os arquivos APE não trazem a data da extração: confira o campo acima (o padrão é hoje).
        </p>

        {atual && (
          <div className="mt-4 rounded-lg border border-conecta-primary/15 bg-slate-50 p-3 text-sm flex items-center gap-2">
            <Loader2 className="h-4 w-4 animate-spin text-conecta-accent" />
            <span className="truncate">Importando {atual}…</span>
            <span className="ml-auto font-display font-bold tabular-nums">{prog}%</span>
          </div>
        )}
        {resultados.map((r, i) => (
          <div
            key={i}
            className={`mt-3 rounded-lg border p-3 text-sm flex items-start gap-2 ${r.ok ? 'border-emerald-200 bg-emerald-50 text-emerald-900' : 'border-rose-200 bg-rose-50 text-rose-900'}`}
          >
            {r.ok && <CheckCircle2 className="h-4 w-4 mt-0.5 shrink-0 text-emerald-600" />}
            <span><strong>{r.arquivo}</strong>{r.arquivo ? ' — ' : ''}{r.texto}</span>
          </div>
        ))}
      </ConectaCard>

      <ConectaCard>
        <SectionHeader label="Bases importadas" />
        {bases.length === 0 ? (
          <p className="mt-4 text-sm text-conecta-muted">Nenhuma importação ainda.</p>
        ) : (
          <ul className="mt-4 divide-y divide-conecta-primary/8 text-sm">
            {bases.map((w) => (
              <li key={w.etapa + w.dataRef} className="py-2 flex flex-wrap items-center gap-3">
                <span className="rounded-full bg-conecta-primary/10 px-2.5 py-0.5 font-display text-[11px] font-bold text-conecta-primary">{w.etapa} dias</span>
                <span className="font-display font-bold text-conecta-primary w-24">{w.dataRef.split('-').reverse().join('/')}</span>
                <span className="tabular-nums">{w.total} pendentes</span>
                <span className="text-[11px] text-conecta-muted ml-auto">{w.arquivo} · {w.por} · {new Date(w.em).toLocaleString('pt-BR')}</span>
              </li>
            ))}
          </ul>
        )}
      </ConectaCard>
    </div>
  );
}
