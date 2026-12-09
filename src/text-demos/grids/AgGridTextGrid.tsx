import { useEffect, useMemo, useRef } from "react";
import {
  CellStyleModule,
  ClientSideRowModelModule,
  ColDef,
  ModuleRegistry,
  RenderApiModule,
} from "ag-grid-community";
import { AgGridReact } from "ag-grid-react";
import { CELL_HEIGHT, CELL_WIDTH, FONT_FAMILY, FONT_SIZE } from "../TextFrame";
import { AG_GRID_UNSTYLED_THEME } from "../../grid-theme";
import { TextGridProps } from "./TextGridProps";
import "./TextGrids.css";

ModuleRegistry.registerModules([ClientSideRowModelModule, CellStyleModule, RenderApiModule]);

const theme = AG_GRID_UNSTYLED_THEME.withParams({ fontFamily: FONT_FAMILY, fontSize: FONT_SIZE });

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
        // AG Grid won't make a column narrower than its minimum, 36 px by default
        minWidth: CELL_WIDTH,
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
    <div className="text-grid-ag" style={{ width: columns * CELL_WIDTH, height: rows * CELL_HEIGHT }}>
      <AgGridReact
        ref={gridRef}
        theme={theme}
        rowData={rowData}
        columnDefs={colDefs}
        rowHeight={CELL_HEIGHT}
        headerHeight={0}
        // The columns fit exactly, so never show a horizontal scroll bar
        suppressHorizontalScroll
        suppressCellFocus
      />
    </div>
  );
}

export default AgGridTextGrid;
