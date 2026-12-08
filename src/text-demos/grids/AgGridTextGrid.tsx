import { useEffect, useMemo, useRef } from "react";
import { ColDef, ModuleRegistry } from "@ag-grid-community/core";
import styles from "@ag-grid-community/styles/ag-grid.css?inline";
import { AgGridReact } from "@ag-grid-community/react";
import { ClientSideRowModelModule } from "@ag-grid-community/client-side-row-model";
import { CELL_HEIGHT, CELL_WIDTH } from "../TextFrame";
import { TextGridProps } from "./TextGridProps";
import "./TextGrids.css";

ModuleRegistry.registerModules([ClientSideRowModelModule]);

function AgGridTextGrid({ frame, setRenderer }: TextGridProps) {
  const gridRef = useRef<AgGridReact>(null);
  const { columns, rows } = frame;

  // Created once, the characters are copied in on each frame
  const rowData = useMemo(
    () =>
      Array.from({ length: rows }, () => {
        const row: Record<string, string> = {};
        for (let c = 0; c < columns; c += 1) {
          row[c] = " ";
        }
        return row;
      }),
    [columns, rows]
  );

  const colDefs: ColDef[] = useMemo(
    () =>
      Array.from({ length: columns }, (_, c) => ({
        field: `${c}`,
        width: CELL_WIDTH,
        cellStyle: (params) => {
          const i = (params.rowIndex ?? 0) * columns + c;
          return {
            color: frame.colors[i],
            backgroundColor: frame.backgrounds[i] || "transparent",
          };
        },
      })),
    [columns, frame]
  );

  useEffect(() => {
    setRenderer(() => {
      for (let r = 0; r < rows; r += 1) {
        const row = rowData[r];
        for (let c = 0; c < columns; c += 1) {
          row[c] = frame.chars[r * columns + c];
        }
      }
      gridRef.current?.api?.refreshCells({ force: true, suppressFlash: true });
    });
    return () => setRenderer(null);
  }, [columns, frame, rowData, rows, setRenderer]);

  return (
    <>
      <style>{styles}</style>
      <div
        className="text-grid-ag"
        // headerHeight={0} still leaves a 1px header, so make room for it to fit every row without scroll bars
        style={{ width: columns * CELL_WIDTH, height: rows * CELL_HEIGHT + 1 }}
      >
        <AgGridReact
          ref={gridRef}
          rowData={rowData}
          columnDefs={colDefs}
          rowHeight={CELL_HEIGHT}
          headerHeight={0}
          // The columns fit exactly, so never show a horizontal scroll bar
          suppressHorizontalScroll
          suppressCellFocus
        />
      </div>
    </>
  );
}

export default AgGridTextGrid;
