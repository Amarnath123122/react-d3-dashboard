import { format } from 'd3-format';
import { timeFormat } from 'd3-time-format';

const withThousandsSeparator = format(',');

export const formatThousandsUsd = (value: number): string => `$${withThousandsSeparator(value)}k`;
export const formatCount = withThousandsSeparator;
export const formatPercent = format('.0%');
export const formatMonthShort = timeFormat('%b');
export const formatMonthLong = timeFormat('%B %Y');
