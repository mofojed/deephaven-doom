import { ReactNode } from "react";
import { gridColor } from "./catalog";
import { Better, fastestFirst } from "./sort";

export type Link = { label: string; href: string };

/** A grid, as a row in a chart */
export type ChartGrid = { id: string; name: string; baseline?: boolean };

type ChartFrameProps = {
  title: string;
  /** e.g. "Higher is better" */
  note?: ReactNode;
  /** A picker that changes what the chart shows */
  controls?: ReactNode;
  sources: Link[];
  children: ReactNode;
};

/** A chart's title, and links to the code behind it */
function ChartFrame({ title, note, controls, sources, children }: ChartFrameProps) {
  return (
    <figure className="chart">
      <figcaption>
        <span className="chart-title">{title}</span>
        {note && <span className="chart-note">{note}</span>}
      </figcaption>
      {controls}
      {children}
      <p className="chart-sources">
        Source:{" "}
        {sources.map(({ label, href }, i) => (
          <span key={href + label}>
            {i > 0 && " · "}
            <a href={href}>{label}</a>
          </span>
        ))}
      </p>
    </figure>
  );
}

type ChartPickerProps = {
  label: string;
  options: { id: string; name: string }[];
  value: string;
  onChange: (id: string) => void;
};

/** Buttons that switch what a chart shows */
export function ChartPicker({ label, options, value, onChange }: ChartPickerProps) {
  return (
    <div className="chart-picker" role="group" aria-label={label}>
      {options.map(({ id, name }) => (
        <button key={id} type="button" aria-pressed={id === value} onClick={() => onChange(id)}>
          {name}
        </button>
      ))}
    </div>
  );
}

/** A grid's colour swatch, hatched grey for baselines */
function Swatch({ grid }: { grid: ChartGrid }) {
  return (
    <span
      className={`swatch ${grid.baseline ? "baseline" : ""}`}
      style={grid.baseline ? undefined : { background: gridColor(grid.id) }}
      aria-hidden
    />
  );
}

const fillStyle = (grid: ChartGrid) => (grid.baseline ? undefined : { background: gridColor(grid.id) });

export type BarRow = {
  grid: ChartGrid;
  value: number;
  /** The value as shown, e.g. "24.0 FPS" */
  label: string;
  /** More about the row, shown under its name */
  detail?: string;
  /** The detail is out of the ordinary, e.g. a page that draws fewer cells than the others */
  unusual?: boolean;
};

type Marker = { value: number; label: string };

type BarChartProps = {
  title: string;
  note?: string;
  controls?: ReactNode;
  rows: BarRow[];
  better: Better;
  /** The value at the end of the axis. Longer bars are cut off, and marked. Defaults to the largest value. */
  max?: number;
  /** A dashed line across the bars, e.g. the length of a frame at 60 FPS */
  marker?: Marker;
  selected?: string;
  onSelect?: (id: string) => void;
  sources: Link[];
};

/** A horizontal bar for each grid, for one measure, fastest first */
export function BarChart({ title, note, controls, rows, better, max, marker, selected, onSelect, sources }: BarChartProps) {
  const end = max ?? Math.max(...rows.map(({ value }) => value));
  const percent = (value: number) => `${Math.min(100, (value / end) * 100)}%`;
  const cut = rows.some(({ value }) => value > end);
  return (
    <ChartFrame title={title} note={note} controls={controls} sources={sources}>
      <div className="bars-area">
      <ul className="bars">
        {fastestFirst(rows, ({ value }) => value, better).map(({ grid, value, label, detail, unusual }) => (
          <li key={grid.id}>
            <button
              type="button"
              className={`bar bar-layout ${grid.id === selected ? "selected" : ""} ${grid.baseline ? "baseline" : ""}`}
              onClick={() => onSelect?.(grid.id)}
              title={`${grid.name}: ${label}. Click to run it in the demo.`}
            >
              <span className="bar-name">
                {grid.name}
                {detail && <small className={unusual ? "unusual" : undefined}>{unusual ? `⚠ ${detail}` : detail}</small>}
              </span>
              <span className="bar-track">
                <span className={`bar-fill ${value > end ? "cut" : ""}`} style={{ width: percent(value), ...fillStyle(grid) }} />
              </span>
              <span className="bar-value">{label}</span>
            </button>
          </li>
        ))}
      </ul>
      {marker && (
        // One line down all the bars, in the same columns as them, with its label at the bottom
        <div className="bar-layout marker-overlay" aria-hidden>
          <span className="marker-column">
            <span className="marker-line" style={{ left: percent(marker.value) }} />
          </span>
        </div>
      )}
      </div>
      {marker && (
        <div className="bar-layout marker-label-row">
          <span className="marker-column">
            <span className="marker-label" style={{ left: percent(marker.value) }}>
              {marker.label}
            </span>
          </span>
        </div>
      )}
      {cut && (
        <p className="chart-key">
          {cut && (
            <span>
              <span className="chart-key-cut" /> Too long to fit, cut off
            </span>
          )}
        </p>
      )}
    </ChartFrame>
  );
}

