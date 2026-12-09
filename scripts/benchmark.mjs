// Benchmarks each Doom page and each text demo in Chrome.
// Serve a production build first: `npm run build && npm run preview`, then run `npm run benchmark`.
// Each page loads and warms up, then animation frames are counted for MEASURE_MS.
import { chromium } from "playwright";

const BASE_URL = process.env.BASE_URL ?? "http://localhost:4173/deephaven-doom/bench.html";
const WARMUP_MS = Number(process.env.WARMUP_MS ?? 8000);
const TEXT_WARMUP_MS = Number(process.env.TEXT_WARMUP_MS ?? 3000);
const MEASURE_MS = Number(process.env.MEASURE_MS ?? 20000);
const RUNS = Number(process.env.RUNS ?? 3);
// Which benchmarks to run: `doom`, `text`, `scroll`, `pivot` or `all`
const SUITE = process.env.SUITE ?? "all";
// Use the installed Chrome by default, so the GPU is used. Set CHANNEL= to use Playwright's bundled Chromium.
const CHANNEL = process.env.CHANNEL ?? "chrome";
const HEADLESS = process.env.HEADLESS !== "0";

const PAGES = [
  { route: "/", name: "@deephaven/grid" },
  { route: "/ag-grid", name: "AG Grid" },
  { route: "/glide-grid", name: "Glide Data Grid" },
  { route: "/regular-table", name: "regular-table" },
  { route: "/direct-canvas", name: "Canvas, cell by cell (baseline)" },
  { route: "/canvas-image", name: "Canvas, putImageData (baseline)" },
];

// The text demos and grids in src/text-demos, at #/text/<demo>/<grid>. The Doom ones warm up like the Doom pages, so the
// game has loaded and is playing its title demo. Set TEXT_DEMOS or TEXT_GRIDS to a comma-separated list of IDs to run
// only those.
const TEXT_DEMOS = [
  { id: "matrix", name: "Matrix rain" },
  { id: "plasma", name: "ASCII plasma" },
  { id: "donut", name: "Spinning donut" },
  { id: "fire", name: "Doom fire" },
  { id: "terminal", name: "Market terminal" },
  { id: "doom-ascii", name: "ASCII Doom", warmupMs: WARMUP_MS },
  { id: "doom-dots", name: "Doom dots", warmupMs: WARMUP_MS },
].filter(({ id }) => process.env.TEXT_DEMOS == null || process.env.TEXT_DEMOS.split(",").includes(id));
const TEXT_GRIDS = [
  { id: "deephaven", name: "@deephaven/grid" },
  { id: "ag-grid", name: "AG Grid" },
  { id: "glide-grid", name: "Glide Data Grid" },
  { id: "regular-table", name: "regular-table" },
  { id: "canvas", name: "Canvas, fillText (baseline)" },
  { id: "none", name: "No grid (demo only)" },
].filter(({ id }) => process.env.TEXT_GRIDS == null || process.env.TEXT_GRIDS.split(",").includes(id));

// The big table pages in src/big-table, at #/scroll/<grid>?rows=<rows>
const SCROLL_ROWS = Number(process.env.SCROLL_ROWS ?? 1_000_000_000);
const SCROLL_GRIDS = [
  { id: "deephaven", name: "@deephaven/grid" },
  { id: "ag-grid", name: "AG Grid" },
  { id: "glide-grid", name: "Glide Data Grid" },
  { id: "regular-table", name: "regular-table" },
  { id: "canvas", name: "Canvas (baseline)" },
];

// The pivot pages in src/pivot-table, at #/pivot/<grid>?n=<size>, with size rows and size columns before expanding
const PIVOT_SIZES = (process.env.PIVOT_SIZES ?? "1000,10000,100000,1000000").split(",").map(Number);
// Expanding a row or column of a pivot shows this many more
const PIVOT_CHILDREN = 10;
const PIVOT_GRIDS = SCROLL_GRIDS;
// How long to wait for a pivot to show its first cells, or to expand, before giving up on it
const PIVOT_TIMEOUT_MS = Number(process.env.PIVOT_TIMEOUT_MS ?? 120000);

const ROW_HEIGHT = 20;
// A frame that comes within this long of the last one is on time, so the page isn't busy
const ON_TIME_FRAME_MS = 25;
// One notch of a mouse wheel is usually 100 to 120 px, so this is a quick spin
const WHEEL_DELTA = 200;
const WHEEL_INTERVAL_MS = 16;

