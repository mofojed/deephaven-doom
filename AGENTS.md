# Notes for agents

Notes for working on the grid benchmarks. [README.md](README.md) describes the pages and has the latest results; read it first.

## Layout

- `index.html` is the site, Doom Data Grid Bench, in [src/site](src/site): one page with the selected page running in an iframe at the top, the controls under it, then the intro, a chart of every benchmark result, what we learned and how we measure, with a table of contents on the right. The pages themselves are in `bench.html`, from [src/main.tsx](src/main.tsx). The site shows them in an iframe of `bench.html`, and the benchmark loads `bench.html` straight. When a page is in an iframe, `bench.html` adds the `embedded` class to `<html>`, which hides the page's own nav, mute button (`.doom-mute`) and FPS counter, and sets `window.setDoomMuted`, which the site's mute button calls.
- The site doesn't import the grids. [src/site/catalog.ts](src/site/catalog.ts) lists the suites, grids and variants as plain data, so add new pages there too. [src/site/results.ts](src/site/results.ts) has the numbers from the README tables: update it whenever you update them.
- Keep the site static, with no animations or timers beyond the FPS counter, since a same-origin iframe shares the site's main thread.
- Each grid has the same colour on every chart, from `GRID_COLORS` in [src/site/catalog.ts](src/site/catalog.ts), and baselines are grey. The colours passed the dataviz skill's palette check on the site's dark surface; check again before adding one.
- Every grid on the scrolling and pivot pages copies AG Grid's default quartz theme, from [src/grid-theme.ts](src/grid-theme.ts) and [src/grid-theme.css](src/grid-theme.css), so they look alike and draw the same things. Use it for any grid added there.
- The pages in the iframe show only the grid: the site shows their description, mute and jump buttons, calling `window.setDoomMuted`, `window.bigTable` and `window.pivotTable` in the iframe.
- Keep the Doom styling to the title, which is set in AmazDooM ([src/site/fonts](src/site/fonts)), so the rest stays easy to read. Its lower case i is patched by [scripts/patch-logo-font.py](scripts/patch-logo-font.py). The favicon is the skull from Doom's menus, which [scripts/extract-doom-graphics.mjs](scripts/extract-doom-graphics.mjs) takes from the shareware WAD.
- Every page should fit its grid without scroll bars, apart from the scrolling and pivot tables. Headless Chrome hides scroll bars, so check for them with `chromium.launch({ ignoreDefaultArgs: ["--hide-scrollbars"] })`.
- Each Doom page is `src/<grid>/App.tsx`, with routes in [src/main.tsx](src/main.tsx) (a hash router, so pages are at `bench.html#/...`).
- Text demos are in [src/text-demos](src/text-demos), at `#/text/<demo>/<grid>`. Demos write characters, colours and backgrounds into a shared `TextFrame`, and each grid adapter in `grids/` draws it. Register demos in `demos/index.ts` and grids in `grids/index.ts`.
- The billion-row scrolling table is in [src/big-table](src/big-table), at `#/scroll/<grid>?rows=<n>`. Cells come from `cellText(row, column)`, which hashes the row and column, so no rows are stored. Each adapter gives the page a `BigTableController` (`scrollToRow`, `visibleRows`), which the page puts on `window.bigTable` for the benchmark.
- The N × N pivot tables are in [src/pivot-table](src/pivot-table), at `#/pivot/<grid>?n=<n>`, for N of 1,000, 10,000, 100,000 and 1,000,000. Rows and columns expand into 10 children, two levels deep. A `PivotAxis` for each holds what's expanded and maps an index to a key with `keyAt()`, and cells come from `cellText(rowKey, columnKey)`. Each adapter gives the page a `PivotController` (`scrollToCell`, `visibleRange`, `toggleRow`, `toggleColumn`), which the page puts on `window.pivotTable` with the axes. Columns in the controller count only the value columns, not the row labels.
- [scripts/benchmark.mjs](scripts/benchmark.mjs) has four suites: `SUITE=doom|text|scroll|pivot|all`. Add new pages to `PAGES`, `TEXT_DEMOS`/`TEXT_GRIDS`, `SCROLL_GRIDS` or `PIVOT_GRIDS` there.

## Checking changes

