import { TextDemo, animated } from "../TextDemo";
import { TextFrame, gradient, rampChar } from "../TextFrame";

const MAX_HEAT = 36;
const RAMP = " .,:;+*x%#@";
const PALETTE = gradient(
  [
    [0, 0, 0],
    [90, 10, 5],
    [200, 30, 10],
    [240, 110, 20],
    [255, 200, 40],
    [255, 255, 210],
  ],
  MAX_HEAT + 1
);
const STEPS_PER_SECOND = 40;

/**
 * The fire from the PlayStation port of Doom: each cell takes the heat of the cell below it,
 * cooled a little and blown sideways at random.
 */
function createFire(frame: TextFrame) {
  const { columns, rows, chars, colors } = frame;
  const heat = new Uint8Array(columns * rows);
  let pending = 0;
  let lit = true;

  const step = () => {
    const bottom = (rows - 1) * columns;
    heat.fill(lit ? MAX_HEAT : 0, bottom, bottom + columns);
    for (let r = 1; r < rows; r += 1) {
      for (let c = 0; c < columns; c += 1) {
        const source = r * columns + c;
        const value = heat[source];
        const wind = Math.floor(Math.random() * 3);
        const target = Math.max(0, Math.min(columns - 1, c - wind + 1)) + (r - 1) * columns;
        if (value === 0) {
          heat[target] = 0;
        } else {
          const cooling = (wind & 1) + (Math.random() < 0.6 ? 1 : 0);
          heat[target] = Math.max(0, value - cooling);
        }
      }
    }
  };

  return animated((time, delta) => {
    // Burn for 8 seconds, then let it die down for 3
    lit = time % 11000 < 8000;
    pending += (delta / 1000) * STEPS_PER_SECOND;
    for (; pending >= 1; pending -= 1) {
      step();
    }
    for (let i = 0; i < heat.length; i += 1) {
      const value = heat[i];
      chars[i] = rampChar(RAMP, value / MAX_HEAT);
      colors[i] = PALETTE[value];
    }
  });
}

const fire: TextDemo = {
  id: "fire",
  name: "Doom fire",
  description:
    "The fire effect from the PlayStation port of Doom. Heat spreads up from the bottom row, cooling and drifting at random, and is drawn as characters on a black to white-hot palette. It burns out and reignites every 11 seconds.",
  benchmark: true,
  create: createFire,
};

export default fire;
