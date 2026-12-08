/** The pivot sizes to compare: N top-level rows by N top-level columns, before anything is expanded */
export const PIVOT_SIZES = [1_000, 10_000, 100_000, 1_000_000];
export const DEFAULT_PIVOT_SIZE = 1_000;
/** Expanding a row or column shows this many more under it */
export const CHILD_COUNT = 10;
/** Top-level rows and columns are depth 0. Their children are depth 1, and can expand once more, into depth 2. */
export const MAX_DEPTH = 2;

export const ROW_HEIGHT = 20;
export const HEADER_HEIGHT = 24;
export const ROW_HEADER_WIDTH = 200;
export const COLUMN_WIDTH = 150;
export const TABLE_WIDTH = 1400;
export const TABLE_HEIGHT = 900;
export { GRID_FONT as FONT } from "../grid-theme";

/** The header above the row labels */
export const CORNER_TEXT = "Account / Product";

/*
 * Each row or column is a node in a tree, identified by a key: a top-level item, one of its children, or one of
 * their children. The key packs the three indexes, with 0 for "none" in the lower two, so it fits in a number
 * and needs no objects.
 */
const PER_CHILD = CHILD_COUNT + 1;
const PER_TOP = PER_CHILD * PER_CHILD;

function nodeKey(top: number, child = -1, grandchild = -1): number {
  return top * PER_TOP + (child + 1) * PER_CHILD + (grandchild + 1);
}

export function keyDepth(key: number): number {
  if (key % PER_CHILD !== 0) {
    return 2;
  }
  return key % PER_TOP === 0 ? 0 : 1;
}

/** The path to a node, counting from 1, e.g. 5, 5.3 or 5.3.7 */
function keyPath(key: number): string {
  const top = Math.floor(key / PER_TOP);
  const child = Math.floor(key / PER_CHILD) % PER_CHILD;
  const grandchild = key % PER_CHILD;
  let path = `${top + 1}`;
  if (child > 0) {
    path += `.${child}`;
  }
  if (grandchild > 0) {
    path += `.${grandchild}`;
  }
  return path;
}

function popCount(mask: number): number {
  let count = 0;
  for (let m = mask; m !== 0; m &= m - 1) {
    count += 1;
  }
  return count;
}

/**
 * The rows or the columns of the pivot: `size` top-level items, each of which expands into CHILD_COUNT children, each
 * of which expands into CHILD_COUNT more. Only the expanded items are stored, so a lookup takes a binary search over
 * them, however many items there are.
 */
export class PivotAxis {
  /** The expanded top-level items, in order */
  private tops: number[] = [];

  /** For each expanded top-level item, a bit for each of its expanded children */
  private childMasks: number[] = [];

  /** For each expanded top-level item, how many more items are showing because of the expanded items before it */
  private extraBefore: number[] = [];

  /** How many items are showing */
  count: number;

  constructor(readonly size: number) {
    this.count = size;
  }

  private groupSize(k: number): number {
    return 1 + CHILD_COUNT + CHILD_COUNT * popCount(this.childMasks[k]);
  }

  private update(): void {
    let extra = 0;
    for (let k = 0; k < this.tops.length; k += 1) {
      this.extraBefore[k] = extra;
      extra += this.groupSize(k) - 1;
    }
    this.extraBefore.length = this.tops.length;
    this.count = this.size + extra;
  }

  /** The last expanded top-level item that starts at or before the index, or -1 */
  private groupAtOrBefore(index: number): number {
    let low = 0;
    let high = this.tops.length - 1;
    let result = -1;
    while (low <= high) {
      const mid = (low + high) >> 1;
      if (this.tops[mid] + this.extraBefore[mid] <= index) {
        result = mid;
        low = mid + 1;
      } else {
        high = mid - 1;
      }
    }
    return result;
  }

  private expandedIndex(top: number): number {
    let low = 0;
    let high = this.tops.length - 1;
    while (low <= high) {
      const mid = (low + high) >> 1;
      if (this.tops[mid] === top) {
        return mid;
      }
      if (this.tops[mid] < top) {
        low = mid + 1;
      } else {
        high = mid - 1;
      }
    }
    return -1;
  }

  /** The key of the item showing at an index */
  keyAt(index: number): number {
    const k = this.groupAtOrBefore(index);
    if (k < 0) {
      return nodeKey(index);
    }
    const top = this.tops[k];
    const offset = index - top - this.extraBefore[k];
    const groupSize = this.groupSize(k);
    if (offset >= groupSize) {
      return nodeKey(index - this.extraBefore[k] - (groupSize - 1));
    }
    if (offset === 0) {
      return nodeKey(top);
    }
    const mask = this.childMasks[k];
    let remaining = offset - 1;
    for (let child = 0; child < CHILD_COUNT; child += 1) {
      if (remaining === 0) {
        return nodeKey(top, child);
      }
      remaining -= 1;
      if ((mask & (1 << child)) !== 0) {
        if (remaining < CHILD_COUNT) {
          return nodeKey(top, child, remaining);
        }
        remaining -= CHILD_COUNT;
      }
    }
    throw new Error(`No item at ${index}`);
  }

