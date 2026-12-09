import type { GridThemeType } from "@deephaven/grid";
import type { Theme } from "@glideapps/glide-data-grid";
import { createTheme, themeQuartz } from "ag-grid-community";

/**
 * AG Grid's default theme, quartz, which every grid on the scrolling and pivot pages copies, so they
 * look alike and draw the same things: a white background, a light grey header, a line under each
 * row and no stripes. The values are what quartz computes to, with 12px text and 6px padding.
 * Pages using it put GRID_FRAME_CLASS on the grid's container, for the border and the DOM grids' CSS.
 */
export const GRID_FONT_FAMILY =
  '"IBM Plex Sans", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Oxygen-Sans, Ubuntu, Cantarell, "Helvetica Neue", sans-serif';
export const GRID_FONT = `12px ${GRID_FONT_FAMILY}`;
export const GRID_HEADER_FONT = `500 12px ${GRID_FONT_FAMILY}`;

export const GRID_BACKGROUND = "#ffffff";
export const GRID_TEXT = "#181d1f";
export const GRID_HEADER_BACKGROUND = "#fafafa";
/** Lines between rows and around the grid: the text colour at 15% */
export const GRID_BORDER = "#dcdddd";
/** Quartz's row hover: its blue at 12% */
export const GRID_HOVER = "#e4f2fe";
/** A selected row under the mouse: quartz's blue at 20% */
export const GRID_SELECTED_HOVER = "#d3eafd";
export const GRID_PADDING = 6;

export const GRID_FRAME_CLASS = "quartz-like";
/** Also on AG Grid's container, which draws its own border */
export const AG_GRID_FRAME_CLASS = "ag-grid-frame";

/** Quartz itself, for AG Grid. The default padding cuts off the numbers in the narrower columns. */
export const AG_GRID_THEME = themeQuartz.withParams({ fontSize: 12, cellHorizontalPadding: GRID_PADDING });

/**
 * AG Grid's own styles without a look of their own, for the Doom and text pages, which colour every cell themselves:
 * the page's background, and no borders or padding.
 */
export const AG_GRID_UNSTYLED_THEME = createTheme().withParams({
  backgroundColor: "transparent",
  wrapperBorder: false,
  wrapperBorderRadius: 0,
  headerRowBorder: false,
  headerColumnResizeHandleColor: "transparent",
  rowBorder: false,
  cellHorizontalPadding: 0,
});

/** The theme for @deephaven/grid */
export const DEEPHAVEN_GRID_THEME: Partial<GridThemeType> = {
  font: GRID_FONT,
  headerFont: GRID_HEADER_FONT,
  backgroundColor: GRID_BACKGROUND,
  textColor: GRID_TEXT,
  headerBackgroundColor: GRID_HEADER_BACKGROUND,
  headerColor: GRID_TEXT,
  headerSeparatorColor: GRID_BORDER,
  rowBackgroundColors: GRID_BACKGROUND,
  gridRowColor: GRID_BORDER,
  // Quartz draws no lines between columns
  gridColumnColor: null,
  rowHoverBackgroundColor: GRID_HOVER,
  // Clicking an account to expand it selects the row, so hovering it uses this. The default is dark grey.
  selectedRowHoverBackgroundColor: GRID_SELECTED_HOVER,
  columnHoverBackgroundColor: null,
  selectedColumnHoverBackgroundColor: null,
  selectionOutlineCasingColor: GRID_BACKGROUND,
  // Quartz doesn't shade expanded rows, so use the one background at every depth, without shadows
  // where the depth changes. maxDepth only sets how many shades of the background there are.
  maxDepth: 1,
  shadowAlpha: 0,
  cellHorizontalPadding: GRID_PADDING,
  headerHorizontalPadding: GRID_PADDING,
  treeLineColor: GRID_BORDER,
  treeMarkerColor: GRID_TEXT,
  // The default is white, which disappears on the white background
  treeMarkerHoverColor: GRID_TEXT,
  scrollBarBackgroundColor: GRID_BACKGROUND,
  scrollBarCasingColor: GRID_BACKGROUND,
  scrollBarCornerColor: GRID_BACKGROUND,
  scrollBarColor: "#c1c1c1",
  scrollBarHoverColor: "#a8a8a8",
  // The pivot's account column floats on the left, like AG Grid's pinned column
  floatingRowBackgroundColors: GRID_BACKGROUND,
  floatingGridRowColor: GRID_BORDER,
  floatingGridColumnColor: null,
  floatingDividerOuterColor: GRID_BORDER,
  floatingDividerInnerColor: GRID_BORDER,
};

/** The theme for Glide Data Grid. Also pass verticalBorder={false}, since quartz has no column lines. */
export const GLIDE_GRID_THEME: Partial<Theme> = {
  fontFamily: GRID_FONT_FAMILY,
  baseFontStyle: "12px",
  headerFontStyle: "500 12px",
  bgCell: GRID_BACKGROUND,
  bgHeader: GRID_HEADER_BACKGROUND,
  bgHeaderHovered: "#f0f1f1",
  bgHeaderHasFocus: "#f0f1f1",
  textDark: GRID_TEXT,
  textHeader: GRID_TEXT,
  borderColor: GRID_BORDER,
  horizontalBorderColor: GRID_BORDER,
  cellHorizontalPadding: GRID_PADDING,
  accentColor: "#2196f3",
  accentLight: GRID_HOVER,
};
