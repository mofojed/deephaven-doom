import { useEffect, useMemo, useRef } from "react";
import {
  CellClickedEvent,
  ColDef,
  ColumnHeaderClickedEvent,
  GridApi,
  IDatasource,
  ModuleRegistry,
  ValueGetterParams,
} from "@ag-grid-community/core";
import styles from "@ag-grid-community/styles/ag-grid.css?inline";
import quartzStyles from "@ag-grid-community/styles/ag-theme-quartz.css?inline";
import { AgGridReact } from "@ag-grid-community/react";
import { InfiniteRowModelModule } from "@ag-grid-community/infinite-row-model";
import {
  COLUMN_WIDTH,
  CORNER_TEXT,
  HEADER_HEIGHT,
  PivotAxis,
  PivotTableProps,
  ROW_HEADER_WIDTH,
  ROW_HEIGHT,
  TABLE_HEIGHT,
  TABLE_WIDTH,
  cellText,
  columnLabel,
  indentedRowLabel,
  toggleLabel,
} from "../PivotData";
import { GRID_FRAME_CLASS } from "../../grid-theme";

ModuleRegistry.registerModules([InfiniteRowModelModule]);

const ROW_HEADER_ID = "account";

type PivotRow = { key: number; label: string };

// Each column's ID is its key, so cells are computed from the row's key and the column's key
const getValue = ({ data, column }: ValueGetterParams<PivotRow>) =>
  data == null ? "" : cellText(data.key, Number(column.getColId()));

function makeColumnDefs(columns: PivotAxis): ColDef[] {
  const defs: ColDef[] = [
    {
      colId: ROW_HEADER_ID,
      field: "label",
      headerName: CORNER_TEXT,
      pinned: "left",
      width: ROW_HEADER_WIDTH,
      // The page centres text, and a tree reads better on the left
      cellStyle: { textAlign: "left" },
    },
  ];
  for (let c = 0; c < columns.count; c += 1) {
    const key = columns.keyAt(c);
    defs.push({
      colId: `${key}`,
      headerName: toggleLabel(columnLabel(key), columns, c),
      valueGetter: getValue,
      type: "rightAligned",
    });
  }
  return defs;
}

/**
 * Uses the infinite row model, which asks for blocks of rows as they scroll into view, and a column for each product,
 * with the accounts pinned on the left. Row grouping and pivoting are in AG Grid Enterprise, so expanding a row
 * changes the row count and reloads the rows, and expanding a column replaces the column definitions. AG Grid only
 * renders the columns in view, but needs a ColDef for every column.
 */
function AgGridPivotTable({ rows, columns, setController }: PivotTableProps) {
  const apiRef = useRef<GridApi | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  const columnDefs = useMemo(() => makeColumnDefs(columns), [columns]);

  const defaultColDef: ColDef = useMemo(() => ({ width: COLUMN_WIDTH, sortable: false, suppressMovable: true }), []);

  const datasource: IDatasource = useMemo(
    () => ({
      getRows({ startRow, endRow, successCallback }) {
        const data: PivotRow[] = [];
        for (let r = startRow; r < Math.min(endRow, rows.count); r += 1) {
          data.push({ key: rows.keyAt(r), label: indentedRowLabel(rows, r) });
        }
        successCallback(data, rows.count);
      },
    }),
    [rows],
  );

  const actions = useMemo(
    () => ({
      toggleRow(row: number) {
        const api = apiRef.current;
        if (api != null && rows.toggle(row)) {
          api.setRowCount(rows.count, true);
          api.refreshInfiniteCache();
        }
      },
      toggleColumn(column: number) {
        const api = apiRef.current;
        if (api != null && columns.toggle(column)) {
          api.setGridOption("columnDefs", makeColumnDefs(columns));
        }
      },
    }),
    [rows, columns],
  );

  useEffect(() => {
    setController({
      ...actions,
      scrollToCell(row, column) {
        apiRef.current?.ensureIndexVisible(row, "top");
        apiRef.current?.ensureColumnVisible(`${columns.keyAt(column)}`, "start");
      },
      visibleRange() {
        // getFirstDisplayedRowIndex() includes the buffer rows rendered out of view, so look at what's on screen.
        // The body viewport scrolls up and down, and the centre columns viewport scrolls sideways.
        const container = containerRef.current;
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
            // aria-colindex counts from 1, and includes the pinned labels
            const column = Number(cell.getAttribute("aria-colindex")) - 2;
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
  }, [actions, columns, setController]);

  return (
    <>
      <style>{styles}</style>
      <style>{quartzStyles}</style>
      <div
        ref={containerRef}
        className={`ag-theme-quartz ${GRID_FRAME_CLASS}`}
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
          infiniteInitialRowCount={rows.count}
          cacheBlockSize={100}
          maxBlocksInCache={10}
          rowHeight={ROW_HEIGHT}
          headerHeight={HEADER_HEIGHT}
          onGridReady={({ api }) => {
            apiRef.current = api;
          }}
          onCellClicked={({ column, rowIndex }: CellClickedEvent) => {
            if (column.getColId() === ROW_HEADER_ID && rowIndex != null) {
              actions.toggleRow(rowIndex);
            }
          }}
          onColumnHeaderClicked={({ api, column }: ColumnHeaderClickedEvent) => {
            if ("getColId" in column && column.getColId() !== ROW_HEADER_ID) {
              // The first displayed column is the pinned labels
              actions.toggleColumn(api.getAllDisplayedColumns().indexOf(column) - 1);
            }
          }}
        />
      </div>
    </>
  );
}

export default AgGridPivotTable;
