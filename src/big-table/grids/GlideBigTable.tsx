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
import { useCallback, useEffect, useMemo, useRef } from "react";
import {
  BigTableProps,
  COLUMNS,
  HEADER_HEIGHT,
  ROW_HEIGHT,
  TABLE_HEIGHT,
  TABLE_WIDTH,
  cellText,
} from "../BigTableData";
import { GLIDE_GRID_THEME, GRID_FRAME_CLASS } from "../../grid-theme";

function GlideBigTable({ rowCount, setController }: BigTableProps) {
  const gridRef = useRef<DataEditorRef>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const visibleRef = useRef<{ top: number; bottom: number } | null>(null);

  const columns: GridColumn[] = useMemo(
    () => COLUMNS.map(({ name, width }) => ({ title: name, width })),
    []
  );

  const getCellContent = useCallback(([col, row]: Item): GridCell => {
    const text = cellText(row, col);
    return {
      kind: GridCellKind.Text,
      data: text,
      displayData: text,
      allowOverlay: false,
      contentAlign: COLUMNS[col].align,
    };
  }, []);

  const onVisibleRegionChanged = useCallback((range: Rectangle) => {
    visibleRef.current = { top: range.y, bottom: Math.min(rowCount, range.y + range.height) - 1 };
  }, [rowCount]);

  useEffect(() => {
    setController({
      scrollToRow(row) {
        const scroller = containerRef.current?.querySelector<HTMLElement>(".dvn-scroller");
        if (scroller == null) {
          return;
        }
        const visibleRows = Math.floor((TABLE_HEIGHT - HEADER_HEIGHT) / ROW_HEIGHT);
        if ((row + visibleRows) * ROW_HEIGHT <= scroller.scrollHeight - HEADER_HEIGHT) {
          gridRef.current?.scrollTo(0, row, "vertical", 0, 0, { vAlign: "start" });
        } else {
          // scrollTo() can't reach rows past the tallest element the browser allows, and jumps to the end.
          // Move the scroll bar in proportion instead, like dragging it does.
          const maxTop = Math.max(1, rowCount - visibleRows);
          scroller.scrollTop = (Math.min(row, maxTop) / maxTop) * (scroller.scrollHeight - scroller.clientHeight);
        }
      },
      visibleRows: () => visibleRef.current,
    });
    return () => setController(null);
  }, [rowCount, setController]);

  return (
    <div ref={containerRef} className={GRID_FRAME_CLASS} style={{ width: TABLE_WIDTH, height: TABLE_HEIGHT }}>
      <DataEditor
        ref={gridRef}
        getCellContent={getCellContent}
        columns={columns}
        rows={rowCount}
        rowHeight={ROW_HEIGHT}
        headerHeight={HEADER_HEIGHT}
        theme={GLIDE_GRID_THEME}
        verticalBorder={false}
        onVisibleRegionChanged={onVisibleRegionChanged}
        width={TABLE_WIDTH}
        height={TABLE_HEIGHT}
      />
    </div>
  );
}

export default GlideBigTable;
