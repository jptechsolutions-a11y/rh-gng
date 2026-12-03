/** Confere pelo conteúdo (não só pelo tipo informado) se o arquivo é mesmo PDF, JPG ou PNG. */
export function tipoPeloConteudo(buf: Buffer): 'application/pdf' | 'image/jpeg' | 'image/png' | null {
  if (buf.length >= 5 && buf.subarray(0, 5).toString('latin1') === '%PDF-') return 'application/pdf';
  if (buf.length >= 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return 'image/jpeg';
  if (buf.length >= 4 && buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47) return 'image/png';
  return null;
}

/** Nome seguro para guardar e devolver no cabeçalho de download (sem caminho nem caracteres de controle). */
export function nomeSeguro(nome: string, mime: string): string {
  const ext = mime === 'application/pdf' ? '.pdf' : mime === 'image/png' ? '.png' : '.jpg';
  const base = nome
    .replace(/[\\/]/g, '_')
    .replace(/[\u0000-\u001f\u007f"]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 120);
  if (!base) return `documento${ext}`;
  return /\.(pdf|jpe?g|png)$/i.test(base) ? base : `${base}${ext}`;
}
