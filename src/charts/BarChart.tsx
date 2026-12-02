import { max } from 'd3-array';
import { axisBottom, axisLeft } from 'd3-axis';
import { easeCubicOut } from 'd3-ease';
import { scaleBand, scaleLinear } from 'd3-scale';
import { select } from 'd3-selection';
import { memo, useEffect, useRef, useState } from 'react';
import { ChartTooltip } from '../components/ChartTooltip';
import { useElementSize } from '../hooks/useElementSize';
import { usePrefersReducedMotion } from '../hooks/usePrefersReducedMotion';
import type { Margin, TooltipState } from '../types/chart';
import type { CategorySales } from '../types/data';
import { ensure, innerSize, INTERACTION_EVENTS, styleAxis, tickCount } from '../utils/d3';
import { formatCount } from '../utils/format';

export interface BarChartProps {
  data: readonly CategorySales[];
  labelledBy: string;
  describedBy: string;
  xLabel?: string;
  yLabel?: string;
}

/** Bands narrower than this get rotated category labels so they don't overlap. */
const MIN_BAND_FOR_HORIZONTAL_LABELS = 64;
const ENTRANCE_DURATION_MS = 700;
const ENTRANCE_STAGGER_MS = 40;
const categoryKey = (d: CategorySales): string => d.category;

