import { useEffect, useMemo, useRef } from "react";
import {
  Grid,
  GridModel,
  GridRenderer,
  GridRenderState,
  GridThemeType,
  NullableGridColor,
  VisibleIndex,
} from "@deephaven/grid";
import {
  BACKGROUND_COLOR,
  CELL_HEIGHT,
  CELL_WIDTH,
  FONT,
  TextFrame,
} from "../TextFrame";
import { TextGridProps } from "./TextGridProps";

class TextFrameGridModel extends GridModel {
  constructor(private readonly frame: TextFrame) {
    super();
  }

  get rowCount(): number {
    return this.frame.rows;
  }

  get columnCount(): number {
    return this.frame.columns;
  }

  textForCell(column: number, row: number): string {
    return this.frame.chars[row * this.frame.columns + column];
  }

  colorForCell(column: number, row: number): string {
    return this.frame.colors[row * this.frame.columns + column];
  }

  backgroundColorForCell(column: number, row: number): NullableGridColor {
    return this.frame.backgrounds[row * this.frame.columns + column] || null;
  }

  textAlignForCell(): CanvasTextAlign {
    return "center";
  }

  textForColumnHeader(): string {
    return "";
  }
}

/** Fills the whole cell background. The default leaves a 1px gap for grid lines, which are turned off here. */
class TextFrameGridRenderer extends GridRenderer {
  drawCellBackground(
    context: CanvasRenderingContext2D,
    state: GridRenderState,
    column: VisibleIndex,
    row: VisibleIndex
  ): void {
    const { metrics, model, theme } = state;
    const modelColumn = metrics.modelColumns.get(column);
    const modelRow = metrics.modelRows.get(row);
    const x = metrics.allColumnXs.get(column);
    const y = metrics.allRowYs.get(row);
    const width = metrics.allColumnWidths.get(column);
    const height = metrics.allRowHeights.get(row);
    if (modelColumn == null || modelRow == null || x == null || y == null || width == null || height == null) {
      return;
    }
    const backgroundColor = model.backgroundColorForCell(modelColumn, modelRow, theme);
    if (backgroundColor != null) {
      context.fillStyle = backgroundColor;
      context.fillRect(x, y, width, height);
    }
  }
}

function DeephavenTextGrid({ frame, setRenderer }: TextGridProps) {
  const gridRef = useRef<Grid>(null);
  const model = useMemo(() => new TextFrameGridModel(frame), [frame]);
  const renderer = useMemo(() => new TextFrameGridRenderer(), []);

  useEffect(() => {
    setRenderer(() => gridRef.current?.forceUpdate());
    return () => setRenderer(null);
  }, [setRenderer]);

  const theme = useMemo(
    (): Partial<GridThemeType> => ({
      autoSizeRows: false,
      autoSizeColumns: false,
      rowHeight: CELL_HEIGHT,
      columnWidth: CELL_WIDTH,
      rowHeaderWidth: 0,
      columnHeaderHeight: 0,
      cellHorizontalPadding: 0,
      font: FONT,
      backgroundColor: BACKGROUND_COLOR,
      rowBackgroundColors: BACKGROUND_COLOR,
      gridColumnColor: null,
      gridRowColor: null,
      rowHoverBackgroundColor: null,
      columnHoverBackgroundColor: null,
      scrollBarSize: 0,
    }),
    []
  );

  return (
    <div
      style={{
        width: frame.columns * CELL_WIDTH,
        height: frame.rows * CELL_HEIGHT,
        position: "relative",
      }}
    >
      <Grid ref={gridRef} model={model} renderer={renderer} theme={theme} />
    </div>
  );
}

export default DeephavenTextGrid;
