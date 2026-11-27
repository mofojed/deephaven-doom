// Benchmarks each Doom page in Chrome.
// Serve a production build first: `npm run build && npm run preview`, then run `npm run benchmark`.
// Each page loads, the title screen demo plays for WARMUP_MS, then animation frames are counted for MEASURE_MS.
import { chromium } from "playwright";

const BASE_URL = process.env.BASE_URL ?? "http://localhost:4173/deephaven-doom/";
const WARMUP_MS = Number(process.env.WARMUP_MS ?? 8000);
const MEASURE_MS = Number(process.env.MEASURE_MS ?? 20000);
const RUNS = Number(process.env.RUNS ?? 3);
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

function percentile(sorted, p) {
  return sorted[Math.min(sorted.length - 1, Math.floor((p / 100) * sorted.length))];
}

function average(values) {
  return values.reduce((sum, value) => sum + value, 0) / values.length;
}

async function measurePage(browser, route) {
  // Big enough to show every page in full, so virtualized grids render every cell
  const page = await browser.newPage({ viewport: { width: 1800, height: 1200 } });
  try {
    await page.goto(`${BASE_URL}#${route}`);
    await page.waitForTimeout(WARMUP_MS);
    const frames = await page.evaluate(
      (ms) =>
        new Promise((resolve) => {
          const times = [];
          const tick = (time) => {
            times.push(time);
            if (time - times[0] < ms) {
              requestAnimationFrame(tick);
            } else {
              resolve(times);
            }
          };
          requestAnimationFrame(tick);
        }),
      MEASURE_MS
    );
    const intervals = frames.slice(1).map((time, i) => time - frames[i]);
    intervals.sort((a, b) => a - b);
    return {
      fps: intervals.length / ((frames.at(-1) - frames[0]) / 1000),
      p50: percentile(intervals, 50),
      p95: percentile(intervals, 95),
    };
  } finally {
    await page.close();
  }
}

const browser = await chromium.launch({
  channel: CHANNEL || undefined,
  headless: HEADLESS,
  args: ["--enable-gpu", "--ignore-gpu-blocklist"],
});

const gpuPage = await browser.newPage();
const gpu = await gpuPage.evaluate(() => {
  const gl = document.createElement("canvas").getContext("webgl");
  const info = gl?.getExtension("WEBGL_debug_renderer_info");
  return info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : "unknown";
});
await gpuPage.close();
console.error(`${browser.browserType().name()} ${browser.version()}, GPU: ${gpu}`);

const rows = [];
for (const { route, name } of PAGES) {
  const runs = [];
  for (let run = 0; run < RUNS; run += 1) {
    const result = await measurePage(browser, route);
    console.error(`${name} run ${run + 1}: ${JSON.stringify(result)}`);
    runs.push(result);
  }
  rows.push({
    name,
    route,
    fps: average(runs.map((r) => r.fps)),
    p50: average(runs.map((r) => r.p50)),
    p95: average(runs.map((r) => r.p95)),
  });
}
await browser.close();

console.log("| Page | Route | FPS | Median frame time | 95th percentile frame time |");
console.log("| --- | --- | ---: | ---: | ---: |");
for (const { name, route, fps, p50, p95 } of rows) {
  console.log(
    `| ${name} | \`#${route}\` | ${fps.toFixed(1)} | ${p50.toFixed(0)} ms | ${p95.toFixed(0)} ms |`
  );
}
