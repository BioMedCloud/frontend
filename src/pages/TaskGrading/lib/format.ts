const isNumber = (value: unknown): value is number => typeof value === 'number';

export const formatPercent = (value: number, digits = 1) => `${(value * 100).toFixed(digits)}%`;

/** Metrics are null if they can't be calculated, for example the AUC of a class without images. */
export const formatMetric = (value: number | null | undefined) =>
  isNumber(value) ? value.toFixed(3) : '–';

export const formatInterval = (interval?: [number | null, number | null]) =>
  interval && interval.every(isNumber) ? interval.map(formatMetric).join('–') : undefined;

// Grades have an order, so they get one hue from light to dark.
const GRADE_COLORS = ['#91caff', '#4096ff', '#0958d9', '#003eb3', '#001d66'];

export const getClassColor = (index: number, count: number) =>
  GRADE_COLORS[count > 1 ? Math.round((index / (count - 1)) * (GRADE_COLORS.length - 1)) : 2];
