# Deephaven Doom

Based on the Vite TypeScript template, and then inspired by [this blog post](https://healeycodes.com/doom-rendered-via-checkboxes) about rendering Doom with checkboxes. Renders Doom, cell by cell, in a few different grid components to compare how they perform. Click into the grid and then play Doom!

Note: This is simply done as a fun exercise, to benchmark the performance of different grid solutions. We do not recommend using a grid to play Doom. Now rip and tear!

Doom is the [WebAssembly port](https://github.com/mofojed/wasm-fizzbuzz/tree/main/doom) from `mofojed/wasm-fizzbuzz`, with sound effects and music. It plays the shareware `doom1.wad`.

## Running

```bash
npm install
npm run dev
```

Then open http://localhost:5173/deephaven-doom/ in your browser. Each grid has its own page, which you pick with the part of the URL after `#`:

| Page                                                             | URL                                                  | Grid size | Cell size |
| ---------------------------------------------------------------- | ---------------------------------------------------- | --------- | --------- |
| [@deephaven/grid](#deephavengrid)                                | http://localhost:5173/deephaven-doom/#/              | 320 × 200 | 4 px      |
| [AG Grid](#ag-grid)                                              | http://localhost:5173/deephaven-doom/#/ag-grid       | 160 × 100 | 10 px     |
| [Glide Data Grid](#glide-data-grid)                              | http://localhost:5173/deephaven-doom/#/glide-grid    | 320 × 200 | 4 px      |
| [regular-table](#regular-table)                                  | http://localhost:5173/deephaven-doom/#/regular-table | 160 × 100 | 10 px     |
| [Canvas, cell by cell](#canvas-baselines) (baseline, not a grid) | http://localhost:5173/deephaven-doom/#/direct-canvas | 320 × 200 | 4 px      |
| [Canvas, putImageData](#canvas-baselines) (baseline, not a grid) | http://localhost:5173/deephaven-doom/#/canvas-image  | 640 × 400 | 1 px      |

Doom renders at 640 × 400. Each cell takes the colour of one pixel from the frame, so the 320 × 200 pages show every other pixel, and the 160 × 100 pages show every fourth pixel. The FPS counter in the top left shows how many frames per second the page manages.

## Controls

**Arrow keys:** Walk around, navigate menu
**Enter:** Select option in menu
**Ctrl:** Shoot
**Spacebar:** Open doors
**Alt+Arrow Keys:** Strafe
**Escape:** Pause game

Browsers only play sound after you interact with the page, so the sound starts with your first key press. The @deephaven/grid page has a mute button above the grid.

## The grids

### @deephaven/grid

[http://localhost:5173/deephaven-doom/#/](http://localhost:5173/deephaven-doom/#/) plays Doom using the [@deephaven/grid](https://deephaven.io/grid/docs/) component. It is a canvas based grid solution, optimized for performance. With this solution, Doom is very playable, and you can do normal grid operations such as resizing/reordering columns/rows and cell selection. You can find the source for it in the [Deephaven web-client-ui repository](https://github.com/deephaven/web-client-ui/blob/main/packages/grid/README.md). The `DoomGridModel` in [src/deephaven-grid](src/deephaven-grid) gives each cell its colour from the frame, and the grid redraws on every frame.

![Running Doom in @deephaven/grid](doom-deephaven.png)

### AG Grid

[http://localhost:5173/deephaven-doom/#/ag-grid](http://localhost:5173/deephaven-doom/#/ag-grid) plays Doom using the [AG Grid](https://www.ag-grid.com/) component. AG Grid is a popular high-performance DOM based grid solution. With this solution, Doom is hardly playable and very choppy, even at half the resolution of the @deephaven/grid solution. You can resize/reorder columns, but it is very slow.

![Running Doom in AG Grid](doom-ag-grid.png)

### Glide Data Grid

[http://localhost:5173/deephaven-doom/#/glide-grid](http://localhost:5173/deephaven-doom/#/glide-grid) plays Doom using [Glide Data Grid](https://grid.glideapps.com/), another canvas based grid. Each cell is a custom cell that fills itself with its colour, and only the cells that changed since the last frame are updated.

### regular-table

[http://localhost:5173/deephaven-doom/#/regular-table](http://localhost:5173/deephaven-doom/#/regular-table) plays Doom using [regular-table](https://github.com/finos/regular-table), a DOM based `<table>` component, at half resolution. Drawing is so slow that the page drops frames that arrive while the table is still drawing.

### Canvas baselines

These two pages don't use a grid. They show how fast the frames could be drawn without one:

- [#/direct-canvas](http://localhost:5173/deephaven-doom/#/direct-canvas) draws each cell as a filled rectangle on a canvas, the way a canvas based grid draws its cells.
- [#/canvas-image](http://localhost:5173/deephaven-doom/#/canvas-image) copies the whole frame onto a canvas with `putImageData`, the fastest way to draw it.

## Adding another grid

1. Add a component in a new folder under [src](src), e.g. `src/my-grid/App.tsx`. Create a `Doom` from [src/doom/Doom.ts](src/doom/Doom.ts) with a callback that draws each `ImageData` frame in your grid, call `doom.start()` when it mounts and `doom.stop()` when it unmounts, and send key events to `doom.keyDown` and `doom.keyUp`. [src/direct-canvas/App.tsx](src/direct-canvas/App.tsx) is the smallest example.
2. Add a route for it to the router in [src/main.tsx](src/main.tsx), e.g. `{ path: "/my-grid", element: <MyGridApp /> }`, and open http://localhost:5173/deephaven-doom/#/my-grid.
3. Add it to `PAGES` in [scripts/benchmark.mjs](scripts/benchmark.mjs) to include it in the benchmarks.

## Benchmarks

Measured in headless Chrome 158 on Linux, with an AMD Ryzen 9 3950X and an AMD Radeon RX 5600 XT, using @deephaven/grid 1.34.3, AG Grid 31.3.1, Glide Data Grid 6.0.3 and regular-table 0.6.4. Higher FPS and lower frame times are better. FPS is the browser's frame rate, like the counter in the top left, and 60 FPS is the most the browser draws. Doom runs at 35 tics per second and only draws a new frame after a tic, so it draws at most 35 new frames per second.

| Page                            | Route             | Cells per frame |  FPS | Median frame time | 95th percentile frame time |
| ------------------------------- | ----------------- | --------------: | ---: | ----------------: | -------------------------: |
| @deephaven/grid                 | `#/`              |          64,000 | 24.0 |             39 ms |                      50 ms |
| AG Grid                         | `#/ag-grid`       |          16,000 |  2.8 |            411 ms |                     528 ms |
| Glide Data Grid                 | `#/glide-grid`    |          64,000 | 19.3 |             50 ms |                      67 ms |
| regular-table                   | `#/regular-table` |          16,000 |  3.3 |            294 ms |                     328 ms |
| Canvas, cell by cell (baseline) | `#/direct-canvas` |          64,000 | 30.8 |             33 ms |                      33 ms |
| Canvas, putImageData (baseline) | `#/canvas-image`  |               – | 60.0 |             17 ms |                      17 ms |

@deephaven/grid is the fastest of the grids, at about three quarters of the speed of drawing the same 64,000 cells straight onto a canvas. Even without a grid, drawing 64,000 cells one at a time takes about 30 ms of JavaScript per frame, mostly setting a colour and filling a rectangle for each cell, so the browser can only show every other frame. The DOM based grids, AG Grid and regular-table, manage under 4 FPS while drawing a quarter as many cells. Doom keeps the game running at its normal speed on every page, so a slow page skips frames rather than slowing the game down.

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

[scripts/benchmark.mjs](scripts/benchmark.mjs) opens each page in headless Chrome with [Playwright](https://playwright.dev/), in a 1800 × 1200 window so every grid is shown in full. It lets the title screen demo play for 8 seconds, then counts animation frames for 20 seconds, and prints a Markdown table averaged over 3 runs per page. These environment variables change how it runs:

| Variable     | Default                                 | Description                                                                                    |
| ------------ | --------------------------------------- | ---------------------------------------------------------------------------------------------- |
| `BASE_URL`   | `http://localhost:4173/deephaven-doom/` | The site to test                                                                               |
| `RUNS`       | `3`                                     | Runs per page                                                                                  |
| `WARMUP_MS`  | `8000`                                  | How long the demo plays before measuring                                                       |
| `MEASURE_MS` | `20000`                                 | How long to measure each run                                                                   |
| `CHANNEL`    | `chrome`                                | Browser to use. `CHANNEL=` uses Playwright's Chromium, after `npx playwright install chromium` |
| `HEADLESS`   | `1`                                     | `HEADLESS=0` shows the browser window                                                          |
