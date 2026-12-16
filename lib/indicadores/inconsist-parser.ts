import * as XLSX from 'xlsx';
import {
  INCONSIST_HEADER_OBRIGATORIO, InconsistRowSchema,
  type InconsistParseResult, type InconsistRow,
} from './inconsist-validators';

function normalizeChapa(v: unknown): string {
  if (typeof v === 'number' && Number.isFinite(v)) {
    return String(Math.trunc(v)).padStart(8, '0');
  }
  return String(v ?? '').trim();
}

function normalizeCodfilial(v: unknown): string {
  if (v == null) return '';
  return String(v).trim();
}

// Excel serial date → 'YYYY-MM-DD' (UTC). Excel epoch = 1899-12-30.
export function parseExcelDate(v: unknown): string | null {
  if (v == null || v === '') return null;
  if (typeof v === 'number' && Number.isFinite(v)) {
    const ms = Date.UTC(1899, 11, 30) + Math.trunc(v) * 86400000;
    const d = new Date(ms);
    const y = d.getUTCFullYear();
    const m = String(d.getUTCMonth() + 1).padStart(2, '0');
    const dd = String(d.getUTCDate()).padStart(2, '0');
    return `${y}-${m}-${dd}`;
  }
  if (typeof v === 'string') {
    const s = v.trim();
    let m = s.match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (m) return s;
    // dd/mm/aaaa, com ou sem hora ("03/11/2026 00:00:00")
    m = s.match(/^(\d{2})\/(\d{2})\/(\d{4})(?:\s.*)?$/);
    if (m) return `${m[3]}-${m[2]}-${m[1]}`;
    m = s.match(/^(\d{4})-(\d{2})-(\d{2})[T\s]/);
    if (m) return `${m[1]}-${m[2]}-${m[3]}`;
  }
  return null;
}

export function parseInconsistWorkbook(wb: XLSX.WorkBook): InconsistParseResult {
  const sheetName = wb.SheetNames[0];
  if (!sheetName) throw new Error('Planilha vazia');
  const ws = wb.Sheets[sheetName];
  if (!ws) throw new Error('Planilha vazia');
  const rows = XLSX.utils.sheet_to_json<unknown[]>(ws, { header: 1, defval: null });
  if (rows.length === 0) throw new Error('Planilha sem linhas');

  // Lê as colunas pelo NOME do cabeçalho (qualquer ordem; colunas a mais são ignoradas).
  const norm = (c: unknown) => String(c ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim().toUpperCase();
  const header = (rows[0] as unknown[]).map(norm);
  const col = (nome: string) => header.indexOf(nome);
  const faltam = INCONSIST_HEADER_OBRIGATORIO.filter((h) => col(h) < 0);
  if (faltam.length) {
    throw new Error(`Colunas obrigatórias não encontradas: ${faltam.join(', ')}. Colunas do arquivo: ${header.filter(Boolean).join(', ')}`);
  }
  const iRegional = col('REGIONAL'), iBandeira = col('BANDEIRA'), iCodfilial = col('CODFILIAL'), iChapa = col('CHAPA');
  const iNome = col('NOME'), iFuncao = col('FUNCAO'), iSecao = col('DESC_SECAO'), iTipo = col('TIPO');
  const iData = col('DATA'), iSit = col('CODSITUACAO');
  const at = (r: unknown[], i: number) => (i < 0 ? null : (r[i] ?? null));

  const out: InconsistRow[] = [];
  const warnings: InconsistParseResult['warnings'] = [];

  for (let i = 1; i < rows.length; i++) {
    const r = rows[i] as unknown[];
    const chapa = normalizeChapa(at(r, iChapa));
    const nome  = String(at(r, iNome) ?? '').trim();
    const tipo  = String(at(r, iTipo) ?? '').trim();
    if (!chapa || !nome || !tipo) continue;

    const dataOcorrencia = parseExcelDate(at(r, iData));

    const txtNull = (v: unknown) => (v == null || String(v).trim() === '' ? null : String(v));
    const row: InconsistRow = {
      regional:  txtNull(at(r, iRegional)),
      bandeira:  txtNull(at(r, iBandeira)),
      codfilial: normalizeCodfilial(at(r, iCodfilial)),
      chapa,
      nome,
      funcao:    txtNull(at(r, iFuncao)),
      secao:     txtNull(at(r, iSecao)),
      tipo,
      dataOcorrencia,
      codsituacao: txtNull(at(r, iSit)),
    };

    const parsed = InconsistRowSchema.safeParse(row);
    if (!parsed.success) {
      warnings.push({ linha: i + 1, motivo: parsed.error.issues[0]?.message ?? 'inválido' });
      continue;
    }
    out.push(parsed.data);
  }

  return { rows: out, warnings };
}
