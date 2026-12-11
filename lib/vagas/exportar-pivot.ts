/**
 * Gera o .xlsx do Quadro de Vagas (aba Detalhado) no mesmo formato do painel:
 * ÁREA › FUNÇÃO nas linhas, um status por coluna, total por área e total geral,
 * com as cores do Conecta. Roda no navegador.
 *
 * O arquivo traz uma "segmentação" de unidade: uma lista suspensa no topo (célula B3)
 * que recalcula o quadro inteiro para a unidade escolhida (ou todas). Os números são
 * fórmulas sobre as abas de base "Vagas" e "Limites" (uma linha por vaga / por
 * unidade+função), que também têm filtro do Excel por Unidade, Área, Função, Status…
 * O que veio filtrado na tela já entra como seleção inicial e como conteúdo da base.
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

export interface BaseVaga {
  filial: string;
  area: string;
  secao: string | null;
  funcao: string;
  status: string;
  atualizadoEm: string;
  atualizadoPor: string | null;
}
export interface BaseLimite {
  filial: string;
  area: string;
  secao: string | null;
  funcao: string;
  limite: number;
  alocados: number;
}

const NAVY = 'FF0D2B6B';
const ORANGE = 'FFE8621A';
const AMBER = 'FFC98A0E';
const ZEBRA = 'FFF4F6FB';
const AREA_BG = 'FFE7EBF5';
const BORDA = 'FFD5DBEA';
const TODAS = 'Todas as unidades';
const FMT_VAZIO_ZERO = '0;-0;;@'; // zero aparece em branco, como no painel

/** % de preenchimento = 1 − em aberto ÷ limite (nunca negativo); null sem limite. Mesma regra do painel. */
export function pctPreench(limite: number, abertas: number): number | null {
  if (limite <= 0) return null;
  return Math.max(0, Math.round((1 - abertas / limite) * 100)) / 100;
}

/** Texto literal dentro de fórmula do Excel. */
const lit = (s: string) => `"${s.replace(/"/g, '""')}"`;

