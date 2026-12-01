import { describe, expect, it } from 'vitest';
import * as XLSX from 'xlsx';
import { idadeEm, parseQuadroPerlog } from './xls-parser';

function planilha(linhas: Record<string, unknown>[]): Buffer {
  const ws = XLSX.utils.json_to_sheet(linhas);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Sheet');
  return XLSX.write(wb, { type: 'buffer', bookType: 'xls' }) as Buffer;
}

describe('Quadro 1.12 (com DT_COMPL_NASC, sem IDADE nem nacionalidade)', () => {
  const buf = planilha([
    {
      REGIONAL: 'SUL', BANDEIRA: 'PERLOG', CODFILIAL: 230, CHAPA: '00001234', NOME: 'FULANA DE TAL',
      FUNCAO: 'AUX. ADMINISTRATIVO', SECAO: 'FINANCEIRO (ADM)', MES_NASCIMENTO: '12', DT_COMPL_NASC: '09/12/1994',
      SEXO: 'Feminino', DT_ADMISSAO: '26/01/2022', HORARIO: '08:00', SITUACAO: 'Ativo',
    },
    {
      REGIONAL: 'SUL', BANDEIRA: 'PERLOG', CODFILIAL: 230, CHAPA: '00001235', NOME: 'SEM NASCIMENTO',
      FUNCAO: 'CONFERENTE', SECAO: 'RECEBIMENTO (OPERACAO)', SITUACAO: 'Ativo',
    },
  ]);

  it('lê a data de nascimento completa em ISO', () => {
    const [a] = parseQuadroPerlog(buf);
    expect(a!.dtNascimento).toBe('1994-12-09');
    expect(a!.mesNasc).toBe(12);
  });

  it('calcula a idade quando a coluna IDADE não existe', () => {
    const [a] = parseQuadroPerlog(buf);
    expect(a!.idade).toBe(idadeEm('1994-12-09'));
    expect(a!.idade).toBeGreaterThan(20);
  });

  it('sem nascimento: fica nulo (nada inventado)', () => {
    const b = parseQuadroPerlog(buf)[1]!;
    expect(b.dtNascimento).toBeNull();
    expect(b.mesNasc).toBeNull();
    expect(b.idade).toBeNull();
  });

  it('preserva a chapa com zeros à esquerda', () => {
    expect(parseQuadroPerlog(buf)[0]!.chapa).toBe('00001234');
  });
});

describe('idadeEm', () => {
  it('conta anos completos', () => {
    expect(idadeEm('1994-12-09', new Date(2026, 11, 8))).toBe(31); // 1 dia antes do aniversário
    expect(idadeEm('1994-12-09', new Date(2026, 11, 9))).toBe(32); // no dia
  });
  it('data inválida devolve nulo', () => {
    expect(idadeEm('09/12/1994')).toBeNull();
  });
});
