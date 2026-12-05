import { TextFrame } from "../TextFrame";

/** Draws the latest frame. Returns a promise if the grid draws asynchronously. */
export type Renderer = () => void | Promise<void>;

export type TextGridProps = {
  frame: TextFrame;
  /** The grid registers how to draw a frame when it mounts, and null when it unmounts */
  setRenderer: (renderer: Renderer | null) => void;
};
