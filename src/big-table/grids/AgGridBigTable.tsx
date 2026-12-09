import { useEffect, useMemo, useRef } from "react";
import { ColDef, GridApi, IDatasource, ModuleRegistry } from "@ag-grid-community/core";
import styles from "@ag-grid-community/styles/ag-grid.css?inline";
import quartzStyles from "@ag-grid-community/styles/ag-theme-quartz.css?inline";
import { AgGridReact } from "@ag-grid-community/react";
import { InfiniteRowModelModule } from "@ag-grid-community/infinite-row-model";
import {
  BigTableProps,
  COLUMNS,
  HEADER_HEIGHT,
  ROW_HEIGHT,
  TABLE_HEIGHT,
  TABLE_WIDTH,
  cellText,
} from "../BigTableData";
import { GRID_FRAME_CLASS } from "../../grid-theme";

ModuleRegistry.registerModules([InfiniteRowModelModule]);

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
        const viewport = container?.querySelector(".ag-body-viewport")?.getBoundingClientRect();
        if (container == null || viewport == null) {
          return null;
        }
        let top = Infinity;
        let bottom = -Infinity;
        for (const row of container.querySelectorAll(".ag-center-cols-container .ag-row")) {
          const rect = row.getBoundingClientRect();
          const index = Number(row.getAttribute("row-index"));
          if (rect.bottom > viewport.top && rect.top < viewport.bottom && !Number.isNaN(index)) {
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
    <>
      <style>{styles}</style>
      <style>{quartzStyles}</style>
      <div
        ref={containerRef}
        className={`ag-theme-quartz ${GRID_FRAME_CLASS}`}
        style={{
          width: TABLE_WIDTH,
          height: TABLE_HEIGHT,
          // The default padding cuts off the numbers in the narrower columns
          ["--ag-cell-horizontal-padding" as string]: "6px",
          ["--ag-font-size" as string]: "12px",
        }}
      >
        <AgGridReact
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
    </>
  );
}

export default AgGridBigTable;
