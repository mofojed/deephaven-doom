import { ComponentType } from "react";
import AgGridTextGrid from "./AgGridTextGrid";
import CanvasTextGrid from "./CanvasTextGrid";
import DeephavenTextGrid from "./DeephavenTextGrid";
import GlideTextGrid from "./GlideTextGrid";
import NoTextGrid from "./NoTextGrid";
import RegularTableTextGrid from "./RegularTableTextGrid";
import { TextGridProps } from "./TextGridProps";

export type TextGrid = {
  id: string;
  name: string;
  component: ComponentType<TextGridProps>;
};

export const GRIDS: TextGrid[] = [
  { id: "deephaven", name: "@deephaven/grid", component: DeephavenTextGrid },
  { id: "ag-grid", name: "AG Grid", component: AgGridTextGrid },
  { id: "glide-grid", name: "Glide Data Grid", component: GlideTextGrid },
  { id: "regular-table", name: "regular-table", component: RegularTableTextGrid },
  { id: "canvas", name: "Canvas, fillText (baseline)", component: CanvasTextGrid },
  { id: "none", name: "No grid (demo only)", component: NoTextGrid },
];
