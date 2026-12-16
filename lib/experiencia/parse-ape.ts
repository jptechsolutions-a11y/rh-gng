import * as XLSX from 'xlsx';
import { normalizarCodigoFilial } from '@/lib/vagas/normalizar-codigo-filial';
import { dataIso, norm, txt } from './parse';
import type { ExpApeInput, ExpEtapa } from './tipos';

export interface ResultadoApe {
  etapa: ExpEtapa;
  linhas: ExpApeInput[];
  /** linhas lidas do arquivo (antes dos filtros e da deduplicação) */
  totalArquivo: number;
  /** descartadas por não serem da bandeira PERLOG */
  outraBandeira: number;
  /** descartadas por o colaborador não estar ativo (CODSITUACAO ≠ A) */
  inativos: number;
}

/**
 * Lê um arquivo APE de avaliação de experiência. O arquivo é de uma etapa só: a coluna DATA_LIMITE30 indica 35 dias
 * e DATA_LIMITE70 indica 70 dias. Não há chapa: o colaborador é identificado por filial + nome.
 * Mantém só PERLOG + ativos (CODSITUACAO = A) com avaliação ainda sem data de conclusão. Cada colaborador
 * aparece 1 ou 2 vezes (a 2ª linha é a autoavaliação, com o mesmo prazo): vira uma pendência só.
 */
export function parseApe(wb: XLSX.WorkBook): ResultadoApe {
  const aba = wb.SheetNames.find((n) => {
    const ws = wb.Sheets[n];
    if (!ws) return false;
    const h = (XLSX.utils.sheet_to_json<unknown[]>(ws, { header: 1, defval: null, raw: true, range: 'A1:Z1' })[0] ?? []).map(norm);
    return h.includes('NOME_AVALIADO') && h.some((x) => x.startsWith('DATA_LIMITE'));
  });
  if (!aba) throw new Error('Não encontrei as colunas NOME_AVALIADO e DATA_LIMITE30/70 — esse não parece um arquivo APE de 35 ou 70 dias');

  const rows = XLSX.utils.sheet_to_json<unknown[]>(wb.Sheets[aba]!, { header: 1, defval: null, raw: true });
  const idx = new Map<string, number>();
  (rows[0] as unknown[]).forEach((h, i) => { const k = norm(h); if (k && !idx.has(k)) idx.set(k, i); });

  const colPrazo = Array.from(idx.keys()).find((k) => k.startsWith('DATA_LIMITE'))!;
  const dias = colPrazo.replace(/\D/g, '');
  const etapa: ExpEtapa | null = dias === '30' ? '35' : dias === '70' ? '70' : null;
  if (!etapa) throw new Error(`Etapa não reconhecida (${colPrazo}). Esperado DATA_LIMITE30 (35 dias) ou DATA_LIMITE70 (70 dias)`);

  const need = ['CODFILIAL', 'NOME_AVALIADO'];
  const falta = need.filter((n) => !idx.has(n));
  if (falta.length) throw new Error(`Colunas não encontradas no arquivo: ${falta.join(', ')}`);
  const c = (r: unknown[], n: string) => { const i = idx.get(n); return i == null ? null : r[i]; };

  let total = 0, outraBandeira = 0, inativos = 0;
  const porPessoa = new Map<string, ExpApeInput>();
  for (let i = 1; i < rows.length; i++) {
    const r = rows[i] as unknown[];
    const nome = txt(c(r, 'NOME_AVALIADO'));
    if (!r || !nome) continue;
    total++;
    // BANDEIRA ausente no arquivo = não filtra; presente = só PERLOG.
    if (idx.has('BANDEIRA') && norm(c(r, 'BANDEIRA')) !== 'PERLOG') { outraBandeira++; continue; }
    const sit = norm(c(r, 'CODSITUACAO'));
    if (sit && sit !== 'A') { inativos++; continue; }
    if (txt(c(r, 'DATA_CONCLUSAO'))) continue; // já avaliada
    const prazo = dataIso(c(r, colPrazo));
    const filialRaw = txt(c(r, 'CODFILIAL'))?.replace(/\.0+$/, '');
    if (!prazo || !filialRaw) continue;
    const filialCodigo = normalizarCodigoFilial(filialRaw);
    const chave = `${filialCodigo}|${norm(nome)}`;
    const avaliador = txt(c(r, 'NOME_AVALIADOR_FINAL'));
    const gestor = txt(c(r, 'NOME_GESTOR'));
    const atual = porPessoa.get(chave);
    if (!atual) {
      porPessoa.set(chave, {
        filialCodigo, nome,
        funcao: txt(c(r, 'FUNCAO')), secao: txt(c(r, 'DESC_SECAO')),
        gestor,
        // a autoavaliação (avaliador = o próprio colaborador) não serve como avaliador
        avaliadorFinal: avaliador && norm(avaliador) !== norm(nome) ? avaliador : null,
        dtAdmissao: dataIso(c(r, 'DATAADMISSAO')),
        prazo,
      });
      continue;
    }
    // Linha repetida do mesmo colaborador: completa o que faltar e fica com o prazo mais antigo.
    atual.gestor ??= gestor;
    if (!atual.avaliadorFinal && avaliador && norm(avaliador) !== norm(nome)) atual.avaliadorFinal = avaliador;
    if (prazo < atual.prazo) atual.prazo = prazo;
  }

  const linhas = Array.from(porPessoa.values()).sort((a, b) => a.prazo.localeCompare(b.prazo) || a.nome.localeCompare(b.nome));
  return { etapa, linhas, totalArquivo: total, outraBandeira, inativos };
}
