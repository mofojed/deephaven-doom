import {
  DataEditor,
  DataEditorRef,
  GridCell,
  GridCellKind,
  GridColumn,
  Item,
  Rectangle,
  Theme,
} from "@glideapps/glide-data-grid";
import "@glideapps/glide-data-grid/dist/index.css";
import { useCallback, useEffect, useMemo, useRef } from "react";
import {
  COLUMN_WIDTH,
  CORNER_TEXT,
  HEADER_HEIGHT,
  PivotRange,
  PivotTableProps,
  ROW_HEADER_WIDTH,
  ROW_HEIGHT,
  TABLE_HEIGHT,
  TABLE_WIDTH,
  cellText,
  columnHeaderText,
  rowHeaderText,
} from "../PivotData";

const VISIBLE_ROWS = Math.floor((TABLE_HEIGHT - HEADER_HEIGHT) / ROW_HEIGHT);

/** Column 0 holds the row labels, frozen on the left. Value column c is grid column c + 1. */
function GlidePivotTable({ size, setController }: PivotTableProps) {
  const gridRef = useRef<DataEditorRef>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const visibleRef = useRef<PivotRange | null>(null);

  const columns: GridColumn[] = useMemo(() => {
    const result: GridColumn[] = [{ title: CORNER_TEXT, width: ROW_HEADER_WIDTH }];
    for (let c = 0; c < size; c += 1) {
      result.push({ title: columnHeaderText(c), width: COLUMN_WIDTH });
    }
    return result;
  }, [size]);

  const getCellContent = useCallback(([col, row]: Item): GridCell => {
    const text = col === 0 ? rowHeaderText(row) : cellText(row, col - 1);
    return {
      kind: GridCellKind.Text,
      data: text,
      displayData: text,
      allowOverlay: false,
      contentAlign: col === 0 ? "left" : "right",
    };
  }, []);

  const onVisibleRegionChanged = useCallback(
    (range: Rectangle) => {
      // The range starts at the first scrolled column, after the frozen one
      visibleRef.current = {
        top: range.y,
        bottom: Math.min(size, range.y + range.height) - 1,
        left: range.x - 1,
        right: Math.min(size, range.x - 1 + range.width) - 1,
      };
    },
    [size]
  );

  useEffect(() => {
    setController({
      scrollToCell(row, column) {
        const scroller = containerRef.current?.querySelector<HTMLElement>(".dvn-scroller");
        if (scroller == null) {
          return;
        }
        // scrollTo() can't reach rows past the tallest element the browser allows, and goes to the end. Past that,
        // move the scroll bar in proportion instead, like dragging it does. Glide doesn't scale sideways scrolling,
        // so columns past the widest element the browser allows can't be reached at all.
        gridRef.current?.scrollTo(column + 1, 0, "horizontal", 0, 0, { hAlign: "start" });
        if ((row + VISIBLE_ROWS) * ROW_HEIGHT <= scroller.scrollHeight - HEADER_HEIGHT) {
          gridRef.current?.scrollTo(0, row, "vertical", 0, 0, { vAlign: "start" });
        } else {
          const maxTop = Math.max(1, size - VISIBLE_ROWS);
          scroller.scrollTop = (Math.min(row, maxTop) / maxTop) * (scroller.scrollHeight - scroller.clientHeight);
        }
      },
      visibleRange: () => visibleRef.current,
    });
    return () => setController(null);
  }, [size, setController]);

  const theme: Partial<Theme> = useMemo(() => ({ baseFontStyle: "12px" }), []);

  return (
    <div ref={containerRef} style={{ width: TABLE_WIDTH, height: TABLE_HEIGHT }}>
      <DataEditor
        ref={gridRef}
        getCellContent={getCellContent}
        columns={columns}
        rows={size}
        freezeColumns={1}
        rowHeight={ROW_HEIGHT}
        headerHeight={HEADER_HEIGHT}
        theme={theme}
        onVisibleRegionChanged={onVisibleRegionChanged}
        width={TABLE_WIDTH}
        height={TABLE_HEIGHT}
      />
    </div>
  );
}

export default GlidePivotTable;
