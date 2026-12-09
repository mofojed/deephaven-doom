import { useEffect, useMemo, useRef } from "react";
import {
  BoundedAxisRange,
  BoxCoordinates,
  Coordinate,
  EventHandlerResult,
  Grid,
  GridColor,
  GridMetricCalculator,
  GridModel,
  GridMouseHandler,
  GridPoint,
  GridRenderer,
  GridRenderState,
  GridThemeType,
  ExpandableGridModel,
  TextCellRenderer,
  getOrThrow,
} from "@deephaven/grid";
import {
  COLUMN_WIDTH,
  FONT,
  HEADER_HEIGHT,
  MAX_DEPTH,
  PivotAxis,
  PivotTableProps,
  ROW_HEADER_WIDTH,
  ROW_HEIGHT,
  TABLE_HEIGHT,
  TABLE_WIDTH,
  cellText,
  columnLabel,
  keyDepth,
  rowLabel,
} from "../PivotData";
import { DEEPHAVEN_GRID_THEME, GRID_FRAME_CLASS } from "../../grid-theme";

/** The names of the column levels, from the top, shown above the row labels like the pivot plugin's column sources */
const COLUMN_LEVEL_NAMES = ["Product", "Sub-product", "Variant"];
const ROW_LABELS_NAME = "Account";
/** The name of the one value under every column, like the pivot plugin's value sources */
const VALUE_NAME = "Quantity";
const TOTAL_NAME = "Total";
/** A header row for each column level, plus one for the value names */
const HEADER_DEPTH = MAX_DEPTH + 2;

/** A column header group: a span of model columns that share a header at one depth */
type PivotHeaderGroup = {
  text: string;
  start: number;
  end: number;
  isExpandable: boolean;
  isExpanded: boolean;
};

/**
 * Column 0 holds the row labels, and floats on the left. Value column c is model column c + 1. The rows are an
 * expandable tree, which the grid draws and toggles itself.
 *
 * The columns follow the Deephaven pivot plugin: a header row for each column level, from the top-level products down,
 * then a row naming the value. Expanding a column turns its header into a group over a Total column and its children,
 * and the children's headers show in the row below.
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

  get columnHeaderMaxDepth(): number {
    return HEADER_DEPTH;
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

  textForColumnHeader(column: number, depth = 0): string | undefined {
    return this.headerGroup(column, depth)?.text;
  }

  /** The header group over a model column at a header depth, where depth 0 is the bottom row */
  headerGroup(column: number, depth: number): PivotHeaderGroup | null {
    if (depth >= HEADER_DEPTH) {
      return null;
    }
    const single = { start: column, end: column, isExpandable: false, isExpanded: false };
    if (column === 0) {
      const text = depth === 0 ? ROW_LABELS_NAME : COLUMN_LEVEL_NAMES[HEADER_DEPTH - 1 - depth];
      return { ...single, text };
    }
    if (depth === 0) {
      return { ...single, text: VALUE_NAME };
    }
    const index = column - 1;
    const level = HEADER_DEPTH - 1 - depth;
    const keyLevel = keyDepth(this.columns.keyAt(index));
    if (level > keyLevel) {
      // Under a column's own header: its total, labelled in the first row below
      return { ...single, text: level === keyLevel + 1 ? TOTAL_NAME : "" };
    }
    const [start, end] = this.columns.subtreeRange(index, level);
    return {
      text: columnLabel(this.columns.keyAt(start)),
      start: start + 1,
      end: end + 1,
      isExpandable: level < MAX_DEPTH,
      isExpanded: end > start,
    };
  }

  textAlignForCell(column: number): CanvasTextAlign {
    return column === 0 ? "left" : "right";
  }

  isColumnMovable(): boolean {
    return false;
  }
}

/** Draws ▸ and ▾ for the rows that expand, like the other grids, instead of ⊞ and ⊟ */
class ArrowTreeCellRenderer extends TextCellRenderer {
  drawTreeMarker(
    context: CanvasRenderingContext2D,
    state: GridRenderState,
    columnX: number,
    rowY: number,
    { x1, y1, x2, y2 }: BoxCoordinates,
    color: GridColor,
    isExpanded: boolean,
  ): void {
    // In the cell font, so the arrows are the same size as in the other grids. The header groups draw their label
    // after the marker, so leave the context as it was.
    context.save();
    context.font = state.theme.font;
    context.fillStyle = color;
    context.textAlign = "center";
    context.fillText(isExpanded ? "▾" : "▸", columnX + (x1 + x2) * 0.5, rowY + (y1 + y2) * 0.5);
    context.restore();
  }
}

/** Draws the header groups like the pivot plugin: left aligned, with a tree marker on the ones that expand */
class PivotGridRenderer extends GridRenderer {
  protected textCellRenderer: TextCellRenderer = new ArrowTreeCellRenderer();

  drawColumnHeadersAtDepth(
    context: CanvasRenderingContext2D,
    state: GridRenderState,
    range: BoundedAxisRange,
    bounds: { minX: number; maxX: number },
    depth: number,
  ): void {
    const { metrics, model, theme } = state;
    if (depth === 0 || !(model instanceof PivotGridModel)) {
      super.drawColumnHeadersAtDepth(context, state, range, bounds, depth);
      return;
    }
    if (depth >= HEADER_DEPTH) {
      return;
    }
    const { modelColumns, allColumnXs, allColumnWidths, gridX } = metrics;
    context.save();
    context.translate(0, (HEADER_DEPTH - depth - 1) * theme.columnHeaderHeight);
    for (let i = range[0]; i <= range[1]; i += 1) {
      const modelColumn = getOrThrow(modelColumns, i);
      const group = model.headerGroup(modelColumn, depth);
      if (group == null) {
        continue;
      }
      // Columns can't move or resize, so the group's edges are a whole number of value columns from this one
      const x = gridX + getOrThrow(allColumnXs, i) - (modelColumn - group.start) * COLUMN_WIDTH;
      const width =
        group.start === group.end ? getOrThrow(allColumnWidths, i) : (group.end - group.start + 1) * COLUMN_WIDTH;
      this.drawColumnHeader(
        context,
        state,
        group.text,
        x,
        width,
        undefined,
        bounds,
        group.isExpandable ? group.isExpanded : undefined,
      );
      i += group.end - modelColumn;
    }
    context.restore();
  }

