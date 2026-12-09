/** Rows in the table by default: a billion */
export const DEFAULT_ROW_COUNT = 1_000_000_000;
export const ROW_HEIGHT = 20;
export const HEADER_HEIGHT = 24;
export const TABLE_HEIGHT = 900;
export { GRID_FONT as FONT } from "../grid-theme";

export type BigTableColumn = {
  name: string;
  width: number;
  align: "left" | "right";
};

export const COLUMNS: BigTableColumn[] = [
  { name: "Row", width: 100, align: "right" },
  { name: "Order ID", width: 110, align: "left" },
  { name: "Time", width: 100, align: "left" },
  { name: "Symbol", width: 70, align: "left" },
  { name: "Side", width: 50, align: "left" },
  { name: "Qty", width: 80, align: "right" },
  { name: "Price", width: 90, align: "right" },
  { name: "Notional", width: 120, align: "right" },
  { name: "Bid", width: 80, align: "right" },
  { name: "Ask", width: 80, align: "right" },
  { name: "Venue", width: 70, align: "left" },
  { name: "Trader", width: 110, align: "left" },
  { name: "Status", width: 90, align: "left" },
  { name: "Latency µs", width: 90, align: "right" },
];

export const TABLE_WIDTH = COLUMNS.reduce((sum, { width }) => sum + width, 0);

const SYMBOLS = ["UAC", "DHVN", "IMP", "CACO", "BFG", "ROCK", "PLSM", "CYBR", "SPDR", "MARS", "DEIM", "PHOB"];
const VENUES = ["NYSE", "NSDQ", "ARCA", "BATS", "IEX", "EDGX"];
const TRADERS = ["doomguy", "flynn", "kane", "betruger", "samuel", "hayden", "olivia", "vega"];
const STATUSES = ["FILLED", "PARTIAL", "NEW", "CANCELLED", "REJECTED"];

/** A well mixed 32-bit hash of a row and column, so every cell gets stable pseudo-random data */
function hash(row: number, column: number): number {
  let h = Math.imul(row ^ 0x9e3779b9, 0x85ebca6b) ^ Math.imul(column + 1, 0xc2b2ae35);
  h ^= h >>> 16;
  h = Math.imul(h, 0x7feb352d);
  h ^= h >>> 15;
  h = Math.imul(h, 0x846ca68b);
  h ^= h >>> 16;
  return h >>> 0;
}

function withCommas(value: number): string {
  const text = `${Math.floor(value)}`;
  let result = "";
  for (let i = 0; i < text.length; i += 1) {
    if (i > 0 && (text.length - i) % 3 === 0) {
      result += ",";
    }
    result += text[i];
  }
  return result;
}

function pad(value: number, length: number): string {
  return `${value}`.padStart(length, "0");
}

function quantity(row: number): number {
  return ((hash(row, 5) % 500) + 1) * 100;
}

function price(row: number): number {
  const symbol = hash(row, 3) % SYMBOLS.length;
  return 20 + symbol * 37 + (hash(row, 6) % 10000) / 100;
}

/** The text of a cell. Computed from the row and column, so any of a billion rows is as quick to get as any other. */
export function cellText(row: number, column: number): string {
  switch (column) {
    case 0:
      return withCommas(row);
    case 1:
      return hash(row, 1).toString(16).toUpperCase().padStart(8, "0") + pad(row % 10000, 4);
    case 2: {
      const ms = (row * 37) % 86_400_000;
      const hours = pad(Math.floor(ms / 3_600_000), 2);
      const minutes = pad(Math.floor(ms / 60_000) % 60, 2);
      const seconds = pad(Math.floor(ms / 1000) % 60, 2);
      return `${hours}:${minutes}:${seconds}.${pad(ms % 1000, 3)}`;
    }
    case 3:
      return SYMBOLS[hash(row, 3) % SYMBOLS.length];
    case 4:
      return hash(row, 4) % 2 === 0 ? "BUY" : "SELL";
    case 5:
      return withCommas(quantity(row));
    case 6:
      return price(row).toFixed(2);
    case 7:
      return withCommas(price(row) * quantity(row));
    case 8:
      return (price(row) - 0.01 - (hash(row, 8) % 5) / 100).toFixed(2);
    case 9:
      return (price(row) + 0.01 + (hash(row, 9) % 5) / 100).toFixed(2);
    case 10:
      return VENUES[hash(row, 10) % VENUES.length];
    case 11:
      return TRADERS[hash(row, 11) % TRADERS.length];
    case 12:
      return STATUSES[hash(row, 12) % STATUSES.length];
    case 13:
      return ((hash(row, 13) % 50000) / 10).toFixed(1);
    default:
      return "";
  }
}

/** How the benchmark drives a table: jump to a row, and find out which rows are showing */
export type BigTableController = {
  scrollToRow(row: number): void;
  /** The first and last rows the grid is showing, or null if it hasn't drawn any yet */
  visibleRows(): { top: number; bottom: number } | null;
};

export type BigTableProps = {
  rowCount: number;
  setController: (controller: BigTableController | null) => void;
};
