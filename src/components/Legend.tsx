import type { LegendItem } from '../types/chart';

interface LegendProps {
  label: string;
  items: LegendItem[];
}

export function Legend({ label, items }: LegendProps) {
  return (
    <ul aria-label={label} className="mt-3 flex flex-wrap justify-center gap-x-4 gap-y-2 text-sm text-slate-700">
      {items.map((item) => (
        <li key={item.key} className="flex items-center gap-2">
          <svg aria-hidden="true" width="14" height="14" viewBox="-7 -7 14 14" className="shrink-0">
            {item.symbolPath ? (
              <path d={item.symbolPath} fill={item.color} />
            ) : (
              <rect x="-6" y="-6" width="12" height="12" rx="2" fill={item.color} />
            )}
          </svg>
          <span>{item.label}</span>
          {item.detail && <span className="tabular-nums text-slate-500">{item.detail}</span>}
        </li>
      ))}
    </ul>
  );
}
