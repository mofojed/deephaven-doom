import {
  DataEditor,
  DataEditorRef,
  GridCell,
  GridCellKind,
  GridColumn,
  Item,
  Rectangle,
} from "@glideapps/glide-data-grid";
import "@glideapps/glide-data-grid/dist/index.css";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  COLUMN_WIDTH,
  CORNER_TEXT,
  HEADER_HEIGHT,
  PivotAxis,
  PivotRange,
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
import { GLIDE_GRID_THEME, GRID_FRAME_CLASS } from "../../grid-theme";

const VISIBLE_ROWS = Math.floor((TABLE_HEIGHT - HEADER_HEIGHT) / ROW_HEIGHT);

function makeColumns(columns: PivotAxis): GridColumn[] {
  const result: GridColumn[] = [{ title: CORNER_TEXT, width: ROW_HEADER_WIDTH }];
  for (let c = 0; c < columns.count; c += 1) {
    result.push({ title: toggleLabel(columnLabel(columns.keyAt(c)), columns, c), width: COLUMN_WIDTH });
  }
  return result;
}

/**
 * Column 0 holds the row labels, frozen on the left. Value column c is grid column c + 1. Glide has no tree rows or
 * column groups that expand, so expanding changes the rows count or the columns, and getCellContent, which makes
 * the grid redraw.
 */
function GlidePivotTable({ rows, columns, setController }: PivotTableProps) {
  const gridRef = useRef<DataEditorRef>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const visibleRef = useRef<PivotRange | null>(null);
  const [rowVersion, setRowVersion] = useState(0);
  const [columnVersion, setColumnVersion] = useState(0);

  // eslint-disable-next-line react-hooks/exhaustive-deps
  const gridColumns = useMemo(() => makeColumns(columns), [columns, columnVersion]);

  const getCellContent = useCallback(
    ([col, row]: Item): GridCell => {
      const text = col === 0 ? indentedRowLabel(rows, row) : cellText(rows.keyAt(row), columns.keyAt(col - 1));
      return {
        kind: GridCellKind.Text,
        data: text,
        displayData: text,
        allowOverlay: false,
        contentAlign: col === 0 ? "left" : "right",
      };
    },
    // A new function tells the grid every cell may have changed
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [rows, columns, rowVersion, columnVersion],
  );

  const actions = useMemo(
    () => ({
      toggleRow(row: number) {
        if (rows.toggle(row)) {
          setRowVersion((version) => version + 1);
        }
      },
      toggleColumn(column: number) {
        if (columns.toggle(column)) {
          setColumnVersion((version) => version + 1);
        }
      },
    }),
    [rows, columns],
  );

  const onVisibleRegionChanged = useCallback(
    (range: Rectangle) => {
      // The range starts at the first scrolled column, after the frozen one
      visibleRef.current = {
        top: range.y,
        bottom: Math.min(rows.count, range.y + range.height) - 1,
        left: range.x - 1,
        right: Math.min(columns.count, range.x - 1 + range.width) - 1,
      };
    },
    [rows, columns],
  );

  useEffect(() => {
    setController({
      ...actions,
      scrollToCell(row, column) {
        const scroller = containerRef.current?.querySelector<HTMLElement>(".dvn-scroller");
        if (scroller == null) {
          return;
        }
        // scrollTo() can't reach rows past the tallest element the browser allows, and goes to the end. Past that,
        // move the scroll bar in proportion instead, like dragging it does.
        gridRef.current?.scrollTo(column + 1, 0, "horizontal", 0, 0, { hAlign: "start" });
        if ((row + VISIBLE_ROWS) * ROW_HEIGHT <= scroller.scrollHeight - HEADER_HEIGHT) {
          gridRef.current?.scrollTo(0, row, "vertical", 0, 0, { vAlign: "start" });
        } else {
          const maxTop = Math.max(1, rows.count - VISIBLE_ROWS);
          scroller.scrollTop = (Math.min(row, maxTop) / maxTop) * (scroller.scrollHeight - scroller.clientHeight);
        }
      },
      visibleRange: () => visibleRef.current,
    });
    return () => setController(null);
  }, [actions, rows, setController]);

  return (
    <div ref={containerRef} className={GRID_FRAME_CLASS} style={{ width: TABLE_WIDTH, height: TABLE_HEIGHT }}>
      <DataEditor
        ref={gridRef}
        getCellContent={getCellContent}
        columns={gridColumns}
        rows={rows.count}
        freezeColumns={1}
        rowHeight={ROW_HEIGHT}
        headerHeight={HEADER_HEIGHT}
        theme={GLIDE_GRID_THEME}
        // Only a line after the account labels, like AG Grid's pinned column
        verticalBorder={(col) => col === 1}
        onVisibleRegionChanged={onVisibleRegionChanged}
        onCellClicked={([col, row]) => {
          if (col === 0) {
            actions.toggleRow(row);
          }
        }}
        onHeaderClicked={(col) => {
          if (col > 0) {
            actions.toggleColumn(col - 1);
          }
        }}
        width={TABLE_WIDTH}
        height={TABLE_HEIGHT}
      />
    </div>
  );
}

export default GlidePivotTable;
