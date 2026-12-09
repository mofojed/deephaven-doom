import { useState } from "react";
import { BarChart, BarRow, BarTable, ChartPicker, Link, Table } from "./Charts";
import { Grid, Selection, getSuite, sourceUrl } from "./catalog";
import { DOOM, DOOM_CELLS, PIVOT, PIVOT_TIMEOUT_MS, SCROLL, SCROLL_ROWS, ScrollResult, TEXT, VERSIONS } from "./results";
import { fastestFirst } from "./sort";

const n = (value: number, digits = 0) =>
  value.toLocaleString("en-US", { minimumFractionDigits: digits, maximumFractionDigits: digits });
const ms = (value: number) => (value >= 1000 ? `${n(value / 1000, 1)} s` : `${n(value)} ms`);

const benchmarkScript = (fn: string): Link => ({ label: `${fn} in benchmark.mjs`, href: sourceUrl("scripts/benchmark.mjs") });

const FRAME_MARKER = { value: 1000 / 60, label: "16.7 ms. Under this, a grid can draw 60 frames a second." };

/** A bar for each grid that has a result */
function barRows<T>(grids: Grid[], results: Record<string, T> | undefined, value: (r: T) => number, label: (r: T) => string): BarRow[] {
  return grids.flatMap((grid) => {
    const r = results?.[grid.id];
    return r == null ? [] : [{ grid, value: value(r), label: label(r) }];
  });
}

type SectionProps = {
  /** The page in the demo, to highlight it in the charts */
  selection: Selection;
  /** Runs a page in the demo */
  onRun: (selection: Partial<Selection>) => void;
};

function DoomBenchmarks({ selection, onRun }: SectionProps) {
  const grids = getSuite("doom").grids;
  return (
    <section id="bench-doom" className="bench-section">
      <h3>Doom</h3>
      <p>
        Doom renders at 640 × 400 and makes up to 35 new frames a second. The canvas grids show every other pixel. AG
        Grid and regular-table only get every fourth, because they can't keep up with more.
      </p>
      <div className="charts">
        <BarChart
          title="Frames per second playing Doom"
          rows={grids.map((grid) => {
            const r = DOOM[grid.id];
            return {
              grid,
              value: r.fps,
              label: `${n(r.fps, 1)} FPS`,
              detail: r.cells == null ? `${r.size} pixels, not cells` : `${r.size} cells`,
              unusual: r.cells !== DOOM_CELLS,
            };
          })}
          better="higher"
          max={60}
          selected={selection.suite === "doom" ? selection.grid : undefined}
          onSelect={(grid) => onRun({ suite: "doom", grid })}
          sources={[{ label: "the pages", href: sourceUrl("src/") }, benchmarkScript("measurePage()")]}
        />
      </div>
      <Table
        caption="All the Doom numbers"
        head={["Page", "Cells per frame", "FPS", "Median frame time", "95th percentile frame time"]}
        rows={grids.map((grid) => {
          const r = DOOM[grid.id];
          return { id: grid.id, cells: [grid.name, r.cells == null ? "–" : n(r.cells), n(r.fps, 1), `${r.p50} ms`, `${r.p95} ms`] };
        })}
      />
    </section>
  );
}

const AVERAGE = "average";

