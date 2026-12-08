import { ComponentType, useCallback, useRef } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { BigTableController, BigTableProps, DEFAULT_ROW_COUNT } from "./BigTableData";
import AgGridBigTable from "./grids/AgGridBigTable";
import CanvasBigTable from "./grids/CanvasBigTable";
import DeephavenBigTable from "./grids/DeephavenBigTable";
import GlideBigTable from "./grids/GlideBigTable";
import RegularTableBigTable from "./grids/RegularTableBigTable";
import "../text-demos/TextDemoPage.css";
import "../grid-theme.css";

declare global {
  interface Window {
    /** Lets scripts/benchmark.mjs drive the table */
    bigTable?: BigTableController & { rowCount: number };
  }
}

const GRIDS: { id: string; name: string; component: ComponentType<BigTableProps> }[] = [
  { id: "deephaven", name: "@deephaven/grid", component: DeephavenBigTable },
  { id: "ag-grid", name: "AG Grid", component: AgGridBigTable },
  { id: "glide-grid", name: "Glide Data Grid", component: GlideBigTable },
  { id: "regular-table", name: "regular-table", component: RegularTableBigTable },
  { id: "canvas", name: "Canvas (baseline)", component: CanvasBigTable },
];

const ROW_COUNTS = [
  { rows: 1_000, name: "1 thousand rows" },
  { rows: 1_000_000, name: "1 million rows" },
  { rows: 1_000_000_000, name: "1 billion rows" },
];

function BigTablePage() {
  const { gridId } = useParams();
  const [searchParams] = useSearchParams();
  const rowCount = Number(searchParams.get("rows") ?? DEFAULT_ROW_COUNT);
  const grid = GRIDS.find(({ id }) => id === gridId);
  const controllerRef = useRef<BigTableController | null>(null);

  const setController = useCallback(
    (controller: BigTableController | null) => {
      controllerRef.current = controller;
      window.bigTable = controller == null ? undefined : { ...controller, rowCount };
    },
    [rowCount]
  );

  const Grid = grid?.component;
  return (
    <div className="text-demo-page">
      <nav className="text-demo-nav">
        <div>
          {GRIDS.map(({ id, name }) => (
            <Link key={id} to={`/scroll/${id}?rows=${rowCount}`} className={id === gridId ? "active" : ""}>
              {name}
            </Link>
          ))}
        </div>
        <div>
          {ROW_COUNTS.map(({ rows, name }) => (
            <Link key={rows} to={`/scroll/${gridId}?rows=${rows}`} className={rows === rowCount ? "active" : ""}>
              {name}
            </Link>
          ))}
        </div>
      </nav>
      <p className="text-demo-description">
        {rowCount.toLocaleString()} rows of made up trades, each cell computed from its row and column when the grid
        asks for it. Scroll with the mouse wheel or the scroll bar, or
        <button type="button" onClick={() => controllerRef.current?.scrollToRow(Math.floor(Math.random() * rowCount))}>
          Jump to a random row
        </button>
        <button type="button" onClick={() => controllerRef.current?.scrollToRow(rowCount - 1)}>
          Jump to the end
        </button>
      </p>
      {Grid ? (
        // Start fresh when the grid or row count changes
        <Grid key={`${gridId}/${rowCount}`} rowCount={rowCount} setController={setController} />
      ) : (
        <p>Unknown grid. Pick one above.</p>
      )}
    </div>
  );
}

export default BigTablePage;