- `npx tsc --noEmit -p .` and `npm run lint` check the code. There are no unit tests.
- Benchmark and screenshot against a production build, since React's development build is much slower: `npm run build`, then `npm run preview -- --strictPort` (port 4173), then `npm run benchmark`.
- Check rendering by taking Playwright screenshots of each page in headless Chrome (`chromium.launch({ channel: "chrome" })`). Run throwaway scripts from inside the repo, e.g. `node --input-type=module -e '...'`, so `playwright` resolves from `node_modules`, and delete them afterwards.
- Full runs take about 100 minutes: about 8 minutes for `doom`, 52 for `text` (17 of that the two Doom demos; use `TEXT_DEMOS` and `TEXT_GRIDS` to pick demos and grids), 12 for `scroll` and 25 for `pivot` (most of that the 1,000,000 size; use `PIVOT_SIZES` to leave it out). Use `RUNS=1 MEASURE_MS=2000` for a quick check. Don't run other heavy work while a benchmark runs, and update the README tables only from full runs, saying what was measured.
- The README is formatted with Prettier: `npx prettier@3 --write README.md`.

## Measuring fairly

- 60 FPS is the vsync cap, and the canvas grids hit it on most pages, so FPS alone can't tell them apart. The benchmark also reports main-thread time per frame, from CDP `Performance.getMetrics` `TaskDuration`. Don't uncap the frame rate (`--disable-frame-rate-limit`): each library schedules its own drawing, so the frame counts stop meaning the same thing.
- Demos animate by the clock, and skip a frame while the grid is still drawing the last one, so slow grids drop frames rather than slow the demo down. Keep demos cheap. The "No grid" text page and the canvas pages are baselines that show the demo's own cost and the least drawing can cost.
- Use each grid the way its docs suggest, e.g. Glide's `updateCells()` with only the changed cells, and AG Grid's `refreshCells({ force: true })`. Note anything that favours or handicaps a grid in the README.
- Wheel scrolling uses real input (`page.mouse.wheel`) with `--disable-smooth-scrolling`, since DOM grids ignore synthetic wheel events. The browser scrolls DOM grids off the main thread, so FPS can look fine while new rows are still blank. The benchmark doesn't catch that.

## Gotchas

- Chrome won't make an element taller than 33,554,428 px, about 1.7 million 20 px rows. AG Grid and regular-table scale the scroll position past that, so at a billion rows a wheel step moves thousands of rows, jumps land approximately, and AG Grid shows only 13 rows at the end of the table with the rest blank. That's how those grids behave, not a bug in the benchmark: report it, don't work around it. regular-table scales at a million rows too. Sideways it's about 280,000 120 px columns, so AG Grid and Glide can't scroll past that.
- Glide's `scrollTo()` sends rows past the browser's height limit to the end of the table, so the Glide big table moves its `.dvn-scroller` scroll bar in proportion instead. regular-table 0.9's `scrollToCell()` does the same past about 500,000 rows, so its pages use `scrollRegularTableToCell()` from [src/regular-table-scroll.ts](src/regular-table-scroll.ts).
- regular-table measures the row height once, from a cell with a line of text in it. For rows shorter than that, return `row_height` from the data listener, as the Doom page does.
- AG Grid's `getFirstDisplayedRowIndex()` includes buffer rows that are out of view, so the big table and pivot read the visible rows from the DOM, with [src/ag-grid-body.ts](src/ag-grid-body.ts).
- AG Grid comes from `ag-grid-community` and `ag-grid-react`. Register a module for each feature a page uses, e.g. `CellStyleModule` for `cellStyle`, or a production build quietly skips the feature without a console message. Style it with a theme from the Theming API in the `theme` prop (see [src/grid-theme.ts](src/grid-theme.ts)), not CSS files. Columns are at least 36 px wide unless they set `minWidth`.
- The package is `"type": "module"`, so Vite's default import of a CommonJS package is its `module.exports`. Packages compiled from ES modules then have their default export at `.default`, like `react-fps-stats` in [src/main.tsx](src/main.tsx).
- @deephaven/grid leaves a 1px gap around cell backgrounds for grid lines. The text demos turn grid lines off and use a `GridRenderer` that fills the whole cell. Set `cellHorizontalPadding` small for narrow cells, or the grid truncates their text. Set fixed column widths with `new GridMetricCalculator({ userColumnWidths })`.
- @deephaven/grid header groups come from `columnHeaderMaxDepth` and `textForColumnHeader(column, depth)`, with depth 0 the bottom row. The renderer also asks for depth `columnHeaderMaxDepth`, one past the top, so return `undefined` there. The pivot's header groups follow the [Deephaven pivot plugin](https://github.com/deephaven/deephaven-plugins/tree/main/plugins/pivot).
- Vite bundles all the CSS of `bench.html` into one file, so CSS in one page affects every page. Scope each page's CSS to a class on its container, like `.doom-regular-table` and `.text-grid-ag`.
- `Doom.keyDown`/`keyUp` stop propagation. The text pages listen in the capture phase so the arrow keys steer Doom rather than the grid's selection.
