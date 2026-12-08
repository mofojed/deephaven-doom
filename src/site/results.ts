// Results of the last full benchmark runs, copied from the tables in README.md.
// Update these whenever the README tables change.

export const MEASURED_ON =
  "Measured in headless Chrome 158 on Linux, with an AMD Ryzen 9 3950X and an AMD Radeon RX 5600 XT, and averaged over 3 runs of 20 seconds per page.";

export const VERSIONS =
  "The grids are @deephaven/grid 1.34.3, AG Grid 31.3.1, Glide Data Grid 6.0.3 and regular-table 0.6.4.";

/** The cells the canvas grids draw a frame of Doom: 320 × 200 */
export const DOOM_CELLS = 64_000;

/** Doom pages: cells per frame, FPS, median and 95th percentile frame time (ms) */
export const DOOM: Record<string, { cells: number | null; size: string; fps: number; p50: number; p95: number }> = {
  deephaven: { cells: 64_000, size: "320 × 200", fps: 24.0, p50: 39, p95: 50 },
  "ag-grid": { cells: 16_000, size: "160 × 100", fps: 2.8, p50: 411, p95: 528 },
  "glide-grid": { cells: 64_000, size: "320 × 200", fps: 19.3, p50: 50, p95: 67 },
  "regular-table": { cells: 16_000, size: "160 × 100", fps: 3.3, p50: 294, p95: 328 },
  "direct-canvas": { cells: 64_000, size: "320 × 200", fps: 30.8, p50: 33, p95: 33 },
  // Copies the whole 640 × 400 frame, rather than drawing cells
  "canvas-image": { cells: null, size: "640 × 400", fps: 60.0, p50: 17, p95: 17 },
};

/** The cells each text benchmark draws a frame */
export const TEXT_SIZE = "100 × 50";

/** Text demos: FPS and main thread time per frame (ms), by demo and then grid */
export const TEXT: Record<string, Record<string, { fps: number; busy: number }>> = {
  matrix: {
    deephaven: { fps: 60.0, busy: 14.4 },
    "ag-grid": { fps: 15.0, busy: 67.1 },
    "glide-grid": { fps: 60.0, busy: 4.4 },
    "regular-table": { fps: 13.8, busy: 73.3 },
    canvas: { fps: 60.0, busy: 4.3 },
    none: { fps: 60.0, busy: 0.4 },
  },
  plasma: {
    deephaven: { fps: 55.0, busy: 16.7 },
    "ag-grid": { fps: 10.2, busy: 99.2 },
    "glide-grid": { fps: 57.4, busy: 11.0 },
    "regular-table": { fps: 9.8, busy: 103.3 },
    canvas: { fps: 60.0, busy: 8.6 },
    none: { fps: 60.0, busy: 0.9 },
  },
  donut: {
    deephaven: { fps: 55.5, busy: 18.1 },
    "ag-grid": { fps: 14.0, busy: 72.2 },
    "glide-grid": { fps: 60.0, busy: 9.1 },
    "regular-table": { fps: 11.6, busy: 87.7 },
    canvas: { fps: 60.0, busy: 8.8 },
    none: { fps: 60.0, busy: 7.1 },
  },
  fire: {
    deephaven: { fps: 60.0, busy: 14.7 },
    "ag-grid": { fps: 13.9, busy: 72.9 },
    "glide-grid": { fps: 60.0, busy: 6.1 },
    "regular-table": { fps: 12.3, busy: 82.3 },
    canvas: { fps: 60.0, busy: 6.9 },
    none: { fps: 60.0, busy: 0.4 },
  },
  terminal: {
    deephaven: { fps: 60.0, busy: 15.5 },
    "ag-grid": { fps: 17.1, busy: 59.0 },
    "glide-grid": { fps: 60.0, busy: 3.2 },
    "regular-table": { fps: 14.5, busy: 69.7 },
    canvas: { fps: 60.0, busy: 9.4 },
    none: { fps: 60.0, busy: 0.6 },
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
  deephaven: { wheelFps: 60.0, wheelBusy: 2.4, rowsPerStep: 10, firstRowsMs: 292, jumpFps: 60.0, jumpBusy: 8.5, rowsFromTarget: 0, rowsAtEnd: 43 },
  "ag-grid": { wheelFps: 52.8, wheelBusy: 18.5, rowsPerStep: 6_250, firstRowsMs: 397, jumpFps: 56.8, jumpBusy: 17.6, rowsFromTarget: 13, rowsAtEnd: 13 },
  "glide-grid": { wheelFps: 60.0, wheelBusy: 3.6, rowsPerStep: 10, firstRowsMs: 297, jumpFps: 60.0, jumpBusy: 7.9, rowsFromTarget: 11, rowsAtEnd: 43 },
  "regular-table": { wheelFps: 60.0, wheelBusy: 6.9, rowsPerStep: 20_002, firstRowsMs: 280, jumpFps: 60.0, jumpBusy: 12.7, rowsFromTarget: 44_337, rowsAtEnd: 45 },
  canvas: { wheelFps: 60.0, wheelBusy: 1.3, rowsPerStep: 10, firstRowsMs: 251, jumpFps: 60.0, jumpBusy: 4.3, rowsFromTarget: 0, rowsAtEnd: 44 },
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
    deephaven: p(275, 12, [33, 13], 13, [13, 12], 13, 60.0, 5.7),
    "ag-grid": p(482, 19, [51, 31], 25, [174, 105], 76, 16.0, 62.6),
    "glide-grid": p(281, 11, [12, 11], 13, [13, 13], 13, 60.0, 3.4),
    "regular-table": p(318, 9, [23, 19], 23, [15, 13], 14, 59.5, 8.3),
    canvas: p(228, 10, [6, 15], 15, [15, 15], 16, 60.0, 2.1),
  },
  "10000": {
    deephaven: p(264, 12, [6, 13], 13, [13, 14], 14, 60.0, 5.5),
    "ag-grid": p(548, 31, [39, 25], 21, [482, 421], 379, 4.4, 240.4),
    "glide-grid": p(279, 13, [13, 13], 13, [14, 13], 15, 60.0, 4.9),
    "regular-table": p(313, 9, [35, 29], 25, [19, 19], 20, 58.4, 10.2),
    canvas: p(242, 10, [15, 15], 16, [15, 16], 16, 60.0, 2.1),
  },
  "100000": {
    deephaven: p(286, 12, [7, 13], 13, [14, 13], 13, 60.0, 5.6),
    "ag-grid": p(1_614, 208, [36, 53], 32, [9_438, 9_273], 9_379, 0.1, 9_451.0),
    "glide-grid": p(296, 27, [12, 13], 14, [63, 56], 60, 45.0, 18.7),
    "regular-table": p(298, 9, [69, 66], 64, [65, 62], 62, 29.2, 30.3),
    canvas: p(232, 10, [9, 15], 15, [15, 16], 15, 60.0, 2.0),
  },
  "1000000": {
    deephaven: p(306, 12, [41, 12], 13, [13, 13], 14, 60.0, 5.7),
    "ag-grid": p(24_250, 1_778, [106, 83], 84, [null, null], null, null, null),
    "glide-grid": p(653, 218, [28, 23], 19, [412, 334], 298, 5.5, 181.2),
    "regular-table": p(388, 9, [464, 516], 478, [515, 468], 465, 1.9, 528.2),
    canvas: p(273, 10, [10, 15], 15, [16, 16], 16, 60.0, 2.1),
  },
};

