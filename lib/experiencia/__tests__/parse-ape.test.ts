import { describe, expect, it } from 'vitest';
import * as XLSX from 'xlsx';
import { parseApe } from '../parse-ape';

const CAB35 = ['BANDEIRA', 'CODFILIAL', 'NOME_AVALIADO', 'FUNCAO', 'DESC_SECAO', 'NOME_AVALIADOR_FINAL', 'NOME_GESTOR', 'DATAADMISSAO', 'DATA_LIMITE30', 'STATUS_30', 'DATA_CONCLUSAO', 'CODSITUACAO', 'Total Geral'];
const wbDe = (cab: string[], linhas: unknown[][]) => {
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet([cab, ...linhas]), 'Sheet');
  return wb;
};
const L = (o: Partial<Record<string, unknown>>): unknown[] => {
  const base: Record<string, unknown> = {
    BANDEIRA: 'PERLOG', CODFILIAL: 264, NOME_AVALIADO: 'ANA SOUZA', FUNCAO: 'AUXILIAR', DESC_SECAO: 'SEPARACAO',
    NOME_AVALIADOR_FINAL: null, NOME_GESTOR: 'JOAO LIMA', DATAADMISSAO: '10/11/2026 00:00:00',
    DATA_LIMITE30: '15/12/2026 00:00:00', STATUS_30: '1 - AGUARDANDO', DATA_CONCLUSAO: null, CODSITUACAO: 'A', 'Total Geral': null, ...o,
  };
  return CAB35.map((h) => base[h] ?? null);
};

describe('parseApe', () => {
  it('detecta a etapa 35 pela coluna DATA_LIMITE30 e lê os campos', () => {
    const r = parseApe(wbDe(CAB35, [L({})]));
    expect(r.etapa).toBe('35');
    expect(r.linhas).toEqual([
      { filialCodigo: '264', nome: 'ANA SOUZA', funcao: 'AUXILIAR', secao: 'SEPARACAO', gestor: 'JOAO LIMA', avaliadorFinal: null, dtAdmissao: '2026-11-10', prazo: '2026-12-15' },
    ]);
  });

  it('detecta a etapa 70 pela coluna DATA_LIMITE70', () => {
    const cab = CAB35.map((h) => (h === 'DATA_LIMITE30' ? 'DATA_LIMITE70' : h === 'STATUS_30' ? 'STATUS_70' : h));
    const linha = cab.map((h) => (h === 'DATA_LIMITE70' ? '20/12/2026 00:00:00' : h === 'NOME_AVALIADO' ? 'BIA' : h === 'CODFILIAL' ? 743 : h === 'BANDEIRA' ? 'PERLOG' : h === 'CODSITUACAO' ? 'A' : null));
    const r = parseApe(wbDe(cab, [linha]));
    expect(r.etapa).toBe('70');
    expect(r.linhas[0]).toMatchObject({ filialCodigo: '743', nome: 'BIA', prazo: '2026-12-20' });
  });

  it('junta a linha de autoavaliação à do colaborador (1 pendência por pessoa)', () => {
    const r = parseApe(wbDe(CAB35, [L({}), L({ NOME_AVALIADOR_FINAL: 'ANA SOUZA' }), L({ NOME_AVALIADOR_FINAL: 'CARLOS GERENTE' })]));
    expect(r.linhas).toHaveLength(1);
    expect(r.linhas[0]!.avaliadorFinal).toBe('CARLOS GERENTE');
    expect(r.totalArquivo).toBe(3);
  });

  it('mesmo nome em filiais diferentes são pessoas diferentes', () => {
    const r = parseApe(wbDe(CAB35, [L({}), L({ CODFILIAL: 743 })]));
    expect(r.linhas).toHaveLength(2);
  });

  it('descarta outra bandeira, inativos (D) e já concluídas', () => {
    const r = parseApe(wbDe(CAB35, [
      L({ NOME_AVALIADO: 'A' }),
      L({ NOME_AVALIADO: 'B', BANDEIRA: 'BATE FORTE' }),
      L({ NOME_AVALIADO: 'C', CODSITUACAO: 'D' }),
      L({ NOME_AVALIADO: 'D', DATA_CONCLUSAO: '01/12/2026 00:00:00' }),
    ]));
    expect(r.linhas.map((l) => l.nome)).toEqual(['A']);
    expect(r.outraBandeira).toBe(1);
    expect(r.inativos).toBe(1);
  });

  it('gestor ausente fica nulo (o dashboard cai no líder do QLP)', () => {
    const r = parseApe(wbDe(CAB35, [L({ NOME_GESTOR: null })]));
    expect(r.linhas[0]!.gestor).toBeNull();
  });

  it('prazo antigo (atrasado há anos) é preservado', () => {
    const r = parseApe(wbDe(CAB35, [L({ DATA_LIMITE30: '30/03/2024 00:00:00' })]));
    expect(r.linhas[0]!.prazo).toBe('2024-03-30');
  });

  it('arquivo que não é APE dá erro claro', () => {
    expect(() => parseApe(wbDe(['A', 'B'], [[1, 2]]))).toThrow(/APE/);
  });
});