function percentile(sorted, p) {
  return sorted[Math.min(sorted.length - 1, Math.floor((p / 100) * sorted.length))];
}

function average(values) {
  return values.reduce((sum, value) => sum + value, 0) / values.length;
}

/**
 * Counts animation frames for `ms`, and the main thread's task time: script, style, layout and paint, but not GPU work.
 * With `jump`, scrolls the big table to a random row on every frame. With `toggle`, a visible range of the pivot,
 * expands or collapses a random row and column in that range on every frame.
 */
async function measureFrames(page, ms, { jump = false, toggle = null } = {}) {
  const cdp = await page.context().newCDPSession(page);
  await cdp.send("Performance.enable");
  const taskSeconds = async () => {
    const { metrics } = await cdp.send("Performance.getMetrics");
    return metrics.find(({ name }) => name === "TaskDuration").value;
  };
  const startTask = await taskSeconds();
  const frames = await page.evaluate(
    ({ ms, jump, toggle }) =>
      new Promise((resolve) => {
        const times = [];
        const tick = (time) => {
          times.push(time);
          if (time - times[0] < ms) {
            if (jump) {
              window.bigTable.scrollToRow(Math.floor(Math.random() * window.bigTable.rowCount));
            }
            if (toggle != null) {
              const { top, bottom, left, right } = toggle;
              window.pivotTable.toggleRow(top + Math.floor(Math.random() * (bottom - top + 1)));
              window.pivotTable.toggleColumn(left + Math.floor(Math.random() * (right - left + 1)));
            }
            requestAnimationFrame(tick);
          } else {
            resolve(times);
          }
        };
        requestAnimationFrame(tick);
      }),
    { ms, jump, toggle }
  );
  const busyMs = ((await taskSeconds()) - startTask) * 1000;
  await cdp.detach();
  const intervals = frames.slice(1).map((time, i) => time - frames[i]);
  intervals.sort((a, b) => a - b);
  return {
    fps: intervals.length / ((frames.at(-1) - frames[0]) / 1000),
    busy: busyMs / intervals.length,
    p50: percentile(intervals, 50),
    p95: percentile(intervals, 95),
  };
}

async function measurePage(browser, route, warmupMs) {
  // Big enough to show every page in full, so virtualized grids render every cell
  const page = await browser.newPage({ viewport: { width: 1800, height: 1200 } });
  try {
    await page.goto(`${BASE_URL}#${route}`);
    await page.waitForTimeout(warmupMs);
    return await measureFrames(page, MEASURE_MS);
  } finally {
    await page.close();
  }
}

const visibleRows = (page) => page.evaluate(() => window.bigTable?.visibleRows());

/** Scrolls a big table with the mouse wheel, then by jumping to random rows, then checks where jumps land */
async function measureScroll(browser, gridId) {
  const page = await browser.newPage({ viewport: { width: 1800, height: 1200 } });
  try {
    const start = Date.now();
    await page.goto(`${BASE_URL}#/scroll/${gridId}?rows=${SCROLL_ROWS}`);
    await page.waitForFunction(() => window.bigTable?.visibleRows() != null, null, { timeout: 60000 });
    const readyMs = Date.now() - start;
    await page.waitForTimeout(1000);

    // Spin the mouse wheel over the middle of the table. These are real input events, so the browser scrolls DOM grids natively.
    const center = await page.evaluate(() => {
      const rect = document.querySelector(".text-demo-page > :last-child").getBoundingClientRect();
      return { x: rect.x + rect.width / 2, y: rect.y + rect.height / 2 };
    });
    await page.mouse.move(center.x, center.y);
    const wheelStartTop = (await visibleRows(page)).top;
    let steps = 0;
    let measuring = true;
    const wheelFrames = measureFrames(page, MEASURE_MS).finally(() => {
      measuring = false;
    });
    while (measuring) {
      await page.mouse.wheel(0, WHEEL_DELTA);
      steps += 1;
      await page.waitForTimeout(WHEEL_INTERVAL_MS);
    }
    const wheel = await wheelFrames;
    await page.waitForTimeout(500);
    const wheelRows = (await visibleRows(page)).top - wheelStartTop;

    const jump = await measureFrames(page, MEASURE_MS, { jump: true });

    // Jump to rows spread through the table, and see how far from each the grid lands
    const errors = [];
    for (let i = 1; i < 10; i += 1) {
      const target = Math.floor((SCROLL_ROWS * i) / 10) + 12345;
      await page.evaluate((row) => window.bigTable.scrollToRow(row), target);
      await page.waitForTimeout(300);
      errors.push(Math.abs((await visibleRows(page)).top - target));
    }
    errors.sort((a, b) => a - b);

    await page.evaluate((row) => window.bigTable.scrollToRow(row), SCROLL_ROWS - 1);
    await page.waitForTimeout(500);
    const end = await visibleRows(page);

    return {
      readyMs,
      wheel: { ...wheel, rowsPerStep: wheelRows / steps },
      jump: { ...jump, error: percentile(errors, 50) },
      reachesEnd: end.bottom === SCROLL_ROWS - 1,
      rowsAtEnd: end.bottom - end.top + 1,
    };
  } finally {
    await page.close();
  }
}

