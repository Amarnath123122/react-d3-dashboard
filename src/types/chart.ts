export interface Margin {
  top: number;
  right: number;
  bottom: number;
  left: number;
}

export interface Size {
  width: number;
  height: number;
}

export interface TooltipRow {
  label: string;
  value: string;
}

/** Tooltip content and its anchor point, in pixels relative to the chart container. */
export interface TooltipState {
  x: number;
  y: number;
  title: string;
  rows: TooltipRow[];
}

export interface LegendItem {
  key: string;
  label: string;
  color: string;
  /** Optional SVG path (centred on 0,0) drawn instead of a square swatch. */
  symbolPath?: string;
  detail?: string;
}

export interface DataTableModel {
  caption: string;
  columns: string[];
  rows: string[][];
}
