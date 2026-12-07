import { useCallback, useEffect, useRef } from "react";
import "regular-table";
import { RegularTableElement } from "regular-table";
import "regular-table/dist/css/material.css";
import {
  PivotRange,
  PivotTableProps,
  TABLE_HEIGHT,
  TABLE_WIDTH,
  cellText,
  columnHeaderText,
  rowHeaderText,
} from "../PivotData";

/** The data listener returns only the cells in view, along both axes, with the accounts as row headers */
function RegularTablePivotTable({ size, setController }: PivotTableProps) {
  const tableRef = useRef<RegularTableElement | null>(null);
  const visibleRef = useRef<PivotRange | null>(null);

  const setTable = useCallback(
    (table: RegularTableElement | null) => {
      tableRef.current = table;
      if (table == null) {
        return;
      }
      table.setDataListener((x0, y0, x1, y1) => {
        const right = Math.min(x1, size);
        const bottom = Math.min(y1, size);
        // It sometimes asks for an empty range while it measures, which isn't what's showing
        if (right > x0 && bottom > y0) {
          visibleRef.current = { top: y0, bottom: bottom - 1, left: x0, right: right - 1 };
        }
        const data: string[][] = [];
        const columnHeaders: string[][] = [];
        for (let x = x0; x < right; x += 1) {
          const column: string[] = [];
          for (let y = y0; y < bottom; y += 1) {
            column.push(cellText(y, x));
          }
          data.push(column);
          columnHeaders.push([columnHeaderText(x)]);
        }
        const rowHeaders: string[][] = [];
        for (let y = y0; y < bottom; y += 1) {
          rowHeaders.push([rowHeaderText(y)]);
        }
        return Promise.resolve({
          num_rows: size,
          num_columns: size,
          column_headers: columnHeaders,
          row_headers: rowHeaders,
          data,
        });
      });
      table.draw();
    },
    [size]
  );

  useEffect(() => {
    setController({
      scrollToCell(row, column) {
        tableRef.current?.scrollToCell(column, row, size, size);
      },
      visibleRange: () => visibleRef.current,
    });
    return () => setController(null);
  }, [size, setController]);

  return (
    <div style={{ width: TABLE_WIDTH, height: TABLE_HEIGHT, position: "relative" }}>
      <regular-table ref={setTable} />
    </div>
  );
}

export default RegularTablePivotTable;
