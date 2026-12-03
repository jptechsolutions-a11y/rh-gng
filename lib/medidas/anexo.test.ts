import { describe, expect, it } from 'vitest';
import { nomeSeguro, tipoPeloConteudo } from './anexo';
import { tamanhoLegivel } from './tipos';

describe('tipoPeloConteudo', () => {
  it('reconhece PDF, JPG e PNG pelo conteúdo', () => {
    expect(tipoPeloConteudo(Buffer.from('%PDF-1.7 ...'))).toBe('application/pdf');
    expect(tipoPeloConteudo(Buffer.from([0xff, 0xd8, 0xff, 0xe0]))).toBe('image/jpeg');
    expect(tipoPeloConteudo(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d]))).toBe('image/png');
  });
  it('recusa o que se passa por PDF mas é outra coisa', () => {
    expect(tipoPeloConteudo(Buffer.from('<html><script>alert(1)</script></html>'))).toBeNull();
    expect(tipoPeloConteudo(Buffer.alloc(0))).toBeNull();
  });
});

describe('nomeSeguro', () => {
  it('remove caminho e aspas e mantém a extensão', () => {
    expect(nomeSeguro('..\\..\\etc/passwd"x.pdf', 'application/pdf')).toBe('.._.._etc_passwdx.pdf');
    expect(nomeSeguro('foto', 'image/png')).toBe('foto.png');
    expect(nomeSeguro('   ', 'application/pdf')).toBe('documento.pdf');
    expect(nomeSeguro('Advertência João.PDF', 'application/pdf')).toBe('Advertência João.PDF');
  });
});

describe('tamanhoLegivel', () => {
  it('mostra KB e MB', () => {
    expect(tamanhoLegivel(100)).toBe('1 KB');
    expect(tamanhoLegivel(2048)).toBe('2 KB');
    expect(tamanhoLegivel(3 * 1024 * 1024)).toBe('3,0 MB');
  });
});
