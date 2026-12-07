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
  columnHeaderText,
  rowHeaderText,
} from "../PivotData";

const PADDING = 6;
const BODY_HEIGHT = TABLE_HEIGHT - HEADER_HEIGHT;
const BODY_WIDTH = TABLE_WIDTH - ROW_HEADER_WIDTH;
const HEADER_BACKGROUND = "#e8ebef";
const TEXT_COLOR = "#222222";

/** Not a grid: the least a pivot needs to scroll, drawing only the visible cells on a canvas */
function CanvasPivotTable({ size, setController }: PivotTableProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (canvas == null || ctx == null) {
      return;
    }
    const maxTop = Math.max(0, size - BODY_HEIGHT / ROW_HEIGHT);
    const maxLeft = Math.max(0, size - BODY_WIDTH / COLUMN_WIDTH);
    // The first visible row and column, with a fraction for a partly scrolled one
    let top = 0;
    let left = 0;
    let animationFrameId: number | null = null;

    const draw = () => {
      animationFrameId = null;
      ctx.fillStyle = "#ffffff";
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
      for (let r = firstRow, y = HEADER_HEIGHT - yOffset; y < TABLE_HEIGHT && r < size; r += 1, y += ROW_HEIGHT) {
        if (r % 2 === 1) {
          ctx.fillStyle = "#f4f6f8";
          ctx.fillRect(ROW_HEADER_WIDTH, y, BODY_WIDTH, ROW_HEIGHT);
        }
        ctx.fillStyle = TEXT_COLOR;
        for (
          let c = firstColumn, x = ROW_HEADER_WIDTH - xOffset;
          x < TABLE_WIDTH && c < size;
          c += 1, x += COLUMN_WIDTH
        ) {
          ctx.fillText(cellText(r, c), x + COLUMN_WIDTH - PADDING, y + ROW_HEIGHT / 2);
        }
      }
      ctx.restore();

      // Row labels
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, HEADER_HEIGHT, ROW_HEADER_WIDTH, BODY_HEIGHT);
      ctx.clip();
      ctx.fillStyle = HEADER_BACKGROUND;
      ctx.fillRect(0, HEADER_HEIGHT, ROW_HEADER_WIDTH, BODY_HEIGHT);
      ctx.fillStyle = TEXT_COLOR;
      ctx.textAlign = "left";
      for (let r = firstRow, y = HEADER_HEIGHT - yOffset; y < TABLE_HEIGHT && r < size; r += 1, y += ROW_HEIGHT) {
        ctx.fillText(rowHeaderText(r), PADDING, y + ROW_HEIGHT / 2);
      }
      ctx.restore();

      // Column labels
      ctx.save();
      ctx.beginPath();
      ctx.rect(ROW_HEADER_WIDTH, 0, BODY_WIDTH, HEADER_HEIGHT);
      ctx.clip();
      ctx.fillStyle = HEADER_BACKGROUND;
      ctx.fillRect(ROW_HEADER_WIDTH, 0, BODY_WIDTH, HEADER_HEIGHT);
      ctx.fillStyle = TEXT_COLOR;
      ctx.textAlign = "right";
      for (
        let c = firstColumn, x = ROW_HEADER_WIDTH - xOffset;
        x < TABLE_WIDTH && c < size;
        c += 1, x += COLUMN_WIDTH
      ) {
        ctx.fillText(columnHeaderText(c), x + COLUMN_WIDTH - PADDING, HEADER_HEIGHT / 2);
      }
      ctx.restore();

      ctx.fillStyle = HEADER_BACKGROUND;
      ctx.fillRect(0, 0, ROW_HEADER_WIDTH, HEADER_HEIGHT);
      ctx.fillStyle = TEXT_COLOR;
      ctx.textAlign = "left";
      ctx.fillText(CORNER_TEXT, PADDING, HEADER_HEIGHT / 2);
    };

    const scrollTo = (newTop: number, newLeft: number) => {
      top = Math.max(0, Math.min(maxTop, newTop));
      left = Math.max(0, Math.min(maxLeft, newLeft));
      if (animationFrameId == null) {
        animationFrameId = requestAnimationFrame(draw);
      }
    };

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
        bottom: Math.min(size, Math.ceil(top + BODY_HEIGHT / ROW_HEIGHT)) - 1,
        left: Math.floor(left),
        right: Math.min(size, Math.ceil(left + BODY_WIDTH / COLUMN_WIDTH)) - 1,
      }),
    });
    scrollTo(0, 0);

    return () => {
      setController(null);
      canvas.removeEventListener("wheel", handleWheel);
      if (animationFrameId != null) {
        cancelAnimationFrame(animationFrameId);
      }
    };
  }, [size, setController]);

  return <canvas ref={canvasRef} width={TABLE_WIDTH} height={TABLE_HEIGHT} />;
}

export default CanvasPivotTable;
