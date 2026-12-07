import { useEffect, useMemo, useRef } from "react";
import { ColDef, GridApi, IDatasource, ModuleRegistry, ValueGetterParams } from "@ag-grid-community/core";
import styles from "@ag-grid-community/styles/ag-grid.css?inline";
import quartzStyles from "@ag-grid-community/styles/ag-theme-quartz.css?inline";
import { AgGridReact } from "@ag-grid-community/react";
import { InfiniteRowModelModule } from "@ag-grid-community/infinite-row-model";
import {
  COLUMN_WIDTH,
  CORNER_TEXT,
  HEADER_HEIGHT,
  PivotTableProps,
  ROW_HEADER_WIDTH,
  ROW_HEIGHT,
  TABLE_HEIGHT,
  TABLE_WIDTH,
  cellText,
  columnHeaderText,
  rowHeaderText,
} from "../PivotData";

ModuleRegistry.registerModules([InfiniteRowModelModule]);

const ROW_HEADER_ID = "account";

// Rows carry no data: every cell is computed from its row and column, so a row of a million columns costs nothing
const getRowHeader = ({ node }: ValueGetterParams) => (node?.rowIndex == null ? "" : rowHeaderText(node.rowIndex));
const getValue = ({ node, column }: ValueGetterParams) =>
  node?.rowIndex == null ? "" : cellText(node.rowIndex, Number(column.getColId()));

/**
 * Uses the infinite row model, which asks for blocks of rows as they scroll into view, and a column for each product,
 * with the accounts pinned on the left. AG Grid only renders the columns in view, but needs a ColDef for every column.
 */
function AgGridPivotTable({ size, setController }: PivotTableProps) {
  const apiRef = useRef<GridApi | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  const columnDefs: ColDef[] = useMemo(() => {
    const defs: ColDef[] = [
      { colId: ROW_HEADER_ID, headerName: CORNER_TEXT, pinned: "left", width: ROW_HEADER_WIDTH, valueGetter: getRowHeader },
    ];
    for (let c = 0; c < size; c += 1) {
      defs.push({ colId: `${c}`, headerName: columnHeaderText(c), valueGetter: getValue, type: "rightAligned" });
    }
    return defs;
  }, [size]);

  const defaultColDef: ColDef = useMemo(
    () => ({ width: COLUMN_WIDTH, sortable: false, suppressMovable: true }),
    []
  );

  const datasource: IDatasource = useMemo(
    () => ({
      getRows({ startRow, endRow, successCallback }) {
        const rows = [];
        for (let r = startRow; r < Math.min(endRow, size); r += 1) {
          rows.push({});
        }
        successCallback(rows, size);
      },
    }),
    [size]
  );

  useEffect(() => {
    setController({
      scrollToCell(row, column) {
        apiRef.current?.ensureIndexVisible(row, "top");
        apiRef.current?.ensureColumnVisible(`${column}`, "start");
      },
      visibleRange() {
        // getFirstDisplayedRowIndex() includes the buffer rows rendered out of view, so look at what's on screen
        const container = containerRef.current;
        // The body viewport scrolls up and down, and the centre columns viewport scrolls sideways
        const body = container?.querySelector(".ag-body-viewport")?.getBoundingClientRect();
        const center = container?.querySelector(".ag-center-cols-viewport")?.getBoundingClientRect();
        if (container == null || body == null || center == null) {
          return null;
        }
        let top = Infinity;
        let bottom = -Infinity;
        let left = Infinity;
        let right = -Infinity;
        for (const row of container.querySelectorAll(".ag-center-cols-container .ag-row")) {
          const rect = row.getBoundingClientRect();
          const index = Number(row.getAttribute("row-index"));
          if (rect.bottom <= body.top || rect.top >= body.bottom || Number.isNaN(index)) {
            continue;
          }
          top = Math.min(top, index);
          bottom = Math.max(bottom, index);
          for (const cell of row.querySelectorAll(".ag-cell")) {
            const cellRect = cell.getBoundingClientRect();
            const column = Number(cell.getAttribute("col-id"));
            if (cellRect.right > center.left && cellRect.left < center.right && !Number.isNaN(column)) {
              left = Math.min(left, column);
              right = Math.max(right, column);
            }
          }
        }
        return top <= bottom && left <= right ? { top, bottom, left, right } : null;
      },
    });
    return () => setController(null);
  }, [setController]);

  return (
    <>
      <style>{styles}</style>
      <style>{quartzStyles}</style>
      <div
        ref={containerRef}
        className="ag-theme-quartz"
        style={{
          width: TABLE_WIDTH,
          height: TABLE_HEIGHT,
          ["--ag-cell-horizontal-padding" as string]: "6px",
          ["--ag-font-size" as string]: "12px",
        }}
      >
        <AgGridReact
          columnDefs={columnDefs}
          defaultColDef={defaultColDef}
          rowModelType="infinite"
          datasource={datasource}
          infiniteInitialRowCount={size}
          cacheBlockSize={100}
          maxBlocksInCache={10}
          rowHeight={ROW_HEIGHT}
          headerHeight={HEADER_HEIGHT}
          onGridReady={({ api }) => {
            apiRef.current = api;
          }}
        />
      </div>
    </>
  );
}

export default AgGridPivotTable;
