import {
  DataEditor,
  DataEditorRef,
  GridCellKind,
  GridColumn,
  Item,
  TextCell,
  Theme,
} from "@glideapps/glide-data-grid";
import "@glideapps/glide-data-grid/dist/index.css";
import { useCallback, useEffect, useMemo, useRef } from "react";
import {
  BACKGROUND_COLOR,
  CELL_HEIGHT,
  CELL_WIDTH,
  FONT_FAMILY,
  FONT_SIZE,
  TextFrame,
} from "../TextFrame";
import { TextGridProps } from "./TextGridProps";

function makeCell(frame: TextFrame, i: number): TextCell {
  const char = frame.chars[i];
  const background = frame.backgrounds[i];
  return {
    kind: GridCellKind.Text,
    data: char,
    displayData: char,
    allowOverlay: false,
    contentAlign: "center",
    themeOverride: background
      ? { textDark: frame.colors[i], bgCell: background }
      : { textDark: frame.colors[i] },
  };
}

function GlideTextGrid({ frame, setRenderer }: TextGridProps) {
  const gridRef = useRef<DataEditorRef>(null);
  const { columns, rows } = frame;

  // What each cell showed last, to only update cells that changed
  const shown = useMemo(
    () => ({
      cells: Array.from({ length: columns * rows }, (_, i) => makeCell(frame, i)),
      chars: [...frame.chars],
      colors: [...frame.colors],
      backgrounds: [...frame.backgrounds],
    }),
    [columns, frame, rows]
  );

  const getCellContent = useCallback(
    ([col, row]: Item) => shown.cells[row * columns + col],
    [columns, shown]
  );

  useEffect(() => {
    setRenderer(() => {
      const damage: { cell: Item }[] = [];
      for (let i = 0; i < shown.cells.length; i += 1) {
        if (
          shown.chars[i] !== frame.chars[i] ||
          shown.colors[i] !== frame.colors[i] ||
          shown.backgrounds[i] !== frame.backgrounds[i]
        ) {
          shown.chars[i] = frame.chars[i];
          shown.colors[i] = frame.colors[i];
          shown.backgrounds[i] = frame.backgrounds[i];
          shown.cells[i] = makeCell(frame, i);
          damage.push({ cell: [i % columns, Math.floor(i / columns)] });
        }
      }
      if (damage.length > 0) {
        gridRef.current?.updateCells(damage);
      }
    });
    return () => setRenderer(null);
  }, [columns, frame, setRenderer, shown]);

  const gridColumns: GridColumn[] = useMemo(
    () => Array.from({ length: columns }, (_, i) => ({ title: `${i}`, width: CELL_WIDTH })),
    [columns]
  );

  const theme: Partial<Theme> = useMemo(
    () => ({
      bgCell: BACKGROUND_COLOR,
      bgCellMedium: BACKGROUND_COLOR,
      textDark: "#cccccc",
      cellHorizontalPadding: 0,
      baseFontStyle: `${FONT_SIZE}px`,
      fontFamily: FONT_FAMILY,
      borderColor: "transparent",
      horizontalBorderColor: "transparent",
    }),
    []
  );

  const experimental = useMemo(
    () => ({ disableAccessibilityTree: true, disableMinimumCellWidth: true }),
    []
  );

  return (
    <div style={{ width: columns * CELL_WIDTH, height: rows * CELL_HEIGHT }}>
      <DataEditor
        ref={gridRef}
        getCellContent={getCellContent}
        columns={gridColumns}
        rows={rows}
        rowHeight={CELL_HEIGHT}
        headerHeight={0}
        theme={theme}
        verticalBorder={false}
        experimental={experimental}
      />
    </div>
  );
}

export default GlideTextGrid;
