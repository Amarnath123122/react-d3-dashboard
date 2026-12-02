/** Raw record shapes, as supplied in the assessment JSON datasets. */
export interface RawRevenuePoint {
  date: string;
  revenue: number;
}

/** Monthly revenue with the date string parsed for use on a time scale. */
export interface RevenuePoint {
  date: Date;
  revenue: number;
}

export interface CategorySales {
  category: string;
  sales: number;
}

export interface TrafficSource {
  category: string;
  value: number;
}

export interface TreeDatum {
  name: string;
  children?: TreeDatum[];
}

export interface CampaignPoint {
  id: string;
  adSpend: number;
  revenue: number;
  channel: string;
}
