import type { BaseType, Selection } from 'd3-selection';
import 'd3-transition';
import type { Margin, Size } from '../types/chart';

/**
 * Returns a single child element with the given class, creating it on first use.
 * Keeps each chart's SVG structure stable across redraws, so resizing never
 * produces duplicate elements. The first class name is the lookup key.
 */
export function ensure<K extends keyof SVGElementTagNameMap, G extends BaseType, D, P extends BaseType, PD>(
  parent: Selection<G, D, P, PD>,
  tag: K,
  className: string,
): Selection<SVGElementTagNameMap[K], null, G, D> {
  const key = className.split(' ')[0] ?? className;
  return parent
    .selectAll<SVGElementTagNameMap[K], null>(`${tag}.${key}`)
    .data([null])
    .join<SVGElementTagNameMap[K]>(tag)
    .attr('class', className);
}

/** Inner plot dimensions following the D3 margin convention. */
export function innerSize({ width, height }: Size, margin: Margin): Size {
  return {
    width: Math.max(0, width - margin.left - margin.right),
    height: Math.max(0, height - margin.top - margin.bottom),
  };
}

/** Replaces d3-axis presentation attributes with Tailwind classes. */
export function styleAxis<G extends BaseType, D, P extends BaseType, PD>(axis: Selection<G, D, P, PD>): void {
  axis.attr('font-size', null).attr('font-family', null);
  axis.select('.domain').attr('class', 'domain stroke-slate-300');
  axis.selectAll('.tick line').attr('class', 'stroke-slate-300');
  axis.selectAll('.tick text').attr('class', 'fill-slate-600 text-xs');
}

/** Number of ticks that comfortably fit along an axis of the given pixel length. */
export function tickCount(length: number, spacing: number, max = 10): number {
  return Math.max(2, Math.min(max, Math.floor(length / spacing)));
}

export function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}

/** Every interaction event a chart binds; used to unbind listeners on cleanup. */
export const INTERACTION_EVENTS = 'pointerenter pointermove pointerleave focus blur click keydown';
