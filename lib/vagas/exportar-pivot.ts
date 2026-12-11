/**
 * Gera o .xlsx do Quadro de Vagas (aba Detalhado) no mesmo formato do painel:
 * ÁREA › FUNÇÃO nas linhas, um status por coluna, total por área e total geral,
 * com as cores do Conecta. Roda no navegador e exporta exatamente o que está
 * na tela (filtros, busca e "incluir funções sem vaga" já aplicados).
 */

export interface PivotColuna { id: string; nome: string }
export interface PivotFuncao {
  secao: string; // nome da função (o campo mantém o nome histórico)
  total: number;
  limite: number;
  porStatus: Map<string, number>;
}
export interface PivotArea {
  area: string;
  total: number;
  limite: number;
  porStatus: Map<string, number>;
  secoes: PivotFuncao[];
}
export interface PivotTotal { total: number; limite: number; porStatus: Map<string, number> }

const NAVY = 'FF0D2B6B';
const ORANGE = 'FFE8621A';
const AMBER = 'FFC98A0E';
const ZEBRA = 'FFF4F6FB';
const AREA_BG = 'FFE7EBF5';
const BORDA = 'FFD5DBEA';

/** % de preenchimento = 1 − em aberto ÷ limite (nunca negativo); null sem limite. Mesma regra do painel. */
export function pctPreench(limite: number, abertas: number): number | null {
  if (limite <= 0) return null;
  return Math.max(0, Math.round((1 - abertas / limite) * 100)) / 100;
}

function corPct(p: number): string {
  return p >= 0.95 ? NAVY : p >= 0.85 ? AMBER : ORANGE;
}

