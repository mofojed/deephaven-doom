import { useCallback, useEffect, useRef, useState } from "react";
import { Navigate, useLocation, useNavigate } from "react-router";
import BenchFrame from "./BenchFrame";
import Benchmarks from "./Benchmarks";
import {
  BENCH_URL,
  GLIDE_DOOM_URL,
  GRID_SOURCE_URL,
  GRID_URL,
  GRID_URLS,
  Option,
  PR_URL,
  REPO_URL,
  SUITES,
  Selection,
  benchRoute,
  getSuite,
  hasSound,
  resolveSelection,
  siteRoute,
  sourceUrl,
} from "./catalog";
import { DOOM, DOOM_CELLS, MEASURED_ON, PIVOT, SCROLL, SCROLL_ROWS, TEXT, TEXT_SIZE } from "./results";

/** The Doom pages used to be at #/ag-grid and so on */
const LEGACY_DOOM_ROUTES = ["ag-grid", "glide-grid", "regular-table", "direct-canvas", "canvas-image"];

/** Reads the selected page from the route, or null on the home page */
function parseRoute(pathname: string, search: URLSearchParams): Partial<Selection> | null {
  const [first, second, third] = pathname.split("/").filter(Boolean);
  switch (first) {
    case undefined:
      return null;
    case "doom":
      return { suite: "doom", grid: second };
    case "text":
      return { suite: "text", variant: second, grid: third };
    case "scroll":
      return { suite: "scroll", grid: second, variant: search.get("rows") ?? undefined };
    case "pivot":
      return { suite: "pivot", grid: second, variant: search.get("n") ?? undefined };
    default:
      return LEGACY_DOOM_ROUTES.includes(first) ? { suite: "doom", grid: first } : null;
  }
}

function scrollToId(id: string) {
  document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });
}

const TOC = [
  { id: "top", label: "Demo" },
  { id: "about", label: "Why Doom?" },
  { id: "benchmarks", label: "Benchmarks" },
  { id: "bench-doom", label: "Doom", sub: true },
  { id: "bench-text", label: "Text benchmarks", sub: true },
  { id: "bench-scroll", label: "A billion rows", sub: true },
  { id: "bench-pivot", label: "Pivot tables", sub: true },
  { id: "learned", label: "What we learned" },
  { id: "measuring", label: "How we measure" },
];

