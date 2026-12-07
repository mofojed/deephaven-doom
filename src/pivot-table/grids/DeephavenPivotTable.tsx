import { useEffect, useMemo, useRef } from "react";
import { Grid, GridMetricCalculator, GridModel, GridThemeType } from "@deephaven/grid";
import {
  COLUMN_WIDTH,
  CORNER_TEXT,
  FONT,
  HEADER_HEIGHT,
  PivotTableProps,
  ROW_HEADER_WIDTH,
  ROW_HEIGHT,
  TABLE_HEIGHT,
  TABLE_WIDTH,
  cellText,
  columnHeaderText,
  rowHeaderText,
} from "../PivotData";

/** Column 0 holds the row labels, and floats on the left. Value column c is model column c + 1. */
class PivotGridModel extends GridModel {
  constructor(private readonly size: number) {
    super();
  }

  get rowCount(): number {
    return this.size;
  }

  get columnCount(): number {
    return this.size + 1;
  }

  get floatingLeftColumnCount(): number {
    return 1;
  }

  textForCell(column: number, row: number): string {
    return column === 0 ? rowHeaderText(row) : cellText(row, column - 1);
  }

  textForColumnHeader(column: number): string {
    return column === 0 ? CORNER_TEXT : columnHeaderText(column - 1);
  }

  textAlignForCell(column: number): CanvasTextAlign {
    return column === 0 ? "left" : "right";
  }
}

function DeephavenPivotTable({ size, setController }: PivotTableProps) {
  const gridRef = useRef<Grid>(null);
  const model = useMemo(() => new PivotGridModel(size), [size]);
  const metricCalculator = useMemo(
    () =>
      new GridMetricCalculator({
        userColumnWidths: new Map([[0, ROW_HEADER_WIDTH]]),
      }),
    []
  );

  useEffect(() => {
    setController({
      scrollToCell(row, column) {
        const metrics = gridRef.current?.metrics;
        gridRef.current?.setViewState({
          top: Math.min(row, metrics?.lastTop ?? row),
          topOffset: 0,
          left: Math.min(column + 1, metrics?.lastLeft ?? column + 1),
          leftOffset: 0,
        });
      },
      visibleRange() {
        const metrics = gridRef.current?.metrics;
        if (metrics == null) {
          return null;
        }
        return {
          top: metrics.top,
          bottom: metrics.bottomVisible,
          // left counts the floating label column, which shows before the grid scrolls sideways
          left: Math.max(0, metrics.left - 1),
          right: metrics.rightVisible - 1,
        };
      },
    });
    return () => setController(null);
  }, [setController]);

  const theme = useMemo(
    (): Partial<GridThemeType> => ({
      autoSizeColumns: false,
      autoSizeRows: false,
      rowHeight: ROW_HEIGHT,
      columnWidth: COLUMN_WIDTH,
      columnHeaderHeight: HEADER_HEIGHT,
      rowHeaderWidth: 0,
      font: FONT,
    }),
    []
  );

  return (
    <div style={{ width: TABLE_WIDTH, height: TABLE_HEIGHT, position: "relative" }}>
      <Grid ref={gridRef} model={model} metricCalculator={metricCalculator} theme={theme} />
    </div>
  );
}

export default DeephavenPivotTable;
