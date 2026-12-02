import { useId, type ReactNode } from 'react';
import type { DataTableModel } from '../types/chart';
import { DataTable } from './DataTable';

interface ChartCardProps {
  title: string;
  description: string;
  /** Tabular equivalent of the chart, offered as an accessible alternative. */
  table: DataTableModel;
  className?: string;
  children: (ids: { titleId: string; descriptionId: string }) => ReactNode;
}

export function ChartCard({ title, description, table, className = '', children }: ChartCardProps) {
  const titleId = useId();
  const descriptionId = useId();

  return (
    <section
      aria-labelledby={titleId}
      className={`flex min-w-0 flex-col rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6 ${className}`}
    >
      <header className="mb-4">
        <h2 id={titleId} className="text-lg font-semibold text-slate-900">
          {title}
        </h2>
        <p id={descriptionId} className="mt-1 text-sm text-slate-600">
          {description}
        </p>
      </header>
      {children({ titleId, descriptionId })}
      <DataTable model={table} />
    </section>
  );
}
