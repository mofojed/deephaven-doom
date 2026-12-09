/** The rows AG Grid has drawn, which include buffer rows out of view, but not rows pinned to the top or bottom */
export const AG_GRID_ROWS = ".ag-grid-scrolling-container .ag-row";
/** The cells in a row that scroll sideways, leaving out the columns pinned to the left or right */
export const AG_GRID_SCROLLING_CELLS = ".ag-grid-scrolling-cells .ag-cell";

/**
 * Where AG Grid shows its rows on screen. The grid scrolls one viewport both ways, with the header stuck to its top
 * and columns pinned on the left stuck to its left, and draws its own scroll bars over the bottom and right.
 */
export function agGridBodyRect(container: HTMLElement): { top: number; bottom: number; left: number; right: number } | null {
  const viewport = container.querySelector(".ag-grid-viewport")?.getBoundingClientRect();
  const header = container.querySelector(".ag-header")?.getBoundingClientRect();
  if (viewport == null || header == null) {
    return null;
  }
  const pinned = container.querySelector(".ag-header .ag-grid-pinned-left-cells")?.getBoundingClientRect();
  const horizontalScroll = container.querySelector(".ag-body-horizontal-scroll")?.getBoundingClientRect();
  const verticalScroll = container.querySelector(".ag-body-vertical-scroll")?.getBoundingClientRect();
  return {
    top: header.bottom,
    bottom: horizontalScroll?.height ? horizontalScroll.top : viewport.bottom,
    left: pinned?.width ? pinned.right : viewport.left,
    right: verticalScroll?.width ? verticalScroll.left : viewport.right,
  };
}