function BarChartComponent({
  data,
  labelledBy,
  describedBy,
  xLabel = 'Product category',
  yLabel = 'Units sold',
}: BarChartProps) {
  const [containerRef, size] = useElementSize<HTMLDivElement>();
  const svgRef = useRef<SVGSVGElement>(null);
  const [tooltip, setTooltip] = useState<TooltipState | null>(null);
  const reducedMotion = usePrefersReducedMotion();
  /** The entrance animation runs only once, on the first completed draw. */
  const hasAnimated = useRef(false);

  useEffect(() => {
    const svgElement = svgRef.current;
    if (!svgElement || size.width === 0 || size.height === 0) return;

    // Decide label orientation first: it determines the bottom margin.
    const approxBand = ((size.width - 64 - 16) / Math.max(1, data.length)) * 0.75;
    const rotateLabels = approxBand < MIN_BAND_FOR_HORIZONTAL_LABELS;
    const margin: Margin = { top: 24, right: 16, bottom: rotateLabels ? 96 : 56, left: 64 };
    const inner = innerSize(size, margin);

    const x = scaleBand<string>()
      .domain(data.map(categoryKey))
      .range([0, inner.width])
      .padding(0.25);
    const y = scaleLinear()
      .domain([0, max(data, (d) => d.sales) ?? 0])
      .nice()
      .range([inner.height, 0]);
    const yTicks = tickCount(inner.height, 40, 8);

    const svg = select(svgElement);
    const plot = ensure(svg, 'g', 'plot').attr('transform', `translate(${margin.left},${margin.top})`);

    ensure(plot, 'g', 'grid')
      .call(
        axisLeft(y)
          .ticks(yTicks)
          .tickSize(-inner.width)
          .tickFormat(() => ''),
      )
      .call((g) => g.select('.domain').remove())
      .call((g) => g.selectAll('.tick line').attr('class', 'stroke-slate-200'));

    const xAxis = ensure(plot, 'g', 'x-axis')
      .attr('transform', `translate(0,${inner.height})`)
      .call(axisBottom(x).tickSizeOuter(0))
      .call(styleAxis);
    xAxis
      .selectAll<SVGTextElement, string>('.tick text')
      .attr('text-anchor', rotateLabels ? 'end' : 'middle')
      .attr('transform', rotateLabels ? 'translate(-4,4) rotate(-45)' : null);

    ensure(plot, 'g', 'y-axis')
      .call(
        axisLeft(y)
          .ticks(yTicks)
          .tickFormat((d) => formatCount(Number(d))),
      )
      .call(styleAxis);

    ensure(plot, 'text', 'x-label fill-slate-700 text-sm')
      .attr('x', inner.width / 2)
      .attr('y', inner.height + margin.bottom - 10)
      .attr('text-anchor', 'middle')
      .text(xLabel);

    ensure(plot, 'text', 'y-label fill-slate-700 text-sm')
      .attr('transform', `translate(${-margin.left + 16},${inner.height / 2}) rotate(-90)`)
      .attr('text-anchor', 'middle')
      .text(yLabel);

    const bars = ensure(plot, 'g', 'bars')
      .selectAll<SVGRectElement, CategorySales>('rect')
      .data(data, categoryKey)
      .join('rect')
      .attr('class', 'cursor-pointer fill-indigo-500 outline-none')
      .attr('x', (d) => x(d.category) ?? 0)
      .attr('width', x.bandwidth())
      .attr('rx', 3)
      .attr('tabindex', 0)
      .attr('role', 'img')
      .attr('aria-label', (d) => `${d.category}: ${formatCount(d.sales)} units sold`);

    const valueLabels = ensure(plot, 'g', 'value-labels')
      .selectAll<SVGTextElement, CategorySales>('text')
      .data(data, categoryKey)
      .join('text')
      .attr('class', 'pointer-events-none fill-slate-700 text-xs font-medium')
      .attr('aria-hidden', 'true')
      .attr('x', (d) => (x(d.category) ?? 0) + x.bandwidth() / 2)
      .attr('text-anchor', 'middle')
      .text((d) => formatCount(d.sales));

    const finalY = (d: CategorySales) => y(d.sales);
    const finalHeight = (d: CategorySales) => inner.height - y(d.sales);
    const labelY = (d: CategorySales) => y(d.sales) - 6;

    if (!hasAnimated.current && !reducedMotion) {
      bars
        .attr('y', inner.height)
        .attr('height', 0)
        .transition()
        .duration(ENTRANCE_DURATION_MS)
        .delay((_d, i) => i * ENTRANCE_STAGGER_MS)
        .ease(easeCubicOut)
        .attr('y', finalY)
        .attr('height', finalHeight)
        .on('end', () => {
          hasAnimated.current = true;
        });
      valueLabels
        .attr('y', inner.height - 6)
        .attr('opacity', 0)
        .transition()
        .duration(ENTRANCE_DURATION_MS)
        .delay((_d, i) => i * ENTRANCE_STAGGER_MS)
        .ease(easeCubicOut)
        .attr('y', labelY)
        .attr('opacity', 1);
    } else {
      hasAnimated.current = true;
      bars.interrupt().attr('y', finalY).attr('height', finalHeight);
      valueLabels.interrupt().attr('y', labelY).attr('opacity', 1);
    }

    const activate = (active: CategorySales) => {
      bars
        .classed('fill-indigo-500', (d) => d !== active)
        .classed('fill-indigo-800', (d) => d === active)
        .attr('opacity', (d) => (d === active ? 1 : 0.55));
      valueLabels.classed('font-bold', (d) => d === active).classed('font-medium', (d) => d !== active);
      setTooltip({
        x: margin.left + (x(active.category) ?? 0) + x.bandwidth() / 2,
        y: margin.top + y(active.sales) - 18,
        title: active.category,
        rows: [{ label: 'Units sold', value: formatCount(active.sales) }],
      });
    };

    const deactivate = () => {
      bars.classed('fill-indigo-500', true).classed('fill-indigo-800', false).attr('opacity', 1);
      valueLabels.classed('font-bold', false).classed('font-medium', true);
      setTooltip(null);
    };

    bars.on('pointerenter focus', (_event: Event, d) => activate(d)).on('pointerleave blur', deactivate);

    return () => {
      bars.on(INTERACTION_EVENTS, null);
      svg.selectAll('*').interrupt();
    };
  }, [data, size, reducedMotion, xLabel, yLabel]);

  return (
    <div ref={containerRef} className="relative h-80 w-full sm:h-96">
      <svg
        ref={svgRef}
        width={size.width}
        height={size.height}
        aria-labelledby={labelledBy}
        aria-describedby={describedBy}
        role="group"
        className="block overflow-visible"
      />
      <ChartTooltip tooltip={tooltip} containerWidth={size.width} />
    </div>
  );
}

export const BarChart = memo(BarChartComponent);
