import { describe, expect, it } from 'vitest';
import { destinoSeguro } from './destino';

describe('destinoSeguro', () => {
  it('aceita caminhos internos', () => {
    expect(destinoSeguro('/uniformes/solicitar')).toBe('/uniformes/solicitar');
    expect(destinoSeguro('/indicadores?tab=banco-horas')).toBe('/indicadores?tab=banco-horas');
  });
  it('sem destino ou vazio vai para o início', () => {
    expect(destinoSeguro(undefined)).toBe('/inicio');
    expect(destinoSeguro('')).toBe('/inicio');
    expect(destinoSeguro(null)).toBe('/inicio');
  });
  it('recusa outros sites e truques', () => {
    expect(destinoSeguro('https://exemplo.com')).toBe('/inicio');
    expect(destinoSeguro('//exemplo.com')).toBe('/inicio');
    expect(destinoSeguro('/\\exemplo.com')).toBe('/inicio');
    expect(destinoSeguro('javascript:alert(1)')).toBe('/inicio');
    expect(destinoSeguro('/a b')).toBe('/inicio');
  });
  it('não volta para o próprio login nem para a API', () => {
    expect(destinoSeguro('/login')).toBe('/inicio');
    expect(destinoSeguro('/login?next=/x')).toBe('/inicio');
    expect(destinoSeguro('/api/comite/ata')).toBe('/inicio');
  });
});
