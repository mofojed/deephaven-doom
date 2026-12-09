// The pages in bench.html, as the site shows them. This is plain data, so the site doesn't
// import the grids: keep the ids in step with src/main.tsx, src/text-demos, src/big-table and
// src/pivot-table.

export type SuiteId = "doom" | "text" | "scroll" | "pivot";

export type Option = { id: string; name: string; note?: string };

export type Grid = Option & {
  /** A baseline, not a grid */
  baseline?: boolean;
  /** How this grid draws the suite's page */
  how: string;
};

export type Suite = {
  id: SuiteId;
  /** Short name, for the selector */
  name: string;
  /** Heading of its benchmarks */
  heading: string;
  grids: Grid[];
  /** What the second selector picks, e.g. the demo or the number of rows */
  variantLabel?: string;
  variants?: Option[];
  defaultVariant?: string;
};

export type Selection = { suite: SuiteId; grid: string; variant?: string };

export const REPO_URL = "https://github.com/mofojed/deephaven-doom";
export const GRID_URL = "https://deephaven.io/community/oss/grid/";
export const GRID_SOURCE_URL = "https://github.com/deephaven/web-client-ui/tree/main/packages/grid";
export const GLIDE_DOOM_URL = "https://github.com/glideapps/glide-data-grid/releases/tag/v6.0.0";

/** Each grid's home page */
export const GRID_URLS: Record<string, string> = {
  deephaven: GRID_URL,
  "ag-grid": "https://www.ag-grid.com/",
  "glide-grid": "https://grid.glideapps.com/",
  "regular-table": "https://github.com/finos/regular-table",
};

/**
 * Each grid's colour in the charts, the same on every chart. The first four categorical slots
 * of the dataviz skill's dark palette, which pass its colour-blindness checks on the site's
 * surface. Baselines are grey.
 */
export const GRID_COLORS: Record<string, string> = {
  deephaven: "#3987e5",
  "ag-grid": "#d95926",
  "glide-grid": "#199e70",
  "regular-table": "#c98500",
};
export const BASELINE_COLOR = "#8c909a";
export const gridColor = (id: string) => GRID_COLORS[id] ?? BASELINE_COLOR;
export const PR_URL = "https://github.com/deephaven/web-client-ui/pull/2874";
export const sourceUrl = (path: string) => `${REPO_URL}/${path.endsWith("/") ? "tree" : "blob"}/main/${path.replace(/\/$/, "")}`;

