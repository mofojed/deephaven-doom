import { useEffect, useMemo, useRef } from "react";
import { Grid, GridMetricCalculator, GridModel, GridThemeType } from "@deephaven/grid";
import {
  BigTableProps,
  COLUMNS,
  FONT,
  HEADER_HEIGHT,
  ROW_HEIGHT,
  TABLE_HEIGHT,
  TABLE_WIDTH,
  cellText,
} from "../BigTableData";
import { DEEPHAVEN_GRID_THEME, GRID_FRAME_CLASS } from "../../grid-theme";

class BigTableGridModel extends GridModel {
  constructor(private readonly rows: number) {
    super();
  }

  get rowCount(): number {
    return this.rows;
  }

  get columnCount(): number {
    return COLUMNS.length;
  }

  textForCell(column: number, row: number): string {
    return cellText(row, column);
  }

  textForColumnHeader(column: number): string {
    return COLUMNS[column].name;
  }

  textAlignForCell(column: number): CanvasTextAlign {
    return COLUMNS[column].align;
  }
}

function DeephavenBigTable({ rowCount, setController }: BigTableProps) {
  const gridRef = useRef<Grid>(null);
  const model = useMemo(() => new BigTableGridModel(rowCount), [rowCount]);
  const metricCalculator = useMemo(
    () =>
      new GridMetricCalculator({
        userColumnWidths: new Map(COLUMNS.map(({ width }, i) => [i, width])),
      }),
    []
  );

  useEffect(() => {
    setController({
      scrollToRow(row) {
        const grid = gridRef.current;
        const lastTop = grid?.metrics?.lastTop ?? row;
        grid?.setViewState({ top: Math.min(row, lastTop), topOffset: 0 });
      },
      visibleRows() {
        const metrics = gridRef.current?.metrics;
        return metrics == null ? null : { top: metrics.top, bottom: metrics.bottomVisible };
      },
    });
    return () => setController(null);
  }, [setController]);

  const theme = useMemo(
    (): Partial<GridThemeType> => ({
      ...DEEPHAVEN_GRID_THEME,
      autoSizeColumns: false,
      autoSizeRows: false,
      rowHeight: ROW_HEIGHT,
      columnHeaderHeight: HEADER_HEIGHT,
      rowHeaderWidth: 0,
      font: FONT,
    }),
    []
  );

  return (
    <div className={GRID_FRAME_CLASS} style={{ width: TABLE_WIDTH, height: TABLE_HEIGHT, position: "relative" }}>
      <Grid ref={gridRef} model={model} metricCalculator={metricCalculator} theme={theme} />
    </div>
  );
}

export default DeephavenBigTable;
