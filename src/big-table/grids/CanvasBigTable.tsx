import { useEffect, useRef } from "react";
import {
  BigTableProps,
  COLUMNS,
  FONT,
  HEADER_HEIGHT,
  ROW_HEIGHT,
  TABLE_HEIGHT,
  TABLE_WIDTH,
  cellText,
} from "../BigTableData";

const PADDING = 6;
const BODY_HEIGHT = TABLE_HEIGHT - HEADER_HEIGHT;

/** Not a grid: the least a table needs to scroll, drawing only the visible rows on a canvas */
function CanvasBigTable({ rowCount, setController }: BigTableProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (canvas == null || ctx == null) {
      return;
    }
    const maxTop = Math.max(0, rowCount - BODY_HEIGHT / ROW_HEIGHT);
    // The first visible row, with a fraction for a partly scrolled row
    let top = 0;
    let animationFrameId: number | null = null;

    const draw = () => {
      animationFrameId = null;
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, TABLE_WIDTH, TABLE_HEIGHT);
      ctx.font = FONT;
      ctx.textBaseline = "middle";

      const firstRow = Math.floor(top);
      const offset = (top - firstRow) * ROW_HEIGHT;
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, HEADER_HEIGHT, TABLE_WIDTH, BODY_HEIGHT);
      ctx.clip();
      for (let r = firstRow, y = HEADER_HEIGHT - offset; y < TABLE_HEIGHT && r < rowCount; r += 1, y += ROW_HEIGHT) {
        if (r % 2 === 1) {
          ctx.fillStyle = "#f4f6f8";
          ctx.fillRect(0, y, TABLE_WIDTH, ROW_HEIGHT);
        }
        ctx.fillStyle = "#222222";
        let x = 0;
        for (let c = 0; c < COLUMNS.length; c += 1) {
          const { width, align } = COLUMNS[c];
          ctx.textAlign = align;
          ctx.fillText(cellText(r, c), align === "right" ? x + width - PADDING : x + PADDING, y + ROW_HEIGHT / 2);
          x += width;
        }
      }
      ctx.restore();

      ctx.fillStyle = "#e8ebef";
      ctx.fillRect(0, 0, TABLE_WIDTH, HEADER_HEIGHT);
      ctx.fillStyle = "#222222";
      let x = 0;
      for (const { name, width, align } of COLUMNS) {
        ctx.textAlign = align;
        ctx.fillText(name, align === "right" ? x + width - PADDING : x + PADDING, HEADER_HEIGHT / 2);
        x += width;
      }
    };

    const scrollTo = (newTop: number) => {
      top = Math.max(0, Math.min(maxTop, newTop));
      if (animationFrameId == null) {
        animationFrameId = requestAnimationFrame(draw);
      }
    };

    const handleWheel = (event: WheelEvent) => {
      event.preventDefault();
      scrollTo(top + event.deltaY / ROW_HEIGHT);
    };
    canvas.addEventListener("wheel", handleWheel, { passive: false });

    setController({
      scrollToRow: scrollTo,
      visibleRows: () => ({
        top: Math.floor(top),
        bottom: Math.min(rowCount, Math.ceil(top + BODY_HEIGHT / ROW_HEIGHT)) - 1,
      }),
    });
    scrollTo(0);

    return () => {
      setController(null);
      canvas.removeEventListener("wheel", handleWheel);
      if (animationFrameId != null) {
        cancelAnimationFrame(animationFrameId);
      }
    };
  }, [rowCount, setController]);

  return <canvas ref={canvasRef} width={TABLE_WIDTH} height={TABLE_HEIGHT} />;
}

export default CanvasBigTable;
