import Doom from "../../doom/Doom";
import { TextDemo, TextDemoInstance } from "../TextDemo";
import { TextFrame, rampChar } from "../TextFrame";

const RAMP = " .:-=+*#%@";
// Text covers less of a cell than a background does, so brighten the colours to keep the scene visible
const BRIGHTEN = Array.from({ length: 256 }, (_, v) => Math.round(255 * (v / 255) ** 0.6));

/** Plays Doom, drawing each cell as a character coloured like the pixel under it */
function createDoomText(
  frame: TextFrame,
  charForPixel: (luminance: number) => string
): TextDemoInstance {
  const { columns, rows, chars, colors } = frame;
  let doom: Doom | null = null;
  return {
    start(sink) {
      doom = new Doom((imageData) => {
        if (!sink.ready()) {
          return;
        }
        const { width, height, data } = imageData;
        for (let r = 0; r < rows; r += 1) {
          // Sample the pixel in the middle of the block of pixels the cell covers
          const y = Math.floor(((r + 0.5) * height) / rows);
          for (let c = 0; c < columns; c += 1) {
            const x = Math.floor(((c + 0.5) * width) / columns);
            const p = (y * width + x) * 4;
            const red = BRIGHTEN[data[p]];
            const green = BRIGHTEN[data[p + 1]];
            const blue = BRIGHTEN[data[p + 2]];
            const i = r * columns + c;
            chars[i] = charForPixel((0.299 * red + 0.587 * green + 0.114 * blue) / 255);
            colors[i] = `rgb(${red},${green},${blue})`;
          }
        }
        sink.render();
      });
      doom.start();
    },
    stop() {
      doom?.stop();
      doom = null;
    },
    keyDown(event) {
      doom?.keyDown(event);
    },
    keyUp(event) {
      doom?.keyUp(event);
    },
    setMuted(muted) {
      doom?.setMuted(muted);
    },
  };
}

export const doomAscii: TextDemo = {
  id: "doom-ascii",
  name: "ASCII Doom",
  description:
    "Doom, playable, with each cell a character picked by the brightness of the pixel under it and coloured like that pixel. Click the grid, then use the arrow keys, Ctrl to shoot and Space to open doors.",
  benchmark: false,
  create: (frame) =>
    // Even the darkest pixels get a dot, so the walls don't disappear
    createDoomText(frame, (luminance) => rampChar(RAMP, 0.1 + luminance * 1.6)),
};

export const doomDots: TextDemo = {
  id: "doom-dots",
  name: "Doom dots",
  description:
    "Doom, playable, drawn with a coloured ● bullet in every cell instead of a cell background, like an LED wall. Click the grid, then use the arrow keys, Ctrl to shoot and Space to open doors.",
  benchmark: false,
  create: (frame) => createDoomText(frame, () => "●"),
};