function TextBenchmarks({ selection, onRun }: SectionProps) {
  const suite = getSuite("text");
  const demos = (suite.variants ?? []).filter(({ id }) => TEXT[id] != null);
  const [view, setView] = useState(AVERAGE);
  const demo = demos.find(({ id }) => id === view);

  // Each grid's average over the animations, or its result for the one picked
  const results: Record<string, { busy: number; fps: number }> = Object.fromEntries(
    suite.grids.map((grid) => {
      const picked = demo == null ? demos : [demo];
      const average = (value: (r: { busy: number; fps: number }) => number) =>
        picked.reduce((sum, { id }) => sum + value(TEXT[id][grid.id]), 0) / picked.length;
      return [grid.id, { busy: average((r) => r.busy), fps: average((r) => r.fps) }];
    }),
  );

  return (
    <section id="bench-text" className="bench-section">
      <h3>Text benchmarks</h3>
      <p>
        Five animations that write a coloured character into every cell of a 100 × 50 grid, every frame. Several grids hit
        the 60 FPS cap, so this measures how long the main thread was busy instead. "No grid" is the animation on its
        own. The order barely changes from one animation to the next, so the chart starts with the average.
      </p>
      <div className="charts">
        <BarChart
          title={demo == null ? "Main thread time per frame, averaged over the five animations" : `Main thread time per frame, ${demo.name}`}
          controls={
            <ChartPicker
              label="Animation"
              options={[{ id: AVERAGE, name: "Average" }, ...demos.map(({ id, name }) => ({ id, name }))]}
              value={view}
              onChange={setView}
            />
          }
          rows={barRows(suite.grids, results, (r) => r.busy, (r) => `${n(r.busy, 1)} ms · ${n(r.fps, 0)} FPS`).map((row) =>
            row.grid.id === "deephaven" ? { ...row, detail: "1.34.3, before PR #2874" } : row,
          )}
          better="lower"
          marker={FRAME_MARKER}
          selected={selection.suite === "text" ? selection.grid : undefined}
          onSelect={(grid) => onRun({ suite: "text", grid, variant: demo?.id ?? demos[0].id })}
          sources={[
            demo == null
              ? { label: "the animations", href: sourceUrl("src/text-demos/demos/") }
              : { label: `${demo.id}.ts`, href: sourceUrl(`src/text-demos/demos/${demo.id}.ts`) },
            { label: "the grids", href: sourceUrl("src/text-demos/grids/") },
            benchmarkScript("measurePage()"),
          ]}
        />
      </div>
      <Table
        caption="All the text benchmark numbers: FPS (main thread time per frame)"
        head={["Grid", ...demos.map(({ name }) => name)]}
        rows={suite.grids.map((grid) => ({
          id: grid.id,
          cells: [grid.name, ...demos.map(({ id }) => `${n(TEXT[id][grid.id].fps, 1)} (${n(TEXT[id][grid.id].busy, 1)} ms)`)],
        }))}
      />
    </section>
  );
}

function ScrollBenchmarks({ selection, onRun }: SectionProps) {
  const grids = getSuite("scroll").grids;
  return (
    <section id="bench-scroll" className="bench-section">
      <h3>Scrolling a billion rows</h3>
      <p>
        {n(SCROLL_ROWS)} rows of made up trades, computed when the grid asks for them. Chrome won't make an element taller
        than about 1.7 million rows, so past that, grids that use the browser's scrolling have to fake it.
      </p>
      <div className="charts">
        <BarTable<ScrollResult>
          title={`Scrolling ${n(SCROLL_ROWS)} rows with the mouse wheel`}
          note="Every grid scrolled at 60 FPS except AG Grid, at 53."
          rows={fastestFirst(
            grids.map((grid) => ({ grid, result: SCROLL[grid.id] })),
            ({ result }) => result.wheelBusy,
            "lower",
          )}
          columns={[
            { label: "Main thread time per frame", value: (r) => r.wheelBusy, format: (r) => `${n(r.wheelBusy, 1)} ms`, bar: true },
            { label: "Rows a wheel step", hint: "should be 10", value: (r) => r.rowsPerStep, format: (r) => n(r.rowsPerStep), right: (r) => r.rowsPerStep === 10 },
            { label: "Rows off after a jump", hint: "should be 0", value: (r) => r.rowsFromTarget, format: (r) => n(r.rowsFromTarget), right: (r) => r.rowsFromTarget === 0 },
          ]}
          selected={selection.suite === "scroll" ? selection.grid : undefined}
          onSelect={(grid) => onRun({ suite: "scroll", grid, variant: String(SCROLL_ROWS) })}
          sources={[{ label: "the grids", href: sourceUrl("src/big-table/grids/") }, benchmarkScript("measureScroll()")]}
        />
      </div>
      <Table
        caption="All the scrolling numbers"
        head={[
          "Grid",
          "Wheel FPS",
          "Wheel ms per frame",
          "Rows per wheel step",
          "Jumping FPS",
          "Jumping ms per frame",
          "Median rows off after a jump",
          "Rows shown at the end",
          "Time to first rows",
        ]}
        rows={grids.map((grid) => {
          const r = SCROLL[grid.id];
          return {
            id: grid.id,
            cells: [
              grid.name,
              n(r.wheelFps, 1),
              `${n(r.wheelBusy, 1)} ms`,
              n(r.rowsPerStep),
              n(r.jumpFps, 1),
              `${n(r.jumpBusy, 1)} ms`,
              n(r.rowsFromTarget),
              n(r.rowsAtEnd),
              `${n(r.firstRowsMs)} ms`,
            ],
          };
        })}
      />
    </section>
  );
}

/** What the benchmark shows for an expand that timed out */
const TIMED_OUT = `Over ${PIVOT_TIMEOUT_MS / 1000} s`;
/** A time in the pivot table, or what to show when it timed out, or was skipped after a timeout */
const tableMs = (value: number | null, missing = "Skipped") => (value == null ? missing : `${n(value)} ms`);