const visibleRange = (page) => page.evaluate(() => window.pivotTable?.visibleRange());

/**
 * Expands or collapses a row or column of the pivot, the way clicking it does, and times how long until the grid has
 * finished: the first frame after which two frames in a row come on time. Returns null if it doesn't finish in time.
 */
async function timeToggle(page, axis, index) {
  return page.evaluate(
    ({ axis, index, timeoutMs, onTimeMs }) =>
      new Promise((resolve) => {
        const start = performance.now();
        if (axis === "row") {
          window.pivotTable.toggleRow(index);
        } else {
          window.pivotTable.toggleColumn(index);
        }
        const frames = [];
        const tick = () => {
          const now = performance.now();
          frames.push(now);
          const n = frames.length;
          if (n >= 3 && frames[n - 1] - frames[n - 2] < onTimeMs && frames[n - 2] - frames[n - 3] < onTimeMs) {
            resolve(frames[n - 3] - start);
          } else if (now - start > timeoutMs) {
            resolve(null);
          } else {
            requestAnimationFrame(tick);
          }
        };
        requestAnimationFrame(tick);
      }),
    { axis, index, timeoutMs: PIVOT_TIMEOUT_MS, onTimeMs: ON_TIME_FRAME_MS }
  );
}

/**
 * Expands an item, then its first child, then collapses the item, and checks the count after each. If expanding times
 * out, skips the rest, since a grid that slow can take many minutes more for each.
 */
async function timeExpansion(page, axis, index, size) {
  const count = () => page.evaluate((axis) => window.pivotTable[axis === "row" ? "rows" : "columns"].count, axis);
  const expand = await timeToggle(page, axis, index);
  if (expand == null) {
    return { expand, expandChild: null, collapse: null };
  }
  const expandOk = (await count()) === size + PIVOT_CHILDREN;
  await page.waitForTimeout(300);
  const expandChild = await timeToggle(page, axis, index + 1);
  const expandChildOk = (await count()) === size + 2 * PIVOT_CHILDREN;
  await page.waitForTimeout(300);
  const collapse = await timeToggle(page, axis, index);
  const collapseOk = (await count()) === size;
  await page.waitForTimeout(300);
  if (!expandOk || !expandChildOk || !collapseOk) {
    console.error(`Warning: expanding ${axis} ${index} gave the wrong ${axis} count`);
  }
  return { expand, expandChild, collapse };
}

/**
 * Loads a size × size pivot and scrolls to the middle. Times expanding a row, then its first child, then collapsing
 * the row, and the same for a column. Then toggles a random row and column in view on every frame.
 * Returns `{ failed }` if the pivot doesn't show any cells in time.
 */
async function measurePivot(browser, gridId, size) {
  const page = await browser.newPage({ viewport: { width: 1800, height: 1200 } });
  try {
    const start = Date.now();
    await page.goto(`${BASE_URL}#/pivot/${gridId}?n=${size}`);
    try {
      await page.waitForFunction(() => window.pivotTable?.visibleRange() != null, null, { timeout: PIVOT_TIMEOUT_MS });
    } catch {
      return { failed: true };
    }
    const readyMs = Date.now() - start;
    await page.waitForTimeout(1000);
    const heapMB = await page.evaluate(() => performance.memory.usedJSHeapSize / 1e6);

    const middle = Math.floor(size / 2);
    await page.evaluate((middle) => window.pivotTable.scrollToCell(middle, middle), middle);
    await page.waitForTimeout(1000);
    const { top, left } = await visibleRange(page);
    const row = await timeExpansion(page, "row", top, size);
    const column = await timeExpansion(page, "column", left, size);

    const timedOut = [row, column].some(({ expand }) => expand == null);
    const toggle = timedOut ? null : await measureFrames(page, MEASURE_MS, { toggle: await visibleRange(page) });

    return { failed: false, readyMs, heapMB, row, column, toggle };
  } finally {
    await page.close();
  }
}

