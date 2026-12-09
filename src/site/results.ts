// Results of the last full benchmark runs, copied from the tables in README.md.
// Update these whenever the README tables change.

export const MEASURED_ON =
  "Measured in headless Chrome 158 on Linux, with an AMD Ryzen 9 3950X and an AMD Radeon RX 5600 XT, and averaged over 3 runs of 20 seconds per page.";

export const VERSIONS =
  "The grids are @deephaven/grid 1.36.0, AG Grid 37.0.0, Glide Data Grid 6.0.3 and regular-table 0.9.2.";

/** The cells the canvas grids draw a frame of Doom: 320 × 200 */
export const DOOM_CELLS = 64_000;

/** Doom pages: cells per frame, FPS, median and 95th percentile frame time (ms) */
export const DOOM: Record<string, { cells: number | null; size: string; fps: number; p50: number; p95: number }> = {
  deephaven: { cells: 64_000, size: "320 × 200", fps: 23.3, p50: 50, p95: 50 },
  "ag-grid": { cells: 16_000, size: "160 × 100", fps: 4.1, p50: 356, p95: 505 },
  "glide-grid": { cells: 64_000, size: "320 × 200", fps: 19.8, p50: 50, p95: 67 },
  "regular-table": { cells: 16_000, size: "160 × 100", fps: 3.5, p50: 283, p95: 328 },
  "direct-canvas": { cells: 64_000, size: "320 × 200", fps: 31.5, p50: 33, p95: 33 },
  // Copies the whole 640 × 400 frame, rather than drawing cells
  "canvas-image": { cells: null, size: "640 × 400", fps: 60.0, p50: 17, p95: 17 },
};

/** The cells each text benchmark draws a frame */
export const TEXT_SIZE = "100 × 50";

/** Text demos: FPS and main thread time per frame (ms), by demo and then grid */
export const TEXT: Record<string, Record<string, { fps: number; busy: number }>> = {
  matrix: {
    deephaven: { fps: 60.0, busy: 8.5 },
    "ag-grid": { fps: 14.8, busy: 68.2 },
    "glide-grid": { fps: 60.0, busy: 4.3 },
    "regular-table": { fps: 14.7, busy: 68.6 },
    canvas: { fps: 60.0, busy: 4.0 },
    none: { fps: 60.0, busy: 0.3 },
  },
  plasma: {
    deephaven: { fps: 59.3, busy: 15.7 },
    "ag-grid": { fps: 10.5, busy: 96.2 },
    "glide-grid": { fps: 58.4, busy: 10.7 },
    "regular-table": { fps: 10.8, busy: 93.9 },
    canvas: { fps: 60.0, busy: 8.2 },
    none: { fps: 60.0, busy: 0.9 },
  },
  donut: {
    deephaven: { fps: 60.0, busy: 10.7 },
    "ag-grid": { fps: 13.6, busy: 74.0 },
    "glide-grid": { fps: 60.0, busy: 9.1 },
    "regular-table": { fps: 13.6, busy: 74.4 },
    canvas: { fps: 60.0, busy: 8.8 },
    none: { fps: 60.0, busy: 7.1 },
  },
  fire: {
    deephaven: { fps: 60.0, busy: 8.8 },
    "ag-grid": { fps: 13.3, busy: 76.1 },
    "glide-grid": { fps: 60.0, busy: 5.9 },
    "regular-table": { fps: 13.4, busy: 75.8 },
    canvas: { fps: 60.0, busy: 6.7 },
    none: { fps: 60.0, busy: 0.4 },
  },
  terminal: {
    deephaven: { fps: 60.0, busy: 9.7 },
    "ag-grid": { fps: 16.4, busy: 61.4 },
    "glide-grid": { fps: 60.0, busy: 2.9 },
    "regular-table": { fps: 16.3, busy: 62.1 },
    canvas: { fps: 60.0, busy: 9.3 },
    none: { fps: 60.0, busy: 0.6 },
  },
  "doom-ascii": {
    deephaven: { fps: 60.0, busy: 10.1 },
    "ag-grid": { fps: 10.0, busy: 101.8 },
    "glide-grid": { fps: 60.0, busy: 8.6 },
    "regular-table": { fps: 10.3, busy: 98.8 },
    canvas: { fps: 60.0, busy: 8.6 },
    none: { fps: 60.0, busy: 2.0 },
  },
  "doom-dots": {
    deephaven: { fps: 60.0, busy: 9.7 },
    "ag-grid": { fps: 12.7, busy: 79.5 },
    "glide-grid": { fps: 60.0, busy: 8.6 },
    "regular-table": { fps: 14.1, busy: 71.9 },
    canvas: { fps: 60.0, busy: 8.9 },
    none: { fps: 60.0, busy: 1.9 },
  },
};

export type ScrollResult = {
  /** Wheel scrolling */
  wheelFps: number;
  wheelBusy: number;
  rowsPerStep: number;
  /** Opening the table */
  firstRowsMs: number;
  /** Jumping to a random row every frame */
  jumpFps: number;
  jumpBusy: number;
  rowsFromTarget: number;
  rowsAtEnd: number;
};

