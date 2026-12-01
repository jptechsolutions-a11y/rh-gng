import { describe, expect, it } from 'vitest';
import type { Session } from '@/lib/auth/session';
import { podeGerirFilial, temGestaoDeSolicitacoes } from './gestao-filial';

const admin = { perfil: 'admin', token: 't', adminId: 'a', usuario: 'admin', nome: null } as Session;
const filial230 = { perfil: 'filial', token: 't', filialId: 'f', filialCodigo: '230', filialNome: 'CD' } as Session;
const filial020 = { perfil: 'filial', token: 't', filialId: 'f', filialCodigo: '020', filialNome: 'CD' } as Session;
const gestor = { perfil: 'visualizador', token: 't', usuarioAcessoId: 'u', usuario: 'g', nome: 'G', escopo: 'nacional', filiaisIds: [], filiaisCodigos: [], gestor: true } as Session;

describe('podeGerirFilial', () => {
  it('admin gerencia qualquer filial', () => {
    expect(podeGerirFilial(admin, '230')).toBe(true);
    expect(podeGerirFilial(admin, '892')).toBe(true);
  });
  it('filial gerencia só a própria', () => {
    expect(podeGerirFilial(filial230, '230')).toBe(true);
    expect(podeGerirFilial(filial230, '892')).toBe(false);
  });
  it('ignora zeros à esquerda no código', () => {
    expect(podeGerirFilial(filial020, '20')).toBe(true);
    expect(podeGerirFilial(filial230, '0230')).toBe(true);
  });
  it('gestor (mesmo nacional) não gerencia', () => {
    expect(podeGerirFilial(gestor, '230')).toBe(false);
  });
  it('quem tem tela de gestão: admin e filial', () => {
    expect(temGestaoDeSolicitacoes(admin)).toBe(true);
    expect(temGestaoDeSolicitacoes(filial230)).toBe(true);
    expect(temGestaoDeSolicitacoes(gestor)).toBe(false);
  });
});