/** Averages each number in a list of results with the same shape */
function averageResults(runs) {
  const [first] = runs;
  if (runs.some((run) => run == null)) {
    return null;
  }
  if (runs.some((run) => run?.failed)) {
    return { failed: true };
  }
  if (typeof first === "number") {
    return average(runs);
  }
  if (first == null || typeof first !== "object") {
    return first;
  }
  return Object.fromEntries(Object.keys(first).map((key) => [key, averageResults(runs.map((run) => run[key]))]));
}

async function measureRuns(name, measure) {
  const runs = [];
  for (let run = 0; run < RUNS; run += 1) {
    const result = await measure();
    console.error(`${name} run ${run + 1}: ${JSON.stringify(result)}`);
    runs.push(result);
  }
  return averageResults(runs);
}

const browser = await chromium.launch({
  channel: CHANNEL || undefined,
  headless: HEADLESS,
  // Smooth scrolling animates each wheel step over several frames, so turn it off to scroll by exactly WHEEL_DELTA
  args: ["--enable-gpu", "--ignore-gpu-blocklist", "--disable-smooth-scrolling"],
});

const gpuPage = await browser.newPage();
const gpu = await gpuPage.evaluate(() => {
  const gl = document.createElement("canvas").getContext("webgl");
  const info = gl?.getExtension("WEBGL_debug_renderer_info");
  return info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : "unknown";
});
await gpuPage.close();
console.error(`${browser.browserType().name()} ${browser.version()}, GPU: ${gpu}`);

const output = [];

if (SUITE === "all" || SUITE === "doom") {
  const rows = [];
  for (const { route, name } of PAGES) {
    rows.push({ name, route, ...(await measureRuns(name, () => measurePage(browser, route, WARMUP_MS))) });
  }
  output.push("### Doom", "");
  output.push("| Page | Route | FPS | Median frame time | 95th percentile frame time |");
  output.push("| --- | --- | ---: | ---: | ---: |");
  for (const { name, route, fps, p50, p95 } of rows) {
    output.push(
      `| ${name} | \`#${route}\` | ${fps.toFixed(1)} | ${p50.toFixed(0)} ms | ${p95.toFixed(0)} ms |`
    );
  }
  output.push("");
}

if (SUITE === "all" || SUITE === "text") {
  const results = [];
  for (const demo of TEXT_DEMOS) {
    for (const grid of TEXT_GRIDS) {
      const route = `/text/${demo.id}/${grid.id}`;
      const result = await measureRuns(`${demo.name} in ${grid.name}`, () =>
        measurePage(browser, route, demo.warmupMs ?? TEXT_WARMUP_MS)
      );
      results.push({ demo, grid, route, ...result });
    }
  }

  output.push("### Text demos: FPS (main thread time per frame)", "");
  output.push(`| Demo | ${TEXT_GRIDS.map(({ name }) => name).join(" | ")} |`);
  output.push(`| --- | ${TEXT_GRIDS.map(() => "---:").join(" | ")} |`);
  for (const demo of TEXT_DEMOS) {
    const cells = TEXT_GRIDS.map((grid) => {
      const { fps, busy } = results.find((r) => r.demo === demo && r.grid === grid);
      return `${fps.toFixed(1)} (${busy.toFixed(1)} ms)`;
    });
    output.push(`| ${demo.name} | ${cells.join(" | ")} |`);
  }
  output.push("");

  output.push("### Text demos: details", "");
  output.push(
    "| Demo | Grid | Route | FPS | Main thread time per frame | Median frame time | 95th percentile frame time |"
  );
  output.push("| --- | --- | --- | ---: | ---: | ---: | ---: |");
  for (const { demo, grid, route, fps, busy, p50, p95 } of results) {
    output.push(
      `| ${demo.name} | ${grid.name} | \`#${route}\` | ${fps.toFixed(1)} | ${busy.toFixed(1)} ms | ${p50.toFixed(0)} ms | ${p95.toFixed(0)} ms |`
    );
  }
  output.push("");
}