  drawColumnHeader(
    context: CanvasRenderingContext2D,
    state: GridRenderState,
    columnText: string,
    columnX: Coordinate,
    columnWidth: number,
    style?: { backgroundColor?: string; textColor?: string; separatorColor?: string },
    bounds?: { minX?: number; maxX?: number },
    isExpanded?: boolean,
  ): void {
    if (columnWidth <= 0) {
      return;
    }
    const { metrics, theme } = state;
    const { headerHorizontalPadding: padding, columnHeaderHeight: height, treeDepthIndent } = theme;
    const {
      backgroundColor = theme.headerBackgroundColor,
      separatorColor = theme.headerSeparatorColor,
      textColor = theme.headerColor,
    } = style ?? {};
    const { minX = 0, maxX = metrics.width } = bounds ?? {};

    context.save();
    context.beginPath();
    context.rect(minX, 0, maxX - minX, height);
    context.clip();
    context.fillStyle = backgroundColor;
    context.fillRect(columnX, 0, columnWidth, height);
    context.strokeStyle = separatorColor;
    context.beginPath();
    if (columnX > 0) {
      context.moveTo(columnX + 0.5, 0);
      context.lineTo(columnX + 0.5, height);
    }
    context.moveTo(columnX + columnWidth + 0.5, 0);
    context.lineTo(columnX + columnWidth + 0.5, height);
    context.moveTo(columnX, height - 0.5);
    context.lineTo(columnX + columnWidth, height - 0.5);
    context.stroke();

    context.beginPath();
    context.rect(columnX, 0, columnWidth, height);
    context.clip();
    const markerWidth = isExpanded == null ? 0 : treeDepthIndent + padding;
    const text = this.textCellRenderer.getCachedTruncatedString(
      context,
      columnText,
      columnWidth - padding * 2 - markerWidth,
      metrics.fontWidthsLower.get(context.font),
      metrics.fontWidthsUpper.get(context.font),
    );
    // A wide group keeps its label in view while it scrolls, until the label reaches the group's right edge
    const contentWidth = markerWidth + this.getCachedHeaderWidth(context, text);
    const x = Math.max(
      columnX + padding,
      Math.min(minX + padding, columnX + columnWidth - padding - contentWidth),
    );
    if (isExpanded != null) {
      this.textCellRenderer.drawTreeMarker(
        context,
        state,
        x,
        0,
        { x1: 0, y1: 0, x2: treeDepthIndent, y2: height },
        theme.treeMarkerColor,
        isExpanded,
      );
    }
    context.fillStyle = textColor;
    context.textAlign = "left";
    context.fillText(text, x + markerWidth, height * 0.5);
    context.restore();
  }
}

/** Expands or collapses a column when its header group is clicked */
class PivotHeaderMouseHandler extends GridMouseHandler {
  constructor(
    private readonly model: PivotGridModel,
    private readonly toggleColumn: (column: number) => void,
  ) {
    super(100);
  }

  private groupAt({ row, column, columnHeaderDepth }: GridPoint, grid: Grid): PivotHeaderGroup | null {
    const modelColumn = column == null ? null : grid.getModelColumn(column);
    if (row != null || modelColumn == null) {
      return null;
    }
    const group = this.model.headerGroup(modelColumn, columnHeaderDepth ?? 0);
    return group?.isExpandable === true ? group : null;
  }

  onMove(point: GridPoint, grid: Grid): EventHandlerResult {
    if (this.groupAt(point, grid) == null) {
      this.cursor = null;
      return false;
    }
    this.cursor = "pointer";
    return { stopPropagation: false, preventDefault: false };
  }

  onClick(point: GridPoint, grid: Grid): EventHandlerResult {
    const group = this.groupAt(point, grid);
    if (group == null) {
      return false;
    }
    this.toggleColumn(group.start - 1);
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
    return [new PivotHeaderMouseHandler(model, toggleColumn)];
  }, [model, columns]);
  const renderer = useMemo(() => new PivotGridRenderer(), []);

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
      ...DEEPHAVEN_GRID_THEME,
      // Indent the accounts like the other grids, without lines between them
      treeLineColor: "transparent",
      treeDepthIndent: 14,
      autoSizeColumns: false,
      autoSizeRows: false,
      rowHeight: ROW_HEIGHT,
      columnWidth: COLUMN_WIDTH,
      columnHeaderHeight: HEADER_HEIGHT,
      rowHeaderWidth: 0,
      font: FONT,
      // The renderer works out where header groups start from the fixed column width
      allowColumnResize: false,
    }),
    [],
  );

  return (
    <div className={GRID_FRAME_CLASS} style={{ width: TABLE_WIDTH, height: TABLE_HEIGHT, position: "relative" }}>
      <Grid
        ref={gridRef}
        model={model}
        metricCalculator={metricCalculator}
        mouseHandlers={mouseHandlers}
        renderer={renderer}
        theme={theme}
      />
    </div>
  );
}

export default DeephavenPivotTable;
