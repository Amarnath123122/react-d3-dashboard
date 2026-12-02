import { sum } from 'd3-array';
import { scaleOrdinal } from 'd3-scale';
import { select } from 'd3-selection';
import { arc, pie, type PieArcDatum } from 'd3-shape';
import { memo, useEffect, useMemo, useRef, useState } from 'react';
import { ChartTooltip } from '../components/ChartTooltip';
import { Legend } from '../components/Legend';
import { useElementSize } from '../hooks/useElementSize';
import type { LegendItem, Margin, TooltipState } from '../types/chart';
import type { TrafficSource } from '../types/data';
import { ensure, innerSize, INTERACTION_EVENTS } from '../utils/d3';
import { formatCount, formatPercent } from '../utils/format';
import { CATEGORICAL_PALETTE } from '../utils/palette';

export interface DonutChartProps {
  data: readonly TrafficSource[];
  labelledBy: string;
  describedBy: string;
  /** Unit shown after raw values in the tooltip and centre label. */
  valueLabel?: string;
}

/** Room around the ring for the hovered segment to grow into. */
const MARGIN: Margin = { top: 12, right: 12, bottom: 12, left: 12 };
const HOVER_GROWTH = 8;
const INNER_RADIUS_RATIO = 0.58;
/** Segments narrower than this (radians) are too small for an in-segment label. */
const MIN_LABEL_ANGLE = 0.3;
const sliceKey = (d: PieArcDatum<TrafficSource>): string => d.data.category;

function DonutChartComponent({ data, labelledBy, describedBy, valueLabel = 'Share points' }: DonutChartProps) {
  const [containerRef, size] = useElementSize<HTMLDivElement>();
  const svgRef = useRef<SVGSVGElement>(null);
  const [tooltip, setTooltip] = useState<TooltipState | null>(null);

  const total = useMemo(() => sum(data, (d) => d.value), [data]);
  const color = useMemo(
    () =>
      scaleOrdinal<string, string>()
        .domain(data.map((d) => d.category))
        .range(CATEGORICAL_PALETTE),
    [data],
  );
  const legendItems = useMemo<LegendItem[]>(
    () =>
      data.map((d) => ({
        key: d.category,
        label: d.category,
        color: color(d.category),
        detail: formatPercent(total > 0 ? d.value / total : 0),
      })),
    [data, color, total],
  );

  useEffect(() => {
    const svgElement = svgRef.current;
    if (!svgElement || size.width === 0 || size.height === 0) return;

    const inner = innerSize(size, MARGIN);
    const outerRadius = Math.max(0, Math.min(inner.width, inner.height) / 2 - HOVER_GROWTH);
    const innerRadius = outerRadius * INNER_RADIUS_RATIO;
    const share = (value: number) => (total > 0 ? value / total : 0);

    const pieLayout = pie<TrafficSource>()
      .value((d) => d.value)
      .sort(null);
    const arcs = pieLayout([...data]);
    const arcPath = arc<PieArcDatum<TrafficSource>>()
      .innerRadius(innerRadius)
      .outerRadius(outerRadius)
      .padAngle(0.01)
      .cornerRadius(2);
    const hoverArcPath = arc<PieArcDatum<TrafficSource>>()
      .innerRadius(innerRadius)
      .outerRadius(outerRadius + HOVER_GROWTH)
      .padAngle(0.01)
      .cornerRadius(2);
    const labelArc = arc<PieArcDatum<TrafficSource>>()
      .innerRadius((innerRadius + outerRadius) / 2)
      .outerRadius((innerRadius + outerRadius) / 2);

    const centreX = MARGIN.left + inner.width / 2;
    const centreY = MARGIN.top + inner.height / 2;

    const svg = select(svgElement);
    const plot = ensure(svg, 'g', 'plot').attr('transform', `translate(${centreX},${centreY})`);

    const segments = ensure(plot, 'g', 'segments')
      .selectAll<SVGPathElement, PieArcDatum<TrafficSource>>('path')
      .data(arcs, sliceKey)
      .join('path')
      .attr('class', 'cursor-pointer stroke-white outline-none')
      .attr('stroke-width', 1.5)
      .attr('fill', (d) => color(d.data.category))
      .attr('d', arcPath)
      .attr('tabindex', 0)
      .attr('role', 'img')
      .attr(
        'aria-label',
        (d) => `${d.data.category}: ${formatCount(d.data.value)} ${valueLabel}, ${formatPercent(share(d.data.value))}`,
      );

    ensure(plot, 'g', 'segment-labels')
      .selectAll<SVGTextElement, PieArcDatum<TrafficSource>>('text')
      .data(
        arcs.filter((d) => d.endAngle - d.startAngle >= MIN_LABEL_ANGLE),
        sliceKey,
      )
      .join('text')
      .attr('class', 'pointer-events-none fill-white text-xs font-semibold')
      .attr('aria-hidden', 'true')
      .attr('transform', (d) => `translate(${labelArc.centroid(d).join(',')})`)
      .attr('text-anchor', 'middle')
      .attr('dominant-baseline', 'central')
      .text((d) => formatPercent(share(d.data.value)));

    const centre = ensure(plot, 'g', 'centre').attr('aria-hidden', 'true');
    ensure(centre, 'text', 'centre-value fill-slate-900 text-2xl font-semibold')
      .attr('text-anchor', 'middle')
      .attr('y', -2)
      .text(formatCount(total));
    ensure(centre, 'text', 'centre-label fill-slate-500 text-xs')
      .attr('text-anchor', 'middle')
      .attr('y', 18)
      .text(valueLabel);

    const activate = (active: PieArcDatum<TrafficSource>) => {
      segments
        .attr('d', (d) => (d === active ? hoverArcPath(d) : arcPath(d)))
        .attr('opacity', (d) => (d === active ? 1 : 0.6));
      const [cx, cy] = hoverArcPath.centroid(active);
      setTooltip({
        x: centreX + cx,
        y: centreY + cy - 8,
        title: active.data.category,
        rows: [
          { label: valueLabel, value: formatCount(active.data.value) },
          { label: 'Percentage', value: formatPercent(share(active.data.value)) },
        ],
      });
    };

    const deactivate = () => {
      segments.attr('d', arcPath).attr('opacity', 1);
      setTooltip(null);
    };

    segments.on('pointerenter focus', (_event: Event, d) => activate(d)).on('pointerleave blur', deactivate);

    return () => {
      segments.on(INTERACTION_EVENTS, null);
      svg.selectAll('*').interrupt();
    };
  }, [data, size, color, total, valueLabel]);

  return (
    <>
      <div ref={containerRef} className="relative h-64 w-full sm:h-72">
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
      <Legend label="Traffic sources" items={legendItems} />
    </>
  );
}

export const DonutChart = memo(DonutChartComponent);
