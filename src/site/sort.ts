/** Which way is faster: a lower value, like a time, or a higher one, like FPS */
export type Better = "lower" | "higher";

/** Sorts rows fastest first, keeping ties in their order */
export function fastestFirst<T>(rows: T[], value: (row: T) => number, better: Better): T[] {
  return [...rows].sort((a, b) => (better === "lower" ? value(a) - value(b) : value(b) - value(a)));
}
