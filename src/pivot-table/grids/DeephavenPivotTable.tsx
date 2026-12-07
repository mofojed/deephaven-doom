import { useEffect, useMemo, useRef } from "react";
import {
  EventHandlerResult,
  Grid,
  GridMetricCalculator,
  GridModel,
  GridMouseHandler,
  GridPoint,
  GridThemeType,
  ExpandableGridModel,
} from "@deephaven/grid";
import {
  COLUMN_WIDTH,
  CORNER_TEXT,
  FONT,
  HEADER_HEIGHT,
  PivotAxis,
  PivotTableProps,
  ROW_HEADER_WIDTH,
  ROW_HEIGHT,
  TABLE_HEIGHT,
  TABLE_WIDTH,
  cellText,
  columnLabel,
  rowLabel,
  toggleLabel,
} from "../PivotData";

/**
 * Column 0 holds the row labels, and floats on the left. Value column c is model column c + 1. The rows are an
 * expandable tree, which the grid draws and toggles itself. The grid can't expand columns yet, so the headers show an
 * arrow and PivotHeaderMouseHandler toggles them.
 */
class PivotGridModel extends GridModel implements ExpandableGridModel {
  constructor(
    readonly rows: PivotAxis,
    readonly columns: PivotAxis,
  ) {
    super();
  }

  get rowCount(): number {
    return this.rows.count;
  }

  get columnCount(): number {
    return this.columns.count + 1;
  }

  get floatingLeftColumnCount(): number {
    return 1;
  }

  readonly hasExpandableRows = true;

  readonly isExpandAllAvailable = false;

  isRowExpandable(row: number): boolean {
    return this.rows.isExpandable(row);
  }

  isRowExpanded(row: number): boolean {
    return this.rows.isExpanded(row);
  }

  setRowExpanded(row: number, isExpanded: boolean): void {
    if (this.rows.isExpanded(row) !== isExpanded) {
      this.rows.toggle(row);
    }
  }

  expandAll(): void {}

  collapseAll(): void {}

  depthForRow(row: number): number {
    return this.rows.depth(row);
  }

  textForCell(column: number, row: number): string {
    const rowKey = this.rows.keyAt(row);
    return column === 0 ? rowLabel(rowKey) : cellText(rowKey, this.columns.keyAt(column - 1));
  }

  textForColumnHeader(column: number): string {
    return column === 0
      ? CORNER_TEXT
      : toggleLabel(columnLabel(this.columns.keyAt(column - 1)), this.columns, column - 1);
  }

  textAlignForCell(column: number): CanvasTextAlign {
    return column === 0 ? "left" : "right";
  }

  isColumnMovable(): boolean {
    return false;
  }
}

/** Expands or collapses a column when its header is clicked */
class PivotHeaderMouseHandler extends GridMouseHandler {
  constructor(private readonly toggleColumn: (column: number) => void) {
    super(100);
  }

  onClick({ row, column }: GridPoint, grid: Grid): EventHandlerResult {
    const modelColumn = column == null ? null : grid.getModelColumn(column);
    if (row != null || modelColumn == null || modelColumn === 0) {
      return false;
    }
    this.toggleColumn(modelColumn - 1);
    return true;
  }
}

function DeephavenPivotTable({ rows, columns, setController }: PivotTableProps) {
  const gridRef = useRef<Grid>(null);
  const model = useMemo(() => new PivotGridModel(rows, columns), [rows, columns]);
  const metricCalculator = useMemo(
    () =>
      new GridMetricCalculator({
        userColumnWidths: new Map([[0, ROW_HEADER_WIDTH]]),
      }),
    [],
  );

  const mouseHandlers = useMemo(() => {
    const toggleColumn = (column: number) => {
      if (columns.toggle(column)) {
        gridRef.current?.forceUpdate();
      }
    };
    return [new PivotHeaderMouseHandler(toggleColumn)];
  }, [columns]);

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
      toggleRow(row) {
        gridRef.current?.toggleRowExpanded(row);
      },
      toggleColumn(column) {
        if (columns.toggle(column)) {
          gridRef.current?.forceUpdate();
        }
      },
    });
    return () => setController(null);
  }, [columns, setController]);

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
    [],
  );

  return (
    <div style={{ width: TABLE_WIDTH, height: TABLE_HEIGHT, position: "relative" }}>
      <Grid
        ref={gridRef}
        model={model}
        metricCalculator={metricCalculator}
        mouseHandlers={mouseHandlers}
        theme={theme}
      />
    </div>
  );
}

export default DeephavenPivotTable;
