import type { DataTableModel } from '../types/chart';

interface DataTableProps {
  model: DataTableModel;
}

/** Collapsible table giving screen-reader and keyboard users the exact values behind a chart. */
export function DataTable({ model }: DataTableProps) {
  return (
    <details className="mt-4 text-sm">
      <summary className="cursor-pointer rounded text-slate-700 underline-offset-2 hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600">
        View data table
      </summary>
      <div className="mt-2 max-h-64 overflow-auto rounded-lg border border-slate-200">
        <table className="w-full text-left">
          <caption className="sr-only">{model.caption}</caption>
          <thead className="sticky top-0 bg-slate-100 text-slate-700">
            <tr>
              {model.columns.map((column) => (
                <th key={column} scope="col" className="px-3 py-2 font-medium">
                  {column}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 text-slate-800">
            {model.rows.map((row) => (
              <tr key={row.join('|')}>
                {row.map((cell, index) => (
                  <td key={`${model.columns[index] ?? index}`} className="px-3 py-1.5 tabular-nums">
                    {cell}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </details>
  );
}