function PivotBenchmarks({ selection, onRun }: SectionProps) {
  const suite = getSuite("pivot");
  const sizes = suite.variants ?? [];
  const [size, setSize] = useState(sizes[sizes.length - 1].id);
  const results = PIVOT[size];
  const sizeName = sizes.find(({ id }) => id === size)?.name ?? size;
  const selected = selection.suite === "pivot" && selection.variant === size ? selection.grid : undefined;
  const run = (grid: string) => onRun({ suite: "pivot", grid, variant: size });
  const sources = [{ label: "the grids", href: sourceUrl("src/pivot-table/grids/") }, benchmarkScript("measurePivot()")];
  const picker = <ChartPicker label="Size" options={sizes} value={size} onChange={setSize} />;

  return (
    <section id="bench-pivot" className="bench-section">
      <h3>Pivot tables</h3>
      <p>
        N accounts down the side and N products across the top, where clicking one expands it into 10 more. Every grid
        expands rows quickly, up to 100,000 of them. Columns are another story.
      </p>
      <div className="section-picker">
        <span className="choices-label">Size</span>
        {picker}
      </div>
      <div className="charts">
        <BarChart
          title={`Time to expand a column, ${sizeName}`}
          note="Anything up to about 17 ms is done by the next frame."
          rows={barRows(
            suite.grids,
            results,
            (r) => r.expandColumn[0] ?? PIVOT_TIMEOUT_MS,
            (r) => (r.expandColumn[0] == null ? TIMED_OUT : ms(r.expandColumn[0])),
          ).map((row) =>
            row.value >= PIVOT_TIMEOUT_MS
              ? { ...row, detail: "gave up waiting", unusual: true }
              : row.grid.id === "ag-grid"
                ? { ...row, detail: "redefines every column" }
                : row,
          )}
          better="lower"
          max={200}
          selected={selected}
          onSelect={run}
          sources={sources}
        />
        <BarChart
          title={`Frames per second, expanding or collapsing a row and a column every frame, ${sizeName}`}
          rows={barRows(
            suite.grids,
            results,
            (r) => r.toggleFps ?? 0,
            (r) => (r.toggleFps == null ? "Skipped" : `${n(r.toggleFps, 1)} FPS`),
          ).map((row) =>
            results?.[row.grid.id]?.toggleFps == null
              ? { ...row, detail: "not measured, expanding a column timed out", unusual: true }
              : row,
          )}
          better="higher"
          max={60}
          selected={selected}
          onSelect={run}
          sources={sources}
        />
      </div>
      <Table
        caption="All the pivot table numbers"
        head={[
          "Size",
          "Grid",
          "Time to first cells",
          "JS heap",
          "Expand a row, then its child",
          "Collapse the row",
          "Expand a column, then its child",
          "Collapse the column",
          "Toggling every frame",
        ]}
        rows={sizes.flatMap((s) =>
          suite.grids.map((grid) => {
            const r = PIVOT[s.id][grid.id];
            return {
              id: `${s.id}/${grid.id}`,
              cells: [
                s.name,
                grid.name,
                `${n(r.firstCellsMs)} ms`,
                `${r.heapMb} MB`,
                `${n(r.expandRow[0])} ms, ${n(r.expandRow[1])} ms`,
                `${n(r.collapseRow)} ms`,
                `${tableMs(r.expandColumn[0], TIMED_OUT)}, ${tableMs(r.expandColumn[1])}`,
                tableMs(r.collapseColumn),
                r.toggleFps == null || r.toggleBusy == null
                  ? "Skipped"
                  : `${n(r.toggleFps, 1)} FPS (${n(r.toggleBusy, 1)} ms)`,
              ],
            };
          }),
        )}
      />
    </section>
  );
}

/** Every benchmark result, as charts */
function Benchmarks(props: SectionProps) {
  return (
    <section id="benchmarks" className="section">
      <h2>Benchmarks</h2>
      <p className="section-lede">
        Fastest first. Each grid keeps its colour throughout, and grey is a plain canvas rather than a grid. ⚠ marks
        anything out of the ordinary. Click a bar to load that page in the demo. {VERSIONS}
      </p>
      <DoomBenchmarks {...props} />
      <TextBenchmarks {...props} />
      <ScrollBenchmarks {...props} />
      <PivotBenchmarks {...props} />
    </section>
  );
}

export default Benchmarks;
