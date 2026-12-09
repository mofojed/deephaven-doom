import { useEffect, useRef } from "react";
import {
  COLUMN_WIDTH,
  CORNER_TEXT,
  FONT,
  HEADER_HEIGHT,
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
import {
  GRID_BACKGROUND,
  GRID_BORDER,
  GRID_FRAME_CLASS,
  GRID_HEADER_BACKGROUND,
  GRID_HEADER_FONT,
  GRID_PADDING as PADDING,
  GRID_TEXT as TEXT_COLOR,
} from "../../grid-theme";

const BODY_HEIGHT = TABLE_HEIGHT - HEADER_HEIGHT;
const BODY_WIDTH = TABLE_WIDTH - ROW_HEADER_WIDTH;

/** Not a grid: the least a pivot needs to scroll, drawing only the visible cells on a canvas */
function CanvasPivotTable({ rows, columns, setController }: PivotTableProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (canvas == null || ctx == null) {
      return;
    }
    // The first visible row and column, with a fraction for a partly scrolled one
    let top = 0;
    let left = 0;
    let animationFrameId: number | null = null;

    const draw = () => {
      animationFrameId = null;
      ctx.fillStyle = GRID_BACKGROUND;
      ctx.fillRect(0, 0, TABLE_WIDTH, TABLE_HEIGHT);
      ctx.font = FONT;
      ctx.textBaseline = "middle";

      const firstRow = Math.floor(top);
      const firstColumn = Math.floor(left);
      const yOffset = (top - firstRow) * ROW_HEIGHT;
      const xOffset = (left - firstColumn) * COLUMN_WIDTH;

      // Cells
      ctx.save();
      ctx.beginPath();
      ctx.rect(ROW_HEADER_WIDTH, HEADER_HEIGHT, BODY_WIDTH, BODY_HEIGHT);
      ctx.clip();
      ctx.textAlign = "right";
      const columnKeys: number[] = [];
      for (let c = firstColumn, x = ROW_HEADER_WIDTH - xOffset; x < TABLE_WIDTH && c < columns.count; c += 1) {
        columnKeys.push(columns.keyAt(c));
        x += COLUMN_WIDTH;
      }
      for (let r = firstRow, y = HEADER_HEIGHT - yOffset; y < TABLE_HEIGHT && r < rows.count; r += 1, y += ROW_HEIGHT) {
        ctx.fillStyle = GRID_BORDER;
        ctx.fillRect(ROW_HEADER_WIDTH, y + ROW_HEIGHT - 1, BODY_WIDTH, 1);
        ctx.fillStyle = TEXT_COLOR;
        const rowKey = rows.keyAt(r);
        for (let i = 0, x = ROW_HEADER_WIDTH - xOffset; i < columnKeys.length; i += 1, x += COLUMN_WIDTH) {
          ctx.fillText(cellText(rowKey, columnKeys[i]), x + COLUMN_WIDTH - PADDING, y + ROW_HEIGHT / 2);
        }
      }
      ctx.restore();

      // Row labels
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, HEADER_HEIGHT, ROW_HEADER_WIDTH, BODY_HEIGHT);
      ctx.clip();
      ctx.fillStyle = GRID_BACKGROUND;
      ctx.fillRect(0, HEADER_HEIGHT, ROW_HEADER_WIDTH, BODY_HEIGHT);
      ctx.textAlign = "left";
      for (let r = firstRow, y = HEADER_HEIGHT - yOffset; y < TABLE_HEIGHT && r < rows.count; r += 1, y += ROW_HEIGHT) {
        ctx.fillStyle = GRID_BORDER;
        ctx.fillRect(0, y + ROW_HEIGHT - 1, ROW_HEADER_WIDTH, 1);
        ctx.fillStyle = TEXT_COLOR;
        ctx.fillText(indentedRowLabel(rows, r), PADDING, y + ROW_HEIGHT / 2);
      }
      ctx.restore();
      // The line after the account labels, like AG Grid's pinned column
      ctx.fillStyle = GRID_BORDER;
      ctx.fillRect(ROW_HEADER_WIDTH - 1, 0, 1, TABLE_HEIGHT);
      ctx.font = GRID_HEADER_FONT;

      // Column labels
      ctx.save();
      ctx.beginPath();
      ctx.rect(ROW_HEADER_WIDTH, 0, BODY_WIDTH, HEADER_HEIGHT);
      ctx.clip();
      ctx.fillStyle = GRID_HEADER_BACKGROUND;
      ctx.fillRect(ROW_HEADER_WIDTH, 0, BODY_WIDTH, HEADER_HEIGHT);
      ctx.fillStyle = GRID_BORDER;
      ctx.fillRect(ROW_HEADER_WIDTH, HEADER_HEIGHT - 1, BODY_WIDTH, 1);
      for (let x = ROW_HEADER_WIDTH - xOffset + COLUMN_WIDTH; x < TABLE_WIDTH; x += COLUMN_WIDTH) {
        // A short line between the headers, like AG Grid's resize handles
        ctx.fillRect(x - 1, HEADER_HEIGHT / 2 - 4, 2, 8);
      }
      ctx.fillStyle = TEXT_COLOR;
      ctx.textAlign = "right";
      for (
        let c = firstColumn, x = ROW_HEADER_WIDTH - xOffset;
        x < TABLE_WIDTH && c < columns.count;
        c += 1, x += COLUMN_WIDTH
      ) {
        ctx.fillText(
          toggleLabel(columnLabel(columns.keyAt(c)), columns, c),
          x + COLUMN_WIDTH - PADDING,
          HEADER_HEIGHT / 2,
        );
      }
      ctx.restore();

      ctx.fillStyle = GRID_HEADER_BACKGROUND;
      ctx.fillRect(0, 0, ROW_HEADER_WIDTH, HEADER_HEIGHT);
      ctx.fillStyle = GRID_BORDER;
      ctx.fillRect(0, HEADER_HEIGHT - 1, ROW_HEADER_WIDTH, 1);
      ctx.fillRect(ROW_HEADER_WIDTH - 1, 0, 1, HEADER_HEIGHT);
      ctx.fillStyle = TEXT_COLOR;
      ctx.textAlign = "left";
      ctx.fillText(CORNER_TEXT, PADDING, HEADER_HEIGHT / 2);
    };

    const scrollTo = (newTop: number, newLeft: number) => {
      top = Math.max(0, Math.min(rows.count - BODY_HEIGHT / ROW_HEIGHT, newTop));
      left = Math.max(0, Math.min(columns.count - BODY_WIDTH / COLUMN_WIDTH, newLeft));
      if (animationFrameId == null) {
        animationFrameId = requestAnimationFrame(draw);
      }
    };

    const toggleRow = (row: number) => {
      if (rows.toggle(row)) {
        scrollTo(top, left);
      }
    };
    const toggleColumn = (column: number) => {
      if (columns.toggle(column)) {
        scrollTo(top, left);
      }
    };

    // Clicking an account or a product header expands or collapses it
    const handleClick = (event: MouseEvent) => {
      const rect = canvas.getBoundingClientRect();
      const x = event.clientX - rect.left;
      const y = event.clientY - rect.top;
      if (x < ROW_HEADER_WIDTH && y >= HEADER_HEIGHT) {
        const row = Math.floor(top + (y - HEADER_HEIGHT) / ROW_HEIGHT);
        if (row < rows.count) {
          toggleRow(row);
        }
      } else if (x >= ROW_HEADER_WIDTH && y < HEADER_HEIGHT) {
        const column = Math.floor(left + (x - ROW_HEADER_WIDTH) / COLUMN_WIDTH);
        if (column < columns.count) {
          toggleColumn(column);
        }
      }
    };
    canvas.addEventListener("click", handleClick);

    const handleWheel = (event: WheelEvent) => {
      event.preventDefault();
      // Like the browser, scroll sideways with Shift and a vertical wheel
      const dx = event.shiftKey && event.deltaX === 0 ? event.deltaY : event.deltaX;
      const dy = event.shiftKey && event.deltaX === 0 ? 0 : event.deltaY;
      scrollTo(top + dy / ROW_HEIGHT, left + dx / COLUMN_WIDTH);
    };
    canvas.addEventListener("wheel", handleWheel, { passive: false });

    setController({
      scrollToCell: (row, column) => scrollTo(row, column),
      visibleRange: () => ({
        top: Math.floor(top),
        bottom: Math.min(rows.count, Math.ceil(top + BODY_HEIGHT / ROW_HEIGHT)) - 1,
        left: Math.floor(left),
        right: Math.min(columns.count, Math.ceil(left + BODY_WIDTH / COLUMN_WIDTH)) - 1,
      }),
      toggleRow,
      toggleColumn,
    });
    scrollTo(0, 0);

    return () => {
      setController(null);
      canvas.removeEventListener("wheel", handleWheel);
      canvas.removeEventListener("click", handleClick);
      if (animationFrameId != null) {
        cancelAnimationFrame(animationFrameId);
      }
    };
  }, [rows, columns, setController]);

  return (
    <div className={GRID_FRAME_CLASS} style={{ width: TABLE_WIDTH, height: TABLE_HEIGHT }}>
      <canvas ref={canvasRef} width={TABLE_WIDTH} height={TABLE_HEIGHT} style={{ display: "block" }} />
    </div>
  );
}

export default CanvasPivotTable;