  depth(index: number): number {
    return keyDepth(this.keyAt(index));
  }

  /**
   * The first and last index showing the item at an index, or its ancestor at a shallower level, and everything
   * expanded under it. The level must be no deeper than the item's.
   */
  subtreeRange(index: number, level: number): [number, number] {
    const k = this.groupAtOrBefore(index);
    if (k < 0) {
      return [index, index];
    }
    const start = this.tops[k] + this.extraBefore[k];
    const groupSize = this.groupSize(k);
    if (index - start >= groupSize) {
      return [index, index];
    }
    if (level === 0) {
      return [start, start + groupSize - 1];
    }
    const mask = this.childMasks[k];
    let childStart = start + 1;
    for (let child = 0; child < CHILD_COUNT; child += 1) {
      const size = (mask & (1 << child)) !== 0 ? 1 + CHILD_COUNT : 1;
      if (index < childStart + size) {
        return level === 1 ? [childStart, childStart + size - 1] : [index, index];
      }
      childStart += size;
    }
    throw new Error(`No item at ${index}`);
  }

  isExpandable(index: number): boolean {
    return this.depth(index) < MAX_DEPTH;
  }

  isExpanded(index: number): boolean {
    const key = this.keyAt(index);
    const k = this.expandedIndex(Math.floor(key / PER_TOP));
    switch (keyDepth(key)) {
      case 0:
        return k >= 0;
      case 1:
        return (this.childMasks[k] & (1 << ((Math.floor(key / PER_CHILD) % PER_CHILD) - 1))) !== 0;
      default:
        return false;
    }
  }

  /** Expands or collapses the item at an index. Returns false if it can't expand. */
  toggle(index: number): boolean {
    const key = this.keyAt(index);
    const top = Math.floor(key / PER_TOP);
    const k = this.expandedIndex(top);
    switch (keyDepth(key)) {
      case 0:
        if (k >= 0) {
          // Collapsing forgets which children were expanded
          this.tops.splice(k, 1);
          this.childMasks.splice(k, 1);
        } else {
          const at = this.groupAtOrBefore(index) + 1;
          this.tops.splice(at, 0, top);
          this.childMasks.splice(at, 0, 0);
        }
        break;
      case 1:
        this.childMasks[k] ^= 1 << ((Math.floor(key / PER_CHILD) % PER_CHILD) - 1);
        break;
      default:
        return false;
    }
    this.update();
    return true;
  }
}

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

/** The label of a row, one account or a sub-account of one */
export function rowLabel(key: number): string {
  return `Account ${keyPath(key)}`;
}

/** The label of a column, one product or a variant of one */
export function columnLabel(key: number): string {
  return `Product ${keyPath(key)}`;
}

/** A label with an arrow that shows whether it can expand or collapse, for grids without their own */
export function toggleLabel(label: string, axis: PivotAxis, index: number): string {
  if (!axis.isExpandable(index)) {
    return label;
  }
  return `${axis.isExpanded(index) ? "▾" : "▸"} ${label}`;
}

/** A row label indented by its depth, with an arrow if it can expand, for grids without their own tree */
export function indentedRowLabel(rows: PivotAxis, index: number): string {
  const key = rows.keyAt(index);
  const indent = "\u00a0\u00a0\u00a0\u00a0".repeat(keyDepth(key));
  const arrow = rows.isExpandable(index) ? (rows.isExpanded(index) ? "▾ " : "▸ ") : "\u00a0\u00a0\u00a0";
  return `${indent}${arrow}${rowLabel(key)}`;
}

/**
 * The quantity an account traded in a product. Totals for higher levels are bigger, but made up rather than summed,
 * so any cell is as quick to get as any other. A quarter of the cells with no totals are blank, like a real pivot.
 */
export function cellText(rowKey: number, columnKey: number): string {
  const h = hash(rowKey, columnKey);
  const level = 2 * MAX_DEPTH - keyDepth(rowKey) - keyDepth(columnKey);
  if (level === 0 && h % 4 === 0) {
    return "";
  }
  return withCommas((((h >>> 2) % 1000) + 1) * 10 ** (level + 1));
}

export type PivotRange = { top: number; bottom: number; left: number; right: number };

/** How the benchmark drives a pivot. Columns count the value columns only, not the row labels. */
export type PivotController = {
  scrollToCell(row: number, column: number): void;
  /** The first and last rows and value columns the grid is showing, or null if it hasn't drawn any yet */
  visibleRange(): PivotRange | null;
  /** Expands or collapses a row, the way clicking it does */
  toggleRow(row: number): void;
  /** Expands or collapses a column, the way clicking its header does */
  toggleColumn(column: number): void;
};

export type PivotTableProps = {
  rows: PivotAxis;
  columns: PivotAxis;
  setController: (controller: PivotController | null) => void;
};
