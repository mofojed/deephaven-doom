import type { RegularTableElement } from "regular-table";

/**
 * Scrolls a regular-table to show a cell at the top left. scrollToCell() scrolls down the row's height in pixels, but
 * a table taller than the browser allows gets a shorter scroll area, which regular-table maps onto the rows in
 * proportion, so scrollToCell() sends rows past the first few hundred thousand to the end. Then this moves the scroll
 * bar in proportion instead, the way regular-table maps it back to rows.
 */
export function scrollRegularTableToCell(
  table: RegularTableElement,
  column: number,
  row: number,
  { rowCount, rowHeight, visibleRows }: { rowCount: number; rowHeight: number; visibleRows: number },
): void {
  // scrollToCell() sets the scroll position before it waits to draw, so it can be replaced here
  void table.scrollToCell(column, row);
  if (table.scrollHeight < rowCount * rowHeight) {
    const maxScrollTop = table.scrollHeight - table.clientHeight;
    table.scrollTop = Math.ceil((row / Math.max(1, rowCount - visibleRows)) * maxScrollTop);
  }
}
