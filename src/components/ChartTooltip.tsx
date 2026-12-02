import type { TooltipState } from '../types/chart';
import { clamp } from '../utils/d3';

interface ChartTooltipProps {
  tooltip: TooltipState | null;
  containerWidth: number;
}

/** Half the tooltip's maximum width; keeps it inside the chart container. */
const HALF_WIDTH = 88;

export function ChartTooltip({ tooltip, containerWidth }: ChartTooltipProps) {
  return (
    <div aria-live="polite">
      {tooltip && (
        <div
          role="tooltip"
          className="pointer-events-none absolute z-10 w-max max-w-44 -translate-x-1/2 -translate-y-full rounded-lg bg-slate-900 px-3 py-2 text-xs text-white shadow-lg"
          style={{
            left: clamp(tooltip.x, HALF_WIDTH, Math.max(HALF_WIDTH, containerWidth - HALF_WIDTH)),
            top: tooltip.y - 12,
          }}
        >
          <p className="font-semibold">{tooltip.title}</p>
          <dl className="mt-1 grid grid-cols-[auto_auto] gap-x-3 gap-y-0.5">
            {tooltip.rows.map((row) => (
              <div key={row.label} className="contents">
                <dt className="text-slate-300">{row.label}</dt>
                <dd className="text-right font-medium tabular-nums">{row.value}</dd>
              </div>
            ))}
          </dl>
        </div>
      )}
    </div>
  );
}
