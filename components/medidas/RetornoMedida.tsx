'use client';

import { useRef, useState, useTransition } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ExternalLink, FileText, Image as ImagemIcon, Loader2, Paperclip, Printer, Save, Trash2 } from 'lucide-react';
import { removerAnexoMedida, salvarOrientacoesMedida } from '@/actions/medidas';
import {
  ANEXO_MAX_BYTES, ANEXOS_MAX_POR_MEDIDA, ORIENTACOES_MAX, tamanhoLegivel,
  type SolicitacaoMedida,
} from '@/lib/medidas/tipos';

const TZ = 'America/Sao_Paulo';
const dataHora = (iso: string) => new Date(iso).toLocaleString('pt-BR', { timeZone: TZ, dateStyle: 'short', timeStyle: 'short' });
const rotulo = 'font-display text-[10px] uppercase tracking-[0.2em] text-conecta-muted font-semibold';
const btn = 'inline-flex min-h-11 items-center justify-center gap-1.5 rounded-lg px-3.5 py-2 text-[11px] font-display font-semibold uppercase tracking-[0.12em] disabled:opacity-50 sm:min-h-0';

/** Em celular/tablet o navegador não imprime documento dentro de página: ali só abrimos o arquivo (e o próprio visualizador imprime/compartilha). */
function ehTelaDeToque(): boolean {
  return typeof window !== 'undefined' && (window.matchMedia?.('(pointer: coarse)').matches || /Android|iPhone|iPad|iPod/i.test(navigator.userAgent));
}

/**
 * "Abrir e imprimir": baixa o documento, carrega num quadro invisível e já abre a janela de impressão.
 * Se o navegador não deixar (ou for celular), abre o documento numa nova aba como antes.
 */
async function abrirEImprimir(anexo: { id: string; mime: string }): Promise<void> {
  const abrirAba = () => { window.open(`/api/medidas/anexo/${anexo.id}`, '_blank', 'noopener'); };
  if (ehTelaDeToque()) return abrirAba();
  let url: string | null = null;
  let quadro: HTMLIFrameElement | null = null;
  const limpar = () => { setTimeout(() => { quadro?.remove(); if (url) URL.revokeObjectURL(url); }, 60_000); };
  try {
    const r = await fetch(`/api/medidas/anexo/${anexo.id}`, { credentials: 'same-origin' });
    if (!r.ok) return abrirAba();
    const blob = await r.blob();
    url = URL.createObjectURL(blob);
    quadro = document.createElement('iframe');
    quadro.setAttribute('aria-hidden', 'true');
    quadro.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0;visibility:hidden';
    const eImagem = anexo.mime.startsWith('image/');
    if (eImagem) {
      quadro.srcdoc = `<!doctype html><meta charset="utf-8"><style>@page{margin:10mm}html,body{margin:0}img{display:block;max-width:100%;max-height:100vh;margin:0 auto}</style><img src="${url}">`;
    } else {
      quadro.src = url;
    }
    await new Promise<void>((resolve, reject) => {
      const limite = setTimeout(() => reject(new Error('demorou')), 10_000);
      quadro!.onload = () => { clearTimeout(limite); resolve(); };
      quadro!.onerror = () => { clearTimeout(limite); reject(new Error('carregar')); };
      document.body.appendChild(quadro!);
    });
    // Imagem: espera decodificar. PDF: o visualizador precisa de um instante depois do load.
    if (eImagem) {
      const img = quadro.contentDocument?.querySelector('img');
      if (img && !img.complete) await new Promise<void>((res) => { img.onload = () => res(); img.onerror = () => res(); });
    } else {
      await new Promise((res) => setTimeout(res, 600));
    }
    quadro.contentWindow!.focus();
    quadro.contentWindow!.print();
    limpar();
  } catch {
    quadro?.remove();
    if (url) URL.revokeObjectURL(url);
    abrirAba();
  }
}

/**
 * Retorno da solicitação: observações com as orientações de aplicação e o documento da advertência/suspensão
 * (anexar, abrir e imprimir). Quem dá o retorno (Gente e Gestão e a filial) edita; os demais só leem e imprimem.
 */
