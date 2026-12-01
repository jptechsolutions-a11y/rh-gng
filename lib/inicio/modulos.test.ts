import { describe, expect, it } from 'vitest';
import { filtrarModulos, modulosDoPerfil, normalizarBusca } from './modulos';

const slugs = (p: Parameters<typeof modulosDoPerfil>[0]) => modulosDoPerfil(p).map((m) => m.slug);

describe('módulos da tela inicial', () => {
  it('admin vê tudo, inclusive a administração', () => {
    const s = slugs({ perfil: 'admin', gestor: false, transporte: false });
    expect(s).toHaveLength(19);
    expect(s).toEqual(expect.arrayContaining(['pesquisas', 'transporte', 'configuracoes', 'seguranca', 'medidas', 'aniversariantes']));
  });

  it('gestor só vê os módulos liberados para ele', () => {
    expect(slugs({ perfil: 'visualizador', gestor: true, transporte: false }).sort()).toEqual(
      ['aniversariantes', 'avaliacao', 'experiencia', 'ic', 'indicadores', 'medidas', 'qlp', 'uniformes'].sort(),
    );
  });

  it('usuário de filial não vê pesquisas, administração nem transporte sem liberação', () => {
    const sem = slugs({ perfil: 'filial', gestor: false, transporte: false });
    expect(sem).not.toContain('pesquisas');
    expect(sem).not.toContain('transporte');
    expect(sem).not.toContain('configuracoes');
    expect(sem).toEqual(expect.arrayContaining(['uniformes', 'medidas', 'aniversariantes', 'comite', 'entrevistas', 'vagas']));
    expect(slugs({ perfil: 'filial', gestor: false, transporte: true })).toContain('transporte');
  });

  it('regional/nacional (visualizador que não é gestor) segue a regra da filial', () => {
    const s = slugs({ perfil: 'visualizador', gestor: false, transporte: false });
    expect(s).not.toContain('pesquisas');
    expect(s).toContain('comite');
  });

  it('o destino de Entrevistas muda com o perfil', () => {
    const href = (perfil: 'admin' | 'filial' | 'visualizador') =>
      modulosDoPerfil({ perfil, gestor: false, transporte: false }).find((m) => m.slug === 'entrevistas')!.href;
    expect(href('admin')).toBe('/admin');
    expect(href('filial')).toBe('/painel');
    expect(href('visualizador')).toBe('/historico');
  });

  it('busca ignora acento e maiúscula', () => {
    expect(normalizarBusca('  Avaliação ')).toBe('avaliacao');
    const l = modulosDoPerfil({ perfil: 'admin', gestor: false, transporte: false });
    expect(filtrarModulos(l, 'avaliacao').map((m) => m.slug)).toEqual(expect.arrayContaining(['avaliacao', 'experiencia']));
    expect(filtrarModulos(l, 'uniforme').map((m) => m.slug)).toContain('uniformes');
    expect(filtrarModulos(l, 'zzzz')).toEqual([]);
    expect(filtrarModulos(l, '')).toHaveLength(l.length);
  });
});
