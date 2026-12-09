import { useCallback, useMemo, useRef, useState } from "react";
import "./App.css";
import { DoomGridModel } from "./DoomGridModel";
import { Grid, GridThemeType } from "@deephaven/grid";

function App() {
  const gridRef = useRef<Grid>(null);
  const width = 320;
  const height = 200;
  const pixelSize = 4;
  const headerSize = 20;
  const onUpdate = useCallback(() => {
    gridRef.current?.forceUpdate();
  }, []);
  const model = useMemo(
    // onUpdate only reads the ref when Doom draws a frame, after rendering
    // eslint-disable-next-line react-hooks/refs
    () => new DoomGridModel({ width, height, onUpdate }),
    [onUpdate]
  );

  const keyHandlers = useMemo(() => {
    return [model.keyHandler];
  }, [model]);

  const [isMuted, setIsMuted] = useState(false);
  const handleMuteClick = useCallback(() => {
    const newIsMuted = !isMuted;
    model.setMuted(newIsMuted);
    setIsMuted(newIsMuted);
    // Give focus back to the grid so the keyboard keeps controlling Doom
    gridRef.current?.focus();
  }, [isMuted, model]);

  // Enable to stop all mouse events
  // I have it turned off so you can still do selection in the grid, which kind of shows that it's more grid like.
  // const mouseHandlers = useMemo(() => {
  //   return [model.mouseHandler];
  // }, [model]);

  const theme = useMemo(
    (): Partial<GridThemeType> => ({
      allowRowReorder: true,
      allowColumnReorder: true,
      autoSizeRows: false,
      autoSizeColumns: false,
      rowHeight: pixelSize,
      columnWidth: pixelSize,
      rowHeaderWidth: headerSize,
      columnHeaderHeight: headerSize,
      gridColumnColor: null,
      gridRowColor: null,
      rowHoverBackgroundColor: null,
      columnHoverBackgroundColor: null,
      scrollBarSize: 0,
      rowBackgroundColors: "transparent",
    }),
    []
  );

  return (
    <>
      <div className="doom-toolbar doom-mute">
        <button type="button" onClick={handleMuteClick} aria-pressed={isMuted}>
          {isMuted ? "🔇 Unmute" : "🔊 Mute"}
        </button>
      </div>
      <div
        style={{
          width: width * pixelSize + headerSize,
          height: height * pixelSize + headerSize,
          position: "relative",
        }}
      >
        <Grid
          ref={gridRef}
          model={model}
          keyHandlers={keyHandlers}
          // mouseHandlers={mouseHandlers}
          theme={theme}
        />
      </div>
    </>
  );
}

export default App;