export const SUITES: Suite[] = [
  {
    id: "doom",
    name: "Doom",
    heading: "Doom",
    grids: [
      {
        id: "deephaven",
        name: "@deephaven/grid",
        note: "320 × 200 cells",
        how: "A GridModel returns each cell's colour from the frame, and the grid redraws every frame. You can still resize columns and select cells while you play.",
      },
      {
        id: "ag-grid",
        name: "AG Grid",
        note: "160 × 100 cells",
        how: "Each frame copies the colours into the row data and calls refreshCells({ force: true }). Half the resolution of the canvas grids, and it's still choppy.",
      },
      {
        id: "glide-grid",
        name: "Glide Data Grid",
        note: "320 × 200 cells",
        how: "A custom cell fills itself with its colour, and updateCells() redraws only the cells that changed since the last frame.",
      },
      {
        id: "regular-table",
        name: "regular-table",
        note: "160 × 100 cells",
        how: "A DOM table at half resolution. It's slow enough that the page drops frames that arrive while it's still drawing.",
      },
      {
        id: "direct-canvas",
        name: "Canvas, cell by cell",
        note: "320 × 200 cells",
        baseline: true,
        how: "Not a grid. It fills a rectangle on a canvas for each cell, which is what a canvas grid does at minimum.",
      },
      {
        id: "canvas-image",
        name: "Canvas, putImageData",
        note: "the whole frame",
        baseline: true,
        how: "Not a grid. It copies the whole frame onto a canvas with putImageData, the fastest way to show it.",
      },
    ],
  },
  {
    id: "text",
    name: "Text benchmarks",
    heading: "Text benchmarks",
    variantLabel: "Demo",
    defaultVariant: "doom-ascii",
    variants: [
      { id: "doom-ascii", name: "ASCII Doom", note: "Playable Doom in characters, picked by each pixel's brightness. Doom only draws 35 frames a second." },
      { id: "terminal", name: "Market terminal", note: "100 price ticks a second, flashing green and red, with sparklines and a news crawl. The closest thing here to a normal grid." },
      { id: "plasma", name: "ASCII plasma", note: "The old demoscene plasma in rainbow characters. Every cell changes every frame." },
      { id: "matrix", name: "Matrix rain", note: "Green katakana falling down each column. Most cells are blank." },
      { id: "donut", name: "Spinning donut", note: "A shaded torus tumbling in 3D. The maths alone takes about 7 ms a frame." },
      { id: "fire", name: "Doom fire", note: "The fire from the PlayStation port of Doom, which burns out and relights every 11 seconds." },
      { id: "doom-dots", name: "Doom dots", note: "Playable Doom with a coloured dot in every cell, like an LED wall. Doom only draws 35 frames a second." },
    ],
    grids: [
      {
        id: "deephaven",
        name: "@deephaven/grid",
        how: "A GridModel reads each cell's character and colours from the frame, then forceUpdate() redraws every cell.",
      },
      {
        id: "ag-grid",
        name: "AG Grid",
        how: "Copies the characters into the row data, with a cellStyle for the colours, then calls refreshCells({ force: true }).",
      },
      {
        id: "glide-grid",
        name: "Glide Data Grid",
        how: "Built-in text cells with a themeOverride for the colours, then updateCells() with only the cells that changed.",
      },
      {
        id: "regular-table",
        name: "regular-table",
        how: "A data listener for the characters and a style listener for the colours, then draw(). It skips frames while it draws.",
      },
      {
        id: "canvas",
        name: "Canvas, fillText",
        baseline: true,
        how: "Not a grid. It calls fillText for each cell straight onto a canvas.",
      },
      {
        id: "none",
        name: "No grid",
        baseline: true,
        how: "Draws nothing. It shows how long the demo itself takes to make each frame.",
      },
    ],
  },
  {
    id: "scroll",
    name: "A billion rows",
    heading: "Scrolling a billion rows",
    variantLabel: "Rows",
    defaultVariant: "1000000000",
    variants: [
      { id: "1000", name: "1 thousand" },
      { id: "1000000", name: "1 million" },
      { id: "1000000000", name: "1 billion" },
    ],
    grids: [
      {
        id: "deephaven",
        name: "@deephaven/grid",
        how: "A GridModel with a billion rows. The grid draws its own scroll bars and keeps track of the top row itself, so you can reach every row.",
      },
      {
        id: "ag-grid",
        name: "AG Grid",
        how: "The infinite row model, which loads 100 rows at a time as they scroll into view. At a billion rows a wheel step skips thousands of rows, and the very end of the table shows only 13.",
      },
      {
        id: "glide-grid",
        name: "Glide Data Grid",
        how: "Text cells from getCellContent. The wheel moves exactly the right number of rows, but scrollTo() can't reach past the browser's height limit, so jumps move the scroll bar instead.",
      },
      {
        id: "regular-table",
        name: "regular-table",
        how: "A data listener that returns the rows in view. It scales its scrolling even at a million rows: a wheel step moves 20 rows, and 20,000 at a billion.",
      },
      {
        id: "canvas",
        name: "Canvas",
        baseline: true,
        how: "Not a grid. It draws the rows in view straight onto a canvas and scrolls by the wheel's delta.",
      },
    ],
  },
  {
    id: "pivot",
    name: "Pivot tables",
    heading: "Pivot tables",
    variantLabel: "Size",
    defaultVariant: "1000",
    variants: [
      { id: "1000", name: "1,000 × 1,000" },
      { id: "10000", name: "10,000 × 10,000" },
      { id: "100000", name: "100,000 × 100,000" },
      { id: "1000000", name: "1,000,000 × 1,000,000" },
    ],
    grids: [
      {
        id: "deephaven",
        name: "@deephaven/grid",
        how: "An ExpandableGridModel, so the grid draws the tree of accounts and expands them itself. The products have a header row for each level, like the Deephaven pivot plugin, and it only asks about the columns in view, so a column expands just as fast at any size.",
      },
      {
        id: "ag-grid",
        name: "AG Grid",
        how: "The infinite row model, reloaded with refreshInfiniteCache() when a row expands. Expanding a product replaces the ColDef of every column, which takes about half a second with 100,000 columns, and about 5 seconds with 1,000,000.",
      },
      {
        id: "glide-grid",
        name: "Glide Data Grid",
        how: "Expanding changes the row count, or the columns array, which needs an entry for every column, and passes a new getCellContent so the grid redraws.",
      },
      {
        id: "regular-table",
        name: "regular-table",
        how: "Expanding changes the number of rows or columns the data listener reports, then calls draw().",
      },
      {
        id: "canvas",
        name: "Canvas",
        baseline: true,
        how: "Not a grid. It draws the cells in view straight onto a canvas and redraws after expanding.",
      },
    ],
  },
];

export function getSuite(id: SuiteId): Suite {
  return SUITES.find((suite) => suite.id === id) ?? SUITES[0];
}

/** Does the page play Doom, with sound? */
export function hasSound({ suite, variant }: Selection): boolean {
  return suite === "doom" || (suite === "text" && variant?.startsWith("doom") === true);
}

/** Fills in a missing or unknown grid or variant */
export function resolveSelection(selection: Partial<Selection>): Selection {
  const suite = SUITES.find(({ id }) => id === selection.suite) ?? SUITES[0];
  const grid = suite.grids.find(({ id }) => id === selection.grid) ?? suite.grids[0];
  const variant =
    suite.variants == null
      ? undefined
      : (suite.variants.find(({ id }) => id === selection.variant) ?? suite.variants.find(({ id }) => id === suite.defaultVariant))?.id;
  return { suite: suite.id, grid: grid.id, variant };
}

/** The route of the page in bench.html */
export function benchRoute({ suite, grid, variant }: Selection): string {
  switch (suite) {
    case "doom":
      return grid === "deephaven" ? "/" : `/${grid}`;
    case "text":
      return `/text/${variant}/${grid}`;
    case "scroll":
      return `/scroll/${grid}?rows=${variant}`;
    case "pivot":
      return `/pivot/${grid}?n=${variant}`;
  }
}

/** The route of the page on the site */
export function siteRoute({ suite, grid, variant }: Selection): string {
  switch (suite) {
    case "doom":
      return `/doom/${grid}`;
    case "text":
      return `/text/${variant}/${grid}`;
    case "scroll":
      return `/scroll/${grid}?rows=${variant}`;
    case "pivot":
      return `/pivot/${grid}?n=${variant}`;
  }
}

export const BENCH_URL = `${import.meta.env.BASE_URL}bench.html`;
