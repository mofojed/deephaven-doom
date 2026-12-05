import { useEffect, useRef } from "react";
import {
  BACKGROUND_COLOR,
  CELL_HEIGHT,
  CELL_WIDTH,
  FONT,
} from "../TextFrame";
import { TextGridProps } from "./TextGridProps";

/** Not a grid: draws each cell straight onto a canvas, to show how fast a canvas grid could be */
function CanvasTextGrid({ frame, setRenderer }: TextGridProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const { columns, rows } = frame;
  const width = columns * CELL_WIDTH;
  const height = rows * CELL_HEIGHT;

  useEffect(() => {
    const ctx = canvasRef.current?.getContext("2d");
    if (ctx == null) {
      return;
    }
    setRenderer(() => {
      ctx.fillStyle = BACKGROUND_COLOR;
      ctx.fillRect(0, 0, width, height);
      ctx.font = FONT;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      for (let r = 0; r < rows; r += 1) {
        const y = r * CELL_HEIGHT;
        for (let c = 0; c < columns; c += 1) {
          const i = r * columns + c;
          const background = frame.backgrounds[i];
          if (background) {
            ctx.fillStyle = background;
            ctx.fillRect(c * CELL_WIDTH, y, CELL_WIDTH, CELL_HEIGHT);
          }
          const char = frame.chars[i];
          if (char !== " ") {
            ctx.fillStyle = frame.colors[i];
            ctx.fillText(char, c * CELL_WIDTH + CELL_WIDTH / 2, y + CELL_HEIGHT / 2);
          }
        }
      }
    });
    return () => setRenderer(null);
  }, [columns, frame, height, rows, setRenderer, width]);

  return <canvas ref={canvasRef} width={width} height={height} />;
}

export default CanvasTextGrid;
