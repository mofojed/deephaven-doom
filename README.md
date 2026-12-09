# Deephaven Doom

Inspired by the Doom easter egg on Glide Data Grid's site, which their [6.0 release notes](https://github.com/glideapps/glide-data-grid/releases/tag/v6.0.0) say only became possible once they made redrawing twice as fast. Renders Doom, cell by cell, in a few different grid components to compare how they perform. Click into the grid and then play Doom!

Note: This is simply done as a fun exercise, to benchmark the performance of different grid solutions. We do not recommend using a grid to play Doom. Now rip and tear!

Doom is the [WebAssembly port](https://github.com/mofojed/wasm-fizzbuzz/tree/main/doom) from `mofojed/wasm-fizzbuzz`, with sound effects and music. It plays the shareware `doom1.wad`.

## Running

```bash
npm install
npm run dev
```

Then open http://localhost:5173/deephaven-doom/ in your browser. That's the site, Doom Data Grid Bench: the page you pick running live at the top, with controls to switch benchmark, grid and demo under it, then charts of every benchmark result and what we learned. The site is in [src/site](src/site), and links to a page like `#/doom/ag-grid`, `#/text/matrix/deephaven`, `#/scroll/glide-grid?rows=1000000` or `#/pivot/ag-grid?n=10000`.

The site shows each page in an iframe of `bench.html`, so every page loads on its own and is torn down completely when you switch. The site itself doesn't animate, since the iframe shares its main thread. The benchmark loads the pages in `bench.html` straight, without the site. Each grid has its own page, which you pick with the part of the URL after `#`:

| Page                            | Route             | Cells per frame |  FPS | Median frame time | 95th percentile frame time |
| ------------------------------- | ----------------- | --------------: | ---: | ----------------: | -------------------------: |
| @deephaven/grid                 | `#/`              |          64,000 | 23.3 |             50 ms |                      50 ms |
| AG Grid                         | `#/ag-grid`       |          16,000 |  4.1 |            356 ms |                     505 ms |
| Glide Data Grid                 | `#/glide-grid`    |          64,000 | 19.8 |             50 ms |                      67 ms |
| regular-table                   | `#/regular-table` |          16,000 |  3.5 |            283 ms |                     328 ms |
| Canvas, cell by cell (baseline) | `#/direct-canvas` |          64,000 | 31.5 |             33 ms |                      33 ms |
| Canvas, putImageData (baseline) | `#/canvas-image`  |               – | 60.0 |             17 ms |                      17 ms |

There are also [text demos](#text-demos), at `#/text`, that draw coloured characters in every cell instead of coloured backgrounds, [a billion row table](#scrolling-a-billion-rows), at `#/scroll`, to compare scrolling, and [pivot tables](#pivot-tables) with rows and columns that expand, at `#/pivot`.

Doom renders at 640 × 400. Each cell takes the colour of one pixel from the frame, so the 320 × 200 pages show every other pixel, and the 160 × 100 pages show every fourth pixel. The FPS counter in the top left shows how many frames per second the page manages.

## Controls

**Arrow keys:** Walk around, navigate menu
**Enter:** Select option in menu
**Ctrl:** Shoot
**Spacebar:** Open doors
**Alt+Arrow Keys:** Strafe
**Escape:** Pause game

Browsers only play sound after you interact with the page, so the sound starts with your first key press. The @deephaven/grid page and the Doom text demos have a mute button, and on the site there's one under the demo.

## The grids

### @deephaven/grid

[http://localhost:5173/deephaven-doom/bench.html#/](http://localhost:5173/deephaven-doom/bench.html#/) plays Doom using the [@deephaven/grid](https://deephaven.io/grid/docs/) component. It is a canvas based grid solution, optimized for performance. With this solution, Doom is very playable, and you can do normal grid operations such as resizing/reordering columns/rows and cell selection. You can find the source for it in the [Deephaven web-client-ui repository](https://github.com/deephaven/web-client-ui/blob/main/packages/grid/README.md). The `DoomGridModel` in [src/deephaven-grid](src/deephaven-grid) gives each cell its colour from the frame, and the grid redraws on every frame.

![Running Doom in @deephaven/grid](doom-deephaven.png)

### AG Grid

[http://localhost:5173/deephaven-doom/bench.html#/ag-grid](http://localhost:5173/deephaven-doom/bench.html#/ag-grid) plays Doom using the [AG Grid](https://www.ag-grid.com/) component. AG Grid is a popular high-performance DOM based grid solution. With this solution, Doom is hardly playable and very choppy, even at half the resolution of the @deephaven/grid solution. You can resize/reorder columns, but it is very slow.

![Running Doom in AG Grid](doom-ag-grid.png)

### Glide Data Grid

[http://localhost:5173/deephaven-doom/bench.html#/glide-grid](http://localhost:5173/deephaven-doom/bench.html#/glide-grid) plays Doom using [Glide Data Grid](https://grid.glideapps.com/), another canvas based grid. Each cell is a custom cell that fills itself with its colour, and only the cells that changed since the last frame are updated.

### regular-table

[http://localhost:5173/deephaven-doom/bench.html#/regular-table](http://localhost:5173/deephaven-doom/bench.html#/regular-table) plays Doom using [regular-table](https://github.com/finos/regular-table), a DOM based `<table>` component, at half resolution. Drawing is so slow that the page drops frames that arrive while the table is still drawing.

### Canvas baselines

These two pages don't use a grid. They show how fast the frames could be drawn without one:

- [#/direct-canvas](http://localhost:5173/deephaven-doom/bench.html#/direct-canvas) draws each cell as a filled rectangle on a canvas, the way a canvas based grid draws its cells.
- [#/canvas-image](http://localhost:5173/deephaven-doom/bench.html#/canvas-image) copies the whole frame onto a canvas with `putImageData`, the fastest way to draw it.

## Text demos

Coloured backgrounds are only part of what a grid draws. Most grids spend their time drawing text, so these demos draw a coloured character in every cell of a 100 × 50 grid, 5,000 cells, with 12 × 18 px cells. Open http://localhost:5173/deephaven-doom/bench.html#/text, or go straight to a demo in a grid at `#/text/<demo>/<grid>`, e.g. [#/text/terminal/ag-grid](http://localhost:5173/deephaven-doom/bench.html#/text/terminal/ag-grid). Links at the top of the page switch between demos and grids.

| Demo                                                | `<demo>`     | What it draws                                                                                                                                                                                       |
| --------------------------------------------------- | ------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [Matrix rain](src/text-demos/demos/matrix.ts)       | `matrix`     | Streams of green katakana falling down each column, with white heads and fading trails. Most cells are blank.                                                                                       |
| [ASCII plasma](src/text-demos/demos/plasma.ts)      | `plasma`     | The demoscene plasma effect, drawn with denser characters for higher values and cycling rainbow colours. Every cell changes every frame.                                                            |
| [Spinning donut](src/text-demos/demos/donut.ts)     | `donut`      | A torus tumbling in 3D, lit and shaded with ASCII characters in rainbow colours. The 3D maths takes about 7 ms a frame, more than the other demos.                                                  |
| [Doom fire](src/text-demos/demos/fire.ts)           | `fire`       | The fire effect from the PlayStation port of Doom, drawn with characters on a black to white-hot palette. It burns out and reignites every 11 seconds.                                              |
| [Market terminal](src/text-demos/demos/terminal.ts) | `terminal`   | A trading terminal with 100 price ticks a second, prices that flash green or red as they change, sparklines, and a news crawl. Uses cell backgrounds as well as text, the closest to a normal grid. |
| [ASCII Doom](src/text-demos/demos/doom.ts)          | `doom-ascii` | Playable Doom, with each cell a character picked by the brightness of its pixel, coloured like the pixel.                                                                                           |
| [Doom dots](src/text-demos/demos/doom.ts)           | `doom-dots`  | Playable Doom, with a coloured `●` in every cell, like an LED wall.                                                                                                                                 |

Each demo is drawn in each of these:

| Grid                                                                   | `<grid>`        | How it draws a frame                                                                                                                                                                                                    |
| ---------------------------------------------------------------------- | --------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [@deephaven/grid](src/text-demos/grids/DeephavenTextGrid.tsx)          | `deephaven`     | A `GridModel` that reads the text, colour and background of each cell from the frame, then `forceUpdate()` to redraw every cell. Its renderer fills the whole cell background, without the 1px gap left for grid lines. |
| [AG Grid](src/text-demos/grids/AgGridTextGrid.tsx)                     | `ag-grid`       | Copies the characters into the row data, with a `cellStyle` for the colours, then `refreshCells({ force: true })`.                                                                                                      |
| [Glide Data Grid](src/text-demos/grids/GlideTextGrid.tsx)              | `glide-grid`    | Built-in text cells with a `themeOverride` for the colours, then `updateCells()` with only the cells that changed.                                                                                                      |
| [regular-table](src/text-demos/grids/RegularTableTextGrid.tsx)         | `regular-table` | A data listener for the characters and a style listener for the colours, then `draw()`. Frames are skipped while it draws.                                                                                              |
| [Canvas, fillText](src/text-demos/grids/CanvasTextGrid.tsx) (baseline) | `canvas`        | Not a grid: `fillText` for each cell straight onto a canvas.                                                                                                                                                            |
| [No grid](src/text-demos/grids/NoTextGrid.tsx) (baseline)              | `none`          | Draws nothing, to show how long the demo itself takes.                                                                                                                                                                  |

The demos animate by the clock, so a slow grid skips frames rather than slowing the demo down. Doom runs at its own speed, as on the other pages, so the Doom demos only change 35 times a second.

To add a demo, add a `TextDemo` to [src/text-demos/demos](src/text-demos/demos) and list it in `DEMOS` in [src/text-demos/demos/index.ts](src/text-demos/demos/index.ts). It gets a `TextFrame`, the characters, colours and backgrounds of every cell, and changes it on each frame. `animated()` in [src/text-demos/TextDemo.ts](src/text-demos/TextDemo.ts) calls an update function once per animation frame. To add a grid, add a component that takes `TextGridProps` to [src/text-demos/grids](src/text-demos/grids) and list it in `GRIDS` in [src/text-demos/grids/index.ts](src/text-demos/grids/index.ts). To benchmark them, add them to `TEXT_DEMOS` or `TEXT_GRIDS` in [scripts/benchmark.mjs](scripts/benchmark.mjs).

## Scrolling a billion rows

Grids are mostly used to scroll through tables, often big ones. These pages show a table of 1,000,000,000 made up trades with 14 columns in each grid. Every cell is computed from its row and column when the grid asks for it, so no rows are stored, and any row is as quick to show as any other. Open http://localhost:5173/deephaven-doom/bench.html#/scroll, or a grid at `#/scroll/<grid>?rows=<rows>`, e.g. [#/scroll/glide-grid?rows=1000000](http://localhost:5173/deephaven-doom/bench.html#/scroll/glide-grid?rows=1000000). Links at the top switch grids and the number of rows, and buttons jump to a random row or to the end.

| Grid                                                          | `<grid>`        | How it shows a billion rows                                                                                                                                                                            |
| ------------------------------------------------------------- | --------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| [@deephaven/grid](src/big-table/grids/DeephavenBigTable.tsx)  | `deephaven`     | A `GridModel` with a billion rows. It draws its own scroll bars, so scrolling isn't limited by the browser.                                                                                            |
| [AG Grid](src/big-table/grids/AgGridBigTable.tsx)             | `ag-grid`       | The infinite row model, which asks for blocks of 100 rows as they scroll into view. The client-side row model would need all billion rows in memory.                                                   |
| [Glide Data Grid](src/big-table/grids/GlideBigTable.tsx)      | `glide-grid`    | Text cells from `getCellContent`. Jumps use `scrollTo()`, or move the scroll bar in proportion when `scrollTo()` can't reach the row.                                                                  |
| [regular-table](src/big-table/grids/RegularTableBigTable.tsx) | `regular-table` | A data listener that returns the visible rows. It sizes its columns to fit their contents. Jumps use `scrollToCell()`, or move the scroll bar in proportion when `scrollToCell()` can't reach the row. |
| [Canvas](src/big-table/grids/CanvasBigTable.tsx) (baseline)   | `canvas`        | Not a grid: draws the visible rows straight onto a canvas, and scrolls by the wheel's delta. The least work a scroll can take.                                                                         |

The grids that scroll with the browser's own scrolling can't scroll through a billion rows the usual way. A billion 20 px rows are 20 billion pixels tall, and Chrome won't make an element taller than 33,554,428 pixels, about 1.7 million rows. So:

- **AG Grid** and **regular-table** scale the scroll position, so that each pixel of scrolling moves through many rows. At a billion rows, one 200 px wheel step moves AG Grid about 6,000 rows and regular-table about 20,000, so you can't scroll to the next few rows. Jumping to a row lands near it rather than on it. At a billion rows, AG Grid only shows the last 13 rows at the end of the table and leaves the rest of the table blank, and nearby rows can overlap. regular-table scales its scrolling at a million rows too, but since 0.9 its `scrollToCell()` doesn't: it scrolls the row's position in pixels, so `scrollToCell()` any row past about the first 500,000 goes to the end of the table.
- **Glide Data Grid** stacks spacer elements to make the scroll area, and scrolls normally until a jump of more than 2,000 px, which it maps in proportion onto the whole table. Wheel scrolling moves the exact number of rows. `scrollTo()` works out the scroll position in pixels, which the browser cuts down to its limit, so `scrollTo()` any row past about the first 1.7 million goes to the end of the table.
- **@deephaven/grid** and the canvas baseline track the top row themselves, so every row is reachable, row by row.

To add a grid, add a component that takes `BigTableProps` to [src/big-table/grids](src/big-table/grids) and list it in `GRIDS` in [src/big-table/BigTablePage.tsx](src/big-table/BigTablePage.tsx). It gets the number of rows, takes each cell's text from `cellText()` in [src/big-table/BigTableData.ts](src/big-table/BigTableData.ts), and passes `setController` a way to jump to a row and to find the visible rows. Add it to `SCROLL_GRIDS` in [scripts/benchmark.mjs](scripts/benchmark.mjs) to benchmark it.

## Pivot tables

A pivot spreads one column of a table across many columns, one for each of its values, and lets you expand a row or column to break it down further, so a big pivot is wide as well as long, and changes shape as you use it. These pages show a pivot of the quantity each account traded in each product, starting with N accounts down the side and N products across the top, for N of 1,000, 10,000, 100,000 and 1,000,000. Click an account, or a product's header, to expand it into 10 more, e.g. Account 5 into Accounts 5.1 to 5.10, and click one of those to expand it into 10 more again, two levels deep. Each expanded row and column stays as a total above or before its children. As with the big table, each cell is computed from its row and column when the grid asks for it, so the totals are made up rather than summed. Open http://localhost:5173/deephaven-doom/bench.html#/pivot, or a grid at `#/pivot/<grid>?n=<N>`, e.g. [#/pivot/ag-grid?n=10000](http://localhost:5173/deephaven-doom/bench.html#/pivot/ag-grid?n=10000). Links at the top switch grids and sizes, and buttons jump to a random cell or to the last cell. The accounts stay on the left as you scroll sideways. Columns are 150 px wide.

Only @deephaven/grid has expandable rows built in, and none of the grids has columns that expand in its free version: AG Grid's row grouping and pivoting are in AG Grid Enterprise, and @deephaven/grid 1.34 has an `ExpandableColumnGridModel` interface, but doesn't draw or click it yet, though it does draw header groups. So each page keeps track of what's expanded in a `PivotAxis` in [src/pivot-table/PivotData.ts](src/pivot-table/PivotData.ts), which only stores the expanded rows or columns, and finds the row or column at an index with a binary search over them. Each grid then shows the new rows and columns the way it's built to:

| Grid                                                              | `<grid>`        | How it expands rows and columns                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| ----------------------------------------------------------------- | --------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [@deephaven/grid](src/pivot-table/grids/DeephavenPivotTable.tsx)  | `deephaven`     | An `ExpandableGridModel`, so the grid draws the tree of accounts and expands them itself. The columns look like the [Deephaven pivot plugin](https://github.com/deephaven/deephaven-plugins/tree/main/plugins/pivot)'s: a header row for each level of products, from `columnHeaderMaxDepth`, and one naming the value. An expanded product's header becomes a group over its Total column and its children, whose headers show in the row below. A `GridRenderer` draws the groups with tree markers, and a mouse handler expands the product whose header group is clicked. |
| [AG Grid](src/pivot-table/grids/AgGridPivotTable.tsx)             | `ag-grid`       | The infinite row model. Expanding an account changes the row count and reloads the rows with `refreshInfiniteCache()`. Expanding a product replaces the column definitions with a `ColDef` for every column, which AG Grid needs even though it only renders those in view.                                                                                                                                                                                                                                                                                                   |
| [Glide Data Grid](src/pivot-table/grids/GlidePivotTable.tsx)      | `glide-grid`    | Expanding changes the `rows` count, or the `columns` array, which needs an entry for every column, and passes a new `getCellContent` so the grid redraws every cell.                                                                                                                                                                                                                                                                                                                                                                                                          |
| [regular-table](src/pivot-table/grids/RegularTablePivotTable.tsx) | `regular-table` | Expanding changes the number of rows or columns the data listener reports, then calls `draw()`. The listener only returns the cells in view. Its columns size to fit their contents.                                                                                                                                                                                                                                                                                                                                                                                          |
| [Canvas](src/pivot-table/grids/CanvasPivotTable.tsx) (baseline)   | `canvas`        | Not a grid: draws the visible cells straight onto a canvas, and redraws after expanding.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |

The grids other than @deephaven/grid show the tree of accounts with ▸ and ▾ arrows, indented with spaces, and have one row of headers, with an arrow on the products that expand.

To add a grid, add a component that takes `PivotTableProps` to [src/pivot-table/grids](src/pivot-table/grids) and list it in `GRIDS` in [src/pivot-table/PivotTablePage.tsx](src/pivot-table/PivotTablePage.tsx). It gets the `rows` and `columns` axes, takes each row's and column's key from `keyAt()`, each cell's text from `cellText()` and the labels from `rowLabel()` and `columnLabel()` in [src/pivot-table/PivotData.ts](src/pivot-table/PivotData.ts), and passes `setController` a way to jump to a cell, find the visible rows and columns, and expand or collapse a row or column. Add it to `PIVOT_GRIDS` in [scripts/benchmark.mjs](scripts/benchmark.mjs) to benchmark it.

## Adding another grid

1. Add a component in a new folder under [src](src), e.g. `src/my-grid/App.tsx`. Create a `Doom` from [src/doom/Doom.ts](src/doom/Doom.ts) with a callback that draws each `ImageData` frame in your grid, call `doom.start()` when it mounts and `doom.stop()` when it unmounts, and send key events to `doom.keyDown` and `doom.keyUp`. [src/direct-canvas/App.tsx](src/direct-canvas/App.tsx) is the smallest example.
2. Add a route for it to the router in [src/main.tsx](src/main.tsx), e.g. `{ path: "/my-grid", element: <MyGridApp /> }`, and open http://localhost:5173/deephaven-doom/bench.html#/my-grid.
3. Add it to `PAGES` in [scripts/benchmark.mjs](scripts/benchmark.mjs) to include it in the benchmarks.
4. Add it to the Doom suite in [src/site/catalog.ts](src/site/catalog.ts) to show it on the site, and its results to [src/site/results.ts](src/site/results.ts).

## Benchmarks

Measured in headless Chrome 158 on Linux, with an AMD Ryzen 9 3950X and an AMD Radeon RX 5600 XT, using @deephaven/grid 1.36.0, AG Grid 37.0.0, Glide Data Grid 6.0.3 and regular-table 0.9.2. Higher FPS and lower frame times are better. FPS is the browser's frame rate, like the counter in the top left, and 60 FPS is the most the browser draws.

### Doom

Doom runs at 35 tics per second and only draws a new frame after a tic, so it draws at most 35 new frames per second.

| Page                            | Route             | Cells per frame |  FPS | Median frame time | 95th percentile frame time |
| ------------------------------- | ----------------- | --------------: | ---: | ----------------: | -------------------------: |
| @deephaven/grid                 | `#/`              |          64,000 | 24.0 |             39 ms |                      50 ms |
| AG Grid                         | `#/ag-grid`       |          16,000 |  2.8 |            411 ms |                     528 ms |
| Glide Data Grid                 | `#/glide-grid`    |          64,000 | 19.3 |             50 ms |                      67 ms |
| regular-table                   | `#/regular-table` |          16,000 |  3.3 |            294 ms |                     328 ms |
| Canvas, cell by cell (baseline) | `#/direct-canvas` |          64,000 | 30.8 |             33 ms |                      33 ms |
| Canvas, putImageData (baseline) | `#/canvas-image`  |               – | 60.0 |             17 ms |                      17 ms |

@deephaven/grid is the fastest of the grids, at about three quarters of the speed of drawing the same 64,000 cells straight onto a canvas. Even without a grid, drawing 64,000 cells one at a time takes about 30 ms of JavaScript per frame, mostly setting a colour and filling a rectangle for each cell, so the browser can only show every other frame. The DOM based grids, AG Grid and regular-table, manage about 4 FPS while drawing a quarter as many cells. Doom keeps the game running at its normal speed on every page, so a slow page skips frames rather than slowing the game down.

### Text demos

Each [text demo](#text-demos) draws 5,000 cells of coloured text a frame. Each entry shows the FPS, and in brackets the main thread time per frame: the time the browser's main thread spent running scripts, styling, laying out and painting, divided by the number of frames. Lower is better, and it shows how much room a grid leaves at 60 FPS, where a frame lasts 16.7 ms. It includes the time the demo takes to make each frame, shown by "No grid".

| Demo            | @deephaven/grid |         AG Grid | Glide Data Grid |  regular-table | Canvas, fillText (baseline) | No grid (baseline) |
| --------------- | --------------: | --------------: | --------------: | -------------: | --------------------------: | -----------------: |
| Matrix rain     |   60.0 (8.5 ms) |  14.8 (68.2 ms) |   60.0 (4.3 ms) | 14.7 (68.6 ms) |               60.0 (4.0 ms) |      60.0 (0.3 ms) |
| ASCII plasma    |  59.3 (15.7 ms) |  10.5 (96.2 ms) |  58.4 (10.7 ms) | 10.8 (93.9 ms) |               60.0 (8.2 ms) |      60.0 (0.9 ms) |
| Spinning donut  |  60.0 (10.7 ms) |  13.6 (74.0 ms) |   60.0 (9.1 ms) | 13.6 (74.4 ms) |               60.0 (8.8 ms) |      60.0 (7.1 ms) |
| Doom fire       |   60.0 (8.8 ms) |  13.3 (76.1 ms) |   60.0 (5.9 ms) | 13.4 (75.8 ms) |               60.0 (6.7 ms) |      60.0 (0.4 ms) |
| Market terminal |   60.0 (9.7 ms) |  16.4 (61.4 ms) |   60.0 (2.9 ms) | 16.3 (62.1 ms) |               60.0 (9.3 ms) |      60.0 (0.6 ms) |
| ASCII Doom      |  60.0 (10.1 ms) | 10.0 (101.8 ms) |   60.0 (8.6 ms) | 10.3 (98.8 ms) |               60.0 (8.6 ms) |      60.0 (2.0 ms) |
| Doom dots       |   60.0 (9.7 ms) |  12.7 (79.5 ms) |   60.0 (8.6 ms) | 14.1 (71.9 ms) |               60.0 (8.9 ms) |      60.0 (1.9 ms) |

The canvas based grids keep up with most demos at 60 FPS, while the DOM based grids, AG Grid and regular-table, manage 10 to 16 FPS. They spend 60 to 100 ms a frame updating 5,000 DOM cells, and slow down most on the plasma and ASCII Doom, where most cells change every frame.

ASCII Doom and Doom dots play Doom, which only draws 35 new frames a second, so the other grids spend about 9 to 10 ms a frame on them, with Glide Data Grid costing the same as the canvas baseline, since most cells change. They were measured in a separate run of those two demos, after the others, and @deephaven/grid on Doom dots was measured once more on its own.

Glide Data Grid is the cheapest grid on every demo, because it only redraws the cells passed to `updateCells()`. When few cells change, it costs about the same as the canvas baseline, which redraws every cell, on the matrix rain, and a third as much on the market terminal. On the plasma, where every cell changes, it costs about 2.5 ms more than the baseline.

@deephaven/grid redraws every cell on every frame. Version 1.36.0 includes [PR #2874](https://github.com/deephaven/web-client-ui/pull/2874), which stops it reading `context.font` for every cell and skips the cells that hold only whitespace, so it takes 9 to 11 ms a frame on the demos with blank cells, down from 14 to 18 ms in 1.34.3. On the plasma, where every cell holds a character, it still takes about 16 ms, close to the 16.7 ms a frame lasts at 60 FPS, and drops the odd frame.

The full results, with median and 95th percentile frame times, are printed by `SUITE=text npm run benchmark`.

### Scrolling

Each [big table](#scrolling-a-billion-rows) is scrolled in two ways for 20 seconds each. First, with the mouse wheel over the table, 200 px every 16 ms, with smooth scrolling off so each step moves exactly 200 px, which is 10 rows. Then by jumping to a random row on every frame, like dragging the scroll bar around. After that, it jumps to 9 rows spread through the table to see how close to each one the grid lands, and to the last row to see if the grid shows it.

With 1,000,000,000 rows:

| Grid              |  FPS | Main thread time per frame | Rows per wheel step (exact is 10) |
| ----------------- | ---: | -------------------------: | --------------------------------: |
| @deephaven/grid   | 60.0 |                     2.6 ms |                                10 |
| AG Grid           | 49.4 |                    19.8 ms |                             6,250 |
| Glide Data Grid   | 60.0 |                     3.9 ms |                                10 |
| regular-table     | 59.9 |                     8.5 ms |                            20,002 |
| Canvas (baseline) | 60.0 |                     1.3 ms |                                10 |

| Grid              | Time to first rows | Jumping FPS | Main thread time per jump | Median rows from the target | Rows shown at the end |
| ----------------- | -----------------: | ----------: | ------------------------: | --------------------------: | --------------------: |
| @deephaven/grid   |             279 ms |        60.0 |                    9.1 ms |                           0 |                    43 |
| AG Grid           |             382 ms |        56.7 |                   17.6 ms |                          13 |                    13 |
| Glide Data Grid   |             297 ms |        60.0 |                    8.1 ms |                          11 |                    43 |
| regular-table     |             255 ms |        60.0 |                   10.5 ms |                          34 |                    44 |
| Canvas (baseline) |             229 ms |        60.0 |                    4.7 ms |                           0 |                    44 |

With 1,000,000 rows, which fit under the browser's limit, every grid lands on every row it jumps to, and every grid but regular-table scrolls exactly 10 rows a step. regular-table still moves 20 rows a step. AG Grid's wheel scrolling drops to 6.3 ms a frame, but it still takes about 18 ms a jump, while Glide drops to 4.9 ms a jump and 1.6 ms a wheel step, close to the canvas baseline. The other grids take about the same time as with a billion rows.

Every grid opens a billion rows in under half a second and can scroll to the last row, but only @deephaven/grid and Glide Data Grid scroll through them properly. AG Grid and regular-table can't scroll row by row at this size, land a few dozen rows away from where they jump, and AG Grid leaves most of the table blank at the end. Take their numbers as how fast they scroll, not as a sign that they work with a billion rows.

FPS doesn't tell the whole story for the DOM based grids. The browser scrolls their content on the compositor thread, so it keeps drawing frames while the main thread is still filling in the new rows, and the rows can show up blank or late. This benchmark doesn't measure that. The canvas based grids draw each frame's rows before the frame is shown.

### Pivot tables

Each [pivot](#pivot-tables) is opened and scrolled to its middle. Then it expands the account at the top, then that account's first child, then collapses the account, and does the same with the product on the left, timing each one from the click until the grid has finished drawing: the first frame after which two frames in a row come on time. The page only draws at the next frame, so a grid that finishes straight away takes up to 17 ms. Last, it expands or collapses a random account and product in view on every frame for 20 seconds.

| Size                  | Grid              | Time to first cells | JS heap | Expand a row, then its child | Collapse the row | Expand a column, then its child | Collapse the column | Toggling a row and a column every frame: FPS (main thread time per frame) |
| --------------------- | ----------------- | ------------------: | ------: | ---------------------------: | ---------------: | ------------------------------: | ------------------: | ------------------------------------------------------------------------: |
| 1,000 × 1,000         | @deephaven/grid   |              279 ms |   10 MB |                 28 ms, 14 ms |            14 ms |                    13 ms, 14 ms |               14 ms |                                                             60.0 (6.5 ms) |
| 1,000 × 1,000         | AG Grid           |              395 ms |   20 MB |                 34 ms, 21 ms |            20 ms |                    54 ms, 46 ms |               39 ms |                                                            39.2 (23.8 ms) |
| 1,000 × 1,000         | Glide Data Grid   |              254 ms |    9 MB |                 11 ms, 13 ms |            14 ms |                    13 ms, 14 ms |               14 ms |                                                             60.0 (2.7 ms) |
| 1,000 × 1,000         | regular-table     |              284 ms |    8 MB |                 22 ms, 23 ms |            13 ms |                    14 ms, 13 ms |               14 ms |                                                             60.0 (6.5 ms) |
| 1,000 × 1,000         | Canvas (baseline) |              235 ms |    8 MB |                 12 ms, 16 ms |            15 ms |                    16 ms, 16 ms |               16 ms |                                                             60.0 (2.2 ms) |
| 10,000 × 10,000       | @deephaven/grid   |              266 ms |   10 MB |                 10 ms, 14 ms |            14 ms |                    14 ms, 14 ms |               14 ms |                                                             60.0 (6.2 ms) |
| 10,000 × 10,000       | AG Grid           |              429 ms |   20 MB |                 37 ms, 24 ms |            19 ms |                   108 ms, 83 ms |               76 ms |                                                            24.1 (39.7 ms) |
| 10,000 × 10,000       | Glide Data Grid   |              262 ms |   12 MB |                 11 ms, 13 ms |            14 ms |                    15 ms, 14 ms |               15 ms |                                                             60.0 (4.8 ms) |
| 10,000 × 10,000       | regular-table     |              280 ms |    8 MB |                 13 ms, 14 ms |            14 ms |                    13 ms, 14 ms |               14 ms |                                                             60.0 (6.5 ms) |
| 10,000 × 10,000       | Canvas (baseline) |              255 ms |    8 MB |                 11 ms, 16 ms |            16 ms |                    16 ms, 16 ms |               16 ms |                                                             60.0 (2.4 ms) |
| 100,000 × 100,000     | @deephaven/grid   |              265 ms |   10 MB |                  9 ms, 14 ms |            14 ms |                    14 ms, 14 ms |               14 ms |                                                             60.0 (6.2 ms) |
| 100,000 × 100,000     | AG Grid           |              802 ms |   89 MB |                 36 ms, 21 ms |            20 ms |                  516 ms, 444 ms |              453 ms |                                                            3.4 (302.2 ms) |
| 100,000 × 100,000     | Glide Data Grid   |              314 ms |   26 MB |                 13 ms, 13 ms |            14 ms |                    56 ms, 56 ms |               66 ms |                                                            46.5 (18.0 ms) |
| 100,000 × 100,000     | regular-table     |              286 ms |    8 MB |                 10 ms, 14 ms |            14 ms |                    14 ms, 14 ms |               14 ms |                                                             59.9 (7.9 ms) |
| 100,000 × 100,000     | Canvas (baseline) |              233 ms |    8 MB |                 10 ms, 15 ms |            15 ms |                    16 ms, 16 ms |               16 ms |                                                             60.0 (2.3 ms) |
| 1,000,000 × 1,000,000 | @deephaven/grid   |              269 ms |   10 MB |                  9 ms, 14 ms |            14 ms |                    13 ms, 13 ms |               14 ms |                                                             60.0 (6.3 ms) |
| 1,000,000 × 1,000,000 | AG Grid           |            4,839 ms |  809 MB |                 60 ms, 51 ms |            49 ms |              4,714 ms, 5,189 ms |            4,591 ms |                                                           0.2 (4636.8 ms) |
| 1,000,000 × 1,000,000 | Glide Data Grid   |              609 ms |  218 MB |                 27 ms, 24 ms |            17 ms |                  397 ms, 336 ms |              295 ms |                                                            5.7 (178.7 ms) |
| 1,000,000 × 1,000,000 | regular-table     |              289 ms |    8 MB |                 53 ms, 51 ms |            52 ms |                    51 ms, 53 ms |               52 ms |                                                            32.7 (26.6 ms) |
| 1,000,000 × 1,000,000 | Canvas (baseline) |              227 ms |    8 MB |                 12 ms, 16 ms |            16 ms |                    16 ms, 16 ms |               16 ms |                                                             60.0 (2.4 ms) |

Expanding rows is quick in every grid. Up to 100,000 rows, every grid but AG Grid shows the new rows within about 25 ms, mostly by the next frame, and AG Grid takes 20 to 40 ms to reload the rows. With 1,000,000 rows AG Grid and regular-table take about 50 to 60 ms, and Glide Data Grid about 25 ms.

Expanding columns is where the grids differ. @deephaven/grid only asks the model about the columns in view, so it expands a column by the next frame whether there are 1,000 or 1,000,000. regular-table only asks for the columns in view too, and takes about 14 ms up to 100,000 columns and about 50 ms with 1,000,000, where 0.6.4 took about 60 ms and half a second. AG Grid needs a `ColDef` for every column, and replacing them takes about 50 ms with 1,000 columns, 0.1 s with 10,000, half a second with 100,000 and about 5 seconds with 1,000,000, when toggling a column every frame drops it to one frame every 4.6 seconds. That's much faster than AG Grid 31.3.1, which took 9 seconds with 100,000 columns and about 10.5 minutes with 1,000,000, with the page frozen, so the benchmark gives up on an expand after 120 seconds and skips the rest of that grid's column and toggling tests (shown as Over 120 s and Skipped). No grid needs that now. Glide Data Grid needs a new `columns` array with every column too, but handles it faster, taking about 60 ms with 100,000 columns and 0.3 to 0.4 s with 1,000,000.

Every grid opens in under a second, except AG Grid with 1,000,000 columns, which takes 4.8 seconds and 809 MB for its column definitions. AG Grid uses 89 MB with 100,000 columns, and Glide Data Grid 218 MB with 1,000,000.

Not every grid can reach the end of a million columns. Like the [billion row table](#scrolling-a-billion-rows), they're limited by the browser's maximum element size: AG Grid and Glide Data Grid can't scroll past about column 223,700, where the 150 px columns reach 33.5 million px, and regular-table's jump to the last cell lands around column 559,000. @deephaven/grid and the canvas baseline reach the last column.

The full results, with median and 95th percentile frame times, are printed by `SUITE=pivot npm run benchmark`.

### Running the benchmarks

The benchmarks run against a production build, since React's development build is a lot slower:

```bash
npm run build
npm run preview
```

Then, in another terminal:

```bash
npm run benchmark
```

[scripts/benchmark.mjs](scripts/benchmark.mjs) opens each page in headless Chrome with [Playwright](https://playwright.dev/), in a 1800 × 1200 window so every grid is shown in full. It lets the Doom title screen demo play for 8 seconds, or a text demo run for 3 seconds, then counts animation frames for 20 seconds, and prints Markdown tables averaged over 3 runs per page. For the text demos, scrolling and pivots it also reads the main thread's task time from Chrome's `Performance.getMetrics`. The Doom pages take about 8 minutes, the 30 text demo pages about 35 minutes, the 5 scrolling pages about 12 minutes, and the 20 pivot pages about an hour and a half, an hour of it at 1,000,000 × 1,000,000, mostly waiting for AG Grid. These environment variables change how it runs:

| Variable           | Default                                           | Description                                                                                                                                                             |
| ------------------ | ------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `BASE_URL`         | `http://localhost:4173/deephaven-doom/bench.html` | The pages to test                                                                                                                                                       |
| `SUITE`            | `all`                                             | Which pages to benchmark: `doom`, `text`, `scroll`, `pivot` or `all`                                                                                                    |
| `RUNS`             | `3`                                               | Runs per page                                                                                                                                                           |
| `WARMUP_MS`        | `8000`                                            | How long the Doom demo plays before measuring, on the Doom pages and the Doom text demos                                                                                |
| `TEXT_WARMUP_MS`   | `3000`                                            | How long the other text demos run before measuring                                                                                                                      |
| `TEXT_DEMOS`       | All of them                                       | The text demos to benchmark, as a comma-separated list of IDs, e.g. `doom-ascii,doom-dots`                                                                              |
| `TEXT_GRIDS`       | All of them                                       | The text demo grids to benchmark, as a comma-separated list of IDs, e.g. `deephaven,glide-grid`                                                                         |
| `SCROLL_ROWS`      | `1000000000`                                      | Rows in the scrolling tables                                                                                                                                            |
| `PIVOT_SIZES`      | `1000,10000,100000,1000000`                       | The sizes N of the N × N pivots                                                                                                                                         |
| `PIVOT_TIMEOUT_MS` | `120000`                                          | How long to wait for a pivot to show its first cells, or to expand, before giving up on it. If an expand times out, the rest of that grid's expanding tests are skipped |
| `MEASURE_MS`       | `20000`                                           | How long to measure each run                                                                                                                                            |
| `CHANNEL`          | `chrome`                                          | Browser to use. `CHANNEL=` uses Playwright's Chromium, after `npx playwright install chromium`                                                                          |
| `HEADLESS`         | `1`                                               | `HEADLESS=0` shows the browser window                                                                                                                                   |
