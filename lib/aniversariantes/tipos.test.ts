import { describe, expect, it } from 'vitest';
import { hojeBrasil, iniciais, mesValido, nomeCurto, nomeDoMes, porDiaENome, type Aniversariante } from './tipos';

describe('aniversariantes', () => {
  it('mês inválido cai no mês atual', () => {
    expect(mesValido('3', 12)).toBe(3);
    expect(mesValido('13', 12)).toBe(12);
    expect(mesValido('0', 12)).toBe(12);
    expect(mesValido('abc', 7)).toBe(7);
    expect(mesValido(undefined, 5)).toBe(5);
    expect(mesValido('2.5', 5)).toBe(5);
  });
  it('nome do mês', () => {
    expect(nomeDoMes(1)).toBe('Janeiro');
    expect(nomeDoMes(12)).toBe('Dezembro');
  });
  it('nome curto: primeiro e último, ignorando "de/da/dos"', () => {
    expect(nomeCurto('MARIA APARECIDA DE SOUZA')).toBe('Maria Souza');
    expect(nomeCurto('JOAO PEDRO DOS SANTOS FILHO')).toBe('Joao Filho');
    expect(nomeCurto('MADONNA')).toBe('Madonna');
  });
  it('iniciais', () => {
    expect(iniciais('MARIA APARECIDA DE SOUZA')).toBe('MS');
    expect(iniciais('MADONNA')).toBe('M');
  });
  it('hoje usa o horário de Brasília (virada do dia)', () => {
    // 02:30 UTC do dia 2 ainda é dia 1 em Brasília (UTC-3).
    expect(hojeBrasil(new Date('2026-12-02T02:30:00Z'))).toEqual({ dia: 1, mes: 12 });
    expect(hojeBrasil(new Date('2026-12-02T12:00:00Z'))).toEqual({ dia: 2, mes: 12 });
  });
  it('ordena por dia e nome', () => {
    const mk = (nome: string, dia: number): Aniversariante => ({ chapa: nome, nome, funcao: '', secao: null, filial: '1', filialNome: '', dia, mes: 12 });
    const l = [mk('B', 9), mk('A', 9), mk('Z', 1)].sort(porDiaENome).map((x) => x.nome);
    expect(l).toEqual(['Z', 'A', 'B']);
  });
});
