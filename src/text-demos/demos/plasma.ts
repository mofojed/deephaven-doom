import { TextDemo, animated } from "../TextDemo";
import { CELL_HEIGHT, CELL_WIDTH, TextFrame, rampChar } from "../TextFrame";

const RAMP = " .:-=+*#%@";
const HUES = Array.from(
  { length: 256 },
  (_, i) => `hsl(${Math.round((i / 256) * 360)},100%,60%)`
);

function createPlasma(frame: TextFrame) {
  const { columns, rows, chars, colors } = frame;
  // Cells are taller than they are wide, so stretch y to keep the blobs round
  const aspect = CELL_HEIGHT / CELL_WIDTH;
  return animated((time) => {
    const t = time / 1000;
    const cx = columns / 2 + Math.sin(t * 0.7) * columns * 0.3;
    const cy = (rows / 2 + Math.cos(t * 0.5) * rows * 0.3) * aspect;
    for (let r = 0; r < rows; r += 1) {
      const y = r * aspect;
      for (let c = 0; c < columns; c += 1) {
        const dx = c - cx;
        const dy = y - cy;
        const v =
          Math.sin(c / 9 + t) +
          Math.sin((y / 7 + t) / 2) +
          Math.sin((c + y + t * 10) / 13) +
          Math.sin(Math.sqrt(dx * dx + dy * dy) / 5 - t * 2);
        // v is between -4 and 4
        const value = (v + 4) / 8;
        const i = r * columns + c;
        chars[i] = rampChar(RAMP, value);
        colors[i] = HUES[Math.floor(value * 255 + t * 60) & 255];
      }
    }
  });
}

const plasma: TextDemo = {
  id: "plasma",
  name: "ASCII plasma",
  description:
    "The old demoscene plasma effect: four sine waves summed per cell, drawn as denser characters and cycling rainbow colours. Every cell changes every frame.",
  benchmark: true,
  create: createPlasma,
};

export default plasma;
