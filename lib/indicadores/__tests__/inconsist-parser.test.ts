import { describe, it, expect } from 'vitest';
import * as XLSX from 'xlsx';
import { parseInconsistWorkbook, parseExcelDate } from '../inconsist-parser';

function wb(rows: unknown[][]): XLSX.WorkBook {
  const w = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(w, XLSX.utils.aoa_to_sheet(rows), 'Sheet');
  return w;
}

describe('parseInconsistWorkbook', () => {
  const linha = ['SP', 'PERLOG', '713', 71300001, 'FULANO DA SILVA', 'AJUDANTE', 'SEPARACAO (OPERACAO)', 'MARCACAO FORA DO LIMITE', '12/12/2026 00:00:00', 'A'];

  it('lê o formato antigo (sem DATAADMISSAO)', () => {
    const { rows, warnings } = parseInconsistWorkbook(wb([
      ['REGIONAL', 'BANDEIRA', 'CODFILIAL', 'CHAPA', 'NOME', 'FUNCAO', 'DESC_SECAO', 'TIPO', 'DATA', 'CODSITUACAO', 'TOTAL GERAL'],
      linha,
    ]));
    expect(warnings).toEqual([]);
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({ codfilial: '713', chapa: '71300001', tipo: 'MARCACAO FORA DO LIMITE', dataOcorrencia: '2026-12-12', codsituacao: 'A' });
  });

  it('lê o formato novo, com DATAADMISSAO entre a seção e o tipo', () => {
    const { rows } = parseInconsistWorkbook(wb([
      ['REGIONAL', 'BANDEIRA', 'CODFILIAL', 'CHAPA', 'NOME', 'FUNCAO', 'DESC_SECAO', 'DATAADMISSAO', 'TIPO', 'DATA', 'CODSITUACAO', 'TOTAL GERAL'],
      ['SP', 'PERLOG', '713', 71300001, 'FULANO DA SILVA', 'AJUDANTE', 'SEPARACAO (OPERACAO)', '01/03/2024 00:00:00', 'MARCACAO FORA DO LIMITE', '12/12/2026 00:00:00', 'A'],
    ]));
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({ tipo: 'MARCACAO FORA DO LIMITE', dataOcorrencia: '2026-12-12', funcao: 'AJUDANTE', secao: 'SEPARACAO (OPERACAO)', codsituacao: 'A' });
  });

  it('aceita cabeçalho sem a coluna TOTAL GERAL e com acento/caixa diferente', () => {
    const { rows } = parseInconsistWorkbook(wb([
      ['regional', 'bandeira', 'codfilial', 'chapa', 'nome', 'função', 'desc_seção', 'tipo', 'data', 'codsituacao'],
      linha,
    ]));
    expect(rows).toHaveLength(1);
    expect(rows[0]!.chapa).toBe('71300001');
  });

  it('avisa quais colunas obrigatórias faltam', () => {
    expect(() => parseInconsistWorkbook(wb([['REGIONAL', 'NOME'], ['SP', 'X']]))).toThrow(/CODFILIAL, CHAPA, TIPO/);
  });
});

describe('parseExcelDate', () => {
  it('aceita dd/mm/aaaa com hora', () => {
    expect(parseExcelDate('03/11/2026 00:00:00')).toBe('2026-11-03');
    expect(parseExcelDate('03/11/2026')).toBe('2026-11-03');
    expect(parseExcelDate('2026-11-03')).toBe('2026-11-03');
  });
});
