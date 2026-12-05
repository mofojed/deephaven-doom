import { TextDemo, animated } from "../TextDemo";
import { TextFrame, gradient } from "../TextFrame";

// Half-width katakana, digits and a few symbols, like the film
const GLYPHS =
  "ｦｧｨｩｪｫｬｭｮｯｰｱｲｳｴｵｶｷｸｹｺｻｼｽｾｿﾀﾁﾂﾃﾄﾅﾆﾇﾈﾉﾊﾋﾌﾍﾎﾏﾐﾑﾒﾓﾔﾕﾖﾗﾘﾙﾚﾛﾜﾝ0123456789Z:.=*+-<>¦";
const HEAD_COLOR = "#e8ffe8";
const SHADES = gradient(
  [
    [0, 40, 0],
    [0, 150, 40],
    [80, 255, 120],
  ],
  32
);

type Drop = { y: number; speed: number; length: number };

function randomGlyph() {
  return GLYPHS[Math.floor(Math.random() * GLYPHS.length)];
}

function createMatrix(frame: TextFrame) {
  const { columns, rows, chars, colors } = frame;
  const glyphs = Array.from({ length: columns * rows }, randomGlyph);
  // How lit each cell is, from 0 (dark) to 1 (just passed by a drop head)
  const light = new Float32Array(columns * rows);
  const newDrop = (y: number): Drop => ({
    y,
    speed: 8 + Math.random() * 30,
    length: 8 + Math.random() * 30,
  });
  const drops = Array.from({ length: columns }, () =>
    newDrop(-Math.random() * rows * 2)
  );
  const heads = new Int32Array(columns).fill(-1);

  return animated((_time, delta) => {
    const seconds = delta / 1000;
    for (let c = 0; c < columns; c += 1) {
      const drop = drops[c];
      const fromRow = Math.max(0, Math.floor(drop.y));
      drop.y += drop.speed * seconds;
      const toRow = Math.min(rows - 1, Math.floor(drop.y));
      // Light up every cell the head passed this frame, with a fresh glyph
      for (let r = fromRow; r <= toRow; r += 1) {
        light[r * columns + c] = 1;
        glyphs[r * columns + c] = randomGlyph();
      }
      heads[c] = drop.y >= 0 && drop.y < rows ? Math.floor(drop.y) : -1;
      if (drop.y - drop.length > rows) {
        drops[c] = newDrop(-Math.random() * rows);
      }
    }

    for (let r = 0; r < rows; r += 1) {
      for (let c = 0; c < columns; c += 1) {
        const i = r * columns + c;
        const fade = seconds * (drops[c].speed / drops[c].length);
        const value = Math.max(0, light[i] - fade);
        light[i] = value;
        if (value <= 0.02) {
          chars[i] = " ";
          continue;
        }
        if (Math.random() < 0.02) {
          glyphs[i] = randomGlyph();
        }
        chars[i] = glyphs[i];
        colors[i] =
          heads[c] === r
            ? HEAD_COLOR
            : SHADES[Math.min(SHADES.length - 1, Math.floor(value * SHADES.length))];
      }
    }
  });
}

const matrix: TextDemo = {
  id: "matrix",
  name: "Matrix rain",
  description:
    "Streams of katakana fall down each column, with a white head and a fading green trail. Glyphs flicker as they fade.",
  benchmark: true,
  create: createMatrix,
};

export default matrix;
