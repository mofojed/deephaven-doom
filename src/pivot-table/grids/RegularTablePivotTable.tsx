import { useCallback, useEffect, useMemo, useRef } from "react";
import "regular-table";
import { RegularTableElement } from "regular-table";
import "regular-table/dist/css/material.css";
import {
  PivotRange,
  PivotTableProps,
  ROW_HEIGHT,
  TABLE_HEIGHT,
  TABLE_WIDTH,
  cellText,
  columnLabel,
  indentedRowLabel,
  toggleLabel,
} from "../PivotData";
import { GRID_FRAME_CLASS } from "../../grid-theme";
import { scrollRegularTableToCell } from "../../regular-table-scroll";

/**
 * The data listener returns only the cells in view, along both axes, with the accounts as row headers. Expanding
 * changes the number of rows or columns the listener reports, then redraws.
 */
function RegularTablePivotTable({ rows, columns, setController }: PivotTableProps) {
  const tableRef = useRef<RegularTableElement | null>(null);
  const visibleRef = useRef<PivotRange | null>(null);

  const actions = useMemo(
    () => ({
      toggleRow(row: number) {
        if (rows.toggle(row)) {
          tableRef.current?.draw();
        }
      },
      toggleColumn(column: number) {
        if (columns.toggle(column)) {
          tableRef.current?.draw();
        }
      },
    }),
    [rows, columns],
  );

  const setTable = useCallback(
    (table: RegularTableElement | null) => {
      tableRef.current = table;
      if (table == null) {
        return;
      }
      table.setDataListener((x0, y0, x1, y1) => {
        const right = Math.min(x1, columns.count);
        const bottom = Math.min(y1, rows.count);
        // It sometimes asks for an empty range while it measures, which isn't what's showing
        if (right > x0 && bottom > y0) {
          visibleRef.current = { top: y0, bottom: bottom - 1, left: x0, right: right - 1 };
        }
        const rowKeys: number[] = [];
        const rowHeaders: string[][] = [];
        for (let y = y0; y < bottom; y += 1) {
          rowKeys.push(rows.keyAt(y));
          rowHeaders.push([indentedRowLabel(rows, y)]);
        }
        const data: string[][] = [];
        const columnHeaders: string[][] = [];
        for (let x = x0; x < right; x += 1) {
          const columnKey = columns.keyAt(x);
          data.push(rowKeys.map((rowKey) => cellText(rowKey, columnKey)));
          columnHeaders.push([toggleLabel(columnLabel(columnKey), columns, x)]);
        }
        return Promise.resolve({
          num_rows: rows.count,
          num_columns: columns.count,
          column_headers: columnHeaders,
          row_headers: rowHeaders,
          data,
        });
      });
      table.addEventListener("click", (event) => {
        const cell = (event.target as HTMLElement).closest<HTMLTableCellElement>("td, th");
        const meta = cell == null ? undefined : table.getMeta(cell);
        if (meta?.type === "row_header") {
          actions.toggleRow(meta.y);
        } else if (meta?.type === "column_header") {
          actions.toggleColumn(meta.x);
        }
      });
      table.draw();
    },
    [rows, columns, actions],
  );

  useEffect(() => {
    setController({
      ...actions,
      scrollToCell(row, column) {
        const table = tableRef.current;
        if (table != null) {
          const visible = visibleRef.current;
          const visibleRows = visible == null ? 0 : visible.bottom - visible.top + 1;
          scrollRegularTableToCell(table, column, row, { rowCount: rows.count, rowHeight: ROW_HEIGHT, visibleRows });
        }
      },
      visibleRange: () => visibleRef.current,
    });
    return () => setController(null);
  }, [actions, rows, columns, setController]);

  return (
    <div className={`${GRID_FRAME_CLASS} pivot`} style={{ width: TABLE_WIDTH, height: TABLE_HEIGHT, position: "relative" }}>
      <regular-table ref={setTable} />
    </div>
  );
}

export default RegularTablePivotTable;
