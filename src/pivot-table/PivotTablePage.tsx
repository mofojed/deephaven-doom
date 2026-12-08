import { ComponentType, useCallback, useMemo, useRef } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { CHILD_COUNT, DEFAULT_PIVOT_SIZE, PIVOT_SIZES, PivotAxis, PivotController, PivotTableProps } from "./PivotData";
import AgGridPivotTable from "./grids/AgGridPivotTable";
import CanvasPivotTable from "./grids/CanvasPivotTable";
import DeephavenPivotTable from "./grids/DeephavenPivotTable";
import GlidePivotTable from "./grids/GlidePivotTable";
import RegularTablePivotTable from "./grids/RegularTablePivotTable";
import "../text-demos/TextDemoPage.css";
import "../grid-theme.css";

declare global {
  interface Window {
    /** Lets scripts/benchmark.mjs drive the pivot */
    pivotTable?: PivotController & { size: number; rows: PivotAxis; columns: PivotAxis };
  }
}

const GRIDS: { id: string; name: string; component: ComponentType<PivotTableProps> }[] = [
  { id: "deephaven", name: "@deephaven/grid", component: DeephavenPivotTable },
  { id: "ag-grid", name: "AG Grid", component: AgGridPivotTable },
  { id: "glide-grid", name: "Glide Data Grid", component: GlidePivotTable },
  { id: "regular-table", name: "regular-table", component: RegularTablePivotTable },
  { id: "canvas", name: "Canvas (baseline)", component: CanvasPivotTable },
];

function PivotTablePage() {
  const { gridId } = useParams();
  const [searchParams] = useSearchParams();
  const size = Number(searchParams.get("n") ?? DEFAULT_PIVOT_SIZE);
  const grid = GRIDS.find(({ id }) => id === gridId);
  const controllerRef = useRef<PivotController | null>(null);
  // Start with everything collapsed for each grid and size
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const axes = useMemo(() => ({ rows: new PivotAxis(size), columns: new PivotAxis(size) }), [gridId, size]);

  const setController = useCallback(
    (controller: PivotController | null) => {
      controllerRef.current = controller;
      window.pivotTable = controller == null ? undefined : { ...controller, size, ...axes };
    },
    [size, axes],
  );

  const randomIndex = () => Math.floor(Math.random() * size);

  const Grid = grid?.component;
  return (
    <div className="text-demo-page">
      <nav className="text-demo-nav">
        <div>
          {GRIDS.map(({ id, name }) => (
            <Link key={id} to={`/pivot/${id}?n=${size}`} className={id === gridId ? "active" : ""}>
              {name}
            </Link>
          ))}
        </div>
        <div>
          {PIVOT_SIZES.map((n) => (
            <Link key={n} to={`/pivot/${gridId}?n=${n}`} className={n === size ? "active" : ""}>
              {n.toLocaleString()} × {n.toLocaleString()}
            </Link>
          ))}
        </div>
      </nav>
      <p className="text-demo-description">
        A pivot of the quantity {size.toLocaleString()} accounts traded in each of {size.toLocaleString()} products,
        each cell computed from its row and column when the grid asks for it. Click an account or a product header to
        expand it into {CHILD_COUNT} more, and those into {CHILD_COUNT} more again. Scroll with the mouse wheel (Shift
        for sideways) or the scroll bars, or
        <button type="button" onClick={() => controllerRef.current?.scrollToCell(randomIndex(), randomIndex())}>
          Jump to a random cell
        </button>
        <button type="button" onClick={() => controllerRef.current?.scrollToCell(size - 1, size - 1)}>
          Jump to the last cell
        </button>
      </p>
      {Grid ? (
        // Start fresh when the grid or size changes
        <Grid key={`${gridId}/${size}`} rows={axes.rows} columns={axes.columns} setController={setController} />
      ) : (
        <p>Unknown grid. Pick one above.</p>
      )}
    </div>
  );
}

export default PivotTablePage;