/** Links to each section, highlighting the one at the top of the window */
function TableOfContents() {
  const [active, setActive] = useState(TOC[0].id);
  useEffect(() => {
    // Recomputed on scroll and resize, which only reads a few positions
    const update = () => {
      let current = TOC[0].id;
      for (const { id } of TOC) {
        const element = document.getElementById(id);
        if (element && element.getBoundingClientRect().top <= window.innerHeight * 0.3) current = id;
      }
      setActive(current);
    };
    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, []);

  return (
    <nav className="toc" aria-label="On this page">
      <p className="toc-title">On this page</p>
      <ul>
        {TOC.map(({ id, label, sub }) => (
          <li key={id} className={sub ? "sub" : undefined}>
            <a
              href={`#${id}`}
              className={id === active ? "active" : undefined}
              aria-current={id === active ? "location" : undefined}
              onClick={(event) => {
                // The router owns the URL's hash, so scroll instead of following the link
                event.preventDefault();
                scrollToId(id);
              }}
            >
              {label}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}

function Choices({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: (Option & { baseline?: boolean })[];
  value: string | undefined;
  onChange: (id: string) => void;
}) {
  return (
    <div className="choices" role="group" aria-label={label}>
      <span className="choices-label">{label}</span>
      <div className="choices-options">
        {options.map(({ id, name, baseline }) => (
          <button
            key={id}
            type="button"
            className={`choice ${id === value ? "selected" : ""} ${baseline ? "baseline" : ""}`}
            aria-pressed={id === value}
            onClick={() => onChange(id)}
          >
            {name}
          </button>
        ))}
      </div>
    </div>
  );
}

/** The frame rate the benchmark measured for the page in the demo, or null if it isn't benchmarked */
function benchmarkFps({ suite, grid, variant }: Selection): number | null {
  switch (suite) {
    case "doom":
      return DOOM[grid]?.fps ?? null;
    case "text":
      return (variant == null ? undefined : TEXT[variant]?.[grid]?.fps) ?? null;
    case "scroll":
      // Scrolling with the wheel, which was measured with a billion rows
      return variant === String(SCROLL_ROWS) ? (SCROLL[grid]?.wheelFps ?? null) : null;
    case "pivot":
      // Expanding or collapsing a row and a column every frame
      return (variant == null ? undefined : PIVOT[variant]?.[grid]?.toggleFps) ?? null;
  }
}

/**
 * How much the page draws: the cells a frame, or the size of the table. Unusual if it isn't what
 * the other grids draw, like the Doom pages that only keep up with a quarter of the cells.
 */
function pageSize({ suite, grid, variant }: Selection): { label: string; value: string; unusual: boolean } {
  const n = (value: number) => value.toLocaleString("en-US");
  switch (suite) {
    case "doom": {
      const r = DOOM[grid];
      return r.cells == null
        ? { label: "Pixels", value: r.size, unusual: true }
        : { label: "Cells", value: r.size, unusual: r.cells !== DOOM_CELLS };
    }
    case "text":
      return { label: "Cells", value: TEXT_SIZE, unusual: false };
    case "scroll":
      return { label: "Rows", value: n(Number(variant)), unusual: false };
    case "pivot":
      return { label: "Cells", value: `${n(Number(variant))} × ${n(Number(variant))}`, unusual: false };
  }
}

/** Colours a frame rate: green near 60, amber, then red */
function FpsValue({ fps }: { fps: number | null }) {
  if (fps == null) return <span className="fps">–</span>;
  const level = fps >= 50 ? "good" : fps >= 20 ? "warning" : "bad";
  return <span className={`fps ${level}`}>{fps >= 10 ? Math.round(fps) : fps.toFixed(1)} FPS</span>;
}

function SoundIcon({ muted }: { muted: boolean }) {
  return (
    <svg className="icon" viewBox="0 0 24 24" aria-hidden>
      <path d="M4 9h4l5-4v14l-5-4H4z" fill="currentColor" />
      {muted ? (
        <path d="M16 9l6 6M22 9l-6 6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      ) : (
        <path d="M16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12" stroke="currentColor" strokeWidth="2" fill="none" strokeLinecap="round" />
      )}
    </svg>
  );
}

function hintFor(selection: Selection): string {
  switch (selection.suite) {
    case "doom":
      return "Click the game to play: arrow keys to move, Ctrl to fire, Space to open doors, Esc for the menu.";
    case "text":
      return hasSound(selection) ? "Click the grid to play: arrow keys to move, Ctrl to fire, Space to open doors." : "";
    case "scroll":
      return "Scroll with the wheel or the scroll bar, or jump with the buttons above the table.";
    case "pivot":
      return "Click an account, or a product's header, to expand it. Hold Shift to scroll sideways with the wheel.";
  }
}

/** Buttons that scroll the table in the demo, through the controller the page puts on its window */
function jumpsFor({ suite, variant }: Selection): { label: string; jump: (page: Window) => void }[] {
  const size = Number(variant);
  const random = () => Math.floor(Math.random() * size);
  switch (suite) {
    case "scroll":
      return [
        { label: "Jump to a random row", jump: (page) => page.bigTable?.scrollToRow(random()) },
        { label: "Jump to the end", jump: (page) => page.bigTable?.scrollToRow(size - 1) },
      ];
    case "pivot":
      return [
        { label: "Jump to a random cell", jump: (page) => page.pivotTable?.scrollToCell(random(), random()) },
        { label: "Jump to the last cell", jump: (page) => page.pivotTable?.scrollToCell(size - 1, size - 1) },
      ];
    default:
      return [];
  }
}

type DemoProps = {
  selection: Selection;
  onSelect: (next: Partial<Selection>) => void;
  muted: boolean;
  onToggleMute: () => void;
};

function Demo({ selection, onSelect, muted, onToggleMute }: DemoProps) {
  const suite = getSuite(selection.suite);
  const grid = suite.grids.find(({ id }) => id === selection.grid) ?? suite.grids[0];
  const variant = suite.variants?.find(({ id }) => id === selection.variant);
  const [fps, setFps] = useState<number | null>(null);
  const src = `${BENCH_URL}#${benchRoute(selection)}`;
  const sound = hasSound(selection);
  const benchmark = benchmarkFps(selection);
  const size = pageSize(selection);
  const hint = hintFor(selection);
  const jumps = jumpsFor(selection);

  // Apply the mute setting to each page as it loads, and whenever it changes
  const pageRef = useRef<Window | null>(null);
  const mutedRef = useRef(muted);
  const handlePageLoad = useCallback((page: Window) => {
    pageRef.current = page;
    page.setDoomMuted?.(mutedRef.current);
  }, []);
  useEffect(() => {
    mutedRef.current = muted;
    pageRef.current?.setDoomMuted?.(muted);
  }, [muted]);

  return (
    <section id="demo" className="demo" aria-label="Demo">
      <div className="demo-top">
        <div className="demo-stats">
          <div className="stat">
            <span className="stat-label">In your browser</span>
            <FpsValue fps={fps} />
          </div>
          <div className="stat">
            <a
              className="stat-label stat-link"
              href="#measuring"
              title={`${MEASURED_ON} Click for how we measure.`}
              onClick={(event) => {
                // The router owns the URL's hash, so scroll instead of following the link
                event.preventDefault();
                scrollToId("measuring");
              }}
            >
              Our test machine <span aria-hidden>ⓘ</span>
            </a>
            {benchmark == null ? <span className="fps muted">Not measured</span> : <FpsValue fps={benchmark} />}
          </div>
          <div className="stat">
            <span className="stat-label">{size.label}</span>
            <span
              className={`fps ${size.unusual ? "warning" : "good"}`}
              title={size.unusual ? "Not what the other grids draw" : undefined}
            >
              {size.unusual && "⚠ "}
              {size.value}
            </span>
          </div>
        </div>
        <div className="demo-actions">
          {jumps.map(({ label, jump }) => (
            <button key={label} type="button" className="ghost" onClick={() => pageRef.current && jump(pageRef.current)}>
              {label}
            </button>
          ))}
          {sound && (
            <button type="button" className="ghost" aria-pressed={muted} onClick={onToggleMute}>
              <SoundIcon muted={muted} />
              {muted ? "Unmute" : "Mute"}
            </button>
          )}
          <a className="ghost" href={src} target="_blank" rel="noreferrer">
            Open on its own ↗
          </a>
        </div>
      </div>
      <BenchFrame key={src} src={src} title={`${suite.name}: ${grid.name}`} onFps={setFps} onPageLoad={handlePageLoad} />
      <div className="demo-bar">
        <Choices
          label="Benchmark"
          options={SUITES}
          value={suite.id}
          onChange={(id) => onSelect({ suite: id as Selection["suite"], variant: undefined })}
        />
        {suite.variants && (
          <Choices
            label={suite.variantLabel ?? ""}
            options={suite.variants}
            value={selection.variant}
            onChange={(id) => onSelect({ variant: id })}
          />
        )}
        <Choices label="Grid" options={suite.grids} value={grid.id} onChange={(id) => onSelect({ grid: id })} />
        <div className="demo-info">
          <p className="demo-grid-name">
            {GRID_URLS[grid.id] ? <a href={GRID_URLS[grid.id]}>{grid.name}</a> : grid.name}
          </p>
          <p>
            {grid.how}
            {variant?.note && <> {variant.note}</>}
          </p>
          {hint && <p className="muted">{hint}</p>}
        </div>
      </div>
    </section>
  );
}

function About() {
  return (
    <section id="about" className="section prose">
      <h2>Why Doom?</h2>
      <p>
        We've been building data grids for hedge funds and banks for eight years. Our grid,{" "}
        <a href={GRID_URL}>@deephaven/grid</a>, is used by some of the largest investment banks, stock exchanges and
        hedge funds in the world. It's also <a href={GRID_SOURCE_URL}>open source</a>.
      </p>
      <p>
        A few years ago <a href={GRID_URLS["glide-grid"]}>Glide Data Grid</a> hid Doom on their website as an easter egg.
        Their <a href={GLIDE_DOOM_URL}>6.0 release notes</a> say it only became possible once they made redrawing twice as
        fast. We've wanted to benchmark our grid against others using Doom ever since, so here it is. Each cell is
        treated as a pixel, with its background colour set from Doom's frame, which means redrawing 64,000 cells every
        frame.
      </p>
      <p>
        We ran it in <a href={GRID_URLS["ag-grid"]}>AG Grid</a>, <a href={GRID_URLS["glide-grid"]}>Glide Data Grid</a>{" "}
        and <a href={GRID_URLS["regular-table"]}>regular-table</a> as well as ours, plus two pages that skip the grid and
        draw straight onto a canvas. Then, since real grids mostly draw text and scroll, we added text benchmarks, a table
        with a billion rows, and pivot tables up to a million columns wide.
      </p>
      <p>
        We make one of these grids, so we're not neutral. Everything here is open source, the benchmark included, so you
        can <a href={REPO_URL}>check our work</a>.
      </p>
    </section>
  );
}

function Learned() {
  return (
    <section id="learned" className="section prose">
      <h2>What we learned</h2>
      <p>
        Nobody should play Doom in a data grid, but this found real problems in ours. On the text benchmarks,
        @deephaven/grid took more than twice as long as Glide Data Grid to draw the same cells. We asked an AI agent to
        profile it and work out why, and it found two things:
      </p>
      <ul>
        <li>
          The text renderer read <code>context.font</code> for every cell, to look up the font's character widths. Chrome
          rebuilds the font string on every read.
        </li>
        <li>
          Cells holding only whitespace did all the work of a normal cell: setting styles, truncating, looking for links
          and calling <code>fillText</code>.
        </li>
      </ul>
      <p>
        Both are fixed in <a href={PR_URL}>PR #2874</a>, which is in @deephaven/grid 1.36.0, the version measured here.
        Its time per frame on the text benchmarks fell from 14 to 18 ms to 9 to 16 ms. The plasma gains least, since
        every cell holds a character.
      </p>

      <h3>AG Grid and regular-table can't keep up with Doom</h3>
      <p>
        Both give every cell its own DOM element. They manage about 4 FPS on Doom with a quarter of the cells, and 10 to
        16 FPS on the text benchmarks, where they spend 60 to 100 ms a frame updating 5,000 cells.
      </p>
      <h3>Glide only redraws what changed</h3>
      <p>
        Glide Data Grid redraws just the cells you pass to <code>updateCells()</code>. When few cells change, as in the
        Matrix rain and the market terminal, it matches or beats the canvas baseline, which redraws everything.
      </p>
      <p>
        That's where we're looking next. Most people use @deephaven/grid with Deephaven's real-time engine, which already
        reports every update as a delta: the rows added, removed and modified. The grid could use that to redraw only
        what changed.
      </p>
      <h3>Only two grids scroll a billion rows one at a time</h3>
      <p>
        Chrome won't make an element taller than 33,554,428 px, about 1.7 million rows. @deephaven/grid and Glide get
        around it. AG Grid and regular-table scale the scroll position instead, so one wheel step skips thousands of rows,
        and a jump can land a few dozen rows off. At the very end of the table, AG Grid shows 13 rows and leaves the rest
        blank.
      </p>
      <h3>Why AG Grid takes 5 seconds to add a column</h3>
      <p>
        AG Grid needs a column definition for every column, so expanding one in the 1,000,000 × 1,000,000 pivot means
        replacing a million of them, which takes about 5 seconds, or half a second with 100,000. That's with AG Grid 37:
        31 took 9 seconds with 100,000 columns, and hadn't finished after 2 minutes with 1,000,000. Glide has the same
        problem but handles it in about 60 ms, or 0.4 s with 1,000,000. @deephaven/grid only asks about the columns in
        view, so it expands a column by the next frame at any size.
      </p>
    </section>
  );
}

function Measuring() {
  return (
    <section id="measuring" className="section prose">
      <h2>How we measure</h2>
      <p>
        A <a href={sourceUrl("scripts/benchmark.mjs")}>Playwright script</a> opens each page on its own in headless Chrome
        158 on Linux, against a production build, in an 1800 × 1200 window. The machine has an AMD Ryzen 9 3950X and a
        Radeon RX 5600 XT. Each page runs three times for 20 seconds, and we average the runs.
      </p>
      <ul>
        <li>
          It counts animation frames, and reads how long the main thread was busy from Chrome's performance metrics. The
          browser caps out at 60 FPS, so busy time is what separates the fast grids.
        </li>
        <li>
          Doom, ASCII Doom and Doom dots play the title demo for 8 seconds before measuring, and the other text animations
          run for 3.
        </li>
        <li>
          Scrolling turns the mouse wheel 200 px, or 10 rows, every 16 ms, then jumps to a random row every frame. It uses
          real wheel input, since the DOM grids ignore synthetic wheel events.
        </li>
        <li>
          Pivot expands are timed from the click until the grid has finished drawing, so even an instant one takes up to a
          frame, about 17 ms. Then it expands or collapses a random row and column every frame.
        </li>
        <li>
          Each grid is used the way its docs suggest, like Glide's <code>updateCells()</code> with only the changed cells,
          and AG Grid's <code>refreshCells()</code>.
        </li>
      </ul>
      <p>
        The demo at the top runs in an iframe that shares this page's main thread, so treat its FPS as a rough guide.
        "Open on its own" shows a page without the site around it. To run the benchmarks yourself:
      </p>
      <pre>
        <code>{`npm install
npm run build
npm run preview -- --strictPort
SUITE=doom npm run benchmark   # or text, scroll, pivot, all`}</code>
      </pre>
    </section>
  );
}

function Footer() {
  return (
    <footer className="footer">
      <p>
        Doom is a <a href="https://github.com/mofojed/wasm-fizzbuzz/tree/main/doom">WebAssembly port</a> playing the
        shareware <code>doom1.wad</code>. The title is set in{" "}
        <a href="https://www.fontspace.com/amaz-doom-font-f9098">AmazDooM</a> by Amazingmax. Inspired by Glide Data
        Grid's <a href={GLIDE_DOOM_URL}>Doom easter egg</a>. DOOM is a trademark of id Software.
      </p>
      <p>
        <a href={REPO_URL}>Source on GitHub</a> · <a href={GRID_URL}>@deephaven/grid</a> ·{" "}
        <a href={sourceUrl("README.md")}>README</a>
      </p>
    </footer>
  );
}

/** The words of the title, and which half of the font each is in */
const LOGO_WORDS: [string, "left" | "right"][] = [
  // Only capitals have the long drop, so only the first and last letters are capitals
  ["Doom", "left"],
  ["data", "left"],
  // scripts/patch-logo-font.py moves the i's dot down, level with the other letters
  ["grid", "right"],
  ["bencH", "right"],
];

/** The title, in the Doom logo's font: an outline and extruded edge under a metal face */
function Logo() {
  const layer = (name: string) => (
    <span className={`logo-layer logo-${name}`} aria-hidden>
      {LOGO_WORDS.map(([word, half]) => (
        <span key={word} className={`logo-word logo-${half}`}>
          {word}
        </span>
      ))}
    </span>
  );
  return (
    <h1 className="logo">
      <span className="visually-hidden">Doom Data Grid Bench</span>
      {layer("glow")}
      {layer("edge")}
      {layer("face")}
    </h1>
  );
}

function Home() {
  const location = useLocation();
  const navigate = useNavigate();
  const parsed = parseRoute(location.pathname, new URLSearchParams(location.search));
  const selection = resolveSelection(parsed ?? { suite: "doom" });
  const isLegacy = parsed != null && parsed.suite === "doom" && location.pathname !== siteRoute(selection);
  // Start muted. Browsers wouldn't play the sound until you click into the page anyway.
  const [muted, setMuted] = useState(true);

  const select = useCallback(
    (next: Partial<Selection>) => {
      // Keep the grid when switching benchmarks, if the new one has it
      const switching = next.suite != null && next.suite !== selection.suite;
      navigate(siteRoute(resolveSelection(switching ? { grid: selection.grid, ...next } : { ...selection, ...next })));
    },
    [navigate, selection],
  );

  // Runs a page from a chart, and scrolls up to it
  const run = useCallback(
    (next: Partial<Selection>) => {
      navigate(siteRoute(resolveSelection(next)));
      scrollToId("top");
    },
    [navigate],
  );

  if (isLegacy) {
    return <Navigate to={siteRoute(selection)} replace />;
  }

  return (
    <div className="page" id="top">
      {/* The title and demo use the whole width. The table of contents starts beside the sections under them. */}
      <header className="masthead">
        <Logo />
        <p className="lede">Can you learn anything from benchmarking popular data grids using Doom?</p>
      </header>
      <Demo selection={selection} onSelect={select} muted={muted} onToggleMute={() => setMuted(!muted)} />
      <div className="layout">
        <main>
          <About />
          <Benchmarks selection={selection} onRun={run} />
          <Learned />
          <Measuring />
          <Footer />
        </main>
        <aside className="sidebar">
          <TableOfContents />
        </aside>
      </div>
    </div>
  );
}

export default Home;
