import { useEffect, useMemo, useRef } from "react";
import {
  ColDef,
  GridApi,
  IDatasource,
  InfiniteRowModelModule,
  ModuleRegistry,
  ScrollApiModule,
} from "ag-grid-community";
import { AgGridReact } from "ag-grid-react";
import {
  BigTableProps,
  COLUMNS,
  HEADER_HEIGHT,
  ROW_HEIGHT,
  TABLE_HEIGHT,
  TABLE_WIDTH,
  cellText,
} from "../BigTableData";
import { AG_GRID_ROWS, agGridBodyRect } from "../../ag-grid-body";
import { AG_GRID_FRAME_CLASS, AG_GRID_THEME, GRID_FRAME_CLASS } from "../../grid-theme";

ModuleRegistry.registerModules([InfiniteRowModelModule, ScrollApiModule]);

/** Uses the infinite row model, which asks for blocks of rows as they scroll into view */
function AgGridBigTable({ rowCount, setController }: BigTableProps) {
  const apiRef = useRef<GridApi | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  const columnDefs: ColDef[] = useMemo(
    () =>
      COLUMNS.map(({ name, width, align }, i) => ({
        headerName: name,
        field: `${i}`,
        width,
        type: align === "right" ? "rightAligned" : undefined,
        sortable: false,
      })),
    []
  );

  const datasource: IDatasource = useMemo(
    () => ({
      getRows({ startRow, endRow, successCallback }) {
        const rows = [];
        for (let r = startRow; r < Math.min(endRow, rowCount); r += 1) {
          const row: Record<string, string> = {};
          for (let c = 0; c < COLUMNS.length; c += 1) {
            row[c] = cellText(r, c);
          }
          rows.push(row);
        }
        successCallback(rows, rowCount);
      },
    }),
    [rowCount]
  );

  useEffect(() => {
    setController({
      scrollToRow(row) {
        apiRef.current?.ensureIndexVisible(row, "top");
      },
      visibleRows() {
        // getFirstDisplayedRowIndex() includes the buffer rows rendered out of view, so look at what's on screen
        const container = containerRef.current;
        const body = container == null ? null : agGridBodyRect(container);
        if (container == null || body == null) {
          return null;
        }
        let top = Infinity;
        let bottom = -Infinity;
        for (const row of container.querySelectorAll(AG_GRID_ROWS)) {
          const rect = row.getBoundingClientRect();
          const index = Number(row.getAttribute("row-index"));
          if (rect.bottom > body.top && rect.top < body.bottom && !Number.isNaN(index)) {
            top = Math.min(top, index);
            bottom = Math.max(bottom, index);
          }
        }
        return top <= bottom ? { top, bottom } : null;
      },
    });
    return () => setController(null);
  }, [setController]);

  return (
    <div
      ref={containerRef}
      className={`${GRID_FRAME_CLASS} ${AG_GRID_FRAME_CLASS}`}
      style={{ width: TABLE_WIDTH, height: TABLE_HEIGHT }}
    >
      <AgGridReact
        theme={AG_GRID_THEME}
        columnDefs={columnDefs}
        rowModelType="infinite"
        datasource={datasource}
        infiniteInitialRowCount={rowCount}
        cacheBlockSize={100}
        maxBlocksInCache={10}
        rowHeight={ROW_HEIGHT}
        headerHeight={HEADER_HEIGHT}
        onGridReady={({ api }) => {
          apiRef.current = api;
        }}
      />
    </div>
  );
}

export default AgGridBigTable;
