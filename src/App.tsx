import { BarChart } from './charts/BarChart';
import { DonutChart } from './charts/DonutChart';
import { LineChart } from './charts/LineChart';
import { ScatterPlot } from './charts/ScatterPlot';
import { TidyTree } from './charts/TidyTree';
import { ChartCard } from './components/ChartCard';
import { adSpendRevenue, categorySales, companyStructure, monthlyRevenue, trafficSources } from './data';
import { tables } from './data/tables';

export default function App() {
  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Business Metrics Dashboard</h1>
          <p className="mt-1 max-w-3xl text-sm text-slate-600 sm:text-base">
            Five interactive D3.js charts. Hover or use Tab to move between data points; open “View data table” under
            any chart for exact values.
          </p>
        </div>
      </header>

      <main className="mx-auto grid max-w-7xl grid-cols-1 gap-6 px-4 py-6 sm:px-6 lg:grid-cols-2 lg:px-8">
        <ChartCard
          title="Monthly revenue, 2025"
          description="Revenue grew from $42k in January to $91k in December."
          table={tables.monthlyRevenue}
        >
          {({ titleId, descriptionId }) => (
            <LineChart data={monthlyRevenue} labelledBy={titleId} describedBy={descriptionId} />
          )}
        </ChartCard>

        <ChartCard
          title="Sales by product category"
          description="Units sold per category in the reporting period. Grocery leads with 156 units."
          table={tables.categorySales}
        >
          {({ titleId, descriptionId }) => (
            <BarChart data={categorySales} labelledBy={titleId} describedBy={descriptionId} />
          )}
        </ChartCard>

        <ChartCard
          title="Website traffic sources"
          description="Share of website traffic by acquisition channel. Direct traffic is the largest source at 31%."
          table={tables.trafficSources}
        >
          {({ titleId, descriptionId }) => (
            <DonutChart data={trafficSources} labelledBy={titleId} describedBy={descriptionId} />
          )}
        </ChartCard>

        <ChartCard
          title="Advertising spend vs. revenue"
          description="Each point is one campaign. Revenue rises with advertising spend across all channels."
          table={tables.adSpendRevenue}
        >
          {({ titleId, descriptionId }) => (
            <ScatterPlot data={adSpendRevenue} labelledBy={titleId} describedBy={descriptionId} />
          )}
        </ChartCard>

        <ChartCard
          title="Company structure"
          description="Three departments with three teams each. Click a department, or focus it and press Enter, to collapse or expand it."
          table={tables.companyStructure}
          className="lg:col-span-2"
        >
          {({ titleId, descriptionId }) => (
            <TidyTree data={companyStructure} labelledBy={titleId} describedBy={descriptionId} />
          )}
        </ChartCard>
      </main>
    </div>
  );
}
