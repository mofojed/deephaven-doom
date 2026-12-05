/** Size of every text demo, so each grid draws the same number of cells */
export const COLUMNS = 100;
export const ROWS = 50;
export const CELL_WIDTH = 12;
export const CELL_HEIGHT = 18;
export const FONT_SIZE = 13;
export const FONT_FAMILY = 'Menlo, Consolas, "DejaVu Sans Mono", monospace';
export const FONT = `${FONT_SIZE}px ${FONT_FAMILY}`;
export const BACKGROUND_COLOR = "#000000";
export const DEFAULT_TEXT_COLOR = "#cccccc";

/**
 * A screen of character cells. Cell (column, row) is at index `row * columns + column`.
 * Demos mutate the frame in place, then the grid draws it.
 */
export type TextFrame = {
  readonly columns: number;
  readonly rows: number;
  readonly chars: string[];
  readonly colors: string[];
  /** Background colour of each cell, or an empty string for the default background */
  readonly backgrounds: string[];
};

export function createFrame(columns = COLUMNS, rows = ROWS): TextFrame {
  const size = columns * rows;
  return {
    columns,
    rows,
    chars: new Array<string>(size).fill(" "),
    colors: new Array<string>(size).fill(DEFAULT_TEXT_COLOR),
    backgrounds: new Array<string>(size).fill(""),
  };
}

export function clearFrame(frame: TextFrame) {
  frame.chars.fill(" ");
  frame.colors.fill(DEFAULT_TEXT_COLOR);
  frame.backgrounds.fill("");
}

/** Writes text starting at a cell, clipped to the frame */
export function putText(
  frame: TextFrame,
  column: number,
  row: number,
  text: string,
  color: string,
  background = ""
) {
  if (row < 0 || row >= frame.rows) {
    return;
  }
  for (let i = 0; i < text.length; i += 1) {
    const c = column + i;
    if (c >= 0 && c < frame.columns) {
      const index = row * frame.columns + c;
      frame.chars[index] = text[i];
      frame.colors[index] = color;
      frame.backgrounds[index] = background;
    }
  }
}

export function rgb(r: number, g: number, b: number): string {
  return `rgb(${Math.round(r)},${Math.round(g)},${Math.round(b)})`;
}

/** Builds `size` colours by linearly blending between evenly spaced stops */
export function gradient(
  stops: [number, number, number][],
  size: number
): string[] {
  return Array.from({ length: size }, (_, i) => {
    const t = (i / (size - 1)) * (stops.length - 1);
    const s = Math.min(stops.length - 2, Math.floor(t));
    const f = t - s;
    const [r0, g0, b0] = stops[s];
    const [r1, g1, b1] = stops[s + 1];
    return rgb(r0 + (r1 - r0) * f, g0 + (g1 - g0) * f, b0 + (b1 - b0) * f);
  });
}

/** Picks a character from a ramp of increasingly dense characters, for a value from 0 to 1 */
export function rampChar(ramp: string, value: number): string {
  const i = Math.floor(value * ramp.length);
  return ramp[Math.max(0, Math.min(ramp.length - 1, i))];
}
