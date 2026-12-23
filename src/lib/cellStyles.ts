import type React from 'react';

export type CellStyleColKey =
  | 'items'
  | 'description'
  | 'unit'
  | 'quantity'
  | 'materialPrice'
  | 'materialAmount'
  | 'laborPrice'
  | 'laborAmount'
  | 'total';

export interface CellColorStyle {
  bg?: string;
  fg?: string;
}

export type RowCellStyles = Partial<Record<CellStyleColKey, CellColorStyle>>;

export const CELL_STYLE_COL_KEYS: CellStyleColKey[] = [
  'items',
  'description',
  'unit',
  'quantity',
  'materialPrice',
  'materialAmount',
  'laborPrice',
  'laborAmount',
  'total',
];

/** Excel-style Theme Colors (10 columns × 6 rows: base + 5 tints/shades) */
export const EXCEL_THEME_COLORS: string[][] = [
  ['#ffffff', '#000000', '#e7e6e6', '#44546a', '#4472c4', '#ed7d31', '#a5a5a5', '#ffc000', '#5b9bd5', '#70ad47'],
  ['#f2f2f2', '#7f7f7f', '#d0cece', '#d6dce4', '#d9e1f2', '#fce4d6', '#ededed', '#fff2cc', '#ddebf7', '#e2efda'],
  ['#d9d9d9', '#595959', '#aeaaaa', '#acb9ca', '#b4c6e7', '#f8cbad', '#dbdbdb', '#ffe699', '#bdd7ee', '#c6e0b4'],
  ['#bfbfbf', '#3f3f3f', '#757171', '#8497b0', '#8ea9db', '#f4b084', '#c9c9c9', '#ffd966', '#9bc2e6', '#a9d08e'],
  ['#a6a6a6', '#262626', '#3a3838', '#333f4f', '#305496', '#c65911', '#7b7b7b', '#bf8f00', '#2f75b5', '#548235'],
  ['#7f7f7f', '#0d0d0d', '#161616', '#222b35', '#203764', '#833c0c', '#525252', '#806000', '#1f4e78', '#375623'],
];

/** Excel-style Standard Colors */
export const EXCEL_STANDARD_COLORS: string[] = [
  '#c00000',
  '#ff0000',
  '#ffc000',
  '#ffff00',
  '#92d050',
  '#00b050',
  '#00b0f0',
  '#0070c0',
  '#002060',
  '#7030a0',
];

export function cleanRowCellStyles(styles?: RowCellStyles | null): RowCellStyles | undefined {
  if (!styles || typeof styles !== 'object') return undefined;
  const cleaned: RowCellStyles = {};
  let hasAny = false;
  for (const col of CELL_STYLE_COL_KEYS) {
    const cell = styles[col];
    if (!cell || typeof cell !== 'object') continue;
    const bg = typeof cell.bg === 'string' && cell.bg.trim() ? cell.bg.trim() : undefined;
    const fg = typeof cell.fg === 'string' && cell.fg.trim() ? cell.fg.trim() : undefined;
    if (bg || fg) {
      cleaned[col] = { ...(bg ? { bg } : {}), ...(fg ? { fg } : {}) };
      hasAny = true;
    }
  }
  return hasAny ? cleaned : undefined;
}

interface SnapshotCellStylesPayload {
  v: 1;
  categories: {
    cellStyles?: RowCellStyles;
    items: (RowCellStyles | null)[];
  }[];
}

/**
 * Serializes category & item cell styles into a compact JSON string stored in DocumentRevision.snapshotData.
 * Returns null if no cell styles are set anywhere so documents without colors have zero overhead.
 */
export function serializeCategoriesCellStyles(
  categories: { cellStyles?: RowCellStyles; items?: { cellStyles?: RowCellStyles }[] }[]
): string | null {
  if (!Array.isArray(categories) || categories.length === 0) return null;
  let hasAnyStyle = false;
  const payload: SnapshotCellStylesPayload = {
    v: 1,
    categories: categories.map((cat) => {
      const catStyles = cleanRowCellStyles(cat.cellStyles);
      if (catStyles) hasAnyStyle = true;
      const items = (cat.items || []).map((it) => {
        const itStyles = cleanRowCellStyles(it.cellStyles);
        if (itStyles) hasAnyStyle = true;
        return itStyles || null;
      });
      return {
        ...(catStyles ? { cellStyles: catStyles } : {}),
        items,
      };
    }),
  };
  return hasAnyStyle ? JSON.stringify(payload) : null;
}

/**
 * Merges cellStyles stored in DocumentRevision.snapshotData back onto categories & items.
 * Preserves any cellStyles already present directly on categories/items (e.g. live preview state).
 */
export function hydrateCategoriesWithCellStyles<
  T extends { cellStyles?: RowCellStyles; items?: any[] }
>(categories: T[], snapshotData?: string | null): T[] {
  if (!Array.isArray(categories) || categories.length === 0) return categories;
  if (!snapshotData || typeof snapshotData !== 'string') return categories;

  let parsed: SnapshotCellStylesPayload | null = null;
  try {
    const obj = JSON.parse(snapshotData);
    if (obj && Array.isArray(obj.categories)) {
      parsed = obj as SnapshotCellStylesPayload;
    }
  } catch {
    return categories;
  }
  if (!parsed) return categories;

  return categories.map((cat, cIdx) => {
    const snapCat = parsed!.categories[cIdx];
    if (!snapCat) return cat;
    const mergedCatStyles = cleanRowCellStyles(cat.cellStyles) || cleanRowCellStyles(snapCat.cellStyles);
    const mergedItems = (cat.items || []).map((it, iIdx) => {
      const snapItemStyles = snapCat.items?.[iIdx];
      const mergedItemStyles = cleanRowCellStyles(it.cellStyles) || cleanRowCellStyles(snapItemStyles);
      return mergedItemStyles ? { ...it, cellStyles: mergedItemStyles } : it;
    });
    return {
      ...cat,
      ...(mergedCatStyles ? { cellStyles: mergedCatStyles } : {}),
      items: mergedItems,
    };
  });
}

/** Returns inline CSS properties for a single cell (with print-color-adjust exact for PDF). */
export function getCellInlineStyle(
  rowStyles: RowCellStyles | undefined,
  col: CellStyleColKey
): React.CSSProperties | undefined {
  const cell = rowStyles?.[col];
  if (!cell || (!cell.bg && !cell.fg)) return undefined;
  return {
    ...(cell.bg
      ? {
          backgroundColor: cell.bg,
          WebkitPrintColorAdjust: 'exact' as const,
          printColorAdjust: 'exact' as const,
        }
      : {}),
    ...(cell.fg ? { color: cell.fg } : {}),
  };
}
