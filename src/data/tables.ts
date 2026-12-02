import type { DataTableModel } from '../types/chart';
import type { TreeDatum } from '../types/data';
import { formatCount, formatMonthLong, formatThousandsUsd } from '../utils/format';
import { adSpendRevenue, categorySales, companyStructure, monthlyRevenue, trafficSources } from './index';

function flattenTree(node: TreeDatum, parent: string): string[][] {
  const row = [node.name, parent, String(node.children?.length ?? 0)];
  return [row, ...(node.children ?? []).flatMap((child) => flattenTree(child, node.name))];
}

/** Accessible tabular equivalents of each chart, derived from the same datasets. */
export const tables = {
  monthlyRevenue: {
    caption: 'Monthly revenue in USD thousands',
    columns: ['Month', 'Revenue'],
    rows: monthlyRevenue.map((d) => [formatMonthLong(d.date), formatThousandsUsd(d.revenue)]),
  },
  categorySales: {
    caption: 'Units sold by product category',
    columns: ['Category', 'Units sold'],
    rows: categorySales.map((d) => [d.category, formatCount(d.sales)]),
  },
  trafficSources: {
    caption: 'Website traffic share by source',
    columns: ['Source', 'Share (%)'],
    rows: trafficSources.map((d) => [d.category, formatCount(d.value)]),
  },
  companyStructure: {
    caption: 'Company structure',
    columns: ['Unit', 'Reports to', 'Sub-units'],
    rows: flattenTree(companyStructure, '—'),
  },
  adSpendRevenue: {
    caption: 'Campaign advertising spend and revenue',
    columns: ['Campaign', 'Channel', 'Ad spend', 'Revenue'],
    rows: adSpendRevenue.map((d) => [d.id, d.channel, formatThousandsUsd(d.adSpend), formatThousandsUsd(d.revenue)]),
  },
} satisfies Record<string, DataTableModel>;