export function RetornoMedida({ m, podeGerir }: { m: SolicitacaoMedida; podeGerir: boolean }) {
  const router = useRouter();
  const [pendente, iniciar] = useTransition();
  const [texto, setTexto] = useState(m.orientacoes ?? '');
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);
  const arquivoRef = useRef<HTMLInputElement>(null);
  const [imprimindoId, setImprimindoId] = useState<string | null>(null);

  async function imprimir(a: { id: string; mime: string }) {
    setImprimindoId(a.id);
    try { await abrirEImprimir(a); } finally { setImprimindoId(null); }
  }

  const editavel = podeGerir && m.status !== 'recusado';
  const semConteudo = m.anexos.length === 0 && !m.orientacoes;
  // Quem só acompanha não precisa ver um bloco vazio.
  if (!editavel && semConteudo) return null;
  const alterado = texto.trim() !== (m.orientacoes ?? '').trim();

  function salvar() {
    setErro(null); setAviso(null);
    iniciar(async () => {
      const r = await salvarOrientacoesMedida(m.id, texto);
      if (!r.ok) return setErro(r.erro);
      setAviso('Observações salvas.');
      router.refresh();
    });
  }

  function remover(id: string, nome: string) {
    if (!confirm(`Remover o documento “${nome}”?`)) return;
    setErro(null); setAviso(null);
    iniciar(async () => {
      const r = await removerAnexoMedida(id);
      if (!r.ok) return setErro(r.erro);
      router.refresh();
    });
  }

  async function anexar(arquivos: FileList | null) {
    setErro(null); setAviso(null);
    const lista = Array.from(arquivos ?? []);
    if (lista.length === 0) return;
    if (m.anexos.length + lista.length > ANEXOS_MAX_POR_MEDIDA) {
      setErro(`Máximo de ${ANEXOS_MAX_POR_MEDIDA} documentos por solicitação.`);
      if (arquivoRef.current) arquivoRef.current.value = '';
      return;
    }
    setEnviando(true);
    try {
      for (const f of lista) {
        if (f.size > ANEXO_MAX_BYTES) { setErro(`“${f.name}” passa de 4 MB. Reduza o arquivo e tente de novo.`); continue; }
        const fd = new FormData();
        fd.append('medidaId', m.id);
        fd.append('file', f);
        const r = await fetch('/api/medidas/anexo', { method: 'POST', body: fd });
        const j = await r.json().catch(() => ({}));
        if (!r.ok) { setErro(j.erro ?? 'Não foi possível anexar o documento.'); continue; }
        setAviso('Documento anexado.');
      }
      router.refresh();
    } catch {
      setErro('Falha de conexão ao enviar. Tente de novo.');
    } finally {
      setEnviando(false);
      if (arquivoRef.current) arquivoRef.current.value = '';
    }
  }

  return (
    <section className="space-y-3 rounded-lg border border-conecta-accent/30 bg-white p-3 sm:p-4" aria-label="Retorno da solicitação">
      <div className="flex flex-wrap items-center gap-2">
        <div className="font-display text-[11px] uppercase tracking-[0.2em] font-bold text-conecta-accent">Retorno da solicitação</div>
        {m.status !== 'recusado' && (
          <Link
            href={`/medidas/${m.id}/imprimir`}
            target="_blank"
            className="ml-auto inline-flex min-h-11 items-center gap-1.5 rounded-lg border border-conecta-primary/20 px-3 py-2 text-[11px] font-display font-semibold uppercase tracking-[0.12em] text-conecta-primary hover:bg-slate-50 sm:min-h-0 sm:py-1.5"
          >
            <Printer className="h-3.5 w-3.5" /> Imprimir ficha da medida
          </Link>
        )}
      </div>

      {/* Observações / orientações de aplicação */}
      <div>
        <label htmlFor={`orient-${m.id}`} className={rotulo}>Observações · orientações de aplicação</label>
        {editavel ? (
          <>
            <textarea
              id={`orient-${m.id}`}
              value={texto}
              onChange={(e) => { setTexto(e.target.value); setAviso(null); }}
              rows={4}
              maxLength={ORIENTACOES_MAX}
              placeholder="Ex.: aplicar com testemunhas, colher a assinatura do colaborador e devolver uma via ao Gente e Gestão."
              className="mt-1 w-full resize-y rounded-lg border border-conecta-primary/15 px-3 py-2 text-sm"
            />
            <div className="mt-1 flex flex-wrap items-center gap-3">
              <button type="button" disabled={pendente || !alterado} onClick={salvar} className={`${btn} w-full bg-conecta-primary text-white hover:brightness-110 sm:w-auto`}>
                {pendente ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Save className="h-3.5 w-3.5" />} Salvar observações
              </button>
              <span className="text-[11px] text-conecta-muted">{texto.length}/{ORIENTACOES_MAX}</span>
            </div>
            {m.orientacoes && m.orientacoesPor && m.orientacoesEm && (
              <p className="mt-1 text-[11px] text-conecta-muted">Última edição por {m.orientacoesPor} em {dataHora(m.orientacoesEm)}</p>
            )}
          </>
        ) : m.orientacoes ? (
          <>
            <p className="mt-1 whitespace-pre-wrap rounded-lg border border-conecta-primary/10 bg-slate-50 p-3 text-sm text-conecta-primary">{m.orientacoes}</p>
            {m.orientacoesPor && m.orientacoesEm && <p className="mt-1 text-[11px] text-conecta-muted">Por {m.orientacoesPor} em {dataHora(m.orientacoesEm)}</p>}
          </>
        ) : (
          <p className="mt-1 text-sm text-conecta-muted">Sem observações.</p>
        )}
      </div>

      {/* Documento da advertência / suspensão */}
      <div>
        <div className={rotulo}>Documento da {m.tipo === 'suspensao' ? 'suspensão' : 'advertência'}</div>
        {m.anexos.length > 0 ? (
          <ul className="mt-1 space-y-2">
            {m.anexos.map((a) => (
              <li key={a.id} className="flex flex-wrap items-center gap-x-3 gap-y-2 rounded-lg border border-conecta-primary/10 bg-slate-50 p-2.5">
                {a.mime === 'application/pdf' ? <FileText className="h-5 w-5 shrink-0 text-rose-600" /> : <ImagemIcon className="h-5 w-5 shrink-0 text-sky-600" />}
                <div className="min-w-0 flex-1 basis-40">
                  <div className="break-words text-sm font-semibold text-conecta-primary">{a.nome}</div>
                  <div className="text-[11px] text-conecta-muted">{tamanhoLegivel(a.tamanho)} · {a.enviadoPor} · {dataHora(a.criadoEm)}</div>
                </div>
                <div className="flex w-full items-center gap-2 sm:w-auto">
                  <button
                    type="button"
                    disabled={imprimindoId === a.id}
                    onClick={() => void imprimir(a)}
                    className={`${btn} flex-1 bg-conecta-accent text-white hover:brightness-110 sm:flex-none`}
                  >
                    {imprimindoId === a.id ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Printer className="h-3.5 w-3.5" />} Abrir e imprimir
                  </button>
                  <a
                    href={`/api/medidas/anexo/${a.id}`}
                    target="_blank"
                    rel="noopener"
                    aria-label={`Só abrir ${a.nome}`}
                    title="Só abrir o documento, sem imprimir"
                    className={`${btn} border border-conecta-primary/25 text-conecta-primary hover:bg-slate-50`}
                  >
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                  {editavel && (
                    <button type="button" disabled={pendente} onClick={() => remover(a.id, a.nome)} aria-label={`Remover ${a.nome}`} className={`${btn} border border-rose-300 text-rose-700 hover:bg-rose-50`}>
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-1 text-sm text-conecta-muted">Nenhum documento anexado.</p>
        )}

        {editavel && (
          <div className="mt-2">
            <input
              ref={arquivoRef}
              id={`arq-${m.id}`}
              type="file"
              accept="application/pdf,image/jpeg,image/png"
              multiple
              className="sr-only"
              onChange={(e) => void anexar(e.target.files)}
              disabled={enviando || m.anexos.length >= ANEXOS_MAX_POR_MEDIDA}
            />
            <label
              htmlFor={`arq-${m.id}`}
              className={`${btn} w-full cursor-pointer border border-conecta-primary/25 text-conecta-primary hover:bg-slate-50 sm:w-auto ${enviando || m.anexos.length >= ANEXOS_MAX_POR_MEDIDA ? 'pointer-events-none opacity-50' : ''}`}
            >
              {enviando ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Paperclip className="h-3.5 w-3.5" />} {enviando ? 'Enviando…' : 'Anexar documento'}
            </label>
            <p className="mt-1 text-[11px] text-conecta-muted">PDF, JPG ou PNG, até 4 MB cada (máx. {ANEXOS_MAX_POR_MEDIDA}).</p>
          </div>
        )}
      </div>

      {aviso && <div role="status" className="rounded-lg border border-emerald-200 bg-emerald-50 p-2 text-sm text-emerald-900">{aviso}</div>}
      {erro && <div role="alert" className="rounded-lg border border-rose-200 bg-rose-50 p-2 text-sm text-rose-900">{erro}</div>}
    </section>
  );
}
