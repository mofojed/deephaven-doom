import { useEffect } from "react";
import { CELL_HEIGHT, CELL_WIDTH } from "../TextFrame";
import { TextGridProps } from "./TextGridProps";

/** Draws nothing, to measure how long the demo itself takes to make each frame */
function NoTextGrid({ frame, setRenderer }: TextGridProps) {
  useEffect(() => {
    setRenderer(() => {});
    return () => setRenderer(null);
  }, [setRenderer]);

  return (
    <div
      style={{
        width: frame.columns * CELL_WIDTH,
        height: frame.rows * CELL_HEIGHT,
      }}
    />
  );
}

export default NoTextGrid;
