import { useCallback, useEffect, useRef } from "react";
import "regular-table";
import { RegularTableElement } from "regular-table";
import "regular-table/dist/css/material.css";
import { BigTableProps, COLUMNS, TABLE_HEIGHT, TABLE_WIDTH, cellText } from "../BigTableData";

const COLUMN_HEADERS = COLUMNS.map(({ name }) => [name]);

function RegularTableBigTable({ rowCount, setController }: BigTableProps) {
  const tableRef = useRef<RegularTableElement | null>(null);
  const visibleRef = useRef<{ top: number; bottom: number } | null>(null);

  const setTable = useCallback(
    (table: RegularTableElement | null) => {
      tableRef.current = table;
      if (table == null) {
        return;
      }
      table.setDataListener((x0, y0, x1, y1) => {
        visibleRef.current = { top: y0, bottom: Math.min(y1, rowCount) - 1 };
        const data: string[][] = [];
        for (let x = x0; x < x1; x += 1) {
          const column: string[] = [];
          for (let y = y0; y < Math.min(y1, rowCount); y += 1) {
            column.push(cellText(y, x));
          }
          data.push(column);
        }
        return Promise.resolve({
          num_rows: rowCount,
          num_columns: COLUMNS.length,
          column_headers: COLUMN_HEADERS.slice(x0, x1),
          data,
        });
      });
      table.draw();
    },
    [rowCount]
  );

  useEffect(() => {
    setController({
      scrollToRow(row) {
        tableRef.current?.scrollToCell(0, row, COLUMNS.length, rowCount);
      },
      visibleRows: () => visibleRef.current,
    });
    return () => setController(null);
  }, [rowCount, setController]);

  return (
    <div style={{ width: TABLE_WIDTH, height: TABLE_HEIGHT, position: "relative" }}>
      <regular-table ref={setTable} />
    </div>
  );
}

export default RegularTableBigTable;
