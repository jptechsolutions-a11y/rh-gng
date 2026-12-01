import { describe, expect, it } from 'vitest';
import {
  agruparPorFilial, colunasDoCartaz, diaDaSemana, diasDoPeriodo, hojeBrasil, hojeBrasilCompleto, iniciais, mesValido,
  nomeCurto, nomeDoMes, periodoValido, porDiaENome, rotuloDoPeriodo, type Aniversariante,
} from './tipos';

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

  describe('período do mural', () => {
    const terca = { ano: 2026, mes: 12, dia: 1 }; // 1/12/2026 é terça-feira
    it('período inválido vira "mês inteiro"', () => {
      expect(periodoValido('hoje')).toBe('hoje');
      expect(periodoValido('semana')).toBe('semana');
      expect(periodoValido('qualquer')).toBe('mes');
      expect(periodoValido(undefined)).toBe('mes');
    });
    it('hoje é um dia só', () => {
      expect(diasDoPeriodo('hoje', terca)).toEqual([{ mes: 12, dia: 1, data: '2026-12-01' }]);
    });
    it('a semana vai de segunda a domingo e vira o mês', () => {
      const d = diasDoPeriodo('semana', terca);
      expect(d).toHaveLength(7);
      expect(d[0]).toEqual({ mes: 11, dia: 30, data: '2026-11-30' }); // segunda
      expect(d[6]).toEqual({ mes: 12, dia: 6, data: '2026-12-06' }); // domingo
      expect(diaDaSemana(d[0]!.data)).toBe('segunda');
    });
    it('domingo ainda pertence à semana que terminou nele', () => {
      const d = diasDoPeriodo('semana', { ano: 2026, mes: 12, dia: 6 });
      expect(d[0]!.dia).toBe(30);
      expect(d[6]!.dia).toBe(6);
    });
    it('próximos 7 dias começam hoje e atravessam o fim do ano', () => {
      const d = diasDoPeriodo('7dias', { ano: 2026, mes: 12, dia: 28 });
      expect(d.map((x) => `${x.dia}/${x.mes}`)).toEqual(['28/12', '29/12', '30/12', '31/12', '1/1', '2/1', '3/1']);
    });
    it('mês inteiro não tem lista de dias', () => {
      expect(diasDoPeriodo('mes', terca)).toEqual([]);
    });
    it('rótulos do banner', () => {
      expect(rotuloDoPeriodo('mes', [], 12)).toEqual({ titulo: 'Dezembro', subtitulo: 'Mural de aniversariantes' });
      expect(rotuloDoPeriodo('hoje', diasDoPeriodo('hoje', terca), 12)).toEqual({ titulo: 'Hoje', subtitulo: 'terça, 1 de dezembro' });
      expect(rotuloDoPeriodo('semana', diasDoPeriodo('semana', terca), 12).subtitulo).toBe('segunda 30/11 a domingo 06/12');
    });
    it('hoje completo no horário de Brasília', () => {
      expect(hojeBrasilCompleto(new Date('2026-12-02T02:30:00Z'))).toEqual({ ano: 2026, mes: 12, dia: 1 });
    });
  });

  describe('cartaz', () => {
    it('mais gente, mais colunas', () => {
      expect(colunasDoCartaz(5)).toBe(2);
      expect(colunasDoCartaz(12)).toBe(2);
      expect(colunasDoCartaz(13)).toBe(3);
      expect(colunasDoCartaz(36)).toBe(3);
      expect(colunasDoCartaz(37)).toBe(4);
    });
    it('agrupa por filial em ordem numérica', () => {
      const mk = (chapa: string, filial: string): Aniversariante => ({ chapa, nome: chapa, funcao: '', secao: null, filial, filialNome: `F${filial}`, dia: 1, mes: 12 });
      const g = agruparPorFilial([mk('a', '743'), mk('b', '20'), mk('c', '743')]);
      expect(g.map((x) => [x.filial, x.lista.length])).toEqual([['20', 1], ['743', 2]]);
    });
  });
});
