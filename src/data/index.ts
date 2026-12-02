import { timeParse } from 'd3-time-format';
import type {
  CampaignPoint,
  CategorySales,
  RawRevenuePoint,
  RevenuePoint,
  TrafficSource,
  TreeDatum,
} from '../types/data';
import adSpendRevenueJson from './adSpendRevenue.json';
import categorySalesJson from './categorySales.json';
import companyStructureJson from './companyStructure.json';
import monthlyRevenueJson from './monthlyRevenue.json';
import trafficSourcesJson from './trafficSources.json';

const parseIsoDate = timeParse('%Y-%m-%d');

function toRevenuePoint(raw: RawRevenuePoint): RevenuePoint {
  const date = parseIsoDate(raw.date);
  if (!date) {
    throw new Error(`Invalid date in monthly revenue dataset: "${raw.date}"`);
  }
  return { date, revenue: raw.revenue };
}

/*
 * Datasets are validated against their types and parsed once at module load,
 * so every chart receives referentially stable props.
 */
const rawMonthlyRevenue: RawRevenuePoint[] = monthlyRevenueJson;

export const monthlyRevenue: readonly RevenuePoint[] = rawMonthlyRevenue.map(toRevenuePoint);
export const categorySales: readonly CategorySales[] = categorySalesJson;
export const trafficSources: readonly TrafficSource[] = trafficSourcesJson;
export const companyStructure: TreeDatum = companyStructureJson;
export const adSpendRevenue: readonly CampaignPoint[] = adSpendRevenueJson;
