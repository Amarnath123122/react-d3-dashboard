import { bisector, extent, max } from 'd3-array';
import { axisBottom, axisLeft } from 'd3-axis';
import { scaleLinear, scaleTime } from 'd3-scale';
import { pointer, select } from 'd3-selection';
import { curveMonotoneX, line } from 'd3-shape';
import { memo, useEffect, useRef, useState } from 'react';
import { ChartTooltip } from '../components/ChartTooltip';
import { useElementSize } from '../hooks/useElementSize';
import type { Margin, TooltipState } from '../types/chart';
import type { RevenuePoint } from '../types/data';
import { ensure, innerSize, INTERACTION_EVENTS, styleAxis, tickCount } from '../utils/d3';
import { formatMonthLong, formatMonthShort, formatThousandsUsd } from '../utils/format';

export interface LineChartProps {
  data: readonly RevenuePoint[];
  /** id of the element that names the chart. */
  labelledBy: string;
  /** id of the element that describes the chart. */
  describedBy: string;
  xLabel?: string;
  yLabel?: string;
}

const MARGIN: Margin = { top: 20, right: 24, bottom: 52, left: 64 };
const POINT_RADIUS = 4;
const ACTIVE_RADIUS = 7;
const dateKey = (d: RevenuePoint): string => d.date.toISOString();
const bisectDate = bisector<RevenuePoint, Date>((d) => d.date);

function LineChartComponent({
  data,
  labelledBy,
  describedBy,
  xLabel = 'Month (2025)',
  yLabel = 'Revenue (USD thousands)',
}: LineChartProps) {
  const [containerRef, size] = useElementSize<HTMLDivElement>();
  const svgRef = useRef<SVGSVGElement>(null);
  const [tooltip, setTooltip] = useState<TooltipState | null>(null);

  useEffect(() => {
    const svgElement = svgRef.current;
    const [firstDate, lastDate] = extent(data, (d) => d.date);
    if (!svgElement || size.width === 0 || size.height === 0 || !firstDate || !lastDate) return;

    const inner = innerSize(size, MARGIN);
    const x = scaleTime().domain([firstDate, lastDate]).range([0, inner.width]);
    const y = scaleLinear()
      .domain([0, max(data, (d) => d.revenue) ?? 0])
      .nice()
      .range([inner.height, 0]);
    const yTicks = tickCount(inner.height, 40, 8);

    const svg = select(svgElement);
    const plot = ensure(svg, 'g', 'plot').attr('transform', `translate(${MARGIN.left},${MARGIN.top})`);

    // Horizontal gridlines.
    ensure(plot, 'g', 'grid')
      .call(
        axisLeft(y)
          .ticks(yTicks)
          .tickSize(-inner.width)
          .tickFormat(() => ''),
      )
      .call((g) => g.select('.domain').remove())
      .call((g) => g.selectAll('.tick line').attr('class', 'stroke-slate-200'));

    ensure(plot, 'g', 'x-axis')
      .attr('transform', `translate(0,${inner.height})`)
      .call(
        axisBottom(x)
          .ticks(tickCount(inner.width, 64, data.length))
          .tickFormat((d) => (d instanceof Date ? formatMonthShort(d) : '')),
      )
      .call(styleAxis);

    ensure(plot, 'g', 'y-axis')
      .call(
        axisLeft(y)
          .ticks(yTicks)
          .tickFormat((d) => formatThousandsUsd(Number(d))),
      )
      .call(styleAxis);

    ensure(plot, 'text', 'x-label fill-slate-700 text-sm')
      .attr('x', inner.width / 2)
      .attr('y', inner.height + 42)
      .attr('text-anchor', 'middle')
      .text(xLabel);

    ensure(plot, 'text', 'y-label fill-slate-700 text-sm')
      .attr('transform', `translate(${-MARGIN.left + 16},${inner.height / 2}) rotate(-90)`)
      .attr('text-anchor', 'middle')
      .text(yLabel);

    const lineGenerator = line<RevenuePoint>()
      .x((d) => x(d.date))
      .y((d) => y(d.revenue))
      .curve(curveMonotoneX);

    ensure(plot, 'path', 'line fill-none stroke-sky-600')
      .datum(data)
      .attr('stroke-width', 2.5)
      .attr('stroke-linejoin', 'round')
      .attr('d', (d) => lineGenerator([...d]));

    const guide = ensure(plot, 'line', 'guide stroke-slate-400')
      .attr('y1', 0)
      .attr('y2', inner.height)
      .attr('stroke-dasharray', '4 4')
      .attr('opacity', 0);

    // Transparent capture area: hovering anywhere snaps to the nearest month.
    const overlay = ensure(plot, 'rect', 'overlay fill-transparent')
      .attr('width', inner.width)
      .attr('height', inner.height);

    const points = ensure(plot, 'g', 'points')
      .selectAll<SVGCircleElement, RevenuePoint>('circle')
      .data(data, dateKey)
      .join('circle')
      .attr('class', 'cursor-pointer fill-white stroke-sky-600 outline-none')
      .attr('stroke-width', 2)
      .attr('cx', (d) => x(d.date))
      .attr('cy', (d) => y(d.revenue))
      .attr('r', POINT_RADIUS)
      .attr('tabindex', 0)
      .attr('role', 'img')
      .attr('aria-label', (d) => `${formatMonthLong(d.date)}: ${formatThousandsUsd(d.revenue)} revenue`);

    const activate = (active: RevenuePoint) => {
      points
        .attr('r', (d) => (d === active ? ACTIVE_RADIUS : POINT_RADIUS))
        .classed('fill-white', (d) => d !== active)
        .classed('fill-sky-600', (d) => d === active);
      guide.attr('x1', x(active.date)).attr('x2', x(active.date)).attr('opacity', 1);
      setTooltip({
        x: MARGIN.left + x(active.date),
        y: MARGIN.top + y(active.revenue),
        title: formatMonthLong(active.date),
        rows: [{ label: 'Revenue', value: formatThousandsUsd(active.revenue) }],
      });
    };

    const deactivate = () => {
      points.attr('r', POINT_RADIUS).classed('fill-white', true).classed('fill-sky-600', false);
      guide.attr('opacity', 0);
      setTooltip(null);
    };

    overlay
      .on('pointermove', (event: PointerEvent) => {
        const [pointerX] = pointer(event);
        const nearest = data[bisectDate.center(data, x.invert(pointerX))];
        if (nearest) activate(nearest);
      })
      .on('pointerleave', deactivate);

    points
      .on('pointerenter focus', (_event: Event, d) => activate(d))
      .on('pointerleave blur', deactivate);

    return () => {
      overlay.on(INTERACTION_EVENTS, null);
      points.on(INTERACTION_EVENTS, null);
      svg.selectAll('*').interrupt();
    };
  }, [data, size, xLabel, yLabel]);

  return (
    <div ref={containerRef} className="relative h-72 w-full sm:h-80">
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

export const LineChart = memo(LineChartComponent);
