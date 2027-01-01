export const TIME_RANGE_PRESETS: Record<string, number> = {
  '1m': 30,
  '2m': 60,
  '3m': 90,
  '6m': 180,
  '9m': 270,
  '12m': 365,
  '2y': 730,
  '3y': 1095,
  '5y': 1825,
};

export const TIME_RANGE_KEYS = ['1m', '2m', '3m', '6m', '9m', '12m', '2y', '3y', '5y'] as const;

/** TopN limit choices; 0 means "all". */
export const TOPN_OPTIONS = [3, 5, 10, 30, 50, 80, 100, 0] as const;
