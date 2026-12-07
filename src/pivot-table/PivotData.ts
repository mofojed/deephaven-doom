/** The pivot sizes to compare: N rows by N columns */
export const PIVOT_SIZES = [100, 1_000, 1_000_000];
export const DEFAULT_PIVOT_SIZE = 1_000;

export const ROW_HEIGHT = 20;
export const HEADER_HEIGHT = 24;
export const ROW_HEADER_WIDTH = 130;
export const COLUMN_WIDTH = 120;
export const TABLE_WIDTH = 1400;
export const TABLE_HEIGHT = 900;
export const FONT = "12px Arial, sans-serif";

/** The header above the row labels */
export const CORNER_TEXT = "Account / Product";

/** A well mixed 32-bit hash of a row and column, so every cell gets stable pseudo-random data */
function hash(row: number, column: number): number {
  let h = Math.imul(row ^ 0x5bd1e995, 0x85ebca6b) ^ Math.imul(column + 1, 0xc2b2ae35);
  h ^= h >>> 16;
  h = Math.imul(h, 0x7feb352d);
  h ^= h >>> 15;
  h = Math.imul(h, 0x846ca68b);
  h ^= h >>> 16;
  return h >>> 0;
}

function withCommas(value: number): string {
  const text = `${Math.floor(value)}`;
  let result = "";
  for (let i = 0; i < text.length; i += 1) {
    if (i > 0 && (text.length - i) % 3 === 0) {
      result += ",";
    }
    result += text[i];
  }
  return result;
}

/** The label of a row of the pivot, one account */
export function rowHeaderText(row: number): string {
  return `Account ${withCommas(row + 1)}`;
}

/** The label of a column of the pivot, one product */
export function columnHeaderText(column: number): string {
  return `Product ${withCommas(column + 1)}`;
}

/**
 * The total quantity an account traded in a product. A quarter of the pairs never traded, so they're blank, like a
 * real pivot. Computed from the row and column, so any of a million by a million cells is as quick to get as any other.
 */
export function cellText(row: number, column: number): string {
  const h = hash(row, column);
  if (h % 4 === 0) {
    return "";
  }
  return withCommas(((h >>> 2) % 100_000) * 10);
}

export type PivotRange = { top: number; bottom: number; left: number; right: number };

/** How the benchmark drives a pivot. Columns count the value columns only, not the row labels. */
export type PivotController = {
  scrollToCell(row: number, column: number): void;
  /** The first and last rows and value columns the grid is showing, or null if it hasn't drawn any yet */
  visibleRange(): PivotRange | null;
};

export type PivotTableProps = {
  /** The pivot has this many rows and this many value columns */
  size: number;
  setController: (controller: PivotController | null) => void;
};