export async function exportarQuadroVagasXlsx(args: {
  blocos: PivotArea[];
  totalGeral: PivotTotal;
  colunas: PivotColuna[];
  /** Ex.: ["Área: APOIO", "Unidade: 264"] — vira a linha de contexto abaixo do título. */
  filtros: string[];
  /** Unidades presentes no que está na tela, já com nome (ex.: "264 · CD Santa Catarina"). Vira título e sufixo do arquivo. */
  unidades: { codigo: string; nome?: string }[];
}): Promise<void> {
  const { blocos, totalGeral, colunas, filtros, unidades } = args;
  const rotuloUnid = (u: { codigo: string; nome?: string }) => (u.nome ? `${u.codigo} · ${u.nome}` : u.codigo);
  const tituloUnid =
    unidades.length === 0 ? '' :
    unidades.length === 1 ? ` — Unidade ${rotuloUnid(unidades[0]!)}` :
    unidades.length <= 4 ? ` — Unidades ${unidades.map((u) => u.codigo).join(', ')}` :
    ' — Todas as unidades';
  const ExcelJS = (await import('exceljs')).default;
  const wb = new ExcelJS.Workbook();
  wb.creator = 'Conecta G&G';
  const ws = wb.addWorksheet('Quadro de Vagas', { views: [{ state: 'frozen', ySplit: 4, xSplit: 2, showGridLines: false }] });

  const nCols = 5 + colunas.length;
  const borda = { style: 'thin' as const, color: { argb: BORDA } };
  const bordas = { top: borda, bottom: borda, left: borda, right: borda };

  // Linha 1–2: título e contexto
  ws.mergeCells(1, 1, 1, nCols);
  const t = ws.getCell(1, 1);
  t.value = `Quadro de Vagas${tituloUnid}`;
  t.font = { name: 'Calibri', size: 16, bold: true, color: { argb: NAVY } };
  ws.getRow(1).height = 26;
  ws.mergeCells(2, 1, 2, nCols);
  const hoje = new Date().toLocaleDateString('pt-BR');
  const c2 = ws.getCell(2, 1);
  c2.value = `${totalGeral.total} vagas em aberto · gerado em ${hoje}${filtros.length ? ` · Filtros: ${filtros.join(' | ')}` : ''}`;
  c2.font = { name: 'Calibri', size: 10, color: { argb: 'FF6B7280' } };

  // Linha 4: cabeçalho (linha 3 = respiro)
  const HDR = 4;
  const cab = ['ÁREA', 'FUNÇÃO', 'EM ABERTO', 'LIMITE', '% PREENCH.', ...colunas.map((c) => c.nome.toUpperCase())];
  const hr = ws.getRow(HDR);
  cab.forEach((txt, i) => {
    const c = hr.getCell(i + 1);
    c.value = txt;
    c.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FFFFFFFF' } };
    c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: NAVY } };
    c.alignment = { horizontal: i < 2 ? 'left' : 'center', vertical: 'middle', wrapText: true };
    c.border = { ...bordas, bottom: { style: 'medium', color: { argb: ORANGE } } };
  });
  hr.height = 32;

  const numCell = (cell: import('exceljs').Cell, v: number | null | undefined, opt: { bold?: boolean; color?: string; fill?: string } = {}) => {
    cell.value = v ? v : null;
    cell.font = { name: 'Calibri', size: 11, bold: opt.bold ?? true, color: { argb: opt.color ?? NAVY } };
    cell.alignment = { horizontal: 'center', vertical: 'middle' };
    cell.border = bordas;
    if (opt.fill) cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: opt.fill } };
  };
  const pctCell = (cell: import('exceljs').Cell, limite: number, abertas: number, opt: { fill?: string; claro?: boolean } = {}) => {
    const p = pctPreench(limite, abertas);
    cell.value = p;
    cell.numFmt = '0%';
    cell.font = { name: 'Calibri', size: 11, bold: true, color: { argb: opt.claro ? 'FFFFFFFF' : p == null ? NAVY : corPct(p) } };
    cell.alignment = { horizontal: 'center', vertical: 'middle' };
    cell.border = bordas;
    if (opt.fill) cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: opt.fill } };
  };

  let r = HDR + 1;
  for (const b of blocos) {
    b.secoes.forEach((s, i) => {
      const row = ws.getRow(r);
      const zebra = i % 2 === 1 ? ZEBRA : undefined;
      const ca = row.getCell(1);
      ca.value = b.area;
      ca.font = { name: 'Calibri', size: 11, bold: true, color: { argb: NAVY } };
      ca.alignment = { vertical: 'middle', horizontal: 'left' };
      ca.border = bordas;
      ca.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: zebra ?? 'FFFFFFFF' } };
      const fn = row.getCell(2);
      fn.value = s.secao;
      fn.font = { name: 'Calibri', size: 11, bold: true, color: { argb: NAVY } };
      fn.alignment = { vertical: 'middle', wrapText: true };
      fn.border = bordas;
      if (zebra) fn.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: zebra } };
      numCell(row.getCell(3), s.total, { fill: zebra });
      numCell(row.getCell(4), s.limite, { bold: false, color: 'FF6B7280', fill: zebra });
      pctCell(row.getCell(5), s.limite, s.total, { fill: zebra });
      colunas.forEach((c, j) => numCell(row.getCell(6 + j), s.porStatus.get(c.id), { fill: zebra }));
      r++;
    });
    // Total da área
    const tr = ws.getRow(r);
    // Área na coluna A e rótulo na B (sem mesclar), para o filtro por Área manter o total junto das funções.
    tr.getCell(1).value = b.area;
    tr.getCell(2).value = `${b.area} Total`;
    for (const k of [1, 2]) {
      const lt = tr.getCell(k);
      lt.font = { name: 'Calibri', size: 11, bold: true, color: { argb: NAVY } };
      lt.alignment = { vertical: 'middle' };
    }
    for (let k = 1; k <= nCols; k++) {
      const c = tr.getCell(k);
      c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: AREA_BG } };
      c.border = bordas;
    }
    numCell(tr.getCell(3), b.total, { fill: AREA_BG });
    numCell(tr.getCell(4), b.limite, { fill: AREA_BG });
    pctCell(tr.getCell(5), b.limite, b.total, { fill: AREA_BG });
    colunas.forEach((c, j) => numCell(tr.getCell(6 + j), b.porStatus.get(c.id), { fill: AREA_BG }));
    r++;
  }

  // Filtro do Excel no cabeçalho (Área, Função, status…). O total geral fica logo abaixo, fora do filtro.
  if (blocos.length > 0) ws.autoFilter = { from: { row: HDR, column: 1 }, to: { row: r - 1, column: nCols } };

  // Total geral
  if (blocos.length > 0) {
    const tr = ws.getRow(r);
    ws.mergeCells(r, 1, r, 2);
    const lt = tr.getCell(1);
    lt.value = 'TOTAL GERAL';
    for (let k = 1; k <= nCols; k++) {
      const c = tr.getCell(k);
      c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: NAVY } };
      c.border = bordas;
      c.font = { name: 'Calibri', size: 11, bold: true, color: { argb: 'FFFFFFFF' } };
      c.alignment = { horizontal: k <= 2 ? 'left' : 'center', vertical: 'middle' };
    }
    numCell(tr.getCell(3), totalGeral.total, { color: 'FFFFFFFF', fill: NAVY });
    numCell(tr.getCell(4), totalGeral.limite, { color: 'FFFFFFFF', fill: NAVY });
    pctCell(tr.getCell(5), totalGeral.limite, totalGeral.total, { fill: NAVY, claro: true });
    colunas.forEach((c, j) => numCell(tr.getCell(6 + j), totalGeral.porStatus.get(c.id), { color: 'FFFFFFFF', fill: NAVY }));
    tr.height = 22;
  }

  ws.columns = [
    { width: 16 }, { width: 44 }, { width: 11 }, { width: 10 }, { width: 12 },
    ...colunas.map(() => ({ width: 15 })),
  ];
  ws.pageSetup = { orientation: 'landscape', fitToPage: true, fitToWidth: 1, fitToHeight: 0 };

  const buf = await wb.xlsx.writeBuffer();
  const blob = new Blob([buf], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  const sufixo = unidades.length === 1 ? `_${unidades[0]!.codigo}` : unidades.length > 1 && unidades.length <= 4 ? `_${unidades.map((u) => u.codigo).join('-')}` : '';
  a.download = `Quadro_de_Vagas${sufixo}_${new Date().toISOString().slice(0, 10)}.xlsx`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