/** Billion row table, measured with 1,000,000,000 rows */
export const SCROLL_ROWS = 1_000_000_000;
export const SCROLL: Record<string, ScrollResult> = {
  deephaven: { wheelFps: 60.0, wheelBusy: 2.6, rowsPerStep: 10, firstRowsMs: 279, jumpFps: 60.0, jumpBusy: 9.1, rowsFromTarget: 0, rowsAtEnd: 43 },
  "ag-grid": { wheelFps: 49.4, wheelBusy: 19.8, rowsPerStep: 6_250, firstRowsMs: 382, jumpFps: 56.7, jumpBusy: 17.6, rowsFromTarget: 13, rowsAtEnd: 13 },
  "glide-grid": { wheelFps: 60.0, wheelBusy: 3.9, rowsPerStep: 10, firstRowsMs: 297, jumpFps: 60.0, jumpBusy: 8.1, rowsFromTarget: 11, rowsAtEnd: 43 },
  "regular-table": { wheelFps: 59.9, wheelBusy: 8.5, rowsPerStep: 20_002, firstRowsMs: 255, jumpFps: 60.0, jumpBusy: 10.5, rowsFromTarget: 34, rowsAtEnd: 44 },
  canvas: { wheelFps: 60.0, wheelBusy: 1.3, rowsPerStep: 10, firstRowsMs: 229, jumpFps: 60.0, jumpBusy: 4.7, rowsFromTarget: 0, rowsAtEnd: 44 },
};

/** How long the benchmark waits for a pivot to expand before giving up on it */
export const PIVOT_TIMEOUT_MS = 120_000;

/**
 * A pivot's results. Expanding a column is null if it timed out, and the column measures after it are null too, since
 * the benchmark skips them.
 */
export type PivotResult = {
  firstCellsMs: number;
  heapMb: number;
  /** Expand a row, then its child */
  expandRow: [number, number];
  collapseRow: number;
  /** Expand a column, then its child */
  expandColumn: [number | null, number | null];
  collapseColumn: number | null;
  /** Toggling a row and a column every frame */
  toggleFps: number | null;
  toggleBusy: number | null;
};

const p = (
  firstCellsMs: number,
  heapMb: number,
  expandRow: [number, number],
  collapseRow: number,
  expandColumn: [number | null, number | null],
  collapseColumn: number | null,
  toggleFps: number | null,
  toggleBusy: number | null,
): PivotResult => ({ firstCellsMs, heapMb, expandRow, collapseRow, expandColumn, collapseColumn, toggleFps, toggleBusy });

/** Pivot tables, by N and then grid */
export const PIVOT: Record<string, Record<string, PivotResult>> = {
  "1000": {
    deephaven: p(279, 10, [28, 14], 14, [13, 14], 14, 60.0, 6.5),
    "ag-grid": p(395, 20, [34, 21], 20, [54, 46], 39, 39.2, 23.8),
    "glide-grid": p(254, 9, [11, 13], 14, [13, 14], 14, 60.0, 2.7),
    "regular-table": p(284, 8, [22, 23], 13, [14, 13], 14, 60.0, 6.5),
    canvas: p(235, 8, [12, 16], 15, [16, 16], 16, 60.0, 2.2),
  },
  "10000": {
    deephaven: p(266, 10, [10, 14], 14, [14, 14], 14, 60.0, 6.2),
    "ag-grid": p(429, 20, [37, 24], 19, [108, 83], 76, 24.1, 39.7),
    "glide-grid": p(262, 12, [11, 13], 14, [15, 14], 15, 60.0, 4.8),
    "regular-table": p(280, 8, [13, 14], 14, [13, 14], 14, 60.0, 6.5),
    canvas: p(255, 8, [11, 16], 16, [16, 16], 16, 60.0, 2.4),
  },
  "100000": {
    deephaven: p(265, 10, [9, 14], 14, [14, 14], 14, 60.0, 6.2),
    "ag-grid": p(802, 89, [36, 21], 20, [516, 444], 453, 3.4, 302.2),
    "glide-grid": p(314, 26, [13, 13], 14, [56, 56], 66, 46.5, 18.0),
    "regular-table": p(286, 8, [10, 14], 14, [14, 14], 14, 59.9, 7.9),
    canvas: p(233, 8, [10, 15], 15, [16, 16], 16, 60.0, 2.3),
  },
  "1000000": {
    deephaven: p(269, 10, [9, 14], 14, [13, 13], 14, 60.0, 6.3),
    "ag-grid": p(4_839, 809, [60, 51], 49, [4_714, 5_189], 4_591, 0.2, 4_636.8),
    "glide-grid": p(609, 218, [27, 24], 17, [397, 336], 295, 5.7, 178.7),
    "regular-table": p(289, 8, [53, 51], 52, [51, 53], 52, 32.7, 26.6),
    canvas: p(227, 8, [12, 16], 16, [16, 16], 16, 60.0, 2.4),
  },
};