export async function exportarQuadroVagasXlsx(args: {
  /** Ordem e conjunto de funções exibidas (já com os filtros da tela). */
  blocos: PivotArea[];
  colunas: PivotColuna[];
  /** Ex.: ["Área: APOIO", "Unidade: 264"] — vira a linha de contexto abaixo do título. */
  filtros: string[];
  /** Vagas e limites que estão na tela (base das fórmulas). */
  vagas: BaseVaga[];
  limites: BaseLimite[];
  /** Unidades disponíveis na lista suspensa, já com nome. */
  unidades: { codigo: string; nome?: string }[];
}): Promise<void> {
  const { blocos, colunas, filtros, vagas, limites, unidades } = args;
  const rotuloUnid = (u: { codigo: string; nome?: string }) => (u.nome ? `${u.codigo} · ${u.nome}` : u.codigo);
  const opcoes = [TODAS, ...unidades.map(rotuloUnid)];
  // Já abre na unidade escolhida na tela; se a tela tem várias, abre em "Todas".
  const selInicial = unidades.length === 1 ? rotuloUnid(unidades[0]!) : TODAS;
  const codSel = (sel: string) => (sel === TODAS ? null : sel.split(' ')[0]!);

  const ExcelJS = (await import('exceljs')).default;
  const wb = new ExcelJS.Workbook();
  wb.creator = 'Conecta G&G';
  wb.calcProperties.fullCalcOnLoad = true;

  const ws = wb.addWorksheet('Quadro de Vagas', { views: [{ state: 'frozen', ySplit: 4, xSplit: 2, showGridLines: false }] });
  const wsV = wb.addWorksheet('Vagas', { views: [{ state: 'frozen', ySplit: 1 }] });
  const wsL = wb.addWorksheet('Limites', { views: [{ state: 'frozen', ySplit: 1 }] });
  const wsO = wb.addWorksheet('Listas', { state: 'hidden' });

  const nCols = 5 + colunas.length;
  const borda = { style: 'thin' as const, color: { argb: BORDA } };
  const bordas = { top: borda, bottom: borda, left: borda, right: borda };
  type Cell = import('exceljs').Cell;
  const fillSolido = (argb: string) => ({ type: 'pattern' as const, pattern: 'solid' as const, fgColor: { argb } });

  // ───────── Abas de base (dados brutos, com filtro do Excel) ─────────
  const cabBase = (w: import('exceljs').Worksheet, titulos: string[], larguras: number[]) => {
    const h = w.getRow(1);
    titulos.forEach((tx, i) => {
      const c = h.getCell(i + 1);
      c.value = tx;
      c.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FFFFFFFF' } };
      c.fill = fillSolido(NAVY);
      c.alignment = { vertical: 'middle', horizontal: 'left' };
    });
    h.height = 22;
    w.columns = larguras.map((width) => ({ width }));
  };
  const nomeDe = new Map(unidades.map((u) => [u.codigo, u.nome ?? '']));

  cabBase(wsV, ['Unidade', 'Nome da unidade', 'Área', 'Seção', 'Função', 'Status', 'Atualizado em', 'Atualizado por'], [10, 30, 14, 32, 40, 24, 14, 24]);
  vagas.forEach((v, i) => {
    const row = wsV.getRow(i + 2);
    row.values = [v.filial, nomeDe.get(v.filial) ?? '', v.area, v.secao ?? '', v.funcao, v.status, new Date(v.atualizadoEm).toLocaleDateString('pt-BR'), v.atualizadoPor ?? ''];
  });
  const nV = Math.max(vagas.length + 1, 2);
  wsV.autoFilter = { from: { row: 1, column: 1 }, to: { row: nV, column: 8 } };

  cabBase(wsL, ['Unidade', 'Nome da unidade', 'Área', 'Seção', 'Função', 'Limite', 'Alocados'], [10, 30, 14, 32, 40, 10, 10]);
  limites.forEach((l, i) => {
    wsL.getRow(i + 2).values = [l.filial, nomeDe.get(l.filial) ?? '', l.area, l.secao ?? '', l.funcao, l.limite, l.alocados];
  });
  const nL = Math.max(limites.length + 1, 2);
  wsL.autoFilter = { from: { row: 1, column: 1 }, to: { row: nL, column: 7 } };

  opcoes.forEach((o, i) => { wsO.getCell(i + 1, 1).value = o; });

  // Intervalos usados nas fórmulas
  const V = (col: string) => `Vagas!$${col}$2:$${col}$${nV}`;
  const L = (col: string) => `Limites!$${col}$2:$${col}$${nL}`;
  const critCol = nCols + 2; // coluna auxiliar (oculta) com o critério da unidade
  const critRef = `$${ws.getColumn(critCol).letter}$3`;
  const ref = (col: number, row: number) => `${ws.getColumn(col).letter}${row}`;

  // ───────── Resultados em cache para a seleção inicial (previewers mostram valores antes de recalcular) ─────────
  const cod0 = codSel(selInicial);
  const vSel = vagas.filter((v) => cod0 == null || v.filial === cod0);
  const lSel = limites.filter((l) => cod0 == null || l.filial === cod0);
  const cV = (f: (v: BaseVaga) => boolean) => vSel.filter(f).length;
  const sL = (f: (l: BaseLimite) => boolean) => lSel.filter(f).reduce((a, l) => a + l.limite, 0);

  // ───────── Cabeçalho da aba principal ─────────
  ws.mergeCells(1, 1, 1, nCols);
  const t = ws.getCell(1, 1);
  t.value = {
    formula: `"Quadro de Vagas — "&IF($B$3=${lit(TODAS)},${lit(TODAS)},"Unidade "&$B$3)`,
    result: `Quadro de Vagas — ${selInicial === TODAS ? TODAS : `Unidade ${selInicial}`}`,
  };
  t.font = { name: 'Calibri', size: 16, bold: true, color: { argb: NAVY } };
  ws.getRow(1).height = 26;
  ws.mergeCells(2, 1, 2, nCols);
  const hoje = new Date().toLocaleDateString('pt-BR');
  const c2 = ws.getCell(2, 1);
  c2.value = `Gerado em ${hoje}${filtros.length ? ` · Filtros da tela: ${filtros.join(' | ')}` : ''}`;
  c2.font = { name: 'Calibri', size: 10, color: { argb: 'FF6B7280' } };

  // Linha 3: segmentação de unidade
  const lab = ws.getCell(3, 1);
  lab.value = 'UNIDADE ▸';
  lab.font = { name: 'Calibri', size: 11, bold: true, color: { argb: ORANGE } };
  lab.alignment = { horizontal: 'right', vertical: 'middle' };
  const sel = ws.getCell(3, 2);
  sel.value = selInicial;
  sel.font = { name: 'Calibri', size: 12, bold: true, color: { argb: NAVY } };
  sel.fill = fillSolido('FFFFF4E8');
  sel.border = { top: { style: 'medium', color: { argb: ORANGE } }, bottom: { style: 'medium', color: { argb: ORANGE } }, left: { style: 'medium', color: { argb: ORANGE } }, right: { style: 'medium', color: { argb: ORANGE } } };
  sel.alignment = { vertical: 'middle', horizontal: 'left' };
  sel.dataValidation = {
    type: 'list',
    allowBlank: false,
    showErrorMessage: true,
    errorTitle: 'Unidade',
    error: 'Escolha uma unidade da lista.',
    formulae: [`Listas!$A$1:$A$${opcoes.length}`],
  };
  ws.mergeCells(3, 3, 3, nCols);
  const dica = ws.getCell(3, 3);
  dica.value = '◂ clique na seta e escolha a unidade (ou "Todas as unidades"): o quadro inteiro se recalcula';
  dica.font = { name: 'Calibri', size: 10, italic: true, color: { argb: 'FF6B7280' } };
  dica.alignment = { vertical: 'middle' };
  ws.getRow(3).height = 24;
  // Critério da unidade para as fórmulas (coluna auxiliar oculta)
  const crit = ws.getCell(3, critCol);
  crit.value = {
    formula: `IF($B$3=${lit(TODAS)},"*",LEFT($B$3,FIND(" ",$B$3&" ")-1))`,
    result: cod0 ?? '*',
  };
  ws.getColumn(critCol).hidden = true;

  // Linha 4: cabeçalho
  const HDR = 4;
  const cab = ['ÁREA', 'FUNÇÃO', 'EM ABERTO', 'LIMITE', '% PREENCH.', ...colunas.map((c) => c.nome.toUpperCase())];
  const hr = ws.getRow(HDR);
  cab.forEach((txt, i) => {
    const c = hr.getCell(i + 1);
    c.value = txt;
    c.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FFFFFFFF' } };
    c.fill = fillSolido(NAVY);
    c.alignment = { horizontal: i < 2 ? 'left' : 'center', vertical: 'middle', wrapText: true };
    c.border = { ...bordas, bottom: { style: 'medium', color: { argb: ORANGE } } };
  });
  hr.height = 32;

  const estiloNum = (cell: Cell, opt: { bold?: boolean; color?: string; fill?: string }) => {
    cell.numFmt = FMT_VAZIO_ZERO;
    cell.font = { name: 'Calibri', size: 11, bold: opt.bold ?? true, color: { argb: opt.color ?? NAVY } };
    cell.alignment = { horizontal: 'center', vertical: 'middle' };
    cell.border = bordas;
    if (opt.fill) cell.fill = fillSolido(opt.fill);
  };
  const celNum = (cell: Cell, formula: string, result: number, opt: { bold?: boolean; color?: string; fill?: string } = {}) => {
    cell.value = { formula, result };
    estiloNum(cell, opt);
  };
  const celPct = (cell: Cell, row: number, abertas: number, limite: number, opt: { fill?: string; claro?: boolean } = {}) => {
    const c = ref(3, row), d = ref(4, row);
    cell.value = { formula: `IF(${d}>0,MAX(0,ROUND(1-${c}/${d},2)),"")`, result: (pctPreench(limite, abertas) ?? '') as number | string };
    cell.numFmt = '0%';
    cell.font = { name: 'Calibri', size: 11, bold: true, color: { argb: opt.claro ? 'FFFFFFFF' : NAVY } };
    cell.alignment = { horizontal: 'center', vertical: 'middle' };
    cell.border = bordas;
    if (opt.fill) cell.fill = fillSolido(opt.fill);
  };

  // ───────── Corpo ─────────
  let r = HDR + 1;
  const linhasPct: number[] = []; // linhas (função/área) que recebem a cor condicional do %
  for (const b of blocos) {
    b.secoes.forEach((s, i) => {
      const row = ws.getRow(r);
      const zebra = i % 2 === 1 ? ZEBRA : undefined;
      const ca = row.getCell(1);
      ca.value = b.area;
      ca.font = { name: 'Calibri', size: 11, bold: true, color: { argb: NAVY } };
      ca.alignment = { vertical: 'middle', horizontal: 'left' };
      ca.border = bordas;
      ca.fill = fillSolido(zebra ?? 'FFFFFFFF');
      const fn = row.getCell(2);
      fn.value = s.secao;
      fn.font = { name: 'Calibri', size: 11, bold: true, color: { argb: NAVY } };
      fn.alignment = { vertical: 'middle', wrapText: true };
      fn.border = bordas;
      if (zebra) fn.fill = fillSolido(zebra);

      const A = `$A${r}`, B = `$B${r}`;
      const abertas = cV((v) => v.area === b.area && v.funcao === s.secao);
      const lim = sL((l) => l.area === b.area && l.funcao === s.secao);
      celNum(row.getCell(3), `COUNTIFS(${V('C')},${A},${V('E')},${B},${V('A')},${critRef})`, abertas, { fill: zebra });
      celNum(row.getCell(4), `SUMIFS(${L('F')},${L('C')},${A},${L('E')},${B},${L('A')},${critRef})`, lim, { bold: false, color: 'FF6B7280', fill: zebra });
      celPct(row.getCell(5), r, abertas, lim, { fill: zebra });
      colunas.forEach((c, j) => {
        celNum(
          row.getCell(6 + j),
          `COUNTIFS(${V('C')},${A},${V('E')},${B},${V('F')},${lit(c.nome)},${V('A')},${critRef})`,
          cV((v) => v.area === b.area && v.funcao === s.secao && v.status === c.nome),
          { fill: zebra },
        );
      });
      linhasPct.push(r);
      r++;
    });
    // Total da área (A = área, B = rótulo; sem mesclar, para o filtro manter o total junto das funções)
    const tr = ws.getRow(r);
    tr.getCell(1).value = b.area;
    tr.getCell(2).value = `${b.area} Total`;
    for (let k = 1; k <= nCols; k++) {
      const c = tr.getCell(k);
      c.fill = fillSolido(AREA_BG);
      c.border = bordas;
      if (k <= 2) {
        c.font = { name: 'Calibri', size: 11, bold: true, color: { argb: NAVY } };
        c.alignment = { vertical: 'middle' };
      }
    }
    const A = `$A${r}`;
    const abertasA = cV((v) => v.area === b.area);
    const limA = sL((l) => l.area === b.area);
    celNum(tr.getCell(3), `COUNTIFS(${V('C')},${A},${V('A')},${critRef})`, abertasA, { fill: AREA_BG });
    celNum(tr.getCell(4), `SUMIFS(${L('F')},${L('C')},${A},${L('A')},${critRef})`, limA, { fill: AREA_BG });
    celPct(tr.getCell(5), r, abertasA, limA, { fill: AREA_BG });
    colunas.forEach((c, j) => {
      celNum(
        tr.getCell(6 + j),
        `COUNTIFS(${V('C')},${A},${V('F')},${lit(c.nome)},${V('A')},${critRef})`,
        cV((v) => v.area === b.area && v.status === c.nome),
        { fill: AREA_BG },
      );
    });
    linhasPct.push(r);
    r++;
  }

  // Filtro do Excel no cabeçalho. O total geral fica logo abaixo, fora do filtro.
  if (blocos.length > 0) ws.autoFilter = { from: { row: HDR, column: 1 }, to: { row: r - 1, column: nCols } };

  // Total geral
  if (blocos.length > 0) {
    const tr = ws.getRow(r);
    ws.mergeCells(r, 1, r, 2);
    tr.getCell(1).value = 'TOTAL GERAL';
    for (let k = 1; k <= nCols; k++) {
      const c = tr.getCell(k);
      c.fill = fillSolido(NAVY);
      c.border = bordas;
      c.font = { name: 'Calibri', size: 11, bold: true, color: { argb: 'FFFFFFFF' } };
      c.alignment = { horizontal: k <= 2 ? 'left' : 'center', vertical: 'middle' };
    }
    celNum(tr.getCell(3), `COUNTIFS(${V('A')},${critRef})`, vSel.length, { color: 'FFFFFFFF', fill: NAVY });
    celNum(tr.getCell(4), `SUMIFS(${L('F')},${L('A')},${critRef})`, sL(() => true), { color: 'FFFFFFFF', fill: NAVY });
    celPct(tr.getCell(5), r, vSel.length, sL(() => true), { fill: NAVY, claro: true });
    colunas.forEach((c, j) => {
      celNum(
        tr.getCell(6 + j),
        `COUNTIFS(${V('F')},${lit(c.nome)},${V('A')},${critRef})`,
        cV((v) => v.status === c.nome),
        { color: 'FFFFFFFF', fill: NAVY },
      );
    });
    tr.height = 22;
  }

  // Cor do % por faixa (mesma regra do painel), condicional porque o valor muda com a unidade.
  if (linhasPct.length > 0) {
    const ini = HDR + 1, fim = r - (blocos.length > 0 ? 2 : 1);
    const rng = `E${ini}:E${fim}`;
    const f = (cond: string) => `AND(ISNUMBER(E${ini}),${cond})`;
    ws.addConditionalFormatting({
      ref: rng,
      rules: [
        { type: 'expression', priority: 1, formulae: [f(`E${ini}>=0.95`)], style: { font: { color: { argb: NAVY } } } },
        { type: 'expression', priority: 2, formulae: [f(`E${ini}>=0.85`)], style: { font: { color: { argb: AMBER } } } },
        { type: 'expression', priority: 3, formulae: [f(`E${ini}<0.85`)], style: { font: { color: { argb: ORANGE } } } },
      ],
    });
  }

  ws.columns = [
    { width: 16 }, { width: 44 }, { width: 11 }, { width: 10 }, { width: 12 },
    ...colunas.map(() => ({ width: 15 })),
    { width: 3 }, { width: 8, hidden: true },
  ];
  ws.pageSetup = { orientation: 'landscape', fitToPage: true, fitToWidth: 1, fitToHeight: 0 };

  const buf = await wb.xlsx.writeBuffer();
  const blob = new Blob([buf], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  const sufixo = unidades.length === 1 ? `_${unidades[0]!.codigo}` : '';
  a.download = `Quadro_de_Vagas${sufixo}_${new Date().toISOString().slice(0, 10)}.xlsx`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
