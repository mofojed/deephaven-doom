import { useCallback, useEffect, useRef } from "react";
import "regular-table";
import { RegularTableElement } from "regular-table";
import "regular-table/dist/css/material.css";
import { CELL_HEIGHT, CELL_WIDTH } from "../TextFrame";
import { TextGridProps } from "./TextGridProps";
import "./TextGrids.css";

function RegularTableTextGrid({ frame, setRenderer }: TextGridProps) {
  const tableRef = useRef<RegularTableElement | null>(null);
  const { columns, rows } = frame;

  const setTable = useCallback(
    (table: RegularTableElement | null) => {
      tableRef.current = table;
      if (table == null) {
        return;
      }
      table.setDataListener((x0, y0, x1, y1) => {
        const data: string[][] = [];
        for (let x = x0; x < x1; x += 1) {
          const column: string[] = [];
          for (let y = y0; y < y1; y += 1) {
            column.push(frame.chars[y * columns + x]);
          }
          data.push(column);
        }
        return Promise.resolve({ num_columns: columns, num_rows: rows, data });
      });
      table.addStyleListener(() => {
        for (const td of table.querySelectorAll("td")) {
          const meta = table.getMeta(td);
          if (meta?.type !== "body") {
            continue;
          }
          const i = meta.y * columns + meta.x;
          td.style.color = frame.colors[i];
          td.style.backgroundColor = frame.backgrounds[i];
        }
      });
      table.draw();
    },
    [columns, frame, rows]
  );

  useEffect(() => {
    // Drawing is asynchronous, and the demo skips frames until the last one is drawn
    setRenderer(() => tableRef.current?.draw());
    return () => setRenderer(null);
  }, [setRenderer]);

  return (
    <div
      className="text-grid-regular-table"
      style={{
        width: columns * CELL_WIDTH,
        height: rows * CELL_HEIGHT,
        position: "relative",
      }}
    >
      <regular-table ref={setTable} />
    </div>
  );
}

export default RegularTableTextGrid;
