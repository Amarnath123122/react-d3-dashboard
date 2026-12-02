import { max } from 'd3-array';
import { axisBottom, axisLeft } from 'd3-axis';
import { scaleLinear, scaleOrdinal } from 'd3-scale';
import { select } from 'd3-selection';
import { symbol, symbolCircle, symbolDiamond, symbolSquare, symbolTriangle, type SymbolType } from 'd3-shape';
import { memo, useEffect, useMemo, useRef, useState } from 'react';
import { ChartTooltip } from '../components/ChartTooltip';
import { Legend } from '../components/Legend';
import { useElementSize } from '../hooks/useElementSize';
import type { LegendItem, Margin, TooltipState } from '../types/chart';
import type { CampaignPoint } from '../types/data';
import { ensure, innerSize, INTERACTION_EVENTS, styleAxis, tickCount } from '../utils/d3';
import { formatThousandsUsd } from '../utils/format';
import { CATEGORICAL_PALETTE } from '../utils/palette';

export interface ScatterPlotProps {
  data: readonly CampaignPoint[];
  labelledBy: string;
  describedBy: string;
  xLabel?: string;
  yLabel?: string;
}

const MARGIN: Margin = { top: 16, right: 20, bottom: 52, left: 64 };
const SYMBOL_SIZE = 90;
const ACTIVE_SYMBOL_SIZE = 220;
const LEGEND_SYMBOL_SIZE = 70;
/** Shapes double-encode the channel so it can be read without colour. */
const SHAPES: readonly SymbolType[] = [symbolCircle, symbolSquare, symbolTriangle, symbolDiamond];
const idKey = (d: CampaignPoint): string => d.id;

function ScatterPlotComponent({
  data,
  labelledBy,
  describedBy,
  xLabel = 'Advertising spend (USD thousands)',
  yLabel = 'Revenue (USD thousands)',
}: ScatterPlotProps) {
  const [containerRef, size] = useElementSize<HTMLDivElement>();
  const svgRef = useRef<SVGSVGElement>(null);
  const [tooltip, setTooltip] = useState<TooltipState | null>(null);

  const channels = useMemo(() => Array.from(new Set(data.map((d) => d.channel))), [data]);
  const color = useMemo(
    () => scaleOrdinal<string, string>().domain(channels).range(CATEGORICAL_PALETTE),
    [channels],
  );
  const shape = useMemo(() => scaleOrdinal<string, SymbolType>().domain(channels).range(SHAPES), [channels]);
  const legendItems = useMemo<LegendItem[]>(
    () =>
      channels.map((channel) => ({
        key: channel,
        label: channel,
        color: color(channel),
        symbolPath: symbol(shape(channel), LEGEND_SYMBOL_SIZE)() ?? undefined,
      })),
    [channels, color, shape],
  );

  useEffect(() => {
    const svgElement = svgRef.current;
    if (!svgElement || size.width === 0 || size.height === 0) return;

    const inner = innerSize(size, MARGIN);
    const x = scaleLinear()
      .domain([0, max(data, (d) => d.adSpend) ?? 0])
      .nice()
      .range([0, inner.width]);
    const y = scaleLinear()
      .domain([0, max(data, (d) => d.revenue) ?? 0])
      .nice()
      .range([inner.height, 0]);
    const xTicks = tickCount(inner.width, 70);
    const yTicks = tickCount(inner.height, 40, 8);

    const svg = select(svgElement);
    const plot = ensure(svg, 'g', 'plot').attr('transform', `translate(${MARGIN.left},${MARGIN.top})`);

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
          .ticks(xTicks)
          .tickFormat((d) => formatThousandsUsd(Number(d))),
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

    const symbolPath = (d: CampaignPoint, active: boolean): string =>
      symbol(shape(d.channel), active ? ACTIVE_SYMBOL_SIZE : SYMBOL_SIZE)() ?? '';

    const points = ensure(plot, 'g', 'points')
      .selectAll<SVGPathElement, CampaignPoint>('path')
      .data(data, idKey)
      .join('path')
      .attr('class', 'cursor-pointer stroke-white outline-none')
      .attr('stroke-width', 1.5)
      .attr('fill', (d) => color(d.channel))
      .attr('fill-opacity', 0.9)
      .attr('d', (d) => symbolPath(d, false))
      .attr('transform', (d) => `translate(${x(d.adSpend)},${y(d.revenue)})`)
      .attr('tabindex', 0)
      .attr('role', 'img')
      .attr(
        'aria-label',
        (d) =>
          `Campaign ${d.id}, ${d.channel}: ad spend ${formatThousandsUsd(d.adSpend)}, revenue ${formatThousandsUsd(d.revenue)}`,
      );

    const activate = (active: CampaignPoint) => {
      points
        .attr('d', (d) => symbolPath(d, d === active))
        .attr('fill-opacity', (d) => (d === active ? 1 : 0.35))
        .classed('stroke-white', (d) => d !== active)
        .classed('stroke-slate-900', (d) => d === active);
      setTooltip({
        x: MARGIN.left + x(active.adSpend),
        y: MARGIN.top + y(active.revenue) - 8,
        title: `Campaign ${active.id}`,
        rows: [
          { label: 'Ad spend', value: formatThousandsUsd(active.adSpend) },
          { label: 'Revenue', value: formatThousandsUsd(active.revenue) },
          { label: 'Channel', value: active.channel },
        ],
      });
    };

    const deactivate = () => {
      points
        .attr('d', (d) => symbolPath(d, false))
        .attr('fill-opacity', 0.9)
        .classed('stroke-white', true)
        .classed('stroke-slate-900', false);
      setTooltip(null);
    };

    points
      .on('pointerenter focus', (_event: Event, d) => activate(d))
      .on('pointerleave blur', deactivate);

    return () => {
      points.on(INTERACTION_EVENTS, null);
      svg.selectAll('*').interrupt();
    };
  }, [data, size, color, shape, xLabel, yLabel]);

  return (
    <>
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
      <Legend label="Acquisition channels" items={legendItems} />
    </>
  );
}

export const ScatterPlot = memo(ScatterPlotComponent);