if (SUITE === "all" || SUITE === "scroll") {
  const results = [];
  for (const grid of SCROLL_GRIDS) {
    results.push({ grid, ...(await measureRuns(`Scrolling ${grid.name}`, () => measureScroll(browser, grid.id))) });
  }
  const rows = SCROLL_ROWS.toLocaleString("en-US");
  const expectedStep = WHEEL_DELTA / ROW_HEIGHT;

  output.push(`### Scrolling ${rows} rows with the mouse wheel`, "");
  output.push(
    `| Grid | FPS | Main thread time per frame | 95th percentile frame time | Rows per wheel step (exact is ${expectedStep}) |`
  );
  output.push("| --- | ---: | ---: | ---: | ---: |");
  for (const { grid, wheel } of results) {
    output.push(
      `| ${grid.name} | ${wheel.fps.toFixed(1)} | ${wheel.busy.toFixed(1)} ms | ${wheel.p95.toFixed(0)} ms | ${Math.round(
        wheel.rowsPerStep
      ).toLocaleString("en-US")} |`
    );
  }
  output.push("");

  output.push(`### Jumping to a random row of ${rows} every frame`, "");
  output.push(
    "| Grid | Time to first rows | FPS | Main thread time per frame | 95th percentile frame time | Median rows from the target | Shows the last row | Rows shown at the end |"
  );
  output.push("| --- | ---: | ---: | ---: | ---: | ---: | --- | ---: |");
  for (const { grid, readyMs, jump, reachesEnd, rowsAtEnd } of results) {
    output.push(
      `| ${grid.name} | ${readyMs.toFixed(0)} ms | ${jump.fps.toFixed(1)} | ${jump.busy.toFixed(1)} ms | ${jump.p95.toFixed(
        0
      )} ms | ${Math.round(jump.error).toLocaleString("en-US")} | ${reachesEnd ? "Yes" : "No"} | ${Math.round(rowsAtEnd)} |`
    );
  }
  output.push("");
}

if (SUITE === "all" || SUITE === "pivot") {
  const results = [];
  for (const size of PIVOT_SIZES) {
    for (const grid of PIVOT_GRIDS) {
      const label = `${size} × ${size} pivot in ${grid.name}`;
      results.push({ size, grid, ...(await measureRuns(label, () => measurePivot(browser, grid.id, size))) });
    }
  }
  const fmt = (value) => Math.round(value).toLocaleString("en-US");
  const ms = (value) => (value == null ? `Over ${PIVOT_TIMEOUT_MS / 1000} s` : `${fmt(value)} ms`);
  // Once expanding times out, the rest of the toggles are skipped
  const skipped = (expand, value) => (expand == null ? "Skipped" : ms(value));

  output.push("### Pivot tables: expanding and collapsing", "");
  output.push(
    "| Size | Grid | Time to first cells | JS heap | Expand a row, then its child | Collapse the row | Expand a column, then its child | Collapse the column | Toggling a row and a column every frame: FPS (main thread time per frame) |"
  );
  output.push("| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |");
  for (const { size, grid, failed, readyMs, heapMB, row, column, toggle } of results) {
    const name = `${fmt(size)} × ${fmt(size)}`;
    if (failed) {
      output.push(`| ${name} | ${grid.name} | Didn't load in ${PIVOT_TIMEOUT_MS / 1000} s | | | | | | |`);
      continue;
    }
    output.push(
      `| ${name} | ${grid.name} | ${ms(readyMs)} | ${fmt(heapMB)} MB | ${ms(row.expand)}, ${skipped(row.expand, row.expandChild)} | ${skipped(
        row.expand,
        row.collapse
      )} | ${ms(column.expand)}, ${skipped(column.expand, column.expandChild)} | ${skipped(
        column.expand,
        column.collapse
      )} | ${toggle == null ? "Skipped" : `${toggle.fps.toFixed(1)} (${toggle.busy.toFixed(1)} ms)`} |`
    );
  }
  output.push("");
}

await browser.close();
console.log(output.join("\n"));