export type BarTableColumn<T> = {
  label: string;
  /** e.g. "should be 10" */
  hint?: string;
  value: (result: T) => number;
  format: (result: T) => string;
  /** Draw a bar for the value, scaled to the column's largest */
  bar?: boolean;
  /** Whether the value is what it should be. Right values get a tick, and others a warning. */
  right?: (result: T) => boolean;
};

type BarTableProps<T> = {
  title: string;
  note?: string;
  rows: { grid: ChartGrid; result: T }[];
  columns: BarTableColumn<T>[];
  selected?: string;
  onSelect?: (id: string) => void;
  sources: Link[];
};

/** A row per grid, with a column per measure, some drawn as bars */
export function BarTable<T>({ title, note, rows, columns, selected, onSelect, sources }: BarTableProps<T>) {
  const maxes = columns.map((column) => Math.max(...rows.map(({ result }) => column.value(result))));
  return (
    <ChartFrame title={title} note={note} sources={sources}>
      <div className="table-scroll">
        <table className="bar-table">
          <thead>
            <tr>
              <td />
              {columns.map(({ label, hint }) => (
                <th key={label} scope="col">
                  {label}
                  {hint && <small>{hint}</small>}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map(({ grid, result }) => (
              <tr
                key={grid.id}
                className={grid.id === selected ? "selected" : undefined}
                onClick={() => onSelect?.(grid.id)}
                title={`Click to run ${grid.name} in the demo`}
              >
                <th scope="row">
                  <Swatch grid={grid} />
                  {grid.name}
                </th>
                {columns.map((column, i) => {
                  const right = column.right?.(result);
                  return (
                    <td key={column.label} className={column.bar ? "with-bar" : undefined}>
                      {column.bar && (
                        <span className="cell-bar">
                          <span
                            className={`bar-fill ${grid.baseline ? "baseline" : ""}`}
                            style={{ width: `${(column.value(result) / maxes[i]) * 100}%`, ...fillStyle(grid) }}
                          />
                        </span>
                      )}
                      <span className={right === undefined ? undefined : right ? "right" : "unusual"}>
                        {right === true && "✓ "}
                        {right === false && "⚠ "}
                        {column.format(result)}
                      </span>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </ChartFrame>
  );
}

type TableProps = { caption: string; head: string[]; rows: { id: string; cells: ReactNode[] }[] };

/** Every number for a set of charts, in a table */
export function Table({ caption, head, rows }: TableProps) {
  return (
    <details className="numbers">
      <summary>{caption}</summary>
      <div className="table-scroll">
        <table>
          <thead>
            <tr>
              {head.map((h, i) => (
                <th key={i} scope="col">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map(({ id, cells }) => (
              <tr key={id}>
                {cells.map((cell, i) =>
                  i === 0 ? (
                    <th key={i} scope="row">
                      {cell}
                    </th>
                  ) : (
                    <td key={i}>{cell}</td>
                  ),
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </details>
  );
}
